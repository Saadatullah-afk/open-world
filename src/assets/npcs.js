import * as THREE from 'three';
import { getHeightAt } from '../world/terrain.js';

export function createHumanNPCMesh({ tunicColor, skirtColor, hairColor, hatColor = null, isElf = false, hasApron = false }) {
  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: isElf ? '#f6d8be' : '#edc1a0', roughness: 0.62 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: tunicColor, roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: skirtColor, roughness: 0.78 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.5 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#452c1c', roughness: 0.65 });

  const hips = new THREE.Group();
  hips.position.y = 0.88;
  root.add(hips);

  const spine = new THREE.Group();
  hips.add(spine);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.44, 12), tunicMat);
  torso.position.y = 0.24;
  torso.castShadow = true;
  spine.add(torso);

  if (hasApron) {
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.52, 0.04),
      new THREE.MeshStandardMaterial({ color: '#f2ead8', roughness: 0.85 })
    );
    apron.position.set(0, 0.08, 0.16);
    spine.add(apron);
  }

  const headGroup = new THREE.Group();
  headGroup.position.y = 0.5;
  spine.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 14), skinMat);
  head.position.y = 0.16;
  head.castShadow = true;
  headGroup.add(head);

  // Eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#1b242c', roughness: 0.2 });
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), eyeMat);
    eye.position.set(s * 0.055, 0.17, 0.14);
    headGroup.add(eye);

    if (isElf) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.11, 5), skinMat);
      ear.rotation.z = -s * 1.15;
      ear.position.set(s * 0.17, 0.17, 0.0);
      headGroup.add(ear);
    }
  }

  // Hair
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.164, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
  hair.position.y = 0.175;
  hair.rotation.x = -0.15;
  headGroup.add(hair);

  // Optional Hat (which Elves can remove when greeted!)
  let hatGroup = null;
  if (hatColor) {
    hatGroup = new THREE.Group();
    hatGroup.position.set(0, 0.3, 0);
    const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.72 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 14), hatMat);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.28, 12), hatMat);
    crown.position.y = 0.14;
    hatGroup.add(brim, crown);
    headGroup.add(hatGroup);
  }

  // Arms
  const makeArm = (s) => {
    const sh = new THREE.Group();
    sh.position.set(s * 0.21, 0.42, 0);
    spine.add(sh);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.42, 8), tunicMat);
    arm.position.y = -0.21;
    arm.castShadow = true;
    sh.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), skinMat);
    hand.position.y = -0.44;
    sh.add(hand);
    return sh;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Legs
  const makeLeg = (s) => {
    const hp = new THREE.Group();
    hp.position.set(s * 0.09, 0, 0);
    hips.add(hp);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.78, 8), pantsMat);
    leg.position.y = -0.39;
    leg.castShadow = true;
    hp.add(leg);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.16), bootMat);
    boot.position.set(0, -0.82, 0.03);
    hp.add(boot);
    return hp;
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  return { root, hips, spine, headGroup, hatGroup, armL, armR, legL, legR };
}

import { persistSaveState } from '../world/saveState.js';

const BOB_QUESTS = [
  {
    id: 'bob_compass',
    title: "Bob's Shiny Compass",
    itemName: "Mayor's Brass Compass",
    rewardName: "Bob's Lucky Bell",
    gold: 50,
    x: 20,
    z: -11,
  },
  {
    id: 'bob_whisk',
    title: 'The Lost Silver Whisk',
    itemName: "Baker's Silver Whisk",
    rewardName: 'Golden Whisk Charm',
    gold: 65,
    x: -22,
    z: 24,
  },
  {
    id: 'bob_quill',
    title: 'Starlight Quill Hunt',
    itemName: "Scribe's Starlight Quill",
    rewardName: 'Starlight Feather',
    gold: 80,
    x: 50,
    z: -10,
  },
];

function createLostItemMesh(index) {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f2c95c', roughness: 0.25, metalness: 0.85, emissive: '#a87c18', emissiveIntensity: 0.35 });
  const silverMat = new THREE.MeshStandardMaterial({ color: '#dde6f0', roughness: 0.2, metalness: 0.9 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#6b4426', roughness: 0.7 });

  if (index === 0) {
    // Brass Compass: ring, dial, needle
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 10, 20), goldMat);
    ring.rotation.x = Math.PI / 2;
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 16), new THREE.MeshStandardMaterial({ color: '#f8f2df', roughness: 0.3 }));
    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.28), new THREE.MeshStandardMaterial({ color: '#c43232' }));
    needle.position.y = 0.04;
    g.add(ring, dial, needle);
  } else if (index === 1) {
    // Silver Whisk: turned handle + looped tines
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.28, 10), woodMat);
    g.add(handle);
    for (let i = 0; i < 4; i++) {
      const tine = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.014, 6, 14), silverMat);
      tine.position.y = 0.22;
      tine.rotation.y = (i * Math.PI) / 4;
      g.add(tine);
    }
  } else {
    // Starlight Quill: inkwell + sculpted feather vane + gold nib
    const inkwell = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.16, 10), new THREE.MeshStandardMaterial({ color: '#27395c', roughness: 0.25 }));
    const nib = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 6), goldMat);
    nib.position.set(0.04, 0.16, 0);
    nib.rotation.z = -0.3;
    const vane = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.36, 0.11), new THREE.MeshStandardMaterial({ color: '#eef7ff', emissive: '#66b2ff', emissiveIntensity: 0.35 }));
    vane.position.set(0.12, 0.36, 0);
    vane.rotation.z = -0.35;
    g.add(inkwell, nib, vane);
  }

  // Golden aura ring & soft point light
  const aura = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.4, 24),
    new THREE.MeshBasicMaterial({ color: '#ffd966', side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = -0.18;
  g.add(aura);

  const glow = new THREE.PointLight('#ffd25c', 1.2, 6, 1.8);
  glow.position.y = 0.2;
  g.add(glow);

  return g;
}

function isBlockedFootprint(x, z, housesMeta) {
  if (Math.hypot(x, z) < 5.2) return true; // Central town fountain
  if (Math.hypot(x - 10.5, z - 27.5) < 5.8) return true; // Jhanku's House
  for (const h of housesMeta) {
    if (h.w && h.d && h.x !== undefined) {
      const dx = x - h.x;
      const dz = z - h.z;
      const c = Math.cos(h.rot || 0);
      const s = Math.sin(h.rot || 0);
      const lx = dx * c - dz * s;
      const lz = dx * s + dz * c;
      if (Math.abs(lx) < h.w / 2 + 1.0 && Math.abs(lz) < h.d / 2 + 1.0) return true;
    } else if (h.insidePos && Math.hypot(x - h.insidePos.x, z - h.insidePos.z) < 6.0) {
      return true;
    }
  }
  return false;
}

function getNpcGroundY(physics, x, z, currentY) {
  return physics ? physics.getGroundY(x, z, currentY + 0.5, 0.9) : getHeightAt(x, z);
}

/**
 * Blends tangential wall-steering into a normalized move vector while steerTimer > 0.
 */
function blendSteerDir(mx, mz, dt, state) {
  if (state.steerTimer <= 0) return [mx, mz];
  state.steerTimer -= dt;
  const sx = -mz * state.steerDir;
  const sz = mx * state.steerDir;
  const bx = mx * 0.35 + sx * 0.93;
  const bz = mz * 0.35 + sz * 0.93;
  const len = Math.hypot(bx, bz) || 1;
  return [bx / len, bz / len];
}

/**
 * Resolves horizontal collisions and initiates sustained steering on wall impact without flipping prematurely.
 */
function resolveNpcSteer(physics, pos, radius, height, mx, mz, stepDist, state, steerDuration) {
  if (!physics) return;
  const targetX = pos.x;
  const targetZ = pos.z;
  physics.resolveHorizontal(pos, radius, height);
  const nx = pos.x - targetX;
  const nz = pos.z - targetZ;
  if (Math.hypot(nx, nz) > stepDist * 0.35 && state.steerTimer <= 0) {
    const dot = -mz * nx + mx * nz;
    if (Math.abs(dot) > 0.001) state.steerDir = dot > 0 ? 1 : -1;
    state.steerTimer = steerDuration;
    state.stuckTimer = 0;
    state.lastCheckPos.copy(pos);
  }
}

export function createBobCat(scene, housesMeta, interactables, landmarks, saveState, onQuestChange, physics = null) {
  saveState = saveState || {};
  saveState.quests = saveState.quests || {};
  saveState.inventory = saveState.inventory || {};
  if (!Array.isArray(saveState.quests.completed)) saveState.quests.completed = [];
  if (!Array.isArray(saveState.inventory.keepsakes)) saveState.inventory.keepsakes = [];

  const root = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: '#e59245', roughness: 0.78 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: '#fff3e2', roughness: 0.8 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#42d46e', emissive: '#1e6e36', emissiveIntensity: 0.4 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.34, 8, 12), furMat);
  body.rotation.x = Math.PI / 2;
  body.position.y = 0.28;
  body.castShadow = true;
  root.add(body);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), bellyMat);
  chest.position.set(0, 0.28, 0.18);
  root.add(chest);

  const head = new THREE.Group();
  head.position.set(0, 0.4, 0.25);
  root.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), furMat);
  skull.castShadow = true;
  head.add(skull);

  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.1, 4), furMat);
    ear.position.set(s * 0.07, 0.12, 0);
    ear.rotation.z = -s * 0.25;
    head.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeMat);
    eye.position.set(s * 0.05, 0.02, 0.11);
    head.add(eye);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.32, -0.24);
  root.add(tailPivot);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.36, 8), furMat);
  tail.rotation.x = -0.9;
  tail.position.set(0, 0.12, -0.14);
  tailPivot.add(tail);

  const legs = [];
  for (const lx of [-0.08, 0.08]) {
    for (const lz of [-0.15, 0.15]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.22, 8), furMat);
      leg.position.set(lx, 0.11, lz);
      leg.castShadow = true;
      root.add(leg);
      legs.push(leg);
    }
  }

  const bobY0 = getNpcGroundY(physics, 6, 12, getHeightAt(6, 12));
  root.position.set(6, bobY0, 12);
  scene.add(root);
  landmarks.push({ x: 6, z: 12, color: '#ff9d3b', size: 4 });

  // Build the 3 lost-item props in town (visible only when that quest is active & not yet picked up)
  const lostItems = BOB_QUESTS.map((q, idx) => {
    const mesh = createLostItemMesh(idx);
    const iy = getHeightAt(q.x, q.z) + 0.45;
    mesh.position.set(q.x, iy, q.z);
    mesh.visible = false;
    scene.add(mesh);

    const itemInteract = {
      pos: mesh.position,
      radius: 2.6,
      label: `Pick up ${q.itemName}`,
      active: false,
      onInteract: (_player, hud) => {
        if (!itemInteract.active) return;
        saveState.quests = saveState.quests || {};
        saveState.quests.bobFoundItem = true;
        mesh.visible = false;
        itemInteract.active = false;
        persistSaveState(saveState);
        if (onQuestChange) onQuestChange();
        hud.openDialogue('Item Found', q.itemName, `You picked up the ${q.itemName}! Bring it back to Bob.`);
      },
    };
    interactables.push(itemInteract);
    return { q, mesh, itemInteract, baseY: iy };
  });

  function syncQuestMeshes() {
    const quests = saveState?.quests || {};
    const stage = quests.bobStage || 0;
    const active = Boolean(quests.bobActive) && !quests.bobFoundItem;
    lostItems.forEach((li, idx) => {
      const show = active && idx === stage;
      li.mesh.visible = show;
      li.itemInteract.active = show;
    });
  }
  syncQuestMeshes();

  const bobItem = {
    pos: root.position,
    radius: 2.8,
    label: 'Talk to Bob',
    onInteract: (_player, hud) => {
      state.restTimer = 2.5;
      saveState.quests = saveState.quests || {};
      if (!Array.isArray(saveState.quests.completed)) saveState.quests.completed = [];
      saveState.inventory = saveState.inventory || {};
      if (!Array.isArray(saveState.inventory.keepsakes)) saveState.inventory.keepsakes = [];
      const stage = saveState.quests.bobStage || 0;
      if (stage >= BOB_QUESTS.length) {
        hud.openDialogue('Bob', 'Town Cat', 'Hello, darling! You found every single lost treasure in Oakhaven!');
        return;
      }

      const q = BOB_QUESTS[stage];
      if (!saveState.quests.bobActive) {
        saveState.quests.bobActive = true;
        saveState.quests.bobFoundItem = false;
        persistSaveState(saveState);
        syncQuestMeshes();
        if (onQuestChange) onQuestChange();
        hud.openDialogue(
          'Bob',
          `Town Cat · Quest: ${q.title}`,
          `Hello, darling! I spotted the ${q.itemName} lost in town—follow me, I will lead you right to it!`
        );
      } else if (!saveState.quests.bobFoundItem) {
        hud.openDialogue(
          'Bob',
          `Town Cat · ${q.title}`,
          `Hello, darling! Follow me to the ${q.itemName}—it is glinting nearby!`
        );
      } else {
        // Complete quest & reward Jhanku!
        saveState.gold = (saveState.gold || 0) + q.gold;
        if (!saveState.quests.completed.includes(q.title)) {
          saveState.quests.completed.push(q.title);
        }
        if (!saveState.inventory.keepsakes.includes(q.rewardName)) {
          saveState.inventory.keepsakes.push(q.rewardName);
        }
        saveState.quests.bobStage = stage + 1;
        saveState.quests.bobActive = false;
        saveState.quests.bobFoundItem = false;
        persistSaveState(saveState);
        syncQuestMeshes();
        if (onQuestChange) onQuestChange();
        hud.openDialogue(
          'Bob',
          'Quest Complete!',
          `Hello, darling! You found the ${q.itemName}! Here is ${q.gold} Gold and a keepsake: ${q.rewardName}.`
        );
      }
    },
  };
  interactables.push(bobItem);

  const state = {
    target: new THREE.Vector3(16, 2, 16),
    restTimer: 0,
    phase: 0,
    stuckTimer: 0,
    steerTimer: 0,
    steerDir: 1,
    lastCheckPos: root.position.clone(),
  };

  function dampLegsToZero(dt) {
    for (let i = 0; i < 4; i++) {
      legs[i].rotation.x = THREE.MathUtils.damp(legs[i].rotation.x, 0, 10, dt);
    }
  }

  function pickNextSpot() {
    if (housesMeta.length > 0 && Math.random() < 0.65) {
      const h = housesMeta[Math.floor(Math.random() * housesMeta.length)];
      state.target.copy(h.doorPos).add(new THREE.Vector3((Math.random() - 0.5) * 2.4, 0, (Math.random() - 0.5) * 2.4));
    } else {
      for (let attempt = 0; attempt < 25; attempt++) {
        const tx = (Math.random() - 0.5) * 60;
        const tz = (Math.random() - 0.5) * 50;
        if (!isBlockedFootprint(tx, tz, housesMeta)) {
          state.target.set(tx, 2, tz);
          return;
        }
      }
      state.target.set(8, 2, 12);
    }
  }

  function stepToward(tx, tz, speed, dt, isGuiding) {
    const dx = tx - root.position.x;
    const dz = tz - root.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.001) return;

    let mx = dx / dist;
    let mz = dz / dist;
    [mx, mz] = blendSteerDir(mx, mz, dt, state);

    root.position.x += mx * speed * dt;
    root.position.z += mz * speed * dt;
    resolveNpcSteer(physics, root.position, 0.25, 0.5, mx, mz, speed * dt, state, 2.4);
    root.position.y = getNpcGroundY(physics, root.position.x, root.position.z, root.position.y);
    root.rotation.y = Math.atan2(mx, mz);

    state.stuckTimer += dt;
    if (state.stuckTimer >= 1.5) {
      const moved = Math.hypot(root.position.x - state.lastCheckPos.x, root.position.z - state.lastCheckPos.z);
      if (moved < 0.15) {
        state.steerDir *= -1;
        state.steerTimer = 2.4;
        if (!isGuiding) pickNextSpot();
      }
      state.stuckTimer = 0;
      state.lastCheckPos.copy(root.position);
    }
  }

  function update(dt, playerPos = null) {
    state.phase += dt;
    tailPivot.rotation.y = Math.sin(state.phase * 3.5) * 0.45;

    // Spin & bob active lost items
    for (const li of lostItems) {
      if (li.mesh.visible) {
        li.mesh.rotation.y += dt * 1.8;
        li.mesh.position.y = li.baseY + Math.sin(state.phase * 3.0) * 0.12;
      }
    }

    // Guiding mode: Bob leads Jhanku to the active lost item, waiting if she falls behind!
    const quests = saveState?.quests || {};
    const stage = quests.bobStage || 0;
    if (quests.bobActive && !quests.bobFoundItem && stage < BOB_QUESTS.length) {
      const q = BOB_QUESTS[stage];
      const itemDist = Math.hypot(q.x - root.position.x, q.z - root.position.z);
      const playerDist = playerPos ? root.position.distanceTo(playerPos) : 0;

      if (itemDist < 2.4) {
        // Arrived beside lost item — sit and look toward Jhanku
        body.position.y = THREE.MathUtils.damp(body.position.y, 0.18, 8, dt);
        head.position.y = THREE.MathUtils.damp(head.position.y, 0.30, 8, dt);
        dampLegsToZero(dt);
        state.stuckTimer = 0;
        state.lastCheckPos.copy(root.position);
        if (playerPos) {
          root.rotation.y = Math.atan2(playerPos.x - root.position.x, playerPos.z - root.position.z);
        }
        return;
      }

      if (playerDist > 9.5) {
        // Wait for Jhanku and look back at her
        body.position.y = THREE.MathUtils.damp(body.position.y, 0.22, 8, dt);
        head.position.y = THREE.MathUtils.damp(head.position.y, 0.36, 8, dt);
        dampLegsToZero(dt);
        state.stuckTimer = 0;
        state.lastCheckPos.copy(root.position);
        root.rotation.y = Math.atan2(playerPos.x - root.position.x, playerPos.z - root.position.z);
        return;
      }

      // Trot toward lost item
      body.position.y = THREE.MathUtils.damp(body.position.y, 0.28, 8, dt);
      head.position.y = THREE.MathUtils.damp(head.position.y, 0.4, 8, dt);
      stepToward(q.x, q.z, 3.6, dt, true);
      const sw = Math.sin(state.phase * 12) * 0.45;
      legs[0].rotation.x = sw;
      legs[1].rotation.x = -sw;
      legs[2].rotation.x = -sw;
      legs[3].rotation.x = sw;
      return;
    }

    if (playerPos && root.position.distanceTo(playerPos) < 3.4) {
      const dx = playerPos.x - root.position.x;
      const dz = playerPos.z - root.position.z;
      root.rotation.y = Math.atan2(dx, dz);
      body.position.y = THREE.MathUtils.damp(body.position.y, 0.18, 8, dt);
      head.position.y = THREE.MathUtils.damp(head.position.y, 0.30, 8, dt);
      dampLegsToZero(dt);
      state.stuckTimer = 0;
      state.lastCheckPos.copy(root.position);
      return;
    }

    if (state.restTimer > 0) {
      state.restTimer -= dt;
      body.position.y = THREE.MathUtils.damp(body.position.y, 0.16, 8, dt);
      head.position.y = THREE.MathUtils.damp(head.position.y, 0.28, 8, dt);
      dampLegsToZero(dt);
      state.stuckTimer = 0;
      state.lastCheckPos.copy(root.position);
      return;
    }

    body.position.y = THREE.MathUtils.damp(body.position.y, 0.28, 8, dt);
    head.position.y = THREE.MathUtils.damp(head.position.y, 0.4, 8, dt);

    const dx = state.target.x - root.position.x;
    const dz = state.target.z - root.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.8) {
      state.restTimer = 4 + Math.random() * 5; // rest beside houses
      state.stuckTimer = 0;
      state.lastCheckPos.copy(root.position);
      pickNextSpot();
    } else {
      stepToward(state.target.x, state.target.z, 2.1, dt, false);
      const sw = Math.sin(state.phase * 10) * 0.4;
      legs[0].rotation.x = sw;
      legs[1].rotation.x = -sw;
      legs[2].rotation.x = -sw;
      legs[3].rotation.x = sw;
    }
  }

  return { update, pos: root.position };
}

const GIFT_BY_NPC = {
  Alden: 'Warm Honey Loaf',
  Clara: 'River Herb Bundle',
  Bram: 'Forged Iron Charm',
  Mirelle: 'Embroidered Silk Ribbon',
  Rowan: 'Leatherbound Pocket Almanac',
  Talia: 'Pressed Sunblossom',
  Garrick: 'Carved Limestone Owl',
  Elowen: 'Alpine Cream Jar',
  Cedric: 'Oakhaven Watch Badge',
  Nora: 'Illuminated Storybook',
};

export function createTownspeopleAndPigeons(scene, housesMeta, rooftopPerches, env, interactables, saveState, onProgressChange, physics = null) {
  saveState = saveState || {};
  saveState.friendship = saveState.friendship || {};
  saveState.quests = saveState.quests || {};
  saveState.inventory = saveState.inventory || {};
  if (!Array.isArray(saveState.quests.completed)) saveState.quests.completed = [];
  if (!Array.isArray(saveState.inventory.keepsakes)) saveState.inventory.keepsakes = [];

  const npcs = [];
  const names = [
    ['Alden', 'Town Baker', 'Fresh honey loaves just came out of the oven!'],
    ['Clara', 'Herbalist', 'The river mist keeps our town gardens blooming all year.'],
    ['Bram', 'Blacksmith', 'Forged a new gate hinge for the Citadel yesterday.'],
    ['Mirelle', 'Seamstress', 'What a lovely cloak you wear, Jhanku!'],
    ['Rowan', 'Bookbinder', 'Have you visited the Whispering Leaf Café across the bridge?'],
    ['Talia', 'Florist', 'Watch out for Bob the cat—he loves napping by the doorways.'],
    ['Garrick', 'Mason', 'Every stone in this square has stood for three centuries.'],
    ['Elowen', 'Milkmaid', 'Up on the snowy peaks, they say a great white dragon slumbers.'],
    ['Cedric', 'Watchman', 'All is peaceful in Oakhaven today.'],
    ['Nora', 'Storyteller', 'Climb the Citadel tower staircase if you wish to see the whole realm!'],
  ];

  const palette = ['#8f3a3a', '#35668c', '#4b7a47', '#8c6932', '#6b4785'];

  function pickOutdoorPoint(rangeX = 60, rangeZ = 50) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const px = (Math.random() - 0.5) * rangeX;
      const pz = (Math.random() - 0.5) * rangeZ;
      if (!isBlockedFootprint(px, pz, housesMeta)) {
        return { x: px, z: pz };
      }
    }
    return { x: 0, z: 10 };
  }

  names.forEach(([name, role, line], i) => {
    const rig = createHumanNPCMesh({
      tunicColor: palette[i % palette.length],
      skirtColor: '#2d3138',
      hairColor: i % 2 === 0 ? '#4d301e' : '#b88946',
      hatColor: i % 3 === 0 ? '#5c422c' : null,
      hasApron: i % 4 === 0,
    });

    const spawn = pickOutdoorPoint(60, 50);
    const startX = spawn.x;
    const startZ = spawn.z;
    const home = housesMeta.length > 0
      ? housesMeta[i % housesMeta.length]
      : { name: 'Oakhaven Cottage', isShop: false, insidePos: new THREE.Vector3(startX, getHeightAt(startX, startZ), startZ), doorPos: new THREE.Vector3(startX, getHeightAt(startX, startZ), startZ) };
    const startY = getNpcGroundY(physics, startX, startZ, getHeightAt(startX, startZ));
    rig.root.position.set(startX, startY, startZ);
    if (physics) {
      physics.resolveHorizontal(rig.root.position, 0.35, 1.6);
      rig.root.position.y = getNpcGroundY(physics, rig.root.position.x, rig.root.position.z, rig.root.position.y);
    }
    scene.add(rig.root);

    const initTarget = pickOutdoorPoint(76, 64);
    const npc = {
      rig,
      name,
      role,
      line,
      home,
      target: new THREE.Vector3(initTarget.x, 2, initTarget.z),
      waitTimer: Math.random() * 4,
      bowTimer: 0,
      phase: Math.random() * 10,
      stuckTimer: 0,
      steerTimer: 0,
      steerDir: i % 2 === 0 ? 1 : -1,
      indoorStage: 'door',
      wasIndoors: false,
      lastCheckPos: rig.root.position.clone(),
    };
    npcs.push(npc);

    interactables.push({
      pos: rig.root.position,
      radius: 2.8,
      label: `Greet ${name}`,
      onInteract: (player, hud) => {
        npc.bowTimer = 2.2;
        const dx = player.pos.x - rig.root.position.x;
        const dz = player.pos.z - rig.root.position.z;
        rig.root.rotation.y = Math.atan2(dx, dz);

        saveState.friendship = saveState.friendship || {};
        saveState.quests = saveState.quests || {};
        saveState.inventory = saveState.inventory || {};
        if (!Array.isArray(saveState.quests.completed)) saveState.quests.completed = [];
        if (!Array.isArray(saveState.inventory.keepsakes)) saveState.inventory.keepsakes = [];

        const f = saveState.friendship[name] || { points: 0, gifted: false, invited: false };
        f.points = f.points || 0;
        const questBonus = saveState.quests.completed.length > 0 && !f.helpedAck ? 1 : 0;
        if (questBonus) f.helpedAck = true;
        f.points += 1 + questBonus;
        saveState.friendship[name] = f;

        let msg = line;
        let actionBtn = null;

        if (f.points <= 1 + questBonus) {
          msg = questBonus
            ? `Word travels fast, Jhanku! Thank you for helping around town. ${line}`
            : `${line} It is a pleasure to meet you, Jhanku!`;
        } else if (f.points >= 2 && !f.gifted) {
          const gift = GIFT_BY_NPC[name] || 'Town Keepsake';
          f.gifted = true;
          saveState.gold = (saveState.gold || 0) + 15;
          if (!saveState.inventory.keepsakes.includes(gift)) {
            saveState.inventory.keepsakes.push(gift);
          }
          msg = `Good to see you again, my friend Jhanku! Please take this gift: ${gift} (+15g).`;
        } else if (f.points >= 3) {
          f.invited = true;
          if (env.isNight() && home.isShop) {
            msg = `You are always welcome at ${home.name}, dear friend Jhanku, though the shop is closed and locked for the night—come visit during the day!`;
          } else {
            msg = `You are always welcome here, dear friend Jhanku! Please, come visit me inside ${home.name} anytime.`;
            actionBtn = {
              label: `Visit ${home.name}`,
              onClick: () => {
                if (env.isNight() && home.isShop) {
                  hud.openDialogue(name, `${role} · Closed for the Night`, `${home.name} just closed its doors for the night, Jhanku. Come visit during the day!`);
                  return;
                }
                player.pos.copy(home.insidePos);
                player.velY = 0;
                hud.closeDialogue();
              },
            };
          }
        } else {
          msg = `Lovely to see you again, Jhanku! ${line}`;
        }

        persistSaveState(saveState);
        if (onProgressChange) onProgressChange();
        const level = Math.min(3, f.points);
        hud.openDialogue(name, `${role} · Friendship ★${level}/3`, msg, null, actionBtn);
      },
    });
  });

  // Small Pigeons perched on rooftops
  const pigeons = [];
  const pigeonBodyMat = new THREE.MeshStandardMaterial({ color: '#9aa4b0', roughness: 0.7 });
  const pigeonWingMat = new THREE.MeshStandardMaterial({ color: '#6b7480', roughness: 0.75 });
  for (let i = 0; i < Math.min(18, rooftopPerches.length); i++) {
    const p = rooftopPerches[i];
    const pg = new THREE.Group();
    pg.position.copy(p);
    pg.rotation.y = Math.random() * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), pigeonBodyMat);
    b.scale.set(0.8, 0.8, 1.3);
    pg.add(b);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), pigeonBodyMat);
    hd.position.set(0, 0.09, 0.1);
    pg.add(hd);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.15), pigeonWingMat);
    wingL.position.set(-0.08, 0.02, -0.02);
    const wingR = wingL.clone();
    wingR.position.x = 0.08;
    pg.add(wingL, wingR);
    scene.add(pg);
    pigeons.push({ pg, hd, wingL, wingR, phase: Math.random() * 10 });
  }

  function dampLimbsToZero(rig, dt) {
    rig.legL.rotation.x = THREE.MathUtils.damp(rig.legL.rotation.x, 0, 10, dt);
    rig.legR.rotation.x = THREE.MathUtils.damp(rig.legR.rotation.x, 0, 10, dt);
    rig.armL.rotation.x = THREE.MathUtils.damp(rig.armL.rotation.x, 0, 10, dt);
    rig.armR.rotation.x = THREE.MathUtils.damp(rig.armR.rotation.x, 0, 10, dt);
  }

  function update(dt, playerPos = null) {
    const goIndoors = env.isNight() || env.weather === 'rainy';
    for (const n of npcs) {
      n.phase += dt;
      if (n.bowTimer > 0) {
        n.bowTimer -= dt;
        n.rig.spine.rotation.x = THREE.MathUtils.damp(n.rig.spine.rotation.x, 0.55, 10, dt);
        dampLimbsToZero(n.rig, dt);
        n.stuckTimer = 0;
        n.lastCheckPos.copy(n.rig.root.position);
        continue;
      }
      n.rig.spine.rotation.x = THREE.MathUtils.damp(n.rig.spine.rotation.x, 0, 10, dt);

      if (playerPos && n.rig.root.position.distanceTo(playerPos) < 3.2) {
        const dx = playerPos.x - n.rig.root.position.x;
        const dz = playerPos.z - n.rig.root.position.z;
        n.rig.root.rotation.y = Math.atan2(dx, dz);
        dampLimbsToZero(n.rig, dt);
        n.stuckTimer = 0;
        n.lastCheckPos.copy(n.rig.root.position);
        continue;
      }

      if (goIndoors) {
        if (!n.wasIndoors) {
          n.wasIndoors = true;
          n.waitTimer = 0;
          const distInside = Math.hypot(n.home.insidePos.x - n.rig.root.position.x, n.home.insidePos.z - n.rig.root.position.z);
          n.indoorStage = distInside < 3.4 ? 'inside' : 'door';
        }
        if (n.indoorStage === 'door') {
          const distDoor = Math.hypot(n.home.doorPos.x - n.rig.root.position.x, n.home.doorPos.z - n.rig.root.position.z);
          if (distDoor < 1.2) n.indoorStage = 'inside';
        }
        n.target.copy(n.indoorStage === 'door' ? n.home.doorPos : n.home.insidePos);
      } else {
        if (n.wasIndoors) {
          n.wasIndoors = false;
          n.indoorStage = 'door';
          n.waitTimer = 0;
          const distInside = Math.hypot(n.home.insidePos.x - n.rig.root.position.x, n.home.insidePos.z - n.rig.root.position.z);
          if (distInside < 3.6) {
            n.target.copy(n.home.doorPos);
          } else {
            const nextPt = pickOutdoorPoint(76, 64);
            n.target.set(nextPt.x, 2, nextPt.z);
          }
        }
        if (n.waitTimer > 0) {
          n.waitTimer -= dt;
          dampLimbsToZero(n.rig, dt);
          n.stuckTimer = 0;
          n.lastCheckPos.copy(n.rig.root.position);
          continue;
        }
      }

      const dx = n.target.x - n.rig.root.position.x;
      const dz = n.target.z - n.rig.root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.7) {
        n.stuckTimer = 0;
        n.lastCheckPos.copy(n.rig.root.position);
        if (!goIndoors) {
          n.waitTimer = 3 + Math.random() * 5;
          const nextPt = pickOutdoorPoint(76, 64);
          n.target.set(nextPt.x, 2, nextPt.z);
        } else if (n.indoorStage === 'door') {
          n.indoorStage = 'inside';
          n.target.copy(n.home.insidePos);
        } else {
          dampLimbsToZero(n.rig, dt);
        }
      } else {
        const spd = goIndoors ? 3.2 : 2.0;
        let mx = dx / dist;
        let mz = dz / dist;
        [mx, mz] = blendSteerDir(mx, mz, dt, n);
        n.rig.root.position.x += mx * spd * dt;
        n.rig.root.position.z += mz * spd * dt;
        resolveNpcSteer(physics, n.rig.root.position, 0.35, 1.6, mx, mz, spd * dt, n, 2.5);
        n.rig.root.position.y = getNpcGroundY(physics, n.rig.root.position.x, n.rig.root.position.z, n.rig.root.position.y);
        n.rig.root.rotation.y = Math.atan2(mx, mz);
        const sw = Math.sin(n.phase * 6.5) * 0.45;
        n.rig.legL.rotation.x = sw;
        n.rig.legR.rotation.x = -sw;
        n.rig.armL.rotation.x = -sw * 0.6;
        n.rig.armR.rotation.x = sw * 0.6;

        n.stuckTimer += dt;
        if (n.stuckTimer >= 1.5) {
          const moved = Math.hypot(n.rig.root.position.x - n.lastCheckPos.x, n.rig.root.position.z - n.lastCheckPos.z);
          if (moved < 0.15) {
            if (goIndoors && n.indoorStage === 'inside') {
              // Step through closed shop doorway when heading inside for the night
              n.rig.root.position.copy(n.home.insidePos);
            } else if (goIndoors) {
              n.steerDir *= -1;
              n.steerTimer = 2.5;
            } else {
              n.steerDir *= -1;
              n.steerTimer = 2.5;
              const nextPt = pickOutdoorPoint(76, 64);
              n.target.set(nextPt.x, 2, nextPt.z);
            }
          }
          n.stuckTimer = 0;
          n.lastCheckPos.copy(n.rig.root.position);
        }
      }
    }

    for (const p of pigeons) {
      p.phase += dt;
      p.hd.position.z = 0.1 + Math.max(0, Math.sin(p.phase * 4)) * 0.03;
      const flutter = Math.sin(p.phase * 18) * 0.25 * (Math.sin(p.phase * 0.9) > 0.85 ? 1 : 0);
      p.wingL.rotation.z = flutter;
      p.wingR.rotation.z = -flutter;
    }
  }

  return { update, createHumanNPCMesh };
}
