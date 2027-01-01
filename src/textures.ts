import * as THREE from 'three';
import type { NpcAppearance } from './types';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

// Deterministic pseudo-random helper for crisp procedural grain
function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export interface OfficeTexturePack {
  woodLight: THREE.CanvasTexture;
  woodDark: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  chairFabric: THREE.CanvasTexture;
  chairLeather: THREE.CanvasTexture;
  carpetOffice: THREE.CanvasTexture;
  carpetIt: THREE.CanvasTexture;
  carpetMeeting: THREE.CanvasTexture;
  carpetBump: THREE.CanvasTexture;
  tileCorridor: THREE.CanvasTexture;
  tilePantry: THREE.CanvasTexture;
  pantryBacksplash: THREE.CanvasTexture;
  wallPlaster: THREE.CanvasTexture;
  wallBump: THREE.CanvasTexture;
  wallAccent: THREE.CanvasTexture;
  wallFinanceSage: THREE.CanvasTexture;
  wallHrdClay: THREE.CanvasTexture;
  wallMarketingStudio: THREE.CanvasTexture;
  wallWoodSlat: THREE.CanvasTexture;
  wallServerSlate: THREE.CanvasTexture;
  ceilingGrid: THREE.CanvasTexture;
  brushedMetal: THREE.CanvasTexture;
  metalBump: THREE.CanvasTexture;
  serverMesh: THREE.CanvasTexture;
  glassPartition: THREE.CanvasTexture;
  keyboardKeys: THREE.CanvasTexture;
  documentPage: THREE.CanvasTexture;
  esdMat: THREE.CanvasTexture;
  rubberGrip: THREE.CanvasTexture;
  // Hardware & Server Room high-craft textures
  moboPcb: THREE.CanvasTexture;
  moboBump: THREE.CanvasTexture;
  ramLabel: THREE.CanvasTexture;
  nvmeLabel: THREE.CanvasTexture;
  sataSsdLabel: THREE.CanvasTexture;
  hddLabel: THREE.CanvasTexture;
  psuLabel: THREE.CanvasTexture;
  switchFace: THREE.CanvasTexture;
  patchPanelFace: THREE.CanvasTexture;
  upsLcdFace: THREE.CanvasTexture;
  // Lived-in office detail textures
  cardboardBox: THREE.CanvasTexture;
  outletPlate: THREE.CanvasTexture;
  ceilingVent: THREE.CanvasTexture;
  woodWorn: THREE.CanvasTexture;
  fabricBackpack: THREE.CanvasTexture;
  all: THREE.Texture[];
}

let cachedOfficePack: OfficeTexturePack | null = null;

function createWoodTexture(baseHex: string, grainHex: string, knotHex: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  const planks = 4;
  const plankH = 256 / planks;
  for (let p = 0; p < planks; p++) {
    const py = p * plankH;
    // Slight warm/cool tone shift per plank
    ctx.fillStyle = p % 2 === 0 ? 'rgba(255,248,235,0.045)' : 'rgba(20,10,4,0.055)';
    ctx.fillRect(0, py, 256, plankH);

    // Rich wood grain fibers
    ctx.strokeStyle = grainHex;
    ctx.lineWidth = 1.1;
    for (let y = 0; y < plankH; y += 2.2) {
      ctx.globalAlpha = 0.14 + hash2d(p * 3.1, y) * 0.24;
      ctx.beginPath();
      const wave = (p + 1) * 1.45;
      for (let x = 0; x <= 256; x += 12) {
        const dy = Math.sin((x / 256) * Math.PI * 2 + wave) * 2.4 + (hash2d(x, y + py) - 0.5) * 1.1;
        if (x === 0) ctx.moveTo(x, py + y + dy);
        else ctx.lineTo(x, py + y + dy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Subtle desk wear sheen along plank center
    const wearGrad = ctx.createRadialGradient(128, py + plankH * 0.5, 12, 128, py + plankH * 0.5, 110);
    wearGrad.addColorStop(0, 'rgba(255, 250, 240, 0.04)');
    wearGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = wearGrad;
    ctx.fillRect(0, py, 256, plankH);

    // Subtle natural wood knot
    const kx = 44 + p * 54;
    const ky = py + plankH * 0.52;
    ctx.fillStyle = knotHex;
    ctx.globalAlpha = 0.2;
    ctx.beginPath();
    ctx.ellipse(kx, ky, 9, 3.6, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Plank bevel seam
    ctx.fillStyle = 'rgba(22, 13, 6, 0.28)';
    ctx.fillRect(0, py, 256, 1.5);
    ctx.fillStyle = 'rgba(255, 245, 230, 0.08)';
    ctx.fillRect(0, py + 1.5, 256, 1);
  }
  return finalizeTexture(c, 2, 2, true);
}

function createWoodBumpTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  const plankH = 64;
  for (let p = 0; p < 4; p++) {
    const py = p * plankH;
    for (let y = 0; y < plankH; y += 2) {
      const v = Math.floor(114 + hash2d(p * 11, y) * 28);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, py + y, 256, 2);
    }
    ctx.fillStyle = '#383838';
    ctx.fillRect(0, py, 256, 2);
  }
  return finalizeTexture(c, 2, 2, false);
}

function createChairFabricTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#253244';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const alt = ((x + y) / 4) % 2 === 0;
      ctx.fillStyle = alt ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.14)';
      ctx.fillRect(x, y, 3, 2);
      ctx.fillStyle = alt ? 'rgba(0,0,0,0.09)' : 'rgba(255,255,255,0.045)';
      ctx.fillRect(x + 1, y + 2, 2, 2);
    }
  }
  return finalizeTexture(c, 4, 4, true);
}

function createChairLeatherTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#1d2532';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 3) {
    for (let x = 0; x < 128; x += 3) {
      const v = hash2d(x * 0.7, y * 0.7);
      ctx.fillStyle = v > 0.5 ? `rgba(255,255,255,${(v - 0.5) * 0.085})` : `rgba(0,0,0,${(0.5 - v) * 0.15})`;
      ctx.fillRect(x, y, 3, 3);
    }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.setLineDash([4, 3]);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 32);
  ctx.lineTo(128, 32);
  ctx.moveTo(0, 96);
  ctx.lineTo(128, 96);
  ctx.stroke();
  return finalizeTexture(c, 2, 2, true);
}

function createCarpetTileTexture(baseA: string, baseB: string, repeatX = 16, repeatY = 12): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseA;
  ctx.fillRect(0, 0, 256, 256);

  const half = 128;
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const ox = tx * half;
      const oy = ty * half;
      const horiz = (tx + ty) % 2 === 0;
      ctx.fillStyle = horiz ? baseA : baseB;
      ctx.fillRect(ox, oy, half, half);

      for (let i = 0; i < half; i += 4) {
        const alpha = 0.05 + hash2d(i, tx * 7 + ty * 13) * 0.065;
        ctx.fillStyle = i % 8 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(15,23,42,${alpha})`;
        if (horiz) ctx.fillRect(ox, oy + i, half, 2);
        else ctx.fillRect(ox + i, oy, 2, half);
      }
      for (let s = 0; s < 180; s++) {
        const sx = ox + Math.floor(hash2d(s, tx * 31 + 3) * half);
        const sy = oy + Math.floor(hash2d(s, ty * 29 + 7) * half);
        ctx.fillStyle = s % 2 === 0 ? 'rgba(255,255,255,0.065)' : 'rgba(15,23,42,0.09)';
        ctx.fillRect(sx, sy, 2, 2);
      }
    }
  }
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 126, 126);
  ctx.strokeRect(129, 1, 126, 126);
  ctx.strokeRect(1, 129, 126, 126);
  ctx.strokeRect(129, 129, 126, 126);
  return finalizeTexture(c, repeatX, repeatY, true);
}

function createCarpetBumpTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const v = Math.floor(105 + hash2d(x * 1.3, y * 1.7) * 46);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  return finalizeTexture(c, 16, 12, false);
}

function createCorridorTileTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  // Warm honed travertine-sandstone porcelain tone (inviting corporate lobby feel, no stark white glare)
  ctx.fillStyle = '#d3c8b8';
  ctx.fillRect(0, 0, 256, 256);

  const half = 128;
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const ox = tx * half;
      const oy = ty * half;
      const grad = ctx.createLinearGradient(ox, oy, ox + half, oy + half);
      grad.addColorStop(0, (tx + ty) % 2 === 0 ? '#ddd3c4' : '#d5cab9');
      grad.addColorStop(1, '#c9bdaa');
      ctx.fillStyle = grad;
      ctx.fillRect(ox + 2, oy + 2, half - 4, half - 4);

      // Subtle warm travertine mineral vein & micro-speckle
      ctx.strokeStyle = 'rgba(130, 110, 88, 0.16)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ox + 12, oy + 24 + tx * 20);
      ctx.bezierCurveTo(ox + 48, oy + 55, ox + 78, oy + 32, ox + 114, oy + 96);
      ctx.stroke();

      for (let s = 0; s < 40; s++) {
        const sx = ox + 4 + Math.floor(hash2d(s, tx * 19 + ty * 7) * (half - 8));
        const sy = oy + 4 + Math.floor(hash2d(s + 9, ty * 23 + tx * 5) * (half - 8));
        ctx.fillStyle = s % 2 === 0 ? 'rgba(255,250,240,0.09)' : 'rgba(92,75,58,0.07)';
        ctx.fillRect(sx, sy, 2, 2);
      }
    }
  }
  ctx.strokeStyle = '#9e907d';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, 125, 125);
  ctx.strokeRect(129.5, 1.5, 125, 125);
  ctx.strokeRect(1.5, 129.5, 125, 125);
  ctx.strokeRect(129.5, 129.5, 125, 125);
  return finalizeTexture(c, 16, 3, true);
}

function createPantryTileTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  // Warm terracotta-cream café floor tiles
  ctx.fillStyle = '#d4bca4';
  ctx.fillRect(0, 0, 256, 256);
  const sz = 64;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const warm = (x + y) % 2 === 0;
      ctx.fillStyle = warm ? '#e2d0bc' : '#cfb59b';
      ctx.fillRect(x * sz + 2, y * sz + 2, sz - 4, sz - 4);
      ctx.strokeStyle = '#9a8068';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * sz + 1, y * sz + 1, sz - 2, sz - 2);
    }
  }
  return finalizeTexture(c, 5, 9, true);
}

function createPantryBacksplashTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  // Warm artisan subway tile backsplash (sage-cream & warm terracotta grout)
  ctx.fillStyle = '#cbbba6';
  ctx.fillRect(0, 0, 256, 256);
  const tileH = 32;
  const tileW = 64;
  for (let row = 0; row < 8; row++) {
    const offset = (row % 2) * (tileW / 2);
    for (let col = -1; col < 5; col++) {
      const tx = col * tileW + offset;
      const ty = row * tileH;
      const tone = hash2d(col + 5, row + 3);
      ctx.fillStyle =
        tone > 0.66 ? '#e9e1d2' : tone > 0.33 ? '#dfe6dc' : '#eedbc8';
      ctx.fillRect(tx + 2, ty + 2, tileW - 4, tileH - 4);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(tx + 3, ty + 3, tileW - 6, 4);
    }
  }
  return finalizeTexture(c, 3, 2, true);
}

function createWallPlasterTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  // Warm sunlit cream-ivory plaster (cozy modern Indonesian office, never sterile grey)
  ctx.fillStyle = '#ede4d3';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      const v = hash2d(x, y);
      ctx.fillStyle = v > 0.5 ? 'rgba(255,250,240,0.08)' : 'rgba(130,112,90,0.055)';
      ctx.fillRect(x, y, 4, 4);
    }
  }
  // Subtle vertical architectural drywall reveal seam
  ctx.fillStyle = 'rgba(145, 128, 108, 0.16)';
  ctx.fillRect(127, 0, 2, 256);
  ctx.fillStyle = 'rgba(255, 252, 245, 0.22)';
  ctx.fillRect(129, 0, 1, 256);
  return finalizeTexture(c, 4, 1, true);
}

function createWallBumpTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const v = Math.floor(118 + hash2d(x * 0.9, y * 1.1) * 20);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  return finalizeTexture(c, 4, 1, false);
}

function createFlutedWallTexture(baseHex: string, repeatX = 5): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = 'rgba(255,250,240,0.08)';
    ctx.fillRect(x, 0, 6, 256);
    ctx.fillStyle = 'rgba(15,20,28,0.22)';
    ctx.fillRect(x + 12, 0, 4, 256);
  }
  // Subtle horizontal chair-rail shadow line
  ctx.fillStyle = 'rgba(15,20,28,0.12)';
  ctx.fillRect(0, 178, 256, 3);
  return finalizeTexture(c, repeatX, 1, true);
}

function createWallAccentTexture(): THREE.CanvasTexture {
  // Deep petrol-teal acoustic slats for IT Support Hub & corridor end caps
  return createFlutedWallTexture('#1f4b57', 5);
}

function createWallFinanceSageTexture(): THREE.CanvasTexture {
  // Calm warm sage-olive acoustic accent for Finance Dept
  return createFlutedWallTexture('#476554', 4);
}

function createWallHrdClayTexture(): THREE.CanvasTexture {
  // Warm terracotta-clay accent for HRD Dept
  return createFlutedWallTexture('#8f5443', 4);
}

function createWallMarketingStudioTexture(): THREE.CanvasTexture {
  // Creative warm amber-ochre studio wall for Marketing Dept
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#c28135';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle modern geometric color-block stripes
  ctx.fillStyle = 'rgba(255, 245, 225, 0.08)';
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 14, 256);
  }
  ctx.fillStyle = 'rgba(217, 70, 58, 0.22)';
  ctx.fillRect(0, 196, 256, 18);
  ctx.fillStyle = 'rgba(20, 184, 166, 0.24)';
  ctx.fillRect(0, 216, 256, 10);
  return finalizeTexture(c, 3, 1, true);
}

function createWallWoodSlatTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  // Dark acoustic felt backing
  ctx.fillStyle = '#1b1f26';
  ctx.fillRect(0, 0, 256, 256);
  // Warm walnut vertical slats for Meeting Room & Supervisor Office
  for (let x = 0; x < 256; x += 20) {
    const grad = ctx.createLinearGradient(x, 0, x + 13, 0);
    grad.addColorStop(0, '#9a6e47');
    grad.addColorStop(0.5, '#b08258');
    grad.addColorStop(1, '#785130');
    ctx.fillStyle = grad;
    ctx.fillRect(x + 2, 0, 13, 256);
    // Fine vertical wood grain
    ctx.fillStyle = 'rgba(42, 24, 10, 0.14)';
    ctx.fillRect(x + 6, 0, 1.5, 256);
    ctx.fillRect(x + 11, 0, 1, 256);
  }
  return finalizeTexture(c, 4, 1, true);
}

function createWallServerSlateTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  // Technical dark charcoal-slate perforated acoustic wall panels for Server Room
  ctx.fillStyle = '#1b2432';
  ctx.fillRect(0, 0, 256, 256);
  // Modular panel grid
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 124, 124);
  ctx.strokeRect(130, 2, 124, 124);
  ctx.strokeRect(2, 130, 124, 124);
  ctx.strokeRect(130, 130, 124, 124);
  // Subtle cyan technical accent stripe along mid-height
  ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.fillRect(0, 126, 256, 4);
  // Acoustic micro-dots
  ctx.fillStyle = 'rgba(10, 15, 26, 0.45)';
  for (let y = 12; y < 250; y += 12) {
    for (let x = 12; x < 250; x += 12) {
      ctx.fillRect(x, y, 2, 2);
    }
  }
  return finalizeTexture(c, 3, 1, true);
}

function createCeilingGridTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#e2e7ee';
  ctx.fillRect(0, 0, 256, 256);
  // Acoustic ceiling tile speckle
  for (let i = 0; i < 320; i++) {
    const x = Math.floor(hash2d(i, 3.1) * 256);
    const y = Math.floor(hash2d(i, 7.9) * 256);
    ctx.fillStyle = 'rgba(100, 116, 139, 0.14)';
    ctx.fillRect(x, y, 2, 2);
  }
  // T-bar grid
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 124);
  ctx.strokeRect(130, 2, 124, 124);
  ctx.strokeRect(2, 130, 124, 124);
  ctx.strokeRect(130, 130, 124, 124);
  return finalizeTexture(c, 16, 12, true);
}

function createBrushedMetalTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#526074';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y++) {
    const v = hash2d(y * 1.3, 9.7);
    ctx.fillStyle = v > 0.5 ? `rgba(255,255,255,${(v - 0.5) * 0.18})` : `rgba(15,23,42,${(0.5 - v) * 0.2})`;
    ctx.fillRect(0, y, 128, 1);
  }
  // Subtle edge wear highlight
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 126, 126);
  return finalizeTexture(c, 2, 2, true);
}

function createMetalBumpTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y++) {
    const v = Math.floor(110 + hash2d(y * 2.1, 4.3) * 36);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 128, 1);
  }
  return finalizeTexture(c, 2, 2, false);
}

function createServerMeshTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#070b12';
  for (let y = 4; y < 128; y += 8) {
    const offset = (y / 8) % 2 === 0 ? 0 : 4;
    for (let x = 4 + offset; x < 128; x += 8) {
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#334155';
  for (let y = 0; y < 128; y += 32) {
    ctx.fillRect(0, y, 128, 2);
  }
  return finalizeTexture(c, 2, 4, true);
}

function createGlassPartitionTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = 'rgba(186, 230, 253, 0.18)';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = 'rgba(241, 245, 249, 0.40)';
  ctx.fillRect(0, 96, 256, 64);
  ctx.fillStyle = 'rgba(20, 184, 166, 0.36)';
  ctx.fillRect(0, 92, 256, 4);
  ctx.fillRect(0, 160, 256, 4);
  return finalizeTexture(c, 2, 1, true);
}

function createKeyboardTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 96);
  ctx.fillStyle = '#18202c';
  ctx.fillRect(0, 0, 256, 96);
  for (let r = 0; r < 5; r++) {
    for (let col = 0; col < 15; col++) {
      if (r === 4 && col >= 4 && col <= 9) continue;
      ctx.fillStyle = '#2d3a4f';
      ctx.fillRect(8 + col * 16, 10 + r * 16, 13, 12);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(9 + col * 16, 10 + r * 16, 11, 2);
    }
  }
  ctx.fillStyle = '#2d3a4f';
  ctx.fillRect(72, 74, 93, 12);
  return finalizeTexture(c, 1, 1, true);
}

function createDocumentTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 160);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 128, 160);
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(12, 14, 104, 10);
  ctx.fillStyle = '#94a3b8';
  for (let y = 34; y < 142; y += 10) {
    const w = 64 + ((y * 17) % 40);
    ctx.fillRect(12, y, w, 4);
  }
  return finalizeTexture(c, 1, 1, true);
}

function createEsdMatTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#0e3647';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(45, 212, 191, 0.25)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 256; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 248, 248);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('ESD SAFE MAT • 10^6 OHM', 14, 240);
  return finalizeTexture(c, 1, 1, true);
}

function createRubberGripTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#181c22';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 6) {
    for (let x = 0; x < 128; x += 6) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(x, y, 2, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.fillRect(x + 2, y + 2, 3, 3);
    }
  }
  return finalizeTexture(c, 2, 2, true);
}

// === HIGH-CRAFT PC HARDWARE & SERVER ROOM TEXTURES ===

function createMoboPcbTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  // Deep matte dark-emerald/charcoal solder mask
  ctx.fillStyle = '#0e2922';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle fiberglass weave micro-grid
  ctx.fillStyle = 'rgba(255,255,255,0.018)';
  for (let y = 0; y < 512; y += 4) ctx.fillRect(0, y, 512, 1);
  for (let x = 0; x < 512; x += 4) ctx.fillRect(x, 0, 1, 512);

  // Realistic copper circuit bus traces (angled 45-deg PCB routing)
  ctx.strokeStyle = 'rgba(34, 139, 102, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    const sx = 80 + i * 14;
    ctx.beginPath();
    ctx.moveTo(sx, 110);
    ctx.lineTo(sx, 210 + (i % 4) * 18);
    ctx.lineTo(sx + 48, 258 + (i % 4) * 18);
    ctx.lineTo(sx + 48, 430);
    ctx.stroke();
  }
  // Horizontal memory bus traces between CPU socket and DIMM slots
  ctx.strokeStyle = 'rgba(45, 180, 130, 0.45)';
  ctx.lineWidth = 1.5;
  for (let y = 115; y < 275; y += 6) {
    ctx.beginPath();
    ctx.moveTo(210, y);
    ctx.lineTo(315, y);
    ctx.stroke();
  }

  // Gold solder vias & SMD pads
  ctx.fillStyle = '#d4a13e';
  for (let i = 0; i < 140; i++) {
    const vx = 24 + Math.floor(hash2d(i, 1.7) * 464);
    const vy = 24 + Math.floor(hash2d(i, 5.3) * 464);
    ctx.beginPath();
    ctx.arc(vx, vy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Corner & mid mounting standoff rings (brass/silver)
  const standoffs = [
    [26, 26], [256, 26], [486, 26],
    [26, 256], [256, 256], [486, 256],
    [26, 486], [256, 486], [486, 486],
  ];
  for (const [sx, sy] of standoffs) {
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#071310';
    ctx.beginPath();
    ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp white silkscreen markings
  ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('NUSA-Q670M PRO', 28, 395);
  ctx.font = 'bold 11px monospace';
  ctx.fillText('DDR4-3200 • LGA1700', 28, 412);
  ctx.fillText('DIMM_A1 A2 B1 B2', 318, 92);
  ctx.fillText('PCIEX16_G4', 96, 336);
  ctx.fillText('M2_NVME_1', 120, 290);
  ctx.fillText('ATX_24P', 432, 232);
  ctx.fillText('CPU_FAN', 228, 52);
  ctx.fillText('F_PANEL', 368, 466);
  ctx.fillText('SATA6G_1-4', 418, 380);
  ctx.fillText('POST LED', 436, 86);

  return finalizeTexture(c, 1, 1, true);
}

function createMoboBumpTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#b0b0b0';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 20; i++) {
    const x = 32 + i * 10;
    ctx.beginPath();
    ctx.moveTo(x, 40);
    ctx.lineTo(x, 120);
    ctx.lineTo(x + 24, 144);
    ctx.lineTo(x + 24, 220);
    ctx.stroke();
  }
  return finalizeTexture(c, 1, 1, false);
}

function createRamLabelTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 64);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, 14, 64);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('8GB DDR4-3200 CL16', 22, 26);
  ctx.fillStyle = '#475569';
  ctx.font = '12px monospace';
  ctx.fillText('1.2V • PC4-25600 • ECC-NO', 22, 46);
  // Mini barcode
  ctx.fillStyle = '#0f172a';
  for (let x = 204; x < 246; x += 4) {
    ctx.fillRect(x, 12, x % 8 === 0 ? 2.5 : 1.2, 40);
  }
  return finalizeTexture(c, 1, 1, true);
}

function createNvmeLabelTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 64);
  ctx.fillStyle = '#0b1726';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#14b8a6';
  ctx.fillRect(0, 0, 256, 8);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('NUSA PRO NVMe M.2', 14, 34);
  ctx.fillStyle = '#5eead4';
  ctx.font = '12px monospace';
  ctx.fillText('1TB • PCIe Gen4 x4 • 2280', 14, 52);
  return finalizeTexture(c, 1, 1, true);
}

function createSataSsdLabelTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 192);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 192);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(0, 0, 256, 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('NUSA SOLID 2.5"', 16, 28);
  ctx.fillStyle = '#93c5fd';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('512 GB SSD', 16, 92);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '14px monospace';
  ctx.fillText('SATA III 6Gb/s • 550MB/s', 16, 126);
  ctx.fillText('S/N: NS-512-SATA-8841', 16, 152);
  return finalizeTexture(c, 1, 1, true);
}

function createHddLabelTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 192);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 256, 192);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(10, 10, 236, 36);
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('ENTERPRISE HDD 3.5"', 20, 34);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('2TB • 7200 RPM', 20, 86);
  ctx.font = '13px monospace';
  ctx.fillStyle = '#334155';
  ctx.fillText('SATA 6Gb/s • 128MB CACHE', 20, 114);
  ctx.fillText('DO NOT COVER BREATHER HOLE', 20, 140);
  // Barcode
  ctx.fillStyle = '#0f172a';
  for (let x = 20; x < 160; x += 5) {
    ctx.fillRect(x, 154, x % 10 === 0 ? 3 : 1.5, 24);
  }
  return finalizeTexture(c, 1, 1, true);
}

function createPsuLabelTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 256, 28);
  ctx.fillStyle = '#09090b';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('NUSA-PWR 500W 80+ BRONZE', 10, 20);
  ctx.fillStyle = '#e4e4e7';
  ctx.font = '12px monospace';
  ctx.fillText('AC INPUT: 200-240V~ 50Hz', 10, 50);
  ctx.fillStyle = '#a1a1aa';
  ctx.fillText('+12V: 38A (456W) | +5V: 18A', 10, 74);
  ctx.fillText('+3.3V: 18A | +5VSB: 2.5A', 10, 96);
  ctx.strokeStyle = '#52525b';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 34, 248, 86);
  return finalizeTexture(c, 1, 1, true);
}

function createSwitchFaceTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 96);
  ctx.fillStyle = '#0c1929';
  ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, 512, 10);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('CORE SW-01 • 24G + 4×SFP+ 10G', 14, 26);

  // 24 RJ45 ports (2 rows of 12)
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 12; col++) {
      const x = 16 + col * 28 + (col >= 6 ? 12 : 0);
      const y = 34 + row * 28;
      ctx.fillStyle = '#020617';
      ctx.fillRect(x, y, 22, 18);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, 22, 18);
      // Link LED
      ctx.fillStyle = (col + row) % 3 === 0 ? '#f59e0b' : '#22c55e';
      ctx.fillRect(x + 2, y + 2, 5, 4);
    }
  }
  // 4 SFP+ Fiber cages on right
  for (let s = 0; s < 4; s++) {
    const sx = 382 + s * 30;
    ctx.fillStyle = '#334155';
    ctx.fillRect(sx, 36, 24, 42);
    ctx.fillStyle = '#020617';
    ctx.fillRect(sx + 3, 42, 18, 28);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(sx + 6, 30, 12, 4);
  }
  return finalizeTexture(c, 1, 1, true);
}

function createPatchPanelFaceTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 80);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 80);
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('CAT6A 24-PORT PATCH PANEL • FLOOR 04', 14, 16);
  for (let i = 0; i < 24; i++) {
    const x = 14 + i * 20 + Math.floor(i / 6) * 6;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x, 22, 16, 12);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 9px monospace';
    ctx.fillText(String(i + 1).padStart(2, '0'), x + 2, 31);
    ctx.fillStyle = '#020617';
    ctx.fillRect(x, 38, 16, 24);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, 38, 16, 24);
  }
  return finalizeTexture(c, 1, 1, true);
}

function createUpsLcdFaceTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#041e2f';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 120);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('ONLINE 220V AC • 50Hz', 14, 30);
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 26px monospace';
  ctx.fillText('BAT 100%', 14, 70);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('LOAD: 38% (1140W)', 14, 102);
  // Battery bar segments
  for (let b = 0; b < 5; b++) {
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(166 + b * 15, 48, 11, 24);
  }
  return finalizeTexture(c, 1, 1, true);
}

function createCardboardBoxTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  // Warm corrugated kraft cardboard base
  ctx.fillStyle = '#b88f60';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle horizontal corrugation ribs + paper fibers
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(65, 42, 18, 0.08)' : 'rgba(255, 236, 200, 0.05)';
    ctx.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 160; i++) {
    const x = Math.floor(hash2d(i, 4.1) * 256);
    const y = Math.floor(hash2d(i, 8.7) * 256);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(70, 46, 20, 0.14)' : 'rgba(235, 210, 170, 0.12)';
    ctx.fillRect(x, y, 3, 2);
  }
  // Translucent tan packing tape across seam
  ctx.fillStyle = 'rgba(218, 178, 112, 0.72)';
  ctx.fillRect(0, 112, 256, 32);
  ctx.strokeStyle = 'rgba(92, 60, 25, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();
  // Shipping / IT Asset inventory label
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(22, 24, 116, 68);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('IT ASSET / STOK', 28, 42);
  ctx.font = '10px monospace';
  ctx.fillText('PT NUSANTARA', 28, 56);
  for (let bx = 28; bx < 126; bx += 4) {
    ctx.fillRect(bx, 64, bx % 8 === 0 ? 2.5 : 1.2, 22);
  }
  // Subtle red FRAGILE / HANDLE WITH CARE stencil
  ctx.strokeStyle = 'rgba(185, 28, 28, 0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(156, 172, 78, 42);
  ctx.fillStyle = 'rgba(185, 28, 28, 0.72)';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('FRAGILE', 166, 197);
  // Subtle corner scuff wear
  ctx.strokeStyle = 'rgba(55, 34, 14, 0.25)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 250);
  return finalizeTexture(c, 1, 1, true);
}

function createOutletPlateTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 64);
  // White Indonesian/EU twin Schuko wall outlet faceplate
  ctx.fillStyle = '#eef2f6';
  ctx.fillRect(0, 0, 128, 64);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 124, 60);
  for (const cx of [38, 90]) {
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(cx, 32, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Twin round pin holes
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx - 7, 32, 3.2, 0, Math.PI * 2);
    ctx.arc(cx + 7, 32, 3.2, 0, Math.PI * 2);
    ctx.fill();
    // Brass ground clips top/bottom
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(cx - 2, 14, 4, 4);
    ctx.fillRect(cx - 2, 46, 4, 4);
  }
  return finalizeTexture(c, 1, 1, true);
}

function createCeilingVentTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 128, 128);
  // Concentric 4-way HVAC diffuser louvers
  for (let i = 0; i < 4; i++) {
    const pad = 10 + i * 14;
    const sz = 128 - pad * 2;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(pad, pad, sz, sz);
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(pad + 5, pad + 5, sz - 10, sz - 10);
  }
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(54, 54, 20, 20);
  return finalizeTexture(c, 1, 1, true);
}

function createFabricBackpackTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#273449';
  ctx.fillRect(0, 0, 128, 128);
  // Cross-hatch ballistic nylon weave
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      ctx.fillStyle = (x + y) % 8 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(x, y, 2, 2);
    }
  }
  // Zipper seam across upper third
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(10, 42, 108, 4);
  ctx.fillStyle = '#94a3b8';
  for (let x = 14; x < 114; x += 6) {
    ctx.fillRect(x, 43, 3, 2);
  }
  return finalizeTexture(c, 1, 1, true);
}

export function getOfficeTexturePack(): OfficeTexturePack {
  if (cachedOfficePack) return cachedOfficePack;
  const woodLight = createWoodTexture('#c7935b', '#87572c', '#69401d');
  const woodDark = createWoodTexture('#613f26', '#382213', '#27160b');
  const woodWorn = createWoodTexture('#a97c50', '#704b28', '#523419');
  const woodBump = createWoodBumpTexture();
  const chairFabric = createChairFabricTexture();
  const chairLeather = createChairLeatherTexture();
  const carpetOffice = createCarpetTileTexture('#706a61', '#666058', 16, 12);
  const carpetIt = createCarpetTileTexture('#455b66', '#3d515c', 6, 8);
  const carpetMeeting = createCarpetTileTexture('#3d4e59', '#364550', 6, 8);
  const carpetBump = createCarpetBumpTexture();
  const tileCorridor = createCorridorTileTexture();
  const tilePantry = createPantryTileTexture();
  const pantryBacksplash = createPantryBacksplashTexture();
  const wallPlaster = createWallPlasterTexture();
  const wallBump = createWallBumpTexture();
  const wallAccent = createWallAccentTexture();
  const wallFinanceSage = createWallFinanceSageTexture();
  const wallHrdClay = createWallHrdClayTexture();
  const wallMarketingStudio = createWallMarketingStudioTexture();
  const wallWoodSlat = createWallWoodSlatTexture();
  const wallServerSlate = createWallServerSlateTexture();
  const ceilingGrid = createCeilingGridTexture();
  const brushedMetal = createBrushedMetalTexture();
  const metalBump = createMetalBumpTexture();
  const serverMesh = createServerMeshTexture();
  const glassPartition = createGlassPartitionTexture();
  const keyboardKeys = createKeyboardTexture();
  const documentPage = createDocumentTexture();
  const esdMat = createEsdMatTexture();
  const rubberGrip = createRubberGripTexture();

  const moboPcb = createMoboPcbTexture();
  const moboBump = createMoboBumpTexture();
  const ramLabel = createRamLabelTexture();
  const nvmeLabel = createNvmeLabelTexture();
  const sataSsdLabel = createSataSsdLabelTexture();
  const hddLabel = createHddLabelTexture();
  const psuLabel = createPsuLabelTexture();
  const switchFace = createSwitchFaceTexture();
  const patchPanelFace = createPatchPanelFaceTexture();
  const upsLcdFace = createUpsLcdFaceTexture();

  const cardboardBox = createCardboardBoxTexture();
  const outletPlate = createOutletPlateTexture();
  const ceilingVent = createCeilingVentTexture();
  const fabricBackpack = createFabricBackpackTexture();

  cachedOfficePack = {
    woodLight,
    woodDark,
    woodWorn,
    woodBump,
    chairFabric,
    chairLeather,
    carpetOffice,
    carpetIt,
    carpetMeeting,
    carpetBump,
    tileCorridor,
    tilePantry,
    pantryBacksplash,
    wallPlaster,
    wallBump,
    wallAccent,
    wallFinanceSage,
    wallHrdClay,
    wallMarketingStudio,
    wallWoodSlat,
    wallServerSlate,
    ceilingGrid,
    brushedMetal,
    metalBump,
    serverMesh,
    glassPartition,
    keyboardKeys,
    documentPage,
    esdMat,
    rubberGrip,
    moboPcb,
    moboBump,
    ramLabel,
    nvmeLabel,
    sataSsdLabel,
    hddLabel,
    psuLabel,
    switchFace,
    patchPanelFace,
    upsLcdFace,
    cardboardBox,
    outletPlate,
    ceilingVent,
    fabricBackpack,
    all: [
      woodLight,
      woodDark,
      woodWorn,
      woodBump,
      chairFabric,
      chairLeather,
      carpetOffice,
      carpetIt,
      carpetMeeting,
      carpetBump,
      tileCorridor,
      tilePantry,
      pantryBacksplash,
      wallPlaster,
      wallBump,
      wallAccent,
      wallFinanceSage,
      wallHrdClay,
      wallMarketingStudio,
      wallWoodSlat,
      wallServerSlate,
      ceilingGrid,
      brushedMetal,
      metalBump,
      serverMesh,
      glassPartition,
      keyboardKeys,
      documentPage,
      esdMat,
      rubberGrip,
      moboPcb,
      moboBump,
      ramLabel,
      nvmeLabel,
      sataSsdLabel,
      hddLabel,
      psuLabel,
      switchFace,
      patchPanelFace,
      upsLcdFace,
      cardboardBox,
      outletPlate,
      ceilingVent,
      fabricBackpack,
    ],
  };
  return cachedOfficePack;
}

// === PROCEDURAL NPC TEXTURES (Batik, Formal Shirt, Detailed Faces) ===

const batikCache = new Map<string, THREE.CanvasTexture>();
const faceCache = new Map<string, THREE.CanvasTexture>();
const shirtWeaveCache = new Map<number, THREE.CanvasTexture>();

export function getBatikTexture(
  variant: NonNullable<NpcAppearance['batikVariant']>,
): THREE.CanvasTexture {
  const cached = batikCache.get(variant);
  if (cached) return cached;

  const palettes: Record<
    NonNullable<NpcAppearance['batikVariant']>,
    { bg: string; p1: string; p2: string; accent: string }
  > = {
    parang_navy: { bg: '#172554', p1: '#ca8a04', p2: '#f5e1a4', accent: '#3b82f6' },
    kawung_soga: { bg: '#451a03', p1: '#d97706', p2: '#fef3c7', accent: '#92400e' },
    emerald_gold: { bg: '#064e3b', p1: '#eab308', p2: '#d1fae5', accent: '#10b981' },
    maroon_gold: { bg: '#581c28', p1: '#f59e0b', p2: '#fde68a', accent: '#9f1239' },
  };
  const pal = palettes[variant];
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, 128, 128);

  if (variant === 'parang_navy' || variant === 'maroon_gold') {
    ctx.strokeStyle = pal.p1;
    ctx.lineWidth = 4;
    for (let i = -128; i < 256; i += 22) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 128, 128);
      ctx.stroke();

      ctx.fillStyle = pal.p2;
      for (let d = 0; d < 128; d += 18) {
        ctx.beginPath();
        ctx.ellipse(i + d + 6, d + 4, 4, 2, Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    for (let y = 16; y < 128; y += 32) {
      for (let x = 16; x < 128; x += 32) {
        ctx.fillStyle = pal.p1;
        for (let a = 0; a < 4; a++) {
          const ang = (a * Math.PI) / 2 + Math.PI / 4;
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(ang) * 8, y + Math.sin(ang) * 8, 6, 3.5, ang, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = pal.p2;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(62, 0, 4, 128);

  const tex = finalizeTexture(c, 2, 2, true);
  batikCache.set(variant, tex);
  return tex;
}

export function getShirtWeaveTexture(hexColor: number): THREE.CanvasTexture {
  const cached = shirtWeaveCache.get(hexColor);
  if (cached) return cached;

  const [c, ctx] = makeCanvas(128, 128);
  const col = new THREE.Color(hexColor);
  ctx.fillStyle = `#${col.getHexString()}`;
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(0, y, 128, 2);
  }
  for (let x = 0; x < 128; x += 6) {
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(x, 0, 2, 128);
  }
  const tex = finalizeTexture(c, 2, 2, true);
  shirtWeaveCache.set(hexColor, tex);
  return tex;
}

export function getNpcFaceTexture(app: NpcAppearance): THREE.CanvasTexture {
  const key = `${app.gender}_${app.ageGroup}_${app.skinTone}_${app.expression ?? 'friendly'}_${app.hairColor.toString(16)}`;
  const cached = faceCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = app.skinTone;
  ctx.fillRect(0, 0, 256, 256);

  const cheekGrad = ctx.createRadialGradient(128, 128, 20, 128, 134, 120);
  cheekGrad.addColorStop(0, 'rgba(255,255,255,0.08)');
  cheekGrad.addColorStop(1, 'rgba(40,20,10,0.16)');
  ctx.fillStyle = cheekGrad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = app.gender === 'female' ? 'rgba(225, 105, 115, 0.17)' : 'rgba(180, 95, 75, 0.08)';
  ctx.beginPath();
  ctx.ellipse(76, 152, 20, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(180, 152, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  const hairHex = `#${new THREE.Color(app.hairColor).getHexString()}`;

  ctx.strokeStyle = hairHex;
  ctx.lineCap = 'round';
  ctx.lineWidth = app.gender === 'female' ? 4.5 : 6.5;
  const browY = app.expression === 'serious' ? 98 : 94;
  ctx.beginPath();
  ctx.moveTo(64, browY + 4);
  ctx.quadraticCurveTo(86, browY - 5, 108, browY + (app.expression === 'serious' ? 4 : 1));
  ctx.moveTo(148, browY + (app.expression === 'serious' ? 4 : 1));
  ctx.quadraticCurveTo(170, browY - 5, 192, browY + 4);
  ctx.stroke();

  for (const ex of [86, 170]) {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(ex, 120, 15, app.gender === 'female' ? 11 : 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2d1c14';
    ctx.beginPath();
    ctx.arc(ex, 120, 7.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(ex, 120, 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + 2.6, 117.5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = app.gender === 'female' ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.arc(ex, 121, 14.5, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(72, 42, 26, 0.34)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(128, 116);
  ctx.lineTo(124, 148);
  ctx.quadraticCurveTo(128, 154, 134, 148);
  ctx.stroke();

  if (app.ageGroup === 'senior') {
    ctx.strokeStyle = 'rgba(65, 38, 22, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(96, 156);
    ctx.quadraticCurveTo(88, 174, 94, 188);
    ctx.moveTo(160, 156);
    ctx.quadraticCurveTo(168, 174, 162, 188);
    ctx.stroke();
  }

  const lipColor = app.gender === 'female' ? '#b85662' : '#8c4e43';
  ctx.strokeStyle = lipColor;
  ctx.lineWidth = app.gender === 'female' ? 5 : 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (app.expression === 'serious' || app.expression === 'focused') {
    ctx.moveTo(106, 178);
    ctx.quadraticCurveTo(128, 181, 150, 178);
  } else {
    ctx.moveTo(102, 174);
    ctx.quadraticCurveTo(128, 192, 154, 174);
  }
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.ellipse(128, 184, 10, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  faceCache.set(key, tex);
  return tex;
}

export function applyTextureQualityToAll(
  anisotropy: number,
  useMipmaps: boolean,
  extraTextures: THREE.Texture[] = [],
): void {
  const minFilter = useMipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  const seen = new Set<THREE.Texture>();
  const apply = (tex: THREE.Texture) => {
    if (seen.has(tex)) return;
    seen.add(tex);
    if (tex.anisotropy !== anisotropy || tex.minFilter !== minFilter) {
      tex.anisotropy = anisotropy;
      tex.minFilter = minFilter;
      tex.needsUpdate = true;
    }
  };
  if (cachedOfficePack) {
    for (const t of cachedOfficePack.all) apply(t);
  }
  for (const t of batikCache.values()) apply(t);
  for (const t of faceCache.values()) apply(t);
  for (const t of shirtWeaveCache.values()) apply(t);
  for (const t of extraTextures) apply(t);
}
