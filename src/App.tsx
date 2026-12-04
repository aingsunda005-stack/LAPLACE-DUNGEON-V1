import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { getAllExportableUnityFiles, PRIMARY_UNITY_FILES } from './data/unityProjectFiles';
import { buildZipArchive } from './utils/zipBuilder';
import {
  isRpgClassId,
  loadSelectedCharacterId,
  RpgClassId,
  saveSelectedCharacterId,
} from './utils/characterSystemLogic';
import { auth } from './firebase';
import {
  fetchLatestProfile,
  fetchSelectedCharacterFromFirestore,
  saveSelectedCharacterToFirestore,
} from './services/accountService';
import { Sidebar, StudioTab } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { RuntimeSimulator } from './components/RuntimeSimulator';
import { ProjectExplorer } from './components/ProjectExplorer';
import { SpecsMatrix } from './components/SpecsMatrix';
import { SetupGuide } from './components/SetupGuide';
import { AccountSystemWorkspace } from './components/AccountSystemWorkspace';
import { Lobby3DWorkspace } from './components/lobby3d/Lobby3DWorkspace';
import { CharacterSystemWorkspace } from './components/characterSystem/CharacterSystemWorkspace';
import { CombatSystemWorkspace } from './components/combatSystem/CombatSystemWorkspace';
import { MonsterBossWorkspace } from './components/monsterSystem/MonsterBossWorkspace';
import { MultiplayerWorkspace } from './components/multiplayer/MultiplayerWorkspace';
import { InventoryWorkspace } from './components/inventory/InventoryWorkspace';
import { EconomyWorkspace } from './components/economy/EconomyWorkspace';
import { WorldDungeonWorkspace } from './components/worldDungeon/WorldDungeonWorkspace';
import { ErrorBoundary } from './components/ErrorBoundary';

export default function App() {
  const autostartMainMenu = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1';
  }, []);

  const [activeTab, setActiveTab] = useState<StudioTab>(
    autostartMainMenu ? 'simulator' : 'lobby'
  );
  const [selectedFilePath, setSelectedFilePath] = useState<string>(
    'Assets/Scripts/CharacterSystem/Core/CharacterManager.cs'
  );
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  // Selected Stage 4 RPG Character synced between CharacterSystemWorkspace, Lobby3DWorkspace, localStorage, and Firestore
  const [selectedRpgClassId, setSelectedRpgClassId] = useState<RpgClassId>(() =>
    loadSelectedCharacterId(typeof window !== 'undefined' ? window.localStorage : null)
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return;
      try {
        const backendCharId = await fetchSelectedCharacterFromFirestore(user.uid);
        if (backendCharId && isRpgClassId(backendCharId)) {
          setSelectedRpgClassId(backendCharId);
          saveSelectedCharacterId(backendCharId, window.localStorage);
        }
      } catch {
        // Retain local selection if Firestore rule/session is still initializing
      }
    });
    return () => unsub();
  }, []);

  const handleConfirmSelectCharacter = async (classId: RpgClassId) => {
    setSelectedRpgClassId(classId);
    saveSelectedCharacterId(classId, typeof window !== 'undefined' ? window.localStorage : null);
    const user = auth.currentUser;
    if (user) {
      try {
        const profile = await fetchLatestProfile(user.uid);
        if (profile?.playerId) {
          await saveSelectedCharacterToFirestore(user.uid, profile.playerId, classId);
        }
      } catch {
        // Local persistence remains intact even if backend write cannot complete offline
      }
    }
  };

  const allFiles = useMemo(() => getAllExportableUnityFiles(), []);

  const handleDownloadZip = () => {
    const archiveBytes = buildZipArchive(
      allFiles.map((file) => ({
        path: file.path,
        content: file.content,
      }))
    );

    const blob = new Blob([archiveBytes.buffer as ArrayBuffer], {
      type: 'application/zip',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'laplace-unity-android-stage10.zip';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setDownloadSuccess(true);
    window.setTimeout(() => setDownloadSuccess(false), 2400);
  };

  const handleInspectScript = (scriptPath: string) => {
    setSelectedFilePath(scriptPath);
    setActiveTab('explorer');
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        fileCount={PRIMARY_UNITY_FILES.length}
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeTab={activeTab}
          onDownloadZip={handleDownloadZip}
          downloadSuccess={downloadSuccess}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {activeTab === 'lobby' && (
            <ErrorBoundary>
              <Lobby3DWorkspace
                selectedRpgClassId={selectedRpgClassId}
                onOpenCharacterSystem={() => setActiveTab('characters')}
                onInspectScript={handleInspectScript}
              />
            </ErrorBoundary>
          )}

          {activeTab === 'world' && (
            <ErrorBoundary>
              <WorldDungeonWorkspace
                selectedRpgClassId={selectedRpgClassId}
                onInspectScript={handleInspectScript}
                onOpenCharacterSystem={() => setActiveTab('characters')}
              />
            </ErrorBoundary>
          )}

          {activeTab === 'characters' && (
            <ErrorBoundary>
              <CharacterSystemWorkspace
                selectedCharacterId={selectedRpgClassId}
                onConfirmSelectCharacter={handleConfirmSelectCharacter}
                onInspectScript={handleInspectScript}
                onEnterLobby={() => setActiveTab('lobby')}
              />
            </ErrorBoundary>
          )}

          {activeTab === 'combat' && (
            <ErrorBoundary>
              <CombatSystemWorkspace
                selectedRpgClassId={selectedRpgClassId}
                onSelectRpgClass={handleConfirmSelectCharacter}
                onInspectScript={handleInspectScript}
              />
            </ErrorBoundary>
          )}

          {activeTab === 'monsters' && (
            <ErrorBoundary>
              <MonsterBossWorkspace
                selectedRpgClassId={selectedRpgClassId}
                onSelectRpgClass={handleConfirmSelectCharacter}
                onInspectScript={handleInspectScript}
              />
            </ErrorBoundary>
          )}

          {activeTab === 'multiplayer' && (
            <ErrorBoundary>
              <MultiplayerWorkspace
                selectedRpgClassId={selectedRpgClassId}
                onSelectRpgClass={handleConfirmSelectCharacter}
                onInspectScript={handleInspectScript}
                onOpenAccountTab={() => setActiveTab('account')}
              />
            </ErrorBoundary>
          )}

          {activeTab === 'inventory' && (
            <ErrorBoundary>
              <InventoryWorkspace
                selectedRpgClassId={selectedRpgClassId}
                onSelectRpgClass={handleConfirmSelectCharacter}
                onInspectScript={handleInspectScript}
              />
            </ErrorBoundary>
          )}

          {activeTab === 'economy' && (
            <ErrorBoundary>
              <EconomyWorkspace
                selectedRpgClassId={selectedRpgClassId}
                onInspectScript={handleInspectScript}
                onOpenMultiplayerTab={() => setActiveTab('multiplayer')}
              />
            </ErrorBoundary>
          )}

          {activeTab === 'account' && (
            <ErrorBoundary>
              <AccountSystemWorkspace
                onInspectScript={handleInspectScript}
                onEnterLobby={() => setActiveTab('lobby')}
              />
            </ErrorBoundary>
          )}

          {activeTab === 'simulator' && (
            <RuntimeSimulator
              autostartMainMenu={autostartMainMenu}
              onInspectScript={handleInspectScript}
            />
          )}

          {activeTab === 'explorer' && (
            <ProjectExplorer
              files={allFiles}
              selectedPath={selectedFilePath}
              onSelectPath={setSelectedFilePath}
            />
          )}

          {activeTab === 'specs' && <SpecsMatrix />}

          {activeTab === 'guide' && <SetupGuide onDownloadZip={handleDownloadZip} />}
        </main>
      </div>
    </div>
  );
}
