import { i18n } from './i18n';
import type { LocalizedText } from './types';

export type ServerHostId = 'dc_01' | 'app_01' | 'nas_01' | 'fw_01' | 'tower_bk01';

export interface ServerServiceState {
  id: string;
  name: string;
  port: string;
  running: boolean;
  configError: string | null;
}

export interface ServerHostState {
  id: ServerHostId;
  hostname: string;
  assetTag: string;
  ip: string;
  rackId: 'rack_a' | 'rack_b' | 'rack_c';
  rackUnit: string;
  role: LocalizedText;
  // Physical hardware state (MUST be fixed physically in Server Room!)
  psu1Ok: boolean;
  psu2Ok: boolean;
  cablePlugged: boolean;
  sfpLinkOk: boolean;
  raidStatus: 'OPTIMAL' | 'DEGRADED' | 'REBUILDING';
  raidFailedBay: number | null; // 1..4
  powerOn: boolean;
  tempC: number;
  // Digital / OS telemetry
  cpuPct: number;
  ramPct: number;
  storageUsedPct: number;
  lastBackupAt: string;
  backupOk: boolean;
  permissionsOk: boolean;
  services: ServerServiceState[];
  eventLogs: Array<{ time: string; level: 'INFO' | 'WARN' | 'ERROR'; msg: string }>;
}

export interface FiberSfpState {
  portName: string;
  moduleHealthy: boolean;
  cableSeated: boolean;
  rxPowerDbm: number; // -3.2 healthy, -40.0 down
}

export interface FirewallRuleState {
  id: string;
  name: string;
  port: string;
  action: 'ALLOW' | 'DENY';
  shouldBe: 'ALLOW' | 'DENY';
}

export interface RackUpsState {
  assetTag: string;
  inputAcOk: boolean;
  breakerTripped: boolean;
  batteryHealthy: boolean;
  batteryPct: number;
  loadPct: number;
  inspected: boolean;
}

export type InfraFaultScenario =
  | 'dns_service_down'
  | 'dhcp_service_down'
  | 'firewall_rule_block'
  | 'file_share_down'
  | 'raid_degraded'
  | 'server_psu_failed'
  | 'fiber_sfp_down'
  | 'ups_battery_fault';

export interface ActiveInfraIssue {
  id: string;
  scenario: InfraFaultScenario;
  layer: 'physical' | 'software';
  targetHostId: ServerHostId;
  rackId: 'rack_a' | 'rack_b' | 'rack_c';
  title: LocalizedText;
  symptom: LocalizedText;
  resolved: boolean;
}

/**
 * Shared live Office Infrastructure state linking:
 * - Physical 3D Server Room (Rack A Compute/NAS, Rack B Core Switch/Router/Firewall/Fiber, Rack C UPS/Tower)
 * - NusaOS Network Tools (Ping, DNS Lookup, Traceroute, Port Status)
 * - NusaOS Remote Server Administration Console
 */
export class InfrastructureSystem {
  public hosts: Map<ServerHostId, ServerHostState> = new Map();
  public fiberUplink: FiberSfpState = {
    portName: 'SFP+ 0/25 (Core ↔ Rack A)',
    moduleHealthy: true,
    cableSeated: true,
    rxPowerDbm: -3.2,
  };
  public firewallRules: FirewallRuleState[] = [];
  public ups: RackUpsState = {
    assetTag: 'AST-PWR-UPS01',
    inputAcOk: true,
    breakerTripped: false,
    batteryHealthy: true,
    batteryPct: 100,
    loadPct: 42,
    inspected: false,
  };
  public activeIssue: ActiveInfraIssue | null = null;
  private issueSeq = 1;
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
    this.hosts.clear();
    this.activeIssue = null;
    this.issueSeq = 1;

    this.fiberUplink = {
      portName: 'SFP+ 0/25 (SW-01 ↔ Rack A Trunk)',
      moduleHealthy: true,
      cableSeated: true,
      rxPowerDbm: -3.2,
    };

    this.ups = {
      assetTag: 'AST-PWR-UPS01',
      inputAcOk: true,
      breakerTripped: false,
      batteryHealthy: true,
      batteryPct: 100,
      loadPct: 42,
      inspected: false,
    };

    this.firewallRules = [
      { id: 'FW-R01', name: 'Corporate DNS (UDP/TCP 53)', port: '53', action: 'ALLOW', shouldBe: 'ALLOW' },
      { id: 'FW-R02', name: 'Internal ERP HTTPS (TCP 443)', port: '443', action: 'ALLOW', shouldBe: 'ALLOW' },
      { id: 'FW-R03', name: 'NAS SMB File Share (TCP 445 Internal)', port: '445', action: 'ALLOW', shouldBe: 'ALLOW' },
      { id: 'FW-R04', name: 'Block External RDP (TCP 3389 WAN)', port: '3389', action: 'DENY', shouldBe: 'DENY' },
    ];

    this.hosts.set('dc_01', {
      id: 'dc_01',
      hostname: 'DC-01.nusantara.local',
      assetTag: 'AST-SRV-DC01',
      ip: '10.10.0.53',
      rackId: 'rack_a',
      rackUnit: 'Rack A • U1-U2',
      role: { id: 'Domain Controller, DNS & DHCP', en: 'Domain Controller, DNS & DHCP' },
      psu1Ok: true,
      psu2Ok: true,
      cablePlugged: true,
      sfpLinkOk: true,
      raidStatus: 'OPTIMAL',
      raidFailedBay: null,
      powerOn: true,
      tempC: 36,
      cpuPct: 22,
      ramPct: 48,
      storageUsedPct: 41,
      lastBackupAt: '06:00',
      backupOk: true,
      permissionsOk: true,
      services: [
        { id: 'dns', name: 'Internal DNS Server', port: 'UDP/53', running: true, configError: null },
        { id: 'dhcp', name: 'Corporate DHCP Service', port: 'UDP/67', running: true, configError: null },
        { id: 'ad_ds', name: 'Active Directory DS', port: 'TCP/389', running: true, configError: null },
      ],
      eventLogs: [
        { time: '08:00', level: 'INFO', msg: 'DC-01 booted cleanly. AD/DNS/DHCP operational.' },
      ],
    });

    this.hosts.set('app_01', {
      id: 'app_01',
      hostname: 'APP-01.nusantara.local',
      assetTag: 'AST-SRV-NAS01',
      ip: '10.10.0.15',
      rackId: 'rack_a',
      rackUnit: 'Rack A • U3-U4',
      role: { id: 'Server Aplikasi ERP & Web Internal', en: 'ERP Application & Internal Web Server' },
      psu1Ok: true,
      psu2Ok: true,
      cablePlugged: true,
      sfpLinkOk: true,
      raidStatus: 'OPTIMAL',
      raidFailedBay: null,
      powerOn: true,
      tempC: 39,
      cpuPct: 34,
      ramPct: 61,
      storageUsedPct: 58,
      lastBackupAt: '06:15',
      backupOk: true,
      permissionsOk: true,
      services: [
        { id: 'erp_api', name: 'NusantaraERP Core Service', port: 'TCP/443', running: true, configError: null },
        { id: 'pg_db', name: 'PostgreSQL ERP Cluster', port: 'TCP/5432', running: true, configError: null },
      ],
      eventLogs: [
        { time: '08:00', level: 'INFO', msg: 'NusantaraERP v5.4 worker pool healthy (24 connections).' },
      ],
    });

    this.hosts.set('nas_01', {
      id: 'nas_01',
      hostname: 'NAS-01.nusantara.local',
      assetTag: 'AST-SRV-NAS01',
      ip: '10.10.0.20',
      rackId: 'rack_a',
      rackUnit: 'Rack A • U5-U6',
      role: { id: 'NAS Storage Server (RAID-5) & File Share', en: 'NAS Storage Server (RAID-5) & File Share' },
      psu1Ok: true,
      psu2Ok: true,
      cablePlugged: true,
      sfpLinkOk: true,
      raidStatus: 'OPTIMAL',
      raidFailedBay: null,
      powerOn: true,
      tempC: 38,
      cpuPct: 19,
      ramPct: 44,
      storageUsedPct: 67,
      lastBackupAt: '05:30',
      backupOk: true,
      permissionsOk: true,
      services: [
        { id: 'smb', name: 'SMB / CIFS File Share', port: 'TCP/445', running: true, configError: null },
        { id: 'nfs', name: 'Backup Snapshot Daemon', port: 'TCP/2049', running: true, configError: null },
      ],
      eventLogs: [
        { time: '08:00', level: 'INFO', msg: 'RAID-5 Pool (4×4TB) status: OPTIMAL (12.0 TB online).' },
      ],
    });

    this.hosts.set('fw_01', {
      id: 'fw_01',
      hostname: 'FW-01.nusantara.local',
      assetTag: 'AST-NET-SW01',
      ip: '10.10.1.2',
      rackId: 'rack_b',
      rackUnit: 'Rack B • U3 (Firewall)',
      role: { id: 'Firewall Appliance & Edge Gateway', en: 'Firewall Appliance & Edge Gateway' },
      psu1Ok: true,
      psu2Ok: true,
      cablePlugged: true,
      sfpLinkOk: true,
      raidStatus: 'OPTIMAL',
      raidFailedBay: null,
      powerOn: true,
      tempC: 41,
      cpuPct: 28,
      ramPct: 39,
      storageUsedPct: 22,
      lastBackupAt: '04:00',
      backupOk: true,
      permissionsOk: true,
      services: [
        { id: 'fw_engine', name: 'Stateful Packet Filter', port: 'ALL', running: true, configError: null },
        { id: 'vpn_gw', name: 'IPSec / ZeroTrust VPN', port: 'UDP/500', running: true, configError: null },
      ],
      eventLogs: [
        { time: '08:00', level: 'INFO', msg: 'Firewall policy set v3.12 active. 0 blocked internal flows.' },
      ],
    });

    this.hosts.set('tower_bk01', {
      id: 'tower_bk01',
      hostname: 'TOWER-BK01.nusantara.local',
      assetTag: 'AST-PWR-UPS01',
      ip: '10.10.0.30',
      rackId: 'rack_c',
      rackUnit: 'Rack C • Tower Backup',
      role: { id: 'Tower Backup & Local Management Server', en: 'Tower Backup & Local Management Server' },
      psu1Ok: true,
      psu2Ok: true,
      cablePlugged: true,
      sfpLinkOk: true,
      raidStatus: 'OPTIMAL',
      raidFailedBay: null,
      powerOn: true,
      tempC: 35,
      cpuPct: 14,
      ramPct: 31,
      storageUsedPct: 54,
      lastBackupAt: '06:30',
      backupOk: true,
      permissionsOk: true,
      services: [
        { id: 'backup_srv', name: 'NusaBackup Vault Agent', port: 'TCP/9443', running: true, configError: null },
        { id: 'ups_mon', name: 'UPS SNMP Telemetry Agent', port: 'UDP/161', running: true, configError: null },
      ],
      eventLogs: [
        { time: '08:00', level: 'INFO', msg: 'UPS-01 online (220V, 100% battery). Nightly backup verified.' },
      ],
    });

    this.emit();
  }

  getHost(id: ServerHostId): ServerHostState {
    return this.hosts.get(id)!;
  }

  /**
   * True if a server is physically powered on and reachable over the network from IT Workstation.
   */
  isHostReachable(id: ServerHostId): boolean {
    const h = this.hosts.get(id);
    if (!h) return false;
    const hasPower =
      h.powerOn &&
      (h.psu1Ok || h.psu2Ok) &&
      (!this.ups.breakerTripped || this.ups.batteryPct > 0);
    if (!hasPower) return false;
    if (!h.cablePlugged) return false;
    // Rack A servers depend on the SFP+ Fiber uplink to Core Switch Rack B!
    if (h.rackId === 'rack_a' && (!this.fiberUplink.moduleHealthy || !this.fiberUplink.cableSeated)) {
      return false;
    }
    return true;
  }

  /**
   * Simulates UPS battery drain while AC breaker is tripped and gradual recharge once AC returns.
   */
  update(dt: number, officeTime = '08:00'): void {
    if (!Number.isFinite(dt) || dt <= 0) return;
    if (this.ups.breakerTripped) {
      if (this.ups.batteryPct > 0) {
        const loadFactor = Math.max(0.4, Math.min(2.0, this.ups.loadPct / 42));
        // Healthy battery drains gently (~0.08%/s); degraded VRLA pack drains faster (~0.18%/s)
        const baseDrainPerSec = this.ups.batteryHealthy ? 0.08 : 0.18;
        const prev = this.ups.batteryPct;
        this.ups.batteryPct = Math.max(0, Number((prev - baseDrainPerSec * loadFactor * dt).toFixed(2)));
        if (prev > 0 && this.ups.batteryPct <= 0) {
          this.ups.batteryPct = 0;
          const bk = this.hosts.get('tower_bk01');
          bk?.eventLogs.unshift({
            time: officeTime,
            level: 'ERROR',
            msg: 'UPS-01 CRITICAL: Battery depleted (0%) — Rack AC output lost! Reset breaker & replace VRLA pack!',
          });
          this.emit();
        }
      }
    } else if (this.ups.batteryHealthy && this.ups.batteryPct < 100) {
      this.ups.batteryPct = Math.min(100, Number((this.ups.batteryPct + 0.35 * dt).toFixed(2)));
    }
  }

  isDnsHealthy(): boolean {
    if (!this.isHostReachable('dc_01')) return false;
    const dc = this.getHost('dc_01');
    const dnsSvc = dc.services.find((s) => s.id === 'dns');
    const fwDns = this.firewallRules.find((r) => r.port === '53');
    return Boolean(dnsSvc?.running && !dnsSvc.configError && fwDns?.action === 'ALLOW');
  }

  isDhcpHealthy(): boolean {
    if (!this.isHostReachable('dc_01')) return false;
    const dc = this.getHost('dc_01');
    const dhcpSvc = dc.services.find((s) => s.id === 'dhcp');
    return Boolean(dhcpSvc?.running && !dhcpSvc.configError);
  }

  isErpReachable(): boolean {
    if (!this.isHostReachable('app_01')) return false;
    const app = this.getHost('app_01');
    const erpSvc = app.services.find((s) => s.id === 'erp_api');
    const fwErp = this.firewallRules.find((r) => r.port === '443');
    return Boolean(erpSvc?.running && fwErp?.action === 'ALLOW');
  }

  isFileShareReachable(): boolean {
    if (!this.isHostReachable('nas_01')) return false;
    const nas = this.getHost('nas_01');
    const smbSvc = nas.services.find((s) => s.id === 'smb');
    const fwSmb = this.firewallRules.find((r) => r.port === '445');
    return Boolean(smbSvc?.running && nas.permissionsOk && fwSmb?.action === 'ALLOW');
  }

  /**
   * Returns overall health status for each physical rack in the 3D Server Room
   * so 3D LEDs and interaction badges stay in sync.
   */
  getRackHealth(rackId: 'rack_a' | 'rack_b' | 'rack_c'): 'ok' | 'warn' | 'fault' {
    if (rackId === 'rack_a') {
      const aHosts = [this.getHost('dc_01'), this.getHost('app_01'), this.getHost('nas_01')];
      for (const h of aHosts) {
        if (!h.powerOn || (!h.psu1Ok && !h.psu2Ok) || !h.cablePlugged) return 'fault';
        if (!h.psu1Ok || !h.psu2Ok || h.raidStatus === 'DEGRADED' || h.services.some((s) => !s.running)) return 'warn';
      }
      return 'ok';
    }
    if (rackId === 'rack_b') {
      if (!this.fiberUplink.moduleHealthy || !this.fiberUplink.cableSeated) return 'fault';
      if (this.firewallRules.some((r) => r.action !== r.shouldBe)) return 'warn';
      return 'ok';
    }
    // rack_c
    if (this.ups.breakerTripped || !this.ups.batteryHealthy) return 'fault';
    const bk = this.getHost('tower_bk01');
    if (!bk.powerOn || !bk.cablePlugged || !bk.backupOk) return 'warn';
    return 'ok';
  }

  /**
   * Inject a realistic physical or software infrastructure fault for gameplay / tickets.
   */
  triggerScenario(scenario: InfraFaultScenario, officeTime: string): ActiveInfraIssue {
    const id = `INF-${String(this.issueSeq++).padStart(3, '0')}`;
    let issue: ActiveInfraIssue;

    if (scenario === 'dns_service_down') {
      const dc = this.getHost('dc_01');
      const svc = dc.services.find((s) => s.id === 'dns')!;
      svc.running = false;
      svc.configError = 'Zone cache corruption (SERVFAIL)';
      dc.eventLogs.unshift({ time: officeTime, level: 'ERROR', msg: 'DNS Server service stopped unexpectedly (Event 4015).' });
      issue = {
        id,
        scenario,
        layer: 'software',
        targetHostId: 'dc_01',
        rackId: 'rack_a',
        title: { id: 'DNS Internal Tidak Merespons (DC-01)', en: 'Internal DNS Unresponsive (DC-01)' },
        symptom: { id: 'Domain internal (erp.nusantara.local) gagal resolve (SERVFAIL).', en: 'Internal hostnames fail DNS lookup (SERVFAIL).' },
        resolved: false,
      };
    } else if (scenario === 'dhcp_service_down') {
      const dc = this.getHost('dc_01');
      const svc = dc.services.find((s) => s.id === 'dhcp')!;
      svc.running = false;
      svc.configError = 'DHCP Scope Lease Pool Stalled';
      dc.eventLogs.unshift({ time: officeTime, level: 'ERROR', msg: 'DHCP Service halted — clients receiving 169.254.x.x APIPA.' });
      issue = {
        id,
        scenario,
        layer: 'software',
        targetHostId: 'dc_01',
        rackId: 'rack_a',
        title: { id: 'Layanan DHCP Bermasalah (DC-01)', en: 'DHCP Service Halted (DC-01)' },
        symptom: { id: 'Perangkat baru gagal mendapat IP otomatis.', en: 'New workstations fail to obtain DHCP leases.' },
        resolved: false,
      };
    } else if (scenario === 'firewall_rule_block') {
      const rule = this.firewallRules.find((r) => r.port === '443')!;
      rule.action = 'DENY';
      const fw = this.getHost('fw_01');
      fw.eventLogs.unshift({ time: officeTime, level: 'WARN', msg: 'Rule FW-R02 modified to DENY TCP/443 internal traffic!' });
      issue = {
        id,
        scenario,
        layer: 'software',
        targetHostId: 'fw_01',
        rackId: 'rack_b',
        title: { id: 'Aturan Firewall Salah (ERP Terblokir)', en: 'Misconfigured Firewall Rule (ERP Blocked)' },
        symptom: { id: 'Koneksi ke erp.nusantara.local (TCP 443) ditolak oleh FW-01.', en: 'Connections to erp.nusantara.local (TCP 443) dropped by FW-01.' },
        resolved: false,
      };
    } else if (scenario === 'file_share_down') {
      const nas = this.getHost('nas_01');
      const smb = nas.services.find((s) => s.id === 'smb')!;
      smb.running = false;
      nas.permissionsOk = false;
      nas.eventLogs.unshift({ time: officeTime, level: 'ERROR', msg: 'SMB/CIFS File Share daemon stopped & ACL mismatch detected.' });
      issue = {
        id,
        scenario,
        layer: 'software',
        targetHostId: 'nas_01',
        rackId: 'rack_a',
        title: { id: 'Server File NAS-01 Tidak Dapat Diakses', en: 'NAS-01 File Server Inaccessible' },
        symptom: { id: 'Folder shared Finance & Marketing gagal dibuka (Access Denied / SMB Down).', en: 'Department shared folders unreachable (SMB Down / ACL Error).' },
        resolved: false,
      };
    } else if (scenario === 'raid_degraded') {
      const nas = this.getHost('nas_01');
      nas.raidStatus = 'DEGRADED';
      nas.raidFailedBay = 3;
      nas.eventLogs.unshift({ time: officeTime, level: 'ERROR', msg: 'CRITICAL: RAID-5 Degraded — Drive Bay 3 SMART Failure! Physical hot-swap required.' });
      issue = {
        id,
        scenario,
        layer: 'physical',
        targetHostId: 'nas_01',
        rackId: 'rack_a',
        title: { id: 'RAID-5 Degraded pada NAS-01 (Bay 3 Rusak)', en: 'NAS-01 RAID-5 Degraded (Bay 3 Drive Fault)' },
        symptom: { id: 'LED amber berkedip di Rack A NAS-01. Butuh penggantian fisik HDD Enterprise.', en: 'Amber fault LED flashing on Rack A NAS-01. Physical Enterprise HDD swap required.' },
        resolved: false,
      };
    } else if (scenario === 'server_psu_failed') {
      const app = this.getHost('app_01');
      app.psu1Ok = false;
      app.psu2Ok = false;
      app.powerOn = false;
      app.eventLogs.unshift({ time: officeTime, level: 'ERROR', msg: 'CRITICAL: Server APP-01 PSU Fault (0V) — Host Offline! Physical PSU replacement required.' });
      issue = {
        id,
        scenario,
        layer: 'physical',
        targetHostId: 'app_01',
        rackId: 'rack_a',
        title: { id: 'PSU Server APP-01 Rusak (Host Mati)', en: 'APP-01 Server PSU Failed (Host Offline)' },
        symptom: { id: 'Server ERP APP-01 tidak bisa di-ping & remote gagal. Cek fisik Rack A di Ruang Server!', en: 'APP-01 ERP server unreachable via ping/remote. Inspect physical Rack A in Server Room!' },
        resolved: false,
      };
    } else if (scenario === 'fiber_sfp_down') {
      this.fiberUplink.moduleHealthy = false;
      this.fiberUplink.rxPowerDbm = -40.0;
      const fw = this.getHost('fw_01');
      fw.eventLogs.unshift({ time: officeTime, level: 'ERROR', msg: 'LINK DOWN: SFP+ 0/25 Fiber Uplink to Rack A lost optical signal (-40 dBm)!' });
      issue = {
        id,
        scenario,
        layer: 'physical',
        targetHostId: 'fw_01',
        rackId: 'rack_b',
        title: { id: 'Gangguan Fiber Optic / Modul SFP+ (Rack B)', en: 'Fiber Optic / SFP+ Transceiver Failure (Rack B)' },
        symptom: { id: 'Seluruh server di Rack A (DC-01, APP-01, NAS-01) putus jaringan! Cek fisik port SFP+ di Ruang Server.', en: 'All Rack A servers unreachable! Inspect physical SFP+ fiber uplink in Server Room.' },
        resolved: false,
      };
    } else {
      // ups_battery_fault
      this.ups.batteryHealthy = false;
      this.ups.batteryPct = 14;
      this.ups.breakerTripped = true;
      const bk = this.getHost('tower_bk01');
      bk.eventLogs.unshift({ time: officeTime, level: 'ERROR', msg: 'UPS-01 CRITICAL: Battery Pack Degraded (14%) & Input Breaker Tripped!' });
      issue = {
        id,
        scenario: 'ups_battery_fault',
        layer: 'physical',
        targetHostId: 'tower_bk01',
        rackId: 'rack_c',
        title: { id: 'Gangguan Baterai & Breaker UPS-01 (Rack C)', en: 'UPS-01 Battery & Breaker Fault (Rack C)' },
        symptom: { id: 'Alarm UPS berbunyi di Ruang Server. Perlu penggantian baterai VRLA & reset breaker fisik.', en: 'UPS alarm active in Server Room. Physical VRLA battery replacement & breaker reset needed.' },
        resolved: false,
      };
    }

    this.activeIssue = issue;
    this.emit();
    return issue;
  }

  /**
   * Check whether the currently active infrastructure issue has been resolved.
   */
  checkActiveIssueResolved(officeTime: string): boolean {
    if (!this.activeIssue || this.activeIssue.resolved) return false;
    const sc = this.activeIssue.scenario;
    let ok = false;
    if (sc === 'dns_service_down') ok = this.isDnsHealthy();
    else if (sc === 'dhcp_service_down') ok = this.isDhcpHealthy();
    else if (sc === 'firewall_rule_block') ok = this.firewallRules.every((r) => r.action === r.shouldBe);
    else if (sc === 'file_share_down') ok = this.isFileShareReachable();
    else if (sc === 'raid_degraded') ok = this.getHost('nas_01').raidStatus !== 'DEGRADED';
    else if (sc === 'server_psu_failed') {
      const app = this.getHost('app_01');
      ok = app.powerOn && (app.psu1Ok || app.psu2Ok);
    } else if (sc === 'fiber_sfp_down') {
      ok = this.fiberUplink.moduleHealthy && this.fiberUplink.cableSeated;
    } else if (sc === 'ups_battery_fault') {
      ok = this.ups.batteryHealthy && !this.ups.breakerTripped;
    }

    if (ok) {
      this.activeIssue.resolved = true;
      const host = this.getHost(this.activeIssue.targetHostId);
      host.eventLogs.unshift({
        time: officeTime,
        level: 'INFO',
        msg: `[RESOLVED] ${i18n.loc(this.activeIssue.title)} — system verified healthy.`,
      });
      this.emit();
      return true;
    }
    return false;
  }

  /**
   * Remote service restart (only succeeds if host is physically reachable!).
   */
  remoteRestartService(
    hostId: ServerHostId,
    serviceId: string,
    officeTime: string,
  ): { ok: boolean; msg: string } {
    if (!this.isHostReachable(hostId)) {
      return {
        ok: false,
        msg:
          i18n.lang === 'id'
            ? `[REMOTE GAGAL] ${this.getHost(hostId).hostname} tidak dapat dijangkau! Periksa daya PSU / kabel LAN / Fiber SFP+ secara fisik di Ruang Server.`
            : `[REMOTE FAILED] ${this.getHost(hostId).hostname} unreachable! Check physical PSU power / LAN / Fiber SFP+ in the Server Room.`,
      };
    }
    const host = this.getHost(hostId);
    const svc = host.services.find((s) => s.id === serviceId);
    if (!svc) return { ok: false, msg: 'Service not found.' };
    svc.running = true;
    svc.configError = null;
    host.eventLogs.unshift({ time: officeTime, level: 'INFO', msg: `Service '${svc.name}' restarted remotely — status RUNNING.` });
    this.checkActiveIssueResolved(officeTime);
    this.emit();
    return {
      ok: true,
      msg:
        i18n.lang === 'id'
          ? `Layanan ${svc.name} pada ${host.hostname} berhasil direstart (RUNNING).`
          : `Service ${svc.name} on ${host.hostname} restarted cleanly (RUNNING).`,
    };
  }

  remoteFixPermissions(hostId: ServerHostId, officeTime: string): { ok: boolean; msg: string } {
    if (!this.isHostReachable(hostId)) {
      return { ok: false, msg: '[REMOTE FAILED] Host unreachable — check physical Server Room link.' };
    }
    const host = this.getHost(hostId);
    host.permissionsOk = true;
    host.eventLogs.unshift({ time: officeTime, level: 'INFO', msg: 'ACL & Department Share Permissions synchronized with AD.' });
    this.checkActiveIssueResolved(officeTime);
    this.emit();
    return { ok: true, msg: `ACL permissions restored on ${host.hostname}.` };
  }

  remoteToggleFirewallRule(ruleId: string, officeTime: string): { ok: boolean; msg: string } {
    if (!this.isHostReachable('fw_01')) {
      return { ok: false, msg: '[REMOTE FAILED] FW-01 unreachable — check physical Server Room Rack B.' };
    }
    const rule = this.firewallRules.find((r) => r.id === ruleId);
    if (!rule) return { ok: false, msg: 'Rule not found.' };
    rule.action = rule.action === 'ALLOW' ? 'DENY' : 'ALLOW';
    this.getHost('fw_01').eventLogs.unshift({
      time: officeTime,
      level: 'INFO',
      msg: `Firewall rule ${rule.id} (${rule.name}) changed to ${rule.action}.`,
    });
    this.checkActiveIssueResolved(officeTime);
    this.emit();
    return { ok: true, msg: `Rule ${rule.id} set to ${rule.action}.` };
  }

  remoteRunBackup(hostId: ServerHostId, officeTime: string): { ok: boolean; msg: string } {
    if (!this.isHostReachable(hostId)) {
      return { ok: false, msg: '[REMOTE FAILED] Host unreachable — check physical link.' };
    }
    const host = this.getHost(hostId);
    host.backupOk = true;
    host.lastBackupAt = officeTime;
    host.eventLogs.unshift({ time: officeTime, level: 'INFO', msg: `Snapshot backup completed cleanly at ${officeTime}.` });
    this.emit();
    return { ok: true, msg: `Backup completed on ${host.hostname} (${officeTime}).` };
  }

  /**
   * Physical Server Room actions (require being at the physical rack!).
   */
  physicalReseatFiber(officeTime: string): { ok: boolean; msg: string } {
    this.fiberUplink.cableSeated = true;
    if (this.fiberUplink.moduleHealthy) {
      this.fiberUplink.rxPowerDbm = -3.2;
      this.checkActiveIssueResolved(officeTime);
      this.emit();
      return { ok: true, msg: 'Fiber LC patch cord reseated (-3.2 dBm Rx). Link UP!' };
    }
    this.emit();
    return {
      ok: false,
      msg:
        i18n.lang === 'id'
          ? 'Kabel fiber sudah rapat, tapi modul SFP+ 10G tetap -40 dBm (RUSAK). Ganti modul SFP+ dari Inventory!'
          : 'Fiber cord is seated, but SFP+ 10G module remains at -40 dBm (FAULTY). Replace SFP+ module from Inventory!',
    };
  }

  physicalReplaceSfp(officeTime: string): void {
    this.fiberUplink.moduleHealthy = true;
    this.fiberUplink.cableSeated = true;
    this.fiberUplink.rxPowerDbm = -3.1;
    this.getHost('fw_01').eventLogs.unshift({
      time: officeTime,
      level: 'INFO',
      msg: 'Physical SFP+ 10GBASE-SR module replaced — optical link UP (-3.1 dBm).',
    });
    this.checkActiveIssueResolved(officeTime);
    this.emit();
  }

  physicalReplaceServerPsu(hostId: ServerHostId, officeTime: string): void {
    const h = this.getHost(hostId);
    h.psu1Ok = true;
    h.psu2Ok = true;
    h.powerOn = true;
    h.eventLogs.unshift({
      time: officeTime,
      level: 'INFO',
      msg: 'Physical hot-swap 750W PSU installed. Server powered ON cleanly.',
    });
    this.checkActiveIssueResolved(officeTime);
    this.emit();
  }

  physicalSwapRaidDrive(officeTime: string): void {
    const nas = this.getHost('nas_01');
    nas.raidFailedBay = null;
    nas.raidStatus = 'OPTIMAL';
    nas.eventLogs.unshift({
      time: officeTime,
      level: 'INFO',
      msg: 'Physical Bay 3 Enterprise 4TB HDD swapped — RAID-5 rebuild verified OPTIMAL.',
    });
    this.checkActiveIssueResolved(officeTime);
    this.emit();
  }

  physicalResetUpsBreaker(officeTime: string): void {
    this.ups.breakerTripped = false;
    this.getHost('tower_bk01').eventLogs.unshift({
      time: officeTime,
      level: 'INFO',
      msg: 'UPS-01 AC input breaker reset physically at Rack C.',
    });
    this.checkActiveIssueResolved(officeTime);
    this.emit();
  }

  physicalReplaceUpsBattery(officeTime: string): void {
    this.ups.batteryHealthy = true;
    this.ups.batteryPct = 100;
    this.getHost('tower_bk01').eventLogs.unshift({
      time: officeTime,
      level: 'INFO',
      msg: 'UPS-01 VRLA 12V 9Ah battery pack replaced — 100% charge OK.',
    });
    this.checkActiveIssueResolved(officeTime);
    this.emit();
  }

  physicalPowerCycleHost(hostId: ServerHostId, officeTime: string): { ok: boolean; msg: string } {
    const h = this.getHost(hostId);
    if (!h.psu1Ok && !h.psu2Ok) {
      return {
        ok: false,
        msg:
          i18n.lang === 'id'
            ? `${h.hostname} gagal menyala — kedua PSU mati (0V)! Ganti PSU fisik dulu.`
            : `${h.hostname} failed to power on — PSU dead (0V)! Replace physical PSU first.`,
      };
    }
    h.powerOn = true;
    h.eventLogs.unshift({ time: officeTime, level: 'INFO', msg: 'Physical front-panel power cycle completed.' });
    this.checkActiveIssueResolved(officeTime);
    this.emit();
    return { ok: true, msg: `${h.hostname} power-cycled cleanly.` };
  }

  exportState(): {
    issueSeq: number;
    fiberUplink: FiberSfpState;
    ups: RackUpsState;
    firewallActions: Record<string, 'ALLOW' | 'DENY'>;
    hosts: Record<
      string,
      {
        psu1Ok: boolean;
        psu2Ok: boolean;
        cablePlugged: boolean;
        sfpLinkOk: boolean;
        raidStatus: ServerHostState['raidStatus'];
        raidFailedBay: number | null;
        powerOn: boolean;
        backupOk: boolean;
        lastBackupAt: string;
        permissionsOk: boolean;
        services: Array<{ id: string; running: boolean; configError: string | null }>;
      }
    >;
    activeIssue: ActiveInfraIssue | null;
  } {
    const firewallActions: Record<string, 'ALLOW' | 'DENY'> = {};
    for (const r of this.firewallRules) {
      firewallActions[r.id] = r.action;
    }
    const hosts: Record<
      string,
      {
        psu1Ok: boolean;
        psu2Ok: boolean;
        cablePlugged: boolean;
        sfpLinkOk: boolean;
        raidStatus: ServerHostState['raidStatus'];
        raidFailedBay: number | null;
        powerOn: boolean;
        backupOk: boolean;
        lastBackupAt: string;
        permissionsOk: boolean;
        services: Array<{ id: string; running: boolean; configError: string | null }>;
      }
    > = {};
    for (const [id, h] of this.hosts.entries()) {
      hosts[id] = {
        psu1Ok: h.psu1Ok,
        psu2Ok: h.psu2Ok,
        cablePlugged: h.cablePlugged,
        sfpLinkOk: h.sfpLinkOk,
        raidStatus: h.raidStatus,
        raidFailedBay: h.raidFailedBay,
        powerOn: h.powerOn,
        backupOk: h.backupOk,
        lastBackupAt: h.lastBackupAt,
        permissionsOk: h.permissionsOk,
        services: h.services.map((s) => ({
          id: s.id,
          running: s.running,
          configError: s.configError,
        })),
      };
    }
    return {
      issueSeq: this.issueSeq,
      fiberUplink: { ...this.fiberUplink },
      ups: { ...this.ups },
      firewallActions,
      hosts,
      activeIssue: this.activeIssue ? { ...this.activeIssue } : null,
    };
  }

  hydrateState(saved: unknown): void {
    if (!saved || typeof saved !== 'object') return;
    const raw = saved as Partial<ReturnType<InfrastructureSystem['exportState']>>;
    if (Number.isFinite(raw.issueSeq) && Number(raw.issueSeq) >= 1) {
      this.issueSeq = Math.floor(Number(raw.issueSeq));
    }
    if (raw.fiberUplink && typeof raw.fiberUplink === 'object') {
      this.fiberUplink = {
        ...this.fiberUplink,
        moduleHealthy: Boolean(raw.fiberUplink.moduleHealthy),
        cableSeated: Boolean(raw.fiberUplink.cableSeated),
        rxPowerDbm: Number.isFinite(raw.fiberUplink.rxPowerDbm)
          ? Number(raw.fiberUplink.rxPowerDbm)
          : this.fiberUplink.rxPowerDbm,
      };
    }
    if (raw.ups && typeof raw.ups === 'object') {
      this.ups = {
        ...this.ups,
        inputAcOk: Boolean(raw.ups.inputAcOk),
        breakerTripped: Boolean(raw.ups.breakerTripped),
        batteryHealthy: Boolean(raw.ups.batteryHealthy),
        batteryPct: Number.isFinite(raw.ups.batteryPct)
          ? Math.max(0, Math.min(100, Number(raw.ups.batteryPct)))
          : this.ups.batteryPct,
        loadPct: Number.isFinite(raw.ups.loadPct)
          ? Math.max(5, Math.min(100, Number(raw.ups.loadPct)))
          : this.ups.loadPct,
        inspected: Boolean(raw.ups.inspected),
      };
    }
    if (raw.firewallActions && typeof raw.firewallActions === 'object') {
      for (const r of this.firewallRules) {
        const act = raw.firewallActions[r.id];
        if (act === 'ALLOW' || act === 'DENY') r.action = act;
      }
    }
    if (raw.hosts && typeof raw.hosts === 'object') {
      for (const [id, h] of this.hosts.entries()) {
        const savedHost = raw.hosts[id];
        if (!savedHost || typeof savedHost !== 'object') continue;
        h.psu1Ok = Boolean(savedHost.psu1Ok);
        h.psu2Ok = Boolean(savedHost.psu2Ok);
        h.cablePlugged = Boolean(savedHost.cablePlugged);
        h.sfpLinkOk = Boolean(savedHost.sfpLinkOk);
        if (
          savedHost.raidStatus === 'OPTIMAL' ||
          savedHost.raidStatus === 'DEGRADED' ||
          savedHost.raidStatus === 'REBUILDING'
        ) {
          h.raidStatus = savedHost.raidStatus;
        }
        h.raidFailedBay = Number.isFinite(savedHost.raidFailedBay)
          ? Number(savedHost.raidFailedBay)
          : null;
        h.powerOn = Boolean(savedHost.powerOn);
        h.backupOk = Boolean(savedHost.backupOk);
        if (typeof savedHost.lastBackupAt === 'string') h.lastBackupAt = savedHost.lastBackupAt;
        h.permissionsOk = Boolean(savedHost.permissionsOk);
        if (Array.isArray(savedHost.services)) {
          for (const svc of h.services) {
            const ss = savedHost.services.find((x) => x.id === svc.id);
            if (ss) {
              svc.running = Boolean(ss.running);
              svc.configError = typeof ss.configError === 'string' ? ss.configError : null;
            }
          }
        }
      }
    }
    if (raw.activeIssue && typeof raw.activeIssue === 'object' && raw.activeIssue.id) {
      this.activeIssue = { ...raw.activeIssue };
    } else {
      this.activeIssue = null;
    }
    this.emit();
  }
}
