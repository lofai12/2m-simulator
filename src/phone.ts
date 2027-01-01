import type { LocalizedText, PhoneNotification, PhoneNotificationKind, Ticket } from './types';

export type PhoneListener = (notification: PhoneNotification | null) => void;

const MAX_NOTIFICATIONS = 30;

export class PhoneNotificationSystem {
  private items: PhoneNotification[] = [];
  private listeners: PhoneListener[] = [];
  private overdueAlertedIds = new Set<string>();
  private seq = 1;

  onChange(cb: PhoneListener): void {
    this.listeners.push(cb);
  }

  getAll(): readonly PhoneNotification[] {
    return this.items;
  }

  getUnreadCount(): number {
    let count = 0;
    for (const item of this.items) {
      if (!item.read) count += 1;
    }
    return count;
  }

  markAllRead(): void {
    let changed = false;
    for (const item of this.items) {
      if (!item.read) {
        item.read = true;
        changed = true;
      }
    }
    if (changed) this.emit(null);
  }

  clearAll(): void {
    if (this.items.length === 0) return;
    this.items = [];
    this.emit(null);
  }

  reset(): void {
    this.items = [];
    this.overdueAlertedIds.clear();
    this.emit(null);
  }

  isUrgentOrVipTicket(ticket: Ticket): boolean {
    return (
      ticket.priority === 'Urgent' ||
      ticket.priority === 'High' ||
      ticket.reporterId === 'maya'
    );
  }

  pushUrgentTicketAlert(ticket: Ticket, officeTime: string): PhoneNotification {
    const isVip = ticket.reporterId === 'maya' || ticket.priority === 'Urgent';
    const title: LocalizedText = isVip
      ? {
          id: `Tiket VIP Mendesak: ${ticket.id}`,
          en: `Urgent VIP Ticket: ${ticket.id}`,
          ja: `緊急VIPチケット: ${ticket.id}`,
          zh: `紧急VIP工单: ${ticket.id}`,
        }
      : {
          id: `Tiket Prioritas Tinggi: ${ticket.id}`,
          en: `High-Priority Ticket: ${ticket.id}`,
          ja: `高優先度チケット: ${ticket.id}`,
          zh: `高优先级工单: ${ticket.id}`,
        };

    const body: LocalizedText = {
      id: `${ticket.title.id} — Lokasi: ${ticket.location.id}. Segera cek Workstation IT.`,
      en: `${ticket.title.en} — Location: ${ticket.location.en}. Check IT Workstation ASAP.`,
      ja: `${ticket.title.ja ?? ticket.title.en} — 場所: ${ticket.location.ja ?? ticket.location.en}。至急IT端末を確認してください。`,
      zh: `${ticket.title.zh ?? ticket.title.en} — 位置: ${ticket.location.zh ?? ticket.location.en}。请尽快查看IT工作站。`,
    };

    return this.push({
      kind: 'vip_ticket',
      timestamp: officeTime,
      sender: ticket.reporterName,
      senderRole: ticket.department,
      ticketId: ticket.id,
      title,
      body,
    });
  }

  pushUrgentIncidentAlert(params: {
    id: string;
    sender: string;
    department: LocalizedText;
    title: LocalizedText;
    summary: LocalizedText;
    officeTime: string;
  }): PhoneNotification {
    return this.push({
      kind: 'urgent_incident',
      timestamp: params.officeTime,
      sender: params.sender,
      senderRole: params.department,
      ticketId: params.id,
      title: params.title,
      body: params.summary,
    });
  }

  pushMorningBriefingAlert(params: {
    officeTime: string;
    headline: LocalizedText;
  }): PhoneNotification {
    return this.push({
      kind: 'briefing',
      timestamp: params.officeTime,
      sender: 'Maya',
      senderRole: {
        id: 'Supervisor Operasional',
        en: 'Operations Supervisor',
        ja: '運用スーパーバイザー',
        zh: '运营主管',
      },
      title: {
        id: 'Briefing Pagi di Ruang Meeting (08:00)',
        en: 'Morning Briefing in Meeting Room (08:00)',
        ja: '会議室で朝礼ブリーフィング (08:00)',
        zh: '会议室晨会简报 (08:00)',
      },
      body: {
        id: `Tim sedang berkumpul di Ruang Meeting untuk prioritas tiket hari ini: ${params.headline.id}. Segera bergabung!`,
        en: `The team is gathering in the Meeting Room for today’s ticket priorities: ${params.headline.en}. Head over now!`,
        ja: `本日のチケット優先事項の共有のため会議室に集合中です：${params.headline.ja ?? params.headline.en}。今すぐ参加してください！`,
        zh: `团队正在会议室集合同步今日工单重点：${params.headline.zh ?? params.headline.en}。请尽快前往参加！`,
      },
    });
  }

  pushSupervisorCheckInAlert(params: {
    officeTime: string;
    sender: string;
    senderRole: LocalizedText;
    title: LocalizedText;
    body: LocalizedText;
  }): PhoneNotification {
    return this.push({
      kind: 'supervisor_checkin',
      timestamp: params.officeTime,
      sender: params.sender,
      senderRole: params.senderRole,
      title: params.title,
      body: params.body,
    });
  }

  pushDailyReportReminderAlert(params: {
    officeTime: string;
    dayNumber: number;
  }): PhoneNotification {
    return this.push({
      kind: 'daily_report',
      timestamp: params.officeTime,
      sender: 'Maya',
      senderRole: {
        id: 'Supervisor Operasional • Laporan Harian',
        en: 'Operations Supervisor • Daily Wrap-up',
        ja: '運用スーパーバイザー・日報案内',
        zh: '运营主管 • 日终报告提醒',
      },
      title: {
        id: `Waktunya Laporan Harian IT (Hari ke-${params.dayNumber})`,
        en: `Daily IT Report Window Open (Day ${params.dayNumber})`,
        ja: `IT日報の提出時間です（${params.dayNumber}日目）`,
        zh: `IT每日工作报告已开放（第${params.dayNumber}天）`,
      },
      body: {
        id: 'Menjelang jam pulang! Buka aplikasi Laporan Harian di NusaOS Workstation untuk mengirim ringkasan shift dan klaim bonus penutup hari.',
        en: 'Approaching clock-out! Open the Daily Report app in NusaOS Workstation to submit your shift wrap-up and earn your clean wrap-up bonus.',
        ja: '退勤前のまとめ時間です！NusaOSの「日報」アプリから本日の業務報告を提出し、締めボーナスを受け取りましょう。',
        zh: '临近下班！请打开 NusaOS 工作站的「每日报告」应用提交今日班次总结，领取日终规范奖励。',
      },
    });
  }

  pushOfficeCommsAlert(params: {
    officeTime: string;
    sender: string;
    channelLabel: LocalizedText;
    title: LocalizedText;
    body: LocalizedText;
  }): PhoneNotification {
    return this.push({
      kind: 'office_comms',
      timestamp: params.officeTime,
      sender: params.sender,
      senderRole: params.channelLabel,
      title: params.title,
      body: params.body,
    });
  }

  pushProjectAssignedAlert(params: {
    id: string;
    officeTime: string;
    requester: string;
    department: LocalizedText;
    title: LocalizedText;
    deadline: string;
  }): PhoneNotification {
    return this.push({
      kind: 'it_project',
      timestamp: params.officeTime,
      sender: params.requester,
      senderRole: params.department,
      ticketId: params.id,
      title: {
        id: `Proyek IT Baru (${params.id}): ${params.title.id}`,
        en: `New IT Project (${params.id}): ${params.title.en}`,
        ja: `新規ITプロジェクト (${params.id}): ${params.title.ja ?? params.title.en}`,
        zh: `新IT项目 (${params.id})：${params.title.zh ?? params.title.en}`,
      },
      body: {
        id: `Proyek skala kantor tersedia di NusaOS -> Proyek IT! Target selesai: ${params.deadline}. Tiket biasa tetap bisa dikerjakan paralel.`,
        en: `An office-scale IT project is ready in NusaOS -> Project Manager! Target deadline: ${params.deadline}. Regular tickets remain active in parallel.`,
        ja: `NusaOSの「ITプロジェクト」に社内案件が届きました！目標期限：${params.deadline}。通常チケットと並行対応可能です。`,
        zh: `NusaOS「IT项目」中已下发新的公司级项目！截止时间：${params.deadline}，可与日常工单并行推进。`,
      },
    });
  }

  pushProjectCompletedAlert(params: {
    id: string;
    officeTime: string;
    requester: string;
    department: LocalizedText;
    title: LocalizedText;
    repReward: number;
    bonusPayFormatted: string;
  }): PhoneNotification {
    return this.push({
      kind: 'it_project',
      timestamp: params.officeTime,
      sender: params.requester,
      senderRole: params.department,
      ticketId: params.id,
      title: {
        id: `Proyek ${params.id} Selesai! (+${params.repReward} REP)`,
        en: `Project ${params.id} Completed! (+${params.repReward} REP)`,
        ja: `プロジェクト ${params.id} 完了！(+${params.repReward} REP)`,
        zh: `项目 ${params.id} 已完成！(+${params.repReward} REP)`,
      },
      body: {
        id: `Terima kasih atas implementasi ${params.title.id}! Bonus proyek ${params.bonusPayFormatted} & +${params.repReward} REP tercatat di profil karier Anda.`,
        en: `Thanks for delivering ${params.title.en}! Project bonus ${params.bonusPayFormatted} & +${params.repReward} REP credited to your career.`,
        ja: `${params.title.ja ?? params.title.en}の完遂ありがとうございます！手当 ${params.bonusPayFormatted} と +${params.repReward} REP が付与されました。`,
        zh: `感谢顺利交付「${params.title.zh ?? params.title.en}」！项目奖金 ${params.bonusPayFormatted} 与 +${params.repReward} REP 已计入履历。`,
      },
    });
  }

  pushOvertimeCrisisAlert(params: {
    officeTime: string;
    announcer: 'Maya' | 'Mas Arif';
    count: number;
    deadlineAt: string;
    departments: { id: string; en: string; ja: string; zh: string };
  }): PhoneNotification {
    const isMaya = params.announcer === 'Maya';
    const senderRole: LocalizedText = isMaya
      ? {
          id: 'Supervisor Operasional • DARURAT LEMBUR',
          en: 'Operations Supervisor • OVERTIME ALERT',
          ja: '運用スーパーバイザー・残業緊急',
          zh: '运营主管 • 加班危机警报',
        }
      : {
          id: 'Senior IT Support • DARURAT LEMBUR',
          en: 'Senior IT Support • OVERTIME ALERT',
          ja: 'シニアITサポート・残業緊急',
          zh: '高级IT支持 • 加班危机警报',
        };

    return this.push({
      kind: 'overtime_crisis',
      timestamp: params.officeTime,
      sender: params.announcer,
      senderRole,
      title: {
        id: `KRISIS LEMBUR AKHIR HARI: ${params.count} Tiket Mendesak Masuk!`,
        en: `END-OF-DAY OVERTIME CRISIS: ${params.count} Urgent Tickets Hit!`,
        ja: `終業直前の残業クライシス：緊急チケット${params.count}件殺到！`,
        zh: `下班前加班危机：突发${params.count}张紧急工单！`,
      },
      body: {
        id: isMaya
          ? `Tepat sebelum jam pulang, ${params.count} tiket mendesak dari ${params.departments.id} serentak masuk ke ServiceDesk Pro! Tahan fokus & selesaikan sebelum ${params.deadlineAt} untuk bonus lembur!`
          : `Waduh, pas mau pulang malah banjir ${params.count} tiket darurat dari ${params.departments.id}! Tetap tenang, prioritaskan yang Urgent, dan bereskan sebelum ${params.deadlineAt}!`,
        en: isMaya
          ? `Right before closing time, ${params.count} urgent tickets from ${params.departments.en} flooded ServiceDesk Pro! Stay composed and resolve them before ${params.deadlineAt} for overtime bonus!`
          : `Heads up! ${params.count} urgent end-of-day tickets from ${params.departments.en} just hit the queue! Keep your cool, triage fast, and clear them before ${params.deadlineAt}!`,
        ja: isMaya
          ? `終業直前に${params.departments.ja}から${params.count}件の緊急チケットが一斉着信しました！冷静に対処し、${params.deadlineAt}までに解決すれば残業ボーナスを支給します！`
          : `定時直前に${params.departments.ja}から${params.count}件の緊急チケットが殺到だ！落ち着いて優先順位をつけ、${params.deadlineAt}までに片付けよう！`,
        zh: isMaya
          ? `临近下班，来自${params.departments.zh}的${params.count}张紧急工单同时涌入 ServiceDesk Pro！保持冷静并在 ${params.deadlineAt} 前解决即可获得加班奖金！`
          : `糟糕！快下班时${params.departments.zh}突然涌入${params.count}张紧急工单！稳住心态，优先处理紧急单，争取在 ${params.deadlineAt} 前全部搞定！`,
      },
    });
  }

  pushOvertimeCrisisSummary(params: {
    officeTime: string;
    completed: boolean;
    resolved: number;
    total: number;
    unresolved: number;
    mistakes: number;
    repDelta: number;
    payBonusFormatted: string;
  }): PhoneNotification {
    if (params.completed) {
      return this.push({
        kind: 'overtime_crisis',
        timestamp: params.officeTime,
        sender: 'Maya',
        senderRole: {
          id: 'Supervisor Operasional • Evaluasi Lembur',
          en: 'Operations Supervisor • Overtime Review',
          ja: '運用スーパーバイザー・残業評価',
          zh: '运营主管 • 加班评估',
        },
        title: {
          id: `Krisis Lembur Tuntas! (${params.resolved}/${params.total} Tiket)`,
          en: `Overtime Crisis Cleared! (${params.resolved}/${params.total} Tickets)`,
          ja: `残業クライシス完全解決！（${params.resolved}/${params.total}件）`,
          zh: `加班危机完美化解！（${params.resolved}/${params.total}张工单）`,
        },
        body: {
          id:
            params.mistakes === 0
              ? `Luar biasa! Semua ${params.total} tiket lembur beres tanpa 1 pun kesalahan SOP! Bonus: +${params.repDelta} REP & tunjangan lembur ${params.payBonusFormatted}.`
              : `Kerja bagus! Semua ${params.total} tiket lembur berhasil diselesaikan (${params.mistakes} catatan SOP). Bonus: +${params.repDelta} REP & lembur ${params.payBonusFormatted}.`,
          en:
            params.mistakes === 0
              ? `Outstanding composure! All ${params.total} overtime crisis tickets cleared with zero SOP mistakes! Bonus: +${params.repDelta} REP & ${params.payBonusFormatted} overtime pay.`
              : `Great hustle! All ${params.total} overtime crisis tickets resolved (${params.mistakes} SOP slip(s)). Bonus: +${params.repDelta} REP & ${params.payBonusFormatted} overtime pay.`,
          ja:
            params.mistakes === 0
              ? `見事な冷静さです！全${params.total}件の残業チケットをSOPミス0で完遂！報酬：+${params.repDelta} REP・残業手当 ${params.payBonusFormatted}。`
              : `お疲れ様でした！全${params.total}件の残業チケットを解決しました（SOPミス${params.mistakes}件）。報酬：+${params.repDelta} REP・残業手当 ${params.payBonusFormatted}。`,
          zh:
            params.mistakes === 0
              ? `临危不乱！全部${params.total}张加班危机工单零失误解决！奖励：+${params.repDelta} REP 与加班费 ${params.payBonusFormatted}。`
              : `辛苦了！全部${params.total}张加班危机工单已处理完成（${params.mistakes}次SOP失误）。奖励：+${params.repDelta} REP 与加班费 ${params.payBonusFormatted}。`,
        },
      });
    }

    return this.push({
      kind: 'manager_complaint',
      timestamp: params.officeTime,
      sender: 'Maya',
      senderRole: {
        id: 'Supervisor Operasional • Evaluasi Akhir Hari',
        en: 'Operations Supervisor • End-of-Day Review',
        ja: '運用スーパーバイザー・終業評価',
        zh: '运营主管 • 日终评估',
      },
      title: {
        id: `Lembur Berakhir: ${params.unresolved} Tiket Belum Selesai (-${Math.abs(params.repDelta)} REP)`,
        en: `Overtime Ended: ${params.unresolved} Ticket(s) Unresolved (-${Math.abs(params.repDelta)} REP)`,
        ja: `残業終了：未解決${params.unresolved}件 (-${Math.abs(params.repDelta)} REP)`,
        zh: `加班结束：仍有${params.unresolved}张工单未解决 (-${Math.abs(params.repDelta)} REP)`,
      },
      body: {
        id: `Waktu lembur habis dengan ${params.resolved}/${params.total} tiket selesai (${params.unresolved} tertinggal, ${params.mistakes} kesalahan SOP). Divisi terkait kecewa — perbaiki kecepatan triase & ketenangan besok!`,
        en: `Overtime closed with ${params.resolved}/${params.total} tickets cleared (${params.unresolved} left open, ${params.mistakes} SOP mistake(s)). Affected departments are frustrated — sharpen your triage speed & composure tomorrow!`,
        ja: `残業時間が終了しました（解決 ${params.resolved}/${params.total}件・未対応 ${params.unresolved}件・SOPミス ${params.mistakes}件）。各部署から不満が出ています。明日はトリアージ速度と冷静さを意識してください。`,
        zh: `加班窗口已结束，已完成 ${params.resolved}/${params.total} 张工单（遗留 ${params.unresolved} 张，SOP失误 ${params.mistakes} 次）。相关部门已表达不满，请提升分诊速度与抗压稳定性！`,
      },
    });
  }

  checkOverdueTickets(tickets: readonly Ticket[], currentMinute: number, officeTime: string): PhoneNotification[] {
    const triggered: PhoneNotification[] = [];
    for (const t of tickets) {
      if (t.status === 'Closed') continue;
      if (this.overdueAlertedIds.has(t.id)) continue;
      if (currentMinute > t.deadlineMinute) {
        this.overdueAlertedIds.add(t.id);
        const notif = this.pushOverdueComplaint(t, officeTime);
        triggered.push(notif);
      }
    }
    return triggered;
  }

  pushOverdueComplaint(ticket: Ticket, officeTime: string): PhoneNotification {
    return this.push({
      kind: 'manager_complaint',
      timestamp: officeTime,
      sender: 'Maya',
      senderRole: {
        id: 'Supervisor Operasional',
        en: 'Operations Supervisor',
        ja: '運用スーパーバイザー',
        zh: '运营主管',
      },
      ticketId: ticket.id,
      title: {
        id: `Komplain SLA Terlambat (${ticket.id})`,
        en: `Overdue SLA Complaint (${ticket.id})`,
        ja: `SLA超過クレーム (${ticket.id})`,
        zh: `SLA超时投诉 (${ticket.id})`,
      },
      body: {
        id: `${ticket.reporterName} (${ticket.department.id}) mengeluh tiket ${ticket.id} melewati batas SLA (${ticket.deadlineAt}). Mohon segera ditangani!`,
        en: `${ticket.reporterName} (${ticket.department.en}) escalated that ticket ${ticket.id} missed its ${ticket.deadlineAt} SLA. Please resolve ASAP!`,
        ja: `${ticket.reporterName}（${ticket.department.ja ?? ticket.department.en}）からチケット ${ticket.id} がSLA期限（${ticket.deadlineAt}）を超過していると苦情がありました。至急対応してください！`,
        zh: `${ticket.reporterName}（${ticket.department.zh ?? ticket.department.en}）投诉工单 ${ticket.id} 已超过SLA期限（${ticket.deadlineAt}），请立即处理！`,
      },
    });
  }

  pushManagerPenaltyComplaint(params: {
    officeTime: string;
    repLoss: number;
    isSafety: boolean;
    warnings: number;
    reputation: number;
    reason?: string;
  }): PhoneNotification {
    const { officeTime, repLoss, isSafety, warnings, reputation } = params;

    if (isSafety) {
      return this.push({
        kind: 'manager_complaint',
        timestamp: officeTime,
        sender: 'Maya',
        senderRole: {
          id: 'Supervisor • Peringatan K3',
          en: 'Supervisor • Safety Alert',
          ja: 'スーパーバイザー・安全警告',
          zh: '主管 • 安全警告',
        },
        title: {
          id: `Teguran Keras Pelanggaran K3 (-${repLoss} REP)`,
          en: `Critical Safety Violation Warning (-${repLoss} REP)`,
          ja: `重大安全違反の警告 (-${repLoss} REP)`,
          zh: `严重安全违规警告 (-${repLoss} REP)`,
        },
        body: {
          id: `Saya terima laporan pelanggaran SOP keselamatan kerja! Peringatan tercatat (${warnings}x). Jangan pernah melampaui wewenang IT Support.`,
          en: `I just received a critical safety SOP breach report! Warning logged (#${warnings}). Never work outside authorized IT safety scope.`,
          ja: `重大な安全SOP違反の報告を受けました！警告記録（${warnings}回目）。ITサポートの権限外作業は厳禁です。`,
          zh: `我刚收到严重违反安全SOP的报告！已记录警告（第${warnings}次）。严禁超出IT支持安全权限操作。`,
        },
      });
    }

    if (reputation <= 20 || warnings >= 2) {
      return this.push({
        kind: 'manager_complaint',
        timestamp: officeTime,
        sender: 'Pak Dodi & Maya',
        senderRole: {
          id: 'HRD & Supervisor',
          en: 'HRD & Supervisor',
          ja: '人事部・スーパーバイザー',
          zh: '人事部与主管',
        },
        title: {
          id: `Teguran Kinerja & Reputasi (-${repLoss} REP)`,
          en: `Performance & Reputation Warning (-${repLoss} REP)`,
          ja: `業務評価・警告通知 (-${repLoss} REP)`,
          zh: `绩效与声誉警告 (-${repLoss} REP)`,
        },
        body: {
          id: `Beberapa divisi mengeluhkan kesalahan prosedur IT. Reputasi Anda turun ke ${reputation} REP. Periksa log perangkat dengan teliti sebelum bertindak.`,
          en: `Multiple departments reported IT SOP mistakes. Your reputation dropped to ${reputation} REP. Double-check device logs before taking action.`,
          ja: `複数部署からIT手順ミスに関する苦情が入っています。評価が ${reputation} REP に低下しました。操作前にログをよく確認してください。`,
          zh: `多个部门反馈IT流程失误，您的声誉已降至 ${reputation} REP。操作前请仔细核对设备日志。`,
        },
      });
    }

    return this.push({
      kind: 'manager_complaint',
      timestamp: officeTime,
      sender: 'Maya',
      senderRole: {
        id: 'Supervisor Operasional',
        en: 'Operations Supervisor',
        ja: '運用スーパーバイザー',
        zh: '运营主管',
      },
      title: {
        id: `Catatan Komplain SOP (-${repLoss} REP)`,
        en: `Manager SOP Complaint (-${repLoss} REP)`,
        ja: `上司からのSOP注意 (-${repLoss} REP)`,
        zh: `主管SOP投诉提醒 (-${repLoss} REP)`,
      },
      body: {
        id: `Ada laporan langkah diagnosa atau laporan penyelesaian kurang tepat. Tolong ikuti SOP kantor agar tidak ada komplain divisi lagi.`,
        en: `A department flagged an incorrect troubleshooting step or resolution report. Please follow office SOP carefully to avoid more complaints.`,
        ja: `診断手順または完了レポートに誤りがあるとの報告がありました。これ以上の苦情を防ぐため、SOPを順守してください。`,
        zh: `有部门反映排查步骤或处理报告有误。请严格遵守办公SOP，避免再次引发投诉。`,
      },
    });
  }

  private push(entry: {
    kind: PhoneNotificationKind;
    timestamp: string;
    sender: string;
    senderRole: LocalizedText;
    ticketId?: string;
    title: LocalizedText;
    body: LocalizedText;
  }): PhoneNotification {
    const notif: PhoneNotification = {
      id: `pn-${this.seq++}`,
      kind: entry.kind,
      timestamp: entry.timestamp,
      sender: entry.sender,
      senderRole: entry.senderRole,
      ticketId: entry.ticketId,
      title: entry.title,
      body: entry.body,
      read: false,
    };
    this.items.unshift(notif);
    if (this.items.length > MAX_NOTIFICATIONS) {
      this.items.length = MAX_NOTIFICATIONS;
    }
    this.emit(notif);
    return notif;
  }

  private emit(latest: PhoneNotification | null): void {
    for (const cb of this.listeners) {
      cb(latest);
    }
  }
}
