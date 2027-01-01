import type { LocalizedText } from './types';
import { L4 } from './hardware/hw-sim';

export type ChatChannelId = 'general' | 'finance' | 'marketing' | 'hrd_ops' | 'it_internal';

export interface OfficeReplyOption {
  id: string;
  label: LocalizedText;
  tone: 'helpful' | 'ask_detail' | 'schedule' | 'escalate' | 'dismissive';
  npcFollowUp: LocalizedText;
  repDelta: number;
  trustDelta: number;
  unlockClue?: LocalizedText;
}

export interface OfficeChatMessage {
  id: string;
  channel: ChatChannelId;
  senderId: string;
  senderName: string;
  senderRole: LocalizedText;
  timestamp: string;
  text: LocalizedText;
  isPlayer?: boolean;
  read: boolean;
  replyOptions?: OfficeReplyOption[];
  repliedOptionId?: string | null;
  relatedDeviceId?: string;
  relatedCascadeId?: string;
}

export interface OfficeEmailItem {
  id: string;
  fromId: string;
  fromName: string;
  fromEmail: string;
  department: LocalizedText;
  timestamp: string;
  subject: LocalizedText;
  body: LocalizedText;
  tag: 'announcement' | 'meeting' | 'complaint' | 'security_alert' | 'request';
  read: boolean;
  isPhishingSuspicious?: boolean;
  reportedAsPhishing?: boolean;
  replyOptions?: OfficeReplyOption[];
  repliedOptionId?: string | null;
  relatedCascadeId?: string;
}

export interface OfficeCallRecord {
  id: string;
  callerId: string;
  callerName: string;
  department: LocalizedText;
  extension: string;
  timestamp: string;
  status: 'ringing' | 'answered' | 'missed' | 'resolved';
  summary: LocalizedText;
  replyOptions?: OfficeReplyOption[];
  repliedOptionId?: string | null;
  relatedDeviceId?: string;
}

export interface CommsReplyResult {
  ok: boolean;
  repDelta: number;
  trustDelta: number;
  npcId: string;
  npcName: string;
  followUpText: LocalizedText;
  tone: OfficeReplyOption['tone'];
}

export const CHAT_CHANNELS: Array<{ id: ChatChannelId; name: string; label: LocalizedText }> = [
  { id: 'general', name: '#umum-kantor', label: { id: 'Umum Kantor', en: 'Office General', ja: '社内全体', zh: '公司综合群' } },
  { id: 'it_internal', name: '#it-support', label: { id: 'Tim IT Support', en: 'IT Support Team', ja: 'ITチーム', zh: 'IT支持内部' } },
  { id: 'finance', name: '#finance', label: { id: 'Divisi Finance', en: 'Finance Dept', ja: '経理部', zh: '财务部' } },
  { id: 'marketing', name: '#marketing', label: { id: 'Divisi Marketing', en: 'Marketing Dept', ja: 'マーケ部', zh: '市场部' } },
  { id: 'hrd_ops', name: '#hrd-ops', label: { id: 'HRD & Operasional', en: 'HRD & Ops', ja: '人事・総務', zh: '人事与运营' } },
];

/**
 * Integrated Office Communication System (NusaComms):
 * - Department Group Chat & IT Team Chat
 * - Internal Corporate Email (including phishing clues, meeting schedules, complaints)
 * - Desk Phone Internal Calls & Call Log
 */
export class OfficeCommsSystem {
  public chats: OfficeChatMessage[] = [];
  public emails: OfficeEmailItem[] = [];
  public calls: OfficeCallRecord[] = [];
  public activeTab: 'chat' | 'email' | 'phone' = 'chat';
  public activeChannel: ChatChannelId = 'general';
  public selectedEmailId: string | null = null;

  private seq = 1;
  private spontaneousCooldownSec = 68;
  private spontaneousIndex = 0;
  private listeners: Array<(ev: { kind: 'chat' | 'email' | 'call'; sender: string; title: LocalizedText; body: LocalizedText }) => void> = [];

  constructor() {
    this.reset();
  }

  onIncoming(cb: (ev: { kind: 'chat' | 'email' | 'call'; sender: string; title: LocalizedText; body: LocalizedText }) => void): () => void {
    this.listeners.push(cb);
    return () => {
      this.listeners = this.listeners.filter((fn) => fn !== cb);
    };
  }

  private emit(ev: { kind: 'chat' | 'email' | 'call'; sender: string; title: LocalizedText; body: LocalizedText }): void {
    for (const cb of this.listeners) cb(ev);
  }

  reset(): void {
    this.chats = [];
    this.emails = [];
    this.calls = [];
    this.seq = 1;
    this.spontaneousCooldownSec = 55;
    this.spontaneousIndex = 0;
    this.activeTab = 'chat';
    this.activeChannel = 'general';
    this.seedInitialComms();
  }

  private seedInitialComms(): void {
    // Initial morning group chat banter & IT team coordination
    this.chats.push(
      {
        id: `msg-${this.seq++}`,
        channel: 'it_internal',
        senderId: 'mas_arif',
        senderName: 'Mas Arif',
        senderRole: { id: 'Senior IT Support', en: 'Senior IT Support' },
        timestamp: '08:01',
        text: {
          id: 'Pagi tim! Kalau ada user chat atau telepon mendadak soal gangguan lintas divisi, selalu cek apakah akar masalahnya di Ruang Server (Switch/UPS/DNS) sebelum bongkar PC satu-satu ya.',
          en: 'Morning team! If multiple users chat or call about cross-dept issues, always check Server Room (Switch/UPS/DNS) before tearing apart individual PCs.',
          ja: 'おはよう！複数部署から同時に障害連絡が来たら、個別PCを分解する前にサーバールーム（スイッチ/UPS/DNS）を確認しよう。',
          zh: '早安！如果多个部门同时反馈故障，先去机房查核心交换机/UPS/DNS，别急着一台台拆电脑。',
        },
        read: false,
      },
      {
        id: `msg-${this.seq++}`,
        channel: 'general',
        senderId: 'pak_dodi',
        senderName: 'Pak Dodi',
        senderRole: { id: 'Koordinator HRD', en: 'HRD Coordinator' },
        timestamp: '08:03',
        text: {
          id: 'Selamat pagi semuanya! Hari ini ada 3 karyawan baru orientasi di ruang HRD. Mohon bantuannya kalau ada kebutuhan akses folder atau printer ya tim IT.',
          en: 'Good morning everyone! We have 3 new hires onboarding in HRD today. Appreciate IT support if shared folder or printer help is needed.',
          ja: 'おはようございます！本日人事部で新入社員3名のオリエンテーションがあります。ITチームの皆さんよろしくお願いします。',
          zh: '大家早上好！今天人事部有3位新同事入职培训，如有共享目录或打印机需求麻烦 IT 团队协助。',
        },
        read: false,
      },
      {
        id: `msg-${this.seq++}`,
        channel: 'marketing',
        senderId: 'mbak_sari',
        senderName: 'Mbak Sari',
        senderRole: { id: 'Desainer Kreatif', en: 'Creative Designer' },
        timestamp: '08:05',
        text: {
          id: 'Halo IT, nanti sekitar jam 10 kami butuh cetak dummy banner buat review Pak Budi. Semoga printer MFP-01 nggak rewel lagi pagi ini ya 😅',
          en: 'Hi IT, around 10 AM we need to print banner proofs for Pak Budi. Hoping MFP-01 behaves today 😅',
          ja: 'ITさん、10時頃にバナー試作を印刷予定です。今日こそMFP-01が詰まらないといいな😅',
          zh: 'IT同事，十点左右我们要打样给Budi主管看，希望今天 MFP-01 打印机别再卡纸了😅',
        },
        read: false,
        replyOptions: [
          {
            id: 'opt_sari_check',
            label: { id: 'Siap Mbak Sari, nanti saya pantau MFP-01 & stok kertasnya', en: 'Got it Mbak Sari, I will keep an eye on MFP-01 & paper stock', ja: '了解です、MFP-01と用紙を確認しておきます', zh: '收到，我会提前检查 MFP-01 和纸张状态' },
            tone: 'helpful',
            npcFollowUp: {
              id: 'Wah makasih banyak Mas! Enak banget kalau tim IT gercep gini.',
              en: 'Thanks so much! Always great when IT is proactive.',
              ja: 'ありがとう！先回りしてくれると助かります。',
              zh: '太感谢啦！IT 这么主动真让人安心。',
            },
            repDelta: 2,
            trustDelta: 5,
          },
          {
            id: 'opt_sari_ticket',
            label: { id: 'Kalau macet nanti silakan buat tiket ServiceDesk saja ya', en: 'If it jams later, just file a ServiceDesk ticket', ja: '詰まったらチケットを出してください', zh: '要是真卡纸了记得提工单就行' },
            tone: 'schedule',
            npcFollowUp: {
              id: 'Oke siap Mas, nanti saya masukin tiket kalau ada kendala.',
              en: 'Alright, I will submit a ticket if anything acts up.',
              ja: '分かりました、何かあれば起票しますね。',
              zh: '好的，有问题我再提单。',
            },
            repDelta: 1,
            trustDelta: 1,
          },
        ],
      },
    );

    // Initial corporate emails
    this.emails.push(
      {
        id: `eml-${this.seq++}`,
        fromId: 'maya',
        fromName: 'Maya',
        fromEmail: 'maya.ops@nusantaradigital.co.id',
        department: { id: 'Supervisor Operasional', en: 'Operations Supervisor' },
        timestamp: '08:00',
        subject: {
          id: '[Memo] Target SLA Hari Ini & Koordinasi Meeting Direksi 10:30',
          en: '[Memo] Today SLA Target & 10:30 Executive Meeting Prep',
          ja: '[通達] 本日のSLA目標と10:30役員会議の準備',
          zh: '[备忘录] 今日 SLA 目标与 10:30 高管会议保障',
        },
        body: {
          id: 'Tim IT Support,\n\nHari ini pukul 10:30 akan ada presentasi laporan Q4 di Ruang Meeting. Pastikan TV presentasi, jaringan Finance/Marketing, dan printer bersama siap pakai.\n\nJika muncul gangguan lintas departemen, segera lacak akar masalahnya dan kabari divisi terdampak via NusaComms.\n\nSalam,\nMaya',
          en: 'IT Support Team,\n\nToday at 10:30 we have the Q4 review in the Meeting Room. Please ensure the presentation display, Finance/Marketing network, and shared printer are ready.\n\nIf a multi-department outage occurs, trace the root cause promptly and keep affected staff updated via NusaComms.\n\nRegards,\nMaya',
          ja: 'ITサポートチームへ\n\n本日10:30より会議室でQ4レビューを実施します。プレゼン画面、経理・マーケのネットワーク、共用プリンターの安定稼働をお願いします。\n\nマヤ',
          zh: 'IT 支持团队：\n\n今天 10:30 会议室将举行 Q4 汇报，请确保演示大屏、财务/市场网络及公共打印机正常运行。\n\n如遇跨部门故障请第一时间溯源并通过 NusaComms 同步进展。\n\nMaya',
        },
        tag: 'meeting',
        read: false,
      },
      {
        id: `eml-${this.seq++}`,
        fromId: 'mas_dimas',
        fromName: 'Mas Dimas',
        fromEmail: 'dimas.proc@nusantaradigital.co.id',
        department: { id: 'Pengadaan / Operasional', en: 'Procurement / Ops' },
        timestamp: '08:04',
        subject: {
          id: 'Info Stok Sparepart Lemari IT & Pengadaan',
          en: 'IT Cabinet Spare Parts & Procurement Notice',
          ja: 'ITキャビネット予備部品と調達案内',
          zh: 'IT 备件柜库存与采购提醒',
        },
        body: {
          id: 'Halo bro,\n\nStok kabel Cat6, modul RAM DDR4, dan toner cadangan sudah saya rapikan di Lemari Inventaris IT & sistem Inventaris NusaOS. Kalau stok menipis, ajukan PO sebelum jam 15:00 ya biar vendor sempat kirim hari ini.\n\n- Dimas',
          en: 'Hey,\n\nFresh Cat6 cables, DDR4 RAM sticks, and spare toner are stocked in the IT Inventory Cabinet & NusaOS Inventory app. Submit POs before 15:00 if stock runs low so the vendor can deliver today.\n\n- Dimas',
          ja: '予備のCat6ケーブル、DDR4メモリ、トナーをITキャビネットと在庫システムに補充しておいたよ。足りなくなったら15:00までに発注してね。',
          zh: '备用的 Cat6 网线、DDR4 内存条和碳粉已经补充到 IT 备件柜和库存系统里了，缺货记得 15:00 前提采购单。',
        },
        tag: 'announcement',
        read: false,
      },
    );
    this.selectedEmailId = this.emails[0].id;
  }

  getUnreadCount(): number {
    const c = this.chats.filter((m) => !m.read && !m.isPlayer).length;
    const e = this.emails.filter((m) => !m.read).length;
    const p = this.calls.filter((x) => x.status === 'ringing').length;
    return c + e + p;
  }

  getRingingCall(): OfficeCallRecord | undefined {
    return this.calls.find((c) => c.status === 'ringing');
  }

  markChannelRead(channel: ChatChannelId): void {
    for (const m of this.chats) {
      if (m.channel === channel) m.read = true;
    }
  }

  markEmailRead(emailId: string): void {
    const e = this.emails.find((x) => x.id === emailId);
    if (e) e.read = true;
  }

  pushChat(msg: Omit<OfficeChatMessage, 'id' | 'read'>): OfficeChatMessage {
    const full: OfficeChatMessage = {
      ...msg,
      id: `msg-${this.seq++}`,
      read: Boolean(msg.isPlayer),
    };
    this.chats.push(full);
    if (this.chats.length > 60) this.chats.shift();
    if (!msg.isPlayer) {
      this.emit({
        kind: 'chat',
        sender: msg.senderName,
        title: {
          id: `Pesan Baru di ${CHAT_CHANNELS.find((c) => c.id === msg.channel)?.name ?? '#kantor'}`,
          en: `New Chat in ${CHAT_CHANNELS.find((c) => c.id === msg.channel)?.name ?? '#office'}`,
        },
        body: msg.text,
      });
    }
    return full;
  }

  pushEmail(email: Omit<OfficeEmailItem, 'id' | 'read'>): OfficeEmailItem {
    const full: OfficeEmailItem = {
      ...email,
      id: `eml-${this.seq++}`,
      read: false,
    };
    this.emails.unshift(full);
    if (this.emails.length > 30) this.emails.pop();
    this.emit({
      kind: 'email',
      sender: email.fromName,
      title: email.subject,
      body: {
        id: email.body.id.slice(0, 120),
        en: email.body.en.slice(0, 120),
      },
    });
    return full;
  }

  pushIncomingCall(call: Omit<OfficeCallRecord, 'id' | 'status'>): OfficeCallRecord {
    const full: OfficeCallRecord = {
      ...call,
      id: `call-${this.seq++}`,
      status: 'ringing',
    };
    this.calls.unshift(full);
    if (this.calls.length > 20) this.calls.pop();
    this.emit({
      kind: 'call',
      sender: call.callerName,
      title: {
        id: `Telepon Masuk (Ext. ${call.extension}) — ${call.callerName}`,
        en: `Incoming Desk Call (Ext. ${call.extension}) — ${call.callerName}`,
        ja: `内線着信 (Ext. ${call.extension}) — ${call.callerName}`,
        zh: `内线来电 (分机 ${call.extension}) — ${call.callerName}`,
      },
      body: call.summary,
    });
    return full;
  }

  replyToChat(msgId: string, optionId: string, officeTime: string): CommsReplyResult | null {
    const msg = this.chats.find((m) => m.id === msgId);
    if (!msg || !msg.replyOptions || msg.repliedOptionId) return null;
    const opt = msg.replyOptions.find((o) => o.id === optionId);
    if (!opt) return null;

    msg.repliedOptionId = opt.id;
    msg.read = true;

    // Player reply bubble
    this.chats.push({
      id: `msg-${this.seq++}`,
      channel: msg.channel,
      senderId: 'player',
      senderName: L4('Anda (IT Support)', 'You (IT Support)', 'あなた (IT)', '你 (IT支持)'),
      senderRole: { id: 'IT Support', en: 'IT Support' },
      timestamp: officeTime,
      text: opt.label,
      isPlayer: true,
      read: true,
    });

    // NPC follow-up bubble
    this.chats.push({
      id: `msg-${this.seq++}`,
      channel: msg.channel,
      senderId: msg.senderId,
      senderName: msg.senderName,
      senderRole: msg.senderRole,
      timestamp: officeTime,
      text: opt.npcFollowUp,
      isPlayer: false,
      read: true,
    });

    return {
      ok: true,
      repDelta: opt.repDelta,
      trustDelta: opt.trustDelta,
      npcId: msg.senderId,
      npcName: msg.senderName,
      followUpText: opt.npcFollowUp,
      tone: opt.tone,
    };
  }

  replyToEmail(emailId: string, optionId: string): CommsReplyResult | null {
    const eml = this.emails.find((e) => e.id === emailId);
    if (!eml || !eml.replyOptions || eml.repliedOptionId) return null;
    const opt = eml.replyOptions.find((o) => o.id === optionId);
    if (!opt) return null;

    eml.repliedOptionId = opt.id;
    eml.read = true;
    return {
      ok: true,
      repDelta: opt.repDelta,
      trustDelta: opt.trustDelta,
      npcId: eml.fromId,
      npcName: eml.fromName,
      followUpText: opt.npcFollowUp,
      tone: opt.tone,
    };
  }

  answerCallWithOption(callId: string, optionId: string): CommsReplyResult | null {
    const call = this.calls.find((c) => c.id === callId);
    if (!call || !call.replyOptions || call.repliedOptionId) return null;
    const opt = call.replyOptions.find((o) => o.id === optionId);
    if (!opt) return null;

    call.repliedOptionId = opt.id;
    call.status = 'resolved';
    return {
      ok: true,
      repDelta: opt.repDelta,
      trustDelta: opt.trustDelta,
      npcId: call.callerId,
      npcName: call.callerName,
      followUpText: opt.npcFollowUp,
      tone: opt.tone,
    };
  }

  /**
   * Periodic spontaneous office life messages/calls so the office feels alive
   * even when the player is idle.
   */
  update(
    dt: number,
    officeOpen: boolean,
    officeTime: string,
    isLunchBreak: boolean,
    playerRep: number,
  ): void {
    if (!officeOpen || isLunchBreak) return;
    this.spontaneousCooldownSec -= dt;
    if (this.spontaneousCooldownSec > 0) return;

    this.spontaneousCooldownSec = 85 + Math.random() * 45;
    const idx = this.spontaneousIndex++;

    if (idx % 4 === 0) {
      // Spontaneous desk phone call from Pak Budi or Bu Rina
      this.pushIncomingCall({
        callerId: 'pak_budi',
        callerName: 'Pak Budi',
        department: { id: 'Marketing', en: 'Marketing' },
        extension: '204',
        timestamp: officeTime,
        summary: {
          id: 'Halo IT! Saya lagi mau kirim file presentasi klien ke folder NAS, kok upload-nya kerasa melambat ya? Bisa dicek dari sana atau perlu datang ke meja saya?',
          en: 'Hey IT! Trying to upload a client deck to the NAS and it feels sluggish. Can you check from your end or drop by my desk?',
          ja: 'ITさん、クライアント資料をNASにアップしてるんだけど遅くてね。そっちから見れる？',
          zh: '喂 IT 吗？我正往 NAS 上传客户演示文稿，速度特别慢，你能在那边查一下或者过来看看吗？',
        },
        relatedDeviceId: 'marketing_pc_04',
        replyOptions: [
          {
            id: 'call_budi_detail',
            label: { id: 'Tanya ukuran file & cek jalur NetOps sekarang', en: 'Ask file size & check NetOps path now', ja: 'ファイルサイズを確認しNetOpsで調査', zh: '询问文件大小并立即用 NetOps 排查' },
            tone: 'ask_detail',
            npcFollowUp: {
              id: 'File-nya 1.8 GB sih, format video RAW. Oke deh, tolong pantau port switch Marketing ya. Makasih udah cepat angkat!',
              en: 'It is a 1.8GB RAW video pack. Alright, please check the Marketing switch port. Thanks for picking up fast!',
            },
            repDelta: 3,
            trustDelta: 6,
          },
          {
            id: 'call_budi_visit',
            label: { id: 'Jadwalkan kunjungan ke Meja Marketing #04 dalam 10 menit', en: 'Schedule a desk visit to Marketing #04 in 10 min', ja: '10分後にマーケ席04へ訪問予約', zh: '预约10分钟后到市场部04工位排查' },
            tone: 'schedule',
            npcFollowUp: {
              id: 'Sip, saya tunggu di meja ya. Jangan lupa bawa kabel tester kalau perlu.',
              en: 'Alright, I will be at my desk. Bring a cable tester if needed.',
            },
            repDelta: 2,
            trustDelta: 4,
          },
          {
            id: 'call_budi_brush',
            label: { id: 'Lagi banyak tiket Pak, nanti saja kalau sempat', en: 'Too many tickets right now, maybe later', ja: '今忙しいので後にしてください', zh: '现在工单太多了，有空再看吧' },
            tone: 'dismissive',
            npcFollowUp: {
              id: 'Lho kok gitu jawabnya?! Ya udah, nanti saya laporin ke Bu Maya!',
              en: 'Excuse me?! Fine, I will bring this up with Maya!',
            },
            repDelta: -3,
            trustDelta: -7,
          },
        ],
      });
    } else if (idx % 4 === 1) {
      // Office drama / gossip in #general or #hrd_ops
      const gossipText: LocalizedText =
        playerRep >= 65
          ? {
              id: 'Eh denger-denger dari rapat supervisor tadi, Bu Maya muji respon tim IT minggu ini lho. Lanjut terus ya!',
              en: 'Heard from the supervisor huddle that Maya praised IT response times this week. Keep it up!',
              ja: 'さっきの上司会議でマヤさんがITの対応速度を褒めてたよ！この調子だね。',
              zh: '听说刚才主管会上 Maya 表扬了 IT 这周的响应速度，继续保持！',
            }
          : {
              id: 'Guys, ada yang tahu kenapa kopi di pantry tinggal sedikit? Tadi pagi Mas Rizky bolak-balik ambil 3 gelas kayaknya 😂',
              en: 'Anyone know why pantry coffee is almost out? Pretty sure Mas Rizky grabbed 3 cups this morning 😂',
              ja: 'パントリーのコーヒーもう少ないんだけど、今朝リズキさん3杯飲んでなかった？😂',
              zh: '谁知道茶水间咖啡怎么快没了？我好像看见 Rizky 一早上打了三杯😂',
            };
      this.pushChat({
        channel: 'general',
        senderId: 'mas_yoga',
        senderName: 'Mas Yoga',
        senderRole: { id: 'Staf Operasional', en: 'Operations Staff' },
        timestamp: officeTime,
        text: gossipText,
        replyOptions: [
          {
            id: 'chat_yoga_friendly',
            label: { id: 'Haha siap, nanti sekalian saya cek pantry kalau lewat', en: 'Haha got it, I will check the pantry when walking past', ja: '了解、通った時に確認しておくよ', zh: '哈哈好，待会路过茶水间顺便看看' },
            tone: 'helpful',
            npcFollowUp: {
              id: 'Mantap! Eh kalau Bu Maya nanya soal laporan lantai, bilang aja operasional aman ya 😉',
              en: 'Awesome! If Maya asks about floor status, tell her Ops is running smooth 😉',
            },
            repDelta: 1,
            trustDelta: 3,
          },
        ],
      });
    } else if (idx % 4 === 2) {
      // Internal email from Finance or HRD
      this.pushEmail({
        fromId: 'bu_rina',
        fromName: 'Bu Rina',
        fromEmail: 'rina.acc@nusantaradigital.co.id',
        department: { id: 'Finance', en: 'Finance' },
        timestamp: officeTime,
        subject: {
          id: 'Konfirmasi Backup Folder Laporan Pajak Q4',
          en: 'Q4 Tax Report Folder Backup Confirmation',
          ja: 'Q4税務レポートフォルダのバックアップ確認',
          zh: 'Q4 税务报表文件夹备份确认',
        },
        body: {
          id: 'Halo Mas IT,\n\nSebelum tutup buku sore ini, apakah NAS-01 dan jadwal backup otomatis berjalan normal? Soalnya kemarin sempat dengar kipas ruang server agak berisik.\n\nTerima kasih,\nBu Rina',
          en: 'Hi IT,\n\nBefore closing books this afternoon, are NAS-01 and nightly backups healthy? I heard the server room fans running loud yesterday.\n\nThanks,\nBu Rina',
        },
        tag: 'request',
        replyOptions: [
          {
            id: 'eml_rina_reassure',
            label: { id: 'Balas: NAS-01 & backup terpantau, saya pastikan tetap aman', en: 'Reply: NAS-01 & backups monitored, keeping it safe', ja: '返信：NAS-01とバックアップを監視中、安全です', zh: '回复：NAS-01 与备份均在监控中，确保安全' },
            tone: 'helpful',
            npcFollowUp: {
              id: 'Alhamdulillah, tenang rasanya kalau sudah dicek IT. Terima kasih banyak ya Mas!',
              en: 'What a relief knowing IT is watching it. Thank you so much!',
            },
            repDelta: 2,
            trustDelta: 5,
          },
          {
            id: 'eml_rina_escalate',
            label: { id: 'Balas: Eskalasi audit kapasitas ke Senior IT (Mas Arif)', en: 'Reply: Escalate capacity audit to Senior IT (Mas Arif)', ja: '返信：容量監査をシニアITへエスカレーション', zh: '回复：已将容量审计升级给资深 IT（Arif）' },
            tone: 'escalate',
            npcFollowUp: {
              id: 'Baik Mas, terima kasih sudah diteruskan ke Mas Arif.',
              en: 'Understood, thanks for coordinating with Mas Arif.',
            },
            repDelta: 2,
            trustDelta: 3,
          },
        ],
      });
    } else {
      // Shirker message in #marketing
      this.pushChat({
        channel: 'marketing',
        senderId: 'mbak_nadia',
        senderName: 'Mbak Nadia',
        senderRole: { id: 'Media Sosial', en: 'Social Media' },
        timestamp: officeTime,
        text: {
          id: 'Eh tim IT, layar PC-ku barusan kedip-kedip sendiri nih. Sumpah aku nggak nyenggol kabel apa-apa ya di bawah meja!',
          en: 'Hey IT, my screen just flickered! I swear I did not kick any cables under the desk!',
          ja: 'ITさん、モニターが急にチラついた！机の下のケーブル絶対蹴ってないからね！',
          zh: 'IT同事，我屏幕刚才闪了一下！我发誓绝对没踢到桌子底下的线！',
        },
        relatedDeviceId: 'marketing_pc_01',
        replyOptions: [
          {
            id: 'chat_nadia_check',
            label: { id: 'Oke Mbak, saya cek kabel HDMI & power di Meja Marketing #01', en: 'Okay, I will inspect the HDMI & power cables at Marketing #01', ja: '了解、マーケ席01のHDMIと電源線を確認します', zh: '好的，我过去检查市场部01工位的视频线和电源线' },
            tone: 'helpful',
            npcFollowUp: {
              id: 'Hehe oke makasih Mas, jangan bilang Pak Budi ya kalau ternyata kabelnya kesenggol tasku 😅',
              en: 'Hehe thanks, just do not tell Pak Budi if my bag bumped the cable 😅',
            },
            repDelta: 2,
            trustDelta: 5,
          },
        ],
      });
    }
  }

  /**
   * Seeds realistic next-day carry-over chat/email context based on the ending shift's
   * unresolved tickets, physical faults, and reputation so the office has real memory.
   */
  seedNextDayCarryover(
    dayNumber: number,
    unresolvedCount: number,
    unresolvedSample: { id: string; reporterName: string; deptEn: string } | null,
    playerRep: number,
  ): void {
    if (unresolvedCount > 0 && unresolvedSample) {
      const ch: ChatChannelId =
        unresolvedSample.deptEn.toLowerCase().includes('finance')
          ? 'finance'
          : unresolvedSample.deptEn.toLowerCase().includes('marketing')
            ? 'marketing'
            : 'hrd_ops';
      this.chats.push({
        id: `msg-${this.seq++}`,
        channel: ch,
        senderId: 'maya',
        senderName: 'Maya',
        senderRole: { id: 'Supervisor Operasional', en: 'Operations Supervisor' },
        timestamp: '08:02',
        text: {
          id: `Hari ke-${dayNumber}: Catatan dari shift kemarin, ada ${unresolvedCount} tiket yang belum sempat tuntas (termasuk laporan ${unresolvedSample.reporterName}). Tolong prioritaskan koordinasi hari ini ya tim IT.`,
          en: `Day ${dayNumber}: Carry-over note from yesterday — ${unresolvedCount} ticket(s) were left unfinished (including ${unresolvedSample.reporterName}'s report). Let's keep queue discipline tight today, IT.`,
          ja: `${dayNumber}日目：昨日のシフトで未完了のチケットが${unresolvedCount}件（${unresolvedSample.reporterName}含む）残っていました。今日は優先管理を徹底しましょう。`,
          zh: `第 ${dayNumber} 天：昨天的班次遗留了 ${unresolvedCount} 张未完成工单（包括 ${unresolvedSample.reporterName} 的报修），今天请 IT 重点跟进。`,
        },
        read: false,
      });
    } else if (dayNumber > 1 && playerRep >= 60) {
      this.chats.push({
        id: `msg-${this.seq++}`,
        channel: 'general',
        senderId: 'mas_arif',
        senderName: 'Mas Arif',
        senderRole: { id: 'Senior IT Support', en: 'Senior IT Support' },
        timestamp: '08:02',
        text: {
          id: `Mantap, shift kemarin bersih tanpa utang tiket! Lanjut jaga ritme hari ke-${dayNumber} ini ya.`,
          en: `Clean sweep yesterday with zero carry-over tickets! Let's keep that rhythm going on Day ${dayNumber}.`,
          ja: `昨日はチケット持ち越しゼロで完璧だったね！${dayNumber}日目もこの調子でいこう。`,
          zh: `昨天工单全部清零，没有遗留！第 ${dayNumber} 天继续保持这个节奏。`,
        },
        read: false,
      });
    }
  }

  /**
   * Emergent department complaint triggered naturally when a ticket stalls or a
   * workstation stays physically disrupted for too long.
   */
  pushEmergentDeptComplaint(
    deptEn: string,
    reporterId: string,
    reporterName: string,
    officeTime: string,
    reason: 'stalled_ticket' | 'physical_fault',
    deviceId?: string,
  ): void {
    const lower = deptEn.toLowerCase();
    const channel: ChatChannelId = lower.includes('finance')
      ? 'finance'
      : lower.includes('marketing')
        ? 'marketing'
        : lower.includes('hrd')
          ? 'hrd_ops'
          : 'general';

    const text: LocalizedText =
      reason === 'physical_fault'
        ? {
            id: `Halo IT! Meja ${reporterName} masih mati/putus koneksinya nih, kerjaan divisi ikut ketahan. Bisa segera dicek kabel atau PC-nya?`,
            en: `Hey IT! ${reporterName}'s workstation is still down/offline and it's holding up our team. Could you check the cables or PC soon?`,
            ja: `ITさん、${reporterName}のPCがまだオフラインで業務が止まっています。ケーブルや電源を確認してもらえますか？`,
            zh: `IT 同事，${reporterName} 的电脑还是断电/断网状态，部门进度被卡住了，能尽快过来查一下吗？`,
          }
        : {
            id: `Permisi tim IT, tiket dari ${reporterName} sudah cukup lama menunggu nih. Ada update estimasi penanganannya?`,
            en: `Hi IT team, ${reporterName}'s ticket has been waiting a while now. Any ETA on when someone can take a look?`,
            ja: `ITチーム、${reporterName}のチケットがしばらく待機中なのですが、対応目安は分かりますか？`,
            zh: `请问 IT 团队，${reporterName} 的工单等了一段时间了，大概什么时候能处理呢？`,
          };

    this.pushChat({
      channel,
      senderId: reporterId,
      senderName: reporterName,
      senderRole: { id: deptEn, en: deptEn },
      timestamp: officeTime,
      text,
      relatedDeviceId: deviceId,
      replyOptions: [
        {
          id: `emg_onway_${this.seq}`,
          label: {
            id: 'Siap, saya langsung meluncur cek ke lokasi sekarang',
            en: 'On it — heading over to check right now',
            ja: '了解です、今すぐ現場へ向かいます',
            zh: '收到，我现在马上过去现场排查',
          },
          tone: 'helpful',
          npcFollowUp: {
            id: 'Oke makasih Mas, ditunggu ya di meja!',
            en: 'Thanks, appreciate the quick reply — waiting at the desk!',
          },
          repDelta: 2,
          trustDelta: 4,
        },
        {
          id: `emg_queue_${this.seq}`,
          label: {
            id: 'Sedang tangani tiket lain, estimasi 10 menit lagi saya ke sana',
            en: 'Wrapping up another ticket, ETA 10 minutes',
            ja: '別件対応中なので10分ほどで向かいます',
            zh: '正在处理另一张工单，预计10分钟后过去',
          },
          tone: 'schedule',
          npcFollowUp: {
            id: 'Baik, yang penting ada kabarnya. Jangan kelamaan ya.',
            en: 'Alright, thanks for the ETA. Please don’t take too long.',
          },
          repDelta: 1,
          trustDelta: 2,
        },
      ],
    });
  }
}
