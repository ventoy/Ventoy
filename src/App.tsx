import React, { useState } from 'react';
import { HardDrive, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  type AppLang,
  type HostOs,
  type InstallConfig,
  type SimulatedUsbDrive,
  getDriveLetter
} from './types/ventoy';
import { LATEST_VENTOY_VERSION, STRINGS, detectBrowserLanguage } from './data/localization';
import { InteractiveTerminal } from './components/InteractiveTerminal';
import { CliRunner } from './components/CliRunner';
import { SourceExplorer } from './components/SourceExplorer';
import { RoadmapView } from './components/RoadmapView';

type ActiveTab = 'console' | 'cli' | 'source' | 'roadmap';

const INITIAL_DRIVES: SimulatedUsbDrive[] = [
  {
    id: 'usb-1',
    winLetter: 'E:',
    winPhyDrive: 2,
    linuxPath: '/dev/sdb',
    name: 'SanDisk Ultra Flair 64GB',
    sizeGb: 64,
    isVentoyInstalled: true,
    ventoyVersion: '1.0.99',
    partitionStyle: 'MBR',
    fileSystem: 'exFAT'
  },
  {
    id: 'usb-2',
    winLetter: 'F:',
    winPhyDrive: 3,
    linuxPath: '/dev/sdc',
    name: 'Kingston DataTraveler 32GB',
    sizeGb: 32,
    isVentoyInstalled: false,
    ventoyVersion: null
  },
  {
    id: 'usb-3',
    winLetter: 'G:',
    winPhyDrive: 4,
    linuxPath: '/dev/sdd',
    name: 'Samsung BAR Plus 128GB',
    sizeGb: 128,
    isVentoyInstalled: true,
    ventoyVersion: '1.0.97',
    partitionStyle: 'GPT',
    fileSystem: 'exFAT'
  }
];

const EXTRA_USB_POOL: Omit<SimulatedUsbDrive, 'id' | 'winLetter' | 'winPhyDrive' | 'linuxPath'>[] = [
  { name: 'Corsair Flash Voyager 64GB', sizeGb: 64, isVentoyInstalled: false, ventoyVersion: null },
  { name: 'Lexar JumpDrive S80 128GB', sizeGb: 128, isVentoyInstalled: true, ventoyVersion: '1.0.96' },
  { name: 'Transcend JetFlash 790 32GB', sizeGb: 32, isVentoyInstalled: false, ventoyVersion: null }
];

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('console');
  const [os, setOs] = useState<HostOs>('windows');
  const [lang, setLang] = useState<AppLang>(() => detectBrowserLanguage());
  const [drives, setDrives] = useState<SimulatedUsbDrive[]>(INITIAL_DRIVES);
  const [resetSignal, setResetSignal] = useState(0);
  const [extraCounter, setExtraCounter] = useState(0);

  const t = STRINGS[lang];

  const handlePlugUsb = () => {
    const template = EXTRA_USB_POOL[extraCounter % EXTRA_USB_POOL.length];
    const nextIdx = drives.length + 2;
    const usedLetters = new Set(drives.map(d => d.winLetter));
    const letters = ['H:', 'I:', 'J:', 'K:', 'L:', 'M:', 'E:', 'F:', 'G:'];
    const winLetter = letters.find(l => !usedLetters.has(l)) ?? `Z:`;

    const usedLinux = new Set(drives.map(d => d.linuxPath));
    const linuxDevs = ['/dev/sde', '/dev/sdf', '/dev/sdg', '/dev/sdh', '/dev/sdb', '/dev/sdc', '/dev/sdd'];
    const linuxPath = linuxDevs.find(p => !usedLinux.has(p)) ?? `/dev/sd${String.fromCharCode(98 + drives.length)}`;

    const newDrive: SimulatedUsbDrive = {
      id: `usb-extra-${Date.now()}`,
      winLetter,
      winPhyDrive: nextIdx,
      linuxPath,
      name: template.name,
      sizeGb: template.sizeGb,
      isVentoyInstalled: template.isVentoyInstalled,
      ventoyVersion: template.ventoyVersion
    };

    setDrives(prev => [...prev, newDrive]);
    setExtraCounter(c => c + 1);
  };

  const handleToggleVentoy = (id: string) => {
    setDrives(prev =>
      prev.map(d =>
        d.id === id
          ? {
              ...d,
              isVentoyInstalled: !d.isVentoyInstalled,
              ventoyVersion: !d.isVentoyInstalled ? '1.0.99' : null
            }
          : d
      )
    );
  };

  const handleUnplugUsb = (id: string) => {
    setDrives(prev => prev.filter(d => d.id !== id));
  };

  const handleDriveInstalled = (driveId: string, config: InstallConfig) => {
    setDrives(prev =>
      prev.map(d =>
        d.id === driveId
          ? {
              ...d,
              isVentoyInstalled: true,
              ventoyVersion: LATEST_VENTOY_VERSION,
              partitionStyle: config.partitionStyle,
              fileSystem: config.fileSystem
            }
          : d
      )
    );
  };

  const handleDrivesUpdated = (driveIds: string[]) => {
    const idSet = new Set(driveIds);
    setDrives(prev =>
      prev.map(d =>
        idSet.has(d.id)
          ? { ...d, isVentoyInstalled: true, ventoyVersion: LATEST_VENTOY_VERSION }
          : d
      )
    );
  };

  const installedCount = drives.filter(d => d.isVentoyInstalled).length;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#0B1117] text-[#E6EDF3]">
      {/* Top Bar Contract: 3 zones separated cleanly */}
      <header className="flex shrink-0 items-center justify-between gap-8 border-b border-[#1E2937] bg-[#0E151E] px-6 py-3.5">
        <a
          href="https://croket.tech"
          target="_blank"
          rel="noreferrer"
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-base font-bold tracking-tight text-white transition-colors hover:text-cyan-300"
        >
          <img
            src="/assets/aistudio/Logo_44c49070.png"
            alt="Ventoy 2026 by CroketWorld"
            referrerPolicy="no-referrer"
            className="h-7 w-7 rounded-full object-cover"
          />
          <span>Ventoy 2026</span>
        </a>

        <nav className="flex items-center gap-6 overflow-x-auto text-sm font-medium">
          {(
            [
              ['console', t.navConsole],
              ['cli', t.navCli],
              ['source', t.navSource],
              ['roadmap', t.navRoadmap]
            ] as [ActiveTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`shrink-0 whitespace-nowrap border-b-2 py-1 transition-colors ${
                activeTab === key
                  ? 'border-cyan-400 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={() => {
              setActiveTab('console');
              setResetSignal(s => s + 1);
            }}
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t.restartConsole}</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Left Structural Sidebar: Simulated Host Environment */}
        <aside className="flex w-full shrink-0 flex-col gap-6 overflow-y-auto border-b border-[#1E2937] bg-[#0E151E] p-5 lg:w-76 lg:border-r lg:border-b-0">
          <div>
            <h2 className="text-xs font-semibold text-slate-400">{t.sidebarHostTitle}</h2>
            <div className="mt-3 space-y-4">
              <div>
                <div className="mb-1.5 text-xs text-slate-400">{t.sidebarOsLabel}</div>
                <div className="grid grid-cols-2 gap-1 rounded-md bg-[#0B1117] p-1 border border-[#1E2937]">
                  <button
                    type="button"
                    onClick={() => setOs('windows')}
                    className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      os === 'windows'
                        ? 'bg-[#1B2635] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Windows
                  </button>
                  <button
                    type="button"
                    onClick={() => setOs('linux')}
                    className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      os === 'linux'
                        ? 'bg-[#1B2635] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Linux
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs text-slate-400">{t.sidebarLangLabel}</div>
                <div className="grid grid-cols-2 gap-1 rounded-md bg-[#0B1117] p-1 border border-[#1E2937]">
                  <button
                    type="button"
                    onClick={() => setLang('es')}
                    className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      lang === 'es'
                        ? 'bg-[#1B2635] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Español
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      lang === 'en'
                        ? 'bg-[#1B2635] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-[#1E2937] pt-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-300">
                {t.sidebarDrivesTitle}{' '}
                <span className="font-mono text-slate-500">({drives.length})</span>
              </div>
              <button
                type="button"
                onClick={handlePlugUsb}
                className="flex shrink-0 items-center gap-1 rounded border border-[#243040] bg-[#121A24] px-2.5 py-1 text-xs font-medium text-cyan-300 transition-colors hover:border-cyan-500/60 hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t.sidebarAddDrive}</span>
              </button>
            </div>

            {drives.length === 0 ? (
              <div className="py-4 text-xs text-slate-500">{t.sidebarNoDrives}</div>
            ) : (
              <div className="divide-y divide-[#1E2937]">
                {drives.map(drive => (
                  <div key={drive.id} className="py-3 first:pt-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                          <HardDrive className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="font-mono text-cyan-300">{getDriveLetter(drive, os)}</span>
                          <span className="truncate">{drive.name}</span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
                          <span>{drive.sizeGb} GB</span>
                          <span>·</span>
                          <span className={drive.isVentoyInstalled ? 'text-emerald-400' : 'text-slate-500'}>
                            {drive.isVentoyInstalled
                              ? `Ventoy v${drive.ventoyVersion ?? LATEST_VENTOY_VERSION}`
                              : lang === 'es'
                                ? 'Sin Ventoy'
                                : 'No Ventoy'}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleUnplugUsb(drive.id)}
                        title={t.sidebarUnplug}
                        className="rounded p-1 text-slate-500 transition-colors hover:bg-white/5 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={() => handleToggleVentoy(drive.id)}
                        className="text-[11px] text-slate-400 underline-offset-2 hover:text-cyan-300 hover:underline"
                      >
                        {t.sidebarToggleVentoy}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 border-t border-[#1E2937] pt-3 text-[11px] leading-relaxed text-slate-500">
              {t.sidebarTip}
              <div className="mt-1.5 font-mono text-slate-400">
                Ventoy: {installedCount} / {drives.length}
              </div>
            </div>
          </div>
        </aside>

        {/* Dominant Main Content Area */}
        <main className="min-h-0 min-w-0 flex-1 p-4 sm:p-6">
          {activeTab === 'console' && (
            <InteractiveTerminal
              os={os}
              lang={lang}
              onChangeLang={setLang}
              hostDrives={drives}
              onDriveInstalled={handleDriveInstalled}
              onDrivesUpdated={handleDrivesUpdated}
              resetSignal={resetSignal}
            />
          )}

          {activeTab === 'cli' && (
            <CliRunner
              os={os}
              lang={lang}
              hostDrives={drives}
              onDriveInstalled={handleDriveInstalled}
              onDrivesUpdated={handleDrivesUpdated}
            />
          )}

          {activeTab === 'source' && <SourceExplorer lang={lang} />}
          {activeTab === 'roadmap' && <RoadmapView lang={lang} />}
        </main>
      </div>
    </div>
  );
}

export default App;
