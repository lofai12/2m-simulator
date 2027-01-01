import { T568A_ORDER, T568B_ORDER } from '../devices';
import {
  L4,
  conditionCssClass,
  conditionLabel,
  evaluatePcHardware,
  type ComponentCondition,
  type HardwareTestReport,
} from '../hardware/hw-sim';

function condBadgeHtml(cond: ComponentCondition): string {
  return `<span class="cond-badge ${cond}">${conditionLabel(cond)}</span>`;
}

function pulseCls(lastAct: string | undefined, keys: string[]): string {
  return lastAct && keys.includes(lastAct) ? ' hw-just-acted' : '';
}

export function renderTestReportStripHtml(report: HardwareTestReport | null | undefined): string {
  if (!report || !report.ran) return '';
  return `
    <div class="hw-test-strip ${report.passed ? 'pass' : 'fail'}">
      <div class="hw-test-header">
        <span class="hw-test-pill ${report.passed ? 'pass' : 'fail'}">${report.passed ? L4('UJI LULUS ✓', 'TEST PASS ✓', 'テスト合格 ✓', '测试通过 ✓') : L4('UJI GAGAL ✗', 'TEST FAIL ✗', 'テスト不合格 ✗', '测试失败 ✗')}</span>
        <span class="hw-test-summary">${report.summary}</span>
      </div>
      <div class="hw-test-stages">
        ${report.stages
          .map(
            (st) => `
          <div class="hw-stage-chip ${st.status}">
            <span class="hw-stage-dot"></span>
            <span class="hw-stage-name">${st.label}</span>
            <span class="hw-stage-detail">${st.detail}</span>
          </div>`,
          )
          .join('')}
      </div>
    </div>
  `;
}

/**
 * 1. Realistic ATX Motherboard & Interconnected PC Component Workbench
 * Diagnostic-first: components remain UNCHECKED until inspected or probed via POST.
 * Includes PC Case Side Panel, Power Chain, 24-Pin ATX/EPS, 4-Slot DDR4 with latches,
 * M.2 NVMe / 2.5" SATA (Data + Power cables), CPU Fan PWM, and USB Keyboard/Mouse.
 */
export function renderPcComponentBoardHtml(
  d: Record<string, unknown>,
  lastAct?: string,
): string {
  const ev = evaluatePcHardware(d);
  const lastReport = (d.lastTestReport as HardwareTestReport | null | undefined) ?? null;

  const psuVoltage = !ev.powerToPsu
    ? '0.0V AC'
    : ev.powerToMobo
      ? '+12.04V / +5.01VSB'
      : '220V IN → 0V MOBO!';
  const fanRpm = !ev.powerToMobo || d.fanHeaderUnplugged
    ? '0 RPM'
    : d.fanDusty
      ? '4120 RPM (94°C)'
      : '1450 RPM (46°C)';

  const ramChecked = Boolean(d.ramChecked);
  const overallRamCond: ComponentCondition = !ramChecked
    ? 'unchecked'
    : ev.ramB2Cond === 'removed' || ev.ramA2Cond === 'removed'
      ? 'removed'
      : ev.ramB2Cond === 'faulty'
        ? 'faulty'
        : ev.ramA2Cond === 'unlatched' || ev.ramB2Cond === 'unlatched'
          ? 'unlatched'
          : ev.ramA2Cond === 'loose'
            ? 'loose'
            : 'healthy';

  const a2Title = conditionLabel(ev.ramA2Cond);
  const b2Title = conditionLabel(ev.ramB2Cond);

  const sataMeta = !d.storageChecked
    ? L4('Klik untuk inspeksi drive & kabel', 'Click to inspect drive & cables', 'クリックしてドライブとケーブル点検', '点击检测硬盘与线缆')
    : ev.isSataDrive
      ? `DATA: ${d.sataDataUnplugged ? L4('LEPAS!', 'UNPLUGGED!', '未接続!', '未插!') : 'OK'} • PWR: ${d.sataPowerUnplugged ? L4('LEPAS!', 'UNPLUGGED!', '未接続!', '未插!') : 'OK'}`
      : d.storageLoose
        ? L4('M.2 Kendor / No Boot', 'M.2 Loose / No Boot', 'M.2緩み', 'M.2松动')
        : '512GB PCIe Gen4 OK ✓';

  const periphMeta = !d.periphChecked
    ? L4('USB Keyboard & Mouse', 'USB Keyboard & Mouse', 'USBキーボード＆マウス', 'USB键盘与鼠标')
    : `KB: ${d.kbFaulty ? L4('RUSAK', 'FAULTY', '故障', '损坏') : d.kbLoose ? L4('KENDOR', 'LOOSE', '緩み', '松动') : 'OK'} • MS: ${d.mouseFaulty ? L4('RUSAK', 'FAULTY', '故障', '损坏') : d.mouseLoose ? L4('KENDOR', 'LOOSE', '緩み', '松动') : 'OK'}`;

  return `
    <div class="pc-internals-panel ${ev.caseOpen ? 'case-open' : 'case-closed'}">
      <div class="comp-board-top">
        <div class="pc-mobo-badge">
          ATX TOWER • Q670 CORP •
          <span class="case-pill ${ev.caseOpen ? 'open' : 'closed'}">
            ${ev.caseOpen ? L4('CASING TERBUKA', 'SIDE PANEL OPEN', 'ケース開放中', '机箱已打开') : L4('CASING TERTUTUP', 'SIDE PANEL CLOSED', 'ケース閉鎖中', '机箱已关闭')}
          </span>
          <span class="case-pill ${ev.livePower ? 'live' : 'safe'}">
            ${ev.livePower ? L4('⚡ LISTRIK AKTIF', '⚡ LIVE POWER', '⚡ 通電中', '⚡ 通电中') : L4('✓ DAYA AMAN (0V)', '✓ POWER SAFE (0V)', '✓ 無通電安全', '✓ 断电安全')}
          </span>
        </div>
        <div class="post-led-strip" title="Motherboard Debug POST LEDs">
          <span class="post-led ${ev.led5v}">5VSB</span>
          <span class="post-led ${ev.ledCpu}">CPU</span>
          <span class="post-led ${ev.ledDram}">DRAM</span>
          <span class="post-led ${ev.ledBoot}">BOOT</span>
        </div>
      </div>

      <div class="pc-internals-grid">
        <button type="button" class="pc-part-chip clickable ${conditionCssClass(ev.powerCond)}${pulseCls(lastAct, ['check_outlet', 'check_cable', 'check_psu', 'toggle_psu'])}" data-act="check_psu">
          <span class="pc-part-led"></span>
          <div class="pc-part-top-row">
            <span class="pc-part-name">PSU 500W & AC</span>
            ${condBadgeHtml(ev.powerCond)}
          </div>
          <span class="pc-part-meta">${d.psuInspected ? psuVoltage : L4('Stopkontak • IEC • Sakelar', 'Outlet • IEC • Rocker', 'コンセント・IEC・スイッチ', '插座・电源线・开关')}</span>
        </button>

        <button type="button" class="pc-part-chip clickable ${ev.caseOpen ? conditionCssClass(ev.moboCond) : 'locked'}${pulseCls(lastAct, ['check_atx24', 'toggle_case'])}" data-act="check_atx24">
          <span class="pc-part-led"></span>
          <div class="pc-part-top-row">
            <span class="pc-part-name">MOBO 24-PIN ATX</span>
            ${ev.caseOpen ? condBadgeHtml(ev.moboCond) : `<span class="cond-badge locked">🔒 ${L4('TUTUP', 'CLOSED', '閉', '关')}</span>`}
          </div>
          <span class="pc-part-meta">${d.atx24Checked ? (ev.powerToMobo ? '24-Pin + 8-Pin EPS OK ✓' : L4('Konektor Kendor (0V)!', 'Connector Loose (0V)!', 'コネクタ緩み!', '接口松动!')) : L4('Butuh buka casing', 'Open case to inspect', 'ケースを開けて点検', '需打开机箱检测')}</span>
        </button>

        <button type="button" class="pc-part-chip clickable ${ev.caseOpen ? conditionCssClass(ev.coolingCond) : 'locked'}${pulseCls(lastAct, ['check_thermal'])}" data-act="check_thermal">
          <span class="pc-part-led"></span>
          <div class="pc-part-top-row">
            <span class="pc-part-name">CPU FAN 4-PIN</span>
            ${ev.caseOpen ? condBadgeHtml(ev.coolingCond) : `<span class="cond-badge locked">🔒 ${L4('TUTUP', 'CLOSED', '閉', '关')}</span>`}
          </div>
          <span class="pc-part-meta">${d.thermalChecked ? fanRpm : 'Header CPU_FAN & Heatsink'}</span>
        </button>

        <button type="button" class="pc-part-chip clickable ${ev.caseOpen ? conditionCssClass(overallRamCond) : 'locked'}${pulseCls(lastAct, ['check_ram', 'ram_latch', 'ram_eject'])}" data-act="check_ram">
          <span class="pc-part-led"></span>
          <div class="pc-part-top-row">
            <span class="pc-part-name">DDR4 DIMM A2/B2</span>
            ${ev.caseOpen ? condBadgeHtml(overallRamCond) : `<span class="cond-badge locked">🔒 ${L4('TUTUP', 'CLOSED', '閉', '关')}</span>`}
          </div>
          <div class="dimm-slot-row">
            <span class="dimm-slot empty">A1</span>
            <span class="dimm-slot ${ev.ramA2Cond === 'removed' ? 'empty' : !ramChecked ? '' : conditionCssClass(ev.ramA2Cond)}" title="${a2Title}">A2${d.ramA2Unlatched ? '🔓' : ''}</span>
            <span class="dimm-slot empty">B1</span>
            <span class="dimm-slot ${ev.ramB2Cond === 'removed' ? 'empty' : !ramChecked ? '' : conditionCssClass(ev.ramB2Cond)}" title="${b2Title}">B2${d.ramB2Unlatched ? '🔓' : ''}</span>
          </div>
          <span class="pc-part-meta">${ramChecked ? (ev.ramReady ? '16GB Dual-Ch Latched ✓' : `${a2Title} / ${b2Title}`) : '2×8GB DDR4-3200'}</span>
        </button>

        <button type="button" class="pc-part-chip clickable ${ev.caseOpen ? conditionCssClass(ev.storageCond) : 'locked'}${pulseCls(lastAct, ['check_ssd', 'toggle_sata_data', 'toggle_sata_pwr'])}" data-act="check_ssd">
          <span class="pc-part-led"></span>
          <div class="pc-part-top-row">
            <span class="pc-part-name">${ev.storageInterface}</span>
            ${ev.caseOpen ? condBadgeHtml(ev.storageCond) : `<span class="cond-badge locked">🔒 ${L4('TUTUP', 'CLOSED', '閉', '关')}</span>`}
          </div>
          <span class="pc-part-meta">${sataMeta}</span>
        </button>

        <button type="button" class="pc-part-chip clickable ${conditionCssClass(ev.peripheralsCond)}${pulseCls(lastAct, ['check_periph', 'fix_kb', 'fix_mouse'])}" data-act="check_periph">
          <span class="pc-part-led"></span>
          <div class="pc-part-top-row">
            <span class="pc-part-name">${L4('KEYBOARD & MOUSE', 'KEYBOARD & MOUSE', 'キーボード＆マウス', '键盘与鼠标')}</span>
            ${condBadgeHtml(ev.peripheralsCond)}
          </div>
          <span class="pc-part-meta">${periphMeta}</span>
        </button>
      </div>
      ${renderTestReportStripHtml(lastReport)}
    </div>
  `;
}

/**
 * 2. Monitor Rear I/O Port, Power & Display Settings Workbench
 */
export function renderMonitorRearIoHtml(
  d: Record<string, unknown>,
  lastAct?: string,
): string {
  const correctInput = String(d.correctInput ?? 'HDMI-1');
  const currentInput = String(d.inputSource ?? 'VGA');
  const powerInspected = Boolean(d.powerInspected);
  const powerCableLoose = Boolean(d.powerCableLoose);
  const powerOn = d.powerOn !== false;
  const cableInspected = Boolean(d.cableInspected);
  const cableLoose = Boolean(d.cableLoose);
  const cableFaulty = Boolean(d.cableFaulty);
  const osdChecked = Boolean(d.osdChecked);
  const outOfRange = Boolean(d.displayOutOfRange);
  const lastReport = (d.lastTestReport as HardwareTestReport | null | undefined) ?? null;

  const pwrCond: ComponentCondition = !powerInspected
    ? 'unchecked'
    : powerCableLoose
      ? 'loose'
      : !powerOn
        ? 'faulty'
        : 'healthy';

  const ports = ['HDMI-1', 'DisplayPort', 'USB-C', 'VGA'];

  return `
    <div class="pc-internals-panel">
      <div class="pc-mobo-badge">${L4('PANEL I/O BELAKANG MONITOR, DAYA & PENGATURAN DISPLAY', 'MONITOR REAR I/O, POWER & DISPLAY SETTINGS', 'モニター背面I/O・電源・表示設定', '显示器背面接口、电源与显示设置')}</div>
      <div class="io-port-strip">
        <button type="button" class="io-port-box clickable ${conditionCssClass(pwrCond)}${pulseCls(lastAct, ['check_mon_pwr'])}" data-act="check_mon_pwr">
          <div class="pc-part-top-row">
            <span class="io-port-name">AC 220V</span>
            ${condBadgeHtml(pwrCond)}
          </div>
          <span class="io-port-state">${!powerInspected ? L4('Klik periksa daya', 'Click to inspect', 'クリックして点検', '点击检查电源') : powerCableLoose ? L4('Kabel AC Kendor!', 'AC Cord Loose!', '電源コード緩み!', '电源线松动!') : !powerOn ? L4('Tombol Power OFF', 'Power Button OFF', '電源OFF', '电源开关关闭') : '220V ON ✓'}</span>
        </button>
        ${ports
          .map((p) => {
            const isPlugged = cableInspected && p === correctInput;
            const isActiveOsd = p === currentInput;
            const cond: ComponentCondition = !cableInspected
              ? 'unchecked'
              : isPlugged
                ? cableFaulty
                  ? 'faulty'
                  : cableLoose
                    ? 'loose'
                    : 'healthy'
                : 'unchecked';
            const cls = isPlugged ? conditionCssClass(cond) : isActiveOsd ? 'warn' : '';
            const state = isPlugged
              ? cableFaulty
                ? L4('KABEL PUTUS!', 'BROKEN CABLE!', '断線!', '线缆损坏!')
                : cableLoose
                  ? L4('KENDOR!', 'LOOSE!', '緩み!', '松动!')
                  : L4('TERPASANG ✓', 'SEATED ✓', '接続OK ✓', '已插紧 ✓')
              : isActiveOsd
                ? L4('OSD AKTIF (KOSONG)', 'OSD ACTIVE (EMPTY)', 'OSD選択中(未接続)', 'OSD选中(无信号)')
                : cableInspected
                  ? '—'
                  : '?';
            return `
              <button type="button" class="io-port-box clickable ${cls}${pulseCls(lastAct, ['inspect_cable', `src_${p}`])}" data-act="inspect_cable">
                <span class="io-port-name">${p}</span>
                <span class="io-port-state">${state}</span>
              </button>
            `;
          })
          .join('')}
        <button type="button" class="io-port-box clickable ${!osdChecked ? '' : outOfRange ? 'fault' : 'ok'}${pulseCls(lastAct, ['check_osd_mode'])}" data-act="check_osd_mode">
          <span class="io-port-name">OSD MODE</span>
          <span class="io-port-state">${!osdChecked ? L4('Belum Dicek', 'Unchecked', '未点検', '未检测') : outOfRange ? L4('144Hz Out of Range!', '144Hz Out of Range!', '144Hz範囲外!', '144Hz超出范围!') : '1080p @ 60Hz ✓'}</span>
        </button>
      </div>
      ${renderTestReportStripHtml(lastReport)}
    </div>
  `;
}

/**
 * 3. Printer Internal Mechanism Strip (Diagnostic-First Roller, Cartridge + Latch, Sensor & Connectivity)
 */
export function renderPrinterMechanismHtml(
  d: Record<string, unknown>,
  lastAct?: string,
): string {
  const rollerInspected = Boolean(d.rollerInspected);
  const cartridgeInspected = Boolean(d.cartridgeInspected);
  const connInspected = Boolean(d.connInspected);

  const rollerDirty = Boolean(d.rollerDirty);
  const sensorDusty = Boolean(d.sensorDusty);
  const cartridgeFault = Boolean(d.cartridgeFault);
  const cartridgeRemoved = Boolean(d.cartridgeRemoved);
  const cartridgeUnlatched = Boolean(d.cartridgeUnlatched);
  const lanCableLoose = Boolean(d.lanCableLoose);
  const driverOk = d.driverOk !== false;

  const rollerCond: ComponentCondition = !rollerInspected
    ? 'unchecked'
    : rollerDirty
      ? 'degraded'
      : 'healthy';
  const cartCond: ComponentCondition = !cartridgeInspected
    ? 'unchecked'
    : cartridgeRemoved
      ? 'removed'
      : cartridgeFault
        ? 'faulty'
        : cartridgeUnlatched
          ? 'unlatched'
          : 'healthy';
  const sensorCond: ComponentCondition = !rollerInspected
    ? 'unchecked'
    : sensorDusty
      ? 'degraded'
      : 'healthy';
  const connCond: ComponentCondition = !connInspected
    ? 'unchecked'
    : lanCableLoose
      ? 'loose'
      : !driverOk
        ? 'degraded'
        : 'healthy';

  return `
    <div class="pc-internals-panel">
      <div class="pc-mobo-badge">${L4('MEKANISME PRINTER (ROLLER • KARTRID • SENSOR • KONEKTIVITAS)', 'PRINTER MECHANISM (ROLLER • CARTRIDGE • SENSOR • LINK)', 'プリンター内部機構（ローラー・トナー・センサー・通信）', '打印机内部机构（搓纸轮・硒鼓・传感器・连接）')}</div>
      <div class="pc-internals-grid">
        <button type="button" class="pc-part-chip clickable ${conditionCssClass(rollerCond)}${pulseCls(lastAct, ['inspect_mech', 'clean_roller'])}" data-act="inspect_mech">
          <span class="pc-part-led"></span>
          <div class="pc-part-top-row">
            <span class="pc-part-name">PICKUP ROLLER</span>
            ${condBadgeHtml(rollerCond)}
          </div>
          <span class="pc-part-meta">${!rollerInspected ? L4('Klik untuk periksa roller', 'Click to inspect roller', 'クリックして点検', '点击检查搓纸轮') : rollerDirty ? L4('Berdebu / Slip Kertas!', 'Dusty / Slipping!', 'ホコリ付着・紙送り不良!', '积灰打滑!') : L4('Cengkeraman Bersih ✓', 'Clean Grip ✓', '正常 ✓', '抓纸正常 ✓')}</span>
        </button>

        <button type="button" class="pc-part-chip clickable ${conditionCssClass(cartCond)}${pulseCls(lastAct, ['inspect_cartridge', 'swap_cartridge', 'latch_cartridge'])}" data-act="inspect_cartridge">
          <span class="pc-part-led"></span>
          <div class="pc-part-top-row">
            <span class="pc-part-name">${L4('KARTRID TONER', 'TONER CARTRIDGE', 'トナーカートリッジ', '碳粉硒鼓')}</span>
            ${condBadgeHtml(cartCond)}
          </div>
          <span class="pc-part-meta">${!cartridgeInspected ? L4('Klik cek toner & pengunci', 'Click to inspect cartridge', 'クリックして確認', '点击检查硒鼓与卡扣') : cartridgeRemoved ? L4('Dilepas — Pasang Baru!', 'Removed — Install New!', '取外し中 — 新品装着!', '已拆下 — 请装新件!') : cartridgeFault ? `Toner ${d.tonerPct}% / Chip Error!` : cartridgeUnlatched ? L4('Kunci Kartrid Belum Klik!', 'Cartridge Latch Open!', 'ロック未固定!', '硒鼓未锁紧!') : `Toner ${d.tonerPct}% OK ✓`}</span>
        </button>

        <button type="button" class="pc-part-chip clickable ${conditionCssClass(sensorCond)}${pulseCls(lastAct, ['inspect_mech', 'clean_sensor'])}" data-act="inspect_mech">
          <span class="pc-part-led"></span>
          <div class="pc-part-top-row">
            <span class="pc-part-name">${L4('SENSOR OPTIK', 'OPTICAL SENSOR', '光学センサー', '光学传感器')}</span>
            ${condBadgeHtml(sensorCond)}
          </div>
          <span class="pc-part-meta">${!rollerInspected ? L4('Belum diperiksa', 'Unchecked', '未点検', '未检测') : sensorDusty ? L4('Tertutup Debu (False Jam)', 'Dusty (False Jam)', 'ホコリ誤検知', '灰尘误报卡纸') : L4('Pembacaan Akurat ✓', 'Clear Signal ✓', '正常 ✓', '读数正常 ✓')}</span>
        </button>

        <button type="button" class="pc-part-chip clickable ${conditionCssClass(connCond)}${pulseCls(lastAct, ['inspect_conn', 'reseat_printer_lan', 'resume_driver'])}" data-act="inspect_conn">
          <span class="pc-part-led"></span>
          <div class="pc-part-top-row">
            <span class="pc-part-name">LAN / DRIVER</span>
            ${condBadgeHtml(connCond)}
          </div>
          <span class="pc-part-meta">${!connInspected ? L4('Cek kabel RJ45 & port IP', 'Check RJ45 & IP port', 'RJ45とポート点検', '检查网线与驱动') : lanCableLoose ? L4('Kabel LAN RJ45 Kendor!', 'Rear RJ45 LAN Loose!', 'LANケーブル緩み!', '背面网线松动!') : !driverOk ? 'Driver PAUSED!' : `${d.networkIp} • Online ✓`}</span>
        </button>
      </div>
    </div>
  `;
}

/**
 * 4. Visual 12-Port Core Switch, Patch Panel & Rack UPS 3000VA Matrix
 */
export function renderSwitchPortMatrixHtml(
  d: Record<string, unknown>,
  showDisrupt: boolean,
  lastAct?: string,
): string {
  const targetPort = Number(d.targetPort ?? 14);
  const targetVlan = String(d.targetVlan ?? 'VLAN 20 (Marketing)');
  const portVlan = String(d.portVlan ?? 'VLAN 1 (Default)');
  const patchCordPlugged = d.portPatched !== false || Boolean(d.cableTraced);
  const portUp = Boolean(d.portEnabled && portVlan === targetVlan && patchCordPlugged);
  const loopPortStr = String(d.loopPort ?? 'Port 08');
  const loopPortNum = Number(loopPortStr.replace(/\D/g, '')) || 8;
  const loopIsolated = Boolean(d.loopPortIsolated);
  const upsInspected = Boolean(d.upsInspected);
  const upsBreakerTripped = Boolean(d.upsBreakerTripped);

  const upsCond: ComponentCondition = !upsInspected
    ? 'unchecked'
    : upsBreakerTripped
      ? 'faulty'
      : 'healthy';

  const ports = [2, 4, 6, 8, 10, 11, 14, 16, 18, 20, 22, 24];
  if (!ports.includes(targetPort)) ports[5] = targetPort;
  if (showDisrupt && !ports.includes(loopPortNum)) ports[3] = loopPortNum;

  return `
    <div class="pc-internals-panel">
      <div class="comp-board-top">
        <div class="pc-mobo-badge">CORE SWITCH SW-01 (24×1GbE PoE+) • PATCH PANEL & RACK UPS 3000VA</div>
        <button type="button" class="case-pill clickable ${upsCond === 'healthy' ? 'safe' : upsCond === 'faulty' ? 'live' : 'closed'}${pulseCls(lastAct, ['check_ups'])}" data-act="check_ups">
          UPS 3000VA: ${!upsInspected ? L4('Cek UPS', 'Check UPS', 'UPS点検', '检测UPS') : upsBreakerTripped ? L4('ON BATTERY (BREAKER!)', 'ON BATTERY (BREAKER!)', 'バッテリー稼働!', '电池供电(跳闸!)') : '220V • 100% BAT ✓'}
        </button>
      </div>
      <div class="switch-port-grid">
        ${ports
          .map((p) => {
            let cls = 'ok';
            let sub = 'UP';
            if (p === targetPort) {
              cls = portUp ? 'ok' : d.portEnabled ? 'warn' : 'fault';
              sub = portUp ? 'VLAN OK' : !patchCordPlugged ? 'NO PATCH' : d.portEnabled ? 'WRONG VLAN' : 'DOWN';
            } else if (showDisrupt && p === loopPortNum) {
              cls = loopIsolated ? 'warn' : d.statsChecked ? 'fault' : '';
              sub = loopIsolated ? 'ISOLATED' : d.statsChecked ? 'LOOP!' : 'CHK?';
            } else if (p === 24) {
              cls = 'poe';
              sub = 'PoE AP';
            }
            return `
              <div class="sw-port-cell ${cls}${p === targetPort ? pulseCls(lastAct, ['trace', 'enable_port', 'vlan_10', 'vlan_20', 'vlan_30']) : ''}">
                <span class="sw-port-led"></span>
                <span class="sw-port-num">P${String(p).padStart(2, '0')}</span>
                <span class="sw-port-sub">${sub}</span>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}

/**
 * 4B. Visual Wi-Fi 6 Router & Access Point Workbench (WAN, PoE/Power, RF Channel, DHCP)
 */
export function renderWifiRouterWorkbenchHtml(
  d: Record<string, unknown>,
  lastAct?: string,
): string {
  const cablesBad = Boolean(d.wanLoose || d.powerLoose);
  const wanCond: ComponentCondition = !d.cablesInspected
    ? 'unchecked'
    : cablesBad
      ? 'loose'
      : 'healthy';
  const rfCond: ComponentCondition = !d.signalScanned
    ? 'unchecked'
    : d.channelCongested
      ? 'degraded'
      : 'healthy';
  const dhcpCond: ComponentCondition = !d.dhcpInspected
    ? 'unchecked'
    : d.dhcpExhausted
      ? 'faulty'
      : 'healthy';

  return `
    <div class="pc-internals-panel">
      <div class="pc-mobo-badge">WI-FI 6 ROUTER & ACCESS POINT (AP-CORP-01) • WAN • PoE/DC • RF</div>
      <div class="pc-internals-grid">
        <button type="button" class="pc-part-chip clickable ${conditionCssClass(wanCond)}${pulseCls(lastAct, ['check_cables'])}" data-act="check_cables">
          <span class="pc-part-led"></span>
          <div class="pc-part-top-row">
            <span class="pc-part-name">WAN RJ45 & DC</span>
            ${condBadgeHtml(wanCond)}
          </div>
          <span class="pc-part-meta">${!d.cablesInspected ? L4('Klik periksa kabel belakang', 'Click to inspect cables', 'クリックして点検', '点击检查线缆') : cablesBad ? L4('Kabel WAN/Adaptor Kendor!', 'WAN/Power Loose!', 'WAN/電源緩み!', 'WAN/电源线松动!') : '1000Mbps WAN • 12V ✓'}</span>
        </button>
        <button type="button" class="pc-part-chip clickable ${conditionCssClass(rfCond)}${pulseCls(lastAct, ['scan_signal'])}" data-act="scan_signal">
          <span class="pc-part-led"></span>
          <div class="pc-part-top-row">
            <span class="pc-part-name">5GHz / 2.4GHz RF</span>
            ${condBadgeHtml(rfCond)}
          </div>
          <span class="pc-part-meta">${!d.signalScanned ? L4('Klik pindai spektrum', 'Click to scan spectrum', 'スキャン実行', '扫描信道频谱') : d.channelCongested ? 'Ch 6 Padat (-78 dBm)!' : `${String(d.targetChannel ?? '5GHz Ch 36')} (-44 dBm) ✓`}</span>
        </button>
        <button type="button" class="pc-part-chip clickable ${conditionCssClass(dhcpCond)}${pulseCls(lastAct, ['check_dhcp'])}" data-act="check_dhcp">
          <span class="pc-part-led"></span>
          <div class="pc-part-top-row">
            <span class="pc-part-name">DHCP POOL</span>
            ${condBadgeHtml(dhcpCond)}
          </div>
          <span class="pc-part-meta">${!d.dhcpInspected ? L4('Klik cek lease pool', 'Click to inspect pool', 'リース確認', '检查地址池') : d.dhcpExhausted ? '240/240 EXHAUSTED!' : '42/240 Active ✓'}</span>
        </button>
      </div>
    </div>
  `;
}

/**
 * 5. Realistic 8-Pin Main/Remote LED LAN Tester Readout
 */
export function renderLanTesterReadoutHtml(
  wires: string[],
  reqStd: 'T568A' | 'T568B',
  lastTestedResult: { tested: boolean; badPins: number[]; passed: boolean } | null,
): string {
  const expected = reqStd === 'T568A' ? T568A_ORDER : T568B_ORDER;
  const leds = Array.from({ length: 8 }, (_, idx) => {
    const pin = idx + 1;
    const w = wires[idx];
    let stateClass = '';
    let remoteLabel = String(pin);
    if (lastTestedResult?.tested) {
      if (!w) {
        stateClass = 'fault';
        remoteLabel = 'OPEN';
      } else if (w === expected[idx]) {
        stateClass = 'ok';
        remoteLabel = String(pin);
      } else {
        stateClass = 'fault';
        const actualIdx = (expected as readonly string[]).indexOf(w);
        remoteLabel = actualIdx >= 0 ? `→${actualIdx + 1}` : 'ERR';
      }
    }
    return `
      <div class="lan-led-col ${stateClass}">
        <span class="lan-led-dot"></span>
        <span class="lan-led-pin">M${pin}</span>
        <span class="lan-led-rem">R:${remoteLabel}</span>
      </div>
    `;
  }).join('');

  return `
    <div class="pc-internals-panel">
      <div class="comp-board-top">
        <div class="pc-mobo-badge">8-PIN RJ45 LAN TESTER • ${reqStd} ${lastTestedResult?.tested ? (lastTestedResult.passed ? '— PASS ✓' : '— MISWIRE / FAULT!') : '— STANDBY'}</div>
      </div>
      <div class="lan-tester-grid">${leds}</div>
    </div>
  `;
}
