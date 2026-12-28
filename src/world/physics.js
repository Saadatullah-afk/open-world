import { getHeightAt } from './terrain.js';

/**
 * Collision & Grounding World:
 * - boxColliders: solid AABB walls/pillars/furniture { minX, maxX, minY, maxY, minZ, maxZ }
 * - floorSurfaces: walkable elevated floors/stairs/bridge decks { minX, maxX, minZ, maxZ, y, topY? }
 *   where y can be a constant or a function (x, z) => number for ramps/stairs.
 */
export class PhysicsWorld {
  constructor() {
    this.boxColliders = [];
    this.orientedBoxColliders = [];
    this.floorSurfaces = [];
    this.rotatedFloors = [];
    this._prevPositions = new WeakMap();
  }

  addBox(minX, minY, minZ, maxX, maxY, maxZ) {
    this.boxColliders.push({ minX, minY, minZ, maxX, maxY, maxZ });
  }

  addWall(cx, cy, cz, w, h, d) {
    this.addBox(cx - w / 2, cy, cz - d / 2, cx + w / 2, cy + h, cz + d / 2);
  }

  addOrientedBox(cx, minY, cz, w, h, d, rotY) {
    this.orientedBoxColliders.push({
      cx,
      minY,
      maxY: minY + h,
      cz,
      hw: w / 2,
      hd: d / 2,
      c: Math.cos(rotY),
      s: Math.sin(rotY),
    });
  }

  addFloor(minX, maxX, minZ, maxZ, yOrFn) {
    this.floorSurfaces.push({ minX, maxX, minZ, maxZ, yOrFn });
  }

  addRotatedFloor(cx, cz, w, d, rotY, yOrFn) {
    this.rotatedFloors.push({
      cx,
      cz,
      hw: w / 2,
      hd: d / 2,
      c: Math.cos(rotY),
      s: Math.sin(rotY),
      yOrFn,
    });
  }

  /**
   * Returns highest walkable ground Y at (x, z) that is <= prevY + maxStepUp
   * or catches thin floors when falling from above (prevY >= sy - 0.15 && feetY <= sy),
   * while preventing upward snapping through the undersides of bridges/balconies/upper floors.
   */
  getGroundY(x, z, feetY, maxStepUp = 0.85, prevY = feetY) {
    let bestY = getHeightAt(x, z);
    const maxAllowed = prevY + maxStepUp;

    const considerFloor = (sy) => {
      if (sy <= bestY) return;
      if (feetY >= sy || (prevY >= sy - 0.15 && feetY <= sy)) {
        bestY = sy;
        return;
      }
      // Below sy on both prevY and feetY: only allow grounded step-ups or smooth slopes, not jumping/moving under ceilings
      if (sy <= maxAllowed && feetY <= prevY + 0.02) {
        if (prevY <= bestY + 0.25 || sy - prevY <= 0.45) {
          bestY = sy;
        }
      }
    };

    for (let i = 0; i < this.floorSurfaces.length; i++) {
      const f = this.floorSurfaces[i];
      if (x >= f.minX && x <= f.maxX && z >= f.minZ && z <= f.maxZ) {
        const sy = typeof f.yOrFn === 'function' ? f.yOrFn(x, z) : f.yOrFn;
        considerFloor(sy);
      }
    }

    for (let i = 0; i < this.rotatedFloors.length; i++) {
      const rf = this.rotatedFloors[i];
      const dx = x - rf.cx;
      const dz = z - rf.cz;
      const lx = dx * rf.c - dz * rf.s;
      const lz = dx * rf.s + dz * rf.c;
      if (lx >= -rf.hw && lx <= rf.hw && lz >= -rf.hd && lz <= rf.hd) {
        const sy = typeof rf.yOrFn === 'function' ? rf.yOrFn(x, z) : rf.yOrFn;
        considerFloor(sy);
      }
    }
    return bestY;
  }

  _resolveStep(pos, radius, height) {
    const feetY = pos.y + 0.15;
    const headY = pos.y + height;

    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < this.boxColliders.length; i++) {
        const b = this.boxColliders[i];
        if (headY <= b.minY || feetY >= b.maxY) continue;

        const closestX = Math.max(b.minX, Math.min(pos.x, b.maxX));
        const closestZ = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const push = radius - dist;
            pos.x += (dx / dist) * push;
            pos.z += (dz / dist) * push;
          } else {
            // Inside box: push out along shallowest axis
            const left = Math.abs(pos.x - b.minX);
            const right = Math.abs(b.maxX - pos.x);
            const front = Math.abs(pos.z - b.minZ);
            const back = Math.abs(b.maxZ - pos.z);
            const m = Math.min(left, right, front, back);
            if (m === left) pos.x = b.minX - radius;
            else if (m === right) pos.x = b.maxX + radius;
            else if (m === front) pos.z = b.minZ - radius;
            else pos.z = b.maxZ + radius;
          }
        }
      }

      for (let i = 0; i < this.orientedBoxColliders.length; i++) {
        const ob = this.orientedBoxColliders[i];
        if (headY <= ob.minY || feetY >= ob.maxY) continue;

        const dx = pos.x - ob.cx;
        const dz = pos.z - ob.cz;
        // Rotate player offset into box local space (-rotY)
        let lx = dx * ob.c - dz * ob.s;
        let lz = dx * ob.s + dz * ob.c;

        const closestX = Math.max(-ob.hw, Math.min(lx, ob.hw));
        const closestZ = Math.max(-ob.hd, Math.min(lz, ob.hd));
        const ox = lx - closestX;
        const oz = lz - closestZ;
        const distSq = ox * ox + oz * oz;

        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const push = radius - dist;
            lx += (ox / dist) * push;
            lz += (oz / dist) * push;
          } else {
            const left = Math.abs(lx + ob.hw);
            const right = Math.abs(ob.hw - lx);
            const front = Math.abs(lz + ob.hd);
            const back = Math.abs(ob.hd - lz);
            const m = Math.min(left, right, front, back);
            if (m === left) lx = -ob.hw - radius;
            else if (m === right) lx = ob.hw + radius;
            else if (m === front) lz = -ob.hd - radius;
            else lz = ob.hd + radius;
          }
          // Rotate pushed local offset back to world space (+rotY)
          pos.x = ob.cx + lx * ob.c + lz * ob.s;
          pos.z = ob.cz - lx * ob.s + lz * ob.c;
        }
      }
    }
  }

  /**
   * Resolves horizontal circle-vs-AABB and circle-vs-OBB collisions for a character at (pos.x, pos.y, pos.z).
   * Substeps movement in <= 0.15m increments to prevent tunneling through thin walls.
   */
  resolveHorizontal(pos, radius = 0.42, height = 1.65, prevPos = null) {
    let startX = null;
    let startZ = null;
    let tracked = null;

    if (prevPos) {
      startX = prevPos.x;
      startZ = prevPos.z;
    } else {
      tracked = this._prevPositions.get(pos);
      if (tracked) {
        const d = Math.hypot(pos.x - tracked.x, pos.z - tracked.z);
        if (d <= 2.5) {
          startX = tracked.x;
          startZ = tracked.z;
        }
      }
    }

    if (startX !== null) {
      const dx = pos.x - startX;
      const dz = pos.z - startZ;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.0001) {
        const maxStep = 0.15;
        const steps = Math.min(24, Math.max(1, Math.ceil(dist / maxStep)));
        const stepDX = dx / steps;
        const stepDZ = dz / steps;
        pos.x = startX;
        pos.z = startZ;
        for (let s = 0; s < steps; s++) {
          pos.x += stepDX;
          pos.z += stepDZ;
          this._resolveStep(pos, radius, height);
        }
      } else {
        this._resolveStep(pos, radius, height);
      }
    } else {
      this._resolveStep(pos, radius, height);
    }

    // World bounds clamp
    pos.x = Math.max(-405, Math.min(405, pos.x));
    pos.z = Math.max(-405, Math.min(405, pos.z));

    if (tracked) {
      tracked.x = pos.x;
      tracked.z = pos.z;
    } else {
      this._prevPositions.set(pos, { x: pos.x, z: pos.z });
    }
  }
}
