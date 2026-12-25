import * as THREE from 'three';
import { BRIDGE, WEAPONS } from './config.js';

// Shared geometries & materials for high FPS
const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
  sphere: new THREE.SphereGeometry(0.5, 12, 10),
  cone: new THREE.ConeGeometry(0.5, 1, 8),
  plane: new THREE.PlaneGeometry(1, 1),
};

const MAT = {
  soldierSuit: new THREE.MeshStandardMaterial({ color: 0x1e56e8, roughness: 0.55 }),
  soldierVest: new THREE.MeshStandardMaterial({ color: 0x9c8b4e, roughness: 0.7 }),
  soldierSkin: new THREE.MeshStandardMaterial({ color: 0x2d2420, roughness: 0.6 }),
  soldierHelmet: new THREE.MeshStandardMaterial({ color: 0x162447, roughness: 0.4 }),
  gunMetal: new THREE.MeshStandardMaterial({ color: 0x22262e, metalness: 0.6, roughness: 0.35 }),
  muzzleFlash: new THREE.MeshBasicMaterial({ color: 0xffc44d, transparent: true, opacity: 0.95 }),

  mechArmor: new THREE.MeshStandardMaterial({ color: 0xd9a85b, roughness: 0.45, metalness: 0.35 }),
  mechDark: new THREE.MeshStandardMaterial({ color: 0x3b332b, roughness: 0.5, metalness: 0.5 }),
  mechVisor: new THREE.MeshBasicMaterial({ color: 0x45e8ff }),

  zombieSkinA: new THREE.MeshStandardMaterial({ color: 0x7b9174, roughness: 0.8 }),
  zombieSkinB: new THREE.MeshStandardMaterial({ color: 0x8f8a78, roughness: 0.8 }),
  zombieClothesA: new THREE.MeshStandardMaterial({ color: 0x4b423b, roughness: 0.9 }),
  zombieClothesB: new THREE.MeshStandardMaterial({ color: 0x39454e, roughness: 0.9 }),
  zombieClothesC: new THREE.MeshStandardMaterial({ color: 0x5c3636, roughness: 0.9 }),
  bruteArmor: new THREE.MeshStandardMaterial({ color: 0x3a2a2e, roughness: 0.6, metalness: 0.3 }),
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
  dividerRed: new THREE.MeshStandardMaterial({ color: 0xc93b3b, roughness: 0.5 }),
  dividerYellow: new THREE.MeshStandardMaterial({ color: 0xe6b82e, roughness: 0.5 }),
};

function makeRoadTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Concrete bridge deck base
  ctx.fillStyle = '#9b968f';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle surface grain
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 132 + Math.floor(Math.random() * 38);
    ctx.fillStyle = `rgb(${v},${v - 4},${v - 9})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Expansion joint lines
  ctx.strokeStyle = 'rgba(50, 48, 45, 0.35)';
  ctx.lineWidth = 4;
  for (let y = 0; y < 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Subtle edge wear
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

  // Center dashed lane guide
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

export function createEnvironment(scene) {
  const envGroup = new THREE.Group();

  // Bridge deck
  const roadTex = makeRoadTexture();
  const deckGeo = new THREE.BoxGeometry(BRIDGE.WIDTH, 1.2, BRIDGE.LENGTH);
  const deckMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.88 });
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.set(0, -0.6, -BRIDGE.LENGTH * 0.5 + 30);
  deck.receiveShadow = true;
  envGroup.add(deck);

  // Side curbs & guardrails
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

  // Scrolling guardrail posts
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

  // Water plane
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

  // Distant hazy city skyline blocks on both sides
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

  scene.add(envGroup);

  return {
    update(dt, scrollSpeed) {
      roadTex.offset.y -= (scrollSpeed * dt) / 10.7;
      waterTex.offset.y -= (scrollSpeed * dt) / 28;
      for (const p of posts) {
        p.position.z += scrollSpeed * dt;
        if (p.position.z > 26) {
          p.position.z -= postCount * postSpacing;
        }
      }
    },
  };
}

export function createSoldierMesh() {
  const root = new THREE.Group();

  // Legs
  const leftLeg = new THREE.Mesh(GEO.box, MAT.soldierSuit);
  leftLeg.scale.set(0.24, 0.62, 0.26);
  leftLeg.position.set(-0.15, 0.31, 0);
  root.add(leftLeg);

  const rightLeg = new THREE.Mesh(GEO.box, MAT.soldierSuit);
  rightLeg.scale.set(0.24, 0.62, 0.26);
  rightLeg.position.set(0.15, 0.31, 0);
  root.add(rightLeg);

  // Torso + tactical vest
  const torso = new THREE.Mesh(GEO.box, MAT.soldierSuit);
  torso.scale.set(0.56, 0.64, 0.34);
  torso.position.set(0, 0.92, 0);
  root.add(torso);

  const vest = new THREE.Mesh(GEO.box, MAT.soldierVest);
  vest.scale.set(0.61, 0.48, 0.40);
  vest.position.set(0, 0.94, 0);
  root.add(vest);

  // Head + helmet
  const head = new THREE.Mesh(GEO.sphere, MAT.soldierSkin);
  head.scale.set(0.36, 0.38, 0.36);
  head.position.set(0, 1.42, 0);
  root.add(head);

  const helmet = new THREE.Mesh(GEO.sphere, MAT.soldierHelmet);
  helmet.scale.set(0.41, 0.28, 0.41);
  helmet.position.set(0, 1.50, 0);
  root.add(helmet);

  // Rifle pointing forward (-Z)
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

  root.userData = { leftLeg, rightLeg, muzzle, flashTimer: 0, phase: Math.random() * Math.PI * 2 };
  return root;
}

export function createMechMesh() {
  const root = new THREE.Group();

  // Heavy legs
  const leftLeg = new THREE.Mesh(GEO.box, MAT.mechArmor);
  leftLeg.scale.set(0.58, 1.25, 0.65);
  leftLeg.position.set(-0.58, 0.62, 0);
  root.add(leftLeg);

  const rightLeg = new THREE.Mesh(GEO.box, MAT.mechArmor);
  rightLeg.scale.set(0.58, 1.25, 0.65);
  rightLeg.position.set(0.58, 0.62, 0);
  root.add(rightLeg);

  // Pelvis & armored chassis
  const pelvis = new THREE.Mesh(GEO.box, MAT.mechDark);
  pelvis.scale.set(1.45, 0.45, 0.9);
  pelvis.position.set(0, 1.35, 0);
  root.add(pelvis);

  const body = new THREE.Mesh(GEO.box, MAT.mechArmor);
  body.scale.set(1.85, 1.4, 1.35);
  body.position.set(0, 2.2, 0);
  root.add(body);

  // Cockpit visor
  const visor = new THREE.Mesh(GEO.box, MAT.mechVisor);
  visor.scale.set(0.85, 0.36, 0.2);
  visor.position.set(0, 2.45, -0.66);
  root.add(visor);

  // Dual autocannons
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
  const scale = isBoss ? 3.1 : isBrute ? 1.55 : 0.92 + Math.random() * 0.16;

  const skinMat = isBoss ? MAT.bossSkin : Math.random() > 0.5 ? MAT.zombieSkinA : MAT.zombieSkinB;
  const clothesPool = [MAT.zombieClothesA, MAT.zombieClothesB, MAT.zombieClothesC];
  const clothesMat = isBoss
    ? MAT.bruteArmor
    : isBrute
    ? MAT.bruteArmor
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
  torso.scale.set(0.54, 0.66, 0.32);
  torso.position.set(0, 0.92, 0.04);
  torso.rotation.x = 0.15;
  root.add(torso);

  const head = new THREE.Mesh(GEO.sphere, skinMat);
  head.scale.set(0.38, 0.4, 0.38);
  head.position.set(0, 1.44, 0.08);
  root.add(head);

  // Outstretched zombie arms pointing toward player (+Z)
  const armL = new THREE.Mesh(GEO.box, skinMat);
  armL.scale.set(0.16, 0.16, 0.58);
  armL.position.set(-0.34, 1.05, 0.32);
  root.add(armL);

  const armR = new THREE.Mesh(GEO.box, skinMat);
  armR.scale.set(0.16, 0.16, 0.58);
  armR.position.set(0.34, 1.05, 0.32);
  root.add(armR);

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

// Dynamic label canvas helper for gates, crates, barrels
function drawGateCanvas(ctx, w, h, label, isPositive) {
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (isPositive) {
    grad.addColorStop(0, 'rgba(30, 144, 255, 0.85)');
    grad.addColorStop(1, 'rgba(0, 212, 255, 0.65)');
  } else {
    grad.addColorStop(0, 'rgba(235, 38, 38, 0.88)');
    grad.addColorStop(1, 'rgba(255, 115, 38, 0.70)');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = isPositive ? '#b8f2ff' : '#ffd2a8';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  ctx.font = '900 132px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#111111';
  ctx.strokeText(label, w / 2, h / 2 + 4);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, w / 2, h / 2 + 4);
}

export function createGateMesh(op, value) {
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

  function updateVisual(curOp, curVal) {
    const isPos = curOp === 'mul' || (curOp === 'add' && curVal >= 0);
    const label =
      curOp === 'mul'
        ? `×${curVal}`
        : curVal >= 0
        ? `+${curVal}`
        : `${curVal}`;
    drawGateCanvas(ctx, canvas.width, canvas.height, label, isPos);
    tex.needsUpdate = true;
    pillarMat.color.setHex(isPos ? 0x19a7ff : 0xe63946);
  }

  updateVisual(op, value);
  group.userData = { updateVisual, width: gateW, height: gateH };
  return group;
}

function drawMechCrateCanvas(ctx, w, h, hp) {
  // Sandstone textured block
  ctx.fillStyle = '#d9b56c';
  ctx.fillRect(0, 0, w, h);

  // Rocky mottling
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(170,125,52,0.22)' : 'rgba(250,232,175,0.2)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 6 + Math.random() * 14, 6 + Math.random() * 14);
  }

  // Stylized Mech silhouette emblem
  ctx.save();
  ctx.translate(w / 2, h * 0.42);
  ctx.fillStyle = '#e8c47a';
  ctx.strokeStyle = '#332211';
  ctx.lineWidth = 8;

  // Mech torso
  ctx.fillRect(-56, -75, 112, 92);
  ctx.strokeRect(-56, -75, 112, 92);
  // Cockpit
  ctx.fillStyle = '#3a2b1a';
  ctx.fillRect(-26, -55, 52, 42);
  // Arms/cannons
  ctx.fillStyle = '#c99b4a';
  ctx.fillRect(-94, -60, 32, 85);
  ctx.strokeRect(-94, -60, 32, 85);
  ctx.fillRect(62, -60, 32, 85);
  ctx.strokeRect(62, -60, 32, 85);
  // Legs
  ctx.fillRect(-50, 22, 36, 78);
  ctx.strokeRect(-50, 22, 36, 78);
  ctx.fillRect(14, 22, 36, 78);
  ctx.strokeRect(14, 22, 36, 78);
  ctx.restore();

  // Huge outlined HP number at bottom (like 984 in screenshot)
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

function drawBadgeCanvas(ctx, w, h, text, bgColor = 'rgba(0,0,0,0.45)') {
  ctx.clearRect(0, 0, w, h);
  if (bgColor) {
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(12, 16, w - 24, h - 32, 24);
    ctx.fill();
  }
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

  // Floating HP label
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
    drawBadgeCanvas(ctx, canvas.width, canvas.height, String(Math.max(0, Math.ceil(curHp))), null);
    tex.needsUpdate = true;
  }
  updateHp(hp);

  group.userData = { updateHp, radius: 1.35 };
  return group;
}

export function createWeaponBubbleMesh(weaponId, hp) {
  const group = new THREE.Group();
  const def = WEAPONS[weaponId] || WEAPONS.smg;

  // Translucent blue bubble sphere
  const orb = new THREE.Mesh(GEO.sphere, MAT.bubbleShell);
  orb.scale.setScalar(2.65);
  orb.position.y = 1.55;
  group.add(orb);

  // Glowing 3D weapon silhouette inside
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

  // HP + Weapon tag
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

export function createLaneDividerMesh() {
  const group = new THREE.Group();
  const base = new THREE.Mesh(GEO.box, MAT.dividerRed);
  base.scale.set(0.45, 1.3, 0.85);
  base.position.y = 0.65;
  group.add(base);

  const stripe = new THREE.Mesh(GEO.box, MAT.dividerYellow);
  stripe.scale.set(0.48, 0.25, 0.88);
  stripe.position.y = 0.95;
  group.add(stripe);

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
  mesh.scale.set(size, size, size * 4.2);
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
