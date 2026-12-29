(() => {
  'use strict';
  const d = document, body = d.body, root = d.documentElement;
  const byId = id => d.getElementById(id);
  const choice = byId('ib-p7-choice'), status = byId('ib-p7-status');
  const template = byId('ib-p7-template'), panel = byId('sheet-pulsation'), panelBody = byId('ib-p7-sheet-content');
  const pref = 'ib_m_appearance_v1', base = './assets/pulsation/';
  const defaultHint = '选择会立即保存；原有桌面、壁纸和装扮会保留。昼夜仍由顶栏按钮控制。';
  const dark = () => body.classList.contains('theme-infernal');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => motion.matches || body.classList.contains('ib-reduce');
  const onDesk = () => currentPage === 'profile' && _sec.profile === 'cal' && body.classList.contains('on-desk');
  const axes = [[[422,89],[380,186],[226,120],[217,246],[208,372],[336,353],[306,475],[276,597],[52,563],[88,715],[105,774],[236,759],[234,911]],[[422,89],[372,159],[240,103],[134,141],[-3,176],[-10,345],[110,379],[207,409],[300,362],[270,486],[241,604],[77,530],[94,673],[105,763],[236,759],[234,911]],[[422,89],[393,195],[306,208],[207,259],[96,316],[103,449],[228,493],[309,522],[270,599],[175,622],[69,648],[63,713],[79,739],[161,759],[236,759],[234,911]]];
  const covers = '#lockscr:not(.lk-out),#lk-preveil:not(.off),#ib-splash:not(.leaving):not(.done),#drawer.open,#conv.open,.sub.open,.sheet.open,#dlg-scrim.show,#music-app.open,#cal-app.open,#mu-stack.open,#fav-ov:not([hidden]),.ibap-ov,#ib-bl-ov,#ib-sx-ov,dialog[open]';
  const pages = {guide:'guide',memory:'memory',blog:'blog',chat:'chat',letters:'letters',gallery:'gallery',voice:'chat',circle:'beyond',map:'map',visual:'visual',api:'api',icode:'icode',data:'data',plugins:'diy'};
  const icons = {calendar:'calendar',favorites:'fav',music:'player',bubblelab:'x:bubblelab',sbxlab:'x:sbxlab',reverie:'reverie',see:'see'};
  let host, shadow, shell, scene, tables, fields, tab, ports, paths, page = 0;
  let clockId, frame, resize, observation, paintFrame, press, hold, suppressClick, origin, ownedOverlay, panelAnchor;
  let booted = false, engaged = false, optics, flight, pulseId, pulsePage, lifeKey;
  const selected = () => window.IBCabinetDesktopState?.selected() || 'original';
  const clamp = (x,a,b) => Math.max(a,Math.min(x,b));
  choice.options[0].value='original';
  choice.add(new Option('圣诞树桌面','cabinet'),1);
  const get = sel => shadow.querySelector(sel);
  const many = sel => [...shadow.querySelectorAll(sel)];
  const active = () => Boolean(host && !host.hidden && !host.inert);
  function themeChanged(){
    const enabled = Boolean(host), night = dark();
    const meta = byId('meta-theme-color');
    if(enabled){
      root.classList.toggle('sp-dark',night);
      shell.classList.toggle('noct',night);
      const color = night ? '#0c1126' : '#f9dfdf';
      if(meta.content !== color) meta.content = color;
      get('#desk').dataset.light = night?'night':'day';
      if(optics) optics.classList.toggle('noct',night);
      if(!host.hidden) loadArtwork();
      if(active()) syncLife();
    }
  }
  function restoreStatus(){
    const pwa = (typeof _mp === 'object' && _mp && _mp.pwa) || {};
    const night = dark();
    byId('meta-theme-color').content = night ? pwa.c2 || '#181e32' : pwa.c1 || '#dfe9f6';
  }
  function clock(){
    const now = new Date(), p = n => String(n).padStart(2,'0');
    const hm = p(now.getHours())+':'+p(now.getMinutes());
    get('#sec').textContent = p(now.getSeconds());
    const time = get('#hm');
    if(time.dateTime === hm) return;
    time.dateTime = time.textContent = hm;
    get('#date').textContent = p(now.getMonth()+1)+' · '+p(now.getDate());
    get('#weekday').textContent = now.toLocaleDateString('en-US',{weekday:'long'}).toUpperCase();
    get('#month').textContent = now.toLocaleDateString('en-US',{month:'short'}).toUpperCase();
    get('#today').textContent = p(now.getDate());
  }
  function loadArtwork(){
    const hides = dark()?'.sunlit':'.moonlit,.nocturnal img';
    for(const scope of [fields[page],tables[page]]){
      for(const img of scope.querySelectorAll('img[data-plate]')){
        if(!img.matches(hides) && !img.hasAttribute('src')) img.src=img.dataset.plate;
      }
    }
  }
  function renderPulse(time,point){
    if(pulsePage?.page!==page){
      const [first,...rest]=axes[page];
      paths[0].setAttribute('d','M'+first.join(' ')+' C'+rest.map(p=>p.join(' ')).join(' '));
      const length=paths[0].getTotalLength();
      pulsePage={page,points:Array.from({length:81},(_,i)=>paths[0].getPointAtLength(length*i/80))};
    }
    const t=reduced()?0:time/1000;
    const tracks=[[],[],[]];
    pulsePage.points.forEach((p,i)=>{
      const dx=(point?.x??p.x)-p.x,dy=(point?.y??p.y)-p.y;
      const k=point?Math.exp(-(dx*dx+dy*dy)/31000)*point.pressure:0;
      const x=p.x+1.9*Math.sin(i*.24+t*1.23)+k*(dx*.14+6),y=p.y+1.45*Math.sin(i*.16-t*.8)+k*dy*.16;
      const gap=(flight?.button?0.25:1)*(1-k*.94);
      tracks[0].push([x,y]);tracks[1].push([x+4*gap,y+2*gap]);
      const echo=gap*(7*Math.sin(i*.23+t*.53)-3.2);
      tracks[2].push([x+echo,y-echo*.78]);
    });
    paths.forEach((path,i)=>path.setAttribute('d','M'+tracks[i].map(p=>p.map(x=>x.toFixed(1)).join(' ')).join('L')));
    [...get('#motes').children].forEach((dot,i)=>{
      const p=tracks[0][Math.floor((t*(3.6+i*.17)+i*17.6+8)%80)];
      dot.setAttribute('cx',p[0]);dot.setAttribute('cy',p[1]);
    });
  }
  function pulse(){
    pulseId=0;
    if(!active() || reduced()) return;
    renderPulse(performance.now(),press?.point);
    pulseId=setTimeout(pulse,40);
  }
  function refract(button,e){
    const r=shell.getBoundingClientRect(), pieces=[...button.querySelectorAll('.piece')];
    if(!r.width || !r.height || !pieces.length) return;
    let x=e.clientX,y=e.clientY;
    const boxes=pieces.map(el=>el.getBoundingClientRect());
    if(!boxes.some(b=>x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom)){
      x=boxes[0].left+boxes[0].width/2;y=boxes[0].top+boxes[0].height/2;
    }
    press.point={x:(x-r.left)*390/r.width,y:(y-r.top)*775/r.height,pressure:clamp(e.pressure||.5,.3,1)};
    if(page || reduced()) return;
    const loupe=get('#loupe'),ctx=loupe.getContext('2d');
    const variant=dark()?'.moonlit':'.sunlit', bg=fields[page].querySelector(variant);
    if(!ctx || !bg.naturalWidth) return;
    ctx.clearRect(0,0,208,208);ctx.save();ctx.translate(104,104);ctx.scale(3,3);
    const film=bg.getBoundingClientRect();
    ctx.drawImage(bg,film.left-x,film.top-y,film.width,film.height);
    pieces.forEach((el,i)=>{
      const img=el.querySelector(variant),b=boxes[i];if(!img?.naturalWidth) return;
      const scale=Math.min(el.offsetWidth/img.naturalWidth,el.offsetHeight/img.naturalHeight);
      const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
      ctx.save();ctx.translate(b.left+b.width/2-x,b.top+b.height/2-y);
      ctx.rotate((parseFloat(getComputedStyle(el).getPropertyValue('--rot'))||0)*Math.PI/180);
      ctx.drawImage(img,-w/2,-h/2,w,h);ctx.restore();
    });
    ctx.restore();
    loupe.style.left=`${x-r.left}px`;loupe.style.top=`${y-r.top}px`;loupe.classList.add('focus');
  }
  function switchPage(next){
    page = Math.max(0,Math.min(2,next));
    scene.dataset.page = page;
    tables.forEach((item,i)=>{
      item.hidden = i!==page;
      fields[i].classList.toggle('current',i===page);
      if(i===page) tab[i].setAttribute('aria-current','page'); else tab[i].removeAttribute('aria-current');
    });
    renderPulse(performance.now());
    if(host.isConnected && !host.hidden) loadArtwork();
    if(active()) syncLife();
  }
  function measure(){
    if(!host || host.hidden) return;
    const top = Math.ceil(byId('topbar').getBoundingClientRect().bottom);
    const bottom = Math.floor(byId('dock').getBoundingClientRect().top);
    host.style.top = `${top}px`;
    host.style.height = `${Math.max(1,bottom-top)}px`;
    shell.style.setProperty('--u',`${host.clientWidth/390}px`);
    shell.style.setProperty('--v',`${host.clientHeight/775}px`);
  }
  function cancelPress(){
    clearTimeout(hold); hold = 0;
    if(!press) return;
    const {target,id,button} = press; press = null;
    button?.classList.remove('pressed');
    const glass=button?.querySelector('.crystal');if(glass)tilt(glass,0,0);
    get('#loupe').classList.remove('focus');
    if(target.hasPointerCapture(id)) target.releasePointerCapture(id);
  }
  function stop(){
    if(clockId){clearInterval(clockId);clockId=0;}
    if(frame){frame.cancel();frame=null;}
    cancelPress();
    stopFlight();clearTimeout(pulseId);pulseId=0;
    stopLife();lifeKey=null;
  }
  function update(){
    if(!host) return;
    const desk = onDesk();
    if(body.classList.contains('ib-pulsation-desk')!==desk) body.classList.toggle('ib-pulsation-desk',desk);
    host.hidden = !desk;
    host.inert = !desk || d.hidden || !!d.querySelector(covers);
    shell.classList.toggle('paused',!active());
    shell.classList.toggle('reduced',reduced());
    if(!active()){if(engaged) suppressClick=true; stop(); engaged=false; return;}
    measure();loadArtwork();syncLife();
    if(reduced()){clearTimeout(pulseId);pulseId=0;renderPulse(0);}
    else if(!pulseId) pulse();
    if(!engaged){
      engaged = true;
      const anchor = panelAnchor || origin?.button;
      if(anchor?.isConnected){anchor.focus({preventScroll:true});panelAnchor=null;}
      origin = null; ownedOverlay = '';
    }
    if(!clockId){clock();clockId = setInterval(clock,1000);}
  }
  function queue(){if(!paintFrame) paintFrame=requestAnimationFrame(()=>{paintFrame=0;update();});}
  function name(button){return button.querySelector('.label').firstChild.textContent.trim();}
  function chinese(button){return button.querySelector('.label small').textContent.trim();}
  function icon(key){return d.querySelector(`#sec-profile-cal [data-dk="app:${key}"]`);}
  function launch(button){
    const key = button.dataset.open;
    if(key === 'directory'){ directory(button); return; }
    if(panel.classList.contains('open')) closeSheets();
    panelAnchor = null;
    let targetPage = pages[key], node = icons[key]&&icon(icons[key]);
    if(key==='voice' || key==='chat') _sec.chat='list';
    if(key==='voice') toast('请先选会话，再从会话菜单打开语音通话');
    if(key==='cinema'){
      if(!IBApps.known().ok){toast('应用目录尚未就绪，请稍后重试');return;}
      ownedOverlay = 'apps';
      origin = {button};
      if(!IBApps.installed().includes('cinema')) IBApps.openStore();
      else if(!IBApps.open('cinema')){ownedOverlay='';origin=null;toast('放映厅已安装，但模块尚未加载');}
    } else if(key==='apps'){
      ownedOverlay='apps'; origin={button}; IBApps.openStore();
    } else if(targetPage && byId('page-'+targetPage)){
      origin = {button}; navTo(targetPage);
    } else if(node && !node.disabled){
      origin = {button}; ownedOverlay=key; node.click();
    } else {toast(`${chinese(button)}暂不可用`);}
    update();
  }
  function panelTitle(title,anchor){
    panelAnchor = anchor;
    byId('ib-p7-sheet-title').textContent = title;
    optics=null;panelBody.replaceChildren();
    openSheet(panel.id); update();
  }
  function row(port,label){
    const button=d.createElement('button'), text=d.createElement('span');
    button.type='button'; button.className='btn'; button.textContent=name(port);
    text.textContent=label||chinese(port); button.append(text);
    button.onclick=()=>{switchPage(tables.indexOf(port.closest('section')));launch(port);};
    return button;
  }
  function directory(anchor){
    panelTitle('Répertoire · 全部应用',anchor);
    tables.forEach((t,i)=>{
      const heading=d.createElement('h4'), grid=d.createElement('div');
      heading.textContent=['Ⅰ 通信','Ⅱ 陪伴','Ⅲ 系统'][i]; grid.className='p7-directory';
      t.querySelectorAll('.port').forEach(port=>grid.append(row(port)));
      panelBody.append(heading,grid);
    });
    panelBody.querySelector('button').focus({preventScroll:true});
  }
  function inspect(port){
    const title={memory:'观察载玻片',music:'观察唱片',visual:'观察水晶'}[port.dataset.open];
    panelTitle(title,port);
    const area=d.createElement('div'), controls=d.createElement('label'), zoom=d.createElement('input'), value=d.createElement('output');
    area.className='p7-specimen'; controls.className='p7-specimen-controls';
    const study=area.attachShadow({mode:'open'}), art=port.querySelector('.piece').cloneNode(true);
    const style=get('style').cloneNode(true);
    const layout=d.createElement('style');
    layout.textContent='#shell{display:grid;place-items:center;background:transparent;perspective:600px}.p7-study{position:relative;width:78%;height:82%;pointer-events:none}.p7-study .piece{position:absolute;inset:0;display:block}.p7-study .piece *{position:absolute;display:block}';
    optics=d.createElement('div');optics.id='shell';optics.classList.toggle('noct',dark());
    const holder=d.createElement('div');holder.className='p7-study';holder.append(art);optics.append(holder);study.append(style,layout,optics);
    for(const img of art.querySelectorAll('img[data-plate]')) if(!img.hasAttribute('src')) img.src=img.dataset.plate;
    zoom.type='range'; zoom.min='100'; zoom.max='220'; zoom.step='5'; zoom.value='100';
    controls.append('拖动旋转 · 放大',zoom,value);
    panelBody.append(area,controls,row(port,'打开'+chinese(port)));
    let x=-4,y=4,roll=0,drag;
    function rotate(){
      holder.style.transform=`scale(${zoom.value/100}) rotateX(${x}deg) rotateY(${y}deg) rotateZ(${roll}deg)`;
      if(art.matches('.crystal')) tilt(art,y*.55,-x*.62);
      const gleam=art.querySelector('.gleam');if(gleam) gleam.style.transform=`rotate(${-roll+y*.86}deg)`;
      const iris=art.querySelector('.orb');if(iris) iris.style.transform=`rotate(${-roll}deg)`;
      value.textContent='× '+(zoom.value/100).toFixed(2);
    }
    rotate();zoom.oninput=rotate;
    area.onpointerdown=e=>{if(!e.isPrimary || e.button!==0) return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,rx:x,ry:y,roll};if(e.isTrusted)area.setPointerCapture(e.pointerId);};
    area.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      x=clamp(drag.rx-dy*.34,-44,44);y=clamp(drag.ry+dx*.27,-55,55);roll=drag.roll+dx*(art.matches('.turntable')?.74:.18);rotate();
    };
    area.onpointercancel=area.onpointerup=area.onlostpointercapture=()=>{drag=null;};
    zoom.focus({preventScroll:true});
  }
  function stopFlight(){
    if(!flight) return;
    const {animation,button}=flight; flight=null;
    animation.onfinish=null;animation.cancel();get('#p7-unfold').hidden=true;
    button.classList.remove('pressed');
  }
  function finishFlight(){
    const button=flight?.button;
    stopFlight();if(button && active()) launch(button);
  }
  function unfold(button){
    if(reduced()) return launch(button);
    const leaf=get('#p7-unfold'),target=button.querySelector('.piece')||button;
    const r=target.getBoundingClientRect(),s=shell.getBoundingClientRect();
    const x=r.left+r.width/2-s.left-s.width/2,y=r.top+r.height/2-s.top-s.height/2;
    leaf.hidden=false;button.classList.add('pressed');
    const from=`translate(${x}px,${y}px) scale(${Math.min(.42,r.width/s.width)},${Math.min(.18,r.height/s.height)})`;
    const animation=leaf.animate([{transform:from,opacity:.2,borderRadius:'50%'},{transform:'none',opacity:.9,borderRadius:'0%'}],{duration:270,easing:'cubic-bezier(.36,.06,.21,1)',fill:'both'});
    flight={animation,button};animation.onfinish=finishFlight;
  }

  function tilt(el,x,y){
    const set=(k,v)=>el.style.setProperty('--'+k,v);
    set('tilt-x',(-y*.56)+'deg');set('tilt-y',(x*.61)+'deg');set('depth-x',(-x*.23)+'%');set('depth-y',(-y*.16)+'%');
    set('facet-pos',(50+x*.68-y*.32)+'%');set('shine',(x*.94-y*.72)+'deg');
  }
  const dice=(a,b)=>a+Math.random()*(b-a), living=new Set();
  let pauseTimer,blinkTimer,lastContact=0, lastVisit='';
  function drift(el,keys,duration){
    if(!el || el.closest('.hush') || reduced())return;
    const a=el.animate(keys,{duration,easing:'ease-in-out'});
    living.add(a);a.oncancel=a.onfinish=()=>living.delete(a);
  }
  function stopLife(){
    clearTimeout(pauseTimer);clearTimeout(blinkTimer);
    living.forEach(a=>a.cancel());living.clear();
  }
  function look(orb,x,y){
    const r=orb.getBoundingClientRect(),dx=x-r.left-r.width/2,dy=y-r.top-r.height/2;
    const power=18/Math.max(77*host.clientWidth/390,Math.hypot(dx,dy));
    if(!r.width)return;
    const iris=orb.querySelector('.iris');
    iris.style.setProperty('--look-x',dx*power+'%');iris.style.setProperty('--look-y',dy*power+'%');
  }
  const mainEye=scope=>scope.querySelector('.turntable .orb,.mirror .orb')||scope.querySelector('.orb:not(.stranger)');
  function follow(e){
    if(reduced())return;
    const scope=tables[page];
    lastContact=performance.now();
    const rect=shell.getBoundingClientRect(),px=(e.clientX-rect.left)/rect.width;
    const glint=scope.querySelector('.afterglow'), tissue=scope.querySelector('.tissue');
    if(glint) glint.style.backgroundPosition=(100-px*100)+'% 50%';
    if(tissue){
      tissue.style.setProperty('--offset-x',(px*18-9)+'%');
      tissue.style.setProperty('--offset-y',(5-(e.clientY-rect.top)/rect.height*10)+'%');
    }
    const glass=press?.button?.querySelector('.crystal');
    if(glass){const b=glass.getBoundingClientRect();tilt(glass,clamp(e.clientX-b.left-b.width/2,-60,60),clamp(e.clientY-b.top-b.height/2,-60,60));}
    if(!dark())return;
    const simpleEye=scope.querySelector('.eye i');
    if(simpleEye) simpleEye.style.transform=`translate(${clamp((px-.5)*11,-4,4)}%,${clamp((e.clientY-rect.top)/rect.height*9-4,-4,4)}%)`;
    const eye=mainEye(scope);
    if(eye && !eye.closest('.hush'))look(eye,e.clientX,e.clientY);
  }
  function blink(eye){
    const y=['50%','43%','2%','31%','50%'];
    drift(eye.querySelector('.sclera'),y.map(h=>({clipPath:`ellipse(51% ${h})`})),dice(620,1080));
    drift(eye.querySelector('i'),[{transform:'none'},{transform:'scale(1.38)'},{transform:'scale(.84)'},{transform:'none'}],dice(2300,3700));
  }
  function visit(scope){
    const find=sel=>scope.querySelector(sel);
    function move(sel,middle,duration,from='none'){
      drift(find(sel),[from,middle,from].map(transform=>({transform})),duration);
    }
    const events={
      '.rose':()=>move('.rose','scale(1.05) rotate(1.4deg)',4700),
      '.moth':()=>move('.moth','perspective(110px) rotateX(13deg) scale(.91,1.035)',3500,dark()?'scaleX(1.06)':'scaleX(.86)'),
      '.exposure':()=>drift(find('.exposure'),[{backgroundPosition:'110% 50%'},{backgroundPosition:'0% 50%'}],2350),
      '.silk-thread':()=>move('.silk-thread',dark()?'skewX(6deg) scaleY(.78)':'skewX(-7deg) scaleY(.96)',dark()?2600:4300),
      '.atlas':()=>move('.atlas',dark()?'rotate(-13deg)':'rotate(5deg)',4900),
      '.wire':()=>move('.wire','skewX(4deg) scaleY(1.063)',4200),
      '.cell':()=>move('.cell','translate(39%,-104%) scale(.91,1.13)',4500),
      '.shard':()=>move('.shard','rotate(7deg) translateY(-5%)',3700),
      '.cog':()=>move('.cog','rotate(8deg)',3200)
    };
    if(dark())Object.assign(events,{
      '.visitor':()=>drift(find('.visitor'),[{opacity:.58,transform:'rotate(-9deg)'},{opacity:.15,transform:'rotate(-9deg) translateX(-39%)'},{opacity:.91,transform:'rotate(-9deg) translateX(35%)'},{opacity:.58,transform:'rotate(-9deg)'}],5500),
      '.membrane':()=>move('.membrane','rotate(31deg) scale(1.36,.81)',2350,'rotate(26deg)'),
      '.binding':()=>move('.binding','scale(.88,1.93)',1800),
      '.reflection':()=>drift(find('.reflection'),[{opacity:.42},{opacity:.91,transform:'translate(102%,78%) rotate(-20deg)'},{opacity:.42}],3100),
      '.circuit':()=>drift(find('.circuit'),[{strokeDashoffset:0},{strokeDashoffset:-148}],4200),
      '.twin':()=>move('.twin','translate(75%,22%) scale(1.46)',3800),
      '.neuron':()=>move('.neuron','scale(1.5)',2300),
      '.stranger':()=>drift(find('.stranger'),[{opacity:0},{opacity:.1},{opacity:1},{opacity:.9},{opacity:0}],5300),
      '.tissue':()=>move('.tissue','rotate(7deg) scale(.91,1.16)',3200,'rotate(-9deg)')
    });
    const possible=Object.keys(events).filter(key=>find(key)&&key!==lastVisit);
    if(!possible.length){lastVisit='';return;}
    lastVisit=possible[Math.floor(Math.random()*possible.length)];events[lastVisit]();
  }
  function syncLife(){
    const key=`${page}:${dark()}:${reduced()}`;
    if(key===lifeKey) return;
    stopLife();lifeKey=key;
    if(reduced() || !active())return;
    const scope=tables[page];
    const eye=mainEye(scope);
    function notice(){
      if(performance.now()-lastContact>3000){
        const r=shell.getBoundingClientRect(),x=r.left+r.width*dice(.06,.94),y=r.top+r.height*dice(.14,.86);
        if(Math.random()<.28)scope.querySelectorAll('.orb').forEach(el=>look(el,x,y));
        else if(Math.random()<.43)look(eye,x,y);
        else blink(eye);
      }
      blinkTimer=setTimeout(notice,dice(6400,13600));
    }
    function explore(){
      if(performance.now()-lastContact>4300)visit(scope);
      pauseTimer=setTimeout(explore,dice(7300,15200));
    }
    if(eye&&dark())blinkTimer=setTimeout(notice,dice(4800,10500));
    pauseTimer=setTimeout(explore,dice(5700,10300));
  }

  function bindGestures(){
    scene.oncontextmenu=e=>{if(e.target.closest('.port'))e.preventDefault();};
    scene.onpointerdown=e=>{
      if(!active() || !e.isPrimary || e.button!==0) return;
      suppressClick=false;
      if(flight) return;
      follow(e);
      const button=e.target.closest('.port'), target=e.target.closest('button')||scene;
      press={id:e.pointerId,x:e.clientX,y:e.clientY,target,button,moved:false};
      if(e.isTrusted) target.setPointerCapture(e.pointerId);
      button?.classList.add('pressed');
      if(button) refract(button,e);
      if(button?.dataset.hold) hold=setTimeout(()=>{suppressClick=true;cancelPress();inspect(button);},460);
    };
    scene.onpointermove=e=>{
      if(active() && (press || e.pointerType==='mouse')) follow(e);
      if(press?.id!==e.pointerId || press.moved) return;
      if(Math.hypot(e.clientX-press.x,e.clientY-press.y)<10){if(press.button) refract(press.button,e);return;}
      press.moved=true;press.point=null;clearTimeout(hold);
      press.button?.classList.remove('pressed');get('#loupe').classList.remove('focus');
    };
    scene.onpointerup=e=>{
      if(press?.id!==e.pointerId) return;
      const dx=e.clientX-press.x,dy=e.clientY-press.y;
      suppressClick=press.moved||Math.hypot(dx,dy)>=10; cancelPress();
      if(suppressClick && Math.abs(dx)>46 && Math.abs(dx)>Math.abs(dy)*1.4){
        const next=Math.max(0,Math.min(2,page-Math.sign(dx)));
        if(next!==page){switchPage(next);if(!reduced()){frame?.cancel();frame=tables[page].animate([{opacity:.35,transform:`translateX(${Math.sign(dx)*24}px)`},{opacity:1,transform:'none'}],{duration:240});}}
      }
    };
    scene.onpointercancel=scene.onlostpointercapture=e=>{if(press?.id===e.pointerId){suppressClick=true;cancelPress();}};
    scene.onclick=e=>{
      if(!active() || (suppressClick && e.detail)) return;
      if(flight){finishFlight();return;}
      const button=e.target.closest('button');if(!button)return;
      if(button.hasAttribute('data-page')) switchPage(Number(button.dataset.page));
      else if(button.matches('.port')) unfold(button);
      else if(button.dataset.open) launch(button);
    };
  }
  function mount(){
    host=d.createElement('div'); host.id='ib-pulsation';host.hidden=true;
    host.setAttribute('aria-label','CHAMBRE VII · 第七病房桌面');
    shadow=host.attachShadow({mode:'open'});
    shadow.append(template.content.cloneNode(true));
    shell=get('#shell');scene=get('#desk');tables=['#first','#second','#third'].map(get);fields=many('.ground');tab=many('#pages button');ports=many('.port');paths=['#pulse-a','#pulse-b','#pulse-c'].map(get);
    if(ports.length!==23) throw new Error('桌面素材不完整');
    for(const orb of many('.orb')) orb.append(get('#optic').content.cloneNode(true));
    const beat=get('.beat').cloneNode(true);beat.className='layer reflection nocturnal';get('.facets').append(beat);
    // Request the visible plates explicitly. A hidden template/Shadow DOM must not
    // rely on browser viewport heuristics to fetch a transparent or layered plate.
    for(const img of many('img[src]')){
      img.dataset.plate=img.getAttribute('src');img.removeAttribute('src');img.removeAttribute('loading');
    }
    const menu=get('#menu');menu.textContent='';
    menu.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>');
    const loupe=d.createElement('canvas');loupe.id='loupe';loupe.width=loupe.height=208;loupe.setAttribute('aria-hidden','true');
    const leaf=d.createElement('div');leaf.id='p7-unfold';leaf.hidden=true;leaf.setAttribute('aria-hidden','true');
    scene.append(loupe,leaf);
    get('style').textContent+='\n.top{justify-content:flex-end}.top #menu{width:44px;display:grid;place-items:center;padding:0;color:var(--ink)}#loupe{position:absolute;z-index:4;width:calc(92 * var(--u));aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;pointer-events:none;visibility:hidden;box-shadow:0 2px 12px var(--shadow)}#loupe.focus{visibility:visible}#p7-unfold{position:absolute;z-index:5;inset:0;background:var(--sheet);pointer-events:none}.p7-study .piece img:not([src]),#desk img:not([src]),#field img:not([src]){visibility:hidden}';
    for(const r of [4,2.7,3.4,5.3,3.7,2.5]){
      const dot=d.createElementNS('http://www.w3.org/2000/svg','circle');dot.setAttribute('r',r);get('#motes').append(dot);
    }
    pulsePage=null;
    bindGestures();switchPage(0);
  }
  function detach(){
    if(panel.classList.contains('open')) closeSheets();
    optics=null;panelBody.replaceChildren();
    stop();observation?.disconnect();resize?.disconnect();cancelAnimationFrame(paintFrame);paintFrame=0;
    d.removeEventListener('visibilitychange',queue);motion.removeEventListener('change',queue);
    host?.remove();host=shadow=shell=scene=tables=fields=tab=ports=paths=null;
    origin=panelAnchor=null;ownedOverlay='';engaged=false;
    delete body.dataset.appearance;delete root.dataset.appearance;body.classList.remove('ib-pulsation-desk');
    restoreStatus();
  }
  function enable(save){
    if(host) return;
    let error='第七病房桌面无法初始化，请更新完整工程后重试。';
    try{
      if(getComputedStyle(choice).getPropertyValue('--p7-ready').trim()!=='1'){
        error='第七病房样式未加载（host.css）。请更新完整工程后重试。';throw new Error(error);
      }
      mount();
      if(save){error='无法保存外观，已保留当前选择。';localStorage.setItem(pref,'1');}
      window.IBCabinetSettings?.suspend();
      body.dataset.appearance=root.dataset.appearance='pulsation';
      body.append(host);
      observation=new MutationObserver(queue);
      observation.observe(body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden','open']});
      if(window.ResizeObserver){resize=new ResizeObserver(queue);resize.observe(byId('topbar'));resize.observe(byId('dock'));resize.observe(root);}
      d.addEventListener('visibilitychange',queue);motion.addEventListener('change',queue);
      themeChanged();update();choice.value='1';status.textContent=defaultHint;
    }catch(e){detach();choice.value=selected();status.textContent=error;toast(error);}
  }
  function appearanceChanged(){
    const mode=selected();
    if(mode!=='1' && host) detach();
    choice.value=mode;status.textContent=defaultHint;
  }
  function boot(){
    if(booted || !window._ibPulsationHostReady) return;
    booted=true;choice.disabled=false;appearanceChanged();
    if(selected()==='1') enable(false);
  }
  choice.onchange=async()=>{
    const next=choice.value;choice.value=selected();
    if(next==='1'){enable(true);return;}
    const settings=window.IBCabinetSettings;
    if(!settings) return;
    if(next==='cabinet'){
      choice.disabled=true;
      try{await settings.select(next);}finally{choice.disabled=false;appearanceChanged();}
    }else if(!settings.select(next)) status.textContent='无法保存外观，已保留当前选择。';
  };
  function backOverlay(){
    if(flight){stopFlight();return true;}
    if(!host || !origin) return false;
    if(ownedOverlay==='apps' && d.querySelector('.ibap-ov')) return IBApps._back();
    const close={favorites:['#fav-ov:not([hidden])','fav-back'],bubblelab:['#ib-bl-ov','bl-close'],sbxlab:['#ib-sx-ov','sx-close'],calendar:['#cal-app.open','ca-back']}[ownedOverlay];
    if(close && d.querySelector(close[0]) && byId(close[1])){byId(close[1]).click();return true;}
    return false;
  }
  function backToDesk(){
    if(!origin || currentPage==='profile') return false;
    _sec.profile='cal';navTo('profile');return true;
  }
  window.IBPulsation={boot,appearanceChanged,themeChanged,backOverlay,backToDesk};
  boot();
  if(!booted && window._ibBootDone){delete root.dataset.appearance;restoreStatus();status.textContent='IB 未完成启动，暂不能启用第七病房。';}
})();
