import type { MorningBriefingSystem } from '../briefing';
import { i18n } from '../i18n';

export interface BriefingUICallbacks {
  onAskQuestion: (questionId: string) => void;
  onAcknowledgeStart: () => void;
  onCloseLater: () => void;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function renderMorningBriefingUI(
  container: HTMLElement,
  briefing: MorningBriefingSystem,
  officeTime: string,
  cb: BriefingUICallbacks,
): void {
  const sc = briefing.scenario;
  const rewardRep = briefing.potentialRepReward;
  const askedQuestions = sc.questions.filter((q) => briefing.askedQuestionIds.has(q.id));
  const remainingQuestions = sc.questions.filter((q) => !briefing.askedQuestionIds.has(q.id));

  container.className = 'modal-panel briefing-modal';
  container.innerHTML = `
    <div class="modal-header briefing-header">
      <div class="modal-title-group">
        <div class="briefing-badge-row">
          <span class="briefing-live-pill">● ${escapeHtml(i18n.t('briefBadge'))}</span>
          <span class="briefing-time-pill">${escapeHtml(officeTime)} • ${escapeHtml(i18n.t('room_meeting_room'))}</span>
        </div>
        <div class="modal-title">${escapeHtml(i18n.t('briefModalTitle'))}</div>
        <span class="modal-subtitle">${escapeHtml(i18n.loc(sc.headline))}</span>
      </div>
      <button class="modal-close-btn" type="button" data-close>${escapeHtml(i18n.t('closeEsc'))}</button>
    </div>

    <div class="modal-body">
      <div class="briefing-attendees">
        <span class="briefing-attendees-label">${escapeHtml(i18n.t('briefAttendeesLabel'))}:</span>
        <span class="briefing-chip lead">Maya</span>
        <span class="briefing-chip">Mas Arif</span>
        <span class="briefing-chip">Bu Rina</span>
        <span class="briefing-chip">Pak Dodi</span>
        <span class="briefing-chip">Pak Budi</span>
        <span class="briefing-chip">Pak Agus</span>
      </div>

      <div class="briefing-speech-card">
        <div class="briefing-speaker-row">
          <span class="briefing-speaker-name">Maya</span>
          <span class="briefing-speaker-role">${escapeHtml(i18n.t('briefManagerRole'))}</span>
        </div>
        <p class="briefing-quote">“${escapeHtml(i18n.loc(sc.openingRemark))}”</p>
      </div>

      <div class="briefing-section-title">${escapeHtml(i18n.t('briefPrioritiesTitle'))}</div>
      <div class="briefing-priority-grid">
        ${sc.priorities
          .map(
            (p, idx) => `
          <div class="briefing-priority-card prio-${idx}">
            <div class="briefing-prio-tag">${escapeHtml(i18n.loc(p.tag))}</div>
            <div class="briefing-prio-label">${escapeHtml(i18n.loc(p.label))}</div>
            <div class="briefing-prio-detail">${escapeHtml(i18n.loc(p.detail))}</div>
          </div>
        `,
          )
          .join('')}
      </div>

      ${
        askedQuestions.length > 0
          ? `
        <div class="briefing-qa-log">
          ${askedQuestions
            .map(
              (q) => `
            <div class="briefing-qa-entry">
              <div class="briefing-qa-you"><strong>${escapeHtml(i18n.t('briefYouLabel'))}:</strong> “${escapeHtml(i18n.loc(q.prompt))}”</div>
              <div class="briefing-qa-reply">
                <span class="briefing-qa-speaker">${escapeHtml(q.speaker)} (${escapeHtml(i18n.loc(q.speakerRole))}):</span>
                “${escapeHtml(i18n.loc(q.answer))}”
              </div>
            </div>
          `,
            )
            .join('')}
        </div>
      `
          : ''
      }

      ${
        remainingQuestions.length > 0
          ? `
        <div class="briefing-qa-prompts">
          <div class="briefing-section-title">${escapeHtml(i18n.t('briefAskSectionTitle'))}</div>
          <div class="briefing-qa-btn-row">
            ${remainingQuestions
              .map(
                (q) => `
              <button type="button" class="btn-secondary briefing-qa-btn" data-brief-q="${escapeHtml(q.id)}">
                💬 ${escapeHtml(i18n.loc(q.prompt))}
              </button>
            `,
              )
              .join('')}
          </div>
        </div>
      `
          : ''
      }

      <div class="briefing-footer-bar">
        <div class="briefing-reward-hint">
          ${escapeHtml(i18n.t('briefRewardHint', { rep: rewardRep, dept: i18n.loc(sc.priorityDept) }))}
        </div>
        <div class="briefing-cta-row">
          <button type="button" class="btn-primary briefing-start-btn" data-brief-start>
            ✓ ${escapeHtml(i18n.t('briefStartShiftBtn', { rep: rewardRep }))}
          </button>
        </div>
      </div>
    </div>
  `;

  container.querySelector('[data-close]')?.addEventListener('click', cb.onCloseLater);
  container.querySelector('[data-brief-start]')?.addEventListener('click', cb.onAcknowledgeStart);
  container.querySelectorAll<HTMLButtonElement>('[data-brief-q]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const qId = btn.dataset.briefQ;
      if (qId) cb.onAskQuestion(qId);
    });
  });
}
