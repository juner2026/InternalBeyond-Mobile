/* Le Cabinet: optional desktop interface. Preserve upstream notices. */
(function(){
  "use strict";
  const featured=[["对话","记忆","社交圈","信箱","日志","日程表"],["应用","工作区","共读间","收藏夹","相册","音乐"]];
  function create(card,opts,a){
    const d=card.ownerDocument;
    function el(tag,p,cls){const n=d.createElement(tag);if(cls)n.className=cls;p.append(n);return n;}
    function btn(p,label,fn){const b=el("button",p);b.type="button";b.textContent=label;b.addEventListener("click",fn);return b;}
    const row=el("div",card);row.id="ib-cabinet-v13-settings";
    if(opts?.parentNode===card)card.insertBefore(row,opts);
    el("div",row,"sc-t").textContent="桌面外观";
    const choices=el("div",row,"uvseg"), commands=el("div",row,"cab-actions");
    const original=btn(choices,"IB 原生桌面",function(){a.original();});
    const tree=btn(choices,"圣诞树桌面",function(){a.activate();});
    const file=el("input",row);file.type="file";file.accept=".ibcabinet";file.hidden=true;
    const load=btn(commands,"导入私人场景包",function(){if(confirm("场景包包含可执行代码。仅导入信任的文件，是否继续？"))file.click();});
    const remove=btn(commands,"删除本地场景",function(){if(confirm("只删除当前浏览器中的圣诞树场景，是否继续？"))a.remove();});
    file.addEventListener("change",function(){const f=file.files?.[0];file.value="";if(f)a.importFile(f);});
    const hint=el("p",row,"hint");hint.setAttribute("role","status");
    const nav=el("nav",d.body);nav.id="ib-cabinet-shortcuts";nav.hidden=true;
    nav.setAttribute("aria-label","圣诞树桌面应用");
    const sides=[el("div",nav,"cab-side cab-left"),el("div",nav,"cab-side cab-right")];
    btn(el("div",nav,"cab-tools"),"目录",function(){a.index();});
    let signature;
    function status(text,busy,active){
      if(hint.textContent!==text)hint.textContent=text;
      for(const b of [tree,load,remove])b.disabled=busy;
      for(const [b,on] of [[original,!active],[tree,active]]){b.classList.toggle("on",on);b.setAttribute("aria-pressed",String(on));}
    }
    function present(on,apps){
      if(nav.hidden===on)nav.hidden=!on;
      if(!on)return;
      const next=JSON.stringify(apps);if(next===signature)return;
      signature=next;
      const labels=new Map(apps.map(function(app){return [app.label,app];}));
      sides.forEach(function(side,i){
        side.replaceChildren();
        featured[i].forEach(function(label,j){
          const app=labels.get(label);if(!app)return;
          const b=btn(side,app.label,function(){a.launch(app.key);});b.style.gridRow=String(j+1);
        });
      });
    }
    return {status,present,destroy:function(){nav.remove();row.remove();}};
  }
  window.IBCabinetUI=Object.freeze({create});
})();
