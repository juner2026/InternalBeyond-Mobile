(function(g){
function create(ui){
 const el=ui.el;
 function button(parent,label,fn,cls=`action`){
  const b=el(`button`,parent,cls,label);
  b.type=`button`;b.onclick=fn;return b;
 }
 function record(parent,l,back){
  const b=button(parent,``,function(){ui.open(l.id,back);},`record`);
  const stamp=el(`span`,b,`stamp`);
  const img=el(`img`,stamp,`stamp-image`);
  img.alt=``;img.src=ui.art(`rabbit`);
  const info=el(`span`,b,`record-info`);
  el(`small`,info,`meta`,`N° `+l.code+` · `+l.date);
  el(`strong`,info,`sender`,l.from);
  el(`small`,info,`subject`,l.title);
  if(l.star)el(`span`,b,`bookmark`,``);
  if(!l.read)el(`span`,b,`unread`,`♥`);
 }
 function records(parent,rows,back){
  parent.replaceChildren();
  if(!rows.length){el(`div`,parent,`empty`,`这里还没有信。`);return;}
  let cursor=0;
  function more(){
   const list=rows.slice(cursor,cursor+30);
   for(const l of list)record(parent,l,back);
   cursor+=list.length;
   if(rows.length!==cursor){
    const next=button(parent,`继续翻阅 · `+(rows.length-cursor),function(){next.remove();more();},`action more`);
   }
  }
  more();
 }
 function archives(star=false){
  const rows=ui.rows().filter(function(l){return star?l.star:true;});
  const back=function(){archives(star);};
  const p=ui.show(`Les archives`);
  const bar=el(`div`,p,`indexBar`);
  el(`b`,bar,``,star?`Mes précieux`:`Dossiers privés`);
  button(bar,`检索病历　⌕`,function(){search(``,back);});
  el(`div`,p,`micro`,`私人通信档案　/　`+rows.length+` 封`);
  const tabs=el(`div`,p,`tabset`);
  button(tabs,`全部来信`,function(){archives(false);},star?`tab`:`tab on`);
  button(tabs,`丝带收藏`,function(){archives(true);},star?`tab on`:`tab`);
  const file=el(`div`,p,`file`);
  el(`div`,file,`micro`,`SEREN · CONFIDENTIEL`);
  records(el(`div`,file,`records`),rows,back);
 }
 function search(term=``,back=null){
  const p=ui.show(`Le registre`,back);
  const sheet=el(`div`,p,`sheet`);
  el(`span`,sheet,`clip`);
  el(`div`,sheet,`micro`,`REGISTRE MÉDICAL · VII`);
  const label=el(`label`,sheet,``,`检索登记`);
  const q=el(`input`,label,`search-input`);
  q.type=`search`;q.placeholder=`邮编、姓名、信件正文……`;q.value=term;
  const result=el(`div`,sheet,`records`);
  function refresh(){
   const value=q.value;
   const matches=ui.ops.search(ui.rows(),value);
   records(result,matches,function(){search(value,back);});
  }
  q.addEventListener(`input`,refresh);refresh();
 }
 function blister(index){
  const rows=ui.rows();
  const pages=g.IBWard07Pages;
  const first=pages.page(rows,0);
  const n=index===undefined?(first.unreadPages[0]??0):index;
  const state=pages.page(rows,n);
  const p=ui.show(`À prendre`);
  const cap=el(`div`,p,`caption`);
  el(`i`,cap,``,`Les cœurs de verre`);
  el(`span`,cap,``,`未读来信 · `+state.unread+` 枚`);
  const grid=el(`div`,p,`blister`);
  state.slots.forEach(function(slot,i){
   const b=el(`button`,grid,`pill`);
   b.type=`button`;
   b.disabled=!slot?.unread;
   b.setAttribute(`aria-label`,slot?.unread?`打开 `+slot.code:`空药槽`);
   const icon=el(`span`,b,`pill-icon`,slot?.unread?`♥`:`♡`);
   el(`small`,b,``,slot?.unread?slot.code:`·`);
   if(!slot?.unread)return;
   b.onclick=async function(){
    b.disabled=true;
    try{
     if(!matchMedia(`(prefers-reduced-motion: reduce)`).matches){
      if(icon.animate)await icon.animate([{transform:`scale(1)`},{transform:`scale(.78)`},{transform:`translateY(25px) scale(1.05)`,opacity:0}],{duration:370}).finished;
     }
     if(b.isConnected)await ui.open(slot.id,function(){blister(state.current);});
    }catch(e){if(b.isConnected)ui.error(e);}finally{b.disabled=false;}
   };
  });
  if(state.pages!==1){
   const nav=el(`div`,p,`row`);
   const prev=button(nav,`上一板`,function(){blister(state.previous);});
   prev.disabled=state.previous===null;
   el(`span`,nav,`micro`,String(state.current+1)+` / `+state.pages);
   const next=button(nav,`下一板`,function(){blister(state.next);});
   next.disabled=state.next===null;
  }
  const hint=el(`div`,p,`empty`);
  el(`i`,hint,``,`À prendre en cas de manque.`);
  el(`p`,hint,``,state.unread?`按下爱心，取出一封信。`:`今天的信都读完了。`);
 }
 return Object.freeze({archives,search,blister});
}
g.IBWard07Archives=Object.freeze({create});
})(globalThis);
