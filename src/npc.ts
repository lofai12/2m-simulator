import * as THREE from 'three';
import type { CollisionWorld, DynamicObstacle } from './collision';
import type { OfficeNavGraph, Point2D } from './nav';
import type { BriefingNpcSpot } from './briefing';
import { buildDetailedNpc, type NpcRig } from './npc-builder';
import { getNpcPersonality } from './relationships';
import type {
  Interactable,
  LocalizedText,
  NpcActivityKind,
  NpcMood,
  NpcPersonalityType,
  NpcProfile,
  NpcState,
} from './types';

export const NPC_PROFILES: NpcProfile[] = [
  // === KEY / MENTOR & REPORTER NPCs ===
  {
    id: 'mas_arif',
    name: 'Mas Arif',
    role: { id: 'Senior IT Support / Koordinator', en: 'Senior IT Support / Dispatcher' },
    department: { id: 'IT Support', en: 'IT Support' },
    shirtColor: 0x0f766e,
    hairColor: 0x18181b,
    appearance: {
      gender: 'male',
      ageGroup: 'mid',
      skinTone: '#c68d65',
      heightScale: 1.03,
      buildScale: 1.02,
      outfitType: 'uniform',
      topColor: 0x0f766e,
      accentColor: 0x1e293b,
      bottomType: 'trousers',
      bottomColor: 0x1e293b,
      shoeColor: 0x18181b,
      hairStyle: 'short_part',
      hairColor: 0x18181b,
      hasGlasses: true,
      glassesStyle: 'rect',
      lanyardColor: 0x14b8a6,
      expression: 'friendly',
    },
    position: [-9.2, 0, -7.8],
    rotationY: -0.65,
    hasDesk: false,
    homeNodeId: 'it_east',
    initialState: 'Idle',
    isQuestNpc: true,
    preferredActivities: ['corridor', 'pantry'],
    greeting: {
      id: 'Pagi. Tiket masuk semua di PC ServiceDesk depan itu ya. Cek dulu kronologinya, jangan asal bongkar.',
      en: 'Morning. Incoming tickets are on the ServiceDesk PC up front. Read the notes first, don’t just start pulling parts.',
    },
    clueByTicket: {
      'IT-001': {
        id: 'Kalau mati total, cek dari bawah dulu: stopkontak, kabel power, sakelar PSU. Baru intip RAM atau SSD.',
        en: 'Dead PC? Start from the wall: outlet, power cord, PSU switch. Then check RAM or SSD.',
      },
      'IT-002': {
        id: 'MFP-01 emang langganan macet tiap pagi. Matiin dulu power-nya sebelum narik kertas, fuser-nya panas.',
        en: 'MFP-01 jams every morning. Power it off before pulling paper—that fuser gets hot.',
      },
      'IT-003': {
        id: 'Kabel LAN putus ya? Bikin kabel baru di meja crimping sesuai standar, terus cek juga port switch di Ruang Server.',
        en: 'Dead LAN drop? Crimp a fresh cable at the bench, then check the switch port in Server Room.',
      },
      'IT-004': {
        id: 'AC Ruang Meeting cek kode error-nya dulu. Kalau udah soal kompresor atau freon, lempar aja ke Facility. Bukan ranah kita.',
        en: 'Check the AC error code first. If it’s compressor or refrigerant, hand it off to Facility. Not our lane.',
      },
    },
    confirmQuote: {
      id: 'Sip, rapi. Kalau tiketnya bersih kayak gini, Bu Maya nggak bakal banyak tanya.',
      en: 'Clean work. Keep tickets tidy like this and Maya won’t breathe down your neck.',
    },
    complaintQuote: {
      id: 'Santai, jangan keburu-buru. Ikutin aja urutan ngeceknya biar nggak dobel kerjaan.',
      en: 'Slow down. Follow the checklist so you don’t end up redoing it.',
    },
  },
  {
    id: 'bu_rina',
    name: 'Bu Rina',
    role: { id: 'Akuntan Senior', en: 'Senior Accountant' },
    department: { id: 'Finance', en: 'Finance' },
    shirtColor: 0x1d4ed8,
    hairColor: 0x1c1917,
    appearance: {
      gender: 'female',
      ageGroup: 'senior',
      skinTone: '#d6a37f',
      heightScale: 0.96,
      buildScale: 0.98,
      outfitType: 'batik',
      batikVariant: 'parang_navy',
      topColor: 0x1e3a8a,
      accentColor: 0xca8a04,
      bottomType: 'skirt',
      bottomColor: 0x1e293b,
      shoeColor: 0x27272a,
      hairStyle: 'bun',
      hairColor: 0x27272a,
      hasGlasses: true,
      glassesStyle: 'round',
      lanyardColor: 0x2563eb,
      expression: 'warm',
    },
    position: [-3.2, 0, -7.75],
    rotationY: Math.PI,
    hasDesk: true,
    homeNodeId: 'fin_mid',
    standPos: [-2.1, -7.0],
    initialState: 'Working',
    isQuestNpc: true,
    preferredActivities: ['printer', 'pantry'],
    greeting: {
      id: 'Eh Mas IT, lagi repot ya? Maaf nih, laporan Q4 belum kelar-kelar dari kemarin.',
      en: 'Oh, hey IT. Busy? Sorry, Q4 closing has been dragging since yesterday.',
    },
    clueByTicket: {},
    confirmQuote: {
      id: 'Alhamdulillah udah nyala lagi! File Excel-nya aman kan ya? Makasih banyak, Mas, tutup aja tiketnya.',
      en: 'Thank goodness it’s back on! My spreadsheets are still there, right? Thanks, you can close it.',
    },
    complaintQuote: {
      id: 'Mas, ini masih belum bisa dipakai lho. Nanti keburu dicariin direksi.',
      en: 'Still not working over here. Directors are going to ask for this soon.',
    },
  },
  {
    id: 'pak_dodi',
    name: 'Pak Dodi',
    role: { id: 'Koordinator HRD', en: 'HRD Coordinator' },
    department: { id: 'HRD', en: 'HRD' },
    shirtColor: 0x6d28d9,
    hairColor: 0x27272a,
    appearance: {
      gender: 'male',
      ageGroup: 'senior',
      skinTone: '#b8825a',
      heightScale: 1.02,
      buildScale: 1.06,
      outfitType: 'batik',
      batikVariant: 'kawung_soga',
      topColor: 0x5c3a21,
      accentColor: 0xd97706,
      bottomType: 'trousers',
      bottomColor: 0x1c1917,
      shoeColor: 0x292524,
      hairStyle: 'slick_back',
      hairColor: 0x3f3f46,
      hasGlasses: true,
      glassesStyle: 'rect',
      lanyardColor: 0x7c3aed,
      expression: 'warm',
    },
    position: [5.0, 0, -7.65],
    rotationY: Math.PI,
    hasDesk: true,
    homeNodeId: 'hrd_mid',
    standPos: [5.0, -6.5],
    initialState: 'Working',
    isQuestNpc: true,
    preferredActivities: ['printer', 'meeting'],
    greeting: {
      id: 'Pagi, Mas. HRD lagi ribet banget nih, ada tiga anak baru masuk minggu ini.',
      en: 'Morning. HRD is swamped—three new hires starting this week.',
    },
    clueByTicket: {},
    confirmQuote: {
      id: 'Oke, udah keluar bersih hasil cetaknya. Makasih ya, Mas, tutup aja tiketnya.',
      en: 'Looks crisp now, packets are printing. Thanks, go ahead and close it.',
    },
    complaintQuote: {
      id: 'Anak-anak baru udah nunggu berkas di ruang HRD nih, Mas. Bisa dicek bentar?',
      en: 'New hires are waiting on packets in HRD—got a minute to check?',
    },
  },
  {
    id: 'pak_budi',
    name: 'Pak Budi',
    role: { id: 'Lead Digital Marketing', en: 'Digital Marketing Lead' },
    department: { id: 'Marketing', en: 'Marketing' },
    shirtColor: 0xb45309,
    hairColor: 0x18181b,
    appearance: {
      gender: 'male',
      ageGroup: 'mid',
      skinTone: '#c9936b',
      heightScale: 1.05,
      buildScale: 1.03,
      outfitType: 'smart_casual',
      topColor: 0xc2410c,
      accentColor: 0xfed7aa,
      bottomType: 'trousers',
      bottomColor: 0x334155,
      shoeColor: 0x451a03,
      hairStyle: 'wavy_short',
      hairColor: 0x18181b,
      lanyardColor: 0xf59e0b,
      expression: 'friendly',
    },
    position: [-13.4, 0, 6.48],
    rotationY: 0,
    hasDesk: true,
    homeNodeId: 'mkt_w1',
    standPos: [-12.1, 6.0],
    initialState: 'Working',
    isQuestNpc: true,
    preferredActivities: ['meeting', 'pantry'],
    greeting: {
      id: 'Ada perlu apa? Kalau nggak penting-penting amat, saya lagi kejar deck klien nih.',
      en: 'Need something? If it’s not urgent, I’m buried in a client deck.',
    },
    clueByTicket: {},
    confirmQuote: {
      id: 'Nah, gini dong dari tadi. Udah nyambung lagi ke NAS. Ya udah, tutup tiketnya.',
      en: 'About time. NAS upload is back. Alright, close it out.',
    },
    complaintQuote: {
      id: 'Masih silang merah tuh internetnya. IT kantor ini sebenernya ngecek beneran nggak sih?',
      en: 'Still got a red X on Ethernet. Is IT actually checking this or just stalling?',
    },
  },
  {
    id: 'mbak_sari',
    name: 'Mbak Sari',
    role: { id: 'Desainer Kreatif', en: 'Creative Designer' },
    department: { id: 'Marketing', en: 'Marketing' },
    shirtColor: 0xbe185d,
    hairColor: 0x1c1917,
    appearance: {
      gender: 'female',
      ageGroup: 'young',
      skinTone: '#e2b695',
      heightScale: 0.95,
      buildScale: 0.93,
      outfitType: 'smart_casual',
      topColor: 0xbe185d,
      accentColor: 0xfce7f3,
      bottomType: 'skirt',
      bottomColor: 0x1f2937,
      shoeColor: 0x18181b,
      hairStyle: 'bob',
      hairColor: 0x292524,
      hasGlasses: true,
      glassesStyle: 'round',
      lanyardColor: 0xf59e0b,
      expression: 'friendly',
    },
    position: [-8.4, 0, 6.48],
    rotationY: 0,
    hasDesk: true,
    homeNodeId: 'mkt_e1',
    standPos: [-9.6, 6.0],
    initialState: 'Sitting',
    isQuestNpc: true,
    preferredActivities: ['printer', 'pantry'],
    greeting: {
      id: 'Eh bentar ya, revisi banner dari Pak Budi baru turun lagi. Pusing.',
      en: 'Hold on, Pak Budi just dropped another round of banner revisions. Headache.',
    },
    clueByTicket: {},
    confirmQuote: {
      id: 'Oh aman! Layarnya udah tajam lagi. Makasih banyak ya, boleh di-close.',
      en: 'Oh nice, display’s sharp again. Thanks a lot, you can close it.',
    },
    complaintQuote: {
      id: 'Monitornya masih gelap nih, Mas. Nanti revisi saya telat lagi.',
      en: 'Screen’s still black over here. My revisions are gonna be late.',
    },
  },
  {
    id: 'maya',
    name: 'Maya',
    role: { id: 'Supervisor Operasional', en: 'Operations Supervisor' },
    department: { id: 'Supervisor', en: 'Supervisor' },
    shirtColor: 0x334155,
    hairColor: 0x18181b,
    appearance: {
      gender: 'female',
      ageGroup: 'mid',
      skinTone: '#d9aa84',
      heightScale: 0.99,
      buildScale: 0.96,
      outfitType: 'blazer',
      topColor: 0xf8fafc,
      accentColor: 0x1e293b,
      bottomType: 'trousers',
      bottomColor: 0x1e293b,
      shoeColor: 0x0f172a,
      hairStyle: 'ponytail',
      hairColor: 0x18181b,
      lanyardColor: 0xe11d48,
      expression: 'serious',
    },
    position: [9.0, 0, 8.08],
    rotationY: 0,
    hasDesk: true,
    homeNodeId: 'sup_desk',
    standPos: [9.0, 6.9],
    initialState: 'Working',
    isQuestNpc: true,
    preferredActivities: ['meeting', 'corridor'],
    greeting: {
      id: 'Pagi. Antrean tiket hari ini jangan sampai numpuk ya, terutama yang dari Finance sama Ruang Meeting.',
      en: 'Morning. Keep the ticket queue moving today, especially Finance and the Meeting Room.',
    },
    clueByTicket: {},
    confirmQuote: {
      id: 'Oke, penanganannya sesuai prosedur. Silakan tutup tiketnya.',
      en: 'Good, handled by the book. Go ahead and close the ticket.',
    },
    complaintQuote: {
      id: 'Ruang Meeting masih belum beres. Segera dicek dan catat di sistem.',
      en: 'Meeting Room still isn’t sorted. Check it now and log your action.',
    },
  },
  {
    id: 'pak_hendra',
    name: 'Pak Hendra',
    role: { id: 'Spesialis Pajak', en: 'Tax Specialist' },
    department: { id: 'Finance', en: 'Finance' },
    shirtColor: 0x0369a1,
    hairColor: 0x27272a,
    appearance: {
      gender: 'male',
      ageGroup: 'senior',
      skinTone: '#b47d56',
      heightScale: 1.01,
      buildScale: 1.04,
      outfitType: 'formal_shirt',
      topColor: 0xdbeafe,
      accentColor: 0x1e40af,
      bottomType: 'trousers',
      bottomColor: 0x1f2937,
      shoeColor: 0x18181b,
      hairStyle: 'short_crop',
      hairColor: 0x3f3f46,
      hasTie: true,
      tieColor: 0x1e3a8a,
      hasGlasses: true,
      glassesStyle: 'rect',
      lanyardColor: 0x2563eb,
      expression: 'focused',
    },
    position: [-4.88, 0, -5.8],
    rotationY: -Math.PI / 2,
    hasDesk: true,
    homeNodeId: 'fin_west',
    standPos: [-4.0, -5.8],
    initialState: 'Working',
    isQuestNpc: true,
    preferredActivities: ['printer', 'pantry', 'meeting'],
    greeting: {
      id: 'Pagi. Lagi kejar faktur pajak nih, internet jangan sampai lemot ya hari ini.',
      en: 'Morning. Reconciling tax invoices—really hope the network behaves today.',
    },
    clueByTicket: {},
    confirmQuote: {
      id: 'Sip, portal e-Faktur udah kebuka lagi. Makasih, Mas, tutup aja tiketnya.',
      en: 'Tax portal loads again. Thanks, go ahead and close it.',
    },
    complaintQuote: {
      id: 'Situs pajaknya masih muter terus nih, Mas. Udah dicek belum?',
      en: 'Tax site is still spinning forever. Did you check my connection?',
    },
  },
  {
    id: 'mbak_dewi',
    name: 'Mbak Dewi',
    role: { id: 'Analis Payroll', en: 'Payroll Analyst' },
    department: { id: 'Finance', en: 'Finance' },
    shirtColor: 0x2563eb,
    hairColor: 0x1c1917,
    appearance: {
      gender: 'female',
      ageGroup: 'young',
      skinTone: '#d39f79',
      heightScale: 0.94,
      buildScale: 0.94,
      outfitType: 'formal_shirt',
      topColor: 0x3b82f6,
      accentColor: 0xeff6ff,
      bottomType: 'trousers',
      bottomColor: 0x1e293b,
      shoeColor: 0x27272a,
      hairStyle: 'hijab',
      hairColor: 0x1c1917,
      hijabColor: 0x1e3a8a,
      lanyardColor: 0x2563eb,
      expression: 'friendly',
    },
    position: [-1.02, 0, -5.8],
    rotationY: Math.PI / 2,
    hasDesk: true,
    homeNodeId: 'fin_east',
    standPos: [-1.9, -5.8],
    initialState: 'Sitting',
    isQuestNpc: true,
    preferredActivities: ['pantry', 'printer'],
    greeting: {
      id: 'Halo, lagi ngecek payroll bulanan nih. Jangan lupa makan siang nanti ya.',
      en: 'Hey, going through monthly payroll. Don’t skip lunch later.',
    },
    clueByTicket: {},
    confirmQuote: {
      id: 'Alhamdulillah udah kebuka lagi aplikasinya. Makasih banyak ya, boleh ditutup.',
      en: 'App opens cleanly now and payroll data is intact. Thanks, you can close it.',
    },
    complaintQuote: {
      id: 'Masih error nih pas dibuka, Mas. Takutnya gajian telat diproses.',
      en: 'Still throwing errors on launch—really can’t delay payroll.',
    },
  },
  {
    id: 'bu_linda',
    name: 'Bu Linda',
    role: { id: 'Lead Rekrutmen', en: 'Recruitment Lead' },
    department: { id: 'HRD', en: 'HRD' },
    shirtColor: 0x7c3aed,
    hairColor: 0x18181b,
    appearance: {
      gender: 'female',
      ageGroup: 'mid',
      skinTone: '#deae89',
      heightScale: 0.98,
      buildScale: 0.97,
      outfitType: 'blazer',
      topColor: 0xf3e8ff,
      accentColor: 0x5b21b6,
      bottomType: 'skirt',
      bottomColor: 0x2e1065,
      shoeColor: 0x18181b,
      hairStyle: 'long_straight',
      hairColor: 0x1c1917,
      lanyardColor: 0x7c3aed,
      expression: 'warm',
    },
    position: [3.02, 0, -5.8],
    rotationY: -Math.PI / 2,
    hasDesk: true,
    homeNodeId: 'hrd_west',
    standPos: [3.9, -5.8],
    initialState: 'Working',
    isQuestNpc: true,
    preferredActivities: ['meeting', 'printer', 'pantry'],
    greeting: {
      id: 'Sebentar ya, saya ada interview kandidat sepuluh menit lagi.',
      en: 'Quickly please, I have a candidate interview in ten minutes.',
    },
    clueByTicket: {},
    confirmQuote: {
      id: 'Oke, udah bisa login. Makasih cepat tanggap, tutup aja tiketnya.',
      en: 'I’m back in. Appreciate the fast turnaround—close the ticket.',
    },
    complaintQuote: {
      id: 'Masih ketolak di layar login nih. Kandidatnya udah di lobi lho.',
      en: 'Still locked out of login. Candidate is already in the lobby.',
    },
  },
  {
    id: 'mas_fajar',
    name: 'Mas Fajar',
    role: { id: 'Staf Administrasi', en: 'Admin Staff' },
    department: { id: 'HRD / Admin', en: 'HRD / Admin' },
    shirtColor: 0x4f46e5,
    hairColor: 0x18181b,
    appearance: {
      gender: 'male',
      ageGroup: 'young',
      skinTone: '#c9936a',
      heightScale: 1.0,
      buildScale: 0.96,
      outfitType: 'formal_shirt',
      topColor: 0xe0e7ff,
      accentColor: 0x4338ca,
      bottomType: 'trousers',
      bottomColor: 0x1e293b,
      shoeColor: 0x27272a,
      hairStyle: 'short_part',
      hairColor: 0x18181b,
      hasTie: true,
      tieColor: 0x4f46e5,
      lanyardColor: 0x7c3aed,
      expression: 'friendly',
    },
    position: [6.98, 0, -5.8],
    rotationY: Math.PI / 2,
    hasDesk: true,
    homeNodeId: 'hrd_east',
    standPos: [6.1, -5.8],
    initialState: 'Sitting',
    isQuestNpc: true,
    preferredActivities: ['printer', 'corridor', 'pantry'],
    greeting: {
      id: 'Yo, lagi beresin arsip kontrak sama stok ATK. Aman di ruang IT?',
      en: 'Hey, sorting contract archives and stationery stock. Everything quiet in IT?',
    },
    clueByTicket: {},
    confirmQuote: {
      id: 'Sip, folder share-nya udah muncul lagi. Makasih bro, close aja.',
      en: 'Shared drive is back up. Thanks man, close it out.',
    },
    complaintQuote: {
      id: 'Masih Access Denied pas buka folder arsip, Mas.',
      en: 'Still getting Access Denied on the archive share.',
    },
  },
  {
    id: 'mbak_nadia',
    name: 'Mbak Nadia',
    role: { id: 'Spesialis Media Sosial', en: 'Social Media Specialist' },
    department: { id: 'Marketing', en: 'Marketing' },
    shirtColor: 0xdb2777,
    hairColor: 0x292524,
    appearance: {
      gender: 'female',
      ageGroup: 'young',
      skinTone: '#e5bc9c',
      heightScale: 0.94,
      buildScale: 0.92,
      outfitType: 'smart_casual',
      topColor: 0xec4899,
      accentColor: 0xfdf2f8,
      bottomType: 'trousers',
      bottomColor: 0x334155,
      shoeColor: 0xf8fafc,
      hairStyle: 'ponytail',
      hairColor: 0x3f2318,
      lanyardColor: 0xf59e0b,
      expression: 'friendly',
    },
    position: [-13.4, 0, 9.58],
    rotationY: 0,
    hasDesk: true,
    homeNodeId: 'mkt_w2',
    standPos: [-12.1, 9.0],
    initialState: 'Working',
    isQuestNpc: true,
    preferredActivities: ['pantry', 'meeting', 'corridor'],
    greeting: {
      id: 'Eh kalau PC aku lemot, bukan gara-gara aku instal apa-apa ya. Emang dari kemarin udah gitu kok.',
      en: 'Hey, if my PC is slow, I didn’t install anything weird. It’s just been like that.',
    },
    clueByTicket: {},
    confirmQuote: {
      id: 'Nah kan, beneran sistemnya yang berat. Udah enteng sekarang, close aja ya.',
      en: 'See, told you it was the system. Feels faster now, go ahead and close it.',
    },
    complaintQuote: {
      id: 'Masih nge-lag banget nih. Padahal aku cuma buka empat puluh tab doang.',
      en: 'Still super laggy. And I only have like forty tabs open.',
    },
  },
  {
    id: 'mas_rizky',
    name: 'Mas Rizky',
    role: { id: 'Strategi SEO & Konten', en: 'SEO & Content Strategist' },
    department: { id: 'Marketing', en: 'Marketing' },
    shirtColor: 0xd97706,
    hairColor: 0x18181b,
    appearance: {
      gender: 'male',
      ageGroup: 'young',
      skinTone: '#c0875f',
      heightScale: 1.04,
      buildScale: 0.98,
      outfitType: 'smart_casual',
      topColor: 0xd97706,
      accentColor: 0xfef3c7,
      bottomType: 'trousers',
      bottomColor: 0x1e293b,
      shoeColor: 0x3f3f46,
      hairStyle: 'wavy_short',
      hairColor: 0x18181b,
      hasGlasses: true,
      glassesStyle: 'rect',
      lanyardColor: 0xf59e0b,
      expression: 'friendly',
    },
    position: [-8.4, 0, 9.58],
    rotationY: 0,
    hasDesk: true,
    homeNodeId: 'mkt_e2',
    standPos: [-9.6, 9.0],
    initialState: 'Working',
    isQuestNpc: true,
    preferredActivities: ['printer', 'pantry', 'meeting'],
    greeting: {
      id: 'Bro, kalau ada yang nanya laporan SEO, bilang aja masih nunggu approval IT ya, hehe.',
      en: 'Hey man, if anyone asks about the SEO report, just say it’s pending IT setup, alright?',
    },
    clueByTicket: {},
    confirmQuote: {
      id: 'Oke udah keinstal ya. Ya udah, nanti gua kerjain habis makan siang. Close aja.',
      en: 'Cool, it’s installed. I’ll get to it after lunch. Close the ticket.',
    },
    complaintQuote: {
      id: 'Belum bisa jalanin laporan nih sebelum aplikasinya beres. Gua nggak salah ya kalau telat.',
      en: 'Can’t run the report until the app is up. Not on me if it slips.',
    },
  },
  {
    id: 'mas_bagas',
    name: 'Mas Bagas',
    role: { id: 'Teknisi Jaringan Junior', en: 'Junior Network Technician' },
    department: { id: 'IT Support', en: 'IT Support' },
    shirtColor: 0x0d9488,
    hairColor: 0x18181b,
    appearance: {
      gender: 'male',
      ageGroup: 'young',
      skinTone: '#b07852',
      heightScale: 0.99,
      buildScale: 0.97,
      outfitType: 'uniform',
      topColor: 0x0d9488,
      accentColor: 0x0f172a,
      bottomType: 'trousers',
      bottomColor: 0x1f2937,
      shoeColor: 0x09090b,
      hairStyle: 'short_crop',
      hairColor: 0x18181b,
      lanyardColor: 0x14b8a6,
      expression: 'focused',
    },
    position: [-8.82, 0, -5.8],
    rotationY: Math.PI / 2,
    hasDesk: true,
    homeNodeId: 'it_east',
    standPos: [-9.8, -6.2],
    initialState: 'Working',
    preferredActivities: ['pantry', 'corridor', 'printer'],
    greeting: {
      id: 'Gua lagi mantau log firewall sama backup dulu. Lu pegang tiket lantai ya, kalau butuh cek switch colek aja.',
      en: 'I’m watching firewall logs and backups. You take the floor tickets—ping me if you need switch checks.',
    },
    clueByTicket: {},
    confirmQuote: {
      id: 'Rapi tuh, aman lah.',
      en: 'Clean fix.',
    },
    complaintQuote: {
      id: 'Inget aja: T568B mulai Putih-Oranye, T568A mulai Putih-Hijau. Jangan ketuker.',
      en: 'Just remember: T568B starts White-Orange, T568A starts White-Green.',
    },
  },
  {
    id: 'pak_agus',
    name: 'Pak Agus',
    role: { id: 'Koordinator Operasional', en: 'Operations Coordinator' },
    department: { id: 'Operasional', en: 'Operations' },
    shirtColor: 0x0f766e,
    hairColor: 0x27272a,
    appearance: {
      gender: 'male',
      ageGroup: 'senior',
      skinTone: '#a9724e',
      heightScale: 1.04,
      buildScale: 1.07,
      outfitType: 'batik',
      batikVariant: 'emerald_gold',
      topColor: 0x065f46,
      accentColor: 0xeab308,
      bottomType: 'trousers',
      bottomColor: 0x1e293b,
      shoeColor: 0x1c1917,
      hairStyle: 'slick_back',
      hairColor: 0x52525b,
      lanyardColor: 0x10b981,
      expression: 'focused',
    },
    position: [-3.2, 0, 0.0],
    rotationY: Math.PI / 2,
    hasDesk: false,
    homeNodeId: 'c_w3',
    initialState: 'Walking',
    initialErrand: 'meeting',
    isQuestNpc: true,
    preferredActivities: ['meeting', 'corridor', 'pantry'],
    greeting: {
      id: 'Wi-Fi lantai ini kok makin hari makin lemot aja sih? IT nggak pernah ngecek router ya?',
      en: 'Office Wi-Fi gets worse every week. Does IT ever actually check the routers?',
    },
    clueByTicket: {},
    confirmQuote: {
      id: 'Oke, udah stabil lagi koneksinya. Tolong dijaga jangan putus-putus lagi pas rapat.',
      en: 'Alright, connection’s stable again. Keep it that way during calls.',
    },
    complaintQuote: {
      id: 'Masih putus-nyambung terus nih. Coba dicek beneran itu Core Switch-nya.',
      en: 'Still dropping out every five minutes. Check the Core Switch properly.',
    },
  },
  {
    id: 'mbak_putri',
    name: 'Mbak Putri',
    role: { id: 'Administrasi Umum', en: 'General Administration' },
    department: { id: 'Administrasi', en: 'Administration' },
    shirtColor: 0xe11d48,
    hairColor: 0x1c1917,
    appearance: {
      gender: 'female',
      ageGroup: 'young',
      skinTone: '#d9a782',
      heightScale: 0.95,
      buildScale: 0.95,
      outfitType: 'batik',
      batikVariant: 'maroon_gold',
      topColor: 0x881337,
      accentColor: 0xf59e0b,
      bottomType: 'skirt',
      bottomColor: 0x1e293b,
      shoeColor: 0x18181b,
      hairStyle: 'long_straight',
      hairColor: 0x1c1917,
      lanyardColor: 0xe11d48,
      expression: 'friendly',
    },
    position: [-3.5, 0, 5.9],
    rotationY: 0,
    hasDesk: false,
    homeNodeId: 'prt_front',
    initialState: 'Interacting',
    initialErrand: 'printer',
    preferredActivities: ['printer', 'corridor', 'pantry'],
    greeting: {
      id: 'Eh Mas, ini printer lampunya kedip kuning itu artinya tintanya habis atau gimana ya?',
      en: 'Hey, the printer’s blinking amber—does that mean it’s out of ink or something?',
    },
    clueByTicket: {},
    confirmQuote: {
      id: 'Wah udah jalan lagi printernya, makasih Mas!',
      en: 'Oh nice, it’s printing again. Thanks!',
    },
    complaintQuote: {
      id: 'Tiap jam sembilan pasti rebutan printer di sini.',
      en: 'Nine AM is always a traffic jam at this printer.',
    },
  },
  {
    id: 'mas_dimas',
    name: 'Mas Dimas',
    role: { id: 'Staf Pengadaan', en: 'Procurement Staff' },
    department: { id: 'Operasional', en: 'Operations' },
    shirtColor: 0x15803d,
    hairColor: 0x18181b,
    appearance: {
      gender: 'male',
      ageGroup: 'mid',
      skinTone: '#c38c63',
      heightScale: 1.06,
      buildScale: 1.04,
      outfitType: 'smart_casual',
      topColor: 0x15803d,
      accentColor: 0xdcfce7,
      bottomType: 'trousers',
      bottomColor: 0x3f3f46,
      shoeColor: 0x292524,
      hairStyle: 'short_part',
      hairColor: 0x18181b,
      lanyardColor: 0x10b981,
      expression: 'friendly',
    },
    position: [13.5, 0, 9.8],
    rotationY: 0,
    hasDesk: false,
    homeNodeId: 'pan_counter',
    initialState: 'Interacting',
    initialErrand: 'pantry',
    preferredActivities: ['pantry', 'corridor', 'meeting'],
    greeting: {
      id: 'Ngopi dulu bentar sebelum vendor datang. Stok sparepart IT kemarin udah gua taruh di gudang ya.',
      en: 'Quick coffee before the vendor shows up. Dropped the IT spare parts off in stock yesterday.',
    },
    clueByTicket: {},
    confirmQuote: {
      id: 'Sip, lanjut bro.',
      en: 'Cheers, catch you later.',
    },
    complaintQuote: {
      id: 'Kalau butuh part baru, bikin request-nya jangan mepet sore ya.',
      en: 'If you need new parts, submit the PO before late afternoon.',
    },
  },
  {
    id: 'bu_siti',
    name: 'Bu Siti',
    role: { id: 'Auditor Keuangan', en: 'Finance Auditor' },
    department: { id: 'Finance', en: 'Finance' },
    shirtColor: 0x1e40af,
    hairColor: 0x1c1917,
    appearance: {
      gender: 'female',
      ageGroup: 'senior',
      skinTone: '#c7926b',
      heightScale: 0.95,
      buildScale: 0.99,
      outfitType: 'batik',
      batikVariant: 'parang_navy',
      topColor: 0x1e40af,
      accentColor: 0xeab308,
      bottomType: 'skirt',
      bottomColor: 0x1e293b,
      shoeColor: 0x18181b,
      hairStyle: 'hijab',
      hairColor: 0x1c1917,
      hijabColor: 0xd97706,
      hasGlasses: true,
      glassesStyle: 'rect',
      lanyardColor: 0x2563eb,
      expression: 'warm',
    },
    position: [0.3, 0, 7.2],
    rotationY: Math.PI / 2,
    hasDesk: false,
    homeNodeId: 'meet_w',
    initialState: 'Interacting',
    initialErrand: 'meeting',
    preferredActivities: ['meeting', 'printer', 'pantry'],
    greeting: {
      id: 'Pagi, Mas. Ini TV Ruang Meeting kabelnya yang mana ya buat nyolok laptop? Bingung saya.',
      en: 'Morning. Which cable in here plugs into a laptop? I always mix them up.',
    },
    clueByTicket: {},
    confirmQuote: {
      id: 'Makasih ya Mas, Ruang Meeting-nya udah siap dipakai.',
      en: 'Thanks, Meeting Room is good to go now.',
    },
    complaintQuote: {
      id: 'Semoga presentasi audit nanti nggak mati lampu atau macet lagi.',
      en: 'Just hope nothing cuts out during the audit review.',
    },
  },
  {
    id: 'mas_yoga',
    name: 'Mas Yoga',
    role: { id: 'Brand Strategist', en: 'Brand Strategist' },
    department: { id: 'Marketing', en: 'Marketing' },
    shirtColor: 0xc2410c,
    hairColor: 0x18181b,
    appearance: {
      gender: 'male',
      ageGroup: 'young',
      skinTone: '#d49f77',
      heightScale: 1.02,
      buildScale: 0.96,
      outfitType: 'smart_casual',
      topColor: 0x0284c7,
      accentColor: 0xe0f2fe,
      bottomType: 'trousers',
      bottomColor: 0x334155,
      shoeColor: 0x1e293b,
      hairStyle: 'wavy_short',
      hairColor: 0x27272a,
      lanyardColor: 0xf59e0b,
      expression: 'friendly',
    },
    position: [5.3, 0, 7.2],
    rotationY: -Math.PI / 2,
    hasDesk: false,
    homeNodeId: 'meet_e',
    initialState: 'Interacting',
    initialErrand: 'meeting',
    preferredActivities: ['meeting', 'pantry', 'corridor'],
    greeting: {
      id: 'Eh anak IT! Tadi Bu Maya nanyain progres tiket tuh, udah gua bilangin kok tim kita kerja bareng rapi, hehe.',
      en: 'Hey IT! Maya was just asking about ticket progress—told her we’re all crushing it, obviously.',
    },
    clueByTicket: {},
    confirmQuote: {
      id: 'Sip mantap, nanti gua sebutin nama lu pas sync sama Bu Maya.',
      en: 'Solid, I’ll mention it next time I sync with Maya.',
    },
    complaintQuote: {
      id: 'Jangan sampai AC atau proyektor mati pas Bu Maya masuk ya, nggak enak diliatnya.',
      en: 'Don’t let the AC or TV die when Maya walks in—bad optics.',
    },
  },
  {
    id: 'mbak_tika',
    name: 'Mbak Tika',
    role: { id: 'HR Operasional', en: 'HR Operations' },
    department: { id: 'HRD', en: 'HRD' },
    shirtColor: 0x9333ea,
    hairColor: 0x1c1917,
    appearance: {
      gender: 'female',
      ageGroup: 'young',
      skinTone: '#dca984',
      heightScale: 0.96,
      buildScale: 0.94,
      outfitType: 'formal_shirt',
      topColor: 0xa855f7,
      accentColor: 0xfaf5ff,
      bottomType: 'trousers',
      bottomColor: 0x1e293b,
      shoeColor: 0x18181b,
      hairStyle: 'bob',
      hairColor: 0x1c1917,
      lanyardColor: 0x7c3aed,
      expression: 'friendly',
    },
    position: [5.0, 0, 0.0],
    rotationY: -Math.PI / 2,
    hasDesk: false,
    homeNodeId: 'c_e2',
    initialState: 'Walking',
    initialErrand: 'printer',
    preferredActivities: ['printer', 'pantry', 'corridor'],
    greeting: {
      id: 'Hai! Lagi jalan bolak-balik antar HRD dan Area Printer buat dokumen orientasi.',
      en: 'Hi! Walking over to check on HRD’s onboarding printouts.',
    },
    clueByTicket: {},
    confirmQuote: {
      id: 'Makasih sudah bantu kelancaran kerja HRD!',
      en: 'Thanks for keeping things moving!',
    },
    complaintQuote: {
      id: 'Lumayan olahraga jalan kaki di koridor hari ini.',
      en: 'Lots of walking between HRD and the printer today.',
    },
  },
  {
    id: 'pak_wahyu',
    name: 'Pak Wahyu',
    role: { id: 'Staf Facility & Operasional', en: 'Facility & Operations Staff' },
    department: { id: 'Operasional', en: 'Operations' },
    shirtColor: 0x475569,
    hairColor: 0x27272a,
    appearance: {
      gender: 'male',
      ageGroup: 'mid',
      skinTone: '#a56e4b',
      heightScale: 1.03,
      buildScale: 1.05,
      outfitType: 'uniform',
      topColor: 0x334155,
      accentColor: 0xf59e0b,
      bottomType: 'trousers',
      bottomColor: 0x0f172a,
      shoeColor: 0x18181b,
      hairStyle: 'short_crop',
      hairColor: 0x27272a,
      lanyardColor: 0xf59e0b,
      expression: 'serious',
    },
    position: [-7.5, 0, 0.0],
    rotationY: Math.PI / 2,
    hasDesk: false,
    homeNodeId: 'c_w2',
    initialState: 'Walking',
    initialErrand: 'pantry',
    preferredActivities: ['pantry', 'corridor', 'meeting'],
    greeting: {
      id: 'Selamat pagi! Lagi patroli pengecekan rutin fasilitas gedung di koridor utama.',
      en: 'Good morning! Doing a routine floor check along the main corridor.',
    },
    clueByTicket: {},
    confirmQuote: {
      id: 'Koordinasi antara tim IT dan Facility memang harus selalu solid!',
      en: 'Great coordination between IT and Facility!',
    },
    complaintQuote: {
      id: 'Kalau ketemu gangguan listrik tegangan tinggi atau AC error freon, langsung eskalasi ke Facility ya.',
      en: 'If you ever spot an electrical or HVAC fault, escalate it to Facility right away.',
    },
  },
];

type DeskWorkSubMode =
  | 'typing'
  | 'mouse'
  | 'reading'
  | 'phone_call'
  | 'stretching'
  | 'yawning'
  | 'sipping_coffee'
  | 'checking_watch'
  | 'frustrated_device';

export interface NpcSocialContext {
  playerRep: number;
  getTrust: (npcId: string) => number;
  overheatActive: boolean;
  urgentIncidentActive: boolean;
  cascadeActive?: boolean;
  disruptedNpcIds?: Set<string>;
  officeMinute?: number;
}

export interface AmbientChatterEvent {
  speaker: string;
  text: LocalizedText;
}

interface NpcPersonality {
  trait: NpcPersonalityType;
  workPace: number;
  sociability: number;
  errandChance: number;
  stretchChance: number;
  yawnChance: number;
  watchCheckChance: number;
  blinkIntervalMin: number;
  blinkIntervalMax: number;
  idleMin: number;
  idleMax: number;
  phaseOffset: number;
}

const AMBIENT_CHATTER_PANTRY: LocalizedText[] = [
  {
    id: 'Kopi pantry hari ini lumayan nendang nih, cocok buat ngejar closing.',
    en: 'Pantry coffee actually hits strong today—just what I need for closing.',
    ja: '今日のパントリーのコーヒー、かなり濃いめで目が覚めるね。',
    zh: '今天茶水间的咖啡挺提神的，刚好赶报表用。',
  },
  {
    id: 'Nanti makan siang pesen ayam geprek bareng yuk, biar hemat ongkir.',
    en: 'Wanna split a lunch delivery later? Saves on the delivery fee.',
    ja: 'お昼、一緒にデリバリー頼まない？送料割り勘しようよ。',
    zh: '中午一起拼单点外卖吧，省点配送费。',
  },
  {
    id: 'Galon dispenser tadi udah diganti Pak Wahyu, dinginnya mantap.',
    en: 'Pak Wahyu just swapped the water jug—cold tap is working great.',
    ja: 'さっきワヒュさんがウォーターサーバーのボトル替えてくれたよ。',
    zh: '刚刚 Wahyu 刚换了饮水机桶，冰水很足。',
  },
];

const AMBIENT_CHATTER_PRINTER: LocalizedText[] = [
  {
    id: 'Duh, antrean printer pagi ini panjang bener. Semoga kertasnya nggak nyangkut lagi.',
    en: 'Print queue is packed this morning. Fingers crossed it doesn’t jam again.',
    ja: '今朝はプリンター混んでるね。また紙詰まりしないといいけど。',
    zh: '今早打印机排长队了，希望别再卡纸。',
  },
  {
    id: 'Tadi baru nge-print kontrak 20 halaman, untung tonernya masih aman.',
    en: 'Just printed a 20-page contract—glad the toner held up.',
    ja: 'さっき契約書20枚刷ったけど、トナー足りてよかった。',
    zh: '刚打了二十页合同，还好碳粉够用。',
  },
];

const AMBIENT_CHATTER_OFFICE: LocalizedText[] = [
  {
    id: 'Eh, laporan Q4 diminta Bu Maya sebelum jam empat sore lho.',
    en: 'Heads up, Maya wants the Q4 report before 4 PM.',
    ja: 'マヤさん、Q4レポート16時までだってよ。',
    zh: '提醒一下，Maya 要在下午四点前看到 Q4 报告。',
  },
  {
    id: 'AC ruang meeting kemarin agak hangat ya, katanya udah dilaporkan ke IT.',
    en: 'Meeting room AC felt warm yesterday—heard someone logged an IT ticket.',
    ja: '会議室のエアコン昨日ぬるかったよね、ITに連絡したらしいよ。',
    zh: '昨天会议室空调有点不够凉，听说已经报 IT 了。',
  },
  {
    id: 'Abis ini ada sync sebentar sama tim Marketing soal banner promo.',
    en: 'Got a quick sync with Marketing about the promo banners right after this.',
    ja: 'このあとマーケティングとバナーの打ち合わせがあるんだ。',
    zh: '等下还要和市场部快速对一下促销横幅。',
  },
];

const AMBIENT_CHATTER_HIGH_REP: LocalizedText[] = [
  {
    id: 'Anak IT baru itu gercep juga ya, tiket kemarin beres nggak pakai lama.',
    en: 'The new IT intern is actually super sharp—cleared yesterday’s ticket fast.',
    ja: '新しいITインターン、対応早くて助かるよね。',
    zh: '新来的 IT 实习生手脚挺麻利，昨天的工单很快就修好了。',
  },
  {
    id: 'Enak sekarang kalau PC bermasalah, tim IT langsung turun ngecek rapi.',
    en: 'Nice having reliable IT support lately—they actually check everything properly.',
    ja: '最近のITサポートは丁寧で安心できるね。',
    zh: '最近电脑出问题找 IT 靠谱多了，排查得很仔细。',
  },
];

const AMBIENT_CHATTER_LOW_REP: LocalizedText[] = [
  {
    id: 'Hati-hati kalau lapor tiket, kemarin antreannya lumayan lama baru dicek.',
    en: 'Log your ticket early—queue took a while to get looked at yesterday.',
    ja: 'チケット早めに出した方がいいよ、昨日ちょっと待たされたし。',
    zh: '报修尽量早点提，昨天等了好一会儿才来查。',
  },
];

const AMBIENT_CHATTER_ALARM: LocalizedText[] = [
  {
    id: 'Eh, itu bunyi alarm dari Ruang Server ya? Semoga jaringan kantor nggak ikut mati!',
    en: 'Wait, is that an alarm from the Server Room? Hope the network stays up!',
    ja: 'あれ、サーバールームからアラーム鳴ってない？ネット落ちなきゃいいけど！',
    zh: '诶，那是机房的警报声吗？希望别断网！',
  },
  {
    id: 'Waduh, ada insiden darurat tuh. Tim IT pasti lagi sibuk berat sekarang.',
    en: 'Whoa, sounds like an urgent incident—IT must be scrambling right now.',
    ja: 'うわ、緊急インシデントみたい。ITチーム大変そう。',
    zh: '哇，好像出紧急故障了，IT 团队现在肯定忙坏了。',
  },
];

export interface NpcAgent {
  profile: NpcProfile;
  rig: NpcRig;
  mesh: THREE.Group;
  shadow: THREE.Mesh;
  state: NpcState;
  resumeState: NpcState;
  mood: NpcMood;
  personality: NpcPersonality;
  workSubMode: DeskWorkSubMode;
  workSubTimer: number;
  postureLeanOffset: number;
  postureYawOffset: number;
  postureShiftTimer: number;
  standingMicroMode: 'normal' | 'watch' | 'stretch' | 'phone';
  standingMicroTimer: number;
  currentErrand: NpcActivityKind | null;
  discussPartnerId: string | null;
  discussCooldown: number;
  discussRoleSeed: number;
  blinkTimer: number;
  blinkRemaining: number;
  gazeTargetX: number;
  gazeTargetY: number;
  gazeTimer: number;
  stateTimer: number;
  x: number;
  z: number;
  rotY: number;
  speed: number;
  path: Point2D[];
  pathIndex: number;
  walkCycle: number;
  stuckTimer: number;
  lastProgressX: number;
  lastProgressZ: number;
  blockedByPlayerTimer: number;
  hasActiveIssue: boolean;
  briefingSpot: BriefingNpcSpot | null;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function damp(cur: number, target: number, lambda: number, dt: number): number {
  const f = 1 - Math.exp(-lambda * Math.min(dt, 0.1));
  return cur + (target - cur) * f;
}

function dampRot(
  obj: THREE.Object3D,
  tx: number,
  ty: number,
  tz: number,
  lambda: number,
  dt: number,
): void {
  obj.rotation.x = damp(obj.rotation.x, tx, lambda, dt);
  obj.rotation.y = damp(obj.rotation.y, ty, lambda, dt);
  obj.rotation.z = damp(obj.rotation.z, tz, lambda, dt);
}

export class NpcSystem {
  public group: THREE.Group;
  public interactables: Interactable[] = [];
  public agents: Map<string, NpcAgent> = new Map();
  public visibleNpcCount = 0;
  private nav: OfficeNavGraph;
  private collision: CollisionWorld;
  private frameCounter = 0;
  private dynamicObstacleCache: DynamicObstacle[] = [];
  private npcCullDistSq = 36 * 36;
  private npcDetailDistSq = 11 * 11;
  private frustum = new THREE.Frustum();
  private projScreenMat = new THREE.Matrix4();
  private tmpSphere = new THREE.Sphere(new THREE.Vector3(), 1.15);
  private ambientChatterCooldown = 7.5;
  private onAmbientChatter: ((ev: AmbientChatterEvent) => void) | null = null;

  constructor(nav: OfficeNavGraph, collision: CollisionWorld) {
    this.nav = nav;
    this.collision = collision;
    this.group = new THREE.Group();
    this.group.name = 'OfficeNPCs';

    this.spawnAll();
    this.visibleNpcCount = this.agents.size;
  }

  setAmbientChatterListener(cb: (ev: AmbientChatterEvent) => void): void {
    this.onAmbientChatter = cb;
  }

  setShadowCasting(enabled: boolean): void {
    for (const agent of this.agents.values()) {
      for (const m of agent.rig.shadowCasters) {
        m.castShadow = enabled;
      }
    }
  }

  private maxVisibleNpcs = 20;

  setCullDistances(cullDist: number, detailDist: number): void {
    this.npcCullDistSq = cullDist * cullDist;
    this.npcDetailDistSq = detailDist * detailDist;
  }

  setMaxVisibleNpcs(maxCount: number): void {
    this.maxVisibleNpcs = Math.max(8, Math.min(20, Math.round(maxCount)));
  }

  private spawnAll(): void {
    const shadowMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      uniforms: { uOpacity: { value: 0.42 } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          float alpha = (1.0 - smoothstep(0.15, 1.0, d)) * uOpacity;
          gl_FragColor = vec4(0.02, 0.04, 0.08, alpha);
        }
      `,
    });
    const shadowGeo = new THREE.PlaneGeometry(0.84, 0.84);
    shadowGeo.rotateX(-Math.PI / 2);
    const npcProxyGeo = new THREE.BoxGeometry(0.64, 1.78, 0.56);
    const npcProxyMat = new THREE.MeshBasicMaterial({ visible: false, depthWrite: false });

    const subModes: DeskWorkSubMode[] = ['typing', 'mouse', 'reading', 'phone_call', 'sipping_coffee'];

    NPC_PROFILES.forEach((profile, index) => {
      const rig = buildDetailedNpc(profile.appearance);
      const npcMesh = rig.root;

      const initState: NpcState = profile.initialState ?? (profile.hasDesk ? 'Working' : 'Idle');
      npcMesh.position.set(profile.position[0], 0, profile.position[2]);
      npcMesh.rotation.y = profile.rotationY;

      // Single zero-draw-call raycast proxy box for fast interaction checks
      const rayProxy = new THREE.Mesh(npcProxyGeo, npcProxyMat);
      rayProxy.position.set(0, 0.9, 0);
      npcMesh.add(rayProxy);

      this.group.add(npcMesh);

      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.position.set(profile.position[0], 0.015, profile.position[2]);
      this.group.add(shadow);

      // Unique seeded personality per NPC modulated by their social/office personality archetype
      const s1 = Math.sin(index * 12.9898 + 4.1414) * 43758.5453;
      const frac1 = s1 - Math.floor(s1);
      const s2 = Math.sin(index * 78.233 + 1.713) * 19341.231;
      const frac2 = s2 - Math.floor(s2);
      const trait = getNpcPersonality(profile.id);

      const paceBoost =
        trait === 'rushed_impatient' || trait === 'supervisor_evaluator'
          ? 0.28
          : trait === 'shirker'
            ? -0.20
            : trait === 'grumpy_toxic'
              ? 0.14
              : 0;
      const socBoost =
        trait === 'brown_noser' || trait === 'helpful_coworker'
          ? 0.26
          : trait === 'grumpy_toxic' || trait === 'supervisor_evaluator'
            ? -0.18
            : 0;

      const personality: NpcPersonality = {
        trait,
        workPace: clamp(0.86 + frac1 * 0.34 + paceBoost, 0.65, 1.48),
        sociability: clamp(0.40 + frac2 * 0.45 + socBoost, 0.22, 0.95),
        errandChance: clamp(0.32 + frac1 * 0.32 + (trait === 'shirker' ? 0.16 : 0), 0.24, 0.78),
        stretchChance: trait === 'shirker' ? 0.16 : trait === 'patient_cooperative' ? 0.10 : 0.07,
        yawnChance: trait === 'shirker' ? 0.14 : 0.05,
        watchCheckChance:
          trait === 'rushed_impatient' || trait === 'supervisor_evaluator' || trait === 'grumpy_toxic'
            ? 0.16
            : 0.06,
        blinkIntervalMin: 2.4 + frac2 * 1.4,
        blinkIntervalMax: 4.8 + frac1 * 2.4,
        idleMin: 4.5 + frac2 * 4.5,
        idleMax: 11.5 + frac1 * 9.5,
        phaseOffset: index * 1.73 + frac1 * 4.2,
      };

      const staggeredTimer = 5.5 + ((index * 4.3 + frac2 * 9.0) % 17);
      const defaultMood: NpcMood =
        trait === 'grumpy_toxic' || profile.appearance.expression === 'serious'
          ? 'focused'
          : profile.appearance.expression === 'friendly' || profile.appearance.expression === 'warm'
            ? 'friendly'
            : 'calm';

      const walkSpeedBase =
        trait === 'rushed_impatient' || trait === 'supervisor_evaluator'
          ? 1.38
          : trait === 'shirker'
            ? 1.04
            : 1.18;

      const agent: NpcAgent = {
        profile,
        rig,
        mesh: npcMesh,
        shadow,
        state: initState,
        resumeState: initState,
        mood: defaultMood,
        personality,
        workSubMode: subModes[(index + Math.floor(frac1 * 5)) % subModes.length],
        workSubTimer: 4.2 + frac2 * 7.8,
        postureLeanOffset: (frac1 - 0.5) * 0.06,
        postureYawOffset: (frac2 - 0.5) * 0.08,
        postureShiftTimer: 6.0 + frac1 * 9.0,
        standingMicroMode: 'normal',
        standingMicroTimer: 4.5 + frac2 * 6.5,
        currentErrand: profile.initialErrand ?? null,
        discussPartnerId: null,
        discussCooldown: 5 + frac1 * 12,
        discussRoleSeed: frac2,
        blinkTimer: personality.blinkIntervalMin + frac1 * 2.5,
        blinkRemaining: 0,
        gazeTargetX: 0,
        gazeTargetY: 0,
        gazeTimer: 1.5 + frac2 * 3.0,
        stateTimer: staggeredTimer,
        x: profile.position[0],
        z: profile.position[2],
        rotY: profile.rotationY,
        speed: walkSpeedBase + frac1 * 0.22,
        path: [],
        pathIndex: 0,
        walkCycle: index * 1.17,
        stuckTimer: 0,
        lastProgressX: profile.position[0],
        lastProgressZ: profile.position[2],
        blockedByPlayerTimer: 0,
        hasActiveIssue: false,
        briefingSpot: null,
      };

      if (initState === 'Walking' && profile.initialErrand) {
        this.assignActivityRoute(agent, profile.initialErrand);
      }

      this.agents.set(profile.id, agent);
      this.dynamicObstacleCache.push({
        id: profile.id,
        x: agent.x,
        z: agent.z,
        radius: 0.34,
      });

      this.interactables.push({
        id: `npc_${profile.id}`,
        label: profile.name,
        labelLoc: {
          id: `${profile.name} (${profile.department.id})`,
          en: `${profile.name} (${profile.department.en})`,
        },
        actionText: profile.name,
        actionKey: 'act_talk_to',
        kind: 'npc',
        targetId: profile.id,
        object: rayProxy,
        visualObject: npcMesh,
        maxDistance: 3.1,
      });
    });
  }

  get(id: string): NpcAgent | undefined {
    return this.agents.get(id);
  }

  getDynamicObstacles(): DynamicObstacle[] {
    let i = 0;
    for (const agent of this.agents.values()) {
      const obs = this.dynamicObstacleCache[i++];
      obs.x = agent.x;
      obs.z = agent.z;
    }
    return this.dynamicObstacleCache;
  }

  private endDiscussion(agent: NpcAgent): void {
    if (agent.discussPartnerId) {
      const partner = this.agents.get(agent.discussPartnerId);
      agent.discussPartnerId = null;
      agent.discussCooldown = 18 + Math.random() * 18;
      if (partner && partner.discussPartnerId === agent.profile.id) {
        partner.discussPartnerId = null;
        partner.discussCooldown = 18 + Math.random() * 18;
        if (partner.state === 'Discussing') {
          partner.state = partner.profile.hasDesk ? 'Returning' : 'Idle';
          if (partner.state === 'Returning') {
            this.assignReturnHomeRoute(partner);
          } else {
            partner.stateTimer = 3 + Math.random() * 5;
          }
        }
      }
    }
  }

  startTalking(npcId: string, playerX: number, playerZ: number): void {
    const agent = this.agents.get(npcId);
    if (!agent) return;
    if (agent.state === 'Discussing') {
      this.endDiscussion(agent);
      agent.resumeState = agent.profile.hasDesk ? 'Idle' : 'Idle';
    } else if (agent.state !== 'Talking') {
      agent.resumeState = agent.state;
    }
    agent.state = 'Talking';
    const dx = playerX - agent.x;
    const dz = playerZ - agent.z;
    if (dx * dx + dz * dz > 0.01) {
      agent.rotY = Math.atan2(dx, dz);
      agent.mesh.rotation.y = agent.rotY;
    }
  }

  stopTalking(npcId: string): void {
    const agent = this.agents.get(npcId);
    if (!agent || agent.state !== 'Talking') return;
    agent.state = agent.resumeState;
    if (agent.state === 'Sitting' || agent.state === 'Working') {
      agent.rotY = agent.profile.rotationY;
    }
  }

  private assignActivityRoute(agent: NpcAgent, activity: NpcActivityKind): boolean {
    const candidates = this.nav.getActivityNodes(activity);
    if (candidates.length === 0) return false;
    let bestNode = candidates[0];
    let bestScore = -Infinity;
    for (const node of candidates) {
      let minNpcDist = 99;
      for (const other of this.agents.values()) {
        if (other === agent) continue;
        const d = Math.hypot(other.x - node.x, other.z - node.z);
        if (d < minNpcDist) minNpcDist = d;
      }
      const jitter = Math.random() * 0.55;
      const score = Math.min(minNpcDist, 3.0) + jitter;
      if (score > bestScore) {
        bestScore = score;
        bestNode = node;
      }
    }

    const startNode = this.nav.findNearestNode(agent.x, agent.z);
    const path = this.nav.findPath(startNode.id, bestNode.id);
    if (path.length === 0) return false;

    agent.currentErrand = activity;
    agent.path = path;
    agent.pathIndex = 0;
    agent.state = 'Walking';
    agent.stuckTimer = 0;
    agent.lastProgressX = agent.x;
    agent.lastProgressZ = agent.z;
    return true;
  }

  private assignReturnHomeRoute(agent: NpcAgent): void {
    const startNode = this.nav.findNearestNode(agent.x, agent.z);
    const path = this.nav.findPath(startNode.id, agent.profile.homeNodeId);
    if (agent.profile.standPos) {
      path.push({ x: agent.profile.standPos[0], z: agent.profile.standPos[1] });
    }
    if (path.length === 0) {
      agent.state = agent.profile.hasDesk ? 'Sitting' : 'Idle';
      agent.stateTimer = 8;
      return;
    }
    agent.currentErrand = null;
    agent.path = path;
    agent.pathIndex = 0;
    agent.state = 'Returning';
    agent.stuckTimer = 0;
    agent.lastProgressX = agent.x;
    agent.lastProgressZ = agent.z;
  }

  private assignBriefingRoute(agent: NpcAgent): boolean {
    const spot = agent.briefingSpot;
    if (!spot) return false;
    const startNode = this.nav.findNearestNode(agent.x, agent.z);
    const path = this.nav.findPath(startNode.id, spot.nodeId);
    if (path.length === 0) return false;
    const last = path[path.length - 1];
    if (Math.hypot(last.x - spot.x, last.z - spot.z) > 0.12) {
      path.push({ x: spot.x, z: spot.z });
    }
    agent.currentErrand = 'meeting';
    agent.path = path;
    agent.pathIndex = 0;
    agent.state = 'Walking';
    agent.stuckTimer = 0;
    agent.lastProgressX = agent.x;
    agent.lastProgressZ = agent.z;
    return true;
  }

  startBriefingGathering(spots: BriefingNpcSpot[]): void {
    for (const spot of spots) {
      const agent = this.agents.get(spot.npcId);
      if (!agent) continue;
      if (agent.state === 'Discussing') {
        this.endDiscussion(agent);
      }
      agent.briefingSpot = spot;
      agent.currentErrand = 'meeting';
      if (agent.state === 'Sitting' || agent.state === 'Working') {
        agent.state = 'Standing';
        agent.stateTimer = 0.65;
      } else if (agent.state === 'Talking') {
        agent.resumeState = 'Walking';
      } else {
        this.assignBriefingRoute(agent);
      }
    }
  }

  endBriefingGathering(): void {
    for (const agent of this.agents.values()) {
      if (!agent.briefingSpot) continue;
      agent.briefingSpot = null;
      if (agent.state === 'Talking') {
        agent.resumeState = agent.profile.hasDesk ? 'Returning' : 'Idle';
        continue;
      }
      if (agent.profile.hasDesk || agent.profile.id === 'mas_arif') {
        this.assignReturnHomeRoute(agent);
      } else {
        agent.currentErrand = null;
        agent.state = 'Idle';
        agent.stateTimer = 3 + Math.random() * 4;
      }
    }
  }

  /**
   * During lunch hour (12:00 - 13:00), free office staff naturally head to the Pantry
   * and break areas; at 13:00 they smoothly return to their desks.
   */
  setLunchBreakMode(active: boolean, activeReporterIds?: Set<string>): void {
    let sentCount = 0;
    for (const agent of this.agents.values()) {
      if (agent.briefingSpot || agent.state === 'Talking') continue;
      if (active) {
        if (sentCount >= 6) break;
        if (agent.profile.id === 'mas_arif') continue;
        if (activeReporterIds?.has(agent.profile.id)) continue;
        if (agent.state === 'Working' || agent.state === 'Sitting') {
          if (agent.profile.standPos) {
            agent.currentErrand = 'pantry';
            agent.state = 'Standing';
            agent.stateTimer = 0.85;
            sentCount += 1;
          }
        } else if (agent.state === 'Idle') {
          if (this.assignActivityRoute(agent, 'pantry')) {
            sentCount += 1;
          }
        }
      } else {
        if (
          agent.currentErrand === 'pantry' &&
          agent.profile.hasDesk &&
          (agent.state === 'Interacting' || agent.state === 'Idle' || agent.state === 'Discussing')
        ) {
          if (agent.state === 'Discussing') {
            this.endDiscussion(agent);
          }
          this.assignReturnHomeRoute(agent);
        }
      }
    }
  }

  private emitAmbientChatter(
    speaker: string,
    agent: NpcAgent,
    social?: NpcSocialContext,
  ): void {
    if (!this.onAmbientChatter || this.ambientChatterCooldown > 0) return;
    let pool = AMBIENT_CHATTER_OFFICE;
    if (social?.overheatActive || social?.urgentIncidentActive) {
      pool = AMBIENT_CHATTER_ALARM;
    } else if (agent.currentErrand === 'pantry') {
      pool = AMBIENT_CHATTER_PANTRY;
    } else if (agent.currentErrand === 'printer') {
      pool = AMBIENT_CHATTER_PRINTER;
    } else if (social && social.playerRep >= 66 && Math.random() < 0.45) {
      pool = AMBIENT_CHATTER_HIGH_REP;
    } else if (social && social.playerRep <= 38 && Math.random() < 0.45) {
      pool = AMBIENT_CHATTER_LOW_REP;
    }
    const line = pool[Math.floor(Math.random() * pool.length)];
    this.ambientChatterCooldown = 14 + Math.random() * 10;
    this.onAmbientChatter({ speaker, text: line });
  }

  private tryPairSpontaneousDiscussion(
    agent: NpcAgent,
    playerX: number,
    playerZ: number,
    social?: NpcSocialContext,
  ): boolean {
    if (agent.discussCooldown > 0 || agent.profile.id === 'mas_arif') return false;
    if (Math.random() > agent.personality.sociability * 0.5) return false;

    for (const other of this.agents.values()) {
      if (other === agent) continue;
      if (other.profile.id === 'mas_arif') continue;
      if (other.discussCooldown > 0 || other.discussPartnerId) continue;
      if (other.state !== 'Idle' && other.state !== 'Interacting') continue;
      const distSq = (agent.x - other.x) ** 2 + (agent.z - other.z) ** 2;
      if (distSq > 0.65 * 0.65 && distSq < 2.35 * 2.35) {
        const dur = 7.5 + Math.random() * 6.5;
        agent.state = 'Discussing';
        agent.discussPartnerId = other.profile.id;
        agent.stateTimer = dur;
        other.state = 'Discussing';
        other.discussPartnerId = agent.profile.id;
        other.stateTimer = dur;

        // If player is nearby, let them overhear a snippet of natural office banter
        const pDistSq = (agent.x - playerX) ** 2 + (agent.z - playerZ) ** 2;
        if (pDistSq < 8.5 * 8.5) {
          this.emitAmbientChatter(`${agent.profile.name} → ${other.profile.name}`, agent, social);
        }
        return true;
      }
    }
    return false;
  }

  update(
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    activeReporterIds: Set<string>,
    camera?: THREE.Camera,
    skipVisualAnimations = false,
    social?: NpcSocialContext,
  ): void {
    this.frameCounter++;
    if (this.ambientChatterCooldown > 0) {
      this.ambientChatterCooldown = Math.max(0, this.ambientChatterCooldown - dt);
    }
    const allObs = this.getDynamicObstacles();

    let hasFrustum = false;
    if (camera && !skipVisualAnimations) {
      camera.updateMatrixWorld();
      this.projScreenMat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      this.frustum.setFromProjectionMatrix(this.projScreenMat);
      hasFrustum = true;
    }

    let visibleCount = 0;
    let renderedNpcBudgetUsed = 0;
    let idx = 0;
    for (const agent of this.agents.values()) {
      idx++;
      const distToPlayerSq = (agent.x - playerX) ** 2 + (agent.z - playerZ) ** 2;
      const isPriorityNpc =
        agent.state === 'Talking' ||
        Boolean(agent.profile.isQuestNpc) ||
        Boolean(agent.briefingSpot) ||
        activeReporterIds.has(agent.profile.id);
      const withinBudget =
        isPriorityNpc ||
        distToPlayerSq <= 64 ||
        renderedNpcBudgetUsed < this.maxVisibleNpcs;
      const withinCullDist =
        agent.state === 'Talking' || (withinBudget && distToPlayerSq <= this.npcCullDistSq);

      if (withinCullDist) {
        renderedNpcBudgetUsed++;
      }

      if (agent.mesh.visible !== withinCullDist) {
        agent.mesh.visible = withinCullDist;
        agent.shadow.visible = withinCullDist;
      }

      let inFrustum = withinCullDist;
      if (withinCullDist && hasFrustum) {
        this.tmpSphere.center.set(agent.x, 0.95, agent.z);
        inFrustum = this.frustum.intersectsSphere(this.tmpSphere);
      }
      if (inFrustum) visibleCount++;

      // LOD0 vs LOD1: hide facial micro-details (pupils, brows, nose, ears, glasses, lanyard) beyond detail distance
      if (!skipVisualAnimations && withinCullDist && (this.frameCounter + idx) % 4 === 0) {
        const showDetails = inFrustum && distToPlayerSq <= this.npcDetailDistSq;
        const details = agent.rig.detailObjects;
        if (details.length > 0 && details[0].visible !== showDetails) {
          for (let d = 0; d < details.length; d++) {
            details[d].visible = showDetails;
          }
          if (!showDetails) agent.rig.eyelidsGroup.visible = false;
        }
      }

      // Adaptive animation cadence based on visibility, frustum, and distance
      const isNear = distToPlayerSq < 100; // < 10m
      const isMid = distToPlayerSq < 324;  // < 18m
      let shouldAnimate = false;
      let animDt = dt;
      if (!skipVisualAnimations && withinCullDist) {
        if (inFrustum && isNear) {
          shouldAnimate = true;
          animDt = dt;
        } else if (inFrustum && isMid) {
          shouldAnimate = (this.frameCounter + idx) % 2 === 0;
          animDt = dt * 2;
        } else {
          shouldAnimate = (this.frameCounter + idx) % 4 === 0;
          animDt = dt * 4;
        }
      }

      if (agent.discussCooldown > 0) {
        agent.discussCooldown = Math.max(0, agent.discussCooldown - dt);
      }

      // Sync mood with active IT issue, physical desk disruption, office emergency, or personal trust/reputation
      const hasIssue =
        activeReporterIds.has(agent.profile.id) ||
        Boolean(social?.disruptedNpcIds?.has(agent.profile.id));
      if (hasIssue !== agent.hasActiveIssue) {
        agent.hasActiveIssue = hasIssue;
        if (hasIssue) {
          agent.mood = 'stressed';
          if (agent.state === 'Working' || agent.state === 'Sitting') {
            agent.workSubMode = 'frustrated_device';
            agent.workSubTimer = 8 + Math.random() * 6;
          }
        } else {
          agent.mood = 'relieved';
          if (agent.workSubMode === 'frustrated_device') {
            agent.workSubMode = 'typing';
            agent.workSubTimer = 6 + Math.random() * 6;
          }
        }
      } else if (!hasIssue && social) {
        const trust = social.getTrust(agent.profile.id);
        if (social.overheatActive || social.urgentIncidentActive || social.cascadeActive) {
          agent.mood = 'stressed';
          // Occasional alarmed reaction whisper if player is nearby
          if (distToPlayerSq < 64 && (this.frameCounter + idx) % 180 === 0) {
            this.emitAmbientChatter(agent.profile.name, agent, social);
          }
        } else if (social.officeMinute && social.officeMinute >= 16 * 60 + 45) {
          // End-of-day wind-down: staff glance at watches and wrap up
          if (agent.state === 'Working' && agent.workSubTimer < 1.2) {
            agent.workSubMode = 'checking_watch';
          }
        } else if (trust < 38 || (agent.personality.trait === 'grumpy_toxic' && social.playerRep < 55)) {
          agent.mood = 'focused';
        } else if (trust >= 70 || social.playerRep >= 72) {
          agent.mood = 'friendly';
        }
      }

      // Update natural blinking & subtle facial expressions only for nearby visible NPCs
      if (shouldAnimate && inFrustum && distToPlayerSq <= this.npcDetailDistSq) {
        this.updateFaceAndEyes(agent, animDt, elapsed, playerX, playerZ, distToPlayerSq, social);
      }

      switch (agent.state) {
        case 'Talking': {
          const dx = playerX - agent.x;
          const dz = playerZ - agent.z;
          if (dx * dx + dz * dz > 0.04) {
            const targetYaw = Math.atan2(dx, dz);
            agent.rotY = lerpAngle(agent.rotY, targetYaw, Math.min(1, dt * 8));
            agent.mesh.rotation.y = agent.rotY;
          }
          const wasSeated = agent.resumeState === 'Sitting' || agent.resumeState === 'Working';
          this.applyTalkingPose(agent, elapsed, animDt, wasSeated);
          break;
        }

        case 'Discussing': {
          agent.stateTimer -= dt;
          const partner = agent.discussPartnerId
            ? this.agents.get(agent.discussPartnerId)
            : undefined;
          if (!partner || partner.state !== 'Discussing') {
            this.endDiscussion(agent);
            agent.state = agent.profile.hasDesk ? 'Returning' : 'Idle';
            if (agent.state === 'Returning') this.assignReturnHomeRoute(agent);
            else agent.stateTimer = 3 + Math.random() * 4;
            break;
          }
          const dx = partner.x - agent.x;
          const dz = partner.z - agent.z;
          if (dx * dx + dz * dz > 0.02) {
            agent.rotY = lerpAngle(agent.rotY, Math.atan2(dx, dz), Math.min(1, dt * 6));
            agent.mesh.rotation.y = agent.rotY;
          }
          if (shouldAnimate) {
            this.applyDiscussingPose(agent, elapsed, animDt, idx);
          }
          if (agent.stateTimer <= 0) {
            this.endDiscussion(agent);
            if (agent.profile.hasDesk) {
              this.assignReturnHomeRoute(agent);
            } else {
              agent.state = 'Idle';
              agent.stateTimer =
                agent.personality.idleMin +
                Math.random() * (agent.personality.idleMax - agent.personality.idleMin);
            }
          }
          break;
        }

        case 'Sitting':
        case 'Working': {
          agent.stateTimer -= dt;
          agent.workSubTimer -= dt;
          agent.postureShiftTimer -= dt;
          if (agent.postureShiftTimer <= 0) {
            agent.postureShiftTimer = 7.5 + Math.random() * 10.5;
            const slouchBias = agent.personality.trait === 'shirker' ? -0.05 : agent.personality.trait === 'supervisor_evaluator' ? 0.03 : 0;
            agent.postureLeanOffset = slouchBias + (Math.random() - 0.5) * 0.09;
            agent.postureYawOffset = (Math.random() - 0.5) * 0.12;
          }
          if (agent.workSubTimer <= 0) {
            if (agent.hasActiveIssue && Math.random() < 0.72) {
              agent.workSubMode = 'frustrated_device';
              agent.workSubTimer = 6.5 + Math.random() * 6.0;
            } else {
              const p = agent.personality;
              const modes: DeskWorkSubMode[] = [
                'typing',
                'mouse',
                'reading',
                'phone_call',
                'sipping_coffee',
                'stretching',
                'yawning',
                'checking_watch',
              ];
              const weights = [
                0.30,
                0.20,
                0.15,
                0.10,
                0.09,
                p.stretchChance,
                p.yawnChance,
                p.watchCheckChance,
              ];
              const totalW = weights.reduce((a, b) => a + b, 0);
              let r = Math.random() * totalW;
              let chosen: DeskWorkSubMode = 'typing';
              for (let m = 0; m < modes.length; m++) {
                r -= weights[m];
                if (r <= 0) {
                  chosen = modes[m];
                  break;
                }
              }
              agent.workSubMode = chosen;
              const shortMicro =
                chosen === 'stretching' ||
                chosen === 'yawning' ||
                chosen === 'checking_watch' ||
                chosen === 'sipping_coffee';
              agent.workSubTimer = shortMicro
                ? 2.8 + Math.random() * 2.2
                : (5.0 + Math.random() * 7.5) / p.workPace;
            }
          }

          agent.x = agent.profile.position[0];
          agent.z = agent.profile.position[2];
          agent.rotY = lerpAngle(agent.rotY, agent.profile.rotationY, Math.min(1, dt * 6));
          agent.mesh.position.set(agent.x, 0, agent.z);
          agent.mesh.rotation.y = agent.rotY;
          agent.shadow.position.set(agent.x, 0.015, agent.z);

          if (shouldAnimate) {
            this.applySeatedPose(agent, elapsed, animDt, playerX, playerZ, distToPlayerSq, social);
          }

          if (agent.stateTimer <= 0) {
            if (agent.profile.isQuestNpc && activeReporterIds.has(agent.profile.id)) {
              agent.state = agent.state === 'Working' ? 'Sitting' : 'Working';
              agent.stateTimer = 9 + Math.random() * 9;
              break;
            }
            if (Math.random() < agent.personality.errandChance && agent.profile.standPos) {
              agent.state = 'Standing';
              agent.stateTimer = 0.85;
            } else {
              agent.state = agent.state === 'Working' ? 'Sitting' : 'Working';
              agent.stateTimer =
                agent.personality.idleMin +
                Math.random() * (agent.personality.idleMax - agent.personality.idleMin);
            }
          }
          break;
        }

        case 'Standing': {
          agent.stateTimer -= dt;
          const sp = agent.profile.standPos ?? [
            agent.profile.position[0],
            agent.profile.position[2],
          ];
          const t = clamp(1 - agent.stateTimer / 0.85, 0, 1);
          const smoothT = t * t * (3 - 2 * t);
          agent.x = agent.profile.position[0] + (sp[0] - agent.profile.position[0]) * smoothT;
          agent.z = agent.profile.position[2] + (sp[1] - agent.profile.position[2]) * smoothT;
          agent.mesh.position.set(agent.x, 0, agent.z);
          agent.shadow.position.set(agent.x, 0.015, agent.z);
          this.applySitStandTransition(agent, 1 - smoothT, animDt);

          if (agent.stateTimer <= 0) {
            if (agent.briefingSpot) {
              if (!this.assignBriefingRoute(agent)) {
                agent.state = 'Interacting';
                agent.stateTimer = 120;
              }
            } else {
              const prefs = agent.profile.preferredActivities ?? ['printer', 'pantry', 'corridor'];
              const pick =
                agent.currentErrand === 'pantry'
                  ? 'pantry'
                  : prefs[Math.floor(Math.random() * prefs.length)];
              if (!this.assignActivityRoute(agent, pick)) {
                agent.state = 'Idle';
                agent.stateTimer = 4 + Math.random() * 4;
              }
            }
          }
          break;
        }

        case 'SittingDown': {
          agent.stateTimer -= dt;
          const sp = agent.profile.standPos ?? [agent.x, agent.z];
          const t = clamp(1 - agent.stateTimer / 0.85, 0, 1);
          const smoothT = t * t * (3 - 2 * t);
          agent.x = sp[0] + (agent.profile.position[0] - sp[0]) * smoothT;
          agent.z = sp[1] + (agent.profile.position[2] - sp[1]) * smoothT;
          agent.rotY = lerpAngle(agent.rotY, agent.profile.rotationY, Math.min(1, dt * 8));
          agent.mesh.position.set(agent.x, 0, agent.z);
          agent.mesh.rotation.y = agent.rotY;
          agent.shadow.position.set(agent.x, 0.015, agent.z);
          this.applySitStandTransition(agent, smoothT, animDt);

          if (agent.stateTimer <= 0) {
            agent.state = 'Working';
            agent.stateTimer =
              agent.personality.idleMin +
              Math.random() * (agent.personality.idleMax - agent.personality.idleMin) +
              4;
          }
          break;
        }

        case 'Walking':
        case 'Returning': {
          this.stepMovement(agent, dt, animDt, playerX, playerZ, allObs, distToPlayerSq, idx, shouldAnimate);
          break;
        }

        case 'Interacting': {
          agent.stateTimer -= dt;
          if (agent.briefingSpot) {
            const dx = agent.briefingSpot.faceX - agent.x;
            const dz = agent.briefingSpot.faceZ - agent.z;
            if (dx * dx + dz * dz > 0.02) {
              agent.rotY = lerpAngle(agent.rotY, Math.atan2(dx, dz), Math.min(1, dt * 6));
              agent.mesh.rotation.y = agent.rotY;
            }
            if (shouldAnimate) {
              if (agent.briefingSpot.isLead) {
                this.applyTalkingPose(agent, elapsed, animDt, false);
              } else {
                this.applyStandingIdlePose(agent, elapsed, animDt, true, playerX, playerZ, distToPlayerSq);
              }
            }
            if (agent.stateTimer <= 5) {
              agent.stateTimer = 60;
            }
            break;
          }
          if (shouldAnimate) {
            this.applyStandingIdlePose(agent, elapsed, animDt, true, playerX, playerZ, distToPlayerSq, social);
          }
          // Opportunity for spontaneous coworker chat at printer/pantry/meeting
          if (agent.stateTimer > 2.5 && (this.frameCounter + idx) % 45 === 0) {
            if (this.tryPairSpontaneousDiscussion(agent, playerX, playerZ, social)) break;
          }
          if (agent.stateTimer <= 0) {
            if (agent.profile.hasDesk) {
              this.assignReturnHomeRoute(agent);
            } else {
              agent.state = 'Idle';
              agent.stateTimer =
                agent.personality.idleMin * 0.6 + Math.random() * 5.5;
            }
          }
          break;
        }

        case 'Idle': {
          agent.stateTimer -= dt;
          agent.standingMicroTimer -= dt;
          if (agent.standingMicroTimer <= 0) {
            const r = Math.random();
            if (r < agent.personality.watchCheckChance * 1.4) {
              agent.standingMicroMode = 'watch';
              agent.standingMicroTimer = 2.6 + Math.random() * 1.8;
            } else if (r < agent.personality.watchCheckChance * 1.4 + agent.personality.stretchChance) {
              agent.standingMicroMode = 'stretch';
              agent.standingMicroTimer = 2.8 + Math.random() * 1.4;
            } else if (r < 0.52) {
              agent.standingMicroMode = 'phone';
              agent.standingMicroTimer = 4.2 + Math.random() * 3.5;
            } else {
              agent.standingMicroMode = 'normal';
              agent.standingMicroTimer = 4.5 + Math.random() * 4.5;
            }
          }
          if (shouldAnimate) {
            this.applyStandingIdlePose(agent, elapsed, animDt, false, playerX, playerZ, distToPlayerSq, social);
          }
          if (agent.stateTimer > 2.0 && (this.frameCounter + idx) % 40 === 0) {
            if (this.tryPairSpontaneousDiscussion(agent, playerX, playerZ, social)) break;
          }
          if (agent.stateTimer <= 0) {
            if (agent.profile.id === 'mas_arif') {
              agent.stateTimer = 11 + Math.random() * 8;
              break;
            }
            const prefs = agent.profile.preferredActivities ?? [
              'corridor',
              'pantry',
              'printer',
              'meeting',
            ];
            const pick = prefs[Math.floor(Math.random() * prefs.length)];
            if (!this.assignActivityRoute(agent, pick)) {
              agent.stateTimer = 4 + Math.random() * 4;
            }
          }
          break;
        }
      }
    }
    this.visibleNpcCount = visibleCount;
  }

  private stepMovement(
    agent: NpcAgent,
    dt: number,
    animDt: number,
    playerX: number,
    playerZ: number,
    allObs: DynamicObstacle[],
    distToPlayerSq: number,
    idx: number,
    shouldAnimate: boolean,
  ): void {
    const wp = agent.path[agent.pathIndex];
    if (!wp) {
      if (agent.briefingSpot && agent.state === 'Walking') {
        agent.state = 'Interacting';
        agent.stateTimer = 120;
      } else if (agent.state === 'Returning' && agent.profile.hasDesk) {
        agent.state = 'SittingDown';
        agent.stateTimer = 0.85;
      } else if (agent.state === 'Walking') {
        agent.state = 'Interacting';
        agent.stateTimer = 6.5 + Math.random() * 8.5;
      } else {
        agent.state = 'Idle';
        agent.stateTimer = 3.5 + Math.random() * 5.0;
      }
      return;
    }

    // 0. Subtle corridor lane offset so walking NPCs pass naturally instead of clumping in a single line
    const inCorridor = Math.abs(wp.z) < 1.6 && Math.abs(agent.z) < 1.8;
    const laneOffsetZ = inCorridor ? ((idx % 3) - 1) * 0.42 : 0;
    const toWpX = wp.x - agent.x;
    const toWpZ = (wp.z + laneOffsetZ) - agent.z;
    const distWp = Math.hypot(toWpX, toWpZ);

    if (distWp < 0.32) {
      agent.pathIndex++;
      agent.stuckTimer = 0;
      return;
    }

    let dirX = toWpX / distWp;
    let dirZ = toWpZ / distWp;

    // 1. Politely yield or sidestep if Player is directly in path
    const toPlayerX = playerX - agent.x;
    const toPlayerZ = playerZ - agent.z;
    const distPlayer = Math.sqrt(distToPlayerSq);
    if (distPlayer < 1.25 && distPlayer > 0.001) {
      const dot = (toPlayerX * dirX + toPlayerZ * dirZ) / distPlayer;
      if (dot > 0.2 || distPlayer < 0.85) {
        agent.blockedByPlayerTimer += dt;
        if (agent.blockedByPlayerTimer < 1.15 || distPlayer < 0.82) {
          agent.rotY = lerpAngle(agent.rotY, Math.atan2(toPlayerX, toPlayerZ), Math.min(1, dt * 5.2));
          agent.mesh.rotation.y = agent.rotY;
          this.applyStandingIdlePose(agent, agent.walkCycle, animDt, false, playerX, playerZ, distToPlayerSq);
          return;
        }
        const sideSign = idx % 2 === 0 ? 1 : -1;
        const perpX = -dirZ * sideSign;
        const perpZ = dirX * sideSign;
        dirX = dirX * 0.35 + perpX * 0.85;
        dirZ = dirZ * 0.35 + perpZ * 0.85;
        const norm = Math.hypot(dirX, dirZ) || 1;
        dirX /= norm;
        dirZ /= norm;
      } else {
        agent.blockedByPlayerTimer = 0;
      }
    } else {
      agent.blockedByPlayerTimer = 0;
    }

    // 2. Soft separation from nearby NPCs (slightly wider & smoother so coworkers pass cleanly)
    let sepX = 0;
    let sepZ = 0;
    for (let i = 0; i < allObs.length; i++) {
      const o = allObs[i];
      if (o.id === agent.profile.id) continue;
      const dx = agent.x - o.x;
      const dz = agent.z - o.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < 1.05 * 1.05 && dSq > 1e-5) {
        const d = Math.sqrt(dSq);
        const w = (1.05 - d) / 1.05;
        sepX += (dx / d) * w * 1.35;
        sepZ += (dz / d) * w * 1.35;
      }
    }

    let moveX = dirX + sepX;
    let moveZ = dirZ + sepZ;
    const moveLen = Math.hypot(moveX, moveZ);
    // Gentle slowdown when approaching the final waypoint for natural stops
    const isFinalWp = agent.pathIndex >= agent.path.length - 1;
    const arrivalScale = isFinalWp && distWp < 1.1 ? 0.55 + 0.45 * (distWp / 1.1) : 1.0;
    if (moveLen > 0.001) {
      moveX = (moveX / moveLen) * agent.speed * arrivalScale * dt;
      moveZ = (moveZ / moveLen) * agent.speed * arrivalScale * dt;
    }

    const resolved = this.collision.resolveMove(
      agent.x,
      agent.z,
      moveX,
      moveZ,
      0.30,
      allObs,
      agent.profile.id,
    );

    const afterPlayerDist = Math.hypot(resolved.x - playerX, resolved.z - playerZ);
    if (afterPlayerDist < 0.72) {
      this.applyStandingIdlePose(agent, agent.walkCycle, animDt, false, playerX, playerZ, distToPlayerSq);
      return;
    }

    const moved = Math.hypot(resolved.x - agent.x, resolved.z - agent.z);
    agent.x = resolved.x;
    agent.z = resolved.z;

    if (moved > 0.002) {
      const targetYaw = Math.atan2(moveX, moveZ);
      agent.rotY = lerpAngle(agent.rotY, targetYaw, Math.min(1, dt * 6.5));
      agent.walkCycle += dt * agent.speed * arrivalScale * 4.8;
    }

    agent.mesh.position.set(agent.x, 0, agent.z);
    agent.mesh.rotation.y = agent.rotY;
    agent.shadow.position.set(agent.x, 0.015, agent.z);

    if (shouldAnimate) {
      this.applyWalkingPose(agent, moved > 0.002, animDt, playerX, playerZ, distToPlayerSq);
    }

    // Anti-stuck check
    agent.stuckTimer += dt;
    if (agent.stuckTimer > 3.2) {
      const prog = Math.hypot(agent.x - agent.lastProgressX, agent.z - agent.lastProgressZ);
      agent.lastProgressX = agent.x;
      agent.lastProgressZ = agent.z;
      agent.stuckTimer = 0;
      if (prog < 0.25) {
        if (agent.briefingSpot && agent.state === 'Walking') {
          const dBrief = Math.hypot(agent.x - agent.briefingSpot.x, agent.z - agent.briefingSpot.z);
          if (dBrief < 2.4) {
            agent.state = 'Interacting';
            agent.stateTimer = 120;
            return;
          }
        }
        if (agent.state === 'Returning' && agent.profile.hasDesk && agent.profile.standPos) {
          const dDesk = Math.hypot(agent.x - agent.profile.standPos[0], agent.z - agent.profile.standPos[1]);
          if (dDesk < 2.2) {
            agent.state = 'SittingDown';
            agent.stateTimer = 0.85;
            return;
          }
        }
        if (agent.pathIndex + 1 < agent.path.length) {
          agent.pathIndex++;
        } else if (agent.state === 'Returning' && agent.profile.hasDesk) {
          this.assignReturnHomeRoute(agent);
        } else {
          agent.state = 'Idle';
          agent.stateTimer = 2.5 + Math.random() * 2.5;
        }
      }
    }
  }

  // === NATURAL EYES, BLINKING, EXPRESSIONS & PLAYER GLANCE ===

  private computePlayerGlanceYaw(
    agent: NpcAgent,
    playerX: number,
    playerZ: number,
    distToPlayerSq: number,
  ): number {
    const maxRangeSq = agent.hasActiveIssue ? 20.25 : 10.24; // 4.5m if stressed, 3.2m normally
    if (distToPlayerSq > maxRangeSq || distToPlayerSq < 0.04) return 0;
    const worldAngle = Math.atan2(playerX - agent.x, playerZ - agent.z);
    let rel = ((worldAngle - agent.rotY + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) > 1.45) return 0; // Only glance if player is in front/side hemisphere
    return clamp(rel * 0.65, -0.68, 0.68);
  }

  private updateFaceAndEyes(
    agent: NpcAgent,
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    distToPlayerSq: number,
    social?: NpcSocialContext,
  ): void {
    const r = agent.rig;

    // 1. Natural staggered blinking (also narrows eyes during yawning)
    if (agent.workSubMode === 'yawning' && Math.sin(elapsed * 2.2 + agent.personality.phaseOffset) > 0.15) {
      r.eyelidsGroup.visible = true;
    } else if (agent.blinkRemaining > 0) {
      agent.blinkRemaining -= dt;
      r.eyelidsGroup.visible = agent.blinkRemaining > 0;
    } else {
      agent.blinkTimer -= dt;
      if (agent.blinkTimer <= 0) {
        agent.blinkRemaining = 0.13;
        r.eyelidsGroup.visible = true;
        const p = agent.personality;
        agent.blinkTimer =
          p.blinkIntervalMin + Math.random() * (p.blinkIntervalMax - p.blinkIntervalMin);
      }
    }

    // 2. Subtle eye gaze shifts (toward nearby player or ambient scan)
    agent.gazeTimer -= dt;
    const glance = this.computePlayerGlanceYaw(agent, playerX, playerZ, distToPlayerSq);
    if (Math.abs(glance) > 0.04) {
      agent.gazeTargetX = clamp(glance * 0.011, -0.0065, 0.0065);
      agent.gazeTargetY = 0.001;
    } else if (agent.gazeTimer <= 0) {
      agent.gazeTimer = 1.4 + Math.random() * 2.8;
      agent.gazeTargetX = (Math.random() - 0.5) * 0.008;
      agent.gazeTargetY =
        agent.workSubMode === 'reading' || agent.workSubMode === 'checking_watch'
          ? -0.004
          : (Math.random() - 0.5) * 0.004;
    }
    r.eyeGazeGroup.position.x = damp(r.eyeGazeGroup.position.x, agent.gazeTargetX, 12, dt);
    r.eyeGazeGroup.position.y = damp(r.eyeGazeGroup.position.y, 0.168 + agent.gazeTargetY, 12, dt);

    // 3. Dynamic eyebrow expression by mood, personality, trust & office events
    let browY = 0.194;
    let browTilt = 0; // positive = inner-down (furrowed/stressed), negative = inner-up (friendly/surprised)
    const trust = social ? social.getTrust(agent.profile.id) : 55;
    if (agent.mood === 'stressed' || agent.hasActiveIssue || social?.overheatActive) {
      browY = 0.191;
      browTilt = 0.19 + Math.sin(elapsed * 2.5 + agent.personality.phaseOffset) * 0.03;
    } else if (
      agent.mood === 'focused' ||
      (Math.abs(glance) > 0.04 && (trust < 38 || agent.personality.trait === 'grumpy_toxic'))
    ) {
      browY = 0.192;
      browTilt = 0.11;
    } else if (
      agent.mood === 'friendly' ||
      agent.mood === 'relieved' ||
      agent.state === 'Talking' ||
      (Math.abs(glance) > 0.04 && trust >= 68)
    ) {
      browY = 0.197;
      browTilt = -0.07;
    }
    r.browL.position.y = damp(r.browL.position.y, browY, 8, dt);
    r.browR.position.y = damp(r.browR.position.y, browY, 8, dt);
    r.browL.rotation.z = damp(r.browL.rotation.z, -browTilt, 8, dt);
    r.browR.rotation.z = damp(r.browR.rotation.z, browTilt, 8, dt);
  }

  // === ARTICULATED & SMOOTHLY BLENDED ANIMATIONS ===

  private setProps(rig: NpcRig, doc: boolean, phone: boolean, mug: boolean): void {
    rig.docProp.visible = doc;
    rig.phoneProp.visible = phone;
    rig.mugProp.visible = mug;
  }

  private applySeatedPose(
    agent: NpcAgent,
    elapsed: number,
    dt: number,
    playerX: number,
    playerZ: number,
    distToPlayerSq: number,
    social?: NpcSocialContext,
  ): void {
    const r = agent.rig;
    const ph = agent.personality.phaseOffset;
    const pace = agent.personality.workPace;
    const breath = Math.sin(elapsed * 2.1 + ph) * 0.012;
    const glanceYaw = this.computePlayerGlanceYaw(agent, playerX, playerZ, distToPlayerSq);
    const hasGlance = Math.abs(glanceYaw) > 0.04;
    const trust = social ? social.getTrust(agent.profile.id) : 55;
    // Friendly subtle nod when high-trust employee spots player nearby
    const friendlyNod =
      hasGlance && (trust >= 68 || (social?.playerRep ?? 50) >= 72)
        ? Math.sin(elapsed * 3.8 + ph) * 0.045
        : 0;
    const pLean = agent.postureLeanOffset;
    const pYaw = agent.postureYawOffset;

    r.hips.position.y = damp(r.hips.position.y, 0.56, 8, dt);
    dampRot(r.legL, -1.48, 0, 0, 8, dt);
    dampRot(r.legR, -1.48, 0, 0, 8, dt);
    dampRot(r.shinL, 1.42, 0, 0, 8, dt);
    dampRot(r.shinR, 1.42, 0, 0, 8, dt);

    if (agent.workSubMode === 'frustrated_device') {
      // Stressed reaction when workstation/device is broken: leans in, taps desk or scratches head
      this.setProps(r, false, false, false);
      const cycle = Math.sin(elapsed * 1.1 + ph);
      const scratchPhase = cycle > 0.35;
      dampRot(r.torso, 0.14 + breath, Math.sin(elapsed * 0.9 + ph) * 0.05, 0, 6, dt);
      const headYaw = hasGlance ? glanceYaw : Math.sin(elapsed * 2.4 + ph) * 0.16;
      const headPitch = hasGlance ? -0.02 : 0.1 + Math.sin(elapsed * 1.8 + ph) * 0.05;
      dampRot(r.head, headPitch, headYaw, Math.sin(elapsed * 1.2 + ph) * 0.06, 7, dt);

      // Left hand impatiently tapping desk
      const tap = Math.sin(elapsed * 7.5 + ph) * 0.05;
      dampRot(r.armL, -0.52, 0, 0.14, 7, dt);
      dampRot(r.forearmL, -0.92 + tap, 0, 0, 10, dt);

      if (scratchPhase) {
        // Right hand raised to temple/head in frustration
        dampRot(r.armR, -1.12, -0.18, -0.42, 6, dt);
        dampRot(r.forearmR, -1.55 + Math.sin(elapsed * 6.0 + ph) * 0.08, 0, 0.25, 7, dt);
      } else {
        // Both hands gesturing/shrugging at monitor
        dampRot(r.armR, -0.58, 0.06, -0.22, 6, dt);
        dampRot(r.forearmR, -0.95 + Math.cos(elapsed * 4.5 + ph) * 0.09, 0, 0, 7, dt);
      }
      return;
    }

    if (agent.workSubMode === 'stretching') {
      // Natural seated stretch: leans back, raises both arms overhead & rolls shoulders
      this.setProps(r, false, false, false);
      const stretchWave = 0.5 + 0.5 * Math.sin(elapsed * 1.7 + ph);
      dampRot(r.torso, -0.14 - stretchWave * 0.08, pYaw * 0.5, 0, 5, dt);
      dampRot(r.head, -0.16 * stretchWave, hasGlance ? glanceYaw * 0.6 : 0, 0.05 * Math.sin(elapsed + ph), 6, dt);
      dampRot(r.armL, -2.35 - stretchWave * 0.25, 0, 0.34, 5, dt);
      dampRot(r.armR, -2.35 - stretchWave * 0.25, 0, -0.34, 5, dt);
      dampRot(r.forearmL, -0.35, 0, -0.18, 6, dt);
      dampRot(r.forearmR, -0.35, 0, 0.18, 6, dt);
      return;
    }

    if (agent.workSubMode === 'yawning') {
      // Subtle yawn: leans back slightly, tilts head, raises right hand near mouth
      this.setProps(r, false, false, false);
      const yawnPeak = 0.5 + 0.5 * Math.sin(elapsed * 2.0 + ph);
      dampRot(r.torso, -0.06 + breath, pYaw * 0.4, 0, 5, dt);
      dampRot(r.head, -0.18 * yawnPeak, hasGlance ? glanceYaw * 0.4 : 0.04, 0.04, 6, dt);
      dampRot(r.armL, -0.38, 0, 0.12, 6, dt);
      dampRot(r.forearmL, -0.78, 0, 0, 6, dt);
      dampRot(r.armR, -0.96 - yawnPeak * 0.14, 0.12, -0.26, 6, dt);
      dampRot(r.forearmR, -1.48, 0.12, 0.18, 6, dt);
      return;
    }

    if (agent.workSubMode === 'sipping_coffee') {
      // Picks up coffee mug at desk and takes a relaxed sip
      this.setProps(r, false, false, true);
      const sipPhase = Math.sin(elapsed * 1.4 + ph) > 0.15 ? 1 : 0;
      dampRot(r.torso, 0.02 + pLean * 0.5 + breath, -0.05 + pYaw * 0.5, 0, 5, dt);
      dampRot(
        r.head,
        hasGlance ? 0.0 + friendlyNod : sipPhase ? -0.08 : 0.04,
        hasGlance ? glanceYaw : Math.sin(elapsed * 0.6 + ph) * 0.1,
        0,
        6,
        dt,
      );
      dampRot(r.armL, -0.44, 0, 0.14, 6, dt);
      dampRot(r.forearmL, -0.86, 0, 0, 6, dt);
      dampRot(r.armR, sipPhase ? -0.92 : -0.54, 0.08, -0.16, 6, dt);
      dampRot(r.forearmR, sipPhase ? -1.42 : -0.92, 0, 0.08, 6, dt);
      return;
    }

    if (agent.workSubMode === 'checking_watch') {
      // Glances down at left wrist watch / time
      this.setProps(r, false, false, false);
      dampRot(r.torso, 0.06 + pLean + breath, 0.06, 0, 6, dt);
      dampRot(r.head, hasGlance ? 0.04 : 0.28, hasGlance ? glanceYaw : 0.24, 0.06, 7, dt);
      dampRot(r.armL, -0.78, -0.22, 0.24, 7, dt);
      dampRot(r.forearmL, -1.25, -0.25, -0.15, 7, dt);
      dampRot(r.armR, -0.45, 0, -0.12, 6, dt);
      dampRot(r.forearmR, -0.82, 0, 0, 6, dt);
      return;
    }

    if (agent.state === 'Working' && agent.workSubMode === 'typing') {
      this.setProps(r, false, false, false);
      // Natural typing bursts with brief thinking pauses & subtle posture shift
      const burst = Math.sin(elapsed * 0.85 * pace + ph) > -0.35 ? 1 : 0.15;
      const tL = Math.sin(elapsed * 11.2 * pace + ph) * 0.065 * burst;
      const tR = Math.sin(elapsed * 11.2 * pace + ph + 2.1) * 0.065 * burst;
      dampRot(r.torso, 0.11 + pLean + breath, pYaw * 0.4 + Math.sin(elapsed * 0.5 + ph) * 0.025, 0, 6, dt);
      dampRot(
        r.head,
        hasGlance ? 0.02 + friendlyNod : 0.09 + Math.sin(elapsed * 1.1 + ph) * 0.025,
        hasGlance ? glanceYaw : Math.sin(elapsed * 0.7 + ph) * 0.09,
        0,
        7,
        dt,
      );
      dampRot(r.armL, -0.62, 0, 0.14, 7, dt);
      dampRot(r.armR, -0.62, 0, -0.14, 7, dt);
      dampRot(r.forearmL, -0.88 + tL, 0, 0, 14, dt);
      dampRot(r.forearmR, -0.88 + tR, 0, 0, 14, dt);
    } else if (agent.state === 'Working' && agent.workSubMode === 'mouse') {
      this.setProps(r, false, false, false);
      dampRot(r.torso, 0.08 + pLean + breath, -0.04 + pYaw * 0.4, 0, 6, dt);
      dampRot(
        r.head,
        hasGlance ? friendlyNod : 0.04,
        hasGlance ? glanceYaw : Math.sin(elapsed * 0.85 + ph) * 0.11,
        0,
        7,
        dt,
      );
      dampRot(r.armL, -0.45, 0, 0.12, 6, dt);
      dampRot(r.forearmL, -0.95, 0, 0, 6, dt);
      // Right hand smoothly gliding mouse & clicking
      dampRot(r.armR, -0.56, Math.sin(elapsed * 2.1 * pace + ph) * 0.12, -0.18, 8, dt);
      dampRot(r.forearmR, -0.92 + Math.sin(elapsed * 5.2 + ph) * 0.02, 0, 0, 10, dt);
    } else if (agent.state === 'Working' && agent.workSubMode === 'phone_call') {
      // Holding smartphone to right ear, nodding & gesturing with left hand
      this.setProps(r, false, true, false);
      dampRot(r.torso, 0.04 + pLean * 0.5 + breath, 0.08, -0.04, 6, dt);
      const nod = Math.sin(elapsed * 2.9 + ph) * 0.08;
      dampRot(
        r.head,
        nod,
        hasGlance ? glanceYaw * 0.7 : -0.1 + Math.sin(elapsed * 0.9 + ph) * 0.06,
        -0.09,
        7,
        dt,
      );
      dampRot(r.armR, -1.08, -0.12, -0.34, 7, dt);
      dampRot(r.forearmR, -1.62, 0.18, 0.28, 7, dt);
      const leftGest = Math.sin(elapsed * 3.1 + ph) * 0.14;
      dampRot(r.armL, -0.46 + leftGest, 0, 0.16, 6, dt);
      dampRot(r.forearmL, -0.82 - leftGest * 0.5, 0, 0, 6, dt);
    } else {
      // Reading documents or relaxed sitting
      const isReading = agent.state === 'Working' || agent.workSubMode === 'reading';
      this.setProps(r, isReading, false, false);
      dampRot(r.torso, 0.06 + pLean + breath, pYaw * 0.5, 0, 6, dt);
      dampRot(
        r.head,
        hasGlance ? 0.04 + friendlyNod : isReading ? 0.28 : 0.06,
        hasGlance ? glanceYaw : Math.sin(elapsed * 0.6 + ph) * 0.12,
        0,
        7,
        dt,
      );
      dampRot(r.armL, isReading ? -0.58 : -0.35, 0, 0.16, 6, dt);
      dampRot(r.armR, isReading ? -0.62 : -0.35, 0, -0.16, 6, dt);
      dampRot(r.forearmL, isReading ? -0.85 : -0.7, 0, 0, 6, dt);
      dampRot(
        r.forearmR,
        isReading ? -0.85 + Math.sin(elapsed * 1.4 + ph) * 0.05 : -0.7,
        0,
        0,
        6,
        dt,
      );
    }
  }

  private applySitStandTransition(agent: NpcAgent, sitFactor: number, dt: number): void {
    const r = agent.rig;
    const f = clamp(sitFactor, 0, 1);
    this.setProps(r, false, false, false);
    r.hips.position.y = damp(r.hips.position.y, 0.88 - 0.32 * f, 12, dt);
    dampRot(r.torso, 0.18 * Math.sin(f * Math.PI), 0, 0, 12, dt);
    dampRot(r.head, 0.04 * f, 0, 0, 10, dt);
    dampRot(r.legL, -1.48 * f, 0, 0, 12, dt);
    dampRot(r.legR, -1.48 * f, 0, 0, 12, dt);
    dampRot(r.shinL, 1.42 * f, 0, 0, 12, dt);
    dampRot(r.shinR, 1.42 * f, 0, 0, 12, dt);
    dampRot(r.armL, -0.35 * f, 0, 0.08, 10, dt);
    dampRot(r.armR, -0.35 * f, 0, -0.08, 10, dt);
    dampRot(r.forearmL, -0.5 * f, 0, 0, 10, dt);
    dampRot(r.forearmR, -0.5 * f, 0, 0, 10, dt);
  }

  private applyWalkingPose(
    agent: NpcAgent,
    moving: boolean,
    dt: number,
    playerX: number,
    playerZ: number,
    distToPlayerSq: number,
  ): void {
    const r = agent.rig;
    const carryMug = agent.currentErrand === 'pantry' && agent.state === 'Returning';
    const carryDoc = !carryMug && (agent.currentErrand === 'printer' || agent.currentErrand === 'meeting');
    this.setProps(r, carryDoc, false, carryMug);
    const s = moving ? Math.sin(agent.walkCycle) : 0;
    const c = moving ? Math.cos(agent.walkCycle) : 0;
    const glanceYaw = this.computePlayerGlanceYaw(agent, playerX, playerZ, distToPlayerSq);

    // Subtle organic hip bounce, lateral weight shift & counter-rotating torso sway
    r.hips.position.y = damp(r.hips.position.y, 0.88 + Math.abs(s) * 0.028, 12, dt);
    r.hips.rotation.z = damp(r.hips.rotation.z, moving ? s * 0.028 : 0, 10, dt);
    dampRot(r.torso, moving ? 0.06 : 0, s * 0.075, moving ? -s * 0.024 : 0, 11, dt);
    dampRot(r.head, 0.02, Math.abs(glanceYaw) > 0.04 ? glanceYaw * 0.78 : -s * 0.045, 0, 9, dt);

    dampRot(r.legL, s * 0.50, 0, 0, 14, dt);
    dampRot(r.legR, -s * 0.50, 0, 0, 14, dt);
    dampRot(r.shinL, Math.max(0, -c * 0.56), 0, 0, 14, dt);
    dampRot(r.shinR, Math.max(0, c * 0.56), 0, 0, 14, dt);

    dampRot(r.armL, -s * 0.42, 0, 0.06, 12, dt);
    dampRot(r.forearmL, -0.22 - Math.max(0, s) * 0.24, 0, 0, 12, dt);

    if (carryMug) {
      // Hold warm coffee mug steady while walking back from pantry
      dampRot(r.armR, -0.42 + s * 0.04, 0, -0.10, 10, dt);
      dampRot(r.forearmR, -0.92, 0, 0, 10, dt);
    } else if (carryDoc) {
      // Carry folder/document steadily in right arm while walking
      dampRot(r.armR, -0.32 + s * 0.08, 0, -0.1, 10, dt);
      dampRot(r.forearmR, -0.78, 0, 0, 10, dt);
    } else {
      dampRot(r.armR, s * 0.42, 0, -0.06, 12, dt);
      dampRot(r.forearmR, -0.22 - Math.max(0, -s) * 0.24, 0, 0, 12, dt);
    }
  }

  private applyDiscussingPose(
    agent: NpcAgent,
    elapsed: number,
    dt: number,
    idx: number,
  ): void {
    const r = agent.rig;
    const ph = agent.personality.phaseOffset;
    const showMug = agent.currentErrand === 'pantry';
    const showDoc = !showMug && (agent.currentErrand === 'meeting' || agent.currentErrand === 'printer');
    this.setProps(r, showDoc, false, showMug);

    // Alternate speaker/listener roles every ~4 seconds based on partner seed
    const turnSlot = Math.floor(elapsed / 4.0) % 2 === 0;
    const isSpeaker = (agent.discussRoleSeed > 0.5) === turnSlot;
    const breath = Math.sin(elapsed * 2.0 + ph);

    r.hips.position.y = damp(r.hips.position.y, 0.88 + breath * 0.005, 8, dt);
    r.hips.rotation.z = damp(r.hips.rotation.z, 0, 8, dt);
    dampRot(r.legL, 0, 0, 0, 8, dt);
    dampRot(r.legR, 0, 0, 0, 8, dt);
    dampRot(r.shinL, 0, 0, 0, 8, dt);
    dampRot(r.shinR, 0, 0, 0, 8, dt);

    if (isSpeaker) {
      const gL = Math.sin(elapsed * 3.8 + idx) * 0.24;
      const gR = Math.cos(elapsed * 3.3 + idx) * 0.20;
      dampRot(r.torso, 0.05, Math.sin(elapsed * 1.4 + ph) * 0.07, 0, 6, dt);
      dampRot(r.head, Math.sin(elapsed * 3.2 + ph) * 0.09, Math.sin(elapsed * 1.6 + ph) * 0.09, 0, 8, dt);
      dampRot(r.armL, -0.48 + gL, 0.08, 0.18, 7, dt);
      dampRot(r.forearmL, -0.88 - gL * 0.45, 0, 0, 7, dt);
      dampRot(r.armR, showMug ? -0.52 : -0.44 + gR, 0, -0.15, 7, dt);
      dampRot(r.forearmR, showMug ? -0.95 : -0.82 - gR * 0.4, 0, 0, 7, dt);
    } else {
      // Attentive listening with periodic nodding
      const nod = Math.sin(elapsed * 2.4 + ph) > 0.4 ? Math.sin(elapsed * 6.5 + ph) * 0.11 : 0.03;
      dampRot(r.torso, 0.02, Math.sin(elapsed * 0.7 + ph) * 0.03, 0, 6, dt);
      dampRot(r.head, nod, Math.sin(elapsed * 0.8 + ph) * 0.05, 0.04, 8, dt);
      dampRot(r.armL, -0.16, 0, 0.09, 6, dt);
      dampRot(r.forearmL, -0.48, 0, 0, 6, dt);
      dampRot(r.armR, showMug ? -0.5 : -0.18, 0, -0.09, 6, dt);
      dampRot(r.forearmR, showMug ? -0.92 : -0.46, 0, 0, 6, dt);
    }
  }

  private applyTalkingPose(
    agent: NpcAgent,
    elapsed: number,
    dt: number,
    seated: boolean,
  ): void {
    const r = agent.rig;
    const ph = agent.personality.phaseOffset;
    this.setProps(r, false, false, false);
    const gestL = Math.sin(elapsed * 4.0 + ph) * 0.18;
    const gestR = Math.cos(elapsed * 3.6 + ph) * 0.22;

    r.hips.rotation.z = damp(r.hips.rotation.z, 0, 8, dt);
    if (seated) {
      r.hips.position.y = damp(r.hips.position.y, 0.56, 8, dt);
      dampRot(r.legL, -1.48, 0, 0, 8, dt);
      dampRot(r.legR, -1.48, 0, 0, 8, dt);
      dampRot(r.shinL, 1.42, 0, 0, 8, dt);
      dampRot(r.shinR, 1.42, 0, 0, 8, dt);
    } else {
      r.hips.position.y = damp(r.hips.position.y, 0.88, 8, dt);
      dampRot(r.legL, 0, 0, 0, 8, dt);
      dampRot(r.legR, 0, 0, 0, 8, dt);
      dampRot(r.shinL, 0, 0, 0, 8, dt);
      dampRot(r.shinR, 0, 0, 0, 8, dt);
    }

    dampRot(r.torso, 0.04, Math.sin(elapsed * 1.4 + ph) * 0.05, 0, 7, dt);
    dampRot(r.head, Math.sin(elapsed * 3.1 + ph) * 0.08, Math.sin(elapsed * 1.5 + ph) * 0.06, 0, 8, dt);
    dampRot(r.armL, -0.42 + gestL, 0, 0.16, 8, dt);
    dampRot(r.armR, -0.48 + gestR, 0, -0.16, 8, dt);
    dampRot(r.forearmL, -0.82 - gestL * 0.5, 0, 0, 8, dt);
    dampRot(r.forearmR, -0.86 - gestR * 0.5, 0, 0, 8, dt);
  }

  private applyStandingIdlePose(
    agent: NpcAgent,
    elapsed: number,
    dt: number,
    interacting: boolean,
    playerX: number,
    playerZ: number,
    distToPlayerSq: number,
    social?: NpcSocialContext,
  ): void {
    const r = agent.rig;
    const ph = agent.personality.phaseOffset;
    const breath = Math.sin(elapsed * 1.85 + ph);
    const glanceYaw = this.computePlayerGlanceYaw(agent, playerX, playerZ, distToPlayerSq);
    const hasGlance = Math.abs(glanceYaw) > 0.04;
    const trust = social ? social.getTrust(agent.profile.id) : 55;
    const friendlyNod =
      hasGlance && (trust >= 62 || (social?.playerRep ?? 50) >= 65)
        ? Math.sin(elapsed * 3.8 + ph) * 0.055
        : 0;

    r.hips.position.y = damp(r.hips.position.y, 0.88 + breath * 0.006, 8, dt);
    r.hips.rotation.z = damp(r.hips.rotation.z, 0, 8, dt);
    dampRot(
      r.torso,
      interacting ? 0.06 : 0.02 * breath,
      Math.sin(elapsed * 0.55 + ph) * 0.045,
      0,
      6,
      dt,
    );
    dampRot(
      r.head,
      hasGlance ? friendlyNod : interacting ? 0.14 : 0.02 * breath,
      hasGlance ? glanceYaw : Math.sin(elapsed * 0.52 + ph * 1.3) * 0.19,
      0,
      7,
      dt,
    );
    dampRot(r.legL, 0, 0, 0, 8, dt);
    dampRot(r.legR, 0, 0, 0, 8, dt);
    dampRot(r.shinL, 0, 0, 0, 8, dt);
    dampRot(r.shinR, 0, 0, 0, 8, dt);

    if (interacting) {
      const atPantry = agent.currentErrand === 'pantry';
      const atPrinterOrMeeting =
        agent.currentErrand === 'printer' || agent.currentErrand === 'meeting';
      this.setProps(r, atPrinterOrMeeting, false, atPantry);
      if (atPantry) {
        // Sipping coffee mug periodically
        const sip = Math.sin(elapsed * 0.9 + ph) > 0.65 ? -0.35 : 0;
        dampRot(r.armL, -0.1, 0, 0.08, 6, dt);
        dampRot(r.forearmL, -0.22, 0, 0, 6, dt);
        dampRot(r.armR, -0.52 + sip, 0, -0.12, 6, dt);
        dampRot(r.forearmR, -0.92 + sip * 1.1, 0, 0, 6, dt);
      } else {
        // Checking printouts / flipping document pages
        dampRot(r.armL, -0.45, 0, 0.1, 6, dt);
        dampRot(r.armR, -0.52 + Math.sin(elapsed * 2.1 + ph) * 0.08, 0, -0.1, 6, dt);
        dampRot(r.forearmL, -0.72, 0, 0, 6, dt);
        dampRot(r.forearmR, -0.78 + Math.cos(elapsed * 1.8 + ph) * 0.05, 0, 0, 6, dt);
      }
    } else {
      const isCloseGreeting =
        hasGlance &&
        distToPlayerSq < 7.8 &&
        (agent.hasActiveIssue || agent.profile.id === 'mas_arif' || trust >= 60);
      const mode = hasGlance ? 'normal' : agent.standingMicroMode;
      this.setProps(r, false, mode === 'phone', false);
      if (isCloseGreeting) {
        // Warm subtle acknowledgment wave / attention gesture when player walks close
        const wave = Math.sin(elapsed * 5.2 + ph) * 0.14;
        dampRot(r.armL, 0.03 * breath, 0, 0.07, 6, dt);
        dampRot(r.forearmL, -0.16, 0, 0, 6, dt);
        dampRot(r.armR, -1.12, 0, -0.26 + wave, 7, dt);
        dampRot(r.forearmR, -1.05 + wave * 0.6, 0, 0.18, 7, dt);
      } else if (mode === 'watch') {
        // Standing watch check
        dampRot(r.armL, -0.76, -0.2, 0.22, 7, dt);
        dampRot(r.forearmL, -1.22, -0.22, -0.14, 7, dt);
        dampRot(r.armR, 0.02, 0, -0.07, 6, dt);
        dampRot(r.forearmR, -0.18, 0, 0, 6, dt);
        dampRot(r.head, 0.26, 0.22, 0.05, 7, dt);
      } else if (mode === 'stretch') {
        // Brief standing shoulder/back stretch
        const sw = 0.5 + 0.5 * Math.sin(elapsed * 1.8 + ph);
        dampRot(r.torso, -0.08 * sw, 0, 0, 5, dt);
        dampRot(r.armL, -2.15 - sw * 0.2, 0, 0.3, 5, dt);
        dampRot(r.armR, -2.15 - sw * 0.2, 0, -0.3, 5, dt);
        dampRot(r.forearmL, -0.35, 0, -0.15, 6, dt);
        dampRot(r.forearmR, -0.35, 0, 0.15, 6, dt);
      } else if (mode === 'phone') {
        dampRot(r.armL, -0.12, 0, 0.08, 6, dt);
        dampRot(r.forearmL, -0.28, 0, 0, 6, dt);
        dampRot(r.armR, -0.56, 0.12, -0.14, 6, dt);
        dampRot(r.forearmR, -1.02, 0, 0, 6, dt);
        dampRot(r.head, 0.24, -0.05, 0, 7, dt);
      } else {
        dampRot(r.armL, 0.03 * breath, 0, 0.07, 6, dt);
        dampRot(r.armR, -0.03 * breath, 0, -0.07, 6, dt);
        dampRot(r.forearmL, -0.14, 0, 0, 6, dt);
        dampRot(r.forearmR, -0.14, 0, 0, 6, dt);
      }
    }
  }

  getStateSummary(): Record<string, { state: NpcState; x: number; z: number }> {
    const out: Record<string, { state: NpcState; x: number; z: number }> = {};
    for (const [id, a] of this.agents.entries()) {
      out[id] = {
        state: a.state,
        x: Number(a.x.toFixed(2)),
        z: Number(a.z.toFixed(2)),
      };
    }
    return out;
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}
