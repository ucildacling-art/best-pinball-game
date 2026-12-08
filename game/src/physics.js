// Deterministic 2D pinball physics engine: fixed-step substeps, capsule flipper impulse,
// wall/gate/bumper/slingshot/drop-target collisions, ramp splines, plunger, and ball-vs-ball collisions.

import { PHYSICS, TABLE } from './config.js';

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function closestPointOnSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-8) return { x: ax, y: ay, t: 0 };
  const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
  return { x: ax + abx * t, y: ay + aby * t, t };
}

function samplePolyline(waypoints, progress) {
  if (waypoints.length < 2) return waypoints[0];
  let totalLen = 0;
  const segLens = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const dx = waypoints[i + 1].x - waypoints[i].x;
    const dy = waypoints[i + 1].y - waypoints[i].y;
    const len = Math.hypot(dx, dy);
    segLens.push(len);
    totalLen += len;
  }
  let targetDist = clamp(progress, 0, 1) * totalLen;
  for (let i = 0; i < segLens.length; i++) {
    if (targetDist <= segLens[i] || i === segLens.length - 1) {
      const localT = segLens[i] > 1e-6 ? targetDist / segLens[i] : 0;
      const a = waypoints[i];
      const b = waypoints[i + 1];
      return {
        x: a.x + (b.x - a.x) * localT,
        y: a.y + (b.y - a.y) * localT,
      };
    }
    targetDist -= segLens[i];
  }
  return waypoints[waypoints.length - 1];
}

function clampBallSpeed(ball) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > PHYSICS.MAX_SPEED) {
    const scale = PHYSICS.MAX_SPEED / speed;
    ball.vx *= scale;
    ball.vy *= scale;
  }
}

function resolveSegmentCollision(ball, ax, ay, bx, by, restitution, extraKick = 0) {
  const cp = closestPointOnSegment(ball.x, ball.y, ax, ay, bx, by);
  const dx = ball.x - cp.x;
  const dy = ball.y - cp.y;
  const dist = Math.hypot(dx, dy);
  if (dist >= ball.r || dist < 1e-7) return false;

  const nx = dx / dist;
  const ny = dy / dist;
  ball.x = cp.x + nx * ball.r;
  ball.y = cp.y + ny * ball.r;

  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    const bounce = -(1 + restitution) * vn;
    ball.vx += nx * bounce;
    ball.vy += ny * bounce;
  }
  if (extraKick > 0) {
    ball.vx += nx * extraKick;
    ball.vy += ny * extraKick;
  }
  return true;
}

function resolveGateCollision(ball, gate) {
  const cp = closestPointOnSegment(ball.x, ball.y, gate.ax, gate.ay, gate.bx, gate.by);
  const dx = ball.x - cp.x;
  const dy = ball.y - cp.y;
  const dist = Math.hypot(dx, dy);
  if (dist >= ball.r || dist < 1e-7) return;

  // Check if ball is on the allowed exit side moving in the allowed direction
  const dotFlow = ball.vx * gate.nx + ball.vy * gate.ny;
  if (dotFlow > 0) return;

  const nx = gate.nx;
  const ny = gate.ny;
  if ((ball.x - cp.x) * nx + (ball.y - cp.y) * ny < 0) return;

  ball.x = cp.x + nx * ball.r;
  ball.y = cp.y + ny * ball.r;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + PHYSICS.WALL_RESTITUTION) * vn * nx;
    ball.vy -= (1 + PHYSICS.WALL_RESTITUTION) * vn * ny;
  }
}

function resolveFlipperCollision(ball, flipper) {
  const tipX = flipper.px + flipper.dir * Math.cos(flipper.angle) * flipper.length;
  const tipY = flipper.py + Math.sin(flipper.angle) * flipper.length;
  const cp = closestPointOnSegment(ball.x, ball.y, flipper.px, flipper.py, tipX, tipY);

  const flipperRadius =
    PHYSICS.FLIPPER_BASE_RADIUS +
    (PHYSICS.FLIPPER_TIP_RADIUS - PHYSICS.FLIPPER_BASE_RADIUS) * cp.t;

  const dx = ball.x - cp.x;
  const dy = ball.y - cp.y;
  const dist = Math.hypot(dx, dy);
  const minDist = ball.r + flipperRadius;
  if (dist >= minDist || dist < 1e-7) return false;

  const nx = dx / dist;
  const ny = dy / dist;
  ball.x = cp.x + nx * minDist;
  ball.y = cp.y + ny * minDist;

  // Velocity of flipper surface at contact point
  const rx = cp.x - flipper.px;
  const ry = cp.y - flipper.py;
  const surfaceVx = -flipper.dir * ry * flipper.omega;
  const surfaceVy = flipper.dir * rx * flipper.omega;

  const relVx = ball.vx - surfaceVx;
  const relVy = ball.vy - surfaceVy;
  const relVn = relVx * nx + relVy * ny;

  if (relVn < 0) {
    const rest = Math.abs(flipper.omega) > 2 ? 0.68 : 0.36;
    const impulse = -(1 + rest) * relVn;
    ball.vx += nx * impulse;
    ball.vy += ny * impulse;

    if (flipper.omega < -1) {
      ball.vx += surfaceVx * PHYSICS.FLIPPER_IMPULSE_SCALE;
      ball.vy += surfaceVy * PHYSICS.FLIPPER_IMPULSE_SCALE;
    }
  }
  return true;
}

function resolveBallVsBall(a, b) {
  if (a.z > 0 || b.z > 0) return;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minDist = a.r + b.r;
  if (dist >= minDist || dist < 1e-7) return;

  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = (minDist - dist) * 0.5;
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;

  const dvx = b.vx - a.vx;
  const dvy = b.vy - a.vy;
  const vn = dvx * nx + dvy * ny;
  if (vn < 0) {
    const j = -(1 + 0.88) * vn * 0.5;
    a.vx -= j * nx;
    a.vy -= j * ny;
    b.vx += j * nx;
    b.vy += j * ny;
  }
}

export function stepPhysics(state, table, input, rng, dt) {
  const events = [];
  const subDt = dt / PHYSICS.SUBSTEPS;

  // Update plunger charge
  const hasBallInPlunger = state.balls.some((b) => b.inPlunger);
  if (hasBallInPlunger && input.plungerHeld) {
    state.plungerCharge = clamp(
      state.plungerCharge + PHYSICS.PLUNGER_CHARGE_RATE * dt,
      0.15,
      PHYSICS.PLUNGER_MAX_CHARGE
    );
  }

  for (let step = 0; step < PHYSICS.SUBSTEPS; step++) {
    // 1. Update flipper angles and angular velocities
    for (const f of table.flippers) {
      const wantUp = f.side === 'left' ? input.leftFlipper : input.rightFlipper;
      const target = wantUp ? PHYSICS.FLIPPER_UP_ANGLE : PHYSICS.FLIPPER_REST_ANGLE;
      const maxRate = wantUp ? PHYSICS.FLIPPER_UP_SPEED : PHYSICS.FLIPPER_DOWN_SPEED;
      const prevAngle = f.angle;
      const diff = target - prevAngle;
      const maxDelta = maxRate * subDt;
      if (Math.abs(diff) <= maxDelta) {
        f.angle = target;
      } else {
        f.angle = prevAngle + Math.sign(diff) * maxDelta;
      }
      f.omega = (f.angle - prevAngle) / subDt;
    }

    // 2. Integrate each ball
    for (const ball of state.balls) {
      ball.rampCooldown = Math.max(0, ball.rampCooldown - subDt);

      // Handle elevated ramp traversal
      if (ball.ramp) {
        const ramp = table.ramps.find((r) => r.id === ball.ramp.id);
        if (ramp) {
          ball.ramp.progress += PHYSICS.RAMP_TRAVERSAL_SPEED * subDt;
          const pos = samplePolyline(ramp.waypoints, ball.ramp.progress);
          ball.x = pos.x;
          ball.y = pos.y;
          ball.vx = ramp.exitVx;
          ball.vy = ramp.exitVy;
          if (ball.ramp.progress >= 1) {
            ball.ramp = null;
            ball.z = 0;
            ball.rampCooldown = 0.65;
            events.push({ type: 'rampComplete', ramp, x: ball.x, y: ball.y });
          }
        }
        continue;
      }

      // Gravity and light air drag
      ball.vy += PHYSICS.GRAVITY * subDt;
      ball.vx *= 1 - 0.03 * subDt;
      ball.vy *= 1 - 0.03 * subDt;
      clampBallSpeed(ball);

      ball.x += ball.vx * subDt;
      ball.y += ball.vy * subDt;

      // Plunger lane detection and spring support
      ball.inPlunger =
        ball.x > TABLE.plungerLaneLeft &&
        ball.x < TABLE.plungerLaneRight &&
        ball.y > 540;

      if (ball.inPlunger) {
        const restBallY = table.plunger.restY + state.plungerCharge * 22 - ball.r;
        if (ball.y > restBallY) {
          ball.y = restBallY;
          if (ball.vy > 0) ball.vy = 0;
          ball.vx *= 0.8;
        }
      }

      // Static walls
      for (const w of table.walls) {
        resolveSegmentCollision(ball, w.ax, w.ay, w.bx, w.by, PHYSICS.WALL_RESTITUTION);
      }

      // One-way plunger exit gate
      for (const g of table.gates) {
        resolveGateCollision(ball, g);
      }

      // Slingshot active kickers
      for (const s of table.slingshots) {
        const hit = resolveSegmentCollision(
          ball,
          s.kicker.ax,
          s.kicker.ay,
          s.kicker.bx,
          s.kicker.by,
          0.92,
          PHYSICS.SLING_KICK_SPEED * 0.45
        );
        if (hit) {
          const speed = Math.hypot(ball.vx, ball.vy);
          if (speed < PHYSICS.SLING_KICK_SPEED) {
            const nx = s.id === 'leftSling' ? 0.72 : -0.72;
            const ny = -0.69;
            ball.vx = nx * PHYSICS.SLING_KICK_SPEED;
            ball.vy = ny * PHYSICS.SLING_KICK_SPEED;
          }
          if (s.flash <= 0.02) {
            s.flash = 0.22;
            events.push({ type: 'slingshot', sling: s, x: ball.x, y: ball.y });
          }
        }
      }

      // Pop bumpers
      for (const b of table.bumpers) {
        const dx = ball.x - b.x;
        const dy = ball.y - b.y;
        const dist = Math.hypot(dx, dy);
        const minDist = ball.r + b.r;
        if (dist < minDist && dist > 1e-7) {
          const nx = dx / dist;
          const ny = dy / dist;
          ball.x = b.x + nx * minDist;
          ball.y = b.y + ny * minDist;
          const jitter = rng.nextRange(-0.14, 0.14);
          const cosJ = Math.cos(jitter);
          const sinJ = Math.sin(jitter);
          const kx = nx * cosJ - ny * sinJ;
          const ky = nx * sinJ + ny * cosJ;
          const kick = Math.max(PHYSICS.BUMPER_KICK_SPEED, Math.hypot(ball.vx, ball.vy) * 0.96);
          ball.vx = kx * kick;
          ball.vy = ky * kick;
          b.hitTimer = 0.24;
          events.push({ type: 'bumper', bumper: b, x: b.x + nx * b.r, y: b.y + ny * b.r });
        }
      }

      // Drop targets
      for (const t of table.dropTargets) {
        if (t.down) continue;
        const dx = ball.x - t.x;
        const dy = ball.y - t.y;
        const dist = Math.hypot(dx, dy);
        const minDist = ball.r + t.r;
        if (dist < minDist && dist > 1e-7) {
          const nx = dx / dist;
          const ny = dy / dist;
          ball.x = t.x + nx * minDist;
          ball.y = t.y + ny * minDist;
          const vn = ball.vx * nx + ball.vy * ny;
          if (vn < 0) {
            ball.vx -= 1.65 * vn * nx;
            ball.vy -= 1.65 * vn * ny;
          }
          t.down = true;
          t.flash = 0.35;
          events.push({ type: 'dropTarget', target: t, x: t.x, y: t.y });
        }
      }

      // Center reef spinner trigger
      for (const sp of table.spinners) {
        const dx = ball.x - sp.x;
        const dy = ball.y - sp.y;
        const dist = Math.hypot(dx, dy);
        if (dist < ball.r + sp.r && ball.spinnerCooldown <= 0) {
          ball.spinnerCooldown = 0.28;
          sp.hitTimer = 0.28;
          sp.spinAngle += Math.PI * 1.4;
          events.push({ type: 'spinner', spinner: sp, x: sp.x, y: sp.y });
        }
      }

      // Top L-U-M-E-N rollover sensors
      for (const ro of table.rollovers) {
        const dist = Math.hypot(ball.x - ro.x, ball.y - ro.y);
        if (dist < ro.r + 3) {
          if (!ball.insideRollover[ro.id]) {
            ball.insideRollover[ro.id] = true;
            ro.flash = 0.32;
            events.push({ type: 'rollover', rollover: ro, x: ro.x, y: ro.y });
          }
        } else {
          ball.insideRollover[ro.id] = false;
        }
      }

      // Ramp entry sensors
      if (ball.rampCooldown <= 0 && ball.vy < -65) {
        for (const r of table.ramps) {
          const dist = Math.hypot(ball.x - r.entryX, ball.y - r.entryY);
          if (dist < r.entryRadius) {
            ball.ramp = { id: r.id, progress: 0 };
            ball.z = 1;
            r.flash = 0.55;
            events.push({ type: 'rampEnter', ramp: r, x: r.entryX, y: r.entryY });
            break;
          }
        }
      }

      // Flipper collisions
      for (const f of table.flippers) {
        resolveFlipperCollision(ball, f);
      }
    }

    // 3. Ball-vs-ball collisions during multiball
    for (let i = 0; i < state.balls.length; i++) {
      for (let j = i + 1; j < state.balls.length; j++) {
        resolveBallVsBall(state.balls[i], state.balls[j]);
      }
    }
  }

  // Per-tick timers, trail history, anti-stall, and drain detection
  const drainedBalls = [];
  for (const ball of state.balls) {
    ball.spinnerCooldown = Math.max(0, ball.spinnerCooldown - dt);

    ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
    if (ball.trail.length > 14) ball.trail.shift();

    // Anti-stall reef current if ball gets stuck outside plunger and not held on flipper
    const speed = Math.hypot(ball.vx, ball.vy);
    const onHeldFlipper =
      ball.y > 540 && (input.leftFlipper || input.rightFlipper);
    if (!ball.inPlunger && !ball.ramp && !onHeldFlipper && speed < 22) {
      ball.stallTimer += dt;
      if (ball.stallTimer > PHYSICS.ANTI_STALL_TIME) {
        ball.stallTimer = 0;
        ball.vx += rng.nextRange(-210, 210);
        ball.vy -= rng.nextRange(260, 380);
      }
    } else {
      ball.stallTimer = 0;
    }

    if (ball.y > TABLE.h + ball.r * 0.5) {
      drainedBalls.push(ball);
    }
  }

  for (const ball of drainedBalls) {
    events.push({ type: 'drain', ball });
  }

  return events;
}

export function launchPlungerBall(state, rng, audio) {
  const waiting = state.balls.filter((b) => b.inPlunger);
  if (waiting.length === 0) return false;
  const charge = clamp(state.plungerCharge, 0.2, 1.0);
  const speed =
    PHYSICS.PLUNGER_MIN_LAUNCH +
    (PHYSICS.PLUNGER_MAX_LAUNCH - PHYSICS.PLUNGER_MIN_LAUNCH) * charge;
  for (const ball of waiting) {
    ball.vy = -speed;
    ball.vx = rng.nextSigned() * 18;
    ball.y -= 6;
    ball.inPlunger = false;
  }
  state.plungerCharge = 0;
  audio?.playLaunch?.();
  return true;
}
