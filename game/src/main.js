// Game entrypoint and main fixed-timestep loop for LUMEN REEF.

import { createAudioEngine } from './audio.js';
import { CANVAS_HEIGHT, CANVAS_WIDTH, PHYSICS } from './config.js';
import { createInputController } from './input.js';
import { launchPlungerBall, stepPhysics } from './physics.js';
import { createSeededRng } from './random.js';
import { renderFrame } from './render.js';
import {
  applyPhysicsEvents,
  createBall,
  createRulesState,
  rotateLumenLanes,
  setCallout,
  updateRulesTimers,
} from './shots.js';
import { createTableGeometry } from './table.js';

export function createGameState(seed = 20261208, highScore = 0) {
  return {
    seed,
    phase: 'title',
    highScore,
    ballsRemaining: 3,
    plungerCharge: 0,
    muted: false,
    animTime: 0,
    frameCount: 0,
    nudgeCooldown: 0,
    balls: [createBall(563, 591)],
    rules: createRulesState(),
  };
}

export function resetForNewGame(state, table) {
  const high = Math.max(state.highScore, state.rules.score);
  const fresh = createGameState(state.seed, high);
  fresh.phase = 'playing';
  fresh.muted = state.muted;
  Object.assign(state, fresh);
  for (const ro of table.rollovers) {
    ro.lit = false;
    ro.flash = 0;
  }
  for (const dt of table.dropTargets) {
    dt.down = false;
    dt.flash = 0;
  }
}

export function stepGame(state, table, input, rng, audio, dt) {
  state.animTime += dt;
  state.frameCount += 1;
  state.nudgeCooldown = Math.max(0, state.nudgeCooldown - dt);

  if (state.phase === 'title') {
    // Attract-mode light sweep across L-U-M-E-N lanes and pop bumpers
    const idx = Math.floor(state.animTime * 3.5) % table.rollovers.length;
    table.rollovers.forEach((ro, i) => {
      ro.lit = i === idx;
    });
    const bIdx = Math.floor(state.animTime * 2.2) % table.bumpers.length;
    table.bumpers.forEach((b, i) => {
      b.hitTimer = i === bIdx ? 0.14 : 0;
    });
    return;
  }

  if (state.phase !== 'playing') {
    return;
  }

  const events = stepPhysics(state, table, input, rng, dt);
  applyPhysicsEvents(state, events, table, rng, audio);
  updateRulesTimers(state, table, dt);
}

export function initGame() {
  const canvas = document.getElementById('pinball-canvas');
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  const rng = createSeededRng(20261208);
  const audio = createAudioEngine();
  const table = createTableGeometry();
  const state = createGameState(20261208, 0);

  const startOrRestart = () => {
    audio.unlock();
    resetForNewGame(state, table);
  };

  const input = createInputController(canvas, {
    onLeftFlip() {
      audio.unlock();
      if (state.phase === 'playing') {
        audio.playFlipper();
        rotateLumenLanes(table, -1);
      }
    },
    onRightFlip() {
      audio.unlock();
      if (state.phase === 'playing') {
        audio.playFlipper();
        rotateLumenLanes(table, 1);
      }
    },
    onPlungerRelease() {
      if (state.phase === 'playing') {
        launchPlungerBall(state, rng, audio);
      }
    },
    onPrimaryAction() {
      if (state.phase === 'title' || state.phase === 'gameover') {
        startOrRestart();
        return true;
      }
      return false;
    },
    onTogglePause() {
      if (state.phase === 'playing') {
        state.phase = 'paused';
      } else if (state.phase === 'paused') {
        state.phase = 'playing';
      }
    },
    onRestart() {
      startOrRestart();
    },
    onToggleMute() {
      state.muted = audio.toggleMute();
    },
    onNudge() {
      if (state.phase !== 'playing' || state.nudgeCooldown > 0) return;
      state.nudgeCooldown = 1.2;
      state.rules.shakeTimer = 0.14;
      state.rules.shakeMag = 3.5;
      audio.playNudge();
      for (const b of state.balls) {
        if (!b.inPlunger && !b.ramp) {
          b.vy -= 110;
          b.vx += rng.nextSigned() * 90;
        }
      }
      setCallout(state.rules, 'REEF NUDGE!', state.rules.calloutColor, 1.0);
    },
    onCanvasClick(x, y) {
      // Mute button region in left panel: x 36..306, y 622..656
      if (x >= 36 && x <= 306 && y >= 622 && y <= 656) {
        state.muted = audio.toggleMute();
        return true;
      }
      if (state.phase === 'title' || state.phase === 'gameover') {
        startOrRestart();
        return true;
      }
      return false;
    },
  });

  // Expose read-only telemetry snapshot for automated playtest verification
  Object.defineProperty(window, '__LUMEN_REEF_STATE__', {
    get() {
      return {
        phase: state.phase,
        score: state.rules.score,
        highScore: state.highScore,
        ballsRemaining: state.ballsRemaining,
        activeBalls: state.balls.length,
        multiplier: state.rules.multiplier,
        combo: state.rules.combo,
        missionsCompleted: state.rules.missionsCompletedCount,
        multiballActive: state.rules.multiballActive,
        ballSaveTimer: state.rules.ballSaveTimer,
        rampsHit: state.rules.rampsHitCount,
        bumperHits: state.rules.bumperHitsCount,
        frameCount: state.frameCount,
        balls: state.balls.map((b) => ({
          x: Math.round(b.x),
          y: Math.round(b.y),
          vx: Math.round(b.vx),
          vy: Math.round(b.vy),
          inPlunger: b.inPlunger,
        })),
      };
    },
  });

  let accumulator = 0;
  let lastTimestamp = null;

  function tick(timestamp) {
    if (lastTimestamp === null) lastTimestamp = timestamp;
    const elapsed = Math.min(0.05, Math.max(0, (timestamp - lastTimestamp) / 1000));
    lastTimestamp = timestamp;

    accumulator += elapsed;
    while (accumulator >= PHYSICS.FIXED_DT) {
      stepGame(state, table, input, rng, audio, PHYSICS.FIXED_DT);
      accumulator -= PHYSICS.FIXED_DT;
    }

    renderFrame(ctx, state, table);
    window.requestAnimationFrame(tick);
  }

  renderFrame(ctx, state, table);
  window.requestAnimationFrame(tick);
  return { state, table };
}

if (typeof document !== 'undefined') {
  initGame();
}
