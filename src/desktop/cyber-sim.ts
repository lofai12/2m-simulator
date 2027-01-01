import type {
  EndpointConnection,
  EndpointProcess,
  EventViewerEntry,
  ManagedEndpoint,
  VulnerabilityFinding,
} from './desktop-types';

export function createBaselineEventLogs(): Omit<EventViewerEntry, 'id'>[] {
  return [
    {
      timestamp: '08:00',
      channel: 'System',
      level: 'Info',
      eventId: '6005',
      source: 'EventLog',
      host: 'DC-01.nusantara.local',
      deviceId: 'finance_pc_01',
      user: 'SYSTEM',
      summary: {
        id: 'Layanan Event Log dimulai normal saat boot workstation domain.',
        en: 'The Event Log service started cleanly during domain boot.',
        ja: 'ドメイン起動時にイベントログサービスが正常に開始されました。',
        zh: '域主机启动期间事件日志服务已正常启动。',
      },
      detail: {
        id: 'Channel: System | EventID: 6005 | NusaOS 11 Telemetry Forwarder terhubung ke NusaSIEM (TLS 1.3).',
        en: 'Channel: System | EventID: 6005 | NusaOS 11 Telemetry Forwarder connected to NusaSIEM (TLS 1.3).',
        ja: 'Channel: System | EventID: 6005 | NusaOS 11 テレメトリ転送がNusaSIEMへ接続済み (TLS 1.3)。',
        zh: 'Channel: System | EventID: 6005 | NusaOS 11 遥测转发器已通过 TLS 1.3 连接至 NusaSIEM。',
      },
      suspicious: false,
      collectedAsEvidence: false,
    },
    {
      timestamp: '08:02',
      channel: 'Security',
      level: 'Info',
      eventId: '4624',
      source: 'Microsoft-Windows-Security-Auditing',
      host: 'FIN-PC-02',
      deviceId: 'finance_pc_02',
      user: 'rina.finance',
      sourceIp: '10.10.2.12',
      summary: {
        id: 'Login domain Kerberos berhasil (Type 2 Interactive, MFA terverifikasi).',
        en: 'Successful Kerberos domain logon (Type 2 Interactive, MFA verified).',
        ja: 'Kerberos ドメインログオン成功 (Type 2 対話式・MFA検証済み)。',
        zh: 'Kerberos 域登录成功（交互式 Type 2，已通过 MFA 验证）。',
      },
      detail: {
        id: 'Logon Type: 2 | Workstation: FIN-PC-02 | Source IP: 10.10.2.12 (VLAN 10 Finance) | Auth: Kerberos + MFA.',
        en: 'Logon Type: 2 | Workstation: FIN-PC-02 | Source IP: 10.10.2.12 (VLAN 10 Finance) | Auth: Kerberos + MFA.',
        ja: 'Logon Type: 2 | 端末: FIN-PC-02 | 送信元IP: 10.10.2.12 (VLAN 10) | 認証: Kerberos + MFA。',
        zh: 'Logon Type: 2 | 主机: FIN-PC-02 | 源 IP: 10.10.2.12 (VLAN 10 财务) | 认证: Kerberos + MFA。',
      },
      suspicious: false,
      collectedAsEvidence: false,
    },
    {
      timestamp: '08:05',
      channel: 'Application',
      level: 'Info',
      eventId: '1001',
      source: 'NusantaraERP',
      host: 'FIN-PC-03',
      deviceId: 'finance_pc_03',
      user: 'dewi.erp',
      processName: 'NusantaraERP.exe',
      pid: 2140,
      summary: {
        id: 'Klien NusantaraERP v5.4.2 terhubung ke server ERP internal (10.10.0.15).',
        en: 'NusantaraERP Client v5.4.2 connected to internal ERP server (10.10.0.15).',
        ja: 'NusantaraERP v5.4.2 が社内ERPサーバー (10.10.0.15) に接続しました。',
        zh: 'NusantaraERP 客户端 v5.4.2 已连接至内部 ERP 服务器 (10.10.0.15)。',
      },
      detail: {
        id: 'PID: 2140 | Signature: Valid (PT Nusantara Digital) | Dest: 10.10.0.15:443 (Internal VLAN).',
        en: 'PID: 2140 | Signature: Valid (PT Nusantara Digital) | Dest: 10.10.0.15:443 (Internal VLAN).',
        ja: 'PID: 2140 | 署名: 有効 | 宛先: 10.10.0.15:443 (社内VLAN)。',
        zh: 'PID: 2140 | 签名: 有效 (PT Nusantara Digital) | 目标: 10.10.0.15:443 (内网)。',
      },
      suspicious: false,
      collectedAsEvidence: false,
    },
    {
      timestamp: '08:07',
      channel: 'System',
      level: 'Warning',
      eventId: '7036',
      source: 'Service Control Manager',
      host: 'FIN-PC-01',
      deviceId: 'finance_pc_01',
      user: 'SYSTEM',
      summary: {
        id: 'Layanan Host Firewall (NusaFW) tercatat dalam status Nonaktif pada FIN-PC-01.',
        en: 'Host Firewall service (NusaFW) reported Stopped state on FIN-PC-01.',
        ja: 'FIN-PC-01 のホストファイアウォール (NusaFW) が停止状態と報告されました。',
        zh: 'FIN-PC-01 主机防火墙服务 (NusaFW) 报告为已停止状态。',
      },
      detail: {
        id: 'Config Drift Alert: Host Firewall & EDR Real-Time Shield tidak aktif. Segera periksa di Vulnerability & Config Audit.',
        en: 'Config Drift Alert: Host Firewall & EDR Real-Time Shield disabled. Review in Vulnerability & Config Audit.',
        ja: '構成ドリフト警告: ファイアウォールおよびEDRリアルタイム保護が無効です。脆弱性監査で確認してください。',
        zh: '配置偏移告警：主机防火墙与 EDR 实时防护已关闭。请在漏洞与配置审计中修复。',
      },
      suspicious: false,
      collectedAsEvidence: false,
    },
  ];
}

export function createBaselineProcesses(endpoints: ManagedEndpoint[]): EndpointProcess[] {
  const list: EndpointProcess[] = [];
  let seq = 1;
  for (const ep of endpoints) {
    const user = ep.ownerName.toLowerCase().replace(/\s+/g, '.');
    list.push({
      id: `PROC-${seq++}`,
      deviceId: ep.deviceId,
      hostname: ep.hostname,
      pid: 1020 + seq * 7,
      name: 'NusaShieldSvc.exe',
      user: 'SYSTEM',
      cpuPct: 2,
      memMb: 94,
      commandLine: 'C:\\Program Files\\NusaShield\\NusaShieldSvc.exe --sensor',
      signed: true,
      suspicious: false,
      status: 'Running',
    });
    list.push({
      id: `PROC-${seq++}`,
      deviceId: ep.deviceId,
      hostname: ep.hostname,
      pid: 1840 + seq * 11,
      name: 'explorer.exe',
      user,
      cpuPct: 3,
      memMb: 128,
      commandLine: 'C:\\NusaOS\\explorer.exe',
      signed: true,
      suspicious: false,
      status: 'Running',
    });
    if (ep.deviceId.startsWith('finance_')) {
      list.push({
        id: `PROC-${seq++}`,
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        pid: 2410 + seq * 5,
        name: 'NusantaraERP.exe',
        user,
        cpuPct: 8,
        memMb: 310,
        commandLine: 'C:\\Program Files\\NusantaraERP\\NusantaraERP.exe --tls',
        signed: true,
        suspicious: false,
        status: 'Running',
      });
    }
  }
  return list;
}

export function createBaselineConnections(endpoints: ManagedEndpoint[]): EndpointConnection[] {
  const list: EndpointConnection[] = [];
  let seq = 1;
  for (const ep of endpoints) {
    list.push({
      id: `CONN-${seq++}`,
      deviceId: ep.deviceId,
      hostname: ep.hostname,
      processName: 'NusaShieldSvc.exe',
      localPort: 50100 + seq,
      remoteIp: '10.10.0.53',
      remotePort: 443,
      domain: 'siem.nusantara.local',
      protocol: 'HTTPS',
      bytesOutKb: 18,
      suspicious: false,
      status: 'Active',
    });
    if (ep.deviceId.startsWith('finance_')) {
      list.push({
        id: `CONN-${seq++}`,
        deviceId: ep.deviceId,
        hostname: ep.hostname,
        processName: 'NusantaraERP.exe',
        localPort: 51200 + seq,
        remoteIp: '10.10.0.15',
        remotePort: 443,
        domain: 'erp.nusantara.local',
        protocol: 'HTTPS',
        bytesOutKb: 64,
        suspicious: false,
        status: 'Active',
      });
    }
  }
  return list;
}

export function createInitialVulnerabilities(): VulnerabilityFinding[] {
  return [
    {
      id: 'VULN-01',
      cveOrRule: 'CVE-2026-21409',
      title: {
        id: 'Patch Keamanan Kritis SMB/OS Belum Terpasang (FIN-PC-03)',
        en: 'Critical SMB/OS Security Rollup Missing (FIN-PC-03)',
        ja: '重要なSMB/OSセキュリティパッチ未適用 (FIN-PC-03)',
        zh: '缺少关键 SMB/OS 安全补丁 (FIN-PC-03)',
      },
      description: {
        id: 'Workstation Finance FIN-PC-03 tertinggal patch keamanan kritis yang rentan terhadap eksekusi kode jarak jauh (RCE) di jaringan internal.',
        en: 'Finance workstation FIN-PC-03 is missing a critical OS security rollup vulnerable to internal network RCE.',
        ja: '経理端末 FIN-PC-03 に重要なOSセキュリティパッチが未適用で、社内RCEの脆弱性があります。',
        zh: '财务主机 FIN-PC-03 缺少关键系统安全补丁，存在内网远程代码执行 (RCE) 风险。',
      },
      category: 'patch',
      severity: 'Critical',
      deviceId: 'finance_pc_03',
      hostname: 'FIN-PC-03',
      remediationLabel: {
        id: 'Deploy Critical Patch',
        en: 'Deploy Critical Patch',
        ja: '重要パッチ適用',
        zh: '部署关键补丁',
      },
      status: 'Open',
      xpReward: 14,
      repReward: 6,
    },
    {
      id: 'VULN-02',
      cveOrRule: 'CFG-FW-3389',
      title: {
        id: 'Port Berisiko TCP/3389 (RDP) Terbuka pada MKT-PC-01',
        en: 'Risky Port TCP/3389 (RDP) Exposed on MKT-PC-01',
        ja: '危険なポート TCP/3389 (RDP) が開放中 (MKT-PC-01)',
        zh: '高危端口 TCP/3389 (RDP) 对外暴露 (MKT-PC-01)',
      },
      description: {
        id: 'Port RDP 3389 terbuka tanpa pembatasan VLAN sehingga rawan brute-force & lateral movement.',
        en: 'RDP port 3389 is exposed without VLAN restriction, risking brute-force and lateral movement.',
        ja: 'RDPポート3389がVLAN制限なしで開放されており、総当たり攻撃のリスクがあります。',
        zh: 'RDP 3389 端口未做 VLAN 访问限制，易遭暴力破解与横向移动攻击。',
      },
      category: 'ports',
      severity: 'High',
      deviceId: 'marketing_pc_01',
      hostname: 'MKT-PC-01',
      remediationLabel: {
        id: 'Tutup Port & Terapkan Firewall',
        en: 'Close Port & Enforce Firewall',
        ja: 'ポート閉鎖・FW適用',
        zh: '关闭端口并启用防火墙规则',
      },
      status: 'Open',
      xpReward: 12,
      repReward: 5,
    },
    {
      id: 'VULN-03',
      cveOrRule: 'IAM-MFA-004',
      title: {
        id: 'Kredensial Lemah & MFA Nonaktif pada Akun fajar.hrd (HRD-PC-02)',
        en: 'Weak Password Policy & MFA Disabled for fajar.hrd (HRD-PC-02)',
        ja: 'fajar.hrd の弱いパスワードとMFA無効 (HRD-PC-02)',
        zh: 'fajar.hrd 存在弱口令策略且未启用 MFA (HRD-PC-02)',
      },
      description: {
        id: 'Akun HR Admin fajar.hrd masih memakai sandi default tanpa Multi-Factor Authentication (MFA).',
        en: 'HR Admin account fajar.hrd still uses a weak/default password policy with MFA disabled.',
        ja: '人事管理者アカウント fajar.hrd がMFA無効かつ弱いパスワード設定のままです。',
        zh: '人事管理员账号 fajar.hrd 仍使用默认弱口令且未开启多因素认证 (MFA)。',
      },
      category: 'credentials',
      severity: 'High',
      deviceId: 'hrd_pc_02',
      hostname: 'HRD-PC-02',
      remediationLabel: {
        id: 'Aktifkan MFA & Kebijakan Sandi',
        en: 'Enforce MFA & Strong Policy',
        ja: 'MFA有効化・ポリシー強化',
        zh: '强制启用 MFA 与强密码策略',
      },
      status: 'Open',
      xpReward: 12,
      repReward: 5,
    },
    {
      id: 'VULN-04',
      cveOrRule: 'EDR-SHIELD-OFF',
      title: {
        id: 'Host Firewall & EDR Real-Time Shield Nonaktif (FIN-PC-01)',
        en: 'Host Firewall & EDR Real-Time Shield Disabled (FIN-PC-01)',
        ja: 'ホストFWとEDRリアルタイム保護が無効 (FIN-PC-01)',
        zh: '主机防火墙与 EDR 实时防护被禁用 (FIN-PC-01)',
      },
      description: {
        id: 'Proteksi real-time NusaShield dan firewall lokal pada FIN-PC-01 dimatikan, meninggalkan celah serangan langsung.',
        en: 'NusaShield real-time shield and local firewall are turned off on FIN-PC-01, leaving the host exposed.',
        ja: 'FIN-PC-01 のリアルタイム保護とファイアウォールが停止しており、攻撃に無防備です。',
        zh: 'FIN-PC-01 的 NusaShield 实时防护与本地防火墙处于关闭状态，存在直接暴露风险。',
      },
      category: 'protection',
      severity: 'Critical',
      deviceId: 'finance_pc_01',
      hostname: 'FIN-PC-01',
      remediationLabel: {
        id: 'Aktifkan Firewall & EDR Shield',
        en: 'Re-enable Firewall & EDR',
        ja: 'FW・EDR保護を再有効化',
        zh: '重新启用防火墙与 EDR 防护',
      },
      status: 'Open',
      xpReward: 14,
      repReward: 6,
    },
    {
      id: 'VULN-05',
      cveOrRule: 'CFG-SMB-V1',
      title: {
        id: 'Protokol Lawas SMBv1 (TCP/445) Masih Aktif (MKT-PC-03)',
        en: 'Legacy SMBv1 Protocol Enabled (MKT-PC-03)',
        ja: '旧プロトコル SMBv1 が有効のまま (MKT-PC-03)',
        zh: '旧版高危协议 SMBv1 仍处于启用状态 (MKT-PC-03)',
      },
      description: {
        id: 'SMBv1 rentan terhadap worm ransomware jaringan lokal. Nonaktifkan dan paksa SMBv3 terenkripsi.',
        en: 'SMBv1 is vulnerable to lateral ransomware worms. Disable it and enforce encrypted SMBv3.',
        ja: 'SMBv1はランサムウェアの横展開に脆弱です。無効化してSMBv3を強制してください。',
        zh: 'SMBv1 易受内网勒索蠕虫利用，应禁用并强制使用加密的 SMBv3。',
      },
      category: 'ports',
      severity: 'Medium',
      deviceId: 'marketing_pc_03',
      hostname: 'MKT-PC-03',
      remediationLabel: {
        id: 'Nonaktifkan SMBv1',
        en: 'Disable Legacy SMBv1',
        ja: 'SMBv1を無効化',
        zh: '禁用 SMBv1 协议',
      },
      status: 'Open',
      xpReward: 10,
      repReward: 4,
    },
  ];
}

export {
  ALL_DYNAMIC_SCENARIOS,
  INCIDENT_CHAIN_TEMPLATES,
  SCENARIO_CATALOG,
  buildSecurityIncidentBundle,
  createInitialChainSpec,
  getNextChainStagePreset,
  pickNextDynamicScenario,
  type ChainSpec,
  type EndpointConfigTamper,
  type IncidentBundle,
  type ScenarioCatalogEntry,
} from './cyber-generator';

