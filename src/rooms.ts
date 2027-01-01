import * as THREE from 'three';
import type { CollisionWorld } from './collision';
import { getOfficeTexturePack } from './textures';
import type { RoomZone } from './types';

export const ROOM_ZONES: RoomZone[] = [
  { id: 'it_support', name: 'IT Support Room', minX: -16, maxX: -7, minZ: -12, maxZ: -2.2 },
  { id: 'finance', name: 'Finance Dept', minX: -7, maxX: 1, minZ: -12, maxZ: -2.2 },
  { id: 'hrd', name: 'HRD Dept', minX: 1, maxX: 9, minZ: -12, maxZ: -2.2 },
  { id: 'server_room', name: 'Server Room', minX: 9, maxX: 16, minZ: -12, maxZ: -2.2 },
  { id: 'corridor', name: 'Main Corridor', minX: -16, maxX: 16, minZ: -2.2, maxZ: 2.2 },
  { id: 'marketing', name: 'Marketing Dept', minX: -16, maxX: -6, minZ: 2.2, maxZ: 12 },
  { id: 'printer_area', name: 'Shared Printer Area', minX: -6, maxX: -1, minZ: 2.2, maxZ: 12 },
  { id: 'meeting_room', name: 'Meeting Room', minX: -1, maxX: 6.5, minZ: 2.2, maxZ: 12 },
  { id: 'supervisor', name: 'Supervisor Office', minX: 6.5, maxX: 11.5, minZ: 2.2, maxZ: 12 },
  { id: 'pantry', name: 'Office Pantry', minX: 11.5, maxX: 16, minZ: 2.2, maxZ: 12 },
];

export function getRoomAt(x: number, z: number): RoomZone {
  for (const r of ROOM_ZONES) {
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
      return r;
    }
  }
  return ROOM_ZONES[4];
}

function makeSignTexture(label: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 20, 128);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 120);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 38px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 266, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLiveClockTexture(): {
  texture: THREE.CanvasTexture;
  updateMinute: (totalMinutes: number) => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  let lastDrawnMin = -1;

  const draw = (totalMinutes: number) => {
    const minsInt = Math.floor(totalMinutes);
    if (minsInt === lastDrawnMin) return;
    lastDrawnMin = minsInt;

    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(128, 128, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#1e293b';
    ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90);
      ctx.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106);
      ctx.lineWidth = i % 3 === 0 ? 6 : 3;
      ctx.strokeStyle = '#334155';
      ctx.stroke();
    }

    const hours = (minsInt / 60) % 12;
    const mins = minsInt % 60;
    const hrAngle = (hours / 12) * Math.PI * 2 - Math.PI / 2;
    const minAngle = (mins / 60) * Math.PI * 2 - Math.PI / 2;

    // Hour hand
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(hrAngle) * 56, 128 + Math.sin(hrAngle) * 56);
    ctx.stroke();

    // Minute hand
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(minAngle) * 82, 128 + Math.sin(minAngle) * 82);
    ctx.stroke();

    ctx.fillStyle = '#14b8a6';
    ctx.beginPath();
    ctx.arc(128, 128, 8, 0, Math.PI * 2);
    ctx.fill();

    tex.needsUpdate = true;
  };

  draw(8 * 60);
  return { texture: tex, updateMinute: draw };
}

function makeWallCalendarTexture(monthTitle: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fcfbf7';
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 314);

  // Header band
  ctx.fillStyle = accentHex;
  ctx.fillRect(8, 8, 240, 62);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(monthTitle, 128, 38);
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('PT NUSANTARA DIGITAL', 128, 58);

  // Weekday strip
  const days = ['SN', 'SL', 'RB', 'KM', 'JM', 'SB', 'MG'];
  ctx.font = 'bold 11px monospace';
  days.forEach((d, i) => {
    ctx.fillStyle = i >= 5 ? '#dc2626' : '#334155';
    ctx.fillText(d, 26 + i * 34, 92);
  });

  // Calendar grid & circled deadlines
  ctx.font = '12px monospace';
  let dayNum = 1;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 7; c++) {
      if (dayNum > 30) break;
      const cx = 26 + c * 34;
      const cy = 120 + r * 36;
      if (dayNum === 15 || dayNum === 24) {
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy - 4, 12, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = c === 6 ? '#dc2626' : '#0f172a';
      ctx.fillText(String(dayNum), cx, cy);
      dayNum++;
    }
  }

  // Handwritten note strip at bottom
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(16, 286, 224, 22);
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText('AUDIT Q4: 15 NOV • BACKUP: 24 NOV', 128, 300);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRainOverlayTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  // Subtle diagonal raindrop streaks on glass
  ctx.strokeStyle = 'rgba(219, 234, 254, 0.72)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 64; i++) {
    const x = ((i * 53 + 17) % 248) + 4;
    const y = ((i * 89 + 31) % 240) + 4;
    const len = 14 + (i % 5) * 6;
    ctx.lineWidth = i % 3 === 0 ? 1.8 : 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 3.5, y + len);
    ctx.stroke();
  }
  // Tiny glass droplets
  ctx.fillStyle = 'rgba(224, 242, 254, 0.65)';
  for (let i = 0; i < 36; i++) {
    const x = ((i * 71 + 9) % 246) + 5;
    const y = ((i * 43 + 13) % 246) + 5;
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + (i % 2) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  return tex;
}

function makeNoticeBoardTexture(title: string, notesText: [string, string, string]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#b99364';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 14;
  ctx.strokeRect(0, 0, 512, 256);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(24, 16, 464, 34);
  ctx.fillStyle = '#2dd4bf';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 39);

  const notes = [
    { x: 30, y: 66, w: 132, h: 156, bg: '#fef08a', pin: '#ef4444' },
    { x: 186, y: 70, w: 140, h: 148, bg: '#f8fafc', pin: '#3b82f6' },
    { x: 348, y: 64, w: 134, h: 156, bg: '#bae6fd', pin: '#22c55e' },
  ];
  notes.forEach((n, idx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(n.x + 4, n.y + 4, n.w, n.h);
    ctx.fillStyle = n.bg;
    ctx.fillRect(n.x, n.y, n.w, n.h);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(notesText[idx], n.x + 10, n.y + 34);
    ctx.fillStyle = '#475569';
    for (let line = 0; line < 5; line++) {
      ctx.fillRect(n.x + 10, n.y + 48 + line * 18, n.w - 24 - (line % 2) * 18, 5);
    }
    ctx.fillStyle = n.pin;
    ctx.beginPath();
    ctx.arc(n.x + n.w / 2, n.y + 11, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWindowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  // Warm daytime Jakarta office sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#bae6fd');
  grad.addColorStop(0.58, '#e0f2fe');
  grad.addColorStop(1, '#fef3c7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle distant city tower silhouettes
  ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
  const towers = [
    [20, 130, 52, 126],
    [88, 95, 64, 161],
    [175, 118, 48, 138],
    [245, 84, 72, 172],
    [340, 110, 58, 146],
    [418, 98, 66, 158],
  ];
  for (const [tx, ty, tw, th] of towers) {
    ctx.fillRect(tx, ty, tw, th);
  }

  // Horizontal office Venetian blind slats at top third
  ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
  for (let y = 10; y < 78; y += 11) {
    ctx.fillRect(10, y, 492, 5);
  }

  // Aluminum mullions
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 14;
  ctx.strokeRect(0, 0, 512, 256);
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(170, 0);
  ctx.lineTo(170, 256);
  ctx.moveTo(342, 0);
  ctx.lineTo(342, 256);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeServerFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 124);
  ctx.strokeRect(130, 2, 124, 124);
  ctx.strokeRect(2, 130, 124, 124);
  ctx.strokeRect(130, 130, 124, 124);

  // Subtle airflow perforations on alternating raised floor tiles
  ctx.fillStyle = '#1e293b';
  for (let gx = 16; gx < 116; gx += 14) {
    for (let gy = 16; gy < 116; gy += 14) {
      ctx.fillRect(gx, gy, 5, 5);
      ctx.fillRect(gx + 128, gy + 128, 5, 5);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 7);
  return tex;
}

export interface RoomsBuildResult {
  group: THREE.Group;
  textures: THREE.Texture[];
  daylightPools: THREE.Mesh[];
  windowMat: THREE.MeshBasicMaterial;
  rainOverlayMat: THREE.MeshBasicMaterial;
  rainOverlayTex: THREE.CanvasTexture;
  daylightPoolMat: THREE.MeshBasicMaterial;
  lightPanelMat: THREE.MeshStandardMaterial;
  updateWallClock: (totalMinutes: number) => void;
}

export function buildOfficeRooms(
  _texLoader: THREE.TextureLoader,
  collision: CollisionWorld,
): RoomsBuildResult {
  const group = new THREE.Group();
  group.name = 'OfficeArchitecture';
  const pack = getOfficeTexturePack();
  const textures: THREE.Texture[] = [...pack.all];
  const daylightPools: THREE.Mesh[] = [];

  const serverFloorTex = makeServerFloorTexture();
  const windowTex = makeWindowTexture();
  const rainOverlayTex = makeRainOverlayTexture();
  textures.push(serverFloorTex, windowTex, rainOverlayTex);

  const carpetMat = new THREE.MeshStandardMaterial({
    map: pack.carpetOffice,
    bumpMap: pack.carpetBump,
    bumpScale: 0.012,
    roughness: 0.9,
    metalness: 0.02,
  });
  const itCarpetMat = new THREE.MeshStandardMaterial({
    map: pack.carpetIt,
    bumpMap: pack.carpetBump,
    bumpScale: 0.012,
    roughness: 0.88,
    metalness: 0.02,
  });
  const meetingCarpetMat = new THREE.MeshStandardMaterial({
    map: pack.carpetMeeting,
    bumpMap: pack.carpetBump,
    bumpScale: 0.012,
    roughness: 0.88,
    metalness: 0.02,
  });
  const corridorMat = new THREE.MeshStandardMaterial({
    map: pack.tileCorridor,
    roughness: 0.36,
    metalness: 0.05,
  });
  const pantryFloorMat = new THREE.MeshStandardMaterial({
    map: pack.tilePantry,
    roughness: 0.38,
    metalness: 0.04,
  });
  const pantryBacksplashMat = new THREE.MeshStandardMaterial({
    map: pack.pantryBacksplash,
    roughness: 0.30,
    metalness: 0.06,
  });
  const serverFloorMat = new THREE.MeshStandardMaterial({
    map: serverFloorTex,
    roughness: 0.42,
    metalness: 0.38,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: pack.wallPlaster,
    bumpMap: pack.wallBump,
    bumpScale: 0.008,
    color: 0xf7f0e4,
    roughness: 0.86,
  });
  // Modern corporate fluted petrol-teal acoustic accent wall (IT Hub & Corridor ends)
  const accentWallMat = new THREE.MeshStandardMaterial({
    map: pack.wallAccent,
    bumpMap: pack.woodBump,
    bumpScale: 0.015,
    color: 0xffffff,
    roughness: 0.68,
    metalness: 0.06,
  });
  // Finance Dept calm sage-olive acoustic accent wall
  const financeSageWallMat = new THREE.MeshStandardMaterial({
    map: pack.wallFinanceSage,
    bumpMap: pack.woodBump,
    bumpScale: 0.014,
    color: 0xffffff,
    roughness: 0.70,
    metalness: 0.04,
  });
  // HRD Dept warm terracotta-clay acoustic accent wall
  const hrdClayWallMat = new THREE.MeshStandardMaterial({
    map: pack.wallHrdClay,
    bumpMap: pack.woodBump,
    bumpScale: 0.014,
    color: 0xffffff,
    roughness: 0.70,
    metalness: 0.04,
  });
  // Marketing Dept energetic warm ochre creative studio wall
  const marketingWallMat = new THREE.MeshStandardMaterial({
    map: pack.wallMarketingStudio,
    bumpMap: pack.wallBump,
    bumpScale: 0.01,
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.03,
  });
  // Executive warm walnut acoustic slat wall (Meeting Room & Supervisor)
  const woodSlatWallMat = new THREE.MeshStandardMaterial({
    map: pack.wallWoodSlat,
    bumpMap: pack.woodBump,
    bumpScale: 0.02,
    color: 0xffffff,
    roughness: 0.56,
    metalness: 0.04,
  });
  // Warm oak wainscot rail trim for corridor warmth
  const woodTrimMat = new THREE.MeshStandardMaterial({
    map: pack.woodLight,
    bumpMap: pack.woodBump,
    bumpScale: 0.008,
    color: 0xffffff,
    roughness: 0.52,
  });
  // Technical dark charcoal acoustic panels (Server Room)
  const serverSlateWallMat = new THREE.MeshStandardMaterial({
    map: pack.wallServerSlate,
    bumpMap: pack.metalBump,
    bumpScale: 0.01,
    color: 0xffffff,
    roughness: 0.58,
    metalness: 0.25,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    map: pack.brushedMetal,
    bumpMap: pack.metalBump,
    bumpScale: 0.008,
    color: 0x334155,
    roughness: 0.38,
    metalness: 0.55,
  });
  const baseboardMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.52, metalness: 0.12 });
  const glassMat = new THREE.MeshStandardMaterial({
    map: pack.glassPartition,
    color: 0xe0f2fe,
    roughness: 0.06,
    metalness: 0.22,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({
    map: pack.ceilingGrid,
    color: 0xebe6dc,
    roughness: 0.92,
  });
  const serverCeilingMat = new THREE.MeshStandardMaterial({
    map: pack.ceilingGrid,
    color: 0x283548,
    roughness: 0.78,
    metalness: 0.2,
  });
  const lightPanelMat = new THREE.MeshStandardMaterial({
    color: 0xfff8eb,
    emissive: 0xffebd0,
    emissiveIntensity: 1.18,
    roughness: 0.18,
  });
  const serverLightPanelMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x7dd3fc,
    emissiveIntensity: 1.32,
    roughness: 0.18,
  });
  const lightBezelMat = new THREE.MeshStandardMaterial({
    map: pack.brushedMetal,
    color: 0xcbd5e1,
    roughness: 0.32,
    metalness: 0.5,
  });
  const windowMat = new THREE.MeshBasicMaterial({ map: windowTex });
  const rainOverlayMat = new THREE.MeshBasicMaterial({
    map: rainOverlayTex,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });

  // Main Office Floor (Warm taupe-slate carpet base 32 x 24)
  const mainFloor = new THREE.Mesh(new THREE.PlaneGeometry(32, 24), carpetMat);
  mainFloor.rotation.x = -Math.PI / 2;
  mainFloor.receiveShadow = true;
  group.add(mainFloor);

  // IT Support Hub distinct petrol-slate technical carpet
  const itFloor = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 9.8), itCarpetMat);
  itFloor.rotation.x = -Math.PI / 2;
  itFloor.position.set(-11.5, 0.003, -7.1);
  itFloor.receiveShadow = true;
  group.add(itFloor);

  // Executive deeper slate-teal carpet in Meeting Room & Supervisor Office
  const meetFloor = new THREE.Mesh(new THREE.PlaneGeometry(12.5, 9.8), meetingCarpetMat);
  meetFloor.rotation.x = -Math.PI / 2;
  meetFloor.position.set(5.25, 0.003, 7.1);
  meetFloor.receiveShadow = true;
  group.add(meetFloor);

  // Corridor Warm Travertine Tile Strip (32 x 4.4)
  const corrFloor = new THREE.Mesh(new THREE.PlaneGeometry(32, 4.4), corridorMat);
  corrFloor.rotation.x = -Math.PI / 2;
  corrFloor.position.set(0, 0.004, 0);
  corrFloor.receiveShadow = true;
  group.add(corrFloor);

  // Server Room Anti-Static Perforated Raised Floor
  const srvFloor = new THREE.Mesh(new THREE.PlaneGeometry(7, 9.8), serverFloorMat);
  srvFloor.rotation.x = -Math.PI / 2;
  srvFloor.position.set(12.5, 0.005, -7.1);
  srvFloor.receiveShadow = true;
  group.add(srvFloor);

  // Pantry Warm Terracotta-Cream Café Tile Floor
  const pantryFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 9.8), pantryFloorMat);
  pantryFloor.rotation.x = -Math.PI / 2;
  pantryFloor.position.set(13.75, 0.005, 7.1);
  pantryFloor.receiveShadow = true;
  group.add(pantryFloor);

  const printerFloor = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 9.8), corridorMat);
  printerFloor.rotation.x = -Math.PI / 2;
  printerFloor.position.set(-3.5, 0.005, 7.1);
  printerFloor.receiveShadow = true;
  group.add(printerFloor);

  // Ceiling (3.2m high) + Dark Technical Ceiling in Server Room + Framed Recessed LED Light Panels
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(32, 24), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 3.2;
  group.add(ceiling);

  const srvCeiling = new THREE.Mesh(new THREE.PlaneGeometry(7, 9.8), serverCeilingMat);
  srvCeiling.rotation.x = Math.PI / 2;
  srvCeiling.position.set(12.5, 3.192, -7.1);
  group.add(srvCeiling);

  const ledGeo = new THREE.PlaneGeometry(1.56, 0.42);
  ledGeo.rotateX(Math.PI / 2);
  const bezelGeo = new THREE.BoxGeometry(1.66, 0.04, 0.52);
  const lightPositions: Array<[number, number]> = [];
  for (let x = -13; x <= 13; x += 6.5) {
    for (const z of [-7.2, 0, 7.2]) {
      // Server room gets its own dedicated cool-tone LED panel below
      if (x >= 9 && z < -2.2) continue;
      lightPositions.push([x, z]);
    }
  }
  const bezelInst = new THREE.InstancedMesh(bezelGeo, lightBezelMat, lightPositions.length);
  const panelInst = new THREE.InstancedMesh(ledGeo, lightPanelMat, lightPositions.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < lightPositions.length; i++) {
    const [lx, lz] = lightPositions[i];
    dummy.position.set(lx, 3.19, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bezelInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx, 3.168, lz);
    dummy.updateMatrix();
    panelInst.setMatrixAt(i, dummy.matrix);
  }
  bezelInst.instanceMatrix.needsUpdate = true;
  panelInst.instanceMatrix.needsUpdate = true;
  group.add(bezelInst, panelInst);

  // Server Room cool-cyan ceiling LED strip
  const srvBezel = new THREE.Mesh(bezelGeo, trimMat);
  srvBezel.position.set(12.5, 3.185, -7.2);
  const srvPanel = new THREE.Mesh(ledGeo, serverLightPanelMat);
  srvPanel.position.set(12.5, 3.162, -7.2);
  group.add(srvBezel, srvPanel);

  // Dedicated suspended workshop LED task light above the 3D Hardware Repair Bench (-13.85, -10.85)
  const taskBar = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.045, 0.14), trimMat);
  taskBar.position.set(-13.85, 2.52, -10.85);
  const taskGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 0.10), lightPanelMat);
  taskGlow.rotation.x = Math.PI / 2;
  taskGlow.position.set(-13.85, 2.495, -10.85);
  for (const rx of [-14.42, -13.28]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.68, 6), lightBezelMat);
    rod.position.set(rx, 2.86, -10.85);
    group.add(rod);
  }
  group.add(taskBar, taskGlow);

  const H = 3.2;
  const T = 0.22;

  const addWall = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    mat: THREE.Material = wallMat,
    height = H,
    yBase = 0,
    collide = true,
    tag = 'wall',
    withBaseboard = false,
  ) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return;
    const rotY = -Math.atan2(dz, dx);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, height, T), mat);
    mesh.position.set((x1 + x2) / 2, yBase + height / 2, (z1 + z2) / 2);
    mesh.rotation.y = rotY;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    group.add(mesh);

    if (withBaseboard && yBase === 0) {
      const bb = new THREE.Mesh(new THREE.BoxGeometry(len, 0.11, T + 0.03), baseboardMat);
      bb.position.set((x1 + x2) / 2, 0.055, (z1 + z2) / 2);
      bb.rotation.y = rotY;
      group.add(bb);
    }

    if (collide) {
      const halfT = T / 2;
      collision.addBoxBounds(
        Math.min(x1, x2) - halfT,
        Math.max(x1, x2) + halfT,
        Math.min(z1, z2) - halfT,
        Math.max(z1, z2) + halfT,
        tag,
      );
    }
  };

  // Perimeter outer walls (with baseboards)
  addWall(-16, -12, 16, -12, wallMat, H, 0, true, 'wall_outer_n', true);
  addWall(-16, 12, 16, 12, wallMat, H, 0, true, 'wall_outer_s', true);
  addWall(-16, -12, -16, 12, accentWallMat, H, 0, true, 'wall_outer_w', true);
  addWall(16, -12, 16, 12, accentWallMat, H, 0, true, 'wall_outer_e', true);

  // Room-specific interior feature wall cladding (zero collision overhead, instant room identity!)
  // Server Room technical dark slate walls (north, west, east interior cladding)
  addWall(9.12, -11.88, 15.88, -11.88, serverSlateWallMat, H, 0, false, 'srv_clad_n', false);
  addWall(15.88, -11.88, 15.88, -2.32, serverSlateWallMat, H, 0, false, 'srv_clad_e', false);
  // Finance Dept calm sage-olive west feature wall
  addWall(-6.88, -11.88, -6.88, -2.35, financeSageWallMat, H, 0, false, 'fin_clad_w', false);
  // HRD Dept warm terracotta-clay west feature wall
  addWall(1.12, -11.88, 1.12, -2.35, hrdClayWallMat, H, 0, false, 'hrd_clad_w', false);
  // Marketing Dept vibrant creative ochre-amber east feature wall
  addWall(-6.12, 2.35, -6.12, 11.88, marketingWallMat, H, 0, false, 'mkt_clad_e', false);
  // Meeting Room & Supervisor Office warm walnut acoustic wood slat feature walls
  addWall(6.38, 2.35, 6.38, 11.88, woodSlatWallMat, H, 0, false, 'meet_clad_e', false);
  addWall(11.38, 2.35, 11.38, 11.88, woodSlatWallMat, H, 0, false, 'sup_clad_e', false);
  // Pantry warm artisan subway-tile backsplash behind counter (south wall) & warm wood accent east wall
  addWall(11.65, 11.88, 15.88, 11.88, pantryBacksplashMat, 1.55, 0.85, false, 'pantry_backsplash', false);
  addWall(15.88, 2.35, 15.88, 11.88, woodSlatWallMat, H, 0, false, 'pantry_clad_e', false);

  // North wing dividing walls (Z: -12 to -2.2)
  addWall(-7, -12, -7, -2.2, wallMat, H, 0, true, 'partition_n1', true);
  addWall(1, -12, 1, -2.2, wallMat, H, 0, true, 'partition_n2', true);
  addWall(9, -12, 9, -2.2, serverSlateWallMat, H, 0, true, 'partition_n3', true);

  // South wing dividing walls (Z: 2.2 to 12)
  addWall(-6, 2.2, -6, 12, wallMat, H, 0, true, 'partition_s1', true);
  addWall(-1, 2.2, -1, 12, wallMat, H, 0, true, 'partition_s2', true);
  addWall(6.5, 2.2, 6.5, 12, wallMat, H, 0, true, 'partition_s3', true);
  addWall(11.5, 2.2, 11.5, 12, wallMat, H, 0, true, 'partition_s4', true);

  // Exterior daylight windows along North & South perimeter walls with frames, sills & warm daylight floor pools
  const sillMat = new THREE.MeshStandardMaterial({ map: pack.brushedMetal, color: 0xcbd5e1, roughness: 0.34, metalness: 0.42 });
  const daylightPoolMat = new THREE.MeshBasicMaterial({
    color: 0xffe4b5,
    transparent: true,
    opacity: 0.105,
    depthWrite: false,
  });
  const addWindow = (x: number, y: number, z: number, rotY: number, w = 2.8, h = 1.35) => {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(w, h), windowMat);
    win.position.set(x, y, z);
    win.rotation.y = rotY;
    group.add(win);

    const inwardZ = rotY === 0 ? 0.05 : -0.05;
    // Translucent rain-streak plane just inside the glass (opacity 0 when dry; zero shader recompiles)
    const rainPane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.08, h - 0.08), rainOverlayMat);
    rainPane.position.set(x, y, z + (rotY === 0 ? 0.012 : -0.012));
    rainPane.rotation.y = rotY;
    group.add(rainPane);
    // Top & side aluminum frame headers for depth
    const topFrame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.06, 0.10), trimMat);
    topFrame.position.set(x, y + h / 2 + 0.03, z + inwardZ);
    group.add(topFrame);
    for (const sx of [-w / 2 - 0.04, w / 2 + 0.04]) {
      const sideFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, h + 0.08, 0.10), trimMat);
      sideFrame.position.set(x + sx, y, z + inwardZ);
      group.add(sideFrame);
    }

    // Aluminum window sill ledge
    const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.055, 0.18), sillMat);
    sill.position.set(x, y - h / 2 - 0.025, z + (rotY === 0 ? 0.08 : -0.08));
    group.add(sill);

    // Subtle natural golden-daylight bounce pool on the floor near each window
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.08, 2.05), daylightPoolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(x, 0.008, z + (rotY === 0 ? 1.2 : -1.2));
    group.add(pool);
    daylightPools.push(pool);
  };
  // North outer wall windows (IT Support, Finance, HRD)
  addWindow(-14.2, 1.95, -11.87, 0, 2.0, 1.25);
  addWindow(-3.2, 1.95, -11.87, 0, 2.6, 1.25);
  addWindow(5.0, 1.95, -11.87, 0, 2.6, 1.25);
  // South outer wall windows (Marketing, Meeting Room, Supervisor)
  addWindow(-11.0, 1.95, 11.87, Math.PI, 3.6, 1.3);
  addWindow(2.8, 1.95, 11.87, Math.PI, 2.4, 1.2);
  addWindow(9.2, 1.95, 11.87, Math.PI, 2.2, 1.25);

  // Doorframe jamb geometry (shared & instanced)
  const jambGeo = new THREE.BoxGeometry(0.10, 2.45, 0.28);
  const jambPositions: Array<[number, number]> = [];

  const addCorridorWall = (
    xStart: number,
    xEnd: number,
    z: number,
    doorX: number,
    label: string,
    accentHex: string,
    facingNorth: boolean,
  ) => {
    const halfDoor = 1.05;
    const dLeft = doorX - halfDoor;
    const dRight = doorX + halfDoor;

    if (dLeft - xStart > 0.2) {
      addWall(xStart, z, dLeft, z, wallMat, 1.05, 0, true, `corridor_wall_${label}_L`, true);
      // Warm oak wainscot ledge capping the lower half-wall along the corridor
      addWall(xStart, z, dLeft, z, woodTrimMat, 0.06, 1.02, false);
      addWall(xStart, z, dLeft, z, glassMat, 1.45, 1.05, false);
      addWall(xStart, z, dLeft, z, wallMat, 0.7, 2.5, false);
    }
    if (xEnd - dRight > 0.2) {
      addWall(dRight, z, xEnd, z, wallMat, 1.05, 0, true, `corridor_wall_${label}_R`, true);
      addWall(dRight, z, xEnd, z, woodTrimMat, 0.06, 1.02, false);
      addWall(dRight, z, xEnd, z, glassMat, 1.45, 1.05, false);
      addWall(dRight, z, xEnd, z, wallMat, 0.7, 2.5, false);
    }

    for (const jx of [dLeft - 0.04, dRight + 0.04]) {
      jambPositions.push([jx, z]);
    }

    addWall(dLeft, z, dRight, z, trimMat, 0.75, 2.45, false);

    const signTex = makeSignTexture(label, accentHex);
    textures.push(signTex);
    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.78, 0.42),
      new THREE.MeshBasicMaterial({ map: signTex }),
    );
    signMesh.position.set(doorX, 2.75, z + (facingNorth ? 0.14 : -0.14));
    signMesh.rotation.y = facingNorth ? 0 : Math.PI;
    group.add(signMesh);
  };

  // North corridor walls (facing +Z into corridor)
  addCorridorWall(-16, -7, -2.2, -11.5, 'RUANG IT SUPPORT', '#14b8a6', true);
  addCorridorWall(-7, 1, -2.2, -3.0, 'DIVISI FINANCE', '#38bdf8', true);
  addCorridorWall(1, 9, -2.2, 5.0, 'DIVISI HRD', '#a78bfa', true);
  addCorridorWall(9, 16, -2.2, 12.5, 'RUANG SERVER', '#22c55e', true);

  // South corridor walls (facing -Z into corridor)
  addCorridorWall(-16, -6, 2.2, -11.0, 'DIVISI MARKETING', '#f59e0b', false);
  addCorridorWall(-6, -1, 2.2, -3.5, 'AREA PRINTER', '#fb923c', false);
  addCorridorWall(-1, 6.5, 2.2, 2.8, 'RUANG MEETING', '#06b6d4', false);
  addCorridorWall(6.5, 11.5, 2.2, 9.0, 'SUPERVISOR', '#f43f5e', false);
  addCorridorWall(11.5, 16, 2.2, 13.7, 'PANTRY KANTOR', '#84cc16', false);

  const jambInst = new THREE.InstancedMesh(jambGeo, trimMat, jambPositions.length);
  for (let i = 0; i < jambPositions.length; i++) {
    dummy.position.set(jambPositions[i][0], 1.225, jambPositions[i][1]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    jambInst.setMatrixAt(i, dummy.matrix);
  }
  jambInst.instanceMatrix.needsUpdate = true;
  group.add(jambInst);

  // === LIVE WALL CLOCKS (Hands update smoothly to match office clock) ===
  const liveClock = createLiveClockTexture();
  textures.push(liveClock.texture);
  const clockGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.05, 20);
  clockGeo.rotateX(Math.PI / 2);
  const clockFaceGeo = new THREE.CircleGeometry(0.22, 20);
  const clockFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 });
  const clockFaceMat = new THREE.MeshBasicMaterial({ map: liveClock.texture });

  const addWallClock = (x: number, y: number, z: number, rotY: number) => {
    const cg = new THREE.Group();
    const body = new THREE.Mesh(clockGeo, clockFrameMat);
    const face = new THREE.Mesh(clockFaceGeo, clockFaceMat);
    face.position.z = 0.028;
    cg.add(body, face);
    cg.position.set(x, y, z);
    cg.rotation.y = rotY;
    group.add(cg);
  };

  addWallClock(-7.15, 2.35, -7.0, -Math.PI / 2);
  addWallClock(-0.85, 2.35, -7.0, -Math.PI / 2);
  addWallClock(6.35, 2.35, 5.2, -Math.PI / 2);
  addWallClock(-15.84, 2.35, 0.0, Math.PI / 2);

  // === WALL CALENDARS (Lived-in corporate detail with circled Q4 deadlines) ===
  const calTexIt = makeWallCalendarTexture('NOVEMBER', '#0f766e');
  const calTexFin = makeWallCalendarTexture('NOVEMBER', '#1d4ed8');
  textures.push(calTexIt, calTexFin);
  const calGeo = new THREE.BoxGeometry(0.42, 0.54, 0.014);
  const calMatIt = [trimMat, trimMat, trimMat, trimMat, new THREE.MeshBasicMaterial({ map: calTexIt }), trimMat];
  const calMatFin = [trimMat, trimMat, trimMat, trimMat, new THREE.MeshBasicMaterial({ map: calTexFin }), trimMat];
  const addWallCalendar = (x: number, y: number, z: number, rotY: number, useFin = false) => {
    const cal = new THREE.Mesh(calGeo, useFin ? calMatFin : calMatIt);
    cal.position.set(x, y, z);
    cal.rotation.y = rotY;
    group.add(cal);
  };
  addWallCalendar(-7.14, 1.68, -9.2, -Math.PI / 2, false); // IT Support
  addWallCalendar(-6.84, 1.68, -4.4, Math.PI / 2, true); // Finance
  addWallCalendar(8.84, 1.68, -4.2, -Math.PI / 2, false); // HRD
  addWallCalendar(15.84, 1.68, 5.6, -Math.PI / 2, true); // Pantry

  // === NOTICE BOARDS (Indonesian Corporate Office) ===
  const addNoticeBoard = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    title: string,
    notesText: [string, string, string],
  ) => {
    const tex = makeNoticeBoardTexture(title, notesText);
    textures.push(tex);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.84, 0.05),
      [trimMat, trimMat, trimMat, trimMat, new THREE.MeshBasicMaterial({ map: tex }), trimMat],
    );
    board.position.set(x, y, z);
    board.rotation.y = rotY;
    group.add(board);
  };

  addNoticeBoard(15.84, 1.75, 0.0, -Math.PI / 2, 'PAPAN PENGUMUMAN KANTOR', [
    'JAM KERJA 08-17',
    'SOP HELPDESK IT',
    'JADWAL MEETING',
  ]);
  addNoticeBoard(8.84, 1.8, -8.5, -Math.PI / 2, 'SOP & ONBOARDING HRD', [
    'KARYAWAN BARU',
    'ABSENSI & CUTI',
    'ETIKA KANTOR',
  ]);
  addNoticeBoard(-15.84, 1.8, 7.2, Math.PI / 2, 'KAMPANYE MARKETING Q4', [
    'TARGET SOSMED',
    'DESAIN BANNER',
    'DEADLINE NAS',
  ]);
  addNoticeBoard(11.65, 1.75, 7.2, Math.PI / 2, 'TATA TERTIB PANTRY', [
    'CUCI GELAS',
    'HEMAT LISTRIK',
    'JAGA BERSIH',
  ]);

  // === CEILING HVAC AIR DIFFUSER VENTS (Instanced — 1 draw call) ===
  const ventSpots: Array<[number, number]> = [
    [-11.5, -7.2],
    [-3.0, -7.2],
    [5.0, -7.2],
    [12.5, -5.2],
    [-11.0, 7.2],
    [-3.5, 7.2],
    [2.8, 7.2],
    [9.0, 7.2],
    [13.7, 7.2],
    [-6.5, 0.0],
    [6.5, 0.0],
  ];
  const ventGeo = new THREE.BoxGeometry(0.56, 0.025, 0.56);
  const ventMat = new THREE.MeshStandardMaterial({
    map: pack.ceilingVent,
    roughness: 0.46,
    metalness: 0.25,
  });
  const ventInst = new THREE.InstancedMesh(ventGeo, ventMat, ventSpots.length);
  for (let i = 0; i < ventSpots.length; i++) {
    dummy.position.set(ventSpots[i][0], 3.186, ventSpots[i][1]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    ventInst.setMatrixAt(i, dummy.matrix);
  }
  ventInst.instanceMatrix.needsUpdate = true;
  group.add(ventInst);

  // === INDONESIAN TWIN WALL POWER OUTLETS (STOP KONTAK) (Instanced — 1 draw call) ===
  const outletSpots: Array<[number, number, number, number]> = [
    // [x, y, z, rotY]
    [-11.5, 0.36, -11.86, 0],
    [-15.86, 0.36, -7.2, Math.PI / 2],
    [-7.14, 0.36, -5.8, -Math.PI / 2],
    [-6.86, 0.36, -5.8, Math.PI / 2],
    [-3.2, 0.36, -11.86, 0],
    [0.86, 0.36, -5.8, -Math.PI / 2],
    [1.14, 0.36, -5.8, Math.PI / 2],
    [5.0, 0.36, -11.86, 0],
    [8.86, 0.36, -5.8, -Math.PI / 2],
    [-13.4, 0.36, 11.86, Math.PI],
    [-8.4, 0.36, 11.86, Math.PI],
    [-3.5, 0.36, 11.86, Math.PI],
    [2.8, 0.36, 11.86, Math.PI],
    [9.0, 0.36, 11.86, Math.PI],
    [13.7, 1.16, 11.86, Math.PI], // Pantry countertop outlet
    [-0.35, 0.36, -2.06, 0], // Corridor Wi-Fi outlet
  ];
  const outletGeo = new THREE.BoxGeometry(0.16, 0.085, 0.022);
  const outletMat = new THREE.MeshStandardMaterial({
    map: pack.outletPlate,
    roughness: 0.36,
    metalness: 0.08,
  });
  const outletInst = new THREE.InstancedMesh(outletGeo, outletMat, outletSpots.length);
  for (let i = 0; i < outletSpots.length; i++) {
    const [ox, oy, oz, orot] = outletSpots[i];
    dummy.position.set(ox, oy, oz);
    dummy.rotation.set(0, orot, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    outletInst.setMatrixAt(i, dummy.matrix);
  }
  outletInst.instanceMatrix.needsUpdate = true;
  group.add(outletInst);

  // === WALL-MOUNTED SECURITY CCTV CAMERAS (Corridor, Server Room, IT Hub, Printer) ===
  const cctvBodyMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.32, metalness: 0.25 });
  const cctvLensMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.12, metalness: 0.72 });
  const cctvLedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  const addCctv = (x: number, y: number, z: number, yaw: number) => {
    const cg = new THREE.Group();
    const mount = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.03), trimMat);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 8), trimMat);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(0, 0, 0.07);
    const head = new THREE.Group();
    head.position.set(0, -0.02, 0.14);
    head.rotation.x = 0.26; // angled slightly downward toward floor
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.15, 10), cctvBodyMat);
    housing.rotation.x = Math.PI / 2;
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.02, 0.17), cctvBodyMat);
    hood.position.set(0, 0.042, 0.01);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.02, 10), cctvLensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0, 0.078);
    const irLed = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), cctvLedMat);
    irLed.position.set(0.024, 0.018, 0.078);
    head.add(housing, hood, lens, irLed);
    cg.add(mount, arm, head);
    cg.position.set(x, y, z);
    cg.rotation.y = yaw;
    group.add(cg);
  };
  addCctv(-15.85, 2.86, 1.85, Math.PI * 0.38); // Corridor West
  addCctv(15.85, 2.86, -1.85, -Math.PI * 0.62); // Corridor East
  addCctv(9.16, 2.86, -2.55, Math.PI * 0.28); // Server Room entrance
  addCctv(-7.16, 2.86, -2.55, -Math.PI * 0.72); // IT Support Hub
  addCctv(-1.16, 2.86, 2.55, -Math.PI * 0.28); // Printer Area

  // === WALL-MOUNTED RED APAR FIRE EXTINGUISHERS (Server Room & Corridor Safety) ===
  const aparRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.34, metalness: 0.38 });
  const aparBlackMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.75 });
  const addFireExtinguisher = (x: number, z: number, rotY: number) => {
    const fg = new THREE.Group();
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.44, 12), aparRedMat);
    tank.position.y = 0.68;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), aparRedMat);
    dome.position.y = 0.90;
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.08, 8), aparBlackMat);
    valve.position.y = 0.98;
    const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.032, 0.16, 8), aparBlackMat);
    horn.position.set(0.075, 0.86, 0.04);
    horn.rotation.z = -0.35;
    const labelBand = new THREE.Mesh(new THREE.CylinderGeometry(0.077, 0.077, 0.10, 12), lightBezelMat);
    labelBand.position.y = 0.72;
    fg.add(tank, dome, valve, horn, labelBand);
    fg.position.set(x, 0, z);
    fg.rotation.y = rotY;
    group.add(fg);
  };
  addFireExtinguisher(9.26, -3.55, Math.PI / 2); // Server Room CO2 APAR
  addFireExtinguisher(-6.85, -1.96, 0); // Main Corridor APAR

  return {
    group,
    textures,
    daylightPools,
    windowMat,
    rainOverlayMat,
    rainOverlayTex,
    daylightPoolMat,
    lightPanelMat,
    updateWallClock: liveClock.updateMinute,
  };
}
