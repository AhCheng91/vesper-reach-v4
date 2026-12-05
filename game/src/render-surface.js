// The ground of a site: the sky with its low sun, the three ridge layers, the
// plain the rover drives on, and the dust hanging in the air.

import { PALETTE, SURFACE } from './config.js';
import { withAlpha, darken } from './render-colour.js';

const TAU = Math.PI * 2;

/** The sky: deep violet at the zenith, amber at the horizon, with a low sun. */
export function drawSky(ctx, sunX = 300) {
  const w = 1280;
  const h = SURFACE.groundTop;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#140b2c');
  sky.addColorStop(0.42, '#3a1c4e');
  sky.addColorStop(0.74, '#7d3a46');
  sky.addColorStop(1, PALETTE.planetOchre);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // The low sun, and the band of light it throws along the horizon.
  const sunY = h - 104;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 220);
  glow.addColorStop(0, withAlpha('#ffe6b8', 0.7));
  glow.addColorStop(0.22, withAlpha(PALETTE.amber, 0.34));
  glow.addColorStop(0.6, withAlpha('#c8843c', 0.12));
  glow.addColorStop(1, withAlpha('#c8843c', 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 220, 0, TAU);
  ctx.fill();

  ctx.fillStyle = withAlpha('#fff3d6', 0.9);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 26, 0, TAU);
  ctx.fill();

  // The lens band: a horizontal flare through the sun.
  const band = ctx.createLinearGradient(0, sunY, w, sunY);
  band.addColorStop(0, withAlpha(PALETTE.amber, 0));
  band.addColorStop(0.24, withAlpha('#ffd9a0', 0.22));
  band.addColorStop(0.5, withAlpha('#fff0cc', 0.3));
  band.addColorStop(0.78, withAlpha('#ffd9a0', 0.18));
  band.addColorStop(1, withAlpha(PALETTE.amber, 0));
  ctx.fillStyle = band;
  ctx.fillRect(0, sunY - 2, w, 4);
  ctx.restore();

  // The haze of the horizon.
  ctx.save();
  const haze = ctx.createLinearGradient(0, h - 150, 0, h);
  haze.addColorStop(0, withAlpha(PALETTE.planetOchre, 0));
  haze.addColorStop(1, withAlpha(PALETTE.planetOchre, 0.42));
  ctx.fillStyle = haze;
  ctx.fillRect(0, h - 150, w, 150);
  ctx.restore();
}

/** The three ridge layers: near-black, violet and ochre, each nearer than the last. */
export function drawRidges(ctx, time) {
  const layers = [
    { colour: '#140f26', height: 132, speed: 0.05, offset: 0, y: SURFACE.groundTop - 46, rough: 0.5 },
    { colour: '#221733', height: 104, speed: 0.1, offset: 120, y: SURFACE.groundTop - 14, rough: 0.7 },
    { colour: '#3d2418', height: 78, speed: 0.17, offset: 260, y: SURFACE.groundTop + 14, rough: 0.9 },
  ];
  for (const layer of layers) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-40, SURFACE.groundTop + 110);
    // A rocky profile: a few big peaks with a rough edge on top of them.
    for (let x = -40; x <= 1320; x += 10) {
      const t = (x + layer.offset + time * layer.speed * 60) * 0.0042;
      const big = Math.sin(t * 1.3) * 0.6 + Math.sin(t * 2.9 + 1.1) * 0.4;
      const rough = Math.sin(t * 17 + x * 0.05) * 0.5 + Math.sin(t * 41) * 0.5;
      const y = layer.y - big * layer.height * 0.55 - rough * layer.height * 0.16 * layer.rough;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(1320, SURFACE.groundTop + 110);
    ctx.closePath();
    ctx.fillStyle = layer.colour;
    ctx.fill();

    // The lit edge along the crest, where the low sun catches it.
    ctx.strokeStyle = withAlpha(PALETTE.planetOchre, 0.06 + layer.rough * 0.08);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
}

/** The plain the rover drives on: the ground profile filled with dark rock. */
export function drawGround(ctx, ground, siteColour) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-40, 760);
  for (const point of ground.points) {
    ctx.lineTo(point.x - 40, point.y);
  }
  ctx.lineTo(1360, 760);
  ctx.closePath();
  // The plain is rock, with only a hint of the site's colour in it.
  const fill = ctx.createLinearGradient(0, SURFACE.groundTop, 0, 760);
  fill.addColorStop(0, darken(siteColour, 0.8));
  fill.addColorStop(0.28, darken(siteColour, 0.88));
  fill.addColorStop(0.7, '#101420');
  fill.addColorStop(1, '#080a11');
  ctx.fillStyle = fill;
  ctx.fill();

  // The lit crest of the ground, catching the low sun.
  ctx.beginPath();
  ctx.moveTo(ground.points[0].x - 40, ground.points[0].y);
  for (const point of ground.points) ctx.lineTo(point.x - 40, point.y);
  ctx.strokeStyle = withAlpha(PALETTE.planetOchre, 0.5);
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Scattered stones and cracks, so the plain is not a slab.
  ctx.strokeStyle = withAlpha('#000000', 0.38);
  ctx.lineWidth = 1;
  for (let i = 0; i < 46; i += 1) {
    const t = (i * 97.13) % 1;
    const x = t * 1360 - 40;
    const y = ground.heightAt(x) + 14 + ((i * 31) % 90);
    const len = 12 + ((i * 17) % 34);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + ((i % 5) - 2) * 3);
    ctx.stroke();
  }
  ctx.fillStyle = withAlpha('#0a0d15', 0.85);
  for (let i = 0; i < 40; i += 1) {
    const t = (i * 61.7) % 1;
    const x = t * 1360 - 40;
    const y = ground.heightAt(x) + 8 + ((i * 43) % 130);
    const r = 1.5 + ((i * 7) % 4);
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.4, r, 0, 0, TAU);
    ctx.fill();
  }

  // The near ground across the bottom: a dark band that gives the plain depth.
  const near = ctx.createLinearGradient(0, 566, 0, 760);
  near.addColorStop(0, withAlpha('#05070f', 0));
  near.addColorStop(0.45, withAlpha('#05070f', 0.62));
  near.addColorStop(1, withAlpha('#020309', 0.94));
  ctx.fillStyle = near;
  ctx.fillRect(0, 566, 1280, 194);
  ctx.restore();
}

/** The dust motes drifting through the air. */
export function drawSurfaceDust(ctx, time) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 70; i += 1) {
    const seed = i * 97.31;
    const x = ((seed * 13 + time * (14 + (i % 7) * 6)) % 1360) - 40;
    const y = 140 + ((seed * 29) % 420) + Math.sin(time * 0.8 + i) * 9;
    const r = 0.6 + ((i * 7) % 5) * 0.4;
    ctx.fillStyle = withAlpha(PALETTE.ice, 0.08 + ((i * 3) % 7) * 0.03);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}
