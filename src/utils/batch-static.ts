import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Merges static, non-interactive Three.js meshes within `root` grouped by
 * (material, castShadow, receiveShadow, vertex-attribute signature) to drastically
 * reduce WebGL draw calls without altering visual appearance, colliders, or
 * interactive/animated objects.
 */
export function batchStaticMeshes(
  root: THREE.Object3D,
  excludeObjects: Iterable<THREE.Object3D> = [],
  excludeMaterials: Iterable<THREE.Material> = [],
): { mergedGroups: number; meshesRemoved: number } {
  const excludedObjs = new Set<THREE.Object3D>(excludeObjects);
  const excludedMats = new Set<THREE.Material>(excludeMaterials);

  const isExcluded = (obj: THREE.Object3D): boolean => {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (excludedObjs.has(cur) || cur.userData?.noBatch || cur.userData?.interactable) {
        return true;
      }
      cur = cur.parent;
    }
    return false;
  };

  root.updateMatrixWorld(true);
  const rootInverse = new THREE.Matrix4().copy(root.matrixWorld).invert();

  interface Bucket {
    material: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    meshes: THREE.Mesh[];
  }

  const buckets = new Map<string, Bucket>();

  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    if ((obj as THREE.InstancedMesh).isInstancedMesh) return;
    if ((obj as THREE.SkinnedMesh).isSkinnedMesh) return;
    if (!obj.visible) return;
    if (isExcluded(obj)) return;

    const mesh = obj as THREE.Mesh;
    if (Array.isArray(mesh.material) || !mesh.material) return;
    if (excludedMats.has(mesh.material)) return;
    if (!mesh.geometry || !mesh.geometry.attributes?.position) return;

    const geo = mesh.geometry;
    const hasNormal = Boolean(geo.attributes.normal);
    const hasUv = Boolean(geo.attributes.uv);
    const hasColor = Boolean(geo.attributes.color);
    const key = `${mesh.material.uuid}|${mesh.castShadow ? 1 : 0}|${mesh.receiveShadow ? 1 : 0}|${hasNormal ? 1 : 0}|${hasUv ? 1 : 0}|${hasColor ? 1 : 0}`;

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        material: mesh.material,
        castShadow: mesh.castShadow,
        receiveShadow: mesh.receiveShadow,
        meshes: [],
      };
      buckets.set(key, bucket);
    }
    bucket.meshes.push(mesh);
  });

  let mergedGroups = 0;
  let meshesRemoved = 0;
  const relMatrix = new THREE.Matrix4();

  for (const bucket of buckets.values()) {
    if (bucket.meshes.length < 2) continue;

    const prepared: THREE.BufferGeometry[] = [];
    let failed = false;

    for (const mesh of bucket.meshes) {
      const src = mesh.geometry;
      // Convert to non-indexed so indexed and non-indexed primitives (e.g. GLB + BoxGeometry) merge cleanly
      const clone = src.index ? src.toNonIndexed() : src.clone();

      // Strip secondary/extra attributes (e.g. uv1, tangent, morphAttributes) that might mismatch across primitives
      for (const attrName of Object.keys(clone.attributes)) {
        if (
          attrName !== 'position' &&
          attrName !== 'normal' &&
          attrName !== 'uv' &&
          attrName !== 'color'
        ) {
          clone.deleteAttribute(attrName);
        }
      }
      clone.morphAttributes = {};

      relMatrix.multiplyMatrices(rootInverse, mesh.matrixWorld);
      clone.applyMatrix4(relMatrix);

      if (!clone.attributes.position || clone.attributes.position.count === 0) {
        clone.dispose();
        failed = true;
        break;
      }
      prepared.push(clone);
    }

    if (failed || prepared.length < 2) {
      for (const g of prepared) g.dispose();
      continue;
    }

    const merged = mergeGeometries(prepared, false);
    for (const g of prepared) g.dispose();
    if (!merged) continue;

    merged.computeBoundingSphere();
    merged.computeBoundingBox();

    const batchedMesh = new THREE.Mesh(merged, bucket.material);
    batchedMesh.name = `BatchedStatic_${mergedGroups}`;
    batchedMesh.castShadow = bucket.castShadow;
    batchedMesh.receiveShadow = bucket.receiveShadow;
    batchedMesh.frustumCulled = true;
    root.add(batchedMesh);

    for (const mesh of bucket.meshes) {
      mesh.parent?.remove(mesh);
    }

    mergedGroups += 1;
    meshesRemoved += bucket.meshes.length;
  }

  return { mergedGroups, meshesRemoved };
}
