import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { i18n } from '../i18n';
import type { LocalizedText } from '../types';

export type LabDomainId =
  | 'hardware'
  | 'windows'
  | 'networking'
  | 'server'
  | 'siem'
  | 'incident_response';

export interface LabStepOption {
  id: string;
  label: LocalizedText;
  correct: boolean;
  feedback: LocalizedText;
}

export interface LabStep {
  prompt: LocalizedText;
  consoleContext?: string;
  options: LabStepOption[];
}

export interface LabScenario {
  id: string;
  domain: LabDomainId;
  difficulty: 'Pemula' | 'Menengah' | 'Lanjutan';
  title: LocalizedText;
  brief: LocalizedText;
  telemetry: string;
  steps: LabStep[];
  whyItWorks: LocalizedText;
  conceptSummary: LocalizedText;
}

function L(id: string, en: string, ja?: string, zh?: string): LocalizedText {
  return { id, en, ja: ja ?? en, zh: zh ?? en };
}

function L4(id: string, en: string, ja: string, zh: string): string {
  const lang = i18n.lang;
  if (lang === 'id') return id;
  if (lang === 'ja') return ja;
  if (lang === 'zh') return zh;
  return en;
}

export const LAB_DOMAINS: Array<{ id: LabDomainId; icon: string; label: LocalizedText; accent: string }> = [
  { id: 'hardware', icon: '🔧', label: L('PC Hardware', 'PC Hardware', 'PCハードウェア', 'PC 硬件维修'), accent: '#f59e0b' },
  { id: 'windows', icon: '🪟', label: L('Windows OS', 'Windows OS', 'Windows診断', 'Windows 排障'), accent: '#38bdf8' },
  { id: 'networking', icon: '🌐', label: L('Networking & IP', 'Networking & IP', 'ネットワーク・IP', '网络与子网'), accent: '#22c55e' },
  { id: 'server', icon: '🖥️', label: L('Server Admin', 'Server Admin', 'サーバー管理', '服务器运维'), accent: '#14b8a6' },
  { id: 'siem', icon: '🔍', label: L('SIEM & Cyber', 'SIEM & Cyber', 'SIEM・サイバー', 'SIEM 与安全'), accent: '#a855f7' },
  { id: 'incident_response', icon: '🛡️', label: L('Incident Resp', 'Incident Resp', 'インシデント対応', '应急响应 IR'), accent: '#f97316' },
];

export const LAB_SCENARIOS: LabScenario[] = [
  // === 1. PC HARDWARE REPAIR ===
  {
    id: 'lab_hw_nopost',
    domain: 'hardware',
    difficulty: 'Pemula',
    title: L('PC Menyala Tapi Layar Gelap & 3× Beep POST', 'PC Powers On With Blank Screen & 3× POST Beeps', '電源ON・画面真っ暗・ビープ音3回', '主机通电黑屏并响 3 声蜂鸣'),
    brief: L(
      'Workstation Finance dinyalakan, kipas berputar, tetapi monitor gelap dan motherboard berbunyi 3× beep panjang.',
      'A Finance workstation spins up its fans, yet the display stays black and the motherboard emits 3 long beeps.',
    ),
    telemetry: '[BIOS POST] Power Good: OK | Beep Pattern: 3x Long (Memory Error) | PSU Switch: ON (220V) | Case: Closed',
    steps: [
      {
        prompt: L('Langkah 1 — Apa tindakan keselamatan (K3) wajib sebelum membuka casing & menyentuh komponen?', 'Step 1 — What is the mandatory safety action before opening the case and touching internal parts?'),
        options: [
          {
            id: 'a',
            label: L('Matikan sakelar PSU (OFF / 0V) agar rail +5VSB tidak bertegangan', 'Switch the PSU rocker OFF (0V) to de-energize the +5VSB rail'),
            correct: true,
            feedback: L('Tepat! Mematikan PSU menghilangkan arus standby (+5VSB) dan mencegah korsleting ESD.', 'Correct! Switching the PSU off removes +5VSB standby power and prevents ESD shorts.'),
          },
          {
            id: 'b',
            label: L('Langsung cabut RAM saat PC masih menyala agar cepat', 'Pull the RAM stick while the PC is still powered on to save time'),
            correct: false,
            feedback: L('Berbahaya! Mencabut RAM saat listrik aktif bisa membakar pin emas dan slot DIMM motherboard.', 'Dangerous! Pulling RAM under live power can fry gold contacts and the motherboard DIMM slot.'),
          },
        ],
      },
      {
        prompt: L('Langkah 2 — Inspeksi menunjukkan klip pengunci RAM Slot B2 terbuka dan modul miring. Apa tindakan terbaik?', 'Step 2 — Inspection shows Slot B2 RAM retention clip is open and the stick is tilted. Best action?'),
        options: [
          {
            id: 'a',
            label: L('Langsung buang dan beli motherboard baru', 'Discard and order a new motherboard'),
            correct: false,
            feedback: L('Terlalu dini! Selalu uji perbaikan paling sederhana (reseat RAM) sebelum mengganti komponen mahal.', 'Premature! Always try the simplest fix (reseating RAM) before replacing expensive hardware.'),
          },
          {
            id: 'b',
            label: L('Reseat modul RAM DDR4 di Slot B2 hingga klip mengunci bunyi klik, lalu nyalakan PSU & uji POST', 'Reseat the DDR4 stick in Slot B2 until latches click, switch PSU ON, and run POST'),
            correct: true,
            feedback: L('Mantap! 1× Beep pendek terdengar dan NusaOS booting normal tanpa membuang spare part!', 'Great! 1× short POST beep confirmed and NusaOS boots cleanly without wasting spare parts!'),
          },
        ],
      },
    ],
    whyItWorks: L(
      'Kode 3× beep POST adalah indikator kegagalan inisialisasi memori (RAM). Memastikan PSU OFF melindungi komponen, dan reseat memperbaiki kontak pin emas tanpa biaya penggantian.',
      '3× POST beeps signal a memory initialization failure. Powering off prevents ESD damage, and reseating restores pin contact at zero replacement cost.',
    ),
    conceptSummary: L('K3 ESD Hardware, Kode POST Beep, & Prinsip Reseat-Before-Replace', 'ESD Safety, POST Beep Codes, & Reseat-Before-Replace'),
  },
  {
    id: 'lab_hw_overheat',
    domain: 'hardware',
    difficulty: 'Menengah',
    title: L('CPU Overheat 96°C & Thermal Throttling Parah', 'CPU Overheating at 96°C & Severe Thermal Throttling', 'CPU過熱96°C・サーマルスロットリング', 'CPU 96°C 过热与严重降频'),
    brief: L(
      'PC Marketing terasa sangat lambat saat membuka aplikasi desain. HWMonitor menunjukkan suhu CPU 96°C dengan kecepatan kipas 0 RPM.',
      'A Marketing workstation crawls when opening design apps. HWMonitor reads 96°C CPU temp and 0 RPM fan speed.',
    ),
    telemetry: '[HWMonitor] CPU Temp: 96°C (THROTTLING 0.8 GHz) | CPU_FAN: 0 RPM | SSD Health: 95% | RAM: 42%',
    steps: [
      {
        prompt: L('Langkah 1 — Berdasarkan telemetri HWMonitor (96°C, 0 RPM), komponen mana yang harus diperiksa pertama kali?', 'Step 1 — Based on HWMonitor telemetry (96°C, 0 RPM), which subsystem should you inspect first?'),
        options: [
          {
            id: 'a',
            label: L('Heatsink CPU & kabel konektor 4-Pin CPU_FAN di motherboard', 'CPU Heatsink & 4-Pin CPU_FAN header on the motherboard'),
            correct: true,
            feedback: L('Benar! 0 RPM menandakan kipas CPU tidak mendapat daya atau macet karena debu tebal.', 'Correct! 0 RPM indicates the CPU fan lost power or is stalled by heavy dust.'),
          },
          {
            id: 'b',
            label: L('Format ulang Windows dan ganti SSD NVMe', 'Reformat Windows and replace the NVMe SSD'),
            correct: false,
            feedback: L('Kurang tepat — SSD sehat (95%) dan masalahnya murni termal/pendinginan fisik.', 'Incorrect — SSD health is 95% and the telemetry clearly points to a physical thermal fault.'),
          },
        ],
      },
      {
        prompt: L('Langkah 2 — Setelah PSU OFF, terlihat debu tebal di sirip heatsink dan kabel 4-Pin CPU_FAN terlepas. Apa langkah perbaikan lengkapnya?', 'Step 2 — With PSU OFF, you see clogged heatsink dust and an unplugged 4-Pin CPU_FAN cable. Complete fix?'),
        options: [
          {
            id: 'a',
            label: L('Bersihkan debu heatsink dengan air duster, pasang kabel 4-Pin CPU_FAN, lalu verifikasi suhu & RPM di HWMonitor', 'Clean heatsink dust with air duster, plug in 4-Pin CPU_FAN, then verify temp & RPM in HWMonitor'),
            correct: true,
            feedback: L('Sempurna! Kipas berputar 1450 RPM, suhu turun ke 46°C, dan CPU kembali ke clock normal.', 'Perfect! Fan spins at 1450 RPM, temp drops to 46°C, and CPU clocks return to normal.'),
          },
          {
            id: 'b',
            label: L('Pasang kabel kipas saja tanpa membersihkan debu', 'Only plug the fan cable back without cleaning the clogged fins'),
            correct: false,
            feedback: L('Debu yang menyumbat sirip heatsink tetap menahan panas sehingga suhu masih tinggi saat beban kerja.', 'Dust-clogged fins still trap heat, causing high temperatures under load.'),
          },
        ],
      },
    ],
    whyItWorks: L(
      'Thermal throttling terjadi karena CPU menurunkan frekuensi agar tidak terbakar. Membersihkan jalur udara heatsink dan menyambungkan kembali header PWM 4-Pin memulihkan pembuangan panas.',
      'Thermal throttling slashes CPU speed to prevent heat damage. Clearing dust and reconnecting the 4-Pin PWM header restores full heat dissipation.',
    ),
    conceptSummary: L('Telemetri HWMonitor, Thermal Throttling, & Pendinginan PWM 4-Pin', 'HWMonitor Telemetry, Thermal Throttling, & 4-Pin PWM Cooling'),
  },

  // === 2. WINDOWS TROUBLESHOOTING ===
  {
    id: 'lab_win_bsod',
    domain: 'windows',
    difficulty: 'Menengah',
    title: L('BSOD: IRQL_NOT_LESS_OR_EQUAL Setelah Update Driver', 'BSOD: IRQL_NOT_LESS_OR_EQUAL After Driver Update', 'BSOD: ドライバ更新後のカーネルクラッシュ', '驱动更新后触发蓝屏死机 (BSOD)'),
    brief: L(
      'Workstation Finance mengalami layar biru (BSOD) dua kali pagi ini setelah update otomatis berjalan di latar belakang.',
      'A Finance workstation hit a Blue Screen twice this morning right after a background driver update.',
    ),
    telemetry: '[WinDbg Minidump] Stop Code: IRQL_NOT_LESS_OR_EQUAL | Probable Cause: netio_legacy.sys (Unsigned Beta)',
    steps: [
      {
        prompt: L('Langkah 1 — File Minidump menunjuk modul `netio_legacy.sys` (Unsigned Beta). Apa langkah paling aman tanpa menghilangkan data user?', 'Step 1 — Minidump points to `netio_legacy.sys` (Unsigned Beta). Safest fix without data loss?'),
        options: [
          {
            id: 'a',
            label: L('Rollback driver jaringan ke versi WHQL resmi yang tersertifikasi', 'Roll back the network driver to the certified signed WHQL version'),
            correct: true,
            feedback: L('Tepat! Rollback driver menghilangkan modul kernel bermasalah tanpa menyentuh dokumen kerja user.', 'Correct! Driver rollback removes the faulty kernel module while keeping all user data intact.'),
          },
          {
            id: 'b',
            label: L('Format SSD dan instal ulang OS dari nol tanpa backup', 'Format the SSD and clean-install OS without backup'),
            correct: false,
            feedback: L('Kesalahan fatal! Memformat SSD menghilangkan data Finance yang belum di-backup padahal penyebabnya hanya 1 driver.', 'Fatal error! Formatting wipes unsaved Finance files when only a single driver was at fault.'),
          },
        ],
      },
      {
        prompt: L('Langkah 2 — Setelah rollback driver, perintah Windows apa yang tepat untuk memverifikasi & memperbaiki file sistem korup akibat crash?', 'Step 2 — After rolling back the driver, which Windows command verifies and repairs corrupted OS system files?'),
        options: [
          {
            id: 'a',
            label: L('DISM /Online /Cleanup-Image /RestoreHealth & sfc /scannow', 'DISM /Online /Cleanup-Image /RestoreHealth & sfc /scannow'),
            correct: true,
            feedback: L('Benar! DISM memperbaiki image komponen Windows dan SFC memulihkan file sistem yang rusak.', 'Correct! DISM repairs the Windows component store and SFC restores corrupted system files.'),
          },
          {
            id: 'b',
            label: L('format C: /fs:ntfs', 'format C: /fs:ntfs'),
            correct: false,
            feedback: L('Perintah format menghapus seluruh partisi sistem!', 'Format wipes the entire system partition!'),
          },
        ],
      },
    ],
    whyItWorks: L(
      'Membaca Crash Minidump (C:\\Windows\\Minidump) menghemat waktu karena langsung mengidentifikasi driver kernel yang error. Rollback ke WHQL + SFC/DISM memulihkan stabilitas OS secara non-destruktif.',
      'Inspecting Crash Minidumps pinpoints the exact faulting kernel driver. WHQL rollback + SFC/DISM restores OS stability non-destructively.',
    ),
    conceptSummary: L('Analisa Minidump BSOD, Driver WHQL, & Perbaikan SFC/DISM', 'BSOD Minidump Analysis, Signed WHQL Drivers, & SFC/DISM'),
  },
  {
    id: 'lab_win_domain',
    domain: 'windows',
    difficulty: 'Menengah',
    title: L('Domain Trust Relationship Failed (Event ID 5722)', 'Domain Trust Relationship Failed (Event ID 5722)', 'ドメイン信頼関係エラー (Event 5722)', '域信任关系失败 (Event ID 5722)'),
    brief: L(
      'Laptop HRD yang lama tidak dipakai di kantor gagal login domain dengan pesan "The trust relationship between this workstation and the primary domain failed".',
      'An HRD workstation that was offline for weeks throws "The trust relationship between this workstation and the primary domain failed".',
    ),
    telemetry: '[Event Viewer - System] EventID 5722 (NETLOGON): Secure Channel broken with DC-01.nusantara.local | NTP Clock: Synced OK',
    steps: [
      {
        prompt: L('Langkah 1 — Mengapa error Trust Relationship ini muncul meski password karyawan benar?', 'Step 1 — Why does this Trust Relationship error occur even when the user’s password is correct?'),
        options: [
          {
            id: 'a',
            label: L('Password akun komputer (machine account) di Windows tidak lagi sinkron dengan Active Directory (DC-01)', 'The workstation machine-account password fell out of sync with Active Directory (DC-01)'),
            correct: true,
            feedback: L('Tepat sekali! Komputer domain merotasi password mesin otomatis tiap 30 hari; jika lama offline, sinkronisasinya putus.', 'Spot on! Domain PCs rotate machine passwords automatically; extended offline time breaks the secure channel.'),
          },
          {
            id: 'b',
            label: L('Kabel monitor rusak sehingga layar login menolak masuk', 'The monitor cable is faulty so the login screen rejects input'),
            correct: false,
            feedback: L('Monitor hanya menampilkan gambar — Event 5722 adalah masalah autentikasi Netlogon AD.', 'Monitors only display video — Event 5722 is purely an AD Netlogon authentication fault.'),
          },
        ],
      },
      {
        prompt: L('Langkah 2 — Perintah PowerShell Admin mana yang memperbaiki Secure Channel tanpa menghapus profil user?', 'Step 2 — Which Admin PowerShell cmdlet repairs the Secure Channel without deleting the user profile?'),
        options: [
          {
            id: 'a',
            label: L('Test-ComputerSecureChannel -Repair lalu gpupdate /force', 'Test-ComputerSecureChannel -Repair followed by gpupdate /force'),
            correct: true,
            feedback: L('Sempurna! Secure Channel kembali aktif, Group Policy tersinkron, dan seluruh berkas profil user tetap utuh.', 'Perfect! The Secure Channel is repaired, GPOs sync cleanly, and the user profile stays untouched.'),
          },
          {
            id: 'b',
            label: L('Hapus profil user dan buat akun lokal biasa', 'Delete the user profile and switch to a local account'),
            correct: false,
            feedback: L('Salah SOP! Menghapus profil menghilangkan file lokal dan memutus akses ke resource domain.', 'Bad SOP! Deleting the profile loses user data and breaks domain access.'),
          },
        ],
      },
    ],
    whyItWorks: L(
      '`Test-ComputerSecureChannel -Repair` mereset password akun mesin secara aman bersama Domain Controller DC-01 sehingga login domain dan Group Policy (GPO) langsung pulih.',
      '`Test-ComputerSecureChannel -Repair` safely resynchronizes the machine account secret with DC-01 so domain login and GPOs recover immediately.',
    ),
    conceptSummary: L('Active Directory Secure Channel, Event 5722, & Group Policy (gpupdate)', 'Active Directory Secure Channel, Event 5722, & Group Policy'),
  },

  // === 3. NETWORKING (IP, DNS, DHCP, SUBNETTING) ===
  {
    id: 'lab_net_subnet_dhcp',
    domain: 'networking',
    difficulty: 'Pemula',
    title: L('IP Addressing, Subnetting (/24 & /26) & APIPA 169.254.x.x', 'IP Addressing, Subnetting (/24 & /26) & APIPA 169.254.x.x', 'IPアドレス・サブネット・APIPA障害', 'IP 编址、子网划分与 APIPA 排障'),
    brief: L(
      'PC baru di Divisi Marketing tidak bisa membuka internet maupun ERP. Hasil `ipconfig` menunjukkan IP `169.254.82.14` (Subnet Mask `255.255.0.0`, Default Gateway kosong).',
      'A new Marketing PC cannot reach the internet or ERP. `ipconfig` reports `169.254.82.14` (Mask `255.255.0.0`, blank Default Gateway).',
    ),
    telemetry: '[ipconfig /all] IPv4: 169.254.82.14 (Autoconfiguration) | Mask: 255.255.0.0 | Gateway: (none) | Marketing VLAN 20: 10.20.4.0/26',
    steps: [
      {
        prompt: L('Langkah 1 — Alamat IP `169.254.82.14` (APIPA) menandakan apa?', 'Step 1 — What does an APIPA address (`169.254.82.14`) indicate?'),
        options: [
          {
            id: 'a',
            label: L('PC gagal menerima jawaban dari DHCP Server (karena VLAN/kabel/layanan DHCP bermasalah)', 'The PC failed to receive a lease from a DHCP Server (VLAN, cable, or DHCP service fault)'),
            correct: true,
            feedback: L('Benar! Saat DHCP tidak merespons, Windows otomatis memberi IP darurat APIPA (169.254.0.0/16) yang tidak bisa keluar jaringan.', 'Correct! When DHCP does not respond, Windows self-assigns an APIPA (169.254.0.0/16) address with no routing.'),
          },
          {
            id: 'b',
            label: L('PC sudah terhubung ke internet dengan IP publik', 'The PC is connected to the internet with a public IP'),
            correct: false,
            feedback: L('Bukan! 169.254.x.x adalah alamat link-local darurat (APIPA), bukan IP publik maupun IP kantor.', 'No! 169.254.x.x is a link-local fallback (APIPA), not a routable corporate or public IP.'),
          },
        ],
      },
      {
        prompt: L('Langkah 2 — Tantangan Subnetting: Subnet Marketing adalah `10.20.4.0/26`. Berapa Subnet Mask dan jumlah host validnya?', 'Step 2 — Subnetting Check: Marketing uses `10.20.4.0/26`. What is its Subnet Mask and usable host count?'),
        options: [
          {
            id: 'a',
            label: L('255.255.255.192 — 62 host valid (10.20.4.1 s/d 10.20.4.62, Broadcast .63)', '255.255.255.192 — 62 usable hosts (10.20.4.1 to 10.20.4.62, Broadcast .63)'),
            correct: true,
            feedback: L('Mantap! /26 menyisakan 6 bit host (2⁶ - 2 = 62 host valid), mask oktet terakhir = 128 + 64 = 192.', 'Spot on! /26 leaves 6 host bits (2⁶ - 2 = 62 usable hosts), last octet = 128 + 64 = 192.'),
          },
          {
            id: 'b',
            label: L('255.255.255.0 — 254 host valid', '255.255.255.0 — 254 usable hosts'),
            correct: false,
            feedback: L('255.255.255.0 adalah /24 (254 host), bukan /26! Hitung ulang: 32 - 26 = 6 bit host.', '255.255.255.0 is /24 (254 hosts), not /26! Remember: 32 - 26 = 6 host bits.'),
          },
        ],
      },
      {
        prompt: L('Langkah 3 — Setelah Port Switch dipindah ke VLAN 20 yang benar, perintah apa untuk meminta IP DHCP baru di PC?', 'Step 3 — Once the Switch Port is tagged to VLAN 20, which commands request a fresh DHCP lease?'),
        options: [
          {
            id: 'a',
            label: L('ipconfig /release lalu ipconfig /renew', 'ipconfig /release then ipconfig /renew'),
            correct: true,
            feedback: L('Berhasil! PC kini mendapat IP valid 10.20.4.18/26, Gateway 10.20.4.1, dan DNS 10.10.0.53!', 'Success! The PC now leases 10.20.4.18/26, Gateway 10.20.4.1, and DNS 10.10.0.53!'),
          },
          {
            id: 'b',
            label: L('net stop dhcp', 'net stop dhcp'),
            correct: false,
            feedback: L('Mematikan layanan DHCP client justru membuat PC tidak bisa menerima IP otomatis!', 'Stopping the DHCP client service prevents automatic IP assignment!'),
          },
        ],
      },
    ],
    whyItWorks: L(
      'Memahami APIPA, CIDR subnetting (/26 = 255.255.255.192), dan siklus DORA DHCP (Discover-Offer-Request-Acknowledge) memungkinkan Anda mendiagnosa kegagalan IP dalam hitungan detik.',
      'Understanding APIPA, CIDR subnetting (/26 = 255.255.255.192), and DHCP DORA lets you pinpoint IP assignment faults in seconds.',
    ),
    conceptSummary: L('IP Addressing, CIDR Subnetting (/26), APIPA, & DHCP Lease', 'IP Addressing, CIDR Subnetting (/26), APIPA, & DHCP Lease'),
  },
  {
    id: 'lab_net_dns',
    domain: 'networking',
    difficulty: 'Pemula',
    title: L('Isolasi DNS vs Routing: Ping IP Bisa, Buka Domain Gagal', 'DNS vs. Routing Isolation: IP Ping Works, Domain Fails', 'DNSと経路の切り分け：IP疎通可・名前解決不可', 'DNS 与路由隔离：Ping IP 正常但域名不通'),
    brief: L(
      'Karyawan Finance melaporkan `erp.nusantara.local` tidak bisa dibuka ("DNS_PROBE_FINISHED_NXDOMAIN"), tetapi `ping 10.10.0.15` membalas 2ms.',
      'Finance reports `erp.nusantara.local` fails with "DNS_PROBE_FINISHED_NXDOMAIN", yet `ping 10.10.0.15` replies in 2ms.',
    ),
    telemetry: '[NetOps] ping 10.10.0.15 -> Reply 2ms | nslookup erp.nusantara.local -> Server: 8.8.8.8 (Non-existent domain)',
    steps: [
      {
        prompt: L('Langkah 1 — Mengapa `ping 10.10.0.15` berhasil tetapi `nslookup erp.nusantara.local` gagal?', 'Step 1 — Why does `ping 10.10.0.15` succeed while `nslookup erp.nusantara.local` fails?'),
        options: [
          {
            id: 'a',
            label: L('PC memakai DNS publik (8.8.8.8) yang tidak mengenal domain internal `.local`, bukan DNS internal kantor (10.10.0.53)', 'The PC uses public DNS (8.8.8.8) which cannot resolve internal `.local` domains instead of corporate DNS (10.10.0.53)'),
            correct: true,
            feedback: L('Tepat! Jaringan & routing sudah sehat (terbukti dari ping IP 2ms); masalahnya ada di server DNS.', 'Correct! Routing is healthy (2ms IP ping); the fault is strictly DNS configuration.'),
          },
          {
            id: 'b',
            label: L('Kabel LAN Cat6 putus di tengah jalan', 'The Cat6 LAN cable is physically severed'),
            correct: false,
            feedback: L('Jika kabel putus, ping ke IP 10.10.0.15 juga akan Request Timed Out!', 'If the cable were severed, pinging 10.10.0.15 would also time out!'),
          },
        ],
      },
      {
        prompt: L('Langkah 2 — Apa perbaikan DNS yang benar agar `erp.nusantara.local` langsung bisa diakses?', 'Step 2 — What is the proper DNS fix so `erp.nusantara.local` resolves immediately?'),
        options: [
          {
            id: 'a',
            label: L('Arahkan Primary DNS ke DC-01 (10.10.0.53) lalu jalankan `ipconfig /flushdns`', 'Point Primary DNS to DC-01 (10.10.0.53) and run `ipconfig /flushdns`'),
            correct: true,
            feedback: L('Berhasil! Cache DNS negatif terhapus dan `erp.nusantara.local` langsung teresolusi ke 10.10.0.15!', 'Success! Negative DNS cache cleared and `erp.nusantara.local` resolves straight to 10.10.0.15!'),
          },
          {
            id: 'b',
            label: L('Matikan Firewall Windows sepenuhnya', 'Disable Windows Firewall completely'),
            correct: false,
            feedback: L('Mematikan firewall tidak memperbaiki resolusi DNS dan malah membuka celah keamanan.', 'Disabling the firewall does not fix DNS resolution and creates a security risk.'),
          },
        ],
      },
    ],
    whyItWorks: L(
      'DNS menerjemahkan nama domain ke alamat IP. Domain internal (`*.nusantara.local`) hanya terdaftar di DNS Server internal (DC-01: 10.10.0.53). `flushdns` memastikan cache gagal yang lama segera bersih.',
      'DNS translates hostnames to IPs. Private domains (`*.nusantara.local`) only exist on internal DNS (DC-01: 10.10.0.53). `flushdns` clears stale negative lookups.',
    ),
    conceptSummary: L('Resolusi DNS Internal vs Publik & Isolasi Layer 3 vs Layer 7', 'Internal vs. Public DNS Resolution & Layer 3 vs. Layer 7 Isolation'),
  },

  // === 4. SERVER ADMINISTRATION ===
  {
    id: 'lab_srv_raid_vs_service',
    domain: 'server',
    difficulty: 'Menengah',
    title: L('NAS RAID-5 Degraded & Triase Gangguan Fisik vs Remote', 'NAS RAID-5 Degraded & Physical vs. Remote Triage', 'NAS RAID-5縮退・物理/リモート切り分け', 'NAS RAID-5 降级与物理/远程故障区分'),
    brief: L(
      'Konsol Server Admin menampilkan peringatan merah pada NAS-01 (10.10.0.20): status array RAID-5 DEGRADED akibat kegagalan SMART di Drive Bay 3.',
      'Server Admin Console flashes a red warning on NAS-01 (10.10.0.20): RAID-5 array DEGRADED due to a SMART failure in Drive Bay 3.',
    ),
    telemetry: '[NAS-01] Status: ONLINE | RAID-5 (4x4TB): DEGRADED (Bay 3 SMART FAIL) | SMB Service: RUNNING',
    steps: [
      {
        prompt: L('Langkah 1 — Apakah kerusakan disk fisik RAID Bay 3 bisa diperbaiki dengan merestart layanan SMB dari Konsol Remote?', 'Step 1 — Can a physical RAID Bay 3 disk failure be fixed by restarting the SMB service remotely?'),
        options: [
          {
            id: 'a',
            label: L('Tidak — kerusakan hardware disk wajib ditangani fisik di Rack A Ruang Server (Hot-Swap HDD 4TB)', 'No — physical disk failure requires hands-on Hot-Swap of a 4TB Enterprise HDD at Server Room Rack A'),
            correct: true,
            feedback: L('Tepat! Restart software tidak bisa menyembuhkan piringan/sektor HDD yang rusak secara fisik.', 'Correct! Software restarts cannot heal physically failing disk sectors.'),
          },
          {
            id: 'b',
            label: L('Ya — cukup klik Restart SMB Service dan reboot server berkali-kali', 'Yes — just restart SMB Service and reboot the server repeatedly'),
            correct: false,
            feedback: L('Keliru! Reboot berulang saat RAID-5 DEGRADED justru menambah beban disk lain yang masih sehat dan berisiko kehilangan data!', 'Wrong! Repeated reboots on a degraded RAID-5 stress remaining drives and risk total data loss!'),
          },
        ],
      },
      {
        prompt: L('Langkah 2 — Mengapa penggantian HDD Bay 3 pada RAID-5 tidak boleh ditunda?', 'Step 2 — Why must replacing the failed Bay 3 HDD in RAID-5 not be delayed?'),
        options: [
          {
            id: 'a',
            label: L('Karena RAID-5 hanya tahan 1 disk rusak; jika 1 disk lagi gagal sebelum rebuild selesai, seluruh data array hilang', 'Because RAID-5 only tolerates 1 failed disk; losing a second disk before rebuild wipes the entire array'),
            correct: true,
            feedback: L('Benar sekali! Hot-swap segera memicu rebuild parity dan mengembalikan redundansi RAID-5 ke OPTIMAL.', 'Exactly! Prompt hot-swap triggers parity rebuild and restores RAID-5 redundancy to OPTIMAL.'),
          },
          {
            id: 'b',
            label: L('Karena tanpa Bay 3, lampu LED rack tidak terlihat estetik', 'Because the rack LEDs look uneven without Bay 3'),
            correct: false,
            feedback: L('Ini soal ketahanan data perusahaan (fault tolerance), bukan estetika!', 'This is about enterprise fault tolerance and data survival, not aesthetics!'),
          },
        ],
      },
    ],
    whyItWorks: L(
      'RAID-5 menggunakan parity terdistribusi untuk bertahan dari kegagalan 1 drive. Hot-swap memungkinkan penggantian disk tanpa mematikan server sehingga produktivitas kantor tetap jalan.',
      'RAID-5 uses distributed parity to survive 1 drive failure. Hot-swapping replaces the bad drive without shutting down the server.',
    ),
    conceptSummary: L('Redundansi RAID-5, Hot-Swap Storage, & Pemisahan Layer Fisik vs Service', 'RAID-5 Redundancy, Hot-Swap Drives, & Physical vs. Service Layer'),
  },

  // === 5. SIEM & CYBERSECURITY INVESTIGATION ===
  {
    id: 'lab_siem_bruteforce',
    domain: 'siem',
    difficulty: 'Menengah',
    title: L('Investigasi Log SIEM: Serangan Brute-Force RDP', 'SIEM Log Investigation: RDP Brute-Force Attack', 'SIEMログ調査：RDP総当たり攻撃', 'SIEM 日志调查：RDP 暴力破解攻击'),
    brief: L(
      'NusaSIEM memunculkan lonjakan alert autentikasi pada host `MKT-PC-01` (port TCP/3389). Anda harus membedakan log serangan nyata (IOC) dari aktivitas normal.',
      'NusaSIEM spikes with authentication alerts on `MKT-PC-01` (port TCP/3389). Separate true attack IOCs from normal baseline logs.',
    ),
    telemetry: '[09:10] EVT-4624 FIN-PC-02 rina.finance 10.10.2.12 (Kerberos MFA OK)\n[09:14] EVT-4625 (x48) MKT-PC-01 nadia.mkt 185.220.101.44 (RDP Failed)\n[09:16] EVT-4624 MKT-PC-01 nadia.mkt 185.220.101.44 (RDP Logon Success!)',
    steps: [
      {
        prompt: L('Langkah 1 — Dari 3 log di atas, pola mana yang menjadi bukti kuat (IOC) bahwa penyerang berhasil menembus akun?', 'Step 1 — From the 3 logs above, which pattern proves the attacker broke into the account?'),
        options: [
          {
            id: 'a',
            label: L('48× EVT-4625 gagal diikuti EVT-4624 berhasil dari IP eksternal 185.220.101.44 ke MKT-PC-01', '48× failed EVT-4625 followed by successful EVT-4624 from external IP 185.220.101.44 to MKT-PC-01'),
            correct: true,
            feedback: L('Akurat! Pola puluhan gagal lalu 1 berhasil dari IP asing adalah tanda klasik Brute-Force berhasil.', 'Accurate! Dozens of failures followed by 1 success from an external IP is the textbook Brute-Force breach signature.'),
          },
          {
            id: 'b',
            label: L('EVT-4624 rina.finance dari IP internal 10.10.2.12 dengan MFA terverifikasi', 'EVT-4624 rina.finance from internal IP 10.10.2.12 with verified MFA'),
            correct: false,
            feedback: L('Itu adalah login kerja normal (baseline)! Menandai log sah sebagai ancaman akan merusak akurasi investigasi.', 'That is a normal baseline work login! Flagging benign logs hurts SOC accuracy.'),
          },
        ],
      },
      {
        prompt: L('Langkah 2 — Apa kombinasi mitigasi yang paling tepat setelah bukti dikumpulkan?', 'Step 2 — What is the right remediation combo after collecting evidence?'),
        options: [
          {
            id: 'a',
            label: L('Blokir IP 185.220.101.44 di Firewall, kunci/reset akun nadia.mkt + MFA, dan tutup port RDP 3389 yang terbuka', 'Block 185.220.101.44 at Firewall, lock/rotate nadia.mkt + MFA, and close exposed RDP port 3389'),
            correct: true,
            feedback: L('Tuntas! Anda tidak hanya menghentikan serangan saat ini, tapi juga menutup celah RDP agar tidak terulang.', 'Complete! You stopped the active intruder AND closed the exposed RDP port so it cannot recur.'),
          },
          {
            id: 'b',
            label: L('Biarkan saja karena karyawan masih bisa bekerja', 'Ignore it since the employee can still work'),
            correct: false,
            feedback: L('Penyerang sudah punya sesi aktif di jaringan internal dan bisa menyebar (lateral movement)!', 'The attacker already has an active internal foothold and can move laterally!'),
          },
        ],
      },
    ],
    whyItWorks: L(
      'Korelasi Event ID 4625 (gagal) dan 4624 (berhasil) di SIEM mengungkap serangan brute-force secara objektif. Menutup celah port TCP/3389 + mengaktifkan MFA menghilangkan akar kerentanannya.',
      'Correlating Event ID 4625 (fail) and 4624 (success) objectively confirms brute-force compromise. Closing TCP/3389 + enforcing MFA eliminates the root vulnerability.',
    ),
    conceptSummary: L('Korelasi Log SIEM (EVT-4625/4624), IOC, & Hardening Port RDP 3389', 'SIEM Log Correlation (EVT-4625/4624), IOCs, & RDP Hardening'),
  },

  // === 6. INCIDENT RESPONSE ===
  {
    id: 'lab_ir_picerl',
    domain: 'incident_response',
    difficulty: 'Lanjutan',
    title: L('Urutan Respon Ransomware (PICERL) & Hindari Kesalahan Containment', 'Ransomware Response Order (PICERL) & Avoiding Containment Mistakes', 'ランサムウェア対応手順 (PICERL)', '勒索软件响应顺序 (PICERL) 与避坑'),
    brief: L(
      'EDR mendeteksi proses tidak bertanda tangan `locker_drop.exe` dan Scheduled Task tersembunyi pada `FIN-PC-03` yang mulai mengenkripsi folder lokal.',
      'EDR detects unsigned `locker_drop.exe` and a hidden Scheduled Task on `FIN-PC-03` attempting local file encryption.',
    ),
    telemetry: '[NusaShield EDR] Host: FIN-PC-03 | Process: locker_drop.exe (Unsigned, 88% CPU) | Persistence: SchTask "WinUpdateHelper"',
    steps: [
      {
        prompt: L('Langkah 1 — Mengapa kita harus mengisolasi jaringan host `FIN-PC-03` segera setelah bukti IOC awal tercatat?', 'Step 1 — Why must `FIN-PC-03` be network-isolated immediately after logging initial IOC evidence?'),
        options: [
          {
            id: 'a',
            label: L('Untuk menghentikan penyebaran lateral (lateral movement) ke NAS-01 dan PC Finance lain di VLAN 10', 'To stop lateral movement to NAS-01 and other Finance PCs on VLAN 10'),
            correct: true,
            feedback: L('Tepat! Isolasi host (Containment) membatasi radius dampak agar ransomware tidak mengenkripsi server bersama.', 'Correct! Host isolation (Containment) limits the blast radius so ransomware cannot encrypt shared servers.'),
          },
          {
            id: 'b',
            label: L('Agar karyawan tidak bisa melihat layar PC', 'Just to stop the employee from seeing the screen'),
            correct: false,
            feedback: L('Tujuan utama isolasi jaringan di EDR adalah memutus komunikasi SMB/C2 agar serangan tidak menyebar.', 'The goal of EDR network isolation is cutting SMB/C2 links to halt lateral spread.'),
          },
        ],
      },
      {
        prompt: L('Langkah 2 — Anda sudah mematikan `locker_drop.exe` dan mengkarantina file. Apa yang terjadi jika Anda lupa menghapus Scheduled Task "WinUpdateHelper"?', 'Step 2 — You killed `locker_drop.exe` and quarantined the binary. What happens if you forget to remove Scheduled Task "WinUpdateHelper"?'),
        options: [
          {
            id: 'a',
            label: L('Malware dapat aktif/mengunduh ulang dirinya sendiri saat PC di-restart (Persistence)', 'The malware can re-trigger or re-download itself on reboot (Persistence)'),
            correct: true,
            feedback: L('Brilian! Fase Eradication baru tuntas jika proses, file, DAN mekanisme persistence dibersihkan seluruhnya.', 'Brilliant! Eradication is only complete when the process, binary, AND persistence mechanism are all removed.'),
          },
          {
            id: 'b',
            label: L('Tidak ada pengaruh apa-apa karena file sudah dikarantina', 'Nothing happens once the main file is quarantined'),
            correct: false,
            feedback: L('Scheduled Task sering menjalankan skrip PowerShell untuk mengunduh payload baru dari server C2!', 'Scheduled Tasks frequently run PowerShell downloaders to pull fresh payloads from C2!'),
          },
        ],
      },
    ],
    whyItWorks: L(
      'Alur PICERL memastikan bukti forensik tidak hilang, penyebaran lateral dihentikan lewat isolasi, dan akar persistence dibersihkan sebelum host dikembalikan ke jaringan produksi.',
      'The PICERL workflow preserves forensic evidence, halts lateral spread via isolation, and wipes persistence before returning the host to production.',
    ),
    conceptSummary: L('Kerangka PICERL, Containment Isolasi Host, & Eradication Persistence', 'PICERL Framework, Host Isolation Containment, & Persistence Eradication'),
  },
  {
    id: 'lab_ir_false_positive',
    domain: 'incident_response',
    difficulty: 'Menengah',
    title: L('Triase False Positive: Hindari Mengganggu Operasional Kantor', 'False Positive Triage: Avoid Disrupting Business Operations', '誤検知(False Positive)トリアージ', '误报研判：避免误伤正常办公业务'),
    brief: L(
      'Alert Medium muncul pada `FIN-PC-01`: "PowerShell script executed by IT_Backup_Agent". Log menunjukkan tanda tangan digital PT Nusantara Digital dan jadwal backup resmi pukul 10:00.',
      'A Medium alert fires on `FIN-PC-01`: "PowerShell script executed by IT_Backup_Agent". Logs show valid PT Nusantara Digital signature and scheduled 10:00 backup.',
    ),
    telemetry: '[Event Viewer] Process: backup_sync.ps1 | Signature: Valid (PT Nusantara Digital) | Dest: 10.10.0.30 (TOWER-BK01 Internal)',
    steps: [
      {
        prompt: L('Langkah 1 — Berdasarkan bukti log (tanda tangan valid & tujuan ke server backup internal 10.10.0.30), apa keputusan SOC yang paling tepat?', 'Step 1 — Given valid corporate signature and internal backup server destination 10.10.0.30, what is the right SOC decision?'),
        options: [
          {
            id: 'a',
            label: L('Kumpulkan bukti verifikasi lalu tutup kasus sebagai False Positive (TANPA mengisolasi PC atau mengunci akun)', 'Collect verification evidence and dismiss as False Positive (WITHOUT isolating the PC or locking the account)'),
            correct: true,
            feedback: L('Tepat! Analis SOC profesional selalu memverifikasi konteks sebelum isolasi agar tidak memutus kerja divisi Finance.', 'Correct! Skilled SOC analysts verify context before isolating so Finance operations stay uninterrupted.'),
          },
          {
            id: 'b',
            label: L('Langsung isolasi FIN-PC-01 dan kunci akun Pak Hendra untuk jaga-jaga', 'Immediately isolate FIN-PC-01 and lock Pak Hendra’s account just in case'),
            correct: false,
            feedback: L('Tindakan prematur! Mengisolasi PC bersih & mengunci akun karyawan pada kasus False Positive merusak produktivitas dan memicu komplain.', 'Premature action! Isolating a clean host and locking an employee on a False Positive disrupts work and draws complaints.'),
          },
        ],
      },
    ],
    whyItWorks: L(
      'Tidak semua alert keamanan adalah serangan. Memeriksa digital signature, tujuan IP internal, dan jadwal operasional membedakan True Positive dari False Positive.',
      'Not every security alert is an attack. Verifying digital signatures, internal destination IPs, and maintenance schedules separates True from False Positives.',
    ),
    conceptSummary: L('Analisis False Positive vs True Positive & Dampak Operasional Containment', 'False Positive vs. True Positive Triage & Business Impact'),
  },
];

const LAB_STORAGE_KEY = 'day_in_it_lab_progress_v1';

interface LabRunState {
  selectedDomain: LabDomainId;
  activeScenarioId: string;
  stepIndex: number;
  feedbackText: string;
  feedbackOk: boolean | null;
  mistakesInRun: number;
  completed: boolean;
}

export class TrainingLabController {
  public completedIds = new Set<string>();
  private state: LabRunState = {
    selectedDomain: 'hardware',
    activeScenarioId: LAB_SCENARIOS[0].id,
    stepIndex: 0,
    feedbackText: '',
    feedbackOk: null,
    mistakesInRun: 0,
    completed: false,
  };

  async hydrate(): Promise<void> {
    const saved = await loadState<string[]>(LAB_STORAGE_KEY, []);
    if (Array.isArray(saved)) {
      this.completedIds = new Set(saved.filter((s) => typeof s === 'string'));
    }
  }

  private markCompleted(id: string): void {
    this.completedIds.add(id);
    void saveState(LAB_STORAGE_KEY, [...this.completedIds]);
  }

  selectDomain(domain: LabDomainId): void {
    this.state.selectedDomain = domain;
    const first = LAB_SCENARIOS.find((s) => s.domain === domain);
    if (first) this.startScenario(first.id);
  }

  startScenario(scenarioId: string): void {
    const sc = LAB_SCENARIOS.find((s) => s.id === scenarioId);
    if (!sc) return;
    this.state.selectedDomain = sc.domain;
    this.state.activeScenarioId = sc.id;
    this.state.stepIndex = 0;
    this.state.feedbackText = '';
    this.state.feedbackOk = null;
    this.state.mistakesInRun = 0;
    this.state.completed = false;
  }

  render(
    container: HTMLElement,
    hooks: {
      onAudioClick: () => void;
      onAudioSuccess: () => void;
      onAudioError: () => void;
      onClose?: () => void;
      standaloneModal?: boolean;
    },
  ): void {
    const domainScenarios = LAB_SCENARIOS.filter((s) => s.domain === this.state.selectedDomain);
    const scenario =
      LAB_SCENARIOS.find((s) => s.id === this.state.activeScenarioId) ??
      domainScenarios[0] ??
      LAB_SCENARIOS[0];
    this.state.activeScenarioId = scenario.id;

    const totalCompleted = this.completedIds.size;
    const totalScenarios = LAB_SCENARIOS.length;
    const curStep = scenario.steps[this.state.stepIndex];

    const domainTabsHtml = LAB_DOMAINS.map((d) => {
      const domainCount = LAB_SCENARIOS.filter((s) => s.domain === d.id).length;
      const doneCount = LAB_SCENARIOS.filter((s) => s.domain === d.id && this.completedIds.has(s.id)).length;
      return `
        <button type="button" class="os-tab ${this.state.selectedDomain === d.id ? 'active' : ''}" data-lab-domain="${d.id}">
          ${d.icon} ${i18n.loc(d.label)} <span class="lab-mini-count">${doneCount}/${domainCount}</span>
        </button>
      `;
    }).join('');

    const scenarioListHtml = domainScenarios
      .map((sc) => {
        const isDone = this.completedIds.has(sc.id);
        return `
          <button type="button" class="ticket-item ${sc.id === scenario.id ? 'selected' : ''}" data-lab-pick="${sc.id}">
            <div class="ticket-item-top">
              <span class="ticket-id">${sc.difficulty}</span>
              <span class="os-pill ${isDone ? 'ok' : 'neutral'}">${isDone ? L4('Lulus ✓', 'Passed ✓', '合格 ✓', '已通过 ✓') : L4('Latihan', 'Practice', '演習', '练习')}</span>
            </div>
            <div class="ticket-item-title">${i18n.loc(sc.title)}</div>
          </button>
        `;
      })
      .join('');

    const stageHtml = this.state.completed
      ? `
        <div class="lab-complete-card">
          <div class="lab-complete-head">
            <span>🎓 ${L4('LATIHAN SELESAI!', 'PRACTICE COMPLETE!', '演習クリア！', '实训完成！')}</span>
            <span class="os-pill ok">${L4(`${this.state.mistakesInRun} kesalahan`, `${this.state.mistakesInRun} mistake(s)`, `ミス ${this.state.mistakesInRun}回`, `${this.state.mistakesInRun} 次失误`)}</span>
          </div>
          <div class="ptr-card ptr-card-ok" style="margin-top:8px;">
            <div class="hud-label">${L4('MENGAPA SOLUSI INI BERHASIL', 'WHY THIS SOLUTION WORKS', '解決の理由', '原理解析')}</div>
            <p>${i18n.loc(scenario.whyItWorks)}</p>
          </div>
          <div class="ptr-concept-banner" style="margin-top:8px;">
            <span class="ptr-concept-tag">${L4('KONSEP KUNCI', 'KEY CONCEPT', '重要概念', '核心概念')}</span>
            <strong>${i18n.loc(scenario.conceptSummary)}</strong>
          </div>
          <div class="action-row" style="margin-top:10px;">
            <button type="button" class="btn-secondary os-xs-btn" data-lab-retry>↻ ${L4('Ulangi Skenario Ini', 'Replay Scenario', 'もう一度挑戦', '重新练习')}</button>
          </div>
        </div>
      `
      : curStep
        ? `
        <div class="lab-step-card">
          <div class="lab-step-progress">
            ${L4(`Tahap ${this.state.stepIndex + 1} dari ${scenario.steps.length}`, `Step ${this.state.stepIndex + 1} of ${scenario.steps.length}`, `ステップ ${this.state.stepIndex + 1} / ${scenario.steps.length}`, `第 ${this.state.stepIndex + 1} / ${scenario.steps.length} 步`)}
          </div>
          <div class="lab-step-prompt">${i18n.loc(curStep.prompt)}</div>
          <div class="lab-options">
            ${curStep.options
              .map(
                (opt) => `
              <button type="button" class="btn-secondary lab-opt-btn" data-lab-opt="${opt.id}">
                ${i18n.loc(opt.label)}
              </button>
            `,
              )
              .join('')}
          </div>
          ${
            this.state.feedbackText
              ? `<div class="lab-feedback ${this.state.feedbackOk ? 'ok' : 'err'}">${this.state.feedbackText}</div>`
              : ''
          }
        </div>
      `
        : '';

    const bodyContent = `
      <div class="os-pad os-stack">
        <div class="lab-sandbox-banner">
          <div>
            <strong>🧪 ${L4('TRAINING LAB — ZONA LATIHAN BEBAS RISIKO', 'TRAINING LAB — RISK-FREE PRACTICE SANDBOX', 'トレーニングラボ — リスクゼロ演習室', '实训实验室 — 零风险练习沙盒')}</strong>
            <div class="os-sub">${L4(
              'Eksperimen bebas! Tidak memengaruhi reputasi kantor, stok Inventory, jam kerja, atau tiket aktif. Semua skenario bisa diulang kapan saja.',
              'Experiment freely! Zero impact on office reputation, Inventory stock, office clock, or live tickets. Replay any scenario anytime.',
              '社内評価・在庫・勤務時間に一切影響しません。全シナリオを何度でも繰り返し練習できます。',
              '放心演练！不影响公司声誉、备件库存、办公时间或线上工单，所有案例均可无限次重练。',
            )}</div>
          </div>
          <span class="os-pill ok" style="white-space:nowrap;">${L4(`Progres: ${totalCompleted}/${totalScenarios}`, `Mastered: ${totalCompleted}/${totalScenarios}`, `習得: ${totalCompleted}/${totalScenarios}`, `进度: ${totalCompleted}/${totalScenarios}`)}</span>
        </div>

        <div class="os-tabs" style="margin:0;flex-wrap:wrap;">${domainTabsHtml}</div>

        <div class="ticket-layout">
          <div class="ticket-list">${scenarioListHtml}</div>
          <div class="detail-box">
            <div>
              <span class="ticket-id">${scenario.domain.toUpperCase()} • ${scenario.difficulty}</span>
              <h3 style="font-size:15.5px;color:#f8fafc;margin-top:2px;">${i18n.loc(scenario.title)}</h3>
              <p style="font-size:12.5px;color:#cbd5e1;margin-top:4px;">${i18n.loc(scenario.brief)}</p>
            </div>
            <div class="console-log" style="margin:8px 0;white-space:pre-wrap;">${scenario.telemetry}</div>
            ${stageHtml}
          </div>
        </div>
      </div>
    `;

    if (hooks.standaloneModal) {
      container.className = 'modal-panel lab-modal-panel';
      container.innerHTML = `
        <div class="modal-header">
          <div>
            <div class="modal-eyebrow">${L4('SIMULATOR PRAKTIK IT • TERPISAH DARI KANTOR', 'IT PRACTICE SIMULATOR • ISOLATED FROM OFFICE', 'IT実践シミュレーター・オフィス独立モード', 'IT 实操模拟器 • 独立于办公进度')}</div>
            <h2 class="modal-title">🧪 ${L4('Training Lab IT Support & Cybersecurity', 'IT Support & Cybersecurity Training Lab', 'ITサポート＆セキュリティ演習ラボ', 'IT 支持与网络安全实训实验室')}</h2>
          </div>
          <button type="button" class="modal-close-btn" data-lab-close>${i18n.t('closeEsc')}</button>
        </div>
        <div class="modal-body" style="padding:0;overflow-y:auto;">${bodyContent}</div>
      `;
      container.querySelector('[data-lab-close]')?.addEventListener('click', () => {
        hooks.onAudioClick();
        hooks.onClose?.();
      });
    } else {
      container.innerHTML = bodyContent;
    }

    container.querySelectorAll<HTMLButtonElement>('[data-lab-domain]').forEach((btn) => {
      btn.addEventListener('click', () => {
        hooks.onAudioClick();
        this.selectDomain(btn.dataset.labDomain as LabDomainId);
        this.render(container, hooks);
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-lab-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        hooks.onAudioClick();
        this.startScenario(btn.dataset.labPick!);
        this.render(container, hooks);
      });
    });

    container.querySelector('[data-lab-retry]')?.addEventListener('click', () => {
      hooks.onAudioClick();
      this.startScenario(scenario.id);
      this.render(container, hooks);
    });

    container.querySelectorAll<HTMLButtonElement>('[data-lab-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const optId = btn.dataset.labOpt!;
        const step = scenario.steps[this.state.stepIndex];
        const opt = step?.options.find((o) => o.id === optId);
        if (!opt) return;
        this.state.feedbackText = i18n.loc(opt.feedback);
        this.state.feedbackOk = opt.correct;
        if (opt.correct) {
          hooks.onAudioSuccess();
          if (this.state.stepIndex + 1 >= scenario.steps.length) {
            this.state.completed = true;
            this.markCompleted(scenario.id);
          } else {
            this.state.stepIndex += 1;
          }
        } else {
          hooks.onAudioError();
          this.state.mistakesInRun += 1;
        }
        this.render(container, hooks);
      });
    });
  }
}
