import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialSimulatorState,
  loadPersistedQuality,
  normalizeUnityAsyncProgress,
  QUALITY_PRESET_SPECS,
  requestSceneTransition,
  savePersistedQuality,
  stepSimulatorTick,
} from './unitySimulatorLogic';

test('normalizeUnityAsyncProgress maps 0..0.9 Unity progress to 0..1', () => {
  assert.equal(normalizeUnityAsyncProgress(0), 0);
  assert.equal(normalizeUnityAsyncProgress(0.45), 0.5);
  assert.equal(normalizeUnityAsyncProgress(0.9), 1);
  assert.equal(normalizeUnityAsyncProgress(1.2), 1);
});

test('requestSceneTransition blocks duplicate transitions and same-scene reloads', () => {
  const initial = createInitialSimulatorState('Medium');
  const first = requestSceneTransition(initial, 'MainMenuScene');
  assert.equal(first.currentScene, 'LoadingScene');
  assert.equal(first.isTransitioning, true);

  const duplicate = requestSceneTransition(first, 'MainMenuScene');
  assert.equal(duplicate, first);

  const idleMainMenu = {
    ...first,
    currentScene: 'MainMenuScene' as const,
    targetScene: null,
    isTransitioning: false,
  };
  const sameScene = requestSceneTransition(idleMainMenu, 'MainMenuScene');
  assert.equal(sameScene, idleMainMenu);
});

test('simulator progresses cleanly from BootScene through LoadingScene to MainMenuScene', () => {
  let state = createInitialSimulatorState('Low');
  assert.equal(state.currentScene, 'BootScene');

  for (let i = 0; i < 120; i++) {
    state = stepSimulatorTick(state, 0.05);
    if (state.currentScene === 'MainMenuScene') {
      break;
    }
  }

  assert.equal(state.currentScene, 'MainMenuScene');
  assert.equal(state.isTransitioning, false);
  assert.equal(state.percentage, 100);
  assert.equal(state.activeQuality, 'Low');
});

test('Android URP quality presets match required Stage 1 specs', () => {
  assert.equal(QUALITY_PRESET_SPECS.Low.renderScale, 0.7);
  assert.equal(QUALITY_PRESET_SPECS.Low.msaaSampleCount, 1);
  assert.equal(QUALITY_PRESET_SPECS.Medium.renderScale, 0.85);
  assert.equal(QUALITY_PRESET_SPECS.Medium.msaaSampleCount, 2);
  assert.equal(QUALITY_PRESET_SPECS.High.renderScale, 1.0);
  assert.equal(QUALITY_PRESET_SPECS.High.msaaSampleCount, 4);
});

test('PlayerPrefs quality persistence loads and saves cleanly', () => {
  const store = new Map<string, string>();
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };

  assert.equal(loadPersistedQuality(storage), 'Medium');
  savePersistedQuality('High', storage);
  assert.equal(loadPersistedQuality(storage), 'High');
  savePersistedQuality('Low', storage);
  assert.equal(loadPersistedQuality(storage), 'Low');
});
