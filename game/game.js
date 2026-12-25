'use strict';
// Темп: 4 окурка на старте, дальше по одному каждые 4–9 секунд, пока в комнате не наберётся 20.
const START = 4, MAX = 20, MIN_WAIT = 4000, MAX_WAIT = 9000;
// Убранная дочиста комната пустует не дольше 1–8 секунд, даже если открыта другая.
const MIN_EMPTY = 1000, MAX_EMPTY = 7850; // запас на шаг проверки
// Новая комната при первом открытии получает 3–6 окурков (самая первая в сессии — START).
const FIRST_MIN = 3, FIRST_MAX = 6;
// Пока комната закрыта, в ней незаметно появляется 1–2 окурка с паузами 3–12 секунд.
const AWAY_MIN = 1, AWAY_MAX = 2, AWAY_GAP_MIN = 3000, AWAY_GAP_MAX = 12000;
// Кристаллы: первые три партии в окнах 55–65, 105–115 и 155–165, затем всю игру раз в 250–350 окурков.
// Каждое 5-е появление добавляет +1 кристалл до 10 штук; на сбор всегда 3 секунды, успех вываливает 50 окурков за 5 секунд (лежат, пока не соберёшь).
// Один раз за игру после случайного успешного сбора вместо дождя окурков на 3 секунды появляется вид в дверной глазок.
const CRYSTALS = 5, CRYSTAL_MAX = 10, GRAB_TIME = 3000, BOOST_BUTTS = 50, BOOST_TIME = 5000, PEEPHOLE_TIME = 3000;
const CRYSTAL_RANGES = [[55, 65], [105, 115], [155, 165]], CRYSTAL_MIN_GAP = 250, CRYSTAL_MAX_GAP = 350;
// Выбитые зубы: 8 штук нужно собрать за TOOTH_TIME, тогда за PACK_TIME выпадает 10 пачек (+20), каждая исчезает через 1 секунду.
// Действует всю игру случайно, но не чаще чем раз в TOOTH_MIN_GAP окурков и не на одном счёте с наградой.
const TEETH = 8, TOOTH_TIME = 3000, PACK_TIME = 5000, PACK_DROP_COUNT = 10, PACK_TTL = 1000, PACK_VALUE = 20, TOOTH_MIN_GAP = 400, TOOTH_MAX_GAP = 650;
// Поймай таракана: раз в 125–150 окурков бегает 5 секунд; каждый тап по нему бросает горку окурков (+10 к счёту).
const ROACH_TIME = 5000, PILE_VALUE = 10, ROACH_MIN_GAP = 125, ROACH_MAX_GAP = 150;
// Находки по локациям (списки в awards.js → FINDS): расставлены в шахматном порядке на 200..19 750 окурков.
const FIND_FIRST = 200, FIND_LAST = 19750, FIND_REQUEUE_GAP = 450;
const HOLD = 420; // сколько сплющенный окурок лежит, прежде чем растаять
const GAPS = [40, 28, 18, 12]; // просвет между окурками в пикселях экрана: теснее, только когда просторного места нет
const W = 1672, H = 941;

// Статистика бонусов для личного кабинета.
let stats = {};
try { stats = JSON.parse(localStorage.getItem('stats') || '{}') || {}; } catch {}
const bumpStat = (key, n = 1) => {
  stats[key] = (stats[key] || 0) + n;
  try { localStorage.setItem('stats', JSON.stringify(stats)); } catch {}
};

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
const CRYSTAL_AT = CRYSTAL_RANGES.map(([a, b]) => Math.floor(rnd(a, b + 1))); // счёт первых трёх появлений кристаллов
let current, count = 0, scale = 1, turned = false, vw = 0, vh = 0, topY = 0, ox = 0, oy = 0, bag = [], due = 0;
let quest, boost, peephole, toothQuest, packBoost, roach, warnPack, roomFind, findScene, finale; // бонусы, пачка, находка, сцены и финал 19 999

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
  if (gap < 0) return true;
  return room.butts.every(o => o === self || spine(o.x, o.y, o.a, o.len).every(p => pts.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > gap / scale)));
}

function findSpot(room, len, self, allowOverlap = false) {
  for (const gap of GAPS) for (let i = 0; i < 400; i++) {
    const x = rnd(0, W), y = rnd(0, H), a = rnd(0, Math.PI * 2);
    if (fits(room, x, y, a, len, self, gap)) return { x, y, a };
  }
  if (allowOverlap) for (let i = 0; i < 300; i++) {
    const x = rnd(0, W), y = rnd(0, H), a = rnd(0, Math.PI * 2);
    if (fits(room, x, y, a, len, self, -1)) return { x, y, a };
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

// Кристаллы: первые 3 раза в окнах 55–65, 105–115, 155–165, затем всю игру раз в 250–350 окурков.
let cdone = 0, crystalNext = 0, cgrabs = 0, peepholeAt = 0, peepholeDone = 0;
try {
  cdone = +localStorage.getItem('crystals-done') || 0;
  crystalNext = +localStorage.getItem('crystals-next') || 0;
  cgrabs = +localStorage.getItem('crystals-grabs') || 0;
  peepholeAt = +localStorage.getItem('peephole-at') || 0;
  peepholeDone = +localStorage.getItem('peephole-done') || 0;
} catch {}
const saveCrystals = () => {
  try {
    localStorage.setItem('crystals-done', cdone);
    localStorage.setItem('crystals-next', crystalNext);
    localStorage.setItem('crystals-grabs', cgrabs);
    localStorage.setItem('peephole-at', peepholeAt);
    localStorage.setItem('peephole-done', peepholeDone);
  } catch {}
};
if (!peepholeAt) { peepholeAt = Math.floor(rnd(2, 5)); saveCrystals(); }
let toothNext = 0;
try { toothNext = +localStorage.getItem('teeth-next') || 0; } catch {}
const saveTeeth = () => { try { localStorage.setItem('teeth-next', toothNext); } catch {} };
if (!toothNext) { toothNext = Math.floor(rnd(200, 401)); saveTeeth(); }
let roachNext = 0;
try { roachNext = +localStorage.getItem('roach-next-v3') || 0; } catch {}
const saveRoach = () => { try { localStorage.setItem('roach-next-v3', roachNext); } catch {} };
if (!roachNext) { roachNext = Math.floor(rnd(ROACH_MIN_GAP, ROACH_MAX_GAP + 1)); saveRoach(); }

// Коллекционные пачки с предупреждениями: 20 штук (50..19 980); три особых разнесены на примерно равном расстоянии друг от друга.
const PACK_MIN_COOLDOWN = 400; // защита от пачек подряд, если счёт уже высокий
const SPECIAL_PACKS = ['blasphemy', 'psychiatry', 'pidor'];
let packsGot = [], packsPlan = [], packsLast = 0;
try {
  packsGot = JSON.parse(localStorage.getItem('packs-got') || '[]');
  packsPlan = JSON.parse(localStorage.getItem('packs-plan-v3') || '[]');
  packsLast = +localStorage.getItem('packs-last') || 0;
} catch {}
const savePacks = () => {
  try {
    localStorage.setItem('packs-got', JSON.stringify(packsGot));
    localStorage.setItem('packs-plan-v3', JSON.stringify(packsPlan));
    localStorage.setItem('packs-last', packsLast);
  } catch {}
};
if (typeof PACKS !== 'undefined' && packsPlan.length !== PACKS.length) {
  const rest = PACKS.map(p => p[0]).filter(id => !SPECIAL_PACKS.includes(id));
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [rest[i], rest[j]] = [rest[j], rest[i]]; }
  const specials = SPECIAL_PACKS.slice().sort(() => Math.random() - .5);
  const slots = [Math.floor(rnd(2, 5)), Math.floor(rnd(9, 12)), Math.floor(rnd(15, 18))];
  const ids = new Array(PACKS.length);
  slots.forEach((s, i) => { ids[s] = specials[i]; });
  for (let i = 0, k = 0; i < ids.length; i++) if (!ids[i]) ids[i] = rest[k++];
  const first = Math.floor(rnd(50, 101)), last = Math.floor(rnd(19950, 19981));
  const step = (last - first) / (ids.length - 1);
  packsPlan = ids.map((id, i) => {
    let at = i === 0 ? first : i === ids.length - 1 ? last : Math.round(first + i * step + rnd(-120, 120));
    while (AWARDS.some(a => a[0] === at) || RANKS.some(r => r[0] === at)) at += 3;
    return [id, at];
  });
  savePacks();
}

// Находки по локациям: единый шахматный график [roomId, id, at] на 200..19 750 окурков без пересечений между комнатами.
let findsGot = [], findsPlan = [];
try {
  findsGot = JSON.parse(localStorage.getItem('finds-got') || '[]');
  findsPlan = JSON.parse(localStorage.getItem('finds-plan-v2') || '[]');
} catch {}
const saveFinds = () => {
  try {
    localStorage.setItem('finds-got', JSON.stringify(findsGot));
    localStorage.setItem('finds-plan-v2', JSON.stringify(findsPlan));
  } catch {}
};
if (typeof FINDS !== 'undefined') {
  const allTotal = Object.values(FINDS).reduce((s, l) => s + l.length, 0);
  if (findsPlan.length !== allTotal) {
    const active = Object.entries(FINDS).filter(([, l]) => l.length).map(([roomId, l]) => {
      const ids = l.map(f => f[0]);
      for (let i = ids.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [ids[i], ids[j]] = [ids[j], ids[i]]; }
      return { roomId, ids };
    });
    const interleaved = [];
    for (let i = 0; active.some(a => i < a.ids.length); i++) {
      for (const a of active) if (i < a.ids.length) interleaved.push([a.roomId, a.ids[i]]);
    }
    const step = interleaved.length > 1 ? (FIND_LAST - FIND_FIRST) / (interleaved.length - 1) : 0;
    findsPlan = interleaved.map(([roomId, id], i) => {
      let at = Math.round(FIND_FIRST + i * step + rnd(-35, 35));
      while (AWARDS.some(a => a[0] === at) || RANKS.some(r => r[0] === at)) at += 3;
      return [roomId, id, at];
    });
    saveFinds();
  }
}

// Запасные векторные картинки: показываются, пока в assets нет crystal.png, tooth.png, pack.png, roach.png, pile.png и peephole.webp/png.
const CRYSTAL_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,4 78,34 62,96 38,96 22,34" fill="#7b6cff" stroke="#2e2923" stroke-width="3" stroke-linejoin="round"/><polygon points="22,34 50,4 50,60 38,96" fill="#5b4ee0"/><polygon points="50,4 78,34 50,60" fill="#c9c2ff"/><polygon points="50,60 78,34 62,96" fill="#8f83ff"/></svg>';
const TOOTH_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M26 18C18 28 20 50 26 68C30 82 36 92 42 90C47 88 47 72 50 72C53 72 53 88 58 90C64 92 70 82 74 68C80 50 82 28 74 18C66 10 56 14 50 18C44 14 34 10 26 18Z" fill="#fbf8f0" stroke="#2e2923" stroke-width="4" stroke-linejoin="round"/><path d="M32 24C37 21 43 22 47 26" fill="none" stroke="#d8d0c0" stroke-width="4" stroke-linecap="round"/><path d="M68 24C63 21 57 22 53 26" fill="none" stroke="#d8d0c0" stroke-width="4" stroke-linecap="round"/></svg>';
const PACK_SVG = '<svg viewBox="0 0 80 120" aria-hidden="true"><rect x="4" y="4" width="72" height="112" rx="7" fill="#f7f9fc" stroke="#1b3a6b" stroke-width="4"/><path d="M6 34H74V110C74 112 72 114 70 114H10C8 114 6 112 6 110Z" fill="#1d5fa7"/><path d="M6 34L40 46L74 34V42L40 54L6 42Z" fill="#63a8e8"/><text x="40" y="25" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="14" fill="#1b3a6b">Winston</text><text x="40" y="76" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="10" fill="#ffffff" letter-spacing=".8">LEGEND</text><text x="40" y="90" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="11" fill="#b7dcff" letter-spacing="1">BLUE</text><text x="40" y="108" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="11" fill="#ffffff">+20</text></svg>';
const ROACH_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="#3b2112" stroke-width="3.5" fill="none" stroke-linecap="round"><path d="M44 24Q32 8 18 4"/><path d="M56 24Q68 8 82 4"/><path d="M36 42L14 34"/><path d="M64 42L86 34"/><path d="M34 56L10 56"/><path d="M66 56L90 56"/><path d="M36 70L16 82"/><path d="M64 70L84 82"/></g><ellipse cx="50" cy="60" rx="19" ry="29" fill="#6e3b1e" stroke="#2e170a" stroke-width="3"/><ellipse cx="50" cy="34" rx="13" ry="11" fill="#4f2913" stroke="#2e170a" stroke-width="3"/><path d="M37 52Q50 58 63 52M35 64Q50 70 65 64" stroke="#4a2510" stroke-width="2.5" fill="none"/></svg>';
const PILE_SVG = '<svg viewBox="0 0 100 80" aria-hidden="true"><g stroke="#2e2923" stroke-width="2.5" stroke-linejoin="round"><g transform="rotate(-18 50 42)"><rect x="14" y="34" width="44" height="12" rx="3" fill="#f5f0e6"/><rect x="58" y="34" width="24" height="12" rx="2" fill="#d99142"/></g><g transform="rotate(16 50 46)"><rect x="18" y="42" width="42" height="12" rx="3" fill="#eee8dc"/><rect x="60" y="42" width="22" height="12" rx="2" fill="#d28538"/></g><g transform="rotate(-5 50 30)"><rect x="20" y="24" width="40" height="12" rx="3" fill="#faf6ee"/><rect x="60" y="24" width="22" height="12" rx="2" fill="#e09a4b"/></g></g><circle cx="78" cy="62" r="15" fill="#2e2923"/><text x="78" y="67" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="13" fill="#f6f0e3">+10</text></svg>';
const PEEPHOLE_SVG = '<svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><clipPath id="ph-lens"><circle cx="500" cy="500" r="415"/></clipPath><radialGradient id="ph-bulb" cx="50%" cy="22%" r="55%"><stop offset="0%" stop-color="#ffe7a8" stop-opacity=".85"/><stop offset="45%" stop-color="#a89872" stop-opacity=".22"/><stop offset="100%" stop-color="#141815" stop-opacity=".75"/></radialGradient><radialGradient id="ph-vig" cx="50%" cy="50%" r="50%"><stop offset="68%" stop-color="#000" stop-opacity="0"/><stop offset="92%" stop-color="#000" stop-opacity=".68"/><stop offset="100%" stop-color="#000" stop-opacity=".96"/></radialGradient></defs><rect width="1000" height="1000" fill="#090909"/><g clip-path="url(#ph-lens)"><rect x="60" y="60" width="880" height="880" fill="#b7b29c"/><path d="M60 490 Q500 455 940 490 L940 940 L60 940 Z" fill="#4f6c56"/><path d="M120 495 Q165 535 140 610 L175 625 Q195 555 215 505 Z" fill="#9a9580" opacity=".55"/><path d="M760 492 Q805 550 785 645 L830 650 Q845 565 820 495 Z" fill="#8b8875" opacity=".48"/><path d="M240 210 L265 260 L248 310 M725 180 L705 245 L730 285 M490 120 L510 190" stroke="#7d7a69" stroke-width="4" fill="none" opacity=".6"/><rect x="135" y="290" width="165" height="390" rx="4" fill="#5e4332" stroke="#3c2a1e" stroke-width="8"/><text x="218" y="395" text-anchor="middle" font-family="monospace" font-weight="700" font-size="38" fill="#d8c8a2">47</text><path d="M720 680 L940 560 L940 940 L720 940 Z" fill="#6b6d68"/><path d="M730 680 L930 570 M760 663 L760 880 M820 630 L820 860 M880 597 L880 840" stroke="#2d3330" stroke-width="10"/><rect x="478" y="135" width="44" height="22" rx="4" fill="#3a3a35"/><circle cx="500" cy="175" r="24" fill="#fff1c4"/><g id="cop-right" transform="translate(565,335)"><ellipse cx="95" cy="90" rx="54" ry="62" fill="#d9b498"/><path d="M36 62 Q95 22 154 62 L148 84 Q95 66 42 84 Z" fill="#1b2638"/><ellipse cx="95" cy="48" rx="64" ry="22" fill="#23334d"/><rect x="86" y="42" width="18" height="22" rx="4" fill="#d4af37"/><path d="M35 162 Q95 135 155 162 L195 390 L0 390 Z" fill="#1e2a3d"/><path d="M84 152 L95 255 L106 152 Z" fill="#111824"/><rect x="35" y="162" width="38" height="16" rx="3" fill="#2f4363" stroke="#d4af37" stroke-width="2"/><rect x="117" y="162" width="38" height="16" rx="3" fill="#2f4363" stroke="#d4af37" stroke-width="2"/><ellipse cx="75" cy="86" rx="6" ry="5" fill="#1f1b18"/><ellipse cx="115" cy="86" rx="6" ry="5" fill="#1f1b18"/><path d="M80 118 Q95 112 110 118" stroke="#6b4a3a" stroke-width="4" fill="none"/></g><g id="cop-left" transform="translate(310,305)"><ellipse cx="115" cy="105" rx="64" ry="74" fill="#e1bc9f"/><path d="M44 70 Q115 20 186 70 L178 96 Q115 74 52 96 Z" fill="#182233"/><ellipse cx="115" cy="54" rx="78" ry="27" fill="#22324c"/><rect x="104" y="46" width="22" height="26" rx="5" fill="#e0bc44"/><path d="M40 190 Q115 158 190 190 L240 480 L-10 480 Z" fill="#1b2638"/><path d="M100 176 L115 300 L130 176 Z" fill="#0f1520"/><rect x="42" y="190" width="46" height="18" rx="3" fill="#2c3f5e" stroke="#e0bc44" stroke-width="2.5"/><rect x="142" y="190" width="46" height="18" rx="3" fill="#2c3f5e" stroke="#e0bc44" stroke-width="2.5"/><rect x="146" y="255" width="42" height="26" rx="4" fill="#b8c4d4" opacity=".8"/><ellipse cx="90" cy="100" rx="7" ry="6" fill="#1c1815"/><ellipse cx="140" cy="100" rx="7" ry="6" fill="#1c1815"/><path d="M96 138 Q115 130 134 138" stroke="#75503e" stroke-width="5" fill="none"/></g><rect x="60" y="60" width="880" height="880" fill="url(#ph-bulb)"/><rect x="60" y="60" width="880" height="880" fill="url(#ph-vig)"/></g><circle cx="500" cy="500" r="415" fill="none" stroke="#222" stroke-width="26"/><circle cx="500" cy="500" r="402" fill="none" stroke="#444" stroke-width="4"/></svg>';
const FELLINI_SVG = '<svg viewBox="0 0 220 240" aria-hidden="true"><g><ellipse cx="110" cy="222" rx="82" ry="38" fill="#1a1a1d"/><path d="M52 178 Q110 198 168 178 L156 238 L64 238 Z" fill="#c8372d"/><path d="M72 184 L82 238 M142 184 L132 238" stroke="#f2e6cf" stroke-width="6"/><ellipse cx="110" cy="126" rx="54" ry="60" fill="#e8c3a2" stroke="#2b1e16" stroke-width="3"/><path d="M56 112 Q48 124 58 138 M164 112 Q172 124 162 138" fill="#e8c3a2" stroke="#2b1e16" stroke-width="3"/><path d="M58 96 Q54 118 66 124 M162 96 Q166 118 154 124" fill="#d8d4ce" stroke="#6d6962" stroke-width="4" stroke-linecap="round"/><ellipse cx="110" cy="70" rx="92" ry="18" fill="#17171a"/><path d="M56 68 Q62 16 110 16 Q158 16 164 68 Z" fill="#1f1f24"/><path d="M58 60 Q110 68 162 60" stroke="#4a4845" stroke-width="5" fill="none"/><path d="M74 106 Q86 96 98 106 M122 106 Q134 96 146 106" stroke="#2b1e16" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M106 108 Q110 132 104 138 Q114 142 118 134" stroke="#b98b68" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M76 144 Q110 184 144 144 Q110 156 76 144 Z" fill="#6e1f1c" stroke="#2b1e16" stroke-width="3"/><path d="M84 148 Q110 158 136 148 L132 156 Q110 163 88 156 Z" fill="#fff"/></g></svg>';

const cStyle = document.createElement('style');
cStyle.textContent = `
.crystal,.tooth,.pack,.roach,.pile,.wpack,.afind{position:absolute;transform:translate(-50%,-50%);padding:0;border:0;background:none;cursor:pointer;touch-action:manipulation;z-index:6}
.crystal{animation:cr-float 3s ease-in-out infinite;animation-delay:var(--d,0s)}
.tooth{animation:th-wobble 2.4s ease-in-out infinite;animation-delay:var(--d,0s)}
.pack,.pile,.wpack,.afind{z-index:5;transform:translate(-50%,-50%) rotate(var(--a,0rad));filter:drop-shadow(0 3px 6px rgba(0,0,0,.28));transition:transform .18s ease-out,opacity .22s ease-out}
.wpack,.afind{z-index:6}
.afind.taken{pointer-events:none;transform:translate(-50%,-50%) rotate(var(--a,0rad)) scale(1.4);opacity:0}
.find-tag{position:fixed;z-index:65;transform:translate(-50%,0);max-width:calc(100vw - 24px);padding:4px 10px;border-radius:999px;background:rgba(46,41,35,.9);color:#f6f0e3;font:600 13px/1.25 Onest,system-ui,sans-serif;text-align:center;pointer-events:none;box-shadow:0 3px 10px rgba(0,0,0,.25);transition:opacity .2s ease-out}
.find-pop{position:fixed;z-index:75;transform:translate(-50%,-50%);max-width:calc(100vw - 24px);padding:6px 14px;border-radius:999px;font:600 15px/1.2 Onest,system-ui,sans-serif;color:#fff;text-align:center;pointer-events:none;animation:find-up 1.5s ease-out forwards}
.find-pop.plus{background:#2d6a4f}
.find-pop.minus{background:#9b2226}
@keyframes find-up{0%{opacity:0;transform:translate(-50%,-20%)}15%{opacity:1;transform:translate(-50%,-60%)}80%{opacity:1;transform:translate(-50%,-110%)}100%{opacity:0;transform:translate(-50%,-150%)}}
.wpack.fly{position:fixed;z-index:70;pointer-events:none;transition:left .65s cubic-bezier(.2,.8,.2,1),top .65s cubic-bezier(.2,.8,.2,1),transform .65s ease-in,opacity .65s ease-in}
.roach{z-index:7;filter:drop-shadow(0 3px 5px rgba(0,0,0,.35))}
.roach.hit{filter:drop-shadow(0 0 12px rgba(255,210,90,.95))}
.crystal img,.crystal svg,.tooth img,.tooth svg,.pack img,.pack svg,.roach img,.roach svg,.pile img,.pile svg,.wpack img,.afind img{display:block;width:100%;height:100%;pointer-events:none}
.crystal::after{content:'';position:absolute;left:28%;top:14%;width:34%;height:34%;border-radius:50%;background:radial-gradient(circle,#fff 0,rgba(255,255,255,.85) 20%,rgba(255,255,255,0) 65%);transform:scale(0);opacity:0;pointer-events:none;animation:cr-glint 2.2s ease-in-out infinite;animation-delay:var(--d,0s)}
.crystal.taken,.tooth.taken{pointer-events:none;animation:cr-take .35s ease-out forwards}
.pack.taken,.pile.taken{pointer-events:none;transform:translate(-50%,-50%) rotate(var(--a,0rad)) scale(1.45);opacity:0}
@keyframes cr-float{0%,100%{transform:translate(-50%,-50%) rotate(-4deg);filter:drop-shadow(0 0 4px rgba(150,130,255,.7))}50%{transform:translate(-50%,-54%) rotate(4deg);filter:drop-shadow(0 0 12px rgba(190,170,255,1))}}
@keyframes th-wobble{0%,100%{transform:translate(-50%,-50%) rotate(-9deg);filter:drop-shadow(0 2px 4px rgba(0,0,0,.28))}50%{transform:translate(-50%,-53%) rotate(9deg);filter:drop-shadow(0 4px 8px rgba(0,0,0,.35))}}
@keyframes cr-glint{0%,55%,100%{transform:scale(0) rotate(0);opacity:0}72%{transform:scale(1.5) rotate(45deg);opacity:1}}
@keyframes cr-take{to{transform:translate(-50%,-50%) scale(1.8);opacity:0}}
#rooms.locked{opacity:.35;pointer-events:none}
#crystal-timer{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:60;padding:6px 16px;border-radius:999px;background:#2e2923;color:#f6f0e3;font:600 18px/1.2 Onest,system-ui,sans-serif;pointer-events:none}
#crystal-timer[hidden]{display:none}
#peephole{position:absolute;inset:0;z-index:55;background:#090909;pointer-events:all;opacity:1;transition:opacity .35s ease-out}
#peephole.gone{opacity:0;pointer-events:none}
#peephole img,#peephole svg{display:block;width:100%;height:100%;object-fit:cover}
#find-scene{position:fixed;inset:0;width:100vw;height:100dvh;z-index:90;background:#000;display:flex;align-items:center;justify-content:center;overflow:hidden;pointer-events:all;opacity:1;transition:opacity .3s ease-out}
#find-scene.gone{opacity:0;pointer-events:none}
#find-scene img{display:block;max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain}
#prize.on{z-index:98}
#finale{position:fixed;inset:0;width:100vw;height:100dvh;z-index:92;background:rgba(10,8,6,.36);overflow:hidden;pointer-events:all;opacity:1;transition:opacity .4s ease-out}
#finale.gone{opacity:0;pointer-events:none}
#finale canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.fn-dog{position:absolute;bottom:24px;left:-140px;width:110px;height:110px;z-index:4;pointer-events:none;filter:drop-shadow(0 6px 10px rgba(0,0,0,.4));animation:fn-dog-run 3.6s linear forwards}
.fn-dog img{display:block;width:100%;height:100%;object-fit:contain}
@keyframes fn-dog-run{0%{left:-130px;transform:translateY(0) rotate(-4deg)}15%{transform:translateY(-14px) rotate(5deg)}30%{transform:translateY(0) rotate(-4deg)}45%{transform:translateY(-12px) rotate(4deg)}52%{left:calc(100vw - 140px);transform:translateY(0) scaleY(1)}60%{left:calc(100vw - 140px);transform:translateY(14px) scaleY(.82) rotate(-8deg)}72%{left:calc(100vw - 140px);transform:translateY(14px) scaleY(.82) rotate(-8deg)}78%{left:calc(100vw - 130px);transform:translateY(-8px) scaleY(1) rotate(6deg)}100%{left:calc(100vw + 160px);transform:translateY(-14px) rotate(8deg)}}
.fn-poop{position:absolute;bottom:20px;right:56px;font-size:44px;line-height:1;z-index:3;opacity:0;transform:scale(0);pointer-events:none;animation:fn-poop-pop .35s cubic-bezier(.2,1.5,.4,1) 2.25s forwards}
@keyframes fn-poop-pop{to{opacity:1;transform:scale(1)}}
.fn-fellini{position:absolute;bottom:-10px;left:12px;width:168px;height:184px;z-index:5;pointer-events:none;transform:translate(-130%,30%) rotate(-12deg);filter:drop-shadow(0 8px 16px rgba(0,0,0,.45));animation:fn-fellini-peek 2.1s ease-in-out 2.85s forwards}
.fn-fellini img,.fn-fellini svg{display:block;width:100%;height:100%;object-fit:contain}
.fn-laugh{position:absolute;top:-14px;right:-36px;padding:5px 11px;border-radius:14px;background:#fff;color:#1b1916;font:800 14px/1.1 Onest,system-ui,sans-serif;box-shadow:0 4px 12px rgba(0,0,0,.25);transform:rotate(8deg);animation:fn-laugh-shake .22s ease-in-out infinite alternate}
@keyframes fn-fellini-peek{0%{transform:translate(-130%,30%) rotate(-12deg)}20%{transform:translate(0,0) rotate(4deg)}78%{transform:translate(0,0) rotate(2deg)}100%{transform:translate(-130%,30%) rotate(-12deg)}}
@keyframes fn-laugh-shake{from{transform:rotate(6deg) scale(1)}to{transform:rotate(12deg) scale(1.08)}}`;
document.head.append(cStyle);
const cTimer = document.createElement('div');
cTimer.id = 'crystal-timer'; cTimer.hidden = true;
document.body.append(cTimer);
const showTimer = s => { cTimer.hidden = false; cTimer.textContent = s; };
const locked = () => !!(finale || quest && quest.started || boost || peephole || findScene || toothQuest && toothQuest.started || packBoost || roach); // пока идёт сбор, бонус, сцена или финал, из комнаты не уйти
const syncLock = () => nav.classList.toggle('locked', locked());

// Каждый следующий предмет ставится в то из 150 случайных мест, которое дальше всего от уже стоящих.
function spreadSpots(room, len, n) {
  const list = [];
  for (let i = 0; i < n; i++) {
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
function crystalBatchSize(n) { // 1–4 → 5, 5–9 → 6, 10–14 → 7, 15–19 → 8, 20–24 → 9, 25+ → 10
  return Math.min(CRYSTAL_MAX, CRYSTALS + Math.floor(n / 5));
}
function spawnCrystals(room, n = CRYSTALS) {
  const len = buttLength() * .6, list = [];
  for (const spot of spreadSpots(room, len, n)) {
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
function showPeephole() {
  const el = document.createElement('div'), img = new Image();
  el.id = 'peephole';
  img.alt = I18N.lang === 'ru' ? 'Вид через дверной глазок: на лестничной площадке ждут полицейские' : 'View through a door peephole: police officers waiting on the landing';
  img.draggable = false;
  img.onerror = () => {
    if (img.src.endsWith('.webp')) { img.src = '../assets/peephole.png'; return; }
    el.innerHTML = PEEPHOLE_SVG;
  };
  img.src = '../assets/peephole.webp';
  el.append(img);
  view.append(el);
  doorbell();
  peephole = { el, until: Date.now() + PEEPHOLE_TIME };
  cTimer.hidden = true;
  syncLock();
}
function showFindScene(scene, ms, alt) {
  const el = document.createElement('div'), img = new Image();
  el.id = 'find-scene';
  img.alt = alt || '';
  img.draggable = false;
  img.onerror = () => {
    if (img.src.endsWith('.webp')) { img.src = `../assets/${scene}.png`; return; }
    if (img.src.endsWith('.png')) { img.src = `../assets/${scene}.jpg`; return; }
  };
  img.src = `../assets/${scene}.webp`;
  el.append(img);
  document.body.append(el);
  findScene = { el, until: Date.now() + ms };
  syncLock();
}
// Финал на 19 999 окурках: 5-секундная пауза, табличка награды, фейерверк, чихуахуа какает в углу, смеющийся Феллини.
function runFinale(isTest = false) {
  if (finale) return;
  if (!isTest) { try { localStorage.setItem('finale-19999', '1'); } catch {} }
  const el = document.createElement('div');
  el.id = 'finale';
  const cv = document.createElement('canvas');
  cv.width = innerWidth; cv.height = innerHeight;
  const ctx = cv.getContext('2d');
  const dog = document.createElement('div');
  dog.className = 'fn-dog';
  dog.innerHTML = '<img src="../assets/award-chihuahua.webp" alt="">';
  const poop = document.createElement('div');
  poop.className = 'fn-poop';
  poop.textContent = '💩';
  const fel = document.createElement('div');
  fel.className = 'fn-fellini';
  const fImg = new Image();
  fImg.alt = 'Fellini';
  fImg.onerror = () => { fImg.remove(); fel.insertAdjacentHTML('afterbegin', FELLINI_SVG); };
  fImg.src = '../assets/fellini.webp';
  const laugh = document.createElement('div');
  laugh.className = 'fn-laugh';
  laugh.textContent = I18N.lang === 'ru' ? 'ХА-ХА-ХА!' : 'HA-HA-HA!';
  fel.append(fImg, laugh);
  el.append(cv, dog, poop, fel);
  document.body.append(el);
  const colors = ['#ff4d6d', '#ffd166', '#06d6a0', '#4cc9f0', '#f72585', '#ff9f1c', '#ffffff'];
  const sparks = [];
  const burst = () => {
    const cx = rnd(cv.width * .15, cv.width * .85), cy = rnd(cv.height * .12, cv.height * .55);
    const col = colors[Math.random() * colors.length | 0];
    for (let i = 0; i < 36; i++) {
      const a = Math.PI * 2 * i / 36 + rnd(-.08, .08), sp = rnd(2.2, 7.2);
      sparks.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, col, r: rnd(2.2, 4.2) });
    }
  };
  burst(); burst();
  const until = Date.now() + 5000;
  let nextBurst = Date.now() + 420;
  finale = { el, until };
  syncLock();
  const step = () => {
    if (!finale) return;
    const now = Date.now();
    if (now >= nextBurst && now < until - 600) { burst(); nextBurst = now + rnd(350, 620); }
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx; s.y += s.vy; s.vy += .08; s.vx *= .985; s.life -= .018;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.globalAlpha = s.life;
      ctx.fillStyle = s.col;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (now >= until) {
      finale = null;
      el.classList.add('gone');
      setTimeout(() => el.remove(), 420);
      syncLock();
      plan();
      return;
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function grab(c) {
  if (!quest || c.taken) return;
  c.taken = true;
  bumpStat('crystals');
  c.el.classList.add('taken');
  setTimeout(() => c.el.remove(), 400);
  if (!quest.started) { quest.started = Date.now(); syncLock(); }
  if (--quest.left > 0) return;
  const room = quest.room;
  quest = null;
  cgrabs++;
  if (!peepholeDone && cgrabs >= peepholeAt) {
    peepholeDone = 1;
    saveCrystals();
    showPeephole();
    return;
  }
  saveCrystals();
  const now = Date.now();
  boost = { room, until: now + BOOST_TIME, left: BOOST_BUTTS, nextAt: now };
  syncLock();
}
function failQuest() {
  if (!quest) return;
  for (const c of quest.list) if (!c.taken) { c.taken = true; c.el.classList.add('taken'); setTimeout(() => c.el.remove(), 400); }
  quest = null;
  cTimer.hidden = true;
  syncLock();
}
function checkCrystals() {
  if (quest || boost || peephole || findScene || finale || toothQuest || packBoost || roach || roomFind) return;
  if (AWARDS.some(a => a[0] === count) || RANKS.some(r => r[0] === count) || $('prize').classList.contains('on')) return;
  if (cdone < CRYSTAL_AT.length) {
    if (count < CRYSTAL_AT[cdone]) return;
    cdone++;
    if (cdone >= CRYSTAL_AT.length) crystalNext = count + Math.floor(rnd(CRYSTAL_MIN_GAP, CRYSTAL_MAX_GAP + 1));
    saveCrystals();
    spawnCrystals(ROOMS[current], crystalBatchSize(cdone));
    return;
  }
  if (!crystalNext) { crystalNext = count + Math.floor(rnd(CRYSTAL_MIN_GAP, CRYSTAL_MAX_GAP + 1)); saveCrystals(); return; }
  if (count < crystalNext) return;
  cdone++;
  crystalNext = count + Math.floor(rnd(CRYSTAL_MIN_GAP, CRYSTAL_MAX_GAP + 1));
  saveCrystals();
  spawnCrystals(ROOMS[current], crystalBatchSize(cdone));
}
function tickCrystals(now) {
  if (findScene && now >= findScene.until) {
    const el = findScene.el;
    findScene = null;
    el.classList.add('gone');
    setTimeout(() => el.remove(), 340);
    syncLock();
  }
  if (peephole) {
    if (now >= peephole.until) {
      const el = peephole.el;
      peephole = null;
      el.classList.add('gone');
      setTimeout(() => el.remove(), 380);
      syncLock();
    }
    return;
  }
  if (quest && quest.started) {
    const left = quest.started + GRAB_TIME - now;
    if (left <= 0) failQuest(); else showTimer('✦ ' + (left / 1000).toFixed(1));
  } else if (boost) {
    const step = BOOST_TIME / BOOST_BUTTS;
    while (boost.left > 0 && now >= boost.nextAt) {
      add(boost.room, true);
      boost.left--;
      boost.nextAt += step;
    }
    const left = boost.until - now;
    if (left > 0) showTimer('✦ ' + (left / 1000).toFixed(1));
    else {
      while (boost.left-- > 0) add(boost.room, true);
      boost = null; cTimer.hidden = true; plan(); syncLock();
    }
  }
}

function spawnTeeth(room) {
  const len = buttLength() * .55, list = [];
  for (const spot of spreadSpots(room, len, TEETH)) {
    const el = document.createElement('button'), img = new Image(), t = { ...spot, el };
    el.type = 'button'; el.className = 'tooth';
    el.setAttribute('aria-label', I18N.lang === 'ru' ? 'Выбитый зуб' : 'Knocked-out tooth');
    el.style.cssText = `left:${spot.x}px;top:${spot.y}px;width:${len}px;height:${len}px;--d:${rnd(0, 2.4).toFixed(2)}s`;
    img.alt = ''; img.draggable = false;
    img.onerror = () => { el.innerHTML = TOOTH_SVG; };
    img.src = '../assets/tooth.png';
    el.append(img);
    el.onpointerdown = e => { if (e.button === 0) { if (isFull() && !drag) tapped = () => grabTooth(t); else grabTooth(t); } };
    el.onclick = e => { if (!e.detail) grabTooth(t); };
    room.el.append(el); list.push(t);
  }
  if (list.length) toothQuest = { room, list, left: list.length, started: 0 };
}
function grabTooth(t) {
  if (!toothQuest || t.taken) return;
  t.taken = true;
  bumpStat('teeth');
  t.el.classList.add('taken');
  setTimeout(() => t.el.remove(), 400);
  if (!toothQuest.started) { toothQuest.started = Date.now(); syncLock(); }
  if (--toothQuest.left > 0) return;
  const room = toothQuest.room, now = Date.now();
  toothQuest = null;
  packBoost = { room, until: now + PACK_TIME, left: PACK_DROP_COUNT, nextAt: now };
  syncLock();
}
function failToothQuest() {
  if (!toothQuest) return;
  for (const t of toothQuest.list) if (!t.taken) { t.taken = true; t.el.classList.add('taken'); setTimeout(() => t.el.remove(), 400); }
  toothQuest = null;
  cTimer.hidden = true;
  syncLock();
}
function checkTeeth() {
  if (quest || boost || peephole || findScene || finale || toothQuest || packBoost || roach || roomFind) return;
  if (count < toothNext) return;
  if (AWARDS.some(a => a[0] === count) || RANKS.some(r => r[0] === count) || $('prize').classList.contains('on')) return; // не пересекаем с наградой
  toothNext = count + Math.floor(rnd(TOOTH_MIN_GAP, TOOTH_MAX_GAP + 1));
  saveTeeth();
  spawnTeeth(ROOMS[current]);
}
function tickTeeth(now) {
  if (toothQuest && toothQuest.started) {
    const left = toothQuest.started + TOOTH_TIME - now;
    if (left <= 0) failToothQuest(); else showTimer('🦷 ' + (left / 1000).toFixed(1));
  } else if (packBoost) {
    const step = PACK_TIME / PACK_DROP_COUNT;
    while (packBoost.left > 0 && now >= packBoost.nextAt) {
      addPack(packBoost.room, PACK_TTL);
      packBoost.left--;
      packBoost.nextAt += step;
    }
    const left = packBoost.until - now;
    if (left > 0) showTimer('📦 ' + (left / 1000).toFixed(1));
    else { packBoost = null; cTimer.hidden = true; plan(); syncLock(); }
  }
}
function addPack(room, ttl = 0) {
  const len = buttLength() * .95;
  const spot = findSpot(room, len, null, true);
  if (!spot) return;
  const el = document.createElement('button'), img = new Image();
  el.type = 'button'; el.className = 'pack';
  el.setAttribute('aria-label', I18N.lang === 'ru' ? 'Пачка Winston Legend Blue (+20)' : 'Winston Legend Blue pack (+20)');
  el.style.cssText = `left:${spot.x}px;top:${spot.y}px;width:${len * .67}px;height:${len}px;--a:${rnd(-.45, .45).toFixed(2)}rad`;
  img.alt = ''; img.draggable = false;
  img.onerror = () => { el.innerHTML = PACK_SVG; };
  img.src = '../assets/pack.png';
  el.append(img);
  let taken = false;
  const take = () => {
    if (taken) return;
    taken = true;
    bumpStat('packsBonus');
    el.classList.add('taken');
    rustle();
    const prev = count;
    setCount(count + PACK_VALUE);
    congratulate(prev);
    const id = Object.keys(ROOMS).find(k => ROOMS[k] === room);
    document.dispatchEvent(new CustomEvent('butt', { detail: { room: id, n: PACK_VALUE } }));
    setTimeout(() => el.remove(), 300);
  };
  el.onpointerdown = e => { if (e.button === 0) { if (isFull() && !drag) tapped = take; else take(); } };
  el.onclick = e => { if (!e.detail) take(); };
  room.el.append(el);
  if (ttl) setTimeout(() => { if (!taken) { taken = true; el.classList.add('taken'); setTimeout(() => el.remove(), 260); } }, ttl);
}

// Бонус 3: бегающий таракан; каждый тап по нему бросает горку окурков (+10 к счёту).
// Выбирает дальнюю точку на свободном полу, чтобы бегал через всю комнату, не заходя на мебель и кнопки.
function roachTarget(room, len, from) {
  const pts = [];
  for (let i = 0; i < 80; i++) {
    const x = rnd(0, W), y = rnd(0, H);
    if (fits(room, x, y, 0, len, null, 0)) pts.push({ x, y });
  }
  if (!pts.length) return { x: W / 2, y: H / 2 };
  if (!from) return pts[0];
  pts.sort((a, b) => Math.hypot(b.x - from.x, b.y - from.y) - Math.hypot(a.x - from.x, a.y - from.y));
  return pts[Math.floor(Math.random() * Math.min(5, pts.length))];
}
function spawnRoach(room) {
  const len = buttLength() * .85;
  const start = roachTarget(room, len), aim = roachTarget(room, len, start);
  const el = document.createElement('button'), img = new Image();
  el.type = 'button'; el.className = 'roach';
  el.setAttribute('aria-label', I18N.lang === 'ru' ? 'Таракан' : 'Cockroach');
  el.style.cssText = `left:${start.x}px;top:${start.y}px;width:${len}px;height:${len}px`;
  img.alt = ''; img.draggable = false;
  img.onerror = () => { el.innerHTML = ROACH_SVG; };
  img.src = '../assets/roach.png';
  el.append(img);
  const now = Date.now();
  const r = { room, el, len, x: start.x, y: start.y, tx: aim.x, ty: aim.y, a: Math.atan2(aim.y - start.y, aim.x - start.x), until: now + ROACH_TIME, turnAt: now + rnd(260, 550), last: performance.now(), speed: 3000 };
  const hit = () => {
    if (!roach) return;
    bumpStat('roachHits');
    rustle();
    el.classList.add('hit');
    setTimeout(() => el.classList.remove('hit'), 140);
    addPile(room);
    const next = roachTarget(room, len, r);
    r.tx = next.x; r.ty = next.y; r.turnAt = Date.now() + rnd(260, 550);
  };
  el.onpointerdown = e => { if (e.button === 0) { if (isFull() && !drag) tapped = hit; else hit(); } };
  el.onclick = e => { if (!e.detail) hit(); };
  room.el.append(el);
  roach = r;
  syncLock();
  requestAnimationFrame(stepRoach);
}
function stepRoach(ts) {
  if (!roach) return;
  const dt = Math.min(.05, (ts - roach.last) / 1000), now = Date.now();
  roach.last = ts;
  if (now >= roach.turnAt) {
    const next = roachTarget(roach.room, roach.len, roach);
    roach.tx = next.x; roach.ty = next.y;
    roach.turnAt = now + rnd(260, 550);
  }
  const dx = roach.tx - roach.x, dy = roach.ty - roach.y, dist = Math.hypot(dx, dy), step = roach.speed * dt;
  if (dist <= step) {
    roach.x = roach.tx; roach.y = roach.ty;
    const next = roachTarget(roach.room, roach.len, roach);
    roach.tx = next.x; roach.ty = next.y;
    roach.turnAt = now + rnd(260, 550);
  } else {
    roach.x += dx / dist * step;
    roach.y += dy / dist * step;
    roach.a = Math.atan2(dy, dx);
  }
  roach.el.style.left = roach.x + 'px';
  roach.el.style.top = roach.y + 'px';
  roach.el.style.transform = `translate(-50%,-50%) rotate(${(roach.a + Math.PI / 2).toFixed(2)}rad)`;
  if (roach) requestAnimationFrame(stepRoach);
}
function endRoach() {
  if (!roach) return;
  roach.el.remove();
  roach = null;
  cTimer.hidden = true;
  syncLock();
}
function checkRoach() {
  if (quest || boost || peephole || findScene || finale || toothQuest || packBoost || roach || roomFind) return;
  if (count < roachNext) return;
  if (AWARDS.some(a => a[0] === count) || RANKS.some(r => r[0] === count) || $('prize').classList.contains('on')) return; // не сливаем с наградой
  roachNext = count + Math.floor(rnd(ROACH_MIN_GAP, ROACH_MAX_GAP + 1));
  saveRoach();
  spawnRoach(ROOMS[current]);
}
function tickRoach(now) {
  if (!roach) return;
  const left = roach.until - now;
  if (left <= 0) endRoach(); else showTimer('🪳 ' + (left / 1000).toFixed(1));
}
function addPile(room) {
  const len = buttLength() * .9;
  const spot = findSpot(room, len);
  if (!spot) return;
  const el = document.createElement('button'), img = new Image();
  el.type = 'button'; el.className = 'pile';
  el.setAttribute('aria-label', I18N.lang === 'ru' ? 'Горка окурков (+10)' : 'Pile of butts (+10)');
  el.style.cssText = `left:${spot.x}px;top:${spot.y}px;width:${len}px;height:${len * .8}px;--a:${rnd(-.4, .4).toFixed(2)}rad`;
  img.alt = ''; img.draggable = false;
  img.onerror = () => { el.innerHTML = PILE_SVG; };
  img.src = '../assets/pile.png';
  el.append(img);
  let taken = false;
  const take = () => {
    if (taken) return;
    taken = true;
    bumpStat('piles');
    el.classList.add('taken');
    rustle();
    const prev = count;
    setCount(count + PILE_VALUE);
    congratulate(prev);
    const id = Object.keys(ROOMS).find(k => ROOMS[k] === room);
    document.dispatchEvent(new CustomEvent('butt', { detail: { room: id, n: PILE_VALUE } }));
    setTimeout(() => el.remove(), 300);
  };
  el.onpointerdown = e => { if (e.button === 0) { if (isFull() && !drag) tapped = take; else take(); } };
  el.onclick = e => { if (!e.detail) take(); };
  room.el.append(el);
}

// Коллекционные пачки с предупреждениями: появляются по одной с подписью и при тапе улетают в коллекцию.
function placeItemTag(item) {
  if (!item || !item.tag) return;
  const r = item.el.getBoundingClientRect(), tag = item.tag;
  const tw = tag.offsetWidth, th = tag.offsetHeight, pad = 12;
  const cx = Math.max(pad + tw / 2, Math.min(innerWidth - pad - tw / 2, r.left + r.width / 2));
  let ty = r.bottom + 6;
  if (ty + th + pad > innerHeight) ty = Math.max(pad, r.top - th - 6);
  tag.style.left = cx + 'px';
  tag.style.top = ty + 'px';
}
function spawnWarnPack(room, id) {
  const entry = PACKS.find(p => p[0] === id);
  if (!entry) return;
  const len = buttLength() * 1.02;
  const spot = findSpot(room, len);
  if (!spot) return;
  const el = document.createElement('button'), img = new Image(), tag = document.createElement('div');
  el.type = 'button'; el.className = 'wpack';
  el.setAttribute('aria-label', entry[1][I18N.lang]);
  el.style.cssText = `left:${spot.x}px;top:${spot.y}px;width:${len * .64}px;height:${len}px;--a:${rnd(-.35, .35).toFixed(2)}rad`;
  img.alt = ''; img.draggable = false;
  img.onerror = () => { img.onerror = null; img.src = packSvgUrl(entry[1][I18N.lang]); };
  img.src = `../assets/pack-${id}.webp`;
  el.append(img);
  tag.className = 'find-tag';
  tag.textContent = entry[1][I18N.lang];
  let taken = false;
  const collect = () => {
    if (taken) return;
    taken = true;
    warnPack = null;
    tag.remove();
    packsLast = count;
    if (!packsGot.includes(id)) { packsGot.push(id); }
    savePacks();
    document.dispatchEvent(new CustomEvent('pack', { detail: id }));
    rustle();
    const r = el.getBoundingClientRect();
    const target = $('account')?.getBoundingClientRect();
    const tx = target && target.width ? target.left + target.width / 2 : vw - 36;
    const ty = target && target.height ? target.top + target.height / 2 : 24;
    el.classList.add('fly');
    el.style.left = r.left + r.width / 2 + 'px';
    el.style.top = r.top + r.height / 2 + 'px';
    el.style.width = r.width + 'px';
    el.style.height = r.height + 'px';
    document.body.append(el);
    requestAnimationFrame(() => {
      el.style.left = tx + 'px';
      el.style.top = ty + 'px';
      el.style.transform = 'translate(-50%,-50%) scale(.22) rotate(12deg)';
      el.style.opacity = '0';
    });
    setTimeout(() => el.remove(), 700);
  };
  el.onpointerdown = e => { if (e.button === 0) { if (isFull() && !drag) tapped = collect; else collect(); } };
  el.onclick = e => { if (!e.detail) collect(); };
  room.el.append(el);
  document.body.append(tag);
  warnPack = { id, room, el, tag, name: entry[1] };
  placeItemTag(warnPack);
}
function checkWarnPacks() {
  if (warnPack || quest || boost || peephole || findScene || finale || toothQuest || packBoost || roach || roomFind) return;
  if (typeof PACKS === 'undefined' || !packsPlan.length) return;
  if (packsLast && count < packsLast + PACK_MIN_COOLDOWN) return;
  const next = packsPlan.find(([id, at]) => !packsGot.includes(id) && count >= at);
  if (next) spawnWarnPack(ROOMS[current], next[0]);
}

// Находки по локациям: подпись видна сразу рядом с предметом и строго вписана в экран.
const placeFindTag = () => { placeItemTag(roomFind); placeItemTag(warnPack); };
function popFind(el, text, plus) {
  const r = el.getBoundingClientRect(), pop = document.createElement('div');
  pop.className = 'find-pop ' + (plus ? 'plus' : 'minus');
  pop.textContent = text;
  document.body.append(pop);
  const pw = pop.offsetWidth, pad = 12;
  const cx = Math.max(pad + pw / 2, Math.min(innerWidth - pad - pw / 2, r.left + r.width / 2));
  pop.style.left = cx + 'px';
  pop.style.top = Math.max(40, Math.min(innerHeight - 40, r.top + r.height / 2)) + 'px';
  setTimeout(() => pop.remove(), 1600);
}
function spawnRoomFind(roomId, id) {
  const list = FINDS[roomId], entry = list && list.find(f => f[0] === id);
  if (!entry) return;
  const [, delta, icon, name, extra] = entry, room = ROOMS[roomId];
  const len = buttLength() * .95, spot = findSpot(room, len);
  if (!spot) return;
  const el = document.createElement('button'), img = new Image(), tag = document.createElement('div');
  el.type = 'button'; el.className = 'afind';
  el.setAttribute('aria-label', name[I18N.lang]);
  el.style.cssText = `left:${spot.x}px;top:${spot.y}px;width:${len}px;height:${len}px;--a:${rnd(-.35, .35).toFixed(2)}rad`;
  img.alt = ''; img.draggable = false;
  img.onerror = () => { img.onerror = null; img.src = findSvgUrl(icon); };
  img.src = `../assets/find-${id}.webp`;
  el.append(img);
  tag.className = 'find-tag';
  tag.textContent = name[I18N.lang];
  let taken = false;
  const take = () => {
    if (taken) return;
    taken = true;
    roomFind = null;
    el.classList.add('taken');
    tag.remove();
    rustle();
    if (!findsGot.includes(id)) findsGot.push(id);
    saveFinds();
    if (extra && extra.scene) {
      showFindScene(extra.scene, extra.ms || 3000, name[I18N.lang]);
    } else if (delta) {
      const prev = count, next = Math.max(0, count + delta), actual = next - prev;
      setCount(next);
      if (actual > 0) congratulate(prev);
      if (actual) document.dispatchEvent(new CustomEvent('butt', { detail: { room: roomId, n: actual } }));
      popFind(el, `${name[I18N.lang]} ${delta > 0 ? '+' + delta : delta}`, delta > 0);
    }
    setTimeout(() => el.remove(), 300);
  };
  el.onpointerdown = e => { if (e.button === 0) { if (isFull() && !drag) tapped = take; else take(); } };
  el.onclick = e => { if (!e.detail) take(); };
  room.el.append(el);
  document.body.append(tag);
  roomFind = { roomId, id, el, tag, name };
  placeFindTag();
}
function checkRoomFinds() {
  if (roomFind || !findsPlan.length) return;
  if (quest || boost || peephole || findScene || finale || toothQuest || packBoost || roach || warnPack) return;
  if (AWARDS.some(a => a[0] === count) || RANKS.some(r => r[0] === count) || $('prize').classList.contains('on')) return;
  const next = findsPlan.find(([roomId, id, at]) => roomId === current && !findsGot.includes(id) && count >= at);
  if (next) spawnRoomFind(next[0], next[1]);
}

function add(room, force = false) {
  if (!force && room.butts.length >= MAX) return;
  const type = nextType();
  if (!type) return;
  const len = buttLength() * type[1] / 450 * rnd(.93, 1.07);
  const spot = findSpot(room, len, null, force);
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
    const prev = count;
    setCount(count + 1);
    congratulate(prev);
    checkCrystals();
    checkTeeth();
    checkRoach();
    checkWarnPacks();
    checkRoomFinds();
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
function congratulate(prev = count - 1) {
  const award = AWARDS.filter(a => a[0] > prev && a[0] <= count).at(-1);
  const rank = RANKS.filter(r => r[0] > prev && r[0] <= count).at(-1);
  if (!award && !rank) return;
  const text = document.createElement('div'), line = (tag, s) => { const e = document.createElement(tag); e.textContent = s; text.append(e); };
  if (award) { line('span', I18N.t('award') + ' ' + award[0]); line('b', award[2][I18N.lang]); }
  if (rank) {
    line(award ? 'span' : 'b', I18N.t('newRank') + ' ' + rank[2][I18N.lang]);
    rankImage.src = `../assets/rank-${rank[1]}.webp`;
    if (award) { text.lastChild.className = 'with'; text.lastChild.prepend(rankImage); }
  }
  if (!window.signedIn && prev < AWARDS[0][0] && count >= AWARDS[0][0]) line('span', I18N.t('keep'));
  const box = $('prize');
  if (award) prizeImage.src = `../assets/award-${award[1]}.webp`;
  box.replaceChildren(award ? prizeImage : rankImage, text);
  box.classList.add('on');
  clearTimeout(prizeTimer);
  prizeTimer = setTimeout(() => { box.classList.remove('on'); setTimeout(preparePrize, 1000); }, 6000);
  if (prev < 19999 && count >= 19999) {
    let seen = false;
    try { seen = !!localStorage.getItem('finale-19999'); } catch {}
    if (!seen) runFinale();
  }
}

const label = b => b.btn.setAttribute('aria-label', I18N.t('butt') + ': ' + b.type[3][I18N.lang]);

function translate() {
  setCount(count);
  for (const r of Object.values(ROOMS)) {
    r.btn.querySelector('span').textContent = r.name[I18N.lang];
    r.butts.forEach(label);
  }
  if (roomFind && roomFind.tag) roomFind.tag.textContent = roomFind.name[I18N.lang];
  if (warnPack && warnPack.tag) warnPack.tag.textContent = warnPack.name[I18N.lang];
  placeFindTag();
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
// Короткий противный квартирный звонок старой хрущёвки при появлении дверного глазка.
function playDoorbell(ctx) {
  const t = ctx.currentTime, dur = .55;
  const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), lfo = ctx.createOscillator(), lfoGain = ctx.createGain();
  const bp = ctx.createBiquadFilter(), out = ctx.createGain();
  o1.type = 'sawtooth'; o1.frequency.setValueAtTime(148, t);
  o2.type = 'square'; o2.frequency.setValueAtTime(302, t);
  lfo.type = 'square'; lfo.frequency.value = 34; lfoGain.gain.value = 26;
  lfo.connect(lfoGain).connect(o2.frequency);
  bp.type = 'bandpass'; bp.frequency.value = 1150; bp.Q.value = 1.4;
  out.gain.setValueAtTime(.001, t);
  out.gain.linearRampToValueAtTime(.32, t + .015);
  out.gain.setValueAtTime(.32, t + dur - .06);
  out.gain.exponentialRampToValueAtTime(.001, t + dur);
  o1.connect(bp); o2.connect(bp); bp.connect(out).connect(ctx.destination);
  o1.start(t); o2.start(t); lfo.start(t);
  o1.stop(t + dur); o2.stop(t + dur); lfo.stop(t + dur);
}
function doorbell() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audio ||= new AC();
  if (audio.state === 'running') return playDoorbell(audio);
  audio.resume().then(() => playDoorbell(audio)).catch(() => {});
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
const plan = () => { due = Date.now() + rnd(MIN_WAIT, MAX_WAIT); };
function tick() {
  if (document.hidden || finale) return;
  const now = Date.now(), left = due - now;
  tickCrystals(now);
  tickTeeth(now);
  tickRoach(now);
  for (const r of Object.values(ROOMS)) { // в закрытых комнатах окурки приходят незаметно, по одному
    if (!r.away || r === ROOMS[current] || now < r.away.at) continue;
    add(r);
    if (--r.away.left > 0) r.away.at = now + rnd(AWAY_GAP_MIN, AWAY_GAP_MAX); else r.away = null;
  }
  if (boost || packBoost) return;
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
  if (toothQuest && ROOMS[id] !== toothQuest.room) failToothQuest(); // не успели начать — зубы исчезают
  if (warnPack && ROOMS[id] !== warnPack.room) { warnPack.el.remove(); warnPack.tag?.remove(); warnPack = null; } // недобранная пачка появится снова
  if (roomFind && id !== roomFind.roomId) { // ушли из комнаты, не тронув находку — откладываем её чуть позже
    roomFind.el.remove();
    roomFind.tag?.remove();
    const slot = findsPlan.find(x => x[0] === roomFind.roomId && x[1] === roomFind.id);
    if (slot) slot[2] = count + FIND_REQUEUE_GAP;
    roomFind = null;
    saveFinds();
  }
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
  checkWarnPacks();
  checkRoomFinds();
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
const relayout = () => { settle(); layout(); placeFindTag(); clearTimeout(rt); rt = setTimeout(() => { Object.values(ROOMS).forEach(refit); placeFindTag(); }, 150); };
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

// Тестовый параметр ?test=<id|scene-*|pack-*|19999> для быстрой проверки находок, пачек, сцен и финала на телефоне.
const testParam = new URLSearchParams(location.search).get('test');
if (testParam) setTimeout(() => {
  if (testParam === '19999') {
    const saved = count;
    count = 19999;
    congratulate(19998);
    count = saved;
    runFinale(true);
  } else if (testParam.startsWith('scene-')) showFindScene(testParam, 3000, testParam);
  else if (testParam.startsWith('pack-')) spawnWarnPack(ROOMS[current], testParam.slice(5));
  else {
    const roomId = Object.keys(FINDS).find(r => FINDS[r].some(f => f[0] === testParam));
    if (roomId) { choose(roomId); spawnRoomFind(roomId, testParam); }
  }
}, 600);
