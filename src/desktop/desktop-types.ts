import type { LocalizedText } from '../types';

export type DesktopAppId =
  | 'ticketing'
  | 'office_comms'
  | 'remote'
  | 'network'
  | 'hardware'
  | 'inventory'
  | 'server_admin'
  | 'sysadmin'
  | 'security_dash'
  | 'siem'
  | 'endpoint'
  | 'incident_resp'
  | 'event_viewer'
  | 'files'
  | 'daily_report'
  | 'projects'
  | 'training_lab'
  | 'learning_history';

export type DesktopAppCategory = 'it' | 'cyber' | 'system';

export interface DesktopAppMeta {
  id: DesktopAppId;
  category: DesktopAppCategory;
  titleKey: string;
  shortKey: string;
  accent: string;
  defaultW: number;
  defaultH: number;
}

export interface DesktopWindowState {
  id: DesktopAppId;
  open: boolean;
  minimized: boolean;
  maximized: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
}

export interface DesktopNotification {
  id: string;
  appId: DesktopAppId;
  title: string;
  body: string;
  time: string;
  severity: 'info' | 'success' | 'warn' | 'critical';
  read: boolean;
}

export interface ManagedUserAccount {
  id: string;
  username: string;
  fullName: string;
  department: LocalizedText;
  role: string;
  pcHostname: string;
  deviceId: string;
  status: 'Active' | 'Locked' | 'Expired';
  groups: string[];
  mfaEnabled: boolean;
  lastLogin: string;
}

export interface ManagedEndpoint {
  deviceId: string;
  hostname: string;
  ip: string;
  mac: string;
  vlan: string;
  switchPort: number;
  ownerName: string;
  department: LocalizedText;
  osVersion: string;
  patchStatus: 'Up-to-Date' | 'Pending Update' | 'Critical Patch';
  antivirusStatus: 'Protected' | 'Alert' | 'Scanning' | 'Isolated';
  firewallEnabled: boolean;
  edrRealTimeEnabled: boolean;
  openRiskyPorts: string[];
  compliant: boolean;
  isolated: boolean;
  cpuPct: number;
  ramPct: number;
  tempC: number;
  storageHealthPct: number;
  online: boolean;
}

export interface RemoteSessionState {
  targetDeviceId: string | null;
  status: 'idle' | 'requesting' | 'connected';
  permissionApproved: boolean;
  startedAt: string | null;
  activityLog: Array<{ time: string; text: string }>;
}

export interface SiemLogEntry {
  id: string;
  timestamp: string;
  eventId: string;
  category: 'auth' | 'network' | 'malware' | 'policy';
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  sourceIp: string;
  targetHost: string;
  targetDeviceId: string;
  user: string;
  summary: LocalizedText;
  flagged: boolean;
  incidentId?: string;
}

export type EventLogChannel = 'Security' | 'System' | 'Application';
export type EventLogLevel = 'Info' | 'Warning' | 'Error' | 'Critical';

export interface EventViewerEntry {
  id: string;
  timestamp: string;
  channel: EventLogChannel;
  level: EventLogLevel;
  eventId: string;
  source: string;
  host: string;
  deviceId: string;
  user: string;
  sourceIp?: string;
  processName?: string;
  pid?: number;
  sha256?: string;
  summary: LocalizedText;
  detail: LocalizedText;
  suspicious: boolean;
  collectedAsEvidence: boolean;
  incidentId?: string;
}

export interface EndpointProcess {
  id: string;
  deviceId: string;
  hostname: string;
  pid: number;
  name: string;
  user: string;
  cpuPct: number;
  memMb: number;
  commandLine: string;
  signed: boolean;
  suspicious: boolean;
  status: 'Running' | 'Terminated';
  incidentId?: string;
}

export interface EndpointConnection {
  id: string;
  deviceId: string;
  hostname: string;
  processName: string;
  localPort: number;
  remoteIp: string;
  remotePort: number;
  domain: string;
  protocol: 'TCP' | 'UDP' | 'HTTPS' | 'SMB' | 'RDP';
  bytesOutKb: number;
  suspicious: boolean;
  status: 'Active' | 'Blocked';
  incidentId?: string;
}

export interface MalwareFinding {
  id: string;
  deviceId: string;
  hostname: string;
  threatName: string;
  filePath: string;
  sha256?: string;
  severity: 'Medium' | 'High' | 'Critical';
  detectedAt: string;
  status: 'Active' | 'Quarantined' | 'Removed';
  incidentId?: string;
}

export interface PersistenceArtifact {
  id: string;
  deviceId: string;
  hostname: string;
  kind: 'scheduled_task' | 'registry_run' | 'usb_device' | 'rogue_service' | 'inbox_rule' | 'cloud_acl' | 'rmm_agent';
  name: string;
  location: string;
  detail: LocalizedText;
  suspicious: boolean;
  status: 'Active' | 'Removed';
  incidentId?: string;
}

export type CyberScenarioId =
  | 'phishing_cred'
  | 'bec_wire_fraud'
  | 'bruteforce_rdp'
  | 'password_spraying'
  | 'account_takeover'
  | 'suspicious_login'
  | 'malware_invoice'
  | 'powershell_obfuscated'
  | 'ransomware_sim'
  | 'privilege_escalation'
  | 'insider_threat'
  | 'c2_exfil_hr'
  | 'rogue_device'
  | 'arp_spoofing'
  | 'dns_hijacking'
  | 'port_scanning'
  | 'ddos_sim'
  | 'webapp_attack'
  | 'sec_misconfig'
  | 'lateral_erp'
  | 'unauth_remote_access'
  | 'vpn_compromise'
  | 'suspicious_usb'
  | 'shadow_it_saas'
  | 'cloud_storage_misconfig'
  | 'malware_persistence'
  | 'false_positive'
  | 'ticket_linked';

export type CyberDifficulty = 'L1' | 'L2' | 'L3';
export type CyberUrgency = 'Low' | 'Medium' | 'High' | 'Critical';

export interface IncidentChainContext {
  originHost: string;
  originUser: string;
  attackerIp: string;
  attackerDomain: string;
}

export interface IncidentRootCauseOption {
  id: string;
  label: LocalizedText;
  correct: boolean;
}

export interface SecurityIncidentCase {
  id: string;
  code: string;
  preset: CyberScenarioId;
  categoryLabel: LocalizedText;
  title: LocalizedText;
  summary: LocalizedText;
  initialAlert: LocalizedText;
  earlyIndicators: LocalizedText[];
  attackStages: LocalizedText[];
  currentStageIndex: number;
  spreadTimerSec: number;
  spreadIntervalSec: number;
  spreadCount: number;
  spreadHosts: string[];
  lateResponseImpact: LocalizedText;
  recoveryPath: LocalizedText;
  assessedSeverity: 'Low' | 'Medium' | 'High' | 'Critical' | null;
  reinfectedCount: number;
  postIncidentReport: string;
  severity: 'Medium' | 'High' | 'Critical';
  urgency: CyberUrgency;
  difficulty: CyberDifficulty;
  targetDeviceId: string;
  affectedHost: string;
  affectedUser: string;
  sourceIp: string;
  scopeAssets: string[];
  iocs: string[];
  openedAt: string;
  linkedTicketId?: string;
  status: 'Open' | 'Investigating' | 'Contained' | 'Escalated' | 'Resolved' | 'DismissedFP';
  isFalsePositive: boolean;
  recommendEscalate: boolean;
  requiresQuarantine: boolean;
  requiresIpBlock: boolean;
  requiresAccountLock: boolean;
  requiresProcessKill: boolean;
  requiresIsolate: boolean;
  requiresPersistenceRemoval: boolean;
  requiresConfigFix: boolean;
  requiresDeepScan: boolean;
  recoveryValidated: boolean;
  minEvidenceCount: number;
  chainId?: string;
  chainStage?: number;
  chainTotal?: number;
  nextChainPreset?: CyberScenarioId;
  chainContext?: IncidentChainContext;
  rootCauseOptions: IncidentRootCauseOption[];
  selectedRootCauseId: string | null;
  rootCauseVerified: boolean;
  mistakesCount: number;
  steps: {
    investigated: boolean;
    evidenceCollected: boolean;
    hostIdentified: boolean;
    endpointIsolated: boolean;
    remediated: boolean;
    documented: boolean;
  };
  evidenceIds: string[];
  timeline: Array<{ time: string; text: string }>;
  resolutionNote: string;
}

export interface VulnerabilityFinding {
  id: string;
  cveOrRule: string;
  title: LocalizedText;
  description: LocalizedText;
  category: 'patch' | 'credentials' | 'ports' | 'protection';
  severity: 'Medium' | 'High' | 'Critical';
  deviceId: string;
  hostname: string;
  remediationLabel: LocalizedText;
  status: 'Open' | 'Remediated';
  xpReward: number;
  repReward: number;
}

export interface CyberPivotTarget {
  host?: string;
  deviceId?: string;
  search?: string;
  incidentId?: string;
  channel?: EventLogChannel | 'All';
  edrTab?: 'detections' | 'processes' | 'connections' | 'config';
}

export interface SoftwareCatalogItem {
  id: string;
  name: string;
  version: string;
  category: string;
  license: string;
  installedOnCount: number;
  updateAvailable: boolean;
}

export type VirtualFileFolder =
  | 'IT_SOP'
  | 'Logs'
  | 'Network_Configs'
  | 'Tickets'
  | 'Security_Evidence';

export interface VirtualFileItem {
  id: string;
  folder: VirtualFileFolder;
  name: string;
  size: string;
  modified: string;
  kind: 'doc' | 'cfg' | 'log' | 'ticket' | 'evidence';
  content: LocalizedText;
  relatedApp?: DesktopAppId;
  relatedTicketId?: string;
  relatedIncidentId?: string;
  dynamic?: boolean;
}

