import { UPGRADES, getUpgradeCost } from './config.js';

const SAVE_KEY = 'bridge_blitz_save_v1';

const DEFAULT_SAVE = {
  coins: 0,
  highestStage: 1,
  endlessBest: 0,
  muted: false,
  upgrades: {
    startSquad: 0,
    damage: 0,
    fireRate: 0,
    coinBonus: 0,
  },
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
      upgrades: {
        ...DEFAULT_SAVE.upgrades,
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
    // Ignore storage quota errors in restricted browsing modes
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
  persistSave(save);
  return true;
}

export function getPlayerModifiers(save) {
  const u = save.upgrades || DEFAULT_SAVE.upgrades;
  return {
    startSquad: 1 + (u.startSquad || 0),
    damageMult: 1 + (u.damage || 0) * 0.18,
    fireRateMult: 1 + (u.fireRate || 0) * 0.10,
    coinMult: 1 + (u.coinBonus || 0) * 0.25,
  };
}
