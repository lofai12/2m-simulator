# 2M Simulator: Makasih Mas

A realistic 3D IT Support Career Simulator built with **Three.js**, **TypeScript**, and **WebGL**.

## Features
- **10-Room Modern Indonesian Corporate Office**: IT Support Hub (with ticketing workstation, crimping workbench, mini rack, e-waste bin, and status board), Finance, HRD, Server Room, Main Corridor, Marketing, Shared Printer Area, Meeting Room, Supervisor Office, and Pantry.
- **ServiceDesk Pro Ticketing System**: Stable ticket IDs (`IT-001` – `IT-005`), incident chronologies, priority badges, `ACC` workflow, reporter confirmation, and ticket closure.
- **6 Distinct Multi-Device Troubleshooting UIs**:
  - **PC Workstation**: Power strip breaker, IEC cable, PSU switch, RAM/SSD, BIOS POST, OS boot, and NIC diagnostics.
  - **Monitor Display**: Standby LED, HDMI reseating, OSD input source switching, and 1080p@60Hz signal lock.
  - **Shared Printer (MFP-01)**: Safe power-off, service hatch, Tray 1 paper jam removal, print spooler queue flush, and test page.
  - **Meeting Room Split AC**: Remote/airflow/filter inspection, Error `E4` decoding, and mandatory safe escalation to Facility HVAC (with safety violation penalties for opening live high-voltage/refrigerant panels).
  - **Server Room LAN Infrastructure**: Patch panel cable tracing, Port 14 VLAN 20 assignment, and `no shutdown` activation.
  - **RJ45 Crimping Tool & 8-Pin LAN Tester**: Full 8-step Cat6 T568B wire ordering simulator.
- **Interactive Office NPCs**: Mas Arif (Senior IT), Bu Rina (Finance), Pak Dodi (HRD), Pak Budi (Marketing), Mbak Sari (Marketing), and Maya (Supervisor).
- **7-Tier IT Career Ladder**: Progress from *IT Support Intern* to *IT Supervisor* with reputation, salary, mistake/safety tracking, and auto-saved progression.

## Controls
- **WASD / Arrow Keys**: Move
- **Shift**: Sprint
- **Mouse**: Look around (click canvas to lock pointer)
- **E**: Contextual Interact (devices & NPCs)
- **Tab**: Career Dashboard
- **ESC**: Close active UI panel
- **Mobile**: Virtual joystick (left), touch-drag camera (right), and contextual `INTERACT` button.

## Build & Run
```bash
npm run build
```


## Credits
- **Creator / Game concept, design, and development:** Rafi
- **Game title:** 2M Simulator: Makasih Mas
