import { useEffect, useState } from 'react';
import { RotateCcw, FastForward, Smartphone, Monitor } from 'lucide-react';
import {
  createInitialSimulatorState,
  GraphicsQualityPreset,
  loadPersistedQuality,
  QUALITY_PRESET_SPECS,
  requestSceneTransition,
  savePersistedQuality,
  SimulatorState,
  stepSimulatorTick,
} from '../utils/unitySimulatorLogic';

interface RuntimeSimulatorProps {
  autostartMainMenu?: boolean;
  onInspectScript?: (scriptPath: string) => void;
}

type AspectMode = '16:9' | '20:9';

export function RuntimeSimulator({
  autostartMainMenu = false,
  onInspectScript,
}: RuntimeSimulatorProps) {
  const [aspectMode, setAspectMode] = useState<AspectMode>('16:9');
  const [simState, setSimState] = useState<SimulatorState>(() => {
    const saved = loadPersistedQuality(typeof window !== 'undefined' ? window.localStorage : null);
    if (autostartMainMenu) {
      return {
        ...createInitialSimulatorState(saved),
        currentScene: 'MainMenuScene',
        targetScene: null,
        isTransitioning: false,
        fadePhase: 'complete',
        fadeAlpha: 0,
        displayProgress: 1,
        percentage: 100,
        statusMessage: 'Scene active',
      };
    }
    return createInitialSimulatorState(saved);
  });

  useEffect(() => {
    if (simState.currentScene === 'MainMenuScene') {
      return;
    }

    const interval = window.setInterval(() => {
      setSimState((prev) => stepSimulatorTick(prev, 0.05));
    }, 50);

    return () => window.clearInterval(interval);
  }, [simState.currentScene]);

  const handleReboot = () => {
    const saved = loadPersistedQuality(window.localStorage);
    setSimState(createInitialSimulatorState(saved));
  };

  const handleReloadMainMenuViaLoading = () => {
    setSimState((prev) => requestSceneTransition({ ...prev, currentScene: 'BootScene' }, 'MainMenuScene'));
  };

  const handleSkipToMainMenu = () => {
    setSimState((prev) => ({
      ...prev,
      currentScene: 'MainMenuScene',
      targetScene: null,
      isTransitioning: false,
      fadePhase: 'complete',
      fadeAlpha: 0,
      displayProgress: 1,
      percentage: 100,
      statusMessage: 'Scene active',
    }));
  };

  const handleSelectQuality = (preset: GraphicsQualityPreset) => {
    savePersistedQuality(preset, window.localStorage);
    setSimState((prev) => ({
      ...prev,
      activeQuality: preset,
    }));
  };

  const activeSpec = QUALITY_PRESET_SPECS[simState.activeQuality];

  // Visual simulation of URP Render Scale & MSAA sharpness inside preview backdrop
  const visualBlurPx =
    simState.activeQuality === 'Low' ? 0.65 : simState.activeQuality === 'Medium' ? 0.2 : 0;

  return (
    <div className="space-y-6">
      {/* Control strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Android Landscape Boot & URP Preview
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Simulates <span className="font-mono text-slate-800">BootScene</span> →{' '}
            <span className="font-mono text-slate-800">LoadingScene</span> →{' '}
            <span className="font-mono text-slate-800">MainMenuScene</span> with{' '}
            <span className="font-mono text-slate-800">PlayerPrefs</span> persistence.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setAspectMode('16:9')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                aspectMode === '16:9'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>16:9 Standard</span>
            </button>
            <button
              type="button"
              onClick={() => setAspectMode('20:9')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                aspectMode === '20:9'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>20:9 Android</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleReboot}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reboot BootScene</span>
          </button>

          {simState.currentScene !== 'MainMenuScene' && (
            <button
              type="button"
              onClick={handleSkipToMainMenu}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <FastForward className="h-3.5 w-3.5" />
              <span>Skip to Main Menu</span>
            </button>
          )}
        </div>
      </div>

      {/* Simulated Landscape Android Device Viewport */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-mono">
            <span className="font-semibold text-slate-800">{simState.currentScene}</span>
            <span aria-hidden="true">·</span>
            <span>Landscape Left (Locked)</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {aspectMode === '16:9' ? '1920 × 1080' : '2400 × 1080'}
            </span>
          </div>
          <div className="font-mono tabular-nums">
            URP Preset: <span className="font-semibold text-slate-800">{activeSpec.label}</span> (
            {activeSpec.renderScale.toFixed(2)}x)
          </div>
        </div>

        {/* Device bezel */}
        <div
          data-testid="android-viewport"
          data-scene={simState.currentScene}
          data-quality={simState.activeQuality}
          className={`relative mx-auto w-full overflow-hidden rounded-xl border-4 border-slate-900 bg-slate-950 text-white shadow-sm min-h-[360px] sm:min-h-0 ${
            aspectMode === '16:9' ? 'sm:aspect-video max-w-4xl' : 'sm:aspect-[20/9] max-w-5xl'
          }`}
        >
          {/* BootScene View */}
          {simState.currentScene === 'BootScene' && (
            <div className="flex h-full w-full flex-col items-center justify-center bg-slate-950 p-6 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 font-display text-xl font-bold tracking-wider text-blue-400">
                L
              </div>
              <p className="font-display text-lg font-semibold tracking-tight text-white">
                LAPLACE
              </p>
              <p className="mt-2 font-mono text-xs text-slate-400">
                {simState.statusMessage}
              </p>
            </div>
          )}

          {/* LoadingScene View */}
          {simState.currentScene === 'LoadingScene' && (
            <div
              className="flex h-full w-full flex-col items-center justify-center bg-slate-950 px-8 py-6 transition-opacity duration-100"
              style={{ opacity: simState.fadeAlpha }}
            >
              {/* Game Logo Placeholder */}
              <div className="mb-5 flex flex-col items-center">
                <div className="flex h-16 w-40 items-center justify-center rounded-lg border border-blue-500/40 bg-blue-600/15 font-display text-xl font-bold tracking-widest text-blue-300">
                  LAPLACE
                </div>
                <span className="mt-2 text-xs text-slate-400">
                  Unity URP Android · Stage 1
                </span>
              </div>

              {/* Simple Loading Spinner Animation */}
              <div className="mb-5 flex items-center justify-center">
                <div
                  className="h-7 w-7 animate-spin rounded-full border-2 border-slate-700 border-t-blue-500"
                  aria-label="Loading animation"
                />
              </div>

              {/* Progress bar + percentage */}
              <div className="w-full max-w-md space-y-2">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-blue-500 transition-all duration-75"
                    style={{ width: `${simState.percentage}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate text-slate-400">{simState.statusMessage}</span>
                  <span
                    data-testid="loading-percentage"
                    className="ml-4 shrink-0 font-mono font-semibold text-white tabular-nums"
                  >
                    {simState.percentage}%
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* MainMenuScene View */}
          {simState.currentScene === 'MainMenuScene' && (
            <div className="relative flex h-full w-full flex-col justify-between overflow-y-auto bg-slate-950 p-4 sm:overflow-hidden sm:p-7">
              {/* Simulated URP 3D Backdrop reacting to Render Scale */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  filter: visualBlurPx > 0 ? `blur(${visualBlurPx}px)` : undefined,
                  background:
                    'radial-gradient(circle at 78% 28%, rgba(29, 78, 216, 0.28), transparent 55%), linear-gradient(135deg, #0b1120 0%, #0f172a 60%, #172554 100%)',
                }}
              />

              {/* Foreground UI (Safe Area Landscape Layout) */}
              <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-blue-300">
                    MainMenuScene · Build Index 2
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                    LAPLACE
                  </h3>
                  <p className="mt-1 text-xs text-slate-300">
                    Stage 1 Project Foundation — Graphics & Scene Controller Active
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleReloadMainMenuViaLoading}
                  className="rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap"
                >
                  Test Loading Transition
                </button>
              </div>

              {/* Bottom row: Graphics Quality Selector + URP Sample card */}
              <div className="relative z-10 mt-4 flex flex-col gap-4 md:mt-0 md:flex-row md:items-end md:justify-between">
                <div className="w-full max-w-xl rounded-xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-display text-sm font-semibold text-white">
                        Android Graphics Quality
                      </h4>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Persisted to PlayerPrefs ({activeSpec.urpAssetName})
                      </p>
                    </div>
                    <span
                      data-testid="active-quality-label"
                      className="font-mono text-xs font-semibold text-blue-300"
                    >
                      Active: {activeSpec.label.toUpperCase()}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Graphics quality preset">
                    {(['Low', 'Medium', 'High'] as GraphicsQualityPreset[]).map((preset) => {
                      const isSelected = simState.activeQuality === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => handleSelectQuality(preset)}
                          aria-pressed={isSelected}
                          className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                            isSelected
                              ? 'bg-blue-600 text-white'
                              : 'border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                          }`}
                        >
                          {preset.toUpperCase()}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-slate-800 pt-3 text-xs text-slate-300 sm:grid-cols-4">
                    <div>
                      <span className="text-slate-500">Render Scale</span>
                      <div className="font-mono font-medium tabular-nums">
                        {activeSpec.renderScale.toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500">Shadows</span>
                      <div className="font-mono font-medium tabular-nums">
                        {activeSpec.shadowDistance} m
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500">Anti-Aliasing</span>
                      <div className="font-mono font-medium">{activeSpec.antiAliasingLabel}</div>
                    </div>
                    <div>
                      <span className="text-slate-500">Effects</span>
                      <div className="font-mono font-medium">{activeSpec.effectsLabel}</div>
                    </div>
                  </div>
                </div>

                {/* URP Viewport Preview Box (non-overlapping) */}
                <div
                  className="hidden h-32 w-52 shrink-0 flex-col justify-between rounded-xl border border-blue-400/20 bg-slate-900/75 p-3 font-mono text-[11px] text-slate-300 lg:flex"
                  style={{
                    boxShadow:
                      simState.activeQuality === 'High'
                        ? '0 24px 48px rgba(0, 0, 0, 0.75)'
                        : simState.activeQuality === 'Medium'
                        ? '0 14px 24px rgba(0, 0, 0, 0.5)'
                        : '0 4px 8px rgba(0, 0, 0, 0.35)',
                  }}
                >
                  <span>URP Viewport Sample</span>
                  <div className="space-y-1 tabular-nums text-slate-400">
                    <div>Scale: {activeSpec.renderScale.toFixed(2)}</div>
                    <div>Shadows: {activeSpec.shadowDistance}m</div>
                    <div>AA: {activeSpec.antiAliasingLabel}</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quick Script Links below viewport */}
      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            title: 'Scene Management',
            desc: 'BootScene -> LoadingScene -> MainMenuScene with async progress & duplicate load guard.',
            path: 'Assets/Scripts/SceneManagement/SceneController.cs',
            label: 'Inspect SceneController.cs',
          },
          {
            title: 'Loading Screen UI',
            desc: 'Fade in/out CanvasGroup, progress bar, 0-100% label, spinner animation, responsive scaler.',
            path: 'Assets/Scripts/Loading/LoadingScreenUI.cs',
            label: 'Inspect LoadingScreenUI.cs',
          },
          {
            title: 'Android URP Quality',
            desc: 'Applies Render Scale, Shadow Distance, MSAA, Texture Limit, and saves to PlayerPrefs.',
            path: 'Assets/Scripts/Managers/GraphicsManager.cs',
            label: 'Inspect GraphicsManager.cs',
          },
        ].map((card) => (
          <div
            key={card.path}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
          >
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">{card.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{card.desc}</p>
            </div>
            {onInspectScript && (
              <button
                type="button"
                onClick={() => onInspectScript(card.path)}
                className="mt-4 self-start text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline"
              >
                {card.label} →
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
