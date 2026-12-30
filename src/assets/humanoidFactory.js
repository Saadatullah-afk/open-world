import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

const loader = new GLTFLoader();
const gltfCache = new Map();

const ROLE_URLS = {
  guard: './models/npcs/guard.glb',
  merchant: './models/npcs/merchant.glb',
  townswoman: './models/npcs/townswoman.glb',
  elder: './models/npcs/elder.glb',
  worker: './models/npcs/worker.glb',
  elf: './models/npcs/elf.glb',
  jhanku: './models/jhanku.glb',
};

function loadRoleGltf(role) {
  const url = ROLE_URLS[role] || ROLE_URLS.merchant;
  if (!gltfCache.has(url)) {
    const p = new Promise((resolve, reject) => {
      loader.load(url, resolve, undefined, reject);
    });
    gltfCache.set(url, p);
  }
  return gltfCache.get(url);
}

function findBone(root, candidates) {
  let found = null;
  root.traverse((obj) => {
    if (found) return;
    if (!obj.isBone && !obj.name) return;
    const n = obj.name.toLowerCase();
    for (const c of candidates) {
      if (n === c || n.endsWith(':' + c) || n.endsWith('_' + c) || n.includes(c)) {
        found = obj;
        return;
      }
    }
  });
  return found;
}

function createSculptedElfEar(side, color = '#edc5a6') {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.024);
  shape.quadraticCurveTo(0.055, -0.015, 0.115, 0.042);
  shape.quadraticCurveTo(0.06, 0.032, 0, 0.028);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.01,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  geo.center();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.62 });
  const ear = new THREE.Mesh(geo, mat);
  ear.position.set(side * 0.09, 0.075, -0.005);
  ear.rotation.y = side === 1 ? -0.35 : Math.PI + 0.35;
  ear.rotation.z = side * 0.18;
  return ear;
}

function createElegantElfHat(hatColor) {
  const hatGroup = new THREE.Group();
  const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.68, side: THREE.DoubleSide });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#dfb863', roughness: 0.35, metalness: 0.55 });

  // Curved feathered bard/ranger hat via LatheGeometry (no cylinder/box silhouette)
  const pts = [
    new THREE.Vector2(0.002, 0.24),
    new THREE.Vector2(0.06, 0.16),
    new THREE.Vector2(0.11, 0.06),
    new THREE.Vector2(0.13, 0.01),
    new THREE.Vector2(0.24, -0.015),
    new THREE.Vector2(0.22, -0.028),
    new THREE.Vector2(0.11, -0.005),
  ];
  const brimCrown = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), hatMat);
  brimCrown.castShadow = true;
  hatGroup.add(brimCrown);

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.012, 8, 20), trimMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.022;
  hatGroup.add(band);

  // Elegant angled feather
  const featherShape = new THREE.Shape();
  featherShape.moveTo(0, 0);
  featherShape.quadraticCurveTo(0.035, 0.09, 0.01, 0.21);
  featherShape.quadraticCurveTo(-0.025, 0.1, 0, 0);
  const feather = new THREE.Mesh(
    new THREE.ShapeGeometry(featherShape),
    new THREE.MeshStandardMaterial({ color: '#f3ecd2', roughness: 0.6, side: THREE.DoubleSide })
  );
  feather.position.set(0.11, 0.03, -0.02);
  feather.rotation.z = -0.35;
  feather.rotation.y = 0.4;
  hatGroup.add(feather);

  hatGroup.position.set(0, 0.16, 0.0);
  return hatGroup;
}

export const npcCombatTargets = [];

export function createRiggedNPC({
  role = 'merchant',
  tunicColor = '#6b5344',
  hatColor = null,
  isElf = false,
  displayName = '',
}) {
  const root = new THREE.Group();
  root.name = `RiggedNPC_${role}`;

  // Lightweight transform stubs for backward compatibility with existing NPC scripts (zero primitive meshes!)
  const hips = new THREE.Group();
  const spine = new THREE.Group();
  const headGroup = new THREE.Group();
  const armL = new THREE.Group();
  const armR = new THREE.Group();
  const legL = new THREE.Group();
  const legR = new THREE.Group();
  root.add(hips);
  hips.add(spine);
  spine.add(headGroup, armL, armR);
  hips.add(legL, legR);

  let model = null;
  let mixer = null;
  let activeName = null;
  let headBone = null;
  let hatGroup = null;
  let hatBaseY = 0.16;
  const actions = {};

  const rig = {
    root,
    hips,
    spine,
    headGroup,
    hatGroup: null,
    armL,
    armR,
    legL,
    legR,
    isLoaded: false,
    alive: true,
    hp: 2,
    maxHp: 2,
    respawnTimer: 0,
    hitFlash: 0,
    displayName: displayName || role,
    takeDamage(amount = 1) {
      if (!this.alive) return false;
      this.hp -= amount;
      this.hitFlash = 0.22;
      if (this.hp <= 0) {
        this.hp = 0;
        this.alive = false;
        this.respawnTimer = 45;
        return true;
      }
      return false;
    },
    updateAnim(dt, state = {}) {
      if (!this.alive) {
        this.respawnTimer -= dt;
        // Smooth collapse to the ground when defeated
        root.rotation.x = THREE.MathUtils.damp(root.rotation.x, -Math.PI / 2, 7, dt);
        if (this.respawnTimer <= 0) {
          this.alive = true;
          this.hp = this.maxHp;
          root.rotation.x = 0;
        }
        return;
      }
      if (Math.abs(root.rotation.x) > 0.001) {
        root.rotation.x = THREE.MathUtils.damp(root.rotation.x, 0, 10, dt);
      }
      if (this.hitFlash > 0) {
        this.hitFlash -= dt;
      }
      if (!mixer || !model) return;
      const {
        moving = false,
        speed = 0,
        sitting = false,
        bowing = false,
        waving = false,
        interacting = false,
        hatRemoved = false,
      } = state;

      let desired = 'idle';
      let fade = 0.24;
      let timeScale = 1.0;

      if (bowing && actions.bow) {
        desired = 'bow';
        fade = 0.2;
      } else if (waving && actions.wave) {
        desired = 'wave';
        fade = 0.22;
      } else if (interacting && actions.interact) {
        desired = 'interact';
        fade = 0.22;
      } else if (sitting && actions.sit) {
        desired = 'sit';
        fade = 0.28;
      } else if (moving && actions.walk) {
        desired = 'walk';
        timeScale = THREE.MathUtils.clamp((speed || 1.8) / 2.2, 0.7, 1.3);
        fade = 0.22;
      } else if (actions.idle) {
        desired = 'idle';
        fade = 0.25;
      }

      if (!actions[desired]) {
        desired = actions.idle ? 'idle' : Object.keys(actions)[0];
      }

      if (desired && actions[desired]) {
        const next = actions[desired];
        next.setEffectiveTimeScale(timeScale);
        if (activeName !== desired) {
          const prev = activeName ? actions[activeName] : null;
          next.reset();
          next.setEffectiveWeight(1);
          next.enabled = true;
          next.play();
          if (prev && prev !== next) {
            prev.crossFadeTo(next, fade, false);
          }
          activeName = desired;
        }
      }

      // Smooth removable hat animation for Elves attached to Mixamo Head bone
      if (hatGroup && headBone) {
        const targetY = hatRemoved ? hatBaseY + 0.22 : hatBaseY;
        const targetX = hatRemoved ? 0.22 : 0;
        const targetRotZ = hatRemoved ? -0.6 : 0;
        hatGroup.position.y = THREE.MathUtils.damp(hatGroup.position.y, targetY, 9, dt);
        hatGroup.position.x = THREE.MathUtils.damp(hatGroup.position.x, targetX, 9, dt);
        hatGroup.rotation.z = THREE.MathUtils.damp(hatGroup.rotation.z, targetRotZ, 9, dt);
      }

      mixer.update(dt);
    },
  };

  loadRoleGltf(role)
    .then((gltf) => {
      model = SkeletonUtils.clone(gltf.scene);
      model.name = `NPCModel_${role}`;

      const tint = new THREE.Color(tunicColor || '#ffffff');
      const white = new THREE.Color('#ffffff');
      const blendTint = white.clone().lerp(tint, 0.22);

      model.traverse((obj) => {
        if (!obj.isMesh) return;
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.frustumCulled = false;

        const meshName = (obj.name || '').toLowerCase();
        const isEyelash = meshName.includes('eyelash');
        const isHair = meshName.includes('hair');
        const isEye = meshName.includes('eye') && !isEyelash;
        const isSkin = meshName.includes('body') || meshName.includes('head') || meshName.includes('skin');

        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        const cloned = mats.map((m) => {
          if (!m) return m;
          const mat = m.clone();
          if (isEyelash || isHair) {
            mat.alphaTest = isEyelash ? 0.25 : 0.15;
            mat.side = THREE.DoubleSide;
            mat.metalness = 0.0;
          } else if (isEye) {
            mat.roughness = 0.15;
            mat.metalness = 0.05;
          } else {
            // Prevent Mixamo FBX metallicFactor (0.5-1.0) from turning characters black without an HDR envMap
            mat.metalness = role === 'guard' ? 0.32 : 0.03;
            mat.roughness = Math.max(0.56, Math.min(0.88, mat.roughness ?? 0.75));
            if (!isSkin && mat.color && role !== 'guard') {
              mat.color.multiply(blendTint);
            }
          }
          mat.needsUpdate = true;
          return mat;
        });
        obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
      });

      const box = new THREE.Box3().setFromObject(model);
      if (Number.isFinite(box.min.y)) {
        model.position.y -= box.min.y;
      }

      root.add(model);

      // Attach pointed ears & removable feathered hat to Head bone for Elves
      if (isElf) {
        headBone = findBone(model, ['head']);
        if (headBone) {
          // Determine approximate bone scale so ears/hat fit Mixamo 1x or 100x bone spaces cleanly
          const boneWorldScale = new THREE.Vector3();
          headBone.getWorldScale(boneWorldScale);
          const invScale = boneWorldScale.x > 0.001 ? 1 / boneWorldScale.x : 1;

          const elfAttach = new THREE.Group();
          elfAttach.scale.setScalar(invScale * 0.95);
          elfAttach.add(createSculptedElfEar(-1));
          elfAttach.add(createSculptedElfEar(1));
          if (hatColor) {
            hatGroup = createElegantElfHat(hatColor);
            hatBaseY = hatGroup.position.y;
            elfAttach.add(hatGroup);
            rig.hatGroup = hatGroup;
          }
          headBone.add(elfAttach);
        }
      }

      // Initialize AnimationMixer with independent action instances
      mixer = new THREE.AnimationMixer(model);
      for (const clip of gltf.animations || []) {
        const key = clip.name.toLowerCase();
        const action = mixer.clipAction(clip);
        if (key === 'bow' || key === 'interact') {
          action.setLoop(THREE.LoopOnce, 1);
          action.clampWhenFinished = true;
        } else {
          action.setLoop(THREE.LoopRepeat, Infinity);
        }
        actions[key] = action;
      }

      if (actions.idle) {
        actions.idle.play();
        activeName = 'idle';
      } else {
        const first = Object.keys(actions)[0];
        if (first) {
          actions[first].play();
          activeName = first;
        }
      }

      // Stagger initial idle animation phase so NPCs never move in creepy unison
      if (mixer && activeName && actions[activeName]) {
        actions[activeName].time = Math.random() * (actions[activeName].getClip().duration || 2);
        mixer.update(0);
      }

      rig.isLoaded = true;
      npcCombatTargets.push(rig);
    })
    .catch((err) => {
      console.error(`[RiggedNPC:${role}] Failed to load GLB:`, err);
    });

  return rig;
}
