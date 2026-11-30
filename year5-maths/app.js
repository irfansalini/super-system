'use strict';
/* Screens: home → quiz → result. Progress is stored only on this device. */

const QUIZ_LEN = 10;
const store = {
  get(k, d) { try { const v = localStorage.getItem('y5m.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('y5m.' + k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
};

const state = {
  lang: store.get('lang', 'ms'),
  sound: store.get('sound', true),
  best: store.get('best', {}), // topicId -> best score
  quiz: null,
};
LANG = state.lang;

const UI = {
  title: ['Matematik Tahun 5', 'Year 5 Maths'],
  subtitle: ['Latihan KSSR · Pilih topik untuk mula', 'KSSR practice · Pick a topic to start'],
  mixed: ['Cabaran Campuran', 'Mixed Challenge'],
  mixedSub: ['Soalan daripada semua topik', 'Questions from every topic'],
  stars: ['bintang', 'stars'],
  question: ['Soalan', 'Question'],
  correct: ['Betul! 🎉', 'Correct! 🎉'],
  wrong: ['Belum tepat', 'Not quite'],
  answerIs: ['Jawapan yang betul:', 'The correct answer:'],
  next: ['Seterusnya', 'Next'],
  finish: ['Lihat keputusan', 'See results'],
  again: ['Cuba lagi', 'Try again'],
  home: ['Menu utama', 'Main menu'],
  review: ['Semak soalan yang salah', 'Review your mistakes'],
  great: ['Hebat! Kamu memang bijak!', 'Amazing! You are a star!'],
  good: ['Bagus! Teruskan usaha!', 'Well done! Keep it up!'],
  ok: ['Boleh tahan! Cuba sekali lagi.', 'Not bad! Try once more.'],
  keep: ['Jangan putus asa, teruskan berlatih!', 'Don\'t give up, keep practising!'],
  quit: ['Keluar dari kuiz? Markah tidak akan disimpan.', 'Leave the quiz? Your score will not be saved.'],
  privacy: ['Dasar Privasi', 'Privacy Policy'],
  best: ['Terbaik', 'Best'],
  score: ['Markah', 'Score'],
  noMistakes: ['Tiada kesilapan. Syabas!', 'No mistakes. Excellent!'],
};
const t = (k) => UI[k][state.lang === 'ms' ? 0 : 1];
const tn = (topic) => (state.lang === 'ms' ? topic.ms : topic.en);
const starsFor = (score) => (score >= 9 ? 3 : score >= 7 ? 2 : score >= 5 ? 1 : 0);
const starRow = (n, cls = '') => `<span class="stars ${cls}" aria-label="${n}/3">${[0, 1, 2].map((i) => `<span class="${i < n ? 'on' : ''}">★</span>`).join('')}</span>`;
const $ = (sel) => document.querySelector(sel);
const app = $('#app');

/* ---------- sound (tiny tones, no files needed) ---------- */
let actx;
function tone(freqs) {
  if (!state.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    freqs.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + i * 0.12;
      o.frequency.value = f; o.type = 'triangle';
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25);
      o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + 0.3);
    });
  } catch { /* audio not available */ }
}

/* ---------- home ---------- */
function renderHome() {
  state.quiz = null;
  const total = Object.values(state.best).reduce((a, s) => a + starsFor(s), 0);
  const max = (TOPICS.length + 1) * 3;
  app.innerHTML = `
    <header class="top">
      <div class="brand"><span class="logo" aria-hidden="true">5</span>
        <div><h1>${t('title')}</h1><p>${t('subtitle')}</p></div></div>
      <div class="tools">
        <div class="seg" role="group" aria-label="Language">
          <button data-lang="ms" class="${state.lang === 'ms' ? 'on' : ''}">BM</button>
          <button data-lang="en" class="${state.lang === 'en' ? 'on' : ''}">EN</button>
        </div>
        <button class="icon-btn" id="sound" aria-label="Sound">${state.sound ? '🔊' : '🔇'}</button>
      </div>
    </header>
    <main class="home">
      <div class="total"><span class="big-star">★</span> <b>${total}</b> / ${max} ${t('stars')}
        <div class="bar"><span style="width:${(total / max) * 100}%"></span></div></div>
      <button class="card mixed" data-topic="mixed">
        <span class="ic">🏆</span><span class="txt"><b>${t('mixed')}</b><small>${t('mixedSub')}</small></span>
        ${starRow(starsFor(state.best.mixed || 0))}
      </button>
      <div class="grid">
        ${TOPICS.map((tp, i) => `
          <button class="card c${i % 5}" data-topic="${tp.id}">
            <span class="ic">${tp.icon}</span><span class="txt"><b>${tn(tp)}</b></span>
            ${starRow(starsFor(state.best[tp.id] || 0))}
          </button>`).join('')}
      </div>
      <footer><a href="privacy.html">${t('privacy')}</a></footer>
    </main>`;
  app.querySelectorAll('[data-lang]').forEach((b) => b.onclick = () => {
    state.lang = LANG = b.dataset.lang; store.set('lang', state.lang);
    document.documentElement.lang = state.lang; document.title = t('title'); renderHome();
  });
  $('#sound').onclick = () => { state.sound = !state.sound; store.set('sound', state.sound); renderHome(); };
  app.querySelectorAll('[data-topic]').forEach((b) => b.onclick = () => startQuiz(b.dataset.topic));
}

/* ---------- quiz ---------- */
function startQuiz(topicId) {
  state.quiz = { topicId, qs: buildQuiz(topicId, QUIZ_LEN), i: 0, score: 0, picked: [] };
  if (history.state?.screen !== 'quiz') history.pushState({ screen: 'quiz' }, '');
  renderQuestion();
}
function topicName(id) { return id === 'mixed' ? t('mixed') : tn(TOPICS.find((x) => x.id === id)); }

function renderQuestion() {
  const z = state.quiz, q = z.qs[z.i];
  app.innerHTML = `
    <header class="qtop">
      <button class="icon-btn" id="quit" aria-label="${t('home')}">✕</button>
      <div class="prog"><div class="ptxt"><span>${topicName(z.topicId)}</span><span>${t('question')} ${z.i + 1}/${z.qs.length}</span></div>
        <div class="bar"><span style="width:${(z.i / z.qs.length) * 100}%"></span></div></div>
      <div class="pill">★ ${z.score}</div>
    </header>
    <main class="quiz">
      <section class="qcard">
        <div class="qtext">${q.q}</div>
        ${q.svg ? `<div class="figwrap">${q.svg}</div>` : ''}
      </section>
      <div class="opts">
        ${q.options.map((o, i) => `<button class="opt" data-i="${i}"><span class="key">${'ABCD'[i]}</span><span class="otxt">${o}</span></button>`).join('')}
      </div>
      <div id="feedback"></div>
    </main>`;
  $('#quit').onclick = () => { if (confirm(t('quit'))) history.back(); };
  app.querySelectorAll('.opt').forEach((b) => b.onclick = () => answer(+b.dataset.i));
}

function answer(i) {
  const z = state.quiz, q = z.qs[z.i], ok = i === q.answer;
  z.picked[z.i] = i;
  if (ok) z.score++;
  tone(ok ? [660, 880] : [300, 220]);
  app.querySelectorAll('.opt').forEach((b, j) => {
    b.disabled = true;
    if (j === q.answer) b.classList.add('right');
    else if (j === i) b.classList.add('wrong');
  });
  $('.pill').textContent = `★ ${z.score}`;
  const last = z.i === z.qs.length - 1;
  const fb = $('#feedback');
  fb.innerHTML = `
    <div class="fb ${ok ? 'ok' : 'no'}">
      <div class="fbh">${ok ? t('correct') : `${t('wrong')} 💡`}</div>
      ${ok ? '' : `<div class="ans">${t('answerIs')} <b>${q.options[q.answer]}</b></div>`}
      <div class="exp">${q.explain}</div>
      <button class="primary" id="next">${last ? t('finish') : t('next')} →</button>
    </div>`;
  $('#next').onclick = () => { if (last) finish(); else { z.i++; renderQuestion(); window.scrollTo(0, 0); } };
  $('#next').focus({ preventScroll: true });
  fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/* ---------- result ---------- */
function finish() {
  const z = state.quiz, n = starsFor(z.score);
  if (z.score > (state.best[z.topicId] || 0)) { state.best[z.topicId] = z.score; store.set('best', state.best); }
  if (n >= 2) tone([523, 659, 784, 1047]);
  const msg = n === 3 ? t('great') : n === 2 ? t('good') : n === 1 ? t('ok') : t('keep');
  const wrong = z.qs.map((q, i) => ({ q, i, p: z.picked[i] })).filter((x) => x.p !== x.q.answer);
  app.innerHTML = `
    <main class="result">
      <section class="rcard">
        ${n === 3 ? '<div class="confetti" aria-hidden="true">' + '🎉 ✨ 🎊 ✨ 🎉' + '</div>' : ''}
        <p class="rtopic">${topicName(z.topicId)}</p>
        ${starRow(n, 'big')}
        <div class="rscore"><b>${z.score}</b>/${z.qs.length}</div>
        <p class="rmsg">${msg}</p>
        <p class="rbest">${t('best')}: ${state.best[z.topicId]}/${z.qs.length}</p>
        <div class="rbtns">
          <button class="primary" id="again">↻ ${t('again')}</button>
          <button class="secondary" id="home">⌂ ${t('home')}</button>
        </div>
      </section>
      <section class="review">
        <h2>${t('review')}</h2>
        ${wrong.length ? wrong.map(({ q, i, p }) => `
          <div class="ritem">
            <div class="rq"><span class="num">${i + 1}</span><div>${q.q}</div></div>
            ${q.svg ? `<div class="figwrap small">${q.svg}</div>` : ''}
            <div class="rline no">✗ ${q.options[p]}</div>
            <div class="rline ok">✓ ${q.options[q.answer]}</div>
            <div class="exp">${q.explain}</div>
          </div>`).join('') : `<p class="none">${t('noMistakes')}</p>`}
      </section>
    </main>`;
  $('#again').onclick = () => startQuiz(z.topicId);
  $('#home').onclick = () => history.back();
  window.scrollTo(0, 0);
}

/* Android back button / browser back → main menu */
window.addEventListener('popstate', () => renderHome());

document.documentElement.lang = state.lang;
document.title = t('title');
history.replaceState({ screen: 'home' }, '');
renderHome();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
