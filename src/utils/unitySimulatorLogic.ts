export type GraphicsQualityPreset = 'Low' | 'Medium' | 'High';

export type UnitySceneId = 'BootScene' | 'LoadingScene' | 'MainMenuScene';

export type LoadingFadePhase = 'idle' | 'fading_in' | 'loading' | 'fading_out' | 'complete';

export interface QualityPresetSpec {
  id: GraphicsQualityPreset;
  qualityIndex: number;
  label: string;
  renderScale: number;
  shadowDistance: number;
  antiAliasingLabel: string;
  msaaSampleCount: 1 | 2 | 4;
  textureQualityLabel: string;
  globalTextureMipmapLimit: 0 | 1 | 2;
  effectsLabel: string;
  softShadows: boolean;
  postProcessing: boolean;
  targetFps: number;
  estimatedFrameTimeMs: number;
  urpAssetName: string;
}

export const PLAYER_PREFS_QUALITY_KEY = 'Laplace_Android_GraphicsQuality';

export const QUALITY_PRESET_SPECS: Record<GraphicsQualityPreset, QualityPresetSpec> = {
  Low: {
    id: 'Low',
    qualityIndex: 0,
    label: 'Low',
    renderScale: 0.7,
    shadowDistance: 20,
    antiAliasingLabel: 'OFF',
    msaaSampleCount: 1,
    textureQualityLabel: 'Low (Quarter Res)',
    globalTextureMipmapLimit: 2,
    effectsLabel: 'Minimal',
    softShadows: false,
    postProcessing: false,
    targetFps: 60,
    estimatedFrameTimeMs: 9.4,
    urpAssetName: 'URP_Android_Low.asset',
  },
  Medium: {
    id: 'Medium',
    qualityIndex: 1,
    label: 'Medium',
    renderScale: 0.85,
    shadowDistance: 45,
    antiAliasingLabel: '2x MSAA',
    msaaSampleCount: 2,
    textureQualityLabel: 'Medium (Half Res)',
    globalTextureMipmapLimit: 1,
    effectsLabel: 'Moderate',
    softShadows: true,
    postProcessing: false,
    targetFps: 60,
    estimatedFrameTimeMs: 12.8,
    urpAssetName: 'URP_Android_Medium.asset',
  },
  High: {
    id: 'High',
    qualityIndex: 2,
    label: 'High',
    renderScale: 1.0,
    shadowDistance: 80,
    antiAliasingLabel: '4x MSAA',
    msaaSampleCount: 4,
    textureQualityLabel: 'High (Full Res)',
    globalTextureMipmapLimit: 0,
    effectsLabel: 'High',
    softShadows: true,
    postProcessing: true,
    targetFps: 60,
    estimatedFrameTimeMs: 16.2,
    urpAssetName: 'URP_Android_High.asset',
  },
};

export interface AndroidPlayerConfig {
  companyName: string;
  productName: string;
  packageName: string;
  version: string;
  orientation: string;
  autoRotation: string;
  portraitOrientation: string;
  minApiLevel: string;
  targetApiLevel: string;
  scriptingBackend: string;
  targetArchitectures: string;
  graphicsApis: string[];
  renderPipeline: string;
  inputSystem: string;
}

export const ANDROID_PLAYER_CONFIG: AndroidPlayerConfig = {
  companyName: 'Laplace Studio',
  productName: 'Laplace',
  packageName: 'com.laplace.game',
  version: '1.0.0',
  orientation: 'Landscape Left (Default)',
  autoRotation: 'Disabled',
  portraitOrientation: 'Disabled',
  minApiLevel: 'Android 5.0 Lollipop (API 21)',
  targetApiLevel: 'Automatic (Highest Installed / API 35)',
  scriptingBackend: 'IL2CPP',
  targetArchitectures: 'ARM64 (64-bit)',
  graphicsApis: ['Vulkan', 'OpenGLES3'],
  renderPipeline: 'Universal Render Pipeline (URP)',
  inputSystem: 'Unity Input System + UI Module',
};

export interface SimulatorState {
  currentScene: UnitySceneId;
  targetScene: UnitySceneId | null;
  isTransitioning: boolean;
  fadePhase: LoadingFadePhase;
  fadeAlpha: number;
  rawAsyncProgress: number;
  displayProgress: number;
  percentage: number;
  statusMessage: string;
  activeQuality: GraphicsQualityPreset;
  bootLogCount: number;
}

export function createInitialSimulatorState(
  persistedQuality: GraphicsQualityPreset = 'Medium'
): SimulatorState {
  return {
    currentScene: 'BootScene',
    targetScene: 'MainMenuScene',
    isTransitioning: false,
    fadePhase: 'idle',
    fadeAlpha: 0,
    rawAsyncProgress: 0,
    displayProgress: 0,
    percentage: 0,
    statusMessage: 'Initializing GameBootstrap & Android Display...',
    activeQuality: persistedQuality,
    bootLogCount: 0,
  };
}

/**
 * Mirrors Unity's SceneLoader normalization:
 * AsyncOperation.progress reports 0.0 -> 0.9 before allowSceneActivation = true.
 */
export function normalizeUnityAsyncProgress(unityRawProgress: number): number {
  if (!Number.isFinite(unityRawProgress) || unityRawProgress <= 0) {
    return 0;
  }
  return Math.min(1, Math.max(0, unityRawProgress / 0.9));
}

export function getLoadingStageMessage(normalizedProgress: number): string {
  if (normalizedProgress < 0.25) {
    return 'Applying URP Android quality preset...';
  }
  if (normalizedProgress < 0.6) {
    return 'Loading MainMenuScene assets asynchronously...';
  }
  if (normalizedProgress < 0.95) {
    return 'Preparing UI CanvasScaler & Input System...';
  }
  return 'Finalizing scene activation...';
}

export function requestSceneTransition(
  state: SimulatorState,
  destination: UnitySceneId
): SimulatorState {
  // Duplicate-load guard matching SceneController.cs
  if (state.isTransitioning || state.currentScene === destination) {
    return state;
  }

  return {
    ...state,
    currentScene: 'LoadingScene',
    targetScene: destination,
    isTransitioning: true,
    fadePhase: 'fading_in',
    fadeAlpha: 0,
    rawAsyncProgress: 0,
    displayProgress: 0,
    percentage: 0,
    statusMessage: `Preparing ${destination}...`,
  };
}

export function stepSimulatorTick(state: SimulatorState, deltaSeconds: number): SimulatorState {
  const dt = Math.max(0, Math.min(0.1, deltaSeconds));

  if (state.currentScene === 'BootScene') {
    const nextCount = state.bootLogCount + 1;
    if (nextCount >= 4) {
      return requestSceneTransition(
        { ...state, bootLogCount: nextCount },
        'MainMenuScene'
      );
    }
    return {
      ...state,
      bootLogCount: nextCount,
      statusMessage: 'Applying PlayerPrefs quality & locking Landscape orientation...',
    };
  }

  if (state.currentScene === 'LoadingScene') {
    if (state.fadePhase === 'fading_in') {
      const nextAlpha = Math.min(1, state.fadeAlpha + dt * 3.4);
      if (nextAlpha >= 1) {
        return {
          ...state,
          fadeAlpha: 1,
          fadePhase: 'loading',
          statusMessage: getLoadingStageMessage(0),
        };
      }
      return {
        ...state,
        fadeAlpha: nextAlpha,
      };
    }

    if (state.fadePhase === 'loading') {
      const nextRaw = Math.min(0.9, state.rawAsyncProgress + dt * 0.45);
      const normalized = normalizeUnityAsyncProgress(nextRaw);
      const nextDisplay = Math.min(1, Math.max(state.displayProgress, normalized));
      const pct = Math.round(nextDisplay * 100);
      const statusMessage = getLoadingStageMessage(nextDisplay);

      if (nextDisplay >= 1) {
        return {
          ...state,
          rawAsyncProgress: 0.9,
          displayProgress: 1,
          percentage: 100,
          fadePhase: 'fading_out',
          statusMessage,
        };
      }

      return {
        ...state,
        rawAsyncProgress: nextRaw,
        displayProgress: nextDisplay,
        percentage: pct,
        statusMessage,
      };
    }

    if (state.fadePhase === 'fading_out') {
      const nextAlpha = Math.max(0, state.fadeAlpha - dt * 3.8);
      if (nextAlpha <= 0) {
        return {
          ...state,
          currentScene: state.targetScene ?? 'MainMenuScene',
          targetScene: null,
          isTransitioning: false,
          fadePhase: 'complete',
          fadeAlpha: 0,
          statusMessage: 'Scene active',
        };
      }
      return {
        ...state,
        fadeAlpha: nextAlpha,
      };
    }
  }

  return state;
}

export function isQualityPreset(value: unknown): value is GraphicsQualityPreset {
  return value === 'Low' || value === 'Medium' || value === 'High';
}

export function loadPersistedQuality(storage?: Pick<Storage, 'getItem'> | null): GraphicsQualityPreset {
  if (!storage) {
    return 'Medium';
  }
  try {
    const raw = storage.getItem(PLAYER_PREFS_QUALITY_KEY);
    if (isQualityPreset(raw)) {
      return raw;
    }
    if (raw === '0') return 'Low';
    if (raw === '1') return 'Medium';
    if (raw === '2') return 'High';
    return 'Medium';
  } catch {
    return 'Medium';
  }
}

export function savePersistedQuality(
  preset: GraphicsQualityPreset,
  storage?: Pick<Storage, 'setItem'> | null
): void {
  if (!storage) {
    return;
  }
  try {
    storage.setItem(PLAYER_PREFS_QUALITY_KEY, preset);
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}
