// The hint bar's site chips: the nine sites by number, with the current target lit.

import { SITES } from './sector.js';

/** Write the hint bar's site chips, with the current target highlighted. */
export function writeSiteChips(hud, targetId) {
  if (hud.siteChips.childElementCount !== SITES.length) {
    hud.siteChips.textContent = '';
    SITES.forEach((site, index) => {
      const chip = document.createElement('span');
      chip.className = 'chip';
      chip.dataset.siteId = site.id;
      chip.textContent = `${index + 1} ${chipName(site.name)}`;
      hud.siteChips.append(chip);
    });
  }
  for (const chip of hud.siteChips.children) {
    chip.classList.toggle('on', chip.dataset.siteId === targetId);
  }
}

/** The short name a chip carries, so nine of them fit across the bar. */
function chipName(name) {
  const short = {
    'Kepler-9b': 'KEPLER-9B',
    'Vesta Relay': 'VESTA RELAY',
    Nacre: 'NACRE',
    'Orison Waystation': 'ORISON',
    'Cygnus Drift': 'CYGNUS',
    'Halcyon Ruins': 'HALCYON',
    Marrow: 'MARROW',
    'Solace Deep': 'SOLACE',
    'The Gate': 'THE GATE',
  };
  return short[name] ?? name.toUpperCase();
}
