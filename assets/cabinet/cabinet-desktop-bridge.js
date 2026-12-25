/* Le Cabinet: native IB application bridge. Preserve upstream notices. */
(function(){
  "use strict";
  if(window.IBCabinetBridge)return;
  const routes="chat friends chat beyond memory gallery blog calendar player set set store".split(" ");
  const chatTabs={0:{section:"sec-chat-list",label:"对话"},2:{section:"sec-chat-grp",label:"群聊"}};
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
    function selectChatTab(tab){
      const page=document.getElementById("page-chat");
      const section=document.getElementById(tab.section);
      if(!page?.classList.contains("active")||!section||!page.contains(section))return false;
      if(section.classList.contains("on"))return true;
      const button=Array.from(document.querySelectorAll("#dock button.dock-i")).find(function(b){
        return enabled(b) && b.querySelector("span")?.textContent.trim()===tab.label;
      });
      if(!button)return false;
      // Let IB update its section state, dock selection and scroll position.
      button.click();
      return section.classList.contains("on");
    }
    function launch(key,chatTab){
      const b=discover().get(key);
      if(!enabled(b))return false;
      close();b.click();
      if(chatTab && !selectChatTab(chatTab))requestAnimationFrame(function(){selectChatTab(chatTab);});
      options.onNavigate?.(key);return true;
    }
    function index(config={}){
      if(menu?.open)return;
      menu?.remove();
      menu=document.createElement("dialog");
      if(typeof menu.showModal!=="function"){menu=null;return;}
      menu.id="ib-cabinet-index";
      menu.dataset.sceneTheme=config.night===true?"night":"day";
      menu.setAttribute("aria-labelledby","cab-index-title");
      menu.setAttribute("aria-describedby","cab-index-sub");
      function el(tag,cls,parent,text){
        const n=document.createElement(tag);
        if(cls)n.className=cls;
        if(text)n.textContent=text;
        parent.append(n);return n;
      }
      function button(label,action,parent,cls){
        const b=el("button",cls,parent,label);b.type="button";b.addEventListener("click",action);return b;
      }
      const head=el("div","cab-index-head",menu);
      const title=el("h2","cab-index-title",head,"Index");title.id="cab-index-title";title.lang="fr";
      el("p","cab-index-sub",head,"珍奇秘藏室 · 目录").id="cab-index-sub";
      const dismiss=button("×",close,head,"cab-index-close");dismiss.setAttribute("aria-label","关闭目录");dismiss.setAttribute("autofocus","");
      if(typeof config.setQuality==="function"){
        const field=el("fieldset","cab-quality",menu);el("legend",null,field,"场景画质");
        const group=el("div","cab-quality-group",field);
        const choices=[];
        function highlight(value){choices.forEach(function(b,i){b.setAttribute("aria-pressed",String(i===value));});}
        ["流畅","高清","极清"].forEach(function(label,i){choices.push(button(label,function(){if(config.setQuality(i)!==false)highlight(i);},group));});
        highlight(config.quality);
      }
      const grid=el("div","cab-index-grid",menu);
      for(const {key,label} of applications())button(label,function(){launch(key);},grid);
      button("切回原生桌面",function(){close();window.IBCabinetSettings?.select("original");},grid);
      button("返回",close,grid);
      const opened=menu;
      opened.addEventListener("close",function(){if(menu===opened)options.onMenu?.(false);});
      document.body.append(opened);opened.showModal();options.onMenu?.(true);
    }
    function open(i){if(Number.isInteger(i) && routes[i] && !launch(routes[i],chatTabs[i]))index();}
    return {applications,launch,open,index,close,get menuOpen(){return Boolean(menu?.open);},destroy(){close();menu?.remove();menu=null;}};
  }
  window.IBCabinetBridge=Object.freeze({create});
})();
