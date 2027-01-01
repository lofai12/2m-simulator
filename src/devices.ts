import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { i18n } from './i18n';
import {
  FLOOR_JACK_IDS,
  FLOOR_JACK_SPECS,
  PatchTracingSystem,
  type FloorJackId,
} from './network/patch-tracing';
import type { DeviceState, Ticket } from './types';

export interface DeviceHistoryEntry {
  day: number;
  time: string;
  summary: string;
  outcome: 'fixed' | 'escalated' | 'fault' | 'unresolved';
}

export const T568A_ORDER = [
  'White-Green',
  'Green',
  'White-Orange',
  'Blue',
  'White-Blue',
  'Orange',
  'White-Brown',
  'Brown',
] as const;

export const T568B_ORDER = [
  'White-Orange',
  'Orange',
  'White-Green',
  'Blue',
  'White-Blue',
  'Green',
  'White-Brown',
  'Brown',
] as const;

export class DeviceManager {
  public devices: Map<string, DeviceState> = new Map();
  public patchTracing: PatchTracingSystem = new PatchTracingSystem();
  /** Cross-shift persistent repair/fault memory per device (survives devices.reset()!) */
  public deviceHistory: Map<string, DeviceHistoryEntry[]> = new Map();

  constructor() {
    this.reset();
  }

  async hydrateHistory(): Promise<void> {
    const saved = await loadState<Record<string, DeviceHistoryEntry[]>>('it_device_history_v1', {});
    if (saved && typeof saved === 'object') {
      for (const [devId, entries] of Object.entries(saved)) {
        if (Array.isArray(entries)) {
          this.deviceHistory.set(devId, entries.slice(0, 8));
        }
      }
    }
  }

  recordHistory(
    deviceId: string,
    day: number,
    time: string,
    summary: string,
    outcome: DeviceHistoryEntry['outcome'],
  ): void {
    const list = this.deviceHistory.get(deviceId) ?? [];
    list.unshift({ day, time, summary, outcome });
    if (list.length > 8) list.length = 8;
    this.deviceHistory.set(deviceId, list);
    const out: Record<string, DeviceHistoryEntry[]> = {};
    for (const [k, v] of this.deviceHistory.entries()) {
      out[k] = v;
    }
    void saveState('it_device_history_v1', out);
  }

  getHistory(deviceId: string): DeviceHistoryEntry[] {
    return this.deviceHistory.get(deviceId) ?? [];
  }

  reset(): void {
    this.devices.clear();

    this.devices.set('it_workstation', {
      id: 'it_workstation',
      kind: 'ticket_desk',
      name: {
        id: 'Workstation Tiket IT Support',
        en: 'IT Support Ticketing Workstation',
        ja: 'ITサポートチケット端末',
        zh: 'IT支持工单工作站',
      },
      location: { id: 'Ruang IT Support', en: 'IT Support Room' },
      ticketId: null,
      logs: ['ServiceDesk Pro v4.5 aktif. Siap menerima tiket gangguan kantor.'],
      fixed: true,
      escalated: false,
      data: {},
    });

    this.devices.set('finance_pc_02', {
      id: 'finance_pc_02',
      kind: 'pc',
      name: {
        id: 'Workstation Finance #02 (Bu Rina)',
        en: 'Finance Workstation #02 (Bu Rina)',
      },
      location: { id: 'Meja Finance 02', en: 'Finance Desk 02' },
      ticketId: null,
      logs: ['[DIAG] Workstation siap diperiksa.'],
      fixed: false,
      escalated: false,
      data: {
        faultType: 'power_chain',
        caseOpen: false,
        postProbed: false,
        outletTripped: true,
        outletInspected: false,
        cableLoose: true,
        cableInspected: false,
        psuSwitchOn: false,
        psuInspected: false,
        atx24Loose: false,
        eps8Loose: false,
        atx24Checked: false,
        ramLoose: false,
        ramA2Unlatched: false,
        ramA2Removed: false,
        ramFaulty: false,
        ramRemoved: false,
        ramB2Unlatched: false,
        ramChecked: false,
        storageLoose: false,
        sataDataUnplugged: false,
        sataPowerUnplugged: false,
        storageInterface: 'M.2 NVMe',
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
      },
    });

    this.devices.set('shared_printer', {
      id: 'shared_printer',
      kind: 'printer',
      name: {
        id: 'Printer Multifungsi Bersama (MFP-01)',
        en: 'Shared Multifunction Printer (MFP-01)',
      },
      location: { id: 'Area Printer Bersama', en: 'Shared Printer Area' },
      ticketId: null,
      logs: ['[MFP] Printer MFP-01 standby.'],
      fixed: false,
      escalated: false,
      data: {
        powerOn: true,
        hatchOpen: false,
        paperJammed: true,
        tonerPct: 68,
        queueJobs: 4,
        driverOk: true,
        rollerInspected: false,
        cartridgeInspected: false,
        connInspected: false,
        rollerDirty: false,
        sensorDusty: false,
        cartridgeFault: false,
        cartridgeRemoved: false,
        cartridgeUnlatched: false,
        lanCableLoose: false,
        networkIp: '10.10.2.50',
        testPrinted: false,
        compartments: {
          tray1: { open: false, jammed: true, pullProgress: 0 },
          front: { open: false, jammed: true, pullProgress: 0 },
          rear: { open: false, jammed: false, pullProgress: 0 },
        },
      },
    });

    this.devices.set('crimp_bench', {
      id: 'crimp_bench',
      kind: 'crimp',
      name: {
        id: 'Meja Crimping RJ45 & LAN Tester',
        en: 'RJ45 Crimping Tool & LAN Tester Bench',
      },
      location: { id: 'Ruang IT Support', en: 'IT Support Room' },
      ticketId: null,
      logs: ['[BENCH] Kabel Cat6, stripper, konektor RJ45, tang crimping & LAN tester siap pakai.'],
      fixed: false,
      escalated: false,
      data: {
        requiredStandard: 'T568B',
        step: 0,
        wires: [] as string[],
        paletteOrder: [] as string[],
        crimpedOk: false,
        testedOk: false,
      },
    });

    this.devices.set('server_rack_core', {
      id: 'server_rack_core',
      kind: 'lan',
      name: {
        id: 'Core Switch SW-01 & Patch Panel',
        en: 'Core Network Switch SW-01 & Patch Panel',
      },
      location: { id: 'Ruang Server', en: 'Server Room' },
      ticketId: null,
      logs: ['[NET] Core Switch SW-01 online. Siap untuk pemeriksaan port VLAN dan statistik jaringan.'],
      fixed: false,
      escalated: false,
      data: {
        lanTicketId: null,
        disruptTicketId: null,
        targetPort: 14,
        targetVlan: 'VLAN 20 (Marketing)',
        portPatched: false,
        portVlan: 'VLAN 1 (Default)',
        portEnabled: false,
        cableTraced: false,
        dhcpActive: true,
        // Network disruption state
        loopPort: 'Port 08',
        apName: 'AP-02',
        lossPct: 42,
        statsChecked: false,
        loopPortIsolated: false,
        apRebooted: false,
        latencyVerified: false,
        // Rack UPS 3000VA telemetry
        upsInspected: false,
        upsBreakerTripped: false,
        upsBatteryPct: 100,
        upsLoadPct: 38,
      },
    });

    this.devices.set('marketing_pc_04', {
      id: 'marketing_pc_04',
      kind: 'pc',
      name: {
        id: 'Workstation Marketing #04 (Pak Budi)',
        en: 'Marketing Workstation #04 (Pak Budi)',
      },
      location: { id: 'Meja Marketing 04', en: 'Marketing Desk 04' },
      ticketId: null,
      logs: ['[NIC] Adapter Ethernet standby.'],
      fixed: false,
      escalated: false,
      data: {
        isLanIssue: true,
        requiredStandard: 'T568B',
        targetPort: 14,
        targetVlan: 'VLAN 20 (Marketing)',
        assignedIp: '10.20.4.18',
        cableInspected: false,
        newCablePlugged: false,
        linkUp: false,
        ipAddress: '169.254.0.0 (Tanpa DHCP)',
      },
    });

    this.devices.set('meeting_ac', {
      id: 'meeting_ac',
      kind: 'ac',
      name: {
        id: 'AC Split Ruang Meeting (AC-MR01)',
        en: 'Meeting Room Split AC (AC-MR01)',
      },
      location: { id: 'Ruang Meeting', en: 'Meeting Room' },
      ticketId: null,
      logs: ['[AC-MR01] Unit AC split Ruang Meeting.'],
      fixed: false,
      escalated: false,
      data: {
        needsEscalation: true,
        errorCodeShort: 'E4',
        powerOn: true,
        remoteChecked: false,
        remoteFixed: false,
        airflowChecked: false,
        filterChecked: false,
        filterCleaned: false,
        errorDecoded: false,
      },
    });

    this.devices.set('marketing_mon_02', {
      id: 'marketing_mon_02',
      kind: 'monitor',
      name: {
        id: 'Monitor Marketing #02 (Mbak Sari)',
        en: 'Marketing Display #02 (Mbak Sari)',
      },
      location: { id: 'Meja Marketing 02', en: 'Marketing Desk 02' },
      ticketId: null,
      logs: ['[DISP] Monitor siap diperiksa.'],
      fixed: false,
      escalated: false,
      data: {
        powerOn: true,
        powerInspected: false,
        powerCableLoose: false,
        cableInspected: false,
        correctInput: 'HDMI-1',
        cableLoose: true,
        cableFaulty: false,
        inputSource: 'VGA',
        osdChecked: false,
        displayOutOfRange: false,
        signalLocked: false,
      },
    });

    this.devices.set('finance_pc_01', {
      id: 'finance_pc_01',
      kind: 'software_pc',
      name: {
        id: 'Workstation Finance #01 (Pak Hendra)',
        en: 'Finance Workstation #01 (Pak Hendra)',
      },
      location: { id: 'Meja Finance 01', en: 'Finance Desk 01' },
      ticketId: null,
      logs: ['[NET] Workstation Finance #01 siap diperiksa.'],
      fixed: false,
      escalated: false,
      data: {
        scenario: 'internet',
        netFault: 'bad_dns',
        ipChecked: false,
        pingTested: false,
        proxyChecked: false,
        dnsFixed: false,
        cacheFlushed: false,
        dhcpRenewed: true,
        proxyCleared: true,
        verified: false,
      },
    });

    this.devices.set('hrd_pc_01', {
      id: 'hrd_pc_01',
      kind: 'software_pc',
      name: {
        id: 'Workstation HRD #02 (Bu Linda)',
        en: 'HRD Workstation #02 (Bu Linda)',
      },
      location: { id: 'Meja HRD 02', en: 'HRD Desk 02' },
      ticketId: null,
      logs: ['[AD] Workstation HRD #02 siap diperiksa.'],
      fixed: false,
      escalated: false,
      data: {
        scenario: 'account',
        accountIssue: 'ad_lockout',
        empCode: 'EMP-HRD-014',
        idVerified: false,
        adChecked: false,
        unlocked: false,
        passwordReset: false,
        verified: false,
      },
    });

    this.devices.set('finance_pc_03', {
      id: 'finance_pc_03',
      kind: 'software_pc',
      name: {
        id: 'Workstation Finance #03 (Mbak Dewi)',
        en: 'Finance Workstation #03 (Mbak Dewi)',
      },
      location: { id: 'Meja Finance 03', en: 'Finance Desk 03' },
      ticketId: null,
      logs: ['[APP] Workstation Finance #03 siap diperiksa.'],
      fixed: false,
      escalated: false,
      data: {
        scenario: 'app_error',
        appName: 'NusantaraERP',
        errCode: '0x80070002',
        eventViewed: false,
        cacheCleared: false,
        runtimeRepaired: false,
        verified: false,
      },
    });

    this.devices.set('marketing_pc_01', {
      id: 'marketing_pc_01',
      kind: 'software_pc',
      name: {
        id: 'Workstation Marketing #01 (Mbak Nadia)',
        en: 'Marketing Workstation #01 (Mbak Nadia)',
      },
      location: { id: 'Meja Marketing 01', en: 'Marketing Desk 01' },
      ticketId: null,
      logs: ['[PERF] Workstation Marketing #01 siap diperiksa.'],
      fixed: false,
      escalated: false,
      data: {
        scenario: 'slow_pc',
        tempGb: 48,
        bloatCount: 7,
        taskMgrChecked: false,
        startupCleaned: false,
        tempCleaned: false,
        verified: false,
      },
    });

    this.devices.set('marketing_pc_03', {
      id: 'marketing_pc_03',
      kind: 'software_pc',
      name: {
        id: 'Workstation Marketing #03 (Mas Rizky)',
        en: 'Marketing Workstation #03 (Mas Rizky)',
      },
      location: { id: 'Meja Marketing 03', en: 'Marketing Desk 03' },
      ticketId: null,
      logs: ['[SW] Workstation Marketing #03 siap diperiksa.'],
      fixed: false,
      escalated: false,
      data: {
        scenario: 'software_install',
        softwareName: 'DataPulse Studio v3.4',
        licenseCode: 'LIC-MKT-2026',
        licenseChecked: false,
        diskChecked: false,
        installedOfficial: false,
        verified: false,
      },
    });

    this.devices.set('hrd_pc_02', {
      id: 'hrd_pc_02',
      kind: 'software_pc',
      name: {
        id: 'Workstation HRD #03 (Mas Fajar)',
        en: 'HRD Workstation #03 (Mas Fajar)',
      },
      location: { id: 'Meja HRD 03', en: 'HRD Desk 03' },
      ticketId: null,
      logs: ['[ACL] Workstation HRD #03 siap diperiksa.'],
      fixed: false,
      escalated: false,
      data: {
        scenario: 'access_request',
        sharePath: '\\\\NAS01\\HRD_Archive',
        securityGroup: 'GRP_HRD_STAFF',
        driveLetter: 'Z:',
        approvalChecked: false,
        groupAssigned: false,
        driveMapped: false,
        verified: false,
      },
    });

    this.devices.set('wifi_router', {
      id: 'wifi_router',
      kind: 'wifi_router',
      name: {
        id: 'Router Wi-Fi 6 & Access Point Kantor (AP-CORP-01)',
        en: 'Office Wi-Fi 6 Router & Access Point (AP-CORP-01)',
        ja: '社内Wi-Fi 6ルーター＆アクセスポイント (AP-CORP-01)',
        zh: '办公室 Wi-Fi 6 路由器与无线接入点 (AP-CORP-01)',
      },
      location: { id: 'Koridor Utama (Konsol Wi-Fi)', en: 'Main Corridor (Wi-Fi Console)' },
      ticketId: null,
      logs: ['[WIFI] AP-CORP-01 online. Siap untuk diagnosa sinyal, kabel WAN, DHCP & reboot.'],
      fixed: false,
      escalated: false,
      data: {
        wifiFault: 'channel_interference',
        ssid: 'NusantaraCorp-5G',
        targetChannel: '5GHz Ch 36',
        cablesInspected: false,
        wanLoose: false,
        powerLoose: false,
        signalScanned: false,
        channelCongested: true,
        dhcpInspected: false,
        dhcpExhausted: false,
        rebooted: false,
        verified: false,
      },
    });

    this.devices.set('server_cooling', {
      id: 'server_cooling',
      kind: 'server_cooling',
      name: {
        id: 'Unit Pendingin Rak Server (CRAC-01)',
        en: 'Server Room Cooling Rack & CRAC Unit (CRAC-01)',
        ja: 'サーバールーム冷却ラック (CRAC-01)',
        zh: '机房精密空调与冷却机柜 (CRAC-01)',
      },
      location: { id: 'Ruang Server', en: 'Server Room' },
      ticketId: null,
      logs: ['[CRAC-01] Sistem pendingin rak server aktif. Suhu nominal: 21°C.'],
      fixed: true,
      escalated: false,
      data: {},
    });

    this.devices.set('meeting_tv', {
      id: 'meeting_tv',
      kind: 'meeting_tv',
      name: {
        id: 'Layar Presentasi 65" Ruang Meeting (TV-MR01)',
        en: 'Meeting Room 65" Presentation Display (TV-MR01)',
        ja: '会議室65型プレゼンディスプレイ (TV-MR01)',
        zh: '会议室65英寸演示大屏 (TV-MR01)',
      },
      location: { id: 'Ruang Meeting', en: 'Meeting Room' },
      ticketId: null,
      logs: ['[AV] TV-MR01 & HDMI Matrix Switcher standby.'],
      fixed: true,
      escalated: false,
      data: {
        hdmiChecked: false,
        hdmiLoose: true,
        switcherReset: false,
        inputMatched: false,
        correctSource: 'HDMI-2 (Table Box)',
        currentSource: 'Wireless Cast',
        verified: false,
      },
    });

    this.devices.set('pantry_counter', {
      id: 'pantry_counter',
      kind: 'pantry',
      name: {
        id: 'Konter Kopi & Makan Siang Pantry',
        en: 'Pantry Coffee & Lunch Counter',
        ja: 'パントリー（コーヒー＆ランチ）',
        zh: '茶水间咖啡与午餐吧台',
      },
      location: {
        id: 'Pantry Kantor',
        en: 'Office Pantry',
        ja: 'オフィス・パントリー',
        zh: '办公室茶水间',
      },
      ticketId: null,
      logs: ['[PANTRY] Mesin kopi Nusantara & area makan siang siap dinikmati.'],
      fixed: true,
      escalated: false,
      data: {},
    });

    this.devices.set('repair_bench', {
      id: 'repair_bench',
      kind: 'repair_bench',
      name: {
        id: 'Meja Repair Hardware 3D (IT Lab)',
        en: '3D Hardware Repair Bench (IT Lab)',
        ja: '3Dハードウェア修理ベンチ (ITラボ)',
        zh: '3D 硬件维修工作台 (IT实验室)',
      },
      location: { id: 'Ruang IT Support', en: 'IT Support Room' },
      ticketId: null,
      logs: ['[BENCH] ESD Mat, PC Test Rig & Diagnostic Monitor siap digunakan.'],
      fixed: true,
      escalated: false,
      data: {},
    });

    this.devices.set('srv_rack_compute', {
      id: 'srv_rack_compute',
      kind: 'srv_rack_compute',
      name: {
        id: 'Rack A: Compute & Storage Servers (DC-01 • APP-01 • NAS-01)',
        en: 'Rack A: Compute & Storage Servers (DC-01 • APP-01 • NAS-01)',
        ja: 'ラックA: サーバー群 (DC-01・APP-01・NAS-01)',
        zh: 'A机柜：计算与存储服务器 (DC-01·APP-01·NAS-01)',
      },
      location: { id: 'Ruang Server', en: 'Server Room' },
      ticketId: null,
      logs: ['[RACK-A] DC-01, APP-01 & NAS-01 online.'],
      fixed: true,
      escalated: false,
      data: {},
    });

    this.devices.set('srv_rack_power', {
      id: 'srv_rack_power',
      kind: 'srv_rack_power',
      name: {
        id: 'Rack C: UPS 3000VA & Tower Backup Server (TOWER-BK01)',
        en: 'Rack C: UPS 3000VA & Tower Backup Server (TOWER-BK01)',
        ja: 'ラックC: UPS 3000VA & タワーバックアップサーバー',
        zh: 'C机柜：UPS 3000VA 与塔式备份服务器',
      },
      location: { id: 'Ruang Server', en: 'Server Room' },
      ticketId: null,
      logs: ['[RACK-C] UPS-01 220V 100% & TOWER-BK01 online.'],
      fixed: true,
      escalated: false,
      data: {},
    });

    // 4 interactive office RJ45 Floor/Wall Jacks (FJ-FIN-02, FJ-MKT-04, FJ-HRD-01, FJ-MTG-03)
    this.patchTracing.reset();
    for (const fjId of FLOOR_JACK_IDS) {
      const spec = FLOOR_JACK_SPECS[fjId];
      const rt = this.patchTracing.getJack(fjId);
      this.devices.set(fjId, {
        id: fjId,
        kind: 'floor_jack',
        name: {
          id: `Wall Jack RJ45 ${spec.code} (${spec.department.id})`,
          en: `RJ45 Wall Jack ${spec.code} (${spec.department.en})`,
          ja: `RJ45ウォールジャック ${spec.code} (${spec.department.ja ?? spec.department.en})`,
          zh: `RJ45 墙面网口 ${spec.code} (${spec.department.zh ?? spec.department.en})`,
        },
        location: spec.location,
        ticketId: null,
        logs: [
          rt.linkVerified
            ? `[JACK] ${spec.code} online (1000 Mbps Full Duplex • ${spec.requiredVlanLabel}).`
            : `[JACK] ${spec.code} NO LINK — pasang Tone Generator & lacak di Patch Panel Ruang Server!`,
        ],
        fixed: rt.linkVerified,
        escalated: false,
        data: { jackCode: spec.code, requiredVlan: spec.requiredVlanLabel },
      });
    }
  }

  /**
   * Configures the target device (and linked bench/rack devices for LAN tickets)
   * with a procedurally generated ticket's randomized initial fault state.
   */
  applyTicketConfig(ticket: Ticket): void {
    const dev = this.devices.get(ticket.targetDeviceId);
    if (!dev || !ticket.deviceConfig) return;

    const cfg = ticket.deviceConfig;
    const initialLog = typeof cfg.initialLog === 'string' ? cfg.initialLog : null;

    if (ticket.category === 'floor_jack' && dev.kind === 'floor_jack') {
      const fjId = dev.id as FloorJackId;
      const ppPort = typeof cfg.patchPanelPort === 'number' ? cfg.patchPanelPort : undefined;
      const rt = this.patchTracing.configureJackForTicket(fjId, ticket.id, ppPort);
      dev.ticketId = ticket.id;
      dev.fixed = false;
      dev.escalated = false;
      dev.data = { ...cfg, patchPanelPort: rt.patchPanelPort };
      dev.logs = [
        initialLog ??
          `[${ticket.id}] ${rt.spec.code} NO LINK! Pasang Tone Generator lalu lacak di Patch Panel Rack B.`,
      ];
      return;
    }

    if (ticket.category === 'network_disruption' && dev.id === 'server_rack_core') {
      dev.data.disruptTicketId = ticket.id;
      dev.data.loopPort = cfg.loopPort ?? 'Port 08';
      dev.data.apName = cfg.apName ?? 'AP-02';
      dev.data.lossPct = cfg.lossPct ?? 42;
      dev.data.statsChecked = false;
      dev.data.loopPortIsolated = false;
      dev.data.apRebooted = false;
      dev.data.latencyVerified = false;
      if (initialLog) this.log(dev.id, initialLog);
      return;
    }

    dev.ticketId = ticket.id;
    dev.fixed = false;
    dev.escalated = false;
    dev.data = { ...cfg };
    delete dev.data.initialLog;
    dev.logs = initialLog ? [initialLog] : [`[${ticket.id}] Tiket aktif.`];

    // If this is a LAN crimping ticket, sync both the Crimping Bench and Server Rack Port
    if (ticket.category === 'lan') {
      const std = (cfg.requiredStandard as 'T568A' | 'T568B') ?? 'T568B';
      const bench = this.devices.get('crimp_bench');
      if (bench) {
        bench.ticketId = ticket.id;
        bench.fixed = false;
        bench.data = {
          requiredStandard: std,
          step: 0,
          wires: [] as string[],
          paletteOrder: [] as string[],
          crimpedOk: false,
          testedOk: false,
        };
        bench.logs = [`[BENCH] Tugas ${ticket.id}: Siapkan kabel Cat6 standar ${std} & uji di LAN Tester.`];
      }

      const rack = this.devices.get('server_rack_core');
      if (rack) {
        rack.data.lanTicketId = ticket.id;
        rack.data.targetPort = cfg.targetPort ?? 14;
        rack.data.targetVlan = cfg.targetVlan ?? 'VLAN 20 (Marketing)';
        rack.data.portPatched = false;
        rack.data.portVlan = 'VLAN 1 (Default)';
        rack.data.portEnabled = false;
        rack.data.cableTraced = false;
        rack.fixed = false;
        this.log(
          rack.id,
          `[SW-01] Tiket ${ticket.id}: Port ${rack.data.targetPort} ADMIN DOWN (butuh ${rack.data.targetVlan}).`,
        );
      }
    }
  }

  get(id: string): DeviceState | undefined {
    return this.devices.get(id);
  }

  getDisplayName(id: string): string {
    const d = this.devices.get(id);
    return d ? i18n.loc(d.name) : id;
  }

  log(id: string, msg: string): void {
    const dev = this.devices.get(id);
    if (!dev) return;
    dev.logs.push(msg);
    if (dev.logs.length > 14) dev.logs.shift();
  }
}
