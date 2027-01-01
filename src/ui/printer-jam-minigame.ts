import type { OfficeAudio } from '../audio';
import { i18n } from '../i18n';

export type CompartmentId = 'tray1' | 'front' | 'rear';

export interface CompartmentState {
  open: boolean;
  jammed: boolean;
  pullProgress: number;
}

export type PrinterCompartments = Record<CompartmentId, CompartmentState>;

export const COMPARTMENT_IDS: CompartmentId[] = ['tray1', 'front', 'rear'];

const COMPARTMENT_META: Record<
  CompartmentId,
  { nameKey: string; subKey: string; code: string }
> = {
  tray1: { nameKey: 'prtCompTray1', subKey: 'prtCompTray1Sub', code: 'T1' },
  front: { nameKey: 'prtCompFront', subKey: 'prtCompFrontSub', code: 'FC' },
  rear: { nameKey: 'prtCompRear', subKey: 'prtCompRearSub', code: 'RD' },
};

export function getCompartmentLabel(id: CompartmentId): string {
  return i18n.t(COMPARTMENT_META[id].nameKey);
}

export function ensurePrinterCompartments(data: Record<string, unknown>): PrinterCompartments {
  const existing = data.compartments as Partial<PrinterCompartments> | undefined;
  const fallbackJammed = Boolean(data.paperJammed);
  const comps: PrinterCompartments = {
    tray1: {
      open: Boolean(existing?.tray1?.open),
      jammed: existing?.tray1 ? Boolean(existing.tray1.jammed) : fallbackJammed,
      pullProgress: Number(existing?.tray1?.pullProgress ?? 0),
    },
    front: {
      open: Boolean(existing?.front?.open),
      jammed: existing?.front ? Boolean(existing.front.jammed) : fallbackJammed,
      pullProgress: Number(existing?.front?.pullProgress ?? 0),
    },
    rear: {
      open: Boolean(existing?.rear?.open),
      jammed: existing?.rear ? Boolean(existing.rear.jammed) : fallbackJammed,
      pullProgress: Number(existing?.rear?.pullProgress ?? 0),
    },
  };
  data.compartments = comps;
  syncPrinterFlags(data, comps);
  return comps;
}

export function syncPrinterFlags(data: Record<string, unknown>, comps: PrinterCompartments): void {
  const anyOpen = COMPARTMENT_IDS.some((id) => comps[id].open);
  const anyJammed = COMPARTMENT_IDS.some((id) => comps[id].jammed);
  data.hatchOpen = anyOpen;
  data.paperJammed = anyJammed;
}

export function getPrinterJamSummary(comps: PrinterCompartments): {
  remainingJams: number;
  totalCompartments: number;
  openIds: CompartmentId[];
  openNames: string[];
} {
  const remainingJams = COMPARTMENT_IDS.filter((id) => comps[id].jammed).length;
  const openIds = COMPARTMENT_IDS.filter((id) => comps[id].open);
  const openNames = openIds.map((id) => getCompartmentLabel(id));
  return {
    remainingJams,
    totalCompartments: COMPARTMENT_IDS.length,
    openIds,
    openNames,
  };
}

export function renderPrinterJamMiniGameHtml(
  data: Record<string, unknown>,
  isTouch: boolean,
): string {
  const comps = ensurePrinterCompartments(data);
  const summary = getPrinterJamSummary(comps);
  const powerOn = Boolean(data.powerOn);
  const allCleared = summary.remainingJams === 0;
  const allClosed = summary.openIds.length === 0;

  let safetyBannerClass = 'pjam-banner ';
  let safetyBannerText = '';
  if (allCleared && allClosed) {
    safetyBannerClass += 'is-done';
    safetyBannerText = i18n.t('prtJamAllDone');
  } else if (allCleared) {
    safetyBannerClass += 'is-ready-close';
    safetyBannerText = i18n.t('prtJamReadyClose');
  } else if (powerOn) {
    safetyBannerClass += 'is-live';
    safetyBannerText = i18n.t('prtJamSafetyLive');
  } else {
    safetyBannerClass += 'is-safe';
    safetyBannerText = i18n.t('prtJamSafetySafe');
  }

  const counterHtml = allCleared
    ? `<span class="pjam-counter is-clear">${i18n.t('prtJamClearedBadge')}</span>`
    : `<span class="pjam-counter is-jam">${i18n.t('prtJamCounter', {
        remaining: summary.remainingJams,
        total: summary.totalCompartments,
      })}</span>`;

  const pullHint = isTouch ? i18n.t('prtSheetPullTouch') : i18n.t('prtSheetPullDesktop');

  const cardsHtml = COMPARTMENT_IDS.map((id) => {
    const comp = comps[id];
    const meta = COMPARTMENT_META[id];
    const label = i18n.t(meta.nameKey);
    const sub = i18n.t(meta.subKey);
    const pct = Math.max(0, Math.min(100, Math.round(comp.pullProgress)));
    const stateClass = comp.open
      ? comp.jammed
        ? 'is-open has-jam'
        : 'is-open is-clear'
      : comp.jammed
        ? 'is-closed has-jam'
        : 'is-closed is-clear';

    const ledClass = comp.jammed ? 'pjam-led jam' : 'pjam-led ok';
    const doorBadge = comp.open ? i18n.t('prtCompOpen') : i18n.t('prtCompClosed');
    const statusBadge = comp.jammed ? i18n.t('prtCompJamAlert') : i18n.t('prtCompClearOk');

    const interiorHtml = comp.open
      ? comp.jammed
        ? `
          <div class="pjam-bay">
            <div class="pjam-rollers">
              <span class="pjam-roller-shaft"></span>
              <span class="pjam-roller-shaft"></span>
            </div>
            <div class="pjam-feed-arrows" aria-hidden="true">▼ ▼ ▼</div>
            <button
              type="button"
              class="pjam-sheet ${powerOn ? 'is-locked-live' : ''}"
              data-jam-sheet="${id}"
              style="transform: translateY(${(pct * 0.34).toFixed(1)}px) rotate(${((1 - pct / 100) * -2.2).toFixed(2)}deg);"
              aria-label="${i18n.t('prtSheetLabel')} - ${label}"
            >
              <span class="pjam-sheet-crease"></span>
              <span class="pjam-sheet-title">${i18n.t('prtSheetLabel')}</span>
              <span class="pjam-sheet-grip">☰ ${i18n.t('prtSheetPullPct', { pct })}</span>
            </button>
            <div class="pjam-pull-track">
              <div class="pjam-pull-fill" data-jam-fill="${id}" style="width: ${pct}%;"></div>
            </div>
            <div class="pjam-pull-hint">${pullHint}</div>
          </div>
        `
        : `
          <div class="pjam-bay is-empty">
            <div class="pjam-rollers is-clean">
              <span class="pjam-roller-shaft"></span>
              <span class="pjam-roller-shaft"></span>
            </div>
            <div class="pjam-clear-msg">✓ ${i18n.t('prtSheetClearBay')}</div>
          </div>
        `
      : `
          <div class="pjam-door-plate">
            <div class="pjam-door-vent"></div>
            <div class="pjam-door-handle"></div>
            <div class="pjam-door-status ${comp.jammed ? 'jam' : 'ok'}">${statusBadge}</div>
          </div>
        `;

    return `
      <div class="pjam-comp-card ${stateClass}" data-comp-card="${id}">
        <div class="pjam-comp-head">
          <div class="pjam-comp-id-wrap">
            <span class="${ledClass}"></span>
            <div>
              <div class="pjam-comp-name">${label}</div>
              <div class="pjam-comp-sub">${meta.code} • ${sub}</div>
            </div>
          </div>
          <span class="pjam-door-tag ${comp.open ? 'open' : 'closed'}">${doorBadge}</span>
        </div>
        ${interiorHtml}
        <button
          type="button"
          class="pjam-latch-btn ${comp.open ? 'btn-secondary' : 'btn-primary'}"
          data-comp-toggle="${id}"
        >
          ${comp.open ? i18n.t('prtCompBtnClose') : i18n.t('prtCompBtnOpen')}
        </button>
      </div>
    `;
  }).join('');

  return `
    <section class="pjam-minigame" aria-label="${i18n.t('prtJamSectionTitle')}">
      <div class="pjam-header">
        <div class="pjam-title">${i18n.t('prtJamSectionTitle')}</div>
        ${counterHtml}
      </div>
      <div class="${safetyBannerClass}">${safetyBannerText}</div>
      <div class="pjam-grid">${cardsHtml}</div>
    </section>
  `;
}

export interface PrinterJamBindOptions {
  data: Record<string, unknown>;
  audio: OfficeAudio;
  checkAccGuard: () => boolean;
  onLog: (msg: string) => void;
  onUnsafePull: (compartmentName: string) => void;
  onAllJamsCleared: () => void;
  onChanged: () => void;
}

export function bindPrinterJamMiniGame(
  container: HTMLElement,
  opts: PrinterJamBindOptions,
): void {
  const comps = ensurePrinterCompartments(opts.data);

  // 1. Compartment Open/Close Latches
  container.querySelectorAll<HTMLButtonElement>('[data-comp-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!opts.checkAccGuard()) return;
      const id = btn.dataset.compToggle as CompartmentId | undefined;
      if (!id || !comps[id]) return;
      const comp = comps[id];
      comp.open = !comp.open;
      syncPrinterFlags(opts.data, comps);
      opts.audio.playLatch(comp.open);
      const name = getCompartmentLabel(id);
      opts.onLog(
        i18n.t(comp.open ? 'prtLogCompOpen' : 'prtLogCompClose', { name }),
      );
      opts.onChanged();
    });
  });

  // 2. Interactive Jammed Paper Sheets (drag outward OR click/tap repeatedly)
  container.querySelectorAll<HTMLButtonElement>('[data-jam-sheet]').forEach((sheetEl) => {
    const id = sheetEl.dataset.jamSheet as CompartmentId | undefined;
    if (!id || !comps[id]) return;

    const completeSheetExtraction = () => {
      const comp = comps[id];
      if (!comp.jammed) return;
      comp.pullProgress = 100;
      comp.jammed = false;
      syncPrinterFlags(opts.data, comps);

      opts.audio.playPaperPull(true);
      opts.audio.play('snap', 0.62);

      const name = getCompartmentLabel(id);
      opts.onLog(i18n.t('prtLogSheetCleared', { name }));

      const summary = getPrinterJamSummary(comps);
      if (summary.remainingJams === 0) {
        opts.audio.play('success', 0.62);
        opts.onAllJamsCleared();
      }
      opts.onChanged();
    };

    const updateSheetVisual = (pct: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(pct)));
      sheetEl.style.transform = `translateY(${(clamped * 0.34).toFixed(1)}px) rotate(${((1 - clamped / 100) * -2.2).toFixed(2)}deg)`;
      sheetEl.style.opacity = String((1 - clamped * 0.0022).toFixed(2));
      const grip = sheetEl.querySelector('.pjam-sheet-grip');
      if (grip) {
        grip.textContent = `☰ ${i18n.t('prtSheetPullPct', { pct: clamped })}`;
      }
      const fill = container.querySelector<HTMLElement>(`[data-jam-fill="${id}"]`);
      if (fill) {
        fill.style.width = `${clamped}%`;
      }
    };

    let dragging = false;
    let activePointerId: number | null = null;
    let startX = 0;
    let startY = 0;
    let startProgress = 0;
    let maxMovedPx = 0;
    let lastSfxBucket = 0;

    sheetEl.addEventListener('pointerdown', (e: PointerEvent) => {
      if (!opts.checkAccGuard()) return;
      if (Boolean(opts.data.powerOn)) {
        opts.onUnsafePull(getCompartmentLabel(id));
        return;
      }
      const comp = comps[id];
      if (!comp.jammed) return;

      e.preventDefault();
      dragging = true;
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      startProgress = comp.pullProgress;
      maxMovedPx = 0;
      lastSfxBucket = Math.floor(startProgress / 28);
      sheetEl.classList.add('is-pulling');
      try {
        sheetEl.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }
    });

    sheetEl.addEventListener('pointermove', (e: PointerEvent) => {
      if (!dragging || e.pointerId !== activePointerId) return;
      if (!sheetEl.isConnected) {
        dragging = false;
        return;
      }
      const comp = comps[id];
      if (!comp.jammed) {
        dragging = false;
        return;
      }
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const totalMove = Math.hypot(dx, dy);
      if (totalMove > maxMovedPx) maxMovedPx = totalMove;

      // Allow natural downward OR outward horizontal pull
      const outwardPull = Math.max(0, dy, Math.abs(dx) * 0.78);
      const nextProgress = Math.min(100, startProgress + (outwardPull / 88) * 100);
      if (nextProgress > comp.pullProgress) {
        comp.pullProgress = nextProgress;
        updateSheetVisual(comp.pullProgress);
        const bucket = Math.floor(comp.pullProgress / 28);
        if (bucket > lastSfxBucket && comp.pullProgress < 100) {
          lastSfxBucket = bucket;
          opts.audio.playPaperPull(false);
        }
      }

      if (comp.pullProgress >= 100) {
        dragging = false;
        activePointerId = null;
        sheetEl.classList.remove('is-pulling');
        completeSheetExtraction();
      }
    });

    const endPull = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== activePointerId) return;
      dragging = false;
      activePointerId = null;
      sheetEl.classList.remove('is-pulling');
      try {
        if (sheetEl.hasPointerCapture(e.pointerId)) {
          sheetEl.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }

      const comp = comps[id];
      if (!comp.jammed) return;

      // Click / tap fallback: if user tapped rather than dragging, tug sheet forward by 36%
      if (maxMovedPx < 10) {
        comp.pullProgress = Math.min(100, comp.pullProgress + 36);
        updateSheetVisual(comp.pullProgress);
        if (comp.pullProgress >= 100) {
          completeSheetExtraction();
        } else {
          opts.audio.playPaperPull(false);
        }
      }
    };

    sheetEl.addEventListener('pointerup', endPull);
    sheetEl.addEventListener('pointercancel', endPull);

    // Keyboard accessibility (Enter / Space)
    sheetEl.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (!opts.checkAccGuard()) return;
      if (Boolean(opts.data.powerOn)) {
        opts.onUnsafePull(getCompartmentLabel(id));
        return;
      }
      const comp = comps[id];
      if (!comp.jammed) return;
      comp.pullProgress = Math.min(100, comp.pullProgress + 36);
      updateSheetVisual(comp.pullProgress);
      if (comp.pullProgress >= 100) {
        completeSheetExtraction();
      } else {
        opts.audio.playPaperPull(false);
      }
    });
  });
}
