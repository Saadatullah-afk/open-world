import * as THREE from 'three';
import { getHeightAt, WATER_LEVEL } from '../world/terrain.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createSnowyMountainsAndDragon(scene, texLib, physics, landmarks, interactables, saveState, onProgressChange) {
  const group = new THREE.Group();
  group.name = 'SnowyMountainsAndDragon';
  const r = seeded(5551);

  const rockMat = new THREE.MeshStandardMaterial({
    map: texLib.rock,
    normalMap: texLib.rockNormal,
    roughness: 0.88,
  });
  const snowMat = new THREE.MeshStandardMaterial({
    map: texLib.snow,
    normalMap: texLib.snowNormal,
    roughness: 0.72,
  });
  const pineMat = new THREE.MeshStandardMaterial({ color: '#274f38', roughness: 0.85 });
  const barkMat = new THREE.MeshStandardMaterial({
    map: texLib.bark,
    normalMap: texLib.barkNormal,
    roughness: 0.9,
  });

  // 1. Alpine Crags & Snow-Dusted Pine Trees
  const dummy = new THREE.Object3D();
  const cragGeo = new THREE.DodecahedronGeometry(4.5, 0);
  const cragInst = new THREE.InstancedMesh(cragGeo, rockMat, 75);
  cragInst.castShadow = true;
  cragInst.receiveShadow = true;
  let placed = 0;
  for (let i = 0; i < 75; i++) {
    const cx = -130 - r() * 240;
    const cz = 140 + r() * 230;
    if (Math.hypot(cx + 235, cz - 255) < 22) continue;
    const cy = getHeightAt(cx, cz);
    dummy.position.set(cx, cy - 2.4, cz);
    dummy.rotation.set(r(), r() * Math.PI, r());
    const s = 0.7 + r() * 1.6;
    dummy.scale.set(s, s * 1.3, s);
    dummy.updateMatrix();
    cragInst.setMatrixAt(placed++, dummy.matrix);
  }
  cragInst.count = placed;
  cragInst.instanceMatrix.needsUpdate = true;
  group.add(cragInst);

  // Snow-dusted Alpine Pines
  for (let i = 0; i < 65; i++) {
    const px = -100 - r() * 250;
    const pz = 110 + r() * 240;
    if (Math.hypot(px + 235, pz - 255) < 20) continue;
    const py = getHeightAt(px, pz);
    if (py < 4) continue;
    const pg = new THREE.Group();
    pg.position.set(px, py, pz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.42, 3.2, 7), barkMat);
    trunk.position.y = 1.6;
    pg.add(trunk);
    for (let tier = 0; tier < 3; tier++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.3 - tier * 0.5, 3.0, 8), pineMat);
      cone.position.y = 3.2 + tier * 1.7;
      cone.castShadow = true;
      pg.add(cone);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.7 - tier * 0.4, 1.4, 8), snowMat);
      cap.position.y = 3.9 + tier * 1.7;
      pg.add(cap);
    }
    group.add(pg);
  }

  // 2. Large Sleeping White Dragon at Dragon's Peak (-235, 44, 255)
  const dx = -235;
  const dy = 44.0;
  const dz = 255;

  const scaleMat = new THREE.MeshStandardMaterial({
    map: texLib.dragonScale,
    normalMap: texLib.dragonScaleNormal,
    roughness: 0.42,
    metalness: 0.12,
  });
  const wingMembraneMat = new THREE.MeshStandardMaterial({
    color: '#d9e8f5',
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
  const hornMat = new THREE.MeshStandardMaterial({ color: '#b8c8d8', roughness: 0.35, metalness: 0.25 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: '#7ee8ff',
    emissive: '#38bdf8',
    emissiveIntensity: 0.15,
  });

  const dragon = new THREE.Group();
  dragon.position.set(dx, dy, dz);
  dragon.rotation.y = Math.PI * 0.22;

  // Massive Sleeping Torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(2.6, 5.8, 12, 18), scaleMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 2.3, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  dragon.add(torso);

  // Coiled Segmented Tail
  const tailSegments = [];
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(new THREE.SphereGeometry(1.5 - i * 0.2, 12, 10), scaleMat);
    const ang = i * 0.38;
    seg.position.set(Math.sin(ang) * (2.5 + i * 0.9), 1.1, -4.2 - Math.cos(ang) * i * 1.1);
    seg.castShadow = true;
    dragon.add(seg);
    tailSegments.push(seg);
  }

  // Folded Sweeping Wings
  const wings = [];
  for (const s of [-1, 1]) {
    const wingPivot = new THREE.Group();
    wingPivot.position.set(s * 2.1, 3.6, 1.0);
    const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 7.5, 8), scaleMat);
    spar.rotation.z = s * -0.9;
    spar.rotation.x = -0.35;
    spar.position.set(s * 2.6, 1.6, -1.8);
    spar.castShadow = true;
    wingPivot.add(spar);

    const mem = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 4.2, 3, 2), wingMembraneMat);
    mem.position.set(s * 3.0, 0.8, -2.1);
    mem.rotation.y = s * 0.35;
    mem.rotation.x = 0.45;
    mem.castShadow = true;
    wingPivot.add(mem);
    dragon.add(wingPivot);
    wings.push(wingPivot);
  }

  // Resting Neck & Sculpted Horned Head
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 2.2, 4.2);
  dragon.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 3.4, 12), scaleMat);
  neck.rotation.x = Math.PI / 2.3;
  neck.position.set(0, 0.3, 1.2);
  neck.castShadow = true;
  headPivot.add(neck);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.5, 2.8), scaleMat);
  skull.position.set(0, 0.45, 3.4);
  skull.castShadow = true;
  headPivot.add(skull);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.05, 2.1), scaleMat);
  snout.position.set(0, 0.25, 5.2);
  snout.castShadow = true;
  headPivot.add(snout);

  for (const s of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.4, 8), hornMat);
    horn.position.set(s * 0.85, 1.45, 2.2);
    horn.rotation.x = -0.95;
    horn.rotation.z = -s * 0.25;
    headPivot.add(horn);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), eyeMat);
    eye.position.set(s * 0.96, 0.65, 4.1);
    headPivot.add(eye);
  }

  dragon.traverse((obj) => {
    obj.userData.noCameraClip = true;
  });
  group.add(dragon);
  const dragonRestBox = {
    cx: dx,
    minY: dy,
    maxY: dy + 6,
    cz: dz,
    hw: 3.5,
    hd: 5.5,
    c: 1,
    s: 0,
  };
  physics.orientedBoxColliders.push(dragonRestBox);
  const dragonLandmark = { x: dx, z: dz, color: '#eef7ff', size: 8 };
  landmarks.push(dragonLandmark);

  let petWakeTimer = 0;
  let petCount = 0;
  let isFlying = false;

  function takeOff(player, hud) {
    if (hud && hud.closeDialogue) hud.closeDialogue();
    player.ridingDragon = true;
    player.ridingMount = false;
    player.sit = true;
    player.crouch = false;
    player.lieDown = false;
    player.sitTarget = null;
    player.velY = 0;
    player.yaw = dragon.rotation.y;
    setFlyingState(true);
    dragon.position.y += 5;
  }

  const dragonInteract = {
    pos: new THREE.Vector3(dx, dy, dz),
    radius: 7.0,
    label: 'Pet the White Dragon',
    active: true,
    onInteract: (player, hud) => {
      if (isFlying) return;
      petWakeTimer = 6.0;

      if (petCount >= 3) {
        takeOff(player, hud);
        return;
      }

      player.petTimer = 2.2;
      petCount += 1;

      if (petCount < 3) {
        hud.openDialogue(
          'Frostwing',
          `Ancient White Dragon · Affection ${petCount}/3`,
          `*Frostwing opens a glowing ice-blue eye and purrs softly as you pet his snowy scales. (${petCount}/3 — pet ${3 - petCount} more time${3 - petCount > 1 ? 's' : ''} to wake him for flight!)*`
        );
      } else {
        dragonInteract.label = 'Fly with Frostwing (E)';
        hud.openDialogue(
          'Frostwing',
          'Ancient White Dragon · Awakened!',
          '*Frostwing spreads his mighty snowy wings and bows his head for you to climb aboard!* (Controls: WASD Fly, Shift Boost, Space Ascend, C Descend, E Land/Dismount)',
          null,
          {
            label: 'Fly with Frostwing!',
            onClick: () => takeOff(player, hud),
          }
        );
      }
    },
  };
  interactables.push(dragonInteract);

  function syncRestState(groundY) {
    const ry = dragon.rotation.y;
    const cos = Math.cos(ry);
    const sin = Math.sin(ry);
    const toWorldXZ = (lx, lz) => [
      dragon.position.x + lx * cos + lz * sin,
      dragon.position.z - lx * sin + lz * cos,
    ];

    const [cx, cz] = toWorldXZ(0, 0.5);
    dragonRestBox.cx = cx;
    dragonRestBox.cz = cz;
    dragonRestBox.minY = groundY;
    dragonRestBox.maxY = groundY + 6;
    dragonRestBox.c = cos;
    dragonRestBox.s = sin;

    const [hx, hz] = toWorldXZ(0, 4.0);
    dragonInteract.pos.set(hx, groundY, hz);

    dragonLandmark.x = dragon.position.x;
    dragonLandmark.z = dragon.position.z;
  }

  syncRestState(dy);

  // Snow Clothes Expedition Chest at Dragon's Peak Sanctuary
  const snowChestX = -224;
  const snowChestZ = 248;
  const snowChestY = getHeightAt(snowChestX, snowChestZ);
  const snowChest = new THREE.Group();
  snowChest.position.set(snowChestX, snowChestY, snowChestZ);
  const scBox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.75), barkMat);
  scBox.position.y = 0.35;
  const scCap = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.16, 0.78), snowMat);
  scCap.position.y = 0.72;
  snowChest.add(scBox, scCap);
  group.add(snowChest);

  interactables.push({
    pos: snowChest.position,
    radius: 3.0,
    label: 'Claim Snow Clothes Outfit',
    onInteract: (_player, hud) => {
      if (saveState && !saveState.outfits.unlocked.includes('snow')) {
        saveState.outfits.unlocked.push('snow');
      }
      if (saveState) {
        saveState.outfits.equipped = 'snow';
        if (onProgressChange) onProgressChange();
      }
      hud.openDialogue('Alpine Expedition Pack', 'Outfit Unlocked!', 'You unlocked and equipped the fur-trimmed Snow Clothes! Press (O) anytime to switch outfits.');
    },
  });

  // Drifting Alpine Snowfall Particles
  const snowCount = 900;
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = dx + (Math.random() - 0.5) * 140;
    snowPos[i * 3 + 1] = dy - 10 + Math.random() * 55;
    snowPos[i * 3 + 2] = dz + (Math.random() - 0.5) * 140;
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPts = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({ color: '#ffffff', size: 0.38, transparent: true, opacity: 0.78 })
  );
  snowPts.userData.noCameraClip = true;
  group.add(snowPts);

  scene.add(group);

  function update(dt, time) {
    // Rhythmic sleeping breath & majestic wingbeats during flight
    const breath = 1 + Math.sin(time * 1.15) * 0.045;
    torso.scale.set(breath, 1, breath);

    if (isFlying) {
      const flap = Math.sin(time * 5.2) * 0.48;
      wings[0].rotation.z = flap;
      wings[1].rotation.z = -flap;
      headPivot.rotation.x = THREE.MathUtils.damp(headPivot.rotation.x, -0.1, 6, dt);
      eyeMat.emissiveIntensity = 1.9;
    } else {
      wings[0].rotation.z = THREE.MathUtils.damp(wings[0].rotation.z, 0, 6, dt);
      wings[1].rotation.z = THREE.MathUtils.damp(wings[1].rotation.z, 0, 6, dt);
      if (petWakeTimer > 0) {
        petWakeTimer -= dt;
        headPivot.rotation.x = THREE.MathUtils.damp(headPivot.rotation.x, -0.22, 4, dt);
        eyeMat.emissiveIntensity = THREE.MathUtils.damp(eyeMat.emissiveIntensity, 1.8, 5, dt);
      } else {
        headPivot.rotation.x = THREE.MathUtils.damp(headPivot.rotation.x, Math.sin(time * 1.15) * 0.03, 4, dt);
        eyeMat.emissiveIntensity = THREE.MathUtils.damp(eyeMat.emissiveIntensity, 0.12, 4, dt);
      }
    }

    // Drift alpine snow
    const pos = snowPts.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) - dt * 3.2;
      if (y < dy - 12) y = dy + 42;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;

    dragonLandmark.x = dragon.position.x;
    dragonLandmark.z = dragon.position.z;
  }

  function setFlyingState(flying) {
    isFlying = flying;
    dragonInteract.active = !flying;
    if (flying) {
      dragonRestBox.maxY = -999; // disable rest collider while flying
      return;
    }
    const rawGround = physics.getGroundY(dragon.position.x, dragon.position.z, dragon.position.y + 2, 1.5);
    const gy = Math.max(WATER_LEVEL + 0.8, rawGround);
    dragon.position.y = gy;
    syncRestState(gy);
  }

  return { group, update, dragon, landmark: dragonLandmark, setFlyingState };
}
