(function(g){
const dbName=`ib_ward07_artwork_v1`;
const table=`themes`;
function open(){
 return new Promise(function(resolve,reject){
  const req=indexedDB.open(dbName,1);
  req.onupgradeneeded=function(){
   const db=req.result;
   if(!db.objectStoreNames.contains(table))db.createObjectStore(table);
  };
  req.onsuccess=function(){
   const db=req.result;
   db.onversionchange=function(){db.close();};
   resolve(db);
  };
  req.onerror=function(){reject(req.error);};
 });
}
async function transact(mode,operation){
 const db=await open();
 try{
  return await new Promise(function(resolve,reject){
   const tx=db.transaction(table,mode);
   const req=operation(tx.objectStore(table));
   tx.oncomplete=function(){resolve(req.result);};
   tx.onabort=function(){reject(tx.error||Error(`主题保存失败`));};
  });
 }finally{db.close();}
}
async function verify(item){
 const img=new Image();
 img.src=item.data;
 try{
  await img.decode();
  if(!img.naturalWidth||!img.naturalHeight)throw Error(`无效贴图`);
  const area=img.naturalWidth*img.naturalHeight;
  if(area!==Math.min(area,16777216))throw Error(`贴图分辨率过高`);
  if(item.w!==undefined?item.w!==img.naturalWidth:false)throw Error(`贴图宽度不匹配`);
  if(item.h!==undefined?item.h!==img.naturalHeight:false)throw Error(`贴图高度不匹配`);
 }finally{img.removeAttribute(`src`);}
}
async function install(file){
 const theme=await g.IBWard07Theme.read(file);
 for(const mode of [`day`,`night`]){
  for(const item of Object.values(theme.assets[mode]))await verify(item);
  if(theme.textures[mode])await verify(theme.textures[mode]);
 }
 const record={theme,installed:Date.now()};
 await transact(`readwrite`,function(s){return s.put(record,`current`);});
 return record;
}
async function load(){
 return transact(`readonly`,function(s){return s.get(`current`);});
}
async function remove(){
 return transact(`readwrite`,function(s){return s.delete(`current`);});
}
g.IBWard07Store=Object.freeze({install,load,remove});
})(globalThis);
