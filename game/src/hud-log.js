// The discovery log panel: the entries, newest first, and the latest find.
// LATEST FIND always reads item + value, never a bare tag or a sentence.

import { formatClock } from './config.js';

/** Write the discovery log: newest first, with the newest entry marked. */
export function writeLog(hud, entries) {
  hud.logCount.textContent = `${String(entries.length).padStart(2, '0')} ENTRIES`;
  hud.logList.textContent = '';
  entries.slice(0, 9).forEach((entry, index) => {
    const row = document.createElement('div');
    row.className = index === 0 ? 'log-entry newest' : 'log-entry';

    const meta = document.createElement('div');
    meta.className = 'log-meta';
    const time = document.createElement('span');
    time.className = 'log-time';
    time.textContent = `T+${formatClock(entry.time)}`;
    const tag = document.createElement('span');
    tag.className = `log-tag ${entry.tag.toLowerCase()}`;
    tag.textContent = entry.tag;
    meta.append(time, tag);

    const text = document.createElement('div');
    text.className = 'log-text';
    text.textContent = entry.text;

    row.append(meta, text);
    hud.logList.append(row);
  });

  const latest = entries[0];
  hud.latestFind.querySelector('.latest-text').textContent = latest ? latestFindOf(latest) : '—';
}

/** The item and the value of a find, as the LATEST FIND line reads it. */
export function latestFindOf(entry) {
  if (entry.find) return `${entry.find.item} · ${entry.find.value}`;
  return `${entry.tag} · ${entry.text}`;
}
