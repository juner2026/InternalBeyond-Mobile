import assert from "node:assert/strict";
import "../assets/ward07/ward07-mail-adapter.js";
import "../assets/ward07/ward07-mail-actions.js";
const data=[{id:"a",content:"Reply",replyTo:"u",created:3},{id:"b",content:"Older",created:2},{id:"u",userLetter:true,content:"Original"},{id:"d",draft:true,content:"Draft"}];
const before=JSON.stringify(data);
const store=new Map();
let calls=0;
const h={
 getAll:async function(){return data;},
 get:async function(t,id){if(t==="letters")return data.find(function(l){return l.id===id;});return store.get(id);},
 put:async function(t,v){assert.equal(t,"apiSettings");store.set(v.id,v);},
 name:function(i,n){return n;},
 postal:function(i){return i;},
 favorite:async function(id){calls++;store.set("fav_lt_"+id,{v:{letterId:id}});return true;},
 forward:async function(id){return id;}
};
const box=globalThis.IBWard07Mail.create(h);
const ops=globalThis.IBWard07Actions.create(h);
const rows=await box.list();
assert.equal(rows.length,2);
assert.equal(rows[0].original,"Original");
await ops.markRead("a");
assert.deepEqual(ops.hearts(await box.list()),[false,true,false,false,false,false,false,false]);
await Promise.all([ops.favorite("a"),ops.favorite("a")]);
assert.equal(calls,1);
assert.equal((await box.list())[0].star,true);
assert.equal(await ops.forward("b"),"b");
await assert.rejects(ops.markRead("u"));
assert.equal(JSON.stringify(data),before);
console.log("Ward07 checks passed");
