// The deep behind the Deep: the nebula, the dust band and three parallax star
// layers. Everything here is built once from the seeded PRNG and drawn every frame.

import { PALETTE, STAGE } from './config.js';
import { withAlpha } from './render-colour.js';

const TAU = Math.PI * 2;

/** The background layers, built once from the seeded PRNG. */
export function buildBackdrop(rng) {
  const nebula = [];
  for (let i = 0; i < 6; i += 1) {
    nebula.push({
      x: rng() * STAGE.width,
      y: rng() * STAGE.height,
      r: 260 + rng() * 340,
      colour: i % 2 === 0 ? PALETTE.nebulaViolet : PALETTE.nebulaTeal,
      alpha: 0.16 + rng() * 0.2,
    });
  }
  const dust = [];
  for (let i = 0; i < 26; i += 1) {
    dust.push({
      x: rng() * STAGE.width,
      y: 40 + rng() * (STAGE.height - 120),
      w: 120 + rng() * 260,
      h: 26 + rng() * 70,
      tilt: (rng() - 0.5) * 0.5,
      alpha: 0.04 + rng() * 0.07,
    });
  }
  const layers = [
    { depth: 0.24, count: 150, size: [0.6, 1.05], alpha: 0.45 },
    { depth: 0.5, count: 140, size: [0.8, 1.4], alpha: 0.68 },
    { depth: 0.9, count: 130, size: [1.0, 1.9], alpha: 0.95 },
  ].map((layer) => {
    const stars = [];
    for (let i = 0; i < layer.count; i += 1) {
      stars.push({
        x: rng() * STAGE.width,
        y: rng() * STAGE.height,
        r: layer.size[0] + rng() * (layer.size[1] - layer.size[0]),
        phase: rng() * TAU,
        twinkle: 0.4 + rng() * 1.4,
        flare: rng() < 0.045,
        warm: rng() < 0.16,
      });
    }
    return { depth: layer.depth, alpha: layer.alpha, stars };
  });
  const belt = [];
  for (let i = 0; i < 90; i += 1) {
    belt.push({
      r: 1.4 + rng() * 3.2,
      spinRate: 0.16 + rng() * 0.34,
      shape: 3 + Math.floor(rng() * 3),
      alpha: 0.5 + rng() * 0.5,
      band: rng(),
      drift: rng(),
    });
  }
  const motes = [];
  for (let i = 0; i < 40; i += 1) {
    motes.push({ x: rng() * STAGE.width, y: rng() * STAGE.height, r: 0.5 + rng() * 1.1, alpha: 0.1 + rng() * 0.25 });
  }
  return { nebula, dust, layers, belt, motes };
}

/** The nebula and the dust band, behind everything. */
export function drawNebula(ctx, backdrop, time) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const cloud of backdrop.nebula) {
    const pulse = 1 + Math.sin(time * 0.14 + cloud.x * 0.01) * 0.06;
    const gradient = ctx.createRadialGradient(cloud.x, cloud.y, 0, cloud.x, cloud.y, cloud.r * pulse);
    gradient.addColorStop(0, withAlpha(cloud.colour, cloud.alpha));
    gradient.addColorStop(0.45, withAlpha(cloud.colour, cloud.alpha * 0.42));
    gradient.addColorStop(1, withAlpha(cloud.colour, 0));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(cloud.x, cloud.y, cloud.r * pulse, 0, TAU);
    ctx.fill();
  }
  for (const band of backdrop.dust) {
    ctx.save();
    ctx.translate(band.x, band.y);
    ctx.rotate(band.tilt);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, band.w);
    gradient.addColorStop(0, withAlpha(PALETTE.nebulaViolet, band.alpha));
    gradient.addColorStop(1, withAlpha(PALETTE.nebulaViolet, 0));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.ellipse(0, 0, band.w, band.h, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** The three parallax star layers, with a few cross flares. */
export function drawStars(ctx, backdrop, time, camera = { x: 0, y: 0 }) {
  for (const layer of backdrop.layers) {
    for (const star of layer.stars) {
      const x = wrap(star.x - camera.x * layer.depth, STAGE.width);
      const y = wrap(star.y - camera.y * layer.depth, STAGE.height);
      const twinkle = 0.72 + Math.sin(time * star.twinkle + star.phase) * 0.28;
      const alpha = layer.alpha * twinkle;
      ctx.fillStyle = star.warm ? withAlpha('#ffe6c2', alpha) : withAlpha(PALETTE.starlight, alpha);
      ctx.beginPath();
      ctx.arc(x, y, star.r, 0, TAU);
      ctx.fill();
      if (star.flare) {
        ctx.strokeStyle = withAlpha(PALETTE.starlight, alpha * 0.5);
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(x - star.r * 4, y);
        ctx.lineTo(x + star.r * 4, y);
        ctx.moveTo(x, y - star.r * 4);
        ctx.lineTo(x, y + star.r * 4);
        ctx.stroke();
      }
    }
  }
}

/** The drifting dust motes that sit over the stars. */
export function drawMotes(ctx, backdrop, time) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const mote of backdrop.motes) {
    const y = wrap(mote.y + time * 5, STAGE.height);
    const x = wrap(mote.x + Math.sin(time * 0.3 + mote.y) * 14, STAGE.width);
    ctx.fillStyle = withAlpha(PALETTE.ice, mote.alpha * (0.6 + 0.4 * Math.sin(time + mote.x)));
    ctx.beginPath();
    ctx.arc(x, y, mote.r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** A number wrapped into a range, for the parallax layers. */
function wrap(value, limit) {
  return ((value % limit) + limit) % limit;
}
