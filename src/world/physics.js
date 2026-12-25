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
    this.floorSurfaces = [];
  }

  addBox(minX, minY, minZ, maxX, maxY, maxZ) {
    this.boxColliders.push({ minX, minY, minZ, maxX, maxY, maxZ });
  }

  addWall(cx, cy, cz, w, h, d) {
    this.addBox(cx - w / 2, cy, cz - d / 2, cx + w / 2, cy + h, cz + d / 2);
  }

  addFloor(minX, maxX, minZ, maxZ, yOrFn) {
    this.floorSurfaces.push({ minX, maxX, minZ, maxZ, yOrFn });
  }

  /**
   * Returns highest walkable ground Y at (x, z) that is <= feetY + maxStepUp
   */
  getGroundY(x, z, feetY, maxStepUp = 0.85) {
    let bestY = getHeightAt(x, z);

    for (let i = 0; i < this.floorSurfaces.length; i++) {
      const f = this.floorSurfaces[i];
      if (x >= f.minX && x <= f.maxX && z >= f.minZ && z <= f.maxZ) {
        const sy = typeof f.yOrFn === 'function' ? f.yOrFn(x, z) : f.yOrFn;
        if (sy <= feetY + maxStepUp && sy > bestY) {
          bestY = sy;
        }
      }
    }
    return bestY;
  }

  /**
   * Resolves horizontal circle-vs-AABB collisions for a character at (pos.x, pos.y, pos.z)
   */
  resolveHorizontal(pos, radius = 0.42, height = 1.65) {
    const feetY = pos.y + 0.15;
    const headY = pos.y + height;

    for (let pass = 0; pass < 2; pass++) {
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
    }

    // World bounds clamp
    pos.x = Math.max(-405, Math.min(405, pos.x));
    pos.z = Math.max(-405, Math.min(405, pos.z));
  }
}
