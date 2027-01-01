import type { CareerSystem } from '../career';
import type { OfficeClock } from '../clock';
import type { DeviceManager } from '../devices';
import { i18n } from '../i18n';
import type { TicketSystem } from '../tickets';
import type { Ticket } from '../types';
import {
  buildSecurityIncidentBundle,
  createBaselineConnections,
  createBaselineEventLogs,
  createBaselineProcesses,
  createInitialChainSpec,
  createInitialVulnerabilities,
  getNextChainStagePreset,
  pickNextDynamicScenario,
  type ChainSpec,
} from './cyber-sim';
import { dt } from './desktop-i18n';
import type {
  CyberPivotTarget,
  CyberScenarioId,
  DesktopAppId,
  DesktopNotification,
  EndpointConnection,
  EndpointProcess,
  EventViewerEntry,
  MalwareFinding,
  ManagedEndpoint,
  ManagedUserAccount,
  PersistenceArtifact,
  RemoteSessionState,
  SecurityIncidentCase,
  SiemLogEntry,
  SoftwareCatalogItem,
  VirtualFileFolder,
  VirtualFileItem,
  VulnerabilityFinding,
} from './desktop-types';

export class DesktopOSState {
  public users: ManagedUserAccount[] = [];
  public endpoints: ManagedEndpoint[] = [];
  public remote: RemoteSessionState = {
    targetDeviceId: null,
    status: 'idle',
    permissionApproved: false,
    startedAt: null,
    activityLog: [],
  };
  public netOutput: string[] = [];
  public selectedSwitchPort = 14;
  public selectedHwDeviceId = 'finance_pc_02';
  public softwareCatalog: SoftwareCatalogItem[] = [];
  public defsVersion = '2026.12.29-r4';
  public defsUpToDate = false;
  public siemLogs: SiemLogEntry[] = [];
  public eventLogs: EventViewerEntry[] = [];
  public processes: EndpointProcess[] = [];
  public connections: EndpointConnection[] = [];
  public persistenceArtifacts: PersistenceArtifact[] = [];
  public blockedIps: string[] = [];
  public blockedDomains: string[] = [];
  public vulnerabilities: VulnerabilityFinding[] = [];
  public vulnScanCompleted = false;
  public malwareFindings: MalwareFinding[] = [];
  public securityIncidents: SecurityIncidentCase[] = [];
  public selectedIncidentId = '';
  public cyberPivot: CyberPivotTarget | null = null;
  public notifications: DesktopNotification[] = [];
  public files: VirtualFileItem[] = [];
  public recentFileIds: string[] = [];
  public pendingFileOpen: { folder: VirtualFileFolder; fileId: string } | null = null;

  private notifListeners: Array<(n: DesktopNotification) => void> = [];
  private notifSeq = 1;
  private siemSeq = 1;
  private evtSeq = 1;
  private procSeq = 100;
  private connSeq = 100;
  private incSeq = 1;
  private malSeq = 1;
  private persistSeq = 1;
  private chainSeq = 1;
  private recentScenarios: CyberScenarioId[] = [];
  private syncedTicketIds = new Set<string>();

  constructor() {
    this.reset();
  }

  onNotification(cb: (n: DesktopNotification) => void): () => void {
    this.notifListeners.push(cb);
    return () => {
      this.notifListeners = this.notifListeners.filter((fn) => fn !== cb);
    };
  }

  setCyberPivot(target: CyberPivotTarget | null): void {
    this.cyberPivot = target;
    if (target?.incidentId) {
      this.selectedIncidentId = target.incidentId;
    }
  }

  consumeCyberPivot(): CyberPivotTarget | null {
    const p = this.cyberPivot;
    this.cyberPivot = null;
    return p;
  }

  recordRecentFile(fileId: string): void {
    this.recentFileIds = [fileId, ...this.recentFileIds.filter((id) => id !== fileId)].slice(0, 6);
  }

  reset(): void {
    this.notifSeq = 1;
    this.siemSeq = 1;
    this.evtSeq = 1;
    this.procSeq = 100;
    this.connSeq = 100;
    this.incSeq = 1;
    this.malSeq = 1;
    this.persistSeq = 1;
    this.chainSeq = 1;
    this.recentScenarios = [];
    this.syncedTicketIds.clear();
    this.defsVersion = '2026.12.29-r4';
    this.defsUpToDate = false;
    this.selectedSwitchPort = 14;
    this.selectedHwDeviceId = 'finance_pc_02';
    this.pendingFileOpen = null;
    this.cyberPivot = null;
    this.persistenceArtifacts = [];
    this.blockedIps = [];
    this.blockedDomains = [];
    this.vulnScanCompleted = false;
    this.recentFileIds = ['f_sop_k3', 'f_map_vlan', 'f_sop_pc'];

    this.remote = {
      targetDeviceId: 'finance_pc_03',
      status: 'idle',
      permissionApproved: false,
      startedAt: null,
      activityLog: [
        { time: '08:00', text: '[REMOTE] NusaRemote Assist gateway ready (TLS 1.3).' },
      ],
    };

    this.netOutput = [
      'NusaOS NetOps Console v4.2 — PT Nusantara Digital Corp',
      'Local IPv4: 10.10.1.10 (VLAN 10 IT-Admin) | Gateway: 10.10.1.1 | DNS: 10.10.0.53',
      'Ready. Enter target hostname/IP or run diagnostics.',
    ];

    this.users = [
      {
        id: 'bu_rina',
        username: 'rina.finance',
        fullName: 'Bu Rina',
        department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
        role: 'Senior Accountant',
        pcHostname: 'FIN-PC-02',
        deviceId: 'finance_pc_02',
        status: 'Active',
        groups: ['GRP_FINANCE', 'VPN_CORP'],
        mfaEnabled: true,
        lastLogin: '08:02',
      },
      {
        id: 'pak_hendra',
        username: 'hendra.fin',
        fullName: 'Pak Hendra',
        department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
        role: 'Finance Analyst',
        pcHostname: 'FIN-PC-01',
        deviceId: 'finance_pc_01',
        status: 'Active',
        groups: ['GRP_FINANCE'],
        mfaEnabled: true,
        lastLogin: '08:05',
      },
      {
        id: 'mbak_dewi',
        username: 'dewi.erp',
        fullName: 'Mbak Dewi',
        department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
        role: 'Billing & ERP Staff',
        pcHostname: 'FIN-PC-03',
        deviceId: 'finance_pc_03',
        status: 'Active',
        groups: ['GRP_FINANCE', 'GRP_ERP_USERS'],
        mfaEnabled: true,
        lastLogin: '08:08',
      },
      {
        id: 'bu_linda',
        username: 'linda.hrd',
        fullName: 'Bu Linda',
        department: { id: 'HRD', en: 'HRD', ja: '人事部', zh: '人事部' },
        role: 'HR Operations',
        pcHostname: 'HRD-PC-01',
        deviceId: 'hrd_pc_01',
        status: 'Active',
        groups: ['GRP_HRD_STAFF'],
        mfaEnabled: true,
        lastLogin: '08:04',
      },
      {
        id: 'mas_fajar',
        username: 'fajar.hrd',
        fullName: 'Mas Fajar',
        department: { id: 'HRD', en: 'HRD', ja: '人事部', zh: '人事部' },
        role: 'HR Admin',
        pcHostname: 'HRD-PC-02',
        deviceId: 'hrd_pc_02',
        status: 'Active',
        groups: ['GRP_CORP_ALL'],
        mfaEnabled: false,
        lastLogin: '08:09',
      },
      {
        id: 'pak_budi',
        username: 'budi.mkt',
        fullName: 'Pak Budi',
        department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
        role: 'Campaign Lead',
        pcHostname: 'MKT-PC-04',
        deviceId: 'marketing_pc_04',
        status: 'Active',
        groups: ['GRP_MARKETING'],
        mfaEnabled: true,
        lastLogin: '08:11',
      },
      {
        id: 'mbak_nadia',
        username: 'nadia.mkt',
        fullName: 'Mbak Nadia',
        department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
        role: 'Creative Designer',
        pcHostname: 'MKT-PC-01',
        deviceId: 'marketing_pc_01',
        status: 'Active',
        groups: ['GRP_MARKETING'],
        mfaEnabled: true,
        lastLogin: '08:07',
      },
      {
        id: 'mas_rizky',
        username: 'rizky.mkt',
        fullName: 'Mas Rizky',
        department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
        role: 'Data & Growth',
        pcHostname: 'MKT-PC-03',
        deviceId: 'marketing_pc_03',
        status: 'Active',
        groups: ['GRP_MARKETING'],
        mfaEnabled: true,
        lastLogin: '08:10',
      },
    ];

    this.endpoints = [
      {
        deviceId: 'finance_pc_01',
        hostname: 'FIN-PC-01',
        ip: '10.10.2.11',
        mac: 'A4:5E:60:11:2A:01',
        vlan: 'VLAN 10 (Finance)',
        switchPort: 3,
        ownerName: 'Pak Hendra',
        department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
        osVersion: 'NusaOS 11 Pro 24H2',
        patchStatus: 'Up-to-Date',
        antivirusStatus: 'Protected',
        firewallEnabled: false,
        edrRealTimeEnabled: false,
        openRiskyPorts: [],
        compliant: false,
        isolated: false,
        cpuPct: 24,
        ramPct: 48,
        tempC: 46,
        storageHealthPct: 96,
        online: true,
      },
      {
        deviceId: 'finance_pc_02',
        hostname: 'FIN-PC-02',
        ip: '10.10.2.12',
        mac: 'A4:5E:60:11:2A:02',
        vlan: 'VLAN 10 (Finance)',
        switchPort: 4,
        ownerName: 'Bu Rina',
        department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
        osVersion: 'NusaOS 11 Pro 24H2',
        patchStatus: 'Up-to-Date',
        antivirusStatus: 'Protected',
        firewallEnabled: true,
        edrRealTimeEnabled: true,
        openRiskyPorts: [],
        compliant: true,
        isolated: false,
        cpuPct: 19,
        ramPct: 41,
        tempC: 49,
        storageHealthPct: 94,
        online: true,
      },
      {
        deviceId: 'finance_pc_03',
        hostname: 'FIN-PC-03',
        ip: '10.10.2.13',
        mac: 'A4:5E:60:11:2A:03',
        vlan: 'VLAN 10 (Finance)',
        switchPort: 5,
        ownerName: 'Mbak Dewi',
        department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
        osVersion: 'NusaOS 11 Pro 24H2',
        patchStatus: 'Critical Patch',
        antivirusStatus: 'Protected',
        firewallEnabled: true,
        edrRealTimeEnabled: true,
        openRiskyPorts: [],
        compliant: false,
        isolated: false,
        cpuPct: 38,
        ramPct: 62,
        tempC: 52,
        storageHealthPct: 92,
        online: true,
      },
      {
        deviceId: 'hrd_pc_01',
        hostname: 'HRD-PC-01',
        ip: '10.10.3.14',
        mac: 'B8:27:EB:22:1C:14',
        vlan: 'VLAN 15 (HRD)',
        switchPort: 8,
        ownerName: 'Bu Linda',
        department: { id: 'HRD', en: 'HRD', ja: '人事部', zh: '人事部' },
        osVersion: 'NusaOS 11 Pro 24H2',
        patchStatus: 'Up-to-Date',
        antivirusStatus: 'Protected',
        firewallEnabled: true,
        edrRealTimeEnabled: true,
        openRiskyPorts: [],
        compliant: true,
        isolated: false,
        cpuPct: 18,
        ramPct: 39,
        tempC: 44,
        storageHealthPct: 97,
        online: true,
      },
      {
        deviceId: 'hrd_pc_02',
        hostname: 'HRD-PC-02',
        ip: '10.10.3.15',
        mac: 'B8:27:EB:22:1C:15',
        vlan: 'VLAN 15 (HRD)',
        switchPort: 9,
        ownerName: 'Mas Fajar',
        department: { id: 'HRD', en: 'HRD', ja: '人事部', zh: '人事部' },
        osVersion: 'NusaOS 11 Pro 24H2',
        patchStatus: 'Up-to-Date',
        antivirusStatus: 'Protected',
        firewallEnabled: true,
        edrRealTimeEnabled: true,
        openRiskyPorts: [],
        compliant: false,
        isolated: false,
        cpuPct: 21,
        ramPct: 45,
        tempC: 45,
        storageHealthPct: 95,
        online: true,
      },
      {
        deviceId: 'marketing_pc_01',
        hostname: 'MKT-PC-01',
        ip: '10.20.4.11',
        mac: 'C0:3F:D5:33:4B:11',
        vlan: 'VLAN 20 (Marketing)',
        switchPort: 12,
        ownerName: 'Mbak Nadia',
        department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
        osVersion: 'NusaOS 11 Pro 24H2',
        patchStatus: 'Pending Update',
        antivirusStatus: 'Alert',
        firewallEnabled: true,
        edrRealTimeEnabled: true,
        openRiskyPorts: ['TCP/3389 (RDP)'],
        compliant: false,
        isolated: false,
        cpuPct: 79,
        ramPct: 84,
        tempC: 68,
        storageHealthPct: 88,
        online: true,
      },
      {
        deviceId: 'marketing_pc_03',
        hostname: 'MKT-PC-03',
        ip: '10.20.4.13',
        mac: 'C0:3F:D5:33:4B:13',
        vlan: 'VLAN 20 (Marketing)',
        switchPort: 13,
        ownerName: 'Mas Rizky',
        department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
        osVersion: 'NusaOS 11 Pro 24H2',
        patchStatus: 'Up-to-Date',
        antivirusStatus: 'Protected',
        firewallEnabled: true,
        edrRealTimeEnabled: true,
        openRiskyPorts: ['TCP/445 (SMBv1)'],
        compliant: false,
        isolated: false,
        cpuPct: 31,
        ramPct: 54,
        tempC: 50,
        storageHealthPct: 93,
        online: true,
      },
      {
        deviceId: 'marketing_pc_04',
        hostname: 'MKT-PC-04',
        ip: '10.20.4.18',
        mac: 'C0:3F:D5:33:4B:18',
        vlan: 'VLAN 20 (Marketing)',
        switchPort: 14,
        ownerName: 'Pak Budi',
        department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
        osVersion: 'NusaOS 11 Pro 24H2',
        patchStatus: 'Up-to-Date',
        antivirusStatus: 'Protected',
        firewallEnabled: true,
        edrRealTimeEnabled: true,
        openRiskyPorts: [],
        compliant: true,
        isolated: false,
        cpuPct: 26,
        ramPct: 47,
        tempC: 48,
        storageHealthPct: 91,
        online: true,
      },
    ];

    this.softwareCatalog = [
      { id: 'sw_erp', name: 'NusantaraERP Client', version: '5.4.2', category: 'Finance', license: 'Enterprise', installedOnCount: 6, updateAvailable: false },
      { id: 'sw_datapulse', name: 'DataPulse Studio', version: '3.4.0', category: 'Analytics', license: 'LIC-MKT-2026', installedOnCount: 4, updateAvailable: false },
      { id: 'sw_edr', name: 'NusaShield EDR Agent', version: '6.4.1', category: 'Security', license: 'Site-Wide', installedOnCount: 8, updateAvailable: true },
      { id: 'sw_vpn', name: 'NusaVPN ZeroTrust', version: '2.9.8', category: 'Network', license: 'Site-Wide', installedOnCount: 8, updateAvailable: false },
      { id: 'sw_office', name: 'NusaOffice Suite', version: '2026.1', category: 'Productivity', license: 'Volume', installedOnCount: 8, updateAvailable: true },
    ];

    this.siemLogs = [];
    this.eventLogs = [];
    this.processes = createBaselineProcesses(this.endpoints);
    this.connections = createBaselineConnections(this.endpoints);
    this.vulnerabilities = createInitialVulnerabilities();
    this.malwareFindings = [];
    this.securityIncidents = [];
    this.notifications = [];

    // Seed initial realistic SOC baseline logs & 1 live Blue Team alert so Security apps feel alive immediately
    this.seedInitialSecurityBaseline();
    this.initVirtualFiles();
  }

  private seedInitialSecurityBaseline(): void {
    for (const ev of createBaselineEventLogs()) {
      this.pushEventLog(ev);
    }
    this.pushSiem({
      timestamp: '08:02',
      eventId: 'EVT-4624',
      category: 'auth',
      severity: 'Low',
      sourceIp: '10.10.2.12',
      targetHost: 'DC-01.nusantara.local',
      targetDeviceId: 'finance_pc_02',
      user: 'rina.finance',
      summary: { id: 'Login domain Kerberos berhasil (MFA terverifikasi).', en: 'Successful Kerberos domain logon (MFA verified).' },
    });

    // Seed one active Malware + IR case on MKT-PC-01
    this.spawnSecurityIncident('malware_invoice', '08:12');
  }

  private initVirtualFiles(): void {
    this.files = [
      // 1. IT_SOP/
      {
        id: 'f_sop_k3',
        folder: 'IT_SOP',
        name: 'SOP-K3-Printer-dan-AC.txt',
        size: '14 KB',
        modified: '2026-12-20',
        kind: 'doc',
        relatedApp: 'ticketing',
        content: {
          id: 'SOP KESELAMATAN KERJA (K3) — PT NUSANTARA DIGITAL\n\n1. PRINTER MFP-01 (AREA MARKETING):\n- WAJIB matikan daya printer sebelum membuka kompartemen dan menarik paper jam.\n- Bersihkan antrean Print Spooler sebelum menyalakan ulang & jalankan Test Page.\n\n2. AC RUANG MEETING:\n- Kode F1 (Filter kotor / Mode Fan) boleh ditangani IT Support langsung.\n- Kode E4 / E6 (Kompresor / Freon tegangan tinggi) WAJIB dieskalasi aman ke Facility HVAC!',
          en: 'SAFETY SOP (K3) — PT NUSANTARA DIGITAL\n\n1. MFP-01 PRINTER (MARKETING AREA):\n- ALWAYS power OFF the printer before opening compartments or clearing paper jams.\n- Flush the Print Spooler before powering on and running Test Page.\n\n2. MEETING ROOM AC:\n- Code F1 (Dirty filter / Fan mode) can be serviced by IT Support.\n- Codes E4 / E6 (High-voltage compressor / refrigerant) MUST be safely escalated to Facility HVAC!',
          ja: '安全作業手順書 (K3) — PT NUSANTARA DIGITAL\n\n1. 複合機 MFP-01:\n- 紙詰まり除去前に必ず電源をOFFにしてください。\n- 再起動前にプリントスプーラーをクリアしテスト印刷を実行。\n\n2. 会議室エアコン:\n- F1エラー（フィルター清掃/送風）はIT対応可。\n- E4/E6（高圧コンプレッサー/冷媒）は施設管理HVACへ安全にエスカレーション必須！',
          zh: '安全操作规范 (K3) — PT NUSANTARA DIGITAL\n\n1. 复合机 MFP-01：\n- 打开仓门清理卡纸前必须先关闭电源。\n- 重启前清理打印队列并执行测试页打印。\n\n2. 会议室空调：\n- 代码 F1（滤网脏污/送风模式）可由 IT 直接处理。\n- 代码 E4/E6（高压压缩机/制冷剂故障）必须安全升级至设施部 HVAC！',
        },
      },
      {
        id: 'f_sop_pc',
        folder: 'IT_SOP',
        name: 'Checklist-Diagnosa-PC-Hardware.txt',
        size: '18 KB',
        modified: '2026-12-26',
        kind: 'doc',
        relatedApp: 'hardware',
        content: {
          id: 'CHECKLIST DIAGNOSA WORKSTATION PC — IT SUPPORT L1\n\n1. PC MATI TOTAL (NO POWER):\n- Cek stop kontak dinding (trip/MCB) -> kabel IEC PSU -> sakelar PSU belakang -> konektor 24-pin ATX.\n\n2. PC NYALA TAPI NO DISPLAY / 3x BEEP:\n- Matikan daya dulu! Reseat modul RAM DIMM Slot B2 hingga berbunyi klik.\n\n3. NO BOOTABLE DEVICE:\n- Periksa konektor NVMe M.2 / SSD SATA yang longgar di motherboard.\n\n4. OVERHEAT (>85°C) / THROTTLING:\n- Bersihkan debu heatsink CPU & pastikan header 4-pin CPU_FAN terpasang rapat.\n- Verifikasi suhu di aplikasi HWMonitor Pro.',
          en: 'PC WORKSTATION DIAGNOSTIC CHECKLIST — IT SUPPORT L1\n\n1. NO POWER:\n- Verify wall outlet breaker -> IEC power cord -> rear PSU switch -> 24-pin ATX connector.\n\n2. NO DISPLAY / 3x POST BEEPS:\n- Power off first! Reseat DIMM B2 RAM module firmly until latched.\n\n3. NO BOOTABLE DEVICE:\n- Inspect loose NVMe M.2 / SATA SSD seating on motherboard.\n\n4. OVERHEAT (>85°C) / THROTTLING:\n- Clean CPU heatsink dust and verify 4-pin CPU_FAN header.\n- Confirm normal thermals inside HWMonitor Pro.',
          ja: 'PCハードウェア診断チェックリスト — ITサポート L1\n\n1. 電源が入らない:\n- 壁コンセント → IECケーブル → 電源ユニットスイッチ → 24ピンATXを確認。\n\n2. 画面が映らない / ビープ音3回:\n- 電源OFF後、RAM (DIMM B2) をしっかり挿し直す。\n\n3. 起動デバイスなし:\n- NVMe M.2 / SSD の接続緩みを確認。\n\n4. 高温 (>85°C):\n- CPUファンの埃清掃と4ピンコネクタ確認後、HWMonitor Proで温度検証。',
          zh: 'PC 硬件故障排查清单 — IT 支持 L1\n\n1. 无法开机（无供电）：\n- 依次检查墙面插座 → 电源线 → 电源开关 → 主板 24-pin ATX 接口。\n\n2. 黑屏 / 3声蜂鸣：\n- 断电后重新插紧 DIMM B2 内存条。\n\n3. 无启动盘：\n- 检查主板上松动的 NVMe M.2 / SSD 接口。\n\n4. 过热降频 (>85°C)：\n- 清理散热器灰尘并确认 CPU_FAN 供电线，随后在 HWMonitor Pro 验证温度。',
        },
      },
      {
        id: 'f_sop_soc',
        folder: 'IT_SOP',
        name: 'SOC-BlueTeam-Playbook-v2.txt',
        size: '22 KB',
        modified: '2026-12-28',
        kind: 'doc',
        relatedApp: 'incident_resp',
        content: {
          id: 'BLUE TEAM INCIDENT RESPONSE PLAYBOOK\n\nLangkah Standar Penanganan Insiden Keamanan:\n1. Triage alert di Security Dashboard.\n2. Periksa log SIEM Simulator dan tandai bukti (Event ID & Source IP).\n3. Karantina file berbahaya di Endpoint Security (NusaShield EDR).\n4. Isolasi endpoint terdampak di Incident Response agar ancaman tidak menyebar lateral.\n5. Dokumentasikan akar masalah & tutup atau eskalasi ke Senior Security L2.',
          en: 'BLUE TEAM INCIDENT RESPONSE PLAYBOOK\n\nStandard Security Incident Workflow:\n1. Triage alert in Security Dashboard.\n2. Inspect SIEM Simulator logs and collect evidence (Event ID & Source IP).\n3. Quarantine malicious files in Endpoint Security (NusaShield EDR).\n4. Isolate affected endpoint in Incident Response to stop lateral movement.\n5. Document root cause and close or escalate to Senior Security L2.',
          ja: 'Blue Team インシデント対応プレイブック\n\n1. セキュリティダッシュボードでアラートをトリアージ。\n2. SIEMシミュレーターでEvent IDと送信元IPを証拠収集。\n3. エンドポイント保護 (NusaShield EDR) でマルウェアを隔離。\n4. インシデント対応アプリで影響端末をネットワーク隔離。\n5. 原因を記録して完了、またはL2 SOCへエスカレーション。',
          zh: '蓝队安全事件响应手册 (SOC Playbook)\n\n1. 在安全仪表板研判告警优先级。\n2. 在 SIEM 日志分析中标记关键证据（Event ID 与源 IP）。\n3. 在终端安全 (NusaShield EDR) 中隔离恶意文件。\n4. 在安全事件响应中隔离受影响主机以阻断横向移动。\n5. 归档根因并关闭事件，或升级至 L2 高级安全团队。',
        },
      },
      {
        id: 'f_sop_remote',
        folder: 'IT_SOP',
        name: 'SOP-Remote-Support-dan-AD.txt',
        size: '11 KB',
        modified: '2026-12-24',
        kind: 'doc',
        relatedApp: 'remote',
        content: {
          id: 'SOP DUKUNGAN JARAK JAUH & ACTIVE DIRECTORY\n\n- Selalu minta izin eksplisit pengguna di NusaRemote Assist sebelum menjalankan perbaikan remote.\n- Untuk akun terkunci (EVT-4740), buka System Admin (AD) -> Unlock / Reset Password.\n- Untuk permintaan instalasi software (DataPulse Studio, dll), hanya deploy paket bertanda tangan resmi dari katalog System Admin.',
          en: 'REMOTE SUPPORT & ACTIVE DIRECTORY SOP\n\n- Always request explicit user approval in NusaRemote Assist before running remote actions.\n- For locked domain accounts (EVT-4740), use System Admin (AD) -> Unlock / Reset Password.\n- For software requests (DataPulse Studio, etc.), deploy only signed packages from System Admin.',
          ja: 'リモート支援 & Active Directory 手順書\n\n- NusaRemote Assistでは必ずユーザーの事前承認を取得すること。\n- アカウントロック (EVT-4740) はシステム管理(AD)から解除/初期化。\n- ソフト導入依頼はシステム管理の署名済みパッケージのみ配布すること。',
          zh: '远程支持与域控 (AD) 规范\n\n- 使用远程协助前必须先向用户请求明确授权。\n- 账号锁定 (EVT-4740) 请在系统管理 (AD) 中解锁或重置密码。\n- 软件安装请求只能通过系统管理部署官方签名安装包。',
        },
      },

      // 2. Network_Configs/
      {
        id: 'f_map_vlan',
        folder: 'Network_Configs',
        name: 'Office-VLAN-Subnet-Map.cfg',
        size: '8 KB',
        modified: '2026-12-18',
        kind: 'cfg',
        relatedApp: 'network',
        content: {
          id: 'PETA SUBNET & VLAN — CORE SWITCH SW-01\n\n- VLAN 10 (IT & Finance): 10.10.2.0/24 | Ports 1–7\n- VLAN 15 (HRD & Admin):  10.10.3.0/24 | Ports 8–11\n- VLAN 20 (Marketing):    10.20.4.0/24 | Ports 12–18\n- VLAN 30 (Wi-Fi Corp):   10.30.5.0/24 | Ports 19–22 (AP-CORP-01)\n- Core DNS: 10.10.0.53 | Gateway: 10.10.1.1 | NAS: 10.10.0.20\n\nTip: Gunakan NetOps Tools -> Matriks Port Switch untuk cek status port secara live.',
          en: 'SUBNET & VLAN MAP — CORE SWITCH SW-01\n\n- VLAN 10 (IT & Finance): 10.10.2.0/24 | Ports 1–7\n- VLAN 15 (HRD & Admin):  10.10.3.0/24 | Ports 8–11\n- VLAN 20 (Marketing):    10.20.4.0/24 | Ports 12–18\n- VLAN 30 (Wi-Fi Corp):   10.30.5.0/24 | Ports 19–22 (AP-CORP-01)\n- Core DNS: 10.10.0.53 | Gateway: 10.10.1.1 | NAS: 10.10.0.20\n\nTip: Open NetOps Tools -> Switch Port Matrix to inspect live port links.',
          ja: 'サブネット & VLAN マップ — コアスイッチ SW-01\n\n- VLAN 10 (IT・経理):     10.10.2.0/24 | ポート 1–7\n- VLAN 15 (人事・総務):   10.10.3.0/24 | ポート 8–11\n- VLAN 20 (マーケ):       10.20.4.0/24 | ポート 12–18\n- VLAN 30 (社内Wi-Fi):    10.30.5.0/24 | ポート 19–22\n- Core DNS: 10.10.0.53 | GW: 10.10.1.1 | NAS: 10.10.0.20',
          zh: '子网与 VLAN 规划 — 核心交换机 SW-01\n\n- VLAN 10 (IT 与财务):  10.10.2.0/24 | 端口 1–7\n- VLAN 15 (人事与行政): 10.10.3.0/24 | 端口 8–11\n- VLAN 20 (市场部):     10.20.4.0/24 | 端口 12–18\n- VLAN 30 (企业 Wi-Fi): 10.30.5.0/24 | 端口 19–22\n- 核心 DNS: 10.10.0.53 | 网关: 10.10.1.1 | NAS: 10.10.0.20',
        },
      },
      {
        id: 'f_map_t568',
        folder: 'Network_Configs',
        name: 'RJ45-T568A-T568B-Wiring.cfg',
        size: '5 KB',
        modified: '2026-11-30',
        kind: 'cfg',
        relatedApp: 'network',
        content: {
          id: 'STANDAR URUTAN PIN RJ45 CAT6 (CRIMPING BENCH)\n\nT568A (Mulai Hijau):\n1. Putih-Hijau | 2. Hijau | 3. Putih-Oranye | 4. Biru\n5. Putih-Biru  | 6. Oranye | 7. Putih-Cokelat | 8. Cokelat\n\nT568B (Mulai Oranye — Standar Utama Kantor):\n1. Putih-Oranye | 2. Oranye | 3. Putih-Hijau | 4. Biru\n5. Putih-Biru   | 6. Hijau  | 7. Putih-Cokelat | 8. Cokelat',
          en: 'RJ45 CAT6 PINOUT STANDARDS (CRIMPING BENCH)\n\nT568A (Green first):\n1. White-Green | 2. Green | 3. White-Orange | 4. Blue\n5. White-Blue  | 6. Orange | 7. White-Brown | 8. Brown\n\nT568B (Orange first — Office Default):\n1. White-Orange | 2. Orange | 3. White-Green | 4. Blue\n5. White-Blue   | 6. Green  | 7. White-Brown | 8. Brown',
          ja: 'RJ45 CAT6 結線規格 (圧着ベンチ用)\n\nT568A:\n1. 白緑 | 2. 緑 | 3. 白橙 | 4. 青 | 5. 白青 | 6. 橙 | 7. 白茶 | 8. 茶\n\nT568B (社内標準):\n1. 白橙 | 2. 橙 | 3. 白緑 | 4. 青 | 5. 白青 | 6. 緑 | 7. 白茶 | 8. 茶',
          zh: 'RJ45 六类网线线序标准（压线台参考）\n\nT568A：\n1. 白绿 | 2. 绿 | 3. 白橙 | 4. 蓝 | 5. 白蓝 | 6. 橙 | 7. 白棕 | 8. 棕\n\nT568B（公司默认标准）：\n1. 白橙 | 2. 橙 | 3. 白绿 | 4. 蓝 | 5. 白蓝 | 6. 绿 | 7. 白棕 | 8. 棕',
        },
      },
      {
        id: 'f_cfg_dns',
        folder: 'Network_Configs',
        name: 'DNS-DHCP-Scope.cfg',
        size: '6 KB',
        modified: '2026-12-27',
        kind: 'cfg',
        relatedApp: 'network',
        content: {
          id: 'KONFIGURASI DNS & DHCP INTERNAL — DC-01 (10.10.0.53)\n\n[A RECORDS]\nerp.nusantara.local    -> 10.10.0.15\nnas01.nusantara.local  -> 10.10.0.20\nmail.nusantara.co.id   -> 10.10.0.25\ndc-01.nusantara.local  -> 10.10.0.53\n\n[BLACKLISTED IOC DOMAINS]\nhr-payroll-verify.xyz  -> BLOCKED (Phishing C2 198.51.100.92)',
          en: 'INTERNAL DNS & DHCP SCOPE — DC-01 (10.10.0.53)\n\n[A RECORDS]\nerp.nusantara.local    -> 10.10.0.15\nnas01.nusantara.local  -> 10.10.0.20\nmail.nusantara.co.id   -> 10.10.0.25\ndc-01.nusantara.local  -> 10.10.0.53\n\n[BLACKLISTED IOC DOMAINS]\nhr-payroll-verify.xyz  -> BLOCKED (Phishing C2 198.51.100.92)',
          ja: '社内DNS & DHCP設定 — DC-01 (10.10.0.53)\n\nerp.nusantara.local    -> 10.10.0.15\nnas01.nusantara.local  -> 10.10.0.20\nmail.nusantara.co.id   -> 10.10.0.25\nhr-payroll-verify.xyz  -> BLOCKED (フィッシングIOC)',
          zh: '内部 DNS 与 DHCP 配置 — DC-01 (10.10.0.53)\n\nerp.nusantara.local    -> 10.10.0.15\nnas01.nusantara.local  -> 10.10.0.20\nmail.nusantara.co.id   -> 10.10.0.25\nhr-payroll-verify.xyz  -> BLOCKED (钓鱼域名 IOC)',
        },
      },

      // 3. Logs/
      {
        id: 'f_log_boot',
        folder: 'Logs',
        name: 'nusaos-workstation.log',
        size: '31 KB',
        modified: '2026-12-30',
        kind: 'log',
        relatedApp: 'sysadmin',
        content: {
          id: '[08:00:01] NusaOS 11 Kernel initialized (x64 Workstation).\n[08:00:04] ServiceDesk Pro Agent connected to helpdesk.nusantara.local.\n[08:00:05] NusaShield EDR Sensor active. Forwarding telemetry to NusaSIEM.\n[08:00:07] All 8 managed workstations enrolled in AD domain (DC-01).',
          en: '[08:00:01] NusaOS 11 Kernel initialized (x64 Workstation).\n[08:00:04] ServiceDesk Pro Agent connected to helpdesk.nusantara.local.\n[08:00:05] NusaShield EDR Sensor active. Forwarding telemetry to NusaSIEM.\n[08:00:07] All 8 managed workstations enrolled in AD domain (DC-01).',
          ja: '[08:00:01] NusaOS 11 カーネル初期化完了。\n[08:00:04] ServiceDesk Pro エージェント接続済み。\n[08:00:05] NusaShield EDR センサー稼働中 (SIEM転送有効)。\n[08:00:07] 管理対象8台の端末がADドメインに登録済み。',
          zh: '[08:00:01] NusaOS 11 内核初始化完成。\n[08:00:04] ServiceDesk Pro 代理已连接至内部工单服务器。\n[08:00:05] NusaShield EDR 探针运行正常，正在向 SIEM 转发遥测。\n[08:00:07] 全部 8 台办公终端已加入 AD 域控。',
        },
      },
    ];
  }

  /**
   * Returns both static and live gameplay-linked files for a given File Explorer folder.
   */
  getFilesForFolder(
    folder: VirtualFileFolder,
    tickets: TicketSystem,
    devices: DeviceManager,
    officeTime: string,
  ): VirtualFileItem[] {
    const base = this.files.filter((f) => f.folder === folder);

    if (folder === 'Network_Configs') {
      const rack = devices.get('server_rack_core');
      const hasDisrupt = Boolean(rack && !rack.fixed && rack.data.disruptTicketId);
      const loopPort = String(rack?.data.loopPort ?? 'Port 08');
      const swCfg: VirtualFileItem = {
        id: 'f_cfg_sw01_live',
        folder: 'Network_Configs',
        name: 'SW01-Running-Status.cfg',
        size: '4 KB',
        modified: officeTime,
        kind: 'cfg',
        relatedApp: 'network',
        dynamic: true,
        content: {
          id: `CORE SWITCH SW-01 — LIVE RUNNING CONFIG [${officeTime}]\nStatus STP: ${hasDisrupt ? `WARNING — BROADCAST LOOP DETECTED ON ${loopPort}!` : 'HEALTHY (No switching loops)'}\nEndpoint Online: ${this.endpoints.filter((e) => e.online).length}/${this.endpoints.length}\nIsolated Ports: ${this.endpoints.filter((e) => e.isolated).map((e) => `P${e.switchPort}(${e.hostname})`).join(', ') || 'None'}`,
          en: `CORE SWITCH SW-01 — LIVE RUNNING CONFIG [${officeTime}]\nSTP Status: ${hasDisrupt ? `WARNING — BROADCAST LOOP DETECTED ON ${loopPort}!` : 'HEALTHY (No switching loops)'}\nOnline Endpoints: ${this.endpoints.filter((e) => e.online).length}/${this.endpoints.length}\nIsolated Ports: ${this.endpoints.filter((e) => e.isolated).map((e) => `P${e.switchPort}(${e.hostname})`).join(', ') || 'None'}`,
        },
      };
      return [...base, swCfg];
    }

    if (folder === 'Logs') {
      const siemLines = this.siemLogs
        .slice(0, 12)
        .map((l) => `[${l.timestamp}] [${l.severity.toUpperCase()}] ${l.eventId} ${l.targetHost} (${l.sourceIp}) — ${i18n.loc(l.summary)}`)
        .join('\n');
      const siemLiveFile: VirtualFileItem = {
        id: 'f_log_siem_live',
        folder: 'Logs',
        name: 'siem-live-events.log',
        size: `${Math.max(4, this.siemLogs.length * 2)} KB`,
        modified: officeTime,
        kind: 'log',
        relatedApp: 'siem',
        dynamic: true,
        content: {
          id: `NUSASIEM LIVE TELEMETRY STREAM (${this.siemLogs.length} events)\n\n${siemLines}`,
          en: `NUSASIEM LIVE TELEMETRY STREAM (${this.siemLogs.length} events)\n\n${siemLines}`,
        },
      };

      const devLines: string[] = [];
      for (const ep of this.endpoints) {
        const dev = devices.get(ep.deviceId);
        if (dev && dev.logs.length > 0) {
          devLines.push(`[${ep.hostname}] ${dev.logs[dev.logs.length - 1]}`);
        }
      }
      const devLogFile: VirtualFileItem = {
        id: 'f_log_hw_live',
        folder: 'Logs',
        name: 'hardware-telemetry.log',
        size: '9 KB',
        modified: officeTime,
        kind: 'log',
        relatedApp: 'hardware',
        dynamic: true,
        content: {
          id: `TELEMETRI WORKSTATION & PERANGKAT [${officeTime}]\n\n${this.endpoints
            .map((e) => `${e.hostname.padEnd(10)} | ${e.online ? 'ON ' : 'OFF'} | CPU ${e.cpuPct}% | TEMP ${e.tempC}°C | AV: ${e.antivirusStatus}`)
            .join('\n')}${devLines.length > 0 ? `\n\n--- Log Perangkat Terbaru ---\n${devLines.join('\n')}` : ''}`,
          en: `WORKSTATION & DEVICE TELEMETRY [${officeTime}]\n\n${this.endpoints
            .map((e) => `${e.hostname.padEnd(10)} | ${e.online ? 'ON ' : 'OFF'} | CPU ${e.cpuPct}% | TEMP ${e.tempC}°C | AV: ${e.antivirusStatus}`)
            .join('\n')}${devLines.length > 0 ? `\n\n--- Latest Device Logs ---\n${devLines.join('\n')}` : ''}`,
        },
      };
      return [...base, siemLiveFile, devLogFile];
    }

    if (folder === 'Tickets') {
      const visible = tickets.getVisibleTickets().slice().reverse();
      return visible.map((t) => {
        const recApp = DesktopOSState.getRecommendedAppForTicket(t);
        const hist = t.actionHistory.length
          ? t.actionHistory.map((h) => `[${h.time}] ${h.text}`).join('\n')
          : '-';
        const bodyId = `BERKAS TIKET ${t.id} (${t.status})\nJudul: ${i18n.loc(t.title)}\nPelapor: ${t.reporterName} (${i18n.loc(t.department)})\nLokasi: ${i18n.loc(t.location)}\nPrioritas: ${t.priority} | Deadline SLA: ${t.deadlineAt}\n\nDeskripsi:\n${i18n.loc(t.description)}\n\nCatatan:\n${i18n.loc(t.notes)}\n\nRiwayat Tindakan:\n${hist}`;
        const bodyEn = `TICKET FILE ${t.id} (${t.status})\nTitle: ${i18n.loc(t.title)}\nReporter: ${t.reporterName} (${i18n.loc(t.department)})\nLocation: ${i18n.loc(t.location)}\nPriority: ${t.priority} | SLA Deadline: ${t.deadlineAt}\n\nDescription:\n${i18n.loc(t.description)}\n\nNotes:\n${i18n.loc(t.notes)}\n\nAction History:\n${hist}`;
        return {
          id: `f_ticket_${t.id}`,
          folder: 'Tickets',
          name: `${t.id}_${t.category}.ticket`,
          size: '6 KB',
          modified: t.arrivedAt,
          kind: 'ticket',
          relatedApp: recApp === 'ticketing' ? 'ticketing' : recApp,
          relatedTicketId: t.id,
          dynamic: true,
          content: { id: bodyId, en: bodyEn },
        };
      });
    }

    if (folder === 'Security_Evidence') {
      const incFiles: VirtualFileItem[] = this.securityIncidents.map((inc) => {
        const timelineStr = inc.timeline.map((t) => `[${t.time}] ${t.text}`).join('\n');
        const bodyId = `BERKAS BUKTI SOC — ${inc.code} [${inc.status}]\nInsiden: ${i18n.loc(inc.title)}\nHost Terdampak: ${inc.affectedHost} | Source IP: ${inc.sourceIp}\nSeverity: ${inc.severity} | Dibuka: ${inc.openedAt}\nBukti SIEM Terlampir: ${inc.evidenceIds.join(', ') || 'Belum ada'}\n\nRingkasan:\n${i18n.loc(inc.summary)}\n\nLinimasa Investigasi:\n${timelineStr}`;
        const bodyEn = `SOC EVIDENCE CASE — ${inc.code} [${inc.status}]\nIncident: ${i18n.loc(inc.title)}\nAffected Host: ${inc.affectedHost} | Source IP: ${inc.sourceIp}\nSeverity: ${inc.severity} | Opened: ${inc.openedAt}\nAttached SIEM Evidence: ${inc.evidenceIds.join(', ') || 'None'}\n\nSummary:\n${i18n.loc(inc.summary)}\n\nInvestigation Timeline:\n${timelineStr}`;
        return {
          id: `f_ev_${inc.id}`,
          folder: 'Security_Evidence',
          name: `${inc.code}_${inc.affectedHost}.evid`,
          size: '12 KB',
          modified: inc.openedAt,
          kind: 'evidence',
          relatedApp: 'incident_resp',
          relatedIncidentId: inc.id,
          dynamic: true,
          content: { id: bodyId, en: bodyEn },
        };
      });

      const malFiles: VirtualFileItem[] = this.malwareFindings.map((m) => ({
        id: `f_mal_${m.id}`,
        folder: 'Security_Evidence',
        name: `${m.id}_${m.threatName}.ioc`,
        size: '7 KB',
        modified: m.detectedAt,
        kind: 'evidence',
        relatedApp: 'endpoint',
        relatedIncidentId: m.incidentId,
        dynamic: true,
        content: {
          id: `INDIKATOR MALWARE (IOC) — ${m.id}\nAncaman: ${m.threatName}\nStatus EDR: ${m.status}\nHost: ${m.hostname}\nPath File: ${m.filePath}\nTerdeteksi: ${m.detectedAt}\n\nTindakan: Buka Endpoint Security (NusaShield EDR) untuk karantina/hapus ancaman.`,
          en: `MALWARE INDICATOR (IOC) — ${m.id}\nThreat: ${m.threatName}\nEDR Status: ${m.status}\nHost: ${m.hostname}\nFile Path: ${m.filePath}\nDetected At: ${m.detectedAt}\n\nAction: Open Endpoint Security (NusaShield EDR) to quarantine or remove.`,
        },
      }));

      return [...incFiles, ...malFiles];
    }

    return base;
  }

  getAllFiles(tickets: TicketSystem, devices: DeviceManager, officeTime: string): VirtualFileItem[] {
    const folders: VirtualFileFolder[] = [
      'IT_SOP',
      'Logs',
      'Network_Configs',
      'Tickets',
      'Security_Evidence',
    ];
    return folders.flatMap((folder) => this.getFilesForFolder(folder, tickets, devices, officeTime));
  }

  pushNotification(
    appId: DesktopAppId,
    title: string,
    body: string,
    time: string,
    severity: DesktopNotification['severity'] = 'info',
  ): void {
    const notif: DesktopNotification = {
      id: `N-${this.notifSeq++}`,
      appId,
      title,
      body,
      time,
      severity,
      read: false,
    };
    this.notifications.unshift(notif);
    if (this.notifications.length > 24) this.notifications.pop();
    for (const cb of this.notifListeners) {
      cb(notif);
    }
  }

  get unreadNotificationCount(): number {
    return this.notifications.filter((n) => !n.read).length;
  }

  markAllNotificationsRead(): void {
    for (const n of this.notifications) n.read = true;
  }

  clearNotifications(): void {
    this.notifications = [];
  }

  pushSiem(entry: Omit<SiemLogEntry, 'id' | 'flagged'>): SiemLogEntry {
    const item: SiemLogEntry = {
      ...entry,
      id: `SIEM-${String(this.siemSeq++).padStart(3, '0')}`,
      flagged: false,
    };
    this.siemLogs.unshift(item);
    if (this.siemLogs.length > 50) this.siemLogs.pop();
    return item;
  }

  pushEventLog(entry: Omit<EventViewerEntry, 'id'>): EventViewerEntry {
    const item: EventViewerEntry = {
      ...entry,
      id: `EV-${String(this.evtSeq++).padStart(3, '0')}`,
    };
    this.eventLogs.unshift(item);
    if (this.eventLogs.length > 80) this.eventLogs.pop();
    return item;
  }

  /**
   * Synchronizes live game devices & active tickets into Desktop OS state so
   * every desktop app reflects the real state of the 3D office!
   */
  syncFromWorld(
    devices: DeviceManager,
    tickets: TicketSystem,
    officeTime: string,
    physical?: import('../hardware/office-physical').OfficePhysicalSystem,
    infra?: import('../infrastructure').InfrastructureSystem,
  ): void {
    // Sync hardware & physical cable telemetry for ALL department PCs from DeviceManager + OfficePhysicalSystem
    const upsDown = Boolean(infra && infra.ups.breakerTripped && !infra.ups.batteryHealthy);
    for (const ep of this.endpoints) {
      const dev = devices.get(ep.deviceId);
      if (!dev) continue;

      if (physical) {
        const powered = physical.isPcPowered(ep.deviceId, devices);
        const netUp = physical.isPcNetworkUp(ep.deviceId, devices);
        ep.online = powered && netUp && !upsDown;
        const ws = physical.getWorkstation(ep.deviceId);
        if (ws && !ws.fanClean) {
          ep.tempC = 91;
          ep.cpuPct = Math.max(ep.cpuPct, 84);
        }
      }

      if (ep.deviceId === 'finance_pc_02') {
        const d = dev.data;
        const powerDead = Boolean(d.outletTripped || d.cableLoose || !d.psuSwitchOn || d.atx24Loose);
        if (powerDead) ep.online = false;
        else if (!physical) ep.online = !upsDown;
        if (d.fanDusty || d.fanHeaderUnplugged) {
          ep.tempC = 94;
          ep.cpuPct = 88;
        } else if (dev.fixed && (!physical || physical.getWorkstation(ep.deviceId)?.fanClean)) {
          ep.tempC = 46;
          ep.cpuPct = 22;
        }
        if (d.storageLoose) ep.storageHealthPct = 35;
        else if (dev.fixed) ep.storageHealthPct = 95;
      }
      if (ep.deviceId === 'marketing_pc_01') {
        const hasActiveMalware = this.malwareFindings.some(
          (m) => m.deviceId === ep.deviceId && m.status === 'Active',
        );
        const slowActive = !dev.fixed && dev.ticketId !== null && dev.data.scenario === 'slow_pc';
        const fanDirty = Boolean(physical && physical.getWorkstation(ep.deviceId)?.fanClean === false);
        ep.cpuPct = hasActiveMalware || slowActive || fanDirty ? 86 : 24;
        ep.ramPct = hasActiveMalware || slowActive ? 89 : 46;
        ep.tempC = fanDirty ? 92 : hasActiveMalware || slowActive ? 72 : 47;
      }
    }

    // Sync active tickets into AD accounts, SIEM, Event Viewer, and Incident Response
    for (const t of tickets.tickets) {
      if (t.status === 'Closed') continue;
      if (this.syncedTicketIds.has(t.id)) continue;
      this.syncedTicketIds.add(t.id);

      if (t.category === 'account') {
        const user = this.users.find((u) => u.id === t.reporterId || u.deviceId === t.targetDeviceId);
        if (user) {
          user.status = 'Locked';
          const srcIp = this.endpoints.find((e) => e.deviceId === user.deviceId)?.ip ?? '10.10.3.14';
          this.pushSiem({
            timestamp: officeTime,
            eventId: 'EVT-4740',
            category: 'auth',
            severity: 'Medium',
            sourceIp: srcIp,
            targetHost: user.pcHostname,
            targetDeviceId: user.deviceId,
            user: user.username,
            summary: {
              id: `Akun Active Directory ${user.username} terkunci (5x salah password).`,
              en: `Active Directory account ${user.username} locked out (5x bad passwords).`,
              ja: `ADアカウント ${user.username} がロックされました（パスワード誤入力5回）。`,
              zh: `AD 域账号 ${user.username} 已锁定（连续 5 次密码错误）。`,
            },
          });
          this.pushEventLog({
            timestamp: officeTime,
            channel: 'Security',
            level: 'Warning',
            eventId: '4740',
            source: 'Microsoft-Windows-Security-Auditing',
            host: user.pcHostname,
            deviceId: user.deviceId,
            user: user.username,
            sourceIp: srcIp,
            summary: {
              id: `Akun pengguna ${user.username} terkunci oleh kebijakan lockout AD.`,
              en: `User account ${user.username} was locked out by AD lockout policy.`,
              ja: `ユーザーアカウント ${user.username} がADポリシーによりロックされました。`,
              zh: `用户账号 ${user.username} 已被域策略锁定。`,
            },
            detail: {
              id: `Caller Computer: ${user.pcHostname} (${srcIp}) | Threshold: 5 failed attempts | Action: Unlock via System Admin (AD).`,
              en: `Caller Computer: ${user.pcHostname} (${srcIp}) | Threshold: 5 failed attempts | Action: Unlock via System Admin (AD).`,
            },
            suspicious: false,
            collectedAsEvidence: false,
          });
        }
      } else if (t.category === 'security') {
        this.spawnSecurityIncident('ticket_linked', officeTime, t);
      }
    }
  }

  spawnSecurityIncident(
    preset: CyberScenarioId,
    officeTime: string,
    linkedTicket?: Ticket,
    chain?: ChainSpec,
  ): SecurityIncidentCase {
    const code = `SOC-${String(this.incSeq++).padStart(3, '0')}`;
    const busyIds = new Set(
      this.securityIncidents
        .filter((c) => c.status !== 'Resolved' && c.status !== 'Escalated' && c.status !== 'DismissedFP')
        .map((c) => c.targetDeviceId),
    );
    const bundle = buildSecurityIncidentBundle(
      preset,
      code,
      officeTime,
      this.endpoints,
      this.users,
      linkedTicket,
      busyIds,
      chain,
    );
    const inc = bundle.incident;

    if (preset !== 'ticket_linked') {
      this.recentScenarios = [preset, ...this.recentScenarios.filter((s) => s !== preset)].slice(0, 10);
    }

    const ep = this.endpoints.find((e) => e.deviceId === inc.targetDeviceId);
    if (ep) {
      if (!inc.isFalsePositive) {
        ep.antivirusStatus = 'Alert';
        ep.compliant = false;
      }
      if (bundle.configTamper) {
        if (bundle.configTamper.disableFirewall) ep.firewallEnabled = false;
        if (bundle.configTamper.disableEdr) ep.edrRealTimeEnabled = false;
        if (bundle.configTamper.exposePort && !ep.openRiskyPorts.includes(bundle.configTamper.exposePort)) {
          ep.openRiskyPorts.push(bundle.configTamper.exposePort);
        }
      }
    }

    for (const s of bundle.siemEntries) {
      this.pushSiem(s);
    }
    for (const ev of bundle.eventEntries) {
      this.pushEventLog(ev);
    }
    const pruneOldest = <T>(arr: T[], maxLen: number, canPrune: (item: T) => boolean): void => {
      if (arr.length <= maxLen) return;
      for (let i = arr.length - 1; i >= 0; i--) {
        if (canPrune(arr[i])) {
          arr.splice(i, 1);
          return;
        }
      }
    };

    if (bundle.malware) {
      this.malwareFindings.unshift({
        ...bundle.malware,
        id: `MAL-${this.malSeq++}`,
      });
      pruneOldest(this.malwareFindings, 24, (m) => m.status !== 'Active');
    }
    if (bundle.process) {
      this.processes.unshift({
        ...bundle.process,
        id: `PROC-${this.procSeq++}`,
      });
      pruneOldest(this.processes, 56, (p) => p.status === 'Terminated');
    }
    if (bundle.connection) {
      this.connections.unshift({
        ...bundle.connection,
        id: `CONN-${this.connSeq++}`,
      });
      pruneOldest(this.connections, 56, (c) => c.status === 'Blocked');
    }
    if (bundle.persistence) {
      this.persistenceArtifacts.unshift({
        ...bundle.persistence,
        id: `PERS-${this.persistSeq++}`,
      });
      pruneOldest(this.persistenceArtifacts, 24, (a) => a.status === 'Removed');
    }

    this.securityIncidents.unshift(inc);
    pruneOldest(
      this.securityIncidents,
      24,
      (c) => c.status === 'Resolved' || c.status === 'Escalated' || c.status === 'DismissedFP',
    );
    this.selectedIncidentId = inc.id;
    this.pushNotification(
      'security_dash',
      `${inc.code}${inc.chainId ? ` [${inc.chainId} ${inc.chainStage}/${inc.chainTotal}]` : ''}: ${i18n.loc(inc.title)}`,
      i18n.loc(inc.summary),
      officeTime,
      inc.severity === 'Critical' ? 'critical' : 'warn',
    );
    return inc;
  }

  spawnRandomSecurityIncident(officeTime: string, preferredPreset?: CyberScenarioId): SecurityIncidentCase {
    const preset = preferredPreset ?? pickNextDynamicScenario(this.recentScenarios);
    return this.spawnSecurityIncident(preset, officeTime);
  }

  spawnIncidentChain(officeTime: string): SecurityIncidentCase {
    const spec = createInitialChainSpec(this.chainSeq++, this.endpoints, this.users);
    return this.spawnSecurityIncident(spec.firstPreset, officeTime, undefined, spec.chain);
  }

  collectSiemEvidence(siemId: string, officeTime: string, career: CareerSystem): { ok: boolean; msg: string } {
    const entry = this.siemLogs.find((x) => x.id === siemId);
    if (!entry) return { ok: false, msg: '' };
    if (entry.flagged) return { ok: false, msg: dt('siemFlagged') };
    entry.flagged = true;

    const inc = this.securityIncidents.find(
      (c) =>
        c.status !== 'Resolved' &&
        c.status !== 'Escalated' &&
        c.status !== 'DismissedFP' &&
        ((entry.incidentId && c.id === entry.incidentId) || c.targetDeviceId === entry.targetDeviceId),
    );
    if (inc) {
      const tag = `${entry.id} (${entry.eventId})`;
      if (!inc.evidenceIds.includes(tag)) inc.evidenceIds.push(tag);
      inc.steps.investigated = true;
      if (inc.evidenceIds.length >= inc.minEvidenceCount) {
        inc.steps.evidenceCollected = true;
      }
      if (inc.status === 'Open') inc.status = 'Investigating';
      inc.timeline.push({ time: officeTime, text: `[SIEM] Collected ${entry.eventId} (${entry.sourceIp}) -> ${inc.code}.` });
      career.recordCyberEvidence(1);
      return { ok: true, msg: dt('evCollectedToast', { id: entry.eventId, code: inc.code }) };
    }
    career.recordCyberEvidence(1);
    return { ok: true, msg: dt('siemFlagged') };
  }

  collectEventEvidence(evId: string, officeTime: string, career: CareerSystem): { ok: boolean; msg: string } {
    const entry = this.eventLogs.find((x) => x.id === evId);
    if (!entry) return { ok: false, msg: '' };
    if (entry.collectedAsEvidence) return { ok: false, msg: dt('evAlreadyCollected') };
    entry.collectedAsEvidence = true;

    const inc = this.securityIncidents.find(
      (c) =>
        c.status !== 'Resolved' &&
        c.status !== 'Escalated' &&
        c.status !== 'DismissedFP' &&
        ((entry.incidentId && c.id === entry.incidentId) || c.targetDeviceId === entry.deviceId),
    );
    if (inc) {
      const tag = `${entry.id} (Event ${entry.eventId})`;
      if (!inc.evidenceIds.includes(tag)) inc.evidenceIds.push(tag);
      inc.steps.investigated = true;
      if (inc.evidenceIds.length >= inc.minEvidenceCount) {
        inc.steps.evidenceCollected = true;
      }
      if (inc.status === 'Open') inc.status = 'Investigating';
      inc.timeline.push({ time: officeTime, text: `[EventViewer] Collected ${entry.channel} Event ${entry.eventId} (${entry.host}).` });
      career.recordCyberEvidence(1);
      return { ok: true, msg: dt('evCollectedToast', { id: `EVT-${entry.eventId}`, code: inc.code }) };
    }
    career.recordCyberEvidence(1);
    return { ok: true, msg: dt('evCollectedGeneric') };
  }

  terminateEndpointProcess(
    procId: string,
    officeTime: string,
    career: CareerSystem,
  ): { ok: boolean; wrongAction: boolean; msg: string } {
    const proc = this.processes.find((p) => p.id === procId);
    if (!proc || proc.status === 'Terminated') return { ok: false, wrongAction: false, msg: '' };

    if (!proc.suspicious) {
      career.recordMistake(false);
      career.recordCyberAction(false);
      career.addReputation(-4, `Terminated legitimate process ${proc.name} on ${proc.hostname}`);
      this.pushEventLog({
        timestamp: officeTime,
        channel: 'Application',
        level: 'Error',
        eventId: '1000',
        source: 'NusaOS Process Monitor',
        host: proc.hostname,
        deviceId: proc.deviceId,
        user: proc.user,
        processName: proc.name,
        pid: proc.pid,
        summary: {
          id: `Proses sah ${proc.name} dihentikan paksa oleh analis — menyebabkan gangguan pengguna!`,
          en: `Legitimate process ${proc.name} forcefully terminated — caused user disruption!`,
          ja: `正規プロセス ${proc.name} を誤って強制終了しました（業務影響発生）。`,
          zh: `误终止合法系统进程 ${proc.name}，导致用户业务中断！`,
        },
        detail: {
          id: `Kesalahan Blue Team: ${proc.name} bertanda tangan resmi. Periksa tanda tangan & command line sebelum terminate.`,
          en: `Blue Team Mistake: ${proc.name} is digitally signed. Always inspect signature & command line before terminating.`,
        },
        suspicious: false,
        collectedAsEvidence: false,
      });
      return { ok: false, wrongAction: true, msg: dt('edrWrongProcToast', { name: proc.name, host: proc.hostname }) };
    }

    proc.status = 'Terminated';
    career.recordCyberAction(true, 4);
    const inc = this.securityIncidents.find((c) => c.id === proc.incidentId || c.targetDeviceId === proc.deviceId);
    if (inc) {
      inc.timeline.push({ time: officeTime, text: `[EDR] Terminated malicious process ${proc.name} (PID ${proc.pid}) on ${proc.hostname}.` });
      inc.steps.hostIdentified = true;
    }
    this.pushEventLog({
      timestamp: officeTime,
      channel: 'Security',
      level: 'Info',
      eventId: '4689',
      source: 'NusaShield EDR',
      host: proc.hostname,
      deviceId: proc.deviceId,
      user: proc.user,
      processName: proc.name,
      pid: proc.pid,
      summary: {
        id: `Proses berbahaya ${proc.name} (PID ${proc.pid}) berhasil dihentikan oleh EDR.`,
        en: `Malicious process ${proc.name} (PID ${proc.pid}) terminated by EDR.`,
        ja: `不審なプロセス ${proc.name} (PID ${proc.pid}) をEDRで終了しました。`,
        zh: `EDR 已成功终止恶意进程 ${proc.name} (PID ${proc.pid})。`,
      },
      detail: {
        id: `Command Line: ${proc.commandLine} | Status: Terminated cleanly.`,
        en: `Command Line: ${proc.commandLine} | Status: Terminated cleanly.`,
      },
      suspicious: false,
      collectedAsEvidence: false,
      incidentId: proc.incidentId,
    });
    return { ok: true, wrongAction: false, msg: dt('edrKilledProcToast', { name: proc.name, pid: proc.pid }) };
  }

  blockEndpointConnection(
    connId: string,
    officeTime: string,
    career: CareerSystem,
  ): { ok: boolean; wrongAction: boolean; msg: string } {
    const conn = this.connections.find((c) => c.id === connId);
    if (!conn || conn.status === 'Blocked') return { ok: false, wrongAction: false, msg: '' };

    if (!conn.suspicious) {
      career.recordMistake(false);
      career.recordCyberAction(false);
      career.addReputation(-4, `Blocked internal corporate server ${conn.remoteIp}`);
      return { ok: false, wrongAction: true, msg: dt('edrWrongBlockToast', { ip: conn.remoteIp, domain: conn.domain }) };
    }

    conn.status = 'Blocked';
    if (!this.blockedIps.includes(conn.remoteIp)) {
      this.blockedIps.push(conn.remoteIp);
    }
    career.recordCyberAction(true, 4);
    const inc = this.securityIncidents.find((c) => c.id === conn.incidentId || c.targetDeviceId === conn.deviceId);
    if (inc) {
      inc.timeline.push({ time: officeTime, text: `[FW/EDR] Blocked malicious IP ${conn.remoteIp}:${conn.remotePort} (${conn.domain}).` });
      inc.steps.hostIdentified = true;
    }
    this.pushEventLog({
      timestamp: officeTime,
      channel: 'Security',
      level: 'Info',
      eventId: '5157',
      source: 'NusaFW Firewall',
      host: conn.hostname,
      deviceId: conn.deviceId,
      user: 'SOC_ANALYST',
      sourceIp: conn.remoteIp,
      summary: {
        id: `Aturan blokir firewall diterapkan untuk IP berbahaya ${conn.remoteIp} (${conn.domain}).`,
        en: `Firewall block rule enforced for malicious IP ${conn.remoteIp} (${conn.domain}).`,
        ja: `悪意あるIP ${conn.remoteIp} (${conn.domain}) をファイアウォールで遮断しました。`,
        zh: `防火墙已封禁恶意 IP ${conn.remoteIp} (${conn.domain})。`,
      },
      detail: {
        id: `Protocol: ${conn.protocol} | Port: ${conn.remotePort} | Direction: Blocked on corporate perimeter & host.`,
        en: `Protocol: ${conn.protocol} | Port: ${conn.remotePort} | Direction: Blocked on corporate perimeter & host.`,
      },
      suspicious: false,
      collectedAsEvidence: false,
      incidentId: conn.incidentId,
    });
    return { ok: true, wrongAction: false, msg: dt('edrBlockedConnToast', { ip: conn.remoteIp }) };
  }

  lockCompromisedAccount(
    username: string,
    officeTime: string,
    career: CareerSystem,
    incId?: string,
  ): { ok: boolean; wrongAction?: boolean; premature?: boolean; msg: string } {
    const user = this.users.find((u) => u.username === username);
    if (!user) return { ok: false, msg: '' };

    const inc = this.securityIncidents.find((c) => c.id === incId || (c.affectedUser === username && c.status !== 'Resolved' && c.status !== 'Escalated' && c.status !== 'DismissedFP'));
    if (inc?.isFalsePositive) {
      inc.mistakesCount += 1;
      career.recordMistake(false);
      career.recordCyberAction(false);
      career.addReputation(-4, `Locked innocent account ${username} on false positive ${inc.code}`);
      inc.timeline.push({ time: officeTime, text: `[SOC MISTAKE] Attempted to lock innocent account ${username} during authorized activity!` });
      return { ok: false, wrongAction: true, msg: dt('irFpOverreactLockToast', { user: username }) };
    }

    if (user.status === 'Locked') return { ok: false, msg: dt('irAccountAlreadyLocked', { user: username }) };

    const isPremature = Boolean(inc && inc.evidenceIds.length === 0);
    user.status = 'Locked';
    if (isPremature && inc) {
      inc.mistakesCount += 1;
      career.addReputation(-3, `Premature account lock on ${username} before evidence verification`);
      inc.timeline.push({ time: officeTime, text: `[SOC WARNING] Premature lock on ${username} before collecting SIEM/Event Viewer evidence — disrupted department workflow!` });
    } else {
      career.recordCyberAction(true, 4);
      if (inc) {
        inc.timeline.push({ time: officeTime, text: `[AD/SOC] Locked compromised account ${username} & revoked active sessions.` });
      }
    }
    this.pushEventLog({
      timestamp: officeTime,
      channel: 'Security',
      level: 'Warning',
      eventId: '4725',
      source: 'Active Directory Security',
      host: user.pcHostname,
      deviceId: user.deviceId,
      user: username,
      summary: {
        id: `Akun ${username} dikunci oleh tim SOC untuk mencegah penyalahgunaan kredensial.`,
        en: `Account ${username} locked by SOC to stop credential abuse.`,
        ja: `認証情報悪用防止のためSOCがアカウント ${username} をロックしました。`,
        zh: `SOC 团队已锁定受侵害账号 ${username} 以阻止凭据滥用。`,
      },
      detail: {
        id: `Active tokens revoked for ${username} (${user.pcHostname}). Password reset required before reactivation.`,
        en: `Active tokens revoked for ${username} (${user.pcHostname}). Password reset required before reactivation.`,
      },
      suspicious: false,
      collectedAsEvidence: false,
      incidentId: inc?.id,
    });
    return {
      ok: true,
      premature: isPremature,
      msg: isPremature ? dt('irPrematureContainWarn') : dt('irAccountLockedToast', { user: username }),
    };
  }

  isolateEndpoint(
    incId: string,
    officeTime: string,
    career: CareerSystem,
  ): { ok: boolean; wrongAction: boolean; premature?: boolean; msg: string } {
    const inc = this.securityIncidents.find((c) => c.id === incId);
    if (!inc) return { ok: false, wrongAction: false, msg: '' };
    const ep = this.endpoints.find((e) => e.deviceId === inc.targetDeviceId);

    if (inc.isFalsePositive) {
      inc.mistakesCount += 1;
      career.recordMistake(false);
      career.recordCyberAction(false);
      career.addReputation(-5, `Isolated healthy endpoint ${inc.affectedHost} on false positive ${inc.code}`);
      if (ep) {
        ep.isolated = true;
        ep.antivirusStatus = 'Isolated';
      }
      inc.timeline.push({ time: officeTime, text: `[SOC MISTAKE] Isolated healthy host ${inc.affectedHost} on a false positive — disrupted business operations!` });
      this.pushEventLog({
        timestamp: officeTime,
        channel: 'System',
        level: 'Error',
        eventId: '7050',
        source: 'NusaShield NAC',
        host: inc.affectedHost,
        deviceId: inc.targetDeviceId,
        user: 'SOC_ANALYST',
        summary: {
          id: `Isolasi keliru pada host sehat ${inc.affectedHost} saat aktivitas resmi berlangsung!`,
          en: `Unnecessary isolation of healthy host ${inc.affectedHost} during authorized activity!`,
          ja: `正規業務中の正常端末 ${inc.affectedHost} を誤ってネットワーク隔離しました！`,
          zh: `在合法业务期间误隔离了健康主机 ${inc.affectedHost}，造成业务中断！`,
        },
        detail: {
          id: `False Positive Over-Reaction: Un-isolate ${inc.affectedHost} and verify signature/logs before dismissing as False Positive.`,
          en: `False Positive Over-Reaction: Un-isolate ${inc.affectedHost} and verify signature/logs before dismissing as False Positive.`,
        },
        suspicious: false,
        collectedAsEvidence: false,
        incidentId: inc.id,
      });
      return { ok: false, wrongAction: true, msg: dt('irFpOverreactIsolateToast', { host: inc.affectedHost }) };
    }

    const isPremature = inc.evidenceIds.length === 0;
    inc.steps.endpointIsolated = true;
    inc.steps.hostIdentified = true;
    inc.status = 'Contained';
    if (ep) {
      ep.isolated = true;
      ep.antivirusStatus = 'Isolated';
    }
    if (isPremature) {
      inc.mistakesCount += 1;
      career.addReputation(-3, `Premature isolation of ${inc.affectedHost} before collecting evidence`);
      inc.timeline.push({ time: officeTime, text: `[SOC WARNING] Premature isolation of ${inc.affectedHost} before evidence verification — disrupted department workflow!` });
      return { ok: true, wrongAction: false, premature: true, msg: dt('irPrematureContainWarn') };
    }
    career.recordCyberAction(true, 4);
    inc.timeline.push({ time: officeTime, text: `[IR] Isolated ${inc.affectedHost} from corporate VLAN (lateral movement blocked).` });
    return { ok: true, wrongAction: false, msg: `${dt('irIsolatedBadge')} (${inc.affectedHost})` };
  }

  unisolateEndpoint(
    deviceId: string,
    officeTime: string,
    career?: CareerSystem,
  ): { ok: boolean; reinfected?: boolean; msg: string } {
    const ep = this.endpoints.find((e) => e.deviceId === deviceId);
    if (!ep || !ep.isolated) return { ok: false, msg: '' };
    ep.isolated = false;
    const hasActiveMal = this.malwareFindings.some((m) => m.deviceId === deviceId && m.status === 'Active');
    const hasActivePersist = this.persistenceArtifacts.some((a) => a.deviceId === deviceId && a.status === 'Active');
    const inc = this.securityIncidents.find((c) => c.targetDeviceId === deviceId && c.status !== 'Resolved' && c.status !== 'Escalated' && c.status !== 'DismissedFP');

    // Improper Recovery: restoring network before eradicating malware/persistence causes reinfection!
    if (inc && !inc.isFalsePositive && (hasActiveMal || hasActivePersist)) {
      ep.antivirusStatus = 'Alert';
      inc.steps.endpointIsolated = false;
      inc.status = 'Investigating';
      inc.reinfectedCount += 1;
      inc.mistakesCount += 1;
      inc.recoveryValidated = false;
      for (const p of this.processes) {
        if (p.deviceId === deviceId && p.suspicious && p.status === 'Terminated') {
          p.status = 'Running';
        }
      }
      if (career) {
        career.recordMistake(false);
        career.addReputation(-4, `Improper recovery caused reinfection on ${ep.hostname}`);
      }
      inc.timeline.push({
        time: officeTime,
        text: `[REINFECTION] ${ep.hostname} restored before eradicating active malware/persistence — threat reactivated!`,
      });
      this.pushSiem({
        timestamp: officeTime,
        eventId: 'EVT-1116',
        category: 'malware',
        severity: 'Critical',
        sourceIp: inc.sourceIp,
        targetHost: ep.hostname,
        targetDeviceId: ep.deviceId,
        user: inc.affectedUser,
        summary: {
          id: `Reinfeksi terdeteksi pada ${ep.hostname} setelah pemulihan jaringan prematur!`,
          en: `Reinfection detected on ${ep.hostname} after premature network restoration!`,
          ja: `${ep.hostname} の早期復旧後にマルウェア再感染を検知！`,
          zh: `${ep.hostname} 在未清除持久化项前恢复网络，导致威胁复发！`,
        },
        incidentId: inc.id,
      });
      return { ok: true, reinfected: true, msg: dt('irReinfectionToast', { host: ep.hostname }) };
    }

    ep.antivirusStatus = hasActiveMal ? 'Alert' : 'Protected';
    if (inc) {
      inc.steps.endpointIsolated = false;
      inc.timeline.push({ time: officeTime, text: `[IR] Restored network connectivity (un-isolated) for ${ep.hostname}.` });
    }
    return { ok: true, reinfected: false, msg: dt('irUnisolatedToast', { host: ep.hostname }) };
  }

  removePersistenceArtifact(
    artifactId: string,
    officeTime: string,
    career: CareerSystem,
  ): { ok: boolean; msg: string } {
    const art = this.persistenceArtifacts.find((a) => a.id === artifactId);
    if (!art || art.status === 'Removed') return { ok: false, msg: '' };

    art.status = 'Removed';
    career.recordCyberAction(true, 4);
    const inc = this.securityIncidents.find((c) => c.id === art.incidentId || c.targetDeviceId === art.deviceId);
    if (inc) {
      inc.timeline.push({ time: officeTime, text: `[EDR] Removed persistence/device artifact: ${art.name} (${art.location}).` });
    }
    this.pushEventLog({
      timestamp: officeTime,
      channel: 'Security',
      level: 'Info',
      eventId: '4699',
      source: 'NusaShield EDR',
      host: art.hostname,
      deviceId: art.deviceId,
      user: 'SOC_ANALYST',
      summary: {
        id: `Persistensi / perangkat mencurigakan "${art.name}" berhasil dihapus/diblokir di ${art.hostname}.`,
        en: `Suspicious persistence / device "${art.name}" removed/blocked on ${art.hostname}.`,
        ja: `${art.hostname} の永続化/不審デバイス「${art.name}」を削除・遮断しました。`,
        zh: `已在 ${art.hostname} 上清除/封禁可疑持久化项或设备 "${art.name}"。`,
      },
      detail: {
        id: `Artifact: ${art.name} | Location: ${art.location} | Status: Eradicated cleanly.`,
        en: `Artifact: ${art.name} | Location: ${art.location} | Status: Eradicated cleanly.`,
      },
      suspicious: false,
      collectedAsEvidence: false,
      incidentId: art.incidentId,
    });
    return { ok: true, msg: dt('edrPersistRemovedToast', { name: art.name, host: art.hostname }) };
  }

  blockManualFirewallIndicator(
    rawInput: string,
    officeTime: string,
    career: CareerSystem,
  ): { ok: boolean; wrongAction: boolean; msg: string } {
    const val = rawInput.trim().toLowerCase();
    if (!val) return { ok: false, wrongAction: false, msg: '' };

    const protectedInternal = [
      '10.10.0.15',
      '10.10.0.20',
      '10.10.0.25',
      '10.10.0.53',
      '10.10.1.1',
      'erp.nusantara.local',
      'nas01.nusantara.local',
      'dc-01.nusantara.local',
      'siem.nusantara.local',
      'mail.nusantara.co.id',
    ];
    if (protectedInternal.includes(val)) {
      career.recordMistake(false);
      career.recordCyberAction(false);
      career.addReputation(-4, `Blocked internal corporate infrastructure ${val}`);
      return { ok: false, wrongAction: true, msg: dt('edrWrongBlockToast', { ip: val, domain: 'Internal Corp' }) };
    }

    let matched = false;
    for (const c of this.connections) {
      if (c.suspicious && c.status === 'Active' && (c.remoteIp.toLowerCase() === val || c.domain.toLowerCase() === val)) {
        c.status = 'Blocked';
        if (!this.blockedIps.includes(c.remoteIp)) this.blockedIps.push(c.remoteIp);
        if (!this.blockedDomains.includes(c.domain)) this.blockedDomains.push(c.domain);
        matched = true;
      }
    }

    const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(val);
    if (isIp && !this.blockedIps.includes(val)) this.blockedIps.push(val);
    if (!isIp && !this.blockedDomains.includes(val)) this.blockedDomains.push(val);

    const matchingInc = this.securityIncidents.find(
      (i) =>
        !i.isFalsePositive &&
        i.status !== 'Resolved' &&
        i.status !== 'Escalated' &&
        i.status !== 'DismissedFP' &&
        (i.sourceIp.toLowerCase() === val || i.iocs.some((ioc) => ioc.toLowerCase().includes(val))),
    );
    if (matchingInc) {
      matchingInc.timeline.push({ time: officeTime, text: `[Firewall] Manual block rule added for indicator: ${val}.` });
      matched = true;
    }

    if (matched) {
      career.recordCyberAction(true, 4);
    }
    this.pushEventLog({
      timestamp: officeTime,
      channel: 'Security',
      level: 'Info',
      eventId: '5157',
      source: 'NusaFW Perimeter',
      host: matchingInc?.affectedHost ?? 'FW-EDGE-01',
      deviceId: matchingInc?.targetDeviceId ?? 'finance_pc_01',
      user: 'SOC_ANALYST',
      sourceIp: isIp ? val : undefined,
      summary: {
        id: `Aturan firewall manual diterapkan untuk memblokir indikator: ${val}.`,
        en: `Manual firewall deny rule applied for threat indicator: ${val}.`,
        ja: `手動ファイアウォール規則により脅威指標 ${val} を遮断しました。`,
        zh: `已添加手动防火墙规则封禁威胁指标：${val}。`,
      },
      detail: {
        id: `Indicator: ${val} | Scope: Corporate Perimeter & Endpoint Firewall.`,
        en: `Indicator: ${val} | Scope: Corporate Perimeter & Endpoint Firewall.`,
      },
      suspicious: false,
      collectedAsEvidence: false,
      incidentId: matchingInc?.id,
    });
    return { ok: true, wrongAction: false, msg: dt('edrBlockedConnToast', { ip: val }) };
  }

  fixEndpointConfig(
    deviceId: string,
    action: 'firewall' | 'edr' | 'ports',
    officeTime: string,
    career: CareerSystem,
  ): { ok: boolean; msg: string } {
    const ep = this.endpoints.find((e) => e.deviceId === deviceId);
    if (!ep) return { ok: false, msg: '' };

    let changed = false;
    if (action === 'firewall' && !ep.firewallEnabled) {
      ep.firewallEnabled = true;
      changed = true;
    } else if (action === 'edr' && !ep.edrRealTimeEnabled) {
      ep.edrRealTimeEnabled = true;
      changed = true;
    } else if (action === 'ports' && ep.openRiskyPorts.length > 0) {
      ep.openRiskyPorts = [];
      changed = true;
    }
    if (!changed) return { ok: false, msg: '' };

    // Sync matching vulnerabilities on this host
    for (const v of this.vulnerabilities) {
      if (v.deviceId !== deviceId || v.status !== 'Open') continue;
      if ((action === 'firewall' || action === 'edr') && v.category === 'protection' && ep.firewallEnabled && ep.edrRealTimeEnabled) {
        v.status = 'Remediated';
      } else if (action === 'ports' && v.category === 'ports') {
        v.status = 'Remediated';
      }
    }

    const openVulns = this.vulnerabilities.some((v) => v.deviceId === deviceId && v.status === 'Open');
    const activeMal = this.malwareFindings.some((m) => m.deviceId === deviceId && m.status === 'Active');
    if (ep.firewallEnabled && ep.edrRealTimeEnabled && ep.openRiskyPorts.length === 0 && !openVulns && !activeMal) {
      ep.compliant = true;
    }

    career.recordCyberAction(true, 4);
    const inc = this.securityIncidents.find(
      (c) => c.targetDeviceId === deviceId && c.requiresConfigFix && c.status !== 'Resolved' && c.status !== 'Escalated',
    );
    if (inc) {
      inc.timeline.push({ time: officeTime, text: `[EDR Config] Remediated ${action.toUpperCase()} misconfiguration on ${ep.hostname}.` });
    }

    this.pushEventLog({
      timestamp: officeTime,
      channel: 'System',
      level: 'Info',
      eventId: '7040',
      source: 'NusaShield Config',
      host: ep.hostname,
      deviceId: ep.deviceId,
      user: 'SOC_ANALYST',
      summary: {
        id: `Konfigurasi keamanan (${action.toUpperCase()}) pada ${ep.hostname} telah dipulihkan.`,
        en: `Security configuration (${action.toUpperCase()}) restored on ${ep.hostname}.`,
        ja: `${ep.hostname} のセキュリティ設定 (${action.toUpperCase()}) を正常化しました。`,
        zh: `已修复 ${ep.hostname} 的安全配置 (${action.toUpperCase()})。`,
      },
      detail: {
        id: `Firewall: ${ep.firewallEnabled ? 'ON' : 'OFF'} | EDR Shield: ${ep.edrRealTimeEnabled ? 'ON' : 'OFF'} | Risky Ports: ${ep.openRiskyPorts.length}`,
        en: `Firewall: ${ep.firewallEnabled ? 'ON' : 'OFF'} | EDR Shield: ${ep.edrRealTimeEnabled ? 'ON' : 'OFF'} | Risky Ports: ${ep.openRiskyPorts.length}`,
      },
      suspicious: false,
      collectedAsEvidence: false,
      incidentId: inc?.id,
    });
    return { ok: true, msg: dt('edrConfigFixedToast', { host: ep.hostname, item: action.toUpperCase() }) };
  }

  runEndpointDeepScan(
    deviceId: string,
    officeTime: string,
    career: CareerSystem,
  ): { clean: boolean; reemerged: boolean; msg: string } {
    const ep = this.endpoints.find((e) => e.deviceId === deviceId);
    if (!ep) return { clean: true, reemerged: false, msg: '' };

    const activePersist = this.persistenceArtifacts.find(
      (a) => a.deviceId === deviceId && a.status === 'Active' && (a.kind === 'scheduled_task' || a.kind === 'registry_run'),
    );
    const malOnHost = this.malwareFindings.filter((m) => m.deviceId === deviceId);
    const suspProcOnHost = this.processes.filter((p) => p.deviceId === deviceId && p.suspicious);

    // Realistic Persistence Re-emergence: if persistence wasn't removed yet, threat respawns on reboot/deep scan!
    if (activePersist) {
      let respawned = false;
      for (const m of malOnHost) {
        if (m.status !== 'Active') {
          m.status = 'Active';
          respawned = true;
        }
      }
      for (const p of suspProcOnHost) {
        if (p.status !== 'Running') {
          p.status = 'Running';
          respawned = true;
        }
      }
      if (respawned) {
        ep.antivirusStatus = 'Alert';
        const inc = this.securityIncidents.find((c) => c.id === activePersist.incidentId || c.targetDeviceId === deviceId);
        if (inc) {
          inc.recoveryValidated = false;
          inc.timeline.push({
            time: officeTime,
            text: `[EDR ALERT] Persistence "${activePersist.name}" survived scan & re-spawned malware! Remove persistence first!`,
          });
        }
        return {
          clean: false,
          reemerged: true,
          msg: dt('edrPersistReemergeToast', { name: activePersist.name, host: ep.hostname }),
        };
      }
    }

    const activeMalCount = malOnHost.filter((m) => m.status === 'Active').length;
    const activeProcCount = suspProcOnHost.filter((p) => p.status === 'Running').length;
    const activePersistCount = this.persistenceArtifacts.filter((a) => a.deviceId === deviceId && a.status === 'Active').length;

    if (activeMalCount > 0 || activeProcCount > 0 || activePersistCount > 0) {
      return {
        clean: false,
        reemerged: false,
        msg: dt('edrDeepScanDirty', {
          host: ep.hostname,
          mal: activeMalCount,
          proc: activeProcCount,
          pers: activePersistCount,
        }),
      };
    }

    // Clean deep scan -> validates post-incident recovery!
    const inc = this.securityIncidents.find(
      (c) =>
        c.targetDeviceId === deviceId &&
        c.status !== 'Resolved' &&
        c.status !== 'Escalated' &&
        c.status !== 'DismissedFP',
    );
    if (inc && !inc.recoveryValidated) {
      inc.recoveryValidated = true;
      career.recordCyberAction(true, 4);
      inc.timeline.push({
        time: officeTime,
        text: `[EDR Recovery] Deep scan & persistence verification PASSED on ${ep.hostname} — threat will not return.`,
      });
    }
    return {
      clean: true,
      reemerged: false,
      msg: dt('edrDeepScanClean', { host: ep.hostname }),
    };
  }

  dismissFalsePositive(
    incId: string,
    officeTime: string,
    career: CareerSystem,
    tickets: TicketSystem,
    devices: DeviceManager,
  ): { ok: boolean; wrongAction: boolean; xp: number; rep: number; message: string } {
    const inc = this.securityIncidents.find((c) => c.id === incId);
    if (!inc || inc.status === 'Resolved' || inc.status === 'Escalated' || inc.status === 'DismissedFP') {
      return { ok: false, wrongAction: false, xp: 0, rep: 0, message: '' };
    }

    const st = this.getIncidentContainmentStatus(inc);
    if (!st.evidenceReady) {
      return { ok: false, wrongAction: false, xp: 0, rep: 0, message: dt('irNeedMoreEvidence', { need: inc.minEvidenceCount }) };
    }
    if (!st.rootCauseReady) {
      return { ok: false, wrongAction: false, xp: 0, rep: 0, message: dt('irNeedRootCause') };
    }

    if (!inc.isFalsePositive) {
      inc.mistakesCount += 1;
      career.recordMistake(false);
      career.recordCyberAction(false);
      career.addReputation(-6, `Wrongfully dismissed real threat ${inc.code} as false positive`);
      inc.timeline.push({ time: officeTime, text: `[SOC ERROR] Attempted to dismiss REAL threat as False Positive! Indicators remain active!` });
      return { ok: false, wrongAction: true, xp: 0, rep: 0, message: dt('irDismissFpWrongToast') };
    }

    // Valid False Positive dismissal!
    const ep = this.endpoints.find((e) => e.deviceId === inc.targetDeviceId);
    if (ep && ep.isolated) {
      ep.isolated = false;
      ep.antivirusStatus = 'Protected';
    }
    inc.steps.documented = true;
    inc.steps.remediated = true;
    inc.status = 'DismissedFP';

    const accuracyPenalty = Math.min(12, inc.mistakesCount * 5);
    const xp = Math.max(10, 22 + Math.min(8, inc.evidenceIds.length * 3) - accuracyPenalty);
    const rep = Math.max(4, 11 - Math.floor(accuracyPenalty / 2));
    inc.resolutionNote = `Verified & dismissed as False Positive (${inc.evidenceIds.length} artifacts, zero unnecessary disruption) at ${officeTime}.`;
    inc.timeline.push({ time: officeTime, text: `[IR] ${inc.resolutionNote}` });

    const promo = career.recordCyberIncident(xp);
    career.addReputation(rep, `Blue Team False Positive Triage ${inc.code}`);
    if (inc.linkedTicketId) {
      const dev = devices.get(inc.targetDeviceId);
      if (dev) dev.fixed = true;
      tickets.markDeviceVerified(inc.linkedTicketId, officeTime, false);
    }

    let msg = dt('irDismissFpOkToast', { xp, rep, code: inc.code });
    if (promo.promoted) msg += ` ★ ${dt('carCyberPromoted', { rank: promo.newCyberRank })}`;
    this.pushNotification('incident_resp', `${inc.code} False Positive`, msg, officeTime, 'success');
    return { ok: true, wrongAction: false, xp, rep, message: msg };
  }

  verifyIncidentRootCause(
    incId: string,
    optionId: string,
    officeTime: string,
    career: CareerSystem,
  ): { ok: boolean; msg: string } {
    const inc = this.securityIncidents.find((c) => c.id === incId);
    if (!inc) return { ok: false, msg: '' };
    const opt = inc.rootCauseOptions.find((o) => o.id === optionId);
    if (!opt) return { ok: false, msg: '' };

    inc.selectedRootCauseId = optionId;
    if (opt.correct) {
      inc.rootCauseVerified = true;
      inc.steps.investigated = true;
      career.recordCyberAction(true, 5);
      inc.timeline.push({ time: officeTime, text: `[IR] Verified root cause: ${i18n.loc(opt.label)}` });
      return { ok: true, msg: dt('irRootCauseOk') };
    }

    inc.mistakesCount += 1;
    career.recordMistake(false);
    career.recordCyberAction(false);
    career.addReputation(-4, `Misdiagnosed root cause on ${inc.code}`);
    inc.timeline.push({ time: officeTime, text: `[IR ERROR] Incorrect root cause selected — re-check SIEM & Event Viewer logs!` });
    return { ok: false, msg: dt('irRootCauseWrong') };
  }

  remediateVulnerability(
    vulnId: string,
    officeTime: string,
    career: CareerSystem,
  ): { ok: boolean; promoted: boolean; newRank: string; msg: string } {
    const v = this.vulnerabilities.find((x) => x.id === vulnId);
    if (!v || v.status === 'Remediated') {
      return { ok: false, promoted: false, newRank: '', msg: '' };
    }

    v.status = 'Remediated';
    const ep = this.endpoints.find((e) => e.deviceId === v.deviceId);
    if (ep) {
      if (v.category === 'patch') {
        ep.patchStatus = 'Up-to-Date';
      } else if (v.category === 'ports') {
        ep.openRiskyPorts = [];
      } else if (v.category === 'protection') {
        ep.firewallEnabled = true;
        ep.edrRealTimeEnabled = true;
      } else if (v.category === 'credentials') {
        const u = this.users.find((usr) => usr.deviceId === ep.deviceId);
        if (u) u.mfaEnabled = true;
      }
      const openVulnsOnHost = this.vulnerabilities.some((x) => x.deviceId === ep.deviceId && x.status === 'Open');
      const activeMalOnHost = this.malwareFindings.some((m) => m.deviceId === ep.deviceId && m.status === 'Active');
      if (!openVulnsOnHost && !activeMalOnHost) {
        ep.compliant = true;
      }
    }

    this.pushEventLog({
      timestamp: officeTime,
      channel: 'System',
      level: 'Info',
      eventId: '7040',
      source: 'NusaSec Compliance',
      host: v.hostname,
      deviceId: v.deviceId,
      user: 'SOC_ANALYST',
      summary: {
        id: `Kerentanan ${v.cveOrRule} pada ${v.hostname} berhasil dimitigasi.`,
        en: `Vulnerability ${v.cveOrRule} on ${v.hostname} successfully remediated.`,
        ja: `${v.hostname} の脆弱性 ${v.cveOrRule} を修正しました。`,
        zh: `已成功修复 ${v.hostname} 上的安全漏洞 ${v.cveOrRule}。`,
      },
      detail: {
        id: `Action: ${i18n.loc(v.remediationLabel)} | Status: Verified Compliant.`,
        en: `Action: ${i18n.loc(v.remediationLabel)} | Status: Verified Compliant.`,
      },
      suspicious: false,
      collectedAsEvidence: false,
    });

    const promo = career.recordCyberVulnFixed(v.xpReward);
    career.addReputation(v.repReward, `Remediated ${v.cveOrRule}`);
    const msg = dt('vulnFixedToast', { cve: v.cveOrRule, host: v.hostname, xp: v.xpReward, rep: v.repReward });
    this.pushNotification('security_dash', `${v.cveOrRule} Remediated`, msg, officeTime, 'success');
    return { ok: true, promoted: promo.promoted, newRank: promo.newCyberRank, msg };
  }

  getIncidentContainmentStatus(inc: SecurityIncidentCase): {
    evidenceReady: boolean;
    quarantineReady: boolean;
    processReady: boolean;
    ipBlockReady: boolean;
    accountReady: boolean;
    isolatedReady: boolean;
    persistenceReady: boolean;
    configReady: boolean;
    deepScanReady: boolean;
    rootCauseReady: boolean;
    allContained: boolean;
  } {
    const evidenceReady = inc.evidenceIds.length >= inc.minEvidenceCount;
    const activeMal = this.malwareFindings.some(
      (m) => (m.incidentId === inc.id || m.deviceId === inc.targetDeviceId) && m.status === 'Active',
    );
    const activeProc = this.processes.some(
      (p) => (p.incidentId === inc.id || p.deviceId === inc.targetDeviceId) && p.suspicious && p.status === 'Running',
    );
    const activeConn = this.connections.some(
      (c) => (c.incidentId === inc.id || c.deviceId === inc.targetDeviceId) && c.suspicious && c.status === 'Active',
    );
    const activePersist = this.persistenceArtifacts.some(
      (a) => (a.incidentId === inc.id || a.deviceId === inc.targetDeviceId) && a.suspicious && a.status === 'Active',
    );
    const ep = this.endpoints.find((e) => e.deviceId === inc.targetDeviceId);
    const hostConfigHealthy = Boolean(ep && ep.firewallEnabled && ep.edrRealTimeEnabled && ep.openRiskyPorts.length === 0);
    const userLocked = this.users.find((u) => u.username === inc.affectedUser)?.status === 'Locked';

    const quarantineReady = !inc.requiresQuarantine || !activeMal;
    const processReady = !inc.requiresProcessKill || !activeProc;
    const ipBlockReady = !inc.requiresIpBlock || !activeConn || this.blockedIps.includes(inc.sourceIp);
    const accountReady = !inc.requiresAccountLock || Boolean(userLocked);
    const isolatedReady = !inc.requiresIsolate || inc.steps.endpointIsolated;
    const persistenceReady = !inc.requiresPersistenceRemoval || !activePersist;
    const configReady = !inc.requiresConfigFix || hostConfigHealthy;
    const deepScanReady = !inc.requiresDeepScan || inc.recoveryValidated;
    const rootCauseReady = inc.rootCauseVerified;
    const allContained =
      !inc.isFalsePositive &&
      evidenceReady &&
      quarantineReady &&
      processReady &&
      ipBlockReady &&
      accountReady &&
      isolatedReady &&
      persistenceReady &&
      configReady &&
      deepScanReady &&
      rootCauseReady;

    return {
      evidenceReady,
      quarantineReady,
      processReady,
      ipBlockReady,
      accountReady,
      isolatedReady,
      persistenceReady,
      configReady,
      deepScanReady,
      rootCauseReady,
      allContained,
    };
  }

  getSecuritySummary(): {
    activeThreats: number;
    openIncidents: number;
    openVulns: number;
    suspiciousEvents: number;
    protectedCount: number;
    totalEndpoints: number;
    compliancePct: number;
    score: number;
    riskLevel: 'low' | 'med' | 'high' | 'crit';
  } {
    const activeMalware = this.malwareFindings.filter((m) => m.status === 'Active').length;
    const activePersist = this.persistenceArtifacts.filter((a) => a.status === 'Active').length;
    const openIncidents = this.securityIncidents.filter(
      (c) => c.status !== 'Resolved' && c.status !== 'Escalated' && c.status !== 'DismissedFP',
    ).length;
    const openVulns = this.vulnerabilities.filter((v) => v.status === 'Open').length;
    const suspiciousEvents = this.eventLogs.filter((e) => e.suspicious && !e.collectedAsEvidence).length;
    const activeThreats = activeMalware + openIncidents + activePersist;
    const totalEndpoints = this.endpoints.length;
    const protectedCount = this.endpoints.filter(
      (e) => e.antivirusStatus !== 'Alert' && e.firewallEnabled && e.edrRealTimeEnabled,
    ).length;
    const compliantCount = this.endpoints.filter((e) => e.compliant).length;
    const compliancePct = Math.round((compliantCount / Math.max(1, totalEndpoints)) * 100);
    const score = Math.max(
      22,
      Math.min(
        100,
        100 - activeMalware * 12 - openIncidents * 9 - activePersist * 6 - openVulns * 4 - (this.defsUpToDate ? 0 : 5),
      ),
    );
    const riskLevel =
      activeMalware > 0 || openIncidents >= 2
        ? 'crit'
        : openIncidents === 1 || openVulns >= 4
          ? 'high'
          : openVulns > 0 || !this.defsUpToDate
            ? 'med'
            : 'low';

    return {
      activeThreats,
      openIncidents,
      openVulns,
      suspiciousEvents,
      protectedCount,
      totalEndpoints,
      compliancePct,
      score,
      riskLevel,
    };
  }

  /**
   * Recommends the most relevant Desktop OS app for a given Ticket category.
   */
  static getRecommendedAppForTicket(ticket: Ticket): DesktopAppId {
    switch (ticket.category) {
      case 'security':
        return 'security_dash';
      case 'account':
      case 'access_request':
      case 'software_install':
        return 'sysadmin';
      case 'internet':
      case 'lan':
      case 'network_disruption':
      case 'wifi':
        return 'network';
      case 'power':
      case 'monitor':
      case 'ups_alarm':
        return 'hardware';
      case 'app_error':
      case 'slow_pc':
      case 'email':
      case 'file_sharing':
        return 'remote';
      default:
        return 'ticketing';
    }
  }

  /**
   * Resolves a security incident or escalates it to L2 SOC, grading evidence quality,
   * root-cause accuracy, containment completeness, and proper escalation.
   */
  completeSecurityIncident(
    incId: string,
    mode: 'resolve' | 'escalate',
    officeTime: string,
    career: CareerSystem,
    tickets: TicketSystem,
    devices: DeviceManager,
  ): { ok: boolean; xp: number; rep: number; message: string; nextChainCode?: string } {
    const inc = this.securityIncidents.find((c) => c.id === incId);
    if (!inc || inc.status === 'Resolved' || inc.status === 'Escalated' || inc.status === 'DismissedFP') {
      return { ok: false, xp: 0, rep: 0, message: '' };
    }

    if (inc.isFalsePositive && mode === 'resolve') {
      return { ok: false, xp: 0, rep: 0, message: dt('irUseDismissFpHint') };
    }

    const st = this.getIncidentContainmentStatus(inc);
    if (!st.evidenceReady) {
      return { ok: false, xp: 0, rep: 0, message: dt('irNeedMoreEvidence', { need: inc.minEvidenceCount }) };
    }
    if (!st.rootCauseReady) {
      return { ok: false, xp: 0, rep: 0, message: dt('irNeedRootCause') };
    }

    if (mode === 'resolve') {
      if (!st.quarantineReady) return { ok: false, xp: 0, rep: 0, message: dt('irNeedQuarantine') };
      if (!st.processReady) return { ok: false, xp: 0, rep: 0, message: dt('irNeedProcessKill') };
      if (!st.ipBlockReady) return { ok: false, xp: 0, rep: 0, message: dt('irNeedIpBlock', { ip: inc.sourceIp }) };
      if (!st.accountReady) return { ok: false, xp: 0, rep: 0, message: dt('irNeedAccountLock', { user: inc.affectedUser }) };
      if (!st.persistenceReady) return { ok: false, xp: 0, rep: 0, message: dt('irNeedPersistence') };
      if (!st.configReady) return { ok: false, xp: 0, rep: 0, message: dt('irNeedConfigFix') };
      if (!st.isolatedReady) return { ok: false, xp: 0, rep: 0, message: dt('irNeedIsolate') };
      if (!st.deepScanReady) return { ok: false, xp: 0, rep: 0, message: dt('irNeedDeepScan') };
    }

    inc.steps.documented = true;
    inc.steps.remediated =
      st.quarantineReady &&
      st.processReady &&
      st.ipBlockReady &&
      st.accountReady &&
      st.persistenceReady &&
      st.configReady;
    inc.status = mode === 'resolve' ? 'Resolved' : 'Escalated';

    // Grade XP & Reputation based on difficulty, evidence quality, accuracy, and proper escalation
    const diffBonus = inc.difficulty === 'L3' ? 8 : inc.difficulty === 'L2' ? 4 : 0;
    const evidenceBonus = Math.min(10, inc.evidenceIds.length * 3);
    const accuracyPenalty = Math.min(10, inc.mistakesCount * 4);
    const escalationBonus = mode === 'escalate' && inc.recommendEscalate ? 12 : 0;
    const baseXp = mode === 'resolve' ? 24 : 18;
    const xp = Math.max(12, baseXp + diffBonus + evidenceBonus + escalationBonus - accuracyPenalty);
    const rep = Math.max(6, (mode === 'resolve' ? 12 : 9) + (escalationBonus > 0 ? 5 : 0) - Math.floor(accuracyPenalty / 2));

    inc.resolutionNote =
      mode === 'resolve'
        ? `Contained & remediated ${inc.affectedHost} (${inc.evidenceIds.length} artifacts) at ${officeTime}.`
        : `Escalated with ${inc.evidenceIds.length} correlated artifact(s) to Senior Security (L2 SOC) at ${officeTime}.`;
    const correctRc = inc.rootCauseOptions.find((o) => o.correct);
    inc.postIncidentReport = [
      `CASE: ${inc.code} (${inc.status}) | Closed: ${officeTime}`,
      `CATEGORY: ${i18n.loc(inc.categoryLabel)} | Severity: ${inc.severity}${inc.assessedSeverity ? ` (Analyst: ${inc.assessedSeverity})` : ''}`,
      `SCOPE: ${inc.scopeAssets.join(', ')}${inc.spreadHosts.length > 0 ? ` | Lateral Spread: ${inc.spreadHosts.join(', ')}` : ' | Lateral Spread: Contained (0)'}`,
      `EVIDENCE: ${inc.evidenceIds.length} correlated artifact(s) | Mistakes: ${inc.mistakesCount} | Reinfections: ${inc.reinfectedCount}`,
      `ROOT CAUSE: ${correctRc ? i18n.loc(correctRc.label) : inc.resolutionNote}`,
      `OUTCOME: ${inc.resolutionNote}`,
    ].join('\n');
    inc.timeline.push({ time: officeTime, text: `[IR] ${inc.resolutionNote}` });

    // Restore endpoint health (including any laterally spread endpoints) if resolved
    const ep = this.endpoints.find((e) => e.deviceId === inc.targetDeviceId);
    if (ep) {
      ep.antivirusStatus = mode === 'resolve' ? 'Protected' : 'Isolated';
      const openVulns = this.vulnerabilities.some((v) => v.deviceId === ep.deviceId && v.status === 'Open');
      ep.compliant = mode === 'resolve' && !openVulns && ep.firewallEnabled && ep.edrRealTimeEnabled;
    }
    if (mode === 'resolve' && inc.spreadHosts.length > 0) {
      for (const sh of inc.spreadHosts) {
        const sep = this.endpoints.find((e) => e.hostname === sh);
        if (sep && !sep.isolated) {
          sep.antivirusStatus = 'Protected';
        }
      }
    }

    const promo = career.recordCyberIncident(xp);
    career.addReputation(rep, `Blue Team SOC ${inc.code}`);

    // If linked to an active ServiceDesk ticket, mark device verified!
    if (inc.linkedTicketId) {
      const dev = devices.get(inc.targetDeviceId);
      if (dev) dev.fixed = true;
      tickets.markDeviceVerified(inc.linkedTicketId, officeTime, mode === 'escalate');
    }

    // Advance Multi-Stage Incident Chain if applicable!
    let nextChainCode: string | undefined;
    if (inc.chainId && inc.chainStage && inc.chainTotal && inc.chainStage < inc.chainTotal && inc.chainContext) {
      const nextStage = inc.chainStage + 1;
      const nextPreset = inc.nextChainPreset ?? getNextChainStagePreset(inc.chainId, inc.chainStage);
      if (nextPreset) {
        const followingPreset = nextStage < inc.chainTotal ? getNextChainStagePreset(inc.chainId, nextStage) : undefined;
        const nextInc = this.spawnSecurityIncident(nextPreset, officeTime, undefined, {
          chainId: inc.chainId,
          stage: nextStage,
          total: inc.chainTotal,
          nextPreset: followingPreset,
          context: inc.chainContext,
        });
        nextChainCode = nextInc.code;
      }
    }

    let msg =
      mode === 'resolve'
        ? dt('irCyberXpToast', { xp, rep, code: inc.code })
        : dt('irEscalateToast', { xp, rep, code: inc.code });
    if (promo.promoted) {
      msg += ` ★ ${dt('carCyberPromoted', { rank: promo.newCyberRank })}`;
    }
    if (nextChainCode) {
      msg += ` • ${dt('irChainNextToast', { code: nextChainCode })}`;
    }

    this.pushNotification('incident_resp', `${inc.code} ${inc.status}`, msg, officeTime, 'success');
    return { ok: true, xp, rep, message: msg, nextChainCode };
  }

  assessIncidentSeverity(
    incId: string,
    severity: 'Low' | 'Medium' | 'High' | 'Critical',
    officeTime: string,
  ): { ok: boolean; msg: string } {
    const inc = this.securityIncidents.find((c) => c.id === incId);
    if (!inc) return { ok: false, msg: '' };
    inc.assessedSeverity = severity;
    inc.steps.investigated = true;
    if (inc.status === 'Open') inc.status = 'Investigating';
    inc.timeline.push({ time: officeTime, text: `[Triage] Analyst classified incident severity as ${severity}.` });
    return { ok: true, msg: dt('irSeveritySetToast', { code: inc.code, sev: severity }) };
  }

  /**
   * Advances uncontained real cyber threats over time:
   * - Stage 0 -> 1: Attack escalates on primary host (additional SIEM/Event Viewer telemetry).
   * - Stage 1 -> 2: Attack spreads laterally to an adjacent endpoint, raising severity & rep penalty.
   */
  updateCyberThreats(
    dtSec: number,
    officeTime: string,
    career: CareerSystem,
  ): {
    escalated?: { code: string; host: string };
    spread?: { code: string; from: string; to: string };
  } {
    let escalated: { code: string; host: string } | undefined;
    let spread: { code: string; from: string; to: string } | undefined;

    for (const inc of this.securityIncidents) {
      if (
        inc.isFalsePositive ||
        inc.status === 'Resolved' ||
        inc.status === 'Escalated' ||
        inc.status === 'DismissedFP' ||
        inc.status === 'Contained' ||
        inc.steps.endpointIsolated ||
        inc.currentStageIndex >= 2
      ) {
        continue;
      }

      // Pause spread timer once core active vectors (IP block / Account lock / Process kill) are already contained
      const st = this.getIncidentContainmentStatus(inc);
      const vectorStopped =
        (!inc.requiresIsolate || st.isolatedReady) &&
        (!inc.requiresIpBlock || st.ipBlockReady) &&
        (!inc.requiresAccountLock || st.accountReady) &&
        (!inc.requiresProcessKill || st.processReady);
      if (vectorStopped) continue;

      inc.spreadTimerSec = Math.max(0, inc.spreadTimerSec - dtSec);
      if (inc.spreadTimerSec > 0) continue;

      if (inc.currentStageIndex === 0) {
        inc.currentStageIndex = 1;
        inc.spreadTimerSec = inc.spreadIntervalSec;
        inc.timeline.push({
          time: officeTime,
          text: `[THREAT ESCALATION] ${inc.code} advanced to Stage 2 (Internal Discovery / Credential Harvest) on ${inc.affectedHost}!`,
        });
        this.pushSiem({
          timestamp: officeTime,
          eventId: 'EVT-4648',
          category: 'auth',
          severity: 'High',
          sourceIp: inc.sourceIp,
          targetHost: inc.affectedHost,
          targetDeviceId: inc.targetDeviceId,
          user: inc.affectedUser,
          summary: {
            id: `Eskalasi ancaman: ${inc.affectedHost} melakukan enumerasi SMB & kredensial internal!`,
            en: `Threat escalated: ${inc.affectedHost} probing internal SMB shares & credential cache!`,
            ja: `脅威エスカレーション: ${inc.affectedHost} が社内SMB・認証情報を探索中！`,
            zh: `威胁升级：${inc.affectedHost} 正在探测内网 SMB 共享与凭据缓存！`,
          },
          incidentId: inc.id,
        });
        this.pushEventLog({
          timestamp: officeTime,
          channel: 'Security',
          level: 'Error',
          eventId: '4648',
          source: 'Microsoft-Windows-Security-Auditing',
          host: inc.affectedHost,
          deviceId: inc.targetDeviceId,
          user: inc.affectedUser,
          sourceIp: inc.sourceIp,
          summary: {
            id: `Percobaan login eksplisit (4648) ke host tetangga dari ${inc.affectedHost} — ancaman belum diisolasi!`,
            en: `Explicit credential logon attempt (4648) toward neighboring hosts from uncontained ${inc.affectedHost}!`,
            ja: `未隔離の ${inc.affectedHost} から隣接ホストへの明示的認証試行 (4648)！`,
            zh: `未隔离主机 ${inc.affectedHost} 尝试向相邻主机发起显式凭据登录 (4648)！`,
          },
          detail: {
            id: `Uncontained threat ${inc.code} escalating. Isolate endpoint or block IOC before lateral spread occurs!`,
            en: `Uncontained threat ${inc.code} escalating. Isolate endpoint or block IOC before lateral spread occurs!`,
          },
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: inc.id,
        });
        this.pushNotification(
          'incident_resp',
          `${inc.code} • Escalation`,
          dt('irStageEscalateToast', { code: inc.code, host: inc.affectedHost }),
          officeTime,
          'warn',
        );
        escalated = { code: inc.code, host: inc.affectedHost };
      } else if (inc.currentStageIndex === 1) {
        inc.currentStageIndex = 2;
        inc.spreadTimerSec = 0;
        const originEp = this.endpoints.find((e) => e.deviceId === inc.targetDeviceId);
        const adjacent =
          this.endpoints.find(
            (e) =>
              e.deviceId !== inc.targetDeviceId &&
              !e.isolated &&
              !inc.spreadHosts.includes(e.hostname) &&
              originEp &&
              e.department.en === originEp.department.en,
          ) ??
          this.endpoints.find(
            (e) => e.deviceId !== inc.targetDeviceId && !e.isolated && !inc.spreadHosts.includes(e.hostname),
          );

        if (adjacent) {
          adjacent.antivirusStatus = 'Alert';
          adjacent.compliant = false;
          inc.spreadCount += 1;
          inc.spreadHosts.push(adjacent.hostname);
          if (!inc.scopeAssets.includes(adjacent.hostname)) {
            inc.scopeAssets.push(adjacent.hostname);
          }
          inc.severity = 'Critical';
          inc.urgency = 'Critical';
          career.addReputation(-5, `Delayed containment allowed ${inc.code} to spread to ${adjacent.hostname}`);
          inc.timeline.push({
            time: officeTime,
            text: `[LATERAL SPREAD] Delayed containment! ${inc.code} spread from ${inc.affectedHost} to ${adjacent.hostname} (-5 REP)!`,
          });
          this.pushSiem({
            timestamp: officeTime,
            eventId: 'EVT-5140',
            category: 'network',
            severity: 'Critical',
            sourceIp: originEp?.ip ?? inc.sourceIp,
            targetHost: adjacent.hostname,
            targetDeviceId: adjacent.deviceId,
            user: inc.affectedUser,
            summary: {
              id: `PENYEBARAN LATERAL! Koneksi SMB/WMI mencurigakan dari ${inc.affectedHost} menginfeksi ${adjacent.hostname}!`,
              en: `LATERAL SPREAD! Suspicious SMB/WMI session from ${inc.affectedHost} reached ${adjacent.hostname}!`,
              ja: `横展開発生！${inc.affectedHost} から ${adjacent.hostname} への不正SMB/WMI接続！`,
              zh: `横向扩散！来自 ${inc.affectedHost} 的恶意 SMB/WMI 会话已感染 ${adjacent.hostname}！`,
            },
            incidentId: inc.id,
          });
          this.pushEventLog({
            timestamp: officeTime,
            channel: 'Security',
            level: 'Critical',
            eventId: '5140',
            source: 'NusaShield Lateral-IDS',
            host: adjacent.hostname,
            deviceId: adjacent.deviceId,
            user: inc.affectedUser,
            sourceIp: originEp?.ip ?? inc.sourceIp,
            summary: {
              id: `Penyebaran lateral terdeteksi dari ${inc.affectedHost} ke ${adjacent.hostname} (${inc.code})!`,
              en: `Lateral spread detected from ${inc.affectedHost} to ${adjacent.hostname} (${inc.code})!`,
              ja: `${inc.affectedHost} から ${adjacent.hostname} への横展開を検知 (${inc.code})！`,
              zh: `检测到 ${inc.code} 从 ${inc.affectedHost} 横向扩散至 ${adjacent.hostname}！`,
            },
            detail: {
              id: `SourceHost: ${inc.affectedHost} -> TargetHost: ${adjacent.hostname} (${adjacent.ip}) | Protocol: SMB/ADMIN$`,
              en: `SourceHost: ${inc.affectedHost} -> TargetHost: ${adjacent.hostname} (${adjacent.ip}) | Protocol: SMB/ADMIN$`,
            },
            suspicious: true,
            collectedAsEvidence: false,
            incidentId: inc.id,
          });
          this.pushNotification(
            'incident_resp',
            `${inc.code} • LATERAL SPREAD`,
            dt('irLateralSpreadToast', { code: inc.code, from: inc.affectedHost, to: adjacent.hostname }),
            officeTime,
            'critical',
          );
          spread = { code: inc.code, from: inc.affectedHost, to: adjacent.hostname };
        }
      }
    }

    return { escalated, spread };
  }

  /**
   * Executes a remote or sysadmin remediation action and synchronizes with any active
   * matching ServiceDesk ticket so desktop tools directly drive gameplay!
   */
  applyDesktopTicketRemediation(
    deviceId: string,
    allowedCategories: Ticket['category'][],
    actionLog: string,
    officeTime: string,
    devices: DeviceManager,
    tickets: TicketSystem,
  ): { resolvedTicketId: string | null } {
    const t = tickets.tickets.find(
      (tk) =>
        tk.status === 'In Progress' &&
        tk.targetDeviceId === deviceId &&
        allowedCategories.includes(tk.category),
    );
    if (!t) return { resolvedTicketId: null };

    const dev = devices.get(deviceId);
    if (dev) {
      dev.fixed = true;
      devices.log(deviceId, `[NusaOS] ${actionLog}`);
    }
    tickets.addHistory(t.id, officeTime, `[NusaOS] ${actionLog}`);
    tickets.markDeviceVerified(t.id, officeTime, false);
    this.pushNotification(
      'ticketing',
      `${t.id} Verified`,
      actionLog,
      officeTime,
      'success',
    );
    return { resolvedTicketId: t.id };
  }

  runPing(target: string, devices: DeviceManager): string[] {
    const clean = target.trim() || '10.10.0.53';
    const ep = this.endpoints.find(
      (e) =>
        e.ip === clean ||
        e.hostname.toLowerCase() === clean.toLowerCase(),
    );
    const rack = devices.get('server_rack_core');
    const hasDisruption = rack && !rack.fixed && Boolean(rack.data.disruptTicketId);

    if (ep && !ep.online) {
      return [
        `> ping ${clean} -n 4`,
        `Request timed out. (${ep.hostname} unreachable / powered off)`,
        `Packets: Sent = 4, Received = 0, Lost = 4 (100% loss)`,
      ];
    }
    if (ep && ep.isolated) {
      return [
        `> ping ${clean} -n 4`,
        `Reply blocked: Host ${ep.hostname} is in SOC Network Isolation.`,
        `Packets: Sent = 4, Received = 0, Lost = 4 (100% loss)`,
      ];
    }
    if (hasDisruption) {
      return [
        `> ping ${clean} -n 4`,
        `Reply from ${clean}: bytes=32 time=148ms TTL=64`,
        `Request timed out. (Broadcast storm detected on SW-01 ${String(rack.data.loopPort ?? 'Port 08')})`,
        `Packets: Sent = 4, Received = 2, Lost = 2 (50% loss — HIGH LATENCY)`,
      ];
    }
    const ms = 2 + Math.floor(Math.random() * 6);
    return [
      `> ping ${clean} -n 4`,
      `Reply from ${clean}: bytes=32 time=${ms}ms TTL=64`,
      `Reply from ${clean}: bytes=32 time=${ms + 1}ms TTL=64`,
      `Packets: Sent = 4, Received = 4, Lost = 0 (0% loss) — OK`,
    ];
  }

  runDnsLookup(query: string): string[] {
    const q = (query.trim() || 'erp.nusantara.local').toLowerCase();
    const records: Record<string, string> = {
      'erp.nusantara.local': '10.10.0.15 (A Record)',
      'nas01.nusantara.local': '10.10.0.20 (A Record)',
      'dc-01.nusantara.local': '10.10.0.53 (A Record)',
      'mail.nusantara.co.id': '10.10.0.25 (MX / A Record)',
      'hr-payroll-verify.xyz': '198.51.100.92 [FLAGGED PHISHING DOMAIN]',
    };
    const activeConn = this.connections.find((c) => c.domain.toLowerCase() === q);
    const ep = this.endpoints.find((e) => e.hostname.toLowerCase() === q);
    let resolved = records[q];
    if (!resolved && activeConn) {
      resolved = `${activeConn.remoteIp} ${activeConn.suspicious ? '[FLAGGED MALICIOUS / C2]' : '(Internal Service)'}`;
    } else if (!resolved && ep) {
      resolved = `${ep.ip} (Internal AD Host)`;
    } else if (!resolved) {
      resolved = this.blockedDomains.includes(q) ? '0.0.0.0 [BLOCKED BY NUSAFW]' : '10.10.0.99 (Cached A Record)';
    }
    return [
      `> nslookup ${q} 10.10.0.53`,
      `Server:  dc-01.nusantara.local (10.10.0.53)`,
      `Name:    ${q}`,
      `Address: ${resolved}`,
    ];
  }
}
