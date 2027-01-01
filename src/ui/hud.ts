import type { CareerSystem } from '../career';
import type { OfficeClock } from '../clock';
import { i18n } from '../i18n';
import type { Interactable } from '../types';

export class HudUI {
  private root: HTMLElement;
  private rankEl: HTMLElement;
  private repEl: HTMLElement;
  private repFillEl: HTMLElement;
  private clockTimeEl: HTMLElement;
  private clockPhaseEl: HTMLElement;
  private dayVibeEl: HTMLElement | null;
  private inboxPillEl: HTMLElement;
  private roomEl: HTMLElement;
  private objEl: HTMLElement;
  private crosshairEl: HTMLElement;
  private promptEl: HTMLElement;
  private promptKeyEl: HTMLElement;
  private promptTextEl: HTMLElement;
  private pointerHintEl: HTMLElement;
  private toastContainer: HTMLElement;
  private muteBtn: HTMLButtonElement;
  private careerBtn: HTMLButtonElement;
  private langBtn: HTMLButtonElement;
  private gfxBtn: HTMLButtonElement | null;
  private pauseBtn: HTMLButtonElement | null;
  private careerCard: HTMLElement;
  private disasterBanner: HTMLElement;
  private incidentBanner: HTMLButtonElement;
  private briefingBanner: HTMLButtonElement;
  private overtimeBanner: HTMLButtonElement;
  private projectPill: HTMLButtonElement;
  private isTouch: boolean;

  // Cached values to avoid redundant 60Hz DOM writes
  private lastClockStr = '';
  private lastPhaseStr = '';
  private lastInboxCount = -1;
  private lastRoomText = '';
  private lastObjText = '';
  private lastProjectText = '';
  private lastPromptStr = '';
  private lastPromptVisible = false;
  private lastDisasterStr = '';
  private lastDisasterVisible = false;
  private lastIncidentStr = '';
  private lastIncidentVisible = false;
  private lastBriefingStr = '';
  private lastBriefingVisible = false;
  private lastOvertimeStr = '';
  private lastOvertimeVisible = false;
  private lastOvertimeShifted = false;

  constructor(
    isTouch: boolean,
    onOpenCareer: () => void,
    onToggleMute: () => boolean,
    onCycleLang: () => void,
    onOpenIncident?: () => void,
    onClickBriefing?: () => void,
    onClickOvertime?: () => void,
    onClickProject?: () => void,
    onOpenGraphics?: () => void,
    onOpenPause?: () => void,
  ) {
    this.isTouch = isTouch;
    this.root = document.getElementById('hud-root')!;
    this.rankEl = document.getElementById('hud-rank')!;
    this.repEl = document.getElementById('hud-rep')!;
    this.repFillEl = document.getElementById('hud-rep-fill')!;
    this.clockTimeEl = document.getElementById('hud-clock-time')!;
    this.clockPhaseEl = document.getElementById('hud-clock-phase')!;
    this.dayVibeEl = document.getElementById('hud-day-vibe');
    this.inboxPillEl = document.getElementById('hud-inbox-pill')!;
    this.roomEl = document.getElementById('hud-room-name')!;
    this.objEl = document.getElementById('hud-objective-text')!;
    this.crosshairEl = document.getElementById('crosshair')!;
    this.promptEl = document.getElementById('interact-prompt')!;
    this.promptKeyEl = document.getElementById('prompt-key')!;
    this.promptTextEl = document.getElementById('prompt-text')!;
    this.pointerHintEl = document.getElementById('pointer-hint')!;
    this.toastContainer = document.getElementById('toast-container')!;
    this.muteBtn = document.getElementById('hud-btn-mute') as HTMLButtonElement;
    this.careerBtn = document.getElementById('hud-btn-career') as HTMLButtonElement;
    this.langBtn = document.getElementById('hud-btn-lang') as HTMLButtonElement;
    this.gfxBtn = document.getElementById('hud-btn-graphics') as HTMLButtonElement | null;
    this.pauseBtn = document.getElementById('hud-btn-pause') as HTMLButtonElement | null;
    this.careerCard = document.getElementById('hud-career-btn')!;

    this.disasterBanner = document.createElement('div');
    this.disasterBanner.id = 'hud-disaster-banner';
    this.disasterBanner.className = 'disaster-banner hidden';
    this.root.appendChild(this.disasterBanner);

    this.incidentBanner = document.createElement('button');
    this.incidentBanner.id = 'hud-incident-banner';
    this.incidentBanner.type = 'button';
    this.incidentBanner.className = 'incident-banner hidden';
    this.incidentBanner.addEventListener('click', () => onOpenIncident?.());
    this.root.appendChild(this.incidentBanner);

    this.briefingBanner = document.createElement('button');
    this.briefingBanner.id = 'hud-briefing-banner';
    this.briefingBanner.type = 'button';
    this.briefingBanner.className = 'briefing-banner hidden';
    this.briefingBanner.addEventListener('click', () => onClickBriefing?.());
    this.root.appendChild(this.briefingBanner);

    this.overtimeBanner = document.createElement('button');
    this.overtimeBanner.id = 'hud-overtime-banner';
    this.overtimeBanner.type = 'button';
    this.overtimeBanner.className = 'overtime-banner hidden';
    this.overtimeBanner.addEventListener('click', () => onClickOvertime?.());
    this.root.appendChild(this.overtimeBanner);

    this.projectPill = document.createElement('button');
    this.projectPill.id = 'hud-project-pill';
    this.projectPill.type = 'button';
    this.projectPill.className = 'hud-project-pill hidden';
    this.projectPill.addEventListener('click', () => onClickProject?.());
    this.root.appendChild(this.projectPill);

    this.careerBtn.addEventListener('click', onOpenCareer);
    this.careerCard.addEventListener('click', onOpenCareer);
    this.langBtn.addEventListener('click', onCycleLang);
    this.gfxBtn?.addEventListener('click', () => onOpenGraphics?.());
    this.pauseBtn?.addEventListener('click', () => onOpenPause?.());
    this.muteBtn.addEventListener('click', () => {
      const muted = onToggleMute();
      this.muteBtn.textContent = muted ? i18n.t('sfxOff') : i18n.t('sfxOn');
    });

    if (this.isTouch) {
      this.promptKeyEl.textContent = i18n.t('tapKey');
    }
  }

  refreshLanguage(muted: boolean, career?: CareerSystem): void {
    this.muteBtn.textContent = muted ? i18n.t('sfxOff') : i18n.t('sfxOn');
    this.langBtn.textContent = `${i18n.t('langPrefix')}: ${i18n.t('langName')}`;
    this.careerBtn.textContent = i18n.t('careerBtn');
    if (this.gfxBtn) {
      this.gfxBtn.textContent = i18n.t('gfxBtn');
    }
    if (this.pauseBtn) {
      this.pauseBtn.textContent =
        i18n.lang === 'ja' ? 'メニュー' : i18n.lang === 'zh' ? '菜单' : 'MENU';
    }
    if (this.isTouch) {
      this.promptKeyEl.textContent = i18n.t('tapKey');
    }
    this.lastPhaseStr = '';
    this.lastInboxCount = -1;
    this.lastRoomText = '';
    this.lastObjText = '';
    this.lastPromptStr = '';
    this.lastDisasterStr = '';
    this.lastIncidentStr = '';
    this.lastBriefingStr = '';
    this.lastOvertimeStr = '';
    if (career) {
      this.updateCareer(career);
    }
  }

  show(): void {
    this.root.classList.remove('hidden');
  }

  hide(): void {
    this.root.classList.add('hidden');
  }

  updateCareer(career: CareerSystem): void {
    this.rankEl.textContent = career.currentRankTitle;
    this.repEl.textContent = `${career.state.reputation} REP • T:${career.supervisorTrust}%`;
    this.repFillEl.style.width = `${career.repProgressPct.toFixed(1)}%`;
  }

  updateDayVibe(dayNumber: number, vibeLabel: string, archetypeId: string): void {
    if (!this.dayVibeEl) return;
    const prefix =
      i18n.lang === 'id'
        ? `H${dayNumber}`
        : i18n.lang === 'ja'
          ? `${dayNumber}日目`
          : i18n.lang === 'zh'
            ? `第${dayNumber}天`
            : `D${dayNumber}`;
    const nextText = `${prefix} • ${vibeLabel}`;
    if (this.dayVibeEl.textContent !== nextText) {
      this.dayVibeEl.textContent = nextText;
    }
    const nextClass = `hud-day-vibe vibe-${archetypeId}`;
    if (this.dayVibeEl.className !== nextClass) {
      this.dayVibeEl.className = nextClass;
    }
  }

  updateClock(clock: OfficeClock, incomingCount: number): void {
    const timeStr = clock.formattedTime;
    if (timeStr !== this.lastClockStr) {
      this.lastClockStr = timeStr;
      this.clockTimeEl.textContent = timeStr;
    }
    const phaseLabel = i18n.shiftPhase(clock.phase);
    if (phaseLabel !== this.lastPhaseStr) {
      this.lastPhaseStr = phaseLabel;
      this.clockPhaseEl.textContent = phaseLabel;
      this.clockPhaseEl.className = `hud-clock-phase phase-${clock.phase}`;
    }
    if (incomingCount !== this.lastInboxCount) {
      this.lastInboxCount = incomingCount;
      this.inboxPillEl.textContent = `${i18n.t('inboxBadge')}: ${incomingCount}`;
      this.inboxPillEl.classList.toggle('has-incoming', incomingCount > 0);
    }
  }

  updateRoomAndObjective(roomName: string, objectiveText: string): void {
    const upperRoom = roomName.toUpperCase();
    if (upperRoom !== this.lastRoomText) {
      this.lastRoomText = upperRoom;
      this.roomEl.textContent = upperRoom;
    }
    if (objectiveText !== this.lastObjText) {
      this.lastObjText = objectiveText;
      this.objEl.textContent = objectiveText;
    }
  }

  formatActionText(target: Interactable): string {
    if (target.actionKey === 'act_talk_to') {
      return i18n.t('act_talk_to', { name: target.actionText });
    }
    if (target.actionKey) {
      return i18n.t(target.actionKey);
    }
    return target.actionText;
  }

  formatLabel(target: Interactable): string {
    return target.labelLoc ? i18n.loc(target.labelLoc) : target.label;
  }

  updateInteractPrompt(target: Interactable | null, modalOpen: boolean): void {
    if (!target || modalOpen) {
      if (this.lastPromptVisible) {
        this.lastPromptVisible = false;
        this.lastPromptStr = '';
        this.promptEl.classList.add('hidden');
        this.crosshairEl.classList.remove('active');
      }
      return;
    }
    const nextText = `${this.formatActionText(target)} — ${this.formatLabel(target)}`;
    if (!this.lastPromptVisible) {
      this.lastPromptVisible = true;
      this.crosshairEl.classList.add('active');
      this.promptEl.classList.remove('hidden');
    }
    if (nextText !== this.lastPromptStr) {
      this.lastPromptStr = nextText;
      this.promptTextEl.textContent = nextText;
    }
  }

  updatePointerHint(show: boolean): void {
    if (this.isTouch || !show) {
      this.pointerHintEl.classList.add('hidden');
    } else {
      this.pointerHintEl.classList.remove('hidden');
    }
  }

  updateDisasterBanner(active: boolean, tempC: number, countdownText: string): void {
    if (!active) {
      if (this.lastDisasterVisible) {
        this.lastDisasterVisible = false;
        this.lastDisasterStr = '';
        this.disasterBanner.classList.add('hidden');
      }
      return;
    }
    const lang = i18n.lang;
    const msg =
      lang === 'id'
        ? `DARURAT RUANG SERVER OVERHEAT! SUHU ${tempC}°C • SISA ${countdownText} — SEGERA PERIKSA RAK PENDINGIN (CRAC-01)!`
        : lang === 'ja'
          ? `緊急：サーバールーム過熱！温度 ${tempC}°C・残り ${countdownText} — 冷却ラック(CRAC-01)を至急点検！`
          : lang === 'zh'
            ? `紧急警报：服务器机房过热！温度 ${tempC}°C • 剩余 ${countdownText} — 请立即修复冷却机柜 (CRAC-01)！`
            : `EMERGENCY: SERVER ROOM OVERHEATING! ${tempC}°C • ${countdownText} LEFT — RUSH TO COOLING RACK (CRAC-01)!`;
    if (msg !== this.lastDisasterStr) {
      this.lastDisasterStr = msg;
      this.disasterBanner.textContent = msg;
    }
    if (!this.lastDisasterVisible) {
      this.lastDisasterVisible = true;
      this.disasterBanner.classList.remove('hidden');
    }
  }

  updateIncidentBanner(
    active: boolean,
    incidentId: string,
    title: string,
    countdownText: string,
  ): void {
    if (!active) {
      if (this.lastIncidentVisible) {
        this.lastIncidentVisible = false;
        this.lastIncidentStr = '';
        this.incidentBanner.classList.add('hidden');
      }
      return;
    }
    const lang = i18n.lang;
    const hint =
      lang === 'id'
        ? 'KLIK TRIAGE / LANGSUNG KE LOKASI'
        : lang === 'ja'
          ? 'クリックでトリアージ / 現場へ急行'
          : lang === 'zh'
            ? '点击研判 / 立即前往现场'
            : 'CLICK TRIAGE / HEAD ON-SITE';
    const msg = `⚡ ${incidentId} • ${title} • ⏱ ${countdownText} — ${hint}`;
    if (msg !== this.lastIncidentStr) {
      this.lastIncidentStr = msg;
      this.incidentBanner.textContent = msg;
    }
    if (!this.lastIncidentVisible) {
      this.lastIncidentVisible = true;
      this.incidentBanner.classList.remove('hidden');
    }
  }

  updateBriefingBanner(active: boolean, countdownText: string, inMeetingRoom: boolean): void {
    if (!active) {
      if (this.lastBriefingVisible) {
        this.lastBriefingVisible = false;
        this.lastBriefingStr = '';
        this.briefingBanner.classList.add('hidden');
      }
      return;
    }
    const text = inMeetingRoom
      ? i18n.t('briefBannerInRoom', { time: countdownText })
      : i18n.t('briefBannerAway', { time: countdownText });
    const msg = `📋 ${text}`;
    if (msg !== this.lastBriefingStr) {
      this.lastBriefingStr = msg;
      this.briefingBanner.textContent = msg;
    }
    if (!this.lastBriefingVisible) {
      this.lastBriefingVisible = true;
      this.briefingBanner.classList.remove('hidden');
    }
  }

  updateOvertimeBanner(
    active: boolean,
    resolved: number,
    total: number,
    remainingMinutes: number,
    deadlineAt: string,
    shifted = false,
  ): void {
    if (!active) {
      if (this.lastOvertimeVisible) {
        this.lastOvertimeVisible = false;
        this.lastOvertimeStr = '';
        this.lastOvertimeShifted = false;
        this.overtimeBanner.classList.add('hidden');
        this.overtimeBanner.classList.remove('shifted');
      }
      return;
    }
    const msg = `🔥 ${i18n.t('overtimeBanner', {
      resolved,
      total,
      mins: remainingMinutes,
      deadline: deadlineAt,
    })}`;
    if (msg !== this.lastOvertimeStr) {
      this.lastOvertimeStr = msg;
      this.overtimeBanner.textContent = msg;
    }
    if (shifted !== this.lastOvertimeShifted) {
      this.lastOvertimeShifted = shifted;
      this.overtimeBanner.classList.toggle('shifted', shifted);
    }
    if (!this.lastOvertimeVisible) {
      this.lastOvertimeVisible = true;
      this.overtimeBanner.classList.remove('hidden');
    }
  }

  updateProjectPill(
    active: boolean,
    projectId: string,
    stageText: string,
    pct: number,
    overdue = false,
  ): void {
    if (!active) {
      this.projectPill.classList.add('hidden');
      this.lastProjectText = '';
      return;
    }
    const text = `📁 ${projectId} • ${stageText} (${pct}%)`;
    if (text !== this.lastProjectText) {
      this.lastProjectText = text;
      this.projectPill.textContent = text;
    }
    this.projectPill.classList.toggle('overdue', overdue);
    this.projectPill.classList.remove('hidden');
  }

  toast(message: string, variant: 'info' | 'success' | 'warn' | 'error' = 'info'): void {
    while (this.toastContainer.children.length >= 4) {
      this.toastContainer.firstElementChild?.remove();
    }
    const el = document.createElement('div');
    el.className = `toast ${variant}`;
    el.textContent = message;
    this.toastContainer.appendChild(el);
    window.setTimeout(() => {
      el.classList.add('leaving');
      window.setTimeout(() => el.remove(), 220);
    }, 4300);
  }

  private chatterTimer: number | null = null;
  private chatterEl: HTMLElement | null = null;

  showAmbientChatter(speaker: string, line: string): void {
    if (!this.chatterEl) {
      this.chatterEl = document.createElement('div');
      this.chatterEl.id = 'hud-ambient-chatter';
      this.chatterEl.className = 'hud-ambient-chatter hidden';
      this.root.appendChild(this.chatterEl);
    }
    this.chatterEl.innerHTML = `<span class="chatter-speaker">${speaker}:</span> <span class="chatter-line">“${line}”</span>`;
    this.chatterEl.classList.remove('hidden', 'fading');
    if (this.chatterTimer !== null) {
      window.clearTimeout(this.chatterTimer);
    }
    this.chatterTimer = window.setTimeout(() => {
      this.chatterEl?.classList.add('fading');
      window.setTimeout(() => this.chatterEl?.classList.add('hidden'), 320);
      this.chatterTimer = null;
    }, 4600);
  }
}
