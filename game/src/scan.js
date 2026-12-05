// The survey pulse: a wavefront leaving the ship, and what it finds on the way.
// A scan is the only way to catalogue a site, so it is also the only way to
// learn what a site holds. A scan that finds nothing still answers.

import { TUNING, FIXED_STEP } from './config.js';
import { SITES, SITE_BY_ID, distanceOfPoints } from './sector.js';

/** A wavefront with nothing yet: an origin, a radius and the rings it will throw. */
export function createWavefront(ship) {
  return {
    x: ship.x,
    y: ship.y,
    age: 0,
    duration: TUNING.scanDuration,
    range: TUNING.scanRange,
    /** How far the wavefront has reached, in pixels. */
    radius: 0,
    /** The three rings the wavefront throws, from the inside out. */
    rings: [0, 0, 0],
    /** The ids the wavefront has already reached, so nothing is found twice. */
    reached: new Set(),
    /** The ids it has found, in the order it found them. */
    found: [],
  };
}

/**
 * Start a scan: it costs a little fuel and the scanner needs time to come back.
 * Returns the wavefront, or null when the scanner is not ready.
 */
export function startScan(ship) {
  if (!ship.scanReady || ship.fuel < TUNING.scanFuel) return null;
  ship.fuel = Math.max(0, ship.fuel - TUNING.scanFuel);
  ship.scanCooldown = TUNING.scanCooldown;
  ship.scanReady = false;
  return createWavefront(ship);
}

/**
 * One fixed step of a running wavefront: it grows, and its rings trail behind it.
 * Returns the sites the wavefront newly reached this step.
 */
export function stepScan(pulse, dt) {
  pulse.age = Math.min(pulse.duration, pulse.age + dt);
  pulse.radius = (pulse.age / pulse.duration) * pulse.range;
  pulse.rings = [0, 1, 2].map((i) => Math.max(0, pulse.radius - i * 46));
  return revealSites(pulse);
}

/**
 * Reveal the sites the wavefront has just passed: each becomes known, flares for a
 * moment, and gets a line in the discovery log saying what it holds.
 */
export function revealSites(pulse) {
  const caught = [];
  for (const site of SITES) {
    if (pulse.reached.has(site.id)) continue;
    if (distanceOfPoints(pulse.x, pulse.y, site.x, site.y) > pulse.radius) continue;
    pulse.reached.add(site.id);
    pulse.found.push(site.id);
    caught.push(site);
  }
  return caught;
}

/** Whether a wavefront has finished its travel. */
export function isWavefrontFinished(pulse) {
  return pulse.age >= pulse.duration;
}

/** The line the discovery log carries for a site the wavefront found. */
export function describeSite(site) {
  return `${site.name}: ${site.holds}.`;
}

/** Whether a site holds a beacon shard. */
export function holdsShard(site) {
  return site.holds.includes('RELIC SHARD');
}

/**
 * The shard-bearing site a scan found, if any: the shard the survey is after.
 * A site has to be close enough to have been caught by the wavefront to count.
 */
export function shardSiteIn(pulse) {
  for (const id of pulse.found) {
    const site = SITE_BY_ID.get(id);
    if (site && holdsShard(site)) return site;
  }
  return null;
}

/**
 * Run a scan for one whole pulse: fire it, let it travel, and report what it found.
 * This is what the game calls; it owns the log and the toast.
 */
export function runScan(game) {
  const wavefront = startScan(game.ship);
  if (!wavefront) {
    game.addLog('SIGNAL', 'The scanner is still cooling down.');
    game.toast('SCANNER COOLING DOWN');
    return;
  }
  game.pulse = wavefront;
  game.addLog('SIGNAL', 'Survey pulse away. Listening for the Deep to answer.');
}

/**
 * Advance the wavefront that is running, if any, and write what it found.
 * A pulse that finishes without finding anything still answers.
 */
export function advanceScan(game) {
  if (!game.pulse) return;
  const caught = stepScan(game.pulse, FIXED_STEP);
  for (const site of caught) {
    const fresh = !game.known.has(site.id);
    game.known.add(site.id);
    game.addLog('SCAN', describeSite(site));
    game.flareSites.push({ x: site.x, y: site.y, radius: site.radius, flareAge: 0 });
    if (fresh && holdsShard(site) && !game.shardKnown) {
      game.shardKnown = true;
      game.addLog('SIGNAL', `Beacon shard traced to ${site.name}. That is the one to reach for.`);
      game.toast(`SHARD TRACED · ${site.name.toUpperCase()}`);
    }
  }
  if (caught.length > 0) {
    game.toast(`SCAN COMPLETE · ${caught.length} SITE${caught.length === 1 ? '' : 'S'} FOUND`);
  }
  for (const flare of game.flareSites) flare.flareAge += FIXED_STEP;
  game.flareSites = game.flareSites.filter((flare) => flare.flareAge < 0.4);
  if (isWavefrontFinished(game.pulse)) {
    if (caught.length === 0 && game.pulse.found.length === 0) {
      game.addLog('SCAN', 'No new signatures. The Deep is quiet out here.');
      game.toast('SCAN COMPLETE · NO NEW SIGNATURES');
    }
    game.pulse = null;
  }
}
