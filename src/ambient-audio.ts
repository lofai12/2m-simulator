import type { ShiftPhase } from './types';

export interface AmbientUpdateContext {
  roomId: string;
  playerX: number;
  playerZ: number;
  nearbyNpcCount: number;
  workingNpcCount: number;
  shiftPhase: ShiftPhase;
  disasterActive: boolean;
  weather?: 'sunny' | 'overcast' | 'rain';
  officeMinute?: number;
  paused: boolean;
  muted: boolean;
}

export interface AmbientDebugState {
  started: boolean;
  active: boolean;
  roomId: string;
  hvacGain: number;
  murmurGain: number;
  serverGain: number;
  rainGain: number;
}

const SERVER_ROOM_BOUNDS = {
  minX: 9,
  maxX: 16,
  minZ: -12,
  maxZ: -2.2,
};

const PRINTER_AREA_BOUNDS = {
  minX: -6,
  maxX: -1,
  minZ: 2.2,
  maxZ: 12,
};

const PANTRY_BOUNDS = {
  minX: 11.5,
  maxX: 16,
  minZ: 2.2,
  maxZ: 12,
};

const WORKSTATION_ROOMS = new Set([
  'it_support',
  'finance',
  'hrd',
  'marketing',
  'supervisor',
]);

const POPULATED_ROOMS = new Set([
  'finance',
  'hrd',
  'marketing',
  'meeting_room',
  'pantry',
  'corridor',
  'printer_area',
]);

/**
 * Lightweight procedural Web Audio office ambient soundscape:
 * - Warm 60Hz/120Hz fluorescent ballast hum + soft HVAC airflow
 * - Soft formant-filtered colleague murmur bed + gentle conversational swells
 * - Occasional soft keyboard typing bursts & distant office phone chirps in work areas
 * - Spatial Printer Area mechanical hum & paper-feed whirrs
 * - Cozy Pantry breakroom cup clinks & coffee machine hiss
 * - Spatial Server Room rack & CRAC cooling fan hum
 * - Subtle muffled rain-on-window patter when raining outside
 *
 * Uses a single shared AudioContext + bus and two tiny reusable noise buffers (<1MB RAM).
 */
export class OfficeAmbientAudio {
  private ctx: AudioContext | null = null;
  private started = false;
  private disposed = false;
  private paused = false;
  private muted = false;

  // Reusable noise buffers (allocated once, shared across all layers)
  private pinkNoiseBuf: AudioBuffer | null = null;
  private clickNoiseBuf: AudioBuffer | null = null;

  // Persistent audio graph nodes
  private masterGain: GainNode | null = null;
  private hvacGain: GainNode | null = null;
  private murmurGain: GainNode | null = null;
  private serverGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private serverFanFilter: BiquadFilterNode | null = null;
  private activeSources: AudioScheduledSourceNode[] = [];
  private persistentNodes: AudioNode[] = [];

  // Stochastic event timers
  private keyBurstCooldown = 2.4;
  private murmurBurstCooldown = 1.9;
  private roomDetailCooldown = 4.2;
  private phoneChirpCooldown = 18.0;

  // Cached levels for diagnostics
  private lastRoomId = 'it_support';
  private lastHvacTarget = 0;
  private lastMurmurTarget = 0;
  private lastServerTarget = 0;
  private lastRainTarget = 0;

  start(ctx: AudioContext, destination: AudioNode): void {
    if (this.started || this.disposed) return;
    this.ctx = ctx;
    this.started = true;

    this.pinkNoiseBuf = this.createSeamlessPinkNoiseBuffer(ctx, 4.0);
    this.clickNoiseBuf = this.createClickNoiseBuffer(ctx, 0.045);

    const now = ctx.currentTime;

    // Master ambient bus routed into shared bgmGain (inherits mute & BGM volume)
    // Because bgmGain is ~0.24, we calibrate master around 1.0 when active.
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.setTargetAtTime(this.isAudible() ? 1.0 : 0.0001, now, 0.45);
    master.connect(destination);
    this.masterGain = master;
    this.persistentNodes.push(master);

    this.buildFluorescentAndHvacLayer(ctx, master, now);
    this.buildMurmurLayer(ctx, master, now);
    this.buildServerRoomLayer(ctx, master, now);
    this.buildRainLayer(ctx, master, now);
  }

  private buildFluorescentAndHvacLayer(
    ctx: AudioContext,
    master: GainNode,
    now: number,
  ): void {
    const layerGain = ctx.createGain();
    layerGain.gain.setValueAtTime(0.28, now);
    layerGain.connect(master);
    this.hvacGain = layerGain;
    this.persistentNodes.push(layerGain);

    // 1) Subtle warm 60Hz + 120Hz fluorescent ballast hum through lowpass filter
    const humFilter = ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.setValueAtTime(210, now);
    humFilter.Q.setValueAtTime(0.7, now);
    humFilter.connect(layerGain);
    this.persistentNodes.push(humFilter);

    const osc60 = ctx.createOscillator();
    osc60.type = 'sine';
    osc60.frequency.setValueAtTime(60, now);
    const g60 = ctx.createGain();
    g60.gain.setValueAtTime(0.11, now);
    osc60.connect(g60);
    g60.connect(humFilter);
    osc60.start(now);

    const osc120 = ctx.createOscillator();
    osc120.type = 'triangle';
    osc120.frequency.setValueAtTime(120, now);
    const g120 = ctx.createGain();
    g120.gain.setValueAtTime(0.042, now);
    osc120.connect(g120);
    g120.connect(humFilter);
    osc120.start(now);

    this.activeSources.push(osc60, osc120);
    this.persistentNodes.push(g60, g120);

    // 2) Soft HVAC airflow noise with very gentle slow breathing modulation
    if (this.pinkNoiseBuf) {
      const airSrc = ctx.createBufferSource();
      airSrc.buffer = this.pinkNoiseBuf;
      airSrc.loop = true;

      const airFilter = ctx.createBiquadFilter();
      airFilter.type = 'lowpass';
      airFilter.frequency.setValueAtTime(320, now);
      airFilter.Q.setValueAtTime(0.65, now);

      const airGain = ctx.createGain();
      airGain.gain.setValueAtTime(0.24, now);

      // Slow LFO so HVAC air feels organic rather than static
      const airLfo = ctx.createOscillator();
      airLfo.type = 'sine';
      airLfo.frequency.setValueAtTime(0.08, now);
      const airLfoDepth = ctx.createGain();
      airLfoDepth.gain.setValueAtTime(0.035, now);
      airLfo.connect(airLfoDepth);
      airLfoDepth.connect(airGain.gain);

      airSrc.connect(airFilter);
      airFilter.connect(airGain);
      airGain.connect(layerGain);

      airSrc.start(now);
      airLfo.start(now);

      this.activeSources.push(airSrc, airLfo);
      this.persistentNodes.push(airFilter, airGain, airLfoDepth);
    }
  }

  private buildMurmurLayer(
    ctx: AudioContext,
    master: GainNode,
    now: number,
  ): void {
    const layerGain = ctx.createGain();
    layerGain.gain.setValueAtTime(0.18, now);
    layerGain.connect(master);
    this.murmurGain = layerGain;
    this.persistentNodes.push(layerGain);

    if (!this.pinkNoiseBuf) return;

    // Continuous distant office chatter bed: two vocal-formant bandpass paths
    // with asymmetric slow gain modulation for natural conversational ebb & flow.
    const bedSrc = ctx.createBufferSource();
    bedSrc.buffer = this.pinkNoiseBuf;
    bedSrc.loop = true;

    const formantA = ctx.createBiquadFilter();
    formantA.type = 'bandpass';
    formantA.frequency.setValueAtTime(430, now);
    formantA.Q.setValueAtTime(3.2, now);

    const formantAGain = ctx.createGain();
    formantAGain.gain.setValueAtTime(0.16, now);

    const lfoA = ctx.createOscillator();
    lfoA.type = 'sine';
    lfoA.frequency.setValueAtTime(0.31, now);
    const lfoADepth = ctx.createGain();
    lfoADepth.gain.setValueAtTime(0.065, now);
    lfoA.connect(lfoADepth);
    lfoADepth.connect(formantAGain.gain);

    const formantB = ctx.createBiquadFilter();
    formantB.type = 'bandpass';
    formantB.frequency.setValueAtTime(940, now);
    formantB.Q.setValueAtTime(3.8, now);

    const formantBGain = ctx.createGain();
    formantBGain.gain.setValueAtTime(0.1, now);

    const lfoB = ctx.createOscillator();
    lfoB.type = 'sine';
    lfoB.frequency.setValueAtTime(0.53, now);
    const lfoBDepth = ctx.createGain();
    lfoBDepth.gain.setValueAtTime(0.045, now);
    lfoB.connect(lfoBDepth);
    lfoBDepth.connect(formantBGain.gain);

    bedSrc.connect(formantA);
    formantA.connect(formantAGain);
    formantAGain.connect(layerGain);

    bedSrc.connect(formantB);
    formantB.connect(formantBGain);
    formantBGain.connect(layerGain);

    bedSrc.start(now, 1.3); // Offset start phase from HVAC buffer
    lfoA.start(now);
    lfoB.start(now);

    this.activeSources.push(bedSrc, lfoA, lfoB);
    this.persistentNodes.push(
      formantA,
      formantAGain,
      lfoADepth,
      formantB,
      formantBGain,
      lfoBDepth,
    );
  }

  private buildServerRoomLayer(
    ctx: AudioContext,
    master: GainNode,
    now: number,
  ): void {
    const layerGain = ctx.createGain();
    layerGain.gain.setValueAtTime(0.0001, now);
    layerGain.connect(master);
    this.serverGain = layerGain;
    this.persistentNodes.push(layerGain);

    // 1) Server rack / CRAC cooling fan rush
    if (this.pinkNoiseBuf) {
      const fanSrc = ctx.createBufferSource();
      fanSrc.buffer = this.pinkNoiseBuf;
      fanSrc.loop = true;

      const fanBp = ctx.createBiquadFilter();
      fanBp.type = 'bandpass';
      fanBp.frequency.setValueAtTime(360, now);
      fanBp.Q.setValueAtTime(0.95, now);
      this.serverFanFilter = fanBp;

      const fanLp = ctx.createBiquadFilter();
      fanLp.type = 'lowpass';
      fanLp.frequency.setValueAtTime(1450, now);

      const fanGain = ctx.createGain();
      fanGain.gain.setValueAtTime(0.42, now);

      fanSrc.connect(fanBp);
      fanBp.connect(fanLp);
      fanLp.connect(fanGain);
      fanGain.connect(layerGain);

      fanSrc.start(now, 2.5);
      this.activeSources.push(fanSrc);
      this.persistentNodes.push(fanBp, fanLp, fanGain);
    }

    // 2) Steady rack power/blade harmonic hum (100Hz + 200Hz filtered)
    const rackFilter = ctx.createBiquadFilter();
    rackFilter.type = 'lowpass';
    rackFilter.frequency.setValueAtTime(310, now);
    rackFilter.connect(layerGain);
    this.persistentNodes.push(rackFilter);

    const osc100 = ctx.createOscillator();
    osc100.type = 'sawtooth';
    osc100.frequency.setValueAtTime(100, now);
    const g100 = ctx.createGain();
    g100.gain.setValueAtTime(0.085, now);
    osc100.connect(g100);
    g100.connect(rackFilter);
    osc100.start(now);

    const osc200 = ctx.createOscillator();
    osc200.type = 'triangle';
    osc200.frequency.setValueAtTime(200, now);
    const g200 = ctx.createGain();
    g200.gain.setValueAtTime(0.045, now);
    osc200.connect(g200);
    g200.connect(rackFilter);
    osc200.start(now);

    this.activeSources.push(osc100, osc200);
    this.persistentNodes.push(g100, g200);
  }

  private buildRainLayer(
    ctx: AudioContext,
    master: GainNode,
    now: number,
  ): void {
    const layerGain = ctx.createGain();
    layerGain.gain.setValueAtTime(0.0001, now);
    layerGain.connect(master);
    this.rainGain = layerGain;
    this.persistentNodes.push(layerGain);

    if (!this.pinkNoiseBuf) return;
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = this.pinkNoiseBuf;
    rainSrc.loop = true;

    // Soft muffled rain-on-window glass spectrum (bandpass 950Hz + gentle lowpass 2400Hz)
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(980, now);
    bp.Q.setValueAtTime(0.75, now);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2200, now);

    const baseG = ctx.createGain();
    baseG.gain.setValueAtTime(0.32, now);

    rainSrc.connect(bp);
    bp.connect(lp);
    lp.connect(baseG);
    baseG.connect(layerGain);

    rainSrc.start(now, 0.7);
    this.activeSources.push(rainSrc);
    this.persistentNodes.push(bp, lp, baseG);
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    this.syncMasterGain();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncMasterGain();
  }

  private isAudible(): boolean {
    return (
      this.started &&
      !this.disposed &&
      !this.paused &&
      !this.muted &&
      this.ctx !== null &&
      this.ctx.state === 'running'
    );
  }

  private syncMasterGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = !this.paused && !this.muted ? 1.0 : 0.0001;
    this.masterGain.gain.setTargetAtTime(target, now, 0.14);
  }

  update(dt: number, info: AmbientUpdateContext): void {
    if (!this.started || this.disposed || !this.ctx) return;

    if (this.paused !== info.paused || this.muted !== info.muted) {
      this.paused = info.paused;
      this.muted = info.muted;
      this.syncMasterGain();
    }

    if (!this.isAudible()) return;

    const now = this.ctx.currentTime;
    this.lastRoomId = info.roomId;

    // 1) Server Room spatial proximity [0..1]
    const dxSrv = Math.max(
      SERVER_ROOM_BOUNDS.minX - info.playerX,
      0,
      info.playerX - SERVER_ROOM_BOUNDS.maxX,
    );
    const dzSrv = Math.max(
      SERVER_ROOM_BOUNDS.minZ - info.playerZ,
      0,
      info.playerZ - SERVER_ROOM_BOUNDS.maxZ,
    );
    const distToServer = Math.hypot(dxSrv, dzSrv);
    const insideServer = info.roomId === 'server_room';
    const serverProx = insideServer
      ? 1.0
      : Math.max(0, 1 - distToServer / 6.5) * 0.45;

    const disasterBoost = info.disasterActive ? 1.28 : 1.0;
    const serverTarget = Math.max(0.0001, serverProx * 0.62 * disasterBoost);
    this.lastServerTarget = serverTarget;
    this.serverGain?.gain.setTargetAtTime(serverTarget, now, 0.25);
    if (this.serverFanFilter) {
      const fanFreq = info.disasterActive && serverProx > 0.2 ? 470 : 360;
      this.serverFanFilter.frequency.setTargetAtTime(fanFreq, now, 0.4);
    }

    // 2) Fluorescent / HVAC hum level (slightly stronger in AC rooms, soft everywhere)
    const acRoomBoost =
      info.roomId === 'meeting_room' || info.roomId === 'it_support' ? 0.34 : 0.27;
    const hvacTarget = insideServer ? 0.18 : acRoomBoost;
    this.lastHvacTarget = hvacTarget;
    this.hvacGain?.gain.setTargetAtTime(hvacTarget, now, 0.35);

    // 2b) Subtle exterior rain-on-window ambience (louder near north/south window walls)
    const isRaining = info.weather === 'rain';
    const nearWindowFactor = Math.abs(info.playerZ) > 7.5 ? 1.0 : Math.abs(info.playerZ) > 4.0 ? 0.62 : 0.35;
    const rainTarget = isRaining && !insideServer ? 0.26 * nearWindowFactor : 0.0001;
    this.lastRainTarget = rainTarget;
    this.rainGain?.gain.setTargetAtTime(rainTarget, now, 0.8);

    // 3) Colleague murmur level (scales with nearby NPCs, room type, shift phase & time of day)
    const mins = info.officeMinute ?? 540;
    const timeActivityScale =
      mins < 570
        ? 0.74 // Calm early morning (08:00–09:30)
        : mins < 870
          ? 1.12 // Bustling midday (09:30–14:30)
          : mins < 1020
            ? 0.84 // Winding down late afternoon (14:30–17:00)
            : 0.48; // Quiet overtime (17:00+)
    const phaseFactor =
      (info.shiftPhase === 'overtime'
        ? 0.45
        : info.shiftPhase === 'break'
          ? info.roomId === 'pantry' || info.roomId === 'corridor'
            ? 1.25
            : 0.72
          : 1.0) * timeActivityScale;
    const npcFactor = Math.min(1.0, info.nearbyNpcCount / 4);
    const roomBaseMurmur = insideServer
      ? 0.03
      : POPULATED_ROOMS.has(info.roomId)
        ? 0.22
        : 0.13;
    const murmurTarget = Math.max(
      0.0001,
      (roomBaseMurmur + npcFactor * 0.22) * phaseFactor,
    );
    this.lastMurmurTarget = murmurTarget;
    this.murmurGain?.gain.setTargetAtTime(murmurTarget, now, 0.4);

    // 4) Occasional soft formant murmur bursts when colleagues are around
    this.murmurBurstCooldown -= dt;
    if (this.murmurBurstCooldown <= 0) {
      this.murmurBurstCooldown = 2.0 + Math.random() * 3.2;
      if (!insideServer && (info.nearbyNpcCount > 0 || POPULATED_ROOMS.has(info.roomId))) {
        const strength = (0.4 + npcFactor * 0.6) * phaseFactor;
        this.scheduleMurmurBurst(strength);
      }
    }

    // 5) Occasional soft keyboard typing bursts near workstations
    this.keyBurstCooldown -= dt;
    if (this.keyBurstCooldown <= 0) {
      const inWorkRoom = WORKSTATION_ROOMS.has(info.roomId);
      const inCorridor = info.roomId === 'corridor';
      const hasTypists = inWorkRoom || info.workingNpcCount > 0;

      // More frequent in active workstation rooms, quieter/sparser in corridor
      this.keyBurstCooldown = inWorkRoom
        ? 1.6 + Math.random() * 3.2
        : 3.4 + Math.random() * 4.5;

      if (!insideServer && info.roomId !== 'pantry' && (hasTypists || inCorridor)) {
        const baseLevel = inWorkRoom ? 1.0 : inCorridor ? 0.42 : 0.65;
        const overtimeDamp = info.shiftPhase === 'overtime' ? 0.55 : timeActivityScale;
        this.scheduleKeyboardBurst(baseLevel * overtimeDamp);
      }
    }

    // 6) Room-specific environmental details (Printer Area whirr, Pantry cup clink/steam, Corridor footsteps)
    this.roomDetailCooldown -= dt;
    if (this.roomDetailCooldown <= 0) {
      const dxPrt = Math.max(PRINTER_AREA_BOUNDS.minX - info.playerX, 0, info.playerX - PRINTER_AREA_BOUNDS.maxX);
      const dzPrt = Math.max(PRINTER_AREA_BOUNDS.minZ - info.playerZ, 0, info.playerZ - PRINTER_AREA_BOUNDS.maxZ);
      const nearPrinter = info.roomId === 'printer_area' || Math.hypot(dxPrt, dzPrt) < 3.5;

      const dxPan = Math.max(PANTRY_BOUNDS.minX - info.playerX, 0, info.playerX - PANTRY_BOUNDS.maxX);
      const dzPan = Math.max(PANTRY_BOUNDS.minZ - info.playerZ, 0, info.playerZ - PANTRY_BOUNDS.maxZ);
      const nearPantry = info.roomId === 'pantry' || Math.hypot(dxPan, dzPan) < 3.0;

      if (nearPrinter) {
        this.roomDetailCooldown = 5.5 + Math.random() * 5.0;
        this.schedulePrinterWhirr(info.roomId === 'printer_area' ? 1.0 : 0.45);
      } else if (nearPantry) {
        this.roomDetailCooldown = 4.8 + Math.random() * 5.5;
        this.schedulePantryClink(info.roomId === 'pantry' ? 1.0 : 0.45);
      } else if (info.roomId === 'corridor' && info.nearbyNpcCount > 0) {
        this.roomDetailCooldown = 3.5 + Math.random() * 4.5;
        this.scheduleDistantFootsteps(Math.min(1.0, info.nearbyNpcCount * 0.35));
      } else {
        this.roomDetailCooldown = 4.0 + Math.random() * 3.0;
      }
    }

    // 7) Occasional subtle distant desk phone chirp in open workrooms
    this.phoneChirpCooldown -= dt;
    if (this.phoneChirpCooldown <= 0) {
      this.phoneChirpCooldown = 19.0 + Math.random() * 18.0;
      if (!insideServer && info.shiftPhase !== 'overtime' && (WORKSTATION_ROOMS.has(info.roomId) || info.roomId === 'corridor')) {
        this.scheduleDistantPhoneChirp(WORKSTATION_ROOMS.has(info.roomId) ? 0.8 : 0.45);
      }
    }
  }

  private schedulePrinterWhirr(strength: number): void {
    const ctx = this.ctx;
    const dest = this.masterGain;
    const buf = this.pinkNoiseBuf;
    if (!ctx || !dest || !buf) return;
    const now = ctx.currentTime + 0.04;
    const dur = 0.85 + Math.random() * 0.55;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.linearRampToValueAtTime(780, now + dur * 0.5);
    bp.frequency.linearRampToValueAtTime(460, now + dur);
    bp.Q.value = 2.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11 * strength, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(bp);
    bp.connect(g);
    this.connectWithPan(ctx, g, dest, (Math.random() * 2 - 1) * 0.4);
    src.start(now, Math.random() * 2);
    src.stop(now + dur + 0.02);
  }

  private schedulePantryClink(strength: number): void {
    const ctx = this.ctx;
    const dest = this.masterGain;
    if (!ctx || !dest) return;
    const now = ctx.currentTime + 0.04;
    const pan = (Math.random() * 2 - 1) * 0.5;
    // Soft ceramic mug clink (two gentle high harmonics)
    const freqs = [2280 + Math.random() * 240, 3420 + Math.random() * 320];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime((idx === 0 ? 0.045 : 0.025) * strength, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(g);
      this.connectWithPan(ctx, g, dest, pan);
      osc.start(now);
      osc.stop(now + 0.13);
    });
  }

  private scheduleDistantFootsteps(strength: number): void {
    const ctx = this.ctx;
    const dest = this.masterGain;
    const buf = this.clickNoiseBuf;
    if (!ctx || !dest || !buf) return;
    const now = ctx.currentTime + 0.04;
    const steps = 3 + Math.floor(Math.random() * 3);
    const pan = (Math.random() * 2 - 1) * 0.65;
    for (let i = 0; i < steps; i++) {
      const t = now + i * (0.44 + Math.random() * 0.05);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420 + Math.random() * 140, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.09 * strength, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
      src.connect(lp);
      lp.connect(g);
      this.connectWithPan(ctx, g, dest, pan);
      src.start(t);
      src.stop(t + 0.05);
    }
  }

  private scheduleDistantPhoneChirp(strength: number): void {
    const ctx = this.ctx;
    const dest = this.masterGain;
    if (!ctx || !dest) return;
    const now = ctx.currentTime + 0.05;
    const pan = (Math.random() * 2 - 1) * 0.75;
    // Very soft muffled office IP-phone double chirp
    for (let p = 0; p < 2; p++) {
      const t = now + p * 0.24;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p === 0 ? 740 : 932, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.032 * strength, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g);
      this.connectWithPan(ctx, g, dest, pan);
      osc.start(t);
      osc.stop(t + 0.18);
    }
  }

  private scheduleMurmurBurst(strength: number): void {
    const ctx = this.ctx;
    const dest = this.murmurGain;
    const buf = this.pinkNoiseBuf;
    if (!ctx || !dest || !buf) return;

    const now = ctx.currentTime + 0.03;
    const syllables = 2 + Math.floor(Math.random() * 3); // 2-4 gentle syllables
    const baseFormant = 340 + Math.random() * 320; // Male/female voice range
    const pan = (Math.random() * 2 - 1) * 0.55;

    let offset = 0;
    for (let i = 0; i < syllables; i++) {
      const dur = 0.14 + Math.random() * 0.18;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      const fStart = baseFormant * (0.9 + Math.random() * 0.25);
      const fEnd = fStart * (0.88 + Math.random() * 0.22);
      bp.frequency.setValueAtTime(fStart, now + offset);
      bp.frequency.linearRampToValueAtTime(fEnd, now + offset + dur);
      bp.Q.setValueAtTime(4.2, now + offset);

      const g = ctx.createGain();
      const peak = Math.min(0.28, (0.12 + Math.random() * 0.08) * strength);
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.linearRampToValueAtTime(peak, now + offset + dur * 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);

      src.connect(bp);
      bp.connect(g);
      this.connectWithPan(ctx, g, dest, pan);

      src.start(now + offset, Math.random() * 2.5);
      src.stop(now + offset + dur + 0.02);

      offset += dur + 0.04 + Math.random() * 0.07;
    }
  }

  private scheduleKeyboardBurst(strength: number): void {
    const ctx = this.ctx;
    const dest = this.masterGain;
    const buf = this.clickNoiseBuf;
    if (!ctx || !dest || !buf) return;

    const now = ctx.currentTime + 0.04;
    const keyCount = 4 + Math.floor(Math.random() * 9); // 4-12 keystrokes
    const pan = (Math.random() * 2 - 1) * 0.65;
    // Slight per-desk keyboard timbre (membrane vs tactile)
    const deskBaseFreq = 1950 + Math.random() * 950;

    let t = now;
    for (let i = 0; i < keyCount; i++) {
      const isSpaceOrEnter = i === keyCount - 1 && Math.random() < 0.55;
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(
        isSpaceOrEnter
          ? 950 + Math.random() * 320
          : deskBaseFreq + (Math.random() * 700 - 350),
        t,
      );
      bp.Q.setValueAtTime(isSpaceOrEnter ? 1.8 : 2.5, t);

      const g = ctx.createGain();
      const peak = (isSpaceOrEnter ? 0.16 : 0.12 + Math.random() * 0.05) * strength;
      const decay = isSpaceOrEnter ? 0.036 : 0.022 + Math.random() * 0.01;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);

      src.connect(bp);
      bp.connect(g);
      this.connectWithPan(ctx, g, dest, pan);

      src.start(t);
      src.stop(t + decay + 0.01);

      // Human typing rhythm with occasional micro-hesitation
      const gap = 0.078 + Math.random() * 0.088 + (Math.random() < 0.15 ? 0.11 : 0);
      t += gap;
    }
  }

  private connectWithPan(
    ctx: AudioContext,
    source: AudioNode,
    dest: AudioNode,
    pan: number,
  ): void {
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      source.connect(panner);
      panner.connect(dest);
    } else {
      source.connect(dest);
    }
  }

  private createSeamlessPinkNoiseBuffer(
    ctx: AudioContext,
    durationSec: number,
  ): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const len = Math.max(1, Math.floor(sampleRate * durationSec));
    const buf = ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);

    // Paul Kellet's pink noise filter (warm 1/f spectrum, great for HVAC & voices)
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
      data[i] = Math.max(-1, Math.min(1, pink));
    }

    // Crossfade the last 2048 samples into the start so looping is completely click-free
    const fade = Math.min(2048, Math.floor(len / 8));
    for (let i = 0; i < fade; i++) {
      const t = i / fade;
      data[i] = data[i] * t + data[len - fade + i] * (1 - t);
    }

    return buf;
  }

  private createClickNoiseBuffer(
    ctx: AudioContext,
    durationSec: number,
  ): AudioBuffer {
    const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 2.2);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    return buf;
  }

  getDebugState(): AmbientDebugState {
    return {
      started: this.started,
      active: this.isAudible(),
      roomId: this.lastRoomId,
      hvacGain: Number(this.lastHvacTarget.toFixed(3)),
      murmurGain: Number(this.lastMurmurTarget.toFixed(3)),
      serverGain: Number(this.lastServerTarget.toFixed(3)),
      rainGain: Number(this.lastRainTarget.toFixed(3)),
    };
  }

  dispose(): void {
    this.disposed = true;
    for (const src of this.activeSources) {
      try {
        src.stop();
      } catch {
        // Ignore already-stopped sources
      }
      try {
        src.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    }
    this.activeSources = [];
    for (const node of this.persistentNodes) {
      try {
        node.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    }
    this.persistentNodes = [];
    this.masterGain = null;
    this.hvacGain = null;
    this.murmurGain = null;
    this.serverGain = null;
    this.serverFanFilter = null;
    this.pinkNoiseBuf = null;
    this.clickNoiseBuf = null;
    this.ctx = null;
    this.started = false;
  }
}
