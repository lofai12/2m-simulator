import { i18n } from '../i18n';
import { L4 } from '../hardware/hw-sim';
import type { InfrastructureSystem } from '../infrastructure';
import type { InventoryProcurementSystem } from '../inventory';
import { bindSmartLearningCards, renderSmartLearningCardHtml } from '../learning/smart-learning';
import type { DeviceUIContext } from './device-ui';

/**
 * Physical Server Room Rack Inspection UI for:
 * - Rack A (srv_rack_compute): DC-01, APP-01, NAS-01 (Physical PSUs, RAID-5 Hot-Swap Bays, Console, Power Cycle)
 * - Rack C (srv_rack_power): Rack UPS 3000VA + Tower Backup Server TOWER-BK01 (Breaker, VRLA Battery Swap, Power)
 */
export function renderPhysicalServerRackUI(
  container: HTMLElement,
  rackDeviceId: 'srv_rack_compute' | 'srv_rack_power',
  infra: InfrastructureSystem,
  inventory: InventoryProcurementSystem,
  ctx: DeviceUIContext,
  rerender: () => void,
): void {
  container.className = 'modal-panel device-theme-lan';

  if (rackDeviceId === 'srv_rack_compute') {
    const dc = infra.getHost('dc_01');
    const app = infra.getHost('app_01');
    const nas = infra.getHost('nas_01');
    const psuStock = inventory.getPart('psu_server_750w')?.stock ?? 0;
    const hddStock = inventory.getPart('hdd_raid_4tb')?.stock ?? 0;

    container.innerHTML = `
      <div class="modal-header">
        <div class="modal-title-group">
          <div class="modal-title">${L4('Rack A — Compute & Storage Servers (DC-01 • APP-01 • NAS-01)', 'Rack A — Compute & Storage Servers (DC-01 • APP-01 • NAS-01)')}</div>
          <span class="modal-subtitle">${L4('RUANG SERVER FISIK • REDUNDANT PSU • RAID-5 HOT-SWAP • CONSOLE', 'PHYSICAL SERVER ROOM • REDUNDANT PSU • RAID-5 HOT-SWAP • CONSOLE')}</span>
        </div>
        <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
      </div>
      <div class="modal-body">
        ${renderSmartLearningCardHtml('srv_rack_compute', {
          autoExpand: ctx.difficulty?.config.autoExpandLearningCard,
          compact: true,
        })}
        <div class="diag-grid">
          <div class="diag-card ${dc.powerOn && dc.psu1Ok ? 'ok' : 'fault'}">
            <div class="diag-title">U1-U2: DC-01 (10.10.0.53)</div>
            <div class="diag-status ${dc.powerOn ? 'ok' : 'fault'}">PSU: ${dc.psu1Ok ? 'OK' : 'FAIL'} • Fiber: ${infra.fiberUplink.moduleHealthy ? 'UP' : 'DOWN'}</div>
          </div>
          <div class="diag-card ${app.powerOn && (app.psu1Ok || app.psu2Ok) ? 'ok' : 'fault'}">
            <div class="diag-title">U3-U4: APP-01 ERP (10.10.0.15)</div>
            <div class="diag-status ${app.powerOn && (app.psu1Ok || app.psu2Ok) ? 'ok' : 'fault'}">${app.psu1Ok || app.psu2Ok ? 'ONLINE • PSU 750W OK ✓' : 'OFFLINE — PSU 0V FAULT!'}</div>
          </div>
          <div class="diag-card ${nas.raidStatus === 'OPTIMAL' ? 'ok' : 'fault'}">
            <div class="diag-title">U5-U6: NAS-01 RAID-5 (10.10.0.20)</div>
            <div class="diag-status ${nas.raidStatus === 'OPTIMAL' ? 'ok' : 'fault'}">${nas.raidStatus === 'OPTIMAL' ? 'RAID-5 OPTIMAL (4×4TB) ✓' : `DEGRADED — BAY ${nas.raidFailedBay} FAULT!`}</div>
          </div>
        </div>

        <div class="action-row">
          <button class="${!app.psu1Ok && !app.psu2Ok ? 'btn-primary' : 'btn-secondary'}" data-rack-act="swap_app_psu">
            ${L4(`Ganti Redundant PSU 750W APP-01 (Stok: ${psuStock})`, `Hot-Swap APP-01 750W PSU (Stock: ${psuStock})`)}
          </button>
          <button class="${nas.raidStatus === 'DEGRADED' ? 'btn-primary' : 'btn-secondary'}" data-rack-act="swap_raid_hdd">
            ${L4(`Hot-Swap HDD 4TB RAID Bay 3 (Stok: ${hddStock})`, `Hot-Swap RAID Bay 3 4TB HDD (Stock: ${hddStock})`)}
          </button>
          <button class="btn-secondary" data-rack-act="cycle_app">${L4('Power Cycle APP-01', 'Power Cycle APP-01')}</button>
          <button class="btn-secondary" data-rack-act="cycle_dc">${L4('Cek Console DC-01', 'Inspect DC-01 Console')}</button>
        </div>

        <div class="srv-port-strip">
          <div class="hud-label">${L4('INSPEKSI PORT & TRACE KABEL RACK A (RJ45 • SFP+ FIBER • IPMI)', 'RACK A PORT & CABLE TRACE INSPECTOR (RJ45 • SFP+ FIBER • IPMI)')}</div>
          <div class="srv-port-grid">
            <span class="srv-port-chip ok">SFP+1: LC-FIBER → SW-01 (10G)</span>
            <span class="srv-port-chip ${dc.powerOn ? 'ok' : 'fault'}">NIC1: CAT6-DC01 → PP-01</span>
            <span class="srv-port-chip ${app.powerOn ? 'ok' : 'fault'}">NIC1: CAT6-APP01 → PP-02</span>
            <span class="srv-port-chip ${nas.raidStatus === 'OPTIMAL' ? 'ok' : 'warn'}">BOND0: 2×10G NAS → SW-01</span>
            <span class="srv-port-chip ok">IPMI: MGMT-VLAN99 (10.10.99.x)</span>
          </div>
        </div>

        <div class="console-log">
          ${[...app.eventLogs.slice(0, 3), ...nas.eventLogs.slice(0, 3), ...dc.eventLogs.slice(0, 2)]
            .map((l) => `<div>[${l.time}] [${l.level}] ${l.msg}</div>`)
            .join('')}
        </div>
      </div>
    `;

    container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
    bindSmartLearningCards(container, () => ctx.audio.play('click', 0.35));
    container.querySelectorAll('[data-rack-act]').forEach((b) => {
      b.addEventListener('click', () => {
        const act = (b as HTMLElement).dataset.rackAct!;
        if (act === 'swap_app_psu') {
          const needed = !app.psu1Ok && !app.psu2Ok;
          const res = inventory.consumePart('psu_server_750w', 'AST-SRV-NAS01', ctx.clock.formattedTime, needed);
          if (!res.ok) {
            ctx.audio.play('error', 0.65);
            ctx.toast(res.error ?? 'Out of stock!', 'warn');
            return;
          }
          ctx.audio.playHardwareSfx('part_swap');
          if (needed) {
            inventory.recordRemovedComponent('Server PSU 750W (Dead)', 'psu', 'AST-SRV-NAS01', ctx.clock.formattedTime, '0V Failure on APP-01');
          }
          infra.physicalReplaceServerPsu('app_01', ctx.clock.formattedTime);
          ctx.toast(L4('PSU Server APP-01 terpasang! Server kembali ONLINE di Network Tools & Server Admin.', 'APP-01 Server PSU installed! Host is back ONLINE in Network Tools & Server Admin.'), 'success');
          rerender();
        } else if (act === 'swap_raid_hdd') {
          const needed = nas.raidStatus === 'DEGRADED';
          const res = inventory.consumePart('hdd_raid_4tb', 'AST-SRV-NAS01', ctx.clock.formattedTime, needed);
          if (!res.ok) {
            ctx.audio.play('error', 0.65);
            ctx.toast(res.error ?? 'Out of stock!', 'warn');
            return;
          }
          ctx.audio.playHardwareSfx('ssd_mount');
          if (needed) {
            inventory.recordRemovedComponent('Enterprise HDD 4TB (Bay 3)', 'storage', 'AST-SRV-NAS01', ctx.clock.formattedTime, 'RAID-5 SMART Failure');
          }
          infra.physicalSwapRaidDrive(ctx.clock.formattedTime);
          ctx.toast(L4('HDD Bay 3 diganti! Array RAID-5 NAS-01 kembali OPTIMAL.', 'Bay 3 HDD swapped! NAS-01 RAID-5 array rebuilt OPTIMAL.'), 'success');
          rerender();
        } else if (act === 'cycle_app') {
          const res = infra.physicalPowerCycleHost('app_01', ctx.clock.formattedTime);
          if (res.ok) {
            inventory.logAssetRepair('AST-SRV-NAS01', {
              time: ctx.clock.formattedTime,
              action: 'Physical power cycle performed on APP-01 (Rack A U3-U4)',
              technician: 'IT Support (You)',
              outcome: 'ok',
            });
          }
          ctx.audio.play(res.ok ? 'snap' : 'error', 0.6);
          ctx.toast(res.msg, res.ok ? 'success' : 'error');
          rerender();
        } else if (act === 'cycle_dc') {
          inventory.logAssetRepair('AST-SRV-DC01', {
            time: ctx.clock.formattedTime,
            action: `Inspected DC-01 console (${dc.tempC}°C, DNS ${infra.isDnsHealthy() ? 'OK' : 'DOWN'})`,
            technician: 'IT Support (You)',
            outcome: infra.isDnsHealthy() ? 'ok' : 'warn',
          });
          ctx.audio.play('click', 0.5);
          ctx.toast(
            L4(
              `DC-01 fisik normal (${dc.tempC}°C). Layanan DNS: ${infra.isDnsHealthy() ? 'OK' : 'DOWN (bisa restart via Remote Server Admin)'}.`,
              `DC-01 physical healthy (${dc.tempC}°C). DNS Service: ${infra.isDnsHealthy() ? 'OK' : 'DOWN (restart via Remote Server Admin)'}.`,
            ),
            'info',
          );
        }
      });
    });
    return;
  }

  // Rack C: UPS 3000VA & Tower Backup Server
  const ups = infra.ups;
  const bk = infra.getHost('tower_bk01');
  const batStock = inventory.getPart('ups_battery_12v')?.stock ?? 0;

  container.innerHTML = `
    <div class="modal-header">
      <div class="modal-title-group">
        <div class="modal-title">${L4('Rack C — UPS 3000VA & Tower Backup Server (TOWER-BK01)', 'Rack C — UPS 3000VA & Tower Backup Server (TOWER-BK01)')}</div>
        <span class="modal-subtitle">${L4('MANAJEMEN DAYA RUANG SERVER • BATERAI VRLA • BREAKER AC', 'SERVER ROOM POWER • VRLA BATTERY • AC INPUT BREAKER')}</span>
      </div>
      <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
    </div>
    <div class="modal-body">
      ${renderSmartLearningCardHtml('srv_rack_power', {
        autoExpand: ctx.difficulty?.config.autoExpandLearningCard,
        compact: true,
      })}
      <div class="diag-grid">
        <div class="diag-card ${!ups.breakerTripped ? 'ok' : 'fault'}">
          <div class="diag-title">UPS-01 AC Input Breaker</div>
          <div class="diag-status ${!ups.breakerTripped ? 'ok' : 'fault'}">${ups.breakerTripped ? 'BREAKER TRIPPED (ON BATTERY!)' : '220V AC ONLINE ✓'}</div>
        </div>
        <div class="diag-card ${ups.batteryHealthy ? 'ok' : 'fault'}">
          <div class="diag-title">VRLA 12V 9Ah Battery Bank</div>
          <div class="diag-status ${ups.batteryHealthy ? 'ok' : 'fault'}">${ups.batteryHealthy ? `${ups.batteryPct}% HEALTHY ✓` : `${ups.batteryPct}% DEGRADED — REPLACE!`}</div>
        </div>
        <div class="diag-card ${bk.powerOn ? 'ok' : 'fault'}">
          <div class="diag-title">TOWER-BK01 (10.10.0.30)</div>
          <div class="diag-status ${bk.powerOn ? 'ok' : 'fault'}">${bk.powerOn ? `ONLINE • Last Backup ${bk.lastBackupAt}` : 'OFFLINE'}</div>
        </div>
      </div>

      <div class="action-row">
        <button class="${ups.breakerTripped ? 'btn-primary' : 'btn-secondary'}" data-ups-act="reset_breaker">
          ${L4('Reset Breaker Input AC UPS', 'Reset UPS AC Input Breaker')}
        </button>
        <button class="${!ups.batteryHealthy ? 'btn-primary' : 'btn-secondary'}" data-ups-act="swap_battery">
          ${L4(`Ganti Baterai UPS 12V 9Ah (Stok: ${batStock})`, `Replace 12V 9Ah UPS Battery (Stock: ${batStock})`)}
        </button>
        <button class="btn-secondary" data-ups-act="cycle_tower">${L4('Restart Fisik TOWER-BK01', 'Physical Restart TOWER-BK01')}</button>
      </div>

      <div class="console-log">
        ${bk.eventLogs.slice(0, 6).map((l) => `<div>[${l.time}] [${l.level}] ${l.msg}</div>`).join('')}
      </div>
    </div>
  `;

  container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
  bindSmartLearningCards(container, () => ctx.audio.play('click', 0.35));
  container.querySelectorAll('[data-ups-act]').forEach((b) => {
    b.addEventListener('click', () => {
      const act = (b as HTMLElement).dataset.upsAct!;
      if (act === 'reset_breaker') {
        ctx.audio.playHardwareSfx('psu_switch_on');
        infra.physicalResetUpsBreaker(ctx.clock.formattedTime);
        ctx.toast(L4('Breaker AC UPS-01 direset ke posisi ON (220V).', 'UPS-01 AC breaker reset to ON (220V).'), 'success');
        rerender();
      } else if (act === 'swap_battery') {
        const needed = !ups.batteryHealthy;
        const res = inventory.consumePart('ups_battery_12v', 'AST-PWR-UPS01', ctx.clock.formattedTime, needed);
        if (!res.ok) {
          ctx.audio.play('error', 0.65);
          ctx.toast(res.error ?? 'Out of stock! Request via Procurement.', 'warn');
          return;
        }
        ctx.audio.playHardwareSfx('part_swap');
        if (needed) {
          inventory.recordRemovedComponent('UPS Battery 12V 9Ah (Swollen)', 'ups', 'AST-PWR-UPS01', ctx.clock.formattedTime, 'Battery Pack Degraded');
        }
        infra.physicalReplaceUpsBattery(ctx.clock.formattedTime);
        ctx.toast(L4('Baterai UPS VRLA baru terpasang (100%)!', 'New VRLA UPS battery pack installed (100%)!'), 'success');
        rerender();
      } else if (act === 'cycle_tower') {
        const res = infra.physicalPowerCycleHost('tower_bk01', ctx.clock.formattedTime);
        ctx.audio.play(res.ok ? 'snap' : 'error', 0.6);
        ctx.toast(res.msg, res.ok ? 'success' : 'error');
        rerender();
      }
    });
  });
}
