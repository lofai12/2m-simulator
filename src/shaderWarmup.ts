import * as THREE from 'three';

export interface WarmupOptions {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.Camera;
  textures?: THREE.Texture[];
}

export async function warmupShaders({
  renderer,
  scene,
  camera,
  textures = [],
}: WarmupOptions): Promise<void> {
  for (const tex of textures) {
    renderer.initTexture(tex);
  }
  await renderer.compileAsync(scene, camera);
  renderer.render(scene, camera);
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
}
