// The ending: the Gate woken with four shards, its broken ring lit cyan and
// amber, and the four shard beams converging on it from around the sector.

import { PALETTE } from './config.js';
import { SITES } from './sector.js';
import { withAlpha } from './render-colour.js';

const TAU = Math.PI * 2;

/**
 * The gate, awake: a colossal broken ring with the shard beams converging.
 * The beams run from each shard-bearing site to the gate's centre.
 */
export function drawGateAwake(ctx, gate, time) {
  // A woken gate is colossal: the ring stands twice the size it did before.
  const r = gate.radius * 2.1;

  // The deep glow of a woken gate.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const halo = ctx.createRadialGradient(gate.x, gate.y, r * 0.2, gate.x, gate.y, r * 3.4);
  halo.addColorStop(0, withAlpha(PALETTE.planetRim, 0.34));
  halo.addColorStop(0.3, withAlpha(PALETTE.nebulaTeal, 0.2));
  halo.addColorStop(0.62, withAlpha(PALETTE.amber, 0.1));
  halo.addColorStop(1, withAlpha(PALETTE.planetRim, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(gate.x, gate.y, r * 3.4, 0, TAU);
  ctx.fill();
  ctx.restore();

  drawShardBeams(ctx, gate, time);
  drawGateHeart(ctx, gate, time);

  // The ring itself: broken, heavy, and lit along its inner edge.
  ctx.save();
  ctx.translate(gate.x, gate.y);
  ctx.rotate(-0.18);
  ctx.strokeStyle = withAlpha('#1d3145', 0.95);
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0.12, TAU - 0.46);
  ctx.stroke();

  // The lit inner edge, in cyan, and a second in amber outside it.
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = withAlpha(PALETTE.planetRim, 0.9);
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, 0, r - 9, 0.12, TAU - 0.46);
  ctx.stroke();
  ctx.strokeStyle = withAlpha(PALETTE.amber, 0.6);
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, r + 10, 0.3, TAU - 0.64);
  ctx.stroke();

  // The ribs of the structure, catching the light.
  for (let i = 0; i < 16; i += 1) {
    const a = 0.15 + (i / 16) * (TAU - 0.6);
    const pulse = 0.25 + 0.75 * Math.abs(Math.sin(time * 1.1 + i * 0.7));
    ctx.strokeStyle = withAlpha(PALETTE.planetRim, 0.3 * pulse);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r - 11), Math.sin(a) * (r - 11));
    ctx.lineTo(Math.cos(a) * (r + 11), Math.sin(a) * (r + 11));
    ctx.stroke();
  }

  // The break in the ring, where the shards seat.
  const gap = TAU - 0.46;
  ctx.strokeStyle = withAlpha(PALETTE.crystal, 0.55 + 0.35 * Math.sin(time * 2.2));
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r, gap - 0.2, gap + 0.2);
  ctx.stroke();

  // The four shard lights seated in the break.
  for (let i = 0; i < 4; i += 1) {
    const a = gap + (i - 1.5) * 0.09;
    const pulse = 0.4 + 0.6 * Math.abs(Math.sin(time * 2.6 + i * 1.2));
    ctx.fillStyle = withAlpha(PALETTE.crystal, pulse);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 4.2, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** Small overlays for the woken gate: the breathing heart, three ripples and the seated shards. */
function drawGateHeart(ctx, gate, time) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Three faint ripple circles, travelling outward inside the ring.
  for (let i = 0; i < 3; i += 1) {
    const phase = (time * 0.18 + i / 3) % 1;
    const radius = 18 + phase * 78;
    ctx.strokeStyle = withAlpha(PALETTE.planetRim, 0.28 * (1 - phase));
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(gate.x, gate.y, radius, 0, TAU);
    ctx.stroke();
  }

  // The heart: a soft breathing glow and the central crystal.
  const breath = 0.5 + 0.5 * Math.sin(time * 1.3);
  const halo = ctx.createRadialGradient(gate.x, gate.y, 0, gate.x, gate.y, 34 + breath * 10);
  halo.addColorStop(0, withAlpha('#e8fff8', 0.5 + breath * 0.25));
  halo.addColorStop(0.45, withAlpha(PALETTE.crystal, 0.22 + breath * 0.12));
  halo.addColorStop(1, withAlpha(PALETTE.crystal, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(gate.x, gate.y, 34 + breath * 10, 0, TAU);
  ctx.fill();

  drawShardDiamond(ctx, gate.x, gate.y, 18, time * 0.4, 1);
  ctx.restore();

  // The four shard crystals, orbiting the heart evenly and slowly turning.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const orbit = 96;
  const turn = time * 0.16;
  for (let i = 0; i < 4; i += 1) {
    const a = turn + (i / 4) * TAU;
    const x = gate.x + Math.cos(a) * orbit;
    const y = gate.y + Math.sin(a) * orbit;
    drawShardDiamond(ctx, x, y, 13, a + time * 0.9, 0.9);
  }
  ctx.restore();
}

/** A shard crystal: a small diamond with a soft cyan glow around it. */
function drawShardDiamond(ctx, x, y, size, angle, alpha) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, size * 2.4);
  glow.addColorStop(0, withAlpha(PALETTE.crystal, 0.38 * alpha));
  glow.addColorStop(0.5, withAlpha(PALETTE.planetRim, 0.14 * alpha));
  glow.addColorStop(1, withAlpha(PALETTE.crystal, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, size * 2.4, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = withAlpha(PALETTE.crystal, 0.95 * alpha);
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.62, 0);
  ctx.lineTo(0, size);
  ctx.lineTo(-size * 0.62, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = withAlpha('#e8fff8', 0.8 * alpha);
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

/** The four shard beams, running from the shard sites to the gate's centre. */
function drawShardBeams(ctx, gate, time) {
  const shardSites = SITES.filter((site) => site.holds.includes('RELIC SHARD'));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [i, site] of shardSites.entries()) {
    const travel = (time * 0.5 + i * 0.25) % 1;
    const gradient = ctx.createLinearGradient(site.x, site.y, gate.x, gate.y);
    gradient.addColorStop(0, withAlpha(PALETTE.crystal, 0.12));
    gradient.addColorStop(0.5, withAlpha(PALETTE.crystal, 0.28 * (1 - travel * 0.5)));
    gradient.addColorStop(1, withAlpha('#e8fff8', 0.7 * (1 - travel * 0.55)));
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 3 + (1 - travel) * 4;
    ctx.beginPath();
    ctx.moveTo(site.x, site.y);
    ctx.lineTo(gate.x, gate.y);
    ctx.stroke();

    // The shard itself, running along the beam towards the gate.
    const head = travel;
    const hx = site.x + (gate.x - site.x) * head;
    const hy = site.y + (gate.y - site.y) * head;
    const glow = ctx.createRadialGradient(hx, hy, 0, hx, hy, 22);
    glow.addColorStop(0, withAlpha('#e8fff8', 0.9));
    glow.addColorStop(0.35, withAlpha(PALETTE.crystal, 0.4));
    glow.addColorStop(1, withAlpha(PALETTE.crystal, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(hx, hy, 22, 0, TAU);
    ctx.fill();
  }

  // The heart of the gate, where the beams meet.
  const heart = ctx.createRadialGradient(gate.x, gate.y, 0, gate.x, gate.y, 90);
  heart.addColorStop(0, withAlpha('#ffffff', 0.85));
  heart.addColorStop(0.2, withAlpha(PALETTE.crystal, 0.5));
  heart.addColorStop(0.55, withAlpha(PALETTE.planetRim, 0.18));
  heart.addColorStop(1, withAlpha(PALETTE.planetRim, 0));
  ctx.fillStyle = heart;
  ctx.beginPath();
  ctx.arc(gate.x, gate.y, 90, 0, TAU);
  ctx.fill();
  ctx.restore();
}
