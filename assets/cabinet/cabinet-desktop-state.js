/* Le Cabinet: desktop preference. Preserve upstream notices. */
(function(){
  const key="ib_m_appearance_v1";
  function selected(){
    try{
      const value=localStorage.getItem(key);
      if(value==="1"||value==="original"||value==="cabinet")return value;
      return localStorage.getItem("ib_m_cabinet_desktop_v1")==="cabinet"?"cabinet":"original";
    }catch(e){return "original";}
  }
  function save(value){localStorage.setItem(key,value);}
  function create(store,renderer,report,close){
    let epoch=0,pending=false;
    function reset(message){epoch++;pending=false;renderer.stop();close();report(message,false,false);}
    function original(){
      try{save("original");}catch(e){report("无法保存外观，已保留当前选择。",pending,renderer.ready());return false;}
      reset("已切回原桌面。");window.IBPulsation?.appearanceChanged();return true;
    }
    function suspend(){reset("可选择圣诞树桌面或导入场景包。" );}
    function failed(message){reset("暂时显示原桌面："+message);}
    async function activate(){
      if(pending)return false;
      if(renderer.ready())return true;
      const turn=++epoch;pending=true;report("正在加载场景……",true,false);
      try{
        const pack=await store.read();if(turn!==epoch)return false;
        if(!pack)throw Error("请先导入场景包。");
        await renderer.start(pack);if(turn!==epoch)return false;
        save("cabinet");pending=false;
        window.IBPulsation?.appearanceChanged();report("圣诞树桌面已启用。",false,true);return true;
      }catch(e){if(turn===epoch)failed(e.message);return false;}
    }
    function restore(){if(selected()==="cabinet")return activate();report("可导入本地场景包。",false,false);}
    return {original,failed,activate,restore,suspend};
  }
  window.IBCabinetDesktopState=Object.freeze({create,selected});
})();
