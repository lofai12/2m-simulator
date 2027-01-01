import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { i18n } from './i18n';
import type {
  CareerRank,
  CareerState,
  CareerTrackId,
  LocalizedText,
  PromotionRequirement,
} from './types';

function L(id: string, en: string, ja: string, zh: string): LocalizedText {
  return { id, en, ja, zh };
}

export interface CareerTrackMeta {
  id: CareerTrackId;
  name: LocalizedText;
  shortName: LocalizedText;
  focus: LocalizedText;
  accent: string;
}

export const CAREER_TRACKS: Record<CareerTrackId, CareerTrackMeta> = {
  sysadmin: {
    id: 'sysadmin',
    name: L('System Administrator', 'System Administrator', 'システム管理者', '系统管理员'),
    shortName: L('SysAdmin', 'SysAdmin', 'SysAdmin', '系统管理'),
    focus: L(
      'Fokus pada Active Directory, server, backup, migrasi workstation, & stabilitas sistem.',
      'Focuses on Active Directory, servers, backups, workstation migration, and system stability.',
      'Active Directory・サーバー・バックアップ・端末移行・システム安定運用に特化。',
      '专注于 Active Directory、服务器、备份容灾、终端迁移与系统稳定运维。',
    ),
    accent: '#2dd4bf',
  },
  netadmin: {
    id: 'netadmin',
    name: L('Network Administrator', 'Network Administrator', 'ネットワーク管理者', '网络管理员'),
    shortName: L('NetAdmin', 'NetAdmin', 'NetAdmin', '网络管理'),
    focus: L(
      'Fokus pada Core Switch, VLAN, kabel Cat6, Wi-Fi kantor, DNS/DHCP, & ketahanan jaringan.',
      'Focuses on Core Switches, VLANs, Cat6 cabling, office Wi-Fi, DNS/DHCP, and network uptime.',
      'コアスイッチ・VLAN・Cat6配線・社内Wi-Fi・DNS/DHCP・ネットワーク稼働率に特化。',
      '专注于核心交换机、VLAN 隔离、Cat6 布线、企业 Wi-Fi、DNS/DHCP 与网络高可用。',
    ),
    accent: '#38bdf8',
  },
  security: {
    id: 'security',
    name: L('Security Analyst (Blue Team)', 'Security Analyst (Blue Team)', 'セキュリティアナリスト (Blue Team)', '安全分析师（蓝队）'),
    shortName: L('SecAnalyst', 'SecAnalyst', 'SecAnalyst', '安全分析'),
    focus: L(
      'Fokus pada SIEM, respon insiden siber, hardening endpoint, audit log, & mitigasi ancaman.',
      'Focuses on SIEM, cyber incident response, endpoint hardening, log auditing, and threat defense.',
      'SIEM・サイバーインシデント対応・エンドポイント強化・ログ監査・脅威防御に特化。',
      '专注于 SIEM 日志分析、网络应急响应、终端加固、安全审计与威胁防御。',
    ),
    accent: '#a855f7',
  },
};

export const CORE_CAREER_RANKS: CareerRank[] = [
  {
    title: L('Magang IT Support', 'IT Support Intern', 'ITサポート研修生', 'IT支持实习生'),
    minRep: 0,
    minTrust: 0,
    minTickets: 0,
    salaryIdr: L('Rp 3.500.000 / bln', 'Rp 3.500.000 / mo', 'Rp 3,500,000 / 月', 'Rp 3,500,000 / 月'),
    track: 'core',
  },
  {
    title: L('Junior IT Support', 'Junior IT Support', 'ジュニアITサポート', '初级IT支持'),
    minRep: 65,
    minTrust: 55,
    minTickets: 2,
    salaryIdr: L('Rp 5.800.000 / bln', 'Rp 5.800.000 / mo', 'Rp 5,800,000 / 月', 'Rp 5,800,000 / 月'),
    track: 'core',
  },
  {
    title: L('Staf IT Support', 'IT Support', 'ITサポート', 'IT支持工程师'),
    minRep: 95,
    minTrust: 62,
    minTickets: 5,
    salaryIdr: L('Rp 7.500.000 / bln', 'Rp 7.500.000 / mo', 'Rp 7,500,000 / 月', 'Rp 7,500,000 / 月'),
    track: 'core',
  },
  {
    title: L('Senior IT Support', 'Senior IT Support', 'シニアITサポート', '高级IT支持'),
    minRep: 135,
    minTrust: 70,
    minTickets: 9,
    salaryIdr: L('Rp 10.500.000 / bln', 'Rp 10.500.000 / mo', 'Rp 10,500,000 / 月', 'Rp 10,500,000 / 月'),
    track: 'core',
  },
];

export const TRACK_SPECIALIST_RANKS: Record<CareerTrackId, CareerRank[]> = {
  sysadmin: [
    {
      title: L('Junior System Administrator', 'Junior System Administrator', 'ジュニアシステム管理者', '初级系统管理员'),
      minRep: 175,
      minTrust: 75,
      minTickets: 12,
      minProjects: 1,
      salaryIdr: L('Rp 13.500.000 / bln', 'Rp 13.500.000 / mo', 'Rp 13,500,000 / 月', 'Rp 13,500,000 / 月'),
      track: 'sysadmin',
    },
    {
      title: L('System Administrator', 'System Administrator', 'システム管理者', '系统管理员'),
      minRep: 220,
      minTrust: 82,
      minTickets: 16,
      minProjects: 2,
      salaryIdr: L('Rp 17.000.000 / bln', 'Rp 17.000.000 / mo', 'Rp 17,000,000 / 月', 'Rp 17,000,000 / 月'),
      track: 'sysadmin',
    },
    {
      title: L('Lead Infrastructure & IT Supervisor', 'Lead Infrastructure & IT Supervisor', 'インフラ統括・ITスーパーバイザー', '基础架构主管 / IT 主管'),
      minRep: 270,
      minTrust: 88,
      minTickets: 22,
      minProjects: 3,
      salaryIdr: L('Rp 22.500.000 / bln', 'Rp 22.500.000 / mo', 'Rp 22,500,000 / 月', 'Rp 22,500,000 / 月'),
      track: 'sysadmin',
    },
  ],
  netadmin: [
    {
      title: L('Teknisi Jaringan (NetOps)', 'Network Technician (NetOps)', 'ネットワーク技術者', '网络运维技术员'),
      minRep: 175,
      minTrust: 75,
      minTickets: 12,
      minProjects: 1,
      salaryIdr: L('Rp 13.500.000 / bln', 'Rp 13.500.000 / mo', 'Rp 13,500,000 / 月', 'Rp 13,500,000 / 月'),
      track: 'netadmin',
    },
    {
      title: L('Network Administrator', 'Network Administrator', 'ネットワーク管理者', '网络管理员'),
      minRep: 220,
      minTrust: 82,
      minTickets: 16,
      minProjects: 2,
      salaryIdr: L('Rp 17.500.000 / bln', 'Rp 17.500.000 / mo', 'Rp 17,500,000 / 月', 'Rp 17,500,000 / 月'),
      track: 'netadmin',
    },
    {
      title: L('Principal Network Architect', 'Principal Network Architect', 'プリンシパルネットワーク設計者', '首席网络架构师'),
      minRep: 270,
      minTrust: 88,
      minTickets: 22,
      minProjects: 3,
      salaryIdr: L('Rp 23.000.000 / bln', 'Rp 23.000.000 / mo', 'Rp 23,000,000 / 月', 'Rp 23,000,000 / 月'),
      track: 'netadmin',
    },
  ],
  security: [
    {
      title: L('Junior Security Analyst', 'Junior Security Analyst', 'ジュニアセキュリティアナリスト', '初级安全分析师'),
      minRep: 175,
      minTrust: 75,
      minTickets: 12,
      minCyberXp: 30,
      salaryIdr: L('Rp 14.000.000 / bln', 'Rp 14.000.000 / mo', 'Rp 14,000,000 / 月', 'Rp 14,000,000 / 月'),
      track: 'security',
    },
    {
      title: L('Security Analyst (Blue Team)', 'Security Analyst (Blue Team)', 'セキュリティアナリスト (Blue Team)', '安全分析师（蓝队）'),
      minRep: 220,
      minTrust: 82,
      minTickets: 16,
      minCyberXp: 80,
      salaryIdr: L('Rp 18.000.000 / bln', 'Rp 18.000.000 / mo', 'Rp 18,000,000 / 月', 'Rp 18,000,000 / 月'),
      track: 'security',
    },
    {
      title: L('Lead Security Analyst / SOC Lead', 'Lead Security Analyst / SOC Lead', 'リードセキュリティアナリスト', '首席安全分析师 / SOC 主管'),
      minRep: 270,
      minTrust: 88,
      minTickets: 22,
      minCyberXp: 150,
      salaryIdr: L('Rp 24.000.000 / bln', 'Rp 24.000.000 / mo', 'Rp 24,000,000 / 月', 'Rp 24,000,000 / 月'),
      track: 'security',
    },
  ],
};

// Default exported ladder (backward compatibility)
export const CAREER_RANKS: CareerRank[] = [
  ...CORE_CAREER_RANKS,
  ...TRACK_SPECIALIST_RANKS.sysadmin,
];

export const CYBER_RANKS: CareerRank[] = [
  {
    title: L('IT Support (SOC Trainee)', 'IT Support (SOC Trainee)', 'ITサポート (SOC研修)', 'IT支持 (SOC 见习)'),
    minRep: 0,
    salaryIdr: L('Tunjangan +Rp 0', 'Bonus +Rp 0', '手当 +Rp 0', '津贴 +Rp 0'),
  },
  {
    title: L('Junior Security Analyst', 'Junior Security Analyst', 'ジュニアセキュリティアナリスト', '初级安全分析师'),
    minRep: 30,
    salaryIdr: L('Tunjangan +Rp 2.000.000', 'Bonus +Rp 2.000.000', '手当 +Rp 2,000,000', '津贴 +Rp 2,000,000'),
  },
  {
    title: L('SOC / Blue Team Analyst', 'SOC / Blue Team Analyst', 'SOC / Blue Team アナリスト', 'SOC / 蓝队安全分析师'),
    minRep: 80,
    salaryIdr: L('Tunjangan +Rp 4.500.000', 'Bonus +Rp 4.500.000', '手当 +Rp 4,500,000', '津贴 +Rp 4,500,000'),
  },
  {
    title: L('Senior Security Analyst', 'Senior Security Analyst', 'シニアセキュリティアナリスト', '高级安全分析师'),
    minRep: 150,
    salaryIdr: L('Tunjangan +Rp 7.500.000', 'Bonus +Rp 7.500.000', '手当 +Rp 7,500,000', '津贴 +Rp 7,500,000'),
  },
  {
    title: L('Cybersecurity Lead (Blue Team)', 'Cybersecurity Lead (Blue Team)', 'サイバーセキュリティリード', '网络安全蓝队负责人'),
    minRep: 240,
    salaryIdr: L('Tunjangan +Rp 11.500.000', 'Bonus +Rp 11.500.000', '手当 +Rp 11,500,000', '津贴 +Rp 11,500,000'),
  },
];

const DEFAULT_CAREER: CareerState = {
  reputation: 50,
  rankIndex: 0,
  selectedTrack: 'sysadmin',
  ticketsClosed: 0,
  ticketsEscalatedSafely: 0,
  mistakes: 0,
  safetyViolations: 0,
  warnings: 0,
  score: 0,
  hasTestedCable: false,
  testedCableStandard: null,
  cyberXp: 0,
  cyberRankIndex: 0,
  cyberIncidentsResolved: 0,
  cyberEvidenceCollected: 0,
  cyberVulnsFixed: 0,
  cyberCorrectActions: 0,
  cyberWrongActions: 0,
  projectsCompleted: 0,
  projectBonusPayIdr: 0,
};

export interface CareerPenaltyEvent {
  repLoss: number;
  reason: string;
  isSafety: boolean;
  warnings: number;
  reputation: number;
}

export interface AccessClearance {
  probationRestricted: boolean;
  intermediateUnlocked: boolean;
  advancedTasksUnlocked: boolean;
  tier2ProjectsUnlocked: boolean;
  specialistTrackActive: boolean;
  summary: LocalizedText;
}

export class CareerSystem {
  public state: CareerState = { ...DEFAULT_CAREER };
  private unsubAutoSave: (() => void) | null = null;
  private onChange: (() => void) | null = null;
  private onPenalty: ((ev: CareerPenaltyEvent) => void) | null = null;
  private getSupervisorTrustFn: () => number = () => 55;
  private getPenaltyScaleFn: () => number = () => 1.0;

  setListener(cb: () => void): void {
    this.onChange = cb;
  }

  setPenaltyListener(cb: (ev: CareerPenaltyEvent) => void): void {
    this.onPenalty = cb;
  }

  setPenaltyScaleProvider(fn: () => number): void {
    this.getPenaltyScaleFn = fn;
  }

  setTrustProvider(fn: () => number): void {
    this.getSupervisorTrustFn = fn;
    this.recomputeRank();
  }

  get supervisorTrust(): number {
    return this.getSupervisorTrustFn();
  }

  get activeLadder(): CareerRank[] {
    const spec = TRACK_SPECIALIST_RANKS[this.state.selectedTrack] ?? TRACK_SPECIALIST_RANKS.sysadmin;
    return [...CORE_CAREER_RANKS, ...spec];
  }

  selectTrack(track: CareerTrackId): { promoted: boolean; newRank: string } {
    if (this.state.selectedTrack === track) {
      return { promoted: false, newRank: this.currentRankTitle };
    }
    const prev = this.state.rankIndex;
    this.state.selectedTrack = track;
    this.recomputeRank();
    void saveState('it_career_v1', this.state);
    this.onChange?.();
    return {
      promoted: this.state.rankIndex > prev,
      newRank: this.currentRankTitle,
    };
  }

  /**
   * Re-evaluates promotion eligibility after trust/relationship changes.
   */
  refreshPromotionStatus(): { promoted: boolean; newRank: string } {
    const prev = this.state.rankIndex;
    this.recomputeRank();
    if (this.state.rankIndex !== prev) {
      void saveState('it_career_v1', this.state);
      this.onChange?.();
    }
    return {
      promoted: this.state.rankIndex > prev,
      newRank: this.currentRankTitle,
    };
  }

  async hydrate(): Promise<void> {
    const saved = await loadState<Partial<CareerState>>('it_career_v1', {});
    if (saved && typeof saved === 'object') {
      const validTrack: CareerTrackId =
        saved.selectedTrack === 'netadmin' || saved.selectedTrack === 'security'
          ? saved.selectedTrack
          : 'sysadmin';
      this.state = {
        ...DEFAULT_CAREER,
        reputation: Number.isFinite(saved.reputation) ? Number(saved.reputation) : DEFAULT_CAREER.reputation,
        selectedTrack: validTrack,
        ticketsClosed: Number.isFinite(saved.ticketsClosed) ? Number(saved.ticketsClosed) : 0,
        ticketsEscalatedSafely: Number.isFinite(saved.ticketsEscalatedSafely) ? Number(saved.ticketsEscalatedSafely) : 0,
        mistakes: Number.isFinite(saved.mistakes) ? Number(saved.mistakes) : 0,
        safetyViolations: Number.isFinite(saved.safetyViolations) ? Number(saved.safetyViolations) : 0,
        warnings: Number.isFinite(saved.warnings) ? Number(saved.warnings) : 0,
        score: Number.isFinite(saved.score) ? Number(saved.score) : 0,
        hasTestedCable: Boolean(saved.hasTestedCable),
        testedCableStandard:
          saved.testedCableStandard === 'T568A' || saved.testedCableStandard === 'T568B'
            ? saved.testedCableStandard
            : null,
        cyberXp: Number.isFinite(saved.cyberXp) ? Number(saved.cyberXp) : 0,
        cyberIncidentsResolved: Number.isFinite(saved.cyberIncidentsResolved) ? Number(saved.cyberIncidentsResolved) : 0,
        cyberEvidenceCollected: Number.isFinite(saved.cyberEvidenceCollected) ? Number(saved.cyberEvidenceCollected) : 0,
        cyberVulnsFixed: Number.isFinite(saved.cyberVulnsFixed) ? Number(saved.cyberVulnsFixed) : 0,
        cyberCorrectActions: Number.isFinite(saved.cyberCorrectActions) ? Number(saved.cyberCorrectActions) : 0,
        cyberWrongActions: Number.isFinite(saved.cyberWrongActions) ? Number(saved.cyberWrongActions) : 0,
        projectsCompleted: Number.isFinite(saved.projectsCompleted) ? Number(saved.projectsCompleted) : 0,
        projectBonusPayIdr: Number.isFinite(saved.projectBonusPayIdr) ? Number(saved.projectBonusPayIdr) : 0,
        cyberRankIndex: 0,
        rankIndex: 0,
      };
      this.recomputeRank();
    }
    this.unsubAutoSave = registerAutoSave(() => ({ it_career_v1: this.state }), { intervalMs: 12000 });
    this.onChange?.();
  }

  get currentRank(): CareerRank {
    const ladder = this.activeLadder;
    return ladder[this.state.rankIndex] ?? ladder[0];
  }

  get currentRankTitle(): string {
    return i18n.loc(this.currentRank.title);
  }

  get nextRank(): CareerRank | null {
    const ladder = this.activeLadder;
    return ladder[this.state.rankIndex + 1] ?? null;
  }

  get currentCyberRank(): CareerRank {
    return CYBER_RANKS[this.state.cyberRankIndex] ?? CYBER_RANKS[0];
  }

  get currentCyberRankTitle(): string {
    return i18n.loc(this.currentCyberRank.title);
  }

  get nextCyberRank(): CareerRank | null {
    return CYBER_RANKS[this.state.cyberRankIndex + 1] ?? null;
  }

  get cyberProgressPct(): number {
    const cur = this.currentCyberRank;
    const next = this.nextCyberRank;
    if (!next) return 100;
    const span = Math.max(1, next.minRep - cur.minRep);
    return Math.max(0, Math.min(100, ((this.state.cyberXp - cur.minRep) / span) * 100));
  }

  get cyberAccuracyPct(): number {
    const total = this.state.cyberCorrectActions + this.state.cyberWrongActions;
    if (total === 0) return 100;
    return Math.round((this.state.cyberCorrectActions / total) * 100);
  }

  get repProgressPct(): number {
    const cur = this.currentRank;
    const next = this.nextRank;
    if (!next) return 100;
    const span = Math.max(1, next.minRep - cur.minRep);
    return Math.max(0, Math.min(100, ((this.state.reputation - cur.minRep) / span) * 100));
  }

  /**
   * Returns explicit promotion checklist for the next rank so players see what's required.
   */
  getNextPromotionRequirements(): PromotionRequirement[] {
    const next = this.nextRank;
    if (!next) return [];
    const trust = this.supervisorTrust;
    const reqs: PromotionRequirement[] = [
      {
        label: L('Reputasi Kantor', 'Office Reputation', '社内評価 (REP)', '公司声誉 (REP)'),
        current: this.state.reputation,
        required: next.minRep,
        met: this.state.reputation >= next.minRep,
      },
    ];
    if (next.minTrust && next.minTrust > 0) {
      reqs.push({
        label: L('Kepercayaan Maya (Supervisor)', 'Supervisor Trust (Maya)', '上司の信頼度 (Maya)', '主管信任度 (Maya)'),
        current: trust,
        required: next.minTrust,
        met: trust >= next.minTrust,
      });
    }
    if (next.minTickets && next.minTickets > 0) {
      reqs.push({
        label: L('Tiket Selesai', 'Tickets Closed', '完了チケット数', '已结工单数'),
        current: this.state.ticketsClosed,
        required: next.minTickets,
        met: this.state.ticketsClosed >= next.minTickets,
      });
    }
    if (next.minProjects && next.minProjects > 0) {
      reqs.push({
        label: L('Proyek IT Selesai', 'IT Projects Completed', '完了ITプロジェクト', '已完成IT项目'),
        current: this.state.projectsCompleted,
        required: next.minProjects,
        met: this.state.projectsCompleted >= next.minProjects,
      });
    }
    if (next.minCyberXp && next.minCyberXp > 0) {
      reqs.push({
        label: L('Pengalaman Blue Team (Cyber XP)', 'Blue Team Cyber XP', 'Blue Team 経験値 (XP)', '蓝队安全经验 (XP)'),
        current: this.state.cyberXp,
        required: next.minCyberXp,
        met: this.state.cyberXp >= next.minCyberXp,
      });
    }
    return reqs;
  }

  /**
   * Computes real gameplay access clearance based on reputation, supervisor trust, and rank.
   */
  getAccessClearance(): AccessClearance {
    const trust = this.supervisorTrust;
    const rep = this.state.reputation;
    const probationRestricted = trust < 38 || rep < 30;
    const intermediateUnlocked = !probationRestricted && (rep >= 48 || trust >= 50);
    const advancedTasksUnlocked = !probationRestricted && (this.state.rankIndex >= 1 || (rep >= 68 && trust >= 58));
    const tier2ProjectsUnlocked = !probationRestricted && (this.state.rankIndex >= 2 || this.state.projectsCompleted >= 1 || trust >= 65);
    const specialistTrackActive = this.state.rankIndex >= 3;

    let summary: LocalizedText;
    if (probationRestricted) {
      summary = L(
        'Mode Pengawasan: Tugas infrastruktur kritis dibatasi sementara sampai Kepercayaan Supervisor ≥ 38%.',
        'Probation Watch: Critical infrastructure tasks are temporarily restricted until Supervisor Trust ≥ 38%.',
        '観察期間：信頼度が38%以上に回復するまで重大インフラ案件は制限されます。',
        '观察期：关键架构任务暂受限制，请先将主管信任度提升至 38% 以上。',
      );
    } else if (specialistTrackActive) {
      summary = L(
        `Akses Penuh Spesialis (${CAREER_TRACKS[this.state.selectedTrack].shortName.id}): Tiket Advanced, Proyek Tier-2, & tugas jalur prioritas terbuka!`,
        `Full Specialist Clearance (${CAREER_TRACKS[this.state.selectedTrack].shortName.en}): Advanced tickets, Tier-2 projects, & track assignments unlocked!`,
        `スペシャリスト権限解放（${CAREER_TRACKS[this.state.selectedTrack].shortName.ja}）：高度案件・Tier-2プロジェクトが優先配属！`,
        `已解锁专家级权限（${CAREER_TRACKS[this.state.selectedTrack].shortName.zh}）：开放高阶工单、Tier-2 项目与专项任务！`,
      );
    } else if (advancedTasksUnlocked) {
      summary = L(
        'Akses Lanjutan Terbuka: Anda dipercaya menangani kasus Ruang Server, Jaringan VLAN, Keamanan & Proyek IT.',
        'Advanced Access Unlocked: Trusted with Server Room, VLAN networking, Security tickets, and IT Projects.',
        '高度作業アクセス解放：サーバールーム・VLAN・セキュリティ・ITプロジェクト対応可能。',
        '已解锁进阶权限：您已被授权处理机房、VLAN 网络、安全工单与 IT 项目。',
      );
    } else {
      summary = L(
        'Akses Junior: Fokus pada tiket dasar & menengah untuk membangun kepercayaan Maya dan membuka kasus infrastruktur kompleks.',
        'Junior Clearance: Build Maya’s trust with clean basic & intermediate tickets to unlock complex infrastructure cases.',
        'ジュニア権限：基本・中級チケットを正確にこなし、高度なインフラ案件を解放しましょう。',
        '初级权限：先高质量完成基础与中级工单，赢得 Maya 信任以解锁复杂架构任务。',
      );
    }

    return {
      probationRestricted,
      intermediateUnlocked,
      advancedTasksUnlocked,
      tier2ProjectsUnlocked,
      specialistTrackActive,
      summary,
    };
  }

  recordCyberAction(correct: boolean, xpGain = 0): { promoted: boolean; newCyberRank: string } {
    const prev = this.state.cyberRankIndex;
    if (correct) {
      this.state.cyberCorrectActions += 1;
      if (xpGain > 0) {
        this.state.cyberXp += xpGain;
        this.state.score += xpGain * 6;
      }
    } else {
      this.state.cyberWrongActions += 1;
    }
    this.recomputeRank();
    void saveState('it_career_v1', this.state);
    this.onChange?.();
    return {
      promoted: this.state.cyberRankIndex > prev,
      newCyberRank: this.currentCyberRankTitle,
    };
  }

  recordCyberEvidence(count = 1): void {
    this.state.cyberEvidenceCollected += Math.max(1, count);
    void saveState('it_career_v1', this.state);
    this.onChange?.();
  }

  recordCyberVulnFixed(xpGain: number): { promoted: boolean; newCyberRank: string } {
    const prev = this.state.cyberRankIndex;
    this.state.cyberVulnsFixed += 1;
    this.state.cyberCorrectActions += 1;
    this.state.cyberXp += Math.max(0, xpGain);
    this.state.score += Math.max(0, xpGain) * 6;
    this.recomputeRank();
    void saveState('it_career_v1', this.state);
    this.onChange?.();
    return {
      promoted: this.state.cyberRankIndex > prev,
      newCyberRank: this.currentCyberRankTitle,
    };
  }

  recordCyberIncident(xpGain: number): { promoted: boolean; newCyberRank: string } {
    const prev = this.state.cyberRankIndex;
    this.state.cyberXp += Math.max(0, xpGain);
    this.state.cyberIncidentsResolved += 1;
    this.state.cyberCorrectActions += 1;
    this.state.score += Math.max(0, xpGain) * 8;
    this.recomputeRank();
    void saveState('it_career_v1', this.state);
    this.onChange?.();
    return {
      promoted: this.state.cyberRankIndex > prev,
      newCyberRank: this.currentCyberRankTitle,
    };
  }

  private cleanTicketStreak = 0;

  addReputation(
    delta: number,
    reason: string,
    isSafety = false,
  ): { promoted: boolean; newRank: string; fired: boolean } {
    const prevRank = this.state.rankIndex;
    const effectiveDelta =
      delta < 0 ? -Math.max(1, Math.round(Math.abs(delta) * this.getPenaltyScaleFn())) : delta;
    this.state.reputation = Math.max(0, this.state.reputation + effectiveDelta);
    if (effectiveDelta > 0) {
      this.state.score += effectiveDelta * 10;
    } else if (effectiveDelta < 0) {
      this.state.score = Math.max(0, this.state.score + effectiveDelta * 5);
    }
    this.recomputeRank();
    const promoted = this.state.rankIndex > prevRank;
    const fired =
      this.state.warnings >= 3 &&
      (this.state.reputation <= 15 || this.supervisorTrust <= 22);
    void saveState('it_career_v1', this.state);
    this.onChange?.();
    if (effectiveDelta < 0) {
      this.onPenalty?.({
        repLoss: Math.abs(effectiveDelta),
        reason,
        isSafety,
        warnings: this.state.warnings,
        reputation: this.state.reputation,
      });
    }
    return { promoted, newRank: this.currentRankTitle, fired };
  }

  recordMistake(isSafety = false): void {
    this.cleanTicketStreak = 0;
    this.state.mistakes += 1;
    if (isSafety) {
      this.state.safetyViolations += 1;
      this.state.warnings += 1;
    } else if (this.state.mistakes % 3 === 0) {
      this.state.warnings += 1;
    }
    void saveState('it_career_v1', this.state);
    this.onChange?.();
  }

  recordTicketClosed(escalatedSafely = false, zeroMistake = true): { warningCleared: boolean } {
    this.state.ticketsClosed += 1;
    if (escalatedSafely) this.state.ticketsEscalatedSafely += 1;
    let warningCleared = false;
    if (zeroMistake) {
      this.cleanTicketStreak += 1;
      if (this.cleanTicketStreak >= 3 && this.state.warnings > 0) {
        this.state.warnings = Math.max(0, this.state.warnings - 1);
        this.cleanTicketStreak = 0;
        warningCleared = true;
      }
    } else {
      this.cleanTicketStreak = 0;
    }
    this.recomputeRank();
    void saveState('it_career_v1', this.state);
    this.onChange?.();
    return { warningCleared };
  }

  recordProjectCompleted(
    repReward: number,
    bonusPayIdr: number,
    cyberXpReward: number,
    reason: string,
  ): { promoted: boolean; newRank: string; fired: boolean } {
    this.state.projectsCompleted += 1;
    this.state.projectBonusPayIdr += Math.max(0, Math.round(bonusPayIdr));
    if (cyberXpReward > 0) {
      this.state.cyberXp += cyberXpReward;
      this.state.score += cyberXpReward * 6;
    }
    return this.addReputation(repReward, reason);
  }

  resetCareer(): void {
    this.state = { ...DEFAULT_CAREER };
    void saveState('it_career_v1', this.state);
    this.onChange?.();
  }

  private meetsRankCriteria(rank: CareerRank): boolean {
    if (this.state.reputation < rank.minRep) return false;
    if (rank.minTrust && this.supervisorTrust < rank.minTrust) return false;
    if (rank.minTickets && this.state.ticketsClosed < rank.minTickets) return false;
    if (rank.minProjects && this.state.projectsCompleted < rank.minProjects) return false;
    if (rank.minCyberXp && this.state.cyberXp < rank.minCyberXp) return false;
    return true;
  }

  private recomputeRank(): void {
    const ladder = this.activeLadder;
    let idx = 0;
    for (let i = 1; i < ladder.length; i++) {
      if (this.meetsRankCriteria(ladder[i])) {
        idx = i;
      } else {
        break;
      }
    }
    this.state.rankIndex = idx;

    let cIdx = 0;
    for (let i = 0; i < CYBER_RANKS.length; i++) {
      if (this.state.cyberXp >= CYBER_RANKS[i].minRep) {
        cIdx = i;
      }
    }
    this.state.cyberRankIndex = cIdx;
  }

  dispose(): void {
    this.unsubAutoSave?.();
  }
}
