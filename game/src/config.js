// Central constants for LUMEN REEF: layout dimensions, physics tuning, palette, scoring, and missions.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const TABLE = {
  x: 340,
  y: 12,
  w: 600,
  h: 660,
  playfieldRight: 542,
  plungerLaneLeft: 542,
  plungerLaneRight: 584,
  centerX: 279,
};

export const PHYSICS = {
  FIXED_DT: 1 / 120,
  SUBSTEPS: 4,
  GRAVITY: 760,
  BALL_RADIUS: 11,
  MAX_SPEED: 1320,
  WALL_RESTITUTION: 0.56,
  FLIPPER_LENGTH: 84,
  FLIPPER_BASE_RADIUS: 10,
  FLIPPER_TIP_RADIUS: 6,
  FLIPPER_REST_ANGLE: 0.48,
  FLIPPER_UP_ANGLE: -0.56,
  FLIPPER_UP_SPEED: 24,
  FLIPPER_DOWN_SPEED: 15,
  FLIPPER_IMPULSE_SCALE: 0.88,
  BUMPER_KICK_SPEED: 620,
  SLING_KICK_SPEED: 560,
  PLUNGER_MAX_CHARGE: 1.0,
  PLUNGER_CHARGE_RATE: 1.25,
  PLUNGER_MIN_LAUNCH: 960,
  PLUNGER_MAX_LAUNCH: 1290,
  RAMP_TRAVERSAL_SPEED: 1.28,
  ANTI_STALL_TIME: 1.8,
};

export const PALETTE = {
  bgDeep: '#040a16',
  bgMid: '#071428',
  panelBg: 'rgba(7, 20, 42, 0.90)',
  panelBorder: 'rgba(62, 232, 255, 0.34)',
  tableSurfaceTop: '#06152b',
  tableSurfaceBot: '#091f3d',
  cyan: '#2cf5ff',
  cyanSoft: 'rgba(44, 245, 255, 0.25)',
  coral: '#ff4d94',
  coralSoft: 'rgba(255, 77, 148, 0.28)',
  gold: '#ffd24c',
  goldSoft: 'rgba(255, 210, 76, 0.26)',
  emerald: '#32f59e',
  emeraldSoft: 'rgba(50, 245, 158, 0.24)',
  violet: '#a675ff',
  violetSoft: 'rgba(166, 117, 255, 0.24)',
  textMain: '#f2fbff',
  textMuted: '#8fb9d6',
  railSteel: '#73b3d9',
};

export const SCORES = {
  BUMPER: 250,
  SLINGSHOT: 150,
  ROLLOVER: 400,
  LUMEN_COMPLETE: 5000,
  DROP_TARGET: 600,
  BANK_COMPLETE: 4000,
  SPINNER: 300,
  RAMP: 2500,
  MISSION_BONUS: 10000,
  MULTIBALL_START: 15000,
  REEF_JACKPOT: 12000,
};

export const MISSION_DEFS = [
  {
    id: 'lumen',
    name: 'SPELL L-U-M-E-N',
    desc: 'Light all 5 top reef lanes',
    target: 5,
    color: PALETTE.cyan,
  },
  {
    id: 'ramps',
    name: 'TWIN NEON RAMPS',
    desc: 'Ride Left & Right ramps',
    target: 2,
    color: PALETTE.violet,
  },
  {
    id: 'bumpers',
    name: 'BUMPER SURGE',
    desc: 'Chain 3 pop bumper hits',
    target: 3,
    color: PALETTE.coral,
  },
  {
    id: 'combo',
    name: 'COMBO MASTER',
    desc: 'Reach a 5x shot chain',
    target: 5,
    color: PALETTE.gold,
  },
];

export const SCOPE_TEXT =
  '12 TARGETS  \u2022  2 NEON RAMPS  \u2022  4 REEF MISSIONS  \u2022  3-BALL MULTIBALL  \u2022  3 BALLS';
