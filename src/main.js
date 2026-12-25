import { UPGRADES, getUpgradeCost } from './config.js';
import { loadSave, persistSave, resetSave, buyUpgrade, getPlayerModifiers } from './save.js';
import { sfx } from './audio.js';
import { BridgeBlitzGame } from './game.js';

const $ = (id) => document.getElementById(id);

let save = loadSave();
sfx.setMuted(save.muted);

let lastRunMode = 'stage';
let lastRunStage = save.highestStage;
let toastTimeout = null;

const ui = {
  hud: $('hud'),
  hudSquad: $('hud-squad'),
  hudCoins: $('hud-coins'),
  hudStageLabel: $('hud-stage-label'),
  hudProgressBar: $('hud-progress-bar'),
  hudWeapon: $('hud-weapon'),
  hudMechBadge: $('hud-mech-badge'),
  hudScore: $('hud-score'),
  bossBarWrap: $('boss-bar-wrap'),
  bossName: $('boss-name'),
  bossHpFill: $('boss-hp-fill'),
  toast: $('toast-banner'),
  btnMute: $('btn-mute'),
  btnPause: $('btn-pause'),

  menuOverlay: $('menu-overlay'),
  menuCoins: $('menu-coins'),
  menuStage: $('menu-stage'),
  menuBest: $('menu-best'),
  btnPlayStage: $('btn-play-stage'),
  btnPlayEndless: $('btn-play-endless'),
  btnOpenShop: $('btn-open-shop'),

  shopOverlay: $('shop-overlay'),
  shopCoins: $('shop-coins'),
  shopList: $('shop-list'),
  btnCloseShop: $('btn-close-shop'),
  btnResetSave: $('btn-reset-save'),

  pauseOverlay: $('pause-overlay'),
  btnResume: $('btn-resume'),
  btnRestart: $('btn-restart'),
  btnQuit: $('btn-quit'),

  resultOverlay: $('result-overlay'),
  resultBadge: $('result-badge'),
  resultTitle: $('result-title'),
  resKills: $('res-kills'),
  resScore: $('res-score'),
  resCoins: $('res-coins'),
  btnNextAction: $('btn-next-action'),
  btnResultShop: $('btn-result-shop'),
  btnResultMenu: $('btn-result-menu'),
};

function showToast(msg) {
  ui.toast.textContent = msg;
  ui.toast.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    ui.toast.classList.add('hidden');
  }, 2100);
}

function updateMuteButton() {
  ui.btnMute.textContent = save.muted ? '🔇' : '🔊';
}

function refreshMenu() {
  ui.menuCoins.textContent = save.coins.toLocaleString();
  ui.menuStage.textContent = String(save.highestStage);
  ui.menuBest.textContent = save.endlessBest.toLocaleString();
  ui.btnPlayStage.textContent = `▶ PLAY STAGE ${save.highestStage}`;
  updateMuteButton();
}

function renderShop() {
  ui.shopCoins.textContent = save.coins.toLocaleString();
  ui.shopList.innerHTML = '';

  for (const up of UPGRADES) {
    const lvl = save.upgrades[up.id] || 0;
    const isMax = lvl >= up.maxLevel;
    const cost = getUpgradeCost(up, lvl);
    const canAfford = !isMax && save.coins >= cost;

    const row = document.createElement('div');
    row.className = 'shop-item';

    const info = document.createElement('div');
    info.className = 'shop-item-info';
    info.innerHTML = `
      <h3>${up.name} <span style="opacity:0.65;font-size:12px;">Lv.${lvl}/${up.maxLevel}</span></h3>
      <p>${up.desc}</p>
      <div class="shop-meta">Current: ${up.effectText(lvl)}</div>
    `;

    const btn = document.createElement('button');
    btn.className = 'btn-buy';
    btn.disabled = !canAfford;
    btn.textContent = isMax ? 'MAXED' : `🪙 ${cost}`;
    btn.addEventListener('click', () => {
      sfx.unlock();
      if (buyUpgrade(save, up.id)) {
        sfx.playPowerup();
        renderShop();
        refreshMenu();
      }
    });

    row.appendChild(info);
    row.appendChild(btn);
    ui.shopList.appendChild(row);
  }
}

function hideAllOverlays() {
  ui.menuOverlay.classList.add('hidden');
  ui.shopOverlay.classList.add('hidden');
  ui.pauseOverlay.classList.add('hidden');
  ui.resultOverlay.classList.add('hidden');
}

function showMenu() {
  hideAllOverlays();
  ui.hud.classList.add('hidden');
  ui.menuOverlay.classList.remove('hidden');
  refreshMenu();
}

const game = new BridgeBlitzGame($('game-canvas'), {
  onHudUpdate(data) {
    ui.hudSquad.textContent = String(data.squad);
    ui.hudCoins.textContent = String(data.coins);
    ui.hudScore.textContent = `SCORE ${data.score.toLocaleString()}`;
    ui.hudWeapon.textContent = data.weaponName;
    ui.hudStageLabel.textContent = data.stageLabel;
    ui.hudProgressBar.style.width = `${Math.round(data.progress * 100)}%`;

    if (data.mechActive) {
      ui.hudMechBadge.classList.remove('hidden');
      ui.hudMechBadge.textContent = `🤖 MECH ${data.mechTime}s`;
    } else {
      ui.hudMechBadge.classList.add('hidden');
    }

    if (data.boss) {
      ui.bossBarWrap.classList.remove('hidden');
      ui.bossName.textContent = data.boss.name;
      const pct = Math.max(0, Math.min(100, (data.boss.hp / data.boss.maxHp) * 100));
      ui.bossHpFill.style.width = `${pct}%`;
    } else {
      ui.bossBarWrap.classList.add('hidden');
    }
  },

  onToast(msg) {
    showToast(msg);
  },

  onTogglePause() {
    if (game.state === 'playing') {
      game.setPaused(true);
      ui.pauseOverlay.classList.remove('hidden');
    } else if (game.state === 'paused') {
      game.setPaused(false);
      ui.pauseOverlay.classList.add('hidden');
    }
  },

  onRunEnd(res) {
    save.coins += res.coinsEarned;
    if (res.mode === 'stage' && res.victory && res.stageNum >= save.highestStage) {
      save.highestStage = res.stageNum + 1;
    }
    if (res.mode === 'endless' && res.score > save.endlessBest) {
      save.endlessBest = res.score;
    }
    persistSave(save);
    refreshMenu();

    ui.hud.classList.add('hidden');
    ui.resultOverlay.classList.remove('hidden');
    ui.resKills.textContent = String(res.kills);
    ui.resScore.textContent = res.score.toLocaleString();
    ui.resCoins.textContent = `+${res.coinsEarned.toLocaleString()}`;

    if (res.victory) {
      ui.resultBadge.textContent = `STAGE ${res.stageNum} CLEAR!`;
      ui.resultBadge.classList.remove('defeat');
      ui.resultTitle.textContent = 'VICTORY';
      ui.btnNextAction.textContent = `▶ PLAY STAGE ${save.highestStage}`;
    } else {
      ui.resultBadge.textContent = res.mode === 'endless' ? 'ENDLESS RUN OVER' : `STAGE ${res.stageNum} FAILED`;
      ui.resultBadge.classList.add('defeat');
      ui.resultTitle.textContent = 'SQUAD WIPED';
      ui.btnNextAction.textContent = '↻ TRY AGAIN';
    }
  },
});

function startMode(mode, stageNum) {
  lastRunMode = mode;
  lastRunStage = stageNum;
  hideAllOverlays();
  ui.hud.classList.remove('hidden');
  game.startRun(mode, stageNum, getPlayerModifiers(save));
}

// Event Listeners
ui.btnPlayStage.addEventListener('click', () => startMode('stage', save.highestStage));
ui.btnPlayEndless.addEventListener('click', () => startMode('endless', 1));

ui.btnOpenShop.addEventListener('click', () => {
  hideAllOverlays();
  renderShop();
  ui.shopOverlay.classList.remove('hidden');
});

ui.btnResultShop.addEventListener('click', () => {
  hideAllOverlays();
  renderShop();
  ui.shopOverlay.classList.remove('hidden');
});

ui.btnCloseShop.addEventListener('click', () => {
  showMenu();
});

ui.btnResetSave.addEventListener('click', () => {
  if (window.confirm('Reset all coins, stage progress, and upgrades?')) {
    save = resetSave();
    sfx.setMuted(save.muted);
    renderShop();
    refreshMenu();
  }
});

ui.btnMute.addEventListener('click', () => {
  sfx.unlock();
  save.muted = !save.muted;
  sfx.setMuted(save.muted);
  persistSave(save);
  updateMuteButton();
});

ui.btnPause.addEventListener('click', () => {
  if (game.state === 'playing') {
    game.setPaused(true);
    ui.pauseOverlay.classList.remove('hidden');
  }
});

ui.btnResume.addEventListener('click', () => {
  ui.pauseOverlay.classList.add('hidden');
  game.setPaused(false);
});

ui.btnRestart.addEventListener('click', () => {
  startMode(lastRunMode, lastRunStage);
});

ui.btnQuit.addEventListener('click', () => {
  game.returnToMenu();
  showMenu();
});

ui.btnNextAction.addEventListener('click', () => {
  if (lastRunMode === 'stage') {
    startMode('stage', save.highestStage);
  } else {
    startMode('endless', 1);
  }
});

ui.btnResultMenu.addEventListener('click', () => {
  game.returnToMenu();
  showMenu();
});

// Initial render
refreshMenu();
