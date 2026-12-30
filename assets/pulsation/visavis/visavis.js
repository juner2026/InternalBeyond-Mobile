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
      <div class="vv-brand">CHAMBRE VII</div>
      <i class="vv-emblem"><svg viewBox="0 0 32 32" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.14">
        <path d="M16 1L31 16 16 31 1 16Z M6 11V6H11M21 6H26V11M26 21V26H21M11 26H6V21"/>
        <path fill="currentColor" d="M13.6 7.5H18.4V13.6H24.5V18.4H18.4V24.5H13.6V18.4H7.5V13.6H13.6Z"/>
      </svg></i>
    </div>`);
  hero.querySelector('.ph-title').insertAdjacentHTML('beforeend', '<span class="ph-cn vv-title">友人近况</span>');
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
    item.querySelector('.bx-act').insertAdjacentHTML('afterbegin', `
      <svg class="vv-ecg" viewBox="0 0 160 20" aria-hidden="true" fill="none" stroke="currentColor">
        <path d="M0 10H48M106 10H160"/><path d="M42 10H49L54 7L59 13L65 10H70L75 1L81 19L86 6L89 10H97L101 8L105 10H113"/>
      </svg>`);
    if(privatePost) item.querySelector('.bx-visb').insertAdjacentHTML('afterbegin', `
      <svg viewBox="0 0 32 32" width="1.1em" height="1.1em" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><path d="M6 14H26V28H6Z M9 14V10a7 7 0 1 1 14 0V14M16 19V22.5"/></svg>`);
  };
})();
