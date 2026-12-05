// VESPER REACH — palette, tuning, layout and the deterministic random source.
// Everything the rest of the game measures comes from here, so the tuning of the
// Tessaly Deep can be read in one place.

/** The palette the brief fixes. */
export const PALETTE = {
  spaceDeep: '#05070f',
  nebulaViolet: '#2a1b4d',
  nebulaTeal: '#0d3b45',
  starlight: '#dfe9ff',
  planetOchre: '#c8843c',
  planetRim: '#5ff0ff',
  ice: '#9fd8ff',
  crystal: '#58ffd0',
  amber: '#ffb347',
  alert: '#ff6b6b',
  panel: '#0a1220cc',
  panelEdge: '#2b4a66',
  ink: '#e8f2ff',
  muted: '#7f93ad',
};

/** The stage, in CSS pixels. The canvas is scaled to the window; the layout never changes. */
export const STAGE = { width: 1280, height: 720 };

/** Where the HUD parts sit, in stage pixels. The DOM matches these numbers. */
export const LAYOUT = {
  shipPanel: { x: 24, y: 96, w: 268, h: 336 },
  logPanel: { x: 964, y: 96, w: 292, h: 430 },
  hintBarY: 664,
  brandX: 24,
  brandY: 20,
  clockRight: 24,
  clockY: 22,
  missionTop: 18,
  /** The chart overlay's canvas. */
  chart: { width: 900, height: 520 },
};

/** Flight and cargo tuning. */
export const TUNING = {
  /** Acceleration of the main engine, in stage pixels per second squared. */
  thrust: 132,
  /** Reverse thrust, a little weaker than forward. */
  reverseThrust: 86,
  /** How fast the hull loses speed on its own, per second (a fraction of the velocity). */
  drag: 0.16,
  /** Turning, in radians per second. */
  turnRate: 1.75,
  /** Fuel burnt per second of full thrust. */
  burnRate: 3.1,
  /** Extra fuel burnt per radian turned, so aiming a course costs something. */
  turnBurn: 0.28,
  /** Fuel burnt per AU of jump distance when the route is plotted. */
  fuelPerAU: 3.4,
  /** The tank. */
  fuelMax: 100,
  /** The hull. */
  hullMax: 100,
  /** Cargo the hold takes, in ore units. */
  holdMax: 60,
  /** Shards the gate needs. */
  shardsNeeded: 4,
  /** Score for a shard at the end of a run. */
  shardBonus: 250,
  /** Credits an ore unit is worth at Orison. */
  orePrice: 20,
  /** Credits a full tank of fuel costs. */
  fuelPrice: 60,
  /** Credits a hull repair point costs. */
  hullPrice: 12,
  /** The survey ship's starting purse. */
  startCredits: 1250,
  /** Fuel a scan costs. */
  scanFuel: 4,
  /** Seconds a scan takes to come back around. */
  scanCooldown: 6,
  /** How far a scan wavefront travels, in stage pixels. */
  scanRange: 900,
  /** Seconds the scan wavefront takes to reach its full range. */
  scanDuration: 2.4,
  /** How close the ship must be to a site to orbit it, in stage pixels. */
  orbitRadius: 132,
  /** Speed above which the hull takes damage on a hard contact. */
  impactSpeed: 190,
  /** Hull lost per unit of impact speed over the limit. */
  impactDamage: 0.5,
  /** The furthest apart two sites may sit, in stage pixels, and still be one AU apart. */
  auPixels: 150,
};

/** The rover's expedition on a site's surface. */
export const SURFACE = {
  /** How fast the rover drives, in pixels per second. */
  roverSpeed: 165,
  /** How fast the rover turns, in radians per second. */
  roverTurn: 2.6,
  /** How much the rover slows going uphill, and speeds up going down. */
  slopeFactor: 1.5,
  /** How close the rover must be to a crystal to sample it. */
  sampleRange: 34,
  /** How much one crystal is worth of ore. */
  sampleOre: 8,
  /** How many crystals a site has. */
  crystalCount: 7,
  /** The hazard clock, in seconds, before the storm or the radiation bites. */
  hazardSeconds: 40,
  /** How much hull the hazard takes per second. */
  hazardDrain: 0.9,
  /** The ground the rover drives on: from the horizon down to the bottom of the frame. */
  groundTop: 372,
  groundBottom: 720,
  /** How far the rover may drive from the middle of the ground. */
  roamWidth: 500,
  roamHeight: 120,
  /** The seed the terrain of each site is built from. */
  terrainSeed: 7919,
};

/** The fixed simulation step: 60 Hz. */
export const FIXED_STEP = 1 / 60;

/** How many fixed steps a single animation frame may run before the loop gives up catching up. */
export const MAX_STEPS_PER_FRAME = 5;

/**
 * A seeded PRNG (mulberry32): the same seed gives the same stream, forever.
 * Stars, dust, terrain and every jitter come from one of these, so a run can be replayed.
 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number in [lo, hi) from a PRNG. */
export function between(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

/** The seed the page was asked for, from `?seed=`; 1 when it says nothing. */
export function seedFromLocation(search) {
  const raw = new URLSearchParams(search).get('seed');
  const value = Number.parseInt(raw ?? '', 10);
  return Number.isFinite(value) ? value : 1;
}

/** Clamp a number into a range. */
export function clamp(value, lo, hi) {
  return value < lo ? lo : value > hi ? hi : value;
}

/** The shortest distance between two angles, in radians. */
export function angleDelta(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Format a clock of seconds as HH:MM:SS. */
export function formatClock(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/** Format a clock of seconds as MM:SS, for the hazard clock. */
export function formatCountdown(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(m)}:${pad(s)}`;
}

/** Format a number with a thousands separator. */
export function formatNumber(value) {
  return Math.round(value).toLocaleString('en-US');
}
