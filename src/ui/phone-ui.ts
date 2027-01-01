import { i18n } from '../i18n';
import type { PhoneNotificationSystem } from '../phone';
import type { PhoneNotification, PhoneNotificationKind } from '../types';

type PhoneFilter = 'all' | PhoneNotificationKind;

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export class PhoneUI {
  private phoneSystem: PhoneNotificationSystem;
  private isTouch: boolean;
  private onToggleDrawer: () => void;
  private onCloseDrawer: () => void;

  private hudBtn: HTMLButtonElement;
  private hudLabelEl: HTMLElement;
  private hudBadgeEl: HTMLElement;
  private toastRoot: HTMLElement;
  private drawerBackdrop: HTMLElement;
  private drawerEl: HTMLElement;
  private drawerTimeEl: HTMLElement;
  private drawerTitleEl: HTMLElement;
  private drawerSubtitleEl: HTMLElement;
  private drawerCloseBtn: HTMLButtonElement;
  private drawerTabsEl: HTMLElement;
  private drawerListEl: HTMLElement;
  private drawerClearBtn: HTMLButtonElement;

  private open = false;
  private filter: PhoneFilter = 'all';
  private ringTimeout: number | null = null;

  constructor(
    phoneSystem: PhoneNotificationSystem,
    isTouch: boolean,
    onToggleDrawer: () => void,
    onCloseDrawer: () => void,
  ) {
    this.phoneSystem = phoneSystem;
    this.isTouch = isTouch;
    this.onToggleDrawer = onToggleDrawer;
    this.onCloseDrawer = onCloseDrawer;

    this.hudBtn = document.getElementById('hud-btn-phone') as HTMLButtonElement;
    this.hudLabelEl = document.getElementById('hud-phone-label')!;
    this.hudBadgeEl = document.getElementById('hud-phone-badge')!;
    this.toastRoot = document.getElementById('phone-toast-container')!;
    this.drawerBackdrop = document.getElementById('phone-drawer-backdrop')!;
    this.drawerEl = document.getElementById('phone-drawer')!;
    this.drawerTimeEl = document.getElementById('phone-status-time')!;
    this.drawerTitleEl = document.getElementById('phone-drawer-title')!;
    this.drawerSubtitleEl = document.getElementById('phone-drawer-subtitle')!;
    this.drawerCloseBtn = document.getElementById('phone-drawer-close') as HTMLButtonElement;
    this.drawerTabsEl = document.getElementById('phone-filter-tabs')!;
    this.drawerListEl = document.getElementById('phone-log-list')!;
    this.drawerClearBtn = document.getElementById('phone-clear-btn') as HTMLButtonElement;

    this.hudBtn.addEventListener('click', () => this.onToggleDrawer());
    this.drawerCloseBtn.addEventListener('click', () => this.onCloseDrawer());
    this.drawerBackdrop.addEventListener('click', (e) => {
      if (e.target === this.drawerBackdrop) this.onCloseDrawer();
    });
    this.drawerClearBtn.addEventListener('click', () => {
      this.phoneSystem.clearAll();
      this.renderLog();
      this.updateBadge();
    });

    this.drawerTabsEl.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-phone-filter]');
      if (!target) return;
      const next = target.dataset.phoneFilter as PhoneFilter | undefined;
      if (!next || next === this.filter) return;
      this.filter = next;
      this.renderTabs();
      this.renderLog();
    });

    this.refreshLanguage();
    this.updateBadge();
  }

  get isOpen(): boolean {
    return this.open;
  }

  setClockTime(timeStr: string): void {
    this.drawerTimeEl.textContent = timeStr;
  }

  setOpen(nextOpen: boolean): void {
    this.open = nextOpen;
    this.drawerBackdrop.classList.toggle('hidden', !nextOpen);
    this.hudBtn.classList.toggle('active', nextOpen);
    this.hudBtn.setAttribute('aria-expanded', String(nextOpen));
    if (nextOpen) {
      this.phoneSystem.markAllRead();
      this.clearToasts();
      this.renderTabs();
      this.renderLog();
      this.updateBadge();
    }
  }

  refreshLanguage(): void {
    this.hudLabelEl.textContent = this.isTouch
      ? i18n.t('phoneBtnShort')
      : `${i18n.t('phoneBtnShort')} [P]`;
    this.hudBtn.title = i18n.t('phoneBtnTitle');
    this.drawerTitleEl.textContent = i18n.t('phoneDrawerTitle');
    this.drawerSubtitleEl.textContent = i18n.t('phoneDrawerSubtitle');
    this.drawerCloseBtn.textContent = i18n.t('closeEsc');
    this.drawerClearBtn.textContent = i18n.t('phoneClearBtn');
    this.renderTabs();
    if (this.open) {
      this.renderLog();
    }
  }

  updateBadge(): void {
    const unread = this.phoneSystem.getUnreadCount();
    if (unread > 0) {
      this.hudBadgeEl.textContent = unread > 9 ? '9+' : String(unread);
      this.hudBadgeEl.classList.remove('hidden');
      this.hudBtn.classList.add('has-unread');
    } else {
      this.hudBadgeEl.textContent = '0';
      this.hudBadgeEl.classList.add('hidden');
      this.hudBtn.classList.remove('has-unread');
    }
  }

  showIncomingPopup(notif: PhoneNotification): void {
    this.updateBadge();
    this.triggerRingAnimation();

    if (this.open) {
      this.phoneSystem.markAllRead();
      this.renderLog();
      this.updateBadge();
      return;
    }

    // Keep at most 2 stacked phone popups so the corner stays clean
    while (this.toastRoot.children.length >= 2) {
      this.toastRoot.firstElementChild?.remove();
    }

    const card = document.createElement('button');
    card.type = 'button';
    card.className = `phone-popup ${
      notif.kind === 'overtime_crisis'
        ? 'kind-overtime'
        : notif.kind === 'briefing' ||
            notif.kind === 'supervisor_checkin' ||
            notif.kind === 'daily_report' ||
            notif.kind === 'it_project' ||
            notif.kind === 'office_comms'
          ? 'kind-briefing'
          : notif.kind === 'vip_ticket' || notif.kind === 'urgent_incident'
            ? 'kind-vip'
            : 'kind-complaint'
    }`;
    const tagLabel =
      notif.kind === 'overtime_crisis'
        ? i18n.t('phoneTagOvertime')
        : notif.kind === 'briefing'
          ? i18n.t('phoneTagBriefing')
          : notif.kind === 'supervisor_checkin'
            ? i18n.t('phoneTagCheckIn')
            : notif.kind === 'daily_report'
              ? i18n.t('phoneTagReport')
              : notif.kind === 'it_project'
                ? i18n.t('phoneTagProject')
                : notif.kind === 'office_comms'
                  ? 'NUSACOMMS'
                  : notif.kind === 'urgent_incident'
                    ? i18n.t('phoneTagIncident')
                    : notif.kind === 'vip_ticket'
                      ? i18n.t('phoneTagVip')
                      : i18n.t('phoneTagComplaint');
    const ticketChip = notif.ticketId
      ? `<span class="phone-popup-ticket">${escapeHtml(notif.ticketId)}</span>`
      : '';

    card.innerHTML = `
      <div class="phone-popup-top">
        <span class="phone-popup-app">
          <span class="phone-popup-dot"></span>
          <span>${escapeHtml(tagLabel)}</span>
          ${ticketChip}
        </span>
        <span class="phone-popup-time">${escapeHtml(notif.timestamp)}</span>
      </div>
      <div class="phone-popup-sender">${escapeHtml(notif.sender)} • ${escapeHtml(i18n.loc(notif.senderRole))}</div>
      <div class="phone-popup-title">${escapeHtml(i18n.loc(notif.title))}</div>
      <div class="phone-popup-body">${escapeHtml(i18n.loc(notif.body))}</div>
      <div class="phone-popup-hint">${escapeHtml(this.isTouch ? i18n.t('phonePopupHintTouch') : i18n.t('phonePopupHintDesktop'))}</div>
    `;

    let dismissed = false;
    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      card.classList.add('leaving');
      window.setTimeout(() => card.remove(), 220);
    };

    card.addEventListener('click', () => {
      dismiss();
      if (!this.open) this.onToggleDrawer();
    });

    this.toastRoot.appendChild(card);
    window.setTimeout(dismiss, 6200);
  }

  clearToasts(): void {
    this.toastRoot.innerHTML = '';
  }

  private triggerRingAnimation(): void {
    this.hudBtn.classList.remove('ringing');
    // Force reflow to restart animation
    void this.hudBtn.offsetWidth;
    this.hudBtn.classList.add('ringing');
    if (this.ringTimeout !== null) {
      window.clearTimeout(this.ringTimeout);
    }
    this.ringTimeout = window.setTimeout(() => {
      this.hudBtn.classList.remove('ringing');
      this.ringTimeout = null;
    }, 900);
  }

  private renderTabs(): void {
    const all = this.phoneSystem.getAll();
    const vipCount = all.filter(
      (n) =>
        n.kind === 'vip_ticket' ||
        n.kind === 'overtime_crisis' ||
        n.kind === 'urgent_incident' ||
        n.kind === 'it_project',
    ).length;
    const compCount = all.filter((n) => n.kind === 'manager_complaint').length;

    const tabs: Array<{ id: PhoneFilter; label: string }> = [
      { id: 'all', label: `${i18n.t('phoneTabAll')} (${all.length})` },
      { id: 'vip_ticket', label: `${i18n.t('phoneTabVip')} (${vipCount})` },
      { id: 'manager_complaint', label: `${i18n.t('phoneTabComplaint')} (${compCount})` },
    ];

    this.drawerTabsEl.innerHTML = tabs
      .map(
        (t) =>
          `<button type="button" class="phone-tab ${this.filter === t.id ? 'active' : ''}" data-phone-filter="${t.id}">${escapeHtml(t.label)}</button>`,
      )
      .join('');
  }

  renderLog(): void {
    this.renderTabs();
    const all = this.phoneSystem.getAll();
    const filtered =
      this.filter === 'all'
        ? all
        : this.filter === 'vip_ticket'
          ? all.filter(
              (item) =>
                item.kind === 'vip_ticket' ||
                item.kind === 'overtime_crisis' ||
                item.kind === 'urgent_incident' ||
                item.kind === 'it_project',
            )
          : all.filter((item) => item.kind === this.filter);

    this.drawerClearBtn.disabled = all.length === 0;

    if (filtered.length === 0) {
      this.drawerListEl.innerHTML = `
        <div class="phone-empty">
          <div class="phone-empty-icon" aria-hidden="true">📱</div>
          <div class="phone-empty-text">${escapeHtml(i18n.t('phoneEmpty'))}</div>
        </div>
      `;
      return;
    }

    this.drawerListEl.innerHTML = filtered
      .map((item) => {
        const isOvertime = item.kind === 'overtime_crisis';
        const isBriefing =
          item.kind === 'briefing' ||
          item.kind === 'supervisor_checkin' ||
          item.kind === 'daily_report' ||
          item.kind === 'it_project';
        const isVip = item.kind === 'vip_ticket' || item.kind === 'urgent_incident';
        const tag = isOvertime
          ? i18n.t('phoneTagOvertime')
          : item.kind === 'briefing'
            ? i18n.t('phoneTagBriefing')
            : item.kind === 'supervisor_checkin'
              ? i18n.t('phoneTagCheckIn')
              : item.kind === 'daily_report'
                ? i18n.t('phoneTagReport')
                : item.kind === 'it_project'
                  ? i18n.t('phoneTagProject')
                  : item.kind === 'urgent_incident'
                    ? i18n.t('phoneTagIncident')
                    : item.kind === 'vip_ticket'
                      ? i18n.t('phoneTagVip')
                      : i18n.t('phoneTagComplaint');
        const kindClass = isOvertime
          ? 'kind-overtime'
          : isBriefing
            ? 'kind-briefing'
            : isVip
              ? 'kind-vip'
              : 'kind-complaint';
        const ticketBadge = item.ticketId
          ? `<span class="phone-log-ticket">${escapeHtml(item.ticketId)}</span>`
          : '';
        return `
          <article class="phone-log-item ${kindClass}">
            <div class="phone-log-top">
              <div class="phone-log-tags">
                <span class="phone-log-tag">${escapeHtml(tag)}</span>
                ${ticketBadge}
              </div>
              <span class="phone-log-time">${escapeHtml(item.timestamp)}</span>
            </div>
            <div class="phone-log-sender">${escapeHtml(item.sender)} <span class="phone-log-role">• ${escapeHtml(i18n.loc(item.senderRole))}</span></div>
            <div class="phone-log-title">${escapeHtml(i18n.loc(item.title))}</div>
            <div class="phone-log-body">${escapeHtml(i18n.loc(item.body))}</div>
          </article>
        `;
      })
      .join('');
  }
}
