import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CharacterAnimationState,
  getRpgClassSpec,
  RpgClassId,
} from '../../utils/characterSystemLogic';
import { GraphicsQualityPreset, QUALITY_PRESET_SPECS } from '../../utils/unitySimulatorLogic';
import {
  animateRpgCharacterState,
  CharacterRigHandles,
  createRpgCharacterRig,
  disposeObject3DTree,
} from '../lobby3d/characterBuilder';
import { VfxBurstKind, VfxPoolManager } from './vfxPool';

export interface VfxBurstRequest {
  token: number;
  colorHex: string;
  kind: VfxBurstKind;
}

interface CharacterSystemViewportProps {
  classId: RpgClassId;
  animationState: CharacterAnimationState;
  graphicsQuality: GraphicsQualityPreset;
  vfxRequest: VfxBurstRequest | null;
  zoomDelta: number;
  rotationResetToken: number;
}

export function CharacterSystemViewport({
  classId,
  animationState,
  graphicsQuality,
  vfxRequest,
  zoomDelta,
  rotationResetToken,
}: CharacterSystemViewportProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const propsRef = useRef({
    classId,
    animationState,
    graphicsQuality,
    vfxRequest,
    zoomDelta,
    rotationResetToken,
  });
  propsRef.current = {
    classId,
    animationState,
    graphicsQuality,
    vfxRequest,
    zoomDelta,
    rotationResetToken,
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
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl && propsRef.current.graphicsQuality !== 'Low';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.setAttribute('aria-label', '3D RPG Character Preview Viewport');

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090d1a');
    scene.fog = new THREE.FogExp2('#0c1222', 0.025);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const initialAspect = width / height;
    const initialAspectBoost = initialAspect < 1 ? (1 - initialAspect) * 2.2 : 0;
    const camera = new THREE.PerspectiveCamera(44, initialAspect, 0.15, 100);
    camera.position.set(0.35, 1.62 + initialAspectBoost * 0.14, 4.45 + initialAspectBoost);
    camera.lookAt(0, 1.16, 0);

    // Three-point RPG showcase lighting
    const hemi = new THREE.HemisphereLight('#93c5fd', '#1e293b', 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff7ed', 1.9);
    keyLight.position.set(3.2, 5.2, 3.6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38bdf8', 1.3);
    rimLight.position.set(-3.4, 3.4, -2.6);
    scene.add(rimLight);

    const pedestalLight = new THREE.PointLight('#ef4444', 2.4, 6.5);
    pedestalLight.position.set(0, 0.55, 0);
    scene.add(pedestalLight);

    // Arena Pedestal
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#0d1323',
      roughness: 0.72,
      metalness: 0.35,
    });
    const floorMesh = new THREE.Mesh(new THREE.CircleGeometry(14, 48), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const plinthMat = new THREE.MeshStandardMaterial({
      color: '#172036',
      roughness: 0.45,
      metalness: 0.55,
    });
    const plinthMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.78, 0.24, 36), plinthMat);
    plinthMesh.position.y = 0.12;
    plinthMesh.receiveShadow = true;
    scene.add(plinthMesh);

    const runeRingMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#ef4444',
      emissiveIntensity: 1.3,
      roughness: 0.2,
      metalness: 0.8,
    });
    const runeRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.025, 8, 48), runeRingMat);
    runeRing.rotation.x = Math.PI / 2;
    runeRing.position.y = 0.245;
    scene.add(runeRing);

    const vfxPool = new VfxPoolManager(scene, 8);

    let currentClassId: RpgClassId = propsRef.current.classId;
    let activeRig: CharacterRigHandles | null = null;

    const mountClassRig = (id: RpgClassId): CharacterRigHandles => {
      if (activeRig) {
        scene.remove(activeRig.root);
        disposeObject3DTree(activeRig.root);
        activeRig = null;
      }
      const spec = getRpgClassSpec(id);
      const rig = createRpgCharacterRig(spec, undefined, 0.242);
      rig.root.position.set(0, 0.242, 0);
      scene.add(rig.root);
      activeRig = rig;

      runeRingMat.color.set(spec.accentHex);
      runeRingMat.emissive.set(spec.accentHex);
      pedestalLight.color.set(spec.accentHex);
      rimLight.color.set(spec.accentHex);
      return rig;
    };

    const firstRig = mountClassRig(currentClassId);
    animateRpgCharacterState(firstRig, propsRef.current.animationState, 0, 0, 0.016, true);
    renderer.render(scene, camera);

    // Turntable & camera state
    let isDragging = false;
    let lastPointerX = 0;
    let targetYaw = 0.16;
    let currentYaw = 0.16;
    let dragVelocity = 0;
    let wheelZoomOffset = 0;
    let lastZoomProp = propsRef.current.zoomDelta;
    let lastResetToken = propsRef.current.rotationResetToken;
    let lastVfxToken = propsRef.current.vfxRequest?.token ?? 0;
    let lastAnimState = propsRef.current.animationState;
    let stateElapsed = 0;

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
      const dyaw = dx * 0.01;
      targetYaw += dyaw;
      dragVelocity = dyaw * 14;
    };
    const onPointerUp = (e: PointerEvent) => {
      isDragging = false;
      renderer.domElement.releasePointerCapture?.(e.pointerId);
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      wheelZoomOffset = THREE.MathUtils.clamp(wheelZoomOffset + e.deltaY * 0.0022, -1.2, 1.8);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(Math.round(entry.contentRect.width), 320);
        const h = Math.max(Math.round(entry.contentRect.height), 240);
        if (w === width && h === height) continue;
        width = w;
        height = h;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        const resizeBoost = camera.aspect < 1 ? (1 - camera.aspect) * 2.2 : 0;
        camera.position.z = THREE.MathUtils.clamp(4.45 + wheelZoomOffset + resizeBoost, 2.6, 7.2);
        camera.position.y = 1.62 + wheelZoomOffset * 0.12 + resizeBoost * 0.14;
        camera.lookAt(0, 1.16, 0);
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
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimeMs) / 1000));
      lastTimeMs = now;
      elapsed += dt;

      const p = propsRef.current;

      if (p.classId !== currentClassId) {
        currentClassId = p.classId;
        mountClassRig(currentClassId);
        stateElapsed = 0;
      }

      if (p.animationState !== lastAnimState) {
        lastAnimState = p.animationState;
        stateElapsed = 0;
      } else {
        stateElapsed += dt;
      }

      if (p.vfxRequest && p.vfxRequest.token !== lastVfxToken) {
        lastVfxToken = p.vfxRequest.token;
        vfxPool.acquireEffect({ x: 0, y: 0.25, z: 0 }, p.vfxRequest.colorHex, p.vfxRequest.kind);
      }

      if (p.zoomDelta !== lastZoomProp) {
        wheelZoomOffset = THREE.MathUtils.clamp(p.zoomDelta, -1.2, 1.8);
        lastZoomProp = p.zoomDelta;
      }

      if (p.rotationResetToken !== lastResetToken) {
        targetYaw = 0.16;
        wheelZoomOffset = 0;
        lastResetToken = p.rotationResetToken;
      }

      if (!isDragging && Math.abs(dragVelocity) > 0.002) {
        targetYaw += dragVelocity * dt;
        dragVelocity *= Math.pow(0.06, dt);
      }
      currentYaw = THREE.MathUtils.damp(currentYaw, targetYaw, 9, dt);

      if (activeRig) {
        activeRig.root.rotation.y = currentYaw;
        animateRpgCharacterState(activeRig, p.animationState, elapsed, stateElapsed, dt, true);
      }

      vfxPool.update(dt);

      const aspectBoost = camera.aspect < 1 ? (1 - camera.aspect) * 2.2 : 0;
      const targetDist = THREE.MathUtils.clamp(4.45 + wheelZoomOffset + aspectBoost, 2.6, 7.2);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetDist, 6, dt);
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        1.62 + wheelZoomOffset * 0.12 + aspectBoost * 0.14,
        6,
        dt
      );
      camera.lookAt(0, 1.16, 0);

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

      if (activeRig) {
        scene.remove(activeRig.root);
        disposeObject3DTree(activeRig.root);
      }
      vfxPool.dispose();
      floorMat.dispose();
      floorMesh.geometry.dispose();
      plinthMat.dispose();
      plinthMesh.geometry.dispose();
      runeRingMat.dispose();
      runeRing.geometry.dispose();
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
      data-testid="character-system-viewport"
      data-class={classId}
      data-animation={animationState}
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
