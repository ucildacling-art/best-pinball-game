# LUMEN REEF

[![make.fun competition](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/c/best-pinball-game-20261208-1600)
[![make.fun rank](https://make.fun/badge/best-pinball-game-20261208-1600/ucildacling-art/best-pinball-game/rank.svg)](https://make.fun/c/best-pinball-game-20261208-1600)
[![make.fun reward](https://make.fun/badge/best-pinball-game-20261208-1600/ucildacling-art/best-pinball-game/reward.svg)](https://make.fun/c/best-pinball-game-20261208-1600)

An original neon bioluminescent coral-reef pinball game built for the [make.fun Best Pinball Game bounty](https://make.fun/c/best-pinball-game-20261208-1600). Runs completely offline in a desktop browser from static files with deterministic 2D physics and procedural WebAudio sound.

## Features
- **Full Pinball Table**: 2 flippers, coiled plunger launch lane with one-way exit gate, 3 pop bumpers (`HYDRO`, `CORAL`, `SOLAR`), 2 triangular slingshots, 2 elevated neon ramps (`TIDAL RAMP` and `ABYSS RAMP`), 5 `L-U-M-E-N` rollover lanes, 6 drop targets (Pearl & Coral banks), 1 center reef core spinner, and a Ball Save shield.
- **4 Reef Missions & 3-Ball Multiball**:
  1. **Spell L-U-M-E-N**: Light all 5 top rollover lanes (flipper buttons rotate lit lanes).
  2. **Twin Neon Ramps**: Complete both the Tidal and Abyssal ramps.
  3. **Bumper Surge**: Chain 3 pop bumper hits.
  4. **Combo Master**: Reach a 5x shot combo chain.
  - Completing any 2 missions unleashes **3-Ball Multiball** with active Ball Save and up to `x5` score multiplier.
- **Deterministic Offline Architecture**: Custom fixed-timestep (`1/120s`, 4 substeps) 2D physics, seeded Mulberry32 PRNG, and procedural WebAudio synthesis with zero external assets or network requests.

## Controls
- **Left Flipper**: `Z`, `Left Shift`, `Left Arrow`, or Left Mouse Click
- **Right Flipper**: `/`, `Right Shift`, `Right Arrow`, or Right Mouse Click
- **Plunger / Start**: Hold and release `Space` or `Down Arrow` (`Enter` also starts)
- **Table Nudge**: `Up Arrow` or `X`
- **Pause / Resume**: `P` or `Esc`
- **Restart**: `R`
- **Mute / Unmute Sound**: `M` or click the Sound toggle

## Source Structure
- `main.ts` — Node 22 packager that copies `game/` and `screenshots/` to output and writes `dossier.json`
- `serve.ts` — Local static HTTP server for playtesting (`node serve.ts`)
- `game/index.html`, `game/styles.css` — Offline viewport host
- `game/src/config.js` — Table dimensions, physics tuning, palette, scoring, and mission definitions
- `game/src/random.js` — Deterministic seeded Mulberry32 PRNG
- `game/src/table.js` — Playfield geometry (walls, arch, gate, bumpers, ramps, targets, flippers)
- `game/src/physics.js` — Fixed-timestep collision solver, ramp splines, plunger, and ball-vs-ball physics
- `game/src/shots.js` — Missions, combos, multipliers, multiball, ball save, particles, and drain flow
- `game/src/input.js` — Keyboard and mouse controller
- `game/src/audio.js` — Procedural WebAudio synthesizer
- `game/src/render.js` — 1280×720 canvas renderer, HUD, mission panel, scope strip, and overlays
- `game/src/main.js` — Game state lifecycle and fixed-timestep `requestAnimationFrame` loop

## Run Locally
```bash
node serve.ts
# Open http://localhost:8080 in a desktop browser
```

Build the submission dossier locally:
```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
