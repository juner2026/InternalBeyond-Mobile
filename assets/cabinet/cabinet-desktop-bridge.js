/* Le Cabinet: native IB application bridge. Preserve upstream notices. */
(function(){
  "use strict";
  if(window.IBCabinetBridge)return;
  const routes="chat friends chat beyond memory gallery blog calendar player set set store".split(" ");
  const ids={friends:"sb-frdapp",calendar:"sb-calapp",player:"sb-musicapp",set:"sb-setapp",store:"sb-appstore",fav:"sb-favapp"};
  function create(options={}){
    let menu=null;
    function enabled(b){return Boolean(b?.isConnected && !b.disabled && b.getAttribute("aria-disabled")!=="true");}
    function discover(){
      const apps=new Map();
      for(const b of document.querySelectorAll("button.sb-app[data-dk]")){
        if(!enabled(b)||!b.dataset.dk.startsWith("app:"))continue;
        const key=b.dataset.dk.slice(4);
        if(key && (!apps.has(key)||b.closest("#sb-desk")))apps.set(key,b);
      }
      for(const key in ids){
        const b=document.getElementById(ids[key]);
        if(!apps.has(key) && enabled(b))apps.set(key,b);
      }
      return apps;
    }
    function applications(){
      const list=[];
      for(const [key,b] of discover()){
        const label=b.querySelector(".sb-t")?.textContent.trim()||b.getAttribute("aria-label")||b.title||b.textContent.trim();
        if(label)list.push({key,label});
      }
      return list;
    }
    function close(){if(menu?.open)menu.close();}
    function launch(key){
      const b=discover().get(key);
      if(!enabled(b))return false;
      close(); b.click(); options.onNavigate?.(key); return true;
    }
    function index(){
      if(menu?.open)return;
      menu?.remove();
      menu=document.createElement("dialog");
      if(typeof menu.showModal!=="function"){menu=null;return;}
      menu.id="ib-cabinet-index";
      menu.setAttribute("aria-label","应用目录");
      menu.style.cssText="margin:auto;width:min(86vw,420px);max-height:74vh;overflow:auto;padding:18px;border-radius:18px";
      const grid=document.createElement("div");
      grid.style.cssText="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px";
      function add(label,action){
        const b=document.createElement("button");
        b.type="button";b.textContent=label;b.style.minHeight="44px";
        b.addEventListener("click",action);grid.append(b);
      }
      for(const {key,label} of applications())add(label,function(){launch(key);});
      add("切回原生桌面",function(){close();window.IBCabinetSettings?.select("original");});
      add("返回",close);
      menu.append(grid);document.body.append(menu);
      menu.addEventListener("close",function(){options.onMenu?.(false);});
      menu.showModal();options.onMenu?.(true);
    }
    function open(i){if(Number.isInteger(i) && routes[i] && !launch(routes[i]))index();}
    return {applications,launch,open,index,close,get menuOpen(){return Boolean(menu?.open);},destroy(){close();menu?.remove();menu=null;}};
  }
  window.IBCabinetBridge=Object.freeze({create});
})();
