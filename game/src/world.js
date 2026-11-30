// world.js — the Ashen Vale: seeded terrain, emberwood trees, stones, berry bushes.
import { CONFIG } from './config.js';

/** mulberry32: a tiny deterministic RNG so every fresh load grows the same Vale. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorld(seed = CONFIG.seed) {
  const rand = mulberry32(seed);
  const trees = [];
  const stones = [];
  const bushes = [];
  const embers = [];
  // Keep the centre clearing (the camp) free of resources.
  const clear = (x, y) => Math.hypot(x - CONFIG.worldW / 2, y - CONFIG.worldH / 2) > 260;
  for (let i = 0; i < 46; i++) {
    const x = 80 + rand() * (CONFIG.worldW - 160);
    const y = 140 + rand() * (CONFIG.worldH - 260);
    if (clear(x, y)) trees.push({ x, y, hp: 3, maxHp: 3, sway: rand() * Math.PI * 2 });
  }
  for (let i = 0; i < 26; i++) {
    const x = 80 + rand() * (CONFIG.worldW - 160);
    const y = 140 + rand() * (CONFIG.worldH - 260);
    if (clear(x, y)) stones.push({ x, y, hp: 2, maxHp: 2 });
  }
  for (let i = 0; i < 18; i++) {
    const x = 80 + rand() * (CONFIG.worldW - 160);
    const y = 140 + rand() * (CONFIG.worldH - 260);
    if (clear(x, y)) bushes.push({ x, y, hp: 2, maxHp: 2 });
  }
  for (let i = 0; i < 90; i++) {
    embers.push({ x: rand() * CONFIG.worldW, y: rand() * CONFIG.worldH, s: 1 + rand() * 2.5, v: 12 + rand() * 26, drift: rand() * Math.PI * 2 });
  }
  return { trees, stones, bushes, embers, rand };
}

/** Nearest gatherable node within range of (x, y), or null. */
export function nearestNode(world, x, y, range) {
  let best = null;
  let bestD = range;
  for (const list of [world.trees, world.stones, world.bushes]) {
    for (const n of list) {
      if (n.hp <= 0) continue;
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < bestD) { bestD = d; best = n; }
    }
  }
  return best;
}

export function nodeKind(node, world) {
  if (world.trees.includes(node)) return 'wood';
  if (world.stones.includes(node)) return 'stone';
  return 'food';
}
