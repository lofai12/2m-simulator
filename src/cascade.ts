import type { DeviceManager } from './devices';
import type { InfrastructureSystem } from './infrastructure';
import type { OfficePhysicalSystem } from './hardware/office-physical';
import type { OfficeCommsSystem } from './office-comms';
import type { DesktopOSState } from './desktop/desktop-state';
import type { LocalizedText } from './types';

export type CascadeChainId =
  | 'ups_switch_cascade'
  | 'dns_erp_cascade'
  | 'phishing_account_cascade'
  | 'recurring_hw_misdiag';

export interface CascadeStep {
  id: string;
  label: LocalizedText;
  done: boolean;
}

export interface ActiveCascadeChain {
  id: CascadeChainId;
  code: string;
  title: LocalizedText;
  rootCauseSummary: LocalizedText;
  affectedDepartments: LocalizedText;
  affectedDeviceIds: string[];
  startedAt: string;
  resolved: boolean;
  repReward: number;
  steps: CascadeStep[];
}

/**
 * Cascading / Chained Office Incident System:
 * Connects physical hardware, Server Room infrastructure, NusaOS tools,
 * and Office Communications (NusaComms) so one root cause triggers multiple
 * visible symptoms across departments until the true root cause is resolved.
 */
export class CascadeIncidentSystem {
  public active: ActiveCascadeChain | null = null;
  public completedIds = new Set<CascadeChainId>();
  private nextAutoTriggerSec = 140;
  private seq = 1;

  reset(): void {
    this.active = null;
    this.completedIds.clear();
    this.nextAutoTriggerSec = 135;
    this.seq = 1;
  }

  triggerChain(
    chainId: CascadeChainId,
    officeTime: string,
    deps: {
      devices: DeviceManager;
      infra: InfrastructureSystem;
      physical: OfficePhysicalSystem;
      comms: OfficeCommsSystem;
      desktop: DesktopOSState;
    },
  ): ActiveCascadeChain | null {
    if (this.active && !this.active.resolved) return this.active;
    const code = `CHN-${String(this.seq++).padStart(2, '0')}`;

    if (chainId === 'ups_switch_cascade') {
      // Root cause: Rack C UPS breaker trips + SFP fiber link drops -> Finance & Marketing PCs lose connectivity
      deps.infra.triggerScenario('ups_battery_fault', officeTime);
      deps.physical.injectFault('finance_pc_01', 'lan_unplugged');

      deps.comms.pushChat({
        channel: 'finance',
        senderId: 'pak_hendra',
        senderName: 'Pak Hendra',
        senderRole: { id: 'Spesialis Pajak', en: 'Tax Specialist' },
        timestamp: officeTime,
        relatedCascadeId: chainId,
        text: {
          id: '🚨 URGENT! Internet di meja Finance 01 & 03 mendadak putus barengan! Tadi sempat dengar bunyi "beep" panjang dari arah Ruang Server!',
          en: '🚨 URGENT! Finance desks 01 & 03 just dropped off the network together! Heard a long beep coming from the Server Room!',
          ja: '🚨 緊急！経理部01と03のネットが同時に落ちました！サーバールームから長いビープ音が聞こえました！',
          zh: '🚨 紧急！财务部 01 和 03 工位同时断网了！刚才好像听见机房传来长鸣警报声！',
        },
        replyOptions: [
          {
            id: 'chn_ups_ack',
            label: { id: 'Siap Pak Hendra, saya segera lacak UPS & Switch di Ruang Server', en: 'On it Pak Hendra, tracing UPS & Switch in Server Room now', ja: '了解、サーバールームのUPSとスイッチを確認します', zh: '收到，我马上排查机房 UPS 和核心交换机' },
            tone: 'helpful',
            npcFollowUp: {
              id: 'Oke terima kasih cepat tanggap! Tolong kabari kalau jaringan sudah naik lagi ya.',
              en: 'Thanks for jumping on it! Let us know once the network is back.',
            },
            repDelta: 2,
            trustDelta: 5,
          },
        ],
      });

      this.active = {
        id: chainId,
        code,
        title: {
          id: 'Gangguan Berantai: Alarm UPS Ruang Server & Putus LAN Finance',
          en: 'Cascading Fault: Server Room UPS Alarm & Finance LAN Drop',
          ja: '連鎖障害：機房UPSアラームと経理部LAN切断',
          zh: '连锁故障：机房 UPS 告警引发财务部断网',
        },
        rootCauseSummary: {
          id: 'Breaker/baterai UPS Rack C bermasalah memicu gangguan uplink + kabel LAN Meja Finance #01 terlepas saat pengecekan panik.',
          en: 'Rack C UPS fault triggered an uplink interruption + Finance #01 LAN cable came loose during frantic desk checks.',
        },
        affectedDepartments: { id: 'Finance & Ruang Server', en: 'Finance & Server Room' },
        affectedDeviceIds: ['srv_rack_power', 'finance_pc_01'],
        startedAt: officeTime,
        resolved: false,
        repReward: 12,
        steps: [
          {
            id: 'fix_ups',
            label: {
              id: 'Pulihkan UPS 3000VA di Rack C (Ruang Server)',
              en: 'Restore Rack C 3000VA UPS (Server Room)',
              ja: 'ラックCのUPS 3000VAを復旧（サーバールーム）',
              zh: '修复机房 C 机柜 UPS 3000VA 故障',
            },
            done: false,
          },
          {
            id: 'fix_fin_lan',
            label: {
              id: 'Pasang kembali kabel LAN RJ45 di Meja Finance #01',
              en: 'Reseat LAN RJ45 cable at Finance Desk #01',
              ja: '経理デスク01のLANケーブルを再接続',
              zh: '重新插紧财务部 01 工位的 RJ45 网线',
            },
            done: false,
          },
        ],
      };
      return this.active;
    }

    if (chainId === 'dns_erp_cascade') {
      deps.infra.triggerScenario('dns_service_down', officeTime);

      deps.comms.pushEmail({
        fromId: 'mbak_dewi',
        fromName: 'Mbak Dewi',
        fromEmail: 'dewi.erp@nusantaradigital.co.id',
        department: { id: 'Finance', en: 'Finance' },
        timestamp: officeTime,
        relatedCascadeId: chainId,
        subject: {
          id: '[URGENT] NusantaraERP & Portal Pajak Gagal Resolve Domain (NXDOMAIN)',
          en: '[URGENT] NusantaraERP & Tax Portal Failing DNS Resolution',
          ja: '[緊急] NusantaraERPと税務ポータルが名前解決エラー',
          zh: '[紧急] NusantaraERP 与税务门户域名无法解析',
        },
        body: {
          id: 'Halo IT,\n\nSaya dan Pak Hendra sama-sama tidak bisa membuka app.nusantara.local maupun portal pajak, padahal ping ke IP 10.10.0.15 masih nyambung! Tolong cek DNS Server di DC-01 ya.\n\n- Dewi',
          en: 'Hi IT,\n\nBoth Pak Hendra and I cannot open app.nusantara.local or the tax portal, even though pinging IP 10.10.0.15 still responds! Please check the DNS Service on DC-01.\n\n- Dewi',
        },
        tag: 'complaint',
        replyOptions: [
          {
            id: 'chn_dns_ack',
            label: { id: 'Terdeteksi gejala DNS! Saya cek DC-01 di Konsol Server Admin', en: 'DNS symptom confirmed! Checking DC-01 in Server Admin Console', ja: 'DNS異常を確認！サーバー管理コンソールでDC-01を調査します', zh: '已定位为 DNS 症状！立即在服务器管理控制台排查 DC-01' },
            tone: 'helpful',
            npcFollowUp: {
              id: 'Wah mantap langsung ketemu arah diagnosanya! Ditunggu ya Mas.',
              en: 'Awesome, glad you spotted the root cause direction fast!',
            },
            repDelta: 2,
            trustDelta: 5,
          },
        ],
      });

      this.active = {
        id: chainId,
        code,
        title: {
          id: 'Gangguan Berantai: Layanan DNS DC-01 Mati Memblokir ERP Lintas Divisi',
          en: 'Cascading Fault: DC-01 DNS Outage Blocking Internal ERP Apps',
          ja: '連鎖障害：DC-01 DNS停止により社内ERP接続不能',
          zh: '连锁故障：DC-01 DNS 服务中断导致多部门 ERP 无法访问',
        },
        rootCauseSummary: {
          id: 'Layanan Internal DNS pada Domain Controller DC-01 berhenti — semua workstation gagal resolve domain internal.',
          en: 'Internal DNS service on Domain Controller DC-01 stopped — all workstations fail to resolve internal hostnames.',
        },
        affectedDepartments: { id: 'Finance, HRD & Marketing', en: 'Finance, HRD & Marketing' },
        affectedDeviceIds: ['srv_rack_compute', 'finance_pc_01', 'finance_pc_03'],
        startedAt: officeTime,
        resolved: false,
        repReward: 12,
        steps: [
          {
            id: 'fix_dns_dc01',
            label: {
              id: 'Restart layanan Internal DNS di DC-01 (Konsol Server Admin / Rack A)',
              en: 'Restart Internal DNS service on DC-01 (Server Admin / Rack A)',
              ja: 'DC-01のDNSサービスを再起動（サーバー管理 / ラックA）',
              zh: '在服务器管理控制台或 A 机柜重启 DC-01 的 DNS 服务',
            },
            done: false,
          },
        ],
      };
      return this.active;
    }

    if (chainId === 'phishing_account_cascade') {
      const inc = deps.desktop.spawnSecurityIncident('phishing_cred', officeTime);
      deps.comms.pushEmail({
        fromId: 'mas_fajar',
        fromName: 'Mas Fajar',
        fromEmail: 'fajar.hrd@nusantaradigital.co.id',
        department: { id: 'HRD', en: 'HRD' },
        timestamp: officeTime,
        relatedCascadeId: chainId,
        isPhishingSuspicious: true,
        subject: {
          id: 'Fwd: [MENCURIGAKAN] Verifikasi Akun Payroll — Link Login Aneh',
          en: 'Fwd: [SUSPICIOUS] Payroll Account Verify — Weird Login Link',
          ja: 'Fwd: [不審メール] 給与アカウント確認の怪しいリンク',
          zh: '转发：[可疑邮件] 薪资账号验证——异常登录链接',
        },
        body: {
          id: 'Mas IT, maaf banget kayaknya tadi saya sempat klik link "nusantara-payroll-verify.xyz" dan masukin sandi kantor... Sekarang ada notif login aneh! Tolong bantu cek di SIEM / Incident Response ya!',
          en: 'Hey IT, I think I accidentally clicked "nusantara-payroll-verify.xyz" and typed my office password... Now I am seeing weird login alerts! Please investigate in SIEM / Incident Response!',
        },
        tag: 'security_alert',
        replyOptions: [
          {
            id: 'chn_phish_lock',
            label: { id: 'Jangan login dulu! Saya investigasi di SIEM & amankan akun di SOC IR', en: 'Stop logging in! Investigating in SIEM & securing account in SOC IR', ja: 'ログイン停止して！SIEMとSOC IRで直ちに調査・隔離します', zh: '先别登录！我马上在 SIEM 和 SOC IR 中调查并锁定账号' },
            tone: 'escalate',
            npcFollowUp: {
              id: 'Siap Mas, saya lepas tangan dari keyboard dulu. Makasih banyak!',
              en: 'Got it, hands off the keyboard. Thanks a ton!',
            },
            repDelta: 3,
            trustDelta: 5,
          },
        ],
      });

      this.active = {
        id: chainId,
        code,
        title: {
          id: `Insiden Berantai Siber: Phishing HRD → Akun Terkompromi (${inc.code})`,
          en: `Cascading Cyber Incident: HRD Phishing → Account Compromise (${inc.code})`,
          ja: `連鎖サイバー事案：フィッシング→アカウント侵害 (${inc.code})`,
          zh: `连锁安全事件：钓鱼邮件导致账号失陷 (${inc.code})`,
        },
        rootCauseSummary: {
          id: `Email phishing memicu kredensial bocor dan alert SIEM/EDR (${inc.code}). Kumpulkan bukti & selesaikan di Incident Response.`,
          en: `Phishing email led to credential theft and SIEM/EDR alerts (${inc.code}). Gather evidence & resolve in Incident Response.`,
        },
        affectedDepartments: { id: 'HRD & SOC Security', en: 'HRD & SOC Security' },
        affectedDeviceIds: [inc.targetDeviceId],
        startedAt: officeTime,
        resolved: false,
        repReward: 15,
        steps: [
          {
            id: 'resolve_soc_phish',
            label: {
              id: `Tangani & tutup kasus ${inc.code} di aplikasi Incident Response (NusaOS)`,
              en: `Contain & resolve ${inc.code} in Incident Response (NusaOS)`,
              ja: `Incident Responseで ${inc.code} を封じ込め・解決`,
              zh: `在 NusaOS 安全事件响应应用中处置并关闭 ${inc.code}`,
            },
            done: false,
          },
        ],
      };
      return this.active;
    }

    // recurring_hw_misdiag
    deps.physical.injectFault('marketing_pc_01', 'fan_dusty');
    deps.physical.injectFault('marketing_pc_01', 'display_loose');
    deps.comms.pushChat({
      channel: 'marketing',
      senderId: 'mbak_nadia',
      senderName: 'Mbak Nadia',
      senderRole: { id: 'Media Sosial', en: 'Social Media' },
      timestamp: officeTime,
      relatedCascadeId: chainId,
      text: {
        id: 'Aduh PC Marketing #01 mati sendiri lagi untuk kedua kalinya! Kemarin katanya cuma aplikasi berat, tapi casing-nya panas banget & kabel layar sempat kendor!',
        en: 'Ugh Marketing PC #01 shut down by itself a second time! Yesterday someone blamed heavy apps, but the tower is scorching hot & display cable is loose!',
        ja: 'マーケPC01がまた勝手に落ちた！ソフトのせいって言われたけど本体すごく熱いし映像線も緩いよ！',
        zh: '市场部 01 号电脑又自动关机了！昨天还以为是软件太卡，但机箱烫得吓人而且显示线也松了！',
      },
      relatedDeviceId: 'marketing_pc_01',
    });

    this.active = {
      id: chainId,
      code,
      title: {
        id: 'Salah Diagnosa Berulang: Overheat Fisik & Kabel Display Marketing #01',
        en: 'Recurring Misdiagnosis: Physical Overheat & Loose Display on Marketing #01',
        ja: '誤診再発：マーケPC01の物理過熱＆映像ケーブル緩み',
        zh: '反复误诊：市场部 01 物理过热与显示线松动',
      },
      rootCauseSummary: {
        id: 'Gejala tampak seperti crash aplikasi, tetapi akar masalahnya adalah kipas CPU penuh debu (overheat) dan kabel HDMI kendor di Meja Marketing #01.',
        en: 'Appeared like an app crash, but the real root cause is a dusty overheating CPU fan and loose HDMI cable at Marketing Desk #01.',
      },
      affectedDepartments: { id: 'Marketing', en: 'Marketing' },
      affectedDeviceIds: ['marketing_pc_01'],
      startedAt: officeTime,
      resolved: false,
      repReward: 10,
      steps: [
        {
          id: 'fix_mkt_display',
          label: {
            id: 'Pasang rapat kabel Display di Meja Marketing #01',
            en: 'Reseat Display cable at Marketing Desk #01',
            ja: 'マーケ席01の映像ケーブルを差し直す',
            zh: '插紧市场部 01 工位显示器视频线',
          },
          done: false,
        },
        {
          id: 'fix_mkt_fan',
          label: {
            id: 'Buka casing & bersihkan kipas CPU berdebu di Meja Marketing #01',
            en: 'Open side panel & clean dusty CPU fan on Marketing #01',
            ja: 'サイドパネルを開けてマーケPC01のCPUファンを清掃',
            zh: '打开侧板清理市场部 01 积灰 CPU 风扇',
          },
          done: false,
        },
      ],
    };
    return this.active;
  }

  /**
   * Evaluates live world/infra/physical/SOC state to check if the active cascade
   * steps and root cause are resolved. Also organically triggers a cascade once
   * per shift if the office is open and quiet enough.
   */
  update(
    dt: number,
    officeOpen: boolean,
    isLunchBreak: boolean,
    officeTime: string,
    deps: {
      devices: DeviceManager;
      infra: InfrastructureSystem;
      physical: OfficePhysicalSystem;
      comms: OfficeCommsSystem;
      desktop: DesktopOSState;
    },
  ): { justResolved: ActiveCascadeChain | null; justTriggered: ActiveCascadeChain | null } {
    let justResolved: ActiveCascadeChain | null = null;
    let justTriggered: ActiveCascadeChain | null = null;

    if (this.active && !this.active.resolved) {
      const ch = this.active;
      if (ch.id === 'ups_switch_cascade') {
        ch.steps[0].done = deps.infra.ups.batteryHealthy && !deps.infra.ups.breakerTripped;
        ch.steps[1].done = deps.physical.getWorkstation('finance_pc_01')?.lanCablePlugged === true;
      } else if (ch.id === 'dns_erp_cascade') {
        ch.steps[0].done = deps.infra.isDnsHealthy();
      } else if (ch.id === 'phishing_account_cascade') {
        const hasOpenPhish = deps.desktop.securityIncidents.some(
          (i) => i.preset === 'phishing_cred' && i.status !== 'Resolved' && i.status !== 'Escalated' && i.status !== 'DismissedFP',
        );
        ch.steps[0].done = !hasOpenPhish;
      } else if (ch.id === 'recurring_hw_misdiag') {
        const ws = deps.physical.getWorkstation('marketing_pc_01');
        ch.steps[0].done = Boolean(ws?.displayCablePlugged);
        ch.steps[1].done = Boolean(ws?.fanClean);
      }

      if (ch.steps.every((s) => s.done)) {
        ch.resolved = true;
        this.completedIds.add(ch.id);
        justResolved = ch;
        deps.comms.pushChat({
          channel: 'it_internal',
          senderId: 'mas_arif',
          senderName: 'Mas Arif',
          senderRole: { id: 'Senior IT Support', en: 'Senior IT Support' },
          timestamp: officeTime,
          text: {
            id: `Mantap! Akar masalah berantai ${ch.code} berhasil dituntaskan. Semua layanan terdampak kembali stabil (+${ch.repReward} REP).`,
            en: `Solid root-cause work! Cascading incident ${ch.code} resolved and affected services are back online (+${ch.repReward} REP).`,
            ja: `ナイス！連鎖障害 ${ch.code} の根本原因を解決しました（+${ch.repReward} REP）。`,
            zh: `干得漂亮！连锁故障 ${ch.code} 根因已排除，受影响业务全部恢复（+${ch.repReward} REP）。`,
          },
        });
      }
      return { justResolved, justTriggered };
    }

    if (officeOpen && !isLunchBreak && (!this.active || this.active.resolved)) {
      this.nextAutoTriggerSec -= dt;
      if (this.nextAutoTriggerSec <= 0) {
        this.nextAutoTriggerSec = 240;
        const pool: CascadeChainId[] = [
          'dns_erp_cascade',
          'ups_switch_cascade',
          'recurring_hw_misdiag',
          'phishing_account_cascade',
        ].filter((id) => !this.completedIds.has(id as CascadeChainId)) as CascadeChainId[];
        if (pool.length > 0) {
          const pick = pool[Math.floor(Math.random() * pool.length)];
          justTriggered = this.triggerChain(pick, officeTime, deps);
        }
      }
    }

    return { justResolved, justTriggered };
  }
}
