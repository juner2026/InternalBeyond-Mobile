/* Le Cabinet: optional desktop controller. Preserve upstream notices. */
(function(){
  "use strict";
  function boot(){
    const d=document;
    function id(k){return d.getElementById(k);}
    const card=id("gd-card"),page=id("page-profile"),section=id("sec-profile-cal"),desk=id("sb-desk");
    const {IBCabinetStore:S,IBCabinetUI:U,IBCabinetRenderer:R,IBCabinetBridge:B,IBCabinetDesktopState:T,IBCabinetVisibility:V}=window;
    if(!card||!page||!section||!desk||!S||!U||!R||!B||!T||!V||id("ib-cabinet-v13-settings"))return;
    let writing=false;
    function refresh(){renderer.refresh();}
    function activate(){return writing?false:state.activate();}
    const bridge=B.create({onMenu:refresh,onNavigate:function(){refresh();requestAnimationFrame(refresh);}});
    const ui=U.create(card,id("gd-opts"),{original:function(){state.original();},activate,importFile:change,remove:function(){return change(null);},index:function(){bridge.index();},launch:function(k){bridge.launch(k);},toggleChrome:function(i){view.toggle(i);refresh();}});
    const view=V.create(page,section,desk,bridge,ui);
    const renderer=R.create({visible:view.visible,blocked:view.blocked,present:view.present,open:function(i){bridge.open(i);},index:function(config){bridge.index(config);},failed:function(m){state.failed(m);}});
    const state=T.create(S,renderer,function(text,busy,on){ui.status(text,busy||writing,on);},function(){bridge.close();});
    async function change(file){
      if(writing)return;
      writing=true;ui.status("正在处理本地场景……",true,renderer.ready());
      try{
        if(file)await S.save(await S.parse(file));else await S.remove();
        if(T.selected()==="cabinet")state.original();else state.suspend();
        writing=false;
        ui.status(file?"已导入，可选择圣诞树桌面。":"本地场景已删除。",false,false);
      }catch(e){writing=false;ui.status("操作失败："+e.message,false,renderer.ready());}
    }
    window.IBCabinetSettings={select:function(mode){return mode==="original"?state.original():mode==="cabinet"?activate():false;},suspend:state.suspend};
    const attrs=["class","style","hidden","inert","aria-hidden"];
    const watch=new MutationObserver(refresh);
    for(const node of [page,section,desk,id("drawer"),d.body,d.documentElement]){
      if(node)watch.observe(node,{attributes:true,attributeFilter:attrs});
    }
    new MutationObserver(refresh).observe(desk,{childList:true,subtree:true,attributes:true,attributeFilter:["disabled","aria-disabled","aria-label","data-dk"]});
    new MutationObserver(refresh).observe(d.body,{subtree:true,attributes:true,attributeFilter:["open"]});
    state.restore();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();
