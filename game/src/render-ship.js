// The survey ship Vesper and the trail it leaves: a delta craft with two cyan
// nozzles, a three-layer plume that points backwards from the nose, and a nav light.

import { PALETTE } from './config.js';
import { withAlpha } from './render-colour.js';

const TAU = Math.PI * 2;

/** The ship: a delta survey craft with a plume that scales with thrust. */
export function drawShip(ctx, ship, time) {
  drawShipCushion(ctx, ship);
  drawShipBracket(ctx, ship, time);
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.heading);
  const scale = ship.drawScale ?? 1;
  if (scale !== 1) ctx.scale(scale, scale);

  const length = 46;
  const halfWidth = 15;

  drawPlume(ctx, ship, time, length);
  drawHull(ctx, length, halfWidth);
  drawCockpit(ctx, length);
  drawNozzles(ctx, ship, length);
  drawFin(ctx, length, halfWidth, time);

  ctx.restore();
}

/** A dark cushion under the craft, so the hull reads against a lit planet. */
function drawShipCushion(ctx, ship) {
  ctx.save();
  const cushion = ctx.createRadialGradient(ship.x, ship.y, 4, ship.x, ship.y, 34);
  cushion.addColorStop(0, 'rgba(3,5,11,0.55)');
  cushion.addColorStop(1, 'rgba(3,5,11,0)');
  ctx.fillStyle = cushion;
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, 34, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** Two small corner marks around the ship, so the player's craft is unmistakable. */
function drawShipBracket(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = withAlpha(PALETTE.planetRim, 0.34 + Math.sin(time * 2) * 0.06);
  ctx.lineWidth = 1;
  const r = 22;
  for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(sx * r, sy * (r - 6));
    ctx.lineTo(sx * r, sy * r);
    ctx.lineTo(sx * (r - 6), sy * r);
    ctx.stroke();
  }
  ctx.restore();
}

/** The engine plume: a white core, a cyan body and an amber tail. */
function drawPlume(ctx, ship, time, length) {
  const power = ship.plume;
  if (power <= 0.02) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const tail = 26 + power * 46 + Math.sin(time * 40) * 3 * power;
  const layers = [
    { w: 7, l: tail * 0.55, colour: '#ffffff', a: 0.85 },
    { w: 12, l: tail * 0.85, colour: PALETTE.planetRim, a: 0.5 },
    { w: 18, l: tail, colour: PALETTE.amber, a: 0.28 },
  ];
  for (const layer of layers) {
    const gradient = ctx.createLinearGradient(-length * 0.42, 0, -length * 0.42 - layer.l, 0);
    gradient.addColorStop(0, withAlpha(layer.colour, layer.a * power));
    gradient.addColorStop(1, withAlpha(layer.colour, 0));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(-length * 0.4, -layer.w * 0.5);
    ctx.quadraticCurveTo(-length * 0.4 - layer.l * 0.6, 0, -length * 0.4 - layer.l, 0);
    ctx.quadraticCurveTo(-length * 0.4 - layer.l * 0.6, 0, -length * 0.4, layer.w * 0.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** The pale hull of the craft, with a bright spine. */
function drawHull(ctx, length, halfWidth) {
  ctx.beginPath();
  ctx.moveTo(length * 0.5, 0);
  ctx.lineTo(-length * 0.28, -halfWidth);
  ctx.lineTo(-length * 0.42, -halfWidth * 0.42);
  ctx.lineTo(-length * 0.42, halfWidth * 0.42);
  ctx.lineTo(-length * 0.28, halfWidth);
  ctx.closePath();
  const hull = ctx.createLinearGradient(0, -halfWidth, 0, halfWidth);
  hull.addColorStop(0, '#f4f8ff');
  hull.addColorStop(0.4, '#cddcee');
  hull.addColorStop(1, '#6b7f9c');
  ctx.fillStyle = hull;
  ctx.fill();
  ctx.strokeStyle = 'rgba(6,10,20,0.95)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(length * 0.44, -1);
  ctx.lineTo(-length * 0.3, -2.2);
  ctx.stroke();
}

/** The dark cockpit glass. */
function drawCockpit(ctx, length) {
  ctx.beginPath();
  ctx.moveTo(length * 0.22, 0);
  ctx.lineTo(length * 0.02, -5.2);
  ctx.lineTo(-length * 0.06, -4.2);
  ctx.lineTo(-length * 0.06, 4.2);
  ctx.lineTo(length * 0.02, 5.2);
  ctx.closePath();
  const glass = ctx.createLinearGradient(length * 0.2, -5, -length * 0.05, 5);
  glass.addColorStop(0, '#2b4a66');
  glass.addColorStop(0.55, '#0a1220');
  glass.addColorStop(1, '#16263a');
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = withAlpha(PALETTE.planetRim, 0.55);
  ctx.lineWidth = 0.9;
  ctx.stroke();
}

/** The two engine nozzles, and their glow when the drive is lit. */
function drawNozzles(ctx, ship, length) {
  ctx.fillStyle = '#2c3a4f';
  ctx.fillRect(-length * 0.44, -9, 5, 4);
  ctx.fillRect(-length * 0.44, 5, 5, 4);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = withAlpha(ship.plume > 0.05 ? PALETTE.planetRim : '#2b4a66', 0.35 + ship.plume * 0.6);
  ctx.beginPath();
  ctx.arc(-length * 0.45, -7, 2.1, 0, TAU);
  ctx.arc(-length * 0.45, 7, 2.1, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** The upper fin and the blinking nav light. */
function drawFin(ctx, length, halfWidth, time) {
  ctx.fillStyle = '#7f93ad';
  ctx.beginPath();
  ctx.moveTo(-length * 0.1, halfWidth * 0.9);
  ctx.lineTo(-length * 0.3, halfWidth * 1.7);
  ctx.lineTo(-length * 0.36, halfWidth * 0.9);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = withAlpha(Math.sin(time * 4) > 0 ? PALETTE.alert : PALETTE.amber, 0.9);
  ctx.beginPath();
  ctx.arc(-length * 0.16, -halfWidth * 0.95, 1.7, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** The trail the ship leaves behind it: a fading chain of puffs. */
export function drawTrail(ctx, trail) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const puff of trail) {
    ctx.fillStyle = withAlpha(puff.colour, puff.alpha);
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, puff.r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Add a puff to the ship's trail, and let the old ones fade.
 * The puff sits behind the nozzles, where the drive is.
 */
export function addTrailPuff(game) {
  const ship = game.ship;
  if (ship.plume <= 0.05) {
    if (game.trail.length > 0) game.trail.shift();
    return;
  }
  game.trail.push({
    x: ship.x - Math.cos(ship.heading) * 20,
    y: ship.y - Math.sin(ship.heading) * 20,
    r: 2 + ship.plume * 2.4,
    alpha: 0.32 * ship.plume,
    colour: PALETTE.planetRim,
  });
  if (game.trail.length > 90) game.trail.shift();
}
