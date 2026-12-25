(function(g){
const art=[
 [`scissors`,88,46,15,25,12],
 [`tweezers`,36,64,6,17,-17],
 [`iv`,3,1,39,27,0],
 [`syringe`,45,1,52,9,0],
 [`rabbit`,55,16.5,39,24,0],
 [`foil`,4,36,44,19,0],
 [`jewel`,49,47.8,24,10.8,0],
 [`record`,2.5,67,37.5,23,0],
 [`book`,41,65,57,25,0]
];
const zones=[
 [`iv`,`Prescrire`,`请求来信`,3,1,39,34],
 [`syringe`,`Écrire`,`写一封信`,45,0,53,16],
 [`rabbit`,`La dernière`,`最新来信`,54,16.5,41,30.5],
 [`foil`,`À prendre`,`未读来信`,4,36,44,27],
 [`jewel`,`Favoris`,`收藏`,49,47.5,24,16.5],
 [`record`,`Registre`,`检索病历`,2,66,38,32],
 [`book`,`Les archives`,`私人手帐`,41,65,57,33]
];
function el(tag,parent,cls,text){
 const n=document.createElement(tag);
 if(cls)n.className=cls;
 if(text!==undefined)n.textContent=text;
 if(tag===`button`)n.type=`button`;
 if(tag===`img`){n.alt=``;n.draggable=false;}
 parent.append(n);return n;
}
function rect(n,x,y,w,h){
 Object.assign(n.style,{left:x+`%`,top:y+`%`,width:w+`%`,height:h+`%`});
}
function create(parent,theme,onAction,initial=`day`){
 const root=el(`section`,parent,`ward-home`);
 const wall=el(`img`,root,`wall`);
 const stain=el(`img`,root,`stain`);
 const head=el(`header`,root,`top`);
 const menu=el(`button`,head,`icon`,`☰`);
 menu.setAttribute(`aria-label`,`信箱菜单`);
 menu.onclick=function(){onAction(`menu`);};
 const title=el(`div`,head,`title`);
 el(`i`,title,``,`Clinique des Songes`);
 el(`small`,title,``,`第 七 通 信 科`);
 const toggle=el(`button`,head,`icon`);
 toggle.setAttribute(`aria-label`,`昼夜切换`);
 const desk=el(`div`,root,`desk`);
 const pieces=new Map();
 for(const [key,x,y,w,h,angle] of art){
  const box=el(`div`,desk,`piece`);
  rect(box,x,y,w,h);
  box.style.transform=`rotate(`+angle+`deg)`;
  const holder=key===`foil`?el(`div`,box,`tray`):box;
  const img=el(`img`,holder,`asset`);
  pieces.set(key,{box,holder,img});
 }
 const tray=pieces.get(`foil`).holder;
 const hearts=Array.from({length:8},function(){return el(`img`,tray,`heart`);});
 const buttons=new Map();let badge;
 for(const [key,fr,zh,x,y,w,h] of zones){
  const btn=el(`button`,desk,`hot`);
  rect(btn,x,y,w,h);btn.dataset.key=key;
  const label=el(`span`,btn,`label`);
  el(`i`,label,``,fr);
  el(`span`,label,`cn`,zh);
  if(key===`foil`)badge=el(`em`,label,`badge`,`0`);
  btn.onclick=function(){onAction(key);};
  const box=pieces.get(key).box;
  btn.addEventListener(`pointerdown`,function(){box.classList.add(`pressed`);});
  for(const ev of [`pointerup`,`pointercancel`,`pointerleave`,`blur`])btn.addEventListener(ev,function(){box.classList.remove(`pressed`);});
  buttons.set(key,btn);
 }
 const foot=el(`footer`,root,`foot`);
 el(`i`,foot,``,`À prendre en cas de manque.`);
 el(`span`,foot,``,`思念发作时服用。`);
 el(`small`,foot,``,`WARD VII · V4.0`);
 let mode=`day`;
 function paint(next){
  mode=next===`night`?`night`:`day`;
  root.dataset.mode=mode;
  const p=theme.assets[mode];
  wall.src=p.surface.data;
  const texture=theme.textures[mode];
  stain.hidden=!texture;
  if(texture){stain.src=texture.data;stain.style.opacity=String(texture.opacity);}
  toggle.textContent=mode===`night`?`☼`:`☾`;
  for(const [key,node] of pieces)node.img.src=p[key===`foil`?`foil0`:key].data;
  const base=p.foil0;
  const ratio=base.w/base.h;
  const boxRatio=44/(19*5/3);
  tray.style.width=Math.min(100,100*ratio/boxRatio)+`%`;
  tray.style.height=Math.min(100,100*boxRatio/ratio)+`%`;
  hearts.forEach(function(n,i){
   const a=p[`foil`+(i+1)];
   rect(n,100*(a.x-base.x)/base.w,100*(a.y-base.y)/base.h,100*a.w/base.w,100*a.h/base.h);
   n.src=a.data;
  });
 }
 function update(rows){
  const state=g.IBWard07Pages.page(rows,0);
  hearts.forEach(function(n,i){n.hidden=!state.slots[i]?.unread;});
  badge.textContent=String(state.unread);
  badge.hidden=state.unread===0;
  buttons.get(`foil`).setAttribute(`aria-label`,`未读来信 `+state.unread+` 封`);
 }
 toggle.onclick=function(){
  paint(mode===`day`?`night`:`day`);
  try{localStorage.setItem(`ib_ward07_mode`,mode);}catch(e){}
 };
 paint(initial);update([]);
 return {root,paint,update,get mode(){return mode;},destroy:function(){root.remove();}};
}
g.IBWard07Desk=Object.freeze({create});
})(globalThis);
