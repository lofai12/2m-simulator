import type { OfficeAudio } from '../audio';
import type { CareerSystem } from '../career';
import type { OfficeClock } from '../clock';
import type { DeviceManager } from '../devices';
import { i18n } from '../i18n';
import type { InventoryProcurementSystem } from '../inventory';
import type { TicketSystem } from '../tickets';
import type { DeviceState, LocalizedText } from '../types';
import {
  L4,
  conditionLabel,
  evaluatePcHardware,
  runPcPostTest,
  type ComponentCondition,
  type HardwareTestReport,
} from '../hardware/hw-sim';
import type { RepairBench3D, RepairCamPreset, RepairPartId } from '../hardware/repair-bench-3d';
import type { DifficultyManager } from '../learning/difficulty';
import {
  bindHintWidget,
  buildTicketHints,
  renderHintWidgetHtml,
  type ProgressiveHintManager,
} from '../learning/progressive-hints';
import { bindSmartLearningCards, renderSmartLearningCardHtml } from '../learning/smart-learning';
import { withPreservedUiState } from './ui-state';

export interface RepairWorkspaceDeps {
  bench: RepairBench3D;
  device: DeviceState;
  devices: DeviceManager;
  tickets: TicketSystem;
  inventory: InventoryProcurementSystem;
  career: CareerSystem;
  difficulty?: DifficultyManager;
  hints?: ProgressiveHintManager;
  clock: OfficeClock;
  audio: OfficeAudio;
  toast: (msg: string, variant?: 'info' | 'success' | 'warn' | 'error') => void;
  onExit: () => void;
  onOpenProcurement: (partId?: string) => void;
  onStateChanged: () => void;
}

const PART_NAMES: Record<RepairPartId, LocalizedText> = {
  side_panel: { id: 'Panel Samping Casing', en: 'Case Side Panel', ja: 'サイドパネル', zh: '机箱侧板' },
  motherboard: { id: 'Motherboard Q670M', en: 'Q670M Motherboard', ja: 'マザーボード Q670M', zh: 'Q670M 主板' },
  ram_a2: { id: 'RAM DIMM Slot A2', en: 'RAM DIMM Slot A2', ja: 'RAM スロット A2', zh: '内存插槽 A2' },
  ram_b2: { id: 'RAM DIMM Slot B2', en: 'RAM DIMM Slot B2', ja: 'RAM スロット B2', zh: '内存插槽 B2' },
  cpu_cooler: { id: 'CPU, Heatsink & Fan', en: 'CPU, Heatsink & Fan', ja: 'CPU＆クーラー', zh: 'CPU散热器与风扇' },
  gpu: { id: 'Kartu Grafis (GPU)', en: 'Discrete GPU (PCIe)', ja: 'グラフィックボード', zh: '独立显卡 (GPU)' },
  ssd_m2: { id: 'SSD M.2 NVMe', en: 'M.2 NVMe SSD', ja: 'M.2 NVMe SSD', zh: 'M.2 NVMe 固态硬盘' },
  ssd_sata: { id: 'SSD / HDD SATA 2.5"', en: '2.5" SATA SSD / HDD', ja: '2.5インチ SATA SSD', zh: '2.5寸 SATA 硬盘' },
  psu: { id: 'Power Supply (PSU 500W)', en: 'Power Supply (500W PSU)', ja: '電源ユニット (500W)', zh: '电源 (500W PSU)' },
  cable_atx24: { id: 'Kabel Power 24-Pin ATX', en: '24-Pin ATX Power Cable', ja: '24ピンATX電源ケーブル', zh: '24针主板供电线' },
  cable_sata: { id: 'Kabel Data SATA', en: 'SATA Data Cable', ja: 'SATAデータケーブル', zh: 'SATA 数据线' },
  front_panel: { id: 'Konektor Front Panel', en: 'Front Panel Connectors', ja: 'フロントパネル端子', zh: '机箱前面板跳线' },
  case_fan: { id: 'Fan Casing Belakang', en: 'Rear Case Exhaust Fan', ja: 'リアケースファン', zh: '机箱后置风扇' },
  cable_display: { id: 'Kabel Display (HDMI/DP)', en: 'Display Cable (HDMI/DP)', ja: '映像ケーブル (HDMI/DP)', zh: '显示器视频线' },
  monitor: { id: 'Monitor Uji Meja Repair', en: 'Repair Bench Test Monitor', ja: '診断用モニター', zh: '维修台测试显示器' },
};

const PART_LIST_ORDER: RepairPartId[] = [
  'side_panel',
  'psu',
  'cable_atx24',
  'front_panel',
  'motherboard',
  'cpu_cooler',
  'ram_a2',
  'ram_b2',
  'gpu',
  'ssd_m2',
  'ssd_sata',
  'cable_sata',
  'case_fan',
  'cable_display',
  'monitor',
];

let activeRightTab: 'inspect' | 'parts' | 'specs' = 'inspect';

function getPartCondition(part: RepairPartId, d: Record<string, unknown>): ComponentCondition {
  const ev = evaluatePcHardware(d);
  switch (part) {
    case 'side_panel':
      return d.caseOpen ? 'removed' : 'healthy';
    case 'psu':
      if (!d.psuInspected) return 'unchecked';
      if (d.psuFaulty) return 'faulty';
      if (d.outletTripped || !d.psuSwitchOn) return 'degraded';
      if (d.cableLoose) return 'loose';
      return 'healthy';
    case 'cable_atx24':
      return ev.moboCond;
    case 'motherboard':
      return ev.moboCond;
    case 'ram_a2':
      return ev.ramA2Cond;
    case 'ram_b2':
      if (!d.ramChecked) return 'unchecked';
      if (d.ramIncompatible) return 'faulty';
      return ev.ramB2Cond;
    case 'cpu_cooler':
      return ev.coolingCond;
    case 'gpu':
      return d.gpuInspected ? 'healthy' : 'unchecked';
    case 'ssd_m2':
      if (!d.storageChecked) return 'unchecked';
      if (!ev.isSataDrive && d.storageFaulty) return 'faulty';
      if (!ev.isSataDrive && d.storageLoose) return 'loose';
      return 'healthy';
    case 'ssd_sata':
      if (!d.storageChecked) return 'unchecked';
      if (ev.isSataDrive && d.storageFaulty) return 'faulty';
      if (ev.isSataDrive && (d.sataDataUnplugged || d.sataPowerUnplugged || d.storageLoose)) return 'loose';
      return 'healthy';
    case 'cable_sata':
      if (!d.storageChecked) return 'unchecked';
      return d.sataDataUnplugged ? 'removed' : 'healthy';
    case 'front_panel':
      if (!d.frontPanelInspected) return 'unchecked';
      return d.frontPanelLoose ? 'loose' : 'healthy';
    case 'case_fan':
      if (!d.caseFanInspected) return 'unchecked';
      return d.caseFanFaulty ? 'faulty' : 'healthy';
    case 'cable_display':
      if (!d.displayCableInspected) return 'unchecked';
      if (d.displayCableFaulty) return 'faulty';
      if (d.displayCableLoose) return 'loose';
      return 'healthy';
    case 'monitor':
      return 'healthy';
  }
}

export function renderRepairWorkspaceOverlay(container: HTMLElement, deps: RepairWorkspaceDeps): void {
  const { bench, device, devices, tickets, inventory, career, clock, audio, toast } = deps;
  const d = device.data;
  const ev = evaluatePcHardware(d);
  const asset = inventory.getAssetByDeviceId(device.id);
  const assetTag = asset?.assetTag ?? 'AST-IT-BENCH';
  const sel = bench.selectedPart;
  const selCond = getPartCondition(sel, d);
  const lastReport = (d.lastTestReport as HardwareTestReport | null | undefined) ?? null;

  const rerender = () => {
    bench.syncVisualState(d);
    deps.onStateChanged();
    withPreservedUiState(container, () => {
      renderRepairWorkspaceOverlay(container, deps);
    });
  };

  const requireOpen = (): boolean => {
    if (!d.caseOpen) {
      audio.play('error', 0.55);
      toast(L4('Buka Panel Samping Casing terlebih dahulu!', 'Open the Case Side Panel first!', '先にサイドパネルを開けてください！', '请先打开机箱侧板！'), 'warn');
      return false;
    }
    return true;
  };

  const requirePowerSafe = (): boolean => {
    if (ev.livePower && !d.psuFaulty) {
      audio.play('error', 0.7);
      career.recordMistake(true);
      career.addReputation(-5, 'ESD / Live power repair violation', true);
      toast(L4('BAHAYA K3! Matikan sakelar PSU (OFF) sebelum menyentuh komponen internal! (-5 REP)', 'SAFETY VIOLATION! Switch PSU OFF before touching internal components! (-5 REP)', '安全違反！内部作業前にPSU電源をOFFにしてください！(-5 REP)', '安全违规！操作内部硬件前请先关闭电源开关！(-5 REP)'), 'error');
      return false;
    }
    return true;
  };

  // Build contextual action buttons for the selected 3D component
  const actions: Array<{ id: string; label: string; cls: string }> = [];

  if (sel === 'side_panel') {
    actions.push({
      id: 'toggle_case',
      label: d.caseOpen
        ? L4('Pasang & Tutup Panel Samping', 'Close & Fasten Side Panel', 'サイドパネルを閉じる', '合上并锁紧侧板')
        : L4('Buka Panel Samping Casing', 'Open Case Side Panel', 'サイドパネルを開く', '打开机箱侧板'),
      cls: 'btn-primary',
    });
  } else if (sel === 'psu') {
    actions.push({ id: 'inspect_psu', label: L4('Periksa PSU & Jalur AC', 'Inspect PSU & AC Chain', 'PSU・電源を点検', '检查电源与供电'), cls: 'btn-secondary' });
    actions.push({
      id: 'toggle_psu',
      label: d.psuSwitchOn
        ? L4('Matikan Sakelar PSU (OFF)', 'Switch PSU OFF (0V)', 'PSUスイッチ OFF', '关闭电源开关 (OFF)')
        : L4('Nyalakan Sakelar PSU (ON)', 'Switch PSU ON (I)', 'PSUスイッチ ON', '开启电源开关 (ON)'),
      cls: d.psuSwitchOn ? 'btn-secondary' : 'btn-primary',
    });
    if (d.psuInspected && (d.outletTripped || d.cableLoose)) {
      actions.push({ id: 'fix_ac_cord', label: L4('Rapikan Kabel IEC & Stopkontak', 'Reseat IEC Cord & Breaker', '電源ケーブル・コンセント復旧', '插紧电源线并复位插座'), cls: 'btn-primary' });
    }
    if (d.psuInspected) {
      const psuPart = inventory.getPart('psu_500w');
      actions.push({
        id: 'swap_psu',
        label: L4(`Ganti PSU 500W Baru (Stok: ${psuPart?.stock ?? 0})`, `Replace with 500W PSU (Stock: ${psuPart?.stock ?? 0})`),
        cls: d.psuFaulty ? 'btn-primary' : 'btn-danger',
      });
    }
  } else if (sel === 'cable_atx24' || sel === 'motherboard') {
    actions.push({ id: 'inspect_atx', label: L4('Inspeksi Motherboard & 24-Pin ATX', 'Inspect Mobo & 24-Pin ATX', 'マザーボードとATX点検', '检查主板与24针供电'), cls: 'btn-secondary' });
    if (d.atx24Checked && (d.atx24Loose || d.eps8Loose)) {
      actions.push({ id: 'reseat_atx', label: L4('Kencangkan 24-Pin ATX & 8-Pin EPS', 'Reseat 24-Pin ATX & 8-Pin EPS', 'ATX/EPSコネクタ接続', '插紧24针与8针主板供电'), cls: 'btn-primary' });
    }
  } else if (sel === 'front_panel') {
    actions.push({ id: 'inspect_fp', label: L4('Periksa Pin Front Panel (PWR_SW)', 'Inspect Front Panel Header', 'フロントパネル端子点検', '检查前面板跳线'), cls: 'btn-secondary' });
    if (d.frontPanelInspected && d.frontPanelLoose) {
      actions.push({ id: 'reseat_fp', label: L4('Pasang Ulang Konektor Power SW', 'Reconnect Power SW Header', 'PWR_SW再接続', '重插开机跳线'), cls: 'btn-primary' });
    }
  } else if (sel === 'ram_a2' || sel === 'ram_b2') {
    actions.push({ id: 'inspect_ram', label: L4('Inspeksi Modul & Slot RAM', 'Inspect RAM Modules & Slots', 'RAMスロット点検', '检查内存与插槽'), cls: 'btn-secondary' });
    if (d.ramChecked) {
      if (sel === 'ram_a2' && (d.ramLoose || d.ramA2Unlatched)) {
        actions.push({ id: 'reseat_a2', label: L4('Reseat & Kunci Klip RAM A2', 'Reseat & Latch RAM A2'), cls: 'btn-primary' });
      }
      if (sel === 'ram_b2') {
        if (!d.ramRemoved) {
          actions.push({ id: 'eject_b2', label: L4('Lepas Modul RAM Slot B2', 'Remove RAM Stick (Slot B2)', 'RAM B2を取外す', '拔下 B2 内存条'), cls: d.ramFaulty || d.ramIncompatible ? 'btn-primary' : 'btn-secondary' });
        } else {
          const ddr4 = inventory.getPart('ram_ddr4_8g');
          const ddr5 = inventory.getPart('ram_ddr5_16g');
          actions.push({
            id: 'install_ddr4',
            label: L4(`Pasang RAM DDR4 8GB (Stok: ${ddr4?.stock ?? 0})`, `Install DDR4 8GB (Stock: ${ddr4?.stock ?? 0})`),
            cls: 'btn-primary',
          });
          actions.push({
            id: 'install_ddr5',
            label: L4(`Pasang RAM DDR5 16GB (Stok: ${ddr5?.stock ?? 0})`, `Install DDR5 16GB (Stock: ${ddr5?.stock ?? 0})`),
            cls: 'btn-secondary',
          });
        }
        if (d.ramB2Unlatched && !d.ramRemoved) {
          actions.push({ id: 'latch_b2', label: L4('Kunci Klip Pengunci B2', 'Lock Retention Latch B2'), cls: 'btn-primary' });
        }
      }
    }
  } else if (sel === 'cpu_cooler') {
    actions.push({ id: 'inspect_cpu', label: L4('Periksa Heatsink & Header CPU_FAN', 'Inspect Heatsink & CPU_FAN'), cls: 'btn-secondary' });
    if (d.thermalChecked) {
      if (d.fanDusty) actions.push({ id: 'clean_cpu', label: L4('Semprot Debu Heatsink (Air Duster)', 'Clean Heatsink Dust'), cls: 'btn-primary' });
      if (d.fanHeaderUnplugged) actions.push({ id: 'plug_cpu_fan', label: L4('Pasang Header 4-Pin CPU_FAN', 'Plug 4-Pin CPU_FAN Header'), cls: 'btn-primary' });
      const fanPart = inventory.getPart('cpu_fan_pwm');
      actions.push({ id: 'swap_cpu_fan', label: L4(`Ganti CPU Cooler Baru (Stok: ${fanPart?.stock ?? 0})`, `Swap CPU Cooler (Stock: ${fanPart?.stock ?? 0})`), cls: 'btn-secondary' });
    }
  } else if (sel === 'case_fan') {
    actions.push({ id: 'inspect_case_fan', label: L4('Periksa Fan Casing Belakang', 'Inspect Rear Case Fan'), cls: 'btn-secondary' });
    if (d.caseFanInspected) {
      const fanPart = inventory.getPart('cpu_fan_pwm');
      actions.push({ id: 'swap_case_fan', label: L4(`Ganti Fan PWM 120mm (Stok: ${fanPart?.stock ?? 0})`, `Replace 120mm PWM Fan (Stock: ${fanPart?.stock ?? 0})`), cls: d.caseFanFaulty ? 'btn-primary' : 'btn-danger' });
    }
  } else if (sel === 'ssd_m2' || sel === 'ssd_sata' || sel === 'cable_sata') {
    actions.push({ id: 'inspect_storage', label: L4('Inspeksi Storage & Kabel SATA', 'Inspect Storage & SATA Cables'), cls: 'btn-secondary' });
    if (d.storageChecked) {
      if (d.storageLoose) actions.push({ id: 'reseat_storage', label: L4('Reseat & Kencangkan Drive', 'Reseat & Fasten Drive'), cls: 'btn-primary' });
      if (d.sataDataUnplugged || d.sataPowerUnplugged) actions.push({ id: 'plug_sata', label: L4('Pasang Kabel SATA Data & Power', 'Plug SATA Data & Power Cables'), cls: 'btn-primary' });
      if (sel === 'ssd_m2') {
        const nvme = inventory.getPart('ssd_nvme_1tb');
        actions.push({ id: 'swap_nvme', label: L4(`Ganti SSD NVMe M.2 1TB (Stok: ${nvme?.stock ?? 0})`, `Replace NVMe M.2 1TB (Stock: ${nvme?.stock ?? 0})`), cls: d.storageFaulty ? 'btn-primary' : 'btn-danger' });
      } else {
        const sata = inventory.getPart('ssd_sata_512');
        actions.push({ id: 'swap_sata_ssd', label: L4(`Ganti SSD SATA 512GB (Stok: ${sata?.stock ?? 0})`, `Replace SATA SSD 512GB (Stock: ${sata?.stock ?? 0})`), cls: d.storageFaulty ? 'btn-primary' : 'btn-danger' });
      }
    }
  } else if (sel === 'cable_display') {
    actions.push({ id: 'inspect_disp_cab', label: L4('Periksa Kabel Display HDMI/DP', 'Inspect HDMI/DP Cable'), cls: 'btn-secondary' });
    if (d.displayCableInspected) {
      if (d.displayCableLoose) actions.push({ id: 'reseat_disp', label: L4('Kencangkan Kabel Display', 'Reseat Display Cable'), cls: 'btn-primary' });
      const disp = inventory.getPart('display_cable_hdmi');
      actions.push({ id: 'swap_disp', label: L4(`Ganti Kabel HDMI/DP Baru (Stok: ${disp?.stock ?? 0})`, `Replace HDMI/DP Cable (Stock: ${disp?.stock ?? 0})`), cls: d.displayCableFaulty ? 'btn-primary' : 'btn-danger' });
    }
  } else if (sel === 'gpu') {
    actions.push({ id: 'inspect_gpu', label: L4('Periksa Slot PCIe & Kipas GPU', 'Inspect PCIe GPU & Fans'), cls: 'btn-secondary' });
  } else if (sel === 'monitor') {
    actions.push({ id: 'test_boot', label: L4('Jalankan Uji POST & Boot Monitor', 'Run POST & Monitor Boot Test'), cls: 'btn-primary' });
  }

  // Diagnostic description for selected part (diagnostic-first: never reveals root cause before inspection!)
  let partDetail = L4(
    'Klik "Periksa / Inspeksi" untuk memeriksa kondisi fisik & kelistrikan komponen ini.',
    'Click "Inspect" to check the physical & electrical condition of this component.',
    '「点検」をクリックしてこのパーツの物理・電気状態を確認してください。',
    '点击“检查”以检测该部件的物理与电气状态。',
  );
  if (sel === 'side_panel') {
    partDetail = d.caseOpen
      ? L4('Panel samping terbuka. Semua komponen internal dapat diakses.', 'Side panel is open. Internal components are accessible.')
      : L4('Panel samping tertutup. Buka casing untuk memeriksa bagian dalam PC.', 'Side panel is closed. Open the case to inspect internal hardware.');
  } else if (selCond !== 'unchecked') {
    if (sel === 'psu') {
      partDetail = d.psuFaulty
        ? L4('HASIL UKUR: PSU 0V pada rail +12V/+5VSB (Kapasitor rusak). Wajib ganti PSU 500W dari Inventory!', 'METER: 0V on +12V/+5VSB rails (Dead PSU). Replace with 500W PSU from Inventory!')
        : d.outletTripped || d.cableLoose
          ? L4('Jalur AC bermasalah (stopkontak/kabel IEC kendor).', 'AC power path fault (outlet breaker / loose IEC cord).')
          : d.psuSwitchOn
            ? L4('PSU 500W menyuplai daya stabil (+12.04V / +5.01VSB).', '500W PSU supplying stable rails (+12.04V / +5.01VSB).')
            : L4('Sakelar PSU posisi OFF (0V — aman untuk pengerjaan internal).', 'PSU rocker is OFF (0V — safe for internal hardware work).');
    } else if (sel === 'ram_b2' && d.ramIncompatible) {
      partDetail = L4('KOMPATIBILITAS GAGAL! Modul DDR5 tidak cocok dengan Motherboard Q670M DDR4! Lepas dan pasang RAM DDR4.', 'INCOMPATIBLE! DDR5 DIMM cannot work on a DDR4 Q670M board! Remove and install DDR4.');
    } else if (sel === 'ram_b2' && d.ramFaulty) {
      partDetail = L4('Chip memori Slot B2 rusak (parity error). Lepas modul rusak & pasang RAM DDR4 baru dari Inventory.', 'Slot B2 memory IC defective. Remove faulty stick & install spare DDR4 RAM from Inventory.');
    } else if (sel === 'ram_a2' && d.ramLoose) {
      partDetail = L4('Pin emas RAM Slot A2 tidak duduk rata — reseat dan kunci klip.', 'Slot A2 RAM gold contacts unseated — reseat and lock retention clips.');
    } else if (sel === 'cpu_cooler') {
      partDetail = d.fanHeaderUnplugged
        ? L4('Kabel 4-Pin CPU_FAN terlepas dari header motherboard (0 RPM)!', '4-Pin CPU_FAN cable unplugged from motherboard header (0 RPM)!')
        : d.fanDusty
          ? L4('Sirip heatsink tertutup debu tebal — menyebabkan overheating 94°C.', 'Heatsink fins clogged with thick dust — causing 94°C thermal throttling.')
          : L4('Heatsink bersih & kipas CPU berputar normal (46°C / 1450 RPM).', 'Heatsink clean & CPU fan spinning normally (46°C / 1450 RPM).');
    } else if (sel === 'case_fan') {
      partDetail = d.caseFanFaulty
        ? L4('Bearing fan casing macet (0 RPM) — aliran udara panas terjebak! Ganti fan 120mm baru.', 'Case exhaust fan bearing seized (0 RPM) — hot air trapped! Replace 120mm fan.')
        : L4('Fan exhaust belakang berputar lancar (1100 RPM).', 'Rear exhaust fan spinning smoothly (1100 RPM).');
    } else if (sel === 'cable_display') {
      partDetail = d.displayCableFaulty
        ? L4('Kabel HDMI/DP putus di dalam — tidak ada sinyal ke monitor! Ganti kabel baru.', 'HDMI/DP cable internally broken — no signal to monitor! Replace cable.')
        : d.displayCableLoose
          ? L4('Konektor kabel display kendor di port belakang.', 'Display cable connector loose at rear port.')
          : L4('Kabel display terpasang kuat (1080p @ 60Hz).', 'Display cable firmly seated (1080p @ 60Hz).');
    } else if (sel === 'front_panel') {
      partDetail = d.frontPanelLoose
        ? L4('Pin PWR_SW Front Panel terlepas! Tombol power casing tidak menyalakan motherboard.', 'Front Panel PWR_SW header disconnected! Case power button cannot trigger board.')
        : L4('Konektor Front Panel (PWR_SW / RST_SW / LED) terpasang tepat.', 'Front Panel headers (PWR_SW / RST_SW / LED) properly seated.');
    } else if (sel === 'ssd_m2' || sel === 'ssd_sata' || sel === 'cable_sata') {
      partDetail = d.storageFaulty
        ? L4('Drive storage gagal SMART / bad sector parah — sistem gagal boot! Ganti SSD dari Inventory.', 'Storage drive SMART failure — OS cannot boot! Replace SSD from Inventory.')
        : d.sataDataUnplugged || d.sataPowerUnplugged
          ? L4('Kabel SATA Data / Power terlepas dari drive.', 'SATA Data / Power cable unplugged from drive.')
          : d.storageLoose
            ? L4('Konektor drive kendor di slot motherboard.', 'Drive connector loose in motherboard slot.')
            : L4('Storage terdeteksi di BIOS & SMART 96% sehat.', 'Storage detected in BIOS & SMART 96% healthy.');
    } else {
      partDetail = L4('Komponen dalam kondisi normal & terpasang rapi.', 'Component is healthy and properly seated.');
    }
  }

  const camBtn = (preset: RepairCamPreset, label: string) =>
    `<button type="button" class="rw-cam-btn ${bench.camPreset === preset ? 'active' : ''}" data-rw-cam="${preset}">${label}</button>`;

  container.innerHTML = `
    <div class="rw-shell">
      <div id="rw-hover-pill" class="rw-hover-pill hidden"></div>
      <header class="rw-topbar">
        <div class="rw-title-block">
          <span class="rw-asset-badge">${assetTag}</span>
          <div>
            <div class="rw-dev-name">${i18n.loc(device.name)}</div>
            <div class="rw-dev-sub">${L4('GESER UNTUK ORBIT • SCROLL/± ZOOM • KLIK KOMPONEN 3D', 'DRAG TO ORBIT • SCROLL/± ZOOM • CLICK 3D PART', 'ドラッグ回転・ズーム・3Dパーツ選択', '拖动旋转 · 缩放 · 点击3D部件')}</div>
          </div>
        </div>
        <div class="rw-cam-bar">
          ${camBtn('interior', L4('Interior', 'Interior', '内部', '内部'))}
          ${camBtn('mobo', L4('Motherboard', 'Mobo/RAM', '基板', '主板'))}
          ${camBtn('storage', L4('Storage/HDD', 'Storage', 'ストレージ', '存储'))}
          ${camBtn('rear', L4('Belakang/PSU', 'Rear/PSU', '背面/PSU', '背面/电源'))}
          ${camBtn('monitor', L4('Monitor', 'Monitor', 'モニター', '显示器'))}
          <button type="button" class="rw-cam-btn rw-zoom-btn" data-rw-zoom="-0.12" title="Zoom In">＋</button>
          <button type="button" class="rw-cam-btn rw-zoom-btn" data-rw-zoom="0.12" title="Zoom Out">－</button>
        </div>
        <div class="rw-top-right">
          <span class="case-pill ${ev.livePower && !d.psuFaulty ? 'live' : 'safe'}">${ev.livePower && !d.psuFaulty ? '⚡ LIVE' : '✓ 0V SAFE'}</span>
          <button type="button" class="btn-secondary rw-exit-btn" data-rw-exit>${L4('Kembali ke Kantor (ESC)', 'Exit to Office (ESC)', 'オフィスへ戻る (ESC)', '返回办公室 (ESC)')}</button>
        </div>
      </header>

      <aside class="rw-dock">
        <div class="rw-tabs">
          <button type="button" class="rw-tab ${activeRightTab === 'inspect' ? 'active' : ''}" data-rw-tab="inspect">${L4('Inspeksi', 'Inspect', '点検', '检测')}</button>
          <button type="button" class="rw-tab ${activeRightTab === 'parts' ? 'active' : ''}" data-rw-tab="parts">${L4('Komponen (15)', 'Parts (15)', 'パーツ', '部件')}</button>
          <button type="button" class="rw-tab ${activeRightTab === 'specs' ? 'active' : ''}" data-rw-tab="specs">${L4('Spek & Riwayat', 'Specs/Log', '仕様/履歴', '规格/记录')}</button>
        </div>

        <div class="rw-dock-body" data-scroll-key="rw-dock">
          ${
            activeRightTab === 'inspect'
              ? `
            <div class="rw-sel-card">
              <div class="rw-sel-head">
                <strong>${i18n.loc(PART_NAMES[sel])}</strong>
                <span class="cond-badge ${selCond}">${conditionLabel(selCond)}</span>
              </div>
              <p class="rw-sel-desc">${partDetail}</p>
              <div class="rw-act-list">
                ${actions.map((a) => `<button type="button" class="${a.cls} rw-act-btn" data-rw-act="${a.id}">${a.label}</button>`).join('')}
              </div>
            </div>
            ${renderSmartLearningCardHtml(sel, {
              autoExpand: deps.difficulty?.config.autoExpandLearningCard,
              compact: true,
            })}
            ${(() => {
              const activeTk = tickets.getActiveTicketForDevice(device.id);
              if (!activeTk || !deps.hints || !deps.difficulty) return '';
              return renderHintWidgetHtml(
                buildTicketHints(activeTk),
                deps.hints,
                deps.difficulty,
                activeTk.status === 'Closed',
              );
            })()}
            <div class="rw-quick-proc">
              <span>${L4('Butuh spare part yang stoknya habis?', 'Need an out-of-stock spare part?')}</span>
              <button type="button" class="btn-secondary os-xs-btn" data-rw-procure>${L4('Buka Procurement (Finance)', 'Open Procurement')}</button>
            </div>
          `
              : activeRightTab === 'parts'
                ? `
            <div class="rw-parts-list">
              ${PART_LIST_ORDER.map((pid) => {
                const c = getPartCondition(pid, d);
                return `
                  <button type="button" class="rw-part-row ${pid === sel ? 'selected' : ''}" data-rw-pick="${pid}">
                    <span>${i18n.loc(PART_NAMES[pid])}</span>
                    <span class="cond-badge ${c}">${conditionLabel(c)}</span>
                  </button>
                `;
              }).join('')}
            </div>
          `
                : `
            <div class="rw-specs-card">
              <div class="hud-label">${L4('SPESIFIKASI PERANGKAT', 'DEVICE SPECIFICATIONS')}</div>
              <div class="os-kv-list">
                <div><span>Asset Tag</span><strong>${assetTag}</strong></div>
                <div><span>CPU</span><strong>${asset?.specs.cpu ?? 'Core i5-12500 (LGA1700)'}</strong></div>
                <div><span>Motherboard</span><strong>${asset?.specs.motherboard ?? 'Q670M-Corp (DDR4)'}</strong></div>
                <div><span>RAM Spec</span><strong>${asset?.specs.ramSpec ?? '2×8GB DDR4-3200'}</strong></div>
                <div><span>Storage</span><strong>${asset?.specs.storageSpec ?? '512GB NVMe / SATA'}</strong></div>
                <div><span>PSU</span><strong>${asset?.specs.psuSpec ?? '500W 80+ Bronze'}</strong></div>
              </div>
              <div class="hud-label" style="margin-top:10px;">${L4('RIWAYAT PERBAIKAN', 'REPAIR HISTORY')}</div>
              <div class="rw-hist-list">
                ${(asset?.repairHistory ?? []).slice(0, 6).map((h) => `<div class="rw-hist-row"><span>${h.time}</span> ${h.action}</div>`).join('') || '<div class="os-sub">—</div>'}
              </div>
            </div>
          `
          }
        </div>
      </aside>

      <footer class="rw-bottombar">
        <div class="post-led-strip">
          <span class="post-led ${ev.led5v}">5VSB</span>
          <span class="post-led ${ev.ledCpu}">CPU</span>
          <span class="post-led ${ev.ledDram}">DRAM</span>
          <span class="post-led ${ev.ledBoot}">BOOT</span>
        </div>
        <div class="rw-test-btns">
          <button type="button" class="btn-secondary rw-test-btn" data-rw-test="power">${L4('1. Power-On Test', '1. Power-On Test', '1. 通電テスト', '1. 通电测试')}</button>
          <button type="button" class="btn-secondary rw-test-btn" data-rw-test="post">${L4('2. POST Simulation', '2. POST Simulation', '2. POST診断', '2. POST自检')}</button>
          <button type="button" class="btn-success rw-test-btn" data-rw-test="boot">${L4('3. Full Boot & Verifikasi', '3. Full Boot & Verify', '3. 起動検証', '3. 完整启动验证')}</button>
        </div>
        ${
          lastReport && lastReport.ran
            ? `<div class="rw-test-banner ${lastReport.passed ? 'pass' : 'fail'}">${lastReport.summary}</div>`
            : ''
        }
      </footer>
    </div>
  `;

  // Event bindings
  bindSmartLearningCards(container, () => audio.play('click', 0.35));
  if (deps.hints && deps.difficulty) {
    bindHintWidget(container, deps.hints, deps.difficulty, {
      onAudioClick: () => audio.play('click', 0.4),
      onScoreDeduct: (cost) => {
        career.state.score = Math.max(0, career.state.score - cost);
      },
      onRerender: rerender,
    });
  }
  container.querySelector('[data-rw-exit]')?.addEventListener('click', deps.onExit);
  container.querySelector('[data-rw-procure]')?.addEventListener('click', () => {
    deps.onOpenProcurement();
  });

  container.querySelectorAll('[data-rw-cam]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.play('click', 0.4);
      bench.setCamPreset((btn as HTMLElement).dataset.rwCam as RepairCamPreset);
      rerender();
    });
  });

  container.querySelectorAll('[data-rw-zoom]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.play('click', 0.3);
      const delta = Number((btn as HTMLElement).dataset.rwZoom || '0');
      bench.zoomBy(delta);
    });
  });

  container.querySelectorAll('[data-rw-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.play('click', 0.35);
      activeRightTab = (btn as HTMLElement).dataset.rwTab as 'inspect' | 'parts' | 'specs';
      rerender();
    });
  });

  container.querySelectorAll('[data-rw-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.play('click', 0.35);
      bench.selectedPart = (btn as HTMLElement).dataset.rwPick as RepairPartId;
      activeRightTab = 'inspect';
      rerender();
    });
  });

  const handleSpareSwap = (partId: string, wasNecessary: boolean, onSuccess: () => void) => {
    const res = inventory.consumePart(partId, device.id, clock.formattedTime, wasNecessary);
    if (!res.ok) {
      audio.play('error', 0.65);
      toast(res.error ?? 'Out of stock!', 'warn');
      return;
    }
    audio.playHardwareSfx('part_swap');
    if (!wasNecessary) {
      career.recordMistake(false);
      career.addReputation(-4, 'Unnecessary spare part replacement');
      toast(
        L4(
          'Komponen lama sebenarnya masih sehat! Penggantian tidak perlu memotong stok & evaluasi (-4 REP).',
          'Original component was healthy! Unnecessary part swap impacts stock & evaluation (-4 REP).',
        ),
        'warn',
      );
    } else {
      toast(L4(`Spare part terpasang (${res.serial}). Stok inventory berkurang 1.`, `Spare part installed (${res.serial}). Inventory stock deducted by 1.`), 'success');
    }
    onSuccess();
    rerender();
  };

  container.querySelectorAll('[data-rw-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = (btn as HTMLElement).dataset.rwAct!;
      if (act === 'toggle_case') {
        d.caseOpen = !d.caseOpen;
        audio.playHardwareSfx(d.caseOpen ? 'case_open' : 'case_close');
        rerender();
        return;
      }
      if (act === 'inspect_psu') {
        audio.play('click', 0.45);
        d.psuInspected = true;
        d.outletInspected = true;
        d.cableInspected = true;
        rerender();
        return;
      }
      if (act === 'toggle_psu') {
        d.psuSwitchOn = !d.psuSwitchOn;
        d.psuInspected = true;
        audio.playHardwareSfx(d.psuSwitchOn ? 'psu_switch_on' : 'psu_switch_off');
        rerender();
        return;
      }
      if (act === 'fix_ac_cord') {
        audio.playHardwareSfx('cable_seat');
        d.outletTripped = false;
        d.cableLoose = false;
        rerender();
        return;
      }
      if (act === 'swap_psu') {
        if (!requireOpen() || !requirePowerSafe()) return;
        const wasNec = Boolean(d.psuFaulty);
        handleSpareSwap('psu_500w', wasNec, () => {
          if (wasNec) {
            inventory.recordRemovedComponent('PSU 500W (Old)', 'psu', assetTag, clock.formattedTime, 'Dead +12V/+5VSB rails');
          }
          d.psuFaulty = false;
          d.psuSwitchOn = true;
          d.outletTripped = false;
          d.cableLoose = false;
        });
        return;
      }
      if (act === 'inspect_atx') {
        if (!requireOpen()) return;
        audio.play('click', 0.45);
        d.atx24Checked = true;
        rerender();
        return;
      }
      if (act === 'reseat_atx') {
        if (!requireOpen() || !requirePowerSafe()) return;
        audio.playHardwareSfx('cable_seat');
        d.atx24Loose = false;
        d.eps8Loose = false;
        rerender();
        return;
      }
      if (act === 'inspect_fp') {
        if (!requireOpen()) return;
        audio.play('click', 0.45);
        d.frontPanelInspected = true;
        rerender();
        return;
      }
      if (act === 'reseat_fp') {
        if (!requireOpen() || !requirePowerSafe()) return;
        audio.playHardwareSfx('cable_seat');
        d.frontPanelLoose = false;
        rerender();
        return;
      }
      if (act === 'inspect_ram') {
        if (!requireOpen()) return;
        audio.play('click', 0.45);
        d.ramChecked = true;
        rerender();
        return;
      }
      if (act === 'reseat_a2') {
        if (!requireOpen() || !requirePowerSafe()) return;
        audio.playHardwareSfx('ram_seat');
        d.ramLoose = false;
        d.ramA2Unlatched = false;
        rerender();
        return;
      }
      if (act === 'eject_b2') {
        if (!requireOpen() || !requirePowerSafe()) return;
        audio.playHardwareSfx('ram_eject');
        if (d.ramFaulty) {
          inventory.recordRemovedComponent('RAM DDR4 8GB (Faulty)', 'ram', assetTag, clock.formattedTime, 'POST 3x Beep / Parity Error');
        }
        d.ramRemoved = true;
        d.ramIncompatible = false;
        rerender();
        return;
      }
      if (act === 'install_ddr4') {
        if (!requireOpen() || !requirePowerSafe()) return;
        const wasNec = Boolean(d.ramFaulty || d.ramRemoved);
        handleSpareSwap('ram_ddr4_8g', wasNec, () => {
          d.ramRemoved = false;
          d.ramFaulty = false;
          d.ramIncompatible = false;
          d.ramB2Unlatched = false;
          audio.playHardwareSfx('ram_latch');
        });
        return;
      }
      if (act === 'install_ddr5') {
        if (!requireOpen() || !requirePowerSafe()) return;
        const res = inventory.consumePart('ram_ddr5_16g', device.id, clock.formattedTime, false);
        if (!res.ok) {
          audio.play('error', 0.65);
          toast(res.error ?? 'Out of stock!', 'warn');
          return;
        }
        audio.play('error', 0.7);
        d.ramRemoved = false;
        d.ramIncompatible = true;
        career.recordMistake(false);
        career.addReputation(-4, 'Incompatible DDR5 installed in DDR4 motherboard');
        toast(L4('TIDAK KOMPATIBEL! DDR5 tidak didukung oleh Motherboard Q670M DDR4! (-4 REP)', 'INCOMPATIBLE! DDR5 is not supported on Q670M DDR4 Motherboard! (-4 REP)'), 'error');
        rerender();
        return;
      }
      if (act === 'latch_b2') {
        if (!requireOpen() || !requirePowerSafe()) return;
        audio.playHardwareSfx('ram_latch');
        d.ramB2Unlatched = false;
        rerender();
        return;
      }
      if (act === 'inspect_cpu') {
        if (!requireOpen()) return;
        audio.play('click', 0.45);
        d.thermalChecked = true;
        rerender();
        return;
      }
      if (act === 'clean_cpu') {
        if (!requireOpen() || !requirePowerSafe()) return;
        audio.playHardwareSfx('air_dust');
        d.fanDusty = false;
        rerender();
        return;
      }
      if (act === 'plug_cpu_fan') {
        if (!requireOpen() || !requirePowerSafe()) return;
        audio.playHardwareSfx('cable_seat');
        d.fanHeaderUnplugged = false;
        rerender();
        return;
      }
      if (act === 'swap_cpu_fan') {
        if (!requireOpen() || !requirePowerSafe()) return;
        handleSpareSwap('cpu_fan_pwm', Boolean(d.fanDusty || d.fanHeaderUnplugged), () => {
          d.fanDusty = false;
          d.fanHeaderUnplugged = false;
        });
        return;
      }
      if (act === 'inspect_case_fan') {
        if (!requireOpen()) return;
        audio.play('click', 0.45);
        d.caseFanInspected = true;
        rerender();
        return;
      }
      if (act === 'swap_case_fan') {
        if (!requireOpen() || !requirePowerSafe()) return;
        const wasNec = Boolean(d.caseFanFaulty);
        handleSpareSwap('cpu_fan_pwm', wasNec, () => {
          if (wasNec) inventory.recordRemovedComponent('Case Fan 120mm (Seized)', 'cooling', assetTag, clock.formattedTime, '0 RPM Bearing Seized');
          d.caseFanFaulty = false;
        });
        return;
      }
      if (act === 'inspect_storage') {
        if (!requireOpen()) return;
        audio.play('click', 0.45);
        d.storageChecked = true;
        rerender();
        return;
      }
      if (act === 'reseat_storage') {
        if (!requireOpen() || !requirePowerSafe()) return;
        audio.playHardwareSfx('ssd_mount');
        d.storageLoose = false;
        rerender();
        return;
      }
      if (act === 'plug_sata') {
        if (!requireOpen() || !requirePowerSafe()) return;
        audio.playHardwareSfx('sata_plug');
        d.sataDataUnplugged = false;
        d.sataPowerUnplugged = false;
        rerender();
        return;
      }
      if (act === 'swap_nvme') {
        if (!requireOpen() || !requirePowerSafe()) return;
        const wasNec = Boolean(d.storageFaulty && !ev.isSataDrive);
        handleSpareSwap('ssd_nvme_1tb', wasNec, () => {
          if (wasNec) inventory.recordRemovedComponent('SSD M.2 NVMe (Faulty)', 'storage', assetTag, clock.formattedTime, 'SMART Bad Sectors / No Boot');
          d.storageFaulty = false;
          d.storageLoose = false;
        });
        return;
      }
      if (act === 'swap_sata_ssd') {
        if (!requireOpen() || !requirePowerSafe()) return;
        const wasNec = Boolean(d.storageFaulty && ev.isSataDrive);
        handleSpareSwap('ssd_sata_512', wasNec, () => {
          if (wasNec) inventory.recordRemovedComponent('SSD SATA 2.5" (Faulty)', 'storage', assetTag, clock.formattedTime, 'Drive Failure');
          d.storageFaulty = false;
          d.storageLoose = false;
          d.sataDataUnplugged = false;
          d.sataPowerUnplugged = false;
        });
        return;
      }
      if (act === 'inspect_disp_cab') {
        audio.play('click', 0.45);
        d.displayCableInspected = true;
        rerender();
        return;
      }
      if (act === 'reseat_disp') {
        audio.playHardwareSfx('cable_seat');
        d.displayCableLoose = false;
        rerender();
        return;
      }
      if (act === 'swap_disp') {
        const wasNec = Boolean(d.displayCableFaulty);
        handleSpareSwap('display_cable_hdmi', wasNec, () => {
          if (wasNec) inventory.recordRemovedComponent('HDMI/DP Cable (Broken)', 'cable', assetTag, clock.formattedTime, 'No Video Signal / Internal Break');
          d.displayCableFaulty = false;
          d.displayCableLoose = false;
        });
        return;
      }
      if (act === 'inspect_gpu') {
        if (!requireOpen()) return;
        audio.play('click', 0.45);
        d.gpuInspected = true;
        rerender();
        return;
      }
    });
  });

  // Bottom Test Buttons (Power-On, POST, Full Boot)
  container.querySelectorAll('[data-rw-test]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = (btn as HTMLElement).dataset.rwTest!;
      const report = runPcPostTest(d);

      // Extended physical checks for PSU fault, Front Panel, DDR5 incompatibility, Case Fan, Display Cable, Storage fault
      const extraErrors: string[] = [];
      if (d.psuFaulty) extraErrors.push(L4('PSU 500W mati total (0V)! Ganti PSU dari Inventory.', 'PSU 500W dead (0V)! Replace PSU from Inventory.'));
      if (d.frontPanelLoose) extraErrors.push(L4('Konektor Front Panel PWR_SW terlepas!', 'Front Panel PWR_SW connector disconnected!'));
      if (d.ramIncompatible) extraErrors.push(L4('RAM DDR5 tidak kompatibel dengan Motherboard DDR4!', 'DDR5 RAM incompatible with DDR4 Motherboard!'));
      if (d.storageFaulty) extraErrors.push(L4('Drive Storage rusak (SMART Error) — ganti SSD!', 'Storage drive faulty (SMART Error) — replace SSD!'));
      if (d.caseFanFaulty) extraErrors.push(L4('Fan casing belakang macet (0 RPM) — overheating!', 'Rear case fan seized (0 RPM) — overheating!'));
      if (d.displayCableLoose || d.displayCableFaulty) extraErrors.push(L4('Monitor NO SIGNAL — periksa kabel display HDMI/DP!', 'Monitor NO SIGNAL — check HDMI/DP display cable!'));

      if (extraErrors.length > 0) {
        report.passed = false;
        report.summary = extraErrors[0];
      }

      d.lastTestReport = report;
      if (!report.passed) {
        audio.play('error', 0.65);
        devices.log(device.id, `[BENCH ${mode.toUpperCase()}] FAIL: ${report.summary}`);
        toast(report.summary, 'warn');
        rerender();
        return;
      }

      if (mode === 'boot') {
        audio.play('success', 0.78);
        d.biosPosted = true;
        d.osBooted = true;
        device.fixed = true;
        const ticket =
          (device.ticketId ? tickets.getById(device.ticketId) : undefined) ??
          tickets.getActiveTicketForDevice(device.id);
        if (ticket) {
          tickets.markDeviceVerified(ticket.id, clock.formattedTime, false);
        }
        inventory.logAssetRepair(
          device.id,
          {
            time: clock.formattedTime,
            action: '3D Repair Bench Full POST & OS Boot Verified ✓',
            technician: 'IT Support (You)',
            outcome: 'ok',
          },
          'Healthy',
        );
        devices.log(device.id, `[BENCH BOOT] ${report.summary}`);
        toast(L4('POST & Boot Test LULUS ✓! Perangkat sehat dan siap dilaporkan.', 'POST & Boot Test PASSED ✓! Device verified healthy.'), 'success');
      } else {
        audio.play('notify', 0.6);
        d.biosPosted = true;
        devices.log(device.id, `[BENCH ${mode.toUpperCase()}] PASS ✓`);
        toast(L4(`${mode.toUpperCase()} Test LULUS ✓! Lanjutkan Full Boot Test.`, `${mode.toUpperCase()} Test PASSED ✓! Proceed to Full Boot Test.`), 'success');
      }
      rerender();
    });
  });
}
