// The rules of the run: the game's state, the screens it moves between, and what
// happens on each fixed step. main.js owns the boot and the loop.

import { FIXED_STEP, TUNING, PALETTE, mulberry32 } from './config.js';
import { SITES, SITE_BY_ID, START_SITE_ID, siteIdForNumber, distanceOfPoints } from './sector.js';
import { createShip, stepShip, distanceToSite, damageHull, plotCourse, abandonCourse, settleCourse, siteInOrbit as shipSiteInOrbit } from './ship.js';
import { runScan, advanceScan } from './scan.js';
import { stepExpedition, putDown, wakeTheGate } from './expedition.js';
import { showToast, setTitleVisible, setChartVisible } from './hud.js';
import { buildBackdrop } from './render-backdrop.js';
import { addTrailPuff } from './render-ship.js';
import { readBestScore, writeBestScore } from './score.js';

/** The whole game: state, screen, backdrop and the log. */
export function createGame(seed) {
  const rng = mulberry32(seed);
  const game = {
    seed,
    rng,
    screen: 'title',
    ship: createShip(),
    backdrop: buildBackdrop(rng),
    known: new Set([START_SITE_ID]),
    log: [],
    time: 0,
    trail: [],
    chartOpen: false,
    /** The scan wavefront, when one is running. */
    pulse: null,
    /** The sites a wavefront has just passed, and how long each has been flaring. */
    flareSites: [],
    /** The expedition on the ground, when the rover is out. */
    expedition: null,
    /** The site the ship last put down on, if any. */
    landingSiteId: null,
    /** True once a scan has traced a beacon shard to a site. */
    shardKnown: false,
    /** True once the gate has been woken, for the ending. */
    gateAwake: false,
    /** True while the title screen is up: the sector drifts behind, unlabelled. */
    titleMode: true,
    /** The score of the last run, and the best this machine has seen. */
    score: 0,
    best: readBestScore(),
    hud: null,
    /** How a module writes to the log and the toast, wired up here. */
    addLog: () => {},
    toast: () => {},
    /** The length of one fixed step, for the modules that need it. */
    step: FIXED_STEP,
    /** How a module keeps the best score. */
    writeBest: () => {},
  };
  game.addLog = (tag, text, find) => addLog(game, tag, text, find);
  game.toast = (message) => showToast(game.hud, message);
  game.writeBest = (score) => writeBestScore(score);
  return game;
}

/** Add a line to the discovery log. */
export function addLog(game, tag, text, find) {
  game.log.unshift({ time: game.time, tag, text, find: find ?? null });
  if (game.log.length > 40) game.log.pop();
}

/** One fixed step of the world: the input, the flight, and the screen's own rules. */
export function stepWorld(game, read) {
  const { intent, actions } = read;
  const ship = game.ship;

  if (actions.restart && game.screen !== 'title') {
    restart(game);
    return;
  }

  if (game.screen === 'title') {
    if (actions.start) {
      game.screen = 'sector';
      game.titleMode = false;
      setTitleVisible(game.hud, false);
      addLog(game, 'SIGNAL', 'Survey 07 away from Orison. The Tessaly Deep is quiet.');
      showToast(game.hud, 'LAUNCH CONFIRMED · SURVEY 07');
    }
    game.time += FIXED_STEP;
    return;
  }

  if (game.screen === 'over') {
    if (actions.dismiss) restart(game);
    game.time += FIXED_STEP;
    return;
  }

  if (game.screen === 'surface') {
    stepExpedition(game, intent, actions);
    return;
  }

  // A course may be set at any time, by number or by clicking a site.
  if (actions.targetNumber !== null) {
    const id = siteIdForNumber(actions.targetNumber);
    if (id) setTargetById(game, id);
  }
  for (const click of intent.clicks) {
    const hit = siteAtClick(click.x, click.y);
    if (hit) setTargetById(game, hit.id);
  }

  if (game.screen === 'sector' || game.screen === 'gate') {
    const events = stepShip(ship, intent, FIXED_STEP);
    game.time += FIXED_STEP;
    addTrailPuff(game);
    settleCourseToTarget(game);
    checkArrival(game);
    if (events.hit > 0) {
      const damage = events.hit * TUNING.impactDamage;
      damageHull(ship, damage);
      addLog(game, 'ALERT', `Hull scraped the survey boundary. ${Math.round(damage)} points gone.`);
    }
    if (actions.scan) runScan(game);
    advanceScan(game);
    stepLanding(game, actions);
  }

  if (actions.chart) {
    game.chartOpen = !game.chartOpen;
    setChartVisible(game.hud, game.chartOpen, chartState(game));
  }
}

/** Restart the run, keeping the same game object and the same hud. */
export function restart(game) {
  const best = Math.max(game.best, game.score);
  const fresh = createGame(game.seed);
  fresh.hud = game.hud;
  fresh.screen = 'sector';
  fresh.best = best;
  setTitleVisible(fresh.hud, false);
  setChartVisible(fresh.hud, false);
  addLog(fresh, 'SIGNAL', 'Survey 07 away from Orison. The Tessaly Deep is quiet.');
  Object.assign(game, fresh);
  return game;
}

/** Plot a course to a site, paying the fuel the jump will cost. */
export function setTargetById(game, id) {
  const site = SITE_BY_ID.get(id);
  if (!site) return;
  const ship = game.ship;
  const previous = ship.targetId;

  if (previous === id) {
    addLog(game, 'SIGNAL', `Course held on ${site.name}. Range ${courseRange(game, site).toFixed(1)} AU.`);
    showToast(game.hud, `COURSE HELD · ${site.name.toUpperCase()}`);
    return;
  }

  // Whatever the old course had committed goes back into the tank first.
  if (previous) {
    const back = abandonCourse(ship);
    if (back > 0) addLog(game, 'SIGNAL', `Course dropped; ${back.toFixed(1)} fuel returned to the tank.`);
  }

  const au = courseRange(game, site);
  const cost = plotCourse(ship, site, au);
  if (cost === 0) {
    addLog(game, 'ALERT', `Not enough fuel for ${site.name}: ${Math.round(au * TUNING.fuelPerAU)} needed.`);
    showToast(game.hud, 'INSUFFICIENT FUEL');
    return;
  }
  addLog(game, 'SIGNAL', `Course plotted for ${site.name}. Range ${au.toFixed(1)} AU, fuel ${Math.round(cost)}.`);
  showToast(game.hud, `COURSE PLOTTED · ${site.name.toUpperCase()}`);
}

/** The range from the ship to a site, in AU. */
export function courseRange(game, site) {
  const ship = game.ship;
  return distanceOfPoints(ship.x, ship.y, site.x, site.y) / TUNING.auPixels;
}

/** Settle the jump as the ship closes on its target, returning the unused fuel. */
export function settleCourseToTarget(game) {
  const ship = game.ship;
  if (!ship.targetId) return 0;
  const site = SITE_BY_ID.get(ship.targetId);
  if (!site) return 0;
  const au = courseRange(game, site);
  if (au < 0.15) {
    const back = settleCourse(ship, 0);
    ship.targetId = null;
    return back;
  }
  return settleCourse(ship, au);
}

/** The site under a click, if any. */
export function siteAtClick(x, y) {
  for (const site of SITES) {
    if (distanceOfPoints(x, y, site.x, site.y) <= site.radius + 18) return site;
  }
  return null;
}

/** What happens when the ship comes within orbit of a site. */
export function checkArrival(game) {
  const ship = game.ship;
  for (const site of SITES) {
    if (distanceToSite(ship, site) > TUNING.orbitRadius) continue;
    if (!game.known.has(site.id)) {
      game.known.add(site.id);
      addLog(game, 'SCAN', `${site.name} sighted. ${site.holds}.`);
    }
    if (site.id === 'gate' && game.screen !== 'gate') {
      game.screen = 'gate';
      addLog(game, 'SIGNAL', 'The Gate stands broken and waiting. Four shards will seat it.');
    }
  }
}

/** The site the ship is in orbit of, if any. */
export function siteInOrbit(game) {
  return shipSiteInOrbit(game.ship, SITES);
}

/**
 * The landing: with a site in orbit, E puts the ship down on it and the rover goes
 * out. At the Gate, with four shards aboard, E wakes the gate instead.
 */
export function stepLanding(game, actions) {
  if (!actions.land) return;
  const site = siteInOrbit(game);
  if (!site) {
    addLog(game, 'ALERT', 'No site in orbit. Close on one before you can put down.');
    showToast(game.hud, 'NO SITE IN ORBIT');
    return;
  }
  if (site.id === 'gate') {
    if (game.ship.shards >= TUNING.shardsNeeded) {
      wakeTheGate(game);
      return;
    }
    addLog(game, 'ALERT', `The Gate needs four shards. You carry ${game.ship.shards}.`);
    showToast(game.hud, `THE GATE NEEDS ${TUNING.shardsNeeded} SHARDS`);
    return;
  }
  putDown(game, site);
}

/** The chart's data. */
export function chartState(game) {
  return { known: game.known, targetId: game.ship.targetId, ship: game.ship };
}
