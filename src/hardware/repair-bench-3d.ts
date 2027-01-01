import * as THREE from 'three';
import { getOfficeTexturePack } from '../textures';
import { evaluatePcHardware } from './hw-sim';

export type RepairPartId =
  | 'side_panel'
  | 'motherboard'
  | 'ram_a2'
  | 'ram_b2'
  | 'cpu_cooler'
  | 'gpu'
  | 'ssd_m2'
  | 'ssd_sata'
  | 'psu'
  | 'cable_atx24'
  | 'cable_sata'
  | 'front_panel'
  | 'case_fan'
  | 'cable_display'
  | 'monitor';

export type RepairCamPreset = 'interior' | 'monitor' | 'rear' | 'mobo' | 'storage';

interface PartEntry {
  id: RepairPartId;
  group: THREE.Group;
  hitMeshes: THREE.Mesh[];
  highlightMats: THREE.MeshStandardMaterial[];
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
}

/**
 * High-Craft 3D Interactive PC Hardware Repair Rig mounted on the
 * IT Support Room Hardware Repair Bench.
 * Features extreme close-up component detail (Motherboard PCB traces, VRM fins/capacitors,
 * animated DIMM latches, RAM IC chips/gold fingers/notch, M.2 NVMe + 2.5" SATA SSD + 3.5" HDD,
 * animated PSU rocker switch & thumbscrews, dust accumulation, spinning fans, 3D POST LEDs)
 * gated by distance LOD + smooth Orbit/Zoom camera inspection.
 */
export class RepairBench3D {
  public readonly root: THREE.Group;
  public readonly benchOrigin = new THREE.Vector3(-13.85, 0.855, -10.85);
  public active = false;
  public selectedPart: RepairPartId = 'side_panel';
  public hoveredPart: RepairPartId | null = null;
  public camPreset: RepairCamPreset = 'interior';

  private parts = new Map<RepairPartId, PartEntry>();
  private allHitMeshes: THREE.Mesh[] = [];
  private microDetailObjects: THREE.Object3D[] = [];
  private microDetailsVisible = true;
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();

  // Animated sub-meshes
  private cpuFanBlades!: THREE.Group;
  private caseFanBlades!: THREE.Group;
  private gpuFan1!: THREE.Group;
  private gpuFan2!: THREE.Group;
  private cpuDustLayer!: THREE.Mesh;
  private cpuFanCable!: THREE.Mesh;
  private sideThumbscrews: THREE.Mesh[] = [];
  private ramA2Latches: THREE.Mesh[] = [];
  private ramB2Latches: THREE.Mesh[] = [];
  private m2ScrewMesh!: THREE.Mesh;
  private psuRockerMesh!: THREE.Mesh;

  private led5vMat!: THREE.MeshStandardMaterial;
  private ledCpuMat!: THREE.MeshStandardMaterial;
  private ledDramMat!: THREE.MeshStandardMaterial;
  private ledBootMat!: THREE.MeshStandardMaterial;
  private monitorCanvas: HTMLCanvasElement;
  private monitorCtx: CanvasRenderingContext2D;
  private monitorTex: THREE.CanvasTexture;
  private lastMonitorKey = '';

  // Smooth Orbit + Zoom Inspection Camera
  private savedCamPos = new THREE.Vector3();
  private savedCamQuat = new THREE.Quaternion();
  private orbitTarget = new THREE.Vector3();
  private currentLook = new THREE.Vector3();
  private targetYaw = 0;
  private currentYaw = 0;
  private targetPitch = 0.16;
  private currentPitch = 0.16;
  private targetDist = 0.88;
  private currentDist = 0.88;
  private desiredCamPos = new THREE.Vector3();

  // Cached device state for animation
  private lastData: Record<string, unknown> = {};
  private hasGpu = true;

  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'ITRepairBench3DRig';
    this.root.position.copy(this.benchOrigin);

    this.monitorCanvas = document.createElement('canvas');
    this.monitorCanvas.width = 512;
    this.monitorCanvas.height = 320;
    this.monitorCtx = this.monitorCanvas.getContext('2d')!;
    this.monitorTex = new THREE.CanvasTexture(this.monitorCanvas);
    this.monitorTex.colorSpace = THREE.SRGBColorSpace;

    this.buildPcRig();
    this.drawMonitorScreen('off', 'STANDBY — 0V');
  }

  public getTextures(): THREE.Texture[] {
    return [this.monitorTex];
  }

  private makeMat(
    color: number,
    roughness = 0.45,
    metalness = 0.3,
    emissive = 0x000000,
    extra?: Partial<THREE.MeshStandardMaterialParameters>,
  ): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      emissive,
      emissiveIntensity: 0,
      ...extra,
    });
  }

  private registerPart(
    id: RepairPartId,
    group: THREE.Group,
    highlightMats: THREE.MeshStandardMaterial[],
  ): void {
    const hitMeshes: THREE.Mesh[] = [];
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.userData.repairPartId = id;
        hitMeshes.push(m);
        this.allHitMeshes.push(m);
      }
    });
    this.parts.set(id, {
      id,
      group,
      hitMeshes,
      highlightMats,
      basePos: group.position.clone(),
      baseRot: group.rotation.clone(),
    });
    this.root.add(group);
  }

  private buildFanAssembly(radius: number, hubMat: THREE.Material, bladeMat: THREE.Material): THREE.Group {
    const blades = new THREE.Group();
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, 0.012, 10), hubMat);
    hub.rotation.x = Math.PI / 2;
    blades.add(hub);
    const bladeGeo = new THREE.BoxGeometry(radius * 0.72, radius * 0.22, 0.004);
    for (let i = 0; i < 7; i++) {
      const b = new THREE.Mesh(bladeGeo, bladeMat);
      const a = (i / 7) * Math.PI * 2;
      b.position.set(Math.cos(a) * radius * 0.48, Math.sin(a) * radius * 0.48, 0);
      b.rotation.z = a;
      b.rotation.y = 0.35;
      blades.add(b);
    }
    return blades;
  }

  private buildPcRig(): void {
    const pack = getOfficeTexturePack();

    // Realistic PBR Hardware Materials
    const chassisSteel = this.makeMat(0x1e293b, 0.42, 0.72, 0x000000, { map: pack.brushedMetal, bumpMap: pack.metalBump, bumpScale: 0.004 });
    const chassisInner = this.makeMat(0x0f172a, 0.56, 0.52);
    const aluminumMat = this.makeMat(0xdbe4ee, 0.24, 0.88, 0x000000, { map: pack.brushedMetal });
    const copperMat = this.makeMat(0xd97706, 0.28, 0.88);
    const goldPinMat = this.makeMat(0xf59e0b, 0.22, 0.94);
    const blackPlastic = this.makeMat(0x111827, 0.62, 0.12);
    const rubberMat = this.makeMat(0x181c22, 0.88, 0.04, 0x000000, { map: pack.rubberGrip });
    const dustFilterMat = this.makeMat(0x334155, 0.65, 0.35, 0x000000, { map: pack.serverMesh });
    const usbBlueMat = this.makeMat(0x2563eb, 0.35, 0.2);
    const latchWhiteMat = this.makeMat(0xe2e8f0, 0.45, 0.1);
    const pcbGreenMat = this.makeMat(0x0f5132, 0.42, 0.25);

    // PC Tower positioned on left side of ESD bench (-0.24, 0, 0), open side faces +Z toward camera
    const px = -0.24;
    const pz = 0.0;

    // 0. Static Chassis Frame (Rubber Feet, Top Dust Filter, Front I/O Power/USB/Audio, Cable Grommets, Rear I/O Cutout)
    const frame = new THREE.Group();
    frame.position.set(px, 0, pz);
    const bottomPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.016, 0.22), chassisSteel);
    bottomPlate.position.set(0, 0.016, 0);
    const topPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.016, 0.22), chassisSteel);
    topPlate.position.set(0, 0.448, 0);
    // Magnetic Top Mesh Dust Filter
    const topDustFilter = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.004, 0.14), dustFilterMat);
    topDustFilter.position.set(-0.02, 0.458, 0);
    // 4 Rubber Case Feet
    for (const fx of [-0.19, 0.19]) {
      for (const fz of [-0.08, 0.08]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.012, 8), rubberMat);
        foot.position.set(fx, 0.006, fz);
        frame.add(foot);
      }
    }
    const backTray = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.014), chassisInner);
    backTray.position.set(0, 0.232, -0.103);
    const frontBezel = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.44, 0.22), chassisSteel);
    frontBezel.position.set(0.22, 0.232, 0);
    // Front Intake Mesh Grille + Top Front I/O (Power Button, Ring LED, 2x USB 3.0, Audio/Mic)
    const frontMesh = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.30, 0.16), dustFilterMat);
    frontMesh.position.set(0.233, 0.20, 0);
    const frontPwrBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.006, 10), aluminumMat);
    frontPwrBtn.position.set(0.205, 0.458, 0.06);
    const frontUsb1 = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.005, 0.016), usbBlueMat);
    frontUsb1.position.set(0.205, 0.458, 0.02);
    const frontUsb2 = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.005, 0.016), usbBlueMat);
    frontUsb2.position.set(0.205, 0.458, -0.005);
    const frontAudio1 = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.005, 8), this.makeMat(0x22c55e, 0.3, 0.2));
    frontAudio1.position.set(0.205, 0.458, -0.032);
    const frontAudio2 = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.005, 8), this.makeMat(0xec4899, 0.3, 0.2));
    frontAudio2.position.set(0.205, 0.458, -0.046);

    const rearPanel = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.44, 0.22), chassisSteel);
    rearPanel.position.set(-0.22, 0.232, 0);
    // PSU Shroud divider with ventilation slots & cable cutout
    const psuShroud = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.012, 0.20), chassisInner);
    psuShroud.position.set(-0.06, 0.112, 0);
    // Rubber Cable Management Grommets on motherboard tray
    const grommetGroup = new THREE.Group();
    for (const gy of [0.19, 0.29, 0.37]) {
      const grom = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.052, 0.016), rubberMat);
      grom.position.set(0.118, gy, -0.095);
      grommetGroup.add(grom);
    }
    this.microDetailObjects.push(grommetGroup);

    // Lower 3.5" Enterprise HDD mounted in drive cage for realistic size contrast vs 2.5" SATA & M.2!
    const hddGroup = new THREE.Group();
    hddGroup.position.set(0.145, 0.062, -0.01);
    const hddBody = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.032, 0.096), aluminumMat);
    const hddLabel = new THREE.Mesh(
      new THREE.PlaneGeometry(0.098, 0.076),
      new THREE.MeshStandardMaterial({ map: pack.hddLabel, roughness: 0.42 }),
    );
    hddLabel.rotation.x = -Math.PI / 2;
    hddLabel.position.y = 0.017;
    const hddPcb = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.004, 0.08), pcbGreenMat);
    hddPcb.position.y = -0.016;
    hddGroup.add(hddBody, hddLabel, hddPcb);
    this.microDetailObjects.push(hddGroup);

    frame.add(
      bottomPlate, topPlate, topDustFilter, backTray, frontBezel, frontMesh,
      frontPwrBtn, frontUsb1, frontUsb2, frontAudio1, frontAudio2,
      rearPanel, psuShroud, grommetGroup, hddGroup,
    );
    this.root.add(frame);

    // 1. SIDE PANEL (Tempered glass + beveled steel frame + 4 animated knurled thumbscrews)
    const sideGrp = new THREE.Group();
    sideGrp.position.set(px, 0.232, pz + 0.112);
    const sideFrameMat = this.makeMat(0x334155, 0.34, 0.74, 0x000000, { map: pack.brushedMetal });
    const sideGlassMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.08,
      metalness: 0.22,
      transparent: true,
      opacity: 0.32,
      emissive: 0x000000,
      emissiveIntensity: 0,
    });
    const glassPane = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.39, 0.005), sideGlassMat);
    const topTrim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.022, 0.012), sideFrameMat);
    topTrim.position.y = 0.205;
    const botTrim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.022, 0.012), sideFrameMat);
    botTrim.position.y = -0.205;
    const leftTrim = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.43, 0.012), sideFrameMat);
    leftTrim.position.x = -0.218;
    const rightTrim = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.43, 0.012), sideFrameMat);
    rightTrim.position.x = 0.218;
    // 4 Knurled Thumbscrews (animated outward when opening case!)
    this.sideThumbscrews = [];
    for (const sx of [-0.218, 0.218]) {
      for (const sy of [-0.16, 0.16]) {
        const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.018, 10), aluminumMat);
        screw.rotation.x = Math.PI / 2;
        screw.position.set(sx, sy, 0.009);
        sideGrp.add(screw);
        this.sideThumbscrews.push(screw);
      }
    }
    sideGrp.add(glassPane, topTrim, botTrim, leftTrim, rightTrim);
    this.registerPart('side_panel', sideGrp, [sideFrameMat, sideGlassMat]);

    // 2. MOTHERBOARD (Textured PCB + CPU Socket + Finned VRM Heatsinks + Capacitors + PCIe Armored + SATA/USB/Fan Headers + CMOS + Rear I/O + POST LEDs)
    const moboGrp = new THREE.Group();
    moboGrp.position.set(px - 0.04, 0.272, pz - 0.088);
    const moboMat = this.makeMat(0xffffff, 0.44, 0.24, 0x000000, {
      map: pack.moboPcb,
      bumpMap: pack.moboBump,
      bumpScale: 0.005,
    });
    const moboPcb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.27, 0.008), moboMat);

    // Finned VRM Heatsinks (Top & Left)
    const vrmTopBase = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.020, 0.018), aluminumMat);
    vrmTopBase.position.set(-0.04, 0.115, 0.012);
    const vrmLeftBase = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.095, 0.020), aluminumMat);
    vrmLeftBase.position.set(-0.115, 0.055, 0.013);

    // Extreme Micro-Detail Group on Motherboard (LOD-gated when player is far from bench!)
    const moboMicro = new THREE.Group();
    // VRM Cooling Fins
    for (let f = 0; f < 6; f++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.022, 0.024), aluminumMat);
      fin.position.set(-0.085 + f * 0.018, 0.115, 0.014);
      moboMicro.add(fin);
    }
    // Instanced Solid-State VRM Capacitors & Chokes
    const capGeo = new THREE.CylinderGeometry(0.0038, 0.0038, 0.009, 8);
    capGeo.rotateX(Math.PI / 2);
    const capInst = new THREE.InstancedMesh(capGeo, aluminumMat, 12);
    const cd = new THREE.Object3D();
    for (let i = 0; i < 6; i++) {
      cd.position.set(-0.082 + i * 0.015, 0.096, 0.008);
      cd.updateMatrix();
      capInst.setMatrixAt(i, cd.matrix);
      cd.position.set(-0.095, 0.088 - i * 0.014, 0.008);
      cd.updateMatrix();
      capInst.setMatrixAt(6 + i, cd.matrix);
    }
    capInst.instanceMatrix.needsUpdate = true;
    moboMicro.add(capInst);

    // CPU Socket LGA1700 Retention Bracket & Load Lever
    const cpuSocket = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.068, 0.008), aluminumMat);
    cpuSocket.position.set(-0.045, 0.045, 0.007);
    const cpuLever = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.056, 6), aluminumMat);
    cpuLever.position.set(-0.006, 0.045, 0.010);
    moboMicro.add(cpuSocket, cpuLever);

    // Rear I/O Shield (metallic plate with USB/LAN/Audio ports visible from rear/left)
    const ioShield = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.135, 0.028), aluminumMat);
    ioShield.position.set(-0.144, 0.052, 0.014);
    moboMicro.add(ioShield);

    // 4x SATA 6Gb/s L-shaped Connectors, 8-Pin EPS Header, USB 3.0 Header, 4-Pin Fan Header
    for (let s = 0; s < 4; s++) {
      const sataPort = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.010, 0.012), blackPlastic);
      sataPort.position.set(0.125, -0.062 - s * 0.013, 0.009);
      moboMicro.add(sataPort);
    }
    const eps8Header = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.012, 0.014), blackPlastic);
    eps8Header.position.set(-0.105, 0.124, 0.010);
    const usb3Header = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.026, 0.014), usbBlueMat);
    usb3Header.position.set(0.126, -0.022, 0.010);
    const fanHeader = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.006, 0.010), latchWhiteMat);
    fanHeader.position.set(-0.012, 0.122, 0.008);
    // Secondary PCIe x1 slot
    const pcieX1 = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.008, 0.010), blackPlastic);
    pcieX1.position.set(-0.08, -0.072, 0.008);
    moboMicro.add(eps8Header, usb3Header, fanHeader, pcieX1);
    this.microDetailObjects.push(moboMicro);

    // Chipset heatsink with brushed finish
    const chipset = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.048, 0.014), chassisSteel);
    chipset.position.set(0.074, -0.075, 0.01);
    const chipsetTrim = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.006, 0.004), aluminumMat);
    chipsetTrim.position.set(0.074, -0.075, 0.018);

    // CMOS CR2032 Battery in plastic holder
    const cmosHolder = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.004, 12), blackPlastic);
    cmosHolder.rotation.x = Math.PI / 2;
    cmosHolder.position.set(-0.01, -0.085, 0.005);
    const cmos = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.005, 12), aluminumMat);
    cmos.rotation.x = Math.PI / 2;
    cmos.position.set(-0.01, -0.085, 0.007);

    // Armored PCIe x16 Slot with retention clip
    const pcieSlot = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.013, 0.012), aluminumMat);
    pcieSlot.position.set(-0.05, -0.04, 0.009);
    const pcieClip = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.015, 0.010), latchWhiteMat);
    pcieClip.position.set(0.012, -0.04, 0.010);

    // 4 DIMM Slots with animated retention latches (top & bottom clips)
    this.ramA2Latches = [];
    this.ramB2Latches = [];
    for (let i = 0; i < 4; i++) {
      const sx = 0.035 + i * 0.016;
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.122, 0.010), blackPlastic);
      slot.position.set(sx, 0.045, 0.008);
      moboGrp.add(slot);
      for (const ly of [0.111, -0.021]) {
        const latch = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.010, 0.014), latchWhiteMat);
        latch.position.set(sx, ly, 0.010);
        moboGrp.add(latch);
        if (i === 1) this.ramA2Latches.push(latch);
        if (i === 3) this.ramB2Latches.push(latch);
      }
    }

    // 3D POST Debug LEDs (5VSB, CPU, DRAM, BOOT)
    this.led5vMat = this.makeMat(0x22c55e, 0.2, 0.1, 0x22c55e);
    this.ledCpuMat = this.makeMat(0x22c55e, 0.2, 0.1, 0x22c55e);
    this.ledDramMat = this.makeMat(0xef4444, 0.2, 0.1, 0xef4444);
    this.ledBootMat = this.makeMat(0xf59e0b, 0.2, 0.1, 0xf59e0b);
    const ledMats = [this.led5vMat, this.ledCpuMat, this.ledDramMat, this.ledBootMat];
    ledMats.forEach((lm, idx) => {
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.008), lm);
      led.position.set(0.122, 0.105 - idx * 0.015, 0.008);
      moboGrp.add(led);
    });
    moboGrp.add(moboPcb, vrmTopBase, vrmLeftBase, moboMicro, chipset, chipsetTrim, cmosHolder, cmos, pcieSlot, pcieClip);
    this.registerPart('motherboard', moboGrp, [moboMat]);

    // Helper to build a detailed DDR4 RAM Stick (PCB + 8 IC Memory Chips + Gold Contact Fingers + Key Notch + Spec Label)
    const buildRamStick = (accentColor: number): { grp: THREE.Group; mat: THREE.MeshStandardMaterial } => {
      const grp = new THREE.Group();
      const mat = this.makeMat(accentColor, 0.30, 0.62, 0x000000, { map: pack.brushedMetal });
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.118, 0.030), pcbGreenMat);
      const spreader = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.118, 0.022), mat);
      spreader.position.z = 0.005;
      // Gold contact finger segments split by DDR4 key notch!
      const pinsTop = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.056, 0.006), goldPinMat);
      pinsTop.position.set(0, 0.029, -0.016);
      const pinsBot = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.048, 0.006), goldPinMat);
      pinsBot.position.set(0, -0.032, -0.016);
      // Capacity/spec label on side
      const label = new THREE.Mesh(
        new THREE.PlaneGeometry(0.020, 0.052),
        new THREE.MeshStandardMaterial({ map: pack.ramLabel, roughness: 0.4 }),
      );
      label.rotation.y = Math.PI / 2;
      label.position.set(0.0046, 0.012, 0.005);
      // Micro memory IC chips visible near bottom of PCB
      const chipsGrp = new THREE.Group();
      for (let c = 0; c < 4; c++) {
        const ic = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.014, 0.008), blackPlastic);
        ic.position.set(0, -0.038 + c * 0.024, -0.008);
        chipsGrp.add(ic);
      }
      this.microDetailObjects.push(chipsGrp);
      grp.add(pcb, spreader, pinsTop, pinsBot, label, chipsGrp);
      return { grp, mat };
    };

    // 3A. RAM DIMM A2 (Slot 2)
    const ramA2Built = buildRamStick(0x0284c7);
    ramA2Built.grp.position.set(px - 0.04 + 0.051, 0.272 + 0.045, pz - 0.088 + 0.026);
    this.registerPart('ram_a2', ramA2Built.grp, [ramA2Built.mat]);

    // 3B. RAM DIMM B2 (Slot 4)
    const ramB2Built = buildRamStick(0x0ea5e9);
    ramB2Built.grp.position.set(px - 0.04 + 0.083, 0.272 + 0.045, pz - 0.088 + 0.026);
    this.registerPart('ram_b2', ramB2Built.grp, [ramB2Built.mat]);

    // 4. CPU + FINNED TOWER HEATSINK + COPPER HEATPIPES + DUST LAYER + PWM FAN & CABLE
    const cpuGrp = new THREE.Group();
    cpuGrp.position.set(px - 0.085, 0.317, pz - 0.052);
    const hsMat = this.makeMat(0xcbd5e1, 0.26, 0.85, 0x000000, { map: pack.brushedMetal });
    for (let f = 0; f < 7; f++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.082, 0.004), hsMat);
      fin.position.z = -0.024 + f * 0.0085;
      cpuGrp.add(fin);
    }
    for (const hx of [-0.026, -0.009, 0.009, 0.026]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0038, 0.092, 6), copperMat);
      pipe.position.set(hx, 0, 0.004);
      cpuGrp.add(pipe);
    }
    // Visible Dust Accumulation Layer (shows only when d.fanDusty === true!)
    this.cpuDustLayer = new THREE.Mesh(
      new THREE.BoxGeometry(0.086, 0.086, 0.036),
      new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.96, transparent: true, opacity: 0.58 }),
    );
    this.cpuDustLayer.position.z = 0.01;
    this.cpuDustLayer.visible = false;
    cpuGrp.add(this.cpuDustLayer);

    // 4-Pin PWM CPU_FAN cable routed up toward CPU_FAN header
    this.cpuFanCable = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.065, 6), rubberMat);
    this.cpuFanCable.position.set(0.03, 0.058, -0.018);
    this.cpuFanCable.rotation.z = -0.35;
    cpuGrp.add(this.cpuFanCable);

    const fanFrame = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.086, 0.018), blackPlastic);
    fanFrame.position.z = 0.034;
    cpuGrp.add(fanFrame);
    this.cpuFanBlades = this.buildFanAssembly(0.036, chassisSteel, this.makeMat(0x38bdf8, 0.35, 0.2));
    this.cpuFanBlades.position.z = 0.044;
    cpuGrp.add(this.cpuFanBlades);
    this.registerPart('cpu_cooler', cpuGrp, [hsMat]);

    // 5. GPU (Discrete Dual-Fan Graphics Card with Backplate, PCIe 8-Pin Power & Heatpipe)
    const gpuGrp = new THREE.Group();
    gpuGrp.position.set(px - 0.06, 0.232, pz - 0.02);
    const gpuShroudMat = this.makeMat(0x1e293b, 0.34, 0.68, 0x000000, { map: pack.brushedMetal });
    const gpuBody = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.038, 0.115), gpuShroudMat);
    const gpuBackplate = new THREE.Mesh(new THREE.BoxGeometry(0.212, 0.005, 0.116), aluminumMat);
    gpuBackplate.position.y = 0.021;
    const gpuPciePower = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.014, 0.014), blackPlastic);
    gpuPciePower.position.set(0.065, 0.006, 0.058);
    const gpuAccent = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.007, 0.006), this.makeMat(0x14b8a6, 0.2, 0.3, 0x14b8a6));
    gpuAccent.position.set(-0.02, 0.006, 0.059);
    this.gpuFan1 = this.buildFanAssembly(0.032, chassisSteel, blackPlastic);
    this.gpuFan1.rotation.x = Math.PI / 2;
    this.gpuFan1.position.set(-0.048, -0.021, 0);
    this.gpuFan2 = this.buildFanAssembly(0.032, chassisSteel, blackPlastic);
    this.gpuFan2.rotation.x = Math.PI / 2;
    this.gpuFan2.position.set(0.048, -0.021, 0);
    gpuGrp.add(gpuBody, gpuBackplate, gpuPciePower, gpuAccent, this.gpuFan1, this.gpuFan2);
    this.registerPart('gpu', gpuGrp, [gpuShroudMat]);

    // 6. M.2 2280 NVMe SSD (PCB + Controller IC + 2x NAND Flash + Gold M-Key + Spec Label + Animated Mounting Screw)
    const m2Grp = new THREE.Group();
    m2Grp.position.set(px - 0.08, 0.258, pz - 0.078);
    const m2Mat = this.makeMat(0x0f766e, 0.36, 0.42);
    const m2Stick = new THREE.Mesh(new THREE.BoxGeometry(0.080, 0.022, 0.004), m2Mat);
    const m2Label = new THREE.Mesh(
      new THREE.PlaneGeometry(0.062, 0.018),
      new THREE.MeshStandardMaterial({ map: pack.nvmeLabel, roughness: 0.38 }),
    );
    m2Label.position.set(-0.002, 0, 0.0028);
    const m2Controller = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.005), aluminumMat);
    m2Controller.position.set(-0.024, 0, 0.003);
    const m2Nand = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.014, 0.005), blackPlastic);
    m2Nand.position.set(0.006, 0, 0.003);
    const m2GoldPins = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.020, 0.0045), goldPinMat);
    m2GoldPins.position.set(-0.039, 0, 0);
    this.m2ScrewMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.009, 8), aluminumMat);
    this.m2ScrewMesh.rotation.x = Math.PI / 2;
    this.m2ScrewMesh.position.set(0.038, 0, 0.004);
    m2Grp.add(m2Stick, m2Label, m2Controller, m2Nand, m2GoldPins, this.m2ScrewMesh);
    this.registerPart('ssd_m2', m2Grp, [m2Mat]);

    // 7. 2.5" SATA SSD in Drive Bay (Slim casing + Spec Label + L-Shaped SATA Data/Power Edge Connectors)
    const sataGrp = new THREE.Group();
    sataGrp.position.set(px + 0.145, 0.162, pz - 0.01);
    const sataMat = this.makeMat(0x1d4ed8, 0.34, 0.58, 0x000000, { map: pack.brushedMetal });
    const sataDrive = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.012, 0.068), sataMat);
    const sataLabel = new THREE.Mesh(
      new THREE.PlaneGeometry(0.078, 0.056),
      new THREE.MeshStandardMaterial({ map: pack.sataSsdLabel, roughness: 0.38 }),
    );
    sataLabel.rotation.x = -Math.PI / 2;
    sataLabel.position.y = 0.0068;
    const sataEdgeConn = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.007, 0.038), blackPlastic);
    sataEdgeConn.position.set(-0.049, 0, -0.008);
    sataGrp.add(sataDrive, sataLabel, sataEdgeConn);
    this.registerPart('ssd_sata', sataGrp, [sataMat]);

    // 8. PSU 500W 80+ Bronze (Metal Casing + Spec Rating Label + Ventilation Grill + Rear IEC AC Inlet + Animated Rocker Switch)
    const psuGrp = new THREE.Group();
    psuGrp.position.set(px - 0.135, 0.064, pz);
    const psuMat = this.makeMat(0x27272a, 0.44, 0.68, 0x000000, { map: pack.brushedMetal });
    const psuBox = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.088, 0.155), psuMat);
    const psuSticker = new THREE.Mesh(
      new THREE.PlaneGeometry(0.115, 0.060),
      new THREE.MeshStandardMaterial({ map: pack.psuLabel, roughness: 0.42 }),
    );
    psuSticker.position.set(0, 0.004, 0.0785);
    // Top ventilation mesh grill
    const psuGrill = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.004, 14), dustFilterMat);
    psuGrill.position.set(0, 0.045, 0);
    // Rear IEC C14 AC Power Inlet
    const iecInlet = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.024, 0.032), blackPlastic);
    iecInlet.position.set(-0.076, -0.012, -0.028);
    // Animated Rear Red Rocker Switch (physically tilts with psuSwitchOn!)
    this.psuRockerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.022, 0.016), this.makeMat(0xef4444, 0.28, 0.18));
    this.psuRockerMesh.position.set(-0.077, 0.012, 0.032);
    psuGrp.add(psuBox, psuSticker, psuGrill, iecInlet, this.psuRockerMesh);
    this.registerPart('psu', psuGrp, [psuMat]);

    // 9. 24-PIN ATX & 8-PIN EPS BRAIDED MOTHERBOARD POWER HARNESS
    const atxGrp = new THREE.Group();
    atxGrp.position.set(px + 0.095, 0.228, pz - 0.055);
    const atxMat = this.makeMat(0x1f2937, 0.78, 0.12, 0x000000, { map: pack.rubberGrip });
    const atxPlug = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.056, 0.022), blackPlastic);
    atxPlug.position.set(-0.01, 0.048, -0.016);
    const atxLatch = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.020, 0.006), aluminumMat);
    atxLatch.position.set(0.001, 0.048, -0.016);
    const atxBundle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.16, 8), atxMat);
    atxBundle.position.set(0.015, -0.032, -0.005);
    atxBundle.rotation.z = 0.22;
    atxGrp.add(atxPlug, atxLatch, atxBundle);
    this.registerPart('cable_atx24', atxGrp, [atxMat]);

    // 10. RED SATA III DATA CABLE WITH LOCKING PLUG
    const sataCabGrp = new THREE.Group();
    sataCabGrp.position.set(px + 0.09, 0.172, pz - 0.045);
    const sataCabMat = this.makeMat(0xdc2626, 0.44, 0.14);
    const sataRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.009, 0.014), sataCabMat);
    sataRibbon.rotation.y = -0.35;
    const sataPlugHead = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.012, 0.018), blackPlastic);
    sataPlugHead.position.set(-0.036, 0, -0.014);
    sataCabGrp.add(sataRibbon, sataPlugHead);
    this.registerPart('cable_sata', sataCabGrp, [sataCabMat]);

    // 11. FRONT PANEL CONNECTORS (PWR_SW / RST_SW / HDD_LED)
    const fpGrp = new THREE.Group();
    fpGrp.position.set(px + 0.075, 0.152, pz - 0.072);
    const fpMat = this.makeMat(0x7c3aed, 0.48, 0.2);
    const fpBlock = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.014, 0.018), fpMat);
    const fpWire = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 6), rubberMat);
    fpWire.rotation.z = Math.PI / 2;
    fpWire.position.set(0.045, -0.006, 0);
    fpGrp.add(fpBlock, fpWire);
    this.registerPart('front_panel', fpGrp, [fpMat]);

    // 12. REAR CASE EXHAUST FAN (120mm)
    const cfGrp = new THREE.Group();
    cfGrp.position.set(px - 0.195, 0.352, pz - 0.01);
    const cfMat = this.makeMat(0x334155, 0.45, 0.38);
    const cfFrame = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.096, 0.096), cfMat);
    this.caseFanBlades = this.buildFanAssembly(0.04, aluminumMat, this.makeMat(0x94a3b8, 0.4, 0.2));
    this.caseFanBlades.rotation.y = Math.PI / 2;
    this.caseFanBlades.position.x = 0.006;
    cfGrp.add(cfFrame, this.caseFanBlades);
    this.registerPart('case_fan', cfGrp, [cfMat]);

    // 13. DISPLAY CABLE (HDMI / DP running from Rear I/O to Bench Monitor)
    const dispCabGrp = new THREE.Group();
    dispCabGrp.position.set(px - 0.18, 0.186, pz - 0.14);
    const dispCabMat = this.makeMat(0x0284c7, 0.48, 0.25);
    const plugPc = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.014, 0.026), blackPlastic);
    plugPc.position.set(-0.055, 0.04, 0.12);
    const cordRun = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.54, 8), dispCabMat);
    cordRun.rotation.z = Math.PI / 2;
    cordRun.position.set(0.22, -0.02, -0.02);
    dispCabGrp.add(plugPc, cordRun);
    this.registerPart('cable_display', dispCabGrp, [dispCabMat]);

    // 14. BENCH TEST MONITOR (Right side of PC tower, live CanvasTexture screen!)
    const monGrp = new THREE.Group();
    monGrp.position.set(0.26, 0.0, -0.02);
    monGrp.rotation.y = -0.18;
    const monBezelMat = this.makeMat(0x1e293b, 0.36, 0.58, 0x000000, { map: pack.brushedMetal });
    const monBase = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.014, 0.14), monBezelMat);
    monBase.position.y = 0.007;
    const monNeck = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.032), aluminumMat);
    monNeck.position.set(0, 0.09, -0.025);
    const monBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.27, 0.022), monBezelMat);
    monBody.position.set(0, 0.255, 0);
    const monScreenMat = new THREE.MeshStandardMaterial({
      map: this.monitorTex,
      emissive: 0xffffff,
      emissiveMap: this.monitorTex,
      emissiveIntensity: 0.72,
      roughness: 0.14,
      metalness: 0.05,
    });
    const monScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.39, 0.24), monScreenMat);
    monScreen.position.set(0, 0.255, 0.013);
    monGrp.add(monBase, monNeck, monBody, monScreen);
    this.registerPart('monitor', monGrp, [monBezelMat]);
  }

  public enter(camera: THREE.PerspectiveCamera, deviceData: Record<string, unknown>, hasGpu: boolean): void {
    this.active = true;
    this.hasGpu = hasGpu;
    this.lastData = deviceData;
    this.savedCamPos.copy(camera.position);
    this.savedCamQuat.copy(camera.quaternion);
    this.camPreset = 'interior';
    this.selectedPart = Boolean(deviceData.caseOpen) ? 'motherboard' : 'side_panel';
    this.setMicroDetailsVisible(true);
    this.applyPresetOrbit('interior', true);
    this.syncVisualState(deviceData);
  }

  public exit(camera: THREE.PerspectiveCamera): void {
    this.active = false;
    this.hoveredPart = null;
    camera.position.copy(this.savedCamPos);
    camera.quaternion.copy(this.savedCamQuat);
    this.clearHighlights();
  }

  public setCamPreset(preset: RepairCamPreset): void {
    this.camPreset = preset;
    this.applyPresetOrbit(preset, false);
  }

  public orbitBy(deltaX: number, deltaY: number): void {
    if (!this.active) return;
    this.targetYaw = Math.max(-1.35, Math.min(1.15, this.targetYaw - deltaX * 0.0065));
    this.targetPitch = Math.max(-0.18, Math.min(0.75, this.targetPitch + deltaY * 0.0055));
  }

  public zoomBy(delta: number): void {
    if (!this.active) return;
    this.targetDist = Math.max(0.36, Math.min(1.18, this.targetDist + delta));
  }

  private applyPresetOrbit(preset: RepairCamPreset, snapCurrent: boolean): void {
    const o = this.benchOrigin;
    if (preset === 'interior') {
      this.orbitTarget.set(o.x - 0.06, o.y + 0.24, o.z - 0.02);
      this.targetYaw = 0.06;
      this.targetPitch = 0.14;
      this.targetDist = 0.88;
    } else if (preset === 'mobo') {
      this.orbitTarget.set(o.x - 0.27, o.y + 0.28, o.z - 0.06);
      this.targetYaw = 0.14;
      this.targetPitch = 0.22;
      this.targetDist = 0.48;
    } else if (preset === 'storage') {
      this.orbitTarget.set(o.x - 0.12, o.y + 0.16, o.z - 0.03);
      this.targetYaw = -0.22;
      this.targetPitch = 0.28;
      this.targetDist = 0.50;
    } else if (preset === 'rear') {
      this.orbitTarget.set(o.x - 0.34, o.y + 0.16, o.z - 0.03);
      this.targetYaw = -0.92;
      this.targetPitch = 0.22;
      this.targetDist = 0.62;
    } else {
      // monitor
      this.orbitTarget.set(o.x + 0.24, o.y + 0.24, o.z - 0.02);
      this.targetYaw = 0.04;
      this.targetPitch = 0.10;
      this.targetDist = 0.68;
    }
    if (snapCurrent) {
      this.currentLook.copy(this.orbitTarget);
      this.currentYaw = this.targetYaw;
      this.currentPitch = this.targetPitch;
      this.currentDist = this.targetDist;
    }
  }

  private setMicroDetailsVisible(vis: boolean): void {
    if (this.microDetailsVisible === vis) return;
    this.microDetailsVisible = vis;
    for (const obj of this.microDetailObjects) {
      obj.visible = vis;
    }
  }

  public pickPartAt(clientX: number, clientY: number, camera: THREE.PerspectiveCamera): RepairPartId | null {
    if (!this.active) return null;
    this.pointerNdc.x = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    this.pointerNdc.y = -(clientY / Math.max(1, window.innerHeight)) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, camera);
    const hits = this.raycaster.intersectObjects(this.allHitMeshes, false);
    for (const h of hits) {
      if (!h.object.visible) continue;
      let parentVis = true;
      let p = h.object.parent;
      while (p) {
        if (!p.visible) {
          parentVis = false;
          break;
        }
        p = p.parent;
      }
      if (!parentVis) continue;
      const pid = h.object.userData.repairPartId as RepairPartId | undefined;
      if (pid) return pid;
    }
    return null;
  }

  public syncVisualState(d: Record<string, unknown>): void {
    this.lastData = d;
    const ev = evaluatePcHardware(d);

    const gpuEntry = this.parts.get('gpu');
    if (gpuEntry) gpuEntry.group.visible = this.hasGpu;

    // Show/hide CPU heatsink dust & fan header state
    if (this.cpuDustLayer) this.cpuDustLayer.visible = Boolean(d.fanDusty);

    // Update 3D POST Debug LEDs
    const setLed = (mat: THREE.MeshStandardMaterial, state: 'ok' | 'off' | 'fault' | 'warn') => {
      if (state === 'ok') {
        mat.color.setHex(0x22c55e);
        mat.emissive.setHex(0x22c55e);
        mat.emissiveIntensity = 1.8;
      } else if (state === 'fault') {
        mat.color.setHex(0xef4444);
        mat.emissive.setHex(0xef4444);
        mat.emissiveIntensity = 2.2;
      } else if (state === 'warn') {
        mat.color.setHex(0xf59e0b);
        mat.emissive.setHex(0xf59e0b);
        mat.emissiveIntensity = 1.9;
      } else {
        mat.color.setHex(0x1e293b);
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      }
    };
    setLed(this.led5vMat, ev.led5v);
    setLed(this.ledCpuMat, ev.ledCpu);
    setLed(this.ledDramMat, ev.ledDram);
    setLed(this.ledBootMat, ev.ledBoot);

    const psuFaulty = Boolean(d.psuFaulty);
    const frontPanelLoose = Boolean(d.frontPanelLoose);
    const displayCableBad = Boolean(d.displayCableLoose || d.displayCableFaulty);
    const ramIncompatible = Boolean(d.ramIncompatible);
    const caseFanBad = Boolean(d.caseFanFaulty);

    if (!ev.powerToPsu || psuFaulty || !ev.powerToMobo || frontPanelLoose) {
      this.drawMonitorScreen('off', psuFaulty ? 'NO POWER — PSU RAIL 0V' : frontPanelLoose ? 'NO POWER — FRONT PANEL SW' : 'POWER OFF (0V)');
    } else if (displayCableBad) {
      this.drawMonitorScreen('nosignal', 'HDMI/DP NO SIGNAL — CHECK DISPLAY CABLE');
    } else if (ramIncompatible) {
      this.drawMonitorScreen('error', 'POST HALT: INCOMPATIBLE DIMM (DDR5 ON DDR4 BOARD!)');
    } else if (!ev.ramReady) {
      this.drawMonitorScreen('error', 'POST 3x BEEP: DRAM MEMORY ERROR (SLOT A2/B2)');
    } else if (!ev.coolingReady || caseFanBad) {
      this.drawMonitorScreen('warn', caseFanBad ? 'THERMAL WARNING: CASE FAN 0 RPM (92°C)' : 'CPU FAN / THERMAL THROTTLING (94°C)');
    } else if (!ev.storageReady) {
      this.drawMonitorScreen('error', 'BIOS BOOT ERROR: NO BOOTABLE STORAGE DEVICE');
    } else if (d.osBooted) {
      this.drawMonitorScreen('ok', 'NusaOS 11 Pro — POST & BOOT VERIFIED ✓');
    } else {
      this.drawMonitorScreen('bios', 'NusaBIOS v4.2 — READY FOR BOOT TEST');
    }
  }

  private drawMonitorScreen(mode: 'off' | 'nosignal' | 'error' | 'warn' | 'bios' | 'ok', headline: string): void {
    const key = `${mode}|${headline}`;
    if (key === this.lastMonitorKey) return;
    this.lastMonitorKey = key;

    const ctx = this.monitorCtx;
    ctx.fillStyle = mode === 'off' ? '#05080f' : '#081224';
    ctx.fillRect(0, 0, 512, 320);

    if (mode === 'off') {
      ctx.fillStyle = '#334155';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('● STANDBY (NO POWER)', 256, 165);
      this.monitorTex.needsUpdate = true;
      return;
    }

    const accent =
      mode === 'ok'
        ? '#22c55e'
        : mode === 'bios'
          ? '#38bdf8'
          : mode === 'warn'
            ? '#f59e0b'
            : '#ef4444';

    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 512, 32);
    ctx.fillStyle = '#040b14';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('IT BENCH DIAGNOSTIC MONITOR — 1080p', 14, 22);

    ctx.fillStyle = accent;
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(mode === 'nosignal' ? 'NO VIDEO SIGNAL' : mode === 'ok' ? 'SYSTEM HEALTHY ✓' : mode === 'bios' ? 'BIOS POST OK' : 'HARDWARE FAULT', 256, 118);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '15px monospace';
    ctx.fillText(headline.slice(0, 48), 256, 162);

    ctx.fillStyle = '#64748b';
    ctx.font = '13px monospace';
    ctx.fillText('Q670M-CORP • LGA1700 • DDR4 • ATX 500W', 256, 265);
    this.monitorTex.needsUpdate = true;
  }

  private clearHighlights(): void {
    for (const entry of this.parts.values()) {
      for (const m of entry.highlightMats) {
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0;
      }
    }
  }

  public update(dt: number, camera: THREE.PerspectiveCamera, playerX?: number, playerZ?: number): void {
    // Distance LOD: hide extreme internal micro-details when player is > 4.5m away from the bench
    if (!this.active && playerX !== undefined && playerZ !== undefined) {
      const dx = playerX - this.benchOrigin.x;
      const dz = playerZ - this.benchOrigin.z;
      this.setMicroDetailsVisible(dx * dx + dz * dz <= 4.5 * 4.5);
    } else if (this.active) {
      this.setMicroDetailsVisible(true);
    }

    const d = this.lastData;
    const ev = evaluatePcHardware(d);
    const smooth = Math.min(1, dt * 8);

    // 1. Animate Side Panel + 4 Knurled Thumbscrews unscrewing outward
    const side = this.parts.get('side_panel');
    if (side) {
      const open = Boolean(d.caseOpen);
      const tx = side.basePos.x + (open ? -0.34 : 0);
      const tz = side.basePos.z + (open ? 0.24 : 0);
      side.group.position.x += (tx - side.group.position.x) * smooth;
      side.group.position.z += (tz - side.group.position.z) * smooth;
      side.group.rotation.y += ((open ? -0.45 : 0) - side.group.rotation.y) * smooth;
      const screwZ = open ? 0.022 : 0.009;
      for (const sc of this.sideThumbscrews) {
        sc.position.z += (screwZ - sc.position.z) * smooth;
      }
    }

    // 2. Animate RAM A2 & B2 pull-out + DIMM Retention Latches flipping open
    const ramA2 = this.parts.get('ram_a2');
    const a2Open = Boolean(d.ramA2Removed || d.ramA2Unlatched || d.ramLoose);
    if (ramA2) {
      const pulled = Boolean(d.ramA2Removed) ? 0.08 : Boolean(d.ramLoose || d.ramA2Unlatched) ? 0.025 : 0;
      ramA2.group.position.z += (ramA2.basePos.z + pulled - ramA2.group.position.z) * smooth;
      ramA2.group.visible = !d.ramA2Removed;
    }
    for (let i = 0; i < this.ramA2Latches.length; i++) {
      const targetRotX = a2Open ? (i === 0 ? -0.55 : 0.55) : 0;
      this.ramA2Latches[i].rotation.x += (targetRotX - this.ramA2Latches[i].rotation.x) * smooth;
    }

    const ramB2 = this.parts.get('ram_b2');
    const b2Open = Boolean(d.ramRemoved || d.ramB2Unlatched || d.ramIncompatible);
    if (ramB2) {
      const pulled = Boolean(d.ramRemoved) ? 0.08 : Boolean(d.ramB2Unlatched || d.ramIncompatible) ? 0.028 : 0;
      ramB2.group.position.z += (ramB2.basePos.z + pulled - ramB2.group.position.z) * smooth;
      ramB2.group.visible = !d.ramRemoved;
    }
    for (let i = 0; i < this.ramB2Latches.length; i++) {
      const targetRotX = b2Open ? (i === 0 ? -0.55 : 0.55) : 0;
      this.ramB2Latches[i].rotation.x += (targetRotX - this.ramB2Latches[i].rotation.x) * smooth;
    }

    // 3. Animate M.2 SSD + Mounting Screw, PSU Rocker Switch, CPU Fan Header, and Cables
    const m2 = this.parts.get('ssd_m2');
    if (m2) {
      const loose = Boolean(d.storageLoose && !ev.isSataDrive);
      m2.group.rotation.y += ((loose ? -0.22 : 0) - m2.group.rotation.y) * smooth;
      if (this.m2ScrewMesh) {
        const targetScrewZ = loose ? 0.016 : 0.004;
        this.m2ScrewMesh.position.z += (targetScrewZ - this.m2ScrewMesh.position.z) * smooth;
      }
    }
    if (this.psuRockerMesh) {
      const targetTilt = Boolean(d.psuSwitchOn) ? 0.35 : -0.35;
      this.psuRockerMesh.rotation.z += (targetTilt - this.psuRockerMesh.rotation.z) * smooth;
    }
    if (this.cpuFanCable) {
      const unplugged = Boolean(d.fanHeaderUnplugged);
      const targetZ = unplugged ? 0.008 : -0.018;
      this.cpuFanCable.position.z += (targetZ - this.cpuFanCable.position.z) * smooth;
    }
    const sataCab = this.parts.get('cable_sata');
    if (sataCab) {
      const unplugged = Boolean(d.sataDataUnplugged);
      sataCab.group.position.z += (sataCab.basePos.z + (unplugged ? 0.045 : 0) - sataCab.group.position.z) * smooth;
    }
    const atxCab = this.parts.get('cable_atx24');
    if (atxCab) {
      const loose = Boolean(d.atx24Loose || d.eps8Loose);
      atxCab.group.position.z += (atxCab.basePos.z + (loose ? 0.038 : 0) - atxCab.group.position.z) * smooth;
    }
    const fp = this.parts.get('front_panel');
    if (fp) {
      const loose = Boolean(d.frontPanelLoose);
      fp.group.position.z += (fp.basePos.z + (loose ? 0.03 : 0) - fp.group.position.z) * smooth;
    }
    const dispCab = this.parts.get('cable_display');
    if (dispCab) {
      const loose = Boolean(d.displayCableLoose || d.displayCableFaulty);
      dispCab.group.position.x += (dispCab.basePos.x + (loose ? -0.045 : 0) - dispCab.group.position.x) * smooth;
    }

    // 4. Spin cooling fans realistically when powered ON and healthy
    const powerRunning = ev.powerToMobo && !d.psuFaulty && !d.frontPanelLoose;
    if (powerRunning && !d.fanHeaderUnplugged) {
      const speed = d.fanDusty ? 5.5 : 14.0;
      this.cpuFanBlades.rotation.z -= dt * speed;
    }
    if (powerRunning && !d.caseFanFaulty) {
      this.caseFanBlades.rotation.x -= dt * 11.0;
    }
    if (powerRunning && this.hasGpu) {
      this.gpuFan1.rotation.y += dt * 9.0;
      this.gpuFan2.rotation.y += dt * 9.0;
    }

    // 5. Smooth Damped Orbit/Zoom Camera & Subtle Component Emissive Highlights
    if (this.active) {
      const camSmooth = Math.min(1, dt * 8.5);
      this.currentYaw += (this.targetYaw - this.currentYaw) * camSmooth;
      this.currentPitch += (this.targetPitch - this.currentPitch) * camSmooth;
      this.currentDist += (this.targetDist - this.currentDist) * camSmooth;
      this.currentLook.lerp(this.orbitTarget, camSmooth);

      const cosP = Math.cos(this.currentPitch);
      this.desiredCamPos.set(
        this.currentLook.x + Math.sin(this.currentYaw) * cosP * this.currentDist,
        this.currentLook.y + Math.sin(this.currentPitch) * this.currentDist,
        this.currentLook.z + Math.cos(this.currentYaw) * cosP * this.currentDist,
      );
      camera.position.lerp(this.desiredCamPos, camSmooth);
      camera.lookAt(this.currentLook);

      for (const [pid, entry] of this.parts.entries()) {
        const isSel = pid === this.selectedPart;
        const isHov = pid === this.hoveredPart;
        for (const m of entry.highlightMats) {
          if (isSel) {
            m.emissive.setHex(0x14b8a6);
            m.emissiveIntensity = 0.44;
          } else if (isHov) {
            m.emissive.setHex(0x38bdf8);
            m.emissiveIntensity = 0.28;
          } else {
            m.emissive.setHex(0x000000);
            m.emissiveIntensity = 0;
          }
        }
      }
    }
  }
}
