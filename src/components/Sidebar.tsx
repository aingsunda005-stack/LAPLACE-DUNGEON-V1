import { FolderTree, Layers, PlaySquare, BookOpen, Menu, X, ShieldCheck, Gamepad2, Swords, Compass, Crosshair, Skull, Globe, Backpack, Coins } from 'lucide-react';

export type StudioTab = 'lobby' | 'world' | 'characters' | 'combat' | 'monsters' | 'multiplayer' | 'inventory' | 'economy' | 'account' | 'simulator' | 'explorer' | 'specs' | 'guide';

interface SidebarProps {
  activeTab: StudioTab;
  onSelectTab: (tab: StudioTab) => void;
  fileCount: number;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: StudioTab; label: string; icon: typeof PlaySquare }> = [
  { id: 'lobby', label: '3D Lobby & Menu', icon: Gamepad2 },
  { id: 'world', label: '3D World & Dungeon', icon: Compass },
  { id: 'characters', label: 'Character System', icon: Swords },
  { id: 'combat', label: 'Combat System', icon: Crosshair },
  { id: 'monsters', label: 'Monster & Boss AI', icon: Skull },
  { id: 'multiplayer', label: 'Multiplayer Online', icon: Globe },
  { id: 'inventory', label: 'Inventory & Equipment', icon: Backpack },
  { id: 'economy', label: 'Economy & Shops', icon: Coins },
  { id: 'account', label: 'Account System', icon: ShieldCheck },
  { id: 'simulator', label: 'Runtime Simulator', icon: PlaySquare },
  { id: 'explorer', label: 'Project Explorer', icon: FolderTree },
  { id: 'specs', label: 'Android & URP Specs', icon: Layers },
  { id: 'guide', label: 'Setup & GitHub Guide', icon: BookOpen },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  fileCount,
  isOpenMobile,
  onCloseMobile,
}: SidebarProps) {
  return (
    <>
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Workspace navigation"
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Laplace Studio
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-50 text-blue-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-blue-700' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 px-5 py-4 text-xs text-slate-500">
          <p className="font-medium text-slate-700">com.laplace.game</p>
          <p className="mt-1 tabular-nums">
            Unity 2022.3 LTS · URP 14 · {fileCount} files
          </p>
          <p className="mt-1">Android Landscape · API 21+</p>
        </div>
      </aside>
    </>
  );
}

export function MobileMenuButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Open navigation menu"
      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
    >
      <Menu className="h-4 w-4" />
    </button>
  );
}
