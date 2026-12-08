// Full 1280x720 canvas renderer for LUMEN REEF:
// Left HUD panel (Score, Multiplier, Balls, High Score, Ball Save/Multiball),
// Center Bioluminescent Pinball Table, Right Mission & Combo Panel, Persistent Scope Strip, and Overlays.

import { CANVAS_HEIGHT, CANVAS_WIDTH, PALETTE, PHYSICS, SCOPE_TEXT, TABLE } from './config.js';

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawPanelBox(ctx, x, y, w, h, accent = PALETTE.panelBorder) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = PALETTE.panelBg;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = accent;
  ctx.stroke();
  ctx.restore();
}

function drawBackdrop(ctx, animTime) {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, '#040a16');
  grad.addColorStop(0.55, '#07162c');
  grad.addColorStop(1, '#030812');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Subtle ambient reef glow orbs
  ctx.save();
  const pulse = 0.5 + 0.5 * Math.sin(animTime * 1.4);
  const g1 = ctx.createRadialGradient(210, 220, 10, 210, 220, 320);
  g1.addColorStop(0, `rgba(44, 245, 255, ${0.08 + pulse * 0.04})`);
  g1.addColorStop(1, 'rgba(44, 245, 255, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, 640, 680);

  const g2 = ctx.createRadialGradient(1070, 260, 10, 1070, 260, 320);
  g2.addColorStop(0, `rgba(255, 77, 148, ${0.08 + (1 - pulse) * 0.04})`);
  g2.addColorStop(1, 'rgba(255, 77, 148, 0)');
  ctx.fillStyle = g2;
  ctx.fillRect(640, 0, 640, 680);
  ctx.restore();
}

function drawTablePlayfield(ctx, state, table) {
  const { rules, animTime } = state;

  ctx.save();
  // Table cabinet outer frame
  drawRoundedRect(ctx, -6, -6, TABLE.w + 12, TABLE.h + 12, 22);
  ctx.fillStyle = '#071426';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = rules.multiballActive ? PALETTE.gold : PALETTE.cyan;
  ctx.stroke();

  // Clip inner playfield
  drawRoundedRect(ctx, 0, 0, TABLE.w, TABLE.h, 16);
  ctx.clip();

  const surf = ctx.createLinearGradient(0, 0, 0, TABLE.h);
  surf.addColorStop(0, PALETTE.tableSurfaceTop);
  surf.addColorStop(0.55, '#081b36');
  surf.addColorStop(1, PALETTE.tableSurfaceBot);
  ctx.fillStyle = surf;
  ctx.fillRect(0, 0, TABLE.w, TABLE.h);

  // Bioluminescent coral reef silhouettes & playfield artwork
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#124670';
  ctx.beginPath();
  ctx.moveTo(16, 460);
  ctx.quadraticCurveTo(60, 390, 95, 450);
  ctx.quadraticCurveTo(135, 360, 185, 440);
  ctx.lineTo(185, 580);
  ctx.lineTo(16, 580);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(542, 460);
  ctx.quadraticCurveTo(495, 390, 460, 450);
  ctx.quadraticCurveTo(415, 360, 370, 440);
  ctx.lineTo(370, 580);
  ctx.lineTo(542, 580);
  ctx.closePath();
  ctx.fill();

  // Center reef emblem & glowing coral polyps
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(279, 412, 54, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(279, 412, 38, 0, Math.PI * 2);
  ctx.stroke();

  if (table.reefAccents) {
    for (const node of table.reefAccents) {
      ctx.fillStyle = node.color;
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Center playfield text decal
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(130, 232, 255, 0.22)';
  ctx.font = '800 18px "Trebuchet MS", sans-serif';
  ctx.fillText('LUMEN REEF', 279, 417);
  ctx.restore();

  // Shot guide chevrons pointing to ramps & center
  const pulse = 0.55 + 0.45 * Math.sin(animTime * 4.5);
  drawShotArrow(ctx, 134, 345, -0.32, PALETTE.cyan, pulse, 'TIDAL');
  drawShotArrow(ctx, 424, 345, 0.32, PALETTE.violet, pulse, 'ABYSS');
  drawShotArrow(ctx, 279, 360, 0, PALETTE.emerald, pulse * 0.85, 'CORE');

  // Elevated Neon Ramps (rails + glowing track)
  for (const r of table.ramps) {
    const lit = r.flash > 0 ? 1 : 0.45 + 0.15 * Math.sin(animTime * 3);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    r.waypoints.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.lineWidth = 24;
    ctx.strokeStyle = 'rgba(8, 22, 46, 0.72)';
    ctx.stroke();

    ctx.lineWidth = 20;
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = 0.22 * lit;
    ctx.stroke();

    ctx.lineWidth = 3.2;
    ctx.globalAlpha = 0.88;
    ctx.strokeStyle = r.color;
    ctx.stroke();

    // Ramp entrance ring
    ctx.beginPath();
    ctx.arc(r.entryX, r.entryY, r.entryRadius - 2, 0, Math.PI * 2);
    ctx.fillStyle = r.flash > 0 ? r.color : 'rgba(12, 34, 64, 0.85)';
    ctx.globalAlpha = r.flash > 0 ? 0.55 : 0.9;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = r.color;
    ctx.stroke();

    ctx.fillStyle = PALETTE.textMain;
    ctx.font = 'bold 10px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RAMP', r.entryX, r.entryY + 3);

    // Animated directional pulse dot riding the ramp
    const dotPhase = (animTime * 0.65 + (r.id === 'leftRamp' ? 0 : 0.5)) % 1;
    const segIdx = Math.min(r.waypoints.length - 2, Math.floor(dotPhase * (r.waypoints.length - 1)));
    const localT = dotPhase * (r.waypoints.length - 1) - segIdx;
    const pA = r.waypoints[segIdx];
    const pB = r.waypoints[segIdx + 1];
    ctx.beginPath();
    ctx.arc(pA.x + (pB.x - pA.x) * localT, pA.y + (pB.y - pA.y) * localT, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.restore();
  }

  // Top L-U-M-E-N Rollover lanes
  for (const ro of table.rollovers) {
    const active = ro.lit || ro.flash > 0;
    ctx.save();
    ctx.beginPath();
    ctx.arc(ro.x, ro.y, ro.r, 0, Math.PI * 2);
    ctx.fillStyle = active ? PALETTE.cyan : 'rgba(14, 38, 68, 0.85)';
    ctx.globalAlpha = active ? 0.92 : 0.85;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = active ? '#ffffff' : PALETTE.cyan;
    ctx.stroke();

    ctx.fillStyle = active ? '#041224' : PALETTE.cyan;
    ctx.font = '900 14px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ro.letter, ro.x, ro.y + 1);
    ctx.restore();
  }

  // Walls, rails, and dividers
  for (const w of table.walls) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w.ax, w.ay);
    ctx.lineTo(w.bx, w.by);
    ctx.lineCap = 'round';
    if (w.kind === 'divider') {
      ctx.lineWidth = 6;
      ctx.strokeStyle = PALETTE.cyan;
    } else if (w.kind === 'rail') {
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = PALETTE.railSteel;
    } else {
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#367cb0';
    }
    ctx.stroke();
    ctx.restore();
  }

  // One-way plunger gate visual
  for (const g of table.gates) {
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(g.ax, g.ay);
    ctx.lineTo(g.bx, g.by);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = PALETTE.gold;
    ctx.stroke();
    ctx.restore();
  }

  // Slingshots
  for (const s of table.slingshots) {
    const [p0, p1, p2] = s.points;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.closePath();
    ctx.fillStyle = s.flash > 0 ? s.color : 'rgba(13, 38, 70, 0.92)';
    ctx.globalAlpha = s.flash > 0 ? 0.72 : 0.9;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = s.color;
    ctx.stroke();
    ctx.restore();
  }

  // Drop Targets
  for (const t of table.dropTargets) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    if (t.down) {
      ctx.fillStyle = 'rgba(16, 36, 62, 0.45)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(143, 185, 214, 0.35)';
      ctx.stroke();
    } else {
      ctx.fillStyle = t.flash > 0 ? '#ffffff' : t.color;
      ctx.shadowColor = t.color;
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    }
    ctx.restore();
  }

  // Center reef spinner core
  for (const sp of table.spinners) {
    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.beginPath();
    ctx.arc(0, 0, sp.r, 0, Math.PI * 2);
    ctx.fillStyle = sp.hitTimer > 0 ? '#ffffff' : 'rgba(50, 245, 158, 0.25)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = sp.color;
    ctx.stroke();

    ctx.rotate(sp.spinAngle + animTime * 1.8);
    ctx.strokeStyle = sp.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-sp.r + 4, 0);
    ctx.lineTo(sp.r - 4, 0);
    ctx.stroke();
    ctx.restore();
  }

  // Pop Bumpers
  for (const b of table.bumpers) {
    const scale = 1 + b.hitTimer * 0.45;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.scale(scale, scale);

    // Outer neon halo
    ctx.beginPath();
    ctx.arc(0, 0, b.r + 6, 0, Math.PI * 2);
    ctx.fillStyle = b.hitTimer > 0 ? b.color : 'rgba(255, 255, 255, 0.06)';
    ctx.globalAlpha = b.hitTimer > 0 ? 0.36 : 0.7;
    ctx.fill();

    // Bumper dome
    ctx.globalAlpha = 1;
    const grad = ctx.createRadialGradient(-6, -6, 3, 0, 0, b.r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, b.color);
    grad.addColorStop(1, '#081b36');
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.shadowColor = b.color;
    ctx.shadowBlur = b.hitTimer > 0 ? 22 : 12;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#041022';
    ctx.font = '900 10px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.label, 0, 1);
    ctx.restore();
  }

  // Ball Save shield lamp above drain
  const saveOn = rules.ballSaveTimer > 0;
  ctx.save();
  ctx.beginPath();
  ctx.arc(279, 636, 18, 0, Math.PI * 2);
  ctx.fillStyle = saveOn ? PALETTE.emerald : 'rgba(18, 42, 72, 0.75)';
  if (saveOn) {
    ctx.shadowColor = PALETTE.emerald;
    ctx.shadowBlur = 16;
  }
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = saveOn ? '#ffffff' : 'rgba(143, 185, 214, 0.35)';
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = saveOn ? '#041422' : PALETTE.textMuted;
  ctx.font = '900 9px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SAVE', 279, 639);
  ctx.restore();

  // Plunger spring & charge bar
  const plungerTop = table.plunger.restY + state.plungerCharge * 22;
  ctx.save();
  ctx.fillStyle = '#9cd9ff';
  ctx.fillRect(table.plunger.x - 12, plungerTop, 24, 8);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i <= 6; i++) {
    const sy = plungerTop + 8 + ((634 - (plungerTop + 8)) * i) / 6;
    const sx = table.plunger.x + (i % 2 === 0 ? -8 : 8);
    if (i === 0) ctx.moveTo(table.plunger.x, plungerTop + 8);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();
  ctx.restore();

  // Flippers
  for (const f of table.flippers) {
    drawFlipper(ctx, f);
  }

  // Balls (ground balls first, then elevated ramp balls)
  const orderedBalls = [...state.balls].sort((a, b) => a.z - b.z);
  for (const ball of orderedBalls) {
    drawBall(ctx, ball, rules.multiballActive);
  }

  // Particles
  for (const p of rules.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Floating score popups
  for (const pop of rules.popups) {
    const alpha = Math.max(0, pop.life / pop.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '900 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#030812';
    ctx.lineWidth = 4;
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }

  // Active Multiball Banner inside table top
  if (rules.multiballBannerTimer > 0) {
    ctx.save();
    drawRoundedRect(ctx, 118, 336, 322, 42, 10);
    ctx.fillStyle = 'rgba(8, 22, 44, 0.92)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = PALETTE.gold;
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '900 20px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('3-BALL MULTIBALL ACTIVE!', 279, 364);
    ctx.restore();
  }

  ctx.restore();
}

function drawShotArrow(ctx, x, y, angle, color, alpha, label) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha * 0.72;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(11, 2);
  ctx.lineTo(4, 2);
  ctx.lineTo(4, 14);
  ctx.lineTo(-4, 14);
  ctx.lineTo(-4, 2);
  ctx.lineTo(-11, 2);
  ctx.closePath();
  ctx.fill();
  ctx.font = 'bold 10px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 0, 27);
  ctx.restore();
}

function drawFlipper(ctx, f) {
  const tipX = f.px + f.dir * Math.cos(f.angle) * f.length;
  const tipY = f.py + Math.sin(f.angle) * f.length;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.shadowColor = f.color;
  ctx.shadowBlur = 14;

  ctx.beginPath();
  ctx.moveTo(f.px, f.py);
  ctx.lineTo(tipX, tipY);
  ctx.lineWidth = 18;
  ctx.strokeStyle = f.color;
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.moveTo(f.px, f.py);
  ctx.lineTo(tipX, tipY);
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#e8fbff';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(f.px, f.py, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#071830';
  ctx.fill();
  ctx.restore();
}

function drawBall(ctx, ball, multiball) {
  const trailColor = multiball ? PALETTE.gold : PALETTE.cyan;
  for (let i = 0; i < ball.trail.length; i++) {
    const pt = ball.trail[i];
    const ratio = (i + 1) / ball.trail.length;
    ctx.save();
    ctx.globalAlpha = ratio * 0.34;
    ctx.fillStyle = trailColor;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, ball.r * ratio * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Drop shadow
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.arc(ball.x + 3, ball.y + 4 + ball.z * 8, ball.r, 0, Math.PI * 2);
  ctx.fill();

  // Metallic bioluminescent pearl sphere
  const scale = ball.z > 0 ? 1.12 : 1.0;
  const r = ball.r * scale;
  const g = ctx.createRadialGradient(ball.x - 4, ball.y - 4, 2, ball.x, ball.y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.45, multiball ? '#fff1b8' : '#cef7ff');
  g.addColorStop(1, multiball ? '#e69d1a' : '#2d7fb0');
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.shadowColor = trailColor;
  ctx.shadowBlur = 12;
  ctx.fill();
  ctx.restore();
}

function drawLeftHud(ctx, state) {
  const { rules } = state;
  const x = 16;
  const w = 310;

  // Title & Score card
  drawPanelBox(ctx, x, 14, w, 240, PALETTE.cyan);
  ctx.save();
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '900 28px "Trebuchet MS", sans-serif';
  ctx.fillText('LUMEN REEF', x + 20, 52);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '700 12px "Trebuchet MS", sans-serif';
  ctx.fillText('NEON PINBALL SCORE', x + 20, 82);

  ctx.fillStyle = PALETTE.textMain;
  ctx.font = '900 42px "Trebuchet MS", sans-serif';
  ctx.fillText(rules.score.toLocaleString('en-US'), x + 20, 128);

  // Multiplier badge
  drawRoundedRect(ctx, x + 20, 148, 126, 42, 9);
  ctx.fillStyle = rules.multiplier > 1 ? 'rgba(255, 210, 76, 0.20)' : 'rgba(20, 52, 92, 0.7)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = rules.multiplier > 1 ? PALETTE.gold : PALETTE.panelBorder;
  ctx.stroke();

  ctx.fillStyle = rules.multiplier > 1 ? PALETTE.gold : PALETTE.textMuted;
  ctx.font = '900 22px "Trebuchet MS", sans-serif';
  ctx.fillText(`MULT x${rules.multiplier}`, x + 34, 177);

  // Combo badge
  drawRoundedRect(ctx, x + 158, 148, 132, 42, 9);
  ctx.fillStyle = rules.combo > 0 ? 'rgba(255, 77, 148, 0.18)' : 'rgba(20, 52, 92, 0.7)';
  ctx.fill();
  ctx.strokeStyle = rules.combo > 0 ? PALETTE.coral : PALETTE.panelBorder;
  ctx.stroke();

  ctx.fillStyle = rules.combo > 0 ? PALETTE.coral : PALETTE.textMuted;
  ctx.font = '900 20px "Trebuchet MS", sans-serif';
  ctx.fillText(`COMBO ${rules.combo}x`, x + 172, 176);

  // High Score
  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '700 12px "Trebuchet MS", sans-serif';
  ctx.fillText('HIGH SCORE', x + 20, 218);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '900 22px "Trebuchet MS", sans-serif';
  ctx.fillText(state.highScore.toLocaleString('en-US'), x + 20, 242);
  ctx.restore();

  // Balls & Active Shields card
  drawPanelBox(ctx, x, 268, w, 204);
  ctx.save();
  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '700 13px "Trebuchet MS", sans-serif';
  ctx.fillText('BALLS REMAINING', x + 20, 298);

  for (let i = 0; i < 3; i++) {
    const bx = x + 38 + i * 44;
    const by = 330;
    const alive = i < state.ballsRemaining;
    ctx.beginPath();
    ctx.arc(bx, by, 14, 0, Math.PI * 2);
    ctx.fillStyle = alive ? PALETTE.cyan : 'rgba(255, 255, 255, 0.09)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alive ? '#ffffff' : 'rgba(143, 185, 214, 0.25)';
    ctx.stroke();
  }

  // Ball Save status pill
  const saveOn = rules.ballSaveTimer > 0;
  drawRoundedRect(ctx, x + 20, 366, 270, 40, 8);
  ctx.fillStyle = saveOn ? 'rgba(50, 245, 158, 0.20)' : 'rgba(15, 36, 66, 0.65)';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = saveOn ? PALETTE.emerald : 'rgba(143, 185, 214, 0.28)';
  ctx.stroke();
  ctx.fillStyle = saveOn ? PALETTE.emerald : PALETTE.textMuted;
  ctx.font = '800 15px "Trebuchet MS", sans-serif';
  ctx.fillText(
    saveOn ? `BALL SAVE ACTIVE (${Math.ceil(rules.ballSaveTimer)}s)` : 'BALL SAVE: STANDBY',
    x + 34,
    391
  );

  // Multiball status pill
  const mbOn = rules.multiballActive;
  drawRoundedRect(ctx, x + 20, 418, 270, 40, 8);
  ctx.fillStyle = mbOn ? 'rgba(255, 210, 76, 0.22)' : 'rgba(15, 36, 66, 0.65)';
  ctx.fill();
  ctx.strokeStyle = mbOn ? PALETTE.gold : 'rgba(143, 185, 214, 0.28)';
  ctx.stroke();
  ctx.fillStyle = mbOn ? PALETTE.gold : PALETTE.textMuted;
  ctx.font = '800 15px "Trebuchet MS", sans-serif';
  ctx.fillText(
    mbOn ? `MULTIBALL: ${state.balls.length} BALLS IN PLAY` : 'MULTIBALL: CLEAR 2 MISSIONS',
    x + 34,
    443
  );
  ctx.restore();

  // Controls card + Mute button
  drawPanelBox(ctx, x, 486, w, 184);
  ctx.save();
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '800 14px "Trebuchet MS", sans-serif';
  ctx.fillText('CONTROLS', x + 20, 514);

  ctx.fillStyle = PALETTE.textMain;
  ctx.font = '600 13px "Trebuchet MS", sans-serif';
  ctx.fillText('Z / L-Shift / Left Click : Left Flipper', x + 20, 540);
  ctx.fillText('/ / R-Shift / Right Click : Right Flipper', x + 20, 562);
  ctx.fillText('Hold SPACE / Down : Launch Plunger', x + 20, 584);
  ctx.fillText('P / Esc : Pause   •   R : Restart', x + 20, 606);

  // Mute button rect: x: 36..296, y: 622..656
  drawRoundedRect(ctx, x + 20, 622, 270, 34, 8);
  ctx.fillStyle = state.muted ? 'rgba(255, 77, 148, 0.20)' : 'rgba(44, 245, 255, 0.14)';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = state.muted ? PALETTE.coral : PALETTE.cyan;
  ctx.stroke();
  ctx.fillStyle = state.muted ? PALETTE.coral : PALETTE.cyan;
  ctx.font = '800 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.muted ? 'SOUND: MUTED (PRESS M)' : 'SOUND: ON (PRESS M)', x + 155, 644);
  ctx.restore();
}

function drawRightHud(ctx, state) {
  const { rules } = state;
  const x = 954;
  const w = 310;

  // Missions card
  drawPanelBox(ctx, x, 14, w, 396, PALETTE.coral);
  ctx.save();
  ctx.fillStyle = PALETTE.coral;
  ctx.font = '900 22px "Trebuchet MS", sans-serif';
  ctx.fillText('REEF MISSIONS', x + 20, 48);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '700 13px "Trebuchet MS", sans-serif';
  ctx.fillText(`${rules.missionsCompletedCount} / 4 COMPLETE (2 = MULTIBALL)`, x + 20, 72);

  rules.missions.forEach((m, idx) => {
    const my = 92 + idx * 76;
    drawRoundedRect(ctx, x + 18, my, w - 36, 64, 10);
    ctx.fillStyle = m.completed ? 'rgba(50, 245, 158, 0.16)' : 'rgba(12, 30, 58, 0.85)';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = m.completed ? PALETTE.emerald : m.color;
    ctx.stroke();

    ctx.fillStyle = m.completed ? PALETTE.emerald : PALETTE.textMain;
    ctx.font = '800 14px "Trebuchet MS", sans-serif';
    ctx.fillText(m.name, x + 30, my + 24);

    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = '600 12px "Trebuchet MS", sans-serif';
    ctx.fillText(m.desc, x + 30, my + 44);

    // Progress bar + count
    const progText = m.completed ? 'DONE' : `${m.progress}/${m.target}`;
    ctx.fillStyle = m.completed ? PALETTE.emerald : m.color;
    ctx.font = '900 14px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(progText, x + w - 30, my + 26);
    ctx.textAlign = 'left';

    const barW = w - 60;
    const ratio = Math.min(1, m.progress / m.target);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(x + 30, my + 52, barW, 5);
    ctx.fillStyle = m.completed ? PALETTE.emerald : m.color;
    ctx.fillRect(x + 30, my + 52, barW * ratio, 5);
  });
  ctx.restore();

  // Live Callout & Stats card
  drawPanelBox(ctx, x, 424, w, 246, PALETTE.gold);
  ctx.save();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 14px "Trebuchet MS", sans-serif';
  ctx.fillText('LIVE REEF FEED', x + 20, 454);

  drawRoundedRect(ctx, x + 18, 468, w - 36, 56, 9);
  ctx.fillStyle = 'rgba(12, 32, 62, 0.9)';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = rules.calloutColor;
  ctx.stroke();

  ctx.fillStyle = rules.calloutColor;
  ctx.font = '800 14px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(rules.calloutText, x + w / 2, 501);
  ctx.textAlign = 'left';

  // Run stats
  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '700 13px "Trebuchet MS", sans-serif';
  ctx.fillText(`RAMPS CLEARED`, x + 22, 558);
  ctx.fillText(`BUMPER HITS`, x + 22, 590);
  ctx.fillText(`BEST COMBO`, x + 22, 622);
  ctx.fillText(`TARGET MODE`, x + 22, 654);

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '900 16px "Trebuchet MS", sans-serif';
  ctx.fillText(`${rules.rampsHitCount}`, x + w - 22, 558);
  ctx.fillText(`${rules.bumperHitsCount}`, x + w - 22, 590);
  ctx.fillText(`${rules.maxCombo}x`, x + w - 22, 622);
  ctx.fillStyle = rules.multiballActive ? PALETTE.gold : PALETTE.emerald;
  ctx.fillText(rules.multiballActive ? 'MULTIBALL' : 'STANDARD', x + w - 22, 654);
  ctx.restore();
}

function drawScopeFooter(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 14, 30, 0.95)';
  ctx.fillRect(0, 682, CANVAS_WIDTH, 38);
  ctx.strokeStyle = 'rgba(44, 245, 255, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 682);
  ctx.lineTo(CANVAS_WIDTH, 682);
  ctx.stroke();

  ctx.fillStyle = '#c9f2ff';
  ctx.font = '800 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(SCOPE_TEXT, CANVAS_WIDTH / 2, 702);
  ctx.restore();
}

function drawTitleOverlay(ctx) {
  ctx.save();
  // Compact lower-mid title card so top L-U-M-E-N lanes, 3 pop bumpers, both ramps,
  // drop targets, flippers, and plunger ball remain clearly visible in the cover shot.
  drawRoundedRect(ctx, 416, 344, 448, 206, 16);
  ctx.fillStyle = 'rgba(4, 12, 28, 0.92)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = PALETTE.cyan;
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 18;
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '900 38px "Trebuchet MS", sans-serif';
  ctx.fillText('LUMEN REEF', 640, 392);

  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 14px "Trebuchet MS", sans-serif';
  ctx.fillText('BIOLUMINESCENT NEON PINBALL', 640, 418);

  ctx.fillStyle = PALETTE.textMain;
  ctx.font = '600 13px "Trebuchet MS", sans-serif';
  ctx.fillText('Clear any 2 Reef Missions to unleash 3-BALL MULTIBALL!', 640, 444);

  // Start button
  drawRoundedRect(ctx, 494, 464, 292, 48, 11);
  ctx.fillStyle = PALETTE.cyan;
  ctx.fill();
  ctx.fillStyle = '#041020';
  ctx.font = '900 18px "Trebuchet MS", sans-serif';
  ctx.fillText('PRESS SPACE OR CLICK', 640, 494);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '700 12px "Trebuchet MS", sans-serif';
  ctx.fillText('Flippers: Z / /  or  Left / Right Click', 640, 534);
  ctx.restore();
}

function drawPauseOverlay(ctx) {
  ctx.save();
  drawRoundedRect(ctx, TABLE.x, TABLE.y, TABLE.w, TABLE.h, 16);
  ctx.fillStyle = 'rgba(3, 8, 18, 0.56)';
  ctx.fill();
  drawRoundedRect(ctx, 430, 250, 420, 176, 16);
  ctx.fillStyle = 'rgba(6, 18, 36, 0.94)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = PALETTE.gold;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '900 36px "Trebuchet MS", sans-serif';
  ctx.fillText('PAUSED', 640, 318);

  ctx.fillStyle = PALETTE.textMain;
  ctx.font = '700 16px "Trebuchet MS", sans-serif';
  ctx.fillText('Press P or Esc to Resume  •  R to Restart', 640, 366);
  ctx.restore();
}

function drawGameOverOverlay(ctx, state) {
  const { rules } = state;
  ctx.save();
  drawRoundedRect(ctx, TABLE.x, TABLE.y, TABLE.w, TABLE.h, 16);
  ctx.fillStyle = 'rgba(3, 8, 18, 0.56)';
  ctx.fill();
  drawRoundedRect(ctx, 376, 168, 528, 336, 18);
  ctx.fillStyle = 'rgba(6, 16, 34, 0.94)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = PALETTE.coral;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.coral;
  ctx.font = '900 38px "Trebuchet MS", sans-serif';
  ctx.fillText('GAME OVER', 640, 228);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '700 14px "Trebuchet MS", sans-serif';
  ctx.fillText('FINAL SCORE', 640, 264);

  ctx.fillStyle = PALETTE.textMain;
  ctx.font = '900 44px "Trebuchet MS", sans-serif';
  ctx.fillText(rules.score.toLocaleString('en-US'), 640, 312);

  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 18px "Trebuchet MS", sans-serif';
  ctx.fillText(
    `HIGH SCORE: ${state.highScore.toLocaleString('en-US')}   •   MISSIONS: ${rules.missionsCompletedCount}/4`,
    640,
    354
  );

  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '700 14px "Trebuchet MS", sans-serif';
  ctx.fillText(
    `Ramps: ${rules.rampsHitCount}   •   Bumpers: ${rules.bumperHitsCount}   •   Best Combo: ${rules.maxCombo}x`,
    640,
    384
  );

  drawRoundedRect(ctx, 480, 412, 320, 56, 12);
  ctx.fillStyle = PALETTE.emerald;
  ctx.fill();
  ctx.fillStyle = '#041220';
  ctx.font = '900 20px "Trebuchet MS", sans-serif';
  ctx.fillText('PLAY AGAIN (SPACE / R)', 640, 447);
  ctx.restore();
}

export function renderFrame(ctx, state, table) {
  drawBackdrop(ctx, state.animTime);

  drawLeftHud(ctx, state);
  drawRightHud(ctx, state);

  ctx.save();
  let shakeX = 0;
  let shakeY = 0;
  if (state.rules.shakeTimer > 0) {
    shakeX = Math.sin(state.animTime * 68) * state.rules.shakeMag;
    shakeY = Math.cos(state.animTime * 54) * state.rules.shakeMag;
  }
  ctx.translate(TABLE.x + shakeX, TABLE.y + shakeY);
  drawTablePlayfield(ctx, state, table);
  ctx.restore();

  drawScopeFooter(ctx);

  if (state.phase === 'title') {
    drawTitleOverlay(ctx);
  } else if (state.phase === 'paused') {
    drawPauseOverlay(ctx);
  } else if (state.phase === 'gameover') {
    drawGameOverOverlay(ctx, state);
  }
}
