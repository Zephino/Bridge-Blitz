import * as THREE from 'three';
import { BRIDGE, WEAPONS, WEAPON_DROP_POOL, getStageConfig } from './config.js';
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
  createBulletMesh,
  createParticleMesh,
  disposeDynamicTextures,
} from './models.js';

const MAX_VISUAL_SOLDIERS = 36;

export class BridgeBlitzGame {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.state = 'menu'; // menu | playing | paused | gameover | victory
    this.mode = 'stage'; // stage | endless
    this.stageNum = 1;
    this.stageConfig = getStageConfig(1);
    this.modifiers = { startSquad: 1, damageMult: 1, fireRateMult: 1, coinMult: 1 };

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
      bullets: [],
      particles: [],
    };

    this.mechMesh = null;
    this.mechTimer = 0;
    this.mechFireCooldown = 0;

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
      // Slightly wider FOV on very narrow portrait screens so full bridge stays visible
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
    this.baseCamPos = new THREE.Vector3(0, 12.2, 23.6);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(0, 1.4, -10);

    const hemi = new THREE.HemisphereLight(0xf2f8ff, 0x616c78, 1.15);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff5e4, 1.1);
    sun.position.set(14, 30, 18);
    this.scene.add(sun);

    this.env = createEnvironment(this.scene);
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
      if (e.code === 'Escape' && (this.state === 'playing' || this.state === 'paused')) {
        this.callbacks.onTogglePause?.();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.right = false;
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

  clearWorld() {
    for (const list of [this.entities.gates, this.entities.crates, this.entities.barrels, this.entities.bubbles]) {
      for (const item of list) disposeDynamicTextures(item.mesh);
    }
    for (const p of this.entities.particles) {
      p.mesh.material?.dispose();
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
    this.entities.bullets = [];
    this.entities.particles = [];
    this.mechMesh = null;
  }

  resetRunState() {
    this.clearWorld();
    this.playerX = 0;
    this.targetX = 0;
    this.squadCount = this.modifiers.startSquad || 1;
    this.weaponId = 'rifle';
    this.fireCooldown = 0;
    this.mechTimer = 0;
    this.mechFireCooldown = 0;

    this.elapsed = 0;
    this.score = 0;
    this.kills = 0;
    this.coinsEarned = 0;
    this.shakeTime = 0;
    this.shakeIntensity = 0;

    this.waveTimer = 0.8;
    this.gateTimer = 2.6;
    this.featureTimer = 5.0;
    this.bossSpawned = false;
    this.bossEntity = null;
    this.endlessBossTimer = 38;

    this.syncSoldierMeshes();
  }

  startRun(mode, stageNum, modifiers) {
    sfx.unlock();
    this.mode = mode;
    this.stageNum = stageNum;
    this.modifiers = modifiers;
    this.stageConfig = getStageConfig(stageNum);
    this.resetRunState();
    this.state = 'playing';
    this.pushHud();
    this.callbacks.onToast?.(
      mode === 'endless' ? 'ENDLESS MODE — SURVIVE!' : `STAGE ${stageNum} — GO!`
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

  syncSoldierMeshes() {
    const desired = Math.min(Math.max(0, Math.floor(this.squadCount)), MAX_VISUAL_SOLDIERS);
    while (this.entities.soldiers.length < desired) {
      const mesh = createSoldierMesh();
      this.worldGroup.add(mesh);
      this.entities.soldiers.push({ mesh, offsetX: 0, offsetZ: 0 });
    }
    while (this.entities.soldiers.length > desired) {
      const removed = this.entities.soldiers.pop();
      this.worldGroup.remove(removed.mesh);
    }

    // Golden-angle compact circular formation
    const count = this.entities.soldiers.length;
    for (let i = 0; i < count; i++) {
      const s = this.entities.soldiers[i];
      if (i === 0) {
        s.offsetX = 0;
        s.offsetZ = 0;
      } else {
        const angle = i * 2.39996;
        const radius = 0.42 * Math.sqrt(i);
        s.offsetX = Math.cos(angle) * radius;
        s.offsetZ = Math.sin(angle) * radius * 0.72;
      }
    }
  }

  deployMech(duration = 22) {
    this.mechTimer = Math.max(this.mechTimer, 0) + duration;
    if (!this.mechMesh) {
      this.mechMesh = createMechMesh();
      this.mechMesh.position.set(this.playerX, 0, BRIDGE.PLAYER_Z + 1.3);
      this.worldGroup.add(this.mechMesh);
    }
    sfx.playPowerup();
    this.addShake(0.3, 0.35);
    this.callbacks.onToast?.('🤖 MECH DEPLOYED!');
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

  // --- Spawners ---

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

  spawnZombieWave() {
    const diff = this.getDifficultyScale();
    const laneChoice = Math.random();
    let minX = -BRIDGE.PLAYABLE_HALF_X + 0.4;
    let maxX = BRIDGE.PLAYABLE_HALF_X - 0.4;
    if (laneChoice < 0.34) maxX = -0.5;
    else if (laneChoice < 0.68) minX = 0.5;

    const count = Math.min(22, 6 + Math.floor(diff * 3.5) + Math.floor(Math.random() * 5));
    const baseHp = 22 * diff;

    // 40% chance to put an explosive barrel right inside/in front of the horde!
    if (Math.random() < 0.42) {
      const bx = (minX + maxX) * 0.5;
      this.spawnBarrel(bx, BRIDGE.SPAWN_Z + 2.5, Math.round(45 * diff));
    }

    for (let i = 0; i < count; i++) {
      const isBrute = diff > 1.25 && Math.random() < 0.12;
      const kind = isBrute ? 'brute' : 'runner';
      const mesh = createZombieMesh(kind);
      const x = minX + Math.random() * (maxX - minX);
      const z = BRIDGE.SPAWN_Z - Math.random() * 11;
      mesh.position.set(x, 0, z);
      this.worldGroup.add(mesh);

      const hp = isBrute ? baseHp * 3.6 : baseHp;
      this.entities.zombies.push({
        mesh,
        kind,
        hp,
        maxHp: hp,
        speed: (isBrute ? 0.78 : 0.95 + Math.random() * 0.22) * this.stageConfig.zombieSpeed,
        radius: isBrute ? 0.95 : 0.52,
        coinValue: isBrute ? 8 : 2,
        scoreValue: isBrute ? 45 : 12,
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
      speed: 5.4,
      radius: 2.1,
      coinValue: 80,
      scoreValue: 500,
      hitFlash: 0,
    };
    this.entities.zombies.push(boss);
    this.bossEntity = boss;
    this.addShake(0.4, 0.3);
    this.callbacks.onToast?.(`⚠ BOSS: ${name}!`);
  }

  spawnGatePair() {
    const leftX = -BRIDGE.HALF_WIDTH * 0.5;
    const rightX = BRIDGE.HALF_WIDTH * 0.5;

    // One lane starts negative (shootable to flip blue!) and the other is positive or multiplier
    const negVal = -(2 + Math.floor(Math.random() * 4));
    const isMul = Math.random() < 0.28 && this.squadCount < 35;
    const posOp = isMul ? 'mul' : 'add';
    const posVal = isMul ? (Math.random() < 0.75 ? 2 : 3) : 2 + Math.floor(Math.random() * 5);

    const flipSides = Math.random() < 0.5;
    const specs = flipSides
      ? [
          { x: leftX, op: 'add', value: negVal },
          { x: rightX, op: posOp, value: posVal },
        ]
      : [
          { x: leftX, op: posOp, value: posVal },
          { x: rightX, op: 'add', value: negVal },
        ];

    for (const sp of specs) {
      const mesh = createGateMesh(sp.op, sp.value);
      mesh.position.set(sp.x, 0, BRIDGE.SPAWN_Z);
      this.worldGroup.add(mesh);
      this.entities.gates.push({
        mesh,
        op: sp.op,
        value: sp.value,
        x: sp.x,
        width: mesh.userData.width,
        shotAccum: 0,
        hitsPerStep: sp.op === 'mul' ? 999 : 3, // shooting red/add gates upgrades them!
        triggered: false,
      });
    }
  }

  spawnFeatureLane() {
    const diff = this.getDifficultyScale();
    const side = Math.random() < 0.5 ? -1 : 1;
    const x = side * (BRIDGE.HALF_WIDTH * 0.5);

    // 45% Mech Crate + Weapon Bubble behind it (just like the TikTok screenshot!)
    if (Math.random() < 0.45) {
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

      // Weapon bubble lined up behind the mech crate
      const wId = WEAPON_DROP_POOL[Math.floor(Math.random() * WEAPON_DROP_POOL.length)];
      this.spawnWeaponBubble(x, BRIDGE.SPAWN_Z - 6.5, wId, Math.round(70 * diff));
    } else {
      // Standalone weapon bubble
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

  // --- Combat & Firing ---

  fireSquadWeapons() {
    const def = WEAPONS[this.weaponId] || WEAPONS.rifle;
    const damagePerBullet = def.damage * this.modifiers.damageMult;
    // Scale total firepower smoothly with squadCount while keeping bullet count reasonable for 60fps
    const visualShooters = Math.max(1, this.entities.soldiers.length);
    const maxStreams = Math.min(visualShooters, 10);
    const dmgScale = this.squadCount / maxStreams;

    for (let i = 0; i < maxStreams; i++) {
      const soldier = this.entities.soldiers[Math.floor((i * visualShooters) / maxStreams)];
      if (!soldier) continue;
      const originX = soldier.mesh.position.x + 0.22;
      const originZ = soldier.mesh.position.z - 0.95;

      soldier.mesh.userData.muzzle.visible = true;
      soldier.mesh.userData.flashTimer = 0.045;

      for (let p = 0; p < def.pellets; p++) {
        const angle = (Math.random() - 0.5) * def.spread;
        const bMesh = createBulletMesh(def.color, def.bulletSize);
        bMesh.position.set(originX, 1.05, originZ);
        this.worldGroup.add(bMesh);
        this.entities.bullets.push({
          mesh: bMesh,
          vx: Math.sin(angle) * def.bulletSpeed,
          vz: -Math.cos(angle) * def.bulletSpeed,
          damage: damagePerBullet * dmgScale,
          pierce: def.pierce,
          splash: def.splash,
          hitSet: new Set(),
        });
      }
    }
    sfx.playShot(this.weaponId);
  }

  fireMechCannons() {
    if (!this.mechMesh) return;
    const dmg = 55 * this.modifiers.damageMult;
    const basePos = this.mechMesh.position;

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
        splash: 2.2,
        hitSet: new Set(),
      });
    }
    this.mechMesh.userData.muzzleL.visible = true;
    this.mechMesh.userData.muzzleR.visible = true;
    this.mechMesh.userData.flashTimer = 0.06;
    sfx.playShot('plasma');
  }

  applySplashDamage(x, z, radius, damage) {
    const rSq = radius * radius;
    for (let i = this.entities.zombies.length - 1; i >= 0; i--) {
      const zmb = this.entities.zombies[i];
      const dx = zmb.mesh.position.x - x;
      const dz = zmb.mesh.position.z - z;
      if (dx * dx + dz * dz <= rSq) {
        this.damageZombie(i, damage);
      }
    }
  }

  damageZombie(index, amount) {
    const zmb = this.entities.zombies[index];
    if (!zmb) return;
    zmb.hp -= amount;
    zmb.hitFlash = 0.07;

    if (zmb.hp <= 0) {
      const pos = zmb.mesh.position;
      this.spawnParticles(pos.x, 1.1, pos.z, zmb.kind === 'boss' ? 0xff2e4c : 0x76b852, zmb.kind === 'boss' ? 28 : 6, zmb.kind === 'boss' ? 11 : 6);
      this.worldGroup.remove(zmb.mesh);
      this.entities.zombies.splice(index, 1);

      this.kills += 1;
      this.score += zmb.scoreValue;
      this.coinsEarned += Math.max(1, Math.round(zmb.coinValue * this.modifiers.coinMult));

      if (zmb === this.bossEntity) {
        this.bossEntity = null;
        sfx.playExplosion();
        this.addShake(0.55, 0.55);
        if (this.mode === 'stage') {
          this.handleVictory();
        } else {
          this.callbacks.onToast?.('BOSS DEFEATED! +BONUS COINS');
        }
      }
    }
  }

  detonateBarrel(index) {
    const b = this.entities.barrels[index];
    if (!b) return;
    const pos = b.mesh.position;
    disposeDynamicTextures(b.mesh);
    this.worldGroup.remove(b.mesh);
    this.entities.barrels.splice(index, 1);

    sfx.playExplosion();
    this.addShake(0.35, 0.42);
    this.spawnParticles(pos.x, 1.2, pos.z, 0xff5a1f, 22, 12);
    this.spawnParticles(pos.x, 1.4, pos.z, 0xffd166, 14, 9);

    const blastDmg = 240 * this.getDifficultyScale();
    this.applySplashDamage(pos.x, pos.z, 6.2, blastDmg);
    this.score += 60;
  }

  // --- Main Update Loop ---

  update(dt) {
    if (this.state !== 'playing') return;

    this.elapsed += dt;
    const scrollSpeed = this.getScrollSpeed();
    this.env.update(dt, scrollSpeed);

    // Keyboard movement
    const keySpeed = 12.5;
    if (this.keys.left) this.targetX -= keySpeed * dt;
    if (this.keys.right) this.targetX += keySpeed * dt;
    this.targetX = THREE.MathUtils.clamp(this.targetX, -BRIDGE.PLAYABLE_HALF_X, BRIDGE.PLAYABLE_HALF_X);
    this.playerX = THREE.MathUtils.lerp(this.playerX, this.targetX, Math.min(1, dt * 16));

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

    // Update Mech companion
    if (this.mechTimer > 0 && this.mechMesh) {
      this.mechTimer -= dt;
      const mechTargetX = THREE.MathUtils.clamp(this.playerX + (this.playerX > 0 ? -1.8 : 1.8), -BRIDGE.PLAYABLE_HALF_X + 0.4, BRIDGE.PLAYABLE_HALF_X - 0.4);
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
        this.mechFireCooldown = 0.28;
        this.fireMechCannons();
      }

      if (this.mechTimer <= 0) {
        this.worldGroup.remove(this.mechMesh);
        this.mechMesh = null;
        this.callbacks.onToast?.('MECH POWER DEPLETED');
      }
    }

    // Auto-fire squad weapons
    const def = WEAPONS[this.weaponId] || WEAPONS.rifle;
    this.fireCooldown -= dt;
    if (this.fireCooldown <= 0 && this.squadCount > 0) {
      this.fireCooldown = 1 / (def.fireRate * this.modifiers.fireRateMult);
      this.fireSquadWeapons();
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
    }

    // Update Bullets & Collisions
    for (let i = this.entities.bullets.length - 1; i >= 0; i--) {
      const b = this.entities.bullets[i];
      b.mesh.position.x += b.vx * dt;
      b.mesh.position.z += b.vz * dt;

      const bx = b.mesh.position.x;
      const bz = b.mesh.position.z;
      let consumed = bz < BRIDGE.SPAWN_Z - 14 || Math.abs(bx) > BRIDGE.HALF_WIDTH + 2;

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
            if (b.splash > 0) {
              this.applySplashDamage(bx, bz, b.splash, b.damage);
              this.spawnParticles(bx, 1.0, bz, 0xff88ff, 8, 7);
              zi = Math.min(zi, this.entities.zombies.length);
            } else {
              this.damageZombie(zi, b.damage);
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
      if (!consumed) {
        for (let bi = this.entities.barrels.length - 1; bi >= 0; bi--) {
          const bar = this.entities.barrels[bi];
          const dx = bx - bar.mesh.position.x;
          const dz = bz - bar.mesh.position.z;
          if (dx * dx + dz * dz <= bar.radius * bar.radius) {
            bar.hp -= b.damage;
            bar.mesh.userData.updateHp(bar.hp);
            sfx.playHit();
            consumed = true;
            if (bar.hp <= 0) this.detonateBarrel(bi);
            break;
          }
        }
      }

      // 3. Check Mech Crates
      if (!consumed) {
        for (let ci = this.entities.crates.length - 1; ci >= 0; ci--) {
          const cr = this.entities.crates[ci];
          if (
            Math.abs(bx - cr.mesh.position.x) <= cr.width * 0.52 &&
            Math.abs(bz - cr.mesh.position.z) <= cr.depth * 0.55
          ) {
            cr.hp -= b.damage;
            cr.mesh.userData.updateHp(cr.hp);
            cr.mesh.scale.set(1.03, 0.98, 1.03);
            sfx.playHit();
            consumed = true;
            if (cr.hp <= 0) {
              this.spawnParticles(cr.mesh.position.x, 2.0, cr.mesh.position.z, 0xe0b464, 24, 11);
              disposeDynamicTextures(cr.mesh);
              this.worldGroup.remove(cr.mesh);
              this.entities.crates.splice(ci, 1);
              this.coinsEarned += Math.round(40 * this.modifiers.coinMult);
              this.score += 180;
              this.deployMech(22);
            }
            break;
          }
        }
      }

      // 4. Check Weapon Bubbles
      if (!consumed) {
        for (let wi = this.entities.bubbles.length - 1; wi >= 0; wi--) {
          const bub = this.entities.bubbles[wi];
          const dx = bx - bub.mesh.position.x;
          const dz = bz - bub.mesh.position.z;
          if (dx * dx + dz * dz <= bub.radius * bub.radius) {
            bub.hp -= b.damage;
            bub.mesh.userData.updateHp(bub.hp);
            sfx.playHit();
            consumed = true;
            if (bub.hp <= 0) {
              const wDef = WEAPONS[bub.weaponId];
              this.weaponId = bub.weaponId;
              this.spawnParticles(bub.mesh.position.x, 1.5, bub.mesh.position.z, wDef.color, 16, 8);
              disposeDynamicTextures(bub.mesh);
              this.worldGroup.remove(bub.mesh);
              this.entities.bubbles.splice(wi, 1);
              sfx.playPowerup();
              this.callbacks.onToast?.(`🔫 ${wDef.name} EQUIPPED!`);
            }
            break;
          }
        }
      }

      // 5. Check Shootable Math Gates (shoot red gates to flip them blue!)
      if (!consumed) {
        for (const g of this.entities.gates) {
          if (g.triggered || g.op !== 'add') continue;
          if (
            Math.abs(bx - g.mesh.position.x) <= g.width * 0.5 &&
            Math.abs(bz - g.mesh.position.z) <= 0.75
          ) {
            g.shotAccum += 1;
            if (g.shotAccum >= g.hitsPerStep) {
              g.shotAccum = 0;
              g.value = Math.min(25, g.value + 1);
              g.mesh.userData.updateVisual(g.op, g.value);
              g.mesh.scale.set(1.06, 1.06, 1.06);
              sfx.playHit();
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

    // Update Gates
    for (let i = this.entities.gates.length - 1; i >= 0; i--) {
      const g = this.entities.gates[i];
      g.mesh.position.z += scrollSpeed * dt;
      g.mesh.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 12));

      if (!g.triggered && Math.abs(g.mesh.position.z - BRIDGE.PLAYER_Z) < 1.1) {
        if (Math.abs(this.playerX - g.x) <= g.width * 0.52) {
          g.triggered = true;
          const prev = this.squadCount;
          if (g.op === 'mul') {
            this.squadCount = Math.min(120, Math.round(this.squadCount * g.value));
          } else {
            this.squadCount = Math.min(120, this.squadCount + g.value);
          }
          const gained = this.squadCount - prev;
          sfx.playGate(gained >= 0);
          this.spawnParticles(this.playerX, 1.5, BRIDGE.PLAYER_Z, gained >= 0 ? 0x36c5ff : 0xff4444, 14, 7);
          this.syncSoldierMeshes();
          if (this.squadCount <= 0) {
            this.handleGameOver();
            return;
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
      cr.mesh.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 14));

      // Collide with player squad if not destroyed
      if (
        Math.abs(cr.mesh.position.z - BRIDGE.PLAYER_Z) < cr.depth * 0.5 + 0.8 &&
        Math.abs(this.playerX - cr.x) < cr.width * 0.48
      ) {
        this.squadCount -= Math.max(2, Math.ceil(this.squadCount * 0.35));
        this.addShake(0.3, 0.35);
        sfx.playGate(false);
        disposeDynamicTextures(cr.mesh);
        this.worldGroup.remove(cr.mesh);
        this.entities.crates.splice(i, 1);
        this.syncSoldierMeshes();
        if (this.squadCount <= 0) {
          this.handleGameOver();
          return;
        }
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

    // Update Zombies
    for (let i = this.entities.zombies.length - 1; i >= 0; i--) {
      const zmb = this.entities.zombies[i];
      zmb.mesh.position.z += zmb.speed * dt;

      // Subtle homing when zombies get close to the squad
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

      // Check contact with squad
      const dx = zmb.mesh.position.x - this.playerX;
      const dz = zmb.mesh.position.z - BRIDGE.PLAYER_Z;
      const hitDist = zmb.radius + 0.85 + Math.min(this.squadCount * 0.04, 1.3);
      if (dx * dx + dz * dz <= hitDist * hitDist) {
        if (zmb.kind === 'boss') {
          this.squadCount = 0;
        } else {
          const loss = zmb.kind === 'brute' ? 3 : 1;
          this.squadCount -= loss;
          this.worldGroup.remove(zmb.mesh);
          this.entities.zombies.splice(i, 1);
        }
        this.addShake(0.18, 0.22);
        this.spawnParticles(this.playerX, 1.0, BRIDGE.PLAYER_Z, 0xff3b3b, 10, 7);
        this.syncSoldierMeshes();
        if (this.squadCount <= 0) {
          this.handleGameOver();
          return;
        }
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
      coinsEarned: this.coinsEarned,
    });
  }

  pushHud() {
    const progress =
      this.mode === 'stage'
        ? Math.min(1, this.elapsed / this.stageConfig.durationSec)
        : (this.elapsed % 40) / 40;
    this.callbacks.onHudUpdate?.({
      squad: Math.max(0, Math.floor(this.squadCount)),
      coins: this.coinsEarned,
      score: this.score,
      weaponName: (WEAPONS[this.weaponId] || WEAPONS.rifle).name,
      mechActive: this.mechTimer > 0,
      mechTime: Math.ceil(this.mechTimer),
      stageLabel: this.mode === 'endless' ? `ENDLESS · ${Math.floor(this.elapsed)}s` : `STAGE ${this.stageNum}`,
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
      // Gentle live animated bridge background on the menu screen!
      this.env.update(dt, 6.5);
    } else {
      this.update(dt);
    }

    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(this._loop);
  }
}
