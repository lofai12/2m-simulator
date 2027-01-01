import type { ColliderBox, ColliderCircle } from './types';

export interface DynamicObstacle {
  id: string;
  x: number;
  z: number;
  radius: number;
}

/**
 * Modular physical collision world for walls, partitions, doorframes,
 * workstations (desk + chair + PC/monitor footprint), server racks,
 * cabinets, printers, pantry counters, and dynamic NPCs.
 *
 * Purely geometric (AABB + Circle), so it never interferes with Three.js
 * visual raycasts for device/NPC `E` interactions.
 */
export class CollisionWorld {
  public boxes: ColliderBox[] = [];
  public circles: ColliderCircle[] = [];

  addBox(cx: number, cz: number, hw: number, hd: number, tag = 'prop'): void {
    this.boxes.push({
      minX: cx - hw,
      maxX: cx + hw,
      minZ: cz - hd,
      maxZ: cz + hd,
      tag,
    });
  }

  addBoxBounds(minX: number, maxX: number, minZ: number, maxZ: number, tag = 'wall'): void {
    this.boxes.push({ minX, maxX, minZ, maxZ, tag });
  }

  /**
   * Adds an AABB fitted to a box rotated around Y by rotY.
   * For axis-aligned furniture (0, 90, 180, 270 deg), this is exact.
   */
  addRotatedBox(cx: number, cz: number, hw: number, hd: number, rotY: number, tag = 'furniture'): void {
    const c = Math.abs(Math.cos(rotY));
    const s = Math.abs(Math.sin(rotY));
    const effHW = hw * c + hd * s;
    const effHD = hw * s + hd * c;
    this.addBox(cx, cz, effHW, effHD, tag);
  }

  addCircle(x: number, z: number, radius: number, tag = 'prop'): void {
    this.circles.push({ x, z, radius, tag });
  }

  /**
   * Modular Workstation Collider:
   * - Desk + Monitor + PC + Keyboard/Mouse unified smooth AABB footprint (1.56m x 0.82m)
   * - Separate office chair cylinder collider at the chair's actual world position
   * Keeps players and NPCs from walking through desks/chairs without snagging on tiny sub-parts.
   */
  addWorkstation(
    deskX: number,
    deskZ: number,
    rotY: number,
    chairX: number,
    chairZ: number,
    idPrefix: string,
  ): void {
    this.addRotatedBox(deskX, deskZ, 0.78, 0.42, rotY, `ws_desk_${idPrefix}`);
    this.addCircle(chairX, chairZ, 0.27, `ws_chair_${idPrefix}`);
  }

  get totalCount(): number {
    return this.boxes.length + this.circles.length;
  }

  /**
   * Checks whether a circle at (x, z, radius) overlaps any static collider.
   */
  overlapsStatic(x: number, z: number, radius: number, ignoreTags?: Set<string>): boolean {
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (ignoreTags && b.tag && ignoreTags.has(b.tag)) continue;
      const closestX = Math.max(b.minX, Math.min(x, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(z, b.maxZ));
      const dx = x - closestX;
      const dz = z - closestZ;
      if (dx * dx + dz * dz < radius * radius) {
        return true;
      }
    }
    for (let i = 0; i < this.circles.length; i++) {
      const c = this.circles[i];
      if (ignoreTags && c.tag && ignoreTags.has(c.tag)) continue;
      const dx = x - c.x;
      const dz = z - c.z;
      const minDist = radius + c.radius;
      if (dx * dx + dz * dz < minDist * minDist) {
        return true;
      }
    }
    return false;
  }

  /**
   * Resolves circle movement smoothly against all static AABBs, static circles,
   * and optional dynamic circles (e.g. NPCs) with multi-pass push-out so
   * movement slides cleanly along walls, desks, and chairs without snagging.
   */
  resolveMove(
    startX: number,
    startZ: number,
    dx: number,
    dz: number,
    radius: number,
    dynamicObstacles?: DynamicObstacle[],
    ignoreSelfId?: string,
    ignoreTags?: Set<string>,
  ): { x: number; z: number; collided: boolean } {
    const totalDist = Math.hypot(dx, dz);
    const maxStep = 0.14;
    const steps = Math.max(1, Math.ceil(totalDist / maxStep));
    const stepDx = dx / steps;
    const stepDz = dz / steps;

    let x = startX;
    let z = startZ;
    let collided = false;

    for (let s = 0; s < steps; s++) {
      x += stepDx;
      z += stepDz;

      const iterations = 3;
      for (let iter = 0; iter < iterations; iter++) {
        // 1. Static AABBs (walls, desks, racks, cabinets, counters)
        for (let i = 0; i < this.boxes.length; i++) {
          const b = this.boxes[i];
          if (ignoreTags && b.tag && ignoreTags.has(b.tag)) continue;

          const closestX = Math.max(b.minX, Math.min(x, b.maxX));
          const closestZ = Math.max(b.minZ, Math.min(z, b.maxZ));
          const diffX = x - closestX;
          const diffZ = z - closestZ;
          const distSq = diffX * diffX + diffZ * diffZ;

          if (distSq < radius * radius) {
            collided = true;
            if (distSq > 1e-8) {
              const dist = Math.sqrt(distSq);
              const push = radius - dist + 0.0005;
              x += (diffX / dist) * push;
              z += (diffZ / dist) * push;
            } else {
              const left = x - b.minX;
              const right = b.maxX - x;
              const top = z - b.minZ;
              const bottom = b.maxZ - z;
              const minPen = Math.min(left, right, top, bottom);
              if (minPen === left) x = b.minX - radius - 0.001;
              else if (minPen === right) x = b.maxX + radius + 0.001;
              else if (minPen === top) z = b.minZ - radius - 0.001;
              else z = b.maxZ + radius + 0.001;
            }
          }
        }

        // 2. Static Circles (chairs, plants, trash bins, water dispenser, round tables)
        for (let i = 0; i < this.circles.length; i++) {
          const c = this.circles[i];
          if (ignoreTags && c.tag && ignoreTags.has(c.tag)) continue;
          const diffX = x - c.x;
          const diffZ = z - c.z;
          const minDist = radius + c.radius;
          const distSq = diffX * diffX + diffZ * diffZ;
          if (distSq < minDist * minDist) {
            collided = true;
            const dist = Math.sqrt(distSq);
            if (dist > 1e-6) {
              const push = minDist - dist + 0.0005;
              x += (diffX / dist) * push;
              z += (diffZ / dist) * push;
            } else {
              x += minDist;
            }
          }
        }

        // 3. Dynamic Circles (NPCs)
        if (dynamicObstacles) {
          for (let i = 0; i < dynamicObstacles.length; i++) {
            const o = dynamicObstacles[i];
            if (ignoreSelfId && o.id === ignoreSelfId) continue;
            const diffX = x - o.x;
            const diffZ = z - o.z;
            const minDist = radius + o.radius;
            const distSq = diffX * diffX + diffZ * diffZ;
            if (distSq < minDist * minDist) {
              collided = true;
              const dist = Math.sqrt(distSq);
              if (dist > 1e-6) {
                const push = minDist - dist + 0.0005;
                x += (diffX / dist) * push;
                z += (diffZ / dist) * push;
              } else {
                x += minDist;
              }
            }
          }
        }
      }
    }

    // Hard interior bounds safety clamp
    x = Math.max(-15.55, Math.min(15.55, x));
    z = Math.max(-11.55, Math.min(11.55, z));

    return { x, z, collided };
  }
}
