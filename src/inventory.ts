import { i18n } from './i18n';
import type { LocalizedText } from './types';

export type InventoryCategory =
  | 'ram'
  | 'storage'
  | 'psu'
  | 'motherboard'
  | 'cooling'
  | 'cable'
  | 'network'
  | 'ups'
  | 'printer';

export type PartAvailabilityStatus = 'available' | 'low_stock' | 'reserved' | 'out_of_stock';

export interface InventoryPart {
  id: string;
  name: LocalizedText;
  category: InventoryCategory;
  model: string;
  specs: string;
  compatibility: string;
  compatTag: string; // machine-checked tag e.g. 'DDR4', 'DDR5', 'M2_NVME', 'SATA', 'PSU_ATX', 'PSU_SRV', 'SFP_10G', 'UPS_BAT', 'HDD_RAID', 'TONER', 'HDMI', 'CAT6', 'FAN_PWM'
  serialPrefix: string;
  stock: number;
  reserved: number;
  location: string;
  unitCostIdr: number;
  leadTimeMinutes: number;
}

export type FaultyDisposition = 'faulty' | 'returned' | 'disposed';

export interface FaultyPartRecord {
  id: string;
  serial: string;
  partName: string;
  category: InventoryCategory;
  sourceAssetTag: string;
  removedAt: string;
  reason: string;
  disposition: FaultyDisposition;
}

export type ProcurementUrgency = 'Normal' | 'High' | 'Urgent';
export type ProcurementStatus = 'Pending Finance' | 'Approved - In Transit' | 'Delivered' | 'Rejected';

export interface ProcurementRequest {
  id: string;
  partId: string;
  partName: LocalizedText;
  qty: number;
  assetTag: string;
  reason: string;
  specs: string;
  estimatedCostIdr: number;
  urgency: ProcurementUrgency;
  status: ProcurementStatus;
  submittedAt: string;
  submittedMinute: number;
  etaMinute: number;
  reviewerNote: LocalizedText;
  received: boolean;
}

export interface AssetRepairEntry {
  time: string;
  action: string;
  partsUsed?: string;
  technician: string;
  outcome: 'ok' | 'warn' | 'fault';
}

export interface AssetRecord {
  assetTag: string;
  deviceId: string;
  name: LocalizedText;
  department: LocalizedText;
  location: LocalizedText;
  kind: 'workstation' | 'server' | 'network' | 'printer' | 'power';
  specs: {
    cpu: string;
    motherboard: string;
    ramType: 'DDR4' | 'DDR5' | 'ECC DDR4' | 'N/A';
    ramSpec: string;
    storageSpec: string;
    psuSpec: string;
    gpuSpec: string;
    networkSpec: string;
  };
  condition: 'Healthy' | 'Warning' | 'Faulty';
  repairHistory: AssetRepairEntry[];
}

export function formatIdr(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

export class InventoryProcurementSystem {
  public parts: InventoryPart[] = [];
  public faultyLog: FaultyPartRecord[] = [];
  public requests: ProcurementRequest[] = [];
  public assets: Map<string, AssetRecord> = new Map();
  public itBudgetIdr = 9_500_000;
  public spentBudgetIdr = 0;
  public unnecessarySwaps = 0;
  public wastedCostIdr = 0;

  private reqSeq = 1;
  private faultySeq = 1;
  private serialSeq = 1040;
  private listeners: Array<() => void> = [];

  constructor() {
    this.reset();
  }

  onChange(cb: () => void): () => void {
    this.listeners.push(cb);
    return () => {
      this.listeners = this.listeners.filter((fn) => fn !== cb);
    };
  }

  private emit(): void {
    for (const cb of this.listeners) cb();
  }

  reset(): void {
    this.reqSeq = 1;
    this.faultySeq = 1;
    this.serialSeq = 1040;
    this.itBudgetIdr = 9_500_000;
    this.spentBudgetIdr = 0;
    this.unnecessarySwaps = 0;
    this.wastedCostIdr = 0;
    this.requests = [];
    this.faultyLog = [
      {
        id: 'FLT-000',
        serial: 'SN-RAM-0982',
        partName: 'RAM DDR4 8GB 2666MHz (Legacy)',
        category: 'ram',
        sourceAssetTag: 'AST-FIN-01',
        removedAt: 'Kemarin 16:20',
        reason: 'MemTest86 ECC/Parity Error',
        disposition: 'returned',
      },
    ];

    this.parts = [
      {
        id: 'ram_ddr4_8g',
        name: { id: 'RAM DDR4 8GB 3200MHz', en: 'RAM DDR4 8GB 3200MHz', ja: 'RAM DDR4 8GB 3200MHz', zh: 'DDR4 8GB 3200MHz 内存' },
        category: 'ram',
        model: 'NusaMem ValueRAM 8G',
        specs: '8GB DDR4-3200 CL22 1.2V UDIMM',
        compatibility: 'DDR4 Desktop (Q670 / B660)',
        compatTag: 'DDR4',
        serialPrefix: 'SN-DDR4-',
        stock: 2,
        reserved: 0,
        location: 'Rak IT-A1 (ESD Bin)',
        unitCostIdr: 420_000,
        leadTimeMinutes: 18,
      },
      {
        id: 'ram_ddr5_16g',
        name: { id: 'RAM DDR5 16GB 5200MHz', en: 'RAM DDR5 16GB 5200MHz', ja: 'RAM DDR5 16GB 5200MHz', zh: 'DDR5 16GB 5200MHz 内存' },
        category: 'ram',
        model: 'NusaMem Pro DDR5-5200',
        specs: '16GB DDR5-5200 1.1V UDIMM (288-pin DDR5)',
        compatibility: 'DDR5 Only (Z790 / B760 DDR5 — NOT DDR4)',
        compatTag: 'DDR5',
        serialPrefix: 'SN-DDR5-',
        stock: 1,
        reserved: 0,
        location: 'Rak IT-A1 (ESD Bin)',
        unitCostIdr: 980_000,
        leadTimeMinutes: 20,
      },
      {
        id: 'ssd_sata_512',
        name: { id: 'SSD SATA 512GB 2.5"', en: 'SATA SSD 512GB 2.5"', ja: 'SATA SSD 512GB 2.5インチ', zh: '512GB 2.5寸 SATA 固态硬盘' },
        category: 'storage',
        model: 'NusaDrive S512',
        specs: '512GB 2.5" SATA III 6Gb/s (550MB/s)',
        compatibility: 'SATA 2.5" Bay / Workstation & Server',
        compatTag: 'SATA',
        serialPrefix: 'SN-SATA-',
        stock: 1,
        reserved: 0,
        location: 'Rak IT-A2',
        unitCostIdr: 650_000,
        leadTimeMinutes: 20,
      },
      {
        id: 'ssd_nvme_1tb',
        name: { id: 'SSD NVMe M.2 1TB Gen4', en: 'NVMe M.2 SSD 1TB Gen4', ja: 'NVMe M.2 SSD 1TB Gen4', zh: '1TB M.2 NVMe Gen4 固态硬盘' },
        category: 'storage',
        model: 'NusaDrive NV1000',
        specs: '1TB M.2 2280 PCIe Gen4 x4',
        compatibility: 'M.2 NVMe Key-M Slot',
        compatTag: 'M2_NVME',
        serialPrefix: 'SN-NVME-',
        stock: 1,
        reserved: 0,
        location: 'Rak IT-A2',
        unitCostIdr: 1_150_000,
        leadTimeMinutes: 22,
      },
      {
        id: 'hdd_raid_4tb',
        name: { id: 'Enterprise HDD 4TB SATA (RAID)', en: 'Enterprise RAID HDD 4TB SATA', ja: 'RAID用 4TB Enterprise HDD', zh: '企业级 4TB RAID 机械硬盘' },
        category: 'storage',
        model: 'IronVault Pro 4TB 7200RPM',
        specs: '4TB 3.5" SATA Enterprise Hot-Swap',
        compatibility: 'NAS-01 / APP-01 3.5" Hot-Swap Bay',
        compatTag: 'HDD_RAID',
        serialPrefix: 'SN-RAID-',
        stock: 1,
        reserved: 0,
        location: 'Lemari Server S1',
        unitCostIdr: 1_850_000,
        leadTimeMinutes: 25,
      },
      {
        id: 'psu_500w',
        name: { id: 'PSU 500W 80+ Bronze', en: 'PSU 500W 80+ Bronze', ja: '電源ユニット 500W 80+ Bronze', zh: '500W 80+铜牌 电源' },
        category: 'psu',
        model: 'NusaPower 500B',
        specs: '500W ATX 24-Pin + 8-Pin EPS + SATA',
        compatibility: 'Standard ATX Desktop Case',
        compatTag: 'PSU_ATX',
        serialPrefix: 'SN-PSU5-',
        stock: 1,
        reserved: 0,
        location: 'Rak IT-B1',
        unitCostIdr: 720_000,
        leadTimeMinutes: 20,
      },
      {
        id: 'psu_server_750w',
        name: { id: 'Redundant Server PSU 750W', en: 'Redundant Server PSU 750W', ja: 'サーバー冗長電源 750W', zh: '750W 服务器冗余电源模块' },
        category: 'psu',
        model: 'RackPower 750W Hot-Swap',
        specs: '750W 80+ Platinum 2U Hot-Swap Module',
        compatibility: '2U Rack Server (DC-01 / APP-01)',
        compatTag: 'PSU_SRV',
        serialPrefix: 'SN-SRVP-',
        stock: 0,
        reserved: 0,
        location: 'Lemari Server S2',
        unitCostIdr: 2_350_000,
        leadTimeMinutes: 25,
      },
      {
        id: 'mobo_q670_ddr4',
        name: { id: 'Motherboard Q670M LGA1700 DDR4', en: 'Q670M LGA1700 DDR4 Motherboard', ja: 'マザーボード Q670M LGA1700 DDR4', zh: 'Q670M LGA1700 DDR4 主板' },
        category: 'motherboard',
        model: 'NusaBoard Q670M-Corp',
        specs: 'Micro-ATX LGA1700, 4×DDR4, 2×M.2, 4×SATA',
        compatibility: 'LGA1700 CPU + DDR4 RAM',
        compatTag: 'MOBO_DDR4',
        serialPrefix: 'SN-MOBO-',
        stock: 0,
        reserved: 0,
        location: 'Rak IT-B2',
        unitCostIdr: 2_450_000,
        leadTimeMinutes: 28,
      },
      {
        id: 'cpu_fan_pwm',
        name: { id: 'CPU Cooler & Fan PWM 120mm', en: 'CPU Cooler & 120mm PWM Fan', ja: 'CPUクーラー 120mm PWM', zh: 'CPU 散热器与 120mm PWM 风扇' },
        category: 'cooling',
        model: 'AeroCooler 120-PWM',
        specs: '4-Pin PWM, 120mm Hydraulic Bearing, LGA1700',
        compatibility: 'LGA1700 / Standard Case Fan Mount',
        compatTag: 'FAN_PWM',
        serialPrefix: 'SN-FAN-',
        stock: 2,
        reserved: 0,
        location: 'Rak IT-A3',
        unitCostIdr: 260_000,
        leadTimeMinutes: 15,
      },
      {
        id: 'display_cable_hdmi',
        name: { id: 'Kabel Display HDMI 2.0 / DP', en: 'HDMI 2.0 / DisplayPort Cable', ja: 'HDMI 2.0 / DP ケーブル', zh: 'HDMI 2.0 / DP 显示器线缆' },
        category: 'cable',
        model: 'ProLink Shielded 2m',
        specs: '4K@60Hz Shielded Gold-Plated 2m',
        compatibility: 'HDMI / DisplayPort Monitors',
        compatTag: 'HDMI',
        serialPrefix: 'SN-DISP-',
        stock: 2,
        reserved: 0,
        location: 'Laci Kabel C1',
        unitCostIdr: 140_000,
        leadTimeMinutes: 12,
      },
      {
        id: 'lan_cable_cat6',
        name: { id: 'Kabel LAN Cat6 Patch 3m', en: 'Cat6 LAN Patch Cable 3m', ja: 'Cat6 LANケーブル 3m', zh: '六类 Cat6 网线 3米' },
        category: 'cable',
        model: 'NusaNet Cat6 UTP T568B',
        specs: '1Gbps/10Gbps 250MHz Pure Copper 3m',
        compatibility: 'RJ45 Switch / Patch Panel / NIC',
        compatTag: 'CAT6',
        serialPrefix: 'SN-CAT6-',
        stock: 4,
        reserved: 0,
        location: 'Laci Kabel C2',
        unitCostIdr: 45_000,
        leadTimeMinutes: 10,
      },
      {
        id: 'rj45_connector',
        name: { id: 'Konektor RJ45 Cat6 (Pack 10)', en: 'RJ45 Cat6 Connectors (10-Pack)', ja: 'RJ45 Cat6 コネクタ (10個)', zh: 'RJ45 六类水晶头 (10个装)' },
        category: 'cable',
        model: 'AMP-Style Pass-Through Cat6',
        specs: '8P8C Gold-Plated 50u',
        compatibility: 'Cat6 UTP Cable Crimping',
        compatTag: 'RJ45',
        serialPrefix: 'SN-RJ45-',
        stock: 3,
        reserved: 0,
        location: 'Meja Crimping IT',
        unitCostIdr: 35_000,
        leadTimeMinutes: 10,
      },
      {
        id: 'sfp_module_10g',
        name: { id: 'Modul Fiber SFP+ 10GBASE-SR', en: 'SFP+ 10GBASE-SR Fiber Module', ja: 'SFP+ 10G 光トランシーバ', zh: 'SFP+ 万兆光模块 10GBASE-SR' },
        category: 'network',
        model: 'OptiLink SFP-10G-SR',
        specs: '10Gbps 850nm LC Duplex Multimode',
        compatibility: 'SW-01 / RTR-01 / FW-01 SFP+ Cage',
        compatTag: 'SFP_10G',
        serialPrefix: 'SN-SFP-',
        stock: 1,
        reserved: 0,
        location: 'Lemari Server S1',
        unitCostIdr: 780_000,
        leadTimeMinutes: 20,
      },
      {
        id: 'managed_switch_24p',
        name: { id: 'Managed Switch 24-Port GbE PoE+', en: '24-Port Managed GbE PoE+ Switch', ja: '24ポート マネージドスイッチ', zh: '24口网管型千兆 PoE+ 交换机' },
        category: 'network',
        model: 'NusaSwitch 24G-2SFP+',
        specs: '24×1GbE PoE+ + 2×10G SFP+ L2/L3 Managed',
        compatibility: '19" 1U Server Rack',
        compatTag: 'SW_24P',
        serialPrefix: 'SN-SW24-',
        stock: 0,
        reserved: 0,
        location: 'Gudang Infrastruktur',
        unitCostIdr: 4_800_000,
        leadTimeMinutes: 30,
      },
      {
        id: 'ups_battery_12v',
        name: { id: 'Baterai UPS 12V 9Ah VRLA', en: 'UPS Battery 12V 9Ah VRLA Pack', ja: 'UPS交換バッテリー 12V 9Ah', zh: 'UPS 12V 9Ah 蓄电池组' },
        category: 'ups',
        model: 'PowerSafe VRLA-9A',
        specs: '12V 9Ah Sealed Lead-Acid Hot-Swap Pack',
        compatibility: 'Rack UPS 3000VA (UPS-01)',
        compatTag: 'UPS_BAT',
        serialPrefix: 'SN-UBAT-',
        stock: 0,
        reserved: 0,
        location: 'Lemari Server S2',
        unitCostIdr: 520_000,
        leadTimeMinutes: 18,
      },
      {
        id: 'toner_mfp01',
        name: { id: 'Cartridge Toner Laser MFP-01', en: 'Laser Toner Cartridge MFP-01', ja: 'トナーカートリッジ MFP-01', zh: 'MFP-01 激光打印机碳粉硒鼓' },
        category: 'printer',
        model: 'NusaPrint TN-4500 Black',
        specs: 'High-Yield 8,000 Pages w/ Smart Chip',
        compatibility: 'Shared Printer MFP-01',
        compatTag: 'TONER',
        serialPrefix: 'SN-TNR-',
        stock: 1,
        reserved: 0,
        location: 'Rak IT-C1',
        unitCostIdr: 890_000,
        leadTimeMinutes: 15,
      },
    ];

    this.initAssets();
    this.emit();
  }

  private initAssets(): void {
    this.assets.clear();
    const seed: AssetRecord[] = [
      {
        assetTag: 'AST-FIN-02',
        deviceId: 'finance_pc_02',
        name: { id: 'Workstation Finance #02 (Bu Rina)', en: 'Finance Workstation #02 (Bu Rina)' },
        department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
        location: { id: 'Meja Finance 02', en: 'Finance Desk 02' },
        kind: 'workstation',
        specs: {
          cpu: 'Intel Core i5-12500 (LGA1700)',
          motherboard: 'NusaBoard Q670M-Corp (DDR4)',
          ramType: 'DDR4',
          ramSpec: '2×8GB DDR4-3200 (Slot A2/B2)',
          storageSpec: '512GB M.2 NVMe + 512GB SATA Bay',
          psuSpec: 'NusaPower 500W 80+ Bronze',
          gpuSpec: 'Integrated UHD 770 + PCIe x16 Slot',
          networkSpec: '1GbE LAN (SW-01 Port 04 / VLAN 10)',
        },
        condition: 'Faulty',
        repairHistory: [
          { time: '2026-11-12', action: 'Preventive dust cleaning & BIOS update v2.4', technician: 'Mas Bagas', outcome: 'ok' },
        ],
      },
      {
        assetTag: 'AST-MKT-04',
        deviceId: 'marketing_pc_04',
        name: { id: 'Workstation Marketing #04 (Pak Budi)', en: 'Marketing Workstation #04 (Pak Budi)' },
        department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
        location: { id: 'Meja Marketing 04', en: 'Marketing Desk 04' },
        kind: 'workstation',
        specs: {
          cpu: 'Intel Core i7-12700 (LGA1700)',
          motherboard: 'NusaBoard Q670M-Corp (DDR4)',
          ramType: 'DDR4',
          ramSpec: '2×8GB DDR4-3200 (Slot A2/B2)',
          storageSpec: '1TB M.2 NVMe Gen4',
          psuSpec: 'NusaPower 500W 80+ Bronze',
          gpuSpec: 'NusaGFX RTX-A2000 6GB (Discrete PCIe)',
          networkSpec: '1GbE LAN (SW-01 Port 14 / VLAN 20)',
        },
        condition: 'Warning',
        repairHistory: [
          { time: '2026-10-05', action: 'Installed discrete GPU for creative campaign suite', technician: 'Mas Arif', outcome: 'ok' },
        ],
      },
      {
        assetTag: 'AST-FIN-01',
        deviceId: 'finance_pc_01',
        name: { id: 'Workstation Finance #01 (Pak Hendra)', en: 'Finance Workstation #01 (Pak Hendra)' },
        department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
        location: { id: 'Meja Finance 01', en: 'Finance Desk 01' },
        kind: 'workstation',
        specs: {
          cpu: 'Intel Core i5-12400 (LGA1700)',
          motherboard: 'NusaBoard Q670M-Corp (DDR4)',
          ramType: 'DDR4',
          ramSpec: '2×8GB DDR4-3200',
          storageSpec: '512GB M.2 NVMe',
          psuSpec: 'NusaPower 500W 80+ Bronze',
          gpuSpec: 'Integrated UHD 730',
          networkSpec: '1GbE LAN (SW-01 Port 03 / VLAN 10)',
        },
        condition: 'Healthy',
        repairHistory: [
          { time: '2026-12-29', action: 'Replaced faulty DDR4 DIMM module', partsUsed: 'RAM DDR4 8GB', technician: 'Mas Bagas', outcome: 'ok' },
        ],
      },
      {
        assetTag: 'AST-SRV-DC01',
        deviceId: 'srv_rack_compute',
        name: { id: 'Domain Controller & DNS Server (DC-01)', en: 'Domain Controller & DNS Server (DC-01)' },
        department: { id: 'IT Infrastructure', en: 'IT Infrastructure', ja: 'ITインフラ', zh: 'IT基础设施' },
        location: { id: 'Ruang Server • Rack A (U1-U2)', en: 'Server Room • Rack A (U1-U2)' },
        kind: 'server',
        specs: {
          cpu: 'Dual Xeon Silver 4310 (24-Core)',
          motherboard: 'Enterprise 2U Dual-Socket C621A',
          ramType: 'ECC DDR4',
          ramSpec: '64GB ECC DDR4-3200 RDIMM',
          storageSpec: '2×960GB Enterprise SSD (RAID-1)',
          psuSpec: '2×750W Redundant Hot-Swap PSU',
          gpuSpec: 'BMC / IPMI VGA',
          networkSpec: 'Dual 10GbE SFP+ (10.10.0.53)',
        },
        condition: 'Healthy',
        repairHistory: [
          { time: '2026-12-01', action: 'Monthly AD & DNS zone backup verification', technician: 'Mas Arif', outcome: 'ok' },
        ],
      },
      {
        assetTag: 'AST-SRV-NAS01',
        deviceId: 'srv_rack_nas',
        name: { id: 'Storage & File Server (NAS-01 / APP-01)', en: 'Storage & File Server (NAS-01 / APP-01)' },
        department: { id: 'IT Infrastructure', en: 'IT Infrastructure', ja: 'ITインフラ', zh: 'IT基础设施' },
        location: { id: 'Ruang Server • Rack A (U3-U6)', en: 'Server Room • Rack A (U3-U6)' },
        kind: 'server',
        specs: {
          cpu: 'Xeon E-2388G 8-Core',
          motherboard: 'Enterprise Storage Backplane 4-Bay',
          ramType: 'ECC DDR4',
          ramSpec: '32GB ECC DDR4',
          storageSpec: '4×4TB Enterprise HDD (RAID-5 — 12TB Usable)',
          psuSpec: '2×750W Redundant Hot-Swap PSU',
          gpuSpec: 'BMC Remote Console',
          networkSpec: '10G SFP+ Link (10.10.0.20 / 10.10.0.15)',
        },
        condition: 'Healthy',
        repairHistory: [
          { time: '2026-12-15', action: 'RAID-5 patrol read & SMART scrub passed', technician: 'Mas Arif', outcome: 'ok' },
        ],
      },
      {
        assetTag: 'AST-NET-SW01',
        deviceId: 'server_rack_core',
        name: { id: 'Core Managed Switch SW-01 & Firewall FW-01', en: 'Core Managed Switch SW-01 & Firewall FW-01' },
        department: { id: 'IT Infrastructure', en: 'IT Infrastructure', ja: 'ITインフラ', zh: 'IT基础设施' },
        location: { id: 'Ruang Server • Rack B', en: 'Server Room • Rack B' },
        kind: 'network',
        specs: {
          cpu: 'ASIC L2/L3 Switching Fabric',
          motherboard: 'NusaSwitch 24G-2SFP+ & FortiGate-Style FW-01',
          ramType: 'N/A',
          ramSpec: '4GB Control Plane',
          storageSpec: 'Flash NVRAM Config',
          psuSpec: 'Dual AC Input via UPS-01',
          gpuSpec: 'Serial Console / WebUI',
          networkSpec: '24×1GbE PoE+ & 2×10G SFP+ Fiber Uplink',
        },
        condition: 'Healthy',
        repairHistory: [
          { time: '2026-12-10', action: 'VLAN 10/15/20/30 segmentation audit', technician: 'Mas Arif', outcome: 'ok' },
        ],
      },
      {
        assetTag: 'AST-PWR-UPS01',
        deviceId: 'srv_rack_power',
        name: { id: 'Rack UPS 3000VA & Tower Backup (TOWER-BK01)', en: 'Rack UPS 3000VA & Tower Backup (TOWER-BK01)' },
        department: { id: 'IT Infrastructure', en: 'IT Infrastructure', ja: 'ITインフラ', zh: 'IT基础设施' },
        location: { id: 'Ruang Server • Rack C', en: 'Server Room • Rack C' },
        kind: 'power',
        specs: {
          cpu: 'Online Double-Conversion DSP',
          motherboard: 'UPS-3000VA + Tower Backup Server',
          ramType: 'N/A',
          ramSpec: '3000VA / 2700W Pure Sine',
          storageSpec: '4×12V 9Ah VRLA Battery Bank',
          psuSpec: '220V 16A Dedicated Breaker',
          gpuSpec: 'Front LCD Telemetry',
          networkSpec: 'SNMP Management Card (10.10.0.30)',
        },
        condition: 'Healthy',
        repairHistory: [
          { time: '2026-11-28', action: 'Battery runtime self-test (38 min @ 38% load)', technician: 'Mas Bagas', outcome: 'ok' },
        ],
      },
    ];
    for (const a of seed) {
      this.assets.set(a.assetTag, a);
    }
  }

  getPart(partId: string): InventoryPart | undefined {
    return this.parts.find((p) => p.id === partId);
  }

  getPartStatus(part: InventoryPart): PartAvailabilityStatus {
    const avail = part.stock - part.reserved;
    if (avail <= 0 && part.reserved > 0) return 'reserved';
    if (avail <= 0) return 'out_of_stock';
    if (avail === 1) return 'low_stock';
    return 'available';
  }

  getPartsByCategory(cat: InventoryCategory): InventoryPart[] {
    return this.parts.filter((p) => p.category === cat);
  }

  getAssetByDeviceId(deviceId: string): AssetRecord | undefined {
    const direct = this.assets.get(deviceId);
    if (direct) return direct;
    const hostAlias: Record<string, string> = {
      dc_01: 'AST-SRV-DC01',
      nas_01: 'AST-SRV-NAS01',
      app_01: 'AST-SRV-NAS01',
      fw_01: 'AST-NET-SW01',
      tower_bk01: 'AST-PWR-UPS01',
    };
    if (hostAlias[deviceId]) {
      return this.assets.get(hostAlias[deviceId]);
    }
    for (const a of this.assets.values()) {
      if (a.deviceId === deviceId) return a;
    }
    return undefined;
  }

  logAssetRepair(
    deviceIdOrTag: string,
    entry: AssetRepairEntry,
    newCondition?: AssetRecord['condition'],
  ): void {
    const asset = this.assets.get(deviceIdOrTag) ?? this.getAssetByDeviceId(deviceIdOrTag);
    if (!asset) return;
    asset.repairHistory.unshift(entry);
    if (asset.repairHistory.length > 16) asset.repairHistory.pop();
    if (newCondition) asset.condition = newCondition;
    this.emit();
  }

  /**
   * Consume 1 unit of a spare part from inventory.
   * Returns { ok, serial, costIdr, error }.
   */
  consumePart(
    partId: string,
    deviceIdOrTag: string,
    officeTime: string,
    wasNecessary: boolean,
  ): { ok: boolean; serial?: string; costIdr?: number; error?: string } {
    const part = this.getPart(partId);
    if (!part) return { ok: false, error: 'Part not found' };
    if (part.stock - part.reserved <= 0) {
      return {
        ok: false,
        error:
          i18n.lang === 'id'
            ? `Stok ${i18n.loc(part.name)} HABIS (0)! Ajukan Procurement ke Finance di aplikasi Inventaris & Pengadaan.`
            : `${i18n.loc(part.name)} is OUT OF STOCK (0)! Submit a Procurement Request to Finance in Inventory & Procurement.`,
      };
    }
    part.stock -= 1;
    const serial = `${part.serialPrefix}${this.serialSeq++}`;
    if (!wasNecessary) {
      this.unnecessarySwaps += 1;
      this.wastedCostIdr += part.unitCostIdr;
    }
    this.logAssetRepair(deviceIdOrTag, {
      time: officeTime,
      action: wasNecessary
        ? `Installed ${part.model} (${serial})`
        : `[UNNECESSARY SWAP] Replaced healthy component with ${part.model} (${serial})`,
      partsUsed: `${i18n.loc(part.name)} (${serial})`,
      technician: 'IT Support (You)',
      outcome: wasNecessary ? 'ok' : 'warn',
    });
    this.emit();
    return { ok: true, serial, costIdr: part.unitCostIdr };
  }

  /**
   * Log a removed faulty/old component into the Faulty & Disposal register.
   */
  recordRemovedComponent(
    partName: string,
    category: InventoryCategory,
    sourceAssetTag: string,
    removedAt: string,
    reason: string,
  ): FaultyPartRecord {
    const rec: FaultyPartRecord = {
      id: `FLT-${String(this.faultySeq++).padStart(3, '0')}`,
      serial: `SN-OLD-${this.serialSeq++}`,
      partName,
      category,
      sourceAssetTag,
      removedAt,
      reason,
      disposition: 'faulty',
    };
    this.faultyLog.unshift(rec);
    this.emit();
    return rec;
  }

  setFaultyDisposition(faultyId: string, disposition: FaultyDisposition): boolean {
    const rec = this.faultyLog.find((f) => f.id === faultyId);
    if (!rec) return false;
    rec.disposition = disposition;
    this.emit();
    return true;
  }

  /**
   * Submit a Procurement Request to Finance/Supervisor.
   * Evaluates budget, quantity policy, and urgency.
   */
  submitProcurementRequest(params: {
    partId: string;
    qty: number;
    assetTag: string;
    reason: string;
    urgency: ProcurementUrgency;
    officeTime: string;
    currentMinute: number;
  }): { ok: boolean; request?: ProcurementRequest; message: string } {
    const part = this.getPart(params.partId);
    if (!part) return { ok: false, message: 'Component not found.' };
    const qty = Math.max(1, Math.min(5, Math.floor(params.qty)));
    const cost = part.unitCostIdr * qty;
    const remainingBudget = this.itBudgetIdr - this.spentBudgetIdr;

    const reqId = `PR-${String(this.reqSeq++).padStart(3, '0')}`;
    const trimmedReason = params.reason.trim();
    const leadAdjust =
      params.urgency === 'Urgent'
        ? Math.max(8, Math.round(part.leadTimeMinutes * 0.65))
        : part.leadTimeMinutes;

    let status: ProcurementStatus = 'Approved - In Transit';
    let reviewerNote: LocalizedText = {
      id: `Disetujui Finance (Bu Rina) & Supervisor. PO diterbitkan, estimasi tiba +${leadAdjust} menit.`,
      en: `Approved by Finance (Bu Rina) & Supervisor. PO issued, estimated arrival +${leadAdjust} min.`,
      ja: `経理部および上司により承認されました。発注済み（到着予定 +${leadAdjust}分）。`,
      zh: `财务部与主管已批准采购申请。订单已下达，预计 +${leadAdjust} 分钟到货。`,
    };

    if (trimmedReason.length < 6) {
      status = 'Rejected';
      reviewerNote = {
        id: 'Ditolak Finance: Alasan kerusakan & diagnosa terlalu singkat. Lengkapi justifikasi teknis!',
        en: 'Rejected by Finance: Fault reason/diagnosis is too brief. Provide clear technical justification!',
        ja: '経理部却下：故障理由の記載が不十分です。技術的根拠を記入してください。',
        zh: '财务部驳回：故障原因说明过短，请补充完整技术诊断依据。',
      };
    } else if (qty > 3) {
      status = 'Rejected';
      reviewerNote = {
        id: 'Ditolak Kebijakan: Pembelian >3 unit sekaligus butuh persetujuan Direksi. Ajukan 1–2 unit saja.',
        en: 'Policy Rejected: Ordering >3 units at once requires Director sign-off. Request 1–2 units.',
        ja: '規定により却下：一度に4個以上の発注は役員承認が必要です。1〜2個で申請してください。',
        zh: '政策驳回：单次采购超过3件需总监审批，请申请1-2件。',
      };
    } else if (cost > remainingBudget) {
      status = 'Rejected';
      reviewerNote = {
        id: `Ditolak Anggaran: Estimasi ${formatIdr(cost)} melebihi sisa budget IT (${formatIdr(remainingBudget)}).`,
        en: `Budget Rejected: Estimate ${formatIdr(cost)} exceeds remaining IT budget (${formatIdr(remainingBudget)}).`,
        ja: `予算超過のため却下：見積 ${formatIdr(cost)} が残予算 (${formatIdr(remainingBudget)}) を超えています。`,
        zh: `预算不足驳回：预估金额 ${formatIdr(cost)} 超出剩余 IT 预算 (${formatIdr(remainingBudget)})。`,
      };
    }

    const req: ProcurementRequest = {
      id: reqId,
      partId: part.id,
      partName: part.name,
      qty,
      assetTag: params.assetTag || 'IT-STOCK',
      reason: trimmedReason,
      specs: part.specs,
      estimatedCostIdr: cost,
      urgency: params.urgency,
      status,
      submittedAt: params.officeTime,
      submittedMinute: params.currentMinute,
      etaMinute: params.currentMinute + leadAdjust,
      reviewerNote,
      received: false,
    };

    if (status === 'Approved - In Transit') {
      this.spentBudgetIdr += cost;
    }

    this.requests.unshift(req);
    this.emit();

    return {
      ok: status === 'Approved - In Transit',
      request: req,
      message: i18n.loc(reviewerNote),
    };
  }

  /**
   * Tick procurement deliveries against current office clock minute.
   * Returns newly delivered requests so notifications can fire.
   */
  updateDeliveries(currentMinute: number): ProcurementRequest[] {
    const arrived: ProcurementRequest[] = [];
    for (const req of this.requests) {
      if (req.status === 'Approved - In Transit' && currentMinute >= req.etaMinute) {
        req.status = 'Delivered';
        arrived.push(req);
      }
    }
    if (arrived.length > 0) this.emit();
    return arrived;
  }

  /**
   * Receive a delivered procurement order into live Inventory stock.
   */
  receiveDeliveredRequest(reqId: string, officeTime: string): { ok: boolean; partName?: string; qty?: number } {
    const req = this.requests.find((r) => r.id === reqId);
    if (!req || req.status !== 'Delivered' || req.received) {
      return { ok: false };
    }
    const part = this.getPart(req.partId);
    if (!part) return { ok: false };
    part.stock += req.qty;
    req.received = true;
    this.logAssetRepair(req.assetTag, {
      time: officeTime,
      action: `Procurement ${req.id} received (+${req.qty} ${part.model}) into ${part.location}`,
      technician: 'IT Support (You)',
      outcome: 'ok',
    });
    this.emit();
    return { ok: true, partName: i18n.loc(part.name), qty: req.qty };
  }

  /**
   * Expedite an in-transit procurement (express courier simulation) if player wants immediate arrival
   * or during testing/verification.
   */
  expediteDelivery(reqId: string): boolean {
    const req = this.requests.find((r) => r.id === reqId);
    if (!req || req.status !== 'Approved - In Transit') return false;
    req.status = 'Delivered';
    this.emit();
    return true;
  }

  getPendingDeliveryCount(): number {
    return this.requests.filter((r) => r.status === 'Delivered' && !r.received).length;
  }

  /**
   * Daily corporate IT procurement rollover when starting the next workday:
   * - Completes any in-transit POs from yesterday (overnight courier arrived by 08:00)
   * - Replenishes daily IT operational procurement allowance (resets spentBudgetIdr = 0 within the Rp 9.5M daily cap)
   */
  onNewWorkday(): { deliveredOvernight: number; replenishedBudgetIdr: number } {
    let deliveredOvernight = 0;
    for (const req of this.requests) {
      if (req.status === 'Approved - In Transit') {
        req.status = 'Delivered';
        deliveredOvernight += 1;
      }
    }
    this.spentBudgetIdr = 0;
    this.emit();
    return {
      deliveredOvernight,
      replenishedBudgetIdr: this.itBudgetIdr,
    };
  }

  exportState(): {
    itBudgetIdr: number;
    spentBudgetIdr: number;
    unnecessarySwaps: number;
    wastedCostIdr: number;
    reqSeq: number;
    faultySeq: number;
    serialSeq: number;
    partStocks: Record<string, { stock: number; reserved: number }>;
    requests: ProcurementRequest[];
    faultyLog: FaultyPartRecord[];
    assetStates: Record<string, { condition: AssetRecord['condition']; repairHistory: AssetRepairEntry[] }>;
  } {
    const partStocks: Record<string, { stock: number; reserved: number }> = {};
    for (const p of this.parts) {
      partStocks[p.id] = { stock: p.stock, reserved: p.reserved };
    }
    const assetStates: Record<
      string,
      { condition: AssetRecord['condition']; repairHistory: AssetRepairEntry[] }
    > = {};
    for (const [tag, a] of this.assets.entries()) {
      assetStates[tag] = {
        condition: a.condition,
        repairHistory: a.repairHistory.slice(0, 12),
      };
    }
    return {
      itBudgetIdr: this.itBudgetIdr,
      spentBudgetIdr: this.spentBudgetIdr,
      unnecessarySwaps: this.unnecessarySwaps,
      wastedCostIdr: this.wastedCostIdr,
      reqSeq: this.reqSeq,
      faultySeq: this.faultySeq,
      serialSeq: this.serialSeq,
      partStocks,
      requests: this.requests.slice(0, 24),
      faultyLog: this.faultyLog.slice(0, 24),
      assetStates,
    };
  }

  hydrateState(saved: unknown): void {
    if (!saved || typeof saved !== 'object') return;
    const raw = saved as Partial<ReturnType<InventoryProcurementSystem['exportState']>>;
    if (Number.isFinite(raw.itBudgetIdr) && Number(raw.itBudgetIdr) > 0) {
      this.itBudgetIdr = Number(raw.itBudgetIdr);
    }
    if (Number.isFinite(raw.spentBudgetIdr) && Number(raw.spentBudgetIdr) >= 0) {
      this.spentBudgetIdr = Math.min(this.itBudgetIdr, Number(raw.spentBudgetIdr));
    }
    if (Number.isFinite(raw.unnecessarySwaps) && Number(raw.unnecessarySwaps) >= 0) {
      this.unnecessarySwaps = Math.floor(Number(raw.unnecessarySwaps));
    }
    if (Number.isFinite(raw.wastedCostIdr) && Number(raw.wastedCostIdr) >= 0) {
      this.wastedCostIdr = Number(raw.wastedCostIdr);
    }
    if (Number.isFinite(raw.reqSeq) && Number(raw.reqSeq) >= 1) {
      this.reqSeq = Math.floor(Number(raw.reqSeq));
    }
    if (Number.isFinite(raw.faultySeq) && Number(raw.faultySeq) >= 1) {
      this.faultySeq = Math.floor(Number(raw.faultySeq));
    }
    if (Number.isFinite(raw.serialSeq) && Number(raw.serialSeq) >= 1) {
      this.serialSeq = Math.floor(Number(raw.serialSeq));
    }
    if (raw.partStocks && typeof raw.partStocks === 'object') {
      for (const p of this.parts) {
        const st = raw.partStocks[p.id];
        if (st && typeof st === 'object') {
          if (Number.isFinite(st.stock) && Number(st.stock) >= 0) p.stock = Math.floor(Number(st.stock));
          if (Number.isFinite(st.reserved) && Number(st.reserved) >= 0) {
            p.reserved = Math.floor(Number(st.reserved));
          }
        }
      }
    }
    if (Array.isArray(raw.requests)) {
      const seen = new Set<string>();
      this.requests = raw.requests
        .filter((r) => {
          if (!r || typeof r !== 'object' || !r.id || seen.has(r.id)) return false;
          seen.add(r.id);
          return true;
        })
        .slice(0, 24);
    }
    if (Array.isArray(raw.faultyLog)) {
      const seen = new Set<string>();
      this.faultyLog = raw.faultyLog
        .filter((f) => {
          if (!f || typeof f !== 'object' || !f.id || seen.has(f.id)) return false;
          seen.add(f.id);
          return true;
        })
        .slice(0, 24);
    }
    if (raw.assetStates && typeof raw.assetStates === 'object') {
      for (const [tag, a] of this.assets.entries()) {
        const st = raw.assetStates[tag];
        if (!st || typeof st !== 'object') continue;
        if (st.condition === 'Healthy' || st.condition === 'Warning' || st.condition === 'Faulty') {
          a.condition = st.condition;
        }
        if (Array.isArray(st.repairHistory)) {
          a.repairHistory = st.repairHistory.slice(0, 12);
        }
      }
    }
    this.emit();
  }
}
