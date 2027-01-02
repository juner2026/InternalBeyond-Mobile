from pathlib import Path
p=Path('index.html')
s=p.read_text()
def rep(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
rep("  try{await dbPut('chatSummaries',rec)}catch(e){}\n  return rec;","  try{await dbPut('chatSummaries',rec)}catch(e){return null}\n  return rec;")
rep('    if(force)_sumFailNM[cdK]=0;', '''    if(force)_sumFailNM[cdK]=0;
    else if(Date.now()<_sumFailCdM[cdK])return null;''')
rep('    if(!force&&!plan.leaving.length&&plan.before.length<2)return null;', '''    /* 自动整理跟随窗口前移，旧缺口随下一拍一起补，不单独发请求。 */
    if(!force&&(!plan.cut||toSum.length<B))return null;''')
rep('    if(!text){_sumFailNM[cdK]=(_sumFailNM[cdK]|0)+1;', '    if(!text){_sumFailCdM[cdK]=Date.now()+600000;_sumFailNM[cdK]=(_sumFailNM[cdK]|0)+1;')
rep('    _sumFailNM[cdK]=0;\n    const author=cfgName(sumCfg)', '    const author=cfgName(sumCfg)')
rep('    return rec;\n  }finally{_summarizingM=false}', '''    if(!rec){
      _sumWhyM='摘要保存失败';
      _sumFailCdM[cdK]=Date.now()+600000;
      _sumFailNM[cdK]=(_sumFailNM[cdK]|0)+1;
      return null;
    }
    _sumFailNM[cdK]=0;delete _sumFailCdM[cdK];
    return rec;
  }finally{_summarizingM=false}''')
rep('开启后旧消息自动压缩为摘要注入上下文，保持长对话的连贯性。与电脑版共用同一套设置与摘要数据。','原话窗口前移且待整理消息满一拍时自动生成摘要，会额外调用 API。未指定管家模型时使用当前好友的 API。与电脑版共用同一套设置与摘要数据。')
p.write_text(s)
