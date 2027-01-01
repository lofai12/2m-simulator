import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { CollisionWorld } from './collision';
import { DecoupledColliderManager } from './hardware/device-colliders';
import { getOfficeTexturePack } from './textures';
import type { Interactable, LocalizedText } from './types';

export interface LoadedModels {
  workstation: THREE.Group;
  chair: THREE.Group;
  printer: THREE.Group;
  serverRack: THREE.Group;
  acUnit: THREE.Group;
}

export async function loadOfficeModels(): Promise<LoadedModels> {
  const loader = new GLTFLoader();
  const pack = getOfficeTexturePack();
  const tmpBox = new THREE.Box3();
  const tmpSize = new THREE.Vector3();

  const load = async (url: string, allowShadows = true): Promise<THREE.Group> => {
    const gltf = await loader.loadAsync(url);
    gltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.frustumCulled = true;
        // Only cast shadows from major structural silhouettes; skip small parts & chairs
        if (allowShadows && m.geometry) {
          if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
          if (m.geometry.boundingBox) {
            tmpBox.copy(m.geometry.boundingBox);
            tmpBox.getSize(tmpSize);
            const maxDim = Math.max(tmpSize.x, tmpSize.y, tmpSize.z);
            m.castShadow = maxDim >= 0.55 && m.name !== 'Keyboard';
          } else {
            m.castShadow = true;
          }
        } else {
          m.castShadow = false;
        }
        m.receiveShadow = true;
        const mat = m.material as THREE.MeshStandardMaterial | undefined;
        if (mat && mat.isMeshStandardMaterial) {
          if (mat.name === 'DeskWood') {
            mat.map = pack.woodLight;
            mat.bumpMap = pack.woodBump;
            mat.bumpScale = 0.008;
            mat.color.setHex(0xffffff);
            mat.roughness = 0.50;
            mat.needsUpdate = true;
          } else if (mat.name === 'ChairFabric') {
            mat.map = pack.chairFabric;
            mat.bumpMap = pack.carpetBump;
            mat.bumpScale = 0.006;
            mat.color.setHex(0xffffff);
            mat.roughness = 0.86;
            mat.needsUpdate = true;
          } else if (mat.name === 'ChairMesh') {
            mat.map = pack.chairLeather;
            mat.color.setHex(0xffffff);
            mat.roughness = 0.56;
            mat.needsUpdate = true;
          } else if (mat.name === 'RackSteel' || mat.name === 'ServerBlade') {
            mat.map = mat.name === 'ServerBlade' ? pack.serverMesh : pack.brushedMetal;
            mat.bumpMap = pack.metalBump;
            mat.bumpScale = 0.006;
            mat.roughness = 0.40;
            mat.metalness = 0.74;
            mat.needsUpdate = true;
          } else if (mat.name === 'PCCase' || mat.name === 'DarkMetal') {
            mat.map = pack.brushedMetal;
            mat.bumpMap = pack.metalBump;
            mat.bumpScale = 0.005;
            mat.roughness = 0.42;
            mat.metalness = 0.65;
            mat.needsUpdate = true;
          } else if (m.name === 'Keyboard') {
            mat.map = pack.keyboardKeys;
            mat.color.setHex(0xffffff);
            mat.roughness = 0.48;
            mat.needsUpdate = true;
          }
        }
      }
    });
    return gltf.scene;
  };

  const [workstation, chair, printer, serverRack, acUnit] = await Promise.all([
    load('assets/models/workstation.glb', true),
    load('assets/models/office_chair.glb', false),
    load('assets/models/printer_mfp.glb', true),
    load('assets/models/server_rack.glb', true),
    load('assets/models/ac_unit.glb', false),
  ]);

  return { workstation, chair, printer, serverRack, acUnit };
}

export interface DetailCullItem {
  obj: THREE.Object3D;
  x: number;
  z: number;
}

export interface InteractiveLampHandle {
  shadeMat: THREE.MeshStandardMaterial;
  bulbMat: THREE.MeshStandardMaterial;
  on: boolean;
}

export interface AnimatedDrawerHandle {
  mesh: THREE.Mesh;
  baseX: number;
  baseZ: number;
  slideX: number;
  slideZ: number;
  isOpen: boolean;
  openTimer: number;
}

export interface InteractiveChairHandle {
  obj: THREE.Object3D;
  baseX: number;
  baseZ: number;
  pulledX: number;
  pulledZ: number;
  baseRotY: number;
  pulledRotY: number;
  pulled: boolean;
}

export interface WorkstationScreenHandle {
  mesh: THREE.Mesh;
  normalMat: THREE.MeshStandardMaterial;
}

export interface FaultScreenMats {
  off: THREE.MeshStandardMaterial;
  noSignal: THREE.MeshStandardMaterial;
  error: THREE.MeshStandardMaterial;
}

export interface DecorBuildResult {
  group: THREE.Group;
  interactables: Interactable[];
  deviceMarkers: Map<string, THREE.Mesh>;
  textures: THREE.Texture[];
  serverLedMat: THREE.MeshStandardMaterial;
  itScreenMat: THREE.MeshStandardMaterial;
  coffeeLedMat: THREE.MeshStandardMaterial;
  toggleableLamps: Map<string, InteractiveLampHandle>;
  animatedDrawers: Map<string, AnimatedDrawerHandle>;
  interactiveChairs: Map<string, InteractiveChairHandle>;
  workstationScreens: Map<string, WorkstationScreenHandle>;
  faultScreenMats: FaultScreenMats;
  cullableDetails: DetailCullItem[];
  instancedDetails: THREE.InstancedMesh[];
}

type ScreenStyle = 'servicedesk' | 'terminal' | 'finance' | 'hrd' | 'marketing' | 'supervisor';
type ChairTone = 'teal' | 'navy' | 'sage' | 'terracotta' | 'espresso';

interface DeskPlacement {
  x: number;
  z: number;
  rotY: number;
  screenStyle?: ScreenStyle;
  brokenScreen?: boolean;
  chairTone?: ChairTone;
}

function makeMonitorScreenTexture(style: ScreenStyle): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  if (style === 'servicedesk') {
    ctx.fillStyle = '#081224';
    ctx.fillRect(0, 0, 256, 144);
    ctx.fillStyle = '#0f2744';
    ctx.fillRect(0, 0, 256, 22);
    ctx.fillStyle = '#2dd4bf';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('SERVICEDESK PRO • IT QUEUE', 8, 15);
    const rows = [
      ['#38bdf8', 0.85],
      ['#f59e0b', 0.65],
      ['#22c55e', 0.92],
      ['#ef4444', 0.55],
    ] as const;
    rows.forEach(([col, pct], i) => {
      ctx.fillStyle = '#152238';
      ctx.fillRect(8, 28 + i * 26, 148, 20);
      ctx.fillStyle = col;
      ctx.fillRect(12, 33 + i * 26, Math.floor(110 * pct), 10);
    });
    // Right SLA chart box
    ctx.fillStyle = '#102036';
    ctx.fillRect(164, 28, 84, 102);
    ctx.strokeStyle = '#14b8a6';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(206, 78, 24, -Math.PI / 2, Math.PI * 1.15);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('94%', 194, 82);
  } else if (style === 'terminal') {
    ctx.fillStyle = '#040b14';
    ctx.fillRect(0, 0, 256, 144);
    ctx.fillStyle = '#10b981';
    ctx.font = '10px monospace';
    ctx.fillText('$ ping 10.10.0.1 -t', 8, 18);
    ctx.fillText('Reply: bytes=32 time=1ms', 8, 34);
    ctx.fillText('SW-01 VLAN20: UP 1000Mb', 8, 50);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('FW-LOG: 0 THREATS', 8, 66);
    // Live network graph
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const pts = [118, 104, 110, 92, 96, 84, 100, 88, 94, 80, 90];
    pts.forEach((y, i) => {
      const x = 10 + i * 23;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  } else if (style === 'finance') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 144);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 0, 256, 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText('LAPORAN Q4 FINANCE.XLSX', 8, 14);
    // Spreadsheet grid
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    for (let r = 0; r < 6; r++) {
      ctx.strokeRect(8, 26 + r * 18, 140, 18);
      ctx.fillStyle = r % 2 === 0 ? '#e2e8f0' : '#f8fafc';
      ctx.fillRect(9, 27 + r * 18, 138, 16);
      ctx.fillStyle = '#334155';
      ctx.fillRect(14, 32 + r * 18, 50 + (r % 3) * 18, 5);
    }
    // Bar chart
    const bars = [42, 68, 54, 86, 74];
    bars.forEach((h, i) => {
      ctx.fillStyle = i === 3 ? '#0284c7' : '#38bdf8';
      ctx.fillRect(160 + i * 17, 130 - h, 12, h);
    });
  } else if (style === 'hrd') {
    ctx.fillStyle = '#f5f3ff';
    ctx.fillRect(0, 0, 256, 144);
    ctx.fillStyle = '#6d28d9';
    ctx.fillRect(0, 0, 256, 20);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText('PORTAL HRD & REKRUTMEN', 8, 14);
    for (let c = 0; c < 3; c++) {
      ctx.fillStyle = '#ede9fe';
      ctx.fillRect(8 + c * 82, 28, 76, 108);
      ctx.fillStyle = '#7c3aed';
      ctx.fillRect(14 + c * 82, 34, 64, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(14 + c * 82, 50, 64, 24);
      ctx.fillRect(14 + c * 82, 80, 64, 24);
    }
  } else if (style === 'marketing') {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, 256, 144);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, 256, 18);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText('CAMPAIGN STUDIO • Q4', 8, 13);
    // Artboard mockup
    const g = ctx.createLinearGradient(16, 28, 155, 126);
    g.addColorStop(0, '#ec4899');
    g.addColorStop(1, '#f59e0b');
    ctx.fillStyle = g;
    ctx.fillRect(16, 28, 140, 100);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('PROMO Q4', 44, 82);
    // Swatches
    const sw = ['#ec4899', '#f59e0b', '#14b8a6', '#38bdf8'];
    sw.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(172, 28 + i * 26, 70, 18);
    });
  } else {
    // Supervisor KPI dashboard
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 144);
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(0, 0, 256, 18);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText('EXECUTIVE KPI & SLA', 8, 13);
    const cols = ['#22c55e', '#38bdf8', '#f59e0b', '#a78bfa'];
    cols.forEach((c, i) => {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(10 + i * 60, 28, 54, 42);
      ctx.fillStyle = c;
      ctx.fillRect(16 + i * 60, 48, 42, 12);
    });
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(10, 78, 236, 56);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(20, 122);
    ctx.lineTo(75, 104);
    ctx.lineTo(130, 110);
    ctx.lineTo(185, 92);
    ctx.lineTo(235, 86);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFaultScreenTexture(kind: 'noSignal' | 'error'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;
  if (kind === 'noSignal') {
    ctx.fillStyle = '#07142b';
    ctx.fillRect(0, 0, 256, 144);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(34, 38, 188, 68);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('NO SIGNAL', 128, 68);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.fillText('CHECK HDMI / DP CABLE', 128, 92);
  } else {
    ctx.fillStyle = '#0f2b5b';
    ctx.fillRect(0, 0, 256, 144);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(':(', 20, 42);
    ctx.font = 'bold 11px monospace';
    ctx.fillText('SYSTEM / NETWORK FAULT', 20, 68);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '10px monospace';
    ctx.fillText('ERR: LINK_DOWN / CHECK IT', 20, 90);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('Waiting for IT Support...', 20, 114);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeItWhiteboardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('TOPOLOGI JARINGAN & SOP IT SUPPORT', 20, 30);
  ctx.fillStyle = '#0d9488';
  ctx.fillRect(20, 38, 472, 3);

  // Topology diagram boxes
  const boxes = [
    { x: 24, y: 62, w: 96, h: 40, label: 'ISP FIBER', col: '#0284c7' },
    { x: 155, y: 62, w: 112, h: 40, label: 'CORE SW-01', col: '#0d9488' },
    { x: 310, y: 50, w: 170, h: 28, label: 'VLAN 10: FINANCE', col: '#2563eb' },
    { x: 310, y: 86, w: 170, h: 28, label: 'VLAN 20: MARKETING', col: '#d97706' },
    { x: 310, y: 122, w: 170, h: 28, label: 'VLAN 30: HRD/OPS', col: '#7c3aed' },
  ];
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(120, 82);
  ctx.lineTo(155, 82);
  ctx.moveTo(267, 82);
  ctx.lineTo(310, 64);
  ctx.moveTo(267, 82);
  ctx.lineTo(310, 100);
  ctx.moveTo(267, 82);
  ctx.lineTo(310, 136);
  ctx.stroke();

  for (const b of boxes) {
    ctx.fillStyle = b.col;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(b.label, b.x + 8, b.y + b.h / 2 + 4);
  }

  // T568B reminder strip
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('T568B: P-O | ORG | P-H | BIR | P-B | HIJ | P-C | COK', 24, 186);
  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('K3: GANGGUAN LISTRIK TEGANGAN TINGGI / FREON AC -> ESKALASI FACILITY!', 24, 222);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMeetingTvTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 288;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 288);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, '#1e3a5f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 288);

  ctx.fillStyle = '#14b8a6';
  ctx.fillRect(0, 0, 512, 10);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('PT NUSANTARA DIGITAL CORP', 28, 54);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('EVALUASI KINERJA & TARGET KAMPANYE Q4', 28, 86);

  // Chart area
  const vals = [72, 95, 118, 146, 165];
  const labels = ['JUL', 'AGS', 'SEP', 'OKT', 'NOV'];
  vals.forEach((v, i) => {
    ctx.fillStyle = i === 4 ? '#22c55e' : '#38bdf8';
    ctx.fillRect(36 + i * 54, 250 - v, 34, v);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(labels[i], 38 + i * 54, 268);
  });

  // KPI cards on right
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(326, 112, 158, 60);
  ctx.fillRect(326, 184, 158, 60);
  ctx.fillStyle = '#2dd4bf';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('99.4% SLA', 342, 146);
  ctx.fillStyle = '#fbbf24';
  ctx.fillText('+28% GROWTH', 342, 218);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeServerSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, 244, 116);
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PERINGATAN', 128, 46);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('KHUSUS TIM IT SUPPORT', 128, 78);
  ctx.fillText('SUHU RUANG 19°C', 128, 102);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCertificateTexture(title: string, subtitle: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fcf8ee';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 176);
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, 224, 160);
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 128, 66);
  ctx.fillStyle = '#475569';
  ctx.font = '12px sans-serif';
  ctx.fillText(subtitle, 128, 94);
  ctx.fillStyle = accentHex;
  ctx.fillRect(58, 112, 140, 3);
  // Gold seal
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(204, 144, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(204, 144, 10, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMarketingSwatchTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#c49a6c';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#442b16';
  ctx.lineWidth = 12;
  ctx.strokeRect(0, 0, 512, 256);

  // Campaign poster left
  const g1 = ctx.createLinearGradient(24, 24, 176, 228);
  g1.addColorStop(0, '#e11d48');
  g1.addColorStop(1, '#f59e0b');
  ctx.fillStyle = g1;
  ctx.fillRect(24, 24, 152, 204);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('NUSANTARA', 36, 76);
  ctx.fillText('FEST Q4', 36, 104);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('LAUNCH NOV 15', 36, 140);

  // Brand Color Swatches center
  const swatches = [
    ['#0d9488', 'TEAL'],
    ['#ea580c', 'CORAL'],
    ['#eab308', 'AMBER'],
    ['#2563eb', 'COBALT'],
    ['#db2777', 'BERRY'],
    ['#15803d', 'LEAF'],
  ] as const;
  swatches.forEach(([hex, name], i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const sx = 196 + col * 98;
    const sy = 26 + row * 106;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(sx, sy, 86, 94);
    ctx.fillStyle = hex;
    ctx.fillRect(sx + 6, sy + 6, 74, 58);
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(name, sx + 10, sy + 82);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeEaselRoadmapTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fcfbf7';
  ctx.fillRect(0, 0, 256, 320);
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(16, 16, 224, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('AGENDA RAPAT & SLA', 28, 39);
  const items = [
    ['#2563eb', '1. Audit Jaringan & Wi-Fi'],
    ['#d97706', '2. Upgrade NAS Marketing'],
    ['#16a34a', '3. Target SLA > 95%'],
    ['#dc2626', '4. Cek Suhu Ruang Server'],
  ] as const;
  items.forEach(([col, txt], i) => {
    ctx.fillStyle = col;
    ctx.fillRect(20, 74 + i * 54, 10, 32);
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(txt, 38, 95 + i * 54);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(20, 114 + i * 54, 216, 2);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildOfficeDecor(
  models: LoadedModels,
  collision: CollisionWorld,
): DecorBuildResult {
  const group = new THREE.Group();
  group.name = 'OfficeDecor';
  const interactables: Interactable[] = [];
  const deviceMarkers = new Map<string, THREE.Mesh>();
  const textures: THREE.Texture[] = [];
  const cullableDetails: DetailCullItem[] = [];
  const instancedDetails: THREE.InstancedMesh[] = [];
  const toggleableLamps = new Map<string, InteractiveLampHandle>();
  const animatedDrawers = new Map<string, AnimatedDrawerHandle>();
  const interactiveChairs = new Map<string, InteractiveChairHandle>();
  const workstationScreens = new Map<string, WorkstationScreenHandle>();
  const deviceColliders = new DecoupledColliderManager();
  group.add(deviceColliders.proxyGroup);

  const registerInteractiveChair = (
    propId: string,
    labelLoc: LocalizedText,
    chairObj: THREE.Object3D,
    baseX: number,
    baseZ: number,
    baseRotY: number,
    pullDirX: number,
    pullDirZ: number,
  ) => {
    const pulledX = baseX + pullDirX * 0.42;
    const pulledZ = baseZ + pullDirZ * 0.42;
    const pulledRotY = baseRotY + 0.32;
    interactiveChairs.set(propId, {
      obj: chairObj,
      baseX,
      baseZ,
      pulledX,
      pulledZ,
      baseRotY,
      pulledRotY,
      pulled: false,
    });
    deviceColliders.registerDevice(
      {
        id: `int_${propId}`,
        targetId: propId,
        label: labelLoc.en,
        labelLoc,
        actionText: 'Pull / Push Chair',
        actionKey: 'act_toggle_chair',
        x: baseX,
        z: baseZ,
        proxySize: [0.58, 0.96, 0.58],
        proxyCenterY: 0.48,
        maxDistance: 2.6,
      },
      collision,
      interactables,
      chairObj,
    );
  };

  const deskPlacements: DeskPlacement[] = [];
  let wsCounter = 0;

  const pack = getOfficeTexturePack();
  const woodMat = new THREE.MeshStandardMaterial({ map: pack.woodLight, bumpMap: pack.woodBump, bumpScale: 0.009, color: 0xffffff, roughness: 0.50 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ map: pack.woodDark, bumpMap: pack.woodBump, bumpScale: 0.01, color: 0xffffff, roughness: 0.46 });
  const steelMat = new THREE.MeshStandardMaterial({ map: pack.brushedMetal, bumpMap: pack.metalBump, bumpScale: 0.007, color: 0x475569, roughness: 0.34, metalness: 0.76 });
  const chromeMat = new THREE.MeshStandardMaterial({ map: pack.brushedMetal, color: 0xdbe4ee, roughness: 0.18, metalness: 0.88 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a24c, roughness: 0.28, metalness: 0.82 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.38 });
  const tealMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.42 });
  const blueCableMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.48 });
  const yellowCableMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.48 });
  const cabMat = new THREE.MeshStandardMaterial({ map: pack.brushedMetal, bumpMap: pack.metalBump, bumpScale: 0.006, color: 0x64748b, roughness: 0.40, metalness: 0.52 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ map: pack.brushedMetal, bumpMap: pack.metalBump, bumpScale: 0.006, color: 0x1e293b, roughness: 0.42, metalness: 0.66 });
  const whitePlasticMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.32 });
  const glassDarkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.4 });
  const serverLedMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  // 5 shared department-colored ergonomic chair fabrics (warm, colorful corporate variety!)
  const chairMats: Record<ChairTone, THREE.MeshStandardMaterial> = {
    teal: new THREE.MeshStandardMaterial({ map: pack.chairFabric, bumpMap: pack.carpetBump, bumpScale: 0.006, color: 0x2ba89e, roughness: 0.84 }),
    navy: new THREE.MeshStandardMaterial({ map: pack.chairFabric, bumpMap: pack.carpetBump, bumpScale: 0.006, color: 0x3b68b8, roughness: 0.84 }),
    sage: new THREE.MeshStandardMaterial({ map: pack.chairFabric, bumpMap: pack.carpetBump, bumpScale: 0.006, color: 0x4d9468, roughness: 0.84 }),
    terracotta: new THREE.MeshStandardMaterial({ map: pack.chairFabric, bumpMap: pack.carpetBump, bumpScale: 0.006, color: 0xd96b38, roughness: 0.84 }),
    espresso: new THREE.MeshStandardMaterial({ map: pack.chairLeather, color: 0x5c4333, roughness: 0.54 }),
  };

  const tintChair = (chairObj: THREE.Object3D, tone: ChairTone) => {
    const targetMat = chairMats[tone];
    chairObj.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        const mat = m.material as THREE.MeshStandardMaterial | undefined;
        if (mat && (mat.name === 'ChairFabric' || mat.name === 'ChairMesh')) {
          m.material = targetMat;
        }
      }
    });
  };

  // Pre-build 6 realistic monitor screen materials with soft emissive glow & subtle glass reflection
  const makeScreenMat = (style: ScreenStyle) => {
    const tex = makeMonitorScreenTexture(style);
    textures.push(tex);
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: 0xffffff,
      emissiveMap: tex,
      emissiveIntensity: 0.66,
      roughness: 0.16,
      metalness: 0.08,
    });
  };
  const screenMats: Record<ScreenStyle, THREE.MeshStandardMaterial> = {
    servicedesk: makeScreenMat('servicedesk'),
    terminal: makeScreenMat('terminal'),
    finance: makeScreenMat('finance'),
    hrd: makeScreenMat('hrd'),
    marketing: makeScreenMat('marketing'),
    supervisor: makeScreenMat('supervisor'),
  };

  const noSigTex = makeFaultScreenTexture('noSignal');
  const errTex = makeFaultScreenTexture('error');
  textures.push(noSigTex, errTex);
  const faultScreenMats: FaultScreenMats = {
    off: new THREE.MeshStandardMaterial({
      color: 0x0b1120,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.14,
      metalness: 0.15,
    }),
    noSignal: new THREE.MeshStandardMaterial({
      map: noSigTex,
      emissive: 0xffffff,
      emissiveMap: noSigTex,
      emissiveIntensity: 0.55,
      roughness: 0.16,
      metalness: 0.08,
    }),
    error: new THREE.MeshStandardMaterial({
      map: errTex,
      emissive: 0xffffff,
      emissiveMap: errTex,
      emissiveIntensity: 0.62,
      roughness: 0.16,
      metalness: 0.08,
    }),
  };

  const addBeacon = (deviceId: string, x: number, y: number, z: number) => {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      emissive: 0x14b8a6,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mat);
    marker.position.set(x, y, z);
    marker.userData.baseY = y;
    marker.visible = false;
    group.add(marker);
    deviceMarkers.set(deviceId, marker);
  };

  const addInteractiveDeskLamp = (
    propId: string,
    labelLoc: LocalizedText,
    x: number,
    y: number,
    z: number,
    rotY = 0,
    initialOn = true,
  ) => {
    const lamp = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.024, 12), brassMat);
    base.position.y = 0.012;
    const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.28, 8), darkMetalMat);
    arm1.position.set(0, 0.14, -0.02);
    arm1.rotation.x = -0.18;
    const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.01, 0.22, 8), brassMat);
    arm2.position.set(0, 0.30, 0.04);
    arm2.rotation.x = 0.72;
    const shadeMat = new THREE.MeshStandardMaterial({
      color: 0x1f2937,
      emissive: 0xffb347,
      emissiveIntensity: initialOn ? 0.35 : 0.0,
      roughness: 0.32,
      metalness: 0.55,
    });
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.11, 14, 1, false), shadeMat);
    shade.position.set(0, 0.34, 0.12);
    shade.rotation.x = 0.22;
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff3d1,
      emissive: 0xffc86b,
      emissiveIntensity: initialOn ? 2.1 : 0.04,
      roughness: 0.15,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), bulbMat);
    bulb.position.set(0, 0.295, 0.125);
    lamp.add(base, arm1, arm2, shade, bulb);
    lamp.position.set(x, y, z);
    lamp.rotation.y = rotY;
    group.add(lamp);

    toggleableLamps.set(propId, { shadeMat, bulbMat, on: initialOn });

    deviceColliders.registerDevice(
      {
        id: `int_${propId}`,
        targetId: propId,
        label: labelLoc.en,
        labelLoc,
        actionText: 'Toggle Desk Lamp',
        actionKey: 'act_toggle_lamp',
        x,
        z,
        proxySize: [0.32, 0.48, 0.32],
        proxyCenterY: y + 0.22,
        maxDistance: 2.6,
      },
      collision,
      interactables,
      lamp,
    );
  };

  const screenGeo = new THREE.PlaneGeometry(0.51, 0.28);

  const wornDeskWoodMat = new THREE.MeshStandardMaterial({
    map: pack.woodWorn,
    bumpMap: pack.woodBump,
    bumpScale: 0.011,
    color: 0xffffff,
    roughness: 0.62,
  });

  const deskMatColors: Record<ChairTone, number> = {
    teal: 0x0f4c5c,
    navy: 0x1e3a5f,
    sage: 0x2d4f3e,
    terracotta: 0x7c3825,
    espresso: 0x2e211b,
  };
  const deskMatMats: Record<ChairTone, THREE.MeshStandardMaterial> = {
    teal: new THREE.MeshStandardMaterial({ color: deskMatColors.teal, roughness: 0.78 }),
    navy: new THREE.MeshStandardMaterial({ color: deskMatColors.navy, roughness: 0.78 }),
    sage: new THREE.MeshStandardMaterial({ color: deskMatColors.sage, roughness: 0.78 }),
    terracotta: new THREE.MeshStandardMaterial({ color: deskMatColors.terracotta, roughness: 0.78 }),
    espresso: new THREE.MeshStandardMaterial({ color: deskMatColors.espresso, roughness: 0.72 }),
  };

  const placeWorkstation = (
    x: number,
    z: number,
    rotY: number,
    opts?: {
      interactive?: {
        id: string;
        label: string;
        labelLoc: LocalizedText;
        actionKey: string;
        targetId: string;
      };
      chairJitter?: number;
      screenStyle?: ScreenStyle;
      brokenScreen?: boolean;
      chairTone?: ChairTone;
      walnutDesk?: boolean;
      dualMonitor?: boolean;
      interactiveChair?: { propId: string; labelLoc: LocalizedText };
      interactiveDrawer?: { propId: string; labelLoc: LocalizedText };
    },
  ) => {
    wsCounter++;
    const tone: ChairTone =
      opts?.chairTone ??
      (opts?.screenStyle === 'servicedesk' || opts?.screenStyle === 'terminal'
        ? 'teal'
        : opts?.screenStyle === 'hrd'
          ? 'sage'
          : opts?.screenStyle === 'marketing'
            ? 'terracotta'
            : opts?.screenStyle === 'supervisor'
              ? 'espresso'
              : 'navy');

    const desk = models.workstation.clone(true);
    desk.position.set(x, 0, z);
    desk.rotation.y = rotY;
    // Wood finish variation: rich walnut for executive, weathered teak on every 3rd desk
    if (opts?.walnutDesk || wsCounter % 3 === 0) {
      const targetWood = opts?.walnutDesk ? darkWoodMat : wornDeskWoodMat;
      desk.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          const mat = m.material as THREE.MeshStandardMaterial | undefined;
          if (mat && mat.name === 'DeskWood') {
            m.material = targetWood;
          }
        }
      });
    }
    group.add(desk);

    // Colored desk mat / blotter under keyboard & mouse for warmth & tactile realism
    const matPad = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.006, 0.34), deskMatMats[tone]);
    matPad.position.set(-0.04, 0.754, 0.14);
    desk.add(matPad);

    // Attach realistic textured monitor screen directly onto EVERY workstation (reacts to live hardware/ticket faults)
    const normalMat = screenMats[opts?.screenStyle ?? 'finance'];
    const initialScrMat = opts?.brokenScreen ? faultScreenMats.noSignal : normalMat;
    const scr = new THREE.Mesh(screenGeo, initialScrMat);
    scr.position.set(-0.05, 1.03, -0.124);
    desk.add(scr);
    if (opts?.interactive?.targetId && opts.interactive.targetId !== 'it_workstation') {
      workstationScreens.set(opts.interactive.targetId, { mesh: scr, normalMat });
    }

    // Secondary angled monitor for creative studio / dual-monitor workstations (Marketing & IT)
    if (opts?.dualMonitor) {
      const mon2 = new THREE.Group();
      const bezel2 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.024), darkMetalMat);
      const stand2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.04), steelMat);
      stand2.position.set(0, -0.18, -0.02);
      const foot2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.015, 0.12), darkMetalMat);
      foot2.position.set(0, -0.26, -0.01);
      const scr2 = new THREE.Mesh(
        new THREE.PlaneGeometry(0.43, 0.25),
        screenMats[opts.screenStyle === 'marketing' ? 'marketing' : 'terminal'],
      );
      scr2.position.set(0, 0, 0.014);
      mon2.add(bezel2, stand2, foot2, scr2);
      mon2.position.set(-0.50, 1.02, -0.06);
      mon2.rotation.y = 0.34;
      desk.add(mon2);
    }

    // Optional tactile openable under-desk drawer (IT Support, Supervisor, etc.)
    if (opts?.interactiveDrawer) {
      const drwMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.06), opts.walnutDesk ? darkWoodMat : steelMat);
      const drwHandle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.024), chromeMat);
      drwHandle.position.set(0, 0, 0.036);
      drwMesh.add(drwHandle);
      const localOff = new THREE.Vector3(0.44, 0.56, 0.33).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
      const slideVec = new THREE.Vector3(0, 0, 0.24).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
      const dx = x + localOff.x;
      const dz = z + localOff.z;
      drwMesh.position.set(dx, 0.56, dz);
      drwMesh.rotation.y = rotY;
      group.add(drwMesh);
      animatedDrawers.set(opts.interactiveDrawer.propId, {
        mesh: drwMesh,
        baseX: dx,
        baseZ: dz,
        slideX: slideVec.x,
        slideZ: slideVec.z,
        isOpen: false,
        openTimer: 0,
      });
      deviceColliders.registerDevice(
        {
          id: `int_${opts.interactiveDrawer.propId}`,
          targetId: opts.interactiveDrawer.propId,
          label: opts.interactiveDrawer.labelLoc.en,
          labelLoc: opts.interactiveDrawer.labelLoc,
          actionText: 'Open / Close Drawer',
          actionKey: 'act_open_drawer',
          x: dx,
          z: dz,
          rotY,
          proxySize: [0.46, 0.28, 0.24],
          proxyCenterY: 0.56,
          maxDistance: 2.5,
        },
        collision,
        interactables,
        drwMesh,
      );
    }

    const jitter = opts?.chairJitter ?? ((wsCounter % 3) - 1) * 0.14;
    const chairLocal = new THREE.Vector3(jitter * 0.45, 0, 0.72).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      rotY,
    );
    const chairX = x + chairLocal.x;
    const chairZ = z + chairLocal.z;

    const chair = models.chair.clone(true);
    tintChair(chair, tone);
    chair.position.set(chairX, 0, chairZ);
    const chairRotY = rotY + Math.PI + jitter;
    chair.rotation.y = chairRotY;
    group.add(chair);

    if (opts?.interactiveChair) {
      const pullDir = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
      registerInteractiveChair(
        opts.interactiveChair.propId,
        opts.interactiveChair.labelLoc,
        chair,
        chairX,
        chairZ,
        chairRotY,
        pullDir.x,
        pullDir.z,
      );
    }

    collision.addWorkstation(x, z, rotY, chairX, chairZ, `ws_${wsCounter}`);

    deskPlacements.push({
      x,
      z,
      rotY,
      screenStyle: opts?.screenStyle,
      brokenScreen: opts?.brokenScreen,
      chairTone: tone,
    });

    if (opts?.interactive) {
      deviceColliders.registerDevice(
        {
          id: opts.interactive.id,
          targetId: opts.interactive.targetId,
          label: opts.interactive.label,
          labelLoc: opts.interactive.labelLoc,
          actionText: opts.interactive.label,
          actionKey: opts.interactive.actionKey,
          x,
          z,
          rotY,
          proxySize: [1.56, 1.32, 0.86],
          proxyCenterY: 0.68,
          maxDistance: 3.15,
        },
        collision,
        interactables,
        desk,
      );
      addBeacon(opts.interactive.targetId, x, 1.56, z);
    }
  };

  const binderPositions: Array<{ x: number; y: number; z: number; rotY: number; color: number }> = [];
  const addArchiveRack = (x: number, z: number, rotY: number, width = 1.6) => {
    const rack = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(width, 1.82, 0.44), darkMetalMat);
    frame.position.y = 0.91;
    frame.receiveShadow = true;
    rack.add(frame);

    for (const sy of [0.35, 0.85, 1.35]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(width - 0.08, 0.04, 0.42), woodMat);
      shelf.position.set(0, sy, 0.02);
      rack.add(shelf);
    }

    rack.position.set(x, 0, z);
    rack.rotation.y = rotY;
    group.add(rack);
    collision.addRotatedBox(x, z, width / 2 + 0.04, 0.26, rotY, 'archive_rack');

    const colors = [0x2563eb, 0xdc2626, 0x059669, 0xd97706, 0x7c3aed, 0x0284c7];
    const cols = Math.floor((width - 0.24) / 0.14);
    for (const sy of [0.51, 1.01, 1.51]) {
      for (let i = 0; i < cols; i++) {
        const lx = -((cols - 1) * 0.13) / 2 + i * 0.13;
        const off = new THREE.Vector3(lx, 0, 0.16).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
        binderPositions.push({
          x: x + off.x,
          y: sy,
          z: z + off.z,
          rotY,
          color: colors[(i + Math.round(sy * 10)) % colors.length],
        });
      }
    }
  };

  // === 1. IT SUPPORT ROOM (HUB) ===
  placeWorkstation(-11.5, -8.5, 0, {
    interactive: {
      id: 'int_it_desk',
      label: 'IT Support Ticketing Workstation',
      labelLoc: { id: 'Workstation Tiket IT (ServiceDesk Pro)', en: 'IT Support Ticketing Workstation' },
      actionKey: 'act_open_ticketing',
      targetId: 'it_workstation',
    },
    chairJitter: 0.08,
    screenStyle: 'servicedesk',
    interactiveChair: {
      propId: 'prop_chair_it',
      labelLoc: { id: 'Kursi Kerja IT Support', en: 'IT Support Desk Chair', ja: 'ITデスクチェア', zh: 'IT 办公椅' },
    },
    interactiveDrawer: {
      propId: 'prop_it_desk_drawer',
      labelLoc: { id: 'Laci Meja IT Support', en: 'IT Desk Utility Drawer', ja: 'IT机の引き出し', zh: 'IT 办公桌抽屉' },
    },
  });

  // Second IT Support Tech Workstation (Mas Bagas)
  placeWorkstation(-8.1, -5.8, -Math.PI / 2, {
    chairJitter: -0.15,
    screenStyle: 'terminal',
  });

  // Technician Crimping & Tool Workbench along west wall (-15.0, -7.2)
  const benchGroup = new THREE.Group();
  const esdMatMat = new THREE.MeshStandardMaterial({ map: pack.esdMat, roughness: 0.72, metalness: 0.05 });
  const rubberMat = new THREE.MeshStandardMaterial({ map: pack.rubberGrip, color: 0xffffff, roughness: 0.85 });
  const pcbGreenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.35, metalness: 0.25 });

  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 2.24), woodMat);
  benchTop.position.set(0, 0.82, 0);
  benchTop.receiveShadow = true;
  benchGroup.add(benchTop);
  // Anti-static ESD Workbench Mat
  const esdPad = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.008, 1.42), esdMatMat);
  esdPad.position.set(0.04, 0.854, -0.05);
  benchGroup.add(esdPad);
  for (const dz of [-0.95, 0.95]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.8, 0.075), steelMat);
    leg.position.set(0, 0.4, dz);
    benchGroup.add(leg);
  }
  const lowerShelf = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.035, 1.88), steelMat);
  lowerShelf.position.set(0, 0.22, 0);
  benchGroup.add(lowerShelf);

  // Detailed RJ45 Ratcheting Crimping Tool (dual rubber handles + steel jaw head)
  const crimperGrp = new THREE.Group();
  const crimpHead = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.035, 0.11), darkMetalMat);
  crimpHead.position.set(0, 0, -0.08);
  const crimpHandleL = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.024, 0.21), orangeMat);
  crimpHandleL.position.set(-0.035, 0, 0.06);
  crimpHandleL.rotation.y = 0.16;
  const crimpHandleR = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.024, 0.21), orangeMat);
  crimpHandleR.position.set(0.035, 0, 0.06);
  crimpHandleR.rotation.y = -0.16;
  crimperGrp.add(crimpHead, crimpHandleL, crimpHandleR);
  crimperGrp.position.set(0.06, 0.875, -0.36);
  crimperGrp.rotation.y = 0.28;
  benchGroup.add(crimperGrp);

  // Detailed 2-Piece LAN Cable Tester (Master + Remote + 8 LED indicators)
  const testerGrp = new THREE.Group();
  const testerMaster = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.036, 0.17), tealMat);
  const testerRemote = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.036, 0.15), darkMetalMat);
  testerRemote.position.set(0.078, 0, 0);
  const testerLeds = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.008, 0.11), serverLedMat);
  testerLeds.position.set(0, 0.020, 0.01);
  testerGrp.add(testerMaster, testerRemote, testerLeds);
  testerGrp.position.set(-0.10, 0.876, 0.04);
  testerGrp.rotation.y = -0.12;
  benchGroup.add(testerGrp);

  // Digital Multimeter with LCD & rotary dial + Needle-nose Pliers
  const multimeter = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.036, 0.19), yellowCableMat);
  multimeter.position.set(0.18, 0.875, -0.78);
  benchGroup.add(multimeter);
  const mmLcd = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.006, 0.055), glassDarkMat);
  mmLcd.position.set(0.18, 0.895, -0.82);
  benchGroup.add(mmLcd);
  const mmDial = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 12), rubberMat);
  mmDial.position.set(0.18, 0.896, -0.75);
  benchGroup.add(mmDial);

  // Spare RAM DIMM + M.2 SSD ESD Parts Tray on workbench
  const partsTray = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.022, 0.24), darkMetalMat);
  partsTray.position.set(0.14, 0.869, 0.26);
  benchGroup.add(partsTray);
  const spareRam = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.008, 0.14), pcbGreenMat);
  spareRam.position.set(0.11, 0.884, 0.26);
  benchGroup.add(spareRam);
  const spareSsd = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.008, 0.09), pcbGreenMat);
  spareSsd.position.set(0.17, 0.884, 0.24);
  benchGroup.add(spareSsd);

  // Transparent RJ45 Connector Jar
  const rj45Jar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.13, 12),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.65, roughness: 0.15 }),
  );
  rj45Jar.position.set(-0.22, 0.915, -0.68);
  benchGroup.add(rj45Jar);
  // Spare Cat6 Cable Spools (Blue & Yellow)
  const cableRoll = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 10, 20), blueCableMat);
  cableRoll.rotation.x = Math.PI / 2;
  cableRoll.position.set(0.05, 0.89, 0.64);
  benchGroup.add(cableRoll);
  const yellowRoll = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.028, 10, 18), yellowCableMat);
  yellowRoll.rotation.x = Math.PI / 2;
  yellowRoll.position.set(-0.16, 0.88, 0.90);
  benchGroup.add(yellowRoll);

  // Spare Parts Organizers & Desktop UPS Battery Backup under bench
  const spareBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.36), steelMat);
  spareBox.position.set(0, 0.36, -0.52);
  benchGroup.add(spareBox);
  const spareBox2 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.20, 0.34), orangeMat);
  spareBox2.position.set(0, 0.34, 0.44);
  benchGroup.add(spareBox2);
  const benchUps = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.36), rubberMat);
  benchUps.position.set(0.12, 0.38, -0.04);
  benchGroup.add(benchUps);
  const upsLed = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.035, 0.02), serverLedMat);
  upsLed.position.set(0.202, 0.45, -0.04);
  benchGroup.add(upsLed);

  // Wall Tool Pegboard above bench with Screwdrivers, Pliers & Wire Stripper
  const pegboard = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.76, 1.88), darkMetalMat);
  pegboard.position.set(-0.4, 1.54, 0);
  benchGroup.add(pegboard);
  for (let ti = 0; ti < 6; ti++) {
    const tz = -0.72 + ti * 0.28;
    const isPlier = ti === 4 || ti === 5;
    if (isPlier) {
      // Needle-nose Pliers / Wire Stripper silhouette
      const grip1 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 8), ti === 4 ? orangeMat : yellowCableMat);
      grip1.position.set(-0.36, 1.54, tz - 0.02);
      grip1.rotation.x = 0.15;
      const grip2 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 8), ti === 4 ? orangeMat : yellowCableMat);
      grip2.position.set(-0.36, 1.54, tz + 0.02);
      grip2.rotation.x = -0.15;
      const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 6), chromeMat);
      jaw.position.set(-0.36, 1.65, tz);
      benchGroup.add(grip1, grip2, jaw);
    } else {
      // Precision Screwdrivers (Phillips / Flathead)
      const toolHandle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.015, 0.12, 8),
        ti % 2 === 0 ? orangeMat : tealMat,
      );
      toolHandle.position.set(-0.36, 1.68, tz);
      const toolShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.19, 6), chromeMat);
      toolShaft.position.set(-0.36, 1.52, tz);
      benchGroup.add(toolHandle, toolShaft);
    }
  }

  benchGroup.position.set(-15.0, 0, -7.2);
  group.add(benchGroup);
  deviceColliders.registerDevice(
    {
      id: 'int_crimp_bench',
      targetId: 'crimp_bench',
      label: 'RJ45 Crimping Tool & LAN Tester Bench',
      labelLoc: { id: 'Meja Crimping RJ45 & LAN Tester', en: 'RJ45 Crimping Tool & LAN Tester Bench' },
      actionText: 'Use Crimping Tool',
      actionKey: 'act_use_crimp',
      x: -15.0,
      z: -7.2,
      proxySize: [0.96, 1.8, 2.28],
      proxyCenterY: 0.9,
      maxDistance: 2.8,
      physicsBox: { hw: 0.5, hd: 1.15, tag: 'crimp_bench' },
    },
    collision,
    interactables,
    benchGroup,
  );
  addBeacon('crimp_bench', -15.0, 1.35, -7.2);

  // Mini Patch Rack & UPS in IT Support corner
  const itRack = models.serverRack.clone(true);
  itRack.scale.set(0.85, 0.82, 0.85);
  itRack.position.set(-8.0, 0, -10.8);
  group.add(itRack);
  collision.addBox(-8.0, -10.8, 0.44, 0.48, 'it_mini_rack');

  // Dedicated 3D Physical Hardware Repair Bench (North-West IT Lab, hosts interactive 3D PC & Monitor Rig)
  const repairTable = new THREE.Group();
  const rTop = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.06, 0.84), woodMat);
  rTop.position.set(0, 0.82, 0);
  rTop.receiveShadow = true;
  const rEsd = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.008, 0.68), esdMatMat);
  rEsd.position.set(0, 0.854, 0);
  const rShelf = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.03, 0.7), steelMat);
  rShelf.position.set(0, 0.24, 0);
  repairTable.add(rTop, rEsd, rShelf);
  for (const lx of [-0.72, 0.72]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 0.76), steelMat);
    leg.position.set(lx, 0.4, 0);
    repairTable.add(leg);
  }
  repairTable.position.set(-13.85, 0, -10.85);
  group.add(repairTable);
  deviceColliders.registerDevice(
    {
      id: 'int_repair_bench',
      targetId: 'repair_bench',
      label: '3D Hardware Repair Bench',
      labelLoc: {
        id: 'Meja Repair Hardware 3D (Bongkar PC)',
        en: '3D Physical Hardware Repair Bench',
        ja: '3Dハードウェア修理ベンチ',
        zh: '3D 实体硬件维修工作台',
      },
      actionText: 'Open 3D Repair Workspace',
      actionKey: 'act_inspect_pc',
      x: -13.85,
      z: -10.85,
      proxySize: [1.62, 1.45, 0.92],
      proxyCenterY: 0.72,
      maxDistance: 3.1,
      physicsBox: { hw: 0.82, hd: 0.46, tag: 'it_repair_bench' },
    },
    collision,
    interactables,
    repairTable,
  );
  addBeacon('repair_bench', -13.85, 1.56, -10.85);

  // Detailed IT Topology & SOP Whiteboard on IT Support back wall (Interactive: prop_it_whiteboard)
  const itWbTex = makeItWhiteboardTexture();
  textures.push(itWbTex);
  const wbFrame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.3, 0.06), steelMat);
  wbFrame.position.set(-11.5, 1.85, -11.84);
  group.add(wbFrame);
  const wbSurface = new THREE.Mesh(
    new THREE.PlaneGeometry(2.38, 1.18),
    new THREE.MeshBasicMaterial({ map: itWbTex }),
  );
  wbSurface.position.set(-11.5, 1.85, -11.805);
  group.add(wbSurface);
  deviceColliders.registerDevice(
    {
      id: 'int_prop_it_whiteboard',
      targetId: 'prop_it_whiteboard',
      label: 'IT Network Topology Whiteboard',
      labelLoc: {
        id: 'Papan Topologi Jaringan & T568B',
        en: 'IT Network Topology & T568B Whiteboard',
        ja: 'ネットワーク構成・T568Bホワイトボード',
        zh: '网络拓扑与 T568B 线序白板',
      },
      actionText: 'Read Whiteboard',
      actionKey: 'act_inspect_board',
      x: -11.5,
      z: -11.75,
      proxySize: [2.4, 1.3, 0.25],
      proxyCenterY: 1.82,
      maxDistance: 3.1,
    },
    collision,
    interactables,
    wbFrame,
  );

  // Interactive Warm Desk Lamp on IT Support Workstation
  addInteractiveDeskLamp(
    'prop_lamp_it',
    {
      id: 'Lampu Meja IT Support',
      en: 'IT Desk Task Lamp',
      ja: 'ITデスクランプ',
      zh: 'IT 工位台灯',
    },
    -10.95,
    0.75,
    -8.72,
    -0.45,
    true,
  );

  // Colored Labeled Spare-Parts Bins on IT Repair Bench lower shelf
  const binColors = [0x2563eb, 0xd97706, 0x0d9488, 0xdc2626];
  for (let bi = 0; bi < 4; bi++) {
    const binMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.16, 0.36),
      new THREE.MeshStandardMaterial({ color: binColors[bi], roughness: 0.48 }),
    );
    binMesh.position.set(-14.32 + bi * 0.32, 0.34, -10.85);
    group.add(binMesh);
    const binLbl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.01), whitePlasticMat);
    binLbl.position.set(-14.32 + bi * 0.32, 0.36, -10.665);
    group.add(binLbl);
  }

  // E-Waste Bin
  const ewaste = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.62, 0.45),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 }),
  );
  ewaste.position.set(-14.9, 0.31, -4.4);
  group.add(ewaste);
  collision.addBox(-14.9, -4.4, 0.26, 0.26, 'ewaste_bin');

  // === 2. FINANCE DEPT ===
  // Finance Desk 02 (Bu Rina — IT-001 Dead PC)
  placeWorkstation(-3.2, -8.5, 0, {
    interactive: {
      id: 'int_finance_pc_02',
      label: 'Finance Desk 02 PC (Bu Rina)',
      labelLoc: { id: 'PC Meja Finance 02 (Bu Rina)', en: 'Finance Desk 02 PC (Bu Rina)' },
      actionKey: 'act_inspect_pc',
      targetId: 'finance_pc_02',
    },
    chairJitter: -0.18,
    brokenScreen: true,
    chairTone: 'navy',
  });
  // Finance Desk 01 (Pak Hendra — IT-006 Internet/DNS)
  placeWorkstation(-5.6, -5.8, Math.PI / 2, {
    interactive: {
      id: 'int_finance_pc_01',
      label: 'Finance Desk 01 PC (Pak Hendra)',
      labelLoc: { id: 'PC Meja Finance 01 (Pak Hendra)', en: 'Finance Desk 01 PC (Pak Hendra)' },
      actionKey: 'act_inspect_pc',
      targetId: 'finance_pc_01',
    },
    chairJitter: 0.14,
    screenStyle: 'finance',
    chairTone: 'navy',
  });
  // Finance Desk 03 (Mbak Dewi — IT-008 App Error)
  placeWorkstation(-0.3, -5.8, -Math.PI / 2, {
    interactive: {
      id: 'int_finance_pc_03',
      label: 'Finance Desk 03 PC (Mbak Dewi)',
      labelLoc: { id: 'PC Meja Finance 03 (Mbak Dewi)', en: 'Finance Desk 03 PC (Mbak Dewi)' },
      actionKey: 'act_inspect_pc',
      targetId: 'finance_pc_03',
    },
    chairJitter: -0.12,
    screenStyle: 'finance',
    chairTone: 'navy',
  });

  // Finance unique props: interactive brass lamp, accounting ledgers, desktop calculator, framed ISO certificate
  addInteractiveDeskLamp(
    'prop_lamp_finance',
    {
      id: 'Lampu Meja Finance',
      en: 'Finance Desk Lamp',
      ja: '経理デスクランプ',
      zh: '财务部台灯',
    },
    -5.82,
    0.75,
    -5.22,
    Math.PI / 2 + 0.3,
    true,
  );
  // Desktop calculator & colorful accounting ledger on Bu Rina's desk
  const calcBody = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.16), darkMetalMat);
  calcBody.position.set(-2.72, 0.764, -8.35);
  calcBody.rotation.y = -0.18;
  const ledgerBook = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.036, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.65 }),
  );
  ledgerBook.position.set(-3.62, 0.77, -8.52);
  ledgerBook.rotation.y = 0.12;
  group.add(calcBody, ledgerBook);

  // Framed Finance ISO Audit Certificate on Finance sage wall
  const finCertTex = makeCertificateTexture('ISO 9001:2015', 'AUDIT KEUANGAN BERSIH', '#1e40af');
  textures.push(finCertTex);
  const finCertFrame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.56, 0.72), darkWoodMat);
  finCertFrame.position.set(-6.74, 1.88, -8.4);
  const finCertFace = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.48), new THREE.MeshBasicMaterial({ map: finCertTex }));
  finCertFace.position.set(-6.715, 1.88, -8.4);
  finCertFace.rotation.y = Math.PI / 2;
  group.add(finCertFrame, finCertFace);

  // Filing Cabinets (with interactive animated drawer on left cabinet) & Finance Archive Rack
  for (let fi = 0; fi < 2; fi++) {
    const fx = fi === 0 ? -6.2 : -5.5;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.35, 0.62), cabMat);
    cab.position.set(fx, 0.675, -11.3);
    cab.castShadow = true;
    group.add(cab);
    // Silver drawer handles
    for (const hy of [0.32, 0.68, 1.04]) {
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.03), chromeMat);
      h.position.set(fx, hy, -10.98);
      group.add(h);
    }
    if (fi === 0) {
      // Animated top drawer front that slides out & stays open/closed when toggled
      const topDrawer = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.30, 0.06), steelMat);
      topDrawer.position.set(fx, 1.04, -10.98);
      group.add(topDrawer);
      animatedDrawers.set('prop_finance_cabinet', {
        mesh: topDrawer,
        baseX: fx,
        baseZ: -10.98,
        slideX: 0,
        slideZ: 0.24,
        isOpen: false,
        openTimer: 0,
      });
      deviceColliders.registerDevice(
        {
          id: 'int_prop_finance_cabinet',
          targetId: 'prop_finance_cabinet',
          label: 'Finance Filing Cabinet',
          labelLoc: {
            id: 'Lemari Arsip Faktur Finance',
            en: 'Finance Invoice Filing Cabinet',
            ja: '経理ファイリングキャビネット',
            zh: '财务发票文件柜',
          },
          actionText: 'Check Filing Cabinet',
          actionKey: 'act_open_cabinet',
          x: fx,
          z: -11.2,
          proxySize: [0.65, 1.38, 0.72],
          proxyCenterY: 0.7,
          maxDistance: 2.6,
        },
        collision,
        interactables,
        cab,
      );
    }
    collision.addBox(fx, -11.3, 0.32, 0.35, 'finance_cabinet');
  }
  addArchiveRack(-0.4, -11.4, 0, 1.4);

  // === 3. HRD DEPT ===
  // HRD Desk 01 (Pak Dodi)
  placeWorkstation(5.0, -8.4, 0, { chairJitter: 0.12, screenStyle: 'hrd', chairTone: 'sage' });
  // HRD Desk 02 (Bu Linda — IT-007 Account Lockout)
  placeWorkstation(2.3, -5.8, Math.PI / 2, {
    interactive: {
      id: 'int_hrd_pc_01',
      label: 'HRD Desk 02 PC (Bu Linda)',
      labelLoc: { id: 'PC Meja HRD 02 (Bu Linda)', en: 'HRD Desk 02 PC (Bu Linda)' },
      actionKey: 'act_inspect_pc',
      targetId: 'hrd_pc_01',
    },
    chairJitter: -0.16,
    screenStyle: 'hrd',
    chairTone: 'sage',
  });
  // HRD Desk 03 (Mas Fajar — IT-011 Access Request)
  placeWorkstation(7.7, -5.8, -Math.PI / 2, {
    interactive: {
      id: 'int_hrd_pc_02',
      label: 'HRD Desk 03 PC (Mas Fajar)',
      labelLoc: { id: 'PC Meja HRD 03 (Mas Fajar)', en: 'HRD Desk 03 PC (Mas Fajar)' },
      actionKey: 'act_inspect_pc',
      targetId: 'hrd_pc_02',
    },
    chairJitter: 0.18,
    screenStyle: 'hrd',
    chairTone: 'sage',
  });
  addArchiveRack(7.4, -11.4, 0, 1.8);
  addArchiveRack(2.2, -11.4, 0, 1.5);

  // Framed HRD Best Workplace Certificate on HRD clay wall
  const hrdCertTex = makeCertificateTexture('BEST WORKPLACE', 'PT NUSANTARA DIGITAL • HRD', '#0f766e');
  textures.push(hrdCertTex);
  const hrdCertFrame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.56, 0.72), darkWoodMat);
  hrdCertFrame.position.set(1.26, 1.88, -8.4);
  const hrdCertFace = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.48), new THREE.MeshBasicMaterial({ map: hrdCertTex }));
  hrdCertFace.position.set(1.285, 1.88, -8.4);
  hrdCertFace.rotation.y = Math.PI / 2;
  group.add(hrdCertFrame, hrdCertFace);

  deviceColliders.registerDevice(
    {
      id: 'int_prop_hrd_archive',
      targetId: 'prop_hrd_archive',
      label: 'HRD Employee Archive Rack',
      labelLoc: {
        id: 'Rak Arsip Karyawan HRD',
        en: 'HRD Employee Archive Rack',
        ja: '人事部社員アーカイブ棚',
        zh: '人事部员工档案架',
      },
      actionText: 'Inspect Archive Rack',
      actionKey: 'act_open_cabinet',
      x: 7.4,
      z: -11.35,
      proxySize: [1.8, 1.8, 0.55],
      proxyCenterY: 0.9,
      maxDistance: 2.8,
    },
    collision,
    interactables,
  );

  // === 4. SERVER ROOM (Interactive 3-Rack Data Center + Tower Backup + CRAC-01) ===
  const fiberYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.25, roughness: 0.35 });
  const fwAmberMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.38, metalness: 0.45 });
  const swCyanMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.38, metalness: 0.5 });

  const makeRackLabelTexture = (text: string, accentHex: string): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 96;
    const g = c.getContext('2d')!;
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, 512, 96);
    g.fillStyle = accentHex;
    g.fillRect(0, 0, 18, 96);
    g.strokeStyle = accentHex;
    g.lineWidth = 4;
    g.strokeRect(3, 3, 506, 90);
    g.fillStyle = '#f8fafc';
    g.font = 'bold 28px monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 265, 50);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  const patchFaceMat = new THREE.MeshStandardMaterial({ map: pack.patchPanelFace, roughness: 0.42, metalness: 0.35 });
  const switchFaceMat = new THREE.MeshStandardMaterial({
    map: pack.switchFace,
    emissive: 0x38bdf8,
    emissiveMap: pack.switchFace,
    emissiveIntensity: 0.35,
    roughness: 0.36,
    metalness: 0.45,
  });
  const upsLcdMat = new THREE.MeshStandardMaterial({
    map: pack.upsLcdFace,
    emissive: 0x38bdf8,
    emissiveMap: pack.upsLcdFace,
    emissiveIntensity: 0.85,
    roughness: 0.16,
  });
  const cableTagWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const rackScrewPositions: Array<[number, number, number]> = [];

  for (let i = 0; i < 3; i++) {
    const rx = 10.7 + i * 1.75;
    const rack = models.serverRack.clone(true);
    rack.position.set(rx, 0, -9.2);
    group.add(rack);
    collision.addBox(rx, -9.2, 0.45, 0.5, `server_rack_${i}`);

    // Vertical cable management D-rings along left & right front rails + rack screws
    for (const sideX of [-0.365, 0.365]) {
      for (let u = 0; u < 6; u++) {
        const uy = 0.48 + u * 0.27;
        rackScrewPositions.push([rx + sideX, uy, -8.748]);
      }
      const orgBar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 1.68, 0.036), darkMetalMat);
      orgBar.position.set(rx + sideX * 1.07, 1.18, -8.77);
      group.add(orgBar);
    }

    // Front Rack Label Plate (RACK-A, RACK-B, RACK-C)
    const rackLabelTex = makeRackLabelTexture(
      i === 0 ? 'RACK-A: DC-01 / APP / NAS' : i === 1 ? 'RACK-B: SW-01 / RTR / FW' : 'RACK-C: UPS 3000VA / BK',
      i === 0 ? '#38bdf8' : i === 1 ? '#22c55e' : '#f59e0b',
    );
    textures.push(rackLabelTex);
    const labelPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.14),
      new THREE.MeshBasicMaterial({ map: rackLabelTex }),
    );
    labelPlate.position.set(rx, 2.08, -8.74);
    group.add(labelPlate);

    // Equipment-specific front bezels, ports, drive bays, cables & status LEDs per rack
    if (i === 0) {
      // Rack A: DC-01 (U1-U2), APP-01 (U3-U4), NAS-01 4-Bay RAID (U5-U6)
      for (const uy of [1.72, 1.42, 1.08]) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.04), darkMetalMat);
        blade.position.set(rx, uy, -8.77);
        group.add(blade);
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.022, 0.02), serverLedMat);
        led.position.set(rx - 0.18, uy + 0.036, -8.74);
        group.add(led);
        // Front management USB + VGA console port on right bezel
        const mgmtPort = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.024, 0.015), chromeMat);
        mgmtPort.position.set(rx + 0.25, uy - 0.02, -8.745);
        group.add(mgmtPort);
      }
      // NAS 4-Bay hot-swap caddies with chrome release latches & individual activity LEDs
      for (let b = 0; b < 4; b++) {
        const bx = rx - 0.22 + b * 0.145;
        const caddy = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.10, 0.032), steelMat);
        caddy.position.set(bx, 1.08, -8.75);
        const latch = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.068, 0.016), chromeMat);
        latch.position.set(bx + 0.045, 1.08, -8.732);
        const bayLed = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.012, 0.012), serverLedMat);
        bayLed.position.set(bx - 0.042, 1.11, -8.732);
        group.add(caddy, latch, bayLed);
      }
      // Rear dual hot-swap PSU modules visible from rear/side aisle
      for (const pxOff of [-0.18, 0.18]) {
        const rPsu = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.03), steelMat);
        rPsu.position.set(rx + pxOff, 1.42, -9.65);
        const rPsuLed = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.016, 0.016), serverLedMat);
        rPsuLed.position.set(rx + pxOff + 0.04, 1.42, -9.665);
        group.add(rPsu, rPsuLed);
      }
    } else if (i === 1) {
      // Rack B: 24-Port Cat6A Patch Panel + 1U Brush Organizer + Managed Switch SW-01 (24 RJ45 + 4 SFP+) + Router + Firewall
      const patchBezel = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.095, 0.04), steelMat);
      patchBezel.position.set(rx, 1.78, -8.77);
      const patchFace = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.088), patchFaceMat);
      patchFace.position.set(rx, 1.78, -8.748);

      // Horizontal 1U Cable Organizer Brush Bar between Patch Panel & Switch
      const brushOrg = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.045, 0.052), darkMetalMat);
      brushOrg.position.set(rx, 1.69, -8.765);

      const swBezel = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.115, 0.04), swCyanMat);
      swBezel.position.set(rx, 1.56, -8.77);
      const swFace = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.108), switchFaceMat);
      swFace.position.set(rx, 1.56, -8.748);

      const rtrBezel = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.10, 0.04), darkMetalMat);
      rtrBezel.position.set(rx, 1.36, -8.77);
      const fwBezel = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.10, 0.04), fwAmberMat);
      fwBezel.position.set(rx, 1.16, -8.77);
      group.add(patchBezel, patchFace, brushOrg, swBezel, swFace, rtrBezel, fwBezel);

      // Individual labeled Cat6 patch cables arching from Patch Panel down to Switch SW-01 ports
      for (let c = 0; c < 6; c++) {
        const cx = rx - 0.25 + c * 0.085;
        const cabMatUsed = c % 2 === 0 ? blueCableMat : yellowCableMat;
        const patchWire = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.23, 6), cabMatUsed);
        patchWire.position.set(cx, 1.67, -8.732);
        const tagSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.026, 6), cableTagWhiteMat);
        tagSleeve.position.set(cx, 1.72, -8.732);
        group.add(patchWire, tagSleeve);
      }
      // Yellow LC Duplex Fiber Optic Patch Cable plugged into SFP+ cage on right side of SW-01
      const sfpPlug = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.028), chromeMat);
      sfpPlug.position.set(rx + 0.24, 1.55, -8.735);
      const fiberDrop = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.58, 6), fiberYellowMat);
      fiberDrop.position.set(rx + 0.24, 1.84, -8.728);
      group.add(sfpPlug, fiberDrop);

      for (const ly of [0.65, 1.16, 1.36]) {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.020, 0.02), serverLedMat);
        led.position.set(rx - 0.16, ly, -8.74);
        group.add(led);
      }
    } else {
      // Rack C: 3U Rack UPS 3000VA with Digital LCD Telemetry, Battery Compartment Bezel & Status LEDs
      const upsFace = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.30, 0.05), darkMetalMat);
      upsFace.position.set(rx, 0.52, -8.77);
      const upsLcd = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.12), upsLcdMat);
      upsLcd.position.set(rx - 0.15, 0.55, -8.742);
      // Removable VRLA Battery Compartment Door with knurled thumbscrews
      const batDoor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.024), steelMat);
      batDoor.position.set(rx + 0.15, 0.51, -8.748);
      const upsLedStrip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.022, 0.02), serverLedMat);
      upsLedStrip.position.set(rx - 0.15, 0.44, -8.742);
      group.add(upsFace, upsLcd, batDoor, upsLedStrip);
    }

    // Vertical Cat6 / Fiber trunk bundle dropping from overhead ladder tray into rack
    const dropCable = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8), i === 1 ? fiberYellowMat : blueCableMat);
    dropCable.position.set(rx, 2.38, -9.2);
    group.add(dropCable);

    if (i === 0) {
      deviceColliders.registerDevice(
        {
          id: 'int_srv_rack_compute',
          targetId: 'srv_rack_compute',
          label: 'Rack A: Compute & Storage Servers',
          labelLoc: {
            id: 'Rack A: Server DC-01, APP-01 & NAS-01',
            en: 'Rack A: Compute & Storage Servers (DC-01/APP-01/NAS-01)',
            ja: 'ラックA: サーバー群 (DC-01/APP-01/NAS-01)',
            zh: 'A机柜：计算与存储服务器',
          },
          actionText: 'Inspect Server Rack A',
          actionKey: 'act_inspect_rack',
          x: rx,
          z: -9.2,
          proxySize: [0.92, 2.15, 1.02],
          proxyCenterY: 1.08,
          maxDistance: 3.1,
        },
        collision,
        interactables,
        rack,
      );
      addBeacon('srv_rack_compute', rx, 2.32, -9.2);
    } else if (i === 1) {
      deviceColliders.registerDevice(
        {
          id: 'int_server_rack',
          targetId: 'server_rack_core',
          label: 'Rack B: Core Switch SW-01, Router, Firewall & Fiber SFP+',
          labelLoc: {
            id: 'Rack B: Core Switch SW-01, Router, Firewall & Fiber',
            en: 'Rack B: Core Switch SW-01, Router, Firewall & Fiber',
            ja: 'ラックB: コアスイッチ・ルーター・FW・光ファイバー',
            zh: 'B机柜：核心交换机、路由器、防火墙与光纤',
          },
          actionText: 'Check Network Rack',
          actionKey: 'act_inspect_rack',
          x: rx,
          z: -9.2,
          proxySize: [0.92, 2.15, 1.02],
          proxyCenterY: 1.08,
          maxDistance: 3.0,
        },
        collision,
        interactables,
        rack,
      );
      addBeacon('server_rack_core', rx, 2.32, -9.2);
    } else {
      deviceColliders.registerDevice(
        {
          id: 'int_srv_rack_power',
          targetId: 'srv_rack_power',
          label: 'Rack C: UPS 3000VA & Tower Backup Server',
          labelLoc: {
            id: 'Rack C: UPS 3000VA & Tower Backup (TOWER-BK01)',
            en: 'Rack C: UPS 3000VA & Tower Backup (TOWER-BK01)',
            ja: 'ラックC: UPS 3000VA & タワーサーバー',
            zh: 'C机柜：UPS 3000VA 与塔式备份服务器',
          },
          actionText: 'Inspect UPS & Tower Server',
          actionKey: 'act_inspect_rack',
          x: rx,
          z: -9.2,
          proxySize: [0.92, 2.15, 1.02],
          proxyCenterY: 1.08,
          maxDistance: 3.1,
        },
        collision,
        interactables,
        rack,
      );
      addBeacon('srv_rack_power', rx, 2.32, -9.2);
    }
  }

  // Instanced silver rack-mounting screws across all 3 enterprise racks (1 draw call!)
  if (rackScrewPositions.length > 0) {
    const screwGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.012, 6);
    screwGeo.rotateX(Math.PI / 2);
    const screwInst = new THREE.InstancedMesh(screwGeo, chromeMat, rackScrewPositions.length);
    const sd = new THREE.Object3D();
    for (let s = 0; s < rackScrewPositions.length; s++) {
      sd.position.set(rackScrewPositions[s][0], rackScrewPositions[s][1], rackScrewPositions[s][2]);
      sd.updateMatrix();
      screwInst.setMatrixAt(s, sd.matrix);
    }
    screwInst.instanceMatrix.needsUpdate = true;
    group.add(screwInst);
    instancedDetails.push(screwInst);
  }

  // Visible Fiber Optic LC Jumper running between Rack A and Rack B overhead
  const fiberBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.75, 8), fiberYellowMat);
  fiberBridge.rotation.z = Math.PI / 2;
  fiberBridge.position.set(11.57, 2.12, -8.84);
  group.add(fiberBridge);

  // Overhead Server Room Cable Ladder Tray with cross-rungs
  const cableTray = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.06, 0.46), steelMat);
  cableTray.position.set(12.45, 2.72, -9.2);
  group.add(cableTray);
  const trunkBundle = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.05, 0.16), blueCableMat);
  trunkBundle.position.set(12.45, 2.77, -9.2);
  group.add(trunkBundle);
  const fiberTrunk = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.025, 0.045), fiberYellowMat);
  fiberTrunk.position.set(12.45, 2.78, -9.06);
  group.add(fiberTrunk);

  // Tower Backup Server (TOWER-BK01) & UPS Battery Cabinet along east wall
  const srvCab = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.38, 0.78), darkMetalMat);
  srvCab.position.set(15.3, 0.69, -5.5);
  group.add(srvCab);
  const towerBezel = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.92, 0.64), steelMat);
  towerBezel.position.set(15.02, 0.68, -5.5);
  group.add(towerBezel);
  const towerLed = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 0.03), serverLedMat);
  towerLed.position.set(15.00, 1.15, -5.5);
  group.add(towerLed);
  collision.addBox(15.3, -5.5, 0.34, 0.48, 'server_cabinet');

  const srvMon = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.54), screenMats.terminal);
  srvMon.position.set(15.84, 1.85, -7.8);
  srvMon.rotation.y = -Math.PI / 2;
  group.add(srvMon);

  const srvSignTex = makeServerSignTexture();
  textures.push(srvSignTex);
  const srvSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, 0.42),
    new THREE.MeshBasicMaterial({ map: srvSignTex }),
  );
  srvSign.position.set(9.15, 1.9, -6.5);
  srvSign.rotation.y = Math.PI / 2;
  group.add(srvSign);

  // === SERVER ROOM COOLING RACK / CRAC-01 UNIT (Overheating Disaster Target) ===
  const cracGroup = new THREE.Group();
  const cracBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.92, 1.15), steelMat);
  cracBody.position.y = 0.96;
  cracBody.castShadow = true;
  cracBody.receiveShadow = true;
  cracGroup.add(cracBody);
  // Top overhead cold-air plenum duct connecting to ceiling
  const cracDuct = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.28, 0.92), steelMat);
  cracDuct.position.y = 2.56;
  cracGroup.add(cracDuct);
  // Dual intake cooling fan louvers on front (-X face) with safety guard bars
  for (const fz of [-0.28, 0.28]) {
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 14), darkMetalMat);
    vent.rotation.z = Math.PI / 2;
    vent.position.set(-0.31, 0.68, fz);
    cracGroup.add(vent);
    const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.055, 10), chromeMat);
    fanHub.rotation.z = Math.PI / 2;
    fanHub.position.set(-0.31, 0.68, fz);
    cracGroup.add(fanHub);
    for (const gy of [-0.09, 0, 0.09]) {
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.38), chromeMat);
      guard.position.set(-0.335, 0.68 + gy, fz);
      cracGroup.add(guard);
    }
  }
  // Upper digital temperature display & status beacon
  const cracDisplay = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.46), upsLcdMat);
  cracDisplay.position.set(-0.315, 1.48, 0);
  cracGroup.add(cracDisplay);
  const cracLed = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.05, 0.32), serverLedMat);
  cracLed.position.set(-0.32, 1.72, 0);
  cracGroup.add(cracLed);
  cracGroup.position.set(15.22, 0, -9.2);
  group.add(cracGroup);
  deviceColliders.registerDevice(
    {
      id: 'int_server_cooling',
      targetId: 'server_cooling',
      label: 'Server Room Cooling Rack (CRAC-01)',
      labelLoc: {
        id: 'Unit Pendingin Rak Server (CRAC-01)',
        en: 'Server Room Cooling Rack (CRAC-01)',
        ja: 'サーバールーム冷却ラック (CRAC-01)',
        zh: '机房冷却机柜 (CRAC-01)',
      },
      actionText: 'Inspect Cooling Rack',
      actionKey: 'act_inspect_cooling',
      x: 15.22,
      z: -9.2,
      proxySize: [0.74, 2.0, 1.24],
      proxyCenterY: 1.0,
      maxDistance: 3.3,
      physicsBox: { hw: 0.36, hd: 0.62, tag: 'server_cooling_crac' },
    },
    collision,
    interactables,
    cracGroup,
  );
  addBeacon('server_cooling', 15.22, 2.22, -9.2);

  // === MAIN CORRIDOR INTERACTIVE WI-FI 6 ROUTER & AP STATION ===
  const wifiGroup = new THREE.Group();
  const wifiCab = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.96, 0.44), darkWoodMat);
  wifiCab.position.y = 0.48;
  wifiCab.castShadow = true;
  wifiCab.receiveShadow = true;
  wifiGroup.add(wifiCab);
  const wifiTop = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.04, 0.48), woodMat);
  wifiTop.position.y = 0.98;
  wifiGroup.add(wifiTop);
  // Enterprise Wi-Fi 6 Router chassis
  const routerBody = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 0.24), darkMetalMat);
  routerBody.position.set(0, 1.035, 0);
  routerBody.castShadow = true;
  wifiGroup.add(routerBody);
  // 4 dual-band articulated antennas
  for (const ax of [-0.16, -0.06, 0.06, 0.16]) {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.24, 8), darkMetalMat);
    ant.position.set(ax, 1.17, -0.10);
    ant.rotation.x = -0.16;
    wifiGroup.add(ant);
  }
  // Status LEDs (Power, WAN, 5GHz WLAN)
  const wifiLedBlue = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  for (let li = 0; li < 4; li++) {
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.014, 0.01),
      li === 1 ? wifiLedBlue : serverLedMat,
    );
    led.position.set(-0.10 + li * 0.065, 1.04, 0.123);
    wifiGroup.add(led);
  }
  // Visible blue WAN Cat6 uplink cable + black power cord running to wall jack
  const wanCable = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.22, 8), blueCableMat);
  wanCable.rotation.x = Math.PI / 2;
  wanCable.position.set(0.08, 1.02, -0.18);
  wifiGroup.add(wanCable);
  const pwrCable = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.22, 8), darkMetalMat);
  pwrCable.rotation.x = Math.PI / 2;
  pwrCable.position.set(-0.08, 1.02, -0.18);
  wifiGroup.add(pwrCable);
  // Small patch box beside router
  const patchBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.16), steelMat);
  patchBox.position.set(0.30, 1.025, -0.02);
  wifiGroup.add(patchBox);

  wifiGroup.position.set(-0.35, 0, -1.82);
  group.add(wifiGroup);
  deviceColliders.registerDevice(
    {
      id: 'int_wifi_router',
      targetId: 'wifi_router',
      label: 'Office Wi-Fi 6 Router (AP-CORP-01)',
      labelLoc: {
        id: 'Router Wi-Fi 6 & AP Kantor (AP-CORP-01)',
        en: 'Office Wi-Fi 6 Router & AP (AP-CORP-01)',
        ja: '社内Wi-Fi 6ルーター (AP-CORP-01)',
        zh: '办公室 Wi-Fi 6 路由器 (AP-CORP-01)',
      },
      actionText: 'Inspect Wi-Fi Router',
      actionKey: 'act_inspect_wifi',
      x: -0.35,
      z: -1.82,
      proxySize: [0.96, 1.38, 0.56],
      proxyCenterY: 0.7,
      maxDistance: 3.0,
      physicsBox: { hw: 0.48, hd: 0.28, tag: 'wifi_router_console' },
    },
    collision,
    interactables,
    wifiGroup,
  );
  addBeacon('wifi_router', -0.35, 1.48, -1.82);

  // === 5. MARKETING DEPT ===
  // Marketing Desk 04 (Pak Budi — IT-003 LAN Disconnected)
  placeWorkstation(-13.4, 7.2, Math.PI, {
    interactive: {
      id: 'int_marketing_pc_04',
      label: 'Marketing Desk 04 (Pak Budi)',
      labelLoc: { id: 'PC & Port LAN Marketing 04 (Pak Budi)', en: 'Marketing Desk 04 (Pak Budi)' },
      actionKey: 'act_inspect_lan',
      targetId: 'marketing_pc_04',
    },
    chairJitter: 0.2,
    screenStyle: 'marketing',
    chairTone: 'terracotta',
    dualMonitor: true,
  });
  // Marketing Desk 02 (Mbak Sari — IT-005 Monitor No Signal)
  placeWorkstation(-8.4, 7.2, Math.PI, {
    interactive: {
      id: 'int_marketing_mon_02',
      label: 'Marketing Desk 02 Monitor (Mbak Sari)',
      labelLoc: { id: 'Monitor Marketing 02 (Mbak Sari)', en: 'Marketing Desk 02 Monitor (Mbak Sari)' },
      actionKey: 'act_inspect_monitor',
      targetId: 'marketing_mon_02',
    },
    chairJitter: -0.22,
    brokenScreen: true,
    chairTone: 'terracotta',
  });
  // Marketing Desk 01 (Mbak Nadia — IT-009 Slow PC)
  placeWorkstation(-13.4, 10.3, Math.PI, {
    interactive: {
      id: 'int_marketing_pc_01',
      label: 'Marketing Desk 01 PC (Mbak Nadia)',
      labelLoc: { id: 'PC Meja Marketing 01 (Mbak Nadia)', en: 'Marketing Desk 01 PC (Mbak Nadia)' },
      actionKey: 'act_inspect_pc',
      targetId: 'marketing_pc_01',
    },
    chairJitter: -0.1,
    screenStyle: 'marketing',
    chairTone: 'terracotta',
    dualMonitor: true,
  });
  // Marketing Desk 03 (Mas Rizky — IT-010 Software Install)
  placeWorkstation(-8.4, 10.3, Math.PI, {
    interactive: {
      id: 'int_marketing_pc_03',
      label: 'Marketing Desk 03 PC (Mas Rizky)',
      labelLoc: { id: 'PC Meja Marketing 03 (Mas Rizky)', en: 'Marketing Desk 03 PC (Mas Rizky)' },
      actionKey: 'act_inspect_pc',
      targetId: 'marketing_pc_03',
    },
    chairJitter: 0.14,
    screenStyle: 'marketing',
    chairTone: 'terracotta',
  });

  // Creative Campaign Poster & Brand Color Swatch Board on Marketing East Wall (Interactive: prop_mkt_board)
  const mktSwatchTex = makeMarketingSwatchTexture();
  textures.push(mktSwatchTex);
  const mktBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 1.05, 2.05),
    [
      new THREE.MeshBasicMaterial({ map: mktSwatchTex }),
      new THREE.MeshBasicMaterial({ map: mktSwatchTex }),
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
    ],
  );
  mktBoard.position.set(-6.24, 1.82, 7.2);
  group.add(mktBoard);
  deviceColliders.registerDevice(
    {
      id: 'int_prop_mkt_board',
      targetId: 'prop_mkt_board',
      label: 'Marketing Creative Swatch & Campaign Board',
      labelLoc: {
        id: 'Papan Kampanye & Palet Warna Marketing',
        en: 'Marketing Creative & Color Swatch Board',
        ja: 'マーケティング制作・カラーボード',
        zh: '市场部创意与色卡展示板',
      },
      actionText: 'Inspect Campaign Board',
      actionKey: 'act_inspect_board',
      x: -6.32,
      z: 7.2,
      proxySize: [0.3, 1.15, 2.1],
      proxyCenterY: 1.8,
      maxDistance: 3.1,
    },
    collision,
    interactables,
    mktBoard,
  );

  const mktCab = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.4, 1.1), cabMat);
  mktCab.position.set(-15.3, 0.7, 4.3);
  group.add(mktCab);
  collision.addBox(-15.3, 4.3, 0.32, 0.58, 'marketing_cabinet');

  // === 6. SHARED PRINTER AREA ===
  const printer = models.printer.clone(true);
  printer.position.set(-3.5, 0, 7.2);
  printer.rotation.y = Math.PI;
  group.add(printer);
  deviceColliders.registerDevice(
    {
      id: 'int_shared_printer',
      targetId: 'shared_printer',
      label: 'Shared Multifunction Printer (MFP-01)',
      labelLoc: { id: 'Printer Multifungsi Bersama (MFP-01)', en: 'Shared Multifunction Printer (MFP-01)' },
      actionText: 'Check Printer',
      actionKey: 'act_inspect_printer',
      x: -3.5,
      z: 7.2,
      proxySize: [0.88, 1.24, 0.88],
      proxyCenterY: 0.62,
      maxDistance: 2.9,
      physicsBox: { hw: 0.42, hd: 0.42, tag: 'shared_printer_mfp' },
    },
    collision,
    interactables,
    printer,
  );
  addBeacon('shared_printer', -3.5, 1.38, 7.2);

  const copier = models.printer.clone(true);
  copier.scale.set(1.08, 1.05, 1.08);
  copier.position.set(-5.15, 0, 9.2);
  copier.rotation.y = Math.PI / 2;
  group.add(copier);
  deviceColliders.registerDevice(
    {
      id: 'int_prop_copier_02',
      targetId: 'prop_copier_02',
      label: 'Backup Photocopier (COPY-02)',
      labelLoc: {
        id: 'Mesin Fotokopi Cadangan (COPY-02)',
        en: 'Backup Photocopier (COPY-02)',
        ja: '予備コピー機 (COPY-02)',
        zh: '备用复印机 (COPY-02)',
      },
      actionText: 'Check Copier Status',
      actionKey: 'act_inspect_printer',
      x: -5.15,
      z: 9.2,
      proxySize: [0.95, 1.3, 0.95],
      proxyCenterY: 0.65,
      maxDistance: 2.8,
      physicsBox: { hw: 0.46, hd: 0.46, tag: 'photocopier_02' },
    },
    collision,
    interactables,
    copier,
  );

  const paperCab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.5), woodMat);
  paperCab.position.set(-3.5, 0.45, 11.2);
  group.add(paperCab);
  // Paper ream stacks on top of cabinet
  for (let i = 0; i < 3; i++) {
    const ream = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.32), whitePlasticMat);
    ream.position.set(-3.9 + i * 0.38, 0.94, 11.2);
    group.add(ream);
  }
  collision.addBox(-3.5, 11.2, 0.74, 0.3, 'paper_cabinet');

  // === 7. MEETING ROOM ===
  const confTable = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 1.5), darkWoodMat);
  confTable.position.set(2.8, 0.74, 7.2);
  confTable.castShadow = true;
  confTable.receiveShadow = true;
  group.add(confTable);
  const confBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 0.55), steelMat);
  confBase.position.set(2.8, 0.36, 7.2);
  group.add(confBase);
  // Conference speakerphone, glass water carafe & drinking glasses on walnut table
  const speakerphone = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 8), darkMetalMat);
  speakerphone.position.set(2.8, 0.80, 7.2);
  group.add(speakerphone);
  const glassCarafeMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.62, roughness: 0.08, metalness: 0.15 });
  const carafe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.068, 0.24, 12), glassCarafeMat);
  carafe.position.set(3.32, 0.90, 7.05);
  group.add(carafe);
  for (const [gx, gz] of [[3.16, 6.95], [3.46, 6.92], [3.22, 7.22]]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.085, 10), glassCarafeMat);
    cup.position.set(gx, 0.822, gz);
    group.add(cup);
  }
  for (const bx of [1.85, 3.65]) {
    const bottle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.18, 10),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72, roughness: 0.15 }),
    );
    bottle.position.set(bx, 0.87, 6.9);
    group.add(bottle);
  }
  collision.addBox(2.8, 7.2, 1.75, 0.8, 'meeting_table');

  // 65" Wall-Mounted Presentation TV on Meeting Room West Wall (Interactive: meeting_tv)
  const tvTex = makeMeetingTvTexture();
  textures.push(tvTex);
  const tvGroup = new THREE.Group();
  const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.24, 2.15), darkMetalMat);
  tvGroup.add(tvFrame);
  const tvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.04, 1.14),
    new THREE.MeshStandardMaterial({
      map: tvTex,
      emissive: 0xffffff,
      emissiveMap: tvTex,
      emissiveIntensity: 0.62,
      roughness: 0.16,
      metalness: 0.1,
    }),
  );
  tvScreen.position.set(0.045, 0, 0);
  tvScreen.rotation.y = Math.PI / 2;
  tvGroup.add(tvScreen);
  // HDMI Presentation Switcher box mounted beneath TV
  const hdmiBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.28), steelMat);
  hdmiBox.position.set(0.06, -0.74, 0);
  tvGroup.add(hdmiBox);
  const hdmiLed = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.015, 0.06), serverLedMat);
  hdmiLed.position.set(0.135, -0.74, 0);
  tvGroup.add(hdmiLed);

  tvGroup.position.set(-0.85, 1.72, 7.2);
  group.add(tvGroup);
  deviceColliders.registerDevice(
    {
      id: 'int_meeting_tv',
      targetId: 'meeting_tv',
      label: 'Meeting Room Presentation Display (TV-MR01)',
      labelLoc: {
        id: 'Layar Presentasi Ruang Meeting (TV-MR01)',
        en: 'Meeting Room Presentation Display (TV-MR01)',
        ja: '会議室プレゼンモニター (TV-MR01)',
        zh: '会议室演示大屏 (TV-MR01)',
      },
      actionText: 'Inspect Presentation Display',
      actionKey: 'act_inspect_monitor',
      x: -0.82,
      z: 7.2,
      proxySize: [0.35, 1.5, 2.25],
      proxyCenterY: 1.65,
      maxDistance: 4.0,
    },
    collision,
    interactables,
    tvGroup,
  );
  addBeacon('meeting_tv', -0.62, 2.52, 7.2);

  const meetChairAngles = [-0.14, 0.06, 0.16, 0.12, -0.08, -0.18];
  let mcIdx = 0;
  for (const cx of [1.7, 2.8, 3.9]) {
    const c1 = models.chair.clone(true);
    tintChair(c1, 'espresso');
    const r1 = meetChairAngles[mcIdx++];
    c1.position.set(cx, 0, 6.0);
    c1.rotation.y = r1;
    group.add(c1);
    collision.addCircle(cx, 6.0, 0.27, 'meeting_chair');
    if (cx === 2.8) {
      registerInteractiveChair(
        'prop_chair_meeting_1',
        { id: 'Kursi Ruang Meeting', en: 'Meeting Room Chair', ja: '会議室チェア', zh: '会议室座椅' },
        c1,
        cx,
        6.0,
        r1,
        0,
        -1,
      );
    }

    const c2 = models.chair.clone(true);
    tintChair(c2, 'espresso');
    const r2 = Math.PI + meetChairAngles[mcIdx++];
    c2.position.set(cx, 0, 8.4);
    c2.rotation.y = r2;
    group.add(c2);
    collision.addCircle(cx, 8.4, 0.27, 'meeting_chair');
    if (cx === 2.8) {
      registerInteractiveChair(
        'prop_chair_meeting_2',
        { id: 'Kursi Ruang Meeting', en: 'Meeting Room Chair', ja: '会議室チェア', zh: '会议室座椅' },
        c2,
        cx,
        8.4,
        r2,
        0,
        1,
      );
    }
  }

  // Wall-mounted Split AC Unit (IT-004)
  const ac = models.acUnit.clone(true);
  ac.position.set(2.8, 2.2, 11.68);
  ac.rotation.y = Math.PI;
  group.add(ac);
  deviceColliders.registerDevice(
    {
      id: 'int_meeting_ac',
      targetId: 'meeting_ac',
      label: 'Meeting Room Split AC (AC-MR01)',
      labelLoc: { id: 'AC Split Ruang Meeting (AC-MR01)', en: 'Meeting Room Split AC (AC-MR01)' },
      actionText: 'Inspect AC Unit',
      actionKey: 'act_inspect_ac',
      x: 2.8,
      z: 11.62,
      proxySize: [1.3, 0.65, 0.45],
      proxyCenterY: 2.2,
      maxDistance: 4.5,
    },
    collision,
    interactables,
    ac,
  );
  addBeacon('meeting_ac', 2.8, 1.85, 11.45);

  // === 8. SUPERVISOR OFFICE (Executive Walnut Desk, Visitor Chairs, Lamp & Framed Awards) ===
  placeWorkstation(9.0, 8.8, Math.PI, {
    chairJitter: 0.06,
    screenStyle: 'supervisor',
    chairTone: 'espresso',
    walnutDesk: true,
    interactiveDrawer: {
      propId: 'prop_sup_desk_drawer',
      labelLoc: { id: 'Laci Meja Supervisor (Maya)', en: 'Supervisor Desk Drawer (Maya)', ja: '上司デスクの引き出し', zh: '主管办公桌抽屉' },
    },
  });
  addArchiveRack(7.3, 11.4, 0, 1.3);
  addInteractiveDeskLamp(
    'prop_lamp_supervisor',
    {
      id: 'Lampu Meja Supervisor',
      en: 'Supervisor Executive Desk Lamp',
      ja: '上司デスクランプ',
      zh: '主管办公台灯',
    },
    8.46,
    0.75,
    8.64,
    2.6,
    true,
  );
  // Brass Executive Nameplate on Supervisor Desk
  const namePlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.045), brassMat);
  namePlate.position.set(9.35, 0.78, 8.58);
  group.add(namePlate);

  // Two Terracotta Visitor Chairs across from Supervisor Desk (clear of nav)
  for (const [vx, vRot] of [[8.35, -0.22], [9.65, 0.22]]) {
    const vChair = models.chair.clone(true);
    tintChair(vChair, 'terracotta');
    vChair.position.set(vx, 0, 6.75);
    vChair.rotation.y = vRot;
    group.add(vChair);
    collision.addCircle(vx, 6.75, 0.28, 'supervisor_visitor_chair');
    if (vx < 9.0) {
      registerInteractiveChair(
        'prop_chair_sup_visitor',
        { id: 'Kursi Tamu Ruang Supervisor', en: 'Supervisor Visitor Chair', ja: '来客用チェア', zh: '主管室访客椅' },
        vChair,
        vx,
        6.75,
        vRot,
        0,
        -1,
      );
    }
  }

  // Framed Excellence Awards on Supervisor West Wall
  const supAwardTex = makeCertificateTexture('OPS EXCELLENCE', 'SUPERVISOR OF THE YEAR', '#be123c');
  textures.push(supAwardTex);
  const supAwardFrame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.54, 0.70), brassMat);
  supAwardFrame.position.set(6.65, 1.88, 7.6);
  const supAwardFace = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46), new THREE.MeshBasicMaterial({ map: supAwardTex }));
  supAwardFace.position.set(6.675, 1.88, 7.6);
  supAwardFace.rotation.y = Math.PI / 2;
  group.add(supAwardFrame, supAwardFace);

  // === 9. PANTRY (Cozy Café Breakroom with Interactive Coffee Maker, Water Dispenser & Fridge Notes) ===
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 0.68), darkWoodMat);
  counter.position.set(13.8, 0.45, 11.2);
  counter.receiveShadow = true;
  group.add(counter);
  // Warm butcher-block oak countertop
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.05, 0.74), woodMat);
  counterTop.position.set(13.8, 0.92, 11.2);
  group.add(counterTop);

  // Upper wall cabinets above pantry counter
  const upperCab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.62, 0.36), woodMat);
  upperCab.position.set(13.7, 2.22, 11.68);
  group.add(upperCab);

  // Stainless Sink & Faucet on center of counter
  const sinkBasin = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.42), chromeMat);
  sinkBasin.position.set(13.75, 0.95, 11.2);
  group.add(sinkBasin);
  const faucetStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8), chromeMat);
  faucetStem.position.set(13.75, 1.06, 11.38);
  group.add(faucetStem);
  const faucetSpout = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.14), chromeMat);
  faucetSpout.position.set(13.75, 1.16, 11.32);
  group.add(faucetSpout);

  // Detailed Interactive Coffee Maker (Base + Carafe + Chrome Top + Power LED)
  const coffeeGroup = new THREE.Group();
  const cmBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.24), darkMetalMat);
  cmBase.position.set(0, 0.18, 0);
  const cmTop = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.06, 0.26), chromeMat);
  cmTop.position.set(0, 0.37, 0);
  const cmCarafe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.085, 0.16, 12),
    new THREE.MeshStandardMaterial({ color: 0x3b1f0e, roughness: 0.15, metalness: 0.2 }),
  );
  cmCarafe.position.set(0, 0.11, -0.07);
  const coffeeLedMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const cmLed = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, 0.012), coffeeLedMat);
  cmLed.position.set(0.09, 0.28, -0.125);
  coffeeGroup.add(cmBase, cmTop, cmCarafe, cmLed);
  coffeeGroup.position.set(12.65, 0.945, 11.2);
  group.add(coffeeGroup);

  // Dedicated interactive Coffee Machine proxy on left side of counter
  deviceColliders.registerDevice(
    {
      id: 'int_prop_coffee_maker',
      targetId: 'prop_coffee_maker',
      label: 'Office Espresso & Coffee Maker',
      labelLoc: {
        id: 'Mesin Kopi Pantry Kantor',
        en: 'Office Coffee Maker',
        ja: 'オフィスコーヒーメーカー',
        zh: '茶水间咖啡机',
      },
      actionText: 'Brew Coffee',
      actionKey: 'act_brew_coffee',
      x: 12.65,
      z: 11.15,
      proxySize: [0.46, 0.56, 0.44],
      proxyCenterY: 1.16,
      maxDistance: 2.7,
    },
    collision,
    interactables,
    coffeeGroup,
  );

  // Main Pantry Counter (Lunch break & rest station on center/right of counter)
  deviceColliders.registerDevice(
    {
      id: 'int_pantry_counter',
      targetId: 'pantry_counter',
      label: 'Pantry Coffee & Lunch Counter',
      labelLoc: {
        id: 'Konter Kopi & Makan Siang Pantry',
        en: 'Pantry Coffee & Lunch Counter',
        ja: 'パントリー（コーヒー＆ランチ）',
        zh: '茶水间咖啡与午餐吧台',
      },
      actionText: 'Use Pantry Counter',
      actionKey: 'act_use_pantry',
      x: 14.1,
      z: 11.2,
      proxySize: [2.4, 1.35, 0.78],
      proxyCenterY: 0.68,
      maxDistance: 3.1,
      physicsBox: { hw: 1.75, hd: 0.38, tag: 'pantry_counter' },
    },
    collision,
    interactables,
    counter,
  );
  addBeacon('pantry_counter', 13.7, 1.55, 11.15);

  // Detailed Microwave (Body + Dark Glass Door + Silver Handle + Digital Clock)
  const mwGroup = new THREE.Group();
  const mwBody = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.32, 0.38), whitePlasticMat);
  mwBody.position.set(0, 0.16, 0);
  const mwDoor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.02), glassDarkMat);
  mwDoor.position.set(-0.07, 0.16, -0.195);
  const mwHandle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.18, 0.03), chromeMat);
  mwHandle.position.set(0.11, 0.16, -0.205);
  const mwPanel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.015), darkMetalMat);
  mwPanel.position.set(0.19, 0.16, -0.195);
  const mwClock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.01), serverLedMat);
  mwClock.position.set(0.19, 0.22, -0.204);
  mwGroup.add(mwBody, mwDoor, mwHandle, mwPanel, mwClock);
  mwGroup.position.set(14.75, 0.945, 11.2);
  group.add(mwGroup);

  // Tall Stainless Office Refrigerator with Colorful Magnets & Notes
  const fridgeGroup = new THREE.Group();
  const fBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.82, 0.72), chromeMat);
  fBody.position.y = 0.91;
  const fSplit = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.02, 0.74), darkMetalMat);
  fSplit.position.y = 1.24;
  const fHandleTop = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.28, 0.04), darkMetalMat);
  fHandleTop.position.set(-0.36, 1.44, 0.22);
  const fHandleBot = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.36, 0.04), darkMetalMat);
  fHandleBot.position.set(-0.36, 0.96, 0.22);
  fridgeGroup.add(fBody, fSplit, fHandleTop, fHandleBot);
  // Colorful sticky notes & magnets on front (-X face) of fridge
  const magnetNotes: Array<[number, number, number]> = [
    [1.56, -0.12, 0xfef08a],
    [1.46, 0.05, 0xfbcfe8],
    [1.36, -0.16, 0xbae6fd],
    [1.06, -0.06, 0xbef264],
  ];
  for (const [ny, nz, ncol] of magnetNotes) {
    const note = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.08, 0.08),
      new THREE.MeshStandardMaterial({ color: ncol, roughness: 0.85 }),
    );
    note.position.set(-0.345, ny, nz);
    fridgeGroup.add(note);
  }
  fridgeGroup.position.set(15.25, 0, 5.8);
  group.add(fridgeGroup);
  collision.addBox(15.25, 5.8, 0.38, 0.40, 'pantry_fridge');

  // Detailed Interactive Water Dispenser (with taps & drip tray)
  const dispGroup = new THREE.Group();
  const dispenser = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.15, 0.38), whitePlasticMat);
  dispenser.position.y = 0.575;
  const dispRecess = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.26, 0.24), darkMetalMat);
  dispRecess.position.set(-0.18, 0.86, 0);
  const jug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.36, 14),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, roughness: 0.12 }),
  );
  jug.position.y = 1.33;
  dispGroup.add(dispenser, dispRecess, jug);
  dispGroup.position.set(15.2, 0, 8.5);
  group.add(dispGroup);
  deviceColliders.registerDevice(
    {
      id: 'int_prop_water_dispenser',
      targetId: 'prop_water_dispenser',
      label: 'Pantry Water Dispenser',
      labelLoc: {
        id: 'Dispenser Air Minum Pantry',
        en: 'Pantry Water Dispenser',
        ja: 'パントリーウォーターサーバー',
        zh: '茶水间饮水机',
      },
      actionText: 'Get Drinking Water',
      actionKey: 'act_drink_water',
      x: 15.2,
      z: 8.5,
      proxySize: [0.46, 1.55, 0.46],
      proxyCenterY: 0.78,
      maxDistance: 2.7,
    },
    collision,
    interactables,
    dispGroup,
  );
  collision.addCircle(15.2, 8.5, 0.28, 'water_dispenser');

  // Pantry Round Break Table + Mugs
  const breakTop = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.05, 18), woodMat);
  breakTop.position.set(12.4, 0.74, 6.5);
  group.add(breakTop);
  const breakLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.18, 0.72, 12), steelMat);
  breakLeg.position.set(12.4, 0.36, 6.5);
  group.add(breakLeg);
  const tableMug = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.09, 10), tealMat);
  tableMug.position.set(12.52, 0.81, 6.45);
  group.add(tableMug);
  collision.addCircle(12.4, 6.5, 0.48, 'pantry_table');

  // Lush multi-tiered office potted plants (terracotta, sage & ceramic planters + 3-shade monstera/ficus foliage)
  const potMats = [
    new THREE.MeshStandardMaterial({ color: 0xc26d47, roughness: 0.72 }), // warm terracotta
    new THREE.MeshStandardMaterial({ color: 0x5c7c66, roughness: 0.48 }), // matte sage ceramic
    new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.42 }), // warm ivory ceramic
    new THREE.MeshStandardMaterial({ color: 0x2c4a5e, roughness: 0.45 }), // petrol-navy glazed
  ];
  const potRimMat = new THREE.MeshStandardMaterial({ color: 0x3f3730, roughness: 0.55 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.95 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.85 });
  const leafDarkMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.62 });
  const leafMidMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.58 });
  const leafBrightMat = new THREE.MeshStandardMaterial({ color: 0x228b22, roughness: 0.54 });
  const leafSet = [leafDarkMat, leafMidMat, leafBrightMat];
  const plantSpots: Array<[number, number, boolean, number]> = [
    [-14.8, 0, true, 1.05],     // Corridor West
    [0, -1.7, true, 1.0],       // Corridor Mid
    [14.8, 0, true, 1.05],      // Corridor East
    [5.6, 10.9, false, 1.22],   // Meeting room executive tall ficus
    [-7.6, -11.1, false, 0.95], // IT Support corner plant
    [-0.1, -11.1, false, 1.0],  // Finance corner plant
    [1.8, -3.1, false, 0.95],   // HRD entrance plant
    [-15.2, 11.1, false, 1.15], // Marketing studio tall monstera
    [10.8, 11.1, false, 1.12],  // Supervisor office executive plant
    [12.1, 10.4, false, 0.92],  // Pantry cozy herb/ficus corner
  ];
  plantSpots.forEach(([px, pz, withCollide, pScale], pIdx) => {
    const pg = new THREE.Group();
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.16, 0.36, 12),
      potMats[pIdx % potMats.length],
    );
    pot.position.y = 0.18;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.23, 0.04, 12), potRimMat);
    rim.position.y = 0.36;
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.02, 10), soilMat);
    soil.position.y = 0.355;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.46, 7), stemMat);
    stem.position.y = 0.56;
    pg.add(pot, rim, soil, stem);
    // 6 layered organic leaf fronds radiating from crown in 3 natural green shades
    const frondOffsets: Array<[number, number, number, number]> = [
      [0, 0.92, 0, 0.24],
      [0.18, 0.78, 0.12, 0.20],
      [-0.18, 0.76, 0.10, 0.19],
      [0.08, 0.74, -0.18, 0.19],
      [-0.12, 0.80, -0.15, 0.18],
      [0.04, 0.62, 0.16, 0.16],
    ];
    frondOffsets.forEach(([fx, fy, fz, rad], idx) => {
      const leaf = new THREE.Mesh(
        new THREE.IcosahedronGeometry(rad, 1),
        leafSet[(idx + pIdx) % leafSet.length],
      );
      leaf.position.set(fx, fy, fz);
      leaf.scale.set(1.18, 0.62, 1.12);
      pg.add(leaf);
    });
    pg.scale.setScalar(pScale);
    pg.position.set(px, 0, pz);
    group.add(pg);
    if (withCollide) collision.addCircle(px, pz, 0.30, 'office_plant');
  });

  // === GROUNDED CONTACT-SHADOW AO DECALS (Single InstancedMesh = 1 draw call!) ===
  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = 64;
  aoCanvas.height = 64;
  const aoCtx = aoCanvas.getContext('2d')!;
  const aoGrad = aoCtx.createRadialGradient(32, 32, 4, 32, 32, 31);
  aoGrad.addColorStop(0, 'rgba(6, 10, 20, 0.42)');
  aoGrad.addColorStop(0.65, 'rgba(6, 10, 20, 0.22)');
  aoGrad.addColorStop(1, 'rgba(6, 10, 20, 0.0)');
  aoCtx.fillStyle = aoGrad;
  aoCtx.fillRect(0, 0, 64, 64);
  const aoTex = new THREE.CanvasTexture(aoCanvas);
  textures.push(aoTex);
  const aoMat = new THREE.MeshBasicMaterial({
    map: aoTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const aoGeo = new THREE.PlaneGeometry(1, 1);
  aoGeo.rotateX(-Math.PI / 2);
  const aoSpots: Array<{ x: number; z: number; sx: number; sz: number; rotY: number }> = [];
  for (const dp of deskPlacements) {
    aoSpots.push({ x: dp.x, z: dp.z, sx: 1.75, sz: 1.05, rotY: dp.rotY });
  }
  // Key large furniture contact shadows (server racks, conference table, printer, repair bench)
  aoSpots.push(
    { x: 10.7, z: -9.2, sx: 1.15, sz: 1.25, rotY: 0 },
    { x: 12.45, z: -9.2, sx: 1.15, sz: 1.25, rotY: 0 },
    { x: 14.2, z: -9.2, sx: 1.15, sz: 1.25, rotY: 0 },
    { x: 2.8, z: 7.2, sx: 3.7, sz: 1.8, rotY: 0 },
    { x: -3.5, z: 7.2, sx: 1.1, sz: 1.1, rotY: 0 },
    { x: -13.85, z: -10.85, sx: 1.8, sz: 1.1, rotY: 0 },
  );
  const aoInst = new THREE.InstancedMesh(aoGeo, aoMat, aoSpots.length);
  const aoDummy = new THREE.Object3D();
  for (let i = 0; i < aoSpots.length; i++) {
    const a = aoSpots[i];
    aoDummy.position.set(a.x, 0.011, a.z);
    aoDummy.rotation.set(0, a.rotY, 0);
    aoDummy.scale.set(a.sx, 1, a.sz);
    aoDummy.updateMatrix();
    aoInst.setMatrixAt(i, aoDummy.matrix);
  }
  aoInst.instanceMatrix.needsUpdate = true;
  group.add(aoInst);
  instancedDetails.push(aoInst);

  // === INSTANCED WORKSTATION DETAILS (Lightweight for 8GB RAM laptops) ===
  const dummy = new THREE.Object3D();
  const nDesks = deskPlacements.length;

  const stripInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.34, 0.04, 0.09),
    new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.6 }),
    nDesks,
  );
  const stripSwitchInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.032, 0.014, 0.022),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.4, roughness: 0.3 }),
    nDesks,
  );
  // Tangled multi-cable looms under each desk (3 angled power/LAN/display cords per desk)
  const cableInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.010, 0.010, 0.68, 6),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 }),
    nDesks * 2,
  );
  const lanDropInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.72, 6),
    blueCableMat,
    nDesks,
  );
  const docInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.22, 0.025, 0.30),
    new THREE.MeshStandardMaterial({ map: pack.documentPage, color: 0xffffff, roughness: 0.85 }),
    nDesks,
  );
  const mugInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.036, 0.032, 0.085, 10),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32 }),
    nDesks,
  );
  const binInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.13, 0.10, 0.30, 10),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 }),
    nDesks,
  );
  // Stationery: pen holders, staplers, colorful sticky notes on monitor bezels, water bottles & backpacks
  const penCupInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.034, 0.030, 0.095, 8),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }),
    nDesks,
  );
  const staplerInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.034, 0.036, 0.12),
    darkMetalMat,
    nDesks,
  );
  const stickyInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.055, 0.055, 0.006),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }),
    nDesks * 2,
  );
  const bottleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.16,
    metalness: 0.12,
    transparent: true,
    opacity: 0.82,
  });
  const bottleCount = Math.ceil(nDesks * 0.65);
  const bottleInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.20, 10),
    bottleMat,
    bottleCount,
  );
  const bagMat = new THREE.MeshStandardMaterial({
    map: pack.fabricBackpack,
    color: 0xffffff,
    roughness: 0.86,
  });
  const bagCount = Math.ceil(nDesks * 0.65);
  const bagInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.15, 0.38, 0.30),
    bagMat,
    bagCount,
  );

  const mugPalette = [0x0d9488, 0xea580c, 0x2563eb, 0xf8fafc, 0xe11d48, 0xf59e0b];
  const cupPalette = [0x1e293b, 0x0f766e, 0x475569, 0x1d4ed8, 0x7c3aed];
  const stickyPalette = [0xfef08a, 0xfbcfe8, 0xbae6fd, 0xbef264, 0xfed7aa];
  const bottlePalette = [0x38bdf8, 0x14b8a6, 0x94a3b8, 0xf472b6, 0x60a5fa];
  const bagPalette = [0x1e293b, 0x334155, 0x1e3a5f, 0x3f3f46, 0x4c1d95];
  const tmpColor = new THREE.Color();
  const rotAxis = new THREE.Vector3(0, 1, 0);

  let bIdx = 0;
  let bagIdx = 0;
  for (let i = 0; i < nDesks; i++) {
    const dp = deskPlacements[i];
    const seed = ((i * 7 + 3) % 11) / 11; // deterministic lived-in variation
    // Natural neat vs slightly messy variation across departments:
    // Supervisor & Finance = tidier; Marketing & IT Support = slightly more lived-in / cluttered
    const messyFactor =
      dp.screenStyle === 'supervisor'
        ? 0.25
        : dp.screenStyle === 'finance'
          ? 0.55
          : dp.screenStyle === 'marketing' || dp.screenStyle === 'servicedesk' || dp.screenStyle === 'terminal'
            ? 1.45
            : 0.95;

    // Floor terminal listrik (power strip) + glowing red switch
    const stripOff = new THREE.Vector3(0.32, 0.02, -0.18).applyAxisAngle(rotAxis, dp.rotY);
    dummy.position.set(dp.x + stripOff.x, 0.02, dp.z + stripOff.z);
    dummy.rotation.set(0, dp.rotY + (seed - 0.5) * 0.25 * messyFactor, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    stripInst.setMatrixAt(i, dummy.matrix);

    const swOff = new THREE.Vector3(0.44, 0.044, -0.18).applyAxisAngle(rotAxis, dp.rotY);
    dummy.position.set(dp.x + swOff.x, 0.044, dp.z + swOff.z);
    dummy.rotation.set(0, dp.rotY, 0);
    dummy.updateMatrix();
    stripSwitchInst.setMatrixAt(i, dummy.matrix);

    // Tangled under-desk power & monitor cables (2 dark rubber + 1 blue LAN drop)
    const cabOff1 = new THREE.Vector3(0.48, 0.36, -0.24).applyAxisAngle(rotAxis, dp.rotY);
    dummy.position.set(dp.x + cabOff1.x, 0.36, dp.z + cabOff1.z);
    dummy.rotation.set(0.18 * messyFactor, dp.rotY, 0.14 * messyFactor);
    dummy.updateMatrix();
    cableInst.setMatrixAt(i * 2, dummy.matrix);

    const cabOff2 = new THREE.Vector3(0.16, 0.35, -0.26).applyAxisAngle(rotAxis, dp.rotY);
    dummy.position.set(dp.x + cabOff2.x, 0.35, dp.z + cabOff2.z);
    dummy.rotation.set(-0.14 * messyFactor, dp.rotY + 0.3 * messyFactor, -0.22 * messyFactor);
    dummy.updateMatrix();
    cableInst.setMatrixAt(i * 2 + 1, dummy.matrix);

    const lanOff = new THREE.Vector3(0.55, 0.38, -0.28).applyAxisAngle(rotAxis, dp.rotY);
    dummy.position.set(dp.x + lanOff.x, 0.38, dp.z + lanOff.z);
    dummy.rotation.set(0.24 * messyFactor, dp.rotY, -0.12 * messyFactor);
    dummy.updateMatrix();
    lanDropInst.setMatrixAt(i, dummy.matrix);

    // Slightly askew paper stack on left side of desk (tidy in Supervisor/Finance, thicker/askew in Marketing/IT)
    const docOff = new THREE.Vector3(-0.46 + (seed - 0.5) * 0.06 * messyFactor, 0.765, 0.12 + (seed - 0.5) * 0.05 * messyFactor).applyAxisAngle(rotAxis, dp.rotY);
    dummy.position.set(dp.x + docOff.x, 0.765, dp.z + docOff.z);
    dummy.rotation.set(0, dp.rotY + ((i % 3) - 1) * 0.22 * messyFactor, 0);
    dummy.scale.set(1, 0.8 + (i % 3) * 0.32 * Math.max(0.5, messyFactor), 1);
    dummy.updateMatrix();
    docInst.setMatrixAt(i, dummy.matrix);
    dummy.scale.set(1, 1, 1);

    // Coffee mug on right side of desk
    const mugOff = new THREE.Vector3(0.36 + (seed - 0.5) * 0.08 * messyFactor, 0.795, 0.22).applyAxisAngle(rotAxis, dp.rotY);
    dummy.position.set(dp.x + mugOff.x, 0.795, dp.z + mugOff.z);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    mugInst.setMatrixAt(i, dummy.matrix);
    tmpColor.setHex(mugPalette[i % mugPalette.length]);
    mugInst.setColorAt(i, tmpColor);

    // Pen holder on left-back corner
    const penOff = new THREE.Vector3(-0.56, 0.80, -0.16).applyAxisAngle(rotAxis, dp.rotY);
    dummy.position.set(dp.x + penOff.x, 0.80, dp.z + penOff.z);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    penCupInst.setMatrixAt(i, dummy.matrix);
    tmpColor.setHex(cupPalette[i % cupPalette.length]);
    penCupInst.setColorAt(i, tmpColor);

    // Stapler near paper stack
    const stapOff = new THREE.Vector3(-0.34, 0.77, -0.06).applyAxisAngle(rotAxis, dp.rotY);
    dummy.position.set(dp.x + stapOff.x, 0.77, dp.z + stapOff.z);
    dummy.rotation.set(0, dp.rotY + 0.4 + seed * 0.6, 0);
    dummy.updateMatrix();
    staplerInst.setMatrixAt(i, dummy.matrix);

    // Colorful sticky notes stuck onto monitor bezel & desk corner
    const st1Off = new THREE.Vector3(-0.31, 1.09, -0.132).applyAxisAngle(rotAxis, dp.rotY);
    dummy.position.set(dp.x + st1Off.x, 1.09, dp.z + st1Off.z);
    dummy.rotation.set(0, dp.rotY, (seed - 0.5) * 0.18);
    dummy.updateMatrix();
    stickyInst.setMatrixAt(i * 2, dummy.matrix);
    tmpColor.setHex(stickyPalette[i % stickyPalette.length]);
    stickyInst.setColorAt(i * 2, tmpColor);

    const st2Off = new THREE.Vector3(-0.31, 1.01, -0.132).applyAxisAngle(rotAxis, dp.rotY);
    dummy.position.set(dp.x + st2Off.x, 1.01, dp.z + st2Off.z);
    dummy.rotation.set(0, dp.rotY, -(seed - 0.5) * 0.15);
    dummy.updateMatrix();
    stickyInst.setMatrixAt(i * 2 + 1, dummy.matrix);
    tmpColor.setHex(stickyPalette[(i + 2) % stickyPalette.length]);
    stickyInst.setColorAt(i * 2 + 1, tmpColor);

    // Water bottle / tumbler on ~65% of desks
    if (bIdx < bottleCount && i % 3 !== 2) {
      const botOff = new THREE.Vector3(-0.62, 0.855, 0.18).applyAxisAngle(rotAxis, dp.rotY);
      dummy.position.set(dp.x + botOff.x, 0.855, dp.z + botOff.z);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bottleInst.setMatrixAt(bIdx, dummy.matrix);
      tmpColor.setHex(bottlePalette[bIdx % bottlePalette.length]);
      bottleInst.setColorAt(bIdx, tmpColor);
      bIdx++;
    }

    // Laptop bag / backpack leaning neatly against left desk leg (off walking lane)
    if (bagIdx < bagCount && i % 3 !== 1) {
      const bagOff = new THREE.Vector3(-0.56, 0.19, 0.14).applyAxisAngle(rotAxis, dp.rotY);
      dummy.position.set(dp.x + bagOff.x, 0.19, dp.z + bagOff.z);
      dummy.rotation.set(0, dp.rotY + (seed - 0.5) * 0.3, 0.12);
      dummy.updateMatrix();
      bagInst.setMatrixAt(bagIdx, dummy.matrix);
      tmpColor.setHex(bagPalette[bagIdx % bagPalette.length]);
      bagInst.setColorAt(bagIdx, tmpColor);
      bagIdx++;
    }

    const binOff = new THREE.Vector3(-0.52, 0.15, -0.14).applyAxisAngle(rotAxis, dp.rotY);
    dummy.position.set(dp.x + binOff.x, 0.15, dp.z + binOff.z);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    binInst.setMatrixAt(i, dummy.matrix);
  }
  bottleInst.count = bIdx;
  bagInst.count = bagIdx;

  stripInst.instanceMatrix.needsUpdate = true;
  stripSwitchInst.instanceMatrix.needsUpdate = true;
  cableInst.instanceMatrix.needsUpdate = true;
  lanDropInst.instanceMatrix.needsUpdate = true;
  docInst.instanceMatrix.needsUpdate = true;
  mugInst.instanceMatrix.needsUpdate = true;
  if (mugInst.instanceColor) mugInst.instanceColor.needsUpdate = true;
  binInst.instanceMatrix.needsUpdate = true;
  penCupInst.instanceMatrix.needsUpdate = true;
  if (penCupInst.instanceColor) penCupInst.instanceColor.needsUpdate = true;
  staplerInst.instanceMatrix.needsUpdate = true;
  stickyInst.instanceMatrix.needsUpdate = true;
  if (stickyInst.instanceColor) stickyInst.instanceColor.needsUpdate = true;
  bottleInst.instanceMatrix.needsUpdate = true;
  if (bottleInst.instanceColor) bottleInst.instanceColor.needsUpdate = true;
  bagInst.instanceMatrix.needsUpdate = true;
  if (bagInst.instanceColor) bagInst.instanceColor.needsUpdate = true;

  group.add(
    stripInst,
    stripSwitchInst,
    cableInst,
    lanDropInst,
    docInst,
    mugInst,
    binInst,
    penCupInst,
    staplerInst,
    stickyInst,
    bottleInst,
    bagInst,
  );
  instancedDetails.push(
    stripInst,
    cableInst,
    stripSwitchInst,
    lanDropInst,
    docInst,
    mugInst,
    binInst,
    penCupInst,
    staplerInst,
    stickyInst,
    bottleInst,
    bagInst,
  );

  // === STACKED CARDBOARD HARDWARE & PAPER BOXES (IT Storage, Printer Area, Finance corner) ===
  const boxSpots: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; rotY: number }> = [
    // IT Support Hardware Storage corner (south-west of IT Room, clear of door & bench)
    { x: -15.25, y: 0.21, z: -3.25, sx: 0.52, sy: 0.42, sz: 0.44, rotY: 0.08 },
    { x: -15.20, y: 0.61, z: -3.22, sx: 0.44, sy: 0.38, sz: 0.38, rotY: -0.14 },
    { x: -14.68, y: 0.17, z: -3.18, sx: 0.46, sy: 0.34, sz: 0.40, rotY: 0.22 },
    // IT Support spare stock beside Mini Rack (-9.4, -11.2)
    { x: -9.35, y: 0.19, z: -11.25, sx: 0.48, sy: 0.38, sz: 0.42, rotY: -0.06 },
    { x: -9.32, y: 0.54, z: -11.22, sx: 0.40, sy: 0.32, sz: 0.36, rotY: 0.18 },
    // Shared Printer Area A4 Paper Cartons on floor beside cabinet (-5.15, 11.15)
    { x: -5.12, y: 0.16, z: 11.18, sx: 0.44, sy: 0.32, sz: 0.34, rotY: 0.05 },
    { x: -5.10, y: 0.48, z: 11.16, sx: 0.44, sy: 0.32, sz: 0.34, rotY: -0.11 },
    { x: -4.60, y: 0.16, z: 11.22, sx: 0.44, sy: 0.32, sz: 0.34, rotY: 0.14 },
    // Finance archive box beside filing cabinet
    { x: -6.28, y: 0.17, z: -10.35, sx: 0.42, sy: 0.34, sz: 0.36, rotY: 0.12 },
  ];
  const cardboardMat = new THREE.MeshStandardMaterial({
    map: pack.cardboardBox,
    roughness: 0.88,
    metalness: 0.02,
  });
  const boxInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cardboardMat, boxSpots.length);
  for (let i = 0; i < boxSpots.length; i++) {
    const b = boxSpots[i];
    dummy.position.set(b.x, b.y, b.z);
    dummy.rotation.set(0, b.rotY, 0);
    dummy.scale.set(b.sx, b.sy, b.sz);
    dummy.updateMatrix();
    boxInst.setMatrixAt(i, dummy.matrix);
  }
  boxInst.instanceMatrix.needsUpdate = true;
  group.add(boxInst);
  instancedDetails.push(boxInst);
  collision.addBox(-15.0, -3.22, 0.56, 0.30, 'it_storage_boxes');
  collision.addBox(-9.35, -11.25, 0.30, 0.28, 'it_spare_boxes');
  collision.addBox(-4.88, 11.18, 0.50, 0.24, 'printer_paper_boxes');

  // === DEPARTMENT SPLIT AC UNITS (Indonesian Office Authenticity — Wall-mounted at y=2.45) ===
  const extraAcSpots: Array<[number, number, number]> = [
    [-11.5, -11.68, 0], // IT Support North Wall
    [-3.0, -11.68, 0],  // Finance North Wall
    [5.0, -11.68, 0],   // HRD North Wall
    [-11.0, 11.68, Math.PI], // Marketing South Wall
  ];
  for (const [ax, az, aRot] of extraAcSpots) {
    const acClone = models.acUnit.clone(true);
    acClone.position.set(ax, 2.45, az);
    acClone.rotation.y = aRot;
    group.add(acClone);
  }

  // === ROOM-SPECIFIC LIVED-IN PROPS ===
  // 1. Pantry Break Lounge: 2 round café stools with warm terracotta cushions, pendant lamp & break bench
  const cushionMat = new THREE.MeshStandardMaterial({ map: pack.chairFabric, color: 0xc2592b, roughness: 0.85 });
  for (const sz of [5.85, 7.15]) {
    const stool = new THREE.Group();
    const sSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.055, 12), cushionMat);
    sSeat.position.y = 0.46;
    const sLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.44, 8), darkWoodMat);
    sLeg.position.y = 0.22;
    const sBase = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.025, 12), darkMetalMat);
    sBase.position.y = 0.013;
    stool.add(sSeat, sLeg, sBase);
    stool.position.set(12.4, 0, sz);
    group.add(stool);
  }
  // Cozy warm pendant café lamp hanging above Pantry break table
  const pendCord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.95, 6), darkMetalMat);
  pendCord.position.set(12.4, 2.72, 6.5);
  const pendShade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 16, 1, false), brassMat);
  pendShade.position.set(12.4, 2.22, 6.5);
  const pendBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xfff3d1, emissive: 0xffc66b, emissiveIntensity: 2.0, roughness: 0.15 }),
  );
  pendBulb.position.set(12.4, 2.13, 6.5);
  group.add(pendCord, pendShade, pendBulb);

  // Break bench along Pantry west wall (clear of nav pan_hub at 13.7, 4.4)
  const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.08, 1.32), cushionMat);
  benchSeat.position.set(11.96, 0.44, 4.2);
  const benchFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.40, 1.24), darkWoodMat);
  benchFrame.position.set(11.96, 0.20, 4.2);
  group.add(benchSeat, benchFrame);
  collision.addBox(11.96, 4.2, 0.30, 0.68, 'pantry_bench');

  // Pantry wall spice/coffee jars & tissue box on break table
  const tissueBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.11), whitePlasticMat);
  tissueBox.position.set(12.26, 0.805, 6.52);
  tissueBox.rotation.y = 0.25;
  group.add(tissueBox);
  const jarColors = [0x451a03, 0x15803d, 0xd97706];
  for (let j = 0; j < 3; j++) {
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.13, 10),
      new THREE.MeshStandardMaterial({ color: jarColors[j], roughness: 0.28 }),
    );
    jar.position.set(13.12 + j * 0.11, 1.01, 11.42);
    group.add(jar);
  }
  cullableDetails.push({ obj: tissueBox, x: 12.26, z: 6.52 });

  // 2. Meeting Room: Table HDMI grommet box, notebooks & coffee cups, interactive corner flipchart stand
  const tableHub = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.14), darkMetalMat);
  tableHub.position.set(2.15, 0.79, 7.2);
  const tableHdmi = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.95, 6), darkMetalMat);
  tableHdmi.rotation.z = Math.PI / 2;
  tableHdmi.position.set(1.62, 0.788, 7.2);
  group.add(tableHub, tableHdmi);
  const notebookMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.65 });
  for (const [nx, nz, nrot] of [
    [1.7, 6.72, 0.08],
    [3.8, 6.74, -0.12],
    [2.75, 7.68, 0.05],
    [3.85, 7.65, -0.09],
  ]) {
    const nb = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.014, 0.26), notebookMat);
    nb.position.set(nx, 0.79, nz);
    nb.rotation.y = nrot;
    group.add(nb);
  }
  // Meeting Room flipchart / whiteboard easel with printed agenda (Interactive: prop_meeting_easel)
  const easelTex = makeEaselRoadmapTexture();
  textures.push(easelTex);
  const easelGroup = new THREE.Group();
  const easelBoard = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.96, 0.035), whitePlasticMat);
  easelBoard.position.set(0, 1.38, 0);
  easelBoard.rotation.x = -0.14;
  const easelChart = new THREE.Mesh(
    new THREE.PlaneGeometry(0.70, 0.90),
    new THREE.MeshBasicMaterial({ map: easelTex }),
  );
  easelChart.position.set(0, 1.38, 0.02);
  easelChart.rotation.x = -0.14;
  const easelFrame = new THREE.Mesh(new THREE.BoxGeometry(0.80, 1.00, 0.025), steelMat);
  easelFrame.position.set(0, 1.38, -0.012);
  easelFrame.rotation.x = -0.14;
  const easelLegL = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.48, 6), steelMat);
  easelLegL.position.set(-0.28, 0.74, 0.08);
  easelLegL.rotation.x = -0.12;
  const easelLegR = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.48, 6), steelMat);
  easelLegR.position.set(0.28, 0.74, 0.08);
  easelLegR.rotation.x = -0.12;
  const easelLegB = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.52, 6), steelMat);
  easelLegB.position.set(0, 0.74, -0.24);
  easelLegB.rotation.x = 0.22;
  easelGroup.add(easelBoard, easelChart, easelFrame, easelLegL, easelLegR, easelLegB);
  easelGroup.position.set(5.45, 0, 10.65);
  easelGroup.rotation.y = -2.35;
  group.add(easelGroup);
  deviceColliders.registerDevice(
    {
      id: 'int_prop_meeting_easel',
      targetId: 'prop_meeting_easel',
      label: 'Meeting Room Agenda Flipchart',
      labelLoc: {
        id: 'Flipchart Agenda Rapat & SLA',
        en: 'Meeting Room Agenda Flipchart',
        ja: '会議室アジェンダ・フリップチャート',
        zh: '会议室议程白板架',
      },
      actionText: 'Read Agenda',
      actionKey: 'act_inspect_board',
      x: 5.45,
      z: 10.65,
      proxySize: [0.85, 1.8, 0.85],
      proxyCenterY: 1.0,
      maxDistance: 2.8,
    },
    collision,
    interactables,
    easelGroup,
  );
  collision.addCircle(5.45, 10.65, 0.35, 'meeting_easel');

  // 3. Shared Printer Area: Paper Shredder beside paper cabinet
  const shredder = new THREE.Group();
  const shBody = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.56, 0.30), darkMetalMat);
  shBody.position.y = 0.28;
  const shHead = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.08, 0.32), steelMat);
  shHead.position.y = 0.58;
  const shSlot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.012, 0.02), glassDarkMat);
  shSlot.position.y = 0.625;
  shredder.add(shBody, shHead, shSlot);
  shredder.position.set(-2.35, 0, 11.2);
  group.add(shredder);
  collision.addBox(-2.35, 11.2, 0.24, 0.20, 'paper_shredder');

  // 4. Server Room: Anti-static rubber aisle runner, floor cable-tray grates & interactive temp/humidity sensor
  const srvMatRunner = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.012, 0.85),
    new THREE.MeshStandardMaterial({ map: pack.rubberGrip, color: 0x1e293b, roughness: 0.88 }),
  );
  srvMatRunner.position.set(12.45, 0.010, -7.85);
  srvMatRunner.receiveShadow = true;
  group.add(srvMatRunner);

  // Floor cable-tray grate strips in front of server racks
  const grateMat = new THREE.MeshStandardMaterial({ map: pack.serverMesh, color: 0x64748b, roughness: 0.42, metalness: 0.68 });
  for (let gi = 0; gi < 3; gi++) {
    const grate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.014, 0.42), grateMat);
    grate.position.set(10.7 + gi * 1.75, 0.012, -8.52);
    group.add(grate);
  }

  const envSensor = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.12), whitePlasticMat);
  envSensor.position.set(9.15, 1.55, -8.35);
  const envLed = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.04, 0.06), serverLedMat);
  envLed.position.set(9.18, 1.57, -8.35);
  group.add(envSensor, envLed);
  deviceColliders.registerDevice(
    {
      id: 'int_prop_srv_sensor',
      targetId: 'prop_srv_sensor',
      label: 'Server Room Temp & Humidity Sensor',
      labelLoc: {
        id: 'Sensor Suhu & Kelembapan Ruang Server',
        en: 'Server Room Temp & Humidity Sensor',
        ja: 'サーバールーム温湿度センサー',
        zh: '机房温湿度传感器',
      },
      actionText: 'Read Sensor',
      actionKey: 'act_read_sensor',
      x: 9.25,
      z: -8.35,
      proxySize: [0.35, 0.45, 0.45],
      proxyCenterY: 1.55,
      maxDistance: 2.8,
    },
    collision,
    interactables,
    envSensor,
  );

  // Interactive Corridor Notice Board proxy (matches board placed in rooms.ts at 15.84, 1.75, 0.0)
  deviceColliders.registerDevice(
    {
      id: 'int_prop_corridor_board',
      targetId: 'prop_corridor_board',
      label: 'Office Notice Board',
      labelLoc: {
        id: 'Papan Pengumuman Kantor',
        en: 'Office Notice Board',
        ja: '社内掲示板',
        zh: '办公室公告栏',
      },
      actionText: 'Read Notice Board',
      actionKey: 'act_inspect_board',
      x: 15.72,
      z: 0.0,
      proxySize: [0.35, 1.0, 1.65],
      proxyCenterY: 1.72,
      maxDistance: 3.0,
    },
    collision,
    interactables,
  );

  // === INTERACTIVE RJ45 WALL / FLOOR NETWORK JACKS (FJ-FIN-02, FJ-MKT-04, FJ-HRD-01, FJ-MTG-03) ===
  const jackPlacements: Array<{ id: string; code: string; deptId: string; deptEn: string; x: number; y: number; z: number; rotY: number }> = [
    { id: 'fj_fin_02', code: 'FJ-FIN-02', deptId: 'Finance', deptEn: 'Finance', x: -3.9, y: 0.42, z: -11.84, rotY: 0 },
    { id: 'fj_mkt_04', code: 'FJ-MKT-04', deptId: 'Marketing', deptEn: 'Marketing', x: -15.84, y: 0.42, z: 7.2, rotY: Math.PI / 2 },
    { id: 'fj_hrd_01', code: 'FJ-HRD-01', deptId: 'HRD', deptEn: 'HRD', x: 4.2, y: 0.42, z: -11.84, rotY: 0 },
    { id: 'fj_mtg_03', code: 'FJ-MTG-03', deptId: 'Ruang Meeting', deptEn: 'Meeting Room', x: -0.84, y: 0.42, z: 8.85, rotY: Math.PI / 2 },
  ];
  const jackFaceMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.36, metalness: 0.12 });
  const jackLabelMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 });
  const jackAmberLedMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  for (const jp of jackPlacements) {
    const jg = new THREE.Group();
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.032), jackFaceMat);
    const labelStrip = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.032, 0.008), jackLabelMat);
    labelStrip.position.set(0, 0.038, 0.016);
    const portRecess = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.04, 0.012), glassDarkMat);
    portRecess.position.set(0, -0.018, 0.014);
    const statusLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.016, 0.016, 0.01),
      jp.id === 'fj_fin_02' ? jackAmberLedMat : serverLedMat,
    );
    statusLed.position.set(0.044, -0.018, 0.016);
    jg.add(plate, labelStrip, portRecess, statusLed);
    jg.position.set(jp.x, jp.y, jp.z);
    jg.rotation.y = jp.rotY;
    group.add(jg);

    deviceColliders.registerDevice(
      {
        id: `int_${jp.id}`,
        targetId: jp.id,
        label: `RJ45 Wall Jack ${jp.code} (${jp.deptEn})`,
        labelLoc: {
          id: `Wall Jack RJ45 ${jp.code} (${jp.deptId})`,
          en: `RJ45 Wall Jack ${jp.code} (${jp.deptEn})`,
          ja: `RJ45ウォールジャック ${jp.code}`,
          zh: `RJ45 墙面网口 ${jp.code}`,
        },
        actionText: 'Inspect RJ45 Jack',
        actionKey: 'act_inspect_lan',
        x: jp.x,
        z: jp.z,
        proxySize: [0.42, 0.52, 0.42],
        proxyCenterY: jp.y + 0.12,
        maxDistance: 2.9,
      },
      collision,
      interactables,
      jg,
    );
    addBeacon(jp.id, jp.x, jp.y + 0.48, jp.z);
  }

  // Instanced mini terracotta desk succulents on ~60% of workstations (2 draw calls total!)
  const succCount = Math.ceil(nDesks * 0.6);
  const succPotInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.036, 0.028, 0.055, 8),
    potMats[0],
    succCount,
  );
  const succLeafInst = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.042, 1),
    leafBrightMat,
    succCount,
  );
  let sIdx = 0;
  for (let i = 0; i < nDesks && sIdx < succCount; i++) {
    if (i % 5 === 1 || i % 5 === 3) continue;
    const dp = deskPlacements[i];
    const sOff = new THREE.Vector3(0.56, 0.78, -0.18).applyAxisAngle(rotAxis, dp.rotY);
    dummy.position.set(dp.x + sOff.x, 0.78, dp.z + sOff.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    succPotInst.setMatrixAt(sIdx, dummy.matrix);

    dummy.position.set(dp.x + sOff.x, 0.825, dp.z + sOff.z);
    dummy.scale.set(1.1, 0.75, 1.1);
    dummy.updateMatrix();
    succLeafInst.setMatrixAt(sIdx, dummy.matrix);
    sIdx++;
  }
  succPotInst.count = sIdx;
  succLeafInst.count = sIdx;
  succPotInst.instanceMatrix.needsUpdate = true;
  succLeafInst.instanceMatrix.needsUpdate = true;
  group.add(succPotInst, succLeafInst);
  instancedDetails.push(succPotInst, succLeafInst);

  // Register small decorative prop groups for distance-based LOD culling
  cullableDetails.push(
    { obj: coffeeGroup, x: 12.65, z: 11.2 },
    { obj: mwGroup, x: 14.75, z: 11.2 },
    { obj: speakerphone, x: 2.8, z: 7.2 },
    { obj: tableMug, x: 12.52, z: 6.45 },
    { obj: crimperGrp, x: -15.0, z: -7.2 },
    { obj: testerGrp, x: -15.0, z: -7.2 },
    { obj: multimeter, x: -15.0, z: -7.2 },
    { obj: partsTray, x: -15.0, z: -7.2 },
    { obj: rj45Jar, x: -15.0, z: -7.2 },
    { obj: cableRoll, x: -15.0, z: -7.2 },
    { obj: yellowRoll, x: -15.0, z: -7.2 },
    { obj: shredder, x: -2.35, z: 11.2 },
    { obj: easelGroup, x: 5.45, z: 10.65 },
  );

  // Instanced Archive Binders
  if (binderPositions.length > 0) {
    const binderInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.08, 0.28, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }),
      binderPositions.length,
    );
    for (let i = 0; i < binderPositions.length; i++) {
      const b = binderPositions[i];
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      binderInst.setMatrixAt(i, dummy.matrix);
      tmpColor.setHex(b.color);
      binderInst.setColorAt(i, tmpColor);
    }
    binderInst.instanceMatrix.needsUpdate = true;
    if (binderInst.instanceColor) binderInst.instanceColor.needsUpdate = true;
    group.add(binderInst);
    instancedDetails.push(binderInst);
  }

  return {
    group,
    interactables,
    deviceMarkers,
    textures,
    serverLedMat,
    itScreenMat: screenMats.servicedesk,
    coffeeLedMat,
    toggleableLamps,
    animatedDrawers,
    interactiveChairs,
    workstationScreens,
    faultScreenMats,
    cullableDetails,
    instancedDetails,
  };
}
