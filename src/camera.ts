import * as THREE from 'three';

export class FirstPersonCamera {
  public camera: THREE.PerspectiveCamera;
  public yaw = 0; // 0 looks toward -Z
  public pitch = -0.04;
  public isPointerLocked = false;

  private canvas: HTMLCanvasElement;
  private canControl: () => boolean;
  private onPointerLockChange: (locked: boolean) => void;

  // Seamless drag-to-look fallback when pointer lock is not active (e.g. after ESC)
  private draggingLook = false;
  private dragPointerId: number | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragLastX = 0;
  private dragLastY = 0;
  private dragMoved = false;

  // Anti-spike guard to prevent wild camera jumps on pointer lock entry/exit
  private ignoreMouseUntil = 0;
  private skipNextLockedMove = false;

  private onMouseMoveBound: (e: MouseEvent) => void;
  private onLockChangeBound: () => void;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;
  private onContextMenuBound: (e: MouseEvent) => void;
  private onBlurBound: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    canControl: () => boolean,
    onPointerLockChange: (locked: boolean) => void,
  ) {
    this.canvas = canvas;
    this.canControl = canControl;
    this.onPointerLockChange = onPointerLockChange;

    this.camera = new THREE.PerspectiveCamera(
      68,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.08,
      70,
    );
    this.camera.rotation.order = 'YXZ';
    this.applyRotation();

    this.onMouseMoveBound = this.handleMouseMove.bind(this);
    this.onLockChangeBound = this.handleLockChange.bind(this);
    this.onPointerDownBound = this.handlePointerDown.bind(this);
    this.onPointerMoveBound = this.handlePointerMove.bind(this);
    this.onPointerUpBound = this.handlePointerUp.bind(this);
    this.onContextMenuBound = this.handleContextMenu.bind(this);
    this.onBlurBound = this.cancelDrag.bind(this);

    document.addEventListener('mousemove', this.onMouseMoveBound);
    document.addEventListener('pointerlockchange', this.onLockChangeBound);
    this.canvas.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('pointercancel', this.onPointerUpBound);
    this.canvas.addEventListener('contextmenu', this.onContextMenuBound);
    window.addEventListener('blur', this.onBlurBound);
  }

  requestLock(): void {
    if (!this.canControl()) return;
    if (document.pointerLockElement === this.canvas) return;
    if (!this.canvas.requestPointerLock) return;
    this.skipNextLockedMove = true;
    this.ignoreMouseUntil = performance.now() + 70;
    try {
      const res = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      if (res && typeof res.catch === 'function') {
        res.catch(() => {
          // Pointer lock may be blocked (e.g. ESC cooldown or headless sandbox) — drag-look fallback stays ready!
        });
      }
    } catch {
      // Ignore gracefully
    }
  }

  /**
   * Called when entering any UI modal, task panel, NusaOS desktop, phone, or pause menu.
   * Immediately cancels any active drag-look and releases pointer lock so the cursor works right away.
   */
  suspendForUi(): void {
    this.cancelDrag();
    this.unlock();
    this.canvas.style.cursor = 'default';
  }

  /**
   * Called when returning from a UI modal/task back into active 3D gameplay.
   * Applies anti-spike protection and automatically restores pointer lock when triggered by a user click.
   */
  resumeGameplayControl(fromUserGesture = false): void {
    this.cancelDrag();
    this.skipNextLockedMove = true;
    this.ignoreMouseUntil = performance.now() + 90;
    if (this.canControl()) {
      this.canvas.style.cursor = 'grab';
      if (fromUserGesture) {
        this.requestLock();
      }
    }
  }

  private cancelDrag(): void {
    if (this.draggingLook && this.dragPointerId !== null) {
      try {
        if (this.canvas.hasPointerCapture?.(this.dragPointerId)) {
          this.canvas.releasePointerCapture(this.dragPointerId);
        }
      } catch {
        // Ignore if pointer already released
      }
    }
    this.draggingLook = false;
    this.dragPointerId = null;
    this.dragMoved = false;
  }

  private handleContextMenu(e: MouseEvent): void {
    if (this.canControl()) {
      e.preventDefault();
    }
  }

  private handlePointerDown(e: PointerEvent): void {
    // Only handle mouse/pen directly on the gameplay canvas when gameplay owns input
    if (e.pointerType === 'touch') return;
    if (e.target !== this.canvas) return;
    if (!this.canControl()) return;
    if (this.isPointerLocked) return;
    if (e.button !== 0 && e.button !== 2) return;

    this.draggingLook = true;
    this.dragPointerId = e.pointerId;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.dragLastX = e.clientX;
    this.dragLastY = e.clientY;
    this.dragMoved = false;
    this.canvas.style.cursor = 'grabbing';
    try {
      this.canvas.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore if pointer capture unavailable
    }
  }

  private handlePointerMove(e: PointerEvent): void {
    if (!this.draggingLook || e.pointerId !== this.dragPointerId) return;
    if (!this.canControl() || this.isPointerLocked) {
      this.cancelDrag();
      return;
    }
    const dx = e.clientX - this.dragLastX;
    const dy = e.clientY - this.dragLastY;
    this.dragLastX = e.clientX;
    this.dragLastY = e.clientY;

    if (!this.dragMoved && Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY) >= 5) {
      this.dragMoved = true;
    }
    if (this.dragMoved) {
      const clampedDx = Math.max(-80, Math.min(80, dx));
      const clampedDy = Math.max(-80, Math.min(80, dy));
      const sensitivity = 0.0032;
      this.rotate(-clampedDx * sensitivity, -clampedDy * sensitivity);
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    if (!this.draggingLook || e.pointerId !== this.dragPointerId) return;
    const wasQuickClick = !this.dragMoved && e.button === 0;
    this.cancelDrag();
    if (!this.canControl()) {
      this.canvas.style.cursor = 'default';
      return;
    }
    this.canvas.style.cursor = 'grab';
    // Quick left click on canvas engages pointer lock for full free-look
    if (wasQuickClick) {
      this.requestLock();
    }
  }

  private handleLockChange(): void {
    const locked = document.pointerLockElement === this.canvas;
    this.isPointerLocked = locked;
    this.cancelDrag();
    if (locked) {
      this.skipNextLockedMove = true;
      this.ignoreMouseUntil = performance.now() + 70;
    } else if (this.canControl()) {
      this.canvas.style.cursor = 'grab';
    } else {
      this.canvas.style.cursor = 'default';
    }
    this.onPointerLockChange(this.isPointerLocked);
  }

  private handleMouseMove(e: MouseEvent): void {
    if (!this.isPointerLocked || !this.canControl()) return;
    if (this.skipNextLockedMove) {
      this.skipNextLockedMove = false;
      return;
    }
    if (performance.now() < this.ignoreMouseUntil) return;

    // Guard against browser pointer-lock warp spikes (>100px single-frame jumps)
    if (Math.abs(e.movementX) > 120 || Math.abs(e.movementY) > 120) return;

    const clampedX = Math.max(-65, Math.min(65, e.movementX));
    const clampedY = Math.max(-65, Math.min(65, e.movementY));
    const sensitivity = 0.0022;
    this.rotate(-clampedX * sensitivity, -clampedY * sensitivity);
  }

  rotate(deltaYaw: number, deltaPitch: number): void {
    this.yaw += deltaYaw;
    this.pitch = Math.max(-1.22, Math.min(1.22, this.pitch + deltaPitch));
    this.applyRotation();
  }

  setLook(yaw: number, pitch = -0.04): void {
    this.yaw = yaw;
    this.pitch = Math.max(-1.22, Math.min(1.22, pitch));
    this.applyRotation();
  }

  applyRotation(): void {
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
    this.camera.rotation.z = 0;
  }

  unlock(): void {
    if (document.pointerLockElement === this.canvas && document.exitPointerLock) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore if exitPointerLock fails
      }
    }
  }

  pollGamepadLook(dt: number): void {
    if (!this.canControl()) return;
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    for (const pad of pads) {
      if (!pad) continue;
      const rx = pad.axes[2] ?? 0;
      const ry = pad.axes[3] ?? 0;
      if (Math.abs(rx) > 0.18 || Math.abs(ry) > 0.18) {
        this.rotate(-rx * 2.1 * dt, -ry * 1.6 * dt);
      }
    }
  }

  dispose(): void {
    this.cancelDrag();
    document.removeEventListener('mousemove', this.onMouseMoveBound);
    document.removeEventListener('pointerlockchange', this.onLockChangeBound);
    this.canvas.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('pointercancel', this.onPointerUpBound);
    this.canvas.removeEventListener('contextmenu', this.onContextMenuBound);
    window.removeEventListener('blur', this.onBlurBound);
  }
}
