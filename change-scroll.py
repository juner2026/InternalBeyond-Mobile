from pathlib import Path
p=Path('index.html')
s=p.read_text()
def rep(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
rep('const PAGE=50;', 'const SCROLL_PAGE=12;/* 滑动补载用小批次，减少单帧创建、排版的消息数；首屏和手动加载仍用整页 */\nconst PAGE=50;')
rep("b.addEventListener('click',loadEarlier)","b.addEventListener('click',()=>loadEarlier())")
rep('_more&&box.scrollTop<60','_more&&box.scrollTop<300')
rep('Promise.resolve(loadEarlier())','Promise.resolve(loadEarlier(SCROLL_PAGE))')
rep('async function loadEarlier(){','async function loadEarlier(limit=PAGE){')
rep('dbPageByFriend(_nbF9,_before,PAGE,_tid0)','dbPageByFriend(_nbF9,_before,limit,_tid0)')
rep('function _fwPillsQ(){if(_fwRaf)return;', 'function _fwPillsQ(){\n  if(_fwRaf||((!_selMode||!_selIds.size)&&!_fwPS.t&&!_fwPS.b))return;\n  ')
rep('>box.scrollHeight-160)_cvLoadLaterM()', '>box.scrollHeight-300)_cvLoadLaterM(SCROLL_PAGE)')
rep('async function _cvLoadLaterM(){','async function _cvLoadLaterM(limit=PAGE){')
rep('_dbPageFromM(_activeCfg.id,_cvAfter,PAGE,tid,true)','_dbPageFromM(_activeCfg.id,_cvAfter,limit,tid,true)')
p.write_text(s)
