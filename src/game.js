import * as THREE from 'three';
import {
  BRIDGE,
  BIOMES,
  WEAPONS,
  WEAPON_DROP_POOL,
  RUN_PERKS,
  STAT_GATE_DEFS,
  getStageConfig,
} from './config.js';
import { sfx } from './audio.js';
import {
  createEnvironment,
  createSoldierMesh,
  createMechMesh,
  createZombieMesh,
  createGateMesh,
  createMechCrateMesh,
  createBarrelMesh,
  createWeaponBubbleMesh,
  createGoldContainerMesh,
  createAutoTurretMesh,
  createRecruitOrbMesh,
  createFunnelBarrierMesh,
  createTargetGiantMesh,
  createRailCardMesh,
  createTelegraphMesh,
  createOrbitalBeamMesh,
  createBulletMesh,
  createParticleMesh,
  disposeDynamicTextures,
} from './models.js';

const MAX_REGULAR_SOLDIERS = 25;
const MAX_ELITE_SOLDIERS = 16;

export class BridgeBlitzGame {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.state = 'menu'; // menu | playing | paused | perk | gameover | victory
    this.mode = 'stage'; // stage | endless
    this.stageNum = 1;
    this.stageConfig = getStageConfig(1);
    this.modifiers = { startSquad: 1, damageMult: 1, fireRateMult: 1, coinMult: 1 };

    this._projVec = new THREE.Vector3();

    this.initRenderer();
    this.initScene();
    this.initInput();

    this.entities = {
      soldiers: [],
      zombies: [],
      gates: [],
      crates: [],
      barrels: [],
      bubbles: [],
      railCards: [],
      orbs: [],
      barriers: [],
      bullets: [],
      particles: [],
      telegraphs: [],
    };

    this.mechMesh = null;
    this.turretMesh = null;
    this.orbitalBeam = null;

    this.resetRunState();
    this.lastTime = performance.now();
    this._loop = this.loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());
  }

  handleResize() {
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    this.renderer.setSize(w, h, false);
    if (this.camera) {
      this.camera.aspect = w / h;
      this.camera.fov = w / h < 0.62 ? 56 : 48;
      this.camera.updateProjectionMatrix();
    }
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xc2d5e3);
    this.scene.fog = new THREE.FogExp2(0xc2d5e3, 0.0085);

    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(w / h < 0.62 ? 56 : 48, w / h, 0.5, 220);
    this.baseCamPos = new THREE.Vector3(0, 12.2, 24.5);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(0, 1.2, -6);

    this.hemiLight = new THREE.HemisphereLight(0xf2f8ff, 0x616c78, 1.15);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5e4, 1.1);
    this.sunLight.position.set(14, 30, 18);
    this.scene.add(this.sunLight);

    this.env = createEnvironment(this.scene, this.hemiLight, this.sunLight);
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
  }

  initInput() {
    this.keys = { left: false, right: false };
    this.pointerActive = false;
    this.lastPointerX = 0;

    window.addEventListener('keydown', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.right = true;
      if ((e.code === 'Escape' || e.code === 'KeyP') && (this.state === 'playing' || this.state === 'paused')) {
        this.callbacks.onTogglePause?.();
      }
      if (e.code === 'Space' && this.state === 'playing') {
        e.preventDefault();
        this.triggerOrbitalStrike();
      }
      if (e.code === 'KeyM') {
        this.callbacks.onToggleMute?.();
      }
      if ((e.code === 'KeyF' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && this.state === 'playing') {
        this.toggleFormation();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.right = false;
    });

    // Auto-pause on tab switch (#94)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'playing') {
        this.callbacks.onAutoPause?.();
      }
    });

    const onDown = (clientX) => {
      sfx.unlock();
      if (this.state !== 'playing') return;
      this.pointerActive = true;
      this.lastPointerX = clientX;
    };

    const onMove = (clientX) => {
      if (!this.pointerActive || this.state !== 'playing') return;
      const dx = clientX - this.lastPointerX;
      this.lastPointerX = clientX;
      const rect = this.canvas.getBoundingClientRect();
      const worldPerPx = (BRIDGE.WIDTH * 1.15) / Math.max(rect.width, 280);
      this.targetX = THREE.MathUtils.clamp(
        this.targetX + dx * worldPerPx,
        -BRIDGE.PLAYABLE_HALF_X,
        BRIDGE.PLAYABLE_HALF_X
      );
    };

    const onUp = () => {
      this.pointerActive = false;
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      this.canvas.setPointerCapture?.(e.pointerId);
      onDown(e.clientX);
    });
    this.canvas.addEventListener('pointermove', (e) => onMove(e.clientX));
    this.canvas.addEventListener('pointerup', onUp);
    this.canvas.addEventListener('pointercancel', onUp);
  }

  emitPopup(x, y, z, text, kind = 'dmg') {
    if (!this.callbacks.onPopup) return;
    this._projVec.set(x, y, z).project(this.camera);
    if (this._projVec.z > 1) return;
    const rect = this.canvas.getBoundingClientRect();
    const px = (this._projVec.x * 0.5 + 0.5) * rect.width;
    const py = (-this._projVec.y * 0.5 + 0.5) * rect.height;
    this.callbacks.onPopup(px, py, text, kind);
  }

  clearWorld() {
    for (const list of [this.entities.gates, this.entities.crates, this.entities.barrels, this.entities.bubbles, this.entities.railCards]) {
      for (const item of list) disposeDynamicTextures(item.mesh);
    }
    for (const p of this.entities.particles) {
      p.mesh.material?.dispose();
    }
    for (const t of this.entities.telegraphs) {
      t.mesh.material?.dispose();
    }
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    this.entities.soldiers = [];
    this.entities.zombies = [];
    this.entities.gates = [];
    this.entities.crates = [];
    this.entities.barrels = [];
    this.entities.bubbles = [];
    this.entities.railCards = [];
    this.entities.orbs = [];
    this.entities.barriers = [];
    this.entities.bullets = [];
    this.entities.particles = [];
    this.entities.telegraphs = [];
    this.mechMesh = null;
    this.turretMesh = null;
    this.orbitalBeam = null;
  }

  resetRunState() {
    this.clearWorld();
    this.playerX = 0;
    this.targetX = 0;
    this.squadCount = this.modifiers.startSquad || 1;
    this.peakSquad = this.squadCount;
    this.formation = 'line'; // 'line' (wide firing wall) | 'spear' (tight focus)
    this.weaponId = this.modifiers.startWeapon || 'rifle';
    this.weaponTier = 1; // MK-I..MK-III (#16)
    this.fireCooldown = 0;
    this.mechTimer = 0;
    this.mechFireCooldown = 0;
    this.turretTimer = 0;
    this.turretFireCooldown = 0;

    // Aegis Shield, Field Medic & Second Wind
    this.shieldCharges = this.modifiers.shieldHits || 0;
    this.medicTimer = this.modifiers.medicInterval || 0;
    this.secondWindAvailable = Boolean(this.modifiers.secondWind);
    this.vampKillCounter = 0;

    // Run-scoped roguelike buffs (#34, #72)
    this.runBuffs = {
      dmgMult: 1,
      rofMult: 1,
      critChance: this.modifiers.critChance ?? 0.08,
      extraPierce: this.modifiers.basePierce || 0,
      explosiveKills: false,
      orbitalCdMult: 1,
    };

    // Combo meter (#6)
    this.comboCount = 0;
    this.comboTimer = 0;

    // Orbital Laser Strike (#17)
    this.orbitalCharge = this.modifiers.orbitalStartCharge ?? 0.5;
    this.orbitalActiveTimer = 0;
    this.orbitalSweepX = 0;

    // Timers
    this.elapsed = 0;
    this.score = 0;
    this.kills = 0;
    this.coinsEarned = 0;
    this.shakeTime = 0;
    this.shakeIntensity = 0;

    this.waveTimer = 0.8;
    this.gateTimer = 2.6;
    this.featureTimer = 5.0;
    this.railTimer = 3.8;
    this.waveCounter = 0;
    this.perkTimer = this.modifiers.perkIntervalSec || 28;
    this.bossSpawned = false;
    this.bossEntity = null;
    this.bossSlamTimer = 4.0;
    this.endlessBossTimer = 38;
    this.endlessBiomeIdx = 0;

    this.currentBiome = this.stageConfig.biome || BIOMES[0];
    this.env.setBiome(this.currentBiome);

    this.syncSoldierMeshes();
    if (this.modifiers.startMech && this.state === 'playing') {
      this.deployMech(this.modifiers.mechDuration || 22);
    }
  }

  startRun(mode, stageNum, modifiers) {
    sfx.unlock();
    this.mode = mode;
    this.stageNum = stageNum;
    this.modifiers = modifiers;
    this.stageConfig = getStageConfig(stageNum);
    this.state = 'playing';
    this.resetRunState();
    this.pushHud();
    this.callbacks.onToast?.(
      mode === 'endless'
        ? `ENDLESS · ${this.currentBiome.name}`
        : `STAGE ${stageNum} · ${this.currentBiome.name}`
    );
  }

  setPaused(paused) {
    if (paused && this.state === 'playing') this.state = 'paused';
    else if (!paused && this.state === 'paused') this.state = 'playing';
  }

  returnToMenu() {
    this.state = 'menu';
    this.resetRunState();
  }

  toggleFormation() {
    this.formation = this.formation === 'line' ? 'spear' : 'line';
    this.syncSoldierMeshes();
    sfx.playGate(true);
    this.callbacks.onToast?.(
      this.formation === 'line' ? '↔ WIDE LINE FORMATION' : '▲ TIGHT SPEAR FORMATION'
    );
    this.pushHud();
  }

  // Elite Gold Soldier Compression (#30): 1 Gold Elite = 10 regulars once squad > 25
  syncSoldierMeshes() {
    const total = Math.max(0, Math.floor(this.squadCount));
    if (total > this.peakSquad) this.peakSquad = total;

    let elites = 0;
    let regulars = total;
    if (total > MAX_REGULAR_SOLDIERS) {
      elites = Math.min(MAX_ELITE_SOLDIERS, Math.floor((total - 10) / 10));
      regulars = Math.min(MAX_REGULAR_SOLDIERS, Math.max(0, total - elites * 10));
    }

    const desiredTotal = elites + regulars;
    const currentElites = this.entities.soldiers.filter((s) => s.isElite).length;
    const currentRegulars = this.entities.soldiers.length - currentElites;

    if (currentElites !== elites || currentRegulars !== regulars) {
      // Rebuild soldier mesh pool cleanly when composition changes
      for (const s of this.entities.soldiers) this.worldGroup.remove(s.mesh);
      this.entities.soldiers = [];
      for (let i = 0; i < elites; i++) {
        const mesh = createSoldierMesh(true, this.modifiers.skinId || 'default');
        mesh.position.set(this.playerX, 0, BRIDGE.PLAYER_Z);
        this.worldGroup.add(mesh);
        this.entities.soldiers.push({ mesh, isElite: true, offsetX: 0, offsetZ: 0 });
      }
      for (let i = 0; i < regulars; i++) {
        const mesh = createSoldierMesh(false, this.modifiers.skinId || 'default');
        mesh.position.set(this.playerX, 0, BRIDGE.PLAYER_Z);
        this.worldGroup.add(mesh);
        this.entities.soldiers.push({ mesh, isElite: false, offsetX: 0, offsetZ: 0 });
      }
    }

    for (let i = 0; i < desiredTotal; i++) {
      const s = this.entities.soldiers[i];
      if (this.formation === 'line') {
        const perRow = Math.min(desiredTotal, 7);
        const row = Math.floor(i / perRow);
        const col = i % perRow;
        const rowCount = Math.min(perRow, desiredTotal - row * perRow);
        s.offsetX = (col - (rowCount - 1) * 0.5) * 0.78;
        s.offsetZ = row * 0.72;
      } else if (i === 0) {
        s.offsetX = 0;
        s.offsetZ = 0;
      } else {
        const angle = i * 2.39996;
        const radius = 0.44 * Math.sqrt(i);
        s.offsetX = Math.cos(angle) * radius;
        s.offsetZ = Math.sin(angle) * radius * 0.72;
      }
    }
  }

  deployMech(duration = null) {
    const dur = duration ?? (this.modifiers.mechDuration || 22);
    this.mechTimer = Math.max(this.mechTimer, 0) + dur;
    if (!this.mechMesh) {
      this.mechMesh = createMechMesh(this.modifiers.mechSkinId || 'default');
      this.mechMesh.position.set(this.playerX, 0, BRIDGE.PLAYER_Z + 1.3);
      this.worldGroup.add(this.mechMesh);
    }
    sfx.playPowerup();
    this.addShake(0.3, 0.35);
    this.callbacks.onToast?.('🤖 MECH DEPLOYED!');
  }

  deployAutoTurret(duration = 18) {
    this.turretTimer = Math.max(this.turretTimer, 0) + duration;
    if (!this.turretMesh) {
      this.turretMesh = createAutoTurretMesh();
      this.turretMesh.position.set(this.playerX, 0, BRIDGE.PLAYER_Z - 0.8);
      this.worldGroup.add(this.turretMesh);
    }
    sfx.playPowerup();
    this.addShake(0.22, 0.22);
    this.callbacks.onToast?.('🔫 AUTO-TURRET DEPLOYED!');
  }

  // Centralized squad damage handler with Energy Aegis Shield & Second Wind Protocol
  applySquadLoss(lossAmount, popupText = null) {
    if (this.shieldCharges > 0) {
      this.shieldCharges -= 1;
      sfx.playGate(true);
      this.spawnParticles(this.playerX, 1.4, BRIDGE.PLAYER_Z, 0x45e8ff, 14, 8);
      this.emitPopup(this.playerX, 2.3, BRIDGE.PLAYER_Z, `🛡 BLOCKED! (${this.shieldCharges})`, 'pos');
      return false;
    }
    this.squadCount -= lossAmount;
    if (popupText) {
      this.emitPopup(this.playerX, 2.2, BRIDGE.PLAYER_Z, popupText, 'neg');
    }
    if (this.squadCount <= 0 && this.secondWindAvailable) {
      this.secondWindAvailable = false;
      this.squadCount = 5;
      sfx.playOrbitalStrike();
      this.addShake(0.45, 0.45);
      this.spawnParticles(this.playerX, 1.5, BRIDGE.PLAYER_Z, 0xffe047, 24, 11);
      this.applySplashDamage(this.playerX, BRIDGE.PLAYER_Z - 4, 9.5, 450 * this.getDifficultyScale(), true);
      this.callbacks.onToast?.('⚡ SECOND WIND ACTIVATED! +5 SQUAD');
      this.syncSoldierMeshes();
      return false;
    }
    this.syncSoldierMeshes();
    if (this.squadCount <= 0) {
      this.handleGameOver();
      return true;
    }
    return false;
  }

  // Active Ability: Orbital Laser Strike (#17)
  triggerOrbitalStrike() {
    if (this.state !== 'playing' || this.orbitalCharge < 1 || this.orbitalActiveTimer > 0) return;
    this.orbitalCharge = 0;
    this.orbitalActiveTimer = 1.45;
    this.orbitalSweepX = -BRIDGE.HALF_WIDTH + 0.8;
    if (!this.orbitalBeam) {
      this.orbitalBeam = createOrbitalBeamMesh();
      this.worldGroup.add(this.orbitalBeam);
    }
    this.orbitalBeam.visible = true;
    this.orbitalBeam.position.set(this.orbitalSweepX, 0, -8);
    sfx.playOrbitalStrike();
    this.addShake(0.6, 0.45);
    this.callbacks.onToast?.('🛰️ ORBITAL LASER STRIKE!');
  }

  // Roguelike 1-of-3 Perk Draft (#72)
  openPerkDraft() {
    if (this.state !== 'playing') return;
    this.state = 'perk';
    const pool = [...RUN_PERKS];
    const choices = [];
    for (let i = 0; i < 3 && pool.length > 0; i++) {
      const idx = Math.floor(Math.random() * pool.length);
      choices.push(pool.splice(idx, 1)[0]);
    }
    sfx.playPowerup();
    this.callbacks.onPerkDraft?.(choices);
  }

  applyPerk(perkId) {
    if (perkId === 'crit') this.runBuffs.critChance += 0.2;
    else if (perkId === 'rof') this.runBuffs.rofMult += 0.22;
    else if (perkId === 'dmg') this.runBuffs.dmgMult += 0.25;
    else if (perkId === 'pierce') this.runBuffs.extraPierce += 1;
    else if (perkId === 'explosive') this.runBuffs.explosiveKills = true;
    else if (perkId === 'reinforce') {
      this.squadCount = Math.min(250, this.squadCount + 6);
      this.syncSoldierMeshes();
    } else if (perkId === 'orbital') {
      this.runBuffs.orbitalCdMult *= 0.65;
      this.orbitalCharge = 1;
    } else if (perkId === 'mech') {
      this.deployMech(18);
    }
    sfx.playGate(true);
    this.state = 'playing';
    this.pushHud();
  }

  addShake(duration, intensity) {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  spawnParticles(x, y, z, colorHex, count = 8, speed = 6) {
    for (let i = 0; i < count; i++) {
      const mesh = createParticleMesh(colorHex, 0.18 + Math.random() * 0.18);
      mesh.position.set(x, y, z);
      this.worldGroup.add(mesh);
      this.entities.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * speed * 1.4,
        vy: 1.8 + Math.random() * speed,
        vz: (Math.random() - 0.5) * speed * 1.4,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
      });
    }
  }

  getComboMultiplier() {
    if (this.comboCount >= 35) return 5;
    if (this.comboCount >= 18) return 3;
    if (this.comboCount >= 8) return 2;
    return 1;
  }

  getDifficultyScale() {
    if (this.mode === 'stage') {
      return this.stageConfig.zombieHpScale * (1 + (this.elapsed / this.stageConfig.durationSec) * 0.5);
    }
    return 1 + this.elapsed * 0.032;
  }

  getScrollSpeed() {
    if (this.mode === 'stage') return this.stageConfig.scrollSpeed;
    return Math.min(20.5, 13.5 + this.elapsed * 0.05);
  }

  // --- Spawners ---

  spawnZombieWave() {
    this.waveCounter += 1;
    const diff = this.getDifficultyScale();

    // Every 3rd wave: tight Gun-Run style Crimson Carpet Horde down the center!
    if (this.waveCounter % 3 === 0) {
      const cols = 6;
      const rows = Math.min(6, 3 + Math.floor(diff * 0.8));
      const hp = 15 * diff;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const mesh = createZombieMesh('carpet');
          const x = -2.25 + c * 0.9;
          const z = BRIDGE.SPAWN_Z - r * 1.15;
          mesh.position.set(x, 0, z);
          this.worldGroup.add(mesh);
          this.entities.zombies.push({
            mesh,
            kind: 'carpet',
            hp,
            maxHp: hp,
            speed: 0.95 * this.stageConfig.zombieSpeed,
            radius: 0.48,
            coinValue: 2,
            scoreValue: 14,
            hitFlash: 0,
          });
        }
      }
      return;
    }

    const laneChoice = Math.random();
    let minX = -BRIDGE.PLAYABLE_HALF_X + 0.4;
    let maxX = BRIDGE.PLAYABLE_HALF_X - 0.4;
    if (laneChoice < 0.34) maxX = -0.5;
    else if (laneChoice < 0.68) minX = 0.5;

    const count = Math.min(22, 6 + Math.floor(diff * 3.5) + Math.floor(Math.random() * 5));
    const baseHp = 22 * diff;

    if (Math.random() < 0.42) {
      const bx = (minX + maxX) * 0.5;
      this.spawnBarrel(bx, BRIDGE.SPAWN_Z + 2.5, Math.round(45 * diff));
    }

    for (let i = 0; i < count; i++) {
      const roll = Math.random();
      let kind = 'runner';
      if (diff > 1.35 && roll < 0.1) kind = 'brute';
      else if (diff > 1.15 && roll < 0.22) kind = 'shield';
      else if (diff > 1.1 && roll < 0.33) kind = 'exploder';

      const mesh = createZombieMesh(kind);
      const x = minX + Math.random() * (maxX - minX);
      const z = BRIDGE.SPAWN_Z - Math.random() * 11;
      mesh.position.set(x, 0, z);
      this.worldGroup.add(mesh);

      const hpMult = kind === 'brute' ? 3.6 : kind === 'shield' ? 2.4 : kind === 'exploder' ? 1.1 : 1;
      const spdMult = kind === 'brute' ? 0.78 : kind === 'shield' ? 0.82 : 0.95 + Math.random() * 0.22;
      const hp = baseHp * hpMult;

      this.entities.zombies.push({
        mesh,
        kind,
        hp,
        maxHp: hp,
        speed: spdMult * this.stageConfig.zombieSpeed,
        radius: kind === 'brute' ? 0.95 : kind === 'shield' ? 0.72 : 0.52,
        coinValue: kind === 'brute' ? 8 : kind === 'shield' ? 5 : kind === 'exploder' ? 4 : 2,
        scoreValue: kind === 'brute' ? 45 : kind === 'shield' ? 30 : kind === 'exploder' ? 25 : 12,
        hitFlash: 0,
      });
    }
  }

  spawnBoss(nameOverride, hpOverride) {
    const hp = hpOverride ?? this.stageConfig.bossHp;
    const name = nameOverride ?? this.stageConfig.bossName;
    const mesh = createZombieMesh('boss');
    mesh.position.set(0, 0, BRIDGE.SPAWN_Z - 4);
    this.worldGroup.add(mesh);

    const boss = {
      mesh,
      kind: 'boss',
      name,
      hp,
      maxHp: hp,
      speed: 5.2,
      radius: 2.1,
      coinValue: 85,
      scoreValue: 550,
      hitFlash: 0,
    };
    this.entities.zombies.push(boss);
    this.bossEntity = boss;
    this.bossSlamTimer = 3.5;
    this.addShake(0.4, 0.3);
    this.callbacks.onToast?.(`⚠ BOSS: ${name}!`);
  }

  spawnGatePair() {
    const leftX = -BRIDGE.HALF_WIDTH * 0.5;
    const rightX = BRIDGE.HALF_WIDTH * 0.5;

    // 25% chance: Staggered Multiplier Chain (×2 -> ×3/×4 + Blue Recruit Orbs + opposite Concrete Funnel!)
    if (Math.random() < 0.25 && this.squadCount < 55) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const laneX = side * (BRIDGE.HALF_WIDTH * 0.5);
      const oppX = -laneX;

      const g1Mesh = createGateMesh('mul', 2);
      g1Mesh.position.set(laneX, 0, BRIDGE.SPAWN_Z + 5);
      this.worldGroup.add(g1Mesh);
      this.entities.gates.push({
        mesh: g1Mesh,
        op: 'mul',
        value: 2,
        stat: null,
        label: null,
        x: laneX,
        width: g1Mesh.userData.width,
        shotAccum: 0,
        hitsPerStep: 999,
        sliding: false,
        triggered: false,
      });

      const secondMult = Math.random() < 0.65 ? 3 : 4;
      const g2Mesh = createGateMesh('mul', secondMult);
      g2Mesh.position.set(laneX, 0, BRIDGE.SPAWN_Z - 7);
      this.worldGroup.add(g2Mesh);
      this.entities.gates.push({
        mesh: g2Mesh,
        op: 'mul',
        value: secondMult,
        stat: null,
        label: null,
        x: laneX,
        width: g2Mesh.userData.width,
        shotAccum: 0,
        hitsPerStep: 999,
        sliding: false,
        triggered: false,
      });

      // Row of 6 floating Blue Recruit Orbs right behind the second gate!
      for (let k = 0; k < 6; k++) {
        const orb = createRecruitOrbMesh();
        orb.position.set(laneX - 1.75 + k * 0.7, 0.75, BRIDGE.SPAWN_Z - 11.5);
        this.worldGroup.add(orb);
        this.entities.orbs.push({ mesh: orb, value: 1 });
      }

      // Sleek Concrete Funnel Barrier on the opposite lane creating an S-curve choke point
      const barrier = createFunnelBarrierMesh(4.4, 2.4);
      barrier.position.set(oppX, 0, BRIDGE.SPAWN_Z - 16);
      this.worldGroup.add(barrier);
      this.entities.barriers.push({ mesh: barrier, x: oppX, width: 4.4, depth: 2.4 });
      return;
    }

    const negVal = -(2 + Math.floor(Math.random() * 4));
    const rollRight = Math.random();

    let rightSpec;
    if (rollRight < 0.28) {
      const statDef = STAT_GATE_DEFS[Math.floor(Math.random() * STAT_GATE_DEFS.length)];
      rightSpec = { op: 'stat', value: statDef.amount, stat: statDef.stat, label: statDef.label };
    } else if (rollRight < 0.55 && this.squadCount < 60) {
      rightSpec = { op: 'mul', value: Math.random() < 0.75 ? 2 : 3 };
    } else {
      rightSpec = { op: 'add', value: 2 + Math.floor(Math.random() * 5) };
    }

    const leftSpec = { op: 'add', value: negVal };
    const flipSides = Math.random() < 0.5;
    const specs = flipSides
      ? [{ x: leftX, ...leftSpec }, { x: rightX, ...rightSpec }]
      : [{ x: leftX, ...rightSpec }, { x: rightX, ...leftSpec }];

    // Moving / sliding gate chance (#31) after 16s or Stage 2+
    const allowSliding = this.elapsed > 16 || this.stageNum > 1;
    const makeSingleSliding = allowSliding && Math.random() < 0.25;

    if (makeSingleSliding) {
      const sp = specs[0];
      const mesh = createGateMesh(sp.op, sp.value, sp.label);
      mesh.position.set(0, 0, BRIDGE.SPAWN_Z);
      this.worldGroup.add(mesh);
      this.entities.gates.push({
        mesh,
        op: sp.op,
        value: sp.value,
        stat: sp.stat || null,
        label: sp.label || null,
        x: 0,
        width: mesh.userData.width,
        shotAccum: 0,
        hitsPerStep: sp.op === 'add' ? (this.modifiers.gateHitsPerTick || 3) : 999,
        sliding: true,
        slidePhase: Math.random() * Math.PI * 2,
        slideSpeed: 1.65,
        triggered: false,
      });
      return;
    }

    for (const sp of specs) {
      const mesh = createGateMesh(sp.op, sp.value, sp.label);
      mesh.position.set(sp.x, 0, BRIDGE.SPAWN_Z);
      this.worldGroup.add(mesh);
      this.entities.gates.push({
        mesh,
        op: sp.op,
        value: sp.value,
        stat: sp.stat || null,
        label: sp.label || null,
        x: sp.x,
        width: mesh.userData.width,
        shotAccum: 0,
        hitsPerStep: sp.op === 'add' ? (this.modifiers.gateHitsPerTick || 3) : 999,
        sliding: false,
        triggered: false,
      });
    }
  }

  spawnFeatureLane() {
    const diff = this.getDifficultyScale();
    const side = Math.random() < 0.5 ? -1 : 1;
    const x = side * (BRIDGE.HALF_WIDTH * 0.5);

    const featRoll = Math.random();
    if (featRoll < 0.28) {
      // Golden Cargo Shipping Container with spinning Auto-Turret on top!
      const cHp = Math.round((180 + this.stageNum * 95) * Math.min(diff, 4.2));
      const cMesh = createGoldContainerMesh(cHp);
      cMesh.position.set(x, 0, BRIDGE.SPAWN_Z);
      this.worldGroup.add(cMesh);
      this.entities.crates.push({
        mesh: cMesh,
        hp: cHp,
        maxHp: cHp,
        x,
        width: cMesh.userData.width,
        depth: cMesh.userData.depth,
        reward: 'turret',
        isGoldContainer: true,
      });
    } else if (featRoll < 0.54) {
      // Giant Bullseye Target Blocker (sitting colossus with 2x center bullseye & MK-3 super weapon!)
      const rewardWeaponId = Math.random() < 0.5 ? 'flamethrower' : 'tesla';
      const wName = WEAPONS[rewardWeaponId].name;
      const giantHp = Math.round((420 + this.stageNum * 220) * Math.min(diff, 4.8));
      const giantMesh = createTargetGiantMesh(giantHp, wName);
      giantMesh.position.set(x, 0, BRIDGE.SPAWN_Z);
      this.worldGroup.add(giantMesh);
      this.entities.crates.push({
        mesh: giantMesh,
        hp: giantHp,
        maxHp: giantHp,
        x,
        width: giantMesh.userData.width,
        depth: giantMesh.userData.depth,
        reward: 'superWeapon',
        rewardWeaponId,
        isBullseyeGiant: true,
      });
    } else if (featRoll < 0.72) {
      const crateHp = Math.round((260 + this.stageNum * 120) * Math.min(diff, 4.5));
      const crateMesh = createMechCrateMesh(crateHp);
      crateMesh.position.set(x, 0, BRIDGE.SPAWN_Z);
      this.worldGroup.add(crateMesh);
      this.entities.crates.push({
        mesh: crateMesh,
        hp: crateHp,
        maxHp: crateHp,
        x,
        width: crateMesh.userData.width,
        depth: crateMesh.userData.depth,
        reward: 'mech',
      });

      const wId = WEAPON_DROP_POOL[Math.floor(Math.random() * WEAPON_DROP_POOL.length)];
      this.spawnWeaponBubble(x, BRIDGE.SPAWN_Z - 6.5, wId, Math.round(70 * diff));
    } else {
      const wId = WEAPON_DROP_POOL[Math.floor(Math.random() * WEAPON_DROP_POOL.length)];
      this.spawnWeaponBubble(x, BRIDGE.SPAWN_Z, wId, Math.round(65 * diff));
    }
  }

  spawnBarrel(x, z, hp) {
    const mesh = createBarrelMesh(hp);
    mesh.position.set(x, 0, z);
    this.worldGroup.add(mesh);
    this.entities.barrels.push({
      mesh,
      hp,
      maxHp: hp,
      radius: mesh.userData.radius,
    });
  }

  spawnWeaponBubble(x, z, weaponId, hp) {
    const mesh = createWeaponBubbleMesh(weaponId, hp);
    mesh.position.set(x, 0, z);
    this.worldGroup.add(mesh);
    this.entities.bubbles.push({
      mesh,
      weaponId,
      hp,
      maxHp: hp,
      radius: mesh.userData.radius,
    });
  }

  // Gun-Run inspired Side Rail Conveyor Cards (Left blue +1 stack, Right gold Jackpot gear!)
  spawnSideRailCards() {
    const diff = this.getDifficultyScale();

    // Left rail: chain of 4-5 shoot-to-claim blue +1 cards
    const leftX = -BRIDGE.HALF_WIDTH + 1.0;
    const chainCount = 4 + Math.floor(Math.random() * 2);
    const cardHp = Math.round(28 * Math.min(diff, 4));
    for (let i = 0; i < chainCount; i++) {
      const mesh = createRailCardMesh(false, '+1', cardHp);
      mesh.position.set(leftX, 0, BRIDGE.SPAWN_Z - i * 3.1);
      this.worldGroup.add(mesh);
      this.entities.railCards.push({
        mesh,
        isJackpot: false,
        rewardSquad: 1,
        hp: cardHp,
        maxHp: cardHp,
        radius: mesh.userData.radius,
      });
    }

    // Right rail: 55% chance to spawn a high-HP Gold Jackpot Gear Pedestal (+15 / +25 / +50 / +99!)
    if (Math.random() < 0.55) {
      const rightX = BRIDGE.HALF_WIDTH - 1.2;
      const tierRoll = Math.random();
      const bonus = tierRoll < 0.45 ? 12 : tierRoll < 0.8 ? 25 : tierRoll < 0.95 ? 50 : 99;
      const jackHp = Math.round((160 + bonus * 8) * Math.min(diff, 4.5));
      const mesh = createRailCardMesh(true, `+${bonus}`, jackHp);
      mesh.position.set(rightX, 0, BRIDGE.SPAWN_Z - 3.5);
      this.worldGroup.add(mesh);
      this.entities.railCards.push({
        mesh,
        isJackpot: true,
        rewardSquad: bonus,
        hp: jackHp,
        maxHp: jackHp,
        radius: mesh.userData.radius,
      });
    }
  }

  // --- Combat & Firing ---

  fireSquadWeapons() {
    const def = WEAPONS[this.weaponId] || WEAPONS.rifle;
    const evoBonus = this.modifiers.evoBonus || 0;
    const evoDmgMult =
      this.weaponTier === 3 ? 1.75 + evoBonus * 2 : this.weaponTier === 2 ? 1.35 + evoBonus : 1;
    const evoPierce = this.weaponTier === 3 ? 1 : 0;

    const masteryMult =
      this.weaponId === 'rifle'
        ? this.modifiers.masteryRifle || 1
        : this.weaponId === 'smg' || this.weaponId === 'minigun'
        ? this.modifiers.masteryRapid || 1
        : this.weaponId === 'sniper' || this.weaponId === 'plasma'
        ? this.modifiers.masteryHeavy || 1
        : 1;

    const damagePerBullet = def.damage * this.modifiers.damageMult * this.runBuffs.dmgMult * evoDmgMult * masteryMult;
    const visualShooters = Math.max(1, this.entities.soldiers.length);
    const maxStreams = Math.min(visualShooters, 10);
    const dmgScale = this.squadCount / maxStreams;
    const pellets = def.pellets + (this.weaponId === 'shotgun' ? this.modifiers.extraShotgunPellets || 0 : 0);
    const spread = def.spread * (this.modifiers.spreadMult || 1);
    const speed = def.bulletSpeed * (this.modifiers.bulletSpeedMult || 1);
    const splash = def.splash * (this.modifiers.splashRadiusMult || 1);

    for (let i = 0; i < maxStreams; i++) {
      const soldier = this.entities.soldiers[Math.floor((i * visualShooters) / maxStreams)];
      if (!soldier) continue;
      const originX = soldier.mesh.position.x + 0.22;
      const originZ = soldier.mesh.position.z - 0.95;

      soldier.mesh.userData.muzzle.visible = true;
      soldier.mesh.userData.flashTimer = 0.045;

      for (let p = 0; p < pellets; p++) {
        const angle = (Math.random() - 0.5) * spread;
        const bMesh = createBulletMesh(def.color, def.bulletSize);
        bMesh.position.set(originX, 1.05, originZ);
        this.worldGroup.add(bMesh);
        this.entities.bullets.push({
          mesh: bMesh,
          vx: Math.sin(angle) * speed,
          vz: -Math.cos(angle) * speed,
          damage: damagePerBullet * dmgScale,
          pierce: def.pierce + evoPierce + this.runBuffs.extraPierce,
          splash,
          burnDps: def.burnDps ? def.burnDps * this.modifiers.damageMult * this.runBuffs.dmgMult * evoDmgMult : 0,
          chainCount: def.chainCount || 0,
          chainRadius: def.chainRadius || 0,
          originZ,
          maxRange: def.maxRange || 130,
          hitSet: new Set(),
        });
      }
    }
    sfx.playShot(this.weaponId);
  }

  fireMechCannons() {
    if (!this.mechMesh) return;
    const dmg = 55 * this.modifiers.damageMult * this.runBuffs.dmgMult * (this.modifiers.mechDamageMult || 1);
    const basePos = this.mechMesh.position;
    const splash = 2.2 * (this.modifiers.splashRadiusMult || 1) * (this.modifiers.mechSplashMult || 1);

    for (const side of [-1.18, 1.18]) {
      const bMesh = createBulletMesh(0xff9f1c, 0.28);
      bMesh.position.set(basePos.x + side, 2.15, basePos.z - 1.8);
      this.worldGroup.add(bMesh);
      this.entities.bullets.push({
        mesh: bMesh,
        vx: 0,
        vz: -88,
        damage: dmg,
        pierce: 2,
        splash,
        hitSet: new Set(),
      });
    }
    this.mechMesh.userData.muzzleL.visible = true;
    this.mechMesh.userData.muzzleR.visible = true;
    this.mechMesh.userData.flashTimer = 0.06;
    sfx.playShot('plasma');
  }

  applySplashDamage(x, z, radius, damage, bypassShield = true) {
    const rSq = radius * radius;
    for (let i = this.entities.zombies.length - 1; i >= 0; i--) {
      if (i >= this.entities.zombies.length) i = this.entities.zombies.length - 1;
      const zmb = this.entities.zombies[i];
      if (!zmb) continue;
      const dx = zmb.mesh.position.x - x;
      const dz = zmb.mesh.position.z - z;
      if (dx * dx + dz * dz <= rSq) {
        this.damageZombie(i, damage, bypassShield, false);
      }
    }
  }

  // Tesla Coil Chain Lightning: arcs to up to chainCount nearby zombies!
  applyChainLightning(startX, startZ, primaryZmb, damage, chainCount, chainRadius) {
    const hit = new Set([primaryZmb]);
    let curX = startX;
    let curZ = startZ;
    const rSq = chainRadius * chainRadius;

    for (let hop = 0; hop < chainCount; hop++) {
      let bestIdx = -1;
      let bestDist = rSq;
      for (let i = 0; i < this.entities.zombies.length; i++) {
        const zmb = this.entities.zombies[i];
        if (!zmb || hit.has(zmb)) continue;
        const dx = zmb.mesh.position.x - curX;
        const dz = zmb.mesh.position.z - curZ;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDist) {
          bestDist = d2;
          bestIdx = i;
        }
      }
      if (bestIdx === -1) break;
      const target = this.entities.zombies[bestIdx];
      hit.add(target);
      const tx = target.mesh.position.x;
      const tz = target.mesh.position.z;
      this.spawnParticles((curX + tx) * 0.5, 1.2, (curZ + tz) * 0.5, 0x3ef0ff, 2, 4);
      this.spawnParticles(tx, 1.2, tz, 0xb8fbff, 3, 5);
      this.damageZombie(bestIdx, damage * 0.78, true, false);
      curX = tx;
      curZ = tz;
      if (this.state !== 'playing') break;
    }
  }

  fireAutoTurret() {
    if (!this.turretMesh || this.entities.zombies.length === 0) return;
    const pos = this.turretMesh.position;
    let nearest = null;
    let bestD = Infinity;
    for (const zmb of this.entities.zombies) {
      if (zmb.mesh.position.z > pos.z + 1) continue;
      const dx = zmb.mesh.position.x - pos.x;
      const dz = zmb.mesh.position.z - pos.z;
      const d = dx * dx + dz * dz;
      if (d < bestD) {
        bestD = d;
        nearest = zmb;
      }
    }
    let vx = 0;
    let vz = -86;
    if (nearest) {
      const dx = nearest.mesh.position.x - pos.x;
      const dz = nearest.mesh.position.z - pos.z;
      const len = Math.hypot(dx, dz) || 1;
      vx = (dx / len) * 86;
      vz = (dz / len) * 86;
      this.turretMesh.userData.head.rotation.y = Math.atan2(-dx, -dz);
    }
    const bMesh = createBulletMesh(0x45f2ff, 0.16);
    bMesh.position.set(pos.x, 1.0, pos.z - 0.8);
    this.worldGroup.add(bMesh);
    this.entities.bullets.push({
      mesh: bMesh,
      vx,
      vz,
      damage: 24 * this.modifiers.damageMult * this.runBuffs.dmgMult,
      pierce: 1 + this.runBuffs.extraPierce,
      splash: 0,
      hitSet: new Set(),
    });
    this.turretMesh.userData.muzzle.visible = true;
    this.turretMesh.userData.flashTimer = 0.045;
    sfx.playShot('smg');
  }

  damageZombie(index, rawAmount, isSplash = false, showNumber = true) {
    const zmb = this.entities.zombies[index];
    if (!zmb) return;

    // Riot-Shield Zombie (#42) + Shield Breaker penetration
    let amount = rawAmount;
    let blocked = false;
    if (zmb.kind === 'shield' && !isSplash) {
      amount *= this.modifiers.shieldPenetration ?? 0.25;
      blocked = true;
    }
    if (zmb.kind === 'boss') {
      amount *= this.modifiers.bossDamageMult || 1;
    }

    // Critical hits (#2 + Devastating Crits)
    const isCrit = !blocked && Math.random() < this.runBuffs.critChance;
    if (isCrit) amount *= this.modifiers.critMult || 2;

    zmb.hp -= amount;
    zmb.hitFlash = 0.07;

    if (showNumber && (isCrit || zmb.kind === 'boss' || Math.random() < 0.35)) {
      const pos = zmb.mesh.position;
      this.emitPopup(
        pos.x + (Math.random() - 0.5) * 0.5,
        zmb.kind === 'boss' ? 3.6 : 1.7,
        pos.z,
        blocked ? `${Math.round(amount)}🛡` : isCrit ? `${Math.round(amount)}!` : `${Math.round(amount)}`,
        isCrit ? 'crit' : blocked ? 'shield' : 'dmg'
      );
    }

    if (zmb.hp <= 0) {
      const pos = zmb.mesh.position.clone();
      const kind = zmb.kind;
      this.spawnParticles(
        pos.x,
        1.1,
        pos.z,
        kind === 'boss' ? 0xff2e4c : kind === 'exploder' ? 0x8ef238 : 0x76b852,
        kind === 'boss' ? 28 : 6,
        kind === 'boss' ? 11 : 6
      );
      this.worldGroup.remove(zmb.mesh);
      this.entities.zombies.splice(index, 1);

      // Combo meter (#6 + Combo Keeper + Combo Payout Surge)
      this.comboCount += 1;
      this.comboTimer = this.modifiers.comboHoldSec || 3.2;
      const comboMult = this.getComboMultiplier();
      const bossCoinScale = kind === 'boss' ? this.modifiers.bossCoinMult || 1 : 1;

      this.kills += 1;
      this.score += zmb.scoreValue * comboMult;
      const comboCoinScale = 1 + (comboMult - 1) * 0.25 * (this.modifiers.comboCoinBoost || 1);
      this.coinsEarned += Math.max(1, Math.round(zmb.coinValue * this.modifiers.coinMult * comboCoinScale * bossCoinScale));

      // Vampiric Recruitment
      if (this.modifiers.vampEveryKills > 0) {
        this.vampKillCounter += 1;
        if (this.vampKillCounter >= this.modifiers.vampEveryKills) {
          this.vampKillCounter = 0;
          this.squadCount = Math.min(250, this.squadCount + 1);
          this.syncSoldierMeshes();
          this.emitPopup(this.playerX, 2.3, BRIDGE.PLAYER_Z, '+1 VAMP!', 'pos');
        }
      }

      // Charge Orbital Laser on kills
      const killCharge = 0.018 * (this.modifiers.orbitalKillMult || 1) * (this.modifiers.orbitalSpeedMult || 1);
      this.orbitalCharge = Math.min(1, this.orbitalCharge + killCharge / this.runBuffs.orbitalCdMult);

      // Exploder Zombie (#44) or Volatile Kills perk (#72) chain detonation!
      if (kind === 'exploder' || this.runBuffs.explosiveKills) {
        const blastR = kind === 'exploder' ? 4.4 : 2.8;
        const blastD = kind === 'exploder' ? 95 * this.getDifficultyScale() : 32 * this.getDifficultyScale();
        this.spawnParticles(pos.x, 1.2, pos.z, kind === 'exploder' ? 0x9bff4d : 0xff7b29, 14, 9);
        if (kind === 'exploder') {
          sfx.playExplosion();
          this.addShake(0.22, 0.24);
          this.emitPopup(pos.x, 2.2, pos.z, 'BOOM!', 'crit');
        }
        this.applySplashDamage(pos.x, pos.z, blastR, blastD, true);
      }

      if (zmb === this.bossEntity) {
        this.bossEntity = null;
        // Clear any boss telegraphs
        for (const t of this.entities.telegraphs) {
          t.mesh.material?.dispose();
          this.worldGroup.remove(t.mesh);
        }
        this.entities.telegraphs = [];

        sfx.playExplosion();
        this.addShake(0.55, 0.55);
        if (this.mode === 'stage') {
          this.handleVictory();
        } else {
          this.callbacks.onToast?.('BOSS DEFEATED! CHOOSE A PERK!');
          this.openPerkDraft();
        }
      }
    }
  }

  detonateBarrel(index) {
    const b = this.entities.barrels[index];
    if (!b) return;
    const pos = b.mesh.position.clone();
    disposeDynamicTextures(b.mesh);
    this.worldGroup.remove(b.mesh);
    this.entities.barrels.splice(index, 1);

    sfx.playExplosion();
    this.addShake(0.35, 0.42);
    this.spawnParticles(pos.x, 1.2, pos.z, 0xff5a1f, 22, 12);
    this.spawnParticles(pos.x, 1.4, pos.z, 0xffd166, 14, 9);
    this.emitPopup(pos.x, 2.3, pos.z, 'KABOOM!', 'crit');

    const blastDmg = 240 * this.getDifficultyScale();
    this.applySplashDamage(pos.x, pos.z, 6.2 * (this.modifiers.splashRadiusMult || 1), blastDmg, true);
    this.score += 60 * this.getComboMultiplier();
    this.coinsEarned += Math.round(10 * this.modifiers.coinMult * (this.modifiers.crateCoinMult || 1));
  }

  // --- Main Update Loop ---

  update(dt) {
    if (this.state !== 'playing') return;

    this.elapsed += dt;
    const scrollSpeed = this.getScrollSpeed();
    this.env.update(dt, scrollSpeed);

    // Passive Orbital Laser charge
    const orbSpeed = this.modifiers.orbitalSpeedMult || 1;
    this.orbitalCharge = Math.min(1, this.orbitalCharge + (dt * orbSpeed) / (18 * this.runBuffs.orbitalCdMult));

    // Field Medic Corps periodic recruitment
    if (this.modifiers.medicInterval > 0) {
      this.medicTimer -= dt;
      if (this.medicTimer <= 0) {
        this.medicTimer = this.modifiers.medicInterval;
        this.squadCount = Math.min(250, this.squadCount + 1);
        this.syncSoldierMeshes();
        this.emitPopup(this.playerX, 2.3, BRIDGE.PLAYER_Z, '+1 MEDIC', 'pos');
      }
    }

    // Combo decay
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }

    // Endless Mode dynamic biome shifting every 45s (#61)
    if (this.mode === 'endless') {
      const targetBiomeIdx = Math.floor(this.elapsed / 45) % BIOMES.length;
      if (targetBiomeIdx !== this.endlessBiomeIdx) {
        this.endlessBiomeIdx = targetBiomeIdx;
        this.currentBiome = BIOMES[targetBiomeIdx];
        this.env.setBiome(this.currentBiome);
        this.callbacks.onToast?.(`BIOME SHIFT · ${this.currentBiome.name}`);
      }
    }

    // Mid-run Roguelike Perk Draft timer (#72)
    this.perkTimer -= dt;
    if (this.perkTimer <= 0 && !this.bossEntity) {
      this.perkTimer = this.modifiers.perkIntervalSec || 28;
      this.openPerkDraft();
      return;
    }

    // Keyboard movement
    const keySpeed = 12.5 * (this.modifiers.moveSpeedMult || 1);
    if (this.keys.left) this.targetX -= keySpeed * dt;
    if (this.keys.right) this.targetX += keySpeed * dt;
    this.targetX = THREE.MathUtils.clamp(this.targetX, -BRIDGE.PLAYABLE_HALF_X, BRIDGE.PLAYABLE_HALF_X);
    this.playerX = THREE.MathUtils.lerp(this.playerX, this.targetX, Math.min(1, dt * 16 * (this.modifiers.moveSpeedMult || 1)));

    // Animate soldiers
    for (const s of this.entities.soldiers) {
      const tx = THREE.MathUtils.clamp(this.playerX + s.offsetX, -BRIDGE.PLAYABLE_HALF_X - 0.3, BRIDGE.PLAYABLE_HALF_X + 0.3);
      const tz = BRIDGE.PLAYER_Z + s.offsetZ;
      s.mesh.position.x = THREE.MathUtils.lerp(s.mesh.position.x, tx, Math.min(1, dt * 14));
      s.mesh.position.z = THREE.MathUtils.lerp(s.mesh.position.z, tz, Math.min(1, dt * 14));

      const ud = s.mesh.userData;
      const swing = Math.sin(this.elapsed * 15 + ud.phase) * 0.55;
      ud.leftLeg.rotation.x = swing;
      ud.rightLeg.rotation.x = -swing;

      if (ud.flashTimer > 0) {
        ud.flashTimer -= dt;
        if (ud.flashTimer <= 0) ud.muzzle.visible = false;
      }
    }

    // Active Orbital Laser Sweep (#17)
    if (this.orbitalActiveTimer > 0 && this.orbitalBeam) {
      this.orbitalActiveTimer -= dt;
      const t = 1 - Math.max(0, this.orbitalActiveTimer) / 1.45;
      this.orbitalSweepX = THREE.MathUtils.lerp(-BRIDGE.HALF_WIDTH + 0.8, BRIDGE.HALF_WIDTH - 0.8, t);
      this.orbitalBeam.position.set(this.orbitalSweepX, 0, -4 - Math.sin(t * Math.PI) * 14);
      this.orbitalBeam.rotation.y += dt * 12;

      const beamDmg = 620 * this.modifiers.damageMult * this.runBuffs.dmgMult * (this.modifiers.orbitalDamageMult || 1) * dt;
      const beamRadius = 5.5 * (this.modifiers.orbitalWidthMult || 1);
      this.applySplashDamage(this.orbitalSweepX, this.orbitalBeam.position.z, beamRadius, beamDmg, true);
      if (Math.random() < 0.45) {
        this.spawnParticles(this.orbitalSweepX, 0.8, this.orbitalBeam.position.z, 0x38e8ff, 3, 8);
      }

      if (this.orbitalActiveTimer <= 0) {
        this.orbitalBeam.visible = false;
      }
      if (this.state !== 'playing') return;
    }

    // Update Mech companion
    if (this.mechTimer > 0 && this.mechMesh) {
      this.mechTimer -= dt;
      const mechTargetX = THREE.MathUtils.clamp(
        this.playerX + (this.playerX > 0 ? -1.8 : 1.8),
        -BRIDGE.PLAYABLE_HALF_X + 0.4,
        BRIDGE.PLAYABLE_HALF_X - 0.4
      );
      this.mechMesh.position.x = THREE.MathUtils.lerp(this.mechMesh.position.x, mechTargetX, Math.min(1, dt * 6));
      this.mechMesh.position.z = BRIDGE.PLAYER_Z + 1.25;

      const mud = this.mechMesh.userData;
      const stomp = Math.sin(this.elapsed * 7) * 0.35;
      mud.leftLeg.rotation.x = stomp;
      mud.rightLeg.rotation.x = -stomp;

      if (mud.flashTimer > 0) {
        mud.flashTimer -= dt;
        if (mud.flashTimer <= 0) {
          mud.muzzleL.visible = false;
          mud.muzzleR.visible = false;
        }
      }

      this.mechFireCooldown -= dt;
      if (this.mechFireCooldown <= 0) {
        this.mechFireCooldown = 0.28 / (this.modifiers.mechRofMult || 1);
        this.fireMechCannons();
      }

      if (this.mechTimer <= 0) {
        this.worldGroup.remove(this.mechMesh);
        this.mechMesh = null;
        this.callbacks.onToast?.('MECH POWER DEPLETED');
      }
    }

    // Update Escort Auto-Turret
    if (this.turretTimer > 0 && this.turretMesh) {
      this.turretTimer -= dt;
      const turretTargetX = THREE.MathUtils.clamp(
        this.playerX + (this.playerX >= 0 ? -2.2 : 2.2),
        -BRIDGE.PLAYABLE_HALF_X + 0.3,
        BRIDGE.PLAYABLE_HALF_X - 0.3
      );
      this.turretMesh.position.x = THREE.MathUtils.lerp(this.turretMesh.position.x, turretTargetX, Math.min(1, dt * 8));
      this.turretMesh.position.z = BRIDGE.PLAYER_Z - 0.85;

      const tud = this.turretMesh.userData;
      if (tud.flashTimer > 0) {
        tud.flashTimer -= dt;
        if (tud.flashTimer <= 0) tud.muzzle.visible = false;
      }

      this.turretFireCooldown -= dt;
      if (this.turretFireCooldown <= 0) {
        this.turretFireCooldown = 0.14;
        this.fireAutoTurret();
      }

      if (this.turretTimer <= 0) {
        this.worldGroup.remove(this.turretMesh);
        this.turretMesh = null;
        this.callbacks.onToast?.('AUTO-TURRET EXPIRED');
      }
    }

    // Auto-fire squad weapons
    const def = WEAPONS[this.weaponId] || WEAPONS.rifle;
    const evoRofMult = this.weaponTier === 3 ? 1.3 : this.weaponTier === 2 ? 1.15 : 1;
    this.fireCooldown -= dt;
    if (this.fireCooldown <= 0 && this.squadCount > 0) {
      this.fireCooldown = 1 / (def.fireRate * this.modifiers.fireRateMult * this.runBuffs.rofMult * evoRofMult);
      this.fireSquadWeapons();
    }

    // Boss Telegraphed Slam Attack (#51)
    if (this.bossEntity) {
      this.bossSlamTimer -= dt;
      if (this.bossSlamTimer <= 0) {
        this.bossSlamTimer = 4.6;
        const laneX = THREE.MathUtils.clamp(this.playerX, -BRIDGE.PLAYABLE_HALF_X + 1.2, BRIDGE.PLAYABLE_HALF_X - 1.2);
        const mesh = createTelegraphMesh(laneX, 3.8);
        this.worldGroup.add(mesh);
        this.entities.telegraphs.push({ mesh, x: laneX, width: 3.8, timer: 1.35 });
      }
    }

    for (let i = this.entities.telegraphs.length - 1; i >= 0; i--) {
      const tel = this.entities.telegraphs[i];
      tel.timer -= dt;
      tel.mesh.material.opacity = 0.28 + Math.abs(Math.sin(this.elapsed * 18)) * 0.45;
      if (tel.timer <= 0) {
        // Detonate boss slam on this lane!
        sfx.playExplosion();
        this.addShake(0.35, 0.4);
        this.spawnParticles(tel.x, 1.0, BRIDGE.PLAYER_Z - 1, 0xff2640, 18, 10);
        if (Math.abs(this.playerX - tel.x) <= tel.width * 0.55) {
          const loss = Math.max(2, Math.ceil(this.squadCount * 0.28));
          if (this.applySquadLoss(loss, `-${loss} SLAM!`)) return;
        }
        tel.mesh.material?.dispose();
        this.worldGroup.remove(tel.mesh);
        this.entities.telegraphs.splice(i, 1);
      }
    }

    // Spawning directors
    const stageProgress = this.mode === 'stage' ? this.elapsed / this.stageConfig.durationSec : 0;

    if (this.mode === 'stage' && stageProgress >= 1 && !this.bossSpawned) {
      this.bossSpawned = true;
      this.spawnBoss();
    }

    if (this.mode === 'endless') {
      this.endlessBossTimer -= dt;
      if (this.endlessBossTimer <= 0 && !this.bossEntity) {
        this.endlessBossTimer = 42;
        const eHp = Math.round(900 * this.getDifficultyScale());
        this.spawnBoss('ENDLESS TITAN', eHp);
      }
    }

    if (!this.bossEntity || this.mode === 'endless') {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) {
        this.waveTimer = Math.max(1.75, 3.2 - this.getDifficultyScale() * 0.25);
        this.spawnZombieWave();
      }

      this.gateTimer -= dt;
      if (this.gateTimer <= 0) {
        this.gateTimer = 5.4;
        this.spawnGatePair();
      }

      this.featureTimer -= dt;
      if (this.featureTimer <= 0) {
        this.featureTimer = 8.2;
        this.spawnFeatureLane();
      }

      this.railTimer -= dt;
      if (this.railTimer <= 0) {
        this.railTimer = 6.8;
        this.spawnSideRailCards();
      }
    }

    // Update Bullets & Collisions
    for (let i = this.entities.bullets.length - 1; i >= 0; i--) {
      const b = this.entities.bullets[i];
      b.mesh.position.x += b.vx * dt;
      b.mesh.position.z += b.vz * dt;

      const bx = b.mesh.position.x;
      const bz = b.mesh.position.z;
      let consumed =
        bz < BRIDGE.SPAWN_Z - 14 ||
        Math.abs(bx) > BRIDGE.HALF_WIDTH + 2 ||
        (b.maxRange && b.originZ - bz > b.maxRange);

      if (b.burnDps > 0 && Math.random() < 0.3) {
        this.spawnParticles(bx, 1.0, bz, Math.random() < 0.5 ? 0xff7b1a : 0xfff0b3, 1, 4);
      }

      // 1. Check Zombies
      if (!consumed) {
        for (let zi = this.entities.zombies.length - 1; zi >= 0; zi--) {
          if (zi >= this.entities.zombies.length) zi = this.entities.zombies.length - 1;
          const zmb = this.entities.zombies[zi];
          if (!zmb || b.hitSet.has(zmb)) continue;
          const dx = bx - zmb.mesh.position.x;
          const dz = bz - zmb.mesh.position.z;
          const r = zmb.radius + 0.35;
          if (dx * dx + dz * dz <= r * r) {
            b.hitSet.add(zmb);
            if (b.burnDps > 0) {
              zmb.burnTimer = 3.0;
              zmb.burnDps = Math.max(zmb.burnDps || 0, b.burnDps);
            }
            if (b.splash > 0) {
              this.applySplashDamage(bx, bz, b.splash, b.damage, true);
              this.spawnParticles(bx, 1.0, bz, b.burnDps > 0 ? 0xff922b : 0xff88ff, 8, 7);
              zi = Math.min(zi, this.entities.zombies.length);
            } else {
              this.damageZombie(zi, b.damage, false, true);
              if (b.chainCount > 0 && this.state === 'playing') {
                this.applyChainLightning(bx, bz, zmb, b.damage, b.chainCount, b.chainRadius);
                zi = Math.min(zi, this.entities.zombies.length);
              }
            }
            sfx.playHit();
            b.pierce -= 1;
            if (b.pierce <= 0 || this.state !== 'playing') {
              consumed = true;
              break;
            }
          }
        }
      }

      // 2. Check Barrels
      if (!consumed && this.state === 'playing') {
        for (let bi = this.entities.barrels.length - 1; bi >= 0; bi--) {
          const bar = this.entities.barrels[bi];
          const dx = bx - bar.mesh.position.x;
          const dz = bz - bar.mesh.position.z;
          if (dx * dx + dz * dz <= bar.radius * bar.radius) {
            bar.hp -= b.damage * (this.modifiers.objDamageMult || 1);
            bar.mesh.userData.updateHp(bar.hp);
            sfx.playHit();
            consumed = true;
            if (bar.hp <= 0) this.detonateBarrel(bi);
            break;
          }
        }
      }

      // 3. Check Mech Crates & Bullseye Target Giants
      if (!consumed && this.state === 'playing') {
        for (let ci = this.entities.crates.length - 1; ci >= 0; ci--) {
          const cr = this.entities.crates[ci];
          if (
            Math.abs(bx - cr.mesh.position.x) <= cr.width * 0.52 &&
            Math.abs(bz - cr.mesh.position.z) <= cr.depth * 0.55
          ) {
            const isBullseye = cr.isBullseyeGiant && Math.abs(bx - cr.mesh.position.x) <= 0.9;
            const hitDmg = b.damage * (this.modifiers.objDamageMult || 1) * (isBullseye ? 2.0 : 1.0);
            cr.hp -= hitDmg;
            cr.mesh.userData.updateHp(cr.hp);
            cr.mesh.scale.set(1.03, 0.98, 1.03);
            if (isBullseye && Math.random() < 0.25) {
              this.emitPopup(bx, 2.5, bz, `🎯 ${Math.round(hitDmg)}!`, 'crit');
              this.spawnParticles(bx, 2.2, bz + 1.2, 0xffd35c, 3, 7);
            }
            sfx.playHit(isBullseye);
            consumed = true;
            if (cr.hp <= 0) {
              const pos = cr.mesh.position;
              this.spawnParticles(pos.x, 2.4, pos.z, cr.isBullseyeGiant ? 0xff7b1a : 0xe0b464, 28, 12);
              this.spawnParticles(pos.x, 2.6, pos.z, 0xfff0b3, 14, 9);
              disposeDynamicTextures(cr.mesh);
              this.worldGroup.remove(cr.mesh);
              this.entities.crates.splice(ci, 1);
              this.coinsEarned += Math.round((cr.isBullseyeGiant ? 90 : 40) * this.modifiers.coinMult * (this.modifiers.crateCoinMult || 1));
              this.score += (cr.isBullseyeGiant ? 320 : 180) * this.getComboMultiplier();
              if (cr.reward === 'superWeapon' && cr.rewardWeaponId) {
                this.weaponId = cr.rewardWeaponId;
                this.weaponTier = 3;
                sfx.playExplosion();
                sfx.playPowerup();
                this.addShake(0.42, 0.42);
                this.callbacks.onToast?.(`🎯 TARGET DOWN! ${WEAPONS[cr.rewardWeaponId].name} MK-3!`);
              } else if (cr.reward === 'turret') {
                this.deployAutoTurret(18);
              } else {
                this.deployMech();
              }
            }
            break;
          }
        }
      }

      // 4. Check Weapon Bubbles (#16 Weapon Evolution MK-I -> MK-II -> MK-III!)
      if (!consumed && this.state === 'playing') {
        for (let wi = this.entities.bubbles.length - 1; wi >= 0; wi--) {
          const bub = this.entities.bubbles[wi];
          const dx = bx - bub.mesh.position.x;
          const dz = bz - bub.mesh.position.z;
          if (dx * dx + dz * dz <= bub.radius * bub.radius) {
            bub.hp -= b.damage * (this.modifiers.objDamageMult || 1);
            bub.mesh.userData.updateHp(bub.hp);
            sfx.playHit();
            consumed = true;
            if (bub.hp <= 0) {
              const wDef = WEAPONS[bub.weaponId];
              if (this.weaponId === bub.weaponId && this.weaponTier < 3) {
                this.weaponTier += 1;
                this.callbacks.onToast?.(`⬆ ${wDef.name} EVOLVED TO MK-${this.weaponTier}!`);
              } else {
                this.weaponId = bub.weaponId;
                this.weaponTier = 1;
                this.callbacks.onToast?.(`🔫 ${wDef.name} EQUIPPED!`);
              }
              this.spawnParticles(bub.mesh.position.x, 1.5, bub.mesh.position.z, wDef.color, 16, 8);
              disposeDynamicTextures(bub.mesh);
              this.worldGroup.remove(bub.mesh);
              this.entities.bubbles.splice(wi, 1);
              sfx.playPowerup();
            }
            break;
          }
        }
      }

      // 5. Check Side Rail Conveyor Cards (+1 blue stack & Gold Jackpot Gear Pedestals)
      if (!consumed && this.state === 'playing') {
        for (let ri = this.entities.railCards.length - 1; ri >= 0; ri--) {
          const rc = this.entities.railCards[ri];
          const dx = bx - rc.mesh.position.x;
          const dz = bz - rc.mesh.position.z;
          if (dx * dx + dz * dz <= rc.radius * rc.radius) {
            rc.hp -= b.damage * (this.modifiers.objDamageMult || 1);
            rc.mesh.userData.updateHp(rc.hp);
            rc.mesh.scale.set(1.06, 1.06, 1.06);
            sfx.playHit();
            consumed = true;
            if (rc.hp <= 0) {
              const pos = rc.mesh.position;
              this.squadCount = Math.min(250, this.squadCount + rc.rewardSquad);
              this.syncSoldierMeshes();
              this.spawnParticles(pos.x, 1.5, pos.z, rc.isJackpot ? 0xffe047 : 0x38c8ff, rc.isJackpot ? 24 : 10, rc.isJackpot ? 10 : 6);
              this.emitPopup(pos.x, 2.5, pos.z, `+${rc.rewardSquad} SQUAD!`, rc.isJackpot ? 'crit' : 'pos');
              if (rc.isJackpot) {
                sfx.playPowerup();
                this.addShake(0.35, 0.35);
                this.coinsEarned += Math.round(rc.rewardSquad * 2 * this.modifiers.coinMult * (this.modifiers.crateCoinMult || 1));
                this.callbacks.onToast?.(`⚙ GEAR JACKPOT! +${rc.rewardSquad} SOLDIERS!`);
              } else {
                sfx.playGateTick(3, true);
              }
              disposeDynamicTextures(rc.mesh);
              this.worldGroup.remove(rc.mesh);
              this.entities.railCards.splice(ri, 1);
            }
            break;
          }
        }
      }

      // 6. Check Shootable Math Gates (#84 ascending pitch!)
      if (!consumed && this.state === 'playing') {
        for (const g of this.entities.gates) {
          if (g.triggered || g.op !== 'add') continue;
          if (
            Math.abs(bx - g.mesh.position.x) <= g.width * 0.5 &&
            Math.abs(bz - g.mesh.position.z) <= 0.75
          ) {
            g.shotAccum += 1;
            if (g.shotAccum >= g.hitsPerStep) {
              g.shotAccum = 0;
              const wasNeg = g.value < 0;
              g.value = Math.min(25, g.value + 1);
              const flipped = wasNeg && g.value >= 0;
              g.mesh.userData.updateVisual(g.op, g.value);
              g.mesh.scale.set(1.07, 1.07, 1.07);
              sfx.playGateTick(g.value, flipped);
              if (flipped) {
                this.emitPopup(g.mesh.position.x, 2.8, g.mesh.position.z, 'FLIPPED!', 'pos');
              }
            }
            consumed = true;
            break;
          }
        }
      }

      if (consumed) {
        this.worldGroup.remove(b.mesh);
        this.entities.bullets.splice(i, 1);
      }
      if (this.state !== 'playing') return;
    }

    // Update Gates (#31 sliding + #34 stat gates)
    for (let i = this.entities.gates.length - 1; i >= 0; i--) {
      const g = this.entities.gates[i];
      g.mesh.position.z += scrollSpeed * dt;
      if (g.sliding) {
        g.slidePhase += dt * g.slideSpeed;
        g.x = Math.sin(g.slidePhase) * (BRIDGE.HALF_WIDTH * 0.52);
        g.mesh.position.x = g.x;
      }
      g.mesh.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 12));

      if (!g.triggered && Math.abs(g.mesh.position.z - BRIDGE.PLAYER_Z) < 1.1) {
        if (Math.abs(this.playerX - g.x) <= g.width * 0.52) {
          g.triggered = true;
          if (g.op === 'stat') {
            if (g.stat === 'dmg') this.runBuffs.dmgMult += g.value;
            else if (g.stat === 'rof') this.runBuffs.rofMult += g.value;
            else if (g.stat === 'crit') this.runBuffs.critChance += g.value;
            sfx.playPowerup();
            this.spawnParticles(this.playerX, 1.6, BRIDGE.PLAYER_Z, 0xc26bff, 16, 7);
            this.emitPopup(this.playerX, 2.4, BRIDGE.PLAYER_Z, g.label, 'pos');
            this.callbacks.onToast?.(`★ ${g.label} ACTIVE!`);
          } else {
            const prev = this.squadCount;
            if (g.op === 'mul') {
              this.squadCount = Math.min(250, Math.round(this.squadCount * g.value));
            } else {
              const extra = g.value > 0 ? this.modifiers.gateExtraSquad || 0 : 0;
              this.squadCount = Math.min(250, this.squadCount + g.value + extra);
            }
            const gained = this.squadCount - prev;
            sfx.playGate(gained >= 0);
            this.spawnParticles(this.playerX, 1.5, BRIDGE.PLAYER_Z, gained >= 0 ? 0x36c5ff : 0xff4444, 14, 7);
            this.emitPopup(
              this.playerX,
              2.4,
              BRIDGE.PLAYER_Z,
              gained >= 0 ? `+${gained} SQUAD` : `${gained} SQUAD`,
              gained >= 0 ? 'pos' : 'neg'
            );
            this.syncSoldierMeshes();
            if (this.squadCount <= 0) {
              this.handleGameOver();
              return;
            }
          }
          disposeDynamicTextures(g.mesh);
          this.worldGroup.remove(g.mesh);
          this.entities.gates.splice(i, 1);
          continue;
        }
      }

      if (g.mesh.position.z > BRIDGE.DESPAWN_Z) {
        disposeDynamicTextures(g.mesh);
        this.worldGroup.remove(g.mesh);
        this.entities.gates.splice(i, 1);
      }
    }

    // Update Crates
    for (let i = this.entities.crates.length - 1; i >= 0; i--) {
      const cr = this.entities.crates[i];
      cr.mesh.position.z += scrollSpeed * dt;
      if (cr.mesh.userData.turretPreview) {
        cr.mesh.userData.turretPreview.rotation.y += dt * 2.2;
      }
      cr.mesh.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 14));

      if (
        Math.abs(cr.mesh.position.z - BRIDGE.PLAYER_Z) < cr.depth * 0.5 + 0.8 &&
        Math.abs(this.playerX - cr.x) < cr.width * 0.48
      ) {
        const loss = Math.max(2, Math.ceil(this.squadCount * 0.35));
        this.addShake(0.3, 0.35);
        sfx.playGate(false);
        disposeDynamicTextures(cr.mesh);
        this.worldGroup.remove(cr.mesh);
        this.entities.crates.splice(i, 1);
        if (this.applySquadLoss(loss)) return;
        continue;
      }

      if (cr.mesh.position.z > BRIDGE.DESPAWN_Z) {
        disposeDynamicTextures(cr.mesh);
        this.worldGroup.remove(cr.mesh);
        this.entities.crates.splice(i, 1);
      }
    }

    // Update Barrels
    for (let i = this.entities.barrels.length - 1; i >= 0; i--) {
      const bar = this.entities.barrels[i];
      bar.mesh.position.z += scrollSpeed * dt;
      if (bar.mesh.position.z > BRIDGE.DESPAWN_Z) {
        disposeDynamicTextures(bar.mesh);
        this.worldGroup.remove(bar.mesh);
        this.entities.barrels.splice(i, 1);
      }
    }

    // Update Weapon Bubbles
    for (let i = this.entities.bubbles.length - 1; i >= 0; i--) {
      const bub = this.entities.bubbles[i];
      bub.mesh.position.z += scrollSpeed * dt;
      bub.mesh.userData.gunGroup.rotation.y += dt * 2.4;

      if (bub.mesh.position.z > BRIDGE.DESPAWN_Z) {
        disposeDynamicTextures(bub.mesh);
        this.worldGroup.remove(bub.mesh);
        this.entities.bubbles.splice(i, 1);
      }
    }

    // Update Side Rail Conveyor Cards
    for (let i = this.entities.railCards.length - 1; i >= 0; i--) {
      const rc = this.entities.railCards[i];
      rc.mesh.position.z += scrollSpeed * dt;
      rc.mesh.userData.gear.rotation.y += dt * (rc.isJackpot ? 3.5 : 2.2);
      rc.mesh.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 14));

      if (rc.mesh.position.z > BRIDGE.DESPAWN_Z) {
        disposeDynamicTextures(rc.mesh);
        this.worldGroup.remove(rc.mesh);
        this.entities.railCards.splice(i, 1);
      }
    }

    // Update Floating Blue Recruit Orbs (scoop up by running through them!)
    for (let i = this.entities.orbs.length - 1; i >= 0; i--) {
      const orb = this.entities.orbs[i];
      orb.mesh.position.z += scrollSpeed * dt;
      orb.mesh.position.y = 0.72 + Math.sin(this.elapsed * 6 + i) * 0.16;

      const dx = orb.mesh.position.x - this.playerX;
      const dz = orb.mesh.position.z - BRIDGE.PLAYER_Z;
      if (dx * dx + dz * dz <= 3.6) {
        this.squadCount = Math.min(250, this.squadCount + orb.value);
        this.syncSoldierMeshes();
        sfx.playGateTick(4, false);
        this.spawnParticles(orb.mesh.position.x, 0.9, orb.mesh.position.z, 0x38c8ff, 5, 5);
        this.worldGroup.remove(orb.mesh);
        this.entities.orbs.splice(i, 1);
        continue;
      }

      if (orb.mesh.position.z > BRIDGE.DESPAWN_Z) {
        this.worldGroup.remove(orb.mesh);
        this.entities.orbs.splice(i, 1);
      }
    }

    // Update Concrete Funnel Barriers (smoothly deflect squad into the open lane!)
    for (let i = this.entities.barriers.length - 1; i >= 0; i--) {
      const bar = this.entities.barriers[i];
      bar.mesh.position.z += scrollSpeed * dt;

      if (
        Math.abs(bar.mesh.position.z - BRIDGE.PLAYER_Z) < bar.depth * 0.5 + 1.0 &&
        Math.abs(this.playerX - bar.x) < bar.width * 0.5 + 0.65
      ) {
        const pushDir = bar.x < 0 ? 1 : -1;
        const safeX = bar.x + pushDir * (bar.width * 0.5 + 0.75);
        this.playerX = THREE.MathUtils.clamp(safeX, -BRIDGE.PLAYABLE_HALF_X, BRIDGE.PLAYABLE_HALF_X);
        this.targetX = this.playerX;
      }

      if (bar.mesh.position.z > BRIDGE.DESPAWN_Z) {
        this.worldGroup.remove(bar.mesh);
        this.entities.barriers.splice(i, 1);
      }
    }

    // Update Zombies (+ Inferno Flamethrower Burn DoT!)
    for (let i = this.entities.zombies.length - 1; i >= 0; i--) {
      if (i >= this.entities.zombies.length) i = this.entities.zombies.length - 1;
      const zmb = this.entities.zombies[i];
      if (!zmb) continue;

      if (zmb.burnTimer > 0) {
        zmb.burnTimer -= dt;
        if (Math.random() < 0.25) {
          this.spawnParticles(
            zmb.mesh.position.x,
            1.2,
            zmb.mesh.position.z,
            Math.random() < 0.5 ? 0xff7b1a : 0xfff2b8,
            1,
            4
          );
        }
        this.damageZombie(i, (zmb.burnDps || 18) * dt, true, false);
        if (this.state !== 'playing') return;
        if (this.entities.zombies[i] !== zmb) continue;
      }

      zmb.mesh.position.z += zmb.speed * dt;

      if (zmb.mesh.position.z > -18) {
        const dx = this.playerX - zmb.mesh.position.x;
        zmb.mesh.position.x += Math.sign(dx) * Math.min(Math.abs(dx), 2.8 * dt);
      }

      const ud = zmb.mesh.userData;
      const swing = Math.sin(this.elapsed * 11 + ud.phase) * 0.6;
      ud.leftLeg.rotation.x = swing;
      ud.rightLeg.rotation.x = -swing;

      if (zmb.hitFlash > 0) {
        zmb.hitFlash -= dt;
        const s = ud.baseScale * (zmb.hitFlash > 0 ? 1.07 : 1);
        zmb.mesh.scale.setScalar(s);
      }

      const dx = zmb.mesh.position.x - this.playerX;
      const dz = zmb.mesh.position.z - BRIDGE.PLAYER_Z;
      const hitDist = zmb.radius + 0.85 + Math.min(this.squadCount * 0.035, 1.3);
      if (dx * dx + dz * dz <= hitDist * hitDist) {
        const isBoss = zmb.kind === 'boss';
        const loss = isBoss ? Math.max(5, this.squadCount) : zmb.kind === 'brute' ? 3 : zmb.kind === 'shield' ? 2 : 1;
        if (!isBoss) {
          this.worldGroup.remove(zmb.mesh);
          this.entities.zombies.splice(i, 1);
        }
        this.addShake(0.18, 0.22);
        this.spawnParticles(this.playerX, 1.0, BRIDGE.PLAYER_Z, 0xff3b3b, 10, 7);
        if (this.applySquadLoss(loss)) return;
        continue;
      }

      if (zmb.mesh.position.z > BRIDGE.DESPAWN_Z) {
        this.worldGroup.remove(zmb.mesh);
        this.entities.zombies.splice(i, 1);
      }
    }

    // Update Particles
    for (let i = this.entities.particles.length - 1; i >= 0; i--) {
      const p = this.entities.particles[i];
      p.life -= dt;
      p.vy -= 18 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) {
        p.mesh.material?.dispose();
        this.worldGroup.remove(p.mesh);
        this.entities.particles.splice(i, 1);
      }
    }

    // Camera shake
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      const amp = this.shakeIntensity * Math.max(0, this.shakeTime / 0.35);
      this.camera.position.set(
        this.baseCamPos.x + (Math.random() - 0.5) * amp,
        this.baseCamPos.y + (Math.random() - 0.5) * amp,
        this.baseCamPos.z
      );
    } else {
      this.camera.position.copy(this.baseCamPos);
    }

    this.pushHud();
  }

  handleVictory() {
    this.state = 'victory';
    const clearBonus = Math.round(this.stageConfig.stageClearCoins * this.modifiers.coinMult);
    this.coinsEarned += clearBonus;
    sfx.playVictory();
    this.callbacks.onRunEnd?.({
      victory: true,
      mode: this.mode,
      stageNum: this.stageNum,
      kills: this.kills,
      score: this.score,
      timeSec: this.elapsed,
      peakSquad: this.peakSquad,
      coinsEarned: this.coinsEarned,
    });
  }

  handleGameOver() {
    this.state = 'gameover';
    sfx.playDefeat();
    this.callbacks.onRunEnd?.({
      victory: false,
      mode: this.mode,
      stageNum: this.stageNum,
      kills: this.kills,
      score: this.score,
      timeSec: this.elapsed,
      peakSquad: this.peakSquad,
      coinsEarned: this.coinsEarned,
    });
  }

  pushHud() {
    const progress =
      this.mode === 'stage'
        ? Math.min(1, this.elapsed / this.stageConfig.durationSec)
        : (this.elapsed % 45) / 45;
    const wDef = WEAPONS[this.weaponId] || WEAPONS.rifle;
    const mkSuffix = this.weaponTier > 1 ? ` MK-${this.weaponTier}` : '';
    this.callbacks.onHudUpdate?.({
      squad: Math.max(0, Math.floor(this.squadCount)),
      shieldCharges: this.shieldCharges,
      coins: this.coinsEarned,
      score: this.score,
      combo: this.comboCount,
      comboMult: this.getComboMultiplier(),
      orbitalCharge: this.orbitalCharge,
      formation: this.formation,
      weaponName: `${wDef.name}${mkSuffix}`,
      mechActive: this.mechTimer > 0,
      mechTime: Math.ceil(this.mechTimer),
      stageLabel:
        this.mode === 'endless'
          ? `ENDLESS · ${this.currentBiome.name} · ${Math.floor(this.elapsed)}s`
          : `STAGE ${this.stageNum} · ${this.currentBiome.name}`,
      progress,
      boss: this.bossEntity
        ? {
            name: this.bossEntity.name,
            hp: Math.max(0, this.bossEntity.hp),
            maxHp: this.bossEntity.maxHp,
          }
        : null,
    });
  }

  loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.state === 'menu') {
      this.env.update(dt, 6.5);
    } else {
      this.update(dt);
    }

    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(this._loop);
  }
}
