import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CharacterAnimationState,
  getRpgClassSpec,
  RpgClassId,
} from '../../utils/characterSystemLogic';
import {
  clampPositionToArena,
  CombatState,
  CombatTargetCandidate,
} from '../../utils/combatSystemLogic';
import { GraphicsQualityPreset, QUALITY_PRESET_SPECS } from '../../utils/unitySimulatorLogic';
import {
  animateRpgCharacterState,
  CharacterRigHandles,
  createRpgCharacterRig,
  disposeObject3DTree,
} from '../lobby3d/characterBuilder';
import { VfxBurstKind, VfxPoolManager } from '../characterSystem/vfxPool';

export interface CombatDamagePopup {
  id: number;
  text: string;
  isCritical: boolean;
  isBlocked: boolean;
  isGuardBreak: boolean;
  worldX: number;
  worldY: number;
  worldZ: number;
  age: number;
}

export interface CombatViewportVfxEvent {
  token: number;
  x: number;
  y: number;
  z: number;
  colorHex: string;
  kind: VfxBurstKind;
  shakeIntensity: number;
}

export interface CombatProjectileLaunch {
  token: number;
  startX: number;
  startY: number;
  startZ: number;
  dirX: number;
  dirZ: number;
  colorHex: string;
  speed: number;
}

export interface ProjectedOverlayPoint {
  xPct: number;
  yPct: number;
  visible: boolean;
}

export interface CombatViewportProjection {
  lockedTargetScreen: ProjectedOverlayPoint | null;
  damagePopups: Array<CombatDamagePopup & { xPct: number; yPct: number; visible: boolean }>;
}

interface CombatArenaViewportProps {
  classId: RpgClassId;
  graphicsQuality: GraphicsQualityPreset;
  combatState: CombatState;
  playerPosRef: React.MutableRefObject<{ x: number; z: number; yaw: number }>;
  moveInputRef: React.MutableRefObject<{ x: number; z: number }>;
  enemiesRef: React.MutableRefObject<CombatTargetCandidate[]>;
  enemyTelegraphRef: React.MutableRefObject<Record<string, number>>; // 0..1 telegraph fill
  lockedTargetId: string | null;
  isBlocking: boolean;
  isInvulnerable: boolean;
  vfxEvent: CombatViewportVfxEvent | null;
  projectileEvent: CombatProjectileLaunch | null;
  damagePopupsRef: React.MutableRefObject<CombatDamagePopup[]>;
  onProjectionUpdate: (proj: CombatViewportProjection) => void;
  onTickFrame: (dt: number) => void;
}

export const ARENA_RADIUS = 13.5;
export const ARENA_PILLARS: Array<{ x: number; z: number; radius: number }> = [
  { x: -6.8, z: -4.2, radius: 0.78 },
  { x: 6.8, z: -4.2, radius: 0.78 },
  { x: -7.4, z: 5.2, radius: 0.78 },
  { x: 7.4, z: 5.2, radius: 0.78 },
];

// Pre-allocated math helpers (zero GC inside animation loop)
const _projVec = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _camTarget = new THREE.Vector3();

function buildEnemyCompositeMesh(enemyId: string): {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  visorMat: THREE.MeshStandardMaterial;
  telegraphRingMat: THREE.MeshBasicMaterial;
  telegraphRing: THREE.Mesh;
  blockShield: THREE.Mesh;
} {
  const isVanguard = enemyId.includes('vanguard');
  const isSentinel = enemyId.includes('sentinel');
  const accentHex = isVanguard ? '#ef4444' : isSentinel ? '#38bdf8' : '#a855f7';

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: isVanguard ? '#1e293b' : isSentinel ? '#172554' : '#2e1065',
    roughness: 0.58,
    metalness: 0.48,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#475569',
    roughness: 0.3,
    metalness: 0.78,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.5,
    roughness: 0.15,
    metalness: 0.85,
  });

  // 1. Plinth boots / legs
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.85, 0.26), stoneMat);
  leftLeg.position.set(-0.2, 0.425, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.85, 0.26), stoneMat);
  rightLeg.position.set(0.2, 0.425, 0);
  rightLeg.castShadow = true;
  bodyPivot.add(leftLeg, rightLeg);

  // 2. Armored Torso
  const scaleW = isVanguard ? 1.15 : isSentinel ? 0.95 : 0.88;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76 * scaleW, 0.88, 0.44), stoneMat);
  torso.position.set(0, 1.28, 0);
  torso.castShadow = true;
  bodyPivot.add(torso);

  // 3. Chest core & shoulders
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), visorMat);
  core.position.set(0, 1.32, 0.23);
  bodyPivot.add(core);

  const leftPauldron = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.34), trimMat);
  leftPauldron.position.set(-0.52 * scaleW, 1.62, 0);
  leftPauldron.castShadow = true;
  const rightPauldron = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.34), trimMat);
  rightPauldron.position.set(0.52 * scaleW, 1.62, 0);
  rightPauldron.castShadow = true;
  bodyPivot.add(leftPauldron, rightPauldron);

  // 4. Helmet + visor
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.4, 0.38), trimMat);
  head.position.set(0, 1.94, 0);
  head.castShadow = true;
  bodyPivot.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.09, 0.08), visorMat);
  visor.position.set(0, 1.95, 0.18);
  bodyPivot.add(visor);

  // 5. Weapon
  const weapon = new THREE.Mesh(
    isSentinel
      ? new THREE.CylinderGeometry(0.03, 0.03, 1.4, 8)
      : new THREE.BoxGeometry(0.1, 1.15, 0.16),
    trimMat
  );
  weapon.position.set(0.58 * scaleW, 1.22, 0.28);
  weapon.rotation.x = 0.35;
  weapon.castShadow = true;
  bodyPivot.add(weapon);

  // 6. Telegraph danger ring on floor
  const telegraphRingMat = new THREE.MeshBasicMaterial({
    color: '#ef4444',
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const telegraphRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.35, 32), telegraphRingMat);
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.03;
  root.add(telegraphRing);

  // 7. Block shield indicator
  const blockShield = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 0.85, 1.4, 16, 1, true, -0.7, 1.4),
    new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  blockShield.position.y = 1.05;
  blockShield.visible = false;
  root.add(blockShield);

  return { root, bodyPivot, visorMat, telegraphRingMat, telegraphRing, blockShield };
}

function mapCombatStateToRigAnim(state: CombatState, isMoving: boolean): CharacterAnimationState {
  switch (state) {
    case 'Attacking':
      return 'Attack';
    case 'HeavyAttacking':
      return 'HeavyAttack';
    case 'Dodging':
      return 'Sprint';
    case 'Blocking':
      return 'Idle';
    case 'CastingSkill':
      return 'Skill1';
    case 'CastingUltimate':
      return 'Ultimate';
    case 'TakingDamage':
    case 'Stunned':
      return 'HitReaction';
    case 'Dead':
      return 'Death';
    case 'Moving':
      return 'Run';
    default:
      return isMoving ? 'Run' : 'Idle';
  }
}

export function CombatArenaViewport({
  classId,
  graphicsQuality,
  combatState,
  playerPosRef,
  moveInputRef,
  enemiesRef,
  enemyTelegraphRef,
  lockedTargetId,
  isBlocking,
  isInvulnerable,
  vfxEvent,
  projectileEvent,
  damagePopupsRef,
  onProjectionUpdate,
  onTickFrame,
}: CombatArenaViewportProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const propsRef = useRef({
    classId,
    graphicsQuality,
    combatState,
    lockedTargetId,
    isBlocking,
    isInvulnerable,
    vfxEvent,
    projectileEvent,
    onProjectionUpdate,
    onTickFrame,
  });
  propsRef.current = {
    classId,
    graphicsQuality,
    combatState,
    lockedTargetId,
    isBlocking,
    isInvulnerable,
    vfxEvent,
    projectileEvent,
    onProjectionUpdate,
    onTickFrame,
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

    let width = Math.max(container.clientWidth, 480);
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

    const applyPixelRatio = (preset: GraphicsQualityPreset) => {
      if (isSoftwareGl) {
        renderer.setPixelRatio(1);
        return;
      }
      const scale = QUALITY_PRESET_SPECS[preset].renderScale;
      renderer.setPixelRatio(Math.max(0.75, Math.min(window.devicePixelRatio || 1, 2) * scale));
    };

    applyPixelRatio(propsRef.current.graphicsQuality);
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl && propsRef.current.graphicsQuality !== 'Low';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.setAttribute('aria-label', '3D Combat Arena Viewport');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090d1a');
    scene.fog = new THREE.FogExp2('#0b1020', 0.022);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.2, 120);
    camera.position.set(0, 6.2, -7.8);
    camera.lookAt(0, 1.2, 2.5);

    // 3-point dungeon arena lighting
    const hemi = new THREE.HemisphereLight('#93c5fd', '#1e1b4b', 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff7ed', 1.85);
    keyLight.position.set(7, 13, 6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 16;
    keyLight.shadow.camera.bottom = -16;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38bdf8', 1.15);
    rimLight.position.set(-8, 6, -9);
    scene.add(rimLight);

    // Arena floor with procedural stone ring markings
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#111827',
      roughness: 0.78,
      metalness: 0.25,
    });
    const floorMesh = new THREE.Mesh(new THREE.CircleGeometry(ARENA_RADIUS + 2.5, 48), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const arenaRingMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.45,
      metalness: 0.55,
    });
    const outerRing = new THREE.Mesh(new THREE.RingGeometry(ARENA_RADIUS - 0.15, ARENA_RADIUS + 0.2, 64), arenaRingMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.015;
    scene.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(4.4, 4.55, 48),
      new THREE.MeshBasicMaterial({ color: '#1e3a8a', transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.015;
    scene.add(innerRing);

    // 4 Dungeon Arena Pillars (obstacle collision & wall-clip test targets)
    const pillarMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.65,
      metalness: 0.35,
    });
    const torchMat = new THREE.MeshStandardMaterial({
      color: '#f97316',
      emissive: '#f97316',
      emissiveIntensity: 1.8,
      roughness: 0.2,
    });
    for (const p of ARENA_PILLARS) {
      const group = new THREE.Group();
      group.position.set(p.x, 0, p.z);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(p.radius * 1.12, p.radius * 1.2, 0.45, 12), pillarMat);
      base.position.y = 0.225;
      base.castShadow = true;
      base.receiveShadow = true;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(p.radius * 0.85, p.radius * 0.92, 4.2, 12), pillarMat);
      shaft.position.y = 2.5;
      shaft.castShadow = true;
      const sconce = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), torchMat);
      sconce.position.y = 3.1;
      group.add(base, shaft, sconce);
      scene.add(group);
    }

    // Player Rig + Block Aura + Target Lock Reticle
    let currentClassId: RpgClassId = propsRef.current.classId;
    let playerRig: CharacterRigHandles = createRpgCharacterRig(getRpgClassSpec(currentClassId), undefined, 0);
    scene.add(playerRig.root);

    const playerBlockShield = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 18, 12, 0, Math.PI, 0.2, 2.2),
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    playerBlockShield.position.y = 1.05;
    playerBlockShield.visible = false;
    scene.add(playerBlockShield);

    const lockReticle = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.92, 32),
      new THREE.MeshBasicMaterial({
        color: '#f59e0b',
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    lockReticle.rotation.x = -Math.PI / 2;
    lockReticle.position.y = 0.04;
    lockReticle.visible = false;
    scene.add(lockReticle);

    // Enemy visual rigs
    const enemyMeshes = new Map<string, ReturnType<typeof buildEnemyCompositeMesh>>();
    for (const enemy of enemiesRef.current) {
      const m = buildEnemyCompositeMesh(enemy.id);
      m.root.position.set(enemy.x, 0, enemy.z);
      scene.add(m.root);
      enemyMeshes.set(enemy.id, m);
    }

    // Object-pooled VFX & Projectiles (Android Optimization)
    const vfxPool = new VfxPoolManager(scene, 10);
    const projectilePool: Array<{
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      active: boolean;
      age: number;
      dirX: number;
      dirZ: number;
      speed: number;
    }> = [];
    const projGeo = new THREE.SphereGeometry(0.14, 10, 8);
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
      const mesh = new THREE.Mesh(projGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      projectilePool.push({ mesh, mat, active: false, age: 0, dirX: 0, dirZ: 1, speed: 18 });
    }

    let lastVfxToken = 0;
    let lastProjToken = 0;
    let shakeTrauma = 0;
    let prevCombatState: CombatState = propsRef.current.combatState;
    let stateElapsed = 0;
    let lastPreset = propsRef.current.graphicsQuality;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const handleResize = () => {
      if (!container || disposed) return;
      width = Math.max(container.clientWidth, 320);
      height = Math.max(container.clientHeight, 240);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const props = propsRef.current;

      if (props.graphicsQuality !== lastPreset) {
        lastPreset = props.graphicsQuality;
        applyPixelRatio(lastPreset);
        renderer.shadowMap.enabled = !isSoftwareGl && lastPreset !== 'Low';
      }

      if (props.classId !== currentClassId) {
        currentClassId = props.classId;
        scene.remove(playerRig.root);
        disposeObject3DTree(playerRig.root);
        playerRig = createRpgCharacterRig(getRpgClassSpec(currentClassId), undefined, 0);
        scene.add(playerRig.root);
      }

      props.onTickFrame(dt);

      // Update player position & rig animation
      const pPos = playerPosRef.current;
      const clamped = clampPositionToArena(pPos.x, pPos.z, ARENA_RADIUS, ARENA_PILLARS);
      pPos.x = clamped.x;
      pPos.z = clamped.z;
      playerRig.root.position.set(pPos.x, 0, pPos.z);
      playerRig.root.rotation.y = pPos.yaw;

      if (props.combatState !== prevCombatState) {
        prevCombatState = props.combatState;
        stateElapsed = 0;
      } else {
        stateElapsed += dt;
      }

      const moving = Math.hypot(moveInputRef.current.x, moveInputRef.current.z) > 0.08;
      const animState = mapCombatStateToRigAnim(props.combatState, moving);
      animateRpgCharacterState(playerRig, animState, now / 1000, stateElapsed, dt, true);

      // I-frame semi-transparent visor pulse / Dodge opacity cue
      playerRig.visorMat.emissiveIntensity = props.isInvulnerable ? 3.2 : 1.25;

      // Block aura follows player facing
      playerBlockShield.visible = props.isBlocking;
      if (props.isBlocking) {
        playerBlockShield.position.set(pPos.x, 1.05, pPos.z);
        playerBlockShield.rotation.y = pPos.yaw;
      }

      // Sync Enemies & telegraph visuals
      let lockedEnemy: CombatTargetCandidate | null = null;
      for (const enemy of enemiesRef.current) {
        let m = enemyMeshes.get(enemy.id);
        if (!m) {
          m = buildEnemyCompositeMesh(enemy.id);
          scene.add(m.root);
          enemyMeshes.set(enemy.id, m);
        }
        m.root.visible = enemy.isAlive && enemy.hp > 0;
        if (!m.root.visible) continue;

        m.root.position.set(enemy.x, 0, enemy.z);
        const dx = pPos.x - enemy.x;
        const dz = pPos.z - enemy.z;
        m.root.rotation.y = Math.atan2(dx, dz);

        const telegraph = enemyTelegraphRef.current[enemy.id] ?? 0;
        m.telegraphRingMat.opacity = telegraph > 0 ? 0.25 + telegraph * 0.55 : 0;
        m.telegraphRing.scale.setScalar(1 + telegraph * 0.35);
        m.blockShield.visible = Boolean(enemy.isBlocking);
        m.bodyPivot.position.y = Math.sin(now * 0.004 + enemy.x) * 0.03;

        if (enemy.id === props.lockedTargetId) {
          lockedEnemy = enemy;
        }
      }

      // Target Lock reticle
      if (lockedEnemy) {
        lockReticle.visible = true;
        lockReticle.position.set(lockedEnemy.x, 0.04, lockedEnemy.z);
        lockReticle.rotation.z = now * 0.0022;
      } else {
        lockReticle.visible = false;
      }

      // Consume incoming VFX event
      if (props.vfxEvent && props.vfxEvent.token !== lastVfxToken) {
        lastVfxToken = props.vfxEvent.token;
        vfxPool.acquireEffect(
          { x: props.vfxEvent.x, y: props.vfxEvent.y, z: props.vfxEvent.z },
          props.vfxEvent.colorHex,
          props.vfxEvent.kind
        );
        if (props.vfxEvent.shakeIntensity > 0) {
          shakeTrauma = Math.min(0.4, Math.max(shakeTrauma, props.vfxEvent.shakeIntensity));
        }
      }
      vfxPool.update(dt);

      // Consume incoming Projectile event
      if (props.projectileEvent && props.projectileEvent.token !== lastProjToken) {
        lastProjToken = props.projectileEvent.token;
        const slot = projectilePool.find((p) => !p.active) ?? projectilePool[0];
        slot.active = true;
        slot.age = 0;
        slot.dirX = props.projectileEvent.dirX;
        slot.dirZ = props.projectileEvent.dirZ;
        slot.speed = props.projectileEvent.speed;
        slot.mat.color.set(props.projectileEvent.colorHex);
        slot.mesh.position.set(
          props.projectileEvent.startX,
          props.projectileEvent.startY,
          props.projectileEvent.startZ
        );
        slot.mesh.visible = true;
      }

      for (const proj of projectilePool) {
        if (!proj.active) continue;
        proj.age += dt;
        proj.mesh.position.x += proj.dirX * proj.speed * dt;
        proj.mesh.position.z += proj.dirZ * proj.speed * dt;
        if (proj.age > 0.55) {
          proj.active = false;
          proj.mesh.visible = false;
        }
      }

      // Smooth third-person camera follow + Target Lock framing + capped shake
      if (lockedEnemy) {
        const midX = (pPos.x + lockedEnemy.x) * 0.5;
        const midZ = (pPos.z + lockedEnemy.z) * 0.5;
        const toTargetX = lockedEnemy.x - pPos.x;
        const toTargetZ = lockedEnemy.z - pPos.z;
        const len = Math.hypot(toTargetX, toTargetZ) || 1;
        _camDesired.set(pPos.x - (toTargetX / len) * 6.5, 4.9, pPos.z - (toTargetZ / len) * 6.5);
        _camTarget.set(midX, 1.25, midZ);
      } else {
        _camDesired.set(pPos.x, 5.4, pPos.z - 7.6);
        _camTarget.set(pPos.x, 1.2, pPos.z + 1.8);
      }

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camDesired.x, 7, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camDesired.y, 7, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camDesired.z, 7, dt);

      if (shakeTrauma > 0.001) {
        const offset = shakeTrauma * 0.35;
        camera.position.x += (Math.random() - 0.5) * offset;
        camera.position.y += (Math.random() - 0.5) * offset;
        shakeTrauma = Math.max(0, shakeTrauma - dt * 2.2);
      }
      camera.lookAt(_camTarget);

      // Project locked target + pooled damage numbers to DOM overlay coordinates
      const projectPoint = (wx: number, wy: number, wz: number): ProjectedOverlayPoint => {
        _projVec.set(wx, wy, wz).project(camera);
        return {
          xPct: (_projVec.x * 0.5 + 0.5) * 100,
          yPct: (-_projVec.y * 0.5 + 0.5) * 100,
          visible: _projVec.z >= -1 && _projVec.z <= 1,
        };
      };

      const lockedScreen = lockedEnemy
        ? projectPoint(lockedEnemy.x, 2.35, lockedEnemy.z)
        : null;

      const projectedPopups = damagePopupsRef.current.map((popup) => {
        const pt = projectPoint(popup.worldX, popup.worldY + popup.age * 1.4, popup.worldZ);
        return { ...popup, ...pt };
      });

      props.onProjectionUpdate({
        lockedTargetScreen: lockedScreen,
        damagePopups: projectedPopups,
      });

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      vfxPool.dispose();
      projGeo.dispose();
      for (const p of projectilePool) p.mat.dispose();
      disposeObject3DTree(playerRig.root);
      for (const m of enemyMeshes.values()) disposeObject3DTree(m.root);
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div className="flex h-full min-h-[420px] items-center justify-center bg-slate-950 p-6 text-center text-slate-300">
        <div>
          <p className="font-display text-base font-semibold text-white">3D Combat Arena</p>
          <p className="mt-1 text-xs text-slate-400">
            WebGL context is unavailable in this browser session. Combat logic and Touch HUD controls remain active.
          </p>
        </div>
      </div>
    );
  }

  return <div ref={hostRef} className="h-full w-full" />;
}
