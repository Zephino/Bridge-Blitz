import {
  GAME_VERSION,
  SHOP_TABS,
  SUPPLY_CRATE_COST,
  MEGA_VAULT_COST,
  UPGRADES,
  getUpgradeCost,
} from './config.js';
import {
  loadSave,
  persistSave,
  resetSave,
  buyUpgrade,
  equipItem,
  openSupplyCrate,
  openMegaVault,
  consumeRunBoosters,
  recordEndlessRun,
  getPlayerModifiers,
} from './save.js';
import { sfx } from './audio.js';
import { BridgeBlitzGame } from './game.js';

const $ = (id) => document.getElementById(id);

let save = loadSave();
sfx.setMuted(save.muted);

let lastRunMode = 'stage';
let lastRunStage = save.highestStage;
let activeShopTab = 'combat';
let toastTimeout = null;
let activePopups = 0;
let wakeLock = null;

async function acquireWakeLock() {
  if (!('wakeLock' in navigator) || document.hidden) return;
  if (wakeLock && !wakeLock.released) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => {
      wakeLock = null;
    });
  } catch {
    // Browser policy or Low Power Mode may deny wake lock; fail silently
  }
}

function releaseWakeLock() {
  if (wakeLock) {
    wakeLock.release().catch(() => {});
    wakeLock = null;
  }
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && game.state === 'playing') {
    acquireWakeLock();
  }
});

const ui = {
  popupLayer: $('popup-layer'),
  hud: $('hud'),
  hudSquad: $('hud-squad'),
  hudShield: $('hud-shield'),
  hudCombo: $('hud-combo'),
  hudCoins: $('hud-coins'),
  hudStageLabel: $('hud-stage-label'),
  hudProgressBar: $('hud-progress-bar'),
  hudWeapon: $('hud-weapon'),
  btnFormation: $('btn-formation'),
  hudMechBadge: $('hud-mech-badge'),
  hudScore: $('hud-score'),
  bossBarWrap: $('boss-bar-wrap'),
  bossName: $('boss-name'),
  bossHpFill: $('boss-hp-fill'),
  btnOrbital: $('btn-orbital'),
  orbitalFill: $('orbital-fill'),
  orbitalLabel: $('orbital-label'),
  toast: $('toast-banner'),
  btnMute: $('btn-mute'),
  btnPause: $('btn-pause'),

  menuOverlay: $('menu-overlay'),
  menuVersion: $('menu-version'),
  menuCoins: $('menu-coins'),
  menuStage: $('menu-stage'),
  menuBest: $('menu-best'),
  btnPlayStage: $('btn-play-stage'),
  btnPlayEndless: $('btn-play-endless'),
  btnOpenShop: $('btn-open-shop'),
  btnOpenBoard: $('btn-open-board'),

  perkOverlay: $('perk-overlay'),
  perkChoices: $('perk-choices'),

  shopOverlay: $('shop-overlay'),
  shopCoins: $('shop-coins'),
  shopTabs: $('shop-tabs'),
  shopBoosters: $('shop-boosters'),
  shopCrateResult: $('shop-crate-result'),
  shopList: $('shop-list'),
  btnCloseShop: $('btn-close-shop'),
  btnCloseShopX: $('btn-close-shop-x'),
  btnResetSave: $('btn-reset-save'),

  boardOverlay: $('board-overlay'),
  boardList: $('board-list'),
  btnCloseBoard: $('btn-close-board'),
  btnCloseBoardX: $('btn-close-board-x'),

  pauseOverlay: $('pause-overlay'),
  btnResume: $('btn-resume'),
  btnRestart: $('btn-restart'),
  btnQuit: $('btn-quit'),

  resultOverlay: $('result-overlay'),
  resultBadge: $('result-badge'),
  resultTitle: $('result-title'),
  resKills: $('res-kills'),
  resPeak: $('res-peak'),
  resScore: $('res-score'),
  resCoins: $('res-coins'),
  btnNextAction: $('btn-next-action'),
  btnResultShop: $('btn-result-shop'),
  btnResultMenu: $('btn-result-menu'),
};

ui.menuVersion.textContent = `v${GAME_VERSION}`;

function spawnPopup(x, y, text, kind) {
  if (activePopups > 28) return;
  activePopups += 1;
  const el = document.createElement('div');
  el.className = `pop-num ${kind}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  ui.popupLayer.appendChild(el);
  setTimeout(() => {
    el.remove();
    activePopups = Math.max(0, activePopups - 1);
  }, 660);
}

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

function toggleMute() {
  sfx.unlock();
  save.muted = !save.muted;
  sfx.setMuted(save.muted);
  persistSave(save);
  updateMuteButton();
}

function refreshMenu() {
  ui.menuCoins.textContent = save.coins.toLocaleString();
  ui.menuStage.textContent = String(save.highestStage);
  ui.menuBest.textContent = save.endlessBest.toLocaleString();
  ui.btnPlayStage.textContent = `▶ PLAY STAGE ${save.highestStage}`;
  updateMuteButton();
}

function isItemEquipped(up) {
  if (up.type === 'weapon') return save.equippedWeapon === up.weaponId;
  if (up.type === 'skin') return save.equippedSkin === up.skinId;
  if (up.type === 'mechSkin') return save.equippedMechSkin === up.mechSkinId;
  return false;
}

function renderShop() {
  ui.shopCoins.textContent = save.coins.toLocaleString();

  // Render tabs
  ui.shopTabs.innerHTML = '';
  for (const tab of SHOP_TABS) {
    const tbtn = document.createElement('button');
    tbtn.type = 'button';
    tbtn.className = `shop-tab${tab.id === activeShopTab ? ' active' : ''}`;
    tbtn.textContent = tab.label;
    tbtn.addEventListener('click', () => {
      activeShopTab = tab.id;
      renderShop();
    });
    ui.shopTabs.appendChild(tbtn);
  }

  // Render active next-run boosters bar
  const b = save.boosters || {};
  const activeTags = [];
  if (b.extraSquad > 0) activeTags.push(`+${b.extraSquad} Soldiers`);
  if (b.doubleCoins) activeTags.push('2× Coins');
  if (b.instantMech) activeTags.push('Instant Mech');
  if (activeTags.length) {
    ui.shopBoosters.classList.remove('hidden');
    ui.shopBoosters.textContent = `Queued for next run: ${activeTags.join(' · ')}`;
  } else {
    ui.shopBoosters.classList.add('hidden');
  }

  ui.shopList.innerHTML = '';

  // Repeatable Supply Crate & Mega Vault on Skins & Crate tab
  if (activeShopTab === 'skins') {
    const crates = [
      {
        title: '🎁 Lucky Supply Crate',
        desc: 'Crack open for +5 Next-Run Soldiers, 2× Coins, Instant Mech, or up to 550 🪙 Jackpot!',
        cost: SUPPLY_CRATE_COST,
        action: () => openSupplyCrate(save),
      },
      {
        title: '👑 Mega Supply Vault',
        desc: 'High-roller vault! Triple Booster Bundle (+8 Soldiers + 2× Coins + Mech) OR 650–1,200 🪙 Jackpot!',
        cost: MEGA_VAULT_COST,
        action: () => openMegaVault(save),
      },
    ];

    for (const c of crates) {
      const row = document.createElement('div');
      row.className = 'shop-item';
      const info = document.createElement('div');
      info.className = 'shop-item-info';
      info.innerHTML = `<h3>${c.title}</h3><p>${c.desc}</p><div class="shop-meta">Repeatable anytime</div>`;
      const btn = document.createElement('button');
      btn.className = 'btn-buy';
      btn.disabled = save.coins < c.cost;
      btn.textContent = `🪙 ${c.cost}`;
      btn.addEventListener('click', () => {
        sfx.unlock();
        const msg = c.action();
        if (msg) {
          sfx.playPowerup();
          ui.shopCrateResult.textContent = msg;
          ui.shopCrateResult.classList.remove('hidden');
          renderShop();
          refreshMenu();
        }
      });
      row.append(info, btn);
      ui.shopList.appendChild(row);
    }
  }

  const filtered = UPGRADES.filter((u) => u.tab === activeShopTab);
  for (const up of filtered) {
    const lvl = save.upgrades[up.id] || 0;
    const isMax = lvl >= up.maxLevel;
    const cost = getUpgradeCost(up, lvl);
    const canAfford = !isMax && save.coins >= cost;
    const isEquippable = up.type === 'weapon' || up.type === 'skin' || up.type === 'mechSkin';

    const row = document.createElement('div');
    row.className = 'shop-item';

    const info = document.createElement('div');
    info.className = 'shop-item-info';
    const lvlBadge = up.maxLevel > 1 ? ` <span style="opacity:0.65;font-size:12px;">Lv.${lvl}/${up.maxLevel}</span>` : '';
    info.innerHTML = `
      <h3>${up.name}${lvlBadge}</h3>
      <p>${up.desc}</p>
      <div class="shop-meta">Status: ${up.effectText(lvl)}</div>
    `;

    const btn = document.createElement('button');
    if (isEquippable && isMax) {
      const eq = isItemEquipped(up);
      btn.className = `btn-equip${eq ? ' equipped' : ''}`;
      btn.textContent = eq ? '✓ EQUIPPED' : 'EQUIP';
      btn.addEventListener('click', () => {
        sfx.unlock();
        equipItem(save, up);
        sfx.playGate(true);
        renderShop();
      });
    } else {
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
    }

    row.appendChild(info);
    row.appendChild(btn);
    ui.shopList.appendChild(row);
  }
}

function renderLeaderboard() {
  ui.boardList.innerHTML = '';
  const list = save.leaderboard || [];
  if (!list.length) {
    const empty = document.createElement('div');
    empty.className = 'board-row';
    empty.textContent = 'No Endless runs recorded yet. Jump into Endless Mode!';
    ui.boardList.appendChild(empty);
    return;
  }

  list.forEach((entry, idx) => {
    const row = document.createElement('div');
    row.className = 'board-row';

    const rank = document.createElement('div');
    rank.className = 'board-rank';
    rank.textContent = `#${idx + 1}`;

    const meta = document.createElement('div');
    meta.className = 'board-meta';
    meta.textContent = `${entry.timeSec}s · ${entry.kills} kills · Peak ${entry.peakSquad} · ${entry.date}`;

    const score = document.createElement('div');
    score.className = 'board-score';
    score.textContent = entry.score.toLocaleString();

    row.append(rank, meta, score);
    ui.boardList.appendChild(row);
  });
}

function hideAllOverlays() {
  ui.menuOverlay.classList.add('hidden');
  ui.perkOverlay.classList.add('hidden');
  ui.shopOverlay.classList.add('hidden');
  ui.boardOverlay.classList.add('hidden');
  ui.pauseOverlay.classList.add('hidden');
  ui.resultOverlay.classList.add('hidden');
}

function showMenu() {
  releaseWakeLock();
  hideAllOverlays();
  ui.hud.classList.add('hidden');
  ui.menuOverlay.classList.remove('hidden');
  refreshMenu();
}

const game = new BridgeBlitzGame($('game-canvas'), {
  onPopup(x, y, text, kind) {
    spawnPopup(x, y, text, kind);
  },

  onHudUpdate(data) {
    ui.hudSquad.textContent = String(data.squad);
    if (data.shieldCharges > 0) {
      ui.hudShield.classList.remove('hidden');
      ui.hudShield.textContent = `🔷 ${data.shieldCharges}`;
    } else {
      ui.hudShield.classList.add('hidden');
    }
    ui.hudCoins.textContent = String(data.coins);
    ui.hudScore.textContent = `SCORE ${data.score.toLocaleString()}`;
    ui.hudWeapon.textContent = data.weaponName;
    ui.btnFormation.textContent = data.formation === 'line' ? '↔ LINE' : '▲ SPEAR';
    ui.hudStageLabel.textContent = data.stageLabel;
    ui.hudProgressBar.style.width = `${Math.round(data.progress * 100)}%`;

    if (data.comboMult > 1) {
      ui.hudCombo.classList.remove('hidden');
      ui.hudCombo.textContent = `×${data.comboMult} COMBO (${data.combo})`;
    } else {
      ui.hudCombo.classList.add('hidden');
    }

    const pct = Math.min(100, Math.floor(data.orbitalCharge * 100));
    ui.orbitalFill.style.width = `${pct}%`;
    const ready = data.orbitalCharge >= 1;
    ui.btnOrbital.disabled = !ready;
    ui.btnOrbital.classList.toggle('ready', ready);
    ui.orbitalLabel.textContent = ready ? '🛰️ STRIKE [SPACE]' : `🛰️ ${pct}%`;

    if (data.mechActive) {
      ui.hudMechBadge.classList.remove('hidden');
      ui.hudMechBadge.textContent = `🤖 MECH ${data.mechTime}s`;
    } else {
      ui.hudMechBadge.classList.add('hidden');
    }

    if (data.boss) {
      ui.bossBarWrap.classList.remove('hidden');
      ui.bossName.textContent = data.boss.name;
      const bpct = Math.max(0, Math.min(100, (data.boss.hp / data.boss.maxHp) * 100));
      ui.bossHpFill.style.width = `${bpct}%`;
    } else {
      ui.bossBarWrap.classList.add('hidden');
    }
  },

  onPerkDraft(choices) {
    ui.perkChoices.innerHTML = '';
    for (const perk of choices) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'perk-card';
      card.innerHTML = `
        <div class="perk-icon">${perk.icon}</div>
        <h3>${perk.name}</h3>
        <p>${perk.desc}</p>
      `;
      card.addEventListener('click', () => {
        ui.perkOverlay.classList.add('hidden');
        game.applyPerk(perk.id);
        showToast(`${perk.icon} ${perk.name.toUpperCase()}!`);
      });
      ui.perkChoices.appendChild(card);
    }
    ui.perkOverlay.classList.remove('hidden');
  },

  onToast(msg) {
    showToast(msg);
  },

  onToggleMute() {
    toggleMute();
  },

  onAutoPause() {
    if (game.state === 'playing') {
      releaseWakeLock();
      game.setPaused(true);
      ui.pauseOverlay.classList.remove('hidden');
    }
  },

  onTogglePause() {
    if (game.state === 'playing') {
      releaseWakeLock();
      game.setPaused(true);
      ui.pauseOverlay.classList.remove('hidden');
    } else if (game.state === 'paused') {
      game.setPaused(false);
      acquireWakeLock();
      ui.pauseOverlay.classList.add('hidden');
    }
  },

  onRunEnd(res) {
    releaseWakeLock();
    save.coins += res.coinsEarned;
    if (res.mode === 'stage' && res.victory && res.stageNum >= save.highestStage) {
      save.highestStage = res.stageNum + 1;
    }
    if (res.mode === 'endless') {
      recordEndlessRun(save, {
        score: res.score,
        timeSec: res.timeSec,
        kills: res.kills,
        peakSquad: res.peakSquad,
      });
    } else {
      persistSave(save);
    }
    refreshMenu();

    ui.hud.classList.add('hidden');
    ui.resultOverlay.classList.remove('hidden');
    ui.resKills.textContent = String(res.kills);
    ui.resPeak.textContent = String(res.peakSquad || 1);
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
  ui.shopCrateResult.classList.add('hidden');
  ui.hud.classList.remove('hidden');
  const activeBoosters = consumeRunBoosters(save);
  game.startRun(mode, stageNum, getPlayerModifiers(save, activeBoosters));
  acquireWakeLock();
}

// Event Listeners
ui.btnPlayStage.addEventListener('click', () => startMode('stage', save.highestStage));
ui.btnPlayEndless.addEventListener('click', () => startMode('endless', 1));
ui.btnOrbital.addEventListener('click', () => game.triggerOrbitalStrike());
ui.btnFormation.addEventListener('click', () => game.toggleFormation());

ui.btnOpenShop.addEventListener('click', () => {
  hideAllOverlays();
  renderShop();
  ui.shopOverlay.classList.remove('hidden');
});

ui.btnOpenBoard.addEventListener('click', () => {
  hideAllOverlays();
  renderLeaderboard();
  ui.boardOverlay.classList.remove('hidden');
});

ui.btnResultShop.addEventListener('click', () => {
  hideAllOverlays();
  renderShop();
  ui.shopOverlay.classList.remove('hidden');
});

ui.btnCloseShop.addEventListener('click', () => showMenu());
ui.btnCloseShopX.addEventListener('click', () => showMenu());
ui.shopOverlay.addEventListener('click', (e) => {
  if (e.target === ui.shopOverlay) showMenu();
});

ui.btnCloseBoard.addEventListener('click', () => showMenu());
ui.btnCloseBoardX.addEventListener('click', () => showMenu());
ui.boardOverlay.addEventListener('click', (e) => {
  if (e.target === ui.boardOverlay) showMenu();
});

ui.btnResetSave.addEventListener('click', () => {
  if (window.confirm('Reset all coins, stage progress, leaderboard, and upgrades?')) {
    save = resetSave();
    sfx.setMuted(save.muted);
    renderShop();
    refreshMenu();
  }
});

ui.btnMute.addEventListener('click', () => toggleMute());

ui.btnPause.addEventListener('click', () => {
  if (game.state === 'playing') {
    releaseWakeLock();
    game.setPaused(true);
    ui.pauseOverlay.classList.remove('hidden');
  }
});

ui.btnResume.addEventListener('click', () => {
  ui.pauseOverlay.classList.add('hidden');
  game.setPaused(false);
  acquireWakeLock();
});

ui.btnRestart.addEventListener('click', () => startMode(lastRunMode, lastRunStage));

ui.btnQuit.addEventListener('click', () => {
  game.returnToMenu();
  showMenu();
});

ui.btnNextAction.addEventListener('click', () => {
  if (lastRunMode === 'stage') startMode('stage', save.highestStage);
  else startMode('endless', 1);
});

ui.btnResultMenu.addEventListener('click', () => {
  game.returnToMenu();
  showMenu();
});

// Quick restart hotkey when paused/ended (#97)
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyR' && (game.state === 'paused' || game.state === 'gameover' || game.state === 'victory')) {
    startMode(lastRunMode, lastRunStage);
  }
});

refreshMenu();
