// Warm the garden on the desk, without moving any of IB's controls.
const style = document.createElement('link');
style.rel = 'preload';
style.as = 'style';
style.href = new URL('mailbox.css?v=7300eeaec878', import.meta.url);
document.head.append(style);
const markup = `<main id="stage" data-view="garden">
 <i class="haze backcloth"></i><i class="veil"></i>
 <header>
  <button id="back" aria-label="返回桌面"><svg aria-hidden="true" class="crest" viewBox="0 0 32 32"><path stroke-width="1.05" d="M16 1L31 16 16 31 1 16Z M6 11V6H11 M21 6H26V11M26 21V26H21M11 26H6V21"/><path stroke-width=".6" fill="currentColor" d="M14 9H18V14H23V18H18V23H14V18H9V14H14Z"/></svg><svg aria-hidden="true" class="left" viewBox="0 0 32 32"><path d="M28 16H4L13 7M4 16L13 25"/></svg></button>
  <span class="brand"><i></i><span id="brand" role="status">CHAMBRE VII</span><i></i></span>
  <button id="theme" aria-label="切换至午夜"><svg aria-hidden="true" class="moon" viewBox="0 0 32 32"><path d="M13 3A13.4 13.4 0 1 0 28 23Q9 28 13 3ZM7 10Q3 24 18 27"/><path fill="currentColor" stroke-width=".6" d="M22 2L23.6 8L29 9L23.6 10.4L22 17L20.5 10.4L15 9L20.5 8Z"/><circle cx="29" cy="2" r=".93" fill="currentColor"/></svg><svg aria-hidden="true" class="sun" viewBox="0 0 32 32"><circle cx="16" cy="16" r="7.1"/><circle fill="currentColor" cx="16" cy="16" r="2.1"/><path d="M16 1V6 M16 26V31 M1 16H6M26 16H31M5 5L9 9 M5 27L9 23 M23 9L27 5M23 23L27 27"/></svg></button>
 </header>
 <section id="garden" aria-label="缄封花园">
  <div class="title"><h1>Lettres</h1><h2>缄封花园</h2></div>
  <div class="cabinet" id="swipe">
   <div id="specimen">
    <div class="wings">
     <i class="gauche wing"></i><i class="droite wing"></i><i class="veins"></i><i class="fil"></i>
    </div>
    <button id="open" aria-label="轻触火漆拆信">
     <i class="poche"></i><i class="pli"></i><i class="arteres"></i><i class="aura"></i><i class="sceau"></i><i class="glint"></i>
    </button>
   </div>
   <button id="hint">轻触火漆拆信</button>
  </div>
  <div class="folio"><span id="number"></span><i></i><span id="total"></span></div>
  <div class="turn"><button id="prev" aria-label="上一封"><svg aria-hidden="true" class="left" viewBox="0 0 32 32"><path d="M28 16H4L13 7M4 16L13 25"/></svg></button><button id="sender" aria-live="polite"></button><button id="next" aria-label="下一封"><svg aria-hidden="true" class="right" viewBox="0 0 32 32"><path d="M4 16H28L19 7M28 16L19 25"/></svg></button></div>
  <div class="postline"><time id="date"></time><i></i><span class="postal" id="postal"></span></div>
  <div class="ecg"><svg aria-hidden="true" class="pulse" viewBox="0 0 332 27"><path d="M1 14H121L132 9L143 19L153 14H164L172 2L182 25L188 14H213L220 7L227 14H331"/><path d="M1 14H121L132 9L143 19L153 14H164L172 2L182 25L188 14H213L220 7L227 14H331"/></svg></div>
  <nav><button id="receive"><svg aria-hidden="true" class="receive" viewBox="0 0 32 32"><path d="M3 12V27H29V12M3 12L10 7M29 12L22 7M3 12L16 22L29 12M4 26L11 19M28 26L21 19M16 2V14M11.7 9.7L16 14L20.3 9.7"/></svg>收信</button><button id="write"><svg aria-hidden="true" class="pen" viewBox="0 0 32 32"><path d="M4 28C9 23 7 19 11 12L21 7L25 11L20 21Q18 23 11 23L4 28ZM21 7L26 2L30 6L25 11M5 27L13 19M12 12L20 20M13 29H29"/><circle cx="14" cy="18" r="1.4"/></svg>写信</button><button id="shelf"><svg aria-hidden="true" class="index" viewBox="0 0 32 32"><path d="M4 11H28V28H4ZM6 7H26M8 3H24M9 16H21M9 21H14M22 20V25M19.5 22.5H24.5"/></svg>索引</button></nav>
 </section>
 <section id="archive" hidden aria-label="通信档案">
  <div class="title"><h1>Index</h1><h2>通信档案</h2></div>
  <label class="finder"><svg aria-hidden="true" class="search" viewBox="0 0 32 32"><circle cx="13.6" cy="13.6" r="10.2"/><path d="M21 21L29 29M10 13.6H17M13.5 10V17"/></svg><input id="search" placeholder="输入邮编检索" type="search" aria-label="邮编检索" inputmode="numeric" maxlength="6" autocomplete="off"></label>
  <div class="register"><div class="bookline"><span>CHAMBRE VII</span><span id="stats"></span></div>
   <template id="row"><button class="entry"><i></i><span><strong></strong><small></small></span><time></time><svg aria-hidden="true" class="right" viewBox="0 0 32 32"><path d="M4 16H28L19 7M28 16L19 25"/></svg></button></template>
   <div id="listing"></div><p id="empty" hidden>未找到匹配的信件</p></div>
  <div class="colophon"><i></i><button id="export">导出信件</button><i></i></div>
 </section>
 <section id="reader" hidden aria-label="第七病房通信笺">
  <div class="stack">
   <div class="under papeterie"></div>
   <article id="paper" class="papeterie">
    <div id="sheetHead">
     <div class="clinic"><svg aria-hidden="true" class="mini" viewBox="0 0 32 32"><path d="M12 1H20V12H31V20H20V31H12V20H1V12H12Z"/></svg>第七病房通信笺</div>
     <h3>Correspondance</h3>
     <div class="franking"><i class="stamp timbre"></i><svg aria-hidden="true" class="cachet" viewBox="0 0 86 60"><circle cx="60" cy="31" r="24"/><circle cx="60" cy="31" r="21" stroke-dasharray="1 1.25"/><path d="M38 26H82M38 37H82M3 25Q12 20 19 25T38 25M2 31Q12 26 19 31T38 31M2 37Q12 32 19 37T38 37"/><g stroke="none" fill="currentColor" font-family="IB P7 Latin" font-weight="700" text-anchor="middle"><text x="60" y="34.4" font-size="9.4" letter-spacing="1">POSTE</text><text x="60" y="46.5" font-size="8.3">VII</text></g><path d="M60 14V23M55.5 18.5H64.5" stroke-width="2.1"/></svg></div>
    </div>
    <div class="meta"><div id="fromLine"><em>De</em><span id="author"></span></div><div id="toLine"><em>À</em><span id="recipient"></span></div><time id="sheetDate"></time><span class="postal" id="code"></span></div>
    <div class="mark"><i class="motif halfL"></i><i class="motif halfR"></i></div>
    <div class="bodycopy" tabindex="0"><div id="copy"></div><div id="signed"></div></div>
    <div id="ink"><slot name="lw-body"></slot></div>
    <footer><span>CONFIDENTIEL</span><svg aria-hidden="true" class="pulse" viewBox="0 0 332 27"><path d="M1 14H121L132 9L143 19L153 14H164L172 2L182 25L188 14H213L220 7L227 14H331"/><path d="M1 14H121L132 9L143 19L153 14H164L172 2L182 25L188 14H213L220 7L227 14H331"/></svg><span id="leaf"></span></footer>
   </article>
  </div>
  <div class="readControls"><button id="pair"><svg aria-hidden="true" class="layers" viewBox="0 0 32 32"><path d="M4 11L23 8L26 26L7 29ZM9 8L10 3L29 6L27 20M9 15L18 13.5M10 20L17 19"/></svg><span></span></button><button id="reply"><svg aria-hidden="true" class="pen" viewBox="0 0 32 32"><path d="M4 28C9 23 7 19 11 12L21 7L25 11L20 21Q18 23 11 23L4 28ZM21 7L26 2L30 6L25 11M5 27L13 19M12 12L20 20M13 29H29"/><circle cx="14" cy="18" r="1.4"/></svg>写信</button><button id="more" aria-controls="actions" aria-expanded="false">更多</button></div>
  <div class="writeControls"><span><slot name="lw-state"></slot></span><button id="fold"><svg aria-hidden="true" class="receive" viewBox="0 0 32 32"><path d="M3 12V27H29V12M3 12L10 7M29 12L22 7M3 12L16 22L29 12M4 26L11 19M28 26L21 19M16 2V14M11.7 9.7L16 14L20.3 9.7"/></svg>封缄</button></div>
  <div id="actions" hidden>
   <button id="favorite">收藏</button><button id="memory">生成记忆</button><button id="forward">转发</button><button id="delete">删除</button>
  </div>
 </section>
 <section id="cover" aria-label="院内密函" hidden>
  <div class="title"><h1 id="caption"></h1><h2 id="kind"></h2></div>
  <div class="mailpiece">
   <div class="wrapper papeterie">
    <div class="hospital"><svg aria-hidden="true" class="mini" viewBox="0 0 32 32"><path d="M12 1H20V12H31V20H20V31H12V20H1V12H12Z"/></svg> CHAMBRE VII</div><div class="smallline">CORRESPONDANCE &nbsp; / &nbsp; PRIVÉE</div>
    <div class="franking"><i class="stamp timbre"></i><svg aria-hidden="true" class="cachet" viewBox="0 0 86 60"><circle cx="60" cy="31" r="24"/><circle cx="60" cy="31" r="21" stroke-dasharray="1 1.25"/><path d="M38 26H82M38 37H82M3 25Q12 20 19 25T38 25M2 31Q12 26 19 31T38 31M2 37Q12 32 19 37T38 37"/><g stroke="none" fill="currentColor" font-family="IB P7 Latin" font-weight="700" text-anchor="middle"><text x="60" y="34.4" font-size="9.4" letter-spacing="1">POSTE</text><text x="60" y="46.5" font-size="8.3">VII</text></g><path d="M60 14V23M55.5 18.5H64.5" stroke-width="2.1"/></svg></div>
    <div class="address"><small id="direction"></small><span id="name"></span></div>
    <span id="signature"></span><span class="private">亲启</span>
   </div>
   <div class="vine"><i class="motif"></i></div>
  </div>
  <div class="settings">
   <label id="pick"><span id="pickLabel"></span><slot name="m-letter-ai"></slot><svg aria-hidden="true" class="small" viewBox="0 0 32 32"><path d="M4 11L16 22L28 11" stroke-width="3"/></svg></label>
   <label id="material">Context · 写信素材 <slot name="m-letter-mat"></slot><svg aria-hidden="true" class="small" viewBox="0 0 32 32"><path d="M4 11L16 22L28 11" stroke-width="3"/></svg></label>
   <div class="options"><slot name="m-gb-ck"></slot><slot name="m-egg-ck"></slot></div>
  </div>
  <div class="coverFoot"><div id="notice"></div><svg aria-hidden="true" class="pulse" viewBox="0 0 332 27"><path d="M1 14H121L132 9L143 19L153 14H164L172 2L182 25L188 14H213L220 7L227 14H331"/><path d="M1 14H121L132 9L143 19L153 14H164L172 2L182 25L188 14H213L220 7L227 14H331"/></svg><button id="unseal"></button></div>
 </section>
</main>`;
const stamps = ['timbre', 'iris', 'coeur', 'rose'];
const num = n => String(n).padStart(2, '0');
const native = id => document.getElementById(id);
const day = l => new Date(l.created).toLocaleDateString('zh-CN', {year:'numeric', month:'2-digit', day:'2-digit'});
const demo = l => l.id === DEMO_LETTER_ID;
const postal = l => demo(l) ? '260323' : _getLetterPostal(l.id);

export function mount(onReady) {
  const host = document.createElement('div');
  host.id = 'ib-p7-letters';
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = markup;
  const el = id => root.getElementById(id);
  const stage = el('stage'), reader = el('reader'), garden = el('garden');
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = style.href;
  host.style.visibility = 'hidden';
  garden.inert = true;
  css.onload = () => {
    if (!host.isConnected) return;
    host.style.visibility = '';
    onReady();
  };
  css.onerror = () => {
    if (host.isConnected) { toast('缄封花园样式加载失败'); home(); }
  };
  root.prepend(css);

  // Slot the original controls rather than mirroring preferences, drafts or API options.
  const controls = [...root.querySelectorAll('slot')].map(slot => {
    const control = native(slot.name), anchor = document.createComment(slot.name);
    control.replaceWith(anchor);
    control.slot = slot.name;
    host.append(control);
    return {anchor, control};
  });
  document.body.append(host);
  function measure() {
    stage.style.setProperty('--u', `${host.clientWidth / 420}px`);
    stage.style.setProperty('--v', `${host.clientHeight / 880}px`);
  }
  measure();
  const resize = new ResizeObserver(measure);
  resize.observe(host);
  const ai = native('m-letter-ai'), ink = native('lw-body');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let letters = [], originals, current = 0, mine = false, previous = 'garden';
  let mode, writingFrom, opening, changing = false;
  const selected = () => letters[current];
  const name = l => demo(l) ? (stage.classList.contains('night') ? 'Salome' : 'Sui') : _nmByIdM(l.friendId, l.from || 'AI');
  const writing = () => reader.classList.contains('writing');
  function animate(node, frames, duration) {
    if (!reduced.matches && !stage.classList.contains('reduced')) {
      node.animate(frames, {duration, easing:'cubic-bezier(.19,.78,.26,1)'});
    }
  }
  function view(next) {
    menu(false);
    el(stage.dataset.view).hidden = true;
    stage.dataset.view = next;
    el(next).hidden = false;
    el('back').ariaLabel = next === 'garden' ? '返回桌面' : writing() && next === 'reader' ? '存草稿并退出' : '返回';
    animate(el(next), [{opacity:0, transform:'translateY(1%)'}, {opacity:1, transform:'none'}], 380);
  }
  function themeChanged() {
    const night = document.body.classList.contains('theme-infernal');
    stage.classList.toggle('night', night);
    stage.classList.toggle('reduced', document.body.classList.contains('ib-reduce'));
    el('theme').ariaLabel = night ? '切换至白昼' : '切换至午夜';
    if (selected() && demo(selected())) {
      el('sender').textContent = name(selected());
      el('author').textContent = el('signed').textContent = name(selected());
    }
    if (!el('archive').hidden) list();
  }
  themeChanged();
  el('theme').onclick = () => native('theme-drop').click();
  function post(id, digits) {
    el(id).replaceChildren(...Array.from(digits, d => {
      const b = document.createElement('b'); b.textContent = d; return b;
    }));
  }
  function showItem(i, turn = 0) {
    current = letters.length ? (i + letters.length) % letters.length : 0;
    const l = selected();
    el('number').textContent = num(l ? current + 1 : 0);
    el('total').textContent = num(letters.length);
    el('prev').disabled = el('next').disabled = letters.length < 2;
    el('open').disabled = el('hint').disabled = el('sender').disabled = !l;
    el('hint').textContent = l ? '轻触火漆拆信' : '暂无信件';
    el('sender').textContent = l ? name(l) : 'Lettres';
    el('date').textContent = !l ? '' : demo(l) ? '847' : day(l).slice(5).replace('/', ' · ');
    el('postal').parentElement.hidden = !l;
    post('postal', l ? postal(l) : '');
    if (turn) {
      animate(el('specimen'), [{transform:`translateX(${turn*27}%) rotate(${turn*6}deg) scale(.89)`,opacity:.2},{transform:'none',opacity:1}], 560);
      animate(el('sender'), [{transform:`translateX(${turn*21}%)`,opacity:.15},{transform:'none',opacity:1}], 390);
    }
  }
  function turn(d) { if (!opening && letters.length > 1) showItem(current + d, d); }
  el('prev').onclick = () => turn(-1);
  el('next').onclick = () => turn(1);
  const swipe = el('swipe');
  let down, swiped;
  swipe.onpointerdown = e => {
    down = [e.clientX,e.clientY]; swiped = false;
    swipe.setPointerCapture(e.pointerId);
  };
  swipe.onpointercancel = () => { down = null; };
  swipe.onpointerup = e => {
    if (!down) return;
    const dx = e.clientX - down[0], dy = e.clientY - down[1]; down = null;
    if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)*1.2) {
      swiped = true; turn(dx < 0 ? 1 : -1);
    }
  };
  swipe.onclick = () => { if (!swiped) openSeal(); swiped = false; };
  el('sender').onclick = openSeal;
  function openSeal() {
    if (opening || !selected()) return;
    garden.classList.add('busy');
    opening = setTimeout(() => {
      opening = null; garden.classList.remove('busy'); read('garden');
    }, reduced.matches || stage.classList.contains('reduced') ? 0 : 715);
  }

  function stamp(scope, index) {
    scope.querySelector('.stamp').className = 'stamp ' + stamps[index % stamps.length];
  }
  function list() {
    el('stats').textContent = native('m-letters-stats').textContent;
    const q = el('search').value.trim(), rows = document.createDocumentFragment();
    letters.forEach((l, i) => {
      const code = postal(l);
      if (!code.includes(q)) return;
      const row = el('row').content.firstElementChild.cloneNode(true);
      row.querySelector('i').className = 'stamp ' + stamps[i % stamps.length];
      row.querySelector('strong').textContent = name(l);
      row.querySelector('small').textContent = 'P.O. ' + code;
      row.querySelector('time').textContent = demo(l) ? '847' : day(l);
      row.onclick = () => { showItem(i); read('archive'); };
      rows.append(row);
    });
    el('listing').replaceChildren(rows);
    el('empty').hidden = !!el('listing').childElementCount;
    el('empty').textContent = letters.length ? '未找到匹配的信件' : '暂无信件';
  }
  el('shelf').onclick = () => { el('search').value = ''; list(); view('archive'); };
  el('search').oninput = list;
  el('export').onclick = () => native('m-letters-export').click();

  function face() {
    const l = selected(), source = l.replyTo && originals[l.replyTo], sheet = mine ? source : l;
    reader.classList.toggle('mine', mine);
    el('author').textContent = el('signed').textContent = mine ? source.from || '我' : name(l);
    el('copy').textContent = sheet.content;
    el('leaf').textContent = demo(l) ? '847 - Page Not Found' : day(sheet) + ' ' + new Date(sheet.created).toLocaleTimeString('zh-CN', {hour:'2-digit', minute:'2-digit'});
    el('pair').hidden = !source;
    el('pair').querySelector('span').textContent = mine ? '查看回信' : '查看原信';
    el('sheetDate').textContent = mine ? '原信' : source ? '回信' : '来信';
    el('code').hidden = mine; post('code', postal(l));
    el('memory').disabled = el('favorite').disabled = demo(l);
    el('more').hidden = mine;
    reader.querySelector('.bodycopy').scrollTop = 0;
  }
  function read(from) {
    previous = from; mine = false;
    reader.className = selected().replyTo && originals[selected().replyTo] ? 'linked' : '';
    reader.querySelector('.mark').style.transform = '';
    stamp(reader, current); face(); view('reader');
    animate(el('paper'), [{transform:'translateY(24%) scale(.69) rotateX(-19deg)',opacity:.1},{transform:'none',opacity:1}], 650);
  }
  el('pair').onclick = () => {
    menu(false); mine = !mine; face();
    animate(el('paper'), [{transform:'none'},{transform:`translateX(${mine?9:-9}%) rotate(${mine?3:-3}deg)`,opacity:.44},{transform:'none',opacity:1}], 660);
  };
  function menu(show) {
    el('actions').hidden = !show;
    el('more').setAttribute('aria-expanded', String(show));
  }
  el('more').onclick = () => menu(el('actions').hidden);
  el('paper').onclick = () => menu(false);
  for (const [id, action] of Object.entries({favorite:_favAddLetterM, memory:genMemoryFromLetterM, forward:_ltrFwdM, delete:deleteLetterM})) {
    el(id).onclick = () => { menu(false); action(selected().id); };
  }

  function progress() {
    const busy = native('m-letter-req').disabled;
    el('brand').textContent = busy ? '写信中…' : 'CHAMBRE VII';
    el('write').disabled = el('reply').disabled = el('receive').disabled = busy;
    el('unseal').disabled = changing || busy || !ai.value;
  }
  const requests = new MutationObserver(progress);
  requests.observe(native('m-letter-req'), {attributes:true, attributeFilter:['disabled']});
  function address() {
    const target = ai.selectedOptions[0];
    el('name').textContent = ai.value ? target.textContent : '—';
    stamp(el('cover'), Math.max(0, ai.selectedIndex - 1));
    progress();
  }
  ai.addEventListener('change', address);
  function cover(next) {
    mode = next;
    const send = mode === 'send', receive = mode === 'receive';
    if (!send) {
      writingFrom = stage.dataset.view;
      const fid = selected()?.friendId;
      if (fid && [...ai.options].some(o => o.value === fid)) ai.value = fid;
    }
    el('caption').textContent = send ? 'Sous pli' : receive ? 'Réception' : 'Écriture';
    el('kind').textContent = send ? '院内密函' : receive ? '收信' : '写信';
    el('direction').textContent = receive ? 'De' : 'À';
    el('signature').textContent = send ? native('lw-from').textContent : '';
    el('pick').hidden = send;
    el('pickLabel').textContent = receive ? '来信人' : '收信人';
    el('notice').textContent = ai.options.length < 2 ? '请先配置 API' : send ? '寄出后将请求 AI 回信' : receive ? '确认后将请求 AI 写信' : '写信时自动保存草稿';
    el('unseal').textContent = send ? '寄出并等回信' : receive ? '接收信件' : '开始写信';
    address(); view('cover');
    animate(el('cover').querySelector('.mailpiece'), [{transform:'translateY(30%) rotate(-12deg) scale(.78)'},{transform:'rotate(-4deg)'}], 620);
  }
  el('receive').onclick = () => cover('receive');
  el('write').onclick = el('reply').onclick = () => cover('write');
  function draft() {
    el('fold').disabled = !ink.value.trim();
    el('leaf').textContent = ink.value.length + ' / 4000';
    reader.querySelector('.mark').style.transform = 'scale(' + (.43 + Math.min(.57,ink.value.length/180)) + ')';
  }
  ink.addEventListener('input', draft);
  el('fold').onclick = () => cover('send');
  el('unseal').onclick = async () => {
    if (changing || !ai.value) return;
    changing = true; progress();
    try {
      if (mode === 'write') {
        await _lwOpen();
        if (native('lw-ov').hidden) return;
        if (!host.isConnected) { native('lw-ov').hidden = true; return; }
        reader.className = 'writing';
        el('recipient').textContent = native('lw-to').textContent;
        el('code').hidden = true;
        stamp(reader, ai.selectedIndex - 1); draft(); view('reader');
      } else if (mode === 'send') {
        if (await _lwSend()) { reader.className = ''; view('garden'); }
      } else {
        requestLetterM(); view('garden');
      }
    } finally { changing = false; progress(); }
  };
  function home() {
    _sec.profile = 'cal'; navTo('profile');
  }
  function back() {
    if (changing) return true;
    if (!el('actions').hidden) menu(false);
    else if (!el('cover').hidden) view(mode === 'send' ? 'reader' : writingFrom);
    else if (!reader.hidden && writing()) {
      changing = true;
      _lwClose().then(() => {
        changing = false;
        if (writingFrom === 'reader') read(previous);
        else { reader.className = ''; view('garden'); }
      });
    } else if (!reader.hidden) view(previous);
    else if (!el('archive').hidden) view('garden');
    else home();
    return true;
  }
  el('back').onclick = back;
  host.onkeydown = e => {
    if (e.key === 'Escape') back();
    if (!garden.hidden && ['ArrowLeft','ArrowRight'].includes(e.key)) turn(e.key === 'ArrowLeft' ? -1 : 1);
  };
  function render(real, sample, userLetters) {
    const last = selected();
    letters = sample ? [...real, sample] : real;
    originals = userLetters;
    garden.inert = false;
    const index = letters.findIndex(l => l.id === last?.id);
    if (index < 0 && !reader.hidden && !writing()) view(previous);
    showItem(!garden.hidden || index < 0 ? 0 : index);
    if (!el('archive').hidden) list();
    progress();
    onReady();
  }
  function destroy() {
    clearTimeout(opening);
    requests.disconnect();
    resize.disconnect();
    if (!native('lw-ov').hidden && writing()) _lwClose();
    ai.removeEventListener('change', address);
    ink.removeEventListener('input', draft);
    for (const {anchor,control} of controls) {
      control.removeAttribute('slot'); anchor.replaceWith(control);
    }
    host.remove();
  }
  return {render, themeChanged, back, destroy, get ready() { return !host.style.visibility && !garden.inert; }};
}
