'use strict';
/* Year 5 KSSR Maths question generators.
   Every generator returns { q, svg?, options[], answer (index), explain }.
   Questions are generated randomly, so every quiz is different. */

let LANG = 'ms';
const T = (ms, en) => (LANG === 'ms' ? ms : en);

/* ---------- helpers ---------- */
const R = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const dec = (x) => Math.round(x * 1e6) / 1e6;
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const NB = ' ';

function fmt(n) {
  if (typeof n !== 'number') return String(n);
  let [i, d] = String(dec(Math.abs(n))).split('.');
  i = i.replace(/\B(?=(\d{3})+(?!\d))/g, NB);
  return (n < 0 ? '−' : '') + i + (d ? '.' + d : '');
}
function rm(sen) {
  sen = Math.round(sen);
  return 'RM' + fmt(Math.floor(sen / 100)) + '.' + String(sen % 100).padStart(2, '0');
}
const frac = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
const mixed = (w, a, b) => `<span class="mixed">${w}${frac(a, b)}</span>`;
function showFrac(n, d) {
  const g = gcd(n, d);
  n /= g; d /= g;
  if (d === 1) return String(n);
  if (n > d) return mixed(Math.floor(n / d), n % d, d);
  return frac(n, d);
}
const hm = (mins) => {
  const h = Math.floor(mins / 60), m = mins % 60;
  const parts = [];
  if (h) parts.push(T(`${h} jam`, `${h} hour${h > 1 ? 's' : ''}`));
  if (m || !h) parts.push(T(`${m} minit`, `${m} minute${m === 1 ? '' : 's'}`));
  return parts.join(' ');
};
// for "wrong" time answers that may have minutes >= 60 (a common mistake)
const hmRaw = (h, m) => T(`${h} jam ${m} minit`, `${h} hours ${m} minutes`);
const pad = (n) => String(n).padStart(2, '0');
const NAMES = ['Aiman', 'Mei Ling', 'Kavitha', 'Farah', 'Daniel', 'Siti', 'Arjun', 'Wei Jie', 'Nurul', 'Harith'];

/* Build multiple-choice options. Wrong values that format the same as the
   correct answer (or each other) are dropped automatically. */
function mc(correct, wrongs, f = fmt, step) {
  const out = [f(correct)];
  const seen = new Set(out);
  const add = (v) => {
    if (out.length >= 4 || v == null) return;
    if (typeof v === 'number' && (!isFinite(v) || v <= 0)) return;
    const s = f(v);
    if (!seen.has(s)) { seen.add(s); out.push(s); }
  };
  shuffle(wrongs).forEach(add);
  if (typeof correct === 'number') {
    if (step == null) {
      const p = (String(dec(correct)).split('.')[1] || '').length;
      step = p ? 10 ** -p : Math.max(1, 10 ** (Math.floor(Math.log10(Math.max(correct, 1))) - 1));
    }
    let g = 0;
    while (out.length < 4 && g++ < 80) add(dec(correct + pick([-1, 1]) * R(1, 4) * step));
  }
  const options = shuffle(out);
  return { options, answer: options.indexOf(out[0]) };
}
const id = (x) => x;

/* ---------- SVG drawings ---------- */
function rectSVG(l, w) {
  const k = Math.min(190 / l, 120 / w);
  const rw = Math.max(l * k, 60), rh = Math.max(w * k, 40);
  const x = (300 - rw) / 2, y = (180 - rh) / 2 + 10;
  return `<svg viewBox="0 0 340 200" class="fig" role="img">
    <rect x="${x}" y="${y}" width="${rw}" height="${rh}" class="shape"/>
    <text x="${x + rw / 2}" y="${y - 10}" text-anchor="middle">${l} cm</text>
    <text x="${x + rw + 8}" y="${y + rh / 2 + 5}">${w} cm</text></svg>`;
}
function triSVG(b, h) {
  const k = Math.min(220 / b, 130 / h);
  const bw = Math.max(b * k, 80), th = Math.max(h * k, 50);
  const x = (320 - bw) / 2, y = 165, ax = x + bw * 0.35, ay = y - th;
  return `<svg viewBox="0 0 340 200" class="fig" role="img">
    <polygon points="${x},${y} ${x + bw},${y} ${ax},${ay}" class="shape"/>
    <line x1="${ax}" y1="${ay}" x2="${ax}" y2="${y}" class="dash"/>
    <rect x="${ax}" y="${y - 10}" width="10" height="10" class="mark"/>
    <text x="${x + bw / 2}" y="${y + 22}" text-anchor="middle">${b} cm</text>
    <text x="${ax + 8}" y="${(ay + y) / 2}">${h} cm</text></svg>`;
}
function cuboidSVG(l, w, h) {
  const k = Math.min(170 / (l + w * 0.5), 120 / (h + w * 0.4));
  const L = l * k, H = h * k, D = w * k * 0.5;
  const x = (320 - L - D) / 2, y = 185 - 10;
  const dx = D, dy = -D * 0.8;
  return `<svg viewBox="0 0 340 210" class="fig" role="img">
    <polygon points="${x},${y - H} ${x + dx},${y - H + dy} ${x + L + dx},${y - H + dy} ${x + L},${y - H}" class="shape top"/>
    <polygon points="${x + L},${y} ${x + L},${y - H} ${x + L + dx},${y - H + dy} ${x + L + dx},${y + dy}" class="shape side"/>
    <rect x="${x}" y="${y - H}" width="${L}" height="${H}" class="shape"/>
    <text x="${x + L / 2}" y="${y + 20}" text-anchor="middle">${l} cm</text>
    <text x="${x - 8}" y="${y - H / 2 + 5}" text-anchor="end">${h} cm</text>
    <text x="${x + L + dx / 2 + 8}" y="${y + dy / 2 + 14}">${w} cm</text></svg>`;
}
function gridSVG(points) {
  const c = 28, ox = 40, oy = 262;
  let s = `<svg viewBox="0 0 300 290" class="fig grid" role="img">`;
  for (let i = 0; i <= 8; i++) {
    s += `<line x1="${ox + i * c}" y1="${oy}" x2="${ox + i * c}" y2="${oy - 8 * c}" class="gl"/>`;
    s += `<line x1="${ox}" y1="${oy - i * c}" x2="${ox + 8 * c}" y2="${oy - i * c}" class="gl"/>`;
    s += `<text x="${ox + i * c}" y="${oy + 18}" text-anchor="middle" class="ax">${i}</text>`;
    if (i) s += `<text x="${ox - 10}" y="${oy - i * c + 5}" text-anchor="end" class="ax">${i}</text>`;
  }
  s += `<line x1="${ox}" y1="${oy}" x2="${ox + 8 * c + 10}" y2="${oy}" class="axis"/>`;
  s += `<line x1="${ox}" y1="${oy}" x2="${ox}" y2="${oy - 8 * c - 10}" class="axis"/>`;
  for (const [lab, px, py] of points) {
    s += `<circle cx="${ox + px * c}" cy="${oy - py * c}" r="6" class="pt"/>`;
    s += `<text x="${ox + px * c + 9}" y="${oy - py * c - 8}" class="pl">${lab}</text>`;
  }
  return s + '</svg>';
}
function barSVG(labels, values, unitLabel) {
  const max = Math.ceil(Math.max(...values) / 10) * 10;
  const ox = 46, oy = 200, H = 170, bw = 44, gap = 22;
  let s = `<svg viewBox="0 0 340 236" class="fig" role="img">`;
  for (let v = 0; v <= max; v += 10) {
    const y = oy - (v / max) * H;
    s += `<line x1="${ox}" y1="${y}" x2="${ox + 4 * (bw + gap) + 4}" y2="${y}" class="gl"/>`;
    s += `<text x="${ox - 6}" y="${y + 4}" text-anchor="end" class="ax">${v}</text>`;
  }
  values.forEach((v, i) => {
    const x = ox + 12 + i * (bw + gap), h = (v / max) * H;
    s += `<rect x="${x}" y="${oy - h}" width="${bw}" height="${h}" class="bar b${i}"/>`;
    s += `<text x="${x + bw / 2}" y="${oy + 18}" text-anchor="middle" class="ax">${labels[i]}</text>`;
  });
  s += `<line x1="${ox}" y1="${oy}" x2="${ox}" y2="${oy - H - 8}" class="axis"/>`;
  s += `<line x1="${ox}" y1="${oy}" x2="${ox + 4 * (bw + gap) + 4}" y2="${oy}" class="axis"/>`;
  s += `<text x="12" y="${oy - H / 2}" class="ax" transform="rotate(-90 12 ${oy - H / 2})" text-anchor="middle">${unitLabel}</text>`;
  return s + '</svg>';
}

/* ================= 1. WHOLE NUMBERS ================= */
const PRIMES = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
const ODD_COMPOSITE = [9, 15, 21, 25, 27, 33, 35, 39, 45, 49, 51, 55, 57, 63, 65, 69, 75, 77, 81, 85, 87, 91, 93, 95, 99];
const smallestFactor = (n) => { for (let d = 2; d < n; d++) if (n % d === 0) return d; return n; };

const whole = [
  function placeValue() {
    let n, pos, d;
    do { n = R(100000, 999999); pos = pick([5, 4, 3, 2]); d = Math.floor(n / 10 ** pos) % 10; } while (d === 0);
    const idx = 5 - pos;
    const shown = [...String(n)].map((c, i) => (i === idx ? `<u>${c}</u>` : c) + (i === 2 ? NB : '')).join('');
    const names = { 5: ['ratus ribu', 'hundred thousands'], 4: ['puluh ribu', 'ten thousands'], 3: ['ribu', 'thousands'], 2: ['ratus', 'hundreds'] };
    const ans = d * 10 ** pos;
    return {
      q: T(`Apakah nilai digit yang bergaris dalam nombor <b class="big">${shown}</b>?`,
           `What is the value of the underlined digit in <b class="big">${shown}</b>?`),
      ...mc(ans, [d * 10 ** (pos + 1), d * 10 ** (pos - 1), d, d * 10 ** (pos - 2)]),
      explain: T(`Digit ${d} berada di tempat <b>${names[pos][0]}</b>, jadi nilainya ${fmt(ans)}.`,
                 `The digit ${d} is in the <b>${names[pos][1]}</b> place, so its value is ${fmt(ans)}.`),
    };
  },
  function rounding() {
    const [p, ms, en] = pick([[1000, 'ribu', 'thousand'], [10000, 'puluh ribu', 'ten thousand'], [100000, 'ratus ribu', 'hundred thousand']]);
    let n; do n = R(100000, 999999); while (n % p === 0);
    const lo = Math.floor(n / p) * p, hi = lo + p, ans = Math.round(n / p) * p;
    const nd = Math.floor(n / (p / 10)) % 10;
    return {
      q: T(`Bundarkan <b class="big">${fmt(n)}</b> kepada ${ms} yang terdekat.`,
           `Round <b class="big">${fmt(n)}</b> to the nearest ${en}.`),
      ...mc(ans, [ans === lo ? hi : lo, Math.round(n / (p / 10)) * (p / 10), lo - p, hi + p]),
      explain: T(`Lihat digit di sebelah kanan tempat ${ms}, iaitu ${nd}. ${nd >= 5 ? 'Ia 5 atau lebih, jadi bundarkan ke atas' : 'Ia kurang daripada 5, jadi bundarkan ke bawah'}: <b>${fmt(ans)}</b>.`,
                 `Look at the digit to the right of the ${en}s place, which is ${nd}. ${nd >= 5 ? 'It is 5 or more, so round up' : 'It is less than 5, so round down'}: <b>${fmt(ans)}</b>.`),
    };
  },
  function addition() {
    const a = R(100000, 599999), b = R(10000, 399999), ans = a + b;
    return {
      q: `<b class="big">${fmt(a)} + ${fmt(b)} = ?</b>`,
      ...mc(ans, [ans + 1000, ans - 1000, ans + 10000, ans - 10000, ans + 100]),
      explain: T(`Tambah mengikut nilai tempat, bermula dari sa. Jangan lupa mengumpul semula. ${fmt(a)} + ${fmt(b)} = <b>${fmt(ans)}</b>`,
                 `Add by place value, starting from the ones. Remember to regroup. ${fmt(a)} + ${fmt(b)} = <b>${fmt(ans)}</b>`),
    };
  },
  function subtraction() {
    const a = R(500000, 999999), b = R(100000, a - 1000), ans = a - b;
    return {
      q: `<b class="big">${fmt(a)} − ${fmt(b)} = ?</b>`,
      ...mc(ans, [ans + 1000, ans - 1000, ans + 10000, ans - 10000, ans + 100]),
      explain: T(`Tolak mengikut nilai tempat dan kumpul semula jika perlu. Semak: ${fmt(ans)} + ${fmt(b)} = ${fmt(a)}.`,
                 `Subtract by place value and regroup when needed. Check: ${fmt(ans)} + ${fmt(b)} = ${fmt(a)}.`),
    };
  },
  function multiplication() {
    const a = R(1000, 25000), b = R(12, 99), ans = a * b;
    const tens = Math.floor(b / 10) * 10, ones = b % 10;
    return {
      q: `<b class="big">${fmt(a)} × ${b} = ?</b>`,
      ...mc(ans, [ans - a, ans + a, a * ones + a * Math.floor(b / 10), ans + 1000, ans - 10 * a]),
      explain: `${fmt(a)} × ${tens} = ${fmt(a * tens)}<br>${fmt(a)} × ${ones} = ${fmt(a * ones)}<br>${fmt(a * tens)} + ${fmt(a * ones)} = <b>${fmt(ans)}</b>`,
    };
  },
  function division() {
    const b = R(11, 60), q = R(1000, 15000), a = q * b;
    return {
      q: `<b class="big">${fmt(a)} ÷ ${b} = ?</b>`,
      ...mc(q, [q + 1, q - 1, q * 10, Math.floor(q / 10), q + 10]),
      explain: T(`${fmt(a)} ÷ ${b} = <b>${fmt(q)}</b>. Semak dengan darab: ${fmt(q)} × ${b} = ${fmt(a)}.`,
                 `${fmt(a)} ÷ ${b} = <b>${fmt(q)}</b>. Check by multiplying: ${fmt(q)} × ${b} = ${fmt(a)}.`),
    };
  },
  function prime() {
    const ans = pick(PRIMES), w = shuffle(ODD_COMPOSITE).slice(0, 3), f = smallestFactor(w[0]);
    return {
      q: T('Antara berikut, yang manakah <b>nombor perdana</b>?', 'Which of the following is a <b>prime number</b>?'),
      ...mc(ans, w),
      explain: T(`${ans} hanya boleh dibahagi tepat dengan 1 dan ${ans} sahaja, jadi ia nombor perdana. Contoh bukan perdana: ${w[0]} = ${f} × ${w[0] / f}.`,
                 `${ans} can only be divided exactly by 1 and ${ans}, so it is prime. A non-prime example: ${w[0]} = ${f} × ${w[0] / f}.`),
    };
  },
  function wordProblem() {
    const v = R(1, 3);
    if (v === 1) {
      const a = R(200000, 900000), b = R(50000, a - 10000), ans = a - b;
      return {
        q: T(`Sebuah kilang menghasilkan ${fmt(a)} tin minuman. Sebanyak ${fmt(b)} tin telah dijual. Berapakah tin yang belum dijual?`,
             `A factory made ${fmt(a)} cans of drinks. ${fmt(b)} cans were sold. How many cans are not sold yet?`),
        ...mc(ans, [a + b, ans + 1000, ans - 10000, ans + 100]),
        explain: `${fmt(a)} − ${fmt(b)} = <b>${fmt(ans)}</b>`,
      };
    }
    if (v === 2) {
      const k = R(12, 48), n = R(150, 2500), ans = k * n;
      return {
        q: T(`Setiap kotak mengandungi ${k} batang pensel. Berapakah jumlah pensel dalam ${fmt(n)} kotak?`,
             `Each box has ${k} pencils. How many pencils are there in ${fmt(n)} boxes?`),
        ...mc(ans, [ans - n, ans + n, k + n, ans + 1000]),
        explain: `${fmt(n)} × ${k} = <b>${fmt(ans)}</b>`,
      };
    }
    const n = R(12, 48), per = R(150, 2000), total = n * per;
    return {
      q: T(`Sebanyak ${fmt(total)} buah buku dibahagikan sama banyak kepada ${n} buah sekolah. Berapakah buku yang diterima oleh setiap sekolah?`,
           `${fmt(total)} books are shared equally among ${n} schools. How many books does each school get?`),
      ...mc(per, [per + 1, per - 1, per * 10, per + 10]),
      explain: `${fmt(total)} ÷ ${n} = <b>${fmt(per)}</b>`,
    };
  },
];

/* ================= 2. FRACTIONS ================= */
const fractions = [
  function improperToMixed() {
    const b = R(2, 9), w = R(1, 5), a = R(1, b - 1), n = w * b + a;
    const wr = [mixed(w + 1, a, b), w < b && w !== a ? mixed(a, w, b) : null, mixed(w, a, n), w > 1 ? mixed(w - 1, a, b) : null, a + 1 < b ? mixed(w, a + 1, b) : null, b - a !== a ? mixed(w, b - a, b) : null, mixed(w + 2, a, b), frac(w + a, b)];
    return {
      q: T(`Tukarkan ${frac(n, b)} kepada nombor bercampur.`, `Convert ${frac(n, b)} to a mixed number.`),
      ...mc(mixed(w, a, b), wr.filter(Boolean), id),
      explain: T(`${n} ÷ ${b} = ${w} baki ${a}, jadi ${frac(n, b)} = <b>${mixed(w, a, b)}</b>`,
                 `${n} ÷ ${b} = ${w} remainder ${a}, so ${frac(n, b)} = <b>${mixed(w, a, b)}</b>`),
    };
  },
  function mixedToImproper() {
    const b = R(2, 9), w = R(1, 6), a = R(1, b - 1), n = w * b + a;
    return {
      q: T(`Tukarkan ${mixed(w, a, b)} kepada pecahan tak wajar.`, `Convert ${mixed(w, a, b)} to an improper fraction.`),
      ...mc(frac(n, b), [frac(w + a, b), frac(w * a + b, b), frac(n + b, b), frac(n - 1, b), frac(n + 1, b), frac(w * b, b), frac(n, w * b)], id),
      explain: `${w} × ${b} + ${a} = ${n}, ${T('jadi', 'so')} ${mixed(w, a, b)} = <b>${frac(n, b)}</b>`,
    };
  },
  function addFractions() {
    const d1 = pick([2, 3, 4, 5, 6]), m = d1 >= 5 ? 2 : pick([2, 3]), d2 = d1 * m;
    const a1 = R(1, d1 - 1), a2 = R(1, d2 - 1), n = a1 * m + a2;
    const ans = showFrac(n, d2);
    return {
      q: T(`${frac(a1, d1)} + ${frac(a2, d2)} = ?<br><small>Berikan jawapan dalam bentuk termudah.</small>`,
           `${frac(a1, d1)} + ${frac(a2, d2)} = ?<br><small>Give the answer in its simplest form.</small>`),
      ...mc(ans, [showFrac(a1 + a2, d1 + d2), showFrac(a1 + a2, d2), showFrac(n + 1, d2), n > 1 ? showFrac(n - 1, d2) : null, showFrac(n + 2, d2)], id),
      explain: T(`Samakan penyebut dahulu: ${frac(a1, d1)} = ${frac(a1 * m, d2)}.<br>${frac(a1 * m, d2)} + ${frac(a2, d2)} = ${frac(n, d2)} = <b>${ans}</b>`,
                 `Make the denominators the same first: ${frac(a1, d1)} = ${frac(a1 * m, d2)}.<br>${frac(a1 * m, d2)} + ${frac(a2, d2)} = ${frac(n, d2)} = <b>${ans}</b>`),
    };
  },
  function subtractFractions() {
    const d1 = pick([2, 3, 4, 5]), m = pick([2, 3]), d2 = d1 * m;
    const w = R(1, 4), a1 = R(1, d1 - 1), a2 = R(1, d2 - 1);
    const n = (w * d1 + a1) * m - a2, ans = showFrac(n, d2);
    return {
      q: T(`${mixed(w, a1, d1)} − ${frac(a2, d2)} = ?<br><small>Berikan jawapan dalam bentuk termudah.</small>`,
           `${mixed(w, a1, d1)} − ${frac(a2, d2)} = ?<br><small>Give the answer in its simplest form.</small>`),
      ...mc(ans, [showFrac(n + 1, d2), n > 1 ? showFrac(n - 1, d2) : null, showFrac(n + d2, d2), n > d2 ? showFrac(n - d2, d2) : null, showFrac(n + 2, d2)], id),
      explain: T(`Tukar kepada penyebut ${d2}: ${mixed(w, a1, d1)} = ${frac((w * d1 + a1) * m, d2)}.<br>${frac((w * d1 + a1) * m, d2)} − ${frac(a2, d2)} = ${frac(n, d2)} = <b>${ans}</b>`,
                 `Change to denominator ${d2}: ${mixed(w, a1, d1)} = ${frac((w * d1 + a1) * m, d2)}.<br>${frac((w * d1 + a1) * m, d2)} − ${frac(a2, d2)} = ${frac(n, d2)} = <b>${ans}</b>`),
    };
  },
  function fractionOfQuantity() {
    const b = pick([2, 3, 4, 5, 6, 8, 10]), a = R(1, b - 1), unit = R(4, 60), qty = b * unit, ans = a * unit;
    const name = pick(NAMES);
    return {
      q: T(`${name} ada ${qty} biji guli. Dia memberikan ${frac(a, b)} daripada guli itu kepada adiknya. Berapakah biji guli yang diberikan?`,
           `${name} has ${qty} marbles. ${name} gives ${frac(a, b)} of the marbles to a younger sibling. How many marbles are given away?`),
      ...mc(ans, [unit, qty - ans, ans + unit, ans - unit]),
      explain: `${qty} ÷ ${b} = ${unit}<br>${unit} × ${a} = <b>${ans}</b>`,
    };
  },
  function fractionTimesWhole() {
    const b = pick([3, 4, 5, 6, 8, 9]), a = R(1, b - 1), n = R(2, 12), ans = showFrac(a * n, b);
    return {
      q: T(`${frac(a, b)} × ${n} = ?<br><small>Berikan jawapan dalam bentuk termudah.</small>`,
           `${frac(a, b)} × ${n} = ?<br><small>Give the answer in its simplest form.</small>`),
      ...mc(ans, [showFrac(a + n, b), showFrac(a * n + 1, b), showFrac(a, b * n), showFrac(a * n + b, b), showFrac(a * n - 1, b)], id),
      explain: T(`Darab pengangka dengan ${n}: ${frac(`${a} × ${n}`, b)} = ${frac(a * n, b)} = <b>${ans}</b>`,
                 `Multiply the numerator by ${n}: ${frac(`${a} × ${n}`, b)} = ${frac(a * n, b)} = <b>${ans}</b>`),
    };
  },
];

/* ================= 3. DECIMALS ================= */
const decimals = [
  function addDecimals() {
    const a = R(1000, 99999) / 1000, b = R(10, 9999) / 100, ans = dec(a + b);
    return {
      q: `<b class="big">${fmt(a)} + ${fmt(b)} = ?</b>`,
      ...mc(ans, [dec(a + b / 10), dec(ans + 0.1), dec(ans - 0.01), dec(ans + 1)]),
      explain: T(`Susun nombor supaya titik perpuluhan sebaris, kemudian tambah. ${fmt(a)} + ${fmt(b)} = <b>${fmt(ans)}</b>`,
                 `Line up the decimal points, then add. ${fmt(a)} + ${fmt(b)} = <b>${fmt(ans)}</b>`),
    };
  },
  function subtractDecimals() {
    const a = R(20000, 99999) / 1000, b = R(100, Math.floor(a * 100) - 1) / 100, ans = dec(a - b);
    return {
      q: `<b class="big">${fmt(a)} − ${fmt(b)} = ?</b>`,
      ...mc(ans, [dec(ans + 0.1), dec(ans - 0.1), dec(ans + 0.01), dec(ans + 1)]),
      explain: T(`Susun titik perpuluhan sebaris, kemudian tolak. Semak: ${fmt(ans)} + ${fmt(b)} = ${fmt(a)}.`,
                 `Line up the decimal points, then subtract. Check: ${fmt(ans)} + ${fmt(b)} = ${fmt(a)}.`),
    };
  },
  function multiplyBy10s() {
    const x = R(1, 9999) / 1000, m = pick([10, 100, 1000]), ans = dec(x * m);
    const z = String(m).length - 1;
    return {
      q: `<b class="big">${fmt(x)} × ${fmt(m)} = ?</b>`,
      ...mc(ans, [dec(ans / 10), dec(ans * 10), dec(ans / 100), dec(ans * 100)]),
      explain: T(`Darab dengan ${fmt(m)}: alihkan titik perpuluhan <b>${z}</b> tempat ke kanan. Jawapan: <b>${fmt(ans)}</b>`,
                 `Multiplying by ${fmt(m)}: move the decimal point <b>${z}</b> place${z > 1 ? 's' : ''} to the right. Answer: <b>${fmt(ans)}</b>`),
    };
  },
  function divideBy10s() {
    const x = R(1, 9999) / 10, m = pick([10, 100, 1000]), ans = dec(x / m);
    const z = String(m).length - 1;
    return {
      q: `<b class="big">${fmt(x)} ÷ ${fmt(m)} = ?</b>`,
      ...mc(ans, [dec(ans / 10), dec(ans * 10), dec(ans * 100), dec(ans / 100)]),
      explain: T(`Bahagi dengan ${fmt(m)}: alihkan titik perpuluhan <b>${z}</b> tempat ke kiri. Jawapan: <b>${fmt(ans)}</b>`,
                 `Dividing by ${fmt(m)}: move the decimal point <b>${z}</b> place${z > 1 ? 's' : ''} to the left. Answer: <b>${fmt(ans)}</b>`),
    };
  },
  function multiplyDecimal() {
    const x = R(101, 999) / 100, n = R(2, 9), ans = dec(x * n);
    return {
      q: `<b class="big">${fmt(x)} × ${n} = ?</b>`,
      ...mc(ans, [dec(ans * 10), dec(ans / 10), dec(ans + 0.1), dec(ans - 0.1), dec(x + n)]),
      explain: T(`Darab seperti nombor bulat: ${Math.round(x * 100)} × ${n} = ${Math.round(x * 100) * n}. Ada 2 tempat perpuluhan, jadi jawapannya <b>${fmt(ans)}</b>.`,
                 `Multiply as whole numbers: ${Math.round(x * 100)} × ${n} = ${Math.round(x * 100) * n}. There are 2 decimal places, so the answer is <b>${fmt(ans)}</b>.`),
    };
  },
  function fractionToDecimal() {
    const b = pick([2, 4, 5, 10, 20, 25, 50, 100]); let a;
    do a = R(1, b - 1); while (gcd(a, b) !== 1 && b !== 100 && b !== 10);
    const ans = dec(a / b);
    const m = 100 / b;
    return {
      q: T(`Tukarkan ${frac(a, b)} kepada nombor perpuluhan.`, `Convert ${frac(a, b)} to a decimal.`),
      ...mc(ans, [dec(a / 10), dec(ans * 10), dec(ans + 0.1), dec(ans / 10), Number(`${a}.${b}`)]),
      explain: Number.isInteger(m)
        ? `${frac(a, b)} = ${frac(`${a} × ${m}`, `${b} × ${m}`)} = ${frac(a * m, 100)} = <b>${fmt(ans)}</b>`
        : `${a} ÷ ${b} = <b>${fmt(ans)}</b>`,
    };
  },
  function roundDecimals() {
    let X; do X = R(10001, 99999); while (X % 10 === 0);
    const p = pick([1, 2]), div = 10 ** (3 - p);
    const ans = Math.round(X / div) / 10 ** p, trunc = Math.floor(X / div) / 10 ** p, step = 10 ** -p;
    const f = (v) => v.toFixed(p);
    return {
      q: T(`Bundarkan <b class="big">${fmt(X / 1000)}</b> kepada ${p} tempat perpuluhan.`,
           `Round <b class="big">${fmt(X / 1000)}</b> to ${p} decimal place${p > 1 ? 's' : ''}.`),
      ...mc(ans, [trunc, dec(ans + step), dec(ans - step), dec(trunc + step)], f, step),
      explain: T(`Lihat digit selepas tempat perpuluhan ke-${p}. Jika 5 atau lebih, bundarkan ke atas. Jawapan: <b>${f(ans)}</b>`,
                 `Look at the digit after decimal place ${p}. If it is 5 or more, round up. Answer: <b>${f(ans)}</b>`),
    };
  },
];

/* ================= 4. PERCENTAGES ================= */
const pct = (v) => fmt(v) + '%';
const percentages = [
  function fractionToPercent() {
    const b = pick([2, 4, 5, 10, 20, 25, 50]); let a;
    do a = R(1, b - 1); while (gcd(a, b) !== 1 && b > 10);
    const ans = (a * 100) / b, m = 100 / b;
    return {
      q: T(`Tukarkan ${frac(a, b)} kepada peratus.`, `Convert ${frac(a, b)} to a percentage.`),
      ...mc(ans, [a, b, ans + 10, ans - 5, a * 10], pct),
      explain: `${frac(a, b)} = ${frac(`${a} × ${m}`, `${b} × ${m}`)} = ${frac(a * m, 100)} = <b>${pct(ans)}</b>`,
    };
  },
  function decimalToPercent() {
    const v = R(1, 99), x = v / 100;
    return {
      q: T(`Tukarkan <b class="big">${fmt(x)}</b> kepada peratus.`, `Convert <b class="big">${fmt(x)}</b> to a percentage.`),
      ...mc(v, [x, v / 10, v * 10, v + 10], pct),
      explain: T(`Darab dengan 100: ${fmt(x)} × 100 = <b>${pct(v)}</b>`, `Multiply by 100: ${fmt(x)} × 100 = <b>${pct(v)}</b>`),
    };
  },
  function mixedToPercent() {
    const w = R(1, 2), [a, b] = pick([[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [3, 10], [7, 10], [9, 10]]);
    const ans = ((w * b + a) * 100) / b;
    return {
      q: T(`Tukarkan ${mixed(w, a, b)} kepada peratus.`, `Convert ${mixed(w, a, b)} to a percentage.`),
      ...mc(ans, [(a * 100) / b, w * 100 + a, ans + 100, ans - 10], pct),
      explain: `${w} = ${w * 100}%, ${frac(a, b)} = ${pct((a * 100) / b)}<br>${w * 100}% + ${pct((a * 100) / b)} = <b>${pct(ans)}</b>`,
    };
  },
  function percentOfQuantity() {
    const p = pick([5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 80]), qty = R(2, 50) * 20, ans = (qty * p) / 100;
    return {
      q: T(`Daripada ${qty} orang murid, ${p}% suka bermain bola sepak. Berapakah bilangan murid yang suka bermain bola sepak?`,
           `Out of ${qty} pupils, ${p}% like playing football. How many pupils like playing football?`),
      ...mc(ans, [qty - ans, ans * 10, ans + qty / 10, p]),
      explain: `${frac(p, 100)} × ${qty} = <b>${fmt(ans)}</b>`,
    };
  },
  function percentWord() {
    const p = pick([20, 25, 30, 35, 40, 45, 55, 60, 65]), qty = R(4, 30) * 20;
    const boys = (qty * p) / 100, ans = qty - boys;
    return {
      q: T(`Sebuah sekolah mempunyai ${qty} orang murid. ${p}% daripadanya ialah murid lelaki. Berapakah bilangan murid perempuan?`,
           `A school has ${qty} pupils. ${p}% of them are boys. How many girls are there?`),
      ...mc(ans, [boys, qty - p, ans + 10, ans - 10]),
      explain: T(`Murid perempuan = 100% − ${p}% = ${100 - p}%.<br>${frac(100 - p, 100)} × ${qty} = <b>${fmt(ans)}</b>`,
                 `Girls = 100% − ${p}% = ${100 - p}%.<br>${frac(100 - p, 100)} × ${qty} = <b>${fmt(ans)}</b>`),
    };
  },
];

/* ================= 5. MONEY (all values in sen) ================= */
const ITEMS = [
  ['beg sekolah', 'a school bag', 2500, 8000], ['buku cerita', 'a storybook', 800, 3500], ['kasut sukan', 'sports shoes', 3000, 12000],
  ['kotak pensel', 'a pencil box', 500, 2000], ['botol air', 'a water bottle', 900, 3000], ['baju sekolah', 'a school shirt', 1500, 4500],
];
const price = (lo, hi) => R(lo / 10, hi / 10) * 10;
const money = [
  function addMoney() {
    const a = price(10000, 5000000), b = price(1000, 2000000), ans = a + b;
    return {
      q: `<b class="big">${rm(a)} + ${rm(b)} = ?</b>`,
      ...mc(ans, [ans + 100, ans - 100, ans + 1000, ans - 1000, ans + 10], rm),
      explain: T(`Susun titik perpuluhan sebaris dan tambah. Jawapan: <b>${rm(ans)}</b>`, `Line up the decimal points and add. Answer: <b>${rm(ans)}</b>`),
    };
  },
  function change() {
    const [i1, i2] = shuffle(ITEMS).slice(0, 2);
    const p1 = price(i1[2], i1[3]), p2 = price(i2[2], i2[3]), sum = p1 + p2;
    const pay = sum < 5000 ? 5000 : sum < 10000 ? 10000 : 20000, ans = pay - sum;
    const name = pick(NAMES);
    return {
      q: T(`${name} membeli ${i1[0]} berharga ${rm(p1)} dan ${i2[0]} berharga ${rm(p2)}. Dia membayar dengan ${rm(pay)}. Berapakah baki wangnya?`,
           `${name} buys ${i1[1]} for ${rm(p1)} and ${i2[1]} for ${rm(p2)}, and pays with ${rm(pay)}. How much change is given?`),
      ...mc(ans, [ans + 100, ans - 100, ans + 1000, ans + 10, sum], rm),
      explain: `${rm(p1)} + ${rm(p2)} = ${rm(sum)}<br>${rm(pay)} − ${rm(sum)} = <b>${rm(ans)}</b>`,
    };
  },
  function multiplyMoney() {
    const p = price(250, 5000), n = R(12, 99), ans = p * n;
    return {
      q: T(`Harga sekeping tiket ialah ${rm(p)}. Berapakah harga ${n} keping tiket?`, `One ticket costs ${rm(p)}. How much do ${n} tickets cost?`),
      ...mc(ans, [ans - p, ans + p, ans * 10, ans + 1000], rm),
      explain: `${rm(p)} × ${n} = <b>${rm(ans)}</b>`,
    };
  },
  function divideMoney() {
    const per = price(1000, 50000), n = R(2, 9), total = per * n;
    return {
      q: T(`Wang sebanyak ${rm(total)} dikongsi sama banyak oleh ${n} orang. Berapakah yang diterima oleh setiap orang?`,
           `${rm(total)} is shared equally among ${n} people. How much does each person get?`),
      ...mc(per, [per + 100, per - 100, per * 10, per + 10], rm),
      explain: `${rm(total)} ÷ ${n} = <b>${rm(per)}</b>`,
    };
  },
  function balance() {
    const p = price(1500, 9000), n = R(2, 6), cost = p * n;
    const budget = Math.ceil((cost + R(1000, 20000)) / 1000) * 1000, ans = budget - cost;
    const name = pick(NAMES);
    return {
      q: T(`${name} ada ${rm(budget)}. Dia membeli ${n} helai baju berharga ${rm(p)} sehelai. Berapakah baki wangnya?`,
           `${name} has ${rm(budget)} and buys ${n} shirts at ${rm(p)} each. How much money is left?`),
      ...mc(ans, [budget - p, ans + p, ans - 100, ans + 1000], rm),
      explain: `${rm(p)} × ${n} = ${rm(cost)}<br>${rm(budget)} − ${rm(cost)} = <b>${rm(ans)}</b>`,
    };
  },
  function savings() {
    const x = price(500, 15000), m = R(6, 24), ans = x * m, name = pick(NAMES);
    return {
      q: T(`${name} menyimpan ${rm(x)} setiap bulan. Berapakah jumlah simpanannya selepas ${m} bulan?`,
           `${name} saves ${rm(x)} every month. How much is saved after ${m} months?`),
      ...mc(ans, [ans + x, ans - x, x + m * 100, ans * 10], rm),
      explain: `${rm(x)} × ${m} = <b>${rm(ans)}</b>`,
    };
  },
];

/* ================= 6. TIME ================= */
const time = [
  function hoursToMinutes() {
    const h = R(2, 9), m = R(1, 11) * 5, ans = h * 60 + m;
    return {
      q: T(`${h} jam ${m} minit = ? minit`, `${h} hours ${m} minutes = ? minutes`),
      ...mc(ans, [h * 100 + m, h * 60 - m, (h + 1) * 60 + m, h * 60]),
      explain: T(`1 jam = 60 minit.<br>${h} × 60 = ${h * 60}<br>${h * 60} + ${m} = <b>${ans}</b> minit`,
                 `1 hour = 60 minutes.<br>${h} × 60 = ${h * 60}<br>${h * 60} + ${m} = <b>${ans}</b> minutes`),
    };
  },
  function minutesToHours() {
    let t; do t = R(26, 120) * 5; while (t % 60 === 0);
    const h = Math.floor(t / 60), m = t % 60;
    const naive = t % 100 < 60 && Math.floor(t / 100) !== h ? hmRaw(Math.floor(t / 100), t % 100) : null;
    return {
      q: T(`${t} minit = ?`, `${t} minutes = ?`),
      ...mc(hm(t), [hm(t + 60), hm(t - 60), hm(t + 10), naive, hm(t - 10)].filter(Boolean), id),
      explain: T(`${t} ÷ 60 = ${h} baki ${m}, jadi ${t} minit = <b>${hm(t)}</b>`, `${t} ÷ 60 = ${h} remainder ${m}, so ${t} minutes = <b>${hm(t)}</b>`),
    };
  },
  function unitsOfTime() {
    const v = R(1, 5);
    if (v <= 2) {
      const [ms, en, f] = v === 1 ? ['abad', 'centur', 100] : ['dekad', 'decade', 10];
      const n = R(2, 9), ans = n * f;
      const enName = en === 'centur' ? (n > 1 ? 'centuries' : 'century') : n > 1 ? 'decades' : 'decade';
      return {
        q: T(`${n} ${ms} = ? tahun`, `${n} ${enName} = ? years`),
        ...mc(ans, [n * (f === 100 ? 10 : 100), n * 12, ans + f, n * 1000]),
        explain: T(`1 ${ms} = ${f} tahun, jadi ${n} × ${f} = <b>${ans}</b> tahun`, `1 ${en === 'centur' ? 'century' : 'decade'} = ${f} years, so ${n} × ${f} = <b>${ans}</b> years`),
      };
    }
    const [bm, sm, be, se, f] = pick([['tahun', 'bulan', 'years', 'months', 12], ['minggu', 'hari', 'weeks', 'days', 7], ['hari', 'jam', 'days', 'hours', 24]]);
    const x = R(2, 9), y = R(1, f - 1), ans = x * f + y;
    return {
      q: T(`${x} ${bm} ${y} ${sm} = ? ${sm}`, `${x} ${be} ${y} ${se} = ? ${se}`),
      ...mc(ans, [x * 10 + y, x * 100 + y, (x + 1) * f + y, x * f - y]),
      explain: T(`1 ${bm} = ${f} ${sm}.<br>${x} × ${f} = ${x * f}<br>${x * f} + ${y} = <b>${ans}</b> ${sm}`,
                 `1 ${be.replace(/s$/, '')} = ${f} ${se}.<br>${x} × ${f} = ${x * f}<br>${x * f} + ${y} = <b>${ans}</b> ${se}`),
    };
  },
  function to24Hour() {
    const h12 = R(1, 12), m = R(0, 11) * 5, pm = Math.random() < 0.6;
    const h24 = pm ? (h12 === 12 ? 12 : h12 + 12) : h12 === 12 ? 0 : h12;
    const s = (h) => pad(h) + pad(m);
    const t12 = `${h12}:${pad(m)} ${pm ? 'p.m.' : 'a.m.'}`;
    return {
      q: T(`Tukarkan <b class="big">${t12}</b> kepada sistem 24 jam.`, `Convert <b class="big">${t12}</b> to the 24-hour system.`),
      ...mc(s(h24), [s((h24 + 12) % 24), s((h24 + 1) % 24), s((h24 + 23) % 24), s(h12)], (x) => T(`jam ${x}`, `${x} hours`)),
      explain: pm
        ? T(`Untuk waktu p.m. (selain 12 tengah hari), tambah 12 pada jam: ${h12} + 12 = ${h24 === 12 ? 12 : h24}. Jawapan: <b>jam ${s(h24)}</b>`,
            `For p.m. times (except 12 noon), add 12 to the hour: ${h12} + 12 = ${h24 === 12 ? 12 : h24}. Answer: <b>${s(h24)} hours</b>`)
        : T(`Untuk waktu a.m., tulis jam dengan 2 digit${h12 === 12 ? ' (12 tengah malam = 00)' : ''}. Jawapan: <b>jam ${s(h24)}</b>`,
            `For a.m. times, write the hour with 2 digits${h12 === 12 ? ' (12 midnight = 00)' : ''}. Answer: <b>${s(h24)} hours</b>`),
    };
  },
  function from24Hour() {
    const h24 = R(13, 23), m = R(0, 11) * 5, h12 = h24 - 12;
    const f = (h, ap) => `${h}:${pad(m)} ${ap}`;
    return {
      q: T(`Jam <b class="big">${pad(h24)}${pad(m)}</b> dalam sistem 12 jam ialah…`, `<b class="big">${pad(h24)}${pad(m)} hours</b> in the 12-hour system is…`),
      ...mc(f(h12, 'p.m.'), [f(h12, 'a.m.'), f((h12 + 1) % 12 || 12, 'p.m.'), f((h12 + 11) % 12 || 12, 'p.m.'), f((h12 + 2) % 12 || 12, 'p.m.')], id),
      explain: T(`${h24} − 12 = ${h12}. Waktu selepas tengah hari ialah p.m. Jawapan: <b>${f(h12, 'p.m.')}</b>`,
                 `${h24} − 12 = ${h12}. Times after noon are p.m. Answer: <b>${f(h12, 'p.m.')}</b>`),
    };
  },
  function duration() {
    const start = R(72, 168) * 5, dur = R(7, 60) * 5, end = start + dur;
    const t = (x) => pad(Math.floor(x / 60)) + pad(x % 60);
    return {
      q: T(`Sebuah bas bertolak pada jam ${t(start)} dan tiba di destinasi pada jam ${t(end)}. Berapa lamakah perjalanan itu?`,
           `A bus leaves at ${t(start)} hours and arrives at ${t(end)} hours. How long is the journey?`),
      ...mc(hm(dur), [hm(dur + 60), dur > 60 ? hm(dur - 60) : null, hm(dur + 40), hm(dur + 10), dur > 10 ? hm(dur - 10) : null].filter(Boolean), id),
      explain: T(`Kira dari jam ${t(start)} hingga jam ${t(end)}: <b>${hm(dur)}</b>`, `Count from ${t(start)} to ${t(end)}: <b>${hm(dur)}</b>`),
    };
  },
  function addTime() {
    const h1 = R(1, 4), m1 = R(4, 11) * 5, h2 = R(1, 3), m2 = R(4, 11) * 5, tot = (h1 + h2) * 60 + m1 + m2;
    return {
      q: T(`${h1} jam ${m1} minit + ${h2} jam ${m2} minit = ?`, `${h1} h ${m1} min + ${h2} h ${m2} min = ?`),
      ...mc(hm(tot), [m1 + m2 >= 60 ? hmRaw(h1 + h2, m1 + m2) : null, hm(tot + 60), hm(tot - 60), hm(tot + 10)].filter(Boolean), id),
      explain: T(`${m1} + ${m2} = ${m1 + m2} minit${m1 + m2 >= 60 ? ` = 1 jam ${m1 + m2 - 60} minit` : ''}.<br>Jumlah: <b>${hm(tot)}</b>`,
                 `${m1} + ${m2} = ${m1 + m2} minutes${m1 + m2 >= 60 ? ` = 1 hour ${m1 + m2 - 60} minutes` : ''}.<br>Total: <b>${hm(tot)}</b>`),
    };
  },
];

/* ================= 7. MEASUREMENT ================= */
const UNITS = [
  { big: 'km', small: 'm', f: 1000 }, { big: 'kg', small: 'g', f: 1000 }, { big: 'ℓ', small: 'ml', f: 1000 },
  { big: 'm', small: 'cm', f: 100 }, { big: 'cm', small: 'mm', f: 10 },
];
const measurement = [
  function bigToSmall() {
    const u = pick(UNITS), dp = u.f === 1000 ? pick([10, 100, 1000]) : u.f === 100 ? pick([10, 100]) : 10;
    const x = R(11, 9999) / dp, ans = dec(x * u.f);
    return {
      q: `<b class="big">${fmt(x)} ${u.big} = ? ${u.small}</b>`,
      ...mc(ans, [dec(ans / 10), dec(ans * 10), dec(ans / 100), dec(ans + u.f)]),
      explain: `1 ${u.big} = ${fmt(u.f)} ${u.small}<br>${fmt(x)} × ${fmt(u.f)} = <b>${fmt(ans)} ${u.small}</b>`,
    };
  },
  function smallToBig() {
    const u = pick(UNITS), y = R(5, u.f * 50), ans = dec(y / u.f);
    return {
      q: `<b class="big">${fmt(y)} ${u.small} = ? ${u.big}</b>`,
      ...mc(ans, [dec(ans * 10), dec(ans / 10), dec(ans * 100), dec(ans + 1)]),
      explain: `1 ${u.big} = ${fmt(u.f)} ${u.small}<br>${fmt(y)} ÷ ${fmt(u.f)} = <b>${fmt(ans)} ${u.big}</b>`,
    };
  },
  function fractionOfUnit() {
    const u = pick(UNITS.slice(0, 4)), b = u.f === 1000 ? pick([2, 4, 5, 8, 10]) : pick([2, 4, 5, 10]), a = R(1, b - 1);
    const ans = (u.f * a) / b;
    return {
      q: `${frac(a, b)} ${u.big} = ? ${u.small}`,
      ...mc(ans, [(u.f * a) / 10, u.f / b, ans * 10, u.f - ans, a * b * 10]),
      explain: `${fmt(u.f)} ÷ ${b} = ${fmt(u.f / b)}<br>${fmt(u.f / b)} × ${a} = <b>${fmt(ans)} ${u.small}</b>`,
    };
  },
  function addMass() {
    const k1 = R(1, 5), g1 = R(4, 19) * 50, k2 = R(1, 4), g2 = R(4, 19) * 50;
    const tot = (k1 + k2) * 1000 + g1 + g2, ans = dec(tot / 1000);
    return {
      q: T(`${k1} kg ${g1} g + ${k2} kg ${g2} g = ? kg`, `${k1} kg ${g1} g + ${k2} kg ${g2} g = ? kg`),
      ...mc(ans, [dec((tot - 1000) / 1000), dec(ans + 1), dec(ans + 0.1), dec(k1 + k2 + (g1 + g2) / 10000)]),
      explain: `${k1} kg ${g1} g = ${fmt(k1 * 1000 + g1)} g, ${k2} kg ${g2} g = ${fmt(k2 * 1000 + g2)} g<br>${T('Jumlah', 'Total')} = ${fmt(tot)} g = <b>${fmt(ans)} kg</b>`,
    };
  },
  function liquidLeft() {
    const x = pick([1.5, 2, 2.5, 3, 3.5]), y = R(3, Math.floor((x * 1000) / 50) - 2) * 50, ans = x * 1000 - y;
    return {
      q: T(`Sebuah botol mengandungi ${fmt(x)} ℓ jus. Sebanyak ${fmt(y)} ml jus dituang ke dalam gelas. Berapakah isi padu jus yang tinggal, dalam ml?`,
           `A bottle holds ${fmt(x)} ℓ of juice. ${fmt(y)} ml is poured into a glass. How much juice is left, in ml?`),
      ...mc(ans, [x * 1000 + y, x * 100 - y > 0 ? x * 100 - y : null, ans + 100, ans - 100]),
      explain: `${fmt(x)} ℓ = ${fmt(x * 1000)} ml<br>${fmt(x * 1000)} − ${fmt(y)} = <b>${fmt(ans)} ml</b>`,
    };
  },
  function ribbon() {
    const L = R(2, 9), n = pick([2, 4, 5, 8, 10]), ans = dec((L * 100) / n);
    return {
      q: T(`Seutas reben sepanjang ${L} m dipotong kepada ${n} bahagian yang sama panjang. Berapakah panjang setiap bahagian, dalam cm?`,
           `A ${L} m ribbon is cut into ${n} equal pieces. How long is each piece, in cm?`),
      ...mc(ans, [dec(L / n), dec((L * 1000) / n), dec(ans + 10), L * n * 10]),
      explain: `${L} m = ${L * 100} cm<br>${L * 100} ÷ ${n} = <b>${fmt(ans)} cm</b>`,
    };
  },
];

/* ================= 8. SPACE ================= */
const space = [
  function rectPerimeter() {
    const l = R(6, 30), w = R(3, l - 1), ans = 2 * (l + w);
    return {
      q: T('Berapakah <b>perimeter</b> segi empat tepat di bawah?', 'What is the <b>perimeter</b> of the rectangle below?'),
      svg: rectSVG(l, w),
      ...mc(ans, [l * w, l + w, 2 * l + w, l + 2 * w], (v) => `${fmt(v)} cm`),
      explain: T(`Perimeter = jumlah semua sisi<br>${l} + ${w} + ${l} + ${w} = <b>${ans} cm</b>`, `Perimeter = sum of all sides<br>${l} + ${w} + ${l} + ${w} = <b>${ans} cm</b>`),
    };
  },
  function rectArea() {
    const l = R(6, 25), w = R(3, l - 1), ans = l * w;
    return {
      q: T('Berapakah <b>luas</b> segi empat tepat di bawah?', 'What is the <b>area</b> of the rectangle below?'),
      svg: rectSVG(l, w),
      ...mc(ans, [2 * (l + w), ans + l, ans - w, l + w], (v) => `${fmt(v)} cm²`),
      explain: T(`Luas = panjang × lebar<br>${l} × ${w} = <b>${ans} cm²</b>`, `Area = length × width<br>${l} × ${w} = <b>${ans} cm²</b>`),
    };
  },
  function triangleArea() {
    const b = R(3, 12) * 2, h = R(4, 18), ans = (b * h) / 2;
    return {
      q: T('Berapakah <b>luas</b> segi tiga di bawah?', 'What is the <b>area</b> of the triangle below?'),
      svg: triSVG(b, h),
      ...mc(ans, [b * h, b + h, ans + b, ans - h], (v) => `${fmt(v)} cm²`),
      explain: T(`Luas segi tiga = ${frac(1, 2)} × tapak × tinggi<br>${frac(1, 2)} × ${b} × ${h} = <b>${ans} cm²</b>`,
                 `Area of a triangle = ${frac(1, 2)} × base × height<br>${frac(1, 2)} × ${b} × ${h} = <b>${ans} cm²</b>`),
    };
  },
  function cuboidVolume() {
    const l = R(4, 15), w = R(2, 8), h = R(2, 10), ans = l * w * h;
    return {
      q: T('Berapakah <b>isi padu</b> kuboid di bawah?', 'What is the <b>volume</b> of the cuboid below?'),
      svg: cuboidSVG(l, w, h),
      ...mc(ans, [l * w, l + w + h, 2 * (l * w + l * h + w * h), ans + l * w], (v) => `${fmt(v)} cm³`),
      explain: T(`Isi padu = panjang × lebar × tinggi<br>${l} × ${w} × ${h} = <b>${fmt(ans)} cm³</b>`, `Volume = length × width × height<br>${l} × ${w} × ${h} = <b>${fmt(ans)} cm³</b>`),
    };
  },
  function cubeVolume() {
    const s = R(2, 12), ans = s ** 3;
    return {
      q: T(`Sebuah kubus mempunyai sisi ${s} cm. Berapakah isi padu kubus itu?`, `A cube has sides of ${s} cm. What is its volume?`),
      svg: cuboidSVG(s, s, s),
      ...mc(ans, [s * s, 3 * s, 6 * s * s, ans + s], (v) => `${fmt(v)} cm³`),
      explain: `${s} × ${s} × ${s} = <b>${fmt(ans)} cm³</b>`,
    };
  },
  function squareFromArea() {
    const s = R(3, 12), A = s * s, ans = 4 * s;
    return {
      q: T(`Luas sebuah segi empat sama ialah ${A} cm². Berapakah perimeternya?`, `A square has an area of ${A} cm². What is its perimeter?`),
      ...mc(ans, [s, A, 2 * s, A * 4], (v) => `${fmt(v)} cm`),
      explain: T(`${s} × ${s} = ${A}, jadi sisinya ${s} cm.<br>Perimeter = 4 × ${s} = <b>${ans} cm</b>`, `${s} × ${s} = ${A}, so each side is ${s} cm.<br>Perimeter = 4 × ${s} = <b>${ans} cm</b>`),
    };
  },
];

/* ================= 9. COORDINATES, RATIO & RATE ================= */
const coord = (x, y) => `(${x}, ${y})`;
const ratio = [
  function readCoordinate() {
    const pts = []; const used = new Set();
    for (const lab of ['A', 'B', 'C']) {
      let x, y; do { x = R(1, 7); y = R(1, 7); } while (used.has(`${x},${y}`) || x === y);
      used.add(`${x},${y}`); pts.push([lab, x, y]);
    }
    const [lab, x, y] = pick(pts);
    return {
      q: T(`Apakah koordinat titik <b>${lab}</b>?`, `What are the coordinates of point <b>${lab}</b>?`),
      svg: gridSVG(pts),
      ...mc(coord(x, y), [coord(y, x), coord(x, y + 1), coord(x + 1, y), coord(x - 1 || x + 2, y)], id),
      explain: T(`Baca paksi-x (melintang) dahulu, kemudian paksi-y (menegak). Titik ${lab} = <b>${coord(x, y)}</b>`,
                 `Read the x-axis (across) first, then the y-axis (up). Point ${lab} = <b>${coord(x, y)}</b>`),
    };
  },
  function simplestRatio() {
    let p, q; do { p = R(1, 9); q = R(1, 9); } while (p === q || gcd(p, q) !== 1);
    const k = R(2, 9), a = p * k, b = q * k;
    return {
      q: T(`Nyatakan <b class="big">${a} : ${b}</b> dalam bentuk termudah.`, `Write <b class="big">${a} : ${b}</b> in its simplest form.`),
      ...mc(`${p} : ${q}`, [`${q} : ${p}`, `${a} : ${b}`, `${p + 1} : ${q}`, `${p} : ${q + 1}`], id),
      explain: T(`Bahagi kedua-dua nombor dengan ${k}: ${a} ÷ ${k} = ${p}, ${b} ÷ ${k} = ${q}. Jawapan: <b>${p} : ${q}</b>`,
                 `Divide both numbers by ${k}: ${a} ÷ ${k} = ${p}, ${b} ÷ ${k} = ${q}. Answer: <b>${p} : ${q}</b>`),
    };
  },
  function partToWhole() {
    let p, q; do { p = R(1, 7); q = R(1, 7); } while (p === q || gcd(p, q) !== 1);
    const k = R(2, 6), boys = p * k, girls = q * k, t = p + q;
    return {
      q: T(`Dalam sebuah kelas terdapat ${boys} orang murid lelaki dan ${girls} orang murid perempuan. Apakah nisbah murid lelaki kepada <b>jumlah murid</b>?`,
           `A class has ${boys} boys and ${girls} girls. What is the ratio of boys to <b>all pupils</b>?`),
      ...mc(`${p} : ${t}`, [`${p} : ${q}`, `${q} : ${p}`, `${t} : ${p}`, `${q} : ${t}`], id),
      explain: T(`Jumlah murid = ${boys} + ${girls} = ${boys + girls}.<br>${boys} : ${boys + girls} = <b>${p} : ${t}</b>`,
                 `Total pupils = ${boys} + ${girls} = ${boys + girls}.<br>${boys} : ${boys + girls} = <b>${p} : ${t}</b>`),
    };
  },
  function unitaryRate() {
    const per = price(50, 500), n1 = R(2, 6), n2 = R(7, 15), ans = per * n2;
    return {
      q: T(`Harga ${n1} batang pen ialah ${rm(per * n1)}. Berapakah harga ${n2} batang pen yang sama?`,
           `${n1} pens cost ${rm(per * n1)}. How much do ${n2} of the same pens cost?`),
      ...mc(ans, [per * n1 * n2, ans + per, ans - per, per * (n2 - n1)], rm),
      explain: T(`Harga 1 batang pen = ${rm(per * n1)} ÷ ${n1} = ${rm(per)}<br>${rm(per)} × ${n2} = <b>${rm(ans)}</b>`,
                 `1 pen costs ${rm(per * n1)} ÷ ${n1} = ${rm(per)}<br>${rm(per)} × ${n2} = <b>${rm(ans)}</b>`),
    };
  },
  function ratioShare() {
    let p, q; do { p = R(1, 7); q = R(1, 7); } while (p === q || gcd(p, q) !== 1);
    const k = R(3, 15), a = p * k, ans = q * k, n1 = pick(NAMES); let n2; do n2 = pick(NAMES); while (n2 === n1);
    return {
      q: T(`Nisbah bilangan setem ${n1} kepada ${n2} ialah ${p} : ${q}. ${n1} ada ${a} keping setem. Berapakah setem ${n2}?`,
           `The ratio of ${n1}'s stamps to ${n2}'s stamps is ${p} : ${q}. ${n1} has ${a} stamps. How many stamps does ${n2} have?`),
      ...mc(ans, [a + q, (p + q) * k, a * q, ans + k]),
      explain: T(`1 bahagian = ${a} ÷ ${p} = ${k}<br>${n2}: ${q} × ${k} = <b>${ans}</b>`, `1 part = ${a} ÷ ${p} = ${k}<br>${n2}: ${q} × ${k} = <b>${ans}</b>`),
    };
  },
];

/* ================= 10. DATA HANDLING ================= */
const list = (a) => a.join(', ');
const data = [
  function mean() {
    const v = Array.from({ length: 5 }, () => R(10, 60));
    const s0 = v.reduce((x, y) => x + y, 0); v[4] += (5 - (s0 % 5)) % 5;
    const sum = v.reduce((x, y) => x + y, 0), ans = sum / 5;
    return {
      q: T(`Markah ujian 5 orang murid ialah ${list(v)}. Berapakah <b>purata</b> markah mereka?`,
           `The test marks of 5 pupils are ${list(v)}. What is their <b>mean (average)</b> mark?`),
      ...mc(ans, [sum, ans + 1, ans - 1, ans + 5, [...v].sort((a, b) => a - b)[2]]),
      explain: T(`Purata = jumlah ÷ bilangan<br>${v.join(' + ')} = ${sum}<br>${sum} ÷ 5 = <b>${ans}</b>`,
                 `Mean = total ÷ number of items<br>${v.join(' + ')} = ${sum}<br>${sum} ÷ 5 = <b>${ans}</b>`),
    };
  },
  function mode() {
    const m = R(1, 10); const others = shuffle([...Array(10).keys()].map((i) => i + 1).filter((x) => x !== m)).slice(0, 4);
    const v = shuffle([m, m, m, ...others]);
    return {
      q: T(`Bilangan buku yang dibaca oleh 7 orang murid ialah ${list(v)}. Apakah <b>mod</b> bagi data ini?`,
           `The number of books read by 7 pupils is ${list(v)}. What is the <b>mode</b> of this data?`),
      ...mc(m, [...others, 3, Math.max(...v)]),
      explain: T(`Mod ialah nilai yang paling kerap muncul. ${m} muncul sebanyak 3 kali. Jawapan: <b>${m}</b>`,
                 `The mode is the value that appears most often. ${m} appears 3 times. Answer: <b>${m}</b>`),
    };
  },
  function median() {
    const n = pick([5, 7]); const set = new Set(); while (set.size < n) set.add(R(5, 50));
    const v = shuffle([...set]), s = [...v].sort((a, b) => a - b), mid = (n - 1) / 2, ans = s[mid];
    return {
      q: T(`Cari <b>median</b> bagi data berikut:<br><b class="big">${list(v)}</b>`, `Find the <b>median</b> of this data:<br><b class="big">${list(v)}</b>`),
      ...mc(ans, [v[mid], s[mid - 1], s[mid + 1], Math.round(s.reduce((a, b) => a + b, 0) / n)]),
      explain: T(`Susun dari kecil ke besar: ${list(s)}.<br>Nilai di tengah ialah <b>${ans}</b>.`, `Arrange from smallest to largest: ${list(s)}.<br>The middle value is <b>${ans}</b>.`),
    };
  },
  function range() {
    const set = new Set(); while (set.size < 6) set.add(R(10, 90));
    const v = shuffle([...set]), mx = Math.max(...v), mn = Math.min(...v), ans = mx - mn;
    return {
      q: T(`Cari <b>julat</b> bagi data berikut:<br><b class="big">${list(v)}</b>`, `Find the <b>range</b> of this data:<br><b class="big">${list(v)}</b>`),
      ...mc(ans, [mx, mn, mx + mn, ans + 10]),
      explain: T(`Julat = nilai terbesar − nilai terkecil<br>${mx} − ${mn} = <b>${ans}</b>`, `Range = largest − smallest<br>${mx} − ${mn} = <b>${ans}</b>`),
    };
  },
  function barChart() {
    const labels = T('Isn,Sel,Rab,Kha', 'Mon,Tue,Wed,Thu').split(',');
    const full = T('Isnin,Selasa,Rabu,Khamis', 'Monday,Tuesday,Wednesday,Thursday').split(',');
    const set = new Set(); while (set.size < 4) set.add(R(1, 8) * 10);
    const v = [...set], svg = barSVG(labels, v, T('Bilangan buku', 'Books sold'));
    if (Math.random() < 0.5) {
      const sum = v.reduce((a, b) => a + b, 0);
      return {
        q: T('Carta palang menunjukkan bilangan buku yang dijual dalam 4 hari. Berapakah <b>jumlah</b> buku yang dijual?',
             'The bar chart shows the number of books sold in 4 days. What is the <b>total</b> number of books sold?'),
        svg, ...mc(sum, [sum + 10, sum - 10, Math.max(...v), sum + 20]),
        explain: `${v.join(' + ')} = <b>${sum}</b>`,
      };
    }
    let i, j; do { i = R(0, 3); j = R(0, 3); } while (v[i] <= v[j]);
    const ans = v[i] - v[j];
    return {
      q: T(`Carta palang menunjukkan bilangan buku yang dijual dalam 4 hari. Berapakah lebihnya buku yang dijual pada hari ${full[i]} berbanding hari ${full[j]}?`,
           `The bar chart shows the number of books sold in 4 days. How many more books were sold on ${full[i]} than on ${full[j]}?`),
      svg, ...mc(ans, [v[i], v[j], v[i] + v[j], ans + 10]),
      explain: `${full[i]}: ${v[i]}, ${full[j]}: ${v[j]}<br>${v[i]} − ${v[j]} = <b>${ans}</b>`,
    };
  },
];

const TOPICS = [
  { id: 'whole', icon: '🔢', ms: 'Nombor Bulat & Operasi', en: 'Whole Numbers & Operations', gens: whole },
  { id: 'fractions', icon: '🍕', ms: 'Pecahan', en: 'Fractions', gens: fractions },
  { id: 'decimals', icon: '🧮', ms: 'Perpuluhan', en: 'Decimals', gens: decimals },
  { id: 'percent', icon: '💯', ms: 'Peratus', en: 'Percentages', gens: percentages },
  { id: 'money', icon: '💰', ms: 'Wang', en: 'Money', gens: money },
  { id: 'time', icon: '⏰', ms: 'Masa & Waktu', en: 'Time', gens: time },
  { id: 'measure', icon: '📏', ms: 'Ukuran & Sukatan', en: 'Measurement', gens: measurement },
  { id: 'space', icon: '📐', ms: 'Ruang', en: 'Shapes & Space', gens: space },
  { id: 'ratio', icon: '📍', ms: 'Koordinat, Nisbah & Kadaran', en: 'Coordinates, Ratio & Rate', gens: ratio },
  { id: 'data', icon: '📊', ms: 'Pengurusan Data', en: 'Data Handling', gens: data },
];

/* Build a quiz of n questions for a topic id ('mixed' = all topics). */
function buildQuiz(topicId, n = 10) {
  const pool = topicId === 'mixed' ? TOPICS : TOPICS.filter((t) => t.id === topicId);
  const qs = [], seen = new Set();
  let last = null, guard = 0;
  while (qs.length < n && guard++ < 500) {
    const topic = pick(pool);
    const gen = pick(topic.gens);
    if (gen === last && topic.gens.length > 1) continue;
    const q = gen();
    if (seen.has(q.q) || q.answer < 0 || q.options.length < 3) continue;
    seen.add(q.q); last = gen;
    qs.push({ ...q, topic: topic.id, gen: gen.name });
  }
  return qs;
}

if (typeof module !== 'undefined') module.exports = { TOPICS, buildQuiz, setLang: (l) => (LANG = l) };
