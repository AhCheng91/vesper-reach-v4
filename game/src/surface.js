// A rover expedition on a landed site: the terrain underfoot, the ore crystals
// scattered across it, the shard beacon standing in it, and the hazard that
// comes with staying too long.

import { SURFACE, TUNING, mulberry32, clamp } from './config.js';
import { distanceOfPoints } from './sector.js';

/**
 * Land on a site: build the expedition from the site's own seed, so the same
 * site always has the same ground, the same crystals and the same beacon.
 */
export function land(site, ship, seed) {
  const rng = mulberry32((seedOfSite(site.id) + (seed ?? 0)) >>> 0);
  const ground = buildTerrain(rng);

  // The crystals sit in even slots along the plain, with a clearing around the
  // rover's starting place, so the first drive in either direction finds one.
  const plainWidth = SURFACE.roamWidth * 2;
  const clearing = 70;
  const slots = [];
  const slotCount = SURFACE.crystalCount + 1;
  for (let i = 1; i < slotCount; i += 1) {
    slots.push((i / slotCount) * plainWidth);
  }
  // The slot nearest the middle is dropped: that is the rover's clearing.
  let middleSlot = 0;
  for (let i = 1; i < slots.length; i += 1) {
    if (Math.abs(slots[i] - SURFACE.roamWidth) < Math.abs(slots[middleSlot] - SURFACE.roamWidth)) middleSlot = i;
  }
  const chosen = slots.filter((_, i) => i !== middleSlot);

  const crystals = [];
  for (let i = 0; i < chosen.length; i += 1) {
    const x = chosen[i] + (rng() - 0.5) * 40;
    crystals.push({
      x,
      // The crystal stands on the ground: its base is at the profile.
      y: ground.heightAt(x) - 4 - rng() * 20,
      size: 11 + rng() * 12,
      lean: (rng() - 0.5) * 0.7,
      phase: rng() * Math.PI * 2,
      taken: false,
    });
  }

  const beaconX = Math.max(140, Math.min(plainWidth - 140, SURFACE.roamWidth + (rng() - 0.5) * 420));
  const beacon = {
    x: beaconX,
    y: ground.heightAt(beaconX) - 30 - rng() * 14,
    taken: false,
  };

  return {
    siteId: site.id,
    siteName: site.name,
    /** The ground profile: a height for every x across the plain. */
    ground,
    crystals,
    beacon,
    /** The rover: its position along the plain, its ground angle and its speed. */
    rover: {
      x: SURFACE.roamWidth,
      y: ground.heightAt(SURFACE.roamWidth) - 10,
      heading: 0,
      tilt: 0,
      speed: 0,
    },
    /** The hazard clock, counting down while the rover is on the ground. */
    hazard: SURFACE.hazardSeconds,
    /** What the hazard is called here: a storm, or radiation. */
    hazardName: hazardFor(site),
    /** How much ore the rover has collected this trip. */
    ore: 0,
    /** Whether the site is a trading post, where ore can be sold. */
    trade: site.id === 'orison',
    /** How long the expedition has been going. */
    time: 0,
  };
}

/** The hazard a site runs: a storm world burns, an ice moon radiates. */
export function hazardFor(site) {
  if (site.holds.includes('STORM')) return 'STORM';
  if (site.kind === 'moon' || site.kind === 'planet') return 'RADIATION';
  return 'STORM';
}

/** A site's own terrain seed: every site gets its own ground. */
function seedOfSite(siteId) {
  let hash = SURFACE.terrainSeed;
  for (let i = 0; i < siteId.length; i += 1) {
    hash = (hash * 31 + siteId.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/**
 * The terrain of a site: a rolling profile of ridges, built from the site's seed.
 * The plain is drawn as a ridge in the foreground, so the rover has a horizon.
 */
export function buildTerrain(rng) {
  const points = [];
  const steps = 64;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = t * (SURFACE.roamWidth * 2);
    const roll =
      Math.sin(t * 5.1 + rng() * 0.0001) * 16 +
      Math.sin(t * 11.3) * 9 +
      Math.sin(t * 23.7) * 4;
    points.push({ x, y: SURFACE.groundTop + 118 + roll + (rng() - 0.5) * 5 });
  }
  return {
    points,
    /** The height of the ground at an x, interpolated between the points. */
    heightAt(x) {
      const clamped = clamp(x, 0, SURFACE.roamWidth * 2);
      const t = (clamped / (SURFACE.roamWidth * 2)) * (points.length - 1);
      const i = Math.min(points.length - 2, Math.floor(t));
      const f = t - i;
      return points[i].y + (points[i + 1].y - points[i].y) * f;
    },
    /** The slope of the ground at an x: positive is downhill. */
    slopeAt(x) {
      const a = this.heightAt(x - 12);
      const b = this.heightAt(x + 12);
      return (a - b) / 24;
    },
  };
}

/**
 * Drive the rover: throttle and steering, with the ground's slope under the wheels.
 * The rover's heading is a ground angle: 0 points along the plain to the right,
 * positive points up the slope. Its wheels always sit on the profile.
 * Returns what happened, so the caller can log a pickup.
 */
export function driveRover(rover, intent, dt, ground) {
  if (intent.turn !== 0) {
    rover.heading = clamp(rover.heading + intent.turn * SURFACE.roverTurn * dt, -1.1, 1.1);
  }
  if (intent.thrust !== 0) {
    rover.speed += intent.thrust * SURFACE.roverSpeed * dt;
  } else {
    rover.speed *= Math.exp(-1.6 * dt);
  }

  // Uphill costs speed; downhill gives it back.
  const slope = ground.slopeAt(rover.x);
  rover.speed -= slope * SURFACE.slopeFactor * 90 * dt;
  rover.speed = clamp(rover.speed, -SURFACE.roverSpeed * 0.6, SURFACE.roverSpeed);

  const dx = Math.cos(rover.heading) * rover.speed * dt;
  rover.x = clamp(rover.x + dx, 40, SURFACE.roamWidth * 2 - 40);

  // The wheels follow the ground: the rover sits on the profile, tilted to the slope.
  const tilt = Math.atan(slope);
  rover.y = ground.heightAt(rover.x) - 10;
  rover.tilt = tilt;
  return { speed: rover.speed, x: rover.x, y: rover.y };
}

/**
 * The hazard clock: it runs down while the rover is on the ground and takes
 * hull with it. Returns the hull lost this step.
 */
export function tickHazard(expedition, dt) {
  expedition.time += dt;
  if (expedition.hazard <= 0) return 0;
  expedition.hazard = Math.max(0, expedition.hazard - dt);
  return SURFACE.hazardDrain * dt;
}

/**
 * Sample a crystal: either by driving over it or by clicking it within reach of the rover.
 * The rover drives along the ground, so "over" means close by in x; a click has to land on
 * the crystal itself and the rover has to be near enough to reach it.
 * Returns the ore gained, or 0 when there was nothing to take.
 */
export function sampleCrystal(expedition, targetX, targetY, onGround = false) {
  const rover = expedition.rover;
  for (const crystal of expedition.crystals) {
    if (crystal.taken) continue;
    const near = onGround
      ? Math.abs(crystal.x - targetX) <= SURFACE.sampleRange
      : distanceOfPoints(crystal.x, crystal.y, targetX, targetY) <= SURFACE.sampleRange;
    if (!near) continue;
    if (!onGround && distanceOfPoints(crystal.x, crystal.y, rover.x, rover.y) > SURFACE.sampleRange * 2.5) continue;
    crystal.taken = true;
    expedition.ore += SURFACE.sampleOre;
    return SURFACE.sampleOre;
  }
  return 0;
}

/**
 * Sample every crystal the rover's wheels have passed over between two positions.
 * A fixed step can be long or a frame slow, so the whole swept span is checked rather
 * than only the point the rover happens to stand on when the step ends.
 * Returns the ore gained.
 */
export function sweepSample(expedition, fromX, toX) {
  const lo = Math.min(fromX, toX) - SURFACE.sampleRange;
  const hi = Math.max(fromX, toX) + SURFACE.sampleRange;
  let gained = 0;
  for (const crystal of expedition.crystals) {
    if (crystal.taken) continue;
    if (crystal.x < lo || crystal.x > hi) continue;
    crystal.taken = true;
    expedition.ore += SURFACE.sampleOre;
    gained += SURFACE.sampleOre;
  }
  return gained;
}

/**
 * Take the shard beacon, if the rover has driven close enough to it.
 * Returns true when the beacon was taken.
 */
export function takeBeacon(expedition) {
  if (expedition.beacon.taken) return false;
  const rover = expedition.rover;
  if (Math.abs(expedition.beacon.x - rover.x) > SURFACE.sampleRange + 14) return false;
  expedition.beacon.taken = true;
  return true;
}

/**
 * Lift off: the cargo goes into the ship's hold, up to its capacity.
 * Returns what was loaded, and what had to be left behind.
 */
export function liftOff(expedition, ship) {
  const room = Math.max(0, TUNING.holdMax - ship.hold);
  const loaded = Math.min(room, expedition.ore);
  const left = expedition.ore - loaded;
  ship.hold += loaded;
  return { loaded, left, ore: expedition.ore };
}

/** Whether the hold cannot take any more: the rover has to go home. */
export function holdIsFull(ship) {
  return ship.hold >= TUNING.holdMax;
}

/** The ore a crystal is worth, as a short label for the log. */
export function oreLabel(ore) {
  return `${ore} ORE`;
}
