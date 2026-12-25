import {readFileSync,writeFileSync,statSync,renameSync,unlinkSync} from `node:fs`;
import {Script} from `node:vm`;
const root=new URL(`../`,import.meta.url);
const file=new URL(`index.html`,root);
const source=readFileSync(file,`utf8`);
const write=process.argv.includes(`--write`);
const nl=source.includes(`\r\n`)?`\r\n`:`\n`;
const cc=String.fromCharCode;
const lt=cc(60),gt=cc(62),q=cc(34);
const names=`raster theme store mail-adapter mail-actions pages desk typography archives reader controller host`.split(` `);
const dir=`assets/ward07/`;
const paths=names.map(function(n){return dir+`ward07-`+n+`.js`;});
for(const path of paths){
 const text=readFileSync(new URL(path,root),`utf8`);
 new Script(text,{filename:path});
}
for(const css of [`ward07-desk.css`,`ward07-reader.css`]){
 if(!statSync(new URL(dir+css,root)).size)throw Error(`Empty stylesheet`);
}
const begin=lt+`!-- ib-ward07-entry --`+gt;
const end=lt+`!-- /ib-ward07-entry --`+gt;
const entry=[begin,...paths.map(function(p){return lt+`script src=`+q+`./`+p+q+gt+lt+`/script`+gt;}),end].join(nl);
const anchor=`async function loadLettersM(){`;
const marker=`/* ib-ward07-native-hook */`;
const hook=[marker,`try {`,`  const ward07Connect=function(){`,`    try {`,`      if(!window.IBWard07Host)return;`,`      window.IBWard07Host.install({`,`        getAll:function(t){if(t!==\u0022letters\u0022)throw Error();return dbGetAll(t);},`,`        get:function(t,id){if(![\u0022letters\u0022,\u0022apiSettings\u0022].includes(t))throw Error();return dbGet(t,id);},`,`        put:function(t,v){if(t!==\u0022apiSettings\u0022||v?.app!==\u0022ward07\u0022||!v.id.startsWith(\u0022ward07_read_v1_\u0022))throw Error();return dbPut(t,v);},`,`        name:function(id,fallback){return _nmByIdM(id,fallback);},`,`        postal:function(id){return _getLetterPostal(id);},`,`        favorite:function(id){return _favAddLetterM(id);},`,`        forward:function(id){return _ltrFwdM(id);},`,`        demoId:DEMO_LETTER_ID,deletedFlag:DEMO_DELETED_FLAG,`,`        userName:typeof _about!==\u0022undefined\u0022?_about?.name||\u0022Seren\u0022:\u0022Seren\u0022`,`      });`,`    }catch(e){console.warn(\u0022Ward VII unavailable; native mailbox retained\u0022);}`,`  };`,`  if(document.readyState===\u0022loading\u0022)document.addEventListener(\u0022DOMContentLoaded\u0022,ward07Connect,{once:true});`,`  else ward07Connect();`,`}catch(e){console.warn(\u0022Ward VII initialization skipped\u0022);}`].join(nl);
new Script(`async function check(){`+nl+hook+nl+`}`);
function count(s,p){return s.split(p).length-1;}
if(count(source,anchor)!==1)throw Error(`Native mailbox function missing or ambiguous`);
for(const symbol of [`_favAddLetterM`,`_ltrFwdM`,`_getLetterPostal`,`_nmByIdM`,`DEMO_LETTER_ID`,`DEMO_DELETED_FLAG`,`m-letter-ai`,`m-letter-write`,`m-letter-req`,`sec-letters-box`]){
 if(!source.includes(symbol))throw Error(`Missing native dependency: `+symbol);
}
if(source.includes(entry)||source.includes(marker)){
 if(count(source,entry)===1?count(source,hook)===1:false){console.log(`Ward VII already installed`);process.exit(0);}
 throw Error(`Partial Ward VII installation; manual review required`);
}
if(source.includes(begin)||source.includes(end)||paths.some(function(p){return source.includes(p);}))throw Error(`Conflicting Ward VII entry`);
const body=lt+`/body`+gt;
const at=source.toLowerCase().lastIndexOf(body);
if(at===-1||source.slice(at+body.length).trim().toLowerCase()!==lt+`/html`+gt)throw Error(`Unexpected document ending`);
const result=(source.slice(0,at)+entry+nl+source.slice(at)).replace(anchor,anchor+nl+hook+nl);
if(result.replace(entry+nl,``).replace(nl+hook+nl,``)!==source)throw Error(`Unexpected source change`);
if(!write){console.log(`Dry run: verified inline native hook and `+paths.length+` scripts`);process.exit(0);}
const temp=new URL(`.index.ward07.tmp`,root);
writeFileSync(temp,result,{flag:`wx`,mode:statSync(file).mode});
try{
 if(readFileSync(file,`utf8`)!==source)throw Error(`Concurrent index change`);
 renameSync(temp,file);
}catch(e){unlinkSync(temp);throw e;}
console.log(`Ward VII optional mailbox entry installed`);
