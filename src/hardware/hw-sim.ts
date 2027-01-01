import { i18n } from '../i18n';

export type ComponentCondition =
  | 'unchecked'
  | 'healthy'
  | 'loose'
  | 'degraded'
  | 'faulty'
  | 'removed'
  | 'unlatched';

export interface TestStageResult {
  id: string;
  label: string;
  status: 'pass' | 'fail' | 'warn' | 'pending';
  detail: string;
}

export interface HardwareTestReport {
  ran: boolean;
  passed: boolean;
  summary: string;
  stages: TestStageResult[];
}

/**
 * 4-language inline helper (Indonesian default, English, Japanese, Chinese).
 */
export function L4(idStr: string, enStr: string, jaStr?: string, zhStr?: string): string {
  if (i18n.lang === 'id') return idStr;
  if (i18n.lang === 'ja') return jaStr ?? enStr;
  if (i18n.lang === 'zh') return zhStr ?? enStr;
  return enStr;
}

export function conditionLabel(cond: ComponentCondition): string {
  switch (cond) {
    case 'unchecked':
      return L4('BELUM DICEK', 'UNCHECKED', '未点検', '未检测');
    case 'healthy':
      return L4('SEHAT', 'HEALTHY', '正常', '正常');
    case 'loose':
      return L4('KENDOR', 'LOOSE', '緩み', '松动');
    case 'degraded':
      return L4('MENURUN', 'DEGRADED', '劣化', '性能下降');
    case 'faulty':
      return L4('RUSAK', 'FAULTY', '故障', '故障');
    case 'removed':
      return L4('DILEPAS', 'REMOVED', '取外し中', '已拆下');
    case 'unlatched':
      return L4('KLIP TERBUKA', 'UNLATCHED', 'ロック未固定', '未锁紧');
  }
}

export function conditionCssClass(cond: ComponentCondition): string {
  switch (cond) {
    case 'healthy':
      return 'ok';
    case 'loose':
    case 'degraded':
    case 'unlatched':
      return 'warn';
    case 'faulty':
    case 'removed':
      return 'fault';
    default:
      return '';
  }
}

// ============================================================================
// 1. PC WORKSTATION PHYSICAL HARDWARE SIMULATION
// ============================================================================

export interface PcEvalState {
  caseOpen: boolean;
  livePower: boolean;
  powerToPsu: boolean;
  powerToMobo: boolean;
  ramA2Cond: ComponentCondition;
  ramB2Cond: ComponentCondition;
  ramReady: boolean;
  storageInterface: string;
  isSataDrive: boolean;
  storageCond: ComponentCondition;
  storageReady: boolean;
  coolingCond: ComponentCondition;
  coolingReady: boolean;
  peripheralsCond: ComponentCondition;
  peripheralsReady: boolean;
  powerCond: ComponentCondition;
  moboCond: ComponentCondition;
  hwReady: boolean;
  led5v: 'ok' | 'off' | 'fault' | 'warn';
  ledCpu: 'ok' | 'off' | 'fault' | 'warn';
  ledDram: 'ok' | 'off' | 'fault' | 'warn';
  ledBoot: 'ok' | 'off' | 'fault' | 'warn';
}

export function evaluatePcHardware(d: Record<string, unknown>): PcEvalState {
  const caseOpen = Boolean(d.caseOpen);
  const outletOk = !d.outletTripped;
  const cordOk = !d.cableLoose;
  const psuOn = Boolean(d.psuSwitchOn);
  const atxOk = !d.atx24Loose;
  const epsOk = !d.eps8Loose;

  const powerToPsu = outletOk && cordOk && psuOn;
  const livePower = powerToPsu;
  const powerToMobo = powerToPsu && atxOk && epsOk;

  const ramChecked = Boolean(d.ramChecked);
  const ramA2Loose = Boolean(d.ramLoose);
  const ramA2Unlatched = Boolean(d.ramA2Unlatched);
  const ramA2Removed = Boolean(d.ramA2Removed);
  const ramB2Faulty = Boolean(d.ramFaulty);
  const ramB2Removed = Boolean(d.ramRemoved);
  const ramB2Unlatched = Boolean(d.ramB2Unlatched);

  const ramA2Cond: ComponentCondition = !ramChecked
    ? 'unchecked'
    : ramA2Removed
      ? 'removed'
      : ramA2Unlatched
        ? 'unlatched'
        : ramA2Loose
          ? 'loose'
          : 'healthy';

  const ramB2Cond: ComponentCondition = !ramChecked
    ? 'unchecked'
    : ramB2Removed
      ? 'removed'
      : ramB2Faulty
        ? 'faulty'
        : ramB2Unlatched
          ? 'unlatched'
          : 'healthy';

  const ramReady =
    !ramA2Loose &&
    !ramA2Unlatched &&
    !ramA2Removed &&
    !ramB2Faulty &&
    !ramB2Removed &&
    !ramB2Unlatched;

  const storageInterface = String(d.storageInterface ?? 'M.2 NVMe');
  const isSataDrive = storageInterface.toUpperCase().includes('SATA');
  const storageChecked = Boolean(d.storageChecked);
  const storageLoose = Boolean(d.storageLoose);
  const sataDataUnplugged = Boolean(d.sataDataUnplugged);
  const sataPowerUnplugged = Boolean(d.sataPowerUnplugged);
  const storageReady = !storageLoose && !sataDataUnplugged && !sataPowerUnplugged;

  const storageCond: ComponentCondition = !storageChecked
    ? 'unchecked'
    : sataDataUnplugged || sataPowerUnplugged
      ? 'removed'
      : storageLoose
        ? 'loose'
        : 'healthy';

  const thermalChecked = Boolean(d.thermalChecked);
  const fanDusty = Boolean(d.fanDusty);
  const fanHeaderUnplugged = Boolean(d.fanHeaderUnplugged);
  const coolingReady = !fanDusty && !fanHeaderUnplugged;
  const coolingCond: ComponentCondition = !thermalChecked
    ? 'unchecked'
    : fanHeaderUnplugged
      ? 'removed'
      : fanDusty
        ? 'degraded'
        : 'healthy';

  const periphChecked = Boolean(d.periphChecked);
  const kbLoose = Boolean(d.kbLoose);
  const kbFaulty = Boolean(d.kbFaulty);
  const mouseLoose = Boolean(d.mouseLoose);
  const mouseFaulty = Boolean(d.mouseFaulty);
  const peripheralsReady = !kbLoose && !kbFaulty && !mouseLoose && !mouseFaulty;
  const peripheralsCond: ComponentCondition = !periphChecked
    ? 'unchecked'
    : kbFaulty || mouseFaulty
      ? 'faulty'
      : kbLoose || mouseLoose
        ? 'loose'
        : 'healthy';

  const powerInspected = Boolean(d.outletInspected || d.cableInspected || d.psuInspected);
  const powerCond: ComponentCondition = !powerInspected
    ? 'unchecked'
    : !outletOk || !psuOn
      ? 'faulty'
      : !cordOk
        ? 'loose'
        : 'healthy';

  const moboChecked = Boolean(d.atx24Checked);
  const moboCond: ComponentCondition = !moboChecked
    ? 'unchecked'
    : !atxOk || !epsOk
      ? 'loose'
      : 'healthy';

  const hwReady = powerToMobo && ramReady && storageReady && coolingReady && peripheralsReady;

  // Diagnostic-first: POST Debug LEDs only illuminate after a power/POST probe or motherboard inspection
  const postProbed = Boolean(d.postProbed || d.atx24Checked || d.biosPosted);
  const led5v: 'ok' | 'off' = !postProbed ? 'off' : powerToMobo ? 'ok' : 'off';
  const ledCpu: 'ok' | 'off' | 'fault' = !postProbed || !powerToMobo ? 'off' : fanHeaderUnplugged ? 'fault' : 'ok';
  const ledDram: 'ok' | 'off' | 'fault' = !postProbed || !powerToMobo ? 'off' : !ramReady ? 'fault' : 'ok';
  const ledBoot: 'ok' | 'off' | 'warn' = !postProbed || !powerToMobo || !ramReady ? 'off' : !storageReady ? 'warn' : 'ok';

  return {
    caseOpen,
    livePower,
    powerToPsu,
    powerToMobo,
    ramA2Cond,
    ramB2Cond,
    ramReady,
    storageInterface,
    isSataDrive,
    storageCond,
    storageReady,
    coolingCond,
    coolingReady,
    peripheralsCond,
    peripheralsReady,
    powerCond,
    moboCond,
    hwReady,
    led5v,
    ledCpu,
    ledDram,
    ledBoot,
  };
}

export function runPcPostTest(d: Record<string, unknown>): HardwareTestReport {
  d.postProbed = true;
  const ev = evaluatePcHardware(d);
  const stages: TestStageResult[] = [];

  // 1. Power Rail
  if (!ev.powerToPsu) {
    const anyPowerInspected = Boolean(d.outletInspected || d.cableInspected || d.psuInspected);
    const why = !anyPowerInspected
      ? L4('Tidak ada daya (0V) — cek jalur listrik luar!', 'No power (0V) — inspect external power chain!', '無通電(0V) — 外部電源ラインを点検！', '无供电(0V) — 请排查外部电源链路！')
      : d.outletTripped && d.outletInspected
        ? L4('Stopkontak 0V (Breaker Anjlok)', 'Wall outlet 0V (Breaker tripped)', 'コンセント0V（ブレーカー落ち）', '插座0V（断路器跳闸）')
        : d.cableLoose && d.cableInspected
          ? L4('Kabel Power IEC Kendor', 'IEC power cord loose', '電源ケーブル緩み', 'IEC电源线松动')
          : !d.psuSwitchOn && d.psuInspected
            ? L4('Sakelar PSU masih OFF (O)', 'PSU rocker switch is OFF (O)', 'PSUスイッチがOFF(O)', '电源开关仍处于关闭(O)')
            : L4('Daya AC belum lengkap — periksa stopkontak, IEC & PSU!', 'Incomplete AC chain — inspect outlet, IEC & PSU!', '電源経路未完 — コンセント/IEC/PSUを確認！', '供电链路未通 — 请检查插座、电源线与开关！');
    stages.push({ id: 'pwr', label: L4('Daya AC & PSU', 'AC & PSU Rail', 'AC・PSU電源', '交流与电源'), status: 'fail', detail: why });
    stages.push({ id: 'mobo', label: '24-Pin ATX', status: 'pending', detail: '—' });
    stages.push({ id: 'cpu', label: L4('CPU & Kipas', 'CPU & Fan', 'CPU・ファン', 'CPU与风扇'), status: 'pending', detail: '—' });
    stages.push({ id: 'ram', label: 'DDR4 RAM', status: 'pending', detail: '—' });
    stages.push({ id: 'ssd', label: L4('Storage', 'Storage', 'ストレージ', '存储'), status: 'pending', detail: '—' });
    stages.push({ id: 'io', label: L4('KB & Mouse', 'KB & Mouse', '周辺機器', '键鼠外设'), status: 'pending', detail: '—' });
    return {
      ran: true,
      passed: false,
      summary: L4(
        `Gagal menyala (0V): ${why}`,
        `No power (0V): ${why}`,
        `電源が入らない (0V): ${why}`,
        `无法通电 (0V): ${why}`,
      ),
      stages,
    };
  }
  stages.push({ id: 'pwr', label: L4('Daya AC & PSU', 'AC & PSU Rail', 'AC・PSU電源', '交流与电源'), status: 'pass', detail: '220V / +12V OK' });

  // 2. Motherboard 24-Pin ATX / 8-Pin EPS
  if (!ev.powerToMobo) {
    const why = !d.atx24Checked
      ? L4('LED 5VSB Mobo MATI — buka casing & cek konektor daya!', 'Mobo 5VSB LED DARK — open case & inspect power plugs!', '5VSB消灯 — ケースを開けて基板電源を確認！', '主板5VSB熄灭 — 打开机箱检查主板供电！')
      : d.atx24Loose
        ? L4('Konektor 24-Pin ATX kendor (0V Mobo)', '24-Pin ATX plug loose (0V Mobo)', '24ピンATX緩み', '24针ATX接口松动')
        : L4('Konektor 8-Pin CPU EPS kendor', '8-Pin CPU EPS plug loose', '8ピンEPS緩み', '8针CPU供电松动');
    stages.push({ id: 'mobo', label: '24-Pin ATX', status: 'fail', detail: why });
    stages.push({ id: 'cpu', label: L4('CPU & Kipas', 'CPU & Fan', 'CPU・ファン', 'CPU与风扇'), status: 'pending', detail: '—' });
    stages.push({ id: 'ram', label: 'DDR4 RAM', status: 'pending', detail: '—' });
    stages.push({ id: 'ssd', label: L4('Storage', 'Storage', 'ストレージ', '存储'), status: 'pending', detail: '—' });
    stages.push({ id: 'io', label: L4('KB & Mouse', 'KB & Mouse', '周辺機器', '键鼠外设'), status: 'pending', detail: '—' });
    return {
      ran: true,
      passed: false,
      summary: L4(
        `Motherboard 0V: ${why}`,
        `Motherboard 0V: ${why}`,
        `マザーボード0V: ${why}`,
        `主板无供电: ${why}`,
      ),
      stages,
    };
  }
  stages.push({ id: 'mobo', label: '24-Pin ATX', status: 'pass', detail: '+5VSB OK' });

  // 3. CPU & Cooling Fan
  if (!ev.coolingReady) {
    const why = !d.thermalChecked
      ? L4('CPU Fan / Thermal Alert — buka casing & cek pendingin CPU!', 'CPU Fan / Thermal Alert — open case & inspect cooler!', 'CPU冷却警告 — ケースを開けてファン確認！', 'CPU散热报警 — 打开机箱检查散热器！')
      : d.fanHeaderUnplugged
        ? L4('CPU Fan Error: 0 RPM (4-Pin lepas!)', 'CPU Fan Error: 0 RPM (4-Pin unplugged!)', 'CPUファンエラー 0 RPM', 'CPU风扇错误: 0 RPM')
        : L4('Thermal Throttling 94°C (Debu tebal)', 'Thermal Throttling 94°C (Dust clogged)', '過熱94°C（ホコリ詰まり）', '高温降频94°C（积灰严重）');
    stages.push({ id: 'cpu', label: L4('CPU & Kipas', 'CPU & Fan', 'CPU・ファン', 'CPU与风扇'), status: 'fail', detail: why });
    stages.push({ id: 'ram', label: 'DDR4 RAM', status: 'pending', detail: '—' });
    stages.push({ id: 'ssd', label: L4('Storage', 'Storage', 'ストレージ', '存储'), status: 'pending', detail: '—' });
    stages.push({ id: 'io', label: L4('KB & Mouse', 'KB & Mouse', '周辺機器', '键鼠外设'), status: 'pending', detail: '—' });
    return {
      ran: true,
      passed: false,
      summary: L4(
        `BIOS HALT — ${why}`,
        `BIOS HALT — ${why}`,
        `BIOS停止 — ${why}`,
        `BIOS中断 — ${why}`,
      ),
      stages,
    };
  }
  stages.push({ id: 'cpu', label: L4('CPU & Kipas', 'CPU & Fan', 'CPU・ファン', 'CPU与风扇'), status: 'pass', detail: '46°C / 1450RPM' });

  // 4. RAM DDR4
  if (!ev.ramReady) {
    const why = !d.ramChecked
      ? L4('3x Beep / LED DRAM Merah — buka casing & inspeksi slot RAM!', '3 Beeps / DRAM LED Red — open case & inspect RAM slots!', 'ビープ3回/DRAM赤 — ケースを開けてRAM点検！', '3声报警/DRAM红灯 — 打开机箱检查内存！')
      : d.ramA2Unlatched || d.ramB2Unlatched
        ? L4('Klip pengunci DIMM belum terkunci (Unlatched!)', 'DIMM retention latch not locked!', 'DIMMラッチ未固定！', '内存卡扣未锁紧！')
        : d.ramRemoved || d.ramA2Removed
          ? L4('Slot DIMM kosong — pasang modul RAM!', 'DIMM slot empty — install RAM stick!', 'DIMMスロット空き！', '内存插槽为空！')
          : d.ramFaulty
            ? L4('3x Beep: Modul RAM B2 rusak (Defective)', '3 Beeps: Defective RAM in Slot B2', 'ビープ3回：スロットB2故障', '3声报警：B2内存条损坏')
            : L4('3x Beep: Modul RAM A2 kendor', '3 Beeps: Loose RAM in Slot A2', 'ビープ3回：スロットA2緩み', '3声报警：A2内存条松动');
    stages.push({ id: 'ram', label: 'DDR4 RAM', status: 'fail', detail: why });
    stages.push({ id: 'ssd', label: L4('Storage', 'Storage', 'ストレージ', '存储'), status: 'pending', detail: '—' });
    stages.push({ id: 'io', label: L4('KB & Mouse', 'KB & Mouse', '周辺機器', '键鼠外设'), status: 'pending', detail: '—' });
    return {
      ran: true,
      passed: false,
      summary: L4(
        `POST DRAM MERAH — ${why}`,
        `DRAM DEBUG LED RED — ${why}`,
        `DRAM LED赤点灯 — ${why}`,
        `DRAM自检灯红亮 — ${why}`,
      ),
      stages,
    };
  }
  stages.push({ id: 'ram', label: 'DDR4 RAM', status: 'pass', detail: '16GB Dual-Ch' });

  // 5. Storage & SATA Cables
  if (!ev.storageReady) {
    const why = !d.storageChecked
      ? L4('No Bootable Device — buka casing & periksa drive/kabel SATA!', 'No Bootable Device — open case & inspect drive/SATA cables!', '起動ドライブ未検出 — ケースを開けて点検！', '未检测到引导盘 — 打开机箱检查硬盘与SATA线！')
      : d.sataDataUnplugged
        ? L4('Kabel SATA Data belum terpasang!', 'SATA Data cable unplugged!', 'SATAデータケーブル未接続！', 'SATA数据线未连接！')
        : d.sataPowerUnplugged
          ? L4('Kabel SATA Power dari PSU lepas!', 'SATA Power cable unplugged!', 'SATA電源ケーブル未接続！', 'SATA供电线未连接！')
          : L4('No Bootable Device — konektor drive kendor!', 'No Bootable Device — drive connector loose!', '起動ドライブ未検出（緩み）', '未找到引导设备（接口松动）');
    stages.push({ id: 'ssd', label: L4('Storage', 'Storage', 'ストレージ', '存储'), status: 'fail', detail: why });
    stages.push({ id: 'io', label: L4('KB & Mouse', 'KB & Mouse', '周辺機器', '键鼠外设'), status: 'pending', detail: '—' });
    return {
      ran: true,
      passed: false,
      summary: L4(
        `BIOS BOOT GAGAL — ${why}`,
        `BIOS BOOT FAILED — ${why}`,
        `BIOS起動失敗 — ${why}`,
        `BIOS引导失败 — ${why}`,
      ),
      stages,
    };
  }
  stages.push({ id: 'ssd', label: L4('Storage', 'Storage', 'ストレージ', '存储'), status: 'pass', detail: `${ev.storageInterface} OK` });

  // 6. Peripherals (Keyboard & Mouse)
  if (!ev.peripheralsReady) {
    const why = !d.periphChecked
      ? L4('Keyboard/Mouse HID tidak merespons — cek port USB!', 'Keyboard/Mouse HID unresponsive — inspect USB ports!', 'キーボード/マウス無反応 — USBポート確認！', '键鼠无响应 — 请检查USB接口！')
      : d.kbFaulty
        ? L4('Keyboard USB rusak (short/tidak merespons)', 'USB Keyboard faulty (no input)', 'USBキーボード故障', 'USB键盘损坏无响应')
        : d.kbLoose
          ? L4('Kabel USB Keyboard kendor di port belakang', 'USB Keyboard cable loose at rear I/O', 'キーボードUSB緩み', '键盘USB接口松动')
          : d.mouseFaulty
            ? L4('Mouse optik rusak (sensor mati)', 'Optical Mouse faulty (dead sensor)', 'マウスセンサー故障', '光电鼠标损坏')
            : L4('Kabel USB Mouse kendor', 'USB Mouse cable loose', 'マウスUSB緩み', '鼠标USB接口松动');
    stages.push({ id: 'io', label: L4('KB & Mouse', 'KB & Mouse', '周辺機器', '键鼠外设'), status: 'fail', detail: why });
    return {
      ran: true,
      passed: false,
      summary: L4(
        `PERIFERAL GAGAL — ${why}`,
        `PERIPHERAL CHECK FAILED — ${why}`,
        `周辺機器エラー — ${why}`,
        `外设自检失败 — ${why}`,
      ),
      stages,
    };
  }
  stages.push({ id: 'io', label: L4('KB & Mouse', 'KB & Mouse', '周辺機器', '键鼠外设'), status: 'pass', detail: 'USB HID OK' });

  return {
    ran: true,
    passed: true,
    summary: L4(
      '1x Beep BIOS POST LULUS! Semua komponen internal & periferal normal. Windows 11 booting lancar!',
      'Single BIOS POST Beep PASS! All internal hardware & peripherals verified. Windows 11 booted cleanly!',
      'BIOS POST正常（ビープ1回）！全パーツ・周辺機器が正常稼働しWindows 11起動完了！',
      'BIOS自检通过（单声蜂鸣）！全部硬件与外设正常，Windows 11顺利启动！',
    ),
    stages,
  };
}

// ============================================================================
// 2. MONITOR & DISPLAY SIMULATION
// ============================================================================

export function runMonitorSignalTest(d: Record<string, unknown>): HardwareTestReport {
  const correctInput = String(d.correctInput ?? 'HDMI-1');
  const currentInput = String(d.inputSource ?? 'VGA');
  const powerOn = d.powerOn !== false;
  const powerCableLoose = Boolean(d.powerCableLoose);
  const cableLoose = Boolean(d.cableLoose);
  const cableFaulty = Boolean(d.cableFaulty);
  const outOfRange = Boolean(d.displayOutOfRange);

  const stages: TestStageResult[] = [];

  if (powerCableLoose || !powerOn) {
    const why = !d.powerInspected
      ? L4('Layar & LED daya padam — periksa jalur daya AC monitor!', 'Power LED dark — inspect monitor AC power!', '電源LED消灯 — モニター電源を確認！', '电源灯熄灭 — 请检查显示器电源！')
      : powerCableLoose
        ? L4('Kabel daya AC monitor kendor', 'Monitor AC power cord loose', 'モニター電源ケーブル緩み', '显示器电源线松动')
        : L4('Tombol power monitor posisi OFF', 'Monitor power button is OFF', 'モニター電源OFF', '显示器电源开关关闭');
    stages.push({ id: 'pwr', label: L4('Daya AC', 'AC Power', 'AC電源', '电源'), status: 'fail', detail: why });
    stages.push({ id: 'vid', label: L4('Kabel Video', 'Video Cable', '映像ケーブル', '视频线'), status: 'pending', detail: '—' });
    stages.push({ id: 'osd', label: 'OSD Input', status: 'pending', detail: '—' });
    stages.push({ id: 'edid', label: L4('Resolusi', 'Display Mode', '解像度', '分辨率'), status: 'pending', detail: '—' });
    return { ran: true, passed: false, summary: why, stages };
  }
  stages.push({ id: 'pwr', label: L4('Daya AC', 'AC Power', 'AC電源', '电源'), status: 'pass', detail: 'AC 220V ON' });

  if (cableFaulty || cableLoose) {
    const why = !d.cableInspected
      ? L4('Tidak ada sinyal video — periksa fisik kabel belakang monitor dulu!', 'No video signal — inspect rear display cable first!', '映像信号なし — 背面ケーブルを点検！', '无视频信号 — 请先检查背面视频线！')
      : cableFaulty
        ? L4(`Kabel ${correctInput} putus internal — ganti kabel baru!`, `${correctInput} cable internally broken — replace cable!`, `${correctInput}ケーブル断線 — 交換が必要！`, `${correctInput}线缆内部断路 — 请更换新线！`)
        : L4(`Konektor ${correctInput} kendor di belakang monitor`, `${correctInput} connector loose behind monitor`, `${correctInput}コネクタ緩み`, `${correctInput}接口松动`);
    stages.push({ id: 'vid', label: L4('Kabel Video', 'Video Cable', '映像ケーブル', '视频线'), status: 'fail', detail: why });
    stages.push({ id: 'osd', label: 'OSD Input', status: 'pending', detail: '—' });
    stages.push({ id: 'edid', label: L4('Resolusi', 'Display Mode', '解像度', '分辨率'), status: 'pending', detail: '—' });
    return { ran: true, passed: false, summary: why, stages };
  }
  stages.push({ id: 'vid', label: L4('Kabel Video', 'Video Cable', '映像ケーブル', '视频线'), status: 'pass', detail: `${correctInput} OK` });

  if (currentInput !== correctInput) {
    const why = L4(
      `OSD berada di ${currentInput} (No Signal) — samakan ke ${correctInput}!`,
      `OSD set to ${currentInput} (No Signal) — switch to ${correctInput}!`,
      `OSD入力が${currentInput}です — ${correctInput}に切替えてください！`,
      `OSD输入源为${currentInput}（无信号）— 请切换至${correctInput}！`,
    );
    stages.push({ id: 'osd', label: 'OSD Input', status: 'fail', detail: currentInput });
    stages.push({ id: 'edid', label: L4('Resolusi', 'Display Mode', '解像度', '分辨率'), status: 'pending', detail: '—' });
    return { ran: true, passed: false, summary: why, stages };
  }
  stages.push({ id: 'osd', label: 'OSD Input', status: 'pass', detail: correctInput });

  if (outOfRange) {
    const why = L4(
      'Input Signal Out of Range (144Hz tidak didukung) — reset pengaturan display ke 1080p @ 60Hz!',
      'Input Signal Out of Range (144Hz unsupported) — reset display settings to 1080p @ 60Hz!',
      '信号範囲外 (144Hz非対応) — 1080p @ 60Hzにリセットしてください！',
      '信号超出范围 (不支持144Hz) — 请重置显示设置为 1080p @ 60Hz！',
    );
    stages.push({ id: 'edid', label: L4('Resolusi', 'Display Mode', '解像度', '分辨率'), status: 'fail', detail: 'Out of Range' });
    return { ran: true, passed: false, summary: why, stages };
  }
  stages.push({ id: 'edid', label: L4('Resolusi', 'Display Mode', '解像度', '分辨率'), status: 'pass', detail: '1920×1080 60Hz' });

  return {
    ran: true,
    passed: true,
    summary: L4(
      `Sinyal ${correctInput} terkunci: 1920×1080 @ 60Hz RGB penuh!`,
      `${correctInput} signal locked: 1920×1080 @ 60Hz full RGB!`,
      `${correctInput}信号ロック完了: 1920×1080 @ 60Hz RGB！`,
      `${correctInput}信号已锁定：1920×1080 @ 60Hz！`,
    ),
    stages,
  };
}
