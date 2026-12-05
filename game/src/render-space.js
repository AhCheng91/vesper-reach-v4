// The sector view: the sites in the middle, the plotted route, the ship and its
// trail in front, and the sector's name plate. The backdrop is in render-backdrop.js.

import { PALETTE } from './config.js';
import { SITES, neighboursOf } from './sector.js';
import { withAlpha } from './render-colour.js';
import { drawPlanet, drawBeltField } from './render-bodies.js';
import { drawStation, drawDeposit, drawGate, drawSiteLabel } from './render-structures.js';
import { drawShip, drawTrail } from './render-ship.js';
import { drawGateAwake } from './render-gate.js';

const TAU = Math.PI * 2;

/** Draw one site: its body, its rings, its atmosphere and its label. */
export function drawSite(ctx, backdrop, site, time, options = {}) {
  const { known = true, flare = 0, selected = false, labelled = true, awake = false } = options;

  if (awake) {
    drawGateAwake(ctx, site, time);
  } else if (site.kind === 'belt') {
    drawBeltField(ctx, backdrop, site, time, known);
  } else if (site.kind === 'gate') {
    drawGate(ctx, site, time, known);
  } else if (site.kind === 'station') {
    drawStation(ctx, site, time, known);
  } else if (site.kind === 'deposit') {
    drawDeposit(ctx, site, known);
  } else {
    drawPlanet(ctx, site, site.colour, known ? 1 : 0.72);
  }

  if (flare > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gradient = ctx.createRadialGradient(site.x, site.y, 0, site.x, site.y, site.radius * 2.1);
    gradient.addColorStop(0, withAlpha(PALETTE.planetRim, 0.5 * flare));
    gradient.addColorStop(0.4, withAlpha(PALETTE.planetRim, 0.22 * flare));
    gradient.addColorStop(1, withAlpha(PALETTE.planetRim, 0));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius * 2.1, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  if (!labelled) return;
  if (known) drawSiteLabel(ctx, site, selected);
  else drawUnknownMark(ctx, site, time);
}

/** A site that has not been catalogued yet: a small dashed question of a mark. */
function drawUnknownMark(ctx, site, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 1.4 + site.x * 0.02);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = withAlpha(PALETTE.planetRim, 0.16 + pulse * 0.12);
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 5]);
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius + 11, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

/** The orbit arcs: a faint line from every known site to its neighbours. */
export function drawOrbitArcs(ctx, known) {
  ctx.save();
  ctx.lineWidth = 1;
  for (const site of SITES) {
    if (!known.has(site.id)) continue;
    for (const other of neighboursOf(site)) {
      if (!known.has(other.id)) continue;
      const dx = other.x - site.x;
      const dy = other.y - site.y;
      const cx = (site.x + other.x) / 2 - dy * 0.13;
      const cy = (site.y + other.y) / 2 + dx * 0.13;
      ctx.strokeStyle = withAlpha(PALETTE.panelEdge, 0.5);
      ctx.setLineDash([2, 7]);
      ctx.beginPath();
      ctx.moveTo(site.x, site.y);
      ctx.quadraticCurveTo(cx, cy, other.x, other.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  ctx.restore();
}

/** The plotted route: a glowing dashed curve from the ship to the target, with a reticle. */
export function drawRoute(ctx, ship, target, time) {
  if (!target) return;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const mx = ship.x + dx * 0.5 - dy * 0.16;
  const my = ship.y + dy * 0.5 + dx * 0.16;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = withAlpha(PALETTE.planetRim, 0.16);
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.quadraticCurveTo(mx, my, target.x, target.y);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = withAlpha(PALETTE.planetRim, 0.92);
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.lineDashOffset = -time * 26;
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.quadraticCurveTo(mx, my, target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);

  const head = curvePoint(ship, { x: mx, y: my }, target, 0.6);
  const next = curvePoint(ship, { x: mx, y: my }, target, 0.64);
  const angle = Math.atan2(next.y - head.y, next.x - head.x);
  ctx.fillStyle = PALETTE.planetRim;
  ctx.beginPath();
  ctx.moveTo(head.x + Math.cos(angle) * 9, head.y + Math.sin(angle) * 9);
  ctx.lineTo(head.x + Math.cos(angle + 2.5) * 7, head.y + Math.sin(angle + 2.5) * 7);
  ctx.lineTo(head.x + Math.cos(angle - 2.5) * 7, head.y + Math.sin(angle - 2.5) * 7);
  ctx.closePath();
  ctx.fill();

  drawReticle(ctx, target.x, target.y, target.radius + 20, time);
  ctx.restore();
}

/** A point on the quadratic route curve, at the fraction t. */
function curvePoint(p0, p1, p2, t) {
  return {
    x: (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x,
    y: (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * p1.y + t * t * p2.y,
  };
}

/** The reticle: four corner brackets that turn slowly. */
export function drawReticle(ctx, x, y, size, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.35);
  ctx.strokeStyle = withAlpha(PALETTE.planetRim, 0.95);
  ctx.lineWidth = 2;
  const arm = size * 0.36;
  const half = size * 0.5;
  for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(sx * half, sy * half - sy * arm);
    ctx.lineTo(sx * half, sy * half);
    ctx.lineTo(sx * half - sx * arm, sy * half);
    ctx.stroke();
  }
  ctx.restore();
}

/** Draw every site of the sector. */
export function drawSites(ctx, backdrop, sites, time, known, targetId, labelled = true, awake = false) {
  for (const site of sites) {
    drawSite(ctx, backdrop, site, time, {
      known: known.has(site.id),
      flare: 0,
      selected: site.id === targetId,
      labelled,
      awake: awake && site.kind === 'gate',
    });
  }
}

/** Draw the ship and the trail it leaves. */
export function drawShipAndTrail(ctx, ship, trail, time) {
  drawTrail(ctx, trail);
  drawShip(ctx, ship, time);
}

/** The name plate of the sector, tucked under the ship panel. */
export function drawSectorPlate(ctx, time) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = '600 13px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = withAlpha(PALETTE.starlight, 0.82);
  ctx.shadowColor = 'rgba(3,5,11,0.9)';
  ctx.shadowBlur = 8;
  ctx.fillText('TESSALY DEEP', 26, 462);
  ctx.shadowBlur = 0;
  ctx.font = '11px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = withAlpha(PALETTE.muted, 0.9);
  ctx.fillText('SURVEY BOUNDARY 07', 26, 478);
  ctx.strokeStyle = withAlpha(PALETTE.panelEdge, 0.7);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(26, 448);
  ctx.lineTo(26 + 150 + Math.sin(time * 0.6) * 6, 448);
  ctx.stroke();
  ctx.restore();
}
