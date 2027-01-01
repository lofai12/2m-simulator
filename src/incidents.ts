import type { IncidentChannel, LocalizedText, UrgentIncident } from './types';

interface IncidentTemplate {
  code: string;
  channel: IncidentChannel;
  reporterId: string;
  reporterName: string;
  department: LocalizedText;
  location: LocalizedText;
  targetDeviceId: string;
  title: LocalizedText;
  summary: LocalizedText;
  impact: LocalizedText;
  triageHint: LocalizedText;
  maxDurationSec: number;
  stepLabels: LocalizedText[];
  stepLogs: LocalizedText[];
}

const INCIDENT_TEMPLATES: IncidentTemplate[] = [
  {
    code: 'INC-FIN-NET',
    channel: 'walk_in',
    reporterId: 'bu_rina',
    reporterName: 'Bu Rina',
    department: { id: 'Divisi Finance', en: 'Finance Dept', ja: '経理部', zh: '财务部' },
    location: { id: 'Ruang Server (Core Switch)', en: 'Server Room (Core Switch)', ja: 'サーバールーム', zh: '服务器机房' },
    targetDeviceId: 'server_rack_core',
    title: {
      id: 'DARURAT: Seluruh Divisi Finance Kehilangan Jaringan!',
      en: 'URGENT: Entire Finance Dept Lost Network Connection!',
      ja: '緊急：経理部全体のネットワーク切断！',
      zh: '紧急：财务部全员断网！',
    },
    summary: {
      id: 'Bu Rina langsung mendatangi Ruang IT: semua komputer Finance putus koneksi ke ERP & internet saat proses tutup buku! Tidak perlu tunggu tiket.',
      en: 'Bu Rina rushed into IT Support: every Finance PC dropped off ERP & internet during closing! Handle immediately without waiting for a ticket.',
      ja: 'リナさんがIT室へ駆け込み：決算作業中の経理部全PCがネット切断。チケット不要で即時対応してください。',
      zh: 'Rina女士直接跑来IT室：财务部结账期间全员断网！无需等待工单，请立即处理。',
    },
    impact: {
      id: 'DAMPAK TINGGI — 1 Divisi (Finance) lumpuh total. Uplink VLAN 10 pada Core Switch terdeteksi err-disabled.',
      en: 'HIGH IMPACT — Entire Finance Dept offline. Core Switch VLAN 10 uplink flagged err-disabled.',
    },
    triageHint: {
      id: 'Lakukan triage cepat: tangani langsung di Core Switch Ruang Server (reset port VLAN 10 + verifikasi gateway), minta bantuan Mas Arif, atau eskalasi ke tim Infrastruktur L2.',
      en: 'Fast triage: fix directly at Server Room Core Switch (restore VLAN 10 uplink + verify gateway), call Mas Arif for backup, or escalate to L2 Infrastructure.',
    },
    maxDurationSec: 165,
    stepLabels: [
      { id: '1. Cek Uplink VLAN 10 Finance pada Core Switch', en: '1. Inspect Finance VLAN 10 Uplink on Core Switch' },
      { id: '2. Reset Port Err-Disable & Aktifkan Jalur Cadangan', en: '2. Clear Err-Disable & Activate Redundant Link' },
      { id: '3. Uji Ping Gateway & ERP Divisi Finance', en: '3. Verify Finance Gateway & ERP Connectivity' },
    ],
    stepLogs: [
      { id: '[INC] Port trunk VLAN 10 Finance dalam kondisi err-disabled akibat lonjakan ARP.', en: '[INC] Finance VLAN 10 trunk found err-disabled from ARP spike.' },
      { id: '[INC] Port di-reset dan jalur uplink gigabit VLAN 10 kembali UP (1000Mbps).', en: '[INC] Port cleared and VLAN 10 gigabit uplink back UP (1000Mbps).' },
      { id: '[OK] Seluruh workstation Finance kembali terhubung ke ERP & internet!', en: '[OK] All Finance workstations back online on ERP & internet!' },
    ],
  },
  {
    code: 'INC-MTG-AV',
    channel: 'supervisor_call',
    reporterId: 'maya',
    reporterName: 'Maya',
    department: { id: 'Supervisor', en: 'Supervisor', ja: 'スーパーバイザー', zh: '主管' },
    location: { id: 'Ruang Meeting (TV-MR01)', en: 'Meeting Room (TV-MR01)', ja: '会議室 (TV-MR01)', zh: '会议室 (TV-MR01)' },
    targetDeviceId: 'meeting_tv',
    title: {
      id: 'MENDESAK: Display Ruang Meeting Mati Saat Rapat Klien!',
      en: 'URGENT: Meeting Room Presentation Display Failed Mid-Meeting!',
      ja: '緊急：クライアント会議中に会議室ディスプレイ故障！',
      zh: '紧急：重要客户会议期间演示大屏黑屏！',
    },
    summary: {
      id: 'Panggilan langsung dari Supervisor Maya: klien direksi sudah di Ruang Meeting tapi layar presentasi 65" gelap total dan HDMI tidak terdeteksi.',
      en: 'Direct call from Supervisor Maya: executive clients are seated in Meeting Room, but the 65" display is blank with no HDMI signal.',
      ja: 'マヤ部長より直電：重要会議中に65型モニターが真っ暗。HDMI信号が映りません。',
      zh: '主管Maya直接来电：客户已在会议室就座，65英寸演示屏黑屏无HDMI信号！',
    },
    impact: {
      id: 'DAMPAK VIP — Rapat presentasi klien tertunda. HDMI Matrix Switcher hang & kabel input meja kendor.',
      en: 'VIP IMPACT — Client presentation stalled. HDMI Matrix Switcher hung & table-box cable loose.',
    },
    triageHint: {
      id: 'Langsung menuju Ruang Meeting (TV-MR01) untuk cek kabel HDMI, reset switcher & sinkronisasi resolusi — atau minta bantuan Mas Arif.',
      en: 'Head directly to Meeting Room (TV-MR01) to reseat HDMI, reset switcher & sync display — or call Mas Arif.',
    },
    maxDurationSec: 150,
    stepLabels: [
      { id: '1. Periksa Kabel HDMI Table-Box & Switcher', en: '1. Inspect Table-Box HDMI Cable & Switcher' },
      { id: '2. Power-Cycle HDMI Matrix & Ubah Input ke HDMI-2', en: '2. Power-Cycle HDMI Matrix & Set Input to HDMI-2' },
      { id: '3. Uji Mirroring Laptop Presentasi (1080p)', en: '3. Verify Presenter Laptop Signal (1080p)' },
    ],
    stepLogs: [
      { id: '[AV] Konektor HDMI di bawah meja kendor & LED HDMI Matrix berkedip merah.', en: '[AV] Table-box HDMI plug loose & Matrix Switcher LED flashing red.' },
      { id: '[AV] Kabel dikencangkan, HDMI Matrix di-restart & input dikunci ke HDMI-2.', en: '[AV] Cable reseated, HDMI Matrix rebooted & locked to HDMI-2.' },
      { id: '[OK] Slide presentasi klien tampil tajam 1080p di TV-MR01!', en: '[OK] Client presentation deck displaying crisply at 1080p on TV-MR01!' },
    ],
  },
  {
    code: 'INC-NAS-DOWN',
    channel: 'network_alert',
    reporterId: 'pak_agus',
    reporterName: 'Pak Agus',
    department: { id: 'Operasional', en: 'Operations', ja: 'オペレーション部', zh: '运营部' },
    location: { id: 'Ruang Server (NAS-01)', en: 'Server Room (NAS-01)', ja: 'サーバールーム (NAS-01)', zh: '服务器机房 (NAS-01)' },
    targetDeviceId: 'server_rack_core',
    title: {
      id: 'GANGGUAN JARINGAN: File Server NAS Tidak Bisa Diakses!',
      en: 'NETWORK ALERT: Corporate File Server (NAS) Unreachable!',
      ja: '障害警報：社内ファイルサーバー(NAS)接続不能！',
      zh: '网络警报：公司文件服务器(NAS)无法访问！',
    },
    summary: {
      id: 'Notifikasi darurat monitoring: seluruh folder bersama \\\\NAS01 timeout. Marketing, Finance, dan HRD tidak bisa membuka dokumen kerja.',
      en: 'Emergency monitoring alert: all \\\\NAS01 shared folders are timing out. Marketing, Finance, and HRD cannot open shared files.',
    },
    impact: {
      id: 'DAMPAK LINTAS DIVISI — Layanan SMB File Server macet & cache RAID penuh sementara.',
      en: 'MULTI-DEPT IMPACT — SMB file service stalled & temporary RAID write cache saturated.',
    },
    triageHint: {
      id: 'Periksa status RAID & restart layanan SMB pada Rak Server tanpa mematikan daya utama, atau eskalasi ke tim Infrastruktur L2.',
      en: 'Inspect RAID health & restart SMB service cleanly on the Server Rack without hard power-off, or escalate to L2 Infrastructure.',
    },
    maxDurationSec: 170,
    stepLabels: [
      { id: '1. Cek Status Kesehatan Array RAID & Storage NAS', en: '1. Check NAS RAID Array & Storage Health' },
      { id: '2. Bersihkan Lock Sesi & Restart Layanan SMB', en: '2. Flush Stale Session Locks & Restart SMB Service' },
      { id: '3. Verifikasi Akses Share \\\\NAS01 dari Klien', en: '3. Verify \\\\NAS01 Share Access from Clients' },
    ],
    stepLogs: [
      { id: '[NAS] Array RAID-5 sehat (0 bad disk), tetapi daemon SMB mengalami deadlock sesi.', en: '[NAS] RAID-5 array healthy (0 failed disks), but SMB daemon hit a session deadlock.' },
      { id: '[NAS] Sesi macet dibersihkan dan layanan SMB/CIFS berhasil di-restart aman.', en: '[NAS] Flushed stale locks and restarted SMB/CIFS cleanly.' },
      { id: '[OK] Seluruh folder bersama \\\\NAS01 kembali dapat diakses normal!', en: '[OK] All \\\\NAS01 corporate shares accessible again!' },
    ],
  },
  {
    code: 'INC-PRT-PAY',
    channel: 'office_phone',
    reporterId: 'pak_dodi',
    reporterName: 'Pak Dodi',
    department: { id: 'HRD & Payroll', en: 'HRD & Payroll', ja: '人事・給与', zh: '人事与薪资' },
    location: { id: 'Area Printer (MFP-01)', en: 'Shared Printer Area (MFP-01)', ja: '共用プリンターエリア', zh: '共享打印区' },
    targetDeviceId: 'shared_printer',
    title: {
      id: 'TELEPON KANTOR: Printer Payroll Macet Jelang Deadline Gaji!',
      en: 'OFFICE PHONE: Payroll Printer Failing Before Salary Deadline!',
      ja: '内線電話：給与締切直前にプリンター緊急障害！',
      zh: '办公电话：发薪截止前工资单打印机突发故障！',
    },
    summary: {
      id: 'Pak Dodi menelepon ke meja IT: slip gaji & dokumen payroll harus dicetak sekarang tapi MFP-01 error fuser & spooler macet!',
      en: 'Pak Dodi called the IT desk: payroll slips must print immediately, but MFP-01 threw a spooler & feed error!',
    },
    impact: {
      id: 'DAMPAK TINGGI — Pencetakan dokumen payroll HRD & Finance tertahan menjelang batas waktu.',
      en: 'HIGH IMPACT — HRD & Finance payroll document batch stalled ahead of bank cutoff.',
    },
    triageHint: {
      id: 'Segera cek MFP-01 di Area Printer untuk reset spooler, bersihkan sensor kertas & uji cetak payroll, atau minta bantuan Mas Arif.',
      en: 'Head to MFP-01 in Shared Printer Area to reset spooler, clear paper feed sensor & test print, or ask Mas Arif for help.',
    },
    maxDurationSec: 155,
    stepLabels: [
      { id: '1. Cek Panel Error MFP-01 & Sensor Jalur Kertas', en: '1. Inspect MFP-01 Error Panel & Feed Sensor' },
      { id: '2. Reset Print Spooler & Kalibrasi Roller Pengumpan', en: '2. Reset Print Spooler & Recalibrate Feed Rollers' },
      { id: '3. Cetak Uji Batch Dokumen Payroll', en: '3. Run Payroll Batch Test Print' },
    ],
    stepLogs: [
      { id: '[MFP] Sensor kertas mendeteksi misfeed ringan & layanan spooler menggantung.', en: '[MFP] Feed sensor detected minor misfeed & print spooler hung.' },
      { id: '[MFP] Spooler di-restart & roller pengumpan dibersihkan.', en: '[MFP] Print spooler restarted & feed rollers calibrated.' },
      { id: '[OK] Batch slip payroll HRD tercetak lancar tepat waktu!', en: '[OK] HRD payroll slips printing cleanly ahead of deadline!' },
    ],
  },
  {
    code: 'INC-SW-MULTI',
    channel: 'device_alarm',
    reporterId: 'pak_budi',
    reporterName: 'Pak Budi',
    department: { id: 'Marketing & HRD', en: 'Marketing & HRD', ja: 'マーケ・人事部', zh: '市场与人事部' },
    location: { id: 'Ruang Server (Switch SW-01)', en: 'Server Room (Switch SW-01)', ja: 'サーバールーム', zh: '服务器机房' },
    targetDeviceId: 'server_rack_core',
    title: {
      id: 'ALARM PERANGKAT: Switch Lantai Down — Beberapa Divisi Offline!',
      en: 'DEVICE ALARM: Floor Switch Fault — Multiple Departments Offline!',
      ja: '機器アラーム：フロアスイッチ障害・複数部署オフライン！',
      zh: '设备警报：楼层交换机故障 — 多部门断网！',
    },
    summary: {
      id: 'Alarm bunyi dari Ruang Server! Switch lantai mengalami broadcast storm & overload PoE sehingga Marketing dan HRD putus jaringan.',
      en: 'Server Room alarm triggered! Floor switch hit a broadcast storm & PoE overload knocking Marketing and HRD offline.',
    },
    impact: {
      id: 'DAMPAK KRITIS — 2 Divisi (Marketing & HRD) offline. Butuh isolasi port STP & pemulihan switch.',
      en: 'CRITICAL IMPACT — 2 Departments (Marketing & HRD) offline. Needs STP port isolation & switch recovery.',
    },
    triageHint: {
      id: 'Cek port merah di Core Switch Ruang Server, isolasi port loop STP, aktifkan ulang PoE — atau eskalasi ke L2 Network Engineer.',
      en: 'Check flashing port on Server Room Core Switch, isolate STP loop port, restore PoE — or escalate to L2 Network Engineer.',
    },
    maxDurationSec: 175,
    stepLabels: [
      { id: '1. Analisa Log Spanning-Tree (STP) & Beban PoE', en: '1. Inspect Spanning-Tree (STP) & PoE Load Logs' },
      { id: '2. Isolasi Port Loop & Aktifkan BPDU Guard', en: '2. Isolate Looping Port & Enable BPDU Guard' },
      { id: '3. Verifikasi Link Marketing & HRD Kembali Hijau', en: '3. Confirm Marketing & HRD Links Restored' },
    ],
    stepLogs: [
      { id: '[SW-01] Terdeteksi loop kabel pada Port 17 memicu CPU switch 99%.', en: '[SW-01] Detected cable loop on Port 17 driving switch CPU to 99%.' },
      { id: '[SW-01] Port 17 diisolasi & BPDU Guard diaktifkan. CPU turun ke 14%.', en: '[SW-01] Isolated Port 17 & enabled BPDU Guard. CPU dropped to 14%.' },
      { id: '[OK] Koneksi Divisi Marketing & HRD kembali normal (latensi 1ms)!', en: '[OK] Marketing & HRD links restored cleanly (1ms latency)!' },
    ],
  },
  {
    code: 'INC-AD-MASS',
    channel: 'supervisor_call',
    reporterId: 'bu_linda',
    reporterName: 'Bu Linda',
    department: { id: 'Seluruh Kantor', en: 'Office-Wide', ja: '全社', zh: '全公司' },
    location: { id: 'Meja HRD / Konsol AD', en: 'HRD Desk / AD Console', ja: '人事部 / ADコンソール', zh: '人事部 / AD控制台' },
    targetDeviceId: 'hrd_pc_01',
    title: {
      id: 'INSIDEN KRITIS: Gangguan Massal Login Karyawan (AD/SSO)!',
      en: 'CRITICAL INCIDENT: Mass Employee Login Outage (AD/SSO)!',
      ja: '重大インシデント：社員ログイン一斉障害（AD/SSO）！',
      zh: '严重事件：员工大面积登录故障（AD/SSO）！',
    },
    summary: {
      id: 'Laporan darurat langsung: karyawan di beberapa divisi gagal login domain dengan pesan "Kerberos time skew / Auth Server unreachable".',
      en: 'Urgent direct report: staff across departments cannot sign into domain PCs ("Kerberos time skew / Auth Server unreachable").',
    },
    impact: {
      id: 'DAMPAK MASSAL — Sinkronisasi NTP Domain Controller meleset >5 menit sehingga token login ditolak.',
      en: 'WIDESPREAD IMPACT — Domain Controller NTP clock drifted >5 minutes, rejecting Kerberos login tickets.',
    },
    triageHint: {
      id: 'Segera sinkronkan waktu NTP Domain Controller & restart layanan Netlogon melalui Konsol AD (Meja HRD 02), minta bantuan Mas Arif, atau eskalasi L2.',
      en: 'Resync Domain Controller NTP clock & restart Netlogon via the AD Console (HRD Desk 02), ask Mas Arif, or escalate to L2.',
    },
    maxDurationSec: 170,
    stepLabels: [
      { id: '1. Cek Log Kerberos & Selisih Waktu NTP Domain', en: '1. Check Kerberos Auth Log & Domain NTP Drift' },
      { id: '2. Sinkronkan Jam NTP (w32tm /resync) & Restart Netlogon', en: '2. Resync NTP Clock (w32tm /resync) & Restart Netlogon' },
      { id: '3. Uji Autentikasi Login SSO Karyawan', en: '3. Verify Employee SSO Domain Login' },
    ],
    stepLogs: [
      { id: '[AD] Jam PDC Emulator meleset +7 menit 14 detik (Kerberos KRB_AP_ERR_SKEW).', en: '[AD] PDC Emulator clock drifted +7m 14s (Kerberos KRB_AP_ERR_SKEW).' },
      { id: '[AD] w32tm /resync berhasil! Selisih waktu 0.02 detik, Netlogon aktif.', en: '[AD] w32tm /resync succeeded! Clock drift 0.02s, Netlogon running.' },
      { id: '[OK] Sistem login karyawan seluruh kantor kembali berjalan normal!', en: '[OK] Office-wide employee domain login restored!' },
    ],
  },
  {
    code: 'INC-SEC-RANSOM',
    channel: 'network_alert',
    reporterId: 'mbak_nadia',
    reporterName: 'Mbak Nadia',
    department: { id: 'Divisi Marketing', en: 'Marketing Dept', ja: 'マーケティング部', zh: '市场部' },
    location: { id: 'Meja Marketing 01 (Endpoint Security)', en: 'Marketing Desk 01 (Endpoint)', ja: 'マーケティングデスク01', zh: '市场部1号工位' },
    targetDeviceId: 'marketing_pc_01',
    title: {
      id: 'ALERT KEAMANAN: Aktivitas Enkripsi Mencurigakan Terdeteksi di Marketing!',
      en: 'SECURITY ALERT: Suspicious File Encryption Detected in Marketing!',
      ja: 'セキュリティ警報：マーケティング部PCで不審な暗号化検知！',
      zh: '安全警报：市场部电脑检测到可疑加密行为！',
    },
    summary: {
      id: 'Sensor EDR mengirim alarm langsung: skrip mencurigakan mencoba mengakses folder bersama dari Meja Marketing 01! Harus segera diisolasi sebelum menyebar!',
      en: 'EDR sensor fired a direct alarm: suspicious script attempting mass file writes from Marketing Desk 01! Isolate immediately before lateral spread!',
    },
    impact: {
      id: 'DAMPAK KRITIS — Risiko penyebaran ransomware ke share NAS jika workstation tidak segera diisolasi.',
      en: 'CRITICAL IMPACT — Risk of lateral ransomware spread to NAS shares if workstation is not isolated immediately.',
    },
    triageHint: {
      id: 'Lakukan isolasi jaringan EDR pada Meja Marketing 01, hentikan proses berbahaya, dan jalankan pemindaian penuh — atau eskalasi cepat ke L2 SOC.',
      en: 'Trigger EDR network isolation on Marketing Desk 01, terminate the malicious process, and verify clean scan — or escalate to L2 SOC.',
    },
    maxDurationSec: 150,
    stepLabels: [
      { id: '1. Aktifkan Isolasi Jaringan EDR pada Workstation', en: '1. Engage EDR Network Containment on Host' },
      { id: '2. Hentikan Proses Skrip & Karantina Payload', en: '2. Terminate Malicious Process & Quarantine Payload' },
      { id: '3. Verifikasi Share NAS Utuh & Pulihkan Endpoint', en: '3. Verify NAS Shares Intact & Clear Endpoint' },
    ],
    stepLogs: [
      { id: '[EDR] Host Marketing-01 diisolasi dari LAN/SMB dalam 0.4 detik. Zero file NAS tersentuh!', en: '[EDR] Host Marketing-01 network-isolated in 0.4s. Zero NAS files touched!' },
      { id: '[EDR] Proses powershell.exe mencurigakan dihentikan & file payload dikarantina.', en: '[EDR] Malicious powershell.exe killed & payload quarantined.' },
      { id: '[OK] Pemindaian penuh bersih! Ancaman berhasil diredam sebelum menyebar.', en: '[OK] Full scan clean! Threat contained with zero data loss.' },
    ],
  },
  {
    code: 'INC-WIFI-MEET',
    channel: 'office_phone',
    reporterId: 'pak_budi',
    reporterName: 'Pak Budi',
    department: { id: 'Marketing & Tamu', en: 'Marketing & Guests', ja: 'マーケティング・来客', zh: '市场部与访客' },
    location: { id: 'Koridor Utama (Router Wi-Fi 6)', en: 'Main Corridor (Wi-Fi 6 Router)', ja: 'メイン廊下（Wi-Fiルーター）', zh: '主走廊（Wi-Fi路由器）' },
    targetDeviceId: 'wifi_router',
    title: {
      id: 'TELEPON DARURAT: Wi-Fi Kantor Putus Total Saat Demo Klien!',
      en: 'URGENT CALL: Office Wi-Fi Dropped Completely During Client Demo!',
      ja: '緊急電話：クライアントデモ中に社内Wi-Fiが完全切断！',
      zh: '紧急来电：客户演示期间办公Wi-Fi彻底断线！',
    },
    summary: {
      id: 'Pak Budi menelepon panik: seluruh laptop & tablet presentasi kehilangan Wi-Fi NusantaraCorp-5G saat demo langsung dengan klien!',
      en: 'Pak Budi called urgently: all laptops & demo tablets dropped off NusantaraCorp-5G mid-client demo!',
    },
    impact: {
      id: 'DAMPAK TINGGI — Radio 5GHz AP-CORP-01 mengalami DFS radar channel drop & DHCP pool macet.',
      en: 'HIGH IMPACT — AP-CORP-01 5GHz radio triggered a DFS channel drop & stalled wireless DHCP.',
    },
    triageHint: {
      id: 'Langsung ke Konsol Router Wi-Fi di Koridor Utama untuk memindahkan kanal non-DFS, flush DHCP & reboot cepat!',
      en: 'Rush to the Corridor Wi-Fi Router to switch to a clean non-DFS channel, flush DHCP & quick-reboot!',
    },
    maxDurationSec: 155,
    stepLabels: [
      { id: '1. Cek Log Radio 5GHz & Kabel WAN Router', en: '1. Check 5GHz Radio Log & WAN Uplink' },
      { id: '2. Pindah ke Kanal Non-DFS 36 & Bersihkan DHCP', en: '2. Lock Non-DFS Channel 36 & Flush DHCP' },
      { id: '3. Verifikasi Sinyal & Koneksi Laptop Demo', en: '3. Verify Signal & Demo Client Connectivity' },
    ],
    stepLogs: [
      { id: '[WIFI] DFS radar event memaksa radio 5GHz mati sementara pada kanal 52.', en: '[WIFI] DFS radar event forced 5GHz radio down on channel 52.' },
      { id: '[WIFI] Kanal dikunci ke 5GHz Ch 36 (Non-DFS) & lease DHCP usang dibersihkan.', en: '[WIFI] Locked to 5GHz Ch 36 (Non-DFS) & flushed stale DHCP leases.' },
      { id: '[OK] Sinyal NusantaraCorp-5G kembali penuh (-42 dBm) dan demo klien lanjut lancar!', en: '[OK] NusantaraCorp-5G back at -42 dBm and client demo resumed!' },
    ],
  },
  {
    code: 'INC-FIN-PC-FREEZE',
    channel: 'walk_in',
    reporterId: 'bu_rina',
    reporterName: 'Bu Rina',
    department: { id: 'Divisi Finance', en: 'Finance Dept', ja: '経理部', zh: '财务部' },
    location: { id: 'Meja Finance 02', en: 'Finance Desk 02', ja: '経理部デスク02', zh: '财务部2号工位' },
    targetDeviceId: 'finance_pc_02',
    title: {
      id: 'WALK-IN MENDESAK: PC Finance Freeze Total 10 Menit Sebelum Transfer Bank!',
      en: 'URGENT WALK-IN: Finance PC Frozen 10 Mins Before Bank Cutoff!',
      ja: '駆け込み緊急：銀行送金締切10分前に経理PCフリーズ！',
      zh: '紧急上门报修：银行转账截止前10分钟财务电脑死机！',
    },
    summary: {
      id: 'Bu Rina menghampiri langsung: PC Finance #02 hang berat dengan kipas meraung saat ekspor batch payroll bank!',
      en: 'Bu Rina walked straight up: Finance PC #02 is locked up with screaming fans while exporting the bank payroll batch!',
    },
    impact: {
      id: 'DAMPAK TINGGI — Batas waktu transfer bank semakin dekat; proses background ERP deadlock & thermal throttling.',
      en: 'HIGH IMPACT — Bank transfer cutoff imminent; background ERP worker deadlocked & CPU throttling.',
    },
    triageHint: {
      id: 'Segera ke Meja Finance 02 untuk menghentikan proses hang tanpa kehilangan draft, cek thermal, dan verifikasi ekspor bank!',
      en: 'Head to Finance Desk 02 to safely clear the deadlocked worker without losing drafts, check thermals, and verify bank export!',
    },
    maxDurationSec: 150,
    stepLabels: [
      { id: '1. Cek Resource Monitor & Kunci Proses Deadlock', en: '1. Inspect Resource Monitor & Deadlocked Worker' },
      { id: '2. Bersihkan Deadlock Worker Tanpa Mematikan Draft', en: '2. Clear Deadlocked Worker Preserving Draft' },
      { id: '3. Verifikasi Ekspor Batch Bank Berjalan Normal', en: '3. Verify Bank Batch Export Completes Cleanly' },
    ],
    stepLogs: [
      { id: '[PERF] Worker sync ERP macet di 98% CPU (memory leak 11GB). Draft utama aman di autosave.', en: '[PERF] ERP sync worker deadlocked at 98% CPU (11GB leak). Main draft safe.' },
      { id: '[PERF] Worker macet dihentikan bersih; CPU turun ke 14% dan UI langsung responsif!', en: '[PERF] Cleared deadlocked worker cleanly; CPU dropped to 14% and UI responsive!' },
      { id: '[OK] Batch payroll bank berhasil diekspor tepat waktu sebelum cutoff!', en: '[OK] Bank payroll batch exported cleanly ahead of cutoff!' },
    ],
  },
  {
    code: 'INC-SEC-BEC',
    channel: 'supervisor_call',
    reporterId: 'bu_rina',
    reporterName: 'Bu Rina',
    department: { id: 'Divisi Finance', en: 'Finance Dept', ja: '経理部', zh: '财务部' },
    location: { id: 'Meja Finance 01 (Mail Gateway)', en: 'Finance Desk 01 (Mail Gateway)', ja: '経理部デスク01', zh: '财务部1号工位' },
    targetDeviceId: 'finance_pc_01',
    title: {
      id: 'ALERT BEC: Email Spoofing Transfer Rekening Direksi di Finance!',
      en: 'BEC ALERT: Executive Spoofed Wire Transfer Email in Finance!',
      ja: 'BEC警報：経理部宛の役員なりすまし送金メール！',
      zh: 'BEC 警报：财务部收到高管仿冒转账邮件！',
    },
    summary: {
      id: 'Bu Rina curiga menerima email mendesak mengatasnamakan Direksi meminta transfer Rp 480 Juta ke rekening vendor baru, disertai aturan auto-forward tersembunyi di inbox!',
      en: 'Bu Rina flagged an urgent email impersonating the CFO requesting an IDR 480M wire transfer to an unknown account, plus a hidden inbox forwarding rule!',
      ja: 'リナさんが役員なりすましの緊急送金依頼と不審な自動転送ルールを検知しました。',
      zh: 'Rina女士发现仿冒高管的紧急大额转账邮件，且邮箱内存在隐藏的自动转发规则！',
    },
    impact: {
      id: 'DAMPAK KRITIS — Risiko kerugian finansial besar (Business Email Compromise) & kebocoran korespondensi Finance.',
      en: 'CRITICAL IMPACT — High risk of fraudulent wire transfer (BEC) & Finance email leakage.',
    },
    triageHint: {
      id: 'Segera verifikasi header SPF/DKIM di Meja Finance 01, hapus aturan auto-forward berbahaya, cabut sesi OAuth, dan blokir domain spoofing.',
      en: 'Inspect SPF/DKIM headers at Finance Desk 01, delete the hidden auto-forward rule, revoke OAuth tokens, and block the spoofed domain.',
    },
    maxDurationSec: 160,
    stepLabels: [
      { id: '1. Audit Header SPF/DKIM & Cek Aturan Auto-Forward Inbox', en: '1. Audit SPF/DKIM Headers & Hidden Inbox Rules' },
      { id: '2. Hapus Aturan Forwarding & Cabut Sesi OAuth Mencurigakan', en: '2. Remove Forwarding Rule & Revoke OAuth Sessions' },
      { id: '3. Blokir Domain Spoofing di Mail Gateway & Konfirmasi Finance', en: '3. Block Spoofed Domain on Gateway & Confirm Safe' },
    ],
    stepLogs: [
      { id: '[BEC] Header SPF=FAIL (domain mirip nusantara-corp.co). Ditemukan rule forward ke eksternal!', en: '[BEC] SPF=FAIL (lookalike domain nusantara-corp.co). Found hidden external forward rule!' },
      { id: '[BEC] Rule auto-forward dihapus, token sesi dicabut, dan MFA Finance diverifikasi ulang.', en: '[BEC] Removed forwarding rule, revoked active tokens, and re-verified Finance MFA.' },
      { id: '[OK] Transfer palsu berhasil dicegah dan domain spoofing diblokir global!', en: '[OK] Fraudulent wire stopped and lookalike domain blocked office-wide!' },
    ],
  },
  {
    code: 'INC-SEC-ROGUE',
    channel: 'device_alarm',
    reporterId: 'pak_agus',
    reporterName: 'Pak Agus',
    department: { id: 'Keamanan Jaringan', en: 'Network Security', ja: 'ネットワークセキュリティ', zh: '网络安全' },
    location: { id: 'Ruang Server (Switch SW-01)', en: 'Server Room (Switch SW-01)', ja: 'サーバールーム (SW-01)', zh: '服务器机房 (SW-01)' },
    targetDeviceId: 'server_rack_core',
    title: {
      id: 'ALERT NAC: Rogue Device & DHCP Liar Terdeteksi di Switch Kantor!',
      en: 'NAC ALERT: Unauthorized Rogue Device & Rogue DHCP on Office Switch!',
      ja: 'NAC警報：社内スイッチに不正デバイス＆偽DHCP検知！',
      zh: 'NAC 警报：办公交换机检测到非法接入设备与伪造 DHCP！',
    },
    summary: {
      id: 'Sensor NAC mendeteksi perangkat tak terdaftar (MAC asing) menyebarkan DHCP palsu dan melakukan pemindaian ARP pada VLAN kantor!',
      en: 'NAC sensor detected an unregistered MAC address broadcasting rogue DHCP offers and ARP scanning across corporate VLANs!',
      ja: '未登録MACアドレスの不正端末が偽DHCPとARPスキャンを実行中です！',
      zh: 'NAC 探针检测到未注册 MAC 设备正在办公网段发送伪造 DHCP 并执行 ARP 扫描！',
    },
    impact: {
      id: 'DAMPAK TINGGI — Risiko Man-in-the-Middle (MITM) & pencurian trafik internal karyawan.',
      en: 'HIGH IMPACT — Active Man-in-the-Middle (MITM) & internal traffic interception risk.',
    },
    triageHint: {
      id: 'Periksa tabel MAC Core Switch Ruang Server, isolasi port perangkat liar dengan Port-Security, dan aktifkan DHCP Snooping.',
      en: 'Inspect Core Switch MAC table in Server Room, shut down the rogue port via Port-Security, and enforce DHCP Snooping.',
    },
    maxDurationSec: 155,
    stepLabels: [
      { id: '1. Lacak MAC Asing pada Tabel CAM Core Switch SW-01', en: '1. Trace Unregistered MAC on SW-01 CAM Table' },
      { id: '2. Admin-Shutdown Port Rogue & Aktifkan Port-Security', en: '2. Admin-Shutdown Rogue Port & Enable Port-Security' },
      { id: '3. Verifikasi DHCP Snooping & Bersihkan Cache ARP', en: '3. Enforce DHCP Snooping & Verify Clean ARP Table' },
    ],
    stepLogs: [
      { id: '[NAC] Rogue MAC DE:AD:BE:EF:44:19 terdeteksi pada Port Gi0/20 menyebarkan DHCP palsu.', en: '[NAC] Rogue MAC DE:AD:BE:EF:44:19 located on Port Gi0/20 offering rogue DHCP.' },
      { id: '[NAC] Port Gi0/20 di-shutdown permanen dan 802.1X Port-Security diaktifkan.', en: '[NAC] Port Gi0/20 admin-shutdown and 802.1X Port-Security enforced.' },
      { id: '[OK] Rogue device terisolasi! DHCP Snooping & tabel ARP kantor kembali bersih.', en: '[OK] Rogue device isolated! DHCP Snooping & corporate ARP table verified clean.' },
    ],
  },
  {
    code: 'INC-SEC-EXFIL',
    channel: 'network_alert',
    reporterId: 'bu_linda',
    reporterName: 'Bu Linda',
    department: { id: 'Divisi HRD', en: 'HRD Dept', ja: '人事部', zh: '人事部' },
    location: { id: 'Meja HRD 01 (DLP Sensor)', en: 'HRD Desk 01 (DLP Sensor)', ja: '人事部デスク01', zh: '人事部1号工位' },
    targetDeviceId: 'hrd_pc_01',
    title: {
      id: 'ALERT DLP: Lonjakan Unggahan Data HRD (2.4 GB) ke Server Asing!',
      en: 'DLP ALERT: Massive 2.4 GB HRD Data Upload to Unknown External Server!',
      ja: 'DLP警報：人事部PCから外部サーバーへ2.4GBの異常送信！',
      zh: 'DLP 警报：人事部主机正向陌生外部服务器外传 2.4 GB 敏感数据！',
    },
    summary: {
      id: 'Gateway DLP menangkap unggahan terenkripsi besar-besaran berisi arsip KTP & kontrak karyawan dari HRD-PC-01 menuju IP luar negeri!',
      en: 'DLP gateway flagged a massive encrypted archive upload containing employee ID & contract records from HRD-PC-01 to an overseas IP!',
      ja: 'DLPが社員契約書アーカイブの海外IPへの大量送信を検知しました！',
      zh: 'DLP 网关截获 HRD-PC-01 向境外 IP 批量上传员工合同与身份档案的加密流量！',
    },
    impact: {
      id: 'DAMPAK KRITIS — Kebocoran data pribadi (PII) karyawan & pelanggaran kepatuhan PDP.',
      en: 'CRITICAL IMPACT — Severe employee PII data breach & regulatory compliance violation.',
    },
    triageHint: {
      id: 'Segera blokir koneksi outbound di HRD-PC-01, hentikan proses eksfiltrasi, dan amankan bukti log DLP untuk tim SOC.',
      en: 'Block outbound egress on HRD-PC-01 immediately, kill the exfiltration script, and preserve DLP logs for SOC.',
    },
    maxDurationSec: 150,
    stepLabels: [
      { id: '1. Verifikasi Proses & Tujuan IP di Sensor DLP HRD-PC-01', en: '1. Inspect Process & Egress IP on HRD-PC-01 DLP' },
      { id: '2. Putus Koneksi Outbound & Hentikan Skrip Sinkronisasi', en: '2. Sever Outbound Session & Kill Sync Script' },
      { id: '3. Amankan Arsip Staging & Verifikasi Zero Transfer Aktif', en: '3. Quarantine Staging Archive & Confirm Zero Egress' },
    ],
    stepLogs: [
      { id: '[DLP] Skrip rclone_sync.exe sedang mengunggah HR_PII_2026.7z ke 203.0.113.77:443.', en: '[DLP] rclone_sync.exe uploading HR_PII_2026.7z to 203.0.113.77:443.' },
      { id: '[DLP] Koneksi diputus, IP diblokir di firewall, & proses eksfiltrasi dihentikan paksa.', en: '[DLP] Egress severed, IP blocked on perimeter FW, & exfil process terminated.' },
      { id: '[OK] Arsip staging diamankan! Transfer data sensitif berhasil digagalkan.', en: '[OK] Staging archive quarantined! Sensitive data leak prevented.' },
    ],
  },
  {
    code: 'INC-VPN-BREACH',
    channel: 'network_alert',
    reporterId: 'pak_budi',
    reporterName: 'Pak Budi',
    department: { id: 'Infrastruktur & VPN', en: 'Infrastructure & VPN', ja: 'インフラ・VPN', zh: '基础设施与VPN' },
    location: { id: 'Koridor Utama (VPN / Gateway)', en: 'Main Corridor (VPN / Gateway)', ja: 'メイン廊下（VPN/GW）', zh: '主走廊（VPN网关）' },
    targetDeviceId: 'wifi_router',
    title: {
      id: 'ALERT VPN: Sesi VPN Terkompromi Memindai Subnet Internal Kantor!',
      en: 'VPN ALERT: Compromised VPN Tunnel Scanning Internal Corporate Subnets!',
      ja: 'VPN警報：侵害されたVPNセッションが社内サブネットをスキャン中！',
      zh: 'VPN 警报：被盗 VPN 会话正在扫描公司内网网段！',
    },
    summary: {
      id: 'Sesi NusaVPN dari lokasi luar negeri yang tidak wajar tiba-tiba melakukan port scanning SMB/RDP ke seluruh VLAN Finance & Server!',
      en: 'A NusaVPN tunnel from an anomalous overseas exit node is actively scanning SMB/RDP ports across Finance & Server VLANs!',
      ja: '海外ノードからの不審なVPNトンネルが経理・サーバーVLANをポートスキャン中！',
      zh: '来自异常境外节点的 NusaVPN 隧道正在扫描财务部与服务器 VLAN 的 SMB/RDP 端口！',
    },
    impact: {
      id: 'DAMPAK KRITIS — Penyerang memiliki akses langsung ke jaringan internal melalui sertifikat VPN curian.',
      en: 'CRITICAL IMPACT — Attacker holds direct internal LAN foothold via stolen VPN session.',
    },
    triageHint: {
      id: 'Cabut sesi VPN terkompromi di Gateway Koridor, blokir IP sumber, dan rotasi sertifikat ZeroTrust.',
      en: 'Revoke the hijacked VPN tunnel on the Corridor Gateway, block the source IP, and rotate ZeroTrust certificates.',
    },
    maxDurationSec: 155,
    stepLabels: [
      { id: '1. Inspeksi Tabel Sesi Aktif NusaVPN & Sumber IP', en: '1. Inspect Active NusaVPN Session Table & Source IP' },
      { id: '2. Cabut Tunnel Terkompromi & Blokir IP di Perimeter FW', en: '2. Revoke Compromised Tunnel & Block Source IP' },
      { id: '3. Verifikasi Zero Scan Internal & Rotasi Kunci VPN', en: '3. Verify Zero Internal Scans & Rotate VPN Cert' },
    ],
    stepLogs: [
      { id: '[VPN] Sesi VPN #4421 (198.51.100.44) memindai 10.10.2.0/24 port 445 & 3389.', en: '[VPN] Session #4421 (198.51.100.44) scanning 10.10.2.0/24 on ports 445 & 3389.' },
      { id: '[VPN] Tunnel diputus paksa, sertifikat klien dicabut, & IP diblokir perimeter.', en: '[VPN] Tunnel terminated, client cert revoked, & source IP blocked at perimeter.' },
      { id: '[OK] Pemindaian subnet berhenti total dan gateway VPN kembali aman!', en: '[OK] Internal subnet scanning halted and VPN gateway secured!' },
    ],
  },
];

export class UrgentIncidentSystem {
  public active: UrgentIncident | null = null;
  public history: UrgentIncident[] = [];
  private seq = 1;
  private triggeredCount = 0;
  private maxIncidents = 3;
  private nextTriggerSec = 105 + Math.floor(Math.random() * 55);
  private usedCodes = new Set<string>();

  reset(maxIncidents = 3, firstIncidentMinSec = 105): void {
    this.active = null;
    this.history = [];
    this.seq = 1;
    this.triggeredCount = 0;
    this.maxIncidents = Math.max(0, maxIncidents);
    this.usedCodes.clear();
    // First ticketless urgent incident arrives organically after archetype-tuned delay
    this.nextTriggerSec = firstIncidentMinSec + Math.floor(Math.random() * 55);
  }

  triggerRandom(officeTime: string): UrgentIncident | null {
    if (this.active) return null;
    let pool = INCIDENT_TEMPLATES.filter((t) => !this.usedCodes.has(t.code));
    if (pool.length === 0) {
      this.usedCodes.clear();
      pool = INCIDENT_TEMPLATES;
    }
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    this.usedCodes.add(tpl.code);

    const inc: UrgentIncident = {
      id: `URG-${String(this.seq++).padStart(2, '0')}`,
      code: tpl.code,
      channel: tpl.channel,
      reporterId: tpl.reporterId,
      reporterName: tpl.reporterName,
      department: tpl.department,
      location: tpl.location,
      targetDeviceId: tpl.targetDeviceId,
      title: tpl.title,
      summary: tpl.summary,
      impact: tpl.impact,
      triageHint: tpl.triageHint,
      startedAt: officeTime,
      timeRemainingSec: tpl.maxDurationSec,
      maxDurationSec: tpl.maxDurationSec,
      status: 'Active',
      impactAssessed: false,
      stepsDone: 0,
      stepsRequired: tpl.stepLabels.length,
      stepLabels: tpl.stepLabels,
      stepLogs: tpl.stepLogs,
    };

    this.active = inc;
    this.triggeredCount += 1;
    return inc;
  }

  update(
    dt: number,
    playingElapsedSec: number,
    officeTime: string,
    disasterActive: boolean,
    isLunchBreak: boolean,
  ): { justTriggered: UrgentIncident | null; justExpired: UrgentIncident | null } {
    let justTriggered: UrgentIncident | null = null;
    let justExpired: UrgentIncident | null = null;

    if (!this.active) {
      // Organic ticketless urgent incidents scaled by workday archetype, never overlapping overheat disaster or lunch break
      if (
        !disasterActive &&
        !isLunchBreak &&
        this.triggeredCount < this.maxIncidents &&
        playingElapsedSec >= this.nextTriggerSec
      ) {
        justTriggered = this.triggerRandom(officeTime);
        // Next possible incident 220-320s later so pace stays comfortable & unpredictable
        this.nextTriggerSec = playingElapsedSec + 220 + Math.floor(Math.random() * 100);
      }
      return { justTriggered, justExpired };
    }

    this.active.timeRemainingSec = Math.max(0, this.active.timeRemainingSec - dt);
    if (this.active.timeRemainingSec <= 0) {
      const expired = this.active;
      expired.status = 'Expired';
      this.history.unshift(expired);
      this.active = null;
      justExpired = expired;
    }

    return { justTriggered, justExpired };
  }

  assessImpact(): boolean {
    if (!this.active) return false;
    this.active.impactAssessed = true;
    return true;
  }

  performNextStep(): { ok: boolean; completed: boolean; log?: LocalizedText; repReward: number } {
    if (!this.active) return { ok: false, completed: false, repReward: 0 };
    const idx = this.active.stepsDone;
    if (idx >= this.active.stepsRequired) {
      return { ok: false, completed: true, repReward: 0 };
    }
    const log = this.active.stepLogs[idx];
    this.active.stepsDone += 1;
    if (this.active.stepsDone >= this.active.stepsRequired) {
      const fastBonus = this.active.timeRemainingSec >= this.active.maxDurationSec * 0.45 ? 6 : 0;
      const triageBonus = this.active.impactAssessed ? 4 : 0;
      const repReward = 18 + fastBonus + triageBonus;
      const done = this.active;
      done.status = 'Handled';
      this.history.unshift(done);
      this.active = null;
      return { ok: true, completed: true, log, repReward };
    }
    return { ok: true, completed: false, log, repReward: 0 };
  }

  askSeniorHelp(): { ok: boolean; incident: UrgentIncident | null; repReward: number } {
    if (!this.active) return { ok: false, incident: null, repReward: 0 };
    const inc = this.active;
    inc.status = 'SeniorAssisted';
    this.history.unshift(inc);
    this.active = null;
    return { ok: true, incident: inc, repReward: 12 };
  }

  escalateToL2(): { ok: boolean; incident: UrgentIncident | null; repReward: number } {
    if (!this.active) return { ok: false, incident: null, repReward: 0 };
    const inc = this.active;
    inc.status = 'Escalated';
    this.history.unshift(inc);
    this.active = null;
    return { ok: true, incident: inc, repReward: 8 };
  }

  formatCountdown(): string {
    if (!this.active) return '00:00';
    const s = Math.max(0, Math.ceil(this.active.timeRemainingSec));
    const mm = Math.floor(s / 60);
    const ss = s % 60;
    return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  }
}
