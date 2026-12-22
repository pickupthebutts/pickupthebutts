'use strict';
// Темп: 4 окурка на старте, дальше по одному каждые 4–9 секунд.
const START = 4, MIN_WAIT = 4000, MAX_WAIT = 9000;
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

const $ = id => document.getElementById(id);
const view = $('view'), stage = $('stage'), nav = $('rooms');
const rnd = (a, b) => a + Math.random() * (b - a);
let current, count = 0, scale = 1, turned = false, vw = 0, vh = 0, topY = 0, ox = 0, oy = 0, bag = [], timer;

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

function fits(room, x, y, a, len, self) {
  const pad = 20 / scale, ui = [$('count'), nav].map(e => e.getBoundingClientRect());
  const pts = spine(x, y, a, len);
  for (const [px, py] of pts) {
    const [sx, sy] = toScreen(px, py);
    if (sx < 20 || sy < 20 || sx > vw - 20 || sy > vh - 20) return false;
    if (ui.some(r => sx > r.left - 22 && sx < r.right + 22 && sy > r.top - topY - 22 && sy < r.bottom - topY + 22)) return false;
    if (room.blocks.some(b => px > b[0] - pad && px < b[2] + pad && py > b[1] - pad && py < b[3] + pad)) return false;
  }
  return room.butts.every(o => o === self || spine(o.x, o.y, o.a, o.len).every(p => pts.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > pad * 2)));
}

function findSpot(room, len, self) {
  for (let i = 0; i < 400; i++) {
    const x = rnd(0, W), y = rnd(0, H), a = rnd(0, Math.PI * 2);
    if (fits(room, x, y, a, len, self)) return { x, y, a };
  }
}

// Набор перемешивается целиком: виды не повторяются, пока не выпадут все.
function nextType() {
  if (!bag.length) {
    bag = TYPES.slice();
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [bag[i], bag[j]] = [bag[j], bag[i]]; }
  }
  return bag.pop();
}

function place(b) {
  b.el.style.left = b.x + 'px'; b.el.style.top = b.y + 'px';
  b.btn.style.setProperty('--a', b.a + 'rad');
  b.btn.style.padding = 12 / scale + 'px';
  b.btn.style.width = b.len + 24 / scale + 'px';
  b.btn.style.height = b.len * b.type[2] / b.type[1] + 24 / scale + 'px';
}

function add(room) {
  const type = nextType(), len = buttLength() * type[1] / 450 * rnd(.93, 1.07);
  const spot = findSpot(room, len);
  if (!spot) { bag.push(type); return; } // пол заполнен — ждём, пока освободится место
  const el = document.createElement('div'), btn = document.createElement('button');
  el.className = 'butt'; btn.type = 'button';
  btn.innerHTML = `<img src="../assets/${type[0]}.webp" alt="" draggable="false">`;
  btn.style.setProperty('--f', Math.random() < .5 ? -1 : 1);
  const b = { type, len, el, btn, ...spot };
  btn.onclick = () => {
    if (!room.butts.includes(b)) return;
    room.butts.splice(room.butts.indexOf(b), 1);
    btn.disabled = true;
    el.classList.add('gone');
    $('n').textContent = ++count;
    setTimeout(() => el.remove(), 1100);
  };
  el.append(btn); room.el.append(el); room.butts.push(b); label(b); place(b);
}

const label = b => b.btn.setAttribute('aria-label', I18N.t('butt') + ': ' + b.type[3][I18N.lang]);

function translate() {
  for (const r of Object.values(ROOMS)) {
    r.btn.querySelector('span').textContent = r.name[I18N.lang];
    r.butts.forEach(label);
  }
}

function tick() {
  timer = setTimeout(() => { add(ROOMS[current]); tick(); }, rnd(MIN_WAIT, MAX_WAIT));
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
  current = id;
  for (const [k, r] of Object.entries(ROOMS)) {
    r.el.classList.toggle('on', k === id);
    r.btn.setAttribute('aria-pressed', k === id);
  }
  const room = ROOMS[id];
  if (!room.seen) { room.seen = true; for (let i = 0; i < START; i++) add(room); }
  clearTimeout(timer); tick();
}

for (const t of TYPES) new Image().src = `../assets/${t[0]}.webp`;
I18N.onChange(translate);
layout();
choose('living');
let rt;
addEventListener('resize', () => { layout(); clearTimeout(rt); rt = setTimeout(() => Object.values(ROOMS).forEach(refit), 150); });
