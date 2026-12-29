/* Le Cabinet: hide native chrome only while the Cabinet desktop is visible. */
(function(){
  "use strict";
  function create(page,section,desk,bridge,ui){
    const d=page.ownerDocument;
    function id(key){return d.getElementById(key);}
    const cls="ib-cabinet-chrome-hidden";
    let last=[];
    function mark(n,key,on){if(n?.classList.contains(key)!==on)n?.classList.toggle(key,on);}
    function visible(){
      if(d.body.classList.contains("ib-pulsation-desk"))return false;
      if(!page.matches(".active")||!section.matches(".on"))return false;
      if(desk.closest("[hidden],[inert],[aria-hidden=true]"))return false;
      return Boolean(desk.getClientRects().length);
    }
    function blocked(){return Boolean(bridge.menuOpen||id("drawer")?.matches(".open")||d.querySelector("dialog[open]"));}
    function present(show){
      const on=show?!blocked():false;
      const nodes=[id("topbar"),id("dock")||d.querySelector("nav.dock,.bottom-dock"),id("dw-wx"),id("hc-wx"),id("theme-drop")].filter(Boolean);
      mark(section,"ib-cabinet-v13-visible",Boolean(show));
      for(const n of last)if(!nodes.includes(n))mark(n,cls,false);
      last=nodes;nodes.forEach(function(n){mark(n,cls,Boolean(show));});
      ui.present(on,on?bridge.applications():[]);
    }
    return {visible,blocked,present,toggle:function(){}};
  }
  window.IBCabinetVisibility=Object.freeze({create});
})();
