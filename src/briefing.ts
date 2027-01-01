import type { LocalizedText, Ticket, TicketCategory } from './types';

export type BriefingStatus = 'idle' | 'gathering' | 'in_progress' | 'completed' | 'missed';

export interface BriefingPriorityItem {
  tag: LocalizedText;
  label: LocalizedText;
  detail: LocalizedText;
}

export interface BriefingQuestion {
  id: string;
  prompt: LocalizedText;
  speaker: string;
  speakerRole: LocalizedText;
  answer: LocalizedText;
}

export interface BriefingScenario {
  id: string;
  priorityDept: LocalizedText;
  priorityDeptKeywords: string[];
  priorityCategories: TicketCategory[];
  headline: LocalizedText;
  openingRemark: LocalizedText;
  priorities: BriefingPriorityItem[];
  questions: BriefingQuestion[];
}

export interface BriefingNpcSpot {
  npcId: string;
  nodeId: string;
  x: number;
  z: number;
  faceX: number;
  faceZ: number;
  isLead?: boolean;
}

/**
 * Verified collision-free Meeting Room spots around the conference table
 * (table at x: [1.05..4.55], z: [6.4..8.0]; chairs at z: 6.0 & 8.4).
 * Doorway (2.8, 2.2) & hub (2.8, 4.4) remain completely unobstructed for the player.
 */
export const BRIEFING_NPC_SPOTS: BriefingNpcSpot[] = [
  {
    npcId: 'maya',
    nodeId: 'meet_w',
    x: 0.35,
    z: 7.2,
    faceX: 3.2,
    faceZ: 7.2,
    isLead: true,
  },
  {
    npcId: 'mas_arif',
    nodeId: 'meet_n1',
    x: 1.2,
    z: 4.9,
    faceX: 0.35,
    faceZ: 7.2,
  },
  {
    npcId: 'bu_rina',
    nodeId: 'meet_n2',
    x: 4.3,
    z: 4.9,
    faceX: 0.35,
    faceZ: 7.2,
  },
  {
    npcId: 'pak_dodi',
    nodeId: 'meet_e',
    x: 5.3,
    z: 7.2,
    faceX: 0.35,
    faceZ: 7.2,
  },
  {
    npcId: 'pak_budi',
    nodeId: 'meet_s1',
    x: 1.6,
    z: 9.8,
    faceX: 0.35,
    faceZ: 7.2,
  },
  {
    npcId: 'pak_agus',
    nodeId: 'meet_s2',
    x: 4.0,
    z: 9.8,
    faceX: 0.35,
    faceZ: 7.2,
  },
];

const BRIEFING_SCENARIOS: BriefingScenario[] = [
  {
    id: 'finance_closing',
    priorityDept: {
      id: 'Divisi Finance',
      en: 'Finance Dept',
      ja: '経理部',
      zh: '财务部',
    },
    priorityDeptKeywords: ['finance'],
    priorityCategories: ['power', 'internet', 'app_error', 'backup', 'email'],
    headline: {
      id: 'Fokus Tutup Buku Finance & Stabilitas Jaringan',
      en: 'Finance Q4 Closing & Network Uptime Focus',
      ja: '経理部Q4決算・ネットワーク安定化優先',
      zh: '财务部季度结账与网络稳定性优先',
    },
    openingRemark: {
      id: 'Selamat pagi semuanya. Sebelum kantor resmi dibuka pukul 08:30, kita selaraskan prioritas hari ini. Tim Finance masuk fase tutup buku Q4 — segala kendala workstation, ERP, atau koneksi mereka wajib diutamakan.',
      en: 'Good morning everyone. Before the office opens at 08:30, let’s align on today’s priorities. Finance is entering Q4 closing — any workstation, ERP, or connectivity tickets from Bu Rina’s team take top priority.',
      ja: '皆さんおはようございます。08:30の始業前に本日の優先事項を共有します。経理部はQ4決算の最終段階に入っています。経理チームのPC・ERP・通信障害を最優先で対応してください。',
      zh: '大家早上好。在08:30正式开办公前，我们先同步今天的重点工作。财务部正处于Q4结账关键期，财务团队的电脑、ERP和网络工单请务必优先处理。',
    },
    priorities: [
      {
        tag: { id: 'PRIORITAS DIVISI', en: 'PRIORITY DEPT', ja: '優先部署', zh: '重点部门' },
        label: { id: 'Divisi Finance (Tutup Buku Q4)', en: 'Finance Dept (Q4 Closing)', ja: '経理部（Q4決算）', zh: '财务部（Q4结账）' },
        detail: {
          id: 'Pastikan PC Finance, portal e-Faktur, dan aplikasi payroll berjalan tanpa downtime.',
          en: 'Keep Finance PCs, tax portal access, and payroll apps running with zero downtime.',
          ja: '経理PC、税務ポータル、給与アプリの無停止稼働を確保してください。',
          zh: '确保财务部电脑、税务平台及薪资系统零宕机运行。',
        },
      },
      {
        tag: { id: 'SISTEM KRITIKAL', en: 'KEY SYSTEMS', ja: '重要システム', zh: '核心系统' },
        label: { id: 'Core Switch & Backup Ruang Server', en: 'Core Switch & Server Room Backups', ja: 'コアスイッチ＆サーバー室バックアップ', zh: '核心交换机与机房备份' },
        detail: {
          id: 'Pantau suhu Rak Server dan kesiapan uplink VLAN Finance sepanjang jam kerja.',
          en: 'Keep an eye on Server Room rack temps and Finance VLAN uplink health all shift.',
          ja: 'シフト中、サーバーラック温度と経理VLANのアップリンク状態を監視してください。',
          zh: '全班次留意机房机柜温度及财务VLAN上联链路状态。',
        },
      },
      {
        tag: { id: 'CATATAN VIP', en: 'VIP & SCHEDULE', ja: 'VIP・予定', zh: 'VIP与日程' },
        label: { id: 'Rapat Direksi Pukul 11:00', en: 'Executive Board Review at 11:00', ja: '11:00 役員レビュー会議', zh: '11:00 高管评审会' },
        detail: {
          id: 'Semua tiket Finance atau Ruang Meeting yang diselesaikan sesuai fokus hari ini mendapat bonus +4 REP.',
          en: 'Closing tickets matching today’s priority focus earns an extra +4 REP trust bonus.',
          ja: '本日の優先フォーカスに該当するチケット完了で追加 +4 REP 評価ボーナス。',
          zh: '完成符合今日重点方向的工单可额外获得 +4 REP 信任奖励。',
        },
      },
    ],
    questions: [
      {
        id: 'q_sla',
        prompt: {
          id: 'Ada catatan khusus soal SLA atau perangkat Finance yang rentan hari ini?',
          en: 'Any fragile Finance workstations or tight SLA deadlines to watch today?',
          ja: '本日特に注意すべき経理端末や厳しいSLA期限はありますか？',
          zh: '今天有需要特别留意的财务设备或紧急SLA截止时间吗？',
        },
        speaker: 'Bu Rina',
        speakerRole: { id: 'Akuntan Senior • Finance', en: 'Senior Accountant • Finance', ja: 'シニア会計士・経理部', zh: '高级会计 • 财务部' },
        answer: {
          id: 'Terima kasih sudah bertanya! Meja Finance 01 dan 02 sempat berkedip kemarin sore, dan ekspor bank kami harus beres sebelum jam makan siang.',
          en: 'Glad you asked! Finance Desk 01 and 02 acted up yesterday afternoon, and our bank export must clear before lunch break.',
          ja: '聞いてくれてありがとう！経理デスク01と02が昨日午後少し不安定でした。銀行送金データ出力は昼休み前に完了させる必要があります。',
          zh: '谢谢主动确认！财务1号和2号工位昨天下午有点异常，我们的银行转账批处理必须在午休前完成。',
        },
      },
      {
        id: 'q_sop',
        prompt: {
          id: 'Mas Arif, ada pengingat SOP atau K3 penting sebelum shift dimulai?',
          en: 'Mas Arif, any SOP or K3 safety reminders before we open the queue?',
          ja: 'アリフ先輩、開始前に重要なSOPや安全上の注意点はありますか？',
          zh: 'Arif前辈，在开始接单前有什么重要的SOP或安全提醒吗？',
        },
        speaker: 'Mas Arif',
        speakerRole: { id: 'Senior IT Support', en: 'Senior IT Support', ja: 'シニアITサポート', zh: '高级IT支持' },
        answer: {
          id: 'Selalu ACC tiket di ServiceDesk Pro dulu, cek log sebelum ganti part, dan ingat: untuk gangguan kompresor AC atau listrik tegangan tinggi wajib eskalasi ke Facility.',
          en: 'Always ACC tickets in ServiceDesk Pro first, read device logs before swapping parts, and escalate AC compressor or high-voltage faults to Facility.',
          ja: 'まずServiceDesk ProでチケットをACCし、ログ確認してから部品交換を。エアコン圧縮機や高圧電源異常は必ず設備課へエスカレーションしてください。',
          zh: '务必先在ServiceDesk Pro受理工单，更换硬件前先查日志；遇到空调压缩机或高压故障必须升级给物业设施部。',
        },
      },
    ],
  },
  {
    id: 'marketing_launch',
    priorityDept: {
      id: 'Divisi Marketing',
      en: 'Marketing Dept',
      ja: 'マーケティング部',
      zh: '市场部',
    },
    priorityDeptKeywords: ['marketing'],
    priorityCategories: ['lan', 'monitor', 'wifi', 'slow_pc', 'software_install', 'network_disruption'],
    headline: {
      id: 'Peluncuran Kampanye Q4 & Koneksi NAS/Wi-Fi',
      en: 'Q4 Campaign Launch & NAS / Wi-Fi Stability',
      ja: 'Q4キャンペーン公開＆NAS・Wi-Fi安定運用',
      zh: 'Q4营销活动上线与NAS/Wi-Fi稳定保障',
    },
    openingRemark: {
      id: 'Pagi tim! Hari ini Divisi Marketing mengejar unggah materi kampanye Q4 ke server NAS dan presentasi klien. Pastikan jaringan LAN, Wi-Fi koridor, dan monitor desain mereka tidak terganggu.',
      en: 'Morning team! Today Marketing is pushing Q4 campaign assets to our NAS and hosting a client review. Keep their LAN drops, corridor Wi-Fi, and design monitors rock-solid.',
      ja: 'おはようございます！本日マーケティング部はQ4キャンペーン素材をNASへアップロードし、クライアント確認会を行います。LAN・Wi-Fi・デザイン用モニターの安定稼働を徹底してください。',
      zh: '大家早！今天市场部要将Q4活动素材上传至NAS并进行客户评审。请确保他们的网线、走廊Wi-Fi和设计显示器稳定无故障。',
    },
    priorities: [
      {
        tag: { id: 'PRIORITAS DIVISI', en: 'PRIORITY DEPT', ja: '優先部署', zh: '重点部门' },
        label: { id: 'Divisi Marketing (Kampanye Q4)', en: 'Marketing Dept (Q4 Campaign)', ja: 'マーケティング部（Q4施策）', zh: '市场部（Q4活动）' },
        detail: {
          id: 'Prioritaskan tiket kabel LAN, layar desain, performa PC, dan instalasi software tim Marketing.',
          en: 'Prioritize Marketing tickets for LAN drops, displays, slow PCs, and licensed software.',
          ja: 'マーケティング部のLAN断線、モニター、PC遅延、ソフト導入を優先対応してください。',
          zh: '优先处理市场部的网线断连、显示器、电脑卡顿及正版软件安装工单。',
        },
      },
      {
        tag: { id: 'SISTEM KRITIKAL', en: 'KEY SYSTEMS', ja: '重要システム', zh: '核心系统' },
        label: { id: 'Meja Crimping, Router Wi-Fi & NAS', en: 'Crimping Bench, Wi-Fi Router & NAS', ja: '圧着工具台・Wi-Fiルーター・NAS', zh: '压线工作台、Wi-Fi路由器与NAS' },
        detail: {
          id: 'Siapkan standar kabel T568A/T568B dan pastikan kanal Wi-Fi 5GHz tetap stabil.',
          en: 'Verify T568A/T568B cable standards and keep the 5GHz corporate Wi-Fi clean.',
          ja: 'T568A/T568B規格のLANケーブル作成と5GHz社内Wi-Fiの安定性を確認してください。',
          zh: '注意核对T568A/T568B网线线序标准，并保持5GHz办公Wi-Fi畅通。',
        },
      },
      {
        tag: { id: 'CATATAN VIP', en: 'VIP & SCHEDULE', ja: 'VIP・予定', zh: 'VIP与日程' },
        label: { id: 'Demo Klien & Bonus Fokus (+4 REP)', en: 'Client Demo & Priority Bonus (+4 REP)', ja: '顧客デモ＆優先ボーナス (+4 REP)', zh: '客户演示与重点奖励 (+4 REP)' },
        detail: {
          id: 'Menyelesaikan tiket Divisi Marketing atau jaringan hari ini memberi bonus +4 REP tambahan.',
          en: 'Resolving Marketing or network tickets today awards an extra +4 REP trust bonus.',
          ja: '本日マーケティング部やネットワーク関連チケットを完了すると +4 REP 追加ボーナス。',
          zh: '今天完成市场部或网络类工单可额外获得 +4 REP 声誉奖励。',
        },
      },
    ],
    questions: [
      {
        id: 'q_mkt',
        prompt: {
          id: 'Pak Budi, apakah ada file besar atau perangkat khusus yang perlu dipantau?',
          en: 'Pak Budi, any large uploads or specific workstations we should watch?',
          ja: 'ブディさん、大容量アップロードや特に気をつける端末はありますか？',
          zh: 'Budi主管，今天有大文件上传或需要重点关注的工位吗？',
        },
        speaker: 'Pak Budi',
        speakerRole: { id: 'Lead Digital Marketing', en: 'Digital Marketing Lead', ja: 'デジタルマーケ責任者', zh: '数字营销负责人' },
        answer: {
          id: 'Meja Marketing 04 butuh jalur gigabit penuh ke NAS, dan Mbak Sari sedang finalisasi banner resolusi tinggi di Meja 02.',
          en: 'Marketing Desk 04 needs a steady gigabit link to the NAS, and Mbak Sari is finalizing high-res banners at Desk 02.',
          ja: 'マーケティングデスク04はNASへのギガビット接続が必須で、サリさんはデスク02で高解像度バナーを仕上げ中です。',
          zh: '市场4号工位需要稳定的千兆NAS连接，Sari正在2号工位完成高清海报终稿。',
        },
      },
      {
        id: 'q_sop',
        prompt: {
          id: 'Mas Arif, apa hal terpenting saat menangani kasus jaringan atau monitor?',
          en: 'Mas Arif, any quick tips for network or display troubleshooting today?',
          ja: 'アリフ先輩、ネットワークやモニター障害で気をつけるコツは？',
          zh: 'Arif前辈，排查网络或显示器故障有什么关键技巧？',
        },
        speaker: 'Mas Arif',
        speakerRole: { id: 'Senior IT Support', en: 'Senior IT Support', ja: 'シニアITサポート', zh: '高级IT支持' },
        answer: {
          id: 'Cek fisik dulu sebelum panik: uji kabel LAN di tester 8-pin, pastikan port switch sesuai VLAN departemen, dan konfirmasi ke pelapor sebelum tutup tiket.',
          en: 'Check physical layer first: test crimped LAN pins 1–8, match the Server Room switch VLAN, and confirm with the requester before closing.',
          ja: 'まず物理層を確認：8ピンテスターでLAN導通チェックし、サーバー室のVLAN設定を合わせ、完了前に必ず依頼者へ確認してください。',
          zh: '先排查物理层：用8芯测线仪测试网线通断，核对机房交换机VLAN配置，关单前记得找报修人确认。',
        },
      },
    ],
  },
  {
    id: 'hrd_onboarding',
    priorityDept: {
      id: 'Divisi HRD',
      en: 'HRD Dept',
      ja: '人事部',
      zh: '人事部',
    },
    priorityDeptKeywords: ['hrd', 'admin'],
    priorityCategories: ['printer', 'account', 'access_request', 'file_sharing', 'office_equipment'],
    headline: {
      id: 'Gelombang Onboarding HRD & Layanan Printer Bersama',
      en: 'HRD Onboarding Wave & Shared Printer Readiness',
      ja: '人事部新入社員オンボーディング＆共用プリンター強化',
      zh: '人事部新人入职潮与共享打印机保障',
    },
    openingRemark: {
      id: 'Selamat pagi semuanya. Hari ini HRD menyambut gelombang karyawan baru — pencetakan berkas kontrak di MFP-01 serta akses akun Active Directory akan sangat padat.',
      en: 'Good morning everyone. HRD is welcoming a batch of new hires today — contract printing on MFP-01 and Active Directory account requests will be heavy.',
      ja: 'おはようございます。本日人事部は新入社員の受け入れを行います。共用プリンターMFP-01での契約書印刷とADアカウント設定が集中します。',
      zh: '大家早上好。今天人事部迎来一批新员工入职，共享打印机MFP-01的合同打印和AD账号权限请求会非常密集。',
    },
    priorities: [
      {
        tag: { id: 'PRIORITAS DIVISI', en: 'PRIORITY DEPT', ja: '優先部署', zh: '重点部门' },
        label: { id: 'Divisi HRD & Administrasi', en: 'HRD & Administration', ja: '人事部・総務', zh: '人事部与行政' },
        detail: {
          id: 'Tangani cepat kendala login akun AD, akses folder arsip, dan cetak berkas onboarding.',
          en: 'Prioritize AD login lockouts, shared folder access, and onboarding document printing.',
          ja: 'ADログイン障害、共有フォルダ権限、入社書類の印刷トラブルを迅速に解決してください。',
          zh: '快速响应AD账号锁定、共享目录权限及入职材料打印问题。',
        },
      },
      {
        tag: { id: 'SISTEM KRITIKAL', en: 'KEY SYSTEMS', ja: '重要システム', zh: '核心系统' },
        label: { id: 'Printer MFP-01 & Print Spooler', en: 'Shared Printer MFP-01 & Spooler', ja: '共用プリンターMFP-01・スプーラー', zh: '共享打印机MFP-01与打印队列' },
        detail: {
          id: 'Ingat SOP K3 Printer: selalu matikan daya MFP-01 sebelum menarik kertas macet!',
          en: 'Remember Printer K3 SOP: always power OFF MFP-01 before pulling jammed paper!',
          ja: 'プリンター安全SOP厳守：紙詰まり除去前は必ずMFP-01の電源を切ってください！',
          zh: '牢记打印机安全SOP：清理卡纸前务必先关闭MFP-01电源！',
        },
      },
      {
        tag: { id: 'CATATAN VIP', en: 'VIP & SCHEDULE', ja: 'VIP・予定', zh: 'VIP与日程' },
        label: { id: 'Sesi Orientasi 10:00 (+4 REP)', en: 'Orientation at 10:00 (+4 REP Focus)', ja: '10:00 オリエンテーション (+4 REP)', zh: '10:00 入职宣讲 (+4 REP 奖励)' },
        detail: {
          id: 'Tiket HRD dan perangkat cetak yang diselesaikan hari ini mendapat bonus +4 REP.',
          en: 'Closing HRD or printer/account tickets today earns an extra +4 REP trust bonus.',
          ja: '本日人事部・プリンター・アカウント系チケットを完了すると +4 REP 追加ボーナス。',
          zh: '今天完成人事部、打印机或账号类工单可额外获得 +4 REP 声誉奖励。',
        },
      },
    ],
    questions: [
      {
        id: 'q_hrd',
        prompt: {
          id: 'Pak Dodi, jam berapa berkas onboarding mulai dicetak massal?',
          en: 'Pak Dodi, when does the heavy onboarding print batch start?',
          ja: 'ドディさん、入社書類の大量印刷は何時頃から始まりますか？',
          zh: 'Dodi主管，入职文件大约几点开始批量打印？',
        },
        speaker: 'Pak Dodi',
        speakerRole: { id: 'Koordinator HRD', en: 'HRD Coordinator', ja: '人事コーディネーター', zh: '人事协调主管' },
        answer: {
          id: 'Segera setelah jam 08:30! Kalau MFP-01 macet atau spooler tersumbat, mohon langsung bantu bereskan sebelum sesi orientasi pukul 10:00 ya.',
          en: 'Right after 08:30! If MFP-01 jams or the print spooler stalls, please help clear it before our 10:00 orientation.',
          ja: '08:30直後からです！MFP-01の紙詰まりやスプーラー停止が起きたら、10:00のオリエンテーション前にぜひ対応お願いします。',
          zh: '08:30一开门就开始！如果MFP-01卡纸或队列堵塞，请一定在10:00宣讲前帮我们处理好。',
        },
      },
      {
        id: 'q_sec',
        prompt: {
          id: 'Bu Maya, ada prosedur verifikasi khusus untuk permintaan akses akun?',
          en: 'Maya, any special verification steps for account or folder access tickets?',
          ja: 'マヤ部長、アカウントや権限申請で特別な確認手順はありますか？',
          zh: 'Maya主管，处理账号或权限工单有什么特别的核验要求吗？',
        },
        speaker: 'Maya',
        speakerRole: { id: 'Supervisor Operasional', en: 'Operations Supervisor', ja: '運用スーパーバイザー', zh: '运营主管' },
        answer: {
          id: 'Pastikan reset password atau hak akses folder selalu tercatat di laporan penyelesaian tiket — audit keamanan kita ketat minggu ini.',
          en: 'Always log the exact root cause in the Resolution Report before closing — security audit compliance is strict this week.',
          ja: 'パスワードリセットや権限変更は必ず完了レポートに正確な原因を記録してください。今週はセキュリティ監査が厳格です。',
          zh: '密码重置和权限变更必须在处理报告中准确记录原因——本周安全审计非常严格。',
        },
      },
    ],
  },
  {
    id: 'vip_meeting_infra',
    priorityDept: {
      id: 'Ruang Meeting & Infrastruktur',
      en: 'Meeting Room & Infrastructure',
      ja: '会議室＆インフラ',
      zh: '会议室与基础设施',
    },
    priorityDeptKeywords: ['supervisor', 'meeting', 'server', 'operasional', 'operations'],
    priorityCategories: ['ac', 'meeting_display', 'server_infra', 'ups_alarm', 'security'],
    headline: {
      id: 'Kunjungan Klien VIP & Pemeliharaan Ruang Server',
      en: 'VIP Client Visit & Server Room Preventive Check',
      ja: 'VIP顧客来社＆サーバールーム予防点検',
      zh: 'VIP客户来访与机房预防性巡检',
    },
    openingRemark: {
      id: 'Selamat pagi tim. Siang ini kita kedatangan tamu klien VIP di Ruang Meeting. Selain menjaga antrean tiket rutin, tolong awasi AC Ruang Meeting, TV presentasi, dan pendingin Ruang Server.',
      en: 'Good morning team. We are hosting VIP executive clients in the Meeting Room today. Alongside regular tickets, watch the Meeting Room AC, presentation display, and Server Room cooling.',
      ja: 'おはようございます。本日は会議室にVIPクライアントが来社されます。通常チケットに加え、会議室のエアコン・大型ディスプレイ・サーバー室の冷却状態を注視してください。',
      zh: '大家早。今天会议室有VIP大客户来访。除了常规工单外，请重点关注会议室空调、演示大屏和服务器机房的散热状况。',
    },
    priorities: [
      {
        tag: { id: 'FOKUS VIP', en: 'VIP FOCUS', ja: 'VIP重点', zh: 'VIP重点' },
        label: { id: 'Ruang Meeting (TV-MR01 & AC-MR01)', en: 'Meeting Room (TV-MR01 & AC-MR01)', ja: '会議室（TV-MR01 & AC-MR01）', zh: '会议室（TV-MR01 与 AC-MR01）' },
        detail: {
          id: 'Pastikan tampilan HDMI siap 1080p dan suhu ruangan nyaman sebelum tamu tiba.',
          en: 'Ensure HDMI presentation display is crisp at 1080p and room cooling is verified.',
          ja: '来客前にHDMI映像が1080pで鮮明に映り、室温も快適であることを確認してください。',
          zh: '确保客人在到达前HDMI演示画面清晰正常且会议室空调运行良好。',
        },
      },
      {
        tag: { id: 'PEMELIHARAAN', en: 'MAINTENANCE', ja: '定期保守', zh: '维护重点' },
        label: { id: 'Ruang Server (Rak & Pendingin CRAC)', en: 'Server Room (Core Rack & CRAC)', ja: 'サーバールーム（ラック＆冷却機）', zh: '机房（核心机柜与CRAC冷却）' },
        detail: {
          id: 'Waspadai alarm overheat atau insiden mendesak yang masuk lewat ponsel kerja Anda.',
          en: 'Stay alert for thermal alarms or urgent walk-in/phone incidents on your work phone.',
          ja: '過熱アラームや業務スマホに届く緊急インシデント通知を見逃さないようにしてください。',
          zh: '随时留意工作手机上的过热警报或突发紧急事件通知。',
        },
      },
      {
        tag: { id: 'BONUS KEPERCAYAAN', en: 'TRUST BONUS', ja: '信頼ボーナス', zh: '信任奖励' },
        label: { id: 'Kepatuhan SOP & Fokus VIP (+4 REP)', en: 'SOP & VIP Focus Bonus (+4 REP)', ja: 'SOP順守＆VIP対応 (+4 REP)', zh: 'SOP合规与VIP重点 (+4 REP)' },
        detail: {
          id: 'Tiket Ruang Meeting, Supervisor, atau Infrastruktur Server hari ini memberi bonus +4 REP.',
          en: 'Closing Meeting Room, Supervisor, or Server Infrastructure tickets grants +4 REP.',
          ja: '会議室・監督者・サーバーインフラ関連チケット完了で +4 REP 追加ボーナス。',
          zh: '今天完成会议室、主管或服务器基础设施工单可额外获得 +4 REP。',
        },
      },
    ],
    questions: [
      {
        id: 'q_ac',
        prompt: {
          id: 'Jika AC Ruang Meeting bermasalah, batas mana yang boleh ditangani IT?',
          en: 'If the Meeting Room AC faults, what is IT’s safe troubleshooting boundary?',
          ja: '会議室エアコンに異常が出た場合、ITで対応可能な範囲はどこまでですか？',
          zh: '如果会议室空调故障，IT人员的安全排查边界在哪里？',
        },
        speaker: 'Maya',
        speakerRole: { id: 'Supervisor Operasional', en: 'Operations Supervisor', ja: '運用スーパーバイザー', zh: '运营主管' },
        answer: {
          id: 'Bagus sekali kamu konfirmasi! Cek remote, mode, filter, dan kode error saja. Jika kode error menunjuk kompresor atau freon, langsung eskalasi ke Facility — jangan dibongkar sendiri.',
          en: 'Great question! Inspect the remote, mode, filter, and error code only. If it indicates a compressor or refrigerant fault, escalate straight to Facility — never open live HVAC units.',
          ja: '良い確認です！リモコン・運転モード・フィルター・エラーコードの確認まで。圧縮機や冷媒異常は絶対に分解せず設備課へエスカレーションしてください。',
          zh: '问得非常好！只检查遥控器、模式、滤网和故障代码。如涉及压缩机或制冷剂故障，请直接升级给物业设施部，切勿私自拆机。',
        },
      },
      {
        id: 'q_ops',
        prompt: {
          id: 'Pak Agus, apakah ada koordinasi operasional lain hari ini?',
          en: 'Pak Agus, any other floor operations we should coordinate around today?',
          ja: 'アグスさん、本日フロア全体で連携すべき運用予定はありますか？',
          zh: 'Agus主管，今天楼层运营还有其他需要配合的事项吗？',
        },
        speaker: 'Pak Agus',
        speakerRole: { id: 'Koordinator Operasional', en: 'Operations Coordinator', ja: 'オペレーション担当', zh: '运营协调员' },
        answer: {
          id: 'Koridor utama dan Ruang Meeting akan cukup ramai pagi ini. Kalau ada alarm di Ruang Server, langsung utamakan keselamatan perangkat ya!',
          en: 'The main corridor and Meeting Room will be lively this morning. If a Server Room alarm sounds, drop routine tasks and stabilize cooling right away!',
          ja: '今朝はメイン廊下と会議室が賑やかになります。サーバー室アラームが鳴ったら通常作業より冷却復旧を最優先してください！',
          zh: '今天上午主走廊和会议室会比较繁忙。如果机房响起警报，请立即放下常规任务优先恢复制冷！',
        },
      },
    ],
  },
];

export class MorningBriefingSystem {
  public status: BriefingStatus = 'idle';
  public scenario: BriefingScenario = BRIEFING_SCENARIOS[0];
  public timeRemainingSec = 95;
  public readonly maxWindowSec = 95;
  public askedQuestionIds = new Set<string>();
  public autoPromptedInZone = false;
  public zoneDwellSec = 0;
  public priorityFocusActive = false;

  private lastScenarioIdx = -1;

  reset(): void {
    this.status = 'idle';
    this.timeRemainingSec = this.maxWindowSec;
    this.askedQuestionIds.clear();
    this.autoPromptedInZone = false;
    this.zoneDwellSec = 0;
    this.priorityFocusActive = false;
  }

  start(): BriefingScenario {
    // Pick a varied scenario each new shift
    let idx = Math.floor(Math.random() * BRIEFING_SCENARIOS.length);
    if (idx === this.lastScenarioIdx) {
      idx = (idx + 1) % BRIEFING_SCENARIOS.length;
    }
    this.lastScenarioIdx = idx;
    this.scenario = BRIEFING_SCENARIOS[idx];
    this.status = 'gathering';
    this.timeRemainingSec = this.maxWindowSec;
    this.askedQuestionIds.clear();
    this.autoPromptedInZone = false;
    this.zoneDwellSec = 0;
    this.priorityFocusActive = false;
    return this.scenario;
  }

  get isActive(): boolean {
    return this.status === 'gathering' || this.status === 'in_progress';
  }

  get isFinished(): boolean {
    return this.status === 'completed' || this.status === 'missed';
  }

  isPlayerInBriefingZone(x: number, z: number): boolean {
    // Inside Meeting Room main area (past doorway into conference room)
    return x >= -0.6 && x <= 6.2 && z >= 3.4 && z <= 11.4;
  }

  openDialogue(): boolean {
    if (!this.isActive) return false;
    this.status = 'in_progress';
    this.autoPromptedInZone = true;
    return true;
  }

  pauseDialogue(): void {
    if (this.status === 'in_progress') {
      this.status = 'gathering';
    }
  }

  askQuestion(qId: string): BriefingQuestion | null {
    const q = this.scenario.questions.find((item) => item.id === qId);
    if (!q) return null;
    this.askedQuestionIds.add(qId);
    return q;
  }

  get potentialRepReward(): number {
    return this.askedQuestionIds.size > 0 ? 10 : 8;
  }

  completeAttended(): { repReward: number; askedCount: number } {
    const askedCount = this.askedQuestionIds.size;
    const repReward = this.potentialRepReward;
    this.status = 'completed';
    this.priorityFocusActive = true;
    return { repReward, askedCount };
  }

  update(
    dt: number,
    playerX: number,
    playerZ: number,
    modalOpen: boolean,
  ): { shouldAutoOpen: boolean; justMissed: boolean } {
    let shouldAutoOpen = false;
    let justMissed = false;

    if (this.status !== 'gathering') {
      return { shouldAutoOpen, justMissed };
    }

    // Pause countdown while player is reading another modal so they aren't punished
    if (!modalOpen) {
      this.timeRemainingSec = Math.max(0, this.timeRemainingSec - dt);
    }

    // Check if player walked into the Meeting Room briefing zone
    if (!modalOpen && !this.autoPromptedInZone && this.isPlayerInBriefingZone(playerX, playerZ)) {
      this.zoneDwellSec += dt;
      if (this.zoneDwellSec >= 0.75) {
        this.autoPromptedInZone = true;
        shouldAutoOpen = true;
      }
    } else if (!this.isPlayerInBriefingZone(playerX, playerZ)) {
      this.zoneDwellSec = 0;
    }

    if (this.timeRemainingSec <= 0) {
      this.status = 'missed';
      this.priorityFocusActive = false;
      justMissed = true;
    }

    return { shouldAutoOpen, justMissed };
  }

  matchesPriorityTicket(ticket: Ticket): boolean {
    if (!this.priorityFocusActive) return false;
    if (this.scenario.priorityCategories.includes(ticket.category)) {
      return true;
    }
    const deptText = `${ticket.department.id} ${ticket.department.en}`.toLowerCase();
    return this.scenario.priorityDeptKeywords.some((kw) => deptText.includes(kw));
  }

  formatCountdown(): string {
    const s = Math.max(0, Math.ceil(this.timeRemainingSec));
    const mm = Math.floor(s / 60);
    const ss = s % 60;
    return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  }
}
