/* Le Cabinet: desktop preference. Preserve upstream notices. */
(function(){
  const key="ib_m_cabinet_desktop_v1";
  function read(){try{return localStorage.getItem(key);}catch(e){return null;}}
  function save(value){try{localStorage.setItem(key,value);}catch(e){}}
  function create(store,renderer,report,close){
    let epoch=0,pending=false;
    function reset(message){epoch++;pending=false;renderer.stop();close();report(message,false,false);}
    function original(){save("original");reset("已切回原桌面。");}
    function failed(message){reset("暂时显示原桌面："+message);}
    async function activate(){
      if(pending)return false;
      if(renderer.ready())return true;
      const turn=++epoch;pending=true;report("正在加载场景……",true,false);
      try{
        const pack=await store.read();if(turn!==epoch)return false;
        if(!pack)throw Error("请先导入场景包。");
        await renderer.start(pack);if(turn!==epoch)return false;
        pending=false;save("cabinet");report("圣诞树桌面已启用。",false,true);return true;
      }catch(e){if(turn===epoch)failed(e.message);return false;}
    }
    function restore(){if(read()==="cabinet")return activate();report("可导入本地场景包。",false,false);}
    return {original,failed,activate,restore};
  }
  window.IBCabinetDesktopState=Object.freeze({create});
})();
