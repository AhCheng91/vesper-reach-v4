// The sector chart: the TAB overlay, drawn on its own canvas over the sector.
// Every known site, its deposit, the dotted links between neighbours and the ship.

import { PALETTE } from './config.js';
import { SITES, neighboursOf } from './sector.js';

/** The sector's bounding box, in sector space, that the chart maps onto its canvas. */
const CHART_BOUNDS = { x: 60, y: 60, w: 1160, h: 620 };

/** Draw the sector chart onto its canvas. */
export function drawChart(canvas, state) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = PALETTE.spaceDeep;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, w, h);
  drawGrid(ctx, w, h);

  const known = state.known ?? new Set();
  const place = (site) => ({
    x: ((site.x - CHART_BOUNDS.x) / CHART_BOUNDS.w) * w,
    y: ((site.y - CHART_BOUNDS.y) / CHART_BOUNDS.h) * h,
  });

  drawChartLinks(ctx, known, place);
  drawChartSites(ctx, known, place, state.targetId);
  drawChartShip(ctx, state.ship, place);
}

/** A faint grid behind the chart, so the empty space reads as a plot. */
function drawGrid(ctx, w, h) {
  ctx.strokeStyle = 'rgba(43,74,102,0.28)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += 45) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 45) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

/** The dotted lines between the neighbours of every known site. */
function drawChartLinks(ctx, known, place) {
  ctx.strokeStyle = 'rgba(127,147,173,0.45)';
  ctx.setLineDash([3, 5]);
  ctx.lineWidth = 1;
  for (const site of SITES) {
    if (!known.has(site.id)) continue;
    const a = place(site);
    for (const other of neighboursOf(site)) {
      if (!known.has(other.id)) continue;
      const b = place(other);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
}

/** The sites on the chart, with their names and deposits. */
function drawChartSites(ctx, known, place, targetId) {
  ctx.textAlign = 'left';
  for (const site of SITES) {
    const knownSite = known.has(site.id);
    const p = place(site);
    ctx.fillStyle = knownSite ? site.colour : 'rgba(127,147,173,0.35)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, site.kind === 'planet' ? 9 : 6, 0, Math.PI * 2);
    ctx.fill();
    if (site.id === targetId) {
      ctx.strokeStyle = PALETTE.planetRim;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (!knownSite) continue;
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
    ctx.fillText(site.name.toUpperCase(), p.x + 12, p.y + 4);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '11px "Segoe UI", Arial, sans-serif';
    ctx.fillText(site.holds, p.x + 12, p.y + 18);
  }
}

/** The ship's mark on the chart: a little arrow, in its own heading. */
function drawChartShip(ctx, ship, place) {
  const p = place({ x: ship.x, y: ship.y });
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ship.heading);
  ctx.fillStyle = PALETTE.starlight;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-5, -5);
  ctx.lineTo(-5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.amber;
  ctx.font = '600 11px "Segoe UI", Arial, sans-serif';
  ctx.fillText('VESPER', p.x + 11, p.y + 4);
}
