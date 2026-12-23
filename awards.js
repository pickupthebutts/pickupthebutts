'use strict';
// [сколько собрать, картинка, название]
const AWARDS = [
  [10, 'fries', { ru: 'Картошка фри', en: 'French fries' }],
  [30, 'vape', { ru: 'Вейп HQD', en: 'HQD vape' }],
  [50, 'pope', { ru: 'Портрет папы Франциска', en: 'Portrait of Pope Francis' }],
  [75, 'moon', { ru: 'Луна', en: 'The Moon' }],
  [100, 'pelmen', { ru: 'Пельмень', en: 'One dumpling' }],
  [150, 'pigeon', { ru: 'Голубь', en: 'Pigeon' }],
  [200, 'iron', { ru: 'Утюг', en: 'Iron' }],
  [300, 'carpet', { ru: 'Ковёр', en: 'Carpet' }],
  [400, 'accordion', { ru: 'Аккордеон', en: 'Accordion' }],
  [500, 'samovar', { ru: 'Самовар', en: 'Samovar' }],
  [700, 'sock', { ru: 'Один носок', en: 'One sock' }],
  [1000, 'ashtray', { ru: 'Пепельница', en: 'Ashtray' }],
  [1500, 'watermelon', { ru: 'Арбуз', en: 'Watermelon' }],
  [2000, 'fridge', { ru: 'Холодильник', en: 'Fridge' }],
  [3000, 'piano', { ru: 'Рояль', en: 'Grand piano' }],
  [5000, 'whale', { ru: 'Кашалот', en: 'Sperm whale' }],
  [7500, 'lighthouse', { ru: 'Маяк', en: 'Lighthouse' }],
  [10000, 'sun', { ru: 'Солнце', en: 'The Sun' }],
];
const RANKS = [
  [50, { ru: 'Тяпка', en: 'Tyapka' }],
  [100, { ru: 'Ляпка', en: 'Lyapka' }],
  [300, { ru: 'Фаска', en: 'Faska' }],
  [600, { ru: 'Втулка', en: 'Vtulka' }],
  [1000, { ru: 'Шпонка', en: 'Shponka' }],
  [2000, { ru: 'Заглушка', en: 'Zaglushka' }],
  [3500, { ru: 'Муфта', en: 'Mufta' }],
  [5000, { ru: 'Лебёдка', en: 'Lebyodka' }],
  [10000, { ru: 'Дрезина', en: 'Drezina' }],
];
const rankOf = n => RANKS.filter(r => r[0] <= n).pop();
