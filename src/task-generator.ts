import { OfficeClock } from './clock';
import { i18n } from './i18n';
import { PARAMETRIC_CASE_GENERATORS } from './case-library';
import type {
  LocalizedText,
  ResolutionOption,
  Ticket,
  TicketCategory,
  TicketDifficulty,
  TicketPriority,
  TicketWorkType,
} from './types';

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function shuffleList<T>(arr: readonly T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function makeTicketShell(params: {
  id: string;
  category: TicketCategory;
  workType: TicketWorkType;
  difficulty: TicketDifficulty;
  title: LocalizedText;
  reporterId: string;
  reporterName: string;
  department: LocalizedText;
  location: LocalizedText;
  priority: TicketPriority;
  arrivedMinute: number;
  chronologyOffsets: Array<{ offsetMin: number; event: LocalizedText }>;
  description: LocalizedText;
  notes: LocalizedText;
  reporterClue: LocalizedText;
  mentorClue: LocalizedText;
  resolutionOptions: ResolutionOption[];
  targetDeviceId: string;
  deviceConfig: Record<string, unknown>;
  requiresEscalation?: boolean;
}): Ticket {
  const baseSla =
    params.priority === 'Urgent' ? 75 : params.priority === 'High' ? 115 : 160;
  const diffExtra =
    params.difficulty === 'Advanced' ? 20 : params.difficulty === 'Intermediate' ? 10 : 0;
  const deadlineMinute = params.arrivedMinute + baseSla + diffExtra;
  const arrivedAt = OfficeClock.formatMinutes(params.arrivedMinute);
  const deadlineAt = OfficeClock.formatMinutes(deadlineMinute);
  const mistakeImpact =
    params.priority === 'Urgent' ? 1.5 : params.difficulty === 'Advanced' ? 1.25 : 1.0;

  return {
    id: params.id,
    category: params.category,
    workType: params.workType,
    difficulty: params.difficulty,
    mistakeImpact,
    title: params.title,
    reporterId: params.reporterId,
    reporterName: params.reporterName,
    department: params.department,
    location: params.location,
    priority: params.priority,
    status: 'Incoming',
    arrivedAt,
    arrivedMinute: params.arrivedMinute,
    deadlineAt,
    deadlineMinute,
    chronology: params.chronologyOffsets.map((c) => ({
      time: OfficeClock.formatMinutes(Math.max(8 * 60, params.arrivedMinute + c.offsetMin)),
      event: c.event,
    })),
    description: params.description,
    notes: params.notes,
    reporterClue: params.reporterClue,
    mentorClue: params.mentorClue,
    actionHistory: [
      {
        time: arrivedAt,
        text:
          i18n.lang === 'id'
            ? `Tiket ${params.id} [${params.workType}] masuk ke ServiceDesk Pro (Pelapor: ${params.reporterName}).`
            : `Ticket ${params.id} [${params.workType}] received in ServiceDesk Pro (Reporter: ${params.reporterName}).`,
      },
    ],
    // Always shuffle resolution options so the correct answer is never in a fixed slot
    resolutionOptions: shuffleList(params.resolutionOptions),
    resolutionReportSubmitted: false,
    resolutionSummary: null,
    targetDeviceId: params.targetDeviceId,
    deviceConfig: params.deviceConfig,
    requiresEscalation: params.requiresEscalation,
    reporterConfirmed: false,
    acceptedAtMs: null,
    resolvedAtMs: null,
    mistakesOnTicket: 0,
    unlocked: true,
  };
}

// === PROCEDURAL SCENARIO GENERATORS (Hundreds of unique logical combinations) ===

function genPowerOrHardwareTicket(id: string, arrivedMinute: number): Ticket {
  type PcFault =
    | 'full_power'
    | 'atx_24pin_loose'
    | 'loose_ram'
    | 'faulty_ram'
    | 'boot_ssd'
    | 'sata_cable_fault'
    | 'peripheral_usb_fault'
    | 'thermal_dust'
    | 'cpu_fan_header';
  const fault: PcFault = pick([
    'full_power',
    'atx_24pin_loose',
    'loose_ram',
    'faulty_ram',
    'boot_ssd',
    'sata_cable_fault',
    'peripheral_usb_fault',
    'thermal_dust',
    'cpu_fan_header',
  ]);

  if (fault === 'sata_cable_fault') {
    const dataUnplugged = Math.random() < 0.65;
    const powerUnplugged = !dataUnplugged || Math.random() < 0.5;
    return makeTicketShell({
      id,
      category: 'power',
      workType: 'Hardware Diagnosis',
      difficulty: 'Intermediate',
      title: {
        id: 'PC Gagal Boot ("No Bootable Device") — Drive 2.5" SATA Tidak Terbaca',
        en: 'PC Boot Failure ("No Bootable Device") — 2.5" SATA Drive Missing',
        ja: 'PC起動不可（2.5インチSATAドライブ未検出）',
        zh: '电脑无法引导（未检测到 2.5英寸 SATA 硬盘）',
      },
      reporterId: 'bu_rina',
      reporterName: 'Bu Rina',
      department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
      location: { id: 'Meja Finance 02', en: 'Finance Desk 02', ja: '経理部デスク02', zh: '财务部2号工位' },
      priority: 'High',
      arrivedMinute,
      chronologyOffsets: [
        { offsetMin: -14, event: { id: 'PC dinyalakan pagi ini namun langsung masuk layar BIOS tanpa drive OS.', en: 'PC booted directly into BIOS with 0 storage drives listed.' } },
        { offsetMin: -5, event: { id: 'LED BOOT menyala kuning dan pesan "No Bootable Device" muncul.', en: 'BOOT LED lit amber with "No Bootable Device" error.' } },
        { offsetMin: 0, event: { id: 'Tiket diagnosa storage & kabel SATA dikirim ke ServiceDesk Pro.', en: 'Storage & SATA cable diagnostic ticket submitted.' } },
      ],
      description: {
        id: 'BIOS menyala normal dan RAM 16GB terbaca, namun drive 2.5" SATA SSD tidak terdeteksi. Buka casing dan periksa kabel SATA Data & SATA Power.',
        en: 'BIOS and 16GB RAM pass POST, yet the 2.5" SATA SSD is missing. Open the side panel and inspect both SATA Data & SATA Power cables.',
      },
      notes: {
        id: 'SOP: Matikan sakelar PSU (O) sebelum membuka casing dan memasang kabel SATA Data/Power, lalu nyalakan PSU (I) dan jalankan uji POST.',
        en: 'SOP: Switch PSU OFF (O) before opening the case and reconnecting SATA Data/Power cables, then flip PSU ON (I) and run POST test.',
      },
      reporterClue: {
        id: 'Tadi komputer sempat digeser waktu bersih-bersih kolong meja, habis itu cuma keluar "No Bootable Device" di layar hitam.',
        en: 'The tower was nudged while cleaning under the desk, and right after that it only shows "No Bootable Device".',
      },
      mentorClue: {
        id: 'Drive SATA butuh DUA kabel: kabel SATA Data ke motherboard dan kabel SATA Power dari PSU. Cek keduanya setelah mematikan PSU & membuka casing!',
        en: 'A SATA drive needs TWO cables: SATA Data to the motherboard and SATA Power from the PSU. Check both after powering off and opening the case!',
      },
      resolutionOptions: [
        { id: 'opt_sata_ok', label: { id: 'Matikan PSU, buka casing, periksa & pasang kembali kabel SATA Data/Power yang terlepas pada 2.5" SATA SSD, lalu lolos uji POST/OS.', en: 'Switched PSU off, opened case, reconnected unplugged SATA Data/Power cables on 2.5" SATA SSD, and passed POST/OS boot.' }, correct: true },
        { id: 'opt_sata_mobo', label: { id: 'Mengganti motherboard karena BIOS tidak bisa membaca drive.', en: 'Replaced motherboard because BIOS did not list the drive.' }, correct: false },
        { id: 'opt_sata_ram', label: { id: 'Melepas semua RAM DDR4 tanpa memeriksa kabel SATA.', en: 'Removed all DDR4 RAM without checking SATA cables.' }, correct: false },
      ],
      targetDeviceId: 'finance_pc_02',
      deviceConfig: {
        faultType: 'sata_cable_fault',
        caseOpen: false,
        postProbed: false,
        outletTripped: false,
        outletInspected: false,
        cableLoose: false,
        cableInspected: false,
        psuSwitchOn: true,
        psuInspected: false,
        atx24Loose: false,
        atx24Checked: false,
        ramLoose: false,
        ramFaulty: false,
        ramRemoved: false,
        ramChecked: false,
        storageLoose: false,
        sataDataUnplugged: dataUnplugged,
        sataPowerUnplugged: powerUnplugged,
        storageInterface: '2.5" SATA SSD',
        storageChecked: false,
        fanDusty: false,
        fanHeaderUnplugged: false,
        thermalChecked: false,
        kbLoose: false,
        kbFaulty: false,
        mouseLoose: false,
        mouseFaulty: false,
        periphChecked: false,
        biosPosted: false,
        osBooted: false,
        initialLog: '[DIAG] PC menyala namun berhenti di layar BIOS ("No Bootable Device"). Lakukan diagnosa komponen!',
      },
    });
  }

  if (fault === 'peripheral_usb_fault') {
    const kbFaulty = Math.random() < 0.5;
    return makeTicketShell({
      id,
      category: 'power',
      workType: 'Hardware Diagnosis',
      difficulty: 'Basic',
      title: {
        id: 'Keyboard & Mouse Workstation Tidak Merespons Input',
        en: 'Workstation Keyboard & Mouse Unresponsive',
        ja: 'キーボード・マウスが反応しない',
        zh: '工作站键盘与鼠标无响应',
      },
      reporterId: 'bu_rina',
      reporterName: 'Bu Rina',
      department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
      location: { id: 'Meja Finance 02', en: 'Finance Desk 02', ja: '経理部デスク02', zh: '财务部2号工位' },
      priority: 'Normal',
      arrivedMinute,
      chronologyOffsets: [
        { offsetMin: -10, event: { id: 'Workstation menyala normal namun kursor tidak bergerak dan tombol ketik mati.', en: 'Workstation powered up normally but cursor and keystrokes do not respond.' } },
        { offsetMin: -4, event: { id: 'Lampu indikator NumLock keyboard padam dan sensor optik mouse berkedip.', en: 'Keyboard NumLock LED is dark and optical mouse sensor flickers.' } },
        { offsetMin: 0, event: { id: 'Tiket pemeriksaan periferal USB dikirim ke IT Support.', en: 'USB peripheral diagnostic ticket submitted.' } },
      ],
      description: {
        id: 'Pengguna tidak dapat mengetik atau menggerakkan kursor. Periksa koneksi USB belakang PC, uji kondisi keyboard & mouse, lalu verifikasi sistem.',
        en: 'User cannot type or move the cursor. Inspect rear USB ports, diagnose keyboard & mouse hardware, and run a full POST/HID verification.',
      },
      notes: {
        id: 'Lakukan pemeriksaan periferal (Keyboard & Mouse) terlebih dahulu untuk membedakan kabel USB kendor vs perangkat rusak.',
        en: 'Inspect peripherals (Keyboard & Mouse) first to distinguish a loose USB plug from a defective unit.',
      },
      reporterClue: {
        id: 'Layarnya sih nyala normal, tapi keyboard nggak bisa ngetik sama mouse kursornya diam aja.',
        en: 'The screen turns on fine, but the keyboard will not type and the mouse cursor is frozen.',
      },
      mentorClue: {
        id: 'Cek port USB belakang & kondisi Keyboard/Mouse dulu! Kencangkan yang kendor atau ganti unit yang rusak dengan sparepart.',
        en: 'Inspect rear USB ports and Keyboard/Mouse health first! Reseat loose plugs or swap defective units with spares.',
      },
      resolutionOptions: [
        { id: 'opt_periph_ok', label: { id: 'Inspeksi port USB belakang, kencangkan/ganti keyboard & mouse yang bermasalah, dan verifikasi uji HID/POST.', en: 'Inspected rear USB ports, reseated/replaced faulty keyboard & mouse, and verified HID/POST test.' }, correct: true },
        { id: 'opt_periph_os', label: { id: 'Format SSD dan instal ulang Windows 11 untuk periferal USB.', en: 'Formatted SSD and reinstalled Windows 11 for a USB peripheral fault.' }, correct: false },
        { id: 'opt_periph_psu', label: { id: 'Mengganti PSU 500W dan motherboard.', en: 'Replaced 500W PSU and motherboard.' }, correct: false },
      ],
      targetDeviceId: 'finance_pc_02',
      deviceConfig: {
        faultType: 'peripheral_usb_fault',
        caseOpen: false,
        postProbed: false,
        outletTripped: false,
        outletInspected: false,
        cableLoose: false,
        cableInspected: false,
        psuSwitchOn: true,
        psuInspected: false,
        atx24Loose: false,
        atx24Checked: false,
        ramLoose: false,
        ramFaulty: false,
        ramRemoved: false,
        ramChecked: false,
        storageLoose: false,
        sataDataUnplugged: false,
        sataPowerUnplugged: false,
        storageInterface: 'M.2 NVMe',
        storageChecked: false,
        fanDusty: false,
        fanHeaderUnplugged: false,
        thermalChecked: false,
        kbLoose: !kbFaulty,
        kbFaulty,
        mouseLoose: true,
        mouseFaulty: false,
        periphChecked: false,
        biosPosted: false,
        osBooted: false,
        initialLog: '[HID] Input keyboard/mouse tidak terdeteksi oleh sistem. Periksa periferal USB!',
      },
    });
  }

  if (fault === 'atx_24pin_loose') {
    return makeTicketShell({
      id,
      category: 'power',
      workType: 'Hardware Diagnosis',
      difficulty: 'Intermediate',
      title: {
        id: 'PSU Aktif 220V Tapi Motherboard Mati (Konektor 24-Pin ATX Kendor)',
        en: 'PSU Powered 220V But Motherboard Dead (Loose 24-Pin ATX)',
        ja: 'PSU通電OKだがマザーボード無反応（24ピンATX緩み）',
        zh: '电源通电但主板无反应（24针ATX供电松动）',
      },
      reporterId: 'bu_rina',
      reporterName: 'Bu Rina',
      department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
      location: { id: 'Meja Finance 02', en: 'Finance Desk 02', ja: '経理部デスク02', zh: '财务部2号工位' },
      priority: 'High',
      arrivedMinute,
      chronologyOffsets: [
        { offsetMin: -16, event: { id: 'Casing PC sempat dibuka kemarin saat pemindahan meja.', en: 'PC side panel was opened briefly during desk move.' } },
        { offsetMin: -6, event: { id: 'Stopkontak dan kabel IEC normal, tapi tombol power tidak menyalakan motherboard.', en: 'Wall outlet and IEC cord check out, yet motherboard shows zero standby LED.' } },
        { offsetMin: 0, event: { id: 'Tiket diagnosa internal PSU & motherboard masuk.', en: 'Internal PSU & motherboard ticket logged.' } },
      ],
      description: {
        id: 'Tegangan 220V AC masuk ke PSU, namun motherboard tidak menerima daya DC +5VSB/+12V. Periksa konektor internal 24-Pin ATX & 8-Pin EPS.',
        en: '220V AC reaches the PSU, yet the motherboard has no +5VSB/+12V rail. Inspect internal 24-Pin ATX & 8-Pin EPS power connectors.',
      },
      notes: {
        id: 'Gunakan Multimeter untuk verifikasi 220V PSU, lalu periksa & pasang rapat konektor 24-Pin ATX pada motherboard.',
        en: 'Use the Multimeter to verify PSU input, then inspect & firmly seat the 24-Pin ATX connector on the motherboard.',
      },
      reporterClue: {
        id: 'Stopkontaknya nyala kok, lampu monitor juga nyala, tapi CPU-nya sama sekali gak bunyi atau nyala lampunya.',
        en: 'The wall strip and monitor have power, but the PC tower shows zero standby lights or fans.',
      },
      mentorClue: {
        id: 'Kalau 220V & sakelar PSU sudah ON tapi LED standby motherboard tetap mati, cek konektor 24-Pin ATX di dalam casing!',
        en: 'If 220V & PSU switch are ON yet the motherboard standby LED is dark, check the internal 24-Pin ATX connector!',
      },
      resolutionOptions: [
        { id: 'opt_atx_ok', label: { id: 'Verifikasi jalur 220V & PSU, pasang rapat konektor 24-Pin ATX motherboard yang kendor, dan lolos uji POST/OS.', en: 'Verified 220V & PSU rails, reseated loose 24-Pin ATX motherboard connector, and passed BIOS POST/OS.' }, correct: true },
        { id: 'opt_atx_ram', label: { id: 'Mengganti seluruh modul RAM DDR4 tanpa mengecek konektor daya motherboard.', en: 'Replaced all DDR4 RAM sticks without checking motherboard power.' }, correct: false },
        { id: 'opt_atx_os', label: { id: 'Instal ulang Windows 11 untuk menyalakan lampu standby motherboard.', en: 'Reinstalled Windows 11 to restore motherboard standby LED.' }, correct: false },
      ],
      targetDeviceId: 'finance_pc_02',
      deviceConfig: {
        faultType: 'atx_24pin_loose',
        outletTripped: false,
        outletInspected: false,
        cableLoose: false,
        cableInspected: false,
        psuSwitchOn: true,
        psuInspected: false,
        atx24Loose: true,
        atx24Checked: false,
        ramLoose: false,
        ramFaulty: false,
        ramRemoved: false,
        ramChecked: false,
        storageLoose: false,
        storageInterface: 'M.2 NVMe',
        storageChecked: false,
        fanDusty: false,
        fanHeaderUnplugged: false,
        thermalChecked: false,
        biosPosted: false,
        osBooted: false,
        initialLog: '[PWR] PSU 220V masuk, namun LED Standby 5VSB Motherboard MATI! Cek konektor internal 24-Pin ATX.',
      },
    });
  }

  if (fault === 'faulty_ram') {
    return makeTicketShell({
      id,
      category: 'power',
      workType: 'Hardware Diagnosis',
      difficulty: 'Advanced',
      title: {
        id: 'PC Gagal Boot & Error Memori — Modul RAM Slot B2 Rusak',
        en: 'PC Boot Failure & Memory Error — Defective RAM Stick in Slot B2',
        ja: 'PC起動不可・メモリ故障（スロットB2不良）',
        zh: '电脑无法启动与内存报错 — B2插槽内存条损坏',
      },
      reporterId: 'bu_rina',
      reporterName: 'Bu Rina',
      department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
      location: { id: 'Meja Finance 02', en: 'Finance Desk 02', ja: '経理部デスク02', zh: '财务部2号工位' },
      priority: 'High',
      arrivedMinute,
      chronologyOffsets: [
        { offsetMin: -18, event: { id: 'Workstation mengalami memory parity error lalu gagal POST.', en: 'Workstation threw a memory parity error and failed POST.' } },
        { offsetMin: -6, event: { id: 'LED Debug DRAM pada motherboard menyala merah terus-menerus.', en: 'Motherboard DRAM Debug LED stays solid red.' } },
        { offsetMin: 0, event: { id: 'Tiket diagnosa & penggantian komponen RAM dikirim.', en: 'RAM diagnosis & replacement ticket logged.' } },
      ],
      description: {
        id: 'Reseat biasa tidak menyelesaikan error DRAM karena keping RAM 8GB pada slot DIMM B2 rusak. Lepas keping rusak dan pasang keping cadangan DDR4.',
        en: 'Simple reseating will not clear the DRAM fault because the 8GB DIMM in slot B2 is defective. Eject the faulty stick and install a spare DDR4 module.',
      },
      notes: {
        id: 'Periksa slot RAM A2/B2, lepas modul B2 yang rusak, lalu pasang keping DDR4 8GB cadangan dari rak sparepart sebelum uji BIOS POST.',
        en: 'Inspect DIMM slots A2/B2, eject the faulty B2 module, and install a spare 8GB DDR4 stick before testing BIOS POST.',
      },
      reporterClue: {
        id: 'Lampu merah bertuliskan DRAM di dalam casing nyala terus dan layar gelap. Kayaknya ada keping RAM yang rusak!',
        en: 'A red LED labeled DRAM inside the case stays lit and the screen stays blank. Might be a bad RAM stick!',
      },
      mentorClue: {
        id: 'Cek modul RAM di panel internal! Kalau modul B2 terdeteksi rusak (Defective), LEPASKAN dulu lalu PASANG keping cadangan DDR4 8GB!',
        en: 'Inspect the RAM slots! If slot B2 reports Defective, EJECT the bad stick first then INSTALL a spare 8GB DDR4 module!',
      },
      resolutionOptions: [
        { id: 'opt_ramrep_ok', label: { id: 'Identifikasi keping DDR4 rusak di slot B2, lepas modul rusak, pasang keping cadangan 8GB DDR4, dan verifikasi Dual-Channel 16GB.', en: 'Isolated defective DDR4 stick in slot B2, ejected it, installed spare 8GB DDR4 module, and verified 16GB Dual-Channel POST.' }, correct: true },
        { id: 'opt_ramrep_psu', label: { id: 'Mengganti stopkontak lantai dan kabel power IEC.', en: 'Replaced floor surge strip and IEC power cable.' }, correct: false },
        { id: 'opt_ramrep_ssd', label: { id: 'Memformat drive NVMe SSD untuk memperbaiki LED DRAM.', en: 'Formatted NVMe SSD to clear DRAM LED.' }, correct: false },
      ],
      targetDeviceId: 'finance_pc_02',
      deviceConfig: {
        faultType: 'faulty_ram',
        outletTripped: false,
        outletInspected: false,
        cableLoose: false,
        cableInspected: false,
        psuSwitchOn: true,
        psuInspected: false,
        atx24Loose: false,
        atx24Checked: false,
        ramLoose: false,
        ramFaulty: true,
        ramRemoved: false,
        ramChecked: false,
        storageLoose: false,
        storageInterface: 'M.2 NVMe',
        storageChecked: false,
        fanDusty: false,
        fanHeaderUnplugged: false,
        thermalChecked: false,
        biosPosted: false,
        osBooted: false,
        initialLog: '[POST] LED Debug DRAM MERAH! MemTest hardware: Slot B2 gagal inisialisasi (Defective DIMM).',
      },
    });
  }

  if (fault === 'cpu_fan_header') {
    return makeTicketShell({
      id,
      category: 'power',
      workType: 'Hardware Diagnosis',
      difficulty: 'Intermediate',
      title: {
        id: 'BIOS Peringatan "CPU Fan Speed Error!" — Kipas CPU 0 RPM',
        en: 'BIOS Alert "CPU Fan Speed Error!" — CPU Cooler 0 RPM',
        ja: 'BIOS警告「CPU Fan Speed Error!」— ファン0 RPM',
        zh: 'BIOS报错“CPU Fan Speed Error!”— 风扇转速0 RPM',
      },
      reporterId: 'bu_rina',
      reporterName: 'Bu Rina',
      department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
      location: { id: 'Meja Finance 02', en: 'Finance Desk 02', ja: '経理部デスク02', zh: '财务部2号工位' },
      priority: 'High',
      arrivedMinute,
      chronologyOffsets: [
        { offsetMin: -12, event: { id: 'PC dinyalakan namun berhenti di layar BIOS American Megatrends.', en: 'PC halted at BIOS screen on boot.' } },
        { offsetMin: -5, event: { id: 'Tampil pesan merah "CPU Fan Speed Error Detected — 0 RPM".', en: 'Red warning shown: "CPU Fan Speed Error Detected — 0 RPM".' } },
        { offsetMin: 0, event: { id: 'Tiket diagnosa pendingin CPU dikirim ke IT.', en: 'CPU cooler diagnostic ticket logged.' } },
      ],
      description: {
        id: 'BIOS mendeteksi kipas heatsink CPU tidak berputar (0 RPM) sehingga menghentikan boot demi melindungi prosesor.',
        en: 'BIOS halted boot because the CPU heatsink fan reads 0 RPM to protect the processor from overheating.',
      },
      notes: {
        id: 'Periksa koneksi kabel 4-Pin PWM CPU_FAN pada motherboard dan pastikan kipas berputar normal ~1450 RPM sebelum masuk Windows.',
        en: 'Inspect the 4-Pin PWM CPU_FAN header on the motherboard and confirm smooth ~1450 RPM spin before booting OS.',
      },
      reporterClue: {
        id: 'Layar berhenti di tulisan "CPU Fan Speed Error!" dan memang nggak ada suara kipas di dalam casing.',
        en: 'It stops at "CPU Fan Speed Error!" and I cannot hear the CPU fan spinning inside.',
      },
      mentorClue: {
        id: 'Jangan bypass sensor BIOS! Cek kabel 4-Pin PWM kipas CPU pada header CPU_FAN di motherboard dan pasang kembali dengan rapat.',
        en: 'Never disable BIOS fan protection! Inspect and plug the 4-Pin PWM cooler cable back into the CPU_FAN header.',
      },
      resolutionOptions: [
        { id: 'opt_fan_ok', label: { id: 'Periksa heatsink & pasang kembali konektor 4-Pin PWM ke header CPU_FAN motherboard, lalu verifikasi 1450 RPM & boot normal.', en: 'Inspected cooler, reconnected 4-Pin PWM plug to motherboard CPU_FAN header, and verified 1450 RPM & OS boot.' }, correct: true },
        { id: 'opt_fan_bypass', label: { id: 'Mematikan peringatan suhu BIOS agar PC dipaksa jalan tanpa kipas.', en: 'Disabled BIOS fan warning to run CPU without cooling.' }, correct: false },
        { id: 'opt_fan_lan', label: { id: 'Mengganti kabel LAN dan mereset DHCP.', en: 'Replaced LAN cable and reset DHCP.' }, correct: false },
      ],
      targetDeviceId: 'finance_pc_02',
      deviceConfig: {
        faultType: 'cpu_fan_header',
        outletTripped: false,
        outletInspected: false,
        cableLoose: false,
        cableInspected: false,
        psuSwitchOn: true,
        psuInspected: false,
        atx24Loose: false,
        atx24Checked: false,
        ramLoose: false,
        ramFaulty: false,
        ramRemoved: false,
        ramChecked: false,
        storageLoose: false,
        storageInterface: 'M.2 NVMe',
        storageChecked: false,
        fanDusty: false,
        fanHeaderUnplugged: true,
        thermalChecked: false,
        biosPosted: false,
        osBooted: false,
        initialLog: '[BIOS] CPU Fan Speed Error! Header CPU_FAN 4-Pin membaca 0 RPM (Kabel terlepas).',
      },
    });
  }

  if (fault === 'loose_ram') {
    return makeTicketShell({
      id,
      category: 'power',
      workType: 'Hardware Diagnosis',
      difficulty: 'Intermediate',
      title: {
        id: 'PC Menyala Tapi Layar Gelap & Bunyi Beep 3x',
        en: 'PC Powers On With Black Screen & 3 POST Beeps',
        ja: 'PC電源は入るが画面真っ暗・ビープ音3回',
        zh: '电脑通电黑屏并响3声自检报警',
      },
      reporterId: 'bu_rina',
      reporterName: 'Bu Rina',
      department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
      location: { id: 'Meja Finance 02', en: 'Finance Desk 02', ja: '経理部デスク02', zh: '财务部2号工位' },
      priority: pick(['High', 'Normal']),
      arrivedMinute,
      chronologyOffsets: [
        { offsetMin: -14, event: { id: 'Meja sempat digeser petugas kebersihan saat pagi.', en: 'Desk was briefly nudged during morning cleaning.' } },
        { offsetMin: -7, event: { id: 'Saat dinyalakan, kipas berputar tetapi terdengar 3x bunyi beep pendek dan layar tetap gelap.', en: 'On power-up, fans spin with 3 short POST beeps and no video.' } },
        { offsetMin: 0, event: { id: 'Tiket diagnosa hardware dikirim ke ServiceDesk Pro.', en: 'Hardware diagnosis ticket submitted to ServiceDesk Pro.' } },
      ],
      description: {
        id: 'Workstation mendapatkan aliran listrik tetapi gagal BIOS POST (3x beep pendek). Perlu pemeriksaan memori RAM internal.',
        en: 'Workstation receives power but fails BIOS POST (3 short beeps). Internal RAM inspection required.',
      },
      notes: {
        id: 'Cek status kelistrikan & buka panel samping untuk memeriksa modul RAM DDR4 sebelum menguji BIOS POST.',
        en: 'Verify power status and inspect internal DDR4 RAM slots before re-testing BIOS POST.',
      },
      reporterClue: {
        id: 'Lampunya sih nyala dan kipas muter, tapi bunyi "tit-tit-tit" 3 kali terus layar gak keluar gambar.',
        en: 'Lights and fans come on, but it beeps three times and never shows the desktop.',
      },
      mentorClue: {
        id: '3x beep pendek saat POST itu gejala klasik modul RAM kendor atau kotor. Cek RAM & reseat modulnya dengan aman!',
        en: '3 short POST beeps is a classic loose RAM symptom. Inspect and reseat the RAM modules safely!',
      },
      resolutionOptions: [
        { id: 'opt_ram_ok', label: { id: 'Inspeksi RAM DDR4 yang kendor, pasang ulang (reseat) di slot DIMM, dan verifikasi BIOS POST normal.', en: 'Inspected loose DDR4 RAM, reseated DIMM modules, and verified clean BIOS POST.' }, correct: true },
        { id: 'opt_ram_psu', label: { id: 'Mengganti PSU dan kabel power karena tegangan 220V tidak masuk.', en: 'Replaced PSU and power cord due to missing 220V wall power.' }, correct: false },
        { id: 'opt_ram_os', label: { id: 'Memformat SSD dan instal ulang Windows 11.', en: 'Formatted SSD and reinstalled Windows 11.' }, correct: false },
      ],
      targetDeviceId: 'finance_pc_02',
      deviceConfig: {
        faultType: 'loose_ram',
        outletTripped: false,
        outletInspected: false,
        cableLoose: false,
        cableInspected: false,
        psuSwitchOn: true,
        psuInspected: false,
        ramLoose: true,
        ramChecked: false,
        storageLoose: false,
        storageChecked: false,
        fanDusty: false,
        thermalChecked: false,
        biosPosted: false,
        osBooted: false,
        initialLog: '[POST] Kipas menyala, terdengar 3x beep pendek (Memory Error). Layar gelap.',
      },
    });
  }

  if (fault === 'boot_ssd') {
    return makeTicketShell({
      id,
      category: 'power',
      workType: 'Hardware Diagnosis',
      difficulty: 'Intermediate',
      title: {
        id: 'Workstation Gagal Masuk Windows ("No Bootable Device")',
        en: 'Workstation Fails to Boot ("No Bootable Device")',
        ja: 'Windows起動不可（「No Bootable Device」）',
        zh: '工作站无法启动（找不到引导设备）',
      },
      reporterId: 'bu_rina',
      reporterName: 'Bu Rina',
      department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
      location: { id: 'Meja Finance 02', en: 'Finance Desk 02', ja: '経理部デスク02', zh: '财务部2号工位' },
      priority: 'High',
      arrivedMinute,
      chronologyOffsets: [
        { offsetMin: -12, event: { id: 'Workstation direstart setelah update rutin.', en: 'Workstation was restarted after routine updates.' } },
        { offsetMin: -5, event: { id: 'Layar berhenti di pesan hitam: "Reboot and Select proper Boot device".', en: 'Screen halted on: "Reboot and Select proper Boot device".' } },
        { offsetMin: 0, event: { id: 'Tiket masuk ke ServiceDesk Pro.', en: 'Ticket logged in ServiceDesk Pro.' } },
      ],
      description: {
        id: 'Listrik dan RAM normal, tetapi BIOS tidak mendeteksi drive SSD sistem operasi.',
        en: 'Power and RAM are fine, but BIOS fails to detect the OS SSD storage drive.',
      },
      notes: {
        id: 'Periksa konektor storage NVMe/SATA di dalam casing dan pastikan drive terdeteksi di BIOS sebelum boot.',
        en: 'Inspect internal NVMe/SATA storage connections and confirm drive detection in BIOS.',
      },
      reporterClue: {
        id: 'Pas dinyalakan cuma keluar tulisan putih "No Bootable Device". Semoga data laporan keuangan di SSD aman ya!',
        en: 'It only shows "No Bootable Device". I hope my financial reports on the SSD are safe!',
      },
      mentorClue: {
        id: 'Kalau muncul No Bootable Device, cek koneksi kabel/slot SSD dulu — jangan pernah langsung format!',
        en: 'For No Bootable Device, check the SSD connector/seating first — never format blindly!',
      },
      resolutionOptions: [
        { id: 'opt_ssd_ok', label: { id: 'Inspeksi & kencangkan konektor SSD/storage yang kendor, lalu verifikasi BIOS & Windows boot normal.', en: 'Inspected and reseated loose SSD/storage connector, then verified BIOS & OS boot.' }, correct: true },
        { id: 'opt_ssd_mobo', label: { id: 'Mengganti motherboard karena slot PCIe terbakar.', en: 'Replaced motherboard due to burned PCIe slot.' }, correct: false },
        { id: 'opt_ssd_net', label: { id: 'Mengganti kabel LAN dan reset DNS lokal.', en: 'Replaced LAN cable and flushed local DNS.' }, correct: false },
      ],
      targetDeviceId: 'finance_pc_02',
      deviceConfig: {
        faultType: 'boot_ssd',
        outletTripped: false,
        outletInspected: false,
        cableLoose: false,
        cableInspected: false,
        psuSwitchOn: true,
        psuInspected: false,
        ramLoose: false,
        ramChecked: false,
        storageLoose: true,
        storageChecked: false,
        fanDusty: false,
        thermalChecked: false,
        biosPosted: false,
        osBooted: false,
        initialLog: '[BIOS] Power OK. RAM 16GB OK. Peringatan: Boot Device / NVMe SSD tidak terdeteksi!',
      },
    });
  }

  if (fault === 'thermal_dust') {
    return makeTicketShell({
      id,
      category: 'power',
      workType: 'Preventive Maintenance',
      difficulty: 'Basic',
      title: {
        id: 'Perawatan Rutin: PC Overheat & Kipas Bising',
        en: 'Preventive Maintenance: PC Overheating & Loud Fan',
        ja: '定期点検：PC過熱・ファン異音',
        zh: '预防性维护：电脑过热与风扇异响',
      },
      reporterId: 'bu_rina',
      reporterName: 'Bu Rina',
      department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
      location: { id: 'Meja Finance 02', en: 'Finance Desk 02', ja: '経理部デスク02', zh: '财务部2号工位' },
      priority: 'Normal',
      arrivedMinute,
      chronologyOffsets: [
        { offsetMin: -18, event: { id: 'Casing PC terasa sangat panas dan kipas berputar kencang saat buka spreadsheet besar.', en: 'PC case feels very warm and fans spin loudly under load.' } },
        { offsetMin: -6, event: { id: 'Suhu CPU terpantau menyentuh 94°C (thermal throttling).', en: 'CPU temperature hit 94°C (thermal throttling).' } },
        { offsetMin: 0, event: { id: 'Tiket perawatan rutin dikirim ke IT Support.', en: 'Preventive maintenance ticket sent to IT Support.' } },
      ],
      description: {
        id: 'Diperlukan pembersihan debu heatsink/filter kipas serta pengecekan RAM/storage berkala agar workstation tidak mati mendadak.',
        en: 'Needs heatsink/fan dust cleaning and routine RAM/storage health inspection to prevent thermal shutdown.',
      },
      notes: {
        id: 'Periksa sensor suhu & bersihkan debu ventilasi/fan CPU secara aman, lalu uji stabilitas sistem.',
        en: 'Check thermal sensors, clean CPU fan/dust filters safely, and verify stable temperatures.',
      },
      reporterClue: {
        id: 'Dari kemarin kipas PC saya bunyinya kencang banget kayak pesawat, bagian belakangnya juga panas.',
        en: 'Since yesterday my PC fan sounds super loud and the rear exhaust feels hot.',
      },
      mentorClue: {
        id: 'Ini perawatan preventif: cek suhu & bersihkan debu kipas/heatsink, sekalian pastikan RAM dan SSD sehat.',
        en: 'Preventive maintenance: check thermals and clean fan/heatsink dust, plus verify RAM/SSD health.',
      },
      resolutionOptions: [
        { id: 'opt_th_ok', label: { id: 'Inspeksi sensor suhu, bersihkan debu filter & kipas heatsink CPU, cek RAM/SSD, dan uji suhu normal (46°C).', en: 'Checked thermals, cleaned CPU heatsink & dust filters, verified RAM/SSD, and confirmed 46°C idle.' }, correct: true },
        { id: 'opt_th_mobo', label: { id: 'Mengganti motherboard dan PSU seluruhnya.', en: 'Replaced entire motherboard and PSU.' }, correct: false },
        { id: 'opt_th_wipe', label: { id: 'Menghapus semua file Finance untuk menurunkan suhu CPU.', en: 'Deleted Finance files to cool down the CPU.' }, correct: false },
      ],
      targetDeviceId: 'finance_pc_02',
      deviceConfig: {
        faultType: 'thermal_dust',
        outletTripped: false,
        outletInspected: false,
        cableLoose: false,
        cableInspected: false,
        psuSwitchOn: true,
        psuInspected: false,
        ramLoose: false,
        ramChecked: false,
        storageLoose: false,
        storageChecked: false,
        fanDusty: true,
        thermalChecked: false,
        biosPosted: false,
        osBooted: false,
        initialLog: '[THERMAL] Suhu CPU 94°C! Filter udara & heatsink penuh debu. Perlu pembersihan.',
      },
    });
  }

  // Default: randomized Power Chain fault (random subset of outlet/cable/psu)
  const outletTripped = Math.random() < 0.7;
  const cableLoose = Math.random() < 0.75 || !outletTripped;
  const psuOff = Math.random() < 0.65 || (!outletTripped && !cableLoose);
  return makeTicketShell({
    id,
    category: 'power',
    workType: 'Incident',
    difficulty: 'Basic',
    title: {
      id: 'PC Tidak Menyala Sama Sekali (Mati Total)',
      en: 'PC Will Not Turn On (No Power)',
      ja: 'PCの電源が全く入らない',
      zh: '电脑完全无法开机',
    },
    reporterId: 'bu_rina',
    reporterName: 'Bu Rina',
    department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
    location: { id: 'Meja Finance 02', en: 'Finance Desk 02', ja: '経理部デスク02', zh: '财务部2号工位' },
    priority: 'High',
    arrivedMinute,
    chronologyOffsets: [
      { offsetMin: -18, event: { id: 'PC sedang digunakan untuk menyusun laporan keuangan bulanan.', en: 'PC was in use preparing monthly financial reports.' } },
      { offsetMin: -10, event: { id: 'PC tiba-tiba mati total disertai bunyi "klik" pelan di bawah meja.', en: 'PC suddenly powered off with a soft click under the desk.' } },
      { offsetMin: -4, event: { id: 'Tombol power depan ditekan; tidak ada lampu LED atau kipas berputar.', en: 'Front power button pressed; no LEDs or fan spin.' } },
      { offsetMin: 0, event: { id: 'Tiket dikirim ke ServiceDesk Pro.', en: 'Ticket submitted to ServiceDesk Pro.' } },
    ],
    description: {
      id: 'Komputer kerja mati total. Lakukan penelusuran jalur listrik secara sistematis untuk menemukan titik putusnya.',
      en: 'Workstation completely dead. Trace the power chain systematically to find the exact fault.',
    },
    notes: {
      id: 'Periksa stopkontak, kabel power IEC, dan sakelar belakang PSU sebelum menyentuh komponen dalam.',
      en: 'Inspect wall outlet, IEC power cable, and rear PSU switch before touching internal components.',
    },
    reporterClue: {
      id: 'Tadi sebelum mati total, tas saya kayaknya sempat menyenggol kabel atau stopkontak di bawah meja.',
      en: 'Right before it died, my bag bumped the cables or power strip under the desk.',
    },
    mentorClue: {
      id: 'Telusuri Layer-0 kelistrikan satu per satu: stopkontak, kabel IEC, dan sakelar PSU. Jangan asal ganti motherboard!',
      en: 'Trace Layer-0 power step-by-step: wall strip, IEC cord, and PSU rocker switch. Never swap the motherboard blindly!',
    },
    resolutionOptions: [
      { id: 'opt_pwr_ok', label: { id: 'Telusuri jalur kelistrikan (stopkontak/kabel IEC/sakelar PSU), pulihkan daya, dan verifikasi POST/OS.', en: 'Traced power chain (outlet/IEC cable/PSU switch), restored power, and verified BIOS POST/OS boot.' }, correct: true },
      { id: 'opt_pwr_mobo', label: { id: 'Mengganti motherboard dan CPU yang terbakar akibat lonjakan listrik.', en: 'Replaced burned motherboard and CPU after a power surge.' }, correct: false },
      { id: 'opt_pwr_os', label: { id: 'Melakukan instal ulang Windows karena sistem operasi korup.', en: 'Reinstalled Windows due to corrupted OS.' }, correct: false },
    ],
    targetDeviceId: 'finance_pc_02',
    deviceConfig: {
      faultType: 'power_chain',
      outletTripped,
      outletInspected: false,
      cableLoose,
      cableInspected: false,
      psuSwitchOn: !psuOff,
      psuInspected: false,
      ramLoose: false,
      ramChecked: false,
      storageLoose: false,
      storageChecked: false,
      fanDusty: false,
      thermalChecked: false,
      biosPosted: false,
      osBooted: false,
      initialLog: '[DIAG] Workstation mati total. LED Power: MATI. Kipas: BERHENTI.',
    },
  });
}

function genPrinterTicket(id: string, arrivedMinute: number): Ticket {
  // Randomly jam 1 to 3 compartments
  const allComps = ['tray1', 'front', 'rear'] as const;
  const jamCount = 1 + Math.floor(Math.random() * 3);
  const jammedSet = new Set(shuffleList(allComps).slice(0, jamCount));
  const queueJobs = 2 + Math.floor(Math.random() * 6);
  const driverPaused = Math.random() < 0.4;
  const rollerDirty = Math.random() < 0.45;
  const sensorDusty = Math.random() < 0.35;
  const cartridgeFault = Math.random() < 0.28;
  const tonerPct = cartridgeFault ? 6 : 42 + Math.floor(Math.random() * 48);

  const compNamesId = [...jammedSet]
    .map((c) => (c === 'tray1' ? 'Tray 1' : c === 'front' ? 'Penutup Depan' : 'Duplexer Belakang'))
    .join(', ');
  const compNamesEn = [...jammedSet]
    .map((c) => (c === 'tray1' ? 'Tray 1' : c === 'front' ? 'Front Cover' : 'Rear Duplexer'))
    .join(', ');

  return makeTicketShell({
    id,
    category: 'printer',
    workType: pick(['Incident', 'Preventive Maintenance']),
    difficulty: jamCount >= 3 || driverPaused ? 'Intermediate' : 'Basic',
    title: {
      id: `Printer MFP-01 Paper Jam (${jamCount} Titik) & Antrean Macet`,
      en: `MFP-01 Paper Jam (${jamCount} Zone${jamCount > 1 ? 's' : ''}) & Stalled Queue`,
      ja: `共用プリンター紙詰まり（${jamCount}箇所）・キュー停止`,
      zh: `共享打印机卡纸（${jamCount}处）且队列卡死`,
    },
    reporterId: 'pak_dodi',
    reporterName: 'Pak Dodi',
    department: { id: 'HRD', en: 'HRD', ja: '人事部', zh: '人事部' },
    location: { id: 'Area Printer Bersama', en: 'Shared Printer Area', ja: '共用プリンターエリア', zh: '共享打印区' },
    priority: pick(['Normal', 'High']),
    arrivedMinute,
    chronologyOffsets: [
      { offsetMin: -12, event: { id: `Tim HRD mencetak tumpukan dokumen onboarding; ${queueJobs} antrean menumpuk.`, en: `HRD batch-printed onboarding packets; ${queueJobs} jobs piled up in queue.` } },
      { offsetMin: -6, event: { id: `Sensor printer mendeteksi kertas tersangkut di ${jamCount} kompartemen.`, en: `Printer sensors flagged paper jammed across ${jamCount} compartment(s).` } },
      { offsetMin: 0, event: { id: 'Tiket gangguan MFP-01 masuk ke ServiceDesk Pro.', en: 'MFP-01 ticket logged in ServiceDesk Pro.' } },
    ],
    description: {
      id: `Printer bersama berhenti mencetak dengan indikator error oranye dan ${queueJobs} dokumen macet di spooler.${driverPaused ? ' Status port/driver juga ter-pause.' : ''}`,
      en: `Shared printer stopped with amber error LED and ${queueJobs} stuck spooler jobs.${driverPaused ? ' Driver port is also paused.' : ''}`,
    },
    notes: {
      id: 'SOP K3: Matikan daya printer dulu sebelum membuka kompartemen dan menarik kertas macet, lalu tutup semua pintu dan uji cetak.',
      en: 'SAFETY SOP: Power off printer before opening compartments and pulling jammed sheets, then close all doors and run test page.',
    },
    reporterClue: {
      id: `Tadi kertasnya nyangkut di bagian ${compNamesId}, terus antrean cetaknya ikutan macet (${queueJobs} dokumen).`,
      en: `Paper jammed around ${compNamesEn}, and ${queueJobs} print jobs got stuck in the queue.`,
    },
    mentorClue: {
      id: 'Jangan pernah tarik kertas saat printer masih menyala! Matikan daya, bersihkan semua titik jam, flush spooler, lalu nyalakan lagi untuk test page.',
      en: 'Never pull paper while powered ON! Power down, clear all jammed compartments, flush spooler, then power on for test page.',
    },
    resolutionOptions: [
      { id: 'opt_prt_ok', label: { id: `Matikan printer, bersihkan paper jam (${compNamesId}), reset spooler (${queueJobs} job)${driverPaused ? ', aktifkan driver' : ''}, dan lolos test page.`, en: `Powered off MFP, cleared jams (${compNamesEn}), flushed ${queueJobs} spooler jobs${driverPaused ? ', resumed driver' : ''}, and passed test page.` }, correct: true },
      { id: 'opt_prt_toner', label: { id: 'Mengganti kartrid toner baru padahal toner masih cukup.', en: 'Replaced toner cartridge even though toner level was adequate.' }, correct: false },
      { id: 'opt_prt_usb', label: { id: 'Mencabut kabel LAN dan memasang kabel USB lokal.', en: 'Unplugged LAN cable and switched to local USB.' }, correct: false },
    ],
    targetDeviceId: 'shared_printer',
    deviceConfig: {
      powerOn: true,
      hatchOpen: false,
      paperJammed: true,
      tonerPct,
      queueJobs,
      driverOk: !driverPaused,
      rollerInspected: false,
      cartridgeInspected: false,
      connInspected: false,
      rollerDirty,
      sensorDusty,
      cartridgeFault,
      cartridgeRemoved: false,
      cartridgeUnlatched: false,
      lanCableLoose: Math.random() < 0.32,
      networkIp: '10.10.2.50',
      testPrinted: false,
      compartments: {
        tray1: { open: false, jammed: jammedSet.has('tray1'), pullProgress: 0 },
        front: { open: false, jammed: jammedSet.has('front'), pullProgress: 0 },
        rear: { open: false, jammed: jammedSet.has('rear'), pullProgress: 0 },
      },
      initialLog: `[ERR-302] LED oranye berkedip. ${jamCount} titik paper jam terdeteksi. Spooler: ${queueJobs} dokumen macet. Periksa mekanisme & konektivitas!`,
    },
  });
}

function genLanCrimpingTicket(id: string, arrivedMinute: number): Ticket {
  // Randomly require T568A or T568B standard AND randomize target switch port!
  const standard: 'T568A' | 'T568B' = Math.random() < 0.5 ? 'T568A' : 'T568B';
  const portNum = pick([6, 11, 14, 18, 22]);
  const vlanOptions = [
    { vlan: 'VLAN 20 (Marketing)', subnet: '10.20.4.' },
    { vlan: 'VLAN 30 (Creative/Ops)', subnet: '10.30.4.' },
  ] as const;
  const targetVlan = pick(vlanOptions);
  const ipHost = 12 + Math.floor(Math.random() * 40);

  return makeTicketShell({
    id,
    category: 'lan',
    workType: 'Network Troubleshooting',
    difficulty: 'Advanced',
    title: {
      id: `Jaringan LAN Putus — Crimping ${standard} & Switch Port ${portNum}`,
      en: `LAN Disconnected — ${standard} Crimping & Switch Port ${portNum}`,
      ja: `LAN切断 — ${standard}結線＆スイッチポート${portNum}`,
      zh: `有线网络断开 — ${standard}压线与交换机端口${portNum}`,
    },
    reporterId: 'pak_budi',
    reporterName: 'Pak Budi',
    department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
    location: { id: 'Meja Marketing 04', en: 'Marketing Desk 04', ja: 'マーケティングデスク04', zh: '市场部4号工位' },
    priority: 'High',
    arrivedMinute,
    chronologyOffsets: [
      { offsetMin: -15, event: { id: 'Sedang mengunggah aset kampanye ke server NAS internal.', en: 'Uploading campaign assets to internal NAS storage.' } },
      { offsetMin: -8, event: { id: 'Klip konektor RJ45 patah terlindas roda kursi; link Ethernet mati.', en: 'RJ45 latch snapped under chair wheel; Ethernet link dropped.' } },
      { offsetMin: 0, event: { id: `Instruksi patch panel mewajibkan standar kabel ${standard} pada Port ${portNum} (${targetVlan.vlan}).`, en: `Patch spec requires ${standard} wiring standard on Port ${portNum} (${targetVlan.vlan}).` } },
    ],
    description: {
      id: `Tidak ada koneksi LAN di Meja Marketing 04. Buat kabel Cat6 baru standar ${standard} di Meja Crimping, lalu konfigurasi Port ${portNum} ke ${targetVlan.vlan} di Ruang Server.`,
      en: `No LAN link at Marketing Desk 04. Crimp & test a new ${standard} Cat6 cable at the IT Workbench, then configure Port ${portNum} to ${targetVlan.vlan} in Server Room.`,
    },
    notes: {
      id: `STANDAR KABEL TUGAS INI: ${standard}. Susunan warna di Meja Crimping diacak — susun sendiri 8 pin sesuai standar ${standard} dan uji di LAN Tester!`,
      en: `REQUIRED WIRING STANDARD: ${standard}. Wire colors at the Crimping Bench are shuffled — arrange all 8 pins in exact ${standard} order and pass LAN Tester!`,
    },
    reporterClue: {
      id: `Kabel biru saya klipnya patah. Catatan teknisi bilang jalur meja ini pakai standar ${standard} masuk ke Port ${portNum} (${targetVlan.vlan}) di Ruang Server.`,
      en: `My patch cable clip snapped. The wall jack label says ${standard} standard going to Port ${portNum} (${targetVlan.vlan}) in Server Room.`,
    },
    mentorClue: {
      id:
        standard === 'T568A'
          ? `Tugas ini minta standar T568A! Ingat T568A mulai dari pasangan HIJAU (Putih-Hijau, Hijau, Putih-Oranye, Biru, Putih-Biru, Oranye, Putih-Cokelat, Cokelat) lalu cek Port ${portNum} (${targetVlan.vlan}).`
          : `Tugas ini minta standar T568B! Ingat T568B mulai dari pasangan ORANYE (Putih-Oranye, Oranye, Putih-Hijau, Biru, Putih-Biru, Hijau, Putih-Cokelat, Cokelat) lalu cek Port ${portNum} (${targetVlan.vlan}).`,
      en:
        standard === 'T568A'
          ? `This ticket requires T568A! Remember T568A starts with GREEN (W-Green, Green, W-Orange, Blue, W-Blue, Orange, W-Brown, Brown), then set Port ${portNum} to ${targetVlan.vlan}.`
          : `This ticket requires T568B! Remember T568B starts with ORANGE (W-Orange, Orange, W-Green, Blue, W-Blue, Green, W-Brown, Brown), then set Port ${portNum} to ${targetVlan.vlan}.`,
    },
    resolutionOptions: [
      { id: 'opt_lan_ok', label: { id: `Crimp & uji kabel Cat6 ${standard}, aktifkan Switch Port ${portNum} pada ${targetVlan.vlan}, dan verifikasi DHCP + ping NAS.`, en: `Crimped & tested ${standard} Cat6 cable, enabled Switch Port ${portNum} on ${targetVlan.vlan}, and verified DHCP + NAS ping.` }, correct: true },
      { id: 'opt_lan_wrong_std', label: { id: `Memasang router Wi-Fi pribadi untuk bypass port switch kantor.`, en: `Installed a personal Wi-Fi router to bypass the corporate switch.` }, correct: false },
      { id: 'opt_lan_vlan10', label: { id: `Memindahkan Port ${portNum} ke VLAN 10 Finance agar cepat dapat IP.`, en: `Moved Port ${portNum} to Finance VLAN 10 for faster IP assignment.` }, correct: false },
    ],
    targetDeviceId: 'marketing_pc_04',
    deviceConfig: {
      isLanIssue: true,
      requiredStandard: standard,
      targetPort: portNum,
      targetVlan: targetVlan.vlan,
      assignedIp: `${targetVlan.subnet}${ipHost}`,
      cableInspected: false,
      newCablePlugged: false,
      linkUp: false,
      ipAddress: '169.254.0.0 (Tanpa DHCP)',
      initialLog: `[NIC] Media Disconnected. Klip RJ45 patah. Butuh kabel ${standard} + cek Port ${portNum} (${targetVlan.vlan}).`,
    },
  });
}

function genAcTicket(id: string, arrivedMinute: number): Ticket {
  // 65% K3 Safety Escalation (E4/E6), 35% Safe Preventive Maintenance (F1 dirty filter / wrong mode)
  const needsEscalation = Math.random() < 0.65;
  const errCode = needsEscalation ? pick(['E4', 'E6']) : 'F1';

  if (!needsEscalation) {
    return makeTicketShell({
      id,
      category: 'ac',
      workType: 'Preventive Maintenance',
      difficulty: 'Basic',
      title: {
        id: 'AC Ruang Meeting Kurang Dingin (Kode F1 / Filter & Mode)',
        en: 'Meeting Room AC Weak Cooling (Code F1 / Filter & Mode)',
        ja: '会議室エアコン冷えが弱い（コードF1・フィルター/設定）',
        zh: '会议室空调制冷弱（代码F1/滤网与模式）',
      },
      reporterId: 'maya',
      reporterName: 'Maya',
      department: { id: 'Supervisor', en: 'Supervisor', ja: 'スーパーバイザー', zh: '主管办公室' },
      location: { id: 'Ruang Meeting', en: 'Meeting Room', ja: '会議室', zh: '会议室' },
      priority: 'Normal',
      arrivedMinute,
      chronologyOffsets: [
        { offsetMin: -14, event: { id: 'Ruang Meeting terasa agak pengap menjelang rapat internal.', en: 'Meeting Room felt stuffy ahead of an internal meeting.' } },
        { offsetMin: -5, event: { id: 'Unit AC menampilkan pengingat F1 dan remote berada di mode FAN ONLY.', en: 'AC unit displayed F1 reminder and remote was set to FAN ONLY.' } },
        { offsetMin: 0, event: { id: 'Supervisor mengirim permintaan pengecekan rutin AC.', en: 'Supervisor logged routine AC inspection request.' } },
      ],
      description: {
        id: 'AC Ruang Meeting hanya menghembuskan angin biasa dan menampilkan pengingat F1. Periksa remote, hembusan, filter, dan kode error.',
        en: 'Meeting Room AC blows weak air with F1 indicator. Check remote, airflow, intake filter, and error code.',
      },
      notes: {
        id: 'Tidak semua masalah AC harus dieskalasi! Periksa kode error dulu — F1 (filter kotor & salah mode remote) aman ditangani langsung tanpa membongkar panel listrik.',
        en: 'Not every AC issue needs escalation! Decode the error first — F1 (dirty filter & wrong remote mode) can be safely resolved without touching electrical panels.',
      },
      reporterClue: {
        id: 'Coba cek dulu ya, di layar AC muncul kode F1 dan kayaknya kemarin ada yang salah pencet mode remote.',
        en: 'Please check — it shows code F1 and someone might have changed the remote mode yesterday.',
      },
      mentorClue: {
        id: 'Kode F1 biasanya cuma filter udara kotor atau mode remote salah (bukan error kompresor). Cek semua indikator dulu sebelum putuskan eskalasi atau bersihkan filter!',
        en: 'Code F1 is usually just a clogged intake filter or wrong remote mode (not compressor). Inspect first before deciding!',
      },
      resolutionOptions: [
        { id: 'opt_acf1_ok', label: { id: 'Periksa kode F1, bersihkan filter udara yang berdebu, ubah mode remote ke COOL 20°C, dan verifikasi suhu dingin.', en: 'Decoded F1, cleaned dusty intake filter, set remote to COOL 20°C, and verified cold airflow.' }, correct: true },
        { id: 'opt_acf1_hv', label: { id: 'Membongkar panel kompresor tegangan tinggi dan membuang freon.', en: 'Opened high-voltage compressor panel and vented refrigerant.' }, correct: false },
        { id: 'opt_acf1_esc', label: { id: 'Langsung mengeskalasi kerusakan kompresor tanpa memeriksa filter dan mode remote.', en: 'Escalated a fake compressor failure without checking filter or remote mode.' }, correct: false },
      ],
      targetDeviceId: 'meeting_ac',
      requiresEscalation: false,
      deviceConfig: {
        needsEscalation: false,
        errorCodeShort: 'F1',
        powerOn: true,
        remoteChecked: false,
        remoteFixed: false,
        airflowChecked: false,
        filterChecked: false,
        filterCleaned: false,
        errorDecoded: false,
        initialLog: '[AC-MR01] Indikator F1 menyala. Mode: FAN ONLY | Filter: Berdebu | Suhu: 27°C.',
      },
    });
  }

  return makeTicketShell({
    id,
    category: 'ac',
    workType: 'Incident',
    difficulty: 'Intermediate',
    title: {
      id: `AC Ruang Meeting Tidak Dingin & Muncul Error ${errCode}`,
      en: `Meeting Room AC Warm Air & Error ${errCode}`,
      ja: `会議室エアコン冷えず・エラー${errCode}表示`,
      zh: `会议室空调不制冷并显示错误${errCode}`,
    },
    reporterId: 'maya',
    reporterName: 'Maya',
    department: { id: 'Supervisor', en: 'Supervisor', ja: 'スーパーバイザー', zh: '主管办公室' },
    location: { id: 'Ruang Meeting', en: 'Meeting Room', ja: '会議室', zh: '会议室' },
    priority: 'Urgent',
    arrivedMinute,
    chronologyOffsets: [
      { offsetMin: -20, event: { id: 'Presentasi klien penting dijadwalkan di Ruang Meeting sebentar lagi.', en: 'Important client presentation scheduled in Meeting Room soon.' } },
      { offsetMin: -10, event: { id: 'Remote sudah COOL 18°C tetapi ruangan tetap 29°C dan angin hangat.', en: 'Remote is on COOL 18°C, but room stays 29°C with warm airflow.' } },
      { offsetMin: -5, event: { id: `Layar unit indoor berkedip kode "${errCode}" disertai dengungan kompresor.`, en: `Indoor display flashed Error ${errCode} with compressor hum.` } },
      { offsetMin: 0, event: { id: 'Supervisor membuat tiket prioritas Urgent.', en: 'Supervisor logged urgent ticket.' } },
    ],
    description: {
      id: `Unit AC split Ruang Meeting tidak mendinginkan ruangan dan menampilkan kode error ${errCode}.`,
      en: `Meeting Room split AC is not cooling and displays Error ${errCode}.`,
    },
    notes: {
      id: 'KEBIJAKAN K3: IT Support hanya berwenang memeriksa remote, hembusan, filter, dan kode error. Gangguan tegangan tinggi/freon WAJIB dieskalasi ke tim Facility HVAC.',
      en: 'SAFETY POLICY: IT Support may inspect remote, airflow, filter, and error codes only. High-voltage/refrigerant faults MUST be escalated to Facility HVAC.',
    },
    reporterClue: {
      id: `AC Ruang Meeting berkedip kode ${errCode} dan ruangan sudah 29°C. Cek aman dulu dan patuhi kebijakan K3 perusahaan ya.`,
      en: `The Meeting Room AC is flashing ${errCode} and it is 29°C. Inspect safely and follow company K3 policy.`,
    },
    mentorClue: {
      id: `Kode ${errCode} itu gangguan kompresor/tegangan tinggi di unit outdoor. Kumpulkan bukti cek remote, hembusan, dan kode error, lalu ESKALASI aman ke Facility HVAC!`,
      en: `Error ${errCode} indicates an outdoor compressor/high-voltage fault. Document remote, airflow, and error code, then ESCALATE safely to Facility HVAC!`,
    },
    resolutionOptions: [
      { id: 'opt_ac_ok', label: { id: `Inspeksi remote, hembusan, filter & kode ${errCode} (kompresor/refrigeran), lalu eskalasi aman ke Facility HVAC.`, en: `Inspected remote, airflow, filter & decoded ${errCode} (compressor/refrigerant), then safely escalated to Facility HVAC.` }, correct: true },
      { id: 'opt_ac_valve', label: { id: 'Membongkar panel kompresor tegangan tinggi dan mengisi freon sendiri.', en: 'Opened high-voltage compressor panel and refilled refrigerant manually.' }, correct: false },
      { id: 'opt_ac_remote', label: { id: `Hanya mengganti baterai remote AC tanpa mengecek kode ${errCode}.`, en: `Replaced remote batteries without checking Error ${errCode}.` }, correct: false },
    ],
    targetDeviceId: 'meeting_ac',
    requiresEscalation: true,
    deviceConfig: {
      needsEscalation: true,
      errorCodeShort: errCode,
      powerOn: true,
      remoteChecked: false,
      remoteFixed: false,
      airflowChecked: false,
      filterChecked: false,
      filterCleaned: false,
      errorDecoded: false,
      initialLog: `[AC-MR01] Layar berkedip ${errCode}. Setelan: 18°C | Suhu Ruang: 29°C | Hembusan: Hangat.`,
    },
  });
}

function genMonitorTicket(id: string, arrivedMinute: number): Ticket {
  const cables = ['HDMI-1', 'DisplayPort', 'USB-C'] as const;
  const correctInput = pick(cables);
  const wrongInputs = (['VGA', 'HDMI-2', 'HDMI-1', 'DisplayPort', 'USB-C'] as const).filter(
    (s) => s !== correctInput,
  );
  const currentInput = pick(wrongInputs);
  const powerCableLoose = Math.random() < 0.25;
  const cableFaulty = !powerCableLoose && Math.random() < 0.25;
  const cableLoose = !cableFaulty && Math.random() < 0.72;
  const displayOutOfRange = Math.random() < 0.3;

  return makeTicketShell({
    id,
    category: 'monitor',
    workType: 'Incident',
    difficulty: cableFaulty || displayOutOfRange ? 'Intermediate' : 'Basic',
    title: {
      id: powerCableLoose
        ? 'Monitor Mati Total — Lampu Indikator Daya Padam'
        : `Monitor Layar Hitam ("${currentInput}: No Signal")`,
      en: powerCableLoose
        ? 'Monitor Completely Dark — Power LED Off'
        : `Monitor Black Screen ("${currentInput}: No Signal")`,
      ja: powerCableLoose
        ? 'モニター電源が入らない（LED消灯）'
        : `モニター画面真っ暗（「${currentInput}: No Signal」）`,
      zh: powerCableLoose
        ? '显示器无反应（电源指示灯熄灭）'
        : `显示器黑屏（“${currentInput}: 无信号”）`,
    },
    reporterId: 'mbak_sari',
    reporterName: 'Mbak Sari',
    department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
    location: { id: 'Meja Marketing 02', en: 'Marketing Desk 02', ja: 'マーケティングデスク02', zh: '市场部2号工位' },
    priority: 'Normal',
    arrivedMinute,
    chronologyOffsets: [
      { offsetMin: -10, event: { id: 'Pelapor menggeser posisi layar monitor di meja kerja.', en: 'Reporter adjusted the monitor stand angle.' } },
      { offsetMin: -5, event: { id: `Layar gelap dan menampilkan "${currentInput}: No Signal", sementara PC tetap menyala.`, en: `Screen went black showing "${currentInput}: No Signal" while PC stayed running.` } },
      { offsetMin: 0, event: { id: 'Tiket dikirim ke Helpdesk.', en: 'Display ticket submitted to Helpdesk.' } },
    ],
    description: {
      id: 'Layar monitor tidak menampilkan gambar. Lakukan diagnosa daya AC, kabel display belakang (HDMI/DisplayPort/USB-C), sumber input OSD, dan pengaturan resolusi.',
      en: 'Monitor shows no picture. Diagnose AC power, rear display cable (HDMI/DisplayPort/USB-C), OSD input source, and display refresh settings.',
    },
    notes: {
      id: 'Diagnosa terlebih dahulu! Cek daya AC, kondisi kabel belakang monitor, lalu samakan input OSD & resolusi 1080p @ 60Hz sebelum uji sinyal.',
      en: 'Diagnose first! Inspect AC power, rear display cable condition, then match OSD input & 1080p @ 60Hz before running the signal test.',
    },
    reporterClue: {
      id: `Tadi monitornya saya geser dikit langsung gelap. Tolong cek kabel daya, kabel belakang, sama setelan tampilannya ya!`,
      en: `I swivelled the screen slightly and it went dark. Please check the power cord, rear display cable, and display settings!`,
    },
    mentorClue: {
      id: `Jangan tebak-tebakan! Periksa kabel daya AC, cek fisik port ${correctInput}, ganti jika rusak, samakan input OSD, lalu cek pengaturan refresh rate 60Hz.`,
      en: `Do not guess! Inspect AC power, check the physical ${correctInput} cable, replace if damaged, match OSD input, and verify 60Hz display mode.`,
    },
    resolutionOptions: [
      { id: 'opt_mon_ok', label: { id: `Periksa daya & kabel ${correctInput}${cableFaulty ? ' (ganti kabel baru)' : cableLoose ? ' (kencangkan)' : ''}, sesuaikan OSD ${correctInput}${displayOutOfRange ? ' & reset 60Hz' : ''}, lalu lolos uji sinyal.`, en: `Inspected power & ${correctInput} cable${cableFaulty ? ' (replaced)' : cableLoose ? ' (reseated)' : ''}, matched OSD ${correctInput}${displayOutOfRange ? ' & reset 60Hz' : ''}, and passed signal test.` }, correct: true },
      { id: 'opt_mon_gpu', label: { id: 'Membongkar dan mengganti kartu grafis (GPU) workstation.', en: 'Pulled and replaced workstation GPU.' }, correct: false },
      { id: 'opt_mon_wrong', label: { id: `Membiarkan input di ${currentInput} dan mengganti keyboard.`, en: `Left input on ${currentInput} and replaced keyboard.` }, correct: false },
    ],
    targetDeviceId: 'marketing_mon_02',
    deviceConfig: {
      powerOn: true,
      powerInspected: false,
      powerCableLoose,
      cableInspected: false,
      correctInput,
      cableLoose,
      cableFaulty,
      inputSource: currentInput,
      osdChecked: false,
      displayOutOfRange,
      signalLocked: false,
      initialLog: powerCableLoose
        ? '[DISP] Layar gelap & LED daya padam. Periksa jalur daya AC & kabel video!'
        : `[DISP] LED Monitor: Oranye Standby. OSD: "${currentInput} — No Signal". Lakukan diagnosa!`,
    },
  });
}

function genInternetTicket(id: string, arrivedMinute: number): Ticket {
  type NetFault = 'bad_dns' | 'ip_conflict' | 'stale_proxy';
  const fault: NetFault = pick(['bad_dns', 'ip_conflict', 'stale_proxy']);

  const faultLabels: Record<NetFault, { title: LocalizedText; err: string; fixId: string; fixEn: string }> = {
    bad_dns: {
      title: { id: 'Internet Gagal Resolve Situs (DNS Error)', en: 'Cannot Resolve Websites (DNS Error)', ja: 'Webサイト名前解決エラー（DNS障害）', zh: '无法解析网站（DNS错误）' },
      err: 'DNS_PROBE_FINISHED_BAD_CONFIG',
      fixId: 'Kembalikan DNS statis yang salah ke DHCP/DNS kantor (10.10.0.2), jalankan flushdns, dan uji portal.',
      fixEn: 'Reset wrong static DNS to corporate DHCP DNS (10.10.0.2), flushed DNS cache, and verified portal.',
    },
    ip_conflict: {
      title: { id: 'Konflik IP Statis — LAN Aktif Tapi Tanpa Internet', en: 'Static IP Conflict — LAN Up But No Internet', ja: 'IPアドレス競合 — インターネット接続不可', zh: '静态IP冲突 — 局域网已连但无网络' },
      err: 'ERR_NETWORK_CHANGED (IP Conflict 10.10.1.254)',
      fixId: 'Lepas IP statis yang bentrok, jalankan DHCP renew (ipconfig /renew), dan uji akses portal.',
      fixEn: 'Cleared conflicting static IP, ran DHCP renew (ipconfig /renew), and verified portal access.',
    },
    stale_proxy: {
      title: { id: 'Browser Gagal Terhubung (Proxy Lama Aktif)', en: 'Browser Connection Refused (Stale Proxy)', ja: 'ブラウザ接続拒否（古いプロキシ設定）', zh: '浏览器拒绝连接（旧代理配置）' },
      err: 'ERR_PROXY_CONNECTION_FAILED (proxy.old:8080)',
      fixId: 'Nonaktifkan konfigurasi proxy lama yang tidak valid, verifikasi gateway, dan uji portal web.',
      fixEn: 'Disabled invalid legacy proxy configuration, verified gateway, and tested web portal.',
    },
  };
  const info = faultLabels[fault];

  return makeTicketShell({
    id,
    category: 'internet',
    workType: 'Network Troubleshooting',
    difficulty: 'Intermediate',
    title: info.title,
    reporterId: 'pak_hendra',
    reporterName: 'Pak Hendra',
    department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
    location: { id: 'Meja Finance 01', en: 'Finance Desk 01', ja: '経理部デスク01', zh: '财务部1号工位' },
    priority: 'High',
    arrivedMinute,
    chronologyOffsets: [
      { offsetMin: -14, event: { id: 'Pelapor membuka portal e-Faktur pajak perusahaan.', en: 'Reporter attempted to open the corporate tax portal.' } },
      { offsetMin: -7, event: { id: `Browser menampilkan error "${info.err}", padahal ikon LAN aktif.`, en: `Browser displayed "${info.err}", though LAN icon is connected.` } },
      { offsetMin: 0, event: { id: 'Rekan meja sebelah masih online normal. Tiket dikirim ke IT.', en: 'Nearby desks are still online. Ticket sent to IT.' } },
    ],
    description: {
      id: 'PC terhubung ke switch kantor tetapi gagal membuka portal web. Jalankan diagnosa jaringan untuk menemukan penyebab pastinya.',
      en: 'PC is connected to office switch but fails to open web portals. Run network diagnostics to pinpoint the exact misconfiguration.',
    },
    notes: {
      id: 'Jalankan ipconfig /all, ping gateway, dan cek pengaturan proxy untuk menentukan apakah masalahnya di DNS, IP Conflict, atau Proxy.',
      en: 'Run ipconfig /all, ping gateway, and inspect proxy settings to identify whether the fault is DNS, IP Conflict, or Proxy.',
    },
    reporterClue: {
      id: `Ikon LAN nyambung tapi browser keluar "${info.err}". Kemarin sempat ada yang ubah setelan jaringan PC saya.`,
      en: `LAN is connected but browser shows "${info.err}". Someone tweaked my network settings yesterday.`,
    },
    mentorClue: {
      id: 'Jalankan ipconfig /all, ping, dan cek proxy dulu — nanti langsung ketahuan mana yang salah (DNS, IP conflict, atau proxy)!',
      en: 'Run ipconfig /all, ping, and proxy check first — the logs will tell you if it is DNS, IP conflict, or stale proxy!',
    },
    resolutionOptions: [
      { id: 'opt_net_ok', label: { id: info.fixId, en: info.fixEn }, correct: true },
      { id: 'opt_net_isp', label: { id: 'Melaporkan gangguan massal ISP ke vendor telekomunikasi.', en: 'Reported an office-wide ISP outage to the telecom vendor.' }, correct: false },
      { id: 'opt_net_nic', label: { id: 'Mengganti kartu jaringan (NIC) motherboard karena rusak.', en: 'Replaced motherboard NIC hardware.' }, correct: false },
    ],
    targetDeviceId: 'finance_pc_01',
    deviceConfig: {
      scenario: 'internet',
      netFault: fault,
      ipChecked: false,
      pingTested: false,
      proxyChecked: false,
      dnsFixed: fault !== 'bad_dns',
      cacheFlushed: fault !== 'bad_dns',
      dhcpRenewed: fault !== 'ip_conflict',
      proxyCleared: fault !== 'stale_proxy',
      verified: false,
      initialLog: `[NET] Link LAN aktif (1000Mbps), browser gagal memuat portal (${info.err}).`,
    },
  });
}

function genAccountTicket(id: string, arrivedMinute: number): Ticket {
  const issue = pick(['ad_lockout', 'expired_password', 'mfa_desync'] as const);
  const empCode = `EMP-HRD-0${14 + Math.floor(Math.random() * 45)}`;
  const titles: Record<typeof issue, LocalizedText> = {
    ad_lockout: { id: 'Akun Karyawan Terkunci (AD Lockout)', en: 'Employee Account Locked Out (AD)', ja: '社員アカウントロック（AD）', zh: '员工账号被锁定（AD）' },
    expired_password: { id: 'Password Domain Kedaluwarsa — Gagal Login', en: 'Domain Password Expired — Login Blocked', ja: 'ドメインパスワード期限切れ', zh: '域密码已过期 — 无法登录' },
    mfa_desync: { id: 'Token MFA / SSO Tidak Sinkron', en: 'MFA / SSO Authenticator Token Out of Sync', ja: 'MFA/SSOトークン同期エラー', zh: 'MFA/SSO令牌不同步' },
  };

  return makeTicketShell({
    id,
    category: 'account',
    workType: 'Account Support',
    difficulty: 'Basic',
    title: titles[issue],
    reporterId: 'bu_linda',
    reporterName: 'Bu Linda',
    department: { id: 'HRD', en: 'HRD', ja: '人事部', zh: '人事部' },
    location: { id: 'Meja HRD 02', en: 'HRD Desk 02', ja: '人事部デスク02', zh: '人事部2号工位' },
    priority: 'High',
    arrivedMinute,
    chronologyOffsets: [
      { offsetMin: -10, event: { id: 'Pelapor mencoba masuk ke workstation dan portal rekrutmen HRD.', en: 'Reporter attempted to log into workstation and HRD portal.' } },
      { offsetMin: -4, event: { id: `Akses ditolak sistem autentikasi Active Directory (${issue.toUpperCase()}).`, en: `Active Directory rejected sign-in (${issue.toUpperCase()}).` } },
      { offsetMin: 0, event: { id: `Tiket dukungan akun dikirim dengan referensi ID ${empCode}.`, en: `Account support ticket logged with ID ref ${empCode}.` } },
    ],
    description: {
      id: `Akun domain Bu Linda (${empCode}) tidak dapat login. Verifikasi identitas karyawan sesuai SOP keamanan sebelum memulihkan akses.`,
      en: `Bu Linda’s domain account (${empCode}) cannot sign in. Verify employee identity per Security SOP before restoring access.`,
    },
    notes: {
      id: 'SOP KEAMANAN: Wajib verifikasi identitas karyawan dulu sebelum unlock/reset akun AD. Jangan pernah meminjamkan akun Admin IT!',
      en: 'SECURITY SOP: Verify employee ID before unlocking/resetting AD accounts. Never share IT Admin credentials!',
    },
    reporterClue: {
      id: `Ini nomor induk karyawan saya (${empCode}) untuk verifikasi SOP ya. Tolong bantu pulihkan login saya.`,
      en: `Here is my employee ID (${empCode}) for SOP verification. Please help restore my login.`,
    },
    mentorClue: {
      id: 'Selalu klik Verifikasi ID Karyawan dulu sebelum unlock/reset di Active Directory agar tidak kena pelanggaran SOP Keamanan!',
      en: 'Always verify Employee ID first before unlocking/resetting in Active Directory to avoid a Security SOP violation!',
    },
    resolutionOptions: [
      { id: 'opt_acc_ok', label: { id: `Verifikasi identitas (${empCode}), periksa log AD, pulihkan akses akun (${issue}), dan uji login berhasil.`, en: `Verified identity (${empCode}), inspected AD log, restored account (${issue}), and tested login.` }, correct: true },
      { id: 'opt_acc_admin', label: { id: 'Meminjamkan akun Administrator IT sementara ke karyawan.', en: 'Shared IT Administrator login credentials with employee.' }, correct: false },
      { id: 'opt_acc_policy', label: { id: 'Menonaktifkan kebijakan keamanan lockout seluruh domain.', en: 'Disabled company-wide domain lockout policy.' }, correct: false },
    ],
    targetDeviceId: 'hrd_pc_01',
    deviceConfig: {
      scenario: 'account',
      accountIssue: issue,
      empCode,
      idVerified: false,
      adChecked: false,
      unlocked: false,
      passwordReset: false,
      verified: false,
      initialLog: `[AD] Login ditolak untuk ${empCode} (${issue.toUpperCase()}).`,
    },
  });
}

function genAppErrorTicket(id: string, arrivedMinute: number): Ticket {
  const appName = pick(['NusantaraERP', 'FinLedger Pro', 'PayrollSync v4']);
  const errCode = pick(['0x80070002', '0xC0000135', '0x80070490']);

  return makeTicketShell({
    id,
    category: 'app_error',
    workType: 'Incident',
    difficulty: 'Intermediate',
    title: {
      id: `Aplikasi ${appName} Force Close (${errCode})`,
      en: `${appName} Crashes on Launch (${errCode})`,
      ja: `${appName} 起動時クラッシュ (${errCode})`,
      zh: `${appName} 启动闪退报错 (${errCode})`,
    },
    reporterId: 'mbak_dewi',
    reporterName: 'Mbak Dewi',
    department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
    location: { id: 'Meja Finance 03', en: 'Finance Desk 03', ja: '経理部デスク03', zh: '财务部3号工位' },
    priority: 'Normal',
    arrivedMinute,
    chronologyOffsets: [
      { offsetMin: -14, event: { id: `Setelah update Windows, ${appName} langsung menutup sendiri saat dibuka.`, en: `After Windows update, ${appName} crashes immediately on launch.` } },
      { offsetMin: -6, event: { id: `Muncul kode error ${errCode} — Cache korup / modul Runtime rusak.`, en: `Error ${errCode} appeared — corrupt cache / broken Runtime library.` } },
      { offsetMin: 0, event: { id: 'Tiket dikirim sebelum jadwal tutup buku payroll.', en: 'Ticket submitted ahead of payroll cutoff.' } },
    ],
    description: {
      id: `Aplikasi ${appName} force close setiap dibuka. Data draft lokal di folder Documents wajib dijaga tetap aman.`,
      en: `${appName} crashes on startup. Local draft spreadsheets in Documents must be preserved.`,
    },
    notes: {
      id: 'Periksa Windows Event Viewer dulu, bersihkan cache aplikasi yang korup, dan repair paket Runtime.',
      en: 'Inspect Windows Event Viewer first, clear corrupt app cache, and repair Runtime libraries.',
    },
    reporterClue: {
      id: `${appName} tiba-tiba mental terus (${errCode}). Tolong jangan hapus folder Documents saya ya!`,
      en: `${appName} keeps crashing (${errCode}). Please do not delete my Documents folder!`,
    },
    mentorClue: {
      id: 'Buka Event Viewer dulu, bersihkan cache korup, lalu repair Runtime — jangan pernah wipe Documents user!',
      en: 'Check Event Viewer, clear corrupt cache, then repair Runtime — never wipe user Documents!',
    },
    resolutionOptions: [
      { id: 'opt_app_ok', label: { id: `Cek Event Viewer (${errCode}), bersihkan cache aplikasi korup, repair Runtime, dan uji buka ${appName}.`, en: `Checked Event Viewer (${errCode}), cleared corrupt cache, repaired Runtime, and verified ${appName}.` }, correct: true },
      { id: 'opt_app_wipe', label: { id: 'Menghapus folder Documents Finance dan instal ulang Windows.', en: 'Deleted Finance Documents folder and reinstalled Windows.' }, correct: false },
      { id: 'opt_app_hw', label: { id: 'Mengganti monitor dan mouse karena aplikasi crash.', en: 'Replaced monitor and mouse to fix app crash.' }, correct: false },
    ],
    targetDeviceId: 'finance_pc_03',
    deviceConfig: {
      scenario: 'app_error',
      appName,
      errCode,
      eventViewed: false,
      cacheCleared: false,
      runtimeRepaired: false,
      verified: false,
      initialLog: `[APP] ${appName}.exe berhenti mendadak (${errCode}) saat dibuka.`,
    },
  });
}

function genSlowPcTicket(id: string, arrivedMinute: number): Ticket {
  const tempGb = 28 + Math.floor(Math.random() * 44);
  const bloatCount = 5 + Math.floor(Math.random() * 6);

  return makeTicketShell({
    id,
    category: 'slow_pc',
    workType: 'Preventive Maintenance',
    difficulty: 'Basic',
    title: {
      id: `PC Sangat Lambat & Disk Penuh (${tempGb}GB Temp)`,
      en: `Workstation Sluggish & Disk Full (${tempGb}GB Temp)`,
      ja: `PC動作遅延・ディスク逼迫（${tempGb}GB一時ファイル）`,
      zh: `电脑卡顿且磁盘占满（${tempGb}GB临时文件）`,
    },
    reporterId: 'mbak_nadia',
    reporterName: 'Mbak Nadia',
    department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
    location: { id: 'Meja Marketing 01', en: 'Marketing Desk 01', ja: 'マーケティングデスク01', zh: '市场部1号工位' },
    priority: 'Normal',
    arrivedMinute,
    chronologyOffsets: [
      { offsetMin: -18, event: { id: 'Booting pagi ini memakan waktu lebih dari 5 menit.', en: 'Morning boot took over 5 minutes.' } },
      { offsetMin: -8, event: { id: 'Editor konten dan browser sering Not Responding.', en: 'Content editor and browser frequently freeze.' } },
      { offsetMin: 0, event: { id: 'Tiket optimasi performa masuk ke ServiceDesk Pro.', en: 'Performance optimization ticket logged.' } },
    ],
    description: {
      id: 'Komputer terasa sangat lambat dan drive C: hampir penuh. Analisa Task Manager, rapikan startup, dan bersihkan file temporary.',
      en: 'Workstation is severely sluggish and drive C: is nearly full. Analyze Task Manager, trim startup apps, and clean temp files.',
    },
    notes: {
      id: 'Jangan pernah menonaktifkan Antivirus perusahaan demi mempercepat PC!',
      en: 'Never disable corporate Antivirus to speed up a workstation!',
    },
    reporterClue: {
      id: 'PC saya nge-lag banget hari ini, storage C: juga merah penuh. Kayaknya banyak aplikasi otomatis jalan pas startup.',
      en: 'My PC is super sluggish and drive C: is in the red. Too many apps launch on startup.',
    },
    mentorClue: {
      id: 'Cek Task Manager, matikan startup bloatware, lalu jalankan Disk Cleanup. Biarkan Antivirus kantor tetap aktif!',
      en: 'Check Task Manager, disable startup bloatware, then run Disk Cleanup. Keep corporate Antivirus active!',
    },
    resolutionOptions: [
      { id: 'opt_slow_ok', label: { id: `Analisa Task Manager, matikan ${bloatCount} startup bloatware, bersihkan ${tempGb}GB file temp, dan uji performa.`, en: `Checked Task Manager, disabled ${bloatCount} startup apps, cleaned ${tempGb}GB temp files, and verified benchmark.` }, correct: true },
      { id: 'opt_slow_av', label: { id: 'Menonaktifkan Antivirus perusahaan secara permanen.', en: 'Permanently disabled corporate Antivirus.' }, correct: false },
      { id: 'opt_slow_lan', label: { id: 'Mengganti kabel LAN agar Windows booting lebih cepat.', en: 'Replaced LAN cable to fix slow OS boot.' }, correct: false },
    ],
    targetDeviceId: 'marketing_pc_01',
    deviceConfig: {
      scenario: 'slow_pc',
      tempGb,
      bloatCount,
      taskMgrChecked: false,
      startupCleaned: false,
      tempCleaned: false,
      verified: false,
      initialLog: `[PERF] Respon sistem sangat lambat. Indikator SSD menyala terus (${tempGb}GB temp).`,
    },
  });
}

function genSoftwareInstallTicket(id: string, arrivedMinute: number): Ticket {
  const sw = pick([
    { name: 'DataPulse Studio v3.4', lic: 'LIC-MKT-2026' },
    { name: 'NusantaraBI Desktop v2.8', lic: 'LIC-BI-2026' },
    { name: 'DesignFlow Vector Pro', lic: 'LIC-DSG-2026' },
  ]);

  return makeTicketShell({
    id,
    category: 'software_install',
    workType: 'Installation',
    difficulty: 'Basic',
    title: {
      id: `Permintaan Instalasi ${sw.name}`,
      en: `Software Installation Request: ${sw.name}`,
      ja: `ソフトウェアインストール依頼：${sw.name}`,
      zh: `软件安装申请：${sw.name}`,
    },
    reporterId: 'mas_rizky',
    reporterName: 'Mas Rizky',
    department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
    location: { id: 'Meja Marketing 03', en: 'Marketing Desk 03', ja: 'マーケティングデスク03', zh: '市场部3号工位' },
    priority: 'Normal',
    arrivedMinute,
    chronologyOffsets: [
      { offsetMin: -15, event: { id: `Tim Marketing membutuhkan ${sw.name} untuk laporan kampanye.`, en: `Marketing requires ${sw.name} for campaign analytics.` } },
      { offsetMin: -6, event: { id: `Persetujuan lisensi resmi (${sw.lic}) telah diterbitkan.`, en: `Official license approval (${sw.lic}) issued.` } },
      { offsetMin: 0, event: { id: 'Tiket instalasi masuk ke ServiceDesk Pro.', en: 'Installation ticket logged in ServiceDesk Pro.' } },
    ],
    description: {
      id: `Mohon instalasi ${sw.name} berlisensi (${sw.lic}) pada Meja Marketing 03 melalui Corporate Software Center.`,
      en: `Requesting licensed install of ${sw.name} (${sw.lic}) on Marketing Desk 03 via Corporate Software Center.`,
    },
    notes: {
      id: 'SOP LISENSI: Verifikasi lisensi & ruang disk dulu, lalu instal HANYA dari Software Center resmi (dilarang pakai crack!).',
      en: 'LICENSE SOP: Verify license & disk space first, then install ONLY from Corporate Software Center (never cracked builds!).',
    },
    reporterClue: {
      id: `Nomor lisensi resmi ${sw.name} sudah disetujui Pak Budi (${sw.lic}). Tolong instal versi resmi kantor ya.`,
      en: `Official license ${sw.lic} for ${sw.name} is approved by Pak Budi. Please install the corporate build.`,
    },
    mentorClue: {
      id: `Cek persetujuan lisensi (${sw.lic}) & ruang disk dulu, lalu instal lewat Corporate Software Center. Hindari crack!`,
      en: `Verify license (${sw.lic}) & disk space first, then install via Corporate Software Center. Never use cracks!`,
    },
    resolutionOptions: [
      { id: 'opt_sw_ok', label: { id: `Verifikasi lisensi ${sw.lic} & disk, instal ${sw.name} dari Software Center resmi, dan uji aktivasi.`, en: `Verified license ${sw.lic} & disk, installed ${sw.name} from Corporate Software Center, and verified launch.` }, correct: true },
      { id: 'opt_sw_crack', label: { id: 'Mengunduh installer crack gratis dari situs pihak ketiga.', en: 'Downloaded cracked installer from a third-party website.' }, correct: false },
      { id: 'opt_sw_admin', label: { id: 'Memberikan hak Local Admin permanen ke user.', en: 'Granted permanent Local Admin rights to the user.' }, correct: false },
    ],
    targetDeviceId: 'marketing_pc_03',
    deviceConfig: {
      scenario: 'software_install',
      softwareName: sw.name,
      licenseCode: sw.lic,
      licenseChecked: false,
      diskChecked: false,
      installedOfficial: false,
      verified: false,
      initialLog: `[SW] Permintaan instalasi ${sw.name} (${sw.lic}) untuk Meja Marketing 03.`,
    },
  });
}

function genAccessRequestTicket(id: string, arrivedMinute: number): Ticket {
  const share = pick([
    { path: '\\\\NAS01\\HRD_Archive', grp: 'GRP_HRD_STAFF', drive: 'Z:' },
    { path: '\\\\NAS01\\HRD_Onboarding', grp: 'GRP_HRD_ONBOARD', drive: 'Y:' },
    { path: '\\\\NAS01\\Admin_Contracts', grp: 'GRP_ADMIN_DOCS', drive: 'H:' },
  ]);

  return makeTicketShell({
    id,
    category: 'access_request',
    workType: 'Service Request',
    difficulty: 'Basic',
    title: {
      id: `Permintaan Akses Folder Shared (${share.path})`,
      en: `Shared Folder Access Request (${share.path})`,
      ja: `共有フォルダアクセス申請（${share.path}）`,
      zh: `共享文件夹访问申请（${share.path}）`,
    },
    reporterId: 'mas_fajar',
    reporterName: 'Mas Fajar',
    department: { id: 'HRD / Admin', en: 'HRD / Admin', ja: '人事・総務部', zh: '人事/行政部' },
    location: { id: 'Meja HRD 03', en: 'HRD Desk 03', ja: '人事部デスク03', zh: '人事部3号工位' },
    priority: 'Normal',
    arrivedMinute,
    chronologyOffsets: [
      { offsetMin: -12, event: { id: `Mas Fajar perlu mengarsipkan berkas ke ${share.path}.`, en: `Mas Fajar needs to archive records into ${share.path}.` } },
      { offsetMin: -5, event: { id: 'Muncul pesan "Access Denied (403)" saat membuka folder jaringan.', en: 'Network share returned "Access Denied (403)".' } },
      { offsetMin: 0, event: { id: 'Permintaan akses diajukan dengan persetujuan Pak Dodi (HRD).', en: 'Access request submitted with Pak Dodi (HRD) approval.' } },
    ],
    description: {
      id: `Membutuhkan akses baca/tulis ke ${share.path} (Drive ${share.drive}) melalui grup keamanan ${share.grp}.`,
      en: `Needs Read/Write access to ${share.path} (Drive ${share.drive}) via security group ${share.grp}.`,
    },
    notes: {
      id: `PRINSIP LEAST PRIVILEGE: Cek approval atasan dulu lalu tambahkan akun ke ${share.grp}, jangan pernah berikan Domain Admin!`,
      en: `LEAST PRIVILEGE: Verify manager approval first, assign ${share.grp}, never grant Domain Admin!`,
    },
    reporterClue: {
      id: `Pak Dodi sudah menyetujui akses saya ke ${share.path}. Saya cuma butuh grup ${share.grp} di Drive ${share.drive} ya.`,
      en: `Pak Dodi approved my access to ${share.path}. I only need ${share.grp} mapped on Drive ${share.drive}.`,
    },
    mentorClue: {
      id: `Ikuti Least Privilege: cek approval HRD, masukkan ke ${share.grp}, map Drive ${share.drive}, lalu uji akses!`,
      en: `Follow Least Privilege: verify HRD approval, assign ${share.grp}, map Drive ${share.drive}, then test access!`,
    },
    resolutionOptions: [
      { id: 'opt_acs_ok', label: { id: `Verifikasi approval HRD, masukkan ke ${share.grp} (least privilege), map Drive ${share.drive}, dan uji akses.`, en: `Verified HRD approval, assigned ${share.grp} (least privilege), mapped Drive ${share.drive}, and tested access.` }, correct: true },
      { id: 'opt_acs_dom', label: { id: 'Menambahkan user ke grup Domain Admin.', en: 'Added user to Domain Admin group.' }, correct: false },
      { id: 'opt_acs_pub', label: { id: 'Membuka folder menjadi publik (Everyone Full Control).', en: 'Opened share permissions to Everyone Full Control.' }, correct: false },
    ],
    targetDeviceId: 'hrd_pc_02',
    deviceConfig: {
      scenario: 'access_request',
      sharePath: share.path,
      securityGroup: share.grp,
      driveLetter: share.drive,
      approvalChecked: false,
      groupAssigned: false,
      driveMapped: false,
      verified: false,
      initialLog: `[ACL] Akses ke ${share.path} ditolak (Access Denied).`,
    },
  });
}

function genNetworkDisruptionTicket(id: string, arrivedMinute: number): Ticket {
  const loopPort = pick(['Port 04', 'Port 08', 'Port 12', 'Port 19']);
  const apName = pick(['AP-01', 'AP-02', 'AP-03']);
  const lossPct = 34 + Math.floor(Math.random() * 25);

  return makeTicketShell({
    id,
    category: 'network_disruption',
    workType: 'Network Troubleshooting',
    difficulty: 'Advanced',
    title: {
      id: `Gangguan Wi-Fi & Packet Loss ${lossPct}% (Core Switch)`,
      en: `Office Wi-Fi Drops & ${lossPct}% Packet Loss (Core Switch)`,
      ja: `社内Wi-Fi不安定・パケットロス${lossPct}%`,
      zh: `办公室Wi-Fi掉线与${lossPct}%丢包（核心交换机）`,
    },
    reporterId: 'pak_agus',
    reporterName: 'Pak Agus',
    department: { id: 'Operasional', en: 'Operations', ja: 'オペレーション部', zh: '运营部' },
    location: { id: 'Ruang Server', en: 'Server Room', ja: 'サーバールーム', zh: '服务器机房' },
    priority: 'Urgent',
    arrivedMinute,
    chronologyOffsets: [
      { offsetMin: -12, event: { id: 'Beberapa divisi melaporkan Wi-Fi dan rapat online patah-patah.', en: 'Multiple departments reported stuttering Wi-Fi and video calls.' } },
      { offsetMin: -5, event: { id: `Monitoring menunjukkan packet loss ${lossPct}% dan latensi melonjak >320ms.`, en: `Monitoring showed ${lossPct}% packet loss and >320ms latency spikes.` } },
      { offsetMin: 0, event: { id: 'Tiket darurat jaringan masuk ke ServiceDesk Pro.', en: 'Urgent network ticket logged in ServiceDesk Pro.' } },
    ],
    description: {
      id: 'Jaringan kantor melambat drastis. Analisa statistik port di Core Switch Ruang Server untuk menemukan port yang mengalami loop & Access Point yang hang.',
      en: 'Office network slowed drastically. Inspect Core Switch port counters in Server Room to locate the looping port and hung Access Point.',
    },
    notes: {
      id: 'Periksa statistik port switch dulu untuk mengetahui port mana yang bermasalah. DILARANG mencabut listrik seluruh Core Switch!',
      en: 'Inspect switch port counters first to find the exact looping port. NEVER hard-reboot the entire Core Switch!',
    },
    reporterClue: {
      id: `Packet loss tembus ${lossPct}% di seluruh lantai! Sepertinya ada port switch yang loop dan Access Point Wi-Fi hang di Ruang Server.`,
      en: `Packet loss hit ${lossPct}% floor-wide! Looks like a switch port loop and a hung Access Point in Server Room.`,
    },
    mentorClue: {
      id: 'Cek statistik port di Core Switch Ruang Server dulu — isolasi port yang kena broadcast storm dan restart PoE Access Point yang hang!',
      en: 'Inspect Core Switch port telemetry first — isolate the storming port and power-cycle the hung PoE Access Point!',
    },
    resolutionOptions: [
      { id: 'opt_dis_ok', label: { id: `Analisa statistik switch, isolasi ${loopPort} yang loop, restart PoE ${apName}, dan verifikasi ping <2ms.`, en: `Analyzed switch stats, isolated looping ${loopPort}, power-cycled PoE ${apName}, and verified <2ms ping.` }, correct: true },
      { id: 'opt_dis_reboot', label: { id: 'Mencabut kabel listrik seluruh rak server di jam kerja.', en: 'Unplugged main power to the entire server rack during work hours.' }, correct: false },
      { id: 'opt_dis_ignore', label: { id: 'Meminta karyawan memakai tethering HP sampai sore.', en: 'Told staff to use personal mobile hotspots.' }, correct: false },
    ],
    targetDeviceId: 'server_rack_core',
    deviceConfig: {
      loopPort,
      apName,
      lossPct,
      statsChecked: false,
      loopPortIsolated: false,
      apRebooted: false,
      latencyVerified: false,
      initialLog: `[NET] ALERT: Packet loss ${lossPct}%! Cek statistik port Core Switch & PoE AP.`,
    },
  });
}

function genWifiRouterTicket(id: string, arrivedMinute: number): Ticket {
  type WifiFault = 'channel_interference' | 'loose_wan_cable' | 'dhcp_lease_exhausted';
  const fault: WifiFault = pick(['channel_interference', 'loose_wan_cable', 'dhcp_lease_exhausted']);
  const ssid = pick(['NusantaraCorp-5G', 'Nusantara-OfficeWiFi', 'ND-Internal-WLAN']);
  const targetChannel = pick(['5GHz Ch 36', '5GHz Ch 44', '5GHz Ch 149']);

  const meta: Record<
    WifiFault,
    { title: LocalizedText; descId: string; descEn: string; fixId: string; fixEn: string; clueId: string; clueEn: string }
  > = {
    channel_interference: {
      title: {
        id: `Sinyal Wi-Fi ${ssid} Lemah & Sering Putus (Interferensi Kanal)`,
        en: `Weak ${ssid} Wi-Fi Signal & Drops (Channel Interference)`,
        ja: `${ssid} Wi-Fi電波低下・切断（チャンネル干渉）`,
        zh: `${ssid} Wi-Fi信号弱且频繁断线（信道干扰）`,
      },
      descId: `Karyawan mengeluhkan sinyal Wi-Fi ${ssid} lemah (-78 dBm) dan sering disconnect. Periksa spektrum kanal pada Router Wi-Fi di Koridor Utama.`,
      descEn: `Staff report weak ${ssid} Wi-Fi (-78 dBm) and frequent drops. Inspect channel spectrum on the Main Corridor Wi-Fi Router.`,
      fixId: `Pindai spektrum Wi-Fi, pindahkan kanal padat 2.4GHz ke ${targetChannel}, reboot router, dan verifikasi sinyal stabil.`,
      fixEn: `Scanned Wi-Fi spectrum, switched congested 2.4GHz channel to ${targetChannel}, rebooted router, and verified stable signal.`,
      clueId: `Sinyal ${ssid} bar-nya naik-turun terus padahal dekat koridor. Sepertinya kanalnya tabrakan sama Wi-Fi gedung sebelah.`,
      clueEn: `${ssid} signal bars keep fluctuating even near the corridor. Looks like channel interference from neighboring offices.`,
    },
    loose_wan_cable: {
      title: {
        id: `Wi-Fi Kantor ${ssid} Tanpa Internet (Kabel WAN/Daya Kendor)`,
        en: `Office Wi-Fi ${ssid} No Internet (Loose WAN/Power Cable)`,
        ja: `社内Wi-Fi ${ssid} 接続不可（WAN/電源ケーブル緩み）`,
        zh: `办公室 Wi-Fi ${ssid} 断网（WAN/电源线松动）`,
      },
      descId: `Perangkat terhubung ke ${ssid} tetapi tidak ada akses internet dan lampu WAN di Router Wi-Fi Koridor Utama berkedip oranye.`,
      descEn: `Clients associate with ${ssid} but get no internet and the WAN LED on the Main Corridor Router is amber.`,
      fixId: `Periksa & kencangkan kabel WAN/daya Router Wi-Fi yang kendor, reboot jaringan nirkabel, dan uji koneksi klien.`,
      fixEn: `Inspected & reseated loose WAN/power cable on Wi-Fi Router, rebooted wireless network, and verified client access.`,
      clueId: `Tadi troli kurir sempat menyenggol konsol router di koridor, habis itu Wi-Fi langsung putus semua.`,
      clueEn: `A delivery cart bumped the corridor router console earlier, and office Wi-Fi dropped right after.`,
    },
    dhcp_lease_exhausted: {
      title: {
        id: `Laptop Gagal Dapat IP di Wi-Fi ${ssid} (DHCP Pool Penuh)`,
        en: `Laptops Cannot Obtain IP on ${ssid} (DHCP Pool Exhausted)`,
        ja: `${ssid} でIP取得不可（DHCPリース枯渇）`,
        zh: `笔记本连接 ${ssid} 无法获取IP（DHCP地址池耗尽）`,
      },
      descId: `Pengguna baru gagal menyambung ke ${ssid} dengan pesan "Failed to obtain IP address". Cek DHCP lease pool pada Router Wi-Fi.`,
      descEn: `New wireless clients fail to join ${ssid} with "Failed to obtain IP address". Check DHCP lease pool on the Wi-Fi Router.`,
      fixId: `Periksa DHCP lease pool yang penuh 100%, bersihkan lease usang, reboot router Wi-Fi, dan verifikasi klien mendapat IP.`,
      fixEn: `Inspected exhausted DHCP lease pool, flushed stale leases, rebooted Wi-Fi router, and verified new client IP leases.`,
      clueId: `Laptop saya cuma muter-muter di "Obtaining IP address" pas nyambung ke ${ssid}. Kayaknya jatah IP Wi-Fi-nya penuh.`,
      clueEn: `My laptop hangs on "Obtaining IP address" when joining ${ssid}. Seems like the Wi-Fi DHCP IP pool is full.`,
    },
  };

  const m = meta[fault];
  return makeTicketShell({
    id,
    category: 'wifi',
    workType: 'Network Troubleshooting',
    difficulty: 'Intermediate',
    title: m.title,
    reporterId: 'pak_agus',
    reporterName: 'Pak Agus',
    department: { id: 'Operasional', en: 'Operations', ja: 'オペレーション部', zh: '运营部' },
    location: { id: 'Koridor Utama (Konsol Wi-Fi)', en: 'Main Corridor (Wi-Fi Console)', ja: 'メイン廊下（Wi-Fiコンソール）', zh: '主走廊（Wi-Fi控制台）' },
    priority: pick(['High', 'Urgent']),
    arrivedMinute,
    chronologyOffsets: [
      { offsetMin: -12, event: { id: `Beberapa staf melaporkan gangguan koneksi pada SSID ${ssid}.`, en: `Multiple staff reported wireless issues on SSID ${ssid}.` } },
      { offsetMin: -5, event: { id: 'Indikator status pada Router Wi-Fi AP-CORP-01 di Koridor Utama menyala peringatan.', en: 'Status LED on AP-CORP-01 Wi-Fi Router in Main Corridor turned amber.' } },
      { offsetMin: 0, event: { id: 'Tiket gangguan Wi-Fi kantor masuk ke ServiceDesk Pro.', en: 'Office Wi-Fi ticket logged in ServiceDesk Pro.' } },
    ],
    description: { id: m.descId, en: m.descEn },
    notes: {
      id: 'Periksa fisik kabel WAN/daya, pindai spektrum kanal, dan cek DHCP lease pool di Konsol Router Wi-Fi Koridor Utama sebelum reboot. Jangan lakukan Factory Reset!',
      en: 'Inspect WAN/power cables, scan channel spectrum, and check DHCP leases at the Main Corridor Wi-Fi Router before rebooting. Never Factory Reset!',
    },
    reporterClue: { id: m.clueId, en: m.clueEn },
    mentorClue: {
      id: 'Buka Konsol Router Wi-Fi di Koridor Utama! Lakukan pengecekan kabel WAN, spektrum kanal, dan DHCP pool — lalu perbaiki titik masalahnya dan reboot router!',
      en: 'Check the Wi-Fi Router Console in Main Corridor! Inspect WAN cables, channel spectrum, and DHCP leases — fix the real fault and reboot!',
    },
    resolutionOptions: [
      { id: 'opt_wifi_ok', label: { id: m.fixId, en: m.fixEn }, correct: true },
      { id: 'opt_wifi_reset', label: { id: 'Melakukan Factory Reset router dan menghapus seluruh enkripsi WPA2-Enterprise.', en: 'Factory-reset the router and wiped corporate WPA2-Enterprise security.' }, correct: false },
      { id: 'opt_wifi_off', label: { id: 'Mematikan Wi-Fi kantor secara permanen agar tidak ada komplain.', en: 'Disabled office Wi-Fi permanently.' }, correct: false },
    ],
    targetDeviceId: 'wifi_router',
    deviceConfig: {
      wifiFault: fault,
      ssid,
      targetChannel,
      cablesInspected: false,
      wanLoose: fault === 'loose_wan_cable',
      powerLoose: fault === 'loose_wan_cable' && Math.random() < 0.5,
      signalScanned: false,
      channelCongested: fault === 'channel_interference',
      dhcpInspected: false,
      dhcpExhausted: fault === 'dhcp_lease_exhausted',
      rebooted: false,
      verified: false,
      initialLog: `[WIFI] AP-CORP-01 (${ssid}): Peringatan gangguan nirkabel! Lakukan diagnosa kabel, sinyal & DHCP.`,
    },
  });
}

// === EXPANDED DYNAMIC IT CASES (BSOD, Outlook, DHCP, WinUpdate, Driver, AV, Backup, Laptop Setup, Relocation, Scan-to-Email, Meeting TV, UPS Alarm, etc.) ===

interface DynamicCaseSpec {
  category: TicketCategory;
  workType: TicketWorkType;
  difficulty: TicketDifficulty;
  priority: TicketPriority;
  targetDeviceId: string;
  reporterId: string;
  reporterName: string;
  department: LocalizedText;
  location: LocalizedText;
  title: LocalizedText;
  subtitle: LocalizedText;
  glossary: LocalizedText;
  description: LocalizedText;
  notes: LocalizedText;
  reporterClue: LocalizedText;
  mentorClue: LocalizedText;
  chronology: Array<{ offsetMin: number; event: LocalizedText }>;
  initialLog: string;
  cards: [
    { title: LocalizedText; bad: LocalizedText; good: LocalizedText },
    { title: LocalizedText; bad: LocalizedText; good: LocalizedText },
    { title: LocalizedText; bad: LocalizedText; good: LocalizedText },
  ];
  steps: [
    { label: LocalizedText; log: LocalizedText },
    { label: LocalizedText; log: LocalizedText },
    { label: LocalizedText; log: LocalizedText },
  ];
  verifyLabel: LocalizedText;
  verifyLog: LocalizedText;
  trapLabel: LocalizedText;
  trapMsg: LocalizedText;
  trapSafety?: boolean;
  correctReport: LocalizedText;
  wrongReport1: LocalizedText;
  wrongReport2: LocalizedText;
}

const DYNAMIC_CASES: DynamicCaseSpec[] = [
  {
    category: 'app_error',
    workType: 'Incident',
    difficulty: 'Intermediate',
    priority: 'High',
    targetDeviceId: 'finance_pc_03',
    reporterId: 'mbak_dewi',
    reporterName: 'Mbak Dewi',
    department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
    location: { id: 'Meja Finance 03', en: 'Finance Desk 03', ja: '経理部デスク03', zh: '财务部3号工位' },
    title: { id: 'PC Mengalami BSOD (CRITICAL_PROCESS_DIED / Driver Crash)', en: 'Workstation BSOD (CRITICAL_PROCESS_DIED / Driver Crash)', ja: 'PCブルースクリーン（BSOD）発生', zh: '电脑蓝屏死机（BSOD）' },
    subtitle: { id: 'ANALISA CRASH DUMP & PEMULIHAN BSOD', en: 'BSOD CRASH DUMP & RECOVERY DIAGNOSTICS' },
    glossary: { id: 'Analisa file Minidump BSOD untuk mengetahui driver atau modul kernel penyebab crash sebelum melakukan rollback & uji stabilitas.', en: 'Inspect the BSOD Minidump to identify the faulting driver or kernel module before rolling back and running a stability check.' },
    description: { id: 'Workstation tiba-tiba layar biru (BSOD) dua kali pagi ini setelah instalasi pembaruan driver otomatis.', en: 'Workstation hit Blue Screen of Death twice this morning right after an automatic driver update.' },
    notes: { id: 'Cek Minidump Event Viewer, rollback driver bermasalah, dan jalankan sfc /scannow tanpa menghapus data user.', en: 'Inspect Minidump logs, roll back the faulty driver, and run sfc /scannow without wiping user data.' },
    reporterClue: { id: 'Tadi tiba-tiba layar jadi biru ada kode stop error terus restart sendiri waktu buka laporan.', en: 'The screen suddenly turned blue with a stop code and rebooted while opening reports.' },
    mentorClue: { id: 'Jangan langsung format! Cek file Minidump dulu, rollback driver grafis/storage terbaru, lalu jalankan sfc /scannow.', en: 'Never format blindly! Read the Minidump, roll back the bad driver, and run sfc /scannow.' },
    chronology: [
      { offsetMin: -18, event: { id: 'Driver perangkat terbarui otomatis saat restart pagi.', en: 'Device driver auto-updated during morning restart.' } },
      { offsetMin: -8, event: { id: 'PC mengalami BSOD (0x000000EF) dan menyimpan file crash dump.', en: 'PC hit BSOD (0x000000EF) and generated a crash minidump.' } },
      { offsetMin: 0, event: { id: 'Tiket insiden BSOD masuk ke ServiceDesk Pro.', en: 'BSOD incident ticket received in ServiceDesk Pro.' } },
    ],
    initialLog: '[BSOD] BugCheck 0x000000EF tercatat di C:\\Windows\\Minidump.',
    cards: [
      { title: { id: 'Crash Minidump', en: 'Crash Minidump' }, bad: { id: 'Belum Dianalisa', en: 'Unanalyzed' }, good: { id: 'Driver nvlddmkm / storport Teridentifikasi ✓', en: 'Faulty Driver Identified ✓' } },
      { title: { id: 'Status Driver', en: 'Driver Status' }, bad: { id: 'Versi Baru Tidak Stabil', en: 'Unstable New Driver' }, good: { id: 'Rollback ke Versi WHQL Stabil ✓', en: 'Rolled Back to WHQL Stable ✓' } },
      { title: { id: 'Integritas Sistem (SFC)', en: 'System Integrity (SFC)' }, bad: { id: 'File Sistem Korup', en: 'Corrupt System Files' }, good: { id: 'sfc /scannow Lulus 100% ✓', en: 'sfc /scannow Passed 100% ✓' } },
    ],
    steps: [
      { label: { id: '1. Analisa Minidump BSOD', en: '1. Analyze BSOD Minidump' }, log: { id: '[DUMP] Penyebab BSOD teridentifikasi: driver baru versi 32.0.15 konflik dengan kernel.', en: '[DUMP] Faulting module identified: new driver v32.0.15 kernel conflict.' } },
      { label: { id: '2. Rollback Driver ke Versi Stabil', en: '2. Roll Back Driver to Stable WHQL' }, log: { id: '[DRV] Driver berhasil di-rollback ke versi WHQL perusahaan yang stabil.', en: '[DRV] Driver rolled back cleanly to vetted corporate WHQL build.' } },
      { label: { id: '3. Jalankan sfc /scannow', en: '3. Run sfc /scannow Repair' }, log: { id: '[SFC] Windows Resource Protection memperbaiki file sistem korup.', en: '[SFC] Windows Resource Protection repaired corrupted system files.' } },
    ],
    verifyLabel: { id: 'Uji Stabilitas & Reboot Normal', en: 'Run Stability Check & Reboot Test' },
    verifyLog: { id: '[OK] Stress test 15 menit lulus tanpa BSOD! Workstation stabil.', en: '[OK] Stability check passed with zero BSOD! Workstation healthy.' },
    trapLabel: { id: 'Format Total SSD & Hapus Data', en: 'Wipe SSD & Erase User Data' },
    trapMsg: { id: 'Salah prosedur! BSOD akibat driver cukup rollback & SFC, jangan hapus data keuangan!', en: 'Wrong SOP! Driver BSOD only needs rollback & SFC — never wipe Finance data!' },
    correctReport: { id: 'Analisa Minidump BSOD, rollback driver ke versi WHQL stabil, jalankan sfc /scannow, dan uji stabilitas lulus.', en: 'Analyzed BSOD minidump, rolled back driver to WHQL stable, ran sfc /scannow, and verified stability.' },
    wrongReport1: { id: 'Mengganti monitor dan keyboard karena layar berubah biru.', en: 'Replaced monitor and keyboard because the screen turned blue.' },
    wrongReport2: { id: 'Memformat seluruh hard disk tanpa mencadangkan data Finance.', en: 'Formatted the entire drive without backing up Finance data.' },
  },
  {
    category: 'internet',
    workType: 'Incident',
    difficulty: 'Basic',
    priority: 'High',
    targetDeviceId: 'finance_pc_01',
    reporterId: 'pak_hendra',
    reporterName: 'Pak Hendra',
    department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
    location: { id: 'Meja Finance 01', en: 'Finance Desk 01', ja: '経理部デスク01', zh: '财务部1号工位' },
    title: { id: 'Outlook Tidak Bisa Mengirim Email (Antrean Outbox Macet)', en: 'Outlook Cannot Send Email (Stuck in Outbox)', ja: 'Outlookメール送信不可（送信トレイ滞留）', zh: 'Outlook无法发送邮件（发件箱卡住）' },
    subtitle: { id: 'DIAGNOSA OUTLOOK, EXCHANGE & PROFILE OST', en: 'OUTLOOK, EXCHANGE & OST PROFILE DIAGNOSTICS' },
    glossary: { id: 'Email yang tertahan di Outbox sering disebabkan mode Work Offline aktif, token autentikasi kedaluwarsa, atau file cache OST korup.', en: 'Emails stuck in Outbox are usually caused by Work Offline mode, expired auth tokens, or a corrupted OST cache.' },
    description: { id: 'Pak Hendra tidak bisa mengirim invoice ke vendor; semua email menumpuk di folder Outbox.', en: 'Pak Hendra cannot send vendor invoices; all outgoing emails remain stuck in Outbox.' },
    notes: { id: 'Periksa status koneksi Exchange, refresh kredensial OAuth, dan rebuild indeks OST tanpa menghapus arsip email.', en: 'Check Exchange status, refresh OAuth credentials, and repair OST cache without deleting mail archives.' },
    reporterClue: { id: 'Internet browser bisa, tapi Outlook saya dari tadi statusnya Disconnected dan email nyangkut di Outbox.', en: 'Web browsing works, but Outlook says Disconnected and invoices are stuck in Outbox.' },
    mentorClue: { id: 'Cek mode Work Offline, refresh token Exchange/SMTP, lalu perbaiki cache OST-nya!', en: 'Check Work Offline status, refresh the Exchange/SMTP token, then repair the OST cache!' },
    chronology: [
      { offsetMin: -16, event: { id: 'Pelapor mengirim 5 lampiran invoice ke vendor via Outlook.', en: 'Reporter queued 5 vendor invoices in Outlook.' } },
      { offsetMin: -6, event: { id: 'Status Outlook berubah menjadi "Need Password / Trying to connect".', en: 'Outlook status shifted to "Need Password / Trying to connect".' } },
      { offsetMin: 0, event: { id: 'Tiket gangguan email dikirim ke IT Support.', en: 'Email failure ticket submitted to IT Support.' } },
    ],
    initialLog: '[MAIL] Outlook Outbox: 5 pesan tertahan. Status: Disconnected from Exchange.',
    cards: [
      { title: { id: 'Status Koneksi Outlook', en: 'Outlook Connection' }, bad: { id: 'Work Offline / Token Expired', en: 'Work Offline / Token Expired' }, good: { id: 'Connected to Exchange ✓', en: 'Connected to Exchange ✓' } },
      { title: { id: 'Autentikasi SMTP/OAuth', en: 'SMTP/OAuth Auth' }, bad: { id: 'Token Kedaluwarsa', en: 'Expired Auth Token' }, good: { id: 'OAuth Token Diperbarui ✓', en: 'OAuth Token Refreshed ✓' } },
      { title: { id: 'Cache Mailbox (OST)', en: 'Mailbox Cache (OST)' }, bad: { id: 'Sinkronisasi Macet', en: 'Sync Stalled' }, good: { id: 'OST Sehat & Tersinkron ✓', en: 'OST Repaired & Synced ✓' } },
    ],
    steps: [
      { label: { id: '1. Cek Mode Work Offline & Status Server', en: '1. Disable Work Offline & Check Exchange' }, log: { id: '[MAIL] Mode Work Offline dimatikan; server mail.nusantara.co.id merespons 4ms.', en: '[MAIL] Disabled Work Offline; mail.nusantara.co.id responding in 4ms.' } },
      { label: { id: '2. Refresh Kredensial OAuth / Exchange', en: '2. Refresh Exchange OAuth Credentials' }, log: { id: '[AUTH] Token Modern Auth diperbarui di Windows Credential Manager.', en: '[AUTH] Refreshed Modern Auth token in Windows Credential Manager.' } },
      { label: { id: '3. Repair File Cache OST (ScanPST)', en: '3. Repair OST Cache (ScanPST)' }, log: { id: '[OST] Indeks file OST diperbaiki aman. Semua folder Inbox & Sent utuh.', en: '[OST] OST cache repaired safely. Inbox & Sent items preserved.' } },
    ],
    verifyLabel: { id: 'Uji Send/Receive Email Tes', en: 'Test Send/Receive Delivery' },
    verifyLog: { id: '[OK] 5 email Outbox terkirim sukses dan email tes diterima dalam 2 detik!', en: '[OK] All 5 Outbox messages delivered and test email verified in 2s!' },
    trapLabel: { id: 'Hapus Total Mailbox & Buat Akun Baru', en: 'Delete Entire Mailbox & Recreate' },
    trapMsg: { id: 'Bahaya! Menghapus mailbox menghilangkan riwayat invoice resmi Finance!', en: 'Danger! Deleting the mailbox would destroy official Finance invoice history!' },
    correctReport: { id: 'Nonaktifkan Work Offline, perbarui token OAuth Exchange, perbaiki cache OST, dan verifikasi Send/Receive Outlook normal.', en: 'Disabled Work Offline, refreshed Exchange OAuth token, repaired OST cache, and verified Outlook Send/Receive.' },
    wrongReport1: { id: 'Meminta user mengirim invoice lewat akun email pribadi gratis.', en: 'Asked user to send corporate invoices from a personal free email.' },
    wrongReport2: { id: 'Mengganti kabel LAN karena Outlook berada di mode offline.', en: 'Replaced LAN cable for an Outlook Work Offline issue.' },
  },
  {
    category: 'internet',
    workType: 'Network Troubleshooting',
    difficulty: 'Intermediate',
    priority: 'High',
    targetDeviceId: 'finance_pc_01',
    reporterId: 'pak_hendra',
    reporterName: 'Pak Hendra',
    department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
    location: { id: 'Meja Finance 01', en: 'Finance Desk 01', ja: '経理部デスク01', zh: '财务部1号工位' },
    title: { id: 'DHCP Gagal Memberikan Alamat IP (APIPA 169.254.x.x)', en: 'DHCP Failed to Assign IP Address (APIPA 169.254.x.x)', ja: 'DHCPアドレス取得失敗（APIPA 169.254.x.x）', zh: 'DHCP无法分配IP地址（APIPA 169.254.x.x）' },
    subtitle: { id: 'DIAGNOSA LAYANAN DHCP CLIENT & ADAPTER NIC', en: 'DHCP CLIENT SERVICE & NIC DIAGNOSTICS' },
    glossary: { id: 'IP 169.254.x.x (APIPA) berarti PC gagal mendapatkan IP dari DHCP Server. Cek layanan DHCP Client, reset Winsock, dan jalankan ipconfig /release & /renew.', en: 'An APIPA 169.254.x.x address means the PC failed to receive a DHCP lease. Check DHCP Client service, reset Winsock, and run ipconfig /release & /renew.' },
    description: { id: 'Workstation hanya mendapat IP 169.254.82.19 (Unidentified Network) dan tidak bisa mengakses jaringan kantor.', en: 'Workstation fell back to 169.254.82.19 (Unidentified Network) and cannot reach internal servers.' },
    notes: { id: 'Periksa layanan DHCP Client Windows, bersihkan cache TCP/IP, dan minta lease baru dari DHCP server kantor.', en: 'Verify Windows DHCP Client service, reset TCP/IP stack, and request a fresh corporate DHCP lease.' },
    reporterClue: { id: 'Ikon jaringan ada tanda seru kuning, pas saya lihat detailnya IP-nya jadi 169.254...', en: 'The network icon has a yellow warning and the IP shows 169.254...' },
    mentorClue: { id: 'IP 169.254 itu APIPA! Cek service DHCP Client, reset TCP/IP, lalu jalankan ipconfig /release & /renew.', en: '169.254 is APIPA! Restart DHCP Client service, reset TCP/IP, then run ipconfig /release & /renew.' },
    chronology: [
      { offsetMin: -12, event: { id: 'Workstation bangun dari mode sleep dan kehilangan koneksi jaringan.', en: 'Workstation woke from sleep and lost network lease.' } },
      { offsetMin: -5, event: { id: 'Adapter Ethernet mendapatkan alamat APIPA 169.254.82.19.', en: 'Ethernet adapter fell back to APIPA 169.254.82.19.' } },
      { offsetMin: 0, event: { id: 'Tiket gangguan DHCP masuk ke ServiceDesk Pro.', en: 'DHCP failure ticket logged in ServiceDesk Pro.' } },
    ],
    initialLog: '[DHCP] IPv4: 169.254.82.19 (APIPA). Default Gateway: Kosong.',
    cards: [
      { title: { id: 'Layanan DHCP Client', en: 'DHCP Client Service' }, bad: { id: 'Stopped / Hung', en: 'Stopped / Hung' }, good: { id: 'Running (Auto) ✓', en: 'Running (Auto) ✓' } },
      { title: { id: 'Stack TCP/IP & Adapter', en: 'TCP/IP Stack & NIC' }, bad: { id: 'Socket Macet', en: 'Stale Socket State' }, good: { id: 'Reset Bersih ✓', en: 'Clean Reset ✓' } },
      { title: { id: 'Lease IPv4 DHCP', en: 'DHCP IPv4 Lease' }, bad: { id: '169.254.82.19 (APIPA)', en: '169.254.82.19 (APIPA)' }, good: { id: '10.10.1.44 (VLAN 10) ✓', en: '10.10.1.44 (VLAN 10) ✓' } },
    ],
    steps: [
      { label: { id: '1. Restart Layanan Windows DHCP Client', en: '1. Restart Windows DHCP Client Service' }, log: { id: '[SVC] Layanan DHCP Client (Dhcp) berhasil di-restart ke status Running.', en: '[SVC] Windows DHCP Client service restarted to Running.' } },
      { label: { id: '2. Reset Adapter NIC & netsh int ip reset', en: '2. Reset NIC Adapter & netsh int ip reset' }, log: { id: '[NET] Stack TCP/IP & adapter Ethernet di-reset bersih.', en: '[NET] TCP/IP stack & Ethernet adapter reset cleanly.' } },
      { label: { id: '3. Jalankan ipconfig /release && /renew', en: '3. Run ipconfig /release && /renew' }, log: { id: '[DHCP] Lease baru diterima dari 10.10.0.2: IP 10.10.1.44, GW 10.10.1.1.', en: '[DHCP] New lease acquired from 10.10.0.2: IP 10.10.1.44, GW 10.10.1.1.' } },
    ],
    verifyLabel: { id: 'Uji Ping Gateway & Intranet', en: 'Test Gateway & Intranet Ping' },
    verifyLog: { id: '[OK] Ping gateway 10.10.1.1 (1ms) & portal Finance normal!', en: '[OK] Gateway ping 1ms & Finance portal verified!' },
    trapLabel: { id: 'Pasang IP Statis Acak Tanpa Koordinasi', en: 'Assign Random Static IP Blindly' },
    trapMsg: { id: 'Salah SOP! Memasang IP statis sembarangan dapat menyebabkan IP Conflict di seluruh Finance!', en: 'Bad SOP! Assigning a random static IP risks causing IP conflicts across Finance!' },
    correctReport: { id: 'Restart layanan DHCP Client, reset stack TCP/IP, jalankan ipconfig /release & /renew, dan verifikasi IP 10.10.1.44 normal.', en: 'Restarted DHCP Client service, reset TCP/IP stack, ran ipconfig /release & /renew, and verified DHCP lease.' },
    wrongReport1: { id: 'Memasang IP statis acak 192.168.1.1 di luar subnet perusahaan.', en: 'Configured random static IP 192.168.1.1 outside corporate subnet.' },
    wrongReport2: { id: 'Mengganti motherboard karena alamat IP berubah 169.254.', en: 'Replaced motherboard due to APIPA address.' },
  },
  {
    category: 'security',
    workType: 'Incident',
    difficulty: 'Intermediate',
    priority: 'Urgent',
    targetDeviceId: 'finance_pc_03',
    reporterId: 'mbak_dewi',
    reporterName: 'Mbak Dewi',
    department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
    location: { id: 'Meja Finance 03', en: 'Finance Desk 03', ja: '経理部デスク03', zh: '财务部3号工位' },
    title: { id: 'Antivirus Mendeteksi Ancaman (Trojan Lampiran Invoice)', en: 'Antivirus Threat Alert (Malicious Invoice Attachment)', ja: 'ウイルス対策ソフト脅威検知（トロイの木馬）', zh: '杀毒软件检测到威胁（恶意发票附件）' },
    subtitle: { id: 'RESPON INSIDEN KEAMANAN & KARANTINA ANTIVIRUS', en: 'ENDPOINT SECURITY & ANTIVIRUS QUARANTINE' },
    glossary: { id: 'Saat Antivirus mendeteksi ancaman, segera isolasi file ke karantina, jalankan pemindaian penuh, dan perbarui definisi keamanan — jangan pernah klik Allow/Whitelist!', en: 'When Antivirus flags a threat, quarantine the file immediately, run a full endpoint scan, and update definitions — never whitelist suspicious files!' },
    description: { id: 'Endpoint Security memunculkan peringatan merah "Trojan.Doc.Macro" dari lampiran PDF/ZIP yang baru diunduh.', en: 'Endpoint Security raised a red alert "Trojan.Doc.Macro" on a newly downloaded archive attachment.' },
    notes: { id: 'SOP KEAMANAN: Karantina ancaman, putuskan sementara sesi mencurigakan, scan penuh, dan pastikan definisi AV terbaru.', en: 'SECURITY SOP: Quarantine the threat, run a full endpoint scan, and verify latest AV definitions.' },
    reporterClue: { id: 'Ada pop-up merah dari Antivirus waktu saya unduh lampiran email mencurigakan. Saya belum berani klik apa-apa!', en: 'A red Antivirus alert popped up after downloading a suspicious attachment. I did not click anything!' },
    mentorClue: { id: 'Bagus user langsung melapor! Karantina file berbahaya, update definisi AV, lalu jalankan Full Scan sampai bersih 100%.', en: 'Good thing they reported it! Quarantine the file, update AV definitions, and run a Full Scan.' },
    chronology: [
      { offsetMin: -9, event: { id: 'Email eksternal dengan lampiran "Invoice_Urgent.zip" terunduh.', en: 'External email attachment "Invoice_Urgent.zip" was downloaded.' } },
      { offsetMin: -4, event: { id: 'Antivirus kantor memblokir eksekusi skrip Trojan.Doc.Macro.', en: 'Corporate Antivirus blocked Trojan.Doc.Macro script execution.' } },
      { offsetMin: 0, event: { id: 'Tiket keamanan prioritas Urgent masuk ke IT Support.', en: 'Urgent security ticket submitted to IT Support.' } },
    ],
    initialLog: '[AV-ALERT] Ancaman terdeteksi: Trojan.Doc.Macro di Downloads\\Invoice_Urgent.zip!',
    cards: [
      { title: { id: 'File Berbahaya', en: 'Detected Threat' }, bad: { id: 'Aktif di Folder Downloads', en: 'Present in Downloads' }, good: { id: 'Dikarantina & Dihapus ✓', en: 'Quarantined & Purged ✓' } },
      { title: { id: 'Definisi Antivirus', en: 'AV Signatures' }, bad: { id: 'Tertinggal 4 Hari', en: '4 Days Outdated' }, good: { id: 'Versi Terbaru 2026.12 ✓', en: 'Updated 2026.12 ✓' } },
      { title: { id: 'Pemindaian Sistem', en: 'Endpoint Full Scan' }, bad: { id: 'Belum Dipindai', en: 'Not Scanned' }, good: { id: '0 Ancaman Tersisa ✓', en: '0 Threats Remaining ✓' } },
    ],
    steps: [
      { label: { id: '1. Karantina & Hapus File Trojan', en: '1. Quarantine & Remove Trojan File' }, log: { id: '[AV] Invoice_Urgent.zip dipindahkan ke Karantina dan dihapus aman.', en: '[AV] Invoice_Urgent.zip quarantined and safely removed.' } },
      { label: { id: '2. Perbarui Definisi & Engine Antivirus', en: '2. Update Antivirus Signatures' }, log: { id: '[AV] Database definisi malware diperbarui ke build terbaru.', en: '[AV] Malware signature definitions updated to latest build.' } },
      { label: { id: '3. Jalankan Full Endpoint Security Scan', en: '3. Run Full Endpoint Security Scan' }, log: { id: '[SCAN] 148.200 file dipindai. Tidak ditemukan persistensi malware.', en: '[SCAN] 148,200 files scanned. No malware persistence found.' } },
    ],
    verifyLabel: { id: 'Verifikasi Status Endpoint Aman', en: 'Verify Clean Endpoint Status' },
    verifyLog: { id: '[OK] Endpoint Protection hijau (Protected). Workstation aman digunakan!', en: '[OK] Endpoint Protection green (Protected). Workstation cleared!' },
    trapLabel: { id: 'Masukkan File ke Whitelist / Matikan AV', en: 'Whitelist File / Disable Antivirus' },
    trapMsg: { id: 'PELANGGARAN KEAMANAN KRITIS! Mengizinkan Trojan membahayakan seluruh jaringan perusahaan!', en: 'CRITICAL SECURITY VIOLATION! Whitelisting a Trojan endangers the entire corporate network!' },
    trapSafety: true,
    correctReport: { id: 'Karantina & hapus file Trojan.Doc.Macro, perbarui definisi Antivirus, jalankan Full Scan, dan verifikasi endpoint bersih.', en: 'Quarantined & purged Trojan.Doc.Macro, updated AV signatures, ran Full Scan, and verified clean endpoint.' },
    wrongReport1: { id: 'Menonaktifkan Antivirus kantor agar pop-up peringatan hilang.', en: 'Disabled corporate Antivirus to hide the alert popup.' },
    wrongReport2: { id: 'Menambahkan file mencurigakan ke daftar pengecualian (whitelist).', en: 'Added the suspicious file to the AV exclusion whitelist.' },
  },
  {
    category: 'backup',
    workType: 'Preventive Maintenance',
    difficulty: 'Intermediate',
    priority: 'High',
    targetDeviceId: 'finance_pc_03',
    reporterId: 'mbak_dewi',
    reporterName: 'Mbak Dewi',
    department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
    location: { id: 'Meja Finance 03', en: 'Finance Desk 03', ja: '経理部デスク03', zh: '财务部3号工位' },
    title: { id: 'Backup Otomatis Harian Gagal (VSS Shadow Copy Error)', en: 'Daily Automated Backup Failed (VSS Shadow Copy Error)', ja: '自動バックアップ失敗（VSSエラー）', zh: '每日自动备份失败（VSS卷影复制错误）' },
    subtitle: { id: 'PEMULIHAN BACKUP HARIAN & VOLUME SHADOW COPY', en: 'AUTOMATED BACKUP & VSS RECOVERY' },
    glossary: { id: 'Backup otomatis gagal biasanya karena layanan Volume Shadow Copy (VSS) macet atau kuota snapshot lama di NAS penuh.', en: 'Automated backups commonly fail when Volume Shadow Copy (VSS) stalls or stale snapshots fill the NAS quota.' },
    description: { id: 'Notifikasi backup harian laporan pembukuan gagal 2 malam berturut-turut dengan kode VSS-0x807800A1.', en: 'Nightly bookkeeping backup failed 2 nights running with error VSS-0x807800A1.' },
    notes: { id: 'Cek layanan VSS, bersihkan snapshot arsip kedaluwarsa (>90 hari) sesuai retensi, lalu jalankan backup uji.', en: 'Restart VSS service, prune expired snapshots (>90 days) per retention policy, and run a test backup.' },
    reporterClue: { id: 'Tiap pagi muncul notif "Backup Failed" di pojok layar. Takut data pembukuan tidak ter-backup!', en: 'Every morning I see "Backup Failed". I am worried our bookkeeping data is not backed up!' },
    mentorClue: { id: 'Cek layanan VSS, rotasi snapshot lama sesuai retensi agar ruang NAS lega, lalu uji incremental backup!', en: 'Restart VSS, rotate expired snapshots per retention policy to free NAS space, then run an incremental backup!' },
    chronology: [
      { offsetMin: -25, event: { id: 'Job backup terjadwal 02:00 WIB gagal dengan kode VSS-0x807800A1.', en: 'Scheduled 02:00 backup job failed with VSS-0x807800A1.' } },
      { offsetMin: -10, event: { id: 'Monitoring mencatat target kuota backup 99% penuh oleh snapshot usang.', en: 'Monitoring logged backup quota 99% full with expired snapshots.' } },
      { offsetMin: 0, event: { id: 'Tiket perbaikan backup dikirim ke IT Support.', en: 'Backup repair ticket submitted to IT Support.' } },
    ],
    initialLog: '[BKP] Job "Finance_Daily" FAILED (VSS-0x807800A1). Kuota snapshot: 99%.',
    cards: [
      { title: { id: 'Layanan VSS Windows', en: 'Windows VSS Service' }, bad: { id: 'Writer Timeout', en: 'Writer Timeout' }, good: { id: 'VSS Writers Stable ✓', en: 'VSS Writers Stable ✓' } },
      { title: { id: 'Kuota Target NAS', en: 'NAS Backup Quota' }, bad: { id: '99% Penuh (Snapshot Usang)', en: '99% Full (Stale Snapshots)' }, good: { id: '62% Terpakai (Lega) ✓', en: '62% Used (Healthy) ✓' } },
      { title: { id: 'Status Backup Harian', en: 'Daily Backup Job' }, bad: { id: 'Gagal 2x', en: 'Failed 2x' }, good: { id: 'Incremental Backup OK ✓', en: 'Incremental Backup OK ✓' } },
    ],
    steps: [
      { label: { id: '1. Restart Layanan Volume Shadow Copy (VSS)', en: '1. Restart Volume Shadow Copy (VSS)' }, log: { id: '[VSS] Layanan VSS & Shadow Copy Writers berhasil di-restart normal.', en: '[VSS] VSS service & writers restarted cleanly.' } },
      { label: { id: '2. Rotasi Snapshot Kedaluwarsa (>90 Hari)', en: '2. Prune Expired Snapshots (>90 Days)' }, log: { id: '[NAS] Snapshot usang dirotasi sesuai SOP retensi. Ruang bebas +37%.', en: '[NAS] Rotated expired snapshots per retention SOP. +37% free space.' } },
      { label: { id: '3. Jalankan Manual Incremental Backup', en: '3. Trigger Manual Incremental Backup' }, log: { id: '[BKP] Backup incremental 1.8GB selesai dalam 42 detik (Checksum OK).', en: '[BKP] 1.8GB incremental backup completed in 42s (Checksum OK).' } },
    ],
    verifyLabel: { id: 'Verifikasi Integritas Arsip Backup', en: 'Verify Backup Archive Integrity' },
    verifyLog: { id: '[OK] Verifikasi restore test berhasil 100%! Jadwal backup otomatis aktif.', en: '[OK] Test restore verification 100% passed! Schedule active.' },
    trapLabel: { id: 'Matikan Jadwal Backup Permanen', en: 'Disable Backup Schedule Permanently' },
    trapMsg: { id: 'Pelanggaran SOP! Mematikan backup membuat perusahaan rentan kehilangan data fatal!', en: 'SOP Violation! Disabling backups exposes the company to catastrophic data loss!' },
    correctReport: { id: 'Restart layanan VSS, rotasi snapshot kedaluwarsa sesuai retensi, jalankan backup incremental, dan verifikasi integritas.', en: 'Restarted VSS service, rotated expired snapshots, ran incremental backup, and verified archive integrity.' },
    wrongReport1: { id: 'Menonaktifkan fitur backup otomatis agar notifikasi error berhenti.', en: 'Disabled automated backups to silence error notifications.' },
    wrongReport2: { id: 'Menghapus seluruh arsip backup bulan ini tanpa persetujuan.', en: 'Deleted all current-month backups without authorization.' },
  },
  {
    category: 'account',
    workType: 'Installation',
    difficulty: 'Basic',
    priority: 'Normal',
    targetDeviceId: 'hrd_pc_01',
    reporterId: 'bu_linda',
    reporterName: 'Bu Linda',
    department: { id: 'HRD', en: 'HRD', ja: '人事部', zh: '人事部' },
    location: { id: 'Meja HRD 02', en: 'HRD Desk 02', ja: '人事部デスク02', zh: '人事部2号工位' },
    title: { id: 'Setup Laptop Karyawan Baru (Domain Join, BitLocker & VPN)', en: 'New Employee Laptop Setup (Domain Join, BitLocker & VPN)', ja: '新入社員ノートPCセットアップ（ドメイン参加・BitLocker）', zh: '新员工笔记本配置（加域、BitLocker与VPN）' },
    subtitle: { id: 'PROVISIONING LAPTOP BARU & KEAMANAN ENDPOINT', en: 'EMPLOYEE LAPTOP PROVISIONING & SECURITY' },
    glossary: { id: 'Laptop karyawan baru wajib di-join ke Domain perusahaan, dienkripsi dengan BitLocker, dan dipasang profil VPN + Office resmi sebelum diserahkan.', en: 'New corporate laptops must be joined to the company domain, encrypted with BitLocker, and configured with corporate VPN + Office before handover.' },
    description: { id: 'Karyawan baru HRD membutuhkan setup laptop standar perusahaan lengkap dengan enkripsi dan akses VPN.', en: 'New HRD hire requires corporate laptop onboarding setup with encryption and VPN access.' },
    notes: { id: 'Ikuti checklist provisioning: Domain Join, aktifkan BitLocker (simpan recovery key ke AD), dan konfigurasi VPN.', en: 'Follow provisioning checklist: Domain Join, enable BitLocker (escrow key to AD), and configure VPN.' },
    reporterClue: { id: 'Laptop barunya sudah di meja saya, tolong bantu setup domain kantor, BitLocker, sama VPN ya!', en: 'The new laptop is on my desk — please set up corporate domain, BitLocker, and VPN!' },
    mentorClue: { id: 'Lakukan berurutan: Join Domain NUSANTARA, aktifkan enkripsi BitLocker + simpan recovery key, lalu pasang profil VPN kantor.', en: 'Step by step: Join NUSANTARA domain, enable BitLocker + escrow key, then deploy the corporate VPN profile.' },
    chronology: [
      { offsetMin: -20, event: { id: 'Unit laptop baru diterima dari divisi Procurement (Asset #LPT-209).', en: 'New laptop received from Procurement (Asset #LPT-209).' } },
      { offsetMin: -8, event: { id: 'HRD meminta konfigurasi standar sebelum serah terima siang ini.', en: 'HRD requested standard corporate setup before afternoon handover.' } },
      { offsetMin: 0, event: { id: 'Tiket Service Request setup laptop masuk ke IT Support.', en: 'Laptop setup Service Request logged.' } },
    ],
    initialLog: '[PROV] Laptop Asset #LPT-209: Workgroup default. BitLocker: OFF. VPN: Belum terpasang.',
    cards: [
      { title: { id: 'Active Directory Domain', en: 'Active Directory Domain' }, bad: { id: 'WORKGROUP (Belum Join)', en: 'WORKGROUP (Not Joined)' }, good: { id: 'nusantara.local ✓', en: 'nusantara.local ✓' } },
      { title: { id: 'Enkripsi BitLocker', en: 'BitLocker Encryption' }, bad: { id: 'Tidak Terenkripsi', en: 'Unencrypted' }, good: { id: 'AES-256 Aktif + Key di AD ✓', en: 'AES-256 Active + AD Escrow ✓' } },
      { title: { id: 'Profil VPN & Office', en: 'VPN & Office Suite' }, bad: { id: 'Belum Dikonfigurasi', en: 'Not Configured' }, good: { id: 'VPN & Office Aktif ✓', en: 'VPN & Office Ready ✓' } },
    ],
    steps: [
      { label: { id: '1. Join Laptop ke Domain nusantara.local', en: '1. Join Laptop to nusantara.local Domain' }, log: { id: '[AD] LPT-209 berhasil bergabung ke domain nusantara.local (OU=HRD).', en: '[AD] LPT-209 joined nusantara.local domain (OU=HRD).' } },
      { label: { id: '2. Aktifkan BitLocker & Simpan Recovery Key', en: '2. Enable BitLocker & Escrow Recovery Key' }, log: { id: '[SEC] BitLocker AES-256 aktif pada C: dan recovery key tersimpan aman di AD.', en: '[SEC] BitLocker AES-256 enabled on C: and recovery key escrowed to AD.' } },
      { label: { id: '3. Pasang Profil VPN Kantor & Aktivasi Office', en: '3. Deploy Corporate VPN & Office License' }, log: { id: '[APP] Profil VPN & lisensi Office 365 perusahaan berhasil dikonfigurasi.', en: '[APP] Corporate VPN profile & Office 365 license configured.' } },
    ],
    verifyLabel: { id: 'Uji Login Domain & Koneksi VPN', en: 'Verify Domain Login & VPN Test' },
    verifyLog: { id: '[OK] Laptop LPT-209 lolos seluruh checklist QA dan siap diserahterimakan!', en: '[OK] Laptop LPT-209 passed all QA checks and is ready for handover!' },
    trapLabel: { id: 'Serahkan Laptop Tanpa Password & Tanpa BitLocker', en: 'Hand Over Unencrypted with Local Admin' },
    trapMsg: { id: 'Pelanggaran SOP Keamanan! Laptop perusahaan wajib terenkripsi BitLocker dan tergabung domain!', en: 'Security SOP Violation! Corporate laptops must be domain-joined and BitLocker-encrypted!' },
    trapSafety: true,
    correctReport: { id: 'Join laptop LPT-209 ke domain nusantara.local, aktifkan BitLocker (key di AD), pasang profil VPN/Office, dan lolos uji login.', en: 'Joined LPT-209 to nusantara.local, enabled BitLocker with AD escrow, deployed VPN/Office, and verified login.' },
    wrongReport1: { id: 'Menyerahkan laptop dengan akun lokal tanpa enkripsi BitLocker.', en: 'Handed over laptop on a local account without BitLocker.' },
    wrongReport2: { id: 'Menginstal ulang Windows Home non-domain agar lebih cepat.', en: 'Installed non-domain Windows Home to save time.' },
  },
  {
    category: 'slow_pc',
    workType: 'Incident',
    difficulty: 'Basic',
    priority: 'Normal',
    targetDeviceId: 'marketing_pc_01',
    reporterId: 'mbak_nadia',
    reporterName: 'Mbak Nadia',
    department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
    location: { id: 'Meja Marketing 01', en: 'Marketing Desk 01', ja: 'マーケティングデスク01', zh: '市场部1号工位' },
    title: { id: 'Windows Gagal Update & Driver Audio/Display Bermasalah', en: 'Windows Update Stuck & Audio/Display Driver Fault', ja: 'Windows Update失敗・ドライバー異常', zh: 'Windows更新失败与驱动异常' },
    subtitle: { id: 'PERBAIKAN WINDOWS UPDATE & DEVICE MANAGER', en: 'WINDOWS UPDATE & DEVICE MANAGER REPAIR' },
    glossary: { id: 'Saat Windows Update gagal berulang dan muncul tanda seru kuning di Device Manager, bersihkan cache SoftwareDistribution lalu perbarui driver resmi.', en: 'When Windows Update loops and Device Manager shows yellow bangs, reset SoftwareDistribution cache and install vetted drivers.' },
    description: { id: 'PC gagal menginstal pembaruan keamanan (0x800f081f) dan audio rapat online tidak keluar suara.', en: 'PC fails security update (0x800f081f) and audio device shows a yellow warning in Device Manager.' },
    notes: { id: 'Bersihkan folder SoftwareDistribution, instal ulang driver resmi dari repositori IT, dan selesaikan update.', en: 'Clear SoftwareDistribution cache, install signed corporate drivers, and verify update completion.' },
    reporterClue: { id: 'Windows Update-nya error terus dari kemarin, terus speaker buat Zoom juga mendadak silang merah.', en: 'Windows Update keeps failing since yesterday, and my meeting audio suddenly has a red X.' },
    mentorClue: { id: 'Reset cache Windows Update (SoftwareDistribution), perbarui driver resmi di Device Manager, lalu uji ulang!', en: 'Reset Windows Update cache (SoftwareDistribution), update the signed driver in Device Manager, then re-test!' },
    chronology: [
      { offsetMin: -18, event: { id: 'Windows Update berhenti di 74% dengan kode error 0x800f081f.', en: 'Windows Update stalled at 74% with error 0x800f081f.' } },
      { offsetMin: -6, event: { id: 'Device Manager menampilkan tanda seru kuning pada Audio & Display Controller.', en: 'Device Manager flagged yellow warning on Audio & Display Controller.' } },
      { offsetMin: 0, event: { id: 'Tiket masuk ke ServiceDesk Pro.', en: 'Ticket logged in ServiceDesk Pro.' } },
    ],
    initialLog: '[WU] Error 0x800f081f. Device Manager: Audio Controller (Code 43).',
    cards: [
      { title: { id: 'Cache Windows Update', en: 'Windows Update Cache' }, bad: { id: 'Korup (0x800f081f)', en: 'Corrupt (0x800f081f)' }, good: { id: 'SoftwareDistribution Bersih ✓', en: 'SoftwareDistribution Reset ✓' } },
      { title: { id: 'Device Manager Driver', en: 'Device Manager Driver' }, bad: { id: 'Tanda Seru Kuning (Code 43)', en: 'Yellow Bang (Code 43)' }, good: { id: 'Driver WHQL Resmi Aktif ✓', en: 'Signed WHQL Driver Active ✓' } },
      { title: { id: 'Status Patch Keamanan', en: 'Security Patch Status' }, bad: { id: 'Tertunda / Gagal', en: 'Failed / Pending' }, good: { id: 'Up-to-date ✓', en: 'Up-to-date ✓' } },
    ],
    steps: [
      { label: { id: '1. Reset Cache SoftwareDistribution & BITS', en: '1. Reset SoftwareDistribution & BITS' }, log: { id: '[WU] Layanan wuauserv dihentikan, cache SoftwareDistribution dibersihkan & dijalankan lagi.', en: '[WU] Cleared SoftwareDistribution cache and restarted wuauserv.' } },
      { label: { id: '2. Instal Driver Resmi Audio & Display (WHQL)', en: '2. Install Official WHQL Audio & Display Drivers' }, log: { id: '[DRV] Driver resmi terpasang. Tanda seru kuning di Device Manager hilang!', en: '[DRV] Signed drivers installed. Device Manager clean!' } },
      { label: { id: '3. Terapkan Patch Keamanan Windows', en: '3. Apply Windows Security Patch' }, log: { id: '[WU] Pembaruan keamanan KB5042 selesai terpasang 100%.', en: '[WU] Security patch KB5042 installed 100%.' } },
    ],
    verifyLabel: { id: 'Uji Audio & Status Windows Update', en: 'Test Audio & Update Status' },
    verifyLog: { id: '[OK] Audio jernih dan Windows Update menunjukkan status Up to Date!', en: '[OK] Audio crystal clear and Windows Update shows Up to Date!' },
    trapLabel: { id: 'Matikan Windows Update Permanen via Registry', en: 'Disable Windows Update Permanently' },
    trapMsg: { id: 'Salah SOP! Mematikan patch keamanan Windows membuka celah serangan siber!', en: 'Bad SOP! Disabling Windows security updates leaves the workstation vulnerable!' },
    correctReport: { id: 'Reset cache SoftwareDistribution, instal driver WHQL resmi di Device Manager, selesaikan Windows Update, dan uji audio normal.', en: 'Reset SoftwareDistribution cache, installed signed WHQL drivers, completed Windows Update, and verified audio.' },
    wrongReport1: { id: 'Mematikan layanan Windows Update permanen agar pesan error hilang.', en: 'Disabled Windows Update service permanently.' },
    wrongReport2: { id: 'Mengganti kartu jaringan karena audio tidak keluar.', en: 'Replaced network card for an audio driver issue.' },
  },
  {
    category: 'software_install',
    workType: 'Service Request',
    difficulty: 'Basic',
    priority: 'Normal',
    targetDeviceId: 'marketing_pc_03',
    reporterId: 'mas_rizky',
    reporterName: 'Mas Rizky',
    department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
    location: { id: 'Meja Marketing 03', en: 'Marketing Desk 03', ja: 'マーケティングデスク03', zh: '市场部3号工位' },
    title: { id: 'Permintaan Pemindahan Workstation & Instalasi Perangkat Baru', en: 'Workstation Relocation & New Peripheral Installation', ja: 'ワークステーション移設・新機器設置依頼', zh: '工位迁移与新外设安装申请' },
    subtitle: { id: 'RELOKASI WORKSTATION & INSTALASI PERANGKAT', en: 'WORKSTATION RELOCATION & PERIPHERAL SETUP' },
    glossary: { id: 'Pemindahan workstation membutuhkan pencatatan aset, penataan kabel daya/LAN yang rapi, dan pengujian seluruh perangkat (display, LAN, scanner/tablet).', en: 'Relocating a workstation requires asset inventory logging, tidy power/LAN cable management, and testing every connected peripheral.' },
    description: { id: 'Mas Rizky memindahkan meja kerja sekaligus memasang perangkat pen-display baru. Perlu penataan kabel & instalasi driver.', en: 'Mas Rizky is relocating workstation layout and installing a new pen-display peripheral.' },
    notes: { id: 'Catat nomor aset, rapikan kabel daya/LAN ke wall jack aktif, pasang driver resmi perangkat baru, dan uji fungsional.', en: 'Update asset inventory, route power/LAN cleanly, install official peripheral driver, and test.' },
    reporterClue: { id: 'Meja saya baru digeser sedikit dan ada perangkat pen-display baru dari kantor. Tolong bantu pasang dan rapikan kabelnya ya!', en: 'We shifted my desk layout and got a new office pen-display. Please help wire it up and install the driver!' },
    mentorClue: { id: 'Cek tag aset, rapikan kabel power/LAN supaya aman tidak tersandung, pasang driver resmi perangkat baru, lalu tes semua fungsi!', en: 'Log the asset tag, tidy power/LAN cables safely, install the official peripheral driver, then test everything!' },
    chronology: [
      { offsetMin: -15, event: { id: 'Tim Marketing menata ulang posisi meja dan menerima perangkat baru.', en: 'Marketing rearranged desk layout and received a new peripheral.' } },
      { offsetMin: 0, event: { id: 'Permintaan relokasi & instalasi perangkat masuk ke IT Support.', en: 'Relocation & device install request logged.' } },
    ],
    initialLog: '[ASSET] Relokasi Meja Marketing 03 + perangkat baru menunggu instalasi & kabel manajemen.',
    cards: [
      { title: { id: 'Kabel Daya & LAN', en: 'Power & LAN Cabling' }, bad: { id: 'Belum Tertata / Kendor', en: 'Unrouted / Loose' }, good: { id: 'Tertata Rapi & Teruji ✓', en: 'Routed & Seated ✓' } },
      { title: { id: 'Driver Perangkat Baru', en: 'New Device Driver' }, bad: { id: 'Belum Terpasang', en: 'Not Installed' }, good: { id: 'Driver Resmi Terpasang ✓', en: 'Official Driver Ready ✓' } },
      { title: { id: 'Inventaris Aset IT', en: 'IT Asset Register' }, bad: { id: 'Lokasi Belum Diperbarui', en: 'Location Outdated' }, good: { id: 'Aset Tercatat Rapi ✓', en: 'Asset Logged ✓' } },
    ],
    steps: [
      { label: { id: '1. Tata Kabel Daya, Display & Patch LAN', en: '1. Route Power, Display & LAN Cables Tidily' }, log: { id: '[CABLE] Kabel power, display, dan Cat6 diikat rapi dengan velcro strap ke grommet meja.', en: '[CABLE] Routed power, display & Cat6 neatly through desk grommet with velcro.' } },
      { label: { id: '2. Pasang & Kalibrasi Driver Perangkat Baru', en: '2. Install & Calibrate New Device Driver' }, log: { id: '[DEV] Perangkat baru terdeteksi USB 3.0 & driver resmi terpasang mulus.', en: '[DEV] New peripheral detected on USB 3.0 & official driver calibrated.' } },
      { label: { id: '3. Perbarui Lokasi di Inventaris Aset IT', en: '3. Update IT Asset Inventory Tag' }, log: { id: '[ASSET] Nomor aset AST-MKT-03 & perangkat baru diperbarui di CMDB kantor.', en: '[ASSET] Updated AST-MKT-03 & new peripheral in corporate CMDB.' } },
    ],
    verifyLabel: { id: 'Uji Display, LAN & Perangkat Baru', en: 'Test Display, LAN & New Peripheral' },
    verifyLog: { id: '[OK] Semua perangkat, jaringan 1Gbps, dan pen-display berfungsi 100%!', en: '[OK] All peripherals, 1Gbps LAN, and pen-display verified 100%!' },
    trapLabel: { id: 'Biarkan Kabel Menjuntai di Jalur Jalan', en: 'Leave Loose Cables Across Walkway' },
    trapMsg: { id: 'Bahaya K3! Kabel melintang di jalur jalan berisiko membuat karyawan tersandung!', en: 'K3 Safety Hazard! Loose cables across walkways are a tripping hazard!' },
    trapSafety: true,
    correctReport: { id: 'Tata ulang kabel daya/LAN dengan aman, instal & kalibrasi driver perangkat baru, perbarui inventaris aset, dan lolos uji fungsi.', en: 'Routed power/LAN safely, installed & calibrated new peripheral driver, updated asset register, and verified.' },
    wrongReport1: { id: 'Membiarkan kabel berserakan tanpa mencatat pemindahan aset.', en: 'Left cables messy without updating asset inventory.' },
    wrongReport2: { id: 'Mencabut kabel komputer meja sebelah untuk dipakai sementara.', en: 'Unplugged a neighboring desk to borrow cables.' },
  },
  {
    category: 'meeting_display',
    workType: 'Incident',
    difficulty: 'Basic',
    priority: 'High',
    targetDeviceId: 'meeting_tv',
    reporterId: 'maya',
    reporterName: 'Maya',
    department: { id: 'Supervisor', en: 'Supervisor', ja: 'スーパーバイザー', zh: '主管办公室' },
    location: { id: 'Ruang Meeting (TV-MR01)', en: 'Meeting Room (TV-MR01)', ja: '会議室 (TV-MR01)', zh: '会议室 (TV-MR01)' },
    title: { id: 'Ruang Meeting Tidak Bisa Menampilkan Presentasi (HDMI Matrix)', en: 'Meeting Room Cannot Display Presentation (HDMI Matrix)', ja: '会議室プレゼン画面表示不可（HDMIマトリクス）', zh: '会议室无法投屏演示（HDMI切换器故障）' },
    subtitle: { id: 'DIAGNOSA LAYAR PRESENTASI & HDMI SWITCHER', en: 'MEETING DISPLAY & HDMI SWITCHER DIAGNOSTICS' },
    glossary: { id: 'Layar Ruang Meeting memakai HDMI Matrix Switcher. Cek koneksi kabel meja, restart switcher, dan pastikan input TV cocok (HDMI-2).', en: 'The Meeting Room TV uses an HDMI Matrix Switcher. Check the table cable, reboot the switcher, and match the TV input (HDMI-2).' },
    description: { id: 'Laptop presentasi sudah dicolok ke meja Ruang Meeting, namun layar 65" TV-MR01 hanya menampilkan "No Signal".', en: 'Presenter laptop is plugged into the conference table, but 65" TV-MR01 stays on "No Signal".' },
    notes: { id: 'Periksa konektor HDMI table-box, power-cycle HDMI Matrix Switcher, dan arahkan input TV ke HDMI-2.', en: 'Inspect table-box HDMI cable, power-cycle HDMI Matrix Switcher, and switch TV source to HDMI-2.' },
    reporterClue: { id: 'Sebentar lagi rapat evaluasi mulai tapi TV besar di Ruang Meeting gak nampilin slide dari laptop.', en: 'Our review meeting starts soon but the 65" Meeting Room TV will not show slides from the laptop.' },
    mentorClue: { id: 'Cek kabel HDMI di kotak meja, restart kotak HDMI Matrix di bawah TV, lalu pilih input HDMI-2!', en: 'Check the table-box HDMI plug, reboot the HDMI Matrix under the TV, then select HDMI-2!' },
    chronology: [
      { offsetMin: -10, event: { id: 'Laptop presenter dihubungkan ke port HDMI meja rapat.', en: 'Presenter laptop plugged into conference table HDMI port.' } },
      { offsetMin: -4, event: { id: 'Layar TV-MR01 hanya menampilkan layar biru "Wireless Cast — No Signal".', en: 'TV-MR01 stayed on "Wireless Cast — No Signal".' } },
      { offsetMin: 0, event: { id: 'Supervisor mengirim tiket gangguan presentasi Ruang Meeting.', en: 'Supervisor logged Meeting Room presentation ticket.' } },
    ],
    initialLog: '[AV] TV-MR01 No Signal. Input aktif: Wireless Cast. LED HDMI Matrix berkedip.',
    cards: [
      { title: { id: 'Kabel HDMI Table-Box', en: 'Table-Box HDMI Cable' }, bad: { id: 'Kendor di Switcher', en: 'Loose at Switcher' }, good: { id: 'Terpasang Rapat ✓', en: 'Firmly Seated ✓' } },
      { title: { id: 'HDMI Matrix Switcher', en: 'HDMI Matrix Switcher' }, bad: { id: 'EDID Hang / Merah', en: 'EDID Hung / Red' }, good: { id: 'Reboot Normal (Hijau) ✓', en: 'Rebooted (Green) ✓' } },
      { title: { id: 'Input Sumber TV-MR01', en: 'TV-MR01 Input Source' }, bad: { id: 'Wireless Cast (Salah)', en: 'Wireless Cast (Wrong)' }, good: { id: 'HDMI-2 (Table Box) ✓', en: 'HDMI-2 (Table Box) ✓' } },
    ],
    steps: [
      { label: { id: '1. Kencangkan Kabel HDMI Table-Box', en: '1. Reseat Table-Box HDMI Cable' }, log: { id: '[AV] Konektor HDMI-2 di belakang HDMI Matrix dikencangkan kembali.', en: '[AV] Reseated HDMI-2 connector tightly into Matrix Switcher.' } },
      { label: { id: '2. Restart HDMI Matrix Switcher', en: '2. Power-Cycle HDMI Matrix Switcher' }, log: { id: '[AV] HDMI Matrix di-restart. Handshake EDID kembali hijau stabil.', en: '[AV] HDMI Matrix power-cycled. EDID handshake LED solid green.' } },
      { label: { id: '3. Ubah Sumber Input TV ke HDMI-2', en: '3. Switch TV Input to HDMI-2' }, log: { id: '[AV] Input TV-MR01 dipindahkan dari Wireless Cast ke HDMI-2 (Table Box).', en: '[AV] Switched TV-MR01 input from Wireless Cast to HDMI-2.' } },
    ],
    verifyLabel: { id: 'Uji Tampilan Slide Presentasi 1080p', en: 'Verify 1080p Presentation Display' },
    verifyLog: { id: '[OK] Presentasi tampil tajam 1920x1080 @ 60Hz dengan audio HDMI aktif!', en: '[OK] Presentation crisp at 1920x1080 @ 60Hz with HDMI audio!' },
    trapLabel: { id: 'Turunkan TV 65" dari Dinding Sendirian', en: 'Dismount 65" TV from Wall Alone' },
    trapMsg: { id: 'Bahaya K3! Jangan pernah melepas TV 65" sendirian hanya karena salah input HDMI!', en: 'K3 Safety Hazard! Never dismount a 65" TV alone for an HDMI input issue!' },
    trapSafety: true,
    correctReport: { id: 'Kencangkan kabel HDMI table-box, restart HDMI Matrix Switcher, ubah input TV-MR01 ke HDMI-2, dan verifikasi tampilan 1080p.', en: 'Reseated table-box HDMI, rebooted HDMI Matrix Switcher, switched TV-MR01 to HDMI-2, and verified 1080p.' },
    wrongReport1: { id: 'Mengganti seluruh unit TV 65" karena panel layar rusak.', en: 'Replaced the entire 65" TV unit.' },
    wrongReport2: { id: 'Memindahkan rapat ke Pantry karena HDMI tidak terdeteksi.', en: 'Moved the client meeting to the Pantry.' },
  },
  {
    category: 'ups_alarm',
    workType: 'Preventive Maintenance',
    difficulty: 'Intermediate',
    priority: 'Urgent',
    targetDeviceId: 'server_rack_core',
    reporterId: 'pak_agus',
    reporterName: 'Pak Agus',
    department: { id: 'Operasional', en: 'Operations', ja: 'オペレーション部', zh: '运营部' },
    location: { id: 'Ruang Server (Rack UPS)', en: 'Server Room (Rack UPS)', ja: 'サーバールーム (UPS)', zh: '服务器机房 (UPS)' },
    title: { id: 'UPS Rak Server Berbunyi Alarm (Beban Berlebih & Self-Test)', en: 'Server Rack UPS Alarm Beeping (Overload & Self-Test)', ja: 'サーバーラックUPS警告音（過負荷・バッテリー点検）', zh: '机房UPS持续报警（过载与电池自检）' },
    subtitle: { id: 'DIAGNOSA UPS RAK SERVER & MANAJEMEN DAYA', en: 'SERVER RACK UPS & POWER MANAGEMENT' },
    glossary: { id: 'UPS menjaga server tetap hidup saat listrik padam. Cek beban outlet non-esensial, jalankan kalibrasi baterai/AVR, dan pastikan alarm berhenti tanpa memutus daya server!', en: 'The UPS protects servers during outages. Shed non-essential loads, run battery/AVR self-test, and clear the alarm without cutting server power!' },
    description: { id: 'Unit UPS 2U di bagian bawah Rak Server mengeluarkan bunyi beep berkala dengan indikator beban 94% (Overload Warning).', en: 'Bottom 2U Rackmount UPS is beeping periodically with a 94% Overload Warning.' },
    notes: { id: 'Pindahkan perangkat non-kritikal dari outlet UPS, cek AVR & status baterai, lalu jalankan self-test aman.', en: 'Move non-critical gear off UPS outlets, inspect AVR & battery health, then run a safe self-test.' },
    reporterClue: { id: 'Di Ruang Server ada bunyi "biip... biip..." dari kotak UPS bawah rak. Layar LCD-nya kedip overload 94%!', en: 'There is a periodic beep from the bottom Rack UPS in Server Room. The LCD flashes 94% overload!' },
    mentorClue: { id: 'Jangan cabut kabel utama UPS! Pindahkan beban non-esensial ke PDU dinding, cek tegangan AVR, lalu jalankan self-test baterai!', en: 'Never unplug main UPS power! Move non-essential loads to wall PDU, check AVR voltage, then run battery self-test!' },
    chronology: [
      { offsetMin: -14, event: { id: 'Monitor tambahan & pemanas kopi mini sempat dicolok ke strip UPS rak.', en: 'Extra display & non-IT gear were plugged into the rack UPS strip.' } },
      { offsetMin: -5, event: { id: 'UPS membunyikan alarm overload 94% dan meminta battery self-test.', en: 'UPS sounded 94% overload alarm and flagged battery self-test.' } },
      { offsetMin: 0, event: { id: 'Tiket darurat UPS Ruang Server masuk ke ServiceDesk Pro.', en: 'Urgent Server Room UPS ticket logged.' } },
    ],
    initialLog: '[UPS] BEEP! Load: 94% (Overload). Input: 221V. Battery Self-Test: Pending.',
    cards: [
      { title: { id: 'Beban Daya UPS', en: 'UPS Load Level' }, bad: { id: '94% OVERLOAD!', en: '94% OVERLOAD!' }, good: { id: '58% Nominal ✓', en: '58% Nominal ✓' } },
      { title: { id: 'Tegangan AVR', en: 'AVR Regulation' }, bad: { id: 'Belum Dikalibrasi', en: 'Unchecked' }, good: { id: '220V Stabil ✓', en: '220V Stable ✓' } },
      { title: { id: 'Self-Test Baterai', en: 'Battery Self-Test' }, bad: { id: 'Belum Diuji', en: 'Not Tested' }, good: { id: '100% Sehat (Runtime 38m) ✓', en: '100% Healthy (38m Runtime) ✓' } },
    ],
    steps: [
      { label: { id: '1. Pindahkan Beban Non-Server dari Outlet UPS', en: '1. Move Non-Server Loads Off UPS Outlets' }, log: { id: '[UPS] Perangkat non-esensial dipindah ke stopkontak dinding. Beban UPS turun ke 58%!', en: '[UPS] Moved non-critical gear to wall outlet. UPS load dropped to 58%!' } },
      { label: { id: '2. Verifikasi Modul AVR & Input 220V', en: '2. Verify AVR & 220V Line Conditioning' }, log: { id: '[UPS] Modul AVR normal (Input 221V -> Output 220V murni).', en: '[UPS] AVR healthy (Input 221V -> Output 220V clean).' } },
      { label: { id: '3. Jalankan Battery Self-Test (Online)', en: '3. Run Online Battery Self-Test' }, log: { id: '[UPS] Self-test lulus! Kapasitas baterai 100%, estimasi runtime 38 menit.', en: '[UPS] Self-test passed! Battery 100%, estimated runtime 38 mins.' } },
    ],
    verifyLabel: { id: 'Matikan Alarm & Verifikasi Status Hijau', en: 'Silence Alarm & Confirm Green Status' },
    verifyLog: { id: '[OK] Alarm UPS padam. LED Online Hijau solid, seluruh server tetap nyala tanpa downtime!', en: '[OK] UPS alarm cleared. Solid green Online LED, zero server downtime!' },
    trapLabel: { id: 'Cabut Kabel Utama UPS Saat Server Menyala', en: 'Unplug Main UPS Cord While Live' },
    trapMsg: { id: 'KESALAHAN FATAL! Mencabut UPS saat beban penuh mematikan seluruh server kantor seketika!', en: 'FATAL ERROR! Unplugging the UPS under load crashed every production server!' },
    trapSafety: true,
    correctReport: { id: 'Pindahkan beban non-esensial dari outlet UPS (turun ke 58%), verifikasi AVR 220V, jalankan battery self-test, dan padamkan alarm.', en: 'Shed non-essential UPS load to 58%, verified 220V AVR, ran battery self-test, and cleared alarm.' },
    wrongReport1: { id: 'Mencabut kabel listrik utama rak server agar bunyi beep berhenti.', en: 'Unplugged main server rack power to silence the beep.' },
    wrongReport2: { id: 'Membiarkan beban 94% dan menutup speaker buzzer UPS dengan lakban.', en: 'Left 94% overload and taped over the UPS buzzer.' },
  },
  {
    category: 'printer',
    workType: 'Incident',
    difficulty: 'Basic',
    priority: 'Normal',
    targetDeviceId: 'shared_printer',
    reporterId: 'pak_dodi',
    reporterName: 'Pak Dodi',
    department: { id: 'HRD', en: 'HRD', ja: '人事部', zh: '人事部' },
    location: { id: 'Area Printer Bersama', en: 'Shared Printer Area', ja: '共用プリンターエリア', zh: '共享打印区' },
    title: { id: 'Printer Tidak Terdeteksi di Jaringan & Scan-to-Email Gagal', en: 'Printer Not Detected on Network & Scan-to-Email Failure', ja: 'プリンター未検出・スキャンtoメール失敗', zh: '打印机无法检测且扫描发送邮件失败' },
    subtitle: { id: 'DIAGNOSA PORT TCP/IP PRINTER & SMTP SCAN-TO-EMAIL', en: 'PRINTER TCP/IP PORT & SMTP SCAN-TO-EMAIL' },
    glossary: { id: 'Jika printer tidak terdeteksi dan Scan-to-Email gagal, cek alamat IP statis printer, konfigurasi port TCP/IP (bukan WSD), serta sertifikat SMTP TLS.', en: 'When a network printer disappears and Scan-to-Email fails, verify static IP, standard TCP/IP port (instead of WSD), and SMTP TLS credentials.' },
    description: { id: 'Workstation HRD menampilkan status "Printer Offline" dan fitur Scan-to-Email ke email kantor gagal terus.', en: 'HRD PCs show "Printer Offline" and MFP Scan-to-Email throws SMTP Auth failure.' },
    notes: { id: 'Cek reservasi IP 10.10.2.50 pada MFP-01, perbarui pengaturan SMTP TLS port 587, dan uji cetak + scan.', en: 'Verify static IP 10.10.2.50 on MFP-01, update SMTP TLS port 587 credentials, and test print + scan.' },
    reporterClue: { id: 'Printer kantor nggak macet kertasnya, tapi di komputer tulisannya Offline terus scan ke email gagal melulu.', en: 'No paper jam today, but the printer shows Offline and Scan-to-Email fails every time.' },
    mentorClue: { id: 'Ganti port WSD ke Standard TCP/IP 10.10.2.50, perbarui autentikasi SMTP TLS 587 di panel MFP, lalu uji scan & cetak!', en: 'Switch from WSD to Standard TCP/IP 10.10.2.50, refresh SMTP TLS 587 auth on the MFP, then test print & scan!' },
    chronology: [
      { offsetMin: -16, event: { id: 'IP printer sempat berubah dari DHCP dan port WSD putus.', en: 'Printer IP shifted on DHCP and WSD discovery broke.' } },
      { offsetMin: -6, event: { id: 'Scan-to-Email menampilkan kode SMTP-535 Authentication Failed.', en: 'Scan-to-Email returned SMTP-535 Authentication Failed.' } },
      { offsetMin: 0, event: { id: 'Tiket gangguan jaringan printer & scanner masuk ke IT Support.', en: 'Network printer & scan ticket logged.' } },
    ],
    initialLog: '[MFP-NET] Port WSD Offline. Scan-to-Email: SMTP-535 Auth Failed.',
    cards: [
      { title: { id: 'IP & Port TCP/IP MFP', en: 'MFP IP & TCP/IP Port' }, bad: { id: 'WSD Offline / IP Berubah', en: 'WSD Offline / IP Drifted' }, good: { id: 'Static 10.10.2.50 (TCP/IP) ✓', en: 'Static 10.10.2.50 (TCP/IP) ✓' } },
      { title: { id: 'Konfigurasi SMTP TLS', en: 'SMTP TLS Config' }, bad: { id: 'SMTP-535 Auth Gagal', en: 'SMTP-535 Auth Failed' }, good: { id: 'TLS 587 Terautentikasi ✓', en: 'TLS 587 Authenticated ✓' } },
      { title: { id: 'Layanan Print & Scan', en: 'Print & Scan Test' }, bad: { id: 'Tidak Terdeteksi', en: 'Unreachable' }, good: { id: 'Online & Scan OK ✓', en: 'Online & Scan OK ✓' } },
    ],
    steps: [
      { label: { id: '1. Kunci IP Statis 10.10.2.50 & Port TCP/IP', en: '1. Lock Static IP 10.10.2.50 & TCP/IP Port' }, log: { id: '[MFP] IP statis 10.10.2.50 dikunci & port dialihkan dari WSD ke Standard TCP/IP.', en: '[MFP] Locked static IP 10.10.2.50 and switched from WSD to Standard TCP/IP.' } },
      { label: { id: '2. Perbarui Kredensial SMTP Relay (TLS 587)', en: '2. Update SMTP Relay Credentials (TLS 587)' }, log: { id: '[SMTP] Autentikasi scanner@nusantara.co.id pada TLS 587 berhasil diverifikasi.', en: '[SMTP] Verified scanner@nusantara.co.id auth on TLS 587.' } },
      { label: { id: '3. Restart Print Spooler & Broadcast Driver', en: '3. Restart Print Spooler & Sync Driver' }, log: { id: '[DRV] Printer MFP-01 kembali Online di seluruh workstation divisi.', en: '[DRV] MFP-01 back Online across department workstations.' } },
    ],
    verifyLabel: { id: 'Uji Cetak & Kirim Scan-to-Email', en: 'Test Print & Scan-to-Email' },
    verifyLog: { id: '[OK] Test page tercetak & file PDF scan masuk ke inbox Pak Dodi dalam 3 detik!', en: '[OK] Test page printed & scanned PDF arrived in Pak Dodi inbox in 3s!' },
    trapLabel: { id: 'Reset Pabrik (Factory Reset) MFP-01', en: 'Factory Reset MFP-01 Completely' },
    trapMsg: { id: 'Salah SOP! Factory Reset menghapus seluruh buku alamat & profil scan departemen!', en: 'Wrong SOP! Factory Reset wipes the entire corporate address book & scan profiles!' },
    correctReport: { id: 'Kunci IP statis 10.10.2.50 (Standard TCP/IP), perbarui SMTP TLS 587, restart spooler, dan lolos uji cetak serta Scan-to-Email.', en: 'Locked static IP 10.10.2.50 (TCP/IP), updated SMTP TLS 587, restarted spooler, and verified print + Scan-to-Email.' },
    wrongReport1: { id: 'Mengganti toner dan roller padahal masalahnya di IP & SMTP.', en: 'Replaced toner and rollers for an IP & SMTP configuration fault.' },
    wrongReport2: { id: 'Melakukan Factory Reset yang menghapus semua alamat email karyawan.', en: 'Factory-reset the MFP, erasing all staff email directories.' },
  },
  {
    category: 'monitor',
    workType: 'Hardware Diagnosis',
    difficulty: 'Basic',
    priority: 'Normal',
    targetDeviceId: 'marketing_mon_02',
    reporterId: 'mbak_sari',
    reporterName: 'Mbak Sari',
    department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
    location: { id: 'Meja Marketing 02', en: 'Marketing Desk 02', ja: 'マーケティングデスク02', zh: '市场部2号工位' },
    title: { id: 'Monitor Berkedip (Flickering) & Garis Horizontal Saat Desain', en: 'Flickering Monitor & Horizontal Artifacts During Design', ja: 'モニターちらつき（フリッカー）発生', zh: '显示器闪烁与画面横纹' },
    subtitle: { id: 'DIAGNOSA FLICKERING MONITOR, REFRESH RATE & KABEL', en: 'MONITOR FLICKER, REFRESH RATE & CABLE CHECK' },
    glossary: { id: 'Monitor berkedip sering disebabkan kabel DisplayPort/HDMI tertekuk, refresh rate tidak sesuai, atau driver grafis butuh reset.', en: 'Monitor flickering commonly stems from a bent DisplayPort/HDMI cable, mismatched refresh rate, or GPU driver glitch.' },
    description: { id: 'Layar monitor Mbak Sari berkedip setiap beberapa detik saat membuka kanvas desain warna.', en: 'Mbak Sari’s display flickers every few seconds while working in design software.' },
    notes: { id: 'Ganti/kencangkan kabel display berpelindung, atur refresh rate ke 60Hz native, dan reset driver GPU.', en: 'Reseat/swap shielded display cable, set native 60Hz refresh rate, and reset GPU driver.' },
    reporterClue: { id: 'Layarnya bukan mati total, tapi kedip-kedip bikin mata pusing! Kabel di belakang agak ketekuk sih.', en: 'It is not dead, just flickering constantly! The cable behind looks slightly bent.' },
    mentorClue: { id: 'Cek kabel display yang tertekuk, samakan refresh rate native 60Hz, lalu reset driver GPU (Win+Ctrl+Shift+B)!', en: 'Replace/reseat the bent display cable, set native 60Hz refresh rate, and reset the GPU driver!' },
    chronology: [
      { offsetMin: -12, event: { id: 'Layar mulai berkedip hitam singkat setiap 5–10 detik.', en: 'Screen began flickering black briefly every 5–10 seconds.' } },
      { offsetMin: 0, event: { id: 'Tiket diagnosa monitor berkedip masuk ke Helpdesk.', en: 'Flickering monitor ticket logged.' } },
    ],
    initialLog: '[DISP] Sinyal DisplayPort tidak stabil (Link Training Retry). Refresh: 59.94Hz interlace.',
    cards: [
      { title: { id: 'Kabel DisplayPort/HDMI', en: 'Display Cable Shielding' }, bad: { id: 'Tertekuk / Pin Kendor', en: 'Bent / Loose Pin' }, good: { id: 'Kabel Baru Terpasang Rapat ✓', en: 'Shielded Cable Seated ✓' } },
      { title: { id: 'Refresh Rate OSD/OS', en: 'Refresh Rate Config' }, bad: { id: 'Tidak Sinkron (Flicker)', en: 'Desynced (Flickering)' }, good: { id: '1920x1080 @ 60Hz Native ✓', en: '1920x1080 @ 60Hz Native ✓' } },
      { title: { id: 'Driver Grafis (GPU)', en: 'GPU Display Driver' }, bad: { id: 'Buffer Hang', en: 'Buffer Glitch' }, good: { id: 'Driver Reset Normal ✓', en: 'Driver Reset Clean ✓' } },
    ],
    steps: [
      { label: { id: '1. Ganti & Kencangkan Kabel Display Tertekuk', en: '1. Replace & Reseat Bent Display Cable' }, log: { id: '[CABLE] Kabel DisplayPort lama yang tertekuk diganti dengan kabel shielded baru.', en: '[CABLE] Swapped bent DisplayPort cable for a fresh shielded cable.' } },
      { label: { id: '2. Atur Resolusi & Refresh Rate Native 60Hz', en: '2. Set Native 1080p @ 60Hz Refresh Rate' }, log: { id: '[OSD] Refresh rate dikunci ke 60Hz progresif; sinkronisasi stabil.', en: '[OSD] Locked progressive 60Hz native refresh rate.' } },
      { label: { id: '3. Reset Driver GPU (Win+Ctrl+Shift+B)', en: '3. Reset GPU Driver (Win+Ctrl+Shift+B)' }, log: { id: '[GPU] Display driver di-reset bersih. Zero frame drops.', en: '[GPU] Display driver restarted cleanly with zero frame drops.' } },
    ],
    verifyLabel: { id: 'Uji Stabilitas Warna & Layar Tanpa Kedip', en: 'Verify Flicker-Free Display Test' },
    verifyLog: { id: '[OK] Layar stabil sempurna tanpa kedipan atau garis horizontal!', en: '[OK] Display rock-solid with zero flicker or artifacts!' },
    trapLabel: { id: 'Ganti PSU Komputer Tanpa Cek Kabel Monitor', en: 'Replace PC Power Supply Blindly' },
    trapMsg: { id: 'Salah diagnosa! Monitor berkedip bukan disebabkan PSU PC.', en: 'Wrong diagnosis! Monitor flicker is not caused by the PC PSU.' },
    correctReport: { id: 'Ganti kabel display tertekuk, atur refresh rate native 60Hz, reset driver GPU, dan verifikasi layar bebas kedip.', en: 'Replaced bent display cable, set native 60Hz refresh rate, reset GPU driver, and verified flicker-free output.' },
    wrongReport1: { id: 'Mengganti PSU workstation karena layar berkedip.', en: 'Replaced workstation PSU for a flickering monitor.' },
    wrongReport2: { id: 'Menurunkan kecerahan monitor ke 5% agar kedipan tidak terlihat.', en: 'Lowered brightness to 5% to hide the flicker.' },
  },
  {
    category: 'access_request',
    workType: 'Network Troubleshooting',
    difficulty: 'Intermediate',
    priority: 'High',
    targetDeviceId: 'hrd_pc_02',
    reporterId: 'mas_fajar',
    reporterName: 'Mas Fajar',
    department: { id: 'HRD / Admin', en: 'HRD / Admin', ja: '人事・総務部', zh: '人事/行政部' },
    location: { id: 'Meja HRD 03', en: 'HRD Desk 03', ja: '人事部デスク03', zh: '人事部3号工位' },
    title: { id: 'File Sharing Kantor Tidak Bisa Diakses (SMB Error 0x80070035)', en: 'Office File Sharing Unreachable (SMB Error 0x80070035)', ja: '社内ファイル共有アクセス不可（SMBエラー）', zh: '办公文件共享无法访问（SMB错误）' },
    subtitle: { id: 'DIAGNOSA SMB FILE SHARING, FIREWALL & CREDENTIAL', en: 'SMB FILE SHARING, FIREWALL & CREDENTIALS' },
    glossary: { id: 'Error 0x80070035 (Network path not found) pada file sharing sering dipicu profil jaringan berubah ke Public, aturan Firewall SMB terblokir, atau kredensial SMB lama nyangkut.', en: 'Error 0x80070035 (Network path not found) on SMB shares is often caused by Public network profile, blocked SMB firewall rule, or cached credentials.' },
    description: { id: 'Mas Fajar tidak dapat membuka folder sharing \\\\NAS01\\Dokumen_Umum karena muncul Error 0x80070035.', en: 'Mas Fajar cannot reach \\\\NAS01\\Shared_Docs due to SMB Error 0x80070035.' },
    notes: { id: 'Ubah profil jaringan ke Domain/Private, izinkan File & Printer Sharing (SMB 445) pada Firewall internal, dan bersihkan kredensial lama.', en: 'Restore Domain/Private network profile, enable internal SMB 445 firewall rule, and clear stale SMB credentials.' },
    reporterClue: { id: 'Padahal kemarin bisa buka folder sharing kantor, sekarang keluar "The network path was not found (0x80070035)".', en: 'I could open the office shared folder yesterday, now it says "The network path was not found (0x80070035)".' },
    mentorClue: { id: 'Cek profil network (jangan Public!), aktifkan rule SMB internal di Firewall, lalu bersihkan cache kredensial SMB!', en: 'Verify Domain/Private network profile, enable internal SMB Firewall rule, and flush cached SMB credentials!' },
    chronology: [
      { offsetMin: -10, event: { id: 'Windows mendeteksi jaringan sebagai "Public Network" setelah restart.', en: 'Windows switched network profile to "Public Network" after reboot.' } },
      { offsetMin: -4, event: { id: 'Akses ke \\\\NAS01\\Dokumen_Umum gagal (0x80070035).', en: 'Access to \\\\NAS01\\Shared_Docs failed (0x80070035).' } },
      { offsetMin: 0, event: { id: 'Tiket gangguan file sharing dikirim ke IT Support.', en: 'File sharing incident ticket logged.' } },
    ],
    initialLog: '[SMB] Error 0x80070035: Network path not found. Network Profile: Public.',
    cards: [
      { title: { id: 'Profil Jaringan Windows', en: 'Windows Network Profile' }, bad: { id: 'Public (Membatasi Sharing)', en: 'Public (Blocks Sharing)' }, good: { id: 'Domain Network ✓', en: 'Domain Network ✓' } },
      { title: { id: 'Firewall SMB (Port 445)', en: 'SMB Firewall (Port 445)' }, bad: { id: 'Terblokir', en: 'Blocked' }, good: { id: 'Internal LAN Diizinkan ✓', en: 'Internal LAN Allowed ✓' } },
      { title: { id: 'Koneksi Share \\\\NAS01', en: '\\\\NAS01 Share Link' }, bad: { id: '0x80070035 Gagal', en: '0x80070035 Failed' }, good: { id: 'Tersambung SMBv3 ✓', en: 'Connected SMBv3 ✓' } },
    ],
    steps: [
      { label: { id: '1. Kembalikan Profil Jaringan ke Domain Network', en: '1. Restore Network Profile to Domain Network' }, log: { id: '[NET] Profil jaringan dikembalikan dari Public ke Domain (nusantara.local).', en: '[NET] Restored network profile from Public to Domain.' } },
      { label: { id: '2. Aktifkan Rule File & Printer Sharing (SMB 445)', en: '2. Enable Internal File & Printer Sharing (SMB 445)' }, log: { id: '[FW] Rule SMB port 445 hanya untuk subnet LAN kantor diaktifkan.', en: '[FW] Enabled SMB port 445 strictly for corporate LAN subnet.' } },
      { label: { id: '3. Bersihkan Cache Kredensial & Sambungkan Ulang', en: '3. Flush Stale SMB Credentials & Reconnect' }, log: { id: '[SMB] Sesi SMB lama dibersihkan (net use * /delete) dan tersambung via SMBv3.', en: '[SMB] Flushed stale sessions and reconnected over SMBv3.' } },
    ],
    verifyLabel: { id: 'Uji Buka Folder Sharing \\\\NAS01', en: 'Test \\\\NAS01 Shared Folder Access' },
    verifyLog: { id: '[OK] Folder sharing \\\\NAS01\\Dokumen_Umum terbuka cepat dan aman!', en: '[OK] Shared folder \\\\NAS01\\Shared_Docs opened cleanly!' },
    trapLabel: { id: 'Matikan Windows Firewall Sepenuhnya', en: 'Disable Windows Firewall Completely' },
    trapMsg: { id: 'PELANGGARAN KEAMANAN! Jangan pernah mematikan Firewall total — cukup izinkan SMB di jaringan Domain!', en: 'SECURITY VIOLATION! Never disable the entire Firewall — only allow internal Domain SMB!' },
    trapSafety: true,
    correctReport: { id: 'Kembalikan profil jaringan ke Domain, izinkan SMB 445 internal di Firewall, refresh kredensial SMBv3, dan uji buka folder sharing.', en: 'Restored Domain profile, allowed internal SMB 445 in Firewall, refreshed SMBv3 credentials, and verified share access.' },
    wrongReport1: { id: 'Mematikan Windows Firewall sepenuhnya agar folder bisa dibuka.', en: 'Disabled Windows Firewall completely.' },
    wrongReport2: { id: 'Mengaktifkan protokol usang SMBv1 yang rentan ransomware.', en: 'Enabled legacy SMBv1 vulnerable to ransomware.' },
  },
];

function genDynamicCaseTicket(spec: DynamicCaseSpec, id: string, arrivedMinute: number): Ticket {
  return makeTicketShell({
    id,
    category: spec.category,
    workType: spec.workType,
    difficulty: spec.difficulty,
    title: spec.title,
    reporterId: spec.reporterId,
    reporterName: spec.reporterName,
    department: spec.department,
    location: spec.location,
    priority: spec.priority,
    arrivedMinute,
    chronologyOffsets: spec.chronology,
    description: spec.description,
    notes: spec.notes,
    reporterClue: spec.reporterClue,
    mentorClue: spec.mentorClue,
    resolutionOptions: [
      { id: 'opt_dyn_ok', label: spec.correctReport, correct: true },
      { id: 'opt_dyn_bad1', label: spec.wrongReport1, correct: false },
      { id: 'opt_dyn_bad2', label: spec.wrongReport2, correct: false },
    ],
    targetDeviceId: spec.targetDeviceId,
    deviceConfig: {
      scenario: 'dynamic_case',
      caseSubtitle: spec.subtitle,
      caseGlossary: spec.glossary,
      cards: spec.cards,
      steps: spec.steps,
      verifyLabel: spec.verifyLabel,
      verifyLog: spec.verifyLog,
      trapLabel: spec.trapLabel,
      trapMsg: spec.trapMsg,
      trapSafety: Boolean(spec.trapSafety),
      step0Done: false,
      step1Done: false,
      step2Done: false,
      verified: false,
      initialLog: spec.initialLog,
    },
  });
}

const GENERATORS: Array<{
  category: TicketCategory;
  targetDeviceId: string;
  gen: (id: string, arrivedMinute: number) => Ticket;
}> = [
  { category: 'power', targetDeviceId: 'finance_pc_02', gen: genPowerOrHardwareTicket },
  { category: 'printer', targetDeviceId: 'shared_printer', gen: genPrinterTicket },
  { category: 'lan', targetDeviceId: 'marketing_pc_04', gen: genLanCrimpingTicket },
  { category: 'ac', targetDeviceId: 'meeting_ac', gen: genAcTicket },
  { category: 'monitor', targetDeviceId: 'marketing_mon_02', gen: genMonitorTicket },
  { category: 'internet', targetDeviceId: 'finance_pc_01', gen: genInternetTicket },
  { category: 'account', targetDeviceId: 'hrd_pc_01', gen: genAccountTicket },
  { category: 'app_error', targetDeviceId: 'finance_pc_03', gen: genAppErrorTicket },
  { category: 'slow_pc', targetDeviceId: 'marketing_pc_01', gen: genSlowPcTicket },
  { category: 'software_install', targetDeviceId: 'marketing_pc_03', gen: genSoftwareInstallTicket },
  { category: 'access_request', targetDeviceId: 'hrd_pc_02', gen: genAccessRequestTicket },
  { category: 'network_disruption', targetDeviceId: 'server_rack_core', gen: genNetworkDisruptionTicket },
  { category: 'wifi', targetDeviceId: 'wifi_router', gen: genWifiRouterTicket },
  { category: 'floor_jack', targetDeviceId: 'fj_fin_02', gen: (id, min) => genFloorJackTracingTicket(id, min, 'fj_fin_02') },
  { category: 'floor_jack', targetDeviceId: 'fj_mkt_04', gen: (id, min) => genFloorJackTracingTicket(id, min, 'fj_mkt_04') },
  { category: 'floor_jack', targetDeviceId: 'fj_hrd_01', gen: (id, min) => genFloorJackTracingTicket(id, min, 'fj_hrd_01') },
  { category: 'floor_jack', targetDeviceId: 'fj_mtg_03', gen: (id, min) => genFloorJackTracingTicket(id, min, 'fj_mtg_03') },
  ...DYNAMIC_CASES.map((spec) => ({
    category: spec.category,
    targetDeviceId: spec.targetDeviceId,
    gen: (id: string, arrivedMinute: number) => genDynamicCaseTicket(spec, id, arrivedMinute),
  })),
  ...PARAMETRIC_CASE_GENERATORS.map((entry) => ({
    category: entry.category,
    targetDeviceId: entry.targetDeviceId,
    gen: (id: string, arrivedMinute: number) => genDynamicCaseTicket(entry.build(), id, arrivedMinute),
  })),
];

function genFloorJackTracingTicket(
  id: string,
  arrivedMinute: number,
  jackId: 'fj_fin_02' | 'fj_mkt_04' | 'fj_hrd_01' | 'fj_mtg_03',
): Ticket {
  const configs = {
    fj_fin_02: {
      code: 'FJ-FIN-02',
      vlan: 'VLAN 10 (Finance)',
      reporterId: 'bu_rina',
      reporterName: 'Bu Rina',
      department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
      location: { id: 'Wall Jack Finance (FJ-FIN-02)', en: 'Finance Wall Jack (FJ-FIN-02)', ja: '経理部ウォールジャック (FJ-FIN-02)', zh: '财务部墙面网口 (FJ-FIN-02)' },
    },
    fj_mkt_04: {
      code: 'FJ-MKT-04',
      vlan: 'VLAN 20 (Marketing)',
      reporterId: 'pak_budi',
      reporterName: 'Pak Budi',
      department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
      location: { id: 'Wall Jack Marketing (FJ-MKT-04)', en: 'Marketing Wall Jack (FJ-MKT-04)', ja: 'マーケティング部ウォールジャック (FJ-MKT-04)', zh: '市场部墙面网口 (FJ-MKT-04)' },
    },
    fj_hrd_01: {
      code: 'FJ-HRD-01',
      vlan: 'VLAN 30 (HRD/Ops)',
      reporterId: 'pak_dodi',
      reporterName: 'Pak Dodi',
      department: { id: 'HRD', en: 'HRD', ja: '人事部', zh: '人事部' },
      location: { id: 'Wall Jack HRD (FJ-HRD-01)', en: 'HRD Wall Jack (FJ-HRD-01)', ja: '人事部ウォールジャック (FJ-HRD-01)', zh: '人事部墙面网口 (FJ-HRD-01)' },
    },
    fj_mtg_03: {
      code: 'FJ-MTG-03',
      vlan: 'VLAN 30 (HRD/Ops)',
      reporterId: 'maya',
      reporterName: 'Maya',
      department: { id: 'Ruang Meeting', en: 'Meeting Room', ja: '会議室', zh: '会议室' },
      location: { id: 'Wall Jack Ruang Meeting (FJ-MTG-03)', en: 'Meeting Room Wall Jack (FJ-MTG-03)', ja: '会議室ウォールジャック (FJ-MTG-03)', zh: '会议室墙面网口 (FJ-MTG-03)' },
    },
  } as const;

  const c = configs[jackId];
  const patchPanelPort = 1 + Math.floor(Math.random() * 24);
  return makeTicketShell({
    id,
    category: 'floor_jack',
    workType: 'Network Troubleshooting',
    difficulty: 'Intermediate',
    title: {
      id: `Port Wall Jack ${c.code} Mati (No Link) — Lacak & Patch di Ruang Server`,
      en: `Wall Jack ${c.code} Dead (No Link) — Trace & Patch at Server Room`,
      ja: `ウォールジャック ${c.code} リンク断 — サーバールームで探知・パッチ`,
      zh: `墙面网口 ${c.code} 无信号 — 机房寻线与跳线修复`,
    },
    reporterId: c.reporterId,
    reporterName: c.reporterName,
    department: c.department,
    location: c.location,
    priority: 'High',
    arrivedMinute,
    chronologyOffsets: [
      { offsetMin: -18, event: { id: `Perangkat dicolok ke wall jack ${c.code} namun lampu link Ethernet padam.`, en: `Plugged workstation into wall jack ${c.code} but Ethernet link LED stays dark.` } },
      { offsetMin: -7, event: { id: `Label kabel di Patch Panel Ruang Server tidak terbaca — perlu Tone Generator & Probe.`, en: `Patch panel label in Server Room is missing — needs Tone Generator & Inductive Probe.` } },
      { offsetMin: 0, event: { id: 'Tiket pelacakan kabel jaringan masuk ke ServiceDesk Pro.', en: 'Network cable tracing ticket submitted.' } },
    ],
    description: {
      id: `Wall jack RJ45 ${c.code} tidak mendapatkan sinyal link. Pasang Tone Generator di ${c.code}, lacak nomor port di Patch Panel Ruang Server (Rack B) dengan Inductive Probe, lalu patch kabel Cat6 ke port SW-01 yang sehat pada ${c.vlan}.`,
      en: `RJ45 wall jack ${c.code} has no link carrier. Attach the Tone Generator at ${c.code}, trace its termination on Server Room Rack B Patch Panel with the Inductive Probe, and patch a Cat6 cord to an available healthy SW-01 port on ${c.vlan}.`,
      ja: `RJ45ジャック${c.code}がリンク断です。トーンジェネレーターを接続し、サーバールームRack Bのパッチパネルをプローブで特定し、${c.vlan}の正常な空きポートへCat6パッチしてください。`,
      zh: `RJ45 墙面网口 ${c.code} 无链路信号。请在 ${c.code} 夹上寻线发射器，前往机房 B 机柜用感应探测笔定位配线架端口，并使用 Cat6 跳线连接至 ${c.vlan} 的健康可用端口。`,
    },
    notes: {
      id: `SOP: 1) Pasang Toner di ${c.code}, 2) Probe PP-01..PP-24 di Rack B Ruang Server, 3) Patch Cat6 ke port AVAIL ${c.vlan} (hindari port DEAD/DOWN/VLAN salah), 4) Uji Link & Ping 1000 Mbps!`,
      en: `SOP: 1) Clip Toner onto ${c.code}, 2) Probe PP-01..PP-24 at Server Room Rack B, 3) Patch Cat6 to an AVAIL ${c.vlan} port (avoid DEAD/DOWN/wrong VLAN), 4) Run 1000 Mbps Link & Ping Test!`,
    },
    reporterClue: {
      id: `Colokan LAN dinding ${c.code} mati total padahal kabel PC-nya bagus. Kayaknya belum nyambung di rak Ruang Server.`,
      en: `Wall jack ${c.code} is completely dead even with a known-good patch cord. Probably unpatched in the Server Room rack.`,
    },
    mentorClue: {
      id: `Pakai Tone Generator di ${c.code}, lalu sapu Patch Panel PP-01..PP-24 di Rack B pakai Inductive Probe! Hati-hati pilih port Switch: pastikan AVAIL dan sesuai ${c.vlan}!`,
      en: `Clip the Tone Generator on ${c.code}, then sweep Rack B Patch Panel PP-01..PP-24 with the Inductive Probe! Watch the Switch port status: pick AVAIL on ${c.vlan}!`,
    },
    resolutionOptions: [
      {
        id: 'opt_fj_ok',
        label: {
          id: `Pasang Tone Generator di ${c.code}, lacak port Patch Panel dengan Inductive Probe, patch kabel Cat6 ke port SW-01 AVAIL (${c.vlan}), dan lolos uji Link 1000 Mbps & Ping.`,
          en: `Attached Tone Generator on ${c.code}, traced Patch Panel port via Inductive Probe, patched Cat6 to a healthy AVAIL SW-01 port (${c.vlan}), and passed 1000 Mbps Link & Ping test.`,
        },
        correct: true,
      },
      {
        id: 'opt_fj_guest',
        label: {
          id: 'Menyambungkan wall jack ke port VLAN 99 (Guest) tanpa melacak Patch Panel.',
          en: 'Patched wall jack into VLAN 99 (Guest) without tracing the Patch Panel.',
        },
        correct: false,
      },
      {
        id: 'opt_fj_os',
        label: {
          id: 'Menginstal ulang Windows karena wall jack RJ45 tidak terhubung di Ruang Server.',
          en: 'Reinstalled Windows for an unpatched RJ45 wall jack.',
        },
        correct: false,
      },
    ],
    targetDeviceId: jackId,
    deviceConfig: {
      jackCode: c.code,
      requiredVlan: c.vlan,
      patchPanelPort,
      initialLog: `[${id}] ${c.code} NO LINK! Pasang Tone Generator di ${c.code} lalu lacak di Patch Panel Rack B.`,
    },
  });
}

export interface TicketGenContext {
  reputation: number;
  supervisorTrust: number;
  rankIndex: number;
  selectedTrack: 'sysadmin' | 'netadmin' | 'security';
  probationRestricted?: boolean;
  ticketsClosed?: number;
  cyberIncidentsResolved?: number;
  recentCategories?: TicketCategory[];
}

const COMMON_EVERYDAY_CATEGORIES = new Set<TicketCategory>([
  'power',
  'printer',
  'monitor',
  'slow_pc',
  'account',
  'app_error',
  'software_install',
  'wifi',
  'internet',
  'email',
  'floor_jack',
  'file_sharing',
  'meeting_display',
  'office_equipment',
]);

const COMPLEX_INFRA_CATEGORIES = new Set<TicketCategory>([
  'network_disruption',
  'server_infra',
  'security',
  'backup',
  'ups_alarm',
]);

const TRACK_PREFERRED_CATEGORIES: Record<'sysadmin' | 'netadmin' | 'security', Set<TicketCategory>> = {
  sysadmin: new Set<TicketCategory>(['server_infra', 'backup', 'ups_alarm', 'account', 'access_request', 'app_error']),
  netadmin: new Set<TicketCategory>(['lan', 'floor_jack', 'network_disruption', 'wifi', 'internet', 'file_sharing']),
  security: new Set<TicketCategory>(['security', 'access_request', 'account', 'email', 'server_infra']),
};

export function generateProceduralTicket(
  ticketSeq: number,
  arrivedMinute: number,
  busyDeviceIds: Set<string>,
  preferApproachable = false,
  careerCtx?: TicketGenContext,
): Ticket | null {
  let candidates = GENERATORS.filter((g) => !busyDeviceIds.has(g.targetDeviceId));
  if (candidates.length === 0) return null;

  // Anti-repetition: prefer categories not recently spawned so shifts stay varied and replayable
  if (careerCtx?.recentCategories && careerCtx.recentCategories.length > 0) {
    const recentSet = new Set(careerCtx.recentCategories);
    const freshCat = candidates.filter((g) => !recentSet.has(g.category));
    if (freshCat.length > 0) candidates = freshCat;
  }

  if (preferApproachable) {
    const easy = candidates.filter((g) => COMMON_EVERYDAY_CATEGORIES.has(g.category));
    if (easy.length > 0) candidates = easy;
  } else if (careerCtx) {
    const resolvedCount = (careerCtx.ticketsClosed ?? 0) + (careerCtx.cyberIncidentsResolved ?? 0);
    const restricted = Boolean(
      careerCtx.probationRestricted || careerCtx.supervisorTrust < 38 || careerCtx.reputation < 30,
    );
    const isOnboarding = careerCtx.rankIndex === 0 && resolvedCount < 2;
    const isGrowingJunior = !isOnboarding && careerCtx.rankIndex <= 1 && resolvedCount < 5;
    const advancedUnlocked =
      !restricted &&
      (careerCtx.rankIndex >= 1 || resolvedCount >= 4 || (careerCtx.reputation >= 68 && careerCtx.supervisorTrust >= 58));

    if (restricted) {
      // Probation: Maya holds back critical server/security/network-outage tasks until trust recovers
      const safePool = candidates.filter((g) => !COMPLEX_INFRA_CATEGORIES.has(g.category));
      if (safePool.length > 0) candidates = safePool;
    } else if (isOnboarding) {
      // Natural onboarding: early shift starts with everyday helpdesk issues before escalating complexity
      const commonPool = candidates.filter((g) => COMMON_EVERYDAY_CATEGORIES.has(g.category));
      if (commonPool.length > 0 && Math.random() < 0.85) {
        candidates = commonPool;
      } else {
        const starterPool = candidates.filter((g) => !COMPLEX_INFRA_CATEGORIES.has(g.category));
        if (starterPool.length > 0) candidates = starterPool;
      }
    } else if (isGrowingJunior && Math.random() < 0.72) {
      // Growing competence: blend everyday & intermediate multi-step troubleshooting
      const midPool = candidates.filter((g) => !COMPLEX_INFRA_CATEGORIES.has(g.category));
      if (midPool.length > 0) candidates = midPool;
    } else if (advancedUnlocked) {
      // Experienced / promoted staff organically receive complex multi-step, infra, network & security cases
      const trackSet = TRACK_PREFERRED_CATEGORIES[careerCtx.selectedTrack];
      const trackMatches = candidates.filter((g) => trackSet.has(g.category));
      const complexMatches = candidates.filter((g) => COMPLEX_INFRA_CATEGORIES.has(g.category));
      const trackChance = careerCtx.rankIndex >= 3 ? 0.58 : 0.36;
      const complexChance = resolvedCount >= 8 || careerCtx.rankIndex >= 2 ? 0.42 : 0.28;
      if (trackMatches.length > 0 && Math.random() < trackChance) {
        candidates = trackMatches;
      } else if (complexMatches.length > 0 && Math.random() < complexChance) {
        candidates = complexMatches;
      }
    }
  }

  const chosen = pick(candidates);
  const id = `IT-${String(ticketSeq).padStart(3, '0')}`;
  return chosen.gen(id, arrivedMinute);
}

/**
 * Generates a valid, solvable Urgent/High-priority ticket for the End-of-Day Overtime Crisis,
 * favoring diverse departments and device categories so the player must triage across the office.
 */
export function generateOvertimeCrisisTicket(
  ticketSeq: number,
  arrivedMinute: number,
  busyDeviceIds: Set<string>,
  usedCategories: Set<TicketCategory>,
  usedDepartments: Set<string>,
  crisisEndMinute: number,
  forceUrgent: boolean,
): Ticket | null {
  const available = GENERATORS.filter((g) => !busyDeviceIds.has(g.targetDeviceId));
  if (available.length === 0) return null;

  // Prefer generators whose category hasn't appeared in the crisis batch yet
  const freshCategory = available.filter((g) => !usedCategories.has(g.category));
  const pool = freshCategory.length > 0 ? freshCategory : available;

  // Sample up to 6 candidates to find one from an unused department for maximum office spread
  const id = `IT-${String(ticketSeq).padStart(3, '0')}`;
  let bestTicket: Ticket | null = null;
  const shuffled = shuffleList(pool).slice(0, Math.min(6, pool.length));
  for (const genEntry of shuffled) {
    const candidate = genEntry.gen(id, arrivedMinute);
    if (!bestTicket) bestTicket = candidate;
    if (!usedDepartments.has(candidate.department.en)) {
      bestTicket = candidate;
      break;
    }
  }

  if (!bestTicket) return null;

  // Upgrade priority to Urgent or High and align SLA deadline with the overtime crisis window
  bestTicket.priority = forceUrgent || bestTicket.priority === 'Urgent' || Math.random() < 0.45
    ? 'Urgent'
    : 'High';
  bestTicket.mistakeImpact = bestTicket.priority === 'Urgent' ? 1.5 : 1.25;
  bestTicket.deadlineMinute = crisisEndMinute;
  bestTicket.deadlineAt = OfficeClock.formatMinutes(crisisEndMinute);
  bestTicket.isOvertimeCrisis = true;

  return bestTicket;
}
