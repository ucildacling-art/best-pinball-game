// Deterministic seeded Mulberry32 PRNG for reproducible gameplay and particle effects.

export function createSeededRng(initialSeed = 20261208) {
  let state = (initialSeed >>> 0) || 1;

  function nextFloat() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function nextRange(min, max) {
    return min + nextFloat() * (max - min);
  }

  function nextInt(min, max) {
    return Math.floor(nextRange(min, max + 1));
  }

  function pick(list) {
    if (!list || list.length === 0) return undefined;
    return list[Math.floor(nextFloat() * list.length)];
  }

  function nextSigned() {
    return nextFloat() * 2 - 1;
  }

  return {
    nextFloat,
    nextRange,
    nextInt,
    nextSigned,
    pick,
  };
}
