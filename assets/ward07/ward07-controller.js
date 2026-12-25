(function(g){
`use strict`;
const base=new URL(`.`,document.currentScript.src);
async function mount(container,host,theme){
 if(!container||!theme?.assets)throw Error(`第七病房主题尚未安装`);
 const mail=g.IBWard07Mail.create(host);
 const ops=g.IBWard07Actions.create(host);
 const shell=document.createElement(`div`);
 const shadow=shell.attachShadow({mode:`open`});
 let disposed=false,revision=0,rows=[],desk,reader,archives;
 let marking=false,progress=``;
 function el(tag,parent,cls,text){
  const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(text!==undefined)n.textContent=String(text);
  if(tag===`button`)n.type=`button`;
  parent.append(n);return n;
 }
 function css(name){
  return new Promise(function(resolve,reject){
   const link=document.createElement(`link`);
   link.rel=`stylesheet`;link.href=new URL(name,base).href;
   link.onload=resolve;
   link.onerror=function(){reject(Error(`信箱样式加载失败`));};
   shadow.append(link);
  });
 }
 shell.hidden=true;container.append(shell);
 try{
  await Promise.all([css(`ward07-desk.css`),css(`ward07-reader.css`)]);
  rows=await mail.list();
 }catch(e){shell.remove();throw e;}
 const frame=el(`div`,shadow,`ward-frame`);
 const home=el(`div`,frame,`home`);
 const surface=el(`section`,frame,`surface`);
 const notice=el(`div`,frame,`ward-notice`);
 notice.setAttribute(`role`,`alert`);notice.hidden=true;
 Object.assign(notice.style,{position:`sticky`,bottom:`12px`,padding:`12px`,background:`#572639`,color:`#fff`,zIndex:`12`,textAlign:`center`});
 let timer;
 function error(e){
  if(disposed)return;
  notice.textContent=e?.message||`操作失败，请稍后重试`;
  notice.hidden=false;clearTimeout(timer);
  timer=setTimeout(function(){notice.hidden=true;},4000);
 }
 function top(){
  if(typeof host.scrollTop===`function`)host.scrollTop();
  else container.scrollTop=0;
 }
 function updateMarkButton(){
  const b=surface.querySelector(`[data-mark-all]`);
  if(!b)return;
  const count=rows.filter(function(l){return !l.read;}).length;
  b.textContent=marking?progress:count?`全部标为已读 · `+count+` 封`:`全部已读`;
  b.disabled=marking||count===0;
  b.setAttribute(`aria-busy`,String(marking));
 }
 function refresh(){if(!disposed){desk.update(rows);updateMarkButton();}}
 async function reload(){
  const ticket=++revision;
  const next=await mail.list();
  if(disposed||ticket!==revision)return;
  rows=next;refresh();
 }
 async function markAllRead(){
  if(marking||disposed)return;
  const ids=Array.from(new Set(rows.filter(function(l){return !l.read;}).map(function(l){return l.id;})));
  if(!ids.length){updateMarkButton();return;}
  if(!g.confirm(`确定将当前 `+ids.length+` 封未读来信全部标为已读吗？\n\n不会删除信件或改变收藏。之后收到的新信仍会显示未读。`))return;
  marking=true;progress=`正在标记 · 0 / `+ids.length;updateMarkButton();
  let done=0,failed=0;
  const saved=new Set();
  try{
   for(const id of ids){
    if(disposed)return;
    try{
     await ops.markRead(id);
     saved.add(id);done++;
     const row=rows.find(function(l){return l.id===id;});
     if(row)row.read=true;
    }catch(e){failed++;}
    progress=`正在标记 · `+(done+failed)+` / `+ids.length;
    if((done+failed)%5===0)refresh();else updateMarkButton();
   }
   if(disposed)return;
   revision++;
   for(const l of rows)if(saved.has(l.id))l.read=true;
   refresh();
   try{await reload();}catch(e){error(Error(`已标记 `+done+` 封，信箱刷新失败，请稍后刷新。`));return;}
   if(disposed)return;
   if(failed){error(Error(`已标记 `+done+` 封，`+failed+` 封未能处理，请刷新后重试。`));}
   else{error(Error(`已将 `+done+` 封来信标为已读。`));}
  }catch(e){error(e);}finally{marking=false;progress=``;refresh();}
 }
 function goHome(){
  if(disposed)return;
  surface.replaceChildren();surface.hidden=true;home.hidden=false;
  refresh();top();
 }
 function button(p,label,fn,cls=`action`){
  const b=el(`button`,p,cls,label);
  b.onclick=fn;return b;
 }
 function show(title,back){
  home.hidden=true;surface.hidden=false;
  surface.dataset.mode=desk.mode;
  surface.replaceChildren();
  const header=el(`header`,surface,`top`);
  button(header,`‹`,back||goHome,`icon`).setAttribute(`aria-label`,`返回`);
  const heading=el(`div`,header,`title`);
  el(`i`,heading,``,title);
  el(`small`,heading,``,`第 七 通 信 科`);
  button(header,`⌂`,goHome,`icon`).setAttribute(`aria-label`,`信箱首页`);
  const main=el(`main`,surface,``);top();return main;
 }
 const typography=g.IBWard07Typography.create(frame,el);
 const ui={el,show,error,refresh,ops,typography,userName:host.userName||`Seren`,rows:function(){return rows;},mode:function(){return desk.mode;},art:function(key){return theme.assets[desk.mode][key].data;},open:function(id,back){return reader.open(id,back);}};
 reader=g.IBWard07Reader.create(ui);
 archives=g.IBWard07Archives.create(ui);
 const items=[[`iv`,`请求来信`],[`syringe`,`写一封信`],[`rabbit`,`最新来信`],[`foil`,`爱心药板 · 未读来信`],[`jewel`,`丝带收藏`],[`record`,`检索病历`],[`book`,`私人手帐`]];
 function menu(){
  const p=show(`Sommaire`);
  const sheet=el(`div`,p,`sheet`);
  el(`span`,sheet,`clip`);
  el(`div`,sheet,`micro`,`SERVICE VII · 第七通信科`);
  function entry(label,fn){
   const b=button(sheet,label,fn);
   Object.assign(b.style,{display:`block`,width:`100%`,textAlign:`left`});return b;
  }
  for(const [key,label] of items)entry(label,function(){action(key);});
  const divider=el(`div`,sheet,`micro`,`RÉGLAGES · 信箱管理`);
  divider.style.marginTop=`24px`;
  const mark=entry(`全部标为已读`,markAllRead);
  mark.dataset.markAll=`1`;
  mark.style.color=`var(--red)`;
  mark.setAttribute(`aria-live`,`polite`);
  updateMarkButton();
  entry(`刷新信箱`,async function(){
   try{await reload();if(sheet.isConnected)goHome();}catch(e){error(e);}
  });
  if(typeof host.importTheme===`function`)entry(`导入私人信箱`,function(){host.importTheme();});
  if(typeof host.exit===`function`)entry(`返回 IB 原生信箱`,function(){host.exit();});
 }
 let navigating=false;
 async function nativeForm(name){
  if(navigating)return;
  if(typeof host[name]!==`function`)throw Error(`原生信箱入口尚未连接`);
  navigating=true;
  try{await host[name]();}finally{navigating=false;}
 }
 async function action(key){
  if(disposed)return;
  try{
   switch(key){
    case `menu`:menu();break;
    case `iv`:await nativeForm(`openRequest`);break;
    case `syringe`:await nativeForm(`openCompose`);break;
    case `rabbit`:if(rows.length)reader.open(rows[0].id,goHome);else el(`div`,show(`La dernière`),`empty`,`暂时还没有来信。`);break;
    case `foil`:archives.blister();break;
    case `jewel`:archives.archives(true);break;
    case `record`:archives.search();break;
    case `book`:archives.archives(false);break;
   }
  }catch(e){error(e);}
 }
 let initial=`day`;
 try{if(localStorage.getItem(`ib_ward07_mode`)===`night`)initial=`night`;}catch(e){}
 try{
  desk=g.IBWard07Desk.create(home,theme,action,initial);
  surface.hidden=true;refresh();shell.hidden=false;
 }catch(e){shell.remove();throw e;}
 function destroy(){
  disposed=true;revision++;clearTimeout(timer);
  rows=[];desk.destroy();shell.remove();
 }
 return Object.freeze({reload,goHome,destroy,action,element:shell});
}
g.IBWard07Controller=Object.freeze({mount});
})(globalThis);
