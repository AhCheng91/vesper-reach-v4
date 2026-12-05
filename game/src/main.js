// VESPER REACH — boot, the fixed-step loop, and the drawing of the two views.
// The rules live in game-state.js; this file wires the page to them, and stages a
// screenshot scene instead of the title screen when ?shot= names one.

import { STAGE, FIXED_STEP, MAX_STEPS_PER_FRAME, PALETTE, seedFromLocation } from './config.js';
import { SITES, SITE_BY_ID } from './sector.js';
import { stepShip } from './ship.js';
import { createInput, bindInput, readInput } from './input.js';
import { createGame, stepWorld, checkArrival, chartState, siteInOrbit } from './game-state.js';
import { addTrailPuff } from './render-ship.js';
import { createHud, writeShipPanel, writeMission, writeClock, setTitleVisible, setChartVisible, fitStage, writeSurfacePanel, writeTradePanel, hideSurfacePanel, writeScorePanel, hideScorePanel, writeHintKeys } from './hud.js';
import { writeLog } from './hud-log.js';
import { writeSiteChips } from './hud-chips.js';
import { drawNebula, drawStars, drawMotes } from './render-backdrop.js';
import { drawOrbitArcs, drawRoute, drawSectorPlate, drawSites, drawShipAndTrail } from './render-space.js';
import { drawScanPulse } from './render-scan.js';
import { drawSky, drawRidges, drawGround, drawSurfaceDust } from './render-surface.js';
import { drawCrystals, drawBeacon, drawRover, drawSurfacePlate } from './render-rover.js';
import { startShot, SHOT_NAMES, paintShotOverlay } from './shots.js';

/** Boot the game: wire the canvas, the input and the loop. */
export function boot() {
  const canvas = document.getElementById('scene');
  const context = canvas.getContext('2d');
  const hud = createHud();
  const input = createInput();

  const seed = seedFromLocation(window.location.search);
  const game = createGame(seed);
  game.hud = hud;

  fitStage(hud);
  setTitleVisible(hud, true);
  window.addEventListener('resize', () => fitStage(hud));
  resizeCanvas(canvas);
  bindInput(input, canvas, STAGE);

  window.__hud = () => ({
    screen: game.screen,
    fuel: Math.round(game.ship.fuel),
    hull: Math.round(game.ship.hull),
    hold: Math.round(game.ship.hold),
    credits: Math.round(game.ship.credits),
    shards: game.ship.shards,
    target: game.ship.targetId,
    logCount: game.log.length,
    time: Math.round(game.time),
  });
  window.__selftest = () => runSelfTest(game);
  window.__game = game;

  const render = () => {
    draw(game, context);
    if (game.shotOverlay) paintShotOverlay(game.shotOverlay, game, context);
    writeHud(game, hud);
  };

  let shotMode = false;
  const requested = new URLSearchParams(window.location.search).get('shot');
  if (requested && SHOT_NAMES.includes(requested)) {
    shotMode = true;
    startShot(requested, game, context, hud, render);
  }

  let last = performance.now();
  let accumulator = 0;

  const frame = (now) => {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (!shotMode) {
      accumulator += elapsed;
      let steps = 0;
      while (accumulator >= FIXED_STEP && steps < MAX_STEPS_PER_FRAME) {
        stepWorld(game, readInput(input));
        accumulator -= FIXED_STEP;
        steps += 1;
      }
      if (steps === MAX_STEPS_PER_FRAME) accumulator = 0;
    }
    try {
      render();
    } catch (error) {
      // A drawing fault must not stop the simulation: report it and keep the loop alive.
      if (!window.__hudError) {
        window.__hudError = String((error && error.message) || error);
        console.error('draw failed', error);
      }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  return game;
}

/** Draw whichever view the game is in. */
export function draw(game, ctx) {
  if (game.screen === 'surface') drawSurface(game, ctx);
  else drawSector(game, ctx);
}

/** Draw the sector: the deep, the sites, the route and the ship. */
export function drawSector(game, ctx) {
  const ship = game.ship;
  const time = game.time;

  ctx.fillStyle = PALETTE.spaceDeep;
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);

  drawNebula(ctx, game.backdrop, time);
  drawStars(ctx, game.backdrop, time);
  drawMotes(ctx, game.backdrop, time);
  drawOrbitArcs(ctx, game.known);

  const target = ship.targetId ? SITE_BY_ID.get(ship.targetId) : null;
  drawSites(ctx, game.backdrop, SITES, time, game.known, ship.targetId, !game.titleMode, game.gateAwake);

  if (target && !game.titleMode) drawRoute(ctx, ship, target, time);
  drawScanPulse(ctx, game.pulse, game.flareSites);
  drawShipAndTrail(ctx, ship, game.trail, time);
  if (!game.titleMode) drawSectorPlate(ctx, time);
}

/** Draw the surface: the sky, the ridges, the ground and the rover on it. */
export function drawSurface(game, ctx) {
  const expedition = game.expedition;
  const time = game.time;
  const site = SITE_BY_ID.get(expedition.siteId);

  ctx.fillStyle = PALETTE.spaceDeep;
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);

  drawSky(ctx, game.sunX ?? 300);
  drawRidges(ctx, time);
  drawGround(ctx, expedition.ground, site ? site.colour : PALETTE.planetOchre);
  drawSurfaceDust(ctx, time);
  drawCrystals(ctx, expedition, time);
  drawBeacon(ctx, expedition, time);
  drawRover(ctx, expedition, time);
  drawSurfacePlate(ctx, expedition);
}

/** Write the whole HUD from the game state. */
export function writeHud(game, hud) {
  writeShipPanel(hud, game.ship);
  const target = game.ship.targetId ? SITE_BY_ID.get(game.ship.targetId) : null;
  const orbit = game.screen === 'surface' ? null : siteInOrbit(game);
  writeMission(hud, target, game.ship, orbit, game.screen === 'surface' ? game.expedition : null);
  writeLog(hud, game.log);
  writeSiteChips(hud, game.ship.targetId);
  writeHintKeys(hud, game.screen, game.expedition);
  if (game.chartOpen) setChartVisible(hud, true, chartState(game));

  if (game.screen === 'surface' && game.expedition) {
    writeSurfacePanel(hud, game.expedition, game.ship);
    writeTradePanel(hud, game.expedition, game.ship);
    writeClock(hud, game.time, `ON FOOT · ${game.expedition.siteName.toUpperCase()}`, game.expedition.hazard, game.expedition.hazardName);
  } else {
    hideSurfacePanel(hud);
    writeClock(hud, game.time, clockStatus(game, orbit), null);
  }

  if (game.screen === 'over') writeScorePanel(hud, game.score, game.best);
  else hideScorePanel(hud);
}

/** What the clock line says about where the ship is. */
function clockStatus(game, orbit) {
  if (game.screen === 'over') return `SCORE ${game.score} · BEST ${game.best}`;
  if (game.gateAwake) return 'GATE AWAKE · THE DEEP ANSWERS';
  if (orbit) return `IN ORBIT · ${orbit.name.toUpperCase()}`;
  if (game.landingSiteId) {
    const site = SITE_BY_ID.get(game.landingSiteId);
    if (site) return `LANDED · ${site.name.toUpperCase()}`;
  }
  return 'SECTOR CLEAR · DEEP QUIET';
}

/** Resize the canvas for the device pixel ratio and set its transform. */
export function resizeCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(STAGE.width * dpr);
  canvas.height = Math.round(STAGE.height * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

/** Run 120 fixed steps of the real loop and report any exception. */
export function runSelfTest(game) {
  const errors = [];
  const target = game.ship.targetId;
  const fuel = game.ship.fuel;
  for (let i = 0; i < 120; i += 1) {
    try {
      const intent = { thrust: i % 30 < 20 ? 1 : 0, turn: i % 40 < 20 ? 1 : -1, clicks: [] };
      stepShip(game.ship, intent, FIXED_STEP);
      game.time += FIXED_STEP;
      addTrailPuff(game);
      checkArrival(game);
    } catch (error) {
      errors.push(String((error && error.message) || error));
    }
  }
  game.ship.targetId = target;
  game.ship.fuel = fuel;
  return { ok: errors.length === 0, errors };
}

boot();
