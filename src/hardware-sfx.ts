/**
 * Crisp, distinct procedural Web Audio API sound effects for physical IT hardware
 * repair actions (PC case panels, DIMM RAM latches/reseating, RJ45/LAN snaps &
 * crimping tool ratchets, PSU rocker switches, SATA/M.2 storage & connectors).
 *
 * All synthesis routes through the shared AudioContext & sfxGain bus owned by
 * OfficeAudio so mute state, SFX volume, and first-gesture unlock are respected.
 */

export type HardwareSfxKind =
  | 'case_open'
  | 'case_close'
  | 'ram_latch'
  | 'ram_eject'
  | 'ram_seat'
  | 'rj45_click'
  | 'crimp_squeeze'
  | 'wire_snip'
  | 'wire_insert'
  | 'psu_switch_on'
  | 'psu_switch_off'
  | 'sata_plug'
  | 'sata_unplug'
  | 'ssd_mount'
  | 'cable_seat'
  | 'air_dust'
  | 'part_swap';

const noiseBufferCache = new WeakMap<AudioContext, AudioBuffer>();

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  let buf = noiseBufferCache.get(ctx);
  if (buf) return buf;
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.6));
  buf = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBufferCache.set(ctx, buf);
  return buf;
}

/**
 * Helper: play a short filtered-noise burst (transients, friction slides, air puffs).
 */
function playNoiseBurst(
  ctx: AudioContext,
  bus: AudioNode,
  opts: {
    start: number;
    duration: number;
    filterType: BiquadFilterType;
    freqStart: number;
    freqEnd?: number;
    q?: number;
    gain: number;
    attack?: number;
  },
): void {
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  // Randomize offset slightly so repeated clicks sound organic, never robotic
  const maxOffset = Math.max(0, src.buffer.duration - opts.duration - 0.02);
  const offset = maxOffset > 0 ? Math.random() * maxOffset : 0;

  const filter = ctx.createBiquadFilter();
  filter.type = opts.filterType;
  filter.frequency.setValueAtTime(opts.freqStart, opts.start);
  if (opts.freqEnd !== undefined && opts.freqEnd !== opts.freqStart) {
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(40, opts.freqEnd),
      opts.start + opts.duration,
    );
  }
  if (opts.q !== undefined) {
    filter.Q.setValueAtTime(opts.q, opts.start);
  }

  const g = ctx.createGain();
  const attack = Math.min(opts.attack ?? 0.004, opts.duration * 0.45);
  g.gain.setValueAtTime(0.0001, opts.start);
  g.gain.linearRampToValueAtTime(opts.gain, opts.start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, opts.start + opts.duration);

  src.connect(filter);
  filter.connect(g);
  g.connect(bus);

  src.start(opts.start, offset, opts.duration + 0.015);
  src.stop(opts.start + opts.duration + 0.02);
}

/**
 * Helper: play a crisp pitched transient / mechanical resonance ping or thud.
 */
function playToneHit(
  ctx: AudioContext,
  bus: AudioNode,
  opts: {
    start: number;
    duration: number;
    type: OscillatorType;
    freqStart: number;
    freqEnd?: number;
    gain: number;
    attack?: number;
  },
): void {
  const osc = ctx.createOscillator();
  osc.type = opts.type;
  osc.frequency.setValueAtTime(opts.freqStart, opts.start);
  if (opts.freqEnd !== undefined && opts.freqEnd !== opts.freqStart) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(30, opts.freqEnd),
      opts.start + opts.duration,
    );
  }

  const g = ctx.createGain();
  const attack = Math.min(opts.attack ?? 0.003, opts.duration * 0.4);
  g.gain.setValueAtTime(0.0001, opts.start);
  g.gain.linearRampToValueAtTime(opts.gain, opts.start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, opts.start + opts.duration);

  osc.connect(g);
  g.connect(bus);

  osc.start(opts.start);
  osc.stop(opts.start + opts.duration + 0.015);
}

function vibrateSafe(pattern: number | number[]): void {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Ignore unsupported vibrate API
  }
}

/**
 * Synthesize and play a distinct hardware tool / component sound effect on the
 * provided Web Audio context and SFX gain bus.
 */
export function synthHardwareSfx(
  ctx: AudioContext,
  bus: AudioNode,
  kind: HardwareSfxKind,
): void {
  const now = ctx.currentTime + 0.004;
  // Subtle ±3.5% pitch jitter keeps rapid interactions natural
  const jit = 0.965 + Math.random() * 0.07;

  switch (kind) {
    // 1A. Sliding/opening PC steel side panel
    case 'case_open': {
      // Thumbscrew unseat metallic tick
      playToneHit(ctx, bus, {
        start: now,
        duration: 0.032,
        type: 'triangle',
        freqStart: 1850 * jit,
        freqEnd: 920 * jit,
        gain: 0.14,
      });
      // Sheet-metal rail slide friction
      playNoiseBurst(ctx, bus, {
        start: now + 0.025,
        duration: 0.175,
        filterType: 'bandpass',
        freqStart: 980 * jit,
        freqEnd: 2150 * jit,
        q: 2.8,
        gain: 0.24,
        attack: 0.018,
      });
      // Hollow steel chassis resonance
      playToneHit(ctx, bus, {
        start: now + 0.03,
        duration: 0.13,
        type: 'sine',
        freqStart: 310 * jit,
        freqEnd: 420 * jit,
        gain: 0.09,
        attack: 0.012,
      });
      // Panel unhook clack at end of slide
      playToneHit(ctx, bus, {
        start: now + 0.175,
        duration: 0.045,
        type: 'triangle',
        freqStart: 560 * jit,
        freqEnd: 260 * jit,
        gain: 0.19,
      });
      playNoiseBurst(ctx, bus, {
        start: now + 0.175,
        duration: 0.028,
        filterType: 'highpass',
        freqStart: 2200,
        gain: 0.16,
      });
      vibrateSafe([10, 20, 14]);
      break;
    }

    // 1B. Sliding/closing PC steel side panel
    case 'case_close': {
      // Sheet-metal rail slide inward
      playNoiseBurst(ctx, bus, {
        start: now,
        duration: 0.13,
        filterType: 'bandpass',
        freqStart: 1950 * jit,
        freqEnd: 880 * jit,
        q: 2.6,
        gain: 0.22,
        attack: 0.014,
      });
      // Firm steel panel seat thud + latch lock
      const thudT = now + 0.115;
      playToneHit(ctx, bus, {
        start: thudT,
        duration: 0.085,
        type: 'sine',
        freqStart: 165 * jit,
        freqEnd: 78 * jit,
        gain: 0.3,
        attack: 0.004,
      });
      playToneHit(ctx, bus, {
        start: thudT + 0.005,
        duration: 0.036,
        type: 'triangle',
        freqStart: 1420 * jit,
        freqEnd: 640 * jit,
        gain: 0.18,
      });
      playNoiseBurst(ctx, bus, {
        start: thudT,
        duration: 0.026,
        filterType: 'highpass',
        freqStart: 2400,
        gain: 0.2,
      });
      vibrateSafe(22);
      break;
    }

    // 2A. Locking DDR4 DIMM retention latches (crisp double plastic click!)
    case 'ram_latch': {
      const clicks = [0, 0.032];
      clicks.forEach((offset, idx) => {
        const t = now + offset;
        const pitch = (idx === 0 ? 1.0 : 1.14) * jit;
        // Sharp polycarbonate snap transient
        playNoiseBurst(ctx, bus, {
          start: t,
          duration: 0.018,
          filterType: 'bandpass',
          freqStart: 3600 * pitch,
          freqEnd: 2400 * pitch,
          q: 3.2,
          gain: 0.3,
          attack: 0.0015,
        });
        // Resonant plastic ear click
        playToneHit(ctx, bus, {
          start: t,
          duration: 0.026,
          type: 'triangle',
          freqStart: 2950 * pitch,
          freqEnd: 1380 * pitch,
          gain: 0.24,
          attack: 0.0015,
        });
        // Subtle motherboard PCB body tap
        playToneHit(ctx, bus, {
          start: t,
          duration: 0.032,
          type: 'sine',
          freqStart: 420 * pitch,
          freqEnd: 190 * pitch,
          gain: 0.13,
        });
      });
      vibrateSafe([12, 18, 12]);
      break;
    }

    // 2B. Unlatching & ejecting RAM module from DIMM slot
    case 'ram_eject': {
      // Unlatch plastic pop
      playNoiseBurst(ctx, bus, {
        start: now,
        duration: 0.022,
        filterType: 'bandpass',
        freqStart: 2700 * jit,
        freqEnd: 1400 * jit,
        q: 2.5,
        gain: 0.24,
      });
      playToneHit(ctx, bus, {
        start: now,
        duration: 0.034,
        type: 'triangle',
        freqStart: 2100 * jit,
        freqEnd: 940 * jit,
        gain: 0.18,
      });
      // Module lifting out of gold-finger contacts
      playNoiseBurst(ctx, bus, {
        start: now + 0.032,
        duration: 0.06,
        filterType: 'bandpass',
        freqStart: 1650 * jit,
        freqEnd: 2600 * jit,
        q: 2.2,
        gain: 0.14,
        attack: 0.008,
      });
      vibrateSafe(12);
      break;
    }

    // 2C. Seating / reseating DDR4 RAM stick into DIMM slot
    case 'ram_seat': {
      // Gold-pin edge friction sliding into slot
      playNoiseBurst(ctx, bus, {
        start: now,
        duration: 0.048,
        filterType: 'bandpass',
        freqStart: 2100 * jit,
        freqEnd: 1450 * jit,
        q: 2.8,
        gain: 0.17,
        attack: 0.006,
      });
      // Solid bottom-out click into DIMM channel
      const seatT = now + 0.044;
      playToneHit(ctx, bus, {
        start: seatT,
        duration: 0.04,
        type: 'sine',
        freqStart: 360 * jit,
        freqEnd: 160 * jit,
        gain: 0.24,
      });
      playToneHit(ctx, bus, {
        start: seatT,
        duration: 0.025,
        type: 'triangle',
        freqStart: 2650 * jit,
        freqEnd: 1220 * jit,
        gain: 0.22,
        attack: 0.0015,
      });
      playNoiseBurst(ctx, bus, {
        start: seatT,
        duration: 0.02,
        filterType: 'highpass',
        freqStart: 3000,
        gain: 0.22,
        attack: 0.0015,
      });
      vibrateSafe(16);
      break;
    }

    // 3A. Snapping RJ45 / LAN Ethernet cable into NIC, wall jack, switch, router, or printer
    case 'rj45_click': {
      // Brief plastic housing slide into jack
      playNoiseBurst(ctx, bus, {
        start: now,
        duration: 0.024,
        filterType: 'highpass',
        freqStart: 2200,
        gain: 0.13,
      });
      // Iconic sharp RJ45 polycarbonate retention-tab click
      const clickT = now + 0.02;
      playNoiseBurst(ctx, bus, {
        start: clickT,
        duration: 0.017,
        filterType: 'bandpass',
        freqStart: 4400 * jit,
        freqEnd: 2900 * jit,
        q: 3.6,
        gain: 0.34,
        attack: 0.0012,
      });
      playToneHit(ctx, bus, {
        start: clickT,
        duration: 0.022,
        type: 'triangle',
        freqStart: 3850 * jit,
        freqEnd: 1950 * jit,
        gain: 0.24,
        attack: 0.0012,
      });
      playToneHit(ctx, bus, {
        start: clickT + 0.003,
        duration: 0.026,
        type: 'sine',
        freqStart: 1250 * jit,
        freqEnd: 620 * jit,
        gain: 0.14,
      });
      vibrateSafe(14);
      break;
    }

    // 3B. Ratcheting RJ45 steel crimping tool squeeze + release
    case 'crimp_squeeze': {
      // Three ascending metallic ratchet ticks as handles close
      const ratchetOffsets = [0, 0.042, 0.082];
      ratchetOffsets.forEach((off, idx) => {
        const t = now + off;
        const f = (1650 + idx * 320) * jit;
        playNoiseBurst(ctx, bus, {
          start: t,
          duration: 0.016,
          filterType: 'bandpass',
          freqStart: f * 1.4,
          q: 4.0,
          gain: 0.22,
          attack: 0.0015,
        });
        playToneHit(ctx, bus, {
          start: t,
          duration: 0.024,
          type: 'square',
          freqStart: f,
          freqEnd: f * 0.65,
          gain: 0.11,
          attack: 0.0015,
        });
      });
      // Final decisive pin-punch crimp crunch + jaw release snap
      const punchT = now + 0.132;
      playToneHit(ctx, bus, {
        start: punchT,
        duration: 0.055,
        type: 'triangle',
        freqStart: 540 * jit,
        freqEnd: 185 * jit,
        gain: 0.28,
        attack: 0.002,
      });
      playNoiseBurst(ctx, bus, {
        start: punchT,
        duration: 0.036,
        filterType: 'bandpass',
        freqStart: 3200 * jit,
        freqEnd: 1800 * jit,
        q: 2.2,
        gain: 0.3,
        attack: 0.002,
      });
      // Spring handle release click
      playToneHit(ctx, bus, {
        start: punchT + 0.062,
        duration: 0.028,
        type: 'triangle',
        freqStart: 2550 * jit,
        freqEnd: 1450 * jit,
        gain: 0.16,
      });
      vibrateSafe([10, 18, 10, 18, 24]);
      break;
    }

    // 3C. Cable cutter / jacket stripper metallic snip
    case 'wire_snip': {
      playNoiseBurst(ctx, bus, {
        start: now,
        duration: 0.03,
        filterType: 'highpass',
        freqStart: 2800,
        gain: 0.28,
        attack: 0.0015,
      });
      playToneHit(ctx, bus, {
        start: now,
        duration: 0.038,
        type: 'sawtooth',
        freqStart: 3300 * jit,
        freqEnd: 1200 * jit,
        gain: 0.12,
        attack: 0.0015,
      });
      vibrateSafe(10);
      break;
    }

    // 3D. Light copper conductor tap (arranging T568A/B pins)
    case 'wire_insert': {
      playNoiseBurst(ctx, bus, {
        start: now,
        duration: 0.015,
        filterType: 'bandpass',
        freqStart: 3100 * jit,
        q: 3.0,
        gain: 0.18,
        attack: 0.0015,
      });
      playToneHit(ctx, bus, {
        start: now,
        duration: 0.02,
        type: 'triangle',
        freqStart: 2300 * jit,
        freqEnd: 1450 * jit,
        gain: 0.14,
        attack: 0.0015,
      });
      break;
    }

    // 4A. PSU rocker switch flipped ON (I) — heavy snap + brief standby relay chirp
    case 'psu_switch_on': {
      // Heavy bakelite rocker body thump
      playToneHit(ctx, bus, {
        start: now,
        duration: 0.052,
        type: 'sine',
        freqStart: 215 * jit,
        freqEnd: 95 * jit,
        gain: 0.3,
        attack: 0.002,
      });
      // Crisp spring-loaded toggle snap
      playNoiseBurst(ctx, bus, {
        start: now + 0.006,
        duration: 0.022,
        filterType: 'bandpass',
        freqStart: 2600 * jit,
        freqEnd: 1700 * jit,
        q: 2.6,
        gain: 0.32,
        attack: 0.0015,
      });
      playToneHit(ctx, bus, {
        start: now + 0.006,
        duration: 0.028,
        type: 'triangle',
        freqStart: 2050 * jit,
        freqEnd: 1120 * jit,
        gain: 0.2,
      });
      // Subtle standby 5VSB capacitor/relay energize hum
      playToneHit(ctx, bus, {
        start: now + 0.036,
        duration: 0.08,
        type: 'sine',
        freqStart: 120,
        freqEnd: 240,
        gain: 0.07,
        attack: 0.015,
      });
      vibrateSafe(18);
      break;
    }

    // 4B. PSU rocker switch flipped OFF (O) — drier, lower mechanical clack
    case 'psu_switch_off': {
      playToneHit(ctx, bus, {
        start: now,
        duration: 0.048,
        type: 'sine',
        freqStart: 185 * jit,
        freqEnd: 82 * jit,
        gain: 0.28,
        attack: 0.002,
      });
      playNoiseBurst(ctx, bus, {
        start: now + 0.005,
        duration: 0.02,
        filterType: 'bandpass',
        freqStart: 1950 * jit,
        freqEnd: 1150 * jit,
        q: 2.4,
        gain: 0.28,
        attack: 0.0015,
      });
      playToneHit(ctx, bus, {
        start: now + 0.005,
        duration: 0.026,
        type: 'triangle',
        freqStart: 1580 * jit,
        freqEnd: 780 * jit,
        gain: 0.18,
      });
      vibrateSafe(14);
      break;
    }

    // 5A. Plugging L-shaped SATA Data / Power cable
    case 'sata_plug': {
      playNoiseBurst(ctx, bus, {
        start: now,
        duration: 0.03,
        filterType: 'bandpass',
        freqStart: 1750 * jit,
        freqEnd: 2400 * jit,
        q: 2.2,
        gain: 0.15,
      });
      const snapT = now + 0.025;
      playNoiseBurst(ctx, bus, {
        start: snapT,
        duration: 0.018,
        filterType: 'bandpass',
        freqStart: 3100 * jit,
        q: 3.4,
        gain: 0.28,
        attack: 0.0015,
      });
      playToneHit(ctx, bus, {
        start: snapT,
        duration: 0.028,
        type: 'triangle',
        freqStart: 2450 * jit,
        freqEnd: 1050 * jit,
        gain: 0.21,
      });
      playToneHit(ctx, bus, {
        start: snapT,
        duration: 0.032,
        type: 'sine',
        freqStart: 480 * jit,
        freqEnd: 230 * jit,
        gain: 0.14,
      });
      vibrateSafe(14);
      break;
    }

    // 5B. Unplugging SATA cable
    case 'sata_unplug': {
      playToneHit(ctx, bus, {
        start: now,
        duration: 0.024,
        type: 'triangle',
        freqStart: 2050 * jit,
        freqEnd: 1100 * jit,
        gain: 0.16,
      });
      playNoiseBurst(ctx, bus, {
        start: now + 0.014,
        duration: 0.048,
        filterType: 'bandpass',
        freqStart: 1500 * jit,
        freqEnd: 2250 * jit,
        q: 2.0,
        gain: 0.16,
      });
      vibrateSafe(10);
      break;
    }

    // 5C. Reseating M.2 NVMe / SSD + tightening standoff micro-screw
    case 'ssd_mount': {
      // M.2 edge slot seat click
      playToneHit(ctx, bus, {
        start: now,
        duration: 0.028,
        type: 'triangle',
        freqStart: 2300 * jit,
        freqEnd: 1150 * jit,
        gain: 0.18,
      });
      playNoiseBurst(ctx, bus, {
        start: now,
        duration: 0.02,
        filterType: 'highpass',
        freqStart: 2500,
        gain: 0.16,
      });
      // Two crisp precision screwdriver metallic turns
      [0.055, 0.108].forEach((off, idx) => {
        const t = now + off;
        const p = (idx === 0 ? 1.0 : 1.15) * jit;
        playNoiseBurst(ctx, bus, {
          start: t,
          duration: 0.022,
          filterType: 'bandpass',
          freqStart: 3600 * p,
          freqEnd: 4600 * p,
          q: 4.5,
          gain: 0.18,
          attack: 0.002,
        });
        playToneHit(ctx, bus, {
          start: t,
          duration: 0.026,
          type: 'sine',
          freqStart: 3100 * p,
          freqEnd: 2200 * p,
          gain: 0.11,
        });
      });
      vibrateSafe([10, 22, 12]);
      break;
    }

    // 5D. Firm multi-pin power / display / USB connector seating (24-Pin ATX, IEC, 4-Pin PWM, HDMI/DP, USB)
    case 'cable_seat': {
      // Connector housing friction
      playNoiseBurst(ctx, bus, {
        start: now,
        duration: 0.036,
        filterType: 'bandpass',
        freqStart: 1350 * jit,
        freqEnd: 920 * jit,
        q: 2.0,
        gain: 0.16,
      });
      // Firm bottom-out thump + retention clip click
      const hitT = now + 0.03;
      playToneHit(ctx, bus, {
        start: hitT,
        duration: 0.05,
        type: 'sine',
        freqStart: 290 * jit,
        freqEnd: 125 * jit,
        gain: 0.24,
      });
      playToneHit(ctx, bus, {
        start: hitT + 0.004,
        duration: 0.026,
        type: 'triangle',
        freqStart: 2150 * jit,
        freqEnd: 1100 * jit,
        gain: 0.2,
      });
      playNoiseBurst(ctx, bus, {
        start: hitT,
        duration: 0.02,
        filterType: 'highpass',
        freqStart: 2300,
        gain: 0.22,
      });
      vibrateSafe(15);
      break;
    }

    // 5E. Compressed air burst / dust cleaning (CPU heatsink, optical sensor, roller, vents)
    case 'air_dust': {
      playNoiseBurst(ctx, bus, {
        start: now,
        duration: 0.17,
        filterType: 'bandpass',
        freqStart: 3600 * jit,
        freqEnd: 1850 * jit,
        q: 1.4,
        gain: 0.26,
        attack: 0.015,
      });
      playNoiseBurst(ctx, bus, {
        start: now + 0.01,
        duration: 0.14,
        filterType: 'highpass',
        freqStart: 4200,
        gain: 0.14,
        attack: 0.012,
      });
      vibrateSafe(12);
      break;
    }

    // 5F. Solid hardware unit / peripheral / cartridge swap click
    case 'part_swap': {
      playToneHit(ctx, bus, {
        start: now,
        duration: 0.055,
        type: 'sine',
        freqStart: 240 * jit,
        freqEnd: 110 * jit,
        gain: 0.22,
      });
      playNoiseBurst(ctx, bus, {
        start: now + 0.012,
        duration: 0.026,
        filterType: 'bandpass',
        freqStart: 2500 * jit,
        freqEnd: 1600 * jit,
        q: 2.5,
        gain: 0.24,
      });
      playToneHit(ctx, bus, {
        start: now + 0.012,
        duration: 0.032,
        type: 'triangle',
        freqStart: 1850 * jit,
        freqEnd: 920 * jit,
        gain: 0.18,
      });
      vibrateSafe(16);
      break;
    }
  }
}
