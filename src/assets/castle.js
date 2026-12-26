import * as THREE from 'three';
import { createHumanNPCMesh } from './npcs.js';

export function createMonumentalCastle(scene, texLib, physics, env, landmarks, interactables, saveState, onProgressChange) {
  const castle = new THREE.Group();
  castle.name = 'GrandCitadelCastle';
  const baseY = 8.0;

  const stoneMat = new THREE.MeshStandardMaterial({
    map: texLib.castleStone,
    normalMap: texLib.castleStoneNormal,
    roughness: 0.84,
  });
  const marbleMat = new THREE.MeshStandardMaterial({
    map: texLib.marble,
    roughness: 0.35,
    metalness: 0.08,
  });
  const carpetMat = new THREE.MeshStandardMaterial({
    map: texLib.carpet,
    roughness: 0.85,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: texLib.wood,
    normalMap: texLib.woodNormal,
    roughness: 0.78,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: texLib.roofSlate,
    normalMap: texLib.roofSlateNormal,
    roughness: 0.7,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#e5bc53',
    roughness: 0.28,
    metalness: 0.82,
  });
  const bannerMat = new THREE.MeshStandardMaterial({
    color: '#8c1d28',
    roughness: 0.75,
    side: THREE.DoubleSide,
  });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: '#2f6b34', roughness: 0.88 });
  const flameMat = new THREE.MeshStandardMaterial({
    color: '#ffcf66',
    emissive: '#ff7b1c',
    emissiveIntensity: 1.8,
  });

  // 1. Royal Causeway Ramp (z: -95..-145, y: 2 -> 8)
  const rampGeo = new THREE.BoxGeometry(12, 0.8, 52);
  const ramp = new THREE.Mesh(rampGeo, stoneMat);
  ramp.position.set(0, 4.7, -120);
  ramp.rotation.x = Math.atan2(6.0, 50.0);
  ramp.receiveShadow = true;
  ramp.castShadow = true;
  castle.add(ramp);
  physics.addFloor(-6, 6, -146, -94, (x, z) => {
    const t = Math.max(0, Math.min(1, (-94 - z) / 50));
    return 2.0 + t * 6.0;
  });

  // Citadel Courtyard Paved Deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(136, 0.4, 158), stoneMat);
  deck.position.set(0, baseY - 0.1, -225);
  deck.receiveShadow = true;
  castle.add(deck);
  physics.addFloor(-68, 68, -304, -146, baseY + 0.1);

  // 2. Outer Curtain Walls & Gatehouse (Open Archway at x: -5..5, z: -150)
  const wallH = 16;
  const addWallSeg = (cx, cz, w, d, h = wallH, y0 = baseY) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stoneMat);
    m.position.set(cx, y0 + h / 2, cz);
    m.castShadow = true;
    m.receiveShadow = true;
    castle.add(m);
    physics.addBox(cx - w / 2, y0, cz - d / 2, cx + w / 2, y0 + h, cz + d / 2);
  };

  // Front Curtain Wall (with wide gatehouse opening)
  addWallSeg(-36, -150, 58, 3.5);
  addWallSeg(36, -150, 58, 3.5);
  // Gatehouse Lintel & Twin Gate Towers
  const gateLintel = new THREE.Mesh(new THREE.BoxGeometry(14, 7, 4.5), stoneMat);
  gateLintel.position.set(0, baseY + 12.5, -150);
  gateLintel.castShadow = true;
  castle.add(gateLintel);
  for (const gx of [-8.5, 8.5]) {
    const gt = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 24, 12), stoneMat);
    gt.position.set(gx, baseY + 12, -150);
    gt.castShadow = true;
    castle.add(gt);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 7, 12), roofMat);
    roof.position.set(gx, baseY + 27.5, -150);
    castle.add(roof);
  }

  // Side & Rear Curtain Walls + 4 Corner Bastion Towers
  addWallSeg(-64, -225, 3.5, 150);
  addWallSeg(64, -225, 3.5, 150);
  // Rear Curtain Wall with open archway (x: -5..5, z: -300) leading to Spire Tower
  addWallSeg(-35, -300, 60, 3.5);
  addWallSeg(35, -300, 60, 3.5);
  const rearLintel = new THREE.Mesh(new THREE.BoxGeometry(12, 7, 3.5), stoneMat);
  rearLintel.position.set(0, baseY + 12.5, -300);
  rearLintel.castShadow = true;
  castle.add(rearLintel);
  for (const [tx, tz] of [[-64, -150], [64, -150], [-64, -300], [64, -300]]) {
    const bt = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6.2, 32, 14), stoneMat);
    bt.position.set(tx, baseY + 16, tz);
    bt.castShadow = true;
    castle.add(bt);
    const br = new THREE.Mesh(new THREE.ConeGeometry(6.6, 9, 14), roofMat);
    br.position.set(tx, baseY + 36.5, tz);
    castle.add(br);
  }

  // 3. Courtyard Gardens (Hedges, Flowers, Fountain)
  for (const side of [-1, 1]) {
    const gx = side * 32;
    const gz = -176;
    const hedge1 = new THREE.Mesh(new THREE.BoxGeometry(18, 1.3, 1.6), hedgeMat);
    hedge1.position.set(gx, baseY + 0.65, gz - 10);
    hedge1.castShadow = true;
    const hedge2 = new THREE.Mesh(new THREE.BoxGeometry(18, 1.3, 1.6), hedgeMat);
    hedge2.position.set(gx, baseY + 0.65, gz + 10);
    hedge2.castShadow = true;
    const hedge3 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.3, 20), hedgeMat);
    hedge3.position.set(gx + side * 8.2, baseY + 0.65, gz);
    hedge3.castShadow = true;
    castle.add(hedge1, hedge2, hedge3);

    // Flowerbeds
    const flowerColors = ['#f56b8e', '#ffd452', '#a88cff'];
    for (let f = 0; f < 10; f++) {
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 8, 8),
        new THREE.MeshStandardMaterial({ color: flowerColors[f % 3], roughness: 0.7 })
      );
      fl.position.set(gx + (f - 4.5) * 1.4, baseY + 0.35, gz);
      castle.add(fl);
    }
  }

  // 4. Grand Keep: Long Corridor, Side Rooms, Multiple Floors & Throne Room
  // Keep Entrance at z = -200, Throne Room at z: -240..-282
  const keepFloorY = baseY + 0.25;
  const secondFloorY = baseY + 8.5;

  // Marble Floor & Crimson Carpet Runner
  const keepFloor = new THREE.Mesh(new THREE.BoxGeometry(44, 0.3, 86), marbleMat);
  keepFloor.position.set(0, keepFloorY - 0.1, -243);
  keepFloor.receiveShadow = true;
  castle.add(keepFloor);
  physics.addFloor(-22, 22, -286, -200, keepFloorY + 0.05);

  const runner = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.05, 76), carpetMat);
  runner.position.set(0, keepFloorY + 0.06, -240);
  runner.receiveShadow = true;
  castle.add(runner);

  // Keep Outer Walls (leaving wide open front archway at z=-200, x: -5..5)
  addWallSeg(-13.5, -200, 17, 1.5, 18, baseY);
  addWallSeg(13.5, -200, 17, 1.5, 18, baseY);
  const keepLintel = new THREE.Mesh(new THREE.BoxGeometry(10, 9, 1.5), stoneMat);
  keepLintel.position.set(0, baseY + 13.5, -200);
  castle.add(keepLintel);

  addWallSeg(-22, -243, 1.5, 86, 18, baseY);
  addWallSeg(22, -243, 1.5, 86, 18, baseY);
  addWallSeg(0, -286, 44, 1.5, 18, baseY);

  // Interior Corridor Columns, Torches & Swaying Banners
  const torches = [];
  const banners = [];
  for (let z = -208; z >= -276; z -= 11) {
    for (const sx of [-7.5, 7.5]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 17, 12), stoneMat);
      col.position.set(sx, baseY + 8.5, z);
      col.castShadow = true;
      castle.add(col);
      physics.addBox(sx - 0.75, baseY, z - 0.75, sx + 0.75, baseY + 17, z + 0.75);

      // Torch sconce & flickering flame
      const sconce = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.6, 6), woodMat);
      sconce.position.set(sx - Math.sign(sx) * 0.85, baseY + 3.8, z);
      sconce.rotation.z = Math.sign(sx) * 0.45;
      castle.add(sconce);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.45, 7), flameMat);
      flame.position.set(sx - Math.sign(sx) * 0.95, baseY + 4.25, z);
      castle.add(flame);
      torches.push(flame);

      if (z === -219 || z === -252 || z === -274) {
        const tLight = new THREE.PointLight('#ff9c42', 1.6, 22, 1.5);
        tLight.position.set(sx - Math.sign(sx) * 1.1, baseY + 4.4, z);
        castle.add(tLight);
      }

      // Swaying Royal Banner
      const bannerPivot = new THREE.Group();
      bannerPivot.position.set(sx - Math.sign(sx) * 0.82, baseY + 11.5, z);
      const bGeo = new THREE.PlaneGeometry(1.4, 4.2, 2, 4);
      bGeo.translate(0, -2.1, 0);
      const bMesh = new THREE.Mesh(bGeo, bannerMat);
      bannerPivot.add(bMesh);
      castle.add(bannerPivot);
      banners.push(bannerPivot);
    }
  }

  // Second Floor Gallery Balcony (Left & Right wings at y = secondFloorY)
  for (const sx of [-14.5, 14.5]) {
    const gal = new THREE.Mesh(new THREE.BoxGeometry(13, 0.4, 72), stoneMat);
    gal.position.set(sx, secondFloorY, -240);
    gal.receiveShadow = true;
    castle.add(gal);
    physics.addFloor(sx - 6.5, sx + 6.5, -276, -204, secondFloorY + 0.25);
  }
  // Keep Roof
  const keepRoof = new THREE.Mesh(new THREE.BoxGeometry(46, 0.8, 88), stoneMat);
  keepRoof.position.set(0, baseY + 18.2, -243);
  castle.add(keepRoof);
  physics.addFloor(-23, 23, -287, -199, baseY + 18.6);

  // Throne Room Dais & Sittable Royal Throne (z = -278)
  const dais = new THREE.Mesh(new THREE.BoxGeometry(10, 0.6, 6), marbleMat);
  dais.position.set(0, keepFloorY + 0.3, -278);
  dais.receiveShadow = true;
  castle.add(dais);
  physics.addFloor(-5, 5, -281, -275, keepFloorY + 0.6);

  const throneGroup = new THREE.Group();
  throneGroup.position.set(0, keepFloorY + 0.6, -278.5);
  const tSeat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.65, 1.4), goldMat);
  tSeat.position.y = 0.32;
  const tCushion = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.15, 1.15), bannerMat);
  tCushion.position.y = 0.68;
  const tBack = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.8, 0.28), goldMat);
  tBack.position.set(0, 1.65, -0.58);
  const tCrown = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), goldMat);
  tCrown.position.set(0, 3.3, -0.58);
  throneGroup.add(tSeat, tCushion, tBack, tCrown);
  castle.add(throneGroup);

  interactables.push({
    pos: new THREE.Vector3(0, keepFloorY + 0.6, -277.6),
    radius: 3.0,
    label: 'Sit on Royal Throne',
    onInteract: (player) => {
      player.sit = true;
      player.crouch = false;
      player.lieDown = false;
      player.sitTarget = { pos: new THREE.Vector3(0, keepFloorY + 0.9, -278.1), yaw: 0 };
    },
  });

  // Royal Gown Wardrobe Chest beside the Throne
  const royalChest = new THREE.Group();
  royalChest.position.set(5.5, keepFloorY, -278);
  const rcBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.75), woodMat);
  rcBody.position.y = 0.35;
  const rcTrim = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.14, 0.78), goldMat);
  rcTrim.position.y = 0.68;
  royalChest.add(rcBody, rcTrim);
  castle.add(royalChest);

  interactables.push({
    pos: royalChest.position,
    radius: 2.8,
    label: 'Claim Royal Gown Outfit',
    onInteract: (_player, hud) => {
      if (saveState && !saveState.outfits.unlocked.includes('royal')) {
        saveState.outfits.unlocked.push('royal');
      }
      if (saveState) {
        saveState.outfits.equipped = 'royal';
        if (onProgressChange) onProgressChange();
      }
      hud.openDialogue('Royal Wardrobe', 'Outfit Unlocked!', 'You unlocked and equipped the Royal Gown! Open Wardrobe (O) anytime to change outfits.');
    },
  });

  // 5. Monumental 300-Meter Citadel Spire & Climbable Switchback Staircase!
  // Tower centered at (0, -316), clear of rear curtain wall (-300), rising from baseY (8m) up to 308m!
  const spireX = 0;
  const spireZ = -316;
  const towerHeight = 300;
  const towerMesh = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 11.5, towerHeight, 16), stoneMat);
  towerMesh.position.set(spireX, baseY + towerHeight / 2, spireZ);
  towerMesh.castShadow = true;
  towerMesh.receiveShadow = true;
  castle.add(towerMesh);
  physics.addBox(spireX - 7.2, baseY, spireZ - 7.2, spireX + 7.2, baseY + towerHeight, spireZ + 7.2);
  physics.addFloor(spireX - 18, spireX + 18, -330, -300, baseY + 0.1);

  // Spire Crown & Overlook Balcony at y = 160m (accessible via climbable exterior/spiral ramp staircase!)
  const balconyY = baseY + 152;
  const balcony = new THREE.Mesh(new THREE.CylinderGeometry(16, 14, 1.2, 20), stoneMat);
  balcony.position.set(spireX, balconyY, spireZ);
  balcony.receiveShadow = true;
  castle.add(balcony);
  physics.addFloor(spireX - 16, spireX + 16, spireZ - 16, spireZ + 16, (x, z) => (
    Math.hypot(x - spireX, z - spireZ) <= 15.8 ? balconyY + 0.65 : -999
  ));

  // Climbable Exterior Spiral/Octagonal Staircase wrapping around the tower from baseY (8m) up to balconyY + 0.65!
  // Flights 29-30 flare smoothly outward past the 16m balcony rim so flight 31 climbs without head-clipping,
  // then a level landing joins cleanly onto the balcony at radius 13.5m.
  const flights = 32;
  const rOrbitBase = 12.6;
  const rOrbitOuter = 17.8;
  const stepRise = (balconyY + 0.40 - baseY) / flights;
  const orbitRadiusAt = (stepIdx) => {
    if (stepIdx <= 29) return rOrbitBase;
    if (stepIdx === 30) return (rOrbitBase + rOrbitOuter) / 2;
    return rOrbitOuter;
  };
  for (let i = 0; i < flights; i++) {
    const a0 = Math.PI / 2 + (i / 8) * Math.PI * 2;
    const a1 = Math.PI / 2 + ((i + 1) / 8) * Math.PI * 2;
    const r0 = orbitRadiusAt(i);
    const r1 = orbitRadiusAt(i + 1);
    const y0 = baseY + i * stepRise;
    const y1 = baseY + (i + 1) * stepRise;
    const x0 = spireX + Math.cos(a0) * r0;
    const z0 = spireZ + Math.sin(a0) * r0;
    const x1 = spireX + Math.cos(a1) * r1;
    const z1 = spireZ + Math.sin(a1) * r1;
    const px = (x0 + x1) / 2;
    const pz = (z0 + z1) / 2;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const horizLen = Math.hypot(dx, dz);
    const segLen = horizLen + 1.8;
    const yaw = Math.atan2(dx, dz);

    const flightMesh = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.5, segLen), woodMat);
    flightMesh.position.set(px, (y0 + y1) / 2, pz);
    flightMesh.rotation.order = 'YXZ';
    flightMesh.rotation.y = yaw;
    flightMesh.rotation.x = -Math.atan2(stepRise, horizLen);
    flightMesh.castShadow = true;
    flightMesh.receiveShadow = true;
    castle.add(flightMesh);

    const dirX = dx / horizLen;
    const dirZ = dz / horizLen;
    physics.addRotatedFloor(px, pz, 3.8, horizLen + 0.8, yaw, (x, z) => {
      const proj = (x - px) * dirX + (z - pz) * dirZ;
      const t = THREE.MathUtils.clamp(proj / horizLen + 0.5, 0, 1);
      return y0 + t * stepRise + 0.25;
    });
  }

  // Top landing connecting flight 31 (r = 17.8m) onto Overlook Balcony at radius 13.5m (y = balconyY + 0.65)
  const topLanding = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.5, 5.2), woodMat);
  topLanding.position.set(spireX, balconyY + 0.40, spireZ + 15.65);
  topLanding.castShadow = true;
  topLanding.receiveShadow = true;
  castle.add(topLanding);
  physics.addFloor(spireX - 1.9, spireX + 1.9, spireZ + 13.0, spireZ + 18.4, balconyY + 0.65);

  // Pinnacle Cone & Tower Roof floor at 300m
  const pinnacle = new THREE.Mesh(new THREE.ConeGeometry(10.5, 28, 16), roofMat);
  pinnacle.position.set(spireX, baseY + towerHeight + 14, spireZ);
  castle.add(pinnacle);
  physics.addFloor(spireX - 10, spireX + 10, spireZ - 10, spireZ + 10, baseY + towerHeight + 0.2);

  landmarks.push({ x: 0, z: -225, color: '#d4dce8', size: 10 });

  // 6. Castle Residents (Friendly Guards, Servants, Workers, Nobles) — all bow when greeted!
  const residentDefs = [
    { name: 'Sir Gareth', role: 'Royal Gate Guard', line: 'Welcome to the Grand Citadel, Jhanku! The Queen’s halls are open to you.', x: -4.2, z: -147, tunic: '#94a0ad', hat: '#707b87' },
    { name: 'Sir Roland', role: 'Citadel Guard', line: 'All 300 meters of the High Spire stand proud against the northern wind.', x: 4.2, z: -147, tunic: '#94a0ad', hat: '#707b87' },
    { name: 'Martha', role: 'Castle Gardener', line: 'These courtyard roses are watered from the crystal springs beneath the keep.', x: -24, z: -176, tunic: '#4e7a4b', hat: null },
    { name: 'Thomas', role: 'Citadel Worker', line: 'We just polished the marble floors of the Throne Room!', x: 22, z: -176, tunic: '#7a5c3e', hat: '#59422b' },
    { name: 'Lady Evelyn', role: 'Royal Steward', line: 'Feel free to sit upon the Royal Throne or climb the High Spire staircase!', x: -4.5, z: -270, y: keepFloorY + 0.05, tunic: '#6b2a4a', hat: null },
    { name: 'Pip', role: 'Palace Servant', line: 'The torches along the corridor burn bright all through the night.', x: 4.5, z: -226, y: keepFloorY + 0.05, tunic: '#4a5668', hat: null },
  ];

  const castleNPCs = residentDefs.map((rd) => {
    const rig = createHumanNPCMesh({
      tunicColor: rd.tunic,
      skirtColor: '#252930',
      hairColor: '#473022',
      hatColor: rd.hat,
    });
    rig.root.position.set(rd.x, rd.y ?? (baseY + 0.15), rd.z);
    castle.add(rig.root);
    const npc = { rig, bowTimer: 0 };
    interactables.push({
      pos: rig.root.position,
      radius: 3.0,
      label: `Greet ${rd.name}`,
      onInteract: (player, hud) => {
        npc.bowTimer = 2.5;
        const dx = player.pos.x - rig.root.position.x;
        const dz = player.pos.z - rig.root.position.z;
        rig.root.rotation.y = Math.atan2(dx, dz);
        hud.openDialogue(rd.name, rd.role, rd.line);
      },
    });
    return npc;
  });

  scene.add(castle);

  function update(dt, time) {
    // Flicker torches
    for (let i = 0; i < torches.length; i++) {
      const s = 0.88 + Math.sin(time * 14 + i * 1.7) * 0.18;
      torches[i].scale.set(s, 0.9 + Math.cos(time * 11 + i) * 0.22, s);
    }
    // Sway banners
    for (let i = 0; i < banners.length; i++) {
      banners[i].rotation.x = 0.06 + Math.sin(time * 2.2 + i) * 0.06;
    }
    // Bowing castle residents
    for (const c of castleNPCs) {
      if (c.bowTimer > 0) {
        c.bowTimer -= dt;
        c.rig.spine.rotation.x = THREE.MathUtils.damp(c.rig.spine.rotation.x, 0.58, 10, dt);
      } else {
        c.rig.spine.rotation.x = THREE.MathUtils.damp(c.rig.spine.rotation.x, 0, 10, dt);
      }
    }
  }

  return { group: castle, update };
}
