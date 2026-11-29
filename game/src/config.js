// Ember Clash — every tuning number, colour and move in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. All art is drawn by code.

export const FIELD = { width: 1280, height: 720, groundY: 612, floorTop: 612 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A round lasts this long; the fighter with more health left wins on time. */
export const ROUND_TIME = 60;

/** Rounds to win the match (best of 3). */
export const ROUNDS_TO_WIN = 2;

export const FIGHTER = {
  width: 84,
  height: 168,
  walkSpeed: 300,
  jumpSpeed: 780,
  gravity: 2300,
  maxHealth: 100,
  maxMeter: 100,
  specialCost: 50,
};

/** Frames are 1/60 s: startup / active / recovery, hitstun, blockstun, damage, range, knockback. */
export const MOVES = {
  jab:    { name: 'Jab',        damage: 5,  range: 92,  startup: 4,  active: 3,  recovery: 9,  hitstun: 11, blockstun: 7,  knockback: 90,  meter: 8,  chip: 0 },
  kick:   { name: 'Kick',       damage: 8,  range: 118, startup: 8,  active: 4,  recovery: 14, hitstun: 15, blockstun: 10, knockback: 170, meter: 10, chip: 1 },
  heavy:  { name: 'Heavy Blow', damage: 12, range: 108, startup: 13, active: 4,  recovery: 21, hitstun: 20, blockstun: 13, knockback: 300, meter: 13, chip: 2 },
  sweep:  { name: 'Tail Sweep', damage: 8,  range: 126, startup: 9,  active: 4,  recovery: 16, hitstun: 16, blockstun: 10, knockback: 200, meter: 10, chip: 1 },
  slam:   { name: 'Quake Slam', damage: 13, range: 132, startup: 15, active: 5,  recovery: 24, hitstun: 22, blockstun: 14, knockback: 340, meter: 14, chip: 2 },
  charge: { name: 'Stone Charge', damage: 12, range: 150, startup: 12, active: 10, recovery: 20, hitstun: 20, blockstun: 13, knockback: 380, meter: 12, chip: 2 },
};

/**
 * Each fighter's kit: the three buttons map to different moves, so the match-up
 * plays differently on each side. `special` is a projectile for Kira and a
 * lunging charge for Bram; both cost 50 meter.
 */
export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'Ember Fox of the Lantern Isles',
    blurb: 'Fast paws, quicker temper. Her foxfire reaches where her fists cannot.',
    jab: 'jab',
    kick: 'sweep',
    heavy: 'jab',
    special: 'foxfire',
    walkSpeed: 330,
    jumpSpeed: 820,
    body: '#e8632c',
    dark: '#8f2f10',
    light: '#ffb347',
    accent: '#ffd23f',
    trim: '#fff3d6',
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'Stone Badger, Keeper of the Gate',
    blurb: 'Slow as a mountain, hits like one. His slam shakes the whole isle.',
    jab: 'jab',
    kick: 'heavy',
    heavy: 'slam',
    special: 'charge',
    walkSpeed: 250,
    jumpSpeed: 700,
    body: '#4d7a8a',
    dark: '#23414e',
    light: '#8fd0d8',
    accent: '#9fe870',
    trim: '#e8f4f0',
  },
};

export const SPECIALS = {
  foxfire: { name: 'Foxfire Bolt', damage: 11, speed: 620, size: 26, cost: 50, startup: 14, recovery: 18 },
  charge: { name: 'Stone Charge', damage: 12, speed: 640, cost: 50, startup: 12, recovery: 20 },
};

export const PALETTE = {
  skyTop: '#2b1e4f',
  skyMid: '#7a3b5e',
  skyLow: '#e8632c',
  sun: '#ffd23f',
  mountainFar: '#4a2a5e',
  mountainNear: '#33204a',
  gate: '#1d1428',
  lanternGlow: '#ffb347',
  floor: '#3a2a1e',
  floorTop: '#6b4a2f',
  floorLine: '#2a1d12',
  panel: 'rgba(16, 10, 26, 0.82)',
  text: '#fff3d6',
  muted: '#c9b8a8',
  healthFull: '#7ee081',
  healthMid: '#ffd23f',
  healthLow: '#ff5a4e',
  meter: '#57c8ff',
  ko: '#ff5a4e',
  spark: '#ffe066',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const DISPLAY_FONT = '"Arial Black", "Segoe UI", system-ui, sans-serif';

/** Where the match record is kept between visits (this browser only). */
export const RECORD_KEY = 'ember-clash.record';
