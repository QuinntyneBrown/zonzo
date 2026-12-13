// A 1-based slide URL is also the renderer's entry point. Arrow keys work offline.
const parts = document.body.dataset.parts.split('|');
const scenes = [...document.querySelectorAll('section')];
const deck = document.createElement('main');
deck.id = 'deck';
document.body.append(deck);
deck.append(...scenes);
const parameters = new URLSearchParams(location.search);
deck.classList.toggle('screen', parameters.has('render'));
const pad = n => String(n).padStart(2, '0');

scenes.forEach((scene, index) => {
  const part = Number(scene.dataset.part);
  const variant = scene.classList.contains('night') ? '-night' :
    scene.classList.contains('ember') ? '-ember' : '';
  const bar = parts.map((_, n) => '<span class="' + (n <= part ? 'done' : '') + '"></span>').join('');
  scene.insertAdjacentHTML('beforeend',
    '<header><img src="demo/brand/logo' + variant + '.svg" alt="Zonzo"><small>' +
    parts[part] + '</small><div class="track">' + bar +
    '</div><em>' + pad(index + 1) + ' / ' + pad(scenes.length) + '</em></header>' +
    '<footer><span>← &nbsp; Previous &nbsp; &nbsp; / &nbsp; &nbsp; Next &nbsp; →</span></footer>');
  scene.style.setProperty('--progress', (index + 1) * 100 / scenes.length + '%');
});

let current = 0;
function show() {
  const target = location.hash.slice(1) || parameters.get('slide') || '1';
  current = scenes.findIndex((scene, n) => target === scene.id || target === String(n + 1));
  if (current < 0) current = 0;
  scenes.forEach((s, i) => s.classList.toggle('active', i === current));
}
window.seekFrame = (n, time, cues) => {
  if (current !== n) {
    scenes[current].classList.remove('active');
    current = n;
    scenes[n].classList.add('active');
  }
  for (const element of scenes[n].querySelectorAll('[data-enter]')) {
    const start = cues[Number(element.dataset.enter)];
    const p = Math.min(1, Math.max(0, (time - start) / .48));
    const offset = ((1 - p) ** 3);
    element.style.opacity = Math.min(1, p * 1.8);
    element.style.translate = '0 ' + (offset * 40).toFixed(2) + 'px';
  }
};
function resize() {
  deck.style.transform = 'translate(-50%,-50%) scale(' + Math.min(innerWidth/1920, innerHeight/1080) + ')';
}
addEventListener('resize', resize);
addEventListener('hashchange', show);
addEventListener('keydown', event => {
  if (['ArrowRight','PageDown',' '].includes(event.key)) location.hash = Math.min(current + 2, scenes.length);
  if (['ArrowLeft','PageUp'].includes(event.key)) location.hash = Math.max(current, 1);
  if (event.key === 'Home') location.hash = 1;
  if (event.key === 'End') location.hash = scenes.length;
});
show();
resize();
