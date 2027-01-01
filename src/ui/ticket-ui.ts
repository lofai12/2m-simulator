import type { OfficeClock } from '../clock';
import { i18n } from '../i18n';
import type { TicketSystem } from '../tickets';
import type { Ticket } from '../types';
import { withPreservedUiState } from './ui-state';

export interface TicketUIActions {
  onAccept: (ticketId: string) => void;
  onSubmitReport: (ticketId: string, optionId: string) => boolean;
  onCloseTicket: (ticketId: string) => void;
  onCloseModal: () => void;
}

function statusBadgeClass(status: Ticket['status']): string {
  switch (status) {
    case 'Incoming':
    case 'Pending':
      return 'badge-open';
    case 'In Progress':
      return 'badge-progress';
    case 'Resolved':
      return 'badge-resolved';
    case 'Escalated':
      return 'badge-escalated';
    case 'Closed':
      return 'badge-closed';
  }
}

function priorityBadgeClass(p: Ticket['priority']): string {
  if (p === 'Urgent') return 'badge-urgent';
  if (p === 'High') return 'badge-high';
  return 'badge-normal';
}

export function renderTicketDeskUI(
  container: HTMLElement,
  tickets: TicketSystem,
  clock: OfficeClock,
  actions: TicketUIActions,
): void {
  withPreservedUiState(container, () => {
    container.className = 'modal-panel task-one-screen';
    const visible = tickets.getVisibleTickets();
    if (visible.length === 0) {
      container.innerHTML = `
        <div class="modal-header">
          <div class="modal-title-group">
            <div class="modal-title">${i18n.t('tdTitle')}</div>
            <span class="modal-subtitle">${i18n.t('tdSubtitle')} • ${clock.formattedTime}</span>
          </div>
          <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
        </div>
        <div class="modal-body">
          <div class="detail-box">${i18n.t('tdEmpty')}</div>
        </div>
      `;
      container.querySelector('[data-close]')?.addEventListener('click', actions.onCloseModal);
      return;
    }

    let selected = tickets.getById(tickets.selectedTicketId) ?? visible[0];
    if (!selected) selected = visible[0];

    const listHtml = visible
      .slice()
      .reverse()
      .map(
        (t) => `
        <button type="button" class="ticket-item ${t.id === selected.id ? 'selected' : ''}" data-select="${t.id}">
          <div class="ticket-item-top">
            <span class="ticket-id">${t.id} • ${t.arrivedAt}</span>
            <span class="badge ${statusBadgeClass(t.status)}">${i18n.ticketStatus(t.status)}</span>
          </div>
          <div class="ticket-item-title">${t.isOvertimeCrisis ? `<span class="badge badge-overtime">${i18n.t('overtimeBadge')}</span> ` : ''}${i18n.loc(t.title)}</div>
          <div class="ticket-item-meta">${t.workType} • ${t.reporterName} • <span class="prio-inline prio-${t.priority.toLowerCase()}">${i18n.ticketPriority(t.priority)}</span></div>
        </button>
      `,
      )
      .join('');

    const timelineHtml = selected.chronology
      .map(
        (c) =>
          `<div class="timeline-row"><span class="timeline-time">${c.time}</span><span>${i18n.loc(c.event)}</span></div>`,
      )
      .join('');

    const historyHtml =
      selected.actionHistory.length > 0
        ? selected.actionHistory
            .map(
              (h) =>
                `<div class="timeline-row"><span class="timeline-time">${h.time}</span><span>${h.text}</span></div>`,
            )
            .join('')
        : `<div style="font-size:12px;color:#94a3b8;">${i18n.t('tdNoHistory')}</div>`;

    const canAccept = selected.status === 'Incoming' || selected.status === 'Pending';
    const needsReport =
      (selected.status === 'Resolved' || selected.status === 'Escalated') &&
      !selected.resolutionReportSubmitted;
    const canClose =
      (selected.status === 'Resolved' || selected.status === 'Escalated') &&
      selected.resolutionReportSubmitted &&
      selected.reporterConfirmed;

    const isLate = selected.status !== 'Closed' && clock.currentMinute > selected.deadlineMinute;

    let nextStepHint = '';
    if (selected.status === 'Incoming') {
      nextStepHint = i18n.t('tdHintIncoming');
    } else if (selected.status === 'In Progress') {
      nextStepHint = i18n.t('tdHintInProgress', {
        loc: i18n.loc(selected.location),
        name: selected.reporterName,
      });
    } else if (needsReport) {
      nextStepHint = i18n.t('tdHintNeedReport');
    } else if ((selected.status === 'Resolved' || selected.status === 'Escalated') && !selected.reporterConfirmed) {
      nextStepHint = i18n.t('tdHintConfirm', {
        name: selected.reporterName,
        dept: i18n.loc(selected.department),
      });
    } else if (canClose) {
      nextStepHint = i18n.t('tdHintClose', { name: selected.reporterName });
    } else if (selected.status === 'Closed') {
      nextStepHint = i18n.t('tdHintClosed');
    }

    const reportBoxHtml = needsReport
      ? `
        <div class="report-box">
          <div class="hud-label">${i18n.t('tdReportTitle')}</div>
          <div style="font-size:12px;color:#cbd5e1;margin-bottom:8px;">${i18n.t('tdReportPrompt')}</div>
          <div class="report-options">
            ${selected.resolutionOptions
              .map(
                (opt) =>
                  `<button type="button" class="btn-secondary report-opt-btn" data-report-opt="${opt.id}">${i18n.loc(opt.label)}</button>`,
              )
              .join('')}
          </div>
        </div>
      `
      : selected.resolutionReportSubmitted && selected.resolutionSummary
        ? `<div class="report-done">${i18n.t('tdReportDone', { summary: selected.resolutionSummary })}</div>`
        : '';

    container.innerHTML = `
      <div class="modal-header">
        <div class="modal-title-group">
          <div class="modal-title">${i18n.t('tdTitle')}</div>
          <span class="modal-subtitle">${i18n.t('tdSubtitle')} • ${clock.formattedTime} (${i18n.shiftPhase(clock.phase)})</span>
        </div>
        <button class="modal-close-btn" data-close>${i18n.t('closeEsc')}</button>
      </div>
      <div class="modal-body ticket-one-screen-body">
        <div class="ticket-layout ticket-layout-onescreen">
          <div class="ticket-list" data-scroll-key="td-list">
            <div class="hud-label" style="margin-bottom:2px;">${i18n.t('tdInboxCount', { count: visible.length })}</div>
            ${listHtml}
          </div>
          <div class="detail-box ticket-detail-onescreen">
            <div class="ticket-detail-head">
              <div>
                <span class="ticket-id">${selected.id} • ${i18n.t('tdArrived')}: ${selected.arrivedAt}</span>
                <h3 style="font-size:17px;color:#f8fafc;margin-top:2px;">${i18n.loc(selected.title)}</h3>
              </div>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                ${selected.isOvertimeCrisis ? `<span class="badge badge-overtime">${i18n.t('overtimeBadge')}</span>` : ''}
                <span class="badge badge-normal">${selected.workType}</span>
                <span class="badge badge-normal">${selected.difficulty}</span>
                <span class="badge ${priorityBadgeClass(selected.priority)}">${i18n.ticketPriority(selected.priority)}</span>
                <span class="badge ${statusBadgeClass(selected.status)}">${i18n.ticketStatus(selected.status)}</span>
                ${
                  selected.status !== 'Closed'
                    ? `<span class="badge ${isLate ? 'badge-urgent' : 'badge-normal'}">${isLate ? i18n.t('tdSlaLate') : i18n.t('tdSlaOnTime')} (${selected.deadlineAt})</span>`
                    : ''
                }
              </div>
            </div>

            <div class="ticket-detail-scroll" data-scroll-key="td-detail">
              <div class="meta-grid">
                <div class="meta-cell"><div class="meta-key">${i18n.t('tdReporter')}</div><div class="meta-val">${selected.reporterName}</div></div>
                <div class="meta-cell"><div class="meta-key">${i18n.t('tdDepartment')}</div><div class="meta-val">${i18n.loc(selected.department)}</div></div>
                <div class="meta-cell"><div class="meta-key">${i18n.t('tdLocation')}</div><div class="meta-val">${i18n.loc(selected.location)}</div></div>
                <div class="meta-cell"><div class="meta-key">${i18n.t('tdConfirmation')}</div><div class="meta-val">${selected.reporterConfirmed ? i18n.t('tdConfirmedYes') : i18n.t('tdConfirmedNo')}</div></div>
              </div>

              ${reportBoxHtml}

              <div class="ticket-two-col">
                <div>
                  <div class="hud-label">${i18n.t('tdDescription')}</div>
                  <p style="font-size:13px;color:#e2e8f0;line-height:1.42;">${i18n.loc(selected.description)}</p>
                  <p style="font-size:12px;color:#94a3b8;margin-top:4px;line-height:1.38;"><strong>${i18n.t('tdNotePrefix')}</strong> ${i18n.loc(selected.notes)}</p>
                </div>
                <div>
                  <div class="hud-label">${i18n.t('tdChronology')}</div>
                  <div class="timeline">${timelineHtml}</div>
                  <div class="hud-label" style="margin-top:8px;">${i18n.t('tdActionHistory')}</div>
                  <div class="timeline history-timeline">${historyHtml}</div>
                </div>
              </div>
            </div>

            <div class="ticket-detail-footer">
              <div class="ticket-next-hint">${nextStepHint}</div>
              <div class="action-row">
                ${canAccept ? `<button class="btn-primary" data-acc="${selected.id}">${i18n.t('tdBtnAcc')}</button>` : ''}
                ${canClose ? `<button class="btn-success" data-close-ticket="${selected.id}">${i18n.t('tdBtnClose')}</button>` : ''}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelector('[data-close]')?.addEventListener('click', actions.onCloseModal);
    container.querySelectorAll('[data-select]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tickets.selectedTicketId = (btn as HTMLElement).dataset.select || selected.id;
        renderTicketDeskUI(container, tickets, clock, actions);
      });
    });
    container.querySelector('[data-acc]')?.addEventListener('click', () => {
      actions.onAccept(selected.id);
      renderTicketDeskUI(container, tickets, clock, actions);
    });
    container.querySelectorAll('[data-report-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const optId = (btn as HTMLElement).dataset.reportOpt!;
        actions.onSubmitReport(selected.id, optId);
        renderTicketDeskUI(container, tickets, clock, actions);
      });
    });
    container.querySelector('[data-close-ticket]')?.addEventListener('click', () => {
      actions.onCloseTicket(selected.id);
      renderTicketDeskUI(container, tickets, clock, actions);
    });
  });
}
