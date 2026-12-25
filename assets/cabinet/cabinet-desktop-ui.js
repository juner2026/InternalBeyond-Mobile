/* Le Cabinet: optional desktop interface. Preserve upstream notices. */
(function(){
  "use strict";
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
    const tools=el("div",nav,"cab-tools"), names=["顶栏","底栏"];
    const toggles=names.map(function(n,i){return btn(tools,"隐藏"+n,function(){a.toggleChrome(i);});});
    btn(tools,"目录",function(){a.index();});
    let signature;
    function status(text,busy,active){
      hint.textContent=text;
      for(const b of [tree,load,remove])b.disabled=busy;
      for(const [b,on] of [[original,!active],[tree,active]]){b.classList.toggle("on",on);b.setAttribute("aria-pressed",String(on));}
    }
    function present(on,apps,nodes,hide){
      if(nav.hidden===on)nav.hidden=!on;
      if(!on)return;
      toggles.forEach(function(b,i){
        if(b.hidden===Boolean(nodes[i]))b.hidden=!nodes[i];
        const label=(hide[i]?"显示":"隐藏")+names[i];if(b.textContent!==label)b.textContent=label;
      });
      const next=JSON.stringify(apps);if(next===signature)return;
      signature=next;sides.forEach(function(n){n.replaceChildren();});
      const half=Math.ceil(apps.length/2);
      apps.forEach(function(app,i){btn(sides[i< half?0:1],app.label,function(){a.launch(app.key);});});
    }
    return {status,present,destroy:function(){nav.remove();row.remove();}};
  }
  window.IBCabinetUI=Object.freeze({create});
})();
