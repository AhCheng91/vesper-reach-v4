// Colour helpers for the canvas: alpha, lightening, darkening and mixing.
// The palette is fixed by the brief, so these only ever work on hex or rgb strings.

/** A colour with an alpha applied. */
export function withAlpha(colour, alpha) {
  const [r, g, b] = hexToRgb(colour);
  return `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
}

/** A colour lightened towards white. */
export function lighten(colour, amount) {
  return mix(colour, '#ffffff', amount);
}

/** A colour darkened towards the deep. */
export function darken(colour, amount) {
  return mix(colour, '#05070f', amount);
}

/** Two colours mixed; `t` of 0 keeps `a`, 1 gives `b`. */
export function mix(a, b, t) {
  const pa = hexToRgb(a);
  const pb = hexToRgb(b);
  const r = Math.round(pa[0] + (pb[0] - pa[0]) * t);
  const g = Math.round(pa[1] + (pb[1] - pa[1]) * t);
  const blue = Math.round(pa[2] + (pb[2] - pa[2]) * t);
  return `rgb(${r},${g},${blue})`;
}

/** A hex colour as three numbers. */
export function hexToRgb(colour) {
  const hex = colour.replace('#', '');
  const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
