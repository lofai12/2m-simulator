import { CAREER_TRACKS, CYBER_RANKS, type CareerSystem } from '../career';
import { dt } from '../desktop/desktop-i18n';
import { i18n } from '../i18n';
import { NPC_PROFILES } from '../npc';
import {
  PERSONALITY_META,
  PILLAR_LABELS,
  getNpcPersonality,
  getTrustTier,
  type RelationshipSystem,
} from '../relationships';
import type { TicketSystem } from '../tickets';
import type { CareerTrackId, ReputationPillarKey } from '../types';

type CareerTab = 'overview' | 'reputation' | 'relationships';

let activeCareerTab: CareerTab = 'overview';

function L4(id: string, en: string, ja: string, zh: string): string {
  const lang = i18n.lang;
  if (lang === 'id') return id;
  if (lang === 'ja') return ja;
  if (lang === 'zh') return zh;
  return en;
}

const KEY_NPC_ORDER = [
  'maya',
  'mas_arif',
  'mas_bagas',
  'bu_rina',
  'pak_dodi',
  'pak_budi',
  'bu_linda',
  'pak_agus',
  'mbak_sari',
  'pak_hendra',
  'mbak_dewi',
  'mas_fajar',
  'mbak_nadia',
  'mas_rizky',
  'mas_dimas',
];

export function renderCareerUI(
  container: HTMLElement,
  career: CareerSystem,
  tickets: TicketSystem,
  relationships: RelationshipSystem,
  onClose: () => void,
  onResetShift: () => void,
  onSelectTrack?: (track: CareerTrackId) => void,
  onOpenLearningHistory?: () => void,
  learningHistoryCount = 0,
): void {
  container.className = 'modal-panel';
  const cur = career.currentRank;
  const next = career.nextRank;
  const curCyber = career.currentCyberRank;
  const nextCyber = career.nextCyberRank;
  const closedCount = tickets.tickets.filter((t) => t.status === 'Closed').length;
  const totalTickets = tickets.totalShiftTickets;
  const supTrust = relationships.supervisorTrust;
  const supTier = getTrustTier(supTrust);
  const clearance = career.getAccessClearance();
  const promoReqs = career.getNextPromotionRequirements();
  const activeLadder = career.activeLadder;

  const rerender = () =>
    renderCareerUI(
      container,
      career,
      tickets,
      relationships,
      onClose,
      onResetShift,
      onSelectTrack,
      onOpenLearningHistory,
      learningHistoryCount,
    );

  const tabsHtml = `
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
      <button type="button" class="${activeCareerTab === 'overview' ? 'btn-primary' : 'btn-secondary'}" style="min-height:36px;padding:6px 13px;font-size:12.5px;" data-car-tab="overview">
        ${L4('Karier & Jalur Spesialis', 'Career & Tracks', 'キャリア・専門コース', '职业发展与方向')}
      </button>
      <button type="button" class="${activeCareerTab === 'reputation' ? 'btn-primary' : 'btn-secondary'}" style="min-height:36px;padding:6px 13px;font-size:12.5px;" data-car-tab="reputation">
        ${L4('Evaluasi & Sikap Kerja', 'Performance & Standing', '評価指標・フィードバック', '绩效与口碑')}
      </button>
      <button type="button" class="${activeCareerTab === 'relationships' ? 'btn-primary' : 'btn-secondary'}" style="min-height:36px;padding:6px 13px;font-size:12.5px;" data-car-tab="relationships">
        ${L4('Relasi & Kepercayaan', 'Relationships & Trust', '信頼関係・部署評価', '职场关系与信任')}
      </button>
      ${
        onOpenLearningHistory
          ? `<button type="button" class="btn-secondary" style="min-height:36px;padding:6px 13px;font-size:12.5px;" data-car-open-history>
              ${L4('Arsip Log Kerja', 'Work Log Archive', '作業ログ', '工作档案')} (${learningHistoryCount})
            </button>`
          : ''
      }
    </div>
  `;

  let tabBodyHtml = '';

  if (activeCareerTab === 'overview') {
    const trackCardsHtml = (['sysadmin', 'netadmin', 'security'] as CareerTrackId[])
      .map((tid) => {
        const tm = CAREER_TRACKS[tid];
        const selected = career.state.selectedTrack === tid;
        return `
          <button type="button" class="diag-card ${selected ? 'ok' : ''}" data-pick-track="${tid}" style="text-align:left;cursor:pointer;border-color:${selected ? tm.accent : 'rgba(148,163,184,0.22)'};background:${selected ? 'rgba(15,23,42,0.92)' : 'rgba(15,23,42,0.52)'};">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <div class="diag-title" style="color:${tm.accent};">${i18n.loc(tm.name)}</div>
              ${selected ? `<span class="badge badge-resolved">${L4('Aktif', 'Active', '選択中', '当前')}</span>` : ''}
            </div>
            <div style="font-size:11px;color:#cbd5e1;line-height:1.4;margin-top:4px;">${i18n.loc(tm.focus)}</div>
          </button>
        `;
      })
      .join('');

    const promoChecklistHtml =
      next && promoReqs.length > 0
        ? `
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
            ${promoReqs
              .map(
                (r) => `
              <span class="badge ${r.met ? 'badge-resolved' : 'badge-high'}" style="font-family:var(--font-mono);font-size:11px;">
                ${r.met ? '✓' : '○'} ${i18n.loc(r.label)}: ${r.current}/${r.required}
              </span>
            `,
              )
              .join('')}
          </div>
        `
        : '';

    const ladderHtml = activeLadder
      .map((r, idx) => {
        const active = idx === career.state.rankIndex;
        const unlocked = idx <= career.state.rankIndex;
        const reqBits = [`${i18n.t('carMinRep')}: ${r.minRep}`];
        if (r.minTrust) reqBits.push(`Trust ${r.minTrust}%`);
        if (r.minTickets) reqBits.push(`${r.minTickets} ${i18n.t('carTicketsUnit')}`);
        if (r.minProjects) reqBits.push(`${r.minProjects} PRJ`);
        if (r.minCyberXp) reqBits.push(`${r.minCyberXp} XP`);
        return `
          <div class="diag-card ${active ? 'ok' : ''}" style="opacity:${unlocked ? 1 : 0.62}">
            <div class="diag-title">${idx + 1}. ${i18n.loc(r.title)}</div>
            <div class="diag-status ${active ? 'ok' : ''}">${i18n.loc(r.salaryIdr)}</div>
            <div style="font-size:10.5px;color:#94a3b8;font-family:var(--font-mono);margin-top:2px;">${reqBits.join(' • ')}</div>
          </div>
        `;
      })
      .join('');

    const cyberLadderHtml = CYBER_RANKS.map((r, idx) => {
      const active = idx === career.state.cyberRankIndex;
      const unlocked = idx <= career.state.cyberRankIndex;
      return `
        <div class="diag-card ${active ? 'ok' : ''}" style="opacity:${unlocked ? 1 : 0.58};border-color:${active ? 'rgba(56,189,248,0.6)' : ''}">
          <div class="diag-title">${idx + 1}. ${i18n.loc(r.title)}</div>
          <div class="diag-status ${active ? 'ok' : ''}" style="color:${active ? '#38bdf8' : ''}">${i18n.loc(r.salaryIdr)}</div>
          <div style="font-size:11px;color:#94a3b8;font-family:var(--font-mono);">Min. ${dt('carCyberXp')}: ${r.minRep}</div>
        </div>
      `;
    }).join('');

    tabBodyHtml = `
      <div class="meta-grid">
        <div class="meta-cell"><div class="meta-key">${i18n.t('carPosition')}</div><div class="meta-val" style="color:var(--teal-400);">${i18n.loc(cur.title)}</div></div>
        <div class="meta-cell"><div class="meta-key">${i18n.t('carSalary')}</div><div class="meta-val">${i18n.loc(cur.salaryIdr)}</div></div>
        <div class="meta-cell"><div class="meta-key">${i18n.t('carReputation')}</div><div class="meta-val" style="color:var(--green-500);">${career.state.reputation} REP</div></div>
        <div class="meta-cell"><div class="meta-key">${L4('Kepercayaan Maya (Supervisor)', 'Supervisor Trust (Maya)', '上司信頼度 (Maya)', '主管信任度 (Maya)')}</div><div class="meta-val" style="color:${supTier.color};">${supTrust}% • ${i18n.loc(supTier.label)}</div></div>
        <div class="meta-cell"><div class="meta-key">${i18n.t('carShiftProgress')}</div><div class="meta-val">${closedCount} / ${totalTickets} ${i18n.t('carTicketsUnit')} (${career.state.ticketsClosed} total)</div></div>
        <div class="meta-cell"><div class="meta-key">${dt('carCyberRank')}</div><div class="meta-val" style="color:#38bdf8;">${i18n.loc(curCyber.title)} (${career.state.cyberXp} XP)</div></div>
        <div class="meta-cell"><div class="meta-key">${L4('Proyek IT Selesai', 'IT Projects Completed', '完了ITプロジェクト', '已完成IT项目')}</div><div class="meta-val" style="color:#818cf8;">${career.state.projectsCompleted} • Rp ${career.state.projectBonusPayIdr.toLocaleString('id-ID')}</div></div>
        <div class="meta-cell"><div class="meta-key">${L4('Sikap & Komunikasi', 'Work Attitude', '接客・コミュニケーション', '沟通与态度')}</div><div class="meta-val" style="color:${relationships.attitudeScore >= 60 ? '#4ade80' : relationships.attitudeScore >= 42 ? '#94a3b8' : '#f87171'};">${relationships.attitudeScore}%</div></div>
        <div class="meta-cell"><div class="meta-key">${L4('Status SP / Kesalahan', 'Warnings / Mistakes', '注意・ミス記録', '警告 / 失误')}</div><div class="meta-val" style="color:${career.state.warnings >= 2 ? '#f87171' : career.state.warnings > 0 ? '#fbbf24' : '#4ade80'};">${career.state.warnings > 0 ? `SP${career.state.warnings}` : 'Aman'} • ${career.state.mistakes} (${career.state.safetyViolations} K3)</div></div>
      </div>

      <div class="detail-box" style="border-color:${clearance.probationRestricted ? 'rgba(239,68,68,0.55)' : 'rgba(45,212,191,0.4)'};">
        <div class="hud-label" style="margin-bottom:4px;">${L4('STATUS AKSES & PENUGASAN KOMPLEKS', 'CLEARANCE & COMPLEX TASK ACCESS', '業務権限・高度案件アクセス', '任务权限与高阶工单解锁')}</div>
        <div style="font-size:13px;color:${clearance.probationRestricted ? '#fca5a5' : '#e2e8f0'};line-height:1.45;">
          ${i18n.loc(clearance.summary)}
        </div>
      </div>

      <div class="detail-box">
        <div style="display:flex;justify-content:space-between;font-size:13px;gap:8px;flex-wrap:wrap;">
          <span>${i18n.t('carNextPromo')} <strong>${next ? i18n.loc(next.title) : i18n.t('carMaxRank')}</strong></span>
          <span style="font-family:var(--font-mono);color:var(--teal-400);">${next ? `${career.state.reputation} / ${next.minRep} REP` : i18n.t('carTopTier')}</span>
        </div>
        <div class="rep-bar-track" style="height:8px;margin-top:6px;"><div class="rep-bar-fill" style="width:${career.repProgressPct.toFixed(1)}%"></div></div>
        ${promoChecklistHtml}
      </div>

      <div>
        <div class="hud-label" style="margin-bottom:8px;">${L4('PILIH JALUR SPESIALISASI KARIER (MEMPENGARUHI TIKET, PROYEK & PROMOSI)', 'CHOOSE SPECIALIZATION TRACK (SHAPES TICKETS, PROJECTS & PROMOTIONS)', '専門キャリアコース選択（配属案件・昇進ルートに影響）', '选择职业专精路线（影响工单、项目与晋升）')}</div>
        <div class="diag-grid">${trackCardsHtml}</div>
      </div>

      <div>
        <div class="hud-label" style="margin-bottom:8px;">${i18n.t('carLadderTitle')} — ${i18n.loc(CAREER_TRACKS[career.state.selectedTrack].name).toUpperCase()}</div>
        <div class="diag-grid">${ladderHtml}</div>
      </div>

      <div class="detail-box" style="border-color:rgba(56,189,248,0.32);">
        <div style="display:flex;justify-content:space-between;font-size:13px;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
          <span style="color:#38bdf8;font-weight:700;">${dt('carCyberTitle')}</span>
          <span style="font-family:var(--font-mono);color:#38bdf8;">${nextCyber ? `${career.state.cyberXp} / ${nextCyber.minRep} XP` : i18n.t('carTopTier')}</span>
        </div>
        <div class="rep-bar-track" style="height:7px;margin-bottom:10px;"><div class="rep-bar-fill" style="width:${career.cyberProgressPct.toFixed(1)}%;background:linear-gradient(90deg,#0284c7,#38bdf8);"></div></div>
        <div class="diag-grid">${cyberLadderHtml}</div>
      </div>
    `;
  } else if (activeCareerTab === 'reputation') {
    const pillarKeys: ReputationPillarKey[] = [
      'speedQuality',
      'diagnosisAccuracy',
      'communication',
      'incidentHandling',
      'documentation',
      'prioritizationTeamwork',
    ];
    const pillarsHtml = pillarKeys
      .map((key) => {
        const val = relationships.pillars[key];
        const color = val >= 75 ? '#22c55e' : val >= 50 ? '#38bdf8' : val >= 35 ? '#f59e0b' : '#ef4444';
        return `
          <div class="diag-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">
              <div class="diag-title">${i18n.loc(PILLAR_LABELS[key])}</div>
              <span style="font-family:var(--font-mono);font-size:12px;font-weight:700;color:${color};">${val}%</span>
            </div>
            <div class="rep-bar-track" style="height:7px;"><div class="rep-bar-fill" style="width:${val}%;background:${color};"></div></div>
          </div>
        `;
      })
      .join('');

    const feedbackHtml =
      relationships.feedbackLog.length > 0
        ? relationships.feedbackLog
            .slice(0, 12)
            .map((fb) => {
              const badgeColor = fb.trustDelta >= 0 ? '#4ade80' : '#f87171';
              const deltaText = `${fb.repDelta !== 0 ? `${fb.repDelta > 0 ? '+' : ''}${fb.repDelta} REP • ` : ''}${fb.trustDelta > 0 ? '+' : ''}${fb.trustDelta}% Trust`;
              return `
                <div class="timeline-row" style="flex-direction:column;align-items:flex-start;gap:3px;padding:8px 10px;border-radius:6px;background:rgba(15,23,42,0.55);border:1px solid rgba(148,163,184,0.14);">
                  <div style="display:flex;justify-content:space-between;width:100%;gap:8px;flex-wrap:wrap;">
                    <span style="font-size:12px;font-weight:700;color:#f8fafc;">${fb.time} • ${fb.speakerName} <span style="color:#94a3b8;font-weight:400;">(${i18n.loc(fb.department)})</span></span>
                    <span style="font-family:var(--font-mono);font-size:11px;color:${badgeColor};">${deltaText}</span>
                  </div>
                  <div style="font-size:12px;color:#cbd5e1;line-height:1.4;">"${i18n.loc(fb.comment)}"</div>
                </div>
              `;
            })
            .join('')
        : `<div style="font-size:13px;color:#94a3b8;">${L4('Belum ada catatan evaluasi. Tangani tiket, berkomunikasi dengan user, atau minta arahan Mas Arif untuk mulai membangun rekam jejak!', 'No evaluation notes yet. Resolve tickets, communicate with users, or consult Mas Arif to build your track record!', 'まだ評価履歴がありません。チケット対応やユーザーとの会話で評価を積み上げましょう！', '暂无评估记录。处理工单、与用户沟通或向资深前辈请教即可积累评价记录！')}</div>`;

    tabBodyHtml = `
      <div class="detail-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <div class="hud-label">${L4('6 PILAR REPUTASI PROFESIONAL IT', '6 PROFESSIONAL IT REPUTATION PILLARS', 'ITプロフェッショナル評価の6指標', 'IT 职业声誉 6 大维度')}</div>
          <span class="badge badge-normal">${L4('Rata-rata', 'Average', '平均', '平均')}: ${relationships.averagePillarScore}%</span>
        </div>
        <div class="diag-grid">${pillarsHtml}</div>
      </div>

      <div class="detail-box">
        <div class="hud-label" style="margin-bottom:8px;">${L4('FEEDBACK & EVALUASI TERBARU', 'RECENT FEEDBACK & EVALUATIONS', '最近のフィードバック・評価', '最新评价与反馈记录')}</div>
        <div style="display:flex;flex-direction:column;gap:8px;max-height:290px;overflow-y:auto;">
          ${feedbackHtml}
        </div>
      </div>
    `;
  } else {
    const deptHtml = Object.entries(relationships.deptTrust)
      .map(([dept, score]) => {
        const tier = getTrustTier(score);
        return `
          <div class="diag-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <div class="diag-title">${dept}</div>
              <span style="font-family:var(--font-mono);font-size:12px;color:${tier.color};">${score}%</span>
            </div>
            <div class="rep-bar-track" style="height:6px;"><div class="rep-bar-fill" style="width:${score}%;background:${tier.color};"></div></div>
            <div style="font-size:11px;color:${tier.color};margin-top:4px;">${i18n.loc(tier.label)}</div>
          </div>
        `;
      })
      .join('');

    const npcMap = new Map(NPC_PROFILES.map((p) => [p.id, p]));
    const npcCardsHtml = KEY_NPC_ORDER.map((id) => npcMap.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .map((npc) => {
        const st = relationships.getNpcState(npc.id);
        const tier = getTrustTier(st.trust);
        const pMeta = PERSONALITY_META[getNpcPersonality(npc.id)];
        return `
          <div class="diag-card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
              <div>
                <div class="diag-title">${npc.name}</div>
                <div style="font-size:11px;color:#94a3b8;">${i18n.loc(npc.role)} • ${i18n.loc(npc.department)}</div>
              </div>
              <span style="font-family:var(--font-mono);font-size:12px;font-weight:700;color:${tier.color};">${st.trust}%</span>
            </div>
            <div style="margin:5px 0;">
              <span class="badge" style="font-size:10px;background:rgba(15,23,42,0.75);border:1px solid ${pMeta.accent};color:${pMeta.accent};">${i18n.loc(pMeta.badge)}</span>
            </div>
            <div class="rep-bar-track" style="height:5px;"><div class="rep-bar-fill" style="width:${st.trust}%;background:${tier.color};"></div></div>
            <div style="font-size:11px;color:#cbd5e1;margin-top:5px;line-height:1.35;">
              ${st.lastFeedback ? `"${i18n.loc(st.lastFeedback)}"` : i18n.loc(pMeta.description)}
            </div>
          </div>
        `;
      })
      .join('');

    tabBodyHtml = `
      <div>
        <div class="hud-label" style="margin-bottom:8px;">${L4('KEPERCAYAAN PER DEPARTEMEN', 'DEPARTMENT TRUST LEVELS', '部署別信頼度', '各部门信任度')}</div>
        <div class="diag-grid">${deptHtml}</div>
      </div>

      <div>
        <div class="hud-label" style="margin-bottom:8px;">${L4('HUBUNGAN KERJA & KARAKTER NPC KANTOR', 'WORKPLACE RELATIONSHIPS & NPC PERSONALITIES', '社員ごとの性格と信頼関係', '办公同事性格与信任关系')}</div>
        <div class="diag-grid">${npcCardsHtml}</div>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="modal-header">
      <div class="modal-title-group">
        <div class="modal-title">${i18n.t('carTitle')}</div>
        <span class="modal-subtitle">${i18n.t('carSubtitle')}</span>
      </div>
      <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
    </div>
    <div class="modal-body">
      ${tabsHtml}
      ${tabBodyHtml}
      <div class="action-row" style="justify-content:space-between;">
        <button class="btn-secondary" data-reset>${i18n.t('carResetBtn')}</button>
        <button class="btn-primary" data-close-ok>${i18n.t('carBackBtn')}</button>
      </div>
    </div>
  `;

  container.querySelector('[data-close]')?.addEventListener('click', onClose);
  container.querySelector('[data-close-ok]')?.addEventListener('click', onClose);
  container.querySelector('[data-reset]')?.addEventListener('click', () => {
    onResetShift();
    onClose();
  });
  container.querySelector('[data-car-open-history]')?.addEventListener('click', () => {
    onOpenLearningHistory?.();
  });
  container.querySelectorAll<HTMLElement>('[data-car-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCareerTab = (btn.dataset.carTab as CareerTab) ?? 'overview';
      rerender();
    });
  });
  container.querySelectorAll<HTMLElement>('[data-pick-track]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const track = btn.dataset.pickTrack as CareerTrackId | undefined;
      if (track) {
        onSelectTrack?.(track);
        rerender();
      }
    });
  });
}
