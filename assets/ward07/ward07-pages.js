(function(g){
  "use strict";
  function page(rows,index=0){
    if(!Array.isArray(rows))throw Error("信件列表无效");
    const pages=Math.max(1,Math.ceil(rows.length/8));
    const current=Math.max(0,Math.min(pages-1,Number.isInteger(index)?index:0));
    const start=current*8;
    const slots=Array.from({length:8},function(_,i){
      const row=rows[start+i];
      if(!row)return null;
      return {id:row.id,index:start+i,code:row.code,unread:!row.read};
    });
    let unread=0;
    const unreadPages=[];
    rows.forEach(function(row,i){
      if(row.read)return;
      unread++;
      const p=Math.floor(i/8);
      if(unreadPages[unreadPages.length-1]!==p)unreadPages.push(p);
    });
    const previous=current===0?null:current-1;
    const next=current===pages-1?null:current+1;
    return {current,pages,slots,unread,unreadPages,previous,next};
  }
  g.IBWard07Pages=Object.freeze({page});
})(globalThis);
