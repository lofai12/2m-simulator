# 2M Simulator: Makasih Mas

### Realistic 3D IT Support Career Simulation

[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![WebGL](https://img.shields.io/badge/WebGL-990000?style=flat-square&logo=webgl&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API)
[![Platform](https://img.shields.io/badge/Platform-Web-blue?style=flat-square)](https://github.com/lofai12/2m-simulator)
[![License](https://img.shields.io/badge/License-See_LICENSES.txt-lightgrey?style=flat-square)](LICENSES.txt)

**2M Simulator** is a 3D IT Support career simulation that places players inside a realistic Indonesian corporate office environment.

Players take on the role of an IT Support employee, handling technical incidents, diagnosing hardware failures, maintaining office infrastructure, assisting employees, and progressing through a structured IT career system.

Built with Three.js, TypeScript, and WebGL, the simulation combines interactive environments, multi-stage troubleshooting procedures, workplace interactions, and career progression into a single browser-based experience.

> **Diagnose the problem. Follow the procedure. Restore the operation. Earn your position.**

---

## Table of Contents

- [Project Overview](#project-overview)
- [Core Features](#core-features)
- [Office Environment](#office-environment)
- [Technical Simulation Systems](#technical-simulation-systems)
- [Workplace Interaction](#workplace-interaction)
- [Career Progression](#career-progression)
- [Gameplay Controls](#gameplay-controls)
- [Gameplay Workflow](#gameplay-workflow)
- [Technology Stack](#technology-stack)
- [Build and Run](#build-and-run)
- [Documentation and Development Notes](#documentation-and-development-notes)
- [Credits](#credits)

---

## Project Overview

2M Simulator is designed around the daily responsibilities of an IT Support professional in a corporate workplace.

Rather than presenting isolated technical exercises, the game integrates troubleshooting into a functioning office environment.

Players must respond to employee reports, inspect equipment, identify technical problems, perform appropriate procedures, and complete service requests.

The simulation emphasizes three interconnected aspects of IT operations:

| Area | Description |
|---|---|
| Technical Operations | Hardware diagnostics, networking, peripherals, and infrastructure maintenance. |
| Service Management | Incident handling, ticket workflows, prioritization, and resolution documentation. |
| Career Development | Performance evaluation, professional reputation, salary progression, and workplace responsibility. |

The objective is to simulate the operational experience of working in an IT department, where technical ability, procedural discipline, and communication all matter.

## Core Features

### 1. Interactive 3D Corporate Environment

A modern Indonesian corporate office consisting of 10 interconnected functional areas.

### 2. ServiceDesk Pro

A structured ticketing system featuring stable incident identifiers, incident chronology, priority classification, confirmation workflows, and ticket closure.

### 3. Multi-Device Troubleshooting

Six dedicated technical simulation environments, each with distinct interfaces, diagnostic procedures, and operational challenges.

### 4. Workplace NPC Interaction

Interact with employees and supervisors to receive reports, obtain context, and participate in workplace activities.

### 5. Career Progression System

A seven-tier career ladder that tracks professional advancement, reputation, salary, mistakes, and safety performance.

### 6. Persistent Progression

Career progression is automatically saved to preserve player advancement between sessions.

---

## Office Environment

The simulation features 10 distinct office areas, each representing a different part of the corporate workplace.

| Location | Primary Function |
|---|---|
| IT Support Hub | Main technical operations and ticket management. |
| Finance | Finance department workplace. |
| HRD | Human Resources department. |
| Server Room | Network infrastructure and server operations. |
| Main Corridor | Central office navigation area. |
| Marketing | Marketing department workplace. |
| Shared Printer Area | Shared printing infrastructure. |
| Meeting Room | Meeting facilities and environmental equipment. |
| Supervisor Office | Management and supervision. |
| Pantry | Employee common area. |

### IT Support Hub

The main operational center for IT personnel.

It includes:

- Ticketing workstation.
- RJ45 crimping workbench.
- Mini server rack.
- Electronic waste disposal bin.
- Operational status board.

The IT Support Hub serves as the primary location for technical work and service management.

---

## Technical Simulation Systems

Each technical environment provides a different troubleshooting scenario.

### 1. PC Workstation Diagnostics

Simulates hardware-level inspection and computer startup troubleshooting.

**Diagnostic procedures:**

- Power strip breaker inspection.
- IEC power cable connection.
- PSU switch verification.
- RAM and SSD inspection.
- BIOS POST diagnostics.
- Operating system boot verification.
- Network Interface Card diagnostics.

**Objective:** Identify and resolve workstation startup and connectivity problems through systematic inspection.

### 2. Monitor Display Diagnostics

Simulates common display connection and input-source problems.

**Diagnostic procedures:**

- Standby LED inspection.
- HDMI cable reseating.
- OSD input source selection.
- 1080p at 60Hz signal verification.

**Objective:** Restore a stable display signal and confirm the correct input configuration.

### 3. Shared Printer Maintenance

Simulates office multifunction printer maintenance and print service recovery.

**Device:** MFP-01

**Diagnostic procedures:**

- Safe printer shutdown.
- Service hatch inspection.
- Tray 1 paper jam removal.
- Print spooler queue flushing.
- Test page verification.

**Objective:** Restore printer availability and verify successful print operations.

### 4. Meeting Room Split AC

Simulates an environmental equipment support request.

**Diagnostic procedures:**

- Remote control inspection.
- Airflow verification.
- Filter inspection.
- Error E4 identification.
- Escalation to Facility HVAC.

**Safety requirements:**

The simulation enforces safe escalation procedures. Opening live high-voltage or refrigerant system panels is treated as a safety violation and can result in penalties.

**Objective:** Identify the issue, perform permitted preliminary checks, and escalate work requiring specialized personnel.

### 5. Server Room LAN Infrastructure

Simulates basic enterprise network infrastructure troubleshooting.

**Diagnostic procedures:**

- Patch panel cable tracing.
- Switch port identification.
- Port 14 assignment.
- VLAN 20 configuration.
- Interface activation using `no shutdown`.

**Objective:** Restore network connectivity by identifying the correct physical and logical network configuration.

### 6. RJ45 Crimping and LAN Testing

A structured cable assembly simulation using an RJ45 connector and LAN testing equipment.

**Technical standard:** T568B

**Simulation includes:**

- Eight individual conductor positions.
- Correct wire color identification.
- Wire ordering verification.
- Connector assembly.
- Eight-pin LAN tester validation.

**Objective:** Produce a correctly ordered Cat6 Ethernet cable and verify its pin configuration.

---

## ServiceDesk Pro Ticketing System

ServiceDesk Pro represents the incident management workflow used by the IT Support department.

### Ticket Management

The system includes:

- Stable ticket identifiers: `IT-001` through `IT-005`.
- Incident chronology.
- Priority badges.
- Incident reporting.
- `ACC` workflow.
- Reporter confirmation.
- Ticket resolution and closure.

### Standard Incident Workflow

1. **Incident Reporting**  
   An employee reports a technical problem.

2. **Ticket Identification**  
   The incident is identified through its assigned ticket ID.

3. **Priority Assessment**  
   The ticket is evaluated according to its operational priority.

4. **Investigation**  
   IT Support examines the reported issue and gathers relevant information.

5. **Troubleshooting**  
   Appropriate diagnostic and corrective procedures are performed.

6. **Reporter Confirmation**  
   The reporting employee confirms the service condition.

7. **Ticket Closure**  
   The incident is completed and its workflow is closed.

The ticketing system connects technical troubleshooting with workplace service management.

---

## Workplace Interaction

The office environment contains interactive NPCs representing different workplace roles.

| Character | Department / Role |
|---|---|
| Mas Arif | Senior IT |
| Bu Rina | Finance |
| Pak Dodi | HRD |
| Pak Budi | Marketing |
| Mbak Sari | Marketing |
| Maya | Supervisor |

These characters provide the human context behind workplace incidents and technical support activities.

Players interact with employees and supervisors as part of the office simulation.

---

## Career Progression

The career system tracks the player's professional development through seven career tiers.

**Career progression:**

`IT Support Intern` → `IT Support Supervisor`

Progression incorporates several performance indicators:

- Professional reputation.
- Salary progression.
- Mistake tracking.
- Safety performance.
- Career advancement.

The system is designed to connect workplace performance with professional progression rather than treating technical tasks as isolated achievements.

---

## Gameplay Controls

### Desktop

| Input | Action |
|---|---|
| W / A / S / D | Character movement |
| Arrow Keys | Character movement |
| Shift | Sprint |
| Mouse | Camera control |
| Left Click | Lock pointer to the game canvas |
| E | Contextual interaction |
| Tab | Open Career Dashboard |
| ESC | Close active UI panel |

### Mobile

| Control | Action |
|---|---|
| Virtual Joystick | Character movement |
| Touch-drag | Camera control |
| INTERACT Button | Contextual interaction |

The mobile interface provides touch-based movement, camera navigation, and interaction controls.

---

## Gameplay Workflow

The intended gameplay experience follows a practical workplace cycle:

```text
ENTER THE OFFICE
       |
       v
RECEIVE AN INCIDENT
       |
       v
IDENTIFY THE TICKET
       |
       v
INVESTIGATE THE DEVICE
       |
       v
PERFORM DIAGNOSTICS
       |
       v
APPLY A CORRECTIVE ACTION
       |
       v
VERIFY THE RESULT
       |
       v
CONFIRM WITH REPORTER
       |
       v
CLOSE THE TICKET
       |
       v
UPDATE CAREER PROGRESSION
```

The simulation combines technical execution, service procedures, and professional accountability into one continuous gameplay loop.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| TypeScript | Application logic and structured development. |
| Three.js | 3D rendering and interactive environments. |
| WebGL | Hardware-accelerated graphics rendering. |
| HTML5 | Browser application structure. |
| CSS | Interface styling and presentation. |
| JavaScript | Browser execution environment. |

### Project Architecture

The project separates its application logic, interface components, visual assets, and generated build output.

| Directory / File | Responsibility |
|---|---|
| `src/` | TypeScript application source code. |
| `src/desktop/` | Desktop-related simulation components. |
| `src/ui/` | User interface components. |
| `assets/` | Models, textures, audio, and other resources. |
| `scripts/` | Development and build-related scripts. |
| `dist/` | Generated application bundle. |
| `index.html` | Main browser entry point. |
| `styles.css` | Application styling. |
| `package.json` | Project metadata and available scripts. |

---

## Build and Run

### Requirements

- Node.js.
- npm.
- A modern web browser with WebGL support.

### 1. Clone the Repository

```bash
git clone https://github.com/lofai12/2m-simulator.git
cd 2m-simulator
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Start the Development Server

```bash
npm run dev
```

### 4. Build the Application

```bash
npm run build
```

The production build is generated through the project's configured build script.

**Note:** The project currently references external CDN resources for some runtime dependencies. An internet connection may therefore be required when running the application, even when the project files are available locally.

---

## Documentation and Development Notes

### Development Philosophy

2M Simulator is developed around the idea that technical support work should be represented as an operational process rather than a collection of disconnected technical quizzes.

The project emphasizes:

- Realistic workplace environments.
- Multi-stage troubleshooting procedures.
- Contextual device interaction.
- Structured incident management.
- Workplace safety and escalation.
- Career progression and performance tracking.

### Scope and Accuracy

The simulation is an interactive representation of IT Support activities. Its procedures are designed for gameplay and should not replace official equipment service manuals, manufacturer documentation, or workplace safety standards.

### Future Development

Potential development areas include:

- Expanded incident scenarios.
- Additional hardware and infrastructure interactions.
- More complex workplace operations.
- Expanded career responsibilities.
- Improved offline accessibility.
- Additional environmental and interaction details.

These are development directions, not claims of currently implemented functionality.

---

## Credits

**Creator / Developer:** Rafi

**Responsibilities:**
- Game concept and direction.
- Simulation design.
- Environment and interaction design.
- Application development.
- Technical systems and gameplay implementation.

**Project Name:** 2M Simulator: Makasih Mas

**Primary Technologies:** Three.js, TypeScript, and WebGL.

---

<p align="center">

**2M SIMULATOR**

*MAKASIH MAS.*

A simulation of the work behind keeping an office running.

Developed by **lofi-rafi**.

</p>
