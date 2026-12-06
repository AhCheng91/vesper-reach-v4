// The built things of the Tessaly Deep: waystations, crystal deposits and the Gate,
// plus the labels that name every site on the chart.

import { PALETTE } from './config.js';
import { withAlpha } from './render-colour.js';

const TAU = Math.PI * 2;

/** A station: a spinning hub, a torus ring, radial spokes and running lights. */
export function drawStation(ctx, site, time, known) {
  const colour = known ? site.colour : '#5d7f88';
  const r = site.radius;
  const dim = known ? 1 : 0.6;

  ctx.save();
  ctx.translate(site.x, site.y);

  // The spokes, turning slowly.
  ctx.save();
  ctx.rotate(time * 0.16);
  ctx.strokeStyle = withAlpha(colour, 0.5 * dim);
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TAU;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3);
    ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
    ctx.stroke();
  }
  ctx.restore();

  // The torus: a flat ring around the hub.
  ctx.strokeStyle = withAlpha(colour, 0.9 * dim);
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.92, r * 0.38, 0.2, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = withAlpha('#cfe4ff', 0.35 * dim);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.92, r * 0.38, 0.2, 0, TAU);
  ctx.stroke();

  // The hub: a lit drum.
  const hub = ctx.createRadialGradient(-r * 0.1, -r * 0.12, 1, 0, 0, r * 0.36);
  hub.addColorStop(0, withAlpha('#eaf2ff', dim));
  hub.addColorStop(0.55, withAlpha(colour, dim));
  hub.addColorStop(1, withAlpha('#0a1220', dim));
  ctx.fillStyle = hub;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.36, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = withAlpha(colour, 0.9 * dim);
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // A dish on top of the hub.
  ctx.fillStyle = withAlpha('#9fd8ff', 0.75 * dim);
  ctx.beginPath();
  ctx.ellipse(r * 0.06, -r * 0.3, r * 0.26, r * 0.09, -0.5, 0, TAU);
  ctx.fill();

  ctx.restore();

  // The running lights, on their own orbits.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i += 1) {
    const phase = (time * 0.9 + i * 0.33) % 1;
    ctx.fillStyle = withAlpha(i === 0 ? PALETTE.alert : PALETTE.planetRim, (1 - phase) * 0.55 * dim);
    ctx.beginPath();
    ctx.arc(
      site.x + Math.cos(time + i * 2.1) * r * 0.92,
      site.y + Math.sin(time + i * 2.1) * r * 0.38,
      1.9, 0, TAU,
    );
    ctx.fill();
  }
  ctx.restore();
}

/** A deposit: a cluster of sharp crystals rising out of a dark mound. */
export function drawDeposit(ctx, site, known) {
  const colour = known ? site.colour : '#5d7f88';
  const r = site.radius;
  const dim = known ? 1 : 0.6;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const halo = ctx.createRadialGradient(site.x, site.y - r * 0.1, 0, site.x, site.y, r * 1.5);
  halo.addColorStop(0, withAlpha(colour, 0.26 * dim));
  halo.addColorStop(0.4, withAlpha(colour, 0.09 * dim));
  halo.addColorStop(1, withAlpha(colour, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(site.x, site.y, r * 1.5, 0, TAU);
  ctx.fill();
  ctx.restore();

  drawCrystalMound(ctx, site, dim);
  drawCrystals(ctx, site, colour, dim);
}

/** The dark, lumpy dome the crystals stand in. */
function drawCrystalMound(ctx, site, dim) {
  const r = site.radius;
  ctx.save();
  ctx.translate(site.x, site.y);
  const mound = ctx.createRadialGradient(0, -r * 0.18, 1, 0, 0, r * 0.72);
  mound.addColorStop(0, withAlpha('#16202f', dim));
  mound.addColorStop(0.7, withAlpha('#0a1220', dim));
  mound.addColorStop(1, withAlpha('#05070f', 0));
  ctx.fillStyle = mound;
  ctx.beginPath();
  ctx.moveTo(-r * 0.66, r * 0.24);
  for (let i = 0; i <= 10; i += 1) {
    const t = i / 10;
    const x = -r * 0.66 + t * r * 1.32;
    const y = -r * 0.46 * Math.sin(t * Math.PI) + r * 0.24 + ((i * 29) % 7) * 0.5;
    ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The crystals themselves: tall, sharp, faceted spikes of varying height. */
function drawCrystals(ctx, site, colour, dim) {
  const r = site.radius;
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * TAU + 0.7;
    const dist = r * (0.12 + ((i * 29) % 13) / 46);
    const x = site.x + Math.cos(angle) * dist;
    const ground = site.y + Math.sin(angle) * dist * 0.32 + r * 0.1;
    const h = 15 + ((i * 17) % 11) * 1.6;
    const w = 4.4 + ((i * 11) % 5) * 0.5;
    ctx.save();
    ctx.translate(x, ground);
    ctx.rotate(Math.cos(angle) * 0.24);
    ctx.globalCompositeOperation = 'lighter';
    const facet = ctx.createLinearGradient(-w, 0, w, 0);
    facet.addColorStop(0, withAlpha(colour, 0.35 * dim));
    facet.addColorStop(0.42, withAlpha(colour, 0.92 * dim));
    facet.addColorStop(0.58, withAlpha(PALETTE.starlight, 0.85 * dim));
    facet.addColorStop(1, withAlpha(colour, 0.4 * dim));
    ctx.fillStyle = facet;
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.lineTo(w, -h * 0.16);
    ctx.lineTo(w * 0.5, h * 0.5);
    ctx.lineTo(-w * 0.5, h * 0.5);
    ctx.lineTo(-w, -h * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = withAlpha(PALETTE.starlight, 0.5 * dim);
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.restore();
  }
}

/** The Gate: a colossal broken ring, lit cyan and amber. */
export function drawGate(ctx, site, time, known) {
  const r = site.radius;
  const dim = known ? 1 : 0.55;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const halo = ctx.createRadialGradient(site.x, site.y, r * 0.4, site.x, site.y, r * 2.2);
  halo.addColorStop(0, withAlpha(PALETTE.planetRim, 0.2 * dim));
  halo.addColorStop(0.5, withAlpha(PALETTE.nebulaTeal, 0.12 * dim));
  halo.addColorStop(1, withAlpha(PALETTE.planetRim, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(site.x, site.y, r * 2.2, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(site.x, site.y);
  ctx.strokeStyle = withAlpha('#20384c', 0.95 * dim);
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0.15, TAU - 0.5);
  ctx.stroke();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = withAlpha(PALETTE.planetRim, 0.75 * dim);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, r - 5, 0.15, TAU - 0.5);
  ctx.stroke();
  ctx.strokeStyle = withAlpha(PALETTE.amber, 0.5 * dim);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, r + 6, 0.4, TAU - 0.8);
  ctx.stroke();
  for (let i = 0; i < 7; i += 1) {
    const a = 0.2 + (i / 7) * (TAU - 0.7);
    const pulse = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.4 + i));
    ctx.fillStyle = withAlpha(i % 2 === 0 ? PALETTE.planetRim : PALETTE.amber, pulse * dim);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 2.6, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** The rectangles the HUD owns, in stage pixels: no canvas label may sit under one. */
const HUD_RECTS = [
  { x: 16, y: 90, w: 284, h: 290 },
  { x: 950, y: 90, w: 322, h: 450 },
  { x: 460, y: 8, w: 360, h: 82 },
  { x: 0, y: 630, w: 1280, h: 34 },
];

/** Whether a label rectangle overlaps any HUD panel. */
function overlapsHud(rect) {
  return HUD_RECTS.some(
    (panel) =>
      rect.x < panel.x + panel.w &&
      rect.x + rect.w > panel.x &&
      rect.y < panel.y + panel.h &&
      rect.y + rect.h > panel.y,
  );
}

/** A site's name and what it holds, on a small dark rounded plate, clear of the HUD. */
export function drawSiteLabel(ctx, site, selected) {
  const name = site.name.toUpperCase();
  const holds = site.holds;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '600 13px "Segoe UI", Arial, sans-serif';
  const nameWidth = ctx.measureText(name).width;
  ctx.font = '11px "Segoe UI", Arial, sans-serif';
  const holdsWidth = ctx.measureText(holds).width;
  const pad = 10;
  const width = Math.max(nameWidth, holdsWidth) + pad * 2;
  const height = 34 + pad * 2;
  const below = site.kind === 'gate' ? site.radius * 2.1 + 14 : site.radius + 18;

  const spots = [
    { x: site.x - width / 2, y: site.y + below },
    { x: site.x - width / 2, y: site.y - below - height },
    { x: site.x + site.radius + 14, y: site.y - height / 2 },
    { x: site.x - site.radius - 14 - width, y: site.y - height / 2 },
  ];
  const spot = spots.find((candidate) => {
    const rect = { x: candidate.x, y: candidate.y, w: width, h: height };
    const inside = rect.x >= 8 && rect.y >= 8 && rect.x + rect.w <= 1272 && rect.y + rect.h <= 712;
    return inside && !overlapsHud(rect);
  });
  if (!spot) {
    ctx.restore();
    return;
  }
  const x = spot.x;
  const y = spot.y;

  roundedPlate(ctx, x, y, width, height, 5);
  ctx.fillStyle = 'rgba(5,7,15,0.62)';
  ctx.fill();
  ctx.strokeStyle = withAlpha(PALETTE.panelEdge, 0.55);
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = '600 13px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = selected ? PALETTE.planetRim : PALETTE.starlight;
  ctx.fillText(name, x + pad, y + pad + 11);
  ctx.font = '11px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(holds, x + pad, y + pad + 26);

  if (selected) {
    ctx.strokeStyle = withAlpha(PALETTE.planetRim, 0.55);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius + 13, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

/** A rounded rectangle path, for the label plates. */
function roundedPlate(ctx, x, y, w, h, r) {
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
