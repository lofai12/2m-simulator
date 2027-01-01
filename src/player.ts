import * as THREE from 'three';
import type { CollisionWorld, DynamicObstacle } from './collision';
import type { FirstPersonCamera } from './camera';
import type { InputManager } from './input';

export class PlayerController {
  // Spawn inside IT Support Hub facing -Z directly toward Ticketing Workstation & Mas Arif
  public position = new THREE.Vector3(-11.5, 1.62, -5.2);
  public radius = 0.34;
  private walkSpeed = 3.6;
  private sprintSpeed = 5.6;
  private bobTimer = 0;
  private stepAccum = 0;
  private onStep: () => void;

  constructor(onStep: () => void) {
    this.onStep = onStep;
  }

  update(
    dt: number,
    input: InputManager,
    fpCam: FirstPersonCamera,
    collision: CollisionWorld,
    dynamicObstacles: DynamicObstacle[],
  ): void {
    const { forward, right, sprinting } = input.getMovementVector();
    const speed = sprinting ? this.sprintSpeed : this.walkSpeed;

    const sinY = Math.sin(fpCam.yaw);
    const cosY = Math.cos(fpCam.yaw);
    // Forward vector for yaw=0 is (0, 0, -1)
    const fwdX = -sinY;
    const fwdZ = -cosY;
    const rightX = cosY;
    const rightZ = -sinY;

    const vx = (fwdX * forward + rightX * right) * speed * dt;
    const vz = (fwdZ * forward + rightZ * right) * speed * dt;

    // Smooth circle-vs-AABB & circle-vs-circle sliding collision
    const prevX = this.position.x;
    const prevZ = this.position.z;
    const res = collision.resolveMove(
      prevX,
      prevZ,
      vx,
      vz,
      this.radius,
      dynamicObstacles,
    );
    this.position.x = res.x;
    this.position.z = res.z;

    const actualMove = Math.hypot(this.position.x - prevX, this.position.z - prevZ);
    const moving = actualMove > 0.002;
    if (moving) {
      this.bobTimer += dt * (sprinting ? 12 : 8.5);
      this.stepAccum += dt * (sprinting ? 2.5 : 1.75);
      if (this.stepAccum >= 1) {
        this.stepAccum = 0;
        this.onStep();
      }
    } else {
      this.bobTimer = 0;
      this.stepAccum = 0.6;
    }

    const bobOffset = moving ? Math.sin(this.bobTimer) * 0.032 : 0;
    fpCam.camera.position.set(this.position.x, 1.62 + bobOffset, this.position.z);
  }

  teleport(x: number, z: number, fpCam: FirstPersonCamera, yaw: number): void {
    this.position.set(x, 1.62, z);
    fpCam.setLook(yaw, -0.04);
    fpCam.camera.position.copy(this.position);
  }
}
