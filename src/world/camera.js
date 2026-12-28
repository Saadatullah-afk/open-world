import * as THREE from 'three';
import { WATER_LEVEL, getHeightAt } from './terrain.js';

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

  _firstHit(origin, dir, maxDist, collidersGroup) {
    this._raycaster.set(origin, dir);
    this._raycaster.far = maxDist;
    const targets = Array.isArray(collidersGroup) ? collidersGroup : [collidersGroup];
    const hits = this._raycaster.intersectObjects(targets, true);
    for (const hit of hits) {
      if (hit.object.isPoints || hit.object instanceof THREE.Points) continue;
      let cur = hit.object;
      let skip = false;
      while (cur) {
        if (cur.userData && cur.userData.noCameraClip) {
          skip = true;
          break;
        }
        cur = cur.parent;
      }
      if (skip) continue;
      if (hit.distance < maxDist) return hit;
    }
    return null;
  }

  _safeGroundY(x, z, camY, playerY, getGroundY) {
    let gy = getHeightAt(x, z);
    if (getGroundY) {
      const fy = getGroundY(x, z, Math.min(camY, playerY + 0.1), 0.15);
      if (fy > gy && fy <= playerY + 0.35) {
        gy = fy;
      }
    }
    return gy;
  }

  update(dt, targetPos, collidersGroup, getGroundY, overrideView = null) {
    if (overrideView) {
      this.currentPos.lerp(overrideView.pos, 1 - Math.exp(-6 * dt));
      this.currentLook.lerp(overrideView.look, 1 - Math.exp(-6 * dt));
      this.camera.position.copy(this.currentPos);
      this.camera.lookAt(this.currentLook);
      return;
    }

    const headPoint = new THREE.Vector3(targetPos.x, targetPos.y + 1.48, targetPos.z);
    const focusPoint = headPoint.clone();
    // Subtle GTA shoulder offset
    const rightX = Math.cos(this.yaw) * 0.38;
    const rightZ = -Math.sin(this.yaw) * 0.38;
    focusPoint.x += rightX;
    focusPoint.z += rightZ;

    // Raycast from head to shoulder-offset focusPoint so focusPoint never enters a wall
    if (collidersGroup) {
      const sDir = focusPoint.clone().sub(headPoint);
      const sLen = sDir.length();
      if (sLen > 0.01) {
        sDir.normalize();
        const sHit = this._firstHit(headPoint, sDir, sLen, collidersGroup);
        if (sHit) {
          focusPoint.copy(headPoint).addScaledVector(sDir, Math.max(0, sHit.distance - 0.12));
        }
      }
    }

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
        const hit = this._firstHit(focusPoint, dir, len, collidersGroup);
        if (hit) {
          desired.copy(focusPoint).addScaledVector(dir, Math.max(0.05, Math.min(hit.distance * 0.85, hit.distance - 0.15)));
        }
      }
    }

    // Never clip below terrain/floor or water, and never snap onto bridges/balconies above the player
    const gy = this._safeGroundY(desired.x, desired.z, desired.y, targetPos.y, getGroundY);
    if (desired.y < gy + 0.45) {
      desired.y = gy + 0.45;
    }
    if (desired.y < WATER_LEVEL + 0.35) {
      desired.y = WATER_LEVEL + 0.35;
    }

    const smooth = 1 - Math.exp(-16 * dt);
    this.currentPos.lerp(desired, smooth);
    const curGy = this._safeGroundY(this.currentPos.x, this.currentPos.z, this.currentPos.y, targetPos.y, getGroundY);
    if (this.currentPos.y < curGy + 0.45) {
      this.currentPos.y = curGy + 0.45;
    }
    if (this.currentPos.y < WATER_LEVEL + 0.35) {
      this.currentPos.y = WATER_LEVEL + 0.35;
    }
    this.currentLook.lerp(focusPoint, smooth);
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);
  }
}
