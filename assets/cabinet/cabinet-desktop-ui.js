/* Le Cabinet: host settings only. The scene owns the desktop UI. Preserve upstream notices. */
(function(){
  "use strict";
  function create(card,opts,a){
    const d=card.ownerDocument;
    let busyNow=false;
    function el(tag,p,cls){const n=d.createElement(tag);if(cls)n.className=cls;p.append(n);return n;}
    function btn(p,label,fn){const b=el("button",p);b.type="button";b.textContent=label;b.addEventListener("click",fn);return b;}
    const row=el("div",card);row.id="ib-cabinet-v13-settings";
    if(opts?.parentNode===card)card.insertBefore(row,opts);
    el("div",row,"sc-t").textContent="桌面外观";
    const choices=el("div",row,"uvseg"), commands=el("div",row,"cab-actions");
    const appearance=card.querySelector("#ib-p7-setting");
    if(appearance)row.insertBefore(appearance,commands);
    const original=btn(choices,"IB 原生桌面",function(event){
      event.stopPropagation();
      if(busyNow)return;
      if(!confirm("确定切回 IB 原生桌面吗？本地圣诞树场景将保留，可随时重新启用。"))return;
      a.original();
    });
    const tree=btn(choices,"圣诞树桌面",function(event){event.stopPropagation();if(!busyNow)a.activate();});
    const file=el("input",row);file.type="file";file.accept=".ibcabinet";file.hidden=true;
    const load=btn(commands,"导入私人场景包",function(){if(confirm("场景包包含可执行代码。仅导入信任的文件，是否继续？"))file.click();});
    const remove=btn(commands,"删除本地场景",function(){if(confirm("只删除当前浏览器中的圣诞树场景，是否继续？"))a.remove();});
    file.addEventListener("change",function(){const f=file.files?.[0];file.value="";if(f)a.importFile(f);});
    const hint=el("p",row,"hint");hint.setAttribute("role","status");
    function status(text,busy,active){
      busyNow=Boolean(busy);
      if(hint.textContent!==text)hint.textContent=text;
      for(const b of [original,tree,load,remove])b.disabled=busyNow;
      for(const [b,on] of [[original,window.IBCabinetDesktopState.selected()==="original"],[tree,active]]){b.classList.toggle("on",on);b.setAttribute("aria-pressed",String(on));}
    }
    return {status,present:function(){},destroy:function(){row.remove();}};
  }
  window.IBCabinetUI=Object.freeze({create});
})();
