# Changelog

## Version 00.02.01
Date: 2026-12-24

### Changes
- Moved player squad & Mech forward (`PLAYER_Z: 14 → 6.5`) and tuned camera framing so your full squad and Mech are clearly visible in the lower third of the screen above the HUD.

## Version 00.02.00
Date: 2026-12-24

### Changes
- **Combat Juice & HUD:** Added floating damage/crit/gate popups, 2× critical hits, a decaying Kill-Streak Combo Multiplier (`×2` / `×3` / `×5`), ascending musical pitch when shooting red gates blue, and visible version badge (`v00.02.00`) on the main menu.
- **Active Ability & Weapon Evolutions:** Added the recharging **Orbital Laser Strike** (`Space` or HUD button) sweeping across the bridge, plus **Weapon Evolutions (`MK-I → MK-II → MK-III`)** when popping matching weapon bubbles.
- **Squad & Gates:** Added **Elite Gold Soldier compression** (1 Gold Elite = 10 regulars for massive 250-soldier armies at 60 FPS), **moving/sliding gates**, **purple Stat Gates** (`+20% DMG`, `+15% ROF`, `+15% CRIT`), and colorblind-friendly gate symbols (`▲` / `▼` / `★`).
- **New Enemies & Boss Mechanics:** Added **Riot-Shield Zombies** (block 75% frontal non-splash shots), **Exploder Zombies** (AoE chain explosions on death), and **telegraphed Boss Slam danger lanes**.
- **Biomes, Perks & Leaderboard:** Added 5 rotating **Bridge Biomes** (*Daylight Metro*, *Golden Sunset*, *Neon Night*, *Desert Canyon*, *Frozen Overpass*), **1-of-3 Roguelike Mid-Run Perk Drafts**, a local **Top 10 Endless Leaderboard**, auto-pause on tab switch, and `Space`/`M`/`P`/`R` shortcuts.

## Version 00.01.02
Date: 2026-12-24

### Changes
- Added `LICENSE` (Copyright © 2026 Zephino, All Rights Reserved) matching Zephino's other games, plus `CREDITS.md` for third-party MIT libraries (Three.js, Vite).
- Added copyright notice to the main menu.

## Version 00.01.01
Date: 2026-12-24

### Changes
- Fixed an Endless Mode crash caused by Mech piercing splash shots iterating past the shrunk zombie array.
- Cached bullet materials and disposed dynamic gate/crate/barrel/bubble CanvasTextures and particle materials on despawn for long Endless runs.

## Version 00.01.00
Date: 2026-12-24

### Changes
- Initial browser release of **Bridge Blitz**, a 100% ad-free 3D bridge arcade shooter built with Three.js and Vite.
- Added shoot-to-flip math gates (`-N` / `+N` / `×2` / `×3`) that grow or shrink your squad.
- Added destructible sandstone Mech Crates that deploy a temporary twin-autocannon Mech companion.
- Added floating Weapon Bubbles (Dual SMG, Combat Shotgun, Rail Sniper, Plasma Launcher, Vulcan Minigun) and explosive red barrels.
- Added Stage mode with Titan Boss fights, Endless survival mode, and a persistent coin-only Upgrade Shop.
