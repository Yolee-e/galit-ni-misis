// Particle simulation: every spark, trail, smoke puff and title letter is generated in code.

import { mulberry32 } from './timeline.js';

const TAU = Math.PI * 2;

const PALETTES = {
  gold: [[40, 100, 62], [44, 100, 70], [33, 100, 56], [48, 100, 82]],
  amber: [[36, 100, 62], [28, 100, 58], [43, 100, 68], [20, 100, 58]],
  ember: [[8, 100, 60], [18, 100, 60], [34, 100, 63], [0, 96, 56], [26, 100, 68]],
  red: [[0, 96, 58], [7, 100, 60], [20, 100, 60], [352, 95, 58]],
  orange: [[22, 100, 60], [32, 100, 63], [14, 100, 57], [40, 100, 68]],
  pink: [[335, 100, 70], [343, 96, 76], [321, 100, 67], [350, 100, 62]],
  rose: [[345, 96, 68], [332, 100, 76], [355, 100, 72], [318, 92, 66]],
  purple: [[270, 96, 67], [285, 96, 73], [255, 100, 65], [300, 92, 71]],
  blue: [[215, 100, 66], [200, 100, 69], [230, 100, 73], [190, 100, 70]],
  cyan: [[188, 100, 68], [198, 100, 70], [176, 96, 66], [210, 100, 74]],
  teal: [[170, 92, 61], [160, 86, 66], [184, 96, 66], [154, 82, 62]],
  white: [[42, 100, 88], [38, 62, 93], [210, 36, 92], [30, 100, 84]],
  smiley: [[48, 100, 61], [42, 100, 65], [37, 100, 59], [51, 100, 73], [46, 96, 86]],
};

const ROCKET_COLORS = {
  gold: [1.0, 0.78, 0.42], amber: [1.0, 0.66, 0.3], ember: [1.0, 0.5, 0.24], red: [1.0, 0.42, 0.28],
  orange: [1.0, 0.58, 0.26], pink: [1.0, 0.5, 0.72], rose: [1.0, 0.55, 0.75], purple: [0.8, 0.5, 1.0],
  blue: [0.5, 0.72, 1.0], cyan: [0.45, 0.9, 1.0], teal: [0.42, 0.95, 0.86], white: [1.0, 0.95, 0.86],
  smiley: [1.0, 0.82, 0.45],
};

const FLASH_COLORS = {
  gold: [1.0, 0.72, 0.32], amber: [1.0, 0.62, 0.28], ember: [1.0, 0.38, 0.15], red: [1.0, 0.3, 0.2],
  orange: [1.0, 0.5, 0.2], pink: [1.0, 0.44, 0.7], rose: [1.0, 0.5, 0.74], purple: [0.68, 0.4, 1.0],
  blue: [0.36, 0.62, 1.0], cyan: [0.32, 0.8, 1.0], teal: [0.26, 0.94, 0.84], white: [1.0, 0.96, 0.88],
  smiley: [1.0, 0.8, 0.36],
};

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function smooth01(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }

function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = clamp(s, 0, 100) / 100;
  l = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  return [r + m, g + m, b + m];
}

function pickColor(palette, rng, hdr = 2.0) {
  const list = PALETTES[palette] || PALETTES.gold;
  const base = list[(rng() * list.length) | 0];
  const h = base[0] + (rng() - 0.5) * 13;
  const s = clamp(base[1] + (rng() - 0.5) * 8, 55, 100);
  const l = clamp(base[2] + (rng() - 0.5) * 11, 42, 92);
  const c = hslToRgb(h, s, l);
  const boost = hdr * (0.86 + rng() * 0.3);
  return [c[0] * boost, c[1] * boost, c[2] * boost];
}

function averagePaletteRGB(palette, hdr = 1.0) {
  const list = PALETTES[palette] || PALETTES.gold;
  let r = 0, g = 0, b = 0;
  for (const [h, s, l] of list) {
    const c = hslToRgb(h, s, l);
    r += c[0]; g += c[1]; b += c[2];
  }
  const n = list.length;
  return [(r / n) * hdr, (g / n) * hdr, (b / n) * hdr];
}

// ───────────────────────────── Text mask sampling (for the sky-lettering) ─────────────────────────────
const textMaskCache = new Map();

export function getTextMask(text, maxPoints) {
  const key = `${text}|${maxPoints}`;
  if (textMaskCache.has(key)) return textMaskCache.get(key);

  const W = 1600, H = 340;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let fontSize = 250;
  ctx.font = `400 ${fontSize}px Anton, "Arial Black", Impact, sans-serif`;
  let w = ctx.measureText(text).width;
  if (w > W * 0.92) {
    fontSize *= (W * 0.92) / w;
    ctx.font = `400 ${fontSize}px Anton, "Arial Black", Impact, sans-serif`;
  }
  ctx.fillText(text, W / 2, H / 2 + fontSize * 0.04);

  const data = ctx.getImageData(0, 0, W, H).data;
  const step = 2;
  const raw = [];
  let minX = W, maxX = 0, minY = H, maxY = 0;
  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      if (data[(y * W + x) * 4 + 3] > 110) {
        raw.push(x, y);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const inkW = Math.max(1, maxX - minX);
  const inkH = Math.max(1, maxY - minY);
  const count = raw.length / 2;
  const maskRng = mulberry32(0x51a7 + text.length * 131 + maxPoints);
  const order = new Uint32Array(count);
  for (let i = 0; i < count; i++) order[i] = i;
  for (let i = count - 1; i > 0; i--) {
    const j = (maskRng() * (i + 1)) | 0;
    const t = order[i]; order[i] = order[j]; order[j] = t;
  }
  const n = Math.min(count, maxPoints);
  const pts = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const idx = order[i] * 2;
    pts[i * 2] = (raw[idx] - minX) / inkW;
    pts[i * 2 + 1] = (raw[idx + 1] - minY) / inkH;
  }
  const mask = { pts, count: n, aspect: inkH / inkW };
  textMaskCache.set(key, mask);
  return mask;
}

export class ParticleSystem {
  constructor(seed = 20261231) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.maxParticles = 16500;
    this.maxSmoke = 260;
    this.particles = [];
    this.pending = [];
    this.smoke = [];
    this.rockets = [];
    this.flashes = [];
    this.kicks = [];
    this.time = 0;
  }

  reset() {
    this.rng = mulberry32(this.seed);
    this.particles.length = 0;
    this.pending.length = 0;
    this.smoke.length = 0;
    this.rockets.length = 0;
    this.flashes.length = 0;
    this.kicks.length = 0;
    this.time = 0;
  }

  // ───────── low-level builders ─────────

  _pushNormal(o) {
    if (this.particles.length + this.pending.length >= this.maxParticles) return null;
    const trail = o.trail || 0;
    const p = {
      mode: 0,
      x: o.x, y: o.y, vx: o.vx || 0, vy: o.vy || 0,
      age: 0, life: o.life || 1.5,
      size: o.size || 0.055,
      r: o.r, g: o.g, b: o.b,
      gravity: o.gravity ?? 0.8, drag: o.drag ?? 2.0, wind: o.wind || 0,
      kind: o.kind || 0,
      twinkle: o.twinkle ?? 0.1, twRate: o.twRate ?? 14, phase: o.phase ?? this.rng() * TAU,
      alpha: o.alpha ?? 1, fadePow: o.fadePow ?? 0.55,
      trailMax: trail, trailInterval: o.trailInterval || 0.03, trailAcc: 0,
      trX: [], trY: [],
      splitAt: o.splitAt || 0, splitSpeed: o.splitSpeed || 0, splitPalette: o.splitPalette || 'gold', splitSize: o.splitSize || 0.05,
      splitCount: o.splitCount || 4, splitTrail: o.splitTrail || 3, splitLife: o.splitLife || 1.35,
      _a: 0, _seed: this.rng() * 10,
    };
    const pre = Math.min(trail, 2);
    for (let i = 0; i < pre; i++) { p.trX.push(p.x); p.trY.push(p.y); }
    this.pending.push(p);
    return p;
  }

  _pushShape(o) {
    if (this.particles.length + this.pending.length >= this.maxParticles) return null;
    const p = {
      mode: 1,
      cx: o.cx, cy: o.cy, sx: o.sx, sy: o.sy,
      radius: o.radius, rot: o.rot || 0, rotSpeed: o.rotSpeed || 0,
      age: 0, life: o.life || 2.6, scaleT: o.scaleT || 0.52, sagStart: o.sagStart ?? 0.9,
      gravity: o.gravity ?? 0.65, wind: o.wind ?? 0.06,
      size: o.size || 0.06,
      r: o.r, g: o.g, b: o.b,
      kind: o.kind || 0, twinkle: o.twinkle ?? 0.16, twRate: o.twRate ?? 16, phase: o.phase ?? this.rng() * TAU,
      alpha: o.alpha ?? 1, fadeTail: o.fadeTail ?? 0.9,
      trailMax: o.trail || 0, trailInterval: o.trailInterval || 0.035, trailAcc: 0,
      trX: [], trY: [], x: o.cx, y: o.cy,
      _a: 0, _seed: this.rng() * 10,
    };
    const pre = Math.min(p.trailMax, 2);
    for (let i = 0; i < pre; i++) { p.trX.push(p.cx); p.trY.push(p.cy); }
    this.pending.push(p);
    return p;
  }

  _pushText(o) {
    this.particles.push({
      mode: 2,
      sx: o.sx, sy: o.sy, tx: o.tx, ty: o.ty,
      delay: o.delay, formDur: o.formDur, age: 0, life: o.life,
      curveX: o.curveX, curveY: o.curveY,
      size: o.size, r: o.r, g: o.g, b: o.b,
      kind: 1, twinkle: o.twinkle ?? 0.32, twRate: o.twRate ?? 7, phase: this.rng() * TAU,
      alpha: 1, trailMax: 0, trX: [], trY: [],
      x: o.sx, y: o.sy, _a: 0, _seed: this.rng() * 10,
    });
  }

  // ───────── burst families ─────────

  _radial(spec, opts) {
    const r = this.rng;
    const count = Math.max(1, Math.round((spec.count || 300) * (opts.countMul || 1)));
    const radius = spec.radius;
    const trail = Math.round((spec.trail ?? opts.trail ?? 3) * (opts.trailMul || 1));
    const palette = spec.palette || 'gold';
    const lifeBase = spec.life || opts.life || 2.5;
    const drag = opts.drag;
    const grav = opts.gravity;

    for (let i = 0; i < count; i++) {
      const th = r() * TAU;
      const z = r() * 2 - 1;
      const planar = Math.sqrt(Math.max(0, 1 - z * z));
      const jitter = 0.56 + 0.44 * Math.sqrt(r());
      const speed = radius * opts.speedFactor * jitter;
      const [cr, cg, cb] = pickColor(palette, r, opts.hdr || 2.0);
      const sparkle = r() < (opts.sparkleChance ?? 0.16);
      const life = lifeBase * (0.76 + r() * 0.34);
      this._pushNormal({
        x: spec.x, y: spec.y,
        vx: Math.cos(th) * planar * speed,
        vy: Math.sin(th) * planar * speed + (opts.upBias || 0),
        life, size: (opts.sizeBase + r() * opts.sizeRange) * (spec.sizeMul || 1),
        r: cr, g: cg, b: cb,
        gravity: grav[0] + r() * grav[1],
        drag: drag[0] + r() * drag[1],
        kind: 0,
        twinkle: sparkle ? (0.45 + r() * 0.35) : (0.06 + r() * 0.14),
        twRate: 11 + r() * 20,
        fadePow: opts.fadePow ?? 0.52,
        trail, trailInterval: opts.trailInterval || 0.03,
      });
    }
  }

  _spawnChrys(spec) {
    this._radial(spec, {
      speedFactor: 3.02, drag: [1.95, 0.25], gravity: [0.72, 0.3], trail: 5,
      life: 2.75, sizeBase: 0.05, sizeRange: 0.028, hdr: 2.0, sparkleChance: 0.2, trailInterval: 0.028,
    });
  }

  _spawnPeony(spec) {
    this._radial(spec, {
      speedFactor: 3.05, drag: [2.15, 0.25], gravity: [0.64, 0.26], trail: 3,
      life: 2.15, sizeBase: 0.048, sizeRange: 0.026, hdr: 2.05, sparkleChance: 0.12, trailInterval: 0.03,
    });
  }

  _spawnWillow(spec) {
    this._radial(spec, {
      speedFactor: 2.5, drag: [1.28, 0.18], gravity: [1.55, 0.45], trail: 6,
      life: spec.life || 3.65, sizeBase: 0.052, sizeRange: 0.03, hdr: 1.95, sparkleChance: 0.24,
      trailInterval: 0.034, fadePow: 0.45, upBias: 0.12,
    });
  }

  _spawnCrackle(spec) {
    const r = this.rng;
    const count = Math.round(spec.crackle * (spec._child ? 0.5 : 1));
    for (let i = 0; i < count; i++) {
      const a = r() * TAU;
      const speed = spec.radius * (0.25 + r() * 0.75);
      const [cr, cg, cb] = pickColor(r() < 0.4 ? 'white' : 'gold', r, 2.15);
      this._pushNormal({
        x: spec.x + (r() - 0.5) * spec.radius * 0.3,
        y: spec.y + (r() - 0.5) * spec.radius * 0.3,
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed * 0.8 + 0.25,
        life: 1.9 + r() * 1.5, size: 0.034 + r() * 0.03,
        r: cr, g: cg, b: cb, gravity: 0.55 + r() * 0.4, drag: 1.8 + r() * 0.5,
        kind: 1, twinkle: 0.86 + r() * 0.1, twRate: 20 + r() * 20, fadePow: 0.7, trail: 0,
      });
    }
  }

  _spawnRing(spec) {
    const r = this.rng;
    const count = Math.round(spec.count || 220);
    const palette = spec.palette || 'gold';
    const radius = spec.radius;
    const rot = r() * TAU;
    const trail = spec.trail ?? 2;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + (r() - 0.5) * 0.03;
      const rr = 1 + (r() - 0.5) * 0.055 + (r() < 0.06 ? 0.12 : 0);
      const [cr, cg, cb] = pickColor(palette, r, 2.1);
      this._pushShape({
        cx: spec.x, cy: spec.y, sx: Math.cos(a) * rr, sy: Math.sin(a) * rr,
        radius, rot, rotSpeed: (r() - 0.5) * 0.16,
        life: spec.life || 2.55, scaleT: 0.56, sagStart: 0.86, gravity: 0.5 + r() * 0.22, wind: 0.06,
        size: 0.054 + r() * 0.028, r: cr, g: cg, b: cb, kind: 0,
        twinkle: r() < 0.2 ? 0.45 : 0.1, twRate: 12 + r() * 18, fadeTail: 0.95, trail,
      });
    }
  }

  _spawnHeart(spec) {
    const r = this.rng;
    const count = Math.round(spec.count || 260);
    const palette = spec.palette || 'pink';
    const radius = spec.radius;
    const rot = (r() - 0.5) * 0.16;
    const scaleT = 0.52;
    const sagStart = scaleT + (spec.sag ?? 0.4);
    const life = spec.life || 2.9;
    for (let i = 0; i < count; i++) {
      const t = r() * TAU;
      let hx = (16 * Math.pow(Math.sin(t), 3)) / 16;
      let hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16;
      let sx, sy, colorPalette = palette, sizeMul = 1;
      if (r() < 0.74) {
        const thick = 1 + (r() - 0.5) * 0.075;
        sx = hx * thick; sy = hy * thick;
      } else {
        const k = 0.25 + Math.sqrt(r()) * 0.68;
        sx = hx * k; sy = hy * k;
        sizeMul = 0.88; colorPalette = r() < 0.5 ? 'white' : palette;
      }
      const [cr, cg, cb] = pickColor(colorPalette, r, colorPalette === 'white' ? 2.25 : 2.1);
      this._pushShape({
        cx: spec.x, cy: spec.y, sx, sy, radius, rot,
        life: life * (0.9 + r() * 0.16), scaleT: scaleT * (0.92 + r() * 0.14), sagStart: sagStart + r() * 0.1,
        gravity: 0.56 + r() * 0.24, wind: 0.07,
        size: (0.056 + r() * 0.026) * sizeMul, r: cr, g: cg, b: cb, kind: 0,
        twinkle: 0.14 + r() * 0.16, twRate: 12 + r() * 14, fadeTail: 1.0, trail: spec.trail ?? 1,
        trailInterval: 0.04,
      });
    }
  }

  _spawnSmiley(spec) {
    const r = this.rng;
    const count = Math.round(spec.count || 240);
    const palette = spec.palette || 'smiley';
    const radius = spec.radius;
    const rot = spec.rot || 0;
    const scaleT = 0.5;
    const sagStart = scaleT + (spec.sag ?? 0.42);
    const life = spec.life || 2.85;
    const nOutline = Math.round(count * 0.62);
    const nEyes = Math.round(count * 0.19);
    const nSmile = Math.max(20, count - nOutline - nEyes * 2);

    const add = (sx, sy, bright, sizeMul = 1) => {
      const pal = bright > 0.5 ? 'white' : palette;
      const [cr, cg, cb] = pickColor(pal, r, 2.1);
      this._pushShape({
        cx: spec.x, cy: spec.y, sx, sy, radius, rot, rotSpeed: 0,
        life: life * (0.92 + r() * 0.14), scaleT: scaleT * (0.93 + r() * 0.12), sagStart: sagStart + r() * 0.08,
        gravity: 0.55 + r() * 0.22, wind: 0.07,
        size: (0.057 + r() * 0.024) * sizeMul, r: cr, g: cg, b: cb, kind: 0,
        twinkle: 0.12 + r() * 0.14, twRate: 12 + r() * 14, fadeTail: 1.0, trail: spec.trail ?? 1,
        trailInterval: 0.04,
      });
    };

    // Face outline — a slightly thick, glowing ring.
    for (let i = 0; i < nOutline; i++) {
      const a = (i / nOutline) * TAU + (r() - 0.5) * 0.025;
      const rr = 1 + (r() - 0.5) * 0.075;
      add(Math.cos(a) * rr, Math.sin(a) * rr, 0);
    }
    // Eyes — two bright dot clusters.
    for (const ex of [-0.3, 0.3]) {
      for (let i = 0; i < nEyes; i++) {
        const a = r() * TAU;
        const rr = Math.sqrt(r()) * 0.1;
        add(ex + Math.cos(a) * rr, 0.25 + Math.sin(a) * rr, 0.75, 1.08);
      }
    }
    // Smile — an arc across the lower half.
    for (let i = 0; i < nSmile; i++) {
      const a = (205 + (i / (nSmile - 1)) * 130) * Math.PI / 180 + (r() - 0.5) * 0.025;
      const rr = 0.56 + (r() - 0.5) * 0.07;
      add(Math.cos(a) * rr, Math.sin(a) * rr, 0, 1.05);
    }
  }

  _spawnCrossette(spec, atTime) {
    const r = this.rng;
    const count = Math.round(spec.count || 88);
    const radius = spec.radius;
    const palette = spec.palette || 'gold';
    const splitAt = 0.5 + r() * 0.06;
    for (let i = 0; i < count; i++) {
      const th = r() * TAU;
      const z = r() * 2 - 1;
      const planar = Math.sqrt(Math.max(0, 1 - z * z));
      const jitter = 0.6 + 0.4 * Math.sqrt(r());
      const speed = radius * 3.0 * jitter;
      const [cr, cg, cb] = pickColor(palette, r, 2.08);
      this._pushNormal({
        x: spec.x, y: spec.y,
        vx: Math.cos(th) * planar * speed, vy: Math.sin(th) * planar * speed,
        life: splitAt + 0.02, size: 0.062 + r() * 0.022,
        r: cr, g: cg, b: cb, gravity: 0.62, drag: 1.95 + r() * 0.15,
        kind: 0, twinkle: 0.1, twRate: 14, fadePow: 0.5, trail: 3, trailInterval: 0.028,
        splitAt, splitSpeed: 0.52, splitPalette: palette, splitSize: 0.052, splitCount: 4,
        splitTrail: 3, splitLife: 1.28 + r() * 0.25,
      });
    }
  }

  _split(p) {
    const r = this.rng;
    const base = Math.atan2(p.vy, p.vx);
    const inherited = Math.hypot(p.vx, p.vy) * 0.2;
    for (let k = 0; k < p.splitCount; k++) {
      if (this.particles.length + this.pending.length >= this.maxParticles) break;
      const a = base + Math.PI / 4 + (k * Math.PI) / 2 + (r() - 0.5) * 0.12;
      const sp = (1.35 + r() * 0.65);
      const [cr, cg, cb] = pickColor(p.splitPalette, r, 2.05);
      this._pushNormal({
        x: p.x, y: p.y,
        vx: Math.cos(a) * sp + Math.cos(base) * inherited * 0.5,
        vy: Math.sin(a) * sp + Math.sin(base) * inherited * 0.5,
        life: p.splitLife * (0.92 + r() * 0.2), size: p.splitSize * (0.9 + r() * 0.2),
        r: cr, g: cg, b: cb, gravity: 0.82 + r() * 0.26, drag: 1.85 + r() * 0.25,
        kind: 0, twinkle: 0.14, twRate: 14 + r() * 12, fadePow: 0.52,
        trail: p.splitTrail, trailInterval: 0.03,
      });
    }
  }

  spawnBurst(spec, t) {
    const r = this.rng;
    const kind = spec.kind;
    if (kind === 'chrys') this._spawnChrys(spec);
    else if (kind === 'peony') this._spawnPeony(spec);
    else if (kind === 'willow') this._spawnWillow(spec);
    else if (kind === 'ring') this._spawnRing(spec);
    else if (kind === 'heart') this._spawnHeart(spec);
    else if (kind === 'smiley') this._spawnSmiley(spec);
    else if (kind === 'crossette') this._spawnCrossette(spec, t);

    if (spec.secondary && !spec._noSecondary) {
      for (const sec of (Array.isArray(spec.secondary) ? spec.secondary : [spec.secondary])) {
        this.spawnBurst({ ...sec, x: spec.x, y: spec.y, _child: true, _noSecondary: true, power: 0, noSmoke: true, soft: true }, t);
      }
    }
    if (spec.crackle) this._spawnCrackle(spec);

    if (spec._child) return;

    const power = spec.power || 0;
    // Flash overlays.
    if (spec.flash) {
      this.flashes.push({
        x: spec.x, y: spec.y,
        radius: spec.flashRadius || 1.0,
        color: spec.flashColor || FLASH_COLORS[spec.palette] || FLASH_COLORS.gold,
        intensity: spec.flash,
        decay: 5.6,
        t,
      });
    }
    // Camera kicks.
    if (spec.shake) {
      this.kicks.push({ t, power: spec.shake, seed: r() * 50 });
    }
    // Lingering smoke.
    if (!spec.noSmoke && !spec.soft) {
      const auto = power >= 1.2 ? 11 : power >= 0.85 ? 7 : power >= 0.6 ? 4 : 0;
      const count = spec.smoke ?? auto;
      if (count > 0) this._addSmoke(spec.x, spec.y, count, spec.radius, spec.palette || 'gold', power);
    }
  }

  _addSmoke(x, y, count, radius, palette, power) {
    const r = this.rng;
    const base = averagePaletteRGB(palette, 1.0);
    const drift = (r() - 0.5) * 0.4;
    for (let i = 0; i < count; i++) {
      if (this.smoke.length >= this.maxSmoke) this.smoke.shift();
      const tintMix = 0.45 + r() * 0.2;
      const gray = 0.5 + r() * 0.12;
      this.smoke.push({
        x: x + (r() - 0.5) * radius * 0.9,
        y: y + (r() - 0.5) * radius * 0.72,
        vx: (r() - 0.5) * 0.22 + drift,
        vy: 0.05 + r() * 0.14,
        age: 0,
        life: 5.5 + r() * 4.0,
        size: 0.45 + r() * 0.65 * Math.min(1.5, power * 0.8 + 0.3),
        grow: 0.42 + r() * 0.42,
        alpha: 0.045 + r() * 0.04 + Math.min(0.035, power * 0.02),
        cr: base[0] * (1 - tintMix) + gray * tintMix,
        cg: base[1] * (1 - tintMix) + gray * tintMix,
        cb: base[2] * (1 - tintMix) + gray * tintMix + 0.05,
        rot: r() * TAU,
        spin: (r() - 0.5) * 0.16,
        lit: 1,
      });
    }
  }

  spawnMine(ev, t) {
    const r = this.rng;
    const spec = ev.spec || {};
    const count = spec.count || 70;
    const palette = spec.palette || 'gold';
    for (let i = 0; i < count; i++) {
      const a = Math.PI / 2 + (r() - 0.5) * 0.42;
      const speed = 8.0 + r() * 6.5;
      const [cr, cg, cb] = pickColor(r() < 0.22 ? 'white' : palette, r, 2.1);
      this._pushNormal({
        x: ev.x + (r() - 0.5) * 0.3, y: 0.4,
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        life: 1.0 + r() * 0.95, size: 0.044 + r() * 0.026,
        r: cr, g: cg, b: cb, gravity: 2.5 + r() * 0.8, drag: 0.82 + r() * 0.2,
        kind: r() < 0.25 ? 1 : 0, twinkle: 0.14 + r() * 0.3, twRate: 14 + r() * 20,
        fadePow: 0.6, trail: 5, trailInterval: 0.028,
      });
    }
    this.flashes.push({
      x: ev.x, y: 1.1, radius: 0.45, color: [1.0, 0.74, 0.4], intensity: 0.22, decay: 4.5, t,
    });
  }

  spawnRain(spec, t) {
    const r = this.rng;
    const count = spec.count || 140;
    const palette = spec.palette || 'gold';
    const lifeBase = spec.life || 3.2;
    for (let i = 0; i < count; i++) {
      const x = spec.x + (r() - 0.5) * spec.width;
      const y = spec.y + (r() - 0.5) * 0.55;
      const [cr, cg, cb] = pickColor(r() < 0.3 ? 'white' : palette, r, 2.25);
      this._pushNormal({
        x, y,
        vx: (x - spec.x) * 0.11 + (r() - 0.5) * 0.45,
        vy: -(0.45 + r() * 0.95),
        life: lifeBase * (0.72 + r() * 0.5), size: 0.034 + r() * 0.03,
        r: cr, g: cg, b: cb, gravity: 0.58 + r() * 0.2, drag: 0.72 + r() * 0.3, wind: 0.03,
        kind: 1, twinkle: 0.82 + r() * 0.15, twRate: 18 + r() * 22,
        fadePow: 0.75, trail: 0, alpha: spec.soft ? 0.82 : 0.95,
      });
    }
  }

  spawnTitle(ev, t) {
    const r = this.rng;
    const mask = getTextMask(ev.text, ev.points || 2400);
    const width = ev.width || 11;
    const height = width * mask.aspect;
    const cx = ev.cx, cy = ev.cy;
    const maxPoints = mask.count;
    for (let i = 0; i < maxPoints; i++) {
      const nx = mask.pts[i * 2];
      const ny = mask.pts[i * 2 + 1];
      const tx = cx + (nx - 0.5) * width;
      const ty = cy - (ny - 0.5) * height;
      // Birth near the centre flash, then fan outward into the letter shape.
      const a = r() * TAU;
      const radial = 0.2 + r() * 0.75;
      const sx = cx + (tx - cx) * (0.06 + r() * 0.16) + Math.cos(a) * radial;
      const sy = cy + (ty - cy) * (0.06 + r() * 0.16) + Math.sin(a) * radial * 0.75;
      const delay = r() * (ev.maxDelay ?? 0.34) * (0.35 + 0.65 * nx);
      const formDur = (ev.form || 0.95) * (0.82 + r() * 0.26);
      const [cr, cg, cb] = pickColor(r() < 0.22 ? 'white' : 'gold', r, 2.5 + r() * 0.55);
      this._pushText({
        sx, sy, tx, ty, delay, formDur,
        life: (ev.life || 4.4) * (0.94 + r() * 0.08),
        curveX: (r() - 0.5) * 0.42,
        curveY: (r() - 0.5) * 0.66 + 0.1,
        size: (ev.size || 0.078) * (0.78 + r() * 0.5),
        r: cr, g: cg, b: cb,
        twinkle: 0.26 + r() * 0.2, twRate: 4.5 + r() * 5.5,
        phase: r() * TAU,
      });
    }
    this.flashes.push({ x: cx, y: cy, radius: 0.8, color: [1.0, 0.68, 0.28], intensity: 0.3, decay: 3.6, t });
  }

  spawnLaunch(ev, t) {
    this.rockets.push({
      t0: t, t1: t + ev.dur, x0: ev.x, y0: ev.y, x1: ev.tx, y1: ev.ty,
      dur: ev.dur, scale: ev.scale || 1, color: ROCKET_COLORS[ev.palette] || ROCKET_COLORS.gold,
      seed: this.rng() * 10,
    });
  }

  _rocketPos(rk, time) {
    const u = clamp((time - rk.t0) / rk.dur, 0, 1);
    const ex = 1 - Math.pow(1 - u, 2.2);
    const ey = 1 - Math.pow(1 - u, 1.75);
    const dx = rk.x1 - rk.x0, dy = rk.y1 - rk.y0;
    const len = Math.hypot(dx, dy) || 1;
    const arc = Math.sin(Math.PI * u) * 0.16 * (dx >= 0 ? 1 : -1);
    return {
      x: rk.x0 + dx * ex - (dy / len) * arc * 0.35,
      y: rk.y0 + dy * ey + (dx / len) * arc * 0.35,
      vx: dx * (2.2 * Math.pow(1 - u, 1.2)) / rk.dur,
      vy: dy * (1.75 * Math.pow(1 - u, 0.75)) / rk.dur,
    };
  }

  // ───────── simulation ─────────

  update(dt, time) {
    this.time = time;
    const r = this.rng;
    dt = Math.min(dt, 0.05);

    // Expire flashes & kicks.
    if (this.flashes.length) this.flashes = this.flashes.filter(f => time - f.t < 1.8);
    if (this.kicks.length) this.kicks = this.kicks.filter(k => time - k.t < 3.0);

    // Rockets & their trail sparkles.
    if (this.rockets.length) {
      const aliveRockets = [];
      for (const rk of this.rockets) {
        if (time < rk.t0 - 0.02) { aliveRockets.push(rk); continue; }
        if (time > rk.t1) continue;
        aliveRockets.push(rk);
        const pos = this._rocketPos(rk, time);
        const emits = Math.min(5, Math.max(1, Math.round(dt * 95)));
        for (let i = 0; i < emits; i++) {
          const [cr, cg, cb] = pickColor(r() < 0.3 ? 'white' : 'amber', r, 2.1);
          this._pushNormal({
            x: pos.x + (r() - 0.5) * 0.05, y: pos.y + (r() - 0.5) * 0.05,
            vx: (r() - 0.5) * 0.55 - pos.vx * 0.05, vy: (r() - 0.5) * 0.55 - pos.vy * 0.05 - 0.15,
            life: 0.32 + r() * 0.34, size: (0.028 + r() * 0.016) * rk.scale,
            r: cr, g: cg, b: cb, gravity: 0.25, drag: 0.7,
            kind: 0, twinkle: 0.2, twRate: 20, fadePow: 0.6, trail: 0, alpha: 0.9,
          });
        }
      }
      this.rockets = aliveRockets;
    }

    // Smoke.
    if (this.smoke.length) {
      let w = 0;
      for (let i = 0; i < this.smoke.length; i++) {
        const s = this.smoke[i];
        s.age += dt;
        if (s.age >= s.life) continue;
        s.x += s.vx * dt; s.y += s.vy * dt;
        s.vx *= Math.exp(-0.35 * dt); s.vy = s.vy * Math.exp(-0.4 * dt) + 0.006 * dt;
        s.size += s.grow * dt;
        s.rot += s.spin * dt;
        this.smoke[w++] = s;
      }
      this.smoke.length = w;
    }

    // Particles. First absorb everything spawned by timeline events since the last tick.
    const arr = this.particles;
    const pending = this.pending;
    for (let i = 0; i < pending.length; i++) arr.push(pending[i]);
    pending.length = 0;
    const n = arr.length;
    let w = 0;

    for (let i = 0; i < n; i++) {
      const p = arr[i];
      p.age += dt;
      let alive = true;

      if (p.mode === 0) {
        if (p.age >= p.life) alive = false;
        else {
          const k = Math.exp(-p.drag * dt);
          p.vx = p.vx * k + p.wind * dt;
          p.vy = (p.vy + p.wind * 0.3) * k - p.gravity * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.y < -2.6 || p.x < -6 || p.x > 22) alive = false;
          if (alive && p.splitAt > 0 && p.age >= p.splitAt) {
            this._split(p);
            alive = false;
          }
          if (alive) {
            const fade = Math.pow(Math.max(0, 1 - p.age / p.life), p.fadePow);
            const fadeIn = Math.min(1, p.age / 0.04);
            const tw = 1 - p.twinkle * (0.5 + 0.5 * Math.sin(time * p.twRate + p.phase));
            p._a = p.alpha * fade * fadeIn * tw;
            if (p.trailMax > 0) {
              p.trailAcc += dt;
              while (p.trailAcc >= p.trailInterval) {
                p.trailAcc -= p.trailInterval;
                p.trX.push(p.x); p.trY.push(p.y);
                if (p.trX.length > p.trailMax) { p.trX.shift(); p.trY.shift(); }
              }
            }
          }
        }
      } else if (p.mode === 1) {
        if (p.age >= p.life) alive = false;
        else {
          const u = Math.min(1, p.age / p.scaleT);
          const e = 1 - Math.pow(1 - u, 3.2);
          const k = e * p.radius;
          const rot = p.rot + p.rotSpeed * p.age;
          const c = Math.cos(rot), s = Math.sin(rot);
          let x = p.cx + (p.sx * c - p.sy * s) * k;
          let y = p.cy + (p.sx * s + p.sy * c) * k;
          if (p.age > p.sagStart) {
            const f = p.age - p.sagStart;
            y -= 0.5 * p.gravity * f * f;
            x += 0.5 * p.wind * f * f;
          }
          p.x = x; p.y = y;
          const fadeIn = Math.min(1, p.age / 0.06);
          const fade = smooth01((p.life - p.age) / p.fadeTail);
          const tw = 1 - p.twinkle * (0.5 + 0.5 * Math.sin(time * p.twRate + p.phase));
          p._a = p.alpha * fadeIn * fade * tw;
          if (p.trailMax > 0) {
            p.trailAcc += dt;
            while (p.trailAcc >= p.trailInterval) {
              p.trailAcc -= p.trailInterval;
              p.trX.push(p.x); p.trY.push(p.y);
              if (p.trX.length > p.trailMax) { p.trX.shift(); p.trY.shift(); }
            }
          }
        }
      } else {
        // mode 2 — text formation
        if (p.age >= p.life) alive = false;
        else if (p.age > p.delay) {
          const local = p.age - p.delay;
          const u = Math.min(1, local / p.formDur);
          const e = 1 - Math.pow(1 - u, 3.0);
          const sn = Math.sin(Math.PI * u);
          let x = p.sx + (p.tx - p.sx) * e + sn * p.curveX;
          let y = p.sy + (p.ty - p.sy) * e + sn * p.curveY;
          if (u >= 1) {
            const d = local - p.formDur;
            const sh = Math.min(1, d / 0.45);
            x = p.tx + Math.sin(time * 1.4 + p.phase) * 0.011 * sh + d * 0.018;
            y = p.ty + Math.cos(time * 1.7 + p.phase * 1.31) * 0.011 * sh - 0.028 * d * d;
          }
          p.x = x; p.y = y;
          const remain = p.life - p.age;
          const fo = smooth01(clamp(remain / 1.18, 0, 1));
          const tw = 1 - p.twinkle * (0.5 + 0.5 * Math.sin(time * p.twRate + p.phase));
          p._a = Math.min(1, local / 0.14) * fo * tw;
        } else {
          p._a = 0;
        }
      }

      if (alive) arr[w++] = p;
    }
    arr.length = w;
    for (let i = 0; i < pending.length; i++) {
      if (arr.length >= this.maxParticles + 2500) break;
      arr.push(pending[i]);
    }
    pending.length = 0;
  }

  // ───────── render extraction ─────────

  forEachRenderPoint(cb) {
    const arr = this.particles;
    for (let i = 0; i < arr.length; i++) {
      const p = arr[i];
      const a = p._a;
      if (a <= 0.004) continue;
      cb(p.x, p.y, p.size, p.r, p.g, p.b, a, p.kind, p._seed);
      const n = p.trX.length;
      if (n > 0) {
        const ta = a * 0.56;
        for (let j = n - 1; j >= 0; j--) {
          const f = 1 - (n - 1 - j) / (n + 0.6);
          cb(p.trX[j], p.trY[j], p.size * (0.68 + 0.27 * f), p.r, p.g, p.b, ta * f, p.kind === 1 ? 0 : 0, p._seed + j * 0.13);
        }
      }
    }
    // Rocket heads.
    for (let i = 0; i < this.rockets.length; i++) {
      const rk = this.rockets[i];
      if (this.time < rk.t0 || this.time > rk.t1) continue;
      const pos = this._rocketPos(rk, this.time);
      cb(pos.x, pos.y, 0.13 * rk.scale, 1.0 * 2.7, 0.86 * 2.7, 0.62 * 2.7, 1, 0, rk.seed);
      cb(pos.x, pos.y, 0.3 * rk.scale, 1.0 * 0.55, 0.62 * 0.55, 0.3 * 0.55, 1, 0, rk.seed);
    }
  }

  forEachSmoke(cb) {
    for (let i = 0; i < this.smoke.length; i++) {
      const s = this.smoke[i];
      const fadeIn = smooth01(s.age / 0.5);
      const fadeOut = 1 - smooth01((s.age - s.life * 0.5) / (s.life * 0.5));
      const lit = Math.exp(-s.age * 1.15);
      const bright = 0.42 + 0.78 * lit;
      const alpha = s.alpha * fadeIn * fadeOut * (1 + 0.35 * lit);
      if (alpha < 0.002) continue;
      cb(s.x, s.y, s.size, s.cr * bright, s.cg * bright, s.cb * bright, alpha, s.rot);
    }
  }
}
