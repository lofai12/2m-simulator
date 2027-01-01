import { OfficeClock } from './clock';
import type { Ticket } from './types';

export type OvertimeCrisisStatus = 'idle' | 'active' | 'completed' | 'expired';

export interface OvertimeCrisisSummary {
  status: OvertimeCrisisStatus;
  resolved: number;
  total: number;
  unresolved: number;
  mistakes: number;
  repEarned: number;
  repPenalized: number;
  overtimeBonusPayIdr: number;
  announcer: 'Maya' | 'Mas Arif';
  deadlineAt: string;
}

export interface OvertimeTicketResolutionResult {
  isCrisisTicket: boolean;
  bonusRep: number;
  payBonusIdr: number;
  composureClean: boolean;
  allCleared: boolean;
  clearBonusRep: number;
  clearPayBonusIdr: number;
  summary: OvertimeCrisisSummary;
}

export class OvertimeCrisisSystem {
  public status: OvertimeCrisisStatus = 'idle';
  /** Office clock minute when crisis naturally triggers (16:35–16:44) */
  public triggerMinute: number = 16 * 60 + 38;
  public startMinute = 0;
  public endMinute = 17 * 60 + 45;
  public announcer: 'Maya' | 'Mas Arif' = 'Maya';
  public ticketIds: string[] = [];
  public resolvedIds: string[] = [];
  public mistakesDuringCrisis = 0;
  public repEarned = 0;
  public repPenalized = 0;
  public overtimeBonusPayIdr = 0;

  constructor() {
    this.reset();
  }

  reset(): void {
    this.status = 'idle';
    // Trigger right before 17:00 closing time: randomized between 16:35 and 16:44
    this.triggerMinute = 16 * 60 + 35 + Math.floor(Math.random() * 10);
    this.startMinute = 0;
    this.endMinute = 17 * 60 + 45;
    this.announcer = Math.random() < 0.65 ? 'Maya' : 'Mas Arif';
    this.ticketIds = [];
    this.resolvedIds = [];
    this.mistakesDuringCrisis = 0;
    this.repEarned = 0;
    this.repPenalized = 0;
    this.overtimeBonusPayIdr = 0;
  }

  get isActive(): boolean {
    return this.status === 'active';
  }

  shouldTrigger(currentMinute: number, officeOpen: boolean): boolean {
    if (this.status !== 'idle' || !officeOpen) return false;
    return currentMinute >= this.triggerMinute;
  }

  computeEndMinute(startMinute: number): number {
    // Extended overtime window (~65 in-game minutes past trigger, e.g., 16:40 -> 17:45)
    return Math.min(18 * 60 + 15, Math.floor(startMinute) + 65);
  }

  activate(startMinute: number, ticketIds: string[], endMinute: number): void {
    this.status = 'active';
    this.startMinute = startMinute;
    this.endMinute = endMinute;
    this.ticketIds = [...ticketIds];
    this.resolvedIds = [];
    this.mistakesDuringCrisis = 0;
    this.repEarned = 0;
    this.repPenalized = 0;
    this.overtimeBonusPayIdr = 0;
  }

  recordMistake(): void {
    if (this.status !== 'active') return;
    this.mistakesDuringCrisis += 1;
  }

  recordTicketResolved(ticket: Ticket): OvertimeTicketResolutionResult {
    if (
      this.status !== 'active' ||
      !ticket.isOvertimeCrisis ||
      !this.ticketIds.includes(ticket.id) ||
      this.resolvedIds.includes(ticket.id)
    ) {
      return {
        isCrisisTicket: false,
        bonusRep: 0,
        payBonusIdr: 0,
        composureClean: false,
        allCleared: false,
        clearBonusRep: 0,
        clearPayBonusIdr: 0,
        summary: this.getSummary(),
      };
    }

    this.resolvedIds.push(ticket.id);
    const composureClean = ticket.mistakesOnTicket === 0;
    const bonusRep = composureClean ? 8 : 6;
    const payBonusIdr = 150000;
    this.repEarned += bonusRep;
    this.overtimeBonusPayIdr += payBonusIdr;

    const allCleared = this.resolvedIds.length >= this.ticketIds.length;
    let clearBonusRep = 0;
    let clearPayBonusIdr = 0;

    if (allCleared) {
      this.status = 'completed';
      clearBonusRep = this.mistakesDuringCrisis === 0 ? 20 : 14;
      clearPayBonusIdr = this.mistakesDuringCrisis === 0 ? 300000 : 200000;
      this.repEarned += clearBonusRep;
      this.overtimeBonusPayIdr += clearPayBonusIdr;
    }

    return {
      isCrisisTicket: true,
      bonusRep,
      payBonusIdr,
      composureClean,
      allCleared,
      clearBonusRep,
      clearPayBonusIdr,
      summary: this.getSummary(),
    };
  }

  update(currentMinute: number): {
    justExpired: boolean;
    penaltyRep: number;
    summary: OvertimeCrisisSummary;
  } {
    if (this.status !== 'active') {
      return { justExpired: false, penaltyRep: 0, summary: this.getSummary() };
    }

    if (currentMinute >= this.endMinute) {
      const unresolved = Math.max(0, this.ticketIds.length - this.resolvedIds.length);
      if (unresolved === 0) {
        this.status = 'completed';
        return { justExpired: false, penaltyRep: 0, summary: this.getSummary() };
      }

      this.status = 'expired';
      const unresolvedPenalty = Math.min(16, unresolved * 4);
      const composurePenalty = Math.min(6, this.mistakesDuringCrisis * 2);
      const penaltyRep = Math.min(20, unresolvedPenalty + composurePenalty);
      this.repPenalized = penaltyRep;

      return {
        justExpired: true,
        penaltyRep,
        summary: this.getSummary(),
      };
    }

    return { justExpired: false, penaltyRep: 0, summary: this.getSummary() };
  }

  getRemainingMinutes(currentMinute: number): number {
    if (this.status !== 'active') return 0;
    return Math.max(0, Math.ceil(this.endMinute - currentMinute));
  }

  formatDeadline(): string {
    return OfficeClock.formatMinutes(this.endMinute);
  }

  static formatIdr(amount: number): string {
    const rounded = Math.max(0, Math.round(amount));
    const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `Rp ${formatted}`;
  }

  getSummary(): OvertimeCrisisSummary {
    const total = this.ticketIds.length;
    const resolved = this.resolvedIds.length;
    return {
      status: this.status,
      resolved,
      total,
      unresolved: Math.max(0, total - resolved),
      mistakes: this.mistakesDuringCrisis,
      repEarned: this.repEarned,
      repPenalized: this.repPenalized,
      overtimeBonusPayIdr: this.overtimeBonusPayIdr,
      announcer: this.announcer,
      deadlineAt: this.formatDeadline(),
    };
  }
}
