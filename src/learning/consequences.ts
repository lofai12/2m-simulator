import { i18n } from '../i18n';
import type { LocalizedText } from '../types';

export interface ConsequenceLesson {
  category: string;
  title: LocalizedText;
  whyItMatters: LocalizedText;
  betterAction: LocalizedText;
}

const LESSONS: Array<{ match: RegExp; lesson: ConsequenceLesson }> = [
  {
    match: /esd|live power|psu|electric|listrik|daya/i,
    lesson: {
      category: 'K3 Hardware & ESD',
      title: {
        id: 'Bahaya Listrik Aktif & ESD',
        en: 'Live Power & ESD Hazard',
        ja: '通電作業・静電気(ESD)リスク',
        zh: '带电作业与静电 (ESD) 风险',
      },
      whyItMatters: {
        id: 'Menyentuh RAM, SSD, atau motherboard saat PSU masih ON berisiko menimbulkan korsleting (short circuit) yang merusak komponen secara permanen.',
        en: 'Touching RAM, SSDs, or the motherboard while the PSU is live can cause an electrical short circuit and permanently damage components.',
        ja: 'PSUがONのまま内部部品に触れると短絡(ショート)を起こし、基板を永久破損させる恐れがあります。',
        zh: '电源未断开时触碰内存、硬盘或主板极易引发短路并造成永久性硬件损坏。',
      },
      betterAction: {
        id: 'Selalu matikan sakelar PSU ke posisi OFF (0V) sebelum melepas atau memasang komponen internal.',
        en: 'Always switch the PSU rocker to OFF (0V) before removing or installing internal hardware.',
        ja: '内部作業の前に必ずPSUスイッチをOFF(0V)にしてください。',
        zh: '拆装内部硬件前务必先将电源开关拨至 OFF (0V)。',
      },
    },
  },
  {
    match: /printer|jam|roller|fuser/i,
    lesson: {
      category: 'K3 Printer MFP',
      title: {
        id: 'Menarik Kertas Saat Printer Menyala',
        en: 'Clearing Jam While Printer Is Powered On',
        ja: '通電中の紙詰まり除去',
        zh: '打印机通电状态下强行拉纸',
      },
      whyItMatters: {
        id: 'Unit fuser printer laser bersuhu tinggi dan roller penggerak tetap aktif saat daya menyala — menarik paksa bisa merobek kertas di dalam atau merusak gear.',
        en: 'Laser printer fusers run hot and feed rollers remain engaged under power — pulling paper live can tear sheets inside or strip drive gears.',
        ja: '通電中は定着器(フューザー)が高温でローラーも駆動しており、無理に引くと破損の原因になります。',
        zh: '通电时定影器高温且滚轮处于啮合状态，强行抽纸容易撕裂纸张或损坏齿轮。',
      },
      betterAction: {
        id: 'Matikan daya printer dulu, buka kompartemen, tarik kertas perlahan, tutup rapat, baru bersihkan Print Spooler.',
        en: 'Power OFF the printer first, open compartments, gently extract jammed sheets, close latches, then flush Print Spooler.',
        ja: '電源をOFFにしてからカバーを開け、慎重に紙を取り除き、閉めてからスプーラーをクリアします。',
        zh: '先关闭电源，再打开仓门缓慢取出卡纸，合上舱门后再清理打印队列。',
      },
    },
  },
  {
    match: /incompatible|ddr5|ddr4|mismatch|kompatib/i,
    lesson: {
      category: 'Kompatibilitas Hardware',
      title: {
        id: 'Ketidakcocokan Standar Komponen',
        en: 'Hardware Compatibility Mismatch',
        ja: 'ハードウェア規格の不一致',
        zh: '硬件规格不兼容',
      },
      whyItMatters: {
        id: 'Motherboard DDR4 memiliki notch fisik, tegangan, dan memory controller berbeda dari DDR5. Memasang modul yang salah membuat PC gagal POST.',
        en: 'A DDR4 motherboard has a different physical keyway, voltage, and memory controller than DDR5. Installing the wrong generation prevents POST.',
        ja: 'DDR4マザーボードはDDR5と物理形状・電圧・コントローラが異なるため起動(POST)できません。',
        zh: 'DDR4 主板与 DDR5 在防呆口、电压和内存控制器上均不兼容，安装错误会导致无法通过 POST。',
      },
      betterAction: {
        id: 'Cek tab Spesifikasi Motherboard (Q670M DDR4) terlebih dahulu sebelum mengambil spare part dari Inventory.',
        en: 'Check the Motherboard Specs tab (Q670M DDR4) before pulling replacement memory from Inventory.',
        ja: '部品交換前にマザーボード仕様タブ(DDR4対応)を確認しましょう。',
        zh: '更换前请先核对主板规格标签（Q670M DDR4）再领取备件。',
      },
    },
  },
  {
    match: /unnecessary|healthy|stock|waste|spare|part/i,
    lesson: {
      category: 'Efisiensi Diagnosa & Aset',
      title: {
        id: 'Mengganti Komponen yang Masih Sehat',
        en: 'Replacing a Healthy Component',
        ja: '正常部品の不要な交換',
        zh: '误换完好的硬件部件',
      },
      whyItMatters: {
        id: 'Mengganti spare part tanpa memastikan kerusakannya menghabiskan stok gudang IT dan anggaran perusahaan tanpa menyelesaikan akar masalah.',
        en: 'Swapping spare parts without confirming a fault wastes IT stock and company budget without addressing the actual root cause.',
        ja: '故障を確認せずに部品を交換すると在庫と予算を浪費し、根本原因も解決しません。',
        zh: '未确认故障就更换备件会浪费 IT 库存与公司预算，且无法解决真正根因。',
      },
      betterAction: {
        id: 'Lakukan inspeksi komponen dulu dan hanya ganti part yang benar-benar berstatus FAULTY/Rusak.',
        en: 'Inspect components first and only replace parts confirmed as FAULTY.',
        ja: 'まず点検を実行し、故障(FAULTY)と確定した部品のみ交換しましょう。',
        zh: '先执行检查诊断，仅更换确认损坏 (FAULTY) 的部件。',
      },
    },
  },
  {
    match: /report|root cause|akar masalah|laporan/i,
    lesson: {
      category: 'Dokumentasi & Root Cause',
      title: {
        id: 'Kesimpulan Akar Masalah Tidak Sesuai Bukti',
        en: 'Root Cause Does Not Match Diagnostic Evidence',
        ja: '診断証拠と一致しない根本原因',
        zh: '根因结论与诊断证据不符',
      },
      whyItMatters: {
        id: 'Laporan penyelesaian yang salah membuat catatan histori IT menyesatkan jika gangguan serupa terulang di kemudian hari.',
        en: 'Inaccurate resolution reports corrupt the IT knowledge base and mislead future technicians if the issue recurs.',
        ja: '誤った完了報告はIT履歴を汚染し、再発時の迅速な復旧を妨げます。',
        zh: '错误的结单报告会污染运维知识库，导致故障复发时误导后续排查。',
      },
      betterAction: {
        id: 'Cocokkan pilihan Root Cause dengan log perangkat, Event Viewer, atau langkah perbaikan yang baru saja berhasil.',
        en: 'Match your Root Cause selection against the device logs, Event Viewer findings, and the fix that actually worked.',
        ja: 'デバイスログや実際に成功した修復手順と照合して根本原因を選択してください。',
        zh: '请对照设备日志、事件查看器证据以及实际生效的修复操作来选择根因。',
      },
    },
  },
  {
    match: /isolat|false positive|benign|lock|firewall|block|cyber|siem|edr/i,
    lesson: {
      category: 'Cybersecurity & Incident Response',
      title: {
        id: 'Tindakan Containment Prematur / Salah Sasaran',
        en: 'Premature or Misdirected Containment Action',
        ja: '時期尚早・誤った封じ込め操作',
        zh: '过早或误伤的应急隔离操作',
      },
      whyItMatters: {
        id: 'Mengisolasi PC normal, mengunci akun sah, atau memblokir IP internal tanpa bukti memutus produktivitas karyawan dan menimbulkan komplain divisi.',
        en: 'Isolating a clean PC, locking a legitimate account, or blocking an internal IP without evidence disrupts employee productivity.',
        ja: '証拠なしに正常端末を隔離したり正規アカウントをロックすると業務停止を招きます。',
        zh: '在缺乏证据的情况下隔离正常主机、锁定合法账号或封禁内网 IP 会直接中断正常办公。',
      },
      betterAction: {
        id: 'Kumpulkan bukti dulu di SIEM Simulator & Event Viewer, verifikasi apakah True Positive atau False Positive, baru lakukan containment tepat sasaran.',
        en: 'Collect evidence in SIEM Simulator & Event Viewer first, confirm True vs. False Positive, then apply targeted containment.',
        ja: 'まずSIEMとEvent Viewerで証拠を収集し、誤検知(False Positive)でないことを確認してから封じ込めましょう。',
        zh: '先在 SIEM 和事件查看器中收集证据，确认是否为误报，再精准执行隔离与处置。',
      },
    },
  },
  {
    match: /ac|freon|kompresor|voltage|tegangan|eskalasi|escalat|format|inbox|password|audit/i,
    lesson: {
      category: 'SOP & Kepatuhan Keamanan',
      title: {
        id: 'Pelanggaran Batas Kewenangan / SOP Keamanan',
        en: 'Safety, Compliance, or Scope Violation',
        ja: '安全・コンプライアンス・権限範囲違反',
        zh: '安全合规或越权操作违规',
      },
      whyItMatters: {
        id: 'Di dunia kerja IT nyata, tindakan berisiko seperti memformat data tanpa backup, membagikan password bersama, atau membongkar AC tegangan tinggi bisa menyebabkan kehilangan data atau kecelakaan kerja.',
        en: 'In real IT operations, high-risk shortcuts like wiping drives without backup, sharing passwords, or servicing high-voltage HVAC cause data loss or injury.',
        ja: 'バックアップなしの初期化や高圧機器の分解、パスワード共有は重大事故や情報漏洩に直結します。',
        zh: '在真实 IT 运维中，无备份格式化、共享密码或私拆高压空调都会引发数据丢失或安全事故。',
      },
      betterAction: {
        id: 'Ikuti SOP: backup sebelum perubahan besar, gunakan delegasi akun resmi, dan eskalasikan kerusakan non-IT (seperti kompresor AC) ke Facility.',
        en: 'Follow SOP: back up before major changes, use proper AD delegation, and escalate non-IT electrical/HVAC faults to Facility.',
        ja: 'SOPに従い、事前バックアップ・正規権限委任・設備部門への安全なエスカレーションを徹底しましょう。',
        zh: '严格遵循 SOP：重大变更前先备份、使用域控委派权限，并将非 IT 高压设备故障升级至设施部门。',
      },
    },
  },
];

const DEFAULT_LESSON: ConsequenceLesson = {
  category: 'SOP IT Support',
  title: {
    id: 'Langkah Diagnosa Kurang Tepat',
    en: 'Diagnostic Step Mismatch',
    ja: '診断手順の不一致',
    zh: '排查步骤不匹配',
  },
  whyItMatters: {
    id: 'Tindakan yang tidak sesuai hasil diagnosa dapat memperpanjang downtime perangkat atau memicu error baru pada sistem pengguna.',
    en: 'Taking action without matching the diagnostic evidence can prolong downtime or introduce secondary issues for the user.',
    ja: '診断結果に基づかない操作はダウンタイムを延ばし、二次障害を招くことがあります。',
    zh: '脱离诊断证据盲目操作会延长故障恢复时间，甚至引入次生问题。',
  },
  betterAction: {
    id: 'Periksa log perangkat atau buka panel Hint bertingkat jika ingin memastikan arah diagnosa.',
    en: 'Review the device logs or toggle the Progressive Hint panel to confirm the right diagnostic direction.',
    ja: 'デバイスログを確認するか、段階的ヒントを開いて診断の方向性を確かめましょう。',
    zh: '查看设备日志或打开渐进式提示面板以确认正确的排查方向。',
  },
};

export function resolveConsequenceLesson(reason: string): ConsequenceLesson {
  for (const item of LESSONS) {
    if (item.match.test(reason)) {
      return item.lesson;
    }
  }
  return DEFAULT_LESSON;
}

export function formatConsequenceMessage(reason: string, repLoss: number): {
  shortToast: string;
  title: string;
  whyItMatters: string;
  betterAction: string;
  category: string;
} {
  const lesson = resolveConsequenceLesson(reason);
  const title = i18n.loc(lesson.title);
  const whyItMatters = i18n.loc(lesson.whyItMatters);
  const betterAction = i18n.loc(lesson.betterAction);
  const shortToast =
    i18n.lang === 'id'
      ? `⚠️ ${title} (-${repLoss} REP): ${whyItMatters}`
      : `⚠️ ${title} (-${repLoss} REP): ${whyItMatters}`;
  return {
    shortToast,
    title,
    whyItMatters,
    betterAction,
    category: lesson.category,
  };
}

/**
 * Tracks mistakes made on specific tasks (tickets or cyber incidents)
 * so the Post-Task Review can accurately summarize what went wrong and what was learned.
 */
export class TaskMistakeLedger {
  private mistakesByTask = new Map<string, string[]>();

  record(taskId: string, reason: string): void {
    if (!taskId) return;
    const lesson = resolveConsequenceLesson(reason);
    const entry = `${i18n.loc(lesson.title)} — ${i18n.loc(lesson.whyItMatters)}`;
    const list = this.mistakesByTask.get(taskId) ?? [];
    if (!list.includes(entry)) {
      list.push(entry);
      if (list.length > 6) list.shift();
      this.mistakesByTask.set(taskId, list);
    }
  }

  getForTask(taskId: string): string[] {
    return [...(this.mistakesByTask.get(taskId) ?? [])];
  }

  clearTask(taskId: string): void {
    this.mistakesByTask.delete(taskId);
  }

  reset(): void {
    this.mistakesByTask.clear();
  }
}
