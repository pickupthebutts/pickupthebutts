'use strict';
// Темп: 4 окурка на старте, дальше по одному каждые 4–9 секунд, пока в комнате не наберётся 20.
const START = 4, MAX = 20, MIN_WAIT = 4000, MAX_WAIT = 9000;
// Убранная дочиста комната пустует не дольше 1–8 секунд, даже если открыта другая.
const MIN_EMPTY = 1000, MAX_EMPTY = 7850; // запас на шаг проверки
// Новая комната при первом открытии получает 3–6 окурков (самая первая в сессии — START).
const FIRST_MIN = 3, FIRST_MAX = 6;
// Пока комната закрыта, в ней незаметно появляется 1–2 окурка с паузами 3–12 секунд.
const AWAY_MIN = 1, AWAY_MAX = 2, AWAY_GAP_MIN = 3000, AWAY_GAP_MAX = 12000;
// Кристаллы: пять штук нужно собрать за GRAB_TIME, тогда на BOOST_TIME окурки появляются в BOOST раз чаще.
// Они появляются на случайном счёте в окнах CRYSTAL_RANGES, то есть после наград на 50, 100 и 150; пока идёт сбор и ускорение, комнаты не листаются.
const CRYSTALS = 5, GRAB_TIME = 3000, BOOST = 10, BOOST_TIME = 5000, CRYSTAL_RANGES = [[55, 65], [105, 115], [155, 165]];
const HOLD = 420; // сколько сплющенный окурок лежит, прежде чем растаять
const GAPS = [40, 28, 18, 12]; // просвет между окурками в пикселях экрана: теснее, только когда просторного места нет
const W = 1672, H = 941;

// blocks — мебель, куда окурки не попадают: [x0, y0, x1, y1] в системе bw × bh.
const ROOMS = {
  living: { name: { ru: 'Гостиная', en: 'Living room' }, bw: 1429, bh: 804, blocks: [[130,0,1155,226],[0,255,215,680],[1155,0,1429,302],[1285,355,1429,804],[945,595,1325,804]] },
  kitchen: { name: { ru: 'Кухня', en: 'Kitchen' }, bw: 1429, bh: 804, blocks: [[0,0,1429,270],[1246,200,1429,742],[0,384,222,500],[0,478,330,804],[320,620,484,804]] },
  bath: { name: { ru: 'Ванная', en: 'Bathroom' }, bw: 1374, bh: 773, ox: 55, oy: 31, blocks: [[0,0,232,755],[1022,0,1429,250],[1338,400,1429,505],[1085,518,1429,804],[266,648,577,804],[590,682,765,804]] },
  bedroom: { name: { ru: 'Спальня', en: 'Bedroom' }, bw: 1429, bh: 804, blocks: [[0,0,372,256],[360,0,1155,368],[1033,622,1429,804],[0,505,250,804],[262,655,400,784]] },
  asphalt: { name: { ru: 'Асфальт', en: 'Asphalt' }, bw: W, bh: H, blocks: [] },
};
// [файл, ширина, высота, описание]
const TYPES = [
  ['a1',470,84,{ ru: 'свежий, классический фильтр', en: 'fresh, cork filter' }],
  ['a2',431,124,{ ru: 'согнутый, классический фильтр', en: 'bent, cork filter' }],
  ['a3',257,102,{ ru: 'докуренный до фильтра', en: 'smoked down to the filter' }],
  ['a4',467,85,{ ru: 'свежий, белый', en: 'fresh, white' }],
  ['a6',466,169,{ ru: 'раздавленный, с просыпанным табаком', en: 'crushed, spilling tobacco' }],
  ['a8',429,124,{ ru: 'старый и грязный', en: 'old and dirty' }],
  ['a9',432,124,{ ru: 'пожелтевший, белый фильтр', en: 'yellowed, white filter' }],
  ['b1',442,58,{ ru: 'тонкий, белый фильтр', en: 'slim, white filter' }],
  ['b3',441,133,{ ru: 'тонкий, согнутый', en: 'slim, bent' }],
  ['b4',437,68,{ ru: 'тонкий, пыльный', en: 'slim, dusty' }],
  ['b6',445,101,{ ru: 'самокрутка', en: 'roll-up' }],
  ['b7',336,101,{ ru: 'короткая самокрутка', en: 'short roll-up' }],
  ['b8',415,135,{ ru: 'скрученная самокрутка', en: 'twisted roll-up' }],
  ['b9',429,98,{ ru: 'старая самокрутка', en: 'old roll-up' }],
  ['c1',457,83,{ ru: 'классический фильтр с помадой', en: 'cork filter with lipstick' }],
  ['c2',423,54,{ ru: 'тонкий, с помадой', en: 'slim, with lipstick' }],
  ['c3',427,73,{ ru: 'тонкий, смятый, с помадой', en: 'slim, crumpled, with lipstick' }],
  ['c4',460,107,{ ru: 'белый фильтр с помадой', en: 'white filter with lipstick' }],
  ['c5',442,103,{ ru: 'сплющенный, пыльный', en: 'flattened, dusty' }],
  ['c6',445,92,{ ru: 'тонкий, сплющенный', en: 'slim, flattened' }],
  ['c7',461,116,{ ru: 'покрытый пылью', en: 'covered in dust' }],
  ['c8',456,100,{ ru: 'сплющенная самокрутка', en: 'flattened roll-up' }],
  ['c9',172,99,{ ru: 'смятый фильтр', en: 'squashed filter' }],
];

// Сплющенная картинка поверх обычной: [left, top, width, height] в процентах от обычной.
const FLAT = {
  a1: [-1.3, -11.9, 104.7, 131.0],
  a2: [0.0, -7.3, 102.1, 114.5],
  a3: [-11.3, -13.7, 128.8, 117.6],
  a4: [-1.9, -9.4, 105.1, 128.2],
  a6: [-0.6, -1.2, 99.8, 101.8],
  a8: [-0.5, -0.8, 104.4, 104.0],
  a9: [-1.6, -8.9, 106.5, 104.0],
  b1: [-2.3, -13.8, 105.7, 150.0],
  b3: [-3.4, -2.3, 107.3, 100.0],
  b4: [-3.2, -27.9, 108.0, 144.1],
  b6: [-2.5, -6.9, 105.6, 106.9],
  b7: [-10.4, -3.0, 128.9, 118.8],
  b8: [-3.9, 0.0, 110.1, 100.7],
  b9: [-2.3, -6.1, 108.9, 124.5],
  c1: [-0.7, -15.7, 101.8, 144.6],
  c2: [-3.5, -33.3, 107.1, 181.5],
  c3: [-4.4, -19.2, 105.6, 157.5],
  c4: [0.0, -1.9, 102.2, 133.6],
  c5: [-1.1, -5.8, 104.8, 131.1],
  c6: [-1.3, -17.4, 102.2, 143.5],
  c7: [-0.2, 1.7, 102.6, 114.7],
  c8: [-1.8, 0.0, 104.4, 131.0],
  c9: [-14.5, 4.0, 133.1, 122.2],
};

const $ = id => document.getElementById(id);
const view = $('view'), stage = $('stage'), nav = $('rooms');
const rnd = (a, b) => a + Math.random() * (b - a);
const CRYSTAL_AT = CRYSTAL_RANGES.map(([a, b]) => Math.floor(rnd(a, b + 1))); // счёт появления каждой партии кристаллов
let current, count = 0, scale = 1, turned = false, vw = 0, vh = 0, topY = 0, ox = 0, oy = 0, bag = [], due = 0;
let quest, boost; // сбор кристаллов и ускорение окурков

for (const [id, r] of Object.entries(ROOMS)) {
  r.blocks = r.blocks.map(([a, b, c, d]) => [(a - (r.ox || 0)) / r.bw * W, (b - (r.oy || 0)) / r.bh * H, (c - (r.ox || 0)) / r.bw * W, (d - (r.oy || 0)) / r.bh * H]);
  r.butts = [];
  r.el = document.createElement('div');
  r.el.className = 'room';
  r.el.innerHTML = `<img class="bg" src="../assets/${id}.webp" alt="" draggable="false">`;
  stage.append(r.el);
  r.btn = document.createElement('button');
  r.btn.type = 'button';
  r.btn.innerHTML = `<img src="../assets/${id}-t.webp" alt=""><span></span>`;
  r.btn.onclick = () => choose(id);
  nav.append(r.btn);
}

// На вертикальном экране вид сверху поворачивается на 90°, чтобы мебель осталась в кадре.
const toScreen = (x, y) => turned ? [ox - y * scale, oy + x * scale] : [ox + x * scale, oy + y * scale];
const buttLength = () => Math.max(68, Math.min(104, Math.hypot(vw, vh) * .062)) / scale;

function layout() {
  vw = view.clientWidth; vh = view.clientHeight; topY = view.getBoundingClientRect().top; turned = vh > vw;
  scale = turned ? Math.max(vw / H, vh / W) : Math.max(vw / W, vh / H);
  if (turned) { ox = (vw + H * scale) / 2; oy = (vh - W * scale) / 2; }
  else { ox = (vw - W * scale) / 2; oy = (vh - H * scale) / 2; }
  stage.style.transform = `translate(${ox}px,${oy}px) ${turned ? 'rotate(90deg) ' : ''}scale(${scale})`;
}

const spine = (x, y, a, len) => [-.5, -.25, 0, .25, .5].map(t => [x + Math.cos(a) * len * t, y + Math.sin(a) * len * t]);

function fits(room, x, y, a, len, self, gap = GAPS.at(-1)) {
  const pad = 20 / scale, ui = [$('count'), $('full'), nav].map(e => e.getBoundingClientRect());
  const pts = spine(x, y, a, len);
  for (const [px, py] of pts) {
    const [sx, sy] = toScreen(px, py);
    if (sx < 20 || sy < 20 || sx > vw - 20 || sy > vh - 20) return false;
    if (ui.some(r => sx > r.left - 22 && sx < r.right + 22 && sy > r.top - topY - 22 && sy < r.bottom - topY + 22)) return false;
    if (room.blocks.some(b => px > b[0] - pad && px < b[2] + pad && py > b[1] - pad && py < b[3] + pad)) return false;
  }
  return room.butts.every(o => o === self || spine(o.x, o.y, o.a, o.len).every(p => pts.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > gap / scale)));
}

function findSpot(room, len, self) {
  for (const gap of GAPS) for (let i = 0; i < 400; i++) {
    const x = rnd(0, W), y = rnd(0, H), a = rnd(0, Math.PI * 2);
    if (fits(room, x, y, a, len, self, gap)) return { x, y, a };
  }
}

// Набор перемешивается целиком: виды не повторяются, пока не выпадут все.
function nextType() {
  if (!bag.length) {
    bag = TYPES.slice();
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [bag[i], bag[j]] = [bag[j], bag[i]]; }
  }
  let i = bag.map(t => !!pics[t[0]]).lastIndexOf(true);
  if (i < 0) { // в остатке набора только незагруженные виды — берём любой из готовых
    bag = TYPES.filter(t => pics[t[0]]).sort(() => Math.random() - .5);
    i = bag.length - 1;
  }
  return i < 0 ? undefined : bag.splice(i, 1)[0];
}

// Картинки один раз загружаются в память: иначе при обрыве связи новые окурки выходят невидимыми.
const pics = {};
async function load(id, wait = 2000) {
  try {
    pics[id] = await Promise.all(['', '-flat'].map(async s => {
      const res = await fetch(`../assets/${id}${s}.webp`);
      if (!res.ok) throw new Error(res.status);
      return URL.createObjectURL(await res.blob());
    }));
    start(ROOMS[current]);
  } catch { setTimeout(load, wait, id, Math.min(wait * 2, 30000)); }
}

function place(b) {
  b.el.style.left = b.x + 'px'; b.el.style.top = b.y + 'px';
  b.btn.style.setProperty('--a', b.a + 'rad');
  b.btn.style.padding = 12 / scale + 'px';
  b.btn.style.width = b.len + 24 / scale + 'px';
  b.btn.style.height = b.len * b.type[2] / b.type[1] + 24 / scale + 'px';
}

// Поля нажатия у соседей перекрываются: убираем тот окурок, который ближе к пальцу.
function closest(room, e) {
  const top = view.getBoundingClientRect().top;
  const far = o => Math.min(...spine(o.x, o.y, o.a, o.len).map(p => { const [x, y] = toScreen(...p); return Math.hypot(x - e.clientX, y + top - e.clientY); }));
  return room.butts.map(o => [far(o), o]).sort((a, b) => a[0] - b[0])[0]?.[1];
}

// Кристаллы появляются на счёте из окон 55–65, 105–115 и 155–165, то есть после наград на 50, 100 и 150; сколько появлений уже было, хранится в памяти браузера.
let cdone = 0;
try { cdone = +localStorage.getItem('crystals-done') || 0; } catch {}
const saveCrystals = () => { try { localStorage.setItem('crystals-done', cdone); } catch {} };
// Запасной векторный кристалл: показывается, пока в assets нет crystal.png.
const CRYSTAL_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,4 78,34 62,96 38,96 22,34" fill="#7b6cff" stroke="#2e2923" stroke-width="3" stroke-linejoin="round"/><polygon points="22,34 50,4 50,60 38,96" fill="#5b4ee0"/><polygon points="50,4 78,34 50,60" fill="#c9c2ff"/><polygon points="50,60 78,34 62,96" fill="#8f83ff"/></svg>';
const cStyle = document.createElement('style');
cStyle.textContent = `
.crystal{position:absolute;transform:translate(-50%,-50%);padding:0;border:0;background:none;cursor:pointer;touch-action:manipulation;z-index:6;animation:cr-float 3s ease-in-out infinite;animation-delay:var(--d,0s)}
.crystal img,.crystal svg{display:block;width:100%;height:100%;pointer-events:none}
.crystal::after{content:'';position:absolute;left:28%;top:14%;width:34%;height:34%;border-radius:50%;background:radial-gradient(circle,#fff 0,rgba(255,255,255,.85) 20%,rgba(255,255,255,0) 65%);transform:scale(0);opacity:0;pointer-events:none;animation:cr-glint 2.2s ease-in-out infinite;animation-delay:var(--d,0s)}
.crystal.taken{pointer-events:none;animation:cr-take .35s ease-out forwards}
@keyframes cr-float{0%,100%{transform:translate(-50%,-50%) rotate(-4deg);filter:drop-shadow(0 0 4px rgba(150,130,255,.7))}50%{transform:translate(-50%,-54%) rotate(4deg);filter:drop-shadow(0 0 12px rgba(190,170,255,1))}}
@keyframes cr-glint{0%,55%,100%{transform:scale(0) rotate(0);opacity:0}72%{transform:scale(1.5) rotate(45deg);opacity:1}}
@keyframes cr-take{to{transform:translate(-50%,-50%) scale(1.8);opacity:0}}
#rooms.locked{opacity:.35;pointer-events:none}
#crystal-timer{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:60;padding:6px 16px;border-radius:999px;background:#2e2923;color:#f6f0e3;font:600 18px/1.2 Onest,system-ui,sans-serif;pointer-events:none}
#crystal-timer[hidden]{display:none}`;
document.head.append(cStyle);
const cTimer = document.createElement('div');
cTimer.id = 'crystal-timer'; cTimer.hidden = true;
document.body.append(cTimer);
const showTimer = s => { cTimer.hidden = false; cTimer.textContent = s; };
const locked = () => !!(quest && quest.started || boost); // пока идёт сбор и ускорение, из комнаты не уйти
const syncLock = () => nav.classList.toggle('locked', locked());

// Каждый следующий кристалл ставится в то из 150 случайных мест, которое дальше всего от уже стоящих.
function crystalSpots(room, len) {
  const list = [];
  for (let i = 0; i < CRYSTALS; i++) {
    let best, bestD = -1;
    for (let k = 0; k < 150; k++) {
      const x = rnd(0, W), y = rnd(0, H);
      if (!fits(room, x, y, 0, len, null, 12)) continue;
      const d = Math.min(Infinity, ...list.map(c => Math.hypot(c.x - x, c.y - y)));
      if (d > bestD) { best = { x, y }; bestD = d; }
    }
    if (best) list.push(best);
  }
  return list;
}
function spawnCrystals(room) {
  const len = buttLength() * .6, list = [];
  for (const spot of crystalSpots(room, len)) {
    const el = document.createElement('button'), img = new Image(), c = { ...spot, el };
    el.type = 'button'; el.className = 'crystal';
    el.setAttribute('aria-label', I18N.lang === 'ru' ? 'Кристалл' : 'Crystal');
    el.style.cssText = `left:${spot.x}px;top:${spot.y}px;width:${len}px;height:${len}px;--d:${rnd(0, 2.4).toFixed(2)}s`;
    img.alt = ''; img.draggable = false;
    img.onerror = () => { el.innerHTML = CRYSTAL_SVG; };
    img.src = '../assets/crystal.png';
    el.append(img);
    el.onpointerdown = e => { if (e.button === 0) { if (isFull() && !drag) tapped = () => grab(c); else grab(c); } };
    el.onclick = e => { if (!e.detail) grab(c); };
    room.el.append(el); list.push(c);
  }
  if (list.length) quest = { room, list, left: list.length, started: 0 };
}
function grab(c) {
  if (!quest || c.taken) return;
  c.taken = true;
  c.el.classList.add('taken');
  setTimeout(() => c.el.remove(), 400);
  if (!quest.started) { quest.started = Date.now(); syncLock(); }
  if (--quest.left > 0) return;
  quest = null;
  boost = { until: Date.now() + BOOST_TIME };
  plan();
  syncLock();
}
function failQuest() {
  if (!quest) return;
  for (const c of quest.list) if (!c.taken) { c.taken = true; c.el.classList.add('taken'); setTimeout(() => c.el.remove(), 400); }
  quest = null;
  cTimer.hidden = true;
  syncLock();
}
function checkCrystals() { // если сразу пропущено несколько порогов, кристаллы появятся один раз
  if (quest || boost) return;
  const k = CRYSTAL_AT.filter(t => count >= t).length;
  if (k <= cdone) return;
  cdone = k;
  saveCrystals();
  spawnCrystals(ROOMS[current]);
}
function tickCrystals(now) {
  if (quest && quest.started) {
    const left = quest.started + GRAB_TIME - now;
    if (left <= 0) failQuest(); else showTimer('✦ ' + (left / 1000).toFixed(1));
  } else if (boost) {
    const left = boost.until - now;
    if (left > 0) showTimer('×' + BOOST + ' · ' + (left / 1000).toFixed(1));
    else { boost = null; cTimer.hidden = true; plan(); syncLock(); }
  }
}

function add(room) {
  if (room.butts.length >= MAX) return;
  const type = nextType();
  if (!type) return;
  const len = buttLength() * type[1] / 450 * rnd(.93, 1.07);
  const spot = findSpot(room, len);
  if (!spot) { bag.push(type); return; } // пол заполнен — ждём, пока освободится место
  const el = document.createElement('div'), btn = document.createElement('button');
  el.className = 'butt'; btn.type = 'button';
  const [l, t, w, h] = FLAT[type[0]];
  btn.innerHTML = `<span class="pic"><img src="${pics[type[0]][0]}" alt="" draggable="false"><img class="flat" src="${pics[type[0]][1]}" alt="" draggable="false" style="left:${l}%;top:${t}%;width:${w}%;height:${h}%"></span>`;
  btn.style.setProperty('--f', Math.random() < .5 ? -1 : 1);
  const b = { type, len, el, btn, ...spot };
  const squash = () => {
    if (!room.butts.includes(b)) return;
    room.butts.splice(room.butts.indexOf(b), 1);
    btn.disabled = true;
    el.classList.add('squashed');
    rustle();
    setCount(count + 1);
    congratulate();
    checkCrystals();
    document.dispatchEvent(new CustomEvent('butt', { detail: Object.keys(ROOMS).find(id => ROOMS[id] === room) }));
    setTimeout(() => el.classList.add('gone'), HOLD);
    setTimeout(() => el.remove(), HOLD + 1100);
  };
  // На весь экран ждём отпускания пальца: нажатие может оказаться началом листания.
  btn.onpointerdown = e => { if (e.button === 0) { const hit = closest(room, e) || b; if (isFull() && !drag) tapped = hit.squash; else hit.squash(); } };
  b.squash = squash;
  btn.onclick = e => { if (!e.detail) squash(); }; // клавиатура и программы чтения с экрана
  el.append(btn); room.el.append(el); room.butts.push(b); label(b); place(b);
}

function setCount(n) {
  count = n;
  $('n').textContent = n;
  const rank = rankOf(n);
  $('rank').hidden = !rank;
  if (!rank) return;
  const [icon, name] = $('rank').children, src = `../assets/rank-${rank[1]}.webp`;
  if (icon.getAttribute('src') !== src) icon.src = src;
  name.textContent = rank[2][I18N.lang];
}

// Награда и рэнк показываются на несколько секунд и не мешают нажимать.
let prizeTimer;
const prizeImage = new Image(), rankImage = new Image();
prizeImage.alt = rankImage.alt = '';
function preparePrize() { // картинки следующей награды и рэнка загружаются заранее
  const next = AWARDS.find(a => a[0] > count), nextRank = RANKS.find(r => r[0] > count);
  if (nextRank) rankImage.src = `../assets/rank-${nextRank[1]}.webp`;
  if (next) prizeImage.src = `../assets/award-${next[1]}.webp`;
}
function congratulate() {
  const award = AWARDS.find(a => a[0] === count), rank = RANKS.find(r => r[0] === count);
  if (!award && !rank) return;
  const text = document.createElement('div'), line = (tag, s) => { const e = document.createElement(tag); e.textContent = s; text.append(e); };
  if (award) { line('span', I18N.t('award') + ' ' + count); line('b', award[2][I18N.lang]); }
  if (rank) {
    line(award ? 'span' : 'b', I18N.t('newRank') + ' ' + rank[2][I18N.lang]);
    rankImage.src = `../assets/rank-${rank[1]}.webp`;
    if (award) { text.lastChild.className = 'with'; text.lastChild.prepend(rankImage); }
  }
  if (!window.signedIn && count === AWARDS[0][0]) line('span', I18N.t('keep'));
  const box = $('prize');
  if (award) prizeImage.src = `../assets/award-${award[1]}.webp`;
  box.replaceChildren(award ? prizeImage : rankImage, text);
  box.classList.add('on');
  clearTimeout(prizeTimer);
  prizeTimer = setTimeout(() => { box.classList.remove('on'); setTimeout(preparePrize, 1000); }, 6000);
}

const label = b => b.btn.setAttribute('aria-label', I18N.t('butt') + ': ' + b.type[3][I18N.lang]);

function translate() {
  setCount(count);
  for (const r of Object.values(ROOMS)) {
    r.btn.querySelector('span').textContent = r.name[I18N.lang];
    r.butts.forEach(label);
  }
}

// Мягкое шуршание бумаги: шум с неровной огибающей и редкими хрусткими зёрнами.
let audio;
function paper(ctx) {
  const sr = ctx.sampleRate, n = Math.round(sr * .46), buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0);
  const swells = [[.03, .022, 1], [rnd(.1, .14), .035, rnd(.45, .7)], [rnd(.2, .27), .05, rnd(.2, .35)]];
  let flutter = .5, aim = .5;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    if (i % 160 === 0) aim = rnd(.25, 1);
    flutter += (aim - flutter) * .012;
    const env = swells.reduce((s, [c, w, a]) => s + a * Math.exp(-(((t - c) / w) ** 2)), 0);
    d[i] = (Math.random() * 2 - 1) * env * flutter * .55;
  }
  for (let k = 0; k < 16; k++) {
    const at = Math.round(sr * (.015 + .3 * Math.random() ** 1.7)), len = Math.round(sr * rnd(.002, .006)), a = rnd(.1, .35);
    for (let i = 0; i < len && at + i < n; i++) d[at + i] += (Math.random() * 2 - 1) * a * Math.sin(Math.PI * i / len);
  }
  return buf;
}
function playPaper(ctx) {
  const src = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), body = ctx.createBiquadFilter(), out = ctx.createGain();
  src.buffer = paper(ctx); src.playbackRate.value = rnd(.88, 1.08);
  hp.type = 'highpass'; hp.frequency.value = 280; hp.Q.value = .5;
  lp.type = 'lowpass'; lp.frequency.value = rnd(3000, 3900); lp.Q.value = .4;
  body.type = 'peaking'; body.frequency.value = 650; body.Q.value = .6; body.gain.value = 5; // тёплая середина вместо шипения
  out.gain.value = .45;
  src.connect(hp).connect(lp).connect(body).connect(out).connect(ctx.destination);
  src.start();
}
function rustle() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audio ||= new AC();
  if (audio.state === 'running') return playPaper(audio);
  const asked = performance.now();
  audio.resume().then(() => { if (performance.now() - asked < 600) playPaper(audio); }).catch(() => {});
}
// На телефоне браузер разрешает звук только после отпускания пальца.
for (const type of ['pointerup', 'touchend', 'click']) addEventListener(type, () => { if (audio && audio.state !== 'running') audio.resume().catch(() => {}); });

// Первые окурки ложатся, как только загрузились первые картинки.
// Самая первая комната в сессии получает START, остальные при первом открытии — от FIRST_MIN до FIRST_MAX.
function start(room) {
  if (room.seen || Object.keys(pics).length < START) return;
  const first = !Object.values(ROOMS).some(r => r.seen);
  room.seen = true;
  const n = first ? START : Math.floor(rnd(FIRST_MIN, FIRST_MAX + 1));
  for (let i = 0; i < n; i++) add(room);
  if (!due) plan();
}

// Сверяемся с часами, а не ждём один длинный таймер: он может потеряться, когда вкладка засыпает.
// Во время ускорения кристаллами ожидание короче в BOOST раз.
const plan = () => { due = Date.now() + rnd(MIN_WAIT, MAX_WAIT) / (boost ? BOOST : 1); };
function tick() {
  if (document.hidden) return;
  const now = Date.now(), left = due - now;
  tickCrystals(now);
  for (const r of Object.values(ROOMS)) { // в закрытых комнатах окурки приходят незаметно, по одному
    if (!r.away || r === ROOMS[current] || now < r.away.at) continue;
    add(r);
    if (--r.away.left > 0) r.away.at = now + rnd(AWAY_GAP_MIN, AWAY_GAP_MAX); else r.away = null;
  }
  for (const r of Object.values(ROOMS)) {
    if (!r.seen || r.butts.length) { r.empty = 0; continue; }
    if (!r.empty) r.empty = now + rnd(MIN_EMPTY, MAX_EMPTY);
    else if (now >= r.empty || r.empty - now > MAX_EMPTY) {
      add(r);
      r.empty = 0;
      if (r === ROOMS[current]) return plan();
    }
  }
  if (!ROOMS[current].seen || !ROOMS[current].butts.length || (left > 0 && left <= MAX_WAIT)) return;
  plan();
  add(ROOMS[current]);
}

function refit(room) {
  for (const b of room.butts.slice()) {
    b.len = buttLength() * b.type[1] / 450;
    if (!fits(room, b.x, b.y, b.a, b.len, b)) {
      const s = findSpot(room, b.len, b);
      if (!s) { b.el.remove(); room.butts.splice(room.butts.indexOf(b), 1); continue; }
      Object.assign(b, s);
    }
    place(b);
  }
}

function choose(id) {
  if (id === current) return;
  if (locked()) return;
  if (quest && ROOMS[id] !== quest.room) failQuest(); // не успели начать — кристаллы исчезают
  const prev = ROOMS[current];
  if (prev?.seen) prev.away = { left: Math.floor(rnd(AWAY_MIN, AWAY_MAX + 1)), at: Date.now() + rnd(AWAY_GAP_MIN, AWAY_GAP_MAX) };
  current = id;
  for (const [k, r] of Object.entries(ROOMS)) {
    r.el.classList.toggle('on', k === id);
    r.btn.setAttribute('aria-pressed', k === id);
  }
  const room = ROOMS[id];
  while (room.away && room.away.left > 0) { add(room); room.away.left--; } // недобранное ложится сразу при входе
  room.away = null;
  start(room);
}

I18N.onChange(translate);
document.addEventListener('score', e => { setCount(e.detail); }); // после входа — общий счёт игрока
layout();
preparePrize();
choose('living');
for (const t of TYPES) load(t[0]);
let clock;
const wake = () => { clearInterval(clock); clock = setInterval(tick, 100); };
wake();
for (const type of ['visibilitychange', 'pageshow', 'focus']) addEventListener(type, wake);
let rt;
const relayout = () => { settle(); layout(); clearTimeout(rt); rt = setTimeout(() => Object.values(ROOMS).forEach(refit), 150); };
addEventListener('resize', relayout);

// Листание комнат на весь экран: палец, мышь, стрелки, колесо. На первой и последней — упор.
const ORDER = Object.keys(ROOMS), GLIDE = 380;
let drag, tapped, swiped = false, slideTimer;
const near = d => ROOMS[ORDER[ORDER.indexOf(current) + d]];

function shift(room, dx, glide) { // сдвиг задан в пикселях экрана, комната может быть повёрнута
  const d = dx / scale, s = room.el.style;
  room.el.classList.add('slide');
  room.el.classList.toggle('glide', !!glide);
  s.transform = turned ? `translate(0,${-d}px)` : `translate(${d}px,0)`;
  const [x0, x1, y0, y1] = turned ? [-oy, vh - oy, ox - vw, ox] : [-ox, vw - ox, -oy, vh - oy];
  s.clipPath = `inset(${y0 / scale}px ${W - x1 / scale}px ${H - y1 / scale}px ${x0 / scale}px)`; // соседи не заходят друг на друга
}
function slide(dx, glide) {
  for (const d of [-1, 0, 1]) if (near(d)) shift(near(d), dx + d * vw, glide);
}
function settle() {
  clearTimeout(slideTimer);
  drag = tapped = undefined;
  for (const r of Object.values(ROOMS)) { r.el.classList.remove('slide', 'glide'); r.el.style.transform = r.el.style.clipPath = ''; }
}
function turnTo(d) { // d: -1 — предыдущая, 1 — следующая, 0 — вернуться на место
  if (!near(d) || locked()) d = 0;
  stage.getBoundingClientRect(); // закрепляет исходное положение перед движением
  slide(-d * vw, true);
  if (d) choose(ORDER[ORDER.indexOf(current) + d]);
  slideTimer = setTimeout(settle, GLIDE);
}
function step(d) {
  if (!near(d) || drag || locked()) return;
  settle();
  start(near(d));
  slide(0);
  turnTo(d);
}

view.addEventListener('pointerdown', e => {
  if (!isFull() || e.button !== 0 || drag || locked()) return;
  const tap = tapped;
  settle();
  swiped = false;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, tap };
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x;
  if (!drag.on) {
    if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
    drag.on = swiped = true;
    view.setPointerCapture(e.pointerId);
    for (const d of [-1, 1]) if (near(d)) start(near(d));
  }
  slide(near(-Math.sign(dx)) ? Math.max(-vw, Math.min(vw, dx)) : dx * .2);
});
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => {
  if (!drag || e.pointerId !== drag.id) return;
  const { on, tap, x, t } = drag, dx = e.clientX - x, up = type === 'pointerup';
  drag = tapped = undefined;
  if (!on) { if (up) tap?.(); return; }
  const far = Math.abs(dx) > Math.min(vw * .2, 140) || (Math.abs(dx) > 30 && e.timeStamp - t < 300);
  turnTo(up && far ? -Math.sign(dx) : 0);
});
addEventListener('keydown', e => {
  if (isFull() && !e.repeat && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) step(e.key === 'ArrowLeft' ? -1 : 1);
});
let wheelAt = 0, wheelSum = 0, wheelDone = false;
view.addEventListener('wheel', e => { // один жест — одна комната, инерция не считается
  if (!isFull() || e.ctrlKey) return;
  if (e.timeStamp - wheelAt > 180) { wheelSum = 0; wheelDone = false; }
  wheelAt = e.timeStamp;
  wheelSum += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  if (wheelDone || Math.abs(wheelSum) < 30 && !e.deltaMode) return;
  wheelDone = true;
  step(Math.sign(wheelSum));
}, { passive: true });

// На весь экран: остаются только пол и кнопка Х. Где браузер не умеет полный экран (iPhone), игра занимает всю страницу.
const root = document.documentElement, full = $('full');
const isFull = () => root.classList.contains('full');
const labelFull = () => full.setAttribute('aria-label', I18N.t(isFull() ? 'exit' : 'full'));
function setFull(on) {
  root.classList.toggle('full', on);
  labelFull();
  relayout();
}
full.onclick = () => {
  const on = !isFull();
  setFull(on);
  if (on) (root.requestFullscreen || root.webkitRequestFullscreen)?.call(root)?.catch?.(() => {});
  else if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
};
for (const type of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(type, () => {
  if (!document.fullscreenElement && !document.webkitFullscreenElement && isFull()) setFull(false);
});
addEventListener('keydown', e => { if (e.key === 'Escape' && isFull() && !document.fullscreenElement) setFull(false); });
I18N.onChange(labelFull);
