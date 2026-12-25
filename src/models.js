import * as THREE from 'three';
import { BRIDGE, WEAPONS } from './config.js';

// Shared geometries & materials for high FPS
const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
  sphere: new THREE.SphereGeometry(0.5, 12, 10),
  cone: new THREE.ConeGeometry(0.5, 1, 8),
  plane: new THREE.PlaneGeometry(1, 1),
  ring: new THREE.RingGeometry(0.32, 0.44, 16),
};

const MAT = {
  soldierSuit: new THREE.MeshStandardMaterial({ color: 0x1e56e8, roughness: 0.55 }),
  soldierVest: new THREE.MeshStandardMaterial({ color: 0x9c8b4e, roughness: 0.7 }),
  soldierSkin: new THREE.MeshStandardMaterial({ color: 0x2d2420, roughness: 0.6 }),
  soldierHelmet: new THREE.MeshStandardMaterial({ color: 0x162447, roughness: 0.4 }),

  eliteSuit: new THREE.MeshStandardMaterial({ color: 0xf2b705, metalness: 0.55, roughness: 0.25 }),
  eliteVest: new THREE.MeshStandardMaterial({ color: 0xfff0a6, metalness: 0.45, roughness: 0.3 }),
  eliteHelmet: new THREE.MeshStandardMaterial({ color: 0xffd23f, metalness: 0.65, roughness: 0.2 }),
  eliteVisor: new THREE.MeshBasicMaterial({ color: 0x45f2ff }),

  gunMetal: new THREE.MeshStandardMaterial({ color: 0x22262e, metalness: 0.6, roughness: 0.35 }),
  muzzleFlash: new THREE.MeshBasicMaterial({ color: 0xffc44d, transparent: true, opacity: 0.95 }),

  mechArmor: new THREE.MeshStandardMaterial({ color: 0xd9a85b, roughness: 0.45, metalness: 0.35 }),
  mechCrimsonArmor: new THREE.MeshStandardMaterial({ color: 0xb81d2c, roughness: 0.35, metalness: 0.45 }),
  mechCobaltArmor: new THREE.MeshStandardMaterial({ color: 0x1a5cff, roughness: 0.35, metalness: 0.5 }),
  mechDark: new THREE.MeshStandardMaterial({ color: 0x3b332b, roughness: 0.5, metalness: 0.5 }),
  mechVisor: new THREE.MeshBasicMaterial({ color: 0x45e8ff }),

  skinShadowSuit: new THREE.MeshStandardMaterial({ color: 0x1b1e26, roughness: 0.5 }),
  skinShadowVest: new THREE.MeshStandardMaterial({ color: 0x2c303c, roughness: 0.6 }),
  skinShadowVisor: new THREE.MeshBasicMaterial({ color: 0xff2e4c }),

  skinArcticSuit: new THREE.MeshStandardMaterial({ color: 0xe6f2fa, roughness: 0.55 }),
  skinArcticVest: new THREE.MeshStandardMaterial({ color: 0x9ec0d9, roughness: 0.65 }),
  skinArcticVisor: new THREE.MeshBasicMaterial({ color: 0x38e8ff }),

  skinNeonSuit: new THREE.MeshStandardMaterial({ color: 0x321b5c, roughness: 0.4 }),
  skinNeonVest: new THREE.MeshStandardMaterial({ color: 0xe038ff, roughness: 0.35 }),
  skinNeonVisor: new THREE.MeshBasicMaterial({ color: 0x45f2ff }),

  skinEmeraldSuit: new THREE.MeshStandardMaterial({ color: 0x1a6b3c, roughness: 0.5 }),
  skinEmeraldVest: new THREE.MeshStandardMaterial({ color: 0x2c3b30, roughness: 0.7 }),
  skinEmeraldVisor: new THREE.MeshBasicMaterial({ color: 0x8ef238 }),

  skinSolarSuit: new THREE.MeshStandardMaterial({ color: 0x1c1a24, roughness: 0.35, metalness: 0.4 }),
  skinSolarVest: new THREE.MeshStandardMaterial({ color: 0xf2b705, roughness: 0.25, metalness: 0.6 }),
  skinSolarVisor: new THREE.MeshBasicMaterial({ color: 0xffe44d }),

  zombieSkinA: new THREE.MeshStandardMaterial({ color: 0x7b9174, roughness: 0.8 }),
  zombieSkinB: new THREE.MeshStandardMaterial({ color: 0x8f8a78, roughness: 0.8 }),
  zombieClothesA: new THREE.MeshStandardMaterial({ color: 0x4b423b, roughness: 0.9 }),
  zombieClothesB: new THREE.MeshStandardMaterial({ color: 0x39454e, roughness: 0.9 }),
  zombieClothesC: new THREE.MeshStandardMaterial({ color: 0x5c3636, roughness: 0.9 }),
  bruteArmor: new THREE.MeshStandardMaterial({ color: 0x3a2a2e, roughness: 0.6, metalness: 0.3 }),
  shieldMetal: new THREE.MeshStandardMaterial({ color: 0x627285, metalness: 0.72, roughness: 0.3 }),
  shieldStripe: new THREE.MeshBasicMaterial({ color: 0x36b5ff }),
  exploderGlow: new THREE.MeshStandardMaterial({
    color: 0x8ef238,
    emissive: 0x64d91a,
    emissiveIntensity: 0.75,
    roughness: 0.4,
  }),
  bossSkin: new THREE.MeshStandardMaterial({ color: 0x4a242c, roughness: 0.65 }),
  bossGlow: new THREE.MeshBasicMaterial({ color: 0xff2e4c }),

  barrelRed: new THREE.MeshStandardMaterial({ color: 0xd62828, roughness: 0.4, metalness: 0.25 }),
  barrelStripe: new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.5 }),

  bubbleShell: new THREE.MeshPhysicalMaterial({
    color: 0x7ae4ff,
    transparent: true,
    opacity: 0.36,
    roughness: 0.12,
    metalness: 0.1,
    transmission: 0.2,
  }),

  guardrail: new THREE.MeshStandardMaterial({ color: 0x5c6670, roughness: 0.55, metalness: 0.4 }),
  curb: new THREE.MeshStandardMaterial({ color: 0x8d959c, roughness: 0.85 }),
  footRingGreen: new THREE.MeshBasicMaterial({ color: 0x5eff7a, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
  footRingGold: new THREE.MeshBasicMaterial({ color: 0xffe047, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }),
  brassGear: new THREE.MeshStandardMaterial({ color: 0xc9963b, metalness: 0.6, roughness: 0.35 }),
  carpetZombie: new THREE.MeshStandardMaterial({ color: 0xc9242b, roughness: 0.75 }),
  goldContainer: new THREE.MeshStandardMaterial({ color: 0xd4a234, metalness: 0.45, roughness: 0.4 }),
  goldGlowRing: new THREE.MeshBasicMaterial({ color: 0xffe86b, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
  barrierConcrete: new THREE.MeshStandardMaterial({ color: 0x767f8a, roughness: 0.78, metalness: 0.15 }),
  barrierTop: new THREE.MeshStandardMaterial({ color: 0x9aa4b0, roughness: 0.65 }),
  recruitOrb: new THREE.MeshStandardMaterial({ color: 0x25a8ff, emissive: 0x1070d6, emissiveIntensity: 0.55, roughness: 0.2 }),
  turretBody: new THREE.MeshStandardMaterial({ color: 0x2b3952, metalness: 0.65, roughness: 0.3 }),
  turretAccent: new THREE.MeshBasicMaterial({ color: 0x45f2ff }),
};

function makeRoadTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#9b968f';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 132 + Math.floor(Math.random() * 38);
    ctx.fillStyle = `rgb(${v},${v - 4},${v - 9})`;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = 'rgba(50, 48, 45, 0.35)';
  ctx.lineWidth = 4;
  for (let y = 0; y < 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  const gradL = ctx.createLinearGradient(0, 0, 64, 0);
  gradL.addColorStop(0, 'rgba(40,40,40,0.28)');
  gradL.addColorStop(1, 'rgba(40,40,40,0)');
  ctx.fillStyle = gradL;
  ctx.fillRect(0, 0, 64, 512);

  const gradR = ctx.createLinearGradient(448, 0, 512, 0);
  gradR.addColorStop(0, 'rgba(40,40,40,0)');
  gradR.addColorStop(1, 'rgba(40,40,40,0.28)');
  ctx.fillStyle = gradR;
  ctx.fillRect(448, 0, 64, 512);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(253, y, 6, 32);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWaterTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3b6d8c';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 10 + Math.random() * 28;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(130,190,220,0.16)' : 'rgba(28,62,88,0.22)';
    ctx.fillRect(x, y, w, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 26);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createEnvironment(scene, hemiLight, sunLight) {
  const envGroup = new THREE.Group();

  const roadTex = makeRoadTexture();
  const deckGeo = new THREE.BoxGeometry(BRIDGE.WIDTH, 1.2, BRIDGE.LENGTH);
  const deckMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.88 });
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.set(0, -0.6, -BRIDGE.LENGTH * 0.5 + 30);
  deck.receiveShadow = true;
  envGroup.add(deck);

  const railZ = -BRIDGE.LENGTH * 0.5 + 30;
  for (const side of [-1, 1]) {
    const xEdge = side * (BRIDGE.HALF_WIDTH + 0.28);

    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, BRIDGE.LENGTH), MAT.curb);
    curb.position.set(xEdge, 0.25, railZ);
    envGroup.add(curb);

    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, BRIDGE.LENGTH), MAT.guardrail);
    topRail.position.set(xEdge + side * 0.12, 1.28, railZ);
    envGroup.add(topRail);

    const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, BRIDGE.LENGTH), MAT.guardrail);
    midRail.position.set(xEdge + side * 0.12, 0.82, railZ);
    envGroup.add(midRail);
  }

  const posts = [];
  const postSpacing = 6;
  const postCount = 26;
  for (let i = 0; i < postCount; i++) {
    const z = 24 - i * postSpacing;
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(GEO.box, MAT.guardrail);
      post.scale.set(0.16, 1.2, 0.16);
      post.position.set(side * (BRIDGE.HALF_WIDTH + 0.4), 0.72, z);
      envGroup.add(post);
      posts.push(post);
    }
  }

  const waterTex = makeWaterTexture();
  const waterGeo = new THREE.PlaneGeometry(240, 260);
  const waterMat = new THREE.MeshStandardMaterial({
    map: waterTex,
    roughness: 0.32,
    metalness: 0.18,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -4.8, -60);
  envGroup.add(water);

  const cityMat = new THREE.MeshStandardMaterial({ color: 0x8ea3b5, roughness: 0.95 });
  for (let i = 0; i < 36; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const h = 14 + Math.random() * 38;
    const w = 6 + Math.random() * 10;
    const d = 6 + Math.random() * 10;
    const b = new THREE.Mesh(GEO.box, cityMat);
    b.scale.set(w, h, d);
    b.position.set(
      side * (24 + Math.random() * 52),
      h * 0.5 - 5,
      -20 - Math.random() * 120
    );
    envGroup.add(b);
  }

  // Giant floating brass clockwork gears for Sky Clockwork biome
  const gearsGroup = new THREE.Group();
  const gears = [];
  for (let i = 0; i < 8; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const g = new THREE.Group();
    const r = 4.2 + (i % 3) * 2.1;
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(r, 0.55, 8, 18), MAT.brassGear);
    g.add(wheel);
    for (let t = 0; t < 8; t++) {
      const a = (t / 8) * Math.PI * 2;
      const spoke = new THREE.Mesh(GEO.box, MAT.brassGear);
      spoke.scale.set(r * 1.9, 0.5, 0.4);
      spoke.rotation.z = a;
      g.add(spoke);
    }
    g.position.set(side * (16 + (i % 3) * 7), 4 + (i % 4) * 4, -15 - i * 13);
    gearsGroup.add(g);
    gears.push({ mesh: g, speed: (i % 2 === 0 ? 1 : -1) * (0.35 + (i % 3) * 0.15) });
  }
  gearsGroup.visible = false;
  envGroup.add(gearsGroup);

  scene.add(envGroup);

  return {
    setBiome(biome) {
      if (!biome) return;
      scene.background.setHex(biome.sky);
      scene.fog.color.setHex(biome.fog);
      scene.fog.density = biome.fogDensity;
      if (hemiLight) {
        hemiLight.color.setHex(biome.hemiSky);
        hemiLight.groundColor.setHex(biome.hemiGround);
      }
      if (sunLight) {
        sunLight.color.setHex(biome.sunColor);
        sunLight.intensity = biome.sunIntensity;
      }
      waterMat.color.setHex(biome.waterTint);
      deckMat.color.setHex(biome.deckTint);
      cityMat.color.setHex(biome.cityColor);
      gearsGroup.visible = Boolean(biome.showGears);
    },
    update(dt, scrollSpeed) {
      roadTex.offset.y -= (scrollSpeed * dt) / 10.7;
      waterTex.offset.y -= (scrollSpeed * dt) / 28;
      for (const p of posts) {
        p.position.z += scrollSpeed * dt;
        if (p.position.z > 26) {
          p.position.z -= postCount * postSpacing;
        }
      }
      if (gearsGroup.visible) {
        for (const g of gears) {
          g.mesh.rotation.z += g.speed * dt;
        }
      }
    },
  };
}

export function createSoldierMesh(isElite = false, skinId = 'default') {
  const root = new THREE.Group();
  let suitMat = MAT.soldierSuit;
  let vestMat = MAT.soldierVest;
  let helmetMat = MAT.soldierHelmet;
  let visorMat = null;

  if (isElite) {
    suitMat = MAT.eliteSuit;
    vestMat = MAT.eliteVest;
    helmetMat = MAT.eliteHelmet;
    visorMat = MAT.eliteVisor;
  } else if (skinId === 'shadow') {
    suitMat = MAT.skinShadowSuit;
    vestMat = MAT.skinShadowVest;
    helmetMat = MAT.skinShadowSuit;
    visorMat = MAT.skinShadowVisor;
  } else if (skinId === 'arctic') {
    suitMat = MAT.skinArcticSuit;
    vestMat = MAT.skinArcticVest;
    helmetMat = MAT.skinArcticSuit;
    visorMat = MAT.skinArcticVisor;
  } else if (skinId === 'neon') {
    suitMat = MAT.skinNeonSuit;
    vestMat = MAT.skinNeonVest;
    helmetMat = MAT.skinNeonSuit;
    visorMat = MAT.skinNeonVisor;
  } else if (skinId === 'emerald') {
    suitMat = MAT.skinEmeraldSuit;
    vestMat = MAT.skinEmeraldVest;
    helmetMat = MAT.skinEmeraldSuit;
    visorMat = MAT.skinEmeraldVisor;
  } else if (skinId === 'solar') {
    suitMat = MAT.skinSolarSuit;
    vestMat = MAT.skinSolarVest;
    helmetMat = MAT.skinSolarVest;
    visorMat = MAT.skinSolarVisor;
  }

  const leftLeg = new THREE.Mesh(GEO.box, suitMat);
  leftLeg.scale.set(0.24, 0.62, 0.26);
  leftLeg.position.set(-0.15, 0.31, 0);
  root.add(leftLeg);

  const rightLeg = new THREE.Mesh(GEO.box, suitMat);
  rightLeg.scale.set(0.24, 0.62, 0.26);
  rightLeg.position.set(0.15, 0.31, 0);
  root.add(rightLeg);

  const torso = new THREE.Mesh(GEO.box, suitMat);
  torso.scale.set(0.56, 0.64, 0.34);
  torso.position.set(0, 0.92, 0);
  root.add(torso);

  const vest = new THREE.Mesh(GEO.box, vestMat);
  vest.scale.set(0.61, 0.48, 0.40);
  vest.position.set(0, 0.94, 0);
  root.add(vest);

  const head = new THREE.Mesh(GEO.sphere, MAT.soldierSkin);
  head.scale.set(0.36, 0.38, 0.36);
  head.position.set(0, 1.42, 0);
  root.add(head);

  const helmet = new THREE.Mesh(GEO.sphere, helmetMat);
  helmet.scale.set(0.41, 0.28, 0.41);
  helmet.position.set(0, 1.50, 0);
  root.add(helmet);

  if (visorMat) {
    const visor = new THREE.Mesh(GEO.box, visorMat);
    visor.scale.set(0.32, 0.1, 0.18);
    visor.position.set(0, 1.44, -0.15);
    root.add(visor);
  }
  if (isElite) {
    root.scale.setScalar(1.22);
  }

  const gun = new THREE.Mesh(GEO.box, MAT.gunMetal);
  gun.scale.set(0.12, 0.14, 0.95);
  gun.position.set(0.24, 1.0, -0.45);
  root.add(gun);

  const muzzle = new THREE.Mesh(GEO.cone, MAT.muzzleFlash);
  muzzle.scale.set(0.22, 0.55, 0.22);
  muzzle.rotation.x = -Math.PI / 2;
  muzzle.position.set(0.24, 1.0, -1.08);
  muzzle.visible = false;
  root.add(muzzle);

  // Glowing tactical selection ring at soldier's feet (Gun Run style)
  const footRing = new THREE.Mesh(GEO.ring, isElite ? MAT.footRingGold : MAT.footRingGreen);
  footRing.rotation.x = -Math.PI / 2;
  footRing.position.y = 0.04;
  root.add(footRing);

  root.userData = { leftLeg, rightLeg, muzzle, flashTimer: 0, phase: Math.random() * Math.PI * 2, isElite };
  return root;
}

export function createMechMesh(mechSkinId = 'default') {
  const root = new THREE.Group();
  const armorMat =
    mechSkinId === 'crimson'
      ? MAT.mechCrimsonArmor
      : mechSkinId === 'cobalt'
      ? MAT.mechCobaltArmor
      : MAT.mechArmor;

  const leftLeg = new THREE.Mesh(GEO.box, armorMat);
  leftLeg.scale.set(0.58, 1.25, 0.65);
  leftLeg.position.set(-0.58, 0.62, 0);
  root.add(leftLeg);

  const rightLeg = new THREE.Mesh(GEO.box, armorMat);
  rightLeg.scale.set(0.58, 1.25, 0.65);
  rightLeg.position.set(0.58, 0.62, 0);
  root.add(rightLeg);

  const pelvis = new THREE.Mesh(GEO.box, MAT.mechDark);
  pelvis.scale.set(1.45, 0.45, 0.9);
  pelvis.position.set(0, 1.35, 0);
  root.add(pelvis);

  const body = new THREE.Mesh(GEO.box, armorMat);
  body.scale.set(1.85, 1.4, 1.35);
  body.position.set(0, 2.2, 0);
  root.add(body);

  const visor = new THREE.Mesh(GEO.box, MAT.mechVisor);
  visor.scale.set(0.85, 0.36, 0.2);
  visor.position.set(0, 2.45, -0.66);
  root.add(visor);

  const cannonL = new THREE.Mesh(GEO.cyl, MAT.mechDark);
  cannonL.scale.set(0.32, 1.65, 0.32);
  cannonL.rotation.x = Math.PI / 2;
  cannonL.position.set(-1.18, 2.15, -0.75);
  root.add(cannonL);

  const cannonR = new THREE.Mesh(GEO.cyl, MAT.mechDark);
  cannonR.scale.set(0.32, 1.65, 0.32);
  cannonR.rotation.x = Math.PI / 2;
  cannonR.position.set(1.18, 2.15, -0.75);
  root.add(cannonR);

  const muzzleL = new THREE.Mesh(GEO.cone, MAT.muzzleFlash);
  muzzleL.scale.set(0.38, 0.9, 0.38);
  muzzleL.rotation.x = -Math.PI / 2;
  muzzleL.position.set(-1.18, 2.15, -1.85);
  muzzleL.visible = false;
  root.add(muzzleL);

  const muzzleR = new THREE.Mesh(GEO.cone, MAT.muzzleFlash);
  muzzleR.scale.set(0.38, 0.9, 0.38);
  muzzleR.rotation.x = -Math.PI / 2;
  muzzleR.position.set(1.18, 2.15, -1.85);
  muzzleR.visible = false;
  root.add(muzzleR);

  root.userData = { leftLeg, rightLeg, muzzleL, muzzleR, flashTimer: 0 };
  return root;
}

export function createZombieMesh(kind = 'runner') {
  const root = new THREE.Group();
  const isBoss = kind === 'boss';
  const isBrute = kind === 'brute';
  const isShield = kind === 'shield';
  const isExploder = kind === 'exploder';
  const isCarpet = kind === 'carpet';

  const scale = isBoss
    ? 3.1
    : isBrute
    ? 1.55
    : isShield
    ? 1.25
    : isExploder
    ? 1.2
    : isCarpet
    ? 0.88
    : 0.92 + Math.random() * 0.16;

  const skinMat = isBoss
    ? MAT.bossSkin
    : isExploder
    ? MAT.exploderGlow
    : isCarpet
    ? MAT.carpetZombie
    : Math.random() > 0.5
    ? MAT.zombieSkinA
    : MAT.zombieSkinB;

  const clothesPool = [MAT.zombieClothesA, MAT.zombieClothesB, MAT.zombieClothesC];
  const clothesMat =
    isBoss || isBrute || isShield
      ? MAT.bruteArmor
      : isExploder
      ? MAT.exploderGlow
      : isCarpet
      ? MAT.carpetZombie
      : clothesPool[Math.floor(Math.random() * clothesPool.length)];

  const leftLeg = new THREE.Mesh(GEO.box, clothesMat);
  leftLeg.scale.set(0.22, 0.6, 0.24);
  leftLeg.position.set(-0.14, 0.3, 0);
  root.add(leftLeg);

  const rightLeg = new THREE.Mesh(GEO.box, clothesMat);
  rightLeg.scale.set(0.22, 0.6, 0.24);
  rightLeg.position.set(0.14, 0.3, 0);
  root.add(rightLeg);

  const torso = new THREE.Mesh(GEO.box, clothesMat);
  torso.scale.set(isExploder ? 0.78 : 0.54, 0.66, isExploder ? 0.58 : 0.32);
  torso.position.set(0, 0.92, 0.04);
  torso.rotation.x = 0.15;
  root.add(torso);

  const head = new THREE.Mesh(GEO.sphere, skinMat);
  head.scale.set(0.38, 0.4, 0.38);
  head.position.set(0, 1.44, 0.08);
  root.add(head);

  const armL = new THREE.Mesh(GEO.box, skinMat);
  armL.scale.set(0.16, 0.16, 0.58);
  armL.position.set(-0.34, 1.05, 0.32);
  root.add(armL);

  const armR = new THREE.Mesh(GEO.box, skinMat);
  armR.scale.set(0.16, 0.16, 0.58);
  armR.position.set(0.34, 1.05, 0.32);
  root.add(armR);

  // Riot Shield in front!
  if (isShield) {
    const shield = new THREE.Mesh(GEO.box, MAT.shieldMetal);
    shield.scale.set(1.08, 1.38, 0.14);
    shield.position.set(0, 0.92, 0.54);
    root.add(shield);

    const strip = new THREE.Mesh(GEO.box, MAT.shieldStripe);
    strip.scale.set(0.75, 0.16, 0.16);
    strip.position.set(0, 1.25, 0.55);
    root.add(strip);
  }

  if (isBoss || isBrute) {
    const eyeL = new THREE.Mesh(GEO.box, MAT.bossGlow);
    eyeL.scale.set(0.08, 0.06, 0.06);
    eyeL.position.set(-0.09, 1.46, 0.27);
    root.add(eyeL);

    const eyeR = new THREE.Mesh(GEO.box, MAT.bossGlow);
    eyeR.scale.set(0.08, 0.06, 0.06);
    eyeR.position.set(0.09, 1.46, 0.27);
    root.add(eyeR);
  }

  root.scale.setScalar(scale);
  root.userData = { leftLeg, rightLeg, phase: Math.random() * Math.PI * 2, baseScale: scale };
  return root;
}

function drawGateCanvas(ctx, w, h, label, mode) {
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (mode === 'stat') {
    grad.addColorStop(0, 'rgba(155, 58, 255, 0.90)');
    grad.addColorStop(1, 'rgba(245, 166, 35, 0.72)');
  } else if (mode === 'pos') {
    grad.addColorStop(0, 'rgba(30, 144, 255, 0.86)');
    grad.addColorStop(1, 'rgba(0, 212, 255, 0.66)');
  } else {
    grad.addColorStop(0, 'rgba(235, 38, 38, 0.88)');
    grad.addColorStop(1, 'rgba(255, 115, 38, 0.70)');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = mode === 'stat' ? '#ffe599' : mode === 'pos' ? '#b8f2ff' : '#ffd2a8';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  // Colorblind-friendly indicator symbol at top-left
  const sym = mode === 'stat' ? '★' : mode === 'pos' ? '▲' : '▼';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(sym, 22, 16);

  // Main label
  const fontSize = mode === 'stat' ? 86 : 132;
  ctx.font = `900 ${fontSize}px Impact, "Arial Black", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#111111';
  ctx.strokeText(label, w / 2, h / 2 + 8);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, w / 2, h / 2 + 8);
}

export function createGateMesh(op, value, customLabel = null) {
  const group = new THREE.Group();
  const gateW = BRIDGE.HALF_WIDTH - 0.55;
  const gateH = 2.65;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const panelMat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    side: THREE.DoubleSide,
  });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(gateW, gateH), panelMat);
  panel.position.y = gateH * 0.5 + 0.1;
  group.add(panel);

  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.35 });
  const pillarL = new THREE.Mesh(GEO.box, pillarMat);
  pillarL.scale.set(0.28, gateH + 0.25, 0.32);
  pillarL.position.set(-gateW * 0.5, gateH * 0.5 + 0.1, 0);
  group.add(pillarL);

  const pillarR = new THREE.Mesh(GEO.box, pillarMat);
  pillarR.scale.set(0.28, gateH + 0.25, 0.32);
  pillarR.position.set(gateW * 0.5, gateH * 0.5 + 0.1, 0);
  group.add(pillarR);

  function updateVisual(curOp, curVal, lbl = customLabel) {
    let mode = 'neg';
    let text = '';
    if (curOp === 'stat') {
      mode = 'stat';
      text = lbl || '+DMG';
    } else if (curOp === 'mul') {
      mode = 'pos';
      text = `×${curVal}`;
    } else {
      mode = curVal >= 0 ? 'pos' : 'neg';
      text = curVal >= 0 ? `+${curVal}` : `${curVal}`;
    }
    drawGateCanvas(ctx, canvas.width, canvas.height, text, mode);
    tex.needsUpdate = true;
    pillarMat.color.setHex(mode === 'stat' ? 0xc26bff : mode === 'pos' ? 0x19a7ff : 0xe63946);
  }

  updateVisual(op, value, customLabel);
  group.userData = { updateVisual, width: gateW, height: gateH };
  return group;
}

function drawMechCrateCanvas(ctx, w, h, hp) {
  ctx.fillStyle = '#d9b56c';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(170,125,52,0.22)' : 'rgba(250,232,175,0.2)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 6 + Math.random() * 14, 6 + Math.random() * 14);
  }

  ctx.save();
  ctx.translate(w / 2, h * 0.42);
  ctx.fillStyle = '#e8c47a';
  ctx.strokeStyle = '#332211';
  ctx.lineWidth = 8;

  ctx.fillRect(-56, -75, 112, 92);
  ctx.strokeRect(-56, -75, 112, 92);
  ctx.fillStyle = '#3a2b1a';
  ctx.fillRect(-26, -55, 52, 42);
  ctx.fillStyle = '#c99b4a';
  ctx.fillRect(-94, -60, 32, 85);
  ctx.strokeRect(-94, -60, 32, 85);
  ctx.fillRect(62, -60, 32, 85);
  ctx.strokeRect(62, -60, 32, 85);
  ctx.fillRect(-50, 22, 36, 78);
  ctx.strokeRect(-50, 22, 36, 78);
  ctx.fillRect(14, 22, 36, 78);
  ctx.strokeRect(14, 22, 36, 78);
  ctx.restore();

  ctx.font = '900 120px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 16;
  ctx.strokeStyle = '#14110e';
  ctx.strokeText(String(Math.max(0, Math.ceil(hp))), w / 2, h * 0.82);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(Math.max(0, Math.ceil(hp))), w / 2, h * 0.82);
}

export function createMechCrateMesh(hp) {
  const group = new THREE.Group();
  const w = 4.2;
  const h = 4.4;
  const d = 2.8;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const sideMat = new THREE.MeshStandardMaterial({ color: 0xc9a259, roughness: 0.9 });
  const frontMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    [sideMat, sideMat, sideMat, sideMat, frontMat, sideMat]
  );
  box.position.y = h * 0.5;
  group.add(box);

  function updateHp(curHp) {
    drawMechCrateCanvas(ctx, canvas.width, canvas.height, curHp);
    tex.needsUpdate = true;
  }

  updateHp(hp);
  group.userData = { updateHp, width: w, height: h, depth: d };
  return group;
}

function drawBadgeCanvas(ctx, w, h, text) {
  ctx.clearRect(0, 0, w, h);
  ctx.font = '900 104px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#111';
  ctx.strokeText(text, w / 2, h / 2 + 4);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, w / 2, h / 2 + 4);
}

export function createBarrelMesh(hp) {
  const group = new THREE.Group();

  const drum = new THREE.Mesh(GEO.cyl, MAT.barrelRed);
  drum.scale.set(2.1, 2.2, 2.1);
  drum.position.y = 1.1;
  group.add(drum);

  const band1 = new THREE.Mesh(GEO.cyl, MAT.barrelStripe);
  band1.scale.set(2.16, 0.22, 2.16);
  band1.position.y = 1.65;
  group.add(band1);

  const band2 = new THREE.Mesh(GEO.cyl, MAT.barrelStripe);
  band2.scale.set(2.16, 0.22, 2.16);
  band2.position.y = 0.55;
  group.add(band2);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sprite.scale.set(2.3, 1.25, 1);
  sprite.position.set(0, 1.55, 1.15);
  group.add(sprite);

  function updateHp(curHp) {
    drawBadgeCanvas(ctx, canvas.width, canvas.height, String(Math.max(0, Math.ceil(curHp))));
    tex.needsUpdate = true;
  }
  updateHp(hp);

  group.userData = { updateHp, radius: 1.35 };
  return group;
}

export function createWeaponBubbleMesh(weaponId, hp) {
  const group = new THREE.Group();
  const def = WEAPONS[weaponId] || WEAPONS.smg;

  const orb = new THREE.Mesh(GEO.sphere, MAT.bubbleShell);
  orb.scale.setScalar(2.65);
  orb.position.y = 1.55;
  group.add(orb);

  const gunGroup = new THREE.Group();
  const gunMat = new THREE.MeshStandardMaterial({
    color: def.color,
    emissive: def.color,
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.5,
  });

  const body = new THREE.Mesh(GEO.box, gunMat);
  body.scale.set(1.35, 0.34, 0.28);
  gunGroup.add(body);

  const barrel = new THREE.Mesh(GEO.cyl, gunMat);
  barrel.scale.set(0.14, 1.0, 0.14);
  barrel.rotation.z = Math.PI / 2;
  barrel.position.set(0.85, 0.06, 0);
  gunGroup.add(barrel);

  const grip = new THREE.Mesh(GEO.box, gunMat);
  grip.scale.set(0.24, 0.52, 0.22);
  grip.position.set(-0.28, -0.35, 0);
  grip.rotation.z = 0.22;
  gunGroup.add(grip);

  gunGroup.position.y = 1.55;
  group.add(gunGroup);

  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sprite.scale.set(2.8, 1.2, 1);
  sprite.position.set(0, 3.15, 0.4);
  group.add(sprite);

  function updateHp(curHp) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#0c1622';
    ctx.strokeText(def.name, canvas.width / 2, 34);
    ctx.fillStyle = '#8ef5ff';
    ctx.fillText(def.name, canvas.width / 2, 34);

    ctx.font = '900 72px Impact, "Arial Black", sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeText(String(Math.max(0, Math.ceil(curHp))), canvas.width / 2, 98);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(Math.max(0, Math.ceil(curHp))), canvas.width / 2, 98);
    tex.needsUpdate = true;
  }
  updateHp(hp);

  group.userData = { updateHp, gunGroup, radius: 1.55 };
  return group;
}

export function createGoldContainerMesh(hp) {
  const group = new THREE.Group();
  const w = 4.3;
  const h = 2.6;
  const d = 2.8;

  // Ribbed golden shipping container (like the "6" gold container in the screenshot!)
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const frontMat = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.35, roughness: 0.45 });
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    [MAT.goldContainer, MAT.goldContainer, MAT.goldContainer, MAT.goldContainer, frontMat, MAT.goldContainer]
  );
  box.position.y = h * 0.5;
  group.add(box);

  // Glowing golden halo on top
  const halo = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.38, 24), MAT.goldGlowRing);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = h + 0.06;
  group.add(halo);

  // Spinning mini Gatling Auto-Turret preview on top!
  const turretPreview = createAutoTurretMesh();
  turretPreview.scale.setScalar(0.82);
  turretPreview.position.y = h + 0.1;
  group.add(turretPreview);

  function updateHp(curHp) {
    ctx.fillStyle = '#c99426';
    ctx.fillRect(0, 0, 512, 320);

    // Corrugated container ribs
    for (let x = 22; x < 490; x += 42) {
      ctx.fillStyle = 'rgba(255, 224, 128, 0.25)';
      ctx.fillRect(x, 18, 16, 284);
      ctx.fillStyle = 'rgba(92, 60, 10, 0.32)';
      ctx.fillRect(x + 16, 18, 12, 284);
    }

    ctx.strokeStyle = '#ffdf78';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 498, 306);

    ctx.font = '900 165px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 18;
    ctx.strokeStyle = '#291704';
    ctx.strokeText(String(Math.max(0, Math.ceil(curHp))), 256, 168);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(Math.max(0, Math.ceil(curHp))), 256, 168);
    tex.needsUpdate = true;
  }

  updateHp(hp);
  group.userData = { updateHp, turretPreview, width: w, depth: d };
  return group;
}

export function createAutoTurretMesh() {
  const group = new THREE.Group();

  const base = new THREE.Mesh(GEO.cyl, MAT.turretBody);
  base.scale.set(1.25, 0.45, 1.25);
  base.position.y = 0.22;
  group.add(base);

  const head = new THREE.Group();
  head.position.y = 0.85;

  const housing = new THREE.Mesh(GEO.box, MAT.turretBody);
  housing.scale.set(0.95, 0.65, 1.15);
  head.add(housing);

  const core = new THREE.Mesh(GEO.box, MAT.turretAccent);
  core.scale.set(0.55, 0.22, 1.18);
  core.position.y = 0.16;
  head.add(core);

  for (const sx of [-0.28, 0.28]) {
    const barrel = new THREE.Mesh(GEO.cyl, MAT.gunMetal);
    barrel.scale.set(0.16, 1.25, 0.16);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(sx, 0, -0.85);
    head.add(barrel);
  }

  const muzzle = new THREE.Mesh(GEO.cone, MAT.muzzleFlash);
  muzzle.scale.set(0.32, 0.75, 0.32);
  muzzle.rotation.x = -Math.PI / 2;
  muzzle.position.set(0, 0, -1.65);
  muzzle.visible = false;
  head.add(muzzle);

  group.add(head);
  group.userData = { head, muzzle, flashTimer: 0 };
  return group;
}

export function createRecruitOrbMesh() {
  const mesh = new THREE.Mesh(GEO.sphere, MAT.recruitOrb);
  mesh.scale.setScalar(0.68);
  mesh.position.y = 0.75;
  return mesh;
}

export function createFunnelBarrierMesh(width = 4.2, depth = 2.4) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(GEO.box, MAT.barrierConcrete);
  body.scale.set(width, 1.75, depth);
  body.position.y = 0.875;
  group.add(body);

  const cap = new THREE.Mesh(GEO.box, MAT.barrierTop);
  cap.scale.set(width + 0.1, 0.22, depth + 0.1);
  cap.position.y = 1.78;
  group.add(cap);

  group.userData = { width, depth };
  return group;
}

export function createTargetGiantMesh(hp, rewardWeaponName) {
  const group = new THREE.Group();

  // Heavy seated armored body blocking one lane (inspired by the Bullseye Target Giant!)
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe6d3bc, roughness: 0.75 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.8 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: 0x5c5b3e, roughness: 0.85 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xb83232, roughness: 0.6 });

  // Lower seated torso & legs
  const hips = new THREE.Mesh(GEO.box, shortsMat);
  hips.scale.set(4.1, 1.5, 2.6);
  hips.position.set(0, 0.85, 0);
  group.add(hips);

  const legL = new THREE.Mesh(GEO.box, shoeMat);
  legL.scale.set(1.15, 0.9, 1.5);
  legL.position.set(-1.35, 0.45, 1.35);
  group.add(legL);

  const legR = new THREE.Mesh(GEO.box, shoeMat);
  legR.scale.set(1.15, 0.9, 1.5);
  legR.position.set(1.35, 0.45, 1.35);
  group.add(legR);

  // Big round belly & chest
  const belly = new THREE.Mesh(GEO.sphere, bodyMat);
  belly.scale.set(3.8, 3.0, 2.8);
  belly.position.set(0, 2.35, 0.2);
  group.add(belly);

  const chest = new THREE.Mesh(GEO.box, shirtMat);
  chest.scale.set(4.1, 1.8, 2.4);
  chest.position.set(0, 3.85, -0.1);
  group.add(chest);

  // Head
  const head = new THREE.Mesh(GEO.sphere, bodyMat);
  head.scale.set(1.45, 1.55, 1.45);
  head.position.set(0, 5.45, 0);
  group.add(head);

  // Front Canvas plaque showing crisp Red/White Bullseye + Reward Weapon + Big Outlined HP!
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const frontPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.1, 4.3),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true })
  );
  frontPlane.position.set(0, 2.55, 1.65);
  group.add(frontPlane);

  function updateHp(curHp) {
    ctx.clearRect(0, 0, 512, 512);

    // Weapon reward banner at top
    ctx.fillStyle = 'rgba(14, 22, 36, 0.85)';
    ctx.beginPath();
    ctx.roundRect(56, 18, 400, 58, 16);
    ctx.fill();
    ctx.strokeStyle = '#ffd35c';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.font = '900 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe37a';
    ctx.fillText(`★ ${rewardWeaponName} MK-3`, 256, 48);

    // Red & white Bullseye target in center
    const cx = 256;
    const cy = 235;
    const rings = [
      { r: 128, c: '#d92121' },
      { r: 94, c: '#ffffff' },
      { r: 60, c: '#d92121' },
      { r: 28, c: '#ffffff' },
    ];
    for (const rg of rings) {
      ctx.beginPath();
      ctx.arc(cx, cy, rg.r, 0, Math.PI * 2);
      ctx.fillStyle = rg.c;
      ctx.fill();
    }

    // Giant bold outlined HP counter at bottom (1847-style!)
    ctx.font = '900 124px Impact, "Arial Black", sans-serif';
    ctx.lineWidth = 18;
    ctx.strokeStyle = '#140c0c';
    ctx.strokeText(String(Math.max(0, Math.ceil(curHp))), 256, 432);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(Math.max(0, Math.ceil(curHp))), 256, 432);

    tex.needsUpdate = true;
  }

  updateHp(hp);
  group.userData = { updateHp, width: 4.3, depth: 3.1 };
  return group;
}

export function createRailCardMesh(isJackpot, rewardLabel, hp) {
  const group = new THREE.Group();

  // Spinning brass gear pedestal underneath (Gun Run style!)
  const gear = new THREE.Mesh(GEO.cyl, MAT.brassGear);
  gear.scale.set(isJackpot ? 2.6 : 1.7, 0.35, isJackpot ? 2.6 : 1.7);
  gear.position.y = 0.22;
  group.add(gear);

  // Card plaque with bold +1 / +25 / +99 text + HP counter
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const cardMat = new THREE.MeshBasicMaterial({ map: tex });
  const sideMat = new THREE.MeshStandardMaterial({
    color: isJackpot ? 0xf5b72b : 0x1e90ff,
    roughness: 0.35,
    metalness: 0.25,
  });

  const w = isJackpot ? 2.35 : 1.55;
  const h = isJackpot ? 2.25 : 1.55;
  const card = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, 0.38),
    [sideMat, sideMat, sideMat, sideMat, cardMat, sideMat]
  );
  card.position.y = h * 0.5 + 0.42;
  group.add(card);

  function updateHp(curHp) {
    ctx.clearRect(0, 0, 256, 256);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    if (isJackpot) {
      grad.addColorStop(0, '#ffe45e');
      grad.addColorStop(1, '#e69500');
    } else {
      grad.addColorStop(0, '#36b8ff');
      grad.addColorStop(1, '#1264d8');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = isJackpot ? '#fff7c2' : '#b8f0ff';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 242, 242);

    ctx.font = '900 94px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#111';
    ctx.strokeText(rewardLabel, 128, 102);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(rewardLabel, 128, 102);

    ctx.font = '900 54px Impact, "Arial Black", sans-serif';
    ctx.lineWidth = 9;
    ctx.strokeText(String(Math.max(0, Math.ceil(curHp))), 128, 198);
    ctx.fillStyle = isJackpot ? '#fff2a6' : '#d6f5ff';
    ctx.fillText(String(Math.max(0, Math.ceil(curHp))), 128, 198);
    tex.needsUpdate = true;
  }

  updateHp(hp);
  group.userData = { updateHp, gear, radius: isJackpot ? 1.45 : 1.05 };
  return group;
}

export function createTelegraphMesh(x, width = 3.8) {
  const mat = new THREE.MeshBasicMaterial({
    color: 0xff2640,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, 65), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, 0.08, -14);
  return mesh;
}

export function createOrbitalBeamMesh() {
  const group = new THREE.Group();
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
  const outerMat = new THREE.MeshBasicMaterial({ color: 0x38e8ff, transparent: true, opacity: 0.45 });

  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 42, 14), coreMat);
  core.position.y = 21;
  group.add(core);

  const outer = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 42, 16), outerMat);
  outer.position.y = 21;
  group.add(outer);

  group.userData = { coreMat, outerMat };
  return group;
}

const BULLET_MAT_CACHE = new Map();

export function createBulletMesh(colorHex, size) {
  let mat = BULLET_MAT_CACHE.get(colorHex);
  if (!mat) {
    mat = new THREE.MeshBasicMaterial({ color: colorHex });
    BULLET_MAT_CACHE.set(colorHex, mat);
  }
  const mesh = new THREE.Mesh(GEO.box, mat);
  mesh.scale.set(size, size, size * 6.8);
  return mesh;
}

export function createParticleMesh(colorHex, size = 0.24) {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 });
  const mesh = new THREE.Mesh(GEO.box, mat);
  mesh.scale.setScalar(size);
  return mesh;
}

export function disposeDynamicTextures(root) {
  root.traverse((child) => {
    const mats = Array.isArray(child.material) ? child.material : child.material ? [child.material] : [];
    for (const m of mats) {
      if (m && m.map && m.map.isCanvasTexture) {
        m.map.dispose();
        m.dispose();
      }
    }
  });
}
