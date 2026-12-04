import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CharacterAnimationState,
  getRpgClassSpec,
  RpgClassId,
} from '../../utils/characterSystemLogic';
import {
  ALL_EQUIPMENT_SLOTS,
  EQUIPMENT_SKIN_CATALOG,
  EquipmentSkinEntry,
  EquipmentSlotType,
  ITEM_CATALOG,
  PlayerInventorySnapshot,
  RARITY_CONFIG_MAP,
} from '../../utils/inventoryLogic';
import {
  animateRpgCharacterState,
  CharacterRigHandles,
  createRpgCharacterRig,
  disposeObject3DTree,
} from '../lobby3d/characterBuilder';
import { VfxPoolManager } from '../characterSystem/vfxPool';

export interface EquipmentVfxPulse {
  token: number;
  colorHex: string;
  kind: 'skill' | 'ultimate' | 'levelup';
}

interface EquipmentPreviewViewportProps {
  classId: RpgClassId;
  inventory: PlayerInventorySnapshot;
  animationState: CharacterAnimationState;
  vfxPulse: EquipmentVfxPulse | null;
  resetToken: number;
}

function resolveSlotTint(
  inventory: PlayerInventorySnapshot,
  slot: EquipmentSlotType,
  fallbackHex: string
): { color: string; emissive: string; upgradeLevel: number; skin?: EquipmentSkinEntry } {
  const skinId = inventory.appliedSkinBySlot[slot];
  const skin = skinId ? EQUIPMENT_SKIN_CATALOG.find((s) => s.skinId === skinId) : undefined;
  const inst = inventory.equippedBySlot[slot];
  const def = inst ? ITEM_CATALOG[inst.itemId] : undefined;
  const rarityHex = def ? RARITY_CONFIG_MAP[def.rarity].colorHex : fallbackHex;

  if (skin) {
    return {
      color: skin.primaryHex,
      emissive: skin.emissiveHex,
      upgradeLevel: inst?.upgradeLevel ?? 0,
      skin,
    };
  }
  if (inst && def) {
    return {
      color: def.accentHex,
      emissive: rarityHex,
      upgradeLevel: inst.upgradeLevel,
    };
  }
  return {
    color: fallbackHex,
    emissive: fallbackHex,
    upgradeLevel: 0,
  };
}

function buildWeaponAttachment(
  weaponType: string,
  primaryHex: string,
  emissiveHex: string,
  upgradeLevel: number,
  skinFormHint?: string
): { mainGroup: THREE.Group; offhandGroup?: THREE.Group } {
  const mainGroup = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    metalness: 0.85,
    roughness: 0.24,
  });
  const handleMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    metalness: 0.45,
    roughness: 0.65,
  });
  const glowIntensity = Math.min(2.4, 0.45 + upgradeLevel * 0.14);
  const accentMat = new THREE.MeshStandardMaterial({
    color: primaryHex,
    emissive: emissiveHex,
    emissiveIntensity: glowIntensity,
    metalness: 0.6,
    roughness: 0.25,
  });

  if (skinFormHint === 'GreataxeEdge' || weaponType === 'Greatsword') {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 8), handleMat);
    mainGroup.add(hilt);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.08), accentMat);
    guard.position.y = 0.12;
    mainGroup.add(guard);

    if (skinFormHint === 'GreataxeEdge') {
      const axeHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.045), bladeMat);
      axeHead.position.y = 0.68;
      mainGroup.add(axeHead);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.92, 8), handleMat);
      shaft.position.y = 0.45;
      mainGroup.add(shaft);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.36, 0.025), accentMat);
      edge.position.y = 0.68;
      mainGroup.add(edge);
    } else {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.98, 0.03), bladeMat);
      blade.position.y = 0.62;
      blade.castShadow = true;
      mainGroup.add(blade);
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.85, 0.036), accentMat);
      core.position.y = 0.58;
      mainGroup.add(core);
    }
    mainGroup.position.set(0.02, -0.54, 0.14);
    mainGroup.rotation.set(1.15, 0, -0.14);
    return { mainGroup };
  }

  if (weaponType === 'Spear') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.72, 10), handleMat);
    pole.position.y = 0.42;
    pole.castShadow = true;
    mainGroup.add(pole);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.014, 8, 16), accentMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.18;
    mainGroup.add(collar);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.34, 6), accentMat);
    tip.position.y = 1.38;
    mainGroup.add(tip);
    mainGroup.position.set(0.03, -0.48, 0.14);
    mainGroup.rotation.set(0.92, 0, -0.1);
    return { mainGroup };
  }

  if (weaponType === 'Staff' || skinFormHint === 'SolarStaff') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 1.56, 10), handleMat);
    shaft.position.y = 0.32;
    shaft.castShadow = true;
    mainGroup.add(shaft);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 8, 24), accentMat);
    halo.position.y = 1.16;
    mainGroup.add(halo);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), accentMat);
    orb.position.y = 1.16;
    mainGroup.add(orb);
    mainGroup.position.set(0.03, -0.45, 0.14);
    mainGroup.rotation.set(0.28, 0, -0.06);
    return { mainGroup };
  }

  if (weaponType === 'Bow' || skinFormHint === 'ValkyrieBow') {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.024, 8, 26, Math.PI * 0.88),
      accentMat
    );
    arc.rotation.y = Math.PI / 2;
    arc.rotation.z = -Math.PI * 0.44;
    arc.castShadow = true;
    mainGroup.add(arc);
    const bowString = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.88, 6), bladeMat);
    bowString.position.set(0, 0, -0.15);
    mainGroup.add(bowString);
    mainGroup.position.set(-0.02, -0.5, 0.14);
    mainGroup.rotation.set(0.2, 0.1, 0.18);

    const arrowGroup = new THREE.Group();
    const arrowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.64, 6), bladeMat);
    arrowShaft.rotation.x = Math.PI / 2;
    arrowGroup.add(arrowShaft);
    const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.09, 6), accentMat);
    arrowHead.rotation.x = Math.PI / 2;
    arrowHead.position.z = 0.35;
    arrowGroup.add(arrowHead);
    arrowGroup.position.set(0.02, -0.52, 0.18);
    return { mainGroup, offhandGroup: arrowGroup };
  }

  if (weaponType === 'DualBlades' || weaponType === 'Dagger' || skinFormHint === 'VoidDaggers') {
    const bladeLen = weaponType === 'DualBlades' || skinFormHint === 'VoidDaggers' ? 0.52 : 0.34;
    const makeBlade = (): THREE.Group => {
      const g = new THREE.Group();
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 8), handleMat);
      g.add(grip);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.026, bladeLen, 0.075), bladeMat);
      blade.position.y = bladeLen * 0.5 + 0.06;
      blade.castShadow = true;
      g.add(blade);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.032, bladeLen * 0.88, 0.022), accentMat);
      edge.position.set(0, bladeLen * 0.5 + 0.06, 0.032);
      g.add(edge);
      return g;
    };
    mainGroup.add(makeBlade());
    mainGroup.position.set(0.02, -0.54, 0.14);
    mainGroup.rotation.set(1.24, 0, -0.1);

    let offhandGroup: THREE.Group | undefined;
    if (weaponType === 'DualBlades' || skinFormHint === 'VoidDaggers') {
      offhandGroup = makeBlade();
      offhandGroup.position.set(-0.02, -0.54, 0.14);
      offhandGroup.rotation.set(1.24, 0, 0.1);
    }
    return { mainGroup, offhandGroup };
  }

  // Default Sword + Shield
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 8), handleMat);
  mainGroup.add(hilt);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.055), accentMat);
  guard.position.y = 0.09;
  mainGroup.add(guard);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.72, 0.024), bladeMat);
  blade.position.y = 0.45;
  blade.castShadow = true;
  mainGroup.add(blade);
  const runeLine = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.62, 0.03), accentMat);
  runeLine.position.y = 0.44;
  mainGroup.add(runeLine);
  mainGroup.position.set(0.02, -0.54, 0.14);
  mainGroup.rotation.set(1.15, 0, -0.14);
  return { mainGroup };
}

export function EquipmentPreviewViewport({
  classId,
  inventory,
  animationState,
  vfxPulse,
  resetToken,
}: EquipmentPreviewViewportProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const propsRef = useRef({
    classId,
    inventory,
    animationState,
    vfxPulse,
    resetToken,
  });
  propsRef.current = {
    classId,
    inventory,
    animationState,
    vfxPulse,
    resetToken,
  };

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let isSoftwareGl = false;
    try {
      const probe = document.createElement('canvas');
      const gl2 = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl2) {
        setWebglUnavailable(true);
        return;
      }
      const ext = gl2.getExtension('WEBGL_debug_renderer_info');
      const rendererStr = ext ? String(gl2.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
      gl2.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      setWebglUnavailable(true);
      return;
    }

    let width = Math.max(container.clientWidth, 340);
    let height = Math.max(container.clientHeight, 360);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.setAttribute('aria-label', '3D Equipment & Skin Preview');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090f1d');
    scene.fog = new THREE.FogExp2('#090f1d', 0.024);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.15, 80);
    camera.position.set(0.25, 1.56, 3.85);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.08, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.2;
    controls.maxDistance = 6.2;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.update();

    const hemi = new THREE.HemisphereLight('#93c5fd', '#1e293b', 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff7ed', 2.0);
    keyLight.position.set(3.2, 5.2, 3.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38bdf8', 1.35);
    rimLight.position.set(-3.4, 3.1, -2.5);
    scene.add(rimLight);

    const pedestalGeo = new THREE.CylinderGeometry(1.42, 1.6, 0.22, 48);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: '#111827',
      metalness: 0.6,
      roughness: 0.38,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = -0.11;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const ringGeo = new THREE.TorusGeometry(1.36, 0.025, 10, 64);
    const ringMat = new THREE.MeshBasicMaterial({ color: '#3b82f6' });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.015;
    scene.add(ring);

    const vfxPool = new VfxPoolManager(scene, 5);

    let activeRig: CharacterRigHandles | null = null;
    let extraAttachmentGroup: THREE.Group | null = null;
    let haloRingMesh: THREE.Mesh | null = null;
    let lastRigSignature = '';
    let lastVfxToken = 0;
    let lastResetToken = propsRef.current.resetToken;
    let lastAnimState = propsRef.current.animationState;
    let stateElapsed = 0;

    const rebuildRigForLoadout = (
      clsId: RpgClassId,
      inv: PlayerInventorySnapshot
    ) => {
      if (activeRig) {
        scene.remove(activeRig.root);
        disposeObject3DTree(activeRig.root);
        activeRig = null;
        extraAttachmentGroup = null;
        haloRingMesh = null;
      }

      const spec = getRpgClassSpec(clsId);
      const armorStyle = resolveSlotTint(inv, 'Armor', spec.accentHex);
      const weaponStyle = resolveSlotTint(inv, 'Weapon', spec.accentHex);
      const helmetStyle = resolveSlotTint(inv, 'Helmet', spec.accentHex);
      const glovesStyle = resolveSlotTint(inv, 'Gloves', spec.accentHex);
      const bootsStyle = resolveSlotTint(inv, 'Boots', spec.accentHex);
      const specialStyle = resolveSlotTint(inv, 'Special', spec.accentHex);

      const rig = createRpgCharacterRig(spec, armorStyle.color);

      // Remove default built-in weapon/offhand so Stage 9 WeaponManager dynamically mounts exact weapon type
      if (rig.weaponGroup.parent) {
        rig.weaponGroup.parent.remove(rig.weaponGroup);
        disposeObject3DTree(rig.weaponGroup);
      }
      if (rig.offhandGroup && rig.offhandGroup.parent) {
        rig.offhandGroup.parent.remove(rig.offhandGroup);
        disposeObject3DTree(rig.offhandGroup);
      }

      const equippedWpn = inv.equippedBySlot.Weapon;
      const wpnDef = equippedWpn ? ITEM_CATALOG[equippedWpn.itemId] : undefined;
      if (equippedWpn && wpnDef) {
        const built = buildWeaponAttachment(
          wpnDef.weaponType ?? 'Sword',
          weaponStyle.color,
          weaponStyle.emissive,
          weaponStyle.upgradeLevel,
          weaponStyle.skin?.weaponFormHint
        );
        rig.weaponGroup = built.mainGroup;
        if (wpnDef.weaponType === 'Bow' || weaponStyle.skin?.weaponFormHint === 'ValkyrieBow') {
          rig.leftShoulderPivot.add(built.mainGroup);
          if (built.offhandGroup) {
            rig.rightShoulderPivot.add(built.offhandGroup);
          }
        } else {
          rig.rightShoulderPivot.add(built.mainGroup);
          if (built.offhandGroup) {
            rig.leftShoulderPivot.add(built.offhandGroup);
          }
        }
        rig.offhandGroup = built.offhandGroup;
      } else {
        rig.weaponGroup = new THREE.Group();
        rig.weaponGroup.visible = false;
        rig.offhandGroup = undefined;
      }

      // Dynamic Helmet Attachment
      if (inv.equippedBySlot.Helmet || inv.appliedSkinBySlot.Helmet) {
        const crownMat = new THREE.MeshStandardMaterial({
          color: helmetStyle.color,
          emissive: helmetStyle.emissive,
          emissiveIntensity: 0.7 + helmetStyle.upgradeLevel * 0.08,
          metalness: 0.72,
          roughness: 0.25,
        });
        const crownBand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.26), crownMat);
        crownBand.position.set(0, 0.29, 0.01);
        rig.headPivot.add(crownBand);
        const crestBlade = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), crownMat);
        crestBlade.position.set(0, 0.36, 0.12);
        rig.headPivot.add(crestBlade);
      }

      // Dynamic Armor Pauldron & Chestplate Overlay
      if (inv.equippedBySlot.Armor || inv.appliedSkinBySlot.Armor) {
        const plateMat = new THREE.MeshStandardMaterial({
          color: armorStyle.color,
          emissive: armorStyle.emissive,
          emissiveIntensity: 0.4 + armorStyle.upgradeLevel * 0.08,
          metalness: 0.65,
          roughness: 0.3,
        });
        const chestCrest = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.06), plateMat);
        chestCrest.position.set(0, 0.36, 0.145);
        rig.torsoPivot.add(chestCrest);
      }

      // Dynamic Gloves Gauntlets
      if (inv.equippedBySlot.Gloves || inv.appliedSkinBySlot.Gloves) {
        const gloveMat = new THREE.MeshStandardMaterial({
          color: glovesStyle.color,
          emissive: glovesStyle.emissive,
          emissiveIntensity: 0.55 + glovesStyle.upgradeLevel * 0.07,
          metalness: 0.68,
          roughness: 0.3,
        });
        for (const [side, pivot] of [
          [-1, rig.leftShoulderPivot],
          [1, rig.rightShoulderPivot],
        ] as const) {
          const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.14, 0.13), gloveMat);
          gauntlet.position.set(side * 0.02, -0.45, 0.055);
          pivot.add(gauntlet);
        }
      }

      // Dynamic Boots Greaves
      if (inv.equippedBySlot.Boots || inv.appliedSkinBySlot.Boots) {
        const bootMat = new THREE.MeshStandardMaterial({
          color: bootsStyle.color,
          emissive: bootsStyle.emissive,
          emissiveIntensity: 0.5 + bootsStyle.upgradeLevel * 0.07,
          metalness: 0.68,
          roughness: 0.32,
        });
        for (const pivot of [rig.leftLegPivot, rig.rightLegPivot]) {
          const greave = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.18), bootMat);
          greave.position.set(0, -0.78, 0.02);
          pivot.add(greave);
        }
      }

      // Dynamic Accessory / Special Aureole Halo
      const anyAccessory = (['Ring', 'Necklace', 'Bracelet', 'Earrings', 'Special'] as EquipmentSlotType[]).some(
        (slot) => Boolean(inv.equippedBySlot[slot]) || Boolean(inv.appliedSkinBySlot[slot])
      );
      if (anyAccessory) {
        extraAttachmentGroup = new THREE.Group();
        const haloMat = new THREE.MeshStandardMaterial({
          color: specialStyle.color,
          emissive: specialStyle.emissive,
          emissiveIntensity: 1.2,
          metalness: 0.78,
          roughness: 0.2,
        });
        haloRingMesh = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.018, 8, 36), haloMat);
        haloRingMesh.position.set(0, 0.38, -0.25);
        extraAttachmentGroup.add(haloRingMesh);
        rig.torsoPivot.add(extraAttachmentGroup);
      }

      ringMat.color.set(weaponStyle.emissive);
      scene.add(rig.root);
      activeRig = rig;
    };

    const getRigSignature = (clsId: RpgClassId, inv: PlayerInventorySnapshot): string => {
      const equipSig = ALL_EQUIPMENT_SLOTS.map((slot) => {
        const inst = inv.equippedBySlot[slot];
        const skin = inv.appliedSkinBySlot[slot] ?? '';
        return `${slot}:${inst?.itemId ?? ''}:${inst?.upgradeLevel ?? 0}:${skin}`;
      }).join('|');
      return `${clsId}|${equipSig}`;
    };

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nextW = Math.max(entry.contentRect.width, 280);
        const nextH = Math.max(entry.contentRect.height, 300);
        if (Math.abs(nextW - width) > 2 || Math.abs(nextH - height) > 2) {
          width = nextW;
          height = nextH;
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
        }
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let prevNow = performance.now();
    const startNow = prevNow;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (now - prevNow) / 1000));
      prevNow = now;
      const elapsed = (now - startNow) / 1000;

      const cur = propsRef.current;
      const sig = getRigSignature(cur.classId, cur.inventory);
      if (sig !== lastRigSignature) {
        lastRigSignature = sig;
        rebuildRigForLoadout(cur.classId, cur.inventory);
      }

      if (cur.resetToken !== lastResetToken) {
        lastResetToken = cur.resetToken;
        camera.position.set(0.25, 1.56, 3.85);
        controls.target.set(0, 1.08, 0);
        controls.update();
      }

      if (cur.vfxPulse && cur.vfxPulse.token !== lastVfxToken) {
        lastVfxToken = cur.vfxPulse.token;
        vfxPool.acquireEffect({ x: 0, y: 0.08, z: 0 }, cur.vfxPulse.colorHex, cur.vfxPulse.kind);
      }

      if (cur.animationState !== lastAnimState) {
        lastAnimState = cur.animationState;
        stateElapsed = 0;
      } else {
        stateElapsed += dt;
      }

      if (activeRig) {
        animateRpgCharacterState(
          activeRig,
          cur.animationState,
          elapsed,
          stateElapsed,
          dt,
          Boolean(cur.inventory.equippedBySlot.Weapon)
        );
        if (haloRingMesh) {
          haloRingMesh.rotation.z += dt * 0.9;
        }
      }

      vfxPool.update(dt);
      controls.update();
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();
      vfxPool.dispose();
      if (activeRig) {
        scene.remove(activeRig.root);
        disposeObject3DTree(activeRig.root);
      }
      pedestalGeo.dispose();
      pedestalMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div className="flex h-full min-h-[360px] items-center justify-center rounded-xl border border-slate-800 bg-slate-950 p-6 text-center text-sm text-slate-300">
        WebGL context unavailable in this browser session. Equipment stats and server inventory actions remain fully interactive.
      </div>
    );
  }

  return <div ref={hostRef} className="h-full min-h-[360px] w-full overflow-hidden rounded-xl bg-slate-950" />;
}
