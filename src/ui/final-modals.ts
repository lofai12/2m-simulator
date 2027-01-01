import type { OfficeAudio } from '../audio';
import type { GraphicsManager } from '../graphics';
import { i18n, type LanguageCode } from '../i18n';

function L4(id: string, en: string, ja: string, zh: string): string {
  const lang = i18n.lang;
  if (lang === 'id') return id;
  if (lang === 'ja') return ja;
  if (lang === 'zh') return zh;
  return en;
}

export interface PauseMenuHooks {
  audio: OfficeAudio;
  graphics: GraphicsManager;
  dayNumber: number;
  officeTime: string;
  rankTitle: string;
  competenceLabel: string;
  onResume: () => void;
  onOpenGraphics: () => void;
  onOpenTutorial: () => void;
  onOpenCredits: () => void;
  onOpenTrainingLab?: () => void;
  onReturnToTitle: () => void;
  onLanguageChanged: (lang: LanguageCode) => void;
  onAudioChanged: () => void;
}

export function renderPauseMenuUI(
  container: HTMLElement,
  hooks: PauseMenuHooks,
): void {
  const isMuted = hooks.audio.isMuted();
  const bgmPct = Math.round(hooks.audio.getBgmVolume() * 100);
  const sfxPct = Math.round(hooks.audio.getSfxVolume() * 100);
  const presetName = hooks.graphics.settings.preset.toUpperCase();

  const langBtn = (code: LanguageCode, label: string) => `
    <button type="button" class="gfx-seg-btn ${i18n.lang === code ? 'active' : ''}" data-pause-lang="${code}">${label}</button>
  `;

  container.className = 'modal-panel pause-modal-panel';
  container.innerHTML = `
    <div class="modal-header">
      <div>
        <div class="modal-eyebrow">${L4('SIMULASI DIJEDA • PENGATURAN', 'SIMULATION PAUSED • SETTINGS', '一時停止中・設定メニュー', '模拟已暂停 • 设置菜单')}</div>
        <h2 class="modal-title">${L4('Menu Jeda & Pengaturan', 'Pause & Settings', 'ポーズ・設定', '暂停与设置')}</h2>
      </div>
      <button type="button" class="modal-close-btn" data-pause-resume>${i18n.t('closeEsc')}</button>
    </div>

    <div class="modal-body pause-body">
      <div class="pause-status-strip">
        <div class="pause-stat">
          <span class="gfx-stat-label">${L4('HARI KERJA', 'WORKDAY', '勤務日', '工作日')}</span>
          <strong class="gfx-stat-val">${L4(`Hari ${hooks.dayNumber}`, `Day ${hooks.dayNumber}`, `${hooks.dayNumber}日目`, `第 ${hooks.dayNumber} 天`)}</strong>
        </div>
        <div class="pause-stat">
          <span class="gfx-stat-label">${L4('JAM KANTOR', 'OFFICE TIME', '社内時刻', '办公时间')}</span>
          <strong class="gfx-stat-val">${hooks.officeTime}</strong>
        </div>
        <div class="pause-stat">
          <span class="gfx-stat-label">${L4('JABATAN', 'RANK', '役職', '职位')}</span>
          <strong class="gfx-stat-val">${hooks.rankTitle}</strong>
        </div>
        <div class="pause-stat">
          <span class="gfx-stat-label">${L4('KOMPETENSI', 'COMPETENCE', '実務レベル', '实务成长')}</span>
          <strong class="gfx-stat-val ok">${hooks.competenceLabel}</strong>
        </div>
      </div>

      <div class="pause-settings-card">
        <div class="gfx-section-title">${L4('AUDIO & BAHASA', 'AUDIO & LANGUAGE', '音声・言語', '音频与语言')}</div>

        <div class="pause-setting-row">
          <div class="pause-setting-label">
            <span>${L4('Musik Latar & Suasana Kantor', 'Office BGM & Ambience', 'BGM・オフィス環境音', '背景音乐与办公环境音')}</span>
            <strong data-bgm-val>${bgmPct}%</strong>
          </div>
          <input type="range" class="pause-slider" min="0" max="100" step="5" value="${bgmPct}" data-bgm-slider aria-label="BGM Volume" />
        </div>

        <div class="pause-setting-row">
          <div class="pause-setting-label">
            <span>${L4('Efek Suara (PC, Printer, Ponsel, Hardware)', 'Sound Effects (PC, Printer, Phone, Hardware)', '効果音（PC・プリンター・電話・ハード）', '音效（电脑、打印机、手机、硬件）')}</span>
            <strong data-sfx-val>${sfxPct}%</strong>
          </div>
          <input type="range" class="pause-slider" min="0" max="100" step="5" value="${sfxPct}" data-sfx-slider aria-label="SFX Volume" />
        </div>

        <div class="pause-inline-row">
          <span class="pause-setting-sub">${L4('Status Audio Utama', 'Master Audio', 'マスター音声', '主音频开关')}</span>
          <button type="button" class="gfx-toggle-btn ${!isMuted ? 'active' : ''}" data-pause-mute>
            ${isMuted ? i18n.t('sfxOff') : i18n.t('sfxOn')}
          </button>
        </div>

        <div class="pause-inline-row">
          <span class="pause-setting-sub">${L4('Bahasa Antarmuka', 'Interface Language', '表示言語', '界面语言')}</span>
          <div class="gfx-seg-group">
            ${langBtn('id', 'ID')}
            ${langBtn('en', 'EN')}
            ${langBtn('ja', '日本語')}
            ${langBtn('zh', '中文')}
          </div>
        </div>
      </div>

      <div class="pause-actions-grid">
        <button type="button" class="btn-primary pause-action-primary" data-pause-resume>
          ${L4('Lanjutkan Shift', 'Resume Shift', 'シフトを再開', '继续工作')}
        </button>
        ${
          hooks.onOpenTrainingLab
            ? `<button type="button" class="btn-secondary" data-pause-lab>${L4('Lab Staging IT (Simulasi)', 'IT Staging Lab (Sandbox)', 'IT検証ラボ', 'IT 演练沙盒')}</button>`
            : ''
        }
        <button type="button" class="btn-secondary" data-pause-gfx>
          ${L4(`Grafis (${presetName})`, `Graphics (${presetName})`, `グラフィック (${presetName})`, `画质 (${presetName})`)}
        </button>
        <button type="button" class="btn-secondary" data-pause-tut>
          ${L4('Panduan & Kontrol', 'Quick Guide & Controls', '操作ガイド', '操作说明')}
        </button>
        <button type="button" class="btn-secondary" data-pause-credits>
          ${L4('Kredit & Info', 'Credits & Info', 'クレジット', '关于')}
        </button>
      </div>

      <div class="pause-footer">
        <span class="gfx-note">${L4('Progres karier & pengaturan tersimpan otomatis di browser.', 'Career progress & settings save automatically in your browser.', 'キャリア進行度と設定は自動保存されます。', '职业进度与设置会自动保存在浏览器中。')}</span>
        <button type="button" class="btn-danger" data-pause-title>
          ${L4('Kembali ke Menu Utama', 'Return to Main Menu', 'タイトルへ戻る', '返回主菜单')}
        </button>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-pause-resume]').forEach((el) => {
    el.addEventListener('click', () => {
      hooks.audio.play('click', 0.45);
      hooks.onResume();
    });
  });

  container.querySelector('[data-pause-lab]')?.addEventListener('click', () => {
    hooks.audio.play('click', 0.45);
    hooks.onOpenTrainingLab?.();
  });

  container.querySelector('[data-pause-gfx]')?.addEventListener('click', () => {
    hooks.audio.play('click', 0.45);
    hooks.onOpenGraphics();
  });

  container.querySelector('[data-pause-tut]')?.addEventListener('click', () => {
    hooks.audio.play('click', 0.45);
    hooks.onOpenTutorial();
  });

  container.querySelector('[data-pause-credits]')?.addEventListener('click', () => {
    hooks.audio.play('click', 0.45);
    hooks.onOpenCredits();
  });

  container.querySelector('[data-pause-title]')?.addEventListener('click', () => {
    hooks.audio.play('click', 0.45);
    hooks.onReturnToTitle();
  });

  container.querySelector('[data-pause-mute]')?.addEventListener('click', () => {
    hooks.audio.toggleMute();
    hooks.onAudioChanged();
    renderPauseMenuUI(container, hooks);
  });

  const bgmSlider = container.querySelector<HTMLInputElement>('[data-bgm-slider]');
  const bgmVal = container.querySelector<HTMLElement>('[data-bgm-val]');
  bgmSlider?.addEventListener('input', () => {
    const pct = Number(bgmSlider.value);
    hooks.audio.setBgmVolume(pct / 100);
    if (bgmVal) bgmVal.textContent = `${pct}%`;
  });

  const sfxSlider = container.querySelector<HTMLInputElement>('[data-sfx-slider]');
  const sfxVal = container.querySelector<HTMLElement>('[data-sfx-val]');
  sfxSlider?.addEventListener('input', () => {
    const pct = Number(sfxSlider.value);
    hooks.audio.setSfxVolume(pct / 100);
    if (sfxVal) sfxVal.textContent = `${pct}%`;
  });
  sfxSlider?.addEventListener('change', () => {
    hooks.audio.play('click', 0.55);
  });

  container.querySelectorAll<HTMLButtonElement>('[data-pause-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const code = btn.dataset.pauseLang as LanguageCode | undefined;
      if (!code) return;
      hooks.audio.play('click', 0.45);
      hooks.onLanguageChanged(code);
      renderPauseMenuUI(container, hooks);
    });
  });
}

export interface InfoModalHooks {
  isTouch: boolean;
  onClose: () => void;
  onBack?: () => void;
  onAudioClick: () => void;
}

export function renderTutorialUI(
  container: HTMLElement,
  hooks: InfoModalHooks,
): void {
  const steps = [
    {
      num: '01',
      title: L4('Briefing Pagi & Nyalakan NusaOS', 'Morning Briefing & Boot NusaOS', '朝礼ブリーフィングとNusaOS起動', '参加晨会并启动 NusaOS'),
      body: L4(
        'Temui Maya di Ruang Meeting (08:00) untuk prioritas harian, lalu dekati Workstation IT Anda dan tekan E untuk menyalakan komputer NusaOS Workstation 11.',
        'Meet Maya in the Meeting Room (08:00) for daily priorities, then walk to your IT Workstation and press E (or tap INTERACT) to boot NusaOS Workstation 11.',
        '08:00に会議室でマヤの朝礼に参加し、ITデスクのPCでEキー（またはタップ）を押してNusaOSを起動します。',
        '08:00 前往会议室参加 Maya 的晨会了解今日重点，随后走到 IT 工作站按 E（或点击交互）启动 NusaOS 工作站。',
      ),
    },
    {
      num: '02',
      title: L4('ACC Tiket & Diagnosa Sistematis', 'Accept Tickets & Diagnose Step-by-Step', 'チケット受諾と段階的トラブル対応', '受理工单并按步骤排查'),
      body: L4(
        'Buka ServiceDesk Pro, baca kronologi pelapor, lalu klik ACC Tiket. Ikuti indikator objektif menuju lokasi perangkat atau gunakan Remote Support / NetOps di NusaOS.',
        'Open ServiceDesk Pro, review the chronology, and click Accept Ticket. Follow the objective marker to the device or resolve remotely via NusaOS Remote Support & NetOps.',
        'ServiceDesk Proで経緯を確認してチケットを受諾。目標案内に従い現場機器を点検するか、NusaOSのツールで対応します。',
        '在 ServiceDesk Pro 中查看故障经过并点击受理。根据目标指引前往设备现场检修，或在 NusaOS 中远程处理。',
      ),
    },
    {
      num: '03',
      title: L4('Hardware Workbench, SOP K3 & Konfirmasi', 'Hardware Workbench, Safety SOP & Sign-off', 'ハードウェア整備・安全SOP・完了確認', '硬件维修、安全规范与用户确认'),
      body: L4(
        'Selalu periksa gejala dulu sebelum mengganti komponen. Matikan daya sebelum membuka casing PC atau kompartemen printer! Setelah lulus uji, kirim laporan lalu konfirmasi ke pelapor dan tutup tiket.',
        'Inspect symptoms before replacing parts. Power down before opening PC cases or printer compartments! Once verified, submit the root-cause report, confirm with the requester, and close the ticket.',
        '部品交換の前に必ず診断を行い、PC筐体やプリンター内部を開く前に電源を切ってください。テスト合格後に原因報告→依頼者確認→クローズで完了です。',
        '更换零件前先做诊断，打开机箱或打印机舱门前务必断电！测试通过后提交根因报告、向报修人确认并关闭工单。',
      ),
    },
    {
      num: '04',
      title: L4('Keamanan Siber (Blue Team) & Laporan Harian', 'Blue Team Cybersecurity & Daily Report', 'Blue Team セキュリティ対応と日報', '蓝队网络安全与每日报告'),
      body: L4(
        'Pantau Security Dashboard, SIEM, Event Viewer, dan Endpoint Protection untuk menangkap ancaman siber. Sebelum pulang (16:45+), kirim Laporan Harian di NusaOS untuk klaim bonus & lanjut ke hari berikutnya.',
        'Monitor Security Dashboard, SIEM, Event Viewer, and Endpoint Protection to contain cyber threats. Before clock-out (16:45+), submit your Daily Report in NusaOS to claim wrap-up bonuses and start the next day.',
        'Security Dashboard・SIEM・Event Viewer・EDRで脅威を調査・封じ込め。16:45以降はNusaOSの日報を提出してボーナスを獲得し、翌日へ進めます。',
        '通过安全仪表盘、SIEM、事件查看器和终端防护排查安全威胁。16:45 后在 NusaOS 提交每日工作报告，领取奖励并开启下一天。',
      ),
    },
  ];

  const controlsHtml = hooks.isTouch
    ? `
      <div class="tut-ctrl-grid">
        <div class="tut-ctrl-item"><strong>${L4('Stik Kiri', 'Left Joystick', '左スティック', '左侧摇杆')}</strong><span>${L4('Berjalan di kantor', 'Walk around office', 'オフィス内を移動', '在办公室行走')}</span></div>
        <div class="tut-ctrl-item"><strong>${L4('Geser Kanan', 'Right Drag', '右側ドラッグ', '右侧滑动')}</strong><span>${L4('Putar kamera 3D', 'Look around 3D view', '視点を回転', '转动 3D 视角')}</span></div>
        <div class="tut-ctrl-item"><strong>${L4('Tombol INTERAKSI', 'INTERACT Button', '操作ボタン', '交互按钮')}</strong><span>${L4('Buka PC, perangkat, & bicara NPC', 'Use devices & talk to NPCs', '機器操作・NPC会話', '操作设备与对话')}</span></div>
        <div class="tut-ctrl-item"><strong>${L4('HP / MENU', 'Phone / Menu', 'スマホ・メニュー', '手机 / 菜单')}</strong><span>${L4('Cek alert VIP & pengaturan grafis', 'Check VIP alerts & graphics', '緊急通知・設定', '查看紧急通知与设置')}</span></div>
      </div>
    `
    : `
      <div class="tut-ctrl-grid">
        <div class="tut-ctrl-item"><strong>W A S D + Shift</strong><span>${L4('Jalan & lari di kantor', 'Move & sprint around office', '移動・ダッシュ', '移动与快走')}</span></div>
        <div class="tut-ctrl-item"><strong>Mouse + E</strong><span>${L4('Lihat & interaksi perangkat / NPC', 'Look & interact with devices / NPCs', '視点操作・対象を調べる', '观察并与设备/员工交互')}</span></div>
        <div class="tut-ctrl-item"><strong>P / Tab</strong><span>${L4('Buka Ponsel Kerja / Dashboard Karier', 'Work Phone / Career Dashboard', '業務用スマホ / キャリア画面', '工作手机 / 职业面板')}</span></div>
        <div class="tut-ctrl-item"><strong>ESC / M</strong><span>${L4('Tutup panel atau buka Menu Jeda', 'Close panel or open Pause Menu', 'パネルを閉じる / ポーズ', '关闭面板或打开暂停菜单')}</span></div>
      </div>
    `;

  container.className = 'modal-panel info-modal-panel';
  container.innerHTML = `
    <div class="modal-header">
      <div>
        <div class="modal-eyebrow">${L4('ONBOARDING KARYAWAN BARU • PT NUSANTARA DIGITAL', 'NEW HIRE ONBOARDING • PT NUSANTARA DIGITAL', '新人研修ガイド • PT NUSANTARA DIGITAL', '新员工入职指南 • PT NUSANTARA DIGITAL')}</div>
        <h2 class="modal-title">${L4('Panduan Singkat Anak IT', 'Quick Start Guide', 'ITサポート入門ガイド', 'IT 支持快速上手指南')}</h2>
      </div>
      <button type="button" class="modal-close-btn" data-info-close>${i18n.t('closeEsc')}</button>
    </div>

    <div class="modal-body info-body">
      <div class="tut-steps-grid">
        ${steps
          .map(
            (st) => `
          <div class="tut-step-card">
            <div class="tut-step-num">${st.num}</div>
            <div class="tut-step-copy">
              <div class="tut-step-title">${st.title}</div>
              <p class="tut-step-desc">${st.body}</p>
            </div>
          </div>
        `,
          )
          .join('')}
      </div>

      <div class="gfx-section-title" style="margin-top:14px;">${L4('KONTROL PERMAINAN', 'CONTROLS', '操作方法', '操作说明')}</div>
      ${controlsHtml}

      <div class="gfx-footer" style="margin-top:14px;">
        ${
          hooks.onBack
            ? `<button type="button" class="btn-secondary" data-info-back>← ${L4('Kembali', 'Back', '戻る', '返回')}</button>`
            : `<span class="gfx-note">${L4('Tips: Bicara dengan Mas Arif di Ruang IT jika butuh petunjuk SOP!', 'Tip: Talk to Mas Arif in IT Support whenever you need an SOP hint!', 'ヒント：迷ったらIT室のアリフ先輩に話しかけましょう！', '提示：遇到难题时随时向 IT 室的 Arif 前辈请教 SOP！')}</span>`
        }
        <button type="button" class="btn-primary" data-info-close>${L4('Mengerti — Siap Bertugas!', 'Got It — Ready!', '了解！', '明白了，准备开工！')}</button>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-info-close]').forEach((el) => {
    el.addEventListener('click', () => {
      hooks.onAudioClick();
      hooks.onClose();
    });
  });
  container.querySelector('[data-info-back]')?.addEventListener('click', () => {
    hooks.onAudioClick();
    hooks.onBack?.();
  });
}

export function renderCreditsUI(
  container: HTMLElement,
  hooks: InfoModalHooks,
): void {
  container.className = 'modal-panel info-modal-panel';
  container.innerHTML = `
    <div class="modal-header">
      <div>
        <div class="modal-eyebrow">${L4('INFORMASI PRODUK & KREDIT', 'GAME INFORMATION & CREDITS', 'ゲーム情報・クレジット', '游戏信息与制作团队')}</div>
        <h2 class="modal-title">${L4('2M Simulator — Makasih Mas', '2M Simulator — Thanks, Mas', 'ITサポートの一日 — ファイナル版', 'IT 支持的一天 — 最终版')}</h2>
      </div>
      <button type="button" class="modal-close-btn" data-info-close>${i18n.t('closeEsc')}</button>
    </div>

    <div class="modal-body info-body">
      <div class="credits-hero">
        <div class="credits-badge">v2.0 FINAL • PT NUSANTARA DIGITAL CORP</div>
        <p class="credits-lead">
          ${L4(
            'Simulator karier IT Support & Cybersecurity 3D interaktif yang dirancang untuk melatih alur diagnosa sistematis, etika K3 perangkat keras, manajemen tiket SLA, serta investigasi Blue Team di lingkungan kantor modern Indonesia.',
            'An interactive 3D IT Support & Cybersecurity career simulator designed to practice systematic troubleshooting, hardware safety SOPs, SLA ticket management, and Blue Team incident investigation inside a modern Indonesian corporate office.',
            '現代的なオフィス環境で、段階的なトラブルシューティング、ハードウェア安全SOP、SLAチケット管理、Blue Teamセキュリティ調査を実践的に学べる3Dキャリアシミュレーターです。',
            '一款交互式 3D IT 支持与网络安全职业模拟器，带您在现代企业办公环境中体验系统化故障排查、硬件安全规范、SLA 工单管理与蓝队安全应急调查。',
          )}
        </p>
      </div>

      <div class="credits-card" style="margin: 14px 0; text-align: center;">
        <div class="credits-card-title">${L4('DIBUAT OLEH', 'CREATED BY', '制作', '制作人')}</div>
        <p class="credits-lead" style="margin: 6px 0 0; font-weight: 700;">Rafi</p>
        <p class="gfx-note" style="margin-top: 4px;">${L4('Ide, konsep, dan pengembangan game', 'Game concept, design, and development', 'ゲームの企画・設計・開発', '游戏创意、设计与开发')}</p>
      </div>

      <div class="credits-grid">
        <div class="credits-card">
          <div class="credits-card-title">${L4('FITUR UTAMA', 'CORE SYSTEMS', '主要システム', '核心系统')}</div>
          <ul class="credits-list">
            <li>${L4('Kantor 3D interaktif (10 ruangan & 20 NPC aktif)', 'Interactive 3D office (10 rooms & 20 active NPCs)', '3Dオフィス（10エリア・20名のNPC）', '交互式 3D 办公室（10 个区域与 20 名员工）')}</li>
            <li>${L4('NusaOS Workstation 11 (13 aplikasi IT & SOC)', 'NusaOS Workstation 11 (13 IT & SOC apps)', 'NusaOS Workstation 11（13種のIT/SOCアプリ）', 'NusaOS 工作站系统（13 款 IT 与 SOC 应用）')}</li>
            <li>${L4('Workbench Hardware (PC, Printer, LAN, AC, Wi-Fi, CRAC)', 'Physical Hardware Workbench (PC, Printer, LAN, AC, Wi-Fi, CRAC)', '物理ハードウェア点検（PC・プリンター・LAN・AC等）', '多设备硬件维修台（PC、打印机、网线、空调等）')}</li>
            <li>${L4('Lokalisasi penuh 4 bahasa (ID / EN / 日本語 / 中文)', 'Full 4-language localization (ID / EN / JA / ZH)', '4言語完全対応（ID / EN / 日本語 / 中文）', '完整四语本地化（印尼语 / 英语 / 日语 / 中文）')}</li>
          </ul>
        </div>

        <div class="credits-card">
          <div class="credits-card-title">${L4('TEKNOLOGI & ASET', 'TECHNOLOGY & ASSETS', '技術・アセット', '技术与资源')}</div>
          <ul class="credits-list">
            <li><strong>3D Engine:</strong> Three.js (WebGL2 PBR & Adaptive Graphics)</li>
            <li><strong>Audio:</strong> Web Audio API Procedural SFX & Office Ambience</li>
            <li><strong>Typography:</strong> Chakra Petch & Space Mono (SIL OFL)</li>
            <li><strong>Compatibility:</strong> Desktop, Tablet & Smartphone Landscape</li>
          </ul>
        </div>
      </div>

      <div class="gfx-footer" style="margin-top:14px;">
        ${
          hooks.onBack
            ? `<button type="button" class="btn-secondary" data-info-back>← ${L4('Kembali', 'Back', '戻る', '返回')}</button>`
            : `<span class="gfx-note">${L4('Makasih Mas sudah main 2M Simulator!', 'Thanks, Mas, for playing 2M Simulator!', 'プレイしていただきありがとうございます！', '感谢游玩《IT 支持的一天》！')}</span>`
        }
        <button type="button" class="btn-primary" data-info-close>${L4('Tutup', 'Close', '閉じる', '关闭')}</button>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-info-close]').forEach((el) => {
    el.addEventListener('click', () => {
      hooks.onAudioClick();
      hooks.onClose();
    });
  });
  container.querySelector('[data-info-back]')?.addEventListener('click', () => {
    hooks.onAudioClick();
    hooks.onBack?.();
  });
}
