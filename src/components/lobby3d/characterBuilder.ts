import * as THREE from 'three';
import { LobbyCharacterSpec } from '../../utils/lobbyLogic';
import {
  CharacterAnimationState,
  RpgCharacterClassSpec,
} from '../../utils/characterSystemLogic';

export interface CharacterRigHandles {
  root: THREE.Group;
  hipsPivot: THREE.Group;
  torsoPivot: THREE.Group;
  headPivot: THREE.Group;
  leftShoulderPivot: THREE.Group;
  rightShoulderPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  weaponGroup: THREE.Group;
  offhandGroup?: THREE.Group;
  visorMat: THREE.MeshStandardMaterial;
  accentMats: THREE.MeshStandardMaterial[];
  weaponBlend: number;
  baseHipsY: number;
  baseRootY: number;
}

export function createProceduralCharacterRig(
  spec: LobbyCharacterSpec,
  outfitAccentOverride?: string
): CharacterRigHandles {
  const accentHex = outfitAccentOverride || spec.accentColor;

  const root = new THREE.Group();
  root.name = `Operator_${spec.id}`;

  const primaryMat = new THREE.MeshStandardMaterial({
    color: spec.primaryArmorHex,
    roughness: 0.62,
    metalness: 0.28,
  });

  const secondaryMat = new THREE.MeshStandardMaterial({
    color: spec.secondaryArmorHex,
    roughness: 0.42,
    metalness: 0.54,
  });

  const darkUnderMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.8,
    metalness: 0.14,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.65,
  });

  const visorMat = new THREE.MeshStandardMaterial({
    color: spec.visorHex,
    emissive: spec.visorHex,
    emissiveIntensity: 1.25,
    roughness: 0.12,
    metalness: 0.85,
  });

  const weaponMetalMat = new THREE.MeshStandardMaterial({
    color: '#1e2430',
    roughness: 0.34,
    metalness: 0.82,
  });

  const baseHipsY = 0.96 * spec.bodyScaleY;
  const hipsPivot = new THREE.Group();
  hipsPivot.position.set(0, baseHipsY, 0);
  root.add(hipsPivot);

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.17, 0.24), darkUnderMat);
  pelvis.castShadow = true;
  pelvis.receiveShadow = true;
  hipsPivot.add(pelvis);

  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.26), accentMat);
  beltBuckle.position.set(0, 0.02, 0.01);
  hipsPivot.add(beltBuckle);

  const buildLeg = (side: -1 | 1): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.125, -0.05, 0);

    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.44, 0.16), darkUnderMat);
    thigh.position.set(0, -0.22, 0);
    thigh.castShadow = true;
    legPivot.add(thigh);

    const thighPlate = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.26, 0.175), primaryMat);
    thighPlate.position.set(side * 0.008, -0.2, 0.01);
    thighPlate.castShadow = true;
    legPivot.add(thighPlate);

    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.12, 0.08), secondaryMat);
    kneePad.position.set(0, -0.45, 0.07);
    kneePad.castShadow = true;
    legPivot.add(kneePad);

    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.36, 0.145), secondaryMat);
    shin.position.set(0, -0.66, -0.01);
    shin.castShadow = true;
    legPivot.add(shin);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.11, 0.24), darkUnderMat);
    boot.position.set(0, -0.855, 0.04);
    boot.castShadow = true;
    boot.receiveShadow = true;
    legPivot.add(boot);

    const bootTrim = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.03, 0.245), accentMat);
    bootTrim.position.set(0, -0.895, 0.04);
    legPivot.add(bootTrim);

    return legPivot;
  };

  const leftLegPivot = buildLeg(-1);
  const rightLegPivot = buildLeg(1);
  leftLegPivot.rotation.z = -0.04;
  rightLegPivot.rotation.z = 0.04;
  leftLegPivot.rotation.x = -0.03;
  rightLegPivot.rotation.x = 0.05;
  hipsPivot.add(leftLegPivot, rightLegPivot);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.1, 0);
  hipsPivot.add(torsoPivot);

  const abdomen = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.21), darkUnderMat);
  abdomen.position.set(0, 0.1, 0);
  abdomen.castShadow = true;
  torsoPivot.add(abdomen);

  const chestCore = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.32, 0.26), primaryMat);
  chestCore.position.set(0, 0.34, 0);
  chestCore.castShadow = true;
  chestCore.receiveShadow = true;
  torsoPivot.add(chestCore);

  const chestArmorPlate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.29), secondaryMat);
  chestArmorPlate.position.set(0, 0.36, 0.01);
  chestArmorPlate.castShadow = true;
  torsoPivot.add(chestArmorPlate);

  const chestTelemetryStrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 0.305), accentMat);
  chestTelemetryStrip.position.set(0, 0.4, 0.01);
  torsoPivot.add(chestTelemetryStrip);

  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.14), secondaryMat);
  backpack.position.set(0, 0.34, -0.19);
  backpack.castShadow = true;
  torsoPivot.add(backpack);

  const packCell = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.03), accentMat);
  packCell.position.set(0, 0.35, -0.265);
  torsoPivot.add(packCell);

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.24, 8), weaponMetalMat);
  antenna.position.set(-0.1, 0.61, -0.21);
  torsoPivot.add(antenna);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.54, 0);
  torsoPivot.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.09, 12), darkUnderMat);
  neck.position.set(0, 0.04, 0);
  headPivot.add(neck);

  const helmetShell = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.26), primaryMat);
  helmetShell.position.set(0, 0.19, 0);
  helmetShell.castShadow = true;
  headPivot.add(helmetShell);

  const helmetCrest = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.045, 0.275), secondaryMat);
  helmetCrest.position.set(0, 0.32, -0.005);
  headPivot.add(helmetCrest);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.085, 0.05), visorMat);
  visor.position.set(0, 0.21, 0.12);
  headPivot.add(visor);

  const chinGuard = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.075, 0.07), secondaryMat);
  chinGuard.position.set(0, 0.11, 0.115);
  headPivot.add(chinGuard);

  const buildArm = (side: -1 | 1): THREE.Group => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.28, 0.45, 0);

    const pauldron = new THREE.Mesh(
      new THREE.BoxGeometry(0.16 * spec.shoulderScale, 0.15, 0.2 * spec.shoulderScale),
      secondaryMat
    );
    pauldron.position.set(side * 0.03, 0.02, 0);
    pauldron.castShadow = true;
    shoulderPivot.add(pauldron);

    const pauldronTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.165 * spec.shoulderScale, 0.028, 0.205 * spec.shoulderScale),
      accentMat
    );
    pauldronTrim.position.set(side * 0.03, 0.08, 0);
    shoulderPivot.add(pauldronTrim);

    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.11), darkUnderMat);
    upperArm.position.set(side * 0.02, -0.15, 0);
    upperArm.castShadow = true;
    shoulderPivot.add(upperArm);

    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.27, 0.12), primaryMat);
    forearm.position.set(side * 0.02, -0.41, 0.04);
    forearm.rotation.x = -0.22;
    forearm.castShadow = true;
    shoulderPivot.add(forearm);

    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.1), darkUnderMat);
    glove.position.set(side * 0.02, -0.55, 0.08);
    shoulderPivot.add(glove);

    return shoulderPivot;
  };

  const leftShoulderPivot = buildArm(-1);
  const rightShoulderPivot = buildArm(1);
  torsoPivot.add(leftShoulderPivot, rightShoulderPivot);

  const weaponGroup = new THREE.Group();
  weaponGroup.name = 'WeaponMountAnchor';

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.11, 0.46), weaponMetalMat);
  receiver.castShadow = true;
  weaponGroup.add(receiver);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.34, 10), weaponMetalMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.018, 0.38);
  barrel.castShadow = true;
  weaponGroup.add(barrel);

  const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.072, 0.24), secondaryMat);
  handguard.position.set(0, 0.01, 0.24);
  weaponGroup.add(handguard);

  const railAccent = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.32), accentMat);
  railAccent.position.set(0, 0.064, 0.06);
  weaponGroup.add(railAccent);

  const optic = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.048, 0.1), primaryMat);
  optic.position.set(0, 0.088, 0.02);
  weaponGroup.add(optic);

  const magazine = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.14, 0.075), darkUnderMat);
  magazine.position.set(0, -0.1, 0.08);
  magazine.rotation.x = 0.18;
  weaponGroup.add(magazine);

  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.095, 0.2), darkUnderMat);
  stock.position.set(0, -0.01, -0.31);
  weaponGroup.add(stock);

  weaponGroup.position.set(-0.02, -0.49, 0.18);
  weaponGroup.rotation.set(0.35, -0.68, 0.15);
  rightShoulderPivot.add(weaponGroup);

  return {
    root,
    hipsPivot,
    torsoPivot,
    headPivot,
    leftShoulderPivot,
    rightShoulderPivot,
    leftLegPivot,
    rightLegPivot,
    weaponGroup,
    visorMat,
    accentMats: [accentMat],
    weaponBlend: 1,
    baseHipsY,
    baseRootY: 0.242,
  };
}

export function createRpgCharacterRig(
  spec: RpgCharacterClassSpec,
  accentOverride?: string,
  baseRootY = 0.242
): CharacterRigHandles {
  const accentHex = accentOverride || spec.accentHex;

  const root = new THREE.Group();
  root.name = `RPG_${spec.name}`;

  const primaryMat = new THREE.MeshStandardMaterial({
    color: spec.primaryHex,
    roughness: 0.56,
    metalness: 0.32,
  });

  const secondaryMat = new THREE.MeshStandardMaterial({
    color: spec.secondaryHex,
    roughness: 0.38,
    metalness: 0.52,
  });

  const darkUnderMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.78,
    metalness: 0.16,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.7,
  });

  const visorMat = new THREE.MeshStandardMaterial({
    color: spec.visorHex,
    emissive: spec.visorHex,
    emissiveIntensity: 1.35,
    roughness: 0.12,
    metalness: 0.85,
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.26,
    metalness: 0.88,
  });

  const baseHipsY = 0.96 * spec.bodyScaleY;
  const hipsPivot = new THREE.Group();
  hipsPivot.position.set(0, baseHipsY, 0);
  root.add(hipsPivot);

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.17, 0.23), darkUnderMat);
  pelvis.castShadow = true;
  hipsPivot.add(pelvis);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.25), secondaryMat);
  belt.position.set(0, 0.03, 0);
  hipsPivot.add(belt);

  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.26), accentMat);
  beltBuckle.position.set(0, 0.03, 0.01);
  hipsPivot.add(beltBuckle);

  // Legs
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.125, -0.05, 0);

    const thighWidth = spec.id === 'warrior' ? 0.165 : 0.135;
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(thighWidth, 0.44, 0.155), darkUnderMat);
    thigh.position.set(0, -0.22, 0);
    thigh.castShadow = true;
    legPivot.add(thigh);

    const armor = new THREE.Mesh(
      new THREE.BoxGeometry(thighWidth + 0.015, 0.25, 0.17),
      spec.id === 'mage' ? secondaryMat : primaryMat
    );
    armor.position.set(side * 0.005, -0.2, 0.01);
    armor.castShadow = true;
    legPivot.add(armor);

    const knee = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.08), secondaryMat);
    knee.position.set(0, -0.45, 0.065);
    legPivot.add(knee);

    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.36, 0.14), secondaryMat);
    shin.position.set(0, -0.66, -0.01);
    shin.castShadow = true;
    legPivot.add(shin);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.11, 0.24), darkUnderMat);
    boot.position.set(0, -0.855, 0.04);
    boot.castShadow = true;
    legPivot.add(boot);

    const bootTrim = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.028, 0.245), accentMat);
    bootTrim.position.set(0, -0.895, 0.04);
    legPivot.add(bootTrim);

    return legPivot;
  };

  const leftLegPivot = buildLeg(-1);
  const rightLegPivot = buildLeg(1);
  hipsPivot.add(leftLegPivot, rightLegPivot);

  // Torso
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.1, 0);
  hipsPivot.add(torsoPivot);

  const abdomen = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.2), darkUnderMat);
  abdomen.position.set(0, 0.1, 0);
  torsoPivot.add(abdomen);

  const chestWidth = spec.id === 'warrior' ? 0.48 : spec.id === 'rogue' ? 0.38 : 0.41;
  const chestCore = new THREE.Mesh(new THREE.BoxGeometry(chestWidth, 0.32, 0.25), primaryMat);
  chestCore.position.set(0, 0.34, 0);
  chestCore.castShadow = true;
  torsoPivot.add(chestCore);

  const chestPlate = new THREE.Mesh(
    new THREE.BoxGeometry(chestWidth - 0.06, 0.23, 0.28),
    secondaryMat
  );
  chestPlate.position.set(0, 0.36, 0.01);
  chestPlate.castShadow = true;
  torsoPivot.add(chestPlate);

  const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), visorMat);
  coreGem.position.set(0, 0.38, 0.155);
  torsoPivot.add(coreGem);

  // Class back silhouette features
  if (spec.id === 'mage' || spec.id === 'rogue' || spec.id === 'archer') {
    const cape = new THREE.Mesh(
      new THREE.BoxGeometry(spec.id === 'mage' ? 0.42 : 0.32, 0.68, 0.04),
      secondaryMat
    );
    cape.position.set(0, 0.16, -0.17);
    cape.rotation.x = 0.14;
    cape.castShadow = true;
    torsoPivot.add(cape);
  }

  if (spec.id === 'archer') {
    const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.42, 8), primaryMat);
    quiver.position.set(0.14, 0.36, -0.18);
    quiver.rotation.z = -0.35;
    torsoPivot.add(quiver);
    for (let i = -1; i <= 1; i += 1) {
      const fletch = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.12, 0.018), accentMat);
      fletch.position.set(0.22 + i * 0.02, 0.58, -0.18);
      fletch.rotation.z = -0.35;
      torsoPivot.add(fletch);
    }
  }

  // Head & class headgear
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.54, 0);
  torsoPivot.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.09, 10), darkUnderMat);
  neck.position.set(0, 0.04, 0);
  headPivot.add(neck);

  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.25, 0.24), primaryMat);
  headMesh.position.set(0, 0.19, 0);
  headMesh.castShadow = true;
  headPivot.add(headMesh);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.07, 0.05), visorMat);
  visor.position.set(0, 0.2, 0.115);
  headPivot.add(visor);

  if (spec.id === 'warrior') {
    // Horned battlement crest
    const helmCrest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.26), accentMat);
    helmCrest.position.set(0, 0.34, -0.01);
    headPivot.add(helmCrest);
    for (const side of [-1, 1] as const) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.2, 6), steelMat);
      horn.position.set(side * 0.13, 0.32, 0);
      horn.rotation.z = -side * 0.55;
      headPivot.add(horn);
    }
  } else if (spec.id === 'mage') {
    // Arcane pointed hood crown
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.3, 6), secondaryMat);
    hood.position.set(0, 0.38, -0.03);
    hood.rotation.x = -0.18;
    headPivot.add(hood);
  } else if (spec.id === 'archer') {
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.22, 0.27), secondaryMat);
    hood.position.set(0, 0.24, -0.01);
    headPivot.add(hood);
  } else if (spec.id === 'rogue') {
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.27, 0.27), primaryMat);
    cowl.position.set(0, 0.2, -0.01);
    headPivot.add(cowl);
    const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.26), accentMat);
    scarf.position.set(0, 0.08, 0.01);
    headPivot.add(scarf);
  }

  // Shoulders & arms
  const buildArm = (side: -1 | 1): THREE.Group => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * (chestWidth * 0.5 + 0.06), 0.45, 0);

    const pauldron = new THREE.Mesh(
      new THREE.BoxGeometry(0.15 * spec.shoulderScale, 0.14, 0.19 * spec.shoulderScale),
      secondaryMat
    );
    pauldron.position.set(side * 0.03, 0.02, 0);
    pauldron.castShadow = true;
    shoulderPivot.add(pauldron);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(0.155 * spec.shoulderScale, 0.026, 0.195 * spec.shoulderScale),
      accentMat
    );
    trim.position.set(side * 0.03, 0.075, 0);
    shoulderPivot.add(trim);

    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.27, 0.1), darkUnderMat);
    upperArm.position.set(side * 0.02, -0.14, 0);
    upperArm.castShadow = true;
    shoulderPivot.add(upperArm);

    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.26, 0.11), primaryMat);
    forearm.position.set(side * 0.02, -0.4, 0.04);
    forearm.rotation.x = -0.2;
    forearm.castShadow = true;
    shoulderPivot.add(forearm);

    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.095), darkUnderMat);
    glove.position.set(side * 0.02, -0.54, 0.075);
    shoulderPivot.add(glove);

    return shoulderPivot;
  };

  const leftShoulderPivot = buildArm(-1);
  const rightShoulderPivot = buildArm(1);
  torsoPivot.add(leftShoulderPivot, rightShoulderPivot);

  // Class Weapons
  const weaponGroup = new THREE.Group();
  weaponGroup.name = 'MainWeapon';
  let offhandGroup: THREE.Group | undefined;

  if (spec.weaponKind === 'greatsword_shield') {
    // Broad Crimson Greatsword
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 8), darkUnderMat);
    hilt.position.set(0, -0.05, 0);
    weaponGroup.add(hilt);

    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.06), secondaryMat);
    guard.position.set(0, 0.07, 0);
    weaponGroup.add(guard);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.92, 0.028), steelMat);
    blade.position.set(0, 0.55, 0);
    blade.castShadow = true;
    weaponGroup.add(blade);

    const bladeCore = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.8, 0.034), accentMat);
    bladeCore.position.set(0, 0.52, 0);
    weaponGroup.add(bladeCore);

    weaponGroup.position.set(0.02, -0.54, 0.14);
    weaponGroup.rotation.set(1.15, 0, -0.15);
    rightShoulderPivot.add(weaponGroup);

    // Kite Shield on left forearm
    offhandGroup = new THREE.Group();
    const shieldBody = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.42), secondaryMat);
    shieldBody.castShadow = true;
    offhandGroup.add(shieldBody);
    const shieldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.44, 0.14), accentMat);
    offhandGroup.add(shieldTrim);
    offhandGroup.position.set(-0.08, -0.4, 0.06);
    leftShoulderPivot.add(offhandGroup);
  } else if (spec.weaponKind === 'arcane_staff') {
    // Astral Catalyst Staff + floating crystal orb
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 1.52, 10), secondaryMat);
    shaft.position.set(0, 0.3, 0);
    shaft.castShadow = true;
    weaponGroup.add(shaft);

    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 8, 20), accentMat);
    crownRing.position.set(0, 1.12, 0);
    weaponGroup.add(crownRing);

    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), visorMat);
    crystal.position.set(0, 1.12, 0);
    weaponGroup.add(crystal);

    weaponGroup.position.set(0.03, -0.45, 0.14);
    weaponGroup.rotation.set(0.28, 0, -0.06);
    rightShoulderPivot.add(weaponGroup);
  } else if (spec.weaponKind === 'recurve_bow') {
    // Zephyr Recurve Bow mounted on left hand + energy arrow on right hand
    const bowArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.022, 8, 24, Math.PI * 0.85),
      secondaryMat
    );
    bowArc.rotation.y = Math.PI / 2;
    bowArc.rotation.z = -Math.PI * 0.42;
    bowArc.castShadow = true;
    weaponGroup.add(bowArc);

    const bowString = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.86, 6), accentMat);
    bowString.position.set(0, 0, -0.14);
    weaponGroup.add(bowString);

    weaponGroup.position.set(-0.03, -0.5, 0.14);
    weaponGroup.rotation.set(0.2, 0.1, 0.18);
    leftShoulderPivot.add(weaponGroup);

    offhandGroup = new THREE.Group();
    const arrowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.62, 6), steelMat);
    arrowShaft.rotation.x = Math.PI / 2;
    offhandGroup.add(arrowShaft);
    const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.08, 6), accentMat);
    arrowTip.rotation.x = Math.PI / 2;
    arrowTip.position.set(0, 0, 0.34);
    offhandGroup.add(arrowTip);
    offhandGroup.position.set(0.02, -0.52, 0.18);
    rightShoulderPivot.add(offhandGroup);
  } else {
    // Dual Nightshade Daggers
    const buildDagger = (): THREE.Group => {
      const d = new THREE.Group();
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 8), darkUnderMat);
      d.add(grip);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.36, 0.065), steelMat);
      blade.position.set(0, 0.24, 0);
      blade.castShadow = true;
      d.add(blade);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.32, 0.02), accentMat);
      edge.position.set(0, 0.24, 0.03);
      d.add(edge);
      return d;
    };

    const rDagger = buildDagger();
    weaponGroup.add(rDagger);
    weaponGroup.position.set(0.02, -0.54, 0.14);
    weaponGroup.rotation.set(1.25, 0, -0.1);
    rightShoulderPivot.add(weaponGroup);

    offhandGroup = buildDagger();
    offhandGroup.position.set(-0.02, -0.54, 0.14);
    offhandGroup.rotation.set(1.25, 0, 0.1);
    leftShoulderPivot.add(offhandGroup);
  }

  return {
    root,
    hipsPivot,
    torsoPivot,
    headPivot,
    leftShoulderPivot,
    rightShoulderPivot,
    leftLegPivot,
    rightLegPivot,
    weaponGroup,
    offhandGroup,
    visorMat,
    accentMats: [accentMat],
    weaponBlend: 1,
    baseHipsY,
    baseRootY,
  };
}

export function animateCharacterRig(
  rig: CharacterRigHandles,
  elapsedSeconds: number,
  dt: number,
  weaponEquipped: boolean,
  introAlpha: number
): void {
  const targetBlend = weaponEquipped ? 1 : 0;
  rig.weaponBlend = THREE.MathUtils.damp(rig.weaponBlend, targetBlend, 7.5, dt);
  rig.weaponGroup.visible = rig.weaponBlend > 0.03;
  if (rig.offhandGroup) {
    rig.offhandGroup.visible = rig.weaponBlend > 0.03;
  }

  const breath = Math.sin(elapsedSeconds * 2.15);
  const sway = Math.sin(elapsedSeconds * 0.92);
  const headScan = Math.sin(elapsedSeconds * 0.62);

  rig.torsoPivot.rotation.set(breath * 0.022, 0, sway * 0.018);
  rig.torsoPivot.position.y = 0.1 + breath * 0.006;
  rig.hipsPivot.position.y = rig.baseHipsY;
  rig.hipsPivot.rotation.set(0, sway * 0.03, 0);

  rig.leftLegPivot.rotation.set(-0.03, 0, -0.04);
  rig.rightLegPivot.rotation.set(0.05, 0, 0.04);

  rig.headPivot.rotation.y = headScan * 0.11;
  rig.headPivot.rotation.x = -0.03 + Math.sin(elapsedSeconds * 1.1) * 0.025;

  const w = rig.weaponBlend;
  rig.rightShoulderPivot.rotation.x = THREE.MathUtils.lerp(-0.08, -0.45, w) + breath * 0.018;
  rig.rightShoulderPivot.rotation.z = THREE.MathUtils.lerp(-0.1, -0.16, w);
  rig.rightShoulderPivot.rotation.y = THREE.MathUtils.lerp(0, -0.22, w);

  rig.leftShoulderPivot.rotation.x = THREE.MathUtils.lerp(-0.05, -0.35, w) - breath * 0.015;
  rig.leftShoulderPivot.rotation.z = THREE.MathUtils.lerp(0.11, 0.2, w);
  rig.leftShoulderPivot.rotation.y = THREE.MathUtils.lerp(0, 0.3, w);

  rig.visorMat.emissiveIntensity = 1.18 + Math.sin(elapsedSeconds * 2.8) * 0.12;

  const settleOffset = (1 - introAlpha) * 0.14;
  rig.root.position.y = rig.baseRootY + settleOffset;
}

export function animateRpgCharacterState(
  rig: CharacterRigHandles,
  state: CharacterAnimationState,
  elapsedSeconds: number,
  stateElapsed: number,
  dt: number,
  weaponEquipped = true
): void {
  if (state === 'LobbyIdle' || state === 'Idle') {
    animateCharacterRig(rig, elapsedSeconds, dt, weaponEquipped, 1);
    return;
  }

  rig.weaponGroup.visible = weaponEquipped;
  if (rig.offhandGroup) rig.offhandGroup.visible = weaponEquipped;

  const breath = Math.sin(elapsedSeconds * 2.5);
  rig.root.position.y = rig.baseRootY;
  rig.hipsPivot.position.y = rig.baseHipsY;
  rig.hipsPivot.rotation.set(0, 0, 0);
  rig.torsoPivot.rotation.set(0, 0, 0);
  rig.headPivot.rotation.set(0, 0, 0);
  rig.leftLegPivot.rotation.set(0, 0, -0.03);
  rig.rightLegPivot.rotation.set(0, 0, 0.03);
  rig.leftShoulderPivot.rotation.set(0, 0, 0.12);
  rig.rightShoulderPivot.rotation.set(0, 0, -0.12);
  rig.visorMat.emissiveIntensity = 1.25;

  if (state === 'Walk' || state === 'Run' || state === 'Sprint') {
    const freq = state === 'Walk' ? 4.8 : state === 'Run' ? 8.2 : 11.4;
    const legAmp = state === 'Walk' ? 0.42 : state === 'Run' ? 0.68 : 0.88;
    const leanX = state === 'Walk' ? 0.06 : state === 'Run' ? 0.18 : 0.34;
    const bounce = Math.abs(Math.sin(elapsedSeconds * freq)) * (state === 'Walk' ? 0.03 : 0.065);
    const swing = Math.sin(elapsedSeconds * freq);

    rig.hipsPivot.position.y = rig.baseHipsY + bounce;
    rig.torsoPivot.rotation.x = leanX;
    rig.torsoPivot.rotation.y = swing * 0.08;
    rig.leftLegPivot.rotation.x = swing * legAmp;
    rig.rightLegPivot.rotation.x = -swing * legAmp;
    rig.leftShoulderPivot.rotation.x = -swing * legAmp * 0.85 - 0.18;
    rig.rightShoulderPivot.rotation.x = swing * legAmp * 0.85 - 0.28;
    rig.headPivot.rotation.x = -leanX * 0.55;
    return;
  }

  if (state === 'Jump') {
    const arc = Math.sin(Math.min(1, stateElapsed / 0.75) * Math.PI);
    rig.hipsPivot.position.y = rig.baseHipsY + 0.18 + arc * 0.45;
    rig.leftLegPivot.rotation.x = -0.35;
    rig.rightLegPivot.rotation.x = 0.25;
    rig.leftShoulderPivot.rotation.x = -1.25;
    rig.rightShoulderPivot.rotation.x = -1.15;
    rig.torsoPivot.rotation.x = -0.1;
    return;
  }

  if (state === 'Fall') {
    const hover = Math.sin(elapsedSeconds * 5) * 0.04;
    rig.hipsPivot.position.y = rig.baseHipsY + 0.35 + hover;
    rig.leftLegPivot.rotation.x = 0.22;
    rig.rightLegPivot.rotation.x = -0.15;
    rig.leftShoulderPivot.rotation.z = 1.05;
    rig.rightShoulderPivot.rotation.z = -1.05;
    rig.torsoPivot.rotation.x = 0.12;
    return;
  }

  if (state === 'Landing') {
    const t = Math.min(1, stateElapsed / 0.45);
    const crouch = Math.sin(t * Math.PI);
    rig.hipsPivot.position.y = rig.baseHipsY - crouch * 0.24;
    rig.torsoPivot.rotation.x = crouch * 0.36;
    rig.leftLegPivot.rotation.x = -crouch * 0.45;
    rig.rightLegPivot.rotation.x = crouch * 0.3;
    rig.leftShoulderPivot.rotation.z = 0.35;
    rig.rightShoulderPivot.rotation.z = -0.35;
    return;
  }

  if (state === 'Attack') {
    const p = Math.sin(Math.min(1, stateElapsed / 0.45) * Math.PI);
    rig.torsoPivot.rotation.y = p * 0.65 - 0.25;
    rig.torsoPivot.rotation.x = p * 0.22;
    rig.rightShoulderPivot.rotation.x = -0.3 - p * 1.45;
    rig.rightShoulderPivot.rotation.y = -p * 0.5;
    rig.leftShoulderPivot.rotation.x = -0.5;
    return;
  }

  if (state === 'HeavyAttack') {
    const p = Math.min(1, stateElapsed / 0.68);
    const slam = p < 0.4 ? -p / 0.4 : (p - 0.4) / 0.6;
    rig.torsoPivot.rotation.x = p < 0.4 ? -0.25 : 0.45 * slam;
    rig.rightShoulderPivot.rotation.x = p < 0.4 ? -2.4 : -0.2 + slam * 0.4;
    rig.leftShoulderPivot.rotation.x = p < 0.4 ? -2.1 : -0.4;
    rig.hipsPivot.position.y = rig.baseHipsY - (p >= 0.4 ? 0.14 : 0);
    return;
  }

  if (state === 'Skill1' || state === 'Skill2' || state === 'Skill3') {
    const p = Math.min(1, stateElapsed / 0.85);
    if (state === 'Skill3') {
      // Dynamic spin / aerial barrage
      rig.hipsPivot.rotation.y = p * Math.PI * 2;
      rig.hipsPivot.position.y = rig.baseHipsY + Math.sin(p * Math.PI) * 0.22;
      rig.rightShoulderPivot.rotation.z = -1.25;
      rig.leftShoulderPivot.rotation.z = 1.25;
    } else if (state === 'Skill2') {
      rig.torsoPivot.rotation.x = 0.28;
      rig.leftShoulderPivot.rotation.x = -1.35;
      rig.rightShoulderPivot.rotation.x = -1.15;
    } else {
      rig.torsoPivot.rotation.y = Math.sin(p * Math.PI) * 0.85;
      rig.rightShoulderPivot.rotation.x = -1.55 * Math.sin(p * Math.PI);
    }
    rig.visorMat.emissiveIntensity = 1.85;
    return;
  }

  if (state === 'Ultimate') {
    const pulse = Math.sin(stateElapsed * 8);
    const lift = Math.sin(Math.min(1, stateElapsed / 1.1) * Math.PI) * 0.14;
    rig.hipsPivot.position.y = rig.baseHipsY + 0.04 + lift;
    rig.torsoPivot.rotation.x = -0.14;
    rig.leftShoulderPivot.rotation.x = -2.15 + pulse * 0.08;
    rig.leftShoulderPivot.rotation.z = 0.52;
    rig.rightShoulderPivot.rotation.x = -2.15 - pulse * 0.08;
    rig.rightShoulderPivot.rotation.z = -0.52;
    rig.visorMat.emissiveIntensity = 2.6 + pulse * 0.4;
    return;
  }

  if (state === 'HitReaction') {
    const recoil = Math.sin(Math.min(1, stateElapsed / 0.45) * Math.PI);
    rig.torsoPivot.rotation.x = -recoil * 0.42;
    rig.headPivot.rotation.x = -recoil * 0.35;
    rig.leftShoulderPivot.rotation.z = recoil * 0.5;
    rig.rightShoulderPivot.rotation.z = -recoil * 0.5;
    return;
  }

  if (state === 'Death') {
    const k = Math.min(1, stateElapsed / 0.75);
    rig.hipsPivot.position.y = THREE.MathUtils.lerp(rig.baseHipsY, 0.28, k);
    rig.hipsPivot.rotation.x = THREE.MathUtils.lerp(0, -1.25, k);
    rig.torsoPivot.rotation.x = THREE.MathUtils.lerp(0, -0.2, k);
    rig.leftShoulderPivot.rotation.z = THREE.MathUtils.lerp(0.15, 0.75, k);
    rig.rightShoulderPivot.rotation.z = THREE.MathUtils.lerp(-0.15, -0.75, k);
    rig.visorMat.emissiveIntensity = Math.max(0.15, (1 - k) * 1.1 + breath * 0.02);
  }
}

export function disposeObject3DTree(object: THREE.Object3D): void {
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => m?.dispose());
    } else if (mat) {
      mat.dispose();
    }
  });
}
