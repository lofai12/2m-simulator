import * as THREE from 'three';
import type { CollisionWorld } from '../collision';
import type { Interactable, LocalizedText } from '../types';

export interface DecoupledDeviceColliderSpec {
  id: string;
  targetId: string;
  label: string;
  labelLoc: LocalizedText;
  actionText: string;
  actionKey: string;
  /** World center X/Z of the device */
  x: number;
  z: number;
  /** Rotation around Y in radians */
  rotY?: number;
  /** Interaction proxy box dimensions (width, height, depth) and center Y */
  proxySize: [number, number, number];
  proxyCenterY: number;
  maxDistance: number;
  /** Optional physical movement collider (separate from visual mesh) */
  physicsBox?: { hw: number; hd: number; tag: string };
  physicsCircle?: { radius: number; tag: string };
}

/**
 * Decoupled 3D Device Collider & Interaction Proxy Manager.
 *
 * Separates physical movement colliders (CollisionWorld AABBs/Circles) and
 * raycast interaction volumes (invisible zero-draw-call proxy meshes) from
 * visual 3D .glb meshes. Visual models can be swapped, scaled, or replaced
 * freely without modifying gameplay collision or raycast interaction logic.
 */
export class DecoupledColliderManager {
  public readonly proxyGroup: THREE.Group;
  private readonly proxyMaterial: THREE.MeshBasicMaterial;
  private readonly proxies = new Map<string, THREE.Mesh>();

  constructor() {
    this.proxyGroup = new THREE.Group();
    this.proxyGroup.name = 'DecoupledDeviceColliderProxies';
    // material.visible = false keeps object.visible = true for Three.js Raycaster
    // while emitting ZERO WebGL draw calls.
    this.proxyMaterial = new THREE.MeshBasicMaterial({
      visible: false,
      depthWrite: false,
    });
  }

  registerDevice(
    spec: DecoupledDeviceColliderSpec,
    collision: CollisionWorld,
    interactables: Interactable[],
    visualObject?: THREE.Object3D,
  ): THREE.Mesh {
    const rotY = spec.rotY ?? 0;

    // 1. Register decoupled physical movement collider if specified
    if (spec.physicsBox) {
      if (Math.abs(rotY) > 1e-4) {
        collision.addRotatedBox(
          spec.x,
          spec.z,
          spec.physicsBox.hw,
          spec.physicsBox.hd,
          rotY,
          spec.physicsBox.tag,
        );
      } else {
        collision.addBox(
          spec.x,
          spec.z,
          spec.physicsBox.hw,
          spec.physicsBox.hd,
          spec.physicsBox.tag,
        );
      }
    } else if (spec.physicsCircle) {
      collision.addCircle(spec.x, spec.z, spec.physicsCircle.radius, spec.physicsCircle.tag);
    }

    // 2. Create decoupled raycast interaction proxy volume
    const [w, h, d] = spec.proxySize;
    const proxy = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.proxyMaterial);
    proxy.name = `ColliderProxy_${spec.targetId}`;
    proxy.position.set(spec.x, spec.proxyCenterY, spec.z);
    proxy.rotation.y = rotY;
    proxy.userData.deviceId = spec.targetId;
    proxy.userData.decoupledCollider = true;
    this.proxyGroup.add(proxy);
    this.proxies.set(spec.targetId, proxy);

    // 3. Register interactable pointing at the decoupled proxy (not the visual mesh)
    interactables.push({
      id: spec.id,
      label: spec.label,
      labelLoc: spec.labelLoc,
      actionText: spec.actionText,
      actionKey: spec.actionKey,
      kind: 'device',
      targetId: spec.targetId,
      object: proxy,
      visualObject,
      maxDistance: spec.maxDistance,
    });

    return proxy;
  }

  getProxy(targetId: string): THREE.Mesh | undefined {
    return this.proxies.get(targetId);
  }

  get count(): number {
    return this.proxies.size;
  }
}
