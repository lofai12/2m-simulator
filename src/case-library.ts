import type {
  LocalizedText,
  TicketCategory,
  TicketDifficulty,
  TicketPriority,
  TicketWorkType,
} from './types';

export interface ParametricCaseSpec {
  category: TicketCategory;
  workType: TicketWorkType;
  difficulty: TicketDifficulty;
  priority: TicketPriority;
  targetDeviceId: string;
  reporterId: string;
  reporterName: string;
  department: LocalizedText;
  location: LocalizedText;
  title: LocalizedText;
  subtitle: LocalizedText;
  glossary: LocalizedText;
  description: LocalizedText;
  notes: LocalizedText;
  reporterClue: LocalizedText;
  mentorClue: LocalizedText;
  chronology: Array<{ offsetMin: number; event: LocalizedText }>;
  initialLog: string;
  cards: [
    { title: LocalizedText; bad: LocalizedText; good: LocalizedText },
    { title: LocalizedText; bad: LocalizedText; good: LocalizedText },
    { title: LocalizedText; bad: LocalizedText; good: LocalizedText },
  ];
  steps: [
    { label: LocalizedText; log: LocalizedText },
    { label: LocalizedText; log: LocalizedText },
    { label: LocalizedText; log: LocalizedText },
  ];
  verifyLabel: LocalizedText;
  verifyLog: LocalizedText;
  trapLabel: LocalizedText;
  trapMsg: LocalizedText;
  trapSafety?: boolean;
  correctReport: LocalizedText;
  wrongReport1: LocalizedText;
  wrongReport2: LocalizedText;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Parametric generators across 16+ IT Support domains.
 * Each call rolls realistic error codes, hosts, ports, services, and root causes,
 * producing 300+ distinct solvable troubleshooting scenarios.
 */
export const PARAMETRIC_CASE_GENERATORS: Array<{
  category: TicketCategory;
  targetDeviceId: string;
  build: () => ParametricCaseSpec;
}> = [
  // 1. EMAIL: Mailbox Quota Full & Auto-Archive
  {
    category: 'email',
    targetDeviceId: 'finance_pc_03',
    build: () => {
      const pct = pick([98, 99, 100]);
      const quotaGb = pick([50, 100]);
      const mailbox = pick(['finance.billing@nusantara.co.id', 'payroll@nusantara.co.id', 'audit.ap@nusantara.co.id']);
      return {
        category: 'email',
        workType: 'Service Request',
        difficulty: 'Basic',
        priority: 'High',
        targetDeviceId: 'finance_pc_03',
        reporterId: 'mbak_dewi',
        reporterName: 'Mbak Dewi',
        department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
        location: { id: 'Meja Finance 03', en: 'Finance Desk 03', ja: '経理部デスク03', zh: '财务部3号工位' },
        title: {
          id: `Mailbox Email Penuh ${pct}% (${quotaGb}GB) — Tidak Bisa Kirim/Terima`,
          en: `Email Mailbox ${pct}% Full (${quotaGb}GB) — Send/Receive Blocked`,
          ja: `メールボックス容量${pct}%超過（${quotaGb}GB）送受信不可`,
          zh: `企业邮箱容量已满${pct}%（${quotaGb}GB）无法收发邮件`,
        },
        subtitle: { id: 'MANAJEMEN KUOTA EXCHANGE & ARSIP PST', en: 'EXCHANGE QUOTA & ARCHIVE MANAGEMENT' },
        glossary: {
          id: 'Mailbox yang menyentuh batas kuota otomatis memblokir pengiriman email. Aktifkan Online Archive, bersihkan folder Recoverable Items, lalu verifikasi kuota.',
          en: 'A mailbox at quota blocks outbound mail. Enable Online Archive, purge expired Recoverable Items, and verify free quota.',
        },
        description: {
          id: `Akun ${mailbox} mencapai ${pct}% dari batas ${quotaGb}GB dan menampilkan error "Your mailbox is full".`,
          en: `Account ${mailbox} reached ${pct}% of its ${quotaGb}GB limit and rejects outgoing messages.`,
        },
        notes: {
          id: 'Jangan hapus Inbox aktif! Pindahkan email >2 tahun ke Online Archive dan bersihkan Dumpster/Deleted Items.',
          en: 'Never wipe active Inbox! Move mail >2 years old to Online Archive and empty Recoverable Deleted Items.',
        },
        reporterClue: {
          id: `Email ${mailbox} muncul peringatan merah kuota ${quotaGb}GB penuh. Padahal email lama masih butuh diarsip buat audit!`,
          en: `My ${mailbox} shows a red ${quotaGb}GB quota warning. We still need older mail archived for audits!`,
        },
        mentorClue: {
          id: 'Aktifkan Online Archive untuk email lama (>2 tahun), bersihkan Deleted/Recoverable Items, lalu kompres OST!',
          en: 'Enable Online Archive for mail >2 years old, purge Recoverable Items, then compact the OST cache!',
        },
        chronology: [
          { offsetMin: -20, event: { id: `Peringatan kuota ${pct}% muncul pada ${mailbox}.`, en: `${pct}% quota alert triggered on ${mailbox}.` } },
          { offsetMin: -6, event: { id: 'Pengiriman lampiran laporan gagal (552 Mailbox Quota Exceeded).', en: 'Outbound report bounced with 552 Mailbox Quota Exceeded.' } },
          { offsetMin: 0, event: { id: 'Tiket masuk ke ServiceDesk Pro.', en: 'Ticket submitted to ServiceDesk Pro.' } },
        ],
        initialLog: `[EXCH] ${mailbox}: ${pct}% (${quotaGb}GB/${quotaGb}GB). Status: ProhibitSend.`,
        cards: [
          { title: { id: 'Analisis Ukuran Folder', en: 'Folder Size Audit' }, bad: { id: `${pct}% Penuh (${quotaGb}GB)`, en: `${pct}% Full (${quotaGb}GB)` }, good: { id: '24GB Arsip Teridentifikasi ✓', en: '24GB Archivable Identified ✓' } },
          { title: { id: 'Online Archive Policy', en: 'Online Archive Policy' }, bad: { id: 'Belum Diaktifkan', en: 'Not Enabled' }, good: { id: 'Archive >2 Thn Aktif ✓', en: 'Archive >2 Yr Active ✓' } },
          { title: { id: 'Recoverable Items', en: 'Recoverable Items' }, bad: { id: '6.4GB Sampah Tertahan', en: '6.4GB Retained Trash' }, good: { id: 'Dibersihkan Aman ✓', en: 'Purged Safely ✓' } },
        ],
        steps: [
          { label: { id: '1. Audit Ukuran Folder & Identifikasi Lampiran Lama', en: '1. Audit Folder Sizes & Old Attachments' }, log: { id: '[MAIL] Ditemukan 18GB email >2 tahun & 6.4GB di Recoverable Deleted Items.', en: '[MAIL] Found 18GB mail >2 years old & 6.4GB in Recoverable Deleted Items.' } },
          { label: { id: '2. Aktifkan Online Archive & Pindahkan Email >2 Thn', en: '2. Enable Online Archive & Move >2yr Mail' }, log: { id: '[EXCH] Retention policy Archive aktif. 18GB dipindahkan aman tanpa hilang data.', en: '[EXCH] Archive retention policy applied. 18GB moved safely with zero data loss.' } },
          { label: { id: '3. Bersihkan Recoverable Items & Compact OST', en: '3. Purge Recoverable Items & Compact OST' }, log: { id: '[OST] 6.4GB sampah terhapus & file OST dikompres. Kuota turun ke 51%!', en: '[OST] Purged 6.4GB trash & compacted OST. Quota usage dropped to 51%!' } },
        ],
        verifyLabel: { id: 'Uji Kirim & Terima Email Baru', en: 'Test Outbound & Inbound Mail' },
        verifyLog: { id: `[OK] ${mailbox} kini 51% terpakai. Pengiriman & penerimaan email kembali lancar!`, en: `[OK] ${mailbox} now at 51% quota. Send/Receive verified healthy!` },
        trapLabel: { id: 'Hapus Permanen Seluruh Folder Inbox & Sent', en: 'Permanently Wipe Inbox & Sent Folders' },
        trapMsg: { id: 'PELANGGARAN AUDIT! Menghapus Inbox & Sent menghilangkan bukti transaksi resmi Finance!', en: 'AUDIT VIOLATION! Wiping Inbox & Sent destroyed official Finance records!' },
        trapSafety: true,
        correctReport: { id: `Audit kuota ${mailbox}, aktifkan Online Archive untuk email >2 tahun, bersihkan Recoverable Items, dan verifikasi Send/Receive normal.`, en: `Audited ${mailbox} quota, enabled Online Archive for >2yr mail, purged Recoverable Items, and verified Send/Receive.` },
        wrongReport1: { id: 'Menghapus seluruh Inbox karyawan agar ruang email kosong.', en: 'Deleted entire employee Inbox to free space.' },
        wrongReport2: { id: 'Mengganti SSD komputer karena kuota server Exchange penuh.', en: 'Replaced workstation SSD for an Exchange server quota issue.' },
      };
    },
  },

  // 2. EMAIL: Shared Mailbox & Calendar Sync
  {
    category: 'email',
    targetDeviceId: 'hrd_pc_01',
    build: () => {
      const sharedAddr = pick(['recruitment@nusantara.co.id', 'hr.ops@nusantara.co.id', 'onboarding@nusantara.co.id']);
      return {
        category: 'email',
        workType: 'Configuration',
        difficulty: 'Intermediate',
        priority: 'Normal',
        targetDeviceId: 'hrd_pc_01',
        reporterId: 'bu_linda',
        reporterName: 'Bu Linda',
        department: { id: 'HRD', en: 'HRD', ja: '人事部', zh: '人事部' },
        location: { id: 'Meja HRD 02', en: 'HRD Desk 02', ja: '人事部デスク02', zh: '人事部2号工位' },
        title: {
          id: `Shared Mailbox ${sharedAddr} Gagal Kirim (Send-As Denied)`,
          en: `Shared Mailbox ${sharedAddr} Send-As Permission Denied`,
          ja: `共有メールボックス ${sharedAddr} 送信権限エラー`,
          zh: `共享邮箱 ${sharedAddr} 代理发送权限被拒`,
        },
        subtitle: { id: 'KONFIGURASI SHARED MAILBOX & AUTODISCOVER', en: 'SHARED MAILBOX & AUTODISCOVER CONFIG' },
        glossary: {
          id: 'Untuk mengirim email atas nama Shared Mailbox, user perlu izin Full Access + Send As di Exchange Admin dan profil AutoDiscover yang segar.',
          en: 'Sending from a Shared Mailbox requires both Full Access and Send As delegation in Exchange Admin plus a refreshed AutoDiscover cache.',
        },
        description: {
          id: `Bu Linda bisa membaca Inbox ${sharedAddr}, tetapi gagal membalas undangan kandidat ("You do not have permission to send on behalf of this user").`,
          en: `Bu Linda can read ${sharedAddr} but gets a permission error when sending candidate interview invites.`,
        },
        notes: {
          id: 'Verifikasi izin delegasi Send-As di Exchange Admin, refresh cache AutoDiscover Outlook, lalu uji kirim email.',
          en: 'Verify Send-As delegation in Exchange Admin, refresh Outlook AutoDiscover cache, then test outbound reply.',
        },
        reporterClue: {
          id: `Saya bisa buka email masuk di ${sharedAddr}, tapi pas klik Send muncul error tidak punya izin Send-As.`,
          en: `I can read ${sharedAddr}, but hitting Send throws a Send-As permission error.`,
        },
        mentorClue: {
          id: 'Cek delegasi Exchange: biasanya cuma Full Access yang tercentang tanpa Send-As! Tambahkan Send-As lalu refresh AutoDiscover.',
          en: 'Check Exchange delegation: Full Access is often granted without Send-As! Grant Send-As then refresh AutoDiscover.',
        },
        chronology: [
          { offsetMin: -14, event: { id: `Bu Linda membalas jadwal interview lewat ${sharedAddr}.`, en: `Bu Linda replied to interview schedule via ${sharedAddr}.` } },
          { offsetMin: -5, event: { id: 'Exchange menolak pengiriman dengan NDR 550 5.7.60 SendAsDenied.', en: 'Exchange rejected mail with NDR 550 5.7.60 SendAsDenied.' } },
          { offsetMin: 0, event: { id: 'Permintaan konfigurasi email masuk ke ServiceDesk Pro.', en: 'Email configuration request logged.' } },
        ],
        initialLog: `[EXCH] NDR 550 5.7.60 SendAsDenied on ${sharedAddr}. FullAccess=True, SendAs=False.`,
        cards: [
          { title: { id: 'Izin Delegasi Exchange', en: 'Exchange Delegation' }, bad: { id: 'Send-As Belum Aktif', en: 'Send-As Missing' }, good: { id: 'Full Access + Send-As ✓', en: 'Full Access + Send-As ✓' } },
          { title: { id: 'Cache AutoDiscover', en: 'AutoDiscover Cache' }, bad: { id: 'Profil Lama Tertahan', en: 'Stale Profile Cache' }, good: { id: 'Disinkronkan Ulang ✓', en: 'Resynced Clean ✓' } },
          { title: { id: 'Uji Kirim Delegasi', en: 'Delegated Send Test' }, bad: { id: 'NDR 550 5.7.60', en: 'NDR 550 5.7.60' }, good: { id: 'Terkirim Normal ✓', en: 'Delivered OK ✓' } },
        ],
        steps: [
          { label: { id: '1. Audit Delegasi Mailbox di Exchange Console', en: '1. Audit Mailbox Delegation in Exchange' }, log: { id: `[EXCH] Terkonfirmasi: akun linda.hrd hanya punya FullAccess pada ${sharedAddr}, SendAs kosong.`, en: `[EXCH] Confirmed: linda.hrd has FullAccess on ${sharedAddr}, missing SendAs.` } },
          { label: { id: '2. Berikan Izin Send-As Sesuai Approval HRD', en: '2. Grant Send-As Permission per HRD Policy' }, log: { id: `[EXCH] Add-RecipientPermission SendAs diterapkan untuk linda.hrd pada ${sharedAddr}.`, en: `[EXCH] Granted SendAs permission to linda.hrd on ${sharedAddr}.` } },
          { label: { id: '3. Refresh Cache AutoDiscover & Offline Address Book', en: '3. Refresh AutoDiscover & Address Book' }, log: { id: '[OUTLOOK] Offline Address Book & AutoDiscover diperbarui bersih.', en: '[OUTLOOK] Offline Address Book & AutoDiscover refreshed.' } },
        ],
        verifyLabel: { id: 'Uji Kirim Email via Shared Mailbox', en: 'Verify Shared Mailbox Send Test' },
        verifyLog: { id: `[OK] Email tes dari ${sharedAddr} terkirim tanpa NDR!`, en: `[OK] Test message from ${sharedAddr} delivered cleanly!` },
        trapLabel: { id: 'Bagikan Password Master Shared Mailbox ke Chat Grup', en: 'Share Shared Mailbox Password in Group Chat' },
        trapMsg: { id: 'PELANGGARAN KEAMANAN! Shared Mailbox tidak boleh memakai password bersama — wajib delegasi AD!', en: 'SECURITY VIOLATION! Shared Mailboxes must use AD delegation, never shared passwords!' },
        trapSafety: true,
        correctReport: { id: `Audit delegasi ${sharedAddr}, tambahkan izin Send-As di Exchange, refresh AutoDiscover/OAB, dan verifikasi pengiriman normal.`, en: `Audited ${sharedAddr} delegation, granted Send-As in Exchange, refreshed AutoDiscover/OAB, and verified delivery.` },
        wrongReport1: { id: 'Memberikan password bersama ke seluruh tim HRD.', en: 'Shared a single static password with the whole HRD team.' },
        wrongReport2: { id: 'Mengganti router Wi-Fi karena error SendAsDenied.', en: 'Replaced Wi-Fi router for a SendAsDenied Exchange error.' },
      };
    },
  },

  // 3. WINDOWS: BSOD Parametric Kernel / Driver Crash
  {
    category: 'app_error',
    targetDeviceId: 'finance_pc_03',
    build: () => {
      const stopCode = pick([
        { code: 'IRQL_NOT_LESS_OR_EQUAL', driver: 'netio_legacy.sys' },
        { code: 'PAGE_FAULT_IN_NONPAGED_AREA', driver: 'usb3hub_beta.sys' },
        { code: 'SYSTEM_THREAD_EXCEPTION_NOT_HANDLED', driver: 'igdkmd64_old.sys' },
      ]);
      return {
        category: 'app_error',
        workType: 'Incident',
        difficulty: 'Advanced',
        priority: 'High',
        targetDeviceId: 'finance_pc_03',
        reporterId: 'mbak_dewi',
        reporterName: 'Mbak Dewi',
        department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
        location: { id: 'Meja Finance 03', en: 'Finance Desk 03', ja: '経理部デスク03', zh: '财务部3号工位' },
        title: {
          id: `Windows Blue Screen (BSOD: ${stopCode.code})`,
          en: `Windows Blue Screen (BSOD: ${stopCode.code})`,
          ja: `Windowsブルースクリーン（BSOD: ${stopCode.code}）`,
          zh: `Windows蓝屏死机（BSOD: ${stopCode.code}）`,
        },
        subtitle: { id: 'ANALISA MINIDUMP BSOD, ROLLBACK DRIVER & SFC/DISM', en: 'BSOD MINIDUMP ANALYSIS, DRIVER ROLLBACK & SFC/DISM' },
        glossary: {
          id: 'Saat PC mengalami BSOD, selalu baca file Minidump (C:\\Windows\\Minidump) untuk menemukan driver penyebabnya, rollback ke versi WHQL stabil, dan jalankan SFC/DISM.',
          en: 'After a BSOD, inspect Minidump logs to pinpoint the faulting driver, roll back to a signed WHQL driver, and repair system files with SFC/DISM.',
        },
        description: {
          id: `Workstation restart mendadak dengan layar biru "${stopCode.code}" dua kali pagi ini saat membuka file kerja.`,
          en: `Workstation crashed twice with blue screen "${stopCode.code}" while working.`,
        },
        notes: {
          id: 'Analisa file Minidump terlebih dahulu agar tahu modul kernel yang crash — jangan langsung format OS!',
          en: 'Inspect Minidump crash dump first to identify the faulting kernel module — never format blindly!',
        },
        reporterClue: {
          id: `Layarnya tiba-tiba biru ada tulisan "${stopCode.code}" terus restart sendiri! Untung file saya sempat tersimpan.`,
          en: `The screen suddenly turned blue with "${stopCode.code}" and rebooted! Good thing my file was saved.`,
        },
        mentorClue: {
          id: `Buka Minidump untuk lacak driver bermasalah (${stopCode.driver}), rollback ke versi WHQL resmi, lalu jalankan sfc /scannow!`,
          en: `Inspect the Minidump to spot the bad driver (${stopCode.driver}), roll back to signed WHQL, then run sfc /scannow!`,
        },
        chronology: [
          { offsetMin: -18, event: { id: 'Driver perangkat terpasang otomatis saat update latar belakang.', en: 'Device driver updated automatically in background.' } },
          { offsetMin: -6, event: { id: `BSOD ${stopCode.code} terjadi saat workstation beroperasi.`, en: `BSOD ${stopCode.code} occurred during active work.` } },
          { offsetMin: 0, event: { id: 'Tiket insiden BSOD masuk ke ServiceDesk Pro.', en: 'BSOD incident ticket logged.' } },
        ],
        initialLog: `[BSOD] BugCheck ${stopCode.code}. Minidump tersimpan di C:\\Windows\\Minidump\\012926-01.dmp.`,
        cards: [
          { title: { id: 'Analisa Minidump', en: 'Minidump Analysis' }, bad: { id: 'Belum Dibaca', en: 'Not Analyzed' }, good: { id: `Modul ${stopCode.driver} Terdeteksi ✓`, en: `Faulty ${stopCode.driver} Found ✓` } },
          { title: { id: 'Driver Perangkat', en: 'Kernel Driver' }, bad: { id: `${stopCode.driver} (Korup)`, en: `${stopCode.driver} (Faulty)` }, good: { id: 'Rollback WHQL Stabil ✓', en: 'Signed WHQL Rollback ✓' } },
          { title: { id: 'Integritas File Windows', en: 'OS System Integrity' }, bad: { id: 'Belum Diperiksa', en: 'Unverified' }, good: { id: 'SFC & DISM 100% Bersih ✓', en: 'SFC & DISM Clean ✓' } },
        ],
        steps: [
          { label: { id: '1. Analisa Crash Minidump (WinDbg)', en: '1. Analyze Crash Minidump (WinDbg)' }, log: { id: `[DUMP] Probable cause teridentifikasi: ${stopCode.driver} (${stopCode.code}).`, en: `[DUMP] Identified probable cause: ${stopCode.driver} (${stopCode.code}).` } },
          { label: { id: `2. Rollback Driver ${stopCode.driver} ke Versi WHQL`, en: `2. Roll Back ${stopCode.driver} to Signed WHQL` }, log: { id: `[DRV] ${stopCode.driver} di-rollback ke driver WHQL tersertifikasi.`, en: `[DRV] Rolled back ${stopCode.driver} to certified WHQL build.` } },
          { label: { id: '3. Jalankan DISM & sfc /scannow', en: '3. Run DISM & sfc /scannow' }, log: { id: '[SYS] Windows Resource Protection memperbaiki file sistem yang rusak.', en: '[SYS] Windows Resource Protection repaired corrupted system files.' } },
        ],
        verifyLabel: { id: 'Uji Stabilitas Beban & Reboot Bersih', en: 'Verify Load Stability & Clean Reboot' },
        verifyLog: { id: '[OK] Workstation stabil tanpa BSOD selama stress test & reboot normal!', en: '[OK] Workstation passed stability test & clean reboot with zero BSOD!' },
        trapLabel: { id: 'Format Total SSD Tanpa Backup Data User', en: 'Format Entire SSD Without Backing Up Data' },
        trapMsg: { id: 'KESALAHAN FATAL! Memformat SSD menghapus dokumen kerja Finance yang belum ter-backup!', en: 'FATAL ERROR! Formatting the SSD wiped unsaved Finance work!' },
        trapSafety: true,
        correctReport: { id: `Analisa Minidump (${stopCode.code}), rollback driver ${stopCode.driver} ke versi WHQL, jalankan DISM/SFC, dan verifikasi stabilitas.`, en: `Analyzed Minidump (${stopCode.code}), rolled back ${stopCode.driver} to WHQL, ran DISM/SFC, and verified stability.` },
        wrongReport1: { id: 'Memformat seluruh SSD tanpa memeriksa file Minidump.', en: 'Formatted the entire SSD without inspecting Minidump.' },
        wrongReport2: { id: 'Mengganti kabel monitor untuk mengatasi error kernel Windows.', en: 'Replaced display cable to fix a Windows kernel crash.' },
      };
    },
  },

  // 4. WINDOWS: Group Policy & Domain Secure Channel
  {
    category: 'account',
    targetDeviceId: 'hrd_pc_01',
    build: () => ({
      category: 'account',
      workType: 'Configuration',
      difficulty: 'Intermediate',
      priority: 'Normal',
      targetDeviceId: 'hrd_pc_01',
      reporterId: 'bu_linda',
      reporterName: 'Bu Linda',
      department: { id: 'HRD', en: 'HRD', ja: '人事部', zh: '人事部' },
      location: { id: 'Meja HRD 02', en: 'HRD Desk 02', ja: '人事部デスク02', zh: '人事部2号工位' },
      title: {
        id: 'Trust Relationship Domain Putus & Group Policy Gagal Terap',
        en: 'Domain Trust Relationship Failed & Group Policy Error',
        ja: 'ドメイン信頼関係エラー・グループポリシー適用失敗',
        zh: '域信任关系丢失与组策略应用失败',
      },
      subtitle: { id: 'PEMULIHAN SECURE CHANNEL AD & GPUPDATE', en: 'AD SECURE CHANNEL & GPUPDATE RECOVERY' },
      glossary: {
        id: 'Pesan "The trust relationship between this workstation and the primary domain failed" terjadi saat password mesin AD tidak sinkron. Perbaiki dengan Test-ComputerSecureChannel -Repair.',
        en: '"Trust relationship failed" happens when the machine account password falls out of sync with AD. Repair it cleanly using Test-ComputerSecureChannel -Repair.',
      },
      description: {
        id: 'Workstation gagal memproses Group Policy dan menampilkan peringatan Domain Trust Relationship saat sign-in.',
        en: 'Workstation fails Group Policy sync and throws a Domain Trust Relationship error on sign-in.',
      },
      notes: {
        id: 'Periksa log Netlogon, jalankan perbaikan Secure Channel PowerShell, lalu terapkan gpupdate /force.',
        en: 'Inspect Netlogon log, repair AD Secure Channel via PowerShell, then run gpupdate /force.',
      },
      reporterClue: {
        id: 'Pas login keluar pesan panjang soal "trust relationship primary domain failed", padahal password saya benar!',
        en: 'At login it says "trust relationship with primary domain failed", even though my password is right!',
      },
      mentorClue: {
        id: 'Gunakan Test-ComputerSecureChannel -Repair di PowerShell Admin, lalu gpupdate /force — jangan bikin profil user baru!',
        en: 'Run Test-ComputerSecureChannel -Repair in Admin PowerShell, then gpupdate /force — no need to wipe the profile!',
      },
      chronology: [
        { offsetMin: -16, event: { id: 'Workstation dinyalakan setelah 2 minggu tidak terhubung ke LAN kantor.', en: 'Workstation booted after 2 weeks offline from corporate LAN.' } },
        { offsetMin: -5, event: { id: 'Muncul error Domain Trust Relationship & gpupdate gagal (Event ID 1058).', en: 'Domain Trust error appeared & gpupdate failed (Event ID 1058).' } },
        { offsetMin: 0, event: { id: 'Tiket masuk ke ServiceDesk Pro.', en: 'Ticket submitted to ServiceDesk Pro.' } },
      ],
      initialLog: '[AD-NETLOGON] Event 5722: Secure Channel broken with DC01.nusantara.local.',
      cards: [
        { title: { id: 'Status Secure Channel', en: 'AD Secure Channel' }, bad: { id: 'Putus (Event 5722)', en: 'Broken (Event 5722)' }, good: { id: 'Terhubung DC01 ✓', en: 'Verified DC01 ✓' } },
        { title: { id: 'Group Policy (GPO)', en: 'Group Policy (GPO)' }, bad: { id: 'Gagal (Event 1058)', en: 'Failed (Event 1058)' }, good: { id: 'gpupdate /force OK ✓', en: 'gpupdate /force OK ✓' } },
        { title: { id: 'Login Domain User', en: 'Domain User Sign-In' }, bad: { id: 'Trust Failed', en: 'Trust Failed' }, good: { id: 'Normal & Profil Utuh ✓', en: 'Clean & Profile Intact ✓' } },
      ],
      steps: [
        { label: { id: '1. Cek Event Viewer Netlogon & Waktu NTP', en: '1. Check Netlogon Event Log & NTP Clock' }, log: { id: '[AD] Jam NTP akurat; password akun mesin PC tidak sinkron dengan DC01.', en: '[AD] NTP clock accurate; machine account password out of sync with DC01.' } },
        { label: { id: '2. Jalankan Test-ComputerSecureChannel -Repair', en: '2. Run Test-ComputerSecureChannel -Repair' }, log: { id: '[PS] Secure Channel berhasil diperbaiki & password mesin tersinkron ke AD!', en: '[PS] Secure Channel repaired & machine password resynced to AD!' } },
        { label: { id: '3. Terapkan gpupdate /force & Verifikasi GPO', en: '3. Apply gpupdate /force & Verify GPO' }, log: { id: '[GPO] Computer Policy & User Policy berhasil diperbarui tanpa error.', en: '[GPO] Computer & User Policy updated cleanly.' } },
      ],
      verifyLabel: { id: 'Uji Login Domain & Akses Intranet', en: 'Verify Domain Sign-In & Intranet' },
      verifyLog: { id: '[OK] Login domain berhasil mulus dan seluruh profil dokumen Bu Linda utuh!', en: '[OK] Domain login succeeded cleanly with Bu Linda’s profile intact!' },
      trapLabel: { id: 'Hapus Profil User & Buat Akun Lokal Baru', en: 'Delete User Profile & Create Local Account' },
      trapMsg: { id: 'Salah SOP! Menghapus profil user menghilangkan pengaturan & file lokal karyawan!', en: 'Bad SOP! Deleting the user profile wipes employee settings and local documents!' },
      correctReport: { id: 'Cek Netlogon Event 5722, perbaiki AD Secure Channel dengan PowerShell, jalankan gpupdate /force, dan verifikasi login domain.', en: 'Checked Netlogon Event 5722, repaired AD Secure Channel via PowerShell, ran gpupdate /force, and verified domain login.' },
      wrongReport1: { id: 'Menghapus profil karyawan dan memindahkan ke akun lokal non-domain.', en: 'Deleted user profile and moved to a non-domain local account.' },
      wrongReport2: { id: 'Mengganti modul RAM karena pesan Trust Relationship.', en: 'Replaced RAM modules for a Domain Trust error.' },
    }),
  },

  // 5. NETWORKING / CONFIGURATION: Corporate VPN Split-Tunnel
  {
    category: 'internet',
    targetDeviceId: 'finance_pc_01',
    build: () => {
      const targetHost = pick(['erp.nusantara.local (10.10.5.10)', 'tax-app.nusantara.local (10.10.5.22)', 'nas01.nusantara.local (10.10.2.15)']);
      return {
        category: 'internet',
        workType: 'Configuration',
        difficulty: 'Intermediate',
        priority: 'Normal',
        targetDeviceId: 'finance_pc_01',
        reporterId: 'pak_hendra',
        reporterName: 'Pak Hendra',
        department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
        location: { id: 'Meja Finance 01', en: 'Finance Desk 01', ja: '経理部デスク01', zh: '财务部1号工位' },
        title: {
          id: 'VPN Kantor Terhubung Tapi Server Internal Tidak Terjangkau',
          en: 'Corporate VPN Connected But Internal Server Unreachable',
          ja: '社内VPN接続中だが内部サーバーへ到達不可',
          zh: '公司VPN已连接但无法访问内网服务器',
        },
        subtitle: { id: 'KONFIGURASI ROUTING VPN & DNS SUFFIX INTERNAL', en: 'VPN SPLIT-TUNNEL ROUTING & INTERNAL DNS SUFFIX' },
        glossary: {
          id: 'Jika VPN terhubung tapi server internal timeout, periksa tabel routing (route print), pastikan profil Split-Tunnel mengarah ke subnet 10.10.0.0/16, dan set DNS Suffix nusantara.local.',
          en: 'When VPN connects yet internal servers time out, check route print, verify Split-Tunnel routes for 10.10.0.0/16, and set DNS Suffix nusantara.local.',
        },
        description: {
          id: `Klien VPN menunjukkan status Connected, tetapi akses ke ${targetHost} selalu Request Timed Out.`,
          en: `VPN client shows Connected, but traffic to ${targetHost} times out.`,
        },
        notes: {
          id: 'Periksa tabel routing VPN, perbarui profil split-tunnel resmi, dan verifikasi resolusi DNS internal.',
          en: 'Inspect VPN routing table, deploy official split-tunnel profile, and verify internal DNS resolution.',
        },
        reporterClue: {
          id: `VPN sudah hijau Connected, buka Google bisa, tapi buka ${targetHost} malah muter terus lalu timeout.`,
          en: `VPN is green Connected and Google works, but ${targetHost} just spins and times out.`,
        },
        mentorClue: {
          id: 'Cek route print! Biasanya rute subnet 10.10.0.0/16 & DNS suffix nusantara.local belum masuk di profil VPN baru.',
          en: 'Check route print! Usually the 10.10.0.0/16 subnet route & nusantara.local DNS suffix are missing from the VPN profile.',
        },
        chronology: [
          { offsetMin: -15, event: { id: 'Klien VPN diperbarui untuk persiapan kerja hybrid Pak Hendra.', en: 'VPN client updated for Pak Hendra’s hybrid work setup.' } },
          { offsetMin: -5, event: { id: `Akses ke ${targetHost} timeout meski tunnel aktif.`, en: `Access to ${targetHost} timed out despite active tunnel.` } },
          { offsetMin: 0, event: { id: 'Tiket konfigurasi VPN masuk ke ServiceDesk Pro.', en: 'VPN config ticket submitted.' } },
        ],
        initialLog: `[VPN] Tunnel UP (10.88.0.14), namun ping ${targetHost} -> Request Timed Out.`,
        cards: [
          { title: { id: 'Tabel Routing VPN', en: 'VPN Route Table' }, bad: { id: 'Subnet 10.10/16 Hilang', en: '10.10/16 Route Missing' }, good: { id: 'Split-Tunnel 10.10/16 ✓', en: 'Split-Tunnel 10.10/16 ✓' } },
          { title: { id: 'DNS Suffix Internal', en: 'Internal DNS Suffix' }, bad: { id: 'Kosong (ISP DNS)', en: 'Empty (ISP DNS)' }, good: { id: 'nusantara.local (10.10.0.2) ✓', en: 'nusantara.local (10.10.0.2) ✓' } },
          { title: { id: 'Konektivitas Server', en: 'Internal Server Link' }, bad: { id: 'Timeout', en: 'Timed Out' }, good: { id: 'Reply 11ms ✓', en: 'Reply 11ms ✓' } },
        ],
        steps: [
          { label: { id: '1. Periksa route print & nslookup Internal', en: '1. Inspect route print & Internal nslookup' }, log: { id: '[NET] Terkonfirmasi: tidak ada rute 10.10.0.0/16 pada interface VPN & DNS mengarah ke publik.', en: '[NET] Confirmed: missing 10.10.0.0/16 route on VPN interface & public DNS only.' } },
          { label: { id: '2. Impor Profil VPN Split-Tunnel Resmi Kantor', en: '2. Import Official Corporate Split-Tunnel Profile' }, log: { id: '[VPN] Profil NusantaraVPN-2026 diimpor: rute 10.10.0.0/16 aktif via gateway tunnel.', en: '[VPN] Imported NusantaraVPN-2026 profile: 10.10.0.0/16 routed via tunnel.' } },
          { label: { id: '3. Tetapkan DNS Suffix nusantara.local (10.10.0.2)', en: '3. Configure DNS Suffix nusantara.local' }, log: { id: '[DNS] DNS internal 10.10.0.2 & suffix nusantara.local diterapkan pada adapter VPN.', en: '[DNS] Applied internal DNS 10.10.0.2 & suffix nusantara.local on VPN adapter.' } },
        ],
        verifyLabel: { id: 'Uji Ping & Akses Server Internal', en: 'Test Ping & Internal Server Access' },
        verifyLog: { id: `[OK] ${targetHost} merespons 11ms dan halaman internal terbuka penuh!`, en: `[OK] ${targetHost} replied in 11ms and internal portal loaded!` },
        trapLabel: { id: 'Buka Port ERP Langsung ke Internet Publik (Tanpa VPN)', en: 'Expose Internal ERP Directly to Public Internet' },
        trapMsg: { id: 'PELANGGARAN KEAMANAN KRITIS! Membuka server internal ke internet publik mengundang serangan siber!', en: 'CRITICAL SECURITY VIOLATION! Exposing internal ERP to the public internet invites immediate attack!' },
        trapSafety: true,
        correctReport: { id: 'Analisa route print, impor profil VPN split-tunnel 10.10.0.0/16, atur DNS suffix nusantara.local, dan uji akses server internal.', en: 'Inspected route print, imported 10.10.0.0/16 split-tunnel VPN profile, configured nusantara.local DNS suffix, and verified access.' },
        wrongReport1: { id: 'Membuka firewall ERP langsung ke internet publik tanpa VPN.', en: 'Opened ERP firewall directly to public internet without VPN.' },
        wrongReport2: { id: 'Menghapus klien VPN dan menyuruh user memakai tethering pribadi.', en: 'Uninstalled VPN client and told user to use personal hotspot.' },
      };
    },
  },

  // 6. SECURITY INCIDENT: Phishing Credential Triage
  {
    category: 'security',
    targetDeviceId: 'marketing_pc_01',
    build: () => {
      const fakeDomain = pick(['nusantara-hrd-bonus.xyz', 'login-nusantaradigital.top', 'office365-verify-id.net']);
      return {
        category: 'security',
        workType: 'Security Incident',
        difficulty: 'Advanced',
        priority: 'Urgent',
        targetDeviceId: 'marketing_pc_01',
        reporterId: 'mbak_nadia',
        reporterName: 'Mbak Nadia',
        department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
        location: { id: 'Meja Marketing 01', en: 'Marketing Desk 01', ja: 'マーケティングデスク01', zh: '市场部1号工位' },
        title: {
          id: `Insiden Phishing: User Sempat Klik Tautan Palsu (${fakeDomain})`,
          en: `Phishing Incident: User Clicked Spoofed Link (${fakeDomain})`,
          ja: `フィッシング事故：偽サイト（${fakeDomain}）をクリック`,
          zh: `钓鱼安全事件：员工误点仿冒链接（${fakeDomain}）`,
        },
        subtitle: { id: 'RESPON CEPAT PHISHING, REVOKE SESI & RESET MFA', en: 'PHISHING RESPONSE, SESSION REVOKE & MFA RESET' },
        glossary: {
          id: 'Jika karyawan sempat memasukkan kredensial di situs phishing, segera Revoke seluruh sesi aktif SSO/AD, reset password + MFA, dan blokir domain pelaku di Email Gateway.',
          en: 'When an employee enters credentials on a phishing page, immediately revoke all active SSO/AD sessions, reset password + MFA, and block the sender domain at the Email Gateway.',
        },
        description: {
          id: `Mbak Nadia baru menyadari email "Update Slip Bonus" mengarah ke domain palsu ${fakeDomain} dan sempat memasukkan password kantor.`,
          en: `Mbak Nadia realized a "Bonus Update" email led to spoofed domain ${fakeDomain} after entering her corporate login.`,
        },
        notes: {
          id: 'SOP INSIDEN KEAMANAN: Putus semua sesi aktif, reset password & re-register MFA, lalu blokir domain phishing agar divisi lain aman.',
          en: 'SECURITY SOP: Revoke all active tokens, force password + MFA reset, and block the phishing domain across the gateway.',
        },
        reporterClue: {
          id: `Aduh maaf banget, tadi aku kira email resmi HRD soalnya mirip banget! Pas sadar URL-nya ${fakeDomain} aku langsung lapor IT!`,
          en: `So sorry, it looked just like an HRD email! Once I saw ${fakeDomain} in the URL I reported it right away!`,
        },
        mentorClue: {
          id: 'Respons cepat! 1) Revoke semua token sesi aktif, 2) Reset password + re-bind MFA, 3) Blokir domain palsu di Email Gateway!',
          en: 'Act fast! 1) Revoke all active sessions, 2) Reset password + MFA, 3) Block the spoofed domain at the Email Gateway!',
        },
        chronology: [
          { offsetMin: -10, event: { id: `Email phishing dari ${fakeDomain} masuk ke kotak masuk.`, en: `Phishing mail from ${fakeDomain} arrived.` } },
          { offsetMin: -4, event: { id: 'Pelapor sempat login di halaman palsu lalu segera melapor ke IT.', en: 'Reporter entered credentials on spoofed form and alerted IT.' } },
          { offsetMin: 0, event: { id: 'Tiket Security Incident prioritas Urgent dibuat.', en: 'Urgent Security Incident ticket created.' } },
        ],
        initialLog: `[SEC-ALERT] Kredensial nadia.mkt berpotensi terekspos di ${fakeDomain}. Sesi aktif perlu segera dicabut!`,
        cards: [
          { title: { id: 'Sesi SSO & Token Aktif', en: 'Active SSO Sessions' }, bad: { id: '3 Sesi Aktif (Berisiko)', en: '3 Active Sessions (At Risk)' }, good: { id: 'Semua Token Dicabut ✓', en: 'All Tokens Revoked ✓' } },
          { title: { id: 'Password & MFA Akun', en: 'Password & MFA' }, bad: { id: 'Terekspos Phishing', en: 'Compromised' }, good: { id: 'Password & MFA Baru ✓', en: 'Rotated Password & MFA ✓' } },
          { title: { id: 'Blokir Email Gateway', en: 'Email Gateway Block' }, bad: { id: `${fakeDomain} Belum Diblokir`, en: `${fakeDomain} Unblocked` }, good: { id: 'Domain Diblokir Global ✓', en: 'Domain Blocked Globally ✓' } },
        ],
        steps: [
          { label: { id: '1. Revoke Seluruh Sesi Aktif SSO & Exchange', en: '1. Revoke All Active SSO & Exchange Sessions' }, log: { id: '[SEC] Seluruh token refresh OAuth & sesi web nadia.mkt diputus seketika.', en: '[SEC] Revoked all OAuth refresh tokens & web sessions for nadia.mkt.' } },
          { label: { id: '2. Reset Password AD & Re-Registrasi MFA', en: '2. Force AD Password Reset & Re-Bind MFA' }, log: { id: '[AD] Password baru kuat diterapkan & autentikator MFA didaftarkan ulang.', en: '[AD] Enforced strong new password & re-enrolled MFA authenticator.' } },
          { label: { id: `3. Blokir ${fakeDomain} di Email & DNS Filter`, en: `3. Block ${fakeDomain} in Email & DNS Filter` }, log: { id: `[GW] Domain ${fakeDomain} diblokir di seluruh kantor & email serupa ditarik.`, en: `[GW] Blocked ${fakeDomain} office-wide & purged matching messages.` } },
        ],
        verifyLabel: { id: 'Verifikasi Audit Log Tidak Ada Login Asing', en: 'Verify Sign-In Audit Log Clean' },
        verifyLog: { id: '[OK] Audit log bersih! Zero akses ilegal dan akun nadia.mkt kembali aman 100%.', en: '[OK] Sign-in audit clean! Zero unauthorized access and account secured.' },
        trapLabel: { id: 'Abaikan Saja Karena Password Sudah Cukup Panjang', en: 'Ignore Alert Since Password Was Complex' },
        trapMsg: { id: 'PELANGGARAN KEAMANAN KRITIS! Membiarkan akun phishing aktif berisiko pembobolan data perusahaan!', en: 'CRITICAL SECURITY VIOLATION! Leaving a phished account active risks a full corporate breach!' },
        trapSafety: true,
        correctReport: { id: `Revoke seluruh sesi SSO/Exchange nadia.mkt, reset password + MFA, blokir domain phishing ${fakeDomain}, dan verifikasi audit log aman.`, en: `Revoked all SSO/Exchange sessions, rotated password + MFA, blocked phishing domain ${fakeDomain}, and verified clean audit logs.` },
        wrongReport1: { id: 'Mengabaikan laporan phishing tanpa mereset password karyawan.', en: 'Ignored phishing report without resetting credentials.' },
        wrongReport2: { id: 'Menonaktifkan MFA agar karyawan lebih mudah login.', en: 'Disabled MFA to simplify login.' },
      };
    },
  },

  // 7. OFFICE EQUIPMENT: High-Speed ADF Document Scanner TWAIN/WIA
  {
    category: 'office_equipment',
    targetDeviceId: 'hrd_pc_02',
    build: () => {
      const model = pick(['ScanJet Pro 4500', 'DocuMate 6440 ADF', 'ImageFormula DR-C240']);
      return {
        category: 'office_equipment',
        workType: 'Incident',
        difficulty: 'Basic',
        priority: 'Normal',
        targetDeviceId: 'hrd_pc_02',
        reporterId: 'mas_fajar',
        reporterName: 'Mas Fajar',
        department: { id: 'HRD / Admin', en: 'HRD / Admin', ja: '人事・総務部', zh: '人事/行政部' },
        location: { id: 'Meja HRD 03', en: 'HRD Desk 03', ja: '人事部デスク03', zh: '人事部3号工位' },
        title: {
          id: `Scanner Dokumen ${model} Error TWAIN/WIA (Tidak Merespons)`,
          en: `Document Scanner ${model} TWAIN/WIA Error (Unresponsive)`,
          ja: `ドキュメントスキャナー ${model} TWAIN/WIAエラー`,
          zh: `文档扫描仪 ${model} TWAIN/WIA 驱动无响应`,
        },
        subtitle: { id: 'PERALATAN KANTOR • DRIVER TWAIN & LAYANAN WIA', en: 'OFFICE EQUIPMENT • TWAIN DRIVER & WIA SERVICE' },
        glossary: {
          id: 'Scanner dokumen kantor bergantung pada koneksi USB 3.0 stabil, layanan Windows Image Acquisition (WIA), serta driver TWAIN resmi.',
          en: 'Office ADF scanners rely on stable USB 3.0 connectivity, the Windows Image Acquisition (WIA) service, and official TWAIN drivers.',
        },
        description: {
          id: `Mas Fajar perlu memindai 40 berkas kontrak karyawan, tetapi ${model} selalu muncul "TWAIN Source Not Found (0x201)".`,
          en: `Mas Fajar needs to digitize 40 employee contracts, but ${model} throws "TWAIN Source Not Found (0x201)".`,
        },
        notes: {
          id: 'Cek kabel USB 3.0 di port belakang PC, restart layanan WIA (stisvc), dan perbarui driver TWAIN.',
          en: 'Verify rear USB 3.0 cable, restart WIA service (stisvc), and reinstall official TWAIN driver.',
        },
        reporterClue: {
          id: `Lampu scanner ${model} sih nyala, tapi pas klik Scan di PC selalu keluar "TWAIN Source Not Found".`,
          en: `The ${model} power LED is on, but clicking Scan always shows "TWAIN Source Not Found".`,
        },
        mentorClue: {
          id: 'Pindahkan kabel ke port USB 3.0 belakang motherboard, restart service WIA (stisvc), lalu kalibrasi driver TWAIN!',
          en: 'Move cable to a rear motherboard USB 3.0 port, restart WIA (stisvc), then reinstall/calibrate TWAIN!',
        },
        chronology: [
          { offsetMin: -12, event: { id: `Kabel scanner sempat dipindah ke USB hub pasif di atas meja.`, en: `Scanner cable was moved to an unpowered desk USB hub.` } },
          { offsetMin: -4, event: { id: `Aplikasi arsip menampilkan "TWAIN Source Not Found (0x201)".`, en: `Archive app threw "TWAIN Source Not Found (0x201)".` } },
          { offsetMin: 0, event: { id: 'Tiket peralatan kantor dikirim ke IT Support.', en: 'Office equipment ticket logged.' } },
        ],
        initialLog: `[SCAN] ${model}: Error 0x201 TWAIN Source Not Found. Service stisvc: Stopped.`,
        cards: [
          { title: { id: 'Koneksi USB 3.0 Langsung', en: 'Direct USB 3.0 Link' }, bad: { id: 'USB Hub Pasif (Drop)', en: 'Unpowered Hub (Drop)' }, good: { id: 'Port USB 3.0 PC ✓', en: 'Rear USB 3.0 Port ✓' } },
          { title: { id: 'Layanan WIA (stisvc)', en: 'WIA Service (stisvc)' }, bad: { id: 'Stopped / Hung', en: 'Stopped / Hung' }, good: { id: 'Running (Auto) ✓', en: 'Running (Auto) ✓' } },
          { title: { id: 'Driver TWAIN & Kalibrasi', en: 'TWAIN Driver & ADF' }, bad: { id: 'Tidak Terdeteksi', en: 'Not Detected' }, good: { id: 'Duplex 300DPI Siap ✓', en: 'Duplex 300DPI Ready ✓' } },
        ],
        steps: [
          { label: { id: '1. Pindahkan Kabel ke Port USB 3.0 Belakang PC', en: '1. Move Cable to Rear Motherboard USB 3.0' }, log: { id: `[USB] ${model} terhubung langsung ke port USB 3.0 motherboard dengan daya stabil.`, en: `[USB] Connected ${model} directly to rear USB 3.0 port with clean power.` } },
          { label: { id: '2. Restart Layanan Windows Image Acquisition (stisvc)', en: '2. Restart Windows Image Acquisition (stisvc)' }, log: { id: '[SVC] Layanan stisvc (WIA) berhasil dijalankan kembali (Automatic).', en: '[SVC] Restarted stisvc (WIA) service to Automatic/Running.' } },
          { label: { id: '3. Instal Ulang Driver TWAIN & Kalibrasi Sensor ADF', en: '3. Reinstall TWAIN Driver & Calibrate ADF' }, log: { id: `[SCAN] Driver TWAIN ${model} terpasang & sensor duplex ADF terkalibrasi.`, en: `[SCAN] ${model} TWAIN driver installed & ADF duplex sensor calibrated.` } },
        ],
        verifyLabel: { id: 'Uji Scan 2 Halaman Duplex PDF', en: 'Test 2-Page Duplex PDF Scan' },
        verifyLog: { id: `[OK] ${model} memindai 2 halaman bolak-balik 300DPI ke PDF dengan tajam!`, en: `[OK] ${model} scanned 2 duplex pages at 300DPI to PDF cleanly!` },
        trapLabel: { id: 'Bongkar Lampu Optik Scanner dengan Obeng', en: 'Disassemble Scanner Optical Glass with Screwdriver' },
        trapMsg: { id: 'Salah prosedur! Membongkar optik scanner merusak kalibrasi pabrik — padahal masalahnya di USB & driver WIA!', en: 'Bad procedure! Opening the optical assembly ruins factory calibration for a USB/WIA issue!' },
        correctReport: { id: `Pindahkan ${model} ke USB 3.0 langsung, restart layanan WIA (stisvc), perbarui driver TWAIN, dan lolos uji scan duplex.`, en: `Moved ${model} to direct USB 3.0, restarted WIA (stisvc), reinstalled TWAIN driver, and passed duplex scan test.` },
        wrongReport1: { id: 'Membongkar sensor optik scanner secara paksa.', en: 'Forced open the scanner optical sensor.' },
        wrongReport2: { id: 'Mengganti monitor karena scanner tidak terdeteksi.', en: 'Replaced the monitor for a scanner TWAIN error.' },
      };
    },
  },

  // 8. MEETING ROOM SUPPORT: USB Conference Camera & Echo-Canceling Mic
  {
    category: 'meeting_display',
    targetDeviceId: 'meeting_tv',
    build: () => {
      const app = pick(['Microsoft Teams', 'Zoom Rooms', 'Google Meet']);
      return {
        category: 'meeting_display',
        workType: 'Incident',
        difficulty: 'Basic',
        priority: 'High',
        targetDeviceId: 'meeting_tv',
        reporterId: 'maya',
        reporterName: 'Maya',
        department: { id: 'Supervisor', en: 'Supervisor', ja: 'スーパーバイザー', zh: '主管办公室' },
        location: { id: 'Ruang Meeting (TV-MR01)', en: 'Meeting Room (TV-MR01)', ja: '会議室 (TV-MR01)', zh: '会议室 (TV-MR01)' },
        title: {
          id: `Kamera & Mikrofon Konferensi Ruang Meeting Mati di ${app}`,
          en: `Meeting Room Conference Camera & Mic Not Detected in ${app}`,
          ja: `会議室Webカメラ・マイクが ${app} で認識されない`,
          zh: `会议室视频摄像头与麦克风在 ${app} 中无法识别`,
        },
        subtitle: { id: 'DUKUNGAN RUANG MEETING • USB AV HUB & DSP AUDIO', en: 'MEETING ROOM SUPPORT • USB AV HUB & DSP AUDIO' },
        glossary: {
          id: 'Sistem konferensi Ruang Meeting memakai USB AV Hub bertenaga aktif. Cek adaptor daya hub, izin privasi kamera/mic OS, dan pilih perangkat DSP Echo-Canceling di aplikasi rapat.',
          en: 'Conference rooms use a powered USB AV Hub. Verify hub power, OS camera/mic privacy permissions, and select the Echo-Canceling DSP audio device.',
        },
        description: {
          id: `Rapat hybrid di ${app} tidak menampilkan video kamera wide-angle dan peserta online tidak mendengar suara ruangan.`,
          en: `Hybrid ${app} call shows black camera feed and remote attendees hear no room audio.`,
        },
        notes: {
          id: 'Periksa adaptor daya USB AV Hub, aktifkan perangkat DSP Speakerphone, dan jalankan uji panggil audio/video.',
          en: 'Check USB AV Hub power adapter, select DSP Speakerphone audio profile, and run an A/V loopback test.',
        },
        reporterClue: {
          id: `Layar TV-nya nyala kok, tapi kamera konferensi sama mic meja nggak kedeteksi di ${app}!`,
          en: `The TV screen works, but the conference camera and table mic are missing in ${app}!`,
        },
        mentorClue: {
          id: 'Cek adaptor daya USB AV Hub di bawah meja, reset perangkat USB Audio/Video, lalu pilih DSP Speakerphone sebagai default!',
          en: 'Check the under-table USB AV Hub power, re-enumerate USB A/V devices, and set the DSP Speakerphone as default!',
        },
        chronology: [
          { offsetMin: -10, event: { id: `Host membuka sesi rapat klien di ${app}.`, en: `Host launched client meeting in ${app}.` } },
          { offsetMin: -4, event: { id: 'Kamera & mikrofon meja tidak muncul di daftar perangkat.', en: 'Conference camera & table mic disappeared from device list.' } },
          { offsetMin: 0, event: { id: 'Tiket dukungan Ruang Meeting dikirim ke IT.', en: 'Meeting room support ticket logged.' } },
        ],
        initialLog: `[AV-USB] ${app}: No Camera Found / Default Mic fallback to Laptop Internal.`,
        cards: [
          { title: { id: 'Daya USB AV Hub', en: 'USB AV Hub Power' }, bad: { id: 'Adaptor Kendor (0V)', en: 'Adapter Loose (0V)' }, good: { id: '12V Aktif & Terdeteksi ✓', en: '12V Active & Enumerated ✓' } },
          { title: { id: 'Kamera 4K Wide-Angle', en: '4K Wide-Angle Cam' }, bad: { id: 'Offline / Privasi Blok', en: 'Offline / Blocked' }, good: { id: '1080p Auto-Framing ✓', en: '1080p Auto-Framing ✓' } },
          { title: { id: 'Mic & Speaker DSP', en: 'DSP Speakerphone' }, bad: { id: 'Bukan Default', en: 'Not Selected' }, good: { id: 'Echo-Cancel Aktif ✓', en: 'Echo-Cancel Active ✓' } },
        ],
        steps: [
          { label: { id: '1. Kencangkan Adaptor Daya & Kabel USB-C AV Hub', en: '1. Reseat USB-C AV Hub Power & Host Cable' }, log: { id: '[AV] Adaptor 12V USB AV Hub dikencangkan. Perangkat kamera & mic terdeteksi OS!', en: '[AV] Reseated 12V USB AV Hub power. Camera & mic enumerated cleanly!' } },
          { label: { id: `2. Set Kamera Wide-Angle & Mic DSP di ${app}`, en: `2. Select Wide-Angle Cam & DSP Mic in ${app}` }, log: { id: `[AV] Input/Output ${app} diarahkan ke Conference DSP (Echo Cancellation ON).`, en: `[AV] Routed ${app} audio/video to Conference DSP (Echo Cancellation ON).` } },
          { label: { id: '3. Kalibrasi Gain Mikrofon & Auto-Framing Kamera', en: '3. Calibrate Mic Gain & Camera Auto-Framing' }, log: { id: '[AV] Level suara -12dB jernih tanpa feedback; framing meja rapat tepat.', en: '[AV] Audio level clean at -12dB with zero echo; table framing centered.' } },
        ],
        verifyLabel: { id: `Jalankan Test Call Audio & Video ${app}`, en: `Run ${app} Audio & Video Test Call` },
        verifyLog: { id: `[OK] Video 1080p jernih & audio dua arah bebas gema di ${app}!`, en: `[OK] Crisp 1080p video & echo-free two-way audio verified in ${app}!` },
        trapLabel: { id: 'Cabut Kabel HDMI TV Utama Ruang Meeting', en: 'Unplug Main Meeting Room TV HDMI Cable' },
        trapMsg: { id: 'Salah tindakan! TV utama berfungsi normal — masalahnya ada di USB AV Hub kamera & mic!', en: 'Wrong step! Main TV display is fine — the fault is on the USB AV Hub!' },
        correctReport: { id: `Kencangkan daya USB AV Hub, arahkan kamera & DSP mic pada ${app}, kalibrasi audio bebas gema, dan lolos test call.`, en: `Reseated USB AV Hub power, selected conference cam & DSP mic in ${app}, calibrated audio, and passed test call.` },
        wrongReport1: { id: 'Mengganti kabel HDMI TV padahal masalahnya di USB konferensi.', en: 'Replaced TV HDMI cable for a USB conference issue.' },
        wrongReport2: { id: 'Menyuruh seluruh peserta rapat memakai speaker HP pribadi.', en: 'Told meeting attendees to use personal phone speakers.' },
      };
    },
  },

  // 9. SERVER & INFRASTRUCTURE: DHCP Scope Exhaustion / DNS Forwarder
  {
    category: 'server_infra',
    targetDeviceId: 'server_rack_core',
    build: () => {
      const subnet = pick(['10.10.1.0/24 (Finance)', '10.20.4.0/24 (Marketing)', '10.30.2.0/24 (HRD)']);
      return {
        category: 'server_infra',
        workType: 'Scheduled Maintenance',
        difficulty: 'Advanced',
        priority: 'High',
        targetDeviceId: 'server_rack_core',
        reporterId: 'pak_agus',
        reporterName: 'Pak Agus',
        department: { id: 'Operasional', en: 'Operations', ja: 'オペレーション部', zh: '运营部' },
        location: { id: 'Ruang Server (DHCP/DNS)', en: 'Server Room (DHCP/DNS)', ja: 'サーバールーム', zh: '服务器机房' },
        title: {
          id: `Peringatan Server DHCP: Scope ${subnet} Hampir Penuh (98%)`,
          en: `DHCP Server Alert: Scope ${subnet} 98% Exhausted`,
          ja: `DHCPサーバー警告：スコープ ${subnet} 枯渇寸前（98%）`,
          zh: `DHCP服务器告警：作用域 ${subnet} 地址池使用率达98%`,
        },
        subtitle: { id: 'INFRASTRUKTUR SERVER • DHCP SCOPE & DNS CACHE', en: 'SERVER INFRASTRUCTURE • DHCP SCOPE & DNS' },
        glossary: {
          id: 'Ketika DHCP Scope mendekati 100%, perangkat baru tidak akan mendapat IP. Lakukan audit lease usang, sesuaikan lease duration, dan verifikasi failover DHCP.',
          en: 'When a DHCP Scope hits 100%, new devices cannot get IPs. Reclaim expired/ghost leases, tune lease duration, and verify DHCP failover sync.',
        },
        description: {
          id: `Monitoring infrastruktur melaporkan Scope DHCP ${subnet} menyentuh 98% terpakai akibat lease duration terlalu panjang (8 hari).`,
          en: `Infrastructure monitoring flagged DHCP Scope ${subnet} at 98% utilization due to oversized 8-day lease duration.`,
        },
        notes: {
          id: 'Audit tabel lease DHCP, bersihkan lease perangkat tidak aktif, ubah lease duration ke 8 jam, dan verifikasi sinkronisasi.',
          en: 'Audit DHCP lease table, reclaim stale leases, tune lease duration to 8 hours, and verify failover sync.',
        },
        reporterClue: {
          id: `Di dashboard monitoring Ruang Server muncul alarm kuning: Scope DHCP ${subnet} sudah 98% penuh!`,
          en: `The Server Room monitoring dashboard is flashing amber: DHCP Scope ${subnet} is 98% full!`,
        },
        mentorClue: {
          id: 'Jangan matikan DHCP server! Reclaim lease usang, ubah lease time dari 8 hari ke 8 jam, lalu sinkronkan failover partner!',
          en: 'Never stop the DHCP service! Reclaim stale leases, reduce lease time from 8 days to 8 hours, and sync failover!',
        },
        chronology: [
          { offsetMin: -24, event: { id: `Alert SNMP: DHCP Scope ${subnet} melewati ambang 95%.`, en: `SNMP Alert: DHCP Scope ${subnet} crossed 95% threshold.` } },
          { offsetMin: -8, event: { id: 'Beberapa laptop tamu & karyawan baru mulai lambat mendapat IP.', en: 'New laptops experienced delays obtaining IP addresses.' } },
          { offsetMin: 0, event: { id: 'Tiket infrastruktur server masuk ke ServiceDesk Pro.', en: 'Server infrastructure ticket logged.' } },
        ],
        initialLog: `[DHCP-SRV] Scope ${subnet}: 249/254 leases used (98%). Lease Duration: 8 Days.`,
        cards: [
          { title: { id: 'Utilisasi Scope DHCP', en: 'DHCP Scope Usage' }, bad: { id: '98% Penuh (249/254)', en: '98% Full (249/254)' }, good: { id: '44% Sehat (112/254) ✓', en: '44% Healthy (112/254) ✓' } },
          { title: { id: 'Durasi Lease (TTL)', en: 'Lease Duration' }, bad: { id: '8 Hari (Terlalu Lama)', en: '8 Days (Oversized)' }, good: { id: '8 Jam (Optimal) ✓', en: '8 Hours (Optimal) ✓' } },
          { title: { id: 'Sinkronisasi Failover', en: 'Failover Sync' }, bad: { id: 'Belum Diverifikasi', en: 'Unverified' }, good: { id: 'DC01 ↔ DC02 Normal ✓', en: 'DC01 ↔ DC02 Synced ✓' } },
        ],
        steps: [
          { label: { id: '1. Audit & Reclaim 137 Lease Usang / Ghost Device', en: '1. Audit & Reclaim 137 Stale Leases' }, log: { id: `[DHCP] 137 lease perangkat non-aktif dibersihkan. Utilisasi ${subnet} turun ke 44%!`, en: `[DHCP] Reclaimed 137 stale leases. ${subnet} dropped to 44%!` } },
          { label: { id: '2. Optimalkan Lease Duration ke 8 Jam', en: '2. Tune Scope Lease Duration to 8 Hours' }, log: { id: '[DHCP] Durasi lease disesuaikan dari 8 hari menjadi 8 jam sesuai standar kantor.', en: '[DHCP] Tuned lease duration from 8 days to 8 hours.' } },
          { label: { id: '3. Sinkronkan Replikasi DHCP Failover (DC01 ↔ DC02)', en: '3. Replicate DHCP Failover (DC01 ↔ DC02)' }, log: { id: '[DHCP] Replikasi failover ke DC02 sukses (State: Normal).', en: '[DHCP] Failover replication to DC02 succeeded (State: Normal).' } },
        ],
        verifyLabel: { id: 'Uji Pemberian Lease Klien Baru & Clear Alert', en: 'Test New Client Lease & Clear Alert' },
        verifyLog: { id: `[OK] Klien uji mendapat IP <40ms pada ${subnet}. Alert monitoring kembali hijau!`, en: `[OK] Test client leased IP in <40ms on ${subnet}. Alert cleared!` },
        trapLabel: { id: 'Hapus Seluruh Scope DHCP & Buat Subnet Acak', en: 'Delete Entire DHCP Scope & Recreate Randomly' },
        trapMsg: { id: 'KESALAHAN FATAL! Menghapus Scope aktif memutus IP reservasi printer, VoIP, dan seluruh divisi!', en: 'FATAL ERROR! Deleting an active DHCP Scope wipes printer/VoIP reservations and breaks the department!' },
        trapSafety: true,
        correctReport: { id: `Audit & bersihkan lease usang pada DHCP Scope ${subnet}, optimalkan lease time 8 jam, sinkronkan failover DC01-DC02, dan uji klien baru.`, en: `Reclaimed stale leases in DHCP Scope ${subnet}, tuned lease duration to 8h, synced DC01-DC02 failover, and verified client lease.` },
        wrongReport1: { id: 'Menghapus seluruh scope DHCP aktif saat jam kerja.', en: 'Deleted the live DHCP scope during business hours.' },
        wrongReport2: { id: 'Mematikan layanan DHCP agar peringatan 98% hilang.', en: 'Stopped DHCP service to silence the 98% warning.' },
      };
    },
  },

  // 10. BACKUP & RECOVERY: Accidental Deleted File Restore from Snapshot
  {
    category: 'backup',
    targetDeviceId: 'finance_pc_01',
    build: () => {
      const fileName = pick(['Q4_Budget_Master.xlsx', 'Rekap_Pajak_Tahunan.xlsx', 'Neraca_Audit_Final.xlsx']);
      return {
        category: 'backup',
        workType: 'Backup & Recovery',
        difficulty: 'Intermediate',
        priority: 'Urgent',
        targetDeviceId: 'finance_pc_01',
        reporterId: 'pak_hendra',
        reporterName: 'Pak Hendra',
        department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
        location: { id: 'Meja Finance 01', en: 'Finance Desk 01', ja: '経理部デスク01', zh: '财务部1号工位' },
        title: {
          id: `Pemulihan Data: File ${fileName} Tidak Sengaja Terhapus / Tertimpa`,
          en: `Data Recovery: ${fileName} Accidentally Deleted / Overwritten`,
          ja: `データ復旧：${fileName} の誤削除・上書き復元`,
          zh: `数据恢复：财务文件 ${fileName} 误删/误覆盖恢复`,
        },
        subtitle: { id: 'BACKUP & RECOVERY • NAS SNAPSHOT RESTORE', en: 'BACKUP & RECOVERY • NAS SNAPSHOT RESTORE' },
        glossary: {
          id: 'Pemulihan file penting dilakukan dari Snapshot/Shadow Copy terakhir ke folder restore terpisah terlebih dahulu agar tidak menimpa data kerja lain.',
          en: 'Restore critical files from the latest Snapshot/Shadow Copy into a staging copy first so live department files are never overwritten.',
        },
        description: {
          id: `Pak Hendra tidak sengaja menimpa file ${fileName} di share \\\\NAS01\\Finance dengan sheet kosong 15 menit lalu.`,
          en: `Pak Hendra accidentally overwrote ${fileName} on \\\\NAS01\\Finance with a blank workbook 15 minutes ago.`,
        },
        notes: {
          id: 'Verifikasi izin pemilik folder, mount Snapshot 08:00 WIB dari NAS, restore sebagai salinan aman, lalu verifikasi checksum & isi.',
          en: 'Verify folder owner approval, mount the 08:00 NAS Snapshot, restore to a safe copy, and verify integrity.',
        },
        reporterClue: {
          id: `Waduh panik nih! File ${fileName} kepencet simpan kosong! Bisa dibalikin dari backup/snapshot pagi tadi nggak?`,
          en: `I accidentally saved over ${fileName} with a blank sheet! Can we recover it from this morning’s backup snapshot?`,
        },
        mentorClue: {
          id: 'Tenang! NAS-01 ambil snapshot per jam. Mount snapshot terakhir sebelum kejadian, restore sebagai _RESTORED dulu, lalu cek isinya!',
          en: 'No panic! NAS-01 takes hourly snapshots. Mount the pre-incident snapshot, restore as _RESTORED first, then verify!',
        },
        chronology: [
          { offsetMin: -15, event: { id: `${fileName} tertimpa versi kosong secara tidak sengaja.`, en: `${fileName} accidentally overwritten with empty sheet.` } },
          { offsetMin: -4, event: { id: 'Pelapor menghubungi IT untuk pemulihan dari backup NAS.', en: 'Reporter contacted IT for NAS snapshot recovery.' } },
          { offsetMin: 0, event: { id: 'Tiket Backup & Recovery prioritas Urgent masuk.', en: 'Urgent Backup & Recovery ticket logged.' } },
        ],
        initialLog: `[RECOVERY] Target: \\\\NAS01\\Finance\\${fileName}. Snapshot terakhir tersedia: 08:00 WIB (Read-Only).`,
        cards: [
          { title: { id: 'Validasi Snapshot NAS', en: 'NAS Snapshot Check' }, bad: { id: 'Belum Dipilih', en: 'Not Selected' }, good: { id: 'Snapshot 08:00 Valid ✓', en: '08:00 Snapshot Valid ✓' } },
          { title: { id: 'Restore Salinan Aman', en: 'Safe Staging Restore' }, bad: { id: 'Belum Dipulihkan', en: 'Not Restored' }, good: { id: `${fileName} Pulih ✓`, en: `${fileName} Restored ✓` } },
          { title: { id: 'Verifikasi Integritas', en: 'File Integrity Check' }, bad: { id: 'Belum Diuji', en: 'Unverified' }, good: { id: 'Checksum & Sheet Utuh ✓', en: 'Checksum & Sheets OK ✓' } },
        ],
        steps: [
          { label: { id: '1. Verifikasi Snapshot NAS 08:00 WIB (Read-Only)', en: '1. Locate & Mount 08:00 NAS Snapshot (RO)' }, log: { id: `[NAS] Snapshot @08:00 ditemukan: ${fileName} (4.2 MB, 14 tab laporan lengkap).`, en: `[NAS] Mounted @08:00 snapshot: ${fileName} (4.2 MB, 14 complete sheets).` } },
          { label: { id: '2. Restore File ke Salinan Aman (_RESTORED)', en: '2. Restore File to Safe Staging Copy' }, log: { id: `[RECOVERY] ${fileName} berhasil disalin aman tanpa menimpa folder Finance lain.`, en: `[RECOVERY] Restored ${fileName} safely without touching other Finance files.` } },
          { label: { id: '3. Validasi Checksum & Izin ACL File', en: '3. Validate Checksum & File ACL Permissions' }, log: { id: '[OK] Integritas file Excel 100% valid & hak akses GRP_FINANCE utuh.', en: '[OK] Excel workbook integrity 100% valid & GRP_FINANCE ACL intact.' } },
        ],
        verifyLabel: { id: 'Uji Buka Dokumen Hasil Restore', en: 'Verify Restored Document Opens' },
        verifyLog: { id: `[OK] ${fileName} terbuka sempurna dengan seluruh rumus & data pajak utuh!`, en: `[OK] ${fileName} opened cleanly with all formulas & data intact!` },
        trapLabel: { id: 'Rollback Seluruh Volume NAS Finance ke Minggu Lalu', en: 'Rollback Entire Finance NAS Volume to Last Week' },
        trapMsg: { id: 'BENCANA DATA! Rollback seluruh volume NAS menghapus pekerjaan seluruh tim Finance selama 7 hari terakhir!', en: 'DATA DISASTER! Rolling back the entire NAS volume wiped 7 days of work for the whole Finance team!' },
        trapSafety: true,
        correctReport: { id: `Mount snapshot NAS 08:00 (read-only), pulihkan ${fileName} secara selektif ke salinan aman, verifikasi checksum & buka dokumen.`, en: `Mounted 08:00 read-only NAS snapshot, selectively restored ${fileName}, verified checksum, and confirmed document opens.` },
        wrongReport1: { id: 'Melakukan rollback seluruh volume server Finance ke minggu lalu.', en: 'Rolled back the entire Finance NAS volume to last week.' },
        wrongReport2: { id: 'Mengatakan file hilang permanen tanpa memeriksa snapshot NAS.', en: 'Declared file permanently lost without checking NAS snapshots.' },
      };
    },
  },

  // 11. DEVICE INSTALLATION: USB-C Docking Station & Dual Monitor Setup
  {
    category: 'software_install',
    targetDeviceId: 'marketing_pc_03',
    build: () => ({
      category: 'software_install',
      workType: 'Installation',
      difficulty: 'Basic',
      priority: 'Normal',
      targetDeviceId: 'marketing_pc_03',
      reporterId: 'mas_rizky',
      reporterName: 'Mas Rizky',
      department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
      location: { id: 'Meja Marketing 03', en: 'Marketing Desk 03', ja: 'マーケティングデスク03', zh: '市场部3号工位' },
      title: {
        id: 'Instalasi USB-C Docking Station & Konfigurasi Dual Monitor',
        en: 'USB-C Docking Station Install & Dual Monitor Setup',
        ja: 'USB-Cドッキングステーション設置・デュアルモニター設定',
        zh: 'USB-C扩展坞安装与双屏显示配置',
      },
      subtitle: { id: 'INSTALASI PERANGKAT • THUNDERBOLT DOCK & DISPLAY', en: 'DEVICE INSTALL • THUNDERBOLT DOCK & DISPLAY' },
      glossary: {
        id: 'Docking station USB-C/Thunderbolt menyatukan 90W daya, Gigabit LAN, dan dua monitor lewat satu kabel. Wajib instal driver DisplayLink/firmware dock & atur urutan layar Extended.',
        en: 'USB-C/Thunderbolt docks combine 90W power, Gigabit LAN, and dual displays on one cable. Install official dock firmware/drivers and configure Extended display topology.',
      },
      description: {
        id: 'Mas Rizky menerima USB-C Docking Station baru untuk monitor ganda + LAN kabel, tetapi layar kedua belum muncul dan daya belum mengisi.',
        en: 'Mas Rizky received a new USB-C Docking Station for dual monitors + Gigabit LAN, but display #2 stays blank and PD charging is inactive.',
      },
      notes: {
        id: 'Pasang adaptor daya 130W dock, instal driver DisplayLink/Thunderbolt resmi, atur Extended Display & uji MAC pass-through LAN.',
        en: 'Connect 130W dock power brick, install official DisplayLink/Thunderbolt driver, configure Extended Display & test LAN.',
      },
      reporterClue: {
        id: 'Docking USB-C barunya sudah aku colok ke laptop, tapi layar kedua belum nyala dan charging-nya nggak masuk.',
        en: 'I plugged in the new USB-C dock, but the second monitor stays dark and power delivery is not charging.',
      },
      mentorClue: {
        id: 'Cek adaptor 130W dock dulu, instal driver DisplayLink/Thunderbolt resmi, lalu atur Extended Mode di Display Settings!',
        en: 'Check the 130W dock power brick first, install official DisplayLink/Thunderbolt drivers, then enable Extended Mode!',
      },
      chronology: [
        { offsetMin: -14, event: { id: 'Unit USB-C Dock Pro diterima dari inventaris IT.', en: 'USB-C Dock Pro delivered from IT inventory.' } },
        { offsetMin: -4, event: { id: 'Monitor kedua tidak terdeteksi & daya 90W PD tidak aktif.', en: 'Secondary monitor undetected & 90W PD inactive.' } },
        { offsetMin: 0, event: { id: 'Tiket instalasi perangkat masuk ke ServiceDesk Pro.', en: 'Device installation ticket logged.' } },
      ],
      initialLog: '[DOCK] USB-C Dock connected via unpowered bus. Display #2: No Signal. PD: 0W.',
      cards: [
        { title: { id: 'Adaptor Daya 130W Dock', en: '130W Dock Power Brick' }, bad: { id: 'Belum Terpasang', en: 'Not Plugged In' }, good: { id: '130W AC → 90W PD OK ✓', en: '130W AC → 90W PD OK ✓' } },
        { title: { id: 'Driver DisplayLink / TB', en: 'DisplayLink / TB Driver' }, bad: { id: 'Driver Bawaan Lama', en: 'Generic Driver' }, good: { id: 'Driver Resmi Terpasang ✓', en: 'Official Driver Active ✓' } },
        { title: { id: 'Layout Dual Monitor', en: 'Dual Display Topology' }, bad: { id: 'Single Display Only', en: 'Single Display Only' }, good: { id: 'Extended 2×1080p @ 60Hz ✓', en: 'Extended 2×1080p @ 60Hz ✓' } },
      ],
      steps: [
        { label: { id: '1. Pasang Adaptor 130W Dock & Kabel USB-C ke Port PD', en: '1. Connect 130W Dock Brick & USB-C PD Port' }, log: { id: '[DOCK] Daya 130W aktif. Laptop menerima pengisian 90W USB-C PD!', en: '[DOCK] 130W dock power live. Laptop charging at 90W USB-C PD!' } },
        { label: { id: '2. Instal Driver DisplayLink & Firmware Dock Resmi', en: '2. Install Official DisplayLink & Dock Firmware' }, log: { id: '[DRV] Driver DisplayLink & Gigabit Ethernet pass-through terpasang bersih.', en: '[DRV] Official DisplayLink & Gigabit LAN pass-through driver installed.' } },
        { label: { id: '3. Konfigurasi Extended Dual Display & DPI Scaling', en: '3. Configure Extended Dual Display & DPI' }, log: { id: '[DISP] Monitor 1 & 2 diatur Extended 1920x1080 @ 60Hz dengan DPI 100% tajam.', en: '[DISP] Configured Extended 1920x1080 @ 60Hz dual displays with crisp DPI.' } },
      ],
      verifyLabel: { id: 'Uji Dual Monitor, 90W Charging & LAN 1Gbps', en: 'Verify Dual Display, 90W PD & 1Gbps LAN' },
      verifyLog: { id: '[OK] Dual monitor Extended, pengisian 90W PD, dan LAN 1Gbps melalui dock berjalan mulus!', en: '[OK] Extended dual displays, 90W PD charging, and 1Gbps LAN verified!' },
      trapLabel: { id: 'Paksa Colok Kabel USB-C ke Port USB-A Pakai Converter Murah', en: 'Force USB-C Dock via Unpowered USB-A Adapter' },
      trapMsg: { id: 'Salah spesifikasi! Converter USB-A pasif tidak mendukung DisplayPort Alt-Mode maupun 90W PD!', en: 'Wrong hardware spec! Passive USB-A adapters cannot carry DisplayPort Alt-Mode or 90W PD!' },
      correctReport: { id: 'Pasang adaptor 130W dock ke port USB-C PD, instal driver DisplayLink/Thunderbolt resmi, atur Extended Dual Monitor, dan verifikasi LAN.', en: 'Connected 130W dock power to USB-C PD, installed official DisplayLink driver, configured Extended Dual Display, and verified LAN.' },
      wrongReport1: { id: 'Memakai converter USB-A pasif untuk menjalankan dual monitor USB-C.', en: 'Used a passive USB-A adapter for a USB-C dual display dock.' },
      wrongReport2: { id: 'Mengganti motherboard workstation karena driver dock belum diinstal.', en: 'Replaced motherboard because dock drivers were not installed.' },
    }),
  },

  // 12. FILE SHARING: Offline Files Sync Center Conflict
  {
    category: 'file_sharing',
    targetDeviceId: 'hrd_pc_02',
    build: () => ({
      category: 'file_sharing',
      workType: 'Troubleshooting',
      difficulty: 'Intermediate',
      priority: 'Normal',
      targetDeviceId: 'hrd_pc_02',
      reporterId: 'mas_fajar',
      reporterName: 'Mas Fajar',
      department: { id: 'HRD / Admin', en: 'HRD / Admin', ja: '人事・総務部', zh: '人事/行政部' },
      location: { id: 'Meja HRD 03', en: 'HRD Desk 03', ja: '人事部デスク03', zh: '人事部3号工位' },
      title: {
        id: 'Folder Sharing Terkunci "Work Offline" & Konflik Sync Center',
        en: 'Shared Folder Stuck "Offline" With Sync Center Conflicts',
        ja: '共有フォルダがオフライン固定・同期センター競合',
        zh: '共享文件夹卡在“脱机”状态且同步中心冲突',
      },
      subtitle: { id: 'FILE SHARING • WINDOWS OFFLINE FILES & CSC CACHE', en: 'FILE SHARING • OFFLINE FILES & CSC CACHE' },
      glossary: {
        id: 'Windows Offline Files (CSC) kadang membuat folder NAS tetap menampilkan versi lama saat PC online. Selesaikan konflik di Sync Center, verifikasi perubahan, lalu reset CSC cache.',
        en: 'Windows Offline Files (CSC) can lock a NAS share in offline mode. Resolve Sync Center conflicts safely, back up pending edits, then reset CSC cache.',
      },
      description: {
        id: 'Folder \\\\NAS01\\HRD_Contracts menampilkan tanda silang abu-abu (Offline) dan tidak menampilkan file baru yang diunggah Bu Linda.',
        en: '\\\\NAS01\\HRD_Contracts shows a gray offline X and hides newer files uploaded by Bu Linda.',
      },
      notes: {
        id: 'Periksa Sync Center untuk konflik versi, simpan salinan perubahan lokal, lalu reset cache Offline Files (CSC).',
        en: 'Inspect Sync Center version conflicts, back up local edits, then cleanly re-enable online SMB view.',
      },
      reporterClue: {
        id: 'Folder sharing HRD ada tanda X abu-abu kecil, file baru dari Bu Linda nggak muncul padahal internet lancar.',
        en: 'The HRD shared folder has a little gray X and Bu Linda’s new files aren’t showing even though network is up.',
      },
      mentorClue: {
        id: 'Itu fitur Offline Files (CSC) yang nyangkut! Cek Sync Center, amankan konflik file, lalu paksa kembali Online!',
        en: 'That is Windows Offline Files (CSC) stuck! Check Sync Center, resolve conflicts safely, and bring the share back Online!',
      },
      chronology: [
        { offsetMin: -16, event: { id: 'Koneksi sempat berkedip 3 detik saat Mas Fajar menyimpan dokumen.', en: 'Network blipped briefly while Mas Fajar saved a document.' } },
        { offsetMin: -5, event: { id: 'Windows Sync Center mengunci share ke mode Offline (3 konflik).', en: 'Windows Sync Center locked share to Offline mode (3 conflicts).' } },
        { offsetMin: 0, event: { id: 'Tiket File Sharing dikirim ke ServiceDesk Pro.', en: 'File Sharing ticket submitted.' } },
      ],
      initialLog: '[CSC] \\\\NAS01\\HRD_Contracts: Offline Mode Active. 3 Sync Center conflicts pending.',
      cards: [
        { title: { id: 'Windows Sync Center', en: 'Windows Sync Center' }, bad: { id: '3 Konflik Versi File', en: '3 File Conflicts' }, good: { id: 'Konflik Selesai Aman ✓', en: 'Conflicts Resolved ✓' } },
        { title: { id: 'Cache Offline Files (CSC)', en: 'Offline Files Cache' }, bad: { id: 'Terkunci Offline', en: 'Stuck Offline' }, good: { id: 'Online SMBv3 Aktif ✓', en: 'Online SMBv3 Live ✓' } },
        { title: { id: 'Sinkronisasi Folder HRD', en: 'HRD Folder View' }, bad: { id: 'Data Lama Tertahan', en: 'Stale Cached View' }, good: { id: 'File Terbaru Muncul ✓', en: 'Latest Files Live ✓' } },
      ],
      steps: [
        { label: { id: '1. Buka Sync Center & Selesaikan 3 Konflik (Keep Both)', en: '1. Open Sync Center & Resolve 3 Conflicts (Keep Both)' }, log: { id: '[SYNC] Ketiga konflik diselesaikan aman dengan menyimpan kedua versi file.', en: '[SYNC] Resolved all 3 conflicts safely keeping both versions.' } },
        { label: { id: '2. Alihkan Share \\\\NAS01\\HRD_Contracts ke Work Online', en: '2. Switch \\\\NAS01\\HRD_Contracts to Work Online' }, log: { id: '[CSC] Mode Work Online diaktifkan & cache CSC usang dibersihkan.', en: '[CSC] Switched to Work Online & flushed stale CSC cache.' } },
        { label: { id: '3. Refresh SMB Session & Verifikasi File Terbaru', en: '3. Refresh SMB Session & Verify Latest Files' }, log: { id: '[SMB] Daftar file terbaru dari server NAS01 langsung tampil real-time!', en: '[SMB] Live directory listing from NAS01 synced in real time!' } },
      ],
      verifyLabel: { id: 'Uji Sinkronisasi & Buka File Baru Bu Linda', en: 'Verify Live Sync & Open New File' },
      verifyLog: { id: '[OK] Tanda silang Offline hilang dan seluruh dokumen HRD sinkron real-time!', en: '[OK] Offline X cleared and all HRD documents synced live!' },
      trapLabel: { id: 'Hapus Paksa Semua File Pending di Sync Center Tanpa Dicek', en: 'Force-Delete All Pending Offline Edits' },
      trapMsg: { id: 'Bahaya! Menghapus perubahan pending melenyapkan revisi kontrak yang sudah dikerjakan Mas Fajar!', en: 'Danger! Force-deleting pending edits wiped Mas Fajar’s contract revisions!' },
      correctReport: { id: 'Selesaikan 3 konflik Sync Center (Keep Both), alihkan share ke Work Online, bersihkan cache CSC, dan verifikasi sinkronisasi real-time.', en: 'Resolved 3 Sync Center conflicts safely, switched share to Work Online, flushed CSC cache, and verified live sync.' },
      wrongReport1: { id: 'Menghapus semua file pending offline tanpa konfirmasi user.', en: 'Deleted all pending offline edits without checking.' },
      wrongReport2: { id: 'Mengganti kabel LAN karena Sync Center terkunci Offline.', en: 'Replaced LAN cable for a Windows Sync Center lock.' },
    }),
  },

  // 13. PREVENTIVE MAINTENANCE: Switch Port Audit & Running-Config Backup
  {
    category: 'server_infra',
    targetDeviceId: 'server_rack_core',
    build: () => {
      const unusedPorts = pick(['Gi0/19–22', 'Gi0/05–07', 'Gi0/21–24']);
      return {
        category: 'server_infra',
        workType: 'Preventive Maintenance',
        difficulty: 'Intermediate',
        priority: 'Normal',
        targetDeviceId: 'server_rack_core',
        reporterId: 'pak_agus',
        reporterName: 'Pak Agus',
        department: { id: 'Operasional', en: 'Operations', ja: 'オペレーション部', zh: '运营部' },
        location: { id: 'Ruang Server (Core Switch)', en: 'Server Room (Core Switch)', ja: 'サーバールーム', zh: '服务器机房' },
        title: {
          id: `Perawatan Terjadwal: Audit Port Switch (${unusedPorts}) & Backup Config`,
          en: `Scheduled Maintenance: Switch Port Audit (${unusedPorts}) & Config Backup`,
          ja: `定期保守：スイッチポート監査（${unusedPorts}）・設定バックアップ`,
          zh: `计划维护：交换机端口审计（${unusedPorts}）与配置备份`,
        },
        subtitle: { id: 'PREVENTIVE MAINTENANCE • KEAMANAN SWITCH & BACKUP CONFIG', en: 'PREVENTIVE MAINTENANCE • SWITCH HARDENING & BACKUP' },
        glossary: {
          id: 'Best practice keamanan jaringan: matikan (admin shutdown) port switch yang tidak dipakai, simpan konfigurasi ke NVRAM, dan backup ke server arsip.',
          en: 'Network hardening best practice: admin-shutdown unused switch ports, save running-config to startup-config, and archive a backup copy.',
        },
        description: {
          id: `Jadwal perawatan rutin bulanan Core Switch SW-01: tutup port tidak terpakai (${unusedPorts}) dan backup running-config terbaru.`,
          en: `Monthly scheduled maintenance on Core Switch SW-01: shut down unused ports (${unusedPorts}) and back up latest running-config.`,
        },
        notes: {
          id: 'Audit status port aktif vs kosong, shutdown port tak terpakai, simpan startup-config, dan ekspor backup.',
          en: 'Audit active vs unused ports, admin-shutdown unused ports, save startup-config, and export backup.',
        },
        reporterClue: {
          id: `Ini jadwal perawatan rutin bulanan Ruang Server: rapikan port kosong ${unusedPorts} dan pastikan backup konfigurasi switch aman.`,
          en: `Routine monthly Server Room maintenance: secure unused ports ${unusedPorts} and archive the switch config backup.`,
        },
        mentorClue: {
          id: 'Audit port dulu jangan sampai matikan port aktif! Lalu shutdown port kosong, write memory, dan ekspor backup config.',
          en: 'Audit port status first so you never kill a live port! Then shutdown unused ports, write memory, and export config backup.',
        },
        chronology: [
          { offsetMin: -10, event: { id: 'Jadwal Preventive Maintenance bulanan terbit dari kalender IT.', en: 'Monthly Preventive Maintenance schedule triggered.' } },
          { offsetMin: 0, event: { id: 'Tiket perawatan terjadwal masuk ke ServiceDesk Pro.', en: 'Scheduled maintenance ticket logged.' } },
        ],
        initialLog: `[SW-01] Audit Rutin: Port ${unusedPorts} aktif tanpa perangkat (risiko akses liar). Backup config terakhir: 32 hari lalu.`,
        cards: [
          { title: { id: `Port Kosong (${unusedPorts})`, en: `Unused Ports (${unusedPorts})` }, bad: { id: 'Terbuka / Tidak Aman', en: 'Open / Unsecured' }, good: { id: 'Admin Shutdown + VLAN Park ✓', en: 'Admin Shutdown + Parking VLAN ✓' } },
          { title: { id: 'Simpan NVRAM (write mem)', en: 'Save NVRAM (write mem)' }, bad: { id: 'Unsaved Changes', en: 'Unsaved Changes' }, good: { id: 'startup-config Tersimpan ✓', en: 'startup-config Saved ✓' } },
          { title: { id: 'Arsip Backup Config', en: 'Config Archive Backup' }, bad: { id: 'Kedaluwarsa 32 Hari', en: '32 Days Old' }, good: { id: 'Backup Terbaru di SFTP ✓', en: 'Latest SFTP Backup ✓' } },
        ],
        steps: [
          { label: { id: `1. Audit Status Link & Shutdown Port Kosong (${unusedPorts})`, en: `1. Audit Links & Shutdown Unused Ports (${unusedPorts})` }, log: { id: `[SW-01] ${unusedPorts} dikonfirmasi tanpa link aktif -> dipindah ke VLAN 999 & shutdown.`, en: `[SW-01] Confirmed ${unusedPorts} idle -> moved to Parking VLAN 999 & admin shutdown.` } },
          { label: { id: '2. Simpan running-config ke startup-config (write mem)', en: '2. Save running-config to startup-config' }, log: { id: '[SW-01] Building configuration... [OK]. Konfigurasi tersimpan permanen di NVRAM.', en: '[SW-01] Building configuration... [OK]. Saved to NVRAM.' } },
          { label: { id: '3. Ekspor Backup Konfigurasi ke Server SFTP IT', en: '3. Export Config Backup to IT SFTP Vault' }, log: { id: '[BKP] sw01-core-2026.cfg berhasil diunggah & terverifikasi SHA256.', en: '[BKP] sw01-core-2026.cfg uploaded & SHA256 verified.' } },
        ],
        verifyLabel: { id: 'Verifikasi Zero Downtime & Checklist Selesai', en: 'Verify Zero Downtime & Complete Audit' },
        verifyLog: { id: '[OK] Audit keamanan switch & backup konfigurasi tuntas dengan 0 detik downtime!', en: '[OK] Switch hardening & config backup completed with zero downtime!' },
        trapLabel: { id: 'Jalankan "write erase && reload" pada Core Switch', en: 'Run "write erase && reload" on Core Switch' },
        trapMsg: { id: 'BENCANA JARINGAN! write erase menghapus seluruh konfigurasi VLAN & routing kantor!', en: 'NETWORK DISASTER! write erase wiped all corporate VLANs and routing!' },
        trapSafety: true,
        correctReport: { id: `Audit & admin-shutdown port kosong ${unusedPorts}, simpan running-config (write mem), ekspor backup SFTP, dan verifikasi zero downtime.`, en: `Audited & shut down unused ports ${unusedPorts}, saved running-config, exported SFTP backup, and verified zero downtime.` },
        wrongReport1: { id: 'Menghapus konfigurasi switch dengan write erase.', en: 'Wiped switch configuration with write erase.' },
        wrongReport2: { id: 'Membiarkan seluruh port kosong terbuka tanpa autentikasi.', en: 'Left all unused switch ports open and unguarded.' },
      };
    },
  },

  // 14. HARDWARE: Dual Monitor Flicker & DisplayPort EDID/Refresh Mismatch
  {
    category: 'monitor',
    targetDeviceId: 'marketing_mon_02',
    build: () => {
      const hz = pick(['144Hz', '120Hz', '75Hz']);
      return {
        category: 'monitor',
        workType: 'Hardware Diagnosis',
        difficulty: 'Basic',
        priority: 'Normal',
        targetDeviceId: 'marketing_mon_02',
        reporterId: 'mbak_nadia',
        reporterName: 'Mbak Nadia',
        department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
        location: { id: 'Meja Marketing 02', en: 'Marketing Desk 02', ja: 'マーケティングデスク02', zh: '市场部2号工位' },
        title: {
          id: `Monitor Desain Berkedip Hitam & Refresh Rate ${hz} Tidak Stabil`,
          en: `Design Monitor Black Flickering & Unstable ${hz} Refresh Rate`,
          ja: `デザイン用モニターの画面点滅・${hz}リフレッシュレート不安定`,
          zh: `设计显示器黑屏闪烁与 ${hz} 刷新率不稳定`,
        },
        subtitle: { id: 'HARDWARE DISPLAY • KABEL DP 1.4 & DRIVER GPU', en: 'DISPLAY HARDWARE • DP 1.4 CABLE & GPU DRIVER' },
        glossary: {
          id: 'Monitor berkedip hitam tiap beberapa detik biasanya disebabkan kabel DisplayPort non-sertifikasi / kendor, refresh rate melampaui bandwidth, atau driver GPU usang.',
          en: 'Intermittent black screen flicker is typically caused by a loose/low-bandwidth DisplayPort cable, unsupported refresh rate, or stale GPU driver.',
        },
        description: {
          id: `Monitor kedua Mbak Nadia terus berkedip gelap selama 2 detik setiap membuka canvas desain pada mode ${hz}.`,
          en: `Mbak Nadia's secondary monitor blanks out for 2 seconds whenever opening design boards at ${hz}.`,
        },
        notes: {
          id: 'Periksa pengunci kabel DisplayPort, atur refresh rate standar 60Hz/EDID native, dan perbarui driver GPU WHQL.',
          en: 'Inspect DisplayPort latch seating, set native 60Hz EDID timing, and update the WHQL GPU driver.',
        },
        reporterClue: {
          id: `Layarnya sering kedip hitam 2 detik pas geser warna desain, kayak kabelnya nggak kuat di ${hz}!`,
          en: `The screen keeps flashing black for 2 seconds while panning artwork, like the cable cannot hold ${hz}!`,
        },
        mentorClue: {
          id: 'Ganti ke kabel DisplayPort 1.4 bersertifikasi, kunci refresh rate ke native 60Hz stabil, lalu update driver GPU!',
          en: 'Swap to a certified DisplayPort 1.4 cable, lock refresh rate to stable native 60Hz, then update the GPU driver!',
        },
        chronology: [
          { offsetMin: -14, event: { id: `Refresh rate monitor dinaikkan ke ${hz} memakai kabel DP lama.`, en: `Monitor refresh rate raised to ${hz} over an older DP cable.` } },
          { offsetMin: -4, event: { id: 'Layar mulai berkedip hitam acak (EDID link drop).', en: 'Display began intermittent blackouts (EDID link drop).' } },
          { offsetMin: 0, event: { id: 'Tiket hardware display masuk ke ServiceDesk Pro.', en: 'Display hardware ticket logged.' } },
        ],
        initialLog: `[DISP] DisplayPort link training failed at ${hz}. Intermittent signal drop detected.`,
        cards: [
          { title: { id: 'Kabel DisplayPort 1.4', en: 'DisplayPort 1.4 Cable' }, bad: { id: 'Kendor / Bandwidth Kurang', en: 'Loose / Low Bandwidth' }, good: { id: 'Kabel DP 1.4 Terkunci ✓', en: 'Certified DP 1.4 Latched ✓' } },
          { title: { id: 'Profil EDID & Refresh Rate', en: 'EDID & Refresh Rate' }, bad: { id: `${hz} Tidak Stabil`, en: `${hz} Unstable` }, good: { id: '1080p 60Hz Native ✓', en: '1080p 60Hz Native ✓' } },
          { title: { id: 'Driver GPU WHQL', en: 'WHQL GPU Driver' }, bad: { id: 'Versi Lama (2024)', en: 'Outdated (2024)' }, good: { id: 'WHQL 2026 Aktif ✓', en: 'WHQL 2026 Active ✓' } },
        ],
        steps: [
          { label: { id: '1. Pasang Kabel DisplayPort 1.4 Bersertifikasi dengan Rapat', en: '1. Seat Certified DisplayPort 1.4 Cable Firmly' }, log: { id: '[DISP] Kabel DP 1.4 terkunci rapat pada GPU & monitor (zero link drop).', en: '[DISP] Certified DP 1.4 cable latched cleanly on GPU & display.' } },
          { label: { id: '2. Atur Resolusi Native & Refresh Rate 60Hz Stabil', en: '2. Set Native Resolution & Stable 60Hz Timing' }, log: { id: '[DISP] Timing EDID 1920x1080 @ 60Hz 10-bit warna diterapkan.', en: '[DISP] Applied native 1920x1080 @ 60Hz 10-bit color profile.' } },
          { label: { id: '3. Perbarui Driver GPU WHQL Resmi', en: '3. Update Official WHQL GPU Driver' }, log: { id: '[GPU] Driver GPU WHQL terbaru terpasang bersih tanpa kedip.', en: '[GPU] Latest WHQL GPU driver installed cleanly.' } },
        ],
        verifyLabel: { id: 'Uji Stabilitas Layar Desain 60Hz', en: 'Verify Flicker-Free 60Hz Display' },
        verifyLog: { id: '[OK] Monitor desain tampil tajam dan stabil 100% tanpa kedip hitam!', en: '[OK] Design monitor crisp and 100% flicker-free!' },
        trapLabel: { id: 'Paksa Turunkan Resolusi ke 800x600 Tanpa Cek Kabel', en: 'Force Resolution Down to 800x600 Without Checking Cable' },
        trapMsg: { id: 'Tidak profesional! Resolusi 800x600 membuat desainer tidak bisa bekerja sama sekali!', en: 'Unprofessional! 800x600 makes design work unusable without fixing the cable!' },
        correctReport: { id: 'Ganti/kencangkan kabel DisplayPort 1.4, atur EDID native 60Hz, perbarui driver GPU WHQL, dan verifikasi bebas kedip.', en: 'Secured certified DisplayPort 1.4 cable, set native 60Hz EDID timing, updated WHQL GPU driver, and verified flicker-free output.' },
        wrongReport1: { id: 'Menurunkan resolusi layar desain ke 800x600.', en: 'Lowered design monitor resolution to 800x600.' },
        wrongReport2: { id: 'Mengganti motherboard karena refresh rate DisplayPort.', en: 'Replaced motherboard for a DisplayPort refresh rate mismatch.' },
      };
    },
  },

  // 15. WINDOWS/OS: Windows Update Stuck 99% & SoftwareDistribution Cache
  {
    category: 'app_error',
    targetDeviceId: 'hrd_pc_01',
    build: () => {
      const kb = pick(['KB5048667', 'KB5051210', 'KB5049981']);
      return {
        category: 'app_error',
        workType: 'Troubleshooting',
        difficulty: 'Intermediate',
        priority: 'Normal',
        targetDeviceId: 'hrd_pc_01',
        reporterId: 'bu_linda',
        reporterName: 'Bu Linda',
        department: { id: 'HRD', en: 'HRD', ja: '人事部', zh: '人事部' },
        location: { id: 'Meja HRD 01', en: 'HRD Desk 01', ja: '人事部デスク01', zh: '人事部1号工位' },
        title: {
          id: `Windows Update ${kb} Macet di 99% (Error 0x80070002)`,
          en: `Windows Update ${kb} Stuck at 99% (Error 0x80070002)`,
          ja: `Windows Update ${kb} が99%で停止 (0x80070002)`,
          zh: `Windows 更新 ${kb} 卡在 99% (错误 0x80070002)`,
        },
        subtitle: { id: 'WINDOWS OS • RESET SOFTWAREDISTRIBUTION & WUAUSERV', en: 'WINDOWS OS • SOFTWAREDISTRIBUTION & WUAUSERV RESET' },
        glossary: {
          id: 'Error 0x80070002 pada Windows Update menandakan cache unduhan korup. Hentikan wuauserv & bits, rename folder SoftwareDistribution, lalu jalankan ulang update.',
          en: 'Windows Update 0x80070002 indicates a corrupted download cache. Stop wuauserv & bits, rename SoftwareDistribution, and retry cleanly.',
        },
        description: {
          id: `Pembaruan keamanan ${kb} pada HRD-PC-01 gagal berulang kali di 99% dengan kode 0x80070002 dan membuat CPU terus 60%.`,
          en: `Security rollup ${kb} on HRD-PC-01 repeatedly stalls at 99% with error 0x80070002 while keeping CPU at 60%.`,
        },
        notes: {
          id: 'Hentikan layanan wuauserv/bits, bersihkan cache SoftwareDistribution & Catroot2, lalu jalankan ulang pembaruan.',
          en: 'Stop wuauserv/bits services, reset SoftwareDistribution & Catroot2 cache, then re-apply the update.',
        },
        reporterClue: {
          id: `Update ${kb} dari pagi muter terus di 99% lalu keluar kode 0x80070002, kipas PC jadi kencang terus.`,
          en: `Update ${kb} has been stuck at 99% all morning throwing 0x80070002 and keeping my fan loud.`,
        },
        mentorClue: {
          id: 'Jangan matikan Windows Update! Stop wuauserv & bits, rename folder SoftwareDistribution, start lagi lalu install ulang patch-nya!',
          en: 'Never disable Windows Update! Stop wuauserv & bits, rename SoftwareDistribution, restart services, and re-run the patch!',
        },
        chronology: [
          { offsetMin: -25, event: { id: `Paket ${kb} diunduh namun koneksi sempat terputus di tengah proses.`, en: `${kb} package download interrupted mid-transfer.` } },
          { offsetMin: -6, event: { id: 'Instalasi gagal berulang di 99% (0x80070002).', en: 'Install repeatedly failed at 99% (0x80070002).' } },
          { offsetMin: 0, event: { id: 'Tiket OS Windows dikirim ke ServiceDesk Pro.', en: 'Windows OS ticket logged.' } },
        ],
        initialLog: `[WU] ${kb} failed (0x80070002). Corrupted payload in C:\\Windows\\SoftwareDistribution.`,
        cards: [
          { title: { id: 'Layanan wuauserv & BITS', en: 'wuauserv & BITS Services' }, bad: { id: 'Macet / Retry Loop', en: 'Stuck Retry Loop' }, good: { id: 'Restarted Clean ✓', en: 'Restarted Clean ✓' } },
          { title: { id: 'Cache SoftwareDistribution', en: 'SoftwareDistribution Cache' }, bad: { id: 'File Unduhan Korup', en: 'Corrupted Payload' }, good: { id: 'Cache Dibersihkan ✓', en: 'Cache Rebuilt ✓' } },
          { title: { id: `Status Patch ${kb}`, en: `Patch ${kb} Status` }, bad: { id: 'Error 0x80070002', en: 'Error 0x80070002' }, good: { id: 'Terpasang 100% ✓', en: 'Installed 100% ✓' } },
        ],
        steps: [
          { label: { id: '1. Hentikan Layanan wuauserv, bits & cryptsvc', en: '1. Stop wuauserv, bits & cryptsvc Services' }, log: { id: '[SVC] Layanan Windows Update & BITS dihentikan bersih.', en: '[SVC] Stopped Windows Update & BITS cleanly.' } },
          { label: { id: '2. Bersihkan Cache SoftwareDistribution & Catroot2', en: '2. Reset SoftwareDistribution & Catroot2 Cache' }, log: { id: '[OS] Folder SoftwareDistribution.old dibuat; cache baru siap.', en: '[OS] Renamed SoftwareDistribution; clean cache ready.' } },
          { label: { id: `3. Start Layanan & Pasang Ulang Patch ${kb}`, en: `3. Restart Services & Reinstall ${kb}` }, log: { id: `[WU] ${kb} terunduh ulang & terpasang 100% tanpa error!`, en: `[WU] ${kb} re-downloaded & installed 100% cleanly!` } },
        ],
        verifyLabel: { id: 'Verifikasi Patch Terpasang & CPU Normal', en: 'Verify Patch Installed & Normal CPU' },
        verifyLog: { id: `[OK] ${kb} aktif, CPU kembali 12%, dan HRD-PC-01 100% compliant!`, en: `[OK] ${kb} installed, CPU down to 12%, and HRD-PC-01 compliant!` },
        trapLabel: { id: 'Matikan Layanan Windows Update Permanen (Disable)', en: 'Permanently Disable Windows Update Service' },
        trapMsg: { id: 'PELANGGARAN KEAMANAN! Mematikan Windows Update meninggalkan celah kerentanan kritis!', en: 'SECURITY VIOLATION! Disabling Windows Update leaves the host exposed to critical CVEs!' },
        trapSafety: true,
        correctReport: { id: `Stop wuauserv/bits, bersihkan cache SoftwareDistribution yang korup, jalankan ulang layanan, dan instal ${kb} hingga 100%.`, en: `Stopped wuauserv/bits, reset corrupted SoftwareDistribution cache, restarted services, and installed ${kb} cleanly.` },
        wrongReport1: { id: 'Menonaktifkan Windows Update permanen agar error hilang.', en: 'Permanently disabled Windows Update to hide the error.' },
        wrongReport2: { id: 'Mengganti kabel LAN karena cache SoftwareDistribution korup.', en: 'Replaced LAN cable for a corrupted Windows Update cache.' },
      };
    },
  },

  // 16. WINDOWS/OS: Disk Space 99% Full Blocking ERP
  {
    category: 'slow_pc',
    targetDeviceId: 'finance_pc_03',
    build: () => ({
      category: 'slow_pc',
      workType: 'Preventive Maintenance',
      difficulty: 'Basic',
      priority: 'High',
      targetDeviceId: 'finance_pc_03',
      reporterId: 'mbak_dewi',
      reporterName: 'Mbak Dewi',
      department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
      location: { id: 'Meja Finance 03', en: 'Finance Desk 03', ja: '経理部デスク03', zh: '财务部3号工位' },
      title: {
        id: 'Drive C: Penuh 99% (Sisa 180 MB) — NusantaraERP Gagal Membuka Database',
        en: 'Drive C: 99% Full (180 MB Free) — NusantaraERP Cannot Open Local Cache',
        ja: 'Cドライブ容量99%逼迫（残180MB）— ERP起動エラー',
        zh: 'C 盘空间爆满 99%（仅剩 180 MB）— ERP 无法启动',
      },
      subtitle: { id: 'WINDOWS STORAGE • PEMBERSIHAN TEMP, WINSXS & LOG', en: 'WINDOWS STORAGE • TEMP, WINSXS & LOG CLEANUP' },
      glossary: {
        id: 'Saat Drive C: penuh, aplikasi bisnis gagal menulis file temp. Analisis pemakaian ruang (Temp, Windows.old, DISM StartComponentCleanup) tanpa menyentuh dokumen user!',
        en: 'When C: runs out of space, ERP apps fail to write temp files. Clean Temp, Windows.old, and WinSxS via DISM without touching user documents!',
      },
      description: {
        id: 'Drive C: FIN-PC-03 berwarna merah penuh 99%. NusantaraERP menampilkan "Insufficient disk space to initialize transaction cache".',
        en: 'FIN-PC-03 Drive C: is 99% full in red. NusantaraERP fails with "Insufficient disk space to initialize transaction cache".',
      },
      notes: {
        id: 'Audit folder terbesar, bersihkan %TEMP% & Windows Update Cleanup (DISM), lalu verifikasi ruang kosong >30GB.',
        en: 'Audit top space consumers, purge %TEMP% & run DISM Component Cleanup, and confirm >30GB free.',
      },
      reporterClue: {
        id: 'Drive C: aku merah penuh banget tinggal 180 MB! Padahal file kerjaan cuma sedikit, nggak tau apa yang bikin penuh.',
        en: 'My C: drive is bright red with only 180 MB left! I barely saved any big files myself.',
      },
      mentorClue: {
        id: 'Cek folder Temp, log crash dump lama, dan jalankan DISM /StartComponentCleanup — jangan hapus folder Documents user!',
        en: 'Check Temp folders, old crash dumps, and run DISM /StartComponentCleanup — never touch user Documents!',
      },
      chronology: [
        { offsetMin: -18, event: { id: 'Log debug ERP & Windows.old menumpuk hingga 42 GB di Drive C:.', en: 'ERP debug logs & Windows.old grew to 42 GB on Drive C:.' } },
        { offsetMin: -5, event: { id: 'NusantaraERP menolak dibuka karena sisa ruang <200 MB.', en: 'NusantaraERP refused to launch with <200 MB free.' } },
        { offsetMin: 0, event: { id: 'Tiket storage & performa masuk ke ServiceDesk Pro.', en: 'Storage & performance ticket logged.' } },
      ],
      initialLog: '[DISK] C:\\ 237.8 GB / 238.0 GB (99.9%). WinSxS/Temp/CrashDumps: 42.4 GB.',
      cards: [
        { title: { id: 'Audit Ruang Drive C:', en: 'Drive C: Space Audit' }, bad: { id: 'Sisa 180 MB (99%)', en: '180 MB Free (99%)' }, good: { id: '42 GB Sampah Sistem Terdeteksi ✓', en: '42 GB System Junk Found ✓' } },
        { title: { id: 'Pembersihan Temp & Dump', en: 'Temp & Dump Cleanup' }, bad: { id: '24 GB File Sementara', en: '24 GB Stale Temp' }, good: { id: 'Dibersihkan Aman ✓', en: 'Cleaned Safely ✓' } },
        { title: { id: 'DISM WinSxS Cleanup', en: 'DISM WinSxS Cleanup' }, bad: { id: '18 GB Update Lama', en: '18 GB Old Rollups' }, good: { id: '42 GB Ruang Pulih ✓', en: '42 GB Reclaimed ✓' } },
      ],
      steps: [
        { label: { id: '1. Audit Pemakaian Disk (TreeSize / Storage Sense)', en: '1. Audit Disk Usage (Storage Sense)' }, log: { id: '[DISK] Ditemukan 24 GB file Temp/Dump + 18 GB Windows.old & WinSxS.', en: '[DISK] Found 24 GB Temp/Dumps + 18 GB Windows.old & WinSxS.' } },
        { label: { id: '2. Bersihkan %TEMP%, Recycle Bin & Crash Dump Lama', en: '2. Purge %TEMP% & Old Crash Dumps' }, log: { id: '[CLEAN] 24 GB file sampah & crash dump lama dihapus aman.', en: '[CLEAN] Safely removed 24 GB of temp files & old dumps.' } },
        { label: { id: '3. Jalankan DISM /Online /Cleanup-Image /StartComponentCleanup', en: '3. Run DISM StartComponentCleanup' }, log: { id: '[DISM] 18 GB cache update lama dibersihkan. Sisa ruang C: kini 42.6 GB!', en: '[DISM] Reclaimed 18 GB old update cache. Free space now 42.6 GB!' } },
      ],
      verifyLabel: { id: 'Uji Buka NusantaraERP & Verifikasi Ruang C:', en: 'Verify NusantaraERP Launch & Free Space' },
      verifyLog: { id: '[OK] Drive C: lega (42.6 GB bebas) dan NusantaraERP berjalan super lancar!', en: '[OK] Drive C: healthy (42.6 GB free) and NusantaraERP running smoothly!' },
      trapLabel: { id: 'Hapus Folder C:\\Users\\dewi\\Documents untuk Mengosongkan Disk', en: 'Delete C:\\Users\\dewi\\Documents to Free Space' },
      trapMsg: { id: 'BENCANA DATA! Menghapus folder Documents user melenyapkan seluruh laporan Finance!', en: 'DATA DISASTER! Deleting user Documents wiped Finance reports!' },
      trapSafety: true,
      correctReport: { id: 'Audit ruang Drive C:, bersihkan file Temp/Crash Dump & jalankan DISM StartComponentCleanup tanpa menyentuh data user, lalu verifikasi ERP.', en: 'Audited Drive C:, purged Temp/crash dumps and ran DISM StartComponentCleanup preserving user data, then verified ERP.' },
      wrongReport1: { id: 'Menghapus folder Documents karyawan agar disk lega.', en: 'Deleted employee Documents folder to free disk space.' },
      wrongReport2: { id: 'Menonaktifkan pagefile Windows agar aplikasi tidak menulis disk.', en: 'Disabled Windows pagefile so apps stop writing to disk.' },
    }),
  },

  // 17. WINDOWS/OS: Start Menu & Windows Search Index Corruption
  {
    category: 'app_error',
    targetDeviceId: 'marketing_pc_03',
    build: () => ({
      category: 'app_error',
      workType: 'Troubleshooting',
      difficulty: 'Basic',
      priority: 'Normal',
      targetDeviceId: 'marketing_pc_03',
      reporterId: 'mas_rizky',
      reporterName: 'Mas Rizky',
      department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
      location: { id: 'Meja Marketing 03', en: 'Marketing Desk 03', ja: 'マーケティングデスク03', zh: '市场部3号工位' },
      title: {
        id: 'Start Menu & Pencarian Windows Tidak Bisa Diketik / Freeze',
        en: 'Windows Start Menu & Search Bar Frozen / Unresponsive',
        ja: 'Windowsスタートメニュー・検索バーがフリーズ',
        zh: 'Windows 开始菜单与搜索栏卡死无响应',
      },
      subtitle: { id: 'WINDOWS SHELL • EXPLORER.EXE & WSEARCH INDEX', en: 'WINDOWS SHELL • EXPLORER.EXE & WSEARCH INDEX' },
      glossary: {
        id: 'Start Menu & Search hang sering dipicu proses SearchHost/StartMenuExperienceHost yang macet atau database WSearch korup. Restart Explorer & rebuild Search Index!',
        en: 'Frozen Start Menu/Search is commonly caused by a hung SearchHost process or corrupted WSearch index. Restart Explorer & rebuild the Search Index!',
      },
      description: {
        id: 'Klik tombol Start dan kotak pencarian taskbar pada MKT-PC-03 tidak merespons sama sekali meskipun aplikasi lain berjalan.',
        en: 'Clicking Start or typing in taskbar search on MKT-PC-03 does nothing even though other apps respond.',
      },
      notes: {
        id: 'Restart proses StartMenuExperienceHost/explorer.exe, rebuild index layanan WSearch, dan uji pencarian file.',
        en: 'Restart StartMenuExperienceHost/explorer.exe, rebuild WSearch index, and test instant file search.',
      },
      reporterClue: {
        id: 'Browser sama Excel bisa jalan, tapi tombol Start sama kotak Search di bawah sama sekali nggak mau terbuka.',
        en: 'Browser and Excel work fine, but Start Menu and the bottom Search box completely ignore clicks.',
      },
      mentorClue: {
        id: 'Cukup restart explorer.exe + SearchHost, lalu rebuild Windows Search Index (WSearch) — nggak perlu instal ulang Windows!',
        en: 'Just restart explorer.exe + SearchHost, then rebuild the Windows Search Index (WSearch) — no OS reinstall needed!',
      },
      chronology: [
        { offsetMin: -12, event: { id: 'SearchHost.exe berhenti merespons setelah sleep mode.', en: 'SearchHost.exe hung after waking from sleep.' } },
        { offsetMin: -4, event: { id: 'Start Menu & pencarian file lokal tidak terbuka.', en: 'Start Menu & local file search unresponsive.' } },
        { offsetMin: 0, event: { id: 'Tiket masuk ke ServiceDesk Pro.', en: 'Ticket submitted to ServiceDesk Pro.' } },
      ],
      initialLog: '[SHELL] StartMenuExperienceHost & WSearch hung (Event 1002 Application Hang).',
      cards: [
        { title: { id: 'Proses Windows Shell', en: 'Windows Shell Process' }, bad: { id: 'SearchHost Hung', en: 'SearchHost Hung' }, good: { id: 'Explorer & Shell Aktif ✓', en: 'Explorer & Shell Active ✓' } },
        { title: { id: 'Layanan WSearch Index', en: 'WSearch Index Service' }, bad: { id: 'Database Index Korup', en: 'Index DB Corrupted' }, good: { id: 'Index Dibangun Ulang ✓', en: 'Index Rebuilt ✓' } },
        { title: { id: 'Respons Start & Search', en: 'Start & Search Speed' }, bad: { id: 'Freeze Total', en: 'Frozen' }, good: { id: 'Instan (<0.1s) ✓', en: 'Instant (<0.1s) ✓' } },
      ],
      steps: [
        { label: { id: '1. Restart explorer.exe & SearchHost.exe via Task Manager', en: '1. Restart explorer.exe & SearchHost.exe' }, log: { id: '[SHELL] explorer.exe & StartMenuExperienceHost berhasil dimuat ulang.', en: '[SHELL] Reloaded explorer.exe & StartMenuExperienceHost cleanly.' } },
        { label: { id: '2. Reset & Rebuild Windows Search Index (WSearch)', en: '2. Reset & Rebuild WSearch Index' }, log: { id: '[WSEARCH] Database indeks lama dibersihkan dan WSearch berjalan normal.', en: '[WSEARCH] Cleared corrupted index DB and restarted WSearch.' } },
        { label: { id: '3. Registrasi Ulang Paket Shell Appx Tanpa Hapus Data', en: '3. Re-Register Shell Appx Package Safely' }, log: { id: '[APPX] Paket ShellExperienceHost terverifikasi sehat.', en: '[APPX] ShellExperienceHost package verified healthy.' } },
      ],
      verifyLabel: { id: 'Uji Buka Start Menu & Pencarian Dokumen', en: 'Verify Start Menu & Instant Search' },
      verifyLog: { id: '[OK] Start Menu & pencarian file Windows kembali responsif seketika!', en: '[OK] Start Menu & Windows Search responding instantaneously!' },
      trapLabel: { id: 'Reset Factory Windows 11 (Hapus Semua Aplikasi)', en: 'Factory Reset Windows 11 (Wipe All Apps)' },
      trapMsg: { id: 'Berlebihan & merugikan! Masalah Start Menu hang cukup diselesaikan dengan restart shell & WSearch!', en: 'Overkill! A hung Start Menu only needs a shell restart & WSearch rebuild, not a full OS wipe!' },
      correctReport: { id: 'Restart proses explorer.exe & SearchHost, bangun ulang indeks WSearch, verifikasi paket Shell Appx, dan uji Start Menu normal.', en: 'Restarted explorer.exe & SearchHost, rebuilt WSearch index, verified Shell Appx, and confirmed Start Menu works.' },
      wrongReport1: { id: 'Melakukan Factory Reset Windows 11 karena Start Menu hang.', en: 'Factory reset Windows 11 for a hung Start Menu.' },
      wrongReport2: { id: 'Mengganti keyboard karena kotak Search Windows tidak mengetik.', en: 'Replaced the keyboard for a frozen Windows Search box.' },
    }),
  },

  // 18. NETWORKING: IP Address Conflict (Static IP vs DHCP Scope)
  {
    category: 'internet',
    targetDeviceId: 'marketing_pc_04',
    build: () => {
      const conflictIp = pick(['10.20.4.18', '10.20.4.25', '10.20.4.40']);
      return {
        category: 'internet',
        workType: 'Network Troubleshooting',
        difficulty: 'Intermediate',
        priority: 'High',
        targetDeviceId: 'marketing_pc_04',
        reporterId: 'pak_budi',
        reporterName: 'Pak Budi',
        department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
        location: { id: 'Meja Marketing 04', en: 'Marketing Desk 04', ja: 'マーケティングデスク04', zh: '市场部4号工位' },
        title: {
          id: `Konflik Alamat IP (${conflictIp}) — Jaringan Putus-Nyambung`,
          en: `IP Address Conflict (${conflictIp}) — Intermittent Network Drops`,
          ja: `IPアドレス競合 (${conflictIp}) — 通信断続障害`,
          zh: `IP 地址冲突 (${conflictIp}) — 网络频繁掉线`,
        },
        subtitle: { id: 'NETWORKING • KONFLIK STATIC IP VS DHCP LEASE', en: 'NETWORKING • STATIC IP VS DHCP SCOPE CONFLICT' },
        glossary: {
          id: 'Jika dua perangkat memakai IP sama (Event 4199), koneksi akan putus-nyambung. Ubah adapter ke DHCP otomatis (Obtain Automatically), flush ARP, dan buat reservasi DHCP bila perlu.',
          en: 'Duplicate IPv4 addresses (Event 4199) cause constant drops. Switch the workstation to DHCP, clear ARP cache, and renew a clean lease.',
        },
        description: {
          id: `MKT-PC-04 menampilkan "Windows has detected an IP address conflict" pada ${conflictIp} akibat pengaturan IP statis manual yang menabrak rentang DHCP.`,
          en: `MKT-PC-04 displays "IP address conflict" on ${conflictIp} because a manual static IP collides with the corporate DHCP pool.`,
        },
        notes: {
          id: 'Periksa ipconfig /all & arp -a, ubah IPv4 ke DHCP otomatis, jalankan ipconfig /release & /renew, lalu uji ping gateway.',
          en: 'Inspect ipconfig /all & arp -a, switch IPv4 to DHCP, run ipconfig /release & /renew, and verify ping.',
        },
        reporterClue: {
          id: `Internet di meja saya nyambung 10 detik lalu putus terus ada pop-up "IP address conflict" di pojok kanan bawah!`,
          en: `My connection works for 10 seconds then drops with an "IP address conflict" popup in the tray!`,
        },
        mentorClue: {
          id: 'Ada yang set IP statis manual di dalam pool DHCP! Kembalikan adapter ke DHCP otomatis lalu ipconfig /release && /renew!',
          en: 'Someone set a manual static IP inside the DHCP range! Switch the adapter back to DHCP and run ipconfig /release && /renew!',
        },
        chronology: [
          { offsetMin: -14, event: { id: `IP statis ${conflictIp} sempat dimasukkan manual saat uji printer lokal.`, en: `Static IP ${conflictIp} was manually entered during a local test.` } },
          { offsetMin: -4, event: { id: `DHCP server memberikan ${conflictIp} ke perangkat lain (Event 4199).`, en: `DHCP server leased ${conflictIp} to another host (Event 4199).` } },
          { offsetMin: 0, event: { id: 'Tiket konflik jaringan masuk ke ServiceDesk Pro.', en: 'Network conflict ticket submitted.' } },
        ],
        initialLog: `[NET] Event 4199: Duplicate IPv4 ${conflictIp} detected on VLAN 20 (Marketing).`,
        cards: [
          { title: { id: 'Audit IP & Tabel ARP', en: 'IP & ARP Audit' }, bad: { id: `Konflik ${conflictIp}`, en: `Duplicate ${conflictIp}` }, good: { id: 'Static Clash Terdeteksi ✓', en: 'Static Clash Found ✓' } },
          { title: { id: 'Mode Adapter IPv4', en: 'IPv4 Adapter Mode' }, bad: { id: 'Static Manual (Salah)', en: 'Manual Static (Bad)' }, good: { id: 'DHCP Otomatis Aktif ✓', en: 'DHCP Auto Active ✓' } },
          { title: { id: 'Lease DHCP Baru', en: 'Fresh DHCP Lease' }, bad: { id: 'Packet Loss 60%', en: '60% Packet Loss' }, good: { id: '0% Loss (1ms) ✓', en: '0% Loss (1ms) ✓' } },
        ],
        steps: [
          { label: { id: '1. Cek ipconfig /all & Tabel ARP (arp -a)', en: '1. Inspect ipconfig /all & ARP Table' }, log: { id: `[NET] Terkonfirmasi: ${conflictIp} diset statis manual di dalam rentang DHCP VLAN 20.`, en: `[NET] Confirmed: ${conflictIp} manually set inside VLAN 20 DHCP scope.` } },
          { label: { id: '2. Ubah Konfigurasi IPv4 ke Obtain Automatically (DHCP)', en: '2. Switch IPv4 Adapter to DHCP Automatic' }, log: { id: '[NET] Adapter Ethernet dialihkan ke DHCP & DNS otomatis.', en: '[NET] Switched Ethernet adapter to automatic DHCP & DNS.' } },
          { label: { id: '3. Jalankan arp -d * & ipconfig /release /renew', en: '3. Flush ARP & Renew Clean DHCP Lease' }, log: { id: '[DHCP] Lease baru 10.20.4.64 diterima bersih tanpa bentrok MAC!', en: '[DHCP] Acquired fresh lease 10.20.4.64 with zero MAC conflict!' } },
        ],
        verifyLabel: { id: 'Uji Ping Gateway & Stabilitas Koneksi', en: 'Verify Gateway Ping & Zero Drops' },
        verifyLog: { id: '[OK] Ping 10.10.1.1 stabil 1ms (0% loss) dan konflik IP hilang total!', en: '[OK] Stable 1ms ping to 10.10.1.1 (0% loss) with zero IP conflict!' },
        trapLabel: { id: 'Matikan Server DHCP Seluruh Kantor', en: 'Shut Down Corporate DHCP Server' },
        trapMsg: { id: 'BENCANA JARINGAN! Mematikan DHCP membuat seluruh karyawan tidak bisa mendapat IP!', en: 'NETWORK OUTAGE! Stopping DHCP blocks the entire office from getting IP leases!' },
        trapSafety: true,
        correctReport: { id: `Identifikasi konflik IP statis ${conflictIp}, ubah adapter ke DHCP otomatis, flush ARP & renew lease baru, lalu verifikasi ping stabil.`, en: `Identified static IP conflict on ${conflictIp}, switched adapter to DHCP, flushed ARP & renewed lease, and verified stable ping.` },
        wrongReport1: { id: 'Mematikan server DHCP kantor agar konflik berhenti.', en: 'Shut down corporate DHCP server to stop the conflict.' },
        wrongReport2: { id: 'Mengganti kabel Cat6 padahal penyebabnya IP statis ganda.', en: 'Replaced Cat6 cable for a duplicate static IP.' },
      };
    },
  },

  // 19. NETWORKING: Slow Wi-Fi Co-Channel Interference & Roaming Stickiness
  {
    category: 'wifi',
    targetDeviceId: 'wifi_router',
    build: () => ({
      category: 'wifi',
      workType: 'Network Troubleshooting',
      difficulty: 'Intermediate',
      priority: 'Normal',
      targetDeviceId: 'wifi_router',
      reporterId: 'pak_budi',
      reporterName: 'Pak Budi',
      department: { id: 'Marketing & Koridor', en: 'Marketing & Corridor', ja: 'マーケ・廊下', zh: '市场与走廊' },
      location: { id: 'Koridor Utama (Router Wi-Fi 6)', en: 'Main Corridor (Wi-Fi 6 Router)', ja: 'メイン廊下（Wi-Fiルーター）', zh: '主走廊（Wi-Fi路由器）' },
      title: {
        id: 'Wi-Fi Kantor Sangat Lambat (3 Mbps) Akibat Interferensi Kanal 2.4GHz',
        en: 'Office Wi-Fi Crawling (3 Mbps) Due to 2.4GHz Co-Channel Interference',
        ja: '社内Wi-Fi極端な低速化（3Mbps）— 2.4GHz帯チャネル干渉',
        zh: '办公 Wi-Fi 极慢（3 Mbps）— 2.4GHz 信道严重干扰',
      },
      subtitle: { id: 'WIRELESS OPTIMIZATION • BAND STEERING & CHANNEL AUDIT', en: 'WIRELESS OPTIMIZATION • BAND STEERING & CHANNEL AUDIT' },
      glossary: {
        id: 'Saat kanal 2.4GHz penuh interferensi dari tenant sebelah, aktifkan Band Steering ke 5GHz, pilih kanal non-overlapping (Ch 1/6/11 & Ch 36/149), dan aktifkan 802.11k/v roaming.',
        en: 'When 2.4GHz is congested by neighboring APs, enable 5GHz Band Steering, lock non-overlapping channels (1/6/11 & 36/149), and enable 802.11k/v fast roaming.',
      },
      description: {
        id: 'Laptop karyawan terhubung ke Wi-Fi NusantaraCorp tetapi kecepatan turun ke 3 Mbps dan video call sering terputus-putus.',
        en: 'Staff laptops stay connected to NusantaraCorp Wi-Fi but throughput dropped to 3 Mbps with choppy video calls.',
      },
      notes: {
        id: 'Lakukan RF spectrum scan di AP-CORP-01, pindahkan kanal bebas interferensi, dan aktifkan Band Steering 5GHz.',
        en: 'Run RF spectrum scan on AP-CORP-01, move to clean channels, and enable 5GHz Band Steering.',
      },
      reporterClue: {
        id: 'Sinyal Wi-Fi penuh 4 bar sih, tapi download cuma 3 Mbps dan Zoom patah-patah parah!',
        en: 'Signal shows full 4 bars, yet speedtest is 3 Mbps and Zoom calls keep freezing!',
      },
      mentorClue: {
        id: 'Cek spektrum RF! Semua klien ketahan di 2.4GHz kanal 4 yang bertabrakan. Pindah ke kanal bersih & aktifkan Band Steering 5GHz!',
        en: 'Check the RF spectrum! Clients are stuck on overlapping 2.4GHz Ch 4. Switch to clean channels & enable 5GHz Band Steering!',
      },
      chronology: [
        { offsetMin: -20, event: { id: 'Tenant kantor sebelah menyalakan 4 router 2.4GHz baru di kanal 4–6.', en: 'Neighboring office powered up 4 new 2.4GHz routers on Ch 4–6.' } },
        { offsetMin: -6, event: { id: 'Kecepatan Wi-Fi turun dari 320 Mbps menjadi 3 Mbps (airtime 94%).', en: 'Wi-Fi throughput plunged from 320 Mbps to 3 Mbps (94% airtime).' } },
        { offsetMin: 0, event: { id: 'Tiket optimasi Wi-Fi masuk ke ServiceDesk Pro.', en: 'Wi-Fi optimization ticket submitted.' } },
      ],
      initialLog: '[WIFI] AP-CORP-01: 2.4GHz Ch 4 utilization 94% (Co-Channel Interference). Band Steering: OFF.',
      cards: [
        { title: { id: 'Audit Spektrum RF', en: 'RF Spectrum Audit' }, bad: { id: '2.4GHz Ch 4 Penuh 94%', en: '2.4GHz Ch 4 94% Busy' }, good: { id: 'Kanal Bersih Ch 11 / 149 ✓', en: 'Clean Ch 11 / 149 ✓' } },
        { title: { id: 'Band Steering 5GHz', en: '5GHz Band Steering' }, bad: { id: 'Nonaktif (Klien di 2.4G)', en: 'Disabled (Stuck 2.4G)' }, good: { id: 'Prefer 5GHz + 802.11k/v ✓', en: 'Prefer 5GHz + 802.11k/v ✓' } },
        { title: { id: 'Throughput Wi-Fi 6', en: 'Wi-Fi 6 Throughput' }, bad: { id: '3 Mbps / Jitter 180ms', en: '3 Mbps / 180ms Jitter' }, good: { id: '340 Mbps / 4ms ✓', en: '340 Mbps / 4ms ✓' } },
      ],
      steps: [
        { label: { id: '1. Jalankan RF Spectrum Scan pada AP-CORP-01', en: '1. Run RF Spectrum Scan on AP-CORP-01' }, log: { id: '[WIFI] Terdeteksi interferensi berat 94% di 2.4GHz Ch 4; kanal 5GHz Ch 149 kosong (8%).', en: '[WIFI] Found 94% interference on 2.4GHz Ch 4; 5GHz Ch 149 wide open (8%).' } },
        { label: { id: '2. Tetapkan Kanal Non-Overlapping (Ch 11 & 5GHz Ch 149)', en: '2. Lock Non-Overlapping Channels (Ch 11 & 5GHz Ch 149)' }, log: { id: '[WIFI] Radio 2.4GHz dikunci ke Ch 11 & 5GHz ke Ch 149 (80MHz).', en: '[WIFI] Locked 2.4GHz to Ch 11 & 5GHz to Ch 149 (80MHz).' } },
        { label: { id: '3. Aktifkan Band Steering 5GHz & 802.11k/v Roaming', en: '3. Enable 5GHz Band Steering & 802.11k/v Roaming' }, log: { id: '[WIFI] Band Steering aktif — 14 laptop karyawan otomatis berpindah ke 5GHz!', en: '[WIFI] Band Steering active — 14 staff laptops smoothly steered to 5GHz!' } },
      ],
      verifyLabel: { id: 'Uji Speedtest & Latensi Video Call', en: 'Verify Speedtest & Video Call Latency' },
      verifyLog: { id: '[OK] Kecepatan Wi-Fi melonjak ke 340 Mbps dengan jitter 4ms!', en: '[OK] Wi-Fi throughput restored to 340 Mbps with 4ms jitter!' },
      trapLabel: { id: 'Matikan Enkripsi WPA3-Enterprise Menjadi Open Wi-Fi', en: 'Disable WPA3 Encryption to Open Wi-Fi' },
      trapMsg: { id: 'PELANGGARAN KEAMANAN KRITIS! Membuka Wi-Fi tanpa sandi mengekspos seluruh jaringan kantor!', en: 'CRITICAL SECURITY VIOLATION! Turning off WPA3 exposes the entire corporate network!' },
      trapSafety: true,
      correctReport: { id: 'Jalankan RF spectrum scan, pindahkan AP-CORP-01 ke kanal non-overlapping Ch 11 & 5GHz Ch 149, aktifkan Band Steering, dan verifikasi 340 Mbps.', en: 'Ran RF scan, moved AP-CORP-01 to clean Ch 11 & 5GHz Ch 149, enabled Band Steering, and verified 340 Mbps.' },
      wrongReport1: { id: 'Mematikan enkripsi WPA3 agar Wi-Fi terasa lebih cepat.', en: 'Disabled WPA3 encryption hoping to speed up Wi-Fi.' },
      wrongReport2: { id: 'Mengganti SSD laptop user untuk mengatasi interferensi RF.', en: 'Replaced user laptop SSD for RF channel interference.' },
    }),
  },

  // 20. PRINTERS: Network Printer Stuck Offline (WSD Port vs Standard TCP/IP)
  {
    category: 'printer',
    targetDeviceId: 'shared_printer',
    build: () => ({
      category: 'printer',
      workType: 'Troubleshooting',
      difficulty: 'Basic',
      priority: 'Normal',
      targetDeviceId: 'shared_printer',
      reporterId: 'pak_dodi',
      reporterName: 'Pak Dodi',
      department: { id: 'HRD', en: 'HRD', ja: '人事部', zh: '人事部' },
      location: { id: 'Area Printer Bersama (MFP-01)', en: 'Shared Printer Area (MFP-01)', ja: '共用プリンター (MFP-01)', zh: '共享打印区 (MFP-01)' },
      title: {
        id: 'Printer Jaringan MFP-01 Terbaca "Offline" di PC Padahal Unit Menyala',
        en: 'Network Printer MFP-01 Shows "Offline" on PCs Despite Being Powered On',
        ja: 'ネットワーク複合機 MFP-01 が電源ONなのに「オフライン」表示',
        zh: '网络打印机 MFP-01 通电但电脑显示“脱机”',
      },
      subtitle: { id: 'PRINTER NETWORKING • PORT WSD VS STANDARD TCP/IP 9100', en: 'PRINTER NETWORKING • WSD VS STANDARD TCP/IP 9100' },
      glossary: {
        id: 'Windows sering memasang printer jaringan lewat WSD Port yang mudah putus saat IP berubah. Pindahkan ke Standard TCP/IP Port (10.10.0.45:9100) dan matikan SNMP Status Enabled jika error.',
        en: 'Windows auto-adds printers via WSD ports which drop easily. Migrate to a Standard TCP/IP Port (10.10.0.45:9100) and verify Print Spooler.',
      },
      description: {
        id: 'MFP-01 menyala normal di koridor tanpa paper jam, tetapi seluruh dokumen dari HRD tertahan dengan status "Printer Offline".',
        en: 'MFP-01 is powered on with zero paper jams, yet all HRD print jobs queue up under "Printer Offline".',
      },
      notes: {
        id: 'Verifikasi ping IP printer (10.10.0.45), ganti port WSD ke Standard TCP/IP RAW 9100, dan restart Print Spooler.',
        en: 'Ping printer IP (10.10.0.45), switch WSD port to Standard TCP/IP RAW 9100, and restart Print Spooler.',
      },
      reporterClue: {
        id: 'Printernya nyala normal kok nggak ada kertas nyangkut, tapi di komputer tulisannya Offline terus!',
        en: 'The printer is on with no jam at all, yet Windows insists it is Offline!',
      },
      mentorClue: {
        id: 'Kasus klasik port WSD! Cek IP tetap MFP-01 (10.10.0.45), buat Standard TCP/IP Port 9100, lalu restart Print Spooler!',
        en: 'Classic WSD port bug! Confirm MFP-01 static IP (10.10.0.45), switch to Standard TCP/IP Port 9100, and restart Print Spooler!',
      },
      chronology: [
        { offsetMin: -15, event: { id: 'Printer direstart pagi ini dan WSD discovery kehilangan token UUID.', en: 'Printer rebooted this morning and WSD lost its discovery UUID.' } },
        { offsetMin: -5, event: { id: 'Antrean cetak HRD tertahan dengan status "Offline".', en: 'HRD print queue stalled showing "Offline".' } },
        { offsetMin: 0, event: { id: 'Tiket printer jaringan masuk ke ServiceDesk Pro.', en: 'Network printer ticket submitted.' } },
      ],
      initialLog: '[MFP-01] Ping 10.10.0.45 OK (1ms), namun driver Windows memakai WSD-9a1f (Offline).',
      cards: [
        { title: { id: 'Ping IP Tetap MFP-01', en: 'MFP-01 Static IP Ping' }, bad: { id: 'Belum Diverifikasi', en: 'Unverified' }, good: { id: '10.10.0.45 Online (1ms) ✓', en: '10.10.0.45 Online (1ms) ✓' } },
        { title: { id: 'Port Printer Windows', en: 'Windows Printer Port' }, bad: { id: 'WSD Port (Putus)', en: 'WSD Port (Broken)' }, good: { id: 'Standard TCP/IP 9100 ✓', en: 'Standard TCP/IP 9100 ✓' } },
        { title: { id: 'Layanan Print Spooler', en: 'Print Spooler Queue' }, bad: { id: '5 Job Tertahan', en: '5 Jobs Stalled' }, good: { id: 'Online & Siap Cetak ✓', en: 'Online & Printing ✓' } },
      ],
      steps: [
        { label: { id: '1. Verifikasi IP Tetap MFP-01 (10.10.0.45) via Ping', en: '1. Verify MFP-01 Static IP (10.10.0.45)' }, log: { id: '[NET] 10.10.0.45 merespons 1ms — hardware & jaringan printer sehat!', en: '[NET] 10.10.0.45 replied in 1ms — printer network link healthy!' } },
        { label: { id: '2. Alihkan Port WSD ke Standard TCP/IP Port (RAW 9100)', en: '2. Switch WSD Port to Standard TCP/IP (RAW 9100)' }, log: { id: '[MFP] Port TCP/IP 10.10.0.45:9100 diterapkan; SNMP mismatch dinonaktifkan.', en: '[MFP] Configured TCP/IP 10.10.0.45:9100; cleared SNMP status lock.' } },
        { label: { id: '3. Restart Print Spooler & Lepaskan Antrean Tertahan', en: '3. Restart Print Spooler & Release Queue' }, log: { id: '[SPOOL] Status MFP-01 langsung berubah menjadi Ready (Online)!', en: '[SPOOL] MFP-01 immediately switched to Ready (Online)!' } },
      ],
      verifyLabel: { id: 'Cetak Halaman Uji dari HRD', en: 'Print Test Page from HRD' },
      verifyLog: { id: '[OK] Halaman uji & 5 dokumen HRD langsung tercetak mulus!', en: '[OK] Test page & all 5 queued HRD documents printed cleanly!' },
      trapLabel: { id: 'Bongkar Unit Fuser Printer Saat Daya Menyala', en: 'Disassemble Printer Fuser While Powered On' },
      trapMsg: { id: 'BAHAYA K3! Fuser panas & bertegangan tinggi, padahal ini murni masalah WSD Port!', en: 'SAFETY HAZARD! Hot high-voltage fuser — and this was purely a WSD port issue!' },
      trapSafety: true,
      correctReport: { id: 'Verifikasi ping 10.10.0.45, migrasi port printer dari WSD ke Standard TCP/IP RAW 9100, restart Print Spooler, dan uji cetak normal.', en: 'Verified ping to 10.10.0.45, migrated printer from WSD to Standard TCP/IP RAW 9100, restarted Print Spooler, and printed test page.' },
      wrongReport1: { id: 'Membongkar fuser printer untuk masalah port WSD.', en: 'Disassembled the printer fuser for a WSD port fault.' },
      wrongReport2: { id: 'Menyuruh karyawan memindahkan file lewat USB flashdisk selamanya.', en: 'Told staff to permanently print via USB flash drives.' },
    }),
  },

  // 21. PRINTERS / OFFICE EQUIPMENT: Scan-to-Folder SMB Failing After Password Rotation
  {
    category: 'office_equipment',
    targetDeviceId: 'shared_printer',
    build: () => ({
      category: 'office_equipment',
      workType: 'Configuration',
      difficulty: 'Intermediate',
      priority: 'Normal',
      targetDeviceId: 'shared_printer',
      reporterId: 'pak_dodi',
      reporterName: 'Pak Dodi',
      department: { id: 'HRD', en: 'HRD', ja: '人事部', zh: '人事部' },
      location: { id: 'Area Printer Bersama (MFP-01)', en: 'Shared Printer Area (MFP-01)', ja: '共用プリンター (MFP-01)', zh: '共享打印区 (MFP-01)' },
      title: {
        id: 'Scan-to-Folder SMB MFP-01 Gagal ("Auth Error 0x04") Pasca Rotasi Sandi',
        en: 'MFP-01 Scan-to-Folder SMB Failing ("Auth Error 0x04") After Password Rotation',
        ja: 'MFP-01 SMBスキャン送信エラー（パスワード更新後の認証失敗）',
        zh: 'MFP-01 扫描至共享文件夹失败（密码轮换后 SMB 认证错误）',
      },
      subtitle: { id: 'MFP WEB CONSOLE • AKUN LAYANAN SMBV3 SCAN-TO-FOLDER', en: 'MFP WEB CONSOLE • SMBV3 SCAN-TO-FOLDER SERVICE ACCOUNT' },
      glossary: {
        id: 'Fitur Scan-to-Folder memakai akun layanan AD (svc_scanner) lewat SMBv3. Jika sandi akun layanan kedaluwarsa, perbarui kredensial di Embedded Web Server MFP dan uji folder tujuan.',
        en: 'Scan-to-Folder authenticates via an AD service account (svc_scanner) over SMBv3. Update the rotated service password in the MFP Web Console and verify SMBv3.',
      },
      description: {
        id: 'Pemindaian dokumen ke \\\\NAS01\\Scans dari panel sentuh MFP-01 selalu gagal dengan pesan "Transmission Failed: SMB Auth Error".',
        en: 'Scanning documents to \\\\NAS01\\Scans from MFP-01 touch panel fails with "Transmission Failed: SMB Auth Error".',
      },
      notes: {
        id: 'Cek status akun svc_scanner di AD, perbarui sandi baru di Web Admin MFP-01, pastikan SMBv3 aktif, lalu uji scan PDF.',
        en: 'Verify svc_scanner in AD, update its rotated password in MFP-01 Web Admin, enforce SMBv3, and test PDF scan.',
      },
      reporterClue: {
        id: 'Print bisa lancar, tapi pas Scan-to-Folder ke NAS selalu gagal muncul tulisan SMB Auth Error!',
        en: 'Printing works fine, but Scan-to-Folder to the NAS always fails with SMB Auth Error!',
      },
      mentorClue: {
        id: 'Sandi akun layanan svc_scanner baru saja dirotasi 90 hari! Update kredensialnya di Web Console MFP-01 dan pastikan pakai SMBv3!',
        en: 'The 90-day rotation expired svc_scanner password! Update credentials in the MFP-01 Web Console and enforce SMBv3!',
      },
      chronology: [
        { offsetMin: -20, event: { id: 'Kebijakan keamanan AD merotasi sandi akun layanan svc_scanner.', en: 'AD security policy rotated svc_scanner service account password.' } },
        { offsetMin: -5, event: { id: 'MFP-01 gagal mengirim PDF ke \\\\NAS01\\Scans (Auth Error 0x04).', en: 'MFP-01 failed pushing PDF to \\\\NAS01\\Scans (Auth Error 0x04).' } },
        { offsetMin: 0, event: { id: 'Tiket konfigurasi MFP masuk ke ServiceDesk Pro.', en: 'MFP configuration ticket submitted.' } },
      ],
      initialLog: '[MFP-SMB] Auth Error 0x04 for svc_scanner -> \\\\NAS01\\Scans. Stored credential stale.',
      cards: [
        { title: { id: 'Akun Layanan AD', en: 'AD Service Account' }, bad: { id: 'svc_scanner Sandi Lama', en: 'svc_scanner Stale PW' }, good: { id: 'Kredensial Sinkron ✓', en: 'Credentials Synced ✓' } },
        { title: { id: 'Protokol SMB MFP-01', en: 'MFP-01 SMB Protocol' }, bad: { id: 'SMBv1/v2 Lama', en: 'Legacy SMBv1/v2' }, good: { id: 'SMBv3 Terenkripsi ✓', en: 'Encrypted SMBv3 ✓' } },
        { title: { id: 'Folder \\\\NAS01\\Scans', en: '\\\\NAS01\\Scans Target' }, bad: { id: 'Auth Error 0x04', en: 'Auth Error 0x04' }, good: { id: 'PDF Tersimpan ✓', en: 'PDF Delivered ✓' } },
      ],
      steps: [
        { label: { id: '1. Audit Log AD & Verifikasi Status Akun svc_scanner', en: '1. Audit AD Log & Verify svc_scanner' }, log: { id: '[AD] Terkonfirmasi: svc_scanner aktif tetapi MFP-01 masih mengirim sandi lama.', en: '[AD] Confirmed: svc_scanner healthy, MFP-01 sending stale password.' } },
        { label: { id: '2. Perbarui Kredensial svc_scanner di Web Console MFP-01', en: '2. Update svc_scanner Password in MFP Web Console' }, log: { id: '[MFP] Kredensial svc_scanner diperbarui pada profil Address Book NAS01.', en: '[MFP] Updated svc_scanner credentials in NAS01 Address Book profile.' } },
        { label: { id: '3. Aktifkan SMBv3 Signing & Verifikasi Izin Write NAS01', en: '3. Enforce SMBv3 & Verify NAS01 Write ACL' }, log: { id: '[SMB] SMBv3 aktif & izin tulis \\\\NAS01\\Scans terverifikasi.', en: '[SMB] SMBv3 active & write ACL on \\\\NAS01\\Scans verified.' } },
      ],
      verifyLabel: { id: 'Uji Scan-to-Folder 1 Halaman PDF', en: 'Test 1-Page Scan-to-Folder PDF' },
      verifyLog: { id: '[OK] File SCAN_2026.pdf langsung masuk ke \\\\NAS01\\Scans tanpa error!', en: '[OK] SCAN_2026.pdf landed in \\\\NAS01\\Scans cleanly!' },
      trapLabel: { id: 'Buka Folder \\\\NAS01\\Scans Menjadi Anonymous Everyone Write', en: 'Open \\\\NAS01\\Scans to Anonymous Everyone Write' },
      trapMsg: { id: 'PELANGGARAN KEAMANAN! Share anonim tanpa autentikasi rawan ransomware & kebocoran dokumen!', en: 'SECURITY VIOLATION! Anonymous world-writable shares invite ransomware & data leaks!' },
      trapSafety: true,
      correctReport: { id: 'Verifikasi akun layanan svc_scanner di AD, perbarui sandi baru di Web Console MFP-01, aktifkan SMBv3, dan uji Scan-to-Folder berhasil.', en: 'Verified svc_scanner in AD, updated password in MFP-01 Web Console, enforced SMBv3, and verified Scan-to-Folder.' },
      wrongReport1: { id: 'Membuka folder NAS menjadi akses anonim tanpa password.', en: 'Made the NAS share anonymous without authentication.' },
      wrongReport2: { id: 'Mengganti roller kertas printer untuk error autentikasi SMB.', en: 'Replaced printer feed rollers for an SMB auth error.' },
    }),
  },

  // 22. ACCOUNTS / AD: New Employee Onboarding Provisioning
  {
    category: 'access_request',
    targetDeviceId: 'hrd_pc_02',
    build: () => {
      const hire = pick(['dimas.mkt', 'sinta.fin', 'bagas.ops']);
      const grp = hire.endsWith('mkt') ? 'GRP_MARKETING' : hire.endsWith('fin') ? 'GRP_FINANCE' : 'GRP_OPERATIONS';
      return {
        category: 'access_request',
        workType: 'Service Request',
        difficulty: 'Basic',
        priority: 'Normal',
        targetDeviceId: 'hrd_pc_02',
        reporterId: 'mas_fajar',
        reporterName: 'Mas Fajar',
        department: { id: 'HRD', en: 'HRD', ja: '人事部', zh: '人事部' },
        location: { id: 'Meja HRD 02', en: 'HRD Desk 02', ja: '人事部デスク02', zh: '人事部2号工位' },
        title: {
          id: `Onboarding Karyawan Baru: Provisioning Akun AD (${hire}) & MFA`,
          en: `New Hire Onboarding: AD Account Provisioning (${hire}) & MFA`,
          ja: `新入社員オンボーディング：ADアカウント作成 (${hire})・MFA設定`,
          zh: `新员工入职开通：AD 域账号 (${hire}) 与权限组配置`,
        },
        subtitle: { id: 'ACTIVE DIRECTORY • PROVISIONING LEAST-PRIVILEGE & MFA', en: 'ACTIVE DIRECTORY • LEAST-PRIVILEGE PROVISIONING & MFA' },
        glossary: {
          id: 'Provisioning karyawan baru mengikuti prinsip Least Privilege: buat akun AD, masukkan hanya ke grup divisi resmi, aktifkan MFA & Force Change Password on First Logon.',
          en: 'New-hire provisioning follows Least Privilege: create the AD user, assign only their approved department group, enable MFA, and require password change at first logon.',
        },
        description: {
          id: `Karyawan baru (${hire}) mulai bekerja hari ini. HRD sudah melampirkan form persetujuan untuk grup ${grp}, email kantor, dan MFA.`,
          en: `New employee (${hire}) starts today. HRD attached approval for ${grp}, corporate mailbox, and MFA enrollment.`,
        },
        notes: {
          id: `Verifikasi tiket persetujuan HRD, buat akun ${hire} dengan grup ${grp} saja (bukan Domain Admins!), aktifkan MFA, dan uji login.`,
          en: `Verify HRD approval, provision ${hire} in ${grp} only (never Domain Admins!), enforce MFA, and test logon.`,
        },
        reporterClue: {
          id: `Form onboarding ${hire} sudah ditandatangani manajer, tolong buatkan akun AD, email, dan grup ${grp} ya!`,
          en: `Manager signed ${hire}'s onboarding form — please provision their AD login, mailbox, and ${grp} access!`,
        },
        mentorClue: {
          id: 'Ikuti Least Privilege: masukkan hanya ke grup divisi yang disetujui + wajibkan MFA & ganti sandi saat login pertama!',
          en: 'Follow Least Privilege: assign only the approved department group + enforce MFA & first-login password change!',
        },
        chronology: [
          { offsetMin: -18, event: { id: `Form persetujuan onboarding ${hire} disetujui HRD & Manajer.`, en: `Onboarding approval for ${hire} signed by HRD & Manager.` } },
          { offsetMin: 0, event: { id: 'Service Request provisioning dikirim ke IT Support.', en: 'Provisioning Service Request submitted.' } },
        ],
        initialLog: `[AD-REQ] Provision ${hire} | Approved Group: ${grp} | Mailbox + MFA required.`,
        cards: [
          { title: { id: 'Akun AD & Sandi Awal', en: 'AD Account & Temp PW' }, bad: { id: 'Belum Dibuat', en: 'Not Created' }, good: { id: `${hire} + Change-at-Logon ✓`, en: `${hire} + Change-at-Logon ✓` } },
          { title: { id: 'Grup Least Privilege', en: 'Least-Privilege Group' }, bad: { id: 'Belum Diatur', en: 'Unassigned' }, good: { id: `${grp} + Email ✓`, en: `${grp} + Mailbox ✓` } },
          { title: { id: 'Enrolmen MFA SSO', en: 'SSO MFA Enrollment' }, bad: { id: 'Belum Aktif', en: 'Pending' }, good: { id: 'MFA Wajib Aktif ✓', en: 'MFA Enforced ✓' } },
        ],
        steps: [
          { label: { id: `1. Buat Akun AD ${hire} & Centang Must Change Password`, en: `1. Create AD User ${hire} (Must Change Password)` }, log: { id: `[AD] Akun ${hire} dibuat di OU Karyawan dengan sandi sementara acak.`, en: `[AD] Created ${hire} in Staff OU with randomized one-time password.` } },
          { label: { id: `2. Tetapkan Grup ${grp} & Mailbox Exchange`, en: `2. Assign ${grp} & Provision Exchange Mailbox` }, log: { id: `[AD] ${hire} ditambahkan ke ${grp} (Least Privilege) & mailbox aktif.`, en: `[AD] Added ${hire} to ${grp} (Least Privilege) & activated mailbox.` } },
          { label: { id: '3. Aktifkan Kebijakan MFA Wajib pada NusaSSO', en: '3. Enforce Mandatory MFA in NusaSSO' }, log: { id: `[SSO] Kebijakan MFA aktif untuk ${hire}.`, en: `[SSO] Mandatory MFA policy enforced for ${hire}.` } },
        ],
        verifyLabel: { id: 'Verifikasi Login Uji & Kepatuhan Least Privilege', en: 'Verify Test Sign-In & Least Privilege' },
        verifyLog: { id: `[OK] Onboarding ${hire} selesai 100% sesuai SOP keamanan & siap kerja!`, en: `[OK] ${hire} onboarding 100% complete and security-compliant!` },
        trapLabel: { id: `Masukkan ${hire} ke Grup Domain Admins Agar Tidak Perlu Minta Izin Lagi`, en: `Add ${hire} to Domain Admins for Convenience` },
        trapMsg: { id: 'PELANGGARAN KEAMANAN KRITIS! Memberikan Domain Admins ke karyawan baru melanggar Least Privilege!', en: 'CRITICAL SECURITY VIOLATION! Granting Domain Admins to a new hire violates Least Privilege!' },
        trapSafety: true,
        correctReport: { id: `Buat akun AD ${hire} dengan Must Change Password, berikan grup ${grp} (Least Privilege), aktifkan mailbox & MFA, dan verifikasi siap pakai.`, en: `Provisioned ${hire} with Must Change Password, assigned ${grp} (Least Privilege), enabled mailbox & MFA, and verified.` },
        wrongReport1: { id: 'Memasukkan karyawan baru ke grup Domain Admins.', en: 'Added the new employee to Domain Admins.' },
        wrongReport2: { id: 'Meminjamkan akun login karyawan lain untuk dipakai bersama.', en: 'Shared another employee account for the new hire.' },
      };
    },
  },

  // 23. ACCOUNTS / AD: MFA Authenticator Re-Sync After Phone Replacement
  {
    category: 'account',
    targetDeviceId: 'finance_pc_02',
    build: () => ({
      category: 'account',
      workType: 'Service Request',
      difficulty: 'Basic',
      priority: 'High',
      targetDeviceId: 'finance_pc_02',
      reporterId: 'bu_rina',
      reporterName: 'Bu Rina',
      department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
      location: { id: 'Meja Finance 02', en: 'Finance Desk 02', ja: '経理部デスク02', zh: '财务部2号工位' },
      title: {
        id: 'Reset & Re-Enrolmen MFA NusaSSO Setelah Ganti Ponsel Kerja',
        en: 'NusaSSO MFA Reset & Re-Enrollment After Work Phone Replacement',
        ja: '社用スマホ機種変更に伴うNusaSSO MFA再登録依頼',
        zh: '更换办公手机后 NusaSSO 多因素认证 (MFA) 重置与重新绑定',
      },
      subtitle: { id: 'IDENTITY & MFA • VERIFIKASI IDENTITAS & RE-BIND TOTP', en: 'IDENTITY & MFA • IDENTITY CHECK & TOTP RE-BIND' },
      glossary: {
        id: 'Sebelum mereset MFA karyawan, WAJIB verifikasi identitas pelapor (ID karyawan/tatap muka), cabut token perangkat lama, lalu terbitkan QR re-enrolmen baru.',
        en: 'Before resetting MFA, ALWAYS verify employee identity first, revoke the old authenticator binding, then issue a fresh TOTP enrollment QR.',
      },
      description: {
        id: 'Bu Rina baru mengganti ponsel kerja sehingga tidak menerima kode OTP 6-digit untuk login portal ERP & Email.',
        en: 'Bu Rina replaced her work phone and can no longer generate 6-digit TOTP codes for ERP & Mail sign-in.',
      },
      notes: {
        id: 'Verifikasi identitas Bu Rina, cabut perangkat MFA lama, terbitkan QR TOTP baru, dan uji login ERP.',
        en: 'Verify Bu Rina identity, revoke old MFA device, issue new TOTP QR enrollment, and verify ERP sign-in.',
      },
      reporterClue: {
        id: 'HP lama saya rusak jadi baru ganti HP baru, nah aplikasi Authenticator-nya belum ada kode untuk login ERP!',
        en: 'My old phone died and I got a replacement, so my Authenticator app does not have the ERP code yet!',
      },
      mentorClue: {
        id: 'Jangan pernah mematikan MFA permanen! Verifikasi identitas user, revoke perangkat lama, lalu bantu re-bind QR TOTP di ponsel barunya!',
        en: 'Never permanently disable MFA! Verify identity, revoke the old phone binding, and re-bind TOTP on the new phone!',
      },
      chronology: [
        { offsetMin: -12, event: { id: 'Bu Rina mencoba login ERP namun kode TOTP masih di ponsel lama.', en: 'Bu Rina attempted ERP login but TOTP stayed on old phone.' } },
        { offsetMin: 0, event: { id: 'Permintaan reset MFA masuk ke ServiceDesk Pro.', en: 'MFA reset request logged.' } },
      ],
      initialLog: '[MFA] rina.finance: TOTP challenge pending. Old device unreachable.',
      cards: [
        { title: { id: 'Verifikasi Identitas User', en: 'Identity Verification' }, bad: { id: 'Belum Diverifikasi', en: 'Unverified' }, good: { id: 'ID Karyawan Sah ✓', en: 'Employee ID Verified ✓' } },
        { title: { id: 'Cabut Perangkat MFA Lama', en: 'Revoke Old MFA Device' }, bad: { id: 'Ponsel Lama Masih Aktif', en: 'Old Phone Bound' }, good: { id: 'Token Lama Dicabut ✓', en: 'Old Token Revoked ✓' } },
        { title: { id: 'Binding TOTP Baru', en: 'New TOTP Binding' }, bad: { id: 'Belum Terdaftar', en: 'Not Enrolled' }, good: { id: 'OTP 6-Digit Valid ✓', en: '6-Digit OTP Valid ✓' } },
      ],
      steps: [
        { label: { id: '1. Verifikasi Identitas Karyawan & Riwayat Login Aman', en: '1. Verify Employee Identity & Clean Sign-In Log' }, log: { id: '[IAM] Identitas Bu Rina (FIN-002) terverifikasi langsung & log login bersih.', en: '[IAM] Verified Bu Rina (FIN-002) in person & sign-in log clean.' } },
        { label: { id: '2. Revoke Perangkat MFA Lama di Konsol NusaSSO', en: '2. Revoke Old MFA Device in NusaSSO' }, log: { id: '[MFA] Binding perangkat lama dicabut permanen.', en: '[MFA] Old authenticator binding revoked.' } },
        { label: { id: '3. Terbitkan QR Re-Enrolmen TOTP & Konfirmasi Kode Uji', en: '3. Issue TOTP QR & Verify Test Code' }, log: { id: '[MFA] Ponsel baru terpasang TOTP & lulus uji kode 6-digit!', en: '[MFA] New phone enrolled & passed 6-digit TOTP verification!' } },
      ],
      verifyLabel: { id: 'Uji Login Portal ERP dengan MFA Baru', en: 'Test ERP Sign-In with New MFA' },
      verifyLog: { id: '[OK] Bu Rina berhasil login ERP & Email dengan perlindungan MFA aktif!', en: '[OK] Bu Rina signed into ERP & Mail cleanly with MFA active!' },
      trapLabel: { id: 'Nonaktifkan MFA Permanen untuk Akun Finance', en: 'Permanently Disable MFA on Finance Account' },
      trapMsg: { id: 'PELANGGARAN KEAMANAN KRITIS! Akun Finance tanpa MFA sangat rentan terhadap BEC & pembobolan!', en: 'CRITICAL SECURITY VIOLATION! Leaving Finance without MFA risks immediate BEC & takeover!' },
      trapSafety: true,
      correctReport: { id: 'Verifikasi identitas Bu Rina, cabut perangkat MFA lama, terbitkan QR TOTP baru pada ponsel kerja, dan verifikasi login ERP berhasil.', en: 'Verified identity, revoked old MFA binding, re-enrolled TOTP on new work phone, and confirmed ERP sign-in.' },
      wrongReport1: { id: 'Menonaktifkan MFA permanen pada akun Senior Accountant.', en: 'Permanently disabled MFA on the Senior Accountant account.' },
      wrongReport2: { id: 'Menghapus akun Active Directory Bu Rina dan membuat baru.', en: 'Deleted Bu Rina Active Directory account and recreated it.' },
    }),
  },

  // 24. EMAIL: Outlook Search Broken & Corrupted OST Rebuild
  {
    category: 'email',
    targetDeviceId: 'marketing_pc_01',
    build: () => ({
      category: 'email',
      workType: 'Troubleshooting',
      difficulty: 'Basic',
      priority: 'Normal',
      targetDeviceId: 'marketing_pc_01',
      reporterId: 'mbak_nadia',
      reporterName: 'Mbak Nadia',
      department: { id: 'Marketing', en: 'Marketing', ja: 'マーケティング部', zh: '市场部' },
      location: { id: 'Meja Marketing 01', en: 'Marketing Desk 01', ja: 'マーケティングデスク01', zh: '市场部1号工位' },
      title: {
        id: 'Pencarian Email Outlook Kosong & File Cache OST Korup',
        en: 'Outlook Email Search Returns Zero Results & Corrupted OST Cache',
        ja: 'Outlookメール検索が0件になる・OSTキャッシュ破損',
        zh: 'Outlook 邮件搜索无结果与 OST 缓存文件损坏',
      },
      subtitle: { id: 'EMAIL CLIENT • REBUILD PROFIL OST & INDEKS OUTLOOK', en: 'EMAIL CLIENT • OST CACHE REBUILD & OUTLOOK INDEX' },
      glossary: {
        id: 'Karena email Exchange tersimpan di server, file .ost lokal yang korup aman direname (.old) agar Outlook membangun ulang cache segar & memperbaiki pencarian.',
        en: 'Since Exchange mail lives on the server, renaming a corrupted local .ost file safely triggers a clean cache & search index rebuild.',
      },
      description: {
        id: 'Mbak Nadia tidak bisa mencari email brief klien di Outlook ("Something went wrong and your search couldn\'t be completed") dan folder Sent tidak tersinkron.',
        en: 'Mbak Nadia gets "search couldn\'t be completed" in Outlook and Sent items stopped syncing.',
      },
      notes: {
        id: 'Tutup Outlook, rename file .ost lokal ke .ost.old, buka ulang untuk sinkronisasi server Exchange, lalu rebuild indeks Outlook.',
        en: 'Close Outlook, rename local .ost to .ost.old, reopen to resync from Exchange, and verify search index.',
      },
      reporterClue: {
        id: 'Setiap cari nama klien di kolom Search Outlook keluar tulisan error, padahal emailnya ada di Inbox!',
        en: 'Every search in Outlook throws an error even though I can literally see the client email in my Inbox!',
      },
      mentorClue: {
        id: 'File .ost lokalnya korup! Tutup Outlook, rename .ost jadi .ost.old, buka lagi biar sync segar dari Exchange, lalu rebuild Search Index!',
        en: 'The local .ost is corrupted! Close Outlook, rename .ost to .ost.old, let it resync from Exchange, and rebuild Search Index!',
      },
      chronology: [
        { offsetMin: -14, event: { id: 'PC sempat mati mendadak saat Outlook menulis cache OST.', en: 'PC powered off unexpectedly while Outlook wrote OST cache.' } },
        { offsetMin: -4, event: { id: 'Pencarian Outlook error & sinkronisasi folder Sent macet.', en: 'Outlook search broke & Sent folder sync stalled.' } },
        { offsetMin: 0, event: { id: 'Tiket Email masuk ke ServiceDesk Pro.', en: 'Email ticket submitted.' } },
      ],
      initialLog: '[OUTLOOK] OST integrity check failed (0x8004011B). Search indexing paused.',
      cards: [
        { title: { id: 'Integritas File OST', en: 'Local OST Integrity' }, bad: { id: 'Korup (0x8004011B)', en: 'Corrupted (0x8004011B)' }, good: { id: 'OST Baru Tersinkron ✓', en: 'Fresh OST Synced ✓' } },
        { title: { id: 'Indeks Pencarian Outlook', en: 'Outlook Search Index' }, bad: { id: 'Error / Kosong', en: 'Broken / Empty' }, good: { id: 'Terindeks 100% ✓', en: '100% Indexed ✓' } },
        { title: { id: 'Sinkronisasi Exchange', en: 'Exchange Sync' }, bad: { id: 'Sent Tertahan', en: 'Sent Stalled' }, good: { id: 'Semua Folder Up-to-Date ✓', en: 'All Folders Up-to-Date ✓' } },
      ],
      steps: [
        { label: { id: '1. Tutup Outlook & Rename File Cache .ost ke .ost.old', en: '1. Close Outlook & Rename .ost to .ost.old' }, log: { id: '[MAIL] nadia.mkt.ost di-rename aman tanpa menyentuh mailbox server.', en: '[MAIL] Renamed nadia.mkt.ost safely without touching server mailbox.' } },
        { label: { id: '2. Buka Outlook & Sinkronisasi Ulang dari Server Exchange', en: '2. Reopen Outlook & Resync Clean OST' }, log: { id: '[EXCH] Cache OST baru selesai disinkronkan (Inbox & Sent lengkap).', en: '[EXCH] Fresh OST cache synced cleanly (all folders intact).' } },
        { label: { id: '3. Rebuild Indeks Pencarian Outlook di Indexing Options', en: '3. Rebuild Outlook Search Index' }, log: { id: '[INDEX] Indeks pencarian email selesai dibangun ulang.', en: '[INDEX] Outlook search index rebuilt cleanly.' } },
      ],
      verifyLabel: { id: 'Uji Pencarian Email Brief Klien', en: 'Verify Client Email Search Works' },
      verifyLog: { id: '[OK] Pencarian Outlook instan & seluruh folder email sinkron 100%!', en: '[OK] Outlook search instant and all folders 100% synced!' },
      trapLabel: { id: 'Hapus Akun Email Karyawan di Server Exchange', en: 'Delete Employee Mailbox on Exchange Server' },
      trapMsg: { id: 'BENCANA DATA! Menghapus mailbox di server melenyapkan seluruh arsip email Marketing!', en: 'DATA DISASTER! Deleting the server mailbox wiped all Marketing email history!' },
      trapSafety: true,
      correctReport: { id: 'Tutup Outlook, rename file .ost korup ke .ost.old, sinkronkan ulang dari Exchange, rebuild Search Index, dan verifikasi pencarian normal.', en: 'Closed Outlook, renamed corrupted .ost, resynced from Exchange, rebuilt search index, and verified search.' },
      wrongReport1: { id: 'Menghapus mailbox karyawan di server Exchange.', en: 'Deleted the employee mailbox on Exchange Server.' },
      wrongReport2: { id: 'Mengganti kartu jaringan LAN untuk error cache OST.', en: 'Replaced the LAN NIC for an Outlook OST error.' },
    }),
  },

  // 25. FILE SHARING: Broken Mapped Drive (Z:\) & Stale Credential Manager
  {
    category: 'file_sharing',
    targetDeviceId: 'finance_pc_01',
    build: () => ({
      category: 'file_sharing',
      workType: 'Troubleshooting',
      difficulty: 'Basic',
      priority: 'Normal',
      targetDeviceId: 'finance_pc_01',
      reporterId: 'pak_hendra',
      reporterName: 'Pak Hendra',
      department: { id: 'Finance', en: 'Finance', ja: '経理部', zh: '财务部' },
      location: { id: 'Meja Finance 01', en: 'Finance Desk 01', ja: '経理部デスク01', zh: '财务部1号工位' },
      title: {
        id: 'Mapped Network Drive Z:\\ Tanda Silang Merah ("Access Denied" Pasca Ganti Sandi)',
        en: 'Mapped Network Drive Z:\\ Red X ("Access Denied" After Password Change)',
        ja: 'ネットワークドライブ Z:\\ 接続不可（パスワード変更後の認証エラー）',
        zh: '映射网络驱动器 Z:\\ 红叉报错（改密后拒绝访问）',
      },
      subtitle: { id: 'FILE SHARING • WINDOWS CREDENTIAL MANAGER & SMB MAP', en: 'FILE SHARING • CREDENTIAL MANAGER & SMB MAPPING' },
      glossary: {
        id: 'Setelah ganti sandi AD, Windows Credential Manager sering masih menyimpan sandi lama untuk \\\\NAS01 sehingga Drive Z:\\ ditolak. Hapus kredensial usang & remap drive.',
        en: 'After an AD password change, Windows Credential Manager may cache stale \\\\NAS01 credentials causing Access Denied on Z:\\. Purge stale entries and remap.',
      },
      description: {
        id: 'Drive bersama Z:\\ (\\\\NAS01\\Finance_Reports) pada FIN-PC-01 bertanda silang merah dan terus menolak login setelah Pak Hendra memperbarui sandi pagi ini.',
        en: 'Shared drive Z:\\ (\\\\NAS01\\Finance_Reports) on FIN-PC-01 shows a red X and rejects sign-in after Pak Hendra changed his password.',
      },
      notes: {
        id: 'Bersihkan kredensial \\\\NAS01 lama di Windows Credential Manager, jalankan net use /delete & remap Z:\\ dengan Kerberos SSO.',
        en: 'Purge stale \\\\NAS01 entry in Credential Manager, run net use /delete & remap Z:\\ with Kerberos SSO.',
      },
      reporterClue: {
        id: 'Barusan saya ganti password Windows sesuai jadwal 90 hari, eh Drive Z:\\ langsung tanda silang merah Access Denied!',
        en: 'I just did my 90-day Windows password change, and now Drive Z:\\ has a red X saying Access Denied!',
      },
      mentorClue: {
        id: 'Hapus kredensial NAS01 lama di Windows Credential Manager, jalankan net use Z: /delete, lalu remap ulang pakai tiket Kerberos baru!',
        en: 'Remove stale NAS01 entries in Windows Credential Manager, run net use Z: /delete, and remap with the fresh Kerberos ticket!',
      },
      chronology: [
        { offsetMin: -10, event: { id: 'Pak Hendra memperbarui sandi domain AD.', en: 'Pak Hendra updated his AD domain password.' } },
        { offsetMin: -4, event: { id: 'Drive Z:\\ gagal terhubung karena Credential Manager mengirim sandi lama.', en: 'Drive Z:\\ failed as Credential Manager sent the old cached password.' } },
        { offsetMin: 0, event: { id: 'Tiket File Sharing masuk ke ServiceDesk Pro.', en: 'File Sharing ticket submitted.' } },
      ],
      initialLog: '[SMB] Z:\\ -> \\\\NAS01\\Finance_Reports failed (STATUS_LOGON_FAILURE). Stale CredMan entry.',
      cards: [
        { title: { id: 'Windows Credential Manager', en: 'Credential Manager' }, bad: { id: 'Sandi Lama Tersimpan', en: 'Stale Password Cached' }, good: { id: 'Kredensial Usang Dihapus ✓', en: 'Stale Entry Purged ✓' } },
        { title: { id: 'Mapping Drive Z:\\', en: 'Drive Z:\\ Mapping' }, bad: { id: 'Tanda Silang Merah', en: 'Disconnected (Red X)' }, good: { id: 'Terhubung Kerberos SSO ✓', en: 'Connected Kerberos SSO ✓' } },
        { title: { id: 'Akses Folder Finance', en: 'Finance Share Access' }, bad: { id: 'Access Denied', en: 'Access Denied' }, good: { id: 'Baca/Tulis Normal ✓', en: 'Read/Write OK ✓' } },
      ],
      steps: [
        { label: { id: '1. Hapus Kredensial \\\\NAS01 Lama di Credential Manager', en: '1. Purge Stale \\\\NAS01 Entry in Credential Manager' }, log: { id: '[CRED] Entri Windows Credentials usang untuk NAS01 dihapus bersih.', en: '[CRED] Purged stale Windows Credentials for NAS01.' } },
        { label: { id: '2. Putus Sesi Lama (net use Z: /delete) & Refresh Kerberos', en: '2. Clear Stale SMB Session (net use /delete)' }, log: { id: '[SMB] Sesi SMB lama dibersihkan & tiket Kerberos baru aktif.', en: '[SMB] Cleared stale SMB session & refreshed Kerberos ticket.' } },
        { label: { id: '3. Remap Drive Z:\\ ke \\\\NAS01\\Finance_Reports (/persistent:yes)', en: '3. Remap Z:\\ to \\\\NAS01\\Finance_Reports' }, log: { id: '[SMB] Drive Z:\\ terpasang kembali secara persisten via SSO!', en: '[SMB] Drive Z:\\ remapped persistently via SSO!' } },
      ],
      verifyLabel: { id: 'Uji Buka Dokumen di Drive Z:\\', en: 'Verify Opening File on Drive Z:\\' },
      verifyLog: { id: '[OK] Drive Z:\\ hijau normal dan dokumen Finance terbuka tanpa prompt sandi!', en: '[OK] Drive Z:\\ green and Finance files open seamlessly!' },
      trapLabel: { id: 'Kembalikan Password User ke Sandi Lama yang Sudah Kedaluwarsa', en: 'Revert User Password Back to Expired Old Password' },
      trapMsg: { id: 'Melanggar kebijakan keamanan sandi 90 hari! Cukup hapus cache Credential Manager!', en: 'Violates 90-day password policy! Just clear Credential Manager cache!' },
      correctReport: { id: 'Hapus kredensial NAS01 usang di Credential Manager, bersihkan sesi net use lama, remap Drive Z:\\ secara persisten, dan verifikasi akses normal.', en: 'Purged stale NAS01 credentials, cleared old net use session, remapped Z:\\ persistently, and verified access.' },
      wrongReport1: { id: 'Mengembalikan sandi user ke password lama.', en: 'Reverted user password to the old expired password.' },
      wrongReport2: { id: 'Me-reboot server NAS01 padahal hanya cache lokal PC.', en: 'Rebooted NAS01 server for a local PC credential cache issue.' },
    }),
  },

  // 26. MEETING ROOM AV: Wireless Screen Casting & Audio Routing Desync
  {
    category: 'meeting_display',
    targetDeviceId: 'meeting_tv',
    build: () => ({
      category: 'meeting_display',
      workType: 'Incident',
      difficulty: 'Basic',
      priority: 'High',
      targetDeviceId: 'meeting_tv',
      reporterId: 'maya',
      reporterName: 'Maya',
      department: { id: 'Supervisor', en: 'Supervisor', ja: 'スーパーバイザー', zh: '主管办公室' },
      location: { id: 'Ruang Meeting (TV-MR01)', en: 'Meeting Room (TV-MR01)', ja: '会議室 (TV-MR01)', zh: '会议室 (TV-MR01)' },
      title: {
        id: 'Wireless Casting TV Ruang Meeting Tampil Tapi Audio Tidak Keluar di Soundbar',
        en: 'Meeting Room Wireless Cast Displays Video But Zero Audio on Soundbar',
        ja: '会議室ワイヤレス投影で映像は出るがサウンドバーから音が出ない',
        zh: '会议室无线投屏有画面但音响无声音',
      },
      subtitle: { id: 'MEETING ROOM AV • WIRELESS CAST & HDMI ARC AUDIO', en: 'MEETING ROOM AV • WIRELESS CAST & HDMI ARC AUDIO' },
      glossary: {
        id: 'Saat video tampil via wireless cast/HDMI tapi suara bisu, cek perangkat output default audio Windows (ubah ke TV-MR01 HDMI/ARC) serta input sumber soundbar.',
        en: 'When video casts cleanly without sound, switch the laptop audio output to TV-MR01 HDMI/ARC and verify the room soundbar ARC input.',
      },
      description: {
        id: 'Video presentasi direksi tampil jelas di TV-MR01, tetapi audio video promo hanya keluar pelan dari speaker laptop dan tidak masuk ke soundbar ruangan.',
        en: 'Executive presentation video displays clearly on TV-MR01, yet audio plays faintly from the laptop instead of the room soundbar.',
      },
      notes: {
        id: 'Periksa jalur HDMI ARC soundbar, alihkan output audio Windows ke TV-MR01 AV, dan uji volume klip presentasi.',
        en: 'Verify soundbar HDMI ARC input, route laptop audio output to TV-MR01 AV, and test playback.',
      },
      reporterClue: {
        id: 'Gambarnya sudah muncul di TV besar, tapi suaranya nggak keluar di soundbar ruangan!',
        en: 'The slides are up on the big TV, but there is zero sound coming out of the room soundbar!',
      },
      mentorClue: {
        id: 'Cek input Soundbar (harus HDMI-ARC, bukan Bluetooth) lalu ubah Audio Output laptop ke TV-MR01!',
        en: 'Check Soundbar input (must be HDMI-ARC, not Bluetooth) then switch laptop Audio Output to TV-MR01!',
      },
      chronology: [
        { offsetMin: -8, event: { id: 'Soundbar sempat berpindah ke mode Bluetooth setelah rapat sebelumnya.', en: 'Soundbar was left in Bluetooth mode after the prior meeting.' } },
        { offsetMin: -3, event: { id: 'Audio presentasi tidak terdengar di ruang rapat.', en: 'Presentation audio silent on room speakers.' } },
        { offsetMin: 0, event: { id: 'Tiket dukungan AV Ruang Meeting masuk.', en: 'Meeting Room AV ticket logged.' } },
      ],
      initialLog: '[AV] TV-MR01 video OK (1080p). Soundbar input: BT (No Audio). Laptop Out: Internal Speakers.',
      cards: [
        { title: { id: 'Input Soundbar Ruang', en: 'Room Soundbar Input' }, bad: { id: 'Mode Bluetooth (Salah)', en: 'Bluetooth Mode (Wrong)' }, good: { id: 'HDMI-ARC Aktif ✓', en: 'HDMI-ARC Active ✓' } },
        { title: { id: 'Output Audio Laptop', en: 'Laptop Audio Output' }, bad: { id: 'Speaker Internal', en: 'Internal Speakers' }, good: { id: 'TV-MR01 HDMI Audio ✓', en: 'TV-MR01 HDMI Audio ✓' } },
        { title: { id: 'Uji Audio Presentasi', en: 'Presentation Audio Test' }, bad: { id: 'Bisu di Ruangan', en: 'Muted in Room' }, good: { id: 'Jernih Stereo 70% ✓', en: 'Clear Stereo 70% ✓' } },
      ],
      steps: [
        { label: { id: '1. Alihkan Sumber Input Soundbar ke HDMI-ARC', en: '1. Switch Soundbar Source to HDMI-ARC' }, log: { id: '[AV] Soundbar beralih dari Bluetooth ke HDMI-ARC (CEC terhubung).', en: '[AV] Switched Soundbar from Bluetooth to HDMI-ARC (CEC linked).' } },
        { label: { id: '2. Pilih TV-MR01 sebagai Default Audio Output di Laptop', en: '2. Set TV-MR01 as Laptop Default Audio Output' }, log: { id: '[AUDIO] Output audio Windows dialihkan ke TV-MR01 Display Audio.', en: '[AUDIO] Routed Windows audio output to TV-MR01 Display Audio.' } },
        { label: { id: '3. Kalibrasi Volume Soundbar 70% & Nonaktifkan Mute', en: '3. Calibrate Soundbar Volume 70% & Unmute' }, log: { id: '[AV] Level volume seimbang tanpa feedback atau distorsi.', en: '[AV] Balanced room audio level with zero feedback.' } },
      ],
      verifyLabel: { id: 'Uji Putar Klip Audio Video Presentasi', en: 'Test Presentation Video Audio Playback' },
      verifyLog: { id: '[OK] Audio & video presentasi Ruang Meeting tampil jernih dan sinkron!', en: '[OK] Meeting Room audio & video crisp and fully synchronized!' },
      trapLabel: { id: 'Cabut Kabel Power TV-MR01 Saat Presentasi Berlangsung', en: 'Unplug TV-MR01 Power Cord Mid-Meeting' },
      trapMsg: { id: 'Mengganggu rapat! Masalah audio routing tidak perlu mematikan layar presentasi!', en: 'Disrupted the meeting! Audio routing does not require killing the presentation TV!' },
      correctReport: { id: 'Alihkan input soundbar ke HDMI-ARC, ubah output audio laptop ke TV-MR01, kalibrasi volume 70%, dan verifikasi audio jernih.', en: 'Switched soundbar to HDMI-ARC, set laptop audio output to TV-MR01, calibrated volume to 70%, and verified playback.' },
      wrongReport1: { id: 'Mencabut paksa kabel listrik TV di tengah rapat.', en: 'Unplugged the presentation TV power cord mid-meeting.' },
      wrongReport2: { id: 'Menginstal ulang driver kartu LAN untuk suara soundbar.', en: 'Reinstalled the LAN driver for a soundbar audio issue.' },
    }),
  },

  // 27. MAINTENANCE: UPS Battery Self-Test Warning & Load Calibration
  {
    category: 'ups_alarm',
    targetDeviceId: 'server_rack_core',
    build: () => ({
      category: 'ups_alarm',
      workType: 'Preventive Maintenance',
      difficulty: 'Intermediate',
      priority: 'High',
      targetDeviceId: 'server_rack_core',
      reporterId: 'pak_agus',
      reporterName: 'Pak Agus',
      department: { id: 'Infrastruktur', en: 'Infrastructure', ja: 'インフラ部', zh: '基础设施部' },
      location: { id: 'Ruang Server (Rack UPS 3kVA)', en: 'Server Room (3kVA Rack UPS)', ja: 'サーバールーム (UPS)', zh: '服务器机房 (3kVA UPS)' },
      title: {
        id: 'Perawatan UPS Ruang Server: Peringatan Kalibrasi Baterai & Beban 82%',
        en: 'Server Room UPS Maintenance: Battery Calibration Alert & 82% Load',
        ja: 'サーバールームUPS保守：バッテリー校正警告・負荷82%',
        zh: '机房 UPS 维护：电池自检校准告警与 82% 高负载',
      },
      subtitle: { id: 'PREVENTIVE MAINTENANCE • UPS 3KVA SELF-TEST & PDU LOAD', en: 'PREVENTIVE MAINTENANCE • UPS 3KVA SELF-TEST & PDU LOAD' },
      glossary: {
        id: 'UPS Ruang Server perlu dijaga di bawah 75% beban agar waktu backup aman. Pindahkan beban non-kritis ke PDU cadangan, jalankan runtime calibration, dan verifikasi alarm hijau.',
        en: 'Keep Server Room UPS load under 75% for safe failover runtime. Rebalance non-critical loads to secondary PDU, run battery self-test, and confirm green status.',
      },
      description: {
        id: 'Panel LCD UPS-SRV-01 menyala kuning ("Runtime Calibration Needed — Load 82%") setelah penambahan perangkat monitoring di rak.',
        en: 'UPS-SRV-01 LCD turned amber ("Runtime Calibration Needed — Load 82%") after new monitoring gear was added to the rack.',
      },
      notes: {
        id: 'Audit beban PDU A/B, pindahkan perangkat non-kritis agar beban <70%, jalankan UPS Self-Test tanpa mematikan server.',
        en: 'Audit PDU A/B load, shift non-critical gear below 70% load, and run non-disruptive UPS Self-Test.',
      },
      reporterClue: {
        id: 'UPS Ruang Server bunyi beep kuning karena beban naik 82% dan minta kalibrasi baterai — jangan sampai server mati ya!',
        en: 'The Server Room UPS is beeping amber at 82% load asking for battery calibration — keep the servers online!',
      },
      mentorClue: {
        id: 'Pindahkan perangkat non-kritis ke PDU B agar beban UPS turun ke ~64%, jalankan Self-Test non-destruktif, lalu simpan log kesehatan baterai!',
        en: 'Shift non-critical devices to PDU B to drop UPS load to ~64%, run a non-disruptive Self-Test, and log battery health!',
      },
      chronology: [
        { offsetMin: -20, event: { id: 'Beban UPS melewati ambang peringatan 80% (82% / 2.46kVA).', en: 'UPS load crossed 80% warning threshold (82% / 2.46kVA).' } },
        { offsetMin: -5, event: { id: 'SNMP trap mengirim peringatan kalibrasi baterai UPS-SRV-01.', en: 'SNMP trap fired battery calibration warning for UPS-SRV-01.' } },
        { offsetMin: 0, event: { id: 'Tiket perawatan UPS masuk ke ServiceDesk Pro.', en: 'UPS maintenance ticket logged.' } },
      ],
      initialLog: '[UPS-SRV-01] WARN: Load 82% (Threshold 80%). Battery Calibration Overdue.',
      cards: [
        { title: { id: 'Keseimbangan Beban PDU', en: 'PDU Load Balance' }, bad: { id: '82% Overload Warning', en: '82% Overload Warning' }, good: { id: '64% Optimal Load ✓', en: '64% Optimal Load ✓' } },
        { title: { id: 'UPS Battery Self-Test', en: 'UPS Battery Self-Test' }, bad: { id: 'Perlu Kalibrasi', en: 'Calibration Needed' }, good: { id: 'Self-Test PASS (38 Min) ✓', en: 'Self-Test PASS (38 Min) ✓' } },
        { title: { id: 'Status Alarm SNMP', en: 'SNMP Alarm Status' }, bad: { id: 'Amber Beep', en: 'Amber Beep' }, good: { id: 'Green Healthy ✓', en: 'Green Healthy ✓' } },
      ],
      steps: [
        { label: { id: '1. Audit Beban Outlet PDU A & PDU B Tanpa Memutus Server', en: '1. Audit PDU A/B Outlets Without Server Downtime' }, log: { id: '[UPS] Teridentifikasi 2 perangkat monitor non-kritis di bank utama UPS.', en: '[UPS] Identified 2 non-critical rack accessories on primary UPS bank.' } },
        { label: { id: '2. Pindahkan Beban Non-Kritis ke PDU Cadangan', en: '2. Shift Non-Critical Load to Secondary PDU' }, log: { id: '[UPS] Beban UPS turun dari 82% menjadi 64% (margin aman!).', en: '[UPS] UPS load dropped from 82% down to 64% (safe margin!).' } },
        { label: { id: '3. Jalankan Non-Disruptive Battery Self-Test & Kalibrasi', en: '3. Run Non-Disruptive Battery Self-Test' }, log: { id: '[UPS] Self-Test LULUS! Estimasi backup baterai 38 menit, alarm padam.', en: '[UPS] Self-Test PASSED! Estimated runtime 38 mins, alarm cleared.' } },
      ],
      verifyLabel: { id: 'Verifikasi LED UPS Hijau & Zero Downtime', en: 'Verify UPS Green LED & Zero Downtime' },
      verifyLog: { id: '[OK] UPS-SRV-01 hijau optimal (64% load, 38 min runtime) dengan 0 detik downtime!', en: '[OK] UPS-SRV-01 green optimal (64% load, 38 min runtime) with zero downtime!' },
      trapLabel: { id: 'Tekan Tombol Emergency Power Off (EPO) pada UPS', en: 'Press Emergency Power Off (EPO) on UPS' },
      trapMsg: { id: 'BENCANA RUANG SERVER! Menekan EPO memutus listrik seluruh rak server seketika!', en: 'SERVER ROOM DISASTER! Pressing EPO immediately killed power to every server rack!' },
      trapSafety: true,
      correctReport: { id: 'Audit beban PDU, pindahkan perangkat non-kritis hingga beban UPS 64%, jalankan Battery Self-Test non-disruptif, dan verifikasi status hijau.', en: 'Audited PDU load, shifted non-critical gear to 64% load, ran non-disruptive Battery Self-Test, and verified green status.' },
      wrongReport1: { id: 'Menekan tombol EPO yang mematikan seluruh rak server.', en: 'Pressed EPO killing power to the entire server rack.' },
      wrongReport2: { id: 'Mematikan speaker buzzer UPS tanpa menurunkan beban 82%.', en: 'Muted the UPS buzzer without reducing the 82% load.' },
    }),
  },
];
