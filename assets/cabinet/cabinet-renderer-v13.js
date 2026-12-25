/* Le Cabinet: isolated desktop scene renderer. Preserve upstream notices. */
(function(){
  "use strict";
  const channel="ib-cabinet-v11", qualityKey="ib_m_cabinet_quality";
  function adapt(scene){
    const legacy=/(<style id="ib-cabinet-fonts">\s*<\/style>\s*<style[^ >]*>)([\s\S]*?)(<\/style>)/i;
    scene=scene.replace(legacy,function(all,open,css,close){
      const overrides=/^[ \t]*(?::root\s*\{\s*--font\s*:\s*var\(--ib-serif|body,button,dialog\s*\{\s*font-family\s*:\s*var\(--ib-serif|small,\.tag small,#quality61\s*\{|\.kicker,#number\s*\{\s*font-family\s*:\s*var\(--ib-disp|header\s*\{\s*padding-top\s*:\s*10px|footer\s*\{\s*padding-bottom\s*:\s*12px|#quality61\s*\{\s*top\s*:\s*62px|#caption\s*\{\s*bottom\s*:\s*86px)[^}]*\}[ \t]*$/gm;
      return open+css.replace(overrides,"")+close;
    });
    // Original artwork order alternates right/left. Only the labels leave projection in overview.
    scene=scene.replace(/let\s+labelOpacity\s*=\s*mid\s*\*\s*\(1\s*-\s*ease\(mix\s*\*\s*3\)\)\s*\*\s*inFrame\s*;/,"let labelOpacity=wide?mix:mid*(1-ease(mix*3))*inFrame;");
    scene=scene.replace(/o\.tag\.className\s*=\s*\u0027tag \u0027\s*\+\s*\(x\s*>\s*W\s*\*\s*\.5\s*\?\s*\u0027left\u0027\s*:\s*\u0027right\u0027\s*\)\s*;\s*let\s+show\s*=\s*!clean\s*&&\s*labelOpacity\s*>\s*\.03\s*;\s*o\.tag\.hidden\s*=\s*!show\s*;\s*if\s*\(show\)\s*\{\s*o\.tag\.style\.top\s*=\s*y\s*\+\s*\u0027px\u0027\s*;/, "o.tag.className=\u0027tag \u0027+(wide?(o.i%2?\u0027left\u0027:\u0027right\u0027):(x>W*.5?\u0027left\u0027:\u0027right\u0027));let show=!clean&&labelOpacity>.03;o.tag.hidden=!show;if(show){o.tag.style.top=(wide?H*(.23+Math.floor(o.i/2)*.11):y)+\u0027px\u0027;");
    const style="<style>.overview #caption,#quality61{display:none!important}@media(max-width:849.98px){#labels .tag.right{right:3.3%}header #mode{translate:calc(0px - clamp(44px,12vw,64px)) 0}}</style>";
    return scene.replace(/<\/head\s*>/i,function(end){return style+end;});
  }
  function savedQuality(){try{const v=localStorage.getItem(qualityKey);if(v!==null)return Number(v);}catch(e){}}
  function create(o){
    let current=null,closed=false;
    function send(s,type,value){s.frame.contentWindow?.postMessage({channel,type,value},"*");}
    function setQuality(s,value){
      if(s!==current||![0,1,2].includes(value))return;
      s.quality=value;
      try{localStorage.setItem(qualityKey,String(value));}catch(e){}
      o.saveQuality?.(value);
    }
    function index(s){
      o.index();
      const menu=document.getElementById("ib-cabinet-index");
      if(!menu?.open||menu.querySelector("[data-cabinet-quality]"))return;
      const label=document.createElement("label"), select=document.createElement("select");
      label.style.cssText="display:block;margin:0 0 12px";
      label.dataset.cabinetQuality="1";label.textContent="场景画质 ";
      ["流畅","高清","极清"].forEach(function(name,i){
        const item=document.createElement("option");item.textContent=name;item.value=String(i);select.append(item);
      });
      select.value=String(s.quality);
      select.addEventListener("change",function(){
        if(s!==current)return;
        const value=Number(select.value);setQuality(s,value);send(s,"quality",value);
      });
      label.append(select);menu.prepend(label);
    }
    function refresh(){
      const s=current;
      if(!s?.ready)return;
      const show=!document.hidden && Boolean(o.visible());
      const active=show && !o.blocked?.();
      s.frame.style.visibility=show?"visible":"hidden";
      s.frame.style.pointerEvents=active?"auto":"none";
      s.frame.inert=!active;
      if(show)o.fit?.(s.frame);
      o.present(show);
      if(s.active!==active){s.active=active;send(s,active?"resume":"pause");}
    }
    function stop(reason){
      const s=current;current=null;
      if(s){
        clearTimeout(s.timer);
        if(!s.ready)s.reject(Error(reason||"场景加载已取消"));
        send(s,"dispose");s.frame.remove();
      }
      o.present(false);
    }
    function receive(event){
      const s=current;
      if(!s||event.source!==s.frame.contentWindow||event.origin!=="null"||event.data?.channel!==channel)return;
      const {type,value}=event.data;
      if(type==="error"){
        const ready=s.ready;stop("场景运行失败");
        if(ready)o.failed?.("场景运行失败");return;
      }
      if(type==="ready" && !s.ready){
        clearTimeout(s.timer);s.ready=true;
        const q=o.quality?.()??savedQuality();
        if([0,1,2].includes(q)){s.quality=q;send(s,"quality",q);}
        s.resolve();refresh();return;
      }
      if(!s.active||document.hidden||!o.visible()||o.blocked?.())return;
      if(type==="open" && Number.isInteger(value) && value>=0 && value<12)o.open(value);
      if(type==="index")index(s);
      if(type==="quality")setQuality(s,value);
    }
    async function start(pack){
      if(closed)throw Error("加载器已关闭");
      stop();
      const {scene}=window.IBCabinetStore.validate(pack);
      const head=/<head\s*>/i;
      if(!head.test(scene))throw Error("场景页面结构不兼容");
      const policy=document.createElement("meta");
      policy.httpEquiv="Content-Security-Policy";
      policy.content="default-src \u0027none\u0027; script-src \u0027unsafe-inline\u0027; style-src \u0027unsafe-inline\u0027; font-src data:; img-src data: blob:; base-uri \u0027none\u0027; form-action \u0027none\u0027";
      const frame=document.createElement("iframe");
      frame.id="ib-cabinet-frame";frame.title="圣诞树桌面";
      frame.setAttribute("sandbox","allow-scripts");frame.referrerPolicy="no-referrer";frame.inert=true;
      frame.style.cssText="position:fixed;inset:0;width:100%;height:100%;border:0;z-index:12;visibility:hidden;pointer-events:none";
      return new Promise(function(resolve,reject){
        const s={frame,resolve,reject,ready:false,active:null,quality:1,timer:0};current=s;
        s.timer=setTimeout(function(){if(current===s)stop("场景启动超时");},35000);
        try{frame.srcdoc=adapt(scene).replace(head,function(m){return m+policy.outerHTML;});document.body.append(frame);}
        catch(error){stop(error.message);}
      });
    }
    addEventListener("message",receive);
    addEventListener("pageshow",refresh);
    addEventListener("resize",refresh);
    document.addEventListener("visibilitychange",refresh);
    return {start,stop,refresh,ready(){return Boolean(current?.ready);},destroy(){
      closed=true;stop();removeEventListener("message",receive);
      removeEventListener("pageshow",refresh);removeEventListener("resize",refresh);
      document.removeEventListener("visibilitychange",refresh);
    }};
  }
  window.IBCabinetRenderer=Object.freeze({create});
})();
