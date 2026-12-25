# Changelog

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
