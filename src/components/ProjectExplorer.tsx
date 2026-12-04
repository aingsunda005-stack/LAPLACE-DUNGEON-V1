import { useMemo, useState } from 'react';
import { Copy, Check, Search, FileCode2, FileText } from 'lucide-react';
import { UnityFileRecord } from '../data/unityCSharpScripts';

interface ProjectExplorerProps {
  files: UnityFileRecord[];
  selectedPath: string;
  onSelectPath: (path: string) => void;
}

const CATEGORIES = [
  'All',
  'C# Script',
  'Unity Scene',
  'URP & Quality',
  'ProjectSettings',
  'Packages',
  'GitHub & Docs',
] as const;

export function ProjectExplorer({
  files,
  selectedPath,
  onSelectPath,
}: ProjectExplorerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [showMetaFiles, setShowMetaFiles] = useState(false);
  const [copied, setCopied] = useState(false);

  const filteredFiles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return files.filter((file) => {
      if (!showMetaFiles && (file.path.endsWith('.meta') || file.path.endsWith('.gitkeep'))) {
        return false;
      }
      if (categoryFilter !== 'All' && file.category !== categoryFilter) {
        return false;
      }
      if (query && !file.path.toLowerCase().includes(query) && !file.summary.toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });
  }, [files, searchQuery, categoryFilter, showMetaFiles]);

  const activeFile = useMemo(() => {
    return (
      files.find((f) => f.path === selectedPath) ??
      filteredFiles[0] ??
      files[0]
    );
  }, [files, filteredFiles, selectedPath]);

  const codeLines = useMemo(() => {
    return activeFile ? activeFile.content.split('\n') : [];
  }, [activeFile]);

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard permissions restricted
    }
  };

  return (
    <div className="space-y-4">
      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[240px] flex-1">
            <label htmlFor="explorer-search" className="sr-only">
              Search Unity project files
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="explorer-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search scripts, scenes, URP assets, or ProjectSettings..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 select-none">
            <input
              type="checkbox"
              checked={showMetaFiles}
              onChange={(e) => setShowMetaFiles(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            <span>Include .meta & .gitkeep</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter files by category">
          {CATEGORIES.map((category) => {
            const active = categoryFilter === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryFilter(category)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>

      {/* Split Explorer Layout */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* File List */}
        <div className="rounded-xl border border-slate-200 bg-white lg:col-span-4">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 text-xs text-slate-500">
            <span className="font-semibold text-slate-800">Project Files</span>
            <span className="tabular-nums">{filteredFiles.length} items</span>
          </div>

          {filteredFiles.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              <p>No files match "{searchQuery}".</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('All');
                }}
                className="mt-3 text-xs font-semibold text-blue-700 hover:underline"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="max-h-[600px] divide-y divide-slate-100 overflow-y-auto">
              {filteredFiles.map((file) => {
                const isSelected = activeFile?.path === file.path;
                const fileName = file.path.split('/').pop() ?? file.path;
                const dirName = file.path.includes('/')
                  ? file.path.slice(0, file.path.lastIndexOf('/'))
                  : 'root';
                const Icon = file.language === 'csharp' ? FileCode2 : FileText;

                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => onSelectPath(file.path)}
                    className={`flex w-full items-start gap-2.5 px-4 py-2.5 text-left transition-colors ${
                      isSelected ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    <Icon
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isSelected ? 'text-blue-700' : 'text-slate-400'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div
                        className={`truncate font-mono text-xs font-medium ${
                          isSelected ? 'text-blue-900' : 'text-slate-800'
                        }`}
                      >
                        {fileName}
                      </div>
                      <div className="truncate text-[11px] text-slate-500">{dirName}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Code Inspector */}
        <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-8">
          {activeFile ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
                <div className="min-w-0">
                  <h2 className="truncate font-mono text-xs font-semibold text-slate-900 sm:text-sm">
                    {activeFile.path}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {activeFile.category} · {codeLines.length} lines
                    {activeFile.guid ? ` · GUID ${activeFile.guid}` : ''}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy File</span>
                    </>
                  )}
                </button>
              </div>

              <div className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-600">
                {activeFile.summary}
              </div>

              <div className="max-h-[540px] overflow-auto bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-200">
                <table className="w-full border-collapse">
                  <tbody>
                    {codeLines.map((line, index) => (
                      <tr key={index} className="hover:bg-slate-900/70">
                        <td className="w-10 pr-4 text-right text-slate-600 select-none tabular-nums">
                          {index + 1}
                        </td>
                        <td className="whitespace-pre text-slate-100">{line || ' '}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="p-8 text-center text-sm text-slate-500">
              Select a file from the left tree to inspect its source code.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
