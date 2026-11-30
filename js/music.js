'use strict';
// ============================================================
// Процедурная чиптюн-музыка на WebAudio
// Шина: треки -> фильтр «темноты» -> приглушение по состоянию -> дакинг -> громкость -> микс
// Трек = форма из частей (A, A2, B...), каждая часть — свой ряд аккордов и своя мелодия.
// Переключение треков на границе такта с кроссфейдом; слой «hi» добавляет интенсивность.
// ============================================================
const NOTE_IDX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function noteMidi(n) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(n);
  if (!m) return null;
  return NOTE_IDX[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12;
}
const midiFreq = m => 440 * Math.pow(2, (m - 69) / 12);
function parseChord(name) {
  const m = /^([A-G])([#b]?)(m?)$/.exec(name);
  return { root: NOTE_IDX[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0), tones: m[3] ? [0, 3, 7] : [0, 4, 7] };
}
const secBase = s => s.replace(/\d+$/, '');
// значение для части: строка общая для всех частей, объект — по частям (A2 берёт A, если своего нет)
const pv = (x, sec) => (x == null ? null : typeof x === 'string' ? x : x[sec] ?? x[secBase(sec)] ?? null);

// Генераторы слоёв:
//  pad    — аккорд на весь такт (power: корень+квинта+октава)
//  bass   — x корень, o квинта, h октава
//  arp    — 0..2 ступени аккорда, 3 корень на октаву выше
//  melody — ноты по res шагов; '-' тянуть, '.' пауза
//  drums  — k бочка, s малый, h хэт, t том, w/q часовой «тик»/«так»; fill — сбивка в последнем такте части; crash — тарелка на смене части
// Параметры тембра: cut — фильтр низких частот слоя, vib — вибрато в центах, chorus — расстройка в центах
// only — в каких частях звучит слой; layer: 'hi' — слой интенсивности
const TRACKS = {
  title: { // загадочно и тихо
    gain: 1.25, bpm: 70, echo: 0.35, form: ['A', 'B', 'A2', 'B'],
    sections: { A: ['Am', 'F', 'C', 'G'], A2: ['Am', 'F', 'C', 'G'], B: ['Dm', 'Am', 'Bb', 'E'] },
    layers: [
      { gen: 'pad', wave: 'triangle', oct: 3, vol: 0.05, chorus: 7, cut: 2000 },
      { gen: 'arp', wave: 'triangle', oct: 4, vol: 0.04, cut: 3000, pat: '0.2.1.2.0.2.1.2.' },
      {
        gen: 'melody', wave: 'triangle', vol: 0.075, res: 2, vib: 12, cut: 3500, notes: {
          A: 'E5 - - - A5 - G5 E5 | F5 - - - C5 - - - | E5 - G5 - C6 - B5 G5 | D5 - - - - - . .',
          A2: 'E5 - - - A5 - B5 C6 | A5 - - - F5 - - - | G5 - E5 - C5 - D5 E5 | B4 - - - - - . .',
          B: 'F5 - - - A5 - D5 - | E5 - - - C5 - A4 - | D5 - F5 - Bb5 - A5 F5 | G#5 - - - E5 - - -',
        },
      },
      { gen: 'melody', wave: 'sine', vol: 0.03, res: 2, only: ['B'], notes: { B: '. . . . D6 - - - | . . . . E6 - - - | . . . . F6 - - - | . . . . B5 - - -' } },
    ],
  },
  village: { // уютно и спокойно
    gain: 1.1, bpm: 84, echo: 0.18, form: ['A', 'A2', 'B', 'A2'],
    sections: { A: ['F', 'Am', 'Bb', 'C'], A2: ['F', 'Am', 'Bb', 'C'], B: ['Dm', 'Bb', 'F', 'C'] },
    layers: [
      { gen: 'pad', wave: 'triangle', oct: 3, vol: 0.035, chorus: 6, cut: 1800 },
      { gen: 'bass', wave: 'triangle', oct: 2, vol: 0.13, pat: 'x.....o.x.....o.', len: 3 },
      { gen: 'arp', wave: 'pulse25', oct: 4, vol: 0.02, cut: 2000, pat: { A: '0...1...2...1...', B: '0.1.2.1.0.1.2.1.' } },
      {
        gen: 'melody', wave: 'triangle', vol: 0.08, res: 2, vib: 10, chorus: 4, cut: 4000, notes: {
          A: 'A5 - - G5 F5 - C5 - | E5 - C5 - E5 - A5 - | F5 - - D5 Bb4 - D5 F5 | E5 - - - G5 - - -',
          A2: 'A5 - - G5 F5 - A5 C6 | C6 - B5 A5 E5 - - - | D6 - C6 Bb5 F5 - D5 - | E5 - G5 - C5 - - -',
          B: 'D5 - F5 - A5 - - - | Bb5 - A5 - F5 - D5 - | C5 - F5 - A5 - C6 - | G5 - - - E5 - - -',
        },
      },
      { gen: 'melody', wave: 'sine', vol: 0.025, res: 2, only: ['B'], notes: { B: 'F6 - - - . . . . | D6 - - - . . . . | C6 - - - . . . . | E6 - - - . . . .' } },
      { gen: 'drums', vol: 0.6, k: 'x.......x.......', h: '....x.......x...', fill: { k: 'x.......x...x.x.', h: '....x...x.x.x.x.' } },
    ],
  },
  forest: { // мрачно и таинственно: андалузская каденция
    gain: 1.15, bpm: 74, echo: 0.32, form: ['A', 'A2', 'B', 'A2'],
    sections: { A: ['Dm', 'C', 'Bb', 'A'], A2: ['Dm', 'C', 'Bb', 'A'], B: ['Gm', 'Dm', 'Bb', 'A'] },
    layers: [
      { gen: 'pad', wave: 'triangle', oct: 3, vol: 0.045, chorus: 9, cut: 1400 },
      { gen: 'bass', wave: 'triangle', oct: 2, vol: 0.13, pat: 'x.......x.......', len: 6 },
      { gen: 'arp', wave: 'triangle', oct: 4, vol: 0.035, cut: 2500, pat: '0..1..2..1..2...' },
      {
        gen: 'melody', wave: 'pulse25', vol: 0.05, res: 2, vib: 14, cut: 1800, notes: {
          A: 'D5 - - - F5 - E5 D5 | E5 - - - G5 - - - | F5 - - D5 - - Bb4 - | C#5 - - - E5 - - -',
          A2: 'A5 - - - D6 - C6 A5 | G5 - - - E5 - C5 - | D5 - F5 - Bb5 - A5 G5 | A5 - - - - - . .',
          B: 'G5 - - - Bb5 - - - | A5 - - - F5 - D5 - | D6 - - - Bb5 - F5 - | E5 - - - C#5 - - -',
        },
      },
      { gen: 'drums', layer: 'hi', vol: 0.9, t: 'x.....x...x.....', k: 'x.......x.......', h: '..x...x...x...x.', fill: { t: 'x...x...x.x.xxxx', k: 'x.......x.......' } },
      { gen: 'bass', layer: 'hi', wave: 'pulse25', oct: 2, vol: 0.045, cut: 900, pat: 'x..x..x.x..x..x.', len: 1 },
    ],
  },
  cave: { // жутко: гул, капли, неаполитанский фа мажор
    gain: 0.85, bpm: 60, echo: 0.45, form: ['A', 'B', 'A2', 'B'],
    sections: { A: ['Em', 'Em', 'C', 'B'], A2: ['Em', 'Em', 'C', 'B'], B: ['Am', 'Em', 'F', 'B'] },
    layers: [
      { gen: 'pad', wave: 'sine', oct: 2, vol: 0.075, cut: 900 },
      { gen: 'pad', wave: 'triangle', oct: 3, vol: 0.025, chorus: 12, cut: 1200 },
      { gen: 'arp', wave: 'triangle', oct: 5, vol: 0.028, cut: 3000, pat: '0.......2...1...' },
      {
        gen: 'melody', wave: 'sine', vol: 0.05, res: 2, vib: 20, notes: {
          A: '. . . . B5 - - - | . . . . . . . . | . . E6 - - - . . | . . . . D#6 - - -',
          A2: '. . . . G5 - - - | . . . . B5 - - - | . . C6 - - - . . | . . . . F#5 - - -',
          B: '. . A5 - - - . . | . . . . G5 - - - | . . . . F5 - - - | . . . . D#5 - - -',
        },
      },
      { gen: 'drums', layer: 'hi', vol: 1, k: 'x..x............', t: '........x.......' },
      { gen: 'bass', layer: 'hi', wave: 'pulse25', oct: 2, vol: 0.05, cut: 700, pat: 'x...x...x...x...', len: 2 },
    ],
  },
  boss: { // тяжело: галоп, квинты, гармонический минор
    gain: 1.75, bpm: 132, echo: 0.1, form: ['A', 'A2', 'B', 'A2'],
    sections: { A: ['Am', 'Am', 'F', 'E'], A2: ['Am', 'Am', 'F', 'E'], B: ['Dm', 'F', 'Bb', 'E'] },
    layers: [
      { gen: 'pad', power: true, wave: 'sawtooth', oct: 3, vol: 0.028, chorus: 8, cut: 1200 },
      { gen: 'bass', wave: 'sawtooth', oct: 2, vol: 0.075, cut: 900, pat: 'x.xxx.xxx.xxx.xx', len: 1 },
      { gen: 'arp', wave: 'pulse25', oct: 4, vol: 0.024, cut: 2500, pat: { A: '0.1.2.3.2.1.0.1.', B: '0123012301230123' } },
      {
        gen: 'melody', wave: 'pulse25', vol: 0.05, res: 2, vib: 10, cut: 2600, notes: {
          A: 'A5 - - - C6 - B5 A5 | E5 - - - A5 - B5 C6 | A5 - - - F5 - A5 - | G#5 - - - B5 - E5 -',
          A2: 'A5 - C6 - E6 - D6 C6 | B5 - C6 - A5 - E5 - | F5 - A5 - C6 - A5 F5 | G#5 - B5 - E6 - - -',
          B: 'D5 - - - F5 - A5 - | C6 - - - A5 - F5 - | Bb5 - - - D6 - Bb5 F5 | E5 - G#5 - B5 - E6 -',
        },
      },
      { gen: 'drums', vol: 1, crash: true, k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', fill: { k: 'x...x...x.x.x.x.', s: '....x...x.xxxxxx', h: 'x.x.x.x.........' } },
      { gen: 'arp', layer: 'hi', wave: 'sawtooth', oct: 5, vol: 0.014, cut: 3000, pat: '3210321032103210' },
      { gen: 'bass', layer: 'hi', wave: 'square', oct: 1, vol: 0.05, cut: 600, pat: 'x.x.x.x.x.x.x.x.', len: 1 },
      { gen: 'drums', layer: 'hi', vol: 0.8, h: '.x.x.x.x.x.x.x.x', t: '..........x.x.x.' },
    ],
  },
  victory: { // светло, но без резкости
    gain: 1.07, bpm: 104, echo: 0.2, form: ['A', 'B', 'A2', 'B'],
    sections: { A: ['C', 'F', 'G', 'C'], A2: ['C', 'F', 'G', 'C'], B: ['Am', 'F', 'D', 'G'] },
    layers: [
      { gen: 'pad', wave: 'triangle', oct: 3, vol: 0.045, chorus: 6, cut: 2200 },
      { gen: 'bass', wave: 'triangle', oct: 2, vol: 0.13, pat: 'x...o...x...o...' },
      { gen: 'arp', wave: 'pulse25', oct: 4, vol: 0.022, cut: 2500, pat: '0.1.2.3.2.1.0.1.' },
      {
        gen: 'melody', wave: 'triangle', vol: 0.075, res: 2, vib: 10, chorus: 4, cut: 4000, notes: {
          A: 'C5 E5 G5 C6 - - G5 C6 | A5 - F5 A5 C6 - A5 - | B5 - G5 B5 D6 - B5 G5 | C6 - - - - - . .',
          A2: 'E6 - D6 C6 G5 - E5 G5 | A5 - C6 - F6 - E6 D6 | D6 - B5 - G5 - B5 D6 | C6 - - - G5 - C6 -',
          B: 'E5 - A5 - C6 - B5 A5 | F5 - A5 - C6 - A5 - | F#5 - A5 - D6 - C6 A5 | B5 - - - D6 - - -',
        },
      },
      { gen: 'drums', vol: 0.7, crash: true, k: 'x.......x.......', s: '....x.......x...', h: '..x...x...x...x.', fill: { k: 'x.......x.x.x.x.', s: '....x...x.x.xxxx' } },
    ],
  },
  spire: { // органный мрак Шпиля
    gain: 1, bpm: 76, echo: 0.3, form: ['A', 'A2', 'B', 'A2'],
    sections: { A: ['Cm', 'Ab', 'Eb', 'G'], A2: ['Cm', 'Ab', 'Eb', 'G'], B: ['Fm', 'Cm', 'Db', 'G'] },
    layers: [
      { gen: 'pad', wave: 'square', oct: 3, vol: 0.026, chorus: 6, cut: 1200 },
      { gen: 'pad', wave: 'sine', oct: 2, vol: 0.06, cut: 800 },
      { gen: 'arp', wave: 'triangle', oct: 4, vol: 0.03, cut: 2200, pat: '0.1.2.1.0.1.2.1.' },
      {
        gen: 'melody', wave: 'pulse25', vol: 0.05, res: 2, vib: 14, cut: 2000, notes: {
          A: 'G5 - - - Eb5 - C5 - | Ab5 - - - G5 - Eb5 - | Bb5 - - - G5 - Eb5 - | B4 - - - D5 - G5 -',
          A2: 'C6 - Bb5 - G5 - Eb5 - | C6 - - - Ab5 - - - | G5 - Bb5 - Eb6 - D6 - | D6 - - - B5 - - -',
          B: 'F5 - Ab5 - C6 - - - | G5 - - - Eb5 - C5 - | F5 - Ab5 - Db6 - - - | B5 - - - G5 - D5 -',
        },
      },
      { gen: 'drums', layer: 'hi', vol: 0.9, k: 'x.......x..x....', t: '....x.......x.x.', h: '..x...x...x...x.', fill: { t: 'x.x.x.x.xxxxxxxx', k: 'x.......x.......' } },
      { gen: 'bass', layer: 'hi', wave: 'pulse25', oct: 2, vol: 0.045, cut: 800, pat: 'x..x..x.x..x..x.', len: 1 },
    ],
  },
  final: { // Король Затмения: эпично и трагично
    gain: 1, bpm: 150, echo: 0.12, form: ['A', 'A2', 'B', 'A2'],
    sections: { A: ['Dm', 'Bb', 'Gm', 'A'], A2: ['Dm', 'Bb', 'Gm', 'A'], B: ['Bb', 'C', 'Dm', 'A'] },
    layers: [
      { gen: 'pad', power: true, wave: 'sawtooth', oct: 3, vol: 0.028, chorus: 8, cut: 1400 },
      { gen: 'bass', wave: 'sawtooth', oct: 2, vol: 0.075, cut: 900, pat: 'x.xxx.xxx.xxx.xx', len: 1 },
      { gen: 'arp', wave: 'pulse25', oct: 4, vol: 0.024, cut: 2600, pat: { A: '0123012301230123', B: '3210321032103210' } },
      {
        gen: 'melody', wave: 'pulse25', vol: 0.052, res: 2, vib: 10, cut: 2800, notes: {
          A: 'D6 - - - A5 - F5 - | Bb5 - - - D6 - F6 - | G5 - Bb5 - D6 - C6 Bb5 | C#6 - - - E6 - A5 -',
          A2: 'F6 - E6 - D6 - A5 - | F5 - Bb5 - D6 - F6 - | D6 - - - Bb5 - G5 - | A5 - C#6 - E6 - A5 -',
          B: 'D5 - F5 - Bb5 - D6 - | C6 - E6 - G5 - E5 - | F5 - - - D6 - A5 - | E6 - - - C#6 - A5 -',
        },
      },
      { gen: 'drums', vol: 1, crash: true, k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', fill: { k: 'x...x...x.x.x.x.', s: '....x...x.xxxxxx', h: 'x.x.x.x.........' } },
      { gen: 'arp', layer: 'hi', wave: 'sawtooth', oct: 5, vol: 0.014, cut: 3000, pat: '3210321032103210' },
      { gen: 'bass', layer: 'hi', wave: 'square', oct: 1, vol: 0.05, cut: 600, pat: 'x.x.x.x.x.x.x.x.', len: 1 },
      { gen: 'drums', layer: 'hi', vol: 0.8, h: '.x.x.x.x.x.x.x.x', t: '..........x.x.x.' },
    ],
  },
  grave: { // музыкальная шкатулка на кладбище: соль гармонический минор
    gain: 1.1, bpm: 66, echo: 0.4, form: ['A', 'A2', 'B', 'A2'],
    sections: { A: ['Gm', 'Eb', 'Cm', 'D'], A2: ['Gm', 'Eb', 'Cm', 'D'], B: ['Cm', 'Gm', 'Eb', 'D'] },
    layers: [
      { gen: 'pad', wave: 'sine', oct: 2, vol: 0.06, cut: 800 },
      { gen: 'pad', wave: 'triangle', oct: 3, vol: 0.028, chorus: 10, cut: 1300 },
      { gen: 'arp', wave: 'sine', oct: 5, vol: 0.032, cut: 4000, pat: '0.1.2.1.0.1.2.1.' },
      {
        gen: 'melody', wave: 'triangle', vol: 0.06, res: 2, vib: 16, cut: 3000, notes: {
          A: 'D5 - - - G5 - Bb5 A5 | G5 - - - Eb5 - - - | C5 - Eb5 - G5 - F5 Eb5 | F#5 - - - A5 - D5 -',
          A2: 'Bb5 - A5 - G5 - D5 - | Eb5 - G5 - Bb5 - - - | G5 - - - Eb5 - C5 - | D5 - - - - - . .',
          B: 'C6 - - - G5 - Eb5 - | D5 - - - Bb4 - G4 - | Eb5 - G5 - Bb5 - G5 - | A5 - - - F#5 - D5 -',
        },
      },
      { gen: 'melody', wave: 'sine', vol: 0.025, res: 2, only: ['B'], notes: { B: 'G6 - - - . . . . | D6 - - - . . . . | Bb5 - - - . . . . | F#6 - - - . . . .' } },
      { gen: 'drums', layer: 'hi', vol: 0.8, t: 'x.......x.......', k: 'x...............', h: '....x.......x...' },
      { gen: 'bass', layer: 'hi', wave: 'pulse25', oct: 2, vol: 0.045, cut: 700, pat: 'x..x....x..x....', len: 2 },
    ],
  },
  winter: { // вечная зима: колокольчики и ветер, ми минор
    gain: 1.05, bpm: 64, echo: 0.55, form: ['A', 'A2', 'B', 'A2'],
    sections: { A: ['Em', 'C', 'G', 'D'], A2: ['Em', 'C', 'Am', 'B'], B: ['Am', 'Em', 'C', 'B'] },
    layers: [
      { gen: 'pad', wave: 'sine', oct: 2, vol: 0.05, cut: 700 },
      { gen: 'pad', wave: 'triangle', oct: 3, vol: 0.024, chorus: 14, cut: 1500 },
      { gen: 'arp', wave: 'sine', oct: 6, vol: 0.02, cut: 6000, pat: '0...2...1...3...' },
      {
        gen: 'melody', wave: 'sine', vol: 0.055, res: 2, vib: 10, cut: 5000, notes: {
          A: 'B5 - - - G5 - E5 - | E5 - - - G5 - - - | D5 - - - B4 - D5 - | F#5 - - - - - . .',
          A2: 'G5 - - - B5 - A5 - | G5 - E5 - - - . . | C5 - E5 - A5 - G5 - | F#5 - - - D#5 - - -',
          B: 'A5 - - - E5 - C5 - | B4 - - - E5 - G5 - | E5 - - - G5 - C6 - | B5 - - - - - . .',
        },
      },
      { gen: 'drums', layer: 'hi', vol: 0.8, t: 'x.......x...x...', h: '..x...x...x...x.' },
      { gen: 'bass', layer: 'hi', wave: 'triangle', oct: 2, vol: 0.05, cut: 600, pat: 'x...x...x...x...', len: 2 },
    ],
  },
  clock: { // Сердце Часов: тик-так раз в секунду, бой колокольчиков, гул; при обрушении ход учащается и бьётся сердце
    gain: 1.2, bpm: 60, echo: 0.45, form: ['A', 'A2', 'B', 'A2'],
    sections: { A: ['Dm', 'Dm', 'Bb', 'A'], A2: ['Dm', 'Gm', 'Bb', 'A'], B: ['Gm', 'Dm', 'Eb', 'A'] },
    layers: [
      { gen: 'pad', wave: 'sine', oct: 2, vol: 0.05, cut: 600 },
      { gen: 'pad', wave: 'triangle', oct: 3, vol: 0.018, chorus: 9, cut: 1100 },
      { gen: 'drums', vol: 1, w: 'x.......x.......', q: '....x.......x...' },
      {
        gen: 'melody', wave: 'sine', vol: 0.05, res: 4, vib: 5, cut: 6000, notes: {
          A: 'A5 F5 E5 D5 | A4 - - - | . . . . | . . . .',
          A2: 'D5 F5 A5 G5 | Bb4 - - - | . . . . | C#5 - E5 -',
          B: 'G5 Bb5 D6 Bb5 | A5 - F5 - | Eb5 G5 Bb5 G5 | C#5 - E5 -',
        },
      },
      { gen: 'melody', wave: 'sine', vol: 0.02, res: 4, only: ['B'], notes: { B: '. . D6 - | . . A5 - | . . G6 - | . . A6 -' } },
      { gen: 'drums', layer: 'hi', vol: 1, w: '..x...x...x...x.', k: 'x..x....x..x....' },
      { gen: 'bass', layer: 'hi', wave: 'triangle', oct: 2, vol: 0.06, cut: 700, pat: 'x...x...x...x...', len: 1 },
    ],
  },
  slime: { // Мир Слизней: прыгучая шкатулка и булькающий бас, ре мажор
    gain: 1.1, bpm: 108, echo: 0.22, form: ['A', 'A2', 'B', 'A2'],
    sections: { A: ['D', 'Bm', 'G', 'A'], A2: ['D', 'Bm', 'G', 'A'], B: ['G', 'D', 'Em', 'A'] },
    layers: [
      { gen: 'pad', wave: 'triangle', oct: 3, vol: 0.03, chorus: 8, cut: 1600 },
      { gen: 'bass', wave: 'triangle', oct: 2, vol: 0.12, pat: 'x..x..o.x..x..o.', len: 1 },
      { gen: 'arp', wave: 'pulse25', oct: 5, vol: 0.018, cut: 3000, pat: '0.2.1.3.0.2.1.3.' },
      {
        gen: 'melody', wave: 'sine', vol: 0.07, res: 2, vib: 8, cut: 5000, notes: {
          A: 'F#5 - A5 - D6 - A5 F#5 | B5 - - - F#5 - D5 - | G5 - B5 - D6 - B5 G5 | A5 - - - E5 - C#5 -',
          A2: 'D6 - C#6 B5 A5 - F#5 - | B5 - A5 - F#5 - D5 - | E5 - G5 - B5 - D6 - | C#6 - - - A5 - - -',
          B: 'B5 - D6 - B5 - G5 - | A5 - F#5 - D5 - F#5 - | G5 - E5 - B4 - E5 - | E5 - - - C#5 - E5 -',
        },
      },
      { gen: 'drums', vol: 0.6, k: 'x.......x.......', h: '..x...x...x...x.', t: '......x.......x.' },
      { gen: 'drums', layer: 'hi', vol: 0.8, k: 'x...x...x...x...', s: '....x.......x...' },
    ],
  },
  newyear: { // Новый год в Аркхольме: бубенцы, колокольчики и весёлая мелодия, соль мажор
    gain: 1.1, bpm: 118, echo: 0.28, form: ['A', 'A2', 'B', 'A2'],
    sections: { A: ['G', 'Em', 'C', 'D'], A2: ['G', 'Em', 'Am', 'D'], B: ['C', 'G', 'Am', 'D'] },
    layers: [
      { gen: 'pad', wave: 'triangle', oct: 3, vol: 0.03, chorus: 6, cut: 1800 },
      { gen: 'bass', wave: 'triangle', oct: 2, vol: 0.11, pat: 'x...o...x...o...', len: 2 },
      { gen: 'arp', wave: 'sine', oct: 6, vol: 0.02, cut: 7000, pat: { A: '0.1.2.3.2.1.0.1.', B: '3.2.1.0.1.2.3.2.' } },
      {
        gen: 'melody', wave: 'triangle', vol: 0.075, res: 2, vib: 8, chorus: 3, cut: 4500, notes: {
          A: 'D5 - G5 - B5 - G5 - | B5 - A5 - G5 - E5 - | E5 - G5 - C6 - B5 A5 | A5 - - - F#5 - D5 -',
          A2: 'D5 - G5 - B5 - D6 - | E6 - D6 - B5 - G5 - | A5 - C6 - E6 - D6 C6 | B5 - - - A5 - - -',
          B: 'E5 - G5 - C6 - - - | D6 - B5 - G5 - - - | C6 - B5 - A5 - E5 - | F#5 - A5 - D6 - - -',
        },
      },
      { gen: 'melody', wave: 'sine', vol: 0.025, res: 2, only: ['B'], notes: { B: '. . . . G6 - - - | . . . . D6 - - - | . . . . E6 - - - | . . . . F#6 - - -' } },
      { gen: 'drums', vol: 0.55, k: 'x.......x.......', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx' },
      { gen: 'drums', layer: 'hi', vol: 0.7, k: 'x...x...x...x...', s: '....x..x....x...' },
    ],
  },
  backrooms: { // гул ламп дневного света и редкие ноты; при погоне — стук сердца
    gain: 1.2, bpm: 60, echo: 0.5, form: ['A', 'A2'],
    sections: { A: ['Cm', 'Cm', 'Db', 'Cm'], A2: ['Cm', 'Ab', 'Db', 'G'] },
    layers: [
      { gen: 'pad', power: true, wave: 'sawtooth', oct: 2, vol: 0.022, cut: 380 },
      { gen: 'melody', wave: 'sine', vol: 0.03, res: 2, vib: 25, notes: { A: '. . . . G5 - - - | . . . . . . . . | . . . . Ab5 - - . | . . . . . . . .', A2: '. . . . . . . . | Eb5 - - - . . . . | . . . . . . . . | . . . . B4 - - -' } },
      { gen: 'drums', layer: 'hi', vol: 1, k: 'x..x............' },
      { gen: 'bass', layer: 'hi', wave: 'sine', oct: 1, vol: 0.06, pat: 'x.......x.......', len: 4 },
    ],
  },
};

// разбор при загрузке: раскладываем форму по тактам, ноты по частям
for (const id in TRACKS) {
  const t = TRACKS[id];
  t.bars = [];
  t.form.forEach((sec, si) => {
    const chords = t.sections[sec].map(parseChord);
    const prev = t.form[(si + t.form.length - 1) % t.form.length];
    chords.forEach((chord, b) => t.bars.push({ sec, bar: b, chord, first: b === 0, last: b === chords.length - 1, newPart: b === 0 && secBase(prev) !== secBase(sec) }));
  });
  for (const L of t.layers) if (L.gen === 'melody') {
    L.seqs = {};
    const src = typeof L.notes === 'string' ? { '*': L.notes } : L.notes;
    for (const k in src) {
      L.seqs[k] = src[k].split(/\s+/).filter(x => x && x !== '|');
      for (const tok of L.seqs[k]) if (tok !== '-' && tok !== '.' && noteMidi(tok) === null) console.warn('Плохая нота', id, k, tok);
    }
  }
}

const FADE = 1.6;           // секунды кроссфейда
const LOOKAHEAD = 0.25;     // насколько вперёд планируются ноты
const ENV = {
  pad: { a: 0.4, d: 0.8, sus: 0.75, r: 0.8 },
  bass: { a: 0.008, d: 0.15, sus: 0.65, r: 0.06 },
  arp: { a: 0.004, d: 0.16, sus: 0, r: 0.08 },
  melody: { a: 0.025, d: 0.2, sus: 0.7, r: 0.15 },
};
const MusicEngine = {
  init(ctx, dest) {
    this.ctx = ctx; this.cur = null; this.old = []; this.want = null; this.hiTarget = 0;
    this.input = ctx.createGain();
    this.maxF = Math.min(16000, ctx.sampleRate / 2 - 100); // фильтр не выше частоты Найквиста
    this.filter = ctx.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = this.maxF; this.filter.Q.value = 0.7;
    this.stateG = ctx.createGain(); this.duckG = ctx.createGain(); this.vol = ctx.createGain();
    this.input.connect(this.filter); this.filter.connect(this.stateG); this.stateG.connect(this.duckG); this.duckG.connect(this.vol); this.vol.connect(dest);
    this.lastFreq = this.maxF; this.lastState = 1;
    this.waves = { pulse25: this.pulseWave(0.25) };
    const n = ctx.sampleRate; this.noise = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = this.noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return this;
  },
  pulseWave(duty) {
    const N = 24, re = new Float32Array(N), im = new Float32Array(N); // 24 гармоники: меньше «песка» сверху
    for (let k = 1; k < N; k++) im[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * duty);
    return this.ctx.createPeriodicWave(re, im);
  },
  // громкость ползунка 0..1 -> усиление: квадрат, чтобы изменение было слышно по всему ходу
  setVolume(v) { if (this.ctx) this.vol.gain.setTargetAtTime(1.2 * v * v, this.ctx.currentTime, 0.05); },
  // дакинг на отдельном узле, ползунок громкости не трогаем
  duck(db = -9, hold = 0.6) {
    if (!this.ctx) return;
    const g = this.duckG.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
    g.setTargetAtTime(Math.pow(10, db / 20), t, 0.03);
    g.setTargetAtTime(1, t + hold, 0.35);
  },
  osc(wave, freq, t) {
    const o = this.ctx.createOscillator();
    if (this.waves[wave]) o.setPeriodicWave(this.waves[wave]); else o.type = wave;
    o.frequency.setValueAtTime(freq, t);
    return o;
  },
  voice(t, freq, dur, L, dest, env, velo = 1) {
    const c = this.ctx, v = L.vol * velo * (L.chorus ? 0.6 : 1);
    const a = L.attack ?? env.a, end = t + Math.max(dur, a), stopT = end + env.r + 0.05;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.setTargetAtTime(v * env.sus, t + a, env.d);
    g.gain.setTargetAtTime(0, end, env.r / 3);
    g.connect(dest);
    const oscs = [this.osc(L.wave, freq, t)];
    if (L.chorus) { const o2 = this.osc(L.wave, freq, t); oscs[0].detune.value = -L.chorus; o2.detune.value = L.chorus; oscs.push(o2); }
    if (L.vib && dur > 0.3) { // вибрато вступает плавно, как у живого исполнителя
      const lfo = c.createOscillator(), lg = c.createGain();
      lfo.frequency.value = 5.2;
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(L.vib, t + Math.min(0.4, dur * 0.6));
      lfo.connect(lg); for (const o of oscs) lg.connect(o.detune);
      lfo.start(t); lfo.stop(stopT);
    }
    for (const o of oscs) { o.connect(g); o.start(t); o.stop(stopT); }
  },
  drum(kind, t, dest, vol) {
    const c = this.ctx, g = c.createGain();
    g.connect(dest);
    if (kind === 'w' || kind === 'q') { // часовой ход: «тик» выше, «так» ниже
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = kind === 'w' ? 2600 : 1750;
      g.gain.setValueAtTime(0.05 * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      o.connect(g); o.start(t); o.stop(t + 0.06);
      return;
    }
    if (kind === 'k' || kind === 't') {
      const o = c.createOscillator(), tom = kind === 't';
      o.type = tom ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(tom ? 170 : 120, t); o.frequency.exponentialRampToValueAtTime(tom ? 85 : 42, t + (tom ? 0.18 : 0.12));
      g.gain.setValueAtTime((tom ? 0.13 : 0.2) * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.connect(g); o.start(t); o.stop(t + 0.25);
      return;
    }
    const s = c.createBufferSource(); s.buffer = this.noise;
    const f = c.createBiquadFilter();
    let len = 0.2;
    if (kind === 's') {
      f.type = 'bandpass'; f.frequency.value = 1600; f.Q.value = 0.7;
      g.gain.setValueAtTime(0.08 * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      const body = c.createOscillator(), bg = c.createGain(); body.type = 'triangle'; body.frequency.value = 180;
      bg.gain.setValueAtTime(0.05 * vol, t); bg.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      body.connect(bg); bg.connect(dest); body.start(t); body.stop(t + 0.08);
    } else if (kind === 'c') {
      f.type = 'highpass'; f.frequency.value = 4500; len = 1;
      g.gain.setValueAtTime(0.035 * vol, t); g.gain.setTargetAtTime(0, t + 0.02, 0.3);
    } else {
      f.type = 'highpass'; f.frequency.value = 6500;
      g.gain.setValueAtTime(0.02 * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    }
    s.connect(f); f.connect(g); s.start(t, Math.random() * (1 - len) * 0.9, len);
  },
  makeInst(name, t0) {
    const c = this.ctx, def = TRACKS[name], stepDur = 60 / def.bpm / 4;
    const out = c.createGain();
    out.gain.setValueAtTime(0, t0); out.gain.linearRampToValueAtTime(def.gain || 1, t0 + FADE * 0.6);
    out.connect(this.input);
    const inst = { name, def, stepDur, out, step: 0, next: t0, hiChanged: -99, stopAt: Infinity, nodes: [out] };
    if (def.echo) { // эхо на пунктирную восьмую; фильтр в петле делает повторы теплее
      const dl = c.createDelay(1), lp = c.createBiquadFilter(), fb = c.createGain(), wet = c.createGain();
      dl.delayTime.value = stepDur * 3; lp.type = 'lowpass'; lp.frequency.value = 2200; fb.gain.value = 0.35; wet.gain.value = def.echo;
      out.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); wet.connect(this.input);
      inst.nodes.push(dl, lp, fb, wet);
    }
    inst.layers = { base: c.createGain(), hi: c.createGain() };
    inst.layers.hi.gain.value = this.hiTarget;
    inst.hiOn = this.hiTarget;
    for (const k in inst.layers) { inst.layers[k].connect(out); inst.nodes.push(inst.layers[k]); }
    // у каждого слоя свой фильтр низких частот (мягкость тембра)
    inst.dest = def.layers.map(L => {
      const bus = inst.layers[L.layer === 'hi' ? 'hi' : 'base'];
      if (!L.cut) return bus;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = L.cut; f.Q.value = 0.5;
      f.connect(bus); inst.nodes.push(f); return f;
    });
    return inst;
  },
  scheduleStep(inst, t) {
    const d = inst.def, step = inst.step, s = step % 16;
    const B = d.bars[Math.floor(step / 16) % d.bars.length], sec = B.sec, ch = B.chord, inSec = B.bar * 16 + s;
    const sd = inst.stepDur, now = this.ctx.currentTime;
    const velo = (s === 0 ? 1.08 : s % 4 === 0 ? 1 : 0.9) * (0.94 + Math.random() * 0.12); // акценты и «живость»
    d.layers.forEach((L, li) => {
      const hi = L.layer === 'hi';
      if (hi && inst.hiOn === 0 && now - inst.hiChanged > 2.5) return; // слой заглушен: не тратим осцилляторы
      if (L.only && !L.only.includes(secBase(sec))) return;
      const dest = inst.dest[li], base = (L.oct + 1) * 12 + ch.root;
      if (L.gen === 'pad') {
        if (s !== 0) return;
        for (const tn of (L.power ? [0, 7, 12] : ch.tones)) this.voice(t, midiFreq(base + tn), sd * 16, L, dest, ENV.pad);
      } else if (L.gen === 'bass') {
        const p = pv(L.pat, sec), c = p && p[s];
        if (c && c !== '.') this.voice(t, midiFreq(base + (c === 'o' ? 7 : c === 'h' ? 12 : 0)), sd * (L.len || 2), L, dest, ENV.bass, velo);
      } else if (L.gen === 'arp') {
        const p = pv(L.pat, sec), c = p && p[s];
        if (c && c !== '.') { const i = +c; this.voice(t, midiFreq(base + (i === 3 ? 12 : ch.tones[i])), sd * 1.5, L, dest, ENV.arp, velo); }
      } else if (L.gen === 'melody') {
        if (inSec % L.res) return;
        const seq = L.seqs[sec] || L.seqs[secBase(sec)] || L.seqs['*'];
        if (!seq) return;
        const n = seq.length, idx = (inSec / L.res) % n, tok = seq[idx];
        if (tok === '-' || tok === '.') return;
        let len = 1; while (len < n && seq[(idx + len) % n] === '-') len++;
        this.voice(t, midiFreq(noteMidi(tok)), len * L.res * sd * 0.95, L, dest, ENV.melody, velo);
      } else if (L.gen === 'drums') {
        const pat = B.last && L.fill ? L.fill : L;
        for (const k of ['k', 's', 'h', 't', 'w', 'q']) { const p = pv(pat[k], sec); if (p && p[s] === 'x') this.drum(k, t, dest, L.vol || 1); }
        if (L.crash && B.newPart && s === 0) this.drum('c', t, dest, L.vol || 1);
      }
    });
  },
  // планировщик: вызывается часто, ставит ноты на LOOKAHEAD вперёд
  tick(until) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime, horizon = until ?? now + LOOKAHEAD;
    if (this.want && (!this.cur || this.cur.name !== this.want)) this.switchTo(this.want, now);
    for (const inst of [this.cur, ...this.old]) {
      if (!inst) continue;
      if (inst.next < now - 0.5) { const skip = Math.ceil((now - inst.next) / inst.stepDur); inst.step += skip; inst.next += skip * inst.stepDur; } // после паузы вкладки не догоняем
      while (inst.next < horizon && inst.next < inst.stopAt) { this.scheduleStep(inst, inst.next); inst.step++; inst.next += inst.stepDur; }
    }
    this.old = this.old.filter(inst => {
      if (now < inst.stopAt + 0.6) return true;
      for (const n of inst.nodes) n.disconnect();
      return false;
    });
  },
  switchTo(name, now) {
    let t = now + 0.05;
    const c = this.cur;
    if (c) { // ждём границу такта текущего трека, если она близко
      const toBar = (16 - (c.step % 16)) % 16, barT = c.next + toBar * c.stepDur;
      if (barT - now < 2.5) t = Math.max(t, barT);
      c.out.gain.cancelScheduledValues(t); c.out.gain.setValueAtTime(c.def.gain || 1, t); c.out.gain.linearRampToValueAtTime(0, t + FADE);
      c.stopAt = t + FADE; this.old.push(c);
    }
    this.cur = this.makeInst(name, t);
  },
  setIntensity(v) {
    const c = this.cur; if (!c || c.hiOn === v) return;
    c.hiOn = v; c.hiChanged = this.ctx.currentTime; this.hiTarget = v;
    c.layers.hi.gain.setTargetAtTime(v, this.ctx.currentTime, v ? 0.4 : 1.2);
  },
  // темнота глушит музыку: при свете ниже 30% закрывается фильтр низких частот
  setLight(ratio) {
    const f = ratio >= 0.3 ? this.maxF : Math.min(this.maxF, 450 + Math.pow(ratio / 0.3, 2) * 9000);
    if (Math.abs(f - this.lastFreq) / this.lastFreq > 0.04) { this.filter.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.4); this.lastFreq = f; }
  },
  setState(level) {
    if (Math.abs(level - this.lastState) < 0.01) return;
    this.stateG.gain.setTargetAtTime(level, this.ctx.currentTime, 0.25); this.lastState = level;
  },
  update(track, intensity, lightRatio, stateLevel) {
    if (!this.ctx) return;
    this.want = track;
    this.setIntensity(intensity); this.setLight(lightRatio); this.setState(stateLevel);
  },
};
const Music = Object.create(MusicEngine);
Music.start = function (ctx, dest, volume) {
  this.init(ctx, dest); this.setVolume(volume);
  setInterval(() => this.tick(), 25);
};
