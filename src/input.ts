export interface InputCallbacks {
  onInteract: () => void;
  onEscape: () => void;
  onToggleCareer: () => void;
  onTogglePhone: () => void;
  onTogglePause?: () => void;
}

export class InputManager {
  public keys = new Set<string>();
  public moveX = 0; // mobile joystick or gamepad
  public moveZ = 0;
  public sprint = false;
  public isTouchDevice = false;

  private callbacks: InputCallbacks;
  private isModalOpen: () => boolean;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onBlurBound: () => void;

  constructor(callbacks: InputCallbacks, isModalOpen: () => boolean) {
    this.callbacks = callbacks;
    this.isModalOpen = isModalOpen;
    this.isTouchDevice =
      window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onBlurBound = () => this.keys.clear();

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('blur', this.onBlurBound);
  }

  private isTypingTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  clearKeys(): void {
    this.keys.clear();
    this.moveX = 0;
    this.moveZ = 0;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.code === 'Escape') {
      if (this.isTypingTarget(e.target) && e.target instanceof HTMLElement) {
        e.target.blur();
      }
      if (this.isModalOpen()) {
        e.preventDefault();
        this.callbacks.onEscape();
      } else if (this.callbacks.onTogglePause) {
        e.preventDefault();
        this.callbacks.onTogglePause();
      }
      return;
    }

    if (this.isTypingTarget(e.target)) return;

    if (e.code === 'KeyM' && !e.repeat && this.callbacks.onTogglePause) {
      e.preventDefault();
      this.callbacks.onTogglePause();
      return;
    }

    if (e.code === 'KeyE' && !e.repeat) {
      if (!this.isModalOpen()) {
        e.preventDefault();
        this.callbacks.onInteract();
      }
      return;
    }

    if (e.code === 'Tab' && !e.repeat) {
      e.preventDefault();
      this.callbacks.onToggleCareer();
      return;
    }

    if (e.code === 'KeyP' && !e.repeat) {
      e.preventDefault();
      this.callbacks.onTogglePhone();
      return;
    }

    // Never capture gameplay movement keys while a modal/UI owns input
    if (this.isModalOpen()) return;

    this.keys.add(e.code);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  getMovementVector(): { forward: number; right: number; sprinting: boolean } {
    if (this.isModalOpen()) {
      return { forward: 0, right: 0, sprinting: false };
    }

    let forward = 0;
    let right = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) right += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) right -= 1;

    // Mobile joystick contribution
    if (Math.abs(this.moveX) > 0.05 || Math.abs(this.moveZ) > 0.05) {
      right += this.moveX;
      forward += this.moveZ;
    }

    // Hardware gamepad support (left stick)
    const pads = navigator.getGamepads?.();
    if (pads) {
      for (const pad of pads) {
        if (!pad) continue;
        if (Math.abs(pad.axes[0] ?? 0) > 0.18) right += pad.axes[0];
        if (Math.abs(pad.axes[1] ?? 0) > 0.18) forward -= pad.axes[1];
      }
    }

    const len = Math.hypot(forward, right);
    if (len > 1) {
      forward /= len;
      right /= len;
    }

    const sprinting =
      this.sprint || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    return { forward, right, sprinting };
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('blur', this.onBlurBound);
  }
}
