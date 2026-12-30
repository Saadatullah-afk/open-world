import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const WORLD_SIZE = 840;
export const WATER_LEVEL = 0.0;

export function getRiverCenterX(z) {
  return 148 + Math.sin(z * 0.014) * 14 + Math.cos(z * 0.007) * 6;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const MOUNTAIN_TRAIL_PTS = [
  [-70, 85, 2.0],
  [-125, 145, 10.0],
  [-175, 195, 24.0],
  [-210, 228, 36.0],
  [-235, 255, 44.0],
];

function distToSegmentXZ(x, z, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz;
  const proj = len2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2)) : 0;
  return Math.hypot(x - (ax + dx * proj), z - (az + dz * proj));
}

function distToMountainTrail(x, z) {
  let minDist = Infinity;
  for (let i = 0; i < MOUNTAIN_TRAIL_PTS.length - 1; i++) {
    const [ax, az] = MOUNTAIN_TRAIL_PTS[i];
    const [bx, bz] = MOUNTAIN_TRAIL_PTS[i + 1];
    const d = distToSegmentXZ(x, z, ax, az, bx, bz);
    if (d < minDist) minDist = d;
  }
  return minDist;
}

function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x, z) {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    v += amp * valueNoise(x * freq, z * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return v;
}

export function getHeightAt(x, z) {
  // Base gentle rolling meadows
  let h = 2.0 + (fbm(x * 0.008, z * 0.008) - 0.5) * 4.5;

  // Flatten Town plateau (x: -115..115, z: -95..95)
  const townDist = Math.max(Math.abs(x) / 118, Math.abs(z) / 96);
  const townFlat = 1 - smoothstep(0.75, 1.15, townDist);
  h = THREE.MathUtils.lerp(h, 2.0, townFlat);

  // Castle plateau (North: x: -78..78, z: -315..-140)
  const castleDx = Math.abs(x) / 82;
  const castleDz = Math.abs(z + 225) / 92;
  const castleDist = Math.max(castleDx, castleDz);
  const castleFlat = 1 - smoothstep(0.78, 1.15, castleDist);
  h = THREE.MathUtils.lerp(h, 8.0, castleFlat);

  // Royal Causeway ramp from Town (z = -95) to Castle Gate (z = -142)
  if (Math.abs(x) < 16 && z <= -90 && z >= -146) {
    const t = smoothstep(-94, -140, z);
    const rampH = THREE.MathUtils.lerp(2.0, 8.0, t);
    const sideFade = 1 - smoothstep(9, 16, Math.abs(x));
    h = THREE.MathUtils.lerp(h, rampH, sideFade);
  }

  // Elven Forest glade (East of river: x: 175..360, z: -170..170)
  const forestDx = Math.abs(x - 265) / 105;
  const forestDz = Math.abs(z) / 170;
  const forestMask = 1 - smoothstep(0.75, 1.15, Math.max(forestDx, forestDz));
  const forestRolling = 2.6 + (fbm(x * 0.015 + 10, z * 0.015 + 10) - 0.5) * 3.8;
  h = THREE.MathUtils.lerp(h, forestRolling, forestMask * 0.85);

  // Flatten around Whispering Leaf Café (245, 18)
  const cafeDist = Math.hypot(x - 245, z - 18);
  const cafeFlat = 1 - smoothstep(14, 28, cafeDist);
  h = THREE.MathUtils.lerp(h, 3.0, cafeFlat);

  // Snowy Mountains (South-West: centered around x: -245, z: 255)
  const mtnDist = Math.hypot((x + 250) / 150, (z - 255) / 145);
  if (mtnDist < 1.35) {
    const ridge = fbm(x * 0.02 + 5.2, z * 0.02 - 3.1);
    const peak = (1 - smoothstep(0.15, 1.25, mtnDist)) * (56 + ridge * 46);
    h += peak;
  }

  // Dragon's Peak Sanctuary plateau (-235, 255) at y = 44
  const dragonDist = Math.hypot(x + 235, z - 255);
  const dragonFlat = 1 - smoothstep(16, 36, dragonDist);
  h = THREE.MathUtils.lerp(h, 44.0, dragonFlat);

  // Walkable Mountain Trail from Town (-65, 85) -> (-145, 165) -> (-235, 255)
  for (let i = 0; i < MOUNTAIN_TRAIL_PTS.length - 1; i++) {
    const [ax, az, ah] = MOUNTAIN_TRAIL_PTS[i];
    const [bx, bz, bh] = MOUNTAIN_TRAIL_PTS[i + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const len2 = dx * dx + dz * dz;
    const proj = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2));
    const px = ax + dx * proj;
    const pz = az + dz * proj;
    const d = Math.hypot(x - px, z - pz);
    if (d < 14) {
      const targetH = THREE.MathUtils.lerp(ah, bh, proj);
      const w = 1 - smoothstep(4.5, 14, d);
      h = THREE.MathUtils.lerp(h, targetH, w);
    }
  }

  // Carve Riverbed along getRiverCenterX(z)
  const rx = getRiverCenterX(z);
  const rDist = Math.abs(x - rx);
  if (rDist < 24) {
    const bank = 1 - smoothstep(10, 24, rDist);
    h = THREE.MathUtils.lerp(h, -3.2, bank);
  }

  // East-West Road flattening near bridge (z near 0, x: 95..245)
  if (Math.abs(z) < 12 && x > 95 && x < 245) {
    const roadFade = 1 - smoothstep(5, 12, Math.abs(z));
    // Keep river carved under the bridge!
    if (rDist > 16) {
      const targetRoadH = x < rx ? 2.0 : 2.6;
      h = THREE.MathUtils.lerp(h, targetRoadH, roadFade * 0.8);
    }
  }

  return h;
}

export function getLocationInfo(x, z, y) {
  if (y > 95 && Math.abs(x) < 75 && z < -140 && z > -338) {
    return { title: 'High Spire Overlook', subtitle: '300m Royal Citadel Tower' };
  }
  if (Math.abs(x) < 76 && z < -140 && z > -338) {
    if (y > 14) return { title: 'Citadel Upper Halls', subtitle: 'Grand Royal Castle' };
    return { title: 'Grand Royal Citadel', subtitle: 'Castle Courtyard & Throne Room' };
  }
  if (Math.hypot(x + 235, z - 255) < 42 && y > 35) {
    return { title: "Dragon's Peak Sanctuary", subtitle: 'Summit of the White Dragon' };
  }
  if (x < -120 && z > 130) {
    return { title: 'Frostspire Mountains', subtitle: 'Alpine Peaks & Trails' };
  }
  if (Math.hypot(x - 245, z - 18) < 26) {
    return { title: 'The Whispering Leaf', subtitle: 'Elven Pub & Café' };
  }
  if (Math.abs(x - getRiverCenterX(z)) <= 24 && Math.abs(z) < 16) {
    return { title: 'Silverbrook Bridge', subtitle: 'Crossing the Reflecting River' };
  }
  if (x > getRiverCenterX(z) + 14) {
    return { title: 'Silverleaf Elven Woods', subtitle: 'Ancient Sunlit Forest' };
  }
  if (Math.abs(x) < 118 && Math.abs(z) < 98) {
    return { title: 'Oakhaven Town', subtitle: 'Medieval Market & Cottages' };
  }
  return { title: 'Emerald Borderlands', subtitle: 'Open Realm' };
}

export function createTerrain(texLib) {
  const group = new THREE.Group();
  const segs = 220;
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cGrass = new THREE.Color('#5a9849');
  const cForest = new THREE.Color('#3b7338');
  const cCobble = new THREE.Color('#8e8679');
  const cDirt = new THREE.Color('#9e825f');
  const cSand = new THREE.Color('#b8a57d');
  const cRock = new THREE.Color('#6f7680');
  const cSnow = new THREE.Color('#f2f7fc');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getHeightAt(x, z);
    pos.setY(i, y);

    tmp.copy(cGrass);

    const rx = getRiverCenterX(z);
    const rDist = Math.abs(x - rx);

    // Town cobble/dirt
    const townDist = Math.max(Math.abs(x) / 106, Math.abs(z) / 86);
    if (townDist < 1.0) {
      const roadCross = Math.min(Math.abs(x), Math.abs(z)) < 7.5;
      tmp.lerp(roadCross ? cCobble : cDirt, roadCross ? 0.72 : 0.35);
    }

    // Castle plateau cobble
    if (Math.abs(x) < 76 && z < -140 && z > -308) {
      tmp.lerp(cCobble, 0.78);
    }

    // Causeway
    if (Math.abs(x) < 10 && z <= -90 && z >= -146) {
      tmp.lerp(cCobble, 0.85);
    }

    // Forest floor
    if (x > rx + 12) {
      tmp.lerp(cForest, 0.65);
    }

    // Riverbank sand
    if (rDist < 20) {
      tmp.lerp(cSand, 1 - smoothstep(11, 20, rDist));
    }

    // Alpine rock & snow
    if (y > 14) {
      const rockT = smoothstep(14, 24, y);
      tmp.lerp(cRock, rockT);
    }
    if (y > 26) {
      const snowT = smoothstep(26, 40, y);
      tmp.lerp(cSnow, snowT);
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: texLib.grass,
    normalMap: texLib.grassNormal,
    normalScale: new THREE.Vector2(0.7, 0.7),
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSnowMap = { value: texLib.snow };
    shader.uniforms.uRockMap = { value: texLib.rock };
    shader.uniforms.uSnowNormal = { value: texLib.snowNormal || texLib.grassNormal };
    shader.uniforms.uRockNormal = { value: texLib.rockNormal || texLib.grassNormal };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTerrainWorldPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTerrainWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform sampler2D uSnowMap;\nuniform sampler2D uRockMap;\nuniform sampler2D uSnowNormal;\nuniform sampler2D uRockNormal;\nvarying vec3 vTerrainWorldPos;'
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 alpineUv = vec2(vTerrainWorldPos.x, -vTerrainWorldPos.z) * 0.045;
        vec4 rockTex = texture2D(uRockMap, alpineUv);
        vec4 snowTex = texture2D(uSnowMap, alpineUv);
        float rockBlend = smoothstep(12.0, 22.0, vTerrainWorldPos.y);
        float snowBlend = smoothstep(23.0, 35.0, vTerrainWorldPos.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, rockTex.rgb * 1.15, rockBlend * 0.85);
        diffuseColor.rgb = mix(diffuseColor.rgb, snowTex.rgb, snowBlend);`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        #ifdef USE_NORMALMAP_TANGENTSPACE
        {
          vec2 alpineNormUv = vec2(vTerrainWorldPos.x, -vTerrainWorldPos.z) * 0.045;
          vec3 rockN = texture2D(uRockNormal, alpineNormUv).xyz * 2.0 - 1.0;
          vec3 snowN = texture2D(uSnowNormal, alpineNormUv).xyz * 2.0 - 1.0;
          rockN.xy *= normalScale;
          snowN.xy *= normalScale;
          float nRockBlend = smoothstep(12.0, 22.0, vTerrainWorldPos.y) * 0.85;
          float nSnowBlend = smoothstep(23.0, 35.0, vTerrainWorldPos.y);
          vec3 alpineN = mix(mapN, rockN, nRockBlend);
          alpineN = mix(alpineN, snowN, nSnowBlend);
          normal = normalize(tbn * alpineN);
        }
        #endif`
      );
  };

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  group.add(mesh);

  // Instanced Lush Painterly 3-Blade Curved Grass Tufts + Meadow Wildflowers
  const createGrassTuftGeo = () => {
    const blades = [];
    const specs = [
      { ang: 0.0, tilt: 0.22, h: 0.72, w: 0.14, ox: 0, oz: 0 },
      { ang: 2.1, tilt: 0.34, h: 0.56, w: 0.12, ox: 0.06, oz: -0.04 },
      { ang: 4.2, tilt: 0.3, h: 0.62, w: 0.13, ox: -0.05, oz: 0.05 },
    ];
    for (const sp of specs) {
      const g = new THREE.ConeGeometry(sp.w, sp.h, 3, 2);
      g.translate(0, sp.h / 2, 0);
      const pos = g.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      for (let k = 0; k < pos.count; k++) {
        const py = pos.getY(k);
        const t = Math.max(0, Math.min(1, py / sp.h));
        // Gentle painterly bend outward
        const bend = t * t * sp.tilt * sp.h;
        pos.setZ(k, pos.getZ(k) + bend);
        // Flatten slightly like a grass blade
        pos.setZ(k, pos.getZ(k) * 0.45 + bend);
        // Dark shaded root -> sunlit golden-green tip
        colors[k * 3] = 0.26 + t * 0.52;
        colors[k * 3 + 1] = 0.44 + t * 0.52;
        colors[k * 3 + 2] = 0.2 + t * 0.22;
      }
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      g.rotateY(sp.ang);
      g.translate(sp.ox, 0, sp.oz);
      g.computeVertexNormals();
      blades.push(g);
    }
    return mergeGeometries(blades, false);
  };

  const bladeGeo = createGrassTuftGeo();
  const bladeMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const grassCount = 15000;
  const grassInst = new THREE.InstancedMesh(bladeGeo, bladeMat, grassCount);
  grassInst.userData.noCameraClip = true;
  grassInst.receiveShadow = true;

  const flowerGeo = new THREE.IcosahedronGeometry(0.11, 0);
  const flowerMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.65,
    emissive: '#222211',
    emissiveIntensity: 0.15,
  });
  const flowerCount = 2400;
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  flowerInst.userData.noCameraClip = true;
  const flowerPalette = [
    new THREE.Color('#ffe57f'),
    new THREE.Color('#ffffff'),
    new THREE.Color('#c8a2ff'),
    new THREE.Color('#ff9ebb'),
    new THREE.Color('#8ecae6'),
  ];

  const dummy = new THREE.Object3D();
  const bladeColor = new THREE.Color();
  let placed = 0;
  let flowersPlaced = 0;
  for (let i = 0; i < 36000 && placed < grassCount; i++) {
    const gx = (hash2(i * 1.13, 3.7) - 0.5) * 680;
    const gz = (hash2(7.1, i * 2.31) - 0.5) * 680;
    const gy = getHeightAt(gx, gz);
    if (gy < 0.5 || gy > 12) continue; // not underwater, rocky mountain slopes, or snowy peaks
    if (Math.abs(gx) < 98 && Math.abs(gz) < 82) continue; // keep town square cobblestone streets clean
    if (Math.abs(gx) < 76 && gz < -140 && gz > -308) continue; // keep castle courtyard clean
    if (Math.abs(gx) < 12 && gz <= -86 && gz >= -146) continue; // keep Royal Causeway clean
    if (Math.abs(gx - getRiverCenterX(gz)) < 16) continue;
    if (distToSegmentXZ(gx, gz, 96, 0, 172, 0) < 5.5) continue; // keep bridge road clean
    if (distToSegmentXZ(gx, gz, 170, 0.7, 246, 11.3) < 5.2) continue; // keep forest road clean
    if (Math.hypot(gx - 245, gz - 18) < 15) continue; // keep Café plateau clean
    if (distToMountainTrail(gx, gz) < 6.5) continue; // keep Mountain Trail clean

    dummy.position.set(gx, gy - 0.05, gz);
    dummy.rotation.set((hash2(i, 9) - 0.5) * 0.16, hash2(i, 11) * Math.PI * 2, (hash2(i, 13) - 0.5) * 0.16);
    const sc = 0.72 + hash2(i, 17) * 0.9;
    dummy.scale.set(sc * (0.9 + hash2(i, 29) * 0.35), sc, sc * (0.9 + hash2(i, 31) * 0.35));
    dummy.updateMatrix();
    grassInst.setMatrixAt(placed, dummy.matrix);

    bladeColor.setHSL(0.24 + (hash2(i, 19) - 0.5) * 0.07, 0.56, 0.68 + hash2(i, 23) * 0.22);
    grassInst.setColorAt(placed, bladeColor);
    placed++;

    if (flowersPlaced < flowerCount && hash2(i, 37) > 0.83) {
      dummy.position.set(gx + (hash2(i, 41) - 0.5) * 0.55, gy + 0.34 * sc, gz + (hash2(i, 43) - 0.5) * 0.55);
      const fs = 0.75 + hash2(i, 47) * 0.65;
      dummy.scale.set(fs, fs * 0.7, fs);
      dummy.rotation.set(0, hash2(i, 53) * Math.PI * 2, 0);
      dummy.updateMatrix();
      flowerInst.setMatrixAt(flowersPlaced, dummy.matrix);
      flowerInst.setColorAt(flowersPlaced, flowerPalette[Math.floor(hash2(i, 59) * flowerPalette.length)]);
      flowersPlaced++;
    }
  }
  grassInst.count = placed;
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  group.add(grassInst);

  flowerInst.count = flowersPlaced;
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  group.add(flowerInst);

  return group;
}
