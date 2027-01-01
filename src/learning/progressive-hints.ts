import type { SecurityIncidentCase } from '../desktop/desktop-types';
import { i18n } from '../i18n';
import type { Ticket } from '../types';
import type { DifficultyManager } from './difficulty';

export interface ProgressiveHintSet {
  caseId: string;
  tier1: string;
  tier2: string;
  tier3: string;
  fullSolution: string;
}

function L4(id: string, en: string, ja: string, zh: string): string {
  const lang = i18n.lang;
  if (lang === 'id') return id;
  if (lang === 'ja') return ja;
  if (lang === 'zh') return zh;
  return en;
}

/**
 * Dynamically derives 3-tier root-cause-specific hints for any Ticket.
 * Never returns generic placeholders: inspects `deviceConfig`, `category`, `location`,
 * `reporterClue`, `mentorClue`, `notes`, and the verified `correctReport`.
 */
export function buildTicketHints(ticket: Ticket): ProgressiveHintSet {
  const loc = i18n.loc(ticket.location);
  const cfg = (ticket.deviceConfig ?? {}) as Record<string, unknown>;
  const correctOpt = ticket.resolutionOptions.find((o) => o.correct);
  const fullSolution = correctOpt
    ? i18n.loc(correctOpt.label)
    : i18n.loc(ticket.mentorClue ?? ticket.notes);

  // Tier 1: General direction based on workType & symptom
  let tier1 = L4(
    `Fokus pada gejala utama yang dilaporkan ${ticket.reporterName} (${ticket.workType}). Pastikan tiket sudah di-ACC sebelum memulai tindakan.`,
    `Focus on the primary symptom reported by ${ticket.reporterName} (${ticket.workType}). Ensure the ticket is accepted (ACC) before acting.`,
    `${ticket.reporterName}が報告した主症状（${ticket.workType}）に注目し、まずチケットを受諾(ACC)してください。`,
    `重点关注 ${ticket.reporterName} 报告的主要症状（${ticket.workType}），操作前请先受理 (ACC) 工单。`,
  );

  // Tier 2: Specific diagnostic area / app / physical location
  let tier2 = L4(
    `Periksa perangkat di ${loc}. Cek log perangkat dan status indikator sebelum memilih tindakan perbaikan.`,
    `Inspect the device at ${loc}. Read the device log and status indicators before taking repair actions.`,
    `${loc} の機器を点検し、修復前にデバイスログと状態表示を確認してください。`,
    `前往 ${loc} 检查设备，执行修复前先阅读设备日志与状态指示。`,
  );

  // Tier 3: Concrete technical root-cause clue derived from deviceConfig / mentorClue
  let tier3 = ticket.mentorClue
    ? i18n.loc(ticket.mentorClue)
    : i18n.loc(ticket.notes);

  // Specialize Tier 1-3 dynamically by actual root cause in deviceConfig
  if (ticket.category === 'power' || ticket.category === 'slow_pc') {
    tier1 = L4(
      'Ini kasus hardware PC fisik. Ikuti alur diagnosa sistematis dari daya/koneksi/memori/suhu — jangan ganti part sebelum inspeksi!',
      'This is a physical PC hardware case. Follow systematic power/seating/memory/thermal diagnosis — inspect before swapping parts!',
      'PCハードウェア障害です。電源・接続・メモリ・温度を順に点検し、確認前に部品交換しないでください。',
      '这是 PC 物理硬件故障。请按供电/接插/内存/散热顺序排查，先检测再决定是否换件！',
    );
    tier2 = L4(
      `Menuju ke ${loc} (atau buka 3D Repair Workspace) dan matikan sakelar PSU (OFF) sebelum membuka panel samping casing.`,
      `Go to ${loc} (or open 3D Repair Workspace) and switch the PSU OFF before opening the case side panel.`,
      `${loc}（または3Dリペア作業台）へ向かい、サイドパネルを開く前に必ずPSU電源をOFFにしてください。`,
      `前往 ${loc}（或打开 3D 维修台），打开机箱侧板前务必先关闭电源开关 (OFF)。`,
    );

    if (cfg.psuFaulty) {
      tier3 = L4(
        'Akar masalah: PSU rusak (0V pada rail +12V). Inspeksi PSU lalu ganti dengan PSU 500W baru dari Inventory, nyalakan PSU, dan uji POST.',
        'Root cause: Dead PSU (0V on +12V rail). Inspect PSU, replace with a spare 500W PSU from Inventory, switch ON, and run POST.',
        '根本原因：PSU故障(0V)。在庫の500W PSUへ交換し、電源ON後にPOSTテストを実行してください。',
        '根因：电源损坏 (0V)。请从库存更换 500W 电源，通电后执行 POST 测试。',
      );
    } else if (cfg.outletTripped || cfg.cableLoose) {
      tier3 = L4(
        'Akar masalah: Jalur listrik AC (stopkontak trip / kabel IEC kendor). Inspeksi PSU lalu rapikan kabel IEC & reset stopkontak — tidak perlu ganti PSU.',
        'Root cause: AC power path (tripped breaker / loose IEC cord). Inspect PSU, reseat IEC cord & reset outlet — no PSU replacement needed.',
        '根本原因：AC電源経路（ブレーカー遮断/ケーブル緩み）。PSU交換は不要で、電源線とコンセントを復旧します。',
        '根因：交流供电异常（插座跳闸或电源线松动）。插紧电源线并复位插座即可，无需换电源。',
      );
    } else if (cfg.atx24Loose || cfg.eps8Loose) {
      tier3 = L4(
        'Akar masalah: Konektor daya internal 24-Pin ATX / 8-Pin EPS di motherboard longgar. Matikan PSU, inspeksi motherboard, lalu kencangkan konektornya.',
        'Root cause: Loose 24-Pin ATX / 8-Pin EPS motherboard cable. Switch PSU OFF, inspect motherboard, and reseat the power plugs.',
        '根本原因：24ピンATX / 8ピンEPSケーブルの緩み。電源OFF後にしっかり挿し直してください。',
        '根因：主板 24 针 ATX / 8 针 EPS 供电线松动。断电后检查主板并重新插紧。',
      );
    } else if (cfg.frontPanelLoose) {
      tier3 = L4(
        'Akar masalah: Pin Front Panel (PWR_SW) terlepas dari motherboard sehingga tombol power tidak merespons. Matikan PSU lalu pasang ulang pin PWR_SW.',
        'Root cause: Front Panel PWR_SW header unplugged so the power button does not respond. Switch PSU OFF and reconnect PWR_SW.',
        '根本原因：フロントパネルPWR_SW端子抜け。電源OFF後に再接続してください。',
        '根因：前面板 PWR_SW 开机跳线脱落导致开机键无反应。断电后重插即可。',
      );
    } else if (cfg.ramFaulty || cfg.ramIncompatible) {
      tier3 = L4(
        'Akar masalah: Modul RAM di Slot B2 rusak/tidak kompatibel (Motherboard Q670M memakai DDR4). Matikan PSU, lepas RAM B2, dan pasang spare RAM DDR4 8GB.',
        'Root cause: Slot B2 RAM is defective/incompatible (Q670M requires DDR4). Power OFF, eject Slot B2, and install spare DDR4 8GB.',
        '根本原因：スロットB2のRAM不良/不適合(DDR4必須)。電源OFF後に取り外し、在庫のDDR4 8GBを装着。',
        '根因：B2 槽内存损坏或不兼容（主板需 DDR4）。断电拔出 B2 内存并安装库存 DDR4 8GB。',
      );
    } else if (cfg.ramLoose || cfg.ramA2Unlatched || cfg.ramB2Unlatched) {
      tier3 = L4(
        'Akar masalah: Modul RAM tidak duduk rata / klip pengunci terbuka (3× beep). Matikan PSU lalu reseat dan kunci klip RAM — tidak perlu ganti modul.',
        'Root cause: Unseated RAM module / open retention latch (3× beeps). Power OFF, reseat, and lock latches — no replacement needed.',
        '根本原因：RAMの接触不良・爪の緩み。電源OFF後に挿し直してロックしてください。',
        '根因：内存条松动或卡扣未扣紧（3 声蜂鸣）。断电后重新插紧锁死即可，无需换新。',
      );
    } else if (cfg.fanHeaderUnplugged || cfg.fanDusty) {
      tier3 = L4(
        'Akar masalah: Pendinginan CPU terganggu (debu tebal heatsink / kabel 4-pin CPU_FAN terlepas). Matikan PSU, bersihkan debu & pastikan header CPU_FAN terpasang.',
        'Root cause: CPU thermal issue (clogged heatsink dust / unplugged 4-pin CPU_FAN). Power OFF, clean dust & plug in CPU_FAN.',
        '根本原因：CPU冷却異常（埃詰まり・CPU_FAN抜け）。電源OFF後に清掃・再接続してください。',
        '根因：CPU 散热故障（积灰或 4 针风扇线松脱）。断电清灰并插好 CPU_FAN 供电线。',
      );
    } else if (cfg.storageFaulty || cfg.storageLoose || cfg.sataDataUnplugged) {
      tier3 = L4(
        'Akar masalah: Storage boot bermasalah (kabel SATA/M.2 kendor atau SSD rusak). Matikan PSU, inspeksi storage, lalu reseat kabel atau ganti SSD jika FAULTY.',
        'Root cause: Boot storage fault (loose M.2/SATA cable or failed SSD). Power OFF, inspect storage, reseat or replace only if FAULTY.',
        '根本原因：起動ストレージ異常。電源OFF後にストレージとSATA線を点検し、故障時のみ交換。',
        '根因：启动盘异常（接口松动或硬盘损坏）。断电排查存储与 SATA 线，仅损坏时更换。',
      );
    }
  } else if (ticket.category === 'printer') {
    tier1 = L4(
      'Printer MFP memiliki gangguan mekanis jalur kertas sekaligus antrean cetak. Ingat selalu SOP K3 kelistrikan!',
      'The MFP printer has a paper path fault plus print queue blockage. Remember electrical safety SOP!',
      '複合機の紙詰まりと印刷キュー詰まりが複合しています。安全SOPを忘れずに！',
      '复合打印机同时存在卡纸与打印队列堵塞问题，切记遵守断电安全规范！',
    );
    tier2 = L4(
      `Menuju ${loc}. Matikan daya printer (OFF) terlebih dahulu sebelum membuka kompartemen Tray 1, Front Cover, atau Rear Duplexer.`,
      `Head to ${loc}. Power OFF the printer first before opening Tray 1, Front Cover, or Rear Duplexer compartments.`,
      `${loc} へ移動し、カバーを開ける前に必ずプリンター電源をOFFにしてください。`,
      `前往 ${loc}，打开进纸盒、前盖或后置双面器前必须先关闭打印机电源。`,
    );
    tier3 = L4(
      'Urutan lengkap: Matikan daya → Buka kompartemen bermasalah & tarik semua kertas macet → Tutup semua pintu → Bersihkan Print Spooler → Nyalakan daya & Uji Cetak.',
      'Exact sequence: Power OFF → Open jammed bays & pull all sheets → Close all doors → Flush Print Spooler → Power ON & Run Test Page.',
      '手順：電源OFF→詰まった紙を全て除去→全扉を閉める→スプーラークリア→電源ON→テスト印刷。',
      '完整顺序：断电 → 开仓取出全部卡纸 → 关紧所有舱门 → 清理打印队列 → 通电打印测试页。',
    );
  } else if (ticket.category === 'lan' || ticket.category === 'network_disruption') {
    tier1 = L4(
      'Gangguan jaringan Layer 1/2: cek apakah masalahnya kabel Cat6, port switch/VLAN, atau broadcast loop.',
      'Layer 1/2 network fault: determine whether the cause is a Cat6 cable, switch port VLAN, or broadcast loop.',
      'ネットワークL1/L2障害：Cat6ケーブル、スイッチポート/VLAN、またはループを確認しましょう。',
      '网络物理层/链路层故障：排查是否为六类网线、交换机 VLAN 或广播环路问题。',
    );
    tier2 = L4(
      'Cek NetOps Tools di NusaOS untuk melihat Matriks Port Switch SW-01, atau kunjungi Meja Crimping & Ruang Server.',
      'Open NetOps Tools in NusaOS to inspect the SW-01 Switch Port Matrix, or visit the Crimping Bench & Server Room.',
      'NusaOSのNetOpsツールでスイッチポートを確認するか、圧着ベンチとサーバールームへ向かいましょう。',
      '在 NusaOS 打开 NetOps 工具查看 SW-01 端口矩阵，或前往压线台与服务器机房。',
    );
  } else if (ticket.category === 'ac') {
    tier1 = L4(
      'Periksa kode error pada display unit AC terlebih dahulu untuk menentukan apakah ini ranah IT atau Facility HVAC.',
      'Inspect the AC display error code first to see if it is within IT scope or requires Facility HVAC escalation.',
      'まずエアコンのエラーコードを確認し、IT対応範囲か施設管理(HVAC)へのエスカレーションか判断します。',
      '先查看空调面板故障代码，判断是 IT 可处理的设置问题还是需升级设施部的高压故障。',
    );
    tier2 = L4(
      `Menuju ${loc} dan jalankan inspeksi kode error AC.`,
      `Go to ${loc} and run the AC error code inspection.`,
      `${loc} へ向かい、エアコンの診断を実行してください。`,
      `前往 ${loc} 执行空调故障代码检查。`,
    );
    if (ticket.requiresEscalation) {
      tier3 = L4(
        'Kode error tegangan tinggi/kompresor (E4/E6): JANGAN bongkar unit! Gunakan tombol Eskalasi Aman ke Facility HVAC.',
        'High-voltage compressor/refrigerant fault (E4/E6): DO NOT disassemble! Use Safe Escalation to Facility HVAC.',
        '高圧コンプレッサー/冷媒エラー(E4/E6)：分解厳禁！施設管理HVACへ安全にエスカレーションしてください。',
        '高压压缩机/制冷剂故障 (E4/E6)：严禁拆解！请使用安全升级功能转交设施部 HVAC。',
      );
    }
  } else if (ticket.category === 'account' || ticket.category === 'access_request') {
    tier1 = L4(
      'Masalah akun/izin domain Active Directory. Tidak perlu bongkar hardware PC.',
      'Active Directory account or permission issue. No physical hardware disassembly needed.',
      'Active Directoryアカウント・権限の問題です。ハードウェア分解は不要です。',
      '域控账号或权限问题，无需拆解硬件。',
    );
    tier2 = L4(
      `Buka aplikasi System Admin (AD) di NusaOS atau periksa perangkat ${loc} sesuai catatan SOP.`,
      `Open System Admin (AD) in NusaOS or inspect ${loc} per the SOP notes.`,
      `NusaOSのシステム管理(AD)を開くか、SOPメモに従い ${loc} を確認してください。`,
      `在 NusaOS 中打开系统管理 (AD)，或按 SOP 提示检查 ${loc}。`,
    );
  } else if (ticket.category === 'server_infra' || ticket.category === 'ups_alarm') {
    tier1 = L4(
      'Gangguan infrastruktur server: bedakan apakah ini layanan software (bisa remote) atau kerusakan fisik di Ruang Server.',
      'Server infrastructure fault: distinguish between a stopped service (remote fix) and a physical Server Room fault.',
      'サーバーインフラ障害：リモート修復可能なサービス停止か、サーバールームの物理障害か切り分けます。',
      '服务器架构故障：先区分是可远程修复的服务停止，还是机房内的物理硬件故障。',
    );
    tier2 = L4(
      'Buka Konsol Server Admin di NusaOS untuk melihat host yang terdampak; jika UNREACHABLE atau RAID/UPS rusak, datangi Ruang Server.',
      'Open Server Admin Console in NusaOS to check affected hosts; if UNREACHABLE or RAID/UPS faulted, head to the Server Room.',
      'NusaOSのサーバー管理コンソールで状態を確認し、物理障害ならサーバールームへ向かってください。',
      '在 NusaOS 打开服务器管理控制台查看状态；若显示不可达或 RAID/UPS 故障，请前往机房检修。',
    );
  }

  return {
    caseId: ticket.id,
    tier1,
    tier2,
    tier3,
    fullSolution,
  };
}

/**
 * Dynamically derives 3-tier root-cause-specific hints for any Blue Team SecurityIncidentCase.
 */
export function buildCyberIncidentHints(inc: SecurityIncidentCase): ProgressiveHintSet {
  const correctRc = inc.rootCauseOptions.find((o) => o.correct);
  const fullSolution = correctRc ? i18n.loc(correctRc.label) : i18n.loc(inc.summary);

  const tier1 = inc.isFalsePositive
    ? L4(
        `Hati-hati! Jangan langsung isolasi ${inc.affectedHost} atau kunci akun ${inc.affectedUser}. Verifikasi dulu apakah aktivitas ini sah atau serangan nyata.`,
        `Careful! Don't rush to isolate ${inc.affectedHost} or lock ${inc.affectedUser}. Verify first whether this alert is legitimate activity or a real attack.`,
        `注意！${inc.affectedHost} をすぐ隔離せず、正規のIT作業（誤検知）か本物の攻撃かをログで確認してください。`,
        `注意！切勿仓促隔离 ${inc.affectedHost} 或锁定账号，先核实日志判断是否为合法运维引起的误报。`,
      )
    : L4(
        `Insiden ${inc.code} (${i18n.loc(inc.categoryLabel)}) melibatkan host ${inc.affectedHost} dan akun ${inc.affectedUser}. Mulai dengan mengumpulkan minimal ${inc.minEvidenceCount} bukti log.`,
        `Incident ${inc.code} (${i18n.loc(inc.categoryLabel)}) involves host ${inc.affectedHost} and user ${inc.affectedUser}. Start by collecting at least ${inc.minEvidenceCount} log evidence items.`,
        `インシデント ${inc.code} は ${inc.affectedHost} と ${inc.affectedUser} に関連しています。まず最低 ${inc.minEvidenceCount} 件のログ証拠を集めましょう。`,
        `事件 ${inc.code} 涉及主机 ${inc.affectedHost} 与用户 ${inc.affectedUser}，请先收集至少 ${inc.minEvidenceCount} 条关键日志证据。`,
      );

  const neededTools: string[] = ['SIEM Simulator / Event Viewer'];
  if (inc.requiresQuarantine || inc.requiresProcessKill || inc.requiresIpBlock || inc.requiresPersistenceRemoval || inc.requiresConfigFix || inc.requiresDeepScan) {
    neededTools.push('Endpoint Security (NusaShield EDR)');
  }
  if (inc.requiresAccountLock || inc.requiresIsolate) {
    neededTools.push('Incident Response');
  }

  const tier2 = L4(
    `Area diagnosa relevan: filter host "${inc.affectedHost}" di ${neededTools.join(' → ')}. Perhatikan IOC: ${inc.iocs.slice(0, 2).join(', ') || inc.sourceIp}.`,
    `Relevant diagnostic path: filter host "${inc.affectedHost}" in ${neededTools.join(' → ')}. Watch IOCs: ${inc.iocs.slice(0, 2).join(', ') || inc.sourceIp}.`,
    `調査ルート：${neededTools.join(' → ')} で "${inc.affectedHost}" を絞り込み、IOC (${inc.iocs.slice(0, 2).join(', ') || inc.sourceIp}) を追跡してください。`,
    `排查路径：在 ${neededTools.join(' → ')} 中筛选主机 "${inc.affectedHost}"，重点追踪 IOC：${inc.iocs.slice(0, 2).join(', ') || inc.sourceIp}。`,
  );

  let tier3: string;
  if (inc.isFalsePositive) {
    tier3 = L4(
      `Ini adalah FALSE POSITIVE! Kumpulkan bukti log di SIEM/Event Viewer, pilih Root Cause aktivitas resmi/false positive, lalu klik "Tutup sebagai False Positive" (tanpa isolasi/lock akun).`,
      `This is a FALSE POSITIVE! Collect log evidence in SIEM/Event Viewer, select the benign/false-positive Root Cause, then click "Dismiss as False Positive" (do not isolate or lock).`,
      `これは誤検知(FALSE POSITIVE)です！証拠収集と原因選択後、隔離せずに「誤検知としてクローズ」を実行してください。`,
      `此告警为误报 (FALSE POSITIVE)！收集日志并选择误报根因后，直接点击“按误报关闭”，切勿隔离主机或锁号。`,
    );
  } else {
    const actions: string[] = [];
    if (inc.requiresQuarantine) actions.push(L4('Karantina malware di EDR', 'Quarantine malware in EDR', 'EDRでマルウェア隔離', '在 EDR 隔离恶意文件'));
    if (inc.requiresProcessKill) actions.push(L4('Hentikan proses mencurigakan di EDR', 'Kill suspicious process in EDR', '不審プロセス終了', '终止可疑进程'));
    if (inc.requiresPersistenceRemoval) actions.push(L4('Hapus persistence di EDR', 'Remove persistence in EDR', '永続化アーティファクト削除', '清除持久化后门'));
    if (inc.requiresIpBlock) actions.push(L4(`Blokir IP ${inc.sourceIp} di Firewall EDR`, `Block IP ${inc.sourceIp} in EDR Firewall`, `IP ${inc.sourceIp} を遮断`, `在防火墙封禁 ${inc.sourceIp}`));
    if (inc.requiresConfigFix) actions.push(L4('Perbaiki konfigurasi keamanan di EDR', 'Fix security config in EDR', 'EDR設定修復', '修复 EDR 安全配置'));
    if (inc.requiresAccountLock) actions.push(L4(`Kunci akun ${inc.affectedUser}`, `Lock account ${inc.affectedUser}`, `${inc.affectedUser} をロック`, `锁定账号 ${inc.affectedUser}`));
    if (inc.requiresIsolate) actions.push(L4(`Isolasi host ${inc.affectedHost}`, `Isolate host ${inc.affectedHost}`, `${inc.affectedHost} を隔離`, `隔离主机 ${inc.affectedHost}`));
    if (inc.requiresDeepScan) actions.push(L4('Jalankan Deep Scan EDR', 'Run EDR Deep Scan', 'ディープスキャン実行', '执行深度扫描'));

    tier3 = L4(
      `Langkah teknis wajib: ${actions.join(' → ')}. Lalu pilih Root Cause: "${fullSolution}"${inc.recommendEscalate ? ' dan eskalasikan ke Senior SOC L2.' : ' lalu Selesaikan Insiden.'}`,
      `Required technical steps: ${actions.join(' → ')}. Then select Root Cause: "${fullSolution}"${inc.recommendEscalate ? ' and escalate to Senior SOC L2.' : ' and resolve the incident.'}`,
      `必須手順：${actions.join(' → ')}。その後、根本原因「${fullSolution}」を選択して完了します。`,
      `关键步骤：${actions.join(' → ')}。随后选择根因“${fullSolution}”并完成闭环。`,
    );
  }

  return {
    caseId: inc.id,
    tier1,
    tier2,
    tier3,
    fullSolution,
  };
}

export class ProgressiveHintManager {
  private unlockedTiers = new Map<string, number>();
  private openPanels = new Set<string>();

  getUnlockedTier(caseId: string): number {
    return this.unlockedTiers.get(caseId) ?? 0;
  }

  isOpen(caseId: string): boolean {
    return this.openPanels.has(caseId);
  }

  toggleOpen(caseId: string): boolean {
    if (this.openPanels.has(caseId)) {
      this.openPanels.delete(caseId);
      return false;
    }
    this.openPanels.add(caseId);
    return true;
  }

  unlockNextTier(
    caseId: string,
    difficulty?: DifficultyManager,
  ): { ok: boolean; newTier: number; scoreCost: number; blockedByDifficulty: boolean } {
    const cur = this.getUnlockedTier(caseId);
    const next = cur + 1;
    const maxTier = difficulty?.config.maxHintTier ?? 3;
    if (next > 3 || next > maxTier) {
      return { ok: false, newTier: cur, scoreCost: 0, blockedByDifficulty: false };
    }
    const cost = difficulty?.config.hintTierCosts[next - 1] ?? 0;
    this.unlockedTiers.set(caseId, next);
    this.openPanels.add(caseId);
    return { ok: true, newTier: next, scoreCost: cost, blockedByDifficulty: false };
  }

  reset(): void {
    this.unlockedTiers.clear();
    this.openPanels.clear();
  }
}

export function renderHintWidgetHtml(
  hints: ProgressiveHintSet,
  manager: ProgressiveHintManager,
  difficulty?: DifficultyManager,
  isCompletedOrFailed = false,
): string {
  const open = manager.isOpen(hints.caseId) || isCompletedOrFailed;
  const tier = manager.getUnlockedTier(hints.caseId);
  const maxTier = difficulty?.config.maxHintTier ?? 3;
  const nextTier = tier + 1;
  const canUnlockMore = !isCompletedOrFailed && nextTier <= maxTier;
  const nextCost = difficulty?.config.hintTierCosts[nextTier - 1] ?? 0;

  const tierLabels = [
    L4('Catatan 1 • Cek Awal', 'Note 1 • Initial Check', 'メモ1・初期確認', '记录 1 • 初始检查'),
    L4('Catatan 2 • Area Terkait', 'Note 2 • Target System', 'メモ2・確認箇所', '记录 2 • 目标区域'),
    L4('Catatan 3 • Prosedur SOP', 'Note 3 • SOP Procedure', 'メモ3・SOP手順', '记录 3 • SOP 步骤'),
  ];

  const unlockedHtml: string[] = [];
  if (tier >= 1) {
    unlockedHtml.push(`<div class="ph-tier ph-t1"><strong>${tierLabels[0]}</strong><div>${hints.tier1}</div></div>`);
  }
  if (tier >= 2) {
    unlockedHtml.push(`<div class="ph-tier ph-t2"><strong>${tierLabels[1]}</strong><div>${hints.tier2}</div></div>`);
  }
  if (tier >= 3) {
    unlockedHtml.push(`<div class="ph-tier ph-t3"><strong>${tierLabels[2]}</strong><div>${hints.tier3}</div></div>`);
  }
  if (isCompletedOrFailed) {
    unlockedHtml.push(`
      <div class="ph-tier ph-sol">
        <strong>${L4('Ringkasan Penyelesaian', 'Verified Resolution', '解決サマリー', '标准解决方案')}</strong>
        <div>${hints.fullSolution}</div>
      </div>
    `);
  }

  let unlockBtnHtml = '';
  if (canUnlockMore) {
    const costTag =
      nextCost > 0
        ? ` (-${nextCost} ${L4('Skor', 'Score', 'スコア', '分')})`
        : '';
    unlockBtnHtml = `
      <button type="button" class="btn-secondary os-xs-btn ph-unlock-btn" data-ph-unlock="${hints.caseId}">
        ${L4(`Buka Catatan SOP ${nextTier}`, `Open SOP Note ${nextTier}`, `SOPメモ${nextTier}を開く`, `查看 SOP 记录 ${nextTier}`)}${costTag}
      </button>
    `;
  }

  return `
    <div class="ph-box${open ? ' ph-open' : ''}" data-ph-box="${hints.caseId}">
      <button type="button" class="ph-header" data-ph-toggle="${hints.caseId}" aria-expanded="${open ? 'true' : 'false'}">
        <span class="ph-title">${L4('Catatan SOP & Referensi Internal', 'Internal SOP & Runbook Notes', '社内SOP・ランブック参照', '内部 SOP 与排查参考')}</span>
        <span class="ph-meta">${tier}/${maxTier} ${open ? '▾' : '▸'}</span>
      </button>
      <div class="ph-body${open ? '' : ' hidden'}" data-ph-body>
        ${
          unlockedHtml.length > 0
            ? unlockedHtml.join('')
            : `<div class="ph-empty">${L4('Butuh referensi cepat? Buka catatan SOP internal di bawah atau langsung ngobrol sama Mas Arif di Ruang IT.', 'Need a quick reference? Pull an internal SOP note below or check in with Mas Arif in the IT Room.', '参照が必要な場合は下の社内SOPを開くか、IT室のアリフ先輩に相談できます。', '需要速查参考？可展开下方内部 SOP 记录，或直接去 IT 室问 Arif。')}</div>`
        }
        <div class="ph-actions">${unlockBtnHtml}</div>
      </div>
    </div>
  `;
}

export function bindHintWidget(
  scope: HTMLElement,
  manager: ProgressiveHintManager,
  difficulty: DifficultyManager,
  hooks: {
    onAudioClick: () => void;
    onScoreDeduct?: (cost: number) => void;
    onRerender: () => void;
  },
): void {
  scope.querySelectorAll<HTMLButtonElement>('[data-ph-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.phToggle!;
      hooks.onAudioClick();
      manager.toggleOpen(id);
      hooks.onRerender();
    });
  });
  scope.querySelectorAll<HTMLButtonElement>('[data-ph-unlock]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.phUnlock!;
      const res = manager.unlockNextTier(id, difficulty);
      if (res.ok) {
        hooks.onAudioClick();
        if (res.scoreCost > 0) {
          hooks.onScoreDeduct?.(res.scoreCost);
        }
        hooks.onRerender();
      }
    });
  });
}
