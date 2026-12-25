(function(g){
const cc=String.fromCharCode;
const keys=`surface iv syringe rabbit jewel record book scissors tweezers foil0 foil1 foil2 foil3 foil4 foil5 foil6 foil7 foil8`.split(` `);
function section(t,id,tag){
 const mark=cc(60)+tag+` id=`+cc(34)+id+cc(34,62);
 const pos=t.indexOf(mark);
 if(pos===-1)return null;
 const start=pos+mark.length;
 const end=t.indexOf(cc(60,47)+tag+cc(62),start);
 if(end===-1||t.lastIndexOf(mark)!==pos)throw Error(`主题结构异常`);
 return t.slice(start,end);
}
function parse(t){
 const r=g.IBWard07Raster;
 if(typeof t!==`string`||t.length!==Math.min(t.length,33554432))throw Error(`文件过大`);
 const src=section(t,`ward4-mount`,`script`);
 if(!src)throw Error(`请选择已烘焙的第七病房离线成品`);
 const a=src.lastIndexOf(cc(41,40,123));
 const b=src.lastIndexOf(cc(41,59));
 if(a===-1||b===-1||a!==Math.min(a,b-1))throw Error(`贴图包结构异常`);
 const raw=JSON.parse(src.slice(a+2,b));
 const assets={day:{},night:{}};
 const textures={};
 const newer=section(t,`ward44-style`,`style`);
 const css=newer||section(t,`ward43-style`,`style`);
 const urls=css?css.match(/data:image\/(?:webp|png);base64,[A-Za-z0-9+/]+={0,2}/g):[];
 if(css?urls?.length!==2:false)throw Error(`浸染图层不完整`);
 for(const mode of [`day`,`night`]){
  for(const key of keys){
   const p=raw?.[mode]?.[key];
   if(!p)throw Error(`缺少贴图：`+key);
   const w=r.dim(p.w,1),h=r.dim(p.h,1);
   if(w*h!==Math.min(w*h,16777216))throw Error(`贴图过大`);
   assets[mode][key]={data:r.image(p.data),w,h,x:r.dim(p.x??0,0),y:r.dim(p.y??0,0)};
  }
  if(css){
   const part=css.split(`--w43-`+mode+`:`)[1];
   const opacity=part?Number(part.split(`;`)[0].trim()):1;
   if(!Number.isFinite(opacity)||opacity!==Math.max(0,Math.min(1,opacity)))throw Error(`浸染浓度异常`);
   textures[mode]={data:r.image(urls[mode===`day`?0:1]),opacity};
  }
 }
 return {version:newer?`4.4`:css?`4.3`:`4.0`,assets,textures};
}
async function read(file){
 if(!file?.size||file.size!==Math.min(file.size,33554432))throw Error(`请选择32MB以内的离线邮局`);
 return parse(await file.text());
}
g.IBWard07Theme=Object.freeze({read,parse});
})(globalThis);
