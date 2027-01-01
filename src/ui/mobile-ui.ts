import type { FirstPersonCamera } from '../camera';
import { i18n } from '../i18n';
import type { InputManager } from '../input';

export class MobileUI {
  private root: HTMLElement;
  private joyZone: HTMLElement;
  private joyBase: HTMLElement | null;
  private joyKnob: HTMLElement;
  private lookZone: HTMLElement;
  private interactBtn: HTMLButtonElement;
  private interactLabelEl: HTMLElement | null;
  private sprintBtn: HTMLButtonElement | null;
  private sprintLabelEl: HTMLElement | null;
  private centerCamBtn: HTMLButtonElement | null;

  private portraitOverlay: HTMLElement | null;
  private portraitLockBtn: HTMLButtonElement | null;
  private portraitContinueBtn: HTMLButtonElement | null;

  private enabled = false;
  private visible = false;
  private hasTarget = false;
  private portraitDismissed = false;
  private portraitVisible = false;

  private joyTouchId: number | null = null;
  private joyOriginX = 0;
  private joyOriginY = 0;

  private lookTouchId: number | null = null;
  private lookLastX = 0;
  private lookLastY = 0;

  private onTouchEnableBound: () => void;
  private onOrientationCheckBound: () => void;

  constructor(
    private input: InputManager,
    private fpCam: FirstPersonCamera,
    private onInteract: () => void,
    private onTouchDetected?: () => void,
  ) {
    this.root = document.getElementById('mobile-controls')!;
    this.joyZone = document.getElementById('mobile-joystick-zone')!;
    this.joyBase = this.joyZone.querySelector('.joystick-base');
    this.joyKnob = document.getElementById('joystick-knob')!;
    this.lookZone = document.getElementById('mobile-look-zone')!;
    this.interactBtn = document.getElementById('mobile-interact-btn') as HTMLButtonElement;
    this.interactLabelEl = document.getElementById('mobile-interact-label');
    this.sprintBtn = document.getElementById('mobile-sprint-btn') as HTMLButtonElement | null;
    this.sprintLabelEl = document.getElementById('mobile-sprint-label');
    this.centerCamBtn = document.getElementById('mobile-center-cam-btn') as HTMLButtonElement | null;

    this.portraitOverlay = document.getElementById('portrait-rotate-overlay');
    this.portraitLockBtn = document.getElementById('btn-rotate-lock') as HTMLButtonElement | null;
    this.portraitContinueBtn = document.getElementById(
      'btn-rotate-continue',
    ) as HTMLButtonElement | null;

    this.enabled = input.isTouchDevice;
    this.bindPortraitOverlay();

    this.onOrientationCheckBound = () => this.updateOrientationState();
    window.addEventListener('resize', this.onOrientationCheckBound);
    window.addEventListener('orientationchange', this.onOrientationCheckBound);

    this.onTouchEnableBound = () => {
      if (!this.enabled) {
        this.enabled = true;
        this.input.isTouchDevice = true;
        document.body.classList.add('is-touch-device');
        this.bindControlEvents();
        this.onTouchDetected?.();
        if (this.visible) {
          this.root.classList.remove('hidden');
        }
        this.updateOrientationState();
      }
    };

    if (this.enabled) {
      document.body.classList.add('is-touch-device');
      this.bindControlEvents();
    } else {
      window.addEventListener('touchstart', this.onTouchEnableBound, { passive: true, once: true });
    }

    this.refreshLanguage();
    this.updateOrientationState();
  }

  get isEnabled(): boolean {
    return this.enabled;
  }

  get isPortraitOverlayVisible(): boolean {
    return this.portraitVisible;
  }

  private isPortraitMobile(): boolean {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (h <= w) return false;
    // Trigger on touch devices or narrow portrait screens (phones / portrait tablets)
    return this.enabled || w <= 900;
  }

  updateOrientationState(): void {
    const inPortrait = this.isPortraitMobile();
    document.body.classList.toggle('is-portrait-mobile', inPortrait);
    if (!inPortrait) {
      // Automatically reset dismissal once player rotates to landscape
      this.portraitDismissed = false;
    }
    const shouldShow = inPortrait && !this.portraitDismissed;
    this.portraitVisible = shouldShow;
    if (this.portraitOverlay) {
      this.portraitOverlay.classList.toggle('hidden', !shouldShow);
    }
    if (this.portraitLockBtn) {
      const canLock =
        typeof screen !== 'undefined' &&
        typeof screen.orientation !== 'undefined' &&
        typeof (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock ===
          'function';
      this.portraitLockBtn.classList.toggle('hidden', !canLock);
    }
  }

  private bindPortraitOverlay(): void {
    this.portraitContinueBtn?.addEventListener('click', () => {
      this.portraitDismissed = true;
      this.updateOrientationState();
    });

    this.portraitLockBtn?.addEventListener('click', async () => {
      try {
        if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
          await document.documentElement.requestFullscreen().catch(() => {});
        }
        const orient = screen.orientation as ScreenOrientation & {
          lock?: (orientation: string) => Promise<void>;
        };
        if (orient?.lock) {
          await orient.lock('landscape');
        }
      } catch {
        // Orientation lock is unsupported or blocked by browser — keep guide cleanly usable
      } finally {
        this.updateOrientationState();
      }
    });
  }

  refreshLanguage(): void {
    const set = (id: string, key: string) => {
      const el = document.getElementById(id);
      if (el) el.textContent = i18n.t(key);
    };
    set('rotate-title', 'rotateTitle');
    set('rotate-desc', 'rotateDesc');
    set('rotate-hint', 'rotateHint');
    set('btn-rotate-lock', 'rotateLockBtn');
    set('btn-rotate-continue', 'rotateContinueBtn');

    if (this.sprintLabelEl) {
      this.sprintLabelEl.textContent = this.input.sprint
        ? i18n.t('mobileSprintOn')
        : i18n.t('mobileSprint');
    }
    if (this.centerCamBtn) {
      this.centerCamBtn.title = i18n.t('mobileCenterCam');
      this.centerCamBtn.setAttribute('aria-label', i18n.t('mobileCenterCam'));
    }
    if (this.interactLabelEl && !this.hasTarget) {
      this.interactLabelEl.textContent = i18n.t('mobileInteract');
    }
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
    if (!this.enabled) {
      this.root.classList.add('hidden');
      return;
    }
    this.root.classList.toggle('hidden', !visible);
    if (!visible) {
      this.resetInputs();
    }
  }

  private resetInputs(): void {
    this.joyTouchId = null;
    this.lookTouchId = null;
    this.input.moveX = 0;
    this.input.moveZ = 0;
    this.joyKnob.style.transform = 'translate(0px, 0px)';
    this.joyZone.classList.remove('active');
  }

  setInteractVisible(visible: boolean, label?: string): void {
    this.hasTarget = visible;
    if (!this.enabled) return;
    this.interactBtn.classList.toggle('has-target', visible);
    this.interactBtn.disabled = !visible;
    const text = visible && label
      ? label.length > 18
        ? i18n.t('mobileInteract')
        : label.toUpperCase()
      : i18n.t('mobileInteract');
    if (this.interactLabelEl) {
      this.interactLabelEl.textContent = text;
    } else {
      this.interactBtn.textContent = text;
    }
  }

  private vibrate(ms: number): void {
    try {
      navigator.vibrate?.(ms);
    } catch {
      // Ignore on unsupported browsers (iOS Safari)
    }
  }

  private bindControlEvents(): void {
    // Interact button
    this.interactBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!this.hasTarget) return;
      this.vibrate(14);
      this.onInteract();
    });

    // Sprint toggle button
    this.sprintBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.input.sprint = !this.input.sprint;
      this.sprintBtn?.classList.toggle('active', this.input.sprint);
      this.sprintBtn?.setAttribute('aria-pressed', String(this.input.sprint));
      if (this.sprintLabelEl) {
        this.sprintLabelEl.textContent = this.input.sprint
          ? i18n.t('mobileSprintOn')
          : i18n.t('mobileSprint');
      }
      this.vibrate(10);
    });

    // Quick camera level / center pitch button
    this.centerCamBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.fpCam.setLook(this.fpCam.yaw, -0.04);
      this.vibrate(8);
    });

    // Virtual Joystick (left thumb)
    this.joyZone.addEventListener(
      'touchstart',
      (e) => {
        if (this.joyTouchId !== null) return;
        e.preventDefault();
        const t = e.changedTouches[0];
        this.joyTouchId = t.identifier;
        const rect = (this.joyBase ?? this.joyZone).getBoundingClientRect();
        this.joyOriginX = rect.left + rect.width / 2;
        this.joyOriginY = rect.top + rect.height / 2;
        this.joyZone.classList.add('active');
        this.updateJoystick(t.clientX, t.clientY);
      },
      { passive: false },
    );

    this.joyZone.addEventListener(
      'touchmove',
      (e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === this.joyTouchId) {
            e.preventDefault();
            this.updateJoystick(t.clientX, t.clientY);
          }
        }
      },
      { passive: false },
    );

    const endJoy = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.joyTouchId) {
          this.joyTouchId = null;
          this.input.moveX = 0;
          this.input.moveZ = 0;
          this.joyKnob.style.transform = 'translate(0px, 0px)';
          this.joyZone.classList.remove('active');
        }
      }
    };
    this.joyZone.addEventListener('touchend', endJoy, { passive: true });
    this.joyZone.addEventListener('touchcancel', endJoy, { passive: true });

    // Responsive Touch-Drag Camera Look (right half of screen)
    this.lookZone.addEventListener(
      'touchstart',
      (e) => {
        if (this.lookTouchId !== null) return;
        e.preventDefault();
        const t = e.changedTouches[0];
        this.lookTouchId = t.identifier;
        this.lookLastX = t.clientX;
        this.lookLastY = t.clientY;
      },
      { passive: false },
    );

    this.lookZone.addEventListener(
      'touchmove',
      (e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === this.lookTouchId) {
            e.preventDefault();
            const dx = t.clientX - this.lookLastX;
            const dy = t.clientY - this.lookLastY;
            this.lookLastX = t.clientX;
            this.lookLastY = t.clientY;
            // Slightly gentler sensitivity on large tablets, snappy on phones
            const isTablet = window.innerWidth >= 900;
            const sensX = isTablet ? 0.0042 : 0.0056;
            const sensY = isTablet ? 0.0034 : 0.0044;
            this.fpCam.rotate(-dx * sensX, -dy * sensY);
          }
        }
      },
      { passive: false },
    );

    const endLook = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.lookTouchId) {
          this.lookTouchId = null;
        }
      }
    };
    this.lookZone.addEventListener('touchend', endLook, { passive: true });
    this.lookZone.addEventListener('touchcancel', endLook, { passive: true });
  }

  private updateJoystick(x: number, y: number): void {
    const baseW = this.joyBase ? this.joyBase.clientWidth : 108;
    const maxR = Math.max(28, baseW * 0.36);
    const dx = x - this.joyOriginX;
    const dy = y - this.joyOriginY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const ang = Math.atan2(dy, dx);
    const nx = Math.cos(ang) * clamped;
    const ny = Math.sin(ang) * clamped;
    this.joyKnob.style.transform = `translate(${nx.toFixed(1)}px, ${ny.toFixed(1)}px)`;
    this.input.moveX = nx / maxR;
    this.input.moveZ = -ny / maxR;
  }

  dispose(): void {
    window.removeEventListener('resize', this.onOrientationCheckBound);
    window.removeEventListener('orientationchange', this.onOrientationCheckBound);
    window.removeEventListener('touchstart', this.onTouchEnableBound);
  }
}
