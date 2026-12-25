(function(g){
function create(ui){
 const el=ui.el;
 function button(parent,label,fn,cls=`action`){
  const b=el(`button`,parent,cls,label);
  b.type=`button`;b.onclick=fn;return b;
 }
 function lookup(id){return ui.rows().find(function(l){return l.id===id;});}
 function open(id,back=null){
  const l=lookup(id);
  if(!l){ui.error(Error(`暂时没有这封信`));return;}
  if(l.read){journal(id,back);return;}
  const p=ui.show(`Confidentiel`,back);
  const cap=el(`div`,p,`caption`);
  el(`i`,cap,``,`Dossier scellé`);
  el(`span`,cap,``,`密封医疗通信档案`);
  const pouch=el(`div`,p,`pouch`);
  const card=el(`article`,pouch,`envelope`);
  el(`div`,card,`micro`,`N° `+l.code+` · SERVICE VII`);
  const stamp=el(`img`,card,`envelope-stamp`);
  stamp.src=ui.art(`rabbit`);stamp.alt=``;
  el(`p`,card,`recipient`,`À `+(ui.userName||`Seren`));
  el(`p`,card,``,`From: `+l.from);
  el(`small`,card,``,l.date);
  el(`div`,card,`barcode`);
  const night=ui.mode()===`night`;
  const seal=button(pouch,``,unseal,`seal`);
  seal.setAttribute(`aria-label`,`拆开信封`);
  if(night){
   const line=el(`span`,seal,`suture`);
   for(let i=0;i!==14;i++)el(`span`,line,`stitch`,`×`);
  }else{
   const patch=el(`span`,seal,`plaster`);
   el(`span`,patch,`patch-heart`,`♥`);
  }
  el(`div`,p,`caption`,night?`轻触或横划，拆除缝合线`:`轻触或横划，揭开爱心创可贴`);
  let x=null;
  seal.onpointerdown=function(e){x=e.clientX;seal.setPointerCapture?.(e.pointerId);};
  seal.onpointercancel=function(){x=null;};
  seal.onpointerup=function(e){
   if(x===null)return;
   const delta=Math.abs(e.clientX-x);x=null;
   if(Math.max(delta,55)===delta)unseal();
  };
  async function unseal(){
   if(seal.disabled||!seal.isConnected)return;
   seal.disabled=true;let animation;
   try{
    if(!matchMedia(`(prefers-reduced-motion: reduce)`).matches){
     if(seal.animate){
      animation=seal.animate([{opacity:1,transform:`none`},{opacity:.85,transform:`translate(12px,-10px) rotate(4deg)`},{opacity:0,transform:`translate(65px,-45px) rotate(16deg)`}],{duration:510,fill:`forwards`});
      await animation.finished;
     }
    }
    if(!seal.isConnected)return;
    await ui.ops.markRead(id);
    l.read=true;
    const current=lookup(id);if(current)current.read=true;
    ui.refresh();
    if(seal.isConnected)journal(id,back);
   }catch(e){
    animation?.cancel();seal.disabled=false;
    if(seal.isConnected)ui.error(e);
   }
  }
 }
 function journal(id,back){
  const l=lookup(id);
  if(!l){ui.error(Error(`信件已不存在`));return;}
  const p=ui.show(`Journal intime`,back);
  const meta=el(`div`,p,`bookMeta`);
  el(`strong`,meta,``,l.title);
  el(`small`,meta,``,l.date+` / `+l.code);
  ui.typography?.(p,`book`);
  const scene=el(`div`,p,`bookScene`);
  const book=el(`div`,scene,`book`);
  const left=button(book,``,function(){read(id,false,back);},`leaf left`);
  const right=button(book,``,function(){read(id,true,back);},`leaf right`);
  el(`span`,left,`tape`);
  el(`span`,left,`micro`,`I · `+(ui.userName||`Seren`).toUpperCase());
  el(`span`,left,`pageName`,l.original?`Ma lettre`:`Page libre`);
  el(`small`,left,``,l.original?`我的原信`:`空白便笺`);
  el(`span`,left,`excerpt`,l.original||`这一页留给你。\n\n这封信没有附带原信。`);
  el(`span`,left,`pageFoot`,`Ⅰ　轻触展开`);
  if(l.star)el(`span`,right,`bookmark`);
  el(`span`,right,`micro`,`II · `+l.from.toUpperCase());
  el(`span`,right,`pageName`,l.original?`La réponse`:`La lettre`);
  el(`small`,right,``,l.original?`给我的回信`:`给我的来信`);
  el(`span`,right,`excerpt`,l.body);
  el(`span`,right,`faintSeal`,`✚ VII`);
  el(`span`,right,`pageFoot`,`Ⅱ　轻触展开`);
  const rings=el(`div`,book,`rings`);
  for(let i=0;i!==6;i++)el(`span`,rings,`ring`);
  const actions=el(`div`,p,`bookActions`);
  const fav=button(actions,l.star?`♥ 已收藏`:`♡ 收藏`,async function(){
   if(l.star||fav.disabled)return;
   fav.disabled=true;
   try{
    const ok=await ui.ops.favorite(id);
    if(!ok)throw Error(`收藏失败`);
    l.star=true;
    const current=lookup(id);if(current)current.star=true;
    if(fav.isConnected){fav.textContent=`♥ 已收藏`;el(`span`,right,`bookmark`);}
   }catch(e){ui.error(e);}finally{fav.disabled=l.star;}
  });
  fav.disabled=l.star;
  const fwd=button(actions,`转发`,async function(){
   if(fwd.disabled)return;
   fwd.disabled=true;
   try{await ui.ops.forward(id);}catch(e){ui.error(e);}finally{fwd.disabled=false;}
  });
  button(actions,`专注阅读 ↗`,function(){read(id,true,back);});
  el(`div`,p,`micro motto`,`LE MÉDECIN PRÉSENTE LES MÊMES SYMPTÔMES.`);
 }
 function read(id,reply,back){
  const l=lookup(id);
  if(!l){ui.error(Error(`信件已不存在`));return;}
  const returnBook=function(){journal(id,back);};
  const p=ui.show(reply?(l.original?`La réponse`:`La lettre`):`Ma lettre`,returnBook);
  const meta=el(`div`,p,`bookMeta`);
  el(`strong`,meta,``,reply?l.from:(ui.userName||`Seren`));
  el(`small`,meta,``,l.date+` / `+l.code);
  ui.typography?.(p,`read`);
  const page=el(`article`,p,reply?`reading`:`reading original`);
  el(`div`,page,`letterText`,reply?l.body:(l.original||`这一页没有附带原信。`));
  const row=el(`div`,p,`row`);
  if(l.original)button(row,reply?`查看原信`:`查看回信`,function(){read(id,!reply,back);});
  button(row,`返回手帐`,returnBook);
 }
 return Object.freeze({open,journal,read});
}
g.IBWard07Reader=Object.freeze({create});
})(globalThis);
