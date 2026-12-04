import * as THREE from 'three';
import {
  DungeonChestSpec,
  DungeonDefinition,
  DungeonDoorSpec,
  DungeonPropAnchor,
  DungeonSecretWallSpec,
  DungeonTrapSpec,
  Rect2D,
} from '../../utils/worldDungeonLogic';
import { DungeonMaterialSet } from './dungeonMaterials';

export interface DoorSceneHandle {
  spec: DungeonDoorSpec;
  root: THREE.Group;
  leafPivot: THREE.Group;
  lockBadgeMat: THREE.MeshStandardMaterial;
  openProgress: number;
}

export interface ChestSceneHandle {
  spec: DungeonChestSpec;
  root: THREE.Group;
  lidPivot: THREE.Group;
  auraMesh: THREE.Mesh;
  openProgress: number;
}

export interface SecretWallSceneHandle {
  spec: DungeonSecretWallSpec;
  root: THREE.Group;
  slabGroup: THREE.Group;
  runeMat: THREE.MeshStandardMaterial;
  slideProgress: number;
}

export interface TrapSceneHandle {
  spec: DungeonTrapSpec;
  root: THREE.Group;
  movingPart: THREE.Object3D;
  telegraphRing: THREE.Mesh;
  telegraphMat: THREE.MeshStandardMaterial;
}

export interface DungeonWorldSceneHandles {
  root: THREE.Group;
  doors: Map<string, DoorSceneHandle>;
  chests: Map<string, ChestSceneHandle>;
  secretWalls: Map<string, SecretWallSceneHandle>;
  traps: TrapSceneHandle[];
  flames: THREE.Mesh[];
  crystals: THREE.Object3D[];
  checkpointShrines: Map<string, { crystal: THREE.Object3D; ringMat: THREE.MeshStandardMaterial }>;
  puzzlePedestals: Map<string, { orb: THREE.Mesh; ring: THREE.Mesh; orbMat: THREE.MeshStandardMaterial }>;
  exitPortals: Array<{ outerRing: THREE.Mesh; innerRing: THREE.Mesh; disc: THREE.Mesh }>;
  roomLights: THREE.PointLight[];
  disposableMaterials: THREE.Material[];
}

interface Interval {
  start: number;
  end: number;
}

function mergeIntervals(intervals: Interval[]): Interval[] {
  if (intervals.length === 0) return [];
  const sorted = [...intervals].sort((a, b) => a.start - b.start);
  const merged: Interval[] = [{ ...sorted[0] }];
  for (let i = 1; i < sorted.length; i++) {
    const cur = sorted[i];
    const last = merged[merged.length - 1];
    if (cur.start <= last.end + 0.05) {
      last.end = Math.max(last.end, cur.end);
    } else {
      merged.push({ ...cur });
    }
  }
  return merged;
}

function subtractIntervals(start: number, end: number, gaps: Interval[]): Interval[] {
  const merged = mergeIntervals(gaps);
  const solids: Interval[] = [];
  let cursor = start;
  for (const gap of merged) {
    const clampedStart = Math.max(start, gap.start);
    const clampedEnd = Math.min(end, gap.end);
    if (clampedStart > cursor + 0.12) {
      solids.push({ start: cursor, end: clampedStart });
    }
    cursor = Math.max(cursor, clampedEnd);
  }
  if (end > cursor + 0.12) {
    solids.push({ start: cursor, end });
  }
  return solids;
}

function collectConnectingGaps(
  allRects: Rect2D[],
  selfRect: Rect2D,
  axis: 'x_edge' | 'z_edge',
  fixedCoord: number,
  spanStart: number,
  spanEnd: number
): Interval[] {
  const gaps: Interval[] = [];
  const tol = 0.18;
  for (const r of allRects) {
    if (r === selfRect) continue;
    if (axis === 'z_edge') {
      if (r.minZ <= fixedCoord + tol && r.maxZ >= fixedCoord - tol) {
        const oStart = Math.max(spanStart, r.minX);
        const oEnd = Math.min(spanEnd, r.maxX);
        if (oEnd - oStart > 0.25) {
          gaps.push({ start: oStart, end: oEnd });
        }
      }
    } else {
      if (r.minX <= fixedCoord + tol && r.maxX >= fixedCoord - tol) {
        const oStart = Math.max(spanStart, r.minZ);
        const oEnd = Math.min(spanEnd, r.maxZ);
        if (oEnd - oStart > 0.25) {
          gaps.push({ start: oStart, end: oEnd });
        }
      }
    }
  }
  return gaps;
}

function addWallRun(
  parent: THREE.Group,
  mats: DungeonMaterialSet,
  axis: 'x_edge' | 'z_edge',
  fixedCoord: number,
  start: number,
  end: number,
  height: number,
  thickness: number,
  useMoss: boolean
): void {
  const len = end - start;
  if (len < 0.2) return;
  const center = (start + end) * 0.5;

  const wallGeo =
    axis === 'z_edge'
      ? new THREE.BoxGeometry(len, height, thickness)
      : new THREE.BoxGeometry(thickness, height, len);
  const wallMesh = new THREE.Mesh(wallGeo, mats.wallMat);
  wallMesh.position.set(
    axis === 'z_edge' ? center : fixedCoord,
    height * 0.5,
    axis === 'z_edge' ? fixedCoord : center
  );
  wallMesh.castShadow = true;
  wallMesh.receiveShadow = true;
  parent.add(wallMesh);

  // Base stone plinth for architectural grounding
  const plinthGeo =
    axis === 'z_edge'
      ? new THREE.BoxGeometry(len + 0.04, 0.34, thickness + 0.18)
      : new THREE.BoxGeometry(thickness + 0.18, 0.34, len + 0.04);
  const plinthMesh = new THREE.Mesh(plinthGeo, mats.trimMat);
  plinthMesh.position.set(
    axis === 'z_edge' ? center : fixedCoord,
    0.17,
    axis === 'z_edge' ? fixedCoord : center
  );
  parent.add(plinthMesh);

  if (useMoss && len > 1.4) {
    const mossStripGeo =
      axis === 'z_edge'
        ? new THREE.BoxGeometry(len * 0.45, 0.14, thickness + 0.21)
        : new THREE.BoxGeometry(thickness + 0.21, 0.14, len * 0.45);
    const mossStrip = new THREE.Mesh(mossStripGeo, mats.mossMat);
    mossStrip.position.set(
      axis === 'z_edge' ? center : fixedCoord,
      0.38,
      axis === 'z_edge' ? fixedCoord : center
    );
    parent.add(mossStrip);
  }
}

function addArchLintel(
  parent: THREE.Group,
  mats: DungeonMaterialSet,
  axis: 'x_edge' | 'z_edge',
  fixedCoord: number,
  start: number,
  end: number,
  wallHeight: number
): void {
  const len = end - start;
  if (len < 0.8) return;
  const center = (start + end) * 0.5;
  const lintelH = 0.78;
  const lintelY = wallHeight - lintelH * 0.5;

  const lintelGeo =
    axis === 'z_edge'
      ? new THREE.BoxGeometry(len + 0.25, lintelH, 0.52)
      : new THREE.BoxGeometry(0.52, lintelH, len + 0.25);
  const lintel = new THREE.Mesh(lintelGeo, mats.trimMat);
  lintel.position.set(
    axis === 'z_edge' ? center : fixedCoord,
    lintelY,
    axis === 'z_edge' ? fixedCoord : center
  );
  parent.add(lintel);
}

function buildCornerPillar(mats: DungeonMaterialSet, height: number): THREE.Group {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.42, 0.86), mats.trimMat);
  base.position.y = 0.21;
  group.add(base);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.62, height - 0.72, 0.62), mats.wallMat);
  shaft.position.y = 0.42 + (height - 0.72) * 0.5;
  group.add(shaft);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.34, 0.88), mats.trimMat);
  cap.position.y = height - 0.17;
  group.add(cap);
  return group;
}

function buildDoorEntity(
  spec: DungeonDoorSpec,
  mats: DungeonMaterialSet,
  disposables: THREE.Material[]
): DoorSceneHandle {
  const root = new THREE.Group();
  root.position.set(spec.position.x, 0, spec.position.z);
  if (spec.orientation === 'x_pass') {
    root.rotation.y = Math.PI * 0.5;
  }

  const clearW = Math.max(2.6, spec.width - 0.55);
  const doorH = 3.35;

  // Heavy framed stone jamb pillars enclosing the door cleanly
  for (const side of [-1, 1] as const) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.54, doorH + 0.48, 0.78), mats.trimMat);
    jamb.position.set(side * (clearW * 0.5 + 0.24), (doorH + 0.48) * 0.5, 0);
    root.add(jamb);
  }
  const header = new THREE.Mesh(new THREE.BoxGeometry(clearW + 1.15, 0.44, 0.72), mats.trimMat);
  header.position.set(0, doorH + 0.26, 0);
  root.add(header);

  const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.54, 0.8), mats.darkIronMat);
  keystone.position.set(0, doorH + 0.28, 0);
  root.add(keystone);

  const lockBadgeMat = new THREE.MeshStandardMaterial({
    color: spec.startsLocked ? '#f59e0b' : '#22d3ee',
    emissive: spec.startsLocked ? '#ea580c' : '#0891b2',
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  disposables.push(lockBadgeMat);

  for (const faceZ of [-0.45, 0.45]) {
    const keyGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), lockBadgeMat);
    keyGem.position.set(0, doorH + 0.28, faceZ);
    root.add(keyGem);
  }

  // Leaf pivot anchored at left jamb so wooden/treasure doors swing open realistically
  const leafPivot = new THREE.Group();
  leafPivot.position.set(-clearW * 0.5, 0, 0);
  root.add(leafPivot);

  const panelMat =
    spec.doorType === 'WoodenDoor'
      ? mats.woodMat
      : spec.doorType === 'TreasureDoor'
      ? mats.goldTrimMat
      : mats.wallMat;

  const panel = new THREE.Mesh(new THREE.BoxGeometry(clearW, doorH, 0.26), panelMat);
  panel.position.set(clearW * 0.5, doorH * 0.5, 0);
  leafPivot.add(panel);

  // Iron crossbars & studs
  for (const barY of [0.65, 1.55, 2.45]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(clearW + 0.04, 0.14, 0.32), mats.darkIronMat);
    bar.position.set(clearW * 0.5, barY, 0);
    leafPivot.add(bar);
  }

  // Ornate center crest / keyhole escutcheon
  const crestMat =
    spec.doorType === 'AncientDoor' || spec.doorType === 'TreasureDoor'
      ? mats.goldTrimMat
      : mats.darkIronMat;
  const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.34, 16), crestMat);
  crest.rotation.x = Math.PI * 0.5;
  crest.position.set(clearW * 0.5, 1.55, 0);
  leafPivot.add(crest);

  for (const orbZ of [-0.19, 0.19]) {
    const sealOrb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), lockBadgeMat);
    sealOrb.position.set(clearW * 0.5, 1.55, orbZ);
    leafPivot.add(sealOrb);
  }

  return {
    spec,
    root,
    leafPivot,
    lockBadgeMat,
    openProgress: 0,
  };
}

function buildChestEntity(
  spec: DungeonChestSpec,
  mats: DungeonMaterialSet,
  disposables: THREE.Material[]
): ChestSceneHandle {
  const root = new THREE.Group();
  root.position.set(spec.position.x, 0, spec.position.z);
  root.rotation.y = spec.rotationY;

  const tierHex =
    spec.tier === 'Legendary'
      ? '#fbbf24'
      : spec.tier === 'Epic'
      ? '#c084fc'
      : spec.tier === 'Rare'
      ? '#38bdf8'
      : '#94a3b8';

  const rarityMat = new THREE.MeshStandardMaterial({
    color: tierHex,
    emissive: tierHex,
    emissiveIntensity: 1.35,
    roughness: 0.22,
    metalness: 0.7,
  });
  disposables.push(rarityMat);

  // Stone plinth beneath chest
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 1.04), mats.trimMat);
  plinth.position.y = 0.07;
  root.add(plinth);

  const bodyMat = spec.tier === 'Legendary' ? mats.goldTrimMat : mats.woodMat;
  const trimBandMat = spec.tier === 'Common' ? mats.darkIronMat : mats.goldTrimMat;

  const baseBox = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.56, 0.76), bodyMat);
  baseBox.position.y = 0.42;
  root.add(baseBox);

  // Corner metal bands
  for (const sx of [-0.52, 0.52]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.58, 0.8), trimBandMat);
    band.position.set(sx, 0.42, 0);
    root.add(band);
  }

  // Front clasp + glowing rarity jewel
  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.08), trimBandMat);
  clasp.position.set(0, 0.62, 0.4);
  root.add(clasp);

  const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), rarityMat);
  jewel.position.set(0, 0.62, 0.45);
  root.add(jewel);

  // Hinged beveled lid
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.7, -0.38);
  root.add(lidPivot);

  const lidBase = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.2, 0.78), bodyMat);
  lidBase.position.set(0, 0.1, 0.38);
  lidPivot.add(lidBase);

  const lidCrown = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 1.12, 12, 1, false, 0, Math.PI),
    trimBandMat
  );
  lidCrown.rotation.z = Math.PI * 0.5;
  lidCrown.rotation.y = Math.PI * 0.5;
  lidCrown.position.set(0, 0.18, 0.38);
  lidPivot.add(lidCrown);

  // Subtle floor aura ring indicating chest rarity
  const auraMat = new THREE.MeshBasicMaterial({
    color: tierHex,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
  });
  disposables.push(auraMat);
  const auraMesh = new THREE.Mesh(new THREE.RingGeometry(0.76, 0.94, 28), auraMat);
  auraMesh.rotation.x = -Math.PI * 0.5;
  auraMesh.position.y = 0.025;
  root.add(auraMesh);

  return {
    spec,
    root,
    lidPivot,
    auraMesh,
    openProgress: 0,
  };
}

function buildSecretWallEntity(
  spec: DungeonSecretWallSpec,
  mats: DungeonMaterialSet,
  disposables: THREE.Material[]
): SecretWallSceneHandle {
  const root = new THREE.Group();
  root.position.set(spec.position.x, 0, spec.position.z);
  if (spec.orientation === 'x_pass') {
    root.rotation.y = Math.PI * 0.5;
  }

  const slabGroup = new THREE.Group();
  root.add(slabGroup);

  const stoneSlab = new THREE.Mesh(new THREE.BoxGeometry(spec.width, 3.8, 0.85), mats.wallMat);
  stoneSlab.position.y = 1.9;
  slabGroup.add(stoneSlab);

  const runeMat = new THREE.MeshStandardMaterial({
    color: '#c084fc',
    emissive: '#9333ea',
    emissiveIntensity: 1.05,
    roughness: 0.25,
  });
  disposables.push(runeMat);

  // Carved glowing fracture cracks so observant players notice the Secret Wall
  for (const offset of [-0.65, 0, 0.65]) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.1, 0.9), runeMat);
    seam.position.set(offset, 1.7 + Math.abs(offset) * 0.2, 0);
    seam.rotation.z = offset * 0.35;
    slabGroup.add(seam);
  }

  const glyphDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), runeMat);
  glyphDiamond.position.set(0, 1.85, 0.46);
  slabGroup.add(glyphDiamond);

  return {
    spec,
    root,
    slabGroup,
    runeMat,
    slideProgress: 0,
  };
}

function buildTrapEntity(
  spec: DungeonTrapSpec,
  mats: DungeonMaterialSet,
  disposables: THREE.Material[]
): TrapSceneHandle {
  const root = new THREE.Group();
  root.position.set(spec.position.x, 0, spec.position.z);

  const telegraphMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#ea580c',
    emissiveIntensity: 0.4,
    roughness: 0.3,
    transparent: true,
    opacity: 0.55,
  });
  disposables.push(telegraphMat);

  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(Math.max(0.9, spec.radius - 0.16), spec.radius, 28),
    telegraphMat
  );
  telegraphRing.rotation.x = -Math.PI * 0.5;
  telegraphRing.position.y = 0.025;
  root.add(telegraphRing);

  const movingPart = new THREE.Group();
  root.add(movingPart);

  if (spec.trapType === 'SpikeTrap') {
    const grille = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 2.1), mats.darkIronMat);
    grille.position.y = 0.04;
    root.add(grille);

    for (let sx = -0.65; sx <= 0.66; sx += 0.65) {
      for (let sz = -0.65; sz <= 0.66; sz += 0.65) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.92, 6), mats.darkIronMat);
        spike.position.set(sx, 0.35, sz);
        movingPart.add(spike);
      }
    }
    movingPart.position.y = -0.78;
  } else if (spec.trapType === 'PressurePlate') {
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 1.9), mats.trimMat);
    bezel.position.y = 0.04;
    root.add(bezel);

    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 1.5), mats.crimsonGlowMat);
    plate.position.y = 0.1;
    movingPart.add(plate);
  } else if (spec.trapType === 'FallingRock') {
    const shadowMarker = new THREE.Mesh(new THREE.CircleGeometry(1.25, 24), mats.trimMat);
    shadowMarker.rotation.x = -Math.PI * 0.5;
    shadowMarker.position.y = 0.02;
    root.add(shadowMarker);

    const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.92, 0), mats.wallMat);
    boulder.position.y = 3.4;
    movingPart.add(boulder);
  } else if (spec.trapType === 'DartTrap') {
    const turret = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.25, 0.75), mats.trimMat);
    turret.position.set(-1.35, 0.62, 0);
    root.add(turret);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.45, 10), mats.darkIronMat);
    barrel.rotation.z = Math.PI * 0.5;
    barrel.position.set(-0.92, 0.95, 0);
    root.add(barrel);

    const dart = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.55, 8), mats.crimsonGlowMat);
    dart.rotation.z = -Math.PI * 0.5;
    dart.position.set(-0.7, 0.95, 0);
    movingPart.add(dart);
  } else if (spec.trapType === 'FireTrap') {
    const brazier = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.95, 0.28, 8), mats.darkIronMat);
    brazier.position.y = 0.14;
    root.add(brazier);

    const coals = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 8), mats.lavaMat);
    coals.position.y = 0.28;
    root.add(coals);

    const flameCore = new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.45, 8), mats.amberGlowMat);
    flameCore.position.y = 0.75;
    movingPart.add(flameCore);
  } else if (spec.trapType === 'PoisonGasTrap') {
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.12, 12), mats.darkIronMat);
    vent.position.y = 0.06;
    root.add(vent);

    for (let i = 0; i < 5; i++) {
      const spore = new THREE.Mesh(new THREE.SphereGeometry(0.26 + (i % 2) * 0.08, 10, 10), mats.poisonGlowMat);
      const a = (i / 5) * Math.PI * 2;
      spore.position.set(Math.cos(a) * 0.48, 0.45 + (i % 3) * 0.22, Math.sin(a) * 0.48);
      movingPart.add(spore);
    }
  } else {
    // MovingPlatform
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.28, 2.2), mats.trimMat);
    slab.position.y = 0.16;
    movingPart.add(slab);

    for (const sx of [-1.05, 1.05]) {
      for (const sz of [-0.85, 0.85]) {
        const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mats.crystalMat);
        node.position.set(sx, 0.36, sz);
        movingPart.add(node);
      }
    }
  }

  return {
    spec,
    root,
    movingPart,
    telegraphRing,
    telegraphMat,
  };
}

function buildPropEntity(
  prop: DungeonPropAnchor,
  mats: DungeonMaterialSet,
  handles: DungeonWorldSceneHandles,
  isSoftwareGl: boolean
): void {
  const group = new THREE.Group();
  group.position.set(prop.position.x, 0, prop.position.z);

  if (prop.kind === 'torch') {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.75, 8), mats.darkIronMat);
    post.position.y = 0.875;
    group.add(post);

    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.24, 8), mats.darkIronMat);
    cup.position.y = 1.78;
    group.add(cup);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.48, 7), mats.amberGlowMat);
    flame.position.y = 2.08;
    group.add(flame);
    handles.flames.push(flame);

    if (!isSoftwareGl && handles.roomLights.length < 6) {
      const light = new THREE.PointLight('#fb923c', 4.5, 13, 1.8);
      light.position.set(0, 2.25, 0);
      group.add(light);
      handles.roomLights.push(light);
    }
  } else if (prop.kind === 'crystal') {
    const baseRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), mats.trimMat);
    baseRock.position.y = 0.22;
    group.add(baseRock);

    const spireGroup = new THREE.Group();
    const centerSpire = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.35, 6), mats.crystalMat);
    centerSpire.position.y = 0.88;
    spireGroup.add(centerSpire);

    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const sub = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.78, 5), mats.crystalMat);
      sub.position.set(Math.cos(a) * 0.24, 0.55, Math.sin(a) * 0.24);
      sub.rotation.z = -Math.cos(a) * 0.26;
      sub.rotation.x = Math.sin(a) * 0.26;
      spireGroup.add(sub);
    }
    group.add(spireGroup);
    handles.crystals.push(spireGroup);
  } else if (prop.kind === 'rune_pillar') {
    const pillar = buildCornerPillar(mats, 3.8);
    const runeBand = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.26, 12), mats.goldTrimMat);
    runeBand.position.y = 2.0;
    pillar.add(runeBand);
    group.add(pillar);
  } else if (prop.kind === 'checkpoint_shrine') {
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.72, 0.24, 24), mats.trimMat);
    dais.position.y = 0.12;
    group.add(dais);

    const ringMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    handles.disposableMaterials.push(ringMat);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.04, 8, 32), ringMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = 0.26;
    group.add(ring);

    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), mats.sanctuaryGlowMat);
    crystal.position.y = 1.48;
    group.add(crystal);
    handles.checkpointShrines.set(prop.id, { crystal, ringMat });
  } else if (prop.kind === 'puzzle_pedestal') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 0.95, 8), mats.trimMat);
    base.position.y = 0.475;
    group.add(base);

    const orbMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#ea580c',
      emissiveIntensity: 1.4,
      roughness: 0.18,
    });
    handles.disposableMaterials.push(orbMat);

    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), orbMat);
    orb.position.y = 1.45;
    group.add(orb);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 8, 28), mats.goldTrimMat);
    ring.position.y = 1.45;
    group.add(ring);

    handles.puzzlePedestals.set(prop.id, { orb, ring, orbMat });
  } else if (prop.kind === 'boss_altar') {
    const steps = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.36, 3.2), mats.darkIronMat);
    steps.position.y = 0.18;
    group.add(steps);

    const throne = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, 1.1), mats.trimMat);
    throne.position.y = 1.28;
    group.add(throne);

    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), mats.crimsonGlowMat);
    crest.position.set(0, 2.75, 0.25);
    group.add(crest);

    // Flanking molten lava channels
    for (const sx of [-4.2, 4.2]) {
      const basin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 8.8), mats.lavaMat);
      basin.position.set(sx, 0.03, -4.0);
      group.add(basin);
    }
  } else if (prop.kind === 'exit_portal') {
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 0.26, 24), mats.trimMat);
    dais.position.y = 0.13;
    group.add(dais);

    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.14, 10, 36), mats.sanctuaryGlowMat);
    outerRing.position.y = 2.05;
    group.add(outerRing);

    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.07, 8, 32), mats.crystalMat);
    innerRing.position.y = 2.05;
    group.add(innerRing);

    const discMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    });
    handles.disposableMaterials.push(discMat);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.48, 28), discMat);
    disc.position.y = 2.05;
    group.add(disc);

    handles.exitPortals.push({ outerRing, innerRing, disc });
  }

  handles.root.add(group);
}

export function buildDungeonWorldScene(
  def: DungeonDefinition,
  mats: DungeonMaterialSet,
  isSoftwareGl: boolean
): DungeonWorldSceneHandles {
  const root = new THREE.Group();
  root.name = `Dungeon_${def.id}`;

  const handles: DungeonWorldSceneHandles = {
    root,
    doors: new Map(),
    chests: new Map(),
    secretWalls: new Map(),
    traps: [],
    flames: [],
    crystals: [],
    checkpointShrines: new Map(),
    puzzlePedestals: new Map(),
    exitPortals: [],
    roomLights: [],
    disposableMaterials: [],
  };

  const wallHeight = 4.2;
  const wallThickness = 0.52;
  const allRects: Rect2D[] = [
    ...def.rooms.map((r) => r.bounds),
    ...def.corridors.map((c) => c.bounds),
  ];

  // 1. Rooms: floor slabs, perimeter masonry walls with exact corridor gaps, corner pillars
  for (const room of def.rooms) {
    const { minX, maxX, minZ, maxZ } = room.bounds;
    const width = maxX - minX;
    const depth = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    const floorGeo = new THREE.BoxGeometry(width, 0.3, depth);
    const floorMesh = new THREE.Mesh(floorGeo, mats.floorMat);
    floorMesh.position.set(cx, -0.15, cz);
    floorMesh.receiveShadow = true;
    root.add(floorMesh);

    // Subtle overhead stone rafters for ceiling silhouette without occluding 3rd-person camera
    for (let rz = minZ + 2.5; rz < maxZ - 1.5; rz += 5.0) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(width + 0.3, 0.36, 0.42), mats.trimMat);
      beam.position.set(cx, wallHeight + 0.15, rz);
      root.add(beam);
    }

    // Perimeter walls with exact corridor openings
    const edges: Array<{
      axis: 'x_edge' | 'z_edge';
      fixedCoord: number;
      spanStart: number;
      spanEnd: number;
    }> = [
      { axis: 'z_edge', fixedCoord: maxZ, spanStart: minX, spanEnd: maxX },
      { axis: 'z_edge', fixedCoord: minZ, spanStart: minX, spanEnd: maxX },
      { axis: 'x_edge', fixedCoord: maxX, spanStart: minZ, spanEnd: maxZ },
      { axis: 'x_edge', fixedCoord: minX, spanStart: minZ, spanEnd: maxZ },
    ];

    for (const edge of edges) {
      const gaps = collectConnectingGaps(
        allRects,
        room.bounds,
        edge.axis,
        edge.fixedCoord,
        edge.spanStart,
        edge.spanEnd
      );
      const solids = subtractIntervals(edge.spanStart, edge.spanEnd, gaps);
      for (const seg of solids) {
        addWallRun(
          root,
          mats,
          edge.axis,
          edge.fixedCoord,
          seg.start,
          seg.end,
          wallHeight,
          wallThickness,
          def.themePalette.useMoss
        );
      }
      for (const gap of mergeIntervals(gaps)) {
        addArchLintel(root, mats, edge.axis, edge.fixedCoord, gap.start, gap.end, wallHeight);
      }
    }

    // Corner columns
    const corners: Array<[number, number]> = [
      [minX + 0.3, minZ + 0.3],
      [maxX - 0.3, minZ + 0.3],
      [minX + 0.3, maxZ - 0.3],
      [maxX - 0.3, maxZ - 0.3],
    ];
    for (const [px, pz] of corners) {
      const pillar = buildCornerPillar(mats, wallHeight);
      pillar.position.set(px, 0, pz);
      root.add(pillar);
    }
  }

  // 2. Corridors: floor slabs & walls with room/junction gaps
  for (const corr of def.corridors) {
    const { minX, maxX, minZ, maxZ } = corr.bounds;
    const width = maxX - minX;
    const depth = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.3, depth), mats.floorMat);
    floorMesh.position.set(cx, -0.15, cz);
    floorMesh.receiveShadow = true;
    root.add(floorMesh);

    const edges: Array<{
      axis: 'x_edge' | 'z_edge';
      fixedCoord: number;
      spanStart: number;
      spanEnd: number;
    }> = [
      { axis: 'z_edge', fixedCoord: maxZ, spanStart: minX, spanEnd: maxX },
      { axis: 'z_edge', fixedCoord: minZ, spanStart: minX, spanEnd: maxX },
      { axis: 'x_edge', fixedCoord: maxX, spanStart: minZ, spanEnd: maxZ },
      { axis: 'x_edge', fixedCoord: minX, spanStart: minZ, spanEnd: maxZ },
    ];

    for (const edge of edges) {
      const gaps = collectConnectingGaps(
        allRects,
        corr.bounds,
        edge.axis,
        edge.fixedCoord,
        edge.spanStart,
        edge.spanEnd
      );
      const solids = subtractIntervals(edge.spanStart, edge.spanEnd, gaps);
      for (const seg of solids) {
        addWallRun(
          root,
          mats,
          edge.axis,
          edge.fixedCoord,
          seg.start,
          seg.end,
          wallHeight,
          wallThickness * 0.9,
          def.themePalette.useMoss
        );
      }
    }
  }

  // 3. Doors
  for (const door of def.doors) {
    const doorHandle = buildDoorEntity(door, mats, handles.disposableMaterials);
    root.add(doorHandle.root);
    handles.doors.set(door.id, doorHandle);
  }

  // 4. Treasure Chests
  for (const chest of def.chests) {
    const chestHandle = buildChestEntity(chest, mats, handles.disposableMaterials);
    root.add(chestHandle.root);
    handles.chests.set(chest.id, chestHandle);
  }

  // 5. Secret Walls
  for (const wall of def.secretWalls) {
    const wallHandle = buildSecretWallEntity(wall, mats, handles.disposableMaterials);
    root.add(wallHandle.root);
    handles.secretWalls.set(wall.id, wallHandle);
  }

  // 6. Traps
  for (const trap of def.traps) {
    const trapHandle = buildTrapEntity(trap, mats, handles.disposableMaterials);
    root.add(trapHandle.root);
    handles.traps.push(trapHandle);
  }

  // 7. Props (Torches, Crystals, Checkpoint, Puzzle Pedestal, Boss Altar, Exit Portal)
  for (const prop of def.props) {
    buildPropEntity(prop, mats, handles, isSoftwareGl);
  }

  return handles;
}

export function disposeDungeonWorldScene(handles: DungeonWorldSceneHandles): void {
  handles.root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
  });
  for (const mat of handles.disposableMaterials) {
    mat.dispose();
  }
}
