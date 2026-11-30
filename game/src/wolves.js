// wolves.js — the cinder-wolves: they come at night and probe the lantern-line's weakest gap.
import { CONFIG } from './config.js';
import { inLight } from './lanterns.js';

export function createWolves() {
  return { wolves: [], spawnTimer: 0 };
}

export function spawnWave(state, night, worldW, worldH) {
  const count = Math.min(3 + night, 8);
  for (let i = 0; i < count; i++) {
    const side = i % 4;
    let x, y;
    if (side === 0) { x = 60 + Math.random() * (worldW - 120); y = 130; }
    else if (side === 1) { x = 60 + Math.random() * (worldW - 120); y = worldH - 60; }
    else if (side === 2) { x = 60; y = 200 + Math.random() * (worldH - 300); }
    else { x = worldW - 60; y = 200 + Math.random() * (worldH - 300); }
    state.wolves.push({ x, y, hp: 2, speed: CONFIG.wolfSpeed + night * 6 + Math.random() * 20, probe: Math.random() * Math.PI * 2, biteTimer: 0, pacing: false });
  }
}

export function updateWolves(state, lanternState, player, dt, game) {
  for (const w of state.wolves) {
    if (w.biteTimer > 0) w.biteTimer -= dt;
    const dx = player.x - w.x;
    const dy = player.y - w.y;
    const d = Math.hypot(dx, dy) || 1;
    // A wolf stops at the edge of the light and paces, hunting for a gap.
    const atLightEdge = inLight(lanternState, w.x, w.y);
    const playerSafe = inLight(lanternState, player.x, player.y);
    if (atLightEdge && playerSafe) {
      w.pacing = true;
      w.probe += dt * 1.5;
      // Pace sideways along the light's edge, probing for a dark gap.
      w.x += Math.cos(w.probe) * 40 * dt;
      w.y += Math.sin(w.probe) * 40 * dt;
      continue;
    }
    w.pacing = false;
    // Walls block wolves: they chew through a wall segment in their way.
    let blocked = false;
    for (const wall of lanternState.walls) {
      if (wall.hp > 0 && Math.hypot(wall.x - w.x, wall.y - w.y) < 46) {
        blocked = true;
        wall.hp -= dt * 0.5;
        if (wall.hp <= 0) game.addFloat(wall.x, wall.y - 30, 'WALL BROKEN!', '#ff5a4a');
        break;
      }
    }
    if (blocked) continue;
    w.x += (dx / d) * w.speed * dt;
    w.y += (dy / d) * w.speed * dt;
    if (d < 44 && w.biteTimer <= 0 && !player.dead) {
      w.biteTimer = 1.2;
      player.health = Math.max(0, player.health - CONFIG.wolfTouchDamage);
      player.hurtTimer = 0.6;
      game.addFloat(player.x, player.y - 40, `-${CONFIG.wolfTouchDamage} BITE!`, '#ff5a4a');
      game.score = Math.max(0, game.score - 10);
    }
  }
  lanternState.walls = lanternState.walls.filter((w) => w.hp > 0);
}
