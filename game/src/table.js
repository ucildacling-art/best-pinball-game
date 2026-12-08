// Playfield geometry for LUMEN REEF: outer arch, plunger lane, one-way gate,
// 5 L-U-M-E-N rollovers, 3 pop bumpers, 6 drop targets, 1 core spinner, 2 ramps, 2 slingshots, 2 flippers.

import { PALETTE, PHYSICS, TABLE } from './config.js';

function buildTopArchWalls() {
  const segments = [];
  const cx = 300;
  const cy = 160;
  const rx = 284;
  const ry = 142;
  const steps = 28;
  let prevX = cx - rx;
  let prevY = cy;
  for (let i = 1; i <= steps; i++) {
    const theta = Math.PI + (Math.PI * i) / steps;
    const x = cx + Math.cos(theta) * rx;
    const y = cy + Math.sin(theta) * ry;
    segments.push({ ax: prevX, ay: prevY, bx: x, by: y, kind: 'wall' });
    prevX = x;
    prevY = y;
  }
  return segments;
}

export function createTableGeometry() {
  const walls = [
    // Left outer wall and outlane apron
    { ax: 16, ay: 160, bx: 16, by: 560, kind: 'wall' },
    { ax: 16, ay: 560, bx: 112, by: 626, kind: 'wall' },
    { ax: 112, ay: 626, bx: 234, by: 652, kind: 'wall' },

    // Right outer wall (plunger lane outer edge) and right outlane apron
    { ax: 584, ay: 160, bx: 584, by: 636, kind: 'wall' },
    { ax: 542, ay: 636, bx: 584, by: 636, kind: 'wall' },

    // Plunger divider wall (playfield right wall)
    { ax: 542, ay: 132, bx: 542, by: 560, kind: 'wall' },
    { ax: 542, ay: 560, bx: 446, by: 626, kind: 'wall' },
    { ax: 446, ay: 626, bx: 324, by: 652, kind: 'wall' },

    // Left inlane guide rail feeding left flipper
    { ax: 62, ay: 468, bx: 62, by: 534, kind: 'rail' },
    { ax: 62, ay: 534, bx: 175, by: 588, kind: 'rail' },

    // Right inlane guide rail feeding right flipper
    { ax: 496, ay: 468, bx: 496, by: 534, kind: 'rail' },
    { ax: 496, ay: 534, bx: 383, by: 588, kind: 'rail' },

    // Upper-left and upper-right subtle guide rails framing ramp entrances
    { ax: 64, ay: 190, bx: 64, by: 270, kind: 'rail' },
    { ax: 494, ay: 190, bx: 494, by: 270, kind: 'rail' },

    // Top arch segments
    ...buildTopArchWalls(),
  ];

  // Top L-U-M-E-N lane divider walls (6 posts forming 5 lanes)
  const laneCenters = [169, 224, 279, 334, 389];
  const laneDividerXs = [141.5, 196.5, 251.5, 306.5, 361.5, 416.5];
  for (const dx of laneDividerXs) {
    walls.push({ ax: dx, ay: 74, bx: dx, by: 118, kind: 'divider' });
  }

  // One-way gate at plunger exit: allows leftward exit (nx = -1, ny = 0), blocks re-entry
  const gates = [
    {
      ax: 542,
      ay: 84,
      bx: 542,
      by: 132,
      nx: -1,
      ny: 0,
    },
  ];

  // 3 Pop Bumpers in reef triangle
  const bumpers = [
    { id: 'b0', x: 214, y: 222, r: 28, color: PALETTE.cyan, label: 'HYDRO', hitTimer: 0 },
    { id: 'b1', x: 344, y: 222, r: 28, color: PALETTE.coral, label: 'CORAL', hitTimer: 0 },
    { id: 'b2', x: 279, y: 294, r: 28, color: PALETTE.gold, label: 'SOLAR', hitTimer: 0 },
  ];

  // Center reef spinner core target
  const spinners = [
    { id: 'core', x: 279, y: 162, r: 16, color: PALETTE.emerald, label: 'CORE', hitTimer: 0, spinAngle: 0 },
  ];

  // 5 L-U-M-E-N Rollover sensors
  const letters = ['L', 'U', 'M', 'E', 'N'];
  const rollovers = laneCenters.map((cx, i) => ({
    id: `lumen-${i}`,
    index: i,
    letter: letters[i],
    x: cx,
    y: 96,
    r: 15,
    lit: false,
    flash: 0,
  }));

  // 6 Drop Targets (3 Left Pearl, 3 Right Coral) -> total 5 + 6 + 1 = 12 targets
  const dropTargets = [
    { id: 'lt0', bank: 'left', x: 36, y: 312, r: 12, color: PALETTE.cyan, down: false, flash: 0 },
    { id: 'lt1', bank: 'left', x: 36, y: 354, r: 12, color: PALETTE.cyan, down: false, flash: 0 },
    { id: 'lt2', bank: 'left', x: 36, y: 396, r: 12, color: PALETTE.cyan, down: false, flash: 0 },
    { id: 'rt0', bank: 'right', x: 522, y: 312, r: 12, color: PALETTE.coral, down: false, flash: 0 },
    { id: 'rt1', bank: 'right', x: 522, y: 354, r: 12, color: PALETTE.coral, down: false, flash: 0 },
    { id: 'rt2', bank: 'right', x: 522, y: 396, r: 12, color: PALETTE.coral, down: false, flash: 0 },
  ];

  // 2 Slingshot triangles with active hypotenuse kicker faces
  const slingshots = [
    {
      id: 'leftSling',
      points: [
        { x: 106, y: 428 },
        { x: 106, y: 514 },
        { x: 164, y: 546 },
      ],
      kicker: { ax: 106, ay: 428, bx: 164, by: 546 },
      color: PALETTE.cyan,
      flash: 0,
    },
    {
      id: 'rightSling',
      points: [
        { x: 452, y: 428 },
        { x: 452, y: 514 },
        { x: 394, y: 546 },
      ],
      kicker: { ax: 452, ay: 428, bx: 394, by: 546 },
      color: PALETTE.coral,
      flash: 0,
    },
  ];

  // Add passive walls of slingshots into wall list; active kicker edges are handled specially
  for (const s of slingshots) {
    const [p0, p1, p2] = s.points;
    walls.push({ ax: p0.x, ay: p0.y, bx: p1.x, by: p1.y, kind: 'sling-back' });
    walls.push({ ax: p1.x, ay: p1.y, bx: p2.x, by: p2.y, kind: 'sling-back' });
  }

  // 2 Elevated Neon Ramps
  const ramps = [
    {
      id: 'leftRamp',
      name: 'TIDAL RAMP',
      color: PALETTE.cyan,
      entryX: 106,
      entryY: 246,
      entryRadius: 24,
      waypoints: [
        { x: 106, y: 246 },
        { x: 76, y: 170 },
        { x: 40, y: 122 },
        { x: 38, y: 265 },
        { x: 42, y: 405 },
        { x: 80, y: 492 },
      ],
      exitVx: 24,
      exitVy: 250,
      flash: 0,
    },
    {
      id: 'rightRamp',
      name: 'ABYSS RAMP',
      color: PALETTE.violet,
      entryX: 452,
      entryY: 246,
      entryRadius: 24,
      waypoints: [
        { x: 452, y: 246 },
        { x: 482, y: 170 },
        { x: 518, y: 122 },
        { x: 520, y: 265 },
        { x: 516, y: 405 },
        { x: 478, y: 492 },
      ],
      exitVx: -24,
      exitVy: 250,
      flash: 0,
    },
  ];

  // 2 Flippers
  const flippers = [
    {
      side: 'left',
      px: 175,
      py: 588,
      dir: 1,
      length: PHYSICS.FLIPPER_LENGTH,
      angle: PHYSICS.FLIPPER_REST_ANGLE,
      omega: 0,
      color: PALETTE.cyan,
    },
    {
      side: 'right',
      px: 383,
      py: 588,
      dir: -1,
      length: PHYSICS.FLIPPER_LENGTH,
      angle: PHYSICS.FLIPPER_REST_ANGLE,
      omega: 0,
      color: PALETTE.coral,
    },
  ];

  const plunger = {
    x: 563,
    restY: 604,
    width: 28,
    laneLeft: TABLE.plungerLaneLeft,
    laneRight: TABLE.plungerLaneRight,
  };

  // Bioluminescent coral accents rendered on the playfield bed
  const reefAccents = [
    { x: 145, y: 162, r: 10, color: PALETTE.cyan },
    { x: 413, y: 162, r: 10, color: PALETTE.coral },
    { x: 168, y: 392, r: 12, color: PALETTE.emerald },
    { x: 390, y: 392, r: 12, color: PALETTE.violet },
  ];

  return {
    walls,
    gates,
    bumpers,
    spinners,
    rollovers,
    dropTargets,
    slingshots,
    ramps,
    flippers,
    plunger,
    reefAccents,
  };
}
