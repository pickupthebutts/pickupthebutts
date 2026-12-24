'use strict';
// Общее для всех страниц: язык и кнопка личного кабинета.
const I18N = (() => {
  const TEXT = {
    ru: { title: 'Собери окурки', account: 'Личный кабинет', soon: 'Кабинет пока не работает. Вход появится позже.', close: 'Закрыть', feedback: 'Обратная связь', awards: 'Награды', award: 'Награда за', packs: 'Пачки сигарет', rank: 'Рэнк', ranks: 'Рэнки', stats: 'Статистика', newRank: 'Новый рэнк:', noRank: 'пока нет', left: 'осталось', keep: 'Войдите, чтобы сохранить', play: 'В игру', logout: 'Выйти из аккаунта', guest: 'Войдите, чтобы видеть свой счёт.', signin: 'Войти', living: 'Гостиная', kitchen: 'Кухня', bath: 'Ванная', bedroom: 'Спальня', asphalt: 'Асфальт',
          lang: 'Язык', collected: 'Собрано', floor: 'Пол с окурками', places: 'Выбор места', full: 'На весь экран', exit: 'Выйти из полноэкранного режима', butt: 'Окурок' },
    en: { title: 'Pick Up the Butts', account: 'My account', soon: 'Accounts aren’t available yet. Sign-in will be added later.', close: 'Close', feedback: 'Feedback', awards: 'Awards', award: 'Award for', packs: 'Cigarette packs', rank: 'Rank', ranks: 'Ranks', stats: 'Stats', newRank: 'New rank:', noRank: 'none yet', left: 'in', keep: 'Sign in to keep it', play: 'Play', logout: 'Sign out', guest: 'Sign in to see your score.', signin: 'Sign in', living: 'Living room', kitchen: 'Kitchen', bath: 'Bathroom', bedroom: 'Bedroom', asphalt: 'Asphalt',
          lang: 'Language', collected: 'Collected', floor: 'Floor with cigarette butts', places: 'Choose a place', full: 'Full screen', exit: 'Exit full screen', butt: 'Cigarette butt' },
  };
  const listeners = [];
  let saved;
  try { saved = localStorage.getItem('lang'); } catch {}
  const api = {
    lang: TEXT[saved] ? saved : (navigator.language || '').toLowerCase().startsWith('ru') ? 'ru' : 'en',
    t: key => TEXT[api.lang][key],
    onChange(fn) { listeners.push(fn); fn(); },
    set(lang) {
      api.lang = lang;
      try { localStorage.setItem('lang', lang); } catch {}
      apply();
    },
  };
  function apply() {
    document.documentElement.lang = api.lang;
    document.title = api.t('title');
    document.querySelectorAll('[data-t]').forEach(e => { e.textContent = api.t(e.dataset.t); });
    document.querySelectorAll('[data-aria]').forEach(e => e.setAttribute('aria-label', api.t(e.dataset.aria)));
    document.querySelectorAll('[data-lang]').forEach(e => e.setAttribute('aria-pressed', e.dataset.lang === api.lang));
    listeners.forEach(fn => fn());
  }
  document.querySelectorAll('[data-lang]').forEach(e => { e.onclick = () => api.set(e.dataset.lang); });
  apply();
  return api;
})();

// Личный кабинет подключим позже, пока кнопка открывает пояснение.
document.getElementById('account').onclick = () => document.getElementById('cabinet').showModal();
