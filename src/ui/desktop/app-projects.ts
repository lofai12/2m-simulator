import { dt } from '../../desktop/desktop-i18n';
import { i18n } from '../../i18n';
import { ITProjectSystem, type ITProject } from '../../projects';
import type { DesktopAppContext } from './apps-it';

function L(id: string, en: string, ja: string, zh: string): string {
  const lang = i18n.lang;
  if (lang === 'id') return id;
  if (lang === 'ja') return ja;
  if (lang === 'zh') return zh;
  return en;
}

function statusBadge(p: ITProject): { cls: string; label: string } {
  if (p.status === 'Active') {
    return { cls: 'badge-progress', label: L('Berjalan', 'Active', '進行中', '进行中') };
  }
  if (p.status === 'Completed') {
    return { cls: 'badge-resolved', label: L('Selesai', 'Completed', '完了', '已完成') };
  }
  return { cls: 'badge-open', label: L('Tersedia', 'Available', '受注可能', '可承接') };
}

export function renderProjectsApp(body: HTMLElement, ctx: DesktopAppContext): void {
  const { projects, career, clock, audio, toast, os } = ctx;
  if (!projects) {
    body.innerHTML = `<div class="os-pad"><div class="detail-box">Project Manager unavailable.</div></div>`;
    return;
  }

  const all = projects.projects;
  if (all.length === 0) {
    body.innerHTML = `
      <div class="os-pad os-stack">
        <div class="os-card" style="text-align:center;padding:24px;">
          <div style="font-size:15px;font-weight:700;color:#f8fafc;margin-bottom:6px;">
            ${L('Belum Ada Proyek IT Skala Kantor', 'No Office-Scale IT Projects Yet', '社内ITプロジェクトはまだありません', '暂无公司级 IT 项目')}
          </div>
          <div class="os-sub" style="margin-bottom:14px;">
            ${L(
              'Proyek IT baru akan muncul secara dinamis dari Maya atau kepala divisi saat jam kerja berlangsung. Anda tetap bisa menangani tiket harian seperti biasa.',
              'New IT projects arrive dynamically from Maya or department leads during the workday. You can continue handling daily tickets normally.',
              '勤務時間中にMayaや各部署から社内プロジェクトが動的に届きます。通常チケットと並行して進められます。',
              '工作时段内 Maya 或各部门负责人会动态下发公司级项目，您可与日常工单并行推进。',
            )}
          </div>
          <button type="button" class="btn-primary" data-prj-request>
            ${L('Cek Penugasan Proyek dari Maya', 'Check Project Assignment from Maya', 'Mayaに新規プロジェクトを確認', '向 Maya 申请新项目指派')}
          </button>
        </div>
      </div>
    `;
    body.querySelector('[data-prj-request]')?.addEventListener('click', () => {
      const spawned = projects.spawnNextProject(
        ctx.dayNumber ?? 1,
        clock.currentMinute,
        career.state.projectsCompleted,
      );
      if (spawned) {
        audio.play('notify', 0.65);
        projects.selectedProjectId = spawned.id;
        toast(
          L(
            `Proyek baru tersedia (${spawned.id}): ${i18n.loc(spawned.title)}`,
            `New project available (${spawned.id}): ${i18n.loc(spawned.title)}`,
            `新規プロジェクト到着 (${spawned.id}): ${i18n.loc(spawned.title)}`,
            `新项目已下发 (${spawned.id})：${i18n.loc(spawned.title)}`,
          ),
          'info',
        );
        ctx.onProjectStateChanged?.();
        ctx.rerender();
      }
    });
    return;
  }

  let selected =
    (projects.selectedProjectId ? projects.getById(projects.selectedProjectId) : undefined) ??
    projects.getActiveProject() ??
    all[0];
  if (!selected) selected = all[0];
  projects.selectedProjectId = selected.id;

  const prog = projects.getProgress(selected);
  const currentStage = projects.getCurrentStage(selected);
  const overdue = projects.isOverdue(selected, ctx.dayNumber ?? 1, clock.currentMinute);
  const canAccept = selected.status === 'Available';
  const isAtReportStage = selected.status === 'Active' && currentStage?.id === 'report';
  const canShortcut =
    selected.status === 'Active' && currentStage !== null && currentStage.id !== 'report';

  const listHtml = all
    .map((p) => {
      const st = statusBadge(p);
      const pr = projects.getProgress(p);
      return `
        <button type="button" class="ticket-item ${p.id === selected.id ? 'selected' : ''}" data-prj-select="${p.id}">
          <div class="ticket-item-top">
            <span class="ticket-id">${p.id} • Tier ${p.tier}</span>
            <span class="badge ${st.cls}">${st.label}</span>
          </div>
          <div class="ticket-item-title">${i18n.loc(p.title)}</div>
          <div class="ticket-item-meta">${p.requesterName} • ${i18n.loc(p.department)} • ${pr.done}/${pr.total} (${pr.pct}%)</div>
        </button>
      `;
    })
    .join('');

  const stagesHtml = selected.stages
    .map((st, idx) => {
      const isCurrent = selected.status === 'Active' && currentStage?.id === st.id;
      const cls = st.completed ? 'ok' : isCurrent ? 'current' : 'pending';
      return `
        <div class="prj-stage-row ${cls}">
          <div class="prj-stage-icon">${st.completed ? '✓' : isCurrent ? '▶' : String(idx + 1)}</div>
          <div class="prj-stage-body">
            <div class="prj-stage-head">
              <strong>${i18n.loc(st.phaseTag)} — ${i18n.loc(st.title)}</strong>
              ${st.completedAt ? `<span class="os-sub">${st.completedAt}</span>` : ''}
            </div>
            <div class="os-sub" style="color:${isCurrent ? '#e2e8f0' : '#94a3b8'};margin-top:2px;">
              ${i18n.loc(st.instruction)}
            </div>
            ${st.completedNote ? `<div class="os-sub" style="color:#6ee7b7;margin-top:2px;">${st.completedNote}</div>` : ''}
            ${
              isCurrent && st.relatedApp && st.relatedApp !== 'projects'
                ? `<div style="margin-top:6px;"><button type="button" class="btn-secondary os-xs-btn" data-prj-open-app="${st.relatedApp}">${dt('openRelatedTool')}: ${dt(`app_${st.relatedApp}_short`)}</button></div>`
                : ''
            }
          </div>
        </div>
      `;
    })
    .join('');

  const reportBoxHtml = isAtReportStage
    ? `
      <div class="report-box">
        <div class="hud-label">${L('LAPORAN HASIL PROYEK IT', 'FINAL IT PROJECT OUTCOME REPORT', 'ITプロジェクト完了報告書', 'IT 项目结项报告')}</div>
        <div style="font-size:12px;color:#cbd5e1;margin-bottom:8px;">
          ${L(
            'Pilih ringkasan hasil implementasi & validasi yang akurat untuk diserahkan ke manajemen:',
            'Select the accurate implementation & validation summary to submit to management:',
            '経営陣・上司に提出する正確な実施結果を選択してください：',
            '请选择准确的实施与验证总结提交给管理层：',
          )}
        </div>
        <div class="report-options">
          ${selected.reportOptions
            .map(
              (opt) =>
                `<button type="button" class="btn-secondary report-opt-btn" data-prj-report="${opt.id}">${i18n.loc(opt.label)}</button>`,
            )
            .join('')}
        </div>
      </div>
    `
    : selected.reportSubmitted && selected.reportSummary
      ? `<div class="report-done">✓ ${L('Laporan Proyek Disetujui', 'Project Report Approved', 'プロジェクト報告承認済み', '项目报告已通过')}: ${selected.reportSummary}</div>`
      : '';

  const selBadge = statusBadge(selected);

  body.innerHTML = `
    <div class="os-pad">
      <div class="ticket-layout">
        <div class="ticket-list">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
            <div class="hud-label">${L('PROYEK IT KANTOR', 'OFFICE IT PROJECTS', '社内ITプロジェクト', '公司级 IT 项目')} (${all.length})</div>
            ${
              !projects.getActiveProject() && projects.getAvailableProjects().length === 0
                ? `<button type="button" class="btn-secondary os-xs-btn" data-prj-request>+ ${L('Baru', 'New', '新規', '新增')}</button>`
                : ''
            }
          </div>
          ${listHtml}
        </div>

        <div class="detail-box">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
            <div>
              <span class="ticket-id">${selected.id} • ${L('Estimasi', 'Est.', '想定', '预计')} ${selected.durationHours}h • Tier ${selected.tier}</span>
              <h3 style="font-size:17px;color:#f8fafc;margin-top:2px;">${i18n.loc(selected.title)}</h3>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <span class="badge ${selBadge.cls}">${selBadge.label}</span>
              ${
                selected.status !== 'Completed'
                  ? `<span class="badge ${overdue ? 'badge-urgent' : 'badge-normal'}">${L('Target', 'Deadline', '期限', '截止')}: ${projects.formatDeadline(selected)}</span>`
                  : ''
              }
            </div>
          </div>

          <div class="meta-grid">
            <div class="meta-cell">
              <div class="meta-key">${L('Pemohon / Sponsor', 'Requester', '依頼元', '发起人')}</div>
              <div class="meta-val">${selected.requesterName} (${i18n.loc(selected.department)})</div>
            </div>
            <div class="meta-cell">
              <div class="meta-key">${L('Progres Tahapan', 'Stage Progress', '進捗状況', '阶段进度')}</div>
              <div class="meta-val" style="color:#38bdf8;">${prog.done} / ${prog.total} (${prog.pct}%)</div>
            </div>
            <div class="meta-cell">
              <div class="meta-key">${L('Reward Karier', 'Career Reward', '報酬', '职业奖励')}</div>
              <div class="meta-val" style="color:#4ade80;">+${selected.repReward} REP${selected.cyberXpReward > 0 ? ` • +${selected.cyberXpReward} XP` : ''}</div>
            </div>
            <div class="meta-cell">
              <div class="meta-key">${L('Bonus Proyek', 'Project Bonus', 'プロジェクト手当', '项目奖金')}</div>
              <div class="meta-val" style="color:#fbbf24;">${ITProjectSystem.formatIdr(selected.bonusPayIdr)}</div>
            </div>
          </div>

          <div class="os-bar"><div style="width:${prog.pct}%;background:linear-gradient(90deg,#6366f1,#38bdf8);"></div></div>

          <div>
            <div class="hud-label">${L('TUJUAN & RUANG LINGKUP', 'OBJECTIVE & SCOPE', '目的・スコープ', '目标与范围')}</div>
            <p style="font-size:13px;color:#e2e8f0;line-height:1.45;margin-top:3px;">${i18n.loc(selected.objective)}</p>
            <p style="font-size:12px;color:#94a3b8;line-height:1.4;margin-top:4px;"><strong>${L('Lingkup', 'Scope', '範囲', '范围')}:</strong> ${i18n.loc(selected.scope)}</p>
          </div>

          <div>
            <div class="hud-label">${L('LOKASI & PERANGKAT TERDAMPAK', 'AFFECTED LOCATIONS & DEVICES', '対象エリア・機器', '受影响地点与设备')}</div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:5px;">
              ${selected.affectedLocations.map((loc) => `<span class="os-pill neutral">📍 ${i18n.loc(loc)}</span>`).join('')}
            </div>
          </div>

          <div class="prj-risk-box">
            <div style="font-size:12px;color:#fcd34d;line-height:1.4;">⚠️ ${i18n.loc(selected.riskSummary)}</div>
            ${
              selected.risksTriggered > 0
                ? `<div style="font-size:11px;color:#f87171;margin-top:4px;font-family:var(--font-mono);">${L('Insiden Risiko Tercatat', 'Risk Incidents Logged', '発生リスク数', '已触发风险')}: ${selected.risksTriggered}</div>`
                : ''
            }
          </div>

          <div>
            <div class="hud-label" style="margin-bottom:6px;">${L('TAHAPAN PENGERJAAN PROYEK', 'PROJECT WORKFLOW STAGES', 'プロジェクト工程', '项目实施阶段')}</div>
            <div class="prj-stages-list">${stagesHtml}</div>
          </div>

          ${reportBoxHtml}

          <div class="action-row" style="flex-wrap:wrap;">
            ${
              canAccept
                ? `<button type="button" class="btn-primary" data-prj-accept="${selected.id}">${L('Terima & Mulai Proyek', 'Accept & Start Project', 'プロジェクトを受注・開始', '承接并启动项目')}</button>`
                : ''
            }
            ${
              canShortcut
                ? `<button type="button" class="btn-danger os-xs-btn" data-prj-shortcut="${selected.id}" title="${i18n.loc(selected.riskSummary)}">⚡ ${i18n.loc(selected.riskShortcutLabel)}</button>`
                : ''
            }
          </div>

          <div>
            <div class="hud-label">${L('LOG AKTIVITAS PROYEK', 'PROJECT ACTIVITY LOG', 'プロジェクト履歴', '项目活动日志')}</div>
            <div class="timeline history-timeline">
              ${selected.log
                .slice()
                .reverse()
                .map((h) => `<div class="timeline-row"><span class="timeline-time">${h.time}</span><span>${h.text}</span></div>`)
                .join('')}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  body.querySelectorAll('[data-prj-select]').forEach((btn) => {
    btn.addEventListener('click', () => {
      projects.selectedProjectId = (btn as HTMLElement).dataset.prjSelect || selected.id;
      audio.play('click', 0.38);
      ctx.rerender();
    });
  });

  body.querySelector('[data-prj-request]')?.addEventListener('click', () => {
    const spawned = projects.spawnNextProject(
      ctx.dayNumber ?? 1,
      clock.currentMinute,
      career.state.projectsCompleted,
    );
    if (spawned) {
      audio.play('notify', 0.65);
      projects.selectedProjectId = spawned.id;
      ctx.onProjectStateChanged?.();
      ctx.rerender();
    }
  });

  body.querySelector('[data-prj-accept]')?.addEventListener('click', () => {
    const res = projects.acceptProject(
      selected.id,
      ctx.dayNumber ?? 1,
      clock.currentMinute,
      clock.formattedTime,
    );
    if (!res.ok) {
      audio.play('error', 0.55);
      if (res.reason) toast(res.reason, 'warn');
      return;
    }
    audio.play('success', 0.7);
    toast(
      L(
        `Proyek ${selected.id} dimulai! Anda tetap bisa menangani tiket biasa sambil menjalankan tahapan proyek.`,
        `Project ${selected.id} started! You can keep handling regular tickets alongside project stages.`,
        `プロジェクト ${selected.id} を開始しました！通常チケットと並行して進行できます。`,
        `项目 ${selected.id} 已启动！您可一边推进项目一边处理日常工单。`,
      ),
      'success',
    );
    ctx.onProjectStateChanged?.();
    ctx.rerender();
  });

  body.querySelectorAll('[data-prj-open-app]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.play('click', 0.42);
      ctx.openApp((btn as HTMLElement).dataset.prjOpenApp as Parameters<typeof ctx.openApp>[0]);
    });
  });

  body.querySelector('[data-prj-shortcut]')?.addEventListener('click', () => {
    const res = projects.triggerRiskShortcut(selected.id, clock.formattedTime);
    if (!res.ok) return;
    audio.play('error', 0.72);
    career.recordMistake(false);
    career.addReputation(-res.repPenalty, `Project ${selected.id} risk shortcut`);
    toast(`${res.consequenceText} (-${res.repPenalty} REP)`, 'error');
    ctx.onProjectRiskTriggered?.(selected, res.consequenceText);
    ctx.onProjectStateChanged?.();
    ctx.rerender();
  });

  body.querySelectorAll('[data-prj-report]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const optId = (btn as HTMLElement).dataset.prjReport!;
      const res = projects.submitProjectReport(
        selected.id,
        optId,
        clock.formattedTime,
        ctx.dayNumber ?? 1,
        clock.currentMinute,
      );
      if (!res.ok) {
        audio.play('error', 0.65);
        career.recordMistake(false);
        career.addReputation(-3, `Wrong project report on ${selected.id}`);
        toast(
          L(
            'Laporan proyek tidak sesuai fakta implementasi! Periksa kembali hasil kerja Anda (-3 REP).',
            'Project report does not match actual implementation! Review your work (-3 REP).',
            '報告書の内容が実施結果と一致しません！確認してください (-3 REP)。',
            '项目报告与实际实施情况不符！请核对后重选 (-3 REP)。',
          ),
          'error',
        );
        ctx.rerender();
        return;
      }

      audio.play('success', 0.85);
      ctx.relationships?.recordProjectCompleted(
        selected.requesterId,
        selected.requesterName,
        selected.department,
        selected.id,
        res.zeroRiskBonus,
        res.onTime,
        res.repReward,
        clock.formattedTime,
      );
      const repRes = career.recordProjectCompleted(
        res.repReward,
        res.bonusPayIdr,
        res.cyberXpReward,
        `Completed IT Project ${selected.id}`,
      );

      // Archive project report in NusaOS File Explorer Logs/
      os.files.push({
        id: `f_prj_${selected.id}_${Date.now()}`,
        folder: 'Logs',
        name: `Project-Report-${selected.id}.txt`,
        size: '9 KB',
        modified: clock.formattedTime,
        kind: 'doc',
        relatedApp: 'projects',
        content: {
          id: `LAPORAN HASIL PROYEK IT — ${selected.id}\nJudul: ${selected.title.id}\nPemohon: ${selected.requesterName} (${selected.department.id})\nSelesai Pukul: ${clock.formattedTime}\nRisiko Terpicu: ${selected.risksTriggered}\nReward: +${res.repReward} REP | Bonus: ${ITProjectSystem.formatIdr(res.bonusPayIdr)}\n\nRingkasan:\n${selected.reportSummary}`,
          en: `IT PROJECT COMPLETION REPORT — ${selected.id}\nTitle: ${selected.title.en}\nRequester: ${selected.requesterName} (${selected.department.en})\nCompleted At: ${clock.formattedTime}\nRisks Triggered: ${selected.risksTriggered}\nReward: +${res.repReward} REP | Bonus: ${ITProjectSystem.formatIdr(res.bonusPayIdr)}\n\nSummary:\n${selected.reportSummary}`,
        },
      });

      toast(
        L(
          `PROYEK ${selected.id} SELESAI! +${res.repReward} REP & Bonus ${ITProjectSystem.formatIdr(res.bonusPayIdr)}${res.zeroRiskBonus ? ' (Bonus Zero-Risk!)' : ''}`,
          `PROJECT ${selected.id} COMPLETED! +${res.repReward} REP & ${ITProjectSystem.formatIdr(res.bonusPayIdr)} Bonus${res.zeroRiskBonus ? ' (Zero-Risk Bonus!)' : ''}`,
          `プロジェクト ${selected.id} 完了！+${res.repReward} REP・ボーナス ${ITProjectSystem.formatIdr(res.bonusPayIdr)}`,
          `项目 ${selected.id} 圆满完成！+${res.repReward} REP 与奖金 ${ITProjectSystem.formatIdr(res.bonusPayIdr)}`,
        ),
        'success',
      );
      if (repRes.promoted) {
        toast(i18n.t('promotedToast', { rank: repRes.newRank }), 'success');
      }
      ctx.onProjectCompleted?.(selected, res.repReward, res.bonusPayIdr);
      ctx.onProjectStateChanged?.();
      ctx.rerender();
    });
  });
}
