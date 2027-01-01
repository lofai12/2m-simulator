import { SCENARIO_CATALOG } from '../../desktop/cyber-sim';
import { dt } from '../../desktop/desktop-i18n';
import type { CyberScenarioId } from '../../desktop/desktop-types';
import { i18n } from '../../i18n';
import {
  bindHintWidget,
  buildCyberIncidentHints,
  renderHintWidgetHtml,
} from '../../learning/progressive-hints';
import { bindSmartLearningCards, renderSmartLearningCardHtml } from '../../learning/smart-learning';
import { escapeHtml } from '../../utils/html';
import type { DesktopAppContext } from './apps-it';

// =========================================================================
// 7. SECURITY DASHBOARD (NUSASOC OVERVIEW + VULNERABILITY & CONFIG AUDIT)
// =========================================================================
let secDashTab: 'overview' | 'vuln' = 'overview';
let selectedSimPreset = '';

export function renderSecurityDashApp(body: HTMLElement, ctx: DesktopAppContext): void {
  const { os, career, clock, audio, toast } = ctx;
  const sum = os.getSecuritySummary();
  const riskLabel =
    sum.riskLevel === 'crit'
      ? dt('secRiskCrit')
      : sum.riskLevel === 'high'
        ? dt('secRiskHigh')
        : sum.riskLevel === 'med'
          ? dt('secRiskMed')
          : dt('secRiskLow');
  const riskCls = sum.riskLevel === 'crit' ? 'crit' : sum.riskLevel === 'high' ? 'warn' : sum.riskLevel === 'med' ? 'warn' : 'ok';
  const fwBlockCount = os.blockedIps.length + os.blockedDomains.length;

  const isClosed = (status: string) => status === 'Resolved' || status === 'Escalated' || status === 'DismissedFP';

  const alertsHtml = os.securityIncidents
    .slice(0, 10)
    .map(
      (inc) => `
      <tr>
        <td style="white-space:nowrap;">
          <strong>${inc.code}</strong>
          <div style="margin-top:2px;display:flex;gap:3px;flex-wrap:wrap;">
            <span class="os-pill neutral" style="font-size:9.5px;">${inc.difficulty}</span>
            ${inc.chainId ? `<span class="os-pill warn" style="font-size:9.5px;">${inc.chainId} ${inc.chainStage}/${inc.chainTotal}</span>` : ''}
          </div>
        </td>
        <td>
          ${i18n.loc(inc.title)}
          <div class="os-sub">${i18n.loc(inc.categoryLabel)} • ${inc.affectedHost} • ${inc.affectedUser} • Src: ${inc.sourceIp}</div>
        </td>
        <td><span class="os-pill ${inc.severity === 'Critical' ? 'crit' : inc.severity === 'High' ? 'warn' : 'neutral'}">${inc.severity}</span></td>
        <td><span class="os-pill ${isClosed(inc.status) ? 'ok' : 'warn'}">${inc.status}</span></td>
        <td>
          <div class="os-row-btns">
            <button type="button" class="btn-secondary os-xs-btn" data-sec-pivot-siem="${inc.affectedHost}">${dt('secOpenSiem')}</button>
            <button type="button" class="btn-secondary os-xs-btn" data-sec-pivot-ev="${inc.affectedHost}">${dt('secOpenEv')}</button>
            <button type="button" class="btn-primary os-xs-btn" data-sec-ir="${inc.id}">${dt('secOpenIr')}</button>
          </div>
        </td>
      </tr>
    `,
    )
    .join('');

  const scenarioOptions = SCENARIO_CATALOG.map(
    (s) =>
      `<option value="${s.id}" ${selectedSimPreset === s.id ? 'selected' : ''}>[${s.difficulty}] ${i18n.loc(s.label)}</option>`,
  ).join('');

  const overviewHtml = `
    <div class="os-card" style="border-color:rgba(56,189,248,0.35);">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
        <span class="hud-label" style="color:#38bdf8;">${dt('secBlueTeamTrack')}</span>
        <span style="font-family:var(--font-mono);font-size:12px;color:#38bdf8;">${career.currentCyberRankTitle} • ${career.state.cyberXp} XP • ${dt('carCyberAccuracy')}: ${career.cyberAccuracyPct}%</span>
      </div>
      <div class="os-bar"><div style="width:${career.cyberProgressPct.toFixed(1)}%;background:linear-gradient(90deg,#0284c7,#38bdf8);"></div></div>
      <div class="os-sub" style="margin-top:6px;">${dt('carCyberResolved')}: <strong>${career.state.cyberIncidentsResolved}</strong> • ${dt('carCyberEvidence')}: <strong>${career.state.cyberEvidenceCollected}</strong> • ${dt('carCyberVulns')}: <strong>${career.state.cyberVulnsFixed}</strong> • ${dt('secFirewallCount', { count: fwBlockCount })}</div>
    </div>

    <div class="os-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
        <div class="hud-label">${dt('secAlertsTitle')} (${os.securityIncidents.length})</div>
        <div class="os-row-btns" style="flex-wrap:wrap;">
          <button type="button" class="btn-secondary os-xs-btn" data-sec-jump="event_viewer">${dt('secOpenEv')}</button>
          <button type="button" class="btn-secondary os-xs-btn" data-sec-jump="endpoint">${dt('secOpenEdr')}</button>
          <button type="button" class="btn-primary os-xs-btn" data-sec-sim-random>${dt('secGenRandomBtn')}</button>
          <button type="button" class="btn-secondary os-xs-btn" data-sec-sim-chain>${dt('secStartChainBtn')}</button>
        </div>
      </div>

      <div class="os-toolbar" style="margin-bottom:8px;">
        <select class="os-select" data-sec-pick style="flex:1;min-width:210px;">
          <option value="">${dt('secScenarioRandomOpt')}</option>
          ${scenarioOptions}
        </select>
        <button type="button" class="btn-secondary os-xs-btn" data-sec-sim-pick>${dt('secSpawnPickBtn')}</button>
      </div>

      <div class="os-table-wrap" style="max-height:230px;overflow-y:auto;">
        <table class="os-table">
          <thead><tr><th>ID</th><th>Alert</th><th>Severity</th><th>Status</th><th>Pivot / Action</th></tr></thead>
          <tbody>${alertsHtml}</tbody>
        </table>
      </div>
    </div>
  `;

  const openVulns = os.vulnerabilities.filter((v) => v.status === 'Open').length;
  const vulnCardsHtml = os.vulnScanCompleted
    ? os.vulnerabilities
        .map((v) => {
          const sevCls = v.severity === 'Critical' ? 'crit' : v.severity === 'High' ? 'warn' : 'neutral';
          return `
            <div class="os-alert-card ${v.status === 'Open' ? (v.severity === 'Critical' ? 'crit' : 'warn') : 'ok'}">
              <div style="min-width:0;flex:1;">
                <div>
                  <strong style="font-family:var(--font-mono);color:#38bdf8;">${v.cveOrRule}</strong>
                  <span class="os-pill ${v.status === 'Open' ? sevCls : 'ok'}" style="margin-left:6px;">${v.status === 'Open' ? v.severity : dt('vulnRemediated')}</span>
                  <span class="os-pill neutral" style="margin-left:4px;">${v.hostname}</span>
                </div>
                <div style="font-weight:700;color:#f8fafc;margin-top:4px;">${i18n.loc(v.title)}</div>
                <div class="os-sub" style="margin-top:2px;">${i18n.loc(v.description)}</div>
              </div>
              <div class="os-row-btns">
                ${
                  v.status === 'Open'
                    ? `<button type="button" class="btn-primary os-xs-btn" data-vuln-fix="${v.id}">${i18n.loc(v.remediationLabel)}</button>`
                    : `<span class="os-pill ok">${dt('vulnRemediated')}</span>`
                }
              </div>
            </div>
          `;
        })
        .join('')
    : `<div class="os-alert-row" style="background:rgba(56,189,248,0.1);border-color:rgba(56,189,248,0.35);color:#bae6fd;">${dt('vulnScanHint')}</div>`;

  const vulnTabHtml = `
    <div class="os-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <div>
          <div class="hud-label">${dt('secTabVuln')}</div>
          <div class="os-sub">${openVulns === 0 ? dt('vulnAllClear') : `${openVulns} Open / ${os.vulnerabilities.length} Total`}</div>
        </div>
        <button type="button" class="btn-primary os-xs-btn" data-vuln-scan>${dt('vulnScanBtn')}</button>
      </div>
      <div class="os-stack">${vulnCardsHtml}</div>
    </div>
  `;

  body.innerHTML = `
    <div class="os-pad os-stack">
      <div class="os-kpi-4">
        <div class="os-kpi-box">
          <div class="hud-label">${dt('secPosture')}</div>
          <div class="os-kpi-val"><span class="os-pill ${riskCls}">${riskLabel}</span></div>
          <div class="os-sub">${dt('secScore')}: ${sum.score}/100</div>
        </div>
        <div class="os-kpi-box">
          <div class="hud-label">${dt('secActiveThreats')}</div>
          <div class="os-kpi-val" style="color:${sum.activeThreats > 0 ? '#f87171' : '#4ade80'}">${sum.activeThreats}</div>
          <div class="os-sub">SOC: ${sum.openIncidents} • Vuln: ${sum.openVulns}</div>
        </div>
        <div class="os-kpi-box">
          <div class="hud-label">${dt('secProtected')}</div>
          <div class="os-kpi-val">${sum.protectedCount}/${sum.totalEndpoints}</div>
          <div class="os-sub">NusaShield EDR + FW</div>
        </div>
        <div class="os-kpi-box">
          <div class="hud-label">${dt('secCompliance')}</div>
          <div class="os-kpi-val">${sum.compliancePct}%</div>
          <div class="os-bar"><div style="width:${sum.compliancePct}%;background:#38bdf8;"></div></div>
        </div>
      </div>

      <div class="os-tabs" style="margin:0;">
        <button type="button" class="os-tab ${secDashTab === 'overview' ? 'active' : ''}" data-sec-tab="overview">${dt('secTabOverview')}</button>
        <button type="button" class="os-tab ${secDashTab === 'vuln' ? 'active' : ''}" data-sec-tab="vuln">${dt('secTabVuln')} (${sum.openVulns})</button>
      </div>

      ${secDashTab === 'overview' ? overviewHtml : vulnTabHtml}
    </div>
  `;

  body.querySelectorAll('[data-sec-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      secDashTab = (b as HTMLElement).dataset.secTab as typeof secDashTab;
      audio.play('click', 0.4);
      ctx.rerender();
    });
  });

  body.querySelectorAll('[data-sec-jump]').forEach((b) => {
    b.addEventListener('click', () => {
      audio.play('click', 0.45);
      ctx.openApp((b as HTMLElement).dataset.secJump as 'siem' | 'endpoint' | 'event_viewer');
    });
  });

  body.querySelectorAll('[data-sec-pivot-siem]').forEach((b) => {
    b.addEventListener('click', () => {
      audio.play('click', 0.45);
      os.setCyberPivot({ search: (b as HTMLElement).dataset.secPivotSiem! });
      ctx.openApp('siem');
    });
  });

  body.querySelectorAll('[data-sec-pivot-ev]').forEach((b) => {
    b.addEventListener('click', () => {
      audio.play('click', 0.45);
      os.setCyberPivot({ host: (b as HTMLElement).dataset.secPivotEv! });
      ctx.openApp('event_viewer');
    });
  });

  body.querySelectorAll('[data-sec-ir]').forEach((b) => {
    b.addEventListener('click', () => {
      audio.play('click', 0.45);
      os.selectedIncidentId = (b as HTMLElement).dataset.secIr!;
      ctx.openApp('incident_resp');
    });
  });

  body.querySelector('[data-sec-pick]')?.addEventListener('change', (e) => {
    selectedSimPreset = (e.target as HTMLSelectElement).value;
  });

  body.querySelector('[data-sec-sim-random]')?.addEventListener('click', () => {
    audio.play('notify', 0.65);
    const inc = os.spawnRandomSecurityIncident(clock.formattedTime);
    toast(`${inc.code}: ${i18n.loc(inc.title)}`, inc.severity === 'Critical' ? 'warn' : 'info');
    ctx.rerender();
  });

  body.querySelector('[data-sec-sim-chain]')?.addEventListener('click', () => {
    audio.play('notify', 0.7);
    const inc = os.spawnIncidentChain(clock.formattedTime);
    toast(`${inc.code} [${inc.chainId} 1/${inc.chainTotal}]: ${i18n.loc(inc.title)}`, 'warn');
    ctx.rerender();
  });

  body.querySelector('[data-sec-sim-pick]')?.addEventListener('click', () => {
    audio.play('notify', 0.65);
    const preset = (selectedSimPreset || undefined) as CyberScenarioId | undefined;
    const inc = os.spawnRandomSecurityIncident(clock.formattedTime, preset);
    toast(`${inc.code}: ${i18n.loc(inc.title)}`, inc.severity === 'Critical' ? 'warn' : 'info');
    ctx.rerender();
  });

  body.querySelector('[data-vuln-scan]')?.addEventListener('click', () => {
    audio.play('snap', 0.55);
    os.vulnScanCompleted = true;
    const count = os.vulnerabilities.filter((v) => v.status === 'Open').length;
    toast(dt('vulnScanDone', { count }), count > 0 ? 'warn' : 'success');
    ctx.notifyProjectEvent?.('cyber_vuln_scan', undefined, `Security Dashboard vulnerability scan (${count} open)`);
    ctx.rerender();
  });

  body.querySelectorAll('[data-vuln-fix]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = (b as HTMLElement).dataset.vulnFix!;
      const res = os.remediateVulnerability(id, clock.formattedTime, career);
      if (res.ok) {
        audio.play('success', 0.65);
        toast(res.promoted ? `${res.msg} ★ ${dt('carCyberPromoted', { rank: res.newRank })}` : res.msg, 'success');
        ctx.notifyProjectEvent?.('cyber_action', id, `Remediated vulnerability ${id}`);
        ctx.rerender();
      }
    });
  });
}

// =========================================================================
// 8. SIEM SIMULATOR (NUSASIEM LOG ANALYZER)
// =========================================================================
let siemFilter: 'all' | 'crit' | 'auth' | 'network' | 'malware' | 'policy' = 'all';
let siemSearch = '';

export function renderSiemApp(body: HTMLElement, ctx: DesktopAppContext): void {
  const { os, audio, clock, career, toast } = ctx;

  const pivot = os.consumeCyberPivot();
  if (pivot && pivot.search !== undefined) {
    siemSearch = pivot.search;
    siemFilter = 'all';
  }

  const q = siemSearch.trim().toLowerCase();
  const filtered = os.siemLogs.filter((l) => {
    if (siemFilter === 'crit' && l.severity !== 'Critical' && l.severity !== 'High') return false;
    if (siemFilter === 'auth' && l.category !== 'auth') return false;
    if (siemFilter === 'network' && l.category !== 'network') return false;
    if (siemFilter === 'malware' && l.category !== 'malware') return false;
    if (siemFilter === 'policy' && l.category !== 'policy') return false;
    if (q) {
      const hay = `${l.eventId} ${l.sourceIp} ${l.targetHost} ${l.user} ${l.incidentId ?? ''} ${i18n.loc(l.summary)}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const rowsHtml = filtered
    .map(
      (l) => `
      <tr>
        <td style="font-family:var(--font-mono);white-space:nowrap;">${l.timestamp}<div class="os-sub">${l.eventId}</div></td>
        <td><span class="os-pill ${l.severity === 'Critical' ? 'crit' : l.severity === 'High' ? 'warn' : 'neutral'}">${l.severity}</span></td>
        <td>
          <button type="button" class="os-link-btn" data-siem-pivot-ev="${l.targetHost}" title="${dt('secOpenEv')}"><strong>${l.targetHost}</strong></button>
          <div class="os-sub">${l.sourceIp} • ${l.user}</div>
        </td>
        <td>
          ${l.incidentId ? `<span class="os-pill neutral" style="font-size:9.5px;margin-right:4px;">${l.incidentId}</span>` : ''}
          ${i18n.loc(l.summary)}
        </td>
        <td>
          <div class="os-row-btns">
            <button type="button" class="${l.flagged ? 'btn-success' : 'btn-secondary'} os-xs-btn" data-siem-flag="${l.id}">
              ${l.flagged ? dt('siemFlagged') : dt('siemFlagBtn')}
            </button>
            <button type="button" class="btn-secondary os-xs-btn" data-siem-correlate="${escapeHtml(l.incidentId ?? l.targetHost)}">${dt('siemCorrelateBtn')}</button>
            <button type="button" class="btn-secondary os-xs-btn" data-siem-pivot-edr="${l.targetDeviceId}">EDR</button>
            ${l.incidentId ? `<button type="button" class="btn-secondary os-xs-btn" data-siem-pivot-ir="${l.incidentId}">IR</button>` : ''}
          </div>
        </td>
      </tr>
    `,
    )
    .join('');

  body.innerHTML = `
    <div class="os-pad os-stack">
      <div class="os-toolbar">
        <div class="os-tabs" style="margin:0;">
          <button type="button" class="os-tab ${siemFilter === 'all' ? 'active' : ''}" data-siem-f="all">${dt('siemFilterAll')}</button>
          <button type="button" class="os-tab ${siemFilter === 'crit' ? 'active' : ''}" data-siem-f="crit">${dt('siemFilterCrit')}</button>
          <button type="button" class="os-tab ${siemFilter === 'auth' ? 'active' : ''}" data-siem-f="auth">${dt('siemFilterAuth')}</button>
          <button type="button" class="os-tab ${siemFilter === 'network' ? 'active' : ''}" data-siem-f="network">${dt('siemFilterNet')}</button>
          <button type="button" class="os-tab ${siemFilter === 'malware' ? 'active' : ''}" data-siem-f="malware">${dt('siemFilterMal')}</button>
          <button type="button" class="os-tab ${siemFilter === 'policy' ? 'active' : ''}" data-siem-f="policy">${dt('siemFilterPolicy')}</button>
        </div>
        <input type="text" class="os-input" data-siem-search value="${escapeHtml(siemSearch)}" placeholder="${dt('siemSearchPlaceholder')}" />
      </div>

      <div class="os-table-wrap" style="max-height:265px;overflow-y:auto;">
        <table class="os-table">
          <thead><tr><th>Time/ID</th><th>Sev</th><th>Host / Source</th><th>Event</th><th>IR / Pivot</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>

      <div class="os-card">
        <div class="hud-label">${dt('siemTimeline')}</div>
        <div class="timeline" style="max-height:95px;overflow-y:auto;">
          ${os.siemLogs
            .slice(0, 6)
            .map((l) => `<div class="timeline-row"><span class="timeline-time">${l.timestamp}</span><span>[${l.eventId}] ${l.targetHost}: ${i18n.loc(l.summary)}</span></div>`)
            .join('')}
        </div>
      </div>

      ${renderSmartLearningCardHtml('app_siem', {
        autoExpand: ctx.difficulty?.config.autoExpandLearningCard,
        compact: true,
      })}
    </div>
  `;

  bindSmartLearningCards(body, () => audio.play('click', 0.35));

  body.querySelectorAll('[data-siem-f]').forEach((b) => {
    b.addEventListener('click', () => {
      siemFilter = (b as HTMLElement).dataset.siemF as typeof siemFilter;
      ctx.rerender();
    });
  });

  const searchEl = body.querySelector<HTMLInputElement>('[data-siem-search]');
  searchEl?.addEventListener('input', () => {
    siemSearch = searchEl.value;
    ctx.rerender();
  });

  body.querySelectorAll('[data-siem-flag]').forEach((b) => {
    b.addEventListener('click', () => {
      const res = os.collectSiemEvidence((b as HTMLElement).dataset.siemFlag!, clock.formattedTime, career);
      if (res.ok) {
        audio.play('snap', 0.55);
        toast(res.msg, 'success');
      }
      ctx.rerender();
    });
  });

  body.querySelectorAll('[data-siem-correlate]').forEach((b) => {
    b.addEventListener('click', () => {
      siemSearch = (b as HTMLElement).dataset.siemCorrelate ?? '';
      siemFilter = 'all';
      audio.play('click', 0.45);
      ctx.rerender();
    });
  });

  body.querySelectorAll('[data-siem-pivot-ev]').forEach((b) => {
    b.addEventListener('click', () => {
      os.setCyberPivot({ host: (b as HTMLElement).dataset.siemPivotEv! });
      audio.play('click', 0.45);
      ctx.openApp('event_viewer');
    });
  });

  body.querySelectorAll('[data-siem-pivot-edr]').forEach((b) => {
    b.addEventListener('click', () => {
      os.setCyberPivot({ deviceId: (b as HTMLElement).dataset.siemPivotEdr!, edrTab: 'processes' });
      audio.play('click', 0.45);
      ctx.openApp('endpoint');
    });
  });

  body.querySelectorAll('[data-siem-pivot-ir]').forEach((b) => {
    b.addEventListener('click', () => {
      os.setCyberPivot({ incidentId: (b as HTMLElement).dataset.siemPivotIr! });
      audio.play('click', 0.45);
      ctx.openApp('incident_resp');
    });
  });
}

// =========================================================================
// 9. ENDPOINT SECURITY (NUSASHIELD EDR: MALWARE, PERSISTENCE, PROCESSES, FW, CONFIG)
// =========================================================================
let selectedEdrHost = 'marketing_pc_01';
let edrTab: 'detections' | 'processes' | 'connections' | 'config' = 'detections';
let manualFwInput = '';

export function renderEndpointApp(body: HTMLElement, ctx: DesktopAppContext): void {
  const { os, clock, career, audio, toast } = ctx;

  const pivot = os.consumeCyberPivot();
  if (pivot) {
    if (pivot.deviceId) selectedEdrHost = pivot.deviceId;
    if (pivot.edrTab) edrTab = pivot.edrTab;
  }

  const ep = os.endpoints.find((e) => e.deviceId === selectedEdrHost) ?? os.endpoints[0];
  const hostOptions = os.endpoints
    .map((e) => `<option value="${e.deviceId}" ${e.deviceId === ep.deviceId ? 'selected' : ''}>${e.hostname} (${e.antivirusStatus})</option>`)
    .join('');

  const hostProcs = os.processes.filter((p) => p.deviceId === ep.deviceId);
  const hostConns = os.connections.filter((c) => c.deviceId === ep.deviceId);
  const activeDetections =
    os.malwareFindings.filter((m) => m.status === 'Active').length +
    os.persistenceArtifacts.filter((a) => a.status === 'Active').length;

  let tabBodyHtml = '';
  if (edrTab === 'detections') {
    const malHtml =
      os.malwareFindings.length > 0
        ? os.malwareFindings
            .map(
              (m) => `
            <div class="os-alert-card ${m.status === 'Active' ? 'crit' : 'ok'}">
              <div>
                <strong>${m.threatName}</strong> <span class="os-pill ${m.status === 'Active' ? 'crit' : 'ok'}">${m.status}</span>
                <div class="os-sub">${m.hostname} • ${m.filePath} • ${m.detectedAt}</div>
                ${m.sha256 ? `<div class="os-sub" style="font-family:var(--font-mono);">SHA-256: ${m.sha256}</div>` : ''}
              </div>
              <div class="os-row-btns">
                ${m.status === 'Active' ? `<button type="button" class="btn-primary os-xs-btn" data-edr-quar="${m.id}">${dt('edrQuarantine')}</button>` : ''}
                ${m.status === 'Quarantined' ? `<button type="button" class="btn-secondary os-xs-btn" data-edr-del="${m.id}">${dt('edrRemove')}</button>` : ''}
              </div>
            </div>
          `,
            )
            .join('')
        : `<div class="os-alert-row ok">${dt('edrClean')}</div>`;

    const persistHtml =
      os.persistenceArtifacts.length > 0
        ? `
          <div class="hud-label" style="margin-top:8px;color:#fbbf24;">${dt('edrPersistenceTitle')}</div>
          ${os.persistenceArtifacts
            .map(
              (a) => `
            <div class="os-alert-card ${a.status === 'Active' ? 'warn' : 'ok'}">
              <div>
                <strong>${a.name}</strong>
                <span class="os-pill ${a.status === 'Active' ? 'warn' : 'ok'}" style="margin-left:4px;">${a.kind.replace('_', ' ').toUpperCase()}</span>
                <div class="os-sub">${a.hostname} • ${a.location}</div>
                <div class="os-sub">${i18n.loc(a.detail)}</div>
              </div>
              <div class="os-row-btns">
                ${
                  a.status === 'Active'
                    ? `<button type="button" class="btn-primary os-xs-btn" data-edr-persist="${a.id}">${dt('edrRemovePersistBtn')}</button>`
                    : `<span class="os-pill ok">${dt('edrPersistRemoved')}</span>`
                }
              </div>
            </div>
          `,
            )
            .join('')}
        `
        : '';

    tabBodyHtml = `${malHtml}${persistHtml}`;
  } else if (edrTab === 'processes') {
    tabBodyHtml = `
      <div class="os-table-wrap" style="max-height:245px;overflow-y:auto;">
        <table class="os-table">
          <thead><tr><th>PID</th><th>Process</th><th>Signature</th><th>CPU / Mem</th><th>Action</th></tr></thead>
          <tbody>
            ${hostProcs
              .map(
                (p) => `
              <tr class="${p.suspicious && p.status === 'Running' ? 'os-row-susp' : ''}">
                <td style="font-family:var(--font-mono);">${p.pid}</td>
                <td>
                  <strong>${p.name}</strong>
                  <div class="os-sub" style="font-family:var(--font-mono);font-size:10.5px;">${p.commandLine}</div>
                </td>
                <td><span class="os-pill ${p.signed ? 'ok' : 'crit'}">${p.signed ? dt('edrSigned') : dt('edrUnsigned')}</span></td>
                <td style="font-family:var(--font-mono);white-space:nowrap;">${p.cpuPct}% / ${p.memMb}MB</td>
                <td>
                  ${
                    p.status === 'Terminated'
                      ? `<span class="os-pill ok">${dt('edrTerminated')}</span>`
                      : `<button type="button" class="${p.suspicious ? 'btn-primary' : 'btn-secondary'} os-xs-btn" data-edr-kill="${p.id}">${dt('edrTerminateBtn')}</button>`
                  }
                </td>
              </tr>
            `,
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  } else if (edrTab === 'connections') {
    const blockedBadges = [...os.blockedIps, ...os.blockedDomains]
      .slice(-8)
      .map((x) => `<span class="os-pill crit" style="font-family:var(--font-mono);font-size:10px;">${escapeHtml(x)}</span>`)
      .join('');
    tabBodyHtml = `
      <div class="os-toolbar" style="margin-bottom:8px;">
        <input type="text" class="os-input" data-edr-fw-input value="${escapeHtml(manualFwInput)}" placeholder="${dt('edrManualBlockPlaceholder')}" />
        <button type="button" class="btn-primary os-xs-btn" data-edr-fw-block>${dt('edrManualBlockBtn')}</button>
      </div>
      ${
        blockedBadges
          ? `<div style="margin-bottom:8px;display:flex;gap:5px;flex-wrap:wrap;align-items:center;"><span class="os-sub">${dt('edrBlocklistLabel')}:</span>${blockedBadges}</div>`
          : ''
      }
      <div class="os-table-wrap" style="max-height:210px;overflow-y:auto;">
        <table class="os-table">
          <thead><tr><th>Process</th><th>Remote IP / Domain</th><th>Proto</th><th>Out KB</th><th>Action</th></tr></thead>
          <tbody>
            ${hostConns
              .map(
                (c) => `
              <tr class="${c.suspicious && c.status === 'Active' ? 'os-row-susp' : ''}">
                <td style="font-family:var(--font-mono);">${c.processName}</td>
                <td>
                  <strong style="font-family:var(--font-mono);">${c.remoteIp}:${c.remotePort}</strong>
                  <div class="os-sub">${c.domain}</div>
                </td>
                <td><span class="os-pill ${c.suspicious ? 'warn' : 'neutral'}">${c.protocol}</span></td>
                <td style="font-family:var(--font-mono);">${c.bytesOutKb} KB</td>
                <td>
                  ${
                    c.status === 'Blocked'
                      ? `<span class="os-pill ok">${dt('edrBlocked')}</span>`
                      : `<button type="button" class="${c.suspicious ? 'btn-primary' : 'btn-secondary'} os-xs-btn" data-edr-block="${c.id}">${dt('edrBlockIpBtn')}</button>`
                  }
                </td>
              </tr>
            `,
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  } else {
    tabBodyHtml = `
      <div class="os-ev-detail-grid">
        <div><span class="os-sub">Host / IP</span><div><strong>${ep.hostname}</strong> (${ep.ip})</div></div>
        <div><span class="os-sub">OS / Patch</span><div>${ep.osVersion} • <span class="os-pill ${ep.patchStatus === 'Up-to-Date' ? 'ok' : 'crit'}">${ep.patchStatus}</span></div></div>
        <div>
          <span class="os-sub">Host Firewall</span>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="os-pill ${ep.firewallEnabled ? 'ok' : 'crit'}">${ep.firewallEnabled ? 'Enabled ✓' : 'DISABLED'}</span>
            ${!ep.firewallEnabled ? `<button type="button" class="btn-primary os-xs-btn" data-edr-fix-cfg="firewall">${dt('edrFixFwBtn')}</button>` : ''}
          </div>
        </div>
        <div>
          <span class="os-sub">EDR Real-Time Shield</span>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="os-pill ${ep.edrRealTimeEnabled ? 'ok' : 'crit'}">${ep.edrRealTimeEnabled ? 'Active ✓' : 'DISABLED'}</span>
            ${!ep.edrRealTimeEnabled ? `<button type="button" class="btn-primary os-xs-btn" data-edr-fix-cfg="edr">${dt('edrFixEdrBtn')}</button>` : ''}
          </div>
        </div>
        <div style="grid-column:1 / -1;">
          <span class="os-sub">Open Risky Ports</span>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:2px;">
            ${
              ep.openRiskyPorts.length > 0
                ? `${ep.openRiskyPorts.map((pt) => `<span class="os-pill crit">${pt}</span>`).join('')}
                   <button type="button" class="btn-primary os-xs-btn" data-edr-fix-cfg="ports">${dt('edrFixPortsBtn')}</button>`
                : `<span class="os-pill ok">None ✓</span>`
            }
          </div>
        </div>
      </div>
    `;
  }

  body.innerHTML = `
    <div class="os-pad os-stack">
      <div class="os-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <div>
          <strong style="color:#f8fafc;">${dt('edrEngine')}</strong>
          <div class="os-sub">${dt('edrDefs')}: ${os.defsVersion} (${os.defsUpToDate ? 'Up-to-Date ✓' : 'Update Available'})</div>
        </div>
        <div class="os-row-btns">
          <button type="button" class="btn-secondary os-xs-btn" data-edr-pivot-ev="${ep.hostname}">${dt('secOpenEv')}</button>
          <button type="button" class="btn-secondary os-xs-btn" data-edr-update>${dt('edrUpdateDefs')}</button>
        </div>
      </div>

      <div class="os-toolbar">
        <select class="os-select" data-edr-host>${hostOptions}</select>
        <button type="button" class="btn-primary" data-edr-scan>${dt('edrDeepScanBtn')}</button>
      </div>

      <div class="os-tabs" style="margin:0;">
        <button type="button" class="os-tab ${edrTab === 'detections' ? 'active' : ''}" data-edr-tab="detections">${dt('edrTabDetections')} (${activeDetections})</button>
        <button type="button" class="os-tab ${edrTab === 'processes' ? 'active' : ''}" data-edr-tab="processes">${dt('edrTabProcesses')} (${hostProcs.filter((p) => p.status === 'Running').length})</button>
        <button type="button" class="os-tab ${edrTab === 'connections' ? 'active' : ''}" data-edr-tab="connections">${dt('edrTabConnections')} (${hostConns.filter((c) => c.status === 'Active').length})</button>
        <button type="button" class="os-tab ${edrTab === 'config' ? 'active' : ''}" data-edr-tab="config">${dt('edrTabConfig')}</button>
      </div>

      <div class="os-card">
        <div class="os-stack">${tabBodyHtml}</div>
      </div>

      ${renderSmartLearningCardHtml('app_endpoint', {
        autoExpand: ctx.difficulty?.config.autoExpandLearningCard,
        compact: true,
      })}
    </div>
  `;

  bindSmartLearningCards(body, () => audio.play('click', 0.35));

  body.querySelector('[data-edr-host]')?.addEventListener('change', (e) => {
    selectedEdrHost = (e.target as HTMLSelectElement).value;
    ctx.rerender();
  });

  body.querySelectorAll('[data-edr-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      edrTab = (b as HTMLElement).dataset.edrTab as typeof edrTab;
      audio.play('click', 0.4);
      ctx.rerender();
    });
  });

  body.querySelector('[data-edr-pivot-ev]')?.addEventListener('click', (e) => {
    os.setCyberPivot({ host: (e.currentTarget as HTMLElement).dataset.edrPivotEv! });
    audio.play('click', 0.45);
    ctx.openApp('event_viewer');
  });

  body.querySelector('[data-edr-update]')?.addEventListener('click', () => {
    audio.play('success', 0.6);
    os.defsVersion = '2026.12.30-r1';
    os.defsUpToDate = true;
    ctx.notifyProjectEvent?.('cyber_action', 'edr_defs', 'Updated NusaShield threat definitions');
    toast('NusaShield threat definitions updated (2026.12.30-r1).', 'success');
    ctx.rerender();
  });

  body.querySelector('[data-edr-scan]')?.addEventListener('click', () => {
    const res = os.runEndpointDeepScan(ep.deviceId, clock.formattedTime, career);
    audio.play(res.clean ? 'success' : res.reemerged ? 'error' : 'snap', 0.65);
    ctx.notifyProjectEvent?.('cyber_action', ep.deviceId, `NusaShield EDR deep scan on ${ep.hostname}`);
    toast(res.msg, res.clean ? 'success' : res.reemerged ? 'error' : 'warn');
    ctx.rerender();
  });

  body.querySelectorAll('[data-edr-quar]').forEach((b) => {
    b.addEventListener('click', () => {
      const m = os.malwareFindings.find((x) => x.id === (b as HTMLElement).dataset.edrQuar);
      if (!m) return;
      m.status = 'Quarantined';
      audio.play('success', 0.65);
      career.recordCyberAction(true, 4);
      const targetEp = os.endpoints.find((e) => e.deviceId === m.deviceId);
      const stillActive = os.malwareFindings.some((x) => x.deviceId === m.deviceId && x.status === 'Active');
      if (targetEp && !stillActive) {
        targetEp.antivirusStatus = targetEp.isolated ? 'Isolated' : 'Protected';
      }
      const inc = os.securityIncidents.find((c) => c.id === m.incidentId || c.targetDeviceId === m.deviceId);
      if (inc) {
        inc.steps.remediated = true;
        inc.timeline.push({ time: clock.formattedTime, text: `[EDR] Quarantined ${m.threatName} on ${m.hostname}.` });
      }
      toast(`Quarantined ${m.threatName} on ${m.hostname}! (+4 Cyber XP)`, 'success');
      ctx.rerender();
    });
  });

  body.querySelectorAll('[data-edr-del]').forEach((b) => {
    b.addEventListener('click', () => {
      const m = os.malwareFindings.find((x) => x.id === (b as HTMLElement).dataset.edrDel);
      if (!m) return;
      m.status = 'Removed';
      audio.play('click', 0.5);
      ctx.rerender();
    });
  });

  body.querySelectorAll('[data-edr-persist]').forEach((b) => {
    b.addEventListener('click', () => {
      const res = os.removePersistenceArtifact((b as HTMLElement).dataset.edrPersist!, clock.formattedTime, career);
      if (res.ok) {
        audio.play('success', 0.65);
        toast(res.msg, 'success');
      }
      ctx.rerender();
    });
  });

  body.querySelectorAll('[data-edr-kill]').forEach((b) => {
    b.addEventListener('click', () => {
      const res = os.terminateEndpointProcess((b as HTMLElement).dataset.edrKill!, clock.formattedTime, career);
      audio.play(res.wrongAction ? 'error' : 'success', 0.65);
      toast(res.msg, res.wrongAction ? 'error' : 'success');
      ctx.rerender();
    });
  });

  body.querySelectorAll('[data-edr-block]').forEach((b) => {
    b.addEventListener('click', () => {
      const res = os.blockEndpointConnection((b as HTMLElement).dataset.edrBlock!, clock.formattedTime, career);
      audio.play(res.wrongAction ? 'error' : 'success', 0.65);
      toast(res.msg, res.wrongAction ? 'error' : 'success');
      ctx.rerender();
    });
  });

  const fwInputEl = body.querySelector<HTMLInputElement>('[data-edr-fw-input]');
  fwInputEl?.addEventListener('input', () => {
    manualFwInput = fwInputEl.value;
  });
  body.querySelector('[data-edr-fw-block]')?.addEventListener('click', () => {
    const val = fwInputEl?.value.trim() || manualFwInput;
    if (!val) return;
    const res = os.blockManualFirewallIndicator(val, clock.formattedTime, career);
    audio.play(res.wrongAction ? 'error' : 'success', 0.65);
    if (res.msg) toast(res.msg, res.wrongAction ? 'error' : 'success');
    if (res.ok) manualFwInput = '';
    ctx.rerender();
  });

  body.querySelectorAll('[data-edr-fix-cfg]').forEach((b) => {
    b.addEventListener('click', () => {
      const action = (b as HTMLElement).dataset.edrFixCfg as 'firewall' | 'edr' | 'ports';
      const res = os.fixEndpointConfig(ep.deviceId, action, clock.formattedTime, career);
      if (res.ok) {
        audio.play('success', 0.65);
        toast(res.msg, 'success');
      }
      ctx.rerender();
    });
  });
}

// =========================================================================
// 10. INCIDENT RESPONSE (SOC PLAYBOOK + ROOT CAUSE + LIVE CONTAINMENT + CHAINS)
// =========================================================================
export function renderIncidentRespApp(body: HTMLElement, ctx: DesktopAppContext): void {
  const { os, clock, career, tickets, devices, audio, toast } = ctx;
  const pivot = os.consumeCyberPivot();
  if (pivot?.incidentId) {
    os.selectedIncidentId = pivot.incidentId;
  }

  const cases = os.securityIncidents;
  const sel = cases.find((c) => c.id === os.selectedIncidentId) ?? cases[0];

  if (!sel) {
    body.innerHTML = `<div class="os-pad"><div class="detail-box">${dt('edrClean')}</div></div>`;
    return;
  }

  const done = sel.status === 'Resolved' || sel.status === 'Escalated' || sel.status === 'DismissedFP';
  const st = os.getIncidentContainmentStatus(sel);
  const targetEp = os.endpoints.find((e) => e.deviceId === sel.targetDeviceId);

  const checkRow = (label: string, ok: boolean, actionHtml = '') => `
    <div class="os-step-row ${ok ? 'done' : ''}">
      <span>${label}</span>
      <div class="os-row-btns">
        ${ok ? `<span class="os-pill ok">${dt('irDone')}</span>` : actionHtml || `<span class="os-pill warn">${dt('irPending')}</span>`}
      </div>
    </div>
  `;

  const containmentRows: string[] = [
    checkRow(
      dt('irEvidenceCount', { have: sel.evidenceIds.length, need: sel.minEvidenceCount }),
      st.evidenceReady,
      `<button type="button" class="btn-secondary os-xs-btn" data-ir-pivot="siem">${dt('secOpenSiem')}</button>
       <button type="button" class="btn-secondary os-xs-btn" data-ir-pivot="event_viewer">${dt('secOpenEv')}</button>`,
    ),
  ];

  if (sel.requiresQuarantine) {
    containmentRows.push(
      checkRow(
        dt('edrTabDetections'),
        st.quarantineReady,
        `<button type="button" class="btn-secondary os-xs-btn" data-ir-pivot-edr="detections">${dt('secOpenEdr')}</button>`,
      ),
    );
  }
  if (sel.requiresPersistenceRemoval) {
    containmentRows.push(
      checkRow(
        dt('irPersistCheck'),
        st.persistenceReady,
        `<button type="button" class="btn-secondary os-xs-btn" data-ir-pivot-edr="detections">${dt('secOpenEdr')}</button>`,
      ),
    );
  }
  if (sel.requiresProcessKill) {
    containmentRows.push(
      checkRow(
        dt('edrTabProcesses'),
        st.processReady,
        `<button type="button" class="btn-secondary os-xs-btn" data-ir-pivot-edr="processes">${dt('secOpenEdr')}</button>`,
      ),
    );
  }
  if (sel.requiresIpBlock) {
    containmentRows.push(
      checkRow(
        `${dt('edrBlockIpBtn')} (${sel.sourceIp})`,
        st.ipBlockReady,
        `<button type="button" class="btn-secondary os-xs-btn" data-ir-pivot-edr="connections">${dt('secOpenEdr')}</button>`,
      ),
    );
  }
  if (sel.requiresConfigFix) {
    containmentRows.push(
      checkRow(
        dt('irConfigCheck'),
        st.configReady,
        `<button type="button" class="btn-secondary os-xs-btn" data-ir-pivot-edr="config">${dt('secOpenEdr')}</button>`,
      ),
    );
  }
  if (sel.requiresAccountLock || sel.isFalsePositive) {
    containmentRows.push(
      checkRow(
        dt('irLockAccountBtn', { user: sel.affectedUser }),
        !sel.isFalsePositive && st.accountReady,
        `<button type="button" class="${sel.isFalsePositive ? 'btn-secondary' : 'btn-primary'} os-xs-btn" data-ir-lock-acct ${done ? 'disabled' : ''}>${dt('irLockAccountBtn', { user: sel.affectedUser })}</button>`,
      ),
    );
  }
  if (sel.requiresIsolate || sel.isFalsePositive) {
    const isoAction =
      targetEp?.isolated && !done
        ? `<button type="button" class="btn-secondary os-xs-btn" data-ir-unisolate>${dt('irUnisolateBtn', { host: sel.affectedHost })}</button>`
        : `<button type="button" class="${sel.isFalsePositive ? 'btn-secondary' : 'btn-primary'} os-xs-btn" data-ir-isolate ${done ? 'disabled' : ''}>${dt('irIsolateBtn', { host: sel.affectedHost })}</button>`;
    containmentRows.push(
      checkRow(
        dt('irIsolateBtn', { host: sel.affectedHost }),
        !sel.isFalsePositive && st.isolatedReady,
        isoAction,
      ),
    );
  }
  if (sel.requiresDeepScan) {
    containmentRows.push(
      checkRow(
        dt('irDeepScanCheck'),
        st.deepScanReady,
        `<button type="button" class="btn-secondary os-xs-btn" data-ir-pivot-edr="detections">${dt('secOpenEdr')}</button>`,
      ),
    );
  }

  const rootCauseHtml = sel.rootCauseOptions
    .map((opt) => {
      const isSel = sel.selectedRootCauseId === opt.id;
      const cls = sel.rootCauseVerified && opt.correct ? 'btn-success' : isSel && !opt.correct ? 'btn-danger' : 'btn-secondary';
      return `<button type="button" class="${cls} report-opt-btn" data-ir-rc="${escapeHtml(opt.id)}" ${done || sel.rootCauseVerified ? 'disabled' : ''}>${escapeHtml(i18n.loc(opt.label))}</button>`;
    })
    .join('');

  const chainBannerHtml =
    sel.chainId && sel.chainContext
      ? `<div class="os-alert-row" style="background:rgba(168,85,247,0.16);border-color:rgba(168,85,247,0.5);color:#e9d5ff;">
           ${escapeHtml(dt('irChainBanner', {
             chain: sel.chainId,
             stage: sel.chainStage ?? 1,
             total: sel.chainTotal ?? 3,
             origin: sel.chainContext.originHost,
             ip: sel.chainContext.attackerIp,
           }))}
         </div>`
      : '';

  const isContained = done || sel.status === 'Contained' || sel.steps.endpointIsolated || sel.isFalsePositive;
  const spreadPillHtml = sel.spreadHosts.length > 0
    ? `<span class="os-pill crit">${escapeHtml(dt('irSpreadEscalated', { count: sel.spreadHosts.length }))}</span>`
    : isContained
      ? `<span class="os-pill ok">${escapeHtml(dt('irSpreadContained'))}</span>`
      : `<span class="os-pill warn">${escapeHtml(dt('irSpreadTimer', { sec: Math.ceil(sel.spreadTimerSec) }))}</span>`;

  const stagesHtml = sel.attackStages
    .map((stg, idx) => {
      const activeCls = idx === sel.currentStageIndex ? (idx >= 2 ? 'crit' : 'warn') : idx < sel.currentStageIndex ? 'ok' : 'neutral';
      return `<span class="os-pill ${activeCls}" style="font-size:10px;">${escapeHtml(i18n.loc(stg))}</span>`;
    })
    .join('');

  const sevTriageHtml = (['Low', 'Medium', 'High', 'Critical'] as const)
    .map((sv) => {
      const active = sel.assessedSeverity === sv;
      return `<button type="button" class="${active ? 'btn-primary' : 'btn-secondary'} os-xs-btn" data-ir-sev="${sv}" ${done ? 'disabled' : ''}>${sv}</button>`;
    })
    .join('');

  const chronologyHtml = `
    <div class="os-card" style="padding:8px 10px;border-color:rgba(56,189,248,0.3);margin-top:4px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px;">
        <span class="hud-label" style="color:#38bdf8;">${dt('irChronologyTitle')}</span>
        ${spreadPillHtml}
      </div>
      <div style="font-size:11.5px;color:#e2e8f0;margin-bottom:4px;">
        <strong>${dt('irInitialAlert')}:</strong> ${escapeHtml(i18n.loc(sel.initialAlert))}
      </div>
      <div style="font-size:11px;color:#cbd5e1;margin-bottom:5px;">
        <strong>${dt('irEarlyIndicators')}:</strong>
        <ul style="margin:2px 0 0 16px;padding:0;">
          ${sel.earlyIndicators.map((ind) => `<li>${escapeHtml(i18n.loc(ind))}</li>`).join('')}
        </ul>
      </div>
      <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin-bottom:5px;">
        <span class="os-sub" style="margin-right:2px;">${dt('irAttackProgression')}:</span>
        ${stagesHtml}
      </div>
      <div class="os-sub" style="margin-bottom:2px;"><strong>${dt('irLateImpact')}:</strong> ${escapeHtml(i18n.loc(sel.lateResponseImpact))}</div>
      <div class="os-sub"><strong>${dt('irRecoveryPath')}:</strong> ${escapeHtml(i18n.loc(sel.recoveryPath))}</div>
    </div>
  `;

  body.innerHTML = `
    <div class="os-pad">
      <div class="ticket-layout">
        <div class="ticket-list">
          <div class="hud-label">${dt('irActiveCases')} (${cases.length})</div>
          ${cases
            .map((c) => {
              const cDone = c.status === 'Resolved' || c.status === 'Escalated' || c.status === 'DismissedFP';
              return `
            <button type="button" class="ticket-item ${c.id === sel.id ? 'selected' : ''}" data-ir-select="${escapeHtml(c.id)}">
              <div class="ticket-item-top">
                <span class="ticket-id">${escapeHtml(c.code)} • ${escapeHtml(c.difficulty)}${c.chainId ? ` • ${escapeHtml(c.chainId)}` : ''}${c.spreadHosts.length > 0 ? ' • SPREAD!' : ''}</span>
                <span class="os-pill ${cDone ? 'ok' : c.severity === 'Critical' ? 'crit' : 'warn'}">${escapeHtml(c.status)}</span>
              </div>
              <div class="ticket-item-title">${escapeHtml(i18n.loc(c.title))}</div>
              <div class="ticket-item-meta">${escapeHtml(c.affectedHost)} • ${escapeHtml(c.affectedUser)} • ${escapeHtml(c.sourceIp)}</div>
            </button>
          `;
            })
            .join('')}
        </div>

        <div class="detail-box">
          <div>
            <span class="ticket-id">${escapeHtml(sel.code)} • ${dt('irDifficultyLabel')}: ${escapeHtml(sel.difficulty)} • ${escapeHtml(i18n.loc(sel.categoryLabel))} • ${escapeHtml(sel.affectedHost)} (${escapeHtml(sel.affectedUser)})</span>
            <h3 style="font-size:15.5px;color:#f8fafc;margin-top:2px;">${escapeHtml(i18n.loc(sel.title))}</h3>
            <p style="font-size:12px;color:#cbd5e1;margin-top:4px;">${escapeHtml(i18n.loc(sel.summary))}</p>
            <div class="os-sub" style="margin-top:4px;">${dt('irScopeLabel')}: <strong>${escapeHtml(sel.scopeAssets.join(' • '))}</strong></div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">
              ${sel.iocs.map((ioc) => `<span class="os-pill neutral" style="font-family:var(--font-mono);font-size:10px;">${escapeHtml(ioc)}</span>`).join('')}
            </div>
          </div>

          ${chronologyHtml}

          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:4px;">
            <span class="hud-label" style="margin:0;">${dt('irSeverityTriage')}:</span>
            ${sevTriageHtml}
          </div>

          ${chainBannerHtml}

          ${
            sel.recommendEscalate && !done
              ? `<div class="os-alert-row" style="background:rgba(245,158,11,0.14);border-color:rgba(245,158,11,0.45);color:#fde68a;">${dt('irRecommendEscalate')}</div>`
              : ''
          }

          <div class="hud-label">${dt('irContainmentTitle')}</div>
          <div class="os-stack">${containmentRows.join('')}</div>

          <div class="hud-label" style="margin-top:6px;">${dt('irRootCauseTitle')}</div>
          <div class="report-options">${rootCauseHtml}</div>

          ${
            ctx.hints && ctx.difficulty
              ? renderHintWidgetHtml(
                  buildCyberIncidentHints(sel),
                  ctx.hints,
                  ctx.difficulty,
                  done,
                )
              : ''
          }

          ${renderSmartLearningCardHtml('app_incident_resp', {
            autoExpand: ctx.difficulty?.config.autoExpandLearningCard,
            compact: true,
          })}

          <div class="hud-label" style="margin-top:6px;">${dt('siemTimeline')}</div>
          <div class="timeline" style="max-height:105px;overflow-y:auto;">
            ${sel.timeline.map((t) => `<div class="timeline-row"><span class="timeline-time">${escapeHtml(t.time)}</span><span>${escapeHtml(t.text)}</span></div>`).join('')}
          </div>

          ${
            done
              ? `<div class="report-done">${dt('irResolvedBanner')} ${escapeHtml(sel.resolutionNote)}</div>
                 ${sel.postIncidentReport ? `<div class="os-card" style="margin-top:6px;padding:8px;"><div class="hud-label" style="margin-bottom:4px;">${dt('irPostReportTitle')}</div><pre class="os-log-box" style="margin:0;white-space:pre-wrap;font-size:11px;">${escapeHtml(sel.postIncidentReport)}</pre></div>` : ''}`
              : `
            <div class="action-row" style="flex-wrap:wrap;">
              <button type="button" class="btn-success" data-ir-finish="resolve" ${!st.allContained ? 'disabled' : ''}>${dt('irStep5')}</button>
              <button type="button" class="btn-secondary" data-ir-finish="escalate" ${!st.evidenceReady || !st.rootCauseReady ? 'disabled' : ''}>${dt('irEscalate')}</button>
              <button type="button" class="btn-secondary" data-ir-dismiss-fp ${!st.evidenceReady || !st.rootCauseReady ? 'disabled' : ''}>${dt('irDismissFpBtn')}</button>
            </div>
          `
          }
        </div>
      </div>
    </div>
  `;

  bindSmartLearningCards(body, () => audio.play('click', 0.35));
  if (ctx.hints && ctx.difficulty) {
    bindHintWidget(body, ctx.hints, ctx.difficulty, {
      onAudioClick: () => audio.play('click', 0.4),
      onScoreDeduct: (cost) => {
        career.state.score = Math.max(0, career.state.score - cost);
      },
      onRerender: () => ctx.rerender(),
    });
  }

  body.querySelectorAll('[data-ir-select]').forEach((b) => {
    b.addEventListener('click', () => {
      os.selectedIncidentId = (b as HTMLElement).dataset.irSelect!;
      ctx.rerender();
    });
  });

  body.querySelectorAll('[data-ir-sev]').forEach((b) => {
    b.addEventListener('click', () => {
      const sev = (b as HTMLElement).dataset.irSev as 'Low' | 'Medium' | 'High' | 'Critical';
      const res = os.assessIncidentSeverity(sel.id, sev, clock.formattedTime);
      if (res.ok) {
        audio.play('click', 0.45);
        toast(res.msg, 'info');
      }
      ctx.rerender();
    });
  });

  body.querySelectorAll('[data-ir-pivot]').forEach((b) => {
    b.addEventListener('click', () => {
      const target = (b as HTMLElement).dataset.irPivot as 'siem' | 'event_viewer';
      if (target === 'siem') os.setCyberPivot({ search: sel.affectedHost });
      else os.setCyberPivot({ host: sel.affectedHost });
      audio.play('click', 0.45);
      ctx.openApp(target);
    });
  });

  body.querySelectorAll('[data-ir-pivot-edr]').forEach((b) => {
    b.addEventListener('click', () => {
      const tab = (b as HTMLElement).dataset.irPivotEdr as 'detections' | 'processes' | 'connections' | 'config';
      os.setCyberPivot({ deviceId: sel.targetDeviceId, edrTab: tab });
      audio.play('click', 0.45);
      ctx.openApp('endpoint');
    });
  });

  body.querySelector('[data-ir-lock-acct]')?.addEventListener('click', () => {
    const res = os.lockCompromisedAccount(sel.affectedUser, clock.formattedTime, career, sel.id);
    audio.play(res.wrongAction || res.premature ? 'error' : res.ok ? 'success' : 'click', 0.6);
    if (res.msg) toast(res.msg, res.wrongAction ? 'error' : res.premature ? 'warn' : res.ok ? 'success' : 'info');
    ctx.rerender();
  });

  body.querySelector('[data-ir-isolate]')?.addEventListener('click', () => {
    const res = os.isolateEndpoint(sel.id, clock.formattedTime, career);
    audio.play(res.wrongAction || res.premature ? 'error' : 'snap', 0.65);
    if (res.msg) toast(res.msg, res.wrongAction ? 'error' : res.premature ? 'warn' : 'success');
    ctx.rerender();
  });

  body.querySelector('[data-ir-unisolate]')?.addEventListener('click', () => {
    const res = os.unisolateEndpoint(sel.targetDeviceId, clock.formattedTime, career);
    if (res.ok) {
      audio.play(res.reinfected ? 'error' : 'click', 0.6);
      toast(res.msg, res.reinfected ? 'error' : 'info');
    }
    ctx.rerender();
  });

  body.querySelectorAll('[data-ir-rc]').forEach((b) => {
    b.addEventListener('click', () => {
      const res = os.verifyIncidentRootCause(sel.id, (b as HTMLElement).dataset.irRc!, clock.formattedTime, career);
      audio.play(res.ok ? 'success' : 'error', 0.65);
      toast(res.msg, res.ok ? 'success' : 'error');
      ctx.rerender();
    });
  });

  body.querySelectorAll('[data-ir-finish]').forEach((b) => {
    b.addEventListener('click', () => {
      const mode = (b as HTMLElement).dataset.irFinish as 'resolve' | 'escalate';
      const res = os.completeSecurityIncident(sel.id, mode, clock.formattedTime, career, tickets, devices);
      if (!res.ok) {
        audio.play('error', 0.55);
        if (res.message) toast(res.message, 'warn');
        return;
      }
      audio.play('success', 0.8);
      toast(res.message, 'success');
      ctx.onCyberIncidentCompleted?.(sel, mode === 'escalate' ? 'escalated' : 'success');
      ctx.rerender();
    });
  });

  body.querySelector('[data-ir-dismiss-fp]')?.addEventListener('click', () => {
    const res = os.dismissFalsePositive(sel.id, clock.formattedTime, career, tickets, devices);
    if (!res.ok) {
      audio.play('error', 0.65);
      if (res.message) toast(res.message, res.wrongAction ? 'error' : 'warn');
      ctx.rerender();
      return;
    }
    audio.play('success', 0.8);
    toast(res.message, 'success');
    ctx.onCyberIncidentCompleted?.(sel, 'dismissed_fp');
    ctx.rerender();
  });
}
