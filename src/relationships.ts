import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { i18n } from './i18n';
import type {
  FeedbackEntry,
  LocalizedText,
  NpcPersonalityType,
  NpcProfile,
  NpcRelationshipState,
  ReputationPillarKey,
  ReputationPillars,
  Ticket,
} from './types';

function L(id: string, en: string, ja: string, zh: string): LocalizedText {
  return { id, en, ja, zh };
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export interface NpcPersonalityMeta {
  type: NpcPersonalityType;
  badge: LocalizedText;
  description: LocalizedText;
  accent: string;
}

export const PERSONALITY_META: Record<NpcPersonalityType, NpcPersonalityMeta> = {
  patient_cooperative: {
    type: 'patient_cooperative',
    badge: L('Kooperatif & Sabar', 'Patient & Cooperative', '協力的・穏やか', '耐心配合'),
    description: L(
      'Tenang, menghargai komunikasi yang sopan, dan mudah diajak verifikasi.',
      'Calm, appreciates polite updates, and cooperates smoothly during verification.',
      '落ち着いており、丁寧な説明に協力的です。',
      '态度温和，重视礼貌沟通，乐于配合排查与验收。',
    ),
    accent: '#22c55e',
  },
  non_technical: {
    type: 'non_technical',
    badge: L('Awam IT (Butuh Klarifikasi)', 'Non-Technical User', 'IT初心者（要ヒアリング）', '非技术用户（需耐心引导）'),
    description: L(
      'Kesulitan menjelaskan istilah teknis; perlu pertanyaan sabar & bahasa sederhana agar gejala jelas.',
      'Struggles with IT jargon; responds well to patient, plain-language clarifying questions.',
      '専門用語が苦手。優しい聞き取りで症状を整理すると正確な手がかりが得られます。',
      '不熟悉技术术语，用通俗语言耐心询问能获取关键故障线索。',
    ),
    accent: '#38bdf8',
  },
  rushed_impatient: {
    type: 'rushed_impatient',
    badge: L('Terburu-buru / Deadline', 'Rushed / High-Pressure', '急ぎ・締切切迫', '赶进度 / 催促型'),
    description: L(
      'Pekerjaan sedang terganggu deadline; sensitif terhadap keterlambatan namun luluh oleh estimasi SLA yang tenang.',
      'Under tight deadline pressure; sensitive to delays, but calms down when given clear, confident SLA estimates.',
      '締切に追われており遅延に敏感。明確な見通しを伝えると安心します。',
      '正赶截止日期，对延迟敏感，但清晰沉稳的进度说明能安抚情绪。',
    ),
    accent: '#f59e0b',
  },
  senior_mentor: {
    type: 'senior_mentor',
    badge: L('Senior Mentor IT', 'Senior IT Mentor', 'シニアITメンター', '资深IT导师'),
    description: L(
      'Siap memberi arahan teknis, panduan prioritas, dan dukungan eskalasi yang tepat.',
      'Provides technical guidance, prioritization coaching, and smart escalation support when consulted.',
      '技術的な助言や優先度判断、適切なエスカレーションを支援してくれます。',
      '随时提供技术指导、优先级建议以及合理的升级协助。',
    ),
    accent: '#14b8a6',
  },
  supervisor_evaluator: {
    type: 'supervisor_evaluator',
    badge: L('Supervisor & Evaluator', 'Supervisor & Evaluator', 'スーパーバイザー・評価者', '主管与绩效评估官'),
    description: L(
      'Mengevaluasi kualitas kerja, kepatuhan SOP, kepercayaan divisi, dan kelayakan promosi karier.',
      'Evaluates work quality, SOP compliance, department trust, and promotion readiness.',
      '業務品質・SOP遵守・信頼度・昇進適格性を評価します。',
      '负责评估工作质量、SOP规范、跨部门信任度与晋升资格。',
    ),
    accent: '#e11d48',
  },
  helpful_coworker: {
    type: 'helpful_coworker',
    badge: L('Rekan Kerja Kolaboratif', 'Helpful Coworker', '頼れる同僚', '热心同事'),
    description: L(
      'Enak diajak koordinasi, sering bagi info lantai dan tips praktis.',
      'Easy to coordinate with; shares floor intel and practical tips.',
      'フロアの最新情報や技術ヒントを共有し、連携を助けてくれます。',
      '乐于分享办公区动态、实用技术技巧并协助团队配合。',
    ),
    accent: '#60a5fa',
  },
  grumpy_toxic: {
    type: 'grumpy_toxic',
    badge: L('Cepat Kesal / Ketus', 'Grumpy / Sharp-Tongued', '不機嫌・気難しい', '脾气暴躁 / 挑刺型'),
    description: L(
      'Gampang menyalahkan IT dan cepat mengadu ke supervisor kalau merasa diabaikan. Perlu kepala dingin.',
      'Quick to blame IT and complain to management if brushed off. Needs calm, firm handling.',
      'ITのせいにしがちで、対応が雑だとすぐ上司にクレームを入れます。冷静な対応が必要。',
      '动辄埋怨 IT 并在不满时立刻向主管投诉，需要冷静稳妥地应对。',
    ),
    accent: '#f97316',
  },
  brown_noser: {
    type: 'brown_noser',
    badge: L('Pencari Muka', 'Office Politician', 'ごますり型', '爱表现 / 讨好上司'),
    description: L(
      'Rajin cari perhatian di depan atasan, peka sama gosip kantor dan siapa yang lagi dipantau Maya.',
      'Always trying to look good in front of management; plugged into office gossip and who Maya is watching.',
      '上司の前では張り切りがち。社内の噂話や評価の動向に敏感です。',
      '总爱在领导面前表现，对办公室八卦和管理层风向格外敏感。',
    ),
    accent: '#eab308',
  },
  shirker: {
    type: 'shirker',
    badge: L('Suka Lempar Tanggung Jawab', 'Blame-Shifter', '責任転嫁型', '推卸责任型'),
    description: L(
      'Sering mengaku tidak mengubah apa-apa padahal salah klik sendiri, dan suka melempar masalah ke IT.',
      'Claims they "didn’t touch anything" even when they broke it, and tries to push work onto IT.',
      '「何も触っていない」と言い張り、問題をITへ押し付けがちです。',
      '嘴上总说“我什么都没动”，习惯把误操作和麻烦推给 IT。',
    ),
    accent: '#94a3b8',
  },
};

export const NPC_PERSONALITY_MAP: Record<string, NpcPersonalityType> = {
  mas_arif: 'senior_mentor',
  maya: 'supervisor_evaluator',
  mas_bagas: 'helpful_coworker',
  mas_dimas: 'helpful_coworker',
  bu_rina: 'non_technical',
  bu_siti: 'non_technical',
  mbak_putri: 'non_technical',
  pak_dodi: 'patient_cooperative',
  mbak_dewi: 'patient_cooperative',
  mas_fajar: 'patient_cooperative',
  mbak_tika: 'patient_cooperative',
  pak_wahyu: 'patient_cooperative',
  pak_hendra: 'rushed_impatient',
  bu_linda: 'rushed_impatient',
  mbak_sari: 'rushed_impatient',
  pak_budi: 'grumpy_toxic',
  pak_agus: 'grumpy_toxic',
  mas_yoga: 'brown_noser',
  mbak_nadia: 'shirker',
  mas_rizky: 'shirker',
};

export function getNpcPersonality(npcId: string): NpcPersonalityType {
  return NPC_PERSONALITY_MAP[npcId] ?? 'patient_cooperative';
}

export interface TrustTier {
  id: 'wary' | 'neutral' | 'cooperative' | 'trusted' | 'advocate';
  label: LocalizedText;
  color: string;
}

export function getTrustTier(trust: number): TrustTier {
  if (trust < 35) {
    return {
      id: 'wary',
      label: L('Ragu / Waspada', 'Wary', '警戒・不信', '存疑/警惕'),
      color: '#f87171',
    };
  }
  if (trust < 55) {
    return {
      id: 'neutral',
      label: L('Profesional', 'Neutral', '中立', '中立客气'),
      color: '#94a3b8',
    };
  }
  if (trust < 73) {
    return {
      id: 'cooperative',
      label: L('Kooperatif', 'Cooperative', '協力的', '融洽配合'),
      color: '#38bdf8',
    };
  }
  if (trust < 88) {
    return {
      id: 'trusted',
      label: L('Dipercaya', 'Trusted', '信頼', '高度信任'),
      color: '#22c55e',
    };
  }
  return {
    id: 'advocate',
    label: L('Sangat Diandalkan', 'Strong Advocate', '厚い信頼', '核心信赖'),
    color: '#fbbf24',
  };
}

export const PILLAR_LABELS: Record<ReputationPillarKey, LocalizedText> = {
  speedQuality: L('Kecepatan & Kualitas Tiket', 'Resolution Speed & Quality', '対応速度・品質', '工单速度与质量'),
  diagnosisAccuracy: L('Ketepatan Diagnosa', 'Diagnosis Accuracy', '診断の正確さ', '诊断与方案准确度'),
  communication: L('Komunikasi User', 'User Communication', 'ユーザー対応', '用户沟通协作'),
  incidentHandling: L('Penanganan Insiden', 'Incident Handling', 'インシデント対応', '突发事件处理'),
  documentation: L('Kerapian Dokumentasi', 'Documentation Neatness', '記録・報告の丁寧さ', '文档与报告规范'),
  prioritizationTeamwork: L('Prioritas & Kolaborasi', 'Prioritization & Teamwork', '優先度判断・連携', '优先级与团队协同'),
};

export interface RelationshipPersistData {
  pillars: ReputationPillars;
  attitudeScore?: number;
  npcTrust: Record<string, NpcRelationshipState>;
  deptTrust: Record<string, number>;
  feedbackLog: FeedbackEntry[];
  seniorAdviceCount: number;
  coworkerIntelCount: number;
  npcMemories?: Record<string, Array<{ time: string; note: string }>>;
}

const DEFAULT_PILLARS: ReputationPillars = {
  speedQuality: 52,
  diagnosisAccuracy: 52,
  communication: 52,
  incidentHandling: 50,
  documentation: 52,
  prioritizationTeamwork: 52,
};

const DEFAULT_DEPT_TRUST: Record<string, number> = {
  Finance: 52,
  HRD: 54,
  Marketing: 50,
  Operasional: 52,
  'IT Support': 60,
  Supervisor: 55,
};

export type CommChoiceKind =
  | 'clarify_patient'
  | 'use_jargon_rush'
  | 'reassure_eta'
  | 'dismissive_wait'
  | 'warm_update'
  | 'curt_reply'
  | 'deescalate_calm'
  | 'snap_back'
  | 'call_out_politely'
  | 'let_slide';

export class RelationshipSystem {
  public pillars: ReputationPillars = { ...DEFAULT_PILLARS };
  public attitudeScore = 56;
  public npcStates = new Map<string, NpcRelationshipState>();
  public deptTrust: Record<string, number> = { ...DEFAULT_DEPT_TRUST };
  public feedbackLog: FeedbackEntry[] = [];
  public seniorAdviceCount = 0;
  public coworkerIntelCount = 0;
  public npcMemories = new Map<string, Array<{ time: string; note: string }>>();

  // Per-session anti-farm guards
  private clarifiedTickets = new Set<string>();
  private calmedTickets = new Set<string>();
  private communicatedTickets = new Set<string>();
  private seniorGuidedTickets = new Set<string>();
  private coworkerTippedIds = new Set<string>();
  private feedbackSeq = 1;

  recordNpcMemory(npcId: string, time: string, note: string): void {
    const list = this.npcMemories.get(npcId) ?? [];
    list.unshift({ time, note });
    if (list.length > 4) list.length = 4;
    this.npcMemories.set(npcId, list);
  }

  getNpcMemories(npcId: string): Array<{ time: string; note: string }> {
    return this.npcMemories.get(npcId) ?? [];
  }

  private onChange: (() => void) | null = null;
  private unsubAutoSave: (() => void) | null = null;

  constructor() {
    this.initDefaultNpcs();
  }

  private initDefaultNpcs(): void {
    const defaults: Array<[string, number]> = [
      ['maya', 55],
      ['mas_arif', 62],
      ['mas_bagas', 60],
      ['pak_dodi', 56],
      ['bu_rina', 52],
      ['pak_budi', 48],
      ['mbak_sari', 52],
      ['pak_hendra', 50],
      ['mbak_dewi', 56],
      ['bu_linda', 50],
      ['mas_fajar', 54],
      ['mbak_nadia', 50],
      ['mas_rizky', 55],
      ['pak_agus', 50],
      ['mbak_putri', 54],
      ['mas_dimas', 56],
      ['bu_siti', 50],
    ];
    for (const [id, trust] of defaults) {
      if (!this.npcStates.has(id)) {
        this.npcStates.set(id, {
          npcId: id,
          trust,
          interactions: 0,
          helpedCount: 0,
          lastFeedback: null,
        });
      }
    }
  }

  setListener(cb: () => void): void {
    this.onChange = cb;
  }

  async hydrate(): Promise<void> {
    const saved = await loadState<Partial<RelationshipPersistData>>('it_relationships_v1', {});
    if (saved && typeof saved === 'object') {
      if (saved.pillars && typeof saved.pillars === 'object') {
        this.pillars = {
          speedQuality: clamp(Number(saved.pillars.speedQuality ?? DEFAULT_PILLARS.speedQuality), 0, 100),
          diagnosisAccuracy: clamp(Number(saved.pillars.diagnosisAccuracy ?? DEFAULT_PILLARS.diagnosisAccuracy), 0, 100),
          communication: clamp(Number(saved.pillars.communication ?? DEFAULT_PILLARS.communication), 0, 100),
          incidentHandling: clamp(Number(saved.pillars.incidentHandling ?? DEFAULT_PILLARS.incidentHandling), 0, 100),
          documentation: clamp(Number(saved.pillars.documentation ?? DEFAULT_PILLARS.documentation), 0, 100),
          prioritizationTeamwork: clamp(Number(saved.pillars.prioritizationTeamwork ?? DEFAULT_PILLARS.prioritizationTeamwork), 0, 100),
        };
      }
      if (saved.npcTrust && typeof saved.npcTrust === 'object') {
        for (const [id, st] of Object.entries(saved.npcTrust)) {
          if (st && typeof st === 'object') {
            this.npcStates.set(id, {
              npcId: id,
              trust: clamp(Number(st.trust ?? 52), 0, 100),
              interactions: Number(st.interactions ?? 0),
              helpedCount: Number(st.helpedCount ?? 0),
              lastFeedback: st.lastFeedback ?? null,
            });
          }
        }
      }
      if (saved.deptTrust && typeof saved.deptTrust === 'object') {
        for (const [dept, val] of Object.entries(saved.deptTrust)) {
          if (Number.isFinite(val)) {
            this.deptTrust[dept] = clamp(Number(val), 0, 100);
          }
        }
      }
      if (Array.isArray(saved.feedbackLog)) {
        this.feedbackLog = saved.feedbackLog.slice(0, 24);
      }
      this.attitudeScore = Number.isFinite(saved.attitudeScore)
        ? clamp(Number(saved.attitudeScore), 0, 100)
        : 56;
      this.seniorAdviceCount = Number.isFinite(saved.seniorAdviceCount) ? Number(saved.seniorAdviceCount) : 0;
      this.coworkerIntelCount = Number.isFinite(saved.coworkerIntelCount) ? Number(saved.coworkerIntelCount) : 0;
      if (saved.npcMemories && typeof saved.npcMemories === 'object') {
        for (const [id, list] of Object.entries(saved.npcMemories)) {
          if (Array.isArray(list)) {
            this.npcMemories.set(id, list.slice(0, 4));
          }
        }
      }
    }
    this.unsubAutoSave = registerAutoSave(() => ({ it_relationships_v1: this.serialize() }), { intervalMs: 14000 });
    this.onChange?.();
  }

  private serialize(): RelationshipPersistData {
    const npcTrust: Record<string, NpcRelationshipState> = {};
    for (const [id, st] of this.npcStates.entries()) {
      npcTrust[id] = st;
    }
    const npcMemories: Record<string, Array<{ time: string; note: string }>> = {};
    for (const [id, list] of this.npcMemories.entries()) {
      if (list.length > 0) npcMemories[id] = list.slice(0, 4);
    }
    return {
      pillars: { ...this.pillars },
      attitudeScore: this.attitudeScore,
      npcTrust,
      deptTrust: { ...this.deptTrust },
      feedbackLog: this.feedbackLog.slice(0, 24),
      seniorAdviceCount: this.seniorAdviceCount,
      coworkerIntelCount: this.coworkerIntelCount,
      npcMemories,
    };
  }

  private persist(): void {
    void saveState('it_relationships_v1', this.serialize());
    this.onChange?.();
  }

  resetShiftGuards(): void {
    this.coworkerTippedIds.clear();
  }

  resetAll(): void {
    this.pillars = { ...DEFAULT_PILLARS };
    this.attitudeScore = 56;
    this.deptTrust = { ...DEFAULT_DEPT_TRUST };
    this.npcStates.clear();
    this.initDefaultNpcs();
    this.feedbackLog = [];
    this.seniorAdviceCount = 0;
    this.coworkerIntelCount = 0;
    this.clarifiedTickets.clear();
    this.calmedTickets.clear();
    this.communicatedTickets.clear();
    this.seniorGuidedTickets.clear();
    this.coworkerTippedIds.clear();
    this.persist();
  }

  getNpcState(npcId: string): NpcRelationshipState {
    let st = this.npcStates.get(npcId);
    if (!st) {
      st = { npcId, trust: 52, interactions: 0, helpedCount: 0, lastFeedback: null };
      this.npcStates.set(npcId, st);
    }
    return st;
  }

  get supervisorTrust(): number {
    return Math.round(this.getNpcState('maya').trust);
  }

  get mentorTrust(): number {
    return Math.round(this.getNpcState('mas_arif').trust);
  }

  get averagePillarScore(): number {
    const vals = Object.values(this.pillars);
    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  }

  getStrongestAndWeakestPillars(): { strongest: ReputationPillarKey; weakest: ReputationPillarKey } {
    const entries = Object.entries(this.pillars) as Array<[ReputationPillarKey, number]>;
    entries.sort((a, b) => b[1] - a[1]);
    return {
      strongest: entries[0][0],
      weakest: entries[entries.length - 1][0],
    };
  }

  normalizeDeptKey(dept: LocalizedText | string): string {
    const raw = typeof dept === 'string' ? dept : dept.en;
    const lower = raw.toLowerCase();
    if (lower.includes('finance')) return 'Finance';
    if (lower.includes('hrd') || lower.includes('admin')) return 'HRD';
    if (lower.includes('marketing')) return 'Marketing';
    if (lower.includes('it')) return 'IT Support';
    if (lower.includes('supervisor')) return 'Supervisor';
    return 'Operasional';
  }

  adjustPillar(key: ReputationPillarKey, delta: number): void {
    this.pillars[key] = clamp(Math.round(this.pillars[key] + delta), 0, 100);
  }

  adjustNpcTrust(npcId: string, delta: number, feedback?: LocalizedText): number {
    const st = this.getNpcState(npcId);
    st.trust = clamp(Math.round(st.trust + delta), 0, 100);
    st.interactions += 1;
    if (feedback) {
      st.lastFeedback = feedback;
    }
    return st.trust;
  }

  adjustDeptTrust(dept: LocalizedText | string, delta: number): number {
    const key = this.normalizeDeptKey(dept);
    const cur = this.deptTrust[key] ?? 52;
    this.deptTrust[key] = clamp(Math.round(cur + delta), 0, 100);
    return this.deptTrust[key];
  }

  pushFeedback(entry: Omit<FeedbackEntry, 'id'>): void {
    this.feedbackLog.unshift({
      ...entry,
      id: `fb-${this.feedbackSeq++}`,
    });
    if (this.feedbackLog.length > 24) {
      this.feedbackLog.length = 24;
    }
  }

  // === GAMEPLAY HOOKS ===

  hasClarifiedTicket(ticketId: string): boolean {
    return this.clarifiedTickets.has(ticketId);
  }

  hasCalmedTicket(ticketId: string): boolean {
    return this.calmedTickets.has(ticketId);
  }

  hasCommunicatedOnTicket(ticketId: string): boolean {
    return this.communicatedTickets.has(ticketId);
  }

  hasAskedSeniorOnTicket(ticketId: string): boolean {
    return this.seniorGuidedTickets.has(ticketId);
  }

  hasCoworkerTipped(npcId: string): boolean {
    return this.coworkerTippedIds.has(npcId);
  }

  /**
   * Called when player accepts a ticket — rewards smart prioritization if they pick Urgent/High over Normal!
   */
  recordTicketAccepted(
    ticket: Ticket,
    otherIncoming: Ticket[],
    timeStr: string,
  ): { priorityBonusRep: number; message: LocalizedText | null } {
    const hasLowerPending = otherIncoming.some(
      (t) => t.id !== ticket.id && t.status === 'Incoming' && t.priority === 'Normal',
    );
    const hasHigherIgnored = otherIncoming.some(
      (t) => t.id !== ticket.id && t.status === 'Incoming' && t.priority === 'Urgent',
    );

    if ((ticket.priority === 'Urgent' || ticket.priority === 'High') && hasLowerPending) {
      this.adjustPillar('prioritizationTeamwork', 3);
      this.adjustNpcTrust('maya', 2);
      const comment = L(
        `Prioritas tepat! Menangani tiket ${ticket.id} (${ticket.priority}) lebih dulu menjaga SLA kantor.`,
        `Smart triage! Prioritizing ${ticket.id} (${ticket.priority}) ahead of routine tickets protects office SLA.`,
        `的確な優先順位判断！${ticket.id}（${ticket.priority}）を先に着手しました。`,
        `优先级判断准确！优先处理 ${ticket.id}（${ticket.priority}）保障了 SLA。`,
      );
      this.pushFeedback({
        time: timeStr,
        speakerId: 'maya',
        speakerName: 'Maya',
        department: L('Supervisor', 'Supervisor', 'スーパーバイザー', '主管'),
        pillar: 'prioritizationTeamwork',
        repDelta: 2,
        trustDelta: 2,
        comment,
      });
      this.persist();
      return { priorityBonusRep: 2, message: comment };
    }

    if (ticket.priority === 'Normal' && hasHigherIgnored) {
      this.adjustPillar('prioritizationTeamwork', -2);
      this.adjustNpcTrust('maya', -1);
      this.persist();
    }

    return { priorityBonusRep: 0, message: null };
  }

  /**
   * Interactive communication choice inside NPC dialogue.
   */
  recordCommunicationChoice(
    npc: NpcProfile,
    choice: CommChoiceKind,
    ticketId: string | null,
    timeStr: string,
  ): { repDelta: number; trustDelta: number; reply: LocalizedText } {
    if (ticketId) {
      this.communicatedTickets.add(ticketId);
      if (choice === 'clarify_patient') this.clarifiedTickets.add(ticketId);
      if (choice === 'reassure_eta') this.calmedTickets.add(ticketId);
    }

    let repDelta = 0;
    let trustDelta = 0;
    let reply: LocalizedText;

    switch (choice) {
      case 'clarify_patient':
        repDelta = 3;
        trustDelta = 7;
        this.attitudeScore = clamp(this.attitudeScore + 5, 0, 100);
        this.adjustPillar('communication', 5);
        this.adjustPillar('diagnosisAccuracy', 2);
        reply = L(
          'Oh maksudnya itu toh! Bilang kek dari tadi... Jadi gini, tadi pas saya nyalain...',
          'Oh, that’s what you mean! Okay, so when I turned it on earlier...',
          'ああ、そういうことか！それなら分かります。さっき電源を入れたときに…',
          '哦原来是说这个啊！那我明白了，刚才开机的时候……',
        );
        break;
      case 'use_jargon_rush':
        repDelta = -2;
        trustDelta = -5;
        this.attitudeScore = clamp(this.attitudeScore - 6, 0, 100);
        this.adjustPillar('communication', -4);
        reply = L(
          'Hah? Ngomong apa sih, Mas? Saya kan bukan orang IT, pokoknya saya cuma mau kerjaan jalan.',
          'Huh? Speak plain language, I’m not in IT. I just need this working.',
          'は？専門用語は分かりませんよ。普通に仕事できればそれでいいんです。',
          '啥？听不懂你说的那些术语，我就想赶紧把活干完。',
        );
        break;
      case 'reassure_eta':
        repDelta = 3;
        trustDelta = 7;
        this.attitudeScore = clamp(this.attitudeScore + 4, 0, 100);
        this.adjustPillar('communication', 5);
        this.adjustPillar('prioritizationTeamwork', 2);
        reply = L(
          'Oke deh, kalau emang udah diprioritasin saya tunggu. Kabarin ya kalau udah beres.',
          'Alright, if you’re on it now I’ll hold off. Ping me once it’s up.',
          '分かりました、優先してくれるなら待ちます。直ったらすぐ連絡してね。',
          '行吧，既然你在优先处理那我先等一下，弄好了叫我。',
        );
        break;
      case 'dismissive_wait':
        repDelta = -2;
        trustDelta = -7;
        this.attitudeScore = clamp(this.attitudeScore - 7, 0, 100);
        this.adjustPillar('communication', -5);
        this.adjustNpcTrust('maya', -2);
        reply = L(
          'Enak aja disuruh nunggu! Kerja saya berhenti nih, nanti saya CC Bu Maya kalau belum beres juga.',
          'Just wait? My whole deck is stalled—I’m CC’ing Maya if this drags on.',
          '待つだけ？こっちは締切なんだよ、遅れるならマヤさんに上げるからね。',
          '让我干等？我这边全卡住了，再拖我就直接抄送 Maya 了。',
        );
        break;
      case 'warm_update':
        repDelta = 2;
        trustDelta = 5;
        this.attitudeScore = clamp(this.attitudeScore + 4, 0, 100);
        this.adjustPillar('communication', 3);
        reply = L(
          'Sip, makasih ya udah dikabarin. Santai aja, yang penting kelar sebelum sore.',
          'Got it, thanks for the heads-up. No rush, just before end of day.',
          'ありがとう、共有助かります。夕方までに直れば大丈夫ですよ。',
          '好嘞，谢啦。不急，下班前弄好就行。',
        );
        break;
      case 'curt_reply':
        repDelta = -1;
        trustDelta = -4;
        this.attitudeScore = clamp(this.attitudeScore - 5, 0, 100);
        this.adjustPillar('communication', -3);
        reply = L(
          'Oh... ya udah deh. Jutek amat.',
          'Oh... okay then. Didn’t have to be curt about it.',
          'あ…そうですか。ちょっと冷たいですね。',
          '哦……行吧，态度真冷淡。',
        );
        break;
      case 'deescalate_calm':
        repDelta = 3;
        trustDelta = 6;
        this.attitudeScore = clamp(this.attitudeScore + 6, 0, 100);
        this.adjustPillar('communication', 5);
        this.adjustPillar('prioritizationTeamwork', 2);
        reply = L(
          'Ya udah, bagus kalau langsung dicek. Soalnya kemarin-kemarin keluhan saya suka dicuekin.',
          'Fine, good that you’re actually looking at it. Last time my ticket sat for hours.',
          'まあ、すぐ見てくれるならいいよ。前回は放置されたからね。',
          '行吧，你现在马上查就行。上次报修半天没人理。',
        );
        break;
      case 'snap_back':
        repDelta = -3;
        trustDelta = -9;
        this.attitudeScore = clamp(this.attitudeScore - 9, 0, 100);
        this.adjustPillar('communication', -6);
        this.adjustNpcTrust('maya', -3);
        reply = L(
          'Lho, kok malah ngegas? Anak baru kok songong banget. Liat aja nanti pas evaluasi sama Bu Maya.',
          'Excuse me? Don’t give me attitude. We’ll see what Maya thinks about how IT talks to staff.',
          'なんだその態度は？マヤさんにそのまま報告させてもらうよ。',
          '你什么态度？新来的就这么冲？等着我找 Maya 反映吧。',
        );
        break;
      case 'call_out_politely':
        repDelta = 2;
        trustDelta = 2;
        this.attitudeScore = clamp(this.attitudeScore + 2, 0, 100);
        this.adjustPillar('diagnosisAccuracy', 3);
        this.adjustPillar('documentation', 2);
        reply = L(
          'Eh... iya sih, tadi sempet klik pop-up sekali doang. Kirain nggak ngaruh. Jangan ditulis aneh-aneh di tiket ya, Mas.',
          'Uh... okay fine, I clicked one pop-up earlier. Didn’t think it mattered. Don’t make me look bad in the ticket, yeah?',
          'えっと…まあ一回ポップアップ押したけど。チケットに変な書き方しないでよね。',
          '呃……好吧，刚才确实点了一下弹窗。工单里别写得太难看啊。',
        );
        break;
      case 'let_slide':
        repDelta = 0;
        trustDelta = 3;
        this.attitudeScore = clamp(this.attitudeScore + 1, 0, 100);
        reply = L(
          'Nah kan, emang sistemnya aja yang suka error sendiri. Makasih ya udah bantu beresin.',
          'See? Told you the system just glitches on its own. Anyway, thanks for handling it.',
          'ほらね、システム側の問題だって。とにかく直してくれてありがと。',
          '看吧，我就说是系统自己抽风。谢啦，麻烦你收拾一下。',
        );
        break;
    }

    this.adjustNpcTrust(npc.id, trustDelta, reply);
    this.adjustDeptTrust(npc.department, Math.round(trustDelta * 0.6));
    if (trustDelta > 0) {
      this.adjustNpcTrust('maya', 1);
    }

    this.pushFeedback({
      time: timeStr,
      speakerId: npc.id,
      speakerName: npc.name,
      department: npc.department,
      pillar: 'communication',
      repDelta,
      trustDelta,
      comment: reply,
    });
    this.persist();
    return { repDelta, trustDelta, reply };
  }

  /**
   * Asking Mas Arif (Senior IT Mentor) for situational guidance.
   * Gives practical direction based on the active ticket & current progress
   * without handing over the direct answer.
   */
  recordSeniorGuidance(
    ticket: Ticket | undefined,
    timeStr: string,
  ): { repDelta: number; alreadyAsked: boolean; advice: LocalizedText } {
    const key = ticket ? ticket.id : 'general_shift';
    const alreadyAsked = this.seniorGuidedTickets.has(key);

    let advice: LocalizedText;
    if (ticket) {
      const locId = ticket.location.id;
      const locEn = ticket.location.en;
      const locJa = ticket.location.ja ?? locEn;
      const locZh = ticket.location.zh ?? locEn;
      const hasStarted = ticket.status === 'In Progress' && ticket.actionHistory.length >= 2;

      if (ticket.category === 'power' || ticket.category === 'slow_pc') {
        advice = hasStarted
          ? L(
              `Sudah cek ke ${locId}? Pastikan sakelar PSU di posisi OFF sebelum menyentuh komponen internal. Amati lampu standby, suara POST beep, suhu CPU, atau dudukan RAM/storage—jangan langsung ganti part sebelum yakin komponennya memang FAULTY.`,
              `Have you checked ${locEn}? Make sure the PSU rocker is OFF before touching internal parts. Watch standby LEDs, POST beep codes, CPU temps, or RAM/storage seating—don't swap hardware before confirming it is truly FAULTY.`,
              `${locJa}は確認した？内部部品に触れる前に必ずPSU電源をOFFにして。待機LED・POSTビープ音・CPU温度・RAM/SSDの接触状態を見て、故障確定前に交換しないのがコツだよ。`,
              `去过 ${locZh} 了吗？触碰内部部件前务必关闭 PSU 电源开关。重点观察待机灯、POST 蜂鸣、CPU 温度或内存/硬盘接插情况，确认损坏后再决定是否换件。`,
            )
          : L(
              `Untuk ${ticket.id}, coba cek dulu dari luar ke dalam di ${locId}: jalur listrik, bunyi POST beep, dan indikasi fisik di 3D Repair Workspace. Jangan lupa baca referensi cepat komponen jika perlu.`,
              `For ${ticket.id}, trace outside-in at ${locEn}: power path, POST beep pattern, and physical inspection in the 3D Repair Workspace. Check the quick component note if you need a refresher.`,
              `${ticket.id}は${locJa}で外側から内側へ順に確認しよう。電源経路、POSTビープ音、3Dリペア作業台での目視点検が基本だよ。`,
              `处理 ${ticket.id} 时，建议先去 ${locZh} 由外到内排查：供电路径、开机蜂鸣码以及 3D 维修台物理检查，需要时可展开组件速查卡。`,
            );
      } else if (ticket.category === 'printer') {
        advice = L(
          `Kasus printer ${ticket.id} di ${locId}: ingat SOP K3! Matikan daya printer sebelum membuka kompartemen kertas, cek semua bay, lalu jangan lupa periksa antrean Print Spooler sebelum uji cetak.`,
          `For printer case ${ticket.id} at ${locEn}: follow safety SOP! Power OFF before opening paper bays, inspect every compartment, and check the Print Spooler queue before running a test page.`,
          `${locJa}のプリンター案件${ticket.id}は安全SOPを徹底！カバーを開ける前に電源OFF、全トレイ確認、そしてPrint Spoolerの詰まりも忘れずに。`,
          `${locZh} 的打印机工单 ${ticket.id} 务必遵守安全规范！开仓前先断电，检查各个纸仓，并在打印测试页前核查 Print Spooler 队列。`,
        );
      } else if (ticket.category === 'lan' || ticket.category === 'network_disruption' || ticket.category === 'internet' || ticket.category === 'wifi') {
        advice = L(
          `Gangguan jaringan ${ticket.id}: pisahkan dulu masalah fisik (kabel/port), VLAN di NetOps Tools, atau resolusi nama DNS vs ping IP. Cek juga Knowledge Base NusaOS untuk standar T568B & daftar VLAN divisi.`,
          `Network case ${ticket.id}: isolate physical link (cable/port) vs. VLAN tagging in NetOps Tools vs. DNS name resolution and IP ping. Check the NusaOS Knowledge Base for T568B & department VLANs.`,
          `ネットワーク障害${ticket.id}は、物理線→NetOpsのVLAN設定→IP疎通とDNS名前解決の順に切り分けよう。NusaOSのナレッジベースも参考になるよ。`,
          `网络工单 ${ticket.id} 请分层排查：先看物理网线与端口，再查 NetOps 中的 VLAN 划分，最后区分 IP 连通性与 DNS 解析。NusaOS 知识库有标准参数可查。`,
        );
      } else if (ticket.category === 'ac') {
        advice = L(
          `Untuk unit AC di ${locId}, baca kode error pada panel terlebih dahulu! Ingat batas kewenangan IT: kalau indikasinya kerusakan kompresor/freon tegangan tinggi, jangan dibongkar sendiri—eskalasikan ke Facility.`,
          `For the AC at ${locEn}, read the panel error code first! Remember IT scope boundaries: if it points to high-voltage compressor/refrigerant failure, never disassemble it—escalate safely to Facility.`,
          `${locJa}のエアコンはまずエラーコードを確認して！高圧コンプレッサーや冷媒系ならITの権限外なので、分解せず施設管理(Facility)へエスカレーションしよう。`,
          `${locZh} 的空调请先读取面板故障码！注意 IT 职责边界：若涉及高压压缩机或制冷剂故障，切勿私自拆修，应安全升级至设施部。`,
        );
      } else if (ticket.category === 'server_infra' || ticket.category === 'ups_alarm' || ticket.category === 'security') {
        advice = L(
          `Kasus infrastruktur/keamanan ${ticket.id} butuh ketelitian: cek log di Event Viewer, Server Admin, atau SIEM dulu untuk mengumpulkan bukti sebelum mengubah konfigurasi atau melakukan isolasi.`,
          `Infra/security case ${ticket.id} needs careful evidence first: inspect Event Viewer, Server Admin, or SIEM logs before changing configs or isolating hosts.`,
          `インフラ・セキュリティ案件${ticket.id}は慎重に。設定変更や隔離の前に、Event Viewer・サーバー管理・SIEMのログで証拠を固めよう。`,
          `架构/安全类工单 ${ticket.id} 务必先查证再操作：先在事件查看器、服务器管理或 SIEM 中核对日志，再做配置调整或隔离。`,
        );
      } else {
        advice = L(
          `Untuk ${ticket.id} (${ticket.priority}) di ${locId}, mulai dari kronologi ${ticket.reporterName}, cek log perangkat atau tools NusaOS yang relevan, lalu pastikan hasil perbaikan diuji sebelum menutup tiket.`,
          `For ${ticket.id} (${ticket.priority}) at ${locEn}, review ${ticket.reporterName}'s chronology, check the relevant device logs or NusaOS tools, and verify the fix before closing.`,
          `${ticket.id}（${ticket.priority}）は${ticket.reporterName}さんの経緯を確認し、${locJa}のログやNusaOSツールで検証してから完了させよう。`,
          `处理 ${locZh} 的工单 ${ticket.id}（${ticket.priority}）时，先核对 ${ticket.reporterName} 的故障经过，查阅设备日志或 NusaOS 工具，修复后务必实测验证。`,
        );
      }
    } else {
      advice = L(
        'Selalu dahulukan tiket Urgent/High atau alarm Ruang Server, gunakan Knowledge Base NusaOS saat butuh referensi SOP, dan jangan ragu bertanya kalau menemui kasus infrastruktur yang berisiko.',
        'Always prioritize Urgent/High tickets or Server Room alarms, consult the NusaOS Knowledge Base for SOP references, and never hesitate to ask before risky infrastructure changes.',
        '常にUrgent/Highチケットとサーバー室アラームを優先し、迷ったらNusaOSのナレッジベースを確認しよう。リスクの高い作業前はいつでも相談してね。',
        '始终优先处理紧急工单与机房告警，拿不准时多查 NusaOS 知识库，遇到高风险基础设施操作前随时来找我商量。',
      );
    }

    if (alreadyAsked) {
      return { repDelta: 0, alreadyAsked: true, advice };
    }

    this.seniorGuidedTickets.add(key);
    this.seniorAdviceCount += 1;
    this.adjustPillar('prioritizationTeamwork', 4);
    this.adjustNpcTrust(
      'mas_arif',
      5,
      L(
        'Bagus! Bertanya sebelum mengambil langkah berisiko adalah ciri teknisi IT yang matang.',
        'Good call! Asking for guidance before risky steps is the mark of a reliable IT engineer.',
        'いい判断だ！リスクの高い作業前に相談できるのが優秀なITエンジニアだよ。',
        '做得好！在面对复杂或高风险问题时主动请教，是成熟 IT 工程师的体现。',
      ),
    );
    this.adjustNpcTrust('maya', 2);
    this.adjustDeptTrust('IT Support', 3);

    const fbComment = L(
      ticket
        ? `Meminta arahan Senior IT untuk tiket ${ticket.id} — kolaborasi & pencegahan risiko diapresiasi.`
        : 'Berdiskusi arahan kerja dengan Mas Arif — inisiatif kolaborasi tim meningkat.',
      ticket
        ? `Consulted Senior IT Mentor on ${ticket.id} — proactive risk prevention praised.`
        : 'Synced with Mas Arif on workflow priorities — strong teamwork noted.',
      ticket
        ? `チケット ${ticket.id} について先輩に相談 — 適切なリスク回避と連携が評価されました。`
        : 'アリフ先輩に業務相談 — チーム連携が高く評価されました。',
      ticket
        ? `就工单 ${ticket.id} 向资深前辈请教 — 积极规避风险与团队协作获赞。`
        : '与 Arif 前辈沟通工作优先级 — 团队协作表现出色。',
    );

    this.pushFeedback({
      time: timeStr,
      speakerId: 'mas_arif',
      speakerName: 'Mas Arif',
      department: L('IT Support', 'IT Support', 'ITサポート', 'IT支持'),
      pillar: 'prioritizationTeamwork',
      repDelta: 2,
      trustDelta: 5,
      comment: fbComment,
    });
    this.persist();
    return { repDelta: 2, alreadyAsked: false, advice };
  }

  /**
   * Helpful Coworker shares office intel / technical assistance.
   */
  recordCoworkerAssist(
    npc: NpcProfile,
    activeTicket: Ticket | undefined,
    timeStr: string,
  ): { repDelta: number; alreadyHelped: boolean; tip: LocalizedText } {
    const alreadyHelped = this.coworkerTippedIds.has(npc.id);
    let tip: LocalizedText;

    if (npc.id === 'mas_bagas') {
      tip = activeTicket && (activeTicket.category === 'lan' || activeTicket.category === 'network_disruption' || activeTicket.category === 'wifi')
        ? L(
            `Aku baru cek monitoring switch barusan — buat tiket ${activeTicket.id}, periksa standar kabel (T568A/T568B) dan status VLAN port di Core Switch SW-01 ya!`,
            `I just checked switch telemetry — for ${activeTicket.id}, double-check the wiring standard (T568A/T568B) and VLAN mapping on Core Switch SW-01!`,
            `さっきスイッチ監視を見たよ！${activeTicket.id}は配線規格(T568A/T568B)とSW-01のVLAN設定を確認すると早いよ！`,
            `我刚看过交换机监控——处理 ${activeTicket.id} 时，重点核对线序标准（T568A/T568B）和核心交换机 SW-01 的 VLAN 配置！`,
          )
        : L(
            'Info cepat dari meja sebelah: kalau butuh cek IP, VLAN, atau endpoint mencurigakan tanpa jalan jauh, langsung pakai NetOps Tools & SIEM di NusaOS ya!',
            'Quick teammate tip: if you want to check IPs, VLANs, or suspicious endpoints before walking over, use NetOps Tools & SIEM in NusaOS first!',
            '同僚ヒント：現場へ行く前にNusaOSのNetOpsやSIEMでIPやアラートを確認しておくとすごく効率的だよ！',
            '同事小贴士：跑现场前先用 NusaOS 的 NetOps Tools 和 SIEM 查一下 IP、VLAN 和告警，能省不少时间！',
          );
    } else if (npc.id === 'mas_dimas') {
      tip = L(
        'Info pengadaan: stok kabel Cat6, RAM DDR4 cadangan, dan toner MFP-01 baru saja diisi ulang. Kalau ada perangkat butuh sparepart, aman semua!',
        'Procurement heads-up: spare Cat6 cables, DDR4 RAM sticks, and MFP-01 toner were just restocked. All replacement parts are ready!',
        '調達情報：予備のCat6ケーブル・DDR4メモリ・トナーを補充済みだよ。交換作業も安心！',
        '采购同步：备用 Cat6 网线、DDR4 内存条和打印机碳粉刚补货完毕，换件物资充足！',
      );
    } else {
      tip = L(
        'Info dari lantai kantor: tim Marketing & Finance hari ini cukup sibuk ngejar laporan, jadi kalau ada tiket dari mereka, kabari estimasi waktu biar mereka tenang.',
        'Floor heads-up: Marketing and Finance are pushing hard on deadlines today — giving them a quick ETA when you accept their tickets earns major goodwill!',
        'フロア情報：今日はマーケ部と経理部が締切前でピリピリしてるよ。見通しを伝えると喜ばれるよ！',
        '楼层动态：市场部和财务部今天都在赶报告截止日期，接单时给个预计时间能赢得不少好感！',
      );
    }

    if (alreadyHelped) {
      return { repDelta: 0, alreadyHelped: true, tip };
    }

    this.coworkerTippedIds.add(npc.id);
    this.coworkerIntelCount += 1;
    this.adjustPillar('prioritizationTeamwork', 2);
    this.adjustPillar('communication', 2);
    this.adjustNpcTrust(npc.id, 5, tip);
    this.adjustDeptTrust(npc.department, 2);

    this.pushFeedback({
      time: timeStr,
      speakerId: npc.id,
      speakerName: npc.name,
      department: npc.department,
      pillar: 'prioritizationTeamwork',
      repDelta: 1,
      trustDelta: 5,
      comment: L(
        `Berkoordinasi dan bertukar informasi operasional dengan ${npc.name}.`,
        `Coordinated and exchanged helpful floor intel with ${npc.name}.`,
        `${npc.name}と現場情報を共有・連携しました。`,
        `与同事 ${npc.name} 沟通协作并获取了现场实用信息。`,
      ),
    });
    this.persist();
    return { repDelta: 1, alreadyHelped: false, tip };
  }

  /**
   * Called when a resolution report is submitted (clean first-try vs wrong root cause).
   */
  recordResolutionReport(ticket: Ticket, ok: boolean, timeStr: string): void {
    if (ok) {
      const clean = ticket.mistakesOnTicket === 0;
      this.adjustPillar('documentation', clean ? 5 : 2);
      this.adjustPillar('diagnosisAccuracy', clean ? 4 : 1);
      this.adjustNpcTrust('maya', clean ? 2 : 1);
      if (clean) {
        this.pushFeedback({
          time: timeStr,
          speakerId: 'maya',
          speakerName: 'Maya',
          department: L('Supervisor', 'Supervisor', 'スーパーバイザー', '主管'),
          pillar: 'documentation',
          repDelta: 0,
          trustDelta: 2,
          comment: L(
            `Laporan root cause ${ticket.id} akurat & rapi pada percobaan pertama.`,
            `Clean, accurate root-cause documentation on ${ticket.id} on the first try.`,
            `${ticket.id} の原因報告書が一発で正確かつ丁寧に記録されました。`,
            `工单 ${ticket.id} 的根因报告一次提交准确规范。`,
          ),
        });
      }
    } else {
      this.adjustPillar('documentation', -4);
      this.adjustPillar('diagnosisAccuracy', -3);
      this.adjustNpcTrust('maya', -2);
    }
    this.persist();
  }

  /**
   * Called when a ticket is closed — updates speed/quality, diagnosis, NPC trust, dept trust, and Maya's trust!
   */
  recordTicketClosed(
    ticket: Ticket,
    onTime: boolean,
    escalatedSafely: boolean,
    repReward: number,
    timeStr: string,
  ): { evaluationComment: LocalizedText; trustDelta: number } {
    const personality = getNpcPersonality(ticket.reporterId);
    const zeroMistake = ticket.mistakesOnTicket === 0;

    // Speed & quality pillar
    const speedDelta = (onTime ? 5 : -4) + (zeroMistake ? 3 : -2);
    this.adjustPillar('speedQuality', speedDelta);
    this.adjustPillar('diagnosisAccuracy', zeroMistake ? 4 : -2);
    if (escalatedSafely) {
      this.adjustPillar('prioritizationTeamwork', 5);
      this.adjustNpcTrust('mas_arif', 3);
    }

    // NPC-personality-aware trust delta
    let userTrustDelta = onTime ? 6 : -2;
    if (zeroMistake) userTrustDelta += 2;
    if (personality === 'rushed_impatient') {
      userTrustDelta += onTime ? 3 : -4; // Rushed users really care about SLA!
    } else if (personality === 'patient_cooperative') {
      userTrustDelta += 2; // Cooperative users are extra appreciative
    } else if (personality === 'non_technical' && this.clarifiedTickets.has(ticket.id)) {
      userTrustDelta += 3; // Appreciated patient clarification
    }

    const st = this.getNpcState(ticket.reporterId);
    st.helpedCount += 1;

    let evaluationComment: LocalizedText;
    if (onTime && zeroMistake) {
      evaluationComment =
        personality === 'rushed_impatient'
          ? L(
              `Cepat dan beres sebelum deadline! Kerja kamu di ${ticket.id} menyelamatkan jadwal tim kami.`,
              `Fast and right on schedule! Your fix on ${ticket.id} saved our team’s deadline.`,
              `締切前に素早く解決してくれて助かりました！${ticket.id} の対応は完璧です。`,
              `在截止时间前迅速搞定！${ticket.id} 的高效处理救了我们团队的进度。`,
            )
          : personality === 'non_technical'
            ? L(
                `Makasih banyak ya, sekarang semuanya jalan normal dan penjelasannya gampang dimengerti!`,
                `Thank you so much — everything runs smoothly now and your explanation was easy to understand!`,
                `本当にありがとうございます！分かりやすく説明してくれて安心しました。`,
                `非常感谢！现在一切恢复正常，而且你的解释通俗易懂！`,
              )
            : L(
                `Penanganan ${ticket.id} sangat rapi, tepat waktu, dan tanpa kendala ulang. Terima kasih!`,
                `Very clean and punctual resolution on ${ticket.id} with zero follow-up issues. Thank you!`,
                `${ticket.id} は迅速かつ丁寧な対応でした。ありがとうございます！`,
                `工单 ${ticket.id} 处理得规范准时，没有任何遗留问题，非常感谢！`,
              );
    } else if (!onTime) {
      evaluationComment =
        personality === 'rushed_impatient'
          ? L(
              `Akhirnya beres, tapi agak telat dari SLA (${ticket.id}). Lain kali tolong prioritaskan lebih cepat ya.`,
              `Glad it’s fixed, though ${ticket.id} missed SLA. Please prioritize faster next time.`,
              `直ってよかったですが ${ticket.id} はSLA超過です。次はもう少し急いでください。`,
              `总算修好了，但 ${ticket.id} 超出了 SLA，下次请再加快优先级响应。`,
            )
          : L(
              `Terima kasih sudah diselesaikan meski melewati SLA. Semoga antrean berikutnya lebih lancar.`,
              `Thanks for finishing ${ticket.id} even though SLA slipped. Hope the next queue goes smoother.`,
              `SLAは過ぎましたが解決ありがとうございます。次はもう少し早めにお願いします。`,
              `虽然超出了 SLA，但还是感谢你最终解决了问题，希望下次更顺利。`,
            );
    } else {
      evaluationComment = L(
        `Masalah ${ticket.id} berhasil diatasi, meski sempat ada beberapa kesalahan teknis. Terus tingkatkan ketelitian ya.`,
        `${ticket.id} is resolved despite a few technical hiccups along the way. Keep sharpening accuracy.`,
        `${ticket.id} は解決しましたが途中で少しミスがありましたね。次はさらに正確にいこう。`,
        `工单 ${ticket.id} 已解决，但过程中出现了一些技术小失误，继续提升准确度。`,
      );
    }

    this.adjustNpcTrust(ticket.reporterId, userTrustDelta, evaluationComment);
    this.adjustDeptTrust(ticket.department, Math.round(userTrustDelta * 0.7));

    // Supervisor trust update
    const mayaDelta = (onTime ? 3 : -2) + (zeroMistake ? 2 : -1) + (ticket.difficulty === 'Advanced' ? 2 : 0);
    this.adjustNpcTrust('maya', mayaDelta);
    this.adjustDeptTrust('Supervisor', mayaDelta);

    this.pushFeedback({
      time: timeStr,
      speakerId: ticket.reporterId,
      speakerName: ticket.reporterName,
      department: ticket.department,
      pillar: 'speedQuality',
      repDelta: repReward,
      trustDelta: userTrustDelta,
      comment: evaluationComment,
    });
    this.persist();
    return { evaluationComment, trustDelta: userTrustDelta };
  }

  /**
   * Called on technical mistake, safety violation, or risky shortcut.
   */
  recordMistakePenalty(
    reason: string,
    isSafety: boolean,
    repLoss: number,
    timeStr: string,
    dept?: LocalizedText,
  ): void {
    this.adjustPillar('diagnosisAccuracy', isSafety ? -6 : -3);
    if (isSafety) {
      this.adjustPillar('incidentHandling', -5);
    }
    const mayaLoss = isSafety ? -7 : -3;
    const comment = isSafety
      ? L(
          `Pelanggaran SOP/K3 tercatat: ${reason}. Kepercayaan supervisor menurun — patuhi prosedur keamanan!`,
          `Safety/SOP violation logged: ${reason}. Supervisor trust dropped — follow safety SOP strictly!`,
          `SOP・安全違反が記録されました：${reason}。信頼度が低下しました。`,
          `记录到 SOP/安全违规：${reason}。主管信任度下降，请严格遵守安全规范！`,
        )
      : L(
          `Kesalahan teknis tercatat: ${reason}. Lakukan diagnosa lebih teliti sebelum bertindak.`,
          `Technical mistake logged: ${reason}. Diagnose carefully before acting.`,
          `技術ミスが記録されました：${reason}。作業前にもう一度確認しましょう。`,
          `记录到技术失误：${reason}。操作前请仔细排查确认。`,
        );

    this.adjustNpcTrust('maya', mayaLoss, comment);
    this.adjustDeptTrust('Supervisor', mayaLoss);
    if (dept) {
      this.adjustDeptTrust(dept, isSafety ? -4 : -2);
    }

    this.pushFeedback({
      time: timeStr,
      speakerId: 'maya',
      speakerName: 'Maya',
      department: L('Supervisor', 'Supervisor', 'スーパーバイザー', '主管'),
      pillar: 'diagnosisAccuracy',
      repDelta: -repLoss,
      trustDelta: mayaLoss,
      comment,
    });
    this.persist();
  }

  /**
   * Called when urgent incident, server overheat disaster, or cyber incident is handled or missed.
   */
  recordIncidentOutcome(
    outcome: 'direct_resolved' | 'senior_assisted' | 'escalated_l2' | 'expired' | 'disaster_saved' | 'disaster_failed' | 'cyber_resolved',
    repDelta: number,
    timeStr: string,
  ): void {
    let comment: LocalizedText;
    let mayaDelta = 0;

    if (outcome === 'direct_resolved' || outcome === 'disaster_saved' || outcome === 'cyber_resolved') {
      this.adjustPillar('incidentHandling', outcome === 'disaster_saved' ? 9 : 6);
      mayaDelta = outcome === 'disaster_saved' ? 7 : 4;
      this.adjustNpcTrust('mas_arif', 3);
      comment =
        outcome === 'disaster_saved'
          ? L(
              'Aksi cepat di Ruang Server mencegah downtime seluruh kantor! Kepercayaan manajemen melonjak.',
              'Decisive action in the Server Room prevented office-wide downtime! Management trust surged.',
              'サーバールームの迅速な対応で全社停止を防ぎました！信頼度が大きく上昇！',
              '机房应急处置果断，成功避免全公司宕机！管理层信任度大幅提升。',
            )
          : outcome === 'cyber_resolved'
            ? L(
                'Penanganan insiden keamanan siber Blue Team sangat solid dan terukur.',
                'Solid, methodical Blue Team cybersecurity incident containment.',
                'Blue Teamのセキュリティインシデント対応が非常に的確でした。',
                '蓝队网络安全事件处置专业稳健。',
              )
            : L(
                'Insiden darurat lapangan berhasil distabilkan langsung di lokasi dengan tenang.',
                'Urgent on-site incident stabilized directly with calm execution.',
                '現場の緊急インシデントを冷静に直接復旧しました。',
                '冷静高效地直接在现场稳住了突发紧急事件。',
              );
    } else if (outcome === 'senior_assisted' || outcome === 'escalated_l2') {
      this.adjustPillar('incidentHandling', 3);
      this.adjustPillar('prioritizationTeamwork', 5);
      mayaDelta = 3;
      this.adjustNpcTrust('mas_arif', 4);
      comment = L(
        'Koordinasi eskalasi insiden bersama Senior IT / L2 sangat tepat — risiko downtime berhasil ditekan.',
        'Smart incident coordination with Senior IT / L2 — downtime risk contained cleanly.',
        'シニアIT・L2との適切なエスカレーション連携により影響を最小限に抑えました。',
        '与资深 IT/L2 的升级协同非常及时，有效控制了故障影响。',
      );
    } else {
      this.adjustPillar('incidentHandling', -7);
      mayaDelta = -6;
      comment = L(
        'Insiden kritis terlewat tanpa penanganan tepat waktu — berdampak pada operasional divisi.',
        'Critical incident went unresolved in time — impacted department operations.',
        '重大インシデントが時間内に処理されず業務影響が発生しました。',
        '未能及时处理关键紧急事件，导致部门业务受到影响。',
      );
    }

    this.adjustNpcTrust('maya', mayaDelta, comment);
    this.adjustDeptTrust('Supervisor', mayaDelta);
    this.pushFeedback({
      time: timeStr,
      speakerId: 'maya',
      speakerName: 'Maya',
      department: L('Supervisor', 'Supervisor', 'スーパーバイザー', '主管'),
      pillar: 'incidentHandling',
      repDelta,
      trustDelta: mayaDelta,
      comment,
    });
    this.persist();
  }

  /**
   * Called when Daily IT Report is submitted — evaluates documentation neatness!
   */
  recordDailyReportQuality(
    dayNumber: number,
    accurateStatus: boolean,
    hasHandoverNote: boolean,
    timeStr: string,
  ): { extraRep: number; comment: LocalizedText } {
    const extraRep = (accurateStatus ? 2 : 0) + (hasHandoverNote ? 2 : 0);
    const docDelta = (accurateStatus ? 4 : 1) + (hasHandoverNote ? 4 : 0);
    const mayaDelta = (accurateStatus ? 3 : 1) + (hasHandoverNote ? 2 : 0);

    this.adjustPillar('documentation', docDelta);
    this.adjustNpcTrust('maya', mayaDelta);
    this.adjustDeptTrust('Supervisor', mayaDelta);

    const comment =
      accurateStatus && hasHandoverNote
        ? L(
            `Laporan Harian Hari ke-${dayNumber} sangat rapi, status akurat, dan catatan handover jelas (+${extraRep} Bonus Dokumentasi).`,
            `Day ${dayNumber} Daily Report is spotless — accurate status and clear handover notes (+${extraRep} Documentation Bonus).`,
            `${dayNumber}日目の日報が非常に丁寧で引き継ぎも明確です（+${extraRep} 記録ボーナス）。`,
            `第 ${dayNumber} 天工作日报非常规范，状态准确且交接清晰（+${extraRep} 文档奖励）。`,
          )
        : L(
            `Laporan Harian Hari ke-${dayNumber} diterima. Tambahkan catatan handover singkat agar dokumentasi makin bernilai.`,
            `Day ${dayNumber} Daily Report logged. Adding concise handover notes next time earns extra documentation credit.`,
            `${dayNumber}日目の日報を受領しました。次回は引き継ぎメモも添えるとさらに高評価です。`,
            `已收到第 ${dayNumber} 天日报。下次附上简明交接备注可获得额外文档评分。`,
          );

    this.pushFeedback({
      time: timeStr,
      speakerId: 'maya',
      speakerName: 'Maya',
      department: L('Supervisor', 'Supervisor', 'スーパーバイザー', '主管'),
      pillar: 'documentation',
      repDelta: extraRep,
      trustDelta: mayaDelta,
      comment,
    });
    this.persist();
    return { extraRep, comment };
  }

  /**
   * Called when an IT Project completes.
   */
  recordProjectCompleted(
    requesterId: string,
    requesterName: string,
    department: LocalizedText,
    projectId: string,
    zeroRisk: boolean,
    onTime: boolean,
    repReward: number,
    timeStr: string,
  ): void {
    const docGain = zeroRisk ? 6 : 2;
    const speedGain = onTime ? 5 : 1;
    const trustGain = (zeroRisk ? 6 : 2) + (onTime ? 3 : 0);

    this.adjustPillar('documentation', docGain);
    this.adjustPillar('speedQuality', speedGain);
    this.adjustPillar('prioritizationTeamwork', 4);
    this.adjustNpcTrust(requesterId, trustGain);
    this.adjustNpcTrust('maya', zeroRisk ? 6 : 2);
    this.adjustDeptTrust(department, trustGain);

    const comment = zeroRisk
      ? L(
          `Proyek ${projectId} tuntas tanpa risiko SOP! Kepercayaan divisi dan manajemen meningkat signifikan.`,
          `Project ${projectId} delivered with zero SOP risks! Department and management trust rose significantly.`,
          `プロジェクト ${projectId} を無事故で完遂！部署と上司の信頼が大きく高まりました。`,
          `项目 ${projectId} 零风险圆满交付！部门与管理层对你的信任度大幅提高。`,
        )
      : L(
          `Proyek ${projectId} selesai, namun sempat memicu insiden risiko. Utamakan verifikasi SOP di proyek berikutnya.`,
          `Project ${projectId} finished, though risk shortcuts occurred. Prioritize clean verification next time.`,
          `プロジェクト ${projectId} は完了しましたがリスク事象がありました。次回は検証を徹底しましょう。`,
          `项目 ${projectId} 已交付，但过程中触发了风险事件，下个项目请务必严格按 SOP 验证。`,
        );

    this.pushFeedback({
      time: timeStr,
      speakerId: requesterId,
      speakerName: requesterName,
      department,
      pillar: 'documentation',
      repDelta: repReward,
      trustDelta: trustGain,
      comment,
    });
    this.persist();
  }

  // === DYNAMIC DIALOGUE BUILDERS ===

  /**
   * Generates a reputation-, trust-, and attitude-aware greeting for any NPC.
   */
  getDynamicGreeting(npc: NpcProfile, reputation: number): string {
    const st = this.getNpcState(npc.id);
    const p = getNpcPersonality(npc.id);
    const lowAttitude = this.attitudeScore < 42;
    const highCompetence = reputation >= 75;

    if (p === 'supervisor_evaluator') {
      if (st.trust < 40) {
        return i18n.loc(
          L(
            `Kita perlu bicara sebentar. Catatan kinerja dan kepercayaan tim ke kamu turun ke ${st.trust}%. Rapikan dulu tiket harian tanpa pelanggaran SOP—jangan sampai masuk evaluasi SP lagi.`,
            `We need a quick word. Your trust standing is down to ${st.trust}%. Focus on clean, error-free routine tickets before HRD gets involved.`,
            `少し話があります。現在の信頼度は ${st.trust}% です。まずは基本チケットをミスなく処理して立て直してください。`,
            `我们简单聊一下。目前你的团队信任度降到了 ${st.trust}%。先把常规工单零失误做好，别再触发警告。`,
          ),
        );
      }
      if (highCompetence && lowAttitude) {
        return i18n.loc(
          L(
            `Secara teknis kerjaan kamu cepat beres, tapi ada beberapa divisi bilang gaya komunikasimu agak ketus. Di kantor ini kerja sama sama pentingnya dengan skill teknis.`,
            `Technically you close tickets fast, but a couple departments mentioned you come across curt. Collaboration matters as much as technical skill here.`,
            `技術面は速いのですが、対応が少し冷たいという声が数部署から届いています。連携も同じくらい大切です。`,
            `技术上你结单确实快，但有几个部门反映你沟通语气偏冲。在这里协作和专业能力同样重要。`,
          ),
        );
      }
      if (st.trust >= 78) {
        return i18n.loc(
          L(
            `Pagi. Kerja kamu belakangan ini rapi dan nggak banyak komplain dari lantai (${st.trust}%). Kalau ada proyek infrastruktur baru, saya pertimbangkan kamu dulu.`,
            `Morning. Your recent work has been solid with zero floor complaints (${st.trust}%). You’re first in line for the next infrastructure rollout.`,
            `おはよう。最近の対応は安定していて苦情もないよ（信頼度 ${st.trust}%）。次の案件も任せられそうだ。`,
            `早。最近工单很稳，楼层几乎没投诉（信任度 ${st.trust}%）。下个架构项目我优先考虑你。`,
          ),
        );
      }
      return i18n.loc(npc.greeting);
    }

    if (p === 'senior_mentor') {
      if (lowAttitude && highCompetence) {
        return i18n.loc(
          L(
            `Bro, skill lu udah oke kok, tapi santai dikit sama user. Tadi anak Finance agak sebel tuh lu jawab singkat banget.`,
            `Man, your troubleshooting is solid, just ease up with users. Finance folks felt brushed off earlier.`,
            `技術はいいんだけど、ユーザー対応はもう少し柔らかくいこう。さっき経理が少し気にしてたよ。`,
            `技术挺稳的，不过对用户稍微耐心点。刚才财务那边觉得你回得太冲了。`,
          ),
        );
      }
      if (st.trust >= 75) {
        return i18n.loc(
          L(
            `Yo, makin cekatan aja lu. Kalau ketemu kasus server aneh atau mau bahas jalur karier, ngobrol aja.`,
            `Hey, you’re getting sharp out there. Hit me up if a weird server case pops up or you want to talk tracks.`,
            `動きがどんどん良くなってるな。変なサーバー障害やキャリアの相談があればいつでも声かけて。`,
            `越来越熟练了啊。遇到棘手的服务器问题或者想聊发展方向，随时找我。`,
          ),
        );
      }
      return i18n.loc(npc.greeting);
    }

    if (p === 'grumpy_toxic') {
      if (st.trust >= 72) {
        return i18n.loc(
          L(
            `Eh, lu lagi yang jaga? Bagus lah, daripada yang kemarin-kemarin lama bener responnya.`,
            `Oh, you’re on shift? Good—at least you actually fix things instead of stalling.`,
            `おっ、君が担当か。ちゃんと直してくれるからまだマシだな。`,
            `哦，今天你值班？行吧，至少你干活比之前靠谱点。`,
          ),
        );
      }
      if (st.trust < 42 || lowAttitude) {
        return i18n.loc(
          L(
            `Ngapain ke sini? Kalau cuma mau jawab ketus lagi, mending panggil Mas Arif aja sekalian.`,
            `What now? If you’re just gonna give me attitude again, send Mas Arif instead.`,
            `何の用だ？またそっけない態度なら最初からアリフさんを呼んでくれ。`,
            `干嘛来了？要是还像上次那样甩脸色，干脆直接叫 Arif 来。`,
          ),
        );
      }
      return i18n.loc(npc.greeting);
    }

    if (p === 'brown_noser') {
      if (st.trust < 42 || reputation < 35) {
        return i18n.loc(
          L(
            `Psst... denger-denger nama lu sempet disebut pas meeting tadi pagi. Hati-hati aja, Bu Maya lagi ketat minggu ini.`,
            `Psst... heard your name come up in the morning sync. Watch out, Maya’s keeping a close eye this week.`,
            `ちょっと…今朝の会議で君の名前が出てたよ。今週マヤさん厳しいから気をつけて。`,
            `喂……听说早会上提到你了，这周 Maya 盯得紧，自己注意点啊。`,
          ),
        );
      }
      if (st.trust >= 72) {
        return i18n.loc(
          L(
            `Eh bro! Lagi naik daun nih di mata Bu Maya. Nanti kalau proyek baru turun, ajak-ajak tim kita ya.`,
            `Hey! Word is Maya’s really happy with your work. Loop us in when the next big project drops, yeah?`,
            `おお、最近マヤさんの評価高いらしいじゃん！次の案件よろしくね。`,
            `哟，最近在 Maya 面前挺受器重啊！下回有大项目记得带带我们。`,
          ),
        );
      }
      return i18n.loc(npc.greeting);
    }

    if (p === 'shirker') {
      if (st.trust < 45) {
        return i18n.loc(
          L(
            `Eh aku nggak ngapa-ngapain ya, beneran. Jangan salahin aku kalau sistemnya error lagi.`,
            `Look, I didn’t touch anything, seriously. Don’t pin it on me if it breaks again.`,
            `本当に何も触ってないからね。また壊れても私のせいにしないでよ。`,
            `我可真什么都没动啊，再出问题别赖我头上。`,
          ),
        );
      }
      return i18n.loc(npc.greeting);
    }

    if (p === 'rushed_impatient') {
      if (st.trust >= 75) {
        return i18n.loc(
          L(
            `Syukurlah kamu yang datang. Kalau kamu yang pegang biasanya beres sebelum deadline.`,
            `Thank goodness it’s you. Usually gets sorted before my deadline when you’re on it.`,
            `あなたが来てくれて助かった。君なら締切前に直してくれるから安心だよ。`,
            `太好了是你过来，交给你处理一般都能赶在截止前搞定。`,
          ),
        );
      }
      if (st.trust < 42 || reputation < 35) {
        return i18n.loc(
          L(
            `Mas, tolong kali ini beneran cepet ya. Kemarin sempat ketahan lama banget.`,
            `Please make this quick this time. Last ticket dragged on way too long.`,
            `今回は本当に急いでくださいね。前回かなり待たされたので。`,
            `这次麻烦快点啊，上次拖太久了。`,
          ),
        );
      }
      return i18n.loc(npc.greeting);
    }

    if (p === 'non_technical') {
      if (st.trust >= 72) {
        return i18n.loc(
          L(
            `Eh Mas, untung kamu yang datang. Kamu jelasinnya gampang dimengerti, nggak bikin bingung.`,
            `Oh good, it’s you. You actually explain things without making my head spin.`,
            `あ、あなたでよかった。いつも分かりやすく説明してくれるから助かります。`,
            `哦是你呀，你讲得通俗易懂，不会把人绕晕。`,
          ),
        );
      }
      if (lowAttitude) {
        return i18n.loc(
          L(
            `Eh... maaf ganggu, Mas. Saya agak sungkan nanya, takut salah ngomong istilah komputernya.`,
            `Um... sorry to bother you. I’m kinda hesitant to ask, I always get the tech words wrong.`,
            `あの…すみません、専門用語が分からなくて聞きづらくて…。`,
            `呃……不好意思打扰，我不太懂电脑术语，有点不敢问。`,
          ),
        );
      }
      return i18n.loc(npc.greeting);
    }

    if (lowAttitude && highCompetence) {
      return i18n.loc(
        L(
          `Halo... oh, anak IT. Iya makasih kemarin udah beres, meski agak kaget aja jawabannya singkat banget.`,
          `Oh... hey. Thanks for fixing that earlier—caught me off guard how brief you were, though.`,
          `あ、どうも。先日は直してくれてありがとう…ちょっとそっけなかったけどね。`,
          `哦……谢谢上次修好了，就是感觉你说话挺冷淡的。`,
        ),
      );
    }

    return i18n.loc(npc.greeting);
  }

  /**
   * Vague initial symptom line for non-technical users before the player asks patiently.
   */
  getVagueNonTechSymptom(ticket: Ticket): string {
    const titleLower = i18n.loc(ticket.title);
    return i18n.loc(
      L(
        `Komputernya error aja, Mas. Tadi padahal nggak saya apa-apain, tau-tau "${titleLower}" nggak jalan. Saya nggak ngerti istilah-istilahnya, coba ditanya pelan-pelan ya.`,
        `It just errored out, honestly. I didn’t touch anything—suddenly "${titleLower}" stopped working. I don’t know the tech terms, just ask me simple questions.`,
        `なんか急にエラーになって…何もしてないのに「${titleLower}」が動かなくなったんです。専門用語は分からないので優しく聞いてください。`,
        `电脑就是突然报错了，我也没乱点什么，突然“${titleLower}”就用不了了。我不懂专业词，你慢慢问吧。`,
      ),
    );
  }

  /**
   * Spontaneous office gossip / breakroom chatter reflecting floor mood, reputation, and attitude.
   * Deliberately mixes normal office life (unrelated to player) with organic reactions when warranted.
   */
  getOfficeGossipLine(
    npcId: string,
    reputation: number,
    warnings: number,
    isLunchBreak: boolean,
    dayNumber: number,
  ): string {
    const p = getNpcPersonality(npcId);
    const seed = (npcId.length * 7 + dayNumber * 3 + (isLunchBreak ? 1 : 0)) % 4;

    if (isLunchBreak) {
      const lunchPool: LocalizedText[] = [
        L(
          'Makan siang di luar atau nitip ojol nih? Kantin bawah lagi penuh banget katanya.',
          'Heading out for lunch or ordering delivery? Heard the downstairs canteen is packed.',
          'お昼外行く？下の食堂めちゃくちゃ混んでるらしいよ。',
          '中午出去吃还是点外卖？听说楼下食堂挤爆了。',
        ),
        L(
          'Tadi Pak Budi sama tim Marketing debat soal revisi klien hampir sejam di Ruang Meeting.',
          'Pak Budi and Marketing argued over client revisions for almost an hour in the Meeting Room.',
          'さっきブディさん達、会議室で1時間くらいクライアント修正の件で揉めてたよ。',
          '刚才 Budi 和市场部在会议室为客户改稿吵了快一小时。',
        ),
        L(
          'Kopi sachet di pantry sisa dua. Kalau nggak cepat diambil, habis sama anak HRD.',
          'Only two coffee packets left in the pantry. HRD is gonna wipe them out if you wait.',
          'パントリーのコーヒーあと2袋だよ。急がないとHRDに全部取られる。',
          '茶水间速溶咖啡只剩两包了，再不去就被人事部拿光了。',
        ),
        L(
          'Akhir bulan gini jam dua siang biasanya udah pada ngantuk semua satu lantai.',
          'Near month-end, half the floor hits a wall right around 2 PM.',
          '月末の午後2時ってフロア全体が一気に眠くなるよね。',
          '一到月底，下午两点全楼层都在犯困。',
        ),
      ];
      return i18n.loc(lunchPool[seed]);
    }

    // Organic reputation / attitude rumors (only when notable, not every NPC)
    if (warnings >= 2 && (p === 'brown_noser' || p === 'grumpy_toxic' || seed === 0)) {
      return i18n.loc(
        L(
          'Denger-denger udah ada beberapa catatan evaluasi dari Bu Maya ya? Rapiin aja tiket selanjutnya, biasanya kalau udah tenang orang kantor juga lupa.',
          'Heard Maya logged a couple of warnings? Just nail the next few tickets cleanly—office talk blows over once things run smooth.',
          'マヤさんから何度か注意あったって聞いたよ？次の案件を綺麗に片付ければすぐ収まるよ。',
          '听说 Maya 给你记了两次警告？把接下来几单稳稳做完，办公室风向很快就会转好。',
        ),
      );
    }

    if (this.attitudeScore < 40 && reputation >= 65 && (p === 'brown_noser' || seed === 1)) {
      return i18n.loc(
        L(
          'Anak-anak lantai sih ngakuin kerjaan lu cepet beres, cuma katanya kalau ditanya agak ketus. Santai aja dikit lah sama user.',
          'Floor staff admit you fix stuff fast, just say you come off a bit sharp when asked. Soften the tone a little and you’re golden.',
          '対応が速いのはみんな認めてるけど、ちょっと言い方がきついって噂されてるよ。',
          '大家其实都承认你修得快，就是觉得你说话有点冲。稍微客气点口碑会好很多。',
        ),
      );
    }

    if (reputation >= 85 && this.attitudeScore >= 65 && seed === 2) {
      return i18n.loc(
        L(
          'Eh, Bu Rina tadi muji-muji kamu lho di pantry. Katanya baru kali ini anak IT sabar jelasin tanpa bikin pusing.',
          'Hey, Bu Rina was actually praising you in the pantry—said it’s rare to get IT who explains things without being condescending.',
          'さっきリナさんがパントリーで君のこと褒めてたよ。分かりやすく対応してくれるって。',
          '对了，刚才 Rina 在茶水间夸你来着，说难得遇到这么有耐心讲清楚问题的 IT。',
        ),
      );
    }

    // Normal non-player office life chatter
    const floorGossip: LocalizedText[] = [
      L(
        'Printer dekat koridor itu kayaknya memang sudah minta diganti deh, seminggu tiga kali macet.',
        'That corridor printer is begging for retirement—jammed three times this week.',
        '廊下のプリンター、もう買い替え時じゃない？今週3回も詰まってるよ。',
        '走廊那台打印机早该换了，这周卡了三次纸。',
      ),
      L(
        'Katanya minggu depan ada audit internal Finance. Siap-siap aja tiket dari ruangan sebelah bakal ramai.',
        'Word is Finance has an internal audit next week. Brace for a wave of tickets from next door.',
        '来週経理の内部監査らしいよ。隣からの問い合わせが増えそうだね。',
        '听说下周财务有内审，隔壁的报修单估计要爆。',
      ),
      L(
        'Mas Rizky tadi pagi ngaku ke Pak Budi laporannya ketahan gara-gara IT, padahal dia baru buka laptop jam sembilan.',
        'Rizky told Pak Budi his report was held up by IT, even though he didn’t open his laptop till nine.',
        'リズキさん、IT待ちで遅れてるって言ってたけど9時までPC開いてなかったよ。',
        'Rizky 刚才跟 Budi 说报告卡在 IT 这边，其实他九点才开电脑。',
      ),
      L(
        'AC Ruang Meeting kadang dingin banget, kadang nggak berasa. Pak Wahyu kemarin udah sempat cek juga.',
        'Meeting Room AC is either an icebox or a sauna. Pak Wahyu came by to look at it yesterday.',
        '会議室のエアコン、極寒か蒸し暑いか両極端なんだよね。昨日ワヒュさんも見てたよ。',
        '会议室空调要么冷死要么没风，昨天 Wahyu 刚来看过。',
      ),
    ];
    return i18n.loc(floorGossip[seed]);
  }

  dispose(): void {
    this.unsubAutoSave?.();
  }
}
