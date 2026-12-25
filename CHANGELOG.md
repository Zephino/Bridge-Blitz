# Changelog

## Version 00.06.00
Date: 2026-12-25

### Changes
- **Golden Cargo Container & Escort Auto-Turret:** Added ribbed golden shipping containers topped with a glowing ring and spinning turret; breaking one deploys an autonomous **Escort Auto-Turret** for 18s that tracks and sprays the nearest enemies (stacks with your Mech!).
- **Staggered Multiplier Gate Chains (`×2 → ×3/×4`) & Blue Recruit Orbs:** Added sequential multiplier combos followed by rows of glowing floating **Blue Recruit Orbs** that you scoop up on contact for instant `+1` reinforcements.
- **Concrete Funnel Barriers:** Added beveled half-lane concrete roadblocks that deflect your squad into S-curve choke points without unfair insta-kills.
- **New Weapon — ⚡ Tesla Coil:** Added a high-voltage chain-lightning gun whose bolts jump to up to 4 nearby zombies on every hit, ripping through Crimson Carpet Hordes (drops in Weapon Bubbles, Target Giants, and unlockable in the Armory — 56 total coin items).

## Version 00.05.00
Date: 2026-12-25

### Changes
- **Giant Bullseye Target Blocker:** Added a massive seated lane-blocking Target Giant with a red-and-white belly bullseye (center hits deal `2×` Bullseye Crit damage!), live bold HP counter, and an instant **MK-3 Super Weapon** drop (Vulcan Minigun MK-3 or Inferno Flamer MK-3) + coin bounty on defeat.
- **New Weapon — 🔥 Inferno Flamer:** Added a roaring short-to-mid-range Flamethrower that fires glowing AoE fireballs, ignites hordes with white-hot/orange burning Damage-over-Time, and can be unlocked as a starting weapon in the Armory (55 total coin items).
- **Squad Formation Toggle (`↔ LINE` / `▲ SPEAR`):** Tap the HUD button or press `F` / `Shift` to switch between a wide horizontal firing line (sweeping hordes) and a tight focused spear (melting single-lane Target Giants & Crates).
- **Longer Arcade Bullet Tracers:** Elongated bullet streaks for sharper, punchier gunfire readability.

## Version 00.04.00
Date: 2026-12-24

### Changes
- **Side Rail Conveyor Cards (Gun Run Inspired):**
  - Left edge of the bridge now spawns rhythmic chains of shoot-to-claim blue `+1` cards mounted on spinning brass gears—rake down the rail to rapidly stack soldiers!
  - Right edge spawns high-HP gold **Gear Jackpot Pedestals** (`+12`, `+25`, `+50`, up to `+99` soldiers + bonus coins) that erupt in golden shockwaves when shattered.
- **Crimson Carpet Horde Waves:** Every 3rd wave spawns a dense, shoulder-to-shoulder crimson swarm marching down the center of the bridge.
- **Tactical Ground Rings:** Added crisp glowing green ground rings beneath regular soldiers (and gold rings beneath Elite Soldiers) so your squad formation pops clearly against the deck.
- **6th Biome — Sky Clockwork:** Added a bright sky-bridge biome flanked by giant rotating brass clockwork gears.

## Version 00.03.02
Date: 2026-12-24

### Changes
- Added Screen Wake Lock (`navigator.wakeLock`) so mobile screens stay awake while actively playing, and automatically release the lock when paused, on menus, or after a run ends.

## Version 00.03.01
Date: 2026-12-24

### Changes
- **Mobile Fix:** Fixed Armory & Shop and Leaderboard being trapped on mobile—moved `touch-action: none` strictly onto the game canvas so shop lists scroll smoothly with touch, constrained modal height to `100dvh` with safe-area insets so the `BACK` button stays on-screen, added top-right `✕` close buttons, and enabled tap-outside-to-close.
- **Mobile HUD Polish:** Added responsive compact wrapping for narrow phone screens (`<= 560px`).

## Version 00.03.00
Date: 2026-12-24

### Changes
- **50 New Coin-Purchasable Items (54 Total) Across 5 Armory & Shop Tabs:**
  - **Combat (10 new):** Critical Optics, Devastating Crits, Armor-Piercing Core, High-Explosive Shells, Quick Strafe Boots, Gate Breaker Rounds, High-Velocity Rounds, Precision Stabilizer, Vampiric Recruitment, Combo Payout Surge.
  - **Armory (12 new):** Unlock & equip starting weapons (Dual SMG, Combat Shotgun, Rail Sniper, Plasma Launcher, Vulcan Minigun), Evolution Mastery, Demolition Rounds, Shield Breaker, Assault Rifle Mastery, Rapid-Fire Mastery, Buckshot Overpack, Heavy Ordnance Mastery.
  - **Mech & Laser (10 new):** Mech Battery Pack, Mech Heavy Cannons, Drop-In Mech Bay (free Mech at start), Mech Rapid Loader, Mech Splash Warheads, Orbital Super-Capacitor, Orbital Hyper-Beam, Pre-Charged Satellite, Orbital Wide Lens, Orbital Kill-Siphon.
  - **Tactical (9 new):** Energy Aegis Shield (with live HUD shield counter), Field Medic Corps, Combo Keeper, Rapid Supply Drops, Titan Slayer Rounds, Gate Recruitment Bonus, Second Wind Protocol, Demolition Scavenger, Boss Bounty Contract.
  - **Skins & Crates (9 new):** 5 equippable 3D Squad Skins (*Spec-Ops Shadow*, *Arctic Ops*, *Neon Cyber*, *Emerald Ops*, *Solar Guard*), 2 equippable 3D Mech Paint Jobs (*Crimson Titan*, *Cyber Cobalt*), plus repeatable **Lucky Supply Crate (150 🪙)** and **Mega Supply Vault (500 🪙)** for next-run boosters & coin jackpots.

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
