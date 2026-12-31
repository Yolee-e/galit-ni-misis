// WebGL2 fireworks renderer: procedural sky, illustrated skyline, smoke, HDR sparks, bloom and grading.

const ASPECT = 16 / 9;

const FS_VS = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const BG_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform float uTime;
uniform vec2 uCam;
uniform float uZoom;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i), b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0)), d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 3; i++) {
    v += a * vnoise(p);
    p = rot * p * 2.03 + 17.1;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = vUv;
  vec2 camOff = (uCam - vec2(8.0, 4.5)) / uZoom;

  // Deep night gradient with a warm city glow at the horizon.
  vec3 top = vec3(0.005, 0.010, 0.030);
  vec3 mid = vec3(0.016, 0.030, 0.074);
  vec3 horizon = vec3(0.045, 0.052, 0.105);
  vec3 sky = mix(horizon, mid, smoothstep(0.02, 0.42, uv.y));
  sky = mix(sky, top, smoothstep(0.34, 1.0, uv.y));

  float cityGlow = exp(-pow((uv.y - 0.15) * 5.0, 2.0));
  sky += vec3(0.15, 0.070, 0.032) * cityGlow * 0.55;
  sky += vec3(0.015, 0.028, 0.075) * exp(-pow((uv.y - 0.22) * 2.8, 2.0)) * 0.6;

  // Faint Milky Way band.
  float bandPos = uv.y - 0.66 - 0.16 * sin(uv.x * 3.3 + 0.5);
  float band = exp(-pow(bandPos * 3.3, 2.0));
  float neb = fbm(vec2(uv.x * 3.4 + uTime * 0.007, uv.y * 5.4 - uTime * 0.004));
  sky += vec3(0.040, 0.048, 0.105) * band * smoothstep(0.34, 0.82, neb) * 0.95;

  // Slow, low clouds catching the city glow.
  vec2 cuv = vec2(uv.x * 2.5 + uTime * 0.007, uv.y * 4.4) + camOff * vec2(0.5, 0.4);
  float cl = fbm(cuv);
  float cloudMask = smoothstep(0.50, 0.80, cl) * smoothstep(0.09, 0.30, uv.y) * smoothstep(0.96, 0.52, uv.y);
  sky += vec3(0.040, 0.055, 0.095) * cloudMask * 0.35;

  // Two layers of hand-hashed stars.
  vec2 parallax = (uCam - vec2(8.0, 4.5)) * vec2(9.0, 6.0);
  vec2 sp1 = uv * vec2(128.0, 72.0) + parallax;
  vec2 c1 = floor(sp1);
  vec2 f1 = fract(sp1) - 0.5;
  float r1 = hash21(c1);
  if (r1 > 0.925) {
    vec2 off = (vec2(hash21(c1 + 3.7), hash21(c1 + 8.1)) - 0.5) * 0.62;
    float d = length(f1 - off);
    float tw = 0.72 + 0.28 * sin(uTime * (1.2 + fract(r1 * 37.0) * 2.2) + r1 * 90.0);
    float s = smoothstep(0.085, 0.0, d) * (r1 - 0.925) / 0.075;
    vec3 sc = mix(vec3(0.70, 0.80, 1.0), vec3(1.0, 0.88, 0.72), fract(r1 * 91.0));
    sky += sc * s * tw * 1.15;
  }
  vec2 sp2 = uv * vec2(230.0, 130.0) + parallax * 1.7;
  vec2 c2 = floor(sp2);
  vec2 f2 = fract(sp2) - 0.5;
  float r2 = hash21(c2 + 11.0);
  if (r2 > 0.90) {
    vec2 off = (vec2(hash21(c2 + 5.1), hash21(c2 + 2.7)) - 0.5) * 0.7;
    float d = length(f2 - off);
    float s = smoothstep(0.11, 0.0, d) * (r2 - 0.90) / 0.10;
    sky += vec3(0.65, 0.76, 1.0) * s * 0.55;
  }

  outColor = vec4(sky, 1.0);
}`;

const SKY_VS = `#version 300 es
layout(location = 0) in vec2 aPos;
uniform vec4 uRect;
out vec2 vUv;
void main() {
  vUv = aPos;
  gl_Position = vec4(mix(uRect.x, uRect.y, aPos.x), mix(uRect.z, uRect.w, aPos.y), 0.0, 1.0);
}`;

const SKY_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uTex;
void main() {
  vec4 c = texture(uTex, vUv);
  outColor = c;
}`;

const PARTICLE_VS = `#version 300 es
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec3 aColor;
layout(location = 2) in float aSize;
layout(location = 3) in float aAlpha;
layout(location = 4) in float aKind;
layout(location = 5) in float aSeed;
uniform vec2 uCam;
uniform float uZoom;
uniform float uPxPerUnit;
uniform float uPointMax;
out vec3 vColor;
out float vAlpha;
out float vKind;
out float vSeed;
void main() {
  vec2 vis = vec2(16.0, 9.0) / uZoom;
  vec2 ndc = (aPos - uCam) / (vis * 0.5);
  gl_Position = vec4(ndc, 0.0, 1.0);
  float ps = aSize * uPxPerUnit * (0.88 + 0.28 * fract(aSeed * 0.371));
  gl_PointSize = clamp(ps, 1.0, uPointMax);
  vColor = aColor;
  vAlpha = aAlpha;
  vKind = aKind;
  vSeed = aSeed;
}`;

const PARTICLE_FS = `#version 300 es
precision highp float;
in vec3 vColor;
in float vAlpha;
in float vKind;
in float vSeed;
out vec4 outColor;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r = length(p);
  if (r > 1.0) discard;
  vec3 col;
  if (vKind < 0.5) {
    float halo = exp(-r * r * 3.8) * (1.0 - r * r);
    float core = pow(max(0.0, 1.0 - r), 3.0);
    col = vColor * (halo * 0.62 + core * 1.25);
    col += vec3(1.0, 0.93, 0.82) * pow(core, 3.0) * 1.05;
  } else {
    vec2 q = abs(p);
    float sx = exp(-q.x * 17.0 - q.y * 2.3);
    float sy = exp(-q.y * 17.0 - q.x * 2.3);
    float diag = exp(-abs(q.x + q.y) * 7.5) * exp(-abs(q.x - q.y) * 3.2) * 0.35;
    float core = exp(-dot(p, p) * 20.0);
    col = vColor * (sx + sy + diag) * 0.98;
    col += vColor * core * 1.35 + vec3(1.0, 0.95, 0.86) * core * 0.7;
  }
  outColor = vec4(col * vAlpha, 1.0);
}`;

const SMOKE_VS = `#version 300 es
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec3 aColor;
layout(location = 2) in float aSize;
layout(location = 3) in float aAlpha;
layout(location = 4) in float aRot;
uniform vec2 uCam;
uniform float uZoom;
uniform float uPxPerUnit;
uniform float uPointMax;
out vec3 vColor;
out float vAlpha;
out float vRot;
void main() {
  vec2 vis = vec2(16.0, 9.0) / uZoom;
  gl_Position = vec4((aPos - uCam) / (vis * 0.5), 0.0, 1.0);
  gl_PointSize = clamp(aSize * uPxPerUnit, 2.0, uPointMax);
  vColor = aColor;
  vAlpha = aAlpha;
  vRot = aRot;
}`;

const SMOKE_FS = `#version 300 es
precision highp float;
in vec3 vColor;
in float vAlpha;
in float vRot;
out vec4 outColor;
uniform sampler2D uSmokeTex;
void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float c = cos(vRot), s = sin(vRot);
  uv = mat2(c, -s, s, c) * uv + 0.5;
  float a = texture(uSmokeTex, uv).a;
  outColor = vec4(vColor, a * vAlpha);
}`;

const BRIGHT_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uScene;
uniform vec2 uTexel;
uniform float uThreshold;
void main() {
  vec3 c = texture(uScene, vUv + uTexel * vec2(-0.5, -0.5)).rgb;
  c += texture(uScene, vUv + uTexel * vec2(0.5, -0.5)).rgb;
  c += texture(uScene, vUv + uTexel * vec2(-0.5, 0.5)).rgb;
  c += texture(uScene, vUv + uTexel * vec2(0.5, 0.5)).rgb;
  c *= 0.25;
  float br = max(c.r, max(c.g, c.b));
  float k = max(0.0, br - uThreshold) / max(br, 0.0001);
  outColor = vec4(c * k, 1.0);
}`;

const BLUR_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uTex;
uniform vec2 uDir;
void main() {
  vec3 c = texture(uTex, vUv).rgb * 0.227027;
  c += (texture(uTex, vUv + uDir * 1.3846).rgb + texture(uTex, vUv - uDir * 1.3846).rgb) * 0.1945946;
  c += (texture(uTex, vUv + uDir * 3.2308).rgb + texture(uTex, vUv - uDir * 3.2308).rgb) * 0.1216216;
  c += (texture(uTex, vUv + uDir * 5.0770).rgb + texture(uTex, vUv - uDir * 5.0770).rgb) * 0.0540540;
  c += (texture(uTex, vUv + uDir * 6.9231).rgb + texture(uTex, vUv - uDir * 6.9231).rgb) * 0.0162160;
  outColor = vec4(c, 1.0);
}`;

const COMPOSITE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomStrength;
uniform float uExposure;
uniform float uTime;
uniform vec4 uFlashes[6];
uniform vec3 uFlashColors[6];
uniform int uFlashCount;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec3 scene = texture(uScene, vUv).rgb;
  vec3 bloom = texture(uBloom, vUv).rgb;
  vec3 col = scene + bloom * uBloomStrength;

  for (int i = 0; i < 6; i++) {
    if (i >= uFlashCount) break;
    vec2 d = (vUv - uFlashes[i].xy) * vec2(1.77778, 1.0);
    float rr = max(uFlashes[i].z, 0.05);
    float dist = dot(d, d) / (rr * rr);
    float glow = exp(-dist * 1.15) * 0.55 + exp(-dist * 6.0) * 0.9;
    col += uFlashColors[i] * (uFlashes[i].w * glow);
  }

  col *= uExposure;
  col = 1.0 - exp(-max(col, 0.0) * 1.1);
  col = pow(col, vec3(0.96));

  vec2 q = (vUv - 0.5) * vec2(1.12, 1.0);
  float vig = 1.0 - 0.5 * pow(clamp(length(q) * 1.22, 0.0, 1.0), 2.3);
  col *= vig;

  // Fine animated film grain.
  float g = hash21(vUv * vec2(1600.0, 900.0) + fract(uTime * 0.73) * 41.0) - 0.5;
  col += g * 0.020 * (0.35 + col);

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

function compile(gl, type, source) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, source);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`Shader compile failed: ${log}`);
  }
  return sh;
}

function createProgram(gl, vsSource, fsSource) {
  const vs = compile(gl, gl.VERTEX_SHADER, vsSource);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fsSource);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(prog);
    gl.deleteProgram(prog);
    throw new Error(`Program link failed: ${log}`);
  }
  const uniforms = {};
  const count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(prog, i);
    if (!info) continue;
    const base = info.name.replace(/\[0\]$/, '');
    uniforms[base] = { loc: gl.getUniformLocation(prog, info.name), type: info.type, size: info.size };
  }
  return { prog, u: uniforms };
}

function setU(gl, u, name, value) {
  const info = u[name];
  if (!info) return;
  const loc = info.loc;
  switch (info.type) {
    case gl.FLOAT: gl.uniform1f(loc, value); break;
    case gl.FLOAT_VEC2: gl.uniform2f(loc, value[0], value[1]); break;
    case gl.FLOAT_VEC3: gl.uniform3f(loc, value[0], value[1], value[2]); break;
    case gl.FLOAT_VEC4: gl.uniform4f(loc, value[0], value[1], value[2], value[3]); break;
    default: gl.uniform1i(loc, value);
  }
}

function setArr(gl, u, name, value) {
  const info = u[name];
  if (!info) return;
  if (info.type === gl.FLOAT_VEC4) gl.uniform4fv(info.loc, value);
  else if (info.type === gl.FLOAT_VEC3) gl.uniform3fv(info.loc, value);
  else if (info.type === gl.FLOAT) gl.uniform1fv(info.loc, value);
  else gl.uniform1iv(info.loc, value);
}

// ───────────────────────────── procedural skyline artwork ─────────────────────────────

function drawPalm(c, bx, by, height, lean, scale, color) {
  c.save();
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineCap = 'round';
  const topX = bx + lean;
  const topY = by - height;
  c.lineWidth = 15 * scale;
  c.beginPath();
  c.moveTo(bx, by);
  c.quadraticCurveTo(bx + lean * 0.25, by - height * 0.55, topX, topY);
  c.stroke();
  const fronds = 9;
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + 0.3;
    const len = (150 + (i % 3) * 35) * scale;
    const dx = Math.cos(a) * len;
    const dy = Math.sin(a) * len * 0.62 - 26 * scale;
    const cx = topX + dx * 0.55;
    const cy = topY + dy * 0.5 - 48 * scale;
    c.lineWidth = 10 * scale;
    c.beginPath();
    c.moveTo(topX, topY);
    c.quadraticCurveTo(cx, cy, topX + dx, topY + dy);
    c.stroke();
    // Leaflets.
    c.lineWidth = 5 * scale;
    for (let k = 0.25; k < 0.92; k += 0.16) {
      const px = topX + dx * k;
      const py = topY + dy * k + Math.pow(k, 2) * 34 * scale;
      const side = (k * 10 + i) % 2 < 1 ? 1 : -1;
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(px + Math.cos(a + side * 1.15) * 44 * scale, py + Math.abs(Math.sin(a + side * 1.15)) * 22 * scale + 22 * scale);
      c.stroke();
    }
  }
  c.restore();
}

function createSkylineCanvas() {
  const W = 4096, H = 512;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  let s = 9871;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const BASE = 486;

  // ── Far city layer ──
  let px = -20;
  while (px < W) {
    const w = 38 + rand() * 100;
    const h = 48 + rand() * 118;
    const top = H - 62 - h;
    x.fillStyle = '#0a1322';
    x.fillRect(px, top, w + 1, h + 70);
    if (rand() < 0.28) x.fillRect(px + w * (0.25 + rand() * 0.5), top - 22 - rand() * 34, 2.5, 60);
    if (rand() < 0.14) {
      x.fillStyle = 'rgba(255,80,60,0.7)';
      x.beginPath(); x.arc(px + w * 0.5, top - 10, 2.6, 0, Math.PI * 2); x.fill();
    }
    // Dim distant windows.
    for (let wy = top + 12; wy < H - 86; wy += 13) {
      for (let wx = px + 7; wx < px + w - 7; wx += 11) {
        if (rand() < 0.22) {
          x.fillStyle = `rgba(255,${155 + ((rand() * 55) | 0)},${72 + ((rand() * 45) | 0)},${(0.22 + rand() * 0.36).toFixed(2)})`;
          x.fillRect(wx, wy, 3.2, 4.6);
        }
      }
    }
    px += w + 2 + rand() * 12;
  }

  // ── Base block of the mid layer ──
  x.fillStyle = '#040911';
  x.fillRect(0, BASE - 28, W, H - BASE + 28);

  const drawWindow = (wx, wy, ww, wh, alpha = 0.82) => {
    const hue = 30 + rand() * 16;
    x.save();
    x.shadowColor = 'rgba(255,170,80,0.55)';
    x.shadowBlur = 12;
    x.fillStyle = `hsla(${hue}, 95%, ${60 + rand() * 14}%, ${alpha})`;
    x.fillRect(wx, wy, ww, wh);
    x.restore();
    x.fillStyle = 'rgba(30,18,10,0.55)';
    x.fillRect(wx + ww * 0.5 - 0.7, wy, 1.4, wh);
  };

  // ── Mid-layer buildings and houses ──
  px = 0;
  while (px < W) {
    const w = 64 + rand() * 96;
    const h = 56 + rand() * 112;
    const top = BASE - h;
    const tone = rand() < 0.5 ? '#040911' : '#060d18';
    x.fillStyle = tone;
    if (rand() < 0.45) {
      // House with a pitched roof.
      x.fillRect(px + 6, top + 26, w - 12, h + 40);
      x.beginPath();
      x.moveTo(px - 4, top + 30);
      x.lineTo(px + w * 0.5, top - 4);
      x.lineTo(px + w + 4, top + 30);
      x.closePath();
      x.fill();
      const cols = w > 100 ? 3 : 2;
      for (let i = 0; i < cols; i++) {
        if (rand() < 0.72) drawWindow(px + 22 + i * ((w - 44) / Math.max(1, cols - 1)), top + 58, 14, 17, 0.72 + rand() * 0.22);
      }
      if (rand() < 0.5) drawWindow(px + w * 0.5 - 6, top + 96, 12, 14, 0.6);
    } else {
      // Flat-roofed apartment / commercial block.
      x.fillRect(px, top + 14, w, h + 40);
      x.fillStyle = tone;
      x.fillRect(px + w * 0.18, top, w * 0.24, 16);
      if (rand() < 0.5) x.fillRect(px + w * 0.66, top - 16, 18, 32);
      for (let ry = top + 32; ry < BASE - 32; ry += 22) {
        for (let rx = px + 10; rx < px + w - 14; rx += 21) {
          if (rand() < 0.56) drawWindow(rx, ry, 11, 13, 0.6 + rand() * 0.3);
        }
      }
    }
    px += w + 4 + rand() * 20;
  }

  // ── Parol string + power lines (behind landmarks) ──
  const drawWire = (x0, y0, x1, y1, sag, lights) => {
    x.strokeStyle = '#0b1220';
    x.lineWidth = 2.4;
    x.beginPath();
    x.moveTo(x0, y0);
    x.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag, x1, y1);
    x.stroke();
    if (!lights) return;
    const colors = ['#ff5b4a', '#ffd35c', '#6fe394', '#63bdff', '#ff7ac6'];
    for (let i = 1; i < 15; i++) {
      const t = i / 15;
      const ix = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1;
      const iy = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * ((y0 + y1) / 2 + sag) + t * t * y1;
      const col = colors[(i + lights) % colors.length];
      x.save();
      x.shadowColor = col;
      x.shadowBlur = 20;
      x.fillStyle = col;
      x.beginPath(); x.arc(ix, iy + 9, 4.6, 0, Math.PI * 2); x.fill();
      x.restore();
      x.fillStyle = 'rgba(255,255,255,0.65)';
      x.beginPath(); x.arc(ix - 1, iy + 8, 1.4, 0, Math.PI * 2); x.fill();
    }
  };

  // Poles.
  const poles = [760, 1880, 3220];
  for (const p of poles) {
    x.fillStyle = '#070d16';
    x.fillRect(p - 4, 186, 8, BASE - 186 + 26);
    x.fillRect(p - 48, 236, 96, 6);
    x.fillRect(p - 38, 258, 76, 5);
    x.fillStyle = '#0a1220';
    x.fillRect(p - 46, 228, 8, 12); x.fillRect(p + 38, 228, 8, 12);
  }
  drawWire(0, 262, 760, 250, 40, 1);
  drawWire(760, 250, 1880, 246, 52, 2);
  drawWire(1880, 246, 3220, 252, 60, 3);
  drawWire(3220, 252, 4096, 260, 36, 4);

  // ── Church and belfry ──
  x.fillStyle = '#03070e';
  x.fillRect(468, 336, 300, BASE - 336 + 26);
  x.beginPath();
  x.moveTo(446, 342); x.lineTo(618, 268); x.lineTo(790, 342); x.closePath(); x.fill();
  // Nave windows.
  for (let i = 0; i < 4; i++) {
    const wx = 498 + i * 54;
    x.save();
    x.shadowColor = 'rgba(255,170,80,0.6)'; x.shadowBlur = 18;
    x.fillStyle = 'rgba(255,188,98,0.8)';
    x.beginPath();
    x.moveTo(wx, 400); x.lineTo(wx, 372);
    x.quadraticCurveTo(wx + 10, 356, wx + 20, 372);
    x.lineTo(wx + 20, 400); x.closePath(); x.fill();
    x.restore();
    x.fillStyle = 'rgba(20,10,6,0.5)';
    x.fillRect(wx + 9.2, 370, 1.6, 30);
    x.fillRect(wx, 384, 20, 1.6);
  }
  // Belfry.
  x.fillStyle = '#03070e';
  x.fillRect(592, 206, 86, 134);
  x.beginPath(); x.moveTo(580, 212); x.lineTo(635, 160); x.lineTo(690, 212); x.closePath(); x.fill();
  x.fillRect(632, 128, 6, 46);
  x.fillRect(616, 140, 38, 6);
  x.save();
  x.shadowColor = 'rgba(255,176,88,0.65)'; x.shadowBlur = 22;
  x.fillStyle = 'rgba(255,190,102,0.82)';
  x.beginPath();
  x.moveTo(614, 306); x.lineTo(614, 254); x.quadraticCurveTo(635, 218, 656, 254); x.lineTo(656, 306); x.closePath(); x.fill();
  x.restore();
  x.fillStyle = '#050a12';
  x.fillRect(629, 250, 12, 56);
  // Bell.
  x.beginPath(); x.moveTo(624, 292); x.quadraticCurveTo(635, 270, 646, 292); x.lineTo(650, 300); x.lineTo(620, 300); x.closePath(); x.fill();

  // ── Sari-sari store ("MISIS STORE") ──
  x.fillStyle = '#050a12';
  x.fillRect(2700, 362, 300, BASE - 362 + 26);
  // Roof.
  x.fillStyle = '#03070e';
  x.beginPath(); x.moveTo(2680, 374); x.lineTo(2706, 332); x.lineTo(2994, 332); x.lineTo(3020, 374); x.closePath(); x.fill();
  // Signboard.
  x.fillStyle = '#2e0d0d';
  x.fillRect(2720, 336, 260, 34);
  x.strokeStyle = 'rgba(255,170,90,0.45)'; x.lineWidth = 2; x.strokeRect(2720, 336, 260, 34);
  x.save();
  x.font = '800 27px "Barlow Condensed", "Arial Narrow", sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.shadowColor = 'rgba(255,120,60,0.85)'; x.shadowBlur = 13;
  x.fillStyle = '#ffc47a';
  x.fillText('MISIS STORE', 2850, 354);
  x.restore();
  // Awning stripes.
  const stripeCols = ['rgba(170,42,38,0.62)', 'rgba(216,166,64,0.55)', 'rgba(38,116,76,0.58)'];
  for (let i = 0; i < 10; i++) {
    x.fillStyle = stripeCols[i % 3];
    x.beginPath();
    x.moveTo(2702 + i * 30, 382);
    x.lineTo(2702 + (i + 1) * 30, 382);
    x.lineTo(2702 + (i + 1) * 30, 404);
    x.quadraticCurveTo(2702 + (i + 0.5) * 30, 414, 2702 + i * 30, 404);
    x.closePath(); x.fill();
  }
  // Lit storefront opening with wares.
  const g = x.createLinearGradient(0, 410, 0, 474);
  g.addColorStop(0, 'rgba(255,196,112,0.85)');
  g.addColorStop(1, 'rgba(200,110,50,0.55)');
  x.save(); x.shadowColor = 'rgba(255,170,80,0.6)'; x.shadowBlur = 26;
  x.fillStyle = g; x.fillRect(2722, 410, 168, 64);
  x.restore();
  const wares = ['#d6453d', '#f2c14e', '#4aa36b', '#5aa7e0', '#e67ab5', '#f18f3b'];
  for (let i = 0; i < 16; i++) {
    x.fillStyle = wares[i % wares.length];
    x.globalAlpha = 0.78;
    const wx = 2732 + (i % 8) * 19 + rand() * 3;
    const wy = 420 + Math.floor(i / 8) * 25 + rand() * 4;
    x.fillRect(wx, wy, 6, 14);
    if (i % 3 === 0) x.fillRect(wx - 2, wy + 14, 2.5, 12);
  }
  x.globalAlpha = 1;
  x.fillStyle = '#050a12';
  x.fillRect(2798, 410, 5, 64);
  x.fillStyle = 'rgba(10,12,18,0.85)';
  x.fillRect(2722, 466, 168, 8);
  // Door at the right.
  x.fillStyle = '#03070e';
  x.fillRect(2912, 414, 66, 92);
  drawWindow(2928, 428, 32, 26, 0.55);

  // ── Water tank ("GALIT") ──
  x.strokeStyle = '#050a12'; x.lineWidth = 9; x.lineCap = 'round';
  x.beginPath();
  x.moveTo(3520, BASE + 20); x.lineTo(3558, 356);
  x.moveTo(3692, BASE + 20); x.lineTo(3654, 356);
  x.moveTo(3572, BASE + 20); x.lineTo(3606, 356);
  x.stroke();
  x.lineWidth = 4;
  for (let i = 0; i < 4; i++) {
    const yy = 468 - i * 30;
    x.beginPath(); x.moveTo(3522 - i * 4, yy); x.lineTo(3606 - i * 2, yy); x.moveTo(3690 + i * 4, yy); x.lineTo(3606 + i * 2, yy); x.stroke();
  }
  x.fillStyle = '#050a12';
  x.beginPath();
  x.moveTo(3525, 300); x.lineTo(3687, 300); x.lineTo(3687, 362); x.quadraticCurveTo(3606, 384, 3525, 362); x.closePath(); x.fill();
  x.fillStyle = '#03070e';
  x.beginPath(); x.moveTo(3512, 300); x.lineTo(3606, 268); x.lineTo(3700, 300); x.closePath(); x.fill();
  x.save();
  x.font = '800 31px "Barlow Condensed", "Arial Narrow", sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(255,196,122,0.82)';
  x.shadowColor = 'rgba(255,130,70,0.75)'; x.shadowBlur = 10;
  x.fillText('GALIT', 3606, 332);
  x.restore();

  // ── Extra details: AC units, tanks, railings, roof clutter ──
  for (let i = 0; i < 46; i++) {
    const bx = 80 + rand() * (W - 160);
    const by = BASE - 50 - rand() * 60;
    x.fillStyle = '#03070e';
    const w = 14 + rand() * 22, h = 10 + rand() * 16;
    x.fillRect(bx, by, w, h);
    if (rand() < 0.3) x.fillRect(bx + w * 0.3, by - 16, 3, 16);
  }

  // ── Coconut palms ──
  drawPalm(x, 150, BASE + 26, 248, 46, 1.1, '#02060c');
  drawPalm(x, 1288, BASE + 22, 190, -30, 0.86, '#02060c');
  drawPalm(x, 2320, BASE + 22, 222, 34, 0.95, '#02060c');
  drawPalm(x, 3950, BASE + 26, 258, -42, 1.12, '#02060c');

  // ── Foreground roofline strip ──
  x.fillStyle = '#010307';
  x.fillRect(0, BASE + 6, W, H - BASE - 6);
  for (let i = 0; i < 14; i++) {
    const rx = rand() * W;
    const rw = 150 + rand() * 260;
    const rh = 10 + rand() * 18;
    x.beginPath();
    x.moveTo(rx, BASE + 10); x.lineTo(rx + rw * 0.5, BASE + 10 - rh); x.lineTo(rx + rw, BASE + 10); x.closePath(); x.fill();
  }

  return c;
}

function createSmokeCanvas() {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  const hash = (px, py) => {
    let h = Math.imul(px, 374761393) + Math.imul(py, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const vnoise = (px, py) => {
    const ix = Math.floor(px), iy = Math.floor(py);
    let fx = px - ix, fy = py - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy), b = hash(ix + 1, iy), cc = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
    return a + (b - a) * fx + (cc - a) * fy + (a - b - cc + d) * fx * fy;
  };
  const fbm = (px, py) => {
    let v = 0, amp = 0.55, f = 1;
    for (let o = 0; o < 4; o++) {
      v += amp * vnoise(px * f, py * f);
      f *= 2.07; amp *= 0.5;
    }
    return v;
  };
  for (let y = 0; y < S; y++) {
    for (let xx = 0; xx < S; xx++) {
      const u = ((xx + 0.5) / S) * 2 - 1;
      const v = ((y + 0.5) / S) * 2 - 1;
      const r = Math.hypot(u, v);
      let a = 0;
      if (r < 1) {
        const n = fbm(u * 1.7 + 5.2, v * 1.7 + 9.4);
        const puff = Math.pow(1 - r, 1.3);
        a = puff * (0.32 + 0.95 * n);
        a = Math.min(1, a * 1.25);
      }
      const i = (y * S + xx) * 4;
      img.data[i] = 255; img.data[i + 1] = 255; img.data[i + 2] = 255;
      img.data[i + 3] = Math.round(a * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

// ───────────────────────────── Renderer ─────────────────────────────

export class FireworkRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', {
      alpha: false, antialias: false, depth: false, stencil: false,
      powerPreference: 'high-performance', preserveDrawingBuffer: false,
    });
    if (!gl) throw new Error('WebGL2 is not available in this browser.');
    this.gl = gl;

    this.hdr = false;

    this._ptData = new Float32Array(110000 * 9);
    this._smData = new Float32Array(420 * 8);
    this._flashVec = new Float32Array(24);
    this._flashCol = new Float32Array(18);

    this._probes();
    this._initPrograms();
    this._initGeometry();
    this._initTextures();

    this.mode = 'auto';
    this.actualHeight = 0;
    this.width = 0;
    this.height = 0;
    this.scene = null;
    this.bloomA = null;
    this.bloomB = null;

    this.setQuality('auto');
  }

  _probes() {
    const gl = this.gl;
    this.hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    this.rendererName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
    this.software = /swiftshader|llvmpipe|software|basic render/i.test(this.rendererName);
    const range = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE);
    this.maxPoint = range ? range[1] : 64;
    this.maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  }

  _initPrograms() {
    const gl = this.gl;
    this.pBg = createProgram(gl, FS_VS, BG_FS);
    this.pSky = createProgram(gl, SKY_VS, SKY_FS);
    this.pPart = createProgram(gl, PARTICLE_VS, PARTICLE_FS);
    this.pSmoke = createProgram(gl, SMOKE_VS, SMOKE_FS);
    this.pBright = createProgram(gl, FS_VS, BRIGHT_FS);
    this.pBlur = createProgram(gl, FS_VS, BLUR_FS);
    this.pComp = createProgram(gl, FS_VS, COMPOSITE_FS);
  }

  _initGeometry() {
    const gl = this.gl;
    this.fsVao = gl.createVertexArray();

    // Skyline quad.
    this.skyVao = gl.createVertexArray();
    this.skyBuf = gl.createBuffer();
    gl.bindVertexArray(this.skyVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
    gl.bindVertexArray(null);

    // Particle buffer — stride 9 floats.
    this.partVao = gl.createVertexArray();
    this.partBuf = gl.createBuffer();
    gl.bindVertexArray(this.partVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.partBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this._ptData.byteLength, gl.DYNAMIC_DRAW);
    const stride = 9 * 4;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 8);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, stride, 20);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, stride, 24);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 1, gl.FLOAT, false, stride, 28);
    gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 1, gl.FLOAT, false, stride, 32);
    gl.bindVertexArray(null);

    // Smoke buffer — stride 8 floats.
    this.smokeVao = gl.createVertexArray();
    this.smokeBuf = gl.createBuffer();
    gl.bindVertexArray(this.smokeVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.smokeBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this._smData.byteLength, gl.DYNAMIC_DRAW);
    const sstride = 8 * 4;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, sstride, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, sstride, 8);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, sstride, 20);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, sstride, 24);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 1, gl.FLOAT, false, sstride, 28);
    gl.bindVertexArray(null);
  }

  _makeTextureFromCanvas(canvas, flipY) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flipY ? 1 : 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    return tex;
  }

  _initTextures() {
    const gl = this.gl;
    this.skylineTex = this._makeTextureFromCanvas(createSkylineCanvas(), true);
    this.smokeTex = this._makeTextureFromCanvas(createSmokeCanvas(), false);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }

  _deleteTarget(t) {
    if (!t) return;
    const gl = this.gl;
    if (t.fbo) gl.deleteFramebuffer(t.fbo);
    if (t.tex) gl.deleteTexture(t.tex);
  }

  _makeTarget(w, h, hdr) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    if (!ok) {
      gl.deleteFramebuffer(fbo);
      gl.deleteTexture(tex);
      return null;
    }
    return { fbo, tex, w, h };
  }

  _disposeTargets() {
    this._deleteTarget(this.scene);
    this._deleteTarget(this.bloomA);
    this._deleteTarget(this.bloomB);
    this.scene = this.bloomA = this.bloomB = null;
  }

  _allocate(height) {
    const gl = this.gl;
    this._disposeTargets();
    const w = Math.round((height * 16) / 9);
    const h = height;
    // Scene target (HDR if possible).
    let scene = this.hdr ? this._makeTarget(w, h, true) : null;
    let hdr = true;
    if (!scene) {
      hdr = false;
      scene = this._makeTarget(w, h, false);
    }
    if (!scene) return false;
    const bw = Math.max(2, Math.round(w / 4));
    const bh = Math.max(2, Math.round(h / 4));
    let bloomA = this._makeTarget(bw, bh, hdr);
    let bloomB = this._makeTarget(bw, bh, hdr);
    if (!bloomA || !bloomB) {
      // Fall back to 8-bit bloom targets.
      this._deleteTarget(bloomA); this._deleteTarget(bloomB);
      bloomA = this._makeTarget(bw, bh, false);
      bloomB = this._makeTarget(bw, bh, false);
    }
    if (!bloomA || !bloomB) {
      this._deleteTarget(scene); this._deleteTarget(bloomA); this._deleteTarget(bloomB);
      return false;
    }
    this.scene = scene; this.bloomA = bloomA; this.bloomB = bloomB;
    this.width = w; this.height = h;
    this.canvas.width = w; this.canvas.height = h;
    return true;
  }

  setQuality(mode) {
    this.mode = mode;
    const gl = this.gl;
    let height;
    if (mode === '4k') height = 2160;
    else if (mode === '1440') height = 1440;
    else if (mode === '1080') height = 1080;
    else height = this.software ? 1080 : (this.hdr ? 2160 : 1440);

    // Respect GPU limits.
    const maxByTexture = Math.floor((this.maxTexture * 9) / 16 / 16) * 16;
    height = Math.min(height, Math.max(720, maxByTexture));
    if ((mode === '4k' || mode === 'auto') && height > 1440 && !this._tryAllocate(2160)) {
      this._tryAllocate(1440);
    } else if (!this._tryAllocate(height)) {
      this._tryAllocate(Math.min(1080, height));
    }
    return this.actualHeight;
  }

  _tryAllocate(h) {
    const ok = this._allocate(h);
    if (ok) this.actualHeight = h;
    return ok;
  }

  // Downscale one step while running in auto mode when FPS drops.
  degradeAuto() {
    if (this.mode !== 'auto') return false;
    const steps = [2160, 1440, 1080, 720];
    const idx = steps.indexOf(this.actualHeight);
    if (idx < 0 || idx >= steps.length - 1) return false;
    return this._tryAllocate(steps[idx + 1]);
  }

  qualityLabel() {
    const h = this.actualHeight;
    let label;
    if (h >= 2160) label = '4K UHD';
    else if (h >= 1440) label = '2K QHD';
    else if (h >= 1080) label = 'FULL HD';
    else label = `${h}p`;
    if (this.mode === 'auto') return `AUTO · ${label}`;
    return label;
  }

  render({ ps, camera, clock, fxTime, exposure = 1 }) {
    const gl = this.gl;
    if (!this.scene) return;
    const W = this.width, H = this.height, BW = this.bloomA.w, BH = this.bloomA.h;
    const aspect = ASPECT;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);

    // ── 1. Sky ──
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.fbo);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.pBg.prog);
    setU(gl, this.pBg.u, 'uTime', fxTime);
    setU(gl, this.pBg.u, 'uCam', [camera.x, camera.y]);
    setU(gl, this.pBg.u, 'uZoom', camera.z);
    gl.bindVertexArray(this.fsVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // ── 2. Skyline (parallax) ──
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.pSky.prog);
    const zp = Math.pow(camera.z, 0.45);
    const shift = (camera.x - 8) * 0.05 * zp;
    const skyH = 0.228 * zp * 1.07;
    const topY = -1.0 + 2.0 * skyH - (camera.y - 4.5) * 0.018;
    const halfW = 1.07 * zp;
    setU(gl, this.pSky.u, 'uRect', [-halfW - shift, halfW - shift, -1.06, topY]);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.skylineTex);
    setU(gl, this.pSky.u, 'uTex', 0);
    gl.bindVertexArray(this.skyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND);

    const pxPerUnit = (H * camera.z) / 9.0;
    const visW = 16 / camera.z, visH = 9 / camera.z;

    // ── 3. Smoke ──
    if (ps) {
      let sn = 0;
      const sd = this._smData;
      const cap = 420;
      ps.forEachSmoke((x, y, size, r, g, b, alpha, rot) => {
        if (sn >= cap) return;
        const o = sn * 8;
        sd[o] = x; sd[o + 1] = y; sd[o + 2] = r; sd[o + 3] = g; sd[o + 4] = b;
        sd[o + 5] = size; sd[o + 6] = alpha; sd[o + 7] = rot;
        sn++;
      });
      if (sn > 0) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(this.pSmoke.prog);
        setU(gl, this.pSmoke.u, 'uCam', [camera.x, camera.y]);
        setU(gl, this.pSmoke.u, 'uZoom', camera.z);
        setU(gl, this.pSmoke.u, 'uPxPerUnit', pxPerUnit);
        setU(gl, this.pSmoke.u, 'uPointMax', Math.min(this.maxPoint, 1600));
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.smokeTex);
        setU(gl, this.pSmoke.u, 'uSmokeTex', 0);
        gl.bindVertexArray(this.smokeVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.smokeBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, sd.subarray(0, sn * 8));
        gl.drawArrays(gl.POINTS, 0, sn);
        gl.bindVertexArray(null);
        gl.disable(gl.BLEND);
      }

      // ── 4. Additive sparks ──
      const pd = this._ptData;
      const partCap = 110000;
      let pn = 0;
      ps.forEachRenderPoint((x, y, size, r, g, b, alpha, kind, seed) => {
        if (pn >= partCap) return;
        const o = pn * 9;
        pd[o] = x; pd[o + 1] = y; pd[o + 2] = r; pd[o + 3] = g; pd[o + 4] = b;
        pd[o + 5] = size; pd[o + 6] = alpha; pd[o + 7] = kind; pd[o + 8] = seed;
        pn++;
      });
      if (pn > 0) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.useProgram(this.pPart.prog);
        setU(gl, this.pPart.u, 'uCam', [camera.x, camera.y]);
        setU(gl, this.pPart.u, 'uZoom', camera.z);
        setU(gl, this.pPart.u, 'uPxPerUnit', pxPerUnit);
        setU(gl, this.pPart.u, 'uPointMax', Math.min(this.maxPoint, 900));
        gl.bindVertexArray(this.partVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.partBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, pd.subarray(0, pn * 9));
        gl.drawArrays(gl.POINTS, 0, pn);
        gl.bindVertexArray(null);
        gl.disable(gl.BLEND);
      }
    }

    // ── 5. Bright pass (scene → bloomA at quarter res) ──
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomA.fbo);
    gl.viewport(0, 0, BW, BH);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.pBright.prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.scene.tex);
    setU(gl, this.pBright.u, 'uScene', 0);
    setU(gl, this.pBright.u, 'uTexel', [2 / W, 2 / H]);
    setU(gl, this.pBright.u, 'uThreshold', 0.48);
    gl.bindVertexArray(this.fsVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // ── 6. Two separable blur iterations: bloomA → bloomB → bloomA ──
    gl.useProgram(this.pBlur.prog);
    setU(gl, this.pBlur.u, 'uTex', 0);
    for (let iter = 0; iter < 2; iter++) {
      const spread = iter === 0 ? 1.35 : 2.0;
      // Horizontal: bloomA → bloomB
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomB.fbo);
      gl.viewport(0, 0, BW, BH);
      gl.bindTexture(gl.TEXTURE_2D, this.bloomA.tex);
      setU(gl, this.pBlur.u, 'uDir', [spread / BW, 0]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // Vertical: bloomB → bloomA
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomA.fbo);
      gl.viewport(0, 0, BW, BH);
      gl.bindTexture(gl.TEXTURE_2D, this.bloomB.tex);
      setU(gl, this.pBlur.u, 'uDir', [0, spread / BH]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // ── 7. Composite to screen ──
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.pComp.prog);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.scene.tex);
    setU(gl, this.pComp.u, 'uScene', 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.bloomA.tex);
    setU(gl, this.pComp.u, 'uBloom', 1);

    // Active flashes (top 6 by remaining intensity).
    const fv = this._flashVec, fc = this._flashCol;
    fv.fill(0); fc.fill(0);
    let fcount = 0;
    if (ps && ps.flashes.length) {
      const active = [];
      for (const f of ps.flashes) {
        const rem = f.intensity * Math.exp(-Math.max(0, clock - f.t) * f.decay);
        if (rem < 0.012) continue;
        const u = (f.x - camera.x) / visW + 0.5;
        const v = (f.y - camera.y) / visH + 0.5;
        if (u < -0.35 || u > 1.35 || v < -0.35 || v > 1.35) continue;
        active.push({ u, v, radius: f.radius, rem, color: f.color });
      }
      active.sort((a, b) => b.rem - a.rem);
      fcount = Math.min(6, active.length);
      for (let i = 0; i < fcount; i++) {
        const f = active[i];
        fv[i * 4] = f.u; fv[i * 4 + 1] = f.v; fv[i * 4 + 2] = f.radius; fv[i * 4 + 3] = f.rem * 0.85;
        fc[i * 3] = f.color[0]; fc[i * 3 + 1] = f.color[1]; fc[i * 3 + 2] = f.color[2];
      }
    }
    setArr(gl, this.pComp.u, 'uFlashes', fv);
    setArr(gl, this.pComp.u, 'uFlashColors', fc);
    setU(gl, this.pComp.u, 'uFlashCount', fcount);
    setU(gl, this.pComp.u, 'uBloomStrength', 1.18);
    setU(gl, this.pComp.u, 'uExposure', Math.max(0, exposure));
    setU(gl, this.pComp.u, 'uTime', fxTime);

    gl.bindVertexArray(this.fsVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }
}
