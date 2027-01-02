from pathlib import Path
import re
p=Path('index.html')
s=['']+p.read_text().split('\n')
def r(n,a,b):
 assert s[n].count(a)==1,(n,a)
 s[n]=s[n].replace(a,b)
def block(a,b,t=''):
 s[a]=t
 for n in range(a+1,b+1):s[n]=None
for n in [4992,5541]:s[n]=s[n].split('Presence 定时推送到点时，')[0]+'定时推送不会发起邻居对话。</p>'
r(6530,'按下方间隔，在打开应用或一轮对话结束时触发 TA 发布一条动态。','仅在当前单聊主线的定时推送到点时尝试，需同时开启「定时推送」和「主动发社交圈动态」。会调用该角色的 API。')
r(6618,'位于PWA任意页面到点触发','仅在前台打开单聊主线时到点触发')
r(6618,'目标是当前打开的对话，不在会话里则取最近打开过的那位。消息生成会调用该对话的 API。','只调用当前对话的 API，按次计费的接口会产生费用。')
s[15677]=None
s[24687]='/* 自动发布仅由当前单聊的定时推送触发 */'
s[24738]=None
block(24742,24762)
block(24768,24778,"""function _hbPickTarget(){
  var c=_activeCfg;
  if(document.visibilityState!=='visible'||!c||!c.apiKey||c._group||String(c.id).indexOf('group_')===0||_activeThread||_cvHist||_hbMuted(c.id))return null;
  var box=convEl('cv-msgs'),last=_msgs&&_msgs[_msgs.length-1];
  if(!convEl('conv').classList.contains('open')||!box||box.offsetParent===null||!last||!last.timestamp)return null;
  return {cfg:c,lastTs:last.timestamp};
}""")
r(24878,'await _hbPickTarget()','_hbPickTarget()')
block(24896,24900,"  var pick=_hbPickTarget();if(!pick||pick.cfg.id!==convId||_sending)return;\n  var c=pick.cfg,lastTs=pick.lastTs;")
block(24910,24911,'    var pick=_hbPickTarget();if(!pick)return;')
block(24914,24923,'    var cfg=pick.cfg,lastTs=pick.lastTs;')
r(24941,'inConv:inConv','inConv:true')
s[24943]='},60000);/* 仅巡检前台单聊主线 */'
s[24829]=None
s[24839]=None
s[54224]=re.sub(r'"pickAsk": ".*?", "presOpt": ".*?", ','',s[54224])
r(54226,',PDAY_MAX=5','')
block(54537,54559)
s[54564]=None
s[15013]="""  const postBody=data=>{
    if(pa&&pa._hbOnly){
      const pick=_hbPickTarget();
      if(!pick||pick.cfg.id!==cfg.id||_sending||!_mp.presence.hbOn)throw new DOMException('定时推送已取消','AbortError');
    }
    return _apiPostM(url,headers,data,signal);
  };
"""+s[15013]
r(15013,'_apiPostM(url,headers,body,signal)','postBody(body)')
for n,k in [(15099,'9'),(15119,'8')]:r(n,'_apiPostM(url,headers,JSON.stringify(_b'+k+'),signal)','postBody(JSON.stringify(_b'+k+'))')
for n,t in [(11450,"'定时留笺'"),(24712,"'自动动态'"),(24835,"o.reason==='wake'?'通知唤醒':_callRoll?'定时来电':'定时推送'")]:r(n,'ac.signal,pa)',"ac.signal,Object.assign({},pa,{_hbOnly:true,_tkSource:"+t+'}))')
for n in [15107,15127]:r(n,'_tkRecord(cfg,{i:_u.i,cr:_u.cr,cw:_u.cw,o:_u.o})','_tkRecord(cfg,_u,pa&&pa._tkSource,stream)')
r(15171,'signal,pa);',"signal,round?Object.assign({},pa,{_tkSource:'自动续写'}):pa);")
r(10251,'genReply(_activeCfg)',"genReply(_activeCfg,{source:'应用主动开口'})")
r(54415,'nbBg:!live',"nbBg:!live,source:'邻居对话'")
r(15555,'{_cxk:myKey',"{_tkSource:(internalCtx&&internalCtx.source)||'聊天',_cxk:myKey")
r(15627,'{_srchLog:',"{_tkSource:'手动续写',_srchLog:")
r(16019,'null,st.pa)',"null,Object.assign({},st.pa,{_tkSource:'工具续答'}))")
r(17342,'{_srchLog:',"{_tkSource:opt&&opt.idle?'群聊主动开口':opt&&opt.auto?'群聊自动发言':'群聊',_srchLog:")
for n,t in {14000:'记忆判官',15269:'对话摘要',17472:'生成记忆',17475:'生成记忆',18408:'接口测试',27004:'地图游记',29511:'记忆前哨',29876:'记忆整理',29877:'记忆整理',30014:'自动记忆整理',30015:'自动记忆整理',30237:'记忆脉络',30238:'记忆脉络',30288:'记忆脉络',30289:'记忆脉络',41814:'小应用',41844:'生成应用'}.items():r(n,'{maxTokens:',"{_tkSource:'"+t+"',maxTokens:")
for n,t in {10259:'应用调用',20391:'信件',20392:'信件',20395:'信件续写',20866:'批注',21005:'日志评论',37989:'通话心跳',42445:'记忆总结'}.items():
 a='_lpa' if n in [20391,20395] else 'pa';r(n,','+a+')',',Object.assign({},'+a+",{_tkSource:'"+t+"'}))")
for n,t in {36844:'通话记录',40925:'气泡设计',42251:'水水助手'}.items():r(n,',null,null)',",null,{_tkSource:'"+t+"'})")
for n in [22902,22930]:r(n,'})}catch(e)',"},'生图',false)}catch(e)")
r(25071,'_tkRecord(cfg,u)','_tkRecord(cfg,u,source,stream)')
r(25071,'t:Date.now(),cid:',"t:Date.now(),source:source||'其他',stream:stream,cid:")
s[25086]="function _tkModeM(r){return r.stream===true?'流式':r.stream===false?'非流式':'未记录'}\n"+s[25086]
r(25141,"esc(r.m||'—')","esc(nmOf(r.cid))+' · '+esc(r.source||'未记录')+' · '+_tkModeM(r)+' · '+esc(r.m||'—')")
r(25157,'估算费用USD','估算费用USD,请求来源,请求方式')
r(25161,"c9.toFixed(6))]","c9.toFixed(6)),csvQ(r.source||'未记录'),_tkModeM(r)]")
out='\n'.join(l for l in s[1:] if l is not None)
assert not any(k in out for k in ['ibAutoTick','_nbPres','ws_pick_tell','ibf_rr','ibf_try_'])
p.write_text(out)
d=Path('assets/pulsation/desk.js');a=d.read_text();assert a.count('{...pa,_noWS:true,_noThink:true,maxTokens:4096}')==1
d.write_text(a.replace('{...pa,_noWS:true,_noThink:true,maxTokens:4096}',"{...pa,_tkSource:'梦境手记',_noWS:true,_noThink:true,maxTokens:4096}"))
