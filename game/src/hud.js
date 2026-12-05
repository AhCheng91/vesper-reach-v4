// The interface: every HUD field, the discovery log, the toast, the hint bar chips
// and the sector chart. This module only writes to the DOM and to the chart canvas.

import { TUNING, SURFACE, LAYOUT, formatClock, formatCountdown, formatNumber } from './config.js';
import { distanceOfPoints } from './sector.js';
import { freeFuel } from './ship.js';
import { drawChart } from './chart.js';
import { writeLog } from './hud-log.js';
import { writeSiteChips } from './hud-chips.js';

const el = (id) => document.getElementById(id);

/** The DOM the HUD writes to, looked up once. */
export function createHud() {
  const chartCanvas = el('chart-canvas');
  chartCanvas.width = LAYOUT.chart.width;
  chartCanvas.height = LAYOUT.chart.height;
  const hud = {
    brand: el('brand'),
    mission: el('mission'),
    clock: el('clock'),
    shipPanel: el('ship-panel'),
    logPanel: el('log-panel'),
    hintBar: el('hintbar'),
    hintKeys: el('hint-keys'),
    missionName: el('mission-name'),
    missionMeta: el('mission-meta'),
    clockTime: el('clock-time'),
    clockStatus: el('clock-status'),
    fuelValue: el('fuel-value'),
    fuelFill: el('fuel-fill'),
    hullValue: el('hull-value'),
    hullFill: el('hull-fill'),
    holdValue: el('hold-value'),
    holdFill: el('hold-fill'),
    creditsValue: el('credits-value'),
    shardPips: el('shard-pips'),
    shardCount: el('shard-count'),
    scanValue: el('scan-value'),
    scanFill: el('scan-fill'),
    logList: el('log-list'),
    logCount: el('log-count'),
    latestFind: el('latest-find'),
    siteChips: el('site-chips'),
    toast: el('toast'),
    chart: el('chart'),
    chartCanvas,
    surfacePanel: el('surface-panel'),
    surfaceSite: el('surface-site'),
    hazardValue: el('hazard-value'),
    hazardFill: el('hazard-fill'),
    cargoValue: el('cargo-value'),
    surfaceHold: el('surface-hold'),
    surfaceNote: el('surface-note'),
    tradePanel: el('trade-panel'),
    tradeOre: el('trade-ore'),
    tradeFuel: el('trade-fuel'),
    tradeHull: el('trade-hull'),
    scorePanel: el('score-panel'),
    scoreValue: el('score-value'),
    scoreBest: el('score-best'),
    title: el('title'),
    stage: el('stage'),
  };
  placePanels(hud);
  return hud;
}

/**
 * Put the panels where the layout says they go, so the numbers in config.js are
 * the truth and the stylesheet only describes how a panel looks.
 */
function placePanels(hud) {
  const place = (element, box) => {
    if (!element || !box) return;
    element.style.left = `${box.x}px`;
    element.style.top = `${box.y}px`;
    element.style.width = `${box.w}px`;
    if (box.h) element.style.height = `${box.h}px`;
  };
  place(hud.shipPanel, LAYOUT.shipPanel);
  place(hud.logPanel, LAYOUT.logPanel);
  hud.brand.style.left = `${LAYOUT.brandX}px`;
  hud.brand.style.top = `${LAYOUT.brandY}px`;
  hud.clock.style.right = `${LAYOUT.clockRight}px`;
  hud.clock.style.top = `${LAYOUT.clockY}px`;
  hud.mission.style.top = `${LAYOUT.missionTop}px`;
  hud.hintBar.style.bottom = `${720 - LAYOUT.hintBarY}px`;
}

/** Write the ship panel: fuel, hull, hold, credits, shards and the scan cooldown. */
export function writeShipPanel(hud, ship) {
  setBar(hud.fuelValue, hud.fuelFill, freeFuel(ship), TUNING.fuelMax);
  setBar(hud.hullValue, hud.hullFill, ship.hull, TUNING.hullMax);
  setBar(hud.holdValue, hud.holdFill, ship.hold, TUNING.holdMax);

  hud.creditsValue.textContent = formatNumber(ship.credits);

  const pips = hud.shardPips.querySelectorAll('.pip');
  pips.forEach((pip, i) => pip.classList.toggle('on', i < ship.shards));
  hud.shardCount.textContent = `${ship.shards}/${TUNING.shardsNeeded}`;

  const cooldown = Math.max(0, ship.scanCooldown);
  const ready = cooldown <= 0;
  hud.scanValue.textContent = ready ? 'READY' : `${cooldown.toFixed(1)}s`;
  hud.scanFill.style.width = `${ready ? 100 : (1 - cooldown / TUNING.scanCooldown) * 100}%`;
}

/** Write the mission plate: the target's name, range and fuel cost, or the surface state. */
export function writeMission(hud, target, ship, orbit, expedition = null) {
  if (expedition) {
    hud.missionName.classList.remove('empty');
    hud.missionName.textContent = expedition.siteName.toUpperCase();
    hud.missionMeta.classList.remove('empty');
    hud.missionMeta.textContent = `ROVER DEPLOYED · ${expedition.hazardName} ${formatCountdown(expedition.hazard)}`;
    return;
  }
  if (!target) {
    hud.missionName.textContent = orbit ? orbit.name.toUpperCase() : 'NO COURSE PLOTTED';
    hud.missionName.classList.toggle('empty', !orbit);
    hud.missionMeta.textContent = orbit ? 'IN ORBIT · PRESS E TO PUT DOWN' : 'SELECT A SITE OR PRESS 1-9';
    hud.missionMeta.classList.toggle('empty', !orbit);
    return;
  }
  hud.missionName.classList.remove('empty');
  hud.missionName.textContent = target.name.toUpperCase();
  if (orbit && orbit.id === target.id) {
    hud.missionMeta.classList.remove('empty');
    hud.missionMeta.textContent = 'IN ORBIT · PRESS E TO PUT DOWN';
    return;
  }
  hud.missionMeta.classList.remove('empty');
  const pixels = distanceOfPoints(ship.x, ship.y, target.x, target.y);
  const au = pixels / TUNING.auPixels;
  const cost = Math.round(au * TUNING.fuelPerAU);
  hud.missionMeta.textContent = `RANGE ${au.toFixed(1)} AU · FUEL COST ${cost}`;
}

/** Write the clock: the mission time and what is happening. */
export function writeClock(hud, seconds, status, hazardSeconds, hazardName) {
  hud.clockTime.textContent = `T+ ${formatClock(seconds)}`;
  if (hazardSeconds !== null && hazardSeconds !== undefined) {
    hud.clockStatus.textContent = `${hazardName ?? 'STORM'} ${formatCountdown(hazardSeconds)}`;
    hud.clockStatus.classList.add('storm');
  } else {
    hud.clockStatus.textContent = status;
    hud.clockStatus.classList.remove('storm');
  }
}

/**
 * Write the surface panel: the hazard clock, the cargo the rover has picked up,
 * and how much room is left in the hold.
 */
export function writeSurfacePanel(hud, expedition, ship) {
  hud.surfacePanel.classList.add('show');
  hud.shipPanel.classList.add('away');
  hud.siteChips.classList.add('away');
  hud.surfaceSite.textContent = expedition.siteName.toUpperCase();
  const critical = expedition.hazard <= 10;
  hud.hazardValue.textContent = formatCountdown(expedition.hazard);
  hud.hazardValue.classList.toggle('critical', critical);
  hud.hazardFill.style.width = `${(expedition.hazard / SURFACE.hazardSeconds) * 100}%`;
  hud.hazardFill.classList.toggle('critical', critical);

  hud.cargoValue.textContent = `${Math.round(expedition.ore)} ORE`;
  hud.surfaceHold.textContent = `${Math.round(ship.hold)}/${TUNING.holdMax}`;

  let note = 'DRIVE OVER A CRYSTAL TO SAMPLE IT';
  const room = TUNING.holdMax - ship.hold;
  if (expedition.ore > room) note = `HOLD FULL · ${Math.round(room)} ROOM · LIFT OFF TO SELL`;
  else if (expedition.ore > 0) note = `${Math.round(expedition.ore)} ORE IN THE BASKET · E TO LIFT OFF`;
  else if (expedition.beacon.taken) note = 'BEACON SHARD TAKEN · E TO LIFT OFF';
  hud.surfaceNote.textContent = note;
  hud.surfaceNote.classList.toggle('warn', expedition.ore > room);
}

/** Hide the surface panel, for when the rover is back aboard. */
export function hideSurfacePanel(hud) {
  hud.surfacePanel.classList.remove('show');
  hud.tradePanel.classList.remove('show');
  hud.shipPanel.classList.remove('away');
  hud.siteChips.classList.remove('away');
}

/** Show the score at the end of a run, with the best this machine has seen. */
export function writeScorePanel(hud, score, best) {
  hud.scorePanel.classList.add('show');
  hud.scoreValue.textContent = formatNumber(score);
  hud.scoreBest.textContent = `BEST ${formatNumber(best)}`;
}

/** Hide the score panel, for a run that is still going. */
export function hideScorePanel(hud) {
  hud.scorePanel.classList.remove('show');
}

/** Write the trade desk at Orison: what can be sold and what it costs. */
export function writeTradePanel(hud, expedition, ship) {
  hud.tradePanel.classList.toggle('show', Boolean(expedition && expedition.trade));
  if (!expedition || !expedition.trade) return;
  hud.tradeOre.textContent = `${Math.round(expedition.ore)} ORE`;
  hud.tradeFuel.textContent = `${TUNING.fuelPrice} CR`;
  hud.tradeHull.textContent = `${TUNING.hullPrice} CR`;
  void ship;
}

/**
/**
 * Write the hint bar's keys: the flight keys in the sector, the rover keys on
 * the ground, and the trade keys at Orison.
 */
export function writeHintKeys(hud, screen, expedition) {
  let text = 'W/S THRUST · A/D TURN · SPACE SCAN · E LAND · TAB CHART';
  if (screen === 'surface') {
    text = 'W/S DRIVE · A/D STEER · CLICK CRYSTAL TO SAMPLE · E LIFT OFF';
    if (expedition && expedition.trade) text = 'W/S DRIVE · T SELL · F FUEL · H REPAIR · E LIFT OFF';
  }
  hud.hintKeys.textContent = text;
}

/** Show the toast banner for a while. */
export function showToast(hud, message, ms = 2200) {
  hud.toast.textContent = message;
  hud.toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => hud.toast.classList.remove('show'), ms);
}

/** Show or hide the title screen, and with it the HUD chrome behind it. */
export function setTitleVisible(hud, visible) {
  hud.title.classList.toggle('hidden', !visible);
  hud.stage.classList.toggle('title-mode', visible);
}

/** Show or hide the chart overlay, and draw it when it opens. */
export function setChartVisible(hud, visible, state) {
  hud.chart.classList.toggle('show', visible);
  if (visible && state) drawChart(hud.chartCanvas, state);
}

/** Set a gauge's label and fill. */
function setBar(valueEl, fillEl, value, max) {
  const shown = Math.round(value);
  valueEl.textContent = `${shown}/${max}`;
  fillEl.style.width = `${Math.max(0, Math.min(100, (value / max) * 100))}%`;
}

/** Scale the stage to the window, letterboxed. */
export function fitStage(hud) {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  hud.stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
