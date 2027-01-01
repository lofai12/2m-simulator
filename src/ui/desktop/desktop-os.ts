import type { OfficeAudio } from '../../audio';
import type { CareerSystem } from '../../career';
import type { OfficeClock } from '../../clock';
import { dt } from '../../desktop/desktop-i18n';
import type { DesktopOSState } from '../../desktop/desktop-state';
import type {
  DesktopAppId,
  DesktopNotification,
  DesktopWindowState,
  VirtualFileFolder,
} from '../../desktop/desktop-types';
import type { DeviceManager } from '../../devices';
import { i18n } from '../../i18n';
import type { UrgentIncidentSystem } from '../../incidents';
import type { ITProject, ITProjectSystem, ProjectEventType } from '../../projects';
import type { RelationshipSystem } from '../../relationships';
import type { DailyRoutineSystem } from '../../routine';
import type { TicketSystem } from '../../tickets';
import type { InventoryProcurementSystem } from '../../inventory';
import type { InfrastructureSystem } from '../../infrastructure';
import type { OfficeCommsSystem } from '../../office-comms';
import type { CascadeIncidentSystem } from '../../cascade';
import type { OfficePhysicalSystem } from '../../hardware/office-physical';
import type { TicketUIActions } from '../ticket-ui';
import { renderDailyReportApp } from './app-daily-report';
import { renderEventViewerApp } from './app-event-viewer';
import { renderFilesApp } from './app-files';
import { renderInventoryApp } from './app-inventory';
import { renderOfficeCommsApp } from './app-office-comms';
import { renderProjectsApp } from './app-projects';
import { renderServerAdminApp } from './app-server-admin';
import {
  renderEndpointApp,
  renderIncidentRespApp,
  renderSecurityDashApp,
  renderSiemApp,
} from './apps-cyber';
import {
  type DesktopAppContext,
  renderHardwareApp,
  renderNetworkApp,
  renderRemoteApp,
  renderSysAdminApp,
  renderTicketingApp,
} from './apps-it';
import { DESKTOP_APPS, getAppIconSvg, getAppMeta } from './desktop-icons';
import type { DifficultyManager } from '../../learning/difficulty';
import type { ProgressiveHintManager } from '../../learning/progressive-hints';
import {
  renderLearningHistoryView,
  type LearningHistoryStore,
} from '../../learning/post-task-review';
import type { TrainingLabController } from '../../learning/training-lab';
import type { SecurityIncidentCase } from '../../desktop/desktop-types';
import { escapeHtml } from '../../utils/html';
import { captureUiSnapshot, restoreUiSnapshot } from '../ui-state';

export interface DesktopOSDeps {
  os: DesktopOSState;
  tickets: TicketSystem;
  devices: DeviceManager;
  career: CareerSystem;
  relationships: RelationshipSystem;
  inventory?: InventoryProcurementSystem;
  infra?: InfrastructureSystem;
  comms?: OfficeCommsSystem;
  cascade?: CascadeIncidentSystem;
  physical?: OfficePhysicalSystem;
  difficulty?: DifficultyManager;
  hints?: ProgressiveHintManager;
  learningHistory?: LearningHistoryStore;
  trainingLab?: TrainingLabController;
  clock: OfficeClock;
  audio: OfficeAudio;
  routine: DailyRoutineSystem;
  incidents: UrgentIncidentSystem;
  projects: ITProjectSystem;
  ticketActions: Omit<TicketUIActions, 'onCloseModal'>;
  toast: (msg: string, variant?: 'info' | 'success' | 'warn' | 'error') => void;
  onExitDesktop: () => void;
  onStartNextWorkday: () => void;
  onWorkstationBooted: () => void;
  onProjectEvent: (event: ProjectEventType, targetId?: string, detailNote?: string) => void;
  onProjectStateChanged: () => void;
  onProjectRiskTriggered: (project: ITProject, consequenceText: string) => void;
  onProjectCompleted: (project: ITProject, repReward: number, bonusPayIdr: number) => void;
  onCyberIncidentCompleted?: (inc: SecurityIncidentCase, outcome: 'success' | 'escalated' | 'dismissed_fp') => void;
}

interface ActiveOsToast {
  notif: DesktopNotification;
  timerId: number;
}

export class DesktopOSManager {
  private deps: DesktopOSDeps;
  private container: HTMLElement | null = null;
  private windows = new Map<DesktopAppId, DesktopWindowState>();
  private zCounter = 20;
  private startMenuOpen = false;
  private notifOpen = false;
  private startSearch = '';
  private selectedIconId: DesktopAppId | null = null;
  private justOpenedId: DesktopAppId | null = null;
  private activeToasts: ActiveOsToast[] = [];
  private unsubNotif: (() => void) | null = null;
  private bootTimerIds: number[] = [];
  private booting = false;

  private dragging: {
    id: DesktopAppId;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    el: HTMLElement;
  } | null = null;

  private resizing: {
    id: DesktopAppId;
    startX: number;
    startY: number;
    origW: number;
    origH: number;
    el: HTMLElement;
  } | null = null;

  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: () => void;
  private onResizeBound: () => void;

  constructor(deps: DesktopOSDeps) {
    this.deps = deps;
    this.onPointerMoveBound = this.handlePointerMove.bind(this);
    this.onPointerUpBound = this.handlePointerUp.bind(this);
    this.onResizeBound = this.handleResize.bind(this);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('pointercancel', this.onPointerUpBound);
    window.addEventListener('resize', this.onResizeBound);
    this.unsubNotif = this.deps.os.onNotification((n) => this.handleIncomingNotification(n));
    this.initWindows();
  }

  private isTouchLike(): boolean {
    return (
      window.innerWidth < 960 ||
      window.innerHeight < 560 ||
      window.matchMedia('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0
    );
  }

  private initWindows(): void {
    this.windows.clear();
    DESKTOP_APPS.forEach((app, idx) => {
      const offset = (idx % 5) * 26;
      this.windows.set(app.id, {
        id: app.id,
        open: false,
        minimized: false,
        maximized: false,
        x: 205 + offset,
        y: 24 + offset,
        width: app.defaultW,
        height: app.defaultH,
        zIndex: 10 + idx,
      });
    });
  }

  mount(container: HTMLElement, initialApp?: DesktopAppId): void {
    this.container = container;
    this.container.className = 'desktop-os-shell';
    this.startMenuOpen = false;
    this.notifOpen = false;
    this.selectedIconId = null;
    this.deps.os.syncFromWorld(
      this.deps.devices,
      this.deps.tickets,
      this.deps.clock.formattedTime,
      this.deps.physical,
      this.deps.infra,
    );

    const openInitial = () => {
      if (initialApp) {
        this.openApp(initialApp, false);
      } else {
        const anyOpen = [...this.windows.values()].some((w) => w.open && !w.minimized);
        if (!anyOpen) {
          this.openApp('ticketing', false);
        }
      }
      this.render();
    };

    if (!this.deps.routine.workstationBooted && !initialApp) {
      this.booting = true;
      this.renderBootScreen(openInitial);
      return;
    }

    if (!this.deps.routine.workstationBooted) {
      this.deps.routine.markWorkstationBooted();
      this.deps.onWorkstationBooted();
    }
    this.booting = false;
    openInitial();
  }

  private renderBootScreen(onComplete: () => void): void {
    if (!this.container) return;
    this.deps.audio.play('click', 0.55);
    const clearBootTimers = () => {
      for (const id of this.bootTimerIds) {
        window.clearTimeout(id);
      }
      this.bootTimerIds = [];
    };
    const finishBoot = () => {
      if (!this.booting) return;
      this.booting = false;
      clearBootTimers();
      this.deps.routine.markWorkstationBooted();
      this.deps.onWorkstationBooted();
      this.deps.audio.play('notify', 0.6);
      if (this.container) {
        onComplete();
      }
    };

    this.container.innerHTML = `
      <div class="os-boot-screen">
        <div class="os-boot-card">
          <div class="os-boot-logo">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <rect x="3" y="3" width="8" height="8" rx="1.8"/>
              <rect x="13" y="3" width="8" height="8" rx="1.8"/>
              <rect x="3" y="13" width="8" height="8" rx="1.8"/>
              <rect x="13" y="13" width="8" height="8" rx="1.8"/>
            </svg>
          </div>
          <div class="os-boot-title">${dt('osName')}</div>
          <div class="os-boot-sub">${dt('osTagline')}</div>
          <div class="os-boot-bar-track"><div class="os-boot-bar-fill"></div></div>
          <div class="os-boot-log" data-boot-step>${dt('bootStep1')}</div>
          <div class="os-boot-actions">
            <button type="button" class="btn-secondary os-xs-btn" data-boot-skip>${dt('bootSkip')}</button>
            <button type="button" class="btn-secondary os-xs-btn" data-os-exit>${dt('exitPc')}</button>
          </div>
        </div>
      </div>
    `;

    this.container.querySelector('[data-boot-skip]')?.addEventListener('click', finishBoot);
    this.container.querySelector('[data-os-exit]')?.addEventListener('click', () => {
      this.deps.onExitDesktop();
    });

    const stepEl = this.container.querySelector<HTMLElement>('[data-boot-step]');
    this.bootTimerIds.push(
      window.setTimeout(() => {
        if (this.booting && stepEl) stepEl.textContent = dt('bootStep2');
      }, 450),
      window.setTimeout(() => {
        if (this.booting && stepEl) stepEl.textContent = dt('bootStep3');
      }, 950),
      window.setTimeout(finishBoot, 1450),
    );
  }

  unmount(): void {
    this.dragging = null;
    this.resizing = null;
    this.startMenuOpen = false;
    this.notifOpen = false;
    this.selectedIconId = null;
    this.booting = false;
    for (const id of this.bootTimerIds) {
      window.clearTimeout(id);
    }
    this.bootTimerIds = [];
    this.clearToasts();
    if (this.container) {
      this.container.innerHTML = '';
      this.container = null;
    }
  }

  handleEscape(): boolean {
    if (this.startMenuOpen || this.notifOpen) {
      this.startMenuOpen = false;
      this.notifOpen = false;
      this.render();
      return true;
    }
    return false;
  }

  openApp(id: DesktopAppId, shouldRender = true): void {
    const win = this.windows.get(id);
    if (!win) return;
    const wasHidden = !win.open || win.minimized;
    win.open = true;
    win.minimized = false;
    win.zIndex = ++this.zCounter;
    this.startMenuOpen = false;
    this.notifOpen = false;
    this.selectedIconId = null;
    if (wasHidden) this.justOpenedId = id;
    this.clampWindow(win);
    if (shouldRender) this.render();
  }

  openFile(folder: VirtualFileFolder, fileId: string): void {
    this.deps.os.pendingFileOpen = { folder, fileId };
    this.deps.os.recordRecentFile(fileId);
    this.openApp('files', true);
  }

  focusApp(id: DesktopAppId): void {
    const win = this.windows.get(id);
    if (!win) return;
    win.minimized = false;
    win.zIndex = ++this.zCounter;
    this.render();
  }

  toggleTaskbarApp(id: DesktopAppId): void {
    const win = this.windows.get(id);
    if (!win) return;
    if (!win.open) {
      this.openApp(id);
      return;
    }
    if (win.minimized) {
      win.minimized = false;
      win.zIndex = ++this.zCounter;
      this.justOpenedId = id;
    } else if (win.zIndex === this.zCounter) {
      win.minimized = true;
    } else {
      win.zIndex = ++this.zCounter;
    }
    this.startMenuOpen = false;
    this.notifOpen = false;
    this.render();
  }

  updateClock(): void {
    if (!this.container) return;
    const timeEl = this.container.querySelector('[data-os-clock]');
    if (timeEl && timeEl.textContent !== this.deps.clock.formattedTime) {
      timeEl.textContent = this.deps.clock.formattedTime;
    }
  }

  private clampWindow(win: DesktopWindowState): void {
    const vw = window.innerWidth;
    const vh = window.innerHeight - 54;
    if (vw < 960 || vh < 480) {
      win.maximized = true;
    } else {
      win.width = Math.min(win.width, Math.max(460, vw - 28));
      win.height = Math.min(win.height, Math.max(320, vh - 24));
      win.x = Math.max(10, Math.min(win.x, vw - win.width - 10));
      win.y = Math.max(10, Math.min(win.y, vh - win.height - 10));
    }
  }

  private handleResize(): void {
    if (!this.container) return;
    for (const w of this.windows.values()) {
      if (w.open) this.clampWindow(w);
    }
    this.render();
  }

  private handleIncomingNotification(notif: DesktopNotification): void {
    if (!this.container) return;
    const timerId = window.setTimeout(() => this.dismissToast(notif.id), 5500);
    this.activeToasts.push({ notif, timerId });
    if (this.activeToasts.length > 3) {
      const oldest = this.activeToasts.shift();
      if (oldest) window.clearTimeout(oldest.timerId);
    }
    this.renderToastsInPlace();
    this.updateTrayBadgeInPlace();
  }

  private dismissToast(id: string): void {
    const idx = this.activeToasts.findIndex((t) => t.notif.id === id);
    if (idx === -1) return;
    window.clearTimeout(this.activeToasts[idx].timerId);
    this.activeToasts.splice(idx, 1);
    this.renderToastsInPlace();
  }

  private clearToasts(): void {
    for (const t of this.activeToasts) {
      window.clearTimeout(t.timerId);
    }
    this.activeToasts = [];
  }

  private renderToastsInPlace(): void {
    if (!this.container) return;
    const host = this.container.querySelector<HTMLElement>('[data-os-toasts]');
    if (!host) return;
    host.innerHTML = this.buildToastsHtml();
    this.bindToastEvents(host);
  }

  private updateTrayBadgeInPlace(): void {
    if (!this.container) return;
    const btn = this.container.querySelector<HTMLElement>('[data-tb-notif]');
    if (!btn) return;
    const unread = this.deps.os.unreadNotificationCount;
    let badge = btn.querySelector<HTMLElement>('.os-tray-badge');
    if (unread > 0) {
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'os-tray-badge';
        btn.appendChild(badge);
      }
      badge.textContent = String(unread);
    } else if (badge) {
      badge.remove();
    }
  }

  private buildToastsHtml(): string {
    return this.activeToasts
      .map(({ notif }) => {
        const meta = getAppMeta(notif.appId);
        return `
          <div class="os-toast-card ${notif.severity}" data-os-toast-card="${escapeHtml(notif.id)}">
            <button type="button" class="os-toast-main" data-os-toast-open="${escapeHtml(notif.appId)}" data-os-toast-id="${escapeHtml(notif.id)}">
              <span class="os-toast-icon" style="color:${meta.accent}">${getAppIconSvg(notif.appId, 16)}</span>
              <span class="os-toast-copy">
                <span class="os-toast-top">
                  <strong>${escapeHtml(notif.title)}</strong>
                  <small>${escapeHtml(notif.time)}</small>
                </span>
                <span class="os-toast-body">${escapeHtml(notif.body)}</span>
                <span class="os-toast-hint">${dt('notifClickHint')}</span>
              </span>
            </button>
            <button type="button" class="os-toast-close" data-os-toast-dismiss="${escapeHtml(notif.id)}" aria-label="${dt('winClose')}">✕</button>
          </div>
        `;
      })
      .join('');
  }

  private bindToastEvents(scope: HTMLElement): void {
    scope.querySelectorAll('[data-os-toast-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const el = btn as HTMLElement;
        const appId = el.dataset.osToastOpen as DesktopAppId;
        const id = el.dataset.osToastId!;
        const found = this.deps.os.notifications.find((n) => n.id === id);
        if (found) found.read = true;
        this.dismissToast(id);
        this.deps.audio.play('click', 0.42);
        this.openApp(appId);
      });
    });
    scope.querySelectorAll('[data-os-toast-dismiss]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.dismissToast((btn as HTMLElement).dataset.osToastDismiss!);
      });
    });
  }

  private focusWindowDomOnly(id: DesktopAppId): void {
    const win = this.windows.get(id);
    if (!win || !this.container) return;
    if (win.zIndex !== this.zCounter) {
      win.zIndex = ++this.zCounter;
    }
    this.container.querySelectorAll<HTMLElement>('[data-win-id]').forEach((el) => {
      const wid = el.dataset.winId as DesktopAppId;
      const isTarget = wid === id;
      el.classList.toggle('focused', isTarget);
      if (isTarget) el.style.zIndex = String(win.zIndex);
    });
    this.container.querySelectorAll<HTMLElement>('[data-tb-app]').forEach((el) => {
      const wid = el.dataset.tbApp as DesktopAppId;
      el.classList.toggle('active', wid === id);
    });
  }

  render(): void {
    if (!this.container) return;
    const uiSnap = captureUiSnapshot(this.container);
    this.deps.os.syncFromWorld(this.deps.devices, this.deps.tickets, this.deps.clock.formattedTime);

    const incomingCount = this.deps.tickets.getIncomingCount();
    const secSum = this.deps.os.getSecuritySummary();
    const unreadNotifs = this.deps.os.unreadNotificationCount;
    const isMuted = this.deps.audio.isMuted();
    const rack = this.deps.devices.get('server_rack_core');
    const netAlert = Boolean(rack && !rack.fixed && rack.data.disruptTicketId);
    const animateId = this.justOpenedId;
    this.justOpenedId = null;

    const wrapUpReady =
      !this.deps.routine.dailyReportSubmitted &&
      this.deps.routine.isWrapUpAvailable(
        this.deps.clock.currentMinute,
        this.deps.tickets.allClosed(),
      );
    const projectPendingCount =
      (this.deps.projects.getActiveProject() ? 1 : 0) +
      this.deps.projects.getAvailableProjects().length;

    const desktopIconsHtml = DESKTOP_APPS.map((app) => {
      const badge =
        app.id === 'ticketing' && incomingCount > 0
          ? `<span class="os-icon-badge">${incomingCount}</span>`
          : (app.id === 'security_dash' || app.id === 'incident_resp') && secSum.activeThreats > 0
            ? `<span class="os-icon-badge crit">${secSum.activeThreats}</span>`
            : app.id === 'event_viewer' && secSum.suspiciousEvents > 0
              ? `<span class="os-icon-badge crit">${secSum.suspiciousEvents}</span>`
              : app.id === 'daily_report' && wrapUpReady
                ? `<span class="os-icon-badge ok">!</span>`
                : app.id === 'projects' && projectPendingCount > 0
                  ? `<span class="os-icon-badge">${projectPendingCount}</span>`
                  : '';
      const isSelected = this.selectedIconId === app.id;
      return `
        <button type="button" class="os-desk-icon ${isSelected ? 'selected' : ''}" data-desk-icon="${app.id}" title="${dt(app.titleKey)} — ${dt('deskDblClickHint')}">
          <span class="os-desk-icon-box" style="--app-accent:${app.accent}">
            ${getAppIconSvg(app.id, 24)}
            ${badge}
          </span>
          <span class="os-desk-icon-label">${dt(app.shortKey)}</span>
        </button>
      `;
    }).join('');

    const openWindows = [...this.windows.values()].filter((w) => w.open && !w.minimized);
    const topZ = openWindows.reduce((m, w) => Math.max(m, w.zIndex), 0);

    const forceMaximized = window.innerWidth < 960 || window.innerHeight < 480;
    const windowsHtml = openWindows
      .map((w) => {
        const meta = getAppMeta(w.id);
        const focused = w.zIndex === topZ;
        const isMax = w.maximized || forceMaximized;
        const style = isMax
          ? `left:0;top:0;width:100%;height:100%;z-index:${w.zIndex};border-radius:0;`
          : `left:${w.x}px;top:${w.y}px;width:${w.width}px;height:${w.height}px;z-index:${w.zIndex};`;
        return `
          <section class="os-window ${focused ? 'focused' : ''} ${isMax ? 'maximized' : ''} ${animateId === w.id ? 'os-win-anim' : ''}" data-win-id="${w.id}" style="${style}">
            <header class="os-win-titlebar" data-drag-win="${w.id}">
              <div class="os-win-title">
                <span class="os-win-icon" style="color:${meta.accent}">${getAppIconSvg(w.id, 16)}</span>
                <span>${dt(meta.titleKey)}</span>
              </div>
              <div class="os-win-controls">
                <button type="button" class="os-win-btn" data-win-min="${w.id}" title="${dt('winMinimize')}" aria-label="${dt('winMinimize')}">─</button>
                ${forceMaximized ? '' : `<button type="button" class="os-win-btn" data-win-max="${w.id}" title="${dt('winMaximize')}" aria-label="${dt('winMaximize')}">${isMax ? '❐' : '□'}</button>`}
                <button type="button" class="os-win-btn close" data-win-close="${w.id}" title="${dt('winClose')}" aria-label="${dt('winClose')}">✕</button>
              </div>
            </header>
            <div class="os-win-body" data-win-body="${w.id}" data-scroll-key="win-${w.id}"></div>
            ${isMax ? '' : `<div class="os-win-resize-handle" data-resize-win="${w.id}" aria-hidden="true"></div>`}
          </section>
        `;
      })
      .join('');

    const taskbarAppsHtml = DESKTOP_APPS.map((app) => {
      const w = this.windows.get(app.id)!;
      const isFocused = w.open && !w.minimized && w.zIndex === topZ;
      const tbBadge =
        app.id === 'ticketing' && incomingCount > 0
          ? `<span class="os-tb-badge">${incomingCount}</span>`
          : (app.id === 'security_dash' || app.id === 'incident_resp') && secSum.activeThreats > 0
            ? `<span class="os-tb-badge crit">${secSum.activeThreats}</span>`
            : app.id === 'event_viewer' && secSum.suspiciousEvents > 0
              ? `<span class="os-tb-badge crit">${secSum.suspiciousEvents}</span>`
              : app.id === 'daily_report' && wrapUpReady
                ? `<span class="os-tb-badge ok">!</span>`
                : app.id === 'projects' && projectPendingCount > 0
                  ? `<span class="os-tb-badge">${projectPendingCount}</span>`
                  : '';
      return `
        <button type="button" class="os-tb-app ${w.open ? 'open' : ''} ${w.minimized ? 'minimized' : ''} ${isFocused ? 'active' : ''}" data-tb-app="${app.id}" title="${dt(app.titleKey)}">
          <span style="color:${app.accent}">${getAppIconSvg(app.id, 18)}</span>
          ${tbBadge}
        </button>
      `;
    }).join('');

    const q = this.startSearch.trim().toLowerCase();
    const filteredApps = this.startMenuOpen
      ? DESKTOP_APPS.filter((a) => {
          if (!q) return true;
          return dt(a.titleKey).toLowerCase().includes(q) || dt(a.shortKey).toLowerCase().includes(q);
        })
      : [];

    const allFiles = this.startMenuOpen
      ? this.deps.os.getAllFiles(
          this.deps.tickets,
          this.deps.devices,
          this.deps.clock.formattedTime,
        )
      : [];
    const recentFiles = this.startMenuOpen
      ? q
        ? allFiles
            .filter(
              (f) =>
                f.name.toLowerCase().includes(q) ||
                f.folder.toLowerCase().includes(q),
            )
            .slice(0, 4)
        : this.deps.os.recentFileIds
            .map((id) => allFiles.find((f) => f.id === id))
            .filter((f): f is NonNullable<typeof f> => Boolean(f))
            .slice(0, 4)
      : [];

    const startMenuHtml = this.startMenuOpen
      ? `
        <div class="os-start-menu" role="dialog" aria-label="Start Menu">
          <div class="os-start-head">
            <div>
              <strong>${dt('osName')}</strong>
              <div class="os-sub">${dt('osTagline')}</div>
            </div>
            <span class="os-pill ok">${this.deps.career.currentRankTitle}</span>
          </div>
          <input type="text" class="os-input" data-start-search value="${escapeHtml(this.startSearch)}" placeholder="${dt('searchPlaceholder')}" />
          <div class="hud-label">${dt('startPinned')}</div>
          ${
            filteredApps.length > 0
              ? `
            <div class="os-start-grid">
              ${filteredApps
                .map(
                  (app) => `
                <button type="button" class="os-start-item" data-launch-app="${app.id}">
                  <span class="os-start-icon" style="color:${app.accent}">${getAppIconSvg(app.id, 20)}</span>
                  <span>${dt(app.shortKey)}</span>
                </button>
              `,
                )
                .join('')}
            </div>
          `
              : `<div class="os-sub" style="padding:8px 2px;">${dt('startNoResults')}</div>`
          }

          <div class="hud-label" style="margin-top:4px;">${dt('startRecentFiles')}</div>
          <div class="os-start-recent">
            ${recentFiles
              .map(
                (f) => `
              <button type="button" class="os-recent-item" data-open-file-folder="${escapeHtml(f.folder)}" data-open-file-id="${escapeHtml(f.id)}">
                <span class="os-recent-name">${escapeHtml(f.name)}</span>
                <span class="os-sub">${escapeHtml(f.folder)} • ${escapeHtml(f.modified)}</span>
              </button>
            `,
              )
              .join('')}
          </div>

          <div class="os-start-footer">
            <span class="os-sub">${dt('secScore')}: <strong>${secSum.score}/100</strong> • ${i18n.t('inboxBadge')}: <strong>${incomingCount}</strong></span>
            <button type="button" class="btn-secondary os-xs-btn" data-os-exit>${dt('startReturnOffice')}</button>
          </div>
        </div>
      `
      : '';

    const notifHtml = this.notifOpen
      ? `
        <aside class="os-notif-panel" role="dialog" aria-label="${dt('notifTitle')}">
          <div class="os-notif-head">
            <strong>${dt('notifTitle')}</strong>
            <div class="os-row-btns">
              <button type="button" class="btn-secondary os-xs-btn" data-notif-read>${dt('notifMarkRead')}</button>
              <button type="button" class="btn-secondary os-xs-btn" data-notif-clear>${dt('notifClear')}</button>
            </div>
          </div>
          <div class="os-notif-list">
            ${
              this.deps.os.notifications.length > 0
                ? this.deps.os.notifications
                    .map((n) => {
                      const meta = getAppMeta(n.appId);
                      return `
                        <button type="button" class="os-notif-item ${n.severity} ${n.read ? 'read' : 'unread'}" data-notif-open="${escapeHtml(n.appId)}" data-notif-id="${escapeHtml(n.id)}">
                          <div class="os-notif-top">
                            <span class="os-notif-app" style="color:${meta.accent}">${getAppIconSvg(n.appId, 14)}<strong>${escapeHtml(n.title)}</strong></span>
                            <span class="os-notif-time">${escapeHtml(n.time)}</span>
                          </div>
                          <div class="os-sub">${escapeHtml(n.body)}</div>
                        </button>
                      `;
                    })
                    .join('')
                : `<div class="os-sub" style="padding:18px;text-align:center;">${dt('notifEmpty')}</div>`
            }
          </div>
        </aside>
      `
      : '';

    const dayPrefix =
      i18n.lang === 'id'
        ? `Hari ${this.deps.routine.dayNumber}`
        : i18n.lang === 'ja'
          ? `${this.deps.routine.dayNumber}日目`
          : i18n.lang === 'zh'
            ? `第${this.deps.routine.dayNumber}天`
            : `Day ${this.deps.routine.dayNumber}`;
    const vibeShort = i18n.loc(this.deps.routine.archetype.vibeTag);

    this.container.innerHTML = `
      <div class="os-desktop-surface" data-desktop-surface>
        <div class="os-wallpaper-grid" aria-hidden="true"></div>
        <div class="os-wallpaper-emblem" aria-hidden="true">
          <div class="os-emblem-code">PT NUSANTARA DIGITAL CORP</div>
          <div class="os-emblem-sub">INTERNAL IT OPERATIONS WORKSTATION • BUILD 11.4</div>
        </div>
        <div class="os-watermark">NusaOS Workstation 11 • ${dayPrefix} (${vibeShort})</div>
        <div class="os-icon-grid">${desktopIconsHtml}</div>
        <div class="os-windows-layer">${windowsHtml}</div>
        <div class="os-toast-stack" data-os-toasts aria-live="polite">${this.buildToastsHtml()}</div>
        ${startMenuHtml}
        ${notifHtml}
      </div>
      <footer class="os-taskbar">
        <div class="os-tb-left">
          <button type="button" class="os-exit-btn" data-os-exit>${dt('exitPc')}</button>
        </div>
        <div class="os-tb-center">
          <button type="button" class="os-start-btn ${this.startMenuOpen ? 'active' : ''}" data-tb-start title="${dt('startBtn')}" aria-label="${dt('startBtn')}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="1.8"/><rect x="13" y="3" width="8" height="8" rx="1.8"/><rect x="3" y="13" width="8" height="8" rx="1.8"/><rect x="13" y="13" width="8" height="8" rx="1.8"/></svg>
          </button>
          <div class="os-tb-apps">${taskbarAppsHtml}</div>
        </div>
        <div class="os-tb-right">
          <button type="button" class="os-tray-vibe" data-launch-app="daily_report" title="${i18n.loc(this.deps.routine.archetype.name)}">${dayPrefix} • ${vibeShort}</button>
          <button type="button" class="os-tray-btn os-tray-net ${netAlert ? 'alert' : 'ok'}" data-tray-net title="${netAlert ? dt('trayNetAlert') : dt('trayNetOnline')}" aria-label="${netAlert ? dt('trayNetAlert') : dt('trayNetOnline')}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>
          </button>
          <button type="button" class="os-tray-btn os-tray-audio ${isMuted ? 'muted' : ''}" data-tray-audio title="${isMuted ? dt('trayAudioMuted') : dt('trayAudioOn')}" aria-label="${isMuted ? dt('trayAudioMuted') : dt('trayAudioOn')}">
            ${
              isMuted
                ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`
                : `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`
            }
          </button>
          <button type="button" class="os-tray-btn ${this.notifOpen ? 'active' : ''}" data-tb-notif title="${dt('notifTitle')}" aria-label="${dt('notifTitle')}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
            ${unreadNotifs > 0 ? `<span class="os-tray-badge">${unreadNotifs}</span>` : ''}
          </button>
          <button type="button" class="os-tray-clock" data-tb-notif title="${dt('notifTitle')}">
            <strong data-os-clock>${this.deps.clock.formattedTime}</strong>
            <span>${dt('dateLabel')}</span>
          </button>
        </div>
      </footer>
    `;

    // Populate each visible window's dedicated app UI
    const appCtx: DesktopAppContext = {
      os: this.deps.os,
      tickets: this.deps.tickets,
      devices: this.deps.devices,
      career: this.deps.career,
      relationships: this.deps.relationships,
      inventory: this.deps.inventory,
      infra: this.deps.infra,
      comms: this.deps.comms,
      cascade: this.deps.cascade,
      physical: this.deps.physical,
      clock: this.deps.clock,
      audio: this.deps.audio,
      projects: this.deps.projects,
      dayNumber: this.deps.routine.dayNumber,
      ticketActions: this.deps.ticketActions,
      difficulty: this.deps.difficulty,
      hints: this.deps.hints,
      openApp: (id) => this.openApp(id),
      rerender: () => this.render(),
      toast: this.deps.toast,
      notifyProjectEvent: this.deps.onProjectEvent,
      onProjectStateChanged: this.deps.onProjectStateChanged,
      onProjectRiskTriggered: this.deps.onProjectRiskTriggered,
      onProjectCompleted: this.deps.onProjectCompleted,
      onCyberIncidentCompleted: this.deps.onCyberIncidentCompleted,
    };

    for (const w of openWindows) {
      const bodyEl = this.container.querySelector<HTMLElement>(`[data-win-body="${w.id}"]`);
      if (!bodyEl) continue;
      switch (w.id) {
        case 'ticketing':
          renderTicketingApp(bodyEl, appCtx);
          break;
        case 'office_comms':
          renderOfficeCommsApp(bodyEl, appCtx);
          break;
        case 'remote':
          renderRemoteApp(bodyEl, appCtx);
          break;
        case 'network':
          renderNetworkApp(bodyEl, appCtx);
          break;
        case 'hardware':
          renderHardwareApp(bodyEl, appCtx);
          break;
        case 'inventory':
          renderInventoryApp(bodyEl, appCtx);
          break;
        case 'server_admin':
          renderServerAdminApp(bodyEl, appCtx);
          break;
        case 'sysadmin':
          renderSysAdminApp(bodyEl, appCtx);
          break;
        case 'security_dash':
          renderSecurityDashApp(bodyEl, appCtx);
          break;
        case 'siem':
          renderSiemApp(bodyEl, appCtx);
          break;
        case 'endpoint':
          renderEndpointApp(bodyEl, appCtx);
          break;
        case 'incident_resp':
          renderIncidentRespApp(bodyEl, appCtx);
          break;
        case 'event_viewer':
          renderEventViewerApp(bodyEl, appCtx);
          break;
        case 'files':
          renderFilesApp(bodyEl, appCtx);
          break;
        case 'daily_report':
          renderDailyReportApp(bodyEl, appCtx, {
            routine: this.deps.routine,
            incidents: this.deps.incidents,
            onStartNextWorkday: this.deps.onStartNextWorkday,
          });
          break;
        case 'projects':
          renderProjectsApp(bodyEl, appCtx);
          break;
        case 'training_lab':
          this.deps.trainingLab?.render(bodyEl, {
            onAudioClick: () => this.deps.audio.play('click', 0.4),
            onAudioSuccess: () => this.deps.audio.play('success', 0.7),
            onAudioError: () => this.deps.audio.play('error', 0.55),
          });
          break;
        case 'learning_history':
          if (this.deps.learningHistory) {
            renderLearningHistoryView(bodyEl, this.deps.learningHistory, {
              onAudioClick: () => this.deps.audio.play('click', 0.4),
            });
          }
          break;
      }
    }

    this.bindShellEvents();
    restoreUiSnapshot(this.container, uiSnap);
  }

  private bindShellEvents(): void {
    if (!this.container) return;

    // Clicking empty desktop wallpaper clears icon selection & closes Start/Notif popovers
    const surface = this.container.querySelector<HTMLElement>('[data-desktop-surface]');
    surface?.addEventListener('pointerdown', (e) => {
      const target = e.target as HTMLElement;
      if (
        target.closest('.os-window') ||
        target.closest('.os-start-menu') ||
        target.closest('.os-notif-panel') ||
        target.closest('.os-desk-icon') ||
        target.closest('.os-toast-stack')
      ) {
        return;
      }
      if (this.startMenuOpen || this.notifOpen || this.selectedIconId !== null) {
        this.startMenuOpen = false;
        this.notifOpen = false;
        this.selectedIconId = null;
        this.render();
      }
    });

    // Desktop icons: single-tap on mobile/touch, single-click select + double-click open on desktop
    this.container.querySelectorAll<HTMLElement>('[data-desk-icon]').forEach((el) => {
      const id = el.dataset.deskIcon as DesktopAppId;
      el.addEventListener('click', () => {
        if (this.isTouchLike()) {
          this.deps.audio.play('click', 0.42);
          this.openApp(id);
          return;
        }
        if (this.selectedIconId !== id) {
          this.selectedIconId = id;
          this.container?.querySelectorAll<HTMLElement>('[data-desk-icon]').forEach((ic) => {
            ic.classList.toggle('selected', ic.dataset.deskIcon === id);
          });
        }
      });
      el.addEventListener('dblclick', () => {
        this.deps.audio.play('click', 0.42);
        this.openApp(id);
      });
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.deps.audio.play('click', 0.42);
          this.openApp(id);
        }
      });
    });

    // Start Menu app launcher
    this.container.querySelectorAll('[data-launch-app]').forEach((el) => {
      el.addEventListener('click', () => {
        this.deps.audio.play('click', 0.42);
        this.openApp((el as HTMLElement).dataset.launchApp as DesktopAppId);
      });
    });

    // Start Menu recent file launcher
    this.container.querySelectorAll<HTMLElement>('[data-open-file-id]').forEach((el) => {
      el.addEventListener('click', () => {
        const folder = el.dataset.openFileFolder as VirtualFileFolder;
        const fileId = el.dataset.openFileId!;
        this.deps.audio.play('click', 0.42);
        this.openFile(folder, fileId);
      });
    });

    this.container.querySelectorAll('[data-tb-app]').forEach((el) => {
      el.addEventListener('click', () => {
        this.deps.audio.play('click', 0.38);
        this.toggleTaskbarApp((el as HTMLElement).dataset.tbApp as DesktopAppId);
      });
    });

    this.container.querySelector('[data-tb-start]')?.addEventListener('click', () => {
      this.deps.audio.play('click', 0.38);
      this.startMenuOpen = !this.startMenuOpen;
      this.notifOpen = false;
      this.render();
    });

    this.container.querySelector('[data-tray-net]')?.addEventListener('click', () => {
      this.deps.audio.play('click', 0.38);
      this.openApp('network');
    });

    this.container.querySelector('[data-tray-audio]')?.addEventListener('click', () => {
      this.deps.audio.toggleMute();
      this.render();
    });

    this.container.querySelectorAll('[data-tb-notif]').forEach((el) => {
      el.addEventListener('click', () => {
        this.deps.audio.play('click', 0.38);
        this.notifOpen = !this.notifOpen;
        this.startMenuOpen = false;
        if (this.notifOpen) this.deps.os.markAllNotificationsRead();
        this.render();
      });
    });

    this.container.querySelector('[data-notif-read]')?.addEventListener('click', () => {
      this.deps.os.markAllNotificationsRead();
      this.render();
    });

    this.container.querySelector('[data-notif-clear]')?.addEventListener('click', () => {
      this.deps.os.clearNotifications();
      this.render();
    });

    this.container.querySelectorAll<HTMLElement>('[data-notif-open]').forEach((el) => {
      el.addEventListener('click', () => {
        const nid = el.dataset.notifId;
        const found = this.deps.os.notifications.find((n) => n.id === nid);
        if (found) found.read = true;
        this.deps.audio.play('click', 0.42);
        this.openApp(el.dataset.notifOpen as DesktopAppId);
      });
    });

    const toastHost = this.container.querySelector<HTMLElement>('[data-os-toasts]');
    if (toastHost) this.bindToastEvents(toastHost);

    const startSearchEl = this.container.querySelector<HTMLInputElement>('[data-start-search]');
    startSearchEl?.addEventListener('input', () => {
      this.startSearch = startSearchEl.value;
      this.render();
      const restored = this.container?.querySelector<HTMLInputElement>('[data-start-search]');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(restored.value.length, restored.value.length);
      }
    });

    this.container.querySelectorAll('[data-os-exit]').forEach((el) => {
      el.addEventListener('click', () => this.deps.onExitDesktop());
    });

    // Window focus, minimize, maximize/restore, close, and dragging
    this.container.querySelectorAll<HTMLElement>('[data-win-id]').forEach((winEl) => {
      const id = winEl.dataset.winId as DesktopAppId;
      winEl.addEventListener('pointerdown', () => {
        this.focusWindowDomOnly(id);
      });
    });

    this.container.querySelectorAll<HTMLElement>('[data-drag-win]').forEach((bar) => {
      const id = bar.dataset.dragWin as DesktopAppId;
      bar.addEventListener('dblclick', (e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        const w = this.windows.get(id);
        if (!w || window.innerWidth < 960 || window.innerHeight < 480) return;
        w.maximized = !w.maximized;
        this.render();
      });
      bar.addEventListener('pointerdown', (e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        const w = this.windows.get(id);
        const winEl = bar.closest<HTMLElement>('[data-win-id]');
        if (!w || !winEl || w.maximized) return;
        if (e.pointerType === 'touch') e.preventDefault();
        this.focusWindowDomOnly(id);
        this.dragging = {
          id,
          startX: e.clientX,
          startY: e.clientY,
          origX: w.x,
          origY: w.y,
          el: winEl,
        };
      });
    });

    this.container.querySelectorAll<HTMLElement>('[data-resize-win]').forEach((handle) => {
      const id = handle.dataset.resizeWin as DesktopAppId;
      handle.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        if (e.pointerType === 'touch') e.preventDefault();
        const w = this.windows.get(id);
        const winEl = handle.closest<HTMLElement>('[data-win-id]');
        if (!w || !winEl || w.maximized) return;
        this.focusWindowDomOnly(id);
        this.resizing = {
          id,
          startX: e.clientX,
          startY: e.clientY,
          origW: w.width,
          origH: w.height,
          el: winEl,
        };
      });
    });

    this.container.querySelectorAll('[data-win-min]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        this.deps.audio.play('click', 0.35);
        const w = this.windows.get((b as HTMLElement).dataset.winMin as DesktopAppId);
        if (w) w.minimized = true;
        this.render();
      });
    });

    this.container.querySelectorAll('[data-win-max]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        this.deps.audio.play('click', 0.35);
        const w = this.windows.get((b as HTMLElement).dataset.winMax as DesktopAppId);
        if (w) {
          w.maximized = !w.maximized;
          if (!w.maximized) this.clampWindow(w);
        }
        this.render();
      });
    });

    this.container.querySelectorAll('[data-win-close]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        this.deps.audio.play('click', 0.35);
        const w = this.windows.get((b as HTMLElement).dataset.winClose as DesktopAppId);
        if (w) w.open = false;
        this.render();
      });
    });
  }

  private handlePointerMove(e: PointerEvent): void {
    if (this.dragging) {
      const { id, startX, startY, origX, origY, el } = this.dragging;
      const w = this.windows.get(id);
      if (!w) return;
      const nx = Math.max(0, Math.min(window.innerWidth - 160, origX + (e.clientX - startX)));
      const ny = Math.max(0, Math.min(window.innerHeight - 104, origY + (e.clientY - startY)));
      w.x = nx;
      w.y = ny;
      el.style.left = `${nx}px`;
      el.style.top = `${ny}px`;
      return;
    }
    if (this.resizing) {
      const { id, startX, startY, origW, origH, el } = this.resizing;
      const w = this.windows.get(id);
      if (!w) return;
      const maxW = Math.max(360, window.innerWidth - w.x - 8);
      const maxH = Math.max(260, window.innerHeight - 54 - w.y - 8);
      const nw = Math.max(360, Math.min(maxW, origW + (e.clientX - startX)));
      const nh = Math.max(260, Math.min(maxH, origH + (e.clientY - startY)));
      w.width = nw;
      w.height = nh;
      el.style.width = `${nw}px`;
      el.style.height = `${nh}px`;
    }
  }

  private handlePointerUp(): void {
    this.dragging = null;
    this.resizing = null;
  }

  dispose(): void {
    this.clearToasts();
    if (this.unsubNotif) {
      this.unsubNotif();
      this.unsubNotif = null;
    }
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('pointercancel', this.onPointerUpBound);
    window.removeEventListener('resize', this.onResizeBound);
  }
}
