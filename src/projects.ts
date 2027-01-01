import { i18n } from './i18n';
import type { DesktopAppId } from './desktop/desktop-types';
import type { LocalizedText } from './types';

export type ProjectTemplateId =
  | 'network_upgrade'
  | 'workstation_migration'
  | 'software_rollout'
  | 'meeting_av_setup'
  | 'wifi_expansion'
  | 'asset_inventory_refresh'
  | 'server_backup_maintenance'
  | 'endpoint_security_rollout';

export type ProjectStatus = 'Available' | 'Active' | 'Completed' | 'Failed';

export type ProjectEventType =
  | 'device_interact'
  | 'device_project_work'
  | 'net_switch_port'
  | 'net_ping'
  | 'net_dns'
  | 'net_trace'
  | 'net_diag'
  | 'hw_diag'
  | 'sysadmin_action'
  | 'sysadmin_deploy'
  | 'cyber_vuln_scan'
  | 'cyber_action'
  | 'event_viewer_inspect'
  | 'npc_project_confirm'
  | 'report_submitted';

export interface ProjectStageMatcher {
  event: ProjectEventType;
  targetId?: string;
}

export interface ProjectStage {
  id: string;
  phaseTag: LocalizedText;
  title: LocalizedText;
  instruction: LocalizedText;
  matchers: ProjectStageMatcher[];
  relatedApp?: DesktopAppId;
  targetDeviceId?: string;
  targetNpcId?: string;
  onSiteActionLabel?: LocalizedText;
  completed: boolean;
  completedAt?: string;
  completedNote?: string;
}

export interface ProjectReportOption {
  id: string;
  label: LocalizedText;
  correct: boolean;
}

export interface ITProject {
  id: string;
  templateId: ProjectTemplateId;
  tier: 1 | 2;
  title: LocalizedText;
  requesterId: string;
  requesterName: string;
  requesterRole: LocalizedText;
  department: LocalizedText;
  objective: LocalizedText;
  scope: LocalizedText;
  affectedDevices: string[];
  affectedLocations: LocalizedText[];
  riskSummary: LocalizedText;
  riskShortcutLabel: LocalizedText;
  riskConsequenceText: LocalizedText;
  status: ProjectStatus;
  assignedDay: number;
  assignedAt: string;
  durationHours: number;
  deadlineDay: number;
  deadlineMinute: number;
  stages: ProjectStage[];
  reportOptions: ProjectReportOption[];
  reportSubmitted: boolean;
  reportSummary: string | null;
  risksTriggered: number;
  repReward: number;
  cyberXpReward: number;
  bonusPayIdr: number;
  log: Array<{ time: string; text: string }>;
}

interface ProjectTemplate {
  templateId: ProjectTemplateId;
  tier: 1 | 2;
  title: LocalizedText;
  requesterId: string;
  requesterName: string;
  requesterRole: LocalizedText;
  department: LocalizedText;
  objective: LocalizedText;
  scope: LocalizedText;
  affectedDevices: string[];
  affectedLocations: LocalizedText[];
  durationHours: number;
  repReward: number;
  cyberXpReward: number;
  bonusPayIdr: number;
  riskSummary: LocalizedText;
  riskShortcutLabel: LocalizedText;
  riskConsequenceText: LocalizedText;
  stages: Array<Omit<ProjectStage, 'completed' | 'completedAt' | 'completedNote'>>;
  reportOptions: ProjectReportOption[];
}

function L(id: string, en: string, ja: string, zh: string): LocalizedText {
  return { id, en, ja, zh };
}

const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    templateId: 'network_upgrade',
    tier: 1,
    title: L(
      'Upgrade Jaringan Kantor & Segmentasi VLAN',
      'Office Network Upgrade & VLAN Segmentation',
      '社内ネットワーク更新・VLANセグメンテーション',
      '办公室网络升级与 VLAN 分段改造',
    ),
    requesterId: 'maya',
    requesterName: 'Maya',
    requesterRole: L('Supervisor Operasional', 'Operations Supervisor', '運用スーパーバイザー', '运营主管'),
    department: L('Operasional & Marketing', 'Operations & Marketing', '運用・マーケティング部', '运营与市场部'),
    objective: L(
      'Meningkatkan stabilitas backbone LAN 1Gbps dan memisahkan trafik Marketing ke VLAN 20 dengan verifikasi port fisik dan pengujian ping.',
      'Upgrade the 1Gbps LAN backbone stability and validate Marketing VLAN 20 isolation through physical port audit and throughput ping tests.',
      '1Gbps基幹LANの安定性を向上させ、物理ポート監査と疎通テストでマーケティング部VLAN 20を最適化します。',
      '提升 1Gbps 骨干局域网稳定性，通过物理端口核查与 Ping 验证确保市场部 VLAN 20 隔离畅通。',
    ),
    scope: L(
      'Audit matriks port SW-01, verifikasi kabel patch di Ruang Server & Meja Crimping, jalankan NetOps Diagnostics + Ping, lalu konfirmasi ke Pak Budi atau Maya.',
      'Audit SW-01 port matrix, inspect physical cabling in Server Room / Crimping Bench, run NetOps Diagnostics + Ping, then confirm with Pak Budi or Maya.',
      'SW-01ポート監査、サーバールーム配線確認、NetOps診断＋Ping検証、担当者確認および完了報告。',
      '核查 SW-01 端口矩阵、检查机房/压线台物理线路、运行 NetOps 诊断与 Ping 测试，并向负责人确认。',
    ),
    affectedDevices: ['server_rack_core', 'crimp_bench', 'marketing_pc_04'],
    affectedLocations: [
      L('Ruang Server (Core Switch SW-01)', 'Server Room (Core Switch SW-01)', 'サーバールーム (SW-01)', '服务器机房 (核心交换机 SW-01)'),
      L('Ruang IT Support (Meja Crimping)', 'IT Support Room (Crimping Bench)', 'ITサポート室 (圧着ベンチ)', 'IT支持室 (压线台)'),
      L('Meja Marketing 04 (MKT-PC-04)', 'Marketing Desk 04 (MKT-PC-04)', 'マーケ席04 (MKT-PC-04)', '市场部工位04 (MKT-PC-04)'),
    ],
    durationHours: 5,
    repReward: 16,
    cyberXpReward: 0,
    bonusPayIdr: 450000,
    riskSummary: L(
      'Risiko Implementasi: Melewati audit port switch atau pengujian ping berisiko memicu loop jaringan sementara, paket drop di Marketing, dan komplain supervisor (-5 REP).',
      'Implementation Risk: Skipping switch port audit or ping verification can cause temporary switching loops, Marketing packet drops, and supervisor penalties (-5 REP).',
      '実施リスク：ポート監査や疎通確認を省略すると一時的なループ障害やパケットロスが発生し評価が低下します（-5 REP）。',
      '实施风险：跳过端口审计或连通性测试可能导致临时网络环路与市场部丢包，并触发主管扣分（-5 REP）。',
    ),
    riskShortcutLabel: L(
      'Paksa Cutover Tanpa Verifikasi (Berisiko)',
      'Force Cutover Without Verification (Risky)',
      '検証なしで強制切替（高リスク）',
      '跳过验证强制割接（高风险）',
    ),
    riskConsequenceText: L(
      'Cutover tanpa verifikasi memicu lonjakan packet loss di VLAN 20! Divisi Marketing melapor lambat dan Maya mencatat pelanggaran SOP proyek.',
      'Unverified cutover caused a VLAN 20 packet-loss spike! Marketing reported slowdowns and Maya logged a project SOP incident.',
      '未検証切替によりVLAN 20でパケットロスが発生！マーケティング部から苦情が入りSOP違反が記録されました。',
      '未经验证强制割接引发 VLAN 20 丢包激增！市场部反馈卡顿，Maya 记录了一次项目 SOP 违规。',
    ),
    stages: [
      {
        id: 'audit_sw',
        phaseTag: L('1. Audit', '1. Audit', '1. 監査', '1. 审计'),
        title: L('Audit Matriks Port Core Switch SW-01', 'Audit Core Switch SW-01 Port Matrix', 'SW-01ポートマトリクス監査', '核查核心交换机 SW-01 端口矩阵'),
        instruction: L(
          'Buka NetOps Tools di NusaOS -> tab Matriks Port Switch dan klik port untuk memeriksa pemetaan VLAN, atau periksa langsung Rak Server SW-01.',
          'Open NetOps Tools in NusaOS -> Switch Port Matrix and inspect a port, or physically inspect Server Rack SW-01.',
          'NusaOSのNetOps Toolsでスイッチポートを確認するか、サーバールームのSW-01を点検してください。',
          '在 NusaOS 打开 NetOps Tools 查看交换机端口矩阵，或前往机房检查 SW-01。',
        ),
        matchers: [
          { event: 'net_switch_port' },
          { event: 'device_interact', targetId: 'server_rack_core' },
        ],
        relatedApp: 'network',
        targetDeviceId: 'server_rack_core',
      },
      {
        id: 'phys_rack',
        phaseTag: L('2. Implementasi Fisik', '2. Physical Work', '2. 物理作業', '2. 物理实施'),
        title: L('Verifikasi Fisik Patch Panel di Ruang Server', 'Physical Patch Panel Verification in Server Room', 'サーバールーム物理配線確認', '机房配线架物理核验'),
        instruction: L(
          'Pergi ke Ruang Server (Core Switch SW-01) dan jalankan tindakan audit proyek pada panel perangkat.',
          'Go to the Server Room (Core Switch SW-01) and run the on-site project verification action.',
          'サーバールームのSW-01へ向かい、現地プロジェクト点検を実行してください。',
          '前往服务器机房（核心交换机 SW-01）并执行现场项目核验操作。',
        ),
        matchers: [{ event: 'device_project_work', targetId: 'server_rack_core' }],
        targetDeviceId: 'server_rack_core',
        onSiteActionLabel: L(
          'Catat Audit Port & Patch Panel SW-01',
          'Log SW-01 Port & Patch Panel Audit',
          'SW-01ポート・パッチパネル監査を記録',
          '记录 SW-01 端口与配线架核验',
        ),
      },
      {
        id: 'net_test',
        phaseTag: L('3. Testing & Validasi', '3. Testing', '3. 検証テスト', '3. 测试验证'),
        title: L('Uji Ping & Diagnostik Jaringan di NetOps Tools', 'Run Ping & Network Diagnostics in NetOps Tools', 'NetOps ToolsでPing・ネットワーク診断', '在 NetOps Tools 运行 Ping 与诊断'),
        instruction: L(
          'Buka NetOps Tools di NusaOS dan jalankan Ping atau Diagnosa Koneksi untuk memvalidasi latensi pasca-upgrade.',
          'Open NetOps Tools in NusaOS and run Ping or Connection Diagnostics to validate post-upgrade latency.',
          'NusaOSのNetOps ToolsでPingまたは接続診断を実行し、遅延と疎通を検証してください。',
          '打开 NusaOS 中的 NetOps Tools 运行 Ping 或网络诊断以验证升级后延迟。',
        ),
        matchers: [{ event: 'net_ping' }, { event: 'net_diag' }],
        relatedApp: 'network',
      },
      {
        id: 'stakeholder',
        phaseTag: L('4. Konfirmasi', '4. Sign-off', '4. 承認確認', '4. 干系人确认'),
        title: L('Konfirmasi Stabilitas Jaringan ke Maya / Pak Budi', 'Confirm Network Stability with Maya / Pak Budi', 'MayaまたはPak Budiへ完了確認', '向 Maya 或 Pak Budi 确认网络稳定性'),
        instruction: L(
          'Temui Maya (Ruang Supervisor) atau Pak Budi (Marketing) secara langsung untuk konfirmasi hasil upgrade.',
          'Speak with Maya (Supervisor Office) or Pak Budi (Marketing) in person to confirm upgrade stability.',
          'Maya（スーパーバイザー室）またはPak Budi（マーケ部）と直接会話して完了承認を得てください。',
          '前往与 Maya（主管室）或 Pak Budi（市场部）面对面确认升级结果。',
        ),
        matchers: [
          { event: 'npc_project_confirm', targetId: 'maya' },
          { event: 'npc_project_confirm', targetId: 'pak_budi' },
        ],
        targetNpcId: 'maya',
      },
      {
        id: 'report',
        phaseTag: L('5. Laporan Proyek', '5. Final Report', '5. 完了報告', '5. 项目报告'),
        title: L('Kirim Laporan Hasil Upgrade Jaringan', 'Submit Network Upgrade Outcome Report', 'ネットワーク更新完了レポート提出', '提交网络升级结项报告'),
        instruction: L(
          'Pilih ringkasan hasil pekerjaan yang akurat di bawah ini untuk menutup proyek & klaim bonus.',
          'Select the accurate outcome summary below to close the project and claim your bonus.',
          '下の正確な完了報告を選択してプロジェクトを完了し、ボーナスを獲得してください。',
          '在下方选择准确的实施结果摘要以完成项目并领取奖金。',
        ),
        matchers: [{ event: 'report_submitted' }],
        relatedApp: 'projects',
      },
    ],
    reportOptions: [
      {
        id: 'opt_ok',
        label: L(
          'Audit port SW-01, verifikasi patch panel Ruang Server, serta uji ping/NetOps selesai — VLAN 20 stabil 1Gbps.',
          'SW-01 port audit, Server Room patch panel verification, and NetOps ping validation passed — VLAN 20 stable at 1Gbps.',
          'SW-01ポート監査・物理配線確認・NetOps疎通検証を完了し、VLAN 20は1Gbpsで安定稼働。',
          '已完成 SW-01 端口审计、机房配线架核验与 NetOps Ping 验证，VLAN 20 稳定运行在 1Gbps。',
        ),
        correct: true,
      },
      {
        id: 'opt_wrong1',
        label: L(
          'Seluruh switch kantor dimatikan permanen dan semua divisi dipindahkan ke hotspot ponsel.',
          'All office switches were permanently shut down and departments moved to phone hotspots.',
          '全スイッチを停止し、全部署をスマホのテザリングへ移行しました。',
          '已永久关闭公司全部交换机并将各部门迁移至手机热点。',
        ),
        correct: false,
      },
      {
        id: 'opt_wrong2',
        label: L(
          'Upgrade ditunda tanpa pengujian koneksi karena kabel ruangan tidak ditemukan.',
          'Upgrade postponed without connectivity testing because room cables could not be located.',
          'ケーブルが見つからず疎通テスト未実施のまま延期しました。',
          '因未找到机房线缆，未经连通性测试即推迟升级。',
        ),
        correct: false,
      },
    ],
  },
  {
    templateId: 'workstation_migration',
    tier: 1,
    title: L(
      'Migrasi Komputer Karyawan Finance ke Perangkat Baru',
      'Finance Workstation Migration to New Hardware',
      '経理部ワークステーション新端末移行',
      '财务部员工电脑迁移至新设备',
    ),
    requesterId: 'bu_rina',
    requesterName: 'Bu Rina',
    requesterRole: L('Akuntan Senior', 'Senior Accountant', 'シニア会計士', '高级会计师'),
    department: L('Finance', 'Finance', '経理部', '财务部'),
    objective: L(
      'Memigrasikan workstation utama Finance (FIN-PC-02) ke perangkat baru tanpa kehilangan data laporan keuangan Q4 serta memastikan domain & jaringan siap pakai.',
      'Migrate Finance workstation FIN-PC-02 to refreshed hardware without losing Q4 accounting data and verify domain & network readiness.',
      '経理部端末FIN-PC-02のデータを保全しつつ新環境へ移行し、ドメインとネットワーク稼働を検証します。',
      '将财务部主力终端 FIN-PC-02 平滑迁移至新硬件，确保 Q4 财务数据零丢失并完成域与网络验证。',
    ),
    scope: L(
      'Diagnostik HWMonitor Pro untuk FIN-PC-02, verifikasi akun & inventaris di System Admin (AD), pemasangan fisik di Meja Finance 02, uji ping NetOps, dan serah terima ke Bu Rina.',
      'Run HWMonitor Pro diagnostics on FIN-PC-02, verify AD/inventory in System Admin, complete physical installation at Finance Desk 02, run NetOps ping test, and hand over to Bu Rina.',
      'HWMonitor Pro診断、System Admin確認、経理席02での物理作業、NetOps疎通検証、Bu Rinaへの引き渡し。',
      '在 HWMonitor Pro 诊断 FIN-PC-02、在系统管理核验域账号与资产、前往财务02号工位物理部署、NetOps 验证并向 Bu Rina 交付。',
    ),
    affectedDevices: ['finance_pc_02', 'it_workstation'],
    affectedLocations: [
      L('Meja Finance 02 (FIN-PC-02)', 'Finance Desk 02 (FIN-PC-02)', '経理席02 (FIN-PC-02)', '财务部工位02 (FIN-PC-02)'),
      L('Workstation IT (NusaOS)', 'IT Workstation (NusaOS)', 'IT端末 (NusaOS)', 'IT工作站 (NusaOS)'),
    ],
    durationHours: 6,
    repReward: 18,
    cyberXpReward: 0,
    bonusPayIdr: 500000,
    riskSummary: L(
      'Risiko Implementasi: Migrasi tanpa backup/audit HWMonitor berisiko menghilangkan profil aplikasi akuntansi & memicu penalti reputasi (-5 REP).',
      'Implementation Risk: Migrating without HWMonitor audit & AD check risks breaking accounting profiles and incurring reputation penalties (-5 REP).',
      '実施リスク：事前診断やAD確認なしで移行すると会計データ不整合や評価低下（-5 REP）を招きます。',
      '实施风险：未经硬件评估与域账号核验直接迁移可能导致财务配置损坏并扣除声誉（-5 REP）。',
    ),
    riskShortcutLabel: L(
      'Lewati Backup Profil & Langsung Ganti PC (Berisiko)',
      'Skip Profile Backup & Swap Immediately (Risky)',
      'バックアップを省略して即交換（高リスク）',
      '跳过配置备份直接换机（高风险）',
    ),
    riskConsequenceText: L(
      'Profil akuntansi Bu Rina sempat gagal sinkron karena backup dilewati! Anda harus memulihkan data manual dan menerima catatan evaluasi.',
      'Bu Rina’s accounting profile failed to sync because backup was skipped! Manual recovery required and evaluation penalty logged.',
      'バックアップ省略によりBu Rinaの会計プロファイル同期が失敗！手動復旧と減点が記録されました。',
      '跳过备份导致 Bu Rina 的财务配置同步失败！需手动恢复并记录了评估扣分。',
    ),
    stages: [
      {
        id: 'hw_audit',
        phaseTag: L('1. Audit Hardware', '1. HW Audit', '1. 機器診断', '1. 硬件审计'),
        title: L('Audit Kesehatan PC Lama di HWMonitor Pro', 'Audit Legacy PC Health in HWMonitor Pro', 'HWMonitor Proで旧PC健康診断', '在 HWMonitor Pro 核查旧机健康'),
        instruction: L(
          'Buka HWMonitor Pro di NusaOS, pilih FIN-PC-02 (Bu Rina), lalu klik Jalankan Diagnostik Lengkap.',
          'Open HWMonitor Pro in NusaOS, select FIN-PC-02 (Bu Rina), and run Full Diagnostics.',
          'NusaOSのHWMonitor ProでFIN-PC-02を選び、完全診断を実行してください。',
          '在 NusaOS 打开 HWMonitor Pro，选择 FIN-PC-02 (Bu Rina) 并运行完整诊断。',
        ),
        matchers: [{ event: 'hw_diag', targetId: 'finance_pc_02' }, { event: 'hw_diag' }],
        relatedApp: 'hardware',
      },
      {
        id: 'ad_verify',
        phaseTag: L('2. Persiapan AD', '2. AD Prep', '2. AD確認', '2. 域控准备'),
        title: L('Verifikasi Akun Domain & Inventaris di System Admin', 'Verify Domain Account & Inventory in System Admin', 'System AdminでADアカウント・資産確認', '在系统管理核验域账号与资产'),
        instruction: L(
          'Buka System Admin (AD) di NusaOS dan periksa/perbarui akses atau paket software untuk persiapan migrasi.',
          'Open System Admin (AD) in NusaOS and verify account permissions or deploy standard software updates.',
          'NusaOSのSystem Admin(AD)を開き、権限確認または標準ソフト更新を行ってください。',
          '打开 NusaOS 的系统管理 (AD)，核验账号权限或部署标准软件包。',
        ),
        matchers: [{ event: 'sysadmin_action' }, { event: 'sysadmin_deploy' }],
        relatedApp: 'sysadmin',
      },
      {
        id: 'phys_swap',
        phaseTag: L('3. Instalasi Fisik', '3. Physical Swap', '3. 現地設置', '3. 物理换机'),
        title: L('Pemasangan Workstation Baru di Meja Finance 02', 'Install New Workstation at Finance Desk 02', '経理席02に新ワークステーション設置', '在财务工位02安装新电脑'),
        instruction: L(
          'Datangi Meja Finance 02 (FIN-PC-02) di Ruang Finance dan selesaikan tahap pemasangan & pengecekan fisik proyek.',
          'Walk to Finance Desk 02 (FIN-PC-02) in Finance Room and complete the on-site physical migration action.',
          '経理部のFIN-PC-02へ移動し、現地移行チェックを実行してください。',
          '前往财务部 02 号工位 (FIN-PC-02) 并执行现场硬件迁移核验。',
        ),
        matchers: [{ event: 'device_project_work', targetId: 'finance_pc_02' }],
        targetDeviceId: 'finance_pc_02',
        onSiteActionLabel: L(
          'Pasang Unit Baru & Verifikasi Kabel/Boot FIN-PC-02',
          'Install New Unit & Verify FIN-PC-02 Boot/Cables',
          '新端末設置・配線と起動を確認 (FIN-PC-02)',
          '安装新机并核验 FIN-PC-02 接线与启动',
        ),
      },
      {
        id: 'net_validate',
        phaseTag: L('4. Validasi', '4. Validation', '4. 稼働検証', '4. 连通验证'),
        title: L('Validasi Koneksi & ERP di NetOps Tools', 'Validate Network & ERP Reachability in NetOps Tools', 'NetOps Toolsで接続・ERP疎通検証', '在 NetOps Tools 验证网络与 ERP'),
        instruction: L(
          'Jalankan Ping atau DNS Lookup di NetOps Tools untuk memastikan FIN-PC-02 terhubung ke server ERP & DNS kantor.',
          'Run Ping or DNS Lookup in NetOps Tools to confirm FIN-PC-02 reaches internal DNS & ERP servers.',
          'NetOps ToolsでPingまたはDNS参照を実行し、社内ERPへの接続を確認してください。',
          '在 NetOps Tools 运行 Ping 或 DNS 查询，确认 FIN-PC-02 正常访问内部服务。',
        ),
        matchers: [{ event: 'net_ping' }, { event: 'net_dns' }, { event: 'net_diag' }],
        relatedApp: 'network',
      },
      {
        id: 'handover',
        phaseTag: L('5. Serah Terima', '5. Handover', '5. 引き渡し', '5. 交付确认'),
        title: L('Serah Terima Workstation Baru ke Bu Rina', 'Hand Over New Workstation to Bu Rina', 'Bu Rinaへ新端末を引き渡し確認', '向 Bu Rina 交付新工作站'),
        instruction: L(
          'Bicara dengan Bu Rina di Divisi Finance untuk konfirmasi seluruh file keuangan & aplikasi siap digunakan.',
          'Talk to Bu Rina in Finance to confirm all financial files and apps are ready for use.',
          '経理部のBu Rinaと会話してデータ移行完了を確認してください。',
          '与财务部的 Bu Rina 对话，确认财务数据与应用一切正常。',
        ),
        matchers: [{ event: 'npc_project_confirm', targetId: 'bu_rina' }],
        targetNpcId: 'bu_rina',
      },
      {
        id: 'report',
        phaseTag: L('6. Laporan Proyek', '6. Final Report', '6. 完了報告', '6. 项目报告'),
        title: L('Kirim Laporan Migrasi Workstation', 'Submit Workstation Migration Report', '端末移行完了レポート提出', '提交电脑迁移结项报告'),
        instruction: L(
          'Pilih laporan hasil migrasi yang sesuai di bawah ini untuk menyelesaikan proyek.',
          'Choose the accurate migration outcome below to complete the project.',
          '正確な移行レポートを選択してプロジェクトを完了してください。',
          '选择准确的迁移结果报告以完成该项目。',
        ),
        matchers: [{ event: 'report_submitted' }],
        relatedApp: 'projects',
      },
    ],
    reportOptions: [
      {
        id: 'opt_ok',
        label: L(
          'Migrasi FIN-PC-02 selesai: hardware baru terpasang, akun AD & koneksi ERP tervalidasi, dan diterima baik oleh Bu Rina.',
          'FIN-PC-02 migration complete: new hardware installed, AD account & ERP connectivity validated, signed off by Bu Rina.',
          'FIN-PC-02移行完了：新端末設置・AD/ERP検証・Bu Rina承認をすべて完了。',
          'FIN-PC-02 迁移完成：新硬件就位，AD 账号与 ERP 连通性验证通过，已获 Bu Rina 签收。',
        ),
        correct: true,
      },
      {
        id: 'opt_wrong1',
        label: L(
          'Harddisk lama langsung dibuang tanpa memindahkan dokumen Finance.',
          'Old drive was discarded without transferring Finance documents.',
          '経理ファイルを移行せず旧HDDを廃棄しました。',
          '未迁移财务文档即直接报废旧硬盘。',
        ),
        correct: false,
      },
      {
        id: 'opt_wrong2',
        label: L(
          'Workstation dibiarkan offline agar menghemat bandwidth kantor.',
          'Workstation left offline to conserve office bandwidth.',
          '帯域節約のため端末をオフラインのままにしました。',
          '为节省带宽未将新电脑接入公司网络。',
        ),
        correct: false,
      },
    ],
  },
  {
    templateId: 'software_rollout',
    tier: 1,
    title: L(
      'Instalasi & Deployment Software Perusahaan (Marketing)',
      'Company Software Rollout & Deployment (Marketing)',
      '社内標準ソフトウェア一括導入（マーケティング部）',
      '企业软件统一安装与部署（市场部）',
    ),
    requesterId: 'pak_budi',
    requesterName: 'Pak Budi',
    requesterRole: L('Lead Digital Marketing', 'Digital Marketing Lead', 'デジタルマーケ責任者', '数字营销主管'),
    department: L('Marketing', 'Marketing', 'マーケティング部', '市场部'),
    objective: L(
      'Mendistribusikan paket resmi NusaOffice & DataPulse Studio versi terbaru ke tim Marketing sekaligus memastikan kepatuhan Endpoint Security.',
      'Deploy official NusaOffice & DataPulse Studio updates across Marketing while verifying Endpoint Security compliance.',
      'マーケティング部向けに公式ソフトウェア更新を配布し、エンドポイント保護の適合を確認します。',
      '向市场部统一部署官方版 NusaOffice 与 DataPulse Studio 更新，并核验终端安全合规。',
    ),
    scope: L(
      'Deploy paket resmi di System Admin, periksa fisik MKT-PC-03 / MKT-PC-01, pindai kepatuhan di Endpoint Security, lalu konfirmasi ke Pak Budi.',
      'Deploy signed packages in System Admin, inspect MKT-PC-03 / MKT-PC-01 physically, run Endpoint Security check, then confirm with Pak Budi.',
      'System Adminで署名済み配布、マーケ端末の現地確認、EDR保護チェック、Pak Budi承認。',
      '在系统管理部署官方签名包、现场核查市场部电脑、在终端安全验证合规，并向 Pak Budi 确认。',
    ),
    affectedDevices: ['marketing_pc_03', 'marketing_pc_01'],
    affectedLocations: [
      L('Divisi Marketing (MKT-PC-03 & MKT-PC-01)', 'Marketing Dept (MKT-PC-03 & MKT-PC-01)', 'マーケティング部 (MKT-PC-03/01)', '市场部 (MKT-PC-03 与 MKT-PC-01)'),
      L('NusaOS System Admin & Endpoint Security', 'NusaOS System Admin & Endpoint Security', 'NusaOS System Admin・EDR', 'NusaOS 系统管理与终端安全'),
    ],
    durationHours: 5,
    repReward: 17,
    cyberXpReward: 5,
    bonusPayIdr: 475000,
    riskSummary: L(
      'Risiko Implementasi: Deployment tanpa validasi lisensi/EDR dapat memicu konflik versi aplikasi atau peringatan keamanan (-5 REP).',
      'Implementation Risk: Rolling out unverified packages without EDR checks can cause app crashes or security alerts (-5 REP).',
      '実施リスク：EDR検証を省いた配布はアプリ異常終了やセキュリティ警告を招きます（-5 REP）。',
      '实施风险：跳过授权与 EDR 校验直接部署可能引发软件崩溃或安全告警（-5 REP）。',
    ),
    riskShortcutLabel: L(
      'Push Installer Tanpa Cek Lisensi & EDR (Berisiko)',
      'Push Unverified Installer Without EDR Check (Risky)',
      'EDR確認なしで一括強制配布（高リスク）',
      '跳过 EDR 校验强制推送安装包（高风险）',
    ),
    riskConsequenceText: L(
      'Beberapa PC Marketing gagal membuka DataPulse karena lisensi belum tervalidasi! Pak Budi mengeluh keterlambatan materi kampanye.',
      'Several Marketing PCs failed to launch DataPulse due to unverified licensing! Pak Budi flagged campaign delays.',
      'ライセンス未検証のためマーケ端末で起動エラーが発生！Pak Budiから遅延の報告がありました。',
      '因未校验许可，市场部多台电脑启动 DataPulse 失败！Pak Budi 反馈影响活动进度。',
    ),
    stages: [
      {
        id: 'deploy_sw',
        phaseTag: L('1. Deployment', '1. Deployment', '1. 配布実行', '1. 软件部署'),
        title: L('Deploy Paket Resmi di System Admin (AD)', 'Deploy Signed Package in System Admin (AD)', 'System Adminで公式パッケージ配布', '在系统管理部署官方软件包'),
        instruction: L(
          'Buka System Admin (AD) -> tab Software & Update lalu klik Deploy Resmi / Cek & Pasang Update.',
          'Open System Admin (AD) -> Software & Updates tab and click Deploy / Install Update.',
          'System Admin(AD)の「ソフト＆更新」タブで公式パッケージを配布してください。',
          '打开系统管理 (AD) -> 软件与更新标签页，点击官方部署或安装更新。',
        ),
        matchers: [{ event: 'sysadmin_deploy' }],
        relatedApp: 'sysadmin',
      },
      {
        id: 'phys_mkt',
        phaseTag: L('2. Verifikasi Fisik', '2. On-Site Check', '2. 現地確認', '2. 现场核验'),
        title: L('Verifikasi Instalasi di Meja Marketing', 'Verify Installation at Marketing Desk', 'マーケティング部端末で現地起動確認', '前往市场部工位核验安装'),
        instruction: L(
          'Datangi MKT-PC-03 (Mas Rizky) atau MKT-PC-01 (Mbak Nadia) di Ruang Marketing dan catat verifikasi proyek.',
          'Visit MKT-PC-03 (Mas Rizky) or MKT-PC-01 (Mbak Nadia) in Marketing and log the on-site rollout check.',
          'マーケティング部のMKT-PC-03またはMKT-PC-01で現地確認を記録してください。',
          '前往市场部检查 MKT-PC-03 或 MKT-PC-01 并记录现场部署核验。',
        ),
        matchers: [
          { event: 'device_project_work', targetId: 'marketing_pc_03' },
          { event: 'device_project_work', targetId: 'marketing_pc_01' },
        ],
        targetDeviceId: 'marketing_pc_03',
        onSiteActionLabel: L(
          'Uji Peluncuran & Lisensi Software di MKT-PC',
          'Verify Software Launch & License on MKT-PC',
          'MKT-PCでソフト起動・ライセンス確認',
          '核验 MKT-PC 软件启动与授权状态',
        ),
      },
      {
        id: 'edr_check',
        phaseTag: L('3. Validasi Keamanan', '3. Security Check', '3. 安全検証', '3. 安全校验'),
        title: L('Validasi Kepatuhan di Endpoint Security / Security Dashboard', 'Verify Compliance in Endpoint Security / Dashboard', 'Endpoint Securityで安全適合を検証', '在终端安全校验合规状态'),
        instruction: L(
          'Buka Endpoint Security (EDR) atau Security Dashboard dan jalankan pemindaian / pembaruan definisi keamanan.',
          'Open Endpoint Security (EDR) or Security Dashboard and run a host scan or definition update.',
          'Endpoint SecurityまたはSecurity Dashboardでスキャン・定義更新を実行してください。',
          '打开终端安全 (EDR) 或安全仪表板，运行主机扫描或更新病毒库。',
        ),
        matchers: [{ event: 'cyber_action' }, { event: 'cyber_vuln_scan' }],
        relatedApp: 'endpoint',
      },
      {
        id: 'confirm_mkt',
        phaseTag: L('4. Konfirmasi', '4. Sign-off', '4. 部署承認', '4. 部门确认'),
        title: L('Konfirmasi Rollout dengan Pak Budi / Mas Rizky', 'Confirm Rollout with Pak Budi / Mas Rizky', 'Pak Budi / Mas Rizkyへ完了確認', '向 Pak Budi / Mas Rizky 确认部署'),
        instruction: L(
          'Temui Pak Budi atau Mas Rizky di Ruang Marketing untuk memastikan aplikasi berjalan lancar.',
          'Speak with Pak Budi or Mas Rizky in Marketing to confirm the deployed software works smoothly.',
          'マーケティング部のPak BudiまたはMas Rizkyと会話して導入完了を確認してください。',
          '与市场部的 Pak Budi 或 Mas Rizky 对话确认软件运行正常。',
        ),
        matchers: [
          { event: 'npc_project_confirm', targetId: 'pak_budi' },
          { event: 'npc_project_confirm', targetId: 'mas_rizky' },
        ],
        targetNpcId: 'pak_budi',
      },
      {
        id: 'report',
        phaseTag: L('5. Laporan Proyek', '5. Final Report', '5. 完了報告', '5. 项目报告'),
        title: L('Kirim Laporan Deployment Software', 'Submit Software Rollout Report', 'ソフト導入完了レポート提出', '提交软件部署结项报告'),
        instruction: L(
          'Pilih laporan hasil deployment yang akurat di bawah ini.',
          'Select the accurate rollout summary below.',
          '下の正確な導入報告を選択してください。',
          '在下方选择准确的部署结果报告。',
        ),
        matchers: [{ event: 'report_submitted' }],
        relatedApp: 'projects',
      },
    ],
    reportOptions: [
      {
        id: 'opt_ok',
        label: L(
          'Paket software resmi ter-deploy ke Marketing, terverifikasi fisik & lulus pemeriksaan Endpoint Security.',
          'Signed company software deployed to Marketing, physically verified on-site, and cleared by Endpoint Security.',
          '公式パッケージをマーケ部へ配布し、現地起動確認およびEDR適合検証を完了。',
          '官方软件已部署至市场部，完成现场核验并通过终端安全合规检查。',
        ),
        correct: true,
      },
      {
        id: 'opt_wrong1',
        label: L(
          'Menginstal versi tidak berlisensi dari situs luar tanpa persetujuan IT.',
          'Installed unlicensed third-party builds from external sites without IT approval.',
          '外部サイトから未承認・無許可版を導入しました。',
          '未经批准从外部网站安装了未授权版本。',
        ),
        correct: false,
      },
      {
        id: 'opt_wrong2',
        label: L(
          'Menghapus seluruh antivirus agar software dapat dipasang lebih cepat.',
          'Disabled all endpoint antivirus agents to speed up installation.',
          '導入高速化のため全端末のウイルス対策を無効化しました。',
          '为加快安装速度卸载了全部终端杀毒软件。',
        ),
        correct: false,
      },
    ],
  },
  {
    templateId: 'meeting_av_setup',
    tier: 1,
    title: L(
      'Setup Ruang Meeting & Perangkat Presentasi Direksi',
      'Meeting Room AV & Executive Presentation Setup',
      '会議室AV・役員プレゼン機器セットアップ',
      '会议室及高管演示设备全套搭建',
    ),
    requesterId: 'maya',
    requesterName: 'Maya',
    requesterRole: L('Supervisor Operasional', 'Operations Supervisor', '運用スーパーバイザー', '运营主管'),
    department: L('Supervisor & Direksi', 'Supervisor & Executive', '運用・役員会議', '主管与高管会议'),
    objective: L(
      'Menyiapkan Layar Presentasi 65" (TV-MR01), HDMI Matrix Switcher, kondisi AC Ruang Meeting, dan kestabilan koneksi presentasi sebelum rapat penting.',
      'Prepare the 65" Presentation Display (TV-MR01), HDMI Matrix Switcher, Meeting Room AC comfort, and presentation network stability before the executive review.',
      '役員会議に向けて会議室65型ディスプレイ・HDMI切替器・空調・プレゼン通信を完全整備します。',
      '在重要会议前完成会议室 65 寸大屏 (TV-MR01)、HDMI 矩阵切换器、空调及演示网络调试。',
    ),
    scope: L(
      'Kalibrasi TV-MR01 & HDMI di Ruang Meeting, cek kondisi AC-MR01, validasi jaringan di NetOps Tools, lalu konfirmasi kesiapan ke Maya.',
      'Calibrate TV-MR01 & HDMI in Meeting Room, inspect AC-MR01, validate network in NetOps Tools, then confirm readiness with Maya.',
      '会議室TV-MR01調整、AC-MR01点検、NetOps疎通テスト、Mayaへの準備完了報告。',
      '调试会议室 TV-MR01 与 HDMI、检查空调 AC-MR01、在 NetOps 验证网络并向 Maya 确认就绪。',
    ),
    affectedDevices: ['meeting_tv', 'meeting_ac'],
    affectedLocations: [
      L('Ruang Meeting (TV-MR01 & AC-MR01)', 'Meeting Room (TV-MR01 & AC-MR01)', '会議室 (TV-MR01 / AC-MR01)', '会议室 (TV-MR01 与 AC-MR01)'),
      L('Ruang Supervisor (Maya)', 'Supervisor Office (Maya)', 'スーパーバイザー室 (Maya)', '主管室 (Maya)'),
    ],
    durationHours: 4,
    repReward: 15,
    cyberXpReward: 0,
    bonusPayIdr: 400000,
    riskSummary: L(
      'Risiko Implementasi: Tidak menguji sinyal HDMI & jaringan sebelum rapat dapat menyebabkan layar gelap saat presentasi direksi (-5 REP).',
      'Implementation Risk: Skipping HDMI signal and network tests can cause a blank display during the executive presentation (-5 REP).',
      '実施リスク：HDMI信号と通信の事前検証を怠ると会議中に画面が映らなくなります（-5 REP）。',
      '实施风险：跳过 HDMI 信号与网络测试可能导致高管演示中途黑屏（-5 REP）。',
    ),
    riskShortcutLabel: L(
      'Tandai Ruang Meeting Siap Tanpa Tes Sinyal (Berisiko)',
      'Mark Room Ready Without Signal Test (Risky)',
      '信号テストなしで準備完了にする（高リスク）',
      '未测信号直接标记会议室就绪（高风险）',
    ),
    riskConsequenceText: L(
      'Saat uji coba presentasi, layar TV-MR01 sempat No Signal karena input HDMI-2 belum dikalibrasi! Maya memberi catatan teguran.',
      'During the rehearsal, TV-MR01 showed No Signal because HDMI-2 was uncalibrated! Maya logged a reprimand.',
      'リハーサル中にHDMI-2未設定で画面が映らず、Mayaから注意を受けました。',
      '预演时因 HDMI-2 未校准导致大屏无信号！Maya 记录了一次批评。',
    ),
    stages: [
      {
        id: 'av_tv',
        phaseTag: L('1. Setup AV', '1. AV Setup', '1. AV設定', '1. 音视频调试'),
        title: L('Kalibrasi Layar 65" TV-MR01 & Input HDMI', 'Calibrate 65" TV-MR01 & HDMI Input', '会議室65型TV-MR01・HDMI調整', '校准会议室 65 寸大屏与 HDMI'),
        instruction: L(
          'Pergi ke Ruang Meeting, buka panel Layar Presentasi 65" (TV-MR01), dan jalankan kalibrasi proyek.',
          'Go to the Meeting Room, interact with the 65" Presentation Display (TV-MR01), and run the project calibration.',
          '会議室のTV-MR01を操作し、プロジェクト用HDMI校正を実行してください。',
          '前往会议室操作 65 寸演示大屏 (TV-MR01) 并执行项目信号校准。',
        ),
        matchers: [{ event: 'device_project_work', targetId: 'meeting_tv' }],
        targetDeviceId: 'meeting_tv',
        onSiteActionLabel: L(
          'Kalibrasi Input HDMI-2 & Uji Resolusi 4K TV-MR01',
          'Calibrate HDMI-2 Input & Test 4K Signal on TV-MR01',
          'TV-MR01のHDMI-2入力と4K表示を校正',
          '校准 TV-MR01 的 HDMI-2 输入并测试 4K 信号',
        ),
      },
      {
        id: 'av_ac',
        phaseTag: L('2. Cek Ruang', '2. Room Check', '2. 環境点検', '2. 环境核查'),
        title: L('Cek Kesiapan Unit AC Ruang Meeting (AC-MR01)', 'Verify Meeting Room AC Readiness (AC-MR01)', '会議室エアコン (AC-MR01) 状態確認', '检查会议室空调 (AC-MR01) 状态'),
        instruction: L(
          'Periksa AC-MR01 di Ruang Meeting untuk memastikan tidak ada alarm / suhu ruang siap dipakai rapat.',
          'Inspect AC-MR01 in the Meeting Room to ensure cooling & airflow are ready for the meeting.',
          '会議室のAC-MR01を点検し、稼働状態を確認してください。',
          '检查会议室空调 AC-MR01，确认制冷与风量满足会议需求。',
        ),
        matchers: [
          { event: 'device_project_work', targetId: 'meeting_ac' },
          { event: 'device_interact', targetId: 'meeting_ac' },
        ],
        targetDeviceId: 'meeting_ac',
        onSiteActionLabel: L(
          'Catat Kondisi Suhu & Airflow AC-MR01 Siap Rapat',
          'Log AC-MR01 Temp & Airflow Ready for Meeting',
          'AC-MR01の温度・風量OKを記録',
          '记录 AC-MR01 温度与送风就绪',
        ),
      },
      {
        id: 'av_net',
        phaseTag: L('3. Uji Koneksi', '3. Net Test', '3. 通信テスト', '3. 网络测试'),
        title: L('Uji Koneksi Presentasi di NetOps Tools', 'Validate Presentation Connectivity in NetOps Tools', 'NetOps Toolsで会議通信を検証', '在 NetOps Tools 验证会议网络'),
        instruction: L(
          'Buka NetOps Tools di NusaOS dan jalankan Ping / Diagnosa Koneksi untuk memastikan video call lancar.',
          'Open NetOps Tools in NusaOS and run Ping or Connection Diagnostics to verify smooth video conferencing.',
          'NetOps ToolsでPingまたは接続診断を実行し、Web会議の通信品質を確認してください。',
          '在 NetOps Tools 运行 Ping 或网络诊断，确保视频会议流畅。',
        ),
        matchers: [{ event: 'net_ping' }, { event: 'net_diag' }],
        relatedApp: 'network',
      },
      {
        id: 'confirm_maya',
        phaseTag: L('4. Konfirmasi', '4. Sign-off', '4. 完了確認', '4. 主管确认'),
        title: L('Konfirmasi Kesiapan Ruang Meeting ke Maya', 'Confirm Meeting Room Readiness with Maya', 'Mayaへ会議室準備完了を報告', '向 Maya 确认会议室已就绪'),
        instruction: L(
          'Temui Maya di Ruang Supervisor untuk konfirmasi bahwa Ruang Meeting siap dipakai presentasi.',
          'Speak with Maya in the Supervisor Office to confirm the Meeting Room is ready.',
          'スーパーバイザー室のMayaと会話して会議室セットアップ完了を報告してください。',
          '前往主管室与 Maya 对话确认会议室演示环境就绪。',
        ),
        matchers: [{ event: 'npc_project_confirm', targetId: 'maya' }],
        targetNpcId: 'maya',
      },
      {
        id: 'report',
        phaseTag: L('5. Laporan Proyek', '5. Final Report', '5. 完了報告', '5. 项目报告'),
        title: L('Kirim Laporan Setup Ruang Meeting', 'Submit Meeting Room Setup Report', '会議室セットアップ完了報告', '提交会议室搭建结项报告'),
        instruction: L(
          'Pilih laporan hasil setup yang akurat di bawah ini.',
          'Choose the accurate setup report below.',
          '正確な完了報告を選択してください。',
          '在下方选择准确的搭建结果报告。',
        ),
        matchers: [{ event: 'report_submitted' }],
        relatedApp: 'projects',
      },
    ],
    reportOptions: [
      {
        id: 'opt_ok',
        label: L(
          'TV-MR01 terkalibrasi ke HDMI-2, AC-MR01 dicek siap, koneksi presentasi teruji via NetOps, dan disetujui Maya.',
          'TV-MR01 calibrated to HDMI-2, AC-MR01 checked, presentation connectivity verified in NetOps, and approved by Maya.',
          'TV-MR01のHDMI-2校正・空調確認・通信検証を完了し、Mayaの承認を取得。',
          '已完成 TV-MR01 的 HDMI-2 校准、空调巡检与 NetOps 网络验证，并获 Maya 验收。',
        ),
        correct: true,
      },
      {
        id: 'opt_wrong1',
        label: L(
          'Kabel HDMI dilepas dan peserta rapat diminta melihat layar laptop masing-masing.',
          'Removed HDMI cabling and asked attendees to look at their own laptops.',
          'HDMIを外し各自のノートPCで見るよう案内しました。',
          '拔除了 HDMI 线并要求与会者各自查看笔记本电脑。',
        ),
        correct: false,
      },
      {
        id: 'opt_wrong2',
        label: L(
          'Ruang Meeting dikunci karena televisi tidak memiliki tombol daya.',
          'Locked the Meeting Room because the display had no power switch.',
          '電源ボタンが見つからないため会議室を施錠しました。',
          '因未找到大屏电源键而锁闭了会议室。',
        ),
        correct: false,
      },
    ],
  },
  {
    templateId: 'wifi_expansion',
    tier: 1,
    title: L(
      'Penambahan Access Point & Optimasi Cakupan Wi-Fi',
      'Access Point Expansion & Wi-Fi Coverage Optimization',
      'アクセスポイント増設・Wi-Fiカバレッジ改善',
      '新增无线接入点与 Wi-Fi 覆盖优化',
    ),
    requesterId: 'pak_agus',
    requesterName: 'Pak Agus',
    requesterRole: L('Koordinator Operasional', 'Operations Coordinator', '運用コーディネーター', '运营协调员'),
    department: L('Operasional', 'Operations', '運用部', '运营部'),
    objective: L(
      'Menghilangkan dead-zone sinyal Wi-Fi di Koridor & Ruang Meeting dengan tuning channel 5GHz AP-CORP-01 dan verifikasi uplink PoE di Ruang Server.',
      'Eliminate Wi-Fi dead zones across Corridor & Meeting Room by tuning AP-CORP-01 5GHz channels and validating Server Room PoE uplinks.',
      'AP-CORP-01の5GHzチャネル最適化とサーバールームPoEアップリンク確認でWi-Fi死角を解消します。',
      '通过优化 AP-CORP-01 的 5GHz 信道并核验机房 PoE 上行链路，消除走廊与会议室 Wi-Fi 盲区。',
    ),
    scope: L(
      'Inspeksi fisik AP-CORP-01 di Koridor Utama, cek uplink SW-01 di Ruang Server, jalankan Trace & Ping di NetOps Tools, lalu konfirmasi ke Pak Agus.',
      'Inspect AP-CORP-01 in Main Corridor, check SW-01 uplink in Server Room, run Trace & Ping in NetOps Tools, then confirm with Pak Agus.',
      '廊下AP-CORP-01点検、SW-01アップリンク確認、NetOpsトレース/Ping検証、Pak Agus確認。',
      '现场检查主走廊 AP-CORP-01、核查机房 SW-01 上行、在 NetOps 运行追踪与 Ping 测试并向 Pak Agus 确认。',
    ),
    affectedDevices: ['wifi_router', 'server_rack_core'],
    affectedLocations: [
      L('Koridor Utama (AP-CORP-01)', 'Main Corridor (AP-CORP-01)', 'メイン廊下 (AP-CORP-01)', '主走廊 (AP-CORP-01)'),
      L('Ruang Server (Core Switch SW-01)', 'Server Room (Core Switch SW-01)', 'サーバールーム (SW-01)', '服务器机房 (SW-01)'),
    ],
    durationHours: 6,
    repReward: 18,
    cyberXpReward: 0,
    bonusPayIdr: 520000,
    riskSummary: L(
      'Risiko Implementasi: Pengaturan channel tumpang tindih tanpa survei AP akan membuat Wi-Fi kantor sering putus-nyambung (-5 REP).',
      'Implementation Risk: Overlapping channel configs without AP site survey cause recurring Wi-Fi drops (-5 REP).',
      '実施リスク：現地調査なしでチャネル設定するとWi-Fi干渉と切断が多発します（-5 REP）。',
      '实施风险：未经现场勘测盲目调频会导致同频干扰和 Wi-Fi 频繁掉线（-5 REP）。',
    ),
    riskShortcutLabel: L(
      'Naikkan Transmit Power Maksimal Tanpa Survey (Berisiko)',
      'Max Out TX Power Without Site Survey (Risky)',
      '調査なしで送信出力を最大固定（高リスク）',
      '未经勘测强行拉满发射功率（高风险）',
    ),
    riskConsequenceText: L(
      'Transmit power berlebihan memicu interferensi co-channel di koridor! Pengguna laptop mengeluh koneksi terputus.',
      'Excessive TX power triggered co-channel interference in the corridor! Laptop users reported disconnects.',
      '過剰出力により廊下でチャネル干渉が発生！ノートPCの接続断が相次ぎました。',
      '发射功率过高引发走廊同频干扰！多名员工反馈笔记本 Wi-Fi 断连。',
    ),
    stages: [
      {
        id: 'wifi_ap',
        phaseTag: L('1. Survei AP', '1. AP Survey', '1. AP調査', '1. AP勘测'),
        title: L('Survei & Tuning Access Point AP-CORP-01', 'Survey & Tune Access Point AP-CORP-01', 'AP-CORP-01 現地調査・チャネル調整', '现场勘测并调优 AP-CORP-01'),
        instruction: L(
          'Pergi ke Koridor Utama (AP-CORP-01) dan lakukan survei cakupan & optimasi channel proyek.',
          'Head to Main Corridor (AP-CORP-01) and complete the on-site coverage survey & channel tuning.',
          'メイン廊下のAP-CORP-01でカバレッジ調査とチャネル最適化を実行してください。',
          '前往主走廊操作 AP-CORP-01 完成覆盖勘测与信道优化。',
        ),
        matchers: [{ event: 'device_project_work', targetId: 'wifi_router' }],
        targetDeviceId: 'wifi_router',
        onSiteActionLabel: L(
          'Kalibrasi Channel 5GHz & Cakupan AP-CORP-01',
          'Calibrate 5GHz Channel & Coverage on AP-CORP-01',
          'AP-CORP-01の5GHzチャネル・電波範囲を最適化',
          '优化 AP-CORP-01 的 5GHz 信道与覆盖范围',
        ),
      },
      {
        id: 'wifi_uplink',
        phaseTag: L('2. Uplink Server', '2. Server Uplink', '2. 上位回線', '2. 机房上行'),
        title: L('Verifikasi Port PoE Uplink di Core Switch SW-01', 'Verify PoE Uplink Port on Core Switch SW-01', 'SW-01のPoEアップリンクポート確認', '核验核心交换机 SW-01 的 PoE 上行'),
        instruction: L(
          'Periksa Core Switch SW-01 di Ruang Server (fisik atau via NetOps Switch Matrix) untuk memastikan uplink VLAN 30 stabil.',
          'Check Core Switch SW-01 in Server Room (physically or via NetOps Switch Matrix) to verify VLAN 30 uplink.',
          'サーバールームのSW-01またはNetOpsスイッチ画面でVLAN 30アップリンクを確認してください。',
          '检查机房 SW-01（现场或通过 NetOps 端口矩阵）确认 VLAN 30 上行稳定。',
        ),
        matchers: [
          { event: 'device_project_work', targetId: 'server_rack_core' },
          { event: 'device_interact', targetId: 'server_rack_core' },
          { event: 'net_switch_port' },
        ],
        targetDeviceId: 'server_rack_core',
        relatedApp: 'network',
        onSiteActionLabel: L(
          'Verifikasi Port PoE Uplink VLAN 30 di SW-01',
          'Verify VLAN 30 PoE Uplink on SW-01',
          'SW-01のVLAN 30 PoEアップリンクを確認',
          '核验 SW-01 的 VLAN 30 PoE 上行端口',
        ),
      },
      {
        id: 'wifi_test',
        phaseTag: L('3. Pengujian', '3. Validation', '3. 疎通検証', '3. 连通测试'),
        title: L('Uji Ping & Trace Jalur di NetOps Tools', 'Run Ping & Path Trace in NetOps Tools', 'NetOps ToolsでPing・経路トレース', '在 NetOps Tools 运行 Ping 与路径追踪'),
        instruction: L(
          'Jalankan Ping atau Trace Jalur LAN di NetOps Tools untuk memverifikasi zero packet loss.',
          'Run Ping or LAN Trace in NetOps Tools to confirm zero packet loss.',
          'NetOps ToolsでPingまたは経路トレースを実行し、パケットロス0%を確認してください。',
          '在 NetOps Tools 运行 Ping 或路径追踪，确认零丢包。',
        ),
        matchers: [{ event: 'net_ping' }, { event: 'net_trace' }, { event: 'net_diag' }],
        relatedApp: 'network',
      },
      {
        id: 'confirm_agus',
        phaseTag: L('4. Konfirmasi', '4. Sign-off', '4. 完了確認', '4. 运营确认'),
        title: L('Konfirmasi Sinyal Wi-Fi ke Pak Agus', 'Confirm Wi-Fi Signal Quality with Pak Agus', 'Pak AgusへWi-Fi改善を報告', '向 Pak Agus 确认 Wi-Fi 信号改善'),
        instruction: L(
          'Temui Pak Agus (Koordinator Operasional) di area kantor untuk konfirmasi cakupan Wi-Fi.',
          'Find Pak Agus (Operations Coordinator) on the office floor to confirm Wi-Fi coverage.',
          'Pak Agus（運用コーディネーター）と会話してWi-Fi改善を確認してください。',
          '在办公区找到 Pak Agus（运营协调员）确认无线覆盖改善情况。',
        ),
        matchers: [{ event: 'npc_project_confirm', targetId: 'pak_agus' }],
        targetNpcId: 'pak_agus',
      },
      {
        id: 'report',
        phaseTag: L('5. Laporan Proyek', '5. Final Report', '5. 完了報告', '5. 项目报告'),
        title: L('Kirim Laporan Optimasi Wi-Fi Kantor', 'Submit Office Wi-Fi Optimization Report', 'Wi-Fi最適化完了レポート提出', '提交 Wi-Fi 优化结项报告'),
        instruction: L(
          'Pilih ringkasan laporan proyek yang akurat di bawah ini.',
          'Choose the accurate project report summary below.',
          '下の正確なプロジェクト完了報告を選択してください。',
          '在下方选择准确的项目结项报告。',
        ),
        matchers: [{ event: 'report_submitted' }],
        relatedApp: 'projects',
      },
    ],
    reportOptions: [
      {
        id: 'opt_ok',
        label: L(
          'AP-CORP-01 dioptimasi pada channel 5GHz non-tumpang tindih, uplink PoE VLAN 30 terverifikasi, dan uji NetOps lulus.',
          'AP-CORP-01 tuned to non-overlapping 5GHz channel, VLAN 30 PoE uplink verified, and NetOps validation passed.',
          'AP-CORP-01の5GHz最適化・VLAN 30 PoE確認・NetOps検証を完了。',
          '已完成 AP-CORP-01 5GHz 非重叠信道优化、VLAN 30 PoE 上行核验及 NetOps 测试。',
        ),
        correct: true,
      },
      {
        id: 'opt_wrong1',
        label: L(
          'Wi-Fi kantor dimatikan total agar semua karyawan memakai kabel LAN saja.',
          'Disabled office Wi-Fi entirely so everyone uses wired Ethernet only.',
          '社内Wi-Fiを完全停止し有線LANのみにしました。',
          '已彻底关闭公司 Wi-Fi，要求全员仅使用有线网络。',
        ),
        correct: false,
      },
      {
        id: 'opt_wrong2',
        label: L(
          'Password Wi-Fi dihapus menjadi jaringan terbuka tanpa enkripsi.',
          'Removed Wi-Fi encryption and switched to an open network.',
          'Wi-Fi暗号化を解除してオープンネットワークにしました。',
          '移除了 Wi-Fi 密码并改为无加密开放网络。',
        ),
        correct: false,
      },
    ],
  },
  {
    templateId: 'asset_inventory_refresh',
    tier: 1,
    title: L(
      'Inventarisasi Perangkat IT & Penggantian Komponen Lama',
      'IT Asset Inventory & Aging Hardware Refresh',
      'IT資産棚卸し・老朽化パーツ交換',
      'IT 资产盘点与老旧硬件更新',
    ),
    requesterId: 'pak_dodi',
    requesterName: 'Pak Dodi',
    requesterRole: L('Koordinator HRD', 'HRD Coordinator', '人事コーディネーター', '人事部协调员'),
    department: L('HRD & Aset Umum', 'HRD & General Assets', '人事・資産管理', '人事与资产管理'),
    objective: L(
      'Mendata ulang aset fisik workstation HRD & printer bersama, mengaudit kesehatan SSD/RAM di HWMonitor Pro, dan memperbarui catatan inventaris di System Admin.',
      'Re-audit physical HRD workstation & shared printer assets, inspect SSD/RAM health in HWMonitor Pro, and update System Admin inventory.',
      '人事部端末と共有複合機の物理棚卸し、HWMonitor Pro健康監査、System Admin台帳更新を行います。',
      '实地盘点人事部电脑与共享复合机，在 HWMonitor Pro 审计硬盘与内存健康，并更新系统管理台账。',
    ),
    scope: L(
      'Inspeksi fisik HRD-PC-01 & Printer MFP-01, jalankan diagnostik di HWMonitor Pro, perbarui inventaris di System Admin, lalu lapor ke Pak Dodi.',
      'Inspect HRD-PC-01 & Shared Printer MFP-01 physically, run HWMonitor Pro diagnostics, update System Admin inventory, then sign off with Pak Dodi.',
      'HRD-PC-01・MFP-01の物理点検、HWMonitor Pro診断、System Admin更新、Pak Dodi確認。',
      '现场核查 HRD-PC-01 与复合机 MFP-01、运行 HWMonitor Pro 诊断、更新系统管理台账并向 Pak Dodi 汇报。',
    ),
    affectedDevices: ['hrd_pc_01', 'shared_printer'],
    affectedLocations: [
      L('Divisi HRD (HRD-PC-01)', 'HRD Dept (HRD-PC-01)', '人事部 (HRD-PC-01)', '人事部 (HRD-PC-01)'),
      L('Area Printer Bersama (MFP-01)', 'Shared Printer Area (MFP-01)', '共有プリンターエリア (MFP-01)', '共享打印区 (MFP-01)'),
    ],
    durationHours: 8,
    repReward: 20,
    cyberXpReward: 0,
    bonusPayIdr: 600000,
    riskSummary: L(
      'Risiko Implementasi: Mengisi data inventaris tanpa pengecekan fisik menyebabkan selisih serial aset saat audit HRD (-5 REP).',
      'Implementation Risk: Filing inventory numbers without physical inspection causes serial mismatches during HRD audit (-5 REP).',
      '実施リスク：現物確認なしで台帳更新すると人事監査で資産不一致が発生します（-5 REP）。',
      '实施风险：未实地核查直接填报资产台账会在人事审计中造成序列号不符（-5 REP）。',
    ),
    riskShortcutLabel: L(
      'Salin Data Inventaris Lama Tanpa Cek Fisik (Berisiko)',
      'Copy Last Quarter Inventory Without Physical Check (Risky)',
      '現物確認せず前期台帳をコピー（高リスク）',
      '不经现场核查直接复制旧台账（高风险）',
    ),
    riskConsequenceText: L(
      'Audit HRD menemukan 2 nomor seri perangkat tidak cocok karena data lama langsung disalin! Pak Dodi meminta audit ulang.',
      'HRD audit flagged 2 mismatched asset serials from copied legacy data! Pak Dodi requested a re-audit.',
      '人事監査でシリアル番号不一致が2件発覚！Pak Dodiから再監査を指示されました。',
      '人事审计发现 2 台设备序列号与旧台账不符！Pak Dodi 要求重新核查。',
    ),
    stages: [
      {
        id: 'inv_hrd',
        phaseTag: L('1. Audit HRD', '1. HRD Audit', '1. 人事端末点検', '1. 人事部盘点'),
        title: L('Inspeksi Fisik & Serial Aset di HRD-PC-01', 'Physical Asset & Serial Inspection on HRD-PC-01', 'HRD-PC-01の物理資産・シリアル確認', '现场盘点 HRD-PC-01 资产编号'),
        instruction: L(
          'Datangi Divisi HRD (HRD-PC-01) dan catat nomor seri & kondisi komponen fisik proyek.',
          'Walk to HRD Dept (HRD-PC-01) and log the asset serial & physical component condition.',
          '人事部のHRD-PC-01へ移動し、資産タグと物理状態を記録してください。',
          '前往人事部检查 HRD-PC-01 并登记资产序列号与硬件状态。',
        ),
        matchers: [{ event: 'device_project_work', targetId: 'hrd_pc_01' }],
        targetDeviceId: 'hrd_pc_01',
        onSiteActionLabel: L(
          'Catat Tag Aset & Kondisi RAM/SSD HRD-PC-01',
          'Log Asset Tag & RAM/SSD Health on HRD-PC-01',
          'HRD-PC-01の資産タグ・RAM/SSD状態を記録',
          '登记 HRD-PC-01 资产标签与内存/硬盘状态',
        ),
      },
      {
        id: 'inv_printer',
        phaseTag: L('2. Audit Printer', '2. Printer Audit', '2. 複合機点検', '2. 复合机盘点'),
        title: L('Inspeksi Aset Printer Bersama MFP-01', 'Inspect Shared Printer MFP-01 Asset', '共有複合機MFP-01の資産点検', '现场盘点共享复合机 MFP-01'),
        instruction: L(
          'Datangi Area Printer Bersama (MFP-01) dan catat status toner, roller, serta tag inventarisnya.',
          'Head to Shared Printer Area (MFP-01) and log toner, roller condition, and asset tag.',
          '共有プリンターエリアのMFP-01で消耗品状態と資産タグを記録してください。',
          '前往共享打印区核查 MFP-01 耗材状态与资产标签。',
        ),
        matchers: [{ event: 'device_project_work', targetId: 'shared_printer' }],
        targetDeviceId: 'shared_printer',
        onSiteActionLabel: L(
          'Catat Tag Inventaris & Kesehatan Roller MFP-01',
          'Log MFP-01 Inventory Tag & Roller Health',
          'MFP-01の資産タグ・ローラー状態を記録',
          '登记 MFP-01 资产标签与搓纸轮健康',
        ),
      },
      {
        id: 'inv_hw',
        phaseTag: L('3. Audit HWMonitor', '3. HW Audit', '3. 診断確認', '3. 硬件诊断'),
        title: L('Validasi Kesehatan Hardware di HWMonitor Pro', 'Validate Hardware Health in HWMonitor Pro', 'HWMonitor Proでハードウェア健康検証', '在 HWMonitor Pro 验证硬件健康'),
        instruction: L(
          'Buka HWMonitor Pro di NusaOS dan jalankan Diagnostik Lengkap untuk mencatat persentase kesehatan SSD.',
          'Open HWMonitor Pro in NusaOS and run Full Diagnostics to log SSD health telemetry.',
          'NusaOSのHWMonitor Proで完全診断を実行し、SSD健康度を記録してください。',
          '打开 NusaOS 的 HWMonitor Pro 运行完整诊断以记录 SSD 健康度。',
        ),
        matchers: [{ event: 'hw_diag' }],
        relatedApp: 'hardware',
      },
      {
        id: 'inv_sa',
        phaseTag: L('4. Update Inventaris', '4. Update Ledger', '4. 台帳更新', '4. 更新台账'),
        title: L('Perbarui Catatan di System Admin (AD)', 'Update Records in System Admin (AD)', 'System Adminで資産・パッチ更新', '在系统管理更新资产记录'),
        instruction: L(
          'Buka System Admin (AD) di NusaOS dan jalankan pembaruan paket / sinkronisasi akun atau inventaris.',
          'Open System Admin (AD) in NusaOS and run an update deployment or account/inventory sync.',
          'System Admin(AD)でパッケージ更新またはアカウント同期を実行してください。',
          '在系统管理 (AD) 中执行软件更新或账号/台账同步。',
        ),
        matchers: [{ event: 'sysadmin_deploy' }, { event: 'sysadmin_action' }],
        relatedApp: 'sysadmin',
      },
      {
        id: 'confirm_dodi',
        phaseTag: L('5. Konfirmasi HRD', '5. HRD Sign-off', '5. 人事部承認', '5. 人事部确认'),
        title: L('Konfirmasi Hasil Inventarisasi ke Pak Dodi', 'Confirm Asset Inventory with Pak Dodi', 'Pak Dodiへ棚卸し完了を報告', '向 Pak Dodi 确认资产盘点结果'),
        instruction: L(
          'Bicara dengan Pak Dodi di Divisi HRD untuk menyerahkan hasil audit aset IT.',
          'Talk to Pak Dodi in HRD to sign off on the IT asset inventory audit.',
          '人事部のPak Dodiと会話して棚卸し結果の承認を得てください。',
          '与人事部的 Pak Dodi 对话确认 IT 资产盘点报告。',
        ),
        matchers: [{ event: 'npc_project_confirm', targetId: 'pak_dodi' }],
        targetNpcId: 'pak_dodi',
      },
      {
        id: 'report',
        phaseTag: L('6. Laporan Proyek', '6. Final Report', '6. 完了報告', '6. 项目报告'),
        title: L('Kirim Laporan Inventarisasi & Refresh Aset', 'Submit Asset Inventory & Refresh Report', 'IT資産棚卸し完了レポート提出', '提交资产盘点与更新报告'),
        instruction: L(
          'Pilih laporan hasil inventarisasi yang akurat di bawah ini.',
          'Select the accurate inventory report below.',
          '下の正確な棚卸し報告を選択してください。',
          '在下方选择准确的资产盘点报告。',
        ),
        matchers: [{ event: 'report_submitted' }],
        relatedApp: 'projects',
      },
    ],
    reportOptions: [
      {
        id: 'opt_ok',
        label: L(
          'Aset fisik HRD-PC-01 & MFP-01 terverifikasi, telemetri SSD tercatat di HWMonitor Pro, dan inventaris System Admin diperbarui.',
          'HRD-PC-01 & MFP-01 physically audited, SSD telemetry logged in HWMonitor Pro, and System Admin inventory updated.',
          'HRD-PC-01・MFP-01の現物監査、HWMonitor診断、System Admin台帳更新をすべて完了。',
          '已完成 HRD-PC-01 与 MFP-01 实地盘点、HWMonitor 健康记录及系统管理台账更新。',
        ),
        correct: true,
      },
      {
        id: 'opt_wrong1',
        label: L(
          'Seluruh perangkat kantor dinyatakan hilang tanpa pemeriksaan ruangan.',
          'Marked all office hardware missing without inspecting any room.',
          '巡回せずに全社機器を紛失扱いとしました。',
          '未经任何房间核查即登记全部设备遗失。',
        ),
        correct: false,
      },
      {
        id: 'opt_wrong2',
        label: L(
          'Penggantian komponen dibatalkan karena tidak ada aplikasi inventaris.',
          'Canceled refresh claiming no inventory tool exists.',
          '管理ツールが存在しないため棚卸しを中止しました。',
          '声称没有台账系统并取消了硬件更新。',
        ),
        correct: false,
      },
    ],
  },
  {
    templateId: 'server_backup_maintenance',
    tier: 2,
    title: L(
      'Maintenance Server, Pendingin CRAC & Verifikasi Backup',
      'Server Maintenance, CRAC Cooling & Backup Verification',
      'サーバー保守・CRAC冷却点検・バックアップ検証',
      '服务器维护、精密空调巡检与备份核验',
    ),
    requesterId: 'mas_arif',
    requesterName: 'Mas Arif',
    requesterRole: L('Senior IT Support / Koordinator', 'Senior IT Support / Dispatcher', 'シニアITサポート', '高级IT支持协调员'),
    department: L('IT Infrastruktur', 'IT Infrastructure', 'ITインフラ', 'IT 基础设施'),
    objective: L(
      'Melakukan pemeliharaan preventif Ruang Server: audit suhu CRAC-01, pengecekan UPS/Rak SW-01, serta validasi log sistem & backup di Event Viewer.',
      'Perform preventive Server Room maintenance: audit CRAC-01 cooling, inspect SW-01/UPS rack status, and validate system & backup logs in Event Viewer.',
      'サーバールームの予防保守としてCRAC-01冷却・SW-01/UPS点検およびEvent Viewerのバックアップログ検証を実施します。',
      '执行机房预防性维护：巡检 CRAC-01 制冷、核查 SW-01/UPS 机柜状态，并在事件查看器验证系统与备份日志。',
    ),
    scope: L(
      'Inspeksi CRAC-01 & SW-01 di Ruang Server, periksa log di Event Viewer, jalankan HWMonitor Pro, lalu konfirmasi ke Mas Arif.',
      'Inspect CRAC-01 & SW-01 in Server Room, verify Event Viewer logs, run HWMonitor Pro, then confirm with Mas Arif.',
      'サーバールームのCRAC-01・SW-01点検、Event Viewer確認、HWMonitor Pro診断、Mas Arif承認。',
      '现场巡检机房 CRAC-01 与 SW-01、核查事件查看器日志、运行 HWMonitor Pro 并向 Mas Arif 确认。',
    ),
    affectedDevices: ['server_cooling', 'server_rack_core'],
    affectedLocations: [
      L('Ruang Server (CRAC-01 & Rak SW-01)', 'Server Room (CRAC-01 & Rack SW-01)', 'サーバールーム (CRAC-01 / SW-01)', '服务器机房 (CRAC-01 与 SW-01)'),
      L('NusaOS Event Viewer & HWMonitor Pro', 'NusaOS Event Viewer & HWMonitor Pro', 'NusaOS Event Viewer・HWMonitor', 'NusaOS 事件查看器与硬件监控'),
    ],
    durationHours: 6,
    repReward: 22,
    cyberXpReward: 8,
    bonusPayIdr: 650000,
    riskSummary: L(
      'Risiko Implementasi: Melewati pemeriksaan log backup & suhu CRAC dapat menyembunyikan kegagalan snapshot malam hari dan overheating (-6 REP).',
      'Implementation Risk: Skipping backup log & CRAC checks can leave nightly snapshot failures or thermal drift undetected (-6 REP).',
      '実施リスク：バックアップログと冷却点検を省くと夜間失敗や過熱リスクを見逃します（-6 REP）。',
      '实施风险：跳过备份日志与空调巡检可能遗漏夜间快照失败或机柜过热隐患（-6 REP）。',
    ),
    riskShortcutLabel: L(
      'Asumsikan Backup Berhasil Tanpa Cek Event Viewer (Berisiko)',
      'Assume Backup Succeeded Without Event Viewer Check (Risky)',
      'ログ確認なしでバックアップ成功とみなす（高リスク）',
      '不查日志直接假设备份成功（高风险）',
    ),
    riskConsequenceText: L(
      'Ternyata snapshot ERP sempat gagal di tengah malam! Mas Arif menemukan error di Event Viewer dan mencatat kekurangan SOP.',
      'An ERP snapshot actually failed overnight! Mas Arif spotted the Event Viewer error and logged an SOP warning.',
      '夜間ERPスナップショットが失敗していたことが判明！Mas ArifがEvent Viewerでエラーを発見しました。',
      '夜间 ERP 快照其实已失败！Mas Arif 在事件查看器中发现了异常并记录了 SOP 失误。',
    ),
    stages: [
      {
        id: 'srv_crac',
        phaseTag: L('1. Cek Pendingin', '1. Cooling Check', '1. 冷却点検', '1. 制冷巡检'),
        title: L('Inspeksi Fisik Pendingin Rak Server (CRAC-01)', 'Physical Server Room Cooling Audit (CRAC-01)', '冷却ラック CRAC-01 の物理点検', '机房精密空调 (CRAC-01) 现场巡检'),
        instruction: L(
          'Pergi ke Ruang Server, buka Unit Pendingin CRAC-01, dan catat pembacaan suhu & aliran cold-aisle.',
          'Go to the Server Room, inspect CRAC-01 Cooling Unit, and log cold-aisle temperature telemetry.',
          'サーバールームのCRAC-01を点検し、温度と気流状態を記録してください。',
          '前往服务器机房检查 CRAC-01 冷却机柜并记录冷通道温度。',
        ),
        matchers: [{ event: 'device_project_work', targetId: 'server_cooling' }],
        targetDeviceId: 'server_cooling',
        onSiteActionLabel: L(
          'Catat Suhu Cold-Aisle & Status Kipas CRAC-01',
          'Log CRAC-01 Cold-Aisle Temp & Fan Status',
          'CRAC-01冷却温度・ファン状態を記録',
          '记录 CRAC-01 冷通道温度与风扇状态',
        ),
      },
      {
        id: 'srv_ups',
        phaseTag: L('2. Cek Rak & UPS', '2. Rack & UPS', '2. ラック・UPS', '2. 机柜与UPS'),
        title: L('Audit Status Rak Core & UPS 3000VA', 'Audit Core Rack & 3000VA UPS Health', 'コアラック・UPS 3000VA 点検', '核查核心机柜与 3000VA UPS'),
        instruction: L(
          'Periksa Core Switch SW-01 & UPS di Ruang Server untuk memastikan beban daya & baterai aman.',
          'Inspect Core Switch SW-01 & UPS in Server Room to confirm power load and battery health.',
          'サーバールームのSW-01およびUPS電源負荷・バッテリーを確認してください。',
          '检查机房核心交换机 SW-01 与 UPS 负载及电池健康度。',
        ),
        matchers: [{ event: 'device_project_work', targetId: 'server_rack_core' }],
        targetDeviceId: 'server_rack_core',
        onSiteActionLabel: L(
          'Verifikasi Baterai UPS 3000VA & Beban Rak SW-01',
          'Verify 3000VA UPS Battery & SW-01 Rack Load',
          'UPSバッテリー・SW-01ラック負荷を検証',
          '核验 3000VA UPS 电池与 SW-01 机柜负载',
        ),
      },
      {
        id: 'srv_logs',
        phaseTag: L('3. Verifikasi Backup', '3. Backup Logs', '3. ログ検証', '3. 备份日志'),
        title: L('Verifikasi Log Sistem & Backup di Event Viewer', 'Verify System & Backup Logs in Event Viewer', 'Event Viewerでシステム・バックアップログ確認', '在事件查看器核验系统与备份日志'),
        instruction: L(
          'Buka Event Viewer di NusaOS dan periksa detail log atau kumpulkan catatan verifikasi.',
          'Open Event Viewer in NusaOS and inspect event details or collect a verification log.',
          'NusaOSのEvent Viewerを開き、システムログの詳細を確認してください。',
          '在 NusaOS 打开事件查看器，检查系统日志详情或收集核验记录。',
        ),
        matchers: [{ event: 'event_viewer_inspect' }],
        relatedApp: 'event_viewer',
      },
      {
        id: 'srv_confirm',
        phaseTag: L('4. Konfirmasi Senior', '4. Senior Review', '4. 先輩確認', '4. 高级确认'),
        title: L('Konfirmasi Maintenance Server ke Mas Arif', 'Confirm Server Maintenance with Mas Arif', 'Mas Arifへ保守完了を報告', '向 Mas Arif 汇报服务器维护完成'),
        instruction: L(
          'Temui Mas Arif (Ruang IT Support) untuk review hasil maintenance server & backup.',
          'Speak with Mas Arif (IT Support Room) to sign off on the server & backup maintenance.',
          'ITサポート室のMas Arifと会話して保守完了を確認してもらってください。',
          '前往 IT 支持室与 Mas Arif 沟通确认服务器维护与备份结果。',
        ),
        matchers: [{ event: 'npc_project_confirm', targetId: 'mas_arif' }],
        targetNpcId: 'mas_arif',
      },
      {
        id: 'report',
        phaseTag: L('5. Laporan Proyek', '5. Final Report', '5. 完了報告', '5. 项目报告'),
        title: L('Kirim Laporan Maintenance Server & Backup', 'Submit Server & Backup Maintenance Report', 'サーバー保守完了レポート提出', '提交服务器维护与备份报告'),
        instruction: L(
          'Pilih laporan hasil maintenance yang akurat di bawah ini.',
          'Choose the accurate maintenance report below.',
          '正確な保守完了報告を選択してください。',
          '在下方选择准确的维护结果报告。',
        ),
        matchers: [{ event: 'report_submitted' }],
        relatedApp: 'projects',
      },
    ],
    reportOptions: [
      {
        id: 'opt_ok',
        label: L(
          'CRAC-01 dingin stabil, UPS 3000VA sehat, log sistem/backup terverifikasi di Event Viewer, dan disetujui Mas Arif.',
          'CRAC-01 cooling stable, 3000VA UPS healthy, system/backup logs verified in Event Viewer, and reviewed by Mas Arif.',
          'CRAC-01冷却・UPS健全性・Event Viewerログ検証を完了し、Mas Arifの承認を取得。',
          'CRAC-01 制冷稳定，3000VA UPS 健康，已在事件查看器核验备份日志并获 Mas Arif 确认。',
        ),
        correct: true,
      },
      {
        id: 'opt_wrong1',
        label: L(
          'Unit pendingin CRAC dimatikan untuk menghemat listrik Ruang Server.',
          'Shut down CRAC cooling unit to save Server Room electricity.',
          '節電のためCRAC冷却ユニットを停止しました。',
          '为节省机房电费关闭了 CRAC 精密空调。',
        ),
        correct: false,
      },
      {
        id: 'opt_wrong2',
        label: L(
          'Seluruh log Event Viewer dihapus agar ruang disk server lebih lega.',
          'Wiped all Event Viewer audit logs to free up server disk space.',
          '容量確保のためEvent Viewerの監査ログを全削除しました。',
          '为释放磁盘空间清空了所有事件查看器审计日志。',
        ),
        correct: false,
      },
    ],
  },
  {
    templateId: 'endpoint_security_rollout',
    tier: 2,
    title: L(
      'Penerapan Kebijakan Keamanan Endpoint (Zero-Trust Rollout)',
      'Endpoint Security Policy Rollout (Zero-Trust Hardening)',
      'エンドポイントセキュリティポリシー展開（ゼロトラスト強化）',
      '企业终端安全策略全面落地（零信任加固）',
    ),
    requesterId: 'maya',
    requesterName: 'Maya',
    requesterRole: L('Supervisor Operasional', 'Operations Supervisor', '運用スーパーバイザー', '运营主管'),
    department: L('Keamanan IT & Manajemen', 'IT Security & Management', 'ITセキュリティ・経営', 'IT 安全与管理层'),
    objective: L(
      'Mengaudit kerentanan seluruh endpoint kantor, memperbaiki host non-compliant (firewall/patch/port berisiko), dan memverifikasi telemetri keamanan di NusaOS.',
      'Audit office endpoint vulnerabilities, remediate non-compliant hosts (firewall/patches/risky ports), and verify security telemetry in NusaOS.',
      '全社端末の脆弱性監査、非準拠ホストの是正、およびNusaOSセキュリティテレメトリ検証を実施します。',
      '全面审计办公终端漏洞，整改不合规主机（防火墙/补丁/高危端口），并在 NusaOS 核验安全遥测。',
    ),
    scope: L(
      'Jalankan Pemindaian Kerentanan di Security Dashboard, perbaiki minimal 1 temuan / update EDR, periksa Event Viewer, verifikasi fisik FIN-PC-01, dan lapor ke Maya.',
      'Run Vulnerability Scan in Security Dashboard, remediate findings / update EDR, inspect Event Viewer, physically verify FIN-PC-01, and sign off with Maya.',
      'Security Dashboard脆弱性スキャン・是正、Event Viewer監査、FIN-PC-01現地確認、Maya承認。',
      '在安全仪表板运行漏洞扫描并整改、检查事件查看器、现场核查 FIN-PC-01，最后向 Maya 汇报。',
    ),
    affectedDevices: ['finance_pc_01', 'marketing_pc_01'],
    affectedLocations: [
      L('NusaOS Security Dashboard, EDR & Event Viewer', 'NusaOS Security Dashboard, EDR & Event Viewer', 'NusaOS Security / EDR / Event Viewer', 'NusaOS 安全仪表板、EDR 与事件查看器'),
      L('Meja Finance 01 (FIN-PC-01)', 'Finance Desk 01 (FIN-PC-01)', '経理席01 (FIN-PC-01)', '财务部工位01 (FIN-PC-01)'),
    ],
    durationHours: 7,
    repReward: 24,
    cyberXpReward: 18,
    bonusPayIdr: 750000,
    riskSummary: L(
      'Risiko Implementasi: Menerapkan kebijakan tanpa pemindaian kerentanan dan audit log dapat meninggalkan port RDP/SMBv1 tetap terbuka (-6 REP).',
      'Implementation Risk: Rolling out policy without vulnerability scanning & log audit leaves risky RDP/SMBv1 ports exposed (-6 REP).',
      '実施リスク：脆弱性スキャンやログ監査を省くとRDP/SMBv1などの危険ポートが放置されます（-6 REP）。',
      '实施风险：跳过漏洞扫描与日志审计会遗留 RDP/SMBv1 高危暴露面（-6 REP）。',
    ),
    riskShortcutLabel: L(
      'Tandai Kepatuhan 100% Tanpa Pindai Kerentanan (Berisiko)',
      'Declare 100% Compliance Without Scanning (Risky)',
      'スキャンなしで適合100%と申告（高リスク）',
      '未经扫描直接申报 100% 合规（高风险）',
    ),
    riskConsequenceText: L(
      'Audit mendadak menemukan host dengan firewall mati masih lolos! Skor keamanan turun dan Maya mengeluarkan peringatan keras.',
      'A spot audit caught a host with its firewall disabled! Security posture dropped and Maya issued a stern warning.',
      '抜き打ち監査でファイアウォール無効の端末が発覚！Mayaから厳重注意を受けました。',
      '抽查发现仍有主机防火墙处于关闭状态！安全评分下降，Maya 发出严肃警告。',
    ),
    stages: [
      {
        id: 'sec_scan',
        phaseTag: L('1. Audit Kerentanan', '1. Vuln Scan', '1. 脆弱性スキャン', '1. 漏洞扫描'),
        title: L('Jalankan Pemindaian Kerentanan di Security Dashboard', 'Run Vulnerability Scan in Security Dashboard', 'Security Dashboardで脆弱性スキャン実行', '在安全仪表板运行漏洞扫描'),
        instruction: L(
          'Buka Security Dashboard -> tab Audit Kerentanan & Konfigurasi lalu klik Jalankan Pemindaian Kerentanan.',
          'Open Security Dashboard -> Vulnerability & Config Audit tab and run a Vulnerability Scan.',
          'Security Dashboardの「脆弱性監査」タブでスキャンを実行してください。',
          '打开安全仪表板 -> 漏洞与配置审计标签页，点击运行漏洞扫描。',
        ),
        matchers: [{ event: 'cyber_vuln_scan' }],
        relatedApp: 'security_dash',
      },
      {
        id: 'sec_fix',
        phaseTag: L('2. Remedia', '2. Remediation', '2. 是正措置', '2. 漏洞整改'),
        title: L('Perbaiki Kerentanan / Perbarui NusaShield EDR', 'Remediate Vulnerability / Update NusaShield EDR', '脆弱性是正またはEDR定義更新', '修复漏洞或更新 NusaShield EDR'),
        instruction: L(
          'Perbaiki minimal 1 temuan di Security Dashboard atau perbarui definisi / karantina di Endpoint Security.',
          'Remediate at least 1 finding in Security Dashboard or update definitions / quarantine in Endpoint Security.',
          'Security Dashboardで脆弱性を1件以上修復するか、Endpoint Securityで保護更新を実行してください。',
          '在安全仪表板修复至少 1 项漏洞，或在终端安全更新特征库/执行隔离。',
        ),
        matchers: [{ event: 'cyber_action' }],
        relatedApp: 'security_dash',
      },
      {
        id: 'sec_ev',
        phaseTag: L('3. Audit Log', '3. Log Audit', '3. ログ監査', '3. 日志审计'),
        title: L('Periksa Log Keamanan di Event Viewer', 'Inspect Security Logs in Event Viewer', 'Event Viewerでセキュリティログ確認', '在事件查看器核查安全日志'),
        instruction: L(
          'Buka Event Viewer di NusaOS dan periksa log kanal Security untuk memastikan tidak ada anomali tersisa.',
          'Open Event Viewer in NusaOS and inspect Security logs to ensure no anomalies remain.',
          'Event ViewerでSecurityログを確認し、残存異常がないか検証してください。',
          '打开事件查看器检查安全日志，确认无残留异常。',
        ),
        matchers: [{ event: 'event_viewer_inspect' }],
        relatedApp: 'event_viewer',
      },
      {
        id: 'sec_phys',
        phaseTag: L('4. Validasi Fisik', '4. On-Site Check', '4. 現地検証', '4. 现场验证'),
        title: L('Verifikasi Kebijakan Endpoint di Meja Finance 01', 'Verify Endpoint Policy at Finance Desk 01', '経理席01 (FIN-PC-01) でポリシー適用確認', '现场核验财务01工位终端策略'),
        instruction: L(
          'Datangi FIN-PC-01 (Pak Hendra) di Ruang Finance untuk memastikan agent keamanan & firewall aktif di perangkat.',
          'Visit FIN-PC-01 (Pak Hendra) in Finance Room to verify firewall & EDR policy enforcement on-site.',
          '経理部のFIN-PC-01へ移動し、端末上でファイアウォールとEDR適用を確認してください。',
          '前往财务部检查 FIN-PC-01，确认终端防火墙与安全策略生效。',
        ),
        matchers: [
          { event: 'device_project_work', targetId: 'finance_pc_01' },
          { event: 'device_project_work', targetId: 'marketing_pc_01' },
        ],
        targetDeviceId: 'finance_pc_01',
        onSiteActionLabel: L(
          'Verifikasi Agent NusaShield & Firewall di FIN-PC-01',
          'Verify NusaShield Agent & Firewall on FIN-PC-01',
          'FIN-PC-01でNusaShield・FW稼働を現地確認',
          '核验 FIN-PC-01 的 NusaShield 与防火墙状态',
        ),
      },
      {
        id: 'sec_confirm',
        phaseTag: L('5. Konfirmasi', '5. Sign-off', '5. 承認確認', '5. 主管确认'),
        title: L('Konfirmasi Kepatuhan Keamanan ke Maya', 'Confirm Security Policy Compliance with Maya', 'Mayaへセキュリティ準拠を報告', '向 Maya 汇报终端安全合规落地'),
        instruction: L(
          'Temui Maya di Ruang Supervisor untuk mengonfirmasi penerapan kebijakan keamanan endpoint.',
          'Speak with Maya in the Supervisor Office to sign off on the endpoint security policy rollout.',
          'スーパーバイザー室のMayaと会話してポリシー展開の完了を確認してください。',
          '前往主管室与 Maya 对话确认终端安全策略落地完成。',
        ),
        matchers: [{ event: 'npc_project_confirm', targetId: 'maya' }],
        targetNpcId: 'maya',
      },
      {
        id: 'report',
        phaseTag: L('6. Laporan Proyek', '6. Final Report', '6. 完了報告', '6. 项目报告'),
        title: L('Kirim Laporan Kepatuhan Keamanan Endpoint', 'Submit Endpoint Security Compliance Report', 'エンドポイントセキュリティ完了報告', '提交终端安全合规结项报告'),
        instruction: L(
          'Pilih laporan hasil implementasi keamanan yang akurat di bawah ini.',
          'Select the accurate security rollout report below.',
          '正確なセキュリティ展開報告を選択してください。',
          '在下方选择准确的安全策略结项报告。',
        ),
        matchers: [{ event: 'report_submitted' }],
        relatedApp: 'projects',
      },
    ],
    reportOptions: [
      {
        id: 'opt_ok',
        label: L(
          'Pemindaian kerentanan, perbaikan kebijakan EDR/Firewall, audit Event Viewer, dan verifikasi fisik endpoint selesai.',
          'Vulnerability scan, EDR/Firewall remediation, Event Viewer audit, and on-site endpoint verification completed.',
          '脆弱性スキャン・EDR/FW是正・Event Viewer監査・現地端末検証をすべて完了。',
          '已完成漏洞扫描、EDR/防火墙整改、事件查看器审计及现场终端核验。',
        ),
        correct: true,
      },
      {
        id: 'opt_wrong1',
        label: L(
          'Seluruh port firewall dibuka agar karyawan tidak perlu login VPN.',
          'Opened all firewall ports so staff no longer need VPN authentication.',
          'VPN不要にするため全ファイアウォールポートを開放しました。',
          '开放了全部防火墙端口以免除员工 VPN 登录。',
        ),
        correct: false,
      },
      {
        id: 'opt_wrong2',
        label: L(
          'Kebijakan keamanan dibatalkan karena alert terlalu banyak.',
          'Canceled security policy rollout because there were too many alerts.',
          'アラートが多すぎるためセキュリティ施策を中止しました。',
          '因告警过多直接取消了安全策略实施。',
        ),
        correct: false,
      },
    ],
  },
];

export interface ProjectStepAdvanceResult {
  advanced: boolean;
  project?: ITProject;
  completedStage?: ProjectStage;
  nextStage?: ProjectStage;
}

export interface ProjectUpdateEvent {
  newProjectAvailable?: ITProject;
  overdueWarningProject?: ITProject;
}

export class ITProjectSystem {
  public projects: ITProject[] = [];
  public selectedProjectId: string | null = null;

  private seq = 1;
  private completedTemplateIds = new Set<ProjectTemplateId>();
  private overdueAlertedIds = new Set<string>();
  private nextSpawnElapsedSec = 42;

  constructor() {
    this.resetAll();
  }

  resetAll(): void {
    this.projects = [];
    this.selectedProjectId = null;
    this.seq = 1;
    this.completedTemplateIds.clear();
    this.overdueAlertedIds.clear();
    this.nextSpawnElapsedSec = 42;
  }

  /**
   * Called when starting a new simulated workday.
   * Active and Available projects PERSIST across workdays!
   */
  onNewWorkday(newDayNumber: number, currentMinute: number, completedTotal: number): ITProject | null {
    this.nextSpawnElapsedSec = 35;
    const hasOpen = this.projects.some((p) => p.status === 'Active' || p.status === 'Available');
    if (!hasOpen) {
      return this.spawnNextProject(newDayNumber, currentMinute, completedTotal);
    }
    return null;
  }

  getActiveProject(): ITProject | null {
    return this.projects.find((p) => p.status === 'Active') ?? null;
  }

  getAvailableProjects(): ITProject[] {
    return this.projects.filter((p) => p.status === 'Available');
  }

  getCompletedProjects(): ITProject[] {
    return this.projects.filter((p) => p.status === 'Completed');
  }

  getById(id: string): ITProject | undefined {
    return this.projects.find((p) => p.id === id);
  }

  getCurrentStage(project: ITProject | null): ProjectStage | null {
    if (!project) return null;
    return project.stages.find((s) => !s.completed) ?? null;
  }

  getProgress(project: ITProject): { done: number; total: number; pct: number } {
    const total = project.stages.length;
    const done = project.stages.filter((s) => s.completed).length;
    return { done, total, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
  }

  isOverdue(project: ITProject, currentDay: number, currentMinute: number): boolean {
    if (project.status !== 'Active') return false;
    if (currentDay > project.deadlineDay) return true;
    if (currentDay === project.deadlineDay && currentMinute > project.deadlineMinute) return true;
    return false;
  }

  formatDeadline(project: ITProject): string {
    const hh = String(Math.floor(project.deadlineMinute / 60) % 24).padStart(2, '0');
    const mm = String(Math.floor(project.deadlineMinute) % 60).padStart(2, '0');
    const dayPrefix =
      i18n.lang === 'id'
        ? `Hari ${project.deadlineDay}`
        : i18n.lang === 'ja'
          ? `${project.deadlineDay}日目`
          : i18n.lang === 'zh'
            ? `第${project.deadlineDay}天`
            : `Day ${project.deadlineDay}`;
    return `${dayPrefix} • ${hh}:${mm}`;
  }

  static formatIdr(amount: number): string {
    return `Rp ${Math.max(0, Math.round(amount)).toLocaleString('id-ID')}`;
  }

  /**
   * Periodic update during gameplay: dynamically spawns office-scale projects
   * and monitors multi-hour / multi-day project deadlines.
   */
  update(
    playingElapsedSec: number,
    officeOpen: boolean,
    dayNumber: number,
    currentMinute: number,
    completedCareerProjects: number,
    trustCtx?: { supervisorTrust: number; rankIndex: number; selectedTrack: 'sysadmin' | 'netadmin' | 'security' },
  ): ProjectUpdateEvent {
    const ev: ProjectUpdateEvent = {};
    if (!officeOpen) return ev;

    const hasActiveOrAvail = this.projects.some(
      (p) => p.status === 'Active' || p.status === 'Available',
    );
    if (!hasActiveOrAvail && playingElapsedSec >= this.nextSpawnElapsedSec) {
      const created = this.spawnNextProject(dayNumber, currentMinute, completedCareerProjects, trustCtx);
      if (created) {
        ev.newProjectAvailable = created;
      }
      this.nextSpawnElapsedSec = playingElapsedSec + 110;
    }

    const active = this.getActiveProject();
    if (
      active &&
      !this.overdueAlertedIds.has(active.id) &&
      this.isOverdue(active, dayNumber, currentMinute)
    ) {
      this.overdueAlertedIds.add(active.id);
      ev.overdueWarningProject = active;
    }

    return ev;
  }

  spawnNextProject(
    dayNumber: number,
    currentMinute: number,
    completedCareerProjects = 0,
    trustCtx?: { supervisorTrust: number; rankIndex: number; selectedTrack: 'sysadmin' | 'netadmin' | 'security' },
  ): ITProject | null {
    const activeIds = new Set(
      this.projects.filter((p) => p.status !== 'Completed').map((p) => p.templateId),
    );
    const trust = trustCtx?.supervisorTrust ?? 55;
    const rankIdx = trustCtx?.rankIndex ?? 0;
    const unlockTier2 =
      trust >= 38 &&
      (completedCareerProjects >= 1 ||
        this.completedTemplateIds.size >= 1 ||
        dayNumber >= 2 ||
        trust >= 65 ||
        rankIdx >= 2);
    let pool = PROJECT_TEMPLATES.filter(
      (t) => !activeIds.has(t.templateId) && !this.completedTemplateIds.has(t.templateId) && (unlockTier2 || t.tier === 1),
    );
    if (pool.length === 0) {
      pool = PROJECT_TEMPLATES.filter((t) => !activeIds.has(t.templateId));
    }
    if (pool.length === 0) return null;

    if (trustCtx && Math.random() < 0.55) {
      const trackMap: Record<'sysadmin' | 'netadmin' | 'security', ProjectTemplateId[]> = {
        sysadmin: ['workstation_migration', 'server_backup_maintenance', 'software_rollout', 'asset_inventory_refresh'],
        netadmin: ['network_upgrade', 'wifi_expansion', 'meeting_av_setup'],
        security: ['endpoint_security_rollout', 'server_backup_maintenance', 'software_rollout'],
      };
      const preferred = pool.filter((t) => trackMap[trustCtx.selectedTrack].includes(t.templateId));
      if (preferred.length > 0) pool = preferred;
    }

    const tpl = pool[Math.floor(Math.random() * pool.length)];
    const id = `PRJ-${String(this.seq++).padStart(2, '0')}`;
    const startMin = Math.floor(currentMinute);
    const { deadlineDay, deadlineMinute } = this.computeDeadline(dayNumber, startMin, tpl.durationHours);

    const hh = String(Math.floor(startMin / 60) % 24).padStart(2, '0');
    const mm = String(startMin % 60).padStart(2, '0');
    const assignedAt = `${hh}:${mm}`;

    const project: ITProject = {
      id,
      templateId: tpl.templateId,
      tier: tpl.tier,
      title: tpl.title,
      requesterId: tpl.requesterId,
      requesterName: tpl.requesterName,
      requesterRole: tpl.requesterRole,
      department: tpl.department,
      objective: tpl.objective,
      scope: tpl.scope,
      affectedDevices: [...tpl.affectedDevices],
      affectedLocations: [...tpl.affectedLocations],
      riskSummary: tpl.riskSummary,
      riskShortcutLabel: tpl.riskShortcutLabel,
      riskConsequenceText: tpl.riskConsequenceText,
      status: 'Available',
      assignedDay: dayNumber,
      assignedAt,
      durationHours: tpl.durationHours,
      deadlineDay,
      deadlineMinute,
      stages: tpl.stages.map((s) => ({ ...s, completed: false })),
      reportOptions: tpl.reportOptions.map((o) => ({ ...o })),
      reportSubmitted: false,
      reportSummary: null,
      risksTriggered: 0,
      repReward: tpl.repReward,
      cyberXpReward: tpl.cyberXpReward,
      bonusPayIdr: tpl.bonusPayIdr,
      log: [
        {
          time: assignedAt,
          text: `${tpl.requesterName} (${i18n.loc(tpl.department)}) mengajukan proyek ${id}: ${i18n.loc(tpl.title)}.`,
        },
      ],
    };

    this.projects.unshift(project);
    if (!this.selectedProjectId) {
      this.selectedProjectId = project.id;
    }
    return project;
  }

  private computeDeadline(
    startDay: number,
    startMinute: number,
    durationHours: number,
  ): { deadlineDay: number; deadlineMinute: number } {
    // Workday runs 08:00 (480) to 17:00 (1020) = 9 hours. Overflow naturally wraps to next workday!
    let day = startDay;
    let remainingMins = Math.round(durationHours * 60);
    let cursor = Math.max(8 * 60, startMinute);
    while (remainingMins > 0) {
      const endOfDay = 17 * 60;
      const availToday = Math.max(0, endOfDay - cursor);
      if (remainingMins <= availToday) {
        cursor += remainingMins;
        remainingMins = 0;
      } else {
        remainingMins -= availToday;
        day += 1;
        cursor = 8 * 60 + 30;
      }
    }
    return { deadlineDay: day, deadlineMinute: cursor };
  }

  acceptProject(
    projectId: string,
    dayNumber: number,
    currentMinute: number,
    officeTime: string,
  ): { ok: boolean; project?: ITProject; reason?: string } {
    const existingActive = this.getActiveProject();
    if (existingActive && existingActive.id !== projectId) {
      return {
        ok: false,
        reason:
          i18n.lang === 'id'
            ? `Selesaikan proyek aktif (${existingActive.id}) terlebih dahulu sebelum memulai proyek baru.`
            : `Complete the active project (${existingActive.id}) before starting another.`,
      };
    }
    const p = this.getById(projectId);
    if (!p || p.status !== 'Available') return { ok: false };

    const { deadlineDay, deadlineMinute } = this.computeDeadline(dayNumber, currentMinute, p.durationHours);
    p.status = 'Active';
    p.deadlineDay = deadlineDay;
    p.deadlineMinute = deadlineMinute;
    this.selectedProjectId = p.id;
    p.log.push({
      time: officeTime,
      text:
        i18n.lang === 'id'
          ? `Proyek ${p.id} resmi dimulai. Target selesai: ${this.formatDeadline(p)}.`
          : `Project ${p.id} started. Target deadline: ${this.formatDeadline(p)}.`,
    });
    return { ok: true, project: p };
  }

  /**
   * Matches real player interactions (3D devices, NusaOS apps, NPCs) against the active project's current stage.
   */
  recordEvent(
    event: ProjectEventType,
    targetId: string | undefined,
    officeTime: string,
    detailNote?: string,
  ): ProjectStepAdvanceResult {
    const active = this.getActiveProject();
    if (!active) return { advanced: false };
    const stage = this.getCurrentStage(active);
    if (!stage) return { advanced: false };

    const matched = stage.matchers.some(
      (m) => m.event === event && (!m.targetId || m.targetId === targetId),
    );
    if (!matched) return { advanced: false };

    stage.completed = true;
    stage.completedAt = officeTime;
    stage.completedNote = detailNote;
    active.log.push({
      time: officeTime,
      text: `✓ [${i18n.loc(stage.phaseTag)}] ${i18n.loc(stage.title)}${detailNote ? ` — ${detailNote}` : ''}`,
    });

    const nextStage = this.getCurrentStage(active) ?? undefined;
    return {
      advanced: true,
      project: active,
      completedStage: stage,
      nextStage,
    };
  }

  /**
   * Simulates taking a risky shortcut on the current non-report stage.
   * Advances the stage but triggers realistic implementation risk consequences!
   */
  triggerRiskShortcut(
    projectId: string,
    officeTime: string,
  ): { ok: boolean; repPenalty: number; consequenceText: string; stageTitle: string } {
    const p = this.getById(projectId);
    if (!p || p.status !== 'Active') {
      return { ok: false, repPenalty: 0, consequenceText: '', stageTitle: '' };
    }
    const stage = this.getCurrentStage(p);
    if (!stage || stage.id === 'report') {
      return { ok: false, repPenalty: 0, consequenceText: '', stageTitle: '' };
    }

    const repPenalty = p.tier === 2 ? 6 : 5;
    p.risksTriggered += 1;
    stage.completed = true;
    stage.completedAt = officeTime;
    stage.completedNote = i18n.lang === 'id' ? 'Dilewati via pintasan berisiko!' : 'Bypassed via risky shortcut!';
    const consequence = i18n.loc(p.riskConsequenceText);
    p.log.push({
      time: officeTime,
      text: `[RISK!] ${consequence} (-${repPenalty} REP)`,
    });
    return {
      ok: true,
      repPenalty,
      consequenceText: consequence,
      stageTitle: i18n.loc(stage.title),
    };
  }

  /**
   * Checks if a 3D device is targeted by the active project's current stage for on-site work.
   */
  getActiveStageForDevice(deviceId: string): { project: ITProject; stage: ProjectStage } | null {
    const active = this.getActiveProject();
    if (!active) return null;
    const stage = this.getCurrentStage(active);
    if (!stage) return null;
    const matchesDevice =
      stage.targetDeviceId === deviceId ||
      stage.matchers.some(
        (m) =>
          (m.event === 'device_project_work' || m.event === 'device_interact') &&
          m.targetId === deviceId,
      );
    return matchesDevice ? { project: active, stage } : null;
  }

  /**
   * Checks if an NPC can confirm the active project right now.
   */
  getConfirmableProjectForNpc(npcId: string): { project: ITProject; stage: ProjectStage } | null {
    const active = this.getActiveProject();
    if (!active) return null;
    const stage = this.getCurrentStage(active);
    if (!stage) return null;
    const canConfirm = stage.matchers.some(
      (m) => m.event === 'npc_project_confirm' && (!m.targetId || m.targetId === npcId),
    );
    return canConfirm ? { project: active, stage } : null;
  }

  submitProjectReport(
    projectId: string,
    optionId: string,
    officeTime: string,
    dayNumber: number,
    currentMinute: number,
  ): {
    ok: boolean;
    project?: ITProject;
    repReward: number;
    cyberXpReward: number;
    bonusPayIdr: number;
    zeroRiskBonus: boolean;
    onTime: boolean;
  } {
    const p = this.getById(projectId);
    if (!p || p.status !== 'Active') {
      return { ok: false, repReward: 0, cyberXpReward: 0, bonusPayIdr: 0, zeroRiskBonus: false, onTime: false };
    }
    const stage = this.getCurrentStage(p);
    if (!stage || stage.id !== 'report') {
      return { ok: false, repReward: 0, cyberXpReward: 0, bonusPayIdr: 0, zeroRiskBonus: false, onTime: false };
    }

    const opt = p.reportOptions.find((o) => o.id === optionId);
    if (!opt || !opt.correct) {
      p.risksTriggered += 1;
      p.log.push({
        time: officeTime,
        text:
          i18n.lang === 'id'
            ? '[ERR] Laporan hasil proyek tidak akurat — ditolak oleh supervisor.'
            : '[ERR] Inaccurate project outcome report — rejected by supervisor.',
      });
      return { ok: false, repReward: 0, cyberXpReward: 0, bonusPayIdr: 0, zeroRiskBonus: false, onTime: false };
    }

    stage.completed = true;
    stage.completedAt = officeTime;
    p.reportSubmitted = true;
    p.reportSummary = i18n.loc(opt.label);
    p.status = 'Completed';
    this.completedTemplateIds.add(p.templateId);

    const onTime = !this.isOverdue(p, dayNumber, currentMinute);
    const zeroRiskBonus = p.risksTriggered === 0;
    const riskPenaltyRep = Math.min(8, p.risksTriggered * 3);
    const repReward = Math.max(8, p.repReward + (zeroRiskBonus ? 4 : 0) + (onTime ? 2 : -2) - riskPenaltyRep);
    const cyberXpReward = p.cyberXpReward;
    const bonusPayIdr = Math.max(
      150000,
      Math.round(p.bonusPayIdr * (zeroRiskBonus ? 1.15 : 0.85) * (onTime ? 1.0 : 0.85)),
    );

    p.log.push({
      time: officeTime,
      text:
        i18n.lang === 'id'
          ? `Proyek ${p.id} SELESAI! Reward: +${repReward} REP, Bonus ${ITProjectSystem.formatIdr(bonusPayIdr)}.`
          : `Project ${p.id} COMPLETED! Reward: +${repReward} REP, Bonus ${ITProjectSystem.formatIdr(bonusPayIdr)}.`,
    });

    return {
      ok: true,
      project: p,
      repReward,
      cyberXpReward,
      bonusPayIdr,
      zeroRiskBonus,
      onTime,
    };
  }

  exportState(): {
    seq: number;
    selectedProjectId: string | null;
    completedTemplateIds: ProjectTemplateId[];
    projects: Array<{
      id: string;
      templateId: ProjectTemplateId;
      status: ProjectStatus;
      assignedDay: number;
      assignedAt: string;
      deadlineDay: number;
      deadlineMinute: number;
      stageStates: Array<{
        id: string;
        completed: boolean;
        completedAt?: string;
        completedNote?: string;
      }>;
      reportSubmitted: boolean;
      reportSummary: string | null;
      risksTriggered: number;
      log: Array<{ time: string; text: string }>;
    }>;
  } {
    return {
      seq: this.seq,
      selectedProjectId: this.selectedProjectId,
      completedTemplateIds: [...this.completedTemplateIds],
      projects: this.projects.slice(0, 12).map((p) => ({
        id: p.id,
        templateId: p.templateId,
        status: p.status,
        assignedDay: p.assignedDay,
        assignedAt: p.assignedAt,
        deadlineDay: p.deadlineDay,
        deadlineMinute: p.deadlineMinute,
        stageStates: p.stages.map((s) => ({
          id: s.id,
          completed: s.completed,
          completedAt: s.completedAt,
          completedNote: s.completedNote,
        })),
        reportSubmitted: p.reportSubmitted,
        reportSummary: p.reportSummary,
        risksTriggered: p.risksTriggered,
        log: p.log.slice(-12),
      })),
    };
  }

  hydrateState(saved: unknown): void {
    if (!saved || typeof saved !== 'object') return;
    const raw = saved as Partial<ReturnType<ITProjectSystem['exportState']>>;
    if (Number.isFinite(raw.seq) && Number(raw.seq) >= 1) {
      this.seq = Math.floor(Number(raw.seq));
    }
    this.completedTemplateIds.clear();
    if (Array.isArray(raw.completedTemplateIds)) {
      for (const tid of raw.completedTemplateIds) {
        if (PROJECT_TEMPLATES.some((t) => t.templateId === tid)) {
          this.completedTemplateIds.add(tid);
        }
      }
    }
    const restored: ITProject[] = [];
    const seenIds = new Set<string>();
    if (Array.isArray(raw.projects)) {
      for (const sp of raw.projects) {
        if (!sp || typeof sp !== 'object' || !sp.id || seenIds.has(sp.id)) continue;
        const tpl = PROJECT_TEMPLATES.find((t) => t.templateId === sp.templateId);
        if (!tpl) continue;
        seenIds.add(sp.id);
        const validStatus: ProjectStatus =
          sp.status === 'Active' || sp.status === 'Completed' || sp.status === 'Failed'
            ? sp.status
            : 'Available';
        restored.push({
          id: sp.id,
          templateId: tpl.templateId,
          tier: tpl.tier,
          title: tpl.title,
          requesterId: tpl.requesterId,
          requesterName: tpl.requesterName,
          requesterRole: tpl.requesterRole,
          department: tpl.department,
          objective: tpl.objective,
          scope: tpl.scope,
          affectedDevices: [...tpl.affectedDevices],
          affectedLocations: [...tpl.affectedLocations],
          riskSummary: tpl.riskSummary,
          riskShortcutLabel: tpl.riskShortcutLabel,
          riskConsequenceText: tpl.riskConsequenceText,
          status: validStatus,
          assignedDay: Number.isFinite(sp.assignedDay) ? Number(sp.assignedDay) : 1,
          assignedAt: typeof sp.assignedAt === 'string' ? sp.assignedAt : '08:30',
          durationHours: tpl.durationHours,
          deadlineDay: Number.isFinite(sp.deadlineDay) ? Number(sp.deadlineDay) : 1,
          deadlineMinute: Number.isFinite(sp.deadlineMinute) ? Number(sp.deadlineMinute) : 17 * 60,
          stages: tpl.stages.map((st) => {
            const match = Array.isArray(sp.stageStates)
              ? sp.stageStates.find((x) => x.id === st.id)
              : undefined;
            return {
              ...st,
              completed: Boolean(match?.completed),
              completedAt: typeof match?.completedAt === 'string' ? match.completedAt : undefined,
              completedNote: typeof match?.completedNote === 'string' ? match.completedNote : undefined,
            };
          }),
          reportOptions: tpl.reportOptions.map((o) => ({ ...o })),
          reportSubmitted: Boolean(sp.reportSubmitted),
          reportSummary: typeof sp.reportSummary === 'string' ? sp.reportSummary : null,
          risksTriggered: Number.isFinite(sp.risksTriggered) ? Number(sp.risksTriggered) : 0,
          repReward: tpl.repReward,
          cyberXpReward: tpl.cyberXpReward,
          bonusPayIdr: tpl.bonusPayIdr,
          log: Array.isArray(sp.log)
            ? sp.log
                .filter((l) => l && typeof l.time === 'string' && typeof l.text === 'string')
                .slice(-12)
            : [],
        });
      }
    }
    this.projects = restored;
    this.selectedProjectId =
      typeof raw.selectedProjectId === 'string' && this.projects.some((p) => p.id === raw.selectedProjectId)
        ? raw.selectedProjectId
        : this.projects[0]?.id ?? null;
  }
}
