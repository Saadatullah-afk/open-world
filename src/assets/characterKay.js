import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createFlintlockPistol } from '../combat/shooter.js';

const MODEL_URL = './models/jhanku.glb';

const OUTFIT_TINTS = {
  adventurer: '#ffffff',
  royal: '#7fa4f2',
  elven: '#83c99b',
  snow: '#d8e6f7',
};

export function createJhankuCharacter() {
  const root = new THREE.Group();
  root.name = 'Jhanku';
  root.userData.isLoaded = false;
  root.userData.clipNames = [];

  let model = null;
  let mixer = null;
  let activeName = null;
  let currentOutfit = 'adventurer';
  let muzzleObj = null;
  let flashMesh = null;
  let flashLight = null;
  let flashTimer = 0;
  let shootRecoil = 0;
  let rightArmBone = null;
  const actions = {};
  const clothMaterials = [];

  const loader = new GLTFLoader();
  loader.load(
    MODEL_URL,
    (gltf) => {
      model = gltf.scene;
      model.name = 'JhankuRiggedModel';

      model.traverse((obj) => {
        if (!obj.isMesh) return;
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.frustumCulled = false;

        const meshName = (obj.name || '').toLowerCase();
        const isEyelash = meshName.includes('eyelash');
        const isEye = meshName.includes('eye') && !isEyelash;
        const isCloth = meshName.includes('cloth');

        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        const cloned = mats.map((m) => {
          if (!m) return m;
          const mat = m.clone();
          if (isEyelash) {
            mat.alphaTest = 0.25;
            mat.transparent = true;
            mat.depthWrite = false;
            mat.side = THREE.DoubleSide;
            mat.metalness = 0.0;
          } else if (isEye) {
            mat.roughness = 0.14;
            mat.metalness = 0.05;
          } else {
            // Mixamo FBX materials often export metallicFactor 0.5-1.0, which renders pitch-black without an HDR envMap
            mat.metalness = 0.05;
            mat.roughness = Math.max(0.55, Math.min(0.85, mat.roughness ?? 0.72));
            if (isCloth) {
              mat.side = THREE.DoubleSide;
              clothMaterials.push({ mat, baseColor: mat.color ? mat.color.clone() : new THREE.Color('#ffffff') });
            }
          }
          mat.needsUpdate = true;
          return mat;
        });
        obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
      });

      // Ensure feet sit cleanly at y = 0 in root local space
      const box = new THREE.Box3().setFromObject(model);
      if (Number.isFinite(box.min.y)) {
        model.position.y -= box.min.y;
      }

      root.add(model);

      // Attach ornate Arcane Flintlock Pistol to Jhanku's RightHand bone
      let rightHandBone = null;
      model.traverse((obj) => {
        const n = (obj.name || '').toLowerCase();
        if (!rightHandBone && n.includes('righthand') && !n.includes('thumb') && !n.includes('index') && !n.includes('middle') && !n.includes('ring') && !n.includes('pinky')) {
          rightHandBone = obj;
        }
        if (!rightArmBone && (n.endsWith(':rightarm') || n.endsWith('rightarm'))) {
          rightArmBone = obj;
        }
      });
      if (rightHandBone) {
        const handScale = new THREE.Vector3();
        rightHandBone.getWorldScale(handScale);
        const inv = handScale.x > 0.001 ? 1 / handScale.x : 1;
        const { pistol, muzzle, flash, flashLight: fl } = createFlintlockPistol();
        pistol.scale.setScalar(inv * 1.15);
        pistol.position.set(0, 0.04 * inv, 0.04 * inv);
        pistol.rotation.set(Math.PI * 0.48, 0, 0);
        rightHandBone.add(pistol);
        muzzleObj = muzzle;
        flashMesh = flash;
        flashLight = fl;
      }

      // Setup AnimationMixer with all exported Mixamo clips
      mixer = new THREE.AnimationMixer(model);
      for (const clip of gltf.animations || []) {
        const key = clip.name.toLowerCase();
        const action = mixer.clipAction(clip);
        if (key === 'jump' || key === 'interact' || key === 'fish_cast') {
          action.setLoop(THREE.LoopOnce, 1);
          action.clampWhenFinished = true;
        } else {
          action.setLoop(THREE.LoopRepeat, Infinity);
        }
        actions[key] = action;
        root.userData.clipNames.push(clip.name);
      }

      // Start smoothly in idle
      if (actions['idle']) {
        actions['idle'].play();
        activeName = 'idle';
      } else {
        const first = Object.keys(actions)[0];
        if (first) {
          actions[first].play();
          activeName = first;
        }
      }

      root.userData.isLoaded = true;
      applyOutfitTint(currentOutfit);
    },
    undefined,
    (err) => {
      console.error('[Jhanku] Failed to load rigged GLB model:', err);
    }
  );

  function applyOutfitTint(outfitId) {
    const tint = new THREE.Color(OUTFIT_TINTS[outfitId] || OUTFIT_TINTS.adventurer);
    for (const entry of clothMaterials) {
      if (entry.mat.color) {
        entry.mat.color.copy(entry.baseColor).multiply(tint);
      }
    }
  }

  function playAction(name, fadeDuration = 0.22, timeScale = 1.0) {
    if (!mixer || !actions[name]) return;
    const next = actions[name];
    next.setEffectiveTimeScale(timeScale);

    if (activeName === name) {
      if (!next.isRunning() && next.loop === THREE.LoopOnce) {
        next.reset().play();
      }
      return;
    }

    const prev = activeName ? actions[activeName] : null;
    next.reset();
    next.setEffectiveWeight(1);
    next.enabled = true;
    next.play();
    if (prev && prev !== next) {
      prev.crossFadeTo(next, fadeDuration, false);
    }
    activeName = name;
  }

  function updateAnimation(dt, state = {}) {
    if (!mixer || !model) return;
    const {
      speed = 0,
      grounded = true,
      crouch = false,
      lieDown = false,
      sit = false,
      pet = 0,
      ridingMount = false,
      ridingDragon = false,
    } = state;

    const moving = speed > 0.35;
    const running = speed > 6.8;

    let desired = 'idle';
    let fade = 0.22;
    let timeScale = 1.0;

    if (lieDown) {
      desired = 'lie_down';
      fade = 0.3;
    } else if (sit || ridingMount || ridingDragon) {
      desired = 'sit';
      fade = 0.25;
    } else if (!grounded) {
      desired = 'jump';
      fade = 0.14;
    } else if (pet > 0) {
      desired = 'interact';
      fade = 0.18;
    } else if (crouch && moving) {
      desired = 'crouch_walk';
      timeScale = THREE.MathUtils.clamp(speed / 3.4, 0.75, 1.45);
      fade = 0.2;
    } else if (crouch) {
      desired = 'crouch_idle';
      fade = 0.24;
    } else if (moving && running) {
      desired = 'run';
      timeScale = THREE.MathUtils.clamp(speed / 9.2, 0.85, 1.35);
      fade = 0.18;
    } else if (moving) {
      desired = 'walk';
      timeScale = THREE.MathUtils.clamp(speed / 4.8, 0.75, 1.35);
      fade = 0.2;
    } else {
      desired = 'idle';
      fade = 0.25;
    }

    if (!actions[desired]) {
      desired = actions['idle'] ? 'idle' : Object.keys(actions)[0];
    }
    if (desired) {
      playAction(desired, fade, timeScale);
    }

    mixer.update(dt);

    // Muzzle flash fade & aim/recoil feedback
    if (flashTimer > 0) {
      flashTimer = Math.max(0, flashTimer - dt);
      if (flashMesh) flashMesh.visible = flashTimer > 0;
      if (flashLight) flashLight.intensity = flashTimer > 0 ? 5.5 : 0;
    }
    if (shootRecoil > 0) {
      shootRecoil = Math.max(0, shootRecoil - dt * 5);
    }
  }

  function triggerShoot() {
    flashTimer = 0.07;
    shootRecoil = 1.0;
    if (flashMesh) {
      flashMesh.visible = true;
      flashMesh.rotation.z = Math.random() * Math.PI * 2;
      const s = 0.9 + Math.random() * 0.5;
      flashMesh.scale.setScalar(s);
    }
    if (flashLight) flashLight.intensity = 5.5;
  }

  function getMuzzleWorldPos(out = new THREE.Vector3()) {
    if (muzzleObj) {
      muzzleObj.getWorldPosition(out);
      return out;
    }
    out.copy(root.position);
    out.y += 1.32;
    out.x += Math.sin(root.rotation.y) * 0.6;
    out.z += Math.cos(root.rotation.y) * 0.6;
    return out;
  }

  function setOutfit(outfitId) {
    currentOutfit = outfitId || 'adventurer';
    applyOutfitTint(currentOutfit);
  }

  return { root, updateAnimation, setOutfit, triggerShoot, getMuzzleWorldPos };
}
