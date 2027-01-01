import type { ShiftPhase } from './types';

/**
 * Relaxed, realistic corporate office clock system.
 * Shift starts at 08:30, lunch break 12:00–13:00, normal shift ends at 17:00.
 * Runs at ~0.42 in-game minutes per real second during active exploration
 * (~20 real minutes for a full workday), and slows to 0.15x while reading
 * or troubleshooting inside modals so players never feel artificially rushed.
 */
export class OfficeClock {
  /** Minutes elapsed since 00:00 (default start: 08:00 = 480 for arrival & morning briefing) */
  public currentMinute = 8 * 60;
  /** ~0.36 in-game min/sec (~25 real min per full 9h shift), slowing to 0.12x in modals */
  private minuteRatePerSec = 0.36;

  reset(startHour = 8, startMinute = 0): void {
    this.currentMinute = startHour * 60 + startMinute;
  }

  update(dt: number, inModal: boolean, rateMultiplier = 1.0): void {
    const scale = inModal ? 0.12 : 1.0;
    this.currentMinute += dt * this.minuteRatePerSec * scale * Math.max(0.25, rateMultiplier);
    // Cap at 18:30 so shift doesn't roll past midnight
    if (this.currentMinute > 18 * 60 + 30) {
      this.currentMinute = 18 * 60 + 30;
    }
  }

  advanceMinutes(mins: number): void {
    this.currentMinute = Math.min(18 * 60 + 30, this.currentMinute + Math.max(0, mins));
  }

  get formattedTime(): string {
    return OfficeClock.formatMinutes(this.currentMinute);
  }

  get phase(): ShiftPhase {
    if (this.currentMinute < 12 * 60) return 'morning';
    if (this.currentMinute < 13 * 60) return 'break';
    if (this.currentMinute < 17 * 60) return 'afternoon';
    return 'overtime';
  }

  get isLunchBreak(): boolean {
    return this.phase === 'break';
  }

  get isWorkingHours(): boolean {
    return this.currentMinute >= 8 * 60 && this.currentMinute < 17 * 60;
  }

  static formatMinutes(totalMinutes: number): string {
    const clamped = Math.max(0, Math.floor(totalMinutes));
    const hh = Math.floor(clamped / 60) % 24;
    const mm = clamped % 60;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }
}
