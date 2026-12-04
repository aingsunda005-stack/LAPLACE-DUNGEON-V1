import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { NpcMerchantProfile } from '../../utils/economyLogic';
import { disposeObject3DTree } from '../lobby3d/characterBuilder';

interface NpcMerchantViewportProps {
  merchant: NpcMerchantProfile;
  resetToken: number;
}

interface MerchantRigHandles {
  root: THREE.Group;
  headGroup: THREE.Group;
  rightArm: THREE.Group;
  floatingSign: THREE.Mesh;
  lanternGlow: THREE.Mesh;
}

function buildMerchantSceneRig(merchant: NpcMerchantProfile): MerchantRigHandles {
  const root = new THREE.Group();
  const isDungeonSafeRoom = merchant.location === 'DungeonSafeRoom';

  const stoneMat = new THREE.MeshStandardMaterial({
    color: isDungeonSafeRoom ? '#1e293b' : '#334155',
    metalness: 0.28,
    roughness: 0.72,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: '#452719',
    metalness: 0.12,
    roughness: 0.82,
  });
  const cloakMat = new THREE.MeshStandardMaterial({
    color: merchant.cloakHex,
    metalness: 0.25,
    roughness: 0.65,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: merchant.accentHex,
    emissive: merchant.accentHex,
    emissiveIntensity: 0.55,
    metalness: 0.65,
    roughness: 0.28,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    metalness: 0.75,
    roughness: 0.24,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: '#e6c2a5',
    metalness: 0.05,
    roughness: 0.6,
  });

  // Circular stone dais
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.32, 0.22, 48), stoneMat);
  dais.position.y = -0.11;
  dais.receiveShadow = true;
  root.add(dais);

  const daisRim = new THREE.Mesh(new THREE.TorusGeometry(2.04, 0.028, 10, 64), accentMat);
  daisRim.rotation.x = Math.PI / 2;
  daisRim.position.y = 0.015;
  root.add(daisRim);

  // Back stall arch pillars & canopy beam
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.35, 0.16), woodMat);
    pillar.position.set(side * 1.18, 1.18, -0.58);
    pillar.castShadow = true;
    root.add(pillar);

    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.22), accentMat);
    collar.position.set(side * 1.18, 2.28, -0.58);
    root.add(collar);
  }

  const canopyBeam = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.16, 0.34), woodMat);
  canopyBeam.position.set(0, 2.36, -0.56);
  canopyBeam.castShadow = true;
  root.add(canopyBeam);

  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.08, 1.15), cloakMat);
  awning.position.set(0, 2.26, -0.12);
  awning.rotation.x = 0.18;
  awning.castShadow = true;
  root.add(awning);

  // Foreground Merchant Counter
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.78, 0.56), woodMat);
  counterBase.position.set(0, 0.39, 0.55);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  root.add(counterBase);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.08, 0.64), stoneMat);
  counterTop.position.set(0, 0.81, 0.55);
  counterTop.receiveShadow = true;
  root.add(counterTop);

  const counterTrim = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.05, 0.04), accentMat);
  counterTrim.position.set(0, 0.72, 0.84);
  root.add(counterTrim);

  // Counter Lantern on Left
  const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.24, 8), trimMat);
  lanternPost.position.set(-0.74, 0.96, 0.58);
  root.add(lanternPost);
  const lanternGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), accentMat);
  lanternGlow.position.set(-0.74, 1.12, 0.58);
  root.add(lanternGlow);

  // Merchant-Specific Counter Display Prop
  if (merchant.merchantType === 'WeaponMerchant') {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.78, 0.025), trimMat);
    blade.position.set(0.55, 1.18, 0.56);
    blade.rotation.z = -0.35;
    root.add(blade);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.06), accentMat);
    guard.position.set(0.45, 0.92, 0.56);
    guard.rotation.z = -0.35;
    root.add(guard);
  } else if (merchant.merchantType === 'ArmorMerchant') {
    const chestStand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.38, 12), trimMat);
    chestStand.position.set(0.58, 1.04, 0.56);
    root.add(chestStand);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.16), accentMat);
    crest.position.set(0.58, 1.08, 0.59);
    root.add(crest);
  } else if (merchant.merchantType === 'GeneralMerchant') {
    for (const [idx, col] of ['#ef4444', '#38bdf8', '#f59e0b'].entries()) {
      const flask = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.085, 0.2, 10),
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.45,
          roughness: 0.2,
          metalness: 0.3,
        })
      );
      flask.position.set(0.32 + idx * 0.2, 0.95, 0.56);
      root.add(flask);
    }
  } else if (merchant.merchantType === 'MaterialMerchant') {
    for (const [idx, ox] of [0.36, 0.62].entries()) {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.12 - idx * 0.02, 0), accentMat);
      crystal.position.set(ox, 0.99, 0.56);
      crystal.rotation.set(0.25, idx * 0.7, 0.15);
      root.add(crystal);
    }
  } else {
    const relicPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.16, 12), trimMat);
    relicPedestal.position.set(0.56, 0.93, 0.56);
    root.add(relicPedestal);
  }

  // Stylized NPC Merchant Figure behind counter
  const npcGroup = new THREE.Group();
  npcGroup.position.set(0, 0, -0.05);

  const lowerRobe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.9, 14), cloakMat);
  lowerRobe.position.y = 0.45;
  lowerRobe.castShadow = true;
  npcGroup.add(lowerRobe);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.24, 0.56, 12), cloakMat);
  torso.position.y = 1.15;
  torso.castShadow = true;
  npcGroup.add(torso);

  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.32), accentMat);
  sash.position.set(0, 0.95, 0.04);
  npcGroup.add(sash);

  // Shoulders
  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), accentMat);
    pauldron.position.set(side * 0.28, 1.38, 0);
    npcGroup.add(pauldron);
  }

  // Left arm resting on counter
  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.48, 8), cloakMat);
  leftArm.position.set(-0.31, 1.14, 0.15);
  leftArm.rotation.set(-0.55, 0, 0.2);
  npcGroup.add(leftArm);

  // Right arm (animated greeting gesture)
  const rightArm = new THREE.Group();
  rightArm.position.set(0.31, 1.36, 0);
  const rightSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.48, 8), cloakMat);
  rightSleeve.position.y = -0.22;
  rightArm.add(rightSleeve);
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), skinMat);
  rightHand.position.y = -0.46;
  rightArm.add(rightHand);
  npcGroup.add(rightArm);

  // Head + Merchant Hat / Hood / Crown
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.56, 0.02);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 14), skinMat);
  headGroup.add(headMesh);

  if (merchant.merchantType === 'PremiumMerchant') {
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.024, 8, 24), accentMat);
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 0.14;
    headGroup.add(crown);
  } else {
    const hoodBrim = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.34, 14), cloakMat);
    hoodBrim.position.set(0, 0.15, -0.02);
    headGroup.add(hoodBrim);
  }
  npcGroup.add(headGroup);

  root.add(npcGroup);

  // Floating Guild/Shop Sign Emblem above counter
  const floatingSign = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), accentMat);
  floatingSign.position.set(0, 1.98, 0.48);
  root.add(floatingSign);

  return { root, headGroup, rightArm, floatingSign, lanternGlow };
}

export function NpcMerchantViewport({ merchant, resetToken }: NpcMerchantViewportProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const propsRef = useRef({ merchant, resetToken });
  propsRef.current = { merchant, resetToken };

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

    let width = Math.max(container.clientWidth, 320);
    let height = Math.max(container.clientHeight, 320);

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
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.setAttribute('aria-label', '3D NPC Merchant Stall Preview');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0a1020');
    scene.fog = new THREE.FogExp2('#0a1020', 0.025);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.15, 60);
    camera.position.set(0.35, 1.82, 4.15);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.05, 0.15);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.4;
    controls.maxDistance = 6.2;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI * 0.54;
    controls.update();

    const hemi = new THREE.HemisphereLight('#fde68a', '#1e293b', 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff7ed', 1.85);
    keyLight.position.set(3.2, 5.2, 3.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38bdf8', 1.25);
    rimLight.position.set(-3.4, 3.2, -2.8);
    scene.add(rimLight);

    let activeRig: MerchantRigHandles | null = null;
    let lastNpcId = '';
    let lastResetToken = propsRef.current.resetToken;

    const rebuildForMerchant = (nextMerchant: NpcMerchantProfile) => {
      if (activeRig) {
        scene.remove(activeRig.root);
        disposeObject3DTree(activeRig.root);
        activeRig = null;
      }
      const isSafeRoom = nextMerchant.location === 'DungeonSafeRoom';
      const bgHex = isSafeRoom ? '#090d16' : '#0b1326';
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.FogExp2(bgHex, 0.026);
      hemi.color.set(isSafeRoom ? '#f97316' : '#fde68a');
      rimLight.color.set(nextMerchant.accentHex);

      activeRig = buildMerchantSceneRig(nextMerchant);
      scene.add(activeRig.root);
    };

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nextW = Math.max(entry.contentRect.width, 280);
        const nextH = Math.max(entry.contentRect.height, 280);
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
    const startNow = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const elapsed = (now - startNow) / 1000;
      const cur = propsRef.current;

      if (cur.merchant.npcId !== lastNpcId) {
        lastNpcId = cur.merchant.npcId;
        rebuildForMerchant(cur.merchant);
      }

      if (cur.resetToken !== lastResetToken) {
        lastResetToken = cur.resetToken;
        camera.position.set(0.35, 1.82, 4.15);
        controls.target.set(0, 1.05, 0.15);
        controls.update();
      }

      if (activeRig) {
        activeRig.headGroup.rotation.y = Math.sin(elapsed * 0.9) * 0.14;
        activeRig.rightArm.rotation.x = -0.35 + Math.sin(elapsed * 1.8) * 0.18;
        activeRig.rightArm.rotation.z = -0.18 + Math.cos(elapsed * 1.3) * 0.08;
        activeRig.floatingSign.rotation.y = elapsed * 1.2;
        activeRig.floatingSign.position.y = 1.98 + Math.sin(elapsed * 2.1) * 0.06;
        activeRig.lanternGlow.rotation.y = -elapsed * 0.8;
      }

      controls.update();
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();
      if (activeRig) {
        scene.remove(activeRig.root);
        disposeObject3DTree(activeRig.root);
      }
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div className="flex h-full min-h-[300px] items-center justify-center rounded-xl border border-slate-800 bg-slate-950 p-6 text-center text-sm text-slate-300">
        WebGL context unavailable in this browser session. NPC Shop prices, currency balances, and transactions remain live.
      </div>
    );
  }

  return <div ref={hostRef} className="h-full min-h-[300px] w-full overflow-hidden rounded-xl bg-slate-950" />;
}
