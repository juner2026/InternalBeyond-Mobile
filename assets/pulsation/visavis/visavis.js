(() => {
  const page = document.getElementById('page-beyond');
  if(!document.getElementById('ib-vv-css').sheet) return;
  page.classList.add('vv-ready');
  const body = document.body;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = page.querySelector('.pg-hero');
  hero.insertAdjacentHTML('afterbegin', `
    <div class="vv-hero-art" aria-hidden="true">
      <div class="vv-day-layer"></div>
      <div class="vv-night-layer">
        <div class="vv-eye">
          <div class="vv-gaze"><i class="vv-iris"></i></div><i class="vv-glare"></i>
          <i class="vv-lid vv-lower"></i><i class="vv-lid"></i>
        </div>
        <div class="vv-night-court"></div><div class="vv-blood"></div>
      </div>
      <i class="vv-star a"></i><i class="vv-star b"></i><i class="vv-star c"></i><i class="vv-star d"></i>
    </div>`);

  hero.insertAdjacentHTML('beforeend', `
    <div class="vv-head">
      <div class="brand"><span></span>CHAMBRE VII<span></span></div>
      <button type="button" class="emblem" aria-label="菜单"><svg class="vv-icon vv-crest" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 1L31 16 16 31 1 16Z M6 11V6H11M21 6H26V11M26 21V26H21M11 26H6V21"/><path class="solid" d="M13.6 7.5H18.4V13.6H24.5V18.4H18.4V24.5H13.6V18.4H7.5V13.6H13.6Z"/></svg></button>
      <button type="button" class="vv-theme" aria-label="切换明暗"><svg class="vv-icon vv-moon" viewBox="0 0 32 32" aria-hidden="true"><path d="M13 3A13.4 13.4 0 1 0 28 23Q9 28 13 3ZM7 10Q3 24 18 27"/><path class="solid" d="M21 1L22.6 7L28.7 8.4L22.6 9.9L21 16L19.4 9.9L13 8.4L19.4 7ZM26 14L27 16.8L30 17.5L27 18.2L26 21L25 18.2L22 17.5L25 16.8Z"/></svg><svg class="vv-icon vv-sun" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="7.4"/><circle cx="16" cy="16" r="2.65" class="solid"/><path d="M16 1V5 M16 27V31 M1 16H5M27 16H31M5.4 5.4L8.4 8.4 M23.6 23.6L26.6 26.6 M5.4 26.6L8.4 23.6 M23.6 8.4L26.6 5.4"/></svg></button>
      <h1><button type="button" title="搜索动态">Beyond</button><small>友人近况</small></h1>
    </div>`);
  hero.querySelector('.emblem').onclick = () => document.getElementById('menu-btn').click();
  hero.querySelector('.vv-theme').onclick = () => {
    gaze.classList.remove('tracking');
    gaze.style.transform = '';
    document.getElementById('theme-drop').click();
  };
  hero.querySelector('h1 button').onclick = () => document.getElementById('bx-search-btn').click();
  const base = document.getElementById('ib-vv-css').href;
  const night = hero.querySelector('.vv-night-layer');
  // Decode all six layers before revealing the moving eye over the complete still.
  const enter = new IntersectionObserver(entries => {
    if(!entries.some(entry => entry.isIntersecting)) return;
    enter.disconnect();
    const layers = ['court1.webp?v=408712fc3af8', 'sclera.webp?v=6f906d813c3a', 'iris.webp?v=4d585d6be763', 'glare.webp?v=e9610ee3cd8f', 'upper.webp?v=4b2a3bb585df', 'lower.webp?v=8084334ee556'];
    Promise.all(layers.map(path => {
      const image = new Image();
      image.src = new URL(path, base).href;
      return image.decode();
    })).then(() => night.classList.add('vv-loaded')).catch(() => {});
  });
  enter.observe(hero);
  page.querySelector('#ibfc-pic').insertAdjacentHTML('afterbegin', `<svg class="vv-icon vv-pic" viewBox="0 0 32 32" aria-hidden="true"><path d="M3 5.5H29V26.5H3Z M4 23L12 15L17 20L22.5 13L28.5 19M4 26L13.6 16.8"/><circle cx="10.7" cy="11.1" r="2.1"/><path d="M16 2L19 5.5L16 9L13 5.5Z" class="solid"/></svg>`);
  page.querySelector('#ibfc-vis').insertAdjacentHTML('afterbegin', `<svg class="vv-icon vv-people" viewBox="0 0 32 32" aria-hidden="true"><circle cx="13.3" cy="10.5" r="5.1"/><path d="M2.6 26C3 14.4 23.1 14.4 24 26M21.4 6C27.7 6 27.7 15 22 15M23.6 17.6Q29 19 29.7 24.8"/></svg>`);
  page.querySelector('#ibfc-loc').insertAdjacentHTML('afterbegin', `<svg class="vv-icon vv-pin" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 29.4Q5.9 19.4 5.9 12.9A10.1 10.1 0 1 1 26.1 12.9Q26.1 19.4 16 29.4Z"/><circle cx="16" cy="12.9" r="4.4"/><path d="M11 30H21"/></svg>`);
  page.querySelector('#ibfc-send').insertAdjacentHTML('afterbegin', `<svg class="vv-icon vv-send" viewBox="0 0 32 32" aria-hidden="true"><path d="M2 15L29 3L21.6 29L14.8 18.8Z M14.8 18.8L29 3M14.8 19L14.3 26.8L18.2 23.9"/></svg>`);
  page.querySelector('#ibf-list').insertAdjacentHTML('afterend', '<div class="vv-footer"><i>Vis-à-vis</i></div>');

  const eye = hero.querySelector('.vv-eye');
  const gaze = eye.querySelector('.vv-gaze');
  let release;
  function follow(x, y){
    if(body.dataset.appearance !== 'pulsation' || !body.classList.contains('theme-infernal') ||
       reduced.matches || body.classList.contains('ib-reduce')) return;
    const rect = eye.getBoundingClientRect();
    if(rect.bottom <= 0) return;
    const dx = x - rect.left - rect.width/2, dy = y - rect.top - rect.height/2;
    const radius = Math.hypot(dx, dy, rect.width*.57);
    gaze.classList.add('tracking');
    gaze.style.transform = `translate(${27*dx/radius}%,${15*dy/radius}%)`;
    clearTimeout(release);
    release = setTimeout(() => {
      gaze.classList.remove('tracking');
      gaze.style.transform = '';
    }, 2600);
  }
  for(const name of ['pointerdown','pointermove']){
    page.addEventListener(name, event => follow(event.clientX,event.clientY), {passive:true});
  }
  page.querySelector('#ibfc-ta').addEventListener('input', function(){
    const box = this.getBoundingClientRect();
    follow(box.left + Math.min(this.value.length*16,box.width),box.top);
  });

  // Each path follows the artery painted on its own floor plate.
  const cords = [
    [385,-3.3,'M26 -6C11 13 100 9 100 63C99 93 68 146.3 82 204.05C100 234.85 93 281.05 67 341C52 368 31 352 26 391'],
    [272,-1.94,'M394 -6C371 28 325 14 329 80C332 98 308 166 345 205C368 230 408 223 394 278'],
    [256,-.46,'M26 -6C11 13 100 9 100 63C99 93 68 97.28 82 135.68C100 156.16 93 186.88 67 212C52 239 31 223 26 262']
  ];
  window.IBVisavis = (item, post, index) => {
    const west = index % 2 === 1;
    const privatePost = post.vis === 'user';
    const floor = west ? 1 : privatePost ? 2 : index % 4;
    const [height, offset, path] = cords[floor];
    item.classList.add('vv-floor-' + floor);
    item.classList.toggle('vv-west',west);
    item.classList.toggle('vv-private',privatePost);
    item.insertAdjacentHTML('afterbegin', `
      <div class="vv-art" aria-hidden="true">
        <div class="vv-art-day"></div>
        <div class="vv-art-night">
          <i class="${west ? 'vv-pulse' : 'vv-vacant'}"></i>
          <svg class="vv-cord" fill="none" style="--vv-offset:${offset}s" viewBox="0 0 420 ${height}" preserveAspectRatio="none"><path pathLength="100" d="${path}"/></svg>
        </div>
      </div>`);
    item.classList.toggle('vv-self',post.author?.type === 'user');
    item.querySelector('.bx-act').insertAdjacentHTML('afterbegin', `<svg class="vv-icon vv-ecg" viewBox="0 0 160 20" aria-hidden="true"><path d="M0 10H48M106 10H160"/><path d="M42 10H49L54 7L59 13L65 10H70L75 1L81 19L86 6L89 10H97L101 8L105 10H113"/></svg>`);
    item.querySelector('.bx-act button svg').outerHTML = `<svg class="vv-icon vv-bubble" viewBox="0 0 32 32" aria-hidden="true"><path d="M29 14.65C29 21.3 23.1 26 16 26Q13.4 26 11.3 25.3L3.7 28.2L6 21.8Q2.7 18.8 2.7 14.65C2.7 8.3 8.4 3.6 16 3.6C23.4 3.6 29 8.3 29 14.65Z"/><path d="M9.3 13.6H22.5 M9.3 17.9H16.3"/></svg>`;
    item.querySelectorAll('.bx-more svg,.bx-cmore svg').forEach(svg => svg.outerHTML = `<svg class="vv-icon vv-dots" viewBox="0 0 32 32" aria-hidden="true"><g class="solid"><circle cx="16" cy="6.7" r="2.38"/><circle cx="16" cy="16" r="2.38"/><circle cx="16" cy="25.3" r="2.38"/></g></svg>`);
    const pin = item.querySelector('.bx-loc svg');
    if(pin) pin.outerHTML = `<svg class="vv-icon vv-pin" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 29.4Q5.9 19.4 5.9 12.9A10.1 10.1 0 1 1 26.1 12.9Q26.1 19.4 16 29.4Z"/><circle cx="16" cy="12.9" r="4.4"/><path d="M11 30H21"/></svg>`;
    const visibility = item.querySelector('.bx-visb');
    if(privatePost && visibility){
      visibility.insertAdjacentHTML('afterbegin', `<svg class="vv-icon vv-lock" viewBox="0 0 32 32" aria-hidden="true"><path d="M6 14H26V28H6Z M9 14V10a7 7 0 1 1 14 0V14M16 19V22.5"/><circle cx="16" cy="19" r="1.4" class="solid"/></svg>`);
      item.querySelector('.bx-aname').append(visibility);
    }
    item.querySelectorAll('.bx-cline').forEach(line => {
      const time = line.querySelector('i');
      const more = line.querySelector('.bx-cmore');
      const text = document.createElement('span');
      for(const node of [...line.childNodes]) if(node !== time && node !== more) text.append(node);
      line.prepend(text);
      if(more) line.append(more);
    });
    const image = item.querySelector(':scope > .bx-img');
    if(image){
      const frame = document.createElement('figure');
      frame.className = 'vv-figure';
      image.replaceWith(frame);
      frame.append(image);
      frame.insertAdjacentHTML('beforeend','<i></i><i></i><i></i><i></i>');
    }
  };
})();
