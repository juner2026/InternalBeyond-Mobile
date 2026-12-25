/* Le Cabinet: isolated desktop scene renderer. Preserve upstream notices. */
(function(){
  "use strict";
  const channel="ib-cabinet-v11";
  function create(o){
    let current=null,closed=false;
    function send(s,type,value){s.frame.contentWindow?.postMessage({channel,type,value},"*");}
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
        const q=o.quality?.();if([0,1,2].includes(q))send(s,"quality",q);
        s.resolve();refresh();return;
      }
      if(!s.active||document.hidden||!o.visible()||o.blocked?.())return;
      if(type==="open" && Number.isInteger(value) && value>=0 && value<12)o.open(value);
      if(type==="index")o.index();
      if(type==="quality" && [0,1,2].includes(value))o.saveQuality?.(value);
    }
    async function start(pack){
      if(closed)throw Error("加载器已关闭");
      stop();
      const {scene}=window.IBCabinetStore.validate(pack);
      const head=/<head\s*>/i;
      if(!head.test(scene))throw Error("场景页面结构不兼容");
      const policy=document.createElement("meta");
      policy.httpEquiv="Content-Security-Policy";
      policy.content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; base-uri 'none'; form-action 'none'";
      const frame=document.createElement("iframe");
      frame.id="ib-cabinet-frame";frame.title="圣诞树桌面";
      frame.setAttribute("sandbox","allow-scripts");frame.referrerPolicy="no-referrer";frame.inert=true;
      frame.style.cssText="position:fixed;inset:0;width:100%;height:100%;border:0;z-index:12;visibility:hidden;pointer-events:none";
      return new Promise(function(resolve,reject){
        const s={frame,resolve,reject,ready:false,active:null,timer:0};current=s;
        s.timer=setTimeout(function(){if(current===s)stop("场景启动超时");},35000);
        try{frame.srcdoc=scene.replace(head,function(m){return m+policy.outerHTML;});document.body.append(frame);}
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
