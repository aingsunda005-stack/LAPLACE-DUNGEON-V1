import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  clampCameraPositionAgainstEnvironment,
  LOBBY_CHARACTERS,
  LOBBY_CAMERA_PRESETS,
  LobbyCharacterSpec,
  LobbySection,
} from '../../utils/lobbyLogic';
import { GraphicsQualityPreset, QUALITY_PRESET_SPECS } from '../../utils/unitySimulatorLogic';
import { getRpgClassSpec, isRpgClassId, RpgClassId } from '../../utils/characterSystemLogic';
import {
  animateCharacterRig,
  CharacterRigHandles,
  createProceduralCharacterRig,
  createRpgCharacterRig,
  disposeObject3DTree,
} from './characterBuilder';
import {
  applyLobbyQualityToEnvironment,
  createLobbyEnvironment,
  LobbyEnvironmentHandles,
  stepLobbyEnvironmentTick,
} from './environmentBuilder';

interface LobbyThreeViewportProps {
  activeSection: LobbySection;
  activeCharacterId: LobbyCharacterSpec['id'];
  selectedRpgClassId?: RpgClassId;
  showcaseMode?: 'rpg' | 'operator';
  outfitAccentOverride?: string;
  weaponEquipped: boolean;
  graphicsQuality: GraphicsQualityPreset;
  cameraSensitivity: number;
  occupiedPartySlotCount: number;
  zoomDelta: number;
  rotationResetToken: number;
}

export function LobbyThreeViewport({
  activeSection,
  activeCharacterId,
  selectedRpgClassId = 'warrior',
  showcaseMode = 'rpg',
  outfitAccentOverride,
  weaponEquipped,
  graphicsQuality,
  cameraSensitivity,
  occupiedPartySlotCount,
  zoomDelta,
  rotationResetToken,
}: LobbyThreeViewportProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  // Mirror latest reactive props inside ref so single-init WebGL loop stays alive across UI switches
  const propsRef = useRef({
    activeSection,
    activeCharacterId,
    selectedRpgClassId,
    showcaseMode,
    outfitAccentOverride,
    weaponEquipped,
    graphicsQuality,
    cameraSensitivity,
    occupiedPartySlotCount,
    zoomDelta,
    rotationResetToken,
  });
  propsRef.current = {
    activeSection,
    activeCharacterId,
    selectedRpgClassId,
    showcaseMode,
    outfitAccentOverride,
    weaponEquipped,
    graphicsQuality,
    cameraSensitivity,
    occupiedPartySlotCount,
    zoomDelta,
    rotationResetToken,
  };

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    // Probe renderer capabilities to distinguish SwiftShader/llvmpipe software GL
    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const gl2 = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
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

    let width = Math.max(container.clientWidth, 640);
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

    const applyPixelRatioForQuality = (preset: GraphicsQualityPreset) => {
      if (isSoftwareGl) {
        renderer.setPixelRatio(1);
        return;
      }
      const scale = QUALITY_PRESET_SPECS[preset].renderScale;
      const dprCap = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(Math.max(0.7, dprCap * scale));
    };

    applyPixelRatioForQuality(propsRef.current.graphicsQuality);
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
    renderer.domElement.setAttribute('aria-label', '3D Battle Royale Lobby Showcase');

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#070b16');
    scene.fog = new THREE.FogExp2('#0b1324', 0.0175);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const initialPreset = LOBBY_CAMERA_PRESETS[propsRef.current.activeSection] ?? LOBBY_CAMERA_PRESETS.home;
    const camera = new THREE.PerspectiveCamera(initialPreset.fov, width / height, 0.15, 180);
    const initPitch = THREE.MathUtils.degToRad(initialPreset.pitchDegrees);
    const initYaw = THREE.MathUtils.degToRad(initialPreset.yawOffsetDegrees);
    const initHoriz = Math.cos(initPitch) * initialPreset.distance;
    camera.position.set(
      initialPreset.targetX + Math.sin(initYaw) * initHoriz,
      initialPreset.targetY + Math.sin(initPitch) * initialPreset.distance,
      Math.cos(initYaw) * initHoriz
    );
    camera.lookAt(initialPreset.targetX, initialPreset.targetY, 0);

    const envHandles: LobbyEnvironmentHandles = createLobbyEnvironment(scene, !isSoftwareGl);
    applyLobbyQualityToEnvironment(envHandles, propsRef.current.graphicsQuality, !isSoftwareGl);

    const resolveKey = (p: typeof propsRef.current) =>
      `${p.showcaseMode}:${p.selectedRpgClassId}:${p.activeCharacterId}|${p.outfitAccentOverride ?? ''}`;

    // Character state managed inside Three loop
    let currentCharacterKey = resolveKey(propsRef.current);
    let activeRig: CharacterRigHandles | null = null;
    let introAlpha = 0.85;

    const mountCharacter = (
      mode: 'rpg' | 'operator',
      rpgClassId: RpgClassId,
      charId: LobbyCharacterSpec['id'],
      accentOverride?: string
    ): CharacterRigHandles => {
      if (activeRig) {
        scene.remove(activeRig.root);
        disposeObject3DTree(activeRig.root);
        activeRig = null;
      }

      let nextRig: CharacterRigHandles;
      let glowColor: string;
      if (mode === 'rpg' && isRpgClassId(rpgClassId)) {
        const rpgSpec = getRpgClassSpec(rpgClassId);
        nextRig = createRpgCharacterRig(rpgSpec, accentOverride, 0.242);
        glowColor = accentOverride || rpgSpec.accentHex;
      } else {
        const spec = LOBBY_CHARACTERS.find((c) => c.id === charId) ?? LOBBY_CHARACTERS[0];
        nextRig = createProceduralCharacterRig(spec, accentOverride);
        glowColor = accentOverride || spec.accentColor;
      }

      nextRig.root.position.set(0, 0.242, 0);
      scene.add(nextRig.root);
      activeRig = nextRig;
      introAlpha = 0.65;

      // Sync pedestal accent glow with active character
      envHandles.pedestalRingMat.color.set(glowColor);
      envHandles.pedestalRingMat.emissive.set(glowColor);
      envHandles.pedestalLight.color.set(glowColor);
      return nextRig;
    };

    const initialRig = mountCharacter(
      propsRef.current.showcaseMode,
      propsRef.current.selectedRpgClassId,
      propsRef.current.activeCharacterId,
      propsRef.current.outfitAccentOverride
    );
    initialRig.root.rotation.y = 0.18;
    animateCharacterRig(initialRig, 0, 0.016, propsRef.current.weaponEquipped, 1);
    renderer.render(scene, camera);

    // Pointer interaction for 360 character turntable
    let isDragging = false;
    let lastPointerX = 0;
    let targetCharYaw = 0.12;
    let currentCharYaw = 0.12;
    let dragVelocity = 0;
    let lastZoomDelta = propsRef.current.zoomDelta;
    let lastResetToken = propsRef.current.rotationResetToken;
    let lastQuality = propsRef.current.graphicsQuality;

    // Pre-allocated camera interpolation vectors (zero per-frame allocations)
    const camPos = camera.position.clone();
    const camTarget = new THREE.Vector3(initialPreset.targetX, initialPreset.targetY, 0);
    const desiredCamPos = new THREE.Vector3();
    const desiredCamTarget = new THREE.Vector3();
    let wheelZoomOffset = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastPointerX = e.clientX;
      dragVelocity = 0;
      renderer.domElement.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastPointerX;
      lastPointerX = e.clientX;
      const deltaYaw = dx * 0.0085 * propsRef.current.cameraSensitivity;
      targetCharYaw += deltaYaw;
      dragVelocity = deltaYaw * 16;
    };

    const onPointerUp = (e: PointerEvent) => {
      isDragging = false;
      renderer.domElement.releasePointerCapture?.(e.pointerId);
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      wheelZoomOffset = THREE.MathUtils.clamp(wheelZoomOffset + e.deltaY * 0.0022, -1.15, 1.4);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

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

    // Software WebGL throttle helper using WebGL2 fenceSync + pause after draw
    const rawGl = renderer.getContext();
    const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && rawGl instanceof WebGL2RenderingContext;
    let rafId = 0;
    let throttleTimer = 0;
    let disposed = false;
    let lastTimeMs = performance.now();
    let elapsed = 0;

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
            if (status === gl2.ALREADY_SIGNALED || status === gl2.CONDITION_SATISFIED || status === gl2.WAIT_FAILED) {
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
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimeMs) / 1000));
      lastTimeMs = now;
      elapsed += dt;

      const p = propsRef.current;

      // Sync quality changes live
      if (p.graphicsQuality !== lastQuality) {
        lastQuality = p.graphicsQuality;
        applyPixelRatioForQuality(lastQuality);
        renderer.shadowMap.enabled = !isSoftwareGl && lastQuality !== 'Low';
        applyLobbyQualityToEnvironment(envHandles, lastQuality, !isSoftwareGl);
      }

      // Sync character/outfit changes without reloading scene
      const nextKey = resolveKey(p);
      if (nextKey !== currentCharacterKey) {
        currentCharacterKey = nextKey;
        mountCharacter(p.showcaseMode, p.selectedRpgClassId, p.activeCharacterId, p.outfitAccentOverride);
      }

      // Sync zoom button & reset button signals
      if (p.zoomDelta !== lastZoomDelta) {
        wheelZoomOffset = THREE.MathUtils.clamp(p.zoomDelta, -1.15, 1.4);
        lastZoomDelta = p.zoomDelta;
      }
      if (p.rotationResetToken !== lastResetToken) {
        targetCharYaw = 0.12;
        wheelZoomOffset = 0;
        lastResetToken = p.rotationResetToken;
      }

      // Sync party companion pods visibility
      const partyExtras = Math.max(0, p.occupiedPartySlotCount - 1);
      for (let i = 0; i < envHandles.companionPods.length; i += 1) {
        envHandles.companionPods[i].visible = p.activeSection === 'party' ? i < partyExtras : i < partyExtras;
        if (envHandles.companionPods[i].visible) {
          envHandles.companionPods[i].position.y = Math.sin(elapsed * 1.4 + i) * 0.025;
        }
      }

      // Turntable inertia + subtle idle counter-turn when untouched
      if (!isDragging && Math.abs(dragVelocity) > 0.002) {
        targetCharYaw += dragVelocity * dt;
        dragVelocity *= Math.pow(0.06, dt);
      }
      currentCharYaw = THREE.MathUtils.damp(currentCharYaw, targetCharYaw, 9, dt);

      if (activeRig) {
        introAlpha = THREE.MathUtils.damp(introAlpha, 1, 6.5, dt);
        activeRig.root.rotation.y = currentCharYaw;
        animateCharacterRig(activeRig, elapsed, dt, p.weaponEquipped, introAlpha);
      }

      // Update dynamic skybox, clouds, and pooled particles
      stepLobbyEnvironmentTick(envHandles, dt, elapsed);

      // Update showcase camera smoothly toward preset + anti-clipping clamp
      const preset = LOBBY_CAMERA_PRESETS[p.activeSection] ?? LOBBY_CAMERA_PRESETS.home;
      const dist = THREE.MathUtils.clamp(preset.distance + wheelZoomOffset, 2.0, 6.4);
      const pitchRad = THREE.MathUtils.degToRad(preset.pitchDegrees);
      const yawRad = THREE.MathUtils.degToRad(preset.yawOffsetDegrees);

      // Subtle breathing/cinematic sway on camera
      const cineSwayX = Math.sin(elapsed * 0.45) * 0.045;
      const cineSwayY = Math.cos(elapsed * 0.38) * 0.025;

      desiredCamTarget.set(preset.targetX, preset.targetY, 0);
      const horiz = Math.cos(pitchRad) * dist;
      desiredCamPos.set(
        preset.targetX + Math.sin(yawRad) * horiz + cineSwayX,
        preset.targetY + Math.sin(pitchRad) * dist + cineSwayY,
        Math.cos(yawRad) * horiz
      );

      const clamped = clampCameraPositionAgainstEnvironment(
        { x: desiredCamPos.x, y: desiredCamPos.y, z: desiredCamPos.z },
        { x: desiredCamTarget.x, y: desiredCamTarget.y, z: desiredCamTarget.z },
        8.4,
        0.55
      );
      desiredCamPos.set(clamped.x, clamped.y, clamped.z);

      camPos.x = THREE.MathUtils.damp(camPos.x, desiredCamPos.x, 5.2, dt);
      camPos.y = THREE.MathUtils.damp(camPos.y, desiredCamPos.y, 5.2, dt);
      camPos.z = THREE.MathUtils.damp(camPos.z, desiredCamPos.z, 5.2, dt);

      camTarget.x = THREE.MathUtils.damp(camTarget.x, desiredCamTarget.x, 6.0, dt);
      camTarget.y = THREE.MathUtils.damp(camTarget.y, desiredCamTarget.y, 6.0, dt);
      camTarget.z = THREE.MathUtils.damp(camTarget.z, desiredCamTarget.z, 6.0, dt);

      camera.fov = THREE.MathUtils.damp(camera.fov, preset.fov, 5.5, dt);
      camera.updateProjectionMatrix();
      camera.position.copy(camPos);
      camera.lookAt(camTarget);

      renderer.render(scene, camera);
      afterDraw(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(throttleTimer);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      if (activeRig) {
        scene.remove(activeRig.root);
        disposeObject3DTree(activeRig.root);
      }
      envHandles.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={hostRef}
      data-testid="lobby-3d-viewport"
      data-scene="Lobby3DScene"
      data-section={activeSection}
      data-character={showcaseMode === 'rpg' ? selectedRpgClassId : activeCharacterId}
      data-quality={graphicsQuality}
      className="relative h-full w-full select-none overflow-hidden bg-slate-950"
    >
      {webglUnavailable && (
        <div className="flex h-full w-full items-center justify-center p-6 text-center text-sm text-slate-300">
          WebGL 3D context could not be initialized on this browser. Please enable hardware or WebGL support.
        </div>
      )}
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 p-6 text-center text-sm text-amber-200">
          WebGL rendering context paused; restoring 3D Lobby...
        </div>
      )}
    </div>
  );
}
