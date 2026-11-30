// hud.js — the always-visible readouts: health, hunger, clock, inventory, score, banners.
export function bindHud(doc) {
  return {
    healthFill: doc.getElementById('health-fill'),
    healthNum: doc.getElementById('health-num'),
    hungerFill: doc.getElementById('hunger-fill'),
    hungerNum: doc.getElementById('hunger-num'),
    clock: doc.getElementById('clock'),
    counts: {
      wood: doc.getElementById('count-wood'),
      stone: doc.getElementById('count-stone'),
      torch: doc.getElementById('count-torch'),
      food: doc.getElementById('count-food'),
    },
    score: doc.getElementById('score'),
    banner: doc.getElementById('banner'),
  };
}

const PHASE_LABEL = { day: 'DAY', dusk: 'DUSK', night: 'NIGHT' };

export function updateHud(hud, game) {
  const p = game.player;
  hud.healthFill.style.width = `${Math.max(0, p.health)}%`;
  hud.healthNum.textContent = String(Math.round(p.health));
  hud.hungerFill.style.width = `${Math.max(0, p.hunger)}%`;
  hud.hungerNum.textContent = String(Math.round(p.hunger));
  hud.clock.textContent = `DAY ${game.day} · ${PHASE_LABEL[game.phase]}`;
  hud.counts.wood.textContent = String(p.wood);
  hud.counts.stone.textContent = String(p.stone);
  hud.counts.torch.textContent = String(p.torch);
  hud.counts.food.textContent = String(p.food);
  hud.score.textContent = `NIGHTS SURVIVED ${game.nightsSurvived} · SCORE ${game.score}`;
}

let bannerTimer = null;
export function showBanner(hud, text, ms = 2600) {
  hud.banner.textContent = text;
  hud.banner.style.display = 'block';
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { hud.banner.style.display = 'none'; }, ms);
}
