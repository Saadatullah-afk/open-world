import * as THREE from 'three';

export class EnvironmentSystem {
  constructor(scene) {
    this.scene = scene;
    this.timeOfDay = 10.5; // 0..24 hours (10:30 AM sunny morning)
    this.autoAdvance = true;
    this.weather = 'sunny'; // 'sunny' | 'rainy'
    this.nightLights = [];

    // Sky Dome Shader
    const skyGeo = new THREE.SphereGeometry(560, 32, 20);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color('#2f7be5') },
        uHorizonColor: { value: new THREE.Color('#b6dff7') },
        uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3).normalize() },
        uSunColor: { value: new THREE.Color('#fff4d0') },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.65));
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          col += uSunColor * pow(sunDot, 220.0) * 1.4;
          col += uSunColor * pow(sunDot, 18.0) * 0.25;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(skyGeo, this.skyMat);
    scene.add(this.skyDome);

    // Stars at night
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(700 * 3);
    for (let i = 0; i < 700; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.15 + Math.random() * 0.85);
      const r = 520;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starMat = new THREE.PointsMaterial({ color: '#ffffff', size: 1.8, transparent: true, opacity: 0 });
    this.stars = new THREE.Points(starGeo, this.starMat);
    scene.add(this.stars);

    // Lights
    this.hemiLight = new THREE.HemisphereLight('#a9d6ff', '#4b633c', 0.85);
    scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff2d6', 2.1);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 380;
    const d = 115;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    // Fog
    this.fog = new THREE.FogExp2('#b6dff7', 0.0018);
    scene.fog = this.fog;

    // Rain streak system (crisp vertical droplets)
    const rainCount = 2400;
    const rainGeo = new THREE.BufferGeometry();
    const rainPos = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 76;
      const ry = Math.random() * 34;
      const rz = (Math.random() - 0.5) * 76;
      rainPos[i * 6] = rx;
      rainPos[i * 6 + 1] = ry;
      rainPos[i * 6 + 2] = rz;
      rainPos[i * 6 + 3] = rx - 0.12;
      rainPos[i * 6 + 4] = ry - 0.95;
      rainPos[i * 6 + 5] = rz;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: '#cfe5f7',
      transparent: true,
      opacity: 0.0,
    });
    this.rainPoints = new THREE.LineSegments(rainGeo, this.rainMat);
    scene.add(this.rainPoints);

    // Soft Volumetric Clouds
    this.clouds = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 24; i++) {
      const cGroup = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(8 + (p % 2) * 4, 10, 8), cloudMat);
        puff.scale.set(1.4, 0.65, 1.1);
        puff.position.set((p - 1) * 9, (p % 2) * 2, (p % 3) * 3);
        cGroup.add(puff);
      }
      cGroup.position.set((Math.random() - 0.5) * 720, 145 + Math.random() * 45, (Math.random() - 0.5) * 720);
      this.clouds.add(cGroup);
    }
    scene.add(this.clouds);
  }

  registerNightLight(light, maxIntensity = 1.8) {
    this.nightLights.push({ light, maxIntensity });
  }

  setWeather(w) {
    this.weather = w;
  }

  setDay() {
    this.timeOfDay = 11.5;
  }

  setNight() {
    this.timeOfDay = 22.0;
  }

  isNight() {
    return this.timeOfDay < 6.0 || this.timeOfDay >= 19.5;
  }

  getFormattedTime() {
    const hrs = Math.floor(this.timeOfDay) % 24;
    const mins = Math.floor((this.timeOfDay - Math.floor(this.timeOfDay)) * 60);
    const ampm = hrs >= 12 ? 'PM' : 'AM';
    const h12 = hrs % 12 === 0 ? 12 : hrs % 12;
    return `${h12}:${mins.toString().padStart(2, '0')} ${ampm}`;
  }

  update(dt, playerPos, isSheltered = false) {
    if (this.autoAdvance) {
      this.timeOfDay = (this.timeOfDay + dt * 0.045) % 24;
    }

    // Sun angle from timeOfDay (6 AM sunrise, 12 PM zenith, 6 PM sunset)
    const sunAngle = ((this.timeOfDay - 6) / 24) * Math.PI * 2;
    const sunY = Math.sin(sunAngle);
    const sunX = Math.cos(sunAngle);
    const sunDir = new THREE.Vector3(sunX * 0.75, sunY, 0.45).normalize();

    // Keep shadow frustum centered near player
    const sunDist = 140;
    this.sunLight.position.set(
      playerPos.x + sunDir.x * sunDist,
      playerPos.y + Math.max(18, Math.abs(sunDir.y) * sunDist),
      playerPos.z + sunDir.z * sunDist
    );
    this.sunLight.target.position.copy(playerPos);
    this.sunLight.target.updateMatrixWorld();

    const dayFactor = THREE.MathUtils.clamp((sunY + 0.15) / 0.55, 0, 1);
    const sunsetFactor = THREE.MathUtils.clamp(1 - Math.abs(sunY) * 4.5, 0, 1);
    const rainy = this.weather === 'rainy';

    // Sky colors
    const topDay = rainy ? new THREE.Color('#5a6b7d') : new THREE.Color('#2c76df');
    const topNight = new THREE.Color('#091024');
    const horDay = rainy ? new THREE.Color('#8e9dad') : new THREE.Color('#b6dff8');
    const horSunset = new THREE.Color('#f29e68');
    const horNight = new THREE.Color('#16223d');

    const topCol = topNight.clone().lerp(topDay, dayFactor);
    const horCol = horNight.clone().lerp(horDay, dayFactor).lerp(horSunset, sunsetFactor * (rainy ? 0.2 : 0.65));

    this.skyMat.uniforms.uTopColor.value.copy(topCol);
    this.skyMat.uniforms.uHorizonColor.value.copy(horCol);
    this.skyMat.uniforms.uSunDir.value.copy(sunDir);
    this.skyMat.uniforms.uSunColor.value.set(dayFactor > 0.2 ? '#fff4d0' : '#a8c6ff');

    this.fog.color.copy(horCol);
    this.fog.density = rainy ? 0.0042 : 0.0017;

    this.sunLight.intensity = rainy
      ? THREE.MathUtils.lerp(0.35, 0.9, dayFactor)
      : THREE.MathUtils.lerp(0.38, 2.25, dayFactor);
    this.sunLight.color.set(dayFactor > 0.25 ? (sunsetFactor > 0.4 ? '#ffbe7d' : '#fff4d6') : '#88a8e8');

    this.hemiLight.intensity = rainy
      ? THREE.MathUtils.lerp(0.35, 0.72, dayFactor)
      : THREE.MathUtils.lerp(0.32, 0.92, dayFactor);

    this.starMat.opacity = rainy ? 0 : THREE.MathUtils.clamp(1 - dayFactor * 2.2, 0, 0.95);

    // Night lanterns / torches
    const nightWeight = THREE.MathUtils.clamp(1 - dayFactor * 1.4, 0, 1);
    for (const nl of this.nightLights) {
      nl.light.intensity = nl.maxIntensity * nightWeight;
    }

    // Rain animation
    const targetRainOpacity = rainy && !isSheltered ? 0.52 : 0.0;
    this.rainMat.opacity = THREE.MathUtils.damp(this.rainMat.opacity, targetRainOpacity, 5, dt);
    this.rainPoints.visible = !isSheltered && this.rainMat.opacity > 0.02;
    if (this.rainPoints.visible) {
      this.rainPoints.position.set(playerPos.x, playerPos.y, playerPos.z);
      const pos = this.rainPoints.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 2) {
        let y = pos.getY(i) - dt * 28;
        if (y < -2) y = 32;
        pos.setY(i, y);
        pos.setY(i + 1, y - 0.95);
      }
      pos.needsUpdate = true;
    }

    // Drift clouds gently
    for (const c of this.clouds.children) {
      c.position.x += dt * 1.2;
      if (c.position.x > 380) c.position.x = -380;
    }
    this.skyDome.position.copy(playerPos);
    this.stars.position.copy(playerPos);
  }
}
