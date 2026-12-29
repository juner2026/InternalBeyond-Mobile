(function(g){
let instance=null;
const stationery=new URL(`ward07-stationery.css`,document.currentScript.src);
function styleMail(root){
 const link=document.createElement(`link`);
 link.rel=`stylesheet`;link.href=stationery.href;root.append(link);
}
function install(api){
 if(instance){instance.sync();return instance;}
 const d=document;
 function id(k){return d.getElementById(k);}
 const page=id(`page-letters`),box=id(`sec-letters-box`),select=id(`m-letter-ai`),write=id(`m-letter-write`);
 if(!page||!box||!select||!write||!id(`m-letters`)||!id(`m-letter-req`))return null;
 const key=`ib_ward07_enabled_v1`;
 const bar=d.createElement(`div`),stage=d.createElement(`div`),style=d.createElement(`style`);
 bar.id=`ib-ward07-tools`;stage.id=`ib-ward07-stage`;stage.hidden=true;
 bar.style.cssText=`display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:8px 0`;
 style.textContent=`#ib-ward07-stage[hidden]{display:none!important}#ib-ward07-stage:not([hidden]){position:fixed!important;inset:0!important;display:block!important;width:100%!important;height:100vh;height:100dvh;margin:0!important;padding:0!important;overflow:auto;overscroll-behavior:contain;z-index:9000;background:#e8d8d8;scrollbar-width:none}body.ward07-full #topbar,body.ward07-full #dock,body.ward07-full #ib-ward07-tools,body.ward07-full #theme-drop{display:none!important}body.ward07-full #fw-pick:not([hidden]){z-index:9100!important}`;
 d.head.append(style);styleMail(d.head);box.prepend(bar);d.body.append(stage);
 let controller=null,busy=false,active=false,installed=false;
 function button(text,fn){const b=d.createElement(`button`);b.type=`button`;b.className=`btn mini`;b.textContent=text;b.onclick=fn;bar.append(b);return b;}
 const picker=d.createElement(`input`);picker.type=`file`;picker.accept=`.html,.htm,text/html`;picker.hidden=true;bar.append(picker);
 const toggle=button(`第七病房`,function(){if(busy)return;if(!installed)picker.click();else activate();});
 const imp=button(`导入私人信箱`,function(){if(!busy)picker.click();});
 const status=d.createElement(`small`);bar.append(status);
 function lock(v){busy=v;toggle.disabled=v;imp.disabled=v;}
 function remember(v){try{localStorage.setItem(key,v?`1`:`0`);}catch(e){}}
 function wanted(){try{return localStorage.getItem(key)===`1`;}catch(e){return false;}}
 function reconcile(){
  let show=active;
  if(!controller||!page.matches(`.active`)||!box.matches(`.on`))show=false;
  if(!page.isConnected||box.closest(`[hidden],[inert],[aria-hidden=true]`))show=false;
  if(id(`drawer`)?.matches(`.open`))show=false;
  stage.hidden=!show;d.body.classList.toggle(`ward07-full`,show);
 }
 const watch=new MutationObserver(reconcile);
 for(const n of [page,box,id(`drawer`)])if(n)watch.observe(n,{attributes:true,attributeFilter:[`class`,`hidden`,`inert`,`aria-hidden`]});
 g.addEventListener(`pageshow`,reconcile);
 function native(save){active=false;reconcile();toggle.textContent=`返回第七病房`;if(save)remember(false);}
 function reveal(){native(false);select.scrollIntoView({block:`center`});}
 const host={...api,exit:function(){native(true);bar.scrollIntoView({block:`start`});},scrollTop:function(){stage.scrollTop=0;},importTheme:function(){if(!busy)picker.click();},openRequest:function(){reveal();select.focus({preventScroll:true});status.textContent=`请选择寄信人，再点击接收信件。`;},openCompose:function(){reveal();if(!write.disabled)write.click();else status.textContent=`暂时无法写信`;}};
 function tune(c){
  const root=c.element.shadowRoot;
  if(!root)return;
  const s=d.createElement(`style`);
  s.textContent=`.ward-home,.surface{min-height:100svh}.top{padding-top:calc(12px + env(safe-area-inset-top,0px))}.title{font-size:clamp(19px,5.3vw,29px)}.ward-home,.surface,.ward-home button,.title i,.label i,.foot i{font-family:Georgia,Times New Roman,Noto Serif SC,Songti SC,serif!important}.title i,.label i,.foot i{font-weight:400!important;font-style:italic!important}.label{letter-spacing:1.6px}.foot{padding:19px 0 calc(22px + env(safe-area-inset-bottom,0px))}`;
  root.append(s);styleMail(root);
  const home=root.querySelector(`.ward-home`);
  function color(){if(c===controller)stage.style.backgroundColor=home?.dataset.mode===`night`?`#10192b`:`#e8d8d8`;}
  if(home)new MutationObserver(color).observe(home,{attributes:true,attributeFilter:[`data-mode`]});color();
 }
 async function activate(record){
  if(busy)return;lock(true);status.textContent=`正在打开第七病房…`;
  try{
   if(controller?!record:false){await controller.reload();controller.goHome();}
   else{
    const saved=record||await g.IBWard07Store.load();
    if(!saved?.theme)throw Error(`请先导入离线邮局成品`);
    const wrap=d.createElement(`div`);stage.append(wrap);
    let next;
    try{next=await g.IBWard07Controller.mount(wrap,host,saved.theme);}catch(e){wrap.remove();throw e;}
    controller?.destroy();
    for(const child of Array.from(stage.children))if(child!==wrap)child.remove();
    controller=next;tune(controller);
   }
   installed=true;active=true;reconcile();stage.scrollTop=0;remember(true);status.textContent=``;
  }catch(e){native(false);status.textContent=e.message||`信箱主题加载失败`;}
  finally{lock(false);}
 }
 picker.onchange=async function(){
  const file=picker.files?.[0];picker.value=``;
  if(!file||busy)return;
  lock(true);status.textContent=`正在验证昼夜贴图…`;let record;
  try{record=await g.IBWard07Store.install(file);installed=true;}
  catch(e){native(false);status.textContent=e.message||`导入失败`;}
  finally{lock(false);}
  if(record)await activate(record);
 };
 async function sync(){reconcile();if(busy||!controller)return;try{await controller.reload();}catch(e){native(false);status.textContent=`信件刷新失败，原生信箱可用`;}}
 instance=Object.freeze({sync,activate,native});lock(true);
 g.IBWard07Store.load().then(function(record){installed=Boolean(record?.theme);lock(false);if(installed?wanted():false)return activate(record);}).catch(function(){lock(false);status.textContent=`本地主题暂时无法读取`;});
 return instance;
}
g.IBWard07Host=Object.freeze({install});
})(globalThis);
