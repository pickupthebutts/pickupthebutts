// Вход и счёт игрока. Устроено как в игре Kameralog о живописи: Firebase, вход через Google или по почте, кабинет отдельной страницей.
// Эти настройки не секретны: доступ к данным ограничивают правила в firestore.rules.
const FIREBASE = {
  apiKey: 'AIzaSyBeYMVU0Xt3Vf3sTtSfXzSakPb7RUqFfvU',
  authDomain: 'pickupthebutts-354bf.firebaseapp.com',
  projectId: 'pickupthebutts-354bf',
  storageBucket: 'pickupthebutts-354bf.firebasestorage.app',
  messagingSenderId: '571322404695',
  appId: '1:571322404695:web:b7c7c12ba5d81a4192b812',
};
const SDK = 'https://www.gstatic.com/firebasejs/12.0.0/firebase-';
const ROOMS = ['living', 'kitchen', 'bath', 'bedroom', 'asphalt'];

const TEXT = {
  ru: {
    signin: 'Войти', signup: 'Создать аккаунт', google: 'Войти через Google', or: 'Или по почте', email: 'Электронная почта', password: 'Пароль', repeat: 'Повтор пароля',
    have: 'У меня уже есть аккаунт', forgot: 'Забыли пароль?', hint: 'Придумайте отдельный пароль, не от почтового ящика. Играть можно и без входа.',
    mismatch: 'Пароли не совпадают.', short: 'Нужен пароль не короче 8 символов.', needEmail: 'Сначала введите адрес почты.',
    resetSent: 'Если такой аккаунт есть, придёт письмо со ссылкой. Проверьте и папку «Спам».', failed: 'Не получилось. Попробуйте позже.', offline: 'Сервис входа сейчас недоступен. Играть можно и без входа.',
    'auth/invalid-credential': 'Почта или пароль не подходят.', 'auth/invalid-email': 'Проверьте адрес почты.', 'auth/email-already-in-use': 'Аккаунт с этой почтой уже есть. Войдите или восстановите пароль.',
    'auth/weak-password': 'Слишком простой пароль.', 'auth/too-many-requests': 'Слишком много попыток. Попробуйте позже.', 'auth/popup-blocked': 'Браузер заблокировал окно Google. Разрешите всплывающие окна.',
    'auth/popup-closed-by-user': 'Вход через Google отменён.', 'auth/network-request-failed': 'Нет связи с сервисом входа.', 'auth/unauthorized-domain': 'Адрес сайта не разрешён в настройках Firebase.', 'auth/operation-not-allowed': 'Этот способ входа не включён в Firebase.',
  },
  en: {
    signin: 'Sign in', signup: 'Create account', google: 'Sign in with Google', or: 'Or use email', email: 'Email', password: 'Password', repeat: 'Repeat password',
    have: 'I already have an account', forgot: 'Forgot password?', hint: 'Choose a separate password, not the one for your mailbox. You can also play without signing in.',
    mismatch: 'Passwords don’t match.', short: 'Use at least 8 characters.', needEmail: 'Enter your email first.',
    resetSent: 'If that account exists, a reset link is on its way. Check your spam folder too.', failed: 'That didn’t work. Try again later.', offline: 'Sign-in is unavailable right now. You can still play.',
    'auth/invalid-credential': 'Wrong email or password.', 'auth/invalid-email': 'Check the email address.', 'auth/email-already-in-use': 'This email already has an account. Sign in or reset the password.',
    'auth/weak-password': 'That password is too weak.', 'auth/too-many-requests': 'Too many attempts. Try again later.', 'auth/popup-blocked': 'The browser blocked the Google window. Allow pop-ups.',
    'auth/popup-closed-by-user': 'Google sign-in was cancelled.', 'auth/network-request-failed': 'Can’t reach the sign-in service.', 'auth/unauthorized-domain': 'This site isn’t allowed in the Firebase settings.', 'auth/operation-not-allowed': 'This sign-in method isn’t enabled in Firebase.',
  },
};
const t = key => TEXT[I18N.lang][key];

document.getElementById('enter')?.addEventListener('click', () => document.getElementById('account').click());
if (FIREBASE) start();

async function start() {
  const $ = id => document.getElementById(id);
  const button = $('account'), dialog = $('cabinet'), page = $('profile');
  let user, ready = false, registration = false, said = '', busy = false;

  // Окно входа
  dialog.querySelector('[data-t=soon]').outerHTML = `<div id="signin">
    <button type="button" id="google" class="wide" data-a="google"></button>
    <p data-a="or"></p>
    <form id="mailform"><label><span data-a="email"></span><input id="email" type="email" autocomplete="email" maxlength="254" required></label>
      <label><span data-a="password"></span><input id="password" type="password" autocomplete="current-password" required></label>
      <label id="again" hidden><span data-a="repeat"></span><input id="repeat" type="password" autocomplete="new-password"></label>
      <p id="said" role="status"></p>
      <button id="submit" class="wide"></button></form>
    <div class="links"><button type="button" id="mode"></button><button type="button" id="forgot" data-a="forgot"></button></div>
    <p data-a="hint"></p></div>`;
  $('mailform').onsubmit = e => e.preventDefault(); // пока сервис входа не загрузился
  const say = key => { said = key; $('said').textContent = key ? t(key) || t('failed') : ''; };

  function draw() {
    dialog.querySelectorAll('[data-a]').forEach(e => { e.textContent = t(e.dataset.a); });
    $('submit').textContent = t(registration ? 'signup' : 'signin');
    $('mode').textContent = t(registration ? 'have' : 'signup');
    $('cab-h').textContent = t(registration ? 'signup' : 'signin');
    const name = user ? I18N.t('account') : t('signin');
    button.querySelector('span').textContent = name;
    button.setAttribute('aria-label', name);
    say(said);
    if (page) drawPage();
  }
  button.onclick = () => {
    if (!user) dialog.showModal();
    else if (!page) location.href = new URL('./cabinet/index.html', import.meta.url).href;
  };
  $('mode').onclick = () => {
    registration = !registration;
    $('again').hidden = !registration;
    $('repeat').required = registration;
    $('password').autocomplete = registration ? 'new-password' : 'current-password';
    said = '';
    draw();
  };

  // Счёт. Каждое устройство хранит только свои числа и отправляет их целиком, поэтому повторная отправка ничего не удваивает.
  const guest = {}, memory = {};
  let own = {}, others = {}, cloud, stop, dirty = false, sending = false;
  const sum = o => ROOMS.reduce((s, r) => s + (o[r] || 0), 0);
  const total = () => sum(own) + Object.values(others).reduce((s, o) => s + sum(o), 0);
  const read = key => { try { return localStorage.getItem(key) ?? memory[key]; } catch { return memory[key]; } };
  const write = (key, value) => { memory[key] = value; try { localStorage.setItem(key, value); } catch {} };
  const device = () => { let id = read('device'); if (!id) write('device', id = Array.from(crypto.getRandomValues(new Uint8Array(12)), n => n.toString(16).padStart(2, '0')).join('')); return id; };
  const recall = key => { try { return JSON.parse(read(key)); } catch { return null; } };
  const load = () => { try { return JSON.parse(read('score.' + user.uid)) || {}; } catch { return {}; } };
  const show = () => { document.dispatchEvent(new CustomEvent('score', { detail: user ? total() : sum(guest) })); if (page) drawPage(); };
  function count(room, n = 1) {
    if (!user) { guest[room] = Math.max(0, (guest[room] || 0) + n); return; }
    own = load(); // вдруг игра открыта в двух вкладках
    own[room] = Math.max(0, (own[room] || 0) + n);
    write('score.' + user.uid, JSON.stringify(own));
    dirty = true;
  }
  document.addEventListener('butt', e => typeof e.detail === 'string' ? count(e.detail) : count(e.detail.room, e.detail.n));

  // Сервис входа отвечает не сразу. До ответа показываем того, кто был здесь в прошлый раз, а не «Войдите».
  user = recall('player') || undefined;
  if (user) { own = load(); others = recall('others.' + user.uid) || {}; window.signedIn = true; }

  // Карточка увеличения награды, находки, рэнка или пачки по тапу в личном кабинете.
  if (page) {
    const closeZoom = () => document.getElementById('card-zoom')?.remove();
    page.addEventListener('click', e => {
      const li = e.target.closest('#awards li, #ranks li, .finds li, #packs li');
      if (!li || li.classList.contains('locked') || li.classList.contains('next-rank') || li.classList.contains('finds-empty')) return;
      const img = li.querySelector('img'), b = li.querySelector('b'), span = li.querySelector('span');
      if (!img) return;
      closeZoom();
      const wrap = document.createElement('div'), box = document.createElement('div'), big = new Image(), title = document.createElement('b');
      wrap.id = 'card-zoom';
      box.className = 'cz-box';
      big.src = img.src; big.alt = b ? b.textContent : '';
      title.textContent = b ? b.textContent : '';
      box.append(big, title);
      if (span && span.textContent) {
        const sub = document.createElement('span');
        sub.className = span.className;
        sub.textContent = span.textContent;
        box.append(sub);
      }
      wrap.append(box);
      wrap.onclick = closeZoom;
      document.body.append(wrap);
    });
    addEventListener('keydown', e => { if (e.key === 'Escape') closeZoom(); });
  }

  function drawPage() {
    $('guest').hidden = !!user || !ready; $('member').hidden = !user; $('logout').disabled = !ready;
    if (!user) return;
    const n = total();
    $('who').textContent = user.displayName || user.email || '';
    drawFinds();
    drawStats();
    drawRanks(n);
    drawPacks();
    drawAwards(n);
    $('total').textContent = n.toLocaleString(I18N.lang);
    for (const r of ROOMS) $('n-' + r).textContent = ((own[r] || 0) + Object.values(others).reduce((s, o) => s + (o[r] || 0), 0)).toLocaleString(I18N.lang);
  }
  function collectedFinds() {
    const got = new Set(recall('finds-got') || []);
    const left = recall('asphalt-finds-left');
    if (Array.isArray(left) && !got.size && typeof FINDS !== 'undefined') {
      const leftSet = new Set(left);
      for (const [id] of FINDS.asphalt) if (!leftSet.has(id)) got.add(id);
    }
    return got;
  }
  function drawStats() {
    const box = $('stats');
    if (!box) return;
    const lang = I18N.lang;
    const s = recall('stats') || {};
    const findsCount = collectedFinds().size;
    const totalFinds = typeof FINDS !== 'undefined' ? Object.values(FINDS).reduce((a, l) => a + l.length, 0) : 0;
    const rows = [
      [lang === 'ru' ? 'Собрано кристаллов' : 'Crystals collected', (s.crystals || 0).toLocaleString(lang)],
      [lang === 'ru' ? 'Собрано выбитых зубов' : 'Teeth collected', (s.teeth || 0).toLocaleString(lang)],
      [lang === 'ru' ? 'Попаданий по таракану' : 'Cockroach hits', (s.roachHits || 0).toLocaleString(lang)],
      [lang === 'ru' ? 'Собрано пачек Winston (+20)' : 'Winston packs collected (+20)', (s.packsBonus || 0).toLocaleString(lang)],
      [lang === 'ru' ? 'Собрано горок окурков (+10)' : 'Butt piles collected (+10)', (s.piles || 0).toLocaleString(lang)],
      [lang === 'ru' ? 'Найдено находок' : 'Finds discovered', `${findsCount} / ${totalFinds}`],
    ];
    box.replaceChildren(...rows.map(([label, val]) => {
      const li = document.createElement('li'), span = document.createElement('span'), b = document.createElement('b');
      span.textContent = label;
      b.textContent = val;
      li.append(span, b);
      return li;
    }));
  }
  function drawRanks(n) {
    const box = $('ranks');
    if (!box) return;
    const lang = I18N.lang;
    const nextRank = RANKS.find(r => r[0] > n);
    $('got-ranks').textContent = `${RANKS.filter(r => r[0] <= n).length} / ${RANKS.length}`;
    box.replaceChildren(...RANKS.map(([need, id, name]) => {
      const li = document.createElement('li'), img = new Image(), b = document.createElement('b'), small = document.createElement('span');
      const isNext = nextRank && nextRank[0] === need;
      const locked = need > n;
      const secret = id === 'daddy' && locked;
      img.src = new URL(`./assets/rank-${id}.webp`, import.meta.url).href;
      img.alt = ''; img.loading = 'lazy';
      li.classList.toggle('locked', locked && !isNext);
      li.classList.toggle('next-rank', !!isNext);
      b.textContent = secret ? '???' : (!locked || isNext) ? name[lang] : '?';
      small.textContent = isNext ? `${lang === 'ru' ? 'Следующий' : 'Next'} · ${need.toLocaleString(lang)}` : need.toLocaleString(lang);
      li.append(img, b, small);
      return li;
    }));
  }
  function drawFinds() {
    if (typeof FINDS === 'undefined') return;
    const lang = I18N.lang;
    const got = collectedFinds();
    for (const r of ROOMS) {
      const box = $('finds-' + r);
      if (!box) continue;
      const list = FINDS[r] || [];
      if (!list.length) {
        const li = document.createElement('li');
        li.className = 'finds-empty';
        li.textContent = lang === 'ru' ? 'Находки скоро появятся' : 'Finds coming soon';
        box.replaceChildren(li);
        continue;
      }
      box.replaceChildren(...list.map(([id, delta, icon, name]) => {
        const li = document.createElement('li'), img = new Image(), b = document.createElement('b');
        const has = got.has(id);
        img.alt = ''; img.loading = 'lazy';
        img.onerror = () => { img.onerror = null; img.src = findSvgUrl(icon); };
        img.src = new URL(`./assets/find-${id}.webp`, import.meta.url).href;
        li.classList.toggle('locked', !has);
        b.textContent = has ? name[lang] : '?';
        li.append(img, b);
        if (has && delta) {
          const val = document.createElement('span');
          val.className = delta > 0 ? 'plus' : 'minus';
          val.textContent = delta > 0 ? '+' + delta : String(delta);
          li.append(val);
        }
        return li;
      }));
    }
  }
  function drawPacks() {
    const box = $('packs');
    if (!box || typeof PACKS === 'undefined') return;
    const lang = I18N.lang;
    const got = new Set(recall('packs-got') || []);
    $('got-packs').textContent = `${got.size} / ${PACKS.length}`;
    box.replaceChildren(...PACKS.map(([id, name]) => {
      const li = document.createElement('li'), img = new Image(), b = document.createElement('b');
      const has = got.has(id);
      img.alt = ''; img.loading = 'lazy';
      img.onerror = () => { img.onerror = null; img.src = packSvgUrl(name[lang]); };
      img.src = new URL(`./assets/pack-${id}.webp`, import.meta.url).href;
      li.classList.toggle('locked', !has);
      b.textContent = has ? name[lang] : '?';
      li.append(img, b);
      return li;
    }));
  }
  function drawAwards(n) {
    const rank = rankOf(n), next = RANKS.find(r => r[0] > n), lang = I18N.lang;
    $('rank').textContent = rank ? rank[2][lang] : I18N.t('noRank');
    $('rank-pic').hidden = !rank;
    if (rank) $('rank-pic').src = new URL(`./assets/rank-${rank[1]}.webp`, import.meta.url).href;
    $('next').textContent = next ? `${next[1] === 'daddy' ? '???' : next[2][lang]}: ${I18N.t('left')} ${(next[0] - n).toLocaleString(lang)}` : '';
    $('got').textContent = `${AWARDS.filter(a => a[0] <= n).length} / ${AWARDS.length}`;
    $('awards').replaceChildren(...AWARDS.map(([need, id, name]) => {
      const li = document.createElement('li'), img = new Image(), b = document.createElement('b'), small = document.createElement('span');
      img.src = new URL(`./assets/award-${id}.webp`, import.meta.url).href;
      img.alt = ''; img.loading = 'lazy';
      li.classList.toggle('locked', need > n);
      b.textContent = need > n ? '?' : name[lang];
      small.textContent = need.toLocaleString(lang);
      li.append(img, b, small);
      return li;
    }));
  }
  I18N.onChange(draw);
  if (user) show();

  let A, F, auth, db;
  try {
    const [App, AuthSdk, StoreSdk] = await Promise.all(['app', 'auth', 'firestore'].map(n => import(`${SDK}${n}.js`)));
    A = AuthSdk; F = StoreSdk;
    const app = App.initializeApp(FIREBASE);
    auth = A.initializeAuth(app, { persistence: [A.browserLocalPersistence, A.indexedDBLocalPersistence], popupRedirectResolver: A.browserPopupRedirectResolver });
    db = F.getFirestore(app);
  } catch (e) { console.warn('account:', e.code || e.message); ready = !user; draw(); say('offline'); return; }

  async function send() {
    if (!user || !ready || !dirty || sending) return;
    const uid = user.uid;
    sending = true; dirty = false;
    try { await F.setDoc(F.doc(db, 'players', uid, 'devices', device()), own); }
    catch (e) { dirty = true; console.warn('score:', e.code); }
    sending = false;
  }
  setInterval(send, 15000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) send(); });

  A.onAuthStateChanged(auth, next => {
    stop?.(); user = next; ready = true; window.signedIn = !!user; others = {}; own = {}; cloud = false;
    write('player', JSON.stringify(user && { uid: user.uid, displayName: user.displayName, email: user.email }));
    if (user) {
      others = recall('others.' + user.uid) || {};
      own = load();
      for (const r of ROOMS) if (guest[r]) { count(r, guest[r]); delete guest[r]; } // собранное до входа не пропадает
      const uid = user.uid;
      stop = F.onSnapshot(F.collection(db, 'players', uid, 'devices'), snap => {
        if (user?.uid !== uid) return;
        others = {};
        for (const d of snap.docs) if (d.id !== device()) others[d.id] = d.data();
        write('others.' + uid, JSON.stringify(others));
        if (!cloud && !snap.metadata.fromCache) { // первая сверка с сервером: что не доехало в прошлый раз, отправляем
          cloud = true;
          const mine = snap.docs.find(d => d.id === device())?.data() || {};
          for (const r of ROOMS) {
            if ((own[r] || 0) > (mine[r] || 0)) dirty = true;
            else if (mine[r]) own[r] = mine[r];
          }
          write('score.' + uid, JSON.stringify(own));
          send();
        }
        show();
      }, e => console.warn('score:', e.code));
      if (dialog.open) dialog.close();
      $('password').value = $('repeat').value = '';
      said = '';
    }
    draw(); show();
  });

  async function run(task) {
    if (busy) return;
    busy = true; say('');
    auth.languageCode = I18N.lang;
    try { await task(); } catch (e) {
      if (['auth/wrong-password', 'auth/user-not-found'].includes(e.code)) e = { code: 'auth/invalid-credential' };
      say(TEXT.en[e.code] ? e.code : 'failed'); console.warn('account:', e.code || e.message); }
    busy = false;
  }
  $('google').onclick = () => run(() => A.signInWithPopup(auth, new A.GoogleAuthProvider()));
  $('mailform').onsubmit = e => {
    e.preventDefault();
    const email = $('email').value.trim(), password = $('password').value;
    run(async () => {
      if (!registration) return A.signInWithEmailAndPassword(auth, email, password);
      if (password.length < 8) return say('short');
      if (password !== $('repeat').value) return say('mismatch');
      const { user: created } = await A.createUserWithEmailAndPassword(auth, email, password);
      A.sendEmailVerification(created).catch(() => {});
    });
  };
  $('forgot').onclick = () => run(async () => {
    const email = $('email');
    if (!email.value.trim() || !email.checkValidity()) { say('needEmail'); email.focus(); return; }
    await A.sendPasswordResetEmail(auth, email.value.trim());
    say('resetSent');
  });
  if (page) $('logout').onclick = () => run(async () => { await send(); await A.signOut(auth); });
}
