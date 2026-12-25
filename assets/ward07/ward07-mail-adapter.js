(function(g){
  "use strict";
  function create(h){
    function valid(l){
      if(!l||!l.id||l._flag||l.draft||l.userLetter)return false;
      if(l.id===h.demoId||l.id===h.deletedFlag)return false;
      return typeof l.content==="string";
    }
    function seenKey(id){return "ward07_read_v1_"+id;}
    function favKey(id){return "fav_lt_"+id;}
    async function list(){
      const all=await h.getAll("letters");
      if(!Array.isArray(all))throw Error("信箱读取失败");
      const originals=new Map();
      for(const l of all){
        if(!l||!l.userLetter||l.draft||l._flag)continue;
        if(typeof l.content==="string")originals.set(l.id,l);
      }
      const rows=all.filter(valid).sort(function(a,b){return (b.created||0)-(a.created||0);});
      const result=[];
      for(const l of rows){
        const pair=await Promise.all([h.get("apiSettings",seenKey(l.id)),h.get("apiSettings",favKey(l.id))]);
        const original=originals.get(l.replyTo);
        const from=String(h.name(l.friendId,l.from||"AI"));
        const code=String(h.postal(l.id));
        const date=new Date(l.created);
        const linked=original?(!original.friendId||!l.friendId||original.friendId===l.friendId):false;
        result.push({id:l.id,from:from,code:code,title:l.title||from+" · "+code,body:l.content,original:linked?original.content:"",date:Number.isFinite(date.getTime())?date.toLocaleDateString("sv-SE"):"",read:l.read===true||pair[0]?.v===true,star:pair[1]?.v?.letterId===l.id,diablo:Boolean(l.isDiablo)});
      }
      return result;
    }
    return Object.freeze({list:list});
  }
  g.IBWard07Mail=Object.freeze({create:create});
})(globalThis);
