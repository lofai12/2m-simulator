import { loadState, saveState } from '@pillowfort/web-kit/platform';
import type { SecurityIncidentCase } from '../desktop/desktop-types';
import { i18n } from '../i18n';
import type { DeviceState, LocalizedText, Ticket, UrgentIncident } from '../types';

export type ReviewTaskKind = 'ticket' | 'cyber_incident' | 'urgent_incident';
export type ReviewOutcome = 'success' | 'escalated' | 'dismissed_fp' | 'failed';

export interface TaskReviewRecord {
  id: string;
  taskId: string;
  kind: ReviewTaskKind;
  title: string;
  completedAt: string;
  outcome: ReviewOutcome;
  symptoms: string;
  rootCause: string;
  diagnosticSteps: string[];
  solution: string;
  whyItWorked: string;
  mistakesMade: string[];
  conceptLearned: string;
  extraExplanation: string;
}

const STORAGE_KEY = 'day_in_it_learning_history_v1';
const MAX_HISTORY_ITEMS = 40;

function L4(id: string, en: string, ja: string, zh: string): string {
  const lang = i18n.lang;
  if (lang === 'id') return id;
  if (lang === 'ja') return ja;
  if (lang === 'zh') return zh;
  return en;
}

function getCategoryConcept(category: Ticket['category']): {
  concept: LocalizedText;
  whyWorked: LocalizedText;
  extra: LocalizedText;
} {
  switch (category) {
    case 'power':
    case 'slow_pc':
      return {
        concept: {
          id: 'Diagnosa Hardware PC & Keselamatan Kelistrikan (POST, PSU, RAM, Thermal)',
          en: 'PC Hardware Diagnosis & Electrical Safety (POST, PSU, RAM, Thermals)',
          ja: 'PCハードウェア診断と電気安全 (POST・PSU・RAM・冷却)',
          zh: 'PC 硬件诊断与用电安全 (POST、电源、内存、散热)',
        },
        whyWorked: {
          id: 'Memeriksa jalur daya, dudukan RAM/SSD, dan pendinginan CPU secara sistematis dalam kondisi PSU OFF menghilangkan akar masalah tanpa merusak komponen sehat.',
          en: 'Systematically verifying power rails, RAM/SSD seating, and CPU cooling with PSU OFF resolved the true hardware fault without damaging healthy parts.',
          ja: 'PSU OFFの安全状態で電源・RAM/SSD・冷却を体系的に確認したことで、正常部品を傷めず根本原因を解決できました。',
          zh: '在断电安全状态下依次排查供电、内存/硬盘接触与散热，精准排除硬件根因且避免了误损正常部件。',
        },
        extra: {
          id: 'Di lingkungan kerja nyata, 60% kasus "PC mati / No Display" disebabkan konektor longgar, RAM tidak duduk sempurna, atau debu heatsink — bukan kerusakan motherboard.',
          en: 'In real IT support, over 60% of "dead PC / No Display" calls come from loose cables, unseated RAM, or clogged heatsinks rather than a dead motherboard.',
          ja: '実務のPC起動不良の6割以上は、マザーボード故障ではなくケーブル緩みやRAM接触不良・埃詰まりが原因です。',
          zh: '真实运维中超六成“不开机/黑屏”源自线缆松动、内存接触不良或积灰，而非主板报废。',
        },
      };
    case 'printer':
      return {
        concept: {
          id: 'Perawatan Printer MFP, K3 Roller Fuser & Layanan Print Spooler',
          en: 'MFP Printer Servicing, Fuser Safety SOP & Print Spooler',
          ja: '複合機メンテナンス・定着器安全SOP・Print Spooler',
          zh: '多功能打印机维护、定影器安全规范与打印队列服务',
        },
        whyWorked: {
          id: 'Mematikan daya melindungi fuser panas & roller saat kertas macet ditarik, sementara membersihkan Print Spooler membuang job rusak yang memblokir antrean.',
          en: 'Powering off protected the hot fuser and rollers during jam extraction, while flushing Print Spooler cleared corrupted jobs blocking the queue.',
          ja: '電源OFFで定着器とローラーを保護しつつ紙詰まりを除去し、スプーラーの破損ジョブも一掃できました。',
          zh: '断电保护了高温定影器与滚轮，同时清空 Print Spooler 移除了堵塞队列的损坏打印任务。',
        },
        extra: {
          id: 'Layanan Print Spooler (spoolsv.exe) berjalan di sisi OS/server cetak — jika macet, merestart layanan ini sering lebih cepat daripada me-reboot seluruh PC.',
          en: 'The Print Spooler service (spoolsv.exe) runs in Windows — restarting it resolves stalled queues much faster than rebooting the entire workstation.',
          ja: 'Print Spooler (spoolsv.exe) の再起動は、PC全体を再起動するより迅速に印刷詰まりを復旧できます。',
          zh: '重启 Windows 的 Print Spooler (spoolsv.exe) 服务往往比重启整台电脑更快恢复打印队列。',
        },
      };
    case 'lan':
    case 'network_disruption':
    case 'internet':
    case 'wifi':
      return {
        concept: {
          id: 'Troubleshooting Jaringan Berlapis (OSI Layer 1–3: Cat6 T568B, VLAN, DNS, Routing)',
          en: 'Layered Network Troubleshooting (OSI Layers 1–3: Cat6 T568B, VLAN, DNS, Routing)',
          ja: '階層型ネットワーク障害対応 (OSI L1〜L3: Cat6・VLAN・DNS・経路)',
          zh: '分层网络排障 (OSI 1–3 层：六类网线 T568B、VLAN、DNS、路由)',
        },
        whyWorked: {
          id: 'Memverifikasi jalur fisik (kabel/port), segmentasi VLAN, dan konfigurasi IP/DNS memulihkan komunikasi dua arah antara endpoint dan server internal.',
          en: 'Verifying physical link integrity, VLAN assignment, and IP/DNS configuration restored clean end-to-end packet flow.',
          ja: '物理リンク・VLAN設定・IP/DNS構成を順に検証したことで、エンドツーエンド通信が正常復旧しました。',
          zh: '从物理链路、VLAN 划分到 IP/DNS 配置逐层排查，彻底恢复了终端到内网服务器的双向通信。',
        },
        extra: {
          id: 'Selalu pisahkan masalah konektivitas IP (Ping 10.10.0.x) dari masalah resolusi nama (DNS Lookup) agar diagnosa jaringan tidak salah arah.',
          en: 'Always separate IP reachability (Ping IP) from name resolution (DNS Lookup) so you never waste time replacing cables for a DNS fault.',
          ja: 'IP到達性(Ping)と名前解決(DNS)を切り分けることで、無駄な配線交換を防げます。',
          zh: '始终将 IP 连通性 (Ping IP) 与域名解析 (DNS) 分开测试，避免把 DNS 故障误判为网线问题。',
        },
      };
    case 'ac':
      return {
        concept: {
          id: 'Batas Kewenangan IT vs Facility HVAC & Kepatuhan K3 Tegangan Tinggi',
          en: 'IT vs. Facility HVAC Escalation Boundary & High-Voltage Safety',
          ja: 'ITと施設管理(HVAC)の権限境界・高圧機器安全SOP',
          zh: 'IT 与设施部门 (HVAC) 职责边界及高压安全规范',
        },
        whyWorked: {
          id: 'Memeriksa kode error terlebih dahulu memastikan tindakan sesuai kompetensi: perawatan ringan oleh IT atau eskalasi aman ke Facility untuk kompresor/freon.',
          en: 'Inspecting the error code first ensured safe action: light mode/filter service by IT or safe escalation to Facility for compressor/refrigerant faults.',
          ja: 'エラーコードを事前確認したことで、軽微対応か施設部門への安全エスカレーションかを正しく判断できました。',
          zh: '先读取故障码再决策，确保仅由 IT 处理基础设置，高压故障则安全升级至设施部。',
        },
        extra: {
          id: 'Eskalasi yang disertai kode error dan lokasi detail mempercepat penanganan tim Facility tanpa membahayakan keselamatan staf IT.',
          en: 'Escalating with exact error codes and room details helps Facility technicians arrive with the right tools while keeping IT staff safe.',
          ja: 'エラーコードと場所を添えたエスカレーションは、安全を守りつつ設備側の迅速な復旧を助けます。',
          zh: '附带准确故障码与房间信息的升级工单，既保障 IT 人员安全又能让设施团队高效到场维修。',
        },
      };
    case 'security':
      return {
        concept: {
          id: 'Respon Insiden Keamanan Siber (Revoke Token, MFA, Blokir Domain IOC)',
          en: 'Cybersecurity Incident Response (Token Revocation, MFA Rotation, IOC Blocking)',
          ja: 'サイバーセキュリティ対応（セッション失効・MFA再設定・IOC遮断）',
          zh: '网络安全应急处置（吊销会话令牌、重置 MFA、封禁威胁域名）',
        },
        whyWorked: {
          id: 'Mencabut sesi aktif memutus akses pelaku seketika, rotasi password+MFA mencegah login ulang, dan blokir domain melindungi seluruh karyawan lain.',
          en: 'Revoking active tokens cut attacker access immediately, password+MFA rotation blocked re-entry, and gateway blocking protected the rest of the company.',
          ja: 'セッション失効で攻撃者のアクセスを即時遮断し、MFA再登録とドメインブロックで全社への波及を防ぎました。',
          zh: '吊销令牌立即切断攻击者会话，重置密码与 MFA 防止再次登录，网关封禁则保护了全公司员工。',
        },
        extra: {
          id: 'Mengganti password saja sering tidak cukup jika token OAuth/SSO lama masih aktif — selalu lakukan Revoke All Sessions pada kasus phishing.',
          en: 'Changing a password alone is often not enough if stolen OAuth/SSO session tokens remain valid — always revoke active sessions after phishing.',
          ja: 'パスワード変更だけでは盗まれたSSOトークンが残るため、フィッシング時は必ず全セッションを失効させます。',
          zh: '遭遇钓鱼时仅改密码往往不够，必须同时吊销所有已签发的 OAuth/SSO 活跃会话令牌。',
        },
      };
    default:
      return {
        concept: {
          id: `Manajemen Tiket SLA & Troubleshooting ${category.toUpperCase()}`,
          en: `SLA Ticket Management & ${category.toUpperCase()} Troubleshooting`,
          ja: `SLAチケット管理・${category.toUpperCase()}トラブル対応`,
          zh: `SLA 工单管理与 ${category.toUpperCase()} 故障排查`,
        },
        whyWorked: {
          id: 'Mengikuti alur verifikasi log, perbaikan terarah, uji hasil, dan konfirmasi pelapor memastikan gangguan benar-benar tuntas.',
          en: 'Following log inspection, targeted remediation, verification testing, and reporter sign-off guaranteed a complete fix.',
          ja: 'ログ確認→原因に即した修復→動作検証→依頼者確認の正規手順により、確実な復旧を達成しました。',
          zh: '遵循日志排查、精准修复、功能验证与报修人确认的标准闭环，确保问题彻底解决。',
        },
        extra: {
          id: 'Konfirmasi langsung dengan pengguna sebelum menutup tiket mencegah "reopen ticket" dan membangun kepercayaan antar departemen.',
          en: 'Confirming directly with the requester before closing a ticket prevents ticket reopens and builds cross-department trust.',
          ja: 'クローズ前の依頼者確認はチケット再発を防ぎ、部署間の信頼を高めます。',
          zh: '结单前向报修人确认可有效避免工单返工，并提升跨部门信任度。',
        },
      };
  }
}

export function buildTicketReview(
  ticket: Ticket,
  device: DeviceState | undefined,
  outcome: ReviewOutcome,
  officeTime: string,
  recordedMistakes: string[],
): TaskReviewRecord {
  const correctOpt = ticket.resolutionOptions.find((o) => o.correct);
  const rootCause = correctOpt
    ? i18n.loc(correctOpt.label)
    : ticket.resolutionSummary || i18n.loc(ticket.notes);
  const meta = getCategoryConcept(ticket.category);

  const steps = ticket.actionHistory.map((h) => `[${h.time}] ${h.text}`);
  if (steps.length === 0 && device && device.logs.length > 0) {
    steps.push(...device.logs.slice(-4));
  }

  return {
    id: `REV-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    taskId: ticket.id,
    kind: 'ticket',
    title: `${ticket.id}: ${i18n.loc(ticket.title)}`,
    completedAt: officeTime,
    outcome,
    symptoms: i18n.loc(ticket.description),
    rootCause,
    diagnosticSteps: steps.slice(-6),
    solution: ticket.resolutionSummary || rootCause,
    whyItWorked: i18n.loc(meta.whyWorked),
    mistakesMade: recordedMistakes,
    conceptLearned: i18n.loc(meta.concept),
    extraExplanation: i18n.loc(meta.extra),
  };
}

export function buildCyberIncidentReview(
  inc: SecurityIncidentCase,
  outcome: ReviewOutcome,
  officeTime: string,
  recordedMistakes: string[],
): TaskReviewRecord {
  const correctRc = inc.rootCauseOptions.find((o) => o.correct);
  const rootCause = correctRc ? i18n.loc(correctRc.label) : i18n.loc(inc.summary);
  const steps = inc.timeline.slice(-6).map((t) => `[${t.time}] ${t.text}`);

  const whyItWorked = inc.isFalsePositive
    ? L4(
        'Memverifikasi log SIEM & Event Viewer membuktikan ini adalah aktivitas sah (False Positive), sehingga menutup kasus tanpa isolasi menjaga operasional bisnis tetap berjalan.',
        'Correlating SIEM & Event Viewer logs proved this was legitimate activity (False Positive), so dismissing without isolation kept business operations uninterrupted.',
        'SIEMとEvent Viewerの相関確認で誤検知(False Positive)と特定し、不要な隔離を避けて業務を守りました。',
        '通过 SIEM 与事件查看器交叉验证确认为误报 (False Positive)，避免误隔离从而保障了正常办公运转。',
      )
    : L4(
        'Mengumpulkan bukti IOC terlebih dahulu, melakukan containment sesuai cakupan (karantina/blokir IP/isolasi/persistence), dan memverifikasi root cause menghentikan penyebaran ancaman secara tuntas.',
        'Collecting IOC evidence first, applying targeted containment (quarantine/IP block/isolation/persistence cleanup), and verifying root cause stopped the threat completely.',
        'IOC証拠を収集し、適切な封じ込め（隔離・IP遮断・永続化除去）と根本原因特定を行うことで脅威を完全に無力化しました。',
        '先取证收集 IOC，再精准执行隔离/封禁/清除持久化，最后验证根因，彻底阻断了威胁扩散。',
      );

  const extraExplanation = L4(
    `Host terdampak: ${inc.affectedHost} (${inc.affectedUser}) • Source IP: ${inc.sourceIp}. Selalu ikuti kerangka PICERL (Identification → Containment → Eradication → Recovery → Lessons Learned).`,
    `Affected host: ${inc.affectedHost} (${inc.affectedUser}) • Source IP: ${inc.sourceIp}. Always follow the PICERL framework (Identification → Containment → Eradication → Recovery → Lessons Learned).`,
    `対象ホスト: ${inc.affectedHost} (${inc.affectedUser}) • 送信元IP: ${inc.sourceIp}。PICERL手順に沿って対応しましょう。`,
    `受影响主机：${inc.affectedHost} (${inc.affectedUser}) • 源 IP：${inc.sourceIp}。请持续遵循 PICERL 标准响应框架。`,
  );

  return {
    id: `REV-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    taskId: inc.code,
    kind: 'cyber_incident',
    title: `${inc.code}: ${i18n.loc(inc.title)}`,
    completedAt: officeTime,
    outcome,
    symptoms: i18n.loc(inc.summary),
    rootCause,
    diagnosticSteps: steps,
    solution: inc.resolutionNote || rootCause,
    whyItWorked,
    mistakesMade: recordedMistakes,
    conceptLearned: `Blue Team SOC • ${i18n.loc(inc.categoryLabel)}`,
    extraExplanation,
  };
}

export function buildUrgentIncidentReview(
  inc: UrgentIncident,
  outcome: ReviewOutcome,
  officeTime: string,
): TaskReviewRecord {
  const steps = inc.stepLogs.map((l) => i18n.loc(l));
  const solution =
    outcome === 'failed'
      ? L4(
          `Insiden melewati batas waktu. Langkah ideal: ${inc.stepLabels.map((s) => i18n.loc(s)).join(' → ')}.`,
          `Incident expired before completion. Ideal steps: ${inc.stepLabels.map((s) => i18n.loc(s)).join(' → ')}.`,
          `時間切れ。推奨手順：${inc.stepLabels.map((s) => i18n.loc(s)).join(' → ')}。`,
          `事件已超时。标准处置步骤：${inc.stepLabels.map((s) => i18n.loc(s)).join(' → ')}。`,
        )
      : outcome === 'escalated'
        ? L4(
            'Dieskalasi cepat ke Tim Infrastruktur L2 / Senior agar dampak bisnis segera terkendali.',
            'Escalated rapidly to L2 Infrastructure / Senior Tech to contain business impact.',
            '影響を抑えるためL2インフラ/先輩技術者へ迅速にエスカレーションしました。',
            '及时升级至 L2 架构团队/资深工程师，快速控制了业务影响。',
          )
        : inc.stepLabels.map((s) => i18n.loc(s)).join(' → ');

  return {
    id: `REV-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    taskId: inc.id,
    kind: 'urgent_incident',
    title: `${inc.id}: ${i18n.loc(inc.title)}`,
    completedAt: officeTime,
    outcome,
    symptoms: i18n.loc(inc.summary),
    rootCause: i18n.loc(inc.impact),
    diagnosticSteps: steps.length > 0 ? steps : [i18n.loc(inc.triageHint)],
    solution,
    whyItWorked:
      outcome === 'failed'
        ? L4(
            'Pada insiden darurat (P1), melakukan penilaian dampak (Impact Assessment) cepat dan segera menuju lokasi atau eskalasi ke L2 mencegah downtime berkepanjangan.',
            'During urgent P1 incidents, rapid impact assessment followed by immediate on-site action or L2 escalation prevents prolonged downtime.',
            '緊急インシデント(P1)では迅速な影響評価と現場対応・L2エスカレーション判断が鍵です。',
            '面对 P1 级紧急事件，迅速评估业务影响并果断现场处置或升级 L2 是缩短宕机的关键。',
          )
        : L4(
            'Triase dampak terlebih dahulu lalu mengeksekusi langkah mitigasi berurutan memulihkan layanan bisnis kritis tepat waktu.',
            'Triaging impact first and executing sequential mitigation steps restored critical business services on time.',
            '影響評価を先に行い段階的に復旧手順を実行したことで、重要業務を迅速に回復できました。',
            '先研判影响范围再分步执行应急预案，按时恢复了关键办公服务。',
          ),
    mistakesMade:
      outcome === 'failed'
        ? [
            L4(
              'Batas waktu respon insiden darurat habis sebelum layanan pulih.',
              'Urgent incident response timer expired before service restoration.',
              '復旧完了前に緊急対応の制限時間を超過しました。',
              '在服务恢复前超出了紧急响应时限。',
            ),
          ]
        : [],
    conceptLearned: L4(
      'Triase Insiden Darurat (P1 Triage & Escalation)',
      'Urgent Incident Triage (P1 Response & Escalation)',
      '緊急インシデント・トリアージ (P1対応とエスカレーション)',
      '紧急事件分级响应与升级 (P1 Triage)',
    ),
    extraExplanation: i18n.loc(inc.triageHint),
  };
}

export class LearningHistoryStore {
  public records: TaskReviewRecord[] = [];
  private listeners: Array<() => void> = [];

  async hydrate(): Promise<void> {
    const saved = await loadState<TaskReviewRecord[]>(STORAGE_KEY, []);
    if (Array.isArray(saved)) {
      this.records = saved.filter((r) => r && typeof r.id === 'string' && typeof r.title === 'string').slice(0, MAX_HISTORY_ITEMS);
    }
  }

  add(record: TaskReviewRecord): void {
    this.records.unshift(record);
    if (this.records.length > MAX_HISTORY_ITEMS) {
      this.records.length = MAX_HISTORY_ITEMS;
    }
    void saveState(STORAGE_KEY, this.records);
    for (const cb of this.listeners) cb();
  }

  onChange(cb: () => void): () => void {
    this.listeners.push(cb);
    return () => {
      this.listeners = this.listeners.filter((fn) => fn !== cb);
    };
  }
}

export function renderPostTaskReviewModal(
  container: HTMLElement,
  record: TaskReviewRecord,
  hooks: {
    onClose: () => void;
    onOpenHistory?: () => void;
    onAudioClick: () => void;
  },
): void {
  const outcomeBadge =
    record.outcome === 'failed'
      ? `<span class="badge badge-urgent">${L4('BELUM TUNTAS / TERLEWAT', 'UNRESOLVED / EXPIRED', '未完了・時間切れ', '未完成 / 超时')}</span>`
      : record.outcome === 'escalated'
        ? `<span class="badge badge-escalated">${L4('DIESKALASI AMAN ✓', 'SAFELY ESCALATED ✓', '安全エスカレーション ✓', '安全升级 ✓')}</span>`
        : record.outcome === 'dismissed_fp'
          ? `<span class="badge badge-resolved">${L4('FALSE POSITIVE TERVERIFIKASI ✓', 'FALSE POSITIVE VERIFIED ✓', '誤検知確認済 ✓', '已确认误报 ✓')}</span>`
          : `<span class="badge badge-resolved">${L4('TIKET TUNTAS ✓', 'RESOLVED ✓', '対応完了 ✓', '已解决 ✓')}</span>`;

  container.className = 'modal-panel ptr-modal-panel';
  container.innerHTML = `
    <div class="modal-header">
      <div>
        <div class="modal-eyebrow">${L4('ARSIP LOG KERJA • SERVICEDESK PRO', 'WORK LOG ARCHIVE • SERVICEDESK PRO', '作業ログアーカイブ・SERVICEDESK PRO', '运维工作日志 • SERVICEDESK PRO')}</div>
        <h2 class="modal-title">${record.title}</h2>
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        ${outcomeBadge}
        <button type="button" class="modal-close-btn" data-ptr-close>${i18n.t('closeEsc')}</button>
      </div>
    </div>

    <div class="modal-body ptr-body">
      <div class="ptr-concept-banner">
        <span class="ptr-concept-tag">${L4('AREA OPERASIONAL', 'OPERATIONAL AREA', '担当領域', '运维领域')}</span>
        <strong>${record.conceptLearned}</strong>
      </div>

      <div class="ptr-grid">
        <div class="ptr-card">
          <div class="hud-label">${L4('GEJALA LAPANGAN', 'REPORTED SYMPTOMS', '報告された症状', '现场症状')}</div>
          <p>${record.symptoms}</p>
        </div>
        <div class="ptr-card ptr-card-accent">
          <div class="hud-label">${L4('AKAR MASALAH (ROOT CAUSE)', 'ROOT CAUSE', '根本原因', '根本原因')}</div>
          <p>${record.rootCause}</p>
        </div>
        <div class="ptr-card">
          <div class="hud-label">${L4('TINDAKAN & SOLUSI', 'RESOLUTION APPLIED', '実施した対策', '采用的解决方案')}</div>
          <p>${record.solution}</p>
        </div>
        <div class="ptr-card ptr-card-ok">
          <div class="hud-label">${L4('RINGKASAN TEKNIS', 'TECHNICAL SUMMARY', '技術サマリー', '技术说明')}</div>
          <p>${record.whyItWorked}</p>
        </div>
      </div>

      ${
        record.diagnosticSteps.length > 0
          ? `
        <div class="ptr-section">
          <div class="hud-label">${L4('JEJAK PEMERIKSAAN', 'DIAGNOSTIC TRAIL', '実施した診断プロセス', '排查过程记录')}</div>
          <ul class="ptr-list">
            ${record.diagnosticSteps.map((s) => `<li>${s}</li>`).join('')}
          </ul>
        </div>
      `
          : ''
      }

      ${
        record.mistakesMade.length > 0
          ? `
        <div class="ptr-section ptr-mistakes">
          <div class="hud-label" style="color:#fca5a5;">${L4('CATATAN INSIDEN / SOP', 'INCIDENT / SOP NOTES', 'ミス記録とSOP改善点', '操作失误与 SOP 提醒')}</div>
          <ul class="ptr-list">
            ${record.mistakesMade.map((m) => `<li>${m}</li>`).join('')}
          </ul>
        </div>
      `
          : `
        <div class="ptr-clean-badge">
          ${L4('Penanganan selesai tanpa catatan pelanggaran SOP.', 'Resolved cleanly with zero SOP flags.', 'SOP違反ゼロで的確に解決しました。', '零失误规范闭环。')}
        </div>
      `
      }

      <div class="ptr-extra">
        <div class="hud-label">${L4('CATATAN LAPANGAN', 'FIELD NOTE', '実務メモ', '运维笔记')}</div>
        <p>${record.extraExplanation}</p>
      </div>

      <div class="ptr-footer">
        <span class="gfx-note">${L4('Tersimpan di Arsip Log Kerja (NusaOS).', 'Archived in Work Log (NusaOS).', 'NusaOSの作業ログに記録されました。', '已归档至 NusaOS 工作日志。')}</span>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${
            hooks.onOpenHistory
              ? `<button type="button" class="btn-secondary" data-ptr-history>${L4('Buka Arsip Kerja', 'Work Archive', '作業履歴を見る', '查看工作档案')}</button>`
              : ''
          }
          <button type="button" class="btn-primary" data-ptr-close>${L4('Lanjut Shift', 'Continue Shift', '業務へ戻る', '继续值班')}</button>
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-ptr-close]').forEach((el) => {
    el.addEventListener('click', () => {
      hooks.onAudioClick();
      hooks.onClose();
    });
  });
  container.querySelector('[data-ptr-history]')?.addEventListener('click', () => {
    hooks.onAudioClick();
    hooks.onOpenHistory?.();
  });
}

let historyFilter: 'all' | ReviewTaskKind = 'all';
let selectedHistoryId = '';

function kindLabel(kind: ReviewTaskKind): string {
  if (kind === 'cyber_incident') return L4('SOC SIBER', 'CYBER SOC', 'SOC対応', '安全事件');
  if (kind === 'urgent_incident') return L4('INSIDEN P1', 'P1 INCIDENT', '緊急P1', '紧急 P1');
  return L4('TIKET IT', 'IT TICKET', 'ITチケット', 'IT 工单');
}

export function renderLearningHistoryView(
  body: HTMLElement,
  store: LearningHistoryStore,
  hooks: { onAudioClick: () => void },
): void {
  const filtered =
    historyFilter === 'all'
      ? store.records
      : store.records.filter((r) => r.kind === historyFilter);
  const selected = filtered.find((r) => r.id === selectedHistoryId) ?? filtered[0] ?? null;
  if (selected) selectedHistoryId = selected.id;

  const rerender = () => renderLearningHistoryView(body, store, hooks);

  body.innerHTML = `
    <div class="os-pad os-stack">
      <div class="os-toolbar">
        <div class="os-tabs" style="margin:0;">
          <button type="button" class="os-tab ${historyFilter === 'all' ? 'active' : ''}" data-lh-filter="all">${L4('Semua', 'All', 'すべて', '全部')} (${store.records.length})</button>
          <button type="button" class="os-tab ${historyFilter === 'ticket' ? 'active' : ''}" data-lh-filter="ticket">${L4('Tiket IT', 'IT Tickets', 'ITチケット', 'IT 工单')}</button>
          <button type="button" class="os-tab ${historyFilter === 'cyber_incident' ? 'active' : ''}" data-lh-filter="cyber_incident">${L4('Cybersecurity', 'Cybersecurity', 'セキュリティ', '网络安全')}</button>
          <button type="button" class="os-tab ${historyFilter === 'urgent_incident' ? 'active' : ''}" data-lh-filter="urgent_incident">${L4('Insiden P1', 'P1 Incidents', '緊急インシデント', '紧急事件')}</button>
        </div>
      </div>

      ${
        filtered.length === 0
          ? `<div class="detail-box" style="color:#94a3b8;font-size:13px;">${L4(
              'Belum ada log penanganan tersimpan. Selesaikan tiket ServiceDesk, insiden siber SOC, atau insiden darurat selama shift untuk membangun rekam jejak & catatan teknis Anda!',
              'No work debriefs archived yet. Resolve a ServiceDesk ticket, SOC cyber incident, or urgent incident during your shift to build your troubleshooting log!',
              'まだ作業ログがありません。シフト中にチケットやセキュリティインシデントを解決すると自動的に記録されます。',
              '暂无运维复盘记录。在值班期间解决 ServiceDesk 工单、安全事件或紧急事件后，系统将自动归档技术日志！',
            )}</div>`
          : `
        <div class="ticket-layout">
          <div class="ticket-list">
            ${filtered
              .map(
                (r) => `
              <button type="button" class="ticket-item ${selected?.id === r.id ? 'selected' : ''}" data-lh-pick="${r.id}">
                <div class="ticket-item-top">
                  <span class="ticket-id">${r.taskId} • ${r.completedAt}</span>
                  <span class="os-pill ${r.outcome === 'failed' ? 'crit' : 'ok'}">${r.outcome === 'failed' ? 'FAIL' : 'OK'}</span>
                </div>
                <div class="ticket-item-title">${r.title}</div>
                <div class="ticket-item-meta">${r.conceptLearned}</div>
              </button>
            `,
              )
              .join('')}
          </div>

          <div class="detail-box">
            ${
              selected
                ? `
              <div class="ptr-concept-banner" style="margin-bottom:8px;">
                <span class="ptr-concept-tag">🔧 ${selected.conceptLearned}</span>
                <span class="os-pill neutral" style="font-size:10px;">${kindLabel(selected.kind)} • ${selected.completedAt}</span>
              </div>
              <h3 style="font-size:15px;color:#f8fafc;margin-bottom:8px;">${selected.title}</h3>
              <div class="ptr-grid">
                <div class="ptr-card">
                  <div class="hud-label">${L4('GEJALA LAPANGAN', 'REPORTED SYMPTOMS', '報告された症状', '现场症状')}</div>
                  <p>${selected.symptoms}</p>
                </div>
                <div class="ptr-card ptr-card-accent">
                  <div class="hud-label">${L4('AKAR MASALAH', 'ROOT CAUSE', '根本原因', '根本原因')}</div>
                  <p>${selected.rootCause}</p>
                </div>
                <div class="ptr-card">
                  <div class="hud-label">${L4('SOLUSI', 'RESOLUTION', '対策', '解决方案')}</div>
                  <p>${selected.solution}</p>
                </div>
                <div class="ptr-card ptr-card-ok">
                  <div class="hud-label">${L4('ALASAN TEKNIS', 'WHY IT WORKED', '有効だった理由', '技术原理')}</div>
                  <p>${selected.whyItWorked}</p>
                </div>
              </div>
              ${
                selected.mistakesMade.length > 0
                  ? `<div class="ptr-section ptr-mistakes" style="margin-top:8px;"><div class="hud-label" style="color:#fca5a5;">${L4('CATATAN KESALAHAN', 'MISTAKES NOTED', 'ミス記録', '失误记录')}</div><ul class="ptr-list">${selected.mistakesMade.map((m) => `<li>${m}</li>`).join('')}</ul></div>`
                  : ''
              }
              <div class="ptr-extra" style="margin-top:8px;">
                <div class="hud-label">📋 ${L4('CATATAN LAPANGAN', 'FIELD NOTE', '実務メモ', '运维笔记')}</div>
                <p>${selected.extraExplanation}</p>
              </div>
            `
                : ''
            }
          </div>
        </div>
      `
      }
    </div>
  `;

  body.querySelectorAll<HTMLButtonElement>('[data-lh-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      hooks.onAudioClick();
      historyFilter = btn.dataset.lhFilter as typeof historyFilter;
      rerender();
    });
  });
  body.querySelectorAll<HTMLButtonElement>('[data-lh-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      hooks.onAudioClick();
      selectedHistoryId = btn.dataset.lhPick!;
      rerender();
    });
  });
}
