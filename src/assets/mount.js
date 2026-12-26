import * as THREE from 'three';
import { getHeightAt } from '../world/terrain.js';

export function createMount(scene, landmarks, interactables) {
  const root = new THREE.Group();
  root.name = 'RoyalMount';

  const coatMat = new THREE.MeshStandardMaterial({ color: '#8a4c28', roughness: 0.62 });
  const maneMat = new THREE.MeshStandardMaterial({ color: '#2b1b12', roughness: 0.75 });
  const saddleMat = new THREE.MeshStandardMaterial({ color: '#4d2b18', roughness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e5bc53', metalness: 0.75, roughness: 0.3 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: '#1c1816', roughness: 0.8 });

  // Torso & Pelvis
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.1, 10, 16), coatMat);
  body.rotation.x = Math.PI / 2;
  body.position.y = 1.18;
  body.castShadow = true;
  root.add(body);

  // Leather Saddle & Gold Stirrups
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.68), saddleMat);
  saddle.position.set(0, 1.56, 0.02);
  saddle.castShadow = true;
  root.add(saddle);

  const saddlePommel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.14), goldMat);
  saddlePommel.position.set(0, 1.66, 0.3);
  root.add(saddlePommel);

  // Arched Neck & Sculpted Head
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 1.38, 0.62);
  root.add(neckPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.78, 12), coatMat);
  neck.rotation.x = 0.52;
  neck.position.set(0, 0.32, 0.22);
  neck.castShadow = true;
  neckPivot.add(neck);

  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.16), maneMat);
  mane.rotation.x = 0.52;
  mane.position.set(0, 0.36, 0.08);
  neckPivot.add(mane);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.54), coatMat);
  head.position.set(0, 0.62, 0.5);
  head.rotation.x = 0.35;
  head.castShadow = true;
  neckPivot.add(head);

  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.24), coatMat);
  muzzle.position.set(0, 0.48, 0.74);
  muzzle.rotation.x = 0.35;
  neckPivot.add(muzzle);

  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 5), coatMat);
    ear.position.set(s * 0.09, 0.78, 0.38);
    neckPivot.add(ear);
  }

  // Flowing Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 1.34, -0.78);
  root.add(tailPivot);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.78, 8), maneMat);
  tail.rotation.x = 0.35;
  tail.position.set(0, -0.34, -0.14);
  tailPivot.add(tail);

  // 4 Articulated Legs
  const makeLeg = (lx, lz) => {
    const hip = new THREE.Group();
    hip.position.set(lx, 0.96, lz);
    root.add(hip);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.52, 8), coatMat);
    upper.position.y = -0.26;
    upper.castShadow = true;
    hip.add(upper);
    const knee = new THREE.Group();
    knee.position.y = -0.52;
    hip.add(knee);
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.44, 8), coatMat);
    lower.position.y = -0.22;
    lower.castShadow = true;
    knee.add(lower);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.1, 8), hoofMat);
    hoof.position.y = -0.44;
    knee.add(hoof);
    return { hip, knee };
  };

  const legs = [
    makeLeg(-0.24, 0.52),
    makeLeg(0.24, 0.52),
    makeLeg(-0.24, -0.52),
    makeLeg(0.24, -0.52),
  ];

  const startX = -10;
  const startZ = -8;
  root.position.set(startX, getHeightAt(startX, startZ), startZ);
  scene.add(root);
  const landmark = { x: startX, z: startZ, color: '#c48148', size: 5 };
  landmarks.push(landmark);

  let phase = 0;

  function updateAnimation(dt, speed, grounded) {
    phase += dt;
    const moveRatio = Math.min(1, speed / 16);
    if (!grounded) {
      legs[0].hip.rotation.x = -0.45;
      legs[1].hip.rotation.x = -0.35;
      legs[2].hip.rotation.x = 0.45;
      legs[3].hip.rotation.x = 0.35;
      neckPivot.rotation.x = -0.15;
    } else if (speed > 0.4) {
      const freq = 7.5 + moveRatio * 6.5;
      const amp = 0.42 + moveRatio * 0.35;
      const f1 = Math.sin(phase * freq) * amp;
      const f2 = Math.sin(phase * freq + 0.5) * amp;
      const b1 = Math.sin(phase * freq + Math.PI) * amp;
      const b2 = Math.sin(phase * freq + Math.PI + 0.5) * amp;
      legs[0].hip.rotation.x = f1;
      legs[1].hip.rotation.x = f2;
      legs[2].hip.rotation.x = b1;
      legs[3].hip.rotation.x = b2;
      legs[0].knee.rotation.x = Math.max(0, -f1) * 0.7;
      legs[1].knee.rotation.x = Math.max(0, -f2) * 0.7;
      legs[2].knee.rotation.x = Math.max(0, -b1) * 0.7;
      legs[3].knee.rotation.x = Math.max(0, -b2) * 0.7;
      neckPivot.rotation.x = Math.sin(phase * freq) * 0.09;
      tailPivot.rotation.x = 0.25 + moveRatio * 0.45 + Math.sin(phase * 8) * 0.12;
    } else {
      for (const l of legs) {
        l.hip.rotation.x = THREE.MathUtils.damp(l.hip.rotation.x, 0, 10, dt);
        l.knee.rotation.x = THREE.MathUtils.damp(l.knee.rotation.x, 0, 10, dt);
      }
      neckPivot.rotation.x = Math.sin(phase * 1.4) * 0.05;
      tailPivot.rotation.x = Math.sin(phase * 2.2) * 0.08;
    }
  }

  return { root, pos: root.position, landmark, updateAnimation };
}
