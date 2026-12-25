'use strict';
// [сколько собрать, картинка, название]. После 100 каждый порог примерно на 15% больше прежнего, после 10000 — через каждую тысячу.
const AWARDS = [
  [10, 'fries', { ru: 'Картошка фри', en: 'French fries' }],
  [30, 'vape', { ru: 'Вейп HQD', en: 'HQD vape' }],
  [50, 'pope', { ru: 'Портрет папы Франциска', en: 'Portrait of Pope Francis' }],
  [75, 'moon', { ru: 'Луна', en: 'The Moon' }],
  [100, 'threads', { ru: 'Threads', en: 'Threads' }],
  [115, 'china', { ru: 'Китайская пепельница', en: 'Chinese ashtray' }],
  [130, 'pelmen', { ru: 'Пельмень', en: 'One dumpling' }],
  [150, 'foot', { ru: 'Фут-фетиш', en: 'Foot fetish' }],
  [175, 'pigeon', { ru: 'Голубь', en: 'Pigeon' }],
  [200, 'iron', { ru: 'Утюг', en: 'Iron' }],
  [230, 'gta', { ru: 'Значок GTA VI', en: 'GTA VI badge' }],
  [265, 'tiktok', { ru: 'TikTok', en: 'TikTok' }],
  [310, 'carpet', { ru: 'Ковёр', en: 'Carpet' }],
  [350, 'chihuahua', { ru: 'Чихуахуа', en: 'Chihuahua' }],
  [400, 'fart', { ru: 'Пердячий пар', en: 'Fart steam' }],
  [460, 'accordion', { ru: 'Аккордеон', en: 'Accordion' }],
  [530, 'samovar', { ru: 'Самовар', en: 'Samovar' }],
  [610, 'cap', { ru: 'Кепка MAGA', en: 'MAGA cap' }],
  [700, 'patch', { ru: 'Нашивка «МОЛИЦЦА»', en: 'MOLITSTSA patch' }],
  [800, 'cube', { ru: 'Пуля в эпоксидке', en: 'Bullet in epoxy' }],
  [950, 'sock', { ru: 'Один носок', en: 'One sock' }],
  [1050, 'machete', { ru: 'Мачете', en: 'Machete' }],
  [1250, 'grinder', { ru: 'Гриндер с Бобом Марли', en: 'Bob Marley grinder' }],
  [1400, 'rainbow', { ru: 'Радуга', en: 'Rainbow' }],
  [1650, 'beer', { ru: 'Балтика 9', en: 'Baltika 9' }],
  [1850, 'plato', { ru: 'Бюст Платона', en: 'Bust of Plato' }],
  [2200, 'sixseven', { ru: 'Жест 67', en: '67 gesture' }],
  [2500, 'fridge', { ru: 'Холодильник с головой', en: 'Fridge with a head' }],
  [2800, 'eye', { ru: 'Налитый кровью глаз', en: 'Bloodshot eye' }],
  [3300, 'boots', { ru: 'New Rock boots', en: 'New Rock boots' }],
  [3800, 'synth', { ru: 'Синтезатор', en: 'Synthesizer' }],
  [4300, 'pinhead', { ru: 'Пинхэд', en: 'Pinhead' }],
  [5000, 'gzhel', { ru: 'Мужчина в гжели', en: 'Man in Gzhel' }],
  [5700, 'flour', { ru: 'Зиплок с мукой', en: 'Ziplock of flour' }],
  [6600, 'whale', { ru: 'Кашалот', en: 'Sperm whale' }],
  [7600, 'leica', { ru: 'Leica M6', en: 'Leica M6' }],
  [8700, 'vpn', { ru: 'VPN', en: 'VPN' }],
  [10000, 'sun', { ru: 'Солнце в балаклаве', en: 'Sun in a balaclava' }],
  [11000, 'mic', { ru: 'Стендап-микрофон', en: 'Stand-up microphone' }],
  [12000, 'metro', { ru: 'Табличка «Китай-город»', en: 'Kitay-gorod street sign' }],
  [13000, 'goths', { ru: 'Два нефора: он и она', en: 'Two alts: him and her' }],
  [14000, 'olivier', { ru: 'Оливье', en: 'Olivier salad' }],
  [15000, 'braces', { ru: 'Зубы с брекетами', en: 'Teeth with braces' }],
  [16000, 'plug', { ru: 'Хромированная анальная пробка', en: 'Chrome butt plug' }],
  [17000, 'chimes', { ru: 'Кремлёвские куранты', en: 'Kremlin chimes' }],
  [18000, 'tattoo', { ru: 'Хэндпоук-тату Big Diks 4ever', en: 'Big Diks 4ever hand-poke tattoo' }],
  [19000, 'robot', { ru: 'Пьяный робот', en: 'Drunk robot' }],
  [19999, 'burger', { ru: 'Бургер с рыльцем', en: 'Pig snout burger' }],
];
const RANKS = [
  [50, 'tyapka', { ru: 'Тяпка', en: 'Tyapka' }],
  [100, 'lyapka', { ru: 'Ляпка', en: 'Lyapka' }],
  [300, 'faska', { ru: 'Фаска', en: 'Faska' }],
  [600, 'khapka', { ru: 'Хапка', en: 'Khapka' }],
  [1000, 'pyatka', { ru: 'Пятка', en: 'Pyatka' }],
  [2000, 'bychok', { ru: 'Бычок', en: 'Bychok' }],
  [3500, 'chinarik', { ru: 'Чинарик', en: 'Chinarik' }],
  [5000, 'nozhka', { ru: 'Козья ножка', en: 'Kozya Nozhka' }],
  [10000, 'chinovnik', { ru: 'Чиновник', en: 'Chinovnik' }],
  [20000, 'daddy', { ru: 'Дэдди', en: 'Daddy' }],
];
const PACKS = [
  ['throat', { ru: 'Рак горла', en: 'Throat cancer' }],
  ['emphysema', { ru: 'Эмфизема', en: 'Emphysema' }],
  ['periodontitis', { ru: 'Пародонтоз', en: 'Periodontitis' }],
  ['impotence', { ru: 'Импотенция', en: 'Impotence' }],
  ['blasphemy', { ru: 'Святотатство', en: 'Blasphemy' }],
  ['amputation', { ru: 'Ампутация', en: 'Amputation' }],
  ['stillbirth', { ru: 'Мертворождение', en: 'Stillbirth' }],
  ['premature', { ru: 'Недоношенность', en: 'Premature birth' }],
  ['addiction', { ru: 'Зависимость', en: 'Addiction' }],
  ['aging', { ru: 'Преждевременное старение', en: 'Premature aging' }],
  ['suffering', { ru: 'Страдание', en: 'Suffering' }],
  ['psychiatry', { ru: 'Психиатрия', en: 'Psychiatry' }],
  ['danger', { ru: 'Опасность', en: 'Danger' }],
  ['selfdestruction', { ru: 'Самоуничтожение', en: 'Self-destruction' }],
  ['heartattack', { ru: 'Инфаркт', en: 'Heart attack' }],
  ['stroke', { ru: 'Инсульт', en: 'Stroke' }],
  ['lungcancer', { ru: 'Рак лёгких', en: 'Lung cancer' }],
  ['pidor', { ru: 'Пидор', en: 'Pidor' }],
  ['copd', { ru: 'Хроническая болезнь лёгких', en: 'Chronic lung disease' }],
  ['infertility', { ru: 'Бесплодие', en: 'Infertility' }],
];
// Находки по локациям: [id, delta, запасной эмодзи, название, доп.эффект?].
const FINDS = {
  living: [],
  kitchen: [],
  bath: [
    ['mold-lenin', -70, '🦠', { ru: 'Чёрная плесень в форме Ленина', en: 'Black mold shaped like Lenin' }],
    ['thermometer', 10, '🌡️', { ru: 'Разбитый градусник с каплями ртути', en: 'Broken thermometer with mercury drops' }],
    ['spider', 100, '🕷️', { ru: 'Паукан', en: 'Big spider' }],
    ['broken-rib', 500, '🦴', { ru: 'Перелом ребра', en: 'Broken rib' }],
    ['old-weed', -420, '🌿', { ru: 'Остатки очень старой травки', en: 'Remains of very old weed' }],
    ['razor', 200, '🪒', { ru: 'Ржавая опасная бритва', en: 'Rusty straight razor' }],
    ['soap-floor', 25, '🧼', { ru: 'Мыло на полу', en: 'Soap on the floor' }],
    ['soap-sink', -25, '🫧', { ru: 'Мыло на раковине', en: 'Soap on the sink' }],
    ['iphone', 0, '📱', { ru: 'Айфон', en: 'iPhone' }, { scene: 'scene-iphone', ms: 3000 }],
    ['stockings', -50, '🧦', { ru: 'Пара женских чулок', en: 'Pair of women’s stockings' }],
    ['dyk-pyk', 69, '💨', { ru: 'Дык-пык', en: 'Dyk-pyk' }],
    ['epstein-files', -1000, '📁', { ru: 'Файлы Эпштейна', en: 'Epstein files' }],
    ['old-baby', 500, '👶', { ru: 'Старый ребёнок', en: 'Old baby' }],
    ['biomaterials', 150, '🧪', { ru: 'Биоматериалы', en: 'Biomaterials' }],
    ['lighter', 10, '🔥', { ru: 'Зажигалка', en: 'Lighter' }],
    ['vaseline', 25, '🧴', { ru: 'Вазелин', en: 'Vaseline' }],
    ['naloxone', 0, '💉', { ru: 'Налоксон', en: 'Naloxone' }, { scene: 'scene-naloxone', ms: 3000 }],
    ['red-wine', 150, '🍷', { ru: 'Бокал красного вина', en: 'Glass of red wine' }],
    ['vibrator', 5, '⚡', { ru: 'Вибратор', en: 'Vibrator' }],
    ['bath-eye', -50, '👁️', { ru: 'Человеческий глаз', en: 'Human eye' }],
  ],
  bedroom: [],
  asphalt: [
    ['beer-can', 100, '🥫', { ru: 'Пустая банка из-под пива', en: 'Empty beer can' }],
    ['nose', 2, '👃', { ru: 'Человеческий нос', en: 'Human nose' }],
    ['condom', 30, '🎈', { ru: 'Растянутый презерватив', en: 'Stretched condom' }],
    ['sparrow', -20, '🐦', { ru: 'Воробей на спине', en: 'Sparrow on its back' }],
    ['glove', 300, '🧤', { ru: 'Старая рваная перчатка', en: 'Old torn glove' }],
    ['gum', -5, '🫧', { ru: 'Жёваная розовая жвачка', en: 'Chewed pink gum' }],
    ['ziplock', 200, '📦', { ru: 'Зиплок с мукой (блок Marlboro Red)', en: 'Ziplock of flour (Marlboro Red carton)' }],
    ['ticket', 100, '✈️', { ru: 'Авиабилет в Геленджик', en: 'Flight ticket to Gelendzhik' }],
    ['finger', -75, '☝️', { ru: 'Человеческий палец', en: 'Human finger' }],
    ['ring', -100, '💍', { ru: 'Обручальное золотое кольцо', en: 'Gold wedding ring' }],
    ['pacifier', 25, '🍼', { ru: 'Соска', en: 'Pacifier' }],
    ['stalin-stamp', 67, '📮', { ru: 'Марка со Сталиным', en: 'Stalin postage stamp' }],
    ['dollar-chain', -100, '💲', { ru: 'Серебряная цепочка со знаком доллара в стразах', en: 'Rhinestone dollar silver chain' }],
    ['cigar', 500, '🚬', { ru: 'Окурок сигары', en: 'Cigar stub' }],
    ['potato', 25, '🥔', { ru: 'Картофелина в мундире', en: 'Jacket potato' }],
    ['straw', -25, '🥤', { ru: 'Трубочка от лимонада', en: 'Lemonade straw' }],
    ['eye', -3, '👁️', { ru: 'Человеческий глаз в глазнице', en: 'Human eye in socket' }],
    ['goldfish', 50, '🐠', { ru: 'Золотая рыбка', en: 'Goldfish' }],
    ['mendeleev', 40, '🖼️', { ru: 'Портрет Менделеева', en: 'Portrait of Mendeleev' }],
  ],
};
const rankOf = n => RANKS.filter(r => r[0] <= n).pop();

function findSvgUrl(icon) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#f6f0e3" stroke="#2e2923" stroke-width="4"/><text x="50" y="66" text-anchor="middle" font-size="48">${icon}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

// Запасная векторная картинка пачки с предупреждением, пока в assets нет pack-<id>.webp.
function packSvgUrl(title) {
  const words = title.toUpperCase().split(/\s+/), lines = [];
  for (const w of words) {
    if (!lines.length || (lines.at(-1) + ' ' + w).length > 13) lines.push(w);
    else lines[lines.length - 1] += ' ' + w;
  }
  const size = lines.some(l => l.length > 12) ? 7.2 : lines.length > 2 ? 8.2 : 9.4;
  const startY = 82 - (lines.length - 1) * (size * .62);
  const text = lines.map((l, i) => `<text x="45" y="${(startY + i * size * 1.24).toFixed(1)}" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="${size}" fill="#111">${l}</text>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 130"><rect x="3" y="3" width="84" height="124" rx="7" fill="#ece6d8" stroke="#2e2923" stroke-width="3"/><path d="M5 34H85" stroke="#2e2923" stroke-width="2"/><rect x="10" y="10" width="70" height="17" rx="3" fill="#2e2923"/><text x="45" y="22" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="9" fill="#f6f0e3" letter-spacing="1.4">BUTTS</text><rect x="10" y="42" width="70" height="76" rx="2" fill="#fff" stroke="#111" stroke-width="4"/><rect x="16" y="48" width="58" height="13" fill="#111"/><text x="45" y="57.5" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="7" fill="#fff" letter-spacing=".7">КУРЕНИЕ УБИВАЕТ</text>${text}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
