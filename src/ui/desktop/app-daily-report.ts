import { i18n } from '../../i18n';
import type { DailyRoutineSystem } from '../../routine';
import type { UrgentIncidentSystem } from '../../incidents';
import type { LocalizedText } from '../../types';
import { escapeHtml } from '../../utils/html';
import type { DesktopAppContext } from './apps-it';

export interface DailyReportAppDeps {
  routine: DailyRoutineSystem;
  incidents: UrgentIncidentSystem;
  onStartNextWorkday: () => void;
}

const STATUS_OPTIONS: Array<{ id: string; label: LocalizedText }> = [
  {
    id: 'all_clear',
    label: {
      id: 'Sistem kantor stabil, seluruh tiket prioritas tertangani sesuai SOP.',
      en: 'Office systems stable; priority tickets handled per SOP.',
      ja: '社内システム安定稼働。優先チケットはSOP通りに完了。',
      zh: '办公系统运行稳定，优先工单已按SOP妥善处理。',
    },
  },
  {
    id: 'handover_pending',
    label: {
      id: 'Sebagian tiket masih terbuka — kronologi & catatan handover sudah didokumentasikan.',
      en: 'Some tickets remain open — chronology & handover notes documented for tomorrow.',
      ja: '一部チケット継続中。経緯と引き継ぎメモを記録済み。',
      zh: '仍有少量工单待跟进——已记录排查经过与次日交接说明。',
    },
  },
  {
    id: 'maintenance_done',
    label: {
      id: 'Pengecekan jaringan, keamanan NusaOS, dan pemeliharaan rutin berjalan lancar.',
      en: 'Network checks, NusaOS security telemetry, and routine maintenance verified.',
      ja: 'ネットワーク点検・NusaOSセキュリティ・定期保守を確認済み。',
      zh: '已完成网络巡检、NusaOS 安全状态核查与日常维护。',
    },
  },
];

let selectedStatusId = 'all_clear';
let draftHandoverNote = '';

function L(idStr: string, enStr: string, jaStr: string, zhStr: string): string {
  const lang = i18n.lang;
  if (lang === 'id') return idStr;
  if (lang === 'ja') return jaStr;
  if (lang === 'zh') return zhStr;
  return enStr;
}

export function renderDailyReportApp(
  bodyEl: HTMLElement,
  ctx: DesktopAppContext,
  extra: DailyReportAppDeps,
): void {
  const { routine, incidents } = extra;
  const closedCount = ctx.tickets.tickets.filter((t) => t.status === 'Closed').length;
  const openCount = ctx.tickets.tickets.filter((t) => t.status !== 'Closed').length;
  const incHandled = incidents.history.filter(
    (i) => i.status === 'Handled' || i.status === 'SeniorAssisted' || i.status === 'Escalated',
  ).length;
  const cyberDone = ctx.career.state.cyberIncidentsResolved;
  const allClosed = ctx.tickets.allClosed();
  const canSubmitNow = routine.isWrapUpAvailable(ctx.clock.currentMinute, allClosed);
  const estBonus = routine.computeDailyReportBonus(closedCount, openCount);
  const latestRecord = routine.reportHistory.find((r) => r.dayNumber === routine.dayNumber);

  const checkPill = (done: boolean, label: string) => `
    <div class="os-pill ${done ? 'ok' : ''}" style="padding:5px 10px;font-size:12px;">
      ${done ? '✓' : '○'} ${label}
    </div>
  `;

  bodyEl.innerHTML = `
    <div class="os-app-pad" style="display:flex;flex-direction:column;gap:12px;">
      <div class="os-card" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
        <div>
          <div class="hud-label" style="margin-bottom:2px;">
            ${L(
              `LAPORAN HARIAN IT • HARI KE-${routine.dayNumber}`,
              `DAILY IT SHIFT REPORT • DAY ${routine.dayNumber}`,
              `IT業務日報 • ${routine.dayNumber}日目`,
              `IT 每日工作报告 • 第 ${routine.dayNumber} 天`,
            )}
          </div>
          <div style="font-size:16px;font-weight:700;color:#f8fafc;">
            ${i18n.loc(routine.archetype.name)}
            <span class="os-pill ok" style="margin-left:8px;vertical-align:middle;">${i18n.loc(routine.archetype.vibeTag)}</span>
          </div>
          <div class="os-sub" style="margin-top:3px;">${i18n.loc(routine.archetype.hint)}</div>
        </div>
        <div style="text-align:right;">
          <div style="font-family:var(--font-mono);font-size:18px;font-weight:700;color:#38bdf8;">${ctx.clock.formattedTime}</div>
          <div class="os-sub">${i18n.shiftPhase(ctx.clock.phase)}</div>
        </div>
      </div>

      <div class="os-card">
        <div class="hud-label" style="margin-bottom:8px;">
          ${L('CHECKLIST RUTINITAS HARIAN', 'DAILY ROUTINE CHECKLIST', '本日のルーティン確認', '每日办公例行清单')}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          ${checkPill(routine.workstationBooted, L('Nyalakan PC NusaOS', 'Boot NusaOS PC', 'PC起動', '启动工作站'))}
          ${checkPill(routine.briefingCompleted, L('Briefing Pagi', 'Morning Briefing', '朝礼ブリーフィング', '参加晨会'))}
          ${checkPill(routine.lunchBreakTaken, L('Istirahat / Makan Siang', 'Lunch / Pantry Break', '昼休み・休憩', '午休/茶水间'))}
          ${
            routine.checkIn
              ? checkPill(
                  routine.checkIn.status === 'completed',
                  L(
                    `Check-in ${routine.checkIn.speakerName}`,
                    `${routine.checkIn.speakerName} Check-in`,
                    `${routine.checkIn.speakerName} 確認`,
                    `${routine.checkIn.speakerName} 同步`,
                  ),
                )
              : ''
          }
          ${checkPill(routine.dailyReportSubmitted, L('Laporan Akhir Hari', 'Daily Report', '日報提出', '提交日报'))}
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px;">
        <div class="os-card" style="text-align:center;">
          <div class="os-sub">${L('Tiket Selesai', 'Tickets Closed', '完了チケット', '已结工单')}</div>
          <div style="font-size:22px;font-weight:700;color:#22c55e;">${closedCount}</div>
        </div>
        <div class="os-card" style="text-align:center;">
          <div class="os-sub">${L('Tiket Terbuka', 'Open / Pending', '未完了チケット', '待处理工单')}</div>
          <div style="font-size:22px;font-weight:700;color:${openCount > 0 ? '#f59e0b' : '#22c55e'};">${openCount}</div>
        </div>
        <div class="os-card" style="text-align:center;">
          <div class="os-sub">${L('Insiden Darurat', 'Urgent Incidents', '緊急インシデント', '紧急事件')}</div>
          <div style="font-size:22px;font-weight:700;color:#38bdf8;">${incHandled}</div>
        </div>
        <div class="os-card" style="text-align:center;">
          <div class="os-sub">${L('Kasus Blue Team', 'Blue Team Cases', 'Blue Team案件', '蓝队安全事件')}</div>
          <div style="font-size:22px;font-weight:700;color:#a855f7;">${cyberDone}</div>
        </div>
        <div class="os-card" style="text-align:center;">
          <div class="os-sub">${L('Proyek IT Selesai', 'IT Projects Done', '完了ITプロジェクト', '已完成IT项目')}</div>
          <div style="font-size:22px;font-weight:700;color:#818cf8;">${ctx.career.state.projectsCompleted}</div>
        </div>
      </div>

      ${
        routine.dailyReportSubmitted && latestRecord
          ? `
        <div class="os-card" style="border-color:rgba(16,185,129,0.55);background:rgba(16,185,129,0.1);">
          <div style="font-size:15px;font-weight:700;color:#34d399;margin-bottom:6px;">
            ✓ ${L(
              `Laporan Harian Hari ke-${latestRecord.dayNumber} Terkirim (${latestRecord.submittedAt})!`,
              `Day ${latestRecord.dayNumber} Daily Report Submitted (${latestRecord.submittedAt})!`,
              `${latestRecord.dayNumber}日目の業務日報を提出しました（${latestRecord.submittedAt}）！`,
              `第 ${latestRecord.dayNumber} 天工作报告已提交（${latestRecord.submittedAt}）！`,
            )}
          </div>
          <div class="os-sub" style="color:#e2e8f0;margin-bottom:6px;">
            ${L('Ringkasan', 'Summary', '概要', '总结')}: ${escapeHtml(latestRecord.statusSummaryText)}
          </div>
          ${
            latestRecord.handoverNote
              ? `<div class="os-sub" style="color:#cbd5e1;margin-bottom:6px;">${L('Catatan', 'Notes', '備考', '备注')}: ${escapeHtml(latestRecord.handoverNote)}</div>`
              : ''
          }
          <div class="os-sub" style="color:#6ee7b7;margin-bottom:12px;">
            ${L(
              `Bonus Penutup Hari: +${latestRecord.bonusRep} REP • Arsip tersimpan di File Explorer (Logs/Daily-Report-Day${latestRecord.dayNumber}.txt).`,
              `Clean Wrap-up Bonus: +${latestRecord.bonusRep} REP • Archived in File Explorer (Logs/Daily-Report-Day${latestRecord.dayNumber}.txt).`,
              `締めボーナス: +${latestRecord.bonusRep} REP • File Explorer（Logs/Daily-Report-Day${latestRecord.dayNumber}.txt）に保存済み。`,
              `日终规范奖励：+${latestRecord.bonusRep} REP • 已归档至文件管理器（Logs/Daily-Report-Day${latestRecord.dayNumber}.txt）。`,
            )}
          </div>
          <div class="os-row-btns">
            <button type="button" class="btn-primary" data-next-workday>
              ${L(
                `Pulang & Mulai Hari ke-${routine.dayNumber + 1}`,
                `Clock Out & Start Day ${routine.dayNumber + 1}`,
                `退勤して${routine.dayNumber + 1}日目を開始`,
                `下班并开始第 ${routine.dayNumber + 1} 天`,
              )}
            </button>
            <button type="button" class="btn-secondary" data-stay-office>
              ${L('Tetap di Kantor', 'Stay in Office', 'オフィスに残る', '留在办公室')}
            </button>
          </div>
        </div>
      `
          : `
        <div class="os-card">
          <div class="hud-label" style="margin-bottom:8px;">
            ${L('PILIH RINGKASAN STATUS SHIFT', 'SELECT SHIFT STATUS SUMMARY', 'シフト状況サマリーを選択', '选择今日班次状态摘要')}
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;">
            ${STATUS_OPTIONS.map(
              (opt) => `
              <button type="button" class="btn-secondary" data-report-status="${opt.id}" style="text-align:left;justify-content:flex-start;border-color:${selectedStatusId === opt.id ? '#10b981' : 'rgba(148,163,184,0.28)'};background:${selectedStatusId === opt.id ? 'rgba(16,185,129,0.16)' : 'rgba(15,23,42,0.55)'};">
                ${selectedStatusId === opt.id ? '●' : '○'} ${escapeHtml(i18n.loc(opt.label))}
              </button>
            `,
            ).join('')}
          </div>
          <div class="hud-label" style="margin-bottom:4px;">
            ${L('CATATAN HANDOVER (OPSIONAL)', 'HANDOVER NOTES (OPTIONAL)', '引き継ぎメモ（任意）', '交接备注（可选）')}
          </div>
          <input type="text" class="os-input" data-report-note value="${escapeHtml(draftHandoverNote)}" placeholder="${L(
            'Contoh: Monitor suhu server & follow-up tiket pagi besok...',
            'e.g. Keep eye on server temps & follow up pending tickets tomorrow...',
            '例：サーバー温度継続監視・明朝フォローアップ予定...',
            '例如：持续关注机房温度，明早跟进未结工单...',
          )}" />
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px;">
            <div class="os-sub">
              ${
                canSubmitNow
                  ? L(
                      `Jendela laporan terbuka! Kirim sekarang untuk bonus +${estBonus} REP.`,
                      `Wrap-up window is open! Submit now for a +${estBonus} REP bonus.`,
                      `日報提出が可能です！送信で +${estBonus} REP ボーナス獲得。`,
                      `日报窗口已开放！现在提交可获得 +${estBonus} REP 奖励。`,
                    )
                  : L(
                      'Jendela pulang reguler dibuka pukul 16:45 (atau lebih awal bila semua tiket selesai). Anda tetap dapat mengirim laporan kapan saja jika ingin mengakhiri shift.',
                      'Regular clock-out opens at 16:45 (or earlier once all tickets close). You can still submit early if you want to wrap up.',
                      '通常の提出時間は16:45からです（全チケット完了時は即時可）。早めに締めたい場合も提出できます。',
                      '常规提交时间为 16:45（或全部工单完成后）。如需提前结束班次也可立即提交。',
                    )
              }
            </div>
            <button type="button" class="btn-primary" data-submit-daily-report>
              ${L(
                `Kirim Laporan Harian (+${estBonus} REP)`,
                `Submit Daily Report (+${estBonus} REP)`,
                `日報を提出 (+${estBonus} REP)`,
                `提交每日报告 (+${estBonus} REP)`,
              )}
            </button>
          </div>
        </div>
      `
      }
    </div>
  `;

  bodyEl.querySelectorAll<HTMLElement>('[data-report-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedStatusId = btn.dataset.reportStatus ?? 'all_clear';
      ctx.audio.play('click', 0.4);
      ctx.rerender();
    });
  });

  const noteInput = bodyEl.querySelector<HTMLInputElement>('[data-report-note]');
  noteInput?.addEventListener('input', () => {
    draftHandoverNote = noteInput.value;
  });

  bodyEl.querySelector('[data-submit-daily-report]')?.addEventListener('click', () => {
    const opt = STATUS_OPTIONS.find((o) => o.id === selectedStatusId) ?? STATUS_OPTIONS[0];
    const res = routine.submitDailyReport({
      submittedAt: ctx.clock.formattedTime,
      ticketsClosed: closedCount,
      ticketsOpen: openCount,
      incidentsHandled: incHandled,
      cyberResolved: cyberDone,
      statusSummaryId: opt.id,
      statusSummaryText: i18n.loc(opt.label),
      handoverNote: draftHandoverNote.trim(),
    });
    if (res.ok && res.record) {
      const handoverTrimmed = draftHandoverNote.trim();
      draftHandoverNote = '';
      ctx.audio.play('success', 0.8);
      const accurateStatus =
        (openCount === 0 && (opt.id === 'all_clear' || opt.id === 'maintenance_done')) ||
        (openCount > 0 && opt.id === 'handover_pending');
      const hasHandoverNote = handoverTrimmed.length >= 10;
      const docEval = ctx.relationships?.recordDailyReportQuality(
        res.record.dayNumber,
        accurateStatus,
        hasHandoverNote,
        ctx.clock.formattedTime,
      );
      const totalRep = res.record.bonusRep + (docEval?.extraRep ?? 0);
      const repRes = ctx.career.addReputation(
        totalRep,
        `Submitted Day ${res.record.dayNumber} Daily IT Report`,
      );
      // Save an archived copy into NusaOS File Explorer under Logs/ (deduplicated per day)
      const reportFileId = `f_daily_report_d${res.record.dayNumber}`;
      ctx.os.files = ctx.os.files.filter((f) => f.id !== reportFileId);
      ctx.os.files.push({
        id: reportFileId,
        folder: 'Logs',
        name: `Daily-Report-Day${res.record.dayNumber}.txt`,
        size: '4 KB',
        modified: res.record.submittedAt,
        kind: 'log',
        relatedApp: 'daily_report',
        content: {
          id: `LAPORAN HARIAN IT — HARI KE-${res.record.dayNumber} [${res.record.submittedAt}]\nSuasana Hari: ${routine.archetype.name.id}\nTiket Selesai: ${res.record.ticketsClosed} | Terbuka: ${res.record.ticketsOpen}\nInsiden Darurat: ${res.record.incidentsHandled} | Blue Team: ${res.record.cyberResolved}\nRingkasan: ${res.record.statusSummaryText}\nCatatan: ${res.record.handoverNote || '-'}\nBonus Reputasi: +${totalRep} REP`,
          en: `DAILY IT REPORT — DAY ${res.record.dayNumber} [${res.record.submittedAt}]\nWorkday Type: ${routine.archetype.name.en}\nTickets Closed: ${res.record.ticketsClosed} | Open: ${res.record.ticketsOpen}\nUrgent Incidents: ${res.record.incidentsHandled} | Blue Team: ${res.record.cyberResolved}\nSummary: ${res.record.statusSummaryText}\nNotes: ${res.record.handoverNote || '-'}\nBonus Reputation: +${totalRep} REP`,
          ja: `IT業務日報 — ${res.record.dayNumber}日目 [${res.record.submittedAt}]\n勤務タイプ: ${routine.archetype.name.ja ?? routine.archetype.name.en}\n完了チケット: ${res.record.ticketsClosed} | 未完了: ${res.record.ticketsOpen}\n緊急対応: ${res.record.incidentsHandled} | Blue Team: ${res.record.cyberResolved}\n概要: ${res.record.statusSummaryText}\n備考: ${res.record.handoverNote || '-'}\n評価ボーナス: +${totalRep} REP`,
          zh: `IT每日工作报告 — 第${res.record.dayNumber}天 [${res.record.submittedAt}]\n工作日类型: ${routine.archetype.name.zh ?? routine.archetype.name.en}\n已结工单: ${res.record.ticketsClosed} | 待处理: ${res.record.ticketsOpen}\n紧急事件: ${res.record.incidentsHandled} | 蓝队事件: ${res.record.cyberResolved}\n总结: ${res.record.statusSummaryText}\n备注: ${res.record.handoverNote || '-'}\n声誉奖励: +${totalRep} REP`,
        },
      });
      ctx.toast(
        L(
          `Laporan Harian terkirim! +${totalRep} REP${docEval && docEval.extraRep > 0 ? ` (termasuk +${docEval.extraRep} kerapian dokumentasi)` : ''}.`,
          `Daily Report submitted! +${totalRep} REP${docEval && docEval.extraRep > 0 ? ` (incl. +${docEval.extraRep} neatness bonus)` : ''}.`,
          `日報を提出しました！+${totalRep} REP ボーナス獲得。`,
          `每日工作报告已提交！获得 +${totalRep} REP 奖励。`,
        ),
        'success',
      );
      if (repRes.promoted) {
        ctx.toast(i18n.t('promotedToast', { rank: repRes.newRank }), 'success');
      }
      ctx.rerender();
    }
  });

  bodyEl.querySelector('[data-next-workday]')?.addEventListener('click', () => {
    ctx.audio.play('notify', 0.7);
    extra.onStartNextWorkday();
  });

  bodyEl.querySelector('[data-stay-office]')?.addEventListener('click', () => {
    ctx.audio.play('click', 0.45);
    ctx.toast(
      L(
        'Anda masih bisa menjelajahi kantor atau mulai hari berikutnya kapan saja lewat Laporan Harian / menu Karier.',
        'Feel free to keep exploring — you can start the next workday anytime from Daily Report or Career.',
        '自由にオフィスを探索できます。日報またはキャリア画面からいつでも翌日へ進めます。',
        '您可以继续自由探索办公室，随时可在每日报告或职业面板开启下一工作日。',
      ),
      'info',
    );
  });
}
