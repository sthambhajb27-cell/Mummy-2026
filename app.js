/* Runs the page. Nothing here needs editing: words and photos are in content.js */
function start(C) {
const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const text = s => esc(s);

// Remember which rooms she has seen, in case she closes the page by accident
let seen = [];
try { seen = JSON.parse(localStorage.getItem('amma26') || '[]'); } catch (e) {}
const save = () => { try { localStorage.setItem('amma26', JSON.stringify(seen)); } catch (e) {} };
const ORDER = ['album', 'breakfast', 'lamps', 'study'];

// ---- sound
const music = $('music'), knock = $('knocksound');
let muted = false, started = false, fading = 0;
function startSound() {
  if (started) return; started = true;
  music.volume = .8; music.play().catch(() => { started = false; });
  // iPhones only allow a sound later if it was first started by a tap
  knock.muted = true; knock.play().then(() => { knock.pause(); knock.currentTime = 0; knock.muted = muted; }).catch(() => {});
  $('mute').hidden = false;
}
$('mute').onclick = () => {
  muted = !muted; music.muted = knock.muted = muted;
  $('mute').setAttribute('aria-label', muted ? 'Turn the music on' : 'Turn the music off'); $('mute').setAttribute('aria-pressed', muted);
};
document.addEventListener('visibilitychange', () => { if (!started) return; document.hidden ? music.pause() : music.play().catch(() => {}); });

// ---- keeping every face in the picture, whatever the screen size
const ZOOM = 1.07;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
// A small framed photo: choose the crop that keeps the faces in the middle
function focus(im, keep) {
  const fit = () => {
    const W = im.clientWidth, H = im.clientHeight; if (!W || !H || !im.naturalWidth) return;
    const s = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
    const at = (box, size, mid) => size - box < 1 ? 50 : clamp((mid * size - box / 2) / (size - box), 0, 1) * 100;
    im.style.objectPosition = `${at(W, w, (keep[0] + keep[2]) / 2)}% ${at(H, h, (keep[1] + keep[3]) / 2)}%`;
  };
  im.complete ? fit() : im.onload = fit;
  new ResizeObserver(fit).observe(im);
}
// A film photo: fill the screen only as far as the faces, and the slow zoom, allow
function place(im, keep) {
  const W = innerWidth, H = innerHeight, iw = im.naturalWidth, ih = im.naturalHeight; if (!iw) return;
  const contain = Math.min(W / iw, H / ih), cover = Math.max(W / iw, H / ih), wide = W / H > iw / ih;
  const kw = (keep[2] - keep[0]) * iw, kh = (keep[3] - keep[1]) * ih;
  const s = wide ? contain : Math.max(contain, Math.min(cover, contain * 1.5, W * .96 / (kw * ZOOM)));
  const w = iw * s, h = ih * s;
  const x = w <= W ? (W - w) / 2 : clamp(W / 2 - (keep[0] + keep[2]) / 2 * w, W - w, 0);
  const y = h <= H ? (H - h) * .4 : clamp(H * .4 - (keep[1] + keep[3]) / 2 * h, H - h, 0);
  // zoom about a point that leaves the faces inside the screen at full zoom
  const about = (a, b, size) => clamp((a + b) / 2, (b * ZOOM - size) / (ZOOM - 1), a * ZOOM / (ZOOM - 1));
  const ox = about(x + keep[0] * w, x + keep[2] * w, W), oy = about(y + keep[1] * h, y + keep[3] * h, H);
  Object.assign(im.style, { width: w + 'px', height: h + 'px', left: x + 'px', top: y + 'px', transformOrigin: `${ox - x}px ${oy - y}px` });
}

// ---- moving between scenes
let now = 'hotel';
function go(id) {
  $(now).classList.remove('on'); $(id).classList.add('on'); now = id;
  document.body.classList.toggle('dark', id === 'breakfast');
}
drawHotel();
const camera = $('camera'), wash = document.createElement('div');
wash.id = 'wash'; $('hotel').append(wash);

let moving = false;
function windowPoint(r) {
  const p = $('facade').createSVGPoint(); p.x = r.x; p.y = r.y;
  const q = p.matrixTransform($('facade').getScreenCTM()); return [q.x, q.y];
}
async function flyInto(id) {
  if (moving) return; moving = true;
  camera.getAnimations().forEach(a => a.cancel());
  const [x, y] = windowPoint(ROOMS[id]), dx = innerWidth / 2 - x, dy = innerHeight / 2 - y;
  camera.style.transformOrigin = `${x}px ${y}px`;
  document.querySelector('.sign').classList.add('off');
  const t = still ? 10 : 1700;
  camera.animate([{ transform: 'none' }, { transform: `translate(${dx}px,${dy}px) scale(9)` }], { duration: t, easing: 'cubic-bezier(.6,0,.6,1)', fill: 'forwards' });
  wash.animate([{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }], { duration: t, fill: 'forwards' });
  await wait(t); visit++; const room = $(id); room.classList.remove('all'); room.querySelectorAll('.say').forEach(e => { e.style.opacity = 1; }); moreOn(id, true); enter[id](); go(id); moving = false;
}
async function backToHotel() {
  if (moving) return; moving = true;
  const id = now; visit++;
  if (!seen.includes(id)) { seen.push(id); save(); }
  go('hotel'); paint();
  const t = still ? 10 : 1500;
  camera.getAnimations().forEach(a => { const f = getComputedStyle(camera).transform; a.cancel(); camera.animate([{ transform: f }, { transform: 'none' }], { duration: t, easing: 'cubic-bezier(.3,0,.3,1)' }); });
  wash.getAnimations().forEach(a => a.cancel());
  wash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: t * .7 });
  await wait(t); moving = false;
}

// ---- the hotel front: more windows light up with every room she visits
function say(h, p) { $('greet').textContent = h; $('say').textContent = p; document.querySelector('.sign').classList.remove('off'); }
let inside = false;
function paint() {
  const done = seen.filter(r => ORDER.includes(r)).length, small = document.querySelectorAll('.win[data-i]');
  small.forEach((w, i) => w.classList.toggle('on', (i * 7) % small.length < small.length * done / 4 * .8));
  for (const id of [...ORDER, 'suite']) {
    const g = $('w-' + id), ready = inside && (id !== 'suite' || done === 4);
    g.classList.toggle('on', seen.includes(id)); g.classList.toggle('open', ready);
    if (ready) { g.setAttribute('tabindex', 0); g.setAttribute('role', 'button'); g.setAttribute('aria-label', id === 'suite' ? 'The Mumma suite' : C[id].title); }
  }
  if (!inside) return;
  if (done === 0) say('The hotel is yours', 'Touch any glowing window to go in.');
  else if (done < 4) say(['', 'One room is awake', 'Two rooms are awake', 'One room left'][done], 'Touch a window that still glows softly.');
  else say('One door left', 'The room at the very top has your name on it.');
}
document.querySelectorAll('.bigwin').forEach(g => {
  const open = () => { if (g.classList.contains('open')) flyInto(g.dataset.room); };
  g.addEventListener('click', open);
  g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
});

say(C.greeting, C.welcome);
$('reg').innerHTML = C.card.map(([a, b], i) => `<div><dt>${esc(a)}</dt><dd style="transition-delay:${.8 + i * .9}s">${text(b)}</dd></div>`).join('');
$('desk').style.setProperty('--kd', .8 + C.card.length * .9 + 's');
$('checkin').onclick = async () => {
  startSound();
  if (seen.length) return begin();          // coming back: skip the card
  go('desk'); await wait(100); $('desk').classList.add('write');
};
function begin() { inside = true; $('checkin').parentNode.classList.add('off'); go('hotel'); paint(); }
$('takekey').onclick = begin;

// ---- rooms
const croissant = `<defs><linearGradient id="bake" x2=".3" y2="1"><stop stop-color="#f3c169"/><stop offset=".55" stop-color="#d98a35"/><stop offset="1" stop-color="#9c5419"/></linearGradient><linearGradient id="jam" x2="0" y2="1"><stop stop-color="#e0474f"/><stop offset="1" stop-color="#8c1c3a"/></linearGradient></defs>
  <ellipse cx="135" cy="196" rx="112" ry="20" fill="#0002"/>
  <g stroke="#8a4816" stroke-width="2.4" stroke-linejoin="round" fill="url(#bake)"><path d="M30 190C10 168 22 138 50 130C62 148 60 172 48 192C42 198 34 196 30 190Z"/><path d="M240 190C260 168 248 138 220 130C208 148 210 172 222 192C228 198 236 196 240 190Z"/>
  <path d="M44 134C56 108 78 96 98 96C102 126 94 158 74 180C56 178 48 156 44 134Z"/><path d="M226 134C214 108 192 96 172 96C168 126 176 158 196 180C214 178 222 156 226 134Z"/><path d="M92 97C108 84 162 84 178 97C186 130 176 160 162 176C146 184 124 184 108 176C94 160 84 130 92 97Z"/></g>
  <g fill="none" stroke="#ffe2a0" stroke-width="3" stroke-linecap="round" opacity=".8"><path d="M106 108C120 100 148 100 162 107M62 124C68 114 78 108 86 107M208 124C202 114 194 109 186 108M34 156C36 149 40 144 45 141"/></g>
  <g fill="none" stroke="#a65d1e" stroke-width="2" stroke-linecap="round" opacity=".7"><path d="M108 132C124 126 148 126 164 132M112 152C126 147 146 147 159 152M66 146C70 140 78 136 84 136M205 146C201 140 193 136 187 136"/></g>
  <g><path d="M196 214h64l-7 42a8 8 0 0 1-8 7h-34a8 8 0 0 1-8-7z" fill="#fffaf0" stroke="#cdbba4" stroke-width="2"/><ellipse cx="228" cy="214" rx="32" ry="10" fill="url(#jam)" stroke="#cdbba4" stroke-width="2"/><path d="M212 211q8-4 16-2" stroke="#ffb0a8" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M236 212L268 176" stroke="#b98a37" stroke-width="5" stroke-linecap="round"/></g>
  <g><circle cx="70" cy="232" r="13" fill="#8c1c3a"/><circle cx="92" cy="240" r="11" fill="#b3324a"/><path d="M66 226q4-4 8-2M88 235q3-3 7-2" stroke="#f3a5a5" stroke-width="2.4" stroke-linecap="round" fill="none"/><path d="M72 219q8-14 22-12q-4 12-22 12z" fill="#4d8a5a"/></g>`;
const foot = more => `<div class="foot">${more ? '<button class="quiet more">Show all</button>' : ''}<button class="btn leave">Back to the hotel</button></div>`;
const leave = foot(true);
const head = r => `<h2>${esc(r.title)}</h2><p class="intro">${text(r.intro)}</p>`;
const moreOn = (id, on) => { const b = $(id).querySelector('.more'); if (b) b.hidden = !on; };
let visit = 0;   // goes up when she enters, skips or leaves, so older timers stop quietly
async function swapSay(el, s) {
  const v = visit; el.style.opacity = 0; await wait(450);
  if (v === visit) { el.innerHTML = text(s); el.style.opacity = 1; }
}

$('album').innerHTML = head(C.album) + '<div class="pile"></div><p class="say"></p><div class="sheet" tabindex="0"></div>' + leave;
$('breakfast').innerHTML = head(C.breakfast) + `<div class="service"><div class="platter"></div><svg class="food" viewBox="0 0 300 300" aria-hidden="true">${croissant}</svg><img alt="" src="${C.breakfast.photo}"><div class="steam"></div>
  <button class="cloche" aria-label="Lift the cover"><svg viewBox="0 0 400 330"><defs><linearGradient id="silver" x2="1" y2=".25"><stop stop-color="#8d8790"/><stop offset=".25" stop-color="#fbf8f2"/><stop offset=".42" stop-color="#b9b2b6"/><stop offset=".7" stop-color="#ece6e2"/><stop offset="1" stop-color="#77707a"/></linearGradient></defs>
  <circle cx="200" cy="34" r="17" fill="url(#silver)"/><rect x="193" y="48" width="14" height="16" fill="#a49ca2"/><path d="M22 296C22 150 96 60 200 60s178 90 178 236z" fill="url(#silver)"/><path d="M70 270C76 170 116 108 166 88" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none" opacity=".75"/><rect x="6" y="292" width="388" height="20" rx="10" fill="url(#silver)"/></svg></button></div><p class="say">Touch the cover to lift it.</p>` + leave;
$('lamps').innerHTML = `<div class="jaali"></div><div class="beam"></div>` + head(C.lamps) + `<ul class="things">${C.lamps.things.map(t => `<li>${text(t)}</li>`).join('')}</ul><p class="say"></p>` + leave;
$('study').innerHTML = head(C.study) + `<div class="letter" tabindex="0">${C.study.letter.map(p => `<p>${text(p)}</p>`).join('')}<p class="sig">${esc(C.signature)}</p></div>` + foot(false);
focus($('breakfast').querySelector('.service img'), C.breakfast.keep);
document.querySelectorAll('.leave').forEach(b => b.onclick = backToHotel);
document.querySelectorAll('.more').forEach(b => b.onclick = () => { visit++; b.hidden = true; showAll[b.closest('.room').id](); });

const enter = {
  album() {
    const pile = $('album').querySelector('.pile'), line = $('album').querySelector('.say'), P = C.album.prints;
    let i = 0;
    pile.innerHTML = P.map((p, k) => `<button class="print" style="z-index:${9 - k};transform:rotate(${[-2.5, 3, -4, 2][k % 4]}deg) translate(${k * 2}px,${k * 3}px)" aria-label="Next photograph"><img alt="" src="${p.photo}"></button>`).join('');
    pile.querySelectorAll('img').forEach((im, k) => focus(im, P[k].keep));
    line.innerHTML = text(P[0].caption);
    const intro = $('album').querySelector('.intro'); intro.textContent = C.album.intro;
    const v = visit;
    setTimeout(() => { if (i === 0 && v === visit) swapSay(intro, 'Touch the photograph to see the next one.'); }, 4500);
    pile.onclick = () => {
      if (i === P.length - 1) { swapSay(line, C.album.close); moreOn('album', false); return; }
      pile.children[i].classList.add('gone'); i++;
      swapSay(line, P[i].caption);
      if (i === P.length - 1) setTimeout(() => { if (v === visit) { swapSay(line, C.album.close); moreOn('album', false); } }, 5500);
    };
  },
  breakfast() {
    const s = $('breakfast').querySelector('.service'), line = $('breakfast').querySelector('.say');
    s.classList.remove('lifted', 'face'); line.textContent = 'Touch the cover to lift it.';
    s.querySelector('.cloche').onclick = async () => {
      const v = visit, gone = () => v !== visit;
      s.classList.add('lifted'); await wait(1300); if (gone()) return;
      swapSay(line, C.breakfast.order); await wait(5200); if (gone()) return;
      s.classList.add('face');
      for (const l of C.breakfast.lines) { swapSay(line, l); await wait(3800); if (gone()) return; }
      moreOn('breakfast', false);
    };
  },
  lamps() {
    const room = $('lamps'), beam = room.querySelector('.beam'), items = [...room.querySelectorAll('.things li')], line = room.querySelector('.say');
    items.forEach(l => l.classList.remove('seen')); line.textContent = '';
    let done = false; const v = visit;
    const move = (x, y) => {
      beam.style.transform = `translate(${x}px,${y}px)`;
      if (done) return;
      for (const l of items) {
        const b = l.getBoundingClientRect(), dx = Math.max(b.left - x, 0, x - b.right), dy = Math.max(b.top - y, 0, y - b.bottom);
        if (Math.hypot(dx, dy) < 26) l.classList.add('seen');
      }
      if (items.every(l => l.classList.contains('seen'))) finish();
    };
    const finish = async () => {
      if (done) return; done = true; moreOn('lamps', false); await wait(2200); if (v !== visit) return; room.classList.add('all');
      await wait(1600); if (v === visit) swapSay(line, C.lamps.close);
    };
    move(innerWidth / 2, innerHeight * .24);
    room.onpointermove = room.onpointerdown = e => move(e.clientX, e.clientY);
    // Nobody gets stuck in the dark: the lines light themselves if she waits
    items.forEach((l, i) => setTimeout(() => { if (!done && v === visit) { l.classList.add('seen'); if (items.every(q => q.classList.contains('seen'))) finish(); } }, 22000 + i * 2500));
  },
  study() {
    $('study').querySelector('.letter').scrollTop = 0;
  },
  suite() { $('suite').classList.remove('turn', 'opened'); preload(); }
};

// "Show all": everything in the room at once, no more touching needed
const showAll = {
  album() {
    const s = $('album').querySelector('.sheet'); $('album').querySelector('.intro').textContent = C.album.intro;
    s.innerHTML = C.album.prints.map(p => `<figure><img alt="" src="${p.photo}"><figcaption>${text(p.caption)}</figcaption></figure>`).join('') + `<p>${text(C.album.close)}</p>`;
    s.querySelectorAll('img').forEach((im, k) => focus(im, C.album.prints[k].keep));
    $('album').classList.add('all'); s.scrollTop = 0;
  },
  breakfast() {
    const r = $('breakfast'), line = r.querySelector('.say');
    r.classList.add('all'); r.querySelector('.service').classList.add('lifted', 'face');
    line.style.opacity = 1; line.innerHTML = [C.breakfast.order, ...C.breakfast.lines].map(l => `<span>${text(l)}</span>`).join('');
  },
  lamps() {
    const r = $('lamps'), line = r.querySelector('.say');
    r.querySelectorAll('.things li').forEach(l => l.classList.add('seen')); r.classList.add('all');
    line.style.opacity = 1; line.innerHTML = text(C.lamps.close);
  }
};

// ---- the suite and the film
let frames = [];
function preload() {
  $('frames').innerHTML = '';
  frames = C.film.map(f => {
    const d = document.createElement('div'); d.className = 'frame';
    const back = new Image(), im = new Image();
    back.className = 'back'; im.className = 'main'; back.alt = im.alt = ''; back.src = im.src = f.photo;
    im.onload = () => place(im, f.keep); im.place = im.onload;
    d.append(back, im);
    $('frames').append(d); return d;
  });
}
addEventListener('resize', () => frames.forEach(d => d.querySelector('.main').place()));
$('unlock').onclick = async () => {
  if ($('suite').classList.contains('turn')) return;
  $('suite').classList.add('turn'); await wait(1300);
  $('suite').classList.add('opened'); await wait(2300);
  playFilm();
};
const EACH = 5800, THEN = 6000;
let hop = false, skip = false, wake = null;   // a touch moves to the next photo, Skip goes to the end
const hold = ms => hop || skip ? Promise.resolve() : new Promise(r => { const t = setTimeout(r, ms); wake = () => { clearTimeout(t); r(); }; });
$('film').onclick = () => { hop = true; if (wake) wake(); };
$('skip').onclick = e => { e.stopPropagation(); skip = true; if (wake) wake(); };
async function showLine(s, ms) {
  if (hop || skip) return;
  $('line').innerHTML = s.split(' ').map((w, k) => `<span style="animation-delay:${k * .13}s">${esc(w)}</span>`).join(' ');
  await hold(ms);
  $('line').animate([{ opacity: 1 }, { opacity: 0 }], { duration: hop ? 150 : 400 }); await wait(hop ? 140 : 390); $('line').innerHTML = '';
}
async function playFilm() {
  frames.forEach(d => { d.classList.remove('on'); d.style.zIndex = 0; });
  $('line').innerHTML = ''; go('film');
skip = false; hop = false;
  await hold(600);
  for (let i = 0; i < frames.length && !skip; i++) {
    hop = false;
    $('bar').firstChild.animate([{ transform: `scaleX(${i / frames.length})` }, { transform: `scaleX(${(i + 1) / frames.length})` }], { duration: EACH + (C.film[i].then ? THEN : 0), fill: 'forwards' });
    const d = frames[i], m = d.querySelector('.main'); d.style.zIndex = i + 1;
    m.place();
    if (!still) { const steps = [{ transform: 'scale(1)' }, { transform: `scale(${ZOOM})` }]; m.animate(i % 2 ? steps.reverse() : steps, { duration: EACH + 2500 + (C.film[i].then ? THEN : 0), fill: 'both', easing: 'linear' }); }
    d.offsetWidth; d.classList.add('on');
    await hold(1100);
    await showLine(C.film[i].line, EACH - 1500);
    if (C.film[i].then) await showLine(C.film[i].then, THEN - 400);
  }
  finale();
}
async function finale() {
  if (!seen.includes('suite')) { seen.push('suite'); save(); }
  // every window lit, and her photographs in the big ones
  ['suite', ...ORDER].forEach(id => {
    const r = ROOMS[id], g = $('w-' + id).querySelector('.pic');
    g.innerHTML = `<image href="${C.windows[id].photo}" x="${r.x - r.w / 2}" y="${r.y - r.h / 2}" width="${r.w}" height="${r.h}" preserveAspectRatio="${id === 'suite' ? 'xMin' : 'xMid'}YMin slice"/>`;
    g.classList.remove('on');
  });
  camera.getAnimations().forEach(a => a.cancel()); wash.getAnimations().forEach(a => a.cancel());
  paint(); document.querySelectorAll('.bigwin').forEach(g => g.classList.remove('open'));
  document.querySelector('.sign').classList.add('off');
  const [x, y] = windowPoint(ROOMS.suite);
  camera.style.transformOrigin = `${x}px ${y}px`;
  go('hotel');
  camera.animate([{ transform: 'scale(4.6)' }, { transform: 'none' }], { duration: still ? 10 : 6500, easing: 'cubic-bezier(.4,0,.2,1)' });
  $('w-suite').querySelector('.pic').classList.add('on');
  const small = [...document.querySelectorAll('.win[data-i]')];
  await wait(1500);
  ORDER.forEach((id, i) => setTimeout(() => $('w-' + id).querySelector('.pic').classList.add('on'), 1500 + i * 700));
  small.forEach((w, i) => setTimeout(() => w.classList.add('on'), i * 170));
  await wait(5600);
  say(C.ending.wish, C.ending.lights);
  await wait(9000);
  $('end').classList.remove('a', 'b'); $('k1').textContent = C.ending.knock; $('k2').textContent = C.ending.door;
  go('end'); await wait(1200);
  knock.currentTime = 0; knock.play().catch(() => {}); await wait(1500);
  $('end').classList.add('a'); await wait(3200); $('end').classList.add('b');
}
$('again').onclick = () => { preload(); playFilm(); };
$('back').onclick = () => { document.querySelectorAll('.pic').forEach(p => p.classList.remove('on')); begin(); };
paint();
}

/* The published page keeps every word and photo locked. The key is the part of
   the link after the # sign, and it never leaves her phone. */
async function unlock() {
  let key = location.hash.slice(1);
  try { key ? localStorage.setItem('suitekey', key) : key = localStorage.getItem('suitekey') || ''; } catch (e) {}
  const bytes = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const k = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['decrypt']);
  const open = async name => {
    const r = await fetch('locked/' + name, { cache: 'no-cache' }); if (!r.ok) throw new Error(name);
    const b = await r.arrayBuffer();
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12));
  };
  const { content, photos } = JSON.parse(new TextDecoder().decode(await open('words')));
  const urls = {};
  await Promise.all(photos.map(async (p, i) => { urls[p] = URL.createObjectURL(new Blob([await open('photo' + i)], { type: 'image/jpeg' })); }));
  return JSON.parse(JSON.stringify(content), (n, v) => n === 'photo' ? urls[v] : v);
}
if (window.CONTENT) start(window.CONTENT);
else {
  const g = document.getElementById('greet'), p = document.getElementById('say'), foot = document.querySelector('.foot');
  drawHotel(); foot.hidden = true; g.textContent = 'One moment'; p.textContent = 'We are preparing your suite.';
  unlock().then(c => { foot.hidden = false; start(c); }, () => {
    g.textContent = 'This suite is locked';
    p.textContent = 'Please open it again from the full link you were sent.';
  });
}
