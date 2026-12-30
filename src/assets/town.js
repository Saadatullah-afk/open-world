import * as THREE from 'three';
import { getHeightAt } from '../world/terrain.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function localToWorld(ox, oy, oz, lx, ly, lz, rotY) {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return {
    x: ox + lx * c + lz * s,
    y: oy + ly,
    z: oz - lx * s + lz * c,
  };
}

export function createMedievalTown(scene, texLib, physics, env, landmarks, interactables, saveState = null, onProgressChange = null) {
  const townGroup = new THREE.Group();
  townGroup.name = 'OakhavenTown';
  const r = seeded(777);

  const plasterMat = new THREE.MeshStandardMaterial({
    map: texLib.plaster,
    normalMap: texLib.plasterNormal,
    roughness: 0.85,
  });
  const plasterGableMat = plasterMat.clone();
  plasterGableMat.side = THREE.DoubleSide;
  const stoneMat = new THREE.MeshStandardMaterial({
    map: texLib.castleStone,
    normalMap: texLib.castleStoneNormal,
    roughness: 0.88,
  });
  const stoneGableMat = stoneMat.clone();
  stoneGableMat.side = THREE.DoubleSide;
  const woodMat = new THREE.MeshStandardMaterial({
    map: texLib.wood,
    normalMap: texLib.woodNormal,
    roughness: 0.78,
  });
  const darkTimberMat = new THREE.MeshStandardMaterial({ color: '#432c1d', roughness: 0.82 });
  const cobbleMat = new THREE.MeshStandardMaterial({
    map: texLib.cobble,
    normalMap: texLib.cobbleNormal,
    roughness: 0.84,
  });
  const rugMats = [
    new THREE.MeshStandardMaterial({ color: '#8f2934', roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: '#275c63', roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: '#7a5a26', roughness: 0.9 }),
  ];
  const roofMats = [
    new THREE.MeshStandardMaterial({ map: texLib.roofTerracotta, normalMap: texLib.roofTerracottaNormal, roughness: 0.78 }),
    new THREE.MeshStandardMaterial({ map: texLib.roofSlate, normalMap: texLib.roofSlateNormal, roughness: 0.74 }),
    new THREE.MeshStandardMaterial({ map: texLib.roofMoss, normalMap: texLib.roofMossNormal, roughness: 0.84 }),
  ];
  const windowGlassMat = new THREE.MeshStandardMaterial({
    color: '#ffe0a3',
    emissive: '#ffaa44',
    emissiveIntensity: 0.55,
    roughness: 0.2,
  });

  // Town Square Cobblestone Plaza & Main Cross-Roads
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(18, 18.5, 0.14, 32), cobbleMat);
  plaza.position.set(0, 2.02, 0);
  plaza.receiveShadow = true;
  townGroup.add(plaza);

  const roadNS = new THREE.Mesh(new THREE.BoxGeometry(10, 0.08, 178), cobbleMat);
  roadNS.position.set(0, 2.01, -4);
  roadNS.receiveShadow = true;
  townGroup.add(roadNS);

  const roadEW = new THREE.Mesh(new THREE.BoxGeometry(195, 0.08, 10), cobbleMat);
  roadEW.position.set(4, 2.01, 0);
  roadEW.receiveShadow = true;
  townGroup.add(roadEW);

  // Central Town Fountain
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 2.05, 0);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.1, 0.75, 20), stoneMat);
  basin.position.y = 0.37;
  basin.castShadow = true;
  basin.receiveShadow = true;
  fountainGroup.add(basin);

  const waterDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(3.35, 3.35, 0.1, 20),
    new THREE.MeshStandardMaterial({ color: '#3b95c4', roughness: 0.12, metalness: 0.45 })
  );
  waterDisc.position.y = 0.68;
  fountainGroup.add(waterDisc);

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 2.4, 12), stoneMat);
  spire.position.y = 1.25;
  spire.castShadow = true;
  fountainGroup.add(spire);

  const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 0.4, 0.45, 16), stoneMat);
  topBowl.position.y = 2.1;
  topBowl.castShadow = true;
  fountainGroup.add(topBowl);

  townGroup.add(fountainGroup);
  physics.addBox(-3.9, 2.0, -3.9, 3.9, 4.5, 3.9);
  landmarks.push({ x: 0, z: 0, color: '#6ec4f0', size: 6 });

  // Town Benches (sittable!)
  const benchPositions = [
    [9, 6, -Math.PI * 0.75],
    [-9, 6, Math.PI * 0.75],
    [9, -6, -Math.PI * 0.25],
    [-9, -6, Math.PI * 0.25],
  ];
  for (const [bx, bz, brot] of benchPositions) {
    const bench = new THREE.Group();
    bench.position.set(bx, 2.05, bz);
    bench.rotation.y = brot;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.65), woodMat);
    seat.position.y = 0.48;
    seat.castShadow = true;
    bench.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 0.1), woodMat);
    back.position.set(0, 0.8, -0.27);
    back.castShadow = true;
    bench.add(back);
    for (const lx of [-0.9, 0.9]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.55), darkTimberMat);
      leg.position.set(lx, 0.24, 0);
      bench.add(leg);
    }
    townGroup.add(bench);
    interactables.push({
      pos: new THREE.Vector3(bx, 2.05, bz),
      radius: 2.5,
      label: 'Sit on Bench',
      onInteract: (player) => {
        player.sit = true;
        player.crouch = false;
        player.lieDown = false;
        player.sitTarget = { pos: new THREE.Vector3(bx, 2.05, bz), yaw: brot };
      },
    });
  }

  // Street Lanterns (light up at night)
  const lanternSpots = [
    [7, 14], [-7, 14], [7, -14], [-7, -14],
    [22, 7], [-22, 7], [46, -7], [-46, -7],
    [7, 45], [-7, 45], [7, -45], [-7, -45],
  ];
  for (const [lx, lz] of lanternSpots) {
    const ly = getHeightAt(lx, lz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 3.6, 8), darkTimberMat);
    post.position.set(lx, ly + 1.8, lz);
    post.castShadow = true;
    townGroup.add(post);

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.45, 0.36), windowGlassMat);
    lamp.position.set(lx, ly + 3.65, lz);
    townGroup.add(lamp);

    const pt = new THREE.PointLight('#ffaa4a', 0, 16, 1.8);
    pt.position.set(lx, ly + 3.55, lz);
    townGroup.add(pt);
    env.registerNightLight(pt, 2.2);
  }

  // 30 Varied, Enterable, Furnished Medieval Houses
  const houseConfigs = [
    // Inner ring & Main Avenue (North/South/East/West)
    { x: -20, z: 18, rot: Math.PI, w: 7.4, d: 6.8, h: 3.6, floors: 1, name: "Baker's Cottage" },
    { x: 20, z: 18, rot: Math.PI, w: 8.0, d: 7.0, h: 3.8, floors: 2, name: 'Oakhaven Apothecary' },
    { x: -20, z: -18, rot: 0, w: 7.2, d: 6.6, h: 3.6, floors: 1, name: 'Tailor Shop' },
    { x: 20, z: -18, rot: 0, w: 8.2, d: 7.2, h: 3.8, floors: 2, name: 'Scribe & Bookshop' },
    { x: -38, z: 16, rot: Math.PI, w: 7.6, d: 6.8, h: 3.6, floors: 1, name: 'Weaver House' },
    { x: 38, z: 16, rot: Math.PI, w: 7.4, d: 7.0, h: 3.7, floors: 2, name: 'Clockmaker Home' },
    { x: -38, z: -16, rot: 0, w: 7.8, d: 6.8, h: 3.6, floors: 1, name: 'Cobbler Cottage' },
    { x: 38, z: -16, rot: 0, w: 7.6, d: 6.6, h: 3.6, floors: 1, name: 'Herbalist Home' },
    { x: -56, z: 16, rot: Math.PI, w: 8.4, d: 7.2, h: 3.8, floors: 2, name: 'Merchant Manor' },
    { x: 56, z: 16, rot: Math.PI, w: 7.2, d: 6.6, h: 3.5, floors: 1, name: 'Gardener Cottage' },
    { x: -56, z: -16, rot: 0, w: 7.4, d: 6.8, h: 3.6, floors: 1, name: 'Carpenter Workshop' },
    { x: 56, z: -16, rot: 0, w: 8.0, d: 7.0, h: 3.7, floors: 2, name: 'Lantern Maker' },
    // North & South Avenue
    { x: -18, z: 38, rot: Math.PI / 2, w: 7.4, d: 6.8, h: 3.6, floors: 1, name: 'Potter House' },
    { x: 18, z: 38, rot: -Math.PI / 2, w: 7.8, d: 7.0, h: 3.7, floors: 2, name: 'Glassblower' },
    { x: -18, z: -38, rot: Math.PI / 2, w: 7.2, d: 6.6, h: 3.6, floors: 1, name: 'Cheese Cellar' },
    { x: 18, z: -38, rot: -Math.PI / 2, w: 7.6, d: 6.8, h: 3.6, floors: 1, name: 'Candle Shop' },
    { x: -18, z: 58, rot: Math.PI / 2, w: 8.0, d: 7.0, h: 3.8, floors: 2, name: 'Innkeeper Annex' },
    { x: 18, z: 58, rot: -Math.PI / 2, w: 7.2, d: 6.6, h: 3.5, floors: 1, name: 'Shepherd Home' },
    { x: -18, z: -58, rot: Math.PI / 2, w: 7.6, d: 6.8, h: 3.6, floors: 1, name: 'Guard Quarters' },
    { x: 18, z: -58, rot: -Math.PI / 2, w: 8.2, d: 7.2, h: 3.8, floors: 2, name: 'Royal Messenger' },
    // Outer Neighborhoods
    { x: -42, z: 42, rot: Math.PI * 0.75, w: 7.4, d: 6.8, h: 3.6, floors: 1, name: 'Painter Studio' },
    { x: 42, z: 42, rot: -Math.PI * 0.75, w: 7.8, d: 6.8, h: 3.7, floors: 2, name: 'Musician Home' },
    { x: -42, z: -42, rot: Math.PI * 0.25, w: 7.4, d: 6.6, h: 3.6, floors: 1, name: 'Blacksmith Home' },
    { x: 42, z: -42, rot: -Math.PI * 0.25, w: 7.6, d: 6.8, h: 3.6, floors: 1, name: 'Cartographer' },
    { x: -74, z: 16, rot: Math.PI, w: 7.6, d: 6.8, h: 3.6, floors: 1, name: 'Woodcutter Cabin' },
    { x: 74, z: 16, rot: Math.PI, w: 7.4, d: 6.6, h: 3.6, floors: 1, name: 'Ferryman Home' },
    { x: -74, z: -16, rot: 0, w: 7.8, d: 7.0, h: 3.7, floors: 2, name: 'Alchemist House' },
    { x: 74, z: -16, rot: 0, w: 7.4, d: 6.6, h: 3.6, floors: 1, name: 'Angler Cottage' },
    { x: -64, z: 44, rot: Math.PI * 0.85, w: 7.6, d: 6.8, h: 3.6, floors: 1, name: 'Hunter Lodge' },
    { x: 64, z: 44, rot: -Math.PI * 0.85, w: 8.0, d: 7.0, h: 3.8, floors: 2, name: 'Elder Residence' },
  ];

  const housesMeta = [];
  const rooftopPerches = [];
  const shopDoors = [];
  const chairSeatGeo = new THREE.BoxGeometry(0.48, 0.08, 0.48);
  const chairBackGeo = new THREE.BoxGeometry(0.48, 0.52, 0.08);
  const chairLegGeo = new THREE.BoxGeometry(0.06, 0.4, 0.06);
  const signOpenMat = new THREE.MeshStandardMaterial({ color: '#45b864', emissive: '#1e6e36', emissiveIntensity: 0.45 });
  const signClosedMat = new THREE.MeshStandardMaterial({ color: '#a83636', emissive: '#591616', emissiveIntensity: 0.45 });

  houseConfigs.forEach((cfg, idx) => {
    const hy = getHeightAt(cfg.x, cfg.z);
    const hg = new THREE.Group();
    hg.position.set(cfg.x, hy, cfg.z);
    hg.rotation.y = cfg.rot;

    const { w, d, h, floors } = cfg;
    const wallT = 0.28;
    const doorW = 1.6;
    const doorH = 2.45;
    const roofMat = roofMats[idx % roofMats.length];
    const rugMat = rugMats[idx % rugMats.length];
    const wallMat = idx % 4 === 0 ? stoneMat : plasterMat;

    // Stone Foundation & Wooden Interior Floor
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.24, d + 0.3), stoneMat);
    plinth.position.y = 0.12;
    plinth.receiveShadow = true;
    hg.add(plinth);

    const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.08, d - 0.1), woodMat);
    floorMesh.position.y = 0.25;
    floorMesh.receiveShadow = true;
    hg.add(floorMesh);

    // Register walkable floor inside house
    physics.addRotatedFloor(cfg.x, cfg.z, w, d, cfg.rot, hy + 0.29);

    // Back Wall
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, wallT), wallMat);
    backWall.position.set(0, 0.24 + h / 2, -d / 2 + wallT / 2);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    hg.add(backWall);
    const bwWorld = localToWorld(cfg.x, hy, cfg.z, 0, 0.24, -d / 2 + wallT / 2, cfg.rot);
    physics.addOrientedBox(bwWorld.x, bwWorld.y, bwWorld.z, w, h, wallT, cfg.rot);

    const flowerBoxMat = new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.85 });
    const leafBoxMat = new THREE.MeshStandardMaterial({ color: '#3f7d3a', roughness: 0.8 });
    const bloomColors = ['#ff7b89', '#ffd166', '#c8a2ff', '#ffffff'];
    const bloomMat = new THREE.MeshStandardMaterial({ color: bloomColors[idx % bloomColors.length], roughness: 0.6 });
    const doorLanternMat = new THREE.MeshStandardMaterial({
      color: '#ffe4a8',
      emissive: '#ffaa44',
      emissiveIntensity: 0.95,
      roughness: 0.3,
    });

    const addWindowDetail = (wx, wy, wz, rotY) => {
      const wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      wg.rotation.y = rotY;
      // Glowing glass pane
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.98, 0.08), windowGlassMat);
      wg.add(pane);
      // Timber frame & cross mullions
      const fTop = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.09, 0.14), darkTimberMat);
      fTop.position.y = 0.52;
      const fBot = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.11, 0.22), darkTimberMat);
      fBot.position.set(0, -0.52, 0.04);
      const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.98, 0.12), darkTimberMat);
      const mullH = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.12), darkTimberMat);
      wg.add(fTop, fBot, mullV, mullH);
      // Hinged timber shutters
      for (const s of [-1, 1]) {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.96, 0.06), darkTimberMat);
        sh.position.set(s * 0.65, 0, 0.04);
        sh.rotation.y = -s * 0.18;
        wg.add(sh);
      }
      // Flower box under window
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.18, 0.22), flowerBoxMat);
      box.position.set(0, -0.64, 0.12);
      const greens = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.1, 0.16), leafBoxMat);
      greens.position.set(0, -0.53, 0.12);
      wg.add(box, greens);
      for (let b = -1; b <= 1; b++) {
        const bl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075, 0), bloomMat);
        bl.position.set(b * 0.26, -0.46, 0.14);
        wg.add(bl);
      }
      hg.add(wg);
    };

    // Half-timber vertical corner posts & horizontal belt beam
    for (const cx of [-w / 2, w / 2]) {
      for (const cz of [-d / 2, d / 2]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, h + 0.08, 0.26), darkTimberMat);
        post.position.set(cx, 0.24 + h / 2, cz);
        post.castShadow = true;
        hg.add(post);
      }
    }
    const beltFront = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.16, 0.18), darkTimberMat);
    beltFront.position.set(0, 0.24 + h - 0.08, d / 2 + 0.02);
    const beltBack = beltFront.clone();
    beltBack.position.z = -d / 2 - 0.02;
    hg.add(beltFront, beltBack);

    // Left & Right Walls
    for (const side of [-1, 1]) {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, h, d), wallMat);
      sideWall.position.set(side * (w / 2 - wallT / 2), 0.24 + h / 2, 0);
      sideWall.castShadow = true;
      sideWall.receiveShadow = true;
      hg.add(sideWall);
      const swWorld = localToWorld(cfg.x, hy, cfg.z, side * (w / 2 - wallT / 2), 0.24, 0, cfg.rot);
      physics.addOrientedBox(swWorld.x, swWorld.y, swWorld.z, wallT, h, d, cfg.rot);

      // Side Window with shutters & flower box
      addWindowDetail(side * (w / 2 + 0.02), 0.24 + h * 0.52, 0, side * Math.PI / 2);

      // Side eave timber beam
      const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, d + 0.16), darkTimberMat);
      sideBeam.position.set(side * (w / 2 + 0.02), 0.24 + h - 0.08, 0);
      hg.add(sideBeam);
    }

    // Front Wall with REAL Open Doorway (Left segment, Right segment, Lintel above door)
    const segW = (w - doorW) / 2;
    for (const side of [-1, 1]) {
      const fSeg = new THREE.Mesh(new THREE.BoxGeometry(segW, h, wallT), wallMat);
      const lx = side * (doorW / 2 + segW / 2);
      fSeg.position.set(lx, 0.24 + h / 2, d / 2 - wallT / 2);
      fSeg.castShadow = true;
      fSeg.receiveShadow = true;
      hg.add(fSeg);
      const fwPos = localToWorld(cfg.x, hy, cfg.z, lx, 0.24, d / 2 - wallT / 2, cfg.rot);
      physics.addOrientedBox(fwPos.x, fwPos.y, fwPos.z, segW, h, wallT, cfg.rot);

      // Front window with shutters & flower box
      addWindowDetail(lx, 0.24 + h * 0.55, d / 2 + 0.02, 0);

      // Timber Door Side-Post
      const dPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, doorH + 0.1, wallT + 0.08), darkTimberMat);
      dPost.position.set(side * (doorW / 2 + 0.04), 0.24 + doorH / 2, d / 2 - wallT / 2);
      hg.add(dPost);
    }
    // Warm hanging porch lantern beside front door
    const lanternArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.42), darkTimberMat);
    lanternArm.position.set(-doorW / 2 - 0.28, 0.24 + doorH + 0.12, d / 2 + 0.18);
    const lanternBulb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), doorLanternMat);
    lanternBulb.position.set(-doorW / 2 - 0.28, 0.24 + doorH - 0.06, d / 2 + 0.34);
    hg.add(lanternArm, lanternBulb);
    // Door Lintel
    const lintelH = h - doorH;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorW, lintelH, wallT), wallMat);
    lintel.position.set(0, 0.24 + doorH + lintelH / 2, d / 2 - wallT / 2);
    lintel.castShadow = true;
    hg.add(lintel);

    // Timber Door Frame & Open Wooden Door swung inward
    const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.16, 0.14, wallT + 0.08), darkTimberMat);
    doorFrameTop.position.set(0, 0.24 + doorH, d / 2 - wallT / 2);
    hg.add(doorFrameTop);

    const openDoor = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.08), woodMat);
    openDoor.position.set(-doorW / 2 + 0.15, 0.24 + doorH / 2, d / 2 - 0.7);
    openDoor.rotation.y = Math.PI * 0.42;
    hg.add(openDoor);

    // Shop Hanging Sign & Night Closing
    const isShop = /Shop|Apothecary|Baker|Bookshop|Manor|Maker|Glassblower|Cellar|Tailor|Clockmaker/i.test(cfg.name);
    let shopDoorEntry = null;
    if (isShop) {
      const signArm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.75), darkTimberMat);
      signArm.position.set(doorW / 2 + 0.65, 0.24 + doorH + 0.2, d / 2 + 0.35);
      const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.08), signOpenMat);
      signBoard.position.set(doorW / 2 + 0.65, 0.24 + doorH - 0.15, d / 2 + 0.55);
      hg.add(signArm, signBoard);

      const doorWorld = localToWorld(cfg.x, hy, cfg.z, 0, 0.24, d / 2 - wallT / 2, cfg.rot);
      const absC = Math.abs(Math.cos(cfg.rot));
      const absS = Math.abs(Math.sin(cfg.rot));
      const halfX = (doorW * absC + wallT * absS) / 2;
      const halfZ = (doorW * absS + wallT * absC) / 2;
      const closedMaxY = hy + doorH;
      const doorCollider = {
        minX: doorWorld.x - halfX,
        minY: hy + 0.24,
        minZ: doorWorld.z - halfZ,
        maxX: doorWorld.x + halfX,
        maxY: env.isNight() ? closedMaxY : -999,
        maxZ: doorWorld.z + halfZ,
      };
      physics.boxColliders.push(doorCollider);
      shopDoorEntry = { openDoor, signBoard, doorZ: d / 2 - wallT / 2, doorCollider, closedMaxY, exitInteract: null };
      shopDoors.push(shopDoorEntry);
    }

    // Optional 2nd Story Exterior Massing
    const totalWallTop = 0.24 + h + (floors === 2 ? 2.4 : 0);
    if (floors === 2) {
      const upper = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 2.4, d + 0.35), plasterMat);
      upper.position.set(0, 0.24 + h + 1.2, 0);
      upper.castShadow = true;
      upper.receiveShadow = true;
      hg.add(upper);

      // Ceiling beam inside
      const ceil = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.15, d - 0.2), woodMat);
      ceil.position.set(0, 0.24 + h - 0.05, 0);
      hg.add(ceil);
    }

    // Pitched Roof (Gable Prism via 2 sloped planes)
    const roofH = 2.2 + (idx % 3) * 0.35;
    const slopeLen = Math.hypot(w / 2 + 0.45, roofH);
    const slopeAng = Math.atan2(roofH, w / 2 + 0.45);
    for (const side of [-1, 1]) {
      const slope = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.18, d + 0.8), roofMat);
      slope.position.set(side * ((w / 2 + 0.45) / 2), totalWallTop + roofH / 2, 0);
      slope.rotation.z = -side * slopeAng;
      slope.castShadow = true;
      slope.receiveShadow = true;
      hg.add(slope);
    }
    // Gable triangles (front & back)
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-w / 2, 0);
    gableShape.lineTo(w / 2, 0);
    gableShape.lineTo(0, roofH);
    gableShape.closePath();
    const gableGeo = new THREE.ShapeGeometry(gableShape);
    const gableMat = wallMat === stoneMat ? stoneGableMat : plasterGableMat;
    for (const gz of [-d / 2 + 0.14, d / 2 - 0.14]) {
      const gable = new THREE.Mesh(gableGeo, gableMat);
      gable.position.set(0, totalWallTop, gz);
      if (gz < 0) gable.rotation.y = Math.PI;
      gable.castShadow = true;
      hg.add(gable);
    }
    const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, d + 0.9), darkTimberMat);
    ridgeBeam.position.set(0, totalWallTop + roofH, 0);
    hg.add(ridgeBeam);

    // Stone Chimney with Cap & Terracotta Pot
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.2, 0.75), stoneMat);
    chim.position.set(w * 0.28, totalWallTop + roofH * 0.65 + 0.8, -d * 0.25);
    chim.castShadow = true;
    const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.92), stoneMat);
    chimCap.position.set(w * 0.28, totalWallTop + roofH * 0.65 + 1.95, -d * 0.25);
    const chimPot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.34, 8), darkTimberMat);
    chimPot.position.set(w * 0.28, totalWallTop + roofH * 0.65 + 2.18, -d * 0.25);
    hg.add(chim, chimCap, chimPot);

    // Furnished Interior!
    // 1) Woven Rug
    const rug = new THREE.Mesh(new THREE.BoxGeometry(w * 0.48, 0.03, d * 0.45), rugMat);
    rug.position.set(0, 0.3, 0.2);
    rug.receiveShadow = true;
    hg.add(rug);

    // 2) Wooden Table & Candle
    const tableX = -w * 0.18;
    const tableZ = -0.2;
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 1.0), woodMat);
    tableTop.position.set(tableX, 1.05, tableZ);
    tableTop.castShadow = true;
    hg.add(tableTop);
    for (const lx of [-0.6, 0.6]) {
      for (const lz of [-0.38, 0.38]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.76, 0.1), darkTimberMat);
        leg.position.set(tableX + lx, 0.67, tableZ + lz);
        hg.add(leg);
      }
    }
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.22, 8), windowGlassMat);
    candle.position.set(tableX, 1.2, tableZ);
    hg.add(candle);

    // 3) Two Wooden Chairs
    for (const cz of [-0.95, 0.55]) {
      const chSeat = new THREE.Mesh(chairSeatGeo, woodMat);
      chSeat.position.set(tableX, 0.72, tableZ + cz);
      hg.add(chSeat);
      const chBack = new THREE.Mesh(chairBackGeo, woodMat);
      chBack.position.set(tableX, 0.98, tableZ + cz + (cz < 0 ? -0.2 : 0.2));
      hg.add(chBack);
      for (const lx of [-0.18, 0.18]) {
        for (const lz of [-0.18, 0.18]) {
          const chLeg = new THREE.Mesh(chairLegGeo, darkTimberMat);
          chLeg.position.set(tableX + lx, 0.49, tableZ + cz + lz);
          hg.add(chLeg);
        }
      }
    }

    // 4) Cozy Bed with Quilt & Pillow
    const bedX = w * 0.24;
    const bedZ = -d * 0.24;
    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.38, 2.1), woodMat);
    bedFrame.position.set(bedX, 0.48, bedZ);
    bedFrame.castShadow = true;
    hg.add(bedFrame);
    const quilt = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.16, 1.5), rugMat);
    quilt.position.set(bedX, 0.72, bedZ + 0.22);
    hg.add(quilt);
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.14, 0.42),
      new THREE.MeshStandardMaterial({ color: '#f5efe2', roughness: 0.85 })
    );
    pillow.position.set(bedX, 0.74, bedZ - 0.72);
    hg.add(pillow);

    // 5) Bookshelf / Cupboard against back wall
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.9, 0.48), darkTimberMat);
    shelf.position.set(-w * 0.22, 1.24, -d / 2 + 0.55);
    shelf.castShadow = true;
    hg.add(shelf);

    // Warm interior light (only active near night or dim cozy glow)
    const intLight = new THREE.PointLight('#ffb86c', 0.45, 9, 1.6);
    intLight.position.set(0, 2.6, 0);
    hg.add(intLight);
    env.registerNightLight(intLight, 1.6);

    townGroup.add(hg);
    landmarks.push({ x: cfg.x, z: cfg.z, color: '#d8a468', size: 4 });

    const doorFront = localToWorld(cfg.x, hy, cfg.z, 0, 0, d / 2 + 1.5, cfg.rot);
    const insideCenter = localToWorld(cfg.x, hy + 0.29, cfg.z, 0, 0, 0.6, cfg.rot);
    if (shopDoorEntry) {
      const exitPos = localToWorld(cfg.x, hy + 0.29, cfg.z, 0, 0, d / 2 - 1.35, cfg.rot);
      const exitInteract = {
        pos: new THREE.Vector3(exitPos.x, exitPos.y, exitPos.z),
        radius: 1.45,
        label: `Exit ${cfg.name} (E)`,
        active: env.isNight(),
        onInteract: (player) => {
          player.pos.set(doorFront.x, hy, doorFront.z);
          player.velY = 0;
        },
      };
      interactables.push(exitInteract);
      shopDoorEntry.exitInteract = exitInteract;
    }
    housesMeta.push({
      name: cfg.name,
      x: cfg.x,
      z: cfg.z,
      w,
      d,
      rot: cfg.rot,
      isShop,
      doorPos: new THREE.Vector3(doorFront.x, hy, doorFront.z),
      insidePos: new THREE.Vector3(insideCenter.x, hy + 0.29, insideCenter.z),
    });

    // Rooftop perch for pigeons along the local ridge axis (Z)
    const perchWorld = localToWorld(cfg.x, hy, cfg.z, 0, totalWallTop + roofH + 0.18, (r() - 0.5) * (d * 0.5), cfg.rot);
    rooftopPerches.push(new THREE.Vector3(perchWorld.x, perchWorld.y, perchWorld.z));
  });

  scene.add(townGroup);

  // Feature 7: Jhanku's Own Decoratable Cottage (at x: 10.5, z: 27.5, facing -X onto South Avenue)
  const khX = 10.5;
  const khZ = 27.5;
  const khY = getHeightAt(khX, khZ);
  const khRot = -Math.PI / 2;
  const khGroup = new THREE.Group();
  khGroup.position.set(khX, khY, khZ);
  khGroup.rotation.y = khRot;

  const khW = 7.6;
  const khD = 7.0;
  const khH = 3.7;
  const khWallT = 0.28;
  const khDoorW = 1.7;
  const khDoorH = 2.5;

  const khPlinth = new THREE.Mesh(new THREE.BoxGeometry(khW + 0.3, 0.24, khD + 0.3), stoneMat);
  khPlinth.position.y = 0.12;
  khGroup.add(khPlinth);
  const khFloor = new THREE.Mesh(new THREE.BoxGeometry(khW - 0.1, 0.08, khD - 0.1), woodMat);
  khFloor.position.y = 0.25;
  khFloor.receiveShadow = true;
  khGroup.add(khFloor);
  physics.addRotatedFloor(khX, khZ, khW, khD, khRot, khY + 0.29);

  // Back & side walls
  const khBack = new THREE.Mesh(new THREE.BoxGeometry(khW, khH, khWallT), plasterMat);
  khBack.position.set(0, 0.24 + khH / 2, -khD / 2 + khWallT / 2);
  khBack.castShadow = true;
  khGroup.add(khBack);
  const khBw = localToWorld(khX, khY, khZ, 0, 0.24, -khD / 2 + khWallT / 2, khRot);
  physics.addOrientedBox(khBw.x, khBw.y, khBw.z, khW, khH, khWallT, khRot);

  for (const s of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(khWallT, khH, khD), plasterMat);
    sw.position.set(s * (khW / 2 - khWallT / 2), 0.24 + khH / 2, 0);
    sw.castShadow = true;
    khGroup.add(sw);
    const sww = localToWorld(khX, khY, khZ, s * (khW / 2 - khWallT / 2), 0.24, 0, khRot);
    physics.addOrientedBox(sww.x, sww.y, sww.z, khWallT, khH, khD, khRot);
  }

  // Front wall with open doorway
  const khSegW = (khW - khDoorW) / 2;
  for (const s of [-1, 1]) {
    const lx = s * (khDoorW / 2 + khSegW / 2);
    const fs = new THREE.Mesh(new THREE.BoxGeometry(khSegW, khH, khWallT), plasterMat);
    fs.position.set(lx, 0.24 + khH / 2, khD / 2 - khWallT / 2);
    fs.castShadow = true;
    khGroup.add(fs);
    const fsw = localToWorld(khX, khY, khZ, lx, 0.24, khD / 2 - khWallT / 2, khRot);
    physics.addOrientedBox(fsw.x, fsw.y, fsw.z, khSegW, khH, khWallT, khRot);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.08), windowGlassMat);
    win.position.set(lx, 0.24 + khH * 0.55, khD / 2 + 0.02);
    khGroup.add(win);
  }
  const khLintel = new THREE.Mesh(new THREE.BoxGeometry(khDoorW, khH - khDoorH, khWallT), plasterMat);
  khLintel.position.set(0, 0.24 + khDoorH + (khH - khDoorH) / 2, khD / 2 - khWallT / 2);
  khGroup.add(khLintel);

  // Roof + Gables
  const khRoofH = 2.4;
  const khSlopeLen = Math.hypot(khW / 2 + 0.45, khRoofH);
  const khSlopeAng = Math.atan2(khRoofH, khW / 2 + 0.45);
  for (const s of [-1, 1]) {
    const sl = new THREE.Mesh(new THREE.BoxGeometry(khSlopeLen, 0.18, khD + 0.8), roofMats[2]);
    sl.position.set(s * ((khW / 2 + 0.45) / 2), 0.24 + khH + khRoofH / 2, 0);
    sl.rotation.z = -s * khSlopeAng;
    sl.castShadow = true;
    khGroup.add(sl);
  }
  const khGableShape = new THREE.Shape();
  khGableShape.moveTo(-khW / 2, 0);
  khGableShape.lineTo(khW / 2, 0);
  khGableShape.lineTo(0, khRoofH);
  khGableShape.closePath();
  const khGableGeo = new THREE.ShapeGeometry(khGableShape);
  for (const gz of [-khD / 2 + 0.14, khD / 2 - 0.14]) {
    const gb = new THREE.Mesh(khGableGeo, plasterGableMat);
    gb.position.set(0, 0.24 + khH, gz);
    if (gz < 0) gb.rotation.y = Math.PI;
    khGroup.add(gb);
  }

  // Gold Home Plaque above door
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.35, 0.1),
    new THREE.MeshStandardMaterial({ color: '#e5bc53', metalness: 0.7, roughness: 0.3 })
  );
  plaque.position.set(0, 0.24 + khDoorH + 0.35, khD / 2 + 0.08);
  khGroup.add(plaque);

  // Cozy base interior (bed + rug + table) + Toggleable Decorated Furniture & Keepsakes
  const decorMeshes = {};
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f2c95c', roughness: 0.25, metalness: 0.85 });

  // 1. Velvet Armchair
  const chair = new THREE.Group();
  const cBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.9), rugMats[0]);
  cBase.position.y = 0.5;
  const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.75, 0.2), rugMats[0]);
  cBack.position.set(0, 0.9, -0.35);
  chair.add(cBase, cBack);
  chair.position.set(-2.0, 0.0, 1.2);
  khGroup.add(chair);
  decorMeshes.armchair = chair;

  // 2. Grand Bookcase
  const bookcase = new THREE.Group();
  const bkFrame = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.1, 0.5), darkTimberMat);
  bkFrame.position.y = 1.32;
  bookcase.add(bkFrame);
  for (let b = 0; b < 5; b++) {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.36, 0.32),
      new THREE.MeshStandardMaterial({ color: ['#c44536', '#2a6f97', '#588157', '#d9a441', '#7b4b94'][b] })
    );
    book.position.set(-0.52 + b * 0.26, 1.48, 0.14);
    bookcase.add(book);
  }
  bookcase.position.set(-2.2, 0, -2.8);
  khGroup.add(bookcase);
  decorMeshes.bookcase = bookcase;

  // 3. Crystal Chandelier (suspended from roof ridge at y = 6.34)
  const chandelier = new THREE.Group();
  const chRing = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.05, 8, 16), goldMat);
  chRing.rotation.x = Math.PI / 2;
  const chRod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.16, 8), goldMat);
  chRod.position.y = 1.58;
  const chLight = new THREE.PointLight('#ffdca8', 1.4, 12, 1.4);
  chandelier.add(chRing, chRod, chLight);
  chandelier.position.set(0, 3.2, 0);
  khGroup.add(chandelier);
  decorMeshes.chandelier = chandelier;

  // 4. Bob's Lucky Bell Stand (Keepsake)
  const bellStand = new THREE.Group();
  const ped1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.9, 10), woodMat);
  ped1.position.y = 0.72;
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 12), goldMat);
  bell.position.y = 1.32;
  bellStand.add(ped1, bell);
  bellStand.position.set(2.2, 0, 1.8);
  khGroup.add(bellStand);
  decorMeshes.bellStand = bellStand;

  // 5. Moonpetal Vase (Keepsake)
  const vaseGroup = new THREE.Group();
  const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.9, 10), woodMat);
  ped2.position.y = 0.72;
  const blossom = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshStandardMaterial({ color: '#c49bff', emissive: '#7b4be0', emissiveIntensity: 0.7 })
  );
  blossom.position.y = 1.35;
  vaseGroup.add(ped2, blossom);
  vaseGroup.position.set(2.2, 0, -2.5);
  khGroup.add(vaseGroup);
  decorMeshes.moonpetalVase = vaseGroup;

  // 6. Dragon Scale Trophy (Keepsake)
  const trophy = new THREE.Group();
  const ped3 = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.95, 10), stoneMat);
  ped3.position.y = 0.75;
  const scaleGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.25, 1),
    new THREE.MeshStandardMaterial({ color: '#dff2ff', emissive: '#5ac8fa', emissiveIntensity: 0.55 })
  );
  scaleGem.position.y = 1.45;
  trophy.add(ped3, scaleGem);
  trophy.position.set(0, 0, -2.6);
  khGroup.add(trophy);
  decorMeshes.dragonTrophy = trophy;

  // Default Rug, Bed, Baseline Interior Light & Decorate Workbench inside Jhanku's house
  const khRug = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.03, 3.0), rugMats[1]);
  khRug.position.set(0, 0.3, 0.2);
  khGroup.add(khRug);
  const khBed = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 2.1), woodMat);
  khBed.position.set(2.3, 0.5, -0.5);
  khGroup.add(khBed);

  const khBaseLight = new THREE.PointLight('#ffcf96', 0.45, 9, 1.6);
  khBaseLight.position.set(0, 2.6, 0);
  khGroup.add(khBaseLight);

  const workbench = new THREE.Group();
  workbench.position.set(-1.8, 0, 0);
  const wbTop = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 1.3), woodMat);
  wbTop.position.y = 1.02;
  wbTop.castShadow = true;
  wbTop.receiveShadow = true;
  workbench.add(wbTop);
  const wbShelf = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 1.1), woodMat);
  wbShelf.position.y = 0.52;
  workbench.add(wbShelf);
  for (const lx of [-0.34, 0.34]) {
    for (const lz of [-0.55, 0.55]) {
      const wbLeg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), darkTimberMat);
      wbLeg.position.set(lx, 0.65, lz);
      wbLeg.castShadow = true;
      workbench.add(wbLeg);
    }
  }
  const wbScroll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.44, 8),
    new THREE.MeshStandardMaterial({ color: '#f3e7c9', roughness: 0.75 })
  );
  wbScroll.rotation.z = Math.PI / 2;
  wbScroll.rotation.y = 0.3;
  wbScroll.position.set(0.05, 1.11, 0.15);
  const wbInkpot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.12, 8), goldMat);
  wbInkpot.position.set(-0.15, 1.12, -0.32);
  workbench.add(wbScroll, wbInkpot);
  khGroup.add(workbench);

  function syncHouseDecor() {
    const placed = saveState?.jhankuHouse?.placed || [];
    for (const [k, m] of Object.entries(decorMeshes)) {
      m.visible = placed.includes(k);
    }
  }
  syncHouseDecor();

  // Decorate Workbench inside Jhanku's House
  const wbPos = localToWorld(khX, khY + 0.3, khZ, -1.8, 0, 0, khRot);
  interactables.push({
    pos: new THREE.Vector3(wbPos.x, wbPos.y, wbPos.z),
    radius: 2.2,
    label: "Decorate Jhanku's House (E / B)",
    onInteract: (_player, hud) => {
      if (hud.toggleHouseDecor) hud.toggleHouseDecor(true);
    },
  });

  townGroup.add(khGroup);
  landmarks.push({ x: khX, z: khZ, color: '#ff70c8', size: 6 });

  function update(dt) {
    const closed = env.isNight();
    for (const sd of shopDoors) {
      const targetRot = closed ? 0 : Math.PI * 0.42;
      const targetZ = closed ? sd.doorZ : sd.doorZ - 0.55;
      const targetX = closed ? 0 : -0.65;
      sd.openDoor.rotation.y = THREE.MathUtils.damp(sd.openDoor.rotation.y, targetRot, 8, dt);
      sd.openDoor.position.z = THREE.MathUtils.damp(sd.openDoor.position.z, targetZ, 8, dt);
      sd.openDoor.position.x = THREE.MathUtils.damp(sd.openDoor.position.x, targetX, 8, dt);
      sd.signBoard.material = closed ? signClosedMat : signOpenMat;
      sd.doorCollider.maxY = closed ? sd.closedMaxY : -999;
      if (sd.exitInteract) sd.exitInteract.active = closed;
    }
  }

  return { townGroup, housesMeta, rooftopPerches, update, syncHouseDecor, jhankuHomePos: new THREE.Vector3(khX - 4.8, khY, khZ) };
}
