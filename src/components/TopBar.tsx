import { Download, Check } from 'lucide-react';
import { StudioTab, MobileMenuButton } from './Sidebar';

interface TopBarProps {
  activeTab: StudioTab;
  onDownloadZip: () => void;
  downloadSuccess: boolean;
  onOpenMobileMenu: () => void;
}

const TAB_TITLES: Record<StudioTab, string> = {
  lobby: '3D Lobby & Main Menu',
  world: '3D World & Dungeon System',
  characters: 'Character System (RPG 3D)',
  combat: 'Combat System (Action RPG 3D)',
  monsters: 'Monster & Boss AI System',
  multiplayer: 'Online Multiplayer System (NGO + UGS)',
  inventory: 'RPG Inventory & Equipment System',
  economy: 'RPG Economy, Currency & NPC Shops',
  account: 'Account System',
  simulator: 'Runtime Simulator',
  explorer: 'Project Explorer',
  specs: 'Android & URP Specs',
  guide: 'Setup & GitHub Guide',
};

export function TopBar({
  activeTab,
  onDownloadZip,
  downloadSuccess,
  onOpenMobileMenu,
}: TopBarProps) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <MobileMenuButton onClick={onOpenMobileMenu} />
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
          <span className="hidden text-slate-500 sm:inline whitespace-nowrap">
            Laplace Unity Setup
          </span>
          <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
            /
          </span>
          <span className="hidden text-slate-500 md:inline whitespace-nowrap">
            Stage 1–10
          </span>
          <span className="hidden text-slate-300 md:inline" aria-hidden="true">
            /
          </span>
          <h1 className="truncate font-display text-sm font-semibold text-slate-900 sm:text-base">
            {TAB_TITLES[activeTab]}
          </h1>
        </nav>
      </div>

      <button
        type="button"
        onClick={onDownloadZip}
        aria-label="Download Project (.zip)"
        className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 whitespace-nowrap sm:px-4 sm:text-sm"
      >
        {downloadSuccess ? (
          <>
            <Check className="h-4 w-4 shrink-0" />
            <span>Downloaded</span>
          </>
        ) : (
          <>
            <Download className="h-4 w-4 shrink-0" />
            <span className="sm:hidden">Export .zip</span>
            <span className="hidden sm:inline">Download Project (.zip)</span>
          </>
        )}
      </button>
    </header>
  );
}
