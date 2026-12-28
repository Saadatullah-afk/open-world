import * as THREE from 'three';

export function createJhankuCharacter() {
  const root = new THREE.Group();
  root.name = 'Jhanku';

  const skinMat = new THREE.MeshStandardMaterial({ color: '#f1c6a5', roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#47281b', roughness: 0.45, metalness: 0.08 });
  const hairHiMat = new THREE.MeshStandardMaterial({ color: '#6b3e29', roughness: 0.42 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: '#1d6b63', roughness: 0.68 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#dfb152', roughness: 0.35, metalness: 0.55 });
  const capeMat = new THREE.MeshStandardMaterial({ color: '#8f2534', roughness: 0.72, side: THREE.DoubleSide });
  const leatherMat = new THREE.MeshStandardMaterial({ color: '#4b3120', roughness: 0.55 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#2b323d', roughness: 0.75 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 });
  const irisMat = new THREE.MeshStandardMaterial({ color: '#2c6b4f', roughness: 0.15 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.1 });

  // Pelvis / Hips (root of articulated body)
  const hips = new THREE.Group();
  hips.position.y = 0.92;
  root.add(hips);

  const pelvisMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.18, 12), tunicMat);
  pelvisMesh.castShadow = true;
  hips.add(pelvisMesh);

  // Leather Belt & Brass Buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.176, 0.07, 14), leatherMat);
  belt.position.y = 0.04;
  belt.castShadow = true;
  hips.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.075, 0.04), trimMat);
  buckle.position.set(0, 0.04, 0.165);
  hips.add(buckle);

  // Flowing Tunic Skirt Panels (4 articulated cloth flaps)
  const skirtPanels = [];
  const skirtAngles = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  for (let i = 0; i < 4; i++) {
    const pivot = new THREE.Group();
    pivot.position.set(0, -0.02, 0);
    pivot.rotation.order = 'YXZ';
    pivot.rotation.y = skirtAngles[i];
    const flapGeo = new THREE.BoxGeometry(0.24, 0.36, 0.03);
    flapGeo.translate(0, -0.18, 0.155);
    const flap = new THREE.Mesh(flapGeo, i % 2 === 0 ? tunicMat : capeMat);
    flap.castShadow = true;
    pivot.add(flap);
    hips.add(pivot);
    skirtPanels.push(pivot);
  }

  // Spine -> Chest
  const spine = new THREE.Group();
  spine.position.y = 0.09;
  hips.add(spine);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.155, 0.42, 14), tunicMat);
  torso.position.y = 0.21;
  torso.castShadow = true;
  spine.add(torso);

  // Gold tunic collar & shoulder pauldrons
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.024, 8, 18), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.41;
  spine.add(collar);

  // Flowing Cape attached to upper back
  const capePivot = new THREE.Group();
  capePivot.position.set(0, 0.4, -0.15);
  spine.add(capePivot);

  const capeGeo = new THREE.PlaneGeometry(0.42, 0.72, 6, 8);
  capeGeo.translate(0, -0.36, 0);
  const capeMesh = new THREE.Mesh(capeGeo, capeMat);
  capeMesh.castShadow = true;
  capePivot.add(capeMesh);

  const capeUpperPivot = capePivot;

  // Outfit-specific 3D accessories
  const gownMat = tunicMat.clone();
  gownMat.side = THREE.DoubleSide;
  const gownSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.44, 0.72, 16, 1, true),
    gownMat
  );
  gownSkirt.position.y = -0.34;
  gownSkirt.castShadow = true;
  gownSkirt.visible = false;
  hips.add(gownSkirt);

  const furCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.19, 0.055, 8, 16),
    new THREE.MeshStandardMaterial({ color: '#f4f7fb', roughness: 0.9 })
  );
  furCollar.rotation.x = Math.PI / 2;
  furCollar.position.y = 0.41;
  furCollar.visible = false;
  spine.add(furCollar);

  const leafClasp = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.055, 0),
    new THREE.MeshStandardMaterial({ color: '#70f2a4', emissive: '#228c4d', emissiveIntensity: 0.5 })
  );
  leafClasp.position.set(0, 0.36, 0.165);
  leafClasp.visible = false;
  spine.add(leafClasp);

  // Neck & Head
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.45;
  spine.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 10), skinMat);
  neck.position.y = 0.04;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 20, 18), skinMat);
  head.scale.set(0.95, 1.05, 0.98);
  head.position.y = 0.21;
  head.castShadow = true;
  headGroup.add(head);

  // Eyes (left & right)
  for (const side of [-1, 1]) {
    const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), eyeWhiteMat);
    eyeW.scale.set(1, 0.85, 0.55);
    eyeW.position.set(side * 0.06, 0.22, 0.145);
    headGroup.add(eyeW);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 10), irisMat);
    iris.scale.set(1, 1, 0.5);
    iris.position.set(side * 0.06, 0.22, 0.156);
    headGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), pupilMat);
    pupil.position.set(side * 0.06, 0.22, 0.162);
    headGroup.add(pupil);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.01, 0.015), hairMat);
    brow.position.set(side * 0.06, 0.258, 0.15);
    brow.rotation.z = side * -0.08;
    headGroup.add(brow);
  }

  // Nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.038, 6), skinMat);
  nose.rotation.x = Math.PI / 2.2;
  nose.position.set(0, 0.195, 0.165);
  headGroup.add(nose);

  // Sculpted Hair Crown & Side Locks
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.175, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hairCap.position.y = 0.225;
  hairCap.rotation.x = -0.15;
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.018, 6, 16, Math.PI), trimMat);
  tiara.position.set(0, 0.34, 0.06);
  tiara.rotation.x = -0.4;
  tiara.visible = false;
  headGroup.add(tiara);

  // Bangs
  for (let i = -2; i <= 2; i++) {
    const bang = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.11, 6), i % 2 === 0 ? hairMat : hairHiMat);
    bang.position.set(i * 0.042, 0.31, 0.135);
    bang.rotation.x = 0.35;
    bang.rotation.z = Math.PI + i * 0.12;
    headGroup.add(bang);
  }

  // Flowing Side Locks (articulated)
  const sideLocks = [];
  for (const side of [-1, 1]) {
    const lockPivot = new THREE.Group();
    lockPivot.position.set(side * 0.135, 0.24, 0.06);
    const lockMesh = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.28, 7), hairHiMat);
    lockMesh.rotation.x = Math.PI;
    lockMesh.position.y = -0.13;
    lockMesh.castShadow = true;
    lockPivot.add(lockMesh);
    headGroup.add(lockPivot);
    sideLocks.push(lockPivot);
  }

  // Multi-segment Articulated Ponytail
  const ponytail1 = new THREE.Group();
  ponytail1.position.set(0, 0.25, -0.155);
  headGroup.add(ponytail1);

  const hairTie = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.012, 8, 12), trimMat);
  ponytail1.add(hairTie);

  const tailSeg1 = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.26, 8), hairMat);
  tailSeg1.rotation.x = Math.PI;
  tailSeg1.position.set(0, -0.12, -0.02);
  tailSeg1.castShadow = true;
  ponytail1.add(tailSeg1);

  const ponytail2 = new THREE.Group();
  ponytail2.position.set(0, -0.22, -0.03);
  ponytail1.add(ponytail2);

  const tailSeg2 = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.26, 8), hairHiMat);
  tailSeg2.rotation.x = Math.PI;
  tailSeg2.position.set(0, -0.12, 0);
  tailSeg2.castShadow = true;
  ponytail2.add(tailSeg2);

  // Arms
  const makeArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.22, 0.37, 0);
    spine.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.26, 10), tunicMat);
    upper.position.y = -0.13;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.26;
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.24, 10), leatherMat);
    forearm.position.y = -0.12;
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), skinMat);
    hand.position.y = -0.25;
    elbow.add(hand);

    return { shoulder, elbow };
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Legs
  const makeLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.095, -0.06, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.052, 0.42, 10), pantsMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.42;
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.38, 10), leatherMat);
    shin.position.y = -0.19;
    shin.castShadow = true;
    knee.add(shin);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.08, 0.18), leatherMat);
    boot.position.set(0, -0.4, 0.035);
    boot.castShadow = true;
    knee.add(boot);

    return { hip, knee };
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // Animation state & smooth blending
  const animState = {
    time: 0,
    hairPitch: 0,
    hairRoll: 0,
    capePitch: 0,
    lastYaw: null,
  };

  function updateAnimation(dt, { speed, maxSpeed, grounded, crouch, lieDown, sit, pet, yaw, ridingMount = false, ridingDragon = false }) {
    animState.time += dt;
    const t = animState.time;
    const damp = (cur, target, lambda) => THREE.MathUtils.damp(cur, target, lambda, dt);

    let dyaw = animState.lastYaw === null ? 0 : yaw - animState.lastYaw;
    while (dyaw > Math.PI) dyaw -= Math.PI * 2;
    while (dyaw < -Math.PI) dyaw += Math.PI * 2;
    animState.lastYaw = yaw;
    const turnVel = dyaw / Math.max(dt, 0.001);

    const moveRatio = Math.min(1, speed / Math.max(0.1, maxSpeed));
    const isMoving = speed > 0.35;

    // Target joint angles
    let hipY = 0.92;
    let hipRotX = 0;
    let spineRotX = 0;
    let headRotX = 0;
    let legLX = 0, legRX = 0, kneeL = 0, kneeR = 0;
    let armLX = 0, armRX = 0, elbowL = -0.15, elbowR = -0.15;

    if (lieDown) {
      hipY = 0.18;
      hipRotX = -Math.PI / 2 + 0.06;
      spineRotX = 0.05;
      headRotX = 0.25;
      armLX = -0.25;
      armRX = -0.25;
      legLX = 0.08;
      legRX = -0.05;
    } else if (sit) {
      hipY = 0.56;
      hipRotX = 0;
      spineRotX = -0.06;
      legLX = -1.42;
      legRX = -1.42;
      kneeL = 1.42;
      kneeR = 1.42;
      armLX = -0.35;
      armRX = -0.35;
      elbowL = -0.65;
      elbowR = -0.65;
    } else if (!grounded) {
      hipY = 0.94;
      spineRotX = 0.12;
      legLX = -0.45;
      kneeL = 0.7;
      legRX = 0.3;
      kneeR = 0.35;
      armLX = -0.8;
      armRX = -0.8;
      elbowL = -0.5;
      elbowR = -0.5;
    } else if (crouch) {
      const freq = 6.5;
      const stride = isMoving ? Math.sin(t * freq) * 0.45 : 0;
      hipY = 0.62 + (isMoving ? Math.abs(Math.cos(t * freq)) * 0.03 : 0);
      spineRotX = 0.34;
      headRotX = -0.26;
      legLX = -0.65 + stride;
      legRX = -0.65 - stride;
      kneeL = 1.15 - Math.max(0, stride) * 0.4;
      kneeR = 1.15 - Math.max(0, -stride) * 0.4;
      armLX = -0.25 - stride * 0.5;
      armRX = -0.25 + stride * 0.5;
      elbowL = -0.7;
      elbowR = -0.7;
    } else if (isMoving) {
      const freq = 7.5 + moveRatio * 4.5;
      const amp = 0.45 + moveRatio * 0.42;
      const s = Math.sin(t * freq);
      hipY = 0.91 + Math.abs(Math.cos(t * freq)) * (0.04 + moveRatio * 0.05);
      spineRotX = 0.08 + moveRatio * 0.14;
      legLX = s * amp;
      legRX = -s * amp;
      kneeL = Math.max(0, -s) * 0.85 + 0.12;
      kneeR = Math.max(0, s) * 0.85 + 0.12;
      armLX = -s * amp * 0.85;
      armRX = s * amp * 0.85;
      elbowL = -0.35 - moveRatio * 0.45;
      elbowR = -0.35 - moveRatio * 0.45;
    } else {
      // Gentle breathing idle
      hipY = 0.92 + Math.sin(t * 2.1) * 0.012;
      spineRotX = Math.sin(t * 2.1) * 0.02;
      armLX = Math.sin(t * 1.6) * 0.03;
      armRX = -Math.sin(t * 1.6) * 0.03;
    }

    if (pet > 0) {
      armRX = -1.1 + Math.sin(t * 7) * 0.22;
      elbowR = -0.4;
      spineRotX += 0.2;
    }

    hips.position.y = damp(hips.position.y, hipY, 12);
    hips.rotation.x = damp(hips.rotation.x, hipRotX, 12);
    spine.rotation.x = damp(spine.rotation.x, spineRotX, 12);
    headGroup.rotation.x = damp(headGroup.rotation.x, headRotX, 12);

    legL.hip.rotation.x = damp(legL.hip.rotation.x, legLX, 14);
    legR.hip.rotation.x = damp(legR.hip.rotation.x, legRX, 14);
    const legSplay = ridingDragon ? 0.42 : ridingMount ? 0.28 : 0;
    legL.hip.rotation.z = damp(legL.hip.rotation.z, -legSplay, 14);
    legR.hip.rotation.z = damp(legR.hip.rotation.z, legSplay, 14);
    legL.knee.rotation.x = damp(legL.knee.rotation.x, kneeL, 14);
    legR.knee.rotation.x = damp(legR.knee.rotation.x, kneeR, 14);

    let targetGownRotX = 0;
    let targetGownPosY = -0.34;
    let targetGownScaleX = 1;
    let targetGownScaleY = 1;
    let targetGownScaleZ = 1;
    if (lieDown) {
      targetGownRotX = 0;
      targetGownPosY = -0.34;
      targetGownScaleX = 0.85;
      targetGownScaleY = 0.92;
      targetGownScaleZ = 0.38;
    } else if (sit) {
      targetGownRotX = -0.48;
      targetGownPosY = -0.14;
      targetGownScaleX = 1.05;
      targetGownScaleY = 0.58;
      targetGownScaleZ = 0.85;
    } else if (crouch) {
      targetGownRotX = -0.22;
      targetGownPosY = -0.20;
      targetGownScaleX = 1.08;
      targetGownScaleY = 0.68;
      targetGownScaleZ = 1.05;
    }
    gownSkirt.rotation.x = damp(gownSkirt.rotation.x, targetGownRotX, 12);
    gownSkirt.position.y = damp(gownSkirt.position.y, targetGownPosY, 12);
    gownSkirt.scale.set(
      damp(gownSkirt.scale.x, targetGownScaleX, 12),
      damp(gownSkirt.scale.y, targetGownScaleY, 12),
      damp(gownSkirt.scale.z, targetGownScaleZ, 12)
    );

    armL.shoulder.rotation.x = damp(armL.shoulder.rotation.x, armLX, 14);
    armR.shoulder.rotation.x = damp(armR.shoulder.rotation.x, armRX, 14);
    armL.elbow.rotation.x = damp(armL.elbow.rotation.x, elbowL, 14);
    armR.elbow.rotation.x = damp(armR.elbow.rotation.x, elbowR, 14);

    // Secondary motion: Hair & Cape & Skirt physics sway
    const isChairSit = sit && !ridingMount && !ridingDragon;
    let targetHairPitch = 0.12 + moveRatio * 0.55 + Math.sin(t * 5.2) * (0.04 + moveRatio * 0.08);
    let targetCapePitch = 0.12 + moveRatio * 0.65 + Math.sin(t * 4.8) * (0.05 + moveRatio * 0.1);
    let targetCapeScaleY = 1;

    if (lieDown) {
      targetHairPitch = -0.08;
      targetCapePitch = -0.08;
    } else if (isChairSit) {
      targetHairPitch = THREE.MathUtils.clamp(targetHairPitch * 0.35, -0.08, 0.08);
      targetCapePitch = THREE.MathUtils.clamp(targetCapePitch * 0.25, -0.08, 0.06);
      targetCapeScaleY = 0.68;
    } else if (sit) {
      targetHairPitch = THREE.MathUtils.clamp(targetHairPitch, -0.1, 0.55);
      targetCapePitch = THREE.MathUtils.clamp(targetCapePitch, -0.1, 0.55);
    }

    const targetHairRoll = (lieDown || isChairSit) ? 0 : THREE.MathUtils.clamp(-turnVel * 0.14, -0.5, 0.5);
    animState.hairPitch = damp(animState.hairPitch, targetHairPitch, 8);
    animState.hairRoll = damp(animState.hairRoll, targetHairRoll, 8);
    animState.capePitch = damp(animState.capePitch, targetCapePitch, 7);

    if (lieDown) {
      animState.hairPitch = THREE.MathUtils.clamp(animState.hairPitch, -0.25, 0.0);
      animState.capePitch = THREE.MathUtils.clamp(animState.capePitch, -0.25, -0.02);
    } else if (isChairSit) {
      animState.hairPitch = THREE.MathUtils.clamp(animState.hairPitch, -0.1, 0.08);
      animState.capePitch = THREE.MathUtils.clamp(animState.capePitch, -0.1, 0.06);
    } else if (sit) {
      animState.hairPitch = THREE.MathUtils.clamp(animState.hairPitch, -0.12, 0.55);
      animState.capePitch = THREE.MathUtils.clamp(animState.capePitch, -0.12, 0.55);
    }

    const hairSecAmp = lieDown ? 0.01 : isChairSit ? 0.02 : (0.05 + moveRatio * 0.1);
    ponytail1.rotation.x = animState.hairPitch;
    ponytail1.rotation.z = animState.hairRoll;
    ponytail2.rotation.x = animState.hairPitch * 0.45 + Math.sin(t * 6.5 - 0.6) * hairSecAmp;
    for (const lock of sideLocks) {
      lock.rotation.x = animState.hairPitch * 0.25;
      lock.rotation.z = animState.hairRoll * 0.5;
    }

    capeUpperPivot.rotation.x = animState.capePitch;
    capeUpperPivot.rotation.z = animState.hairRoll * 0.6;
    capeUpperPivot.scale.y = damp(capeUpperPivot.scale.y, targetCapeScaleY, 10);

    // Skirt panels open slightly with leg stride (YXZ order lets X flare each panel outward)
    skirtPanels[0].rotation.x = -0.06 - Math.max(0, -legLX, -legRX) * 0.65;
    skirtPanels[2].rotation.x = lieDown ? 0.05 : (-0.06 - Math.max(0, legLX, legRX) * 0.65 - moveRatio * 0.2);
    skirtPanels[1].rotation.x = -0.05 - moveRatio * 0.12;
    skirtPanels[3].rotation.x = -0.05 - moveRatio * 0.12;
  }

  function setOutfit(outfitId) {
    gownSkirt.visible = false;
    furCollar.visible = false;
    leafClasp.visible = false;
    tiara.visible = false;
    skirtPanels.forEach((p) => (p.visible = true));

    if (outfitId === 'royal') {
      tunicMat.color.set('#223c7a');
      capeMat.color.set('#8f1d38');
      trimMat.color.set('#f5cb5c');
      pantsMat.color.set('#1e2a4a');
      leatherMat.color.set('#69452c');
      gownSkirt.visible = true;
      tiara.visible = true;
      skirtPanels.forEach((p) => (p.visible = false));
    } else if (outfitId === 'elven') {
      tunicMat.color.set('#2c6b45');
      capeMat.color.set('#1f5438');
      trimMat.color.set('#d9e0b2');
      pantsMat.color.set('#2e382e');
      leatherMat.color.set('#593b23');
      leafClasp.visible = true;
    } else if (outfitId === 'snow') {
      tunicMat.color.set('#d8e6f2');
      capeMat.color.set('#466e96');
      trimMat.color.set('#c4d8eb');
      pantsMat.color.set('#374659');
      leatherMat.color.set('#5c4130');
      furCollar.visible = true;
    } else {
      tunicMat.color.set('#1d6b63');
      capeMat.color.set('#8f2534');
      trimMat.color.set('#dfb152');
      pantsMat.color.set('#2b323d');
      leatherMat.color.set('#4b3120');
    }
    gownMat.color.copy(tunicMat.color);
  }

  return { root, updateAnimation, setOutfit };
}
