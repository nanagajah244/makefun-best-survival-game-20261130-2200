// player.js — the lantern-keeper: movement, gathering, eating, health and hunger.
import { CONFIG } from './config.js';
import { nearestNode, nodeKind } from './world.js';

export function createPlayer() {
  return {
    x: CONFIG.worldW / 2,
    y: CONFIG.worldH / 2 + 40,
    vx: 0, vy: 0,
    facing: 1,
    health: 100,
    hunger: 100,
    wood: 0,
    stone: 0,
    torch: 1,
    food: 0,
    chopTimer: 0,
    chopTarget: null,
    swing: 0,
    hurtTimer: 0,
    dead: false,
  };
}

export function updatePlayer(p, keys, world, dt, game) {
  if (p.dead) return;
  let mx = 0, my = 0;
  if (keys['arrowleft'] || keys['a']) mx -= 1;
  if (keys['arrowright'] || keys['d']) mx += 1;
  if (keys['arrowup'] || keys['w']) my -= 1;
  if (keys['arrowdown'] || keys['s']) my += 1;
  const len = Math.hypot(mx, my) || 1;
  p.x = Math.max(30, Math.min(CONFIG.worldW - 30, p.x + (mx / len) * CONFIG.playerSpeed * dt));
  p.y = Math.max(110, Math.min(CONFIG.worldH - 30, p.y + (my / len) * CONFIG.playerSpeed * dt));
  if (mx !== 0) p.facing = mx > 0 ? 1 : -1;
  if (mx !== 0 || my !== 0) p.swing += dt * 10;

  // Hunger always drains; starving eats health too.
  p.hunger = Math.max(0, p.hunger - CONFIG.hungerDrain * dt);
  if (p.hunger <= 0) p.health = Math.max(0, p.health - 2 * dt);
  if (p.hurtTimer > 0) p.hurtTimer -= dt;

  // Chopping / gathering the nearest node in range.
  if (p.chopTimer > 0) {
    p.chopTimer -= dt;
    if (p.chopTimer <= 0 && p.chopTarget && p.chopTarget.hp > 0) {
      p.chopTarget.hp -= 1;
      const kind = nodeKind(p.chopTarget, world);
      if (p.chopTarget.hp <= 0) {
        if (kind === 'wood') { p.wood += 3; game.addFloat(p.x, p.y - 30, '+3 EMBERWOOD', '#ffb63d'); }
        if (kind === 'stone') { p.stone += 2; game.addFloat(p.x, p.y - 30, '+2 STONE', '#c9c9c9'); }
        if (kind === 'food') { p.food += 2; game.addFloat(p.x, p.y - 30, '+2 CINDERBERRIES', '#ff6b81'); }
        game.score += 5;
      } else {
        game.addFloat(p.chopTarget.x, p.chopTarget.y - 40, kind === 'wood' ? 'CHOP!' : kind === 'stone' ? 'CRACK!' : 'PICK!', '#fff');
      }
      p.chopTarget = null;
    }
  }
  if (p.health <= 0) { p.dead = true; game.gameOver(false); }
}

export function tryChop(p, world) {
  if (p.chopTimer > 0 || p.dead) return false;
  const node = nearestNode(world, p.x, p.y, CONFIG.interactRange);
  if (!node) return false;
  p.chopTarget = node;
  p.chopTimer = CONFIG.chopTime;
  return true;
}

export function eatFood(p) {
  if (p.dead || p.food <= 0 || p.hunger >= 100) return false;
  p.food -= 1;
  p.hunger = Math.min(100, p.hunger + CONFIG.eatRestore);
  return true;
}
