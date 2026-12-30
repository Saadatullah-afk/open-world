import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { createTextureLibrary } from './assets/textures.js';
import { createTerrain, getHeightAt, getLocationInfo, WATER_LEVEL } from './world/terrain.js';
import { PhysicsWorld } from './world/physics.js';
import { ThirdPersonCamera } from './world/camera.js';
import { EnvironmentSystem } from './world/environment.js';
import { loadSaveState, persistSaveState } from './world/saveState.js';
import { createJhankuCharacter } from './assets/characterKay.js';
import { createShooterSystem } from './combat/shooter.js';
import { npcCombatTargets } from './assets/humanoidFactory.js';
import { createMedievalTown } from './assets/town.js';
import { createBobCat, createTownspeopleAndPigeons } from './assets/npcs.js';
import { createRiverBridgeAndForest } from './assets/nature.js';
import { createMonumentalCastle } from './assets/castle.js';
import { createSnowyMountainsAndDragon } from './assets/mountains.js';
import { createMount } from './assets/mount.js';
import { HudSystem } from './ui/hud.js';

const root = document.getElementById('game-root');

// Renderer with soft shadows & ACES Filmic tone mapping
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.domElement.id = 'game-canvas';
root.appendChild(renderer.domElement);

// Scene & Camera
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.25, 1100);

// Post-Processing Pipeline (RenderPass -> Subtle UnrealBloomPass -> OutputPass)
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.28, 0.55, 0.88);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// Core Systems
const texLib = createTextureLibrary();
const physics = new PhysicsWorld();
const env = new EnvironmentSystem(scene);
const camCtrl = new ThirdPersonCamera(camera, renderer.domElement);
const hud = new HudSystem(root, env);
const saveState = loadSaveState();

let jhanku = null;
let town = null;
function refreshQuestUI() {
  const names = ["Mayor's Brass Compass", "Baker's Silver Whisk", "Scribe's Starlight Quill"];
  const s = saveState.quests.bobStage;
  let obj = 'All of Bob’s town quests complete!';
  if (s < names.length) {
    if (!saveState.quests.bobActive) obj = 'Talk to Bob the cat in Oakhaven Square (E)';
    else if (!saveState.quests.bobFoundItem) obj = `Follow Bob & pick up: ${names[s]} (E)`;
    else obj = `Return ${names[s]} to Bob (E)`;
  }
  hud.updateQuestUI(saveState, obj);
  if (jhanku) jhanku.setOutfit(saveState.outfits.equipped || 'adventurer');
  if (town && town.syncHouseDecor) town.syncHouseDecor();
  hud.updateHouseUI(saveState, (itemId) => {
    const arr = saveState.jhankuHouse.placed;
    const idx = arr.indexOf(itemId);
    if (idx >= 0) arr.splice(idx, 1);
    else arr.push(itemId);
    persistSaveState(saveState);
    refreshQuestUI();
  });
  hud.updateOutfitsUI(saveState, (id, spendGold) => {
    if (spendGold && saveState.gold < 60) return;
    if (spendGold) saveState.gold -= 60;
    if (!saveState.outfits.unlocked.includes(id)) saveState.outfits.unlocked.push(id);
    saveState.outfits.equipped = id;
    persistSaveState(saveState);
    refreshQuestUI();
  });
}

// Terrain
const terrain = createTerrain(texLib);
scene.add(terrain);

// World Geometry Group for camera collision checks
const cameraColliders = [terrain];
const landmarks = [];
const interactables = [];

// Stage 2: Oakhaven Medieval Town (30 varied enterable furnished houses, Bob, townspeople, pigeons)
town = createMedievalTown(scene, texLib, physics, env, landmarks, interactables, saveState, refreshQuestUI);
cameraColliders.push(town.townGroup);
const bobCat = createBobCat(scene, town.housesMeta, interactables, landmarks, saveState, refreshQuestUI, physics);
const townsfolk = createTownspeopleAndPigeons(scene, town.housesMeta, town.rooftopPerches, env, interactables, saveState, refreshQuestUI, physics);

// Stage 3: Reflective River, Arched Bridge, Dense Elven Forest & Whispering Leaf Pub/Café
const nature = createRiverBridgeAndForest(scene, texLib, physics, env, landmarks, interactables, saveState, refreshQuestUI);
cameraColliders.push(nature.group);

// Stage 4: Monumental 300-Meter Castle, Throne Room, Residents & Climbable Tower Staircase
const castle = createMonumentalCastle(scene, texLib, physics, env, landmarks, interactables, saveState, () => {
  persistSaveState(saveState);
  refreshQuestUI();
});
cameraColliders.push(castle.group);

// Stage 5: Snowy Mountains & Large Sleeping White Dragon
const mountains = createSnowyMountainsAndDragon(scene, texLib, physics, landmarks, interactables, saveState, () => {
  persistSaveState(saveState);
  refreshQuestUI();
});
cameraColliders.push(mountains.group);

function findSafeDismountPos(originPos, yaw, dist = 1.6, radius = 0.45, height = 1.65) {
  const angles = [yaw + Math.PI / 2, yaw - Math.PI / 2, yaw + Math.PI, yaw, 0, Math.PI / 2, -Math.PI / 2, Math.PI];
  for (const ang of angles) {
    const cand = new THREE.Vector3(
      originPos.x + Math.sin(ang) * dist,
      originPos.y,
      originPos.z + Math.cos(ang) * dist
    );
    const before = cand.clone();
    physics.resolveHorizontal(cand, radius, height);
    if (cand.distanceTo(before) < 0.25) {
      cand.y = physics.getGroundY(cand.x, cand.z, originPos.y + 1.5, 1.5);
      return cand;
    }
  }
  const fallback = originPos.clone();
  physics.resolveHorizontal(fallback, radius, height);
  fallback.y = physics.getGroundY(fallback.x, fallback.z, originPos.y + 1.5, 1.5);
  return fallback;
}

function moveAndResolveHorizontal(pos, dx, dz, radius, height) {
  const dist = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(dist / 0.18));
  const sx = dx / steps;
  const sz = dz / steps;
  for (let i = 0; i < steps; i++) {
    pos.x += sx;
    pos.z += sz;
    physics.resolveHorizontal(pos, radius, height);
  }
}

// Feature 8: Rideable Royal Mount
const mount = createMount(scene, landmarks, interactables, physics);
let mountVelY = 0;
const mountInteract = {
  pos: mount.pos,
  radius: 3.4,
  label: 'Ride Horse (E / R)',
  onInteract: (pl) => {
    pl.ridingMount = !pl.ridingMount;
    pl.sit = pl.ridingMount;
    pl.crouch = false;
    pl.lieDown = false;
    pl.sitTarget = null;
    if (pl.ridingMount) {
      pl.velY = 0;
      mount.setColliderActive(false);
    } else {
      mountVelY = pl.velY;
      pl.velY = 0;
      mount.setColliderActive(true);
      pl.pos.copy(findSafeDismountPos(mount.pos, pl.yaw, 1.75));
    }
  },
};
interactables.push(mountInteract);

// Playable Heroine: Kareema ("Jhanku")
jhanku = createJhankuCharacter();
refreshQuestUI();
const startY = getHeightAt(0, 14);
jhanku.root.position.set(0, startY, 14);
scene.add(jhanku.root);

// Player State
const player = {
  pos: jhanku.root.position,
  velY: 0,
  yaw: Math.PI,
  speed: 0,
  grounded: true,
  crouch: false,
  lieDown: false,
  sit: false,
  sitTarget: null,
  petTimer: 0,
  ridingMount: false,
  ridingDragon: false,
};

// Photo Mode free camera state
const photoCam = {
  pos: new THREE.Vector3(),
  look: new THREE.Vector3(),
};

hud.onPhotoToggle = (active) => {
  if (active) {
    photoCam.pos.copy(camera.position);
  }
};

hud.onPhotoSnap = () => {
  composer.render();
  const dataUrl = renderer.domElement.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `jhanku-realm-${Date.now()}.png`;
  a.click();
  hud.showPhotoToast('Screenshot saved!');
};

// Feature: Arcane Flintlock Pistol Shooting & Target Elimination
const shooter = createShooterSystem(scene, camera, physics, npcCombatTargets, (target, killed, headshot, totalKills) => {
  if (killed) {
    saveState.gold += 15;
    persistSaveState(saveState);
    refreshQuestUI();
    hud.showCombatToast(
      headshot
        ? `HEADSHOT! Defeated ${target.displayName} (+15g · Kills: ${totalKills})`
        : `Defeated ${target.displayName} (+15g · Kills: ${totalKills})`,
      true
    );
  } else {
    hud.showCombatToast(`Hit ${target.displayName}! (${target.hp}/${target.maxHp} HP)`, false);
  }
});

function fireFlintlock() {
  if (hud.isStartOpen() || hud.photoMode || hud.mapOpen || hud.dialogueOpen || hud.isAnyModalOpen()) return;
  if (player.sit || player.lieDown || player.ridingDragon) return;
  // Face the aim direction when firing
  player.yaw = camCtrl.yaw + Math.PI;
  jhanku.root.rotation.y = player.yaw;
  shooter.fire(jhanku, player.yaw);
}

// Input State
const keys = {};
window.addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
});
window.addEventListener('keydown', (e) => {
  if (hud.isStartOpen()) return;
  const code = e.code;
  if (code === 'Tab' || (code === 'KeyM' && !e.repeat)) {
    e.preventDefault();
    if (!hud.photoMode) {
      if (hud.dialogueOpen) hud.closeDialogue();
      hud.toggleMap();
    }
    return;
  }
  if (code === 'Escape') {
    hud.closeDialogue();
    if (hud.mapOpen) hud.toggleMap(false);
    if (hud.photoMode) hud.togglePhotoMode(false);
    hud.closeModals();
    return;
  }
  keys[code] = true;
  if (e.repeat) return;

  if (hud.dialogueOpen) {
    if (code === 'KeyE' || code === 'Space' || code === 'Enter') {
      hud.closeDialogue();
    }
    return;
  }

  if (code === 'KeyP') {
    hud.togglePhotoMode();
    return;
  }
  if (hud.photoMode && code === 'KeyH') {
    hud.togglePhotoHudVisibility();
    return;
  }
  if (hud.photoMode) return;

  if (code === 'KeyJ') {
    hud.toggleQuests();
    return;
  }
  if (code === 'KeyO') {
    hud.toggleOutfits();
    return;
  }
  if (code === 'KeyB') {
    hud.toggleHouseDecor();
    return;
  }
  if (hud.mapOpen || hud.isAnyModalOpen()) return;
  if (code === 'KeyR') {
    if (player.ridingDragon) return;
    if (player.ridingMount) {
      mountInteract.onInteract(player);
    } else if (player.pos.distanceTo(mount.pos) < 3.6) {
      mountInteract.onInteract(player);
    } else if (player.pos.distanceTo(mount.pos) < 18) {
      const targetPos = findSafeDismountPos(player.pos, player.yaw, 1.8, 0.72, 2.0);
      mount.pos.copy(targetPos);
      mountVelY = 0;
    }
    return;
  }
  if (code === 'KeyF') {
    if (player.ridingMount || player.ridingDragon || player.sit) return;
    const nearest = getNearestInteractable();
    if (nearest && nearest.label.includes('Fish')) {
      nearest.onInteract(player, hud);
    }
    return;
  }
  if (code === 'KeyC') {
    if (player.ridingDragon || player.ridingMount) return;
    player.crouch = !player.crouch;
    if (player.crouch) player.lieDown = false;
    player.sit = false;
    player.sitTarget = null;
  } else if (code === 'KeyX') {
    if (player.ridingDragon || player.ridingMount) return;
    player.lieDown = !player.lieDown;
    if (player.lieDown) player.crouch = false;
    player.sit = false;
    player.sitTarget = null;
  } else if (code === 'Space') {
    if (player.ridingDragon) return;
    if (player.ridingMount) {
      if (player.grounded) {
        player.velY = 9.2;
        player.grounded = false;
      }
    } else if (player.sit) {
      player.sit = false;
      player.sitTarget = null;
    } else if (player.grounded) {
      player.lieDown = false;
      player.crouch = false;
      player.velY = 8.4;
      player.grounded = false;
    }
  } else if (code === 'KeyE') {
    handleInteract();
  } else if (code === 'KeyG') {
    fireFlintlock();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

function tryPointerLock() {
  try {
    const res = renderer.domElement.requestPointerLock?.();
    if (res && typeof res.catch === 'function') {
      res.catch(() => {});
    }
  } catch {
    // Fallback to mouse-drag orbit when pointer lock is unavailable
  }
}

hud.onStartClick(() => {
  tryPointerLock();
});

renderer.domElement.addEventListener('click', () => {
  if (!hud.isStartOpen() && !hud.photoMode && !hud.mapOpen && !hud.dialogueOpen && !hud.isAnyModalOpen() && document.pointerLockElement !== renderer.domElement) {
    tryPointerLock();
  }
});

renderer.domElement.addEventListener('mousedown', (e) => {
  if (e.button === 0 && document.pointerLockElement === renderer.domElement) {
    fireFlintlock();
  }
});

function getNearestInteractable() {
  let best = null;
  let bestDist = Infinity;
  for (const item of interactables) {
    if (item.active === false) continue;
    const d = player.pos.distanceTo(item.pos);
    const maxR = item.radius || 3.2;
    if (d < maxR && d < bestDist) {
      bestDist = d;
      best = item;
    }
  }
  return best;
}

function isPlayerSheltered(pos) {
  for (const h of town.housesMeta) {
    const dx = pos.x - h.x;
    const dz = pos.z - h.z;
    const c = Math.cos(-h.rot);
    const s = Math.sin(-h.rot);
    const lx = dx * c - dz * s;
    const lz = dx * s + dz * c;
    if (Math.abs(lx) < h.w * 0.5 && Math.abs(lz) < h.d * 0.5) return true;
  }
  if (Math.hypot(pos.x - 10.5, pos.z - 27.5) < 4.2) return true; // Jhanku's cottage
  if (Math.abs(pos.x) < 22 && pos.z < -200 && pos.z > -286 && pos.y < 26) return true; // Keep interior
  if (Math.hypot(pos.x - 245, pos.z - 18) < 8.5) return true; // Whispering Leaf Café
  if (Math.hypot(pos.x - 215, pos.z + 36) < 4.0 || Math.hypot(pos.x - 282, pos.z + 28) < 4.0 || Math.hypot(pos.x - 275, pos.z - 56) < 4.0) return true;
  return false;
}

function handleInteract() {
  if (player.ridingDragon) {
    const dPos = mountains.dragon.position;
    const groundAtDragon = physics.getGroundY(dPos.x, dPos.z, dPos.y + 4, 2);
    if (groundAtDragon < WATER_LEVEL) {
      hud.openDialogue('Frostwing', 'Over Water', 'Fly over solid ground before landing and dismounting!');
      return;
    }
    if (dPos.y > groundAtDragon + 8.0) {
      hud.openDialogue('Frostwing', 'In Flight', 'Descend closer to the ground (hold C) before dismounting!');
      return;
    }
    player.ridingDragon = false;
    player.sit = false;
    mountains.setFlyingState(false);
    player.pos.copy(findSafeDismountPos(dPos, player.yaw, 8.0));
    player.velY = 0;
    return;
  }
  if (player.ridingMount) {
    mountInteract.onInteract(player);
    return;
  }
  if (player.sit) {
    player.sit = false;
    player.sitTarget = null;
    return;
  }
  const target = getNearestInteractable();
  if (target && target.onInteract) {
    target.onInteract(player, hud);
  }
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

// Main Loop
const clock = new THREE.Clock();
let hudTick = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());

  if (hud.photoMode) {
    if (!hud.dialogueOpen && !hud.mapOpen && !hud.isAnyModalOpen()) {
      const fSpeed = (keys['ShiftLeft'] || keys['ShiftRight']) ? 22 : 10;
      const sinY = Math.sin(camCtrl.yaw);
      const cosY = Math.cos(camCtrl.yaw);
      let mx = 0, mz = 0, my = 0;
      if (keys['KeyW']) mz -= 1;
      if (keys['KeyS']) mz += 1;
      if (keys['KeyA']) mx -= 1;
      if (keys['KeyD']) mx += 1;
      if (keys['Space']) my += 1;
      if (keys['KeyC']) my -= 1;
      const mLen = Math.hypot(mx, mz);
      if (mLen > 0) {
        mx /= mLen;
        mz /= mLen;
      }
      photoCam.pos.x = THREE.MathUtils.clamp(photoCam.pos.x + (mx * cosY + mz * sinY) * fSpeed * dt, -395, 395);
      photoCam.pos.z = THREE.MathUtils.clamp(photoCam.pos.z + (-mx * sinY + mz * cosY) * fSpeed * dt, -395, 395);
      const minPhotoY = Math.max(WATER_LEVEL + 0.35, getHeightAt(photoCam.pos.x, photoCam.pos.z) + 0.5);
      photoCam.pos.y = THREE.MathUtils.clamp(photoCam.pos.y + my * fSpeed * dt, minPhotoY, 340);
    }
    const lookDir = new THREE.Vector3(
      -Math.sin(camCtrl.yaw) * Math.cos(camCtrl.pitch),
      -Math.sin(camCtrl.pitch),
      -Math.cos(camCtrl.yaw) * Math.cos(camCtrl.pitch)
    );
    photoCam.look.copy(photoCam.pos).add(lookDir);
    camCtrl.update(dt, player.pos, cameraColliders, null, { pos: photoCam.pos, look: photoCam.look });
    env.update(0, player.pos, isPlayerSheltered(player.pos));
    hud.update(player.pos, camCtrl.yaw, getLocationInfo(player.pos.x, player.pos.z, player.pos.y), 'Photo Mode', landmarks);
    composer.render();
    return;
  }

  // Movement input
  let moveX = 0;
  let moveZ = 0;
  if (!hud.isStartOpen() && !hud.dialogueOpen && !hud.mapOpen && !hud.isAnyModalOpen()) {
    if (keys['KeyW']) moveZ -= 1;
    if (keys['KeyS']) moveZ += 1;
    if (keys['KeyA']) moveX -= 1;
    if (keys['KeyD']) moveX += 1;
  }

  const hasInput = moveX !== 0 || moveZ !== 0;
  if (hasInput && !player.ridingMount && !player.ridingDragon && (player.sit || player.lieDown)) {
    player.sit = false;
    player.sitTarget = null;
    player.lieDown = false;
  }

  const running = Boolean(keys['ShiftLeft'] || keys['ShiftRight']) && !player.crouch;
  const maxSpeed = player.ridingDragon
    ? (running ? 42.0 : 24.0)
    : player.ridingMount
      ? (running ? 17.5 : 9.5)
      : player.crouch
        ? 3.2
        : running
          ? 11.5
          : 6.0;

  let stepX = 0;
  let stepZ = 0;
  if (hasInput && (!player.sit || player.ridingMount || player.ridingDragon)) {
    const len = Math.hypot(moveX, moveZ);
    moveX /= len;
    moveZ /= len;

    // Camera-relative movement direction
    const sinY = Math.sin(camCtrl.yaw);
    const cosY = Math.cos(camCtrl.yaw);
    const worldDX = moveX * cosY + moveZ * sinY;
    const worldDZ = -moveX * sinY + moveZ * cosY;

    player.speed = THREE.MathUtils.damp(player.speed, maxSpeed, 10, dt);
    stepX = worldDX * player.speed * dt;
    stepZ = worldDZ * player.speed * dt;

    const targetYaw = Math.atan2(worldDX, worldDZ);
    let diff = targetYaw - player.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    player.yaw += diff * Math.min(1, dt * 12);
  } else {
    player.speed = THREE.MathUtils.damp(player.speed, 0, 12, dt);
  }

  // Collisions, Flight & Gravity
  if (player.ridingDragon) {
    const dPos = mountains.dragon.position;
    if (!hud.dialogueOpen && !hud.mapOpen && !hud.isAnyModalOpen()) {
      if (keys['Space']) dPos.y += 18 * dt;
      if (keys['KeyC']) dPos.y -= 18 * dt;
    }
    moveAndResolveHorizontal(dPos, stepX, stepZ, 2.2, 4.0);
    dPos.x = THREE.MathUtils.clamp(dPos.x, -390, 390);
    dPos.z = THREE.MathUtils.clamp(dPos.z, -390, 390);
    const minGround = Math.max(WATER_LEVEL + 0.8, physics.getGroundY(dPos.x, dPos.z, dPos.y, 1.5) + 1.2);
    dPos.y = THREE.MathUtils.clamp(dPos.y, minGround, 320);
    mountains.dragon.rotation.y = player.yaw;
    player.pos.set(dPos.x, dPos.y + 4.45, dPos.z);
    player.grounded = false;
  } else if (player.ridingMount) {
    const prevY = mount.pos.y;
    moveAndResolveHorizontal(mount.pos, stepX, stepZ, 0.72, 2.0);
    player.velY -= 22.0 * dt;
    mount.pos.y += player.velY * dt;
    const groundY = physics.getGroundY(mount.pos.x, mount.pos.z, mount.pos.y, 1.0, prevY);
    if (mount.pos.y <= groundY) {
      mount.pos.y = groundY;
      player.velY = 0;
      player.grounded = true;
    } else if (mount.pos.y > groundY + 0.12) {
      player.grounded = false;
    }
    mount.root.rotation.y = player.yaw;
    mount.updateAnimation(dt, player.speed, player.grounded, true);
    player.pos.set(mount.pos.x, mount.pos.y + 1.05, mount.pos.z);
    mountInteract.active = false;
  } else {
    mountInteract.active = true;
    const mPrevY = mount.pos.y;
    const mGroundCheck = physics.getGroundY(mount.pos.x, mount.pos.z, mount.pos.y, 1.0, mPrevY);
    let mountGrounded = true;
    if (mount.pos.y > mGroundCheck) {
      mountVelY -= 22.0 * dt;
      mount.pos.y += mountVelY * dt;
      const mGroundY = physics.getGroundY(mount.pos.x, mount.pos.z, mount.pos.y, 1.0, mPrevY);
      if (mount.pos.y <= mGroundY) {
        mount.pos.y = mGroundY;
        mountVelY = 0;
      } else if (mount.pos.y > mGroundY + 0.12) {
        mountGrounded = false;
      }
    } else {
      if (mount.pos.y < mGroundCheck) mount.pos.y = mGroundCheck;
      mountVelY = 0;
    }
    mount.updateAnimation(dt, 0, mountGrounded, false);
    if (!player.sit) {
      moveAndResolveHorizontal(player.pos, stepX, stepZ, 0.42, player.crouch ? 1.15 : 1.65);

      const prevY = player.pos.y;
      player.velY -= 22.0 * dt;
      player.pos.y += player.velY * dt;

      const groundY = physics.getGroundY(player.pos.x, player.pos.z, player.pos.y, 0.9, prevY);
      if (player.pos.y <= groundY) {
        player.pos.y = groundY;
        player.velY = 0;
        player.grounded = true;
      } else if (player.pos.y > groundY + 0.12) {
        player.grounded = false;
      }
    } else if (player.sitTarget) {
      player.pos.copy(player.sitTarget.pos);
      player.yaw = player.sitTarget.yaw;
    }
  }

  if (player.petTimer > 0) {
    player.petTimer = Math.max(0, player.petTimer - dt);
  }

  jhanku.root.rotation.y = player.yaw;
  jhanku.updateAnimation(dt, {
    speed: player.speed,
    maxSpeed: 11.5,
    grounded: player.grounded,
    crouch: player.crouch,
    lieDown: player.lieDown,
    sit: player.sit,
    pet: player.petTimer,
    yaw: player.yaw,
    ridingMount: player.ridingMount,
    ridingDragon: player.ridingDragon,
  });

  // NPCs, Town, Nature, Castle, Mountains & Environment
  town.update(dt);
  bobCat.update(dt, player.pos);
  townsfolk.update(dt, player.pos);
  nature.update(dt, clock.elapsedTime, player.pos);
  castle.update(dt, clock.elapsedTime);
  mountains.update(dt, clock.elapsedTime);
  shooter.update(dt);
  camCtrl.update(dt, player.pos, cameraColliders, (x, z, y) => physics.getGroundY(x, z, y, 0.5));
  env.update(dt, player.pos, isPlayerSheltered(player.pos));

  mount.landmark.x = mount.pos.x;
  mount.landmark.z = mount.pos.z;

  // HUD updates
  hudTick += dt;
  if (hudTick > 0.05) {
    hudTick = 0;
    const locInfo = getLocationInfo(player.pos.x, player.pos.z, player.pos.y);
    const posture = player.ridingDragon
      ? 'Dragon Flight'
      : player.ridingMount
        ? 'Riding Mount'
      : player.sit
        ? 'Seated'
      : player.lieDown
        ? 'Lying Down'
        : player.crouch
          ? 'Crouching'
          : player.speed > 7.5
            ? 'Running'
            : player.speed > 0.5
              ? 'Walking'
              : 'Standing';
    hud.update(player.pos, camCtrl.yaw, locInfo, posture, landmarks);

    const nearest = (player.sit || player.ridingMount || player.ridingDragon) ? null : getNearestInteractable();
    hud.showInteract(nearest ? nearest.label : null);
    window.__JHANKU_TELEMETRY__ = {
      x: Number(player.pos.x.toFixed(2)),
      y: Number(player.pos.y.toFixed(2)),
      z: Number(player.pos.z.toFixed(2)),
      posture,
      location: locInfo.title,
      gold: saveState.gold,
      nearestInteract: nearest ? nearest.label : null,
      bobPos: { x: Number(bobCat.pos.x.toFixed(2)), z: Number(bobCat.pos.z.toFixed(2)) },
    };
  }

  composer.render();
}

animate();
