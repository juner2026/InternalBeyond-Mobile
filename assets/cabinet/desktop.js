/* Le Cabinet desktop extension. Private scene not included. */

/* Module: cabinet-storage-v13.js */
/* Le Cabinet — independent private scene storage.
   Unofficial extension; preserve upstream license and notices. */
(function(){
  'use strict';
  const DB='ib-cabinet-local-v1';
  const STORE='scenes';
  const MAX=16000000;
  function validate(p){
    if(!p||p.format!=='ib-cabinet'||p.version!==1||
       p.sceneVersion!=='6.9'||p.engine!=='160'||
       p.channel!=='ib-cabinet-v11')
      throw Error('请选择 V1.3 工坊导出的私人场景包。');
    if(typeof p.scene!=='string'||p.scene.length<10000||
       new TextEncoder().encode(p.scene).length>MAX)
      throw Error('场景内容为空、异常或超过大小限制。');
    for(const token of ['ib-cabinet-fonts','ib-cabinet-v11',
      'CabinetScene.ready()','CabinetScene.open(i)','musicBox65.project()']){
      if(!p.scene.includes(token))throw Error('场景适配不完整：'+token);
    }
    return {
      format:'ib-cabinet',version:1,sceneVersion:'6.9',
      engine:'160',channel:'ib-cabinet-v11',scene:p.scene
    };
  }
  function open(){
    return new Promise((resolve,reject)=>{
      if(!globalThis.indexedDB){
        reject(Error('当前浏览器不支持本地场景存储。'));return;
      }
      let cancelled=false;
      const r=indexedDB.open(DB,1);
      r.onupgradeneeded=()=>{
        if(!r.result.objectStoreNames.contains(STORE))
          r.result.createObjectStore(STORE);
      };
      r.onerror=()=>reject(r.error||Error('无法打开场景库。'));
      r.onblocked=()=>{
        cancelled=true;
        reject(Error('场景库被其他页面占用，请关闭其他 IB 页面后重试。'));
      };
      r.onsuccess=()=>{
        const db=r.result;
        if(cancelled){db.close();return;}
        db.onversionchange=()=>db.close();
        resolve(db);
      };
    });
  }
  async function transaction(mode,operation){
    const db=await open();
    try{
      return await new Promise((resolve,reject)=>{
        const tx=db.transaction(STORE,mode);
        let request;
        tx.oncomplete=()=>resolve(request?.result);
        tx.onabort=()=>reject(tx.error||Error('场景存储事务已取消。'));
        tx.onerror=()=>reject(tx.error||Error('场景存储失败。'));
        try{request=operation(tx.objectStore(STORE));}
        catch(e){try{tx.abort();}catch(ignore){}reject(e);}
      });
    }finally{db.close();}
  }
  window.IBCabinetStore=Object.freeze({
    validate,
    async parse(file){
      if(!file||!file.size||file.size>MAX)
        throw Error('场景包为空或超过 16 MB。');
      let data;
      try{data=JSON.parse(await file.text());}
      catch(e){throw Error('无法解析场景包，请重新从工坊导出。');}
      return validate(data);
    },
    async read(){
      const data=await transaction('readonly',s=>s.get('current'));
      return data?validate(data):null;
    },
    async has(){
      return (await transaction('readonly',s=>s.count('current')))>0;
    },
    async save(data){
      const checked=validate(data);
      await transaction('readwrite',s=>s.put(checked,'current'));
    },
    async remove(){
      await transaction('readwrite',s=>s.delete('current'));
    }
  });
})();

;

/* Module: cabinet-renderer-v13.js */
/* Le Cabinet — isolated renderer for ib-cabinet-v11 scene packs.
   Unofficial extension; preserve upstream license and notices. */
(function(){
'use strict';
const CHANNEL='ib-cabinet-v11';
function create(options){
  let entry=null,disposed=false,lastFonts='';
  const d=document;
  function send(e,type,value){
    e?.frame.contentWindow?.postMessage({channel:CHANNEL,type,value},'*');
  }
  function fontFaces(){
    const result=new Set();
    for(const sheet of d.styleSheets){
      try{
        for(const rule of sheet.cssRules){
          if(rule.type!==CSSRule.FONT_FACE_RULE)continue;
          const src=rule.style.getPropertyValue('src');
          if(src.includes('data:')&&!/https?:/i.test(src))result.add(rule.cssText);
        }
      }catch(ignore){}
    }
    return [...result].join('\n').replace(/<\/style/gi,'<\\/style');
  }
  function fonts(force=false){
    if(!entry?.ready)return;
    const s=getComputedStyle(d.body);
    const value={
      body:s.fontFamily,
      serif:s.getPropertyValue('--serif').trim()||'serif',
      disp:s.getPropertyValue('--disp').trim()||'sans-serif'
    };
    const key=JSON.stringify(value);
    if(force||key!==lastFonts){
      lastFonts=key;
      send(entry,'fonts',value);
    }
  }
  function refresh(){
    const e=entry;
    if(!e?.ready)return;
    const visible=!d.hidden&&!!options.visible();
    const active=visible&&!options.blocked?.();
    e.frame.style.display=visible?'block':'none';
    e.frame.inert=!active;
    e.frame.style.pointerEvents=active?'auto':'none';
    options.present(visible);
    if(visible){
      options.fit?.(e.frame);
      fonts();
    }
    if(e.active!==active){
      e.active=active;
      send(e,active?'resume':'pause');
    }
  }
  function stop(){
    const e=entry;
    entry=null;
    lastFonts='';
    options.present(false);
    if(!e)return;
    clearTimeout(e.timer);
    if(!e.ready)e.reject(Error('场景启动已取消。'));
    send(e,'dispose');
    e.frame.removeAttribute('id');
    e.frame.inert=true;
    e.frame.style.display='none';
    setTimeout(()=>e.frame.remove(),160);
  }
  function fail(e,error){
    if(entry!==e)return;
    const reason=String(error||'场景运行失败。').slice(0,180);
    const wasReady=e.ready;
    if(!wasReady){
      e.reject(Error(reason));
      e.reject=()=>{};
    }
    stop();
    if(wasReady)options.failed?.(reason);
  }
  function receive(event){
    const e=entry;
    if(!e||event.source!==e.frame.contentWindow||event.origin!=='null')return;
    const m=event.data;
    if(!m||m.channel!==CHANNEL)return;
    if(m.type==='error'){fail(e,m.value);return;}
    if(m.type==='ready'&&!e.ready){
      clearTimeout(e.timer);
      e.ready=true;
      e.frame.style.opacity='1';
      fonts(true);
      const quality=options.quality?.();
      if([0,1,2].includes(quality))send(e,'quality',quality);
      refresh();
      e.resolve();
      return;
    }
    if(!e.ready||!e.active||d.hidden||!options.visible()||options.blocked?.())return;
    if(m.type==='open'&&Number.isInteger(m.value)&&m.value>=0&&m.value<12)
      options.open(m.value);
    else if(m.type==='index')options.index();
    else if(m.type==='quality'&&[0,1,2].includes(m.value))
      options.saveQuality?.(m.value);
  }
  function start(pack){
    if(disposed)return Promise.reject(Error('加载器已关闭。'));
    stop();
    try{
      if(!window.IBCabinetStore)throw Error('本地存储模块未加载。');
      const checked=window.IBCabinetStore.validate(pack);
      const marker='<style id="ib-cabinet-fonts">';
      if(!checked.scene.includes(marker))throw Error('场景缺少字体入口。');
      if(!/<head\s*>/i.test(checked.scene))throw Error('场景页面结构不兼容。');
      const policy=document.createElement('meta');
      policy.httpEquiv='Content-Security-Policy';
      policy.content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; connect-src 'none'; media-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'";
      var embedCss='<style id="ib-cabinet-embed-css">'
        +'#intro,#quality61,#caption{display:none!important}#mode{display:inline-flex!important;align-items:center;justify-content:center;min-width:46px;min-height:44px;padding:0 10px!important;font:italic 15px/1.2 var(--font,Georgia,serif)!important;letter-spacing:.04em;opacity:.7!important;color:var(--ink)!important;text-shadow:0 0 10px var(--paper)!important;pointer-events:auto!important}'
        +'.overview .tag{opacity:1!important}'
        +'#labels{z-index:6!important}'
        +'</style>';
      var scene9=checked.scene;
      try{
        var lhs='let labelOpacity=mid*(1-ease(mix*3))*inFrame;';
        if(scene9.indexOf(lhs)>=0)scene9=scene9.split(lhs).join('let labelOpacity=clean?0:(wide?1:mid*(1-ease(mix*3)))*inFrame;');
      }catch(e){}
      const html=scene9
        .replace(marker,()=>marker+fontFaces())
        .replace(/<head\s*>/i,m=>m+policy.outerHTML+embedCss);
      const frame=d.createElement('iframe');
      frame.id='ib-cabinet-frame';
      frame.title='Le Cabinet · 珍奇秘藏室';
      frame.setAttribute('sandbox','allow-scripts');
      frame.setAttribute('referrerpolicy','no-referrer');
      frame.inert=true;
      frame.style.cssText='position:fixed;left:0;width:100%;border:0;margin:0;max-width:none;z-index:12;background:transparent;opacity:0;pointer-events:none';
      return new Promise((resolve,reject)=>{
        const e={frame,resolve,reject,ready:false,active:null,timer:0};
        entry=e;
        e.timer=setTimeout(()=>fail(e,'启动超时，请检查场景包或设备兼容性。'),35000);
        try{
          options.fit?.(frame);
          frame.srcdoc=html;
          (options.container||d.body).append(frame);
        }catch(error){fail(e,error.message);}
      });
    }catch(error){return Promise.reject(error);}
  }
  const onFonts=()=>fonts(true);
  addEventListener('message',receive);
  addEventListener('resize',refresh);
  addEventListener('pageshow',refresh);
  d.addEventListener('visibilitychange',refresh);
  d.fonts?.addEventListener('loadingdone',onFonts);
  return Object.freeze({
    start,stop,refresh,
    ready:()=>!!entry?.ready,
    destroy(){
      disposed=true;
      stop();
      removeEventListener('message',receive);
      removeEventListener('resize',refresh);
      removeEventListener('pageshow',refresh);
      d.removeEventListener('visibilitychange',refresh);
      d.fonts?.removeEventListener('loadingdone',onFonts);
    }
  });
}
window.IBCabinetRenderer=Object.freeze({create});
})();

;

/* Module: cabinet-desktop-bridge.js */

/* Le Cabinet · IB native application bridge */
(function(){
  'use strict';
  if(window.IBCabinetBridge)return;

  const routes=[
    {key:'chat',label:'耳语室'},
    {key:'friends',label:'灵魂名册'},
    {key:'chat',label:'秘密集会',note:'请在对话中选择群聊'},
    {key:'beyond',label:'流言回廊'},
    {key:'memory',label:'残响'},
    {key:'gallery',label:'暗室'},
    {key:'blog',label:'禁书'},
    {key:'calendar',label:'预兆'},
    {key:'player',label:'摇篮曲'},
    {key:'set',label:'炼金术',note:'请在设置中进入模型配置'},
    {key:'set',label:'仪式'},
    {key:'store',label:'珍藏室'}
  ];
  const ids={
    friends:'sb-frdapp',calendar:'sb-calapp',
    player:'sb-musicapp',set:'sb-setapp',
    store:'sb-appstore',fav:'sb-favapp'
  };
  const CSS=`
  #ib-cabinet-index{position:fixed;inset:0;z-index:2147483500;display:flex;justify-content:flex-start;font-family:var(--font,var(--ib-font-family,Georgia,"Times New Roman","Songti SC",serif));color:var(--ink,#462331)}
  #ib-cabinet-index .ibci-scrim{position:absolute;inset:0;background:rgba(30,16,26,.32);opacity:0;transition:opacity .3s ease;-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)}
  #ib-cabinet-index.open .ibci-scrim{opacity:1}
  #ib-cabinet-index .ibci-pane{position:relative;width:min(78vw,322px);height:100%;display:flex;flex-direction:column;box-sizing:border-box;
    background:linear-gradient(180deg,var(--paper,#f5e9eb) 0%,#f2e4e7 62%,#eedcdf 100%);
    border-radius:0 26px 26px 0;padding:calc(22px + env(safe-area-inset-top,0px)) 0 calc(14px + env(safe-area-inset-bottom,0px)) 0;
    box-shadow:24px 0 70px rgba(28,10,22,.34);transform:translateX(-102%);transition:transform .32s cubic-bezier(.32,.72,.28,1)}
  #ib-cabinet-index.open .ibci-pane{transform:none}
  body.theme-infernal #ib-cabinet-index .ibci-pane{background:linear-gradient(180deg,#22161f 0%,#1a1119 60%,#150d14 100%);color:#f2e3e7}
  #ib-cabinet-index .ibci-hd{padding:6px 26px 16px}
  #ib-cabinet-index .ibci-t{font-family:var(--serif,Georgia,serif);font-style:italic;font-size:2.05rem;letter-spacing:-.01em;line-height:1;color:var(--ink,var(--tx,#462331))}
  #ib-cabinet-index .ibci-s{margin-top:7px;font-size:.62rem;letter-spacing:.42em;color:#9b6b7c;opacity:.85}
  #ib-cabinet-index .ibci-list{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:2px 12px 8px}
  #ib-cabinet-index .ibci-row{appearance:none;display:flex;align-items:center;gap:13px;width:100%;min-height:62px;padding:9px 10px;margin:1px 0;
    border:0;border-radius:14px;background:transparent;color:inherit;cursor:pointer;text-align:left;-webkit-tap-highlight-color:transparent;
    transition:background .16s ease}
  #ib-cabinet-index .ibci-row:active,#ib-cabinet-index .ibci-row:hover{background:rgba(148,110,123,.12)}
  #ib-cabinet-index .ibci-row:focus-visible{outline:1px solid var(--accent,#952b49);outline-offset:2px}
  #ib-cabinet-index .ibci-row .ibci{flex:none;width:34px;height:34px;border-radius:12px;display:flex;align-items:center;justify-content:center;
    background:rgba(148,110,123,.10);box-shadow:inset 0 1px 0 rgba(255,255,255,.4);color:#7d4f60}
  body.theme-infernal #ib-cabinet-index .ibci-row .ibci{background:rgba(255,255,255,.07);color:#e7c6d3}
  #ib-cabinet-index .ibci-row .ibci svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
  #ib-cabinet-index .ibci-row .ibct{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;overflow:hidden}
  #ib-cabinet-index .ibci-row .ibce{font-family:var(--serif,Georgia,'Times New Roman',serif);font-size:1.06rem;font-weight:600;letter-spacing:.06em;line-height:1.05;color:var(--ink,var(--tx,#462331));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #ib-cabinet-index .ibci-row .ibcl{font-family:var(--ib-font-family,var(--sys,system-ui));font-size:.7rem;font-weight:500;letter-spacing:.02em;color:#8d6270;opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  body.theme-infernal #ib-cabinet-index .ibci-row .ibcl{color:#c69bb0}
  #ib-cabinet-index .ibci-ft{flex:none;display:flex;gap:8px;padding:10px 22px 4px;margin-top:2px;border-top:1px solid rgba(148,110,123,.16)}
  #ib-cabinet-index .ibci-act{flex:1;min-height:44px;border:0;border-radius:12px;background:rgba(148,110,123,.14);color:inherit;font:inherit;font-size:.9rem;letter-spacing:.04em;cursor:pointer;-webkit-tap-highlight-color:transparent}
  #ib-cabinet-index .ibci-act.ghost{flex:0 0 34%;background:rgba(148,110,123,.06)}
  #ib-cabinet-index .ibci-act:active{background:rgba(148,110,123,.26)}
  `;
  function injectCss(){
    if(document.getElementById('ib-cabinet-index-css'))return;
    const st=document.createElement('style');
    st.id='ib-cabinet-index-css';
    st.textContent=CSS;
    document.head.appendChild(st);
  }
  function create(options={}){
    injectCss();
    let menu=null,toast=null,timer=0;
    const nativeButtons=new Map();

    function discover(){
      const buttons=document.querySelectorAll('button.sb-app[data-dk^="app:"]');
      for(const b of buttons){
        const key=b.dataset.dk.slice(4);
        if(!key||b.closest('#ib-cabinet-index'))continue;
        const old=nativeButtons.get(key);
        if(!old||!old.isConnected||b.closest('#sb-desk'))
          nativeButtons.set(key,b);
      }
      for(const [k,b] of nativeButtons){
        if(!b.isConnected)nativeButtons.delete(k);
      }
      return nativeButtons;
    }
    discover();

    function nativeButton(key){
      discover();
      const direct=ids[key]&&document.getElementById(ids[key]);
      return direct||nativeButtons.get(key)||null;
    }
    function notify(text){
      if(options.notify){options.notify(text);return}
      if(!toast){
        toast=document.createElement('div');
        toast.id='ib-cabinet-notice';
        toast.setAttribute('role','status');
        toast.style.cssText='position:fixed;bottom:calc(94px + var(--sab,0px));left:50%;transform:translateX(-50%);max-width:84vw;padding:12px 18px;border-radius:20px;background:rgba(32,22,31,.93);color:#fff4f1;font:inherit;font-size:13px;z-index:2147483600;text-align:center;pointer-events:none';
        document.body.append(toast);
      }
      toast.textContent=text;
      toast.hidden=false;
      clearTimeout(timer);
      timer=setTimeout(()=>{if(toast)toast.hidden=true},2800);
    }
    function close(){
      if(drawerOpen()){
        if(typeof window.drawer==='function')window.drawer(false);
        else{drawerEl()?.classList.remove('open');document.getElementById('drawer-scrim')?.classList.remove('show')}
        options.onMenu?.(false);
      }
      if(!menu)return;
      const m=menu;menu=null;
      m.classList.remove('open');
      setTimeout(()=>{m.remove()},260);
      options.onMenu?.(false);
    }
    function launch(key,note){
      const b=nativeButton(key);
      if(!b||b.disabled||b.getAttribute('aria-disabled')==='true'){
        notify('当前版本未提供该入口，请从目录选择。');
        return false;
      }
      close();
      try{
        b.click();
        if(note)notify(note);
        options.onNavigate?.(key);
        return true;
      }catch(error){
        console.error('[Le Cabinet route]',key,error);
        notify('暂时无法打开该应用。');
        return false;
      }
    }
    function open(i){
      if(!Number.isInteger(i)||i<0||i>=routes.length)return;
      const r=routes[i];
      if(!launch(r.key,r.note))index();
    }
    const EN={chat:'Chat',memory:'Memory',letters:'Letters',blog:'Blog',calendar:'Calendar',player:'Music',friends:'Friends',beyond:'Beyond',store:'Store',set:'Settings',gallery:'Gallery',guide:'Guide',map:'Map',icode:'ICode',api:'API',letters2:'Letters'};
    function rowHtml(btn,label){
      const ic=btn&&btn.querySelector('.sb-ic svg');
      const key=btn?String(btn.dataset.dk||'').replace(/^app:/,''):'';
      var en=EN[key]||'';
      return '<span class="ibci">'+(ic?ic.outerHTML:'')+'</span>'
        +'<span class="ibct">'
        +'<span class="ibce">'+(en||label)+'</span>'
        +(en?'<span class="ibcl">'+label+'</span>':'')+'</span>';
    }
    function drawerEl(){return document.getElementById('drawer')}
    function drawerOpen(){return !!drawerEl()?.classList.contains('open')}
    function index(){
      const dw=drawerEl();
      if(dw){
        if(typeof window.drawer==='function')window.drawer(true);
        else{dw.classList.add('open');const sc=document.getElementById('drawer-scrim');if(sc)sc.classList.add('show')}
        options.onMenu?.(true);
        return;
      }
      fallbackIndex();
    }
    function fallbackIndex(){
      if(menu)return;
      menu?.remove();
      menu=document.createElement('div');
      menu.id='ib-cabinet-index';
      menu.setAttribute('role','dialog');
      menu.setAttribute('aria-labelledby','ib-cabinet-index-title');
      const scrim=document.createElement('div');
      scrim.className='ibci-scrim';
      const pane=document.createElement('div');
      pane.className='ibci-pane';
      const hd=document.createElement('div');
      hd.className='ibci-hd';
      hd.innerHTML='<div class="ibci-t" id="ib-cabinet-index-title">Index</div><div class="ibci-s">应用目录</div>';
      const list=document.createElement('div');
      list.className='ibci-list';
      const apps=discover();
      for(const [key,b] of apps){
        if(!b.isConnected||b.disabled||b.getAttribute('aria-disabled')==='true')continue;
        const label=b.querySelector('.sb-t')?.textContent.trim()||b.getAttribute('aria-label');
        if(!label)continue;
        const it=document.createElement('button');
        it.type='button';
        it.className='ibci-row';
        it.innerHTML=rowHtml(b,label);
        it.addEventListener('click',()=>launch(key));
        list.append(it);
      }
      const ft=document.createElement('div');
      ft.className='ibci-ft';
      const home=document.createElement('button');
      home.type='button';home.className='ibci-act';home.textContent='切回原生桌面';
      home.addEventListener('click',async()=>{
        close();
        const ok=await window.IBCabinetSettings.select('original');
        if(!ok)notify('桌面切换未完成，请稍后再试。');
      });
      const back=document.createElement('button');
      back.type='button';back.className='ibci-act ghost';back.textContent='返回';
      back.addEventListener('click',close);
      ft.append(home,back);
      pane.append(hd,list,ft);
      menu.append(scrim,pane);
      scrim.addEventListener('click',close);
      document.body.append(menu);
      requestAnimationFrame(()=>{if(menu)menu.classList.add('open')});
      options.onMenu?.(true);
    }
    return {
      open,index,launch,notify,close,
      get menuOpen(){return !!menu||drawerOpen()},
      destroy(){
        clearTimeout(timer);
        close();
        if(menu)menu.remove();
        toast?.remove();
        nativeButtons.clear();
        menu=null;toast=null;
      }
    };
  }
  window.IBCabinetBridge={create};
})();

;

/* Module: cabinet-controller-v13.js */
/* Le Cabinet — opt-in desktop controller.
   Requires storage-v13, renderer-v13 and cabinet-desktop-bridge.
   Unofficial extension; preserve upstream license and notices. */
(function(){
'use strict';
function boot(){
  const d=document,$=id=>d.getElementById(id);
  if($('ib-cabinet-v13-settings'))return;
  const card=$('gd-card'),profile=$('page-profile');
  const section=$('sec-profile-cal'),desk=$('sb-desk');
  if(!card||!profile||!section||!desk||
     !window.IBCabinetStore||!window.IBCabinetRenderer||
     !window.IBCabinetBridge){
    console.warn('[Le Cabinet] 页面结构或依赖不兼容，未启用桌面。');
    return;
  }
  const PREF='ib_m_cabinet_desktop_v1',QUALITY='ib_m_cabinet_quality';
  const store=window.IBCabinetStore;
  let busy=false,generation=0,renderer,bridge;
  function read(key){try{return localStorage.getItem(key);}catch(e){return null;}}
  function save(key,value){try{localStorage.setItem(key,value);}catch(e){}}
  const css=d.createElement('style');
  css.textContent=`
  #sec-profile-cal.ib-cabinet-v13-visible>#sb-desk{
    visibility:hidden!important;pointer-events:none!important
  }
  #ib-cabinet-v13-settings{
    padding:15px 0;border-top:1px solid var(--line);margin-top:12px;
    font-family:inherit
  }
  #ib-cabinet-v13-settings button{
    font-family:inherit;min-height:44px
  }
  #ib-cabinet-v13-settings .cab-actions{
    display:flex;flex-wrap:wrap;gap:8px;margin-top:12px
  }
  #ib-cabinet-v13-settings p{overflow-wrap:anywhere}
  body.ib-cab-mode #topbar,body.ib-cab-mode #top-veil,body.ib-cab-mode #dock{opacity:0!important;pointer-events:none!important;transition:opacity .35s ease,transform .35s ease}
  body.ib-cab-mode #topbar{transform:translateY(-10px)}
  body.ib-cab-mode .theme-drop{opacity:0!important;pointer-events:none!important}
  body.ib-cab-mode #dock{transform:translateY(12px)}
  body.ib-cab-pref #page-profile{visibility:hidden!important}
  body.ib-cab-pref #page-profile #ib-cabinet-v13-settings{visibility:visible!important}
  `;
  d.head.append(css);
  const row=d.createElement('div');
  row.id='ib-cabinet-v13-settings';
  row.innerHTML=
    '<div class="sc-t" style="font-family:var(--serif,serif)">Le Cabinet — 珍奇秘藏室</div>'+
    '<div class="uvseg"><button type="button" data-action="original">IB 原生桌面</button>'+
    '<button type="button" data-action="cabinet">圣诞树桌面</button></div>'+
    '<div class="cab-actions"><button type="button" data-action="import">导入私人场景包</button>'+
    '<button type="button" data-action="remove">删除本地场景</button></div>'+
    '<p class="hint" role="status" aria-live="polite"></p>'+
    '<input type="file" accept=".ibcabinet,application/octet-stream,application/json" hidden>';
  const opts=$('gd-opts');
  card.insertBefore(row,opts?.parentElement===card?opts:null);
  const hint=row.querySelector('p'),input=row.querySelector('input');
  function status(text){
    hint.textContent=text;
    row.querySelectorAll('button').forEach(b=>{
      b.disabled=busy&&b.dataset.action!=='original';
      const selected=b.dataset.action===(renderer?.ready()?'cabinet':'original');
      if(['original','cabinet'].includes(b.dataset.action)){
        b.classList.toggle('on',selected);
        b.setAttribute('aria-pressed',String(selected));
      }
    });
  }
  function visible(){
    return profile.classList.contains('active')&&section.classList.contains('on')&&
      !profile.hidden&&!profile.inert&&!section.hidden&&!section.inert;
  }
  function safeInsets(){
    try{
      const p=d.createElement('div');
      p.style.cssText='position:fixed;left:-9999px;top:0;visibility:hidden;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)';
      d.body.append(p);
      const cs=getComputedStyle(p);
      const t=parseFloat(cs.paddingTop)||0,b=parseFloat(cs.paddingBottom)||0;
      p.remove();
      return {t,b};
    }catch(e){return {t:0,b:0}}
  }
  function fit(frame){
    const height=innerHeight;
    if(d.body.classList.contains('ib-cab-mode')){
      const s=safeInsets();
      frame.style.top=Math.round(s.t)+'px';
      frame.style.bottom=Math.round(s.b)+'px';
      frame.style.height='calc(100% - '+Math.round(s.t+s.b)+'px)';
      return;
    }
    let top=0,bottom=78;
    const bar=$('topbar'),dock=$('dock')||d.querySelector('nav.dock,.bottom-dock');
    function rect(node){
      if(!node||!node.getClientRects().length)return null;
      const s=getComputedStyle(node);
      return s.display==='none'||s.visibility==='hidden'?null:node.getBoundingClientRect();
    }
    const a=rect(bar),b=rect(dock);
    if(a&&a.bottom>0&&a.bottom<height*.32)top=Math.ceil(a.bottom+3);
    if(b&&b.top>height*.55&&b.top<height)bottom=Math.ceil(height-b.top+3);
    frame.style.top=top?top+'px':'var(--satR,0px)';
    frame.style.bottom=bottom+'px';
    frame.style.height='calc(100% - '+frame.style.top+' - '+bottom+'px)';
  }
  function original(message){
    generation++;
    busy=false;
    renderer.stop();
    bridge.close();
    save(PREF,'original');
    d.body.classList.remove('ib-cab-pref');
    status(message||'已恢复原生桌面，Classic 与 SANCTUARY 配置保留。');
  }
  bridge=window.IBCabinetBridge.create({
    onNavigate(){queueMicrotask(()=>renderer.refresh());},
    onMenu(){renderer.refresh();}
  });
  renderer=window.IBCabinetRenderer.create({
    visible,
    blocked:()=>bridge.menuOpen||!!$('drawer')?.classList.contains('open'),
    present:on=>{
      if(section.classList.contains('ib-cabinet-v13-visible')!==on)
        section.classList.toggle('ib-cabinet-v13-visible',on);
      d.body.classList.toggle('ib-cab-mode',!!on);
    },
    fit,
    quality:()=>{
      const value=read(QUALITY);
      return ['0','1','2'].includes(value)?Number(value):1;
    },
    saveQuality:value=>save(QUALITY,String(value)),
    open:i=>bridge.open(i),
    index:()=>bridge.index(),
    failed:reason=>original('场景已停止，原生桌面已恢复：'+reason)
  });
  async function activate(){
    if(busy)return;
    if(renderer.ready()){renderer.refresh();return;}
    const ticket=++generation;
    busy=true;status('正在读取本地场景……');
    try{
      const pack=await store.read();
      if(ticket!==generation)return;
      if(!pack)throw Error('请先导入工坊导出的私人场景包。');
      await renderer.start(pack);
      if(ticket!==generation)return;
      save(PREF,'cabinet');
      d.body.classList.add('ib-cab-pref');
      busy=false;
      status('珍奇秘藏室已启用。返回 Desk 查看；原生桌面配置保留。');
    }catch(e){
      if(ticket!==generation)return;
      original('未能启用：'+e.message);
    }
  }
  row.addEventListener('click',async event=>{
    const button=event.target.closest('button[data-action]');
    if(!button||!row.contains(button))return;
    const action=button.dataset.action;
    if(action==='original'){original();return;}
    if(busy)return;
    if(action==='cabinet'){activate();return;}
    if(action==='import'){
      const ok=confirm('场景包包含可执行代码。只导入自己通过安装工坊生成的文件。格式检查不等于安全认证。是否继续？');
      if(ok)input.click();
      return;
    }
    if(action==='remove'&&confirm('只删除此浏览器中的圣诞树场景，不删除 IB 聊天和记忆。确定继续？')){
      original();busy=true;status('正在删除本地场景……');
      try{await store.remove();busy=false;status('本地场景已删除，下载的备份不受影响。');}
      catch(e){busy=false;status('删除失败：'+e.message);}
    }
  });
  input.addEventListener('change',async()=>{
    const file=input.files?.[0];
    input.value='';
    if(!file||busy)return;
    const ticket=++generation;
    busy=true;status('正在检查私人场景包……');
    try{
      const pack=await store.parse(file);
      if(ticket!==generation)return;
      // An IndexedDB write cannot be cancelled by a later UI action.
      await store.save(pack);
      if(ticket!==generation)return;
      original('新场景包已保存，旧场景已停止。点击「圣诞树桌面」加载新场景。');
    }catch(e){
      if(ticket!==generation)return;
      busy=false;status('导入失败：'+e.message);
    }
  });
  const nativeMode=$('gd-mode');
  function onNativeMode(event){
    if(event.target.closest('button[data-v]'))original();
  }
  nativeMode?.addEventListener('click',onNativeMode);
  const observer=new MutationObserver(()=>renderer.refresh());
  for(const node of [profile,section,d.body,d.documentElement,$('drawer'),$('topbar'),$('dock')]){
    if(node)observer.observe(node,{attributes:true,attributeFilter:['class','hidden','style','inert']});
  }
  // Compatibility for the native application bridge's "return home" action.
  const previousSettings=window.IBCabinetSettings;
  window.IBCabinetSettings={
    select:async value=>{
      if(value==='original'){original();return true;}
      await activate();return renderer.ready();
    },
    getTheme:()=>renderer.ready()?'cabinet':'original'
  };
  window.IBCabinetDesktop={
    activate,
    original,
    destroy(){
      generation++;observer.disconnect();
      nativeMode?.removeEventListener('click',onNativeMode);
      renderer.destroy();bridge.destroy();
      row.remove();css.remove();
      window.IBCabinetSettings=previousSettings;
      delete window.IBCabinetDesktop;
    }
  };
  status('首次使用请导入私人场景包。场景仅保存在当前浏览器，请保留下载备份。');
  if(read(PREF)==='cabinet'){d.body.classList.add('ib-cab-pref');activate();}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});
else boot();
})();

;
