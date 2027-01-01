import * as THREE from 'three';
import { deleteState, loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { escapeHtml } from './utils/html';
import { OfficeWorld } from './world';
import { FirstPersonCamera } from './camera';
import { InputManager } from './input';
import { PlayerController } from './player';
import { InteractionSystem } from './interaction';
import { DeviceManager } from './devices';
import { TicketSystem } from './tickets';
import { OfficeClock } from './clock';
import { CAREER_TRACKS, CareerSystem } from './career';
import { RelationshipSystem } from './relationships';
import { OfficeAudio } from './audio';
import { getRoomAt } from './rooms';
import { warmupShaders } from './shaderWarmup';
import { i18n, type LanguageCode } from './i18n';
import { PhoneNotificationSystem } from './phone';
import { ServerDisasterSystem } from './disaster';
import { UrgentIncidentSystem } from './incidents';
import { BRIEFING_NPC_SPOTS, MorningBriefingSystem } from './briefing';
import { OvertimeCrisisSystem } from './overtime-crisis';
import { DailyRoutineSystem } from './routine';
import { ITProjectSystem, type ITProject, type ProjectEventType } from './projects';
import { HudUI } from './ui/hud';
import { PhoneUI } from './ui/phone-ui';
import { renderDeviceUI, renderNpcDialogueUI } from './ui/device-ui';
import { renderCareerUI } from './ui/career-ui';
import { renderIncidentTriageUI } from './ui/incident-ui';
import { renderMorningBriefingUI } from './ui/briefing-ui';
import { renderGraphicsSettingsUI } from './ui/graphics-ui';
import { renderCreditsUI, renderPauseMenuUI, renderTutorialUI } from './ui/final-modals';
import { MobileUI } from './ui/mobile-ui';
import { DesktopOSState } from './desktop/desktop-state';
import type { DesktopAppId } from './desktop/desktop-types';
import { DesktopOSManager } from './ui/desktop/desktop-os';
import { setInventoryInitialProcurementPart } from './ui/desktop/app-inventory';
import { InventoryProcurementSystem } from './inventory';
import { InfrastructureSystem, type InfraFaultScenario } from './infrastructure';
import { OfficePhysicalSystem } from './hardware/office-physical';
import { OfficeCommsSystem } from './office-comms';
import { CascadeIncidentSystem, type CascadeChainId } from './cascade';
import { renderRepairWorkspaceOverlay } from './ui/repair-workspace-ui';
import { GraphicsManager, type GraphicsPreset, type PerfStats } from './graphics';
import {
  DifficultyManager,
  getCompetenceStageLabel,
  resolveCompetenceStage,
} from './learning/difficulty';
import { formatConsequenceMessage, TaskMistakeLedger } from './learning/consequences';
import { ProgressiveHintManager } from './learning/progressive-hints';
import {
  buildCyberIncidentReview,
  buildTicketReview,
  buildUrgentIncidentReview,
  LearningHistoryStore,
  renderPostTaskReviewModal,
  type TaskReviewRecord,
} from './learning/post-task-review';
import { TrainingLabController } from './learning/training-lab';
import type { PhoneNotificationKind, ScreenMode, ShiftPhase } from './types';

class DayInITGame {
  private screen: ScreenMode = 'title';
  private hasStartedShift = false;
  private paused = false;
  private activeModal: string | null = null;
  private repairWorkspaceDeviceId: string | null = null;
  private modalReturnToPause = false;
  private activeTalkingNpcId: string | null = null;
  private elapsed = 0;
  private playingElapsed = 0;
  private lastPhase: ShiftPhase = 'morning';
  private lastAmbientSampleElapsed = -1;
  private lastNpcHandleSyncElapsed = -1;
  private lastHandleSyncElapsed = -1;
  private lastLoopTime = 0;
  private cachedNearbyNpcCount = 0;
  private cachedWorkingNpcCount = 0;
  private emergentNotifiedKeys = new Set<string>();
  private afternoonWeatherShifted = false;
  private quietDaySurged = false;

  private canvas: HTMLCanvasElement;
  private titleOverlay: HTMLElement;
  private startBtn: HTMLButtonElement;
  private modalBackdrop: HTMLElement;
  private modalPanel: HTMLElement;

  private world: OfficeWorld;
  private fpCam: FirstPersonCamera;
  private input: InputManager;
  private player: PlayerController;
  private interaction: InteractionSystem;
  private devices: DeviceManager;
  private tickets: TicketSystem;
  private clock: OfficeClock;
  private career: CareerSystem;
  private relationships: RelationshipSystem;
  private inventory: InventoryProcurementSystem;
  private infra: InfrastructureSystem;
  private physical: OfficePhysicalSystem;
  private comms: OfficeCommsSystem;
  private cascade: CascadeIncidentSystem;
  private audio: OfficeAudio;
  private phone: PhoneNotificationSystem;
  private disaster: ServerDisasterSystem;
  private incidents: UrgentIncidentSystem;
  private briefing: MorningBriefingSystem;
  private overtimeCrisis: OvertimeCrisisSystem;
  private routine: DailyRoutineSystem;
  private projects: ITProjectSystem;
  private graphics: GraphicsManager;
  private difficulty: DifficultyManager;
  private hints: ProgressiveHintManager;
  private learningHistory: LearningHistoryStore;
  private trainingLab: TrainingLabController;
  private mistakeLedger: TaskMistakeLedger;
  private phoneUI: PhoneUI;
  private hud: HudUI;
  private mobileUI: MobileUI;
  private desktopState: DesktopOSState;
  private desktopOS: DesktopOSManager;

  private timer = new THREE.Timer();
  private rafId = 0;
  private activeReporterIds = new Set<string>();
  private socialContextCache: import('./npc').NpcSocialContext = {
    playerRep: 50,
    getTrust: (npcId: string) => this.relationships.getNpcState(npcId).trust,
    overheatActive: false,
    urgentIncidentActive: false,
    cascadeActive: false,
    disruptedNpcIds: new Set<string>(),
    officeMinute: 480,
  };

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.startBtn = document.getElementById('btn-start') as HTMLButtonElement;
    this.modalBackdrop = document.getElementById('modal-backdrop')!;
    this.modalPanel = document.getElementById('modal-panel')!;

    this.clock = new OfficeClock();
    this.devices = new DeviceManager();
    this.tickets = new TicketSystem((ticket) => this.devices.applyTicketConfig(ticket));
    this.career = new CareerSystem();
    this.relationships = new RelationshipSystem();
    this.inventory = new InventoryProcurementSystem();
    this.infra = new InfrastructureSystem();
    this.physical = new OfficePhysicalSystem();
    this.comms = new OfficeCommsSystem();
    this.cascade = new CascadeIncidentSystem();
    this.difficulty = new DifficultyManager();
    this.hints = new ProgressiveHintManager();
    this.learningHistory = new LearningHistoryStore();
    this.trainingLab = new TrainingLabController();
    this.mistakeLedger = new TaskMistakeLedger();
    this.career.setTrustProvider(() => this.relationships.supervisorTrust);
    this.career.setPenaltyScaleProvider(() => this.difficulty.config.penaltyScale);
    this.tickets.setCareerContextProvider(() => ({
      reputation: this.career.state.reputation,
      supervisorTrust: this.relationships.supervisorTrust,
      rankIndex: this.career.state.rankIndex,
      selectedTrack: this.career.state.selectedTrack,
      probationRestricted: this.career.getAccessClearance().probationRestricted,
      ticketsClosed: this.career.state.ticketsClosed,
      cyberIncidentsResolved: this.career.state.cyberIncidentsResolved,
    }));
    this.audio = new OfficeAudio();
    this.phone = new PhoneNotificationSystem();
    this.disaster = new ServerDisasterSystem();
    this.incidents = new UrgentIncidentSystem();
    this.briefing = new MorningBriefingSystem();
    this.overtimeCrisis = new OvertimeCrisisSystem();
    this.routine = new DailyRoutineSystem();
    this.projects = new ITProjectSystem();
    this.graphics = new GraphicsManager();
    this.interaction = new InteractionSystem();
    this.world = new OfficeWorld(this.canvas);
    this.desktopState = new DesktopOSState();

    this.comms.onIncoming((ev) => {
      if (this.screen !== 'playing') return;
      this.phone.pushOfficeCommsAlert({
        officeTime: this.clock.formattedTime,
        sender: ev.sender,
        channelLabel:
          ev.kind === 'call'
            ? { id: 'Telepon Meja IT', en: 'IT Desk Phone' }
            : ev.kind === 'email'
              ? { id: 'Email Internal', en: 'Internal Email' }
              : { id: 'Chat Kantor', en: 'Office Chat' },
        title: ev.title,
        body: ev.body,
      });
      this.desktopState.pushNotification(
        'office_comms',
        `${ev.sender}: ${i18n.loc(ev.title)}`,
        i18n.loc(ev.body),
        this.clock.formattedTime,
        ev.kind === 'call' ? 'warn' : 'info',
      );
    });

    this.input = new InputManager(
      {
        onInteract: () => this.tryInteract(),
        onEscape: () => {
          if (this.activeModal === 'termination') return;
          if (this.activeModal === 'ticket_desk' && this.desktopOS.handleEscape()) return;
          this.closeModal(false, false);
        },
        onToggleCareer: () => {
          if (this.screen !== 'playing' || this.activeModal === 'termination') return;
          if (this.activeModal === 'career') this.closeModal(false, false);
          else this.openCareerModal();
        },
        onTogglePhone: () => {
          if (this.screen !== 'playing' || this.activeModal === 'termination') return;
          this.togglePhoneDrawer(false);
        },
        onTogglePause: () => {
          if (this.screen !== 'playing' || this.activeModal === 'termination') return;
          if (this.activeModal === 'pause') this.closeModal(false, false);
          else if (this.activeModal === null) this.openPauseModal();
        },
      },
      () => this.getInputMode() !== 'gameplay',
    );

    this.fpCam = new FirstPersonCamera(
      this.canvas,
      () => this.getInputMode() === 'gameplay' && !this.input.isTouchDevice,
      (locked) =>
        this.hud.updatePointerHint(!locked && this.getInputMode() === 'gameplay'),
    );

    this.player = new PlayerController(() => this.audio.play('footstep', 0.3, 0.12));

    this.hud = new HudUI(
      this.input.isTouchDevice,
      () => this.openCareerModal(),
      () => this.audio.toggleMute(),
      () => {
        i18n.cycleLang();
        this.audio.play('click', 0.45);
        this.updateObjectiveUI();
        this.refreshProjectHud();
        this.syncHandle();
      },
      () => this.openIncidentModal(false),
      () => this.handleBriefingBannerClick(),
      () => this.handleOvertimeBannerClick(),
      () => this.handleProjectPillClick(),
      () => this.openGraphicsModal(false),
      () => this.openPauseModal(),
    );

    this.graphics.onChange((cfg) => {
      this.world.applyGraphicsConfig(cfg, this.fpCam.camera);
      this.syncHandle();
    });

    this.phoneUI = new PhoneUI(
      this.phone,
      this.input.isTouchDevice,
      () => this.togglePhoneDrawer(),
      () => this.closePhoneDrawer(),
    );

    this.interaction.setTouchMode(this.input.isTouchDevice);

    this.mobileUI = new MobileUI(
      this.input,
      this.fpCam,
      () => this.tryInteract(),
      () => {
        this.interaction.setTouchMode(true);
        i18n.applyStaticDom(true);
        this.hud.updatePointerHint(false);
      },
    );

    this.desktopOS = new DesktopOSManager({
      os: this.desktopState,
      tickets: this.tickets,
      devices: this.devices,
      career: this.career,
      relationships: this.relationships,
      inventory: this.inventory,
      infra: this.infra,
      comms: this.comms,
      cascade: this.cascade,
      physical: this.physical,
      difficulty: this.difficulty,
      hints: this.hints,
      learningHistory: this.learningHistory,
      trainingLab: this.trainingLab,
      clock: this.clock,
      audio: this.audio,
      routine: this.routine,
      incidents: this.incidents,
      projects: this.projects,
      ticketActions: this.makeTicketActions(),
      toast: (msg, variant) => this.hud.toast(msg, variant),
      onExitDesktop: () => this.closeModal(),
      onStartNextWorkday: () => this.startNextWorkday(),
      onWorkstationBooted: () => {
        this.hud.toast(i18n.t('workstationBootedToast'), 'success');
        this.updateObjectiveUI();
        this.syncHandle();
      },
      onProjectEvent: (ev, targetId, note) => this.handleProjectEvent(ev, targetId, note),
      onProjectStateChanged: () => {
        this.refreshProjectHud();
        this.syncHandle();
      },
      onProjectRiskTriggered: (prj, consequence) => this.handleProjectRisk(prj, consequence),
      onProjectCompleted: (prj, repReward, bonusPayIdr) =>
        this.handleProjectCompleted(prj, repReward, bonusPayIdr),
      onCyberIncidentCompleted: (inc, outcome) => {
        const mistakes = this.mistakeLedger.getForTask(inc.id);
        const review = buildCyberIncidentReview(
          inc,
          outcome,
          this.clock.formattedTime,
          mistakes,
        );
        this.mistakeLedger.clearTask(inc.id);
        this.learningHistory.add(review);
        this.desktopState.pushNotification(
          'learning_history',
          i18n.lang === 'id' ? `Log SOC ${inc.code} Diarsipkan` : `SOC Log ${inc.code} Archived`,
          i18n.lang === 'id'
            ? 'Ringkasan insiden tersimpan di Arsip Log Kerja.'
            : 'Incident summary saved to Work Log Archive.',
          this.clock.formattedTime,
          'info',
        );
      },
    });

    this.career.setListener(() => this.hud.updateCareer(this.career));
    this.relationships.setListener(() => {
      this.career.refreshPromotionStatus();
      this.hud.updateCareer(this.career);
    });
    this.career.setPenaltyListener((ev) => {
      if (this.screen !== 'playing') return;
      if (this.overtimeCrisis.isActive) {
        this.overtimeCrisis.recordMistake();
      }
      const activeTk = this.tickets.getActiveTicket();
      if (activeTk) {
        this.mistakeLedger.record(activeTk.id, ev.reason);
      }
      if (this.desktopState.selectedIncidentId) {
        this.mistakeLedger.record(this.desktopState.selectedIncidentId, ev.reason);
      }
      const lesson = formatConsequenceMessage(ev.reason, ev.repLoss);
      this.hud.toast(`${lesson.shortToast} — ${lesson.betterAction}`, 'warn');
      this.relationships.recordMistakePenalty(
        ev.reason,
        ev.isSafety,
        ev.repLoss,
        this.clock.formattedTime,
      );
      this.phone.pushManagerPenaltyComplaint({
        officeTime: this.clock.formattedTime,
        repLoss: ev.repLoss,
        isSafety: ev.isSafety,
        warnings: ev.warnings,
        reputation: ev.reputation,
        reason: ev.reason,
      });
      if (
        ev.warnings >= 3 &&
        (ev.reputation <= 15 || this.relationships.supervisorTrust <= 22)
      ) {
        this.openTerminationModal(ev.reason);
      }
    });

    this.phone.onChange((latest) => {
      if (latest) {
        this.audio.playPhoneChime(latest.kind);
        this.phoneUI.showIncomingPopup(latest);
        const appId: DesktopAppId =
          latest.kind === 'urgent_incident'
            ? 'network'
            : latest.kind === 'it_project'
              ? 'projects'
              : latest.kind === 'manager_complaint'
                ? 'ticketing'
                : 'ticketing';
        const severity =
          latest.kind === 'manager_complaint' || latest.kind === 'overtime_crisis'
            ? 'critical'
            : latest.kind === 'urgent_incident' || latest.kind === 'vip_ticket'
              ? 'warn'
              : 'info';
        this.desktopState.pushNotification(
          appId,
          `${latest.sender}: ${i18n.loc(latest.title)}`,
          i18n.loc(latest.body),
          latest.timestamp,
          severity,
        );
      } else {
        this.phoneUI.updateBadge();
      }
      this.syncHandle();
    });

    i18n.onChange(() => {
      i18n.applyStaticDom(this.input.isTouchDevice);
      this.syncTitleDifficultyUI();
      this.hud.refreshLanguage(this.audio.isMuted(), this.career);
      this.phoneUI.refreshLanguage();
      this.mobileUI.refreshLanguage();
      this.hud.updateClock(this.clock, this.tickets.getIncomingCount());
      this.hud.updateDayVibe(
        this.routine.dayNumber,
        i18n.loc(this.routine.archetype.vibeTag),
        this.routine.archetype.id,
      );
      this.hud.updateBriefingBanner(
        this.briefing.isActive,
        this.briefing.formatCountdown(),
        this.briefing.isPlayerInBriefingZone(this.player.position.x, this.player.position.z),
      );
      this.refreshOvertimeBanner();
      this.updateObjectiveUI();
      if (this.activeModal === 'ticket_desk') {
        this.desktopOS.render();
      } else if (this.activeModal === 'briefing') {
        this.renderBriefingPanel();
      } else if (this.activeModal === 'graphics') {
        this.renderGraphicsPanel();
      } else if (this.activeModal === 'pause') {
        this.renderPausePanel();
      } else if (this.activeModal === 'tutorial') {
        this.renderTutorialPanel();
      } else if (this.activeModal === 'credits') {
        this.renderCreditsPanel();
      } else if (this.activeModal === 'training_lab') {
        this.renderTrainingLabPanel();
      } else if (this.activeModal?.startsWith('device:')) {
        const dev = this.devices.get(this.activeModal.slice(7));
        if (dev) {
          renderDeviceUI(this.modalPanel, dev, this.makeUiCtx());
        }
      }
    });

    this.bindGlobalListeners();
    this.registerGameHandle();
    i18n.applyStaticDom(this.input.isTouchDevice);
  }

  private applyArchetypeToSystems(): void {
    const arch = this.routine.archetype;
    this.tickets.reset(this.clock.currentMinute, true, arch);
    this.incidents.reset(arch.maxUrgentIncidents, arch.firstIncidentMinSec);
    this.disaster.reset(
      this.routine.shouldRunOverheatToday,
      arch.id === 'sudden_outage' ? 145 : 215,
    );
    this.hud.updateDayVibe(this.routine.dayNumber, i18n.loc(arch.vibeTag), arch.id);
  }

  private bindGlobalListeners(): void {
    window.addEventListener('resize', () => this.world.resize(this.fpCam.camera));
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.paused = true;
      this.audio.setPaused(true);
    });
    this.canvas.addEventListener('webglcontextrestored', () => {
      if (this.screen === 'playing' && this.activeModal !== 'pause') {
        this.paused = false;
        this.audio.setPaused(false);
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.paused = true;
        this.audio.setPaused(true);
      } else if (this.screen === 'playing' && this.activeModal !== 'pause') {
        this.paused = false;
        this.audio.setPaused(false);
      }
    });

    this.modalBackdrop.addEventListener('click', (e) => {
      if (
        e.target === this.modalBackdrop &&
        this.activeModal !== 'repair_workspace' &&
        this.activeModal !== 'termination'
      ) {
        this.closeModal(false, true);
      }
    });

    // Direct 3D raycast picking + smooth drag-to-orbit & wheel zoom in 3D Repair Workspace
    let rwDragging = false;
    let rwMoved = false;
    let rwStartX = 0;
    let rwStartY = 0;
    let rwLastX = 0;
    let rwLastY = 0;

    this.canvas.addEventListener('pointerdown', (e) => {
      if (
        e.target !== this.canvas ||
        this.getInputMode() !== 'repair_3d' ||
        !this.world.repairBench3D?.active
      ) {
        return;
      }
      rwDragging = true;
      rwMoved = false;
      rwStartX = e.clientX;
      rwStartY = e.clientY;
      rwLastX = e.clientX;
      rwLastY = e.clientY;
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (this.getInputMode() !== 'repair_3d' || !this.world.repairBench3D?.active) {
        rwDragging = false;
        return;
      }
      if (rwDragging) {
        const dx = e.clientX - rwLastX;
        const dy = e.clientY - rwLastY;
        rwLastX = e.clientX;
        rwLastY = e.clientY;
        if (Math.hypot(e.clientX - rwStartX, e.clientY - rwStartY) >= 6) {
          rwMoved = true;
          this.world.repairBench3D.orbitBy(dx, dy);
          this.canvas.style.cursor = 'grabbing';
          const tip = document.getElementById('rw-hover-pill');
          if (tip) tip.classList.add('hidden');
          return;
        }
      }
      const hit = this.world.repairBench3D.pickPartAt(e.clientX, e.clientY, this.fpCam.camera);
      this.world.repairBench3D.hoveredPart = hit;
      this.canvas.style.cursor = hit ? 'pointer' : 'grab';
      const tip = document.getElementById('rw-hover-pill');
      if (tip) {
        if (hit) {
          const labelEl = this.modalPanel.querySelector(`[data-rw-pick="${hit}"] span`);
          tip.textContent = labelEl?.textContent || hit.replace(/_/g, ' ').toUpperCase();
          tip.style.left = `${Math.min(window.innerWidth - 200, e.clientX + 14)}px`;
          tip.style.top = `${Math.max(66, e.clientY - 26)}px`;
          tip.classList.remove('hidden');
        } else {
          tip.classList.add('hidden');
        }
      }
    });
    const finishRwPointer = (e: PointerEvent) => {
      if (!rwDragging) return;
      rwDragging = false;
      if (this.getInputMode() !== 'repair_3d' || !this.world.repairBench3D?.active) return;
      this.canvas.style.cursor = 'grab';
      if (!rwMoved) {
        const hit = this.world.repairBench3D.pickPartAt(e.clientX, e.clientY, this.fpCam.camera);
        if (hit) {
          this.audio.play('click', 0.45);
          this.world.repairBench3D.selectedPart = hit;
          this.renderRepairWorkspacePanel();
        }
      }
    };
    window.addEventListener('pointerup', finishRwPointer);
    window.addEventListener('pointercancel', finishRwPointer);
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.getInputMode() !== 'repair_3d' || !this.world.repairBench3D?.active) return;
        e.preventDefault();
        this.world.repairBench3D.zoomBy(e.deltaY > 0 ? 0.08 : -0.08);
      },
      { passive: false },
    );

    this.startBtn.addEventListener('click', () => this.startGame());
    document.getElementById('btn-title-lab')?.addEventListener('click', () => {
      this.openTrainingLabModal(false);
    });
    document.getElementById('btn-title-graphics')?.addEventListener('click', () => {
      this.openGraphicsModal(false);
    });
    document.getElementById('btn-title-tutorial')?.addEventListener('click', () => {
      this.openTutorialModal(false);
    });
    document.getElementById('btn-title-credits')?.addEventListener('click', () => {
      this.openCreditsModal(false);
    });

    document.querySelectorAll<HTMLButtonElement>('[data-lang-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const code = btn.dataset.langPick as LanguageCode | undefined;
        if (code) {
          i18n.setLang(code);
          this.syncHandle();
        }
      });
    });
  }

  private syncTitleDifficultyUI(): void {
    const labBtn = document.getElementById('btn-title-lab');
    if (labBtn) {
      labBtn.textContent =
        i18n.lang === 'ja'
          ? '検証ラボ'
          : i18n.lang === 'zh'
            ? '演练沙盒'
            : i18n.lang === 'en'
              ? 'STAGING LAB'
              : 'LAB STAGING';
    }
  }

  private setLoadingProgress(pct: number, statusText: string): void {
    const fill = document.getElementById('title-loading-fill');
    const status = document.getElementById('title-loading-status');
    if (fill) fill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
    if (status) status.textContent = statusText;
  }

  private buildWorldStateSnapshot() {
    return {
      schemaVersion: 1,
      routine: this.routine.exportState(),
      inventory: this.inventory.exportState(),
      projects: this.projects.exportState(),
      infra: this.infra.exportState(),
    };
  }

  private saveWorldState(): void {
    void saveState('it_world_state_v1', this.buildWorldStateSnapshot());
  }

  private async hydrateWorldState(): Promise<void> {
    const saved = await loadState<Record<string, unknown> | null>('it_world_state_v1', null);
    if (!saved || typeof saved !== 'object') return;
    if (saved.routine) this.routine.hydrateState(saved.routine);
    if (saved.inventory) this.inventory.hydrateState(saved.inventory);
    if (saved.projects) this.projects.hydrateState(saved.projects);
    if (saved.infra) this.infra.hydrateState(saved.infra);
  }

  async boot(): Promise<void> {
    this.setLoadingProgress(28, 'MEMUAT MODEL 3D & AUDIO KANTOR...');
    await Promise.all([
      this.world.build(),
      this.audio.init(),
      this.devices.hydrateHistory(),
      this.relationships.hydrate(),
      this.career.hydrate(),
      this.difficulty.hydrate(),
      this.learningHistory.hydrate(),
      this.trainingLab.hydrate(),
      this.hydrateWorldState(),
      document.fonts?.ready ?? Promise.resolve(),
    ]);
    registerAutoSave(() => ({ it_world_state_v1: this.buildWorldStateSnapshot() }), {
      intervalMs: 12000,
    });
    this.career.refreshPromotionStatus();
    this.syncTitleDifficultyUI();

    this.world.npcSystem.setAmbientChatterListener((ev) => {
      if (this.screen === 'playing' && this.activeModal === null) {
        this.hud.showAmbientChatter(ev.speaker, i18n.loc(ev.text));
      }
    });

    this.setLoadingProgress(72, 'MENYIAPKAN SHADER & PENCAHAYAAN...');
    // Apply saved or auto-detected Graphics preset before shader warm-up
    this.world.applyGraphicsConfig(this.graphics.getEffectiveConfig(), this.fpCam.camera);

    // Position camera cleanly at IT Support spawn facing workstation
    this.player.teleport(-11.5, -5.2, this.fpCam, 0);

    await warmupShaders({
      renderer: this.world.renderer,
      scene: this.world.scene,
      camera: this.fpCam.camera,
      textures: this.world.textures,
    });

    this.setLoadingProgress(100, 'KANTOR SIAP!');
    this.applyArchetypeToSystems();
    this.hud.updateCareer(this.career);
    this.hud.updateClock(this.clock, this.tickets.getIncomingCount());
    this.updateObjectiveUI();

    this.titleOverlay.setAttribute('data-gate', 'ready');
    this.startBtn.disabled = false;
    i18n.applyStaticDom(this.input.isTouchDevice);

    this.timer.reset();
    this.lastLoopTime = performance.now();
    this.loop(this.lastLoopTime);
  }

  private getInputMode():
    | 'title'
    | 'gameplay'
    | 'ui_modal'
    | 'desktop_os'
    | 'repair_3d'
    | 'phone'
    | 'paused' {
    if (this.screen !== 'playing') return 'title';
    if (this.paused || this.activeModal === 'pause') return 'paused';
    if (this.activeModal === 'repair_workspace') return 'repair_3d';
    if (this.activeModal === 'ticket_desk') return 'desktop_os';
    if (this.activeModal === 'phone' || this.phoneUI.isOpen) return 'phone';
    if (this.activeModal !== null) return 'ui_modal';
    return 'gameplay';
  }

  private suspendGameplayForUi(): void {
    this.input.clearKeys();
    this.fpCam.suspendForUi();
  }

  private startGame(): void {
    if (this.screen === 'playing') return;
    if (this.activeModal !== null) {
      this.closeModal(false, false);
    }
    this.audio.setPaused(false);
    this.audio.unlockAndStartBgm();
    this.audio.play('notify', 0.65);
    this.screen = 'playing';
    this.paused = false;
    this.titleOverlay.classList.add('hidden');
    this.hud.show();
    this.hud.refreshLanguage(this.audio.isMuted(), this.career);
    this.hud.updateDayVibe(
      this.routine.dayNumber,
      i18n.loc(this.routine.archetype.vibeTag),
      this.routine.archetype.id,
    );
    this.hud.updateClock(this.clock, this.tickets.getIncomingCount());
    this.mobileUI.setVisible(true);
    this.input.clearKeys();
    this.fpCam.resumeGameplayControl(true);
    this.hud.updatePointerHint(!this.fpCam.isPointerLocked);
    if (!this.hasStartedShift) {
      this.hasStartedShift = true;
      this.hud.toast(
        i18n.t('newWorkdayToast', {
          day: this.routine.dayNumber,
          archetype: i18n.loc(this.routine.archetype.name),
        }),
        'info',
      );
      this.beginMorningBriefing();
    }
    this.syncHandle();
  }

  private beginMorningBriefing(): void {
    const sc = this.briefing.start();
    if (this.world.npcSystem) {
      this.world.npcSystem.startBriefingGathering(BRIEFING_NPC_SPOTS);
    }
    this.phone.pushMorningBriefingAlert({
      officeTime: this.clock.formattedTime,
      headline: sc.headline,
    });
    this.hud.updateBriefingBanner(
      true,
      this.briefing.formatCountdown(),
      this.briefing.isPlayerInBriefingZone(this.player.position.x, this.player.position.z),
    );
    this.updateObjectiveUI();
  }

  private handleBriefingBannerClick(): void {
    if (this.screen !== 'playing' || !this.briefing.isActive) return;
    if (this.briefing.isPlayerInBriefingZone(this.player.position.x, this.player.position.z)) {
      this.openBriefingModal();
    } else {
      this.audio.play('click', 0.45);
      this.hud.toast(i18n.t('briefMoveHintToast'), 'info');
    }
  }

  private openBriefingModal(): boolean {
    if (this.screen !== 'playing' || !this.briefing.isActive) return false;
    if (this.phoneUI.isOpen) this.phoneUI.setOpen(false);
    this.audio.play('click', 0.55);
    this.suspendGameplayForUi();
    this.hud.updatePointerHint(false);
    this.mobileUI.setVisible(false);
    this.briefing.openDialogue();
    if (this.world.npcSystem) {
      this.world.npcSystem.startTalking('maya', this.player.position.x, this.player.position.z);
      this.activeTalkingNpcId = 'maya';
    }
    this.activeModal = 'briefing';
    this.modalBackdrop.classList.remove('hidden');
    this.renderBriefingPanel();
    this.syncHandle();
    return true;
  }

  private renderBriefingPanel(): void {
    renderMorningBriefingUI(this.modalPanel, this.briefing, this.clock.formattedTime, {
      onAskQuestion: (qId) => {
        this.audio.play('click', 0.5);
        this.briefing.askQuestion(qId);
        this.renderBriefingPanel();
      },
      onAcknowledgeStart: () => {
        this.finishMorningBriefing(true);
      },
      onCloseLater: () => {
        this.closeModal();
      },
    });
  }

  private finishMorningBriefing(attended: boolean): void {
    if (this.world.npcSystem) {
      this.world.npcSystem.endBriefingGathering();
    }
    this.hud.updateBriefingBanner(false, '00:00', false);

    if (attended) {
      const res = this.briefing.completeAttended();
      this.routine.markBriefingCompleted();
      this.relationships.adjustNpcTrust('maya', 4);
      this.relationships.adjustPillar('prioritizationTeamwork', 3);
      this.audio.play('success', 0.8);
      const repRes = this.career.addReputation(res.repReward, 'Attended Morning Briefing');
      this.hud.toast(
        i18n.t('briefAttendedToast', {
          rep: res.repReward,
          dept: i18n.loc(this.briefing.scenario.priorityDept),
        }),
        'success',
      );
      if (repRes.promoted) {
        this.hud.toast(i18n.t('promotedToast', { rank: repRes.newRank }), 'success');
      }
      if (this.activeModal === 'briefing') {
        this.closeModal();
      }
    } else {
      this.routine.markBriefingCompleted();
      this.audio.play('notify', 0.65);
      this.hud.toast(i18n.t('briefMissedToast'), 'info');
    }

    // Officially open the office ticket queue after the briefing concludes
    const firstTicket = this.tickets.openOfficeQueue(this.clock.currentMinute);
    if (firstTicket) {
      this.handleTicketArrived(firstTicket);
    }
    this.hud.updateClock(this.clock, this.tickets.getIncomingCount());
    this.updateObjectiveUI();
    this.syncHandle();
  }

  private tryInteract(): void {
    if (this.screen !== 'playing' || this.activeModal !== null) return;
    const target = this.interaction.currentTarget;
    if (!target) return;
    this.openInteraction(target.kind, target.targetId);
  }

  private openInteraction(kind: string, targetId: string): void {
    if (kind === 'npc' && targetId === 'maya' && this.briefing.isActive) {
      this.openBriefingModal();
      return;
    }

    // Diegetic environmental office props (instant tactile feedback + SFX + toast, no modal interruption)
    if (targetId.startsWith('prop_')) {
      this.handleEnvPropInteraction(targetId);
      return;
    }

    this.audio.play('click', 0.55);
    this.suspendGameplayForUi();
    this.hud.updatePointerHint(false);
    this.mobileUI.setVisible(false);
    this.modalBackdrop.classList.remove('hidden');

    if (kind === 'npc') {
      const agent = this.world.npcSystem.get(targetId);
      if (!agent) return;
      this.world.npcSystem.startTalking(targetId, this.player.position.x, this.player.position.z);
      this.activeTalkingNpcId = targetId;
      this.activeModal = `npc:${targetId}`;
      renderNpcDialogueUI(this.modalPanel, agent.profile, agent.state, this.makeUiCtx());
    } else if (targetId === 'it_workstation') {
      this.openDesktopWorkstation();
    } else if (targetId === 'repair_bench') {
      const activePcTicket = this.tickets.tickets.find(
        (t) => (t.status === 'In Progress' || t.status === 'Incoming') && (t.targetDeviceId === 'finance_pc_02' || t.targetDeviceId === 'marketing_pc_04'),
      );
      this.open3DRepairWorkspace(activePcTicket?.targetDeviceId ?? 'finance_pc_02');
      return;
    } else {
      // If a ticketless urgent incident targets this device, handle it directly on-site!
      if (this.incidents.active && this.incidents.active.targetDeviceId === targetId) {
        this.openIncidentModal(true);
        return;
      }
      const dev = this.devices.get(targetId);
      if (!dev) return;
      this.activeModal = `device:${targetId}`;
      renderDeviceUI(this.modalPanel, dev, this.makeUiCtx());
    }
    this.syncHandle();
  }

  private handleEnvPropInteraction(propId: string): void {
    const loc = (id: string, en: string, ja: string, zh: string) =>
      i18n.loc({ id, en, ja, zh });
    const fac = this.physical.facilities;

    if (propId === 'prop_coffee_maker') {
      if (fac.coffeeBeansPct < 20 || fac.coffeeWaterPct < 20) {
        this.audio.play('snap', 0.55);
        fac.coffeeBeansPct = 100;
        fac.coffeeWaterPct = 100;
        this.career.addReputation(1, 'Refilled pantry coffee machine');
        this.hud.toast(
          loc(
            'Biji kopi & tangki air mesin kopi Pantry diisi ulang (100%)! Staf lain ikut senang (+1 REP).',
            'Refilled Pantry coffee beans & water tank (100%)! Coworkers appreciate it (+1 REP).',
            'パントリーのコーヒー豆と水を補充しました（100%）！（+1 REP）',
            '已补充茶水间咖啡豆和水箱（100%）！同事们很开心（+1 REP）。',
          ),
          'success',
        );
        this.syncHandle();
        return;
      }
      fac.coffeeBeansPct = Math.max(0, fac.coffeeBeansPct - 20);
      fac.coffeeWaterPct = Math.max(0, fac.coffeeWaterPct - 20);
      this.audio.playEnvSfx('coffee_brew');
      this.world.triggerCoffeeBrew();
      this.routine.focusEnergy = Math.min(100, this.routine.focusEnergy + 6);
      this.hud.toast(
        loc(
          `Kopi panas terseduh! (+6 Energi • Biji ${fac.coffeeBeansPct}% / Air ${fac.coffeeWaterPct}%)`,
          `Fresh coffee brewed! (+6 Energy • Beans ${fac.coffeeBeansPct}% / Water ${fac.coffeeWaterPct}%)`,
          `淹れたてのコーヒー！（エネルギー+6・豆 ${fac.coffeeBeansPct}%）`,
          `热咖啡冲泡完成！（精力+6・咖啡豆 ${fac.coffeeBeansPct}%）`,
        ),
        'success',
      );
      this.syncHandle();
      return;
    }

    if (propId === 'prop_water_dispenser') {
      if (fac.dispenserGallonPct < 15) {
        this.audio.play('snap', 0.6);
        fac.dispenserGallonPct = 100;
        this.career.addReputation(1, 'Replaced pantry water gallon');
        this.hud.toast(
          loc(
            'Galon dispenser Pantry diganti penuh (100%)! (+1 REP)',
            'Replaced Pantry water dispenser gallon (100%)! (+1 REP)',
            'ウォーターサーバーのボトルを交換しました（100%）！（+1 REP）',
            '已更换茶水间饮水机水桶（100%）！（+1 REP）',
          ),
          'success',
        );
        this.syncHandle();
        return;
      }
      fac.dispenserGallonPct = Math.max(0, fac.dispenserGallonPct - 15);
      this.audio.playEnvSfx('water_pour');
      this.routine.focusEnergy = Math.min(100, this.routine.focusEnergy + 3);
      this.hud.toast(
        loc(
          `Segelas air dingin dari dispenser (+3 Energi • Sisa galon ${fac.dispenserGallonPct}%).`,
          `Cool glass of water (+3 Energy • Gallon ${fac.dispenserGallonPct}% left).`,
          `冷たい水でリフレッシュ（エネルギー+3・残量 ${fac.dispenserGallonPct}%）。`,
          `接了一杯凉白开（精力+3・剩余水量 ${fac.dispenserGallonPct}%）。`,
        ),
        'info',
      );
      this.syncHandle();
      return;
    }

    if (propId.startsWith('prop_lamp_')) {
      this.audio.playEnvSfx('lamp_switch');
      const isOn = this.world.toggleDeskLamp(propId);
      this.hud.toast(
        isOn
          ? loc('Lampu meja dinyalakan.', 'Desk lamp switched ON.', 'デスクランプを点灯しました。', '台灯已开启。')
          : loc('Lampu meja dimatikan.', 'Desk lamp switched OFF.', 'デスクランプを消灯しました。', '台灯已关闭。'),
        'info',
      );
      return;
    }

    if (propId.startsWith('prop_chair_')) {
      this.audio.playEnvSfx('chair_slide');
      const pulled = this.world.toggleChair(propId);
      this.hud.toast(
        pulled
          ? loc('Kursi ditarik keluar.', 'Chair pulled out.', '椅子を引きました。', '椅子已拉出。')
          : loc('Kursi dirapikan kembali ke meja.', 'Chair tucked neatly back in.', '椅子を机に戻しました。', '椅子已整齐推回。'),
        'info',
      );
      return;
    }

    if (propId === 'prop_it_desk_drawer') {
      this.audio.playEnvSfx('drawer_slide');
      const isOpen = this.world.toggleDrawer(propId);
      this.hud.toast(
        isOpen
          ? loc(
              'Laci Meja IT dibuka: Pasta termal cadangan, ikat kabel (cable ties), flashdisk installer WinPE, & sticky note daftar IP router (10.10.0.1).',
              'IT Drawer opened: Spare thermal paste, zip ties, WinPE recovery USB, & sticky note with gateway IP (10.10.0.1).',
              'IT引き出し開放：予備グリス、結束バンド、WinPE回復USB、ゲートウェイIPメモ（10.10.0.1）。',
              'IT 抽屉已打开：备用导热硅脂、扎带、WinPE 维护 U 盘，以及写着网关 IP (10.10.0.1) 的便利贴。',
            )
          : loc('Laci Meja IT ditutup.', 'IT desk drawer closed.', 'IT机の引き出しを閉じました。', 'IT 办公桌抽屉已关闭。'),
        'info',
      );
      return;
    }

    if (propId === 'prop_sup_desk_drawer') {
      this.audio.playEnvSfx('drawer_slide');
      const isOpen = this.world.toggleDrawer(propId);
      this.hud.toast(
        isOpen
          ? loc(
              'Laci Meja Supervisor dibuka: Rubrik evaluasi SLA bulanan, form pengajuan promosi, & catatan jadwal audit divisi.',
              'Supervisor Drawer opened: Monthly SLA evaluation rubric, promotion review forms, & department audit schedule.',
              '上司デスク引き出し開放：月次SLA評価表、昇進審査書類、部署監査スケジュール。',
              '主管抽屉已打开：月度 SLA 评估表、晋升审批单与部门审计排期表。',
            )
          : loc('Laci Meja Supervisor ditutup.', 'Supervisor desk drawer closed.', '上司デスクの引き出しを閉じました。', '主管办公桌抽屉已关闭。'),
        'info',
      );
      return;
    }

    if (propId === 'prop_finance_cabinet') {
      this.audio.playEnvSfx('drawer_slide');
      const isOpen = this.world.toggleDrawer(propId);
      fac.financeCabinetChecked = true;
      this.hud.toast(
        isOpen
          ? loc(
              'Laci Arsip Finance dibuka: Map faktur pajak Q4, slip payroll, dan dokumen audit tersusun rapi.',
              'Finance Cabinet opened: Q4 tax invoices, payroll folders, and audit binders neatly filed.',
              '経理キャビネット開放：Q4請求書、給与明細、監査ファイルが整理されています。',
              '财务文件柜已打开：第四季度税务发票、薪资单和审计文件夹整齐排列。',
            )
          : loc('Laci Arsip Finance ditutup.', 'Finance filing cabinet closed.', '経理キャビネットを閉じました。', '财务文件柜已关闭。'),
        'info',
      );
      return;
    }

    if (propId === 'prop_hrd_archive') {
      this.audio.playEnvSfx('drawer_slide');
      fac.hrdArchiveChecked = true;
      this.hud.toast(
        loc(
          'Rak Arsip HRD: Berkas kontrak karyawan baru, absensi, dan evaluasi performa tahunan.',
          'HRD Archive: New-hire onboarding packets, attendance logs, and annual reviews.',
          '人事アーカイブ：新入社員の契約書、勤怠記録、年次評価ファイル。',
          '人事档案架：新员工入职资料、考勤记录和年度绩效档案。',
        ),
        'info',
      );
      return;
    }

    if (propId === 'prop_it_whiteboard') {
      this.audio.playEnvSfx('board_tap');
      this.hud.toast(
        loc(
          'Catatan T568B: Putih-Oranye, Oranye, Putih-Hijau, Biru, Putih-Biru, Hijau, Putih-Cokelat, Cokelat. K3: Eskalasi listrik/freon ke Facility!',
          'T568B Pinout: W-O, O, W-G, B, W-B, G, W-Br, Br. Safety: Escalate high-voltage/refrigerant to Facility!',
          'T568B配列：白橙・橙・白緑・青・白青・緑・白茶・茶。高電圧・冷媒は施設管理へエスカレーション！',
          'T568B 线序：白橙、橙、白绿、蓝、白蓝、绿、白棕、棕。安全提示：高压电/制冷剂需上报物业！',
        ),
        'info',
      );
      return;
    }

    if (propId === 'prop_mkt_board') {
      this.audio.playEnvSfx('board_tap');
      this.hud.toast(
        loc(
          'Papan Marketing: Kampanye Nusantara Fest Q4 — palet warna brand, jadwal rilis banner, & target aset NAS.',
          'Marketing Board: Nusantara Fest Q4 campaign — brand color swatches, banner deadlines & NAS asset checklist.',
          'マーケボード：Q4キャンペーンのカラーパレット、バナー納期、NAS素材リスト。',
          '市场部展板：第四季度活动主视觉色卡、横幅排期及 NAS 素材清单。',
        ),
        'info',
      );
      return;
    }

    if (propId === 'prop_meeting_easel') {
      this.audio.playEnvSfx('board_tap');
      this.hud.toast(
        loc(
          'Agenda Rapat: 1) Audit Wi-Fi lantai 4, 2) Upgrade NAS Marketing, 3) Target SLA > 95%, 4) Cek suhu Ruang Server.',
          'Meeting Agenda: 1) Floor-4 Wi-Fi audit, 2) Marketing NAS upgrade, 3) SLA target > 95%, 4) Server Room temp check.',
          '会議アジェンダ：1) Wi-Fi監査 2) NAS増設 3) SLA 95%以上 4) サーバールーム温度確認。',
          '会议议程：1) Wi-Fi 巡检 2) 市场部 NAS 扩容 3) SLA 目标 > 95% 4) 机房温控检查。',
        ),
        'info',
      );
      return;
    }

    if (propId === 'prop_corridor_board') {
      this.audio.playEnvSfx('board_tap');
      this.hud.toast(
        loc(
          'Pengumuman Kantor: Jam kerja 08:00–17:00 • Semua permintaan IT wajib melalui tiket ServiceDesk Pro.',
          'Office Notice: Hours 08:00–17:00 • All IT requests must be logged via ServiceDesk Pro.',
          '社内掲示板：勤務時間 08:00–17:00 • IT依頼は必ずServiceDesk Proから申請してください。',
          '公司公告：工作时间 08:00–17:00 • 所有 IT 报修请通过 ServiceDesk Pro 提交工单。',
        ),
        'info',
      );
      return;
    }

    if (propId === 'prop_copier_02') {
      if (fac.copier02PaperPct < 30) {
        this.audio.play('snap', 0.55);
        fac.copier02PaperPct = 100;
        this.hud.toast(
          loc('Kertas A4 pada COPY-02 diisi ulang (100%)!', 'Refilled A4 paper tray on COPY-02 (100%)!', 'COPY-02のA4用紙を補充しました（100%）！', '已为 COPY-02 补充 A4 纸张（100%）！'),
          'success',
        );
        return;
      }
      fac.copier02PaperPct = Math.max(10, fac.copier02PaperPct - 15);
      this.audio.playEnvSfx('copier_check');
      this.hud.toast(
        loc(
          `COPY-02 (Cadangan): Uji cetak OK • Kertas A4: ${fac.copier02PaperPct}% • Toner: ${fac.copier02TonerPct}% • Siap pakai.`,
          `COPY-02 (Backup): Test print OK • A4 Paper: ${fac.copier02PaperPct}% • Toner: ${fac.copier02TonerPct}% • Ready.`,
          `COPY-02（予備機）：テスト印刷OK • A4用紙 ${fac.copier02PaperPct}% • トナー ${fac.copier02TonerPct}%。`,
          `COPY-02（备用机）：测试页正常 • A4 纸张 ${fac.copier02PaperPct}% • 碳粉 ${fac.copier02TonerPct}%。`,
        ),
        'info',
      );
      return;
    }

    if (propId === 'prop_srv_sensor') {
      this.audio.playEnvSfx('sensor_beep');
      const hot = this.disaster.state.active;
      const temp = hot ? `${Math.round(this.disaster.state.rackTempC)}°C (OVERHEAT!)` : '19.4°C (NORMAL)';
      this.hud.toast(
        loc(
          `Sensor Ruang Server: Suhu ${temp} • Kelembapan 44% RH • Aliran CRAC-01 ${hot ? 'TERGANGGU' : 'Stabil'}.`,
          `Server Room Sensor: Temp ${temp} • Humidity 44% RH • CRAC-01 Airflow ${hot ? 'FAULT' : 'Nominal'}.`,
          `サーバールームセンサー：温度 ${temp} • 湿度 44% RH • CRAC-01 ${hot ? '異常' : '正常'}。`,
          `机房温湿度传感器：温度 ${temp} • 湿度 44% RH • 精密空调 ${hot ? '告警' : '正常'}。`,
        ),
        hot ? 'warn' : 'info',
      );
    }
  }

  private open3DRepairWorkspace(deviceId: string): void {
    const dev = this.devices.get(deviceId) ?? this.devices.get('finance_pc_02');
    if (!dev || !this.world.repairBench3D) return;
    if (this.activeModal === 'ticket_desk') {
      this.desktopOS.unmount();
      this.modalBackdrop.classList.remove('desktop-mode');
    }
    this.audio.play('snap', 0.55);
    this.suspendGameplayForUi();
    this.hud.hide();
    this.hud.updatePointerHint(false);
    this.mobileUI.setVisible(false);
    this.repairWorkspaceDeviceId = dev.id;
    this.activeModal = 'repair_workspace';
    this.modalBackdrop.classList.remove('hidden');
    this.modalBackdrop.classList.add('repair-workspace-mode');
    this.modalPanel.className = 'repair-workspace-panel';
    const hasGpu = dev.id === 'marketing_pc_04' || Boolean(dev.data.hasGpu);
    this.world.repairBench3D.enter(this.fpCam.camera, dev.data, hasGpu);
    this.renderRepairWorkspacePanel();
    this.syncHandle();
  }

  private renderRepairWorkspacePanel(): void {
    if (this.activeModal !== 'repair_workspace' || !this.repairWorkspaceDeviceId) return;
    const dev = this.devices.get(this.repairWorkspaceDeviceId);
    if (!dev) return;
    renderRepairWorkspaceOverlay(this.modalPanel, {
      bench: this.world.repairBench3D,
      device: dev,
      devices: this.devices,
      tickets: this.tickets,
      inventory: this.inventory,
      career: this.career,
      difficulty: this.difficulty,
      hints: this.hints,
      clock: this.clock,
      audio: this.audio,
      toast: (msg, variant) => this.hud.toast(msg, variant),
      onExit: () => this.closeModal(),
      onOpenProcurement: (partId?: string) => {
        setInventoryInitialProcurementPart(partId);
        this.closeModal();
        this.openDesktopWorkstation('inventory');
      },
      onStateChanged: () => {
        this.hud.updateClock(this.clock, this.tickets.getIncomingCount());
        this.updateObjectiveUI();
        this.syncHandle();
      },
    });
  }

  private openDesktopWorkstation(initialApp?: DesktopAppId): void {
    if (this.phoneUI.isOpen) this.phoneUI.setOpen(false);
    this.suspendGameplayForUi();
    this.hud.updatePointerHint(false);
    this.mobileUI.setVisible(false);
    this.activeModal = 'ticket_desk';
    this.modalBackdrop.classList.remove('hidden');
    this.modalBackdrop.classList.add('desktop-mode');
    this.desktopOS.mount(this.modalPanel, initialApp);
    this.syncHandle();
  }

  private makeTicketActions() {
    return {
      onAccept: (id: string) => {
        const otherIncoming = this.tickets.tickets.filter((t) => t.status === 'Incoming');
        const res = this.tickets.acceptTicket(id, this.clock.formattedTime);
        if (res.ok) {
          this.audio.play('notify', 0.7);
          this.hud.toast(res.message, 'info');
          const accepted = this.tickets.getById(id);
          if (accepted) {
            const prioRes = this.relationships.recordTicketAccepted(
              accepted,
              otherIncoming,
              this.clock.formattedTime,
            );
            if (prioRes.priorityBonusRep > 0) {
              const repRes = this.career.addReputation(
                prioRes.priorityBonusRep,
                `Smart ticket prioritization (${accepted.id})`,
              );
              if (prioRes.message) {
                this.hud.toast(`${i18n.loc(prioRes.message)} (+${prioRes.priorityBonusRep} REP)`, 'success');
              }
              if (repRes.promoted) {
                this.hud.toast(i18n.t('promotedToast', { rank: repRes.newRank }), 'success');
              }
            }
          }
        } else {
          this.audio.play('error', 0.5);
          this.hud.toast(res.message, 'warn');
        }
        this.hud.updateClock(this.clock, this.tickets.getIncomingCount());
        this.updateObjectiveUI();
      },
      onSubmitReport: (id: string, optionId: string) => {
        const targetTicket = this.tickets.getById(id);
        const res = this.tickets.submitResolutionReport(id, optionId, this.clock.formattedTime);
        if (!res.ok) {
          this.audio.play('error', 0.65);
          this.career.recordMistake(false);
          this.career.addReputation(-2, 'Wrong resolution report');
          if (targetTicket) {
            this.relationships.recordResolutionReport(targetTicket, false, this.clock.formattedTime);
          }
          this.hud.toast(i18n.t('tdReportWrong'), 'error');
          return false;
        }
        const t = this.tickets.getById(id);
        if (t) {
          this.relationships.recordResolutionReport(t, true, this.clock.formattedTime);
        }
        this.audio.play('success', 0.75);
        this.hud.toast(i18n.t('devReportSubmittedOk', { name: t?.reporterName ?? '' }), 'success');
        this.updateObjectiveUI();
        return true;
      },
      onCloseTicket: (id: string) => {
        const closedTicket = this.tickets.getById(id);
        const res = this.tickets.closeTicket(id, this.clock.currentMinute, this.clock.formattedTime);
        if (!res.ok) {
          this.audio.play('error', 0.6);
          this.hud.toast(res.message, 'warn');
          return;
        }
        this.audio.play('success', 0.8);
        if (closedTicket) {
          this.devices.recordHistory(
            closedTicket.targetDeviceId,
            this.routine.dayNumber,
            this.clock.formattedTime,
            `${closedTicket.id}: ${i18n.loc(closedTicket.title)}`,
            res.escalatedSafely ? 'escalated' : 'fixed',
          );
          this.relationships.recordTicketClosed(
            closedTicket,
            res.onTime,
            res.escalatedSafely,
            res.repReward,
            this.clock.formattedTime,
          );
        }
        const closeStat = this.career.recordTicketClosed(
          res.escalatedSafely,
          (closedTicket?.mistakesOnTicket ?? 0) === 0,
        );
        if (closeStat.warningCleared) {
          this.hud.toast(
            i18n.lang === 'id'
              ? 'Catatan evaluasi membaik: 1 surat peringatan (SP) dicabut oleh Maya.'
              : 'Standing improved: 1 formal warning cleared by Maya after clean tickets.',
            'success',
          );
        }
        const focusBonus = closedTicket && this.briefing.matchesPriorityTicket(closedTicket) ? 4 : 0;
        const otRes = closedTicket
          ? this.overtimeCrisis.recordTicketResolved(closedTicket)
          : null;
        const totalExtraRep =
          focusBonus + (otRes?.isCrisisTicket ? otRes.bonusRep + otRes.clearBonusRep : 0);
        const repRes = this.career.addReputation(res.repReward + totalExtraRep, res.message);
        this.hud.toast(res.message, 'success');
        if (focusBonus > 0) {
          this.hud.toast(i18n.t('briefPriorityBonusToast'), 'success');
        }
        if (otRes?.isCrisisTicket) {
          if (otRes.allCleared) {
            const payFmt = OvertimeCrisisSystem.formatIdr(otRes.summary.overtimeBonusPayIdr);
            this.phone.pushOvertimeCrisisSummary({
              officeTime: this.clock.formattedTime,
              completed: true,
              resolved: otRes.summary.resolved,
              total: otRes.summary.total,
              unresolved: 0,
              mistakes: otRes.summary.mistakes,
              repDelta: otRes.summary.repEarned,
              payBonusFormatted: payFmt,
            });
            this.hud.toast(
              i18n.t('overtimeAllClearedToast', {
                resolved: otRes.summary.resolved,
                total: otRes.summary.total,
                mistakes: otRes.summary.mistakes,
                rep: otRes.summary.repEarned,
                pay: payFmt,
              }),
              'success',
            );
          } else {
            this.hud.toast(
              i18n.t('overtimeTicketResolvedToast', {
                resolved: otRes.summary.resolved,
                total: otRes.summary.total,
                rep: otRes.bonusRep,
                pay: OvertimeCrisisSystem.formatIdr(otRes.payBonusIdr),
              }),
              'success',
            );
          }
          this.refreshOvertimeBanner();
        }
        if (repRes.promoted) {
          this.hud.toast(i18n.t('promotedToast', { rank: repRes.newRank }), 'success');
        }
        if (this.tickets.allClosed()) {
          this.hud.toast(i18n.t('allClosedToast'), 'success');
        }
        this.hud.updateClock(this.clock, this.tickets.getIncomingCount());
        this.updateObjectiveUI();
        if (closedTicket) {
          const mistakes = this.mistakeLedger.getForTask(closedTicket.id);
          const dev = this.devices.get(closedTicket.targetDeviceId);
          const review = buildTicketReview(
            closedTicket,
            dev,
            res.escalatedSafely ? 'escalated' : 'success',
            this.clock.formattedTime,
            mistakes,
          );
          this.mistakeLedger.clearTask(closedTicket.id);
          this.learningHistory.add(review);
          this.desktopState.pushNotification(
            'learning_history',
            i18n.lang === 'id' ? `Arsip Tiket ${closedTicket.id}` : `Ticket ${closedTicket.id} Archived`,
            i18n.lang === 'id'
              ? 'Log penyelesaian tersimpan di Arsip Log Kerja.'
              : 'Resolution log saved to Work Log Archive.',
            this.clock.formattedTime,
            'info',
          );
        }
      },
    };
  }

  private openIncidentModal(playerAtDevice: boolean): void {
    if (this.screen !== 'playing') return;
    if (this.phoneUI.isOpen) this.phoneUI.setOpen(false);
    this.audio.play('click', 0.5);
    this.suspendGameplayForUi();
    this.hud.updatePointerHint(false);
    this.mobileUI.setVisible(false);
    this.activeModal = 'incident';
    this.modalBackdrop.classList.remove('hidden');

    const renderPanel = () => {
      renderIncidentTriageUI(this.modalPanel, this.incidents, playerAtDevice, {
        onAssessImpact: () => {
          this.audio.play('click', 0.55);
          this.incidents.assessImpact();
          renderPanel();
        },
        onDirectStep: () => {
          const activeInc = this.incidents.active;
          const res = this.incidents.performNextStep();
          if (!res.ok) return;
          if (res.completed) {
            this.audio.play('success', 0.8);
            this.relationships.recordIncidentOutcome(
              'direct_resolved',
              res.repReward,
              this.clock.formattedTime,
            );
            const repRes = this.career.addReputation(res.repReward, 'Resolved urgent ticketless incident');
            this.hud.toast(
              i18n.lang === 'id'
                ? `Insiden darurat teratasi langsung di lokasi! +${res.repReward} Reputasi!`
                : `Urgent incident resolved directly on-site! +${res.repReward} Reputation!`,
              'success',
            );
            if (repRes.promoted) {
              this.hud.toast(i18n.t('promotedToast', { rank: repRes.newRank }), 'success');
            }
            this.hud.updateIncidentBanner(false, '', '', '00:00');
            this.updateObjectiveUI();
            this.syncHandle();
            if (activeInc) {
              const rev = buildUrgentIncidentReview(activeInc, 'success', this.clock.formattedTime);
              this.learningHistory.add(rev);
            }
            this.closeModal();
          } else {
            this.audio.play('snap', 0.65);
            renderPanel();
          }
        },
        onAskSenior: () => {
          const activeInc = this.incidents.active;
          const res = this.incidents.askSeniorHelp();
          if (!res.ok) return;
          this.audio.play('success', 0.72);
          this.relationships.recordIncidentOutcome(
            'senior_assisted',
            res.repReward,
            this.clock.formattedTime,
          );
          const repRes = this.career.addReputation(res.repReward, 'Resolved urgent incident with Senior Tech');
          this.hud.toast(
            i18n.lang === 'id'
              ? `Mas Arif turun membantu menstabilkan insiden darurat! +${res.repReward} Reputasi.`
              : `Mas Arif stepped in to stabilize the urgent incident! +${res.repReward} Reputation.`,
            'success',
          );
          if (repRes.promoted) {
            this.hud.toast(i18n.t('promotedToast', { rank: repRes.newRank }), 'success');
          }
          this.hud.updateIncidentBanner(false, '', '', '00:00');
          this.updateObjectiveUI();
          this.syncHandle();
          if (activeInc) {
            const rev = buildUrgentIncidentReview(activeInc, 'escalated', this.clock.formattedTime);
            this.learningHistory.add(rev);
          }
          this.closeModal();
        },
        onEscalateL2: () => {
          const activeInc = this.incidents.active;
          const res = this.incidents.escalateToL2();
          if (!res.ok) return;
          this.audio.play('notify', 0.7);
          this.relationships.recordIncidentOutcome(
            'escalated_l2',
            res.repReward,
            this.clock.formattedTime,
          );
          const repRes = this.career.addReputation(res.repReward, 'Escalated urgent incident to L2');
          this.hud.toast(
            i18n.lang === 'id'
              ? `Insiden darurat dieskalasi cepat ke Tim Infrastruktur L2! +${res.repReward} Reputasi.`
              : `Urgent incident escalated cleanly to L2 Infrastructure! +${res.repReward} Reputation.`,
            'info',
          );
          if (repRes.promoted) {
            this.hud.toast(i18n.t('promotedToast', { rank: repRes.newRank }), 'success');
          }
          this.hud.updateIncidentBanner(false, '', '', '00:00');
          this.updateObjectiveUI();
          this.syncHandle();
          if (activeInc) {
            const rev = buildUrgentIncidentReview(activeInc, 'escalated', this.clock.formattedTime);
            this.learningHistory.add(rev);
          }
          this.closeModal();
        },
        onClose: () => this.closeModal(),
      });
    };
    renderPanel();
    this.syncHandle();
  }

  private openCareerModal(): void {
    if (this.screen !== 'playing') return;
    if (this.phoneUI.isOpen) this.phoneUI.setOpen(false);
    this.audio.play('click', 0.5);
    this.suspendGameplayForUi();
    this.hud.updatePointerHint(false);
    this.mobileUI.setVisible(false);
    this.activeModal = 'career';
    this.modalBackdrop.classList.remove('hidden');
    renderCareerUI(
      this.modalPanel,
      this.career,
      this.tickets,
      this.relationships,
      () => this.closeModal(),
      () => this.startNextWorkday(),
      (track) => {
        this.audio.play('click', 0.5);
        const res = this.career.selectTrack(track);
        const tm = CAREER_TRACKS[track];
        this.hud.toast(
          i18n.lang === 'id'
            ? `Jalur spesialisasi aktif: ${i18n.loc(tm.name)}`
            : `Active specialization track: ${i18n.loc(tm.name)}`,
          'info',
        );
        if (res.promoted) {
          this.hud.toast(i18n.t('promotedToast', { rank: res.newRank }), 'success');
        }
        this.syncHandle();
      },
      () => {
        this.audio.play('click', 0.45);
        this.openDesktopWorkstation('learning_history');
      },
      this.learningHistory.records.length,
    );
    this.syncHandle();
  }

  private startNextWorkday(): void {
    if (this.activeModal !== null) {
      this.closeModal();
    }
    const endingDay = this.routine.dayNumber;
    const unresolvedTickets = this.tickets.tickets.filter(
      (t) => t.unlocked && t.status !== 'Closed',
    );
    const unresolvedSample =
      unresolvedTickets.length > 0
        ? {
            id: unresolvedTickets[0].id,
            reporterName: unresolvedTickets[0].reporterName,
            deptEn: unresolvedTickets[0].department.en,
          }
        : null;

    // Persist cross-shift consequences for unresolved tickets (world memory, never sterile reset)
    for (const ut of unresolvedTickets) {
      this.devices.recordHistory(
        ut.targetDeviceId,
        endingDay,
        this.clock.formattedTime,
        `${ut.id} (${i18n.loc(ut.title)}) — ${i18n.lang === 'id' ? 'belum tuntas saat akhir shift' : 'unresolved at shift end'}`,
        'unresolved',
      );
      this.relationships.adjustDeptTrust(ut.department, -3);
      this.relationships.recordNpcMemory(
        ut.reporterId,
        `Day ${endingDay}`,
        i18n.lang === 'id'
          ? `Tiket ${ut.id} kemarin belum sempat tuntas saat jam pulang.`
          : `Ticket ${ut.id} was still unfinished at end of shift yesterday.`,
      );
    }

    const physCarry = this.physical.prepareNextWorkday(this.devices);
    for (const devId of physCarry.unresolvedDeviceIds) {
      this.devices.recordHistory(
        devId,
        endingDay,
        this.clock.formattedTime,
        i18n.lang === 'id'
          ? 'Gangguan kabel/fisik dibenahi tim malam'
          : 'Physical cable/power fault restored by night crew',
        'fault',
      );
    }

    const nextDay = endingDay + 1;
    this.routine.startDay(nextDay);
    this.relationships.resetShiftGuards();
    this.emergentNotifiedKeys.clear();
    this.afternoonWeatherShifted = false;
    this.quietDaySurged = false;
    this.clock.reset(8, 0);
    this.lastPhase = this.clock.phase;
    this.devices.reset();
    this.infra.reset();
    const invRollover = this.inventory.onNewWorkday();
    this.comms.reset();
    this.comms.seedNextDayCarryover(
      nextDay,
      unresolvedTickets.length,
      unresolvedSample,
      this.career.state.reputation,
    );
    this.cascade.reset();
    this.phone.reset();
    this.briefing.reset();
    this.overtimeCrisis.reset();
    this.desktopState.reset();
    this.applyArchetypeToSystems();
    // Organic next-day Jakarta weather variety (sunny, overcast, or light morning rain)
    const nextWeather: import('./world').OfficeWeather =
      nextDay % 3 === 0 ? 'rain' : nextDay % 2 === 0 ? 'overcast' : 'sunny';
    this.world.setWeather(nextWeather);
    this.playingElapsed = 0;
    this.hud.updateDisasterBanner(false, 21, '00:00');
    this.hud.updateIncidentBanner(false, '', '', '00:00');
    this.hud.updateOvertimeBanner(false, 0, 0, 0, '17:45', false);
    this.phoneUI.clearToasts();
    this.phoneUI.setClockTime(this.clock.formattedTime);
    this.career.state.hasTestedCable = false;
    this.career.state.testedCableStandard = null;
    this.player.teleport(-11.5, -5.2, this.fpCam, 0);
    this.world.npcSystem?.setLunchBreakMode(false);
    this.hud.toast(
      i18n.t('newWorkdayToast', {
        day: this.routine.dayNumber,
        archetype: i18n.loc(this.routine.archetype.name),
      }),
      'info',
    );
    if (invRollover.deliveredOvernight > 0) {
      const arrivalMsg =
        i18n.lang === 'id'
          ? `${invRollover.deliveredOvernight} pesanan pengadaan kemarin sudah TIBA di resepsionis! Terima di Inventaris.`
          : `${invRollover.deliveredOvernight} overnight procurement order(s) have ARRIVED at reception! Receive in Inventory.`;
      this.hud.toast(arrivalMsg, 'success');
      this.desktopState.pushNotification('inventory', 'Procurement', arrivalMsg, this.clock.formattedTime, 'success');
    }
    this.hud.updateClock(this.clock, this.tickets.getIncomingCount());
    this.beginMorningBriefing();
    const carriedNew = this.projects.onNewWorkday(
      this.routine.dayNumber,
      this.clock.currentMinute,
      this.career.state.projectsCompleted,
    );
    if (carriedNew) {
      this.notifyNewProjectAvailable(carriedNew);
    }
    this.refreshProjectHud();
    this.updateObjectiveUI();
    this.saveWorldState();
    this.syncHandle();
  }

  private startFreshCareer(): void {
    if (this.activeModal !== null) {
      this.closeModal(true);
    }
    this.career.resetCareer();
    this.relationships.resetAll();
    this.inventory.reset();
    this.infra.reset();
    this.projects.resetAll();
    this.devices.reset();
    this.physical.reset();
    this.routine.resetAll();
    this.emergentNotifiedKeys.clear();
    this.afternoonWeatherShifted = false;
    this.quietDaySurged = false;
    this.clock.reset(8, 0);
    this.lastPhase = this.clock.phase;
    this.comms.reset();
    this.cascade.reset();
    this.phone.reset();
    this.briefing.reset();
    this.overtimeCrisis.reset();
    this.desktopState.reset();
    this.applyArchetypeToSystems();
    this.world.setWeather('sunny');
    this.playingElapsed = 0;
    this.paused = false;
    this.audio.setPaused(false);
    this.hud.updateCareer(this.career);
    this.hud.updateDisasterBanner(false, 21, '00:00');
    this.hud.updateIncidentBanner(false, '', '', '00:00');
    this.hud.updateOvertimeBanner(false, 0, 0, 0, '17:45', false);
    this.phoneUI.clearToasts();
    this.phoneUI.setClockTime(this.clock.formattedTime);
    this.player.teleport(-11.5, -5.2, this.fpCam, 0);
    this.world.npcSystem?.setLunchBreakMode(false);
    void deleteState('it_world_state_v1');
    this.hud.toast(
      i18n.t('newWorkdayToast', {
        day: this.routine.dayNumber,
        archetype: i18n.loc(this.routine.archetype.name),
      }),
      'info',
    );
    this.hud.updateClock(this.clock, this.tickets.getIncomingCount());
    this.beginMorningBriefing();
    this.refreshProjectHud();
    this.updateObjectiveUI();
    this.syncHandle();
  }

  private togglePhoneDrawer(fromUserGesture = true): void {
    if (this.screen !== 'playing') return;
    if (this.activeModal === 'phone') {
      this.closePhoneDrawer(fromUserGesture);
      return;
    }
    if (this.activeModal !== null) {
      this.closeModal(false, false);
    }
    this.openPhoneDrawer();
  }

  private openPhoneDrawer(): void {
    if (this.screen !== 'playing') return;
    this.audio.play('click', 0.45);
    this.suspendGameplayForUi();
    this.hud.updatePointerHint(false);
    this.mobileUI.setVisible(false);
    this.activeModal = 'phone';
    this.phoneUI.setClockTime(this.clock.formattedTime);
    this.phoneUI.setOpen(true);
    this.syncHandle();
  }

  private closePhoneDrawer(fromUserGesture = true): void {
    if (this.activeModal !== 'phone' && !this.phoneUI.isOpen) return;
    this.phoneUI.setOpen(false);
    if (this.activeModal === 'phone') {
      this.activeModal = null;
      this.input.clearKeys();
      this.mobileUI.setVisible(true);
      this.fpCam.resumeGameplayControl(fromUserGesture);
      this.hud.updatePointerHint(!this.fpCam.isPointerLocked);
      this.updateObjectiveUI();
    }
    this.syncHandle();
  }

  private getPerfStats(): PerfStats {
    const m = this.world.getRenderMetrics();
    const eff = this.graphics.getEffectiveConfig();
    return {
      fps: this.graphics.currentFps,
      avgFrameMs: this.graphics.avgFrameMs,
      drawCalls: m.drawCalls,
      triangles: m.triangles,
      geometries: m.geometries,
      textures: m.textures,
      pixelRatio: eff.pixelRatio,
      adaptiveTierOffset: this.graphics.adaptiveTierOffset,
      visibleNpcs: this.world.npcSystem ? this.world.npcSystem.visibleNpcCount : 0,
      totalNpcs: this.world.npcSystem ? this.world.npcSystem.agents.size : 0,
      preset: this.graphics.settings.preset,
    };
  }

  private renderGraphicsPanel(): void {
    renderGraphicsSettingsUI(this.modalPanel, this.graphics, {
      onClose: () => {
        if (this.modalReturnToPause) {
          this.modalReturnToPause = false;
          this.openPauseModal();
        } else {
          this.closeModal();
        }
      },
      onAudioClick: () => this.audio.play('click', 0.45),
      getPerfStats: () => this.getPerfStats(),
    });
  }

  private openGraphicsModal(returnToPause = false): void {
    if (this.phoneUI.isOpen) this.phoneUI.setOpen(false);
    this.audio.play('click', 0.5);
    this.suspendGameplayForUi();
    this.hud.updatePointerHint(false);
    this.mobileUI.setVisible(false);
    this.modalReturnToPause = returnToPause;
    this.activeModal = 'graphics';
    this.modalBackdrop.classList.remove('hidden');
    this.renderGraphicsPanel();
    this.syncHandle();
  }

  private renderPausePanel(): void {
    const compStage = resolveCompetenceStage(
      this.career.state.ticketsClosed,
      this.career.state.rankIndex,
      this.career.state.cyberIncidentsResolved,
    );
    renderPauseMenuUI(this.modalPanel, {
      audio: this.audio,
      graphics: this.graphics,
      dayNumber: this.routine.dayNumber,
      officeTime: this.clock.formattedTime,
      rankTitle: this.career.currentRankTitle,
      competenceLabel: getCompetenceStageLabel(compStage),
      onResume: () => this.closeModal(),
      onOpenGraphics: () => this.openGraphicsModal(true),
      onOpenTutorial: () => this.openTutorialModal(true),
      onOpenCredits: () => this.openCreditsModal(true),
      onOpenTrainingLab: () => this.openTrainingLabModal(true),
      onReturnToTitle: () => this.returnToTitle(),
      onLanguageChanged: (lang) => {
        i18n.setLang(lang);
        this.updateObjectiveUI();
        this.refreshProjectHud();
        this.syncHandle();
      },
      onAudioChanged: () => {
        this.hud.refreshLanguage(this.audio.isMuted(), this.career);
      },
    });
  }

  private renderTrainingLabPanel(): void {
    this.trainingLab.render(this.modalPanel, {
      standaloneModal: true,
      onAudioClick: () => this.audio.play('click', 0.4),
      onAudioSuccess: () => this.audio.play('success', 0.72),
      onAudioError: () => this.audio.play('error', 0.55),
      onClose: () => {
        if (this.modalReturnToPause) {
          this.modalReturnToPause = false;
          this.openPauseModal();
        } else {
          this.closeModal();
        }
      },
    });
  }

  private openTrainingLabModal(returnToPause = false): void {
    if (this.phoneUI.isOpen) this.phoneUI.setOpen(false);
    this.audio.play('click', 0.5);
    this.suspendGameplayForUi();
    this.hud.updatePointerHint(false);
    this.mobileUI.setVisible(false);
    this.modalReturnToPause = returnToPause;
    this.activeModal = 'training_lab';
    this.modalBackdrop.classList.remove('hidden');
    this.renderTrainingLabPanel();
    this.syncHandle();
  }

  private openPostTaskReviewModal(record: TaskReviewRecord): void {
    if (this.activeModal === 'ticket_desk') {
      this.desktopOS.unmount();
      this.modalBackdrop.classList.remove('desktop-mode');
    }
    if (this.phoneUI.isOpen) this.phoneUI.setOpen(false);
    this.suspendGameplayForUi();
    this.hud.updatePointerHint(false);
    this.mobileUI.setVisible(false);
    this.activeModal = 'post_task_review';
    this.modalBackdrop.classList.remove('hidden');
    renderPostTaskReviewModal(this.modalPanel, record, {
      onAudioClick: () => this.audio.play('click', 0.45),
      onClose: () => this.closeModal(),
      onOpenHistory: () => {
        this.openDesktopWorkstation('learning_history');
      },
    });
    this.syncHandle();
  }

  private openTerminationModal(lastReason: string): void {
    if (this.activeModal === 'ticket_desk') {
      this.desktopOS.unmount();
      this.modalBackdrop.classList.remove('desktop-mode');
    }
    if (this.phoneUI.isOpen) this.phoneUI.setOpen(false);
    this.audio.play('error', 0.75);
    this.suspendGameplayForUi();
    this.hud.updatePointerHint(false);
    this.mobileUI.setVisible(false);
    this.paused = true;
    this.activeModal = 'termination';
    this.modalBackdrop.classList.remove('hidden');

    const isId = i18n.lang === 'id';
    this.modalPanel.className = 'modal-panel';
    this.modalPanel.innerHTML = `
      <div class="modal-header" style="border-bottom:2px solid #dc2626;">
        <div class="modal-title-group">
          <div class="modal-title">${isId ? 'Evaluasi HRD & Pemutusan Kontrak (SP3)' : 'HRD Review & Contract Termination (SP3)'}</div>
          <span class="modal-subtitle">PT NUSANTARA DIGITAL CORP • HRD & OPERASIONAL</span>
        </div>
      </div>
      <div class="modal-body">
        <div class="detail-box" style="border-left:3px solid #dc2626;">
          <p style="font-size:14px;line-height:1.55;color:#e2e8f0;">
            ${
              isId
                ? `Maya (Supervisor) dan tim HRD telah meninjau catatan shift Anda. Setelah ${this.career.state.warnings} surat peringatan (SP) dengan reputasi ${this.career.state.reputation} REP dan kepercayaan supervisor ${this.relationships.supervisorTrust}%, perusahaan memutuskan mengakhiri masa kerja Anda.`
                : `Maya (Supervisor) and HRD reviewed your shift record. After ${this.career.state.warnings} formal warnings, ${this.career.state.reputation} REP, and ${this.relationships.supervisorTrust}% supervisor trust, the company is terminating your contract.`
            }
          </p>
          <p style="font-size:12px;color:#94a3b8;font-family:var(--font-mono);">
            ${isId ? 'Catatan terakhir' : 'Final incident'}: ${escapeHtml(lastReason)}
          </p>
        </div>
        <div class="action-row" style="justify-content:flex-end;">
          <button type="button" class="btn-secondary" data-term-probation>
            ${isId ? 'Ajukan Masa Percobaan Terakhir (Reset Shift)' : 'Request Final Probation Shift'}
          </button>
          <button type="button" class="btn-danger" data-term-restart>
            ${isId ? 'Mulai Karier Baru dari Awal' : 'Start Fresh Career'}
          </button>
        </div>
      </div>
    `;

    this.modalPanel.querySelector('[data-term-probation]')?.addEventListener('click', () => {
      this.audio.play('click', 0.5);
      this.career.state.warnings = 2;
      this.career.state.reputation = Math.max(25, this.career.state.reputation);
      this.relationships.adjustNpcTrust('maya', 15);
      this.paused = false;
      this.closeModal(true);
      this.startNextWorkday();
      this.hud.toast(
        isId
          ? 'HRD menyetujui masa percobaan terakhir (SP2). Buktikan dengan 3 tiket bersih untuk mencabut SP.'
          : 'HRD granted a final probation shift (SP2). Complete 3 clean tickets to clear a warning.',
        'warn',
      );
    });

    this.modalPanel.querySelector('[data-term-restart]')?.addEventListener('click', () => {
      this.audio.play('click', 0.5);
      this.startFreshCareer();
    });

    this.syncHandle();
  }

  private openPauseModal(): void {
    if (this.screen !== 'playing') return;
    if (this.phoneUI.isOpen) this.phoneUI.setOpen(false);
    this.audio.play('click', 0.5);
    this.suspendGameplayForUi();
    this.hud.updatePointerHint(false);
    this.mobileUI.setVisible(false);
    this.paused = true;
    this.audio.setPaused(true);
    this.modalReturnToPause = false;
    this.activeModal = 'pause';
    this.modalBackdrop.classList.remove('hidden');
    this.renderPausePanel();
    this.syncHandle();
  }

  private renderTutorialPanel(): void {
    renderTutorialUI(this.modalPanel, {
      isTouch: this.input.isTouchDevice,
      onClose: () => {
        if (this.modalReturnToPause) {
          this.modalReturnToPause = false;
          this.openPauseModal();
        } else {
          this.closeModal();
        }
      },
      onBack: this.modalReturnToPause
        ? () => {
            this.modalReturnToPause = false;
            this.openPauseModal();
          }
        : undefined,
      onAudioClick: () => this.audio.play('click', 0.45),
    });
  }

  private openTutorialModal(returnToPause = false): void {
    if (this.phoneUI.isOpen) this.phoneUI.setOpen(false);
    this.audio.play('click', 0.5);
    this.suspendGameplayForUi();
    this.hud.updatePointerHint(false);
    this.mobileUI.setVisible(false);
    this.modalReturnToPause = returnToPause;
    this.activeModal = 'tutorial';
    this.modalBackdrop.classList.remove('hidden');
    this.renderTutorialPanel();
    this.syncHandle();
  }

  private renderCreditsPanel(): void {
    renderCreditsUI(this.modalPanel, {
      isTouch: this.input.isTouchDevice,
      onClose: () => {
        if (this.modalReturnToPause) {
          this.modalReturnToPause = false;
          this.openPauseModal();
        } else {
          this.closeModal();
        }
      },
      onBack: this.modalReturnToPause
        ? () => {
            this.modalReturnToPause = false;
            this.openPauseModal();
          }
        : undefined,
      onAudioClick: () => this.audio.play('click', 0.45),
    });
  }

  private openCreditsModal(returnToPause = false): void {
    if (this.phoneUI.isOpen) this.phoneUI.setOpen(false);
    this.audio.play('click', 0.5);
    this.suspendGameplayForUi();
    this.hud.updatePointerHint(false);
    this.mobileUI.setVisible(false);
    this.modalReturnToPause = returnToPause;
    this.activeModal = 'credits';
    this.modalBackdrop.classList.remove('hidden');
    this.renderCreditsPanel();
    this.syncHandle();
  }

  private returnToTitle(): void {
    this.modalReturnToPause = false;
    this.closeModal();
    this.screen = 'title';
    this.paused = true;
    this.audio.setPaused(true);
    this.hud.hide();
    this.mobileUI.setVisible(false);
    this.titleOverlay.classList.remove('hidden');
    this.syncHandle();
  }

  private closeModal(force = false, fromUserGesture = true): void {
    if (this.activeModal === null) return;
    if (this.activeModal === 'termination' && !force) return;
    if (this.activeModal === 'phone') {
      this.closePhoneDrawer(fromUserGesture);
      return;
    }
    const wasPause = this.activeModal === 'pause';
    if (this.activeModal === 'briefing' && this.briefing.status === 'in_progress') {
      this.briefing.pauseDialogue();
    }
    if (this.activeTalkingNpcId) {
      this.world.npcSystem.stopTalking(this.activeTalkingNpcId);
      this.activeTalkingNpcId = null;
    }
    if (this.activeModal === 'ticket_desk') {
      this.desktopOS.unmount();
      this.modalBackdrop.classList.remove('desktop-mode');
    }
    if (this.activeModal === 'repair_workspace') {
      this.world.repairBench3D?.exit(this.fpCam.camera);
      this.modalBackdrop.classList.remove('repair-workspace-mode');
      this.canvas.style.cursor = 'default';
      this.repairWorkspaceDeviceId = null;
      if (this.screen === 'playing') this.hud.show();
    }
    this.activeModal = null;
    this.modalReturnToPause = false;
    this.modalBackdrop.classList.add('hidden');
    this.modalPanel.className = 'modal-panel';
    this.modalPanel.innerHTML = '';
    this.input.clearKeys();
    if (this.screen === 'playing') {
      if (wasPause || this.paused) {
        this.paused = false;
        this.audio.setPaused(false);
      }
      this.mobileUI.setVisible(true);
      this.fpCam.resumeGameplayControl(fromUserGesture && !force);
      this.hud.updatePointerHint(!this.fpCam.isPointerLocked);
      this.updateObjectiveUI();
    }
    this.syncHandle();
  }

  private makeUiCtx() {
    return {
      devices: this.devices,
      tickets: this.tickets,
      career: this.career,
      relationships: this.relationships,
      inventory: this.inventory,
      infra: this.infra,
      physical: this.physical,
      difficulty: this.difficulty,
      hints: this.hints,
      clock: this.clock,
      audio: this.audio,
      disaster: this.disaster,
      routine: this.routine,
      projects: this.projects,
      notifyProjectEvent: (ev: ProjectEventType, targetId?: string, note?: string) =>
        this.handleProjectEvent(ev, targetId, note),
      onOpen3DRepairWorkspace: (deviceId: string) => this.open3DRepairWorkspace(deviceId),
      toast: (msg: string, variant?: 'info' | 'success' | 'warn' | 'error') =>
        this.hud.toast(msg, variant),
      onClose: () => this.closeModal(),
      onStateChanged: () => {
        this.hud.updateClock(this.clock, this.tickets.getIncomingCount());
        this.hud.updateDisasterBanner(
          this.disaster.state.active,
          this.disaster.state.rackTempC,
          this.disaster.formatCountdown(),
        );
        this.refreshProjectHud();
        this.updateObjectiveUI();
        this.syncHandle();
      },
    };
  }

  private getObjectiveInfo(): { text: string; targetDeviceId: string | null } {
    if (this.briefing.isActive) {
      return {
        text: i18n.t('objBriefing', { time: this.briefing.formatCountdown() }),
        targetDeviceId: 'meeting_tv',
      };
    }
    if (!this.routine.workstationBooted) {
      return {
        text: i18n.t('objBootPc'),
        targetDeviceId: 'it_workstation',
      };
    }
    if (
      !this.routine.dailyReportSubmitted &&
      !this.overtimeCrisis.isActive &&
      this.routine.isWrapUpAvailable(this.clock.currentMinute, this.tickets.allClosed())
    ) {
      return {
        text: i18n.t('objDailyReport'),
        targetDeviceId: 'it_workstation',
      };
    }
    const active = this.tickets.getActiveTicket();
    if (!active) {
      if (this.tickets.allClosed()) {
        return { text: i18n.t('objAllClosed'), targetDeviceId: 'it_workstation' };
      }
      return { text: i18n.t('objStandby'), targetDeviceId: 'it_workstation' };
    }
    if (active.status === 'Incoming') {
      return {
        text: i18n.t('objIncoming', { id: active.id, title: i18n.loc(active.title) }),
        targetDeviceId: 'it_workstation',
      };
    }
    if (active.status === 'In Progress') {
      if (active.category === 'lan') {
        const reqStd = String(active.deviceConfig?.requiredStandard ?? 'T568B');
        if (!this.career.state.hasTestedCable || this.career.state.testedCableStandard !== reqStd) {
          return {
            text: i18n.t('objCrimpStep', { id: `${active.id} (${reqStd})` }),
            targetDeviceId: 'crimp_bench',
          };
        }
        const rack = this.devices.get('server_rack_core');
        if (rack && !rack.fixed) {
          return {
            text: i18n.t('objRackStep', { id: active.id }),
            targetDeviceId: 'server_rack_core',
          };
        }
      }
      return {
        text: i18n.t('objTroubleshoot', {
          id: active.id,
          loc: i18n.loc(active.location),
          name: active.reporterName,
          dept: i18n.loc(active.department),
        }),
        targetDeviceId: active.targetDeviceId,
      };
    }
    if ((active.status === 'Resolved' || active.status === 'Escalated') && !active.resolutionReportSubmitted) {
      return {
        text: i18n.t('objReportStep', { id: active.id }),
        targetDeviceId: active.targetDeviceId,
      };
    }
    if ((active.status === 'Resolved' || active.status === 'Escalated') && !active.reporterConfirmed) {
      return {
        text: i18n.t('objConfirm', {
          id: active.id,
          name: active.reporterName,
          dept: i18n.loc(active.department),
        }),
        targetDeviceId: null,
      };
    }
    return {
      text: i18n.t('objClose', { id: active.id, name: active.reporterName }),
      targetDeviceId: 'it_workstation',
    };
  }

  private updateObjectiveUI(): void {
    const room = getRoomAt(this.player.position.x, this.player.position.z);
    const { text } = this.getObjectiveInfo();
    this.hud.updateRoomAndObjective(i18n.roomName(room.id, room.name), text);
  }

  private handleTicketArrived(arrived: NonNullable<ReturnType<TicketSystem['updateSchedule']>>): void {
    const awayFromWorkstation = this.activeModal !== 'ticket_desk';
    if (awayFromWorkstation && this.phone.isUrgentOrVipTicket(arrived)) {
      this.phone.pushUrgentTicketAlert(arrived, this.clock.formattedTime);
    } else {
      this.audio.play('notify', 0.72);
    }
    this.desktopState.pushNotification(
      'ticketing',
      `${arrived.id} • ${i18n.ticketPriority(arrived.priority)}`,
      i18n.loc(arrived.title),
      this.clock.formattedTime,
      arrived.priority === 'Urgent' ? 'warn' : 'info',
    );
    this.hud.toast(
      i18n.t('newTicketToast', {
        id: arrived.id,
        title: i18n.loc(arrived.title),
        prio: i18n.ticketPriority(arrived.priority),
      }),
      arrived.priority === 'Urgent' ? 'warn' : 'info',
    );
  }

  private stepSimulation(dt: number): void {
    this.elapsed += dt;

    // Office clock & staggered ticket arrivals (exclusively on IT Workstation)
    // Pause office timers completely while inside isolated Training Lab or Post-Task Review
    const inIsolatedLearning =
      this.activeModal === 'training_lab' || this.activeModal === 'post_task_review';
    if (this.screen === 'playing' && !this.paused && !inIsolatedLearning) {
      this.clock.update(dt, this.activeModal !== null, this.difficulty.config.clockRateScale);
      const curPhase = this.clock.phase;
      if (curPhase !== this.lastPhase) {
        const prevPhase = this.lastPhase;
        this.lastPhase = curPhase;
        if (curPhase === 'break') {
          this.hud.toast(i18n.t('lunchBreakToast'), 'info');
          this.world.npcSystem?.setLunchBreakMode(true, this.activeReporterIds);
        } else if (curPhase === 'afternoon') {
          this.hud.toast(i18n.t('afternoonShiftToast'), 'info');
          if (prevPhase === 'break') {
            this.world.npcSystem?.setLunchBreakMode(false);
          }
        } else if (curPhase === 'overtime') {
          this.hud.toast(i18n.t('overtimeToast'), 'warn');
        }
      }

      // Daily routine milestones (mid-day supervisor check-in & end-of-day wrap-up window)
      const rEv = this.routine.update(this.clock.currentMinute, this.tickets.isOfficeOpen);
      if (rEv.checkInTriggered) {
        const chk = rEv.checkInTriggered;
        this.phone.pushSupervisorCheckInAlert({
          officeTime: this.clock.formattedTime,
          sender: chk.speakerName,
          senderRole: chk.speakerRole,
          title: chk.title,
          body: chk.message,
        });
        this.hud.toast(i18n.t('checkInToast', { name: chk.speakerName }), 'info');
      }
      if (rEv.wrapUpWindowOpened) {
        this.phone.pushDailyReportReminderAlert({
          officeTime: this.clock.formattedTime,
          dayNumber: this.routine.dayNumber,
        });
        this.desktopState.pushNotification(
          'daily_report',
          i18n.t('phoneTagReport'),
          i18n.t('dailyReportWindowToast'),
          this.clock.formattedTime,
          'info',
        );
        this.hud.toast(i18n.t('dailyReportWindowToast'), 'info');
      }

      const arrived = this.tickets.updateSchedule(this.clock.currentMinute, this.clock.isLunchBreak);
      if (arrived) {
        this.handleTicketArrived(arrived);
      }

      // Check for overdue/delayed tickets to trigger Manager Complaint phone alerts
      this.phone.checkOverdueTickets(
        this.tickets.tickets,
        this.clock.currentMinute,
        this.clock.formattedTime,
      );

      // Timed Server Room Overheating Disaster Event & UPS Battery Simulation
      this.playingElapsed += dt;
      this.infra.update(dt, this.clock.formattedTime);
      const dEv = this.disaster.update(dt, this.playingElapsed, this.clock.isLunchBreak);
      if (dEv.justTriggered) {
        this.onOverheatTriggered();
      }
      if (dEv.playAlarm) {
        this.audio.playAlarmPulse();
      }
      if (dEv.justExpired) {
        this.career.recordMistake(true);
        this.relationships.recordIncidentOutcome('disaster_failed', -15, this.clock.formattedTime);
        this.career.addReputation(
          -15,
          i18n.lang === 'id'
            ? 'Downtime Ruang Server akibat Overheat tidak ditangani tepat waktu!'
            : 'Server Room overheating downtime penalty!',
          true,
        );
        this.hud.toast(
          i18n.lang === 'id'
            ? 'DOWNTIME RUANG SERVER! Rak overheat tidak tertangani (-15 REP)!'
            : 'SERVER ROOM DOWNTIME! Overheating was not resolved in time (-15 REP)!',
          'error',
        );
      }

      this.hud.updateDisasterBanner(
        this.disaster.state.active,
        this.disaster.state.rackTempC,
        this.disaster.formatCountdown(),
      );

      // Ticketless Urgent Office Incidents (scaled by Difficulty Mode)
      const incidentDt = dt / Math.max(0.5, this.difficulty.config.incidentTimeScale);
      const incEv = this.incidents.update(
        incidentDt,
        this.playingElapsed,
        this.clock.formattedTime,
        this.disaster.state.active,
        this.clock.isLunchBreak,
      );
      if (incEv.justTriggered) {
        const inc = incEv.justTriggered;
        this.phone.pushUrgentIncidentAlert({
          id: inc.id,
          sender: inc.reporterName,
          department: inc.department,
          title: inc.title,
          summary: inc.summary,
          officeTime: this.clock.formattedTime,
        });
        this.hud.toast(
          `${inc.id}: ${i18n.loc(inc.title)}`,
          'warn',
        );
      }
      if (incEv.justExpired) {
        const exp = incEv.justExpired;
        this.career.recordMistake(false);
        this.relationships.recordIncidentOutcome('expired', -10, this.clock.formattedTime);
        this.career.addReputation(
          -10,
          i18n.lang === 'id'
            ? `Insiden darurat ${exp.id} tidak tertangani tepat waktu!`
            : `Urgent incident ${exp.id} expired unresolved!`,
        );
        this.hud.toast(
          i18n.lang === 'id'
            ? `INSIDEN TERLEWAT! ${exp.id} tidak tertangani (-10 REP)!`
            : `INCIDENT MISSED! ${exp.id} went unresolved (-10 REP)!`,
          'error',
        );
        const failRev = buildUrgentIncidentReview(exp, 'failed', this.clock.formattedTime);
        this.learningHistory.add(failRev);
      }

      if (this.incidents.active) {
        this.hud.updateIncidentBanner(
          true,
          this.incidents.active.id,
          i18n.loc(this.incidents.active.title),
          this.incidents.formatCountdown(),
        );
      } else {
        this.hud.updateIncidentBanner(false, '', '', '00:00');
      }

      // Morning Briefing pre-opening standup timer & zone trigger
      const bEv = this.briefing.update(
        dt,
        this.player.position.x,
        this.player.position.z,
        this.activeModal !== null,
      );
      if (bEv.shouldAutoOpen) {
        this.openBriefingModal();
      }
      if (bEv.justMissed) {
        this.finishMorningBriefing(false);
      }
      this.hud.updateBriefingBanner(
        this.briefing.isActive,
        this.briefing.formatCountdown(),
        this.briefing.isPlayerInBriefingZone(this.player.position.x, this.player.position.z),
      );

      // End-of-Day Overtime Crisis Event (varies organically by workday archetype)
      if (
        this.routine.shouldRunOvertimeToday &&
        this.overtimeCrisis.shouldTrigger(this.clock.currentMinute, this.tickets.isOfficeOpen)
      ) {
        this.triggerOvertimeCrisisNow();
      }
      const otEv = this.overtimeCrisis.update(this.clock.currentMinute);
      if (otEv.justExpired) {
        this.audio.play('error', 0.72);
        this.career.addReputation(
          -otEv.penaltyRep,
          i18n.lang === 'id'
            ? `Krisis Lembur berakhir dengan ${otEv.summary.unresolved} tiket belum selesai.`
            : `Overtime Crisis ended with ${otEv.summary.unresolved} unresolved ticket(s).`,
        );
        this.phone.pushOvertimeCrisisSummary({
          officeTime: this.clock.formattedTime,
          completed: false,
          resolved: otEv.summary.resolved,
          total: otEv.summary.total,
          unresolved: otEv.summary.unresolved,
          mistakes: otEv.summary.mistakes,
          repDelta: -otEv.penaltyRep,
          payBonusFormatted: OvertimeCrisisSystem.formatIdr(otEv.summary.overtimeBonusPayIdr),
        });
        const isPartial = otEv.summary.resolved >= Math.ceil(otEv.summary.total / 2);
        this.hud.toast(
          i18n.t(isPartial ? 'overtimeExpiredPartialToast' : 'overtimeExpiredFailToast', {
            resolved: otEv.summary.resolved,
            total: otEv.summary.total,
            unresolved: otEv.summary.unresolved,
            rep: otEv.penaltyRep,
          }),
          isPartial ? 'warn' : 'error',
        );
      }
      this.refreshOvertimeBanner();

      // Dynamic Office-Scale IT Projects (multi-hour / multi-day parallel workflow)
      const pEv = this.projects.update(
        this.playingElapsed,
        this.tickets.isOfficeOpen,
        this.routine.dayNumber,
        this.clock.currentMinute,
        this.career.state.projectsCompleted,
        {
          supervisorTrust: this.relationships.supervisorTrust,
          rankIndex: this.career.state.rankIndex,
          selectedTrack: this.career.state.selectedTrack,
        },
      );
      if (pEv.newProjectAvailable) {
        this.notifyNewProjectAvailable(pEv.newProjectAvailable);
      }
      if (pEv.overdueWarningProject) {
        const op = pEv.overdueWarningProject;
        this.hud.toast(
          i18n.lang === 'id'
            ? `Peringatan Proyek ${op.id}: Melewati target ${this.projects.formatDeadline(op)}! Segera selesaikan.`
            : `Project ${op.id} Alert: Past target ${this.projects.formatDeadline(op)}! Wrap up soon.`,
          'warn',
        );
      }
      this.refreshProjectHud();

      // Tick Hardware Procurement deliveries against office clock
      const arrivedOrders = this.inventory.updateDeliveries(this.clock.currentMinute);
      for (const ord of arrivedOrders) {
        this.audio.play('notify', 0.65);
        const msg =
          i18n.lang === 'id'
            ? `Pengadaan ${ord.id} (${i18n.loc(ord.partName)} ×${ord.qty}) telah TIBA! Terima di aplikasi Inventaris & Pengadaan.`
            : `Procurement ${ord.id} (${i18n.loc(ord.partName)} ×${ord.qty}) has ARRIVED! Receive it in Inventory & Procurement.`;
        this.hud.toast(msg, 'success');
        this.desktopState.pushNotification('inventory', `Procurement ${ord.id}`, msg, this.clock.formattedTime, 'success');
      }

      // Tick Office Communications (spontaneous chat/email/calls) & Cascading Incidents
      this.comms.update(
        dt,
        this.tickets.isOfficeOpen,
        this.clock.formattedTime,
        this.clock.isLunchBreak,
        this.career.state.reputation,
      );
      const casEv = this.cascade.update(
        dt,
        this.tickets.isOfficeOpen,
        this.clock.isLunchBreak,
        this.clock.formattedTime,
        {
          devices: this.devices,
          infra: this.infra,
          physical: this.physical,
          comms: this.comms,
          desktop: this.desktopState,
        },
      );
      if (casEv.justTriggered) {
        const ch = casEv.justTriggered;
        this.audio.play('notify', 0.78);
        this.hud.toast(`⚡ ${ch.code}: ${i18n.loc(ch.title)}`, 'warn');
      }
      if (casEv.justResolved) {
        const ch = casEv.justResolved;
        this.audio.play('success', 0.85);
        const repRes = this.career.addReputation(ch.repReward, `Resolved cascading incident ${ch.code}`);
        this.relationships.adjustPillar('diagnosisAccuracy', 4);
        this.relationships.adjustPillar('incidentHandling', 4);
        this.hud.toast(
          i18n.lang === 'id'
            ? `✓ Masalah Berantai ${ch.code} Tuntas! (+${ch.repReward} REP)`
            : `✓ Cascading Fault ${ch.code} Resolved! (+${ch.repReward} REP)`,
          'success',
        );
        if (repRes.promoted) {
          this.hud.toast(i18n.t('promotedToast', { rank: repRes.newRank }), 'success');
        }
      }

      // Tick dynamic SOC cyber threat escalation & lateral spreading when office is open
      if (this.tickets.isOfficeOpen && !this.clock.isLunchBreak) {
        const cybEv = this.desktopState.updateCyberThreats(dt, this.clock.formattedTime, this.career);
        if (cybEv.spread) {
          this.audio.play('error', 0.72);
          this.hud.toast(
            i18n.lang === 'id'
              ? `PENYEBARAN LATERAL! ${cybEv.spread.code} menyebar dari ${cybEv.spread.from} ke ${cybEv.spread.to}! (-5 REP)`
              : `LATERAL SPREAD! ${cybEv.spread.code} spread from ${cybEv.spread.from} to ${cybEv.spread.to}! (-5 REP)`,
            'error',
          );
        } else if (cybEv.escalated) {
          this.audio.play('notify', 0.7);
          this.hud.toast(
            i18n.lang === 'id'
              ? `ESKALASI SOC! ${cybEv.escalated.code} pada ${cybEv.escalated.host} meningkat — buka NusaOS -> IR!`
              : `SOC ESCALATION! ${cybEv.escalated.code} on ${cybEv.escalated.host} escalated — open NusaOS -> IR!`,
            'warn',
          );
        }
      }

      // Emergent Office Dynamics (organic weather shift, stalled-ticket complaints, quiet-day surge)
      if (!this.afternoonWeatherShifted && this.clock.currentMinute >= 14 * 60 + 15) {
        this.afternoonWeatherShifted = true;
        if (this.world.weather === 'sunny') {
          const nextW: import('./world').OfficeWeather =
            this.routine.dayNumber % 2 === 1 ? 'rain' : 'overcast';
          this.world.setWeather(nextW);
          if (nextW === 'rain') {
            this.hud.toast(
              i18n.lang === 'id'
                ? 'Cuaca sore di luar mulai turun hujan rintik-rintik.'
                : 'Light afternoon rain has started falling outside the office windows.',
              'info',
            );
          }
        }
      }

      if (this.tickets.isOfficeOpen && !this.clock.isLunchBreak) {
        // Stalled open ticket triggers natural department follow-up in NusaComms (once per ticket)
        for (const tk of this.tickets.tickets) {
          if (
            (tk.status === 'Incoming' || tk.status === 'In Progress') &&
            this.clock.currentMinute - tk.arrivedMinute >= 32
          ) {
            const k = `stalled_${tk.id}`;
            if (!this.emergentNotifiedKeys.has(k)) {
              this.emergentNotifiedKeys.add(k);
              this.comms.pushEmergentDeptComplaint(
                tk.department.en,
                tk.reporterId,
                tk.reporterName,
                this.clock.formattedTime,
                'stalled_ticket',
                tk.targetDeviceId,
              );
            }
          }
        }

        // Quiet day organically turning busy in the afternoon if no open tickets/incidents
        if (
          !this.quietDaySurged &&
          this.routine.archetype.id === 'quiet_day' &&
          this.clock.currentMinute >= 14 * 60 &&
          !this.incidents.active &&
          this.tickets.getIncomingCount() === 0 &&
          !this.tickets.getActiveTicket()
        ) {
          this.quietDaySurged = true;
          const sudden = this.tickets.spawnNextTicket(this.clock.currentMinute, false);
          if (sudden) {
            this.handleTicketArrived(sudden);
            this.hud.toast(
              i18n.lang === 'id'
                ? 'Hari yang tadinya sepi mendadak sibuk — laporan baru masuk!'
                : 'A quiet afternoon just turned busy — a new urgent request came in!',
              'warn',
            );
          }
        }
      }

      this.hud.updateClock(this.clock, this.tickets.getIncomingCount());
      this.phoneUI.setClockTime(this.clock.formattedTime);
      this.desktopOS.updateClock();
    }

    const objInfo = this.getObjectiveInfo();
    const { targetDeviceId } = objInfo;

    this.activeReporterIds.clear();
    for (const t of this.tickets.tickets) {
      if (t.status !== 'Closed') {
        this.activeReporterIds.add(t.reporterId);
      }
    }

    const desktopFullscreen = this.activeModal === 'ticket_desk';

    this.socialContextCache.playerRep = this.career.state.reputation;
    this.socialContextCache.overheatActive = this.disaster.state.active;
    this.socialContextCache.urgentIncidentActive = Boolean(this.incidents.active);
    this.socialContextCache.cascadeActive = Boolean(this.cascade.active && !this.cascade.active.resolved);
    this.socialContextCache.disruptedNpcIds = this.physical.getDisruptedNpcIds(this.devices);
    this.socialContextCache.officeMinute = this.clock.currentMinute;

    this.world.update(
      dt,
      this.elapsed,
      this.player.position.x,
      this.player.position.z,
      targetDeviceId,
      this.activeReporterIds,
      this.disaster.state.active,
      this.incidents.active?.targetDeviceId ?? null,
      this.briefing.isActive,
      this.routine.workstationBooted,
      this.fpCam.camera,
      desktopFullscreen,
      this.socialContextCache,
      this.devices,
      this.physical,
    );

    if (this.screen === 'playing' && !this.paused && this.activeModal === null) {
      this.fpCam.pollGamepadLook(dt);
      const dynamicNpcObs = this.world.npcSystem.getDynamicObstacles();
      this.player.update(dt, this.input, this.fpCam, this.world.collision, dynamicNpcObs);
      const target = this.interaction.update(this.fpCam.camera, this.world.interactables);
      const displayTarget =
        target && target.kind === 'npc' && target.targetId === 'maya' && this.briefing.isActive
          ? { ...target, actionKey: 'act_join_briefing' }
          : target && target.targetId === 'it_workstation' && !this.routine.workstationBooted
            ? { ...target, actionKey: 'act_power_on_pc' }
            : target;
      this.hud.updateInteractPrompt(displayTarget, false);
      this.mobileUI.setInteractVisible(
        Boolean(displayTarget),
        displayTarget ? this.hud.formatActionText(displayTarget) : undefined,
      );
      const room = getRoomAt(this.player.position.x, this.player.position.z);
      this.hud.updateRoomAndObjective(i18n.roomName(room.id, room.name), objInfo.text);
    } else {
      this.hud.updateInteractPrompt(null, true);
      this.mobileUI.setInteractVisible(false);
    }

    if (this.screen === 'playing') {
      const px = this.player.position.x;
      const pz = this.player.position.z;
      const room = getRoomAt(px, pz);
      if (this.elapsed - this.lastAmbientSampleElapsed >= 0.25) {
        this.lastAmbientSampleElapsed = this.elapsed;
        let nearby = 0;
        let working = 0;
        if (this.world.npcSystem) {
          for (const agent of this.world.npcSystem.agents.values()) {
            const dSq = (agent.x - px) ** 2 + (agent.z - pz) ** 2;
            if (dSq <= 64) {
              nearby += 1;
              if (agent.state === 'Working' || agent.workSubMode === 'typing') {
                working += 1;
              }
            }
          }
        }
        this.cachedNearbyNpcCount = nearby;
        this.cachedWorkingNpcCount = working;
      }
      this.audio.updateAmbient(dt, {
        roomId: room.id,
        playerX: px,
        playerZ: pz,
        nearbyNpcCount: this.cachedNearbyNpcCount,
        workingNpcCount: this.cachedWorkingNpcCount,
        shiftPhase: this.clock.phase,
        disasterActive: this.disaster.state.active,
        weather: this.world.weather,
        officeMinute: this.clock.currentMinute,
      });
    }

    if (this.elapsed - this.lastHandleSyncElapsed >= 0.1 || this.lastHandleSyncElapsed < 0) {
      this.lastHandleSyncElapsed = this.elapsed;
      this.syncHandle();
    }
  }

  private onOverheatTriggered(): void {
    const dev = this.devices.get('server_cooling');
    if (dev) {
      dev.fixed = false;
      this.devices.log(
        'server_cooling',
        i18n.lang === 'id'
          ? '[ALARM] DARURAT OVERHEAT! Suhu rak melonjak! Segera bersihkan ventilasi, restart kipas CRAC, dan seimbangkan cold-aisle!'
          : '[ALARM] OVERHEAT EMERGENCY! Rack temps spiking! Clear vents, restart CRAC fans, and balance cold-aisle!',
      );
    }
    this.desktopState.pushNotification(
      'hardware',
      i18n.lang === 'id' ? 'ALARM OVERHEAT RUANG SERVER' : 'SERVER ROOM OVERHEAT ALARM',
      i18n.lang === 'id'
        ? 'Suhu rak server melonjak! Segera periksa CRAC-01 di Ruang Server.'
        : 'Server rack temperatures spiking! Inspect CRAC-01 in Server Room immediately.',
      this.clock.formattedTime,
      'critical',
    );
    this.hud.toast(
      i18n.lang === 'id'
        ? 'ALARM RUANG SERVER! Suhu rak melonjak — segera lari ke Ruang Server & perbaiki Unit Pendingin CRAC-01!'
        : 'SERVER ROOM ALARM! Rack overheating — rush to Server Room & repair CRAC-01 Cooling Unit!',
      'error',
    );
  }

  private triggerOvertimeCrisisNow(): string[] {
    if (this.overtimeCrisis.isActive) return this.overtimeCrisis.ticketIds;
    const endMinute = this.overtimeCrisis.computeEndMinute(this.clock.currentMinute);
    const batch = this.tickets.spawnOvertimeCrisisBatch(this.clock.currentMinute, endMinute);
    if (batch.length === 0) return [];

    this.overtimeCrisis.activate(
      this.clock.currentMinute,
      batch.map((t) => t.id),
      endMinute,
    );

    const uniqueDepts = (pickLang: (d: (typeof batch)[0]['department']) => string): string => {
      const seen = new Set<string>();
      const out: string[] = [];
      for (const t of batch) {
        const val = pickLang(t.department);
        if (!seen.has(val)) {
          seen.add(val);
          out.push(val);
        }
      }
      return out.join(', ');
    };

    const deadlineAt = this.overtimeCrisis.formatDeadline();
    this.phone.pushOvertimeCrisisAlert({
      officeTime: this.clock.formattedTime,
      announcer: this.overtimeCrisis.announcer,
      count: batch.length,
      deadlineAt,
      departments: {
        id: uniqueDepts((d) => d.id),
        en: uniqueDepts((d) => d.en),
        ja: uniqueDepts((d) => d.ja ?? d.en),
        zh: uniqueDepts((d) => d.zh ?? d.en),
      },
    });
    this.audio.play('notify', 0.8);
    this.hud.toast(
      i18n.t('overtimeStartToast', {
        sender: this.overtimeCrisis.announcer,
        count: batch.length,
        deadline: deadlineAt,
      }),
      'warn',
    );
    this.refreshOvertimeBanner();
    this.hud.updateClock(this.clock, this.tickets.getIncomingCount());
    this.updateObjectiveUI();
    this.syncHandle();
    return batch.map((t) => t.id);
  }

  private handleOvertimeBannerClick(): void {
    if (this.screen !== 'playing' || !this.overtimeCrisis.isActive) return;
    this.audio.play('click', 0.45);
    const s = this.overtimeCrisis.getSummary();
    this.hud.toast(
      i18n.t('overtimeBannerClickToast', {
        resolved: s.resolved,
        total: s.total,
        mistakes: s.mistakes,
      }),
      'warn',
    );
  }

  private refreshOvertimeBanner(): void {
    const active = this.overtimeCrisis.isActive;
    const s = this.overtimeCrisis.getSummary();
    const shifted = this.disaster.state.active || Boolean(this.incidents.active);
    this.hud.updateOvertimeBanner(
      active,
      s.resolved,
      s.total,
      this.overtimeCrisis.getRemainingMinutes(this.clock.currentMinute),
      s.deadlineAt,
      shifted,
    );
  }

  private notifyNewProjectAvailable(project: ITProject): void {
    const deadline = this.projects.formatDeadline(project);
    this.phone.pushProjectAssignedAlert({
      id: project.id,
      officeTime: this.clock.formattedTime,
      requester: project.requesterName,
      department: project.department,
      title: project.title,
      deadline,
    });
    this.hud.toast(
      i18n.lang === 'id'
        ? `Proyek IT Baru (${project.id}): ${i18n.loc(project.title)} — Cek NusaOS -> Proyek IT!`
        : `New IT Project (${project.id}): ${i18n.loc(project.title)} — Check NusaOS -> Projects!`,
      'info',
    );
    this.refreshProjectHud();
  }

  private handleProjectEvent(
    event: ProjectEventType,
    targetId?: string,
    detailNote?: string,
  ): void {
    const res = this.projects.recordEvent(event, targetId, this.clock.formattedTime, detailNote);
    if (!res.advanced || !res.project || !res.completedStage) return;
    this.audio.play('success', 0.65);
    const nextHint = res.nextStage
      ? i18n.lang === 'id'
        ? ` Berikutnya: ${i18n.loc(res.nextStage.title)}`
        : ` Next: ${i18n.loc(res.nextStage.title)}`
      : '';
    this.hud.toast(
      `[${res.project.id}] ✓ ${i18n.loc(res.completedStage.title)}.${nextHint}`,
      'success',
    );
    this.refreshProjectHud();
    this.syncHandle();
  }

  private handleProjectRisk(project: ITProject, consequenceText: string): void {
    this.desktopState.pushNotification(
      'projects',
      `${project.id} • SOP Risk`,
      consequenceText,
      this.clock.formattedTime,
      'critical',
    );
    // Realistic side-effect: spawn a follow-up ticket if queue has room
    const spawned = this.tickets.spawnNextTicket(this.clock.currentMinute, this.clock.isLunchBreak);
    if (spawned) {
      this.handleTicketArrived(spawned);
    }
    this.refreshProjectHud();
  }

  private handleProjectCompleted(
    project: ITProject,
    repReward: number,
    bonusPayIdr: number,
  ): void {
    this.phone.pushProjectCompletedAlert({
      id: project.id,
      officeTime: this.clock.formattedTime,
      requester: project.requesterName,
      department: project.department,
      title: project.title,
      repReward,
      bonusPayFormatted: ITProjectSystem.formatIdr(bonusPayIdr),
    });
    this.refreshProjectHud();
    this.syncHandle();
  }

  private handleProjectPillClick(): void {
    if (this.screen !== 'playing') return;
    const active = this.projects.getActiveProject();
    if (!active) return;
    this.audio.play('click', 0.45);
    const st = this.projects.getCurrentStage(active);
    this.hud.toast(
      st
        ? `[${active.id}] ${i18n.loc(st.phaseTag)}: ${i18n.loc(st.instruction)}`
        : `[${active.id}] ${i18n.loc(active.title)}`,
      'info',
    );
  }

  private refreshProjectHud(): void {
    const active = this.projects.getActiveProject();
    if (!active) {
      this.hud.updateProjectPill(false, '', '', 0, false);
      return;
    }
    const prog = this.projects.getProgress(active);
    const st = this.projects.getCurrentStage(active);
    const stageText = st ? i18n.loc(st.phaseTag) : `${prog.done}/${prog.total}`;
    const overdue = this.projects.isOverdue(active, this.routine.dayNumber, this.clock.currentMinute);
    this.hud.updateProjectPill(true, active.id, stageText, prog.pct, overdue);
  }

  private desktopRenderTick = 0;

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const realDt = this.lastLoopTime > 0 ? (now - this.lastLoopTime) / 1000 : 1 / 60;
    this.lastLoopTime = now;

    this.timer.update(now);
    const dt = Math.min(0.05, this.timer.getDelta());
    this.stepSimulation(dt);

    // Throttle 3D WebGL rendering to ~5 Hz when opaque fullscreen NusaOS covers the viewport (~92% GPU reduction)
    if (this.activeModal === 'ticket_desk') {
      this.desktopRenderTick++;
      if (this.desktopRenderTick % 12 === 0) {
        this.world.render(this.fpCam.camera);
      }
      return;
    }
    this.desktopRenderTick = 0;
    this.world.render(this.fpCam.camera);
    this.graphics.recordFrame(
      realDt,
      this.screen === 'playing' && !this.paused && this.activeModal === null,
    );
  };

  private registerGameHandle(): void {
    const spots: Record<string, [number, number, number]> = {
      it_support: [-11.5, -5.2, 0],
      it_workstation: [-11.5, -6.8, 0],
      crimp_bench: [-13.6, -7.2, Math.PI / 2],
      finance: [-3.0, -5.8, 0],
      hrd: [5.0, -5.0, 0],
      server_room: [12.5, -6.8, 0],
      server_cooling: [13.8, -9.2, -Math.PI / 2],
      wifi_router: [-0.35, -0.5, 0],
      marketing: [-11.0, 5.2, Math.PI],
      shared_printer: [-3.5, 5.2, Math.PI],
      meeting_room: [2.8, 9.6, Math.PI],
      meeting_tv: [1.0, 7.2, Math.PI / 2],
      supervisor: [9.0, 5.2, Math.PI],
      pantry: [13.7, 5.0, Math.PI],
      pantry_counter: [13.7, 9.5, Math.PI],
      corridor: [0, 0.2, Math.PI / 2],
      fj_fin_02: [-6.0, -7.8, Math.PI / 2],
      fj_mkt_04: [-12.2, 6.8, Math.PI / 2],
      fj_hrd_01: [2.2, -7.2, Math.PI / 2],
      fj_mtg_03: [3.4, 9.0, 0],
    };

    window.game = {
      state: {
        screen: this.screen,
        score: this.career.state.score,
        reputation: this.career.state.reputation,
        supervisorTrust: this.relationships.supervisorTrust,
        careerTrack: this.career.state.selectedTrack,
        rank: this.career.currentRankTitle,
        cyberRank: this.career.currentCyberRankTitle,
        cyberXp: this.career.state.cyberXp,
        desktopOpen: false,
        room: 'Ruang IT Support',
        officeTime: this.clock.formattedTime,
        shiftPhase: this.clock.phase,
        dayNumber: this.routine.dayNumber,
        workdayArchetype: this.routine.archetype.id,
        workstationBooted: this.routine.workstationBooted,
        lunchBreakTaken: this.routine.lunchBreakTaken,
        dailyReportSubmitted: this.routine.dailyReportSubmitted,
        supervisorCheckInActive: this.routine.checkIn?.status === 'active',
        focusEnergy: Math.round(this.routine.focusEnergy),
        incomingTickets: this.tickets.getIncomingCount(),
        activeModal: this.activeModal,
        ticketsClosed: this.career.state.ticketsClosed,
        projectsCompleted: this.career.state.projectsCompleted,
        activeProject: null,
        language: i18n.lang,
        npcCount: 0,
        colliderCount: 0,
        unreadNotifications: 0,
        phoneOpen: false,
        disasterActive: false,
        activeIncident: null,
        briefingStatus: 'idle',
        dailyPriority: null,
        overtimeCrisis: {
          status: 'idle',
          resolved: 0,
          total: 0,
          remainingMinutes: 0,
          mistakes: 0,
          overtimeBonusPayIdr: 0,
          deadlineAt: '17:45',
        },
        npcStates: {},
        player: {
          x: this.player.position.x,
          y: this.player.position.y,
          z: this.player.position.z,
          yaw: this.fpCam.yaw,
        },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(1 / 60);
        }
        this.lastNpcHandleSyncElapsed = -1;
        this.syncHandle();
        this.world.render(this.fpCam.camera);
      },
      pause: () => {
        this.paused = true;
        this.audio.setPaused(true);
      },
      resume: () => {
        this.paused = false;
        this.audio.setPaused(false);
      },
      teleportTo: (spot: string) => {
        const p = spots[spot];
        if (p) {
          this.player.teleport(p[0], p[1], this.fpCam, p[2]);
          this.stepSimulation(1 / 60);
          this.syncHandle();
          this.world.render(this.fpCam.camera);
        }
      },
      openModal: (kind: string, targetId: string) => {
        if (kind === 'career') this.openCareerModal();
        else if (kind === 'phone') this.openPhoneDrawer();
        else if (kind === 'incident') this.openIncidentModal(false);
        else if (kind === 'briefing') this.openBriefingModal();
        else if (kind === 'graphics') this.openGraphicsModal(false);
        else if (kind === 'pause') this.openPauseModal();
        else if (kind === 'tutorial') this.openTutorialModal(false);
        else if (kind === 'credits') this.openCreditsModal(false);
        else this.openInteraction(kind, targetId);
      },
      openDesktopApp: (appId: string) => {
        this.suspendGameplayForUi();
        this.hud.updatePointerHint(false);
        this.mobileUI.setVisible(false);
        this.openDesktopWorkstation(appId as DesktopAppId);
      },
      closeModal: () => this.closeModal(),
      setLanguage: (lang: LanguageCode) => {
        i18n.setLang(lang);
        this.syncHandle();
      },
      setWeather: (weather: 'sunny' | 'overcast' | 'rain') => {
        this.world.setWeather(weather);
        this.syncHandle();
      },
      setGraphicsPreset: (preset: GraphicsPreset) => {
        this.graphics.setPreset(preset);
        this.world.render(this.fpCam.camera);
        this.syncHandle();
      },
      getPerfStats: () => ({ ...this.getPerfStats() }),
      testMove: (dx: number, dz: number) => {
        const obs = this.world.npcSystem ? this.world.npcSystem.getDynamicObstacles() : [];
        const res = this.world.collision.resolveMove(
          this.player.position.x,
          this.player.position.z,
          dx,
          dz,
          this.player.radius,
          obs,
        );
        this.player.position.x = res.x;
        this.player.position.z = res.z;
        this.fpCam.camera.position.set(res.x, 1.62, res.z);
        this.syncHandle();
        return {
          x: Number(res.x.toFixed(2)),
          z: Number(res.z.toFixed(2)),
          collided: res.collided,
        };
      },
      spawnNextTicket: () => {
        const t = this.tickets.spawnNextTicket(this.clock.currentMinute, this.clock.isLunchBreak);
        if (t) {
          this.handleTicketArrived(t);
        }
        this.hud.updateClock(this.clock, this.tickets.getIncomingCount());
        this.syncHandle();
        return t ? t.id : null;
      },
      togglePhone: () => {
        this.togglePhoneDrawer();
      },
      triggerTestNotification: (kind: PhoneNotificationKind) => {
        if (kind === 'briefing') {
          this.phone.pushMorningBriefingAlert({
            officeTime: this.clock.formattedTime,
            headline: this.briefing.scenario.headline,
          });
        } else if (kind === 'overtime_crisis') {
          this.phone.pushOvertimeCrisisAlert({
            officeTime: this.clock.formattedTime,
            announcer: this.overtimeCrisis.announcer,
            count: 5,
            deadlineAt: '17:45',
            departments: {
              id: 'Finance, Marketing, HRD',
              en: 'Finance, Marketing, HRD',
              ja: '経理部・マーケティング部・人事部',
              zh: '财务部、市场部、人事部',
            },
          });
        } else if (kind === 'vip_ticket') {
          const sample =
            this.tickets.getById('IT-004') ??
            this.tickets.tickets[0];
          if (sample) {
            this.phone.pushUrgentTicketAlert(sample, this.clock.formattedTime);
          }
        } else {
          this.phone.pushManagerPenaltyComplaint({
            officeTime: this.clock.formattedTime,
            repLoss: 5,
            isSafety: false,
            warnings: this.career.state.warnings + 1,
            reputation: this.career.state.reputation,
          });
        }
      },
      triggerOverheatDisaster: () => {
        if (this.disaster.trigger()) {
          this.onOverheatTriggered();
          this.audio.playAlarmPulse();
          this.hud.updateDisasterBanner(
            true,
            this.disaster.state.rackTempC,
            this.disaster.formatCountdown(),
          );
          this.refreshOvertimeBanner();
          this.syncHandle();
        }
      },
      triggerUrgentIncident: () => {
        const inc = this.incidents.triggerRandom(this.clock.formattedTime);
        if (!inc) return null;
        this.phone.pushUrgentIncidentAlert({
          id: inc.id,
          sender: inc.reporterName,
          department: inc.department,
          title: inc.title,
          summary: inc.summary,
          officeTime: this.clock.formattedTime,
        });
        this.hud.updateIncidentBanner(
          true,
          inc.id,
          i18n.loc(inc.title),
          this.incidents.formatCountdown(),
        );
        this.hud.toast(`${inc.id}: ${i18n.loc(inc.title)}`, 'warn');
        this.refreshOvertimeBanner();
        this.syncHandle();
        return inc.id;
      },
      openBriefing: () => this.openBriefingModal(),
      triggerOvertimeCrisis: () => {
        if (this.briefing.isActive) {
          this.briefing.completeAttended();
          if (this.world.npcSystem) {
            this.world.npcSystem.endBriefingGathering();
          }
          this.hud.updateBriefingBanner(false, '00:00', false);
        }
        if (this.clock.currentMinute < 16 * 60 + 40) {
          this.clock.currentMinute = 16 * 60 + 40;
          this.lastPhase = this.clock.phase;
        }
        return this.triggerOvertimeCrisisNow();
      },
      setOfficeMinute: (minute: number) => {
        const prevPhase = this.clock.phase;
        this.clock.currentMinute = Math.max(8 * 60, Math.min(18 * 60 + 30, minute));
        this.lastPhase = this.clock.phase;
        if (this.clock.phase === 'break' && prevPhase !== 'break') {
          this.world.npcSystem?.setLunchBreakMode(true, this.activeReporterIds);
        } else if (this.clock.phase !== 'break' && prevPhase === 'break') {
          this.world.npcSystem?.setLunchBreakMode(false);
        }
        this.hud.updateClock(this.clock, this.tickets.getIncomingCount());
        this.phoneUI.setClockTime(this.clock.formattedTime);
        this.refreshOvertimeBanner();
        this.updateObjectiveUI();
        this.syncHandle();
      },
      startNextWorkday: () => this.startNextWorkday(),
      openDailyReport: () => {
        this.suspendGameplayForUi();
        this.hud.updatePointerHint(false);
        this.mobileUI.setVisible(false);
        this.openDesktopWorkstation('daily_report');
      },
      triggerSupervisorCheckIn: () => {
        if (!this.routine.checkIn) return false;
        this.routine.checkIn.status = 'active';
        const chk = this.routine.checkIn;
        this.phone.pushSupervisorCheckInAlert({
          officeTime: this.clock.formattedTime,
          sender: chk.speakerName,
          senderRole: chk.speakerRole,
          title: chk.title,
          body: chk.message,
        });
        this.hud.toast(i18n.t('checkInToast', { name: chk.speakerName }), 'info');
        this.syncHandle();
        return true;
      },
      triggerNextProject: () => {
        const p = this.projects.spawnNextProject(
          this.routine.dayNumber,
          this.clock.currentMinute,
          this.career.state.projectsCompleted,
        );
        if (!p) return null;
        this.notifyNewProjectAvailable(p);
        this.syncHandle();
        return p.id;
      },
      openRepairWorkspace: (deviceId = 'finance_pc_02') => {
        this.open3DRepairWorkspace(deviceId);
      },
      triggerInfraFault: (scenario: string) => {
        const iss = this.infra.triggerScenario(scenario as InfraFaultScenario, this.clock.formattedTime);
        this.syncHandle();
        return iss.id;
      },
      triggerCascadeChain: (chainId: string) => {
        const ch = this.cascade.triggerChain(chainId as CascadeChainId, this.clock.formattedTime, {
          devices: this.devices,
          infra: this.infra,
          physical: this.physical,
          comms: this.comms,
          desktop: this.desktopState,
        });
        this.desktopState.syncFromWorld(this.devices, this.tickets, this.clock.formattedTime, this.physical, this.infra);
        this.syncHandle();
        return ch ? ch.code : null;
      },
      setDevicePhysicalFault: (deviceId: string, fault: string) => {
        const ok = this.physical.injectFault(
          deviceId,
          fault as 'lan_unplugged' | 'power_unplugged' | 'display_loose' | 'ram_unseated' | 'fan_dusty' | 'monitor_input',
        );
        this.desktopState.syncFromWorld(this.devices, this.tickets, this.clock.formattedTime, this.physical, this.infra);
        this.syncHandle();
        return ok;
      },
      getPhysicalDeviceState: (deviceId: string) => {
        const ws = this.physical.getWorkstation(deviceId);
        if (!ws) return null;
        const ep = this.desktopState.endpoints.find((e) => e.deviceId === deviceId);
        return {
          ...ws,
          powered: this.physical.isPcPowered(deviceId, this.devices),
          networkUp: this.physical.isPcNetworkUp(deviceId, this.devices),
          displayWorking: this.physical.isDisplayWorking(deviceId, this.devices),
          endpointOnline: ep?.online ?? null,
        };
      },
      openTrainingLab: () => {
        this.openTrainingLabModal(false);
      },
      openLearningHistory: () => {
        this.suspendGameplayForUi();
        this.hud.updatePointerHint(false);
        this.mobileUI.setVisible(false);
        this.openDesktopWorkstation('learning_history');
      },
    };
  }

  private syncHandle(): void {
    if (!window.game) return;
    const room = getRoomAt(this.player.position.x, this.player.position.z);
    window.game.state.screen = this.screen;
    window.game.state.score = this.career.state.score;
    window.game.state.reputation = this.career.state.reputation;
    window.game.state.supervisorTrust = this.relationships.supervisorTrust;
    window.game.state.careerTrack = this.career.state.selectedTrack;
    window.game.state.rank = this.career.currentRankTitle;
    window.game.state.cyberRank = this.career.currentCyberRankTitle;
    window.game.state.cyberXp = this.career.state.cyberXp;
    window.game.state.desktopOpen = this.activeModal === 'ticket_desk';
    window.game.state.room = i18n.roomName(room.id, room.name);
    window.game.state.officeTime = this.clock.formattedTime;
    window.game.state.shiftPhase = this.clock.phase;
    window.game.state.dayNumber = this.routine.dayNumber;
    window.game.state.workdayArchetype = this.routine.archetype.id;
    window.game.state.workstationBooted = this.routine.workstationBooted;
    window.game.state.lunchBreakTaken = this.routine.lunchBreakTaken;
    window.game.state.dailyReportSubmitted = this.routine.dailyReportSubmitted;
    window.game.state.supervisorCheckInActive = this.routine.checkIn?.status === 'active';
    window.game.state.focusEnergy = Math.round(this.routine.focusEnergy);
    window.game.state.incomingTickets = this.tickets.getIncomingCount();
    window.game.state.activeModal = this.activeModal;
    window.game.state.inputMode = this.getInputMode();
    window.game.state.ticketsClosed = this.career.state.ticketsClosed;
    window.game.state.projectsCompleted = this.career.state.projectsCompleted;
    const activePrj = this.projects.getActiveProject();
    if (activePrj) {
      const pr = this.projects.getProgress(activePrj);
      window.game.state.activeProject = {
        id: activePrj.id,
        title: i18n.loc(activePrj.title),
        stageIndex: pr.done,
        totalStages: pr.total,
        pct: pr.pct,
        deadline: this.projects.formatDeadline(activePrj),
        risksTriggered: activePrj.risksTriggered,
      };
    } else {
      window.game.state.activeProject = null;
    }
    window.game.state.language = i18n.lang;
    window.game.state.npcCount = this.world.npcSystem ? this.world.npcSystem.agents.size : 0;
    window.game.state.colliderCount = this.world.collision.totalCount;
    window.game.state.unreadNotifications = this.phone.getUnreadCount();
    window.game.state.officeCommsUnread = this.comms.getUnreadCount();
    window.game.state.activeCascadeId =
      this.cascade.active && !this.cascade.active.resolved ? this.cascade.active.id : null;
    window.game.state.weather = this.world.weather;
    window.game.state.phoneOpen = this.phoneUI.isOpen;
    window.game.state.disasterActive = this.disaster.state.active;
    window.game.state.activeIncident = this.incidents.active?.id ?? null;
    window.game.state.briefingStatus = this.briefing.status;
    window.game.state.dailyPriority = this.briefing.priorityFocusActive
      ? i18n.loc(this.briefing.scenario.priorityDept)
      : null;
    const otSummary = this.overtimeCrisis.getSummary();
    window.game.state.overtimeCrisis = {
      status: otSummary.status,
      resolved: otSummary.resolved,
      total: otSummary.total,
      remainingMinutes: this.overtimeCrisis.getRemainingMinutes(this.clock.currentMinute),
      mistakes: otSummary.mistakes,
      overtimeBonusPayIdr: otSummary.overtimeBonusPayIdr,
      deadlineAt: otSummary.deadlineAt,
    };
    if (this.elapsed - this.lastNpcHandleSyncElapsed >= 0.25 || this.lastNpcHandleSyncElapsed < 0) {
      this.lastNpcHandleSyncElapsed = this.elapsed;
      window.game.state.npcStates = this.world.npcSystem ? this.world.npcSystem.getStateSummary() : {};
    }
    window.game.state.player = {
      x: Number(this.player.position.x.toFixed(2)),
      y: Number(this.player.position.y.toFixed(2)),
      z: Number(this.player.position.z.toFixed(2)),
      yaw: Number(this.fpCam.yaw.toFixed(2)),
    };
    const perf = this.getPerfStats();
    window.game.state.graphicsPreset = perf.preset;
    window.game.state.competenceStage = resolveCompetenceStage(
      this.career.state.ticketsClosed,
      this.career.state.rankIndex,
      this.career.state.cyberIncidentsResolved,
    );
    window.game.state.learningHistoryCount = this.learningHistory.records.length;
    window.game.state.labMasteredCount = this.trainingLab.completedIds.size;
    window.game.state.orientation = window.innerWidth >= window.innerHeight ? 'landscape' : 'portrait';
    window.game.state.portraitOverlayVisible = this.mobileUI.isPortraitOverlayVisible;
    window.game.state.touchControlsEnabled = this.mobileUI.isEnabled;
    window.game.state.perf = {
      fps: perf.fps,
      drawCalls: perf.drawCalls,
      triangles: perf.triangles,
      pixelRatio: perf.pixelRatio,
      adaptiveTierOffset: perf.adaptiveTierOffset,
      visibleNpcs: perf.visibleNpcs,
    };
  }
}

const game = new DayInITGame();
void game.boot();
