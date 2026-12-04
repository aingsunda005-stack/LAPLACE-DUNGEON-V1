import { ANDROID_PLAYER_CONFIG, QUALITY_PRESET_SPECS } from '../utils/unitySimulatorLogic';

const QUALITY_ROWS = [
  QUALITY_PRESET_SPECS.Low,
  QUALITY_PRESET_SPECS.Medium,
  QUALITY_PRESET_SPECS.High,
];

const BUILD_SCENES = [
  {
    index: 0,
    name: 'BootScene',
    path: 'Assets/Scenes/Boot/BootScene.unity',
    role: 'Entry scene. Locks Landscape, initializes GraphicsManager & SceneController, routes to LoadingScene.',
  },
  {
    index: 1,
    name: 'LoadingScene',
    path: 'Assets/Scenes/Loading/LoadingScene.unity',
    role: 'Async SceneLoader with responsive CanvasScaler, fade in/out, 0–100% progress bar, and spinner.',
  },
  {
    index: 2,
    name: 'MainMenuScene',
    path: 'Assets/Scenes/MainMenu/MainMenuScene.unity',
    role: 'Destination scene featuring Android URP Graphics Quality preset selection and PlayerPrefs persistence.',
  },
];

export function SpecsMatrix() {
  const playerRows: Array<{ label: string; value: string; configKey: string }> = [
    { label: 'Package Name', value: ANDROID_PLAYER_CONFIG.packageName, configKey: 'applicationIdentifier.Android' },
    { label: 'Application Version', value: ANDROID_PLAYER_CONFIG.version, configKey: 'bundleVersion' },
    { label: 'Default Orientation', value: ANDROID_PLAYER_CONFIG.orientation, configKey: 'defaultScreenOrientation: 3' },
    { label: 'Auto Rotation', value: ANDROID_PLAYER_CONFIG.autoRotation, configKey: 'useOSAutorotation: 0' },
    { label: 'Portrait Orientation', value: ANDROID_PLAYER_CONFIG.portraitOrientation, configKey: 'allowedAutorotateToPortrait: 0' },
    { label: 'Minimum API Level', value: ANDROID_PLAYER_CONFIG.minApiLevel, configKey: 'AndroidMinSdkVersion: 21' },
    { label: 'Target API Level', value: ANDROID_PLAYER_CONFIG.targetApiLevel, configKey: 'AndroidTargetSdkVersion: 0' },
    { label: 'Scripting Backend', value: ANDROID_PLAYER_CONFIG.scriptingBackend, configKey: 'scriptingBackend.Android: 1' },
    { label: 'Target Architectures', value: ANDROID_PLAYER_CONFIG.targetArchitectures, configKey: 'AndroidTargetArchitectures: 2' },
    { label: 'Graphics APIs', value: ANDROID_PLAYER_CONFIG.graphicsApis.join(' + '), configKey: 'm_BuildTargetGraphicsAPIs' },
    { label: 'Render Pipeline', value: ANDROID_PLAYER_CONFIG.renderPipeline, configKey: 'm_CustomRenderPipeline' },
    { label: 'Input Configuration', value: ANDROID_PLAYER_CONFIG.inputSystem, configKey: 'activeInputHandler: 2' },
  ];

  return (
    <div className="space-y-8">
      {/* Android Quality Presets Table */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Android URP Quality Presets
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Applied at startup via <span className="font-mono text-slate-800">GraphicsManager.cs</span> and persisted with <span className="font-mono text-slate-800">PlayerPrefs</span>.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-6 py-3">Preset</th>
                <th className="px-6 py-3 text-right">Render Scale</th>
                <th className="px-6 py-3 text-right">Shadow Distance</th>
                <th className="px-6 py-3">Anti-Aliasing</th>
                <th className="px-6 py-3">Texture Quality</th>
                <th className="px-6 py-3">Effects</th>
                <th className="px-6 py-3">URP Asset</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {QUALITY_ROWS.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3.5 font-display font-semibold text-slate-900">
                    {row.label.toUpperCase()}
                    {row.id === 'Medium' ? (
                      <span className="ml-2 font-sans text-xs font-normal text-slate-500">
                        (Default)
                      </span>
                    ) : null}
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono tabular-nums text-slate-800">
                    {row.renderScale.toFixed(2)}
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono tabular-nums text-slate-800">
                    {row.shadowDistance} m
                  </td>
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-700">
                    {row.antiAliasingLabel}
                  </td>
                  <td className="px-6 py-3.5 text-slate-700">{row.textureQualityLabel}</td>
                  <td className="px-6 py-3.5 text-slate-700">{row.effectsLabel}</td>
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-600">
                    {row.urpAssetName}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Scene Build Order Table */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Scene Build Order (EditorBuildSettings.asset)
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Asynchronous transitions managed by <span className="font-mono text-slate-800">SceneController.cs</span> and <span className="font-mono text-slate-800">SceneLoader.cs</span>.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-6 py-3">Build Index</th>
                <th className="px-6 py-3">Scene Name</th>
                <th className="px-6 py-3">Asset Path</th>
                <th className="px-6 py-3">Responsibility</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {BUILD_SCENES.map((scene) => (
                <tr key={scene.name} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3.5 font-mono font-semibold tabular-nums text-slate-900">
                    {scene.index}
                  </td>
                  <td className="px-6 py-3.5 font-mono font-medium text-blue-700">
                    {scene.name}
                  </td>
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-600">
                    {scene.path}
                  </td>
                  <td className="px-6 py-3.5 text-slate-700">{scene.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Android Player Settings Table */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Android Player Settings (ProjectSettings.asset)
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Pre-configured for Google Play release builds using IL2CPP and ARM64.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-6 py-3">Setting</th>
                <th className="px-6 py-3">Configured Value</th>
                <th className="px-6 py-3">Unity YAML Property</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {playerRows.map((item) => (
                <tr key={item.label} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3 font-medium text-slate-900">{item.label}</td>
                  <td className="px-6 py-3 text-slate-700">{item.value}</td>
                  <td className="px-6 py-3 font-mono text-xs text-slate-500">
                    {item.configKey}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
