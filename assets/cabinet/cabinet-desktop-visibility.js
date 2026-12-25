/* Le Cabinet: desktop visibility and bar preferences. */
(function(){
  "use strict";
  function create(page,section,desk,bridge,ui){
    const d=page.ownerDocument;
    function id(key){return d.getElementById(key);}
    const keys=["ib_m_cabinet_hide_top","ib_m_cabinet_hide_bottom"];
    const hidden=keys.map(function(key){try{return localStorage.getItem(key)==="1";}catch(e){return false;}});
    const cls="ib-cabinet-chrome-hidden";
    let last=[];
    function mark(n,key,on){if(n?.classList.contains(key)!==on)n?.classList.toggle(key,on);}
    function visible(){
      if(!page.matches(".active")||!section.matches(".on"))return false;
      if(desk.closest("[hidden],[inert],[aria-hidden=true]"))return false;
      return Boolean(desk.getClientRects().length);
    }
    function blocked(){return Boolean(bridge.menuOpen||id("drawer")?.matches(".open")||d.querySelector("dialog[open]"));}
    function present(show){
      const on=show?!blocked():false;
      const nodes=[id("topbar"),id("dock")||d.querySelector("nav.dock,.bottom-dock")];
      mark(section,"ib-cabinet-v13-visible",Boolean(show));
      for(const n of last)if(!nodes.includes(n))mark(n,cls,false);
      last=nodes;
      nodes.forEach(function(n,i){mark(n,cls,on?hidden[i]:false);});
      ui.present(on,on?bridge.applications():[],nodes,hidden);
    }
    function toggle(i){
      if(i!==0){if(i!==1)return;}
      hidden[i]=!hidden[i];
      try{localStorage.setItem(keys[i],hidden[i]?"1":"0");}catch(e){}
    }
    return {visible,blocked,present,toggle};
  }
  window.IBCabinetVisibility=Object.freeze({create});
})();
