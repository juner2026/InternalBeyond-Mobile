from pathlib import Path
p=Path('index.html')
s=p.read_text()
def sub(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
a=s.index("const DB_NAME='InternalBeyondDB'");b=s.index('function dbGet(s,k)',a)
opening=s[a:b].replace('let db=null;\n','').replace('db=req.result;','const db=req.result;')
s=s[:a]+'let db=null;\n'+s[b:]
sub('  try{await openDB()}catch(e){','  db=await _ibDbReady;\n  if(!db){')
a=s.index("try{if(localStorage.getItem('ib_m_appearance_v1')");b=s.index('</script>',a)
s=s[:a]+opening+'''// Resolve appearance before either splash. Share the connection with init.
const _ibDbReady=openDB().catch(()=>null);
let p7night=false;
try{p7night=/^(infernal|aurora)$/.test(localStorage.getItem('ib_m_theme'));}catch{}
const _ibAppearanceReady=_ibDbReady.then(conn=>new Promise((resolve,reject)=>{
  const req=conn.transaction('apiSettings').objectStore('apiSettings').get('ib_m_appearance_v1');
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
})).catch(()=>null).then(fallback=>{
  let value=fallback?.value;
  try{value??=localStorage.getItem('ib_m_appearance_v1');}catch{}
  if(value==='1'){
    _ibP7Load(p7night);
    document.documentElement.dataset.appearance='pulsation';
    document.documentElement.classList.toggle('sp-dark',p7night);
    document.getElementById('meta-theme-color').content=p7night?'#0c1126':'#f9dfdf';
  }
  return fallback;
});
'''+s[b:]
sub('html[data-appearance=pulsation] #ib-splash[aria-hidden] #ibs-ui', '#ib-splash[data-pending] #ibs-ui,html[data-appearance=pulsation] #ib-splash[aria-hidden] #ibs-ui')
sub('<div id="ib-splash" aria-hidden="true">','<div id="ib-splash" aria-hidden="true" data-pending>')
a=s.index('<script>\n// Keep SHRINE');b=s.index('</script>',a)
ward=s[a+9:b];s=s[:a]+s[b+10:]
a=s.index("(function(){try{if(document.documentElement.dataset.appearance==='pulsation'||localStorage.getItem('ib_shrine')")
s=s[:a]+"_ibAppearanceReady.then(()=>{\ndocument.getElementById('ib-splash').removeAttribute('data-pending');\n"+ward+s[a:]
sub('window._ibSplashRun();','window._ibSplashRun();\n});')
sub("    const fallback=await dbGet('apiSettings','ib_m_appearance_v1');","    const fallback=await _ibAppearanceReady;")
sub("  await loadMP();\n  try{await IBAmx.load()}","  await _wsRestorePrefs();\n  await loadMP();\n  try{await IBAmx.load()}")
sub("v.id==='ib_fsSyncDir'","(v.id==='ib_fsSyncDir'||v.id==='ib_wsLocal')")
sub("r.id.indexOf(_IBXK)===0)});return n}","(r.id.indexOf(_IBXK)===0||r.id==='ib_wsLocal'))});return n}")
a=s.index('function _wsRunMode(){');b=s.index('_wsSyncRunSwitch();toast(',a)
s=s[:a]+'''// Device-only overrides when localStorage rejects a workspace preference.
const _wsLocal={id:'ib_wsLocal'};
function _wsPref(key){
  if(key in _wsLocal)return _wsLocal[key];
  try{return localStorage.getItem(key)}catch{return null}
}
async function _wsSavePref(key,value){
  let saved=false;
  try{localStorage.setItem(key,value);saved=true}catch{}
  if(saved && !(key in _wsLocal))return;
  if(saved)delete _wsLocal[key];
  else _wsLocal[key]=value;
  try{await dbPut('apiSettings',_wsLocal)}catch{
    toast('工作区设置已更改，但未能保存，重新打开后可能恢复原设置。');
  }
}
async function _wsRestorePrefs(){
  const prefs=await dbGet('apiSettings',_wsLocal.id).catch(()=>null);
  for(const key of ['ib_wsRunMode','ib_wsFineTools','ib_fileCap']){
    if(typeof prefs?.[key]==='string')_wsLocal[key]=prefs[key];
  }
  _wsSyncRunSwitch();_wsFineSync();
  $('icf-cap').value=String(_fileCapM());
  const out=await loadOUT(), rounds=$('ic-ai-rounds');
  rounds.value=String(out.wsRounds??3);_wbRoundLabel(rounds);
}
function _wsRunMode(){return _wsPref('ib_wsRunMode')==='auto'?'auto':'ask'}
function _wsFineOn(){return _wsPref('ib_wsFineTools')==='1'}
function _wsToggleRunMode(){_wsSavePref('ib_wsRunMode',_wsRunMode()==='auto'?'ask':'auto');'''+s[b:]
sub("localStorage.getItem('ib_fileCap')","_wsPref('ib_fileCap')")
for arg in ["'ib_wsFineTools',_wsFineOn()?'0':'1'","'ib_fileCap',_icCap9.value"]:
 sub('try{localStorage.setItem('+arg+')}catch(e){}','_wsSavePref('+arg+');')
sub("loadOUT().then(function(){_iwr.value=String(_out.wsRounds!=null?_out.wsRounds:3);_wbRoundLabel(_iwr)});",'')
sub("g('ib_wsFineTools')==='1'","_wsFineOn()")
sub("var k=path.slice(6);try{localStorage.setItem(k,", "var k=path.slice(6);if(k==='ib_wsFineTools'||k==='ib_fileCap'){await _wsSavePref(k,typeof v==='boolean'?(v?'1':'0'):String(v));_wsFineSync();document.getElementById('icf-cap').value=String(_fileCapM());return}try{localStorage.setItem(k,")
p.write_text(s)
