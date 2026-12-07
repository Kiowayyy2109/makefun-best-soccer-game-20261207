// random.js — a tiny seeded random source (mulberry32). Live play seeds it
// from the clock; screenshot poses seed it fixed so a pose is the same
// render every time it is taken.

export function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Random in [min, max) from a generator made by mulberry32. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** Pick one item from a list with the generator. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}
