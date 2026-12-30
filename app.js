'use strict';
const AREAS = [
  { id: 'zdrowie', name: 'Zdrowie', color: '#ec5656', icon: '❤️' },
  { id: 'praca', name: 'Praca', color: '#2563eb', icon: '💻' },
  { id: 'finanse', name: 'Finanse', color: '#d19300', icon: '💰' },
  { id: 'relacje', name: 'Relacje', color: '#f062a4', icon: '🤝' },
  { id: 'rozwoj', name: 'Rozwój', color: '#9b67e0', icon: '📚' },
  { id: 'czas', name: 'Czas dla siebie', color: '#3fadac', icon: '🌲' }
];
const MICRO = {
  zdrowie: ['Wypij szklankę wody i przejdź się 10 minut', 'Zrób 20 przysiadów', 'Porozciągaj kark i plecy przez 5 minut'],
  praca: ['Zamknij jedną małą zaległość', 'Spisz 3 rzeczy na jutro', '15 minut bez telefonu na najważniejsze zadanie'],
  finanse: ['Sprawdź wydatki z ostatnich 3 dni', 'Znajdź jedną subskrypcję do wywalenia', 'Odłóż choćby 10 zł'],
  relacje: ['Napisz do kogoś, z kim dawno nie gadałeś/aś', 'Powiedz komuś coś miłego', 'Umów jedno spotkanie'],
  rozwoj: ['Przeczytaj 5 stron', 'Obejrzyj jeden krótki tutorial', 'Zapisz w notesie jedną rzecz, której się dziś nauczyłeś/aś'],
  czas: ['10 minut nicnierobienia bez ekranu', 'Puść ulubiony kawałek i nic więcej nie rób', 'Wyjdź na chwilę na dwór']
};
const QUOTES = ['Małe kroki, ale codziennie.', 'Zrobione jest lepsze niż idealne.', 'Nie musi się chcieć, wystarczy zacząć.',
  'Dzisiejsze 1% to jutrzejsza przewaga.', 'Nie zerwij łańcucha.', 'Zacznij od 5 minut.', 'Postęp, nie perfekcja.',
  'Za rok podziękujesz sobie za dzisiaj.', 'Telefon poczeka. Cel nie zrobi się sam.', 'Gorszy dzień też się liczy, jeśli coś zrobisz.',
  'Nie porównuj się z innymi, tylko ze sobą z wczoraj.', 'Najtrudniej jest ruszyć z miejsca. Potem leci.', 'Zmęczenie mija, satysfakcja zostaje.',
  'Jedna rzecz naraz. Teraz ta.', 'Nie czekaj na idealny moment, bo nie przyjdzie.', 'Odpoczynek to nie porażka. Porzucenie już tak.',
  'Kto odkłada po trochu, ten w końcu ma.', 'Scrollowanie cudzego życia nie zbuduje Twojego.', 'Wczoraj nie poszło? Dziś jest nowa runda.',
  'Rób tak, żeby jutro było łatwiej.', 'Dyscyplina to robienie, kiedy wena ma wolne.', 'Też dasz radę. Serio.'];
const MOODS = ['😫', '😕', '😐', '🙂', '🔥'];
const TABS = [['start', '🏠', 'Start'], ['cele', '🎯', 'Cele'], ['czas', '⏱️', 'Czas'], ['nawyki', '🔁', 'Nawyki'], ['notes', '📓', 'Notes']];

const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const daysAgo = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return iso(d); };
const area = id => AREAS.find(a => a.id === id) || AREAS[0];
const hours = min => min < 60 ? `${Math.round(min)} min` : `${+(min / 60).toFixed(1)} h`;
const dot = a => `<span class="dot" style="--c:${a.color}"></span>`;
const options = sel => AREAS.map(a => `<option value="${a.id}" ${a.id === sel ? 'selected' : ''}>${a.icon} ${a.name}</option>`).join('');
const bar = (p, c) => `<div class="bar" style="--c:${c || 'var(--ok)'}"><i style="width:${p}%"></i></div>`;

const blank = () => ({ goals: {}, habits: [], moods: {}, wheel: {}, clean: {}, badges: {}, plan: {}, piggy: null, timer: null, theme: 'auto', xp: 0 });
let S = blank(), logs = {}, notes = {}, ready = false;
let tab = 'start', selDay = daysAgo(0), query = '', filter = '';

// Numer 6-godzinnego okna czasu lokalnego (0:00, 6:00, 12:00, 18:00).
const slot = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 216e5); };
let shownSlot = slot();
const save = () => Store.save('main', S);
const saveLog = month => Store.save('log-' + month, { items: logs[month] });
const allLogs = () => Object.values(logs).flat();
const dayMinutes = (day, a) => (logs[day.slice(0, 7)] || []).filter(l => l.d === day && (!a || l.a === a)).reduce((s, l) => s + l.m, 0);

function addTime(a, minutes, day = daysAgo(0), text = '') {
  const month = day.slice(0, 7);
  (logs[month] ||= []).push({ id: uid(), d: day, a, m: minutes, t: text });
  saveLog(month);
  gain(Math.max(1, Math.round(minutes / 5)));
}
function gain(n) {
  const before = level();
  S.xp = Math.max(0, S.xp + n);
  save();
  if (n > 0) toast(level() > before ? `🎉 Poziom ${level()}!` : `+${n} XP`);
}
const level = () => Math.floor(Math.sqrt(S.xp / 50)) + 1;
const levelPct = () => { const l = level(), lo = 50 * (l - 1) ** 2, hi = 50 * l ** 2; return (S.xp - lo) / (hi - lo) * 100; };

function streak(days) {
  let n = 0, i = days[daysAgo(0)] ? 0 : 1;
  while (days[daysAgo(i)]) { n++; i++; }
  return n;
}

const zl = v => v.toLocaleString('pl-PL', { maximumFractionDigits: 2 }) + ' zł';
const saved = () => Math.round((S.piggy?.moves || []).reduce((s, m) => s + m.v, 0) * 100) / 100;
function forecast() {
  const left = S.piggy.target - saved();
  if (left <= 0) return '🎉 Cel uzbierany!';
  const first = S.piggy.moves.map(m => m.d).sort()[0];
  const days = first ? Math.round((new Date(daysAgo(0)) - new Date(first)) / 864e5) : 0;
  // Prognoza ma sens dopiero po tygodniu odkładania.
  if (days < 7 || saved() <= 0) return `Brakuje ${zl(left)}. Prognoza pojawi się po tygodniu odkładania.`;
  const need = Math.ceil(left / (saved() / (days + 1)));
  if (need > 3650) return `Brakuje ${zl(left)}. W tym tempie to ponad 10 lat 😅`;
  const when = new Date(Date.now() + need * 864e5).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' });
  return `Brakuje ${zl(left)}. W tym tempie dobijesz około ${when}.`;
}
function planCard() {
  const list = S.plan[daysAgo(0)] || [];
  return `<div class="card"><h3>📝 Plan na dziś ${list.filter(t => t.done).length}/${list.length}</h3>
    ${list.map(t => `<div class="row task"><label class="check grow"><input type="checkbox" data-act="planTick" data-id="${t.id}" ${t.done ? 'checked' : ''}>
      <span class="${t.done ? 'done' : ''}">${esc(t.text)}</span></label><button class="icon" data-act="planDel" data-id="${t.id}" aria-label="Usuń zadanie">✕</button></div>`).join('')}
    ${list.length < 3 ? `<button class="wide ghost" data-act="planAdd">+ Dodaj (max 3)</button>` : ''}</div>`;
}
function piggyCard() {
  const p = S.piggy;
  if (!p) return `<div class="card"><h3>🐷 Skarbonka</h3><button class="wide ghost" data-act="piggy">Ustaw, na co zbierasz</button></div>`;
  const pct = Math.max(0, Math.min(100, saved() / p.target * 100));
  return `<div class="card"><div class="row"><h3 class="grow">🐷 ${esc(p.name)}</h3><button class="icon" data-act="piggy" aria-label="Edytuj skarbonkę">✏️</button></div>
    <p class="row"><b class="grow">${zl(saved())}</b><small>z ${zl(p.target)} · ${Math.floor(pct)}%</small></p>${bar(pct, area('finanse').color)}
    <p><small>${forecast()}</small></p><button class="wide" data-act="money">+ Wpłata / wypłata</button></div>`;
}
const totalMin = () => allLogs().reduce((s, l) => s + l.m, 0);
const stones = () => Object.values(S.goals).flatMap(g => g.stones);
const bestStreak = () => Math.max(0, ...S.habits.map(h => streak(h.days)));
// [id, ikona, nazwa, warunek, czy spełniony]; raz zdobyta odznaka zostaje w S.badges.
const BADGES = [
  ['cel', '🎯', 'Mam plan', 'Wyznacz pierwszy cel', () => Object.keys(S.goals).length >= 1],
  ['komplet', '🧭', 'Wszechstronny', 'Cel w każdym z 6 obszarów', () => Object.keys(S.goals).length >= AREAS.length],
  ['kamien', '🪨', 'Pierwszy kamień', 'Dokończ kamień milowy', () => stones().some(m => m.p === 100)],
  ['kamien5', '🏔️', 'Zdobywca', 'Dokończ 5 kamieni milowych', () => stones().filter(m => m.p === 100).length >= 5],
  ['godzina', '⏱️', 'Rozgrzewka', 'Zapisz łącznie 1 h', () => totalMin() >= 60],
  ['godz50', '🚀', 'Maszyna', 'Zapisz łącznie 50 h', () => totalMin() >= 3000],
  ['seria3', '✨', 'Iskra', 'Seria nawyku 3 dni', () => bestStreak() >= 3],
  ['seria7', '🔥', 'Tydzień w ogniu', 'Seria nawyku 7 dni', () => bestStreak() >= 7],
  ['seria30', '💎', 'Diament', 'Seria nawyku 30 dni', () => bestStreak() >= 30],
  ['notes5', '✍️', 'Kronikarz', 'Napisz 5 notatek', () => Object.keys(notes).length >= 5],
  ['misja5', '🎲', 'Mimo lenia', 'Zrób 5 mikro-misji', () => allLogs().filter(l => l.t === 'mikro-misja').length >= 5],
  ['tt1', '📵', 'Detoks', '1 dzień bez TikToka', () => streak(S.clean) >= 1],
  ['tt7', '🧠', 'Odzyskany mózg', '7 dni z rzędu bez TikToka', () => streak(S.clean) >= 7],
  ['plan', '✅', 'Dowiezione', 'Zrób 3/3 z planu na dziś', () => Object.values(S.plan).some(l => l.filter(t => t.done).length >= 3)],
  ['kasa', '🐷', 'Ciułacz', 'Uzbieraj cały cel w skarbonce', () => !!S.piggy && saved() >= S.piggy.target],
  ['lvl5', '👑', 'Weteran', 'Wbij 5. poziom', () => level() >= 5]
];
function checkBadges() {
  const fresh = BADGES.filter(([id, , , , ok]) => !S.badges[id] && ok());
  if (!fresh.length) return;
  fresh.forEach(([id]) => { S.badges[id] = daysAgo(0); });
  save();
  toast(fresh.length === 1 ? `🏅 Odznaka: ${fresh[0][1]} ${fresh[0][2]}` : `🏅 Nowe odznaki: ${fresh.map(b => b[1]).join(' ')}`);
}

let toastT;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { el.hidden = true; }, 2500);
}

/* ---------- widoki ---------- */
const views = {
  start() {
    const today = daysAgo(0);
    const week = [...Array(7).keys()].map(daysAgo);
    const prev = [...Array(7).keys()].map(i => daysAgo(i + 7));
    const sum = ds => ds.reduce((s, d) => s + dayMinutes(d), 0);
    const now = sum(week), old = sum(prev);
    const habitsDone = S.habits.filter(h => h.days[today]).length;
    const quote = QUOTES[slot() % QUOTES.length];
    return `
    <div class="card quote">${quote}</div>
    <div class="card"><div class="row"><h3 class="grow">Poziom ${level()}</h3><small>${S.xp} XP</small></div>${bar(levelPct())}</div>
    ${planCard()}${piggyCard()}
    <div class="card"><h3>Jak dziś?</h3><div class="row">${MOODS.map((m, i) =>
      `<button class="ghost grow chip ${S.moods[today] === i ? 'on' : ''}" data-act="mood" data-v="${i}" aria-label="Nastrój ${i + 1} z 5">${m}</button>`).join('')}</div></div>
    <div class="card"><h3>📵 Dzień bez TikToka</h3><div class="row"><span class="grow">Seria: ${streak(S.clean)} ${streak(S.clean) === 1 ? 'dzień' : 'dni'}</span>
      <button class="chip ghost ${S.clean[today] ? 'on' : ''}" data-act="clean" aria-pressed="${!!S.clean[today]}">${S.clean[today] ? '✔ Dziś zaliczone' : 'Dziś nie odpalam'}</button></div>
      <small>To Twoje słowo honoru, apka niczego nie blokuje.</small></div>
    <div class="card"><h3>🏅 Odznaki ${BADGES.filter(b => S.badges[b[0]]).length}/${BADGES.length}</h3><div class="badges">${BADGES.map(([id, icon, name, how]) =>
      `<button class="ghost ${S.badges[id] ? '' : 'locked'}" data-act="badge" data-v="${id}" aria-label="${name}: ${how}${S.badges[id] ? ', zdobyta' : ''}">${icon}</button>`).join('')}</div></div>
    <div class="grid">
      <div class="card"><small>Czas w 7 dni</small><h2 style="margin:0">${hours(now)}</h2><small>${now >= old ? '📈' : '📉'} poprzednio ${hours(old)}</small></div>
      <div class="card"><small>Nawyki dziś</small><h2 style="margin:0">${habitsDone}/${S.habits.length}</h2><small>Nastroje: ${week.slice().reverse().map(d => MOODS[S.moods[d]] || '·').join('')}</small></div>
    </div>
    <p><button class="wide primary" data-act="dice">🎲 Nie chce mi się, daj coś na 10 minut</button></p>
    <h2>Aktualne kamienie milowe</h2>
    <div class="grid">${AREAS.map(a => {
      const g = S.goals[a.id], m = g?.stones.find(x => x.active);
      return `<div class="card" style="--c:${a.color}"><h3>${dot(a)}${a.name}</h3><div class="banner">${a.icon}</div>${
        !g ? `<small>Brak celu.</small><button data-act="goal" data-a="${a.id}">Wyznacz cel</button>`
        : !m ? `<small>Cel: ${esc(g.title)}</small><button data-act="stone" data-a="${a.id}">Dodaj krok</button>`
        : `<small>${esc(m.title)}</small>${bar(m.p, a.color)}<button data-act="stone" data-a="${a.id}" data-id="${m.id}">${m.p}% · zmień</button>`}</div>`;
    }).join('')}</div>`;
  },

  cele() {
    const vals = AREAS.map(a => S.wheel[a.id] || 5);
    const pt = (i, r) => { const ang = Math.PI * 2 * i / AREAS.length - Math.PI / 2; return [170 + Math.cos(ang) * r, 150 + Math.sin(ang) * r]; };
    const poly = rs => rs.map((r, i) => pt(i, r).join(',')).join(' ');
    return AREAS.map(a => {
      const g = S.goals[a.id];
      if (!g) return `<div class="card"><div class="row"><h3 class="grow">${dot(a)}${a.name}</h3><button data-act="goal" data-a="${a.id}">Wyznacz cel</button></div></div>`;
      const total = g.stones.length ? Math.round(g.stones.reduce((s, m) => s + m.p, 0) / g.stones.length) : 0;
      return `<div class="card"><div class="row"><div class="grow"><small>${dot(a)}${a.name}</small><h3>${esc(g.title)}</h3></div>
        <button class="icon" data-act="goal" data-a="${a.id}" aria-label="Edytuj cel">✏️</button></div>${bar(total, a.color)}<small>${total}% celu</small>
        ${g.stones.map(m => `<p class="row"><button class="ghost grow" style="text-align:left" data-act="stone" data-a="${a.id}" data-id="${m.id}">
          ${m.p === 100 ? '✅' : m.active ? '▶️' : '⏳'} <span class="${m.p === 100 ? 'done' : ''}">${esc(m.title)}</span> <small>${m.p}%</small></button></p>`).join('')}
        <button class="wide ghost" data-act="stone" data-a="${a.id}">+ Kamień milowy</button></div>`;
    }).join('') + `
    <h2>Koło życia</h2><div class="card">
    <svg class="wheel" viewBox="0 0 340 300" role="img" aria-label="Wykres koła życia">
      ${[2, 4, 6, 8, 10].map(k => `<polygon points="${poly(AREAS.map(() => k * 11))}" fill="none" stroke="var(--line)"/>`).join('')}
      <polygon points="${poly(vals.map(v => v * 11))}" fill="var(--ok)" fill-opacity=".3" stroke="var(--ok)" stroke-width="2"/>
      ${AREAS.map((a, i) => { const [x, y] = pt(i, 130); return `<text x="${x}" y="${y + 7}" text-anchor="middle" font-size="22">${a.icon}</text>`; }).join('')}
    </svg>
    <button class="wide ghost" data-act="wheel">Oceń swoje obszary (1–10)</button></div>`;
  },

  czas() {
    const days = [...Array(14).keys()].reverse().map(daysAgo);
    const shade = m => !m ? 0 : m < 60 ? 30 : m < 120 ? 50 : m < 240 ? 75 : 100;
    const t = S.timer;
    const list = allLogs().filter(l => l.d === selDay);
    return `
    <div class="card"><h3>Licznik skupienia</h3>
      ${t ? `<p>${dot(area(t.a))}${area(t.a).name}</p><div class="clock" id="clock">${clockText()}</div>
        <div class="row"><button class="grow ghost" data-act="cancel">Anuluj</button><button class="grow primary" data-act="stop">⏹ Zapisz</button></div>`
      : `<div class="row"><select id="tArea" class="grow" aria-label="Obszar">${options()}</select><button class="primary" data-act="start">▶ Start</button></div>`}
    </div>
    <p><button class="wide" data-act="time">+ Wpisz czas ręcznie</button></p>
    <div class="card"><h3>Ostatnie 2 tygodnie</h3><div class="heat">
      ${AREAS.map(a => `<span>${a.icon}</span>` + days.map(d =>
        `<button data-act="day" data-v="${d}" aria-label="${a.name} ${d}: ${hours(dayMinutes(d, a.id))}" class="${d === selDay ? 'sel' : ''}"
         style="background:color-mix(in srgb,${a.color} ${shade(dayMinutes(d, a.id))}%,var(--empty))"></button>`).join('')).join('')}
    </div></div>
    <div class="card"><div class="row"><h3 class="grow">${new Date(selDay + 'T12:00').toLocaleDateString('pl-PL', { weekday: 'short', day: 'numeric', month: 'short' })}</h3><small>Razem ${hours(dayMinutes(selDay))}</small></div>
      ${list.map(l => `<div class="row"><span class="grow">${dot(area(l.a))}${area(l.a).name} · ${hours(l.m)} <small>${esc(l.t)}</small></span>
        <button class="icon" data-act="delLog" data-id="${l.id}" aria-label="Usuń wpis">🗑</button></div>`).join('') || '<small>Nic tu jeszcze nie ma.</small>'}
    </div>`;
  },

  nawyki() {
    const days = [...Array(7).keys()].reverse().map(daysAgo);
    return S.habits.map(h => `<div class="card"><div class="row"><h3 class="grow">${dot(area(h.a))}${esc(h.name)}</h3><small>🔥 ${streak(h.days)}</small>
      <button class="icon" data-act="habit" data-id="${h.id}" aria-label="Edytuj nawyk">✏️</button></div>
      <div class="row">${days.map(d => `<button class="grow chip ghost ${h.days[d] ? 'on' : ''}" data-act="tick" data-id="${h.id}" data-v="${d}" aria-pressed="${!!h.days[d]}">
        ${new Date(d + 'T12:00').getDate()}</button>`).join('')}</div></div>`).join('')
      + (S.habits.length ? '' : '<p class="muted">Dodaj pierwszy nawyk, np. „10 minut ruchu”. Każdy odhaczony dzień buduje serię 🔥</p>')
      + '<button class="wide primary" data-act="habit">+ Nowy nawyk</button>';
  },

  notes() {
    return `<div class="row"><input id="search" class="grow" placeholder="Szukaj w notatkach…" value="${esc(query)}"><button class="primary" data-act="note">+ Nowa</button></div>
    <p class="row wrap">${[{ id: '', icon: 'Wszystkie', name: 'Wszystkie' }, ...AREAS].map(a =>
      `<button class="ghost chip ${filter === a.id ? 'on' : ''}" data-act="filter" data-v="${a.id}" aria-label="${a.name}">${a.icon}</button>`).join('')}</p>
    <div id="noteList">${noteList()}</div>`;
  }
};

function noteList() {
  const q = query.toLowerCase();
  const list = Object.values(notes)
    .filter(n => (!filter || n.a === filter) && (n.title + ' ' + n.body).toLowerCase().includes(q))
    .sort((a, b) => (b.pin - a.pin) || (b.updated - a.updated));
  return list.map(n => `<div class="card" data-act="note" data-id="${n.id}" tabindex="0" role="button">
    <h3>${n.pin ? '📌 ' : ''}${n.a ? area(n.a).icon + ' ' : ''}${esc(n.title || 'Bez tytułu')}</h3><div class="note muted">${esc(n.body)}</div></div>`).join('')
    || '<p class="muted">Pusto. Wrzuć pomysł, zanim uleci 💡</p>';
}

function render() {
  if (!ready) return;
  checkBadges();
  $('#view').innerHTML = views[tab]();
  $('#nav').innerHTML = TABS.map(([id, i, n]) => `<button data-act="tab" data-v="${id}" class="${tab === id ? 'on' : ''}"><b>${i}</b>${n}</button>`).join('');
}

function clockText() {
  const s = Math.floor((Date.now() - S.timer.start) / 1000);
  return [s / 3600, s / 60 % 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':');
}
setInterval(() => { const c = $('#clock'); if (c && S.timer) c.textContent = clockText(); }, 1000);

/* ---------- formularze w wysuwanym panelu ---------- */
let onSubmit = null, onDelete = null;
function sheet(title, body, submit, del) {
  onSubmit = submit; onDelete = del || null;
  $('.panel').innerHTML = `<div class="row"><h2 class="grow" style="margin:0">${title}</h2><button class="icon" data-act="close" aria-label="Zamknij">✕</button></div>
    <form id="form">${body}<p class="row">${del ? '<button type="button" class="ghost" data-act="del">Usuń</button>' : ''}
    ${submit ? '<button class="primary grow">Zapisz</button>' : ''}</p></form>`;
  $('#sheet').hidden = false;
}
function close() { $('#sheet').hidden = true; $('.panel').innerHTML = ''; render(); }

const forms = {
  goal(a) {
    const g = S.goals[a];
    sheet(`${area(a).icon} Cel: ${area(a).name}`, `<label for="f">Co chcesz osiągnąć?</label><input id="f" name="title" maxlength="100" required value="${esc(g?.title)}">`,
      d => { S.goals[a] = { title: d.title.trim(), stones: g?.stones || [] }; save(); },
      g && (() => { delete S.goals[a]; save(); }));
  },
  stone(a, id) {
    const g = S.goals[a];
    if (!g) return forms.goal(a);
    const m = g.stones.find(x => x.id === id);
    sheet(m ? 'Kamień milowy' : 'Nowy kamień milowy', `<p>${dot(area(a))}${area(a).name}<br><small>Cel: ${esc(g.title)}</small></p>
      <label for="f">Kolejny krok, jednym zdaniem</label><textarea id="f" name="title" maxlength="100" required>${esc(m?.title)}</textarea>
      <label class="check"><input type="checkbox" name="active" ${!m || m.active ? 'checked' : ''}> Aktywny (robię to teraz)</label>
      <label for="p">Postęp: <output id="pOut">${m?.p || 0}%</output></label>
      <input id="p" name="p" type="range" min="0" max="100" step="5" value="${m?.p || 0}">`,
      d => {
        const next = { id: m?.id || uid(), title: d.title.trim(), p: +d.p, active: !!d.active && +d.p < 100, rewarded: m?.rewarded || false };
        if (next.active) g.stones.forEach(x => { x.active = false; });
        if (m) Object.assign(m, next); else g.stones.push(next);
        save();
        const stone = m || next;
        if (stone.p === 100 && !stone.rewarded) { stone.rewarded = true; gain(50); }
      },
      m && (() => { g.stones = g.stones.filter(x => x.id !== id); save(); }));
  },
  time() {
    sheet('Zarejestruj czas', `<label for="a">Obszar</label><select id="a" name="a">${options()}</select>
      <label for="m">Minuty</label><input id="m" name="m" type="number" min="1" max="1440" inputmode="numeric" required value="30">
      <label for="d">Dzień</label><input id="d" name="d" type="date" required value="${selDay}" max="${daysAgo(0)}">
      <label for="t">Co robiłeś/aś? (opcjonalnie)</label><input id="t" name="t" maxlength="100">`,
      d => { addTime(d.a, +d.m, d.d, d.t.trim()); selDay = d.d; });
  },
  habit(_, id) {
    const h = S.habits.find(x => x.id === id);
    sheet(h ? 'Nawyk' : 'Nowy nawyk', `<label for="n">Nazwa</label><input id="n" name="name" maxlength="60" required value="${esc(h?.name)}">
      <label for="a">Obszar</label><select id="a" name="a">${options(h?.a)}</select>`,
      d => { if (h) Object.assign(h, { name: d.name.trim(), a: d.a }); else S.habits.push({ id: uid(), name: d.name.trim(), a: d.a, days: {} }); save(); },
      h && (() => { S.habits = S.habits.filter(x => x.id !== id); save(); }));
  },
  note(_, id) {
    const n = notes[id] || { id: uid(), title: '', body: '', a: filter, pin: false, updated: Date.now() };
    sheet('📓 Notatka', `<label for="nt">Tytuł</label><input id="nt" name="title" maxlength="100" value="${esc(n.title)}">
      <label for="nb">Treść (zapisuje się sama)</label><textarea id="nb" class="big" name="body" maxlength="20000">${esc(n.body)}</textarea>
      <label for="na">Obszar</label><select id="na" name="a"><option value="">— bez obszaru —</option>${options(n.a)}</select>
      <label class="check"><input type="checkbox" name="pin" ${n.pin ? 'checked' : ''}> Przypnij na górze</label>`,
      null,
      () => { delete notes[n.id]; Store.save('note-' + n.id, null); });
    $('#form').addEventListener('input', () => {
      const d = Object.fromEntries(new FormData($('#form')));
      Object.assign(n, { title: d.title, body: d.body, a: d.a, pin: !!d.pin, updated: Date.now() });
      notes[n.id] = n;
      Store.save('note-' + n.id, n);
    });
  },
  wheel() {
    sheet('Koło życia', AREAS.map(a => `<label for="w-${a.id}">${a.icon} ${a.name}: <output>${S.wheel[a.id] || 5}</output></label>
      <input id="w-${a.id}" name="${a.id}" type="range" min="1" max="10" value="${S.wheel[a.id] || 5}">`).join(''),
      d => { AREAS.forEach(a => { S.wheel[a.id] = +d[a.id]; }); save(); });
  },
  dice() {
    // Losujemy z obszaru, w którym w ostatnim tygodniu było najmniej czasu.
    const mins = a => [...Array(7).keys()].reduce((s, i) => s + dayMinutes(daysAgo(i), a), 0);
    const low = Math.min(...AREAS.map(a => mins(a.id)));
    const pool = AREAS.filter(a => mins(a.id) === low);
    const a = pool[Math.floor(Math.random() * pool.length)];
    const task = MICRO[a.id][Math.floor(Math.random() * 3)];
    sheet('🎲 Mikro-misja', `<div class="card" style="--c:${a.color}"><div class="banner">${a.icon}</div><h3 style="margin-top:10px">${task}</h3><small>${a.name} ostatnio leży odłogiem.</small></div>
      <p class="row"><button type="button" class="ghost grow" data-act="dice">Losuj inne</button><button type="button" class="primary grow" data-act="micro" data-a="${a.id}">Zrobione ✔</button></p>`);
  },
  plan() {
    sheet('📝 Zadanie na dziś', `<label for="f">Co dziś ogarniasz?</label><input id="f" name="text" maxlength="80" required>`,
      d => { const list = (S.plan[daysAgo(0)] ||= []); if (d.text.trim() && list.length < 3) { list.push({ id: uid(), text: d.text.trim(), done: false }); save(); } });
  },
  piggy() {
    const p = S.piggy;
    sheet('🐷 Skarbonka', `<label for="n">Na co zbierasz?</label><input id="n" name="name" maxlength="40" required value="${esc(p?.name)}">
      <label for="v">Kwota docelowa (zł)</label><input id="v" name="target" type="number" min="1" max="100000000" step="0.01" inputmode="decimal" required value="${p?.target || ''}">`,
      d => { S.piggy = { name: d.name.trim(), target: +d.target, moves: p?.moves || [] }; save(); },
      p && (() => { S.piggy = null; save(); }));
  },
  money() {
    const last = S.piggy.moves.slice(-5).reverse();
    sheet('Wpłata / wypłata', `<label for="k">Rodzaj</label><select id="k" name="kind"><option value="1">Wpłata</option><option value="-1">Wypłata</option></select>
      <label for="v">Kwota (zł)</label><input id="v" name="v" type="number" min="0.01" max="100000000" step="0.01" inputmode="decimal" required>
      ${last.length ? '<label>Ostatnie ruchy</label>' : ''}${last.map(m => `<div class="row"><span class="grow">${m.v > 0 ? '+' : ''}${zl(m.v)} <small>${m.d}</small></span>
        <button type="button" class="ghost chip" data-act="moneyDel" data-id="${m.id}">Usuń</button></div>`).join('')}`,
      d => { S.piggy.moves.push({ id: uid(), d: daysAgo(0), v: +d.kind * +d.v }); save(); });
  },
  settings() {
    sheet('Ustawienia', `<label for="th">Motyw</label><select id="th" name="theme">
      ${[['auto', 'Jak w telefonie'], ['light', 'Jasny'], ['dark', 'Ciemny']].map(([v, n]) => `<option value="${v}" ${S.theme === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <label>Kopia zapasowa</label><p class="row"><button type="button" class="ghost grow" data-act="export">Eksport</button>
      <button type="button" class="ghost grow" data-act="pickImport">Import</button></p><input type="file" id="file" accept=".json" hidden>
      <textarea id="dump" hidden readonly aria-label="Kopia danych"></textarea>`,
      d => { S.theme = d.theme; save(); theme(); });
    $('#file').addEventListener('change', e => importData(e.target.files[0]));
  }
};

const theme = () => { if (S.theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = S.theme; };

async function exportData() {
  const data = JSON.stringify({ app: 'rozped', main: S, logs, notes }, null, 1);
  const filename = `rozped-${daysAgo(0)}.json`;
  try {
    if (window.claude?.use) {
      const dl = await window.claude.use('downloads');
      if (!dl) throw new Error('brak pobierania');
      await dl.save({ filename, data });
    } else {
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([data])), download: filename });
      a.click();
    }
  } catch (e) {
    const t = $('#dump');
    if (t) { t.hidden = false; t.value = data; t.select(); toast('Nie dało się pobrać. Skopiuj tekst ręcznie.'); }
  }
}

async function importData(file) {
  try {
    const d = JSON.parse(await file.text());
    if (d.app !== 'rozped' || !d.main) throw new Error('zły plik');
    // Import dokłada i nadpisuje to, co jest w pliku; reszty nie kasuje.
    S = { ...blank(), ...d.main }; save();
    for (const [m, items] of Object.entries(d.logs || {})) { logs[m] = items; saveLog(m); }
    for (const [id, n] of Object.entries(d.notes || {})) { notes[id] = n; Store.save('note-' + id, n); }
    theme(); close(); toast('Wczytane ✔');
  } catch (e) { toast('To nie wygląda na kopię z Rozpędu.'); }
}

/* ---------- zdarzenia ---------- */
let armed = null;
const actions = {
  tab: el => { tab = el.dataset.v; scrollTo(0, 0); },
  settings: () => forms.settings(),
  goal: el => forms.goal(el.dataset.a),
  stone: el => forms.stone(el.dataset.a, el.dataset.id),
  time: () => forms.time(),
  habit: el => forms.habit(null, el.dataset.id),
  note: el => forms.note(null, el.dataset.id),
  wheel: () => forms.wheel(),
  dice: () => forms.dice(),
  micro: el => { addTime(el.dataset.a, 10, daysAgo(0), 'mikro-misja'); close(); },
  close: () => close(),
  del: el => {
    if (armed !== el) { armed = el; el.textContent = 'Na pewno?'; return; }
    onDelete(); close();
  },
  mood: el => { const t = daysAgo(0), first = S.moods[t] === undefined; S.moods[t] = +el.dataset.v; if (first) gain(2); else save(); },
  day: el => { selDay = el.dataset.v; },
  start: () => { S.timer = { a: $('#tArea').value, start: Date.now() }; save(); },
  stop: () => {
    const { a, start } = S.timer, min = Math.min(1440, Math.round((Date.now() - start) / 60000));
    S.timer = null; save();
    if (min >= 1) { addTime(a, min); selDay = daysAgo(0); } else toast('Krócej niż minuta, nie zapisuję.');
  },
  cancel: () => { S.timer = null; save(); },
  delLog: el => {
    if (armed !== el) { armed = el; el.textContent = '❓'; toast('Dotknij jeszcze raz, żeby usunąć'); return false; }
    const month = selDay.slice(0, 7);
    logs[month] = logs[month].filter(l => l.id !== el.dataset.id);
    saveLog(month);
  },
  tick: el => {
    const h = S.habits.find(x => x.id === el.dataset.id), d = el.dataset.v;
    if (h.days[d]) { delete h.days[d]; gain(-5); } else { h.days[d] = 1; gain(5); }
  },
  filter: el => { filter = el.dataset.v; },
  planAdd: () => forms.plan(),
  planTick: el => {
    const t = (S.plan[daysAgo(0)] || []).find(x => x.id === el.dataset.id);
    if (t) { t.done = el.checked; gain(t.done ? 5 : -5); }
  },
  planDel: el => {
    const day = daysAgo(0), t = (S.plan[day] || []).find(x => x.id === el.dataset.id);
    if (!t) return;
    S.plan[day] = S.plan[day].filter(x => x !== t);
    if (t.done) gain(-5); else save();
  },
  piggy: () => forms.piggy(),
  money: () => forms.money(),
  moneyDel: el => {
    if (armed !== el) { armed = el; el.textContent = 'Na pewno?'; return false; }
    S.piggy.moves = S.piggy.moves.filter(m => m.id !== el.dataset.id);
    save(); forms.money();
  },
  clean: () => { const t = daysAgo(0); if (S.clean[t]) { delete S.clean[t]; gain(-5); } else { S.clean[t] = 1; gain(5); } },
  badge: el => {
    const [id, icon, name, how] = BADGES.find(b => b[0] === el.dataset.v);
    toast(`${icon} ${name}: ${how}${S.badges[id] ? ' ✔' : ' 🔒'}`);
    return false;
  },
  export: () => { exportData(); return false; },
  pickImport: () => { $('#file').click(); return false; }
};

document.addEventListener('click', e => {
  if (e.target === $('#sheet')) return close();
  const el = e.target.closest('[data-act]');
  if (!el || !ready) return;
  const keep = actions[el.dataset.act](el);
  if (keep !== false && $('#sheet').hidden) render();
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (!onSubmit) return;
  onSubmit(Object.fromEntries(new FormData(e.target)));
  close();
});
document.addEventListener('input', e => {
  if (e.target.id === 'search') { query = e.target.value; $('#noteList').innerHTML = noteList(); }
  if (e.target.type === 'range') {
    const out = e.target.previousElementSibling?.querySelector('output');
    if (out) out.textContent = e.target.value + (e.target.id === 'p' ? '%' : '');
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#sheet').hidden) close();
  if (e.key === 'Enter' && e.target.matches('[role=button]')) e.target.click();
});
function refreshSlot() {
  if (ready && slot() !== shownSlot && $('#sheet').hidden) { shownSlot = slot(); render(); }
}
setInterval(refreshSlot, 60000);
document.addEventListener('visibilitychange', () => { if (document.hidden) Store.flushAll(); else refreshSlot(); });

/* ---------- start ---------- */
(async () => {
  try {
    const { data, where } = await Store.init(() => toast('⚠️ Nie udało się zapisać danych'));
    for (const [key, val] of Object.entries(data)) {
      if (key === 'main') S = { ...blank(), ...val };
      else if (key.startsWith('log-')) logs[key.slice(4)] = val.items;
      else if (key.startsWith('note-')) notes[key.slice(5)] = val;
    }
    ready = true;
    $('#sub').textContent = where === 'cloud' ? 'zapis na Twoim koncie' : 'zapis w tej przeglądarce';
    theme(); render();
  } catch (e) {
    $('#sub').textContent = 'brak połączenia';
    $('#view').innerHTML = '<p>Nie mogę teraz odczytać danych. Nic nie nadpisuję — odśwież za chwilę.</p>';
  }
  if (!window.claude && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
