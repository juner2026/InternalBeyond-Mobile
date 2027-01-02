// The native calendar owns the records, editor, recurrence rules and notes.
// Only the presentation and current date selection live here.
const monthNames = 'January February March April May June July August September October November December'.split(' ');
const two = n => String(n).padStart(2,'0');
const offset = (d,n) => new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
const diff = (a,b) => Math.round((a-b)/86400000);
const parse = iso => new Date(iso+'T12:00:00');
const kinds = {plan:'计划',anni:'纪念日',anniv:'纪念日',birthday:'生日',memo:'备忘',meet:'相遇纪念',period:'生理期'};

export function mount(app, {edit,tab,partner,refresh}) {
  const host = document.createElement('div');
  host.id = 'ib-p7-planner';
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `<main>
<div id="scroll"><header>
<div class="tools"><button id="home" aria-label="返回"><svg aria-hidden="true" class="crest" viewBox="0 0 32 32"><path d="M16 1L31 16 16 31 1 16Z M6 11V6H11M21 6H26V11M26 21V26H21M11 26H6V21"/><path class="solid" d="M13.6 7.5H18.4V13.6H24.5V18.4H18.4V24.5H13.6V18.4H7.5V13.6H13.6Z"/></svg></button><span class="engrave">CHAMBRE VII</span><button id="theme" aria-label="切换昼夜" aria-pressed="false"><svg aria-hidden="true" class="moon" viewBox="0 0 32 32"><path d="M13 3A13.4 13.4 0 1 0 28 23Q9 28 13 3ZM7 10Q3 24 18 27"/><path class="solid" d="M21 1L22.6 7L28.7 8.4L22.6 9.9L21 16L19.4 9.9L13 8.4L19.4 7ZM26 14L27 16.8L30 17.5L27 18.2L26 21L25 18.2L22 17.5L25 16.8Z"/></svg><svg aria-hidden="true" class="sun" viewBox="0 0 32 32"><circle cx="16" cy="16" r="7.4"/><circle cx="16" cy="16" r="2.65" class="solid"/><path d="M16 1V5 M16 27V31 M1 16H5M27 16H31M5.4 5.4L8.4 8.4 M23.6 23.6L26.6 26.6 M5.4 26.6L8.4 23.6 M23.6 8.4L26.6 5.4"/></svg></button></div>
<h1>Planner</h1><div class="subtitle">约定簿</div>
</header>
<section id="planner">
<div class="scene">
<div class="art" aria-hidden="true"><div class="plate"></div><div class="jelly"></div><div id="dust"></div></div>
<div class="portrait me"><div class="mount"><div class="face f0"></div></div><span></span></div>
<div class="portrait ta"><div class="mount"><div class="face f1" id="face"></div></div><span id="name"></span></div>
<button class="dir left" id="before" aria-label="上一位伙伴"><svg aria-hidden="true" class="left" viewBox="0 0 32 32"><path d="M22 5L10 16L22 27" stroke-width="2.1"/></svg></button><button class="dir right" id="after" aria-label="下一位伙伴"><svg aria-hidden="true" class="left" viewBox="0 0 32 32"><path d="M22 5L10 16L22 27" stroke-width="2.1"/></svg></button>
<div class="together"><span>Together for</span><strong id="elapsed"></strong><small>DAYS</small></div>
<div class="anniv"><span id="met"></span><i></i><span id="remain"></span></div>
</div>
<div class="calendar">
<div class="monthbar"><button id="month" aria-expanded="false"><b></b><span></span><svg aria-hidden="true" class="down" viewBox="0 0 32 32"><path d="M5 11L16 22L27 11" stroke-width="2.5"/></svg></button><button id="today">今</button><button aria-label="上一周" id="prev"><svg aria-hidden="true" class="left" viewBox="0 0 32 32"><path d="M22 5L10 16L22 27" stroke-width="2.1"/></svg></button><button aria-label="下一周" id="next"><svg aria-hidden="true" class="left" viewBox="0 0 32 32"><path d="M22 5L10 16L22 27" stroke-width="2.1"/></svg></button></div>
<div class="letters"></div><div id="dates"></div>
</div>
<div id="agenda"></div>
</section>
<section id="notes" hidden><div class="notesArt"></div></section>
</div>
<slot></slot>
<footer><div class="pulse"><svg aria-hidden="true" class="pulse" viewBox="0 0 390 22"><path d="M1 11H133L143 7L152 15L162 11H178L188 2L197 20L204 11H227L234 6L242 11H389"/><path class="solid" d="M2 8L5 11L2 14L0 11ZM388 8L385 11L388 14L390 11Z"/></svg></div><button id="schedule" aria-pressed="true"><svg aria-hidden="true" class="calendar" viewBox="0 0 32 32"><path d="M3 6H29V29H3ZM10 3V9M22 3V9M3 13H29M9 18H12 M15 18H18M21 18H24M9 23H12M15 23H18"/></svg>日程</button><button id="add" aria-label="新建约定"><span>＋</span></button><button id="letters" aria-pressed="false"><svg aria-hidden="true" class="pen" viewBox="0 0 32 32"><path d="M4 28C9 23 7 19 11 12L21 7L25 11L20 21Q18 23 11 23L4 28ZM21 7L26 2L30 6L25 11M5 27L13 19M12 12L20 20M13 29H29"/><circle cx="14" cy="18" r="1.4"/></svg>便笺</button></footer>
</main>`;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('planner.css?v=cb602ddfc8a4', import.meta.url);
  const styled = new Promise((resolve,reject) => {
    css.onload = resolve;
    css.onerror = reject;
  });
  root.prepend(css);
  const notes = document.getElementById('ca-nscroll');
  app.append(host);
  host.append(notes);
  const $ = s => root.querySelector(s);
  const main = $('main'), sc = $('#scroll'), cal = $('.calendar');
  let selected = offset(new Date(),0), expanded = false, filtered = false;
  let rows, portraits;

  for(let i=0;i<17;i++) {
    const b = document.createElement('i');
    b.style.cssText = `left:${(i*47%86)+7}%;top:${(i*67%48)+29}%;animation-delay:-${i*.74}s;animation-duration:${5+i%4}s;width:${.55+.26*(i%4)}%`;
    $('#dust').append(b);
  }
  $('.letters').innerHTML = 'MON TUE WED THU FRI SAT SUN'.split(' ').map(s=>`<span>${s}</span>`).join('');
  $('#home').onclick = () => document.getElementById('ca-back').click();
  $('#theme').onclick = () => document.getElementById('theme-drop').click();
  $('#before').onclick = () => partner(-1);
  $('#after').onclick = () => partner(1);
  $('#schedule').onclick = () => {tab('ev');sc.scrollTop=0;};
  $('#letters').onclick = () => {tab('nt');notes.scrollTop=0;};
  $('#add').onclick = () => edit('',ymd(selected));

  function page(isNotes) {
    $('#planner').hidden = isNotes;
    $('#notes').hidden = !isNotes;
    $('#schedule').setAttribute('aria-pressed',!isNotes);
    $('#letters').setAttribute('aria-pressed',isNotes);
    $('h1').textContent = isNotes ? 'Notes' : 'Planner';
    $('.subtitle').textContent = isNotes ? '潮汐便笺' : '约定簿';
    main.classList.toggle('notes',isNotes);
    sc.scrollTop = 0;
  }
  function theme(night) {
    main.classList.toggle('night',night);
    $('#theme').setAttribute('aria-pressed',night);
    if(rows) refresh();
  }
  async function portrait(side,name,url) {
    const box = $(side+' .face'), label = $(side+' span');
    label.textContent = label.title = name;
    label.style.fontSize = '';
    if(label.scrollWidth > label.clientWidth && label.clientWidth) {
      label.style.fontSize = `calc(${Math.max(11,23*label.clientWidth/label.scrollWidth)} * var(--u))`;
    }
    // Keep the silhouette on missing or undecodable user images.
    box.replaceChildren();
    if(!url) return;
    const image = new Image();
    image.alt = '';
    image.src = url;
    box.append(image);
    try { await image.decode(); } catch { image.remove(); }
  }
  function render(data,me,other,du,count) {
    rows = data;
    portraits = Promise.all([portrait('.me',me.name,me.ava),portrait('.ta',other.name,other.ava)]);
    $('#before').hidden = $('#after').hidden = count < 2;
    const start = other.ts && offset(new Date(other.ts),0);
    $('#elapsed').textContent = start ? Math.max(0,diff(offset(new Date(),0),start)) : '—';
    $('#met').textContent = start ? ymd(start).replaceAll('-',' . ')+'  相遇' : '尚无相遇记录';
    $('.anniv i').hidden = !start;
    $('#remain').textContent = !start ? '' : du ? `距周年还有 ${du} 天` : '今天是相遇纪念日';
    draw();
  }
  function draw() {
    const now = offset(new Date(),0), focus = ymd(selected), today = ymd(now);
    const y = selected.getFullYear(), m = selected.getMonth();
    const start = expanded ? new Date(y,m,1,12) : selected;
    const first = offset(start,-((start.getDay()+6)%7));
    const count = expanded ? Math.ceil(diff(new Date(y,m+1,1,12),first)/7)*7 : 7;
    $('#month b').textContent = monthNames[m];
    $('#month span').textContent = y;
    $('#month').setAttribute('aria-expanded',expanded);
    $('#prev').ariaLabel = expanded ? '上一月' : '上一周';
    $('#next').ariaLabel = expanded ? '下一月' : '下一周';
    const box = $('#dates');
    box.replaceChildren();
    for(let i=0;i<count;i++) {
      const d = offset(first,i), iso = ymd(d), b = document.createElement('button');
      b.setAttribute('aria-label',iso);
      b.setAttribute('aria-pressed',iso===focus);
      b.classList.toggle('muted',d.getMonth()!==m);
      b.classList.toggle('current',iso===today);
      const dots = Math.min(3,evsOn(iso).length);
      b.innerHTML = `<b>${two(d.getDate())}</b><span>${'<i></i>'.repeat(dots)}</span>`;
      b.onclick = () => {filtered = iso!==focus || !filtered; selected=d; draw();};
      box.append(b);
    }
    const list = $('#agenda');
    list.replaceChildren();
    const groups = filtered ? [[focus.replaceAll('-',' · '),'当日',({ev})=>evOccursOn(ev,focus)]] : [
      ['TODAY','今天',r=>r.du===0], ['WITHIN 7 DAYS','七天内',r=>r.du>0 && r.du<=7],
      ['UPCOMING','之后',r=>r.du>7 && r.du<9999], ['PAST','已过去',r=>r.du>=9999]
    ];
    for(const [en,cn,test] of groups) {
      const part = rows.filter(test);
      if(!part.length && !filtered && cn!=='今天') continue;
      const h = document.createElement('h2');
      h.innerHTML = `<i></i>${cn}<small>${en}</small><span></span>`;
      if(filtered) {
        const all = document.createElement('button');
        all.textContent = '全部日程';
        all.onclick = () => {filtered=false;draw();};
        h.append(all);
      }
      list.append(h);
      if(!part.length) {
        const b = document.createElement('button');
        b.className = 'empty';
        b.textContent = '这一天还空着，写个约定吧  ＋';
        b.onclick = () => edit('',filtered ? focus : today);
        list.append(b);
      }
      for(const {ev,du} of part) {
        const d = filtered ? selected : du<9999 ? offset(now,du) : parse(ev.date);
        const delta = diff(d,now), b = document.createElement('button');
        const mark = ev.kind==='plan' ? '<svg aria-hidden="true" class="sand" viewBox="0 0 32 32"><path d="M5 2h22M5 30h22M8 3q0 8 6 12v2q-6 4-6 12M24 3q0 8-6 12v2q6 4 6 12M10 10h12M11 27l5-4 5 4"/></svg>' : ev.kind==='memo' ? '<svg aria-hidden="true" class="pen" viewBox="0 0 32 32"><path d="M4 28C9 23 7 19 11 12L21 7L25 11L20 21Q18 23 11 23L4 28ZM21 7L26 2L30 6L25 11M5 27L13 19M12 12L20 20M13 29H29"/><circle cx="14" cy="18" r="1.4"/></svg>' : '<svg aria-hidden="true" class="star" viewBox="0 0 32 32"><path d="M16 1Q17 15 29 16Q17 17 16 31Q15 17 3 16Q15 15 16 1Z"/></svg>';
        b.className = 'item';
        b.innerHTML = `<time>${two(d.getDate())}<small>${monthNames[d.getMonth()]?.slice(0,3).toUpperCase() || ''}</small></time>
          <span><strong></strong><small>${mark}${kinds[ev.kind] || '事项'}${delta ? '　·　'+(delta>0 ? delta+' 天后' : -delta+' 天前') : ''}</small></span><em></em><svg aria-hidden="true" class="left" viewBox="0 0 32 32"><path d="M22 5L10 16L22 27" stroke-width="2.1"/></svg>`;
        b.querySelector('strong').textContent = ev.title;
        b.querySelector('em').textContent = ev.time || '全天';
        b.onclick = () => edit(ev.id,ev.date,ev);
        list.append(b);
      }
    }
  }
  function shift(dir) {
    if(expanded) {
      const y=selected.getFullYear(), m=selected.getMonth()+dir;
      selected = new Date(y,m,Math.min(selected.getDate(),new Date(y,m+1,0).getDate()),12);
    } else selected = offset(selected,dir*7);
    filtered=true;
    draw();
  }
  $('#prev').onclick = () => shift(-1);
  $('#next').onclick = () => shift(1);
  let begin;
  cal.ontouchstart = e => {begin=e.touches[0];};
  cal.ontouchend = e => {
    if(!begin) return;
    const t=e.changedTouches[0], dx=t.clientX-begin.clientX;
    if(Math.abs(dx)>Math.max(45,1.6*Math.abs(t.clientY-begin.clientY))) shift(dx<0?1:-1);
    begin=null;
  };
  $('#month').onclick = () => {
    expanded=!expanded;
    draw();
    if(expanded && cal.getBoundingClientRect().bottom>sc.getBoundingClientRect().bottom) cal.scrollIntoView({block:'start'});
  };
  $('#today').onclick = () => {selected=offset(new Date(),0);filtered=expanded=false;draw();};
  function saved(date) {
    selected=parse(date);
    filtered=true;
    tab('ev');
    draw();
    cal.scrollIntoView({block:'start'});
  }
  function destroy() {
    app.append(notes);
    host.remove();
  }
  return {styled,theme,page,render,saved,destroy,get portraits(){return portraits;}};
}
