import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CharacterAnimationState,
  getRpgClassSpec,
  RpgClassId,
} from '../../utils/characterSystemLogic';
import { clampPositionToArena, CombatState } from '../../utils/combatSystemLogic';
import {
  DroppedLootItem,
  LootRarity,
  MonsterRuntimeEntity,
} from '../../utils/monsterBossLogic';
import { GraphicsQualityPreset, QUALITY_PRESET_SPECS } from '../../utils/unitySimulatorLogic';
import {
  animateRpgCharacterState,
  CharacterRigHandles,
  createRpgCharacterRig,
  disposeObject3DTree,
} from '../lobby3d/characterBuilder';
import { VfxBurstKind, VfxPoolManager } from '../characterSystem/vfxPool';
import { ARENA_PILLARS, ARENA_RADIUS } from '../combatSystem/CombatArenaViewport';

export interface MonsterDamagePopup {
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

export interface MonsterViewportVfxEvent {
  token: number;
  x: number;
  y: number;
  z: number;
  colorHex: string;
  kind: VfxBurstKind;
  shakeIntensity: number;
}

export interface ProjectedMonsterLabel {
  instanceId: string;
  name: string;
  tier: MonsterRuntimeEntity['tier'];
  level: number;
  hp: number;
  maxHp: number;
  aiState: MonsterRuntimeEntity['aiState'];
  isBlocking: boolean;
  isInvulnerable: boolean;
  xPct: number;
  yPct: number;
  visible: boolean;
}

export interface MonsterViewportProjection {
  monsterLabels: ProjectedMonsterLabel[];
  damagePopups: Array<MonsterDamagePopup & { xPct: number; yPct: number; visible: boolean }>;
}

interface MonsterArenaViewportProps {
  classId: RpgClassId;
  graphicsQuality: GraphicsQualityPreset;
  combatState: CombatState;
  playerPosRef: React.MutableRefObject<{ x: number; z: number; yaw: number }>;
  moveInputRef: React.MutableRefObject<{ x: number; z: number }>;
  monstersRef: React.MutableRefObject<MonsterRuntimeEntity[]>;
  lootDropsRef: React.MutableRefObject<DroppedLootItem[]>;
  bossLocked: boolean;
  isBlocking: boolean;
  isInvulnerable: boolean;
  vfxEvent: MonsterViewportVfxEvent | null;
  damagePopupsRef: React.MutableRefObject<MonsterDamagePopup[]>;
  onProjectionUpdate: (proj: MonsterViewportProjection) => void;
  onTickFrame: (dt: number) => void;
}

const _projVec = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _camTarget = new THREE.Vector3();

const RARITY_COLORS: Record<LootRarity, string> = {
  Common: '#94a3b8',
  Uncommon: '#22c55e',
  Rare: '#38bdf8',
  Epic: '#a855f7',
  Legendary: '#f59e0b',
};

interface MonsterMeshHandles {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  coreMat: THREE.MeshStandardMaterial;
  telegraphMesh: THREE.Mesh;
  telegraphMat: THREE.MeshBasicMaterial;
  blockShield: THREE.Mesh;
  invulnDome: THREE.Mesh;
  eliteHalo: THREE.Mesh | null;
}

function buildMonsterCompositeMesh(monster: MonsterRuntimeEntity): MonsterMeshHandles {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const isFinal = monster.tier === 'FinalBoss';
  const isMini = monster.tier === 'MiniBoss';
  const isElite = monster.tier === 'Elite';
  const isRanged = monster.attackStyle === 'Ranged';
  const scale = isFinal ? 1.48 : isMini ? 1.32 : isElite ? 1.15 : 0.95;

  const armorMat = new THREE.MeshStandardMaterial({
    color: isFinal ? '#1e1b4b' : isMini ? '#292524' : isElite ? '#334155' : isRanged ? '#172554' : '#3f1d2b',
    roughness: 0.48,
    metalness: isElite || isMini || isFinal ? 0.65 : 0.25,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: isFinal ? '#7c3aed' : isMini ? '#ea580c' : isElite ? '#eab308' : '#64748b',
    roughness: 0.28,
    metalness: 0.82,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: monster.accentHex,
    emissive: monster.accentHex,
    emissiveIntensity: isFinal || isMini ? 2.0 : 1.4,
    roughness: 0.2,
    metalness: 0.7,
  });

  // Legs
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24 * scale, 0.78 * scale, 0.24 * scale), armorMat);
  legL.position.set(-0.22 * scale, 0.39 * scale, 0);
  legL.castShadow = true;
  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.24 * scale, 0.78 * scale, 0.24 * scale), armorMat);
  legR.position.set(0.22 * scale, 0.39 * scale, 0);
  legR.castShadow = true;
  bodyPivot.add(legL, legR);

  // Torso
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.76 * scale, 0.86 * scale, 0.44 * scale),
    armorMat
  );
  torso.position.set(0, 1.2 * scale, 0);
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Glowing chest core
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.17 * scale, 0), coreMat);
  core.position.set(0, 1.24 * scale, 0.24 * scale);
  bodyPivot.add(core);

  // Pauldrons
  const pauldronL = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scale, 0.26 * scale, 0.36 * scale), trimMat);
  pauldronL.position.set(-0.52 * scale, 1.54 * scale, 0);
  pauldronL.castShadow = true;
  const pauldronR = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scale, 0.26 * scale, 0.36 * scale), trimMat);
  pauldronR.position.set(0.52 * scale, 1.54 * scale, 0);
  pauldronR.castShadow = true;
  bodyPivot.add(pauldronL, pauldronR);

  // Head & Visor
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.38 * scale, 0.38 * scale, 0.38 * scale), trimMat);
  head.position.set(0, 1.84 * scale, 0);
  head.castShadow = true;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3 * scale, 0.09 * scale, 0.08 * scale), coreMat);
  visor.position.set(0, 1.86 * scale, 0.18 * scale);
  bodyPivot.add(head, visor);

  // Sovereign / Boss horns & Runeblade or Staff
  if (isFinal || isMini) {
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.08 * scale, 0.42 * scale, 6), coreMat);
    hornL.position.set(-0.22 * scale, 2.15 * scale, 0);
    hornL.rotation.z = 0.35;
    const hornR = new THREE.Mesh(new THREE.ConeGeometry(0.08 * scale, 0.42 * scale, 6), coreMat);
    hornR.position.set(0.22 * scale, 2.15 * scale, 0);
    hornR.rotation.z = -0.35;
    bodyPivot.add(hornL, hornR);
  }

  const weapon = isRanged
    ? new THREE.Mesh(new THREE.CylinderGeometry(0.04 * scale, 0.04 * scale, 1.65 * scale, 8), trimMat)
    : new THREE.Mesh(new THREE.BoxGeometry(0.12 * scale, 1.35 * scale, 0.2 * scale), trimMat);
  weapon.position.set(0.6 * scale, 1.18 * scale, 0.32 * scale);
  weapon.rotation.x = 0.4;
  weapon.castShadow = true;
  bodyPivot.add(weapon);

  // Elite Halo indicator
  let eliteHalo: THREE.Mesh | null = null;
  if (isElite) {
    eliteHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.035, 8, 24),
      new THREE.MeshBasicMaterial({ color: '#fbbf24' })
    );
    eliteHalo.rotation.x = Math.PI / 2;
    eliteHalo.position.y = 2.65;
    bodyPivot.add(eliteHalo);
  }

  // Ground Attack Telegraph indicator
  const telegraphMat = new THREE.MeshBasicMaterial({
    color: isFinal ? '#a855f7' : '#ef4444',
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const telegraphMesh = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.0, 40), telegraphMat);
  telegraphMesh.rotation.x = -Math.PI / 2;
  telegraphMesh.position.y = 0.035;
  telegraphMesh.visible = false;
  root.add(telegraphMesh);

  // Defense Block Shield
  const blockShield = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95 * scale, 0.95 * scale, 1.45 * scale, 16, 1, true, -0.75, 1.5),
    new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  blockShield.position.y = 1.05 * scale;
  blockShield.visible = false;
  root.add(blockShield);

  // Boss Phase Transition Invulnerability Dome
  const invulnDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.25 * scale, 18, 12),
    new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.28,
      wireframe: true,
      depthWrite: false,
    })
  );
  invulnDome.position.y = 1.2 * scale;
  invulnDome.visible = false;
  root.add(invulnDome);

  return {
    root,
    bodyPivot,
    coreMat,
    telegraphMesh,
    telegraphMat,
    blockShield,
    invulnDome,
    eliteHalo,
  };
}

function mapStateToRigAnim(state: CombatState, isMoving: boolean): CharacterAnimationState {
  switch (state) {
    case 'Attacking':
      return 'Attack';
    case 'HeavyAttacking':
      return 'HeavyAttack';
    case 'Dodging':
      return 'Sprint';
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

export function MonsterArenaViewport({
  classId,
  graphicsQuality,
  combatState,
  playerPosRef,
  moveInputRef,
  monstersRef,
  lootDropsRef,
  bossLocked,
  isBlocking,
  isInvulnerable,
  vfxEvent,
  damagePopupsRef,
  onProjectionUpdate,
  onTickFrame,
}: MonsterArenaViewportProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const propsRef = useRef({
    classId,
    graphicsQuality,
    combatState,
    bossLocked,
    isBlocking,
    isInvulnerable,
    vfxEvent,
    onProjectionUpdate,
    onTickFrame,
  });
  propsRef.current = {
    classId,
    graphicsQuality,
    combatState,
    bossLocked,
    isBlocking,
    isInvulnerable,
    vfxEvent,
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
    renderer.domElement.setAttribute('aria-label', '3D Monster & Boss AI Arena');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090c18');
    scene.fog = new THREE.FogExp2('#0b1022', 0.021);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.2, 120);
    camera.position.set(0, 6.4, -8.2);
    camera.lookAt(0, 1.2, 3.0);

    const hemi = new THREE.HemisphereLight('#93c5fd', '#1e1b4b', 0.88);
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

    const rimLight = new THREE.DirectionalLight('#a855f7', 1.15);
    rimLight.position.set(-8, 6, -9);
    scene.add(rimLight);

    // Arena Floor & NavMesh stone boundary rings
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#111827',
      roughness: 0.78,
      metalness: 0.24,
    });
    const floorMesh = new THREE.Mesh(new THREE.CircleGeometry(ARENA_RADIUS + 2.8, 48), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(ARENA_RADIUS - 0.16, ARENA_RADIUS + 0.18, 64),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.55 })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.015;
    scene.add(outerRing);

    // Dungeon Boss Gate at north perimeter (visually locks during MiniBoss / FinalBoss encounters)
    const gateGroup = new THREE.Group();
    gateGroup.position.set(0, 0, ARENA_RADIUS - 0.4);
    const gateFrameMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55, metalness: 0.5 });
    const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4.4, 0.7), gateFrameMat);
    leftPost.position.set(-2.4, 2.2, 0);
    const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4.4, 0.7), gateFrameMat);
    rightPost.position.set(2.4, 2.2, 0);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.65, 0.8), gateFrameMat);
    lintel.position.set(0, 4.5, 0);
    const gateBarrierMat = new THREE.MeshBasicMaterial({
      color: '#ef4444',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    });
    const gateBarrier = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.0), gateBarrierMat);
    gateBarrier.position.set(0, 2.0, 0);
    gateGroup.add(leftPost, rightPost, lintel, gateBarrier);
    scene.add(gateGroup);

    // Arena Pillars (NavMesh obstacles)
    const pillarMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65, metalness: 0.35 });
    const torchMat = new THREE.MeshStandardMaterial({
      color: '#f97316',
      emissive: '#f97316',
      emissiveIntensity: 1.75,
      roughness: 0.2,
    });
    for (const p of ARENA_PILLARS) {
      const grp = new THREE.Group();
      grp.position.set(p.x, 0, p.z);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(p.radius * 1.12, p.radius * 1.2, 0.45, 12), pillarMat);
      base.position.y = 0.225;
      base.castShadow = true;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(p.radius * 0.85, p.radius * 0.92, 4.2, 12), pillarMat);
      shaft.position.y = 2.5;
      shaft.castShadow = true;
      const sconce = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), torchMat);
      sconce.position.y = 3.1;
      grp.add(base, shaft, sconce);
      scene.add(grp);
    }

    // Player Rig + Shield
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

    // Monster visual pool keyed by `${instanceId}_${archetypeId}`
    const monsterMeshes = new Map<string, MonsterMeshHandles>();
    const lootMeshes = new Map<string, THREE.Mesh>();
    const sharedLootGeo = new THREE.OctahedronGeometry(0.28, 0);

    const vfxPool = new VfxPoolManager(scene, 12);

    let lastVfxToken = 0;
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

    const onContextLost = (e: Event) => e.preventDefault();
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

      // Gate visibility reflects Boss Lock
      gateBarrier.visible = props.bossLocked;
      if (props.bossLocked) {
        gateBarrierMat.opacity = 0.3 + Math.sin(now * 0.005) * 0.12;
      }

      // Sync Player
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
      animateRpgCharacterState(
        playerRig,
        mapStateToRigAnim(props.combatState, moving),
        now / 1000,
        stateElapsed,
        dt,
        true
      );
      playerRig.visorMat.emissiveIntensity = props.isInvulnerable ? 3.2 : 1.25;

      playerBlockShield.visible = props.isBlocking;
      if (props.isBlocking) {
        playerBlockShield.position.set(pPos.x, 1.05, pPos.z);
        playerBlockShield.rotation.y = pPos.yaw;
      }

      // Sync Monsters (dispose removed ones when encounter preset changes)
      const activeKeys = new Set<string>();
      let focusBossOrMonster: MonsterRuntimeEntity | null = null;

      for (const m of monstersRef.current) {
        const key = `${m.instanceId}_${m.archetypeId}`;
        activeKeys.add(key);

        let handles = monsterMeshes.get(key);
        if (!handles) {
          handles = buildMonsterCompositeMesh(m);
          scene.add(handles.root);
          monsterMeshes.set(key, handles);
        }

        const alive = m.hp > 0 && m.aiState !== 'Dead';
        handles.root.visible = alive;
        if (!alive) continue;

        handles.root.position.set(m.x, 0, m.z);
        handles.root.rotation.y = m.yaw;

        // Animation bobbing / lunge feedback
        if (m.aiState === 'Chasing' || m.aiState === 'Patrol' || m.aiState === 'Returning') {
          handles.bodyPivot.position.y = Math.abs(Math.sin(now * 0.008 + m.x)) * 0.08;
        } else if (m.aiState === 'Stunned') {
          handles.bodyPivot.rotation.z = Math.sin(now * 0.02) * 0.14;
        } else {
          handles.bodyPivot.position.y = Math.sin(now * 0.003 + m.x) * 0.03;
          handles.bodyPivot.rotation.z = 0;
        }

        handles.blockShield.visible = m.isBlocking;
        handles.invulnDome.visible = m.isInvulnerable;
        if (m.isEnraged) {
          handles.coreMat.emissive.set('#ef4444');
          handles.coreMat.emissiveIntensity = 3.2;
        }

        if (m.telegraphRemainingSec > 0 && m.telegraphDurationSec > 0) {
          const prog = 1 - m.telegraphRemainingSec / m.telegraphDurationSec;
          handles.telegraphMesh.visible = true;
          handles.telegraphMesh.scale.setScalar(m.telegraphRadius * (0.4 + prog * 0.6));
          handles.telegraphMat.opacity = 0.3 + prog * 0.55;
        } else {
          handles.telegraphMesh.visible = false;
        }

        if (
          !focusBossOrMonster &&
          (m.tier === 'FinalBoss' || m.tier === 'MiniBoss' || m.tier === 'Elite')
        ) {
          focusBossOrMonster = m;
        }
      }

      for (const [key, handles] of monsterMeshes.entries()) {
        if (!activeKeys.has(key)) {
          scene.remove(handles.root);
          disposeObject3DTree(handles.root);
          monsterMeshes.delete(key);
        }
      }

      // Sync Loot Drops
      const activeDropIds = new Set<string>();
      for (const drop of lootDropsRef.current) {
        if (drop.pickedUp) continue;
        activeDropIds.add(drop.dropId);
        let mesh = lootMeshes.get(drop.dropId);
        if (!mesh) {
          const color = RARITY_COLORS[drop.rarity];
          mesh = new THREE.Mesh(
            sharedLootGeo,
            new THREE.MeshStandardMaterial({
              color,
              emissive: color,
              emissiveIntensity: 1.5,
              roughness: 0.2,
              metalness: 0.8,
            })
          );
          scene.add(mesh);
          lootMeshes.set(drop.dropId, mesh);
        }
        mesh.position.set(drop.x, 0.45 + Math.sin(now * 0.005 + drop.x) * 0.12, drop.z);
        mesh.rotation.y += dt * 2.4;
      }

      for (const [id, mesh] of lootMeshes.entries()) {
        if (!activeDropIds.has(id)) {
          scene.remove(mesh);
          (mesh.material as THREE.Material).dispose();
          lootMeshes.delete(id);
        }
      }

      // Consume VFX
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

      // Camera smooth follow
      if (focusBossOrMonster) {
        const midX = (pPos.x + focusBossOrMonster.x) * 0.5;
        const midZ = (pPos.z + focusBossOrMonster.z) * 0.5;
        _camDesired.set(pPos.x * 0.65, 5.8, pPos.z - 8.4);
        _camTarget.set(midX, 1.4, midZ);
      } else {
        _camDesired.set(pPos.x, 5.8, pPos.z - 8.0);
        _camTarget.set(pPos.x, 1.2, pPos.z + 2.2);
      }

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camDesired.x, 6.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camDesired.y, 6.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camDesired.z, 6.5, dt);

      if (shakeTrauma > 0.001) {
        const off = shakeTrauma * 0.35;
        camera.position.x += (Math.random() - 0.5) * off;
        camera.position.y += (Math.random() - 0.5) * off;
        shakeTrauma = Math.max(0, shakeTrauma - dt * 2.2);
      }
      camera.lookAt(_camTarget);

      // Project floating HP bars & damage numbers
      const labels: ProjectedMonsterLabel[] = [];
      for (const m of monstersRef.current) {
        if (m.hp <= 0 || m.aiState === 'Dead') continue;
        const labelHeight = m.tier === 'FinalBoss' ? 3.5 : m.tier === 'MiniBoss' ? 3.1 : 2.35;
        _projVec.set(m.x, labelHeight, m.z).project(camera);
        labels.push({
          instanceId: m.instanceId,
          name: m.name,
          tier: m.tier,
          level: m.level,
          hp: Math.round(m.hp),
          maxHp: m.maxHp,
          aiState: m.aiState,
          isBlocking: m.isBlocking,
          isInvulnerable: m.isInvulnerable,
          xPct: (_projVec.x * 0.5 + 0.5) * 100,
          yPct: (-_projVec.y * 0.5 + 0.5) * 100,
          visible: _projVec.z >= -1 && _projVec.z <= 1,
        });
      }

      const popups = damagePopupsRef.current.map((popup) => {
        _projVec.set(popup.worldX, popup.worldY + popup.age * 1.4, popup.worldZ).project(camera);
        return {
          ...popup,
          xPct: (_projVec.x * 0.5 + 0.5) * 100,
          yPct: (-_projVec.y * 0.5 + 0.5) * 100,
          visible: _projVec.z >= -1 && _projVec.z <= 1,
        };
      });

      props.onProjectionUpdate({ monsterLabels: labels, damagePopups: popups });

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
      sharedLootGeo.dispose();
      for (const h of monsterMeshes.values()) disposeObject3DTree(h.root);
      for (const m of lootMeshes.values()) (m.material as THREE.Material).dispose();
      disposeObject3DTree(playerRig.root);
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
          <p className="font-display text-base font-semibold text-white">3D Monster & Boss AI Arena</p>
          <p className="mt-1 text-xs text-slate-400">
            WebGL context is unavailable in this browser session. AI simulation and controls remain active.
          </p>
        </div>
      </div>
    );
  }

  return <div ref={hostRef} className="h-full w-full" />;
}
