// Journal decorates Blog's existing controls. Book selection and navigation stay in ib-blogshelf-pack.
(() => {
  'use strict';
  const body = document.body, byId = id => document.getElementById(id);
  const list = byId('sec-blog-list'), editor = byId('sub-blog-editor');
  const active = () => body.dataset.appearance === 'pulsation' && body.classList.contains('on-blog') && body.classList.contains('j7');
  const directory = '<button type="button" class="j7-directory"><svg aria-hidden="true" class="list" viewBox="0 0 32 32"><path d="M11 6H29M11 16H29M11 26H29" stroke-width="2"/><path d="M2 6L5 3L8 6L5 9ZM2 16L5 13L8 16L5 19ZM2 26L5 23L8 26L5 29Z" class="solid"/></svg>目录</button>';
  const heading = `<div class="j7-heading j7-only">
    <div class="j7-brand"><i></i>CHAMBRE VII<i></i></div>
    <button class="j7-back" aria-label="返回"><svg aria-hidden="true" class="left" viewBox="0 0 32 32"><path d="M28 16H4L13 7M4 16L13 25"/></svg><svg aria-hidden="true" class="crest" viewBox="0 0 32 32"><path d="M16 1L31 16 16 31 1 16Z M6 11V6H11M21 6H26V11M26 21V26H21M11 26H6V21"/><path class="solid" d="M13.6 7.5H18.4V13.6H24.5V18.4H18.4V24.5H13.6V18.4H7.5V13.6H13.6Z"/></svg></button>
    <button class="j7-light" aria-label="切换昼夜"><svg aria-hidden="true" class="moon" viewBox="0 0 32 32"><path d="M13 3A13.4 13.4 0 1 0 28 23Q9 28 13 3ZM7 10Q3 24 18 27"/><path class="solid" d="M21 1L22.6 7L28.7 8.4L22.6 9.9L21 16L19.4 9.9L13 8.4L19.4 7ZM26 14L27 16.8L30 17.5L27 18.2L26 21L25 18.2L22 17.5L25 16.8Z"/></svg><svg aria-hidden="true" class="sun" viewBox="0 0 32 32"><circle cx="16" cy="16" r="7.4"/><circle cx="16" cy="16" r="2.65" class="solid"/><path d="M16 1V5 M16 27V31 M1 16H5M27 16H31M5.4 5.4L8.4 8.4 M23.6 23.6L26.6 26.6 M5.4 26.6L8.4 23.6 M23.6 8.4L26.6 5.4"/></svg></button>
    <div class="j7-name">Journal</div><div class="j7-caption">纸上心音</div>
  </div>`;
  function mount(){
    list.insertAdjacentHTML('afterbegin', `<div class="j7-ground j7-only" aria-hidden="true"><div class="j7-focus"></div><svg class="j7-flash" viewBox="0 0 420 344"><path d="M163 233C170 245 181 261 204 257C220 256 221 249 236 252L241 248L246 252H254L258 257L265 230L271 271L276 246L280 252H291L297 245L302 251H319" pathLength="100"/></svg><i class="j7-spark"></i></div>${heading}
      <div class="j7-row j7-only"><span></span>${directory}</div>`);
    byId('m-blog-read').insertAdjacentHTML('afterbegin', heading);
    editor.insertAdjacentHTML('afterbegin', heading);
    for (const area of [list, byId('m-blog-read'), editor]) {
      area.querySelector('.j7-light').onclick = () => byId('theme-drop').click();
    }
    list.querySelector('.j7-back').onclick = () => {
      if (list.dataset.journal !== 'home') return byId('ib-blog-back').click();
      _sec.profile = 'cal'; navTo('profile');
    };
    list.addEventListener('click', e => {
      if (e.target.closest('.j7-directory')) blogOpenCats();
    });
    byId('m-blog-read').querySelector('.j7-back').onclick = () => byId('m-brv-back').click();
    editor.querySelector('.j7-back').onclick = () => editor.querySelector('[data-subback]').click();
    byId('m-ed-format').parentNode.insertAdjacentHTML('afterend', `<div class="j7-formats j7-only">
      <button data-format="txt">纯文本</button><button data-format="md">Markdown</button></div>`);
    editor.querySelectorAll('[data-format]').forEach(button => button.onclick = () => {
      byId('m-ed-format').value = button.dataset.format;
      formats();
    });
    byId('m-ed-content').insertAdjacentHTML('afterend','<div class="j7-pen j7-only" aria-hidden="true"></div><div class="j7-sign j7-only" aria-hidden="true"><svg aria-hidden="true" class="flourish" viewBox="0 0 135 50"><path d="M3 34C22 20 66 62 79 26C92-12 45 8 67 33C78 44 89 18 94 22Q99 27 91 33Q108 25 111 26Q115 27 110 31Q123 26 132 27M23 39C50 34 100 43 125 36"/></svg></div>');
    byId('m-ed-save').insertAdjacentHTML('beforeend','<span class="j7-only"><svg aria-hidden="true" class="pen" viewBox="0 0 32 32"><path d="M4 28C9 23 7 19 11 12L21 7L25 11L20 21Q18 23 11 23L4 28ZM21 7L26 2L30 6L25 11M5 27L13 19M12 12L20 20M13 29H29"/><circle cx="14" cy="18" r="1.4"/></svg>保存</span>');
    byId('sheet-diary').insertAdjacentHTML('afterbegin', '<div class="j7-lock j7-only" aria-hidden="true"></div>');
    body.classList.add('j7');
  }
  function formats(){
    editor.querySelectorAll('[data-format]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.format === byId('m-ed-format').value)));
  }
  function sync(home, authors, cat, diary){
    if (!body.classList.contains('on-blog') || body.dataset.appearance !== 'pulsation') return;
    if (!body.classList.contains('j7')) {
      if (!getComputedStyle(list).getPropertyValue('--j7-ready')) return;
      mount();
    }
    if (!byId('dock').querySelector('.j7-hem') && !body.classList.contains('ca-dock')) {
      byId('dock').insertAdjacentHTML('beforeend','<div class="j7-hem j7-only" aria-hidden="true"><svg aria-hidden="true" class="pulse" viewBox="0 0 390 22"><path d="M1 11H133L143 7L152 15L162 11H178L188 2L197 20L204 11H227L234 6L242 11H389"/><path class="solid" d="M2 8L5 11L2 14L0 11ZM388 8L385 11L388 14L390 11Z"/></svg></div>');
    }
    list.dataset.journal = home ? authors ? 'authors' : 'home' : 'list';
    const friend = cat.startsWith('ai:') && Array.from(byId('ib-shelf').querySelectorAll('[data-cat]')).find(b => b.dataset.cat === cat);
    const label = cat === 'all' ? '全部日志' : cat === 'mine' ? '我的随笔' : cat.startsWith('ai:')
      ? _nmByIdM(cat.slice(3),friend?.querySelector('span')?.textContent || '友人随笔') : cat;
    list.querySelector('.j7-row span').textContent = authors ? '友人随笔' : label;
    list.querySelector('.j7-caption').textContent = diary ? '密码日记本' : '纸上心音';
    list.querySelector('.j7-back').setAttribute('aria-label',list.dataset.journal === 'home' ? '返回桌面' : '返回');
  }
  function card(cat, label, english, bucket, icon){
    const button = document.createElement('button');
    button.className = 'shc ' + (english ? 'j7-major' : 'j7-minor');
    button.dataset.cat = cat;
    const n = bucket?.n || 0, last = bucket?.last;
    const date = new Date(last?.created);
    const stamp = english && !isNaN(date) ? `<time>${date.getMonth()+1} · ${date.getDate()}</time>` : '';
    const title = last ? esc(last.title || '无标题') : '暂无日志';
    const line = `<small>${stamp}<span>${title}</span></small>`;
    button.innerHTML = (english ? `<span>${label} <i>${english}</i>${line}</span>` : `${icon}<span>${esc(label)}</span>${line}`)
      + `<span class="j7-number"><b>${String(n).padStart(2,'0')}</b>篇</span>` + (english ? '' : '<svg aria-hidden="true" class="chevron" viewBox="0 0 32 32"><path d="M11 4L23 16L11 28" stroke-width="2.4"/></svg>');
    return button;
  }
  function shelf(host, {authors, ids, ai, names, all, mine, friends, cats, byCat}){
    if (authors) {
      for (const id of ids) host.append(card('ai:'+id,names[id] || 'TA','',ai[id],'<svg aria-hidden="true" class="pen" viewBox="0 0 32 32"><path d="M4 28C9 23 7 19 11 12L21 7L25 11L20 21Q18 23 11 23L4 28ZM21 7L26 2L30 6L25 11M5 27L13 19M12 12L20 20M13 29H29"/><circle cx="14" cy="18" r="1.4"/></svg>'));
      if (!ids.length) host.innerHTML = '<div class="empty">暂无友人随笔</div>';
      return;
    }
    host.append(card('all','全部日志','All',all),card('mine','我的随笔','Mine',mine),card('__friends','友人随笔','Friends',friends));
    host.insertAdjacentHTML('beforeend',`<div class="j7-break">自建分类<i></i>${directory}</div>`);
    const scroll = document.createElement('div');
    scroll.className = 'j7-cats';
    cats.forEach(({name},i) => {
      if (name) scroll.append(card(name,name,'',byCat[name],i%2 ? '<svg aria-hidden="true" class="compass" viewBox="0 0 32 32"><circle cx="16" cy="16" r="12.7"/><path d="M16 1V5M16 27V31M1 16H5M27 16H31M22 9L18 18L10 23L14 14ZM14 14L18 18"/></svg>' : '<svg aria-hidden="true" class="moon" viewBox="0 0 32 32"><path d="M13 3A13.4 13.4 0 1 0 28 23Q9 28 13 3ZM7 10Q3 24 18 27"/><path class="solid" d="M21 1L22.6 7L28.7 8.4L22.6 9.9L21 16L19.4 9.9L13 8.4L19.4 7ZM26 14L27 16.8L30 17.5L27 18.2L26 21L25 18.2L22 17.5L25 16.8Z"/></svg>'));
    });
    if (!scroll.children.length) scroll.innerHTML = '<div class="empty">在目录中添加分类</div>';
    host.append(scroll);
  }
  function reader(host){
    const actions = host.querySelector('.pv-actions');
    actions.insertAdjacentHTML('beforebegin','<div class="j7-ecg"><svg aria-hidden="true" class="pulse" viewBox="0 0 390 22"><path d="M1 11H133L143 7L152 15L162 11H178L188 2L197 20L204 11H227L234 6L242 11H389"/><path class="solid" d="M2 8L5 11L2 14L0 11ZM388 8L385 11L388 14L390 11Z"/></svg></div>');
    actions.insertBefore(byId('m-pv-mem'),byId('m-pv-del'));
    byId('m-pv-edit')?.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" class="pen" viewBox="0 0 32 32"><path d="M4 28C9 23 7 19 11 12L21 7L25 11L20 21Q18 23 11 23L4 28ZM21 7L26 2L30 6L25 11M5 27L13 19M12 12L20 20M13 29H29"/><circle cx="14" cy="18" r="1.4"/></svg>');
    host.querySelector('.pv-sec').textContent = '留言';
  }
  window.IBJournal = { active, sync, shelf, reader, formats };
})();
