// Lantern Tide: every tuning number, colour and wave definition in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };
export const CENTRE = { x: 640, y: 360 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const LANTERN = {
  coreRadius: 68,
  emberRadius: 175,
  beamLength: 440,
  beamHalfAngle: 0.24,
  beamWideHalfAngle: 0.42,
  spawnRadius: 360,
  pulseRadius: 470,
  pulseCooldown: 0.55,
  pulseWideRadius: 560,
  stunSeconds: 1.4,
};

export const LIVES = 3;
export const MAX_WAVES = 9;

/** Points per enemy kind, before combo and ember-ring multipliers. */
export const POINTS = { wisp: 10, eel: 20, bloom: 30, crab: 50, leviathan: 500 };
export const EMBER_MULTIPLIER = 3;
export const COMBO_WINDOW = 2.5;
export const COMBO_MAX = 8;
export const FLAWLESS_BONUS = 250;

export const ENEMY = {
  wisp: { radius: 17, speed: 52, hp: 1, colour: '#39d5c0' },
  eel: { radius: 14, speed: 98, hp: 1, colour: '#b678f2' },
  bloom: { radius: 21, speed: 44, hp: 1, colour: '#ff6fa5' },
  crab: { radius: 24, speed: 38, hp: 2, colour: '#ff9a3d' },
  leviathan: { radius: 58, speed: 26, hp: 3, colour: '#5b2a86' },
};

export const POWERUP = {
  kinds: ['wide', 'twin', 'shield', 'slow'],
  dropChance: 0.18,
  lifeSeconds: 7,
  wideSeconds: 7,
  slowSeconds: 5,
  slowFactor: 0.45,
};

/**
 * One wave: how many creatures, in what mix, how fast they arrive, the shape
 * of the attack, and how much faster they swim. Patterns: stream (one lane
 * that drifts), spiral (two arms winding in), ring (all around at once),
 * surge (fast paired bursts), boss (a leviathan plus escorts).
 */
export const WAVES = [
  { count: 8, mix: ['wisp'], interval: 1.15, speed: 1.0, pattern: 'stream' },
  { count: 12, mix: ['wisp', 'wisp', 'eel'], interval: 1.0, speed: 1.06, pattern: 'stream' },
  { count: 10, mix: ['wisp', 'eel', 'bloom'], interval: 0.95, speed: 1.1, pattern: 'spiral', boss: true },
  { count: 16, mix: ['wisp', 'eel', 'bloom'], interval: 0.85, speed: 1.16, pattern: 'ring' },
  { count: 20, mix: ['eel', 'eel', 'bloom', 'crab'], interval: 0.8, speed: 1.22, pattern: 'spiral' },
  { count: 16, mix: ['eel', 'bloom', 'crab', 'wisp'], interval: 0.75, speed: 1.28, pattern: 'surge', boss: true },
  { count: 24, mix: ['eel', 'bloom', 'crab'], interval: 0.68, speed: 1.35, pattern: 'ring' },
  { count: 28, mix: ['crab', 'eel', 'bloom', 'eel'], interval: 0.6, speed: 1.42, pattern: 'surge' },
  { count: 22, mix: ['crab', 'bloom', 'eel', 'wisp'], interval: 0.55, speed: 1.5, pattern: 'spiral', boss: true },
];

export const PALETTE = {
  sea: '#07182b',
  seaDeep: '#04101f',
  ring: '#1e4d6b',
  emberRing: '#f2c94c',
  beam: '#ffd76a',
  lantern: '#fff3c4',
  text: '#f4f1e6',
  muted: '#8fb3c7',
  danger: '#ff4d5e',
  panel: '#0a2438',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'lantern-tide-best';
