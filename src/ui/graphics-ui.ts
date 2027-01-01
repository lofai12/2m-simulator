import type {
  GraphicsManager,
  GraphicsPreset,
  LightingQuality,
  PerfStats,
  RenderDistanceLevel,
  ShadowQuality,
  TextureQuality,
} from '../graphics';
import { i18n } from '../i18n';

export interface GraphicsUIHooks {
  onClose: () => void;
  onAudioClick: () => void;
  getPerfStats: () => PerfStats;
}

export function renderGraphicsSettingsUI(
  container: HTMLElement,
  gfx: GraphicsManager,
  hooks: GraphicsUIHooks,
): void {
  const s = gfx.settings;
  const stats = hooks.getPerfStats();

  const presetBtn = (id: GraphicsPreset, labelKey: string) => `
    <button type="button" class="gfx-seg-btn ${s.preset === id ? 'active' : ''}" data-gfx-preset="${id}">
      ${i18n.t(labelKey)}
    </button>
  `;

  const optRow = <T extends string>(
    labelKey: string,
    hintKey: string,
    dataAttr: string,
    current: T,
    options: Array<{ val: T; labelKey: string }>,
  ) => `
    <div class="gfx-row">
      <div class="gfx-row-info">
        <div class="gfx-row-label">${i18n.t(labelKey)}</div>
        <div class="gfx-row-hint">${i18n.t(hintKey)}</div>
      </div>
      <div class="gfx-seg-group">
        ${options
          .map(
            (o) => `
          <button type="button" class="gfx-seg-btn ${current === o.val ? 'active' : ''}" data-${dataAttr}="${o.val}">
            ${i18n.t(o.labelKey)}
          </button>
        `,
          )
          .join('')}
      </div>
    </div>
  `;

  const adaptiveStatus = !s.adaptivePerformance
    ? i18n.t('gfxAdaptiveOff')
    : stats.adaptiveTierOffset > 0
      ? i18n.t('gfxAdaptiveActiveStep', { step: stats.adaptiveTierOffset })
      : i18n.t('gfxAdaptiveMonitoring');

  container.className = 'modal-panel gfx-modal-panel';
  container.innerHTML = `
    <div class="modal-header">
      <div>
        <div class="modal-eyebrow">${i18n.t('gfxSubtitle')}</div>
        <h2 class="modal-title">${i18n.t('gfxTitle')}</h2>
      </div>
      <button type="button" class="modal-close-btn" data-gfx-close>${i18n.t('closeEsc')}</button>
    </div>

    <div class="modal-body gfx-body">
      <div class="gfx-perf-strip">
        <div class="gfx-stat">
          <span class="gfx-stat-label">FPS</span>
          <strong class="gfx-stat-val ${stats.fps >= 45 ? 'ok' : stats.fps >= 28 ? 'warn' : 'crit'}">${stats.fps}</strong>
        </div>
        <div class="gfx-stat">
          <span class="gfx-stat-label">${i18n.t('gfxStatDrawCalls')}</span>
          <strong class="gfx-stat-val">${stats.drawCalls}</strong>
        </div>
        <div class="gfx-stat">
          <span class="gfx-stat-label">${i18n.t('gfxStatScale')}</span>
          <strong class="gfx-stat-val">${Math.round(stats.pixelRatio * 100)}%</strong>
        </div>
        <div class="gfx-stat">
          <span class="gfx-stat-label">${i18n.t('gfxStatNpcs')}</span>
          <strong class="gfx-stat-val">${stats.visibleNpcs}/${stats.totalNpcs}</strong>
        </div>
      </div>

      <div class="gfx-section-title">${i18n.t('gfxPresetLabel')}</div>
      <div class="gfx-preset-grid">
        ${presetBtn('low', 'gfxPresetLow')}
        ${presetBtn('medium', 'gfxPresetMedium')}
        ${presetBtn('high', 'gfxPresetHigh')}
        ${presetBtn('custom', 'gfxPresetCustom')}
      </div>

      <div class="gfx-options-list">
        ${optRow<ShadowQuality>('gfxShadowLabel', 'gfxShadowHint', 'gfx-shadow', s.shadowQuality, [
          { val: 'off', labelKey: 'gfxOptOff' },
          { val: 'low', labelKey: 'gfxPresetLow' },
          { val: 'medium', labelKey: 'gfxPresetMedium' },
          { val: 'high', labelKey: 'gfxPresetHigh' },
        ])}

        ${optRow<TextureQuality>('gfxTexLabel', 'gfxTexHint', 'gfx-tex', s.textureQuality, [
          { val: 'low', labelKey: 'gfxPresetLow' },
          { val: 'medium', labelKey: 'gfxPresetMedium' },
          { val: 'high', labelKey: 'gfxPresetHigh' },
        ])}

        ${optRow<RenderDistanceLevel>('gfxDistLabel', 'gfxDistHint', 'gfx-dist', s.renderDistance, [
          { val: 'near', labelKey: 'gfxDistNear' },
          { val: 'medium', labelKey: 'gfxPresetMedium' },
          { val: 'far', labelKey: 'gfxDistFar' },
        ])}

        ${optRow<LightingQuality>('gfxLightLabel', 'gfxLightHint', 'gfx-light', s.lightingEffects, [
          { val: 'low', labelKey: 'gfxPresetLow' },
          { val: 'medium', labelKey: 'gfxPresetMedium' },
          { val: 'high', labelKey: 'gfxPresetHigh' },
        ])}

        <div class="gfx-row gfx-row-adaptive">
          <div class="gfx-row-info">
            <div class="gfx-row-label">${i18n.t('gfxAdaptiveLabel')}</div>
            <div class="gfx-row-hint">${i18n.t('gfxAdaptiveHint')}</div>
            <div class="gfx-adaptive-badge ${s.adaptivePerformance ? 'on' : 'off'}">${adaptiveStatus}</div>
          </div>
          <button
            type="button"
            class="gfx-toggle-btn ${s.adaptivePerformance ? 'active' : ''}"
            data-gfx-adaptive
            aria-pressed="${s.adaptivePerformance ? 'true' : 'false'}"
          >
            ${s.adaptivePerformance ? i18n.t('gfxToggleOn') : i18n.t('gfxToggleOff')}
          </button>
        </div>
      </div>

      <div class="gfx-footer">
        <span class="gfx-note">${i18n.t('gfxLiveApplyNote')}</span>
        <button type="button" class="btn-primary" data-gfx-close>${i18n.t('gfxDoneBtn')}</button>
      </div>
    </div>
  `;

  const rerender = () => renderGraphicsSettingsUI(container, gfx, hooks);

  container.querySelectorAll('[data-gfx-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      hooks.onAudioClick();
      hooks.onClose();
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-gfx-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = btn.dataset.gfxPreset as GraphicsPreset;
      hooks.onAudioClick();
      gfx.setPreset(p);
      rerender();
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-gfx-shadow]').forEach((btn) => {
    btn.addEventListener('click', () => {
      hooks.onAudioClick();
      gfx.updateOption('shadowQuality', btn.dataset.gfxShadow as ShadowQuality);
      rerender();
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-gfx-tex]').forEach((btn) => {
    btn.addEventListener('click', () => {
      hooks.onAudioClick();
      gfx.updateOption('textureQuality', btn.dataset.gfxTex as TextureQuality);
      rerender();
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-gfx-dist]').forEach((btn) => {
    btn.addEventListener('click', () => {
      hooks.onAudioClick();
      gfx.updateOption('renderDistance', btn.dataset.gfxDist as RenderDistanceLevel);
      rerender();
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-gfx-light]').forEach((btn) => {
    btn.addEventListener('click', () => {
      hooks.onAudioClick();
      gfx.updateOption('lightingEffects', btn.dataset.gfxLight as LightingQuality);
      rerender();
    });
  });

  container.querySelector('[data-gfx-adaptive]')?.addEventListener('click', () => {
    hooks.onAudioClick();
    gfx.updateOption('adaptivePerformance', !gfx.settings.adaptivePerformance);
    rerender();
  });
}
