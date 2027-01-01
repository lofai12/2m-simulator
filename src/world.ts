import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CollisionWorld } from './collision';
import { OfficeNavGraph } from './nav';
import { buildOfficeRooms } from './rooms';
import {
  buildOfficeDecor,
  loadOfficeModels,
  type AnimatedDrawerHandle,
  type DetailCullItem,
  type FaultScreenMats,
  type InteractiveChairHandle,
  type InteractiveLampHandle,
  type WorkstationScreenHandle,
} from './decor';
import { NpcSystem } from './npc';
import { applyTextureQualityToAll } from './textures';
import { RepairBench3D } from './hardware/repair-bench-3d';
import { batchStaticMeshes } from './utils/batch-static';
import type { EffectiveGraphicsConfig } from './graphics';
import type { DeviceManager } from './devices';
import type { OfficePhysicalSystem } from './hardware/office-physical';
import type { Interactable } from './types';

export type OfficeWeather = 'sunny' | 'overcast' | 'rain';

export class OfficeWorld {
  public scene: THREE.Scene;
  public renderer: THREE.WebGLRenderer;
  public collision: CollisionWorld;
  public nav: OfficeNavGraph;
  public npcSystem!: NpcSystem;
  public repairBench3D!: RepairBench3D;
  public interactables: Interactable[] = [];
  public deviceMarkers: Map<string, THREE.Mesh> = new Map();
  public textures: THREE.Texture[] = [];
  public weather: OfficeWeather = 'sunny';
  private serverLedMat: THREE.MeshStandardMaterial | null = null;
  private itScreenMat: THREE.MeshStandardMaterial | null = null;
  private coffeeLedMat: THREE.MeshStandardMaterial | null = null;
  private toggleableLamps: Map<string, InteractiveLampHandle> = new Map();
  private animatedDrawers: Map<string, AnimatedDrawerHandle> = new Map();
  private interactiveChairs: Map<string, InteractiveChairHandle> = new Map();
  private workstationScreens: Map<string, WorkstationScreenHandle> = new Map();
  private faultScreenMats: FaultScreenMats | null = null;
  private windowMat: THREE.MeshBasicMaterial | null = null;
  private rainOverlayMat: THREE.MeshBasicMaterial | null = null;
  private rainOverlayTex: THREE.CanvasTexture | null = null;
  private daylightPoolMat: THREE.MeshBasicMaterial | null = null;
  private lightPanelMat: THREE.MeshStandardMaterial | null = null;
  private updateWallClockFn: ((totalMinutes: number) => void) | null = null;
  private coffeeBrewTimer = 0;
  private serverAccentLight: THREE.PointLight | null = null;
  private hemiLight: THREE.HemisphereLight | null = null;
  private dirKeyLight: THREE.DirectionalLight | null = null;
  private dirFillLight: THREE.DirectionalLight | null = null;
  private pointLights: Array<{ light: THREE.PointLight; baseIntensity: number }> = [];
  private daylightPools: THREE.Mesh[] = [];
  private cullableDetails: DetailCullItem[] = [];
  private instancedDetails: THREE.InstancedMesh[] = [];
  private propCullDistSq = 26 * 26;
  private shadowUpdateInterval = 1;
  private shadowFrameCounter = 0;
  private cullFrameCounter = 0;
  private pointLightScale = 1.0;
  private rainBlend = 0;
  private overcastBlend = 0;
  private lastScreenSyncElapsed = -1;
  private tmpColorA = new THREE.Color();
  private tmpColorB = new THREE.Color();
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.collision = new CollisionWorld();
    this.nav = new OfficeNavGraph();
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xe6dfd3);
    this.scene.fog = new THREE.Fog(0xe6dfd3, 30, 64);

    const isCoarse =
      (window.matchMedia?.('(pointer: coarse)').matches ?? false) ||
      navigator.maxTouchPoints > 0 ||
      Math.min(window.innerWidth, window.innerHeight) <= 500;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCoarse ? 1.5 : 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;

    // Procedural indoor reflections for glass partitions, metal racks, chrome & monitors
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.scene.environmentIntensity = 0.52;
    pmrem.dispose();

    this.setupLighting(isCoarse);
  }

  private setupLighting(isMobile: boolean): void {
    // Authentic warm modern Indonesian office ambient/wood bounce fill (natural depth, never sterile showroom white)
    const hemi = new THREE.HemisphereLight(0xfff1dc, 0x5c4c3c, isMobile ? 1.18 : 1.04);
    this.scene.add(hemi);
    this.hemiLight = hemi;

    // Warm afternoon daylight streaming through exterior windows with soft shadows
    const dirKey = new THREE.DirectionalLight(0xffe5bc, 2.02);
    dirKey.position.set(11, 19, 10);
    dirKey.castShadow = true;
    const mapSize = isMobile ? 1024 : 1536;
    dirKey.shadow.mapSize.set(mapSize, mapSize);
    dirKey.shadow.camera.near = 1;
    dirKey.shadow.camera.far = 48;
    const d = 20;
    dirKey.shadow.camera.left = -d;
    dirKey.shadow.camera.right = d;
    dirKey.shadow.camera.top = d;
    dirKey.shadow.camera.bottom = -d;
    dirKey.shadow.bias = -0.0004;
    dirKey.shadow.normalBias = 0.022;
    this.scene.add(dirKey);
    this.dirKeyLight = dirKey;

    // Gentle cool sky fill from opposite windows for warm-key / cool-shadow depth
    const dirFill = new THREE.DirectionalLight(0xc7ddf7, 0.44);
    dirFill.position.set(-14, 12, -12);
    this.scene.add(dirFill);
    this.dirFillLight = dirFill;

    if (isMobile) {
      // Strictly cap active PointLights to 2 on mobile for fragment shader budget & cool thermals
      const mainOfficeLight = new THREE.PointLight(0xffe6c2, 16.0, 28, 1.8);
      mainOfficeLight.position.set(-3.0, 2.9, -1.0);
      this.scene.add(mainOfficeLight);
      this.pointLights.push({ light: mainOfficeLight, baseIntensity: 16.0 });

      const serverAccent = new THREE.PointLight(0x38bdf8, 16, 14, 2);
      serverAccent.position.set(12.5, 2.6, -8.4);
      this.scene.add(serverAccent);
      this.serverAccentLight = serverAccent;
      this.pointLights.push({ light: serverAccent, baseIntensity: 16 });
      return;
    }

    // Desktop: 4 constant zone-tuned PointLights (never toggled via .visible)
    // 1. IT Support & 3D Repair Lab — warm-neutral workshop lighting
    const itAccent = new THREE.PointLight(0xffe9c8, 13.5, 16, 2);
    itAccent.position.set(-12.2, 2.65, -9.2);
    this.scene.add(itAccent);
    this.pointLights.push({ light: itAccent, baseIntensity: 13.5 });

    // 2. North Workspace (Finance & HRD) — warm comfortable modern office lighting
    const northWorkLight = new THREE.PointLight(0xffe4be, 12.5, 18, 2);
    northWorkLight.position.set(0.5, 2.85, -7.0);
    this.scene.add(northWorkLight);
    this.pointLights.push({ light: northWorkLight, baseIntensity: 12.5 });

    // 3. South Workspace (Marketing, Printer, Meeting, Supervisor, Pantry) — warm golden architectural light
    const southWorkLight = new THREE.PointLight(0xffdfb3, 13.5, 19, 2);
    southWorkLight.position.set(-1.8, 2.85, 7.2);
    this.scene.add(southWorkLight);
    this.pointLights.push({ light: southWorkLight, baseIntensity: 13.5 });

    // 4. Server Room — cool technical cyan data-center lighting (pulses red during Overheat Disaster)
    const serverAccent = new THREE.PointLight(0x38bdf8, 16, 13, 2);
    serverAccent.position.set(12.5, 2.6, -8.4);
    this.scene.add(serverAccent);
    this.serverAccentLight = serverAccent;
    this.pointLights.push({ light: serverAccent, baseIntensity: 16 });
  }

  async build(): Promise<void> {
    const texLoader = new THREE.TextureLoader();
    const rooms = buildOfficeRooms(texLoader, this.collision);
    batchStaticMeshes(rooms.group, rooms.daylightPools);
    this.scene.add(rooms.group);
    this.textures.push(...rooms.textures);
    this.daylightPools = rooms.daylightPools;
    this.windowMat = rooms.windowMat;
    this.rainOverlayMat = rooms.rainOverlayMat;
    this.rainOverlayTex = rooms.rainOverlayTex;
    this.daylightPoolMat = rooms.daylightPoolMat;
    this.lightPanelMat = rooms.lightPanelMat;
    this.updateWallClockFn = rooms.updateWallClock;

    const models = await loadOfficeModels();
    const decor = buildOfficeDecor(models, this.collision);

    // Batch static non-interactive decor meshes by material to slash WebGL draw calls
    const excludeDecorObjs: THREE.Object3D[] = [
      ...decor.interactables.map((i) => i.object),
      ...decor.deviceMarkers.values(),
      ...[...decor.animatedDrawers.values()].map((d) => d.mesh),
      ...[...decor.interactiveChairs.values()].map((c) => c.obj),
      ...[...decor.workstationScreens.values()].map((s) => s.mesh),
    ];
    const excludeDecorMats: THREE.Material[] = [
      decor.itScreenMat,
      decor.serverLedMat,
      decor.coffeeLedMat,
    ];
    for (const lamp of decor.toggleableLamps.values()) {
      excludeDecorMats.push(lamp.shadeMat, lamp.bulbMat);
    }
    batchStaticMeshes(decor.group, excludeDecorObjs, excludeDecorMats);

    this.scene.add(decor.group);
    this.interactables.push(...decor.interactables);
    this.deviceMarkers = decor.deviceMarkers;
    this.textures.push(...decor.textures);
    // Keep only non-batched cullable items that remain attached to the scene graph
    this.cullableDetails = decor.cullableDetails.filter((item) => item.obj.parent !== null);
    this.instancedDetails = decor.instancedDetails;
    this.serverLedMat = decor.serverLedMat;
    this.itScreenMat = decor.itScreenMat;
    this.coffeeLedMat = decor.coffeeLedMat;
    this.toggleableLamps = decor.toggleableLamps;
    this.animatedDrawers = decor.animatedDrawers;
    this.interactiveChairs = decor.interactiveChairs;
    this.workstationScreens = decor.workstationScreens;
    this.faultScreenMats = decor.faultScreenMats;
    // Start IT workstation monitor dimmed in standby until powered on
    this.itScreenMat.emissiveIntensity = 0.04;
    this.itScreenMat.color.setHex(0x1e293b);

    this.npcSystem = new NpcSystem(this.nav, this.collision);
    this.scene.add(this.npcSystem.group);
    this.interactables.push(...this.npcSystem.interactables);

    this.repairBench3D = new RepairBench3D();
    this.scene.add(this.repairBench3D.root);
    this.textures.push(...this.repairBench3D.getTextures());
  }

  setWeather(weather: OfficeWeather): void {
    this.weather = weather;
  }

  toggleDeskLamp(propId: string): boolean {
    const handle = this.toggleableLamps.get(propId);
    if (!handle) return false;
    handle.on = !handle.on;
    // Uniform-only emissive toggle (zero shader recompiles!)
    handle.shadeMat.emissiveIntensity = handle.on ? 0.35 : 0.0;
    handle.bulbMat.emissiveIntensity = handle.on ? 2.1 : 0.04;
    if (propId === 'prop_lamp_it' && this.pointLights[0]) {
      this.pointLights[0].baseIntensity = handle.on ? 13.5 : 10.5;
      this.pointLights[0].light.intensity = this.pointLights[0].baseIntensity * this.pointLightScale;
    }
    return handle.on;
  }

  toggleDrawer(propId: string): boolean {
    const handle = this.animatedDrawers.get(propId);
    if (!handle) return false;
    handle.isOpen = !handle.isOpen;
    return handle.isOpen;
  }

  toggleChair(propId: string): boolean {
    const handle = this.interactiveChairs.get(propId);
    if (!handle) return false;
    handle.pulled = !handle.pulled;
    return handle.pulled;
  }

  triggerDrawerPeek(propId: string): void {
    this.toggleDrawer(propId);
  }

  triggerCoffeeBrew(): void {
    this.coffeeBrewTimer = 3.2;
  }

  applyGraphicsConfig(cfg: EffectiveGraphicsConfig, camera: THREE.PerspectiveCamera): void {
    // 1. Pixel ratio
    this.renderer.setPixelRatio(cfg.pixelRatio);

    // 2. Shadows (dispose & recreate shadow map only if resolution changed)
    const prevShadows = this.renderer.shadowMap.enabled;
    this.renderer.shadowMap.enabled = cfg.shadowsEnabled;
    if (this.dirKeyLight) {
      this.dirKeyLight.castShadow = cfg.shadowsEnabled;
      if (
        cfg.shadowsEnabled &&
        (this.dirKeyLight.shadow.mapSize.width !== cfg.shadowMapSize ||
          this.dirKeyLight.shadow.mapSize.height !== cfg.shadowMapSize)
      ) {
        this.dirKeyLight.shadow.mapSize.set(cfg.shadowMapSize, cfg.shadowMapSize);
        if (this.dirKeyLight.shadow.map) {
          this.dirKeyLight.shadow.map.dispose();
          this.dirKeyLight.shadow.map = null;
        }
      }
    }
    this.shadowUpdateInterval = cfg.shadowUpdateInterval;
    if (cfg.shadowsEnabled || prevShadows !== cfg.shadowsEnabled) {
      this.renderer.shadowMap.needsUpdate = true;
    }

    if (this.npcSystem) {
      this.npcSystem.setShadowCasting(cfg.npcCastShadows);
      this.npcSystem.setCullDistances(cfg.npcCullDist, cfg.npcDetailDist);
      this.npcSystem.setMaxVisibleNpcs(cfg.maxActiveNpcs);
    }

    // 3. Texture quality (anisotropy & mipmap filtering)
    applyTextureQualityToAll(cfg.anisotropy, cfg.useMipmaps, this.textures);

    // 4. Camera far plane, fog & prop culling distance
    if (camera.far !== cfg.cameraFar) {
      camera.far = cfg.cameraFar;
      camera.updateProjectionMatrix();
    }
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.near = cfg.fogNear;
      this.scene.fog.far = cfg.fogFar;
    }
    this.propCullDistSq = cfg.propCullDist * cfg.propCullDist;

    // 5. Lighting & visual effects (uniform-only: never toggle light.visible!)
    this.scene.environmentIntensity = cfg.envIntensity;
    this.pointLightScale = cfg.pointLightScale;
    for (const entry of this.pointLights) {
      if (entry.light !== this.serverAccentLight) {
        entry.light.intensity = entry.baseIntensity * cfg.pointLightScale;
      }
    }
    for (const pool of this.daylightPools) {
      pool.visible = cfg.showDaylightPools;
    }
    // On nearest render distance, hide tiny desk cables & power strips for extra fill-rate savings
    const showMicroInstanced = cfg.propCullDist > 12;
    for (let i = 0; i < Math.min(2, this.instancedDetails.length); i++) {
      this.instancedDetails[i].visible = showMicroInstanced;
    }
  }

  update(
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    activeTargetDeviceId: string | null,
    activeReporterIds: Set<string>,
    overheatActive = false,
    urgentDeviceId: string | null = null,
    briefingActive = false,
    workstationBooted = true,
    camera?: THREE.Camera,
    skipVisualAnimations = false,
    socialContext?: import('./npc').NpcSocialContext,
    devices?: DeviceManager,
    physical?: OfficePhysicalSystem,
  ): void {
    if (this.npcSystem) {
      this.npcSystem.update(
        dt,
        elapsed,
        playerX,
        playerZ,
        activeReporterIds,
        camera,
        skipVisualAnimations,
        socialContext,
      );
    }

    if (this.repairBench3D && camera) {
      this.repairBench3D.update(dt, camera as THREE.PerspectiveCamera, playerX, playerZ);
    }

    if (skipVisualAnimations) return;

    // 1. Dynamic Time-of-Day + Weather Atmosphere & Live Wall Clocks (100% uniform-only, zero shader recompiles!)
    const officeMinute = socialContext?.officeMinute ?? 540;
    this.updateWallClockFn?.(officeMinute);
    this.updateAtmosphere(dt, officeMinute);

    // 2. Reactive NPC Workstation Monitors (reflect live power/display/LAN/ticket fault state)
    if (devices && physical && (elapsed - this.lastScreenSyncElapsed >= 0.35 || this.lastScreenSyncElapsed < 0)) {
      this.lastScreenSyncElapsed = elapsed;
      this.syncWorkstationScreens(devices, physical);
    }

    // Periodic distance culling of small decorative props (every 6 frames)
    this.cullFrameCounter++;
    if (this.cullFrameCounter % 6 === 0 && this.cullableDetails.length > 0) {
      const maxSq = this.propCullDistSq;
      for (let i = 0; i < this.cullableDetails.length; i++) {
        const item = this.cullableDetails[i];
        const dx = item.x - playerX;
        const dz = item.z - playerZ;
        const vis = dx * dx + dz * dz <= maxSq;
        if (item.obj.visible !== vis) {
          item.obj.visible = vis;
        }
      }
    }

    // Uniform-only IT workstation monitor standby vs powered-on state (no shader recompile)
    if (this.itScreenMat) {
      const targetEmissive = workstationBooted ? 0.62 : 0.04 + Math.sin(elapsed * 2.2) * 0.02;
      this.itScreenMat.emissiveIntensity += (targetEmissive - this.itScreenMat.emissiveIntensity) * Math.min(1, dt * 6);
      this.itScreenMat.color.setHex(workstationBooted ? 0xffffff : 0x1e293b);
    }

    // Subtle blinking pulse on Server Room rack LEDs (uniform-only, no recompile)
    if (this.serverLedMat) {
      this.serverLedMat.emissiveIntensity = 1.15 + Math.sin(elapsed * 5.2) * 0.45;
    }

    // Coffee maker warm brew LED pulse when freshly brewed
    if (this.coffeeLedMat) {
      if (this.coffeeBrewTimer > 0) {
        this.coffeeBrewTimer = Math.max(0, this.coffeeBrewTimer - dt);
        this.coffeeLedMat.emissiveIntensity = 1.6 + Math.sin(elapsed * 14) * 1.1;
      } else {
        this.coffeeLedMat.emissiveIntensity = 0.85 + Math.sin(elapsed * 1.6) * 0.15;
      }
    }

    // Smooth toggleable filing cabinet & desk drawer slide animation
    const lerpRate = Math.min(1, dt * 8);
    for (const drawer of this.animatedDrawers.values()) {
      const targetX = drawer.isOpen ? drawer.baseX + drawer.slideX : drawer.baseX;
      const targetZ = drawer.isOpen ? drawer.baseZ + drawer.slideZ : drawer.baseZ;
      if (Math.abs(drawer.mesh.position.x - targetX) > 0.002) {
        drawer.mesh.position.x += (targetX - drawer.mesh.position.x) * lerpRate;
      }
      if (Math.abs(drawer.mesh.position.z - targetZ) > 0.002) {
        drawer.mesh.position.z += (targetZ - drawer.mesh.position.z) * lerpRate;
      }
    }

    // Smooth pullable/tuckable office chair slide + natural swivel animation
    for (const chair of this.interactiveChairs.values()) {
      const tx = chair.pulled ? chair.pulledX : chair.baseX;
      const tz = chair.pulled ? chair.pulledZ : chair.baseZ;
      const tr = chair.pulled ? chair.pulledRotY : chair.baseRotY;
      if (Math.abs(chair.obj.position.x - tx) > 0.002) {
        chair.obj.position.x += (tx - chair.obj.position.x) * lerpRate;
      }
      if (Math.abs(chair.obj.position.z - tz) > 0.002) {
        chair.obj.position.z += (tz - chair.obj.position.z) * lerpRate;
      }
      if (Math.abs(chair.obj.rotation.y - tr) > 0.002) {
        chair.obj.rotation.y += (tr - chair.obj.rotation.y) * lerpRate;
      }
    }

    // Pulse Server Room accent light red during Overheating Disaster
    if (this.serverAccentLight) {
      if (overheatActive) {
        this.serverAccentLight.color.setHex(0xef4444);
        this.serverAccentLight.intensity = (18 + Math.sin(elapsed * 9.0) * 10) * Math.max(0.45, this.pointLightScale);
      } else {
        this.serverAccentLight.color.setHex(0x38bdf8);
        this.serverAccentLight.intensity = 15 * this.pointLightScale;
      }
    }

    // Highlight active ticket target device beacon, urgent incident target, morning briefing room, and server_cooling during disaster
    for (const [devId, marker] of this.deviceMarkers.entries()) {
      const show =
        devId === activeTargetDeviceId ||
        (urgentDeviceId !== null && devId === urgentDeviceId) ||
        (overheatActive && devId === 'server_cooling') ||
        (briefingActive && devId === 'meeting_tv');
      marker.visible = show;
      if (show) {
        marker.rotation.y = elapsed * 2.4;
        const baseY = (marker.userData.baseY as number | undefined) ?? marker.position.y;
        marker.userData.baseY = baseY;
        marker.position.y = baseY + Math.sin(elapsed * 4.2) * 0.055;
      }
    }
  }

  private updateAtmosphere(dt: number, officeMinute: number): void {
    // Smooth weather blend factors
    const targetRain = this.weather === 'rain' ? 1 : 0;
    const targetOvercast = this.weather === 'overcast' || this.weather === 'rain' ? 1 : 0;
    const wLerp = Math.min(1, dt * 0.9);
    this.rainBlend += (targetRain - this.rainBlend) * wLerp;
    this.overcastBlend += (targetOvercast - this.overcastBlend) * wLerp;

    // Normalized workday progress: 08:00 (480) -> 18:30 (1110)
    const t = Math.max(0, Math.min(1, (officeMinute - 480) / 630));
    // Phase weights: morning (0..0.32), midday (0.32..0.62), late afternoon (0.62..0.85), dusk/overtime (0.85..1.0)
    const isAfternoon = Math.max(0, Math.min(1, (t - 0.56) / 0.28));
    const isDusk = Math.max(0, Math.min(1, (t - 0.80) / 0.20));

    // Exterior window sky tint (morning fresh -> midday bright -> golden afternoon -> twilight blue)
    if (this.windowMat) {
      if (isDusk > 0.01) {
        this.tmpColorA.setHex(0xffcb8c).lerp(this.tmpColorB.setHex(0x4b6b96), isDusk);
      } else if (isAfternoon > 0.01) {
        this.tmpColorA.setHex(0xffffff).lerp(this.tmpColorB.setHex(0xffcb8c), isAfternoon);
      } else {
        const morn = Math.min(1, t / 0.35);
        this.tmpColorA.setHex(0xebf6ff).lerp(this.tmpColorB.setHex(0xffffff), morn);
      }
      if (this.overcastBlend > 0.01) {
        this.tmpColorA.lerp(this.tmpColorB.setHex(0x94a3b8), this.overcastBlend * 0.55);
      }
      this.windowMat.color.copy(this.tmpColorA);
    }

    // Rain streak UV scroll & opacity on exterior windows
    if (this.rainOverlayMat && this.rainOverlayTex) {
      this.rainOverlayMat.opacity = this.rainBlend * 0.52;
      if (this.rainBlend > 0.02) {
        this.rainOverlayTex.offset.y = (this.rainOverlayTex.offset.y + dt * 0.48) % 1;
        this.rainOverlayTex.offset.x = (this.rainOverlayTex.offset.x + dt * 0.07) % 1;
      }
    }

    // Sun directional key light: intensity & warmth shift organically, dampened by overcast/rain/dusk
    if (this.dirKeyLight) {
      const baseIntensity = (1.75 + Math.sin(t * Math.PI) * 0.42) * (1 - isDusk * 0.55);
      const weatherDim = 1 - this.overcastBlend * 0.36;
      this.dirKeyLight.intensity = Math.max(0.55, baseIntensity * weatherDim);

      if (isDusk > 0.05) {
        this.dirKeyLight.color.setHex(0xffc684).lerp(this.tmpColorB.setHex(0x9db8dc), isDusk);
      } else if (isAfternoon > 0.05) {
        this.dirKeyLight.color.setHex(0xffe8c2).lerp(this.tmpColorB.setHex(0xffbe73), isAfternoon);
      } else {
        this.dirKeyLight.color.setHex(0xfff1dc);
      }
      if (this.overcastBlend > 0.05) {
        this.dirKeyLight.color.lerp(this.tmpColorB.setHex(0xdbe7f5), this.overcastBlend * 0.45);
      }
    }

    // Hemisphere ambient fill stays readable and warm (never gloomy or washed out)
    if (this.hemiLight) {
      this.hemiLight.intensity = 1.04 - isDusk * 0.14 - this.overcastBlend * 0.08;
    }

    // Daylight floor pools fade during overcast/rain and turn warm amber in late afternoon
    if (this.daylightPoolMat) {
      this.daylightPoolMat.opacity = Math.max(
        0.015,
        0.105 * (1 - this.overcastBlend * 0.72) * (1 - isDusk * 0.78),
      );
      if (isAfternoon > 0.05) {
        this.daylightPoolMat.color.setHex(0xffe4b5).lerp(this.tmpColorB.setHex(0xffb86b), isAfternoon);
      } else {
        this.daylightPoolMat.color.setHex(0xffe4b5);
      }
    }

    // Interior ceiling LED panels subtly brighten when overcast/rain/dusk so office stays cozy & legible
    if (this.lightPanelMat) {
      this.lightPanelMat.emissiveIntensity = 1.12 + this.overcastBlend * 0.18 + isDusk * 0.24;
    }

    // Gentle interior point light compensation in late afternoon / overcast
    const indoorBoost = 1 + isDusk * 0.18 + this.overcastBlend * 0.08;
    for (const entry of this.pointLights) {
      if (entry.light !== this.serverAccentLight) {
        entry.light.intensity = entry.baseIntensity * this.pointLightScale * indoorBoost;
      }
    }
  }

  private syncWorkstationScreens(devices: DeviceManager, physical: OfficePhysicalSystem): void {
    if (!this.faultScreenMats) return;
    for (const [devId, handle] of this.workstationScreens.entries()) {
      const dev = devices.get(devId);
      const ws = physical.getWorkstation(devId);
      let targetMat: THREE.MeshStandardMaterial = handle.normalMat;

      if (devId === 'marketing_mon_02') {
        const monFixed = dev ? dev.fixed || Boolean(dev.data.signalLocked) : false;
        const monOff = dev ? !dev.data.powerOn : false;
        targetMat = monOff
          ? this.faultScreenMats.off
          : monFixed
            ? handle.normalMat
            : this.faultScreenMats.noSignal;
      } else if (ws) {
        const powered = physical.isPcPowered(devId, devices);
        const dispOk = physical.isDisplayWorking(devId, devices);
        const netUp = physical.isPcNetworkUp(devId, devices);
        if (!powered || !ws.monitorPowerOn) {
          targetMat = this.faultScreenMats.off;
        } else if (!dispOk) {
          targetMat = this.faultScreenMats.noSignal;
        } else if (!netUp || (dev && dev.ticketId && !dev.fixed && !dev.escalated)) {
          targetMat = this.faultScreenMats.error;
        }
      }

      if (handle.mesh.material !== targetMat) {
        handle.mesh.material = targetMat;
      }
    }
  }

  resize(camera: THREE.PerspectiveCamera): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  render(camera: THREE.PerspectiveCamera): void {
    if (this.renderer.shadowMap.enabled) {
      this.shadowFrameCounter++;
      if (this.shadowFrameCounter % this.shadowUpdateInterval === 0) {
        this.renderer.shadowMap.needsUpdate = true;
      }
    }
    this.renderer.render(this.scene, camera);
  }

  getRenderMetrics(): { drawCalls: number; triangles: number; geometries: number; textures: number } {
    const info = this.renderer.info;
    return {
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
    };
  }

  dispose(): void {
    this.renderer.dispose();
  }
}

