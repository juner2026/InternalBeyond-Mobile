from pathlib import Path as P
import tarfile,re,hashlib
sha=lambda b:hashlib.sha256(b).hexdigest()
t=tarfile.open('../song.tgz')
f=P('assets/fonts'); (f/'files').mkdir(parents=True,exist_ok=True)
get=lambda n:t.extractfile('package/'+n).read()
(f/'OFL.txt').write_bytes(get('LICENSE'))
css=get('wght.css').decode().replace('woff2-variations','woff2')
for n in re.findall(r'url\(\./([^)]+)\)',css):(f/n).write_bytes(get(n))
rule='*,*::before,*::after{font-family:var(--ib-song)!important}'
css="""/* Noto Serif SC · @fontsource-variable/noto-serif-sc 6.0.2 · SIL OFL 1.1 */
:root{--ib-song:'Noto Serif SC Variable','Songti SC','SimSun',serif}
"""+rule+'\n\n'+css
(f/'song.css').write_text(css)
url='./assets/fonts/song.css?v='+sha(css.encode())[:12]
link='<link rel="stylesheet" href="'+url+'">'
def once(s,a,b):
 assert s.count(a)==1,(a,s.count(a));return s.replace(a,b)
def strip(s):return re.sub(r'@font-face\{[^}]+\}', '',s)
p=P('La-Maree.html');p.write_text(once(p.read_text(),'<title>',link+'\n<title>'))
p=P('index.html');s=strip(p.read_text())
s=re.sub(r'<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" [^>]+>',link,s)
s=re.sub(r'(?m)^(?:<script>/\* v246-p：Google Fonts|/\* v246-p：Google Fonts|/\* 手机端 v602：时间行自带|/\* 字体不挡首屏|const FONT_CSS = |function svScr\(\)|body.mpx-scr-on ).*\n','',s)
s=s.replace('svScrOk=0,','').replace('svScr();','').replace('if (document.fonts) document.fonts.load("38px \'IB Script\'"); ','')
s=once(s,"font:14px/1.8 'Songti SC','Noto Serif CJK SC',serif",'font:14px/1.8 var(--ib-song)')
s=re.sub(r'font-family:var\(--(?:disp|svZh|serif)\)!important','font-family:var(--ib-song)!important',s)
s=once(s,'<template id="ib-onb-tpl"><style>','<template id="ib-onb-tpl"><style>\n'+rule)
s=once(s,'<template id="ib-p7-template"><style>','<template id="ib-p7-template"><style>\n'+rule)
s=once(s,"'<style>'+CSS+", "'<style>"+rule+"'+CSS+")
s=once(s,"'<style>' + window.IBGardenCSS", "'<style>"+rule+"' + window.IBGardenCSS")
a=s.index('function fonts(){var out=[];');b=s.index('function stars(all)',a);s=s[:a]+s[b:]
s=once(s,".replace('__IB_FONTS__',function(){return fonts()})", ".replace('__IB_FONTS__','@import url(\""+url+"\");')")
s=s.replace('px "IB P7 Latin",serif\'','px "Noto Serif SC Variable",serif\'').replace('px Raleway,"Noto Sans SC",sans-serif\'','px "Noto Serif SC Variable",serif\'').replace('9.5px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif','9.5px "Noto Serif SC Variable",serif')
s=once(s,'if(document.fonts&&!document.fonts.check(f1)){ok=false;document.fonts.load(f1)}',"if(document.fonts){var labels=CONT.map(function(q){return q[3]}).join('');if(!document.fonts.check(f1,'ASIA')||!document.fonts.check(f2,labels)){ok=false;document.fonts.load(f1,'ASIA');document.fonts.load(f2,labels)}}")
root=P('assets/pulsation')
def update(src,path,new):
 x=root/path;old=x.read_bytes();x.write_text(new);return once(src,x.name+'?v='+sha(old)[:12],x.name+'?v='+sha(x.read_bytes())[:12])
for path in ['host.css','visavis/visavis.css']:
 s=update(s,path,strip((root/path).read_text()))
desk=(root/'desk.js').read_text()
for stem in ['planner/planner','lettres/mailbox','mirror/phone']:
 c=stem+'.css';j=stem+'.js';style=(root/c).read_text()
 if 'mailbox' in stem:
  style=re.sub('--roman:[^;]+;--zh:[^;]+;--face:[^;]+;', '--zh:var(--ib-song);--face:var(--ib-song);',style)
  style+='\n.cachet text{font-family:var(--ib-song)}\n'
 elif 'planner' in stem:style=re.sub('--en:[^;]+;--sc:[^;]+;', '--en:var(--ib-song);--sc:var(--ib-song);',style)
 else:
  style=re.sub('--ser:[^;]+;--song:[^;]+;', '--ser:var(--ib-song);--song:var(--ib-song);',style)
  style=style.replace('system-ui,sans-serif','var(--ib-song)').replace('Georgia,serif','var(--ib-song)').replace('12px system-ui','12px var(--ib-song)')
 desk=update(desk,j,update((root/j).read_text(),c,style))
p.write_text(update(s,'desk.js',desk))
