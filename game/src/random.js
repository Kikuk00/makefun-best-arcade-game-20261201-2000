// Wispkeeper — Ember Harvest: a small seeded random generator.
// One mulberry32 stream drives the starfield and the deterministic
// screenshot scenes, so the same seed always paints the same night.

export function makeRng(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, low, high) {
  return low + rng() * (high - low);
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}

export function pickWeighted(rng, entries) {
  let total = 0;
  for (const entry of entries) total += entry.weight;
  let roll = rng() * total;
  for (const entry of entries) {
    roll -= entry.weight;
    if (roll <= 0) return entry.value;
  }
  return entries[entries.length - 1].value;
}

export function randomAngle(rng) {
  return rng() * Math.PI * 2;
}

export function randomPointInArena(rng, width, height, margin) {
  return {
    x: range(rng, margin, width - margin),
    y: range(rng, margin, height - margin),
  };
}

// A point on the arena edge, used to spawn motes just out of sight
// so they drift in instead of popping up on top of the player.
export function randomEdgePoint(rng, width, height, margin) {
  const side = Math.floor(rng() * 4);
  if (side === 0) return { x: range(rng, 0, width), y: -margin };
  if (side === 1) return { x: width + margin, y: range(rng, 0, height) };
  if (side === 2) return { x: range(rng, 0, width), y: height + margin };
  return { x: -margin, y: range(rng, 0, height) };
}

export function shuffleInPlace(rng, list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}
