// shots.js — staged screenshot scenes: real renders of this game's own code, frozen for the camera.
// Each shot sets up a genuine game state (resources, lanterns, wolves, phase) and lets main.js
// render exactly one frame, so the screenshot is the game itself, never a mock-up.
import { CONFIG } from './config.js';
import { showBanner } from './hud.js';

function hideOverlays() {
  document.getElementById('title-screen').style.display = 'none';
  document.getElementById('end-screen').style.display = 'none';
  document.getElementById('hint').style.display = 'none';
}

function lineOfLanterns(game, cx, cy, n) {
  for (let i = 0; i < n; i++) {
    game.lanterns.lanterns.push({ x: cx - ((n - 1) * 130) / 2 + i * 130, y: cy, fuel: 85, flicker: i * 1.7 });
  }
}

function wolvesAtEdge(game, cx, cy) {
  const spots = [
    { x: cx - 420, y: cy - 190 }, { x: cx - 300, y: cy + 130 }, { x: cx + 380, y: cy - 160 },
    { x: cx + 460, y: cy + 110 }, { x: cx - 80, y: cy - 140 },
  ];
  for (const s of spots) game.wolves.wolves.push({ x: s.x, y: s.y, hp: 2, speed: 0, probe: 1, biteTimer: 0, pacing: true });
}

export function stageShot(game, hud, shot, startGame) {
  const p = game.player;
  hideOverlays();
  game.state = 'playing';
  // Camera centred on the camp clearing for every shot.
  p.x = CONFIG.worldW / 2;
  p.y = CONFIG.worldH / 2 + 40;
  game.cam.x = Math.max(0, Math.min(CONFIG.worldW - CONFIG.width, p.x - CONFIG.width / 2));
  game.cam.y = Math.max(0, Math.min(CONFIG.worldH - CONFIG.height, p.y - CONFIG.height / 2));

  if (shot === 'cover') {
    // Dusk: the lantern-line glows, wolves pace at the edge of the light, title on screen.
    game.phase = 'dusk';
    game.day = 2;
    game.nightsSurvived = 1;
    game.score = 245;
    p.health = 82; p.hunger = 64;
    p.wood = 6; p.stone = 4; p.food = 3;
    lineOfLanterns(game, p.x, p.y - 120, 5);
    game.lanterns.walls.push({ x: p.x - 260, y: p.y - 120, hp: 3 });
    game.lanterns.walls.push({ x: p.x + 260, y: p.y - 120, hp: 2 });
    wolvesAtEdge(game, p.x, p.y);
    game.coverTitle = true;
    // Frame the keeper low on screen (y ~620) so the title band never covers them.
    game.cam.y = Math.max(0, Math.min(CONFIG.worldH - CONFIG.height, p.y - 620));
    showBanner(hud, 'DUSK — LIGHT THE LANTERNS', 60000);
  } else if (shot === 'day') {
    // Day gathering: the keeper chops an emberwood tree beside the camp, inventory filling.
    game.phase = 'day';
    game.day = 1;
    p.health = 100; p.hunger = 88;
    p.wood = 9; p.stone = 2; p.food = 2;
    const tree = game.world.trees.find((n) => Math.hypot(n.x - p.x, n.y - p.y) < 500);
    if (tree) { tree.hp = 1; p.x = tree.x - 70; p.y = tree.y + 10; p.chopTarget = tree; p.chopTimer = 0.3; }
    game.cam.x = Math.max(0, Math.min(CONFIG.worldW - CONFIG.width, p.x - CONFIG.width / 2));
    game.cam.y = Math.max(0, Math.min(CONFIG.worldH - CONFIG.height, p.y - CONFIG.height / 2));
    game.addFloat(p.x, p.y - 40, 'CHOP!', '#fff');
    showBanner(hud, 'DAY 1 — GATHER BEFORE DUSK', 60000);
  } else if (shot === 'build') {
    // Building: a fresh lantern goes up at the keeper's feet, wall segment beside it.
    game.phase = 'day';
    game.day = 1;
    p.health = 96; p.hunger = 79;
    p.wood = 8; p.stone = 5; p.food = 1;
    lineOfLanterns(game, p.x, p.y - 100, 3);
    game.lanterns.lanterns.push({ x: p.x + 30, y: p.y - 20, fuel: 100, flicker: 0 });
    game.lanterns.walls.push({ x: p.x - 160, y: p.y - 100, hp: 3 });
    game.addFloat(p.x + 30, p.y - 60, 'LANTERN LIT!', '#ffb63d');
    showBanner(hud, 'DAY 1 — RAISE THE LINE', 60000);
  } else if (shot === 'night') {
    // Night threat: wolves inside a gap in the line, the keeper's health dropping.
    game.phase = 'night';
    game.day = 2;
    game.nightsSurvived = 1;
    game.score = 310;
    p.health = 58; p.hunger = 51;
    p.wood = 2; p.stone = 1; p.food = 1;
    lineOfLanterns(game, p.x, p.y - 140, 4);
    game.lanterns.lanterns[0].fuel = 0; // a dark gap in the line
    game.wolves.wolves.push({ x: p.x - 180, y: p.y - 60, hp: 2, speed: 0, probe: 0, biteTimer: 0, pacing: false });
    game.wolves.wolves.push({ x: p.x - 120, y: p.y + 40, hp: 2, speed: 0, probe: 0, biteTimer: 0, pacing: false });
    game.wolves.wolves.push({ x: p.x + 320, y: p.y - 200, hp: 2, speed: 0, probe: 0, biteTimer: 0, pacing: true });
    game.addFloat(p.x, p.y - 40, '-12 BITE!', '#ff5a4a');
    showBanner(hud, 'NIGHT — HOLD THE LINE', 60000);
  } else if (shot === 'end') {
    // Fail state: the game-over screen over the dark Vale.
    game.phase = 'night';
    game.day = 3;
    game.nightsSurvived = 2;
    game.score = 480;
    p.health = 0; p.hunger = 12; p.dead = true;
    lineOfLanterns(game, p.x, p.y - 140, 3);
    game.wolves.wolves.push({ x: p.x - 150, y: p.y - 40, hp: 2, speed: 0, probe: 0, biteTimer: 0, pacing: false });
    game.gameOver(false);
  }
}
