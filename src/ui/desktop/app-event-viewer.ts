import { dt } from '../../desktop/desktop-i18n';
import type { EventLogChannel } from '../../desktop/desktop-types';
import { i18n } from '../../i18n';
import { bindSmartLearningCards, renderSmartLearningCardHtml } from '../../learning/smart-learning';
import { escapeHtml } from '../../utils/html';
import type { DesktopAppContext } from './apps-it';

let evChannel: 'All' | EventLogChannel = 'All';
let evHostFilter = 'ALL';
let evSuspiciousOnly = false;
let evSearch = '';
let selectedEvId = '';

export function renderEventViewerApp(body: HTMLElement, ctx: DesktopAppContext): void {
  const { os, clock, career, audio, toast } = ctx;

  // Apply incoming cross-app pivot if present
  const pivot = os.consumeCyberPivot();
  if (pivot) {
    if (pivot.host) evHostFilter = pivot.host;
    if (pivot.channel) evChannel = pivot.channel;
    if (pivot.search !== undefined) evSearch = pivot.search;
    evSuspiciousOnly = false;
  }

  const hosts = Array.from(new Set(os.eventLogs.map((e) => e.host)));
  const q = evSearch.trim().toLowerCase();

  const filtered = os.eventLogs.filter((e) => {
    if (evChannel !== 'All' && e.channel !== evChannel) return false;
    if (evHostFilter !== 'ALL' && e.host !== evHostFilter) return false;
    if (evSuspiciousOnly && !e.suspicious) return false;
    if (q) {
      const hay = `${e.eventId} ${e.host} ${e.user} ${e.source} ${e.sourceIp ?? ''} ${e.processName ?? ''} ${e.incidentId ?? ''} ${i18n.loc(e.summary)}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const selected = filtered.find((e) => e.id === selectedEvId) ?? filtered[0] ?? null;
  if (selected) selectedEvId = selected.id;

  const rowsHtml =
    filtered.length > 0
      ? filtered
          .map((e) => {
            const lvlCls =
              e.level === 'Critical'
                ? 'crit'
                : e.level === 'Error' || e.level === 'Warning'
                  ? 'warn'
                  : 'neutral';
            return `
              <tr class="${selected?.id === e.id ? 'os-row-selected' : ''} ${e.suspicious ? 'os-row-susp' : ''}" data-ev-select="${escapeHtml(e.id)}">
                <td style="font-family:var(--font-mono);white-space:nowrap;">${escapeHtml(e.timestamp)}<div class="os-sub">${escapeHtml(e.channel)}</div></td>
                <td style="font-family:var(--font-mono);font-weight:700;">${escapeHtml(e.eventId)}</td>
                <td><span class="os-pill ${lvlCls}">${escapeHtml(e.level)}</span></td>
                <td><strong>${escapeHtml(e.host)}</strong><div class="os-sub">${escapeHtml(e.user)}${e.sourceIp ? ` • ${escapeHtml(e.sourceIp)}` : ''}</div></td>
                <td>
                  ${e.suspicious ? `<span class="os-pill crit" style="margin-right:4px;">${dt('evSuspiciousBadge')}</span>` : `<span class="os-pill ok" style="margin-right:4px;">${dt('evNormalBadge')}</span>`}
                  ${escapeHtml(i18n.loc(e.summary))}
                </td>
                <td>
                  ${
                    e.collectedAsEvidence
                      ? `<span class="os-pill ok">${dt('evCollectedBadge')}</span>`
                      : `<button type="button" class="btn-secondary os-xs-btn" data-ev-collect="${escapeHtml(e.id)}">${dt('evCollectBtn')}</button>`
                  }
                </td>
              </tr>
            `;
          })
          .join('')
      : `<tr><td colspan="6" style="text-align:center;color:#94a3b8;padding:16px;">${dt('startNoResults')}</td></tr>`;

  const detailHtml = selected
    ? `
      <div class="os-ev-detail-grid">
        <div><span class="os-sub">Event ID / Channel</span><div><strong>EVT-${escapeHtml(selected.eventId)}</strong> (${escapeHtml(selected.channel)} • ${escapeHtml(selected.source)})</div></div>
        <div><span class="os-sub">Host / User</span><div><strong>${escapeHtml(selected.host)}</strong> • ${escapeHtml(selected.user)}</div></div>
        ${selected.sourceIp ? `<div><span class="os-sub">Source IP</span><div style="font-family:var(--font-mono);color:#f87171;">${escapeHtml(selected.sourceIp)}</div></div>` : ''}
        ${selected.processName ? `<div><span class="os-sub">Process / PID</span><div style="font-family:var(--font-mono);">${escapeHtml(selected.processName)}${selected.pid ? ` (PID ${escapeHtml(selected.pid)})` : ''}</div></div>` : ''}
        ${selected.sha256 ? `<div style="grid-column:1 / -1;"><span class="os-sub">SHA-256</span><div style="font-family:var(--font-mono);font-size:11px;color:#38bdf8;word-break:break-all;">${escapeHtml(selected.sha256)}</div></div>` : ''}
      </div>
      <div class="os-log-box" style="margin-top:8px;">${escapeHtml(i18n.loc(selected.detail))}</div>
      <div class="os-alert-row ${selected.suspicious ? 'warn' : 'ok'}" style="margin-top:8px;font-size:11.5px;">
        <strong>${dt('evBaselineTitle')}:</strong> ${escapeHtml(selected.suspicious ? dt('evBaselineAnomaly') : dt('evBaselineNormal'))}
      </div>
      <div class="os-row-btns" style="margin-top:8px;flex-wrap:wrap;">
        ${
          selected.collectedAsEvidence
            ? `<span class="os-pill ok">${dt('evCollectedBadge')}</span>`
            : `<button type="button" class="btn-primary os-xs-btn" data-ev-collect="${escapeHtml(selected.id)}">${dt('evCollectBtn')}</button>`
        }
        <button type="button" class="btn-secondary os-xs-btn" data-ev-correlate="${escapeHtml(selected.incidentId ?? selected.host)}">${dt('evCorrelateBtn')}</button>
        ${evHostFilter !== 'ALL' || evSearch ? `<button type="button" class="btn-secondary os-xs-btn" data-ev-reset-filter>${dt('evClearFilterBtn')}</button>` : ''}
        <button type="button" class="btn-secondary os-xs-btn" data-ev-pivot-siem="${escapeHtml(selected.host)}">${dt('secOpenSiem')}</button>
        <button type="button" class="btn-secondary os-xs-btn" data-ev-pivot-edr="${escapeHtml(selected.deviceId)}">${dt('secOpenEdr')}</button>
        ${
          selected.incidentId
            ? `<button type="button" class="btn-secondary os-xs-btn" data-ev-pivot-ir="${escapeHtml(selected.incidentId)}">${dt('secOpenIr')} (${escapeHtml(selected.incidentId)})</button>`
            : ''
        }
      </div>
    `
    : `<div class="os-sub">${dt('evSelectPrompt')}</div>`;

  body.innerHTML = `
    <div class="os-pad os-stack">
      ${renderSmartLearningCardHtml('app_event_viewer', {
        autoExpand: ctx.difficulty?.config.autoExpandLearningCard,
        compact: true,
      })}
      <div class="os-toolbar">
        <div class="os-tabs" style="margin:0;">
          <button type="button" class="os-tab ${evChannel === 'All' ? 'active' : ''}" data-ev-chan="All">${dt('evAllChannels')}</button>
          <button type="button" class="os-tab ${evChannel === 'Security' ? 'active' : ''}" data-ev-chan="Security">${dt('evChanSecurity')}</button>
          <button type="button" class="os-tab ${evChannel === 'System' ? 'active' : ''}" data-ev-chan="System">${dt('evChanSystem')}</button>
          <button type="button" class="os-tab ${evChannel === 'Application' ? 'active' : ''}" data-ev-chan="Application">${dt('evChanApplication')}</button>
        </div>
        <select class="os-select" data-ev-host style="max-width:165px;">
          <option value="ALL">${dt('evAllHosts')}</option>
          ${hosts.map((h) => `<option value="${escapeHtml(h)}" ${evHostFilter === h ? 'selected' : ''}>${escapeHtml(h)}</option>`).join('')}
        </select>
        <button type="button" class="os-tab ${evSuspiciousOnly ? 'active' : ''}" data-ev-susp>${dt('evSuspiciousOnly')}</button>
        <input type="text" class="os-input" data-ev-search value="${escapeHtml(evSearch)}" placeholder="${dt('evSearchPlaceholder')}" />
      </div>

      <div class="os-table-wrap" style="max-height:230px;overflow-y:auto;">
        <table class="os-table os-fe-table">
          <thead><tr><th>Time</th><th>ID</th><th>Level</th><th>Host / User</th><th>Summary</th><th>IR</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>

      <div class="os-card">
        <div class="hud-label" style="margin-bottom:6px;">${dt('evDetailTitle')}</div>
        ${detailHtml}
      </div>
    </div>
  `;

  bindSmartLearningCards(body, () => audio.play('click', 0.35));

  body.querySelectorAll('[data-ev-chan]').forEach((b) => {
    b.addEventListener('click', () => {
      evChannel = (b as HTMLElement).dataset.evChan as typeof evChannel;
      ctx.rerender();
    });
  });

  body.querySelector('[data-ev-host]')?.addEventListener('change', (e) => {
    evHostFilter = (e.target as HTMLSelectElement).value;
    ctx.rerender();
  });

  body.querySelector('[data-ev-susp]')?.addEventListener('click', () => {
    evSuspiciousOnly = !evSuspiciousOnly;
    ctx.rerender();
  });

  const searchEl = body.querySelector<HTMLInputElement>('[data-ev-search]');
  searchEl?.addEventListener('input', () => {
    evSearch = searchEl.value;
    ctx.rerender();
  });

  body.querySelectorAll('[data-ev-select]').forEach((row) => {
    row.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('button')) return;
      selectedEvId = (row as HTMLElement).dataset.evSelect!;
      audio.play('click', 0.35);
      ctx.notifyProjectEvent?.('event_viewer_inspect', selectedEvId, `Event Viewer inspected ${selectedEvId}`);
      ctx.rerender();
    });
  });

  body.querySelectorAll('[data-ev-collect]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = (b as HTMLElement).dataset.evCollect!;
      const res = os.collectEventEvidence(id, clock.formattedTime, career);
      if (res.ok) {
        audio.play('snap', 0.55);
        toast(res.msg, 'success');
      } else if (res.msg) {
        toast(res.msg, 'info');
      }
      ctx.notifyProjectEvent?.('event_viewer_inspect', id, `Event Viewer log ${id} verified`);
      ctx.rerender();
    });
  });

  body.querySelector('[data-ev-correlate]')?.addEventListener('click', (e) => {
    const token = (e.currentTarget as HTMLElement).dataset.evCorrelate ?? '';
    evChannel = 'All';
    evHostFilter = 'ALL';
    evSuspiciousOnly = false;
    evSearch = token;
    audio.play('click', 0.45);
    ctx.rerender();
  });

  body.querySelector('[data-ev-reset-filter]')?.addEventListener('click', () => {
    evChannel = 'All';
    evHostFilter = 'ALL';
    evSuspiciousOnly = false;
    evSearch = '';
    audio.play('click', 0.4);
    ctx.rerender();
  });

  body.querySelector('[data-ev-pivot-siem]')?.addEventListener('click', (e) => {
    const host = (e.currentTarget as HTMLElement).dataset.evPivotSiem!;
    os.setCyberPivot({ search: host });
    audio.play('click', 0.45);
    ctx.openApp('siem');
  });

  body.querySelector('[data-ev-pivot-edr]')?.addEventListener('click', (e) => {
    const deviceId = (e.currentTarget as HTMLElement).dataset.evPivotEdr!;
    os.setCyberPivot({ deviceId, edrTab: 'processes' });
    audio.play('click', 0.45);
    ctx.openApp('endpoint');
  });

  body.querySelector('[data-ev-pivot-ir]')?.addEventListener('click', (e) => {
    const incId = (e.currentTarget as HTMLElement).dataset.evPivotIr!;
    os.setCyberPivot({ incidentId: incId });
    audio.play('click', 0.45);
    ctx.openApp('incident_resp');
  });
}
