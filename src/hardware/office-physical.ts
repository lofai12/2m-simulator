import { i18n } from '../i18n';
import type { DeviceManager } from '../devices';
import { L4 } from './hw-sim';

export interface WorkstationPhysicalState {
  deviceId: string;
  ownerNpcId: string;
  powerCordPlugged: boolean;
  psuSwitchOn: boolean;
  lanCablePlugged: boolean;
  displayCablePlugged: boolean;
  monitorPowerOn: boolean;
  monitorInput: 'HDMI-1' | 'DP-1' | 'VGA';
  expectedMonitorInput: 'HDMI-1' | 'DP-1' | 'VGA';
  keyboardPlugged: boolean;
  mousePlugged: boolean;
  headsetPlugged: boolean;
  casePanelOpen: boolean;
  ramSeated: boolean;
  fanClean: boolean;
  lastInspectedAt: string | null;
}

export interface OfficeFacilityState {
  coffeeBeansPct: number;
  coffeeWaterPct: number;
  dispenserGallonPct: number;
  copier02PaperPct: number;
  copier02TonerPct: number;
  copier02Jammed: boolean;
  itCabinetOpen: boolean;
  financeCabinetChecked: boolean;
  hrdArchiveChecked: boolean;
  trashEmptiedCount: number;
}

const WORKSTATION_OWNERS: Record<string, string> = {
  finance_pc_01: 'pak_hendra',
  finance_pc_02: 'bu_rina',
  finance_pc_03: 'mbak_dewi',
  hrd_pc_01: 'bu_linda',
  hrd_pc_02: 'mas_fajar',
  marketing_pc_01: 'mbak_nadia',
  marketing_pc_03: 'mas_rizky',
  marketing_pc_04: 'pak_budi',
};

/**
 * Persistent physical hardware & cable state for EVERY department workstation
 * and interactive office facility across the 3D office.
 *
 * Changes here are real and persistent: unplugging a LAN cable or power cord
 * drops the endpoint offline in NusaOS NetOps / Remote Support and frustrates
 * the assigned NPC until restored.
 */
export class OfficePhysicalSystem {
  public workstations = new Map<string, WorkstationPhysicalState>();
  public facilities: OfficeFacilityState = this.createDefaultFacilities();

  constructor() {
    this.reset();
  }

  private createDefaultFacilities(): OfficeFacilityState {
    return {
      coffeeBeansPct: 75,
      coffeeWaterPct: 80,
      dispenserGallonPct: 70,
      copier02PaperPct: 85,
      copier02TonerPct: 74,
      copier02Jammed: false,
      itCabinetOpen: false,
      financeCabinetChecked: false,
      hrdArchiveChecked: false,
      trashEmptiedCount: 0,
    };
  }

  reset(): void {
    this.workstations.clear();
    for (const [deviceId, ownerNpcId] of Object.entries(WORKSTATION_OWNERS)) {
      this.workstations.set(deviceId, {
        deviceId,
        ownerNpcId,
        powerCordPlugged: true,
        psuSwitchOn: true,
        lanCablePlugged: true,
        displayCablePlugged: true,
        monitorPowerOn: true,
        monitorInput: 'HDMI-1',
        expectedMonitorInput: 'HDMI-1',
        keyboardPlugged: true,
        mousePlugged: true,
        headsetPlugged: true,
        casePanelOpen: false,
        ramSeated: true,
        fanClean: true,
        lastInspectedAt: null,
      });
    }
    this.facilities = this.createDefaultFacilities();
  }

  /**
   * Transitions physical workstations & office facilities into the next workday
   * without a jarring sterile reset:
   * - Returns any unresolved physical workstation faults from the ending shift so
   *   they can be logged into world memory / carry-over comms.
   * - Restores cables/power overnight (night cleaning/facility crew) while carrying
   *   over realistic partial consumable usage (coffee beans, water gallon, paper).
   */
  prepareNextWorkday(devices?: DeviceManager): { unresolvedDeviceIds: string[] } {
    const unresolvedDeviceIds: string[] = [];
    for (const ws of this.workstations.values()) {
      if (this.getActiveFaults(ws.deviceId, devices).length > 0) {
        unresolvedDeviceIds.push(ws.deviceId);
      }
      ws.powerCordPlugged = true;
      ws.psuSwitchOn = true;
      ws.lanCablePlugged = true;
      ws.displayCablePlugged = true;
      ws.monitorPowerOn = true;
      ws.monitorInput = ws.expectedMonitorInput;
      ws.keyboardPlugged = true;
      ws.mousePlugged = true;
      ws.casePanelOpen = false;
      ws.ramSeated = true;
      ws.fanClean = true;
    }
    // Realistic overnight partial restocking instead of identical magic defaults
    this.facilities.coffeeBeansPct = Math.min(95, Math.max(45, this.facilities.coffeeBeansPct + 30));
    this.facilities.coffeeWaterPct = Math.min(95, Math.max(50, this.facilities.coffeeWaterPct + 35));
    this.facilities.dispenserGallonPct =
      this.facilities.dispenserGallonPct < 30 ? 90 : Math.max(35, this.facilities.dispenserGallonPct - 10);
    this.facilities.copier02PaperPct =
      this.facilities.copier02PaperPct < 35 ? 90 : Math.max(40, this.facilities.copier02PaperPct - 5);
    this.facilities.copier02TonerPct = Math.max(25, this.facilities.copier02TonerPct - 3);
    return { unresolvedDeviceIds };
  }

  getWorkstation(deviceId: string): WorkstationPhysicalState | undefined {
    return this.workstations.get(deviceId);
  }

  /**
   * True if this PC has physical AC power + PSU ON + RAM seated.
   */
  isPcPowered(deviceId: string, devices?: DeviceManager): boolean {
    const ws = this.workstations.get(deviceId);
    if (!ws) return true;
    if (!ws.powerCordPlugged || !ws.psuSwitchOn || !ws.ramSeated) return false;
    if (deviceId === 'finance_pc_02' && devices) {
      const dev = devices.get('finance_pc_02');
      if (dev && (dev.data.outletTripped || dev.data.cableLoose || !dev.data.psuSwitchOn || dev.data.atx24Loose)) {
        return false;
      }
    }
    return true;
  }

  /**
   * True if this PC has physical network link (powered + LAN cable seated).
   */
  isPcNetworkUp(deviceId: string, devices?: DeviceManager): boolean {
    const ws = this.workstations.get(deviceId);
    if (!ws) return true;
    if (!this.isPcPowered(deviceId, devices)) return false;
    if (!ws.lanCablePlugged) return false;
    if (deviceId === 'marketing_pc_04' && devices) {
      const dev = devices.get('marketing_pc_04');
      if (dev && dev.data.isLanIssue && !dev.fixed && !dev.data.linkUp) {
        return false;
      }
    }
    return true;
  }

  /**
   * True if display output is working (PC powered + monitor on + display cable + matching input).
   */
  isDisplayWorking(deviceId: string, devices?: DeviceManager): boolean {
    const ws = this.workstations.get(deviceId);
    if (!ws) return true;
    return (
      this.isPcPowered(deviceId, devices) &&
      ws.displayCablePlugged &&
      ws.monitorPowerOn &&
      ws.monitorInput === ws.expectedMonitorInput
    );
  }

  /**
   * Returns a human-readable list of active physical faults on a workstation.
   */
  getActiveFaults(deviceId: string, devices?: DeviceManager): string[] {
    const ws = this.workstations.get(deviceId);
    if (!ws) return [];
    const faults: string[] = [];
    if (!ws.powerCordPlugged) faults.push(L4('Kabel Power AC terlepas', 'AC Power cord unplugged', '電源ケーブル抜け', '电源线未插'));
    if (!ws.psuSwitchOn) faults.push(L4('Sakelar PSU OFF', 'PSU switch OFF', 'PSUスイッチOFF', 'PSU开关关闭'));
    if (!ws.lanCablePlugged) faults.push(L4('Kabel LAN RJ45 tercabut', 'LAN RJ45 cable unplugged', 'LANケーブル抜け', '网线未插'));
    if (!ws.displayCablePlugged) faults.push(L4('Kabel HDMI/Display terlepas', 'Display cable unplugged', '映像ケーブル抜け', '显示线未插'));
    if (!ws.monitorPowerOn) faults.push(L4('Monitor dalam keadaan mati', 'Monitor powered OFF', 'モニター電源OFF', '显示器未开机'));
    if (ws.monitorInput !== ws.expectedMonitorInput) {
      faults.push(L4(`Input monitor salah (${ws.monitorInput})`, `Wrong monitor input (${ws.monitorInput})`, `入力切替ミス (${ws.monitorInput})`, `显示器信号源错误 (${ws.monitorInput})`));
    }
    if (!ws.keyboardPlugged) faults.push(L4('Keyboard USB terlepas', 'USB Keyboard unplugged', 'キーボード抜け', '键盘未连接'));
    if (!ws.mousePlugged) faults.push(L4('Mouse USB terlepas', 'USB Mouse unplugged', 'マウス抜け', '鼠标未连接'));
    if (!ws.ramSeated) faults.push(L4('Modul RAM tidak terpasang rapat', 'RAM module unseated', 'RAM未装着', '内存条松动'));
    if (!ws.fanClean) faults.push(L4('Kipas CPU berdebu (overheat)', 'CPU fan dusty (overheating)', 'CPUファン目詰まり', 'CPU风扇积灰过热'));
    if (deviceId === 'finance_pc_02' && devices) {
      const dev = devices.get('finance_pc_02');
      if (dev && dev.data.outletTripped) faults.push(L4('Stopkontak meja trip', 'Desk outlet tripped', 'コンセント落ち', '插座跳闸'));
    }
    return faults;
  }

  /**
   * Returns the set of NPC IDs whose workstation currently has a physical disruption
   * (power off, LAN unplugged, display dead, or keyboard/mouse missing).
   */
  getDisruptedNpcIds(devices?: DeviceManager): Set<string> {
    const out = new Set<string>();
    for (const ws of this.workstations.values()) {
      if (
        !this.isPcPowered(ws.deviceId, devices) ||
        !this.isPcNetworkUp(ws.deviceId, devices) ||
        !this.isDisplayWorking(ws.deviceId, devices) ||
        !ws.keyboardPlugged ||
        !ws.mousePlugged
      ) {
        out.add(ws.ownerNpcId);
      }
    }
    return out;
  }

  /**
   * Injects a real physical fault onto a workstation (e.g. for cascading incidents or tests).
   */
  injectFault(
    deviceId: string,
    fault: 'lan_unplugged' | 'power_unplugged' | 'display_loose' | 'ram_unseated' | 'fan_dusty' | 'monitor_input',
  ): boolean {
    const ws = this.workstations.get(deviceId);
    if (!ws) return false;
    switch (fault) {
      case 'lan_unplugged':
        ws.lanCablePlugged = false;
        break;
      case 'power_unplugged':
        ws.powerCordPlugged = false;
        break;
      case 'display_loose':
        ws.displayCablePlugged = false;
        break;
      case 'ram_unseated':
        ws.ramSeated = false;
        break;
      case 'fan_dusty':
        ws.fanClean = false;
        break;
      case 'monitor_input':
        ws.monitorInput = 'VGA';
        break;
    }
    return true;
  }

  /**
   * Renders an interactive Physical Hardware, Cable & Peripheral Inspection panel
   * embeddable inside any department workstation modal.
   */
  renderWorkstationPhysicalSectionHtml(deviceId: string, devices?: DeviceManager): string {
    const ws = this.workstations.get(deviceId);
    if (!ws) return '';
    const powered = this.isPcPowered(deviceId, devices);
    const netUp = this.isPcNetworkUp(deviceId, devices);
    const dispOk = this.isDisplayWorking(deviceId, devices);
    const faults = this.getActiveFaults(deviceId, devices);

    return `
      <div class="phys-inspect-box">
        <div class="phys-inspect-head">
          <div>
            <div class="hud-label">${L4('PEMERIKSAAN FISIK, KABEL & PERIFERAL MEJA', 'PHYSICAL HARDWARE, CABLES & PERIPHERALS', '物理ハードウェア・ケーブル点検', '物理硬件、线缆与外设检查')}</div>
            <div class="phys-inspect-sub">
              ${
                faults.length === 0
                  ? `<span class="phys-pill ok">✓ ${L4('Semua koneksi fisik normal', 'All physical connections normal', '物理接続すべて正常', '所有物理连接正常')}</span>`
                  : `<span class="phys-pill fault">⚠ ${faults.length} ${L4('gangguan fisik aktif', 'active physical fault(s)', '件の物理異常', '项物理异常')}: ${faults[0]}</span>`
              }
            </div>
          </div>
          <div class="phys-status-pills">
            <span class="phys-pill ${powered ? 'ok' : 'fault'}">PWR: ${powered ? 'ON' : 'OFF'}</span>
            <span class="phys-pill ${netUp ? 'ok' : 'fault'}">LAN: ${netUp ? 'LINK' : 'DOWN'}</span>
            <span class="phys-pill ${dispOk ? 'ok' : 'warn'}">DISP: ${dispOk ? ws.monitorInput : 'NO SIG'}</span>
          </div>
        </div>

        <div class="phys-grid">
          <button type="button" class="phys-btn ${ws.powerCordPlugged ? 'ok' : 'fault'}" data-phys-act="toggle_power_cord">
            <span class="phys-btn-k">${L4('Kabel Power AC', 'AC Power Cord', 'AC電源コード', 'AC电源线')}</span>
            <span class="phys-btn-v">${ws.powerCordPlugged ? L4('Terpasang ✓', 'Plugged ✓', '接続済 ✓', '已插好 ✓') : L4('Tercabut ✕', 'Unplugged ✕', '未接続 ✕', '已拔出 ✕')}</span>
          </button>
          <button type="button" class="phys-btn ${ws.psuSwitchOn ? 'ok' : 'fault'}" data-phys-act="toggle_psu">
            <span class="phys-btn-k">${L4('Sakelar PSU', 'PSU Switch', 'PSUスイッチ', 'PSU电源开关')}</span>
            <span class="phys-btn-v">${ws.psuSwitchOn ? 'I (ON)' : 'O (OFF)'}</span>
          </button>
          <button type="button" class="phys-btn ${ws.lanCablePlugged ? 'ok' : 'fault'}" data-phys-act="toggle_lan">
            <span class="phys-btn-k">${L4('Kabel LAN RJ45', 'LAN RJ45 Cable', 'LANケーブル', 'RJ45网线')}</span>
            <span class="phys-btn-v">${ws.lanCablePlugged ? L4('Terpasang ✓', 'Seated ✓', '接続済 ✓', '已插紧 ✓') : L4('Tercabut ✕', 'Unplugged ✕', '未接続 ✕', '已拔出 ✕')}</span>
          </button>
          <button type="button" class="phys-btn ${ws.displayCablePlugged ? 'ok' : 'fault'}" data-phys-act="toggle_display_cable">
            <span class="phys-btn-k">${L4('Kabel Display', 'HDMI/DP Cable', '映像ケーブル', '显示器视频线')}</span>
            <span class="phys-btn-v">${ws.displayCablePlugged ? L4('Terpasang ✓', 'Seated ✓', '接続済 ✓', '已插紧 ✓') : L4('Kendor/Lepas ✕', 'Unplugged ✕', '抜け ✕', '松动/拔出 ✕')}</span>
          </button>
          <button type="button" class="phys-btn ${ws.monitorPowerOn ? 'ok' : 'warn'}" data-phys-act="toggle_monitor_power">
            <span class="phys-btn-k">${L4('Tombol Monitor', 'Monitor Power', 'モニター電源', '显示器电源')}</span>
            <span class="phys-btn-v">${ws.monitorPowerOn ? 'ON ✓' : 'OFF'}</span>
          </button>
          <button type="button" class="phys-btn ${ws.monitorInput === ws.expectedMonitorInput ? 'ok' : 'warn'}" data-phys-act="cycle_monitor_input">
            <span class="phys-btn-k">${L4('Input Monitor', 'Monitor Input', '入力ソース', '显示器信号源')}</span>
            <span class="phys-btn-v">${ws.monitorInput}</span>
          </button>
          <button type="button" class="phys-btn ${ws.keyboardPlugged && ws.mousePlugged ? 'ok' : 'warn'}" data-phys-act="toggle_peripherals">
            <span class="phys-btn-k">${L4('Keyboard & Mouse', 'KB & Mouse USB', 'キーボード/マウス', '键鼠USB外设')}</span>
            <span class="phys-btn-v">${ws.keyboardPlugged && ws.mousePlugged ? L4('Terdeteksi ✓', 'Connected ✓', '接続中 ✓', '已连接 ✓') : L4('Lepas / Cek USB', 'Loose / Check', '未接続', '未连接')}</span>
          </button>
          <button type="button" class="phys-btn ${ws.casePanelOpen ? 'warn' : 'ok'}" data-phys-act="toggle_case">
            <span class="phys-btn-k">${L4('Panel Casing PC', 'PC Side Panel', 'PCサイドパネル', '机箱侧板')}</span>
            <span class="phys-btn-v">${ws.casePanelOpen ? L4('Terbuka', 'Open', '開放中', '已打开') : L4('Tertutup', 'Closed', '閉鎖', '已关闭')}</span>
          </button>
        </div>

        ${
          ws.casePanelOpen
            ? `
          <div class="phys-internal-row">
            <button type="button" class="btn-secondary os-xs-btn" data-phys-act="toggle_ram">
              ${ws.ramSeated ? L4('Lepas Modul RAM (Uji)', 'Unseat RAM Module', 'RAMを取り外す', '拆下内存条') : L4('Pasang & Kunci RAM ✓', 'Reseat & Latch RAM ✓', 'RAMを装着固定 ✓', '重插并锁紧内存 ✓')}
            </button>
            <button type="button" class="btn-secondary os-xs-btn" data-phys-act="clean_fan">
              ${ws.fanClean ? L4('Kipas CPU Bersih ✓', 'CPU Fan Clean ✓', 'CPUファン正常 ✓', 'CPU风扇洁净 ✓') : L4('Bersihkan Debu Kipas CPU', 'Clean Dusty CPU Fan', 'CPUファン清掃', '清理CPU风扇灰尘')}
            </button>
            <button type="button" class="btn-primary os-xs-btn" data-phys-act="open_3d_bench">
              🔧 ${L4('Bawa ke Meja Repair 3D', 'Open 3D Repair Bench', '3D修理ベンチで開く', '移至3D维修台')}
            </button>
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  /**
   * Binds click handlers for the Physical Hardware Inspection section.
   */
  bindWorkstationPhysicalSection(
    container: HTMLElement,
    deviceId: string,
    opts: {
      devices: DeviceManager;
      officeTime: string;
      onAudio: (kind: 'click' | 'snap' | 'error') => void;
      onToast: (msg: string, variant?: 'info' | 'success' | 'warn' | 'error') => void;
      onOpen3DBench?: (deviceId: string) => void;
      onChanged: () => void;
    },
  ): void {
    const ws = this.workstations.get(deviceId);
    if (!ws) return;

    container.querySelectorAll<HTMLElement>('[data-phys-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.physAct;
        ws.lastInspectedAt = opts.officeTime;

        if (act === 'toggle_power_cord') {
          ws.powerCordPlugged = !ws.powerCordPlugged;
          opts.onAudio('snap');
          opts.devices.log(
            deviceId,
            ws.powerCordPlugged
              ? L4('[FISIK] Kabel Power AC terpasang rapat.', '[PHYS] AC Power cord plugged in firmly.')
              : L4('[FISIK] Kabel Power AC dicabut — PC mati & offline!', '[PHYS] AC Power cord unplugged — PC powered down & offline!'),
          );
          if (!ws.powerCordPlugged) {
            opts.onToast(L4('Kabel Power dicabut! PC kini offline di NetOps & Remote Support.', 'Power cord unplugged! PC is now offline in NetOps & Remote Support.'), 'warn');
          }
        } else if (act === 'toggle_psu') {
          ws.psuSwitchOn = !ws.psuSwitchOn;
          opts.onAudio('click');
          opts.devices.log(
            deviceId,
            ws.psuSwitchOn
              ? L4('[FISIK] Sakelar PSU diposisikan ON (I).', '[PHYS] PSU switch set to ON (I).')
              : L4('[FISIK] Sakelar PSU dimatikan (O) — aman untuk servis internal.', '[PHYS] PSU switch turned OFF (O) — safe for internal work.'),
          );
        } else if (act === 'toggle_lan') {
          ws.lanCablePlugged = !ws.lanCablePlugged;
          opts.onAudio('snap');
          opts.devices.log(
            deviceId,
            ws.lanCablePlugged
              ? L4('[FISIK] Kabel LAN RJ45 terpasang kembali (Link 1000Mbps UP).', '[PHYS] LAN RJ45 cable seated (1000Mbps Link UP).')
              : L4('[FISIK] Kabel LAN RJ45 dicabut — koneksi jaringan PC terputus!', '[PHYS] LAN RJ45 cable unplugged — workstation lost network link!'),
          );
          opts.onToast(
            ws.lanCablePlugged
              ? L4('Kabel LAN terpasang — link jaringan kembali aktif.', 'LAN cable plugged — network link restored.')
              : L4('Kabel LAN dicabut! User kehilangan koneksi & PC offline di NetOps.', 'LAN cable unplugged! User lost connection & PC is offline in NetOps.'),
            ws.lanCablePlugged ? 'success' : 'warn',
          );
        } else if (act === 'toggle_display_cable') {
          ws.displayCablePlugged = !ws.displayCablePlugged;
          opts.onAudio('snap');
          opts.devices.log(
            deviceId,
            ws.displayCablePlugged
              ? L4('[FISIK] Kabel HDMI/Display terpasang rapat.', '[PHYS] Display cable seated firmly.')
              : L4('[FISIK] Kabel Display dicabut — layar monitor No Signal!', '[PHYS] Display cable unplugged — monitor shows No Signal!'),
          );
        } else if (act === 'toggle_monitor_power') {
          ws.monitorPowerOn = !ws.monitorPowerOn;
          opts.onAudio('click');
          opts.devices.log(
            deviceId,
            ws.monitorPowerOn
              ? L4('[FISIK] Monitor dinyalakan.', '[PHYS] Monitor switched ON.')
              : L4('[FISIK] Monitor dimatikan.', '[PHYS] Monitor switched OFF.'),
          );
        } else if (act === 'cycle_monitor_input') {
          const order: Array<'HDMI-1' | 'DP-1' | 'VGA'> = ['HDMI-1', 'DP-1', 'VGA'];
          const idx = order.indexOf(ws.monitorInput);
          ws.monitorInput = order[(idx + 1) % order.length];
          opts.onAudio('click');
          opts.devices.log(deviceId, `[DISP] Input source -> ${ws.monitorInput}`);
        } else if (act === 'toggle_peripherals') {
          const bothOk = ws.keyboardPlugged && ws.mousePlugged;
          ws.keyboardPlugged = !bothOk;
          ws.mousePlugged = !bothOk;
          opts.onAudio('snap');
          opts.devices.log(
            deviceId,
            !bothOk
              ? L4('[FISIK] Keyboard & Mouse USB terpasang ulang dengan benar.', '[PHYS] USB Keyboard & Mouse reseated cleanly.')
              : L4('[FISIK] Periferal USB dicabut untuk pengujian port.', '[PHYS] USB peripherals unplugged for port check.'),
          );
        } else if (act === 'toggle_case') {
          ws.casePanelOpen = !ws.casePanelOpen;
          opts.onAudio('snap');
          opts.devices.log(
            deviceId,
            ws.casePanelOpen
              ? L4('[FISIK] Panel samping casing dibuka untuk inspeksi RAM & pendingin.', '[PHYS] Side panel opened for RAM & cooling inspection.')
              : L4('[FISIK] Panel samping casing ditutup kembali.', '[PHYS] Side panel closed securely.'),
          );
        } else if (act === 'toggle_ram') {
          if (ws.psuSwitchOn && ws.powerCordPlugged) {
            opts.onAudio('error');
            opts.onToast(
              L4('K3: Matikan sakelar PSU atau cabut kabel power dulu sebelum melepas/memasang RAM!', 'Safety: Turn PSU OFF or unplug AC power before touching RAM!'),
              'warn',
            );
            return;
          }
          ws.ramSeated = !ws.ramSeated;
          opts.onAudio('snap');
          opts.devices.log(
            deviceId,
            ws.ramSeated
              ? L4('[FISIK] Modul RAM DDR4 dipasang & dikunci rapat.', '[PHYS] DDR4 RAM module reseated & latched.')
              : L4('[FISIK] Modul RAM dilepas — PC tidak bisa POST sampai dipasang kembali.', '[PHYS] RAM module removed — PC cannot POST until reseated.'),
          );
        } else if (act === 'clean_fan') {
          ws.fanClean = true;
          opts.onAudio('snap');
          opts.devices.log(deviceId, L4('[FISIK] Debu kipas CPU dibersihkan dengan compressed air. Suhu normal.', '[PHYS] CPU fan dust cleared with compressed air. Temps normalized.'));
        } else if (act === 'open_3d_bench') {
          opts.onAudio('click');
          opts.onOpen3DBench?.(deviceId);
          return;
        }

        // Keep i18n reference used cleanly
        void i18n.lang;
        opts.onChanged();
      });
    });
  }
}
