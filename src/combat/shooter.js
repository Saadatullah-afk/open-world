import * as THREE from 'three';

let audioCtx = null;
function getAudioCtx() {
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function playShotSound() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Crisp gunshot noise burst
  const len = Math.floor(ctx.sampleRate * 0.16);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buf;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2400, now);
  filter.frequency.exponentialRampToValueAtTime(320, now + 0.15);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.28, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);

  // Punchy low thump
  const osc = ctx.createOscillator();
  const og = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(160, now);
  osc.frequency.exponentialRampToValueAtTime(42, now + 0.1);
  og.gain.setValueAtTime(0.32, now);
  og.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  osc.connect(og);
  og.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

export function playHitSound(killed = false) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = killed ? 'sine' : 'square';
  osc.frequency.setValueAtTime(killed ? 520 : 280, now);
  osc.frequency.exponentialRampToValueAtTime(killed ? 190 : 110, now + (killed ? 0.28 : 0.12));
  gain.gain.setValueAtTime(killed ? 0.2 : 0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + (killed ? 0.3 : 0.13));
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + (killed ? 0.32 : 0.14));
}

export function createFlintlockPistol() {
  const pistol = new THREE.Group();
  pistol.name = 'JhankuFlintlockPistol';

  const woodMat = new THREE.MeshStandardMaterial({ color: '#5b371e', roughness: 0.65 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#39414d', metalness: 0.72, roughness: 0.32 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#dfb152', metalness: 0.78, roughness: 0.28 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: '#ffe082',
    emissive: '#ff9800',
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  // Curved walnut grip
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.14, 0.06), woodMat);
  grip.position.set(0, -0.05, -0.04);
  grip.rotation.x = 0.42;
  pistol.add(grip);

  // Carved stock body
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.055, 0.24), woodMat);
  stock.position.set(0, 0.015, 0.08);
  pistol.add(stock);

  // Brass receiver plate
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.065, 0.085), brassMat);
  receiver.position.set(0, 0.032, 0.03);
  pistol.add(receiver);

  // Glowing arcane amber chamber crystal
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), coreMat);
  crystal.position.set(0, 0.072, 0.035);
  pistol.add(crystal);

  // Octagonal blued-steel barrel
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.28, 8), steelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.046, 0.19);
  pistol.add(barrel);

  // Brass muzzle ring & front sight
  const muzzleRing = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.025, 10), brassMat);
  muzzleRing.rotation.x = Math.PI / 2;
  muzzleRing.position.set(0, 0.046, 0.32);
  pistol.add(muzzleRing);

  const sight = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.022, 0.012), brassMat);
  sight.position.set(0, 0.072, 0.31);
  pistol.add(sight);

  // Brass trigger guard
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 6, 12, Math.PI), brassMat);
  guard.rotation.z = Math.PI;
  guard.rotation.y = Math.PI / 2;
  guard.position.set(0, -0.012, 0.025);
  pistol.add(guard);

  // Muzzle anchor + flash light/mesh
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.046, 0.34);
  pistol.add(muzzle);

  const flashMat = new THREE.MeshBasicMaterial({
    color: '#ffe082',
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flash = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), flashMat);
  flash.position.copy(muzzle.position);
  flash.visible = false;
  pistol.add(flash);

  const flashLight = new THREE.PointLight('#ffaa33', 0, 8, 2);
  flashLight.position.copy(muzzle.position);
  pistol.add(flashLight);

  return { pistol, muzzle, flash, flashLight };
}

export function createShooterSystem(scene, camera, physics, targetsRegistry, onKill) {
  const bullets = [];
  const sparks = [];
  const bulletGeo = new THREE.SphereGeometry(0.09, 8, 8);
  const bulletMat = new THREE.MeshBasicMaterial({
    color: '#ffdd66',
  });
  const sparkGeo = new THREE.OctahedronGeometry(0.06, 0);
  const sparkHitMat = new THREE.MeshBasicMaterial({ color: '#ff5252' });
  const sparkDustMat = new THREE.MeshBasicMaterial({ color: '#ffd166' });
  const raycaster = new THREE.Raycaster();
  const centerNdc = new THREE.Vector2(0, 0);
  const tmpVec = new THREE.Vector3();
  const tmpTarget = new THREE.Vector3();
  let cooldown = 0;
  let totalKills = 0;

  function spawnSparks(pos, isHitNpc = false) {
    const count = isHitNpc ? 14 : 7;
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(sparkGeo, isHitNpc ? sparkHitMat : sparkDustMat);
      m.position.copy(pos);
      scene.add(m);
      sparks.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 7,
          1.5 + Math.random() * 5,
          (Math.random() - 0.5) * 7
        ),
        life: 0.25 + Math.random() * 0.25,
      });
    }
  }

  function fire(jhanku, playerYaw) {
    if (cooldown > 0) return false;
    cooldown = 0.26;
    playShotSound();
    if (jhanku.triggerShoot) jhanku.triggerShoot();

    const origin = jhanku.getMuzzleWorldPos ? jhanku.getMuzzleWorldPos(new THREE.Vector3()) : null;
    if (!origin) return false;

    // Aim through center screen crosshair
    raycaster.setFromCamera(centerNdc, camera);
    const aimPoint = raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, 55);

    // Ensure bullet doesn't shoot backward into player if camera is close
    const dir = aimPoint.sub(origin);
    if (dir.lengthSq() < 0.01) {
      dir.set(Math.sin(playerYaw), 0, Math.cos(playerYaw));
    }
    dir.normalize();

    const mesh = new THREE.Mesh(bulletGeo, bulletMat);
    mesh.position.copy(origin);
    const light = new THREE.PointLight('#ffaa33', 2.2, 7, 2);
    mesh.add(light);
    scene.add(mesh);

    bullets.push({
      mesh,
      vel: dir.multiplyScalar(58),
      life: 1.6,
    });
    return true;
  }

  function update(dt) {
    if (cooldown > 0) cooldown = Math.max(0, cooldown - dt);

    // Update bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.life -= dt;
      const step = tmpVec.copy(b.vel).multiplyScalar(dt);
      b.mesh.position.add(step);

      let hit = false;
      // Check ground hit
      const gy = physics ? physics.getGroundY(b.mesh.position.x, b.mesh.position.z, b.mesh.position.y + 0.5, 0.5) : 0;
      if (b.mesh.position.y <= gy + 0.08) {
        spawnSparks(b.mesh.position, false);
        hit = true;
      }

      // Check rigged NPC target hits
      if (!hit && targetsRegistry) {
        for (const t of targetsRegistry) {
          if (!t.alive) continue;
          const pos = t.root.position;
          tmpTarget.set(pos.x, pos.y + 1.0, pos.z);
          const dx = b.mesh.position.x - pos.x;
          const dz = b.mesh.position.z - pos.z;
          const horizSq = dx * dx + dz * dz;
          const dy = b.mesh.position.y - pos.y;
          if (horizSq < 0.72 * 0.72 && dy >= -0.1 && dy <= 1.98) {
            const isHeadshot = dy >= 1.48;
            const dmg = isHeadshot ? 2 : 1;
            const killed = t.takeDamage(dmg);
            spawnSparks(b.mesh.position, true);
            playHitSound(killed);
            if (killed) totalKills += 1;
            if (onKill) onKill(t, killed, isHeadshot, totalKills);
            hit = true;
            break;
          }
        }
      }

      if (hit || b.life <= 0) {
        scene.remove(b.mesh);
        bullets.splice(i, 1);
      }
    }

    // Update hit spark particles
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt;
      s.vel.y -= 14 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.rotation.x += dt * 10;
      s.mesh.rotation.y += dt * 12;
      if (s.life <= 0) {
        scene.remove(s.mesh);
        sparks.splice(i, 1);
      }
    }
  }

  return { fire, update, getTotalKills: () => totalKills };
}
