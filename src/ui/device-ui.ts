import { T568A_ORDER, T568B_ORDER, type DeviceManager } from '../devices';
import { CAREER_TRACKS, type CareerSystem } from '../career';
import type { OfficeClock } from '../clock';
import type { TicketSystem } from '../tickets';
import { shuffleList } from '../task-generator';
import type { DeviceState, NpcProfile, NpcState, Ticket } from '../types';
import type { OfficeAudio } from '../audio';
import type { ServerDisasterSystem } from '../disaster';
import type { DailyRoutineSystem } from '../routine';
import type { ITProjectSystem, ProjectEventType } from '../projects';
import {
  PERSONALITY_META,
  PILLAR_LABELS,
  getNpcPersonality,
  getTrustTier,
  type CommChoiceKind,
  type RelationshipSystem,
} from '../relationships';
import { i18n } from '../i18n';
import {
  bindPrinterJamMiniGame,
  ensurePrinterCompartments,
  getPrinterJamSummary,
  renderPrinterJamMiniGameHtml,
} from './printer-jam-minigame';
import {
  renderLanTesterReadoutHtml,
  renderMonitorRearIoHtml,
  renderPcComponentBoardHtml,
  renderPrinterMechanismHtml,
  renderSwitchPortMatrixHtml,
  renderWifiRouterWorkbenchHtml,
} from './component-workbench';
import {
  L4,
  evaluatePcHardware,
  runMonitorSignalTest,
  runPcPostTest,
} from '../hardware/hw-sim';
import type { InventoryProcurementSystem } from '../inventory';
import type { InfrastructureSystem } from '../infrastructure';
import type { OfficePhysicalSystem } from '../hardware/office-physical';
import type { DifficultyManager } from '../learning/difficulty';
import {
  bindHintWidget,
  buildTicketHints,
  renderHintWidgetHtml,
  type ProgressiveHintManager,
} from '../learning/progressive-hints';
import { bindSmartLearningCards, renderSmartLearningCardHtml } from '../learning/smart-learning';
import { renderPhysicalServerRackUI } from './server-room-ui';
import {
  bindPatchTracingSection,
  renderFloorJackUI,
  renderPatchTracingSectionHtml,
} from './patch-tracing-ui';
import { withPreservedUiState } from './ui-state';

const deviceSideTabMemory = new Map<string, 'logs' | 'physical' | 'info'>();

export interface DeviceUIContext {
  devices: DeviceManager;
  tickets: TicketSystem;
  career: CareerSystem;
  relationships?: RelationshipSystem;
  inventory?: InventoryProcurementSystem;
  infra?: InfrastructureSystem;
  physical?: OfficePhysicalSystem;
  difficulty?: DifficultyManager;
  hints?: ProgressiveHintManager;
  clock: OfficeClock;
  audio: OfficeAudio;
  disaster: ServerDisasterSystem;
  routine?: DailyRoutineSystem;
  projects?: ITProjectSystem;
  notifyProjectEvent?: (event: ProjectEventType, targetId?: string, detailNote?: string) => void;
  onOpen3DRepairWorkspace?: (deviceId: string) => void;
  toast: (msg: string, variant?: 'info' | 'success' | 'warn' | 'error') => void;
  onClose: () => void;
  onStateChanged: () => void;
}

const WIRE_COLORS: Record<string, { bg: string; fg: string; short: string; idName: string }> = {
  'White-Orange': { bg: 'linear-gradient(135deg,#fff 45%,#f97316 55%)', fg: '#0f172a', short: 'P-O', idName: 'Putih-Oranye' },
  Orange: { bg: '#f97316', fg: '#0f172a', short: 'ORG', idName: 'Oranye' },
  'White-Green': { bg: 'linear-gradient(135deg,#fff 45%,#22c55e 55%)', fg: '#0f172a', short: 'P-H', idName: 'Putih-Hijau' },
  Blue: { bg: '#2563eb', fg: '#f8fafc', short: 'BIR', idName: 'Biru' },
  'White-Blue': { bg: 'linear-gradient(135deg,#fff 45%,#2563eb 55%)', fg: '#0f172a', short: 'P-B', idName: 'Putih-Biru' },
  Green: { bg: '#16a34a', fg: '#f8fafc', short: 'HIJ', idName: 'Hijau' },
  'White-Brown': { bg: 'linear-gradient(135deg,#fff 45%,#92400e 55%)', fg: '#0f172a', short: 'P-C', idName: 'Putih-Cokelat' },
  Brown: { bg: '#78350f', fg: '#f8fafc', short: 'COK', idName: 'Cokelat' },
};

const isId = () => i18n.lang === 'id';
const txt = (idStr: string, enStr: string) => (isId() ? idStr : enStr);

function renderLogs(logs: string[]): string {
  return `<div class="console-log">${logs.map((l) => `<div>${l}</div>`).join('')}</div>`;
}

function renderGlossary(tipId: string, tipEn: string): string {
  return `
    <div class="glossary-box">
      <span class="glossary-tag">${i18n.t('devGlossaryLabel')}</span>
      <span>${txt(tipId, tipEn)}</span>
    </div>
  `;
}

function renderInlineReport(ticket: Ticket | undefined): string {
  if (!ticket) return '';
  const needsReport =
    (ticket.status === 'Resolved' || ticket.status === 'Escalated') &&
    !ticket.resolutionReportSubmitted;
  if (!needsReport) {
    if (ticket.resolutionReportSubmitted && ticket.resolutionSummary) {
      return `<div class="report-done">${i18n.t('tdReportDone', { summary: ticket.resolutionSummary })}</div>`;
    }
    return '';
  }
  return `
    <div class="report-box">
      <div class="hud-label">${i18n.t('devSubmitReportTitle')}</div>
      <div style="font-size:12px;color:#cbd5e1;margin-bottom:8px;">${i18n.t('devSubmitReportHint')}</div>
      <div class="report-options">
        ${ticket.resolutionOptions
          .map(
            (opt) =>
              `<button type="button" class="btn-secondary report-opt-btn" data-report-opt="${opt.id}">${i18n.loc(opt.label)}</button>`,
          )
          .join('')}
      </div>
    </div>
  `;
}

function bindInlineReport(
  container: HTMLElement,
  ticket: Ticket | undefined,
  ctx: DeviceUIContext,
  rerender: () => void,
): void {
  if (!ticket) return;
  container.querySelectorAll('[data-report-opt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const optId = (btn as HTMLElement).dataset.reportOpt!;
      const res = ctx.tickets.submitResolutionReport(ticket.id, optId, ctx.clock.formattedTime);
      if (!res.ok) {
        ctx.audio.play('error', 0.65);
        ctx.career.recordMistake(false);
        ctx.career.addReputation(-2, 'Wrong report');
        ctx.relationships?.recordResolutionReport(ticket, false, ctx.clock.formattedTime);
        ctx.toast(i18n.t('tdReportWrong'), 'error');
      } else {
        ctx.audio.play('success', 0.75);
        ctx.relationships?.recordResolutionReport(ticket, true, ctx.clock.formattedTime);
        ctx.career.refreshPromotionStatus();
        ctx.toast(i18n.t('devReportSubmittedOk', { name: ticket.reporterName }), 'success');
      }
      rerender();
    });
  });
}

/**
 * Organizes any troubleshooting device modal into a clean One-Screen 2-column
 * horizontal workspace with persistent side-tabs and a sticky bottom Action Dock.
 * Moves existing DOM nodes via appendChild so all bound event listeners stay intact.
 */
function organizeDeviceModalIntoOneScreen(
  container: HTMLElement,
  device: DeviceState,
  ctx: DeviceUIContext,
): void {
  if (device.kind === 'pantry') return;
  const bodyEl = container.querySelector<HTMLElement>('.modal-body');
  if (!bodyEl) return;

  container.classList.add('task-one-screen');

  const workspace = document.createElement('div');
  workspace.className = 'task-workspace-grid';

  const mainCol = document.createElement('div');
  mainCol.className = 'task-col-main';
  mainCol.setAttribute('data-scroll-key', `dev-main-${device.id}`);

  const sideCol = document.createElement('div');
  sideCol.className = 'task-col-side';

  const actionDock = document.createElement('div');
  actionDock.className = 'task-action-dock';

  const sidePinnedReport = document.createElement('div');
  sidePinnedReport.className = 'task-side-pinned-report';

  const tabLogs = document.createElement('div');
  tabLogs.className = 'task-tab-pane';

  const tabPhysical = document.createElement('div');
  tabPhysical.className = 'task-tab-pane';

  const tabInfo = document.createElement('div');
  tabInfo.className = 'task-tab-pane';

  // Inject compact active ticket status chip in the main column if a ticket targets this device
  const linkedTicket =
    (device.ticketId ? ctx.tickets.getById(device.ticketId) : undefined) ??
    ctx.tickets.getActiveTicketForDevice(device.id);
  if (linkedTicket) {
    const strip = document.createElement('div');
    strip.className = 'task-ticket-strip';
    strip.innerHTML = `
      <span class="ticket-id">${linkedTicket.id}</span>
      <span class="task-ticket-title">${i18n.loc(linkedTicket.title)}</span>
      <span class="badge ${linkedTicket.status === 'Resolved' || linkedTicket.status === 'Closed' ? 'badge-resolved' : linkedTicket.status === 'In Progress' ? 'badge-progress' : 'badge-open'}">${i18n.ticketStatus(linkedTicket.status)}</span>
      <span class="task-ticket-rep">${linkedTicket.reporterName}</span>
    `;
    mainCol.appendChild(strip);
  }

  // Classify and move direct children of .modal-body without breaking any event listeners
  const children = Array.from(bodyEl.children) as HTMLElement[];
  for (const child of children) {
    if (child.classList.contains('action-row')) {
      actionDock.appendChild(child);
    } else if (child.classList.contains('report-box') || child.classList.contains('report-done')) {
      sidePinnedReport.appendChild(child);
    } else if (child.classList.contains('console-log')) {
      child.setAttribute('data-scroll-key', `dev-log-${device.id}`);
      tabLogs.appendChild(child);
    } else if (child.classList.contains('glossary-box')) {
      tabLogs.appendChild(child);
    } else if (child.classList.contains('hint-widget') || child.querySelector('.hint-widget')) {
      tabLogs.appendChild(child);
    } else if (
      child.classList.contains('phys-ws-section') ||
      child.classList.contains('phys-section') ||
      child.querySelector('[data-phys-act], [data-phys-open-3d]')
    ) {
      tabPhysical.appendChild(child);
    } else if (
      child.classList.contains('sl-card') ||
      child.classList.contains('npc-memory-box') ||
      child.querySelector('.sl-card')
    ) {
      tabInfo.appendChild(child);
    } else {
      mainCol.appendChild(child);
    }
  }

  const hasPhysical = tabPhysical.children.length > 0;
  const hasInfo = tabInfo.children.length > 0;

  let activeTab = deviceSideTabMemory.get(device.id) ?? 'logs';
  if (activeTab === 'physical' && !hasPhysical) activeTab = 'logs';
  if (activeTab === 'info' && !hasInfo) activeTab = 'logs';
  deviceSideTabMemory.set(device.id, activeTab);

  // Build persistent side-tab bar when secondary sections exist
  if (hasPhysical || hasInfo) {
    const tabBar = document.createElement('div');
    tabBar.className = 'task-side-tabs';

    const makeTabBtn = (id: 'logs' | 'physical' | 'info', label: string) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `task-side-tab ${activeTab === id ? 'active' : ''}`;
      btn.dataset.sideTab = id;
      btn.textContent = label;
      return btn;
    };

    tabBar.appendChild(makeTabBtn('logs', L4('Log & Panduan', 'Logs & Guide', 'ログ・手順', '日志与指南')));
    if (hasPhysical) {
      tabBar.appendChild(makeTabBtn('physical', L4('Fisik & Kabel', 'Physical/IO', '物理・配線', '物理与线缆')));
    }
    if (hasInfo) {
      tabBar.appendChild(makeTabBtn('info', L4('Info & Riwayat', 'Info & History', '情報・履歴', '知识与历史')));
    }

    const syncTabs = (next: 'logs' | 'physical' | 'info') => {
      activeTab = next;
      deviceSideTabMemory.set(device.id, next);
      tabBar.querySelectorAll<HTMLButtonElement>('.task-side-tab').forEach((b) => {
        b.classList.toggle('active', b.dataset.sideTab === next);
      });
      tabLogs.classList.toggle('hidden', next !== 'logs');
      tabPhysical.classList.toggle('hidden', next !== 'physical');
      tabInfo.classList.toggle('hidden', next !== 'info');
    };

    tabBar.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-side-tab]');
      if (!btn) return;
      const next = btn.dataset.sideTab as 'logs' | 'physical' | 'info';
      if (next && next !== activeTab) {
        ctx.audio.play('click', 0.35);
        syncTabs(next);
      }
    });

    sideCol.appendChild(tabBar);
    syncTabs(activeTab);
  }

  if (sidePinnedReport.children.length > 0) {
    sideCol.appendChild(sidePinnedReport);
  }

  const sideBody = document.createElement('div');
  sideBody.className = 'task-col-side-body';
  sideBody.setAttribute('data-scroll-key', `dev-side-${device.id}`);
  sideBody.appendChild(tabLogs);
  if (hasPhysical) sideBody.appendChild(tabPhysical);
  if (hasInfo) sideBody.appendChild(tabInfo);
  sideCol.appendChild(sideBody);

  workspace.appendChild(mainCol);
  workspace.appendChild(sideCol);

  bodyEl.replaceWith(workspace);
  if (actionDock.children.length > 0) {
    container.appendChild(actionDock);
  }
}

export function renderDeviceUI(
  container: HTMLElement,
  device: DeviceState,
  ctx: DeviceUIContext,
): void {
  withPreservedUiState(container, () => {
    ctx.notifyProjectEvent?.('device_interact', device.id, `Inspected ${i18n.loc(device.name)}`);
    renderDeviceUIBody(container, device, ctx);

    const activeStageInfo = ctx.projects?.getActiveStageForDevice(device.id);
    const bodyEl = container.querySelector<HTMLElement>('.modal-body');
    if (bodyEl) {
      // Inject Smart Learning contextual card (skip for server racks which already render their own)
      if (device.kind !== 'srv_rack_compute' && device.kind !== 'srv_rack_power') {
        const topicMap: Partial<Record<DeviceState['kind'], string>> = {
          pc: 'motherboard',
          software_pc: 'app_sysadmin',
          monitor: 'cable_display',
          printer: 'device_printer',
          lan: 'device_lan',
          crimp: 'device_crimp',
          ac: 'device_ac',
          wifi_router: 'app_network',
          server_cooling: 'srv_rack_power',
          meeting_tv: 'cable_display',
        };
        const topicId = topicMap[device.kind];
        if (topicId) {
          const slWrap = document.createElement('div');
          slWrap.innerHTML = renderSmartLearningCardHtml(topicId, {
            autoExpand: ctx.difficulty?.config.autoExpandLearningCard,
            compact: true,
          });
          if (slWrap.firstElementChild) {
            bodyEl.prepend(slWrap.firstElementChild);
            bindSmartLearningCards(bodyEl, () => ctx.audio.play('click', 0.35));
          }
        }
      }

      // Embed persistent Physical Hardware, Cable & Peripheral Inspection on EVERY department workstation
      if (ctx.physical && (device.kind === 'software_pc' || device.kind === 'pc')) {
        const physHtml = ctx.physical.renderWorkstationPhysicalSectionHtml(device.id, ctx.devices);
        if (physHtml) {
          const physWrap = document.createElement('div');
          physWrap.innerHTML = physHtml;
          if (physWrap.firstElementChild) {
            bodyEl.appendChild(physWrap.firstElementChild);
            ctx.physical.bindWorkstationPhysicalSection(bodyEl, device.id, {
              devices: ctx.devices,
              officeTime: ctx.clock.formattedTime,
              onAudio: (k) => ctx.audio.play(k, 0.55),
              onToast: (msg, variant) => ctx.toast(msg, variant),
              onOpen3DBench: (devId) => ctx.onOpen3DRepairWorkspace?.(devId),
              onChanged: () => {
                ctx.onStateChanged();
                renderDeviceUI(container, device, ctx);
              },
            });
          }
        }
      }

      // Inject persistent cross-shift Device Service & Fault History when available
      const devHist = ctx.devices.getHistory(device.id);
      if (devHist.length > 0) {
        const histWrap = document.createElement('div');
        histWrap.className = 'npc-memory-box';
        const rows = devHist
          .slice(0, 4)
          .map((h) => {
            const badge =
              h.outcome === 'fixed'
                ? '✓'
                : h.outcome === 'escalated'
                  ? '↗'
                  : h.outcome === 'unresolved'
                    ? '⏳'
                    : '⚠';
            return `<div class="npc-memory-item"><span>[Day ${h.day} ${h.time}] ${badge}</span> ${h.summary}</div>`;
          })
          .join('');
        histWrap.innerHTML = `
          <div class="hud-label">${L4('RIWAYAT SERVIS & KERUSAKAN PERANGKAT', 'DEVICE SERVICE & FAULT HISTORY', '機器の修理・障害履歴', '设备维修与故障历史')}</div>
          ${rows}
        `;
        bodyEl.appendChild(histWrap);
      }

      // Inject Progressive 3-Tier Hint widget for the active ticket targeting this device
      const activeDevTicket = ctx.tickets.getActiveTicketForDevice(device.id);
      if (activeDevTicket && ctx.hints && ctx.difficulty) {
        const phWrap = document.createElement('div');
        phWrap.innerHTML = renderHintWidgetHtml(
          buildTicketHints(activeDevTicket),
          ctx.hints,
          ctx.difficulty,
          activeDevTicket.status === 'Closed',
        );
        if (phWrap.firstElementChild) {
          bodyEl.appendChild(phWrap.firstElementChild);
          bindHintWidget(bodyEl, ctx.hints, ctx.difficulty, {
            onAudioClick: () => ctx.audio.play('click', 0.4),
            onScoreDeduct: (cost) => {
              ctx.career.state.score = Math.max(0, ctx.career.state.score - cost);
            },
            onRerender: () => renderDeviceUI(container, device, ctx),
          });
        }
      }
    }

    if (activeStageInfo && bodyEl) {
      const { project, stage } = activeStageInfo;
      const banner = document.createElement('div');
      banner.className = 'device-project-banner';
      const actLabel = stage.onSiteActionLabel
        ? i18n.loc(stage.onSiteActionLabel)
        : L4(
            `Selesaikan Tahap Proyek (${project.id})`,
            `Complete Project Stage (${project.id})`,
            `プロジェクト作業を記録 (${project.id})`,
            `完成现场项目阶段 (${project.id})`,
          );
      banner.innerHTML = `
        <div class="device-project-copy">
          <div class="device-project-tag">📁 ${project.id} • ${i18n.loc(stage.phaseTag)}</div>
          <div class="device-project-title">${i18n.loc(stage.title)}</div>
          <div class="device-project-desc">${i18n.loc(stage.instruction)}</div>
        </div>
        <button type="button" class="btn-primary os-xs-btn" data-dev-project-work>${actLabel}</button>
      `;
      banner.querySelector('[data-dev-project-work]')?.addEventListener('click', () => {
        ctx.audio.play('snap', 0.65);
        ctx.devices.log(device.id, `[${project.id}] ${actLabel} — OK.`);
        ctx.notifyProjectEvent?.('device_project_work', device.id, actLabel);
        ctx.onStateChanged();
        renderDeviceUI(container, device, ctx);
      });
      bodyEl.prepend(banner);
    }

    // Transform into One-Screen 2-column horizontal workspace with pinned Action Dock
    organizeDeviceModalIntoOneScreen(container, device, ctx);
  });
}

function renderDeviceUIBody(
  container: HTMLElement,
  device: DeviceState,
  ctx: DeviceUIContext,
): void {
  const rerender = () => {
    ctx.onStateChanged();
    renderDeviceUI(container, device, ctx);
  };

  const linkedTicket =
    (device.ticketId ? ctx.tickets.getById(device.ticketId) : undefined) ??
    ctx.tickets.getActiveTicketForDevice(device.id);

  const checkAccGuard = (ticket: Ticket | undefined): boolean => {
    if (ticket && ticket.status === 'Incoming') {
      ctx.audio.play('error', 0.55);
      ctx.toast(i18n.t('devNeedAccWarn', { id: ticket.id }), 'warn');
      return false;
    }
    return true;
  };

  const applyMistake = (
    msg: string,
    baseRepLoss: number,
    isSafety = false,
    ticketOverride?: Ticket,
  ) => {
    const t = ticketOverride ?? linkedTicket;
    const impact = t?.mistakeImpact ?? 1.0;
    const repLoss = Math.max(2, Math.round(baseRepLoss * impact));
    ctx.audio.play('error', 0.7);
    ctx.devices.log(device.id, `[ERR] ${msg}`);
    ctx.career.recordMistake(isSafety);
    const res = ctx.career.addReputation(-repLoss, msg, isSafety);
    if (t) {
      t.mistakesOnTicket += 1;
      ctx.tickets.addHistory(t.id, ctx.clock.formattedTime, `[SOP ERR] ${msg}`);
    }
    ctx.toast(`${msg} (-${repLoss} REP)`, 'error');
    if (res.fired) {
      ctx.toast(i18n.t('hrdWarningToast'), 'error');
    }
    rerender();
  };

  const devName = i18n.loc(device.name);

  if ((device.kind === 'srv_rack_compute' || device.kind === 'srv_rack_power') && ctx.infra && ctx.inventory) {
    renderPhysicalServerRackUI(container, device.kind, ctx.infra, ctx.inventory, ctx, rerender);
    return;
  }

  if (device.kind === 'floor_jack') {
    renderFloorJackUI(
      container,
      device,
      ctx.devices.patchTracing,
      ctx,
      rerender,
      renderInlineReport,
      bindInlineReport,
      checkAccGuard,
    );
    return;
  }

  // === 0. EXPANDED DYNAMIC IT CASE HANDLER (BSOD, Outlook, DHCP, AV, Backup, Laptop Setup, Relocation, Scan-to-Email, Meeting TV, UPS Alarm, etc.) ===
  if (device.data.scenario === 'dynamic_case') {
    container.className = 'modal-panel device-theme-pc';
    const d = device.data as Record<string, unknown>;
    const ticket = linkedTicket;
    const subtitle = d.caseSubtitle as { id: string; en: string };
    const glossary = d.caseGlossary as { id: string; en: string };
    const cards = (d.cards as Array<{ title: { id: string; en: string }; bad: { id: string; en: string }; good: { id: string; en: string } }>) ?? [];
    const steps = (d.steps as Array<{ label: { id: string; en: string }; log: { id: string; en: string } }>) ?? [];
    const verifyLabel = d.verifyLabel as { id: string; en: string };
    const verifyLog = d.verifyLog as { id: string; en: string };
    const trapLabel = d.trapLabel as { id: string; en: string };
    const trapMsg = d.trapMsg as { id: string; en: string };
    const trapSafety = Boolean(d.trapSafety);
    const doneFlags = [Boolean(d.step0Done), Boolean(d.step1Done), Boolean(d.step2Done)];
    const allStepsDone = doneFlags.every(Boolean);

    container.innerHTML = `
      <div class="modal-header">
        <div class="modal-title-group">
          <div class="modal-title">${devName}</div>
          <span class="modal-subtitle">${i18n.loc(subtitle)}</span>
        </div>
        <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
      </div>
      <div class="modal-body">
        ${renderGlossary(glossary.id, glossary.en)}
        <div class="diag-grid">
          ${cards
            .map(
              (c, idx) => `
            <div class="diag-card ${doneFlags[idx] ? 'ok' : 'fault'}">
              <div class="diag-title">${i18n.loc(c.title)}</div>
              <div class="diag-status ${doneFlags[idx] ? 'ok' : 'fault'}">${doneFlags[idx] ? i18n.loc(c.good) : i18n.loc(c.bad)}</div>
            </div>`,
            )
            .join('')}
          <div class="diag-card ${d.verified ? 'ok' : 'warn'}">
            <div class="diag-title">${txt('Hasil Pengujian', 'Verification Test')}</div>
            <div class="diag-status ${d.verified ? 'ok' : 'warn'}">${d.verified ? txt('Lulus Verifikasi ✓', 'Verified Healthy ✓') : txt('Menunggu Pengujian', 'Pending Verification')}</div>
          </div>
        </div>
        ${renderLogs(device.logs)}
        ${renderInlineReport(ticket)}
        <div class="action-row">
          ${steps
            .map(
              (st, idx) =>
                `<button class="${doneFlags[idx] ? 'btn-secondary' : 'btn-primary'}" data-dyn-step="${idx}">${doneFlags[idx] ? '✓ ' : ''}${i18n.loc(st.label)}</button>`,
            )
            .join('')}
          <button class="btn-success" data-dyn-act="verify">${i18n.loc(verifyLabel)}</button>
          <button class="btn-danger" data-dyn-act="trap">${i18n.loc(trapLabel)}</button>
        </div>
      </div>
    `;

    container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
    bindInlineReport(container, ticket, ctx, rerender);
    container.querySelectorAll('[data-dyn-step]').forEach((b) => {
      b.addEventListener('click', () => {
        if (!checkAccGuard(ticket)) return;
        const idx = Number((b as HTMLElement).dataset.dynStep);
        const key = `step${idx}Done`;
        if (!d[key]) {
          ctx.audio.play(idx === 0 ? 'click' : 'snap');
          d[key] = true;
          ctx.devices.log(device.id, i18n.loc(steps[idx].log));
          rerender();
        }
      });
    });
    container.querySelector('[data-dyn-act="verify"]')?.addEventListener('click', () => {
      if (!checkAccGuard(ticket)) return;
      if (!allStepsDone) {
        ctx.audio.play('error');
        ctx.devices.log(
          device.id,
          txt(
            '[TEST] Pengujian gagal! Selesaikan semua langkah diagnosa & perbaikan terlebih dahulu.',
            '[TEST] Verification failed! Complete all diagnostic & repair steps first.',
          ),
        );
        rerender();
        return;
      }
      ctx.audio.play('success');
      d.verified = true;
      device.fixed = true;
      if (ticket) ctx.tickets.markDeviceVerified(ticket.id, ctx.clock.formattedTime, false);
      ctx.devices.log(device.id, i18n.loc(verifyLog));
      ctx.toast(
        txt(
          `Pengujian lulus! Kirim Laporan Penyelesaian lalu konfirmasi ke ${ticket?.reporterName ?? 'pelapor'}.`,
          `Verification passed! Submit Resolution Report then confirm with ${ticket?.reporterName ?? 'reporter'}.`,
        ),
        'success',
      );
      rerender();
    });
    container.querySelector('[data-dyn-act="trap"]')?.addEventListener('click', () => {
      if (!checkAccGuard(ticket)) return;
      applyMistake(i18n.loc(trapMsg), trapSafety ? 12 : 7, trapSafety);
    });
    return;
  }

  // === 0B. MEETING ROOM 65" TV STANDBY VIEW (when no dynamic_case ticket is active) ===
  if (device.kind === 'meeting_tv') {
    container.className = 'modal-panel device-theme-monitor';
    container.innerHTML = `
      <div class="modal-header">
        <div class="modal-title-group">
          <div class="modal-title">${devName}</div>
          <span class="modal-subtitle">${txt('LAYAR PRESENTASI 65" & HDMI MATRIX SWITCHER', '65" PRESENTATION DISPLAY & HDMI MATRIX')}</span>
        </div>
        <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
      </div>
      <div class="modal-body">
        <div class="diag-grid">
          <div class="diag-card ok">
            <div class="diag-title">${txt('Panel 65" 4K', '65" 4K Display')}</div>
            <div class="diag-status ok">${txt('Online • 1080p @ 60Hz ✓', 'Online • 1080p @ 60Hz ✓')}</div>
          </div>
          <div class="diag-card ok">
            <div class="diag-title">HDMI Matrix Switcher</div>
            <div class="diag-status ok">${txt('HDMI-2 Table Box Siap ✓', 'HDMI-2 Table Box Ready ✓')}</div>
          </div>
        </div>
        ${renderLogs(device.logs)}
        <div class="action-row">
          <button class="btn-secondary" data-act="ping_av">${txt('Uji Sinyal HDMI Rutin', 'Run Routine HDMI Check')}</button>
        </div>
      </div>
    `;
    container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
    container.querySelector('[data-act="ping_av"]')?.addEventListener('click', () => {
      ctx.audio.play('click');
      ctx.devices.log(device.id, txt('[AV] TV-MR01 & HDMI Matrix dalam kondisi prima.', '[AV] TV-MR01 & HDMI Matrix operating nominally.'));
      rerender();
    });
    return;
  }

  // === 1. PC WORKSTATION (Randomized Power / RAM / SSD / Thermal OR LAN Drop) ===
  if (device.kind === 'pc') {
    container.className = 'modal-panel device-theme-pc';
    const d = device.data;
    const ticket = linkedTicket;

    if (d.isLanIssue) {
      const rack = ctx.devices.get('server_rack_core')!;
      const reqStd = String(d.requiredStandard ?? 'T568B') as 'T568A' | 'T568B';
      const targetPort = Number(d.targetPort ?? 14);
      const targetVlan = String(d.targetVlan ?? 'VLAN 20 (Marketing)');
      const assignedIp = String(d.assignedIp ?? '10.20.4.18');
      const portReady = Boolean(rack.data.portEnabled && rack.data.portVlan === targetVlan);

      container.innerHTML = `
        <div class="modal-header">
          <div class="modal-title-group">
            <div class="modal-title">${devName}</div>
            <span class="modal-subtitle">${txt(`DIAGNOSA NIC & PORT LAN (${reqStd})`, `WORKSTATION NIC & LAN DIAGNOSTICS (${reqStd})`)}</span>
          </div>
          <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
        </div>
        <div class="modal-body">
          ${renderGlossary(
            'RJ45 adalah konektor kabel LAN. Pastikan standar kabel (T568A/T568B) sesuai spesifikasi patch panel dan port switch berada di VLAN divisi yang tepat.',
            'RJ45 is the Ethernet plug. Match the required wiring standard (T568A/T568B) and configure the switch port to the department VLAN.',
          )}
          <div class="diag-grid">
            <div class="diag-card ${d.newCablePlugged ? 'ok' : 'fault'}">
              <div class="diag-title">${txt(`Kabel Patch RJ45 (${reqStd})`, `RJ45 Patch Cable (${reqStd})`)}</div>
              <div class="diag-status ${d.newCablePlugged ? 'ok' : 'fault'}">${d.newCablePlugged ? txt(`Kabel Cat6 ${reqStd} Terpasang ✓`, `New ${reqStd} Cat6 Seated ✓`) : txt('Klip Patah / Konektor Rusak', 'Broken Clip / Crushed Head')}</div>
            </div>
            <div class="diag-card ${portReady ? 'ok' : 'warn'}">
              <div class="diag-title">${txt(`Switch Port ${targetPort} (Ruang Server)`, `Upstream Switch Port ${targetPort}`)}</div>
              <div class="diag-status ${portReady ? 'ok' : 'warn'}">${portReady ? `UP — ${targetVlan} ✓` : txt('DOWN / VLAN Salah (Cek Ruang Server)', 'DOWN / Misconfigured (Check Server Room)')}</div>
            </div>
            <div class="diag-card ${d.linkUp ? 'ok' : 'fault'}">
              <div class="diag-title">${txt('Status Link Ethernet & IP', 'Ethernet Link & IP')}</div>
              <div class="diag-status ${d.linkUp ? 'ok' : 'fault'}">${d.linkUp ? `1000 Mbps Full • ${assignedIp}` : String(d.ipAddress)}</div>
            </div>
          </div>
          ${renderLogs(device.logs)}
          ${renderInlineReport(ticket)}
          <div class="action-row">
            <button class="btn-secondary" data-act="inspect_lan">${txt('Periksa Konektor RJ45', 'Inspect Broken RJ45')}</button>
            <button class="btn-primary" data-act="plug_cable">${txt(`Pasang Kabel ${reqStd} Teruji`, `Plug Tested ${reqStd} Cable`)}</button>
            <button class="btn-success" data-act="verify_dhcp">${txt('Uji ipconfig /renew & Ping NAS', 'Run ipconfig /renew & Ping NAS')}</button>
            <button class="btn-danger" data-act="reinstall_os">${txt('Format & Instal Ulang OS', 'Format & Reinstall OS')}</button>
          </div>
        </div>
      `;

      container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
      bindInlineReport(container, ticket, ctx, rerender);
      container.querySelectorAll('[data-act]').forEach((b) => {
        b.addEventListener('click', () => {
          if (!checkAccGuard(ticket)) return;
          const act = (b as HTMLElement).dataset.act;
          if (act === 'inspect_lan') {
            ctx.audio.play('click');
            d.cableInspected = true;
            ctx.devices.log(device.id, txt(`[NIC] Klip RJ45 patah. Spesifikasi wall jack membutuhkan kabel Cat6 ${reqStd} (Port ${targetPort} / ${targetVlan}).`, `[NIC] Confirmed snapped RJ45 latch. Wall jack requires ${reqStd} Cat6 cable (Port ${targetPort} / ${targetVlan}).`));
            rerender();
          } else if (act === 'plug_cable') {
            if (!ctx.career.state.hasTestedCable || ctx.career.state.testedCableStandard !== reqStd) {
              applyMistake(txt(`Anda butuh kabel Cat6 teruji standar ${reqStd}! Buat & uji di Meja Crimping Ruang IT Support dulu.`, `You need a tested ${reqStd} Cat6 patch cable! Build & test it at the IT Crimping Bench first.`), 3);
              return;
            }
            ctx.audio.playHardwareSfx('rj45_click');
            d.newCablePlugged = true;
            ctx.devices.log(device.id, txt(`[NIC] Kabel Cat6 ${reqStd} teruji terpasang rapat ke wall jack & port NIC PC.`, `[NIC] Tested ${reqStd} Cat6 patch cord clicked firmly into wall jack & PC NIC.`));
            rerender();
          } else if (act === 'verify_dhcp') {
            if (!d.newCablePlugged) {
              applyMistake(txt('Media masih terputus — ganti kabel patch Cat6 yang rusak terlebih dahulu.', 'Media still disconnected — replace the damaged Cat6 patch cable first.'), 3);
              return;
            }
            if (!portReady) {
              ctx.audio.play('error');
              ctx.devices.log(device.id, txt(`[DHCP] Tidak ada respon gateway! Cek Core Switch Port ${targetPort} & ${targetVlan} di Ruang Server.`, `[DHCP] No gateway response! Check Server Room Core Switch Port ${targetPort} & ${targetVlan}.`));
              ctx.toast(txt(`Kabel fisik OK, tetapi Port ${targetPort} Ruang Server masih DOWN / VLAN salah!`, `Physical cable OK, but Server Room Port ${targetPort} is still DOWN / wrong VLAN!`), 'warn');
              rerender();
              return;
            }
            ctx.audio.play('success');
            d.linkUp = true;
            d.ipAddress = `${assignedIp} (DHCP)`;
            device.fixed = true;
            if (ticket) ctx.tickets.markDeviceVerified(ticket.id, ctx.clock.formattedTime, false);
            ctx.devices.log(device.id, txt(`[OK] LED Link HIJAU (1Gbps). Dapat IP ${assignedIp}. Ping ke NAS: 1ms!`, `[OK] Link LED GREEN (1Gbps). Assigned ${assignedIp}. Ping to NAS: 1ms!`));
            ctx.toast(txt(`Pengujian lulus! Kirim Laporan Penyelesaian lalu konfirmasi ke ${ticket?.reporterName ?? 'pelapor'}.`, `Test passed! Submit Resolution Report then confirm with ${ticket?.reporterName ?? 'reporter'}.`), 'success');
            rerender();
          } else if (act === 'reinstall_os') {
            applyMistake(txt('Salah prosedur! Gangguan fisik kabel LAN (Layer 1) tidak perlu format OS!', 'Unnecessary OS wipe for a physical Layer-1 LAN fault!'), 10);
          }
        });
      });
      return;
    }

    // Deepened PC Hardware: Case Door, Power Chain, 24-Pin ATX, RAM Latches, NVMe/SATA Cables, Fan PWM & USB Peripherals
    const ev = evaluatePcHardware(d);
    const lastAct = typeof d._lastAct === 'string' ? d._lastAct : undefined;
    const markAct = (actName: string) => {
      d._lastAct = actName;
    };

    const requireCaseOpen = (): boolean => {
      if (!d.caseOpen) {
        ctx.audio.play('error', 0.55);
        const msg = L4(
          'Panel samping casing masih tertutup! Buka casing PC terlebih dahulu untuk mengakses komponen internal.',
          'PC side panel is still closed! Open the PC case first to access internal components.',
          'ケースのサイドパネルが閉じています！先にケースを開けてください。',
          '机箱侧板未打开！请先打开机箱侧板再操作内部组件。',
        );
        ctx.devices.log(device.id, `[CASE] ${msg}`);
        ctx.toast(msg, 'warn');
        rerender();
        return false;
      }
      return true;
    };

    const requirePowerOffForInternalWork = (): boolean => {
      if (evaluatePcHardware(d).livePower) {
        applyMistake(
          L4(
            'SOP K3 ESD! Matikan sakelar PSU ke OFF (O) dulu sebelum melepas/memasang komponen atau kabel internal!',
            'ESD SAFETY SOP! Flip PSU rocker switch OFF (O) before removing or installing internal components/cables!',
            'ESD安全規定！内部パーツやケーブルを触る前にPSUスイッチをOFF(O)にしてください！',
            '静电安全规范！插拔内部硬件或线缆前请先将电源开关拨至 OFF(O)！',
          ),
          5,
          true,
        );
        return false;
      }
      return true;
    };

    const ramNeedsLatch = Boolean(d.ramA2Unlatched || d.ramB2Unlatched);
    const ramBtnLabel = !d.ramChecked
      ? L4('Inspeksi Slot RAM (A2/B2)', 'Inspect RAM Slots (A2/B2)', 'RAMスロット点検 (A2/B2)', '检测内存插槽 (A2/B2)')
      : ramNeedsLatch
        ? L4('Kunci Klip Pengunci RAM (Klik!)', 'Lock DIMM Retention Latches!', 'DIMMラッチをロック！', '锁紧内存条卡扣！')
        : d.ramRemoved
          ? L4('Pasang Spare DDR4 8GB ke Slot B2', 'Install Spare 8GB DDR4 in B2', '予備8GB DDR4をB2へ装着', '安装备用 8GB DDR4 至 B2')
          : d.ramFaulty
            ? L4('Lepas (Eject) RAM Rusak Slot B2', 'Eject Defective RAM in B2', '故障RAM(B2)を取外し', '拆下损坏的 B2 内存条')
            : d.ramLoose
              ? L4('Pasang Ulang (Reseat) RAM A2', 'Reseat Loose RAM in A2', 'RAM(A2)を挿し直し', '重插松动的 A2 内存条')
              : L4('Slot RAM Terkunci Normal ✓', 'RAM Slots Latched OK ✓', 'RAM正常 ✓', '内存正常 ✓');

    const storageBtnLabel = !d.storageChecked
      ? L4('Inspeksi Storage & Kabel SATA', 'Inspect Storage & SATA Cables', 'ストレージ＆SATA点検', '检测硬盘与SATA线')
      : ev.isSataDrive
        ? d.sataDataUnplugged
          ? L4('Colok Kabel SATA Data ke Mobo', 'Plug SATA Data Cable', 'SATAデータケーブル接続', '插上 SATA 数据线')
          : d.sataPowerUnplugged
            ? L4('Colok Kabel SATA Power dari PSU', 'Plug SATA Power Cable', 'SATA電源ケーブル接続', '插上 SATA 供电线')
            : L4('Cabut/Uji Ulang Kabel SATA', 'Unplug SATA Data (Test)', 'SATAデータ抜去テスト', '拔插测试 SATA 数据线')
        : d.storageLoose
          ? L4('Kencangkan Drive M.2 NVMe', 'Reseat M.2 NVMe Drive', 'M.2 NVMeを固定', '紧固 M.2 NVMe 硬盘')
          : L4('Drive Storage Sehat ✓', 'Boot Storage Healthy ✓', 'ストレージ正常 ✓', '启动盘正常 ✓');

    const thermalBtnLabel = !d.thermalChecked
      ? L4('Cek Kipas CPU & Header 4-Pin', 'Check CPU Fan & 4-Pin Header', 'CPUファン＆4ピン点検', '检测CPU风扇与4针接口')
      : d.fanHeaderUnplugged
        ? L4('Pasang Kabel 4-Pin CPU_FAN', 'Plug 4-Pin CPU_FAN Header', '4ピンCPU_FAN接続', '插上 4针 CPU_FAN 接口')
        : d.fanDusty
          ? L4('Bersihkan Debu Kipas & Heatsink', 'Clean Fan & Heatsink Dust', 'ファン＆ヒートシンク清掃', '清理风扇与散热片灰尘')
          : L4('Pendingin CPU Normal ✓', 'CPU Cooling Healthy ✓', 'CPU冷却正常 ✓', 'CPU散热正常 ✓');

    const periphBtnLabel = !d.periphChecked
      ? L4('Cek Keyboard & Mouse USB', 'Inspect USB Keyboard & Mouse', 'キーボード＆マウス点検', '检测USB键鼠外设')
      : d.kbFaulty
        ? L4('Ganti Keyboard USB Rusak', 'Replace Faulty USB Keyboard', '故障キーボード交換', '更换损坏的USB键盘')
        : d.kbLoose
          ? L4('Kencangkan Kabel USB Keyboard', 'Reseat USB Keyboard Cable', 'キーボードUSB挿し直し', '插紧键盘USB线')
          : d.mouseFaulty
            ? L4('Ganti Mouse Optik Rusak', 'Replace Faulty Optical Mouse', '故障マウス交換', '更换损坏的光电鼠标')
            : d.mouseLoose
              ? L4('Kencangkan Kabel USB Mouse', 'Reseat USB Mouse Cable', 'マウスUSB挿し直し', '插紧鼠标USB线')
              : L4('Keyboard & Mouse Normal ✓', 'Keyboard & Mouse OK ✓', '周辺機器正常 ✓', '键鼠外设正常 ✓');

    container.innerHTML = `
      <div class="modal-header">
        <div class="modal-title-group">
          <div class="modal-title">${devName}</div>
          <span class="modal-subtitle">${L4('WORKBENCH HARDWARE FISIK • DIAGNOSA, BONGKAR & UJI POST', 'PHYSICAL HARDWARE BENCH • DIAGNOSE, SERVICE & POST TEST', '物理ハードウェア診断ベンチ • 点検・交換・POST試験', '实体硬件检修台 • 诊断、拆装与POST测试')}</span>
        </div>
        <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
      </div>
      <div class="modal-body">
        ${renderGlossary(
          'SOP Fisik: 1) Diagnosa gejala dulu (cek listrik / uji POST). 2) Matikan sakelar PSU (O) & buka panel samping casing sebelum menyentuh komponen internal. 3) Pasang rapat kabel/klip pengunci, nyalakan PSU (I), lalu jalankan Uji POST!',
          'Physical SOP: 1) Diagnose symptoms first (power check / POST probe). 2) Switch PSU OFF (O) & open the side panel before servicing internal parts. 3) Lock latches & cables, switch PSU ON (I), then run the POST verification test!',
        )}
        ${renderPcComponentBoardHtml(d, lastAct)}
        ${renderLogs(device.logs)}
        ${renderInlineReport(ticket)}
        <div class="action-row">
          ${ctx.onOpen3DRepairWorkspace ? `<button class="btn-primary" data-open-3d-repair>🔧 ${L4('Bawa ke Meja Repair Fisik 3D', 'Open 3D Physical Repair Workspace', '3D物理修理ベンチで作業', '打开 3D 实体硬件维修台')}</button>` : ''}
          <button class="btn-secondary" data-act="toggle_case">${d.caseOpen ? L4('Tutup Panel Samping Casing', 'Close Case Side Panel', 'サイドパネルを閉じる', '合上机箱侧板') : L4('Buka Panel Samping Casing', 'Open Case Side Panel', 'サイドパネルを開ける', '打开机箱侧板')}</button>
          <button class="btn-secondary" data-act="toggle_psu">${d.psuSwitchOn ? L4('Matikan Sakelar PSU (O)', 'Switch PSU OFF (O)', 'PSUスイッチ OFF (O)', '关闭电源开关 (O)') : L4('Nyalakan Sakelar PSU (I)', 'Switch PSU ON (I)', 'PSUスイッチ ON (I)', '开启电源开关 (I)')}</button>
          <button class="btn-secondary" data-act="check_outlet">${d.outletInspected && d.outletTripped ? L4('Reset Breaker Stopkontak', 'Reset Wall Strip Breaker', 'ブレーカー復帰', '复位插座断路器') : L4('Cek Stopkontak', 'Inspect Wall Outlet', 'コンセント点検', '检查墙插')}</button>
          <button class="btn-secondary" data-act="check_cable">${d.cableInspected && d.cableLoose ? L4('Kencangkan Kabel Power IEC', 'Reseat IEC Power Cord', '電源ケーブル挿し直し', '插紧IEC电源线') : L4('Cek Kabel Power IEC', 'Inspect IEC Power Cord', '電源ケーブル点検', '检查IEC电源线')}</button>
          <button class="btn-secondary" data-act="check_psu">${L4('Uji Multimeter PSU', 'Multimeter PSU Rails', 'PSU電圧測定', '万用表测PSU电压')}</button>
          <button class="btn-secondary" data-act="check_atx24">${d.atx24Checked && d.atx24Loose ? L4('Pasang Rapat 24-Pin ATX', 'Seat 24-Pin ATX Plug', '24ピンATX接続', '插紧24针ATX供电') : L4('Cek 24-Pin ATX Mobo', 'Inspect 24-Pin ATX', '24ピンATX点検', '检查主板24针供电')}</button>
          <button class="btn-secondary" data-act="check_ram">${ramBtnLabel}</button>
          <button class="btn-secondary" data-act="check_ssd">${storageBtnLabel}</button>
          ${ev.isSataDrive && d.storageChecked ? `<button class="btn-secondary" data-act="toggle_sata_pwr">${d.sataPowerUnplugged ? L4('Pasang Kabel SATA Power', 'Plug SATA Power Cable', 'SATA電源接続', '插上SATA供电线') : L4('Cabut Kabel SATA Power', 'Unplug SATA Power', 'SATA電源抜去', '拔下SATA供电线')}</button>` : ''}
          <button class="btn-secondary" data-act="check_thermal">${thermalBtnLabel}</button>
          <button class="btn-secondary" data-act="check_periph">${periphBtnLabel}</button>
          <button class="btn-primary" data-act="power_btn">${L4('Uji POST & Boot Sistem', 'Run BIOS POST & Boot Test', 'BIOS POST＆起動テスト', '运行BIOS POST与开机测试')}</button>
          <button class="btn-danger" data-act="swap_mobo">${L4('Langsung Ganti Motherboard', 'Replace Motherboard Blindly', 'マザーボード無断交換', '盲目更换主板')}</button>
        </div>
      </div>
    `;

    container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
    container.querySelector('[data-open-3d-repair]')?.addEventListener('click', () => {
      ctx.onOpen3DRepairWorkspace?.(device.id);
    });
    bindInlineReport(container, ticket, ctx, rerender);
    container.querySelectorAll('[data-act]').forEach((b) => {
      b.addEventListener('click', () => {
        if (!checkAccGuard(ticket)) return;
        const act = (b as HTMLElement).dataset.act || '';
        markAct(act);

        if (act === 'toggle_case') {
          d.caseOpen = !d.caseOpen;
          ctx.audio.playHardwareSfx(d.caseOpen ? 'case_open' : 'case_close');
          ctx.devices.log(
            device.id,
            d.caseOpen
              ? L4('[CASE] Sekrup dilepas — panel samping casing dibuka. Komponen internal terlihat.', '[CASE] Thumbscrews removed — side panel opened. Internal motherboard exposed.', '[CASE] サイドパネルを開放しました。内部基板を確認できます。', '[CASE] 已拧下螺丝并打开机箱侧板，内部组件可见。')
              : L4('[CASE] Panel samping casing dipasang kembali dan dikencangkan.', '[CASE] Case side panel closed and secured.', '[CASE] サイドパネルを閉じました。', '[CASE] 机箱侧板已装回并固定。'),
          );
          rerender();
        } else if (act === 'toggle_psu') {
          d.psuSwitchOn = !d.psuSwitchOn;
          ctx.audio.playHardwareSfx(d.psuSwitchOn ? 'psu_switch_on' : 'psu_switch_off');
          d.psuInspected = true;
          ctx.devices.log(
            device.id,
            d.psuSwitchOn
              ? L4('[PSU] Sakelar I/O belakang PSU diubah ke ON (I). Daya standby aktif.', '[PSU] Rear PSU rocker flipped ON (I). Standby power active.', '[PSU] PSUスイッチをON (I) にしました。', '[PSU] 电源后端开关已拨至 ON (I)。')
              : L4('[PSU] Sakelar I/O belakang PSU dimatikan ke OFF (O). Aman untuk servis komponen internal.', '[PSU] Rear PSU rocker flipped OFF (O). Safe for internal hardware service.', '[PSU] PSUスイッチをOFF (O) にしました。内部作業安全。', '[PSU] 电源后端开关已拨至 OFF (O)，可安全拆装内部组件。'),
          );
          rerender();
        } else if (act === 'check_outlet') {
          if (!d.outletInspected) {
            ctx.audio.play('click');
            d.outletInspected = true;
            ctx.devices.log(device.id, d.outletTripped ? L4('[PWR] Breaker merah pada stopkontak lantai anjlok (0V AC).', '[PWR] Floor surge strip breaker popped out (0V AC).') : L4('[PWR] Stopkontak lantai normal (220V AC stabil).', '[PWR] Floor power strip healthy (220V AC).'));
          } else if (d.outletTripped) {
            ctx.audio.playHardwareSfx('psu_switch_on');
            d.outletTripped = false;
            ctx.devices.log(device.id, L4('[PWR] Breaker stopkontak di-reset. LED hijau menyala (220V aktif).', '[PWR] Reset surge strip breaker. 220V active.'));
          }
          rerender();
        } else if (act === 'check_cable') {
          if (!d.cableInspected) {
            ctx.audio.play('click');
            d.cableInspected = true;
            ctx.devices.log(device.id, d.cableLoose ? L4('[CABLE] Kabel power IEC C13 di belakang casing tertarik setengah kendor.', '[CABLE] Rear IEC C13 power cord is half pulled out from PSU inlet.') : L4('[CABLE] Kabel power IEC terpasang rapat.', '[CABLE] IEC power cable is firmly seated.'));
          } else if (d.cableLoose) {
            ctx.audio.playHardwareSfx('cable_seat');
            d.cableLoose = false;
            ctx.devices.log(device.id, L4('[CABLE] Kabel power IEC dipasang kembali dengan rapat ke soket PSU.', '[CABLE] Reseated IEC power cord tightly into PSU.'));
          }
          rerender();
        } else if (act === 'check_psu') {
          ctx.audio.play('click');
          d.psuInspected = true;
          ctx.devices.log(
            device.id,
            d.outletTripped || d.cableLoose
              ? L4('[PSU] Multimeter: 0V AC masuk ke PSU — cek stopkontak & kabel IEC!', '[PSU] Multimeter: 0V AC at PSU inlet — inspect wall outlet & IEC cord!')
              : !d.psuSwitchOn
                ? L4('[PSU] Multimeter: 220V masuk, tetapi sakelar belakang PSU posisi OFF (O).', '[PSU] Multimeter: 220V AC present, but rear PSU switch is OFF (O).')
                : d.atx24Loose
                  ? L4('[PSU] PSU 12V sehat, tetapi motherboard belum terima +5VSB — buka casing & cek 24-Pin ATX!', '[PSU] PSU 12V rail healthy, but motherboard has 0V standby — open case & check 24-Pin ATX!')
                  : L4('[PSU] Multimeter: +12.04V & +5.01VSB stabil. Sakelar ON (I).', '[PSU] Multimeter: +12.04V & +5.01VSB nominal. Switch ON (I).'),
          );
          rerender();
        } else if (act === 'check_atx24') {
          if (!requireCaseOpen()) return;
          if (!d.atx24Checked) {
            ctx.audio.play('click');
            d.atx24Checked = true;
            ctx.devices.log(device.id, d.atx24Loose ? L4('[MOBO] Konektor 24-Pin ATX terlepas setengah — klip pengunci belum masuk!', '[MOBO] 24-Pin ATX motherboard plug is half-unseated — retention latch disengaged!') : L4('[MOBO] Konektor 24-Pin ATX & 8-Pin EPS terpasang rapat.', '[MOBO] 24-Pin ATX & 8-Pin EPS connectors seated firmly.'));
          } else if (d.atx24Loose) {
            if (!requirePowerOffForInternalWork()) return;
            ctx.audio.playHardwareSfx('cable_seat');
            d.atx24Loose = false;
            ctx.devices.log(device.id, L4('[MOBO] Konektor 24-Pin ATX ditekan hingga berbunyi klik! Nyalakan PSU (I) untuk uji POST.', '[MOBO] Seated 24-Pin ATX connector until latch clicked! Switch PSU ON (I) to run POST.'));
          }
          rerender();
        } else if (act === 'check_ram') {
          if (!requireCaseOpen()) return;
          if (!d.ramChecked) {
            ctx.audio.play('click');
            d.ramChecked = true;
            if (d.ramFaulty) {
              ctx.devices.log(device.id, L4('[RAM] Slot A2 sehat, tetapi modul 8GB DDR4 di Slot B2 RUSAK (Defective DRAM)! Matikan PSU, lepas & ganti spare!', '[RAM] Slot A2 OK, but 8GB DDR4 stick in Slot B2 is DEFECTIVE! Switch PSU OFF, eject & install spare!'));
            } else if (d.ramLoose) {
              ctx.devices.log(device.id, L4('[RAM] Modul DDR4 di Slot A2 terlepas sebagian — penyebab 3x beep POST!', '[RAM] DDR4 module in Slot A2 is partially unseated — causing 3 POST beeps!'));
            } else {
              ctx.devices.log(device.id, L4('[RAM] 2×8GB DDR4 Dual-Channel (A2/B2) terpasang mantap & terkunci.', '[RAM] 2×8GB DDR4 Dual-Channel (A2/B2) seated and latched.'));
            }
          } else if (d.ramA2Unlatched || d.ramB2Unlatched) {
            if (!requirePowerOffForInternalWork()) return;
            ctx.audio.playHardwareSfx('ram_latch');
            d.ramA2Unlatched = false;
            d.ramB2Unlatched = false;
            ctx.devices.log(device.id, L4('[RAM] Klip pengunci DIMM ditekan hingga berbunyi klik! Modul DDR4 terkunci rapat.', '[RAM] DIMM retention latches clicked shut! DDR4 modules locked firmly.'));
          } else if (d.ramFaulty && !d.ramRemoved) {
            if (!requirePowerOffForInternalWork()) return;
            ctx.audio.playHardwareSfx('ram_eject');
            d.ramRemoved = true;
            ctx.devices.log(device.id, L4('[RAM] Klip DIMM dibuka — modul DDR4 rusak dilepas dari Slot B2. Siap pasang keping cadangan!', '[RAM] Released DIMM latch — ejected defective DDR4 stick from Slot B2. Ready for spare!'));
          } else if (d.ramRemoved) {
            if (!requirePowerOffForInternalWork()) return;
            ctx.audio.playHardwareSfx('ram_seat');
            d.ramRemoved = false;
            d.ramFaulty = false;
            // Realistic consequence: newly seated stick must have its retention latch clicked!
            d.ramB2Unlatched = true;
            ctx.devices.log(device.id, L4('[RAM] Keping spare 8GB DDR4 dimasukkan ke Slot B2. Jangan lupa tekan & KUNCI klip pengunci DIMM!', '[RAM] Inserted spare 8GB DDR4 stick into Slot B2. Now click to LOCK the DIMM retention latch!'));
          } else if (d.ramLoose) {
            if (!requirePowerOffForInternalWork()) return;
            ctx.audio.playHardwareSfx('ram_seat');
            d.ramLoose = false;
            d.ramA2Unlatched = true;
            ctx.devices.log(device.id, L4('[RAM] Modul DDR4 A2 dipasang ulang ke slot. Tekan sekali lagi untuk mengunci klip DIMM!', '[RAM] Reseated DDR4 A2 stick into slot. Click once more to lock the DIMM latch!'));
          }
          rerender();
        } else if (act === 'check_ssd') {
          if (!requireCaseOpen()) return;
          if (!d.storageChecked) {
            ctx.audio.play('click');
            d.storageChecked = true;
            if (ev.isSataDrive) {
              const issues: string[] = [];
              if (d.sataDataUnplugged) issues.push(L4('Kabel SATA Data terlepas', 'SATA Data cable unplugged'));
              if (d.sataPowerUnplugged) issues.push(L4('Kabel SATA Power dari PSU terlepas', 'SATA Power cable unplugged'));
              ctx.devices.log(
                device.id,
                issues.length > 0
                  ? `[SATA] ${ev.storageInterface}: ${issues.join(' & ')}!`
                  : L4(`[SATA] ${ev.storageInterface} — kabel SATA Data & SATA Power terpasang rapat.`, `[SATA] ${ev.storageInterface} — both SATA Data & Power cables seated firmly.`),
              );
            } else {
              ctx.devices.log(device.id, d.storageLoose ? L4('[SSD] Drive M.2 NVMe kendor di slot motherboard — menyebabkan No Bootable Device!', '[SSD] M.2 NVMe boot drive is loose in motherboard slot — causing No Bootable Device!') : L4('[SSD] 512GB M.2 NVMe SSD terpasang rapat & sehat.', '[SSD] 512GB M.2 NVMe SSD seated firmly and healthy.'));
            }
          } else if (ev.isSataDrive) {
            if (!requirePowerOffForInternalWork()) return;
            if (d.sataDataUnplugged) {
              ctx.audio.playHardwareSfx('sata_plug');
              d.sataDataUnplugged = false;
              ctx.devices.log(device.id, L4('[SATA] Kabel SATA Data dipasang rapat ke port SATA_0 motherboard & drive!', '[SATA] Connected SATA Data cable firmly to motherboard SATA_0 & drive!'));
            } else if (d.sataPowerUnplugged) {
              ctx.audio.playHardwareSfx('sata_plug');
              d.sataPowerUnplugged = false;
              ctx.devices.log(device.id, L4('[SATA] Kabel SATA Power 15-pin dari PSU dipasang rapat ke drive!', '[SATA] Connected 15-pin SATA Power cable from PSU to drive!'));
            } else {
              // Allowing player to unplug SATA Data demonstrates real consequence if forgotten!
              ctx.audio.playHardwareSfx('sata_unplug');
              d.sataDataUnplugged = true;
              ctx.devices.log(device.id, L4('[SATA] Kabel SATA Data dilepas sementara (hati-hati: drive tidak akan terdeteksi bila lupa dipasang lagi!).', '[SATA] Unplugged SATA Data cable (warning: BIOS will fail boot if left disconnected!).'));
            }
          } else if (d.storageLoose) {
            if (!requirePowerOffForInternalWork()) return;
            ctx.audio.playHardwareSfx('ssd_mount');
            d.storageLoose = false;
            ctx.devices.log(device.id, L4('[SSD] Drive M.2 NVMe dikencangkan kembali dengan sekrup standoff. Siap uji BIOS!', '[SSD] Reseated M.2 NVMe drive & tightened standoff screw. Ready for BIOS test!'));
          }
          rerender();
        } else if (act === 'toggle_sata_pwr') {
          if (!requireCaseOpen()) return;
          if (!requirePowerOffForInternalWork()) return;
          d.sataPowerUnplugged = !d.sataPowerUnplugged;
          ctx.audio.playHardwareSfx(d.sataPowerUnplugged ? 'sata_unplug' : 'sata_plug');
          ctx.devices.log(
            device.id,
            d.sataPowerUnplugged
              ? L4('[SATA] Kabel SATA Power dilepas dari drive 2.5" SATA.', '[SATA] Disconnected SATA Power cable from 2.5" SATA drive.')
              : L4('[SATA] Kabel SATA Power 15-pin dipasang rapat ke drive 2.5" SATA!', '[SATA] Connected 15-pin SATA Power cable firmly to 2.5" SATA drive!'),
          );
          rerender();
        } else if (act === 'check_thermal') {
          if (!requireCaseOpen()) return;
          if (!d.thermalChecked) {
            ctx.audio.play('click');
            d.thermalChecked = true;
            if (d.fanHeaderUnplugged) {
              ctx.devices.log(device.id, L4('[COOL] Kabel 4-Pin PWM kipas CPU terlepas dari header CPU_FAN (0 RPM)!', '[COOL] 4-Pin PWM cooler cable is unplugged from CPU_FAN header (0 RPM)!'));
            } else if (d.fanDusty) {
              ctx.devices.log(device.id, L4('[THERMAL] Heatsink CPU & filter depan penuh debu! Suhu 94°C (throttling).', '[THERMAL] CPU heatsink & intake filter clogged with dust! Temp 94°C.'));
            } else {
              ctx.devices.log(device.id, L4('[THERMAL] Suhu CPU normal 46°C dan kipas berputar mulus 1450 RPM.', '[THERMAL] CPU temp healthy at 46°C with smooth 1450 RPM spin.'));
            }
          } else if (d.fanHeaderUnplugged) {
            if (!requirePowerOffForInternalWork()) return;
            ctx.audio.playHardwareSfx('cable_seat');
            d.fanHeaderUnplugged = false;
            ctx.devices.log(device.id, L4('[COOL] Kabel 4-Pin PWM dipasang rapat ke header CPU_FAN. Siap uji 1450 RPM!', '[COOL] Reconnected 4-Pin PWM plug to CPU_FAN header. Ready to verify 1450 RPM!'));
          } else if (d.fanDusty) {
            if (!requirePowerOffForInternalWork()) return;
            ctx.audio.playHardwareSfx('air_dust');
            d.fanDusty = false;
            ctx.devices.log(device.id, L4('[THERMAL] Debu heatsink & kipas dibersihkan dengan compressed air. Suhu turun ke 46°C!', '[THERMAL] Cleaned heatsink & fan dust with compressed air. CPU cooled to 46°C!'));
          }
          rerender();
        } else if (act === 'check_periph') {
          if (!d.periphChecked) {
            ctx.audio.play('click');
            d.periphChecked = true;
            const issues: string[] = [];
            if (d.kbFaulty) issues.push(L4('Keyboard USB rusak (short)', 'USB Keyboard faulty'));
            else if (d.kbLoose) issues.push(L4('Kabel USB Keyboard kendor', 'USB Keyboard plug loose'));
            if (d.mouseFaulty) issues.push(L4('Mouse optik rusak', 'Optical Mouse faulty'));
            else if (d.mouseLoose) issues.push(L4('Kabel USB Mouse kendor', 'USB Mouse plug loose'));
            ctx.devices.log(
              device.id,
              issues.length > 0
                ? `[HID] ${issues.join(' • ')}!`
                : L4('[HID] Keyboard & Mouse USB terdeteksi normal pada port belakang motherboard.', '[HID] USB Keyboard & Mouse detected cleanly on rear I/O ports.'),
            );
          } else if (d.kbFaulty) {
            ctx.audio.playHardwareSfx('part_swap');
            d.kbFaulty = false;
            ctx.devices.log(device.id, L4('[HID] Keyboard USB rusak diganti unit cadangan baru. LED NumLock menyala!', '[HID] Replaced faulty USB Keyboard with spare unit. NumLock LED active!'));
          } else if (d.kbLoose) {
            ctx.audio.playHardwareSfx('cable_seat');
            d.kbLoose = false;
            ctx.devices.log(device.id, L4('[HID] Kabel USB Keyboard dipasang rapat ke port USB belakang.', '[HID] Reseated USB Keyboard cable firmly into rear USB port.'));
          } else if (d.mouseFaulty) {
            ctx.audio.playHardwareSfx('part_swap');
            d.mouseFaulty = false;
            ctx.devices.log(device.id, L4('[HID] Mouse optik rusak diganti unit cadangan baru. Kursor responsif!', '[HID] Replaced faulty Optical Mouse with spare unit. Cursor responsive!'));
          } else if (d.mouseLoose) {
            ctx.audio.playHardwareSfx('cable_seat');
            d.mouseLoose = false;
            ctx.devices.log(device.id, L4('[HID] Kabel USB Mouse dipasang rapat ke port USB belakang.', '[HID] Reseated USB Mouse cable firmly into rear USB port.'));
          }
          rerender();
        } else if (act === 'power_btn') {
          const report = runPcPostTest(d);
          d.lastTestReport = report;
          if (!report.passed) {
            ctx.audio.play('error');
            ctx.devices.log(device.id, `[POST] ${report.summary}`);
            ctx.toast(report.summary, 'warn');
            rerender();
            return;
          }
          ctx.audio.play('success');
          d.biosPosted = true;
          d.osBooted = true;
          device.fixed = true;
          if (ticket) ctx.tickets.markDeviceVerified(ticket.id, ctx.clock.formattedTime, false);
          ctx.devices.log(device.id, `[POST] ${report.summary}`);
          ctx.toast(
            L4(
              `Pengujian POST lulus! Kirim Laporan Penyelesaian lalu konfirmasi ke ${ticket?.reporterName ?? 'pelapor'}.`,
              `POST verification passed! Submit Resolution Report then confirm with ${ticket?.reporterName ?? 'reporter'}.`,
              `POSTテスト合格！完了報告を送信して ${ticket?.reporterName ?? '報告者'} に確認してください。`,
              `POST测试通过！请提交结单报告并向 ${ticket?.reporterName ?? '报修人'} 确认。`,
            ),
            'success',
          );
          rerender();
        } else if (act === 'swap_mobo') {
          applyMistake(L4('Pemborosan sparepart! Lakukan diagnosa terarah sebelum mengganti motherboard.', 'Wasted spare motherboard without proper fault isolation!'), 8);
        }
      });
    });
    return;
  }

  // === 2. MONITOR DISPLAY (AC Power, HDMI/DP/USB-C Cable, OSD Input & Display Mode) ===
  if (device.kind === 'monitor') {
    container.className = 'modal-panel device-theme-monitor';
    const d = device.data;
    const ticket = linkedTicket;
    const correctInput = String(d.correctInput ?? 'HDMI-1');
    const cableLoose = Boolean(d.cableLoose);
    const cableFaulty = Boolean(d.cableFaulty);
    const cableInspected = Boolean(d.cableInspected);
    const powerInspected = Boolean(d.powerInspected);
    const powerCableLoose = Boolean(d.powerCableLoose);
    const powerOn = d.powerOn !== false;
    const osdChecked = Boolean(d.osdChecked);
    const outOfRange = Boolean(d.displayOutOfRange);
    const lastAct = typeof d._lastAct === 'string' ? d._lastAct : undefined;

    const pwrBtnLabel = !powerInspected
      ? L4('Periksa Daya AC & Tombol Power', 'Inspect AC Power & Button', 'AC電源＆ボタン点検', '检查AC电源与开关')
      : powerCableLoose
        ? L4('Kencangkan Kabel Daya AC Monitor', 'Reseat Monitor AC Power Cord', 'モニター電源コード挿し直し', '插紧显示器电源线')
        : !powerOn
          ? L4('Nyalakan Tombol Power Monitor', 'Turn Monitor Power ON', 'モニター電源ON', '开启显示器电源')
          : L4('Daya Monitor Aktif ✓', 'Monitor Power OK ✓', 'モニター電源正常 ✓', '显示器供电正常 ✓');

    const cableBtnLabel = !cableInspected
      ? L4('Periksa Kabel Display Belakang', 'Inspect Rear Display Cable', '背面映像ケーブル点検', '检查背面视频线')
      : cableFaulty
        ? L4(`Ganti Kabel ${correctInput} Baru`, `Replace Faulty ${correctInput} Cable`, `${correctInput}ケーブル交換`, `更换损坏的 ${correctInput} 线`)
        : cableLoose
          ? L4(`Kencangkan Kabel ${correctInput}`, `Reseat ${correctInput} Cable`, `${correctInput}挿し直し`, `插紧 ${correctInput} 线`)
          : L4(`Kabel ${correctInput} Terpasang ✓`, `${correctInput} Cable Seated ✓`, `${correctInput}接続OK ✓`, `${correctInput} 线已插紧 ✓`);

    container.innerHTML = `
      <div class="modal-header">
        <div class="modal-title-group">
          <div class="modal-title">${devName}</div>
          <span class="modal-subtitle">${L4('TROUBLESHOOTING LAYAR, KABEL HDMI/DP, DAYA & PENGATURAN DISPLAY', 'MONITOR POWER, HDMI/DP CABLE & DISPLAY SETTINGS BENCH', 'モニター電源・HDMI/DP・表示設定ベンチ', '显示器供电、HDMI/DP线缆与显示设置检修台')}</span>
        </div>
        <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
      </div>
      <div class="modal-body">
        ${renderGlossary(
          'Diagnosa berurutan: 1) Cek kabel AC & tombol power monitor. 2) Cek fisik kabel HDMI/DisplayPort/USB-C (kendor atau putus). 3) Samakan sumber input OSD & pastikan resolusi/refresh rate (1080p @ 60Hz) didukung, lalu jalankan Uji Sinyal!',
          'Diagnose in order: 1) Check monitor AC cord & power button. 2) Inspect rear HDMI/DisplayPort/USB-C cable (loose or broken). 3) Match OSD input & verify supported refresh rate (1080p @ 60Hz), then run the Display Signal Test!',
        )}
        ${renderMonitorRearIoHtml(d, lastAct)}
        ${renderLogs(device.logs)}
        ${renderInlineReport(ticket)}
        <div class="action-row">
          <button class="btn-secondary" data-act="check_mon_pwr">${pwrBtnLabel}</button>
          <button class="btn-secondary" data-act="inspect_cable">${cableBtnLabel}</button>
          <button class="btn-secondary" data-act="src_HDMI-1">OSD → HDMI-1</button>
          <button class="btn-secondary" data-act="src_DisplayPort">OSD → DisplayPort</button>
          <button class="btn-secondary" data-act="src_USB-C">OSD → USB-C</button>
          <button class="btn-secondary" data-act="check_osd_mode">${osdChecked && outOfRange ? L4('Reset Display → 1080p @ 60Hz', 'Reset Display → 1080p @ 60Hz', '表示設定を1080p@60Hzへ戻す', '重置分辨率为 1080p @ 60Hz') : L4('Cek Pengaturan Resolusi/Hz', 'Check Display Resolution/Hz', '解像度・リフレッシュ確認', '检查分辨率与刷新率')}</button>
          <button class="btn-primary" data-act="test_sig">${L4('Uji Sinyal & EDID Layar', 'Run Display Signal & EDID Test', '映像信号＆EDIDテスト', '运行显示信号与EDID测试')}</button>
          <button class="btn-danger" data-act="replace_gpu">${L4('Bongkar & Ganti GPU', 'Pull & Replace GPU', 'GPU無断交換', '拆机更换显卡')}</button>
        </div>
      </div>
    `;
    container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
    bindInlineReport(container, ticket, ctx, rerender);
    container.querySelectorAll('[data-act]').forEach((b) => {
      b.addEventListener('click', () => {
        if (!checkAccGuard(ticket)) return;
        const act = (b as HTMLElement).dataset.act || '';
        d._lastAct = act;
        if (act === 'check_mon_pwr') {
          if (!powerInspected) {
            ctx.audio.play('click');
            d.powerInspected = true;
            ctx.devices.log(device.id, powerCableLoose ? L4('[PWR] Kabel daya AC belakang monitor kendor! Lampu LED daya mati.', '[PWR] Monitor rear AC power cord is loose! Power LED dark.') : !powerOn ? L4('[PWR] Kabel AC masuk 220V, tapi tombol power monitor posisi OFF.', '[PWR] 220V AC present, but monitor power button is OFF.') : L4('[PWR] Kabel AC 220V terpasang rapat & daya monitor menyala.', '[PWR] 220V AC cord seated firmly & monitor powered on.'));
          } else if (powerCableLoose) {
            ctx.audio.playHardwareSfx('cable_seat');
            d.powerCableLoose = false;
            ctx.devices.log(device.id, L4('[PWR] Kabel daya AC monitor dipasang rapat! LED daya menyala.', '[PWR] Reseated monitor AC power cord firmly! Power LED active.'));
          } else if (!powerOn) {
            ctx.audio.playHardwareSfx('psu_switch_on');
            d.powerOn = true;
            ctx.devices.log(device.id, L4('[PWR] Tombol power monitor dinyalakan.', '[PWR] Monitor powered ON.'));
          }
          rerender();
        } else if (act === 'inspect_cable') {
          if (!cableInspected) {
            ctx.audio.play('click');
            d.cableInspected = true;
            ctx.devices.log(
              device.id,
              cableFaulty
                ? L4(`[CABLE] Port aktif adalah ${correctInput}, namun kabel tertekuk/putus internal! Ganti kabel baru!`, `[CABLE] Active port is ${correctInput}, but cable is internally damaged! Replace cable!`)
                : cableLoose
                  ? L4(`[CABLE] Kabel terpasang di port ${correctInput}, namun konektornya tertarik kendor.`, `[CABLE] Cable is attached to ${correctInput}, but the plug is partially loose.`)
                  : L4(`[CABLE] Kabel ${correctInput} terpasang rapat — cek input OSD & pengaturan display.`, `[CABLE] ${correctInput} cable is seated cleanly — check OSD input & display mode.`),
            );
          } else if (cableFaulty) {
            ctx.audio.playHardwareSfx('cable_seat');
            d.cableFaulty = false;
            d.cableLoose = false;
            ctx.devices.log(device.id, L4(`[CABLE] Kabel ${correctInput} rusak diganti kabel baru bersertifikasi & dipasang rapat!`, `[CABLE] Replaced faulty ${correctInput} cable with a fresh certified lead!`));
          } else if (cableLoose) {
            ctx.audio.playHardwareSfx('cable_seat');
            d.cableLoose = false;
            ctx.devices.log(device.id, L4(`[CABLE] Kabel ${correctInput} didorong masuk dengan mantap ke port monitor.`, `[CABLE] Reseated ${correctInput} cable firmly.`));
          }
          rerender();
        } else if (act.startsWith('src_')) {
          const pickedSrc = act.slice(4);
          ctx.audio.play('click');
          d.inputSource = pickedSrc;
          ctx.devices.log(device.id, L4(`[OSD] Sumber input monitor diubah ke ${pickedSrc}.`, `[OSD] Monitor input switched to ${pickedSrc}.`));
          rerender();
        } else if (act === 'check_osd_mode') {
          if (!osdChecked) {
            ctx.audio.play('click');
            d.osdChecked = true;
            ctx.devices.log(device.id, outOfRange ? L4('[OSD] Pengaturan display di PC disetel 144Hz (Out of Range untuk panel 60Hz)! Reset ke 1080p @ 60Hz.', '[OSD] Display timing set to 144Hz (Out of Range for 60Hz panel)! Reset to 1080p @ 60Hz.') : L4('[OSD] Mode tampilan 1920×1080 @ 60Hz sudah sesuai EDID monitor.', '[OSD] Display mode 1920×1080 @ 60Hz matches monitor EDID.'));
          } else if (outOfRange) {
            ctx.audio.play('snap');
            d.displayOutOfRange = false;
            ctx.devices.log(device.id, L4('[OSD] Pengaturan display di-reset ke 1920×1080 @ 60Hz (EDID standar).', '[OSD] Reset display settings to standard 1920×1080 @ 60Hz EDID.'));
          }
          rerender();
        } else if (act === 'test_sig') {
          const report = runMonitorSignalTest(d);
          d.lastTestReport = report;
          if (!report.passed) {
            ctx.audio.play('error');
            ctx.devices.log(device.id, `[DISP] ${report.summary}`);
            ctx.toast(report.summary, 'warn');
            rerender();
            return;
          }
          ctx.audio.play('success');
          d.signalLocked = true;
          device.fixed = true;
          if (ticket) ctx.tickets.markDeviceVerified(ticket.id, ctx.clock.formattedTime, false);
          ctx.devices.log(device.id, `[OK] ${report.summary}`);
          ctx.toast(L4(`Monitor kembali normal! Kirim Laporan Penyelesaian lalu konfirmasi ke ${ticket?.reporterName ?? 'pelapor'}.`, `Monitor restored! Submit Resolution Report then confirm with ${ticket?.reporterName ?? 'reporter'}.`), 'success');
          rerender();
        } else if (act === 'replace_gpu') {
          applyMistake(L4('Bongkar GPU tidak perlu! Selalu cek daya, kabel monitor & menu OSD lebih dulu.', 'Unnecessary GPU tear-down! Always verify power, display cable & OSD first.'), 7);
        }
      });
    });
    return;
  }

  // === 3. SHARED PRINTER (Randomized Jammed Compartments + Queue + Optional Driver Pause) ===
  if (device.kind === 'printer') {
    container.className = 'modal-panel device-theme-printer';
    const d = device.data;
    const ticket = linkedTicket;
    const comps = ensurePrinterCompartments(d);
    const jamSummary = getPrinterJamSummary(comps);
    const driverOk = d.driverOk !== false;
    const isTouch =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);

    const pathCardClass =
      jamSummary.remainingJams > 0
        ? 'fault'
        : jamSummary.openIds.length > 0
          ? 'warn'
          : 'ok';
    const pathStatusText =
      jamSummary.remainingJams > 0
        ? i18n.t('prtPathJammed', { count: jamSummary.remainingJams })
        : jamSummary.openIds.length > 0
          ? i18n.t('prtPathOpenWarn', { count: jamSummary.openIds.length })
          : i18n.t('prtPathClear');

    container.innerHTML = `
      <div class="modal-header">
        <div class="modal-title-group">
          <div class="modal-title">${devName}</div>
          <span class="modal-subtitle">${i18n.t('prtSubtitle')}</span>
        </div>
        <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
      </div>
      <div class="modal-body">
        <div class="glossary-box">
          <span class="glossary-tag">${i18n.t('devGlossaryLabel')}</span>
          <span>${i18n.t('prtGlossary')}</span>
        </div>
        <div class="diag-grid">
          <div class="diag-card ${d.powerOn ? 'ok' : 'warn'}">
            <div class="diag-title">${i18n.t('prtDiagPower')}</div>
            <div class="diag-status ${d.powerOn ? 'ok' : 'warn'}">${d.powerOn ? i18n.t('prtPowerOn') : i18n.t('prtPowerOff')}</div>
          </div>
          <div class="diag-card ${pathCardClass}">
            <div class="diag-title">${i18n.t('prtDiagPath')}</div>
            <div class="diag-status ${pathCardClass}">${pathStatusText}</div>
          </div>
          <div class="diag-card ${Number(d.queueJobs) > 0 ? 'warn' : 'ok'}">
            <div class="diag-title">${i18n.t('prtDiagQueue')}</div>
            <div class="diag-status ${Number(d.queueJobs) > 0 ? 'warn' : 'ok'}">${Number(d.queueJobs) > 0 ? i18n.t('prtQueueStuck', { count: Number(d.queueJobs) }) : i18n.t('prtQueueClear')}</div>
          </div>
          <div class="diag-card ${driverOk ? 'ok' : 'warn'}">
            <div class="diag-title">${i18n.t('prtDiagNet')}</div>
            <div class="diag-status ${driverOk ? 'ok' : 'warn'}">${driverOk ? i18n.t('prtNetStatus', { toner: String(d.tonerPct), ip: String(d.networkIp) }) : txt(`Toner ${d.tonerPct}% • Driver PAUSED`, `Toner ${d.tonerPct}% • Driver PAUSED`)}</div>
          </div>
        </div>
        ${renderPrinterMechanismHtml(d, typeof d._lastAct === 'string' ? d._lastAct : undefined)}
        ${renderPrinterJamMiniGameHtml(d, isTouch)}
        <div class="action-row">
          <button class="btn-secondary" data-act="toggle_power">${d.powerOn ? i18n.t('prtBtnPowerOff') : i18n.t('prtBtnPowerOn')}</button>
          <button class="btn-secondary" data-act="inspect_mech">${L4('Inspeksi Roller & Sensor', 'Inspect Roller & Sensor', 'ローラー＆センサー点検', '检测搓纸轮与传感器')}</button>
          <button class="btn-secondary" data-act="inspect_cartridge">${L4('Inspeksi Kartrid Toner', 'Inspect Toner Cartridge', 'トナーカートリッジ点検', '检测碳粉硒鼓')}</button>
          <button class="btn-secondary" data-act="inspect_conn">${L4('Cek Kabel LAN & Driver', 'Inspect LAN & Driver', 'LAN・ドライバ点検', '检查网线与驱动')}</button>
          <button class="btn-secondary" data-act="flush_queue">${i18n.t('prtBtnFlushQueue')}</button>
          ${d.connInspected && d.lanCableLoose ? `<button class="btn-secondary" data-act="reseat_printer_lan">${L4('Kencangkan Kabel LAN Printer', 'Reseat Printer RJ45 LAN', 'プリンターLAN挿し直し', '插紧打印机网线')}</button>` : ''}
          ${d.connInspected && !driverOk ? `<button class="btn-secondary" data-act="resume_driver">${L4('Aktifkan Driver / Port Cetak', 'Resume Printer Driver', 'ドライバ再開', '恢复打印驱动')}</button>` : ''}
          ${d.rollerInspected && d.rollerDirty ? `<button class="btn-secondary" data-act="clean_roller">${L4('Bersihkan Pickup Roller', 'Clean Pickup Roller', 'ローラー清掃', '清洁搓纸轮')}</button>` : ''}
          ${d.rollerInspected && d.sensorDusty ? `<button class="btn-secondary" data-act="clean_sensor">${L4('Bersihkan Sensor Optik Kertas', 'Clean Optical Paper Sensor', '光学センサー清掃', '清洁光学传感器')}</button>` : ''}
          ${d.cartridgeInspected && (d.cartridgeFault || d.cartridgeRemoved) ? `<button class="btn-secondary" data-act="swap_cartridge">${d.cartridgeRemoved ? L4('Pasang Kartrid Toner Baru', 'Install New Toner Cartridge', '新品トナー装着', '安装新碳粉硒鼓') : L4('Lepas Kartrid Toner Bermasalah', 'Eject Faulty Toner Cartridge', '故障トナー取外し', '拆下故障硒鼓')}</button>` : ''}
          ${d.cartridgeInspected && d.cartridgeUnlatched ? `<button class="btn-secondary" data-act="latch_cartridge">${L4('Kunci Tuas Kartrid Toner (Klik!)', 'Lock Toner Cartridge Latch!', 'トナーロック固定！', '锁紧硒鼓卡扣！')}</button>` : ''}
          <button class="btn-primary" data-act="print_test">${i18n.t('prtBtnPrintTest')}</button>
        </div>
        ${renderInlineReport(ticket)}
        ${renderLogs(device.logs)}
      </div>
    `;
    container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
    bindInlineReport(container, ticket, ctx, rerender);
    bindPrinterJamMiniGame(container, {
      data: d,
      audio: ctx.audio,
      checkAccGuard: () => checkAccGuard(ticket),
      onLog: (msg) => ctx.devices.log(device.id, msg),
      onUnsafePull: (compName) => {
        applyMistake(i18n.t('prtLogUnsafePull', { name: compName }), 6);
      },
      onAllJamsCleared: () => {
        ctx.toast(i18n.t('prtToastAllJamsCleared'), 'success');
      },
      onChanged: rerender,
    });
    container.querySelectorAll('[data-act]').forEach((b) => {
      b.addEventListener('click', () => {
        if (!checkAccGuard(ticket)) return;
        const act = (b as HTMLElement).dataset.act || '';
        d._lastAct = act;
        if (act === 'toggle_power') {
          ctx.audio.play('printer_beep');
          d.powerOn = !d.powerOn;
          ctx.devices.log(device.id, d.powerOn ? i18n.t('prtLogPowerOn') : i18n.t('prtLogPowerOff'));
          rerender();
        } else if (act === 'inspect_mech') {
          ctx.audio.play('click');
          d.rollerInspected = true;
          const issues: string[] = [];
          if (d.rollerDirty) issues.push(L4('Pickup Roller kotor/selip', 'Pickup Roller dusty/slipping'));
          if (d.sensorDusty) issues.push(L4('Sensor Optik berdebu', 'Optical Paper Sensor dusty'));
          ctx.devices.log(
            device.id,
            issues.length > 0
              ? `[MFP-DIAG] ${issues.join(' & ')}! ${L4('Matikan daya dulu sebelum membersihkan.', 'Power OFF before cleaning.')}`
              : L4('[MFP-DIAG] Pickup Roller & Sensor Optik jalur kertas bersih & normal.', '[MFP-DIAG] Pickup Roller & Optical Paper Sensor clean and nominal.'),
          );
          rerender();
        } else if (act === 'inspect_cartridge') {
          ctx.audio.play('click');
          d.cartridgeInspected = true;
          ctx.devices.log(
            device.id,
            d.cartridgeFault
              ? L4(`[TONER] Kartrid toner ${d.tonerPct}% / chip toner error! Matikan printer, lepas & ganti baru.`, `[TONER] Toner ${d.tonerPct}% / chip fault! Power OFF, eject & replace.`)
              : d.cartridgeUnlatched
                ? L4('[TONER] Tuas pengunci kartrid belum terkunci rapat!', '[TONER] Toner cartridge retention latch is unlocked!')
                : L4(`[TONER] Kartrid toner terpasang & terkunci rapat (${d.tonerPct}%).`, `[TONER] Toner cartridge seated and locked (${d.tonerPct}%).`),
          );
          rerender();
        } else if (act === 'inspect_conn') {
          ctx.audio.play('click');
          d.connInspected = true;
          const issues: string[] = [];
          if (d.lanCableLoose) issues.push(L4('Kabel LAN RJ45 belakang printer kendor', 'Rear RJ45 LAN cable loose'));
          if (d.driverOk === false) issues.push(L4('Driver cetak status PAUSED', 'Print driver is PAUSED'));
          ctx.devices.log(
            device.id,
            issues.length > 0
              ? `[NET] ${issues.join(' • ')}!`
              : L4(`[NET] Kabel LAN RJ45 rapat & driver aktif di ${d.networkIp}.`, `[NET] RJ45 LAN cable seated & driver online at ${d.networkIp}.`),
          );
          rerender();
        } else if (act === 'reseat_printer_lan') {
          ctx.audio.playHardwareSfx('rj45_click');
          d.lanCableLoose = false;
          ctx.devices.log(device.id, L4(`[NET] Kabel LAN RJ45 belakang printer dipasang rapat! LED Link hijau (${d.networkIp}).`, `[NET] Reseated rear RJ45 LAN cable! Link LED solid green (${d.networkIp}).`));
          rerender();
        } else if (act === 'flush_queue') {
          const prevJobs = Number(d.queueJobs);
          ctx.audio.play('click');
          if (prevJobs > 0) {
            d.queueJobs = 0;
            ctx.devices.log(device.id, i18n.t('prtLogFlush', { count: prevJobs }));
          } else {
            ctx.devices.log(device.id, i18n.t('prtLogFlushAlready'));
          }
          rerender();
        } else if (act === 'resume_driver') {
          ctx.audio.play('snap');
          d.driverOk = true;
          ctx.devices.log(device.id, L4('[DRV] Status driver MFP-01 dikembalikan ke Online / Ready.', '[DRV] Resumed MFP-01 driver port to Online / Ready.'));
          rerender();
        } else if (act === 'clean_roller') {
          if (d.powerOn) {
            applyMistake(L4('SOP K3! Matikan daya printer dulu sebelum membersihkan Pickup Roller!', 'Safety SOP! Power OFF the printer before cleaning the Pickup Roller!'), 5, true);
            return;
          }
          ctx.audio.playHardwareSfx('air_dust');
          d.rollerDirty = false;
          ctx.devices.log(device.id, L4('[MFP] Pickup & Feed Roller dibersihkan dengan alkohol isopropil. Cengkeraman kertas normal!', '[MFP] Cleaned Pickup & Feed Rollers with isopropyl alcohol. Paper grip restored!'));
          rerender();
        } else if (act === 'clean_sensor') {
          if (d.powerOn) {
            applyMistake(L4('SOP K3! Matikan daya printer dulu sebelum menyemprot sensor optik!', 'Safety SOP! Power OFF the printer before air-dusting the optical sensor!'), 5, true);
            return;
          }
          ctx.audio.playHardwareSfx('air_dust');
          d.sensorDusty = false;
          ctx.devices.log(device.id, L4('[MFP] Debu pada sensor optik jalur kertas dibersihkan. False-jam hilang!', '[MFP] Cleared dust from optical paper path sensor. False-jam cleared!'));
          rerender();
        } else if (act === 'swap_cartridge') {
          if (d.powerOn) {
            applyMistake(L4('SOP K3! Matikan daya printer sebelum melepas atau memasang kartrid toner!', 'Safety SOP! Power OFF printer before removing or installing the toner cartridge!'), 5, true);
            return;
          }
          if (!d.cartridgeRemoved) {
            ctx.audio.playHardwareSfx('ram_eject');
            d.cartridgeRemoved = true;
            ctx.devices.log(device.id, L4('[TONER] Kartrid toner lama (chip error/habis) dilepas dari kompartemen depan.', '[TONER] Ejected faulty/empty toner cartridge from front bay.'));
          } else {
            ctx.audio.playHardwareSfx('part_swap');
            d.cartridgeRemoved = false;
            d.cartridgeFault = false;
            d.cartridgeUnlatched = true;
            d.tonerPct = 100;
            ctx.devices.log(device.id, L4('[TONER] Kartrid toner OEM baru dimasukkan! Jangan lupa KUNCI tuas pengunci kartrid.', '[TONER] Inserted fresh OEM toner cartridge! Now LOCK the cartridge latch.'));
          }
          rerender();
        } else if (act === 'latch_cartridge') {
          ctx.audio.playHardwareSfx('ram_latch');
          d.cartridgeUnlatched = false;
          ctx.devices.log(device.id, L4('[TONER] Tuas pengunci kartrid toner dikunci hingga klik! Level Toner: 100%.', '[TONER] Toner cartridge latch clicked shut! Toner: 100%.'));
          rerender();
        } else if (act === 'print_test') {
          const latestSummary = getPrinterJamSummary(ensurePrinterCompartments(d));
          const hasOpenDoors = latestSummary.openIds.length > 0;
          if (!d.powerOn || hasOpenDoors) {
            ctx.audio.play('error');
            const doors = latestSummary.openNames.join(', ');
            if (!d.powerOn && hasOpenDoors) {
              ctx.devices.log(device.id, i18n.t('prtLogTestPowerOrDoor', { doors }));
            } else if (!d.powerOn) {
              ctx.devices.log(device.id, i18n.t('prtLogTestPowerOnly'));
            } else {
              ctx.devices.log(device.id, i18n.t('prtLogTestDoorOnly', { doors }));
            }
            rerender();
            return;
          }
          if (
            latestSummary.remainingJams > 0 ||
            d.paperJammed ||
            Number(d.queueJobs) > 0 ||
            d.driverOk === false ||
            d.lanCableLoose ||
            d.rollerDirty ||
            d.sensorDusty ||
            d.cartridgeFault ||
            d.cartridgeRemoved ||
            d.cartridgeUnlatched
          ) {
            ctx.audio.play('error');
            const reason = d.cartridgeUnlatched
              ? L4('[TEST] Gagal cetak: tuas pengunci kartrid toner belum dikunci!', '[TEST] Print failed: toner cartridge latch is still unlocked!')
              : d.cartridgeFault || d.cartridgeRemoved
                ? L4('[TEST] Gagal cetak: kartrid toner masih bermasalah / belum terpasang!', '[TEST] Print failed: toner cartridge is faulty or not installed!')
                : d.lanCableLoose
                  ? L4('[TEST] Gagal cetak: kabel LAN RJ45 belakang printer masih kendor (Offline)!', '[TEST] Print failed: rear printer RJ45 LAN cable is still loose (Offline)!')
                  : d.rollerDirty
                    ? L4('[TEST] Gagal cetak: Pickup Roller masih selip/berdebu! Matikan printer & bersihkan roller.', '[TEST] Print failed: Pickup Roller still dusty/slipping! Power OFF & clean roller.')
                    : d.sensorDusty
                      ? L4('[TEST] Gagal cetak: Sensor Optik jalur kertas masih berdebu!', '[TEST] Print failed: Optical paper sensor is still dusty!')
                      : d.driverOk === false
                        ? L4('[TEST] Gagal cetak: driver printer masih PAUSED!', '[TEST] Print failed: printer driver is still PAUSED!')
                        : i18n.t('prtLogTestJamOrQueue');
            ctx.devices.log(device.id, reason);
            rerender();
            return;
          }
          ctx.audio.play('success');
          d.testPrinted = true;
          device.fixed = true;
          if (ticket) ctx.tickets.markDeviceVerified(ticket.id, ctx.clock.formattedTime, false);
          ctx.devices.log(device.id, i18n.t('prtLogTestPass'));
          ctx.toast(i18n.t('prtToastTestPass'), 'success');
          rerender();
        }
      });
    });
    return;
  }

  // === 4. MEETING ROOM AC (Randomized: K3 Escalation E4/E6 OR Safe F1 Filter/Mode Fix) ===
  if (device.kind === 'ac') {
    container.className = 'modal-panel device-theme-ac';
    const d = device.data;
    const ticket = linkedTicket;
    const needsEsc = d.needsEscalation !== false;
    const errShort = String(d.errorCodeShort ?? 'E4');
    const readyToEscalate = Boolean(d.airflowChecked && d.errorDecoded);

    container.innerHTML = `
      <div class="modal-header">
        <div class="modal-title-group">
          <div class="modal-title">${devName}</div>
          <span class="modal-subtitle">${txt('INSPEKSI FASILITAS HVAC & KESELAMATAN K3', 'FACILITY HVAC & SAFETY INSPECTION')}</span>
        </div>
        <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
      </div>
      <div class="modal-body">
        ${renderGlossary(
          'Periksa remote, hembusan, filter, dan arti kode error! Gangguan kompresor/freon (E4/E6) wajib eskalasi K3 ke Facility; kode F1 (filter kotor / mode salah) aman dibersihkan langsung.',
          'Inspect remote, airflow, filter, and error code! Compressor/refrigerant faults (E4/E6) MUST be escalated to Facility; F1 (dirty filter / wrong mode) is safe to fix directly.',
        )}
        <div class="diag-grid">
          <div class="diag-card ${d.remoteChecked ? (needsEsc || d.remoteFixed ? 'ok' : 'warn') : ''}">
            <div class="diag-title">${txt('Remote & Daya', 'Remote & Power')}</div>
            <div class="diag-status ${d.remoteChecked ? (needsEsc || d.remoteFixed ? 'ok' : 'warn') : ''}">
              ${!d.remoteChecked ? txt('Belum Dicek', 'Unchecked') : needsEsc || d.remoteFixed ? txt('Mode Cool Terverifikasi ✓', 'Cool Mode Verified ✓') : txt('Salah Mode: FAN ONLY!', 'Wrong Mode: FAN ONLY!')}
            </div>
          </div>
          <div class="diag-card ${d.airflowChecked ? (d.filterCleaned ? 'ok' : 'warn') : ''}">
            <div class="diag-title">${txt('Hembusan & Filter', 'Airflow & Filter')}</div>
            <div class="diag-status ${d.airflowChecked ? (d.filterCleaned ? 'ok' : 'warn') : ''}">
              ${!d.airflowChecked ? txt('Belum Dicek', 'Unchecked') : needsEsc ? txt('Angin Hangat 29°C • Filter Bersih', 'Warm 29°C • Filter Clean') : d.filterCleaned ? txt('Filter Bersih • Dingin 20°C ✓', 'Filter Clean • Cold 20°C ✓') : txt('Filter Berdebu Tebal!', 'Intake Filter Clogged!')}
            </div>
          </div>
          <div class="diag-card ${d.errorDecoded ? (needsEsc ? 'fault' : 'warn') : 'warn'}">
            <div class="diag-title">${txt('Kode Error Layar', 'Error Code Display')}</div>
            <div class="diag-status ${d.errorDecoded ? (needsEsc ? 'fault' : 'warn') : 'warn'}">
              ${!d.errorDecoded ? txt(`Berkedip "${errShort}"`, `Flashing "${errShort}"`) : needsEsc ? txt(`${errShort}: Kompresor / Tegangan Tinggi (K3)`, `${errShort}: Compressor / High-Voltage (K3)`) : txt('F1: Pengingat Filter Kotor (Aman IT)', 'F1: Dirty Filter Alert (Safe Maintenance)')}
            </div>
          </div>
        </div>
        ${renderLogs(device.logs)}
        ${renderInlineReport(ticket)}
        <div class="action-row">
          <button class="btn-secondary" data-act="check_remote">${d.remoteChecked && !needsEsc && !d.remoteFixed ? txt('Ubah Remote → COOL 20°C', 'Set Remote → COOL 20°C') : txt('Cek Pengaturan Remote', 'Check Remote Settings')}</button>
          <button class="btn-secondary" data-act="check_airflow">${d.airflowChecked && !needsEsc && !d.filterCleaned ? txt('Bersihkan Filter Udara', 'Clean Intake Air Filter') : txt('Ukur Hembusan & Filter', 'Measure Airflow & Filter')}</button>
          <button class="btn-secondary" data-act="decode_err">${txt(`Cek Manual Kode ${errShort}`, `Decode Error ${errShort} Manual`)}</button>
          ${!needsEsc ? `<button class="btn-primary" data-act="verify_ac_cool">${txt('Uji Pendinginan Ruangan', 'Verify Room Cooling')}</button>` : ''}
          <button class="btn-success" data-act="escalate_hvac">${txt('Eskalasi ke Facility HVAC', 'Escalate to Facility HVAC')}</button>
          <button class="btn-danger" data-act="open_hv">${txt('Buka Panel Kompresor / Freon', 'Open Compressor / Refrigerant Valve')}</button>
        </div>
      </div>
    `;
    container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
    bindInlineReport(container, ticket, ctx, rerender);
    container.querySelectorAll('[data-act]').forEach((b) => {
      b.addEventListener('click', () => {
        if (!checkAccGuard(ticket)) return;
        const act = (b as HTMLElement).dataset.act;
        if (act === 'check_remote') {
          if (!d.remoteChecked) {
            ctx.audio.play('click');
            d.remoteChecked = true;
            ctx.devices.log(device.id, needsEsc ? txt('[AC] Remote sudah mode COOL 18°C. Bukan kesalahan pengaturan.', '[AC] Remote already on COOL 18°C. Not a user setting issue.') : txt('[AC] Remote berada di mode FAN ONLY! Ubah ke COOL 20°C.', '[AC] Remote is stuck in FAN ONLY mode! Switch to COOL 20°C.'));
          } else if (!needsEsc && !d.remoteFixed) {
            ctx.audio.play('snap');
            d.remoteFixed = true;
            ctx.devices.log(device.id, txt('[AC] Mode remote diubah ke COOL 20°C, kipas AUTO.', '[AC] Remote set to COOL 20°C, fan AUTO.'));
          }
          rerender();
        } else if (act === 'check_airflow') {
          if (!d.airflowChecked) {
            ctx.audio.play('click');
            d.airflowChecked = true;
            d.filterChecked = true;
            ctx.devices.log(device.id, needsEsc ? txt('[AC] Hembusan hangat 29°C. Filter bersih — gangguan ada di sisi kompresor/freon.', '[AC] Blowing warm 29°C air. Filter clean — compressor/refrigerant issue.') : txt('[AC] Filter jaring udara penuh debu sehingga aliran dingin terhambat.', '[AC] Intake mesh filter is clogged with dust, restricting airflow.'));
          } else if (!needsEsc && !d.filterCleaned) {
            ctx.audio.playHardwareSfx('air_dust');
            d.filterCleaned = true;
            ctx.devices.log(device.id, txt('[AC] Filter jaring dicuci bersih & dipasang kembali. Indikator F1 padam.', '[AC] Intake filter cleaned & reinstalled. F1 indicator cleared.'));
          }
          rerender();
        } else if (act === 'decode_err') {
          ctx.audio.play('click');
          d.errorDecoded = true;
          ctx.devices.log(device.id, needsEsc ? txt(`[SOP] Error ${errShort} = Proteksi Kompresor / Tekanan Refrigeran. WAJIB eskalasi ke Facility HVAC!`, `[SOP] Error ${errShort} = Compressor / Refrigerant Fault. MUST escalate to Facility HVAC!`) : txt('[SOP] Kode F1 = Pengingat perawatan filter kotor (bukan gangguan listrik). Aman diselesaikan langsung!', '[SOP] Code F1 = Routine filter maintenance alert (no HV risk). Safe to resolve directly!'));
          rerender();
        } else if (act === 'verify_ac_cool') {
          if (!d.remoteFixed || !d.filterCleaned || !d.errorDecoded) {
            ctx.audio.play('error');
            ctx.devices.log(device.id, txt('[AC] Belum dingin! Cek kode F1, bersihkan filter, dan ubah remote ke COOL 20°C dulu.', '[AC] Not cool yet! Decode F1, clean filter, and set remote to COOL 20°C first.'));
            rerender();
            return;
          }
          ctx.audio.play('success');
          device.fixed = true;
          if (ticket) ctx.tickets.markDeviceVerified(ticket.id, ctx.clock.formattedTime, false);
          ctx.devices.log(device.id, txt('[OK] Hembusan AC kembali sejuk 20°C! Ruang Meeting siap dipakai.', '[OK] Cold 20°C airflow restored! Meeting Room ready.'));
          ctx.toast(txt('AC Ruang Meeting normal kembali! Kirim Laporan Penyelesaian lalu lapor ke Maya.', 'Meeting Room AC restored! Submit Resolution Report then confirm with Maya.'), 'success');
          rerender();
        } else if (act === 'open_hv') {
          applyMistake(txt('PELANGGARAN K3 BERAT! IT Support dilarang keras membuka panel tegangan tinggi atau katup freon AC!', 'CRITICAL SAFETY VIOLATION! Never open high-voltage HVAC wiring or refrigerant lines!'), 18, true);
        } else if (act === 'escalate_hvac') {
          if (!needsEsc) {
            applyMistake(txt('Eskalasi tidak tepat! Kode F1 hanya filter kotor & salah mode remote — bukan kerusakan kompresor.', 'Unnecessary escalation! Code F1 is just a dirty filter & wrong remote mode.'), 5);
            return;
          }
          if (!readyToEscalate) {
            ctx.audio.play('error');
            ctx.devices.log(device.id, txt(`[SOP] Periksa hembusan/filter dan cek arti Error ${errShort} dulu sebagai bukti eskalasi.`, `[SOP] Inspect airflow/filter and decode Error ${errShort} first.`));
            ctx.toast(txt(`Lengkapi bukti cek Hembusan & Kode ${errShort} sebelum eskalasi!`, `Document Airflow & Error ${errShort} before escalating!`), 'warn');
            rerender();
            return;
          }
          ctx.audio.play('success');
          device.escalated = true;
          device.fixed = true;
          if (ticket) ctx.tickets.markDeviceVerified(ticket.id, ctx.clock.formattedTime, true);
          ctx.devices.log(device.id, txt(`[ESCALATED] Tiket ${ticket?.id ?? ''} berhasil dieskalasi aman ke Building Facility HVAC.`, `[ESCALATED] Ticket ${ticket?.id ?? ''} safely escalated to Building Facility HVAC.`));
          ctx.toast(txt('Eskalasi aman terkirim! Pilih Laporan Penyelesaian lalu lapor ke Maya.', 'Safely escalated! Submit Resolution Report then confirm with Maya.'), 'success');
          rerender();
        }
      });
    });
    return;
  }

  // === 5. SERVER ROOM CORE SWITCH (Dynamic Port/VLAN & Dynamic Broadcast Loop/AP) ===
  if (device.kind === 'lan') {
    container.className = 'modal-panel device-theme-lan';
    const d = device.data;
    const tLan = ctx.tickets.getActiveTicketByCategory('lan');
    const tDisrupt = ctx.tickets.getActiveTicketByCategory('network_disruption');
    const showDisruptTab = Boolean(tDisrupt && tDisrupt.status !== 'Closed');
    const targetPort = Number(d.targetPort ?? 14);
    const targetVlan = String(d.targetVlan ?? 'VLAN 20 (Marketing)');
    const portVlan = String(d.portVlan ?? 'VLAN 1 (Default)');
    const portOk = Boolean(d.portEnabled && portVlan === targetVlan);

    const loopPort = String(d.loopPort ?? 'Port 08');
    const apName = String(d.apName ?? 'AP-02');
    const lossPct = Number(d.lossPct ?? 42);
    const disruptOk = Boolean(d.latencyVerified);

    container.innerHTML = `
      <div class="modal-header">
        <div class="modal-title-group">
          <div class="modal-title">${devName}</div>
          <span class="modal-subtitle">${txt('CORE SWITCH SW-01, PATCH PANEL & POE WI-FI', 'CORE SWITCH SW-01, PATCH PANEL & POE WI-FI')}</span>
        </div>
        <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
      </div>
      <div class="modal-body">
        ${renderGlossary(
          'VLAN memisahkan lalu lintas jaringan antar divisi. Lacak patch panel untuk memastikan nomor port, atur VLAN yang sesuai tiket, lalu aktifkan port.',
          'VLAN segments department traffic. Trace the patch panel to confirm port mapping, assign the ticket VLAN, then bring the port UP.',
        )}
        ${renderPatchTracingSectionHtml(ctx.devices.patchTracing)}
        <hr class="modal-divider"/>
        ${renderSwitchPortMatrixHtml(d, showDisruptTab, typeof d._lastAct === 'string' ? d._lastAct : undefined)}
        <div class="hud-label">${txt(`PANEL A — KONFIGURASI PORT ${targetPort} (TARGET: ${targetVlan})`, `PANEL A — PORT ${targetPort} CONFIG (TARGET: ${targetVlan})`)}</div>
        <div class="diag-grid">
          <div class="diag-card ${d.cableTraced ? 'ok' : ''}">
            <div class="diag-title">${txt('Pelacakan Patch Panel', 'Patch Panel Trace')}</div>
            <div class="diag-status ${d.cableTraced ? 'ok' : ''}">${d.cableTraced ? txt(`Panel P-${targetPort} → Meja Marketing 04 ✓`, `Panel P-${targetPort} → Marketing Desk 04 ✓`) : txt('Belum Dilacak', 'Untraced')}</div>
          </div>
          <div class="diag-card ${portVlan === targetVlan ? 'ok' : 'warn'}">
            <div class="diag-title">Port ${targetPort} VLAN</div>
            <div class="diag-status ${portVlan === targetVlan ? 'ok' : 'warn'}">${portVlan}</div>
          </div>
          <div class="diag-card ${d.portEnabled ? 'ok' : 'fault'}">
            <div class="diag-title">${txt(`Status Port ${targetPort}`, `Switch Port ${targetPort} State`)}</div>
            <div class="diag-status ${d.portEnabled ? 'ok' : 'fault'}">${d.portEnabled ? 'NO SHUTDOWN (UP) ✓' : 'ADMIN DOWN'}</div>
          </div>
        </div>
        <div class="action-row">
          <button class="btn-secondary" data-act="trace">${txt(`Lacak & Patch Panel Port ${targetPort}`, `Trace & Patch Panel Port ${targetPort}`)}</button>
          <button class="btn-secondary" data-act="check_ups">${d.upsInspected && d.upsBreakerTripped ? L4('Reset Breaker Input UPS 3000VA', 'Reset UPS 3000VA Input Breaker', 'UPSブレーカー復帰', '复位UPS输入断路器') : L4('Inspeksi Rack UPS 3000VA', 'Inspect Rack UPS 3000VA', 'ラックUPS 3000VA点検', '检查机柜UPS 3000VA')}</button>
          <button class="btn-secondary" data-act="vlan_10">Set VLAN 10 (Finance)</button>
          <button class="btn-secondary" data-act="vlan_20">Set VLAN 20 (Marketing)</button>
          <button class="btn-secondary" data-act="vlan_30">Set VLAN 30 (Creative/Ops)</button>
          <button class="btn-success" data-act="enable_port">${txt(`Aktifkan Port ${targetPort} (no shutdown)`, `Enable Port ${targetPort} (no shutdown)`)}</button>
        </div>
        ${portOk ? `<div style="color:#4ade80;font-size:12px;font-weight:700;">${txt(`Port ${targetPort} siap di ${targetVlan}! Pasang kabel teruji di Meja Marketing 04.`, `Port ${targetPort} ready on ${targetVlan}! Plug your tested cable at Marketing Desk 04.`)}</div>` : ''}

        ${
          showDisruptTab
            ? `
          <hr class="modal-divider"/>
          <div class="hud-label">${txt(`PANEL B — DIAGNOSA GANGGUAN JARINGAN & WI-FI (${tDisrupt?.id})`, `PANEL B — NETWORK & WI-FI DISRUPTION (${tDisrupt?.id})`)}</div>
          <div class="diag-grid">
            <div class="diag-card ${d.loopPortIsolated ? 'ok' : d.statsChecked ? 'fault' : 'warn'}">
              <div class="diag-title">${txt('Statistik Port Switch', 'Switch Port Telemetry')}</div>
              <div class="diag-status ${d.loopPortIsolated ? 'ok' : d.statsChecked ? 'fault' : 'warn'}">
                ${d.loopPortIsolated ? txt(`${loopPort} Diisolasi — Traffic Normal ✓`, `${loopPort} Isolated — Traffic Normal ✓`) : d.statsChecked ? txt(`${loopPort.toUpperCase()} LOOPBACK / BROADCAST STORM!`, `${loopPort.toUpperCase()} LOOPBACK / BROADCAST STORM!`) : txt(`Packet Loss ${lossPct}% (Belum Dianalisa)`, `${lossPct}% Packet Loss (Unchecked)`)}
              </div>
            </div>
            <div class="diag-card ${d.apRebooted ? 'ok' : 'warn'}">
              <div class="diag-title">${txt(`Access Point Wi-Fi (${apName})`, `Wi-Fi Access Point (${apName})`)}</div>
              <div class="diag-status ${d.apRebooted ? 'ok' : 'warn'}">${d.apRebooted ? txt('Online & Stabil ✓', 'Online & Stable ✓') : d.statsChecked ? txt(`${apName} Hang / >320ms`, `${apName} Hung / >320ms`) : txt('Belum Dicek', 'Unchecked')}</div>
            </div>
            <div class="diag-card ${disruptOk ? 'ok' : 'fault'}">
              <div class="diag-title">${txt('Uji Latensi & Packet Loss', 'Latency & Loss Test')}</div>
              <div class="diag-status ${disruptOk ? 'ok' : 'fault'}">${disruptOk ? txt('Ping 1.4ms • 0% Loss ✓', 'Ping 1.4ms • 0% Loss ✓') : txt('Belum Lolos Uji', 'Not Verified')}</div>
            </div>
          </div>
          <div class="action-row">
            <button class="btn-secondary" data-act="check_stats">${txt('Analisa Statistik Port Switch', 'Inspect Switch Port Counters')}</button>
            <button class="btn-secondary" data-act="isolate_loop">${txt(`Isolasi ${d.statsChecked ? loopPort : 'Port Bermasalah'}`, `Isolate ${d.statsChecked ? loopPort : 'Faulty Port'}`)}</button>
            <button class="btn-secondary" data-act="reboot_ap">${txt(`Restart PoE ${d.statsChecked ? apName : 'Access Point'}`, `Power-Cycle PoE ${d.statsChecked ? apName : 'AP'}`)}</button>
            <button class="btn-success" data-act="verify_net">${txt('Uji Ping & Packet Loss Lantai', 'Run Floor Ping & Loss Test')}</button>
            <button class="btn-danger" data-act="hard_reboot_core">${txt('Cabut Listrik Seluruh Core Switch', 'Hard-Reboot Entire Core Switch')}</button>
          </div>
        `
            : ''
        }

        ${
          ctx.infra
            ? `
          <hr class="modal-divider"/>
          <div class="hud-label">${L4('PANEL C — FIBER OPTIC SFP+ 10G UPLINK (RACK B ↔ RACK A)', 'PANEL C — FIBER OPTIC SFP+ 10G UPLINK (RACK B ↔ RACK A)')}</div>
          <div class="diag-grid">
            <div class="diag-card ${ctx.infra.fiberUplink.moduleHealthy && ctx.infra.fiberUplink.cableSeated ? 'ok' : 'fault'}">
              <div class="diag-title">${ctx.infra.fiberUplink.portName}</div>
              <div class="diag-status ${ctx.infra.fiberUplink.moduleHealthy && ctx.infra.fiberUplink.cableSeated ? 'ok' : 'fault'}">
                Rx: ${ctx.infra.fiberUplink.rxPowerDbm} dBm • ${ctx.infra.fiberUplink.moduleHealthy ? 'OPTICAL LINK UP ✓' : 'NO LIGHT — SFP+ FAULT!'}
              </div>
            </div>
          </div>
          <div class="action-row">
            <button class="btn-secondary" data-act="sfp_reseat">${L4('Cek & Reseat Kabel Fiber LC', 'Inspect & Reseat LC Fiber Cord')}</button>
            <button class="${!ctx.infra.fiberUplink.moduleHealthy ? 'btn-primary' : 'btn-secondary'}" data-act="sfp_replace">${L4(`Ganti Modul SFP+ 10G (Stok: ${ctx.inventory?.getPart('sfp_module_10g')?.stock ?? 0})`, `Replace SFP+ 10G Module (Stock: ${ctx.inventory?.getPart('sfp_module_10g')?.stock ?? 0})`)}</button>
          </div>
        `
            : ''
        }

        ${renderLogs(device.logs)}
        ${showDisruptTab ? renderInlineReport(tDisrupt) : ''}
      </div>
    `;
    container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
    if (showDisruptTab) bindInlineReport(container, tDisrupt, ctx, rerender);
    bindPatchTracingSection(container, ctx.devices.patchTracing, ctx, rerender, (jackId) => {
      const fjDev = ctx.devices.get(jackId);
      const jack = ctx.devices.patchTracing.getJack(jackId);
      if (fjDev) {
        fjDev.fixed = true;
        ctx.devices.log(
          jackId,
          L4(
            `[VERIFIED] ${jack.spec.code} tersambung ke SW-${String(jack.patchedSwitchPort ?? 0).padStart(2, '0')} (${jack.spec.requiredVlanLabel}) — 1000 Mbps Full Duplex!`,
            `[VERIFIED] ${jack.spec.code} patched to SW-${String(jack.patchedSwitchPort ?? 0).padStart(2, '0')} (${jack.spec.requiredVlanLabel}) — 1000 Mbps Full Duplex!`,
            `[検証済] ${jack.spec.code} を SW-${String(jack.patchedSwitchPort ?? 0).padStart(2, '0')} にパッチ完了 — 1000 Mbps Full Duplex!`,
            `[已验证] ${jack.spec.code} 已跳接至 SW-${String(jack.patchedSwitchPort ?? 0).padStart(2, '0')} — 1000 Mbps 全双工!`,
          ),
        );
      }
      ctx.devices.log(
        device.id,
        L4(
          `[PATCH PANEL] ${jack.spec.code} (PP-${String(jack.patchPanelPort).padStart(2, '0')}) → SW-${String(jack.patchedSwitchPort ?? 0).padStart(2, '0')} LINK UP 1000Mbps.`,
          `[PATCH PANEL] ${jack.spec.code} (PP-${String(jack.patchPanelPort).padStart(2, '0')}) → SW-${String(jack.patchedSwitchPort ?? 0).padStart(2, '0')} LINK UP 1000Mbps.`,
          `[パッチパネル] ${jack.spec.code} (PP-${String(jack.patchPanelPort).padStart(2, '0')}) → SW-${String(jack.patchedSwitchPort ?? 0).padStart(2, '0')} LINK UP 1000Mbps.`,
          `[配线架] ${jack.spec.code} (PP-${String(jack.patchPanelPort).padStart(2, '0')}) → SW-${String(jack.patchedSwitchPort ?? 0).padStart(2, '0')} 链路连通 1000Mbps.`,
        ),
      );
      const fjTicket = ctx.tickets.getActiveTicketForDevice(jackId);
      if (fjTicket) {
        ctx.tickets.markDeviceVerified(fjTicket.id, ctx.clock.formattedTime, true);
      }
      ctx.onStateChanged();
    });
    container.querySelectorAll('[data-act]').forEach((b) => {
      b.addEventListener('click', () => {
        const act = (b as HTMLElement).dataset.act || '';
        d._lastAct = act;
        if (act === 'sfp_reseat' && ctx.infra) {
          const res = ctx.infra.physicalReseatFiber(ctx.clock.formattedTime);
          ctx.audio.play(res.ok ? 'snap' : 'error', 0.6);
          ctx.devices.log(device.id, `[SFP+] ${res.msg}`);
          ctx.toast(res.msg, res.ok ? 'success' : 'warn');
          rerender();
          return;
        }
        if (act === 'sfp_replace' && ctx.infra && ctx.inventory) {
          const needed = !ctx.infra.fiberUplink.moduleHealthy;
          const res = ctx.inventory.consumePart('sfp_module_10g', 'AST-NET-SW01', ctx.clock.formattedTime, needed);
          if (!res.ok) {
            ctx.audio.play('error', 0.65);
            ctx.toast(res.error ?? 'Out of stock!', 'warn');
            return;
          }
          ctx.audio.playHardwareSfx('part_swap');
          if (needed) {
            ctx.inventory.recordRemovedComponent('SFP+ 10G Transceiver (Dead)', 'network', 'AST-NET-SW01', ctx.clock.formattedTime, 'Optical Rx -40 dBm Loss');
          }
          ctx.infra.physicalReplaceSfp(ctx.clock.formattedTime);
          ctx.devices.log(device.id, `[SFP+] Modul SFP+ 10G baru terpasang (${res.serial}). Uplink Rack A UP (-3.1 dBm)!`);
          ctx.toast(L4('Modul Fiber SFP+ 10G terpasang! Koneksi Rack A kembali ONLINE di Network Tools.', 'SFP+ 10G Fiber module replaced! Rack A link restored in Network Tools.'), 'success');
          rerender();
          return;
        }
        const isPanelA = ['trace', 'check_ups', 'vlan_10', 'vlan_20', 'vlan_30', 'enable_port'].includes(act);
        if (act !== 'check_ups') {
          if (isPanelA) {
            if (!checkAccGuard(tLan)) return;
          } else {
            if (!checkAccGuard(tDisrupt)) return;
          }
        }

        if (act === 'check_ups') {
          if (!d.upsInspected) {
            ctx.audio.play('click');
            d.upsInspected = true;
            ctx.devices.log(
              device.id,
              d.upsBreakerTripped
                ? L4('[UPS] Rack UPS 3000VA berjalan di Baterai! Breaker input AC anjlok — segera reset!', '[UPS] Rack UPS 3000VA running on Battery! Input AC breaker tripped — reset immediately!')
                : L4(`[UPS] Rack UPS 3000VA Online (220V AC • Beban ${d.upsLoadPct ?? 38}% • Baterai ${d.upsBatteryPct ?? 100}%). Self-test lulus!`, `[UPS] Rack UPS 3000VA Online (220V AC • Load ${d.upsLoadPct ?? 38}% • Battery ${d.upsBatteryPct ?? 100}%). Self-test passed!`),
            );
          } else if (d.upsBreakerTripped) {
            ctx.audio.playHardwareSfx('psu_switch_on');
            d.upsBreakerTripped = false;
            ctx.devices.log(device.id, L4('[UPS] Breaker input AC UPS 3000VA di-reset. Kembali ke suplai listrik utama 220V!', '[UPS] Reset UPS 3000VA AC breaker. Restored to 220V mains power!'));
          }
          rerender();
        } else if (act === 'trace') {
          ctx.audio.playHardwareSfx('rj45_click');
          d.cableTraced = true;
          d.portPatched = true;
          ctx.devices.log(device.id, txt(`[TRACE] Tone generator memastikan Patch Panel P-${targetPort} terhubung ke Meja Marketing 04 & kabel patch terpasang rapat.`, `[TRACE] Tone generator confirmed Patch Panel P-${targetPort} runs to Marketing Desk 04 & patch cord seated.`));
          rerender();
        } else if (act.startsWith('vlan_')) {
          const pickedVlan =
            act === 'vlan_10'
              ? 'VLAN 10 (Finance)'
              : act === 'vlan_20'
                ? 'VLAN 20 (Marketing)'
                : 'VLAN 30 (Creative/Ops)';
          d.portVlan = pickedVlan;
          if (pickedVlan !== targetVlan) {
            applyMistake(txt(`VLAN salah! Tiket membutuhkan ${targetVlan}, bukan ${pickedVlan}.`, `Wrong VLAN! Ticket requires ${targetVlan}, not ${pickedVlan}.`), 5, false, tLan);
            return;
          }
          ctx.audio.play('snap');
          ctx.devices.log(device.id, txt(`[SW-01] switchport access ${targetVlan} diterapkan pada Gi0/${targetPort}.`, `[SW-01] Applied ${targetVlan} on Gi0/${targetPort}.`));
          rerender();
        } else if (act === 'enable_port') {
          if (!d.cableTraced) {
            ctx.audio.play('error');
            ctx.devices.log(device.id, L4(`[SW-01] Lacak Patch Panel Port ${targetPort} terlebih dahulu agar yakin kabel patch terpasang di port yang benar!`, `[SW-01] Trace Patch Panel Port ${targetPort} first to verify the physical patch cord!`));
            rerender();
            return;
          }
          ctx.audio.play('snap');
          d.portEnabled = true;
          device.fixed = Boolean(d.portVlan === targetVlan);
          ctx.devices.log(device.id, txt(`[SW-01] Gi0/${targetPort} diaktifkan (UP). Siap negosiasi 1000BASE-T.`, `[SW-01] Gi0/${targetPort} brought UP.`));
          if (device.fixed) {
            ctx.toast(txt(`Port ${targetPort} siap di ${targetVlan}!`, `Port ${targetPort} configured on ${targetVlan}!`), 'success');
          }
          rerender();
        } else if (act === 'check_stats') {
          ctx.audio.play('click');
          d.statsChecked = true;
          ctx.devices.log(device.id, txt(`[SW-01] Terdeteksi broadcast storm di ${loopPort} (kabel loop) + Access Point PoE ${apName} hang!`, `[SW-01] Detected broadcast storm on ${loopPort} (loop) + PoE ${apName} hung!`));
          rerender();
        } else if (act === 'isolate_loop') {
          if (!d.statsChecked) {
            ctx.audio.play('error');
            ctx.devices.log(device.id, txt('[SW-01] Analisa statistik port dulu agar tahu port mana yang bermasalah.', '[SW-01] Inspect port counters first to identify the faulty port.'));
            rerender();
            return;
          }
          ctx.audio.play('snap');
          d.loopPortIsolated = true;
          ctx.devices.log(device.id, txt(`[SW-01] ${loopPort} di-shutdown aman. Beban CPU switch turun ke 12%.`, `[SW-01] ${loopPort} safely shut down. Switch CPU dropped to 12%.`));
          rerender();
        } else if (act === 'reboot_ap') {
          if (!d.statsChecked) {
            ctx.audio.play('error');
            ctx.devices.log(device.id, txt('[POE] Cek statistik switch dulu untuk memastikan Access Point mana yang hang.', '[POE] Inspect switch telemetry first to identify the hung AP.'));
            rerender();
            return;
          }
          ctx.audio.play('snap');
          d.apRebooted = true;
          ctx.devices.log(device.id, txt(`[POE] Power-cycle ${apName} selesai. Sinyal Wi-Fi kantor stabil.`, `[POE] ${apName} power-cycled. Office Wi-Fi stabilized.`));
          rerender();
        } else if (act === 'verify_net') {
          if (!d.loopPortIsolated || !d.apRebooted) {
            ctx.audio.play('error');
            ctx.devices.log(device.id, txt(`[TEST] Packet loss masih tinggi! Isolasi ${loopPort} DAN restart PoE ${apName} dulu.`, `[TEST] Packet loss still high! Isolate ${loopPort} AND power-cycle PoE ${apName} first.`));
            rerender();
            return;
          }
          ctx.audio.play('success');
          d.latencyVerified = true;
          if (tDisrupt) ctx.tickets.markDeviceVerified(tDisrupt.id, ctx.clock.formattedTime, false);
          ctx.devices.log(device.id, txt('[OK] Ping gateway 1.4ms, packet loss 0%. Jaringan & Wi-Fi pulih!', '[OK] Gateway ping 1.4ms, 0% loss. Office LAN & Wi-Fi restored!'));
          ctx.toast(txt('Jaringan stabil kembali! Kirim Laporan Penyelesaian lalu konfirmasi ke Pak Agus.', 'Network stabilized! Submit Resolution Report then confirm with Pak Agus.'), 'success');
          rerender();
        } else if (act === 'hard_reboot_core') {
          applyMistake(txt('Kesalahan fatal! Mencabut daya Core Switch saat jam kerja memutus seluruh kantor!', 'Major outage! Hard-rebooting the Core Switch dropped the entire office!'), 12, false, tDisrupt);
        }
      });
    });
    return;
  }

  // === 6. CRIMPING TOOL & LAN TESTER BENCH (Randomized T568A/T568B + Shuffled Wire Palette!) ===
  if (device.kind === 'crimp') {
    container.className = 'modal-panel device-theme-crimp';
    const d = device.data;
    const reqStd = (d.requiredStandard === 'T568A' ? 'T568A' : 'T568B') as 'T568A' | 'T568B';
    const expectedOrder = reqStd === 'T568A' ? T568A_ORDER : T568B_ORDER;
    const step = Number(d.step || 0);
    const wires = (d.wires as string[]) || [];

    // Ensure wire palette is randomly shuffled (never showing the answer order!)
    if (!Array.isArray(d.paletteOrder) || (d.paletteOrder as string[]).length !== 8) {
      d.paletteOrder = shuffleList(Object.keys(WIRE_COLORS));
    }
    const paletteOrder = d.paletteOrder as string[];

    const stepNames = isId()
      ? [
          '1. Ambil Gulungan Kabel Cat6',
          '2. Ukur & Potong 2 Meter',
          '3. Kupas Jaket Luar Kabel',
          `4. Susun 8 Pin Warna Standar ${reqStd}`,
          '5. Ratakan Ujung Kawat Tembaga',
          '6. Masukkan ke Konektor RJ45',
          '7. Jepit dengan Tang Crimping',
          '8. Uji pada LAN Tester 8-Pin',
        ]
      : [
          '1. Grab Cat6 Cable',
          '2. Measure 2m Length',
          '3. Strip Outer Jacket',
          `4. Arrange ${reqStd} Wires (8 Pins)`,
          '5. Trim Wires Flush',
          '6. Insert into RJ45 Plug',
          '7. Crimp RJ45 Connector',
          '8. Verify on 8-Pin LAN Tester',
        ];

    const slotsHtml = Array.from({ length: 8 }, (_, idx) => {
      const w = wires[idx];
      const style = w ? `background:${WIRE_COLORS[w].bg};color:${WIRE_COLORS[w].fg};border-style:solid;cursor:pointer;` : '';
      return `<div class="wire-slot" data-remove-pin="${w ? idx : ''}" style="${style}">Pin ${idx + 1}<br/>${w ? WIRE_COLORS[w].short : '—'}</div>`;
    }).join('');

    const paletteHtml = paletteOrder
      .filter((w) => !wires.includes(w))
      .map(
        (w) =>
          `<button type="button" class="wire-chip" data-wire="${w}" style="background:${WIRE_COLORS[w].bg};color:${WIRE_COLORS[w].fg};">${isId() ? WIRE_COLORS[w].idName : w}</button>`,
      )
      .join('');

    container.innerHTML = `
      <div class="modal-header">
        <div class="modal-title-group">
          <div class="modal-title">${devName}</div>
          <span class="modal-subtitle">${txt(`SIMULATOR CRIMPING RJ45 — INSTRUKSI TUGAS: ${reqStd}`, `RJ45 CRIMPING SIMULATOR — REQUIRED SPEC: ${reqStd}`)}</span>
        </div>
        <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
      </div>
      <div class="modal-body">
        <div class="detail-box">
          <div class="hud-label">${txt('STANDAR WAJIB TIKET', 'REQUIRED STANDARD')}: <strong style="color:#2dd4bf;">${reqStd}</strong> • ${txt('TAHAP', 'STEP')} (${Math.min(step + 1, 8)} / 8)</div>
          <div style="font-size:16px;font-weight:700;color:#f8fafc;">${step < 8 ? stepNames[step] : txt(`SELESAI — Kabel Cat6 ${reqStd} Teruji Masuk Tas Teknisi ✓`, `COMPLETE — Tested ${reqStd} Cat6 Patch Cord in Toolkit ✓`)}</div>
          <div style="font-size:12px;color:#94a3b8;">${txt('Susun sendiri 8 urat kabel tembaga sesuai standar TIA/EIA yang diminta tiket. Warna di bawah diacak — klik pin terpasang jika ingin melepasnya.', 'Arrange all 8 conductors in the required TIA/EIA standard. Wire chips below are shuffled — tap a placed pin to remove it.')}</div>
        </div>

        ${step >= 3 ? `<div><div class="hud-label" style="margin-bottom:6px;">${txt(`URUTAN PIN RJ45 (1 → 8) — TARGET ${reqStd}`, `RJ45 PIN ORDER (1 → 8) — TARGET ${reqStd}`)}</div><div class="wire-slots">${slotsHtml}</div></div>` : ''}
        ${step === 3 && wires.length < 8 ? `<div><div class="hud-label" style="margin-bottom:6px;">${txt('PILIH WARNA KABEL (URUTAN DIACAK)', 'PICK WIRE COLORS (SHUFFLED)')}</div><div class="wire-palette">${paletteHtml}</div></div>` : ''}
        ${step >= 6 || d.lastTesterResult ? renderLanTesterReadoutHtml(wires, reqStd, (d.lastTesterResult as { tested: boolean; badPins: number[]; passed: boolean } | null) ?? null) : ''}

        ${renderLogs(device.logs)}

        <div class="action-row">
          ${step === 0 ? `<button class="btn-primary" data-step="1">${txt('Ambil Kabel Cat6', 'Grab Cat6 Spool')}</button>` : ''}
          ${step === 1 ? `<button class="btn-primary" data-step="2">${txt('Ukur & Potong 2m', 'Measure & Cut 2m')}</button>` : ''}
          ${step === 2 ? `<button class="btn-primary" data-step="3">${txt('Kupas Jaket Luar', 'Strip Outer Jacket')}</button>` : ''}
          ${step === 3 ? `<button class="btn-secondary" data-act="clear_wires">${txt('Acak & Ulangi Urutan Kabel', 'Reset & Reshuffle Wires')}</button>` : ''}
          ${step === 3 && wires.length === 8 ? `<button class="btn-primary" data-step="4">${txt('Konfirmasi Susunan Kabel', 'Confirm Wire Sequence')}</button>` : ''}
          ${step === 4 ? `<button class="btn-primary" data-step="5">${txt('Ratakan Ujung Kawat', 'Trim Conductors Flush')}</button>` : ''}
          ${step === 5 ? `<button class="btn-primary" data-step="6">${txt('Masukkan ke Konektor RJ45', 'Insert Into RJ45 Plug')}</button>` : ''}
          ${step === 6 ? `<button class="btn-primary" data-step="7">${txt('Tekan Tang Crimping', 'Squeeze Crimping Tool')}</button>` : ''}
          ${step === 7 ? `<button class="btn-success" data-act="lan_test">${txt('Jalankan LAN Tester 8-Pin', 'Run 8-Pin LAN Tester')}</button>` : ''}
          ${step >= 8 ? `<button class="btn-secondary" data-act="restart_crimp">${txt('Buat Kabel Cadangan Lagi', 'Build Another Cable')}</button>` : ''}
        </div>
      </div>
    `;

    container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
    container.querySelectorAll('[data-wire]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.audio.playHardwareSfx('wire_insert');
        wires.push((btn as HTMLElement).dataset.wire!);
        d.wires = wires;
        rerender();
      });
    });
    container.querySelectorAll('[data-remove-pin]').forEach((slot) => {
      slot.addEventListener('click', () => {
        if (step !== 3) return;
        const idxStr = (slot as HTMLElement).dataset.removePin;
        if (!idxStr) return;
        const idx = Number(idxStr);
        if (!Number.isNaN(idx) && idx >= 0 && idx < wires.length) {
          ctx.audio.playHardwareSfx('wire_insert');
          wires.splice(idx, 1);
          d.wires = wires;
          rerender();
        }
      });
    });
    container.querySelectorAll('[data-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = Number((btn as HTMLElement).dataset.step);
        if (next === 2 || next === 3 || next === 5) {
          ctx.audio.playHardwareSfx('wire_snip');
        } else if (next === 6) {
          ctx.audio.playHardwareSfx('rj45_click');
        } else if (next === 7) {
          ctx.audio.playHardwareSfx('crimp_squeeze');
        } else {
          ctx.audio.playHardwareSfx('part_swap');
        }
        d.step = next;
        if (next === 3) {
          d.paletteOrder = shuffleList(Object.keys(WIRE_COLORS));
        }
        ctx.devices.log(device.id, `[CRIMP] ${txt('Selesai', 'Completed')}: ${stepNames[next - 1]}`);
        rerender();
      });
    });
    container.querySelector('[data-act="clear_wires"]')?.addEventListener('click', () => {
      d.wires = [];
      d.paletteOrder = shuffleList(Object.keys(WIRE_COLORS));
      rerender();
    });
    container.querySelector('[data-act="restart_crimp"]')?.addEventListener('click', () => {
      d.step = 0;
      d.wires = [];
      d.paletteOrder = shuffleList(Object.keys(WIRE_COLORS));
      rerender();
    });
    container.querySelector('[data-act="lan_test"]')?.addEventListener('click', () => {
      const badPins: number[] = [];
      for (let i = 0; i < 8; i++) {
        if (wires[i] !== expectedOrder[i]) badPins.push(i + 1);
      }
      if (wires.length !== 8 || badPins.length > 0) {
        d.lastTesterResult = { tested: true, badPins, passed: false };
        d.step = 3;
        applyMistake(
          txt(
            `LAN Tester GAGAL untuk ${reqStd}! Pin salah: [${badPins.join(', ')}]. Periksa lampu LED & susun ulang!`,
            `LAN Tester FAILED for ${reqStd}! Miswired pins: [${badPins.join(', ')}]. Check LED readout & re-arrange!`,
          ),
          4,
        );
        return;
      }
      ctx.audio.play('success');
      d.lastTesterResult = { tested: true, badPins: [], passed: true };
      d.step = 8;
      d.crimpedOk = true;
      d.testedOk = true;
      device.fixed = true;
      ctx.career.state.hasTestedCable = true;
      ctx.career.state.testedCableStandard = reqStd;
      ctx.devices.log(device.id, txt(`[TESTER] Pin 1-2-3-4-5-6-7-8 LULUS (${reqStd})! Kabel Cat6 teruji siap dipasang.`, `[TESTER] Pins 1-2-3-4-5-6-7-8 PASS (${reqStd})! Tested Cat6 cable added to toolkit.`));
      ctx.toast(txt(`Kabel Cat6 ${reqStd} teruji siap! Cek Switch Ruang Server & Meja Marketing 04.`, `Tested ${reqStd} Cat6 cable ready! Check Server Room Switch & Marketing Desk 04.`), 'success');
      rerender();
    });
    return;
  }

  // === 7. SOFTWARE / ACCOUNT / INTERNET / PERFORMANCE / ACCESS WORKSTATIONS ===
  if (device.kind === 'software_pc') {
    container.className = 'modal-panel device-theme-pc';
    const d = device.data;
    const scenario = String(d.scenario);
    const ticket = linkedTicket;

    if (scenario === 'internet') {
      const netFault = String(d.netFault ?? 'bad_dns');
      const netReady = Boolean(d.dnsFixed && d.cacheFlushed && d.dhcpRenewed && d.proxyCleared);

      container.innerHTML = `
        <div class="modal-header">
          <div class="modal-title-group">
            <div class="modal-title">${devName}</div>
            <span class="modal-subtitle">${txt('DIAGNOSA INTERNET, IP, DNS & PROXY', 'INTERNET, IP, DNS & PROXY DIAGNOSTICS')}</span>
          </div>
          <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
        </div>
        <div class="modal-body">
          ${renderGlossary(
            'Jalankan ipconfig /all, ping gateway, dan cek proxy untuk menemukan apakah penyebabnya DNS statis salah, konflik IP, atau proxy lama!',
            'Run ipconfig /all, ping gateway, and check proxy settings to determine whether the fault is bad DNS, IP conflict, or stale proxy!',
          )}
          <div class="diag-grid">
            <div class="diag-card ${d.ipChecked ? (d.dnsFixed && d.dhcpRenewed ? 'ok' : 'fault') : ''}">
              <div class="diag-title">${txt('Konfigurasi IP & DNS', 'IP & DNS Config')}</div>
              <div class="diag-status ${d.ipChecked ? (d.dnsFixed && d.dhcpRenewed ? 'ok' : 'fault') : ''}">
                ${!d.ipChecked ? txt('Belum Dicek', 'Unchecked') : !d.dnsFixed ? txt('DNS Statis Salah: 192.168.99.99', 'Bad Static DNS: 192.168.99.99') : !d.dhcpRenewed ? txt('KONFLIK IP: 10.10.1.254', 'IP CONFLICT: 10.10.1.254') : 'DHCP • DNS 10.10.0.2 ✓'}
              </div>
            </div>
            <div class="diag-card ${d.proxyChecked ? (d.proxyCleared ? 'ok' : 'fault') : ''}">
              <div class="diag-title">${txt('Pengaturan Proxy Browser', 'Browser Proxy Config')}</div>
              <div class="diag-status ${d.proxyChecked ? (d.proxyCleared ? 'ok' : 'fault') : ''}">
                ${!d.proxyChecked ? txt('Belum Dicek', 'Unchecked') : d.proxyCleared ? txt('Direct / Tanpa Proxy ✓', 'Direct / No Proxy ✓') : txt('Proxy Lama Aktif: proxy.old:8080', 'Stale Proxy: proxy.old:8080')}
              </div>
            </div>
            <div class="diag-card ${d.verified ? 'ok' : 'fault'}">
              <div class="diag-title">${txt('Akses Portal Web', 'Web Portal Access')}</div>
              <div class="diag-status ${d.verified ? 'ok' : 'fault'}">${d.verified ? txt('Online & Terhubung ✓', 'Online & Reachable ✓') : txt('Gagal Terhubung', 'Connection Failed')}</div>
            </div>
          </div>
          ${renderLogs(device.logs)}
          ${renderInlineReport(ticket)}
          <div class="action-row">
            <button class="btn-secondary" data-act="ipconfig">${txt('Jalankan ipconfig /all', 'Run ipconfig /all')}</button>
            <button class="btn-secondary" data-act="ping_gw">${txt('Ping Gateway & 8.8.8.8', 'Ping Gateway & 8.8.8.8')}</button>
            <button class="btn-secondary" data-act="check_proxy">${txt('Cek Pengaturan Proxy', 'Inspect Proxy Settings')}</button>
            <button class="btn-primary" data-act="fix_dns">${txt('Reset DNS ke DHCP + Flush', 'Reset DNS to DHCP + Flush')}</button>
            <button class="btn-primary" data-act="renew_ip">${txt('Jalankan ipconfig /renew (DHCP)', 'Run ipconfig /renew (DHCP)')}</button>
            <button class="btn-primary" data-act="clear_proxy">${txt('Nonaktifkan Proxy Lama', 'Disable Stale Proxy')}</button>
            <button class="btn-success" data-act="verify_web">${txt('Uji Buka Portal e-Faktur', 'Test Tax Portal Access')}</button>
            <button class="btn-danger" data-act="report_isp">${txt('Lapor ISP Mati Massal', 'Escalate Fake ISP Outage')}</button>
          </div>
        </div>
      `;
      container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
      bindInlineReport(container, ticket, ctx, rerender);
      container.querySelectorAll('[data-act]').forEach((b) => {
        b.addEventListener('click', () => {
          if (!checkAccGuard(ticket)) return;
          const act = (b as HTMLElement).dataset.act;
          if (act === 'ipconfig') {
            ctx.audio.play('click');
            d.ipChecked = true;
            const msg =
              netFault === 'bad_dns'
                ? txt('[CMD] IP OK, tetapi DNS di-set statis ke 192.168.99.99 (tidak valid).', '[CMD] IP OK, but static DNS set to unreachable 192.168.99.99.')
                : netFault === 'ip_conflict'
                  ? txt('[CMD] Terdeteksi konflik IP statis 10.10.1.254! Perlu DHCP renew.', '[CMD] Static IP conflict on 10.10.1.254! Run DHCP renew.')
                  : txt('[CMD] IP 10.10.1.24 & DNS 10.10.0.2 normal. Coba cek pengaturan proxy browser.', '[CMD] IP & DNS healthy. Inspect browser proxy settings.');
            ctx.devices.log(device.id, msg);
            rerender();
          } else if (act === 'ping_gw') {
            ctx.audio.play('click');
            d.pingTested = true;
            ctx.devices.log(device.id, txt('[PING] Gateway 10.10.1.1 & 8.8.8.8 merespons 2ms! ISP kantor normal — murni salah konfigurasi lokal.', '[PING] Gateway & 8.8.8.8 reply in 2ms! Office ISP is fine — local misconfiguration.'));
            rerender();
          } else if (act === 'check_proxy') {
            ctx.audio.play('click');
            d.proxyChecked = true;
            ctx.devices.log(device.id, d.proxyCleared ? txt('[PROXY] Tidak ada proxy aktif (Direct Connection).', '[PROXY] No active proxy (Direct Connection).') : txt('[PROXY] Ditemukan proxy lama aktif: proxy.old:8080 (Connection Refused)!', '[PROXY] Stale proxy active: proxy.old:8080 (Connection Refused)!'));
            rerender();
          } else if (act === 'fix_dns') {
            ctx.audio.play('snap');
            d.dnsFixed = true;
            d.cacheFlushed = true;
            ctx.devices.log(device.id, txt('[NET] DNS dikembalikan ke DHCP kantor (10.10.0.2) + DNS cache di-flush.', '[NET] Reverted DNS to corporate DHCP (10.10.0.2) + flushed DNS cache.'));
            rerender();
          } else if (act === 'renew_ip') {
            ctx.audio.play('snap');
            d.dhcpRenewed = true;
            ctx.devices.log(device.id, txt('[DHCP] ipconfig /renew berhasil! Mendapat IP baru 10.10.1.38 tanpa konflik.', '[DHCP] ipconfig /renew succeeded! Assigned clean IP 10.10.1.38.'));
            rerender();
          } else if (act === 'clear_proxy') {
            ctx.audio.play('snap');
            d.proxyCleared = true;
            ctx.devices.log(device.id, txt('[PROXY] Pengaturan proxy lama dinonaktifkan (Direct Access).', '[PROXY] Disabled stale proxy settings (Direct Access).'));
            rerender();
          } else if (act === 'verify_web') {
            if (!netReady) {
              ctx.audio.play('error');
              ctx.devices.log(device.id, txt('[WEB] Masih gagal! Pastikan akar masalah lokal (DNS / IP Conflict / Proxy) sudah diperbaiki.', '[WEB] Still failing! Resolve the detected local fault (DNS / IP Conflict / Proxy) first.'));
              rerender();
              return;
            }
            ctx.audio.play('success');
            d.verified = true;
            device.fixed = true;
            if (ticket) ctx.tickets.markDeviceVerified(ticket.id, ctx.clock.formattedTime, false);
            ctx.devices.log(device.id, txt('[OK] Portal e-Faktur terbuka normal (HTTP 200 OK).', '[OK] Tax portal loaded cleanly (HTTP 200 OK).'));
            ctx.toast(txt('Internet pulih! Kirim Laporan Penyelesaian lalu konfirmasi ke Pak Hendra.', 'Internet restored! Submit Resolution Report then confirm with Pak Hendra.'), 'success');
            rerender();
          } else if (act === 'report_isp') {
            applyMistake(txt('Salah diagnosa! Meja lain masih online, jadi bukan gangguan ISP massal.', 'Wrong diagnosis! Neighboring desks are online — not an ISP outage.'), 6);
          }
        });
      });
      return;
    }

    if (scenario === 'account') {
      const empCode = String(d.empCode ?? 'EMP-HRD-014');
      const issue = String(d.accountIssue ?? 'ad_lockout');
      container.innerHTML = `
        <div class="modal-header">
          <div class="modal-title-group">
            <div class="modal-title">${devName}</div>
            <span class="modal-subtitle">${txt('MANAJEMEN AKUN ACTIVE DIRECTORY (AD)', 'ACTIVE DIRECTORY ACCOUNT MANAGEMENT')}</span>
          </div>
          <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
        </div>
        <div class="modal-body">
          ${renderGlossary(
            'Wajib verifikasi identitas karyawan (ID Karyawan) sebelum melakukan unlock, reset password, atau resync MFA di Active Directory.',
            'Always verify employee identity before unlocking, resetting passwords, or resyncing MFA in Active Directory.',
          )}
          <div class="diag-grid">
            <div class="diag-card ${d.idVerified ? 'ok' : 'warn'}">
              <div class="diag-title">${txt('Verifikasi Identitas SOP', 'SOP Identity Check')}</div>
              <div class="diag-status ${d.idVerified ? 'ok' : 'warn'}">${d.idVerified ? `${empCode} Valid ✓` : txt('Wajib Cek ID Karyawan', 'Verify Employee ID First')}</div>
            </div>
            <div class="diag-card ${d.unlocked ? 'ok' : 'fault'}">
              <div class="diag-title">${txt('Status Akun AD', 'AD Account State')}</div>
              <div class="diag-status ${d.unlocked ? 'ok' : 'fault'}">${d.unlocked ? txt('Aktif & Pulih ✓', 'Active & Restored ✓') : issue.toUpperCase()}</div>
            </div>
            <div class="diag-card ${d.verified ? 'ok' : ''}">
              <div class="diag-title">${txt('Uji Login Karyawan', 'Employee Login Test')}</div>
              <div class="diag-status ${d.verified ? 'ok' : ''}">${d.verified ? txt('Login Berhasil ✓', 'Login Verified ✓') : txt('Belum Diuji', 'Not Tested')}</div>
            </div>
          </div>
          ${renderLogs(device.logs)}
          ${renderInlineReport(ticket)}
          <div class="action-row">
            <button class="btn-secondary" data-act="verify_id">${txt('Verifikasi ID Karyawan (SOP)', 'Verify Employee ID (SOP)')}</button>
            <button class="btn-secondary" data-act="check_ad">${txt('Cek Log Autentikasi AD', 'Inspect AD Auth Log')}</button>
            <button class="btn-primary" data-act="unlock_ad">${txt('Pulihkan Akun / Reset Kredensial', 'Restore Account / Reset Credentials')}</button>
            <button class="btn-success" data-act="test_login">${txt('Uji Login Windows & Portal', 'Test Windows & Portal Login')}</button>
            <button class="btn-danger" data-act="share_admin">${txt('Pinjamkan Akun Admin IT', 'Share IT Admin Credentials')}</button>
          </div>
        </div>
      `;
      container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
      bindInlineReport(container, ticket, ctx, rerender);
      container.querySelectorAll('[data-act]').forEach((b) => {
        b.addEventListener('click', () => {
          if (!checkAccGuard(ticket)) return;
          const act = (b as HTMLElement).dataset.act;
          if (act === 'verify_id') {
            ctx.audio.play('click');
            d.idVerified = true;
            ctx.devices.log(device.id, txt(`[SOP] Identitas Bu Linda (${empCode}) cocok dengan direktori HRD.`, `[SOP] Verified Bu Linda (${empCode}) against HR directory.`));
            rerender();
          } else if (act === 'check_ad') {
            ctx.audio.play('click');
            d.adChecked = true;
            ctx.devices.log(device.id, txt(`[AD] Log AD terkonfirmasi: ${issue.toUpperCase()} pada akun ${empCode}.`, `[AD] Confirmed AD event: ${issue.toUpperCase()} for ${empCode}.`));
            rerender();
          } else if (act === 'unlock_ad') {
            if (!d.idVerified) {
              applyMistake(txt('Pelanggaran SOP Keamanan! Wajib verifikasi identitas karyawan dulu sebelum mengubah akun AD.', 'Security SOP Violation! Verify employee ID before modifying AD account.'), 6);
              return;
            }
            ctx.audio.play('snap');
            d.unlocked = true;
            d.passwordReset = true;
            ctx.devices.log(device.id, txt(`[AD] Akun ${empCode} dipulihkan (${issue}) dengan kebijakan keamanan aktif.`, `[AD] Account ${empCode} restored (${issue}) with security policy intact.`));
            rerender();
          } else if (act === 'test_login') {
            if (!d.unlocked) {
              ctx.audio.play('error');
              ctx.devices.log(device.id, txt('[LOGIN] Gagal — akun belum dipulihkan di Active Directory.', '[LOGIN] Failed — account has not been restored in AD yet.'));
              rerender();
              return;
            }
            ctx.audio.play('success');
            d.verified = true;
            device.fixed = true;
            if (ticket) ctx.tickets.markDeviceVerified(ticket.id, ctx.clock.formattedTime, false);
            ctx.devices.log(device.id, txt('[OK] Bu Linda berhasil masuk ke Windows & portal rekrutmen!', '[OK] Login succeeded cleanly!'));
            ctx.toast(txt('Akun pulih! Kirim Laporan Penyelesaian lalu konfirmasi ke Bu Linda.', 'Account restored! Submit Resolution Report then confirm with Bu Linda.'), 'success');
            rerender();
          } else if (act === 'share_admin') {
            applyMistake(txt('PELANGGARAN KEAMANAN! Dilarang keras meminjamkan akun Administrator IT kepada karyawan!', 'SECURITY VIOLATION! Never share IT Administrator credentials!'), 14, true);
          }
        });
      });
      return;
    }

    if (scenario === 'app_error') {
      const appName = String(d.appName ?? 'NusantaraERP');
      const errCode = String(d.errCode ?? '0x80070002');
      container.innerHTML = `
        <div class="modal-header">
          <div class="modal-title-group">
            <div class="modal-title">${devName}</div>
            <span class="modal-subtitle">${txt('DIAGNOSA APLIKASI ERROR & EVENT VIEWER', 'APPLICATION CRASH & EVENT VIEWER')}</span>
          </div>
          <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
        </div>
        <div class="modal-body">
          ${renderGlossary(
            'Event Viewer mencatat log crash aplikasi secara detail. Bersihkan cache korup dan repair runtime tanpa menghapus dokumen kerja pengguna.',
            'Event Viewer logs app crashes. Clear corrupt cache and repair runtime libraries without touching user work documents.',
          )}
          <div class="diag-grid">
            <div class="diag-card ${d.eventViewed ? 'ok' : ''}">
              <div class="diag-title">Windows Event Viewer</div>
              <div class="diag-status ${d.eventViewed ? 'ok' : ''}">${d.eventViewed ? `${errCode} • Cache + Runtime` : txt('Belum Diperiksa', 'Unchecked')}</div>
            </div>
            <div class="diag-card ${d.cacheCleared ? 'ok' : 'fault'}">
              <div class="diag-title">${txt('Cache Aplikasi', 'App Cache')}</div>
              <div class="diag-status ${d.cacheCleared ? 'ok' : 'fault'}">${d.cacheCleared ? txt('Dibersihkan Aman ✓', 'Cleaned Safely ✓') : txt('Korup (Data Draft Utuh)', 'Corrupt (User Data Safe)')}</div>
            </div>
            <div class="diag-card ${d.runtimeRepaired ? 'ok' : 'warn'}">
              <div class="diag-title">${txt(`Runtime ${appName}`, `${appName} Runtime`)}</div>
              <div class="diag-status ${d.runtimeRepaired ? 'ok' : 'warn'}">${d.runtimeRepaired ? txt('Diperbaiki ✓', 'Repaired ✓') : txt('DLL Tidak Cocok', 'DLL Mismatch')}</div>
            </div>
          </div>
          ${renderLogs(device.logs)}
          ${renderInlineReport(ticket)}
          <div class="action-row">
            <button class="btn-secondary" data-act="event_log">${txt('Buka Event Viewer', 'Inspect Event Viewer')}</button>
            <button class="btn-secondary" data-act="clear_cache">${txt('Bersihkan Cache Aplikasi', 'Clear Corrupted App Cache')}</button>
            <button class="btn-primary" data-act="repair_rt">${txt('Repair Paket Runtime', 'Repair Runtime Package')}</button>
            <button class="btn-success" data-act="test_app">${txt(`Uji Buka ${appName}`, `Test Launch ${appName}`)}</button>
            <button class="btn-danger" data-act="delete_docs">${txt('Hapus Folder Documents & Reinstall', 'Wipe Documents & Reinstall')}</button>
          </div>
        </div>
      `;
      container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
      bindInlineReport(container, ticket, ctx, rerender);
      container.querySelectorAll('[data-act]').forEach((b) => {
        b.addEventListener('click', () => {
          if (!checkAccGuard(ticket)) return;
          const act = (b as HTMLElement).dataset.act;
          if (act === 'event_log') {
            ctx.audio.play('click');
            d.eventViewed = true;
            ctx.devices.log(device.id, txt(`[LOG] Event 1000 (${errCode}): ${appName} gagal membaca %LOCALAPPDATA%\\cache & modul runtime.`, `[LOG] Event 1000 (${errCode}): ${appName} failed on corrupt cache & runtime DLL.`));
            rerender();
          } else if (act === 'clear_cache') {
            ctx.audio.play('snap');
            d.cacheCleared = true;
            ctx.devices.log(device.id, txt('[APP] Cache sementara dibersihkan aman; file Documents tetap utuh.', '[APP] Cleared corrupt cache while keeping user Documents untouched.'));
            rerender();
          } else if (act === 'repair_rt') {
            ctx.audio.play('snap');
            d.runtimeRepaired = true;
            ctx.devices.log(device.id, txt('[SYS] Paket Runtime aplikasi berhasil di-repair.', '[SYS] Runtime package repaired successfully.'));
            rerender();
          } else if (act === 'test_app') {
            if (!d.cacheCleared || !d.runtimeRepaired) {
              ctx.audio.play('error');
              ctx.devices.log(device.id, txt('[APP] Masih crash! Bersihkan cache korup DAN repair runtime dulu.', '[APP] Still crashing! Clear cache AND repair runtime first.'));
              rerender();
              return;
            }
            ctx.audio.play('success');
            d.verified = true;
            device.fixed = true;
            if (ticket) ctx.tickets.markDeviceVerified(ticket.id, ctx.clock.formattedTime, false);
            ctx.devices.log(device.id, txt(`[OK] ${appName} terbuka mulus! Semua draft payroll aman.`, `[OK] ${appName} launched cleanly! Payroll drafts intact.`));
            ctx.toast(txt('Aplikasi berjalan normal! Kirim Laporan Penyelesaian lalu konfirmasi ke Mbak Dewi.', 'App fixed! Submit Resolution Report then confirm with Mbak Dewi.'), 'success');
            rerender();
          } else if (act === 'delete_docs') {
            applyMistake(txt('Bahaya! Menghapus folder Documents hampir melenyapkan data gaji bulanan perusahaan!', 'Danger! Deleting Documents nearly destroyed monthly payroll data!'), 12);
          }
        });
      });
      return;
    }

    if (scenario === 'slow_pc') {
      const tempGb = Number(d.tempGb ?? 48);
      const bloatCount = Number(d.bloatCount ?? 7);
      container.innerHTML = `
        <div class="modal-header">
          <div class="modal-title-group">
            <div class="modal-title">${devName}</div>
            <span class="modal-subtitle">${txt('ANALISA PERFORMA, TASK MANAGER & STORAGE', 'PERFORMANCE, TASK MANAGER & STORAGE')}</span>
          </div>
          <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
        </div>
        <div class="modal-body">
          ${renderGlossary(
            'Task Manager menampilkan aplikasi yang membebani CPU, RAM, dan Disk. Matikan startup bloatware dan bersihkan file temp tanpa mematikan Antivirus.',
            'Task Manager reveals CPU, RAM, and Disk bottlenecks. Trim startup apps and clean temp files while keeping Antivirus enabled.',
          )}
          <div class="diag-grid">
            <div class="diag-card ${d.startupCleaned ? 'ok' : d.taskMgrChecked ? 'fault' : 'warn'}">
              <div class="diag-title">${txt('Beban CPU & Startup', 'CPU & Startup Load')}</div>
              <div class="diag-status ${d.startupCleaned ? 'ok' : d.taskMgrChecked ? 'fault' : 'warn'}">${d.startupCleaned ? txt('CPU 11% — Startup Rapi ✓', 'CPU 11% — Startup Clean ✓') : d.taskMgrChecked ? txt(`CPU 92% (${bloatCount} Bloatware Startup)`, `CPU 92% (${bloatCount} Startup Apps)`) : txt('Belum Dianalisa', 'Unchecked')}</div>
            </div>
            <div class="diag-card ${d.tempCleaned ? 'ok' : 'fault'}">
              <div class="diag-title">${txt('Penggunaan Disk C:', 'Disk C: Usage')}</div>
              <div class="diag-status ${d.tempCleaned ? 'ok' : 'fault'}">${d.tempCleaned ? txt(`Disk 3% • +${tempGb}GB Bebas ✓`, `Disk 3% • +${tempGb}GB Free ✓`) : txt(`Disk 100% • ${tempGb}GB File Temp`, `Disk 100% • ${tempGb}GB Temp Bloat`)}</div>
            </div>
            <div class="diag-card ${d.verified ? 'ok' : ''}">
              <div class="diag-title">${txt('Uji Responsivitas', 'Responsiveness Test')}</div>
              <div class="diag-status ${d.verified ? 'ok' : ''}">${d.verified ? txt('Lancar & Responsif ✓', 'Smooth & Snappy ✓') : txt('Belum Diuji', 'Not Tested')}</div>
            </div>
          </div>
          ${renderLogs(device.logs)}
          ${renderInlineReport(ticket)}
          <div class="action-row">
            <button class="btn-secondary" data-act="task_mgr">${txt('Buka Task Manager', 'Open Task Manager')}</button>
            <button class="btn-secondary" data-act="clean_startup">${txt('Matikan Bloatware Startup', 'Disable Startup Bloatware')}</button>
            <button class="btn-primary" data-act="clean_temp">${txt(`Bersihkan ${tempGb}GB File Temp`, `Clean ${tempGb}GB Temp Files`)}</button>
            <button class="btn-success" data-act="test_perf">${txt('Uji Performa & Buka Editor', 'Run Responsiveness Check')}</button>
            <button class="btn-danger" data-act="disable_av">${txt('Matikan Antivirus Kantor', 'Disable Corporate Antivirus')}</button>
          </div>
        </div>
      `;
      container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
      bindInlineReport(container, ticket, ctx, rerender);
      container.querySelectorAll('[data-act]').forEach((b) => {
        b.addEventListener('click', () => {
          if (!checkAccGuard(ticket)) return;
          const act = (b as HTMLElement).dataset.act;
          if (act === 'task_mgr') {
            ctx.audio.play('click');
            d.taskMgrChecked = true;
            ctx.devices.log(device.id, txt(`[PERF] Task Manager: ${bloatCount} aplikasi startup memakai 92% CPU + ${tempGb}GB file temp memenuhi C:.`, `[PERF] Task Manager: ${bloatCount} startup apps eating 92% CPU + ${tempGb}GB stale temp files.`));
            rerender();
          } else if (act === 'clean_startup') {
            ctx.audio.play('snap');
            d.startupCleaned = true;
            ctx.devices.log(device.id, txt(`[PERF] ${bloatCount} aplikasi startup bloatware dinonaktifkan. Beban CPU turun ke 11%.`, `[PERF] Disabled ${bloatCount} startup bloatware apps. CPU dropped to 11%.`));
            rerender();
          } else if (act === 'clean_temp') {
            ctx.audio.play('snap');
            d.tempCleaned = true;
            ctx.devices.log(device.id, txt(`[DISK] ${tempGb}GB file temporary & cache lama berhasil dibersihkan. Disk idle 3%.`, `[DISK] Cleaned ${tempGb}GB temporary files. Disk usage dropped to 3%.`));
            rerender();
          } else if (act === 'test_perf') {
            if (!d.startupCleaned || !d.tempCleaned) {
              ctx.audio.play('error');
              ctx.devices.log(device.id, txt('[TEST] Masih lambat! Rapikan startup bloatware DAN bersihkan file temp dulu.', '[TEST] Still sluggish! Clean startup apps AND temp disk space first.'));
              rerender();
              return;
            }
            ctx.audio.play('success');
            d.verified = true;
            device.fixed = true;
            if (ticket) ctx.tickets.markDeviceVerified(ticket.id, ctx.clock.formattedTime, false);
            ctx.devices.log(device.id, txt('[OK] Editor konten terbuka dalam 1.2 detik! Performa workstation kembali prima.', '[OK] Content editor launched in 1.2s! Workstation responsive.'));
            ctx.toast(txt('Performa PC kembali cepat! Kirim Laporan Penyelesaian lalu konfirmasi ke Mbak Nadia.', 'PC optimized! Submit Resolution Report then confirm with Mbak Nadia.'), 'success');
            rerender();
          } else if (act === 'disable_av') {
            applyMistake(txt('Pelanggaran Keamanan! Antivirus perusahaan tidak boleh dimatikan demi performa.', 'Security Violation! Corporate Antivirus must never be disabled.'), 10, true);
          }
        });
      });
      return;
    }

    if (scenario === 'software_install') {
      const softwareName = String(d.softwareName ?? 'DataPulse Studio v3.4');
      const licenseCode = String(d.licenseCode ?? 'LIC-MKT-2026');
      container.innerHTML = `
        <div class="modal-header">
          <div class="modal-title-group">
            <div class="modal-title">${devName}</div>
            <span class="modal-subtitle">${txt('CORPORATE SOFTWARE CENTER & LISENSI', 'CORPORATE SOFTWARE CENTER & LICENSING')}</span>
          </div>
          <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
        </div>
        <div class="modal-body">
          ${renderGlossary(
            'Corporate Software Center menyediakan paket instalasi resmi yang sudah lolos uji keamanan dan lisensi perusahaan.',
            'Corporate Software Center hosts vetted, licensed installers to prevent malware and licensing violations.',
          )}
          <div class="diag-grid">
            <div class="diag-card ${d.licenseChecked ? 'ok' : 'warn'}">
              <div class="diag-title">${txt('Persetujuan Lisensi', 'License Approval')}</div>
              <div class="diag-status ${d.licenseChecked ? 'ok' : 'warn'}">${d.licenseChecked ? `${licenseCode} Valid ✓` : txt('Belum Diverifikasi', 'Unverified')}</div>
            </div>
            <div class="diag-card ${d.diskChecked ? 'ok' : ''}">
              <div class="diag-title">${txt('Cek Ruang Disk & OS', 'Disk & OS Check')}</div>
              <div class="diag-status ${d.diskChecked ? 'ok' : ''}">${d.diskChecked ? txt('112GB Bebas • Win11 x64 OK ✓', '112GB Free • Win11 x64 OK ✓') : txt('Belum Dicek', 'Unchecked')}</div>
            </div>
            <div class="diag-card ${d.installedOfficial ? 'ok' : 'warn'}">
              <div class="diag-title">${softwareName}</div>
              <div class="diag-status ${d.installedOfficial ? 'ok' : 'warn'}">${d.installedOfficial ? txt('Terinstal Resmi ✓', 'Installed Officially ✓') : txt('Belum Terpasang', 'Not Installed')}</div>
            </div>
          </div>
          ${renderLogs(device.logs)}
          ${renderInlineReport(ticket)}
          <div class="action-row">
            <button class="btn-secondary" data-act="check_lic">${txt('Verifikasi Lisensi & Disk', 'Verify License & Disk Space')}</button>
            <button class="btn-primary" data-act="install_corp">${txt('Instal dari Software Center Resmi', 'Install via Corporate Software Center')}</button>
            <button class="btn-success" data-act="verify_sw">${txt('Uji Buka & Aktivasi Lisensi', 'Verify Launch & Activation')}</button>
            <button class="btn-danger" data-act="install_crack">${txt('Unduh Versi Crack Gratis', 'Download Unverified Crack')}</button>
          </div>
        </div>
      `;
      container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
      bindInlineReport(container, ticket, ctx, rerender);
      container.querySelectorAll('[data-act]').forEach((b) => {
        b.addEventListener('click', () => {
          if (!checkAccGuard(ticket)) return;
          const act = (b as HTMLElement).dataset.act;
          if (act === 'check_lic') {
            ctx.audio.play('click');
            d.licenseChecked = true;
            d.diskChecked = true;
            ctx.devices.log(device.id, txt(`[SOP] Lisensi ${licenseCode} terverifikasi. Ruang disk 112GB mencukupi.`, `[SOP] License ${licenseCode} verified. 112GB free disk space confirmed.`));
            rerender();
          } else if (act === 'install_corp') {
            if (!d.licenseChecked) {
              applyMistake(txt('Cek persetujuan lisensi dan kesiapan disk dulu sesuai SOP sebelum menginstal!', 'Verify license approval and disk space first per SOP!'), 4);
              return;
            }
            ctx.audio.play('snap');
            d.installedOfficial = true;
            ctx.devices.log(device.id, txt(`[SW] ${softwareName} selesai diinstal dari repositori internal (signature valid).`, `[SW] Installed ${softwareName} from internal repository (signed).`));
            rerender();
          } else if (act === 'verify_sw') {
            if (!d.installedOfficial) {
              ctx.audio.play('error');
              ctx.devices.log(device.id, txt('[TEST] Aplikasi belum terpasang di workstation.', '[TEST] Software is not installed yet.'));
              rerender();
              return;
            }
            ctx.audio.play('success');
            d.verified = true;
            device.fixed = true;
            if (ticket) ctx.tickets.markDeviceVerified(ticket.id, ctx.clock.formattedTime, false);
            ctx.devices.log(device.id, txt(`[OK] ${softwareName} terbuka lancar dan lisensi ${licenseCode} aktif!`, `[OK] ${softwareName} launched & license ${licenseCode} activated!`));
            ctx.toast(txt('Instalasi berhasil! Kirim Laporan Penyelesaian lalu konfirmasi ke Mas Rizky.', 'Software ready! Submit Resolution Report then confirm with Mas Rizky.'), 'success');
            rerender();
          } else if (act === 'install_crack') {
            applyMistake(txt('PELANGGARAN KEAMANAN! Software bajakan berisiko malware dan melanggar audit lisensi perusahaan!', 'SECURITY VIOLATION! Cracked software risks malware and license audit penalties!'), 14, true);
          }
        });
      });
      return;
    }

    if (scenario === 'access_request') {
      const sharePath = String(d.sharePath ?? '\\\\NAS01\\HRD_Archive');
      const secGroup = String(d.securityGroup ?? 'GRP_HRD_STAFF');
      const driveLetter = String(d.driveLetter ?? 'Z:');
      container.innerHTML = `
        <div class="modal-header">
          <div class="modal-title-group">
            <div class="modal-title">${devName}</div>
            <span class="modal-subtitle">${txt('KONTROL AKSES FOLDER SHARED & NAS', 'SHARED FOLDER ACL & NAS ACCESS')}</span>
          </div>
          <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
        </div>
        <div class="modal-body">
          ${renderGlossary(
            'Prinsip Least Privilege berarti memberi hak akses seminimal mungkin sesuai kebutuhan tugas (grup divisi, bukan Domain Admin).',
            'Least Privilege means granting only the minimum permissions needed for the job (department group, never Domain Admin).',
          )}
          <div class="diag-grid">
            <div class="diag-card ${d.approvalChecked ? 'ok' : 'warn'}">
              <div class="diag-title">${txt('Persetujuan Atasan', 'Manager Approval')}</div>
              <div class="diag-status ${d.approvalChecked ? 'ok' : 'warn'}">${d.approvalChecked ? txt('Disetujui Pak Dodi (HRD) ✓', 'Approved by Pak Dodi (HRD) ✓') : txt('Belum Dicek', 'Unchecked')}</div>
            </div>
            <div class="diag-card ${d.groupAssigned ? 'ok' : 'fault'}">
              <div class="diag-title">${txt('Grup Keamanan AD', 'AD Security Group')}</div>
              <div class="diag-status ${d.groupAssigned ? 'ok' : 'fault'}">${d.groupAssigned ? `${secGroup} ✓` : txt('Belum Ada Akses', 'Not Assigned')}</div>
            </div>
            <div class="diag-card ${d.verified ? 'ok' : ''}">
              <div class="diag-title">${txt(`Mapping Drive ${driveLetter}`, `Drive ${driveLetter} Mapping`)}</div>
              <div class="diag-status ${d.verified ? 'ok' : ''}">${d.verified ? `${sharePath} OK ✓` : txt('Access Denied', 'Access Denied')}</div>
            </div>
          </div>
          ${renderLogs(device.logs)}
          ${renderInlineReport(ticket)}
          <div class="action-row">
            <button class="btn-secondary" data-act="check_appr">${txt('Cek Approval Koordinator HRD', 'Verify HRD Approval')}</button>
            <button class="btn-primary" data-act="grant_hrd">${txt(`Tambahkan ke ${secGroup}`, `Assign ${secGroup}`)}</button>
            <button class="btn-secondary" data-act="map_drive">${txt(`Map Network Drive ${driveLetter}`, `Map Network Drive ${driveLetter}`)}</button>
            <button class="btn-success" data-act="verify_acl">${txt('Uji Baca/Tulis Folder Arsip', 'Test Folder Read/Write')}</button>
            <button class="btn-danger" data-act="grant_admin">${txt('Beri Akses Domain Admin', 'Grant Domain Admin')}</button>
          </div>
        </div>
      `;
      container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
      bindInlineReport(container, ticket, ctx, rerender);
      container.querySelectorAll('[data-act]').forEach((b) => {
        b.addEventListener('click', () => {
          if (!checkAccGuard(ticket)) return;
          const act = (b as HTMLElement).dataset.act;
          if (act === 'check_appr') {
            ctx.audio.play('click');
            d.approvalChecked = true;
            ctx.devices.log(device.id, txt('[SOP] Formulir approval Pak Dodi (HRD) terverifikasi untuk akun fajar.admin.', '[SOP] Verified Pak Dodi (HRD) approval for fajar.admin.'));
            rerender();
          } else if (act === 'grant_hrd') {
            if (!d.approvalChecked) {
              applyMistake(txt('Cek persetujuan atasan dulu sebelum menambahkan hak akses folder sensitif HRD!', 'Verify manager approval before granting access to sensitive HRD folders!'), 5);
              return;
            }
            ctx.audio.play('snap');
            d.groupAssigned = true;
            ctx.devices.log(device.id, txt(`[ACL] Akun fajar.admin ditambahkan ke ${secGroup} (Least Privilege).`, `[ACL] Added fajar.admin to ${secGroup} (Least Privilege).`));
            rerender();
          } else if (act === 'map_drive') {
            ctx.audio.play('click');
            d.driveMapped = true;
            ctx.devices.log(device.id, txt(`[NAS] Network Drive ${driveLetter} dipetakan ke ${sharePath}.`, `[NAS] Mapped Network Drive ${driveLetter} to ${sharePath}.`));
            rerender();
          } else if (act === 'verify_acl') {
            if (!d.groupAssigned || !d.driveMapped) {
              ctx.audio.play('error');
              ctx.devices.log(device.id, txt(`[TEST] Masih Access Denied! Tambahkan ke ${secGroup} dan map Drive ${driveLetter} dulu.`, `[TEST] Still Access Denied! Assign ${secGroup} and map Drive ${driveLetter} first.`));
              rerender();
              return;
            }
            ctx.audio.play('success');
            d.verified = true;
            device.fixed = true;
            if (ticket) ctx.tickets.markDeviceVerified(ticket.id, ctx.clock.formattedTime, false);
            ctx.devices.log(device.id, txt(`[OK] Uji baca/tulis di ${driveLetter} (${sharePath}) berhasil tanpa error!`, `[OK] Read/Write test on ${driveLetter} (${sharePath}) succeeded!`));
            ctx.toast(txt('Akses folder berhasil! Kirim Laporan Penyelesaian lalu konfirmasi ke Mas Fajar.', 'Access granted! Submit Resolution Report then confirm with Mas Fajar.'), 'success');
            rerender();
          } else if (act === 'grant_admin') {
            applyMistake(txt('PELANGGARAN KEAMANAN! Memberikan Domain Admin melanggar prinsip Least Privilege!', 'SECURITY VIOLATION! Granting Domain Admin violates Least Privilege!'), 12, true);
          }
        });
      });
      return;
    }
  }

  // === 8. INTERACTIVE WI-FI 6 ROUTER & WIRELESS AP TROUBLESHOOTING STATION ===
  if (device.kind === 'wifi_router') {
    container.className = 'modal-panel device-theme-lan';
    const d = device.data;
    const ticket = linkedTicket;
    const ssid = String(d.ssid ?? 'NusantaraCorp-5G');
    const targetCh = String(d.targetChannel ?? '5GHz Ch 36');
    const cablesBad = Boolean(d.wanLoose || d.powerLoose);
    const wifiReady =
      !cablesBad && !d.channelCongested && !d.dhcpExhausted && Boolean(d.rebooted);

    container.innerHTML = `
      <div class="modal-header">
        <div class="modal-title-group">
          <div class="modal-title">${devName}</div>
          <span class="modal-subtitle">${txt(`DIAGNOSA ROUTER WI-FI 6 & JARINGAN NIRKABEL (${ssid})`, `WI-FI 6 ROUTER & WIRELESS DIAGNOSTICS (${ssid})`)}</span>
        </div>
        <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
      </div>
      <div class="modal-body">
        ${renderGlossary(
          'Gangguan Wi-Fi kantor bisa berasal dari kabel WAN/daya kendor, interferensi kanal 2.4GHz yang padat, atau DHCP lease pool penuh. Diagnosa dulu sebelum reboot!',
          'Office Wi-Fi drops can stem from loose WAN/power cables, congested 2.4GHz channels, or exhausted DHCP leases. Diagnose first, then reboot!',
        )}
        ${renderWifiRouterWorkbenchHtml(d, typeof d._lastAct === 'string' ? d._lastAct : undefined)}
        <div class="diag-grid">
          <div class="diag-card ${d.cablesInspected ? (cablesBad ? 'fault' : 'ok') : ''}">
            <div class="diag-title">${txt('Kabel WAN & Daya Router', 'WAN & Power Cables')}</div>
            <div class="diag-status ${d.cablesInspected ? (cablesBad ? 'fault' : 'ok') : ''}">
              ${!d.cablesInspected ? txt('Belum Diperiksa', 'Unchecked') : cablesBad ? txt('Kabel WAN/Daya Kendor!', 'WAN/Power Cable Loose!') : txt('Terpasang Rapat (1Gbps WAN) ✓', 'Seated Firmly (1Gbps WAN) ✓')}
            </div>
          </div>
          <div class="diag-card ${d.signalScanned ? (d.channelCongested ? 'fault' : 'ok') : ''}">
            <div class="diag-title">${txt('Spektrum Sinyal & Kanal', 'Signal & Channel Spectrum')}</div>
            <div class="diag-status ${d.signalScanned ? (d.channelCongested ? 'fault' : 'ok') : ''}">
              ${!d.signalScanned ? txt('Belum Dipindai', 'Not Scanned') : d.channelCongested ? txt('2.4GHz Ch 6 Padat (-78 dBm)!', '2.4GHz Ch 6 Congested (-78 dBm)!') : txt(`${targetCh} Bersih (-44 dBm) ✓`, `${targetCh} Clean (-44 dBm) ✓`)}
            </div>
          </div>
          <div class="diag-card ${d.dhcpInspected ? (d.dhcpExhausted ? 'fault' : 'ok') : ''}">
            <div class="diag-title">${txt('DHCP Lease Pool Wi-Fi', 'Wireless DHCP Leases')}</div>
            <div class="diag-status ${d.dhcpInspected ? (d.dhcpExhausted ? 'fault' : 'ok') : ''}">
              ${!d.dhcpInspected ? txt('Belum Dicek', 'Unchecked') : d.dhcpExhausted ? txt('POOL PENUH 100% (240/240)!', 'POOL 100% EXHAUSTED!') : txt('Lease Sehat (42/240 Dipakai) ✓', 'Healthy (42/240 Active) ✓')}
            </div>
          </div>
          <div class="diag-card ${d.verified ? 'ok' : d.rebooted ? 'warn' : 'fault'}">
            <div class="diag-title">${txt('Status Jaringan Wi-Fi', 'Office Wireless Status')}</div>
            <div class="diag-status ${d.verified ? 'ok' : d.rebooted ? 'warn' : 'fault'}">
              ${d.verified ? txt(`${ssid} Online & Stabil ✓`, `${ssid} Online & Stable ✓`) : d.rebooted ? txt('Reboot Selesai — Siap Uji', 'Rebooted — Ready to Test') : txt('Sinyal Tidak Stabil', 'Degraded / Dropping')}
            </div>
          </div>
        </div>
        ${renderLogs(device.logs)}
        ${renderInlineReport(ticket)}
        <div class="action-row">
          <button class="btn-secondary" data-act="check_cables">${d.cablesInspected && cablesBad ? txt('Kencangkan Kabel WAN & Daya', 'Reseat WAN & Power Cables') : txt('Periksa Kabel WAN & Daya', 'Inspect WAN & Power Cables')}</button>
          <button class="btn-secondary" data-act="scan_signal">${d.signalScanned && d.channelCongested ? txt(`Pindah ke ${targetCh}`, `Switch to ${targetCh}`) : txt('Pindai Spektrum Sinyal Wi-Fi', 'Scan Wi-Fi Channel Spectrum')}</button>
          <button class="btn-secondary" data-act="check_dhcp">${d.dhcpInspected && d.dhcpExhausted ? txt('Bersihkan Lease DHCP Penuh', 'Flush Stale DHCP Leases') : txt('Cek Pool DHCP Nirkabel', 'Inspect Wireless DHCP Pool')}</button>
          <button class="btn-primary" data-act="reboot_wifi">${txt('Reboot Router Wi-Fi Kantor', 'Reboot Office Wi-Fi Router')}</button>
          <button class="btn-success" data-act="verify_wifi">${txt('Uji Sinyal & Koneksi Klien', 'Test Signal & Client Link')}</button>
          <button class="btn-danger" data-act="factory_reset">${txt('Factory Reset (Hapus WPA2)', 'Factory Reset (Wipe WPA2)')}</button>
        </div>
      </div>
    `;
    container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
    bindInlineReport(container, ticket, ctx, rerender);
    container.querySelectorAll('[data-act]').forEach((b) => {
      b.addEventListener('click', () => {
        if (!checkAccGuard(ticket)) return;
        const act = (b as HTMLElement).dataset.act || '';
        d._lastAct = act;
        if (act === 'check_cables') {
          if (!d.cablesInspected) {
            ctx.audio.play('click');
            d.cablesInspected = true;
            ctx.devices.log(device.id, cablesBad ? txt('[CABLE] Kabel WAN uplink & adaptor daya router kendor di port belakang!', '[CABLE] Rear WAN uplink / power adapter cable is partially loose!') : txt('[CABLE] Kabel WAN Cat6 & adaptor daya terpasang rapat.', '[CABLE] WAN Cat6 uplink & power cord are firmly seated.'));
          } else if (cablesBad) {
            ctx.audio.playHardwareSfx('rj45_click');
            d.wanLoose = false;
            d.powerLoose = false;
            ctx.devices.log(device.id, txt('[CABLE] Kabel WAN & adaptor daya dipasang rapat kembali. LED WAN menyala stabil.', '[CABLE] Reseated WAN & power cables cleanly. WAN LED solid.'));
          }
          rerender();
        } else if (act === 'scan_signal') {
          if (!d.signalScanned) {
            ctx.audio.play('click');
            d.signalScanned = true;
            ctx.devices.log(device.id, d.channelCongested ? txt(`[RF] Interferensi berat 65% di 2.4GHz Ch 6 (-78 dBm)! Rekomendasi: pindah ke ${targetCh}.`, `[RF] 65% interference on 2.4GHz Ch 6 (-78 dBm)! Switch to clean ${targetCh}.`) : txt(`[RF] Spektrum 5GHz bersih (-44 dBm). Tidak ada interferensi kanal.`, `[RF] 5GHz spectrum is clean (-44 dBm). No channel overlap.`));
          } else if (d.channelCongested) {
            ctx.audio.play('snap');
            d.channelCongested = false;
            ctx.devices.log(device.id, txt(`[RF] Radio Wi-Fi dipindahkan ke ${targetCh}. Interferensi turun ke 4% (-44 dBm).`, `[RF] Switched wireless radio to ${targetCh}. Signal improved to -44 dBm.`));
          }
          rerender();
        } else if (act === 'check_dhcp') {
          if (!d.dhcpInspected) {
            ctx.audio.play('click');
            d.dhcpInspected = true;
            ctx.devices.log(device.id, d.dhcpExhausted ? txt('[DHCP] Pool IP nirkabel 10.50.0.10–.250 penuh 100%! Klien baru ditolak.', '[DHCP] Wireless IP pool 10.50.0.10–.250 is 100% full! New clients blocked.') : txt('[DHCP] Pool IP nirkabel normal (42/240 lease aktif).', '[DHCP] Wireless DHCP pool healthy (42/240 active leases).'));
          } else if (d.dhcpExhausted) {
            ctx.audio.play('snap');
            d.dhcpExhausted = false;
            ctx.devices.log(device.id, txt('[DHCP] 198 lease usang dibersihkan & lease time dioptimalkan ke 4 jam.', '[DHCP] Flushed 198 stale leases & tuned lease time to 4 hours.'));
          }
          rerender();
        } else if (act === 'reboot_wifi') {
          ctx.audio.play('printer_beep');
          d.rebooted = true;
          ctx.devices.log(device.id, txt(`[WIFI] AP-CORP-01 berhasil di-reboot. SSID ${ssid} kembali memancarkan sinyal.`, `[WIFI] AP-CORP-01 rebooted cleanly. SSID ${ssid} broadcasting.`));
          rerender();
        } else if (act === 'verify_wifi') {
          if (!wifiReady) {
            ctx.audio.play('error');
            const hint = cablesBad
              ? txt('Kabel WAN/daya masih kendor! Periksa & kencangkan dulu.', 'WAN/power cable is still loose! Inspect and reseat first.')
              : d.channelCongested
                ? txt(`Kanal masih padat! Pindai spektrum & pindah ke ${targetCh} dulu.`, `Channel still congested! Scan spectrum & switch to ${targetCh} first.`)
                : d.dhcpExhausted
                  ? txt('Pool DHCP masih penuh! Bersihkan stale lease dulu.', 'DHCP pool still exhausted! Flush stale leases first.')
                  : txt('Lakukan Reboot Router Wi-Fi untuk menerapkan konfigurasi baru!', 'Reboot the Office Wi-Fi Router to apply changes!');
            ctx.devices.log(device.id, `[TEST] ${hint}`);
            ctx.toast(hint, 'warn');
            rerender();
            return;
          }
          ctx.audio.play('success');
          d.verified = true;
          device.fixed = true;
          if (ticket) ctx.tickets.markDeviceVerified(ticket.id, ctx.clock.formattedTime, false);
          ctx.devices.log(device.id, txt(`[OK] ${ssid} stabil di -44 dBm, 0% packet loss, DHCP & internet 100% normal!`, `[OK] ${ssid} stable at -44 dBm, 0% loss, DHCP & internet verified!`));
          ctx.toast(txt(`Wi-Fi kantor pulih! Kirim Laporan Penyelesaian lalu konfirmasi ke ${ticket?.reporterName ?? 'pelapor'}.`, `Office Wi-Fi restored! Submit Resolution Report then confirm with ${ticket?.reporterName ?? 'reporter'}.`), 'success');
          rerender();
        } else if (act === 'factory_reset') {
          applyMistake(txt('PELANGGARAN KEAMANAN! Factory Reset menghapus enkripsi WPA2-Enterprise & seluruh VLAN Wi-Fi kantor!', 'SECURITY VIOLATION! Factory Reset wiped WPA2-Enterprise security and office Wi-Fi VLANs!'), 12, true);
        }
      });
    });
    return;
  }

  // === 9. SERVER ROOM COOLING RACK / CRAC-01 (TIMED OVERHEATING DISASTER EVENT) ===
  if (device.kind === 'server_cooling') {
    container.className = 'modal-panel device-theme-ac';
    const ds = ctx.disaster.state;
    const isEmergency = ds.active;
    const countdown = ctx.disaster.formatCountdown();
    const allFixed = ds.ventsCleared && ds.fansRestarted && ds.airflowBalanced;

    container.innerHTML = `
      <div class="modal-header">
        <div class="modal-title-group">
          <div class="modal-title">${devName}</div>
          <span class="modal-subtitle">${isEmergency ? txt(`DARURAT OVERHEAT • SUHU ${ds.rackTempC}°C • SISA ${countdown}`, `OVERHEAT EMERGENCY • ${ds.rackTempC}°C • ${countdown} LEFT`) : txt('MONITORING PENDINGIN RUANG SERVER (CRAC-01)', 'SERVER ROOM PRECISION COOLING (CRAC-01)')}</span>
        </div>
        <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
      </div>
      <div class="modal-body">
        ${renderGlossary(
          'Saat alarm Overheat Ruang Server berbunyi, segera bersihkan ventilasi udara tersumbat, restart kipas pendingin CRAC, dan seimbangkan aliran udara rak sebelum timer habis!',
          'When the Server Room Overheat alarm sounds, clear blocked intake vents, restart CRAC cooling fans, and balance cold-aisle airflow before downtime hits!',
        )}
        <div class="diag-grid">
          <div class="diag-card ${isEmergency ? 'fault' : 'ok'}">
            <div class="diag-title">${txt('Suhu Rak Server', 'Server Rack Temp')}</div>
            <div class="diag-status ${isEmergency ? 'fault' : 'ok'}">${ds.rackTempC}°C ${isEmergency ? txt('(KRITIS!)', '(CRITICAL!)') : txt('(Normal 20-22°C ✓)', '(Nominal 20-22°C ✓)')}</div>
          </div>
          <div class="diag-card ${!isEmergency || ds.ventsCleared ? 'ok' : 'fault'}">
            <div class="diag-title">${txt('1. Ventilasi Intake Rak', '1. Rack Intake Vents')}</div>
            <div class="diag-status ${!isEmergency || ds.ventsCleared ? 'ok' : 'fault'}">${!isEmergency || ds.ventsCleared ? txt('Bersih & Lancar ✓', 'Clear & Unobstructed ✓') : txt('TERSUMBAT DEBU/KABEL!', 'BLOCKED BY DUST/CABLES!')}</div>
          </div>
          <div class="diag-card ${!isEmergency || ds.fansRestarted ? 'ok' : 'fault'}">
            <div class="diag-title">${txt('2. Kipas Pendingin CRAC', '2. CRAC Cooling Fans')}</div>
            <div class="diag-status ${!isEmergency || ds.fansRestarted ? 'ok' : 'fault'}">${!isEmergency || ds.fansRestarted ? txt('3200 RPM Aktif ✓', '3200 RPM Active ✓') : txt('STALL / TERHENTI!', 'STALLED / OFFLINE!')}</div>
          </div>
          <div class="diag-card ${!isEmergency || ds.airflowBalanced ? 'ok' : 'warn'}">
            <div class="diag-title">${txt('3. Baffle Cold-Aisle', '3. Cold-Aisle Airflow')}</div>
            <div class="diag-status ${!isEmergency || ds.airflowBalanced ? 'ok' : 'warn'}">${!isEmergency || ds.airflowBalanced ? txt('Aliran Seimbang ✓', 'Airflow Balanced ✓') : txt('Tekanan Tidak Seimbang', 'Pressure Unbalanced')}</div>
          </div>
        </div>
        ${renderLogs(device.logs)}
        <div class="action-row">
          ${
            isEmergency
              ? `
                <button class="btn-secondary" data-act="clear_vents">${txt('1. Bersihkan Ventilasi Intake', '1. Clear Blocked Intake Vents')}</button>
                <button class="btn-secondary" data-act="restart_fans">${txt('2. Restart Kipas CRAC-01', '2. Restart CRAC-01 Cooling Fans')}</button>
                <button class="btn-primary" data-act="balance_air">${txt('3. Seimbangkan Aliran Cold-Aisle', '3. Balance Cold-Aisle Airflow')}</button>
                <button class="btn-success" data-act="confirm_cool">${txt('Verifikasi Suhu & Matikan Alarm', 'Verify Temp & Silence Alarm')}</button>
                <button class="btn-danger" data-act="kill_servers">${txt('Matikan Paksa Seluruh Server', 'Hard-Shutdown All Servers')}</button>
              `
              : `<button class="btn-secondary" data-act="check_nominal">${txt('Cek Sensor Suhu & Kipas (Rutin)', 'Run Routine Cooling Telemetry')}</button>`
          }
        </div>
      </div>
    `;
    container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
    container.querySelectorAll('[data-act]').forEach((b) => {
      b.addEventListener('click', () => {
        const act = (b as HTMLElement).dataset.act;
        if (act === 'check_nominal') {
          ctx.audio.play('click');
          ctx.devices.log(device.id, txt('[CRAC-01] Semua kipas 3200 RPM normal. Suhu rak stabil di 21°C.', '[CRAC-01] All fans 3200 RPM nominal. Rack temp steady at 21°C.'));
          rerender();
        } else if (act === 'clear_vents') {
          ctx.audio.playHardwareSfx('air_dust');
          ds.ventsCleared = true;
          ctx.devices.log(device.id, txt('[CRAC-01] Sumbatan debu & kabel pada ventilasi intake Rak 1–3 berhasil dibersihkan!', '[CRAC-01] Cleared dust & cable obstructions from Rack 1–3 intake vents!'));
          rerender();
        } else if (act === 'restart_fans') {
          ctx.audio.play('printer_beep');
          ds.fansRestarted = true;
          ctx.devices.log(device.id, txt('[CRAC-01] Blower pendingin CRAC-01 berhasil di-restart dan berputar 3200 RPM!', '[CRAC-01] CRAC-01 cooling blowers restarted and spinning at 3200 RPM!'));
          rerender();
        } else if (act === 'balance_air') {
          ctx.audio.play('snap');
          ds.airflowBalanced = true;
          ctx.devices.log(device.id, txt('[CRAC-01] Baffle cold-aisle diseimbangkan. Udara dingin mengalir merata ke semua blade.', '[CRAC-01] Balanced cold-aisle baffles. Chilled air flowing evenly across all racks.'));
          rerender();
        } else if (act === 'confirm_cool') {
          if (!allFixed) {
            ctx.audio.play('error');
            ctx.devices.log(device.id, txt('[ALARM] Belum aman! Selesaikan ke-3 langkah pendinginan (Ventilasi, Kipas CRAC, dan Cold-Aisle) dulu!', '[ALARM] Not safe yet! Complete all 3 cooling steps (Vents, CRAC Fans, Cold-Aisle) first!'));
            rerender();
            return;
          }
          const res = ctx.disaster.resolve();
          if (res.ok) {
            ctx.audio.play('success');
            device.fixed = true;
            ctx.relationships?.recordIncidentOutcome('disaster_saved', res.bonusRep, ctx.clock.formattedTime);
            const repRes = ctx.career.addReputation(res.bonusRep, 'Prevented Server Room overheat downtime');
            ctx.devices.log(device.id, txt(`[OK] Suhu turun ke 20°C! Alarm dimatikan. Bonus +${res.bonusRep} Reputasi (sisa ${res.secondsLeft}d)!`, `[OK] Rack temp down to 20°C! Alarm silenced. +${res.bonusRep} Bonus Reputation (${res.secondsLeft}s left)!`));
            ctx.toast(txt(`Ruang Server berhasil diselamatkan! +${res.bonusRep} Bonus Reputasi!`, `Server Room saved from downtime! +${res.bonusRep} Bonus Reputation!`), 'success');
            if (repRes.promoted) {
              ctx.toast(i18n.t('promotedToast', { rank: repRes.newRank }), 'success');
            }
          }
          rerender();
        } else if (act === 'kill_servers') {
          applyMistake(txt('KESALAHAN FATAL! Mematikan paksa seluruh server menyebabkan downtime perusahaan!', 'CRITICAL ERROR! Hard-shutting down all production servers caused immediate office downtime!'), 14, true);
        }
      });
    });
    return;
  }

  // === PANTRY COFFEE & LUNCH BREAK LOUNGE ===
  if (device.kind === 'pantry') {
    container.className = 'modal-panel';
    const routine = ctx.routine;
    const isLunch = ctx.clock.isLunchBreak;
    const focusPct = Math.round(routine?.focusEnergy ?? 90);
    const L4 = (idStr: string, enStr: string, jaStr: string, zhStr: string) =>
      i18n.lang === 'id' ? idStr : i18n.lang === 'ja' ? jaStr : i18n.lang === 'zh' ? zhStr : enStr;

    container.innerHTML = `
      <div class="modal-header">
        <div class="modal-title-group">
          <div class="modal-title">${devName}</div>
          <span class="modal-subtitle">${L4('AREA ISTIRAHAT & MAKAN SIANG BEBAS', 'FREE BREAK & LUNCH LOUNGE', 'パントリー・自由休憩エリア', '自由午休与茶水间吧台')} • ${ctx.clock.formattedTime}</span>
        </div>
        <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
      </div>
      <div class="modal-body">
        <div class="detail-box" style="margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <strong>${L4('Fokus & Stamina Kerja', 'Work Focus & Energy', '集中力・コンディション', '专注度与精力')}</strong>
            <span class="badge ${focusPct >= 80 ? 'badge-normal' : 'badge-high'}">${focusPct}%</span>
          </div>
          <div class="rep-bar-track" style="height:8px;margin-bottom:10px;"><div class="rep-bar-fill" style="width:${focusPct}%"></div></div>
          <div style="font-size:13px;color:#cbd5e1;line-height:1.5;">
            ${
              isLunch
                ? L4(
                    'Sekarang jam istirahat siang (12:00–13:00)! Tiket non-mendesak dijeda sementara — silakan makan siang, ngopi, atau keliling ngobrol santai dengan staf kantor.',
                    'It is lunch hour (12:00–13:00)! Non-urgent tickets are paused — enjoy your lunch, grab a coffee, or chat freely with coworkers.',
                    '現在はお昼休み（12:00〜13:00）です！通常チケットは一時停止中。ランチやコーヒー、同僚との雑談を自由に楽しんでください。',
                    '现在是午休时间（12:00–13:00）！非紧急工单已暂停，您可以安心享用午餐、冲杯咖啡或与同事自由聊天。',
                  )
                : L4(
                    'Anda bebas mampir ke Pantry kapan saja untuk menyeduh kopi Nusantara atau istirahat sejenak tanpa mengganggu ritme kerja.',
                    'Drop by the Pantry anytime for a fresh cup of Nusantara coffee or a quick recharge at your own pace.',
                    '勤務中でもいつでもパントリーに立ち寄って、コーヒーでリフレッシュできます。',
                    '工作期间随时可以来茶水间冲杯咖啡或稍作休息，按自己的舒适节奏工作。',
                  )
            }
          </div>
        </div>
        <div class="action-row" style="flex-wrap:wrap;gap:8px;">
          <button type="button" class="btn-secondary" data-pantry="coffee">
            ☕ ${L4('Seduh Kopi Nusantara (+Fokus)', 'Brew Nusantara Coffee (+Focus)', 'コーヒーを淹れる（集中力回復）', '冲一杯努山塔拉咖啡（+专注）')}
          </button>
          <button type="button" class="${isLunch && !routine?.lunchBreakTaken ? 'btn-success' : 'btn-primary'}" data-pantry="lunch">
            🍱 ${L4('Makan Siang & Istirahat (100% Fokus)', 'Enjoy Lunch Break (100% Focus)', 'ランチ休憩をとる（全回復）', '享用午餐并休息（精力全满）')}
          </button>
          ${
            isLunch
              ? `<button type="button" class="btn-secondary" data-pantry="relax20">⏱ ${L4('Santai 20 Menit (+20m)', 'Relax 20 Mins (+20m)', '20分ゆっくり休む (+20分)', '轻松休息20分钟 (+20分)')}</button>`
              : ''
          }
          <button type="button" class="btn-secondary" data-close-btn>${i18n.t('closeEsc')}</button>
        </div>
      </div>
    `;

    container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
    container.querySelector('[data-close-btn]')?.addEventListener('click', ctx.onClose);
    container.querySelectorAll<HTMLElement>('[data-pantry]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.pantry;
        if (act === 'coffee' && routine) {
          const res = routine.takeCoffeeBreak();
          ctx.audio.play('success', 0.6);
          if (res.repBonus > 0) {
            ctx.career.addReputation(res.repBonus, 'Pantry coffee refresh');
          }
          ctx.toast(
            L4(
              `Kopi Nusantara hangat! Fokus naik ke ${Math.round(res.focusEnergy)}%${res.repBonus ? ` (+${res.repBonus} REP)` : ''}.`,
              `Fresh Nusantara coffee! Focus up to ${Math.round(res.focusEnergy)}%${res.repBonus ? ` (+${res.repBonus} REP)` : ''}.`,
              `淹れたてのコーヒー！集中力が${Math.round(res.focusEnergy)}%に回復${res.repBonus ? ` (+${res.repBonus} REP)` : ''}。`,
              `香浓咖啡提神！专注度提升至 ${Math.round(res.focusEnergy)}%${res.repBonus ? ` (+${res.repBonus} REP)` : ''}。`,
            ),
            'success',
          );
          rerender();
        } else if (act === 'lunch' && routine) {
          const res = routine.takeLunchBreak();
          ctx.audio.play('success', 0.72);
          if (res.repBonus > 0) {
            ctx.career.addReputation(res.repBonus, 'Enjoyed lunch break');
          }
          ctx.toast(
            L4(
              `Makan siang nikmat! Fokus penuh 100%${res.repBonus ? ` (+${res.repBonus} REP)` : ''}.`,
              `Refreshing lunch break! Focus restored to 100%${res.repBonus ? ` (+${res.repBonus} REP)` : ''}.`,
              `美味しいランチでリフレッシュ！集中力100%回復${res.repBonus ? ` (+${res.repBonus} REP)` : ''}。`,
              `午餐愉快！精力恢复至100%${res.repBonus ? ` (+${res.repBonus} REP)` : ''}。`,
            ),
            'success',
          );
          rerender();
        } else if (act === 'relax20') {
          ctx.clock.advanceMinutes(20);
          ctx.audio.play('click', 0.5);
          ctx.toast(
            L4(
              `Beristirahat santai 20 menit. Sekarang pukul ${ctx.clock.formattedTime}.`,
              `Relaxed for 20 minutes. Office clock is now ${ctx.clock.formattedTime}.`,
              `20分間のんびり休憩しました。現在時刻 ${ctx.clock.formattedTime}。`,
              `轻松休息了20分钟，现在时间 ${ctx.clock.formattedTime}。`,
            ),
            'info',
          );
          rerender();
        }
      });
    });
    return;
  }
}

export function renderNpcDialogueUI(
  container: HTMLElement,
  npc: NpcProfile,
  npcState: NpcState,
  ctx: DeviceUIContext,
  overrideSpeech?: string,
): void {
  container.className = 'modal-panel';

  const rel = ctx.relationships;
  const personality = getNpcPersonality(npc.id);
  const pMeta = PERSONALITY_META[personality];
  const npcRel = rel?.getNpcState(npc.id);
  const trustScore = Math.round(npcRel?.trust ?? 52);
  const trustTier = getTrustTier(trustScore);

  const relatedTickets = ctx.tickets.tickets.filter((t) => t.reporterId === npc.id);
  const activeTicket = ctx.tickets.getActiveTicket();

  const confirmable = relatedTickets.find(
    (t) =>
      (t.status === 'Resolved' || t.status === 'Escalated') &&
      t.resolutionReportSubmitted &&
      !t.reporterConfirmed,
  );
  const needReport = relatedTickets.find(
    (t) =>
      (t.status === 'Resolved' || t.status === 'Escalated') &&
      !t.resolutionReportSubmitted,
  );
  const inProgressTicket = relatedTickets.find((t) => t.status === 'In Progress');
  const incomingTicket = relatedTickets.find((t) => t.status === 'Incoming');
  const openUserTicket = inProgressTicket ?? incomingTicket;
  const activeCheckIn =
    ctx.routine?.checkIn &&
    ctx.routine.checkIn.status === 'active' &&
    ctx.routine.checkIn.speakerId === npc.id
      ? ctx.routine.checkIn
      : null;
  const confirmableProject = ctx.projects?.getConfirmableProjectForNpc(npc.id) ?? null;

  const baseGreeting = rel
    ? rel.getDynamicGreeting(npc, ctx.career.state.reputation)
    : i18n.loc(npc.greeting);

  let speech = overrideSpeech ?? baseGreeting;
  if (!overrideSpeech) {
    if (confirmable) {
      const onTimeNow = ctx.clock.currentMinute <= confirmable.deadlineMinute;
      if (personality === 'rushed_impatient' && !onTimeNow) {
        speech = `${i18n.loc(npc.confirmQuote)}\n\n${L4(
          '(Agak telat dari deadline, tapi syukurlah akhirnya beres juga.)',
          '(A bit past my deadline, though I’m relieved it’s finally working.)',
          '（少し締切を過ぎましたが、直ってホッとしました。）',
          '（虽然稍微过了截止时间，但总算修好了，松了一口气。）',
        )}`;
      } else if (trustScore >= 75) {
        speech = `${i18n.loc(npc.confirmQuote)}\n\n${L4(
          'Kerja kamu makin bisa diandalkan — saya pasti kasih feedback positif ke Bu Maya!',
          'You’re getting so reliable — I’ll definitely pass great feedback to Maya!',
          '本当に頼りになりますね！マヤ部長にも良い評価を伝えておきます！',
          '你越来越靠谱了——我一定会向 Maya 主管大力表扬你！',
        )}`;
      } else {
        speech = i18n.loc(npc.confirmQuote);
      }
    } else if (confirmableProject) {
      const prjTitle = i18n.loc(confirmableProject.project.title);
      speech = L4(
        `Wah, progres proyek ${confirmableProject.project.id} (${prjTitle}) sudah sampai tahap konfirmasi! Saya sudah cek hasilnya dan berjalan sangat rapi. Silakan lanjut kirim laporan proyek di NusaOS ya!`,
        `Great work on project ${confirmableProject.project.id} (${prjTitle})! I’ve verified the rollout and everything works smoothly. Please submit your final project report in NusaOS!`,
        `プロジェクト ${confirmableProject.project.id}（${prjTitle}）の進捗バッチリですね！動作も良好です。NusaOSで完了レポートを提出してください！`,
        `项目 ${confirmableProject.project.id}（${prjTitle}）完成得很出色！我已核验一切正常，请在 NusaOS 提交最终结项报告！`,
      );
    } else if (needReport) {
      speech = isId()
        ? 'Wah terima kasih sudah dicek! Kalau laporannya sudah dicatat di sistem (Laporan Penyelesaian), kabari saya lagi ya biar saya konfirmasi.'
        : 'Thanks for checking it! Once you log the Resolution Report in the system, let me know so I can confirm.';
    } else if (activeCheckIn) {
      speech = `${i18n.loc(activeCheckIn.message)}\n\n${i18n.loc(activeCheckIn.advice)}`;
    } else if (npc.id === 'mas_arif' && activeTicket) {
      const offer = L4(
        `Saya lihat kamu sedang pegang tiket ${activeTicket.id}. Coba cek gejala & log-nya dulu, kalau buntu klik tombol "Minta Arahan Senior" di bawah biar saya bantu arahkan.`,
        `I see you're on ticket ${activeTicket.id}. Check the symptoms and logs first—if you get stuck, click "Ask Senior Guidance" below and I'll point you in the right direction.`,
        `チケット ${activeTicket.id} を対応中だね。まず症状とログを確認してみて、行き詰まったら下の「先輩に助言を求める」で相談してね。`,
        `我看你正在处理工单 ${activeTicket.id}。先观察症状和日志，如果卡住了，点下方“向资深前辈请教”，我来给你指明排查方向。`,
      );
      speech = `${baseGreeting}\n\n"${offer}"`;
    } else if (inProgressTicket) {
      const clue = inProgressTicket.reporterClue ?? npc.clueByTicket[inProgressTicket.id];
      const waitMins = ctx.clock.currentMinute - inProgressTicket.arrivedMinute;
      const isDragging = waitMins >= 25 || ctx.clock.currentMinute > inProgressTicket.deadlineMinute;
      const dragNote = isDragging
        ? personality === 'rushed_impatient' || personality === 'grumpy_toxic'
          ? `\n\n${L4(
              '("Duh Mas, ini sudah cukup lama lho ketahan. Kerjaan saya jadi ikut molor semua nih...")',
              '("Honestly, this has been stuck for a while now. My whole schedule is slipping...")',
              '（「もう結構待っているんですが…作業が全部押してしまっています…」）',
              '（“这都卡了好一阵子了，我手头的活全被拖延了……”）',
            )}`
          : personality === 'non_technical'
            ? `\n\n${L4(
                '("Maaf ya saya agak bingung jelasinnya, tadi sempet klik-klik tapi lupa klik apa aja...")',
                '("Sorry, I’m a bit flustered—I clicked a few things earlier and honestly forgot what popped up...")',
                '（「すみません、さっき色々押しちゃって何が出たか忘れちゃって…」）',
                '（“不好意思我有点懵，刚才乱点了几下，真忘了弹出什么提示了……”）',
              )}`
            : personality === 'shirker'
              ? `\n\n${L4(
                  '("Eh aku nggak utak-atik apa-apa lagi ya sambil nunggu, takut malah makin rusak.")',
                  '("Hey, I didn’t touch anything else while waiting—didn’t want to break it more.")',
                  '（「待ってる間は何も触ってないからね、余計壊れたら困るし。」）',
                  '（“等你的这段时间我可啥都没碰啊，免得越弄越坏。”）',
                )}`
              : ''
        : '';

      if (personality === 'non_technical' && rel && !rel.hasClarifiedTicket(inProgressTicket.id)) {
        speech = `${baseGreeting}\n\n"${rel.getVagueNonTechSymptom(inProgressTicket)}"${dragNote}`;
      } else if (clue) {
        speech = `${baseGreeting}\n\n"${i18n.loc(clue)}"${dragNote}`;
      }
    } else if (incomingTicket) {
      const waitMins = ctx.clock.currentMinute - incomingTicket.arrivedMinute;
      const urgencyNote =
        personality === 'rushed_impatient' || personality === 'grumpy_toxic' || waitMins >= 20
          ? L4(
              ' Tolong segera di-ACC ya, deadline kerjaan saya mepet!',
              ' Please ACC it ASAP, my deadline is super tight!',
              ' 締切が近いので早めにACCお願いします！',
              ' 我这边截止时间很紧，麻烦尽快接单处理！',
            )
          : '';
      speech = `${baseGreeting}\n\n"${i18n.t('npcNeedAccFirst', { id: incomingTicket.id })}${urgencyNote}"`;
    } else if (ctx.routine) {
      if (rel) {
        const gossip = rel.getOfficeGossipLine(
          npc.id,
          ctx.career.state.reputation,
          ctx.career.state.warnings,
          ctx.clock.isLunchBreak,
          ctx.routine.dayNumber,
        );
        speech = `${baseGreeting}\n\n"${gossip}"`;
      } else {
        const chatter = ctx.routine.pickAmbientChatter(npc.id.length + ctx.routine.dayNumber);
        speech = `${baseGreeting}\n\n"${i18n.loc(chatter)}"`;
      }
    }
  }

  // Determine personality-specific communication / role action buttons
  let commButtonsHtml = '';
  const canCommOnTicket = Boolean(
    rel && openUserTicket && !confirmable && !rel.hasCommunicatedOnTicket(openUserTicket.id),
  );

  if (canCommOnTicket && openUserTicket) {
    if (personality === 'non_technical') {
      commButtonsHtml = `
        <button class="btn-primary" data-comm="clarify_patient">${L4('Tanya Gejala Pelan-Pelan (Bahasa Awam)', 'Ask Patiently in Plain Language', '優しく分かりやすく症状を聞く', '用通俗语言耐心询问症状')}</button>
        <button class="btn-secondary" data-comm="use_jargon_rush">${L4('Tanya Cepat Pakai Istilah Teknis', 'Rush with Technical Jargon', '専門用語で急かす', '用专业术语催促说明')}</button>
      `;
    } else if (personality === 'rushed_impatient') {
      commButtonsHtml = `
        <button class="btn-primary" data-comm="reassure_eta">${L4('Tenangkan & Kasih Estimasi Waktu', 'Reassure & Give Clear ETA', '安心させて見通し(SLA)を伝える', '安抚情绪并给出明确预计时间')}</button>
        <button class="btn-secondary" data-comm="dismissive_wait">${L4('Suruh Tunggu Antrean Saja', 'Tell Them to Wait in Queue', '順番待ちだと突き放す', '让对方按队列干等')}</button>
      `;
    } else if (personality === 'grumpy_toxic') {
      commButtonsHtml = `
        <button class="btn-primary" data-comm="deescalate_calm">${L4('Tanggapi Tenang & Fokus Cek Masalah', 'Stay Calm & Focus on the Fix', '冷静に対応して調査へ進む', '冷静安抚并专注排查')}</button>
        <button class="btn-secondary" data-comm="snap_back">${L4('Balas Ketus ("Jangan Salahin IT Terus")', 'Snap Back ("Stop Blaming IT")', '言い返す（「ITのせいにしないで」）', '顶回去（“别总怪 IT”）')}</button>
      `;
    } else if (personality === 'shirker') {
      commButtonsHtml = `
        <button class="btn-primary" data-comm="call_out_politely">${L4('Tanya Kronologi Sebenarnya Secara Halus', 'Politely Press for What Actually Happened', '経緯を丁寧に聞き出す', '委婉追问实际操作经过')}</button>
        <button class="btn-secondary" data-comm="let_slide">${L4('Iya-in Saja & Langsung Cek PC', 'Let It Slide & Check the PC', '流してそのままPCを見る', '算了不计较，直接查电脑')}</button>
      `;
    } else if (personality === 'patient_cooperative') {
      commButtonsHtml = `
        <button class="btn-primary" data-comm="warm_update">${L4('Kasih Update Progres Ramah', 'Give Friendly Progress Update', '丁寧に進捗を共有する', '礼貌同步排查进度')}</button>
        <button class="btn-secondary" data-comm="curt_reply">${L4('Jawab Singkat Saja', 'Give Brief Curt Reply', 'そっけなく返答する', '简短冷淡回复')}</button>
      `;
    }
  }

  let roleButtonsHtml = '';
  if (personality === 'senior_mentor' && rel) {
    const label = activeTicket
      ? L4(
          `Tanya Mas Arif (${activeTicket.id})`,
          `Consult Mas Arif (${activeTicket.id})`,
          `先輩に相談する (${activeTicket.id})`,
          `向 Arif 请教 (${activeTicket.id})`,
        )
      : L4(
          'Ngobrol Prioritas & Kerja',
          'Talk Priorities & Work',
          '優先度と仕事を相談',
          '聊工作优先级',
        );
    roleButtonsHtml = `<button class="btn-primary" data-ask-senior>${label}</button>`;
  } else if (personality === 'supervisor_evaluator' && rel) {
    roleButtonsHtml = `<button class="btn-primary" data-sup-eval>${L4('Cek Evaluasi Kinerja & Status SP', 'Check Performance & Standing', '評価とステータスを確認', '查看绩效与评价状态')}</button>`;
  } else if ((personality === 'helpful_coworker' || personality === 'brown_noser') && rel) {
    roleButtonsHtml = `<button class="btn-primary" data-coworker-tip>${
      personality === 'brown_noser'
        ? L4('Dengerin Info Lantai & Mood Bu Maya', 'Hear Floor Talk & Maya’s Mood', 'フロアの噂・上司の様子を聞く', '打听楼层动向与主管态度')
        : L4('Tanya Kondisi Lantai / Tips Rekan', 'Ask Floor Intel / Teammate Tip', '同僚から情報・ヒントを聞く', '向同事打听动态与技巧')
    }</button>`;
  }

  const stateKey = npcState === 'SittingDown' ? 'state_Sitting' : `state_${npcState}`;
  const stateBadge = i18n.t(stateKey);

  const npcMemories = rel ? rel.getNpcMemories(npc.id) : [];
  const disruptedByPlayer = Boolean(ctx.physical && ctx.physical.getDisruptedNpcIds(ctx.devices).has(npc.id));
  const memoryHtml =
    npcMemories.length > 0
      ? `
        <div class="npc-memory-box">
          <div class="hud-label">${L4('INGATAN INTERAKSI TERAKHIR', 'RECENT INTERACTION MEMORY', '最近のやり取り記憶', '近期互动记忆')}</div>
          ${npcMemories.map((m) => `<div class="npc-memory-item"><span>[${m.time}]</span> ${m.note}</div>`).join('')}
        </div>
      `
      : '';
  const disruptedHtml = disruptedByPlayer
    ? `
        <div class="npc-disrupt-alert">
          ⚠ ${L4('Perangkat di meja ini sedang terganggu secara fisik (kabel power/LAN/display/periferal terlepas)!', 'This workstation currently has a physical fault (power/LAN/display/peripheral disconnected)!', 'この席のPCは物理接続（電源/LAN/映像）に異常があります！', '该员工工位电脑存在物理连接异常（电源/网线/视频线未接好）！')}
        </div>
      `
    : '';

  container.innerHTML = `
    <div class="modal-header">
      <div class="modal-title-group">
        <div class="modal-title">${npc.name}</div>
        <span class="modal-subtitle">${i18n.loc(npc.role).toUpperCase()} • ${i18n.loc(npc.department).toUpperCase()}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;">
          <span class="badge badge-normal">${i18n.t('npcStateLabel')}: ${stateBadge}</span>
          <span class="badge" style="background:rgba(15,23,42,0.75);border:1px solid ${pMeta.accent};color:${pMeta.accent};">${i18n.loc(pMeta.badge)}</span>
          <span class="badge" style="background:rgba(15,23,42,0.75);border:1px solid ${trustTier.color};color:${trustTier.color};">${L4('Kepercayaan', 'Trust', '信頼', '信任')}: ${trustScore}% • ${i18n.loc(trustTier.label)}</span>
        </div>
      </div>
      <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
    </div>
    <div class="modal-body">
      ${disruptedHtml}
      <div class="detail-box" style="font-size:15px;line-height:1.55;white-space:pre-line;">
        ${speech}
      </div>
      ${memoryHtml}
      <div class="action-row" style="flex-wrap:wrap;">
        ${
          confirmableProject
            ? `<button class="btn-success" data-confirm-project="${confirmableProject.project.id}">${L4(`Konfirmasi Proyek (${confirmableProject.project.id})`, `Sign Off Project (${confirmableProject.project.id})`, `プロジェクト承認 (${confirmableProject.project.id})`, `确认项目验收 (${confirmableProject.project.id})`)}</button>`
            : ''
        }
        ${
          activeCheckIn && !confirmable
            ? `<button class="btn-success" data-complete-checkin>${i18n.loc(activeCheckIn.replyLabel)}</button>`
            : ''
        }
        ${
          confirmable
            ? `<button class="btn-success" data-confirm="${confirmable.id}">${i18n.t('npcConfirmBtn', { id: confirmable.id })}</button>`
            : ''
        }
        ${commButtonsHtml}
        ${roleButtonsHtml}
        ${
          incomingTicket && !confirmable
            ? `<button class="btn-secondary" data-remind>${i18n.t('npcRemindBtn', { id: incomingTicket.id })}</button>`
            : ''
        }
        <button class="btn-secondary" data-close-btn>${i18n.t('endConvo')}</button>
      </div>
    </div>
  `;

  container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
  container.querySelector('[data-close-btn]')?.addEventListener('click', ctx.onClose);

  container.querySelectorAll<HTMLElement>('[data-comm]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!rel) return;
      const kind = btn.dataset.comm as CommChoiceKind;
      const res = rel.recordCommunicationChoice(
        npc,
        kind,
        openUserTicket?.id ?? null,
        ctx.clock.formattedTime,
      );
      if (res.repDelta > 0) {
        ctx.audio.play('success', 0.68);
        const repRes = ctx.career.addReputation(res.repDelta, `Communication with ${npc.name}`);
        ctx.toast(
          L4(
            `${npc.name}: Kepercayaan +${res.trustDelta}% • +${res.repDelta} REP`,
            `${npc.name}: Trust +${res.trustDelta}% • +${res.repDelta} REP`,
            `${npc.name}：信頼 +${res.trustDelta}% • +${res.repDelta} REP`,
            `${npc.name}：信任度 +${res.trustDelta}% • +${res.repDelta} REP`,
          ),
          'success',
        );
        if (repRes.promoted) {
          ctx.toast(i18n.t('promotedToast', { rank: repRes.newRank }), 'success');
        }
      } else if (res.repDelta < 0) {
        ctx.audio.play('error', 0.58);
        ctx.career.addReputation(res.repDelta, `Poor communication with ${npc.name}`);
        ctx.toast(
          L4(
            `${npc.name}: Kepercayaan ${res.trustDelta}% • ${res.repDelta} REP`,
            `${npc.name}: Trust ${res.trustDelta}% • ${res.repDelta} REP`,
            `${npc.name}：信頼 ${res.trustDelta}% • ${res.repDelta} REP`,
            `${npc.name}：信任度 ${res.trustDelta}% • ${res.repDelta} REP`,
          ),
          'warn',
        );
      }

      let nextSpeech = i18n.loc(res.reply);
      if (kind === 'clarify_patient' && openUserTicket) {
        const clue = openUserTicket.reporterClue ?? npc.clueByTicket[openUserTicket.id];
        if (clue) {
          nextSpeech += `\n\n🔍 [${L4('Petunjuk Gejala Jelas', 'Clarified Symptom Clue', '明確になった手がかり', '明确后的关键线索')}]: "${i18n.loc(clue)}"`;
        }
      }
      ctx.onStateChanged();
      renderNpcDialogueUI(container, npc, npcState, ctx, nextSpeech);
    });
  });

  container.querySelector('[data-ask-senior]')?.addEventListener('click', () => {
    if (!rel) return;
    const targetDev = activeTicket ? ctx.devices.get(activeTicket.targetDeviceId) : undefined;
    const hasInitialCheck = !targetDev || targetDev.logs.length > 1 || activeTicket?.status !== 'In Progress';
    const nudgeKey = activeTicket ? `arif_nudged_${activeTicket.id}` : '';
    const alreadyNudged = Boolean(nudgeKey && container.dataset[nudgeKey] === '1');

    if (activeTicket && !hasInitialCheck && !alreadyNudged) {
      container.dataset[nudgeKey] = '1';
      ctx.audio.play('click', 0.55);
      const busyNudge = L4(
        `⏳ [Mas Arif — Sedang cek log switch]:\n"Sebentar ya, saya lagi beresin alert port switch dulu. Kamu coba samperin ${i18n.loc(activeTicket.location)} dan lakukan pengecekan awal sendiri dulu (fisik/kabel/log). Kalau udah dicek tapi masih buntu, klik lagi tombol konsultasi di bawah — saya bantu arahkan."`,
        `⏳ [Mas Arif — Checking switch logs]:\n"Hold on, I’m clearing a switch port alert right now. Head over to ${i18n.loc(activeTicket.location)} and run an initial check yourself first (physical/cables/logs). If you’re still stuck after looking, ask me again and I’ll walk you through it."`,
        `⏳ [アリフ先輩 — スイッチログ確認中]：\n「ちょっと待って、今スイッチのログ確認中なんだ。まず ${i18n.loc(activeTicket.location)} で自分で初期確認（物理・ケーブル・ログ）をしてきて。それでも詰まったらもう一度聞いて。」`,
        `⏳ [Arif 前辈 — 正在查交换机日志]：\n“等一下，我这边正处理交换机告警。你先去 ${i18n.loc(activeTicket.location)} 自己做一轮基础排查（线缆/硬件/日志），查完还是卡住再点下面问我。”`,
      );
      renderNpcDialogueUI(container, npc, npcState, ctx, busyNudge);
      return;
    }

    const res = rel.recordSeniorGuidance(activeTicket, ctx.clock.formattedTime);
    ctx.audio.play(res.alreadyAsked ? 'click' : 'success', 0.68);
    if (!res.alreadyAsked && res.repDelta > 0) {
      const repRes = ctx.career.addReputation(res.repDelta, 'Consulted Senior IT Mentor');
      ctx.toast(
        L4(
          `Arahan Mas Arif diterima! Kepercayaan Tim +5% • +${res.repDelta} REP`,
          `Mas Arif’s guidance logged! Team Trust +5% • +${res.repDelta} REP`,
          `アリフ先輩の助言を受領！チーム信頼 +5% • +${res.repDelta} REP`,
          `已获 Arif 前辈指导！团队信任 +5% • +${res.repDelta} REP`,
        ),
        'success',
      );
      if (repRes.promoted) {
        ctx.toast(i18n.t('promotedToast', { rank: repRes.newRank }), 'success');
      }
    }
    ctx.onStateChanged();
    renderNpcDialogueUI(
      container,
      npc,
      npcState,
      ctx,
      `🧭 [${L4('Arahan Mas Arif', 'Mas Arif’s Guidance', 'アリフ先輩のアドバイス', 'Arif 前辈指导')}]:\n${i18n.loc(res.advice)}`,
    );
  });

  container.querySelector('[data-sup-eval]')?.addEventListener('click', () => {
    if (!rel) return;
    ctx.audio.play('click', 0.55);
    const { strongest, weakest } = rel.getStrongestAndWeakestPillars();
    const clearance = ctx.career.getAccessClearance();
    const reqs = ctx.career.getNextPromotionRequirements();
    const nextRank = ctx.career.nextRank;
    const trackMeta = CAREER_TRACKS[ctx.career.state.selectedTrack];
    const reqSummary =
      nextRank && reqs.length > 0
        ? reqs
            .map((r) => `${r.met ? '✓' : '○'} ${i18n.loc(r.label)}: ${r.current}/${r.required}`)
            .join('\n')
        : L4('Anda sudah mencapai jabatan tertinggi di jalur ini!', 'You have reached the top tier on this track!', 'このキャリアパスの最高職位に到達しています！', '您已达到该职业路线的最高职级！');

    const evalSpeech = L4(
      `Evaluasi Kinerja Anda saat ini:\n• Jabatan: ${ctx.career.currentRankTitle} (Jalur: ${i18n.loc(trackMeta.name)})\n• Kepercayaan Supervisor: ${rel.supervisorTrust}% | Reputasi: ${ctx.career.state.reputation} REP\n• Kekuatan Utama: ${i18n.loc(PILLAR_LABELS[strongest])} (${rel.pillars[strongest]}%)\n• Perlu Ditingkatkan: ${i18n.loc(PILLAR_LABELS[weakest])} (${rel.pillars[weakest]}%)\n• Status Akses: ${i18n.loc(clearance.summary)}\n\nSyarat Promosi (${nextRank ? i18n.loc(nextRank.title) : 'MAX'}):\n${reqSummary}`,
      `Your Current Performance Evaluation:\n• Position: ${ctx.career.currentRankTitle} (Track: ${i18n.loc(trackMeta.name)})\n• Supervisor Trust: ${rel.supervisorTrust}% | Reputation: ${ctx.career.state.reputation} REP\n• Top Strength: ${i18n.loc(PILLAR_LABELS[strongest])} (${rel.pillars[strongest]}%)\n• Area to Improve: ${i18n.loc(PILLAR_LABELS[weakest])} (${rel.pillars[weakest]}%)\n• Clearance: ${i18n.loc(clearance.summary)}\n\nNext Promotion (${nextRank ? i18n.loc(nextRank.title) : 'MAX'}):\n${reqSummary}`,
      `現在の業務評価レポート：\n• 職位：${ctx.career.currentRankTitle}（コース：${i18n.loc(trackMeta.name)}）\n• 上司信頼度：${rel.supervisorTrust}% ｜ 社内評価：${ctx.career.state.reputation} REP\n• 強み：${i18n.loc(PILLAR_LABELS[strongest])}（${rel.pillars[strongest]}%）\n• 改善点：${i18n.loc(PILLAR_LABELS[weakest])}（${rel.pillars[weakest]}%）\n• 権限：${i18n.loc(clearance.summary)}\n\n次の昇進条件（${nextRank ? i18n.loc(nextRank.title) : 'MAX'}）：\n${reqSummary}`,
      `您当前的绩效评估报告：\n• 当前职位：${ctx.career.currentRankTitle}（方向：${i18n.loc(trackMeta.name)}）\n• 主管信任度：${rel.supervisorTrust}% ｜ 声誉：${ctx.career.state.reputation} REP\n• 核心优势：${i18n.loc(PILLAR_LABELS[strongest])}（${rel.pillars[strongest]}%）\n• 待提升项：${i18n.loc(PILLAR_LABELS[weakest])}（${rel.pillars[weakest]}%）\n• 任务权限：${i18n.loc(clearance.summary)}\n\n下一级晋升条件（${nextRank ? i18n.loc(nextRank.title) : 'MAX'}）：\n${reqSummary}`,
    );
    renderNpcDialogueUI(container, npc, npcState, ctx, evalSpeech);
  });

  container.querySelector('[data-coworker-tip]')?.addEventListener('click', () => {
    if (!rel) return;
    const res = rel.recordCoworkerAssist(npc, activeTicket, ctx.clock.formattedTime);
    ctx.audio.play(res.alreadyHelped ? 'click' : 'success', 0.65);
    if (!res.alreadyHelped && res.repDelta > 0) {
      const repRes = ctx.career.addReputation(res.repDelta, `Teamwork with ${npc.name}`);
      ctx.toast(
        L4(
          `Info dari ${npc.name}! Kepercayaan +5% • +${res.repDelta} REP`,
          `Intel from ${npc.name}! Trust +5% • +${res.repDelta} REP`,
          `${npc.name}から情報共有！信頼 +5% • +${res.repDelta} REP`,
          `获得 ${npc.name} 的实用信息！信任 +5% • +${res.repDelta} REP`,
        ),
        'success',
      );
      if (repRes.promoted) {
        ctx.toast(i18n.t('promotedToast', { rank: repRes.newRank }), 'success');
      }
    }
    ctx.onStateChanged();
    renderNpcDialogueUI(container, npc, npcState, ctx, `🤝 ${i18n.loc(res.tip)}`);
  });

  container.querySelector('[data-confirm-project]')?.addEventListener('click', () => {
    ctx.audio.play('success', 0.72);
    ctx.notifyProjectEvent?.('npc_project_confirm', npc.id, `Confirmed by ${npc.name}`);
    ctx.onStateChanged();
    ctx.onClose();
  });
  container.querySelector('[data-complete-checkin]')?.addEventListener('click', () => {
    if (!ctx.routine) return;
    const res = ctx.routine.completeCheckIn();
    if (res.ok) {
      ctx.audio.play('success', 0.72);
      rel?.adjustNpcTrust(npc.id, 4);
      rel?.adjustPillar('communication', 3);
      const repRes = ctx.career.addReputation(res.repReward, `Mid-day sync with ${res.speakerName}`);
      ctx.toast(
        i18n.t('checkInDoneToast', { name: res.speakerName, rep: res.repReward }),
        'success',
      );
      if (repRes.promoted) {
        ctx.toast(i18n.t('promotedToast', { rank: repRes.newRank }), 'success');
      }
      ctx.onStateChanged();
      ctx.onClose();
    }
  });
  container.querySelector('[data-remind]')?.addEventListener('click', () => {
    ctx.audio.play('click');
    ctx.toast(i18n.t('npcRemindToast'), 'info');
    ctx.onClose();
  });
  container.querySelector('[data-confirm]')?.addEventListener('click', (e) => {
    const tid = (e.currentTarget as HTMLElement).dataset.confirm!;
    if (ctx.tickets.confirmByReporter(tid, ctx.clock.formattedTime)) {
      ctx.audio.play('success');
      ctx.toast(i18n.t('npcConfirmToast', { name: npc.name, id: tid }), 'success');
      ctx.onStateChanged();
      ctx.onClose();
    }
  });
}
