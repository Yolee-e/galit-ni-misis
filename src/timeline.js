// The entire 43-second show is authored here: shells, bursts, captions, camera and audio cues.

export const SHOW_DURATION = 43.6;
export const END_CARD_AT = 42.85;

export const CHAPTERS = [
  { t: 0, label: 'PROLOGUE' },
  { t: 3.6, label: 'UNANG PUTOK' },
  { t: 6.95, label: 'GALIT NI MISIS' },
  { t: 12.42, label: 'HOY!' },
  { t: 14.95, label: 'SINO NA NAMAN YAN?!' },
  { t: 17.35, label: 'UMUWI KA NA!' },
  { t: 21.25, label: 'WALA KANG TAKAS!' },
  { t: 25, label: 'TENSION' },
  { t: 30, label: 'HINTO' },
  { t: 32.6, label: 'GRAND FINALE' },
  { t: 40.3, label: 'HAPPY NEW YEAR' },
];

const CAMERA_KEYS = [
  { t: 0, x: 8, y: 4.5, z: 1.0 },
  { t: 3.3, x: 8, y: 4.52, z: 1.01 },
  { t: 4.6, x: 8, y: 4.68, z: 1.04 },
  { t: 6.7, x: 8, y: 4.92, z: 1.065 },
  { t: 8.3, x: 8, y: 5.04, z: 1.115 },
  { t: 10.4, x: 8, y: 5.03, z: 1.11 },
  { t: 11.4, x: 8, y: 4.86, z: 1.045 },
  { t: 12.42, x: 8, y: 4.78, z: 1.03 },
  { t: 14.0, x: 8, y: 4.65, z: 0.995 },
  { t: 14.95, x: 8, y: 4.7, z: 1.015 },
  { t: 17.1, x: 7.9, y: 4.75, z: 1.04 },
  { t: 18.2, x: 6.9, y: 4.95, z: 1.085 },
  { t: 19.8, x: 8.2, y: 4.95, z: 1.08 },
  { t: 21.2, x: 9.1, y: 4.9, z: 1.07 },
  { t: 22.6, x: 8.7, y: 4.85, z: 1.045 },
  { t: 24.8, x: 8.0, y: 4.8, z: 1.03 },
  { t: 27.2, x: 7.7, y: 4.8, z: 1.05 },
  { t: 29.4, x: 8.2, y: 4.8, z: 1.055 },
  { t: 30.6, x: 8, y: 4.55, z: 1.0 },
  { t: 32.5, x: 8, y: 4.5, z: 1.0 },
  { t: 35.5, x: 8, y: 4.55, z: 1.01 },
  { t: 38.8, x: 8, y: 4.55, z: 1.005 },
  { t: 43.6, x: 8, y: 4.5, z: 1.0 },
];

// Chapter markers shown on the slim timeline.
export const TIMELINE_MARKS = [0, 3.6, 6.95, 12.42, 17.35, 21.25, 25, 30, 32.6, 40.3, 43.6];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildTimeline() {
  const rng = mulberry32(20261231);
  const events = [];

  const shell = (launch, burst, x, y, spec) => {
    const x0 = spec.x0 ?? 8 + (x - 8) * 0.9 + (rng() - 0.5) * 0.55;
    const dur = Math.max(0.3, burst - launch);
    events.push({
      type: 'launch',
      t: launch,
      x: x0,
      y: 0.26,
      tx: x,
      ty: y,
      dur,
      scale: spec.rocketScale || 1,
      palette: spec.palette || 'gold',
    });
    events.push({ type: 'burst', t: burst, spec: { ...spec, x, y } });
  };

  const burst = (t, x, y, spec) => {
    events.push({ type: 'burst', t, spec: { ...spec, x, y } });
  };

  const mine = (t, x, spec) => {
    events.push({ type: 'mine', t, x, spec });
  };

  const rain = (t, spec) => {
    events.push({ type: 'rain', t, spec });
  };

  const sfx = (t, name, extra = {}) => {
    events.push({ type: 'sfx', t, name, ...extra });
  };

  const text = (t, spec) => {
    events.push({ type: 'text', t, ...spec });
  };

  // ───────────────────────────── ACT I · PROLOGUE + GOLDEN AWAKENING ─────────────────────────────
  sfx(0.3, 'thunder', { power: 0.7 });
  sfx(1.95, 'thunder', { power: 0.45 });
  sfx(1.35, 'spark');

  // First enormous golden shell + flanking volley.
  shell(3.35, 4.15, 8.0, 6.0, {
    kind: 'chrys', radius: 2.72, count: 470, palette: 'gold', trail: 5, life: 3.0,
    power: 1.45, shake: 0.4, flash: 0.95, flashRadius: 1.25, smoke: 12,
    secondary: { kind: 'chrys', radius: 1.05, count: 110, palette: 'white', trail: 2, life: 1.55 },
    crackle: 90,
  });
  shell(3.85, 4.62, 4.3, 5.55, {
    kind: 'chrys', radius: 2.05, count: 330, palette: 'gold', trail: 5, life: 2.8, power: 0.95, shake: 0.18, flash: 0.45, smoke: 7,
  });
  shell(4.05, 4.82, 11.75, 5.8, {
    kind: 'chrys', radius: 2.15, count: 340, palette: 'gold', trail: 5, life: 2.8, power: 0.95, shake: 0.18, flash: 0.45, smoke: 7,
  });
  shell(4.72, 5.38, 6.25, 7.1, {
    kind: 'peony', radius: 1.55, count: 240, palette: 'gold', trail: 3, life: 2.3, power: 0.7, flash: 0.32, smoke: 5,
  });
  shell(4.9, 5.56, 10.0, 7.3, {
    kind: 'peony', radius: 1.65, count: 250, palette: 'amber', trail: 3, life: 2.3, power: 0.7, flash: 0.32, smoke: 5,
  });
  shell(5.35, 6.1, 8.0, 6.72, {
    kind: 'willow', radius: 2.45, count: 380, palette: 'gold', trail: 7, life: 4.1, power: 1.2, shake: 0.16, flash: 0.6, smoke: 10,
  });
  burst(5.85, 3.2, 4.6, { kind: 'peony', radius: 1.2, count: 175, palette: 'amber', trail: 2, life: 2.0, power: 0.55, flash: 0.22, smoke: 4 });
  burst(5.95, 12.8, 4.45, { kind: 'peony', radius: 1.2, count: 175, palette: 'amber', trail: 2, life: 2.0, power: 0.55, flash: 0.22, smoke: 4 });
  shell(6.25, 6.95, 4.9, 6.2, {
    kind: 'chrys', radius: 1.7, count: 280, palette: 'gold', trail: 4, life: 2.6, power: 0.8, flash: 0.35, smoke: 6, crackle: 45,
  });
  shell(6.55, 7.24, 11.2, 6.02, {
    kind: 'chrys', radius: 1.7, count: 280, palette: 'gold', trail: 4, life: 2.6, power: 0.8, flash: 0.35, smoke: 6, crackle: 45,
  });

  // The title, written in sparks.
  text(6.95, {
    text: 'GALIT NI MISIS', cx: 8.0, cy: 6.46, width: 11.15, points: 2450, palette: 'gold',
    life: 4.15, form: 0.95, maxDelay: 0.36, size: 0.078,
  });
  sfx(6.98, 'titleSwell');
  shell(8.35, 9.04, 2.55, 5.35, {
    kind: 'chrys', radius: 1.55, count: 260, palette: 'gold', trail: 5, life: 2.7, power: 0.75, flash: 0.3, smoke: 6,
  });
  shell(8.55, 9.24, 13.45, 5.45, {
    kind: 'chrys', radius: 1.55, count: 260, palette: 'amber', trail: 5, life: 2.7, power: 0.75, flash: 0.3, smoke: 6,
  });
  shell(9.25, 10.0, 8.0, 8.16, {
    kind: 'willow', radius: 1.42, count: 250, palette: 'gold', trail: 6, life: 3.6, power: 0.72, flash: 0.25, smoke: 5,
  });
  shell(9.9, 10.58, 4.7, 4.95, {
    kind: 'peony', radius: 1.42, count: 220, palette: 'white', trail: 3, life: 2.2, power: 0.72, flash: 0.32, smoke: 5,
  });
  shell(10.05, 10.73, 11.3, 5.15, {
    kind: 'peony', radius: 1.42, count: 220, palette: 'white', trail: 3, life: 2.2, power: 0.72, flash: 0.32, smoke: 5,
  });

  // ───────────────────────────── ACT II · ANGER, "HOY!", AND THE BIG ONE ─────────────────────────────
  shell(10.55, 11.22, 8.0, 4.7, {
    kind: 'chrys', radius: 2.2, count: 370, palette: 'ember', trail: 5, life: 2.8, power: 1.05, shake: 0.2, flash: 0.55, smoke: 8,
  });
  shell(11.2, 11.86, 5.3, 5.7, {
    kind: 'chrys', radius: 1.9, count: 320, palette: 'ember', trail: 5, life: 2.7, power: 0.9, flash: 0.4, smoke: 7,
  });
  shell(11.42, 12.08, 10.7, 5.95, {
    kind: 'chrys', radius: 2.0, count: 330, palette: 'ember', trail: 5, life: 2.7, power: 0.9, flash: 0.4, smoke: 7,
  });
  shell(11.65, 12.3, 8.0, 6.9, {
    kind: 'peony', radius: 1.7, count: 270, palette: 'red', trail: 3, life: 2.2, power: 0.8, flash: 0.34, smoke: 6,
  });

  // Everyone freezes.
  sfx(12.42, 'hoy');
  sfx(13.2, 'tick');
  sfx(13.58, 'tick');
  sfx(13.86, 'fizz');
  sfx(14.06, 'tinyLaunch');
  // The tiny, overconfident firework.
  shell(14.06, 14.64, 7.92, 5.08, {
    kind: 'peony', radius: 0.34, count: 18, palette: 'pink', trail: 1, life: 0.95, power: 0.14, rocketScale: 0.5,
    rocketColor: [1.0, 0.45, 0.7], noSmoke: true,
  });
  sfx(14.66, 'pop');
  // …and the enormous answer.
  burst(14.95, 8.0, 5.58, {
    kind: 'chrys', radius: 3.72, count: 760, palette: 'ember', trail: 5, life: 3.15,
    power: 2.0, shake: 0.95, flash: 1.75, flashRadius: 1.35, flashColor: [1.0, 0.36, 0.12], smoke: 22,
    secondary: { kind: 'chrys', radius: 1.5, count: 140, palette: 'white', trail: 2, life: 1.7 },
    crackle: 150,
  });
  shell(15.3, 15.98, 2.8, 6.4, {
    kind: 'chrys', radius: 1.7, count: 280, palette: 'ember', trail: 5, life: 2.6, power: 0.82, flash: 0.32, smoke: 6,
  });
  shell(15.5, 16.18, 13.2, 6.6, {
    kind: 'chrys', radius: 1.7, count: 280, palette: 'ember', trail: 5, life: 2.6, power: 0.82, flash: 0.32, smoke: 6,
  });
  shell(15.82, 16.5, 5.9, 7.55, {
    kind: 'chrys', radius: 1.6, count: 260, palette: 'red', trail: 4, life: 2.5, power: 0.78, flash: 0.3, smoke: 6,
  });
  shell(16.1, 16.78, 10.3, 5.1, {
    kind: 'peony', radius: 1.62, count: 250, palette: 'orange', trail: 3, life: 2.2, power: 0.78, flash: 0.3, smoke: 5,
  });
  shell(16.36, 17.04, 4.1, 4.2, {
    kind: 'peony', radius: 1.45, count: 230, palette: 'ember', trail: 3, life: 2.2, power: 0.72, flash: 0.28, smoke: 5,
  });
  shell(16.65, 17.32, 11.8, 4.4, {
    kind: 'peony', radius: 1.5, count: 235, palette: 'ember', trail: 3, life: 2.2, power: 0.72, flash: 0.28, smoke: 5,
  });

  // ───────────────────────────── ACT III · ROMANTIC COMEDY ─────────────────────────────
  shell(17.35, 18.0, 5.3, 6.1, {
    kind: 'heart', radius: 1.78, count: 320, palette: 'pink', trail: 1, life: 3.0, power: 0.8, flash: 0.42,
    flashColor: [1.0, 0.42, 0.66], flashRadius: 0.85, smoke: 6, sag: 0.42,
  });
  shell(17.65, 18.3, 10.8, 6.62, {
    kind: 'heart', radius: 1.52, count: 280, palette: 'pink', trail: 1, life: 2.9, power: 0.72, flash: 0.36,
    flashColor: [1.0, 0.45, 0.7], flashRadius: 0.75, smoke: 5, sag: 0.4,
  });
  shell(18.5, 19.15, 8.0, 7.08, {
    kind: 'heart', radius: 1.16, count: 240, palette: 'rose', trail: 1, life: 2.7, power: 0.58, flash: 0.26,
    flashColor: [1.0, 0.52, 0.74], flashRadius: 0.6, smoke: 4, sag: 0.36,
  });
  // A cheeky red crack interrupts the romance.
  shell(19.25, 19.65, 8.0, 5.45, {
    kind: 'crossette', radius: 1.55, count: 92, palette: 'ember', trail: 3, life: 1.85, power: 0.92,
    shake: 0.2, flash: 0.5, flashColor: [1.0, 0.34, 0.16], smoke: 6, sag: 0.25,
  });
  sfx(19.68, 'bonk');
  shell(19.2, 19.86, 3.2, 6.82, {
    kind: 'heart', radius: 1.18, count: 230, palette: 'pink', trail: 1, life: 2.7, power: 0.58, flash: 0.26,
    flashColor: [1.0, 0.48, 0.7], flashRadius: 0.6, smoke: 4, sag: 0.36,
  });
  shell(19.4, 20.06, 12.8, 5.25, {
    kind: 'heart', radius: 1.22, count: 230, palette: 'rose', trail: 1, life: 2.7, power: 0.58, flash: 0.26,
    flashColor: [1.0, 0.48, 0.7], flashRadius: 0.6, smoke: 4, sag: 0.36,
  });
  burst(20.0, 8.0, 7.66, { kind: 'peony', radius: 1.15, count: 190, palette: 'pink', trail: 2, life: 2.1, power: 0.56, flash: 0.24, smoke: 4 });
  shell(20.3, 20.98, 6.6, 4.72, {
    kind: 'peony', radius: 1.5, count: 230, palette: 'rose', trail: 3, life: 2.2, power: 0.72, flash: 0.3, smoke: 5,
  });
  shell(20.55, 21.2, 9.6, 4.92, {
    kind: 'willow', radius: 1.72, count: 270, palette: 'gold', trail: 6, life: 3.6, power: 0.8, flash: 0.34, smoke: 6,
  });

  // ───────────────────────────── ACT IV · WHIMSICAL SMILERS & RINGS ─────────────────────────────
  shell(21.25, 21.95, 8.0, 6.15, {
    kind: 'smiley', radius: 1.56, count: 248, palette: 'smiley', trail: 1, life: 2.9, power: 0.76, flash: 0.36,
    flashColor: [1.0, 0.82, 0.36], flashRadius: 0.7, smoke: 5, sag: 0.44, rot: 0,
  });
  shell(21.5, 22.12, 3.9, 5.05, {
    kind: 'ring', radius: 1.62, count: 215, palette: 'cyan', trail: 2, life: 2.5, power: 0.66, flash: 0.34,
    flashColor: [0.3, 0.75, 1.0], flashRadius: 0.7, smoke: 5,
  });
  shell(21.65, 22.27, 12.2, 5.45, {
    kind: 'ring', radius: 1.55, count: 210, palette: 'pink', trail: 2, life: 2.5, power: 0.66, flash: 0.34,
    flashColor: [1.0, 0.4, 0.7], flashRadius: 0.7, smoke: 5,
  });
  shell(21.9, 22.55, 6.0, 7.42, {
    kind: 'smiley', radius: 1.14, count: 230, palette: 'smiley', trail: 1, life: 2.8, power: 0.62, flash: 0.26, smoke: 4, sag: 0.42, rot: -0.16,
  });
  shell(22.15, 22.8, 10.4, 6.02, {
    kind: 'smiley', radius: 1.3, count: 235, palette: 'smiley', trail: 1, life: 2.8, power: 0.64, flash: 0.28, smoke: 4, sag: 0.42, rot: 0.15,
  });
  shell(22.25, 22.92, 8.0, 4.3, {
    kind: 'ring', radius: 1.92, count: 245, palette: 'teal', trail: 2, life: 2.5, power: 0.74, flash: 0.36,
    flashColor: [0.24, 0.92, 0.84], flashRadius: 0.75, smoke: 5,
  });
  shell(22.5, 23.15, 2.55, 7.05, {
    kind: 'peony', radius: 1.42, count: 220, palette: 'purple', trail: 3, life: 2.2, power: 0.68, flash: 0.28, smoke: 5,
  });
  shell(22.65, 23.3, 13.45, 7.0, {
    kind: 'peony', radius: 1.42, count: 220, palette: 'blue', trail: 3, life: 2.2, power: 0.68, flash: 0.28, smoke: 5,
  });
  shell(23.0, 23.65, 4.9, 6.15, {
    kind: 'smiley', radius: 1.04, count: 222, palette: 'smiley', trail: 1, life: 2.7, power: 0.58, flash: 0.24, smoke: 4, sag: 0.4, rot: -0.08,
  });
  shell(23.15, 23.8, 11.0, 7.3, {
    kind: 'smiley', radius: 0.98, count: 218, palette: 'smiley', trail: 1, life: 2.7, power: 0.56, flash: 0.22, smoke: 4, sag: 0.4, rot: 0.1,
  });
  shell(23.4, 24.08, 8.0, 6.92, {
    kind: 'chrys', radius: 1.86, count: 320, palette: 'gold', trail: 5, life: 2.8, power: 0.86, flash: 0.4, smoke: 7,
  });
  shell(23.65, 24.3, 3.3, 5.2, {
    kind: 'peony', radius: 1.3, count: 210, palette: 'pink', trail: 3, life: 2.1, power: 0.64, flash: 0.26, smoke: 4,
  });
  shell(23.85, 24.5, 12.7, 5.4, {
    kind: 'peony', radius: 1.3, count: 210, palette: 'blue', trail: 3, life: 2.1, power: 0.64, flash: 0.26, smoke: 4,
  });
  rain(24.05, { x: 8, y: 8.15, width: 12.2, count: 150, palette: 'gold', life: 3.2 });
  shell(24.35, 25.0, 6.2, 6.6, {
    kind: 'chrys', radius: 1.5, count: 250, palette: 'ember', trail: 4, life: 2.4, power: 0.74, flash: 0.3, smoke: 5,
  });
  shell(24.55, 25.2, 9.8, 6.1, {
    kind: 'chrys', radius: 1.5, count: 250, palette: 'purple', trail: 4, life: 2.4, power: 0.74, flash: 0.3, smoke: 5,
  });

  // ───────────────────────────── ACT V · TENSION BUILD ─────────────────────────────
  shell(24.85, 25.5, 8.0, 5.5, {
    kind: 'chrys', radius: 2.25, count: 380, palette: 'gold', trail: 5, life: 2.9, power: 1.08, shake: 0.2, flash: 0.55, smoke: 8, crackle: 60,
  });
  shell(24.95, 25.6, 3.8, 6.4, { kind: 'peony', radius: 1.55, count: 235, palette: 'ember', trail: 3, life: 2.2, power: 0.76, flash: 0.3, smoke: 5 });
  shell(25.05, 25.7, 12.2, 6.6, { kind: 'peony', radius: 1.6, count: 240, palette: 'blue', trail: 3, life: 2.2, power: 0.76, flash: 0.3, smoke: 5 });
  shell(25.3, 25.92, 5.6, 7.3, { kind: 'peony', radius: 1.45, count: 225, palette: 'purple', trail: 3, life: 2.15, power: 0.72, flash: 0.28, smoke: 5 });
  shell(25.45, 26.07, 10.4, 7.2, { kind: 'peony', radius: 1.45, count: 225, palette: 'pink', trail: 3, life: 2.15, power: 0.72, flash: 0.28, smoke: 5 });
  shell(25.55, 26.18, 8.0, 4.3, { kind: 'ring', radius: 1.75, count: 230, palette: 'gold', trail: 2, life: 2.4, power: 0.72, flash: 0.32, smoke: 5 });
  shell(25.8, 26.42, 2.7, 5.08, { kind: 'chrys', radius: 1.6, count: 265, palette: 'ember', trail: 4, life: 2.4, power: 0.78, flash: 0.3, smoke: 5 });
  shell(25.95, 26.57, 13.3, 5.2, { kind: 'chrys', radius: 1.6, count: 265, palette: 'blue', trail: 4, life: 2.4, power: 0.78, flash: 0.3, smoke: 5 });
  shell(26.05, 26.68, 8.0, 6.9, {
    kind: 'crossette', radius: 1.65, count: 88, palette: 'gold', trail: 3, life: 1.9, power: 0.86, flash: 0.36, smoke: 6, sag: 0.25,
  });
  shell(26.3, 26.95, 4.95, 5.0, { kind: 'heart', radius: 1.3, count: 240, palette: 'pink', trail: 1, life: 2.6, power: 0.64, flash: 0.26, smoke: 4, sag: 0.38 });
  shell(26.45, 27.1, 11.05, 5.3, { kind: 'heart', radius: 1.3, count: 240, palette: 'rose', trail: 1, life: 2.6, power: 0.64, flash: 0.26, smoke: 4, sag: 0.38 });
  shell(26.55, 27.2, 8.0, 7.78, { kind: 'willow', radius: 1.65, count: 270, palette: 'gold', trail: 6, life: 3.5, power: 0.82, flash: 0.34, smoke: 6 });
  shell(26.85, 27.48, 3.2, 7.0, { kind: 'ring', radius: 1.55, count: 220, palette: 'purple', trail: 2, life: 2.35, power: 0.7, flash: 0.3, smoke: 5 });
  shell(26.95, 27.58, 12.8, 7.1, { kind: 'ring', radius: 1.55, count: 220, palette: 'teal', trail: 2, life: 2.35, power: 0.7, flash: 0.3, smoke: 5 });
  shell(27.05, 27.68, 8.0, 5.6, { kind: 'chrys', radius: 2.05, count: 345, palette: 'ember', trail: 5, life: 2.75, power: 0.98, shake: 0.16, flash: 0.46, smoke: 7 });
  shell(27.3, 27.92, 6.2, 6.4, { kind: 'peony', radius: 1.35, count: 215, palette: 'pink', trail: 3, life: 2.1, power: 0.68, flash: 0.26, smoke: 4 });
  shell(27.4, 28.02, 9.8, 6.5, { kind: 'peony', radius: 1.35, count: 215, palette: 'blue', trail: 3, life: 2.1, power: 0.68, flash: 0.26, smoke: 4 });
  shell(27.55, 28.18, 4.2, 4.4, { kind: 'chrys', radius: 1.45, count: 240, palette: 'ember', trail: 4, life: 2.35, power: 0.72, flash: 0.28, smoke: 5 });
  shell(27.65, 28.28, 11.8, 4.5, { kind: 'chrys', radius: 1.45, count: 240, palette: 'gold', trail: 4, life: 2.35, power: 0.72, flash: 0.28, smoke: 5 });
  rain(28.25, { x: 8, y: 8.3, width: 14, count: 150, palette: 'gold', life: 3.0 });
  shell(27.9, 28.52, 8.0, 7.1, { kind: 'chrys', radius: 1.95, count: 330, palette: 'purple', trail: 5, life: 2.7, power: 0.95, flash: 0.44, smoke: 7 });
  shell(28.0, 28.62, 2.5, 5.7, { kind: 'ring', radius: 1.4, count: 210, palette: 'teal', trail: 2, life: 2.3, power: 0.66, flash: 0.28, smoke: 4 });
  shell(28.1, 28.72, 13.5, 5.8, { kind: 'ring', radius: 1.4, count: 210, palette: 'pink', trail: 2, life: 2.3, power: 0.66, flash: 0.28, smoke: 4 });
  shell(28.35, 28.98, 5.4, 5.1, { kind: 'willow', radius: 1.65, count: 260, palette: 'gold', trail: 6, life: 3.4, power: 0.8, flash: 0.32, smoke: 6 });
  shell(28.45, 29.08, 10.6, 5.2, { kind: 'willow', radius: 1.65, count: 260, palette: 'gold', trail: 6, life: 3.4, power: 0.8, flash: 0.32, smoke: 6 });
  shell(28.55, 29.15, 8.0, 6.5, { kind: 'peony', radius: 1.5, count: 235, palette: 'white', trail: 3, life: 2.1, power: 0.74, flash: 0.3, smoke: 5 });
  shell(28.8, 29.4, 4.0, 6.8, { kind: 'chrys', radius: 1.7, count: 275, palette: 'ember', trail: 4, life: 2.45, power: 0.82, flash: 0.32, smoke: 5 });
  shell(28.85, 29.45, 12.0, 6.9, { kind: 'chrys', radius: 1.7, count: 275, palette: 'blue', trail: 4, life: 2.45, power: 0.82, flash: 0.32, smoke: 5 });
  shell(28.95, 29.55, 8.0, 4.9, { kind: 'chrys', radius: 1.82, count: 300, palette: 'pink', trail: 4, life: 2.5, power: 0.86, flash: 0.34, smoke: 6 });
  shell(29.05, 29.68, 2.6, 4.7, { kind: 'chrys', radius: 1.4, count: 235, palette: 'gold', trail: 4, life: 2.3, power: 0.7, flash: 0.26, smoke: 4 });
  shell(29.12, 29.74, 13.4, 4.8, { kind: 'chrys', radius: 1.4, count: 235, palette: 'ember', trail: 4, life: 2.3, power: 0.7, flash: 0.26, smoke: 4 });
  shell(29.18, 29.8, 8.0, 7.5, { kind: 'chrys', radius: 1.82, count: 300, palette: 'white', trail: 4, life: 2.5, power: 0.86, flash: 0.34, smoke: 6 });
  shell(29.35, 29.92, 5.2, 6.1, { kind: 'peony', radius: 1.62, count: 250, palette: 'purple', trail: 3, life: 2.15, power: 0.8, flash: 0.3, smoke: 5 });
  shell(29.38, 29.95, 10.8, 6.2, { kind: 'peony', radius: 1.62, count: 250, palette: 'pink', trail: 3, life: 2.15, power: 0.8, flash: 0.3, smoke: 5 });
  shell(29.5, 29.96, 8.0, 5.42, {
    kind: 'chrys', radius: 2.5, count: 430, palette: 'gold', trail: 5, life: 2.9, power: 1.35, shake: 0.38, flash: 0.8, smoke: 10, crackle: 80,
    secondary: { kind: 'peony', radius: 1.0, count: 110, palette: 'white', trail: 2, life: 1.5 },
  });
  rain(29.45, { x: 8, y: 8.45, width: 15, count: 160, palette: 'gold', life: 2.9 });

  // ───────────────────────────── THE SILENCE ─────────────────────────────
  sfx(31.2, 'heartbeat');
  sfx(31.86, 'heartbeat');
  sfx(31.42, 'finalRiser');

  // ───────────────────────────── ACT VI · GRAND FINALE ─────────────────────────────
  const mineSpec = { count: 72, palette: 'gold', power: 0.42 };
  [1.8, 3.9, 6.0, 8.0, 10.0, 12.1, 14.2].forEach((x, i) => mine(32.6, x, { ...mineSpec, count: 60 + (i % 2) * 14 }));

  // Wave 1 — 33.15
  shell(32.6, 33.15, 2.7, 5.3, { kind: 'chrys', radius: 1.82, count: 300, palette: 'ember', trail: 5, life: 2.6, power: 1.0, shake: 0.2, flash: 0.48, smoke: 7 });
  shell(32.6, 33.15, 5.5, 5.9, { kind: 'chrys', radius: 1.92, count: 310, palette: 'gold', trail: 5, life: 2.7, power: 1.0, shake: 0.2, flash: 0.48, smoke: 7 });
  shell(32.6, 33.15, 8.0, 6.4, { kind: 'chrys', radius: 2.05, count: 330, palette: 'white', trail: 5, life: 2.75, power: 1.1, shake: 0.24, flash: 0.55, smoke: 8 });
  shell(32.6, 33.15, 10.5, 5.9, { kind: 'chrys', radius: 1.92, count: 310, palette: 'blue', trail: 5, life: 2.7, power: 1.0, shake: 0.2, flash: 0.48, smoke: 7 });
  shell(32.6, 33.15, 13.3, 5.3, { kind: 'chrys', radius: 1.82, count: 300, palette: 'purple', trail: 5, life: 2.6, power: 1.0, shake: 0.2, flash: 0.48, smoke: 7 });

  // Wave 2 — 33.65
  shell(33.1, 33.65, 4.0, 6.82, { kind: 'peony', radius: 1.62, count: 250, palette: 'pink', trail: 3, life: 2.2, power: 0.85, flash: 0.34, smoke: 5 });
  shell(33.1, 33.65, 12.0, 6.9, { kind: 'peony', radius: 1.62, count: 250, palette: 'pink', trail: 3, life: 2.2, power: 0.85, flash: 0.34, smoke: 5 });
  shell(33.1, 33.65, 8.0, 4.56, { kind: 'ring', radius: 1.86, count: 235, palette: 'teal', trail: 2, life: 2.45, power: 0.84, flash: 0.36, smoke: 5 });
  shell(33.1, 33.65, 8.0, 7.75, { kind: 'willow', radius: 1.72, count: 270, palette: 'gold', trail: 6, life: 3.5, power: 0.86, flash: 0.34, smoke: 6 });

  // Wave 3 — 34.15 / 34.25
  shell(33.55, 34.15, 2.4, 6.0, { kind: 'chrys', radius: 1.66, count: 270, palette: 'blue', trail: 5, life: 2.5, power: 0.88, flash: 0.34, smoke: 6 });
  shell(33.55, 34.15, 6.0, 7.1, { kind: 'chrys', radius: 1.82, count: 295, palette: 'ember', trail: 5, life: 2.55, power: 0.94, flash: 0.4, smoke: 6 });
  shell(33.55, 34.15, 10.0, 7.2, { kind: 'chrys', radius: 1.82, count: 295, palette: 'purple', trail: 5, life: 2.55, power: 0.94, flash: 0.4, smoke: 6 });
  shell(33.55, 34.15, 13.6, 6.1, { kind: 'chrys', radius: 1.66, count: 270, palette: 'red', trail: 5, life: 2.5, power: 0.88, flash: 0.34, smoke: 6 });
  shell(33.65, 34.25, 8.0, 5.3, { kind: 'chrys', radius: 2.22, count: 370, palette: 'gold', trail: 5, life: 2.85, power: 1.15, shake: 0.28, flash: 0.62, smoke: 9, crackle: 70 });

  // Wave 4 — 34.65
  shell(34.1, 34.65, 4.7, 5.2, { kind: 'heart', radius: 1.52, count: 260, palette: 'pink', trail: 1, life: 2.75, power: 0.76, flash: 0.32, smoke: 5, sag: 0.4 });
  shell(34.1, 34.65, 11.3, 5.3, { kind: 'heart', radius: 1.52, count: 260, palette: 'rose', trail: 1, life: 2.75, power: 0.76, flash: 0.32, smoke: 5, sag: 0.4 });
  shell(34.1, 34.65, 8.0, 7.42, { kind: 'willow', radius: 1.56, count: 255, palette: 'gold', trail: 6, life: 3.4, power: 0.8, flash: 0.32, smoke: 6 });

  // Wave 5 — 35.15
  shell(34.6, 35.15, 2.9, 5.0, { kind: 'chrys', radius: 1.72, count: 275, palette: 'ember', trail: 5, life: 2.5, power: 0.86, flash: 0.34, smoke: 6 });
  shell(34.6, 35.15, 5.4, 7.32, { kind: 'peony', radius: 1.58, count: 240, palette: 'cyan', trail: 3, life: 2.2, power: 0.82, flash: 0.32, smoke: 5 });
  shell(34.6, 35.15, 8.0, 6.0, { kind: 'chrys', radius: 2.34, count: 390, palette: 'gold', trail: 5, life: 2.9, power: 1.22, shake: 0.3, flash: 0.68, smoke: 9, crackle: 70 });
  shell(34.6, 35.15, 10.6, 7.32, { kind: 'peony', radius: 1.58, count: 240, palette: 'purple', trail: 3, life: 2.2, power: 0.82, flash: 0.32, smoke: 5 });
  shell(34.6, 35.15, 13.1, 5.0, { kind: 'chrys', radius: 1.72, count: 275, palette: 'pink', trail: 5, life: 2.5, power: 0.86, flash: 0.34, smoke: 6 });

  // Wave 6 — 35.65
  shell(35.1, 35.65, 4.0, 6.5, { kind: 'ring', radius: 1.72, count: 230, palette: 'purple', trail: 2, life: 2.4, power: 0.8, flash: 0.34, smoke: 5 });
  shell(35.1, 35.65, 12.0, 6.5, { kind: 'ring', radius: 1.72, count: 230, palette: 'teal', trail: 2, life: 2.4, power: 0.8, flash: 0.34, smoke: 5 });
  shell(35.1, 35.65, 6.2, 4.6, { kind: 'willow', radius: 1.62, count: 255, palette: 'gold', trail: 6, life: 3.4, power: 0.82, flash: 0.32, smoke: 6 });
  shell(35.1, 35.65, 9.8, 4.6, { kind: 'chrys', radius: 1.62, count: 265, palette: 'ember', trail: 4, life: 2.45, power: 0.82, flash: 0.32, smoke: 6 });
  shell(35.1, 35.65, 8.0, 8.0, { kind: 'chrys', radius: 1.82, count: 290, palette: 'white', trail: 4, life: 2.5, power: 0.9, flash: 0.38, smoke: 6 });

  // Wave 7 — 36.15 (last volley before the title lands)
  shell(35.6, 36.15, 3.2, 7.0, { kind: 'chrys', radius: 1.62, count: 265, palette: 'blue', trail: 5, life: 2.5, power: 0.84, flash: 0.32, smoke: 6 });
  shell(35.6, 36.15, 6.0, 5.4, { kind: 'chrys', radius: 1.76, count: 280, palette: 'red', trail: 5, life: 2.5, power: 0.88, flash: 0.36, smoke: 6 });
  shell(35.6, 36.15, 10.0, 5.4, { kind: 'chrys', radius: 1.76, count: 280, palette: 'pink', trail: 5, life: 2.5, power: 0.88, flash: 0.36, smoke: 6 });
  shell(35.6, 36.15, 12.8, 7.0, { kind: 'chrys', radius: 1.62, count: 265, palette: 'purple', trail: 5, life: 2.5, power: 0.84, flash: 0.32, smoke: 6 });
  shell(35.6, 36.15, 8.0, 7.55, { kind: 'chrys', radius: 1.62, count: 265, palette: 'white', trail: 4, life: 2.4, power: 0.86, flash: 0.34, smoke: 6 });

  // The final title, written in gold sparks. Side and lower bursts now frame it.
  text(36.75, {
    text: 'GALIT NI MISIS', cx: 8.0, cy: 6.62, width: 11.0, points: 2500, palette: 'gold',
    life: 5.72, form: 0.95, maxDelay: 0.36, size: 0.078,
  });
  sfx(36.78, 'titleSwell', { power: 1.2 });
  rain(36.92, { x: 8, y: 8.55, width: 10.5, count: 130, palette: 'gold', life: 3.3, soft: true });

  // Framing volleys around the title.
  shell(36.75, 37.35, 2.2, 4.9, { kind: 'chrys', radius: 1.5, count: 250, palette: 'ember', trail: 4, life: 2.4, power: 0.76, flash: 0.3, smoke: 5 });
  shell(36.75, 37.35, 13.8, 4.9, { kind: 'chrys', radius: 1.5, count: 250, palette: 'blue', trail: 4, life: 2.4, power: 0.76, flash: 0.3, smoke: 5 });
  shell(36.75, 37.35, 8.0, 4.18, { kind: 'ring', radius: 1.78, count: 230, palette: 'gold', trail: 2, life: 2.35, power: 0.78, flash: 0.32, smoke: 5 });
  shell(36.85, 37.45, 4.0, 4.6, { kind: 'peony', radius: 1.25, count: 200, palette: 'pink', trail: 3, life: 2.05, power: 0.62, flash: 0.24, smoke: 4 });
  shell(36.85, 37.45, 12.0, 4.6, { kind: 'peony', radius: 1.25, count: 200, palette: 'pink', trail: 3, life: 2.05, power: 0.62, flash: 0.24, smoke: 4 });

  shell(37.35, 37.95, 1.65, 6.3, { kind: 'chrys', radius: 1.25, count: 220, palette: 'gold', trail: 4, life: 2.3, power: 0.68, flash: 0.28, smoke: 4 });
  shell(37.35, 37.95, 14.35, 6.3, { kind: 'chrys', radius: 1.25, count: 220, palette: 'gold', trail: 4, life: 2.3, power: 0.68, flash: 0.28, smoke: 4 });
  shell(37.35, 37.95, 6.0, 3.92, { kind: 'peony', radius: 1.32, count: 205, palette: 'blue', trail: 3, life: 2.05, power: 0.64, flash: 0.24, smoke: 4 });
  shell(37.35, 37.95, 10.0, 3.92, { kind: 'peony', radius: 1.32, count: 205, palette: 'purple', trail: 3, life: 2.05, power: 0.64, flash: 0.24, smoke: 4 });
  shell(37.35, 37.95, 8.0, 8.32, { kind: 'willow', radius: 1.2, count: 210, palette: 'gold', trail: 6, life: 3.2, power: 0.68, flash: 0.26, smoke: 4 });

  rain(37.55, { x: 8, y: 8.6, width: 13.5, count: 120, palette: 'gold', life: 3.2, soft: true });
  shell(37.9, 38.5, 2.25, 4.3, { kind: 'heart', radius: 1.32, count: 225, palette: 'pink', trail: 1, life: 2.65, power: 0.64, flash: 0.26, smoke: 4, sag: 0.38 });
  shell(37.9, 38.5, 13.75, 4.3, { kind: 'heart', radius: 1.32, count: 225, palette: 'rose', trail: 1, life: 2.65, power: 0.64, flash: 0.26, smoke: 4, sag: 0.38 });
  shell(37.9, 38.5, 5.0, 4.45, { kind: 'chrys', radius: 1.22, count: 215, palette: 'gold', trail: 4, life: 2.25, power: 0.64, flash: 0.24, smoke: 4 });
  shell(37.9, 38.5, 11.0, 4.45, { kind: 'chrys', radius: 1.22, count: 215, palette: 'ember', trail: 4, life: 2.25, power: 0.64, flash: 0.24, smoke: 4 });
  shell(38.02, 38.62, 1.65, 4.95, { kind: 'chrys', radius: 1.15, count: 205, palette: 'purple', trail: 4, life: 2.2, power: 0.6, flash: 0.22, smoke: 4 });
  shell(38.02, 38.62, 14.35, 4.95, { kind: 'chrys', radius: 1.15, count: 205, palette: 'teal', trail: 4, life: 2.2, power: 0.6, flash: 0.22, smoke: 4 });

  rain(38.35, { x: 8, y: 8.6, width: 14.5, count: 150, palette: 'gold', life: 3.3, soft: true });
  shell(38.45, 39.05, 1.55, 6.65, { kind: 'chrys', radius: 1.2, count: 215, palette: 'blue', trail: 4, life: 2.25, power: 0.64, flash: 0.24, smoke: 4 });
  shell(38.45, 39.05, 14.45, 6.65, { kind: 'chrys', radius: 1.2, count: 215, palette: 'ember', trail: 4, life: 2.25, power: 0.64, flash: 0.24, smoke: 4 });
  shell(38.45, 39.05, 8.0, 4.0, { kind: 'ring', radius: 1.62, count: 225, palette: 'gold', trail: 2, life: 2.3, power: 0.7, flash: 0.28, smoke: 5 });
  shell(38.55, 39.15, 4.65, 4.02, { kind: 'chrys', radius: 1.22, count: 215, palette: 'purple', trail: 4, life: 2.25, power: 0.62, flash: 0.24, smoke: 4 });
  shell(38.55, 39.15, 11.35, 4.02, { kind: 'chrys', radius: 1.22, count: 215, palette: 'pink', trail: 4, life: 2.25, power: 0.62, flash: 0.24, smoke: 4 });

  shell(38.95, 39.55, 2.0, 4.55, { kind: 'chrys', radius: 1.45, count: 240, palette: 'gold', trail: 4, life: 2.35, power: 0.72, flash: 0.28, smoke: 5 });
  shell(38.95, 39.55, 14.0, 4.55, { kind: 'chrys', radius: 1.45, count: 240, palette: 'ember', trail: 4, life: 2.35, power: 0.72, flash: 0.28, smoke: 5 });
  shell(39.0, 39.6, 6.2, 4.22, { kind: 'peony', radius: 1.18, count: 195, palette: 'blue', trail: 3, life: 2.0, power: 0.6, flash: 0.22, smoke: 4 });
  shell(39.0, 39.6, 9.8, 4.22, { kind: 'peony', radius: 1.18, count: 195, palette: 'pink', trail: 3, life: 2.0, power: 0.6, flash: 0.22, smoke: 4 });
  shell(39.0, 39.6, 8.0, 8.36, { kind: 'willow', radius: 1.28, count: 220, palette: 'gold', trail: 6, life: 3.3, power: 0.7, flash: 0.26, smoke: 4 });

  rain(39.15, { x: 8, y: 8.65, width: 14.8, count: 190, palette: 'gold', life: 3.6 });

  // The last, biggest button: 39.95.
  shell(39.35, 39.95, 2.65, 6.0, { kind: 'chrys', radius: 2.0, count: 340, palette: 'ember', trail: 5, life: 2.9, power: 1.12, shake: 0.34, flash: 0.6, smoke: 9, crackle: 70 });
  shell(39.35, 39.95, 13.35, 6.0, { kind: 'chrys', radius: 2.0, count: 340, palette: 'purple', trail: 5, life: 2.9, power: 1.12, shake: 0.34, flash: 0.6, smoke: 9, crackle: 70 });
  shell(39.35, 39.95, 8.0, 8.16, {
    kind: 'willow', radius: 1.62, count: 300, palette: 'gold', trail: 7, life: 4.2, power: 1.25, shake: 0.22, flash: 0.62, smoke: 9,
  });
  shell(39.35, 39.95, 8.0, 3.84, {
    kind: 'ring', radius: 1.82, count: 240, palette: 'gold', trail: 2, life: 2.6, power: 0.86, flash: 0.32, smoke: 5,
  });

  // The cheeky final musical button.
  sfx(41.35, 'comicSting');

  events.sort((a, b) => a.t - b.t || (a.type === 'launch' ? -1 : 0) - (b.type === 'launch' ? -1 : 0));
  return { duration: SHOW_DURATION, endCardAt: END_CARD_AT, events, cameraKeys: CAMERA_KEYS };
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

export function sampleCamera(keys, t) {
  if (t <= keys[0].t) return { ...keys[0] };
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (t <= b.t) {
      const k = smooth((t - a.t) / (b.t - a.t));
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
    }
  }
  return { ...keys[keys.length - 1] };
}
