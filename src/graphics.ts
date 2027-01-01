export type GraphicsPreset = 'low' | 'medium' | 'high' | 'custom';
export type ShadowQuality = 'off' | 'low' | 'medium' | 'high';
export type TextureQuality = 'low' | 'medium' | 'high';
export type RenderDistanceLevel = 'near' | 'medium' | 'far';
export type LightingQuality = 'low' | 'medium' | 'high';

export interface GraphicsSettings {
  preset: GraphicsPreset;
  shadowQuality: ShadowQuality;
  textureQuality: TextureQuality;
  renderDistance: RenderDistanceLevel;
  lightingEffects: LightingQuality;
  adaptivePerformance: boolean;
}

export interface EffectiveGraphicsConfig {
  pixelRatio: number;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  shadowUpdateInterval: number;
  npcCastShadows: boolean;
  anisotropy: number;
  useMipmaps: boolean;
  cameraFar: number;
  fogNear: number;
  fogFar: number;
  propCullDist: number;
  npcCullDist: number;
  npcDetailDist: number;
  maxActiveNpcs: number;
  envIntensity: number;
  pointLightScale: number;
  showDaylightPools: boolean;
}

export interface PerfStats {
  fps: number;
  avgFrameMs: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  pixelRatio: number;
  adaptiveTierOffset: number;
  visibleNpcs: number;
  totalNpcs: number;
  preset: GraphicsPreset;
}

const STORAGE_KEY = 'day_in_it_graphics_v1';

export const GRAPHICS_PRESETS: Record<
  Exclude<GraphicsPreset, 'custom'>,
  Omit<GraphicsSettings, 'preset' | 'adaptivePerformance'>
> = {
  low: {
    shadowQuality: 'off',
    textureQuality: 'low',
    renderDistance: 'near',
    lightingEffects: 'low',
  },
  medium: {
    shadowQuality: 'medium',
    textureQuality: 'medium',
    renderDistance: 'medium',
    lightingEffects: 'medium',
  },
  high: {
    shadowQuality: 'high',
    textureQuality: 'high',
    renderDistance: 'far',
    lightingEffects: 'high',
  },
};

export function detectDeviceClass(): 'phone' | 'tablet' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  const isCoarse =
    (window.matchMedia?.('(pointer: coarse)').matches ?? false) ||
    navigator.maxTouchPoints > 0;
  if (!isCoarse) return 'desktop';
  const minDim = Math.min(window.screen?.width || window.innerWidth, window.screen?.height || window.innerHeight);
  return minDim <= 540 ? 'phone' : 'tablet';
}

function detectDefaultPreset(): Exclude<GraphicsPreset, 'custom'> {
  const deviceClass = detectDeviceClass();
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  const mem =
    typeof navigator !== 'undefined' && 'deviceMemory' in navigator
      ? Number((navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4)
      : 4;
  if (deviceClass === 'phone') {
    return cores <= 4 || mem <= 3 ? 'low' : 'medium';
  }
  if (deviceClass === 'tablet' || cores <= 4) {
    return 'medium';
  }
  return 'high';
}

export class GraphicsManager {
  public settings: GraphicsSettings;
  private listeners: Array<(cfg: EffectiveGraphicsConfig, settings: GraphicsSettings) => void> = [];

  // Rolling FPS monitor for Adaptive Performance
  private frameSamples = 0;
  private sampleTimeAcc = 0;
  public currentFps = 60;
  public avgFrameMs = 16.6;
  private lowFpsStreak = 0;
  private highFpsStreak = 0;
  /** 0 = full requested quality, 1 = slight step-down, 2 = strong step-down */
  public adaptiveTierOffset = 0;

  constructor() {
    this.settings = this.loadSettings();
  }

  private loadSettings(): GraphicsSettings {
    const defPreset = detectDefaultPreset();
    const fallback: GraphicsSettings = {
      preset: defPreset,
      ...GRAPHICS_PRESETS[defPreset],
      adaptivePerformance: true,
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<GraphicsSettings>;
      const validPreset =
        parsed.preset === 'low' ||
        parsed.preset === 'medium' ||
        parsed.preset === 'high' ||
        parsed.preset === 'custom';
      const validShadow =
        parsed.shadowQuality === 'off' ||
        parsed.shadowQuality === 'low' ||
        parsed.shadowQuality === 'medium' ||
        parsed.shadowQuality === 'high';
      const validTex =
        parsed.textureQuality === 'low' ||
        parsed.textureQuality === 'medium' ||
        parsed.textureQuality === 'high';
      const validDist =
        parsed.renderDistance === 'near' ||
        parsed.renderDistance === 'medium' ||
        parsed.renderDistance === 'far';
      const validLight =
        parsed.lightingEffects === 'low' ||
        parsed.lightingEffects === 'medium' ||
        parsed.lightingEffects === 'high';

      return {
        preset: validPreset ? parsed.preset! : fallback.preset,
        shadowQuality: validShadow ? parsed.shadowQuality! : fallback.shadowQuality,
        textureQuality: validTex ? parsed.textureQuality! : fallback.textureQuality,
        renderDistance: validDist ? parsed.renderDistance! : fallback.renderDistance,
        lightingEffects: validLight ? parsed.lightingEffects! : fallback.lightingEffects,
        adaptivePerformance:
          typeof parsed.adaptivePerformance === 'boolean'
            ? parsed.adaptivePerformance
            : fallback.adaptivePerformance,
      };
    } catch {
      return fallback;
    }
  }

  private saveSettings(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }

  onChange(cb: (cfg: EffectiveGraphicsConfig, settings: GraphicsSettings) => void): () => void {
    this.listeners.push(cb);
    return () => {
      this.listeners = this.listeners.filter((fn) => fn !== cb);
    };
  }

  private emit(): void {
    const eff = this.getEffectiveConfig();
    for (const cb of this.listeners) {
      cb(eff, this.settings);
    }
  }

  setPreset(preset: GraphicsPreset): void {
    if (preset === 'custom') {
      this.settings.preset = 'custom';
    } else {
      this.settings = {
        ...this.settings,
        preset,
        ...GRAPHICS_PRESETS[preset],
      };
    }
    this.adaptiveTierOffset = 0;
    this.lowFpsStreak = 0;
    this.highFpsStreak = 0;
    this.saveSettings();
    this.emit();
  }

  updateOption<K extends keyof Omit<GraphicsSettings, 'preset'>>(
    key: K,
    value: GraphicsSettings[K],
  ): void {
    this.settings[key] = value;
    if (key !== 'adaptivePerformance') {
      // Detect if current combination matches a named preset, otherwise mark Custom
      const matched = (['low', 'medium', 'high'] as const).find((p) => {
        const ref = GRAPHICS_PRESETS[p];
        return (
          this.settings.shadowQuality === ref.shadowQuality &&
          this.settings.textureQuality === ref.textureQuality &&
          this.settings.renderDistance === ref.renderDistance &&
          this.settings.lightingEffects === ref.lightingEffects
        );
      });
      this.settings.preset = matched ?? 'custom';
      this.adaptiveTierOffset = 0;
      this.lowFpsStreak = 0;
      this.highFpsStreak = 0;
    } else if (!value) {
      this.adaptiveTierOffset = 0;
      this.lowFpsStreak = 0;
      this.highFpsStreak = 0;
    }
    this.saveSettings();
    this.emit();
  }

  getEffectiveConfig(): EffectiveGraphicsConfig {
    const s = this.settings;
    const isCoarse =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const nativeDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

    // Base pixel ratio cap by lighting/visual tier
    let maxDpr =
      s.lightingEffects === 'high'
        ? isCoarse
          ? 1.5
          : 1.75
        : s.lightingEffects === 'medium'
          ? 1.25
          : 1.0;

    // Adaptive DPR step-down (gentle, zero shader recompile)
    if (this.adaptiveTierOffset === 1) {
      maxDpr = Math.min(maxDpr, 1.0);
    } else if (this.adaptiveTierOffset >= 2) {
      maxDpr = Math.min(maxDpr, 0.85);
    }
    const pixelRatio = Math.max(0.75, Math.min(nativeDpr, maxDpr));

    // Shadow quality
    let shadowsEnabled = s.shadowQuality !== 'off';
    let shadowMapSize =
      s.shadowQuality === 'high' ? 1536 : s.shadowQuality === 'medium' ? 1024 : 512;
    let shadowUpdateInterval =
      s.shadowQuality === 'high' ? 1 : s.shadowQuality === 'medium' ? 2 : 3;
    let npcCastShadows = s.shadowQuality === 'high';

    if (this.adaptiveTierOffset === 1 && shadowsEnabled) {
      shadowUpdateInterval = Math.max(shadowUpdateInterval, 3);
      npcCastShadows = false;
    } else if (this.adaptiveTierOffset >= 2 && shadowsEnabled) {
      shadowUpdateInterval = Math.max(shadowUpdateInterval, 4);
      npcCastShadows = false;
      shadowMapSize = Math.min(shadowMapSize, 512);
    }

    // Texture quality
    const anisotropy =
      s.textureQuality === 'high' ? 4 : s.textureQuality === 'medium' ? 2 : 1;
    const useMipmaps = s.textureQuality !== 'low';

    // Render distance & culling radii
    let cameraFar = s.renderDistance === 'far' ? 68 : s.renderDistance === 'medium' ? 46 : 30;
    let fogNear = s.renderDistance === 'far' ? 32 : s.renderDistance === 'medium' ? 22 : 14;
    let fogFar = s.renderDistance === 'far' ? 64 : s.renderDistance === 'medium' ? 42 : 28;
    let propCullDist = s.renderDistance === 'far' ? 26 : s.renderDistance === 'medium' ? 17 : 11;
    let npcCullDist = s.renderDistance === 'far' ? 36 : s.renderDistance === 'medium' ? 24 : 16;
    let npcDetailDist = s.renderDistance === 'far' ? 11 : s.renderDistance === 'medium' ? 8.5 : 6;
    const deviceClass = detectDeviceClass();
    let maxActiveNpcs =
      s.renderDistance === 'far'
        ? deviceClass === 'phone'
          ? 14
          : deviceClass === 'tablet'
            ? 16
            : 20
        : s.renderDistance === 'medium'
          ? deviceClass === 'phone'
            ? 12
            : 15
          : 10;

    if (this.adaptiveTierOffset >= 1) {
      propCullDist = Math.max(9, propCullDist - 4);
      npcDetailDist = Math.max(5, npcDetailDist - 2);
      maxActiveNpcs = Math.max(9, maxActiveNpcs - 3);
    }
    if (this.adaptiveTierOffset >= 2) {
      npcCullDist = Math.max(14, npcCullDist - 5);
      maxActiveNpcs = Math.max(8, maxActiveNpcs - 2);
    }

    // Lighting & visual effects (uniform-only: never toggle light.visible!)
    const envIntensity =
      s.lightingEffects === 'high' ? 0.54 : s.lightingEffects === 'medium' ? 0.36 : 0.14;
    const pointLightScale =
      s.lightingEffects === 'high' ? 1.0 : s.lightingEffects === 'medium' ? 0.78 : 0.0;
    const showDaylightPools = s.lightingEffects !== 'low';

    return {
      pixelRatio,
      shadowsEnabled,
      shadowMapSize,
      shadowUpdateInterval,
      npcCastShadows,
      anisotropy,
      useMipmaps,
      cameraFar,
      fogNear,
      fogFar,
      propCullDist,
      npcCullDist,
      npcDetailDist,
      maxActiveNpcs,
      envIntensity,
      pointLightScale,
      showDaylightPools,
    };
  }

  /**
   * Call once per rendered 3D frame with real wall-clock dt (seconds).
   * Returns true if adaptive performance stepped quality up or down.
   */
  recordFrame(realDt: number, allowAdaptiveAdjust: boolean): boolean {
    if (realDt <= 0 || realDt > 0.5) return false;
    this.frameSamples++;
    this.sampleTimeAcc += realDt;

    if (this.sampleTimeAcc < 2.0) return false;

    const fps = this.frameSamples / this.sampleTimeAcc;
    this.currentFps = Math.round(fps);
    this.avgFrameMs = Number(((this.sampleTimeAcc / this.frameSamples) * 1000).toFixed(1));
    this.frameSamples = 0;
    this.sampleTimeAcc = 0;

    if (!this.settings.adaptivePerformance || !allowAdaptiveAdjust) {
      return false;
    }

    if (fps < 32) {
      this.lowFpsStreak++;
      this.highFpsStreak = 0;
      if (this.lowFpsStreak >= 2 && this.adaptiveTierOffset < 2) {
        this.adaptiveTierOffset++;
        this.lowFpsStreak = 0;
        this.emit();
        return true;
      }
    } else if (fps > 52) {
      this.highFpsStreak++;
      this.lowFpsStreak = 0;
      if (this.highFpsStreak >= 3 && this.adaptiveTierOffset > 0) {
        this.adaptiveTierOffset--;
        this.highFpsStreak = 0;
        this.emit();
        return true;
      }
    } else {
      this.lowFpsStreak = 0;
      this.highFpsStreak = 0;
    }
    return false;
  }
}
