// The rocky bodies of the Tessaly Deep: planets with a hard terminator and a rim
// light, the rings of Kepler-9b, and the belt of Cygnus Drift.

import { PALETTE } from './config.js';
import { withAlpha, lighten, darken } from './render-colour.js';

const TAU = Math.PI * 2;

/** A planet: a lit sphere with a hard terminator, a rim light, bands and an atmosphere. */
export function drawPlanet(ctx, site, colour, dim) {
  const r = site.radius;
  const light = { x: -0.55, y: -0.62 };

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const halo = ctx.createRadialGradient(site.x, site.y, r * 0.86, site.x, site.y, r * 1.62);
  halo.addColorStop(0, withAlpha(colour, 0.2 * dim));
  halo.addColorStop(0.5, withAlpha(colour, 0.07 * dim));
  halo.addColorStop(1, withAlpha(colour, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(site.x, site.y, r * 1.62, 0, TAU);
  ctx.fill();
  ctx.restore();

  if (site.id === 'kepler9b') drawRings(ctx, site, dim);

  ctx.save();
  ctx.beginPath();
  ctx.arc(site.x, site.y, r, 0, TAU);
  ctx.clip();

  const body = ctx.createRadialGradient(
    site.x + light.x * r * 0.78,
    site.y + light.y * r * 0.78,
    r * 0.05,
    site.x + light.x * r * 0.18,
    site.y + light.y * r * 0.18,
    r * 1.28,
  );
  body.addColorStop(0, withAlpha(lighten(colour, 0.58), dim));
  body.addColorStop(0.34, withAlpha(lighten(colour, 0.24), dim));
  body.addColorStop(0.62, withAlpha(colour, dim));
  body.addColorStop(0.85, withAlpha(darken(colour, 0.3), dim));
  body.addColorStop(1, withAlpha(darken(colour, 0.62), dim));
  ctx.fillStyle = body;
  ctx.fillRect(site.x - r, site.y - r, r * 2, r * 2);

  drawPlanetBands(ctx, site, colour, dim);
  drawPlanetCraters(ctx, site, colour, dim);
  drawNightSide(ctx, site, light, r);

  // The rim light along the lit edge.
  ctx.globalCompositeOperation = 'lighter';
  const rimA = Math.atan2(light.y, light.x);
  ctx.strokeStyle = withAlpha(PALETTE.planetRim, 0.95 * dim);
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(site.x, site.y, r - 1, rimA - 1.2, rimA + 1.2);
  ctx.stroke();
  ctx.strokeStyle = withAlpha(PALETTE.planetRim, 0.26 * dim);
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(site.x, site.y, r + 2, rimA - 1.05, rimA + 1.05);
  ctx.stroke();
  ctx.restore();
}

/** The surface bands of a planet: broad, soft, barely there. */
function drawPlanetBands(ctx, site, colour, dim) {
  ctx.globalAlpha = 0.2 * dim;
  for (let i = 0; i < 5; i += 1) {
    const y = site.y - site.radius + ((i + 0.5) / 5) * site.radius * 2;
    const h = site.radius * (0.07 + ((i * 13) % 7) / 46);
    ctx.fillStyle = i % 2 === 0 ? lighten(colour, 0.16) : darken(colour, 0.42);
    ctx.beginPath();
    ctx.ellipse(site.x, y, site.radius * 1.02, h, 0, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The craters of a planet: soft shadows, so the sphere reads as a world. */
function drawPlanetCraters(ctx, site, colour, dim) {
  const r = site.radius;
  const craters = [
    [0.28, -0.22, 0.17], [-0.34, 0.18, 0.12], [0.12, 0.42, 0.09],
    [-0.5, -0.4, 0.1], [0.5, 0.3, 0.07], [-0.12, -0.55, 0.06],
  ];
  for (const [cx, cy, cr] of craters) {
    const x = site.x + cx * r;
    const y = site.y + cy * r;
    const shadow = ctx.createRadialGradient(x - cr * r * 0.3, y - cr * r * 0.3, 0, x, y, cr * r);
    shadow.addColorStop(0, withAlpha(darken(colour, 0.55), 0.3 * dim));
    shadow.addColorStop(1, withAlpha(darken(colour, 0.55), 0));
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.arc(x, y, cr * r, 0, TAU);
    ctx.fill();
  }
}

/** The night side of a planet: the terminator, hard against the light. */
function drawNightSide(ctx, site, light, r) {
  ctx.globalCompositeOperation = 'source-over';
  const night = ctx.createRadialGradient(
    site.x + light.x * r * 1.05,
    site.y + light.y * r * 1.05,
    r * 0.05,
    site.x + light.x * r * 1.05,
    site.y + light.y * r * 1.05,
    r * 1.62,
  );
  night.addColorStop(0, withAlpha('#02030a', 0.94));
  night.addColorStop(0.42, withAlpha('#02030a', 0.72));
  night.addColorStop(0.72, withAlpha('#02030a', 0.2));
  night.addColorStop(1, withAlpha('#02030a', 0));
  ctx.fillStyle = night;
  ctx.fillRect(site.x - r, site.y - r, r * 2, r * 2);
}

/** The five ellipse rings of Kepler-9b, drawn with gaps and a second faint set. */
function drawRings(ctx, site, dim) {
  const r = site.radius;
  ctx.save();
  ctx.translate(site.x, site.y);
  ctx.rotate(-0.26);
  for (let i = 0; i < 5; i += 1) {
    const rx = r * (1.38 + i * 0.16);
    const ry = rx * 0.3;
    const gap = i === 2 ? 0.55 : 0;
    ctx.strokeStyle = withAlpha(i % 2 === 0 ? '#e8c79a' : '#b98a52', (0.5 - i * 0.06) * dim);
    ctx.lineWidth = 2.4 - i * 0.22;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, gap, TAU - gap);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i += 1) {
    const rx = r * (1.38 + i * 0.16);
    const ry = rx * 0.3;
    ctx.strokeStyle = withAlpha(PALETTE.starlight, (0.14 - i * 0.015) * dim);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

/** The loose rocks that make Cygnus Drift a belt rather than a dot. */
export function drawBeltField(ctx, backdrop, site, time, known = true) {
  const rocks = backdrop.belt;
  const dim = known ? 1 : 0.62;

  ctx.save();
  ctx.translate(site.x, site.y);
  ctx.rotate(-0.22);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i += 1) {
    const rx = site.radius * (1.05 + i * 0.3);
    const haze = ctx.createRadialGradient(0, 0, rx * 0.4, 0, 0, rx);
    haze.addColorStop(0, withAlpha(PALETTE.nebulaTeal, 0.05 * dim));
    haze.addColorStop(1, withAlpha(PALETTE.nebulaTeal, 0));
    ctx.fillStyle = haze;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, rx * 0.58, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  for (const rock of rocks) {
    const angle = rock.drift * TAU + time * rock.spinRate;
    const orbit = site.radius * (1.05 + rock.band * 0.75);
    ctx.save();
    ctx.translate(Math.cos(angle) * orbit, Math.sin(angle) * orbit * 0.58);
    ctx.rotate(angle);
    ctx.fillStyle = withAlpha('#2b3346', rock.alpha * dim);
    ctx.beginPath();
    for (let i = 0; i < rock.shape; i += 1) {
      const a = (i / rock.shape) * TAU;
      const r = rock.r * (0.72 + ((i * 37) % 11) / 22);
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = withAlpha(PALETTE.ice, rock.alpha * 0.32 * dim);
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.restore();
  }

  // The small dark world at the heart of the drift.
  const core = ctx.createRadialGradient(-site.radius * 0.1, -site.radius * 0.12, 1, 0, 0, site.radius * 0.3);
  core.addColorStop(0, withAlpha('#5d6a80', dim));
  core.addColorStop(1, withAlpha('#141a26', dim));
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, site.radius * 0.3, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = withAlpha(PALETTE.planetRim, 0.55 * dim);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, site.radius * 0.3 - 0.5, -2.4, -0.9);
  ctx.stroke();

  ctx.restore();
}
