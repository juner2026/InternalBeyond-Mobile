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
  let enabling = false, booted = false, engaged = false;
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
  function veins(){
    const [first,...rest] = axes[page], line = 'M'+first.join(' ')+' C'+rest.map(p=>p.join(' ')).join(' ');
    paths.forEach((path,i)=>{path.setAttribute('d',line);path.setAttribute('transform',`translate(${i===1?4:i===2?-5:0} ${i===2?2:0})`);});
  }
  function switchPage(next){
    page = Math.max(0,Math.min(2,next));
    scene.dataset.page = page;
    tables.forEach((item,i)=>{
      item.hidden = i!==page;
      fields[i].classList.toggle('current',i===page);
      if(i===page) tab[i].setAttribute('aria-current','page'); else tab[i].removeAttribute('aria-current');
    });
    veins();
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
    if(target.hasPointerCapture(id)) target.releasePointerCapture(id);
  }
  function stop(){
    if(clockId){clearInterval(clockId);clockId=0;}
    if(frame){frame.cancel();frame=null;}
    cancelPress();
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
    measure();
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
    panelBody.replaceChildren();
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
    const variants={memory:['观察载玻片','memory'],music:['观察唱片','record','rose','arm'],visual:['观察水晶','crystal']};
    const [title,...plates]=variants[port.dataset.open];
    panelTitle(title,port);
    const area=d.createElement('div'), art=d.createElement('div'), controls=d.createElement('label'), zoom=d.createElement('input');
    area.className='p7-specimen'; art.className='p7-specimen-art'; controls.className='p7-specimen-controls';
    zoom.type='range'; zoom.min='100'; zoom.max='220'; zoom.step='5'; zoom.value='100';
    controls.append('放大',zoom);
    for(const plate of plates){const img=d.createElement('img');img.alt='';img.src=base+plate+(dark()?1:0)+'.webp';art.append(img);}
    area.append(art);panelBody.append(area,controls,row(port,'打开'+chinese(port)));
    let x=0,y=0,drag;
    function rotate(){art.style.transform=`scale(${zoom.value/100}) rotateX(${x}deg) rotateY(${y}deg)`;}
    zoom.oninput=rotate;
    area.onpointerdown=e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY,rx:x,ry:y};area.setPointerCapture(e.pointerId);};
    area.onpointermove=e=>{if(drag?.id===e.pointerId){x=Math.max(-45,Math.min(45,drag.rx-(e.clientY-drag.y)/2));y=Math.max(-65,Math.min(65,drag.ry+(e.clientX-drag.x)/2));rotate();}};
    area.onpointercancel=area.onpointerup=area.onlostpointercapture=()=>{drag=null;};
    zoom.focus({preventScroll:true});
  }
  function bindGestures(){
    scene.oncontextmenu=e=>{if(e.target.closest('.port'))e.preventDefault();};
    scene.onpointerdown=e=>{
      if(!active() || !e.isPrimary || e.button!==0) return;
      suppressClick=false;
      const button=e.target.closest('.port'), target=e.target.closest('button')||scene;
      press={id:e.pointerId,x:e.clientX,y:e.clientY,target,button,moved:false};
      target.setPointerCapture(e.pointerId);
      button?.classList.add('pressed');
      if(button?.dataset.hold) hold=setTimeout(()=>{suppressClick=true;cancelPress();inspect(button);},460);
    };
    scene.onpointermove=e=>{
      if(press?.id!==e.pointerId || press.moved || Math.hypot(e.clientX-press.x,e.clientY-press.y)<10) return;
      press.moved=true; clearTimeout(hold); press.button?.classList.remove('pressed');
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
      const button=e.target.closest('button');
      if(!active() || !button || (suppressClick && e.detail)) return;
      if(button.hasAttribute('data-page')) switchPage(Number(button.dataset.page));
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
    bindGestures();switchPage(0);
  }
  function detach(){
    if(panel.classList.contains('open')) closeSheets();
    panelBody.replaceChildren();
    stop();observation?.disconnect();resize?.disconnect();cancelAnimationFrame(paintFrame);paintFrame=0;
    d.removeEventListener('visibilitychange',queue);motion.removeEventListener('change',queue);
    host?.remove();host=shadow=shell=scene=tables=fields=tab=ports=paths=null;
    origin=panelAnchor=null;ownedOverlay='';engaged=false;
    delete body.dataset.appearance;delete root.dataset.appearance;body.classList.remove('ib-pulsation-desk');
    restoreStatus();
  }
  async function enable(save){
    if(enabling || host) return;
    enabling=true; choice.disabled=true; status.textContent='正在加载第七病房首页…';
    let error='第七病房资源不可用，本次保留 IB 原生。';
    try{
      if(!window._ibPulsationHostReady){error='IB 尚未完成启动，请稍后重试。';throw new Error(error);}
      if(getComputedStyle(choice).getPropertyValue('--p7-ready').trim()!=='1'){
        error='第七病房样式未加载（host.css）。请更新完整工程后重试。';
        throw new Error(error);
      }
      // Only the initial page in the current lighting is needed to enter the desk.
      // The remaining images are requested by the existing lazy image elements.
      const file = `field${dark()?1:0}.webp`;
      const img = new Image();
      let limit;
      error=`第七病房首页背景加载失败（${file}），本次保留 IB 原生。`;
      try{
        await new Promise((resolve,reject)=>{
          img.onload=resolve;
          img.onerror=reject;
          limit=setTimeout(()=>{
            error=`第七病房首页背景加载超时（${file}），请重试。`;
            reject();
          },25000);
          img.src=base+file;
        });
      }finally{
        clearTimeout(limit);
        img.onload=img.onerror=null;
      }
      error='第七病房桌面无法初始化，本次保留 IB 原生。';
      mount();
      if(save){error='无法保存主题，外观未更改。';localStorage.setItem(pref,'1');}
      body.dataset.appearance=root.dataset.appearance='pulsation';
      body.append(host);
      observation=new MutationObserver(queue);
      observation.observe(body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden','open']});
      if(window.ResizeObserver){resize=new ResizeObserver(queue);resize.observe(byId('topbar'));resize.observe(byId('dock'));resize.observe(root);}
      d.addEventListener('visibilitychange',queue);motion.addEventListener('change',queue);
      themeChanged();update();choice.value='1';status.textContent=defaultHint;
    }catch(e){detach();choice.value='0';status.textContent=error;toast(error);}
    finally{enabling=false;choice.disabled=false;}
  }
  function boot(){
    if(booted || !window._ibPulsationHostReady) return;
    booted=true;choice.disabled=false;status.textContent=defaultHint;
    try{if(localStorage.getItem(pref)==='1') enable(false);}
    catch(e){delete root.dataset.appearance;restoreStatus();}
  }
  choice.onchange=()=>{
    if(choice.value==='1'){choice.value='0';enable(true);return;}
    detach();status.textContent=defaultHint;
    try{localStorage.setItem(pref,'0');}
    catch(e){status.textContent='本次已回到 IB 原生，但无法保存，重开可能恢复上次选择。';toast(status.textContent);}
  };
  function backOverlay(){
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
  window.IBPulsation={boot,themeChanged,backOverlay,backToDesk};
  boot();
  if(!booted && window._ibBootDone){delete root.dataset.appearance;restoreStatus();status.textContent='IB 未完成启动，暂不能启用第七病房。';}
})();
