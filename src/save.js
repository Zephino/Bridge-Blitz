import { UPGRADES, SUPPLY_CRATE_COST, MEGA_VAULT_COST, getUpgradeCost } from './config.js';

const SAVE_KEY = 'bridge_blitz_save_v1';

const DEFAULT_SAVE = {
  coins: 0,
  highestStage: 1,
  endlessBest: 0,
  muted: false,
  leaderboard: [],
  equippedWeapon: 'rifle',
  equippedSkin: 'default',
  equippedMechSkin: 'default',
  boosters: {
    extraSquad: 0,
    doubleCoins: false,
    instantMech: false,
  },
  upgrades: {},
};

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw);
    return {
      coins: Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : 0,
      highestStage: Number.isFinite(parsed.highestStage) ? Math.max(1, Math.floor(parsed.highestStage)) : 1,
      endlessBest: Number.isFinite(parsed.endlessBest) ? Math.max(0, Math.floor(parsed.endlessBest)) : 0,
      muted: Boolean(parsed.muted),
      leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard.slice(0, 10) : [],
      equippedWeapon: typeof parsed.equippedWeapon === 'string' ? parsed.equippedWeapon : 'rifle',
      equippedSkin: typeof parsed.equippedSkin === 'string' ? parsed.equippedSkin : 'default',
      equippedMechSkin: typeof parsed.equippedMechSkin === 'string' ? parsed.equippedMechSkin : 'default',
      boosters: {
        ...DEFAULT_SAVE.boosters,
        ...(parsed.boosters || {}),
      },
      upgrades: {
        ...(parsed.upgrades || {}),
      },
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function persistSave(data) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetSave() {
  const fresh = structuredClone(DEFAULT_SAVE);
  persistSave(fresh);
  return fresh;
}

export function buyUpgrade(save, upgradeId) {
  const up = UPGRADES.find((u) => u.id === upgradeId);
  if (!up) return false;
  const lvl = save.upgrades[upgradeId] || 0;
  if (lvl >= up.maxLevel) return false;
  const cost = getUpgradeCost(up, lvl);
  if (save.coins < cost) return false;
  save.coins -= cost;
  save.upgrades[upgradeId] = lvl + 1;

  // Auto-equip newly unlocked weapon/skin
  if (up.type === 'weapon' && up.weaponId) save.equippedWeapon = up.weaponId;
  if (up.type === 'skin' && up.skinId) save.equippedSkin = up.skinId;
  if (up.type === 'mechSkin' && up.mechSkinId) save.equippedMechSkin = up.mechSkinId;

  persistSave(save);
  return true;
}

export function equipItem(save, up) {
  if (up.type === 'weapon' && up.weaponId) {
    save.equippedWeapon = save.equippedWeapon === up.weaponId ? 'rifle' : up.weaponId;
  } else if (up.type === 'skin' && up.skinId) {
    save.equippedSkin = save.equippedSkin === up.skinId ? 'default' : up.skinId;
  } else if (up.type === 'mechSkin' && up.mechSkinId) {
    save.equippedMechSkin = save.equippedMechSkin === up.mechSkinId ? 'default' : up.mechSkinId;
  }
  persistSave(save);
}

// Repeatable Coin Sink (#30): Lucky Supply Crate (150 coins)
export function openSupplyCrate(save) {
  if (save.coins < SUPPLY_CRATE_COST) return null;
  save.coins -= SUPPLY_CRATE_COST;

  const roll = Math.random();
  let rewardText = '';
  if (roll < 0.25) {
    save.boosters.extraSquad = Math.min(20, (save.boosters.extraSquad || 0) + 5);
    rewardText = '🛡️ +5 Bonus Soldiers queued for your next run!';
  } else if (roll < 0.48) {
    save.boosters.doubleCoins = true;
    rewardText = '🪙 2× Coin Booster queued for your next run!';
  } else if (roll < 0.70) {
    save.boosters.instantMech = true;
    rewardText = '🤖 Instant Mech Drop queued for your next run!';
  } else if (roll < 0.90) {
    const refund = 100 + Math.floor(Math.random() * 140);
    save.coins += refund;
    rewardText = `💰 Coin Stash! Found ${refund} coins inside!`;
  } else {
    const jackpot = 350 + Math.floor(Math.random() * 200);
    save.coins += jackpot;
    rewardText = `💎 JACKPOT! Cracked open ${jackpot} coins!`;
  }

  persistSave(save);
  return rewardText;
}

// High-Roller Coin Sink (#50): Mega Supply Vault (500 coins)
export function openMegaVault(save) {
  if (save.coins < MEGA_VAULT_COST) return null;
  save.coins -= MEGA_VAULT_COST;

  const roll = Math.random();
  let rewardText = '';
  if (roll < 0.65) {
    save.boosters.extraSquad = Math.min(25, (save.boosters.extraSquad || 0) + 8);
    save.boosters.doubleCoins = true;
    save.boosters.instantMech = true;
    rewardText = '👑 TRIPLE PACK! +8 Soldiers, 2× Coins & Instant Mech queued!';
  } else {
    const jackpot = 650 + Math.floor(Math.random() * 550);
    save.coins += jackpot;
    rewardText = `💎 MEGA VAULT JACKPOT! Won ${jackpot} coins!`;
  }
  persistSave(save);
  return rewardText;
}

export function consumeRunBoosters(save) {
  const b = {
    extraSquad: save.boosters?.extraSquad || 0,
    doubleCoins: Boolean(save.boosters?.doubleCoins),
    instantMech: Boolean(save.boosters?.instantMech),
  };
  save.boosters = { extraSquad: 0, doubleCoins: false, instantMech: false };
  persistSave(save);
  return b;
}

export function recordEndlessRun(save, entry) {
  const list = Array.isArray(save.leaderboard) ? [...save.leaderboard] : [];
  list.push({
    score: Math.max(0, Math.floor(entry.score || 0)),
    timeSec: Math.max(0, Math.floor(entry.timeSec || 0)),
    kills: Math.max(0, Math.floor(entry.kills || 0)),
    peakSquad: Math.max(1, Math.floor(entry.peakSquad || 1)),
    date: new Date().toLocaleDateString(),
  });
  list.sort((a, b) => b.score - a.score);
  save.leaderboard = list.slice(0, 10);
  if (entry.score > save.endlessBest) {
    save.endlessBest = Math.floor(entry.score);
  }
  persistSave(save);
}

export function getPlayerModifiers(save, activeBoosters = null) {
  const u = save.upgrades || {};
  const lv = (id) => u[id] || 0;
  const b = activeBoosters || { extraSquad: 0, doubleCoins: false, instantMech: false };

  return {
    startSquad: 1 + lv('startSquad') + (b.extraSquad || 0),
    damageMult: 1 + lv('damage') * 0.18,
    fireRateMult: 1 + lv('fireRate') * 0.10,
    coinMult: (1 + lv('coinBonus') * 0.25) * (b.doubleCoins ? 2 : 1),

    // New Combat upgrades
    critChance: 0.08 + lv('critChance') * 0.04,
    critMult: 2.0 + lv('critDamage') * 0.15,
    basePierce: lv('pierce'),
    splashRadiusMult: 1 + lv('splashRadius') * 0.15,
    moveSpeedMult: 1 + lv('moveSpeed') * 0.12,
    gateHitsPerTick: Math.max(1, 3 - lv('gateFlipSpeed')),
    bulletSpeedMult: 1 + lv('bulletSpeed') * 0.12,
    spreadMult: Math.max(0.25, 1 - lv('accuracy') * 0.15),
    vampEveryKills: lv('vampKills') > 0 ? 60 - lv('vampKills') * 10 : 0,
    comboCoinBoost: 1 + lv('overdriveCoins') * 0.20,

    // Armory
    startWeapon: save.equippedWeapon || 'rifle',
    evoBonus: lv('evoBoost') * 0.15,
    objDamageMult: 1 + lv('barrelBonus') * 0.25,
    shieldPenetration: Math.min(0.95, 0.25 + lv('shieldPierce') * 0.15),
    masteryRifle: 1 + lv('masteryRifle') * 0.20,
    masteryRapid: 1 + lv('masteryRapid') * 0.18,
    extraShotgunPellets: lv('shotgunPellets'),
    masteryHeavy: 1 + lv('masteryHeavy') * 0.20,

    // Mech & Orbital
    mechDuration: 22 + lv('mechDuration') * 5,
    mechDamageMult: 1 + lv('mechDamage') * 0.25,
    startMech: lv('startMech') > 0 || Boolean(b.instantMech),
    mechRofMult: 1 + lv('mechFireRate') * 0.15,
    mechSplashMult: 1 + lv('mechSplash') * 0.20,
    orbitalSpeedMult: 1 + lv('orbitalSpeed') * 0.15,
    orbitalDamageMult: 1 + lv('orbitalDamage') * 0.30,
    orbitalStartCharge: lv('orbitalStart') > 0 ? 1.0 : 0.5,
    orbitalWidthMult: 1 + lv('orbitalWidth') * 0.20,
    orbitalKillMult: 1 + lv('orbitalKillBoost') * 0.25,

    // Tactical
    shieldHits: lv('startShield'),
    medicInterval: lv('medicRegen') > 0 ? Math.max(7, 20 - lv('medicRegen') * 2.5) : 0,
    comboHoldSec: 3.2 + lv('comboHold') * 0.8,
    perkIntervalSec: Math.max(14, 28 - lv('perkSpeed') * 3),
    bossDamageMult: 1 + lv('bossDamage') * 0.20,
    gateExtraSquad: lv('gateBonus'),
    secondWind: lv('secondWind') > 0,
    crateCoinMult: 1 + lv('crateCoins') * 0.35,
    bossCoinMult: 1 + lv('bossCoins') * 0.35,

    // Cosmetics
    skinId: save.equippedSkin || 'default',
    mechSkinId: save.equippedMechSkin || 'default',
  };
}
