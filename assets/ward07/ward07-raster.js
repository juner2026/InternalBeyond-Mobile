(function(g){
function image(s){
 if(typeof s!==`string`)throw Error(`Invalid image`);
 if(s.length!==Math.min(s.length,12582912))throw Error(`Image too large`);
 const p=s.split(`,`);
 const types=[`data:image/png;base64`,`data:image/webp;base64`];
 if(p.length!==2||!types.includes(p[0]))throw Error(`Invalid format`);
 const bytes=atob(p[1]);
 if(!bytes.length||btoa(bytes)!==p[1])throw Error(`Invalid encoding`);
 const png=bytes.startsWith(String.fromCharCode(137,80,78,71,13,10,26,10));
 const webp=bytes.startsWith(`RIFF`)?bytes.slice(8,12)===`WEBP`:false;
 if(p[0]===types[0]?!png:!webp)throw Error(`Invalid signature`);
 return s;
}
function dim(n,min){
 if(!Number.isInteger(n)||n!==Math.min(8192,Math.max(min,n)))throw Error(`Invalid dimensions`);
 return n;
}
g.IBWard07Raster=Object.freeze({image,dim});
})(globalThis);
