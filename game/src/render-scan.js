// The scan wavefront: three concentric rings expanding from the ship, with a bright
// leading edge, a sweep line, and the sites it has just passed flaring cyan.

import { PALETTE } from './config.js';
import { withAlpha } from './render-colour.js';

const TAU = Math.PI * 2;

/**
 * Draw a scan wavefront.
 *   wavefront  { x, y, age, duration, range, radius, rings }  the wavefront's state
 *   sites      the sites it has passed, with how long each has been flaring
 */
export function drawScanPulse(ctx, wavefront, sites = []) {
  if (!wavefront) return;
  const t = Math.max(0, Math.min(1, wavefront.age / wavefront.duration));
  const radius = wavefront.radius;
  if (radius < 1) return;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // The three rings, each a little behind the leading edge.
  wavefront.rings.forEach((r, i) => {
    if (r < 2) return;
    const alpha = (0.2 - i * 0.055) * (1 - t * 0.6);
    ctx.strokeStyle = withAlpha(PALETTE.planetRim, alpha);
    ctx.lineWidth = 4 - i * 1.1;
    ctx.beginPath();
    ctx.arc(wavefront.x, wavefront.y, r, 0, TAU);
    ctx.stroke();
  });

  // The bright leading edge.
  const edge = ctx.createRadialGradient(
    wavefront.x, wavefront.y, Math.max(0, radius - 12),
    wavefront.x, wavefront.y, radius + 2,
  );
  edge.addColorStop(0, withAlpha(PALETTE.planetRim, 0));
  edge.addColorStop(0.75, withAlpha(PALETTE.planetRim, 0.2 * (1 - t * 0.6)));
  edge.addColorStop(1, withAlpha('#dff6ff', 0.6 * (1 - t * 0.55)));
  ctx.fillStyle = edge;
  ctx.beginPath();
  ctx.arc(wavefront.x, wavefront.y, radius + 2, 0, TAU);
  ctx.fill();

  ctx.strokeStyle = withAlpha('#dff6ff', 0.6 * (1 - t * 0.55));
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(wavefront.x, wavefront.y, radius, 0, TAU);
  ctx.stroke();
  ctx.restore();

  // The sweep line, turning with the wavefront.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const sweep = wavefront.age * 2.1;
  const gradient = ctx.createLinearGradient(
    wavefront.x, wavefront.y,
    wavefront.x + Math.cos(sweep) * radius,
    wavefront.y + Math.sin(sweep) * radius,
  );
  gradient.addColorStop(0, withAlpha(PALETTE.planetRim, 0.45 * (1 - t * 0.5)));
  gradient.addColorStop(1, withAlpha(PALETTE.planetRim, 0));
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(wavefront.x, wavefront.y);
  ctx.lineTo(wavefront.x + Math.cos(sweep) * radius, wavefront.y + Math.sin(sweep) * radius);
  ctx.stroke();
  ctx.restore();

  // The sites the wavefront has passed, flaring.
  for (const site of sites) {
    const flare = Math.max(0, 1 - site.flareAge / 0.4);
    if (flare <= 0) continue;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const halo = ctx.createRadialGradient(site.x, site.y, 0, site.x, site.y, site.radius * 2);
    halo.addColorStop(0, withAlpha(PALETTE.planetRim, 0.45 * flare));
    halo.addColorStop(0.4, withAlpha(PALETTE.planetRim, 0.2 * flare));
    halo.addColorStop(1, withAlpha(PALETTE.planetRim, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius * 2, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}
