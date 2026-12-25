(function(g){
`use strict`;
let instance=null;
function install(api){
 if(instance){instance.sync();return instance;}
 const d=document;
 const box=d.getElementById(`sec-letters-box`);
 const list=d.getElementById(`m-letters`);
 const select=d.getElementById(`m-letter-ai`);
 const write=d.getElementById(`m-letter-write`);
 const request=d.getElementById(`m-letter-req`);
 if(!box||!list||!select||!write||!request)return null;
 const key=`ib_ward07_enabled_v1`;
 const bar=d.createElement(`div`);
 bar.id=`ib-ward07-tools`;
 Object.assign(bar.style,{display:`flex`,alignItems:`center`,flexWrap:`wrap`,gap:`8px`,padding:`8px 0`});
 const stage=d.createElement(`div`);
 stage.id=`ib-ward07-stage`;stage.hidden=true;
 const style=d.createElement(`style`);
 style.textContent=`#sec-letters-box.ward07-active .pg-hero,#sec-letters-box.ward07-active .tool-row,#sec-letters-box.ward07-active .lreq,#sec-letters-box.ward07-active #m-letters,#sec-letters-box.ward07-active #m-letters-nomatch{display:none!important}#ib-ward07-stage[hidden]{display:none!important}`;
 box.prepend(style,bar,stage);
 function button(text,fn){
  const b=d.createElement(`button`);b.type=`button`;b.className=`btn mini`;b.textContent=text;b.onclick=fn;bar.append(b);return b;
 }
 const picker=d.createElement(`input`);
 picker.type=`file`;picker.accept=`.html,.htm,text/html`;picker.hidden=true;bar.append(picker);
 let controller=null,busy=false,active=false,installed=false;
 let ticket=0;
 const toggle=button(`第七病房`,async function(){
  if(busy)return;
  if(active){native(true);return;}
  if(!installed){picker.click();return;}
  await activate();
 });
 const importBtn=button(`导入私人信箱`,function(){if(!busy)picker.click();});
 const status=d.createElement(`small`);status.setAttribute(`role`,`status`);bar.append(status);
 function message(text){status.textContent=text;}
 function lock(value){busy=value;toggle.disabled=value;importBtn.disabled=value;}
 function remember(value){try{localStorage.setItem(key,value?`1`:`0`);}catch(e){}}
 function wanted(){try{return localStorage.getItem(key)===`1`;}catch(e){return false;}}
 function native(save){
  active=false;stage.hidden=true;
  box.classList.remove(`ward07-active`);
  toggle.textContent=`第七病房`;
  toggle.setAttribute(`aria-pressed`,`false`);
  if(save)remember(false);
 }
 function present(){
  active=true;stage.hidden=false;
  box.classList.add(`ward07-active`);
  toggle.textContent=`原生信箱`;
  toggle.setAttribute(`aria-pressed`,`true`);
  remember(true);message(``);
 }
 function reveal(){
  native(false);
  toggle.textContent=`返回第七病房`;
  select.scrollIntoView({block:`center`});
 }
 const host={
  getAll:api.getAll,get:api.get,put:api.put,
  name:api.name,postal:api.postal,favorite:api.favorite,forward:api.forward,
  demoId:api.demoId,deletedFlag:api.deletedFlag,userName:api.userName,
  exit:function(){native(true);},
  scrollTop:function(){if(active)bar.scrollIntoView({block:`start`});},
  openRequest:function(){
   reveal();select.focus({preventScroll:true});
   message(`请选择寄信人，再点击接收信件。`);
  },
  openCompose:function(){
   reveal();
   if(write.disabled){message(`当前暂时无法写信`);return;}
   write.click();
  }
 };
 async function activate(record){
  if(busy)return;
  lock(true);message(`正在打开第七病房…`);
  const token=++ticket;
  try{
   const saved=record||await g.IBWard07Store.load();
   if(!saved?.theme)throw Error(`请先导入离线邮局成品`);
   installed=true;
   if(controller&&!record){await controller.reload();controller.goHome();}
   else{
    const wrap=d.createElement(`div`);stage.append(wrap);
    let next;
    try{next=await g.IBWard07Controller.mount(wrap,host,saved.theme);}catch(e){wrap.remove();throw e;}
    if(token!==ticket){next.destroy();wrap.remove();return;}
    if(controller)controller.destroy();
    for(const child of Array.from(stage.children))if(child!==wrap)child.remove();
    controller=next;
   }
   present();
  }catch(e){native(false);message(e?.message||`信箱主题加载失败`);}
  finally{lock(false);}
 }
 picker.onchange=async function(){
  const file=picker.files?.[0];picker.value=``;
  if(!file||busy)return;
  lock(true);message(`正在验证昼夜贴图…`);
  let record;
  try{record=await g.IBWard07Store.install(file);installed=true;}
  catch(e){message(e?.message||`导入失败，原信箱保留`);}
  finally{lock(false);}
  if(record)await activate(record);
 };
 async function sync(){
  if(busy||!controller)return;
  try{await controller.reload();}catch(e){message(`信件刷新失败，可切回原生信箱`);}
 }
 instance=Object.freeze({sync,activate,native});
 lock(true);
 g.IBWard07Store.load().then(function(record){
  installed=Boolean(record?.theme);lock(false);
  if(installed?wanted():false)return activate(record);
 }).catch(function(){lock(false);message(`本地主题暂时无法读取，原生信箱可用`);});
 return instance;
}
g.IBWard07Host=Object.freeze({install});
})(globalThis);
