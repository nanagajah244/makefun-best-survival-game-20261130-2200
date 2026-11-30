// main.js — EMBERFALL: the game loop, the day/dusk/night cycle, and the woodblock renderer.
import { CONFIG } from './config.js';
import { createWorld } from './world.js';
import { createPlayer, updatePlayer, tryChop, eatFood } from './player.js';
import { createLanterns, placeLantern, placeWall, updateLanterns, inLight, refuelLantern } from './lanterns.js';
import { createWolves, spawnWave, updateWolves } from './wolves.js';
import { bindHud, updateHud, showBanner } from './hud.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
// Offscreen layer for the dusk/night darkness (holes punched in the dark only).
const darkCanvas = document.createElement('canvas');
darkCanvas.width = CONFIG.width;
darkCanvas.height = CONFIG.height;
const darkCtx = darkCanvas.getContext('2d');
const hud = bindHud(document);

export const game = {
  phase: 'day',
  phaseT: 0,
  day: 1,
  nightsSurvived: 0,
  score: 0,
  state: 'title', // title | playing | over | won
  world: createWorld(),
  player: createPlayer(),
  lanterns: createLanterns(),
  wolves: createWolves(),
  floats: [],
  cam: { x: 0, y: 0 },
  time: 0,
  addFloat(x, y, text, color) {
    this.floats.push({ x, y, text, color, t: 0 });
  },
  gameOver(won) {
    this.state = won ? 'won' : 'over';
    const end = document.getElementById('end-screen');
    const title = document.getElementById('end-title');
    const sub = document.getElementById('end-sub');
    if (won) {
      title.textContent = 'THE VALE HOLDS';
      sub.textContent = `You survived ${CONFIG.nightsToWin} nights in the Ashen Vale. Score ${this.score}. The lantern-line never broke.`;
    } else {
      title.textContent = 'THE VALE CLAIMS YOU';
      sub.textContent = `Night ${this.nightsSurvived} survived · Day ${this.day} · Score ${this.score}. Light the line earlier next time.`;
    }
    end.style.display = 'flex';
  },
};

const keys = {};
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  if (game.state !== 'playing') return;
  if (k === 'e') { if (placeLantern(game.lanterns, game.player)) game.addFloat(game.player.x, game.player.y - 40, 'LANTERN LIT!', '#ffb63d'); }
  if (k === 'r') { if (placeWall(game.lanterns, game.player)) game.addFloat(game.player.x, game.player.y - 40, 'WALL RAISED', '#c9c9c9'); }
  if (k === 'f') eatFood(game.player);
  if (k === ' ') tryChop(game.player, game.world);
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

canvas.addEventListener('click', (e) => {
  if (game.state !== 'playing') return;
  const rect = canvas.getBoundingClientRect();
  const sx = (e.clientX - rect.left) * (canvas.width / rect.width);
  const sy = (e.clientY - rect.top) * (canvas.height / rect.height);
  const wx = sx + game.cam.x;
  const wy = sy + game.cam.y;
  // Click a lantern to refuel it; click a node to gather; else walk toward the click.
  if (refuelLantern(game.lanterns, game.player, wx, wy)) { game.addFloat(wx, wy - 30, 'REFUELLED', '#ffb63d'); return; }
  const p = game.player;
  const dx = wx - p.x, dy = wy - p.y;
  const d = Math.hypot(dx, dy);
  if (d < CONFIG.interactRange + 40) tryChop(p, game.world);
  else { p.x = Math.max(30, Math.min(CONFIG.worldW - 30, wx)); p.y = Math.max(110, Math.min(CONFIG.worldH - 30, wy)); }
});

document.getElementById('btn-start').addEventListener('click', startGame);
document.getElementById('btn-again').addEventListener('click', () => location.reload());
document.getElementById('btn-lantern').addEventListener('click', () => { if (placeLantern(game.lanterns, game.player)) game.addFloat(game.player.x, game.player.y - 40, 'LANTERN LIT!', '#ffb63d'); });
document.getElementById('btn-wall').addEventListener('click', () => { if (placeWall(game.lanterns, game.player)) game.addFloat(game.player.x, game.player.y - 40, 'WALL RAISED', '#c9c9c9'); });
document.getElementById('btn-eat').addEventListener('click', () => eatFood(game.player));
document.getElementById('btn-chop').addEventListener('click', () => tryChop(game.player, game.world));

function startGame() {
  document.getElementById('title-screen').style.display = 'none';
  game.state = 'playing';
  showBanner(hud, 'DAY 1 — GATHER BEFORE DUSK');
}

function setPhase(phase) {
  game.phase = phase;
  game.phaseT = 0;
  if (phase === 'dusk') showBanner(hud, 'DUSK — LIGHT THE LANTERNS');
  if (phase === 'night') {
    showBanner(hud, 'NIGHT — HOLD THE LINE');
    spawnWave(game.wolves, game.day, CONFIG.worldW, CONFIG.worldH);
  }
  if (phase === 'day') {
    game.day += 1;
    game.nightsSurvived += 1;
    game.score += 100;
    game.wolves.wolves = [];
    if (game.nightsSurvived >= CONFIG.nightsToWin) { game.gameOver(true); return; }
    showBanner(hud, `DAY ${game.day} — THE VALE STILL STANDS`);
  }
}

function update(dt) {
  game.time += dt;
  if (game.state !== 'playing') return;
  game.phaseT += dt;
  const len = game.phase === 'day' ? CONFIG.dayLength : game.phase === 'dusk' ? CONFIG.duskLength : CONFIG.nightLength;
  if (game.phaseT >= len) {
    setPhase(game.phase === 'day' ? 'dusk' : game.phase === 'dusk' ? 'night' : 'day');
    if (game.state !== 'playing') return;
  }
  updatePlayer(game.player, keys, game.world, dt, game);
  updateLanterns(game.lanterns, game.phase, dt);
  if (game.phase === 'night') {
    updateWolves(game.wolves, game.lanterns, game.player, dt, game);
    // Outside the light at night, the cold dark bites.
    if (!inLight(game.lanterns, game.player.x, game.player.y) && !game.player.dead) {
      game.player.health = Math.max(0, game.player.health - CONFIG.darkDamage * dt);
      if (game.player.health <= 0) { game.player.dead = true; game.gameOver(false); }
    }
  }
  for (const f of game.floats) f.t += dt;
  game.floats = game.floats.filter((f) => f.t < 1.6);
  // Camera follows the player, clamped to the world.
  game.cam.x = Math.max(0, Math.min(CONFIG.worldW - CONFIG.width, game.player.x - CONFIG.width / 2));
  game.cam.y = Math.max(0, Math.min(CONFIG.worldH - CONFIG.height, game.player.y - CONFIG.height / 2));
  updateHud(hud, game);
}

// ---- rendering: flat woodblock shapes, warm lantern glow vs cold indigo night ----
function skyColor() {
  if (game.phase === 'day') return '#e8c98a';
  if (game.phase === 'dusk') return '#c97e4a';
  return '#1b2340';
}
function groundColor() {
  if (game.phase === 'day') return '#8a7a55';
  if (game.phase === 'dusk') return '#6b5638';
  return '#2a2a44';
}

function drawTree(x, y, hp, maxHp, sway, t) {
  const lean = Math.sin(t * 1.2 + sway) * 3;
  ctx.strokeStyle = '#3a2418';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + lean, y - 52); ctx.stroke();
  ctx.fillStyle = hp > 0 ? '#5a4632' : '#4a3a28';
  ctx.beginPath();
  ctx.moveTo(x + lean - 34, y - 46); ctx.lineTo(x + lean, y - 108); ctx.lineTo(x + lean + 34, y - 46);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a5a34';
  ctx.beginPath();
  ctx.moveTo(x + lean - 22, y - 78); ctx.lineTo(x + lean, y - 122); ctx.lineTo(x + lean + 22, y - 78);
  ctx.closePath(); ctx.fill();
  if (hp < maxHp) {
    ctx.fillStyle = '#ffb63d';
    ctx.font = 'bold 15px Georgia';
    ctx.fillText(`${hp}/${maxHp}`, x - 12, y - 128);
  }
}

function drawWolf(w, t) {
  const bob = Math.sin(t * 8 + w.x) * 2;
  // Ember rim so a wolf reads even in the dark outside the light.
  if (game.phase === 'night' || game.phase === 'dusk') {
    const g = ctx.createRadialGradient(w.x, w.y, 4, w.x, w.y, 52);
    g.addColorStop(0, 'rgba(255,90,42,0.28)'); g.addColorStop(1, 'rgba(255,90,42,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(w.x, w.y, 52, 0, Math.PI * 2); ctx.fill();
  }
  ctx.save();
  ctx.translate(w.x, w.y + bob);
  ctx.fillStyle = '#3c3c50';
  ctx.beginPath(); ctx.ellipse(0, 0, 30, 15, 0, 0, Math.PI * 2); ctx.fill(); // body
  ctx.beginPath(); ctx.arc(26, -8, 12, 0, Math.PI * 2); ctx.fill(); // head
  ctx.beginPath(); ctx.moveTo(18, -16); ctx.lineTo(22, -28); ctx.lineTo(28, -16); ctx.closePath(); ctx.fill(); // ears
  ctx.beginPath(); ctx.moveTo(32, -12); ctx.lineTo(32, -22); ctx.lineTo(38, -14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff5a2a';
  ctx.beginPath(); ctx.arc(29, -10, 3, 0, Math.PI * 2); ctx.fill(); // ember eye
  ctx.strokeStyle = '#3c3c50'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-18, 8); ctx.lineTo(-24, 22); ctx.moveTo(-8, 10); ctx.lineTo(-10, 24); ctx.moveTo(10, 10); ctx.lineTo(12, 24); ctx.moveTo(20, 8); ctx.lineTo(26, 22); ctx.stroke();
  ctx.restore();
  if (w.pacing) {
    ctx.fillStyle = 'rgba(255,90,42,0.9)';
    ctx.font = 'bold 13px Georgia';
    ctx.fillText('?', w.x - 4, w.y - 34);
  }
}

function drawLantern(l) {
  const glow = l.fuel > 0 ? 0.55 + Math.sin(l.flicker) * 0.08 : 0;
  if (l.fuel > 0) {
    const g = ctx.createRadialGradient(l.x, l.y - 26, 8, l.x, l.y - 26, CONFIG.lanternRadius);
    g.addColorStop(0, `rgba(255,190,80,${0.5 * glow + 0.25})`);
    g.addColorStop(1, 'rgba(255,150,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(l.x, l.y - 26, CONFIG.lanternRadius, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#2a1a0c'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(l.x, l.y - 34); ctx.stroke();
  ctx.fillStyle = l.fuel > 0 ? '#ffb63d' : '#4a4038';
  ctx.fillRect(l.x - 11, l.y - 46, 22, 26);
  ctx.strokeStyle = '#1a0e02'; ctx.lineWidth = 2; ctx.strokeRect(l.x - 11, l.y - 46, 22, 26);
  ctx.fillStyle = '#1a0e02';
  ctx.beginPath(); ctx.moveTo(l.x - 13, l.y - 46); ctx.lineTo(l.x, l.y - 56); ctx.lineTo(l.x + 13, l.y - 46); ctx.closePath(); ctx.fill();
}

function drawPlayer(p, t) {
  const bob = Math.sin(p.swing) * 3;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  if (p.hurtTimer > 0 && Math.floor(t * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.fillStyle = '#7a4a22'; // cloak
  ctx.beginPath(); ctx.moveTo(-16, 16); ctx.lineTo(0, -18); ctx.lineTo(16, 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c89b'; // face
  ctx.beginPath(); ctx.arc(0, -22, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffb63d'; // hood trim
  ctx.beginPath(); ctx.arc(0, -24, 12, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffb63d'; // lantern in hand
  ctx.beginPath(); ctx.arc(p.facing * 20, -4, 7, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(p.facing * 20, -4, 2, p.facing * 20, -4, 60);
  g.addColorStop(0, 'rgba(255,190,80,0.5)'); g.addColorStop(1, 'rgba(255,150,40,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.facing * 20, -4, 60, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function render() {
  const t = game.time;
  ctx.fillStyle = skyColor();
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  // Sun / moon, low on the left so the HUD never covers it.
  if (game.phase === 'day') {
    ctx.fillStyle = '#fff3c8'; ctx.beginPath(); ctx.arc(100, 220, 44, 0, Math.PI * 2); ctx.fill();
  } else if (game.phase === 'dusk') {
    ctx.fillStyle = '#ff9a3d'; ctx.beginPath(); ctx.arc(100, 220, 52, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#e8ecff'; ctx.beginPath(); ctx.arc(100, 220, 36, 0, Math.PI * 2); ctx.fill();
  }
  // Distant ridges.
  ctx.fillStyle = game.phase === 'night' ? '#232a4a' : '#7a5a44';
  ctx.beginPath(); ctx.moveTo(0, 210);
  for (let x = 0; x <= CONFIG.width; x += 160) ctx.lineTo(x, 180 + Math.sin(x * 0.01 + 2) * 34);
  ctx.lineTo(CONFIG.width, CONFIG.height); ctx.lineTo(0, CONFIG.height); ctx.closePath(); ctx.fill();

  ctx.save();
  ctx.translate(-game.cam.x, -game.cam.y);
  ctx.fillStyle = groundColor();
  ctx.fillRect(0, 100, CONFIG.worldW, CONFIG.worldH - 100);
  // Ground texture: scattered ash tufts.
  ctx.fillStyle = game.phase === 'night' ? '#34345a' : '#6b5a3a';
  for (let i = 0; i < 120; i++) {
    const x = (i * 197) % CONFIG.worldW;
    const y = 140 + ((i * 311) % (CONFIG.worldH - 200));
    ctx.beginPath(); ctx.ellipse(x, y, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Camp circle at the centre.
  ctx.strokeStyle = '#c9a35c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(CONFIG.worldW / 2, CONFIG.worldH / 2, 120, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(201,163,92,0.25)';
  ctx.font = 'bold 20px Georgia';
  ctx.fillText('CAMP', CONFIG.worldW / 2 - 34, CONFIG.worldH / 2 + 150);

  for (const n of game.world.trees) if (n.hp > 0) drawTree(n.x, n.y, n.hp, n.maxHp, n.sway, t);
  for (const s of game.world.stones) {
    if (s.hp <= 0) continue;
    ctx.fillStyle = '#9a9a9a';
    ctx.beginPath(); ctx.moveTo(s.x - 26, s.y); ctx.lineTo(s.x - 8, s.y - 30); ctx.lineTo(s.x + 14, s.y - 26); ctx.lineTo(s.x + 26, s.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9c9c9';
    ctx.beginPath(); ctx.moveTo(s.x - 8, s.y - 30); ctx.lineTo(s.x + 14, s.y - 26); ctx.lineTo(s.x + 4, s.y - 8); ctx.closePath(); ctx.fill();
    if (s.hp < s.maxHp) { ctx.fillStyle = '#fff'; ctx.font = 'bold 15px Georgia'; ctx.fillText(`${s.hp}/${s.maxHp}`, s.x - 12, s.y - 40); }
  }
  for (const b of game.world.bushes) {
    if (b.hp <= 0) continue;
    ctx.fillStyle = '#3d5a2e';
    ctx.beginPath(); ctx.arc(b.x - 12, b.y - 8, 16, 0, Math.PI * 2); ctx.arc(b.x + 12, b.y - 8, 16, 0, Math.PI * 2); ctx.arc(b.x, b.y - 18, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff6b81';
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(b.x - 16 + i * 8, b.y - 14 + (i % 2) * 8, 4, 0, Math.PI * 2); ctx.fill(); }
  }
  for (const w of game.lanterns.walls) {
    ctx.fillStyle = '#8a7a68';
    ctx.fillRect(w.x - 26, w.y - 34, 52, 34);
    ctx.strokeStyle = '#5a4a38'; ctx.lineWidth = 2; ctx.strokeRect(w.x - 26, w.y - 34, 52, 34);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Georgia';
    ctx.fillText(`♥${Math.ceil(w.hp)}`, w.x - 12, w.y - 40);
  }
  for (const l of game.lanterns.lanterns) drawLantern(l);
  drawPlayer(game.player, t);
  for (const w of game.wolves.wolves) drawWolf(w, t);
  // Drifting embers / falling ash.
  ctx.fillStyle = game.phase === 'night' ? 'rgba(255,150,60,0.9)' : 'rgba(120,110,100,0.7)';
  for (const e of game.world.embers) {
    const ex = (e.x + Math.sin(t * 0.5 + e.drift) * 20 - game.cam.x * 0.2) % CONFIG.worldW;
    const ey = (e.y + t * e.v) % CONFIG.worldH;
    ctx.beginPath(); ctx.arc(ex < 0 ? ex + CONFIG.worldW : ex, ey, e.s, 0, Math.PI * 2); ctx.fill();
  }
  // Floating pickup text (screen space, after the darkness, so it stays legible).
  ctx.restore();
  // Night darkness lives on its own layer: holes are punched in the dark, never in the scene.
  if (game.phase !== 'day') {
    const dctx = darkCtx;
    dctx.clearRect(0, 0, CONFIG.width, CONFIG.height);
    dctx.globalCompositeOperation = 'source-over';
    dctx.fillStyle = game.phase === 'dusk' ? 'rgba(10,8,30,0.28)' : 'rgba(8,8,28,0.55)';
    dctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    dctx.globalCompositeOperation = 'destination-out';
    for (const l of game.lanterns.lanterns) {
      if (l.fuel <= 0) continue;
      const sx = l.x - game.cam.x, sy = l.y - 26 - game.cam.y;
      const g = dctx.createRadialGradient(sx, sy, 20, sx, sy, CONFIG.lanternRadius);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = g;
      dctx.beginPath(); dctx.arc(sx, sy, CONFIG.lanternRadius, 0, Math.PI * 2); dctx.fill();
    }
    const p = game.player;
    const pg = dctx.createRadialGradient(p.x - game.cam.x, p.y - game.cam.y, 10, p.x - game.cam.x, p.y - game.cam.y, 90);
    pg.addColorStop(0, 'rgba(0,0,0,0.9)'); pg.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.fillStyle = pg;
    dctx.beginPath(); dctx.arc(p.x - game.cam.x, p.y - game.cam.y, 90, 0, Math.PI * 2); dctx.fill();
    ctx.drawImage(darkCanvas, 0, 0);
  }
  ctx.font = 'bold 18px Georgia';
  for (const f of game.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.6);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - 40 - game.cam.x, f.y - f.t * 30 - game.cam.y);
  }
  ctx.globalAlpha = 1;
  // Big title watermark on the cover shot only (drawn by shots.js via game.coverTitle).
  if (game.coverTitle) {
    ctx.fillStyle = 'rgba(8,5,16,0.55)';
    ctx.fillRect(0, 330, CONFIG.width, 120);
    ctx.fillStyle = '#ffb63d';
    ctx.font = 'bold 84px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('EMBERFALL', CONFIG.width / 2, 410);
    ctx.fillStyle = '#ffe9b8';
    ctx.font = 'italic 26px Georgia';
    ctx.fillText('hold the lantern-line through the ash night', CONFIG.width / 2, 448);
    ctx.textAlign = 'left';
  }
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

// Screenshot staging: ?shot=cover|day|build|night|end&seed=N renders one frozen scene.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(game, hud, shot, startGame);
  updateHud(hud, game);
  render();
  window.__shotReady = true;
} else {
  updateHud(hud, game);
  requestAnimationFrame(loop);
}
