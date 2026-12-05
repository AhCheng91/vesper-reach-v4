// The score of a run, and the best this machine has seen. The hosted site blocks
// storage, so every read and write is guarded.

/** The best score this machine has seen, or 0. */
export function readBestScore() {
  try {
    const raw = window.localStorage.getItem('vesper-reach-best');
    const value = Number.parseInt(raw ?? '', 10);
    return Number.isFinite(value) ? value : 0;
  } catch {
    return 0;
  }
}

/** Keep the best score, if this machine will let us. */
export function writeBestScore(score) {
  try {
    window.localStorage.setItem('vesper-reach-best', String(score));
  } catch {
    /* the hosted site blocks cookies; the score simply is not kept */
  }
}
