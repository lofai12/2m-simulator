import type { LocalizedText } from './types';

export type WorkdayArchetypeId =
  | 'busy_day'
  | 'quiet_day'
  | 'sudden_outage'
  | 'project_maintenance';

export interface WorkdayArchetypeConfig {
  id: WorkdayArchetypeId;
  name: LocalizedText;
  vibeTag: LocalizedText;
  hint: LocalizedText;
  /** Ticket volume range [min, max] for normal shift */
  minTickets: number;
  maxTickets: number;
  /** Multiplier on ticket inter-arrival intervals (<1 = faster, >1 = calmer) */
  intervalScale: number;
  /** Chance of a 2-ticket mini-burst */
  burstChance: number;
  /** Max organic ticketless urgent incidents during shift */
  maxUrgentIncidents: number;
  /** First urgent incident earliest window (seconds of active play) */
  firstIncidentMinSec: number;
  /** Chance that Server Room Overheat disaster occurs during shift */
  overheatChance: number;
  /** Chance that End-of-Day Overtime Crisis occurs */
  overtimeCrisisChance: number;
  /** Probability of a mid-day supervisor check-in */
  checkInChance: number;
  /** Extra REP bonus when submitting a clean end-of-day report on this archetype */
  reportBonusRep: number;
  /** Ambient NPC chatter snippets reflecting today's office atmosphere */
  npcChatter: LocalizedText[];
}

export interface SupervisorCheckIn {
  id: string;
  speakerId: 'maya' | 'mas_arif';
  speakerName: 'Maya' | 'Mas Arif';
  speakerRole: LocalizedText;
  triggerMinute: number;
  status: 'scheduled' | 'active' | 'completed';
  title: LocalizedText;
  message: LocalizedText;
  advice: LocalizedText;
  replyLabel: LocalizedText;
  repReward: number;
}

export interface DailyReportRecord {
  dayNumber: number;
  archetypeId: WorkdayArchetypeId;
  submittedAt: string;
  ticketsClosed: number;
  ticketsOpen: number;
  incidentsHandled: number;
  cyberResolved: number;
  statusSummaryId: string;
  statusSummaryText: string;
  handoverNote: string;
  bonusRep: number;
}

export const WORKDAY_ARCHETYPES: Record<WorkdayArchetypeId, WorkdayArchetypeConfig> = {
  busy_day: {
    id: 'busy_day',
    name: {
      id: 'Hari Sibuk',
      en: 'Busy Day',
      ja: '多忙な営業日',
      zh: '繁忙工作日',
    },
    vibeTag: {
      id: 'Antrean Padat',
      en: 'High Volume',
      ja: '混雑予想',
      zh: '工单密集',
    },
    hint: {
      id: 'Banyak divisi sedang kejar target — tiket masuk lebih sering hari ini.',
      en: 'Multiple departments are on tight deadlines — expect a steady stream of tickets today.',
      ja: '各部署が締切前でバタバタしています。本日はチケット件数が多めになりそうです。',
      zh: '多个部门正在赶进度，今天预计会有较多工单陆续到来。',
    },
    minTickets: 15,
    maxTickets: 18,
    intervalScale: 0.78,
    burstChance: 0.34,
    maxUrgentIncidents: 2,
    firstIncidentMinSec: 120,
    overheatChance: 0.45,
    overtimeCrisisChance: 0.65,
    checkInChance: 0.85,
    reportBonusRep: 12,
    npcChatter: [
      {
        id: 'Gila, dari jam delapan udah pada panik semua. Finance katanya closing maju hari ini.',
        en: 'Man, everyone’s been frantic since 8 AM. Heard Finance closing got moved up.',
        ja: '朝からみんなバタバタだね。経理の締めが前倒しになったらしいよ。',
        zh: '从八点开始大家就忙疯了，听说财务结账提前了。',
      },
      {
        id: 'AC lorong kok dingin banget ya, tapi di pojok Marketing malah gerah.',
        en: 'Hallway AC is freezing, yet somehow the Marketing corner is still stuffy.',
        ja: '廊下のエアコン寒すぎない？マーケ側は暑いのに。',
        zh: '走廊空调冷死了，市场部那边倒闷得要命。',
      },
      {
        id: 'Printer tengah bunyi aneh lagi tadi. Nggak tahu siapa yang naruh kertas lecek di tray.',
        en: 'Shared printer made a weird grinding noise again. Someone definitely loaded crumpled paper.',
        ja: '共用プリンターまた変な音してたよ。誰か折れた紙入れたな。',
        zh: '公共打印机刚才又咯吱响，肯定有人放了皱纸进去。',
      },
    ],
  },
  quiet_day: {
    id: 'quiet_day',
    name: {
      id: 'Hari Tenang',
      en: 'Quiet Day',
      ja: '穏やかな日',
      zh: '平静工作日',
    },
    vibeTag: {
      id: 'Ritme Santai',
      en: 'Calm Pace',
      ja: '落ち着いた流れ',
      zh: '节奏舒缓',
    },
    hint: {
      id: 'Hari ini relatif sepi. Enak buat beresin tiket pelan-pelan atau cek log server.',
      en: 'Pretty quiet floor today. Good window to clear backlog or check server logs.',
      ja: '今日は落ち着いた一日です。ログ整理や巡回に良さそうです。',
      zh: '今天楼层比较安静，适合慢慢清工单或顺手查下服务器日志。',
    },
    minTickets: 7,
    maxTickets: 10,
    intervalScale: 1.45,
    burstChance: 0.06,
    maxUrgentIncidents: 1,
    firstIncidentMinSec: 210,
    overheatChance: 0.15,
    overtimeCrisisChance: 0.12,
    checkInChance: 0.45,
    reportBonusRep: 8,
    npcChatter: [
      {
        id: 'Tumben sepi banget hari ini. Jangan-jangan sore nanti malah ada yang jebol.',
        en: 'Weirdly quiet today. Watch something break right at 4:45 PM.',
        ja: '今日は珍しく静かだね。夕方ギリギリに何か起きなきゃいいけど。',
        zh: '今天难得这么清静，别临下班突然出幺蛾子就行。',
      },
      {
        id: 'Siang ini pada mau pesan apa? Kemarin ayam geprek depan antreannya parah.',
        en: 'What’s everyone ordering for lunch? The place across the street was packed yesterday.',
        ja: '今日のお昼どうする？向かいの店、昨日すごい行列だったよ。',
        zh: '中午打算点啥？对面那家昨天排老长队了。',
      },
      {
        id: 'Kopi di pantry habis lagi, tinggal teh celup sama gula sachet.',
        en: 'Pantry coffee’s out again. Only tea bags and sugar packets left.',
        ja: 'パントリーのコーヒーまた切れてる。ティーバッグだけ残ってた。',
        zh: '茶水间咖啡又没了，只剩茶包和糖包。',
      },
    ],
  },
  sudden_outage: {
    id: 'sudden_outage',
    name: {
      id: 'Gangguan Mendadak',
      en: 'Sudden Outage Day',
      ja: '突発障害警戒日',
      zh: '突发故障日',
    },
    vibeTag: {
      id: 'Siaga Insiden',
      en: 'Alert Watch',
      ja: '障害警戒',
      zh: '告警警戒',
    },
    hint: {
      id: 'Tadi pagi switch sempat kedip. Siap-siap kalau ada gangguan mendadak di lantai.',
      en: 'Switch flickered earlier this morning. Expect sudden hiccups on the floor.',
      ja: '今朝スイッチが一瞬不安定でした。突発障害に注意してください。',
      zh: '今早交换机闪断过一次，随时留意楼层突发故障。',
    },
    minTickets: 11,
    maxTickets: 14,
    intervalScale: 1.0,
    burstChance: 0.24,
    maxUrgentIncidents: 3,
    firstIncidentMinSec: 90,
    overheatChance: 0.82,
    overtimeCrisisChance: 0.52,
    checkInChance: 0.88,
    reportBonusRep: 14,
    npcChatter: [
      {
        id: 'Tadi Wi-Fi sempat putus sebentar ya? Kirain HP gua doang yang error.',
        en: 'Did the Wi-Fi just drop for a second? Thought it was just my phone.',
        ja: 'さっきWi-Fi一瞬切れた？自分のスマホだけかと思った。',
        zh: '刚才 Wi-Fi 是不是断了一下？我还以为就我手机抽风。',
      },
      {
        id: 'Kalau internet mati lagi pas meeting klien, Pak Budi bakal ngamuk sih.',
        en: 'If the network drops during the client call, Pak Budi is gonna lose it.',
        ja: 'クライアント会議中にネット落ちたらブディさん絶対怒るよ。',
        zh: '要是客户开会时再断网，Budi 肯定要发火。',
      },
    ],
  },
  project_maintenance: {
    id: 'project_maintenance',
    name: {
      id: 'Hari Proyek & Maintenance',
      en: 'Project & Maintenance Day',
      ja: '保守・プロジェクト日',
      zh: '项目与维护日',
    },
    vibeTag: {
      id: 'Proyek & Audit',
      en: 'Maintenance',
      ja: '保守点検',
      zh: '维护巡检',
    },
    hint: {
      id: 'Ada jadwal maintenance & audit rutin. Pastikan dokumentasi dan laporan akhir shift rapi.',
      en: 'Routine maintenance & audit scheduled. Keep documentation and shift logs clean.',
      ja: '本日は定期保守と監査の予定です。記録と日報を丁寧にまとめてください。',
      zh: '今天有例行维护和审计，注意保持工单记录和交接日报清晰。',
    },
    minTickets: 10,
    maxTickets: 13,
    intervalScale: 1.15,
    burstChance: 0.14,
    maxUrgentIncidents: 1,
    firstIncidentMinSec: 165,
    overheatChance: 0.32,
    overtimeCrisisChance: 0.22,
    checkInChance: 0.9,
    reportBonusRep: 14,
    npcChatter: [
      {
        id: 'Katanya hari ini ada audit PC ya? Jangan di-restart dulu ya, file Excel belum gua save.',
        en: 'Heard there’s a PC audit today? Just don’t reboot mine without asking, got unsaved sheets.',
        ja: '今日PC監査だっけ？Excel保存してないから勝手に再起動しないでね。',
        zh: '听说今天要巡检电脑？别直接给我重启啊，表格还没保存呢。',
      },
      {
        id: 'Ruang server tadi bunyinya kenceng banget pas gua lewat koridor.',
        en: 'Server room fans sounded loud as heck when I walked past the hallway.',
        ja: 'さっき廊下通ったらサーバー室のファンすごい音してたよ。',
        zh: '刚才路过走廊听见机房风扇声音特别大。',
      },
    ],
  },
};

const ARCHETYPE_IDS: WorkdayArchetypeId[] = [
  'busy_day',
  'quiet_day',
  'sudden_outage',
  'project_maintenance',
];

function buildSupervisorCheckIn(
  archetype: WorkdayArchetypeId,
  dayNumber: number,
): SupervisorCheckIn {
  const triggerMinute =
    Math.random() < 0.55
      ? 10 * 60 + 15 + Math.floor(Math.random() * 55) // 10:15 - 11:10
      : 14 * 60 + 10 + Math.floor(Math.random() * 65); // 14:10 - 15:15

  if (archetype === 'project_maintenance') {
    return {
      id: `chk-d${dayNumber}-maint`,
      speakerId: 'mas_arif',
      speakerName: 'Mas Arif',
      speakerRole: {
        id: 'Senior IT Support • Koordinasi Maintenance',
        en: 'Senior IT Support • Maintenance Sync',
        ja: 'シニアITサポート・保守連携',
        zh: '高级IT支持 • 维护同步',
      },
      triggerMinute,
      status: 'scheduled',
      title: {
        id: 'Koordinasi Singkat Maintenance & Audit IT',
        en: 'Quick Maintenance & IT Audit Sync',
        ja: '保守点検・IT監査のミニ打ち合わせ',
        zh: '系统维护与IT审计简短同步',
      },
      message: {
        id: 'Hei, mumpung ada jeda — hari ini kita ada agenda maintenance & audit. Coba cek juga kondisi endpoint/SIEM di NusaOS dan pastikan Laporan Harian terisi rapi sebelum pulang ya.',
        en: 'Hey, quick sync — since today is Maintenance Day, take a moment to check NusaOS Endpoint/SIEM health and log a clean Daily Report before clocking out.',
        ja: 'ちょっと共有だよ。今日は保守点検日だから、NusaOSのエンドポイントとSIEMの状態も確認して、退勤前に日報をきれいにまとめておこう。',
        zh: '嗨，简短同步一下——今天是维护日，有空记得在 NusaOS 里巡检一下终端和 SIEM 状态，下班前把每日报告写清楚。',
      },
      advice: {
        id: 'Tips Mas Arif: Gunakan aplikasi Hardware Monitor, NetOps, dan File Explorer di NusaOS untuk mengecek konfigurasi sebelum ke lapangan.',
        en: 'Mas Arif’s Tip: Use Hardware Monitor, NetOps, and File Explorer in NusaOS to review configs before heading out.',
        ja: 'アリフ先輩のヒント：現場へ行く前にNusaOSのハードウェア監視やNetOpsで状態を確認すると確実だよ。',
        zh: 'Arif前辈提示：去现场前先用 NusaOS 的硬件监控和 NetOps 查看状态会更高效。',
      },
      replyLabel: {
        id: 'Siap Mas Arif, saya catat untuk audit & laporan harian (+5 REP)',
        en: 'Got it Mas Arif, noted for audit & daily report (+5 REP)',
        ja: '了解ですアリフ先輩！保守と日報に反映します (+5 REP)',
        zh: '收到 Arif 前辈，我会做好巡检与日报 (+5 REP)',
      },
      repReward: 5,
    };
  }

  if (archetype === 'sudden_outage') {
    return {
      id: `chk-d${dayNumber}-outage`,
      speakerId: 'maya',
      speakerName: 'Maya',
      speakerRole: {
        id: 'Supervisor Operasional • Arahan Siaga',
        en: 'Operations Supervisor • Alert Direction',
        ja: '運用スーパーバイザー・警戒指示',
        zh: '运营主管 • 应急指示',
      },
      triggerMinute,
      status: 'scheduled',
      title: {
        id: 'Arahan Supervisor: Siaga Gangguan Mendadak',
        en: 'Supervisor Check-in: Sudden Outage Readiness',
        ja: '上司からの連絡：突発障害への備え',
        zh: '主管同步：突发故障应急提醒',
      },
      message: {
        id: 'Halo, saya cuma mau cek kondisi lapangan. Hari ini infrastruktur agak sensitif — jika ada insiden mendadak di HP kerja atau alarm Ruang Server, utamakan stabilitas layanan lalu laporkan di Laporan Harian.',
        en: 'Hi, just checking in. Infrastructure sensors look sensitive today — if an urgent incident or Server Room alarm pops up, prioritize service stability and summarize it in your Daily Report.',
        ja: '様子を見に来ました。今日はインフラが少し不安定です。緊急通知やサーバー室アラームが出たら復旧を最優先し、日報にも記録してください。',
        zh: '你好，过来确认一下进展。今天基础设施有些波动，如果工作手机收到紧急告警或机房报警，请优先恢复业务并在日报里记录。',
      },
      advice: {
        id: 'Arahan Maya: Jangan panik jika dua hal muncul bersamaan — tangani insiden kritis dulu, lalu lanjutkan tiket reguler dengan tenang.',
        en: 'Maya’s Direction: Stay calm if alerts overlap — stabilize critical incidents first, then resume regular tickets steadily.',
        ja: 'マヤ部長の指示：アラートが重なっても焦らず、重大インシデントを先に安定させてから通常チケットへ戻りましょう。',
        zh: 'Maya主管指示：即使多个告警同时出现也不要慌，先稳住核心故障，再按节奏处理常规工单。',
      },
      replyLabel: {
        id: 'Baik Bu Maya, tim IT siap siaga penuh (+5 REP)',
        en: 'Understood Maya, IT is on standby (+5 REP)',
        ja: '承知しましたマヤ部長、万全の態勢で対応します (+5 REP)',
        zh: '明白 Maya 主管，IT 团队随时待命 (+5 REP)',
      },
      repReward: 5,
    };
  }

  if (archetype === 'busy_day') {
    return {
      id: `chk-d${dayNumber}-busy`,
      speakerId: 'maya',
      speakerName: 'Maya',
      speakerRole: {
        id: 'Supervisor Operasional • Evaluasi Beban Kerja',
        en: 'Operations Supervisor • Workload Sync',
        ja: '運用スーパーバイザー・業務進捗確認',
        zh: '运营主管 • 工作量同步',
      },
      triggerMinute,
      status: 'scheduled',
      title: {
        id: 'Check-in Singkat Maya: Ritme Antrean Hari Sibuk',
        en: 'Maya Quick Check-in: Busy Day Pacing',
        ja: 'マヤ部長のミニ確認：混雑日のペース配分',
        zh: 'Maya 简短同步：繁忙日节奏把控',
      },
      message: {
        id: 'Antrean hari ini cukup ramai ya! Ingat, kerjakan satu per satu dengan teliti — kualitas diagnosa dan komunikasi ke user jauh lebih penting daripada terburu-buru lalu salah SOP.',
        en: 'The queue is quite lively today! Remember to pace yourself one ticket at a time — accurate diagnosis and clear user communication beat rushing into SOP mistakes.',
        ja: '今日はチケットが多いですね！焦ってSOPミスをするより、一件ずつ丁寧に診断してユーザーへ連絡する方がずっと大事ですよ。',
        zh: '今天工单量确实不小！记住按节奏逐一排查——准确诊断和清晰沟通远比匆忙出错更重要。',
      },
      advice: {
        id: 'Arahan Maya: Jangan lupa istirahat sebentar di Pantry saat jam 12:00 supaya fokus tetap terjaga sampai sore.',
        en: 'Maya’s Direction: Take a breather at the Pantry around 12:00 so you stay sharp through the afternoon.',
        ja: 'マヤ部長のアドバイス：12:00になったらパントリーで一息入れて、午後も集中力を保ちましょう。',
        zh: 'Maya主管建议：12:00 午休时记得去茶水间喘口气，下午才能保持专注。',
      },
      replyLabel: {
        id: 'Terima kasih Bu Maya, saya jaga ritme & SOP (+5 REP)',
        en: 'Thanks Maya, keeping steady pace & SOP (+5 REP)',
        ja: 'ありがとうございますマヤ部長、丁寧に進めます (+5 REP)',
        zh: '谢谢 Maya 主管，我会稳住节奏严守SOP (+5 REP)',
      },
      repReward: 5,
    };
  }

  // quiet_day
  return {
    id: `chk-d${dayNumber}-quiet`,
    speakerId: 'mas_arif',
    speakerName: 'Mas Arif',
    speakerRole: {
      id: 'Senior IT Support • Bimbingan Santai',
      en: 'Senior IT Support • Casual Check-in',
      ja: 'シニアITサポート・気軽な声かけ',
      zh: '高级IT支持 • 轻松交流',
    },
    triggerMinute,
    status: 'scheduled',
    title: {
      id: 'Obrolan Santai Mas Arif: Hari Tenang di Kantor',
      en: 'Mas Arif Check-in: Calm Day Routine',
      ja: 'アリフ先輩の声かけ：穏やかな日の過ごし方',
      zh: 'Arif 前辈同步：平静工作日的日常节奏',
    },
    message: {
      id: 'Hari ini antrean lumayan santai nih. Manfaatkan buat keliling kenalan sama staf, eksplor aplikasi Blue Team di NusaOS, atau bikin kopi di pantry. Tetap isi Laporan Harian sebelum pulang ya!',
      en: 'Queue is nice and relaxed today. Good chance to walk the floor, explore the Blue Team tools in NusaOS, or grab a coffee in the pantry. Just submit your Daily Report before heading home!',
      ja: '今日は落ち着いたペースだね。フロアを回って社員と話したり、NusaOSのBlue Teamツールを触ったり、パントリーでコーヒーを飲むのもいいよ。帰る前の日報だけ忘れずに！',
      zh: '今天工单节奏挺轻松的。正好可以逛逛办公室、体验一下 NusaOS 里的蓝队安全工具，或者去茶水间喝杯咖啡。下班前记得提交日报就行！',
    },
    advice: {
      id: 'Tips Mas Arif: Hari tenang adalah momen terbaik buat meningkatkan skill keamanan siber di SIEM & Endpoint Security.',
      en: 'Mas Arif’s Tip: Quiet days are the best time to build cybersecurity XP in SIEM & Endpoint Security.',
      ja: 'アリフ先輩のヒント：穏やかな日はSIEMやエンドポイント保護でセキュリティ経験を積む絶好の機会だよ。',
      zh: 'Arif前辈提示：平静的工作日正适合在 SIEM 和终端安全里积累安全经验。',
    },
    replyLabel: {
      id: 'Siap Mas Arif, asyik banget ritmenya (+5 REP)',
      en: 'Sounds great Mas Arif, appreciate it (+5 REP)',
      ja: '了解ですアリフ先輩、助かります！ (+5 REP)',
      zh: '好的 Arif 前辈，这节奏太舒服了 (+5 REP)',
    },
    repReward: 5,
  };
}

export class DailyRoutineSystem {
  public dayNumber = 1;
  public archetype: WorkdayArchetypeConfig = WORKDAY_ARCHETYPES.busy_day;
  public workstationBooted = false;
  public briefingCompleted = false;
  public lunchBreakTaken = false;
  public coffeeCountToday = 0;
  public focusEnergy = 85; // 0..100 soft flavor metric refreshed at Pantry
  public checkIn: SupervisorCheckIn | null = null;
  public dailyReportSubmitted = false;
  public reportHistory: DailyReportRecord[] = [];
  public wrapUpNotified = false;
  public shouldRunOverheatToday = true;
  public shouldRunOvertimeToday = true;

  private lastArchetypeId: WorkdayArchetypeId | null = null;

  constructor() {
    this.startDay(1);
  }

  startDay(dayNumber: number): WorkdayArchetypeConfig {
    this.dayNumber = dayNumber;
    this.workstationBooted = false;
    this.briefingCompleted = false;
    this.lunchBreakTaken = false;
    this.coffeeCountToday = 0;
    this.focusEnergy = 86;
    this.dailyReportSubmitted = false;
    this.wrapUpNotified = false;

    // Pick a varied workday archetype without repeating the previous day
    const pool = ARCHETYPE_IDS.filter((id) => id !== this.lastArchetypeId);
    const chosenId = pool[Math.floor(Math.random() * pool.length)];
    this.lastArchetypeId = chosenId;
    this.archetype = WORKDAY_ARCHETYPES[chosenId];

    this.shouldRunOverheatToday = Math.random() < this.archetype.overheatChance;
    this.shouldRunOvertimeToday = Math.random() < this.archetype.overtimeCrisisChance;

    if (Math.random() < this.archetype.checkInChance) {
      this.checkIn = buildSupervisorCheckIn(chosenId, dayNumber);
    } else {
      this.checkIn = null;
    }

    return this.archetype;
  }

  markWorkstationBooted(): boolean {
    if (this.workstationBooted) return false;
    this.workstationBooted = true;
    return true;
  }

  markBriefingCompleted(): void {
    this.briefingCompleted = true;
  }

  takeCoffeeBreak(): { firstTime: boolean; focusEnergy: number; repBonus: number } {
    this.coffeeCountToday += 1;
    const firstTime = this.coffeeCountToday === 1;
    this.focusEnergy = Math.min(100, this.focusEnergy + 12);
    return {
      firstTime,
      focusEnergy: this.focusEnergy,
      repBonus: firstTime ? 2 : 0,
    };
  }

  takeLunchBreak(): { firstTime: boolean; focusEnergy: number; repBonus: number } {
    const firstTime = !this.lunchBreakTaken;
    this.lunchBreakTaken = true;
    this.focusEnergy = 100;
    return {
      firstTime,
      focusEnergy: this.focusEnergy,
      repBonus: firstTime ? 4 : 0,
    };
  }

  update(
    currentMinute: number,
    officeOpen: boolean,
  ): {
    checkInTriggered: SupervisorCheckIn | null;
    wrapUpWindowOpened: boolean;
  } {
    let checkInTriggered: SupervisorCheckIn | null = null;
    let wrapUpWindowOpened = false;

    // Slowly drift focus energy down slightly over the workday (never punishing, purely immersive)
    if (officeOpen && this.focusEnergy > 55) {
      this.focusEnergy = Math.max(55, this.focusEnergy - 0.00025);
    }

    if (
      officeOpen &&
      this.checkIn &&
      this.checkIn.status === 'scheduled' &&
      currentMinute >= this.checkIn.triggerMinute
    ) {
      this.checkIn.status = 'active';
      checkInTriggered = this.checkIn;
    }

    if (!this.wrapUpNotified && !this.dailyReportSubmitted && currentMinute >= 16 * 60 + 45) {
      this.wrapUpNotified = true;
      wrapUpWindowOpened = true;
    }

    return { checkInTriggered, wrapUpWindowOpened };
  }

  completeCheckIn(): { ok: boolean; repReward: number; speakerName: string } {
    if (!this.checkIn || this.checkIn.status !== 'active') {
      return { ok: false, repReward: 0, speakerName: '' };
    }
    this.checkIn.status = 'completed';
    return {
      ok: true,
      repReward: this.checkIn.repReward,
      speakerName: this.checkIn.speakerName,
    };
  }

  isWrapUpAvailable(currentMinute: number, allTicketsClosed: boolean): boolean {
    return currentMinute >= 16 * 60 + 45 || allTicketsClosed;
  }

  computeDailyReportBonus(ticketsClosed: number, openTickets: number): number {
    let bonus = this.archetype.reportBonusRep;
    if (this.workstationBooted) bonus += 1;
    if (this.briefingCompleted) bonus += 2;
    if (this.lunchBreakTaken) bonus += 1;
    if (this.checkIn?.status === 'completed') bonus += 2;
    if (ticketsClosed > 0 && openTickets === 0) bonus += 3;
    return bonus;
  }

  submitDailyReport(params: {
    submittedAt: string;
    ticketsClosed: number;
    ticketsOpen: number;
    incidentsHandled: number;
    cyberResolved: number;
    statusSummaryId: string;
    statusSummaryText: string;
    handoverNote: string;
  }): { ok: boolean; record: DailyReportRecord | null } {
    if (this.dailyReportSubmitted) {
      return { ok: false, record: this.reportHistory[0] ?? null };
    }
    this.dailyReportSubmitted = true;
    const bonusRep = this.computeDailyReportBonus(params.ticketsClosed, params.ticketsOpen);
    const record: DailyReportRecord = {
      dayNumber: this.dayNumber,
      archetypeId: this.archetype.id,
      submittedAt: params.submittedAt,
      ticketsClosed: params.ticketsClosed,
      ticketsOpen: params.ticketsOpen,
      incidentsHandled: params.incidentsHandled,
      cyberResolved: params.cyberResolved,
      statusSummaryId: params.statusSummaryId,
      statusSummaryText: params.statusSummaryText,
      handoverNote: params.handoverNote,
      bonusRep,
    };
    this.reportHistory.unshift(record);
    return { ok: true, record };
  }

  pickAmbientChatter(seed: number): LocalizedText {
    const list = this.archetype.npcChatter;
    return list[Math.abs(seed) % list.length];
  }

  resetAll(): void {
    this.reportHistory = [];
    this.lastArchetypeId = null;
    this.startDay(1);
  }

  exportState(): {
    dayNumber: number;
    archetypeId: WorkdayArchetypeId;
    reportHistory: DailyReportRecord[];
  } {
    return {
      dayNumber: this.dayNumber,
      archetypeId: this.archetype.id,
      reportHistory: this.reportHistory.slice(0, 12),
    };
  }

  hydrateState(saved: unknown): void {
    if (!saved || typeof saved !== 'object') return;
    const raw = saved as Partial<{
      dayNumber: number;
      archetypeId: WorkdayArchetypeId;
      reportHistory: DailyReportRecord[];
    }>;
    const day = Number.isFinite(raw.dayNumber) && Number(raw.dayNumber) >= 1 ? Math.floor(Number(raw.dayNumber)) : 1;
    this.dayNumber = day;
    if (raw.archetypeId && raw.archetypeId in WORKDAY_ARCHETYPES) {
      this.archetype = WORKDAY_ARCHETYPES[raw.archetypeId];
      this.lastArchetypeId = raw.archetypeId;
    }
    if (Array.isArray(raw.reportHistory)) {
      this.reportHistory = raw.reportHistory.slice(0, 12);
    }
  }
}
