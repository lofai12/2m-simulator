import type { LocalizedText } from '../types';

export type FloorJackId = 'fj_fin_02' | 'fj_mkt_04' | 'fj_hrd_01' | 'fj_mtg_03';

export type PatchCordColor = 'blue' | 'yellow' | 'teal';

export type SwitchPortStatus = 'in_use' | 'available' | 'dead' | 'admin_down';

export interface SwitchPortSpec {
  port: number; // 1..24
  vlanId: 10 | 20 | 30 | 99;
  vlanLabel: string;
  status: SwitchPortStatus;
  assignedTo?: string;
}

export interface FloorJackSpec {
  id: FloorJackId;
  code: string;
  department: LocalizedText;
  location: LocalizedText;
  reporterId: string;
  reporterName: string;
  requiredVlanId: 10 | 20 | 30;
  requiredVlanLabel: string;
  assignedIp: string;
  gatewayIp: string;
  /** World coordinates [x, y, z, rotY] for 3D wall/floor jack placement */
  worldPos: [number, number, number, number];
}

export interface FloorJackRuntime {
  id: FloorJackId;
  spec: FloorJackSpec;
  /** Hidden true patch panel port (1..24) where this jack terminates */
  patchPanelPort: number;
  /** Whether the jack currently has a fault / unpatched link */
  faultActive: boolean;
  /** Whether the Tone Generator (Toner) is clipped onto this jack */
  tonerAttached: boolean;
  /** Whether the player has traced & locked its patchPanelPort with the Inductive Probe */
  traced: boolean;
  /** Currently patched switch port (1..24) or null */
  patchedSwitchPort: number | null;
  /** Color of the Cat6 patch cord used */
  patchCordColor: PatchCordColor;
  /** Whether link & ping verification passed */
  linkVerified: boolean;
  /** Linked ticket ID if driven by an active ticket */
  ticketId: string | null;
}

export const FLOOR_JACK_SPECS: Record<FloorJackId, FloorJackSpec> = {
  fj_fin_02: {
    id: 'fj_fin_02',
    code: 'FJ-FIN-02',
    department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
    location: {
      id: 'Wall Jack Finance (FJ-FIN-02)',
      en: 'Finance Wall Jack (FJ-FIN-02)',
      ja: '経理部ウォールジャック (FJ-FIN-02)',
      zh: '财务部墙面网口 (FJ-FIN-02)',
    },
    reporterId: 'bu_rina',
    reporterName: 'Bu Rina',
    requiredVlanId: 10,
    requiredVlanLabel: 'VLAN 10 (Finance)',
    assignedIp: '10.10.10.22',
    gatewayIp: '10.10.10.1',
    worldPos: [-3.9, 0.38, -11.84, 0],
  },
  fj_mkt_04: {
    id: 'fj_mkt_04',
    code: 'FJ-MKT-04',
    department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
    location: {
      id: 'Wall Jack Marketing (FJ-MKT-04)',
      en: 'Marketing Wall Jack (FJ-MKT-04)',
      ja: 'マーケティング部ウォールジャック (FJ-MKT-04)',
      zh: '市场部墙面网口 (FJ-MKT-04)',
    },
    reporterId: 'pak_budi',
    reporterName: 'Pak Budi',
    requiredVlanId: 20,
    requiredVlanLabel: 'VLAN 20 (Marketing)',
    assignedIp: '10.20.4.24',
    gatewayIp: '10.20.4.1',
    worldPos: [-15.84, 0.38, 7.2, Math.PI / 2],
  },
  fj_hrd_01: {
    id: 'fj_hrd_01',
    code: 'FJ-HRD-01',
    department: { id: 'HRD', en: 'HRD', ja: '人事部', zh: '人事部' },
    location: {
      id: 'Wall Jack HRD (FJ-HRD-01)',
      en: 'HRD Wall Jack (FJ-HRD-01)',
      ja: '人事部ウォールジャック (FJ-HRD-01)',
      zh: '人事部墙面网口 (FJ-HRD-01)',
    },
    reporterId: 'pak_dodi',
    reporterName: 'Pak Dodi',
    requiredVlanId: 30,
    requiredVlanLabel: 'VLAN 30 (HRD/Ops)',
    assignedIp: '10.30.1.18',
    gatewayIp: '10.30.1.1',
    worldPos: [4.2, 0.38, -11.84, 0],
  },
  fj_mtg_03: {
    id: 'fj_mtg_03',
    code: 'FJ-MTG-03',
    department: { id: 'Ruang Meeting', en: 'Meeting Room', ja: '会議室', zh: '会议室' },
    location: {
      id: 'Wall Jack Ruang Meeting (FJ-MTG-03)',
      en: 'Meeting Room Wall Jack (FJ-MTG-03)',
      ja: '会議室ウォールジャック (FJ-MTG-03)',
      zh: '会议室墙面网口 (FJ-MTG-03)',
    },
    reporterId: 'maya',
    reporterName: 'Maya',
    requiredVlanId: 30,
    requiredVlanLabel: 'VLAN 30 (HRD/Ops)',
    assignedIp: '10.30.5.12',
    gatewayIp: '10.30.5.1',
    worldPos: [-0.85, 0.38, 8.85, Math.PI / 2],
  },
};

export const FLOOR_JACK_IDS: FloorJackId[] = ['fj_fin_02', 'fj_mkt_04', 'fj_hrd_01', 'fj_mtg_03'];

export interface ProbeResult {
  port: number;
  signalPct: number; // 0..100
  isExactMatch: boolean;
  matchedJackId: FloorJackId | null;
}

export interface LinkTestResult {
  ok: boolean;
  reason: 'no_patch' | 'dead_port' | 'admin_down' | 'vlan_mismatch' | 'ok';
  summary: LocalizedText;
  terminalLines: string[];
  isDiagnosticMistake?: boolean;
}

/**
 * Manages the 24-port Server Room Patch Panel (PP-01..PP-24),
 * 24-port Core Switch SW-01, Tone Generator attachment on office RJ45 floor/wall jacks,
 * Inductive Probe tracing, Cat6 patch cord routing, and 1000Mbps Link/Ping verification.
 */
export class PatchTracingSystem {
  public jacks: Map<FloorJackId, FloorJackRuntime> = new Map();
  public switchPorts: SwitchPortSpec[] = [];
  public selectedCordColor: PatchCordColor = 'blue';
  public lastProbedPort: number | null = null;
  public lastProbeSignal = 0;
  public lastSelectedPatchPort: number | null = null;
  public lastTestOutput: string[] = [];

  constructor() {
    this.reset();
  }

  reset(): void {
    this.jacks.clear();
    this.lastProbedPort = null;
    this.lastProbeSignal = 0;
    this.lastSelectedPatchPort = null;
    this.lastTestOutput = [];

    // Default patch panel assignments (distinct ports across 1..24)
    const defaultPp: Record<FloorJackId, number> = {
      fj_fin_02: 6,
      fj_mkt_04: 14,
      fj_hrd_01: 19,
      fj_mtg_03: 22,
    };

    for (const id of FLOOR_JACK_IDS) {
      const spec = FLOOR_JACK_SPECS[id];
      this.jacks.set(id, {
        id,
        spec,
        patchPanelPort: defaultPp[id],
        faultActive: id === 'fj_fin_02', // One jack starts unpatched so players can try it immediately
        tonerAttached: false,
        traced: false,
        patchedSwitchPort: id === 'fj_fin_02' ? null : (id === 'fj_mkt_04' ? 14 : id === 'fj_hrd_01' ? 19 : 22),
        patchCordColor: 'blue',
        linkVerified: id !== 'fj_fin_02',
        ticketId: null,
      });
    }

    this.buildSwitchPorts();
  }

  private buildSwitchPorts(): void {
    // 24-port Managed Switch SW-01 with realistic VLAN layout, busy ports, dead ports, and admin-down ports
    const specs: Array<{ vlanId: 10 | 20 | 30 | 99; status: SwitchPortStatus; assignedTo?: string }> = [
      { vlanId: 10, status: 'in_use', assignedTo: 'FIN-01' },     // SW-01
      { vlanId: 10, status: 'in_use', assignedTo: 'FIN-03' },     // SW-02
      { vlanId: 10, status: 'available' },                        // SW-03 (Good Finance)
      { vlanId: 10, status: 'dead' },                             // SW-04 (Dead PHY)
      { vlanId: 10, status: 'admin_down' },                       // SW-05 (Disabled)
      { vlanId: 10, status: 'available' },                        // SW-06 (Good Finance)
      { vlanId: 20, status: 'in_use', assignedTo: 'MKT-01' },     // SW-07
      { vlanId: 20, status: 'in_use', assignedTo: 'MKT-02' },     // SW-08
      { vlanId: 20, status: 'available' },                        // SW-09 (Good Marketing)
      { vlanId: 20, status: 'dead' },                             // SW-10 (Dead PHY)
      { vlanId: 20, status: 'in_use', assignedTo: 'MKT-03' },     // SW-11
      { vlanId: 20, status: 'admin_down' },                       // SW-12 (Disabled)
      { vlanId: 20, status: 'available' },                        // SW-13 (Good Marketing)
      { vlanId: 20, status: 'in_use', assignedTo: 'MKT-04' },     // SW-14
      { vlanId: 30, status: 'in_use', assignedTo: 'HRD-02' },     // SW-15
      { vlanId: 30, status: 'available' },                        // SW-16 (Good HRD/Ops)
      { vlanId: 30, status: 'admin_down' },                       // SW-17 (Disabled)
      { vlanId: 30, status: 'in_use', assignedTo: 'HRD-03' },     // SW-18
      { vlanId: 30, status: 'in_use', assignedTo: 'HRD-01' },     // SW-19
      { vlanId: 30, status: 'dead' },                             // SW-20 (Dead PHY)
      { vlanId: 30, status: 'available' },                        // SW-21 (Good HRD/Ops)
      { vlanId: 30, status: 'in_use', assignedTo: 'MTG-03' },     // SW-22
      { vlanId: 99, status: 'available' },                        // SW-23 (Guest/Isolated trap)
      { vlanId: 99, status: 'available' },                        // SW-24 (Guest/Isolated trap)
    ];

    const vlanName = (v: 10 | 20 | 30 | 99) =>
      v === 10
        ? 'VLAN 10 (Finance)'
        : v === 20
          ? 'VLAN 20 (Marketing)'
          : v === 30
            ? 'VLAN 30 (HRD/Ops)'
            : 'VLAN 99 (Guest)';

    this.switchPorts = specs.map((s, idx) => ({
      port: idx + 1,
      vlanId: s.vlanId,
      vlanLabel: vlanName(s.vlanId),
      status: s.status,
      assignedTo: s.assignedTo,
    }));
  }

  /**
   * Configures a floor jack for a procedurally generated floor_jack ticket:
   * assigns a fresh randomized patch panel port (1..24) and sets it unlinked.
   */
  configureJackForTicket(jackId: FloorJackId, ticketId: string, patchPanelPort?: number): FloorJackRuntime {
    const jack = this.jacks.get(jackId)!;
    const usedPp = new Set<number>();
    for (const other of this.jacks.values()) {
      if (other.id !== jackId) usedPp.add(other.patchPanelPort);
    }
    let chosenPp = patchPanelPort ?? (1 + Math.floor(Math.random() * 24));
    while (usedPp.has(chosenPp)) {
      chosenPp = (chosenPp % 24) + 1;
    }

    // Free up any previous switch port this jack held
    if (jack.patchedSwitchPort !== null) {
      const sp = this.switchPorts[jack.patchedSwitchPort - 1];
      if (sp && sp.assignedTo === jack.spec.code) {
        sp.status = 'available';
        sp.assignedTo = undefined;
      }
    }

    jack.patchPanelPort = chosenPp;
    jack.faultActive = true;
    jack.tonerAttached = false;
    jack.traced = false;
    jack.patchedSwitchPort = null;
    jack.linkVerified = false;
    jack.ticketId = ticketId;
    this.lastProbedPort = null;
    this.lastProbeSignal = 0;
    this.lastSelectedPatchPort = null;
    this.lastTestOutput = [];
    return jack;
  }

  getJack(id: FloorJackId): FloorJackRuntime {
    return this.jacks.get(id)!;
  }

  getActiveTonerJack(): FloorJackRuntime | null {
    for (const j of this.jacks.values()) {
      if (j.tonerAttached) return j;
    }
    return null;
  }

  /** Only one physical Tone Generator exists in the IT toolkit—moving it detaches from any previous jack. */
  toggleToner(jackId: FloorJackId): boolean {
    const target = this.jacks.get(jackId);
    if (!target) return false;
    const willAttach = !target.tonerAttached;
    for (const j of this.jacks.values()) {
      j.tonerAttached = false;
    }
    target.tonerAttached = willAttach;
    if (willAttach) {
      this.lastProbedPort = null;
      this.lastProbeSignal = 0;
    }
    return willAttach;
  }

  /**
   * Sweep the Inductive Tone Probe across patch panel port `ppPort` (1..24).
   * Returns signal strength (0..100%) based on distance from the active toned port.
   */
  probePatchPort(ppPort: number): ProbeResult {
    this.lastProbedPort = ppPort;
    const active = this.getActiveTonerJack();
    if (!active) {
      this.lastProbeSignal = 0;
      return { port: ppPort, signalPct: 0, isExactMatch: false, matchedJackId: null };
    }

    const dist = Math.abs(ppPort - active.patchPanelPort);
    let signalPct = 0;
    if (dist === 0) {
      signalPct = 98;
      active.traced = true;
      this.lastSelectedPatchPort = ppPort;
    } else if (dist === 1) {
      signalPct = 48;
    } else if (dist === 2) {
      signalPct = 22;
    } else if (dist === 3) {
      signalPct = 10;
    } else {
      signalPct = 3;
    }

    this.lastProbeSignal = signalPct;
    return {
      port: ppPort,
      signalPct,
      isExactMatch: dist === 0,
      matchedJackId: dist === 0 ? active.id : null,
    };
  }

  /**
   * Patch a Cat6 cord from a traced Patch Panel port to a Switch Port (1..24).
   */
  patchToSwitchPort(jackId: FloorJackId, swPort: number, color: PatchCordColor): { ok: boolean; error?: LocalizedText } {
    const jack = this.jacks.get(jackId);
    const sp = this.switchPorts[swPort - 1];
    if (!jack || !sp) return { ok: false };

    if (!jack.traced) {
      return {
        ok: false,
        error: {
          id: 'Lacak port Patch Panel dulu dengan Inductive Probe sebelum memasang kabel patch!',
          en: 'Trace the matching Patch Panel port with the Inductive Probe before patching!',
          ja: 'パッチコードを挿す前に、トーンプローブで一致するパッチパネルポートを特定してください！',
          zh: '跳线前请先使用寻线探测笔定位对应的配线架端口！',
        },
      };
    }

    if (sp.status === 'in_use' && sp.assignedTo !== jack.spec.code) {
      return {
        ok: false,
        error: {
          id: `SW-${String(swPort).padStart(2, '0')} sedang dipakai perangkat ${sp.assignedTo}! Jangan cabut kabel karyawan lain.`,
          en: `SW-${String(swPort).padStart(2, '0')} is already in use by ${sp.assignedTo}! Do not unplug active staff.`,
          ja: `SW-${String(swPort).padStart(2, '0')}は${sp.assignedTo}が使用中です！稼働中ケーブルを抜かないでください。`,
          zh: `SW-${String(swPort).padStart(2, '0')} 正被 ${sp.assignedTo} 占用！请勿拔除其他员工网线。`,
        },
      };
    }

    // Detach previous switch port if any
    if (jack.patchedSwitchPort !== null && jack.patchedSwitchPort !== swPort) {
      const prev = this.switchPorts[jack.patchedSwitchPort - 1];
      if (prev && prev.assignedTo === jack.spec.code) {
        prev.status = 'available';
        prev.assignedTo = undefined;
      }
    }

    jack.patchedSwitchPort = swPort;
    jack.patchCordColor = color;
    jack.linkVerified = false;
    return { ok: true };
  }

  unpatchJack(jackId: FloorJackId): void {
    const jack = this.jacks.get(jackId);
    if (!jack) return;
    if (jack.patchedSwitchPort !== null) {
      const prev = this.switchPorts[jack.patchedSwitchPort - 1];
      if (prev && prev.assignedTo === jack.spec.code) {
        prev.status = 'available';
        prev.assignedTo = undefined;
      }
    }
    jack.patchedSwitchPort = null;
    jack.linkVerified = false;
  }

  /**
   * Run Link & Ping Test on a floor jack after patching in Server Room.
   */
  runLinkAndPingTest(jackId: FloorJackId): LinkTestResult {
    const jack = this.jacks.get(jackId)!;
    const ppLabel = `PP-${String(jack.patchPanelPort).padStart(2, '0')}`;

    if (!jack.traced || jack.patchedSwitchPort === null) {
      const lines = [
        `> link-test --jack ${jack.spec.code}`,
        `[PHY] Carrier: NO LINK (Open Circuit / Unpatched at Server Room)`,
        `[HINT] Attach Toner -> Probe Patch Panel -> Patch Cat6 to SW-01.`,
      ];
      this.lastTestOutput = lines;
      return {
        ok: false,
        reason: 'no_patch',
        summary: {
          id: `Tidak ada sinyal link di ${jack.spec.code}. Lacak port Patch Panel & pasang kabel Cat6 ke Core Switch!`,
          en: `No link carrier on ${jack.spec.code}. Trace the Patch Panel port & patch a Cat6 cord to Core Switch!`,
          ja: `${jack.spec.code}にリンク信号がありません。パッチパネルを特定しスイッチへ接続してください！`,
          zh: `${jack.spec.code} 无链路信号。请先定位配线架端口并跳线至核心交换机！`,
        },
        terminalLines: lines,
      };
    }

    const sp = this.switchPorts[jack.patchedSwitchPort - 1];
    const swLabel = `SW-${String(sp.port).padStart(2, '0')}`;

    if (sp.status === 'dead') {
      const lines = [
        `> link-test --jack ${jack.spec.code} --path ${ppLabel} -> ${swLabel}`,
        `[PHY] ${swLabel} Hardware PHY Fault — No Link LED / 0 Mbps!`,
        `[DIAG] Port switch ${swLabel} rusak fisik. Pindahkan kabel patch ke port AVAIL yang sehat!`,
      ];
      this.lastTestOutput = lines;
      return {
        ok: false,
        reason: 'dead_port',
        summary: {
          id: `Gagal! ${swLabel} rusak (DEAD PHY). Pindahkan kabel Cat6 ke port switch lain yang berstatus AVAIL & VLAN ${jack.spec.requiredVlanId}!`,
          en: `Failed! ${swLabel} has a DEAD PHY fault. Re-patch the Cat6 cord to a healthy AVAIL port on VLAN ${jack.spec.requiredVlanId}!`,
          ja: `失敗！${swLabel}は故障ポート（DEAD）です。VLAN ${jack.spec.requiredVlanId}の正常な空きポートに差し替えてください！`,
          zh: `失败！${swLabel} 端口硬件损坏（DEAD）。请重新跳线至正常的 VLAN ${jack.spec.requiredVlanId} 可用端口！`,
        },
        terminalLines: lines,
        isDiagnosticMistake: true,
      };
    }

    if (sp.status === 'admin_down') {
      const lines = [
        `> link-test --jack ${jack.spec.code} --path ${ppLabel} -> ${swLabel}`,
        `[PHY] ${swLabel} Status: ADMINISTRATIVELY DOWN (Shutdown)`,
        `[DIAG] Port ${swLabel} dinonaktifkan. Pilih port switch aktif (AVAIL) dengan VLAN ${jack.spec.requiredVlanId}!`,
      ];
      this.lastTestOutput = lines;
      return {
        ok: false,
        reason: 'admin_down',
        summary: {
          id: `Gagal! ${swLabel} berstatus ADMIN DOWN (nonaktif). Pindahkan kabel patch ke port AVAIL di VLAN ${jack.spec.requiredVlanId}!`,
          en: `Failed! ${swLabel} is ADMIN DOWN (disabled). Re-patch to an active AVAIL port on VLAN ${jack.spec.requiredVlanId}!`,
          ja: `失敗！${swLabel}はADMIN DOWN（無効）です。VLAN ${jack.spec.requiredVlanId}の有効な空きポートへ接続してください！`,
          zh: `失败！${swLabel} 处于管理关闭状态（ADMIN DOWN）。请跳线至 VLAN ${jack.spec.requiredVlanId} 的可用端口！`,
        },
        terminalLines: lines,
        isDiagnosticMistake: true,
      };
    }

    if (sp.vlanId !== jack.spec.requiredVlanId) {
      const lines = [
        `> link-test --jack ${jack.spec.code} --path ${ppLabel} -> ${swLabel}`,
        `[PHY] Link UP: 1000 Mbps Full Duplex`,
        `[DHCP] VLAN MISMATCH! ${swLabel} = ${sp.vlanLabel}, tetapi ${jack.spec.code} butuh ${jack.spec.requiredVlanLabel}!`,
        `> ping ${jack.spec.gatewayIp} -> Request Timed Out (100% loss)`,
      ];
      this.lastTestOutput = lines;
      return {
        ok: false,
        reason: 'vlan_mismatch',
        summary: {
          id: `VLAN Tidak Cocok! ${swLabel} ada di ${sp.vlanLabel}, padahal ${jack.spec.code} wajib di ${jack.spec.requiredVlanLabel}. Pindahkan kabel patch!`,
          en: `VLAN Mismatch! ${swLabel} is on ${sp.vlanLabel}, but ${jack.spec.code} requires ${jack.spec.requiredVlanLabel}. Re-patch to a matching VLAN port!`,
          ja: `VLAN不一致！${swLabel}は${sp.vlanLabel}ですが、${jack.spec.code}は${jack.spec.requiredVlanLabel}が必要です。差し替えてください！`,
          zh: `VLAN 不匹配！${swLabel} 属于 ${sp.vlanLabel}，但 ${jack.spec.code} 需要 ${jack.spec.requiredVlanLabel}，请重新跳线！`,
        },
        terminalLines: lines,
        isDiagnosticMistake: true,
      };
    }

    // SUCCESS! 1000 Mbps Full Duplex + Ping OK
    jack.linkVerified = true;
    jack.faultActive = false;
    jack.tonerAttached = false;
    sp.status = 'in_use';
    sp.assignedTo = jack.spec.code;

    const lines = [
      `> link-test --jack ${jack.spec.code} --path ${ppLabel} -> ${swLabel}`,
      `[PHY] Link UP: 1000 Mbps Full Duplex (${sp.vlanLabel}) ✓`,
      `[DHCP] Lease Acquired: ${jack.spec.assignedIp}/24 • GW ${jack.spec.gatewayIp}`,
      `> ping ${jack.spec.gatewayIp} -n 4 -> Reply <1ms • 0% packet loss ✓`,
    ];
    this.lastTestOutput = lines;
    return {
      ok: true,
      reason: 'ok',
      summary: {
        id: `LINK UP 1000 Mbps Full Duplex! ${jack.spec.code} (${ppLabel} → ${swLabel}) terhubung normal di ${sp.vlanLabel} (Ping <1ms).`,
        en: `LINK UP 1000 Mbps Full Duplex! ${jack.spec.code} (${ppLabel} → ${swLabel}) verified online on ${sp.vlanLabel} (Ping <1ms).`,
        ja: `LINK UP 1000 Mbps Full Duplex！${jack.spec.code}（${ppLabel} → ${swLabel}）が${sp.vlanLabel}で正常接続されました！`,
        zh: `LINK UP 1000 Mbps 全双工！${jack.spec.code}（${ppLabel} → ${swLabel}）已在 ${sp.vlanLabel} 验证连通（Ping <1ms）。`,
      },
      terminalLines: lines,
    };
  }
}
