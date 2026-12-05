// The things on the ground: the ore crystals, the shard beacon, and the rover
// itself with its headlight cones and its turning radar dish.

import { PALETTE } from './config.js';
import { withAlpha, darken } from './render-colour.js';

const TAU = Math.PI * 2;

/** The ore crystals: faceted teal polygons with an additive glow. */
export function drawCrystals(ctx, expedition, time) {
  for (const crystal of expedition.crystals) {
    if (crystal.taken) continue;
    drawCrystal(ctx, crystal.x, crystal.y, crystal.size, crystal.lean, crystal.phase, time);
  }
}

/** One crystal: a glowing spike with a bobbing highlight. */
function drawCrystal(ctx, x, y, size, lean, phase, time) {
  const bob = Math.sin(time * 1.6 + phase) * 2.2;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(lean);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(0, -size * 0.4, 0, 0, -size * 0.4, size * 3.4);
  glow.addColorStop(0, withAlpha(PALETTE.crystal, 0.42));
  glow.addColorStop(0.4, withAlpha(PALETTE.crystal, 0.12));
  glow.addColorStop(1, withAlpha(PALETTE.crystal, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -size * 0.4, size * 3.4, 0, TAU);
  ctx.fill();
  ctx.restore();

  const w = size * 0.5;
  const h = size * 2.1;
  ctx.beginPath();
  ctx.moveTo(0, -h);
  ctx.lineTo(w, -h * 0.34);
  ctx.lineTo(w * 0.62, h * 0.34);
  ctx.lineTo(-w * 0.62, h * 0.34);
  ctx.lineTo(-w, -h * 0.34);
  ctx.closePath();
  const facet = ctx.createLinearGradient(-w, 0, w, 0);
  facet.addColorStop(0, withAlpha(darken(PALETTE.crystal, 0.55), 0.95));
  facet.addColorStop(0.44, withAlpha(PALETTE.crystal, 0.95));
  facet.addColorStop(0.6, withAlpha('#d6fff4', 0.9));
  facet.addColorStop(1, withAlpha(darken(PALETTE.crystal, 0.4), 0.9));
  ctx.fillStyle = facet;
  ctx.fill();
  ctx.strokeStyle = withAlpha('#e8fff8', 0.55);
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // The bobbing highlight on the facet.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = withAlpha('#ffffff', 0.35 + 0.35 * Math.sin(time * 2.4 + phase));
  ctx.beginPath();
  ctx.ellipse(w * 0.22, -h * 0.44, w * 0.2, h * 0.16, 0.3, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

/** The shard beacon: a pillar of light with the shard itself standing in the dust. */
export function drawBeacon(ctx, expedition, time) {
  const beacon = expedition.beacon;
  if (beacon.taken) return;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const column = ctx.createLinearGradient(beacon.x, beacon.y - 190, beacon.x, beacon.y + 10);
  column.addColorStop(0, withAlpha(PALETTE.crystal, 0));
  column.addColorStop(0.6, withAlpha(PALETTE.crystal, 0.4));
  column.addColorStop(0.92, withAlpha(PALETTE.crystal, 0.14));
  column.addColorStop(1, withAlpha(PALETTE.crystal, 0.06));
  ctx.fillStyle = column;
  ctx.beginPath();
  ctx.moveTo(beacon.x - 24, beacon.y + 6);
  ctx.lineTo(beacon.x - 10, beacon.y - 190);
  ctx.lineTo(beacon.x + 10, beacon.y - 190);
  ctx.lineTo(beacon.x + 24, beacon.y + 6);
  ctx.closePath();
  ctx.fill();

  const halo = ctx.createRadialGradient(beacon.x, beacon.y - 32, 0, beacon.x, beacon.y - 32, 92);
  halo.addColorStop(0, withAlpha(PALETTE.crystal, 0.55));
  halo.addColorStop(0.4, withAlpha(PALETTE.crystal, 0.2));
  halo.addColorStop(1, withAlpha(PALETTE.crystal, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(beacon.x, beacon.y - 32, 92, 0, TAU);
  ctx.fill();
  ctx.restore();

  // The shard itself: a floating diamond, turning.
  ctx.save();
  ctx.translate(beacon.x, beacon.y - 32 + Math.sin(time * 1.5) * 5);
  ctx.rotate(time * 0.27);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = withAlpha(PALETTE.crystal, 0.95);
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(14, 0);
  ctx.lineTo(0, 24);
  ctx.lineTo(-14, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = withAlpha('#e8fff8', 0.85);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(0, 24);
  ctx.moveTo(-14, 0);
  ctx.lineTo(14, 0);
  ctx.stroke();
  ctx.restore();
}

/** The rover: a six-wheeled survey crawler with headlight cones and a radar dish. */
export function drawRover(ctx, expedition, time) {
  const rover = expedition.rover;
  ctx.save();
  ctx.translate(rover.x, rover.y);
  // The rover sits tilted to the slope of the ground it is on.
  ctx.rotate(rover.tilt ?? 0);
  ctx.scale(1.7, 1.7);

  // The two headlight cones, thrown forward along the plain.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const side of [-1, 1]) {
    const cone = ctx.createLinearGradient(18, 0, 190, 0);
    cone.addColorStop(0, withAlpha('#fff0cf', 0.3));
    cone.addColorStop(0.35, withAlpha('#ffd9a0', 0.14));
    cone.addColorStop(1, withAlpha('#ffd9a0', 0));
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(18, side * 5);
    ctx.lineTo(190, side * 34 - 16);
    ctx.lineTo(190, side * 34 + 16);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // The chassis.
  const hull = ctx.createLinearGradient(0, -13, 0, 13);
  hull.addColorStop(0, '#dfe9f6');
  hull.addColorStop(0.5, '#93a6bf');
  hull.addColorStop(1, '#48566c');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(10, -11);
  ctx.lineTo(-16, -11);
  ctx.lineTo(-20, -6);
  ctx.lineTo(-20, 6);
  ctx.lineTo(-16, 11);
  ctx.lineTo(10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(6,10,20,0.9)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // The cabin glass.
  ctx.fillStyle = '#0a1220';
  ctx.beginPath();
  ctx.moveTo(11, -7);
  ctx.lineTo(2, -6);
  ctx.lineTo(2, 6);
  ctx.lineTo(11, 7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = withAlpha(PALETTE.planetRim, 0.45);
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // The wheels.
  ctx.fillStyle = '#1a2230';
  for (const [wx, wr] of [[8, 5], [-4, 5], [-15, 4.5]]) {
    ctx.beginPath();
    ctx.ellipse(wx, -12, wr * 0.42, wr, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(wx, 12, wr * 0.42, wr, 0, 0, TAU);
    ctx.fill();
  }

  // The radar dish, spinning.
  ctx.save();
  ctx.translate(-2, -13);
  ctx.rotate(time * 1.6);
  ctx.fillStyle = '#cfe4ff';
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 4, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = withAlpha(PALETTE.planetRim, 0.7);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#8fa3bd';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-2, -11);
  ctx.lineTo(-2, -18);
  ctx.stroke();

  // The headlights themselves.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = withAlpha('#fff0cf', 0.9);
  ctx.beginPath();
  ctx.arc(19, -6, 2.2, 0, TAU);
  ctx.arc(19, 6, 2.2, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

/** The name of the site, printed over the ground. */
export function drawSurfacePlate(ctx, expedition) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = '600 13px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = withAlpha(PALETTE.starlight, 0.85);
  ctx.shadowColor = 'rgba(3,5,11,0.9)';
  ctx.shadowBlur = 8;
  ctx.fillText(expedition.siteName.toUpperCase(), 26, 690);
  ctx.shadowBlur = 0;
  ctx.font = '11px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = withAlpha(PALETTE.muted, 0.9);
  ctx.fillText('SURVEY FOOT · EXPEDITION', 26, 706);
  ctx.restore();
}
