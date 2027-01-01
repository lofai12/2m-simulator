import type { OfficeAudio } from '../../audio';
import type { CareerSystem } from '../../career';
import type { OfficeClock } from '../../clock';
import { dt } from '../../desktop/desktop-i18n';
import { DesktopOSState } from '../../desktop/desktop-state';
import type { DesktopAppId, SecurityIncidentCase } from '../../desktop/desktop-types';
import type { DeviceManager } from '../../devices';
import { i18n } from '../../i18n';
import type { TicketSystem } from '../../tickets';
import type { ITProject, ITProjectSystem, ProjectEventType } from '../../projects';
import type { RelationshipSystem } from '../../relationships';
import type { InventoryProcurementSystem } from '../../inventory';
import type { InfrastructureSystem } from '../../infrastructure';
import type { OfficeCommsSystem } from '../../office-comms';
import type { CascadeIncidentSystem } from '../../cascade';
import type { OfficePhysicalSystem } from '../../hardware/office-physical';
import type { DifficultyManager } from '../../learning/difficulty';
import {
  bindHintWidget,
  buildTicketHints,
  renderHintWidgetHtml,
  type ProgressiveHintManager,
} from '../../learning/progressive-hints';
import { bindSmartLearningCards, renderSmartLearningCardHtml } from '../../learning/smart-learning';
import type { Ticket } from '../../types';
import { escapeHtml } from '../../utils/html';
import type { TicketUIActions } from '../ticket-ui';

export interface DesktopAppContext {
  os: DesktopOSState;
  tickets: TicketSystem;
  devices: DeviceManager;
  career: CareerSystem;
  relationships?: RelationshipSystem;
  inventory?: InventoryProcurementSystem;
  infra?: InfrastructureSystem;
  comms?: OfficeCommsSystem;
  cascade?: CascadeIncidentSystem;
  physical?: OfficePhysicalSystem;
  difficulty?: DifficultyManager;
  hints?: ProgressiveHintManager;
  clock: OfficeClock;
  audio: OfficeAudio;
  projects?: ITProjectSystem;
  dayNumber?: number;
  ticketActions: Omit<TicketUIActions, 'onCloseModal'>;
  openApp: (id: DesktopAppId) => void;
  rerender: () => void;
  toast: (msg: string, variant?: 'info' | 'success' | 'warn' | 'error') => void;
  notifyProjectEvent?: (event: ProjectEventType, targetId?: string, detailNote?: string) => void;
  onProjectStateChanged?: () => void;
  onProjectRiskTriggered?: (project: ITProject, consequenceText: string) => void;
  onProjectCompleted?: (project: ITProject, repReward: number, bonusPayIdr: number) => void;
  onCyberIncidentCompleted?: (inc: SecurityIncidentCase, outcome: 'success' | 'escalated' | 'dismissed_fp') => void;
}

function statusBadgeClass(status: Ticket['status']): string {
  switch (status) {
    case 'Incoming':
    case 'Pending':
      return 'badge-open';
    case 'In Progress':
      return 'badge-progress';
    case 'Resolved':
      return 'badge-resolved';
    case 'Escalated':
      return 'badge-escalated';
    case 'Closed':
      return 'badge-closed';
  }
}

function priorityBadgeClass(p: Ticket['priority']): string {
  if (p === 'Urgent') return 'badge-urgent';
  if (p === 'High') return 'badge-high';
  return 'badge-normal';
}

// =========================================================================
// 1. SERVICEDESK PRO (TICKETING SYSTEM)
// =========================================================================
export function renderTicketingApp(body: HTMLElement, ctx: DesktopAppContext): void {
  const { tickets, clock, ticketActions } = ctx;
  const visible = tickets.getVisibleTickets();

  if (visible.length === 0) {
    body.innerHTML = `<div class="os-pad"><div class="detail-box">${i18n.t('tdEmpty')}</div></div>`;
    return;
  }

  let selected = tickets.getById(tickets.selectedTicketId) ?? visible[0];
  if (!selected) selected = visible[0];

  const relatedApp = DesktopOSState.getRecommendedAppForTicket(selected);

  const listHtml = visible
    .slice()
    .reverse()
    .map(
      (t) => `
      <button type="button" class="ticket-item ${t.id === selected.id ? 'selected' : ''}" data-select="${t.id}">
        <div class="ticket-item-top">
          <span class="ticket-id">${t.id} • ${t.arrivedAt}</span>
          <span class="badge ${statusBadgeClass(t.status)}">${i18n.ticketStatus(t.status)}</span>
        </div>
        <div class="ticket-item-title">${t.isOvertimeCrisis ? `<span class="badge badge-overtime">${i18n.t('overtimeBadge')}</span> ` : ''}${i18n.loc(t.title)}</div>
        <div class="ticket-item-meta">${t.workType} • ${t.reporterName} • <span class="prio-inline prio-${t.priority.toLowerCase()}">${i18n.ticketPriority(t.priority)}</span></div>
      </button>
    `,
    )
    .join('');

  const timelineHtml = selected.chronology
    .map((c) => `<div class="timeline-row"><span class="timeline-time">${c.time}</span><span>${i18n.loc(c.event)}</span></div>`)
    .join('');

  const historyHtml =
    selected.actionHistory.length > 0
      ? selected.actionHistory
          .map((h) => `<div class="timeline-row"><span class="timeline-time">${escapeHtml(h.time)}</span><span>${escapeHtml(h.text)}</span></div>`)
          .join('')
      : `<div style="font-size:12px;color:#94a3b8;">${i18n.t('tdNoHistory')}</div>`;

  const canAccept = selected.status === 'Incoming' || selected.status === 'Pending';
  const needsReport =
    (selected.status === 'Resolved' || selected.status === 'Escalated') &&
    !selected.resolutionReportSubmitted;
  const canClose =
    (selected.status === 'Resolved' || selected.status === 'Escalated') &&
    selected.resolutionReportSubmitted &&
    selected.reporterConfirmed;
  const isLate = selected.status !== 'Closed' && clock.currentMinute > selected.deadlineMinute;

  let nextStepHint = '';
  if (selected.status === 'Incoming') nextStepHint = i18n.t('tdHintIncoming');
  else if (selected.status === 'In Progress') {
    nextStepHint = i18n.t('tdHintInProgress', { loc: i18n.loc(selected.location), name: selected.reporterName });
  } else if (needsReport) nextStepHint = i18n.t('tdHintNeedReport');
  else if ((selected.status === 'Resolved' || selected.status === 'Escalated') && !selected.reporterConfirmed) {
    nextStepHint = i18n.t('tdHintConfirm', { name: selected.reporterName, dept: i18n.loc(selected.department) });
  } else if (canClose) nextStepHint = i18n.t('tdHintClose', { name: selected.reporterName });
  else if (selected.status === 'Closed') nextStepHint = i18n.t('tdHintClosed');

  const reportBoxHtml = needsReport
    ? `
      <div class="report-box">
        <div class="hud-label">${i18n.t('tdReportTitle')}</div>
        <div style="font-size:12px;color:#cbd5e1;margin-bottom:8px;">${i18n.t('tdReportPrompt')}</div>
        <div class="report-options">
          ${selected.resolutionOptions
            .map((opt) => `<button type="button" class="btn-secondary report-opt-btn" data-report-opt="${opt.id}">${i18n.loc(opt.label)}</button>`)
            .join('')}
        </div>
      </div>
    `
    : selected.resolutionReportSubmitted && selected.resolutionSummary
      ? `<div class="report-done">${i18n.t('tdReportDone', { summary: selected.resolutionSummary })}</div>`
      : '';

  body.innerHTML = `
    <div class="os-pad ticket-os-onescreen">
      <div class="ticket-layout ticket-layout-onescreen">
        <div class="ticket-list" data-scroll-key="os-td-list">
          <div class="hud-label" style="margin-bottom:2px;">${i18n.t('tdInboxCount', { count: visible.length })}</div>
          ${listHtml}
        </div>
        <div class="detail-box ticket-detail-onescreen">
          <div class="ticket-detail-head">
            <div>
              <span class="ticket-id">${selected.id} • ${i18n.t('tdArrived')}: ${selected.arrivedAt}</span>
              <h3 style="font-size:16px;color:#f8fafc;margin-top:2px;">${i18n.loc(selected.title)}</h3>
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              ${selected.isOvertimeCrisis ? `<span class="badge badge-overtime">${i18n.t('overtimeBadge')}</span>` : ''}
              <span class="badge badge-normal">${selected.workType}</span>
              <span class="badge ${priorityBadgeClass(selected.priority)}">${i18n.ticketPriority(selected.priority)}</span>
              <span class="badge ${statusBadgeClass(selected.status)}">${i18n.ticketStatus(selected.status)}</span>
              ${
                selected.status !== 'Closed'
                  ? `<span class="badge ${isLate ? 'badge-urgent' : 'badge-normal'}">${isLate ? i18n.t('tdSlaLate') : i18n.t('tdSlaOnTime')} (${selected.deadlineAt})</span>`
                  : ''
              }
            </div>
          </div>

          <div class="ticket-detail-scroll" data-scroll-key="os-td-detail">
            <div class="meta-grid">
              <div class="meta-cell"><div class="meta-key">${i18n.t('tdReporter')}</div><div class="meta-val">${selected.reporterName}</div></div>
              <div class="meta-cell"><div class="meta-key">${i18n.t('tdDepartment')}</div><div class="meta-val">${i18n.loc(selected.department)}</div></div>
              <div class="meta-cell"><div class="meta-key">${i18n.t('tdLocation')}</div><div class="meta-val">${i18n.loc(selected.location)}</div></div>
              <div class="meta-cell"><div class="meta-key">${i18n.t('tdConfirmation')}</div><div class="meta-val">${selected.reporterConfirmed ? i18n.t('tdConfirmedYes') : i18n.t('tdConfirmedNo')}</div></div>
            </div>

            ${reportBoxHtml}

            <div class="ticket-two-col">
              <div>
                <div class="hud-label">${i18n.t('tdDescription')}</div>
                <p style="font-size:13px;color:#e2e8f0;line-height:1.42;">${i18n.loc(selected.description)}</p>
                <p style="font-size:12px;color:#94a3b8;margin-top:4px;line-height:1.38;"><strong>${i18n.t('tdNotePrefix')}</strong> ${i18n.loc(selected.notes)}</p>
                ${
                  ctx.hints && ctx.difficulty
                    ? `<div style="margin-top:8px;">${renderHintWidgetHtml(
                        buildTicketHints(selected),
                        ctx.hints,
                        ctx.difficulty,
                        selected.status === 'Closed',
                      )}</div>`
                    : ''
                }
              </div>
              <div>
                <div class="hud-label">${i18n.t('tdChronology')}</div>
                <div class="timeline">${timelineHtml}</div>
                <div class="hud-label" style="margin-top:8px;">${i18n.t('tdActionHistory')}</div>
                <div class="timeline history-timeline">${historyHtml}</div>
              </div>
            </div>
          </div>

          <div class="ticket-detail-footer">
            <div class="ticket-next-hint">${nextStepHint}</div>
            <div class="action-row">
              ${canAccept ? `<button class="btn-primary" data-acc="${selected.id}">${i18n.t('tdBtnAcc')}</button>` : ''}
              ${canClose ? `<button class="btn-success" data-close-ticket="${selected.id}">${i18n.t('tdBtnClose')}</button>` : ''}
              ${
                relatedApp !== 'ticketing'
                  ? `<button class="btn-secondary" data-jump-app="${relatedApp}">${dt('openRelatedTool')}: ${dt(`app_${relatedApp}_short`)}</button>`
                  : ''
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  if (ctx.hints && ctx.difficulty) {
    bindHintWidget(body, ctx.hints, ctx.difficulty, {
      onAudioClick: () => ctx.audio.play('click', 0.4),
      onScoreDeduct: (cost) => {
        ctx.career.state.score = Math.max(0, ctx.career.state.score - cost);
      },
      onRerender: () => ctx.rerender(),
    });
  }

  body.querySelectorAll('[data-select]').forEach((btn) => {
    btn.addEventListener('click', () => {
      tickets.selectedTicketId = (btn as HTMLElement).dataset.select || selected.id;
      ctx.rerender();
    });
  });
  body.querySelector('[data-acc]')?.addEventListener('click', () => {
    ticketActions.onAccept(selected.id);
    ctx.rerender();
  });
  body.querySelectorAll('[data-report-opt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ticketActions.onSubmitReport(selected.id, (btn as HTMLElement).dataset.reportOpt!);
      ctx.rerender();
    });
  });
  body.querySelector('[data-close-ticket]')?.addEventListener('click', () => {
    ticketActions.onCloseTicket(selected.id);
    ctx.rerender();
  });
  body.querySelector('[data-jump-app]')?.addEventListener('click', () => {
    ctx.audio.play('click', 0.45);
    if (relatedApp === 'hardware') ctx.os.selectedHwDeviceId = selected.targetDeviceId;
    if (relatedApp === 'remote') ctx.os.remote.targetDeviceId = selected.targetDeviceId;
    ctx.openApp(relatedApp);
  });
}

// =========================================================================
// 2. REMOTE SUPPORT (NUSAREMOTE ASSIST)
// =========================================================================
export function renderRemoteApp(body: HTMLElement, ctx: DesktopAppContext): void {
  const { os, clock, devices, tickets, audio, toast } = ctx;
  const targetId = os.remote.targetDeviceId ?? os.endpoints[0].deviceId;
  const ep = os.endpoints.find((e) => e.deviceId === targetId) ?? os.endpoints[0];
  const connected = os.remote.status === 'connected';

  const hostOptions = os.endpoints
    .map(
      (e) =>
        `<option value="${e.deviceId}" ${e.deviceId === ep.deviceId ? 'selected' : ''}>${e.hostname} — ${e.ownerName} (${e.ip})</option>`,
    )
    .join('');

  const logsHtml = os.remote.activityLog
    .slice(-10)
    .reverse()
    .map((l) => `<div class="timeline-row"><span class="timeline-time">${l.time}</span><span>${l.text}</span></div>`)
    .join('');

  body.innerHTML = `
    <div class="os-pad os-stack">
      <div class="os-toolbar">
        <label class="os-field-inline">
          <span>${dt('rmSelectHost')}</span>
          <select class="os-select" data-rm-host>${hostOptions}</select>
        </label>
        <span class="os-pill ${connected ? 'ok' : 'neutral'}">${connected ? dt('rmStatusConn') : dt('rmStatusIdle')}</span>
        ${
          connected
            ? `<button class="btn-secondary" data-rm-disconnect>${dt('rmBtnDisconnect')}</button>`
            : `<button class="btn-primary" data-rm-connect>${dt('rmBtnRequest')}</button>`
        }
      </div>

      <div class="os-split-2">
        <div class="os-card">
          <div class="hud-label">${dt('rmHostInfo')}</div>
          <div class="os-kv-list">
            <div><span>Hostname</span><strong>${ep.hostname}</strong></div>
            <div><span>User</span><strong>${ep.ownerName} (${i18n.loc(ep.department)})</strong></div>
            <div><span>IP / VLAN</span><strong>${ep.ip} • ${ep.vlan}</strong></div>
            <div><span>OS Build</span><strong>${ep.osVersion}</strong></div>
            <div><span>Status</span><strong style="color:${ep.online ? '#4ade80' : '#f87171'}">${ep.online ? 'ONLINE' : 'OFFLINE'}</strong></div>
          </div>
          <div class="os-note">${dt('rmPermissionNote')}</div>
        </div>

        <div class="os-card">
          <div class="hud-label">${dt('rmActionsTitle')}</div>
          <div class="os-btn-grid">
            <button class="btn-secondary" data-rm-act="dns" ${!connected ? 'disabled' : ''}>${dt('rmActFlushDns')}</button>
            <button class="btn-secondary" data-rm-act="app" ${!connected ? 'disabled' : ''}>${dt('rmActRepairApp')}</button>
            <button class="btn-secondary" data-rm-act="perf" ${!connected ? 'disabled' : ''}>${dt('rmActCleanPerf')}</button>
            <button class="btn-secondary" data-rm-act="spool" ${!connected ? 'disabled' : ''}>${dt('rmActSpooler')}</button>
            <button class="btn-secondary" data-rm-act="gpo" ${!connected ? 'disabled' : ''}>${dt('rmActCheckUpdate')}</button>
          </div>
        </div>
      </div>

      <div class="os-card">
        <div class="hud-label">${dt('rmLogTitle')}</div>
        <div class="timeline" style="max-height:150px;overflow-y:auto;">${logsHtml}</div>
      </div>
    </div>
  `;

  body.querySelector('[data-rm-host]')?.addEventListener('change', (e) => {
    os.remote.targetDeviceId = (e.target as HTMLSelectElement).value;
    os.remote.status = 'idle';
    os.remote.permissionApproved = false;
    ctx.rerender();
  });

  body.querySelector('[data-rm-connect]')?.addEventListener('click', () => {
    if (!ep.online) {
      audio.play('error', 0.5);
      os.remote.activityLog.push({ time: clock.formattedTime, text: `[ERR] ${ep.hostname} offline — cek hardware fisik.` });
      ctx.rerender();
      return;
    }
    audio.play('notify', 0.6);
    os.remote.status = 'connected';
    os.remote.permissionApproved = true;
    os.remote.startedAt = clock.formattedTime;
    os.remote.activityLog.push({
      time: clock.formattedTime,
      text: `[OK] ${ep.ownerName} approved remote session on ${ep.hostname} (${ep.ip}).`,
    });
    toast(dt('rmUserApproved'), 'success');
    ctx.rerender();
  });

  body.querySelector('[data-rm-disconnect]')?.addEventListener('click', () => {
    audio.play('click', 0.45);
    os.remote.status = 'idle';
    os.remote.permissionApproved = false;
    os.remote.activityLog.push({ time: clock.formattedTime, text: `[END] Session closed for ${ep.hostname}.` });
    ctx.rerender();
  });

  body.querySelectorAll('[data-rm-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = (btn as HTMLElement).dataset.rmAct!;
      audio.play('snap', 0.55);
      const map: Record<string, { cats: Ticket['category'][]; log: string }> = {
        dns: { cats: ['internet', 'network_disruption'], log: `Remote ipconfig /flushdns & /renew on ${ep.hostname} — DNS & DHCP healthy.` },
        app: { cats: ['app_error', 'email', 'file_sharing'], log: `Remote runtime repair & app cache clear completed on ${ep.hostname}.` },
        perf: { cats: ['slow_pc'], log: `Remote startup cleanup & 48GB temp purge completed on ${ep.hostname}.` },
        spool: { cats: ['printer'], log: `Remote Print Spooler restarted on ${ep.hostname}.` },
        gpo: { cats: ['access_request', 'software_install'], log: `Remote gpupdate /force synced on ${ep.hostname}.` },
      };
      const item = map[act];
      os.remote.activityLog.push({ time: clock.formattedTime, text: `[ACT] ${item.log}` });
      const res = os.applyDesktopTicketRemediation(ep.deviceId, item.cats, item.log, clock.formattedTime, devices, tickets);
      if (res.resolvedTicketId) {
        audio.play('success', 0.75);
        toast(`${res.resolvedTicketId}: ${item.log}`, 'success');
      }
      ctx.rerender();
    });
  });
}

// =========================================================================
// 3. NETWORK TOOLS (NETOPS SUITE)
// =========================================================================
let activeNetTab: 'diag' | 'switch' = 'diag';
let lastNetTarget = '10.10.0.53';

export function renderNetworkApp(body: HTMLElement, ctx: DesktopAppContext): void {
  const { os, devices, tickets, clock, audio } = ctx;
  const rack = devices.get('server_rack_core');
  const targetPort = Number(rack?.data.targetPort ?? 14);
  const loopPortStr = String(rack?.data.loopPort ?? 'Port 08');
  const loopPortNum = parseInt(loopPortStr.replace(/\D/g, ''), 10) || 8;
  const hasDisrupt = Boolean(rack && !rack.fixed && rack.data.disruptTicketId);

  const portButtons = Array.from({ length: 24 }, (_, idx) => {
    const p = idx + 1;
    const ep = os.endpoints.find((e) => e.switchPort === p);
    const isLoop = hasDisrupt && p === loopPortNum;
    const isDown = p === targetPort && Boolean(rack && !rack.data.portEnabled && rack.data.lanTicketId);
    const statusCls = isLoop ? 'err' : isDown ? 'warn' : ep ? 'up' : 'idle';
    return `<button type="button" class="os-port-cell ${statusCls} ${os.selectedSwitchPort === p ? 'selected' : ''}" data-sw-port="${p}"><span>P${String(p).padStart(2, '0')}</span><small>${isLoop ? 'LOOP' : isDown ? 'DOWN' : ep ? ep.hostname.slice(0, 6) : 'FREE'}</small></button>`;
  }).join('');

  const selPortEp = os.endpoints.find((e) => e.switchPort === os.selectedSwitchPort);

  body.innerHTML = `
    <div class="os-pad os-stack">
      <div class="os-tabs">
        <button class="os-tab ${activeNetTab === 'diag' ? 'active' : ''}" data-net-tab="diag">${dt('netTabDiag')}</button>
        <button class="os-tab ${activeNetTab === 'switch' ? 'active' : ''}" data-net-tab="switch">${dt('netTabSwitch')}</button>
      </div>

      ${
        activeNetTab === 'diag'
          ? `
        ${renderSmartLearningCardHtml('app_network', {
          autoExpand: ctx.difficulty?.config.autoExpandLearningCard,
          compact: true,
        })}
        <div class="os-card">
          <div class="hud-label">${dt('netIpConfig')}</div>
          <div class="os-kv-grid">
            <div><span>Adapter</span><strong>Ethernet0 (NusaLAN GbE)</strong></div>
            <div><span>IPv4 Address</span><strong>10.10.1.10 / 24</strong></div>
            <div><span>Default Gateway</span><strong>10.10.1.1</strong></div>
            <div><span>DNS Server</span><strong>10.10.0.53 (DC-01)</strong></div>
          </div>
        </div>

        <div class="os-toolbar">
          <input type="text" class="os-input" data-net-input value="${escapeHtml(lastNetTarget)}" placeholder="10.10.0.53 / erp.nusantara.local / FIN-PC-01" />
          <button class="btn-primary" data-net-cmd="ping">${dt('netBtnPing')}</button>
          <button class="btn-secondary" data-net-cmd="dns">${dt('netBtnDns')}</button>
          <button class="btn-secondary" data-net-cmd="trace">${dt('netBtnTrace')}</button>
          <button class="btn-secondary" data-net-cmd="diag">${dt('netBtnDiag')}</button>
        </div>

        <div class="os-card">
          <div class="hud-label">${dt('netOutput')}</div>
          <pre class="os-terminal">${escapeHtml(os.netOutput.slice(-14).join('\n'))}</pre>
        </div>
      `
          : `
        <div class="os-card">
          <div class="hud-label">${dt('netSwitchTitle')}</div>
          <div style="font-size:12px;color:#94a3b8;margin-bottom:8px;">${dt('netSwitchHint')}</div>
          <div class="os-port-grid">${portButtons}</div>
          <div class="os-note" style="margin-top:10px;">
            <strong>Port ${String(os.selectedSwitchPort).padStart(2, '0')}</strong> •
            ${
              selPortEp
                ? `${selPortEp.hostname} (${selPortEp.ip}) • ${selPortEp.vlan} • MAC ${selPortEp.mac}`
                : 'Unassigned / Spare Patch Port'
            }
          </div>
        </div>
      `
      }
    </div>
  `;

  bindSmartLearningCards(body, () => audio.play('click', 0.35));

  body.querySelectorAll('[data-net-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeNetTab = (btn as HTMLElement).dataset.netTab as 'diag' | 'switch';
      ctx.rerender();
    });
  });

  const inputEl = body.querySelector<HTMLInputElement>('[data-net-input]');
  inputEl?.addEventListener('input', () => {
    lastNetTarget = inputEl.value;
  });

  body.querySelectorAll('[data-net-cmd]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cmd = (btn as HTMLElement).dataset.netCmd!;
      const val = inputEl?.value.trim() || lastNetTarget;
      lastNetTarget = val;
      audio.play('click', 0.45);

      if (cmd === 'ping') {
        const infra = ctx.infra;
        const low = val.toLowerCase();
        if (infra && (low.includes('10.10.0.53') || low.includes('dc-01'))) {
          const ok = infra.isHostReachable('dc_01');
          os.netOutput.push(
            `> ping ${val}`,
            ok
              ? `Reply from 10.10.0.53: bytes=32 time=1ms TTL=128 [DC-01 ONLINE]`
              : `Request timed out. [ERR] DC-01 unreachable — check Rack A/B Fiber SFP+ (${infra.fiberUplink.rxPowerDbm} dBm) & PSU in Server Room!`,
          );
        } else if (infra && (low.includes('10.10.0.15') || low.includes('erp') || low.includes('app-01'))) {
          const ok = infra.isErpReachable();
          const reach = infra.isHostReachable('app_01');
          os.netOutput.push(
            `> ping ${val}`,
            ok
              ? `Reply from 10.10.0.15: bytes=32 time=1ms TTL=128 [APP-01 ERP ONLINE]`
              : !reach
                ? `Request timed out. [ERR] APP-01 physical link/power DOWN — check Rack A PSU & Fiber SFP+!`
                : `Host 10.10.0.15 replies ICMP, but TCP/443 ERP blocked by Firewall FW-01 or service stopped!`,
          );
        } else if (infra && (low.includes('10.10.0.20') || low.includes('nas'))) {
          const reach = infra.isHostReachable('nas_01');
          const smbOk = infra.isFileShareReachable();
          os.netOutput.push(
            `> ping ${val}`,
            reach
              ? `Reply from 10.10.0.20: bytes=32 time=1ms TTL=128 [NAS-01 ${smbOk ? 'SMB OK' : 'SMB/ACL FAULT'} • RAID: ${infra.getHost('nas_01').raidStatus}]`
              : `Request timed out. [ERR] NAS-01 unreachable — check Rack A/B physical link!`,
          );
        } else {
          os.netOutput.push(...os.runPing(val, devices));
        }
        ctx.notifyProjectEvent?.('net_ping', val, `NetOps ping ${val}`);
      } else if (cmd === 'dns') {
        if (ctx.infra && !ctx.infra.isDnsHealthy()) {
          os.netOutput.push(
            `> nslookup ${val}`,
            `Server: 10.10.0.53 (DC-01) — DNS request timed out / SERVFAIL!`,
            `[DIAG] ${ctx.infra.isHostReachable('dc_01') ? 'DC-01 reachable: check DNS Service in Server Admin Console.' : 'DC-01 unreachable physically: check Rack A/B Fiber SFP+ & PSU!'}`,
          );
        } else {
          os.netOutput.push(...os.runDnsLookup(val));
        }
        ctx.notifyProjectEvent?.('net_dns', val, `NetOps DNS lookup ${val}`);
      } else if (cmd === 'trace') {
        const ep = os.endpoints.find((e) => e.hostname.toLowerCase() === val.toLowerCase() || e.ip === val);
        const sfpOk = ctx.infra ? ctx.infra.fiberUplink.moduleHealthy && ctx.infra.fiberUplink.cableSeated : true;
        os.netOutput.push(
          `> lantrace ${val}`,
          ep
            ? `Hop 1: Wall Jack -> Patch Panel PP-${String(ep.switchPort).padStart(2, '0')} -> SW-01 Port ${ep.switchPort} (${ep.vlan})`
            : sfpOk
              ? `Hop 1: 10.10.1.1 (RTR-01) -> Hop 2: FW-01 -> Hop 3: SW-01 SFP+ 10G (-3.2 dBm) -> ${val} [OK]`
              : `Hop 1: 10.10.1.1 (RTR-01) -> Hop 2: SW-01 SFP+ 0/25 -> * * * LINK DOWN (Fiber SFP+ Fault in Server Room Rack B!)`,
        );
        ctx.notifyProjectEvent?.('net_trace', val, `NetOps LAN trace ${val}`);
      } else if (cmd === 'diag') {
        const netTicket = tickets.tickets.find(
          (t) =>
            t.status === 'In Progress' &&
            (t.category === 'internet' || t.category === 'lan' || t.category === 'network_disruption' || t.category === 'wifi'),
        );
        os.netOutput.push(
          `> netdiag --full [${clock.formattedTime}]`,
          netTicket
            ? `[DIAG] Active Network Ticket ${netTicket.id} (${netTicket.targetDeviceId}): ${i18n.loc(netTicket.title)}`
            : `[DIAG] Core LAN, DHCP (10.10.0.53), and Wi-Fi AP-CORP-01 operating normally.`,
        );
        if (netTicket) {
          tickets.addHistory(netTicket.id, clock.formattedTime, `[NetOps] Ran network diagnostic on ${netTicket.targetDeviceId}.`);
        }
        ctx.notifyProjectEvent?.('net_diag', val, 'NetOps full network diagnostic');
      }
      ctx.rerender();
    });
  });

  body.querySelectorAll('[data-sw-port]').forEach((btn) => {
    btn.addEventListener('click', () => {
      os.selectedSwitchPort = Number((btn as HTMLElement).dataset.swPort);
      ctx.notifyProjectEvent?.('net_switch_port', String(os.selectedSwitchPort), `Audited SW-01 Port ${os.selectedSwitchPort}`);
      ctx.rerender();
    });
  });
}

// =========================================================================
// 4. HARDWARE DIAGNOSTICS (HWMONITOR PRO)
// =========================================================================
export function renderHardwareApp(body: HTMLElement, ctx: DesktopAppContext): void {
  const { os, devices, tickets, clock, audio } = ctx;
  const ep = os.endpoints.find((e) => e.deviceId === os.selectedHwDeviceId) ?? os.endpoints[1];
  const dev = devices.get(ep.deviceId);
  const d = dev?.data ?? {};

  const errors: string[] = [];
  if (!ep.online) errors.push('ERR-PWR-00: No +5VSB / 220V PSU rail detected (check physical outlet/IEC/24-pin ATX).');
  if (d.ramLoose || d.ramFaulty) errors.push('ERR-POST-DRAM: 3x Beep / DIMM Slot B2 parity fault.');
  if (d.storageLoose) errors.push('ERR-BOOT-NVME: No Bootable Device — NVMe M.2 connector loose.');
  if (d.fanDusty || d.fanHeaderUnplugged || ep.tempC >= 80) errors.push(`ERR-THM-94: CPU Thermal Throttling (${ep.tempC}°C) / Fan check required.`);

  const pcOptions = os.endpoints
    .map((e) => `<option value="${e.deviceId}" ${e.deviceId === ep.deviceId ? 'selected' : ''}>${e.hostname} — ${e.ownerName}</option>`)
    .join('');

  body.innerHTML = `
    <div class="os-pad os-stack">
      <div class="os-toolbar">
        <label class="os-field-inline">
          <span>${dt('hwSelectPc')}</span>
          <select class="os-select" data-hw-pc>${pcOptions}</select>
        </label>
        <button class="btn-primary" data-hw-run>${dt('hwRunDiag')}</button>
      </div>

      <div class="os-kpi-4">
        <div class="os-kpi-box">
          <div class="hud-label">${dt('hwCpu')}</div>
          <div class="os-kpi-val">${ep.online ? `${ep.cpuPct}%` : 'OFF'}</div>
          <div class="os-bar"><div style="width:${ep.online ? ep.cpuPct : 0}%;background:${ep.cpuPct > 80 ? '#ef4444' : '#14b8a6'}"></div></div>
        </div>
        <div class="os-kpi-box">
          <div class="hud-label">${dt('hwRam')}</div>
          <div class="os-kpi-val">${ep.online ? `${ep.ramPct}%` : 'OFF'}</div>
          <div class="os-bar"><div style="width:${ep.online ? ep.ramPct : 0}%;background:${ep.ramPct > 80 ? '#f59e0b' : '#38bdf8'}"></div></div>
        </div>
        <div class="os-kpi-box">
          <div class="hud-label">${dt('hwTemp')}</div>
          <div class="os-kpi-val" style="color:${ep.tempC >= 80 ? '#f87171' : '#4ade80'}">${ep.online ? `${ep.tempC}°C` : '--'}</div>
          <div class="os-bar"><div style="width:${ep.online ? Math.min(100, ep.tempC) : 0}%;background:${ep.tempC >= 80 ? '#ef4444' : '#22c55e'}"></div></div>
        </div>
        <div class="os-kpi-box">
          <div class="hud-label">${dt('hwStorage')}</div>
          <div class="os-kpi-val">${ep.storageHealthPct}%</div>
          <div class="os-bar"><div style="width:${ep.storageHealthPct}%;background:${ep.storageHealthPct < 60 ? '#ef4444' : '#22c55e'}"></div></div>
        </div>
      </div>

      <div class="os-split-2">
        <div class="os-card">
          <div class="hud-label">${dt('hwDevMgr')}</div>
          <div class="os-kv-list">
            <div><span>Processor</span><strong>Intel Core i5-13500 (14C)</strong></div>
            <div><span>Memory</span><strong style="color:${d.ramLoose || d.ramFaulty ? '#f87171' : '#4ade80'}">${d.ramLoose || d.ramFaulty ? 'FAULT (DIMM B2)' : '16GB DDR4 Dual-Ch ✓'}</strong></div>
            <div><span>NVMe Storage</span><strong style="color:${d.storageLoose ? '#f87171' : '#4ade80'}">${d.storageLoose ? 'DISCONNECTED' : '512GB NVMe OK ✓'}</strong></div>
            <div><span>Network Adapter</span><strong>NusaLAN GbE (${ep.ip})</strong></div>
          </div>
        </div>

        <div class="os-card">
          <div class="hud-label">${dt('hwErrors')}</div>
          ${
            errors.length > 0
              ? errors.map((er) => `<div class="os-alert-row crit">${er}</div>`).join('')
              : `<div class="os-alert-row ok">${dt('hwNoErrors')}</div>`
          }
          <div class="hud-label" style="margin-top:8px;">${dt('hwBootDiag')}</div>
          <div style="font-size:12px;color:#cbd5e1;">BIOS POST: ${ep.online && errors.length === 0 ? 'PASSED ✓' : 'REQUIRES PHYSICAL INSPECTION'}</div>
        </div>
      </div>

      ${renderSmartLearningCardHtml('app_hardware', {
        autoExpand: ctx.difficulty?.config.autoExpandLearningCard,
        compact: true,
      })}
    </div>
  `;

  bindSmartLearningCards(body, () => audio.play('click', 0.35));

  body.querySelector('[data-hw-pc]')?.addEventListener('change', (e) => {
    os.selectedHwDeviceId = (e.target as HTMLSelectElement).value;
    ctx.rerender();
  });

  body.querySelector('[data-hw-run]')?.addEventListener('click', () => {
    audio.play('snap', 0.5);
    const hwTicket = tickets.tickets.find(
      (t) => t.status === 'In Progress' && t.targetDeviceId === ep.deviceId,
    );
    if (hwTicket) {
      tickets.addHistory(
        hwTicket.id,
        clock.formattedTime,
        `[HWMonitor] Checked ${ep.hostname}: ${errors.length > 0 ? errors[0] : 'Sensors nominal.'}`,
      );
    }
    ctx.notifyProjectEvent?.('hw_diag', ep.deviceId, `HWMonitor Pro checked ${ep.hostname}`);
    ctx.toast(
      errors.length > 0 ? `${ep.hostname}: ${errors[0]}` : `${ep.hostname}: ${dt('hwNoErrors')}`,
      errors.length > 0 ? 'warn' : 'success',
    );
    ctx.rerender();
  });
}

// =========================================================================
// 5. SYSTEM ADMINISTRATION (ACTIVE DIRECTORY, INVENTORY & SOFTWARE)
// =========================================================================
let activeSaTab: 'users' | 'inventory' | 'software' = 'users';

export function renderSysAdminApp(body: HTMLElement, ctx: DesktopAppContext): void {
  const { os, clock, devices, tickets, audio, toast } = ctx;

  const usersRows = os.users
    .map(
      (u) => `
      <tr>
        <td><strong>${u.username}</strong><div class="os-sub">${u.fullName} • ${i18n.loc(u.department)}</div></td>
        <td>${u.pcHostname}</td>
        <td><span class="os-pill ${u.status === 'Active' ? 'ok' : 'crit'}">${u.status}</span></td>
        <td class="os-sub">${u.groups.join(', ')}</td>
        <td>
          <div class="os-row-btns">
            ${u.status !== 'Active' ? `<button class="btn-primary os-xs-btn" data-sa-unlock="${u.id}">${dt('saUnlock')}</button>` : ''}
            <button class="btn-secondary os-xs-btn" data-sa-reset="${u.id}">${dt('saResetPw')}</button>
            <button class="btn-secondary os-xs-btn" data-sa-acl="${u.id}">${dt('saToggleAccess')}</button>
          </div>
        </td>
      </tr>
    `,
    )
    .join('');

  const invRows = os.endpoints
    .map(
      (e) => `
      <tr>
        <td><strong>${e.hostname}</strong></td>
        <td>${e.ownerName}</td>
        <td>${e.ip}</td>
        <td>${e.osVersion}</td>
        <td><span class="os-pill ${e.patchStatus === 'Up-to-Date' ? 'ok' : 'warn'}">${e.patchStatus}</span></td>
      </tr>
    `,
    )
    .join('');

  const swRows = os.softwareCatalog
    .map(
      (s) => `
      <tr>
        <td><strong>${s.name}</strong><div class="os-sub">v${s.version} • ${s.license}</div></td>
        <td>${s.category}</td>
        <td>${s.installedOnCount} PC</td>
        <td><span class="os-pill ${s.updateAvailable ? 'warn' : 'ok'}">${s.updateAvailable ? 'Update Ready' : 'Current'}</span></td>
        <td><button class="btn-primary os-xs-btn" data-sa-install="${s.id}">${s.updateAvailable ? dt('saRunUpdate') : dt('saInstallSw')}</button></td>
      </tr>
    `,
    )
    .join('');

  body.innerHTML = `
    <div class="os-pad os-stack">
      ${renderSmartLearningCardHtml('app_sysadmin', {
        autoExpand: ctx.difficulty?.config.autoExpandLearningCard,
        compact: true,
      })}
      <div class="os-tabs">
        <button class="os-tab ${activeSaTab === 'users' ? 'active' : ''}" data-sa-tab="users">${dt('saTabUsers')}</button>
        <button class="os-tab ${activeSaTab === 'inventory' ? 'active' : ''}" data-sa-tab="inventory">${dt('saTabInventory')}</button>
        <button class="os-tab ${activeSaTab === 'software' ? 'active' : ''}" data-sa-tab="software">${dt('saTabSoftware')}</button>
      </div>

      <div class="os-table-wrap">
        ${
          activeSaTab === 'users'
            ? `<table class="os-table"><thead><tr><th>User</th><th>PC</th><th>Status</th><th>Groups</th><th>Actions</th></tr></thead><tbody>${usersRows}</tbody></table>`
            : activeSaTab === 'inventory'
              ? `<table class="os-table"><thead><tr><th>Host</th><th>Owner</th><th>IP</th><th>OS</th><th>Patch</th></tr></thead><tbody>${invRows}</tbody></table>`
              : `<table class="os-table"><thead><tr><th>Package</th><th>Category</th><th>Deployed</th><th>Status</th><th>Action</th></tr></thead><tbody>${swRows}</tbody></table>`
        }
      </div>
    </div>
  `;

  bindSmartLearningCards(body, () => audio.play('click', 0.35));

  body.querySelectorAll('[data-sa-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      activeSaTab = (b as HTMLElement).dataset.saTab as 'users' | 'inventory' | 'software';
      ctx.rerender();
    });
  });

  body.querySelectorAll('[data-sa-unlock]').forEach((b) => {
    b.addEventListener('click', () => {
      const u = os.users.find((x) => x.id === (b as HTMLElement).dataset.saUnlock);
      if (!u) return;
      u.status = 'Active';
      audio.play('success', 0.6);
      const res = os.applyDesktopTicketRemediation(
        u.deviceId,
        ['account'],
        `Active Directory unlocked account ${u.username} & verified login.`,
        clock.formattedTime,
        devices,
        tickets,
      );
      ctx.notifyProjectEvent?.('sysadmin_action', u.id, `AD unlocked ${u.username}`);
      toast(res.resolvedTicketId ? `${res.resolvedTicketId}: ${u.username} unlocked!` : `${u.username} unlocked in AD.`, 'success');
      ctx.rerender();
    });
  });

  body.querySelectorAll('[data-sa-reset]').forEach((b) => {
    b.addEventListener('click', () => {
      const u = os.users.find((x) => x.id === (b as HTMLElement).dataset.saReset);
      if (!u) return;
      u.status = 'Active';
      audio.play('snap', 0.55);
      const res = os.applyDesktopTicketRemediation(
        u.deviceId,
        ['account'],
        `Password reset & temporary token issued for ${u.username}.`,
        clock.formattedTime,
        devices,
        tickets,
      );
      ctx.notifyProjectEvent?.('sysadmin_action', u.id, `AD verified/reset ${u.username}`);
      toast(res.resolvedTicketId ? `${res.resolvedTicketId}: Password reset complete!` : `Password reset for ${u.username}.`, 'info');
      ctx.rerender();
    });
  });

  body.querySelectorAll('[data-sa-acl]').forEach((b) => {
    b.addEventListener('click', () => {
      const u = os.users.find((x) => x.id === (b as HTMLElement).dataset.saAcl);
      if (!u) return;
      if (!u.groups.includes('GRP_HRD_ARCHIVE')) u.groups.push('GRP_HRD_ARCHIVE');
      audio.play('snap', 0.55);
      const res = os.applyDesktopTicketRemediation(
        u.deviceId,
        ['access_request', 'file_sharing'],
        `Assigned security group & SMB share permissions for ${u.username}.`,
        clock.formattedTime,
        devices,
        tickets,
      );
      ctx.notifyProjectEvent?.('sysadmin_action', u.id, `AD ACL updated for ${u.username}`);
      toast(res.resolvedTicketId ? `${res.resolvedTicketId}: Access permissions granted!` : `Updated AD groups for ${u.username}.`, 'success');
      ctx.rerender();
    });
  });

  body.querySelectorAll('[data-sa-install]').forEach((b) => {
    b.addEventListener('click', () => {
      const sw = os.softwareCatalog.find((x) => x.id === (b as HTMLElement).dataset.saInstall);
      if (!sw) return;
      sw.updateAvailable = false;
      sw.installedOnCount = Math.min(8, sw.installedOnCount + 1);
      for (const ep of os.endpoints) {
        if (ep.patchStatus === 'Pending Update') ep.patchStatus = 'Up-to-Date';
      }
      audio.play('success', 0.6);
      const swTicket = tickets.tickets.find(
        (t) => t.status === 'In Progress' && t.category === 'software_install',
      );
      if (swTicket) {
        os.applyDesktopTicketRemediation(
          swTicket.targetDeviceId,
          ['software_install'],
          `Deployed signed package ${sw.name} v${sw.version} via System Admin.`,
          clock.formattedTime,
          devices,
          tickets,
        );
      }
      ctx.notifyProjectEvent?.('sysadmin_deploy', sw.id, `Deployed ${sw.name} v${sw.version}`);
      toast(`${sw.name} v${sw.version} deployed cleanly.`, 'success');
      ctx.rerender();
    });
  });
}

