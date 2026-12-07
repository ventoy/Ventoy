import React, { useState } from 'react';
import { Check, Copy, FileCode2 } from 'lucide-react';
import { DOTNET_SOURCE_FILES } from '../data/dotnetSources';
import type { AppLang } from '../types/ventoy';

interface SourceExplorerProps {
  lang: AppLang;
}

export const SourceExplorer: React.FC<SourceExplorerProps> = ({ lang }) => {
  const [selectedPath, setSelectedPath] = useState(DOTNET_SOURCE_FILES[4].path);
  const [copied, setCopied] = useState(false);

  const selectedFile =
    DOTNET_SOURCE_FILES.find(f => f.path === selectedPath) ?? DOTNET_SOURCE_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored in restricted frames
    }
  };

  const groups: ('Solution' | 'Ventoy2026.Cli' | 'Ventoy2026.Core')[] = [
    'Solution',
    'Ventoy2026.Cli',
    'Ventoy2026.Core'
  ];

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-lg border border-[#243040] bg-[#0B1117] lg:flex-row">
      {/* File Tree */}
      <div className="w-full shrink-0 overflow-y-auto border-b border-[#243040] bg-[#0E151E] p-4 lg:w-72 lg:border-r lg:border-b-0">
        <div className="mb-3 text-xs font-semibold text-slate-300">
          {lang === 'es' ? 'Solución .NET 11 (net11.0)' : '.NET 11 Solution (net11.0)'}
        </div>

        <div className="space-y-4">
          {groups.map(group => {
            const files = DOTNET_SOURCE_FILES.filter(f => f.group === group);
            return (
              <div key={group}>
                <div className="mb-1.5 text-[11px] font-semibold text-slate-500">{group}</div>
                <div className="space-y-0.5">
                  {files.map(file => {
                    const shortName = file.path.split('/').slice(-1)[0];
                    const active = file.path === selectedFile.path;
                    return (
                      <button
                        key={file.path}
                        type="button"
                        onClick={() => setSelectedPath(file.path)}
                        className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left font-mono text-xs transition-colors ${
                          active
                            ? 'bg-cyan-500/15 text-cyan-300'
                            : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                        }`}
                      >
                        <FileCode2 className="h-3.5 w-3.5 shrink-0 opacity-75" />
                        <span className="truncate">{shortName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Code Viewer */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-[#243040] bg-[#0E151E] px-4 py-2.5">
          <span className="truncate font-mono text-xs text-slate-200">{selectedFile.path}</span>
          <button
            type="button"
            onClick={handleCopy}
            className="flex shrink-0 items-center gap-1.5 rounded border border-[#243040] bg-[#121A24] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-500/50 hover:text-cyan-300"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? (lang === 'es' ? 'Copiado' : 'Copied') : (lang === 'es' ? 'Copiar' : 'Copy')}</span>
          </button>
        </div>

        <div className="flex-1 overflow-auto bg-[#070B10] p-4">
          <pre className="font-mono text-xs leading-6 text-slate-200">
            <code>{selectedFile.content}</code>
          </pre>
        </div>

        <div className="border-t border-[#243040] bg-[#0E151E] px-4 py-2.5 font-mono text-xs text-slate-400">
          dotnet build Ventoy2026/Ventoy2026.sln -c Release &amp;&amp; dotnet run --project Ventoy2026/src/Ventoy2026.Cli
        </div>
      </div>
    </div>
  );
};
