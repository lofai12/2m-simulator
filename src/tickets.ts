import { i18n } from './i18n';
import type { WorkdayArchetypeConfig } from './routine';
import {
  generateOvertimeCrisisTicket,
  generateProceduralTicket,
  type TicketGenContext,
} from './task-generator';
import type { Ticket, TicketCategory } from './types';

export type WorkdayTempo = 'quiet' | 'normal' | 'busy_burst';

export class TicketSystem {
  public tickets: Ticket[] = [];
  public selectedTicketId = '';
  public tempo: WorkdayTempo = 'normal';
  private nextArrivalMinute = 0;
  private ticketSeq = 1;
  private maxShiftTickets = 14;
  private intervalScale = 1.0;
  private burstChance = 0.22;
  private burstRemaining = 0;
  private recentCategories: TicketCategory[] = [];
  private onTicketCreated?: (ticket: Ticket) => void;
  private getCareerContext?: () => TicketGenContext;

  private officeOpen = false;

  constructor(onTicketCreated?: (ticket: Ticket) => void) {
    this.onTicketCreated = onTicketCreated;
    this.reset(8 * 60, true);
  }

  setOnTicketCreated(cb: (ticket: Ticket) => void): void {
    this.onTicketCreated = cb;
  }

  setCareerContextProvider(cb: () => TicketGenContext): void {
    this.getCareerContext = cb;
  }

  reset(
    startMinute = 8 * 60,
    deferFirstTicket = true,
    archetype?: WorkdayArchetypeConfig,
  ): void {
    this.tickets = [];
    this.ticketSeq = 1;
    this.selectedTicketId = '';
    this.recentCategories = [];

    if (archetype) {
      this.tempo =
        archetype.id === 'quiet_day'
          ? 'quiet'
          : archetype.id === 'busy_day'
            ? 'busy_burst'
            : 'normal';
      const span = Math.max(0, archetype.maxTickets - archetype.minTickets);
      this.maxShiftTickets = archetype.minTickets + Math.floor(Math.random() * (span + 1));
      this.intervalScale = archetype.intervalScale;
      this.burstChance = archetype.burstChance;
    } else {
      const roll = Math.random();
      this.tempo = roll < 0.25 ? 'quiet' : roll < 0.72 ? 'normal' : 'busy_burst';
      this.maxShiftTickets =
        this.tempo === 'quiet' ? 10 : this.tempo === 'normal' ? 14 : 18;
      this.intervalScale = this.tempo === 'quiet' ? 1.4 : this.tempo === 'busy_burst' ? 0.8 : 1.0;
      this.burstChance = this.tempo === 'quiet' ? 0.08 : this.tempo === 'busy_burst' ? 0.32 : 0.2;
    }
    this.burstRemaining = 0;
    this.officeOpen = !deferFirstTicket;

    if (!deferFirstTicket) {
      this.openOfficeQueue(startMinute);
    } else {
      this.nextArrivalMinute = startMinute + 35;
    }
  }

  private buildGenContext(): TicketGenContext | undefined {
    const base = this.getCareerContext?.();
    if (!base) return undefined;
    return { ...base, recentCategories: this.recentCategories };
  }

  private recordCategory(cat: TicketCategory): void {
    this.recentCategories = [cat, ...this.recentCategories.filter((c) => c !== cat)].slice(0, 4);
  }

  /**
   * Called when the Morning Briefing concludes (or expires) and the office opens.
   * Spawns the first approachable randomized ticket of the shift.
   */
  openOfficeQueue(currentMinute: number): Ticket | null {
    if (this.officeOpen && this.tickets.length > 0) return null;
    this.officeOpen = true;
    const first = generateProceduralTicket(
      this.ticketSeq++,
      currentMinute,
      new Set(),
      true,
      this.buildGenContext(),
    );
    if (first) {
      this.recordCategory(first.category);
      this.tickets.push(first);
      this.selectedTicketId = first.id;
      this.onTicketCreated?.(first);
    }
    const baseGap = Math.round((26 + Math.floor(Math.random() * 24)) * this.intervalScale);
    this.nextArrivalMinute = currentMinute + Math.max(16, baseGap);
    return first ?? null;
  }

  private getBusyDeviceIds(): Set<string> {
    const busy = new Set<string>();
    for (const t of this.tickets) {
      if (t.status !== 'Closed') {
        busy.add(t.targetDeviceId);
      }
    }
    return busy;
  }

  /**
   * Called each simulation tick with the current office clock minute.
   * Generates a new randomized Ticket when it's time, or returns null.
   * Pauses new non-urgent tickets during lunch break (12:00 - 13:00) so the player can relax freely.
   */
  updateSchedule(currentMinute: number, isLunchBreak: boolean): Ticket | null {
    if (!this.officeOpen) return null;
    if (this.tickets.length >= this.maxShiftTickets) return null;
    if (currentMinute >= 16 * 60 + 40) return null;
    if (isLunchBreak) {
      // Hold non-urgent ticket arrivals until after 13:00 lunch break
      if (this.nextArrivalMinute < 13 * 60 + 6) {
        this.nextArrivalMinute = 13 * 60 + 6 + Math.floor(Math.random() * 14);
      }
      return null;
    }
    if (currentMinute < this.nextArrivalMinute) return null;

    // Avoid overwhelming the player with > 4 simultaneous open tickets
    const openCount = this.tickets.filter((t) => t.status !== 'Closed').length;
    if (openCount >= 4) {
      this.nextArrivalMinute = currentMinute + 20;
      return null;
    }

    return this.spawnNextTicket(currentMinute, isLunchBreak);
  }

  spawnNextTicket(currentMinute: number, isLunchBreak = false): Ticket | null {
    if (this.tickets.length >= this.maxShiftTickets) return null;
    const busy = this.getBusyDeviceIds();
    const ticket = generateProceduralTicket(
      this.ticketSeq++,
      currentMinute,
      busy,
      false,
      this.buildGenContext(),
    );
    if (!ticket) return null;

    this.recordCategory(ticket.category);
    this.tickets.push(ticket);
    if (!this.selectedTicketId) {
      this.selectedTicketId = ticket.id;
    }
    this.onTicketCreated?.(ticket);

    if (isLunchBreak) {
      this.nextArrivalMinute = Math.max(13 * 60 + 10, currentMinute + 58);
      return ticket;
    }

    if (this.burstRemaining > 0) {
      this.burstRemaining -= 1;
      const burstGap = Math.max(8, Math.round((10 + Math.floor(Math.random() * 8)) * this.intervalScale));
      this.nextArrivalMinute = currentMinute + burstGap;
      return ticket;
    }

    const r = Math.random();
    if (this.tempo !== 'quiet' && r < this.burstChance) {
      this.burstRemaining = 1;
      this.nextArrivalMinute = currentMinute + Math.max(9, Math.round((11 + Math.floor(Math.random() * 8)) * this.intervalScale));
    } else if (r > 0.72 || this.tempo === 'quiet') {
      this.nextArrivalMinute = currentMinute + Math.round((50 + Math.floor(Math.random() * 30)) * this.intervalScale);
    } else {
      this.nextArrivalMinute = currentMinute + Math.round((30 + Math.floor(Math.random() * 24)) * this.intervalScale);
    }
    return ticket;
  }

  get isOfficeOpen(): boolean {
    return this.officeOpen;
  }

  /**
   * Spawns a sudden end-of-day batch of 4–6 simultaneous Urgent/High-priority tickets
   * across diverse departments and devices, bypassing the normal shift cap and open-ticket limit.
   */
  spawnOvertimeCrisisBatch(
    currentMinute: number,
    crisisEndMinute: number,
    count?: number,
  ): Ticket[] {
    this.officeOpen = true;
    const batchCount = count ?? 4 + Math.floor(Math.random() * 3); // 4–6 tickets
    const spawned: Ticket[] = [];
    const usedCategories = new Set<TicketCategory>();
    const usedDepartments = new Set<string>();

    for (let i = 0; i < batchCount; i++) {
      const busy = this.getBusyDeviceIds();
      const forceUrgent = i < 2; // Ensure at least 2 Urgent tickets in every crisis wave
      const ticket = generateOvertimeCrisisTicket(
        this.ticketSeq++,
        currentMinute,
        busy,
        usedCategories,
        usedDepartments,
        crisisEndMinute,
        forceUrgent,
      );
      if (!ticket) break;

      usedCategories.add(ticket.category);
      usedDepartments.add(ticket.department.en);
      this.tickets.push(ticket);
      this.onTicketCreated?.(ticket);
      spawned.push(ticket);
    }

    if (spawned.length > 0) {
      const currentSelected = this.getById(this.selectedTicketId);
      if (!currentSelected || currentSelected.status === 'Closed' || currentSelected.status === 'Incoming') {
        this.selectedTicketId = spawned[0].id;
      }
    }

    return spawned;
  }

  getVisibleTickets(): Ticket[] {
    return this.tickets.filter((t) => t.unlocked);
  }

  getIncomingCount(): number {
    return this.tickets.filter((t) => t.status === 'Incoming').length;
  }

  getById(id: string): Ticket | undefined {
    return this.tickets.find((t) => t.id === id);
  }

  getActiveTicketForDevice(deviceId: string): Ticket | undefined {
    return (
      this.tickets.find((t) => t.targetDeviceId === deviceId && t.status !== 'Closed') ??
      this.tickets.find((t) => t.targetDeviceId === deviceId)
    );
  }

  getActiveTicketByCategory(category: Ticket['category']): Ticket | undefined {
    return this.tickets.find((t) => t.category === category && t.status !== 'Closed');
  }

  getActiveTicket(): Ticket | undefined {
    return (
      this.tickets.find(
        (t) =>
          t.status === 'In Progress' ||
          t.status === 'Resolved' ||
          t.status === 'Escalated',
      ) ??
      this.tickets.find((t) => t.isOvertimeCrisis && t.status === 'Incoming' && t.unlocked) ??
      this.tickets.find((t) => t.status === 'Incoming' && t.unlocked)
    );
  }

  addHistory(id: string, timeStr: string, text: string): void {
    const t = this.getById(id);
    if (!t) return;
    t.actionHistory.push({ time: timeStr, text });
    if (t.actionHistory.length > 16) t.actionHistory.shift();
  }

  acceptTicket(id: string, timeStr: string): { ok: boolean; message: string } {
    const t = this.getById(id);
    if (!t) {
      return {
        ok: false,
        message: i18n.lang === 'id' ? 'Tiket tidak ditemukan.' : 'Ticket not found.',
      };
    }
    if (t.status !== 'Incoming' && t.status !== 'Pending') {
      return {
        ok: false,
        message:
          i18n.lang === 'id'
            ? `Tiket ${t.id} sudah berstatus ${i18n.ticketStatus(t.status)}.`
            : `Ticket ${t.id} is already ${i18n.ticketStatus(t.status)}.`,
      };
    }
    t.status = 'In Progress';
    t.acceptedAtMs = Date.now();
    this.selectedTicketId = t.id;
    this.addHistory(
      t.id,
      timeStr,
      i18n.lang === 'id'
        ? `Tiket di-ACC oleh IT Support. Menuju ke ${i18n.loc(t.location)}.`
        : `Ticket accepted (ACC) by IT Support. Heading to ${i18n.loc(t.location)}.`,
    );
    return {
      ok: true,
      message:
        i18n.lang === 'id'
          ? `Tiket ${t.id} di-ACC! Menuju ke ${i18n.loc(t.location)}.`
          : `Ticket ${t.id} accepted (ACC). Head to ${i18n.loc(t.location)}.`,
    };
  }

  markDeviceVerified(id: string, timeStr: string, escalated = false): void {
    const t = this.getById(id);
    if (!t || t.status === 'Closed') return;
    t.status = escalated ? 'Escalated' : 'Resolved';
    t.resolvedAtMs = Date.now();
    this.addHistory(
      t.id,
      timeStr,
      escalated
        ? i18n.lang === 'id'
          ? 'Inspeksi selesai & tiket dieskalasi aman ke Facility HVAC.'
          : 'Inspection complete & safely escalated to Facility HVAC.'
        : i18n.lang === 'id'
          ? 'Perbaikan & pengujian perangkat lulus verifikasi.'
          : 'Troubleshooting & verification test passed.',
    );
  }

  submitResolutionReport(
    id: string,
    optionId: string,
    timeStr: string,
  ): { ok: boolean; summary?: string } {
    const t = this.getById(id);
    if (!t) return { ok: false };
    const opt = t.resolutionOptions.find((o) => o.id === optionId);
    if (!opt || !opt.correct) {
      t.mistakesOnTicket += 1;
      return { ok: false };
    }
    t.resolutionReportSubmitted = true;
    t.resolutionSummary = i18n.loc(opt.label);
    this.addHistory(
      t.id,
      timeStr,
      i18n.lang === 'id'
        ? `Laporan penyelesaian dikirim: ${t.resolutionSummary}`
        : `Resolution report submitted: ${t.resolutionSummary}`,
    );
    return { ok: true, summary: t.resolutionSummary };
  }

  confirmByReporter(id: string, timeStr: string): boolean {
    const t = this.getById(id);
    if (!t) return false;
    if (
      (t.status === 'Resolved' || t.status === 'Escalated') &&
      t.resolutionReportSubmitted
    ) {
      t.reporterConfirmed = true;
      this.addHistory(
        t.id,
        timeStr,
        i18n.lang === 'id'
          ? `Pelapor (${t.reporterName}) mengonfirmasi hasil penanganan sudah baik.`
          : `Reporter (${t.reporterName}) confirmed the resolution.`,
      );
      return true;
    }
    return false;
  }

  closeTicket(
    id: string,
    currentMinute: number,
    timeStr: string,
  ): { ok: boolean; message: string; repReward: number; escalatedSafely: boolean; onTime: boolean } {
    const t = this.getById(id);
    if (!t) {
      return {
        ok: false,
        message: i18n.lang === 'id' ? 'Tiket tidak ditemukan.' : 'Ticket not found.',
        repReward: 0,
        escalatedSafely: false,
        onTime: false,
      };
    }
    if (t.status === 'Closed') {
      return {
        ok: false,
        message: i18n.lang === 'id' ? 'Tiket sudah ditutup.' : 'Already closed.',
        repReward: 0,
        escalatedSafely: false,
        onTime: false,
      };
    }

    if (t.requiresEscalation) {
      if (t.status !== 'Escalated') {
        return {
          ok: false,
          message:
            i18n.lang === 'id'
              ? 'Gangguan AC ini harus diinspeksi dan dieskalasi aman ke Facility sebelum ditutup.'
              : 'This AC fault must be inspected and safely escalated to Facility before closing.',
          repReward: 0,
          escalatedSafely: false,
          onTime: false,
        };
      }
    } else if (t.status !== 'Resolved') {
      return {
        ok: false,
        message:
          i18n.lang === 'id'
            ? 'Perangkat belum lolos uji perbaikan. Selesaikan diagnosa & pengujian dulu.'
            : 'Device issue is not yet verified fixed. Complete troubleshooting & testing first.',
        repReward: 0,
        escalatedSafely: false,
        onTime: false,
      };
    }

    if (!t.resolutionReportSubmitted) {
      return {
        ok: false,
        message:
          i18n.lang === 'id'
            ? 'Kirim Laporan Penyelesaian (root cause) terlebih dahulu sebelum menutup tiket.'
            : 'Submit the Resolution Report (root cause) before closing the ticket.',
        repReward: 0,
        escalatedSafely: false,
        onTime: false,
      };
    }

    if (!t.reporterConfirmed) {
      return {
        ok: false,
        message:
          i18n.lang === 'id'
            ? `Temui ${t.reporterName} (${i18n.loc(t.department)}) untuk konfirmasi penyelesaian sebelum menutup tiket.`
            : `Talk to ${t.reporterName} (${i18n.loc(t.department)}) to confirm the resolution before closing.`,
        repReward: 0,
        escalatedSafely: false,
        onTime: false,
      };
    }

    const escalatedSafely = Boolean(t.requiresEscalation && t.status === 'Escalated');
    const onTime = currentMinute <= t.deadlineMinute;
    t.status = 'Closed';
    this.addHistory(
      t.id,
      timeStr,
      i18n.lang === 'id'
        ? `Tiket ditutup (${onTime ? 'Tepat SLA' : 'Melewati SLA'}).`
        : `Ticket closed (${onTime ? 'Within SLA' : 'SLA Breached'}).`,
    );

    const diffBonus = t.difficulty === 'Advanced' ? 6 : t.difficulty === 'Intermediate' ? 3 : 0;
    const baseReward = (t.priority === 'Urgent' ? 30 : t.priority === 'High' ? 24 : 18) + diffBonus;
    const slaBonus = onTime ? 4 : -4;
    const penalty = Math.min(12, Math.round(t.mistakesOnTicket * 3 * t.mistakeImpact));
    const repReward = Math.max(8, baseReward + slaBonus - penalty);

    return {
      ok: true,
      message:
        i18n.lang === 'id'
          ? `Tiket ${t.id} ditutup! +${repReward} Reputasi${onTime ? ' (Bonus Tepat SLA)' : ''}.`
          : `Ticket ${t.id} closed! +${repReward} Reputation${onTime ? ' (On-Time SLA Bonus)' : ''}.`,
      repReward,
      escalatedSafely,
      onTime,
    };
  }

  allClosed(): boolean {
    return (
      this.tickets.length >= this.maxShiftTickets &&
      this.tickets.every((t) => t.status === 'Closed')
    );
  }

  get totalShiftTickets(): number {
    return this.maxShiftTickets;
  }
}
