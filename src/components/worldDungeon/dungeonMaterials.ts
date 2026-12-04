import * as THREE from 'three';
import { DungeonDefinition } from '../../utils/worldDungeonLogic';

export interface DungeonMaterialSet {
  floorMat: THREE.MeshStandardMaterial;
  wallMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  darkIronMat: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshStandardMaterial;
  goldTrimMat: THREE.MeshStandardMaterial;
  lavaMat: THREE.MeshStandardMaterial;
  crystalMat: THREE.MeshStandardMaterial;
  secretRuneMat: THREE.MeshStandardMaterial;
  mossMat: THREE.MeshStandardMaterial;
  amberGlowMat: THREE.MeshStandardMaterial;
  sanctuaryGlowMat: THREE.MeshStandardMaterial;
  crimsonGlowMat: THREE.MeshStandardMaterial;
  poisonGlowMat: THREE.MeshStandardMaterial;
  textures: THREE.Texture[];
  materials: THREE.Material[];
}

function createStoneTexturePair(
  baseHex: string,
  mortarHex: string,
  rows: number,
  cols: number,
  useMoss: boolean,
  mossStrength: number
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = mortarHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#262626';
  bCtx.fillRect(0, 0, size, size);

  const baseColor = new THREE.Color(baseHex);
  const tileW = size / cols;
  const tileH = size / rows;

  // Deterministic pseudo-random helper so textures look rich and consistent
  let seed = 41327;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? tileW * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const x = c * tileW + offset + 3;
      const y = r * tileH + 3;
      const w = tileW - 6;
      const h = tileH - 6;

      const shade = 0.84 + rand() * 0.34;
      const blockColor = baseColor.clone().multiplyScalar(shade);
      cCtx.fillStyle = `#${blockColor.getHexString()}`;
      cCtx.fillRect(x, y, w, h);

      // Subtle bevel highlight on top-left stone edge
      cCtx.fillStyle = 'rgba(255,255,255,0.06)';
      cCtx.fillRect(x, y, w, 3);
      cCtx.fillRect(x, y, 3, h);

      const bumpLum = Math.round(145 + rand() * 80);
      bCtx.fillStyle = `rgb(${bumpLum},${bumpLum},${bumpLum})`;
      bCtx.fillRect(x, y, w, h);
    }
  }

  // Stone grain speckles
  for (let i = 0; i < 1600; i++) {
    const sx = rand() * size;
    const sy = rand() * size;
    const sr = 1 + rand() * 2.4;
    const bright = rand() > 0.5;
    cCtx.fillStyle = bright ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.08)';
    cCtx.fillRect(sx, sy, sr, sr);
    bCtx.fillStyle = bright ? 'rgba(220,220,220,0.18)' : 'rgba(50,50,50,0.2)';
    bCtx.fillRect(sx, sy, sr, sr);
  }

  // Optional damp moss crevices for Sunken Crystal Sanctum
  if (useMoss) {
    for (let i = 0; i < Math.round(90 * mossStrength); i++) {
      const mx = rand() * size;
      const my = rand() * size;
      const radius = 8 + rand() * 22;
      const grad = cCtx.createRadialGradient(mx, my, 1, mx, my, radius);
      grad.addColorStop(0, 'rgba(52, 118, 72, 0.38)');
      grad.addColorStop(1, 'rgba(52, 118, 72, 0)');
      cCtx.fillStyle = grad;
      cCtx.beginPath();
      cCtx.arc(mx, my, radius, 0, Math.PI * 2);
      cCtx.fill();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  return { map, bumpMap };
}

function createWoodTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4e331e';
  ctx.fillRect(0, 0, size, size);

  const plankCount = 5;
  const pw = size / plankCount;
  for (let p = 0; p < plankCount; p++) {
    ctx.fillStyle = p % 2 === 0 ? '#5c3c24' : '#4a301d';
    ctx.fillRect(p * pw + 2, 0, pw - 4, size);
    ctx.fillStyle = 'rgba(20,10,5,0.35)';
    for (let g = 0; g < 16; g++) {
      ctx.fillRect(p * pw + 4 + (g * 3.1) % (pw - 8), 0, 1.5, size);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createLavaTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3a0d06';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 26; i++) {
    const x = (i * 53) % size;
    const y = (i * 97) % size;
    const rad = 18 + (i % 4) * 10;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, '#fbbf24');
    g.addColorStop(0.45, '#f97316');
    g.addColorStop(1, 'rgba(124, 45, 18, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createDungeonMaterialSet(def: DungeonDefinition): DungeonMaterialSet {
  const floorTex = createStoneTexturePair(
    def.themePalette.floorBaseHex,
    '#0d1017',
    4,
    4,
    def.themePalette.useMoss,
    1.1
  );
  const wallTex = createStoneTexturePair(
    def.themePalette.wallBaseHex,
    '#10131c',
    5,
    3,
    def.themePalette.useMoss,
    0.75
  );
  const woodTex = createWoodTexture();
  const lavaTex = createLavaTexture();

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: floorTex.map,
    bumpMap: floorTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.84,
    metalness: 0.08,
  });

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: wallTex.map,
    bumpMap: wallTex.bumpMap,
    bumpScale: 0.055,
    roughness: 0.88,
    metalness: 0.06,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: def.themePalette.trimHex,
    roughness: 0.68,
    metalness: 0.16,
  });

  const darkIronMat = new THREE.MeshStandardMaterial({
    color: '#202632',
    roughness: 0.36,
    metalness: 0.82,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: woodTex,
    roughness: 0.78,
    metalness: 0.05,
  });

  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    emissive: '#92400e',
    emissiveIntensity: 0.25,
    roughness: 0.28,
    metalness: 0.86,
  });

  const lavaMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: lavaTex,
    emissive: '#ea580c',
    emissiveMap: lavaTex,
    emissiveIntensity: 1.5,
    roughness: 0.55,
  });

  const crystalMat = new THREE.MeshStandardMaterial({
    color: '#67e8f9',
    emissive: '#0891b2',
    emissiveIntensity: 1.25,
    roughness: 0.14,
    metalness: 0.22,
  });

  const secretRuneMat = new THREE.MeshStandardMaterial({
    color: '#a855f7',
    emissive: '#9333ea',
    emissiveIntensity: 0.95,
    roughness: 0.25,
    metalness: 0.4,
  });

  const mossMat = new THREE.MeshStandardMaterial({
    color: '#2d5a3c',
    roughness: 0.94,
    metalness: 0.02,
  });

  const amberGlowMat = new THREE.MeshStandardMaterial({
    color: '#fb923c',
    emissive: '#ea580c',
    emissiveIntensity: 1.45,
    roughness: 0.2,
  });

  const sanctuaryGlowMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });

  const crimsonGlowMat = new THREE.MeshStandardMaterial({
    color: '#f87171',
    emissive: '#dc2626',
    emissiveIntensity: 1.35,
    roughness: 0.25,
  });

  const poisonGlowMat = new THREE.MeshStandardMaterial({
    color: '#84cc16',
    emissive: '#4d7c0f',
    emissiveIntensity: 1.25,
    roughness: 0.35,
  });

  return {
    floorMat,
    wallMat,
    trimMat,
    darkIronMat,
    woodMat,
    goldTrimMat,
    lavaMat,
    crystalMat,
    secretRuneMat,
    mossMat,
    amberGlowMat,
    sanctuaryGlowMat,
    crimsonGlowMat,
    poisonGlowMat,
    textures: [floorTex.map, floorTex.bumpMap, wallTex.map, wallTex.bumpMap, woodTex, lavaTex],
    materials: [
      floorMat,
      wallMat,
      trimMat,
      darkIronMat,
      woodMat,
      goldTrimMat,
      lavaMat,
      crystalMat,
      secretRuneMat,
      mossMat,
      amberGlowMat,
      sanctuaryGlowMat,
      crimsonGlowMat,
      poisonGlowMat,
    ],
  };
}

export function disposeDungeonMaterialSet(set: DungeonMaterialSet): void {
  for (const tex of set.textures) {
    tex.dispose();
  }
  for (const mat of set.materials) {
    mat.dispose();
  }
}
