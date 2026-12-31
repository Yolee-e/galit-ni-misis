# GALIT NI MISIS — The Ultimate Firework Show

A 43-second, 16:9 Filipino New Year fireworks spectacular about one very angry wife, one tiny spark, and one giant explosion. Zero dependencies, zero build step, everything runs locally in the browser (WebGL2 + Web Audio).

## Run it

Double-click `start.bat`, or from this folder:

```bash
python -m http.server 4173 --bind 127.0.0.1
```

Then open <http://localhost:4173/>.

> Open via `localhost`/`127.0.0.1` (not by double-clicking `index.html`) — ES modules and the local fonts need HTTP. Use Chrome or Edge for the best WebGL2 results.

## Controls

| Input | Action |
| --- | --- |
| `SIMULAN ANG SHOW` / `Space` | Start the show (requests fullscreen) |
| `Space` / click the picture / round pause button | Pause · resume |
| `R` or restart button | Replay from the top |
| `M` | Mute / unmute |
| `F` | Toggle fullscreen |
| Quality pill (top right) | Cycle `AUTO → 4K UHD → 2K QHD → FULL HD` |

`AUTO` tries 4K UHD (2160p) on real GPUs and steps down automatically (1440p → 1080p → 720p) if the frame rate drops; software renderers start at 1080p.

## What's inside

- `index.html` — stage, poster, overlays, captions, controls
- `styles.css` — fiesta-noir typography and timed caption animations (all sizes in `--u`, 1% of stage width)
- `src/main.js` — controller: state machine, audio-locked show clock, camera, timed overlays, input
- `src/timeline.js` — the choreography: 43.6s of shells, mines, rain, particle title reveals, SFX cues, camera keys
- `src/particles.js` — deterministic CPU particle simulation (chrysanthemums, hearts, smileys, rings, willows, crackle, converging title particles, smoke)
- `src/renderer.js` — from-scratch WebGL2 renderer: procedural sky, Canvas2D barangay skyline, additive HDR sparks, smoke, quarter-res bloom, flashes, tone mapping, grain, vignette
- `src/audio.js` — procedural orchestral score (pads, choir, brass, strings, harp/glock/pizz, timpani, cymbals, risers, snare rolls) plus all launch/boom SFX and a formant-synthesized “HOY!”
- `assets/fonts/` — bundled Anton, Barlow Condensed, Playfair Display

## Debug helpers

- `?quality=4k|1440|1080|auto` — force a render height
- `?t=15.2&quality=1080&freeze=1` — jump to a show timestamp with audio off (handy for screenshots)
- `window.__misis` — `jumpTo(t)`, `freeze()`, `unfreeze()`, `start()`, `pause()`, `resume()`, `state`, `time`, `renderer`, `audio`
