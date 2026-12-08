// Game rules, missions, combos, multipliers, ball save, multiball, particles, and drain flow.

import { MISSION_DEFS, PALETTE, PHYSICS, SCORES } from './config.js';

export function createBall(x = 563, y = 591, vx = 0, vy = 0) {
  return {
    x,
    y,
    vx,
    vy,
    r: PHYSICS.BALL_RADIUS,
    z: 0,
    inPlunger: x > 542 && y > 540,
    ramp: null,
    rampCooldown: 0,
    spinnerCooldown: 0,
    stallTimer: 0,
    insideRollover: {},
    trail: [],
  };
}

export function createRulesState() {
  return {
    score: 0,
    multiplier: 1,
    combo: 0,
    comboTimer: 0,
    maxCombo: 0,
    ballSaveTimer: 10,
    multiballActive: false,
    multiballBannerTimer: 0,
    bumperStreak: 0,
    rampsHitSet: new Set(),
    rampsHitCount: 0,
    bumperHitsCount: 0,
    missions: MISSION_DEFS.map((m) => ({
      id: m.id,
      name: m.name,
      desc: m.desc,
      color: m.color,
      progress: 0,
      target: m.target,
      completed: false,
    })),
    missionsCompletedCount: 0,
    calloutText: 'PULL PLUNGER TO LAUNCH!',
    calloutColor: PALETTE.cyan,
    calloutTimer: 4.0,
    particles: [],
    popups: [],
    shakeTimer: 0,
    shakeMag: 0,
  };
}

export function spawnParticles(rules, x, y, color, count, rng) {
  for (let i = 0; i < count; i++) {
    const angle = rng.nextRange(0, Math.PI * 2);
    const speed = rng.nextRange(75, 290);
    rules.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: rng.nextRange(0.28, 0.58),
      maxLife: 0.58,
      size: rng.nextRange(2.2, 4.8),
      color,
    });
  }
}

export function addPopup(rules, x, y, text, color) {
  let adjustedY = y;
  for (const existing of rules.popups) {
    if (Math.abs(existing.x - x) < 95 && Math.abs(existing.y - adjustedY) < 22) {
      adjustedY -= 24;
    }
  }
  rules.popups.push({
    x,
    y: adjustedY,
    text,
    color,
    life: 0.95,
    maxLife: 0.95,
  });
}

export function setCallout(rules, text, color = PALETTE.gold, duration = 2.4) {
  rules.calloutText = text;
  rules.calloutColor = color;
  rules.calloutTimer = duration;
}

function awardPoints(rules, basePoints, x, y, color, labelPrefix = '') {
  const earned = Math.round(basePoints * rules.multiplier);
  rules.score += earned;
  const label = labelPrefix ? `${labelPrefix} +${earned}` : `+${earned}`;
  addPopup(rules, x, y, label, color);
  return earned;
}

function bumpCombo(rules) {
  rules.combo += 1;
  rules.comboTimer = 4.6;
  if (rules.combo > rules.maxCombo) {
    rules.maxCombo = rules.combo;
  }
  const nextMult = Math.min(5, 1 + Math.floor(rules.combo / 3));
  if (nextMult > rules.multiplier) {
    rules.multiplier = nextMult;
    setCallout(rules, `MULTIPLIER x${rules.multiplier}!`, PALETTE.gold, 2.0);
  }
  const comboMission = rules.missions.find((m) => m.id === 'combo');
  if (comboMission && !comboMission.completed) {
    comboMission.progress = Math.min(comboMission.target, Math.max(comboMission.progress, rules.combo));
  }
}

export function rotateLumenLanes(table, dir) {
  const lit = table.rollovers.map((r) => r.lit);
  const len = lit.length;
  for (let i = 0; i < len; i++) {
    const srcIdx = (i - dir + len) % len;
    table.rollovers[i].lit = lit[srcIdx];
  }
}

export function spawnMultiball(state, table, rng, audio) {
  const rules = state.rules;
  rules.multiballActive = true;
  rules.multiballBannerTimer = 3.2;
  rules.ballSaveTimer = Math.max(rules.ballSaveTimer, 14.0);
  rules.shakeTimer = 0.42;
  rules.shakeMag = 7;

  const targetCount = 3;
  while (state.balls.length < targetCount) {
    const idx = state.balls.length;
    const vx = idx === 1 ? -210 + rng.nextRange(-25, 25) : 210 + rng.nextRange(-25, 25);
    const vy = -540 + rng.nextRange(-40, 40);
    state.balls.push(createBall(279 + (idx === 1 ? -34 : 34), 430, vx, vy));
  }

  for (const b of state.balls) {
    spawnParticles(rules, b.x, b.y, PALETTE.gold, 16, rng);
  }
  awardPoints(rules, SCORES.MULTIBALL_START, 279, 250, PALETTE.gold, 'MULTIBALL');
  setCallout(rules, '3-BALL REEF MULTIBALL!', PALETTE.gold, 3.2);
  audio?.playMultiball?.();
}

function checkMissionCompletions(state, table, rng, audio) {
  const rules = state.rules;
  let newlyCompleted = 0;
  for (const m of rules.missions) {
    if (!m.completed && m.progress >= m.target) {
      m.completed = true;
      newlyCompleted += 1;
      rules.missionsCompletedCount += 1;
      rules.ballSaveTimer = Math.max(rules.ballSaveTimer, 12.0);
      rules.shakeTimer = 0.25;
      rules.shakeMag = 4;
      awardPoints(rules, SCORES.MISSION_BONUS, 279, 200, m.color, m.name);
      setCallout(rules, `MISSION CLEAR: ${m.name}!`, m.color, 2.8);
      audio?.playMission?.();
    }
  }

  if (newlyCompleted > 0 && rules.missionsCompletedCount >= 2 && !rules.multiballActive) {
    spawnMultiball(state, table, rng, audio);
  }
}

export function applyPhysicsEvents(state, events, table, rng, audio) {
  const rules = state.rules;

  for (const ev of events) {
    if (ev.type === 'bumper') {
      rules.bumperHitsCount += 1;
      rules.bumperStreak += 1;
      bumpCombo(rules);
      const earned = awardPoints(rules, SCORES.BUMPER, ev.x, ev.y - 16, ev.bumper.color);
      spawnParticles(rules, ev.x, ev.y, ev.bumper.color, 10, rng);
      audio?.playBumper?.();

      const bMission = rules.missions.find((m) => m.id === 'bumpers');
      if (bMission && !bMission.completed) {
        bMission.progress = Math.min(bMission.target, rules.bumperStreak);
      }
      if (earned >= 1000) {
        rules.shakeTimer = Math.max(rules.shakeTimer, 0.1);
        rules.shakeMag = Math.max(rules.shakeMag, 2.5);
      }
    } else if (ev.type === 'slingshot') {
      bumpCombo(rules);
      awardPoints(rules, SCORES.SLINGSHOT, ev.x, ev.y - 12, ev.sling.color);
      spawnParticles(rules, ev.x, ev.y, ev.sling.color, 8, rng);
      audio?.playSlingshot?.();
    } else if (ev.type === 'spinner') {
      bumpCombo(rules);
      awardPoints(rules, SCORES.SPINNER, ev.x, ev.y - 16, PALETTE.emerald, 'CORE');
      spawnParticles(rules, ev.x, ev.y, PALETTE.emerald, 9, rng);
      audio?.playTarget?.();
    } else if (ev.type === 'rollover') {
      const ro = ev.rollover;
      ro.lit = true;
      bumpCombo(rules);
      awardPoints(rules, SCORES.ROLLOVER, ro.x, ro.y + 18, PALETTE.cyan, ro.letter);
      spawnParticles(rules, ro.x, ro.y, PALETTE.cyan, 8, rng);
      audio?.playTarget?.();

      const litCount = table.rollovers.filter((item) => item.lit).length;
      const lumenMission = rules.missions.find((m) => m.id === 'lumen');
      if (lumenMission && !lumenMission.completed) {
        lumenMission.progress = litCount;
      }
      if (litCount === table.rollovers.length) {
        awardPoints(rules, SCORES.LUMEN_COMPLETE, 279, 130, PALETTE.gold, 'L-U-M-E-N');
        setCallout(rules, 'L-U-M-E-N COMPLETE! BONUS +5000', PALETTE.cyan, 2.5);
        for (const item of table.rollovers) item.lit = false;
      }
    } else if (ev.type === 'dropTarget') {
      const t = ev.target;
      bumpCombo(rules);
      awardPoints(rules, SCORES.DROP_TARGET, t.x + (t.bank === 'left' ? 24 : -24), t.y, t.color);
      spawnParticles(rules, t.x, t.y, t.color, 12, rng);
      audio?.playTarget?.();

      const bankTargets = table.dropTargets.filter((item) => item.bank === t.bank);
      if (bankTargets.every((item) => item.down)) {
        for (const item of bankTargets) item.down = false;
        if (t.bank === 'left') {
          rules.ballSaveTimer = Math.max(rules.ballSaveTimer, 12.0);
          awardPoints(rules, SCORES.BANK_COMPLETE, 110, 350, PALETTE.emerald, 'BALL SAVE');
          setCallout(rules, 'PEARL BANK CLEAR — BALL SAVE LIT!', PALETTE.emerald, 2.5);
        } else {
          awardPoints(rules, SCORES.REEF_JACKPOT, 440, 350, PALETTE.gold, 'JACKPOT');
          setCallout(rules, 'CORAL BANK CLEAR — REEF JACKPOT!', PALETTE.gold, 2.6);
        }
        audio?.playMission?.();
      }
    } else if (ev.type === 'rampEnter') {
      spawnParticles(rules, ev.x, ev.y, ev.ramp.color, 12, rng);
      audio?.playRamp?.();
    } else if (ev.type === 'rampComplete') {
      rules.rampsHitCount += 1;
      rules.rampsHitSet.add(ev.ramp.id);
      bumpCombo(rules);
      awardPoints(rules, SCORES.RAMP, ev.x, ev.y - 24, ev.ramp.color, ev.ramp.name);
      spawnParticles(rules, ev.x, ev.y, ev.ramp.color, 16, rng);
      setCallout(rules, `${ev.ramp.name} CLEAR!`, ev.ramp.color, 2.0);

      const rampMission = rules.missions.find((m) => m.id === 'ramps');
      if (rampMission && !rampMission.completed) {
        rampMission.progress = Math.min(rampMission.target, rules.rampsHitSet.size);
      }
    } else if (ev.type === 'drain') {
      const idx = state.balls.indexOf(ev.ball);
      if (idx !== -1) state.balls.splice(idx, 1);

      if (rules.ballSaveTimer > 0 && state.balls.length === 0) {
        // Ball saved! Relaunch automatically into play
        const savedBall = createBall(563, 591);
        state.balls.push(savedBall);
        savedBall.vy = -1140;
        savedBall.vx = rng.nextRange(-16, 16);
        savedBall.inPlunger = false;
        setCallout(rules, 'BALL SAVED BY REEF SHIELD!', PALETTE.emerald, 2.4);
        audio?.playLaunch?.();
      } else if (state.balls.length === 0) {
        // Ball lost
        rules.multiballActive = false;
        rules.multiplier = 1;
        rules.combo = 0;
        rules.comboTimer = 0;
        rules.bumperStreak = 0;
        state.ballsRemaining -= 1;
        audio?.playDrain?.();

        if (rules.score > state.highScore) {
          state.highScore = rules.score;
        }

        if (state.ballsRemaining > 0) {
          state.balls.push(createBall(563, 591));
          rules.ballSaveTimer = 10.0;
          setCallout(rules, `BALL ${4 - state.ballsRemaining} READY — LAUNCH!`, PALETTE.cyan, 2.8);
        } else {
          state.phase = 'gameover';
          setCallout(rules, 'GAME OVER — PLAY AGAIN!', PALETTE.coral, 5.0);
        }
      } else {
        // Multiball continues while at least 1 ball remains
        if (state.balls.length === 1) {
          rules.multiballActive = false;
        }
      }
    }
  }

  checkMissionCompletions(state, table, rng, audio);
}

export function updateRulesTimers(state, table, dt) {
  const rules = state.rules;

  if (rules.comboTimer > 0) {
    rules.comboTimer = Math.max(0, rules.comboTimer - dt);
    if (rules.comboTimer === 0 && rules.combo > 0) {
      rules.combo = 0;
      rules.bumperStreak = 0;
      rules.multiplier = 1;
    }
  }

  if (rules.ballSaveTimer > 0) {
    const hasActivePlayBall = state.balls.some((b) => !b.inPlunger);
    if (hasActivePlayBall) {
      rules.ballSaveTimer = Math.max(0, rules.ballSaveTimer - dt);
    }
  }

  if (rules.multiballBannerTimer > 0) {
    rules.multiballBannerTimer = Math.max(0, rules.multiballBannerTimer - dt);
  }
  if (rules.calloutTimer > 0) {
    rules.calloutTimer = Math.max(0, rules.calloutTimer - dt);
  }
  if (rules.shakeTimer > 0) {
    rules.shakeTimer = Math.max(0, rules.shakeTimer - dt);
  }

  for (const b of table.bumpers) b.hitTimer = Math.max(0, b.hitTimer - dt);
  for (const s of table.slingshots) s.flash = Math.max(0, s.flash - dt);
  for (const r of table.ramps) r.flash = Math.max(0, r.flash - dt);
  for (const ro of table.rollovers) ro.flash = Math.max(0, ro.flash - dt);
  for (const t of table.dropTargets) t.flash = Math.max(0, t.flash - dt);
  for (const sp of table.spinners) sp.hitTimer = Math.max(0, sp.hitTimer - dt);

  for (let i = rules.particles.length - 1; i >= 0; i--) {
    const p = rules.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.94;
    p.vy *= 0.94;
    p.life -= dt;
    if (p.life <= 0) rules.particles.splice(i, 1);
  }

  for (let i = rules.popups.length - 1; i >= 0; i--) {
    const pop = rules.popups[i];
    pop.y -= 34 * dt;
    pop.life -= dt;
    if (pop.life <= 0) rules.popups.splice(i, 1);
  }
}
