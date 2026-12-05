// The Tessaly Deep — nine sites, what they hold, and how they lie to one another.
// Positions are in sector space: stage pixels, with the sector's middle at (640, 360).

import { PALETTE } from './config.js';

/**
 * One site of the Deep.
 *   id        a short key the game uses
 *   name      the name on the chart and in the log
 *   kind      'planet' | 'moon' | 'station' | 'belt' | 'world' | 'deposit' | 'gate'
 *   x, y      its position in sector space
 *   radius    how big it is drawn, in pixels
 *   colour    the colour it is drawn in
 *   holds     what it holds, as a tag the log shows
 *   lore      one line about the place
 *   links     the ids of the sites it trades routes with
 */
export const SITES = [
  {
    id: 'kepler9b',
    name: 'Kepler-9b',
    kind: 'planet',
    x: 855,
    y: 210,
    radius: 100,
    colour: PALETTE.planetOchre,
    holds: 'OCHRE DUST · ORICHITE',
    lore: 'A ringed ochre giant, older than the survey and entirely uninterested in it.',
    links: ['vesta', 'orison', 'cygnus'],
  },
  {
    id: 'vesta',
    name: 'Vesta Relay',
    kind: 'station',
    x: 585,
    y: 130,
    radius: 40,
    colour: PALETTE.ice,
    holds: 'DERELICT CACHE',
    lore: 'A relay station nobody came back to; its lockers are still warm.',
    links: ['kepler9b', 'nacre', 'orison'],
  },
  {
    id: 'nacre',
    name: 'Nacre',
    kind: 'moon',
    x: 330,
    y: 215,
    radius: 52,
    colour: PALETTE.ice,
    holds: 'WATER ICE · NITROGEN',
    lore: 'An ice moon with a cracked shell of mother-of-pearl frost.',
    links: ['vesta', 'marrow', 'cygnus'],
  },
  {
    id: 'orison',
    name: 'Orison Waystation',
    kind: 'station',
    x: 655,
    y: 395,
    radius: 46,
    colour: PALETTE.amber,
    holds: 'TRADE · FUEL · REPAIRS',
    lore: 'A waystation built where four routes cross, and busy anyway.',
    links: ['kepler9b', 'vesta', 'cygnus', 'solace'],
  },
  {
    id: 'cygnus',
    name: 'Cygnus Drift',
    kind: 'belt',
    x: 395,
    y: 440,
    radius: 58,
    colour: PALETTE.muted,
    holds: 'NICKEL-IRON · ICE',
    lore: 'A slow river of rock that has been falling here for a long time.',
    links: ['kepler9b', 'nacre', 'orison', 'marrow'],
  },
  {
    id: 'halcyon',
    name: 'Halcyon Ruins',
    kind: 'deposit',
    x: 880,
    y: 420,
    radius: 46,
    colour: PALETTE.crystal,
    holds: 'RELIC SHARD · 1 OF 4',
    lore: 'A shard of the old gate, standing upright in the dust like a monument.',
    links: ['kepler9b', 'solace', 'gate'],
  },
  {
    id: 'marrow',
    name: 'Marrow',
    kind: 'world',
    x: 215,
    y: 330,
    radius: 46,
    colour: PALETTE.alert,
    holds: 'SILICATES · STORM BELT',
    lore: 'A red storm world; the dust is glass and it cuts the hull.',
    links: ['nacre', 'cygnus'],
  },
  {
    id: 'solace',
    name: 'Solace Deep',
    kind: 'deposit',
    x: 520,
    y: 440,
    radius: 46,
    colour: PALETTE.planetRim,
    holds: 'HE-3 SEEP · RELIC SHARD',
    lore: 'Helium seeps up through the crust and keeps the dark cold.',
    links: ['orison', 'halcyon', 'gate'],
  },
  {
    id: 'gate',
    name: 'The Gate',
    kind: 'gate',
    x: 790,
    y: 490,
    radius: 58,
    colour: PALETTE.planetRim,
    holds: 'FOUR SHARDS · THE WAY OUT',
    lore: 'A broken ring older than the Deep, waiting for its four pieces.',
    links: ['halcyon', 'solace'],
  },
];

/** The sites by id. */
export const SITE_BY_ID = new Map(SITES.map((site) => [site.id, site]));

/** The id of the site a player number (1-9) targets. */
export function siteIdForNumber(n) {
  const site = SITES[n - 1];
  return site ? site.id : null;
}

/** The distance between two points, in stage pixels. */
export function distanceOfPoints(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

/** The sites a given site links to, in chart order. */
export function neighboursOf(site) {
  return site.links.map((id) => SITE_BY_ID.get(id)).filter(Boolean);
}

/** The site the survey starts at: Orison Waystation, the friendly one. */
export const START_SITE_ID = 'orison';
