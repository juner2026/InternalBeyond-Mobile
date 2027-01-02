from pathlib import Path
p=Path('index.html')
s=p.read_text()
def rep(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
rep('自动发布最小间隔 <span','每位 AI 发帖最小间隔 <span')
rep('自动发布最小间隔已设为','每位 AI 发帖最小间隔已设为')
rep('允许 TA 在对话中或按自动发布间隔发布动态。','聊天发帖、转发和自动发布共用 Beyond 设置的发帖间隔。')
rep('async function ibfInsertPost(','''function _ibfPostCooling(fid,ib){
  try{return Date.now()-(Number(localStorage.getItem('ibf_post_'+fid))||0)<_ibGapMs(ib)}catch(e){return false}
}
/* 同一读写事务内查重并写入，防止聊天和自动发布同时通过，也覆盖更新前已发的动态。 */
function _ibfPutAiPost(p,ib){
  var fid=p.author.fid;
  if(_ibfPostCooling(fid,ib))return false;
  return new Promise(function(resolve,reject){
    var tx=db.transaction('feed','readwrite'),store=tx.objectStore('feed');
    var since=p.ts-_ibGapMs(ib),last=0;
    var req=store.openCursor(IDBKeyRange.bound('fd_'+since.toString(36),'fd_~'),'prev');
    req.onsuccess=function(){
      var cur=req.result;
      if(!cur){store.put(p);return}
      var row=cur.value,a=row.author;
      if(a&&a.type==='ai'&&a.fid===fid&&row.ts>since){last=row.ts;return}
      cur.continue();
    };
    tx.onabort=function(){reject(tx.error)};
    tx.oncomplete=function(){
      try{localStorage.setItem('ibf_post_'+fid,String(last||p.ts))}catch(e){}
      resolve(!last);
    };
  });
}
async function ibfInsertPost(''')
rep("  await dbPut('feed',p);\n  _ibfRerenderIfOpen();\n  if(imgPrompt", """  if(author.type==='ai'){
    if(!await _ibfPutAiPost(p,_mp.ib))return null;
  }else await dbPut('feed',p);
  _ibfRerenderIfOpen();
  if(imgPrompt""")
rep('  var canPost=pb.post!==false,canCmt=pb.cmt!==false;\n  await loadMP();var ib=_mp.ib||{};', '''  await loadMP();var ib=_mp.ib||{};
  var canPost=pb.post!==false&&!_ibfPostCooling(cfg.id,ib),canCmt=pb.cmt!==false;''')
rep('正文 ≤1000 字符，每条回复最多 1 条','正文 ≤1000 字符，发布和转发共用最小间隔，不要连续发帖')
rep("label:'发布动态',detail:'内容为空'", "label:'发布动态',detail:post.text?'未到发帖间隔，请勿重复发布':'内容为空'")
rep("else{await ibfInsertRepost(_ro,who,cfgName(cfg),String(rp.text||'').slice(0,800));results.push({ok:true,label:'转发动态'", """else{
          var repost=await ibfInsertRepost(_ro,who,cfgName(cfg),String(rp.text||'').slice(0,800));
          if(!repost)results.push({ok:false,label:'转发动态',detail:rp.text?'未到发帖间隔，请勿重复发布':'内容为空'});
          else results.push({ok:true,label:'转发动态'""")
rep("    if(p){try{localStorage.setItem('ibf_last_'+cfg.id,String(Date.now()))}catch(e){}toast(cfgName(cfg)+' 发布了一条动态')}","    if(p)toast(cfgName(cfg)+' 发布了一条动态')")
rep('async function ibAutoTick(trigger){', '''var _ibfAutoBusy=new Set();
function _ibfStartAuto(cfg,ib,now){
  var id=cfg.id,last=0;
  if(_ibfAutoBusy.has(id)||_ibfPostCooling(id,ib))return false;
  try{last=Number(localStorage.getItem('ibf_last_'+id))||0}catch(e){}
  if(now-last<_ibGapMs(ib))return false;
  _ibfAutoBusy.add(id);
  try{localStorage.setItem('ibf_try_'+id,String(now));localStorage.setItem('ibf_rr',id)}catch(e){}
  _ibfAutoOnce(cfg,ib).catch(function(){}).finally(function(){_ibfAutoBusy.delete(id)});
  return true;
}
async function ibAutoTick(trigger){''')
rep('var gapMs=_ibGapMs(ib),now=Date.now();/* v121-p：#4.1 */','var now=Date.now();')
a=s.index('      var last=0,tried=0;',s.index('async function ibAutoTick('))
b=s.index('/* 每次触发最多一位 */',a)
s=s[:a]+'''      var tried=0;
      try{tried=parseInt(localStorage.getItem('ibf_try_'+c.id))||0}catch(e){}
      if(now-tried<30*60000)continue;/* 半小时防重试风暴 */
      if(_ibfStartAuto(c,ib,now))break;'''+s[b:]
a=s.index("        var last=0;try{last=parseInt(localStorage.getItem('ibf_last_'+cfg.id))")
b=s.index('\n      }',a)
s=s[:a]+'''        if(_ibfStartAuto(cfg,ib,now))return;'''+s[b:]
p.write_text(s)
