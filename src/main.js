// Galit ni Misis — app controller: timeline playback, camera, audio sync, overlay timing and controls.

import {
  buildTimeline, sampleCamera, CHAPTERS, TIMELINE_MARKS, SHOW_DURATION, END_CARD_AT, mulberry32,
} from './timeline.js';
import { ParticleSystem } from './particles.js';
import { FireworkRenderer } from './renderer.js';
import { ShowAudio } from './audio.js';

const $ = (sel) => document.querySelector(sel);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (t) => t * t * (3 - 2 * t);
const params = new URLSearchParams(location.search);

const app = $('#app');
const stage = $('#stage');
const canvas = $('#gl');
const poster = $('#poster');
const endcard = $('#endcard');
const pauseVeil = $('#pauseVeil');
const fallback = $('#fallback');
const overlayLayer = $('#overlayLayer');
const openingSpark = $('#openingSpark');

const elStart = $('#startBtn');
const elReplay = $('#replayBtn');
const elResume = $('#resumeBtn');
const elPlay = $('#playBtn');
const elRestart = $('#restartBtn');
const elMute = $('#muteBtn');
const elFullscreen = $('#fullscreenBtn');
const elQuality = $('#qualityBtn');
const elQualityLabel = $('#qualityLabel');
const elTimecode = $('#timecode');
const elChapter = $('#chapterLabel');
const elFill = $('#timelineFill');
const elHead = $('#timelineHead');
const elMarks = $('#timelineMarks');

const QUALITY_CYCLE = ['auto', '4k', '1440', '1080'];
const QUALITY_PARAM = (params.get('quality') || '').toLowerCase();
const previewMode = params.has('t');

// ───────────── boot: fonts → renderer → timeline → loop ─────────────

async function boot() {
  try {
    await Promise.all([
      document.fonts.load('400 64px "Anton"'),
      document.fonts.load('500 24px "Barlow Condensed"'),
      document.fonts.load('600 24px "Barlow Condensed"'),
      document.fonts.load('700 24px "Barlow Condensed"'),
      document.fonts.load('800 64px "Barlow Condensed"'),
      document.fonts.load('italic 600 24px "Barlow Condensed"'),
      document.fonts.load('700 32px "Playfair Display"'),
      document.fonts.load('italic 700 32px "Playfair Display"'),
    ]);
    await document.fonts.ready;
  } catch (err) {
    console.warn('Font preload issue (continuing with fallbacks):', err);
  }

  let renderer;
  try {
    renderer = new FireworkRenderer(canvas);
  } catch (err) {
    showFallback(err);
    return;
  }
  if (elQualityLabel) elQualityLabel.textContent = renderer.qualityLabel();

  const timeline = buildTimeline();
  const ps = new ParticleSystem(20261231);
  const audio = new ShowAudio();


  const duration = timeline.duration;
  const events = timeline.events;

  // Timed DOM overlays.
  const timed = Array.from(document.querySelectorAll('[data-start]'));
  for (const el of timed) {
    el._start = parseFloat(el.dataset.start);
    el._end = parseFloat(el.dataset.end);
    el._on = false;
  }

  // Timeline chapter ticks.
  if (elMarks) {
    for (const t of TIMELINE_MARKS) {
      if (t <= 0.01 || t >= duration - 0.01) continue;
      const tick = document.createElement('i');
      tick.style.left = `${(t / duration) * 100}%`;
      elMarks.appendChild(tick);
    }
  }

  // ── state ──
  let state = 'poster';
  let showTime = 0;
  let clock = 0;
  let eventIdx = 0;
  let endPost = 0;
  let fxTime = 0;
  let frozen = false;
  let last = performance.now() / 1000;
  let audioOk = true;
  let muted = false;
  let idleTimer = 0;
  let lastChapter = '';
  let lastSec = -1;
  let fpsAccum = 0;
  let fpsFrames = 0;

  // Ambient sky display (poster + after the show) uses its own RNG and launch queue.
  const ambRng = mulberry32(0x5eed77);
  const ambientQueue = [];
  let ambNext = 0.55;

  const setU = () => {
    const w = stage.clientWidth || window.innerWidth;
    stage.style.setProperty('--u', `${w / 100}px`);
  };
  setU();
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(setU);
    ro.observe(stage);
  }
  window.addEventListener('resize', setU);
  document.addEventListener('fullscreenchange', () => setTimeout(setU, 60));

  const audioActive = () => audioOk && audio.started;

  // ── event dispatch ──

  function handleEvent(ev, allowAudio) {
    const t = ev.t;
    switch (ev.type) {
      case 'launch': {
        ps.spawnLaunch(ev, t);
        if (allowAudio) audio.launch(ev.x, ev.tx, t, ev);
        break;
      }
      case 'burst': {
        const spec = ev.spec;
        ps.spawnBurst(spec, t);
        if (allowAudio && (spec.power ?? 0.7) >= 0.25) audio.boom(spec.x, spec.y, spec.power ?? 0.7, t);
        break;
      }
      case 'mine': {
        ps.spawnMine(ev, t);
        if (allowAudio) audio.mine(ev.x, t, ev.spec?.power ?? 0.42);
        break;
      }
      case 'rain': {
        ps.spawnRain(ev.spec, t);
        break;
      }
      case 'text': {
        ps.spawnTitle(ev, t);
        break;
      }
      case 'sfx': {
        if (allowAudio) audio.handleSfx(ev);
        if (ev.name === 'hoy') {
          // The sky itself flinches.
          ps.kicks.push({ t, power: 0.55, seed: 1.7 });
          ps.flashes.push({ x: 8, y: 4.62, radius: 1.2, color: [1.0, 0.22, 0.08], intensity: 0.34, decay: 2.4, t });
        }
        break;
      }
      default:
        break;
    }
  }

  function processEventsUpTo(t, allowAudio) {
    while (eventIdx < events.length && events[eventIdx].t <= t) {
      handleEvent(events[eventIdx++], allowAudio);
    }
  }

  // ── ambient display mode ──

  function spawnAmbient(atClock) {
    const r = ambRng;
    const isPoster = state === 'poster';
    const x = isPoster
      ? 10.2 + r() * 3.6
      : (r() < 0.5 ? 2.3 + r() * 3.3 : 10.3 + r() * 3.3);
    const y = 4.6 + r() * 3.0;
    const pr = r();
    const palette = pr < 0.4 ? 'gold' : pr < 0.56 ? 'amber' : pr < 0.7 ? 'pink' : pr < 0.82 ? 'ember' : pr < 0.92 ? 'white' : 'blue';
    const kind = r() < 0.55 ? 'chrys' : 'peony';
    const launchDur = 0.62;
    const x0 = 8 + (x - 8) * 0.9 + (r() - 0.5) * 0.4;
    ps.spawnLaunch({ x: x0, y: 0.26, tx: x, ty: y, dur: launchDur, scale: 0.82, palette }, atClock);
    ambientQueue.push({
      t: atClock + launchDur,
      spec: {
        kind,
        x, y,
        radius: 0.95 + r() * 0.7,
        count: kind === 'chrys' ? 160 + Math.floor(r() * 55) : 125 + Math.floor(r() * 45),
        palette,
        trail: kind === 'chrys' ? 4 : 3,
        life: kind === 'chrys' ? 2.9 : 2.3,
        power: 0.46,
        flash: 0.18,
        smoke: 2,
      },
    });
  }

  function ambientTick(dt) {
    ambNext -= dt;
    if (ambNext > 0) return;
    spawnAmbient(clock);
    ambNext = (state === 'poster' ? 1.05 : 1.7) + ambRng() * (state === 'poster' ? 0.9 : 1.25);
  }

  function processAmbientQueue() {
    while (ambientQueue.length && ambientQueue[0].t <= clock) {
      const q = ambientQueue.shift();
      ps.spawnBurst(q.spec, clock);
    }
  }

  // ── state transitions ──

  function resetShow() {
    ps.reset();
    ambientQueue.length = 0;
    eventIdx = 0;
    showTime = 0;
    clock = 0;
    endPost = 0;
    lastChapter = '';
    lastSec = -1;
    fpsAccum = 0;
    fpsFrames = 0;
    for (const el of timed) {
      el._on = false;
      el.classList.remove('is-visible');
    }
    updateUI(true);
  }

  function wakeUI() {
    if (state !== 'playing') return;
    stage.classList.remove('ui-idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (state === 'playing') stage.classList.add('ui-idle');
    }, 3400);
  }

  function startShow({ preview = false, autoFs = false } = {}) {
    const wasPoster = state === 'poster';
    if (preview) {
      audioOk = false;
    } else {
      try {
        audio.startShow();
        audioOk = true;
      } catch (err) {
        console.warn('Audio engine unavailable, continuing silently:', err);
        audioOk = false;
      }
    }
    resetShow();
    frozen = false;
    state = 'playing';
    stage.dataset.state = 'playing';
    stage.classList.remove('ui-idle', 'is-hoy', 'is-big');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (state === 'playing') stage.classList.add('ui-idle');
    }, 3400);
    last = performance.now() / 1000;
    updateTimed();
    updateUI(true);
    if (autoFs && wasPoster && !preview) {
      try {
        if (!document.fullscreenElement && app.requestFullscreen) app.requestFullscreen().catch(() => {});
      } catch (err) { /* fullscreen is optional */ }
    }
  }

  function pauseShow() {
    if (state !== 'playing') return;
    state = 'paused';
    stage.dataset.state = 'paused';
    stage.classList.remove('ui-idle');
    clearTimeout(idleTimer);
    try { audio.pause(); } catch (err) { /* noop */ }
    updateUI(true);
  }

  function resumeShow() {
    if (state !== 'paused') return;
    state = 'playing';
    stage.dataset.state = 'playing';
    try { audio.resume(); } catch (err) { /* noop */ }
    last = performance.now() / 1000;
    wakeUI();
  }

  function restartShow() {
    try { audio.resume(); } catch (err) { /* noop */ }
    ambientQueue.length = 0;
    endPost = 0;
    startShow({ preview: previewMode, autoFs: false });
  }

  function enterEnded() {
    state = 'ended';
    stage.dataset.state = 'ended';
    stage.classList.remove('ui-idle', 'is-hoy', 'is-big');
    clearTimeout(idleTimer);
    endPost = 0;
    ambNext = 1.1;
    updateTimed();
  }

  function togglePlay() {
    if (state === 'playing') pauseShow();
    else if (state === 'paused') resumeShow();
    else if (state === 'ended') restartShow();
    else startShow({ preview: previewMode, autoFs: true });
  }

  function toggleMute() {
    muted = !muted;
    if (elMute) elMute.setAttribute('aria-pressed', String(muted));
    try { audio.setMuted(muted); } catch (err) { /* noop */ }
  }

  function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        if (app.requestFullscreen) app.requestFullscreen().catch(() => {});
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch (err) { /* noop */ }
  }

  // ── per-frame presentation ──

  function cameraFor() {
    const t = clamp(showTime, 0, duration);
    const c = sampleCamera(timeline.cameraKeys, t);
    if (state === 'playing' || state === 'paused') {
      // Subtle operator drift so the frame always feels alive.
      c.x += Math.sin(fxTime * 0.27) * 0.012 + Math.sin(fxTime * 0.71 + 1.3) * 0.004;
      c.y += Math.cos(fxTime * 0.21) * 0.010;
    }
    // Shockwave shake from recent shell kicks.
    let sx = 0, sy = 0;
    for (const k of ps.kicks) {
      const age = clock - k.t;
      if (age < 0 || age > 2.2) continue;
      const amp = k.power * 0.085 * Math.exp(-age * 6.2);
      sx += Math.sin(age * 82 + k.seed * 7.1) * amp;
      sy += Math.cos(age * 71 + k.seed * 5.3) * amp * 0.8;
    }
    c.x += sx;
    c.y += sy;
    return c;
  }

  function exposureFor() {
    if (state === 'poster') return 1;
    const t = showTime;
    let e = 1;
    if (t < 1.25) e *= 0.35 + 0.65 * smooth(clamp(t / 1.25, 0, 1));
    if (t > 12.4 && t < 14.96) {
      const a = smooth(clamp((t - 12.4) / 0.25, 0, 1));
      const b = 1 - smooth(clamp((t - 14.55) / 0.34, 0, 1));
      e *= 1 - 0.24 * Math.min(a, b);
    }
    if (t > 30.0 && t < 32.62) {
      const a = smooth(clamp((t - 30.0) / 0.55, 0, 1));
      const b = 1 - smooth(clamp((t - 32.25) / 0.34, 0, 1));
      e *= 1 - 0.28 * Math.min(a, b);
    }
    if (t > 42.1) e *= 1 - 0.52 * smooth(clamp((t - 42.1) / 1.5, 0, 1));
    return e;
  }

  function renderNow() {
    renderer.render({
      ps,
      camera: cameraFor(),
      clock,
      fxTime,
      exposure: exposureFor(),
    });
  }

  function updateTimed() {
    const active = state === 'playing' || state === 'paused';
    for (const el of timed) {
      const on = active && showTime >= el._start && showTime < el._end;
      if (on !== el._on) {
        el._on = on;
        el.classList.toggle('is-visible', on);
      }
    }
  }

  const fmtTime = (sec) => {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };

  function updateUI(force = false) {
    const p = clamp(showTime / duration, 0, 1) * 100;
    if (elFill) elFill.style.width = `${p.toFixed(2)}%`;
    if (elHead) elHead.style.left = `${p.toFixed(2)}%`;
    const sec = Math.floor(clamp(showTime, 0, duration));
    if (force || sec !== lastSec) {
      lastSec = sec;
      if (elTimecode) elTimecode.innerHTML = `${fmtTime(sec)} <em>/ ${fmtTime(duration)}</em>`;
    }
    let chapter = CHAPTERS[0].label;
    for (const c of CHAPTERS) if (showTime >= c.t) chapter = c.label;
    if (force || chapter !== lastChapter) {
      lastChapter = chapter;
      if (elChapter) elChapter.textContent = chapter;
    }
    if (elPlay) elPlay.setAttribute('aria-label', state === 'paused' ? 'Ituloy ang show' : 'I-pause ang show');
  }

  function updateQualityLabel() {
    if (elQualityLabel) elQualityLabel.textContent = renderer.qualityLabel();
  }

  function monitorFps(dtRaw) {
    fpsAccum += dtRaw;
    fpsFrames++;
    if (fpsAccum < 1.3) return;
    const fps = fpsFrames / fpsAccum;
    fpsAccum = 0;
    fpsFrames = 0;
    if (fps < 34 && renderer.mode === 'auto' && renderer.actualHeight > 720) {
      if (renderer.degradeAuto()) updateQualityLabel();
    }
  }

  function simulateTo(target) {
    const t = clamp(target, 0, duration);
    resetShow();
    state = 'playing';
    stage.dataset.state = 'playing';
    frozen = false;
    const step = 1 / 45;
    while (clock < t - 1e-6) {
      const d = Math.min(step, t - clock);
      clock += d;
      showTime = clock;
      processEventsUpTo(clock, false);
      ps.update(d, clock);
      processAmbientQueue();
    }
    showTime = t;
    clock = t;
    if (showTime >= END_CARD_AT) {
      state = 'ended';
      stage.dataset.state = 'ended';
      endPost = Math.max(0, showTime - END_CARD_AT);
      ambNext = 99; // no ambient spawns for frozen previews
      if (audio.started) audio.stopAll();
    }
    updateTimed();
    updateUI(true);
    updateQualityLabel();
    last = performance.now() / 1000;
  }

  // ── main loop ──

  function frame(nowMs) {
    requestAnimationFrame(frame);
    const now = nowMs / 1000;
    let dtRaw = now - last;
    last = now;
    if (!(dtRaw > 0)) dtRaw = 0;
    if (dtRaw > 0.25) dtRaw = 0.25;
    const dt = Math.min(0.05, dtRaw);

    if (frozen) {
      renderNow();
      return;
    }

    if (state !== 'paused') fxTime += dt;

    if (state === 'poster') {
      clock += dt;
      ambientTick(dt);
      processAmbientQueue();
      ps.update(dt, clock);
      updateUI();
    } else if (state === 'playing') {
      if (audioActive() && audio.ctx && audio.ctx.state === 'running') {
        // Audio clock is the master so visuals stay locked to the score.
        const at = audio.ctx.currentTime - audio.t0;
        if (at > showTime) showTime = Math.min(duration, at);
        audio.updateMusic(showTime);
      } else {
        showTime = Math.min(duration, showTime + dt);
      }
      clock = showTime;
      processEventsUpTo(showTime, audioActive());
      ps.update(dt, clock);
      updateTimed();
      updateUI();
      if (state === 'playing' && showTime >= END_CARD_AT) enterEnded();
      monitorFps(dtRaw);
    } else if (state === 'ended') {
      const prev = showTime;
      showTime = Math.min(duration, showTime + dt);
      clock += dt;
      if (prev < duration) processEventsUpTo(showTime, audioActive());
      if (showTime >= duration) {
        if (audio.started) audio.stopAll();
        endPost += dt;
        ambientTick(dt);
        processAmbientQueue();
      }
      ps.update(dt, clock);
      updateUI();
    }
    // paused: hold the frame; audio is suspended by the browser context.

    renderNow();
  }

  // ── DOM event wiring ──

  elStart.addEventListener('click', () => startShow({ preview: previewMode, autoFs: true }));
  elReplay.addEventListener('click', () => restartShow());
  elResume.addEventListener('click', () => resumeShow());
  elPlay.addEventListener('click', () => togglePlay());
  elRestart.addEventListener('click', () => restartShow());
  elMute.addEventListener('click', () => toggleMute());
  elFullscreen.addEventListener('click', () => toggleFullscreen());
  elQuality.addEventListener('click', () => {
    const idx = QUALITY_CYCLE.indexOf(renderer.mode);
    const next = QUALITY_CYCLE[(idx + 1) % QUALITY_CYCLE.length];
    renderer.setQuality(next);
    updateQualityLabel();
    wakeUI();
  });

  // Clicking the picture toggles pause; clicking the pause backdrop resumes.
  canvas.addEventListener('click', () => {
    if (state === 'playing') pauseShow();
  });
  pauseVeil.addEventListener('click', (e) => {
    if (e.target === pauseVeil) resumeShow();
  });

  stage.addEventListener('pointermove', wakeUI, { passive: true });
  stage.addEventListener('pointerdown', wakeUI, { passive: true });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const onButton = e.target instanceof Element && !!e.target.closest('button');
    wakeUI();
    if (e.code === 'Space') {
      if (onButton) return; // let the focused button do its thing
      e.preventDefault();
      if (state === 'poster') startShow({ preview: previewMode, autoFs: true });
      else if (state === 'playing') pauseShow();
      else if (state === 'paused') resumeShow();
      else if (state === 'ended') restartShow();
      return;
    }
    if (e.code === 'KeyR') {
      if (state !== 'poster') {
        e.preventDefault();
        restartShow();
      }
      return;
    }
    if (e.code === 'KeyM') {
      e.preventDefault();
      toggleMute();
      return;
    }
    if (e.code === 'KeyF') {
      e.preventDefault();
      toggleFullscreen();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'playing') pauseShow();
  });

  // ── boot the loop ──

  window.__misis = {
    jumpTo(t) { simulateTo(t); return state; },
    freeze() { frozen = true; },
    unfreeze() { frozen = false; last = performance.now() / 1000; },
    start: (opts = {}) => startShow({ preview: !!opts.preview, autoFs: false }),
    pause: pauseShow,
    resume: resumeShow,
    restart: restartShow,
    toggleMute,
    toggleFullscreen,
    get state() { return state; },
    get time() { return showTime; },
    get clock() { return clock; },
    get frozen() { return frozen; },
    timeline, ps, renderer, audio,
  };

  requestAnimationFrame(frame);

  const initialQuality = QUALITY_CYCLE.includes(QUALITY_PARAM) ? QUALITY_PARAM : 'auto';
  if (initialQuality !== renderer.mode) {
    renderer.setQuality(initialQuality);
    updateQualityLabel();
  }

  if (params.has('t')) {
    const t = parseFloat(params.get('t'));
    if (Number.isFinite(t)) {
      simulateTo(t);
      if (params.get('freeze') === '1') frozen = true;
    }
  }
}

function showFallback(err) {
  console.error('WebGL2 renderer failed to start:', err);
  try {
    const stage = document.getElementById('stage');
    if (stage) stage.dataset.state = 'error';
    const fb = document.getElementById('fallback');
    if (fb) fb.hidden = false;
    for (const sel of ['#poster', '#endcard', '#overlayLayer', '#openingSpark', '.topbar', '.controlbar', '.vignette', '.ui-shade']) {
      const el = document.querySelector(sel);
      if (el) el.style.display = 'none';
    }
  } catch (e) { /* noop */ }
}

boot().catch((err) => {
  showFallback(err);
});
