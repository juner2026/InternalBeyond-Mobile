(function(g){
function create(root,el){
 const key=`ward07.v36.typography`;
 const defaults={read:16,book:12,leading:1.95,spacing:.4};
 const pref={...defaults};
 function clamp(n,a,b){return Math.max(a,Math.min(b,n));}
 try{
  const x=JSON.parse(localStorage.getItem(key)||`{}`)||{};
  if(Number.isFinite(x.read))pref.read=clamp(x.read,12,26);
  if(Number.isFinite(x.book))pref.book=clamp(x.book,10,17);
  if([1.65,1.95,2.25].includes(x.leading))pref.leading=x.leading;
  if(Number.isFinite(x.spacing))pref.spacing=clamp(x.spacing,0,2);
 }catch(e){}
 function apply(save){
  root.style.setProperty(`--readSize`,pref.read+`px`);
  root.style.setProperty(`--bookSize`,pref.book+`px`);
  root.style.setProperty(`--readLeading`,String(pref.leading));
  root.style.setProperty(`--readSpacing`,pref.spacing+`px`);
  if(save)try{localStorage.setItem(key,JSON.stringify(pref));}catch(e){}
 }
 apply(false);
 function btn(p,text,fn,cls=``){const b=el(`button`,p,cls,text);b.type=`button`;b.onclick=fn;return b;}
 function tools(parent,where){
  const book=where===`book`;
  const lo=book?10:12,hi=book?17:26;
  const row=el(`div`,parent,`typeTool`);
  const quick=el(`small`,row,`micro`);
  const panel=el(`section`,parent,`typePanel`);
  panel.hidden=true;
  const toggle=btn(row,`Aa`,function(){opened(panel.hidden);},`typeTab`);
  toggle.setAttribute(`aria-label`,`调整阅读排版`);
  function opened(value){panel.hidden=!value;toggle.setAttribute(`aria-expanded`,String(value));}
  opened(false);
  const head=el(`div`,panel,`tHead`);
  el(`i`,head,``,`Typographie`);
  el(`span`,head,``,book?`手帐节选`:`信纸正文`);
  btn(head,`×`,function(){opened(false);}).setAttribute(`aria-label`,`收起排版设置`);
  const line=el(`div`,panel,`sliderLine`);
  btn(line,`A−`,function(){pref[where]--;update();});
  const range=el(`input`,line,``);
  range.type=`range`;range.min=String(lo);range.max=String(hi);range.step=`1`;
  range.setAttribute(`aria-label`,`字号`);
  range.oninput=function(){pref[where]=Number(range.value);update();};
  btn(line,`A+`,function(){pref[where]++;update();});
  const out=el(`output`,line,``);
  const choices=[];
  function choice(label,name,items){
   const group=el(`div`,panel,`typeRow`);
   el(`span`,group,``,label);
   for(const [caption,n] of items){
    const b=btn(group,caption,function(){pref[name]=n;update();});
    choices.push({b,name,n});
   }
  }
  if(book)el(`div`,panel,`micro`,`双页独立设置，长信请轻触纸页展开。`);
  else{
   choice(`行距`,`leading`,[[`紧凑`,1.65],[`标准`,1.95],[`宽松`,2.25]]);
   choice(`字间距`,`spacing`,[[`正常`,0],[`微宽`,.4],[`宽`,1],[`疏`,2]]);
  }
  btn(panel,`恢复默认排版`,function(){pref[where]=defaults[where];if(!book){pref.leading=defaults.leading;pref.spacing=defaults.spacing;}update();},`resetType`);
  function update(save=true){
   pref[where]=clamp(Math.round(pref[where]),lo,hi);
   range.value=String(pref[where]);out.textContent=pref[where]+` px`;
   quick.textContent=(book?`双页字号`:`阅读排版`)+` · `+pref[where]+` px`;
   for(const item of choices){const on=pref[item.name]===item.n;item.b.classList.toggle(`on`,on);item.b.setAttribute(`aria-pressed`,String(on));}
   apply(save);
  }
  update(false);
 }
 return tools;
}
g.IBWard07Typography=Object.freeze({create});
})(globalThis);
