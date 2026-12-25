import * as THREE from 'three';

export class ThirdPersonCamera {
  constructor(camera, domElement) {
    this.camera = camera;
    this.domElement = domElement;
    this.yaw = 0; // behind character looking -Z initially
    this.pitch = 0.28;
    this.distance = 5.2;
    this.minDist = 2.4;
    this.maxDist = 14.0;
    this.currentPos = new THREE.Vector3(0, 4, 8);
    this.currentLook = new THREE.Vector3(0, 2, 0);
    this.isLocked = false;
    this.isDragging = false;

    this._raycaster = new THREE.Raycaster();

    domElement.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === domElement || this.isDragging) {
        this.yaw -= e.movementX * 0.0028;
        this.pitch = THREE.MathUtils.clamp(this.pitch + e.movementY * 0.0024, -0.35, 1.15);
      }
    });

    domElement.addEventListener('mousedown', (e) => {
      if (e.button === 0) this.isDragging = true;
    });
    window.addEventListener('mouseup', () => {
      this.isDragging = false;
    });

    domElement.addEventListener(
      'wheel',
      (e) => {
        this.distance = THREE.MathUtils.clamp(this.distance + e.deltaY * 0.004, this.minDist, this.maxDist);
      },
      { passive: true }
    );
  }

  update(dt, targetPos, collidersGroup, getGroundY, overrideView = null) {
    if (overrideView) {
      this.currentPos.lerp(overrideView.pos, 1 - Math.exp(-6 * dt));
      this.currentLook.lerp(overrideView.look, 1 - Math.exp(-6 * dt));
      this.camera.position.copy(this.currentPos);
      this.camera.lookAt(this.currentLook);
      return;
    }

    const focusPoint = new THREE.Vector3(targetPos.x, targetPos.y + 1.48, targetPos.z);
    // Subtle GTA shoulder offset
    const rightX = Math.cos(this.yaw) * 0.38;
    const rightZ = -Math.sin(this.yaw) * 0.38;
    focusPoint.x += rightX;
    focusPoint.z += rightZ;

    const horiz = Math.cos(this.pitch) * this.distance;
    const vert = Math.sin(this.pitch) * this.distance;
    const desired = new THREE.Vector3(
      focusPoint.x + Math.sin(this.yaw) * horiz,
      focusPoint.y + vert,
      focusPoint.z + Math.cos(this.yaw) * horiz
    );

    // Raycast against world geometry to avoid wall clipping
    if (collidersGroup) {
      const dir = desired.clone().sub(focusPoint);
      const len = dir.length();
      if (len > 0.1) {
        dir.normalize();
        this._raycaster.set(focusPoint, dir);
        this._raycaster.far = len;
        const hits = this._raycaster.intersectObjects(collidersGroup, true);
        for (const hit of hits) {
          if (hit.object.userData && hit.object.userData.noCameraClip) continue;
          if (hit.distance < len) {
            desired.copy(focusPoint).addScaledVector(dir, Math.max(0.75, hit.distance - 0.35));
            break;
          }
        }
      }
    }

    // Never clip below terrain
    if (getGroundY) {
      const gy = getGroundY(desired.x, desired.z, desired.y, 0.5);
      if (desired.y < gy + 0.45) {
        desired.y = gy + 0.45;
      }
    }

    const smooth = 1 - Math.exp(-16 * dt);
    this.currentPos.lerp(desired, smooth);
    this.currentLook.lerp(focusPoint, smooth);
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);
  }
}
