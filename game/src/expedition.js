// The rules of a rover expedition: driving the ground, the hazard that bites
// while you stay, the crystals you sample, the trade desk at Orison, and the
// lift-off that puts the cargo in the hold.

import { TUNING } from './config.js';
import { land, driveRover, tickHazard, sampleCrystal, sweepSample, takeBeacon, liftOff } from './surface.js';
import { damageHull, sellOre, buyFuel, repairHull, takeShard, runScore } from './ship.js';
import { showToast } from './hud.js';

/** Put the ship down on a site and send the rover out. */
export function putDown(game, site) {
  game.expedition = land(site, game.ship, game.seed);
  game.screen = 'surface';
  game.landingSiteId = site.id;
  game.addLog('LANDING', `${site.name}: landing clamps down. The rover is out.`);
  game.toast(`LANDING · ${site.name.toUpperCase()}`);
}

/**
 * One fixed step of the expedition: the rover drives, the hazard bites, and the
 * cargo goes into the basket. E lifts off again.
 */
export function stepExpedition(game, intent, actions) {
  const expedition = game.expedition;
  const ship = game.ship;

  const rover = expedition.rover;
  const fromX = rover.x;
  driveRover(rover, intent, game.step, expedition.ground);

  // The hazard clock runs down and takes hull with it.
  const drain = tickHazard(expedition, game.step);
  if (drain > 0) {
    damageHull(ship, drain);
    if (expedition.hazard <= 0 && !expedition.warned) {
      expedition.warned = true;
      game.addLog('STORM', `${expedition.hazardName} over ${expedition.siteName}. The hull is going.`);
    }
  }

  // A crystal the wheels passed over on this step, or a click on one within reach.
  reportSample(game, sweepSample(expedition, fromX, rover.x));
  for (const click of intent.clicks) {
    reportSample(game, sampleCrystal(expedition, click.x, click.y, false));
  }
  if (takeBeacon(expedition)) {
    takeShard(ship);
    game.addLog('SAMPLE', `${expedition.siteName}: recovered shard ${ship.shards} of ${TUNING.shardsNeeded}.`);
    game.toast(`SHARD RECOVERED · ${ship.shards}/${TUNING.shardsNeeded}`);
  }

  if (expedition.trade) stepTrade(game, actions);
  if (actions.land) liftOffFrom(game);
}

/** Write the log line for a crystal the rover picked up. */
function reportSample(game, gained) {
  if (gained <= 0) return;
  game.addLog('SAMPLE', `Crystal sampled: ${gained} ore.`);
  game.toast(`SAMPLED · ${gained} ORE`);
}

/** The trade desk: ore for credits, credits for fuel and for hull. */
export function stepTrade(game, actions) {
  const ship = game.ship;
  const expedition = game.expedition;

  if (actions.tradeSell) {
    const basket = expedition.ore;
    const earned = sellOre(ship, basket);
    expedition.ore = 0;
    if (earned <= 0) {
      game.addLog('ALERT', 'Nothing to sell at Orison. The basket is empty.');
      game.toast('NOTHING TO SELL');
      return;
    }
    game.addLog('TRADE', `Ore sold to Orison: ${earned} credits.`);
    game.toast(`SOLD · ${earned} CR`);
  }
  if (actions.tradeFuel) {
    const { fuel, paid } = buyFuel(ship, 25);
    if (fuel <= 0) {
      game.addLog('ALERT', 'Orison cannot fill the tank: no credits, or it is already full.');
      game.toast('NO FUEL BOUGHT');
      return;
    }
    game.addLog('TRADE', `Fuel bought at Orison: ${Math.round(fuel)} units for ${paid} credits.`);
    game.toast(`FUEL BOUGHT · ${Math.round(fuel)}`);
  }
  if (actions.tradeRepair) {
    const { hull, paid } = repairHull(ship, 25);
    if (hull <= 0) {
      game.addLog('ALERT', 'Orison cannot mend the hull: no credits, or it is already sound.');
      game.toast('NO REPAIR BOUGHT');
      return;
    }
    game.addLog('TRADE', `Hull mended at Orison: ${Math.round(hull)} points for ${paid} credits.`);
    game.toast(`HULL MENDED · ${Math.round(hull)}`);
  }
}

/** Lift off: the cargo goes into the hold and the rover comes back aboard. */
export function liftOffFrom(game) {
  const expedition = game.expedition;
  const ship = game.ship;
  const { loaded, left, ore } = liftOff(expedition, ship);
  game.expedition = null;
  game.screen = 'sector';

  if (ore > 0) {
    game.addLog('LANDING', `Lift off from ${expedition.siteName} with ${Math.round(loaded)} ore aboard.`);
    if (left > 0) {
      game.addLog('ALERT', `The hold was full: ${Math.round(left)} ore had to be left in the dust.`);
    }
  } else {
    game.addLog('LANDING', `Lift off from ${expedition.siteName}. Nothing in the basket.`);
  }
  game.toast('LIFT OFF');
}

/** The ending: four shards seated, the gate answers, and the run is scored. */
export function wakeTheGate(game) {
  const ship = game.ship;
  game.screen = 'over';
  game.gateAwake = true;
  // The ship drifts back, small against the thing it has just woken.
  ship.vx = 0;
  ship.vy = 0;
  game.score = runScore(ship);
  if (game.score > game.best) {
    game.best = game.score;
    game.writeBest(game.score);
  }
  game.addLog('SIGNAL', 'GATE · four shards seated — the Tessaly Deep answers.');
  game.addLog('TRADE', `Run scored ${game.score} credits. Best ${game.best}.`);
  game.toast('THE GATE IS AWAKE');
}

/** The toast the game shows, when the module needs one directly. */
export function say(game, message) {
  showToast(game.hud, message);
}
