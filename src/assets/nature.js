import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { getHeightAt, getRiverCenterX, WATER_LEVEL } from '../world/terrain.js';
import { createHumanNPCMesh } from './npcs.js';
import { persistSaveState } from '../world/saveState.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createRiverBridgeAndForest(scene, texLib, physics, env, landmarks, interactables, saveState, onProgressChange) {
  const group = new THREE.Group();
  group.name = 'RiverAndElvenForest';
  const r = seeded(9091);

  // 1. Flowing Reflective River (Real-time Reflector + Translucent Flowing Ripple Surface)
  const riverGeo = new THREE.PlaneGeometry(52, 820, 24, 140);
  riverGeo.rotateX(-Math.PI / 2);
  const rPos = riverGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const lx = rPos.getX(i);
    const lz = rPos.getZ(i);
    rPos.setX(i, lx + getRiverCenterX(lz));
  }
  riverGeo.computeVertexNormals();

  // Planar Reflector at water level
  const reflector = new Reflector(new THREE.PlaneGeometry(90, 820), {
    clipBias: 0.003,
    textureWidth: 512,
    textureHeight: 512,
    color: 0x5c89a8,
  });
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.set(148, WATER_LEVEL, 0);
  reflector.userData.noCameraClip = true;
  group.add(reflector);

  const waterMat = new THREE.MeshStandardMaterial({
    color: '#2d7fa8',
    normalMap: texLib.waterNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.12,
    metalness: 0.35,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const waterMesh = new THREE.Mesh(riverGeo, waterMat);
  waterMesh.position.y = WATER_LEVEL + 0.02;
  waterMesh.receiveShadow = true;
  waterMesh.renderOrder = 1;
  waterMesh.userData.noCameraClip = true;
  group.add(waterMesh);

  const origReflectorBeforeRender = reflector.onBeforeRender;
  reflector.onBeforeRender = function (...args) {
    waterMesh.visible = false;
    origReflectorBeforeRender.apply(this, args);
    waterMesh.visible = true;
  };

  // 2. Arched Stone Bridge at z = 0 (x: 124..172)
  const bridgeGroup = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: texLib.castleStone,
    normalMap: texLib.castleStoneNormal,
    roughness: 0.85,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: texLib.wood,
    normalMap: texLib.woodNormal,
    roughness: 0.78,
  });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: '#ffe3a8',
    emissive: '#ffaa44',
    emissiveIntensity: 0.75,
  });

  const bxStart = 124;
  const bxEnd = 172;
  const bridgeLen = bxEnd - bxStart;
  const bridgeDeckY = (x) => {
    const t = (x - bxStart) / bridgeLen;
    if (t < 0 || t > 1) return 2.1;
    return 2.1 + Math.sin(t * Math.PI) * 2.4;
  };

  // Build arched stone segments
  const segCount = 24;
  const segW = bridgeLen / segCount;
  for (let i = 0; i < segCount; i++) {
    const sx = bxStart + (i + 0.5) * segW;
    const sy = bridgeDeckY(sx);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(segW + 0.25, 0.65, 7.6), stoneMat);
    slab.position.set(sx, sy - 0.32, 0);
    slab.castShadow = true;
    slab.receiveShadow = true;
    bridgeGroup.add(slab);

    // Side stone parapets
    for (const sz of [-3.6, 3.6]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(segW + 0.15, 1.05, 0.5), stoneMat);
      wall.position.set(sx, sy + 0.5, sz);
      wall.castShadow = true;
      bridgeGroup.add(wall);
    }
  }
  // Bridge stone piers into riverbed
  for (const px of [136, 160]) {
    for (const pz of [-3.4, 3.4]) {
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 7.5, 10), stoneMat);
      pier.position.set(px, 0.2, pz);
      pier.castShadow = true;
      bridgeGroup.add(pier);
    }
  }
  // Bridge lanterns
  for (const lx of [126, 148, 170]) {
    for (const lz of [-3.6, 3.6]) {
      const ly = bridgeDeckY(lx);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 2.2, 8), stoneMat);
      post.position.set(lx, ly + 1.5, lz);
      bridgeGroup.add(post);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), lanternGlowMat);
      lamp.position.set(lx, ly + 2.7, lz);
      bridgeGroup.add(lamp);
      const pt = new THREE.PointLight('#ffaa4a', 0, 15, 1.7);
      pt.position.set(lx, ly + 2.7, lz);
      bridgeGroup.add(pt);
      env.registerNightLight(pt, 2.0);
    }
  }
  group.add(bridgeGroup);

  // Walkable bridge floor & side parapet colliders
  physics.addFloor(bxStart - 1, bxEnd + 1, -3.4, 3.4, bridgeDeckY);
  physics.addBox(bxStart, 0, -4.1, bxEnd, 8, -3.35);
  physics.addBox(bxStart, 0, 3.35, bxEnd, 8, 4.1);
  landmarks.push({ x: 148, z: 0, color: '#a8b5c4', size: 6 });

  // Fishing Spot on Silverbrook Bridge (rod + bucket + bobber)
  const fishSpotY = bridgeDeckY(148);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.36, 10), woodMat);
  bucket.position.set(148, fishSpotY + 0.18, -2.85);
  bucket.castShadow = true;
  bridgeGroup.add(bucket);

  const rodGroup = new THREE.Group();
  const rodShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 2.8, 8), woodMat);
  rodShaft.rotation.x = -0.95;
  rodShaft.position.set(0, 0.9, -1.1);
  const bobber = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#ff4b4b', emissive: '#a81c1c', emissiveIntensity: 0.4 })
  );
  bobber.position.set(0, -fishSpotY - 0.8 + WATER_LEVEL + 0.08, -3.6);
  rodGroup.add(rodShaft, bobber);
  rodGroup.position.set(148, fishSpotY + 0.8, -2.6);
  rodGroup.visible = false;
  bridgeGroup.add(rodGroup);

  const fishSpotPos = new THREE.Vector3(148, fishSpotY, -2.6);
  let fishingTimer = 0;
  let activeFishing = null;
  interactables.push({
    pos: fishSpotPos,
    radius: 3.6,
    label: 'Fish from Bridge (E / F)',
    onInteract: (player, hud) => {
      if (fishingTimer > 0) return;
      fishingTimer = 1.2;
      rodGroup.visible = true;
      player.petTimer = 1.2;
      const catches = ['Silverbrook Trout', 'Golden River Carp', 'Starlight Salmon'];
      const caught = catches[Math.floor(Math.random() * catches.length)];
      activeFishing = { player, hud, caught };
    },
  });

  // Dirt/cobble path from town road (x=100) to bridge (124) and into forest (245)
  const eastRoad1 = new THREE.Mesh(new THREE.BoxGeometry(28, 0.1, 7), stoneMat);
  eastRoad1.position.set(112, 2.02, 0);
  eastRoad1.receiveShadow = true;
  group.add(eastRoad1);

  const dirtMat = new THREE.MeshStandardMaterial({
    map: texLib.dirt,
    normalMap: texLib.dirtNormal,
    roughness: 0.9,
  });
  const forestPath = new THREE.Mesh(new THREE.BoxGeometry(76, 0.12, 6.5), dirtMat);
  forestPath.position.set(208, 2.55, 6);
  forestPath.rotation.y = -0.14;
  forestPath.receiveShadow = true;
  group.add(forestPath);

  // Coordinates kept clear of tree trunks (herbs & rumor gems)
  const herbCoords = [
    [198, -14], [212, 24], [228, -42], [255, -18], [268, 42],
    [234, 46], [286, -12], [292, 28], [206, -54], [262, -62],
  ];
  const rumorDefs = [
    {
      id: 'rumor_moonpetal',
      title: 'Rumor: The Moonpetal Bloom',
      reward: 'Moonpetal Brooch',
      gold: 60,
      x: 295,
      z: -48,
      color: '#b894ff',
    },
    {
      id: 'rumor_goblet',
      title: 'Rumor: Sunken Silver Goblet',
      reward: 'Silverleaf Goblet',
      gold: 70,
      x: 180,
      z: 30,
      color: '#7ee8ff',
    },
  ];

  // 3. Dense Sunlit Elven Forest (Instanced Trunks + Multi-layered Canopies + Sunbeams + Ferns)
  const treeSpots = [];
  for (let i = 0; i < 420 && treeSpots.length < 185; i++) {
    const tx = 178 + r() * 185;
    const tz = (r() - 0.5) * 320;
    // Keep clear of main path, Whispering Leaf Café (245, 18), Elven homes, herbs & rumor gems
    if (Math.hypot(tx - 245, tz - 18) < 22) continue;
    if (Math.hypot(tx - 215, tz + 36) < 12) continue;
    if (Math.hypot(tx - 282, tz + 28) < 12) continue;
    if (Math.hypot(tx - 275, tz - 56) < 12) continue;
    if (Math.abs(tz) < 9 && tx < 245) continue;
    if (herbCoords.some(([hx, hz]) => Math.hypot(tx - hx, tz - hz) < 3.5)) continue;
    if (rumorDefs.some((rd) => Math.hypot(tx - rd.x, tz - rd.z) < 3.5)) continue;
    treeSpots.push({ x: tx, y: getHeightAt(tx, tz), z: tz, scale: 0.85 + r() * 0.75, rot: r() * Math.PI * 2 });
  }

  const barkMat = new THREE.MeshStandardMaterial({
    map: texLib.bark,
    normalMap: texLib.barkNormal,
    roughness: 0.9,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    map: texLib.foliage,
    roughness: 0.82,
  });

  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.65, 9.5, 8);
  trunkGeo.translate(0, 4.75, 0);
  const trunkInst = new THREE.InstancedMesh(trunkGeo, barkMat, treeSpots.length);
  trunkInst.castShadow = true;
  trunkInst.receiveShadow = true;

  const crownGeo = new THREE.DodecahedronGeometry(3.4, 1);
  const crownInst = new THREE.InstancedMesh(crownGeo, canopyMat, treeSpots.length * 3);
  crownInst.castShadow = true;
  crownInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const crownColor = new THREE.Color();
  treeSpots.forEach((t, idx) => {
    dummy.position.set(t.x, t.y - 0.3, t.z);
    dummy.rotation.set(0, t.rot, 0);
    dummy.scale.set(t.scale, t.scale, t.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    // 3 foliage clusters per tree for lush painterly silhouettes
    const offsets = [
      [0, 9.8, 0, 1.15],
      [1.7, 8.3, 1.2, 0.85],
      [-1.5, 8.6, -1.3, 0.9],
    ];
    offsets.forEach(([ox, oy, oz, cs], cIdx) => {
      dummy.position.set(t.x + ox * t.scale, t.y + oy * t.scale, t.z + oz * t.scale);
      dummy.scale.set(t.scale * cs, t.scale * cs * 0.82, t.scale * cs);
      dummy.updateMatrix();
      const ci = idx * 3 + cIdx;
      crownInst.setMatrixAt(ci, dummy.matrix);
      crownColor.setHSL(0.28 + (r() - 0.5) * 0.05, 0.52, 0.34 + r() * 0.14);
      crownInst.setColorAt(ci, crownColor);
    });

    // Trunk collider
    physics.addBox(t.x - 0.5 * t.scale, t.y, t.z - 0.5 * t.scale, t.x + 0.5 * t.scale, t.y + 6, t.z + 0.5 * t.scale);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  group.add(trunkInst, crownInst);

  // Sunlit Canopy God-Ray Light Shafts
  const rayMat = new THREE.MeshBasicMaterial({
    color: '#ffe9a8',
    transparent: true,
    opacity: 0.09,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const sunRays = [];
  for (let i = 0; i < 18; i++) {
    const rx = 195 + r() * 140;
    const rz = (r() - 0.5) * 200;
    const ry = getHeightAt(rx, rz);
    const ray = new THREE.Mesh(new THREE.ConeGeometry(4.2, 26, 12, 1, true), rayMat);
    ray.position.set(rx, ry + 11, rz);
    ray.rotation.z = -0.28;
    ray.rotation.x = 0.18;
    ray.userData.noCameraClip = true;
    group.add(ray);
    sunRays.push(ray);
  }

  // Gatherable Forest Herbs (10 glowing herb clusters in Silverleaf Woods)
  const herbLeafMat = new THREE.MeshStandardMaterial({ color: '#45a858', roughness: 0.7 });
  const herbFlowerMat = new THREE.MeshStandardMaterial({ color: '#9cf7d8', emissive: '#3cf0b8', emissiveIntensity: 0.7 });
  const herbNodes = herbCoords.map(([hx, hz]) => {
    const hy = getHeightAt(hx, hz);
    const hg = new THREE.Group();
    hg.position.set(hx, hy, hz);
    for (let k = 0; k < 5; k++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.45, 5), herbLeafMat);
      leaf.position.set(Math.cos(k * 1.25) * 0.16, 0.18, Math.sin(k * 1.25) * 0.16);
      leaf.rotation.z = Math.cos(k * 1.25) * 0.45;
      hg.add(leaf);
    }
    const bud = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), herbFlowerMat);
    bud.position.y = 0.42;
    hg.add(bud);
    group.add(hg);

    const hItem = {
      pos: hg.position,
      radius: 2.6,
      label: 'Gather Forest Herb',
      active: true,
      respawn: 0,
      onInteract: (_player, hud) => {
        if (!hItem.active) return;
        hItem.active = false;
        hItem.respawn = 20;
        hg.visible = false;
        saveState.inventory.herbs += 1;
        persistSaveState(saveState);
        if (onProgressChange) onProgressChange();
        hud.openDialogue('Herbalism', 'Silverleaf Woods', `You gathered a fragrant Moonleaf Herb! (Herbs: ${saveState.inventory.herbs})`);
      },
    };
    interactables.push(hItem);
    return { hg, hItem };
  });

  // Instanced Forest Ferns & Glowing Mushrooms
  const fernGeo = new THREE.ConeGeometry(0.65, 0.75, 5);
  fernGeo.scale(1.2, 0.6, 1.2);
  const fernMat = new THREE.MeshStandardMaterial({ color: '#3b823f', roughness: 0.85 });
  const fernInst = new THREE.InstancedMesh(fernGeo, fernMat, 320);
  for (let i = 0; i < 320; i++) {
    const fx = 180 + r() * 170;
    const fz = (r() - 0.5) * 260;
    dummy.position.set(fx, getHeightAt(fx, fz) + 0.2, fz);
    dummy.rotation.set(0, r() * Math.PI * 2, 0);
    const s = 0.7 + r() * 0.9;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    fernInst.setMatrixAt(i, dummy.matrix);
  }
  fernInst.instanceMatrix.needsUpdate = true;
  group.add(fernInst);

  // 4. Enterable Elven Homes (3 Curved-Timber Leaf-Roof Cottages)
  const elvenRoofMat = new THREE.MeshStandardMaterial({
    map: texLib.roofMoss,
    normalMap: texLib.roofMossNormal,
    roughness: 0.8,
  });
  const elvenPlasterMat = new THREE.MeshStandardMaterial({ color: '#e6edd8', roughness: 0.82 });
  const elvenHomes = [
    { x: 215, z: -36, rot: 0.2 },
    { x: 282, z: -28, rot: -0.5 },
    { x: 275, z: 56, rot: Math.PI * 0.85 },
  ];
  for (const eh of elvenHomes) {
    const ey = getHeightAt(eh.x, eh.z);
    const eg = new THREE.Group();
    eg.position.set(eh.x, ey, eh.z);
    eg.rotation.y = eh.rot;

    const floor = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.25, 16), woodMat);
    floor.position.y = 0.12;
    floor.receiveShadow = true;
    eg.add(floor);
    physics.addFloor(eh.x - 4, eh.x + 4, eh.z - 4, eh.z + 4, ey + 0.25);

    // Curved open-front walls
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 3.8, 3.4, 16, 1, true, Math.PI * 0.18, Math.PI * 1.64),
      elvenPlasterMat
    );
    wall.material.side = THREE.DoubleSide;
    wall.position.y = 1.9;
    wall.castShadow = true;
    eg.add(wall);
    // Back/side rotated colliders leaving front opening aligned with eh.rot
    const c = Math.cos(eh.rot);
    const s = Math.sin(eh.rot);
    const addElvenWall = (lx, lz, w, d) => {
      const wx = eh.x + lx * c + lz * s;
      const wz = eh.z - lx * s + lz * c;
      physics.addOrientedBox(wx, ey, wz, w, 3.6, d, eh.rot);
    };
    addElvenWall(0, -3.1, 7.2, 1.0);
    addElvenWall(-3.35, -0.6, 0.9, 5.6);
    addElvenWall(3.35, -0.6, 0.9, 5.6);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 3.2, 16), elvenRoofMat);
    roof.position.y = 5.0;
    roof.castShadow = true;
    eg.add(roof);

    // Elven table & bed inside
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.7, 0.85, 10), woodMat);
    tbl.position.set(-1.1, 0.65, -0.5);
    eg.add(tbl);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 2.0), woodMat);
    bed.position.set(1.4, 0.45, -1.0);
    eg.add(bed);

    const eLight = new THREE.PointLight('#9ef7c0', 0.65, 10, 1.5);
    eLight.position.set(0, 2.7, 0);
    eg.add(eLight);
    env.registerNightLight(eLight, 1.4);

    group.add(eg);
    landmarks.push({ x: eh.x, z: eh.z, color: '#69c98a', size: 4 });
  }

  // 5. The Whispering Leaf — Richly Decorated Elven Pub & Café (245, 18)
  const cafeX = 245;
  const cafeZ = 18;
  const cafeY = getHeightAt(cafeX, cafeZ);
  const cafe = new THREE.Group();
  cafe.position.set(cafeX, cafeY, cafeZ);

  const cafeFloor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.3, 14), woodMat);
  cafeFloor.position.y = 0.15;
  cafeFloor.receiveShadow = true;
  cafe.add(cafeFloor);
  physics.addFloor(cafeX - 8, cafeX + 8, cafeZ - 7, cafeZ + 7, cafeY + 0.3);

  // Timber pillars & leaf-canopy roof (open airy sides)
  for (const px of [-7.4, 0, 7.4]) {
    for (const pz of [-6.4, 6.4]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 4.4, 10), barkMat);
      col.position.set(px, 2.4, pz);
      col.castShadow = true;
      cafe.add(col);
    }
  }
  const cafeRoof = new THREE.Mesh(new THREE.ConeGeometry(12.2, 4.0, 6), elvenRoofMat);
  cafeRoof.position.y = 6.4;
  cafeRoof.castShadow = true;
  cafe.add(cafeRoof);

  // Bar Counter at back of café
  const bar = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.15, 1.1), woodMat);
  bar.position.set(0, 0.88, -4.4);
  bar.castShadow = true;
  cafe.add(bar);
  physics.addBox(cafeX - 3.6, cafeY, cafeZ - 5.0, cafeX + 3.6, cafeY + 1.5, cafeZ - 3.8);

  // Glowing Elixir Bottles & Oak Barrels
  const bottleColors = ['#5ef2b8', '#ff82b8', '#ffd166', '#6ec4ff'];
  for (let i = 0; i < 10; i++) {
    const bMat = new THREE.MeshStandardMaterial({
      color: bottleColors[i % bottleColors.length],
      emissive: bottleColors[i % bottleColors.length],
      emissiveIntensity: 0.45,
      roughness: 0.2,
    });
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.38, 8), bMat);
    bottle.position.set(-2.7 + i * 0.6, 1.64, -4.4);
    cafe.add(bottle);
  }
  for (const bx of [-5.2, 5.2]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.25, 12), woodMat);
    barrel.position.set(bx, 0.92, -4.8);
    barrel.castShadow = true;
    cafe.add(barrel);
  }

  // Café Tables, Sittable Stools & Hanging Fairy Lanterns
  for (const [tx, tz, sitLabel] of [
    [-4.2, 1.5, 'Sit with Sylvia'],
    [4.2, 1.5, 'Sit with Thalion'],
    [0, 3.8, 'Sit at Café Table'],
  ]) {
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.85, 0.9, 12), woodMat);
    tbl.position.set(tx, 0.75, tz);
    tbl.castShadow = true;
    cafe.add(tbl);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), lanternGlowMat);
    lantern.position.set(tx, 3.6, tz);
    cafe.add(lantern);

    // Carved wooden stool beside each table
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.56, 10), woodMat);
    stool.position.set(tx, 0.58, tz - 1.35);
    stool.castShadow = true;
    cafe.add(stool);

    interactables.push({
      pos: new THREE.Vector3(cafeX + tx, cafeY + 0.3, cafeZ + tz - 1.35),
      radius: 2.4,
      label: sitLabel,
      onInteract: (player) => {
        player.sit = true;
        player.crouch = false;
        player.lieDown = false;
        player.sitTarget = { pos: new THREE.Vector3(cafeX + tx, cafeY + 0.35, cafeZ + tz - 1.35), yaw: 0 };
      },
    });
  }

  // Served Drink Mug on the Bar (appears when ordered)
  const servedMug = new THREE.Group();
  const mugCup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.22, 10), woodMat);
  const mugGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.05, 10),
    new THREE.MeshStandardMaterial({ color: '#7ef7d4', emissive: '#3cf0b8', emissiveIntensity: 0.9 })
  );
  mugGlow.position.y = 0.1;
  servedMug.add(mugCup, mugGlow);
  servedMug.position.set(0, 1.56, -4.1);
  servedMug.visible = false;
  cafe.add(servedMug);

  // Rumor Quests (unlocked by pub rumors!)
  const rumorMeshes = rumorDefs.map((rd) => {
    const rg = new THREE.Group();
    const ry = Math.max(WATER_LEVEL + 0.45, getHeightAt(rd.x, rd.z) + 0.45);
    rg.position.set(rd.x, ry, rd.z);
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({ color: rd.color, emissive: rd.color, emissiveIntensity: 0.75, roughness: 0.2 })
    );
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.36, 0.44, 20),
      new THREE.MeshBasicMaterial({ color: rd.color, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.22;
    rg.add(gem, ring);
    const done = saveState?.quests?.completed?.includes(rd.title);
    const unlocked = saveState?.quests?.rumors?.includes(rd.id);
    rg.visible = Boolean(unlocked && !done);
    scene.add(rg);

    const item = {
      pos: rg.position,
      radius: 2.8,
      label: `Claim ${rd.reward}`,
      active: rg.visible,
      onInteract: (_player, hud) => {
        if (!item.active) return;
        rg.visible = false;
        item.active = false;
        saveState.gold += rd.gold;
        if (!saveState.quests.completed.includes(rd.title)) saveState.quests.completed.push(rd.title);
        if (!saveState.inventory.keepsakes.includes(rd.reward)) saveState.inventory.keepsakes.push(rd.reward);
        persistSaveState(saveState);
        if (onProgressChange) onProgressChange();
        hud.openDialogue('Rumor Quest Complete!', rd.title, `You recovered the ${rd.reward} (+${rd.gold}g)!`);
      },
    };
    interactables.push(item);
    return { rd, rg, item, baseY: ry };
  });
  const cafeLight = new THREE.PointLight('#ffcf86', 1.8, 22, 1.4);
  cafeLight.position.set(0, 3.5, 0);
  cafe.add(cafeLight);
  env.registerNightLight(cafeLight, 1.8);

  // Cooking Cauldron at The Whispering Leaf Café
  const cauldron = new THREE.Group();
  cauldron.position.set(cafeX - 6.2, cafeY + 0.3, cafeZ - 2.5);
  const potMat = new THREE.MeshStandardMaterial({ color: '#2b3038', roughness: 0.45, metalness: 0.7 });
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10, 0, Math.PI * 2, Math.PI * 0.25, Math.PI * 0.75), potMat);
  pot.position.y = 0.55;
  const soup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.08, 12),
    new THREE.MeshStandardMaterial({ color: '#f5b342', emissive: '#a85a12', emissiveIntensity: 0.6 })
  );
  soup.position.y = 0.62;
  cauldron.add(pot, soup);
  group.add(cauldron);
  physics.addBox(cafeX - 6.2 - 0.65, cafeY + 0.3, cafeZ - 2.5 - 0.65, cafeX - 6.2 + 0.65, cafeY + 1.4, cafeZ - 2.5 + 0.65);

  interactables.push({
    pos: cauldron.position,
    radius: 2.8,
    label: 'Cook Fish & Herbs',
    onInteract: (_player, hud) => {
      const fish = saveState.inventory.fish || 0;
      const herbs = saveState.inventory.herbs || 0;
      if (fish > 0 && herbs > 0) {
        saveState.inventory.fish -= 1;
        saveState.inventory.herbs -= 1;
        const dish = 'Herb-Roasted River Trout';
        saveState.inventory.dishes.push(dish);
        saveState.gold += 35;
        persistSaveState(saveState);
        if (onProgressChange) onProgressChange();
        hud.openDialogue('Cooking Complete!', 'Elven Hearth', `You cooked ${dish}! (+35g, Dishes: ${saveState.inventory.dishes.length})`);
      } else if (fish > 0) {
        saveState.inventory.fish -= 1;
        saveState.inventory.dishes.push('Grilled River Fish');
        saveState.gold += 20;
        persistSaveState(saveState);
        if (onProgressChange) onProgressChange();
        hud.openDialogue('Cooking Complete!', 'Elven Hearth', 'You cooked Grilled River Fish! (+20g)');
      } else if (herbs > 0) {
        saveState.inventory.herbs -= 1;
        saveState.inventory.dishes.push('Warm Moonleaf Broth');
        saveState.gold += 15;
        persistSaveState(saveState);
        if (onProgressChange) onProgressChange();
        hud.openDialogue('Cooking Complete!', 'Elven Hearth', 'You brewed Warm Moonleaf Broth! (+15g)');
      } else {
        hud.openDialogue('Cooking Cauldron', 'Elven Hearth', 'Catch fish from Silverbrook Bridge or gather herbs in Silverleaf Woods to cook a meal!');
      }
    },
  });

  // Elven Cloak Wardrobe Chest inside The Whispering Leaf
  const elvenChest = new THREE.Group();
  elvenChest.position.set(cafeX + 6.0, cafeY + 0.3, cafeZ - 2.5);
  const ecBox = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.65, 0.7), woodMat);
  ecBox.position.y = 0.32;
  const ecGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), herbFlowerMat);
  ecGem.position.y = 0.78;
  elvenChest.add(ecBox, ecGem);
  group.add(elvenChest);

  interactables.push({
    pos: elvenChest.position,
    radius: 2.8,
    label: 'Claim Elven Cloak Outfit',
    onInteract: (_player, hud) => {
      if (!saveState.outfits.unlocked.includes('elven')) {
        saveState.outfits.unlocked.push('elven');
      }
      saveState.outfits.equipped = 'elven';
      persistSaveState(saveState);
      if (onProgressChange) onProgressChange();
      hud.openDialogue('Elven Tailor Chest', 'Outfit Unlocked!', 'You unlocked and equipped the Elven Cloak! Press (O) anytime to open your Wardrobe.');
    },
  });

  group.add(cafe);
  landmarks.push({ x: cafeX, z: cafeZ, color: '#5ce09e', size: 6 });

  // 6. Five Distinct Elf Characters (including the Bartender!)
  // They smile, gesture, and REMOVE THEIR HATS when greeted!
  const elfDefs = [
    {
      name: 'Master Lirien',
      role: 'Elven Bartender',
      line: 'Welcome to The Whispering Leaf, Jhanku! Have a mug of starlight nectar on the house.',
      x: cafeX,
      z: cafeZ - 5.6,
      rot: 0,
      tunic: '#235c47',
      hair: '#f2e4b8',
      hat: '#3a7a5c',
    },
    {
      name: 'Sylvia',
      role: 'Elven Herbalist',
      line: 'The ancient oaks sing softly when the sun filters through their leaves.',
      x: cafeX - 3.6,
      z: cafeZ + 2.6,
      rot: 0.7,
      tunic: '#356b7d',
      hair: '#d98a4e',
      hat: '#2d5a68',
    },
    {
      name: 'Thalion',
      role: 'Elven Bard',
      line: 'I am composing a ballad of your journey from Oakhaven to Dragon’s Peak!',
      x: cafeX + 3.6,
      z: cafeZ + 2.6,
      rot: -0.8,
      tunic: '#6e3b6e',
      hair: '#e6ebf5',
      hat: '#522a54',
    },
    {
      name: 'Aeliana',
      role: 'Elven Ranger',
      line: 'Beyond the river lies the Grand Citadel. Its high spire overlooks the entire realm.',
      x: 218,
      z: -29,
      rot: 0.4,
      tunic: '#4a6b35',
      hair: '#5c3424',
      hat: '#375225',
    },
    {
      name: 'Faelar',
      role: 'Elven Stargazer',
      line: 'When night falls, our forest lanterns awaken like fallen stars.',
      x: 274,
      z: -22,
      rot: -0.5,
      tunic: '#2c4678',
      hair: '#f7f2dc',
      hat: '#1f335c',
    },
  ];

  const elves = elfDefs.map((ed) => {
    const rig = createHumanNPCMesh({
      tunicColor: ed.tunic,
      skirtColor: '#242b29',
      hairColor: ed.hair,
      hatColor: ed.hat,
      isElf: true,
      hasApron: ed.role === 'Elven Bartender',
    });
    const ey = Math.max(getHeightAt(ed.x, ed.z), Math.hypot(ed.x - cafeX, ed.z - cafeZ) < 8 ? cafeY + 0.3 : 0);
    rig.root.position.set(ed.x, ey, ed.z);
    rig.root.rotation.y = ed.rot;
    group.add(rig.root);

    const elf = {
      rig,
      greetTimer: 0,
      phase: Math.random() * 6,
    };

    interactables.push({
      pos: rig.root.position,
      radius: 3.1,
      label: ed.role === 'Elven Bartender' ? `Order Drink / Talk to ${ed.name}` : `Greet ${ed.name}`,
      onInteract: (player, hud) => {
        elf.greetTimer = 4.0;
        const dx = player.pos.x - rig.root.position.x;
        const dz = player.pos.z - rig.root.position.z;
        rig.root.rotation.y = Math.atan2(dx, dz);

        if (ed.role === 'Elven Bartender') {
          const rId = 'rumor_moonpetal';
          const unlocked = Boolean(saveState?.quests?.rumors?.includes(rId));
          hud.openDialogue(
            ed.name,
            ed.role,
            unlocked
              ? ed.line
              : `${ed.line} Order a mug of Starlight Nectar and I will share a local rumor with you!`,
            null,
            {
              label: 'Order Starlight Nectar (Free)',
              onClick: () => {
                servedMug.visible = true;
                if (!saveState.quests) saveState.quests = {};
                if (!Array.isArray(saveState.quests.rumors)) saveState.quests.rumors = [];
                const newlyUnlocked = !saveState.quests.rumors.includes(rId);
                if (newlyUnlocked) {
                  saveState.quests.rumors.push(rId);
                  rumorMeshes[0].rg.visible = true;
                  rumorMeshes[0].item.active = true;
                  persistSaveState(saveState);
                  if (onProgressChange) onProgressChange();
                }
                hud.openDialogue(
                  ed.name,
                  'Elven Bartender · Drink Served',
                  newlyUnlocked
                    ? 'Master Lirien slides a glowing mug of Starlight Nectar across the oak bar. "Word has it a rare Moonpetal Bloom just sprouted northeast in Silverleaf Woods!" New quest rumor added to your Journal (J)!'
                    : 'Master Lirien slides a fresh glowing mug of Starlight Nectar across the oak bar. "Enjoy your drink, Jhanku!"'
                );
              },
            }
          );
          return;
        }

        // Other elves share a rumor that starts the Sunken Silver Goblet quest
        const rId2 = 'rumor_goblet';
        if ((ed.name === 'Sylvia' || ed.name === 'Thalion') && !saveState.quests.rumors.includes(rId2)) {
          saveState.quests.rumors.push(rId2);
          rumorMeshes[1].rg.visible = true;
          rumorMeshes[1].item.active = true;
          persistSaveState(saveState);
          if (onProgressChange) onProgressChange();
          hud.openDialogue(
            ed.name,
            `${ed.role} · Rumor Heard!`,
            `${ed.line} By the way, I saw a Sunken Silver Goblet glinting on the east shoreline just south of the bridge!`
          );
          return;
        }

        hud.openDialogue(ed.name, ed.role, ed.line);
      },
    });
    return elf;
  });

  // Fireflies in Silverleaf Elven Woods (glowing at dusk/night, excluding café & elven home interiors)
  const ffCount = 160;
  const ffGeo = new THREE.BufferGeometry();
  const ffPos = new Float32Array(ffCount * 3);
  const ffBase = [];
  for (let i = 0; i < ffCount; i++) {
    let fx = 185 + r() * 165;
    let fz = (r() - 0.5) * 250;
    for (let attempt = 0; attempt < 30; attempt++) {
      const inCafe = Math.abs(fx - cafeX) < 9.5 && Math.abs(fz - cafeZ) < 8.5;
      const inElvenHome = elvenHomes.some((eh) => Math.hypot(fx - eh.x, fz - eh.z) < 5.5);
      if (!inCafe && !inElvenHome) break;
      fx = 185 + r() * 165;
      fz = (r() - 0.5) * 250;
    }
    const fy = getHeightAt(fx, fz) + 1.2 + r() * 2.8;
    ffPos[i * 3] = fx;
    ffPos[i * 3 + 1] = fy;
    ffPos[i * 3 + 2] = fz;
    ffBase.push({ x: fx, y: fy, z: fz, p: r() * Math.PI * 2 });
  }
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffMat = new THREE.PointsMaterial({
    color: '#d8ff7a',
    size: 0.42,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const fireflies = new THREE.Points(ffGeo, ffMat);
  group.add(fireflies);

  scene.add(group);

  function update(dt, time) {
    // Scroll water normal ripples
    texLib.waterNormal.offset.y = (time * 0.045) % 1;
    texLib.waterNormal.offset.x = Math.sin(time * 0.3) * 0.02;

    if (fishingTimer > 0 && activeFishing) {
      if (activeFishing.player.pos.distanceTo(fishSpotPos) > 4.0) {
        fishingTimer = 0;
        rodGroup.visible = false;
        activeFishing.player.petTimer = 0;
        activeFishing = null;
      } else {
        fishingTimer -= dt;
        bobber.position.y = -fishSpotY - 0.8 + WATER_LEVEL + 0.08 + Math.sin(time * 14) * 0.08;
        if (fishingTimer <= 0) {
          fishingTimer = 0;
          rodGroup.visible = false;
          const { hud, caught } = activeFishing;
          activeFishing = null;
          saveState.inventory.fish += 1;
          saveState.gold += 10;
          persistSaveState(saveState);
          if (onProgressChange) onProgressChange();
          hud.openDialogue('Fishing', 'Silverbrook Bridge', `You reeled in a fresh ${caught}! (Fish: ${saveState.inventory.fish}, +10g)`);
        }
      }
    }

    for (const hn of herbNodes) {
      if (!hn.hItem.active && hn.hItem.respawn > 0) {
        hn.hItem.respawn -= dt;
        if (hn.hItem.respawn <= 0) {
          hn.hItem.active = true;
          hn.hg.visible = true;
        }
      }
    }

    // Forest fireflies at dusk & night (fade out in rain)
    const showFireflies = (env.isNight() || env.timeOfDay >= 17.5 || env.timeOfDay <= 6.5) && env.weather !== 'rainy';
    ffMat.opacity = THREE.MathUtils.damp(ffMat.opacity, showFireflies ? 0.92 : 0.0, 3, dt);
    if (ffMat.opacity > 0.02) {
      const fpos = fireflies.geometry.attributes.position;
      for (let i = 0; i < ffCount; i++) {
        const b = ffBase[i];
        fpos.setXYZ(
          i,
          b.x + Math.sin(time * 1.1 + b.p) * 1.4,
          b.y + Math.sin(time * 1.9 + b.p * 2) * 0.55,
          b.z + Math.cos(time * 1.0 + b.p) * 1.4
        );
      }
      fpos.needsUpdate = true;
    }

    for (const rm of rumorMeshes) {
      if (rm.rg.visible) {
        rm.rg.rotation.y += dt * 1.8;
        rm.rg.position.y = rm.baseY + Math.sin(time * 2.8) * 0.14;
      }
    }

    // Fade sunbeams at night
    rayMat.opacity = env.isNight() ? 0.01 : env.weather === 'rainy' ? 0.03 : 0.095;

    // Elf greetings: smile, gesture, and REMOVE THEIR HAT!
    for (const elf of elves) {
      elf.phase += dt;
      if (elf.greetTimer > 0) {
        elf.greetTimer -= dt;
        // Gesture with left arm & remove hat with right arm
        elf.rig.armL.rotation.x = THREE.MathUtils.damp(elf.rig.armL.rotation.x, -0.85 + Math.sin(elf.phase * 5) * 0.2, 10, dt);
        elf.rig.armR.rotation.x = THREE.MathUtils.damp(elf.rig.armR.rotation.x, -1.25, 10, dt);
        if (elf.rig.hatGroup) {
          elf.rig.hatGroup.position.y = THREE.MathUtils.damp(elf.rig.hatGroup.position.y, 0.48, 10, dt);
          elf.rig.hatGroup.position.x = THREE.MathUtils.damp(elf.rig.hatGroup.position.x, 0.24, 10, dt);
          elf.rig.hatGroup.rotation.z = THREE.MathUtils.damp(elf.rig.hatGroup.rotation.z, -0.65, 10, dt);
        }
      } else {
        elf.rig.armL.rotation.x = THREE.MathUtils.damp(elf.rig.armL.rotation.x, Math.sin(elf.phase * 1.5) * 0.05, 8, dt);
        elf.rig.armR.rotation.x = THREE.MathUtils.damp(elf.rig.armR.rotation.x, -Math.sin(elf.phase * 1.5) * 0.05, 8, dt);
        if (elf.rig.hatGroup) {
          elf.rig.hatGroup.position.y = THREE.MathUtils.damp(elf.rig.hatGroup.position.y, 0.3, 8, dt);
          elf.rig.hatGroup.position.x = THREE.MathUtils.damp(elf.rig.hatGroup.position.x, 0, 8, dt);
          elf.rig.hatGroup.rotation.z = THREE.MathUtils.damp(elf.rig.hatGroup.rotation.z, 0, 8, dt);
        }
      }
    }
  }

  return { group, update };
}
