import type * as THREE from 'three';

export type ScreenMode = 'title' | 'playing' | 'gameover';

export type LanguageCode = 'id' | 'en' | 'ja' | 'zh';

export interface LocalizedText {
  id: string;
  en: string;
  ja?: string;
  zh?: string;
}

export type TicketStatus =
  | 'Incoming'
  | 'In Progress'
  | 'Pending'
  | 'Resolved'
  | 'Escalated'
  | 'Closed';

export type TicketPriority = 'Normal' | 'High' | 'Urgent';

export type TicketWorkType =
  | 'Incident'
  | 'Service Request'
  | 'Preventive Maintenance'
  | 'Installation'
  | 'Network Troubleshooting'
  | 'Account Support'
  | 'Hardware Diagnosis'
  | 'Configuration'
  | 'Security Incident'
  | 'Backup & Recovery'
  | 'Scheduled Maintenance'
  | 'Troubleshooting';

export type TicketDifficulty = 'Basic' | 'Intermediate' | 'Advanced';

export type TicketCategory =
  | 'power'
  | 'printer'
  | 'lan'
  | 'ac'
  | 'monitor'
  | 'internet'
  | 'account'
  | 'app_error'
  | 'slow_pc'
  | 'software_install'
  | 'access_request'
  | 'network_disruption'
  | 'wifi'
  | 'meeting_display'
  | 'security'
  | 'backup'
  | 'ups_alarm'
  | 'email'
  | 'file_sharing'
  | 'office_equipment'
  | 'server_infra'
  | 'floor_jack';

export type IncidentChannel =
  | 'walk_in'
  | 'office_phone'
  | 'supervisor_call'
  | 'device_alarm'
  | 'network_alert';

export type IncidentStatus = 'Active' | 'Handled' | 'SeniorAssisted' | 'Escalated' | 'Expired';

export interface UrgentIncident {
  id: string;
  code: string;
  channel: IncidentChannel;
  reporterId: string;
  reporterName: string;
  department: LocalizedText;
  location: LocalizedText;
  targetDeviceId: string;
  title: LocalizedText;
  summary: LocalizedText;
  impact: LocalizedText;
  triageHint: LocalizedText;
  startedAt: string;
  timeRemainingSec: number;
  maxDurationSec: number;
  status: IncidentStatus;
  impactAssessed: boolean;
  stepsDone: number;
  stepsRequired: number;
  stepLabels: LocalizedText[];
  stepLogs: LocalizedText[];
}

export interface ChronologyEntry {
  time: string;
  event: LocalizedText;
}

export interface ActionHistoryEntry {
  time: string;
  text: string;
}

export interface ResolutionOption {
  id: string;
  label: LocalizedText;
  correct: boolean;
}

export interface Ticket {
  id: string;
  category: TicketCategory;
  workType: TicketWorkType;
  difficulty: TicketDifficulty;
  mistakeImpact: number;
  title: LocalizedText;
  reporterId: string;
  reporterName: string;
  department: LocalizedText;
  location: LocalizedText;
  priority: TicketPriority;
  status: TicketStatus;
  arrivedAt: string;
  arrivedMinute: number;
  deadlineAt: string;
  deadlineMinute: number;
  chronology: ChronologyEntry[];
  description: LocalizedText;
  notes: LocalizedText;
  reporterClue?: LocalizedText;
  mentorClue?: LocalizedText;
  actionHistory: ActionHistoryEntry[];
  resolutionOptions: ResolutionOption[];
  resolutionReportSubmitted: boolean;
  resolutionSummary: string | null;
  targetDeviceId: string;
  deviceConfig?: Record<string, unknown>;
  requiresEscalation?: boolean;
  reporterConfirmed: boolean;
  acceptedAtMs: number | null;
  resolvedAtMs: number | null;
  mistakesOnTicket: number;
  unlocked: boolean;
  isOvertimeCrisis?: boolean;
}

export type DeviceKind =
  | 'ticket_desk'
  | 'pc'
  | 'monitor'
  | 'printer'
  | 'ac'
  | 'lan'
  | 'crimp'
  | 'repair_bench'
  | 'srv_rack_compute'
  | 'srv_rack_power'
  | 'software_pc'
  | 'wifi_router'
  | 'server_cooling'
  | 'meeting_tv'
  | 'pantry'
  | 'floor_jack';

export interface DeviceState {
  id: string;
  kind: DeviceKind;
  name: LocalizedText;
  location: LocalizedText;
  ticketId: string | null;
  logs: string[];
  fixed: boolean;
  escalated: boolean;
  data: Record<string, unknown>;
}

export interface Interactable {
  id: string;
  label: string;
  labelLoc?: LocalizedText;
  actionText: string;
  actionKey?: string;
  kind: 'device' | 'npc';
  targetId: string;
  /** Decoupled raycast proxy mesh (for devices) or root group (for NPCs) */
  object: THREE.Object3D;
  /** Optional visual 3D model kept separate from collision/raycast proxies */
  visualObject?: THREE.Object3D;
  maxDistance: number;
}

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  tag?: string;
}

export interface ColliderCircle {
  x: number;
  z: number;
  radius: number;
  tag?: string;
}

export interface RoomZone {
  id: string;
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export type NpcState =
  | 'Sitting'
  | 'Working'
  | 'Standing'
  | 'SittingDown'
  | 'Walking'
  | 'Interacting'
  | 'Discussing'
  | 'Talking'
  | 'Returning'
  | 'Idle';

export type NpcMood = 'calm' | 'focused' | 'friendly' | 'stressed' | 'relieved';

export type NpcActivityKind = 'printer' | 'pantry' | 'meeting' | 'corridor';

export type NpcGender = 'male' | 'female';
export type NpcAgeGroup = 'young' | 'mid' | 'senior';
export type NpcOutfitType = 'formal_shirt' | 'batik' | 'uniform' | 'smart_casual' | 'blazer';
export type NpcHairStyle =
  | 'short_part'
  | 'short_crop'
  | 'slick_back'
  | 'wavy_short'
  | 'bob'
  | 'ponytail'
  | 'long_straight'
  | 'bun'
  | 'hijab';

export interface NpcAppearance {
  gender: NpcGender;
  ageGroup: NpcAgeGroup;
  skinTone: string;
  heightScale: number;
  buildScale: number;
  outfitType: NpcOutfitType;
  batikVariant?: 'parang_navy' | 'kawung_soga' | 'emerald_gold' | 'maroon_gold';
  topColor: number;
  accentColor: number;
  bottomType: 'trousers' | 'skirt';
  bottomColor: number;
  shoeColor: number;
  hairStyle: NpcHairStyle;
  hairColor: number;
  hijabColor?: number;
  hasGlasses?: boolean;
  glassesStyle?: 'rect' | 'round';
  hasTie?: boolean;
  tieColor?: number;
  lanyardColor: number;
  expression?: 'friendly' | 'focused' | 'warm' | 'serious';
}

export interface NpcProfile {
  id: string;
  name: string;
  role: LocalizedText;
  department: LocalizedText;
  shirtColor: number;
  hairColor: number;
  appearance: NpcAppearance;
  position: [number, number, number];
  rotationY: number;
  hasDesk?: boolean;
  homeNodeId: string;
  standPos?: [number, number];
  initialState?: NpcState;
  initialErrand?: NpcActivityKind;
  isQuestNpc?: boolean;
  preferredActivities?: NpcActivityKind[];
  greeting: LocalizedText;
  clueByTicket: Record<string, LocalizedText>;
  confirmQuote: LocalizedText;
  complaintQuote: LocalizedText;
}

export type NpcPersonalityType =
  | 'patient_cooperative'
  | 'non_technical'
  | 'rushed_impatient'
  | 'senior_mentor'
  | 'supervisor_evaluator'
  | 'helpful_coworker'
  | 'grumpy_toxic'
  | 'brown_noser'
  | 'shirker';

export type CareerTrackId = 'sysadmin' | 'netadmin' | 'security';

export type ReputationPillarKey =
  | 'speedQuality'
  | 'diagnosisAccuracy'
  | 'communication'
  | 'incidentHandling'
  | 'documentation'
  | 'prioritizationTeamwork';

export interface ReputationPillars {
  speedQuality: number;
  diagnosisAccuracy: number;
  communication: number;
  incidentHandling: number;
  documentation: number;
  prioritizationTeamwork: number;
}

export interface NpcRelationshipState {
  npcId: string;
  trust: number; // 0-100
  interactions: number;
  helpedCount: number;
  lastFeedback: LocalizedText | null;
}

export interface FeedbackEntry {
  id: string;
  time: string;
  speakerId: string;
  speakerName: string;
  department: LocalizedText;
  pillar: ReputationPillarKey;
  repDelta: number;
  trustDelta: number;
  comment: LocalizedText;
}

export interface PromotionRequirement {
  label: LocalizedText;
  current: number;
  required: number;
  met: boolean;
}

export interface CareerRank {
  title: LocalizedText;
  minRep: number;
  salaryIdr: LocalizedText;
  minTrust?: number;
  minTickets?: number;
  minProjects?: number;
  minCyberXp?: number;
  track?: CareerTrackId | 'core';
}

export interface CareerState {
  reputation: number;
  rankIndex: number;
  selectedTrack: CareerTrackId;
  ticketsClosed: number;
  ticketsEscalatedSafely: number;
  mistakes: number;
  safetyViolations: number;
  warnings: number;
  score: number;
  hasTestedCable: boolean;
  testedCableStandard: 'T568A' | 'T568B' | null;
  cyberXp: number;
  cyberRankIndex: number;
  cyberIncidentsResolved: number;
  cyberEvidenceCollected: number;
  cyberVulnsFixed: number;
  cyberCorrectActions: number;
  cyberWrongActions: number;
  projectsCompleted: number;
  projectBonusPayIdr: number;
}

export type ShiftPhase = 'morning' | 'break' | 'afternoon' | 'overtime';

export type PhoneNotificationKind =
  | 'vip_ticket'
  | 'manager_complaint'
  | 'urgent_incident'
  | 'briefing'
  | 'overtime_crisis'
  | 'supervisor_checkin'
  | 'daily_report'
  | 'it_project'
  | 'office_comms';

export interface PhoneNotification {
  id: string;
  kind: PhoneNotificationKind;
  timestamp: string;
  sender: string;
  senderRole: LocalizedText;
  ticketId?: string;
  title: LocalizedText;
  body: LocalizedText;
  read: boolean;
}

export interface GameHandle {
  state: {
    screen: ScreenMode;
    score: number;
    reputation: number;
    supervisorTrust: number;
    careerTrack: CareerTrackId;
    rank: string;
    cyberRank: string;
    cyberXp: number;
    desktopOpen: boolean;
    room: string;
    officeTime: string;
    shiftPhase: ShiftPhase;
    dayNumber: number;
    workdayArchetype: string;
    workstationBooted: boolean;
    lunchBreakTaken: boolean;
    dailyReportSubmitted: boolean;
    supervisorCheckInActive: boolean;
    focusEnergy: number;
    incomingTickets: number;
    activeModal: string | null;
    inputMode?: string;
    ticketsClosed: number;
    projectsCompleted: number;
    activeProject: {
      id: string;
      title: string;
      stageIndex: number;
      totalStages: number;
      pct: number;
      deadline: string;
      risksTriggered: number;
    } | null;
    language: string;
    npcCount: number;
    colliderCount: number;
    unreadNotifications: number;
    officeCommsUnread?: number;
    activeCascadeId?: string | null;
    weather?: 'sunny' | 'overcast' | 'rain';
    phoneOpen: boolean;
    disasterActive: boolean;
    activeIncident: string | null;
    briefingStatus: string;
    dailyPriority: string | null;
    overtimeCrisis: {
      status: string;
      resolved: number;
      total: number;
      remainingMinutes: number;
      mistakes: number;
      overtimeBonusPayIdr: number;
      deadlineAt: string;
    };
    npcStates: Record<string, { state: NpcState; x: number; z: number }>;
    player: { x: number; y: number; z: number; yaw: number };
    graphicsPreset?: string;
    competenceStage?: string;
    learningHistoryCount?: number;
    labMasteredCount?: number;
    orientation?: 'landscape' | 'portrait';
    portraitOverlayVisible?: boolean;
    touchControlsEnabled?: boolean;
    perf?: {
      fps: number;
      drawCalls: number;
      triangles: number;
      pixelRatio: number;
      adaptiveTierOffset: number;
      visibleNpcs: number;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  teleportTo(roomOrDevice: string): void;
  openModal(kind: string, targetId: string): void;
  openDesktopApp?: (appId: string) => void;
  closeModal(): void;
  setLanguage(lang: LanguageCode): void;
  setWeather?: (weather: 'sunny' | 'overcast' | 'rain') => void;
  openTrainingLab?: () => void;
  openLearningHistory?: () => void;
  setGraphicsPreset?: (preset: 'low' | 'medium' | 'high' | 'custom') => void;
  getPerfStats?: () => Record<string, unknown>;
  testMove(dx: number, dz: number): { x: number; z: number; collided: boolean };
  spawnNextTicket?: () => string | null;
  togglePhone?: () => void;
  triggerTestNotification?: (kind: PhoneNotificationKind) => void;
  triggerOverheatDisaster?: () => void;
  triggerUrgentIncident?: () => string | null;
  openBriefing?: () => boolean;
  triggerOvertimeCrisis?: () => string[];
  setOfficeMinute?: (minute: number) => void;
  startNextWorkday?: () => void;
  openDailyReport?: () => void;
  triggerSupervisorCheckIn?: () => boolean;
  triggerNextProject?: () => string | null;
  openRepairWorkspace?: (deviceId?: string) => void;
  triggerInfraFault?: (scenario: string) => string | null;
  triggerCascadeChain?: (chainId: string) => string | null;
  setDevicePhysicalFault?: (deviceId: string, fault: string) => boolean;
  getPhysicalDeviceState?: (deviceId: string) => Record<string, unknown> | null;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
