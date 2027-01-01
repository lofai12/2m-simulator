import { i18n } from '../i18n';
import { L4 } from '../hardware/hw-sim';
import type {
  FloorJackId,
  PatchCordColor,
  PatchTracingSystem,
} from '../network/patch-tracing';
import type { DeviceState, Ticket } from '../types';
import type { DeviceUIContext } from './device-ui';

const CORD_COLORS: Array<{ id: PatchCordColor; hex: string; label: string }> = [
  { id: 'blue', hex: '#2563eb', label: 'Cat6 Blue' },
  { id: 'yellow', hex: '#eab308', label: 'Cat6 Yellow' },
  { id: 'teal', hex: '#14b8a6', label: 'Cat6 Teal' },
];

/**
 * Floor / Wall RJ45 Jack Inspector Modal (FJ-FIN-02, FJ-MKT-04, FJ-HRD-01, FJ-MTG-03).
 * Lets the player inspect the physical jack, attach/detach the Tone Generator (Toner),
 * run a local Link & Ping test, and submit a Resolution Report if linked to a ticket.
 */
export function renderFloorJackUI(
  container: HTMLElement,
  device: DeviceState,
  patchTracing: PatchTracingSystem,
  ctx: DeviceUIContext,
  rerender: () => void,
  renderInlineReportHtml: (ticket: Ticket | undefined) => string,
  bindInlineReportFn: (
    el: HTMLElement,
    ticket: Ticket | undefined,
    uiCtx: DeviceUIContext,
    onDone: () => void,
  ) => void,
  checkAccGuard: (ticket: Ticket | undefined) => boolean,
): void {
  container.className = 'modal-panel device-theme-lan';
  const jackId = device.id as FloorJackId;
  const jack = patchTracing.getJack(jackId);
  const ticket = ctx.tickets.getActiveTicketForDevice(device.id);
  const ppLabel = `PP-${String(jack.patchPanelPort).padStart(2, '0')}`;
  const swLabel = jack.patchedSwitchPort
    ? `SW-${String(jack.patchedSwitchPort).padStart(2, '0')}`
    : null;

  container.innerHTML = `
    <div class="modal-header">
      <div class="modal-title-group">
        <div class="modal-title">${i18n.loc(device.name)}</div>
        <span class="modal-subtitle">${L4(
          'WALL / FLOOR JACK RJ45 • TONE GENERATOR & VERIFIKASI LINK',
          'RJ45 WALL / FLOOR JACK • TONE GENERATOR & LINK VERIFICATION',
          'RJ45フロアジャック・トーンジェネレーター＆リンク検証',
          'RJ45 墙面/地面网口 • 寻线发射器与链路验证',
        )}</span>
      </div>
      <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
    </div>
    <div class="modal-body">
      <div class="glossary-box">
        <strong>${i18n.t('devGlossaryLabel')}:</strong>
        ${L4(
          'Pasang Tone Generator (Toner) di wall jack yang mati untuk mengirim sinyal pelacak ke Ruang Server. Lalu gunakan Inductive Probe di Patch Panel Rack B untuk menemukan port yang cocok dan pasang kabel Cat6 ke port Switch dengan VLAN yang tepat!',
          'Clip the Tone Generator onto a dead wall jack to inject a tracing tone up to the Server Room. Then sweep Rack B’s Patch Panel with the Inductive Probe and patch a Cat6 cord to a healthy Switch port on the matching VLAN!',
          '死んでいるジャックにトーンジェネレーターを接続し、サーバールームのパッチパネルをプローブで探知して正しいVLANのスイッチポートへパッチしてください！',
          '将寻线发射器夹在无信号的网口上，前往机房 B 机柜用感应探测笔定位配线架端口，再用 Cat6 跳线连接至匹配 VLAN 的正常交换机端口！',
        )}
      </div>

      <div class="fj-faceplate-card">
        <div class="fj-plate">
          <div class="fj-plate-code">${jack.spec.code}</div>
          <div class="fj-port-socket ${jack.linkVerified ? 'linked' : jack.tonerAttached ? 'toned' : 'dead'}">
            <span class="fj-led"></span>
            <span class="fj-pins">RJ45 CAT6A</span>
          </div>
          ${
            jack.tonerAttached
              ? `<div class="fj-toner-badge">📡 ${L4('TONER AKTIF — MENGIRIM SINYAL 880/1240Hz', 'TONER ACTIVE — SENDING 880/1240Hz TONE', 'トーン発信中 880/1240Hz', '发射器工作中 880/1240Hz')}</div>`
              : ''
          }
        </div>
        <div class="diag-grid" style="flex:1;">
          <div class="diag-card ${jack.linkVerified ? 'ok' : 'fault'}">
            <div class="diag-title">${L4('Status Link Fisik', 'Physical Link State', '物理リンク状態', '物理链路状态')}</div>
            <div class="diag-status ${jack.linkVerified ? 'ok' : 'fault'}">
              ${jack.linkVerified ? '1000 Mbps Full Duplex ✓' : L4('NO LINK (Terputus di Patch Panel)', 'NO LINK (Unpatched / Dead)', 'リンクなし', '无链路信号')}
            </div>
          </div>
          <div class="diag-card ok">
            <div class="diag-title">${L4('Departemen & Target VLAN', 'Department & Target VLAN', '部署・必要VLAN', '所属部门与目标 VLAN')}</div>
            <div class="diag-status ok">${jack.spec.requiredVlanLabel}</div>
          </div>
          <div class="diag-card ${jack.traced ? 'ok' : 'warn'}">
            <div class="diag-title">${L4('Pemetaan Ruang Server', 'Server Room Mapping', 'サーバールーム配線', '机房配线映射')}</div>
            <div class="diag-status ${jack.traced ? 'ok' : 'warn'}">
              ${
                jack.traced
                  ? `${ppLabel} ${swLabel ? `→ ${swLabel}` : L4('(Belum di-patch ke SW-01)', '(Not patched to SW-01)')}`
                  : L4('Belum Dilacak (Gunakan Toner + Probe)', 'Untraced (Attach Toner + Probe)', '未特定（プローブ使用）', '未定位（请使用寻线器）')
              }
            </div>
          </div>
        </div>
      </div>

      <div class="action-row">
        <button class="${jack.tonerAttached ? 'btn-warn' : 'btn-primary'}" data-fj-act="toggle_toner">
          ${
            jack.tonerAttached
              ? L4('Lepas Tone Generator (Toner)', 'Detach Tone Generator', 'トーンジェネレーターを外す', '取下寻线发射器')
              : L4('Pasang Tone Generator (Kirim Sinyal ke Ruang Server)', 'Attach Tone Generator (Send Signal to Server Room)', 'トーンジェネレーターを接続（信号発信）', '连接寻线发射器（向机房发送信号）')
          }
        </button>
        <button class="btn-success" data-fj-act="test_link">
          ${L4('Uji Link & Ping Lokal', 'Run Local Link & Ping Test', 'ローカルリンク＆Pingテスト', '运行本地链路与 Ping 测试')}
        </button>
      </div>

      <div class="console-log">
        ${device.logs.map((l) => `<div>${l}</div>`).join('')}
      </div>
      ${renderInlineReportHtml(ticket)}
    </div>
  `;

  container.querySelector('[data-close]')?.addEventListener('click', ctx.onClose);
  bindInlineReportFn(container, ticket, ctx, rerender);

  container.querySelector('[data-fj-act="toggle_toner"]')?.addEventListener('click', () => {
    if (ticket && !checkAccGuard(ticket)) return;
    const attached = patchTracing.toggleToner(jackId);
    ctx.audio.playHardwareSfx('rj45_click');
    if (attached) {
      ctx.audio.playToneProbe(0.65);
      ctx.devices.log(
        device.id,
        L4(
          `[TONER] Tone Generator terpasang di ${jack.spec.code}! Menuju Ruang Server (Rack B) untuk melacak port Patch Panel.`,
          `[TONER] Tone Generator clipped onto ${jack.spec.code}! Head to Server Room (Rack B) to probe the Patch Panel.`,
          `[TONER] ${jack.spec.code}にトーンジェネレーター接続完了！サーバールーム(Rack B)で探知してください。`,
          `[TONER] 已在 ${jack.spec.code} 夹上寻线发射器！请前往机房 B 机柜探测配线架端口。`,
        ),
      );
      ctx.toast(
        L4(
          `Tone Generator aktif di ${jack.spec.code}! Pergi ke Ruang Server (Rack B) & gunakan Inductive Probe.`,
          `Tone Generator active on ${jack.spec.code}! Head to Server Room (Rack B) & sweep with the Inductive Probe.`,
          `${jack.spec.code}でトーン発信中！サーバールーム(Rack B)でプローブを使用してください。`,
          `${jack.spec.code} 正在发送寻线信号！请前往机房 B 机柜使用感应探测笔。`,
        ),
        'info',
      );
    } else {
      ctx.devices.log(
        device.id,
        L4(`[TONER] Tone Generator dilepas dari ${jack.spec.code}.`, `[TONER] Detached Tone Generator from ${jack.spec.code}.`),
      );
    }
    rerender();
  });

  container.querySelector('[data-fj-act="test_link"]')?.addEventListener('click', () => {
    if (ticket && !checkAccGuard(ticket)) return;
    const res = patchTracing.runLinkAndPingTest(jackId);
    for (const line of res.terminalLines) {
      ctx.devices.log(device.id, line);
    }
    if (res.ok) {
      ctx.audio.play('success', 0.8);
      device.fixed = true;
      if (ticket) {
        ctx.tickets.markDeviceVerified(ticket.id, ctx.clock.formattedTime, false);
      }
      ctx.toast(i18n.loc(res.summary), 'success');
    } else {
      ctx.audio.play('error', 0.65);
      ctx.toast(i18n.loc(res.summary), 'warn');
    }
    rerender();
  });
}

/**
 * Renders the interactive 24-Port Patch Panel & Inductive Tone Probe + 24-Port Switch Patching Minigame
 * embedded cleanly inside Server Room Rack B (server_rack_core).
 */
export function renderPatchTracingSectionHtml(
  patchTracing: PatchTracingSystem,
): string {
  const activeToner = patchTracing.getActiveTonerJack();
  // Also allow selecting any jack that is currently traced or faulty for patching/testing
  const focusJack =
    activeToner ??
    Array.from(patchTracing.jacks.values()).find((j) => j.faultActive || j.traced) ??
    patchTracing.getJack('fj_fin_02');

  const sigPct = patchTracing.lastProbeSignal;
  const sigClass = sigPct >= 85 ? 'lock' : sigPct >= 35 ? 'warm' : 'cold';
  const probedLabel = patchTracing.lastProbedPort
    ? `PP-${String(patchTracing.lastProbedPort).padStart(2, '0')}`
    : '--';

  const ppCells = Array.from({ length: 24 }, (_, idx) => {
    const port = idx + 1;
    const ppCode = `PP-${String(port).padStart(2, '0')}`;
    const isProbed = patchTracing.lastProbedPort === port;
    const matchedJack = Array.from(patchTracing.jacks.values()).find(
      (j) => j.traced && j.patchPanelPort === port,
    );
    const isLocked = Boolean(matchedJack);
    const isPatched = Boolean(matchedJack && matchedJack.patchedSwitchPort !== null);
    const cordCls = matchedJack ? `cord-${matchedJack.patchCordColor}` : '';
    return `
      <button type="button" class="pp-port-btn ${isProbed ? 'probed' : ''} ${isLocked ? 'locked' : ''} ${isPatched ? `patched ${cordCls}` : ''}" data-pp-probe="${port}" title="${ppCode}">
        <span class="pp-led"></span>
        <span class="pp-num">${String(port).padStart(2, '0')}</span>
        ${isPatched && matchedJack ? `<span class="pp-tag">→${String(matchedJack.patchedSwitchPort).padStart(2, '0')}</span>` : ''}
      </button>
    `;
  }).join('');

  const swCells = patchTracing.switchPorts
    .map((sp) => {
      const swCode = `SW-${String(sp.port).padStart(2, '0')}`;
      const patchedBy = Array.from(patchTracing.jacks.values()).find(
        (j) => j.patchedSwitchPort === sp.port,
      );
      const isFocusPatched = focusJack.patchedSwitchPort === sp.port;
      const stCls = isFocusPatched
        ? `patched cord-${focusJack.patchCordColor}`
        : sp.status === 'available'
          ? 'avail'
          : sp.status === 'dead'
            ? 'dead'
            : sp.status === 'admin_down'
              ? 'down'
              : 'inuse';
      const stText = isFocusPatched
        ? focusJack.spec.code.slice(3)
        : sp.status === 'available'
          ? 'AVAIL'
          : sp.status === 'dead'
            ? 'DEAD'
            : sp.status === 'admin_down'
              ? 'DOWN'
              : sp.assignedTo ?? 'USE';
      return `
        <button type="button" class="sw-port-btn ${stCls}" data-sw-patch="${sp.port}" title="${swCode} • ${sp.vlanLabel} • ${stText}">
          <span class="sw-vlan-pill v${sp.vlanId}">V${sp.vlanId}</span>
          <span class="sw-num">${String(sp.port).padStart(2, '0')}</span>
          <span class="sw-st">${patchedBy ? patchedBy.spec.code.slice(3) : stText}</span>
        </button>
      `;
    })
    .join('');

  const cordPickerHtml = CORD_COLORS.map(
    (c) => `
      <button type="button" class="cord-chip ${patchTracing.selectedCordColor === c.id ? 'active' : ''}" data-cord-color="${c.id}">
        <span class="cord-dot" style="background:${c.hex};"></span>
        ${c.label}
      </button>
    `,
  ).join('');

  return `
    <div class="pt-minigame-wrap">
      <div class="pt-header-bar">
        <div>
          <div class="hud-label">${L4(
            'MINIGAME PELACAKAN KABEL & PATCH PANEL (24-PORT INDUCTIVE PROBE)',
            'CABLE TRACING & PATCH PANEL MINIGAME (24-PORT INDUCTIVE PROBE)',
            'ケーブル探知＆パッチパネル配線ミニゲーム（24ポート）',
            '网线寻线与配线架跳线小游戏（24口感应探测）',
          )}</div>
          <div class="pt-toner-status ${activeToner ? 'active' : ''}">
            ${
              activeToner
                ? `📡 ${L4('Toner Terpasang di', 'Toner Active on', 'トーン発信元', '发射器已连接')}: <strong>${activeToner.spec.code}</strong> (${activeToner.spec.requiredVlanLabel}) — ${
                    activeToner.traced
                      ? L4(`Terlacak di PP-${String(activeToner.patchPanelPort).padStart(2, '0')} ✓`, `Traced at PP-${String(activeToner.patchPanelPort).padStart(2, '0')} ✓`)
                      : L4('Klik/sapu port PP-01..PP-24 untuk mencari sinyal tertinggi!', 'Click/sweep PP-01..PP-24 to find the loudest tone!', 'PP-01〜24をクリックして最大信号を探してください！', '点击/扫描 PP-01..PP-24 寻找最强寻线信号！')
                  }`
                : L4(
                    `Target Jack: <strong>${focusJack.spec.code}</strong> (${focusJack.spec.requiredVlanLabel}) — Pasang Tone Generator di wall jack ruangan dulu untuk melacak!`,
                    `Target Jack: <strong>${focusJack.spec.code}</strong> (${focusJack.spec.requiredVlanLabel}) — Clip the Tone Generator at the room wall jack first to trace!`,
                    `対象ジャック: <strong>${focusJack.spec.code}</strong> — 先に部屋のジャックにトーンジェネレーターを接続してください！`,
                    `目标网口：<strong>${focusJack.spec.code}</strong> — 请先到对应房间的墙面网口夹上寻线发射器！`,
                  )
            }
          </div>
        </div>
        <div class="pt-meter-box">
          <div class="pt-meter-label">PROBE ${probedLabel} • ${sigPct}%</div>
          <div class="pt-meter-track">
            <div class="pt-meter-fill ${sigClass}" style="width:${sigPct}%;"></div>
          </div>
        </div>
      </div>

      <div class="pt-rack-label">${L4('1. PATCH PANEL CAT6A (PP-01 s/d PP-24) — KLIK UNTUK PROBE SINYAL TONER', '1. CAT6A PATCH PANEL (PP-01 to PP-24) — CLICK TO PROBE TONE SIGNAL', '1. CAT6A パッチパネル (PP-01〜24) — クリックで探知', '1. 六类配线架 (PP-01 至 PP-24) — 点击探测寻线信号')}</div>
      <div class="pp-grid">${ppCells}</div>

      <div class="pt-cord-row">
        <span class="pt-rack-label" style="margin:0;">${L4('2. PILIH KABEL PATCH CAT6 & KLIK PORT SWITCH SW-01:', '2. SELECT CAT6 PATCH CORD & CLICK A SWITCH PORT (SW-01):', '2. パッチコード選択＆SW-01ポートへ接続:', '2. 选择 Cat6 跳线并点击交换机端口 (SW-01)：')}</span>
        <div class="cord-picker">${cordPickerHtml}</div>
      </div>
      <div class="sw-grid">${swCells}</div>

      <div class="action-row" style="margin-top:8px;">
        <button type="button" class="btn-success" data-pt-act="run_link_test">
          ${L4(`Uji Link & Ping (${focusJack.spec.code})`, `Run Link & Ping Test (${focusJack.spec.code})`, `リンク＆Pingテスト (${focusJack.spec.code})`, `运行链路与 Ping 测试 (${focusJack.spec.code})`)}
        </button>
        ${
          focusJack.patchedSwitchPort !== null
            ? `<button type="button" class="btn-secondary" data-pt-act="unpatch">${L4('Cabut Kabel Patch', 'Unpatch Cord', 'パッチコードを抜く', '拔除跳线')}</button>`
            : ''
        }
      </div>

      ${
        patchTracing.lastTestOutput.length > 0
          ? `<div class="console-log" style="margin-top:6px;">${patchTracing.lastTestOutput.map((l) => `<div>${l}</div>`).join('')}</div>`
          : ''
      }
    </div>
  `;
}

export function bindPatchTracingSection(
  container: HTMLElement,
  patchTracing: PatchTracingSystem,
  ctx: DeviceUIContext,
  rerender: () => void,
  onLinkVerified?: (jackId: FloorJackId) => void,
): void {
  const getFocusJack = () =>
    patchTracing.getActiveTonerJack() ??
    Array.from(patchTracing.jacks.values()).find((j) => j.faultActive || j.traced) ??
    patchTracing.getJack('fj_fin_02');

  // 1. Probe Patch Panel ports PP-01..PP-24
  container.querySelectorAll<HTMLElement>('[data-pp-probe]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const port = Number(btn.dataset.ppProbe);
      const res = patchTracing.probePatchPort(port);
      ctx.audio.playToneProbe(res.signalPct / 100);
      if (res.isExactMatch && res.matchedJackId) {
        const jack = patchTracing.getJack(res.matchedJackId);
        ctx.audio.play('notify', 0.65);
        ctx.toast(
          L4(
            `SINYAL TONER TERKUNCI! ${jack.spec.code} terhubung ke PP-${String(port).padStart(2, '0')}! Sekarang patch ke port SW-01 (${jack.spec.requiredVlanLabel}).`,
            `TONE LOCKED! ${jack.spec.code} terminates at PP-${String(port).padStart(2, '0')}! Now patch to an AVAIL SW-01 port on ${jack.spec.requiredVlanLabel}.`,
            `信号ロック！${jack.spec.code}はPP-${String(port).padStart(2, '0')}です！${jack.spec.requiredVlanLabel}の空きスイッチポートへ接続してください。`,
            `信号锁定！${jack.spec.code} 对应 PP-${String(port).padStart(2, '0')}！请跳线至 ${jack.spec.requiredVlanLabel} 的可用交换机端口。`,
          ),
          'success',
        );
      }
      rerender();
    });
  });

  // 2. Patch Cord color selection
  container.querySelectorAll<HTMLElement>('[data-cord-color]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const color = btn.dataset.cordColor as PatchCordColor;
      patchTracing.selectedCordColor = color;
      ctx.audio.play('click', 0.4);
      rerender();
    });
  });

  // 3. Patch traced PP port to Switch port SW-01..SW-24
  container.querySelectorAll<HTMLElement>('[data-sw-patch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const swPort = Number(btn.dataset.swPatch);
      const jack = getFocusJack();
      const res = patchTracing.patchToSwitchPort(jack.id, swPort, patchTracing.selectedCordColor);
      if (!res.ok) {
        ctx.audio.play('error', 0.55);
        if (res.error) ctx.toast(i18n.loc(res.error), 'warn');
        return;
      }
      ctx.audio.playHardwareSfx('rj45_click');
      ctx.toast(
        L4(
          `Kabel Cat6 terpasang: PP-${String(jack.patchPanelPort).padStart(2, '0')} → SW-${String(swPort).padStart(2, '0')}. Klik Uji Link & Ping!`,
          `Cat6 cord patched: PP-${String(jack.patchPanelPort).padStart(2, '0')} → SW-${String(swPort).padStart(2, '0')}. Run Link & Ping Test!`,
          `パッチ完了: PP-${String(jack.patchPanelPort).padStart(2, '0')} → SW-${String(swPort).padStart(2, '0')}。リンクテストを実行してください！`,
          `跳线已连接：PP-${String(jack.patchPanelPort).padStart(2, '0')} → SW-${String(swPort).padStart(2, '0')}。请点击运行链路与 Ping 测试！`,
        ),
        'info',
      );
      rerender();
    });
  });

  // 4. Unpatch cord
  container.querySelector('[data-pt-act="unpatch"]')?.addEventListener('click', () => {
    const jack = getFocusJack();
    patchTracing.unpatchJack(jack.id);
    ctx.audio.playHardwareSfx('rj45_click');
    rerender();
  });

  // 5. Run Link & Ping Test
  container.querySelector('[data-pt-act="run_link_test"]')?.addEventListener('click', () => {
    const jack = getFocusJack();
    const res = patchTracing.runLinkAndPingTest(jack.id);
    if (res.ok) {
      ctx.audio.play('success', 0.8);
      ctx.toast(i18n.loc(res.summary), 'success');
      onLinkVerified?.(jack.id);
    } else {
      ctx.audio.play('error', 0.65);
      ctx.toast(i18n.loc(res.summary), 'warn');
      if (res.isDiagnosticMistake) {
        ctx.career.recordMistake(false);
        ctx.career.addReputation(-2, `Patch panel mismatch on ${jack.spec.code}`);
      }
    }
    rerender();
  });
}
