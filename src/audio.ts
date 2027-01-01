import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import {
  OfficeAmbientAudio,
  type AmbientDebugState,
  type AmbientUpdateContext,
} from './ambient-audio';
import { synthHardwareSfx, type HardwareSfxKind } from './hardware-sfx';

export type { HardwareSfxKind };

export class OfficeAudio {
  private manager: AudioManager;
  private ambient = new OfficeAmbientAudio();
  private loaded = false;
  private bgmStarted = false;
  private paused = false;

  private bgmVolume = 0.24;
  private sfxVolume = 0.65;

  constructor() {
    try {
      const rawBgm = localStorage.getItem('it_sim_bgm_vol');
      const rawSfx = localStorage.getItem('it_sim_sfx_vol');
      if (rawBgm !== null) {
        const savedBgm = Number(rawBgm);
        if (Number.isFinite(savedBgm) && savedBgm >= 0 && savedBgm <= 1) this.bgmVolume = savedBgm;
      }
      if (rawSfx !== null) {
        const savedSfx = Number(rawSfx);
        if (Number.isFinite(savedSfx) && savedSfx >= 0 && savedSfx <= 1) this.sfxVolume = savedSfx;
      }
    } catch {
      // Ignore storage restrictions
    }
    this.manager = createAudio({
      bgmVolume: this.bgmVolume,
      sfxVolume: this.sfxVolume,
      muteStorageKey: 'it_sim_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  getBgmVolume(): number {
    return this.bgmVolume;
  }

  getSfxVolume(): number {
    return this.sfxVolume;
  }

  setBgmVolume(vol: number): void {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    this.manager.setBgmVolume(this.bgmVolume);
    try {
      localStorage.setItem('it_sim_bgm_vol', String(this.bgmVolume));
    } catch {
      // Ignore
    }
  }

  setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    this.manager.setSfxVolume(this.sfxVolume);
    try {
      localStorage.setItem('it_sim_sfx_vol', String(this.sfxVolume));
    } catch {
      // Ignore
    }
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/office_bgm.mp3',
      click: 'assets/audio/click.wav',
      snap: 'assets/audio/snap.wav',
      notify: 'assets/audio/notify.wav',
      success: 'assets/audio/success.wav',
      error: 'assets/audio/error.wav',
      printer_beep: 'assets/audio/printer_beep.wav',
      footstep: 'assets/audio/footstep.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.19, fadeMs: 600 });
    }
    this.startAmbientIfReady();
  }

  private startAmbientIfReady(): void {
    const ctx = this.manager.context;
    const bus = this.manager.bgmGain;
    if (!ctx || !bus) return;
    this.ambient.start(ctx, bus);
    this.ambient.setMuted(this.manager.isMuted());
    this.ambient.setPaused(this.paused);
  }

  updateAmbient(
    dt: number,
    info: Omit<AmbientUpdateContext, 'paused' | 'muted'>,
  ): void {
    if (!this.bgmStarted) return;
    if (!this.ambient.getDebugState().started) {
      this.startAmbientIfReady();
    }
    this.ambient.update(dt, {
      ...info,
      paused: this.paused,
      muted: this.manager.isMuted(),
    });
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    this.ambient.setPaused(paused);
    const ctx = this.manager.context;
    if (ctx) {
      if (paused && ctx.state === 'running') {
        void ctx.suspend().catch(() => {});
      } else if (!paused && ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
    }
  }

  getAmbientState(): AmbientDebugState {
    return this.ambient.getDebugState();
  }

  play(
    key: 'click' | 'snap' | 'notify' | 'success' | 'error' | 'printer_beep' | 'footstep',
    volume = 0.65,
    jitter = 0.06,
  ): void {
    this.manager.playSfx(key, { volume, jitter });
  }

  /**
   * Subtle synthesized smartphone chime + soft vibration hum using the shared Web Audio bus.
   * Automatically respects mute state, sfxGain volume, and first-gesture unlock.
   */
  playPhoneChime(
    kind:
      | 'vip_ticket'
      | 'manager_complaint'
      | 'urgent_incident'
      | 'briefing'
      | 'overtime_crisis'
      | 'supervisor_checkin'
      | 'daily_report'
      | 'it_project'
      | 'office_comms',
  ): void {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const bus = this.manager.sfxGain;
    if (!ctx || !bus) return;

    const now = ctx.currentTime + 0.01;

    // 1) Crisp corporate smartphone chime (urgent triple-tone for overtime crisis)
    const notes =
      kind === 'overtime_crisis'
        ? [
            { freq: 987.77, start: 0, dur: 0.12, gain: 0.2 },
            { freq: 1318.51, start: 0.11, dur: 0.13, gain: 0.22 },
            { freq: 987.77, start: 0.23, dur: 0.12, gain: 0.2 },
            { freq: 1479.98, start: 0.34, dur: 0.24, gain: 0.22 },
          ]
        : kind === 'briefing' || kind === 'supervisor_checkin' || kind === 'daily_report' || kind === 'it_project'
          ? [
              { freq: 587.33, start: 0, dur: 0.13, gain: 0.16 },
              { freq: 880, start: 0.1, dur: 0.22, gain: 0.18 },
            ]
          : kind === 'vip_ticket' || kind === 'urgent_incident'
            ? [
                { freq: 880, start: 0, dur: 0.14, gain: 0.18 },
                { freq: 1174.66, start: 0.11, dur: 0.22, gain: 0.2 },
              ]
            : [
                { freq: 659.25, start: 0, dur: 0.14, gain: 0.18 },
                { freq: 493.88, start: 0.13, dur: 0.24, gain: 0.2 },
              ];

    for (const n of notes) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type =
        kind === 'overtime_crisis'
          ? 'triangle'
          : kind === 'vip_ticket' || kind === 'briefing'
            ? 'sine'
            : 'triangle';
      osc.frequency.setValueAtTime(n.freq, now + n.start);

      g.gain.setValueAtTime(0.0001, now + n.start);
      g.gain.exponentialRampToValueAtTime(n.gain, now + n.start + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);

      osc.connect(g);
      g.connect(bus);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.02);
    }

    // 2) Subtle low-frequency phone vibration buzz
    const buzzPulses =
      kind === 'overtime_crisis'
        ? [0.02, 0.18, 0.34]
        : kind === 'manager_complaint'
          ? [0.02, 0.18]
          : [0.02];
    for (const offset of buzzPulses) {
      const vib = ctx.createOscillator();
      const vg = ctx.createGain();
      vib.type = 'sine';
      vib.frequency.setValueAtTime(115, now + offset);
      vg.gain.setValueAtTime(0.0001, now + offset);
      vg.gain.linearRampToValueAtTime(0.06, now + offset + 0.015);
      vg.gain.linearRampToValueAtTime(0.0001, now + offset + 0.11);
      vib.connect(vg);
      vg.connect(bus);
      vib.start(now + offset);
      vib.stop(now + offset + 0.12);
    }

    try {
      navigator.vibrate?.(
        kind === 'overtime_crisis'
          ? [40, 30, 40, 30, 50]
          : kind === 'manager_complaint'
            ? [35, 35, 35]
            : 22,
      );
    } catch {
      // Ignore unsupported vibrate API
    }
  }

  /**
   * Crisp mechanical latch click/clunk for opening and closing printer compartments.
   */
  playLatch(opening: boolean): void {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const bus = this.manager.sfxGain;
    if (!ctx || !bus) return;

    const now = ctx.currentTime + 0.005;
    const freqs = opening ? [320, 540] : [480, 240];
    freqs.forEach((freq, idx) => {
      const t = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * (opening ? 1.25 : 0.7), t + 0.045);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + 0.065);
    });

    try {
      navigator.vibrate?.(opening ? 12 : 18);
    } catch {
      // Ignore unsupported vibrate API
    }
  }

  /**
   * Filtered noise paper-pull rustle for extracting jammed sheets from printer rollers.
   */
  playPaperPull(done: boolean): void {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const bus = this.manager.sfxGain;
    if (!ctx || !bus) return;

    const now = ctx.currentTime + 0.005;
    const duration = done ? 0.22 : 0.095;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      const env = Math.sin((i / sampleCount) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(done ? 1850 : 1450, now);
    filter.frequency.exponentialRampToValueAtTime(done ? 3100 : 2100, now + duration);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(done ? 0.34 : 0.22, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(now);
    src.stop(now + duration + 0.02);

    try {
      navigator.vibrate?.(done ? [18, 24, 22] : 10);
    } catch {
      // Ignore unsupported vibrate API
    }
  }

  /**
   * Urgent dual-tone Server Room overheat alarm pulse on the shared SFX bus.
   */
  playAlarmPulse(): void {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const bus = this.manager.sfxGain;
    if (!ctx || !bus) return;

    const now = ctx.currentTime + 0.01;
    const tones = [
      { freq: 920, start: 0, dur: 0.14 },
      { freq: 680, start: 0.16, dur: 0.16 },
    ];
    for (const t of tones) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(t.freq, now + t.start);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1800, now + t.start);

      g.gain.setValueAtTime(0.0001, now + t.start);
      g.gain.linearRampToValueAtTime(0.11, now + t.start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + t.start + t.dur);

      osc.connect(filter);
      filter.connect(g);
      g.connect(bus);
      osc.start(now + t.start);
      osc.stop(now + t.start + t.dur + 0.02);
    }
  }

  /**
   * Crisp procedural Web Audio SFX for physical hardware repair actions
   * (PC case panels, RAM DIMM latches, RJ45/LAN snaps & crimping, PSU switches,
   * SATA/M.2 storage & connectors). Respects mute state & shared sfxGain bus.
   */
  playHardwareSfx(kind: HardwareSfxKind): void {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const bus = this.manager.sfxGain;
    if (!ctx || !bus) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    synthHardwareSfx(ctx, bus, kind);
  }

  /**
   * Procedural Web Audio SFX for interactive office environment props
   * (coffee machine, water dispenser, desk lamps, filing cabinets, whiteboards, sensors).
   */
  playEnvSfx(
    kind:
      | 'coffee_brew'
      | 'water_pour'
      | 'lamp_switch'
      | 'drawer_slide'
      | 'chair_slide'
      | 'board_tap'
      | 'sensor_beep'
      | 'copier_check',
  ): void {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const bus = this.manager.sfxGain;
    if (!ctx || !bus) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime + 0.005;

    const playNoise = (dur: number, freq: number, q: number, peak: number, endFreq = freq) => {
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.sin((i / len) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) filt.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
      filt.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + Math.min(0.04, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filt);
      filt.connect(g);
      g.connect(bus);
      src.start(now);
      src.stop(now + dur + 0.02);
    };

    if (kind === 'lamp_switch') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1150, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.028);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
      osc.connect(g);
      g.connect(bus);
      osc.start(now);
      osc.stop(now + 0.04);
    } else if (kind === 'coffee_brew') {
      // Warm steam hiss + gentle liquid pour
      playNoise(0.65, 2200, 1.4, 0.22, 1300);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(135, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      osc.connect(g);
      g.connect(bus);
      osc.start(now);
      osc.stop(now + 0.58);
    } else if (kind === 'water_pour') {
      playNoise(0.48, 950, 2.2, 0.24, 1650);
    } else if (kind === 'drawer_slide') {
      playNoise(0.32, 620, 1.6, 0.24, 380);
    } else if (kind === 'chair_slide') {
      // Soft rolling caster wheels on office carpet + light swivel click
      playNoise(0.28, 340, 1.2, 0.22, 240);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(165, now + 0.04);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.16);
      g.gain.setValueAtTime(0.0001, now + 0.04);
      g.gain.linearRampToValueAtTime(0.09, now + 0.07);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(g);
      g.connect(bus);
      osc.start(now + 0.04);
      osc.stop(now + 0.19);
    } else if (kind === 'board_tap') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.05);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      osc.connect(g);
      g.connect(bus);
      osc.start(now);
      osc.stop(now + 0.07);
    } else if (kind === 'sensor_beep' || kind === 'copier_check') {
      const freqs = kind === 'sensor_beep' ? [1320, 1760] : [880, 1175];
      freqs.forEach((f, idx) => {
        const t = now + idx * 0.07;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.14, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
        osc.connect(g);
        g.connect(bus);
        osc.start(t);
        osc.stop(t + 0.09);
      });
    }
  }

  /**
   * Realistic Fluke-style inductive tone probe warble (dual-tone 820Hz/1180Hz)
   * whose volume and clarity scale with signalStrength (0..1).
   */
  playToneProbe(signalStrength: number): void {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const bus = this.manager.sfxGain;
    if (!ctx || !bus) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const s = Math.max(0, Math.min(1, signalStrength));
    const now = ctx.currentTime + 0.005;

    if (s <= 0.05) {
      // Faint static hiss only when no tone detected
      const len = Math.max(1, Math.floor(ctx.sampleRate * 0.1));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.15;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
      src.connect(g);
      g.connect(bus);
      src.start(now);
      src.stop(now + 0.11);
      return;
    }

    // Alternating high/low inductive warble (classic network toner cadence)
    const freqs = s > 0.85 ? [880, 1240, 880, 1240] : [820, 1120];
    const stepDur = s > 0.85 ? 0.065 : 0.075;
    freqs.forEach((f, idx) => {
      const t = now + idx * stepDur;
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = s > 0.75 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, t);
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(f, t);
      filt.Q.value = s > 0.8 ? 1.8 : 4.2;
      const peak = 0.04 + s * 0.18;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + stepDur - 0.004);
      osc.connect(filt);
      filt.connect(g);
      g.connect(bus);
      osc.start(t);
      osc.stop(t + stepDur);
    });
  }

  toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    this.ambient.setMuted(muted);
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  dispose(): void {
    this.ambient.dispose();
    this.manager.dispose();
  }
}
