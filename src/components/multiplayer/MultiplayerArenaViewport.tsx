import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CharacterAnimationState,
  getRpgClassSpec,
} from '../../utils/characterSystemLogic';
import {
  interpolateEntityPose,
  MultiplayerRpgClassId,
  NetworkLootDropSnapshot,
  NetworkMonsterSnapshot,
  NetworkPlayerState,
} from '../../utils/multiplayerLogic';
import {
  animateRpgCharacterState,
  CharacterRigHandles,
  createRpgCharacterRig,
  disposeObject3DTree,
} from '../lobby3d/characterBuilder';
import { VfxBurstKind, VfxPoolManager } from '../characterSystem/vfxPool';
import { ARENA_PILLARS, ARENA_RADIUS } from '../combatSystem/CombatArenaViewport';

export interface MultiplayerVfxEvent {
  token: number;
  x: number;
  y: number;
  z: number;
  colorHex: string;
  kind: VfxBurstKind;
}

export interface MultiplayerDamagePopup {
  id: number;
  text: string;
  isCritical: boolean;
  isRejected: boolean;
  worldX: number;
  worldY: number;
  worldZ: number;
  age: number;
}

export interface ProjectedHudEntity {
  id: string;
  label: string;
  subLabel: string;
  hp: number;
  maxHp: number;
  kind: 'local_player' | 'remote_player' | 'monster' | 'boss';
  xPct: number;
  yPct: number;
  visible: boolean;
}

export interface MultiplayerViewportProjection {
  entities: ProjectedHudEntity[];
  popups: Array<MultiplayerDamagePopup & { xPct: number; yPct: number; visible: boolean }>;
}

interface MultiplayerArenaViewportProps {
  localPlayerId: string;
  playersRef: React.MutableRefObject<NetworkPlayerState[]>;
  localPoseRef: React.MutableRefObject<{ x: number; z: number; yaw: number; animState: string }>;
  monstersRef: React.MutableRefObject<NetworkMonsterSnapshot[]>;
  lootDropsRef: React.MutableRefObject<NetworkLootDropSnapshot[]>;
  vfxEvent: MultiplayerVfxEvent | null;
  damagePopupsRef: React.MutableRefObject<MultiplayerDamagePopup[]>;
  onProjectionUpdate: (proj: MultiplayerViewportProjection) => void;
}

interface PlayerVisualEntry {
  playerId: string;
  characterId: MultiplayerRpgClassId;
  rig: CharacterRigHandles;
  ring: THREE.Mesh;
  x: number;
  z: number;
  yaw: number;
  lastAnimState: string;
  stateStartSec: number;
}

interface MonsterVisualEntry {
  instanceId: string;
  group: THREE.Group;
  shieldMesh: THREE.Mesh;
  telegraphRing: THREE.Mesh;
  x: number;
  z: number;
  yaw: number;
}

const _projVec = new THREE.Vector3();

function buildCompositeMonsterMesh(mon: NetworkMonsterSnapshot): {
  group: THREE.Group;
  shieldMesh: THREE.Mesh;
  telegraphRing: THREE.Mesh;
} {
  const group = new THREE.Group();
  const isBoss = mon.tier === 'FinalBoss' || mon.tier === 'MiniBoss';
  const scale = mon.tier === 'FinalBoss' ? 1.55 : mon.tier === 'Elite' ? 1.2 : 0.95;

  const primaryColor =
    mon.tier === 'FinalBoss'
      ? 0x4c1d95
      : mon.tier === 'Elite'
        ? 0x1e293b
        : mon.archetypeId === 'arcane_acolyte'
          ? 0x1d4ed8
          : 0x7f1d1d;
  const trimColor = mon.tier === 'FinalBoss' ? 0xf59e0b : mon.tier === 'Elite' ? 0x94a3b8 : 0xe11d48;

  const armorMat = new THREE.MeshStandardMaterial({
    color: primaryColor,
    roughness: 0.42,
    metalness: 0.55,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.25,
    metalness: 0.85,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    emissive: trimColor,
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.2,
  });

  // 1. Grounded contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.85 * scale, 24),
    new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.5, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  // 2. Torso & chestplate
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.82 * scale, 1.05 * scale, 0.52 * scale), armorMat);
  torso.position.y = 1.15 * scale;
  torso.castShadow = true;
  group.add(torso);

  // 3. Lower armored greaves
  const legGeo = new THREE.CylinderGeometry(0.14 * scale, 0.16 * scale, 0.68 * scale, 10);
  const legL = new THREE.Mesh(legGeo, armorMat);
  legL.position.set(-0.22 * scale, 0.34 * scale, 0);
  const legR = new THREE.Mesh(legGeo, armorMat);
  legR.position.set(0.22 * scale, 0.34 * scale, 0);
  group.add(legL, legR);

  // 4. Shoulder pauldrons & helm
  const helm = new THREE.Mesh(new THREE.OctahedronGeometry(0.28 * scale, 1), trimMat);
  helm.position.y = 1.92 * scale;
  group.add(helm);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scale, 0.08 * scale, 0.26 * scale), glowMat);
  visor.position.set(0, 1.92 * scale, 0.18 * scale);
  group.add(visor);

  const pauldronGeo = new THREE.ConeGeometry(0.26 * scale, 0.45 * scale, 6);
  const paulL = new THREE.Mesh(pauldronGeo, trimMat);
  paulL.position.set(-0.56 * scale, 1.58 * scale, 0);
  paulL.rotation.z = 0.45;
  const paulR = new THREE.Mesh(pauldronGeo, trimMat);
  paulR.position.set(0.56 * scale, 1.58 * scale, 0);
  paulR.rotation.z = -0.45;
  group.add(paulL, paulR);

  // 5. Boss crown & weapon blade
  if (isBoss) {
    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.42 * scale, 0.04 * scale, 8, 24), glowMat);
    crownRing.rotation.x = Math.PI / 2;
    crownRing.position.y = 2.35 * scale;
    group.add(crownRing);
  }
  const weapon = new THREE.Mesh(new THREE.BoxGeometry(0.12 * scale, 1.55 * scale, 0.16 * scale), trimMat);
  weapon.position.set(0.62 * scale, 1.15 * scale, 0.32 * scale);
  weapon.rotation.x = 0.55;
  group.add(weapon);

  // 6. Phase invulnerability shield sphere
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.15 * scale, 20, 16),
    new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.25,
      wireframe: true,
      depthWrite: false,
    })
  );
  shieldMesh.position.y = 1.2 * scale;
  shieldMesh.visible = false;
  group.add(shieldMesh);

  // 7. Ground telegraph warning ring
  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(1.6, 2.3, 36),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.05;
  telegraphRing.visible = false;
  group.add(telegraphRing);

  return { group, shieldMesh, telegraphRing };
}

export function MultiplayerArenaViewport({
  localPlayerId,
  playersRef,
  localPoseRef,
  monstersRef,
  lootDropsRef,
  vfxEvent,
  damagePopupsRef,
  onProjectionUpdate,
}: MultiplayerArenaViewportProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);

  const localPlayerIdRef = useRef(localPlayerId);
  localPlayerIdRef.current = localPlayerId;
  const vfxEventRef = useRef(vfxEvent);
  vfxEventRef.current = vfxEvent;
  const onProjectionRef = useRef(onProjectionUpdate);
  onProjectionRef.current = onProjectionUpdate;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const handleLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', handleLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1120);
    scene.fog = new THREE.FogExp2(0x0b1120, 0.022);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 120);
    camera.position.set(0, 11.5, -14.5);
    camera.lookAt(0, 1.2, 2.0);

    // Three-point warm/cool dungeon lighting
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e1b4b, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffedd5, 2.1);
    keyLight.position.set(10, 18, -8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -18;
      keyLight.shadow.camera.right = 18;
      keyLight.shadow.camera.top = 18;
      keyLight.shadow.camera.bottom = -18;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rimLight.position.set(-10, 8, 14);
    scene.add(rimLight);

    // Arena floor & etched co-op sanctum rings
    const floorTex = (() => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#182032';
        ctx.fillRect(0, 0, 256, 256);
        ctx.strokeStyle = '#27344d';
        ctx.lineWidth = 2;
        for (let i = 0; i <= 256; i += 32) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i, 256);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, i);
          ctx.lineTo(256, i);
          ctx.stroke();
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(8, 8);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return tex;
    })();

    const floorMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(ARENA_RADIUS + 0.5, ARENA_RADIUS + 0.8, 0.4, 48),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.85,
        metalness: 0.12,
      })
    );
    floorMesh.position.y = -0.2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const outerRuneRing = new THREE.Mesh(
      new THREE.RingGeometry(ARENA_RADIUS - 0.55, ARENA_RADIUS - 0.3, 64),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    outerRuneRing.rotation.x = -Math.PI / 2;
    outerRuneRing.position.y = 0.02;
    scene.add(outerRuneRing);

    // Arena pillars
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72, metalness: 0.25 });
    const brazierMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xea580c,
      emissiveIntensity: 1.6,
    });
    for (const p of ARENA_PILLARS) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(p.radius * 0.8, p.radius, 3.8, 12), pillarMat);
      col.position.set(p.x, 1.9, p.z);
      col.castShadow = true;
      col.receiveShadow = true;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(p.radius * 1.15, p.radius * 0.9, 0.35, 12), pillarMat);
      cap.position.set(p.x, 3.85, p.z);
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), brazierMat);
      flame.position.set(p.x, 4.35, p.z);
      scene.add(col, cap, flame);
    }

    const vfxPool = new VfxPoolManager(scene);
    const playerVisuals = new Map<string, PlayerVisualEntry>();
    const monsterVisuals = new Map<string, MonsterVisualEntry>();
    const lootVisuals = new Map<string, THREE.Mesh>();

    let lastSeenVfxToken = 0;
    let lastTimeMs = performance.now();
    let frameId = 0;
    let disposed = false;
    let projectionTimer = 0;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function syncAndAnimate(nowMs: number) {
      if (disposed) return;
      const dt = Math.min(0.1, Math.max(0.008, (nowMs - lastTimeMs) / 1000));
      lastTimeMs = nowMs;
      const timeSec = nowMs / 1000;

      // 1. Trigger VFX bursts
      const curVfx = vfxEventRef.current;
      if (curVfx && curVfx.token !== lastSeenVfxToken) {
        lastSeenVfxToken = curVfx.token;
        vfxPool.acquireEffect({ x: curVfx.x, y: curVfx.y, z: curVfx.z }, curVfx.colorHex, curVfx.kind);
      }
      vfxPool.update(dt);

      // 2. Sync Players (local uses immediate responsive pose; remote uses smooth interpolation)
      const activePlayers = playersRef.current;
      const seenPlayerIds = new Set<string>();
      const localId = localPlayerIdRef.current;

      for (const p of activePlayers) {
        seenPlayerIds.add(p.playerId);
        let entry = playerVisuals.get(p.playerId);

        if (!entry || entry.characterId !== p.characterId) {
          if (entry) {
            scene.remove(entry.rig.root);
            scene.remove(entry.ring);
            disposeObject3DTree(entry.rig.root);
            entry.ring.geometry.dispose();
          }
          const spec = getRpgClassSpec(p.characterId);
          const rig = createRpgCharacterRig(spec);
          const isLocal = p.playerId === localId;
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.62, 0.78, 32),
            new THREE.MeshBasicMaterial({
              color: isLocal ? 0x38bdf8 : 0x10b981,
              transparent: true,
              opacity: isLocal ? 0.85 : 0.72,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 0.03;
          scene.add(rig.root);
          scene.add(ring);

          entry = {
            playerId: p.playerId,
            characterId: p.characterId,
            rig,
            ring,
            x: p.x,
            z: p.z,
            yaw: p.yaw,
            lastAnimState: p.animState || 'Idle',
            stateStartSec: timeSec,
          };
          playerVisuals.set(p.playerId, entry);
        }

        if (p.playerId === localId) {
          entry.x = localPoseRef.current.x;
          entry.z = localPoseRef.current.z;
          entry.yaw = localPoseRef.current.yaw;
        } else {
          const lerped = interpolateEntityPose(
            { x: entry.x, z: entry.z, yaw: entry.yaw },
            { x: p.x, z: p.z, yaw: p.yaw },
            dt,
            14
          );
          entry.x = lerped.x;
          entry.z = lerped.z;
          entry.yaw = lerped.yaw;
        }

        entry.rig.root.position.set(entry.x, 0, entry.z);
        entry.rig.root.rotation.y = entry.yaw;
        entry.ring.position.set(entry.x, 0.03, entry.z);

        const animName = ((p.playerId === localId ? localPoseRef.current.animState : p.animState) || 'Idle') as CharacterAnimationState;
        if (entry.lastAnimState !== animName) {
          entry.lastAnimState = animName;
          entry.stateStartSec = timeSec;
        }
        const stateElapsed = Math.max(0, timeSec - entry.stateStartSec);
        animateRpgCharacterState(entry.rig, animName, timeSec, stateElapsed, dt, true);
      }

      for (const [pid, entry] of playerVisuals.entries()) {
        if (!seenPlayerIds.has(pid)) {
          scene.remove(entry.rig.root);
          scene.remove(entry.ring);
          disposeObject3DTree(entry.rig.root);
          entry.ring.geometry.dispose();
          playerVisuals.delete(pid);
        }
      }

      // 3. Sync Authoritative Monsters
      const activeMonsters = monstersRef.current;
      const seenMonIds = new Set<string>();
      for (const mon of activeMonsters) {
        seenMonIds.add(mon.instanceId);
        let mEntry = monsterVisuals.get(mon.instanceId);
        if (!mEntry) {
          const built = buildCompositeMonsterMesh(mon);
          scene.add(built.group);
          mEntry = {
            instanceId: mon.instanceId,
            group: built.group,
            shieldMesh: built.shieldMesh,
            telegraphRing: built.telegraphRing,
            x: mon.x,
            z: mon.z,
            yaw: mon.yaw,
          };
          monsterVisuals.set(mon.instanceId, mEntry);
        }

        const lerped = interpolateEntityPose(
          { x: mEntry.x, z: mEntry.z, yaw: mEntry.yaw },
          { x: mon.x, z: mon.z, yaw: mon.yaw },
          dt,
          12
        );
        mEntry.x = lerped.x;
        mEntry.z = lerped.z;
        mEntry.yaw = lerped.yaw;

        mEntry.group.position.set(mEntry.x, mon.aiState === 'Dead' ? -0.35 : 0, mEntry.z);
        mEntry.group.rotation.set(mon.aiState === 'Dead' ? -Math.PI / 2 : 0, mEntry.yaw, 0);
        mEntry.shieldMesh.visible = mon.isInvulnerable && mon.hp > 0;
        if (mon.telegraphKind && mon.hp > 0) {
          mEntry.telegraphRing.visible = true;
          const s = 0.8 + mon.telegraphProgress01 * (mon.telegraphKind === 'NovaRing' ? 1.7 : 0.7);
          mEntry.telegraphRing.scale.set(s, s, 1);
        } else {
          mEntry.telegraphRing.visible = false;
        }
      }

      for (const [mid, mEntry] of monsterVisuals.entries()) {
        if (!seenMonIds.has(mid)) {
          scene.remove(mEntry.group);
          disposeObject3DTree(mEntry.group);
          monsterVisuals.delete(mid);
        }
      }

      // 4. Sync Loot Drops
      const activeDrops = lootDropsRef.current.filter((d) => !d.claimedByPlayerId);
      const seenDropIds = new Set<string>();
      for (const drop of activeDrops) {
        seenDropIds.add(drop.dropId);
        let mesh = lootVisuals.get(drop.dropId);
        if (!mesh) {
          const color =
            drop.rarity === 'Legendary'
              ? 0xf59e0b
              : drop.rarity === 'Epic'
                ? 0xa855f7
                : drop.rarity === 'Rare'
                  ? 0x3b82f6
                  : 0x10b981;
          mesh = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.32, 0),
            new THREE.MeshStandardMaterial({
              color,
              emissive: color,
              emissiveIntensity: 1.4,
              roughness: 0.2,
              metalness: 0.5,
            })
          );
          scene.add(mesh);
          lootVisuals.set(drop.dropId, mesh);
        }
        mesh.position.set(drop.x, 0.55 + Math.sin(timeSec * 3.2) * 0.14, drop.z);
        mesh.rotation.y = timeSec * 1.8;
      }
      for (const [did, mesh] of lootVisuals.entries()) {
        if (!seenDropIds.has(did)) {
          scene.remove(mesh);
          mesh.geometry.dispose();
          lootVisuals.delete(did);
        }
      }

      // 5. Smooth follow camera centered between local player and arena action
      const targetCamX = localPoseRef.current.x * 0.45;
      const targetCamZ = localPoseRef.current.z * 0.35 - 12.2;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 5, dt);
      camera.lookAt(localPoseRef.current.x * 0.3, 1.1, localPoseRef.current.z * 0.2 + 2.2);

      // 6. Age popups and update 2D HUD projection (~20Hz)
      damagePopupsRef.current = damagePopupsRef.current
        .map((p) => ({ ...p, age: p.age + dt }))
        .filter((p) => p.age < 1.1);

      projectionTimer += dt;
      if (projectionTimer >= 0.05) {
        projectionTimer = 0;
        const entities: ProjectedHudEntity[] = [];

        for (const p of activePlayers) {
          const v = playerVisuals.get(p.playerId);
          const wx = v ? v.x : p.x;
          const wz = v ? v.z : p.z;
          _projVec.set(wx, 2.35, wz).project(camera);
          const vis = _projVec.z >= -1 && _projVec.z <= 1;
          entities.push({
            id: p.playerId,
            label: `${p.nickname}${p.isHost ? ' (Host)' : ''}`,
            subLabel: `${p.characterId.toUpperCase()} · Lv.${p.level} · ${p.connectionState}`,
            hp: p.hp,
            maxHp: p.maxHp,
            kind: p.playerId === localId ? 'local_player' : 'remote_player',
            xPct: ((_projVec.x + 1) / 2) * 100,
            yPct: ((-_projVec.y + 1) / 2) * 100,
            visible: vis,
          });
        }

        for (const mon of activeMonsters) {
          if (mon.hp <= 0) continue;
          const mv = monsterVisuals.get(mon.instanceId);
          _projVec.set(mv ? mv.x : mon.x, mon.tier === 'FinalBoss' ? 3.9 : 2.7, mv ? mv.z : mon.z).project(camera);
          const vis = _projVec.z >= -1 && _projVec.z <= 1;
          entities.push({
            id: mon.instanceId,
            label: mon.name,
            subLabel:
              mon.tier === 'FinalBoss'
                ? `Phase ${mon.bossPhaseIndex}${mon.isEnraged ? ' · ENRAGED' : ''}`
                : `${mon.tier} · ${mon.aiState}`,
            hp: mon.hp,
            maxHp: mon.maxHp,
            kind: mon.tier === 'FinalBoss' || mon.tier === 'MiniBoss' ? 'boss' : 'monster',
            xPct: ((_projVec.x + 1) / 2) * 100,
            yPct: ((-_projVec.y + 1) / 2) * 100,
            visible: vis,
          });
        }

        const popups = damagePopupsRef.current.map((pop) => {
          _projVec.set(pop.worldX, pop.worldY + pop.age * 1.1, pop.worldZ).project(camera);
          return {
            ...pop,
            xPct: ((_projVec.x + 1) / 2) * 100,
            yPct: ((-_projVec.y + 1) / 2) * 100,
            visible: _projVec.z >= -1 && _projVec.z <= 1,
          };
        });

        onProjectionRef.current({ entities, popups });
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(() => syncAndAnimate(performance.now()));
      } else {
        frameId = requestAnimationFrame(syncAndAnimate);
      }
    }

    frameId = requestAnimationFrame(syncAndAnimate);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleRestored);
      for (const entry of playerVisuals.values()) {
        disposeObject3DTree(entry.rig.root);
        entry.ring.geometry.dispose();
      }
      for (const entry of monsterVisuals.values()) {
        disposeObject3DTree(entry.group);
      }
      for (const mesh of lootVisuals.values()) {
        mesh.geometry.dispose();
      }
      vfxPool.dispose();
      floorTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [damagePopupsRef, localPoseRef, lootDropsRef, monstersRef, playersRef]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl bg-slate-950">
      <div ref={mountRef} className="h-full w-full" />
      {contextLost && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950 text-sm font-medium text-slate-200">
          WebGL rendering paused — restoring 3D multiplayer arena...
        </div>
      )}
    </div>
  );
}
