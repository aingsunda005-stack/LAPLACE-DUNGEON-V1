import * as THREE from 'three';
import { GraphicsQualityPreset } from '../../utils/unitySimulatorLogic';

export interface LobbyEnvironmentHandles {
  root: THREE.Group;
  skyDome: THREE.Mesh;
  cloudCluster: THREE.Group;
  cloudItems: Array<{ mesh: THREE.Group; speed: number; baseAngle: number; radius: number; baseY: number }>;
  particlePoints: THREE.Points;
  particlePositions: Float32Array;
  particleSpeeds: Float32Array;
  pedestalRingMat: THREE.MeshStandardMaterial;
  beaconMats: THREE.MeshStandardMaterial[];
  keyLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  pedestalLight: THREE.PointLight;
  companionPods: THREE.Group[];
  dispose: () => void;
}

function createSkyCanvasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0.0, '#091122');
    grad.addColorStop(0.36, '#172b4f');
    grad.addColorStop(0.58, '#294978');
    grad.addColorStop(0.72, '#62475f');
    grad.addColorStop(1.0, '#0b1222');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle atmospheric horizon glow band & stars
    ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
    for (let i = 0; i < 64; i += 1) {
      const x = ((i * 89) % 508) + 2;
      const y = ((i * 53) % 95) + 8;
      const size = i % 3 === 0 ? 2 : 1;
      ctx.fillRect(x, y, size, size);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createDeckGridTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 2;
    const step = 64;
    for (let x = 0; x <= 512; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
    grad.addColorStop(0.55, 'rgba(2, 6, 23, 0.32)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createLobbyEnvironment(
  scene: THREE.Scene,
  allowShadows: boolean
): LobbyEnvironmentHandles {
  const root = new THREE.Group();
  root.name = 'LobbyEnvironmentRig';
  scene.add(root);

  const skyTexture = createSkyCanvasTexture();
  const deckTexture = createDeckGridTexture();
  const contactShadowTex = createContactShadowTexture();

  // Animated Skybox Dome
  const skyGeo = new THREE.SphereGeometry(85, 32, 20);
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTexture,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  root.add(skyDome);

  // Moving Clouds Ring
  const cloudCluster = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.34,
  });
  const cloudPuffGeo = new THREE.DodecahedronGeometry(1.4, 1);
  const cloudItems: LobbyEnvironmentHandles['cloudItems'] = [];

  for (let i = 0; i < 12; i += 1) {
    const cluster = new THREE.Group();
    for (let p = 0; p < 3; p += 1) {
      const puff = new THREE.Mesh(cloudPuffGeo, cloudMat);
      puff.position.set((p - 1) * 1.45, (p % 2) * 0.35, (p % 2) * 0.4);
      puff.scale.set(1.8 - p * 0.2, 0.55, 1.1);
      cluster.add(puff);
    }
    const baseAngle = (i / 12) * Math.PI * 2;
    const radius = 32 + (i % 3) * 8;
    const baseY = 7.5 + (i % 4) * 2.1;
    cluster.position.set(Math.cos(baseAngle) * radius, baseY, Math.sin(baseAngle) * radius);
    cluster.lookAt(0, baseY, 0);
    cloudCluster.add(cluster);
    cloudItems.push({
      mesh: cluster,
      speed: 0.012 + (i % 3) * 0.005,
      baseAngle,
      radius,
      baseY,
    });
  }
  root.add(cloudCluster);

  // Hangar Landing Deck
  const floorMat = new THREE.MeshStandardMaterial({
    map: deckTexture,
    roughness: 0.68,
    metalness: 0.32,
  });
  const deckFloor = new THREE.Mesh(new THREE.CylinderGeometry(18, 18.4, 0.4, 48), floorMat);
  deckFloor.position.set(0, -0.2, 0);
  deckFloor.receiveShadow = true;
  root.add(deckFloor);

  // Outer tactical ring groove
  const outerRingMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.48,
    metalness: 0.58,
  });
  const outerTrack = new THREE.Mesh(new THREE.RingGeometry(4.4, 5.2, 48), outerRingMat);
  outerTrack.rotation.x = -Math.PI / 2;
  outerTrack.position.y = 0.012;
  outerTrack.receiveShadow = true;
  root.add(outerTrack);

  // Stepped Hexagonal Character Pedestal (top at y = 0.24)
  const pedestalBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.85, 0.14, 8),
    outerRingMat
  );
  pedestalBase.position.set(0, 0.07, 0);
  pedestalBase.receiveShadow = true;
  pedestalBase.castShadow = true;
  root.add(pedestalBase);

  const pedestalUpperMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.36,
    metalness: 0.64,
  });
  const pedestalTop = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.38, 0.1, 8),
    pedestalUpperMat
  );
  pedestalTop.position.set(0, 0.19, 0);
  pedestalTop.receiveShadow = true;
  pedestalTop.castShadow = true;
  root.add(pedestalTop);

  const pedestalRingMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#38bdf8',
    emissiveIntensity: 1.15,
    roughness: 0.2,
    metalness: 0.5,
  });
  const pedestalGlowRing = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.022, 8, 48), pedestalRingMat);
  pedestalGlowRing.rotation.x = Math.PI / 2;
  pedestalGlowRing.position.set(0, 0.236, 0);
  root.add(pedestalGlowRing);

  // Contact shadow disc directly beneath character boots
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.35), contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.241, 0);
  root.add(contactShadow);

  // Perimeter Gantry Pillars & Beacon Props (6 tactical towers giving deep parallax)
  const pillarMat = new THREE.MeshStandardMaterial({
    color: '#172033',
    roughness: 0.52,
    metalness: 0.58,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#f59e0b',
    emissiveIntensity: 1.0,
    roughness: 0.25,
    metalness: 0.4,
  });

  const pillarAngles = [-2.4, -1.75, -1.1, 1.1, 1.75, 2.4];
  for (let i = 0; i < pillarAngles.length; i += 1) {
    const angle = pillarAngles[i];
    const dist = 9.2;
    const x = Math.sin(angle) * dist;
    const z = -Math.cos(angle) * dist;

    const gantry = new THREE.Group();
    gantry.position.set(x, 0, z);
    gantry.lookAt(0, 0, 0);

    const baseFoot = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.45, 0.9), outerRingMat);
    baseFoot.position.y = 0.225;
    baseFoot.castShadow = true;
    baseFoot.receiveShadow = true;
    gantry.add(baseFoot);

    const column = new THREE.Mesh(new THREE.BoxGeometry(0.68, 4.8, 0.58), pillarMat);
    column.position.y = 2.6;
    column.castShadow = true;
    gantry.add(column);

    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.2, 1.15), outerRingMat);
    strut.position.set(0, 4.4, 0.35);
    strut.rotation.x = -0.3;
    gantry.add(strut);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.6, 0.06), beaconMat);
    strip.position.set(0, 2.8, 0.31);
    gantry.add(strip);

    root.add(gantry);
  }

  // Companion Party Standby Hologram Pods (3 slots beside hero pedestal, revealed when occupied)
  const companionPods: THREE.Group[] = [];
  const podCoords: Array<[number, number]> = [
    [-1.45, -0.55],
    [1.35, -0.65],
    [-2.35, -1.2],
  ];
  for (const [px, pz] of podCoords) {
    const pod = new THREE.Group();
    pod.position.set(px, 0, pz);

    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.1, 8), outerRingMat);
    pad.position.y = 0.05;
    pad.receiveShadow = true;
    pod.add(pad);

    const padRing = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.015, 8, 32), pedestalRingMat);
    padRing.rotation.x = Math.PI / 2;
    padRing.position.y = 0.105;
    pod.add(padRing);

    const silhouetteMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.7,
      roughness: 0.3,
      metalness: 0.6,
      transparent: true,
      opacity: 0.78,
    });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.9, 6, 12), silhouetteMat);
    torso.position.y = 0.95;
    pod.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), silhouetteMat);
    head.position.y = 1.68;
    pod.add(head);

    pod.visible = false;
    root.add(pod);
    companionPods.push(pod);
  }

  // Pooled Atmospheric Floating Particles (zero dynamic allocations in tick)
  const particleCount = 160;
  const particlePositions = new Float32Array(particleCount * 3);
  const particleSpeeds = new Float32Array(particleCount);
  for (let i = 0; i < particleCount; i += 1) {
    const angle = (i * 2.39996) % (Math.PI * 2);
    const radius = 1.6 + ((i * 7) % 90) * 0.11;
    particlePositions[i * 3] = Math.cos(angle) * radius;
    particlePositions[i * 3 + 1] = 0.25 + ((i * 13) % 55) * 0.09;
    particlePositions[i * 3 + 2] = Math.sin(angle) * radius;
    particleSpeeds[i] = 0.18 + (i % 5) * 0.07;
  }

  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  const particleMat = new THREE.PointsMaterial({
    color: '#7dd3fc',
    size: 0.065,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const particlePoints = new THREE.Points(particleGeo, particleMat);
  root.add(particlePoints);

  // 3-Point + Hemi Lighting
  const hemiLight = new THREE.HemisphereLight('#93c5fd', '#1e293b', 0.92);
  root.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#fff1e6', 2.05);
  keyLight.position.set(4.5, 7.2, 5.2);
  keyLight.castShadow = allowShadows;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 22;
  keyLight.shadow.camera.left = -4.5;
  keyLight.shadow.camera.right = 4.5;
  keyLight.shadow.camera.top = 4.5;
  keyLight.shadow.camera.bottom = -4.5;
  keyLight.shadow.bias = -0.0005;
  root.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#60a5fa', 1.85);
  rimLight.position.set(-4.8, 4.5, -5.0);
  root.add(rimLight);

  const pedestalLight = new THREE.PointLight('#38bdf8', 2.5, 7.0, 1.7);
  pedestalLight.position.set(0, 0.85, 1.35);
  root.add(pedestalLight);

  const dispose = () => {
    skyTexture.dispose();
    deckTexture.dispose();
    contactShadowTex.dispose();
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mat = mesh.material;
      if (Array.isArray(mat)) mat.forEach((m) => m?.dispose());
      else if (mat) mat.dispose();
    });
    scene.remove(root);
  };

  return {
    root,
    skyDome,
    cloudCluster,
    cloudItems,
    particlePoints,
    particlePositions,
    particleSpeeds,
    pedestalRingMat,
    beaconMats: [beaconMat],
    keyLight,
    rimLight,
    hemiLight,
    pedestalLight,
    companionPods,
    dispose,
  };
}

export function applyLobbyQualityToEnvironment(
  env: LobbyEnvironmentHandles,
  quality: GraphicsQualityPreset,
  allowHardwareShadows: boolean
): void {
  if (quality === 'Low') {
    env.keyLight.intensity = 1.65;
    env.keyLight.castShadow = false;
    env.rimLight.intensity = 0.85;
    env.pedestalLight.intensity = 1.4;
    env.cloudCluster.visible = true;
    (env.particlePoints.material as THREE.PointsMaterial).opacity = 0.35;
  } else if (quality === 'Medium') {
    env.keyLight.intensity = 1.95;
    env.keyLight.castShadow = allowHardwareShadows;
    env.rimLight.intensity = 1.25;
    env.pedestalLight.intensity = 2.1;
    env.cloudCluster.visible = true;
    (env.particlePoints.material as THREE.PointsMaterial).opacity = 0.58;
  } else {
    env.keyLight.intensity = 2.25;
    env.keyLight.castShadow = allowHardwareShadows;
    env.rimLight.intensity = 1.65;
    env.pedestalLight.intensity = 2.7;
    env.cloudCluster.visible = true;
    (env.particlePoints.material as THREE.PointsMaterial).opacity = 0.8;
  }
}

export function stepLobbyEnvironmentTick(
  env: LobbyEnvironmentHandles,
  dt: number,
  elapsed: number
): void {
  env.skyDome.rotation.y += dt * 0.014;

  for (let i = 0; i < env.cloudItems.length; i += 1) {
    const item = env.cloudItems[i];
    const angle = item.baseAngle + elapsed * item.speed;
    item.mesh.position.x = Math.cos(angle) * item.radius;
    item.mesh.position.z = Math.sin(angle) * item.radius;
    item.mesh.position.y = item.baseY + Math.sin(elapsed * 0.4 + i) * 0.18;
    item.mesh.lookAt(0, item.mesh.position.y, 0);
  }

  const posAttr = env.particlePoints.geometry.getAttribute('position') as THREE.BufferAttribute;
  const positions = env.particlePositions;
  const speeds = env.particleSpeeds;
  for (let i = 0; i < speeds.length; i += 1) {
    const yIdx = i * 3 + 1;
    positions[yIdx] += dt * speeds[i];
    if (positions[yIdx] > 5.4) {
      positions[yIdx] = 0.25;
    }
  }
  posAttr.needsUpdate = true;

  env.pedestalRingMat.emissiveIntensity = 1.05 + Math.sin(elapsed * 2.2) * 0.18;
}
