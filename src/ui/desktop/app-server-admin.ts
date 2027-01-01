import { i18n } from '../../i18n';
import { L4 } from '../../hardware/hw-sim';
import type { InfraFaultScenario, ServerHostId } from '../../infrastructure';
import { bindSmartLearningCards, renderSmartLearningCardHtml } from '../../learning/smart-learning';
import type { DesktopAppContext } from './apps-it';

let selectedServerId: ServerHostId = 'dc_01';

export function renderServerAdminApp(body: HTMLElement, ctx: DesktopAppContext): void {
  const infra = ctx.infra;
  if (!infra) {
    body.innerHTML = `<div class="os-pad"><div class="detail-box">Server Admin Console unavailable.</div></div>`;
    return;
  }

  const hostList = [...infra.hosts.values()];
  const host = infra.getHost(selectedServerId) ?? hostList[0];
  const reachable = infra.isHostReachable(host.id);
  const issue = infra.activeIssue;

  const hostTabsHtml = hostList
    .map((h) => {
      const up = infra.isHostReachable(h.id);
      const hasWarn = !up || h.raidStatus === 'DEGRADED' || h.services.some((s) => !s.running) || !h.permissionsOk;
      return `
        <button type="button" class="os-tab ${h.id === host.id ? 'active' : ''}" data-srv-pick="${h.id}">
          <span class="srv-dot ${!up ? 'fault' : hasWarn ? 'warn' : 'ok'}"></span>
          ${h.hostname.split('.')[0]}
        </button>
      `;
    })
    .join('');

  body.innerHTML = `
    <div class="os-pad os-stack">
      ${renderSmartLearningCardHtml('app_server_admin', {
        autoExpand: ctx.difficulty?.config.autoExpandLearningCard,
        compact: true,
      })}
      ${
        issue && !issue.resolved
          ? `
        <div class="srv-alert-banner ${issue.layer}">
          <div>
            <strong>${issue.layer === 'physical' ? '🔧 PHYSICAL FAULT' : '💻 SERVICE / CONFIG FAULT'} • ${i18n.loc(issue.title)}</strong>
            <div class="os-sub">${i18n.loc(issue.symptom)}</div>
          </div>
          <span class="os-pill ${issue.layer === 'physical' ? 'crit' : 'warn'}">${issue.layer === 'physical' ? L4('BUTUH TINDAKAN FISIK RUANG SERVER', 'PHYSICAL SERVER ROOM REQUIRED') : L4('BISA DIPERBAIKI REMOTE', 'REMOTE FIXABLE')}</span>
        </div>
      `
          : ''
      }

      <div class="os-toolbar">
        <div class="os-tabs" style="margin:0;">${hostTabsHtml}</div>
        <select class="os-select" data-srv-sim style="max-width:210px;">
          <option value="">${L4('+ Simulasi Kasus Server...', '+ Simulate Server Fault...')}</option>
          <option value="dns_service_down">DNS Internal Down (Remote)</option>
          <option value="dhcp_service_down">DHCP Service Stalled (Remote)</option>
          <option value="firewall_rule_block">Firewall Rule Misconfig (Remote)</option>
          <option value="file_share_down">NAS SMB File Share Down (Remote)</option>
          <option value="raid_degraded">NAS RAID-5 Degraded (Physical)</option>
          <option value="server_psu_failed">APP-01 PSU Dead (Physical)</option>
          <option value="fiber_sfp_down">Fiber SFP+ Uplink Down (Physical)</option>
          <option value="ups_battery_fault">UPS-01 Battery Fault (Physical)</option>
        </select>
      </div>

      <div class="os-kpi-4">
        <div class="os-kpi-box">
          <div class="hud-label">STATUS & LINK</div>
          <div class="os-kpi-val" style="font-size:15px;color:${reachable ? '#4ade80' : '#f87171'}">${reachable ? 'ONLINE' : 'UNREACHABLE'}</div>
          <div class="os-sub">${host.ip} • ${host.rackUnit}</div>
        </div>
        <div class="os-kpi-box">
          <div class="hud-label">CPU / RAM</div>
          <div class="os-kpi-val" style="font-size:15px;">${reachable ? `${host.cpuPct}% / ${host.ramPct}%` : '--'}</div>
          <div class="os-sub">${reachable ? `${host.tempC}°C` : 'No Telemetry'}</div>
        </div>
        <div class="os-kpi-box">
          <div class="hud-label">PSU & STORAGE</div>
          <div class="os-kpi-val" style="font-size:14px;color:${host.raidStatus === 'DEGRADED' || (!host.psu1Ok && !host.psu2Ok) ? '#f87171' : '#4ade80'}">${!host.psu1Ok && !host.psu2Ok ? 'PSU 0V FAIL' : host.raidStatus}</div>
          <div class="os-sub">Disk ${host.storageUsedPct}% • Backup ${host.lastBackupAt}</div>
        </div>
        <div class="os-kpi-box">
          <div class="hud-label">FIBER SFP+ & UPS</div>
          <div class="os-kpi-val" style="font-size:14px;color:${infra.fiberUplink.moduleHealthy && infra.ups.batteryHealthy ? '#4ade80' : '#f87171'}">${infra.fiberUplink.rxPowerDbm} dBm</div>
          <div class="os-sub">UPS ${infra.ups.batteryPct}% • ${infra.ups.breakerTripped ? 'BREAKER TRIP' : '220V OK'}</div>
        </div>
      </div>

      ${
        !reachable
          ? `
        <div class="os-card" style="border-color:rgba(239,68,68,0.5);background:rgba(127,29,29,0.22);">
          <div class="hud-label" style="color:#fca5a5;">${L4('KONEKSI REMOTE TERPUTUS (GANGGUAN FISIK)', 'REMOTE CONSOLE UNREACHABLE (PHYSICAL FAULT)')}</div>
          <p style="font-size:13px;color:#fecaca;margin:6px 0;">
            ${L4(
              `${host.hostname} (${host.ip}) tidak merespons SSH/WinRM! Remote Admin TIDAK dapat memperbaiki kerusakan fisik (PSU mati, Fiber SFP+ putus, kabel lepas, atau UPS trip). Silakan berjalan ke Ruang Server (${host.rackUnit}) untuk penanganan fisik.`,
              `${host.hostname} (${host.ip}) is unreachable via SSH/WinRM! Remote Admin CANNOT repair physical hardware faults (dead PSU, failed Fiber SFP+, unplugged cable, or tripped UPS). Walk to the Server Room (${host.rackUnit}) for physical intervention.`,
            )}
          </p>
        </div>
      `
          : `
        <div class="os-split-2">
          <div class="os-card">
            <div class="hud-label">${L4('LAYANAN SERVER (SERVICES)', 'SERVER SERVICES')}</div>
            <div class="inv-req-list">
              ${host.services
                .map(
                  (s) => `
                <div class="inv-part-row">
                  <div>
                    <strong>${s.name}</strong> <span class="os-sub">(${s.port})</span>
                    <div class="os-sub" style="color:${s.running ? '#4ade80' : '#f87171'}">${s.running ? 'RUNNING ✓' : `STOPPED — ${s.configError ?? 'Fault'}`}</div>
                  </div>
                  <button type="button" class="${s.running ? 'btn-secondary' : 'btn-primary'} os-xs-btn" data-srv-restart="${s.id}">${L4('Restart Service', 'Restart')}</button>
                </div>
              `,
                )
                .join('')}
            </div>

            ${
              host.id === 'fw_01'
                ? `
              <div class="hud-label" style="margin-top:10px;">${L4('ATURAN FIREWALL (FW-01)', 'FIREWALL POLICY RULES (FW-01)')}</div>
              <div class="inv-req-list">
                ${infra.firewallRules
                  .map(
                    (r) => `
                  <div class="inv-part-row">
                    <div>
                      <strong>${r.id}: ${r.name}</strong>
                      <div class="os-sub" style="color:${r.action === r.shouldBe ? '#4ade80' : '#f87171'}">Action: ${r.action}</div>
                    </div>
                    <button type="button" class="btn-secondary os-xs-btn" data-fw-toggle="${r.id}">${L4('Ubah', 'Toggle')}</button>
                  </div>
                `,
                  )
                  .join('')}
              </div>
            `
                : ''
            }
          </div>

          <div class="os-card">
            <div class="hud-label">${L4('BACKUP, PERMISSIONS & MAINTENANCE', 'BACKUP, PERMISSIONS & MAINTENANCE')}</div>
            <div class="os-btn-grid" style="margin-bottom:10px;">
              <button type="button" class="btn-secondary" data-srv-act="backup">${L4('Jalankan Snapshot Backup', 'Run Snapshot Backup')}</button>
              <button type="button" class="${host.permissionsOk ? 'btn-secondary' : 'btn-primary'}" data-srv-act="acl">${L4('Perbaiki Share Permissions / ACL', 'Sync Share ACL Permissions')}</button>
              ${
                host.raidStatus === 'DEGRADED'
                  ? `<button type="button" class="btn-danger" data-srv-act="raid_remote">${L4('Rebuild RAID via Remote', 'Remote RAID Rebuild')}</button>`
                  : ''
              }
            </div>
            <div class="hud-label">${L4('EVENT LOG SERVER', 'SERVER EVENT LOGS')}</div>
            <div class="timeline" style="max-height:150px;overflow-y:auto;">
              ${host.eventLogs
                .slice(0, 10)
                .map((l) => `<div class="timeline-row"><span class="timeline-time">${l.time}</span><span style="color:${l.level === 'ERROR' ? '#fca5a5' : l.level === 'WARN' ? '#fcd34d' : '#cbd5e1'}">[${l.level}] ${l.msg}</span></div>`)
                .join('')}
            </div>
          </div>
        </div>
      `
      }
    </div>
  `;

  body.querySelectorAll('[data-srv-pick]').forEach((b) => {
    b.addEventListener('click', () => {
      ctx.audio.play('click', 0.35);
      selectedServerId = (b as HTMLElement).dataset.srvPick as ServerHostId;
      ctx.rerender();
    });
  });

  body.querySelector('[data-srv-sim]')?.addEventListener('change', (e) => {
    const val = (e.target as HTMLSelectElement).value as InfraFaultScenario | '';
    if (!val) return;
    const iss = infra.triggerScenario(val, ctx.clock.formattedTime);
    selectedServerId = iss.targetHostId;
    ctx.audio.play('notify', 0.65);
    ctx.toast(`${i18n.loc(iss.title)} — ${i18n.loc(iss.symptom)}`, 'warn');
    ctx.rerender();
  });

  body.querySelectorAll('[data-srv-restart]').forEach((b) => {
    b.addEventListener('click', () => {
      const svcId = (b as HTMLElement).dataset.srvRestart!;
      const res = infra.remoteRestartService(host.id, svcId, ctx.clock.formattedTime);
      ctx.audio.play(res.ok ? 'success' : 'error', 0.65);
      ctx.toast(res.msg, res.ok ? 'success' : 'error');
      ctx.rerender();
    });
  });

  body.querySelectorAll('[data-fw-toggle]').forEach((b) => {
    b.addEventListener('click', () => {
      const ruleId = (b as HTMLElement).dataset.fwToggle!;
      const res = infra.remoteToggleFirewallRule(ruleId, ctx.clock.formattedTime);
      ctx.audio.play(res.ok ? 'snap' : 'error', 0.6);
      ctx.toast(res.msg, res.ok ? 'success' : 'error');
      ctx.rerender();
    });
  });

  body.querySelectorAll('[data-srv-act]').forEach((b) => {
    b.addEventListener('click', () => {
      const act = (b as HTMLElement).dataset.srvAct!;
      if (act === 'backup') {
        const res = infra.remoteRunBackup(host.id, ctx.clock.formattedTime);
        ctx.audio.play(res.ok ? 'success' : 'error', 0.6);
        ctx.toast(res.msg, res.ok ? 'success' : 'error');
      } else if (act === 'acl') {
        const res = infra.remoteFixPermissions(host.id, ctx.clock.formattedTime);
        ctx.audio.play(res.ok ? 'success' : 'error', 0.6);
        ctx.toast(res.msg, res.ok ? 'success' : 'error');
      } else if (act === 'raid_remote') {
        ctx.audio.play('error', 0.7);
        ctx.toast(
          L4(
            'GAGAL! Disk Bay 3 rusak secara fisik (SMART Failure). Harus ganti HDD fisik di Rack A Ruang Server!',
            'FAILED! Bay 3 HDD is physically dead (SMART Failure). You must physically swap the drive at Server Room Rack A!',
          ),
          'error',
        );
      }
      ctx.rerender();
    });
  });

  bindSmartLearningCards(body, () => ctx.audio.play('click', 0.35));
}
