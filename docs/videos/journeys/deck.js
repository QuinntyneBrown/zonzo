const pages = [...document.querySelectorAll('section')];
const params = new URLSearchParams(location.search);
const render = params.has('render');
const video = document.querySelector('video');
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
const live = document.createElement('iframe');
live.src = '../motion/index.html';
live.title = 'WebGPU animation of the Zonzo mark and Toronto tickets';
live.tabIndex = -1;
document.body.classList.toggle('render', render);
function scale() {
  document.documentElement.style.setProperty('--scale', Math.min(innerWidth/1920,innerHeight/1080));
}
scale();
addEventListener('resize', scale);
let current;
let settle;
function show(index, tickets = 3) {
  const previous = current;
  current = Math.min(Math.max(0, index || 0), pages.length - 1);
  const animate = !render && !reduced.matches;
  const moving = animate && previous !== undefined && previous !== current;
  pages.forEach((page, i) => {
    page.classList.toggle('active', i === current);
    page.classList.toggle('outgoing', moving && i === previous);
  });
  document.body.classList.toggle('backward', moving && previous > current);
  if (animate && current === 0 && !live.isConnected) video.after(live);
  video.style.display = render || live.isConnected ? 'none' : 'block';
  clearTimeout(settle);
  settle = setTimeout(() => {
    pages[previous]?.classList.remove('outgoing');
    if (current || !animate) live.remove();
    if (!render && reduced.matches) video.style.display = 'block';
  },moving ? 600 : 0);
  document.querySelectorAll('.stop').forEach((card,i) => card.style.visibility = i < tickets ? 'visible' : 'hidden');
  const title = document.querySelector('.active h1, .active h2');
  if (title && title.closest('.cover,.flow')) {
    title.style.removeProperty("font-size");
    const max = current === 0 ? 887 : 1720;
    while ((title.scrollWidth > max || title.offsetHeight > (current === 0 ? 405 : 140))
             && parseFloat(getComputedStyle(title).fontSize) > 70)
      title.style.fontSize = (parseFloat(getComputedStyle(title).fontSize)-1) + 'px';
  }
  return [...document.querySelectorAll('.active h1,.active h2,.active h3,.active .kind,.active .capture')].map(el => {
    const {x,y,right,bottom} = el.getBoundingClientRect();
    if (x < 0 || y < 0 || right > innerWidth || bottom > innerHeight || el.scrollWidth > el.clientWidth + 1 ||
        el.matches('h3') && el.offsetHeight > 146)
      return el.textContent || el.src;
  }).filter(Boolean);
}
window.show = show;
function read() { show(Number(location.hash.slice(1) || params.get('slide') || 1) - 1) }
function step(n) { location.hash = Math.min(pages.length, Math.max(1,current+n+1)) }
window.deckReady = Promise.all([...document.images].map(img=>img.decode())).then(async () => {
  read();
  await Promise.all(['700 90px Inter','600 32px "JetBrains Mono"'].map(font=>document.fonts.load(font)));
  await document.fonts.ready;
  read();
  return true;
});
addEventListener('hashchange', read);
reduced.addEventListener('change',read);
addEventListener('keydown', ({key})=>{
  if (['ArrowRight','PageDown',' '].includes(key)) step(1);
  if (['ArrowLeft','PageUp'].includes(key)) step(-1);
  if (key === 'Home') step(-pages.length);
  if (key === 'End') step(pages.length);
});
let down;
addEventListener('pointerdown',e=>down=e.clientX);
addEventListener('pointerup',e=>{
  if (Math.abs(e.clientX-down)>50) step(Math.sign(down-e.clientX));
  else if (Math.abs(e.clientX-down)<8) step(e.clientX < innerWidth*.25 ? -1 : 1);
});
