// A tiny deterministic random source (mulberry32) so a seed always deals the
// same tide: the same seed replays the same waves, spawns and starfield.

/** Make a random function from a 32-bit seed; every call returns [0, 1). */
export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function random() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one entry of `list` with `random`. */
export function pickRandom(random, list) {
  return list[Math.floor(random() * list.length) % list.length];
}

/** An angle in [0, 2PI) from `random`. */
export function randomAngle(random) {
  return random() * Math.PI * 2;
}
