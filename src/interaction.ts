import * as THREE from 'three';
import type { Interactable } from './types';

export class InteractionSystem {
  private raycaster = new THREE.Raycaster();
  private center = new THREE.Vector2(0, 0);
  private forward = new THREE.Vector3();
  private targetPos = new THREE.Vector3();
  private toTarget = new THREE.Vector3();
  private frameCounter = 0;
  private isTouch = false;
  public currentTarget: Interactable | null = null;

  setTouchMode(isTouch: boolean): void {
    this.isTouch = isTouch;
  }

  update(
    camera: THREE.PerspectiveCamera,
    interactables: Interactable[],
    force = false,
  ): Interactable | null {
    this.frameCounter++;
    // Run full raycast at ~30Hz unless forced (camera + player movement feels identical with half CPU cost)
    if (!force && this.frameCounter % 2 !== 0) {
      return this.currentTarget;
    }

    this.raycaster.setFromCamera(this.center, camera);
    camera.getWorldDirection(this.forward);
    const reachBonus = this.isTouch ? 0.35 : 0;
    const coneThreshold = this.isTouch ? 0.8 : 0.86;

    // 1. Direct raycast against interactive proxy meshes
    let best: Interactable | null = null;
    let bestDist = Infinity;

    for (let i = 0; i < interactables.length; i++) {
      const item = interactables[i];
      item.object.getWorldPosition(this.targetPos);
      const effectiveMaxDist = item.maxDistance + reachBonus;
      const maxCheck = effectiveMaxDist + 1.5;
      if (this.targetPos.distanceToSquared(camera.position) > maxCheck * maxCheck) {
        continue;
      }
      this.raycaster.far = effectiveMaxDist;
      // Single-mesh decoupled proxies don't need recursive traversal
      const recursive = item.object.children.length > 0;
      const hits = this.raycaster.intersectObject(item.object, recursive);
      if (hits.length > 0 && hits[0].distance < bestDist) {
        bestDist = hits[0].distance;
        best = item;
      }
    }

    // 2. Forgiving cone fallback when looking generally toward a nearby interactable
    if (!best) {
      let bestScore = -1;
      for (let i = 0; i < interactables.length; i++) {
        const item = interactables[i];
        item.object.getWorldPosition(this.targetPos);
        if (item.kind === 'npc' && item.object.position.y < 0.2) {
          this.targetPos.y += 0.9;
        }
        this.toTarget.subVectors(this.targetPos, camera.position);
        const dist = this.toTarget.length();
        if (dist > item.maxDistance + reachBonus) continue;
        this.toTarget.normalize();
        const dot = this.forward.dot(this.toTarget);
        if (dot > coneThreshold) {
          const score = dot - dist * 0.08;
          if (score > bestScore) {
            bestScore = score;
            best = item;
          }
        }
      }
    }

    this.currentTarget = best;
    return best;
  }
}

