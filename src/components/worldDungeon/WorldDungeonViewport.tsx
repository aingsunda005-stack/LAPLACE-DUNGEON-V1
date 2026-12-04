import { MutableRefObject, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CharacterAnimationState,
  getRpgClassSpec,
  RpgClassId,
} from '../../utils/characterSystemLogic';
import { GraphicsQualityPreset, QUALITY_PRESET_SPECS } from '../../utils/unitySimulatorLogic';
import {
  activatePuzzlePedestal,
  applyTrapDamageToPlayer,
  attemptOpenOrUnlockDoor,
  claimTreasureChestReward,
  DUNGEON_DEFINITIONS,
  DungeonId,
  DungeonProgressSnapshot,
  evaluateTrapCyclePhase,
  findNearestInteractable,
  findRoomAtPosition,
  getCheckpointCoordinates,
  isPointInRect,
  resolveDungeonMovement,
  revealSecretRoomWall,
  WorldInteractableCandidate,
} from '../../utils/worldDungeonLogic';
import {
  animateRpgCharacterState,
  CharacterRigHandles,
  createRpgCharacterRig,
  disposeObject3DTree,
} from '../lobby3d/characterBuilder';
import { createDungeonMaterialSet, disposeDungeonMaterialSet, DungeonMaterialSet } from './dungeonMaterials';
import {
  buildDungeonWorldScene,
  disposeDungeonWorldScene,
  DungeonWorldSceneHandles,
} from './dungeonMeshBuilders';

export interface WorldDungeonTelemetry {
  x: number;
  z: number;
  yaw: number;
  roomId: string;
  roomName: string;
  lightingPreset: string;
  fogColorHex: string;
  nearest: WorldInteractableCandidate | null;
}

interface WorldDungeonViewportProps {
  dungeonId: DungeonId;
  selectedClassId: RpgClassId;
  graphicsQuality: GraphicsQualityPreset;
  progress: DungeonProgressSnapshot;
  hp: number;
  maxHp: number;
  defense: number;
  isDead: boolean;
  touchMoveRef: MutableRefObject<{ forward: number; strafe: number }>;
  interactNonce: number;
  respawnNonce: number;
  teleportRequest: { token: number; x: number; z: number; yaw?: number } | null;
  onProgressChange: (next: DungeonProgressSnapshot, banner?: string) => void;
  onTelemetryUpdate: (telemetry: WorldDungeonTelemetry) => void;
  onTrapDamage: (trapName: string, mitigatedDamage: number, nextHp: number, isDead: boolean) => void;
  onCheckpointHeal: (checkpointId: string) => void;
}

const SCRATCH_FOG_COLOR = new THREE.Color();
const SCRATCH_TARGET_FOG_COLOR = new THREE.Color();

export function WorldDungeonViewport({
  dungeonId,
  selectedClassId,
  graphicsQuality,
  progress,
  hp,
  maxHp,
  defense,
  isDead,
  touchMoveRef,
  interactNonce,
  respawnNonce,
  teleportRequest,
  onProgressChange,
  onTelemetryUpdate,
  onTrapDamage,
  onCheckpointHeal,
}: WorldDungeonViewportProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const stateRef = useRef({
    dungeonId,
    selectedClassId,
    graphicsQuality,
    progress,
    hp,
    maxHp,
    defense,
    isDead,
    interactNonce,
    respawnNonce,
    teleportRequest,
    onProgressChange,
    onTelemetryUpdate,
    onTrapDamage,
    onCheckpointHeal,
  });
  stateRef.current = {
    dungeonId,
    selectedClassId,
    graphicsQuality,
    progress,
    hp,
    maxHp,
    defense,
    isDead,
    interactNonce,
    respawnNonce,
    teleportRequest,
    onProgressChange,
    onTelemetryUpdate,
    onTrapDamage,
    onCheckpointHeal,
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

    const applyQuality = (preset: GraphicsQualityPreset) => {
      if (isSoftwareGl) {
        renderer.setPixelRatio(1);
        return;
      }
      const scale = QUALITY_PRESET_SPECS[preset].renderScale;
      renderer.setPixelRatio(Math.max(0.75, Math.min(window.devicePixelRatio || 1, 2) * scale));
    };

    applyQuality(stateRef.current.graphicsQuality);
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl && stateRef.current.graphicsQuality !== 'Low';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.setAttribute('aria-label', '3D Fantasy Dungeon Viewport');

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialDef = DUNGEON_DEFINITIONS[stateRef.current.dungeonId];
    scene.background = new THREE.Color(initialDef.themePalette.defaultFogHex);
    const fog = new THREE.FogExp2(
      initialDef.themePalette.defaultFogHex,
      initialDef.themePalette.defaultFogDensity
    );
    scene.fog = fog;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(54, width / height, 0.18, 120);

    // Core dungeon atmospheric lighting
    const hemiLight = new THREE.HemisphereLight('#93c5fd', '#1a1d26', 0.92);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight('#ffe4c4', 1.55);
    dirLight.position.set(12, 24, -10);
    dirLight.castShadow = !isSoftwareGl;
    dirLight.shadow.mapSize.set(1024, 1024);
    scene.add(dirLight);

    const heroCarryLight = new THREE.PointLight('#fb923c', 5.2, 16, 1.5);
    heroCarryLight.position.set(0, 2.35, 0);
    scene.add(heroCarryLight);

    // Pre-allocated atmospheric dust mote particle pool (140 motes)
    const moteCount = 140;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePositions[i * 3] = (Math.random() - 0.5) * 18;
      motePositions[i * 3 + 1] = 0.35 + Math.random() * 3.4;
      motePositions[i * 3 + 2] = (Math.random() - 0.5) * 18;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteMat = new THREE.PointsMaterial({
      color: '#fde68a',
      size: 0.08,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    const motePoints = new THREE.Points(moteGeo, moteMat);
    scene.add(motePoints);

    // Active world & character holders
    let currentDungeonId: DungeonId = stateRef.current.dungeonId;
    let activeMaterials: DungeonMaterialSet | null = null;
    let activeWorld: DungeonWorldSceneHandles | null = null;

    let currentClassId: RpgClassId = stateRef.current.selectedClassId;
    let activeHeroRig: CharacterRigHandles | null = null;

    // Player exploration runtime state
    let playerX = initialDef.spawnPosition.x;
    let playerZ = initialDef.spawnPosition.z;
    let playerYaw = initialDef.spawnPosition.yaw;
    let camYawOffset = 0;
    let currentRoomId = initialDef.rooms[0]?.id ?? 'room_start';
    let lastTrapHitElapsed = -10;
    let hitReactRemaining = 0;

    const mountWorld = (id: DungeonId) => {
      if (activeWorld) {
        scene.remove(activeWorld.root);
        disposeDungeonWorldScene(activeWorld);
        activeWorld = null;
      }
      if (activeMaterials) {
        disposeDungeonMaterialSet(activeMaterials);
        activeMaterials = null;
      }
      const def = DUNGEON_DEFINITIONS[id];
      activeMaterials = createDungeonMaterialSet(def);
      activeWorld = buildDungeonWorldScene(def, activeMaterials, isSoftwareGl);
      scene.add(activeWorld.root);

      moteMat.color.set(def.themePalette.accentHex);
      playerX = def.spawnPosition.x;
      playerZ = def.spawnPosition.z;
      playerYaw = def.spawnPosition.yaw;
      camYawOffset = 0;
      currentRoomId = def.rooms[0]?.id ?? 'room_start';
      fog.color.set(def.themePalette.defaultFogHex);
      fog.density = def.themePalette.defaultFogDensity;
      (scene.background as THREE.Color).set(def.themePalette.defaultFogHex);
    };

    const mountHero = (classId: RpgClassId) => {
      if (activeHeroRig) {
        scene.remove(activeHeroRig.root);
        disposeObject3DTree(activeHeroRig.root);
        activeHeroRig = null;
      }
      const spec = getRpgClassSpec(classId);
      const rig = createRpgCharacterRig(spec, undefined, 0);
      rig.root.position.set(playerX, 0, playerZ);
      rig.root.rotation.y = playerYaw;
      scene.add(rig.root);
      activeHeroRig = rig;
      heroCarryLight.color.set(spec.accentHex);
    };

    mountWorld(currentDungeonId);
    mountHero(currentClassId);

    const updateCameraImmediate = (dt: number, instant = false) => {
      const def = DUNGEON_DEFINITIONS[currentDungeonId];
      const targetYaw = playerYaw + camYawOffset;
      const maxCamDist = camera.aspect < 1 ? 5.6 : 4.7;
      let chosenDist = maxCamDist;

      // Wall-pull-in raycast along walkable room/corridor bounds so masonry walls never occlude Hero
      const dirX = -Math.sin(targetYaw);
      const dirZ = -Math.cos(targetYaw);
      for (let d = 1.6; d <= maxCamDist; d += 0.35) {
        const sx = playerX + dirX * d;
        const sz = playerZ + dirZ * d;
        let insideFloor = false;
        for (const r of def.rooms) {
          if (isPointInRect(sx, sz, r.bounds, 0.28)) {
            insideFloor = true;
            break;
          }
        }
        if (!insideFloor) {
          for (const c of def.corridors) {
            if (isPointInRect(sx, sz, c.bounds, 0.28)) {
              insideFloor = true;
              break;
            }
          }
        }
        if (!insideFloor) {
          chosenDist = Math.max(1.85, d - 0.35);
          break;
        }
      }

      const idealCamX = playerX + dirX * chosenDist;
      const idealCamZ = playerZ + dirZ * chosenDist;
      const idealCamY = 2.45 + (chosenDist / maxCamDist) * 0.45;

      if (instant) {
        camera.position.set(idealCamX, idealCamY, idealCamZ);
      } else {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, idealCamX, 8, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, idealCamY, 8, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, idealCamZ, 8, dt);
      }

      const lookX = playerX + Math.sin(targetYaw) * 2.2;
      const lookZ = playerZ + Math.cos(targetYaw) * 2.2;
      camera.lookAt(lookX, 1.35, lookZ);
    };

    updateCameraImmediate(0.016, true);
    if (activeHeroRig) {
      animateRpgCharacterState(activeHeroRig, 'Idle', 0, 0, 0.016, true);
    }
    renderer.render(scene, camera);

    // Input listeners (Keyboard + Canvas Orbit Glance)
    const keysDown = new Set<string>();
    let interactRequestedFromKey = false;

    const triggerInteraction = () => {
      const s = stateRef.current;
      if (s.isDead) return;
      const def = DUNGEON_DEFINITIONS[currentDungeonId];
      const cand = findNearestInteractable(def, s.progress, playerX, playerZ, 3.35);
      if (!cand) return;

      if (cand.kind === 'door') {
        const doorSpec = def.doors.find((d) => d.id === cand.id);
        if (!doorSpec) return;
        const res = attemptOpenOrUnlockDoor(doorSpec, s.progress);
        s.onProgressChange(res.nextProgress, res.banner);
      } else if (cand.kind === 'chest') {
        const chestSpec = def.chests.find((c) => c.id === cand.id);
        if (!chestSpec) return;
        const res = claimTreasureChestReward(chestSpec, s.progress);
        s.onProgressChange(res.nextProgress, res.banner);
      } else if (cand.kind === 'secret_wall') {
        const wallSpec = def.secretWalls.find((w) => w.id === cand.id);
        if (!wallSpec) return;
        const res = revealSecretRoomWall(wallSpec, s.progress);
        s.onProgressChange(res.nextProgress, res.banner);
      } else if (cand.kind === 'puzzle_pedestal') {
        const res = activatePuzzlePedestal(def, cand.id, s.progress);
        s.onProgressChange(res.nextProgress, res.banner);
      } else if (cand.kind === 'checkpoint') {
        const next: DungeonProgressSnapshot = {
          ...s.progress,
          lastCheckpointId: cand.id,
          updatedAtIso: new Date().toISOString(),
        };
        s.onProgressChange(next, 'Sanctuary Checkpoint attuned! Hero HP and Mana restored.');
        s.onCheckpointHeal(cand.id);
      } else if (cand.kind === 'exit_portal') {
        const next: DungeonProgressSnapshot = {
          ...s.progress,
          completed: true,
          updatedAtIso: new Date().toISOString(),
        };
        s.onProgressChange(
          next,
          `${def.name} Cleared! Progress synced ready for account save.`
        );
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', 'shift'].includes(k)) {
        keysDown.add(k);
        if (k.startsWith('arrow')) e.preventDefault();
      } else if (k === 'e' && !e.repeat) {
        interactRequestedFromKey = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysDown.delete(e.key.toLowerCase());
    };

    let dragging = false;
    let lastX = 0;
    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      renderer.domElement.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      camYawOffset = THREE.MathUtils.clamp(camYawOffset - dx * 0.008, -1.25, 1.25);
    };
    const onPointerUp = (e: PointerEvent) => {
      dragging = false;
      renderer.domElement.releasePointerCapture?.(e.pointerId);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(Math.round(entry.contentRect.width), 320);
        const h = Math.max(Math.round(entry.contentRect.height), 240);
        if (w === width && h === height) continue;
        width = w;
        height = h;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
        renderer.render(scene, camera);
      }
    });
    resizeObserver.observe(container);

    const rawGl = renderer.getContext();
    const isWebGL2 =
      typeof WebGL2RenderingContext !== 'undefined' && rawGl instanceof WebGL2RenderingContext;
    let rafId = 0;
    let throttleTimer = 0;
    let disposed = false;
    let lastTimeMs = performance.now();
    let elapsed = 0;
    let lastInteractNonce = stateRef.current.interactNonce;
    let lastRespawnNonce = stateRef.current.respawnNonce;
    let lastTeleportToken = stateRef.current.teleportRequest?.token ?? 0;
    let currentQuality: GraphicsQualityPreset = stateRef.current.graphicsQuality;
    let lastTelemetrySentMs = 0;
    let lastAnimState: CharacterAnimationState = 'Idle';
    let stateElapsed = 0;

    const afterDraw = (next: () => void) => {
      if (!isSoftwareGl) {
        rafId = window.requestAnimationFrame(next);
        return;
      }
      if (isWebGL2) {
        const gl2 = rawGl as WebGL2RenderingContext;
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          const poll = () => {
            if (disposed) {
              gl2.deleteSync(sync);
              return;
            }
            const status = gl2.clientWaitSync(sync, 0, 0);
            if (
              status === gl2.ALREADY_SIGNALED ||
              status === gl2.CONDITION_SATISFIED ||
              status === gl2.WAIT_FAILED
            ) {
              gl2.deleteSync(sync);
              throttleTimer = window.setTimeout(() => {
                if (!disposed) rafId = window.requestAnimationFrame(next);
              }, 80);
            } else {
              rafId = window.requestAnimationFrame(poll);
            }
          };
          rafId = window.requestAnimationFrame(poll);
          return;
        }
      }
      throttleTimer = window.setTimeout(() => {
        if (!disposed) rafId = window.requestAnimationFrame(next);
      }, 80);
    };

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(0.1, Math.max(0.001, (now - lastTimeMs) / 1000));
      lastTimeMs = now;
      elapsed += dt;

      const s = stateRef.current;

      if (s.graphicsQuality !== currentQuality) {
        currentQuality = s.graphicsQuality;
        applyQuality(currentQuality);
        renderer.shadowMap.enabled = !isSoftwareGl && currentQuality !== 'Low';
        renderer.setSize(width, height, false);
      }

      if (s.dungeonId !== currentDungeonId) {
        currentDungeonId = s.dungeonId;
        mountWorld(currentDungeonId);
        heroCarryLight.position.set(playerX, 2.35, playerZ);
        updateCameraImmediate(0.016, true);
        lastTelemetrySentMs = 0;
      }

      if (s.selectedClassId !== currentClassId) {
        currentClassId = s.selectedClassId;
        mountHero(currentClassId);
      }

      const def = DUNGEON_DEFINITIONS[currentDungeonId];

      // Handle Teleport / Quick-Room jump requests from inspector
      if (s.teleportRequest && s.teleportRequest.token !== lastTeleportToken) {
        lastTeleportToken = s.teleportRequest.token;
        playerX = s.teleportRequest.x;
        playerZ = s.teleportRequest.z;
        if (typeof s.teleportRequest.yaw === 'number') {
          playerYaw = s.teleportRequest.yaw;
        }
        camYawOffset = 0;
        updateCameraImmediate(dt, true);
        lastTelemetrySentMs = 0;
      }

      // Handle Checkpoint Respawn
      if (s.respawnNonce !== lastRespawnNonce) {
        lastRespawnNonce = s.respawnNonce;
        const cp = getCheckpointCoordinates(def, s.progress.lastCheckpointId);
        playerX = cp.x;
        playerZ = cp.z;
        playerYaw = 0;
        camYawOffset = 0;
        hitReactRemaining = 0;
        updateCameraImmediate(dt, true);
        lastTelemetrySentMs = 0;
      }

      // Interact key or HUD button
      if (interactRequestedFromKey || s.interactNonce !== lastInteractNonce) {
        interactRequestedFromKey = false;
        lastInteractNonce = s.interactNonce;
        triggerInteraction();
        lastTelemetrySentMs = 0;
      }

      // Movement & Turn input (WASD/Arrows + Android Virtual D-Pad ref)
      let moveFwd = (keysDown.has('w') || keysDown.has('arrowup') ? 1 : 0) -
        (keysDown.has('s') || keysDown.has('arrowdown') ? 1 : 0);
      let turnInput = (keysDown.has('a') || keysDown.has('arrowleft') ? 1 : 0) -
        (keysDown.has('d') || keysDown.has('arrowright') ? 1 : 0);

      moveFwd = THREE.MathUtils.clamp(moveFwd + touchMoveRef.current.forward, -1, 1);
      turnInput = THREE.MathUtils.clamp(turnInput + touchMoveRef.current.strafe, -1, 1);

      const isMoving = !s.isDead && Math.abs(moveFwd) > 0.05;
      const isSprinting = isMoving && keysDown.has('shift');

      if (!s.isDead) {
        if (Math.abs(turnInput) > 0.05) {
          playerYaw += turnInput * 2.15 * dt;
        }
        if (isMoving) {
          camYawOffset = THREE.MathUtils.damp(camYawOffset, 0, 3.2, dt);
          const speed = (isSprinting ? 7.4 : 5.1) * moveFwd;
          const targetX = playerX + Math.sin(playerYaw) * speed * dt;
          const targetZ = playerZ + Math.cos(playerYaw) * speed * dt;
          const resolved = resolveDungeonMovement(def, s.progress, playerX, playerZ, targetX, targetZ);
          playerX = resolved.x;
          playerZ = resolved.z;
        }
      }

      // Room discovery & dynamic Fog/Lighting transitions
      const activeRoom = findRoomAtPosition(def, playerX, playerZ);
      if (activeRoom && activeRoom.id !== currentRoomId) {
        currentRoomId = activeRoom.id;
        if (!s.progress.discoveredRoomIds.includes(activeRoom.id)) {
          const nextProg: DungeonProgressSnapshot = {
            ...s.progress,
            currentRoomId: activeRoom.id,
            discoveredRoomIds: [...s.progress.discoveredRoomIds, activeRoom.id],
            updatedAtIso: new Date().toISOString(),
          };
          s.onProgressChange(nextProg, `Entered ${activeRoom.name}`);
        } else if (s.progress.currentRoomId !== activeRoom.id) {
          s.onProgressChange({ ...s.progress, currentRoomId: activeRoom.id });
        }
        lastTelemetrySentMs = 0;
      }

      const targetFogHex = activeRoom ? activeRoom.fogColorHex : def.themePalette.defaultFogHex;
      const targetFogDensity = activeRoom ? activeRoom.fogDensity : def.themePalette.defaultFogDensity;
      SCRATCH_TARGET_FOG_COLOR.set(targetFogHex);
      SCRATCH_FOG_COLOR.copy(fog.color).lerp(SCRATCH_TARGET_FOG_COLOR, Math.min(1, dt * 3.5));
      fog.color.copy(SCRATCH_FOG_COLOR);
      (scene.background as THREE.Color).copy(SCRATCH_FOG_COLOR);
      fog.density = THREE.MathUtils.lerp(fog.density, targetFogDensity, Math.min(1, dt * 3.0));

      // Animate Hero rig & carry light
      heroCarryLight.position.set(playerX, 2.35, playerZ);
      if (hitReactRemaining > 0) {
        hitReactRemaining = Math.max(0, hitReactRemaining - dt);
      }

      const targetAnim: CharacterAnimationState = s.isDead
        ? 'Death'
        : hitReactRemaining > 0
        ? 'HitReaction'
        : isSprinting
        ? 'Run'
        : isMoving
        ? 'Walk'
        : 'Idle';

      if (targetAnim !== lastAnimState) {
        lastAnimState = targetAnim;
        stateElapsed = 0;
      } else {
        stateElapsed += dt;
      }

      if (activeHeroRig) {
        activeHeroRig.root.position.set(playerX, 0, playerZ);
        activeHeroRig.root.rotation.y = playerYaw;
        animateRpgCharacterState(activeHeroRig, targetAnim, elapsed, stateElapsed, dt, true);
      }

      // Animate Dungeon entities: Doors, Chests, Secret Walls, Traps, Props, Particles
      if (activeWorld) {
        activeWorld.doors.forEach((doorHandle, doorId) => {
          const isOpen = s.progress.openDoorIds.includes(doorId);
          const isUnlocked =
            !doorHandle.spec.startsLocked || s.progress.unlockedDoorIds.includes(doorId);
          doorHandle.openProgress = THREE.MathUtils.damp(
            doorHandle.openProgress,
            isOpen ? 1 : 0,
            7.5,
            dt
          );
          if (
            doorHandle.spec.doorType === 'StoneDoor' ||
            doorHandle.spec.doorType === 'AncientDoor' ||
            doorHandle.spec.doorType === 'LockedDoor'
          ) {
            doorHandle.leafPivot.position.y = doorHandle.openProgress * 2.85;
          } else {
            doorHandle.leafPivot.rotation.y = -Math.PI * 0.48 * doorHandle.openProgress;
          }

          doorHandle.lockBadgeMat.color.set(isUnlocked ? '#22d3ee' : '#f59e0b');
          doorHandle.lockBadgeMat.emissive.set(isUnlocked ? '#0891b2' : '#ea580c');
        });

        activeWorld.chests.forEach((chestHandle, chestId) => {
          const isOpened = s.progress.openedChestIds.includes(chestId);
          chestHandle.openProgress = THREE.MathUtils.damp(
            chestHandle.openProgress,
            isOpened ? 1 : 0,
            6.5,
            dt
          );
          chestHandle.lidPivot.rotation.x = -Math.PI * 0.56 * chestHandle.openProgress;
          chestHandle.auraMesh.visible = !isOpened;
          if (!isOpened) {
            chestHandle.auraMesh.rotation.z = elapsed * 0.8;
          }
        });

        activeWorld.secretWalls.forEach((wallHandle) => {
          const revealed = s.progress.discoveredSecretRoomIds.includes(wallHandle.spec.secretRoomId);
          wallHandle.slideProgress = THREE.MathUtils.damp(
            wallHandle.slideProgress,
            revealed ? 1 : 0,
            4.5,
            dt
          );
          wallHandle.slabGroup.position.x = -wallHandle.spec.width * 0.92 * wallHandle.slideProgress;
          wallHandle.runeMat.emissiveIntensity = 0.85 + Math.sin(elapsed * 2.8) * 0.35;
        });

        // Traps & Damage detection
        for (const trapHandle of activeWorld.traps) {
          const phase = evaluateTrapCyclePhase(trapHandle.spec, elapsed);
          const tType = trapHandle.spec.trapType;

          if (phase === 'Telegraphing') {
            trapHandle.telegraphMat.color.set('#fbbf24');
            trapHandle.telegraphMat.emissive.set('#f59e0b');
            trapHandle.telegraphMat.emissiveIntensity = 1.4;
          } else if (phase === 'Active') {
            trapHandle.telegraphMat.color.set('#ef4444');
            trapHandle.telegraphMat.emissive.set('#dc2626');
            trapHandle.telegraphMat.emissiveIntensity = 1.85;
          } else {
            trapHandle.telegraphMat.color.set('#475569');
            trapHandle.telegraphMat.emissive.set('#1e293b');
            trapHandle.telegraphMat.emissiveIntensity = 0.3;
          }

          if (tType === 'SpikeTrap') {
            const targetY = phase === 'Active' ? 0.14 : phase === 'Telegraphing' ? -0.52 : -0.78;
            trapHandle.movingPart.position.y = THREE.MathUtils.lerp(
              trapHandle.movingPart.position.y,
              targetY,
              Math.min(1, dt * 14)
            );
          } else if (tType === 'PressurePlate') {
            trapHandle.movingPart.position.y = phase === 'Active' ? -0.05 : 0.02;
          } else if (tType === 'FallingRock') {
            const targetY = phase === 'Active' ? 0.55 : phase === 'Telegraphing' ? 2.85 : 3.4;
            trapHandle.movingPart.position.y = THREE.MathUtils.lerp(
              trapHandle.movingPart.position.y,
              targetY,
              Math.min(1, dt * (phase === 'Active' ? 18 : 4))
            );
          } else if (tType === 'DartTrap') {
            trapHandle.movingPart.visible = phase === 'Active';
            if (phase === 'Active') {
              trapHandle.movingPart.position.x = ((elapsed * 7.5) % 2.8);
            } else {
              trapHandle.movingPart.position.x = 0;
            }
          } else if (tType === 'FireTrap') {
            const sScale = phase === 'Active' ? 1.45 + Math.sin(elapsed * 18) * 0.18 : phase === 'Telegraphing' ? 0.55 : 0.12;
            trapHandle.movingPart.scale.set(1, sScale, 1);
          } else if (tType === 'PoisonGasTrap') {
            const gScale = phase === 'Active' ? 1.35 : 0.35;
            trapHandle.movingPart.scale.setScalar(gScale);
            trapHandle.movingPart.rotation.y = elapsed * 1.4;
          } else if (tType === 'MovingPlatform') {
            const wave = Math.sin(elapsed * 1.15);
            trapHandle.movingPart.position.x = wave * (trapHandle.spec.offsetX ?? 3.0);
            trapHandle.movingPart.position.z = wave * (trapHandle.spec.offsetZ ?? 0);
          }

          if (
            !s.isDead &&
            trapHandle.spec.rawDamage > 0 &&
            phase === 'Active' &&
            elapsed - lastTrapHitElapsed >= 1.15
          ) {
            const dist = Math.hypot(
              playerX - trapHandle.spec.position.x,
              playerZ - trapHandle.spec.position.z
            );
            if (dist <= trapHandle.spec.radius) {
              lastTrapHitElapsed = elapsed;
              hitReactRemaining = 0.45;
              const dmgRes = applyTrapDamageToPlayer(
                trapHandle.spec,
                s.hp,
                s.maxHp,
                s.defense
              );
              s.onTrapDamage(
                trapHandle.spec.name,
                dmgRes.mitigatedDamage,
                dmgRes.currentHp,
                dmgRes.isDead
              );
            }
          }
        }

        // Animated Flames, Crystals, Puzzle Pedestals, Checkpoints & Exit Portals
        for (let i = 0; i < activeWorld.flames.length; i++) {
          const f = activeWorld.flames[i];
          const flick = 0.92 + Math.sin(elapsed * 11 + i * 1.9) * 0.16;
          f.scale.set(1, flick, 1);
        }

        for (let i = 0; i < activeWorld.crystals.length; i++) {
          activeWorld.crystals[i].rotation.y = elapsed * 0.45 + i;
        }

        activeWorld.checkpointShrines.forEach((shrine) => {
          shrine.crystal.rotation.y = elapsed * 1.3;
          shrine.crystal.position.y = 1.48 + Math.sin(elapsed * 2.4) * 0.12;
        });

        activeWorld.puzzlePedestals.forEach((ped, pid) => {
          const attuned = s.progress.activatedPuzzleIds.includes(pid);
          ped.ring.rotation.y = elapsed * (attuned ? 2.2 : 0.8);
          ped.ring.rotation.x = Math.sin(elapsed * 0.9) * 0.4;
          ped.orbMat.color.set(attuned ? '#22d3ee' : '#f59e0b');
          ped.orbMat.emissive.set(attuned ? '#0891b2' : '#ea580c');
        });

        for (const portal of activeWorld.exitPortals) {
          portal.outerRing.rotation.z = elapsed * 0.7;
          portal.innerRing.rotation.z = -elapsed * 1.3;
        }
      }

      // Gently drift dust motes centered around player
      motePoints.position.set(playerX, 0, playerZ);
      motePoints.rotation.y = elapsed * 0.04;

      updateCameraImmediate(dt, false);

      // Throttled HUD telemetry sync (~9Hz)
      if (now - lastTelemetrySentMs >= 110) {
        lastTelemetrySentMs = now;
        const nearest = findNearestInteractable(def, s.progress, playerX, playerZ, 3.35);
        const roomMeta =
          activeRoom ?? def.rooms.find((r) => r.id === currentRoomId) ?? def.rooms[0];
        s.onTelemetryUpdate({
          x: playerX,
          z: playerZ,
          yaw: playerYaw,
          roomId: roomMeta.id,
          roomName: roomMeta.name,
          lightingPreset: roomMeta.lightingPreset,
          fogColorHex: roomMeta.fogColorHex,
          nearest,
        });
      }

      renderer.render(scene, camera);
      afterDraw(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(throttleTimer);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);

      if (activeHeroRig) {
        scene.remove(activeHeroRig.root);
        disposeObject3DTree(activeHeroRig.root);
      }
      if (activeWorld) {
        scene.remove(activeWorld.root);
        disposeDungeonWorldScene(activeWorld);
      }
      if (activeMaterials) {
        disposeDungeonMaterialSet(activeMaterials);
      }

      moteGeo.dispose();
      moteMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [touchMoveRef]);

  return (
    <div
      ref={hostRef}
      data-testid="world-dungeon-viewport"
      data-dungeon={dungeonId}
      data-class={selectedClassId}
      className="relative h-full w-full select-none overflow-hidden bg-slate-950"
    >
      {webglUnavailable && (
        <div className="flex h-full w-full items-center justify-center p-6 text-center text-sm text-slate-300">
          WebGL 3D context is unavailable on this browser.
        </div>
      )}
    </div>
  );
}
