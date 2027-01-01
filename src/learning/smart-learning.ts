import { i18n } from '../i18n';
import type { LocalizedText } from '../types';

export interface SmartLearningTopic {
  id: string;
  badge: LocalizedText;
  title: LocalizedText;
  whatItDoes: LocalizedText;
  commonSymptoms: LocalizedText;
  diagnosticTip: LocalizedText;
  wrongActionRisk?: LocalizedText;
  learnMore: LocalizedText;
}

function L(id: string, en: string, ja?: string, zh?: string): LocalizedText {
  return { id, en, ja: ja ?? en, zh: zh ?? en };
}

export const SMART_LEARNING_TOPICS: Record<string, SmartLearningTopic> = {
  // === 3D REPAIR WORKSPACE HARDWARE COMPONENTS ===
  side_panel: {
    id: 'side_panel',
    badge: L('HARDWARE • CASING', 'HARDWARE • CHASSIS', 'ハードウェア・筐体', '硬件 • 机箱'),
    title: L('Panel Samping Casing (Side Panel)', 'Case Side Panel', 'サイドパネル', '机箱侧板'),
    whatItDoes: L(
      'Melindungi komponen internal dari debu, benturan fisik, serta mengarahkan aliran udara (airflow) pendinginan di dalam casing PC.',
      'Protects internal hardware from dust and physical impact while channeling cooling airflow across components.',
      '内部部品を埃や衝撃から守り、冷却エアフローを整えます。',
      '保护内部硬件免受灰尘和撞击，并引导机箱内部散热风道。',
    ),
    commonSymptoms: L(
      'Jika casing dibiarkan terbuka permanen, debu cepat menumpuk di heatsink dan aliran udara intake-exhaust tidak optimal.',
      'Leaving the case open long-term accelerates dust buildup on heatsinks and disrupts front-to-back airflow.',
      '開けたままにすると埃が溜まりやすくなり、冷却効率が低下します。',
      '长期敞开机箱会加速散热器积灰并破坏前后散热风道。',
    ),
    diagnosticTip: L(
      'Matikan daya PSU terlebih dahulu sebelum membuka panel untuk inspeksi internal, lalu tutup kembali sebelum menyerahkan PC ke user.',
      'Power off the PSU before opening the panel for internal inspection, and close it securely before returning the PC.',
      '内部点検前にPSU電源を切り、作業完了後は必ずパネルを閉じてください。',
      '开箱检查前先关闭电源，维修完成后务必合上侧板。',
    ),
    learnMore: L(
      'Casing kantor modern memakai tekanan udara sedikit positif (positive pressure) agar udara masuk lewat filter debu depan dan keluar melalui exhaust fan belakang.',
      'Modern office chassis rely on slight positive air pressure so intake air passes through front dust filters and exits via the rear exhaust fan.',
      '現代のPC筐体は正圧エアフロー設計により、前面フィルター経由で吸気し背面から排気します。',
      '现代办公机箱采用微正压风道设计，让冷空气经前置防尘网进入并由后置风扇排出。',
    ),
  },
  psu: {
    id: 'psu',
    badge: L('HARDWARE • DAYA', 'HARDWARE • POWER', 'ハードウェア・電源', '硬件 • 电源'),
    title: L('Power Supply Unit (PSU 500W)', 'Power Supply Unit (500W PSU)', '電源ユニット (PSU 500W)', '电源供应器 (500W PSU)'),
    whatItDoes: L(
      'Mengubah arus listrik AC 220V dari stopkontak dinding menjadi arus DC stabil (+12V, +5V, +3.3V) untuk menyuplai motherboard, CPU, dan storage.',
      'Converts 220V AC wall power into regulated DC rails (+12V, +5V, +3.3V) for the motherboard, CPU, and drives.',
      '壁コンセントのAC電力を安定したDC電力（+12V/+5V/+3.3V）へ変換し各部品へ供給します。',
      '将墙面 220V 交流电转换为稳定的直流电轨（+12V/+5V/+3.3V），为主板、CPU 与硬盘供电。',
    ),
    commonSymptoms: L(
      'PC mati total (No Power), lampu standby motherboard padam, kipas tidak berputar sama sekali, atau PC mati mendadak saat beban berat.',
      'Complete No Power, dead motherboard standby LED, zero fan spin, or sudden shutdowns under load.',
      '電源が全く入らない、待機LED消灯、ファン無回転、高負荷時の突然シャットダウン。',
      '完全无法开机、主板待机灯熄灭、风扇不转或高负载时突然断电。',
    ),
    diagnosticTip: L(
      'Urutkan pengecekan dari luar ke dalam: Stopkontak (MCB) → Kabel IEC → Sakelar PSU (I/O) → Rail tegangan +12V/+5VSB. Selalu matikan sakelar (OFF) sebelum menyentuh komponen dalam!',
      'Trace power outside-in: Wall outlet/breaker → IEC power cord → Rear PSU switch → +12V/+5VSB rails. Always switch OFF before touching internal parts!',
      '壁コンセント→電源ケーブル→背面スイッチ→DC電圧の順に確認。内部作業前は必ずOFF！',
      '遵循由外到内排查：墙面插座 → 电源线 → 电源开关 → +12V/+5VSB 电压轨。触碰内部前务必断电！',
    ),
    learnMore: L(
      'Rail +5VSB (5V Standby) menyala begitu sakelar PSU ON meskipun PC belum dinyalakan. Itulah sebabnya menyentuh komponen saat sakelar PSU masih ON berisiko korsleting dan ESD (Electrostatic Discharge).',
      'The +5VSB standby rail stays live whenever the PSU rocker is ON, even if the PC is powered down. That is why touching hardware with PSU ON risks short circuits and ESD.',
      'PSUスイッチがONの間はPC電源OFFでも+5VSB待機電力が通電しているため、必ずスイッチを切る必要があります。',
      '只要电源开关处于 ON，即便电脑未开机，+5VSB 待机电路仍然带电，因此操作内部零件前必须关闭电源开关。',
    ),
  },
  cable_atx24: {
    id: 'cable_atx24',
    badge: L('HARDWARE • KABEL DAYA', 'HARDWARE • POWER CABLE', 'ハードウェア・電源ケーブル', '硬件 • 供电线'),
    title: L('Kabel Power 24-Pin ATX & 8-Pin EPS', '24-Pin ATX & 8-Pin EPS Cables', '24ピンATX / 8ピンEPS電源ケーブル', '24针 ATX 与 8针 EPS 供电线'),
    whatItDoes: L(
      'Jalur daya utama dari PSU ke motherboard (24-Pin ATX) dan daya khusus prosesor (8-Pin EPS/CPU). Tanpa koneksi rapat, sistem tidak akan menyala.',
      'Delivers main power from the PSU to the motherboard (24-Pin ATX) and dedicated CPU power (8-Pin EPS). Loose plugs prevent startup.',
      'PSUからマザーボード(24ピン)とCPU(8ピン)へ主電力を供給する重要ケーブルです。',
      '负责将电源的主电力输送至主板（24针 ATX）及 CPU 专用供电口（8针 EPS）。',
    ),
    commonSymptoms: L(
      'Tombol power ditekan tidak merespons, atau kipas berputar sebentar lalu mati (power cycling) karena konektor longgar.',
      'Power button does nothing, or fans spin briefly and shut off (power cycling) due to a partially seated plug.',
      '電源ボタンを押しても反応なし、またはファンが一瞬回って止まる。',
      '按开机键无反应，或风扇转一下立刻停转（反复重启）。',
    ),
    diagnosticTip: L(
      'Pastikan klip pengunci plastik pada konektor 24-Pin ATX dan 8-Pin EPS sudah terpasang rata hingga berbunyi klik.',
      'Verify that the plastic retention latches on both 24-Pin ATX and 8-Pin EPS plugs sit flush and clicked in.',
      '24ピンATXと8ピンEPSのロック爪が奥までカチッと差し込まれているか確認してください。',
      '检查 24 针和 8 针插头的塑料卡扣是否完全插紧并锁死。',
    ),
    learnMore: L(
      'Pin PS_ON# (biasanya kabel hijau/pin 16) pada konektor 24-Pin ATX adalah sinyal yang dikirim motherboard ke PSU saat tombol power ditekan untuk mengaktifkan seluruh rail daya utama.',
      'Pin 16 (PS_ON#) on the 24-Pin ATX plug carries the signal from the motherboard to wake the PSU main rails when the power button is pressed.',
      '24ピンATXのPS_ON#信号が電源ボタン押下時にPSUを起動させる役割を担います。',
      '24 针接口上的 PS_ON# 信号负责在按下开机键时通知电源启动全部主电压轨。',
    ),
  },
  motherboard: {
    id: 'motherboard',
    badge: L('HARDWARE • SISTEM UTAMA', 'HARDWARE • MAINBOARD', 'ハードウェア・基盤', '硬件 • 主板'),
    title: L('Motherboard Q670M (Chipset DDR4)', 'Q670M Motherboard (DDR4)', 'マザーボード Q670M (DDR4)', 'Q670M 主板 (DDR4)'),
    whatItDoes: L(
      'Papan sirkuit utama (PCB) yang menghubungkan CPU, RAM, SSD, GPU, dan perangkat I/O serta menjalankan BIOS/UEFI saat proses POST.',
      'The central circuit board linking CPU, RAM, storage, GPU, and I/O ports, running BIOS/UEFI during POST startup.',
      'CPU・RAM・SSD・GPUを統合し、起動時にBIOS/UEFIのPOST検査を実行する中枢基板です。',
      '连接 CPU、内存、硬盘、显卡和外设的核心电路板，并在开机时执行 BIOS/UEFI POST 自检。',
    ),
    commonSymptoms: L(
      'Gagal POST, kode beep error, port USB/LAN mati, atau pesan ketidakcocokan memori/boot device.',
      'POST failure, diagnostic beep codes, dead USB/LAN ports, or memory/boot-device errors.',
      'POST失敗、ビープ音エラー、USB/LAN無反応、メモリ・起動ディスク認識不良。',
      '无法通过 POST 自检、蜂鸣报警、USB/网口失灵或内存/启动盘识别失败。',
    ),
    diagnosticTip: L(
      'Dengarkan bunyi POST Beep dan cek spesifikasi chipset (misal dukungan DDR4 vs DDR5) sebelum memasang komponen pengganti.',
      'Listen for POST beep codes and verify board specs (e.g. DDR4 vs. DDR5 support) before installing replacement parts.',
      'POSTビープ音と基板仕様（DDR4対応など）を確認してから部品を装着しましょう。',
      '留意开机 POST 蜂鸣码，并在更换硬件前核对主板规格（如 DDR4 兼容性）。',
    ),
    learnMore: L(
      'POST (Power-On Self-Test) adalah pemeriksaan otomatis oleh BIOS/UEFI setiap PC dinyalakan: mengecek CPU, RAM, VGA, lalu mencari bootloader sistem operasi di SSD.',
      'POST (Power-On Self-Test) is the automatic BIOS/UEFI hardware check at boot: verifying CPU, RAM, and display before handing off to the OS bootloader.',
      'POSTは起動時にBIOS/UEFIがCPU・RAM・映像・起動ディスクを順に検査する自己診断です。',
      'POST（加电自检）是 BIOS/UEFI 在开机时依次检测 CPU、内存、显示与引导盘的自动化诊断流程。',
    ),
  },
  ram_a2: {
    id: 'ram_a2',
    badge: L('HARDWARE • MEMORI', 'HARDWARE • MEMORY', 'ハードウェア・メモリ', '硬件 • 内存'),
    title: L('RAM DIMM (Random Access Memory)', 'RAM DIMM Module', 'RAMメモリモジュール', 'RAM 内存条'),
    whatItDoes: L(
      'Menyimpan data dan instruksi program yang sedang aktif secara sementara dengan kecepatan sangat tinggi agar CPU dapat memprosesnya cepat.',
      'Temporarily holds active OS and application data at high speed so the CPU can access it without waiting on slower storage.',
      '実行中のOSやアプリのデータを高速に一時保持し、CPU処理を円滑にします。',
      '高速临时存放正在运行的系统和程序数据，让 CPU 快速读取处理。',
    ),
    commonSymptoms: L(
      'PC menyala tapi layar gelap (No Display), terdengar 3× bunyi beep panjang, atau Blue Screen (BSOD) acak saat bekerja.',
      'PC powers on with No Display, 3 POST beep codes, or random Blue Screens (BSOD) during use.',
      '電源は入るが画面が映らない、3回のビープ音、作業中のランダムなBSOD。',
      '主机通电但黑屏无显示、开机 3 声蜂鸣报警或日常使用随机蓝屏。',
    ),
    diagnosticTip: L(
      'Matikan PSU dulu! Cek apakah klip pengunci slot A2/B2 terbuka atau pin emas tidak duduk rata. Coba reseat dulu sebelum memutuskan ganti RAM.',
      'Power OFF first! Check if A2/B2 retention latches are unseated. Always try reseating the stick before replacing RAM.',
      '電源OFF後にスロットの爪が締まっているか確認。交換前にまず挿し直し(リシート)を試しましょう。',
      '先断电！检查插槽卡扣是否松开，优先尝试重新插紧内存，再判断是否需要更换。',
    ),
    learnMore: L(
      'Konfigurasi Dual-Channel (slot A2 + B2) menggandakan lebar jalur data memori. Jika satu modul rusak (parity error) atau beda generasi (DDR5 di slot DDR4), sistem akan menolak POST.',
      'Dual-Channel mode (slots A2 + B2) doubles memory bandwidth. A defective IC or wrong generation (DDR5 in a DDR4 slot) halts POST immediately.',
      'デュアルチャネル(A2+B2)は帯域を倍増させます。チップ不良やDDR5誤装着があるとPOSTが停止します。',
      '双通道配置（A2 + B2）可翻倍内存带宽；若某根内存损坏或代际不匹配，主板将直接中止自检。',
    ),
  },
  ram_b2: {
    id: 'ram_b2',
    badge: L('HARDWARE • MEMORI', 'HARDWARE • MEMORY', 'ハードウェア・メモリ', '硬件 • 内存'),
    title: L('RAM DIMM Slot B2 (Dual-Channel)', 'RAM DIMM Slot B2', 'RAMスロット B2', '内存插槽 B2'),
    whatItDoes: L(
      'Slot pasangan Dual-Channel dari A2 untuk memaksimalkan performa memori workstation. Wajib memakai generasi RAM yang sama (DDR4).',
      'Pairs with slot A2 for Dual-Channel memory bandwidth. Must match the motherboard generation (DDR4).',
      'A2と対になりデュアルチャネル動作を構成するスロットです。同一世代(DDR4)が必要です。',
      '与 A2 槽组成双通道内存架构，必须安装与主板匹配的 DDR4 规格内存。',
    ),
    commonSymptoms: L(
      '3× POST beep, layar tidak tampil, atau kapasitas RAM terbaca setengah di sistem operasi.',
      '3× POST beeps, blank display, or OS reporting only half of installed RAM capacity.',
      '3回ビープ音、画面無出力、またはOS上でメモリ容量が半分しか認識されない。',
      '开机 3 声蜂鸣、黑屏无显示或系统仅识别出一半内存容量。',
    ),
    diagnosticTip: L(
      'Jika inspeksi menunjukkan RAM rusak (FAULTY) atau tidak kompatibel (DDR5), lepas modul B2 lalu pasang spare DDR4 8GB dari Inventory.',
      'If inspection confirms a FAULTY or incompatible (DDR5) stick, eject slot B2 and install a spare DDR4 8GB module from Inventory.',
      '不良またはDDR5不適合が確認されたらB2を取り外し、在庫のDDR4 8GBを装着してください。',
      '若检测确认内存损坏或误装 DDR5，请拔出 B2 内存并从库存安装 DDR4 8GB 备件。',
    ),
    learnMore: L(
      'Teknisi IT sering melakukan teknik "isolation test" — menguji satu keping RAM pada satu waktu untuk memastikan apakah sumber masalah ada di modul RAM atau di slot motherboard.',
      'IT technicians use stick-by-stick isolation testing to determine whether a fault lies in the RAM module itself or the motherboard DIMM slot.',
      '1枚ずつ抜き差しして切り分けることで、メモリ本体の故障かスロット故障かを正確に判定できます。',
      '运维工程师常用单根替换隔离法，准确区分是内存条损坏还是主板插槽故障。',
    ),
  },
  cpu_cooler: {
    id: 'cpu_cooler',
    badge: L('HARDWARE • PENDINGINAN', 'HARDWARE • THERMAL', 'ハードウェア・冷却', '硬件 • 散热'),
    title: L('CPU, Heatsink & Kipas (CPU_FAN)', 'CPU, Heatsink & Fan (CPU_FAN)', 'CPU・ヒートシンク・ファン', 'CPU 散热器与风扇'),
    whatItDoes: L(
      'Menyerap panas dari prosesor (CPU) melalui pasta termal ke sirip logam heatsink, lalu membuangnya dengan kipas PWM 4-Pin agar suhu tetap aman (<75°C).',
      'Transfers heat from the CPU through thermal paste into aluminum fins and dissipates it via a 4-Pin PWM fan to keep temps safe (<75°C).',
      'CPUの熱をヒートシンクへ伝え、4ピンPWMファンで冷却して過熱(サーマルスロットリング)を防ぎます。',
      '通过导热硅脂与金属鳍片吸收 CPU 热量，并由 4 针 PWM 风扇排出，防止高温降频。',
    ),
    commonSymptoms: L(
      'PC terasa sangat lambat (thermal throttling), suhu CPU >85–95°C di HWMonitor, kipas berisik atau 0 RPM, dan PC mendadak mati sendiri.',
      'Severe slowdown (thermal throttling), CPU temp >85–95°C in HWMonitor, 0 RPM fan alert, or sudden thermal shutdown.',
      '動作が極端に重い、温度85°C以上、ファン0 RPM警告、突然の熱保護シャットダウン。',
      '电脑严重卡顿（过热降频）、温度超过 85°C、风扇 0 RPM 告警或高温保护自动关机。',
    ),
    diagnosticTip: L(
      'Periksa dua hal utama dulu: apakah kabel 4-Pin CPU_FAN terlepas dari header motherboard, dan apakah sirip heatsink tersumbat debu tebal.',
      'Check two essentials first: is the 4-Pin CPU_FAN header plugged in, and are the heatsink fins clogged with dust?',
      'まず4ピンCPU_FAN端子の抜けと、ヒートシンクの埃詰まりを確認しましょう。',
      '优先检查两点：4 针 CPU_FAN 供电线是否松脱，以及散热鳍片是否严重积灰。',
    ),
    learnMore: L(
      'Thermal Throttling adalah mekanisme pengaman otomatis di mana CPU menurunkan kecepatan clock (GHz) secara drastis saat suhu melampaui batas agar silikon tidak terbakar.',
      'Thermal throttling is an automatic safety feature where the CPU slashes clock speed (GHz) at high temperatures to prevent permanent silicon damage.',
      'サーマルスロットリングは高温時にCPUクロックを下げて破損を防ぐ安全機能です。',
      '过热降频是 CPU 在温度逼近阈值时自动降低主频以防止芯片烧毁的自我保护机制。',
    ),
  },
  gpu: {
    id: 'gpu',
    badge: L('HARDWARE • GRAFIS', 'HARDWARE • GRAPHICS', 'ハードウェア・GPU', '硬件 • 显卡'),
    title: L('Kartu Grafis Diskrit (GPU PCIe)', 'Discrete GPU (PCIe)', '独立グラフィックボード (GPU)', '独立显卡 (PCIe GPU)'),
    whatItDoes: L(
      'Memproses tampilan grafis, desain, dan akselerasi visual 3D melalui slot PCIe x16 pada workstation kreatif/marketing.',
      'Handles display rendering, design workloads, and 3D acceleration via the PCIe x16 slot on creative workstations.',
      'PCIe x16スロット経由で映像出力やデザイン・3D描画処理を高速化します。',
      '通过 PCIe x16 插槽承担图形渲染、设计与 3D 加速任务，常见于设计/市场部工作站。',
    ),
    commonSymptoms: L(
      'Artefak visual di layar, No Signal jika kabel monitor dicolok ke port motherboard yang salah, atau kipas GPU macet.',
      'Screen artifacts, No Signal when the display cable is plugged into the wrong port, or stalled GPU fans.',
      '画面の乱れ、映像ケーブル誤接続による無信号、GPUファン停止。',
      '画面花屏、视频线误插主板接口导致无信号，或显卡风扇停转。',
    ),
    diagnosticTip: L(
      'Pastikan kartu duduk rapat di slot PCIe dan kabel HDMI/DP monitor terhubung ke port GPU (bukan port motherboard) jika GPU diskrit terpasang.',
      'Verify the card is firmly seated in PCIe and the monitor HDMI/DP cable plugs into the GPU output rather than the motherboard.',
      'PCIeスロットへの固定状態と、映像ケーブルがGPU側ポートに挿さっているか確認しましょう。',
      '确认显卡插紧在 PCIe 槽中，且显示器视频线接在独立显卡输出口上。',
    ),
    learnMore: L(
      'Pada PC dengan GPU diskrit, BIOS biasanya menonaktifkan output video onboard motherboard secara otomatis — kesalahan klasik pemula adalah mencolok kabel HDMI ke port atas motherboard.',
      'When a discrete GPU is installed, BIOS typically disables onboard video output — a classic rookie mistake is plugging HDMI into the motherboard I/O instead of the GPU.',
      '独立GPU搭載機ではオンボード映像が無効になるため、GPU側端子へ接続するのが基本です。',
      '安装独立显卡后主板常会自动禁用核显输出，将视频线误插主板接口是新手常见误区。',
    ),
  },
  ssd_m2: {
    id: 'ssd_m2',
    badge: L('HARDWARE • STORAGE', 'HARDWARE • STORAGE', 'ハードウェア・ストレージ', '硬件 • 存储'),
    title: L('SSD M.2 NVMe (Sistem Operasi)', 'M.2 NVMe SSD (OS Drive)', 'M.2 NVMe SSD (OS起動ドライブ)', 'M.2 NVMe 固态硬盘'),
    whatItDoes: L(
      'Media penyimpanan super cepat berbasis jalur PCIe yang menyimpan sistem operasi NusaOS, aplikasi kantor, dan berkas kerja.',
      'High-speed PCIe flash storage holding the NusaOS operating system, office applications, and local work files.',
      'PCIe接続の超高速ストレージで、OSや業務アプリ、ローカルデータを保存します。',
      '基于 PCIe 通道的高速闪存盘，存放操作系统、办公软件与本地文档。',
    ),
    commonSymptoms: L(
      'Pesan "No Bootable Device Found", masuk langsung ke BIOS, atau peringatan kesehatan S.M.A.R.T. kritis.',
      '"No Bootable Device Found" at boot, dropping straight into BIOS, or critical S.M.A.R.T. health warnings.',
      '「No Bootable Device」表示、BIOS画面直行、S.M.A.R.T.健康度警告。',
      '开机提示“No Bootable Device Found”、直接进入 BIOS 或 S.M.A.R.T. 健康告警。',
    ),
    diagnosticTip: L(
      'Periksa sekrup dudukan M.2 terlebih dahulu (apakah kendor). Jika drive terdeteksi rusak (FAULTY/SMART fail), baru ganti dengan SSD NVMe 1TB dari Inventory.',
      'Check if the M.2 drive is simply unseated first. Only replace with a spare 1TB NVMe SSD from Inventory if confirmed FAULTY.',
      'まずM.2の緩みを確認し、故障(FAULTY)判定が出た場合のみ在庫SSDへ交換しましょう。',
      '先检查 M.2 硬盘是否松动，仅在确认损坏 (FAULTY) 时再更换库存 NVMe 固态硬盘。',
    ),
    learnMore: L(
      'S.M.A.R.T. (Self-Monitoring, Analysis and Reporting Technology) memantau sisa umur sel flash SSD (wear level) dan bad sectors agar tim IT bisa mem-backup data sebelum drive mati total.',
      'S.M.A.R.T. monitors SSD flash wear levels and media errors so IT can back up data and replace failing drives before total loss.',
      'S.M.A.R.T.はSSDの寿命や不良セクタを監視し、故障前の予防交換を可能にします。',
      'S.M.A.R.T. 自我监测技术可持续追踪闪存磨损与坏块，帮助 IT 在硬盘彻底损坏前备份更换。',
    ),
  },
  ssd_sata: {
    id: 'ssd_sata',
    badge: L('HARDWARE • STORAGE', 'HARDWARE • STORAGE', 'ハードウェア・ストレージ', '硬件 • 存储'),
    title: L('SSD / HDD SATA 2.5"', '2.5" SATA SSD / HDD', '2.5インチ SATA SSD/HDD', '2.5 寸 SATA 硬盘'),
    whatItDoes: L(
      'Penyimpanan internal yang membutuhkan dua kabel terpisah: kabel SATA Data (ke motherboard) dan kabel SATA Power (dari PSU).',
      'Internal drive requiring two separate connections: a SATA Data cable to the motherboard and a SATA Power plug from the PSU.',
      'マザーボードへのSATAデータ線とPSUからのSATA電源線の2本で動作するストレージです。',
      '需要同时连接主板 SATA 数据线和电源 SATA 供电线的内部存储设备。',
    ),
    commonSymptoms: L(
      'Drive tidak terdeteksi di BIOS, error "Boot Device Not Found", atau file proyek tidak terbaca.',
      'Drive missing in BIOS, "Boot Device Not Found", or missing secondary data partition.',
      'BIOSでドライブ未検出、起動デバイスエラー、データドライブ消失。',
      'BIOS 中检测不到硬盘、提示无启动设备或数据分区丢失。',
    ),
    diagnosticTip: L(
      'Selalu cek kedua ujung kabel SATA Data dan SATA Power sebelum menyimpulkan drive rusak.',
      'Always verify both SATA Data and SATA Power connectors before declaring the drive dead.',
      'ドライブ故障と判断する前に、SATAデータ線と電源線の両方が挿さっているか確認しましょう。',
      '判定硬盘损坏前，务必检查 SATA 数据线和供电线是否均已插牢。',
    ),
    learnMore: L(
      'Kabel SATA Data tidak memiliki pengunci sekuat PCIe, sehingga mudah bergeser saat PC dipindahkan atau dibersihkan.',
      'Standard SATA Data connectors can easily work loose when a PC tower is moved or cleaned.',
      'SATAケーブルは移動や清掃時の振動で抜けやすいため、まず接続確認が基本です。',
      'SATA 数据线在搬动或清理机箱时较容易松脱，因此物理连接检查往往是最快定位手段。',
    ),
  },
  cable_sata: {
    id: 'cable_sata',
    badge: L('HARDWARE • KABEL DATA', 'HARDWARE • DATA CABLE', 'ハードウェア・ケーブル', '硬件 • 数据线'),
    title: L('Kabel Data SATA', 'SATA Data Cable', 'SATAデータケーブル', 'SATA 数据线'),
    whatItDoes: L(
      'Menghubungkan jalur transfer data antara SSD/HDD SATA 2.5" dan port SATA pada motherboard.',
      'Carries the data signal between a 2.5" SATA SSD/HDD and a motherboard SATA port.',
      'SATAドライブとマザーボード間のデータ通信を担うケーブルです。',
      '连接 2.5 寸 SATA 硬盘与主板 SATA 接口的数据传输线。',
    ),
    commonSymptoms: L(
      'Drive berputar/berdaya tetapi tidak muncul sama sekali di BIOS atau Windows Disk Management.',
      'Drive receives power yet never appears in BIOS or Windows Disk Management.',
      '通電はしているがBIOSやOSからドライブが見えない。',
      '硬盘已通电，但在 BIOS 或磁盘管理中完全不可见。',
    ),
    diagnosticTip: L(
      'Jika kabel SATA terlepas, pasang kembali hingga rapat — tidak perlu mengganti SSD.',
      'If the SATA cable is unplugged, simply reconnect it firmly — no drive swap needed.',
      '抜けているだけなら挿し直すだけで復旧し、SSD交換は不要です。',
      '若仅是数据线松脱，插回即可恢复，无需更换硬盘。',
    ),
    learnMore: L(
      'Kabel SATA III mendukung kecepatan hingga 6 Gbps (~550 MB/s). Konektor berbentuk huruf "L" mencegah pemasangan terbalik.',
      'SATA III cables support up to 6 Gbps (~550 MB/s) and use an L-shaped key so they cannot be plugged in upside down.',
      'SATA IIIは最大6Gbpsに対応し、L字型キーで逆挿しを防止します。',
      'SATA III 理论带宽达 6 Gbps，L 型防呆接口可防止插反。',
    ),
  },
  front_panel: {
    id: 'front_panel',
    badge: L('HARDWARE • KONEKTOR', 'HARDWARE • HEADER', 'ハードウェア・端子', '硬件 • 跳线'),
    title: L('Konektor Front Panel (PWR_SW)', 'Front Panel Header (PWR_SW)', 'フロントパネル端子 (PWR_SW)', '机箱前面板跳线 (PWR_SW)'),
    whatItDoes: L(
      'Menghubungkan tombol Power, Reset, dan LED indikator di bagian depan casing ke pin header F_PANEL di motherboard.',
      'Connects the chassis Power button, Reset switch, and status LEDs to the motherboard F_PANEL pin header.',
      'ケース前面の電源ボタン・リセット・LEDをマザーボードのF_PANELピンへ接続します。',
      '将机箱前置电源键、重启键及指示灯连接到主板 F_PANEL 排针。',
    ),
    commonSymptoms: L(
      'Lampu standby motherboard menyala dan PSU sehat, tetapi menekan tombol Power depan tidak menimbulkan reaksi apa pun.',
      'Motherboard standby LED is lit and PSU is healthy, yet pressing the front Power button does nothing.',
      'PSUと待機LEDは正常なのに、前面電源ボタンを押しても起動しない。',
      '电源与主板待机灯正常，但按下机箱开机键完全无反应。',
    ),
    diagnosticTip: L(
      'Periksa pin kecil PWR_SW di pojok kanan bawah motherboard; pin ini sering terlepas tidak sengaja saat merapikan kabel.',
      'Inspect the tiny PWR_SW header at the bottom-right of the motherboard; it often slips off during cable routing.',
      'マザーボード右下の小さなPWR_SWピンが抜けていないか確認してください。',
      '检查主板右下角细小的 PWR_SW 排针，理线时最容易误碰脱落。',
    ),
    learnMore: L(
      'Tombol power PC bekerja sebagai sakelar sesaat (momentary switch) yang menghubungkan dua pin PWR_SW selama sepersekian detik — tidak sensitif polaritas (+/-), berbeda dengan pin LED.',
      'The power button is a simple momentary switch bridging two PWR_SW pins — unlike LED pins, it is not polarity-sensitive.',
      '電源スイッチは瞬間接点のため極性(+/-)を問いませんが、LEDピンは極性合わせが必要です。',
      '开机键本质是瞬时短接开关，不区分正负极（不同于指示灯 LED 排针）。',
    ),
  },
  case_fan: {
    id: 'case_fan',
    badge: L('HARDWARE • AIRFLOW', 'HARDWARE • AIRFLOW', 'ハードウェア・排気', '硬件 • 机箱风扇'),
    title: L('Fan Casing Belakang (Exhaust 120mm)', 'Rear Case Exhaust Fan (120mm)', 'リアケース排気ファン', '机箱后置排风风扇'),
    whatItDoes: L(
      'Membuang udara panas yang menumpuk di sekitar CPU dan VRM motherboard keluar dari bagian belakang casing.',
      'Expels trapped warm air around the CPU and motherboard VRMs out the back of the chassis.',
      'CPUやVRM周辺にこもった熱気をケース背面から外へ排出します。',
      '将聚集在 CPU 与主板供电模块周围的热空气排出机箱外部。',
    ),
    commonSymptoms: L(
      'Suhu interior PC naik bertahap saat jam kerja siang, bunyi dengungan bearing rusak, atau baling-baling tidak berputar.',
      'Gradually rising internal temps during long shifts, rattling bearing noise, or a stalled fan blade.',
      '長時間稼働での温度上昇、ベアリング異音、ファン停止。',
      '长时间运行后机箱内温度攀升、轴承异响或扇叶停转。',
    ),
    diagnosticTip: L(
      'Inspeksi putaran dan suara fan. Ganti dengan 120mm PWM Fan dari Inventory hanya jika statusnya FAULTY.',
      'Inspect fan spin and bearing noise. Replace with a 120mm PWM Fan from Inventory only if confirmed FAULTY.',
      '回転と異音を点検し、故障(FAULTY)の場合のみ交換しましょう。',
      '检查风扇转速与异响，确认损坏 (FAULTY) 后再从库存更换 120mm PWM 风扇。',
    ),
    learnMore: L(
      'Kipas 4-Pin PWM (Pulse Width Modulation) memungkinkan motherboard mengatur kecepatan RPM secara otomatis sesuai sensor suhu sehingga kantor tetap senyap.',
      '4-Pin PWM (Pulse Width Modulation) fans let the motherboard automatically scale RPM based on temperature sensors to keep the office quiet.',
      '4ピンPWMファンは温度に応じて回転数を自動制御し、静音性と冷却を両立します。',
      '4 针 PWM 风扇可根据温度传感器自动调节转速，兼顾散热与办公静音。',
    ),
  },
  cable_display: {
    id: 'cable_display',
    badge: L('HARDWARE • DISPLAY', 'HARDWARE • DISPLAY', 'ハードウェア・映像線', '硬件 • 显示线缆'),
    title: L('Kabel Display (HDMI / DisplayPort)', 'Display Cable (HDMI / DisplayPort)', '映像ケーブル (HDMI/DP)', '显示器视频线 (HDMI/DP)'),
    whatItDoes: L(
      'Mengirimkan sinyal video digital (dan audio) dari kartu grafis / PC ke monitor meja kerja.',
      'Carries digital video (and audio) signals from the PC or GPU to the workstation monitor.',
      'PC・GPUからモニターへデジタル映像・音声信号を伝送します。',
      '将电脑或显卡输出的数字视频（及音频）信号传输至显示器。',
    ),
    commonSymptoms: L(
      'Layar menampilkan "No Signal", layar berkedip (flickering), atau warna tidak normal meski PC menyala normal (1× POST beep).',
      '"No Signal" on screen, intermittent flickering, or distorted colors even though the PC boots normally (1× POST beep).',
      'PCは正常起動しているのに「信号なし」、画面のちらつき、色異常が発生。',
      '主机正常启动（1 声自检），但屏幕显示“无信号”、闪烁或偏色。',
    ),
    diagnosticTip: L(
      'Jika PC sudah bunyi 1× POST beep (sehat) tapi layar gelap, periksa kabel HDMI/DP dan input source monitor dulu sebelum membongkar RAM!',
      'If the PC gives a healthy 1× POST beep yet shows No Signal, check the HDMI/DP cable and monitor input before pulling RAM!',
      '正常起動ビープがあるのに画面が暗い場合は、RAMより先に映像ケーブルと入力切替を疑いましょう。',
      '若主机自检正常却黑屏，先检查视频线与显示器信号源，不要盲目拆内存！',
    ),
    learnMore: L(
      'DisplayPort memiliki klip pengunci mekanis yang harus ditekan saat mencabut; menarik paksa tanpa menekan klip dapat merusak pin port.',
      'DisplayPort plugs include a mechanical latch that must be pressed before unplugging; yanking without releasing it can damage the port.',
      'DisplayPortにはロック爪があり、押しながら抜かないと端子破損の原因になります。',
      'DisplayPort 接头带有机械锁扣，拔出时需按下释放，强行拉扯会损坏接口。',
    ),
  },
  monitor: {
    id: 'monitor',
    badge: L('HARDWARE • UJI POST', 'HARDWARE • POST TEST', 'ハードウェア・テスト', '硬件 • 测试显示器'),
    title: L('Monitor Uji & Verifikasi POST', 'Bench Test Monitor & POST', '診断用モニター・POST検証', '维修台测试显示器'),
    whatItDoes: L(
      'Menampilkan output BIOS/POST dan status boot NusaOS untuk memverifikasi apakah perbaikan hardware berhasil sepenuhnya.',
      'Displays BIOS/POST output and NusaOS boot status so you can verify that hardware repairs succeeded.',
      'BIOS/POST出力とOS起動を確認し、修理の完了を検証します。',
      '显示 BIOS/POST 自检信息与系统启动状态，用于验证硬件修复是否彻底成功。',
    ),
    commonSymptoms: L(
      'Menampilkan pesan error BIOS seperti "CPU Fan Error", "No Bootable Device", atau tetap "No Signal" jika perbaikan belum tuntas.',
      'Shows BIOS errors like "CPU Fan Error", "No Bootable Device", or stays "No Signal" if a fault remains.',
      '「CPU Fan Error」や「No Bootable Device」等のBIOSエラーを表示します。',
      '若故障未排除，会显示“CPU Fan Error”“无启动盘”或持续“无信号”。',
    ),
    diagnosticTip: L(
      'Setelah selesai memperbaiki komponen, nyalakan kembali sakelar PSU (ON) lalu jalankan Uji POST & Boot di monitor ini.',
      'After completing internal fixes, switch the PSU back ON and run the POST & Boot test on this monitor.',
      '修理後はPSUスイッチをONに戻し、このモニターでPOST起動テストを実行してください。',
      '修复完成后请打开电源开关，并在此显示器上执行 POST 与启动测试。',
    ),
    learnMore: L(
      'Selalu lakukan verifikasi end-to-end (POST + Boot OS + cek suhu/RAM) sebelum menutup tiket agar masalah tidak kambuh saat dipakai karyawan.',
      'Always perform end-to-end verification (POST + OS boot + thermal/RAM check) before closing a ticket to prevent repeat failures.',
      'チケット完了前に必ず起動・温度・認識の総合検証を行い、再発を防ぎます。',
      '结单前务必完成端到端开机与温度/内存验证，防止故障复发。',
    ),
  },

  // === DEVICE PANELS & SERVER ROOM ===
  device_printer: {
    id: 'device_printer',
    badge: L('PERANGKAT • PRINTER MFP', 'DEVICE • MFP PRINTER', '機器・複合機', '设备 • 复合打印机'),
    title: L('Printer MFP & Layanan Print Spooler', 'MFP Printer & Print Spooler', '複合機とプリントスプーラー', '多功能打印机与打印队列'),
    whatItDoes: L(
      'MFP (Multi-Function Printer) melayani cetak jaringan kantor lewat IP lokal, sementara Print Spooler di Windows mengatur antrean dokumen sebelum dikirim ke printer.',
      'Networked MFPs serve office printing over LAN IP, while the Windows Print Spooler queues documents before sending them to the printer.',
      '社内LAN経由で印刷を処理する複合機と、印刷ジョブを管理するPrint Spoolerサービスです。',
      '网络复合机通过局域网 IP 提供共享打印，Print Spooler 服务负责管理待打印队列。',
    ),
    commonSymptoms: L(
      'Paper jam (kertas tersangkut di Tray/Front/Rear Duplexer), dokumen nyangkut di antrean spooler, atau status Printer Offline.',
      'Paper jams in Tray/Front/Rear Duplexer bays, stuck jobs in the Print Spooler, or Printer Offline alerts.',
      '給紙トレイや背面での紙詰まり、スプーラー詰まり、プリンターオフライン状態。',
      '进纸盒或双面器卡纸、打印队列卡死或打印机显示脱机。',
    ),
    diagnosticTip: L(
      'SOP K3: Matikan daya printer dulu → buka kompartemen → tarik kertas macet perlahan → tutup semua pintu → bersihkan Print Spooler → nyalakan & Test Page.',
      'Safety SOP: Power OFF first → open bays → gently pull jammed paper → close all doors → flush Print Spooler → power ON & run Test Page.',
      '手順：電源OFF→カバー開放→紙除去→扉閉鎖→スプーラークリア→電源ON→テスト印刷。',
      '安全流程：先断电 → 开仓取纸 → 关紧舱门 → 清理打印队列 → 通电打印测试页。',
    ),
    learnMore: L(
      'Jika antrean dokumen korup tidak dibersihkan di layanan Print Spooler (spoolsv.exe), printer akan tetap macet atau mencetak halaman kosong meski kertas fisik sudah bersih.',
      'If corrupted print jobs are not purged from the Print Spooler (spoolsv.exe), the printer stays stalled even after physical paper jams are cleared.',
      '物理的な紙詰まりを直しても、破損ジョブがスプーラーに残っていると印刷は再開しません。',
      '即使取出卡纸，若不重启 Print Spooler 清理损坏任务，打印机仍会卡住无法继续打印。',
    ),
  },
  device_lan: {
    id: 'device_lan',
    badge: L('JARINGAN • LAN & VLAN', 'NETWORK • LAN & VLAN', 'ネットワーク・LAN/VLAN', '网络 • 局域网与 VLAN'),
    title: L('Port LAN, Switch & Segmentasi VLAN', 'LAN Port, Switch & VLANs', 'LANポート・スイッチ・VLAN', '网口、交换机与 VLAN 隔离'),
    whatItDoes: L(
      'Menghubungkan PC ke Core Switch SW-01 dengan kabel Cat6 RJ45 dan memisahkan lalu lintas antar departemen menggunakan VLAN (Virtual LAN).',
      'Connects PCs to Core Switch SW-01 via Cat6 RJ45 cabling and isolates department traffic using VLANs (Virtual LANs).',
      'Cat6ケーブルでコアスイッチに接続し、VLANで部署ごとの通信を論理分離します。',
      '通过六类网线连接核心交换机 SW-01，并利用 VLAN 将不同部门流量逻辑隔离。',
    ),
    commonSymptoms: L(
      'Ikon jaringan silang merah (No Link), IP berubah menjadi APIPA (169.254.x.x), atau tidak bisa ping gateway/server divisi.',
      'Red X / No Link icon, APIPA address (169.254.x.x), or inability to ping the gateway/department server.',
      'リンク断、APIPA (169.254.x.x) 取得、ゲートウェイや社内サーバーへのPing失敗。',
      '网络图标红叉无连接、获取到 169.254.x.x (APIPA) 地址或无法 ping 通网关。',
    ),
    diagnosticTip: L(
      'Cek berurutan dari Layer 1 ke Layer 3: kondisi kabel Cat6 (uji di Crimping Bench T568B) → status Port Switch & VLAN (Finance=10, HRD=15, Marketing=20) → IP/DNS.',
      'Troubleshoot Layer 1 → Layer 3: Cat6 cable integrity (T568B) → Switch Port & VLAN tag (Finance=10, HRD=15, Marketing=20) → IP/DNS config.',
      '物理層(ケーブル)→データリンク層(ポート/VLAN)→ネットワーク層(IP/DNS)の順に切り分けます。',
      '按 OSI 由下而上排查：物理网线 (T568B) → 交换机端口与 VLAN → IP 与 DNS 配置。',
    ),
    learnMore: L(
      'Jika PC mendapat IP 169.254.x.x (APIPA), artinya PC tidak menerima jawaban dari server DHCP — biasanya karena port switch salah VLAN, kabel putus, atau layanan DHCP server berhenti.',
      'An APIPA address (169.254.x.x) means the PC failed to reach a DHCP server — commonly caused by a wrong VLAN assignment, broken cable, or stopped DHCP service.',
      '169.254.x.x(APIPA)はDHCPサーバーへ到達できないサインで、VLAN誤設定やケーブル断線が主因です。',
      '出现 169.254.x.x (APIPA) 意味着主机未收到 DHCP 响应，常见于 VLAN 配错、网线断开或 DHCP 服务宕机。',
    ),
  },
  device_crimp: {
    id: 'device_crimp',
    badge: L('JARINGAN • LAYER 1', 'NETWORK • LAYER 1', 'ネットワーク・物理層', '网络 • 物理层布线'),
    title: L('Standar Wiring RJ45 Cat6 (T568B)', 'RJ45 Cat6 Wiring (T568B)', 'RJ45 Cat6 結線規格 (T568B)', 'RJ45 六类网线线序 (T568B)'),
    whatItDoes: L(
      'Menyusun 8 urat kabel tembaga (twisted pair) secara tepat agar sinyal Gigabit Ethernet (1000BASE-T) bebas gangguan crosstalk.',
      'Arranges 8 twisted-pair copper wires precisely so Gigabit Ethernet (1000BASE-T) runs cleanly without crosstalk.',
      '8芯ツイストペア線を規格通りに配列し、ギガビット通信の干渉(クロストーク)を防ぎます。',
      '按标准排列 8 芯双绞线，确保千兆以太网传输稳定并抑制串扰。',
    ),
    commonSymptoms: L(
      'LAN Tester menunjukkan pin loncat/silang (Crossed/Split Pair), kecepatan turun ke 100 Mbps, atau link mati total.',
      'LAN Tester shows crossed/open pins, link drops from 1 Gbps to 100 Mbps, or fails to link.',
      'テスターでピン配列エラー、リンク速度低下、または接続不可。',
      '测线仪显示线序错乱/断路、速率跌落至百兆或完全无信号。',
    ),
    diagnosticTip: L(
      'Standar kantor PT Nusantara Digital adalah T568B: Putih-Oranye, Oranye, Putih-Hijau, Biru, Putih-Biru, Hijau, Putih-Cokelat, Cokelat. Selalu uji dengan LAN Tester!',
      'Office standard is T568B: White-Orange, Orange, White-Green, Blue, White-Blue, Green, White-Brown, Brown. Always test with the LAN Tester!',
      '社内標準T568B：白橙・橙・白緑・青・白青・緑・白茶・茶。圧着後は必ずテスターで確認！',
      '公司标准为 T568B：白橙、橙、白绿、蓝、白蓝、绿、白棕、棕。压线后务必用测线仪验证！',
    ),
    learnMore: L(
      'Kabel Straight-Through menggunakan standar yang sama di kedua ujung (T568B ↔ T568B). Urutan warna sengaja membelah pasangan Hijau (pin 3 & 6) untuk mengurangi interferensi elektromagnetik.',
      'Straight-through cables use the same standard on both ends (T568B ↔ T568B). Splitting the green pair across pins 3 & 6 minimizes electromagnetic interference.',
      'ストレートケーブルは両端を同じ規格(T568B)で揃えます。3番と6番に緑ペアを分けることでノイズを抑えます。',
      '直通网线两端采用相同标准 (T568B)，将绿线对分置 3/6 针脚是为了抵消高频电磁干扰。',
    ),
  },
  device_ac: {
    id: 'device_ac',
    badge: L('FASILITAS • SOP K3', 'FACILITY • SAFETY SOP', '設備・安全SOP', '设施 • 安全规范'),
    title: L('Unit AC & Batas Kewenangan IT vs Facility', 'AC Unit & IT vs. Facility Scope', '空調設備とIT/施設管理の境界', '空调设备与 IT/设施职责边界'),
    whatItDoes: L(
      'Menjaga suhu ruang kerja dan ruang meeting agar karyawan nyaman serta perangkat elektronik tidak overheat.',
      'Regulates room temperature so staff stay comfortable and office electronics avoid thermal stress.',
      '室内の温度を適正に保ち、作業環境と電子機器を保護します。',
      '维持办公区和会议室温度，保障人员舒适与电子设备稳定。',
    ),
    commonSymptoms: L(
      'Kode F1 (filter kotor / mode Fan saja) vs Kode E4 / E6 (gangguan kompresor / kebocoran freon tegangan tinggi).',
      'Code F1 (dirty filter / Fan-only mode) vs. Codes E4 / E6 (high-voltage compressor or refrigerant fault).',
      'F1(フィルター汚れ/送風モード)と、E4/E6(高圧コンプレッサー/冷媒異常)の違いに注意。',
      '注意区分 F1（滤网脏污/仅送风模式）与 E4/E6（高压压缩机/制冷剂故障）。',
    ),
    diagnosticTip: L(
      'IT Support hanya menangani perawatan ringan (F1 / pengaturan mode Cool). Jika muncul E4/E6, JANGAN bongkar kompresor — eskalasikan aman ke tim Facility HVAC!',
      'IT Support only handles light checks (F1 / Cool mode). For E4/E6, NEVER open the compressor — safely escalate to Facility HVAC!',
      'F1や設定変更はIT対応可。E4/E6は高圧危険のため絶対に分解せず施設管理(HVAC)へエスカレーション！',
      'IT 仅处理滤网与模式设置 (F1)；遇到 E4/E6 严禁私拆压缩机，必须安全升级至设施部 HVAC！',
    ),
    learnMore: L(
      'Mengetahui kapan harus melakukan eskalasi (escalation boundary) adalah keahlian inti IT Support profesional — mencegah kecelakaan kerja dan mempercepat perbaikan oleh spesialis yang tepat.',
      'Knowing your escalation boundary is a core professional IT skill — preventing workplace injury and getting the right specialist on-site faster.',
      '適切なエスカレーション判断はプロのITサポートに不可欠な安全・運用スキルです。',
      '准确把握升级边界是专业 IT 支持的核心素养，既保障人身安全又能让专业团队高效处置。',
    ),
  },
  srv_rack_compute: {
    id: 'srv_rack_compute',
    badge: L('INFRASTRUKTUR • RACK A', 'INFRASTRUCTURE • RACK A', 'インフラ・ラックA', '基础设施 • A 机柜'),
    title: L('Server Rack A: Redundant PSU & RAID-5', 'Rack A: Redundant PSU & RAID-5', 'ラックA：冗長電源 & RAID-5', 'A 机柜：冗余电源与 RAID-5'),
    whatItDoes: L(
      'Menampung server inti perusahaan: DC-01 (Active Directory & DNS), APP-01 (ERP), dan NAS-01 (penyimpanan bersama RAID-5 4×4TB).',
      'Houses core enterprise servers: DC-01 (Active Directory & DNS), APP-01 (ERP), and NAS-01 (4×4TB RAID-5 shared storage).',
      '基幹サーバー群（DC-01、APP-01、NAS-01 RAID-5）を収容する中核ラックです。',
      '承载企业核心服务器：DC-01（域控/DNS）、APP-01（ERP）与 NAS-01（RAID-5 共享存储）。',
    ),
    commonSymptoms: L(
      'Server tidak bisa diakses via SSH/Remote (PSU 0V mati), atau status NAS menjadi DEGRADED saat satu disk RAID gagal.',
      'Server unreachable over SSH/Remote (0V PSU failure), or NAS reporting DEGRADED when a RAID disk fails.',
      '電源故障によるリモート接続不可、またはRAIDディスク1本故障によるDEGRADED警告。',
      '电源故障导致无法远程连接，或某块硬盘损坏导致 NAS 阵列降级 (DEGRADED)。',
    ),
    diagnosticTip: L(
      'Gangguan fisik (PSU mati, HDD RAID rusak) tidak bisa diperbaiki dari Remote Console — harus diganti fisik langsung di Rack A memakai spare part Inventory.',
      'Physical faults (dead PSU, failed RAID HDD) cannot be fixed remotely — swap them physically at Rack A using Inventory spares.',
      '物理故障(PSUやRAIDディスク)はリモート修復不可。在庫部品を用いてラックAで直接交換します。',
      '物理故障无法通过远程控制台修复，必须在 A 机柜使用库存备件进行热插拔更换。',
    ),
    learnMore: L(
      'RAID-5 menyimpan data + parity tersebar di minimal 3 disk. Jika 1 disk rusak, data tetap aman (status DEGRADED), tetapi jika disk ke-2 ikut rusak sebelum hot-swap dilakukan, seluruh data bisa hilang!',
      'RAID-5 stripes data and parity across 3+ drives. It survives 1 drive failure (DEGRADED), but losing a second drive before hot-swapping causes total array loss.',
      'RAID-5は1台故障までデータを維持(DEGRADED)しますが、2台目が壊れる前に迅速なホットスワップが必須です。',
      'RAID-5 允许损坏 1 块硬盘而不丢数据（降级状态），但必须在第 2 块盘故障前尽快热插拔重建！',
    ),
  },
  srv_rack_power: {
    id: 'srv_rack_power',
    badge: L('INFRASTRUKTUR • RACK C', 'INFRASTRUCTURE • RACK C', 'インフラ・ラックC', '基础设施 • C 机柜'),
    title: L('UPS 3000VA & Baterai VRLA', '3000VA UPS & VRLA Battery Bank', 'UPS 3000VA・VRLAバッテリー', '3000VA UPS 与 VRLA 电池组'),
    whatItDoes: L(
      'UPS (Uninterruptible Power Supply) menyuplai daya cadangan instan saat listrik PLN/gedung padam atau breaker trip agar server tidak mati mendadak dan data tidak korup.',
      'Provides instant backup power during mains outages or breaker trips so servers stay online and avoid filesystem corruption.',
      '停電やブレーカー遮断時に瞬時に予備電力を供給し、サーバーの強制断・データ破損を防ぎます。',
      '在市电中断或跳闸时瞬时提供后备电力，防止服务器异常断电导致数据损坏。',
    ),
    commonSymptoms: L(
      'Alarm bunyi terus-menerus, status "ON BATTERY / BREAKER TRIPPED", atau kapasitas baterai VRLA turun drastis (<30% Degraded).',
      'Continuous alarm beeps, "ON BATTERY / BREAKER TRIPPED" status, or degraded VRLA battery health (<30%).',
      '連続アラーム、バッテリー運転移行(ブレーカー遮断)、VRLAバッテリー劣化警告。',
      '持续蜂鸣告警、切换至电池供电（空开跳闸）或 VRLA 电池健康度严重下降。',
    ),
    diagnosticTip: L(
      'Cek dulu apakah AC Input Breaker hanya trip (bisa di-reset langsung), lalu periksa kesehatan baterai 12V 9Ah jika perlu penggantian.',
      'First check if the AC Input Breaker simply tripped (resettable), then inspect 12V 9Ah VRLA battery health for replacement.',
      'まずAC入力ブレーカーのトリップ復帰を確認し、劣化していればVRLAバッテリーを交換します。',
      '先检查交流输入断路器是否跳闸（可直接复位），再视电池健康状态更换 12V 9Ah 电池。',
    ),
    learnMore: L(
      'Baterai VRLA (Valve-Regulated Lead-Acid) umumnya berumur 3–5 tahun di ruang server bersuhu 20–24°C. Suhu ruang server yang terlalu panas memperpendek umur baterai hingga setengahnya.',
      'VRLA batteries typically last 3–5 years at 20–24°C. Elevated server room temperatures can cut battery lifespan in half.',
      'VRLAバッテリーの寿命は室温20〜24°Cで3〜5年ですが、高温環境では急激に劣化します。',
      'VRLA 阀控铅酸电池在 20–24°C 下寿命约 3–5 年，机房过热会使其寿命减半。',
    ),
  },

  // === NUSAOS APPS ===
  app_network: {
    id: 'app_network',
    badge: L('NUSAOS • NETWORKING', 'NUSAOS • NETWORKING', 'NusaOS・ネットワーク', 'NusaOS • 网络诊断'),
    title: L('NetOps Tools: Ping, DNS, DHCP & VLAN', 'NetOps Tools: Ping, DNS, DHCP & VLAN', 'NetOpsツール：Ping・DNS・DHCP・VLAN', '网络工具：Ping、DNS、DHCP 与 VLAN'),
    whatItDoes: L(
      'Alat diagnostik jaringan untuk menguji konektivitas IP (Ping/ICMP), menerjemahkan nama domain ke IP (DNS Lookup), dan mengelola port Core Switch SW-01.',
      'Network diagnostic suite to verify IP reachability (Ping/ICMP), resolve domain names (DNS Lookup), and manage Core Switch SW-01 ports.',
      'IP疎通確認(Ping)、名前解決(DNS Lookup)、コアスイッチSW-01のポート管理を行うツールです。',
      '用于检测 IP 连通性 (Ping)、域名解析 (DNS Lookup) 以及管理核心交换机 SW-01 端口的运维工具。',
    ),
    commonSymptoms: L(
      'Ping ke IP berhasil tapi buka domain gagal → masalah DNS. Ping ke gateway gagal → masalah kabel/VLAN/DHCP. Semua divisi lambat → kemungkinan Broadcast Loop (STP).',
      'Ping by IP works but domain fails → DNS fault. Gateway ping fails → cable/VLAN/DHCP fault. Office-wide lag → possible Broadcast Loop (STP).',
      'IPへのPingは通るがドメイン不可→DNS障害。ゲートウェイ不可→配線/VLAN。全体遅延→ループ障害。',
      'Ping IP 通但域名不通 → DNS 故障；网关不通 → 网线/VLAN/DHCP；全网卡顿 → 广播环路 (STP)。',
    ),
    diagnosticTip: L(
      'Bandingkan hasil Ping IP (misal 10.10.0.15) dengan DNS Lookup (erp.nusantara.local) untuk memisahkan masalah routing dari masalah DNS dalam hitungan detik!',
      'Compare Ping by IP (e.g. 10.10.0.15) against DNS Lookup (erp.nusantara.local) to separate routing issues from DNS faults in seconds!',
      'IPへのPingとDNS Lookupを比較するだけで、経路障害かDNS障害かを即座に切り分けられます。',
      '将 IP Ping 与 DNS 解析结果对比，几秒内即可区分是路由中断还是 DNS 解析故障！',
    ),
    learnMore: L(
      'DHCP (Dynamic Host Configuration Protocol) otomatis membagikan IP, Subnet Mask, Gateway, dan DNS ke setiap PC. VLAN membagi satu switch fisik menjadi beberapa jaringan logis agar lalu lintas Finance tidak bercampur dengan Marketing.',
      'DHCP automatically leases IP, Subnet Mask, Gateway, and DNS to clients. VLANs logically segment one physical switch so Finance traffic stays isolated from Marketing.',
      'DHCPはIP・サブネット・DNSを自動配布し、VLANは1台のスイッチ内で部署ネットワークを安全に分離します。',
      'DHCP 自动分配 IP、子网掩码、网关与 DNS；VLAN 在单台物理交换机上实现部门网络逻辑隔离。',
    ),
  },
  app_hardware: {
    id: 'app_hardware',
    badge: L('NUSAOS • TELEMETRI', 'NUSAOS • TELEMETRY', 'NusaOS・ハード監視', 'NusaOS • 硬件监控'),
    title: L('HWMonitor Pro: Suhu, CPU, RAM & Storage', 'HWMonitor Pro: Thermals, CPU, RAM & Disk', 'HWMonitor Pro：温度・負荷・ディスク監視', 'HWMonitor Pro：温度、负载与硬盘健康'),
    whatItDoes: L(
      'Memantau sensor hardware seluruh workstation secara real-time: penggunaan CPU/RAM, suhu prosesor (°C), dan kesehatan SSD (S.M.A.R.T. %).',
      'Monitors real-time workstation hardware sensors: CPU/RAM utilization, processor temperature (°C), and SSD S.M.A.R.T. health (%).',
      '各端末のCPU/RAM使用率、CPU温度(°C)、SSD健康度(S.M.A.R.T.%)をリアルタイム監視します。',
      '实时监控办公终端的 CPU/内存占用、处理器温度 (°C) 及固态硬盘 S.M.A.R.T. 健康度。',
    ),
    commonSymptoms: L(
      'Suhu >80°C (Overheat), CPU/RAM terus di >85% (kemungkinan malware cryptominer atau proses hang), atau Storage Health <70% (risiko gagal disk).',
      'Temp >80°C (Overheat), sustained CPU/RAM >85% (possible malware or hung process), or Storage Health <70% (imminent disk failure).',
      '80°C超の過熱、CPU/RAM 85%張り付き（マルウェアや暴走プロセス）、ストレージ健康度低下。',
      '温度超 80°C（过热）、CPU/内存持续超 85%（疑似挖矿木马或进程卡死）、硬盘健康度低于 70%。',
    ),
    diagnosticTip: L(
      'Cek HWMonitor sebelum berjalan ke meja user! Jika suhu normal tapi CPU 90%, curigai proses software/malware di Endpoint Security — bukan debu kipas.',
      'Check HWMonitor before walking over! Normal temps with 90% CPU point to a software/malware process in Endpoint Security, not a dusty fan.',
      '現場へ行く前に確認！温度正常でCPU90%なら物理故障ではなくプロセスやマルウェアを疑います。',
      '去现场前先看监控！若温度正常但 CPU 90%，应先在终端安全中排查异常进程而非风扇积灰。',
    ),
    learnMore: L(
      'Korelasi antara telemetri hardware dan log keamanan sangat penting: serangan ransomware atau cryptominer sering terdeteksi pertama kali lewat lonjakan CPU dan suhu workstation.',
      'Correlating hardware telemetry with security logs is vital: ransomware or cryptominers often surface first as unexplained CPU and thermal spikes.',
      'ハードウェア監視とセキュリティログの相関分析により、不審なCPU高騰からマルウェアを早期発見できます。',
      '硬件遥测与安全日志关联非常关键：勒索软件或挖矿木马常最早表现为异常 CPU 与温度飙升。',
    ),
  },
  app_sysadmin: {
    id: 'app_sysadmin',
    badge: L('NUSAOS • SYSADMIN', 'NUSAOS • SYSADMIN', 'NusaOS・AD管理', 'NusaOS • 域控管理'),
    title: L('System Admin: Active Directory (AD) & MFA', 'System Admin: Active Directory (AD) & MFA', 'システム管理：Active DirectoryとMFA', '系统管理：Active Directory 与 MFA'),
    whatItDoes: L(
      'Mengelola akun domain karyawan (Active Directory), keanggotaan grup akses, kebijakan sandi/MFA, serta distribusi paket software resmi bertanda tangan.',
      'Manages corporate Active Directory accounts, security group memberships, MFA policies, and signed corporate software deployments.',
      '社員のADドメインアカウント、権限グループ、MFAポリシー、署名済みソフト配布を管理します。',
      '集中管理企业域账号 (AD)、权限组、多因素认证 (MFA) 策略以及官方签名软件分发。',
    ),
    commonSymptoms: L(
      'Akun terkunci (Locked / Event ID 4740) akibat salah sandi berulang atau brute-force, MFA nonaktif, atau user gagal akses folder divisi.',
      'Account Locked (Event ID 4740) from failed logins or brute-force, MFA disabled, or access denied on department shares.',
      'パスワード誤入力や総当たりによるアカウントロック(4740)、MFA無効、権限不足エラー。',
      '多次输错密码或暴力破解导致账号锁定 (Event 4740)、未启用 MFA 或部门目录无权访问。',
    ),
    diagnosticTip: L(
      'Sebelum membuka kunci (Unlock) akun yang terkunci, cek dulu Event Viewer/SIEM apakah ada serangan brute-force! Terapkan prinsip Least Privilege saat memberi akses grup.',
      'Before unlocking a locked account, check Event Viewer/SIEM for brute-force attempts! Always apply Least Privilege for group access.',
      'ロック解除前にSIEMで総当たり攻撃の有無を確認！グループ権限は最小権限の原則を守りましょう。',
      '解锁账号前先查 SIEM 确认是否遭遇暴力破解；分配组权限时坚持最小权限原则。',
    ),
    learnMore: L(
      'Active Directory memusatkan autentikasi (Kerberos) sehingga satu akun domain dapat mengakses PC, email, dan NAS dengan aman. MFA (Multi-Factor Authentication) mencegah pengambilalihan akun meski password bocor.',
      'Active Directory centralizes Kerberos authentication across PCs, mail, and NAS. MFA blocks account takeover even if a password is phished.',
      'Active DirectoryはKerberos認証を統合管理し、MFAはパスワード漏洩時の不正ログインを防ぎます。',
      'AD 通过 Kerberos 统一管理域认证；MFA 则能在密码泄露后依然有效阻挡账号被盗。',
    ),
  },
  app_server_admin: {
    id: 'app_server_admin',
    badge: L('NUSAOS • SERVER OPS', 'NUSAOS • SERVER OPS', 'NusaOS・サーバー管理', 'NusaOS • 服务器运维'),
    title: L('Konsol Server Admin: Remote vs Fisik', 'Server Admin Console: Remote vs. Physical', 'サーバー管理コンソール：リモートと物理', '服务器管理控制台：远程与物理排查'),
    whatItDoes: L(
      'Mengelola layanan server inti (DNS, DHCP, AD, ERP, SMB File Share) secara remote melalui SSH/WinRM serta memantau status hardware server.',
      'Remotely manages core server services (DNS, DHCP, AD, ERP, SMB) over SSH/WinRM while tracking server hardware health.',
      'SSH/WinRM経由でDNS・DHCP・ERP・SMB等の基幹サービスを管理し、ハード健全性を監視します。',
      '通过 SSH/WinRM 远程管理 DNS、DHCP、ERP、SMB 等核心服务并监控机房硬件状态。',
    ),
    commonSymptoms: L(
      'Status layanan STOPPED (bisa di-restart remote) vs host UNREACHABLE (gangguan fisik: PSU mati, Fiber SFP+ lepas, atau UPS trip).',
      'Service STOPPED (remote-fixable) vs. host UNREACHABLE (physical fault: dead PSU, Fiber SFP+ loss, or tripped UPS).',
      'サービス停止（リモート復旧可）と、ホスト到達不可（電源・光モジュール等の物理障害）。',
      '服务停止（可远程重启恢复）与主机不可达（物理故障：电源宕机、光纤模块异常或 UPS 跳闸）。',
    ),
    diagnosticTip: L(
      'Lihat banner status: jika layanan mati tapi host ONLINE, perbaiki langsung di konsol ini. Jika host UNREACHABLE, jalan ke Ruang Server (Rack A/B/C)!',
      'Check host reachability: if a service is down while host is ONLINE, restart it here. If UNREACHABLE, walk to the Server Room (Rack A/B/C)!',
      'ホストがONLINEならここでサービス再起動。UNREACHABLEならサーバールームへ行き物理対応しましょう。',
      '若主机在线但服务停止，直接在此重启；若主机不可达，请前往机房机柜进行物理检修。',
    ),
    learnMore: L(
      'Membedakan gangguan Layer Aplikasi/Service dari gangguan Layer Fisik menghemat waktu MTTR (Mean Time To Recovery) secara drastis saat terjadi outage kantor.',
      'Quickly separating Service/Application faults from Physical-layer outages drastically reduces MTTR (Mean Time To Recovery) during office downtime.',
      'サービス障害と物理障害を素早く切り分けることで、平均復旧時間(MTTR)を大幅に短縮できます。',
      '快速区分软件服务故障与物理层中断，可在全公司宕机时大幅缩短平均恢复时间 (MTTR)。',
    ),
  },
  app_siem: {
    id: 'app_siem',
    badge: L('BLUE TEAM • SIEM', 'BLUE TEAM • SIEM', 'Blue Team・SIEM', '蓝队 • SIEM 日志分析'),
    title: L('SIEM Simulator (Korelasi Log & IOC)', 'SIEM Simulator (Log Correlation & IOCs)', 'SIEMシミュレーター（ログ相関・IOC）', 'SIEM 日志关联与威胁指标 (IOC)'),
    whatItDoes: L(
      'SIEM (Security Information and Event Management) mengumpulkan log keamanan dari seluruh PC, firewall, dan server ke satu tempat untuk mendeteksi pola serangan.',
      'SIEM aggregates security logs from all endpoints, firewalls, and servers into one console to detect attack patterns.',
      '全端末・FW・サーバーのセキュリティログを集約・相関分析して攻撃兆候を検知します。',
      '汇总全网终端、防火墙与服务器的安全日志，通过关联分析识别潜在攻击链。',
    ),
    commonSymptoms: L(
      'Lonjakan login gagal beruntun (Brute-Force), koneksi ke IP/domain asing (C2), atau perubahan kebijakan keamanan mendadak.',
      'Bursts of failed logins (Brute-Force), outbound traffic to unknown external IPs/domains (C2), or sudden policy tampering.',
      '連続ログイン失敗(総当たり)、不審な外部IP/ドメイン通信(C2)、突然のポリシー改ざん。',
      '连续登录失败（暴力破解）、外联未知恶意 IP/域名 (C2) 或安全策略被异常篡改。',
    ),
    diagnosticTip: L(
      'Filter berdasarkan Severity (High/Critical) atau nama host terdampak, lalu klik "Tandai Bukti" pada log mencurigakan (IOC) — jangan menandai log login normal!',
      'Filter by High/Critical severity or affected host, then flag suspicious IOC logs as evidence — avoid flagging normal baseline logins!',
      '重要度やホスト名で絞り込み、不審なIOCログのみを証拠としてマークしましょう（正常ログは除外）。',
      '按高危级别或受影响主机筛选，仅将可疑 IOC 日志标记为证据，切勿误标正常登录日志！',
    ),
    learnMore: L(
      'IOC (Indicator of Compromise) adalah jejak forensik serangan seperti alamat IP penyerang, domain phishing, hash file SHA-256, atau perintah PowerShell mencurigakan.',
      'An IOC (Indicator of Compromise) is a forensic artifact of intrusion, such as an attacker IP, phishing domain, SHA-256 file hash, or suspicious PowerShell command.',
      'IOC(侵害指標)とは攻撃元IP、フィッシングドメイン、ファイルハッシュ、不審コマンド等の証拠データです。',
      'IOC（失陷指标）指攻击留下的取证线索，如攻击源 IP、钓鱼域名、文件 SHA-256 哈希或恶意命令行。',
    ),
  },
  app_event_viewer: {
    id: 'app_event_viewer',
    badge: L('BLUE TEAM • LOG WINDOWS', 'BLUE TEAM • WINDOWS LOGS', 'Blue Team・イベントログ', '蓝队 • 事件查看器'),
    title: L('Event Viewer: Kode Event ID Penting', 'Event Viewer: Key Windows Event IDs', 'Event Viewer：主要イベントID', '事件查看器：关键 Windows Event ID'),
    whatItDoes: L(
      'Mencatat aktivitas detail sistem operasi dalam 3 kanal: Security (autentikasi), System (layanan/driver), dan Application (crash aplikasi).',
      'Records detailed OS telemetry across 3 channels: Security (logons), System (services/drivers), and Application (app crashes).',
      'OSの詳細ログをSecurity(認証)・System(サービス)・Application(アプリ)の3系統で記録します。',
      '分安全 (Security)、系统 (System)、应用程序 (Application) 三个通道记录详细系统日志。',
    ),
    commonSymptoms: L(
      'EVT-4624 = Login berhasil • EVT-4625 = Login gagal • EVT-4740 = Akun terkunci • EVT-7036 = Service berhenti/berjalan • EVT-1058 = Group Policy gagal.',
      'EVT-4624 = Logon success • EVT-4625 = Logon failed • EVT-4740 = Account lockout • EVT-7036 = Service state change • EVT-1058 = GPO error.',
      '4624=ログオン成功・4625=失敗・4740=ロックアウト・7036=サービス状態変化・1058=GPO失敗。',
      '4624=登录成功 • 4625=登录失败 • 4740=账号锁定 • 7036=服务启停 • 1058=组策略失败。',
    ),
    diagnosticTip: L(
      'Klik baris log untuk melihat detail lengkap (PID, Source IP, SHA-256) lalu kumpulkan sebagai bukti investigasi sebelum melakukan tindakan di EDR atau Incident Response.',
      'Click any log row to inspect full details (PID, Source IP, SHA-256) and collect evidence before taking action in EDR or Incident Response.',
      'ログ行をクリックしてPID・送信元IP・SHA-256を確認し、証拠収集してからEDR対応へ進みましょう。',
      '点击日志行查看完整详情（PID、源 IP、SHA-256）并收集证据，再前往 EDR 或应急响应处置。',
    ),
    learnMore: L(
      'Pola klasik serangan Brute-Force di Event Viewer adalah puluhan EVT-4625 (gagal) dari IP yang sama yang diikuti satu EVT-4624 (berhasil) — menandakan penyerang berhasil menebak password.',
      'A classic Brute-Force pattern in Event Viewer is dozens of EVT-4625 failures from one IP followed by a single EVT-4624 success — proving the attacker guessed the password.',
      '多数の4625(失敗)の直後に同一IPから4624(成功)があれば、総当たり攻撃突破の決定的証拠です。',
      '同一 IP 连续触发大量 4625（失败）后紧跟一条 4624（成功），是暴力破解得手的典型特征。',
    ),
  },
  app_endpoint: {
    id: 'app_endpoint',
    badge: L('BLUE TEAM • EDR / AV', 'BLUE TEAM • EDR / AV', 'Blue Team・EDR保護', '蓝队 • 终端防护 EDR'),
    title: L('Endpoint Security (NusaShield EDR)', 'Endpoint Security (NusaShield EDR)', 'エンドポイント保護 (NusaShield EDR)', '终端安全防护 (NusaShield EDR)'),
    whatItDoes: L(
      'EDR (Endpoint Detection & Response) memantau file malware, proses berjalan (Process Tree), koneksi jaringan keluar, dan persistence (Scheduled Task / Registry) di tiap PC.',
      'EDR monitors malware files, running processes, outbound network connections, and persistence artifacts (Scheduled Tasks / Registry) on every PC.',
      '各端末のマルウェア検知、実行プロセス、外部通信、永続化設定を監視・駆除するEDRツールです。',
      '持续监控各终端恶意文件、运行进程、外联网络连接及持久化后门（计划任务/注册表）。',
    ),
    commonSymptoms: L(
      'Proses tidak bertanda tangan (Unsigned) memakan CPU tinggi, koneksi ke port/domain asing, atau file trojan/ransomware aktif.',
      'Unsigned processes spiking CPU, outbound connections to suspicious domains/IPs, or active trojan/ransomware detections.',
      '署名なしプロセスの高CPU消費、不審ドメインへの外部通信、トロイの木馬/ランサムウェア検知。',
      '无签名进程占用高 CPU、外联可疑域名/IP 或检出木马/勒索文件。',
    ),
    diagnosticTip: L(
      'Jangan sembarangan mematikan proses sah seperti explorer.exe atau NusaShieldSvc.exe! Periksa tanda tangan digital (Signed) dan jalur perintahnya dulu.',
      'Never terminate legitimate signed processes like explorer.exe or NusaShieldSvc.exe! Always check digital signature and command line first.',
      'explorer.exe等の正規署名プロセスを誤停止しないよう、署名とコマンドラインを必ず確認しましょう。',
      '切勿误杀 explorer.exe 或 NusaShieldSvc.exe 等合法签名进程！先核对数字签名与命令行。',
    ),
    learnMore: L(
      'Persistence adalah cara malware bertahan hidup meski PC di-restart (misal lewat Registry Run Key atau Scheduled Task). Jika hanya mematikan proses tanpa menghapus persistence, malware akan aktif lagi!',
      'Persistence is how malware survives reboots (via Registry Run keys or Scheduled Tasks). Killing the process without removing persistence lets it return on reboot!',
      '永続化(Persistence)を除去しないと、プロセスを停止しても再起動後にマルウェアが復活します。',
      '持久化机制（如注册表启动项或计划任务）让木马重启后复活，因此必须同时清理持久化残留！',
    ),
  },
  app_incident_resp: {
    id: 'app_incident_resp',
    badge: L('BLUE TEAM • SOC IR', 'BLUE TEAM • SOC IR', 'Blue Team・インシデント対応', '蓝队 • 安全应急响应'),
    title: L('Incident Response (Alur PICERL)', 'Incident Response (PICERL Workflow)', 'インシデント対応 (PICERL手順)', '安全事件响应 (PICERL 流程)'),
    whatItDoes: L(
      'Memandu penanganan insiden siber secara terstruktur: Identifikasi bukti → Containment (karantina/blokir/isolasi) → Eradication → Recovery → Dokumentasi Root Cause.',
      'Guides structured cyber incident handling: Evidence Identification → Containment (quarantine/block/isolate) → Eradication → Recovery → Root-Cause Documentation.',
      '証拠収集→封じ込め(隔離・遮断)→根絶→復旧→根本原因記録の標準手順で対応を進めます。',
      '按照标准安全应急流程引导处置：取证识别 → 遏制隔离 → 根除清理 → 恢复验证 → 根因归档。',
    ),
    commonSymptoms: L(
      'Kasus bisa berupa True Positive (serangan nyata) atau False Positive (aktivitas IT sah yang memicu alarm). Salah mengisolasi host normal merugikan operasional.',
      'Cases can be True Positives (real attacks) or False Positives (legitimate IT activity triggering alerts). Isolating clean hosts disrupts business.',
      '本物の攻撃(True Positive)だけでなく誤検知(False Positive)もあります。正常端末の誤隔離に注意。',
      '告警可能是真实攻击，也可能是误报 (False Positive)；误隔离正常主机将影响业务运转。',
    ),
    diagnosticTip: L(
      'Kumpulkan bukti di SIEM & Event Viewer terlebih dahulu! Gunakan tombol pivot di checklist Containment untuk langsung melompat ke host dan tab EDR yang relevan.',
      'Collect SIEM & Event Viewer evidence first! Use the containment checklist pivot buttons to jump straight to the right host and EDR tab.',
      'まずSIEMとEvent Viewerで証拠を集め、チェックリストの連携ボタンからEDRの各タブへ移動しましょう。',
      '先在 SIEM 与事件查看器取证，再利用处置清单中的快捷跳转按钮直达目标主机的 EDR 标签页。',
    ),
    learnMore: L(
      'PICERL (Preparation, Identification, Containment, Eradication, Recovery, Lessons Learned) adalah kerangka kerja standar industri SOC/Blue Team yang dipakai tim keamanan siber di seluruh dunia.',
      'PICERL (Preparation, Identification, Containment, Eradication, Recovery, Lessons Learned) is the industry-standard SOC/Blue Team incident response framework worldwide.',
      'PICERLは世界中のSOC/Blue Teamで採用されている標準インシデント対応フレームワークです。',
      'PICERL（准备、识别、遏制、根除、恢复、复盘总结）是全球 SOC 蓝队通用的标准应急响应框架。',
    ),
  },
};

const TOPIC_WRONG_ACTION_RISKS: Record<string, LocalizedText> = {
  side_panel: L(
    'Membuka panel saat PSU masih ON berisiko sengatan/ESD; lupa menutup panel memicu penumpukan debu dan gangguan airflow.',
    'Opening the chassis with PSU ON risks ESD/shorts; leaving it open invites dust buildup and disrupts airflow.',
    'PSU通電中の開放はESD/短絡リスクがあり、閉め忘れは埃堆積と冷却悪化を招きます。',
    '未断电开箱存在静电短路风险；忘记合盖会加速积灰并破坏风道。',
  ),
  psu: L(
    'Menyentuh komponen dalam saat sakelar PSU ON dapat memicu korsleting; mengganti PSU yang masih sehat memboroskan stok gudang IT.',
    'Working inside with PSU ON risks short-circuiting the board; replacing a healthy PSU wastes IT inventory budget.',
    'PSUがONのまま内部作業すると短絡破損の恐れ。正常PSUの不要交換は在庫の浪費になります。',
    '带电操作极易烧毁主板；未确认损坏就更换电源会浪费 IT 备件库存。',
  ),
  cable_atx24: L(
    'Mencabut atau memaksa konektor 24-Pin/8-Pin saat PSU ON dapat memercikkan arus dan merusak VRM motherboard.',
    'Unplugging or forcing 24-Pin/8-Pin plugs while live can arc power and damage motherboard VRMs.',
    '通電中に電源ケーブルを抜き差しすると、マザーボードのVRM回路を破損させる危険があります。',
    '带电拔插 24 针/8 针供电线可能产生电弧并损坏主板供电模块。',
  ),
  motherboard: L(
    'Memasang RAM beda generasi (DDR5 ke slot DDR4) atau bekerja tanpa mematikan PSU dapat merusak slot dan sirkuit utama.',
    'Installing wrong-generation RAM (DDR5 in DDR4) or working live can permanently damage slots and mainboard traces.',
    '不適合RAMの装着や通電作業はスロットや基板回路の永久破損につながります。',
    '误装不兼容规格内存或带电作业会造成主板插槽与电路永久损坏。',
  ),
  ram_a2: L(
    'Mencabut/memasang RAM saat PSU ON merusak pin emas & slot DIMM; mengganti RAM sebelum mencoba reseat membuang spare part.',
    'Pulling/seating RAM while live fries gold contacts; swapping sticks before trying a reseat wastes good spares.',
    '通電中のRAM抜き差しは接点焼損の原因。挿し直し前の交換は正常部品の無駄遣いになります。',
    '带电插拔内存易烧毁金手指；未先尝试重新插紧就换新会浪费完好备件。',
  ),
  ram_b2: L(
    'Memasang modul DDR5 pada slot DDR4 menyebabkan gagal POST; mencabut saat PSU ON memicu kerusakan ESD.',
    'Installing DDR5 into a DDR4 slot prevents POST; pulling modules while PSU is ON causes ESD damage.',
    'DDR4スロットへのDDR5誤装着はPOST失敗、通電作業はESD破損を引き起こします。',
    '在 DDR4 槽误装 DDR5 会导致无法自检；带电操作会引发静电击穿。',
  ),
  cpu_cooler: L(
    'Membiarkan kabel CPU_FAN terlepas atau heatsink penuh debu memicu thermal throttling berat hingga shutdown mendadak.',
    'Leaving CPU_FAN unplugged or fins clogged causes severe thermal throttling and abrupt thermal shutdowns.',
    'CPU_FAN未接続や埃詰まりの放置は過熱による性能低下・強制シャットダウンを招きます。',
    '忽略风扇未接或积灰会导致严重高温降频，甚至触发保护性突然关机。',
  ),
  gpu: L(
    'Mencolok kabel monitor ke port motherboard saat GPU diskrit terpasang menyebabkan layar No Signal meski PC sehat.',
    'Plugging display cables into the motherboard instead of the discrete GPU causes No Signal on a healthy PC.',
    '独立GPU搭載時にマザーボード側へ映像線を挿すと、正常機でも画面が映りません。',
    '装有独显却把视频线误插主板接口，会导致正常主机依然黑屏无信号。',
  ),
  ssd_m2: L(
    'Mengganti SSD sehat tanpa cek dudukan/kabel membuang stok dan berisiko kehilangan data kerja karyawan yang belum di-backup.',
    'Swapping a healthy SSD without checking seating wastes stock and risks losing unbacked-up user files.',
    '緩み確認せずにSSDを交換すると在庫浪費だけでなく、未バックアップの業務データ消失リスクがあります。',
    '未检查接触就盲目换盘不仅浪费库存，还可能导致员工未备份数据丢失。',
  ),
  ssd_sata: L(
    'Mengganti drive hanya karena kabel SATA kendor memboroskan stok dan menghilangkan partisi data lama user.',
    'Replacing a drive when only the SATA cable was loose wastes inventory and loses the user’s existing data.',
    'SATA線の抜けだけでドライブ交換すると、在庫の無駄とデータ移行の手間が発生します。',
    '仅因 SATA 线松动就更换硬盘会浪费备件并影响原有数据盘。',
  ),
  cable_sata: L(
    'Menarik konektor SATA dengan sudut miring dapat mematahkan lidah plastik port pada SSD atau motherboard.',
    'Pulling a SATA plug at an angle can snap the fragile plastic L-tab on the SSD or motherboard port.',
    '斜めに無理引きするとSATA端子のプラスチック爪を破損させる恐れがあります。',
    '斜拉硬拔 SATA 线容易掰断硬盘或主板接口的塑料防呆片。',
  ),
  front_panel: L(
    'Menukar pin PWR_SW dengan pin LED atau mengganti PSU padahal hanya kabel front panel lepas akan memperpanjang downtime.',
    'Miswiring PWR_SW onto LED pins—or swapping a healthy PSU when only PWR_SW was unplugged—wastes time and parts.',
    'PWR_SWピン抜けに気づかずPSU交換すると、余計な時間と部品コストがかかります。',
    '未排查前面板跳线就误换电源，会徒增停机时间与备件损耗。',
  ),
  case_fan: L(
    'Mengganti kipas yang masih sehat memboroskan stok; membiarkan fan exhaust mati membuat panas terperangkap di casing.',
    'Swapping a healthy fan wastes stock; leaving a dead exhaust fan unfixed traps heat inside the chassis.',
    '正常ファンの交換は在庫浪費、故障ファンの放置は筐体内の熱こもりを招きます。',
    '误换正常风扇浪费库存；放任排风扇停转会导致机箱内部持续积热。',
  ),
  cable_display: L(
    'Membongkar RAM/PC saat masalahnya hanya kabel HDMI/DP longgar membuang waktu; menarik DisplayPort tanpa tekan klip bisa merusak port.',
    'Tearing down a PC when only HDMI/DP is loose wastes time; yanking DisplayPort without pressing its latch damages the port.',
    '映像線不良なのにPC分解すると時間の無駄。DP端子はロック解除せずに抜くと破損します。',
    '未先查视频线就拆主机浪费时间；不按锁扣强拔 DP 线会损坏接口。',
  ),
  monitor: L(
    'Menutup tiket tanpa verifikasi POST & boot penuh berisiko PC kembali gagal nyala saat diserahkan ke karyawan.',
    'Closing a ticket without full POST & OS boot verification risks handing back a PC that fails again immediately.',
    'POST・OS起動確認を省くと、引き渡し直後の再発トラブルにつながります。',
    '跳过开机自检与系统启动验证就结单，极易导致交付后立刻复发故障。',
  ),
  device_printer: L(
    'Menarik kertas saat printer masih menyala berisiko merobek kertas di dalam fuser panas atau merusak gear roller.',
    'Pulling paper while powered on risks tearing sheets inside the hot fuser or stripping feed roller gears.',
    '通電中に紙を引くと高温の定着器での紙破れやローラーギア破損を招きます。',
    '通电强行抽纸容易在高温定影器内撕裂纸张，甚至损坏进纸齿轮。',
  ),
  device_lan: L(
    'Menempatkan port pada VLAN yang salah memutus akses server divisi atau membuka akses lintas departemen secara tidak aman.',
    'Assigning the wrong VLAN cuts off department servers or exposes restricted cross-department traffic.',
    '誤ったVLAN設定は業務サーバー接続断や部署間の不適切な通信許可を引き起こします。',
    'VLAN 划分错误会导致部门业务中断，或引发跨部门网络越权风险。',
  ),
  device_crimp: L(
    'Urutan warna meleset dari standar T568B atau lupa uji LAN Tester menyebabkan link turun ke 100 Mbps atau mati total.',
    'Misordering wires away from T568B or skipping the LAN Tester causes 100 Mbps fallback or dead links.',
    'T568B配列ミスやテスター確認漏れは速度低下や通信不可の原因になります。',
    '未按 T568B 压线或跳过测线仪验证，会导致速率跌落或链路完全不通。',
  ),
  device_ac: L(
    'Membongkar unit kompresor/freon tegangan tinggi (E4/E6) melanggar SOP K3 dan berisiko kecelakaan kerja serius.',
    'Disassembling high-voltage compressor/refrigerant faults (E4/E6) violates safety SOP and risks serious injury.',
    '高圧コンプレッサー/冷媒エラー(E4/E6)の分解は重大な安全違反・感電リスクとなります。',
    '私自拆解高压压缩机/制冷剂故障 (E4/E6) 严重违反安全规范并存在触电风险。',
  ),
  srv_rack_compute: L(
    'Menunda hot-swap disk RAID-5 Degraded atau sering me-reboot server dapat memicu kegagalan disk kedua dan kehilangan data permanen.',
    'Delaying a RAID-5 Degraded hot-swap or repeatedly rebooting risks a second disk failure and permanent data loss.',
    'RAID-5縮退時の交換遅延や不要な再起動は、2台目故障による全データ消失リスクを高めます。',
    '拖延更换降级 RAID-5 坏盘或反复重启服务器，可能引发第二块盘损坏导致数据全丢。',
  ),
  srv_rack_power: L(
    'Mencabut jalur utama UPS saat beban server aktif akan mematikan seluruh rak seketika dan merusak database/filesystem.',
    'Unplugging main UPS power under live server load crashes the entire rack and corrupts databases/filesystems.',
    '稼働中にUPS主電源を抜くと全サーバーが強制停止し、DBやファイル破損を引き起こします。',
    '带载拔掉 UPS 主供电会导致整机柜瞬间掉电并损坏数据库与文件系统。',
  ),
  app_network: L(
    'Mengubah VLAN atau menonaktifkan port switch yang salah dapat memutus koneksi seluruh divisi secara mendadak.',
    'Changing the wrong VLAN or disabling the wrong switch port can knock an entire department offline.',
    '誤ったポート無効化やVLAN変更は部署全体のネットワーク障害を引き起こします。',
    '误改交换机端口或 VLAN 配置可能导致整个部门瞬间断网。',
  ),
  app_hardware: L(
    'Salah mengira beban CPU software/malware sebagai debu kipas membuat perbaikan fisik tidak menyelesaikan masalah.',
    'Mistaking a malware/software CPU spike for fan dust leads to unnecessary hardware teardown.',
    'マルウェアによるCPU高負荷を冷却故障と誤診すると、無駄な物理分解をしてしまいます。',
    '将软件或木马引起的 CPU 飙升误判为散热积灰，会导致无效拆机。',
  ),
  app_sysadmin: L(
    'Membuka kunci akun tanpa cek brute-force atau memberi hak admin berlebihan melanggar prinsip Least Privilege.',
    'Unlocking accounts without checking brute-force logs or over-granting privileges violates Least Privilege.',
    '攻撃確認なしのロック解除や過剰権限付与は不正侵入リスクを高めます。',
    '未核查暴力破解就解锁账号或授予过高权限，会违背最小权限原则并放大安全风险。',
  ),
  app_server_admin: L(
    'Merestart layanan atau server produksi tanpa memeriksa penyebabnya dapat mengganggu sesi karyawan aktif.',
    'Restarting production services or servers blindly disrupts active employee sessions without fixing physical faults.',
    '原因確認なしのサービス再起動は稼働中の業務セッションを中断させます。',
    '未查明根因就盲目重启生产服务，会中断在线员工会话且无法解决物理故障。',
  ),
  app_siem: L(
    'Menandai log normal sebagai bukti IOC atau mengabaikan pola brute-force menurunkan akurasi investigasi SOC.',
    'Flagging benign baseline logs as IOCs or missing brute-force patterns degrades SOC investigation accuracy.',
    '正常ログの誤マークや攻撃パターンの見落としは、調査精度と対応品質を下げます。',
    '将正常基线日志误标为 IOC 或漏看攻击链，会降低 SOC 研判准确度。',
  ),
  app_event_viewer: L(
    'Mengambil tindakan containment sebelum memverifikasi Event ID dan sumber IP berisiko salah sasaran pada kasus False Positive.',
    'Running containment before verifying Event IDs and source IPs risks disrupting clean hosts on False Positives.',
    'イベントIDや送信元IPを確認せず封じ込めると、誤検知時に正常業務を止めてしまいます。',
    '未核实 Event ID 与源 IP 就匆忙处置，容易在误报场景下误伤正常办公主机。',
  ),
  app_endpoint: L(
    'Mematikan proses sistem resmi (seperti explorer.exe) mengganggu kerja user; lupa menghapus persistence membuat malware kembali saat reboot.',
    'Killing signed system processes disrupts the user; forgetting to remove persistence lets malware return on reboot.',
    '正規プロセスの誤終了は業務停止を招き、永続化の消し忘れは再起動後の再感染を許します。',
    '误杀合法系统进程会导致桌面异常；漏清持久化项会让木马在重启后复活。',
  ),
  app_incident_resp: L(
    'Mengisolasi host atau mengunci akun pada kasus False Positive memutus produktivitas divisi dan memicu komplain operasional.',
    'Isolating a host or locking an account on a False Positive halts department productivity and triggers complaints.',
    '誤検知(False Positive)で隔離・ロックを実行すると、正常な業務を止めてしまいます。',
    '在误报情况下隔离主机或锁定账号会直接中断部门正常办公并引发投诉。',
  ),
};

const DEFAULT_WRONG_ACTION_RISK = L(
  'Bertindak tanpa memeriksa gejala/log terlebih dahulu dapat memperpanjang downtime atau memicu gangguan baru.',
  'Acting before checking symptoms and logs can prolong downtime or introduce secondary issues.',
  '症状やログを確認せずに操作すると、ダウンタイム延長や二次障害の原因になります。',
  '未先核查症状与日志就盲目操作，可能延长恢复时间或引发次生故障。',
);

function L4(id: string, en: string, ja: string, zh: string): string {
  const lang = i18n.lang;
  if (lang === 'id') return id;
  if (lang === 'ja') return ja;
  if (lang === 'zh') return zh;
  return en;
}

/**
 * Renders a compact, non-intrusive contextual field reference card ("Learn by Working").
 * Always starts collapsed to a sleek 1-line toggleable bar so it never interrupts workflow,
 * can be reopened or dismissed anytime, and covers all 5 practical troubleshooting points.
 */
export function renderSmartLearningCardHtml(
  topicId: string,
  opts?: { autoExpand?: boolean; compact?: boolean },
): string {
  const topic = SMART_LEARNING_TOPICS[topicId];
  if (!topic) return '';
  const expanded = false;
  const compactCls = opts?.compact ? ' sl-compact' : '';
  const riskText = topic.wrongActionRisk ?? TOPIC_WRONG_ACTION_RISKS[topic.id] ?? DEFAULT_WRONG_ACTION_RISK;
  return `
    <div class="sl-card${compactCls}${expanded ? ' sl-open' : ''}" data-sl-card="${topic.id}">
      <button type="button" class="sl-toggle" data-sl-toggle aria-expanded="${expanded ? 'true' : 'false'}">
        <span class="sl-badge">📋 ${i18n.loc(topic.badge)}</span>
        <span class="sl-title">${i18n.loc(topic.title)}</span>
        <span class="sl-caret">${expanded ? '▾' : '▸'}</span>
      </button>
      <div class="sl-body${expanded ? '' : ' hidden'}" data-sl-body>
        <div class="sl-row">
          <span class="sl-k">${L4('Fungsi', 'Function', '役割', '功能')}</span>
          <span class="sl-v">${i18n.loc(topic.whatItDoes)}</span>
        </div>
        <div class="sl-row">
          <span class="sl-k">${L4('Gejala Umum', 'Common Symptoms', '主な症状', '常见症状')}</span>
          <span class="sl-v">${i18n.loc(topic.commonSymptoms)}</span>
        </div>
        <div class="sl-row sl-tip">
          <span class="sl-k">${L4('Cek Pertama', 'Check First', '最初に確認', '优先检查')}</span>
          <span class="sl-v">${i18n.loc(topic.diagnosticTip)}</span>
        </div>
        <div class="sl-row sl-risk">
          <span class="sl-k">${L4('Risiko Salah', 'Wrong Action Risk', '誤操作リスク', '误操作风险')}</span>
          <span class="sl-v">${i18n.loc(riskText)}</span>
        </div>
        <div class="sl-more-wrap">
          <button type="button" class="sl-more-btn" data-sl-more aria-expanded="false">
            + ${L4('Alasan Teknis Solusi', 'Technical Reason Behind Fix', '解決の技術的理由', '解决方案技术原理')}
          </button>
          <div class="sl-more-body hidden" data-sl-more-body>
            ${i18n.loc(topic.learnMore)}
          </div>
        </div>
      </div>
    </div>
  `;
}

export function bindSmartLearningCards(
  scope: HTMLElement,
  onClickAudio?: () => void,
): void {
  scope.querySelectorAll<HTMLElement>('[data-sl-card]').forEach((card) => {
    const toggle = card.querySelector<HTMLButtonElement>('[data-sl-toggle]');
    const body = card.querySelector<HTMLElement>('[data-sl-body]');
    const caret = card.querySelector<HTMLElement>('.sl-caret');
    toggle?.addEventListener('click', () => {
      onClickAudio?.();
      const willOpen = body?.classList.contains('hidden');
      body?.classList.toggle('hidden', !willOpen);
      card.classList.toggle('sl-open', Boolean(willOpen));
      toggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      if (caret) caret.textContent = willOpen ? '▾' : '▸';
    });

    const moreBtn = card.querySelector<HTMLButtonElement>('[data-sl-more]');
    const moreBody = card.querySelector<HTMLElement>('[data-sl-more-body]');
    moreBtn?.addEventListener('click', () => {
      onClickAudio?.();
      const willOpen = moreBody?.classList.contains('hidden');
      moreBody?.classList.toggle('hidden', !willOpen);
      moreBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      moreBtn.textContent = willOpen
        ? `− ${L4('Sembunyikan Alasan Teknis', 'Hide Technical Reason', '技術的理由を閉じる', '收起技术原理')}`
        : `+ ${L4('Alasan Teknis Solusi', 'Technical Reason Behind Fix', '解決の技術的理由', '解决方案技术原理')}`;
    });
  });
}
