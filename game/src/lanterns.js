// lanterns.js — the lantern-line: placement, fuel, light, and the wall that holds wolves back.
import { CONFIG } from './config.js';

export function createLanterns() {
  return { lanterns: [], walls: [] };
}

export function canPlaceLantern(p) {
  return p.wood >= CONFIG.lanternCost.wood && p.stone >= CONFIG.lanternCost.stone;
}

export function placeLantern(state, p) {
  if (!canPlaceLantern(p) || p.dead) return false;
  // No stacking two lanterns on the same spot.
  for (const l of state.lanterns) if (Math.hypot(l.x - p.x, l.y - p.y) < 60) return false;
  p.wood -= CONFIG.lanternCost.wood;
  p.stone -= CONFIG.lanternCost.stone;
  state.lanterns.push({ x: p.x, y: p.y - 10, fuel: CONFIG.lanternFuelMax, flicker: Math.random() * 10 });
  return true;
}

export function placeWall(state, p) {
  if (p.stone < CONFIG.wallCost.stone || p.dead) return false;
  for (const w of state.walls) if (Math.hypot(w.x - p.x, w.y - p.y) < 56) return false;
  p.stone -= CONFIG.wallCost.stone;
  state.walls.push({ x: p.x + p.facing * 44, y: p.y, hp: 3 });
  return true;
}

/** Is (x, y) inside any lit lantern's glow? */
export function inLight(state, x, y) {
  for (const l of state.lanterns) {
    if (l.fuel > 0 && Math.hypot(l.x - x, l.y - y) < CONFIG.lanternRadius) return true;
  }
  return false;
}

export function updateLanterns(state, phase, dt) {
  const drain = phase === 'night' ? CONFIG.fuelDrainNight : CONFIG.fuelDrainDay;
  for (const l of state.lanterns) {
    l.fuel = Math.max(0, l.fuel - drain * dt);
    l.flicker += dt * 7;
  }
}

export function refuelLantern(state, p, x, y) {
  if (p.wood <= 0) return false;
  for (const l of state.lanterns) {
    if (Math.hypot(l.x - x, l.y - y) < 50 && l.fuel < CONFIG.lanternFuelMax) {
      p.wood -= 1;
      l.fuel = Math.min(CONFIG.lanternFuelMax, l.fuel + 50);
      return true;
    }
  }
  return false;
}
