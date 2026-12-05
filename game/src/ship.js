// The survey ship Vesper: flight with real inertia, a tank, a hull, a hold and a purse.

import { TUNING, clamp } from './config.js';

/** Where the survey ship starts: off Orison's shoulder, in the lower left of the sector. */
export const START_POSITION = { x: 300, y: 592 };

/** A ship with a full tank, a sound hull and an empty hold. */
export function createShip() {
  return {
    x: START_POSITION.x,
    y: START_POSITION.y,
    vx: 0,
    vy: 0,
    heading: -Math.PI / 3.1,
    thrust: 0,
    fuel: TUNING.fuelMax,
    hull: TUNING.hullMax,
    hold: 0,
    credits: TUNING.startCredits,
    shards: 0,
    targetId: null,
    jumpFuel: 0,
    distanceTravelled: 0,
    plume: 0,
    scanCooldown: 0,
    scanReady: true,
  };
}

/**
 * One fixed step of flight.
 *   intent.thrust  -1 (reverse), 0 (coast) or 1 (forward)
 *   intent.turn    -1 (left), 0 or 1 (right)
 * Returns what happened, so the caller can log it: { turned, thrust, fuelSpent, hit }
 */
export function stepShip(ship, intent, dt) {
  const events = { turned: 0, thrust: 0, fuelSpent: 0, hit: 0 };

  if (intent.turn !== 0) {
    const turn = TUNING.turnRate * intent.turn * dt;
    ship.heading += turn;
    events.turned = turn;
    const cost = Math.abs(turn) * TUNING.turnBurn;
    ship.fuel = Math.max(0, ship.fuel - cost);
    events.fuelSpent += cost;
  }

  if (intent.thrust !== 0 && ship.fuel > 0) {
    const power = intent.thrust > 0 ? TUNING.thrust : TUNING.reverseThrust;
    ship.vx += Math.cos(ship.heading) * power * dt;
    ship.vy += Math.sin(ship.heading) * power * dt;
    const burn = TUNING.burnRate * dt;
    ship.fuel = Math.max(0, ship.fuel - burn);
    events.fuelSpent += burn;
    events.thrust = intent.thrust;
  }

  // Drag: the Deep is thin, but not empty.
  const decay = Math.exp(-TUNING.drag * dt);
  ship.vx *= decay;
  ship.vy *= decay;

  const dx = ship.vx * dt;
  const dy = ship.vy * dt;
  ship.x += dx;
  ship.y += dy;
  ship.distanceTravelled += Math.hypot(dx, dy);

  // The hull rubs against the edge of the survey volume.
  const margin = 40;
  if (ship.x < margin) { ship.x = margin; events.hit = Math.max(events.hit, bounce(ship, 'x')); }
  if (ship.x > 1240) { ship.x = 1240; events.hit = Math.max(events.hit, bounce(ship, 'x')); }
  if (ship.y < margin) { ship.y = margin; events.hit = Math.max(events.hit, bounce(ship, 'y')); }
  if (ship.y > 680) { ship.y = 680; events.hit = Math.max(events.hit, bounce(ship, 'y')); }

  ship.plume += ((events.thrust !== 0 ? 1 : 0) - ship.plume) * Math.min(1, dt * 9);
  if (ship.scanCooldown > 0) {
    ship.scanCooldown = Math.max(0, ship.scanCooldown - dt);
    ship.scanReady = ship.scanCooldown <= 0;
  }
  return events;
}

/** The cost, in fuel, of a jump of the given length in AU. */
export function jumpFuelCost(au) {
  return au * TUNING.fuelPerAU;
}

/**
 * Bounce the ship off the edge of the survey volume.
 * Returns how hard the contact was, so the caller can take it out of the hull.
 */
function bounce(ship, axis) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (axis === 'x') ship.vx = -ship.vx * 0.35;
  else ship.vy = -ship.vy * 0.35;
  return Math.max(0, speed - TUNING.impactSpeed);
}

/** The fuel a course to a target has already committed, given the distance left in AU. */
export function committedFuel(distanceAu) {
  return distanceAu * TUNING.fuelPerAU;
}

/**
 * Commit the fuel of a course to a target.
 * The jump is paid for up front: the fuel leaves the tank when the course is plotted,
 * and the ship keeps that fuel out of the tank until it arrives.
 * Returns the fuel committed, or 0 when the tank cannot pay for it.
 */
export function plotCourse(ship, target, distanceAu) {
  if (!target) return 0;
  const cost = jumpFuelCost(distanceAu);
  if (cost > ship.fuel) return 0;
  ship.fuel -= cost;
  ship.jumpFuel = cost;
  ship.targetId = target.id;
  return cost;
}

/**
 * Settle the jump as the ship closes on its target: the fuel it did not use on the
 * way is returned to the tank, so a short flight is cheap and a long one is dear.
 * Returns the fuel returned.
 */
export function settleCourse(ship, distanceAu) {
  const stillOwed = committedFuel(distanceAu);
  const returned = Math.max(0, ship.jumpFuel - stillOwed);
  ship.fuel += returned;
  ship.jumpFuel = Math.max(0, stillOwed);
  return returned;
}

/** Give back the whole of an abandoned course. */
export function abandonCourse(ship) {
  const returned = ship.jumpFuel;
  ship.fuel += returned;
  ship.jumpFuel = 0;
  ship.targetId = null;
  return returned;
}

/** The fuel the tank holds, excluding what a course has already committed. */
export function freeFuel(ship) {
  return Math.max(0, ship.fuel - ship.jumpFuel);
}

/** The distance from the ship to a site, in pixels. */
export function distanceToSite(ship, site) {
  return Math.hypot(site.x - ship.x, site.y - ship.y);
}

/** The site the ship is in orbit of, if any. */
export function siteInOrbit(ship, sites) {
  for (const site of sites) {
    if (distanceToSite(ship, site) <= TUNING.orbitRadius) return site;
  }
  return null;
}

/**
 * The ship's cargo and purse. These are the operations Orison Waystation trades in:
 * the rover loads ore, the hold is sold for credits, and credits buy fuel and hull.
 */

/** Add ore to the hold, up to its capacity. Returns how much fitted. */
export function loadOre(ship, amount) {
  const room = Math.max(0, TUNING.holdMax - ship.hold);
  const loaded = Math.min(room, amount);
  ship.hold += loaded;
  return loaded;
}

/**
 * Sell ore for credits at Orison: the ore in the rover's basket, and whatever
 * is already in the hold. Returns the credits earned.
 */
export function sellOre(ship, basket = 0) {
  const units = Math.round(ship.hold + basket);
  const earned = units * TUNING.orePrice;
  ship.credits += earned;
  ship.hold = 0;
  return earned;
}

/** Buy fuel, up to the tank's capacity. Returns the fuel bought and the credits paid. */
export function buyFuel(ship, wanted) {
  const room = Math.max(0, TUNING.fuelMax - ship.fuel);
  const affordable = Math.floor(ship.credits / TUNING.fuelPrice);
  const amount = Math.min(room, wanted, affordable);
  const paid = amount * TUNING.fuelPrice;
  ship.fuel += amount;
  ship.credits -= paid;
  return { fuel: amount, paid };
}

/** Repair the hull, up to its limit. Returns the points repaired and the credits paid. */
export function repairHull(ship, wanted) {
  const room = Math.max(0, TUNING.hullMax - ship.hull);
  const affordable = Math.floor(ship.credits / TUNING.hullPrice);
  const amount = Math.min(room, wanted, affordable);
  const paid = Math.round(amount * TUNING.hullPrice);
  ship.hull += amount;
  ship.credits -= paid;
  return { hull: amount, paid };
}

/** Damage the hull, never below zero. */
export function damageHull(ship, amount) {
  ship.hull = clamp(ship.hull - amount, 0, TUNING.hullMax);
  return ship.hull;
}

/** Put a shard aboard. */
export function takeShard(ship) {
  ship.shards = Math.min(TUNING.shardsNeeded, ship.shards + 1);
  return ship.shards;
}

/** The score of a run: the purse plus a bounty for every shard. */
export function runScore(ship) {
  return Math.round(ship.credits + ship.shards * TUNING.shardBonus);
}
