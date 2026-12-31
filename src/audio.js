// Procedural soundtrack + sound design for "Galit ni Misis". Everything is synthesized with Web Audio.

const SEMI = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };

function midi(note) {
  if (typeof note === 'number') return note;
  const m = /^([A-G][#b]?)(-?\d)$/.exec(String(note).trim());
  if (!m) return 60;
  return 12 * (parseInt(m[2], 10) + 1) + SEMI[m[1]];
}
function hz(note) { return 440 * Math.pow(2, (midi(note) - 69) / 12); }
function ns(str) { return str.trim().split(/\s+/).map(midi); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

// ───────────────────────────── the orchestral score ─────────────────────────────

function buildMusicScore() {
  const out = [];
  const add = (t, type, data = {}) => out.push({ t, type, ...data });
  const pad = (t, dur, notes, gain = 0.05, opts = {}) => add(t, 'pad', { dur, notes, gain, ...opts });
  const choir = (t, dur, notes, gain = 0.036, opts = {}) => add(t, 'choir', { dur, notes, gain, ...opts });
  const brass = (t, note, dur, gain = 0.07, opts = {}) => add(t, 'brass', { note: midi(note), dur, gain, ...opts });
  const str = (t, note, dur, gain = 0.03, opts = {}) => add(t, 'short', { note: midi(note), dur, gain, ...opts });
  const pluck = (t, kind, note, dur, gain = 0.05, opts = {}) => add(t, 'pluck', { kind, note: midi(note), dur, gain, ...opts });
  const timp = (t, power = 0.4, opts = {}) => add(t, 'timp', { power, ...opts });
  const impact = (t, power = 0.9) => add(t, 'impact', { power });
  const cym = (t, dur, power, kind = 'crash') => add(t, 'cym', { dur, power, kind });
  const riser = (t, dur, power) => add(t, 'riser', { dur, power });
  const roll = (t, dur, power = 1) => add(t, 'roll', { dur, power });

  const arp = (t0, t1, step, notes, gain, dur, opts = {}) => {
    let i = 0;
    for (let t = t0; t < t1 - 0.01; t += step, i++) {
      str(t, notes[i % notes.length], dur, gain * (i % 4 === 0 ? 1.25 : 1), opts);
    }
  };

  // ── PROLOGUE (0 → 3.6) — dark drone, distant pulse, rising suspense ──
  pad(0.12, 3.6, ns('D2 A2 D3'), 0.055, { attack: 1.15, release: 0.55, cutoff: 680 });
  brass(0.62, 'D3', 1.45, 0.036, { cutoff: 820, attack: 0.3, release: 0.45 });
  brass(1.62, 'F3', 1.15, 0.034, { cutoff: 900, attack: 0.26, release: 0.4 });
  brass(2.32, 'E3', 1.15, 0.036, { cutoff: 1000, attack: 0.22, release: 0.4 });
  timp(0.4, 0.36); timp(2.0, 0.22);
  riser(2.5, 1.42, 0.55);

  // ── GOLDEN AWAKENING (3.6 → 6.95) ──
  impact(4.15, 0.72);
  pad(3.72, 1.62, ns('D3 A3 D4 F4'), 0.052, { attack: 0.42, release: 0.5, cutoff: 1350 });
  pad(5.18, 1.68, ns('Bb2 F3 Bb3 D4 F4'), 0.054, { attack: 0.4, release: 0.55, cutoff: 1450 });
  choir(5.32, 1.58, ns('D4 F4 A4'), 0.038, { attack: 0.45, release: 0.5 });
  brass(4.15, 'D4', 0.42, 0.075, { cutoff: 2400 });
  brass(4.62, 'A3', 0.34, 0.062, { cutoff: 2000 });
  brass(4.82, 'D4', 0.44, 0.07, { cutoff: 2200 });
  brass(5.38, 'F4', 0.46, 0.074, { cutoff: 2400 });
  brass(5.42, 'D4', 0.46, 0.045, { cutoff: 2100 });
  brass(5.85, 'A4', 0.62, 0.082, { cutoff: 2700 });
  brass(5.85, 'F4', 0.62, 0.048, { cutoff: 2400 });
  arp(4.4, 6.82, 0.24, ns('D4 A4 F4 A4'), 0.023, 0.17, { cutoff: 1900 });
  timp(4.15, 0.52); timp(4.62, 0.26); timp(4.82, 0.28); timp(5.38, 0.4); timp(6.1, 0.48);
  cym(5.5, 1.42, 0.72, 'swell');
  cym(6.95, 1.7, 0.82, 'crash');

  // ── TITLE (6.95 → 11.2) — the heroic statement ──
  const titleChords = [
    [6.95, 8.15, ns('D3 A3 D4 F4 A4')],
    [8.15, 9.35, ns('Bb2 F3 Bb3 D4 F4')],
    [9.35, 10.45, ns('F2 C3 F3 A3 C4 F4')],
    [10.45, 11.2, ns('C3 G3 C4 E4 G4')],
  ];
  titleChords.forEach(([a, b, chord]) => {
    pad(a, b - a + 0.14, chord, 0.05, { attack: 0.16, release: 0.34, cutoff: 1650 });
    choir(a, b - a + 0.1, chord.slice(-3), 0.036, { attack: 0.22, release: 0.34 });
    arp(a + 0.04, b - 0.06, 0.24, chord.slice(1).concat(chord[chord.length - 1]), 0.025, 0.17, { cutoff: 2200 });
  });
  brass(6.95, 'A4', 0.5, 0.09, { cutoff: 2900 }); brass(6.95, 'A3', 0.5, 0.05, { cutoff: 2200 });
  brass(7.5, 'D5', 0.48, 0.094, { cutoff: 3100 }); brass(7.5, 'D4', 0.48, 0.052, { cutoff: 2500 });
  brass(8.02, 'C5', 0.4, 0.082, { cutoff: 2800 });
  brass(8.42, 'Bb4', 0.5, 0.086, { cutoff: 2700 }); brass(8.42, 'Bb3', 0.5, 0.046, { cutoff: 2200 });
  brass(8.95, 'A4', 0.4, 0.08, { cutoff: 2600 });
  brass(9.35, 'C5', 0.38, 0.082, { cutoff: 2700 });
  brass(9.72, 'F5', 0.5, 0.098, { cutoff: 3200 }); brass(9.72, 'F4', 0.5, 0.054, { cutoff: 2500 });
  brass(10.24, 'E5', 0.36, 0.086, { cutoff: 2800 });
  brass(10.58, 'D5', 0.48, 0.09, { cutoff: 2900 }); brass(10.58, 'D4', 0.48, 0.05, { cutoff: 2400 });
  brass(11.04, 'C5', 0.3, 0.08, { cutoff: 2600 });
  timp(6.95, 0.62); timp(8.15, 0.34); timp(9.35, 0.5); timp(10.45, 0.42);
  cym(8.82, 0.53, 0.42, 'swell'); cym(10.14, 0.31, 0.32, 'swell');

  // Anger starts to boil at 11.2, then HOY! freezes everything at 12.42.
  pad(11.2, 1.24, ns('D2 A2 D3 F3 A3'), 0.064, { attack: 0.08, release: 0.25, cutoff: 1200 });
  choir(11.2, 1.22, ns('D4 F4 A4'), 0.04, { attack: 0.1, release: 0.25 });
  add(11.15, 'timp', { power: 0.5 });
  for (let i = 0; i < 9; i++) {
    str(11.2 + i * 0.135, i % 4 === 0 ? 'D3' : 'D3', 0.1, i % 4 === 0 ? 0.05 : 0.035, { cutoff: 900 });
    str(11.2 + i * 0.135, 'A3', 0.1, 0.02, { cutoff: 1400 });
  }
  brass(11.2, 'D4', 0.22, 0.07, { cutoff: 2400 });
  brass(11.47, 'F4', 0.2, 0.07, { cutoff: 2500 });
  brass(11.74, 'A4', 0.2, 0.075, { cutoff: 2700 });
  brass(11.98, 'D5', 0.22, 0.08, { cutoff: 2900 });
  timp(11.86, 0.3); timp(12.08, 0.32); timp(12.3, 0.34);

  // ── THE BIG ONE & TELESERYE STING (14.95 → 17.35) ──
  impact(14.95, 1.12);
  add(14.95, 'timp', { power: 0.86 });
  pad(14.95, 1.2, ns('D3 A3 D4 F4 A4 D5'), 0.064, { attack: 0.035, release: 0.3, cutoff: 1800 });
  brass(14.95, 'D4', 0.55, 0.095, { cutoff: 3000 }); brass(14.95, 'A3', 0.55, 0.07, { cutoff: 2400 }); brass(14.95, 'D5', 0.55, 0.07, { cutoff: 3200 });
  cym(14.94, 1.2, 0.7, 'crash');
  // Driving low strings.
  const lowDrive = ['D3', 'D3', 'D3', 'F3', 'D3', 'D3', 'A2', 'D3'];
  for (let i = 0; i < 9; i++) {
    const t = 15.22 + i * 0.22;
    if (t > 17.1) break;
    str(t, lowDrive[i % lowDrive.length], 0.15, i % 4 === 0 ? 0.055 : 0.04, { cutoff: 950 });
  }
  pad(16.12, 0.56, ns('Bb2 D3 F3 Bb3'), 0.052, { attack: 0.06, release: 0.22, cutoff: 1400 });
  pad(16.68, 0.72, ns('A2 E3 A3 C#4 E4'), 0.056, { attack: 0.06, release: 0.25, cutoff: 1500 });
  // "Dun… dun… dunnnn!"
  brass(15.98, 'D3', 0.14, 0.07, { cutoff: 1800 }); brass(15.98, 'D4', 0.14, 0.085, { cutoff: 2600 });
  brass(16.22, 'D3', 0.14, 0.075, { cutoff: 1800 }); brass(16.22, 'D4', 0.14, 0.09, { cutoff: 2700 });
  brass(16.48, 'C#3', 0.55, 0.095, { cutoff: 1900 }); brass(16.48, 'C#4', 0.55, 0.1, { cutoff: 2800 }); brass(16.48, 'A4', 0.55, 0.05, { cutoff: 2800 });
  timp(15.98, 0.3); timp(16.22, 0.34); timp(16.48, 0.62);
  cym(16.44, 1.1, 0.48, 'crash');

  // ── ROMANTIC COMEDY (17.35 → 21.25) ──
  pad(17.35, 1.56, ns('Bb2 F3 Bb3 D4 F4'), 0.056, { attack: 0.22, release: 0.4, cutoff: 1500 });
  pad(18.85, 0.84, ns('A2 F3 A3 C4 F4'), 0.05, { attack: 0.16, release: 0.3, cutoff: 1500 });
  pad(19.65, 0.94, ns('G2 D3 G3 Bb3 D4'), 0.052, { attack: 0.05, release: 0.3, cutoff: 1400 });
  pad(20.55, 0.74, ns('F2 C3 F3 A3 C4'), 0.054, { attack: 0.14, release: 0.3, cutoff: 1600 });
  choir(18.0, 0.82, ns('D4 F4 Bb4'), 0.032, { attack: 0.3, release: 0.35 });
  choir(19.95, 0.58, ns('D4 G4 Bb4'), 0.03, { attack: 0.2, release: 0.3 });
  // harp arpeggios
  const harpRun = (t0, notes, step = 0.23, gain = 0.042) => {
    notes.forEach((n, i) => pluck(t0 + i * step, 'harp', n, 0.9, gain * (i === 0 ? 1.15 : 1)));
  };
  harpRun(17.35, ns('Bb2 F3 Bb3 D4 F4 D4 Bb3 F3'), 0.19, 0.042);
  harpRun(18.85, ns('A2 F3 A3 C4 F4 C4 A3 F3'), 0.1, 0.04);
  harpRun(20.55, ns('F2 C3 F3 A3 C4 F4 A4 F4'), 0.095, 0.042);
  // glockenspiel melody
  const gl = (t, note, gain = 0.05, dur = 0.6) => pluck(t, 'glock', note, dur, gain);
  gl(17.62, 'F5'); gl(18.12, 'D5'); gl(18.56, 'Bb5'); gl(18.98, 'A5'); gl(19.28, 'F5');
  gl(19.98, 'G5'); gl(20.24, 'Bb5'); gl(20.52, 'A5'); gl(20.76, 'F5'); gl(21.0, 'A5');
  // pizzicato bass
  const pb = (t, note, gain = 0.075) => pluck(t, 'pizz', note, 0.24, gain);
  pb(17.35, 'Bb2'); pb(17.85, 'F2'); pb(18.35, 'Bb2'); pb(18.85, 'F2'); pb(19.35, 'A2');
  pb(19.9, 'G2'); pb(20.2, 'D2'); pb(20.55, 'F2'); pb(20.9, 'C2'); pb(21.15, 'F2');
  timp(17.35, 0.24);

  // ── WHIMSICAL SMILERS (21.25 → 25.0) ──
  const whimsy = [
    [21.25, 22.05, ns('Bb2 F3 Bb3 D4 F4')],
    [22.05, 22.85, ns('C3 G3 C4 E4 G4')],
    [22.85, 23.65, ns('D3 A3 D4 F4 A4')],
    [23.65, 24.35, ns('Bb2 F3 Bb3 D4 F4')],
    [24.35, 25.0, ns('C3 G3 C4 E4 G4')],
  ];
  whimsy.forEach(([a, b, chord], idx) => {
    pad(a, b - a + 0.08, chord, 0.048, { attack: 0.1, release: 0.26, cutoff: 1800 });
    // bouncy tuba/pizz bass in octaves
    for (let t = a, k = 0; t < b - 0.05; t += 0.2, k++) {
      const root = chord[0] + (k % 2 === 1 ? 12 : 0);
      pluck(t, 'bass', root, 0.22, k % 2 === 0 ? 0.085 : 0.065);
    }
    // six-note glock motif per chord
    const motif = idx % 2 === 0 ? ['D5', 'F5', 'Bb5', 'D6', 'Bb5', 'F5'] : ['E5', 'G5', 'C6', 'E6', 'C6', 'G5'];
    motif.forEach((n, k) => gl(a + 0.06 + k * 0.13, n, 0.04, 0.42));
  });
  // lower counter melody on plucked strings
  ['21.25', '21.65', '22.05', '22.45', '22.85', '23.25', '23.65', '24.05', '24.35', '24.7'].forEach((t, i) => {
    const seq = ['D4', 'F4', 'E4', 'G4', 'F4', 'A4', 'D4', 'F4', 'E4', 'G4'];
    str(parseFloat(t), seq[i], 0.16, 0.03, { cutoff: 1800 });
  });
  timp(21.25, 0.22); timp(22.85, 0.2); timp(24.35, 0.24);

  // ── TENSION (25.0 → 30.0) ──
  const tension = [
    { t: 25.0, end: 26.2, root: midi('D2'), chord: ns('D3 A3 D4 F4 A4'), hi: ns('D4 A4 D5 F5 A5'), key: 'Dm' },
    { t: 26.2, end: 27.4, root: midi('Bb1'), chord: ns('Bb2 F3 Bb3 D4 F4'), hi: ns('Bb3 F4 Bb4 D5 F5'), key: 'Bb' },
    { t: 27.4, end: 28.6, root: midi('G1'), chord: ns('G2 D3 G3 Bb3 D4'), hi: ns('G3 D4 G4 Bb4 D5'), key: 'Gm' },
    { t: 28.6, end: 30.0, root: midi('A1'), chord: ns('A2 E3 A3 C#4 E4'), hi: ns('A3 E4 A4 C#5 E5'), key: 'A' },
  ];
  const ost = [12, 12, 24, 12, 12, 19, 12, 24];
  tension.forEach((c, ci) => {
    pad(c.t, c.end - c.t + 0.04, c.chord, 0.056 + ci * 0.004, { attack: 0.06, release: 0.26, cutoff: 1500 + ci * 160 });
    choir(c.t, c.end - c.t, c.chord.slice(-3).map(n => n + 12), 0.028 + ci * 0.004, { attack: 0.1, release: 0.28 });
    // Chord stab on each change.
    brass(c.t, c.chord[0] + 12, 0.42, 0.075, { cutoff: 2100 });
    brass(c.t, c.chord[2] + 12, 0.42, 0.062, { cutoff: 2400 });
    brass(c.t, c.chord[3] + 12, 0.42, 0.058, { cutoff: 2500 });
    timp(c.t, 0.52 + ci * 0.04);
    cym(c.t, 0.75, 0.34, 'crash');
    // 16th-note low string ostinato.
    const steps = Math.round((c.end - c.t) / 0.125);
    for (let i = 0; i < steps; i++) {
      const t = c.t + i * 0.125;
      if (t > 29.95) break;
      const note = c.root + ost[i % 8];
      str(t, note, 0.1, i % 4 === 0 ? 0.05 : 0.036, { cutoff: 850 + ci * 110 });
      if (ci >= 1 && i % 2 === 1) str(t, c.hi[(i >> 1) % c.hi.length], 0.09, 0.022, { cutoff: 2200 });
    }
  });
  // Brass line climbing the scale.
  const tenseBrass = [
    [25.5, 'D4', 0.34, 0.065], [25.92, 'F4', 0.3, 0.065], [26.2, 'Bb3', 0.38, 0.072], [26.48, 'D4', 0.34, 0.066],
    [26.68, 'F4', 0.3, 0.066], [27.0, 'G4', 0.34, 0.07], [27.2, 'Bb4', 0.34, 0.072], [27.5, 'D5', 0.34, 0.078],
    [27.72, 'C#5', 0.34, 0.078], [28.0, 'E5', 0.34, 0.082], [28.2, 'A4', 0.34, 0.076], [28.52, 'C#5', 0.34, 0.082],
    [28.75, 'E5', 0.34, 0.084], [29.0, 'F5', 0.34, 0.088], [29.28, 'E5', 0.3, 0.088], [29.55, 'D5', 0.34, 0.092],
    [29.55, 'A4', 0.34, 0.07], [29.8, 'A5', 0.18, 0.098], [29.8, 'E5', 0.18, 0.082], [29.8, 'C#5', 0.18, 0.078],
    [29.93, 'D5', 0.12, 0.08], [29.93, 'A4', 0.12, 0.075],
  ];
  tenseBrass.forEach(([t, n, d, g]) => brass(t, n, d, g, { cutoff: 2600 }));
  timp(25.5, 0.28); timp(26.68, 0.32); timp(27.2, 0.36); timp(27.7, 0.34); timp(28.2, 0.36); timp(28.52, 0.42); timp(28.98, 0.36); timp(29.4, 0.44); timp(29.68, 0.48); timp(29.94, 0.8);
  cym(28.35, 0.63, 0.52, 'swell'); cym(28.98, 0.62, 0.58, 'swell'); cym(29.3, 0.64, 0.7, 'swell');
  roll(28.55, 1.4, 0.9);
  riser(29.0, 0.94, 0.85);

  // ── GRAND FINALE (32.6 → 40.9) ──
  impact(32.6, 1.1);
  add(32.6, 'timp', { power: 0.9 });
  cym(32.6, 2.0, 1.0, 'crash');
  riser(31.98, 0.6, 0.5);

  const finChords = [
    { t: 32.6, dur: 1.0, chord: ns('D3 A3 D4 F#4 A4 D5'), root: 'D', key: 'D' },
    { t: 33.6, dur: 1.0, chord: ns('B2 F#3 B3 D4 F#4 B4'), root: 'B', key: 'Bm' },
    { t: 34.6, dur: 1.0, chord: ns('G2 D3 G3 B3 D4 G4'), root: 'G', key: 'G' },
    { t: 35.6, dur: 1.0, chord: ns('A2 E3 A3 C#4 E4 A4'), root: 'A', key: 'A' },
    { t: 36.6, dur: 1.0, chord: ns('D3 A3 D4 F#4 A4 D5'), root: 'D', key: 'D' },
    { t: 37.6, dur: 1.0, chord: ns('G2 D3 G3 B3 D4 G4'), root: 'G', key: 'G' },
    { t: 38.6, dur: 1.0, chord: ns('B2 F#3 B3 D4 F#4 B4'), root: 'B', key: 'Bm' },
    { t: 39.6, dur: 0.55, chord: ns('A2 E3 A3 C#4 E4 A4'), root: 'A', key: 'A' },
    { t: 40.15, dur: 0.9, chord: ns('D3 A3 D4 F#4 A4 D5'), root: 'D', key: 'D' },
  ];
  const arpIdx = [1, 3, 2, 4, 3, 5, 4, 2];
  finChords.forEach((c, ci) => {
    const { t, dur, chord, root, key } = c;
    pad(t, dur + 0.04, chord, 0.056, { attack: 0.045, release: 0.2, cutoff: 2100 });
    choir(t, dur, chord.slice(1, 5), 0.04, { attack: 0.06, release: 0.26 });
    timp(t, ci === 8 ? 0.9 : 0.58 + (ci % 2) * 0.08);
    // Tuba roots on each beat.
    const rootMidi = midi(root + '2');
    for (let b = 0; b < dur - 0.02; b += 0.25) {
      pluck(t + b, 'bass', rootMidi + (Math.round(b / 0.25) % 2 === 1 ? 12 : 0), 0.24, Math.round(b / 0.25) % 2 === 0 ? 0.085 : 0.062);
    }
    // Sparkling 16th string figuration.
    const steps = Math.round(dur / 0.125);
    for (let i = 0; i < steps; i++) {
      const nt = chord[arpIdx[i % 8]] + 12;
      str(t + i * 0.125, nt, 0.115, i % 4 === 0 ? 0.034 : 0.026, { cutoff: 2700 });
    }
  });
  // Timpani pulse on beats 2–4.
  for (let t = 32.85; t < 40.1; t += 0.5) {
    if (Math.abs((t - 32.6) % 1.0) > 0.01) timp(t, 0.24);
  }
  // Heroic brass melody (with an octave double below).
  const melody = [
    [32.6, 'D5', 0.42, 0.1], [33.08, 'A4', 0.4, 0.085],
    [33.6, 'B4', 0.42, 0.09], [34.08, 'F#5', 0.42, 0.098],
    [34.6, 'G5', 0.42, 0.1], [35.08, 'D5', 0.4, 0.088],
    [35.6, 'E5', 0.42, 0.092], [36.08, 'C#5', 0.4, 0.09],
    [36.6, 'D5', 0.56, 0.102], [37.18, 'F#5', 0.34, 0.09],
    [37.6, 'G5', 0.42, 0.1], [38.08, 'B5', 0.42, 0.102],
    [38.6, 'A5', 0.42, 0.1], [39.08, 'F#5', 0.42, 0.094],
    [39.6, 'E5', 0.36, 0.092], [39.95, 'A5', 0.16, 0.1],
    [40.15, 'D6', 0.82, 0.105], [40.15, 'A5', 0.82, 0.07], [40.15, 'F#5', 0.82, 0.06],
  ];
  melody.forEach(([t, n, d, g], i) => {
    brass(t, n, d, g, { cutoff: 3000 });
    if (i % 2 === 0 || i >= melody.length - 3) brass(t, midi(n) - 12, d, g * 0.55, { cutoff: 2400 });
  });
  // Finale harmonic low brass support.
  finChords.forEach((c) => {
    brass(c.t, midi(c.root + '2'), Math.min(0.7, c.dur * 0.7), 0.06, { cutoff: 1100, attack: 0.03 });
    brass(c.t, midi(c.root + '3'), Math.min(0.6, c.dur * 0.6), 0.042, { cutoff: 1400, attack: 0.03 });
  });
  // Cymbals + snare build.
  cym(35.88, 0.72, 0.62, 'swell'); cym(36.6, 1.5, 0.78, 'crash');
  cym(38.95, 1.0, 0.72, 'swell'); cym(39.95, 1.6, 0.72, 'crash'); cym(40.15, 2.1, 0.95, 'crash');
  roll(39.2, 0.74, 1.0);
  riser(39.0, 0.95, 0.62);
  // Little flourish after the last chord.
  ['D6', 'A6', 'F#6', 'A6', 'D7'].forEach((n, i) => pluck(40.34 + i * 0.085, 'glock', n, 0.85, 0.036, { pan: (i - 2) * 0.22 }));

  out.sort((a, b) => a.t - b.t);
  return out;
}

// ───────────────────────────── ShowAudio ─────────────────────────────

export class ShowAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.compressor = null;
    this.musicIn = null; this.musicGate = null; this.musicWet = null; this.convMusic = null;
    this.sfxIn = null; this.sfxGate = null; this.sfxWet = null; this.convSfx = null;
    this.ambientIn = null; this.sessionOut = null;
    this.noiseBuf = null;
    this.shoutCurve = null;
    this.t0 = 0;
    this.score = [];
    this.nextScore = 0;
    this.sources = new Set();
    this.muted = false;
    this.started = false;
  }

  ensure() {
    if (!this.ctx) this._init();
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  _init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC({ latencyHint: 'interactive' });
    this.ctx = ctx;

    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -13;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 3;
    this.compressor.attack.value = 0.005;
    this.compressor.release.value = 0.24;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 1.2;
    this.master.connect(this.compressor);
    this.compressor.connect(ctx.destination);

    // White noise buffer.
    const nlen = Math.floor(ctx.sampleRate * 2.5);
    this.noiseBuf = ctx.createBuffer(1, nlen, ctx.sampleRate);
    const nd = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < nlen; i++) nd[i] = Math.random() * 2 - 1;

    // Soft-clip curve for the HOY! voice.
    const N = 2048;
    this.shoutCurve = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1)) * 2 - 1;
      this.shoutCurve[i] = Math.tanh(x * 2.4);
    }

    this._musicIR = this._makeIR(3.0, 2.7);
    this._sfxIR = this._makeIR(2.4, 3.1);
  }

  _makeIR(seconds, decay) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const k = i / len;
        const white = Math.random() * 2 - 1;
        lp = lp * 0.62 + white * 0.38;
        const early = i < ctx.sampleRate * 0.07 ? 1.0 : Math.pow(1 - k, decay);
        d[i] = lp * early * 0.7 + white * 0.1 * Math.pow(1 - k, decay * 2.2);
      }
    }
    return buf;
  }

  _initSession() {
    const ctx = this.ctx;
    const g = (v) => { const n = ctx.createGain(); n.gain.value = v; return n; };
    this.sessionOut = g(1);
    this.sessionOut.connect(this.master);

    this.musicIn = g(1);
    this.musicGate = g(1);
    this.musicWet = g(0.26);
    this.convMusic = ctx.createConvolver();
    this.convMusic.normalize = true;
    this.convMusic.buffer = this._musicIR;
    this.musicIn.connect(this.musicGate);
    this.musicIn.connect(this.musicWet);
    this.musicWet.connect(this.convMusic);
    this.convMusic.connect(this.musicGate);
    this.musicGate.connect(this.sessionOut);

    this.sfxIn = g(1);
    this.sfxGate = g(1);
    this.sfxWet = g(0.24);
    this.convSfx = ctx.createConvolver();
    this.convSfx.normalize = true;
    this.convSfx.buffer = this._sfxIR;
    this.sfxIn.connect(this.sfxGate);
    this.sfxIn.connect(this.sfxWet);
    this.sfxWet.connect(this.convSfx);
    this.convSfx.connect(this.sfxGate);
    this.sfxGate.connect(this.sessionOut);

    this.ambientIn = g(1);
    this.ambientIn.connect(this.sessionOut);
  }

  // ───────── session lifecycle ─────────

  startShow() {
    this.stopAll();
    if (!this.ctx) this._init();
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    this.t0 = this.ctx.currentTime + 0.06;
    this._initSession();
    this.score = buildMusicScore();
    this.nextScore = 0;
    this.sources = new Set();
    this._scheduleGates();
    this.started = true;
  }

  _scheduleGates() {
    const ctx = this.ctx, t0 = this.t0;
    const at = (t) => t0 + t;
    // Music: cut for HOY! (12.42–14.94), and for the pre-finale silence (29.985–32.59).
    const mg = this.musicGate.gain;
    mg.setValueAtTime(1, t0);
    mg.setValueAtTime(1, at(12.35));
    mg.linearRampToValueAtTime(0.0001, at(12.415));
    mg.setValueAtTime(0.0001, at(14.84));
    mg.linearRampToValueAtTime(1, at(14.94));
    mg.setValueAtTime(1, at(29.94));
    mg.linearRampToValueAtTime(0.0001, at(29.985));
    mg.setValueAtTime(0.0001, at(32.5));
    mg.linearRampToValueAtTime(1, at(32.59));
    // SFX booms: cut hard at 29.985 so the silence is truly silent.
    const sg = this.sfxGate.gain;
    sg.setValueAtTime(1, t0);
    sg.setValueAtTime(1, at(29.94));
    sg.linearRampToValueAtTime(0.0001, at(29.985));
    sg.setValueAtTime(0.0001, at(32.5));
    sg.linearRampToValueAtTime(1, at(32.59));
  }

  stopAll() {
    if (!this.ctx) return;
    for (const s of this.sources) {
      try { s.onended = null; s.stop(); } catch (e) { /* already stopped */ }
      try { s.disconnect(); } catch (e) { /* noop */ }
    }
    this.sources.clear();
    if (this.sessionOut) {
      try { this.sessionOut.disconnect(); } catch (e) { /* noop */ }
    }
    for (const n of [this.musicIn, this.musicGate, this.musicWet, this.convMusic, this.sfxIn, this.sfxGate, this.sfxWet, this.convSfx, this.ambientIn]) {
      if (n) { try { n.disconnect(); } catch (e) { /* noop */ } }
    }
    this.musicIn = this.musicGate = this.musicWet = this.convMusic = null;
    this.sfxIn = this.sfxGate = this.sfxWet = this.convSfx = null;
    this.ambientIn = this.sessionOut = null;
    this.started = false;
  }

  pause() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); }

  setMuted(muted) {
    this.muted = muted;
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(muted ? 0.0001 : 1.2, now, 0.025);
    }
  }

  updateMusic(showTime) {
    if (!this.ctx || !this.started) return;
    const horizon = showTime + 0.26;
    while (this.nextScore < this.score.length && this.score[this.nextScore].t <= horizon) {
      const ev = this.score[this.nextScore++];
      this._playScore(ev);
    }
  }

  _playScore(ev) {
    const when = this.t0 + ev.t;
    switch (ev.type) {
      case 'pad': this._pad(when, ev); break;
      case 'choir': this._choir(when, ev); break;
      case 'brass': this._brass(when, ev.note, ev.dur, ev.gain, ev); break;
      case 'short': this._stringShort(when, ev.note, ev.dur, ev.gain, ev); break;
      case 'pluck': this._pluck(when, ev.kind, ev.note, ev.dur, ev.gain, ev); break;
      case 'timp': this._timpani(when, ev.power); break;
      case 'impact': this._impact(when, ev.power); break;
      case 'cym': this._cym(when, ev.dur, ev.power, ev.kind); break;
      case 'riser': this._riser(when, ev.dur, ev.power); break;
      case 'roll': this._snareRoll(when, ev.dur, ev.power); break;
      default: break;
    }
  }

  // ───────── node plumbing ─────────

  _track(src, when, stopAt) {
    this.sources.add(src);
    src.onended = () => {
      this.sources.delete(src);
      try { src.disconnect(); } catch (e) { /* noop */ }
    };
    try { src.start(when); src.stop(stopAt); } catch (e) { /* noop */ }
  }

  _noise(when, dur, loop = true) {
    const ctx = this.ctx;
    const s = ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = loop;
    this.sources.add(s);
    s.onended = () => { this.sources.delete(s); try { s.disconnect(); } catch (e) { /* noop */ } };
    try { s.start(when, Math.random() * 1.8); s.stop(when + dur + 0.06); } catch (e) { /* noop */ }
    return s;
  }

  _busFor(dest) {
    if (dest === 'sfx') return this.sfxIn || this.ambientIn || this.musicIn;
    if (dest === 'ambient') return this.ambientIn || this.sessionOut || this.musicIn || this.sfxIn;
    return this.musicIn || this.ambientIn || this.sfxIn;
  }

  _out(dest, pan = 0) {
    const ctx = this.ctx;
    let node;
    if (ctx.createStereoPanner) {
      node = ctx.createStereoPanner();
      node.pan.value = clamp(pan, -1, 1);
    } else {
      node = ctx.createGain();
      node.gain.value = 1;
    }
    node.connect(this._busFor(dest));
    return node;
  }

  _adsr(when, peak, attack, sustainUntil, release) {
    const g = this.ctx.createGain();
    const p = g.gain;
    const floor = 0.0001;
    const pk = Math.max(peak, 0.0003);
    const aEnd = when + Math.max(0.003, attack);
    const s = Math.max(aEnd + 0.003, sustainUntil);
    const rEnd = s + Math.max(0.02, release);
    p.setValueAtTime(floor, when);
    p.exponentialRampToValueAtTime(pk, aEnd);
    p.setValueAtTime(pk, s);
    p.exponentialRampToValueAtTime(floor, rEnd);
    g._stopAt = rEnd;
    return g;
  }

  _osc(type, freq, when, stopAt, detune = 0) {
    const osc = this.ctx.createOscillator();
    osc.type = type;
    if (typeof freq === 'number') osc.frequency.value = freq;
    osc.detune.value = detune;
    this._track(osc, when, stopAt + 0.05);
    return osc;
  }

  // ───────── orchestral voices ─────────

  _pad(when, ev) {
    const ctx = this.ctx;
    const dest = ev.dest || 'music';
    const attack = ev.attack ?? 0.35;
    const release = ev.release ?? 0.5;
    const cutoff = ev.cutoff || 1600;
    const dur = ev.dur;
    const notes = ev.notes;
    notes.forEach((note, ni) => {
      const pan = notes.length > 1 ? ((ni / (notes.length - 1)) * 2 - 1) * 0.42 : 0;
      const out = this._out(dest, pan);
      for (const det of [-8, 7]) {
        const f = hz(note);
        const osc = ctx.createOscillator();
        osc.type = ev.wave || 'sawtooth';
        osc.frequency.value = f;
        osc.detune.value = det;
        const filt = ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.value = cutoff;
        filt.Q.value = 0.6;
        const env = this._adsr(when, ev.gain, attack, when + dur - release, release);
        osc.connect(filt); filt.connect(env); env.connect(out);
        this._track(osc, when, env._stopAt + 0.05);
      }
    });
  }

  _choir(when, ev) {
    const ctx = this.ctx;
    const dest = ev.dest || 'music';
    const attack = ev.attack ?? 0.4;
    const release = ev.release ?? 0.5;
    const dur = ev.dur;
    ev.notes.forEach((note, ni) => {
      const pan = ev.notes.length > 1 ? ((ni / (ev.notes.length - 1)) * 2 - 1) * 0.5 : 0;
      const out = this._out(dest, pan);
      const f = hz(note);
      const env = this._adsr(when, ev.gain, attack, when + dur - release, release);
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass'; filt.frequency.value = 2200; filt.Q.value = 0.4;
      filt.connect(env); env.connect(out);
      const o1 = ctx.createOscillator(); o1.type = 'triangle'; o1.frequency.value = f; o1.detune.value = -4;
      const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2; o2.detune.value = 5;
      const g2 = ctx.createGain(); g2.gain.value = 0.26;
      o1.connect(filt); o2.connect(g2); g2.connect(filt);
      this._track(o1, when, env._stopAt + 0.05);
      this._track(o2, when, env._stopAt + 0.05);
    });
  }

  _brass(when, note, dur, gain, opts = {}) {
    const ctx = this.ctx;
    const dest = opts.dest || 'music';
    const pan = opts.pan ?? 0;
    const out = this._out(dest, pan);
    const cutoff = opts.cutoff || 2300;
    const attack = opts.attack ?? 0.035;
    const release = opts.release ?? Math.min(0.12, Math.max(0.05, dur * 0.4));
    const f = hz(note);
    for (const det of [-6, 6]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = f;
      osc.detune.value = det + (opts.detune || 0);
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.Q.value = 0.85;
      const swellEnd = when + Math.min(Math.max(attack + 0.07, 0.09), Math.max(0.1, dur * 0.65));
      filt.frequency.setValueAtTime(400, when);
      filt.frequency.exponentialRampToValueAtTime(Math.max(500, cutoff), swellEnd);
      if (dur > 0.3) filt.frequency.exponentialRampToValueAtTime(Math.max(600, cutoff * 0.62), when + dur);
      const env = this._adsr(when, gain, attack, when + dur, release);
      osc.connect(filt); filt.connect(env); env.connect(out);
      this._track(osc, when, env._stopAt + 0.05);
    }
    // A touch of sine body for warmth.
    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.value = f * 0.5;
    const sg = ctx.createGain(); sg.gain.value = 0.22;
    sub.connect(sg); sg.connect(out);
    const senv = ctx.createGain();
    senv.gain.value = 1;
    // Reuse the same envelope shape by scheduling a tiny gain follower.
    const env2 = this._adsr(when, gain * 0.35, attack, when + dur, release);
    sub.disconnect(); sub.connect(sg); sg.disconnect(); sg.connect(env2); env2.connect(out);
    this._track(sub, when, env2._stopAt + 0.05);
  }

  _stringShort(when, note, dur, gain, opts = {}) {
    const ctx = this.ctx;
    const out = this._out(opts.dest || 'music', opts.pan ?? 0);
    const cutoff = opts.cutoff || 900;
    const f = hz(note);
    for (const det of [-5, 5]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = f;
      osc.detune.value = det;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.Q.value = 0.7;
      filt.frequency.setValueAtTime(cutoff * 2.2, when);
      filt.frequency.exponentialRampToValueAtTime(cutoff * 0.75, when + dur + 0.1);
      const env = this._adsr(when, gain * 0.55, 0.012, when + dur, 0.1);
      osc.connect(filt); filt.connect(env); env.connect(out);
      this._track(osc, when, env._stopAt + 0.05);
    }
  }

  _pluck(when, kind, note, dur, gain, opts = {}) {
    const ctx = this.ctx;
    const out = this._out(opts.dest || 'music', opts.pan ?? 0);
    const f = hz(note);
    const voice = (type, freq, g, det, stopAt, targetOut) => {
      const osc = ctx.createOscillator();
      osc.type = type; osc.frequency.value = freq; osc.detune.value = det || 0;
      const gg = ctx.createGain();
      const a = when + 0.004;
      gg.gain.setValueAtTime(0.0001, when);
      gg.gain.exponentialRampToValueAtTime(Math.max(g, 0.0003), a);
      gg.gain.exponentialRampToValueAtTime(0.0001, stopAt);
      osc.connect(gg); gg.connect(targetOut);
      this._track(osc, when, stopAt + 0.05);
      return gg;
    };

    if (kind === 'glock') {
      voice('sine', f, gain, 0, when + dur, out);
      voice('sine', f * 2.76, gain * 0.3, 0, when + dur * 0.55, out);
      voice('sine', f * 5.4, gain * 0.12, 0, when + dur * 0.3, out);
      voice('sine', f * 0.5, gain * 0.16, 0, when + dur * 0.8, out);
    } else if (kind === 'harp') {
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass'; filt.frequency.value = 3400; filt.Q.value = 0.4;
      filt.connect(out);
      voice('triangle', f, gain, -3, when + dur, filt);
      voice('sine', f * 2, gain * 0.26, 2, when + dur * 0.6, filt);
    } else if (kind === 'pizz') {
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass'; filt.Q.value = 0.8;
      filt.frequency.setValueAtTime(1900, when);
      filt.frequency.exponentialRampToValueAtTime(480, when + dur);
      filt.connect(out);
      voice('sawtooth', f, gain, 3, when + dur, filt);
      voice('triangle', f * 2, gain * 0.22, -4, when + dur * 0.5, filt);
    } else {
      // bass (tuba pizzicato)
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass'; filt.frequency.value = 420; filt.Q.value = 0.6;
      filt.connect(out);
      voice('triangle', f, gain, 0, when + dur, filt);
      voice('sawtooth', f, gain * 0.3, 4, when + dur * 0.7, filt);
      voice('sine', f * 0.5, gain * 0.35, 0, when + dur, filt);
    }
  }

  // ───────── percussion ─────────

  _timpani(when, power = 1, dest = 'music', pan = 0) {
    const ctx = this.ctx;
    const out = this._out(dest, pan);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const f0 = 104 + power * 22;
    osc.frequency.setValueAtTime(f0, when);
    osc.frequency.exponentialRampToValueAtTime(46, when + 0.32);
    const env = this._adsr(when, 0.23 * power, 0.006, when + 0.16, 0.78);
    env.gain.cancelScheduledValues(when + 0.16);
    env.gain.setValueAtTime(0.23 * power, when + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, when + 1.15);
    env._stopAt = when + 1.15;
    osc.connect(env); env.connect(out);
    this._track(osc, when, when + 1.2);

    // Soft low thump.
    const n = this._noise(when, 0.42);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 190; lp.Q.value = 0.6;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, when);
    ng.gain.exponentialRampToValueAtTime(0.09 * power, when + 0.01);
    ng.gain.exponentialRampToValueAtTime(0.0001, when + 0.4);
    n.connect(lp); lp.connect(ng); ng.connect(out);
  }

  _impact(when, power = 1, dest = 'music', pan = 0) {
    const ctx = this.ctx;
    const out = this._out(dest, pan);
    // Long sub drop.
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(82, when);
    sub.frequency.exponentialRampToValueAtTime(29, when + 0.55);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, when);
    sg.gain.exponentialRampToValueAtTime(0.42 * power, when + 0.012);
    sg.gain.exponentialRampToValueAtTime(0.0001, when + 1.25 + 0.2 * power);
    sub.connect(sg); sg.connect(out);
    this._track(sub, when, when + 1.6);

    // Body.
    const n = this._noise(when, 1.0);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7;
    lp.frequency.setValueAtTime(880, when);
    lp.frequency.exponentialRampToValueAtTime(110, when + 0.7);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, when);
    ng.gain.exponentialRampToValueAtTime(0.24 * power, when + 0.012);
    ng.gain.exponentialRampToValueAtTime(0.0001, when + 0.95);
    n.connect(lp); lp.connect(ng); ng.connect(out);

    // Crack transient.
    const c = this._noise(when, 0.3);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 800;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.0001, when);
    cg.gain.exponentialRampToValueAtTime(0.13 * power, when + 0.004);
    cg.gain.exponentialRampToValueAtTime(0.0001, when + 0.24);
    c.connect(hp); hp.connect(cg); cg.connect(out);
  }

  _cym(when, dur, power = 1, kind = 'crash', dest = 'music', pan = 0) {
    const ctx = this.ctx;
    const out = this._out(dest, pan);
    const swell = kind === 'swell';
    const stopAt = swell ? when + dur + 1.25 : when + dur + 0.1;
    const n = this._noise(when, stopAt - when + 0.05);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = swell ? 3000 : 3600; hp.Q.value = 0.5;
    const bp = ctx.createBiquadFilter(); bp.type = 'peaking'; bp.frequency.value = 7200; bp.gain.value = 5; bp.Q.value = 0.8;
    const g = ctx.createGain();
    const peak = 0.07 * power;
    if (swell) {
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0003), when + dur);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur + 1.2);
    } else {
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0003), when + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    }
    n.connect(hp); hp.connect(bp); bp.connect(g); g.connect(out);
  }

  _riser(when, dur, power = 1, dest = 'music') {
    const ctx = this.ctx;
    const out = this._out(dest, 0);
    // Noise sweep.
    const n = this._noise(when, dur + 0.12);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.1;
    bp.frequency.setValueAtTime(230, when);
    bp.frequency.exponentialRampToValueAtTime(4300, when + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.075 * power, when + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur + 0.09);
    n.connect(bp); bp.connect(g); g.connect(out);

    // Tonal sweep.
    const osc = ctx.createOscillator(); osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(84, when);
    osc.frequency.exponentialRampToValueAtTime(470, when + dur);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.2;
    lp.frequency.setValueAtTime(520, when);
    lp.frequency.exponentialRampToValueAtTime(2600, when + dur);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, when);
    og.gain.exponentialRampToValueAtTime(0.036 * power, when + dur);
    og.gain.exponentialRampToValueAtTime(0.0001, when + dur + 0.07);
    osc.connect(lp); lp.connect(og); og.connect(out);
    this._track(osc, when, when + dur + 0.12);
  }

  _snareRoll(when, dur, power = 1) {
    const ctx = this.ctx;
    const out = this._out('music', 0.15);
    const step = 0.048;
    const n = Math.max(1, Math.floor(dur / step));
    for (let i = 0; i < n; i++) {
      const t = when + i * step;
      const p = i / n;
      const nz = this._noise(t, 0.07, false);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 0.7;
      const g = ctx.createGain();
      const peak = (0.011 + 0.042 * p) * power;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      nz.connect(bp); bp.connect(g); g.connect(out);
    }
  }

  // ───────── sound effects ─────────

  launch(x0, burstX, whenT, ev = {}) {
    if (!this.ctx || !this.started) return;
    const ctx = this.ctx;
    const when = this.t0 + whenT;
    const pan = clamp(((x0 + burstX) * 0.5 - 8) / 7.5, -0.85, 0.85);
    const scale = ev.scale || 1;
    const out = this._out('sfx', pan);
    // Whoosh.
    const n = this._noise(when, 0.72);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.25;
    bp.frequency.setValueAtTime(420 * (0.9 + 0.2 * Math.random()), when);
    bp.frequency.exponentialRampToValueAtTime(2100, when + 0.5);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.07 * scale, when + 0.07);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.62);
    n.connect(bp); bp.connect(g); g.connect(out);
    // Whistle rise.
    const osc = ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(150, when);
    osc.frequency.exponentialRampToValueAtTime(620, when + 0.48);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, when);
    og.gain.exponentialRampToValueAtTime(0.026 * scale, when + 0.12);
    og.gain.exponentialRampToValueAtTime(0.0001, when + 0.56);
    osc.connect(og); og.connect(out);
    this._track(osc, when, when + 0.62);
  }

  boom(x, y, power = 1, whenT = 0) {
    if (!this.ctx || !this.started) return;
    const ctx = this.ctx;
    const when = this.t0 + whenT;
    const pan = clamp((x - 8) / 7.5, -0.85, 0.85);
    const out = this._out('sfx', pan);
    const p = Math.max(0.12, power);

    // Sub thump.
    const sub = ctx.createOscillator(); sub.type = 'sine';
    sub.frequency.setValueAtTime(86 + 16 * Math.min(1.5, p), when);
    sub.frequency.exponentialRampToValueAtTime(33, when + 0.5);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, when);
    sg.gain.exponentialRampToValueAtTime(0.5 * p, when + 0.012);
    sg.gain.exponentialRampToValueAtTime(0.0001, when + 1.05 + 0.25 * p);
    sub.connect(sg); sg.connect(out);
    this._track(sub, when, when + 1.7);

    // Low body.
    const n1 = this._noise(when, 1.25);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7;
    lp.frequency.setValueAtTime(980, when);
    lp.frequency.exponentialRampToValueAtTime(130, when + 0.65);
    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.0001, when);
    g1.gain.exponentialRampToValueAtTime(0.36 * p, when + 0.012);
    g1.gain.exponentialRampToValueAtTime(0.0001, when + 0.9 + 0.2 * p);
    n1.connect(lp); lp.connect(g1); g1.connect(out);

    // Sharp crack.
    const n2 = this._noise(when, 0.25);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1300;
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, when);
    g2.gain.exponentialRampToValueAtTime(0.2 * p, when + 0.004);
    g2.gain.exponentialRampToValueAtTime(0.0001, when + 0.18);
    n2.connect(hp); hp.connect(g2); g2.connect(out);

    // Sizzling ember tail.
    const n3 = this._noise(when + 0.05, 1.5 + 0.3 * p);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 5200; bp.Q.value = 0.5;
    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.0001, when + 0.05);
    g3.gain.exponentialRampToValueAtTime(0.018 * p, when + 0.2);
    g3.gain.exponentialRampToValueAtTime(0.0001, when + 1.55 + 0.3 * p);
    n3.connect(bp); bp.connect(g3); g3.connect(out);
  }

  mine(x, whenT, power = 0.4) {
    if (!this.ctx || !this.started) return;
    const ctx = this.ctx;
    const when = this.t0 + whenT;
    const pan = clamp((x - 8) / 7.5, -0.85, 0.85);
    const out = this._out('sfx', pan);
    const n = this._noise(when, 0.9);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.0;
    bp.frequency.setValueAtTime(700, when);
    bp.frequency.exponentialRampToValueAtTime(3600, when + 0.45);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.06 * (power / 0.42), when + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.5);
    n.connect(bp); bp.connect(g); g.connect(out);
    // Sparkle crackles.
    for (let i = 0; i < 5; i++) {
      const t = when + 0.08 + i * 0.095 + Math.random() * 0.03;
      const nz = this._noise(t, 0.06, false);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3200 + Math.random() * 2500; f.Q.value = 1.2;
      const gg = ctx.createGain();
      gg.gain.setValueAtTime(0.0001, t);
      gg.gain.exponentialRampToValueAtTime(0.028, t + 0.004);
      gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      nz.connect(f); f.connect(gg); gg.connect(out);
    }
  }

  pop(whenT) {
    if (!this.ctx || !this.started) return;
    const ctx = this.ctx, when = this.t0 + whenT;
    const out = this._out('sfx', 0.05);
    const osc = ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(540, when);
    osc.frequency.exponentialRampToValueAtTime(160, when + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.22, when + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.17);
    osc.connect(g); g.connect(out);
    this._track(osc, when, when + 0.22);
    const n = this._noise(when, 0.12);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1100;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, when);
    ng.gain.exponentialRampToValueAtTime(0.09, when + 0.004);
    ng.gain.exponentialRampToValueAtTime(0.0001, when + 0.09);
    n.connect(hp); hp.connect(ng); ng.connect(out);
  }

  titSwell(whenT, power = 1) {
    const when = this.t0 + whenT;
    const notes = ['D6', 'A6', 'F#6', 'D7', 'A6'];
    notes.forEach((n, i) => this._pluck(when + i * 0.075, 'glock', midi(n), 0.75, 0.032 * power, { dest: 'sfx', pan: (i - 2) * 0.24 }));
    this._cym(when, 0.9, 0.36 * power, 'crash', 'sfx');
  }

  thunder(whenT, power = 1) {
    if (!this.ctx || !this.started) return;
    const ctx = this.ctx, when = this.t0 + whenT;
    const out = this._out('ambient', -0.25);
    const n = this._noise(when, 3.2);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.8;
    lp.frequency.setValueAtTime(160, when);
    lp.frequency.exponentialRampToValueAtTime(48, when + 2.3);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.11 * power, when + 0.42);
    g.gain.exponentialRampToValueAtTime(0.045 * power, when + 1.1);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 3.0);
    n.connect(lp); lp.connect(g); g.connect(out);
    // Distant mid crackle.
    const n2 = this._noise(when + 0.08, 0.9);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 340; bp.Q.value = 0.6;
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, when + 0.08);
    g2.gain.exponentialRampToValueAtTime(0.035 * power, when + 0.2);
    g2.gain.exponentialRampToValueAtTime(0.0001, when + 1.0);
    n2.connect(bp); bp.connect(g2); g2.connect(out);
  }

  heartbeat(whenT, power = 1) {
    if (!this.ctx || !this.started) return;
    for (const [offset, p] of [[0, 1], [0.17, 0.72]]) {
      this._timpani(this.t0 + whenT + offset, 0.36 * power * p, 'ambient', 0);
    }
  }

  finalRiser(whenT, dur = 1.18) {
    if (!this.ctx || !this.started) return;
    const when = this.t0 + whenT;
    this._riser(when, dur, 1.15, 'ambient');
    const ctx = this.ctx, out = this._out('ambient', 0);
    const sub = ctx.createOscillator(); sub.type = 'sine';
    sub.frequency.setValueAtTime(28, when);
    sub.frequency.exponentialRampToValueAtTime(58, when + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.14, when + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur + 0.08);
    sub.connect(g); g.connect(out);
    this._track(sub, when, when + dur + 0.12);
  }

  scratch(whenT) {
    if (!this.ctx || !this.started) return;
    const ctx = this.ctx, when = this.t0 + whenT;
    const out = this._out('sfx', 0.1);
    const n = this._noise(when, 0.28);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.2;
    bp.frequency.setValueAtTime(1900, when);
    bp.frequency.exponentialRampToValueAtTime(260, when + 0.22);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.1, when + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.24);
    n.connect(bp); bp.connect(g); g.connect(out);
    const osc = ctx.createOscillator(); osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(760, when);
    osc.frequency.exponentialRampToValueAtTime(62, when + 0.22);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1300;
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, when);
    og.gain.exponentialRampToValueAtTime(0.07, when + 0.012);
    og.gain.exponentialRampToValueAtTime(0.0001, when + 0.24);
    osc.connect(lp); lp.connect(og); og.connect(out);
    this._track(osc, when, when + 0.3);
  }

  shoutHoy(whenT) {
    if (!this.ctx || !this.started) return;
    const ctx = this.ctx, when = this.t0 + whenT;
    const out = this._out('sfx', 0);
    const endT = when + 0.9;

    // "H" breath.
    const breath = this._noise(when, 0.2);
    const bh = ctx.createBiquadFilter(); bh.type = 'bandpass'; bh.frequency.value = 1250; bh.Q.value = 0.7;
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, when);
    bg.gain.exponentialRampToValueAtTime(0.3, when + 0.025);
    bg.gain.exponentialRampToValueAtTime(0.0001, when + 0.16);
    breath.connect(bh); bh.connect(bg); bg.connect(out);

    // Glottal source → vowel formants → soft clip.
    const mix = ctx.createGain(); mix.gain.value = 1;
    const shaper = ctx.createWaveShaper(); shaper.curve = this.shoutCurve; shaper.oversample = '2x';
    const voice = ctx.createGain();
    voice.gain.setValueAtTime(0.0001, when + 0.02);
    voice.gain.exponentialRampToValueAtTime(0.85, when + 0.07);
    voice.gain.setValueAtTime(0.85, endT - 0.22);
    voice.gain.exponentialRampToValueAtTime(0.0001, endT);
    mix.connect(shaper); shaper.connect(voice); voice.connect(out);

    const formants = [
      { type: 'bandpass', q: 4.2, gain: 1.0, a: 560, a2: 520, b: 330 },
      { type: 'bandpass', q: 7.5, gain: 0.9, a: 940, a2: 980, b: 2250 },
      { type: 'bandpass', q: 10, gain: 0.34, a: 2550, a2: 2700, b: 2950 },
    ];
    for (const f of formants) {
      const filt = ctx.createBiquadFilter(); filt.type = f.type; filt.Q.value = f.q;
      filt.frequency.setValueAtTime(f.a, when + 0.03);
      filt.frequency.setValueAtTime(f.a2, when + 0.34);
      filt.frequency.exponentialRampToValueAtTime(f.b, when + 0.52);
      const fg = ctx.createGain(); fg.gain.value = f.gain;
      filt.connect(fg); fg.connect(mix);

      for (const det of [-16, 14]) {
        const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.detune.value = det;
        osc.frequency.setValueAtTime(235, when + 0.03);
        osc.frequency.exponentialRampToValueAtTime(355, when + 0.24);
        osc.frequency.exponentialRampToValueAtTime(318, when + 0.44);
        osc.frequency.exponentialRampToValueAtTime(205, when + 0.85);
        const og = ctx.createGain(); og.gain.value = 0.36;
        osc.connect(og); og.connect(filt);
        this._track(osc, when, endT + 0.08);
      }
    }

    // Cinematic slam + record-stop under the shout.
    this._impact(when + 0.02, 0.45, 'sfx', 0);
    this.scratch(whenT + 0.03);
  }

  sfxTick(whenT, pan = 0.2) {
    if (!this.ctx || !this.started) return;
    const ctx = this.ctx, when = this.t0 + whenT;
    const out = this._out('sfx', pan);
    const osc = ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(1350, when);
    osc.frequency.exponentialRampToValueAtTime(880, when + 0.045);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.04, when + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.06);
    osc.connect(g); g.connect(out);
    this._track(osc, when, when + 0.09);
  }

  fizz(whenT) {
    if (!this.ctx || !this.started) return;
    const ctx = this.ctx, when = this.t0 + whenT;
    const out = this._out('sfx', -0.05);
    const n = this._noise(when, 0.95);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 4800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.03, when + 0.15);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.9);
    n.connect(hp); hp.connect(g); g.connect(out);
    // A few crackles.
    for (let i = 0; i < 4; i++) {
      const t = when + 0.2 + i * 0.16 + Math.random() * 0.04;
      const nz = this._noise(t, 0.05, false);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 5000 + Math.random() * 2000; f.Q.value = 1.4;
      const gg = ctx.createGain();
      gg.gain.setValueAtTime(0.0001, t);
      gg.gain.exponentialRampToValueAtTime(0.022, t + 0.004);
      gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      nz.connect(f); f.connect(gg); gg.connect(out);
    }
  }

  tinyLaunch(whenT) {
    if (!this.ctx || !this.started) return;
    const ctx = this.ctx, when = this.t0 + whenT;
    const out = this._out('sfx', 0);
    const n = this._noise(when, 0.62);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.6;
    bp.frequency.setValueAtTime(760, when);
    bp.frequency.exponentialRampToValueAtTime(2500, when + 0.4);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.04, when + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.56);
    n.connect(bp); bp.connect(g); g.connect(out);
  }

  bonk(whenT) {
    if (!this.ctx || !this.started) return;
    const ctx = this.ctx, when = this.t0 + whenT;
    const out = this._out('sfx', 0.05);
    const osc = ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(520, when);
    osc.frequency.exponentialRampToValueAtTime(150, when + 0.38);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 17;
    const lg = ctx.createGain(); lg.gain.value = 42;
    lfo.connect(lg); lg.connect(osc.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.19, when + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.5);
    osc.connect(g); g.connect(out);
    this._track(osc, when, when + 0.56);
    this._track(lfo, when, when + 0.56);
    // Woodblock click.
    const click = ctx.createOscillator(); click.type = 'triangle';
    click.frequency.setValueAtTime(900, when);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.0001, when);
    cg.gain.exponentialRampToValueAtTime(0.12, when + 0.003);
    cg.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
    click.connect(cg); cg.connect(out);
    this._track(click, when, when + 0.08);
  }

  comicSting(whenT) {
    if (!this.ctx || !this.started) return;
    const ctx = this.ctx, when = this.t0 + whenT;
    const out = this._out('sfx', 0);
    // "Ta-da… tss!" — two brassy notes, sparkle, snare tap and a deflating tuba.
    this._brass(when + 0.02, midi('A4'), 0.13, 0.095, { dest: 'sfx', cutoff: 2800, release: 0.05 });
    this._brass(when + 0.02, midi('C#5'), 0.13, 0.07, { dest: 'sfx', cutoff: 2800, release: 0.05 });
    this._brass(when + 0.2, midi('D5'), 0.2, 0.105, { dest: 'sfx', cutoff: 3200, release: 0.07 });
    this._brass(when + 0.2, midi('F#5'), 0.2, 0.075, { dest: 'sfx', cutoff: 3200, release: 0.07 });
    this._timpani(when + 0.2, 0.55, 'sfx');
    this._cym(when + 0.36, 0.85, 0.72, 'crash', 'sfx');
    // Tuba "wah-wah-wahhh" (descending).
    const tuba = ctx.createOscillator(); tuba.type = 'sawtooth';
    tuba.frequency.setValueAtTime(hz(midi('D3')), when + 0.45);
    tuba.frequency.setValueAtTime(hz(midi('D3')), when + 0.7);
    tuba.frequency.exponentialRampToValueAtTime(hz(midi('C#3')), when + 0.74);
    tuba.frequency.setValueAtTime(hz(midi('C#3')), when + 0.95);
    tuba.frequency.exponentialRampToValueAtTime(hz(midi('D3')), when + 0.99);
    tuba.frequency.exponentialRampToValueAtTime(hz(midi('A2')), when + 1.35);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2.2;
    lp.frequency.setValueAtTime(380, when + 0.45);
    lp.frequency.linearRampToValueAtTime(900, when + 0.7);
    lp.frequency.linearRampToValueAtTime(380, when + 0.95);
    lp.frequency.linearRampToValueAtTime(680, when + 1.2);
    lp.frequency.exponentialRampToValueAtTime(260, when + 1.5);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.0001, when + 0.45);
    tg.gain.exponentialRampToValueAtTime(0.13, when + 0.48);
    tg.gain.setValueAtTime(0.13, when + 1.28);
    tg.gain.exponentialRampToValueAtTime(0.0001, when + 1.52);
    tuba.connect(lp); lp.connect(tg); tg.connect(out);
    this._track(tuba, when + 0.45, when + 1.6);
    this._brass(when + 0.45, midi('D3'), 0.12, 0.08, { dest: 'sfx', cutoff: 1400, release: 0.04 });
    this._brass(when + 0.72, midi('C#3'), 0.12, 0.08, { dest: 'sfx', cutoff: 1400, release: 0.04 });
    this._brass(when + 0.99, midi('D2'), 0.34, 0.1, { dest: 'sfx', cutoff: 1200, release: 0.16 });
    // Sparkle finish.
    ['D6', 'F#6', 'A6', 'D7'].forEach((n, i) => this._pluck(when + 0.42 + i * 0.07, 'glock', midi(n), 0.8, 0.038, { dest: 'sfx', pan: (i - 1.5) * 0.25 }));
  }

  handleSfx(ev) {
    const t = ev.t;
    switch (ev.name) {
      case 'thunder': this.thunder(t, ev.power || 1); break;
      case 'spark': {
        // A tiny ember crackle for the opening spark.
        if (!this.ctx || !this.started) break;
        const ctx = this.ctx, when = this.t0 + t;
        const out = this._out('sfx', 0);
        const n = this._noise(when, 0.95);
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3600; bp.Q.value = 0.9;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, when);
        g.gain.exponentialRampToValueAtTime(0.03, when + 0.35);
        g.gain.exponentialRampToValueAtTime(0.0001, when + 0.9);
        n.connect(bp); bp.connect(g); g.connect(out);
        break;
      }
      case 'hoy': this.shoutHoy(t); break;
      case 'tick': this.sfxTick(t, Math.random() < 0.5 ? -0.2 : 0.22); break;
      case 'fizz': this.fizz(t); break;
      case 'tinyLaunch': this.tinyLaunch(t); break;
      case 'pop': this.pop(t); break;
      case 'bonk': this.bonk(t); break;
      case 'titleSwell': this.titSwell(t, ev.power || 1); break;
      case 'heartbeat': this.heartbeat(t, 1); break;
      case 'finalRiser': this.finalRiser(t, 1.18); break;
      case 'comicSting': this.comicSting(t); break;
      default: break;
    }
  }
}
