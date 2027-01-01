export interface OverheatDisasterState {
  active: boolean;
  triggeredCount: number;
  timeRemainingSec: number;
  maxDurationSec: number;
  rackTempC: number;
  ventsCleared: boolean;
  fansRestarted: boolean;
  airflowBalanced: boolean;
  resolvedInTime: boolean;
  alarmCooldown: number;
  nextAutoTriggerSec: number;
}

export class ServerDisasterSystem {
  public state: OverheatDisasterState;

  constructor() {
    this.state = this.createInitialState();
  }

  private createInitialState(): OverheatDisasterState {
    return {
      active: false,
      triggeredCount: 0,
      timeRemainingSec: 0,
      maxDurationSec: 115,
      rackTempC: 21,
      ventsCleared: false,
      fansRestarted: false,
      airflowBalanced: false,
      resolvedInTime: false,
      alarmCooldown: 0,
      // Auto-triggers naturally once during a relaxed workday (~210-300s of gameplay)
      nextAutoTriggerSec: 210 + Math.floor(Math.random() * 90),
    };
  }

  private autoEnabled = true;

  reset(autoEnabled = true, earliestSec = 210): void {
    this.autoEnabled = autoEnabled;
    this.state = this.createInitialState();
    this.state.nextAutoTriggerSec = earliestSec + Math.floor(Math.random() * 90);
  }

  trigger(): boolean {
    if (this.state.active) return false;
    this.state.active = true;
    this.state.triggeredCount += 1;
    this.state.maxDurationSec = 115;
    this.state.timeRemainingSec = 115;
    this.state.rackTempC = 44;
    this.state.ventsCleared = false;
    this.state.fansRestarted = false;
    this.state.airflowBalanced = false;
    this.state.resolvedInTime = false;
    this.state.alarmCooldown = 0;
    return true;
  }

  /**
   * Advances disaster timer and returns events for the game loop.
   */
  update(
    dt: number,
    playingElapsedSec: number,
    isLunchBreak = false,
  ): {
    justTriggered: boolean;
    playAlarm: boolean;
    justExpired: boolean;
  } {
    let justTriggered = false;
    let playAlarm = false;
    let justExpired = false;

    if (!this.state.active) {
      if (
        this.autoEnabled &&
        !isLunchBreak &&
        this.state.triggeredCount === 0 &&
        playingElapsedSec >= this.state.nextAutoTriggerSec
      ) {
        this.trigger();
        justTriggered = true;
        playAlarm = true;
        this.state.alarmCooldown = 2.4;
      }
      return { justTriggered, playAlarm, justExpired };
    }

    this.state.timeRemainingSec = Math.max(0, this.state.timeRemainingSec - dt);
    const progress = 1 - this.state.timeRemainingSec / this.state.maxDurationSec;

    // Temperature climbs toward 86°C as countdown runs down (mitigated slightly as steps are fixed)
    const coolingReduction =
      (this.state.ventsCleared ? 9 : 0) +
      (this.state.fansRestarted ? 12 : 0) +
      (this.state.airflowBalanced ? 8 : 0);
    this.state.rackTempC = Math.round(Math.max(24, 44 + progress * 42 - coolingReduction));

    this.state.alarmCooldown -= dt;
    if (this.state.alarmCooldown <= 0) {
      playAlarm = true;
      this.state.alarmCooldown = this.state.timeRemainingSec < 25 ? 1.45 : 2.35;
    }

    if (this.state.timeRemainingSec <= 0) {
      this.state.active = false;
      this.state.resolvedInTime = false;
      this.state.rackTempC = 23;
      justExpired = true;
    }

    return { justTriggered, playAlarm, justExpired };
  }

  resolve(): { ok: boolean; bonusRep: number; secondsLeft: number } {
    if (!this.state.active) return { ok: false, bonusRep: 0, secondsLeft: 0 };
    if (!this.state.ventsCleared || !this.state.fansRestarted || !this.state.airflowBalanced) {
      return { ok: false, bonusRep: 0, secondsLeft: Math.ceil(this.state.timeRemainingSec) };
    }
    const secondsLeft = Math.ceil(this.state.timeRemainingSec);
    this.state.active = false;
    this.state.resolvedInTime = true;
    this.state.rackTempC = 20;
    const bonusRep = secondsLeft >= 45 ? 22 : 16;
    return { ok: true, bonusRep, secondsLeft };
  }

  formatCountdown(): string {
    const s = Math.max(0, Math.ceil(this.state.timeRemainingSec));
    const mm = Math.floor(s / 60);
    const ss = s % 60;
    return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  }
}
