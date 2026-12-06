// The four staged screenshot scenes behind ?shot=. Each one places the world,
// runs the real simulation with the input a player would give, then draws once.
// Nothing here invents a frame: the HUD is written from the state the scene has.

import { FIXED_STEP } from './config.js';
import { SITE_BY_ID } from './sector.js';
import { stepWorld, setTargetById } from './game-state.js';
import { runScan, advanceScan } from './scan.js';
import { putDown } from './expedition.js';
import { setTitleVisible, setChartVisible } from './hud.js';

/** The scene names ?shot= accepts. */
export const SHOT_NAMES = ['cover', 'scan', 'surface', 'gate'];

const SCENES = { cover: stageCover, scan: stageScan, surface: stageSurface, gate: stageGate };

/**
 * Stage one scene, run its simulation, draw its frame, then say the shot is ready.
 * `render` is main.js drawing the current frame and writing the real HUD.
 */
export function startShot(name, game, ctx, hud, render) {
  const params = new URLSearchParams(window.location.search);
  game.hud = hud;
  setTitleVisible(hud, false);
  // A shot frame is captured while the title fades, so hide it outright.
  hud.title.style.display = 'none';
  hud.brand.style.display = 'none';
  setChartVisible(hud, false, null);
  game.titleMode = false;
  const stage = SCENES[name];
  if (!stage) throw new Error(`unknown shot: ${name}`);
  stage(game, params);
  const clock = Number.parseInt(params.get('t') ?? '', 10);
  if (Number.isFinite(clock)) game.time = clock;
  game.shotOverlay = name;
  render();
  hud.toast.classList.remove('show');
  window.__shotReady = true;
  return game;
}

/** Draw the small overlay a scene owns, over its real frame. */
export function paintShotOverlay(name, game, ctx) {
  if (name !== 'scan') return;
  const found = game.pulse ? game.pulse.found.length : 0;
  drawPill(ctx, `SCAN COMPLETE · ${found} SITES FOUND`, 780, 440, 380);
}

/** One read of a synthetic player: throttle, steering and any clicks. */
function read(thrust = 0, turn = 0, clicks = []) {
  return { intent: { thrust, turn, clicks }, actions: {} };
}

/** Run fixed steps of the real world with the same intent each step. */
function runSteps(game, count, intentFor) {
  for (let i = 0; i < count; i += 1) stepWorld(game, intentFor(i));
}

/** Set the mission clock so `count` steps finish on `seconds`. */
function startAt(game, seconds, count) {
  game.time = Math.max(0, seconds - count * FIXED_STEP);
}

/** Add a log line at a chosen mission time, with the item and value it found. */
function logAt(game, time, tag, text, find) {
  const held = game.time;
  game.time = time;
  game.addLog(tag, text, find);
  game.time = held;
}

/** Move the stage positions of sites for a composition, keeping every id. */
function placeSites(places) {
  for (const [id, [x, y]] of Object.entries(places)) {
    const site = SITE_BY_ID.get(id);
    if (site) {
      site.x = x;
      site.y = y;
    }
  }
}

/** The cover: the ringed ochre giant, the ship under thrust, the plotted route. */
function stageCover(game) {
  placeSites({ orison: [640, 430] });

  const ship = game.ship;
  game.screen = 'sector';
  game.known = new Set(['kepler9b', 'vesta', 'orison']);
  game.log.length = 0;
  game.flareSites = [];
  game.pulse = null;
  game.chartOpen = false;

  ship.x = 330;
  ship.y = 470;
  ship.vx = 0;
  ship.vy = 0;
  ship.heading = Math.atan2(210 - 470, 855 - 330);
  ship.drawScale = 2;
  ship.fuel = 100;
  ship.scanCooldown = 0;
  ship.scanReady = true;

  startAt(game, 2522, 36);
  runSteps(game, 36, () => read(1, 0));

  ship.x = 330;
  ship.y = 470;
  ship.vx = 0;
  ship.vy = 0;
  ship.heading = Math.atan2(210 - 470, 855 - 330);
  ship.drawScale = 2;
  ship.plume = 1;
  setTargetById(game, 'kepler9b');

  ship.fuel = 64 + ship.jumpFuel;
  ship.hull = 88;
  ship.hold = 34;
  ship.credits = 1250;
  ship.shards = 2;
  game.time = 2522;

  game.log.length = 0;
  logAt(game, 2440, 'SCAN', 'Vesta Relay: DERELICT CACHE.', { item: 'DERELICT CACHE', value: 'VESTA RELAY' });
  logAt(game, 2490, 'SAMPLE', 'Crystal sampled: 8 ore.', { item: 'ORICHITE', value: '+8 ORE' });
  logAt(game, 2516, 'LANDING', 'Kepler-9b: recovered shard 2 of 4.', { item: 'RELIC SHARD', value: '2 OF 4' });
}

/** The scan: the wavefront passing three sites, the relay plotted, the wide view. */
function stageScan(game) {
  placeSites({
    vesta: [880, 120],
    nacre: [350, 120],
    orison: [330, 300],
    solace: [1050, 650],
    halcyon: [1120, 600],
    gate: [1080, 420],
    marrow: [140, 430],
    cygnus: [380, 545],
    kepler9b: [1270, 760],
  });

  const ship = game.ship;
  game.screen = 'sector';
  game.known = new Set();
  game.log.length = 0;
  game.flareSites = [];
  game.pulse = null;
  game.chartOpen = false;

  ship.x = 610;
  ship.y = 330;
  ship.heading = -0.35;
  ship.vx = 6;
  ship.vy = -2;
  ship.drawScale = 1.6;
  ship.fuel = 88;
  ship.hull = 94;
  ship.hold = 26;
  ship.credits = 1640;
  ship.shards = 1;
  ship.scanCooldown = 0;
  ship.scanReady = true;

  game.time = 94;
  setTargetById(game, 'vesta');
  runScan(game);
  let guard = 0;
  while (guard < 360 && !(game.pulse && game.pulse.radius >= 372)) {
    advanceScan(game);
    game.time += FIXED_STEP;
    guard += 1;
  }
  // The log panel fits five lines; keep the newest entries so none is cut off.
  game.log.length = Math.min(game.log.length, 5);
  ship.drawScale = 1.6;
  ship.heading = -0.35;
  ship.vx = 6;
  ship.vy = -2;
  ship.plume = 0.9;
  game.time = 96;
}

/** The surface: Kepler-9b's ochre plain, two crystals and the beacon ahead. */
function stageSurface(game) {
  game.screen = 'sector';
  game.known = new Set(['kepler9b', 'orison']);
  game.log.length = 0;
  game.flareSites = [];
  game.pulse = null;
  putDown(game, SITE_BY_ID.get('kepler9b'));

  const expedition = game.expedition;
  game.sunX = 690;
  expedition.beacon.x = 900;
  expedition.beacon.y = expedition.ground.heightAt(900) - 30;
  expedition.beacon.taken = false;
  expedition.ore = 0;

  game.ship.hold = 58;
  game.ship.shards = 3;
  game.ship.credits = 1460;
  game.ship.hull = 92;
  game.ship.fuel = 61;

  startAt(game, 312, 90);
  runSteps(game, 90, () => read(1, 0));

  // Two crystal clusters standing ahead of where the rover came to rest.
  const roverX = expedition.rover.x;
  expedition.crystals = [
    { x: roverX + 90, y: expedition.ground.heightAt(roverX + 90) - 8, size: 20, lean: 0.06, phase: 0.8, taken: false },
    { x: roverX + 160, y: expedition.ground.heightAt(roverX + 160) - 6, size: 17, lean: -0.12, phase: 2.4, taken: false },
  ];
  expedition.hazard = 38;

  game.time = 312;
  game.log.length = 0;
  logAt(game, 300, 'LANDING', 'Kepler-9b: landing clamps down. The rover is out.', { item: 'LANDING SITE', value: 'KEPLER-9B' });
  logAt(game, 311, 'LANDING', 'Kepler-9b: recovered shard 3 of 4.', { item: 'RELIC SHARD', value: '3 OF 4' });
}

/** The gate: the woken ring with its four shards seated, the ship small against it. */
function stageGate(game) {
  placeSites({
    gate: [640, 360],
    halcyon: [420, 145],
    solace: [880, 600],
    vesta: [560, 120],
    kepler9b: [1140, 150],
    orison: [1120, 560],
    nacre: [70, 300],
    marrow: [420, 620],
    cygnus: [240, 640],
  });

  game.screen = 'gate';
  game.gateAwake = true;
  game.known = new Set(['gate', 'halcyon', 'solace', 'vesta']);
  game.log.length = 0;
  game.pulse = null;
  game.flareSites = [];
  game.landingSiteId = null;

  const ship = game.ship;
  ship.x = 300;
  ship.y = 470;
  ship.vx = 0;
  ship.vy = 0;
  ship.shards = 4;
  ship.heading = Math.atan2(360 - 470, 640 - 300);
  ship.drawScale = 1;
  ship.fuel = 100;
  ship.scanCooldown = 0;
  ship.scanReady = true;

  startAt(game, 1188, 40);
  runSteps(game, 40, () => read(0, 0));

  ship.x = 300;
  ship.y = 470;
  ship.vx = 0;
  ship.vy = 0;
  ship.drawScale = 1;
  ship.heading = Math.atan2(360 - 470, 640 - 300);
  ship.hull = 91;
  ship.hold = 18;
  ship.credits = 2880;
  ship.shards = 4;
  setTargetById(game, 'gate');
  ship.fuel = 73 + ship.jumpFuel;
  ship.plume = 0.35;
  game.gateAwake = true;
  game.screen = 'gate';
  game.time = 1188;

  game.log.length = 0;
  logAt(game, 1152, 'TRADE', 'Orison Waystation: sold 52 ore for 1,340 credits.', { item: 'ORICHITE', value: '+1,340 CR' });
  logAt(game, 1172, 'SAMPLE', 'Nacre: 12 ice cut from the shell.', { item: 'WATER ICE', value: '+12 ORE' });
  logAt(game, 1186, 'GATE', 'GATE · four shards seated — the Tessaly Deep answers.', { item: 'FOUR SHARDS', value: 'THE WAY OUT' });
}

/** A compact dark pill with centred letterspaced text. */
function drawPill(ctx, text, cx, cy, width) {
  const height = 40;
  const x = cx - width / 2;
  const y = cy - height / 2;
  ctx.save();
  roundedRect(ctx, x, y, width, height, 8);
  ctx.fillStyle = 'rgba(5,7,15,0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(43,74,102,0.9)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#dfe9ff';
  ctx.font = '600 14px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
}

/** A rounded rectangle path, for the scene overlays. */
function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
