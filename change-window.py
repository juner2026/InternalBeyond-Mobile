from pathlib import Path
p=Path('index.html')
s=p.read_text()
def rep(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
rep('#cv-msgs.cv-warm .mrow{', '''#cv-msgs>.mrow[data-cv-sized]{flex:none;content-visibility:auto;overflow-clip-margin:48px}
#cv-msgs.cv-warm .mrow:not([data-cv-sized]){''')
rep('var _ibBfIO=null,_ibBfBulk=0;', '''/* 普通文字行先按真实内容排版一次，再让浏览器跳过远处子树。
   auto 沿用最近的实测高度；不按固定行高估计，避免上翻补载或落底时跳动。 */
const _cvRowMeasure=window.ResizeObserver&&window.CSS&&CSS.supports('content-visibility','auto')&&
  CSS.supports('contain-intrinsic-height','auto 1px')&&CSS.supports('overflow-clip-margin','48px')?
  new ResizeObserver((entries,observer)=>{
    for(const {target:row,contentRect} of entries){
      observer.unobserve(row);
      if(row.parentElement!==document.getElementById('cv-msgs')||!contentRect.height)continue;
      row.style.containIntrinsicHeight='auto '+contentRect.height+'px';
      row.dataset.cvSized='';
    }
  }):null;
var _ibBfIO=null,_ibBfBulk=0;''')
rep('_ibBfObs(d);/* v327-p·v137-p 任务3 */','')
rep('  /* v327-p：v374～v382 收起过的检索那条重新显示 */\n  return row;', '''  /* 文字行由浏览器统一管理可见性，避免滑动时逐气泡切换毛玻璃 class。媒体、卡片和分段气泡仍走原有观察器。 */
  if(_cvRowMeasure&&!(opt&&opt.noPress)&&!document.body.classList.contains('ib-reduce')&&
     row.childElementCount===1&&_col.firstElementChild===d&&d.childElementCount===1&&d.firstElementChild===txt&&
     !d.classList.contains('bs-msg')&&!_col.querySelector('img,video,audio,iframe,canvas,details,button,.vm-stack,.vmsg,.chat-music-card')){
    d.classList.add('ibbf');
    _cvRowMeasure.observe(row);
  }else _ibBfObs(d);
  /* v327-p：v374～v382 收起过的检索那条重新显示 */
  return row;''')
p.write_text(s)
