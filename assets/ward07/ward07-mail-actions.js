(function(g){
  "use strict";
  function create(h){
    const pending=new Map();
    async function check(id){
      if(typeof id!=="string"||!id)throw Error("无效信件编号");
      const l=await h.get("letters",id);
      if(!l||l.id!==id||l.draft||l._flag||l.userLetter||id===h.demoId||id===h.deletedFlag||typeof l.content!=="string")throw Error("信件不存在或已删除");
      return l;
    }
    async function markRead(id){
      await check(id);
      await h.put("apiSettings",{id:"ward07_read_v1_"+id,app:"ward07",key:"read_"+id,v:true,updated:Date.now()});
      return true;
    }
    async function favorite(id){
      await check(id);
      if(pending.has(id))return pending.get(id);
      const task=(async function(){
        const old=await h.get("apiSettings","fav_lt_"+id);
        if(old?.v?.letterId===id)return true;
        return Boolean(await h.favorite(id));
      })();
      pending.set(id,task);
      try{return await task;}finally{pending.delete(id);}
    }
    async function forward(id){
      await check(id);
      return h.forward(id);
    }
    function hearts(rows){
      return Array.from({length:8},function(_,i){return Boolean(rows[i])?!rows[i].read:false;});
    }
    function search(rows,term){
      const q=String(term||"").trim().toLowerCase();
      return rows.filter(function(l){return [l.code,l.from,l.title,l.body,l.original,l.date].join(" ").toLowerCase().includes(q);});
    }
    return Object.freeze({markRead:markRead,favorite:favorite,forward:forward,hearts:hearts,search:search});
  }
  g.IBWard07Actions=Object.freeze({create:create});
})(globalThis);
