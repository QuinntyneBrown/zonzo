// Classic scripts keep the catalog and all media usable from a file:// URL.
const byId = id => document.getElementById(id);
const films = window.episodes;
const movie = byId('movie');
const search = byId('search');
const dialog = document.querySelector('dialog');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 64rem)');
const runtime = Math.round(films.reduce((sum, film) => sum + film.duration, 0) / 60);
let current = -1;
let chapterButtons = [];
let stills = [];
let selectedStill = 0;

function clock(seconds) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}

function text(tag, value, style = '') {
  const element = document.createElement(tag);
  element.textContent = value;
  element.className = style;
  return element;
}

const entries = films.map(film => {
  const link = document.createElement('a');
  link.href = '#' + film.number;
  link.append(text('span', film.number, 'index'), text('span', film.title),
    text('span', clock(Math.round(film.duration)), 'time'));
  const row = document.createElement('li');
  row.append(link);
  byId('list').append(row);
  link.onclick = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (link.hash === location.hash) revealPlayer();
  };
  return link;
});

function filter() {
  const query = search.value.trim().toLowerCase();
  const words = query.split(/\s+/);
  let count = 0;
  entries.forEach((link, index) => {
    const film = films[index];
    const match = words.every(word => (film.number + ' ' + film.title).toLowerCase().includes(word));
    link.parentElement.hidden = !match;
    if (match) count++;
  });
  byId('empty').hidden = !!count;
  byId('total').textContent = query ? count + ' of ' + films.length : films.length + ' films · ' + runtime + ' min';
  byId('list').scrollTop = 0;
}
search.oninput = filter;
search.onkeydown = event => {
  if (event.key === 'Enter') entries.find(link => !link.parentElement.hidden)?.click();
};
byId('reset').onclick = () => {
  search.value = '';
  filter();
  search.focus();
};
byId('browse').onclick = () => {
  search.focus({preventScroll:true});
  document.querySelector('aside').scrollIntoView({behavior: reduced.matches ? 'instant' : 'smooth'});
};

function play() {
  movie.play().catch(error => {
    // A fast switch to another film can interrupt a pending play request.
    if (error.name !== 'AbortError') byId('play').hidden = !!movie.error;
  });
}
byId('play').onclick = play;
movie.onplay = () => {
  movie.controls = true;
  if (document.activeElement === byId('play')) movie.focus({preventScroll:true});
  byId('play').hidden = true;
};
movie.onerror = () => {
  byId('error').hidden = false;
  byId('play').hidden = true;
};

function updateChapter() {
  const active = films[current].chapters.findLastIndex(chapter => chapter.time <= movie.currentTime);
  chapterButtons.forEach((button, i) => {
    if (i === active) button.setAttribute('aria-current', 'time');
    else button.removeAttribute('aria-current');
  });
}
movie.ontimeupdate = updateChapter;

function viewStill(index) {
  selectedStill = (index + stills.length) % stills.length;
  const {label, src} = stills[selectedStill];
  byId('shotTitle').textContent = label;
  byId('shot').alt = films[current].title + ' · ' + label;
  byId('shot').src = byId('original').href = src;
  byId('position').textContent = (selectedStill + 1) + ' / ' + stills.length;
  if (!dialog.open) {
    movie.pause();
    dialog.showModal();
  }
}
byId('close').onclick = () => dialog.close();
byId('before').onclick = () => viewStill(selectedStill - 1);
byId('after').onclick = () => viewStill(selectedStill + 1);
dialog.onkeydown = event => {
  if (event.key === 'ArrowLeft') viewStill(selectedStill - 1);
  if (event.key === 'ArrowRight') viewStill(selectedStill + 1);
};

function revealPlayer() {
  if (narrow.matches || byId('screen').getBoundingClientRect().top < 0) {
    window.scrollTo({top:0, behavior:reduced.matches ? 'instant' : 'smooth'});
  }
  if (narrow.matches) (movie.controls ? movie : byId('play')).focus({preventScroll:true});
}

function showFilm() {
  const hash = location.hash.slice(1);
  const index = Math.max(0, films.findIndex(film => [film.number, film.folder].includes(hash)));
  if (current === index) return revealPlayer();
  if (dialog.open) dialog.close();
  const previous = current;
  current = index;
  const {number, title, folder, chapters} = films[index];
  const resume = !movie.paused && !movie.ended;
  const rate = movie.playbackRate;
  movie.pause();
  movie.controls = resume;
  byId('play').hidden = resume;
  byId('error').hidden = true;
  movie.poster = folder + '/poster.jpg';
  movie.src = byId('download').href = folder + '/' + folder + '.mp4';
  movie.playbackRate = rate;
  byId('slides').href = folder + '/slides.html';
  byId('script').href = folder + '/script.md';
  byId('title').textContent = title;
  byId('number').textContent = 'Journey ' + number;
  byId('runtime').textContent = '· ' + clock(Math.round(films[index].duration));
  document.title = title + ' · Zonzo';
  byId('previous').disabled = !index;
  byId('next').disabled = index === films.length - 1;
  entries[previous]?.removeAttribute('aria-current');
  entries[index].setAttribute('aria-current', 'page');
  if (!narrow.matches && !entries[index].parentElement.hidden) {
    const list = byId('list');
    const box = entries[index].getBoundingClientRect();
    const frame = list.getBoundingClientRect();
    if (box.top < frame.top || box.bottom > frame.bottom) {
      list.scrollTop += box.top - frame.top - (frame.height - box.height) / 2;
    }
  }

  const chapterList = byId('chapters');
  chapterList.replaceChildren();
  chapterButtons = chapters.map(({name, time}) => {
    const button = document.createElement('button');
    button.append(text('span', clock(time), 'time'), text('span', name));
    button.onclick = () => {
      movie.currentTime = time;
      updateChapter();
      play();
      if (byId('screen').getBoundingClientRect().top < 0) revealPlayer();
    };
    const item = document.createElement('li');
    item.append(button);
    chapterList.append(item);
    return button;
  });
  updateChapter();
  stills = [
    {label: 'Starting screen', src: 'ui/' + number + '-a.png'},
    {label: 'Detailed design', src: 'sources/' + number + '-design.png'},
    {label: 'Source code', src: 'sources/' + number + '-code.png'},
    {label: 'Result', src: 'ui/' + number + '-b.png'},
  ];
  byId('stills').replaceChildren(...stills.map(({label, src}, i) => {
    const button = text('button', label);
    const preview = new Image();
    preview.alt = '';
    preview.loading = 'lazy';
    preview.src = src;
    button.prepend(preview);
    button.onclick = () => viewStill(i);
    return button;
  }));
  if (previous !== -1) {
    revealPlayer();
    if (!reduced.matches) {
      byId('screen').animate([
        {opacity:.35, transform:'translateX(' + (index > previous ? 12 : -12) + 'px)'},
        {opacity:1, transform:'translateX(0)'}
      ], {duration:280, easing:'ease-out'});
    }
  }
  if (resume) play();
}

byId('previous').onclick = () => { location.hash = films[current - 1].number; };
byId('next').onclick = () => { location.hash = films[current + 1].number; };
window.addEventListener('hashchange', showFilm);
filter();
showFilm();
