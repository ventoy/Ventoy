import React, { useEffect, useRef, useState } from 'react';
import {
  CLUSTER_OPTIONS,
  type AppLang,
  type FileSystemType,
  type HostOs,
  type InstallConfig,
  type PartitionStyle,
  type SimulatedUsbDrive,
  buildNativeBackendCommand,
  buildNativeUpdateCommand,
  formatMegabytes,
  getAvailableFileSystems,
  getDriveLetter,
  parseReservedSpaceToMb
} from '../types/ventoy';
import { LATEST_VENTOY_VERSION, STRINGS } from '../data/localization';

type Screen =
  | 'main'
  | 'install_step1'
  | 'install_step2'
  | 'install_step3'
  | 'install_step4'
  | 'install_step5'
  | 'install_step5_size'
  | 'install_step6'
  | 'install_step7'
  | 'install_confirm1'
  | 'install_confirm2'
  | 'install_running'
  | 'install_done'
  | 'update_menu'
  | 'update_running'
  | 'update_done'
  | 'language'
  | 'help'
  | 'exited';

interface ProgressSnapshot {
  percent: number;
  stage: string;
  currentDriveLabel?: string;
  batchIndex?: number;
  batchTotal?: number;
}

interface InteractiveTerminalProps {
  os: HostOs;
  lang: AppLang;
  onChangeLang: (lang: AppLang) => void;
  hostDrives: SimulatedUsbDrive[];
  onDriveInstalled: (driveId: string, config: InstallConfig) => void;
  onDrivesUpdated: (driveIds: string[]) => void;
  resetSignal: number;
}

export const InteractiveTerminal: React.FC<InteractiveTerminalProps> = ({
  os,
  lang,
  onChangeLang,
  hostDrives,
  onDriveInstalled,
  onDrivesUpdated,
  resetSignal
}) => {
  const t = STRINGS[lang];
  const [screen, setScreen] = useState<Screen>('main');
  const [inputVal, setInputVal] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Scanned snapshot of drives so "Refresh list" genuinely discovers newly plugged USBs
  const [scannedDrives, setScannedDrives] = useState<SimulatedUsbDrive[]>(hostDrives);

  // Install wizard state
  const [selectedDrive, setSelectedDrive] = useState<SimulatedUsbDrive | null>(null);
  const [partitionStyle, setPartitionStyle] = useState<PartitionStyle>('MBR');
  const [fileSystem, setFileSystem] = useState<FileSystemType>('exFAT');
  const [clusterKey, setClusterKey] = useState<string>('default');
  const [reservedMb, setReservedMb] = useState<number>(0);
  const [align4Kb, setAlign4Kb] = useState<boolean>(true);

  // Execution progress state
  const [progress, setProgress] = useState<ProgressSnapshot>({ percent: 0, stage: '' });
  const [lastNativeCmd, setLastNativeCmd] = useState<string>('');
  const [doneMessage, setDoneMessage] = useState<string>('');
  const [doneCancelled, setDoneCancelled] = useState<boolean>(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setScreen('main');
    setErrorMsg(null);
    setInfoMsg(null);
    setInputVal('');
    setScannedDrives(hostDrives);
  }, [resetSignal]);

  // Keep scannedDrives synchronized on main menu or when OS switches
  useEffect(() => {
    if (screen === 'main') {
      setScannedDrives(hostDrives);
    }
  }, [os, screen, hostDrives]);

  useEffect(() => {
    if (screen !== 'install_running' && screen !== 'update_running' && screen !== 'exited') {
      inputRef.current?.focus();
    }
  }, [screen, errorMsg, infoMsg]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const installedScannedDrives = scannedDrives.filter(d => d.isVentoyInstalled);
  const availableFs = getAvailableFileSystems(os);

  const formatDriveLine = (d: SimulatedUsbDrive) => {
    const letter = getDriveLetter(d, os);
    const suffix = d.isVentoyInstalled
      ? d.ventoyVersion
        ? ` (${t.installedTag} v${d.ventoyVersion})`
        : ` (${t.installedTag})`
      : '';
    return `${letter} - ${d.name} (${d.sizeGb} GB)${suffix}`;
  };

  const runInstallSimulation = (drive: SimulatedUsbDrive, cfg: InstallConfig) => {
    setScreen('install_running');
    setErrorMsg(null);
    setInfoMsg(null);
    setDoneCancelled(false);
    const nativeCmd = buildNativeBackendCommand(drive, cfg, os);
    setLastNativeCmd(nativeCmd);

    const stages: { pct: number; stage: string }[] = [
      { pct: 8, stage: t.stageInit },
      { pct: 22, stage: t.stageUnmount },
      { pct: 42, stage: `${t.stagePartition} (${cfg.partitionStyle})` },
      { pct: 64, stage: `${t.stageFormat} (${cfg.fileSystem})` },
      { pct: 82, stage: t.stageBoot },
      { pct: 92, stage: t.stageAlign },
      { pct: 97, stage: t.stageSync },
      { pct: 100, stage: t.stageDone }
    ];

    let idx = 0;
    setProgress({ percent: stages[0].pct, stage: stages[0].stage, currentDriveLabel: getDriveLetter(drive, os) });

    timerRef.current = window.setInterval(() => {
      idx += 1;
      if (idx < stages.length) {
        setProgress({
          percent: stages[idx].pct,
          stage: stages[idx].stage,
          currentDriveLabel: getDriveLetter(drive, os)
        });
      } else {
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        onDriveInstalled(drive.id, cfg);
        setDoneMessage(`${t.installSuccess} (${getDriveLetter(drive, os)})`);
        setScreen('install_done');
      }
    }, 320);
  };

  const runUpdateSimulation = (targets: SimulatedUsbDrive[]) => {
    setScreen('update_running');
    setErrorMsg(null);
    setInfoMsg(null);
    const cmds = targets.map(d => buildNativeUpdateCommand(d, os));
    setLastNativeCmd(cmds.join(' && '));

    const stepsPerDrive = [
      { pct: 15, stage: t.stageInit },
      { pct: 40, stage: t.stageUnmount },
      { pct: 74, stage: t.stageBoot },
      { pct: 92, stage: t.stageSync },
      { pct: 100, stage: t.stageDone }
    ];

    let driveIdx = 0;
    let stepIdx = 0;

    setProgress({
      percent: stepsPerDrive[0].pct,
      stage: stepsPerDrive[0].stage,
      currentDriveLabel: getDriveLetter(targets[0], os),
      batchIndex: 1,
      batchTotal: targets.length
    });

    timerRef.current = window.setInterval(() => {
      stepIdx += 1;
      if (stepIdx >= stepsPerDrive.length) {
        driveIdx += 1;
        stepIdx = 0;
      }

      if (driveIdx >= targets.length) {
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        onDrivesUpdated(targets.map(d => d.id));
        setDoneMessage(
          targets.length > 1
            ? `${t.updateAllSuccess} (${targets.length} USB -> v${LATEST_VENTOY_VERSION})`
            : `${t.updateSuccess} (${getDriveLetter(targets[0], os)} -> v${LATEST_VENTOY_VERSION})`
        );
        setScreen('update_done');
        return;
      }

      const d = targets[driveIdx];
      setProgress({
        percent: stepsPerDrive[stepIdx].pct,
        stage: stepsPerDrive[stepIdx].stage,
        currentDriveLabel: getDriveLetter(d, os),
        batchIndex: driveIdx + 1,
        batchTotal: targets.length
      });
    }, 260);
  };

  const handleAction = (rawInput: string) => {
    const val = rawInput.trim();
    const low = val.toLowerCase();
    setErrorMsg(null);
    setInfoMsg(null);
    setInputVal('');

    switch (screen) {
      case 'main': {
        if (val === '1') {
          setScannedDrives(hostDrives);
          setPartitionStyle('MBR');
          setFileSystem('exFAT');
          setClusterKey('default');
          setReservedMb(0);
          setAlign4Kb(true);
          setScreen('install_step1');
        } else if (val === '2') {
          setScannedDrives(hostDrives);
          setScreen('update_menu');
        } else if (val === '3') {
          setScreen('language');
        } else if (val === '4') {
          setScreen('help');
        } else if (val === '5') {
          setScreen('exited');
        } else {
          setErrorMsg(t.invalidOption);
        }
        break;
      }

      case 'language': {
        if (val === '0') {
          setScreen('main');
        } else if (val === '1') {
          onChangeLang('es');
          setInfoMsg(STRINGS.es.langChanged);
          setScreen('main');
        } else if (val === '2') {
          onChangeLang('en');
          setInfoMsg(STRINGS.en.langChanged);
          setScreen('main');
        } else {
          setErrorMsg(t.invalidOption);
        }
        break;
      }

      case 'help': {
        if (val === '0' || val === '') {
          setScreen('main');
        } else {
          setErrorMsg(t.invalidOption);
        }
        break;
      }

      case 'update_menu': {
        if (val === '0') {
          setScreen('main');
          return;
        }
        const num = Number(val);
        const hasUpdateAll = installedScannedDrives.length > 1;
        const updateAllNum = installedScannedDrives.length + 1;

        if (Number.isInteger(num)) {
          if (hasUpdateAll && num === updateAllNum) {
            runUpdateSimulation(installedScannedDrives);
            return;
          }
          if (num >= 1 && num <= installedScannedDrives.length) {
            runUpdateSimulation([installedScannedDrives[num - 1]]);
            return;
          }
        }
        setErrorMsg(t.invalidOption);
        break;
      }

      case 'install_step1': {
        if (val === '0') {
          setScreen('main');
          return;
        }
        const refreshIdx = scannedDrives.length + 1;
        const num = Number(val);
        if (Number.isInteger(num)) {
          if (num === refreshIdx) {
            setScannedDrives(hostDrives);
            setInfoMsg(lang === 'es' ? `Lista actualizada (${hostDrives.length} pendrives detectados).` : `List refreshed (${hostDrives.length} USB drives detected).`);
            return;
          }
          if (num >= 1 && num <= scannedDrives.length) {
            setSelectedDrive(scannedDrives[num - 1]);
            setScreen('install_step2');
            return;
          }
        }
        setErrorMsg(t.invalidOption);
        break;
      }

      case 'install_step2': {
        if (val === '0') {
          setScreen('install_step1');
        } else if (val === '' || val === '1') {
          setPartitionStyle('MBR');
          setScreen('install_step3');
        } else if (val === '2') {
          setPartitionStyle('GPT');
          setScreen('install_step3');
        } else {
          setErrorMsg(t.invalidOption);
        }
        break;
      }

      case 'install_step3': {
        if (val === '0') {
          setScreen('install_step2');
          return;
        }
        if (val === '') {
          setFileSystem('exFAT');
          setScreen('install_step4');
          return;
        }
        const num = Number(val);
        if (Number.isInteger(num) && num >= 1 && num <= availableFs.length) {
          setFileSystem(availableFs[num - 1]);
          setScreen('install_step4');
        } else {
          setErrorMsg(t.invalidOption);
        }
        break;
      }

      case 'install_step4': {
        if (val === '0') {
          setScreen('install_step3');
          return;
        }
        if (val === '') {
          setClusterKey('default');
          setScreen('install_step5');
          return;
        }
        const num = Number(val);
        if (Number.isInteger(num) && num >= 1 && num <= CLUSTER_OPTIONS.length) {
          setClusterKey(CLUSTER_OPTIONS[num - 1].key);
          setScreen('install_step5');
        } else {
          setErrorMsg(t.invalidOption);
        }
        break;
      }

      case 'install_step5': {
        if (val === '0') {
          setScreen('install_step4');
          return;
        }
        if (val === '' || low === 'n' || low === 'no') {
          setReservedMb(0);
          setScreen('install_step6');
        } else if (low === 'y' || low === 'yes' || low === 's' || low === 'si' || low === 'sí') {
          setScreen('install_step5_size');
        } else {
          setErrorMsg(t.invalidOption);
        }
        break;
      }

      case 'install_step5_size': {
        if (val === '0') {
          setScreen('install_step5');
          return;
        }
        const parsedMb = parseReservedSpaceToMb(val);
        if (parsedMb === null) {
          setErrorMsg(t.reserveInvalid);
          return;
        }
        const maxMb = selectedDrive ? selectedDrive.sizeGb * 1024 - 64 : 1024 * 64;
        if (parsedMb > maxMb) {
          setErrorMsg(t.reserveTooLarge);
          return;
        }
        setReservedMb(parsedMb);
        setScreen('install_step6');
        break;
      }

      case 'install_step6': {
        if (val === '0') {
          setScreen('install_step5');
          return;
        }
        if (val === '' || low === 'y' || low === 'yes' || low === 's' || low === 'si' || low === 'sí') {
          setAlign4Kb(true);
          setScreen('install_step7');
        } else if (low === 'n' || low === 'no') {
          setAlign4Kb(false);
          setScreen('install_step7');
        } else {
          setErrorMsg(t.invalidOption);
        }
        break;
      }

      case 'install_step7': {
        if (val === '0') {
          setScreen('install_step6');
        } else if (val === '1') {
          setScreen('install_confirm1');
        } else {
          setErrorMsg(t.invalidOption);
        }
        break;
      }

      case 'install_confirm1': {
        if (val === '0') {
          setScreen('install_step7');
          return;
        }
        if (low === 'y' || low === 'yes' || low === 's' || low === 'si' || low === 'sí') {
          setScreen('install_confirm2');
        } else if (val === '' || low === 'n' || low === 'no') {
          setDoneCancelled(true);
          setDoneMessage(t.installCancelled);
          setScreen('install_done');
        } else {
          setErrorMsg(t.invalidOption);
        }
        break;
      }

      case 'install_confirm2': {
        if (val === '0') {
          setScreen('install_step7');
          return;
        }
        if (low === 'y' || low === 'yes' || low === 's' || low === 'si' || low === 'sí') {
          if (selectedDrive) {
            runInstallSimulation(selectedDrive, {
              driveId: selectedDrive.id,
              partitionStyle,
              fileSystem,
              clusterKey,
              reservedSpaceMb: reservedMb,
              align4Kb
            });
          }
        } else if (val === '' || low === 'n' || low === 'no') {
          setDoneCancelled(true);
          setDoneMessage(t.installCancelled);
          setScreen('install_done');
        } else {
          setErrorMsg(t.invalidOption);
        }
        break;
      }

      case 'install_done':
      case 'update_done': {
        setScannedDrives(hostDrives);
        setScreen('main');
        break;
      }

      default:
        break;
    }
  };

  const renderProgressBarBlock = () => {
    const width = 34;
    const filled = Math.round((progress.percent / 100) * width);
    const empty = width - filled;
    const barColor =
      progress.percent >= 100
        ? 'text-emerald-400'
        : progress.percent >= 60
          ? 'text-cyan-400'
          : 'text-sky-400';

    return (
      <div className="my-4 space-y-2.5">
        {progress.batchTotal && progress.batchTotal > 1 && (
          <div className="text-xs text-amber-300">
            [{progress.batchIndex}/{progress.batchTotal}] {progress.currentDriveLabel}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="text-slate-400">[</span>
          <span className={`${barColor} tracking-tighter`}>
            {'█'.repeat(filled)}
            <span className="text-slate-700">{'░'.repeat(empty)}</span>
          </span>
          <span className="text-slate-400">]</span>
          <span className={`font-bold tabular-nums ${barColor}`}>
            {String(progress.percent).padStart(3, ' ')}%
          </span>
        </div>
        <div className="text-xs text-slate-300">{progress.stage}</div>
        {lastNativeCmd && (
          <div className="pt-2 text-xs text-slate-500">
            {t.backendExecuted}: <span className="text-slate-400">{lastNativeCmd}</span>
          </div>
        )}
      </div>
    );
  };

  const OptionRow: React.FC<{
    num: string | number;
    label: string;
    isDefault?: boolean;
    tone?: 'normal' | 'secondary' | 'back' | 'accent';
    onClickValue?: string;
  }> = ({ num, label, isDefault, tone = 'normal', onClickValue }) => {
    const numColor =
      tone === 'back'
        ? 'text-amber-400'
        : tone === 'secondary'
          ? 'text-slate-400'
          : tone === 'accent'
            ? 'text-emerald-400'
            : 'text-cyan-400';

    const textColor =
      tone === 'back'
        ? 'text-amber-300 group-hover:text-amber-200'
        : tone === 'secondary'
          ? 'text-slate-300 group-hover:text-white'
          : tone === 'accent'
            ? 'text-emerald-300 group-hover:text-emerald-200'
            : 'text-slate-100 group-hover:text-white';

    return (
      <button
        type="button"
        onClick={() => handleAction(onClickValue ?? String(num))}
        className="group flex w-full items-center gap-2 rounded px-2 py-1 text-left transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400"
      >
        <span className={`shrink-0 font-semibold tabular-nums ${numColor}`}>[{num}]</span>
        <span className={textColor}>{label}</span>
        {isDefault && (
          <span className="text-xs text-emerald-400">({t.defaultTag})</span>
        )}
      </button>
    );
  };

  const getPromptLabel = (): string => {
    switch (screen) {
      case 'install_step2':
      case 'install_step3':
      case 'install_step4':
        return `${t.promptSelect} [1]`;
      case 'install_step5':
        return t.reservePrompt;
      case 'install_step5_size':
        return t.reserveSizePrompt;
      case 'install_step6':
        return t.alignPrompt;
      case 'install_confirm1':
      case 'install_confirm2':
        return '(Y/N) [N]';
      case 'install_done':
      case 'update_done':
        return t.continuePrompt;
      default:
        return t.promptSelect;
    }
  };

  const selectedClusterObj = CLUSTER_OPTIONS.find(c => c.key === clusterKey) ?? CLUSTER_OPTIONS[0];
  const selectedClusterLabel = lang === 'es' ? selectedClusterObj.labelEs : selectedClusterObj.labelEn;

  return (
    <div
      className="flex h-full flex-col overflow-hidden rounded-lg border border-[#243040] bg-[#070B10]"
      onClick={() => inputRef.current?.focus()}
    >
      {/* Authentic Console Window Titlebar */}
      <div className="flex items-center justify-between border-b border-[#1E2937] bg-[#0E151E] px-4 py-2.5">
        <div className="flex items-center gap-2.5 text-xs text-slate-300">
          <img
            src="/assets/aistudio/Logo_44c49070.png"
            alt="Ventoy 2026 icon"
            referrerPolicy="no-referrer"
            className="h-4 w-4 rounded-full object-cover"
          />
          <span className="font-mono font-semibold text-slate-100">{t.appTitle}</span>
          <span className="text-slate-600">·</span>
          <span className="font-mono text-slate-400">
            {os === 'windows' ? 'ventoy2026.exe (Windows)' : './ventoy2026 (Linux)'}
          </span>
        </div>
        <span className="font-mono text-xs text-cyan-400">{t.appUrl}</span>
      </div>

      {/* Console Viewport */}
      <div className="flex-1 overflow-y-auto p-5 font-mono text-[13px] leading-relaxed text-slate-200 sm:p-6">
        {screen === 'exited' ? (
          <div className="flex h-full flex-col items-start justify-center space-y-4 py-12">
            <div className="text-cyan-400">{t.exitedTitle}</div>
            <div className="text-slate-400">{t.exitedBody}</div>
            <button
              type="button"
              onClick={() => {
                setScannedDrives(hostDrives);
                setScreen('main');
              }}
              className="rounded-md bg-cyan-500 px-4 py-2 font-sans text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400"
            >
              {t.relaunchBtn}
            </button>
          </div>
        ) : (
          <div className="max-w-3xl space-y-4">
            {/* ASCII Box Header */}
            <div className="overflow-x-auto whitespace-pre text-cyan-400">
              <div>╔══════════════════════════════════════════════════════════════╗</div>
              <div>
                ║
                <span className="font-bold text-white">
                  {t.appTitle.padStart(Math.floor((62 + t.appTitle.length) / 2)).padEnd(62)}
                </span>
                ║
              </div>
              <div>
                ║
                <span className="text-cyan-300">
                  {t.appUrl.padStart(Math.floor((62 + t.appUrl.length) / 2)).padEnd(62)}
                </span>
                ║
              </div>
              <div>
                ║
                <span className="text-slate-400">
                  {t.appSubtitle.padStart(Math.floor((62 + t.appSubtitle.length) / 2)).padEnd(62)}
                </span>
                ║
              </div>
              <div>╚══════════════════════════════════════════════════════════════╝</div>
            </div>

            {infoMsg && <div className="text-emerald-400">✓ {infoMsg}</div>}
            {errorMsg && <div className="text-rose-400">✗ {errorMsg}</div>}

            {/* MAIN MENU */}
            {screen === 'main' && (
              <div className="space-y-1">
                <div className="mb-2 font-semibold text-amber-300">{t.mainMenuHeader}</div>
                <OptionRow num={1} label={t.optInstall} />
                <OptionRow num={2} label={t.optUpdate} />
                <OptionRow num={3} label={t.optLanguage} />
                <OptionRow num={4} label={t.optHelp} />
                <OptionRow num={5} label={t.optExit} />
              </div>
            )}

            {/* LANGUAGE MENU */}
            {screen === 'language' && (
              <div className="space-y-1">
                <div className="mb-2 font-semibold text-amber-300">{t.langHeader}</div>
                <OptionRow num={1} label="Español" isDefault={lang === 'es'} />
                <OptionRow num={2} label="English" isDefault={lang === 'en'} />
                <div className="pt-2">
                  <OptionRow num={0} label={`← ${t.backOption}`} tone="back" />
                </div>
              </div>
            )}

            {/* HELP SCREEN */}
            {screen === 'help' && (
              <div className="space-y-3">
                <div className="font-semibold text-amber-300">{t.helpHeader}</div>
                <p className="text-slate-300">{t.helpIntro}</p>
                <p className="text-slate-300">{t.helpInteractive}</p>
                <div className="pt-1 font-semibold text-cyan-300">{t.helpCommandsTitle}</div>
                <div className="space-y-1.5 rounded border border-[#1E2937] bg-[#0B1117] p-3 text-xs text-slate-300">
                  <div><span className="text-emerald-400">ventoy2026 list</span> [--installed-only] [--json]</div>
                  <div><span className="text-emerald-400">ventoy2026 install</span> --drive &lt;{os === 'windows' ? 'E:' : '/dev/sdb'}&gt; [--partition mbr|gpt] [--fs exfat|ntfs|fat32|udf{os === 'linux' ? '|ext4|btrfs|xfs' : ''}] [--cluster default|2kb..32mb] [--reserve 1gb|512mb] [--align4k true|false] [--yes]</div>
                  <div><span className="text-emerald-400">ventoy2026 update</span> --drive &lt;{os === 'windows' ? 'E:' : '/dev/sdb'}&gt; [--yes]</div>
                  <div><span className="text-emerald-400">ventoy2026 update</span> --all [--yes]</div>
                  <div><span className="text-emerald-400">ventoy2026</span> --lang &lt;es|en&gt; | --help | --version | --dry-run | --json-progress</div>
                </div>
                <div className="pt-2">
                  <OptionRow num={0} label={`← ${t.backOption}`} tone="back" />
                </div>
              </div>
            )}

            {/* UPDATE MENU */}
            {screen === 'update_menu' && (
              <div className="space-y-1">
                <div className="mb-2 font-semibold text-amber-300">{t.updateHeader}</div>
                {installedScannedDrives.length === 0 ? (
                  <div className="py-2 text-amber-300">! {t.updateNone}</div>
                ) : (
                  <>
                    <div className="pb-1 text-slate-400">{t.updateHint}</div>
                    {installedScannedDrives.map((d, idx) => (
                      <OptionRow key={d.id} num={idx + 1} label={formatDriveLine(d)} />
                    ))}
                    {installedScannedDrives.length > 1 && (
                      <div className="pt-2">
                        <OptionRow
                          num={installedScannedDrives.length + 1}
                          label={`${t.updateAll} (${installedScannedDrives.length})`}
                          tone="accent"
                        />
                      </div>
                    )}
                  </>
                )}
                <div className="pt-2">
                  <OptionRow num={0} label={`← ${t.backOption}`} tone="back" />
                </div>
              </div>
            )}

            {/* INSTALL STEP 1: SELECT DRIVE + REFRESH */}
            {screen === 'install_step1' && (
              <div className="space-y-1">
                <div className="mb-2 font-semibold text-amber-300">{t.step1Header}</div>
                {scannedDrives.length === 0 ? (
                  <div className="py-2 text-amber-300">! {t.noDrivesFound}</div>
                ) : (
                  scannedDrives.map((d, idx) => (
                    <OptionRow key={d.id} num={idx + 1} label={formatDriveLine(d)} />
                  ))
                )}
                <div className="pt-2">
                  <OptionRow
                    num={scannedDrives.length + 1}
                    label={t.refreshList}
                    tone="secondary"
                  />
                </div>
                <div className="pt-1">
                  <OptionRow num={0} label={`← ${t.backOption}`} tone="back" />
                </div>
              </div>
            )}

            {/* INSTALL STEP 2: PARTITION STYLE */}
            {screen === 'install_step2' && (
              <div className="space-y-1">
                <div className="mb-2 font-semibold text-amber-300">{t.step2Header}</div>
                <OptionRow num={1} label="MBR" isDefault />
                <OptionRow num={2} label="GPT" />
                <div className="pt-2">
                  <OptionRow num={0} label={`← ${t.backOption}`} tone="back" />
                </div>
              </div>
            )}

            {/* INSTALL STEP 3: FILESYSTEM */}
            {screen === 'install_step3' && (
              <div className="space-y-1">
                <div className="mb-2 font-semibold text-amber-300">{t.step3Header}</div>
                {availableFs.map((fs, idx) => (
                  <OptionRow key={fs} num={idx + 1} label={fs} isDefault={fs === 'exFAT'} />
                ))}
                <div className="pt-2">
                  <OptionRow num={0} label={`← ${t.backOption}`} tone="back" />
                </div>
              </div>
            )}

            {/* INSTALL STEP 4: CLUSTER SIZE */}
            {screen === 'install_step4' && (
              <div className="space-y-1">
                <div className="mb-2 font-semibold text-amber-300">{t.step4Header}</div>
                <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                  {CLUSTER_OPTIONS.map((c, idx) => (
                    <OptionRow
                      key={c.key}
                      num={idx + 1}
                      label={lang === 'es' ? c.labelEs : c.labelEn}
                      isDefault={c.key === 'default'}
                    />
                  ))}
                </div>
                <div className="pt-2">
                  <OptionRow num={0} label={`← ${t.backOption}`} tone="back" />
                </div>
              </div>
            )}

            {/* INSTALL STEP 5: RESERVE SPACE Y/N */}
            {screen === 'install_step5' && (
              <div className="space-y-1">
                <div className="mb-2 font-semibold text-amber-300">{t.step5Header}</div>
                <div className="pb-2 text-slate-300">{t.reservePrompt}</div>
                <OptionRow num="N" label={t.no} isDefault onClickValue="n" />
                <OptionRow num="Y" label={t.yes} onClickValue="y" />
                <div className="pt-2">
                  <OptionRow num={0} label={`← ${t.backOption}`} tone="back" />
                </div>
              </div>
            )}

            {/* INSTALL STEP 5 SIZE INPUT */}
            {screen === 'install_step5_size' && (
              <div className="space-y-2">
                <div className="font-semibold text-amber-300">{t.step5Header}</div>
                <div className="text-slate-300">{t.reserveSizePrompt}</div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {['512mb', '1gb', '2gb', '4gb'].map(preset => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleAction(preset)}
                      className="rounded border border-[#243040] bg-[#0F1722] px-2.5 py-1 text-xs text-cyan-300 transition-colors hover:border-cyan-500/60 hover:text-white"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <div className="pt-2">
                  <OptionRow num={0} label={`← ${t.backOption}`} tone="back" />
                </div>
              </div>
            )}

            {/* INSTALL STEP 6: ALIGN 4KB */}
            {screen === 'install_step6' && (
              <div className="space-y-1">
                <div className="mb-2 font-semibold text-amber-300">{t.step6Header}</div>
                <div className="pb-2 text-slate-300">{t.alignPrompt}</div>
                <OptionRow num="Y" label={t.yes} isDefault onClickValue="y" />
                <OptionRow num="N" label={t.no} onClickValue="n" />
                <div className="pt-2">
                  <OptionRow num={0} label={`← ${t.backOption}`} tone="back" />
                </div>
              </div>
            )}

            {/* INSTALL STEP 7: SUMMARY */}
            {screen === 'install_step7' && selectedDrive && (
              <div className="space-y-2">
                <div className="font-semibold text-amber-300">{t.step7Header}</div>
                <div className="space-y-1 rounded border border-[#1E2937] bg-[#0B1117] p-3 text-xs sm:text-[13px]">
                  <div><span className="inline-block w-52 text-slate-400">{t.sumDrive}</span>: <span className="text-white">{formatDriveLine(selectedDrive)}</span></div>
                  <div><span className="inline-block w-52 text-slate-400">{t.sumPartition}</span>: <span className="text-cyan-300">{partitionStyle}</span></div>
                  <div><span className="inline-block w-52 text-slate-400">{t.sumFs}</span>: <span className="text-cyan-300">{fileSystem}</span></div>
                  <div><span className="inline-block w-52 text-slate-400">{t.sumCluster}</span>: <span className="text-cyan-300">{selectedClusterLabel}</span></div>
                  <div><span className="inline-block w-52 text-slate-400">{t.sumReserve}</span>: <span className="text-cyan-300">{reservedMb > 0 ? formatMegabytes(reservedMb) : t.reserveNone}</span></div>
                  <div><span className="inline-block w-52 text-slate-400">{t.sumAlign}</span>: <span className="text-cyan-300">{align4Kb ? t.yes : t.no}</span></div>
                </div>
                <div className="pt-1">
                  <OptionRow num={1} label={t.startInstall} tone="accent" />
                  <OptionRow num={0} label={`← ${t.backOption}`} tone="back" />
                </div>
              </div>
            )}

            {/* DOUBLE CONFIRMATION 1 & 2 */}
            {(screen === 'install_confirm1' || screen === 'install_confirm2') && selectedDrive && (
              <div className="space-y-2">
                <div className="font-semibold text-amber-300">{t.step7Header}</div>
                <div className="rounded border border-rose-500/40 bg-rose-950/20 p-3 text-rose-200">
                  ! {screen === 'install_confirm1' ? t.confirm1 : t.confirm2}
                  <div className="mt-1 text-xs text-rose-300">
                    {getDriveLetter(selectedDrive, os)} — {selectedDrive.name} ({selectedDrive.sizeGb} GB)
                  </div>
                </div>
                <OptionRow num="Y" label={t.yes} onClickValue="y" />
                <OptionRow num="N" label={t.no} isDefault onClickValue="n" />
                <div className="pt-1">
                  <OptionRow num={0} label={`← ${t.backOption}`} tone="back" />
                </div>
              </div>
            )}

            {/* RUNNING PROGRESS */}
            {(screen === 'install_running' || screen === 'update_running') && (
              <div>
                <div className="font-semibold text-amber-300">
                  {screen === 'install_running'
                    ? `${t.installRunning} ${progress.currentDriveLabel ?? ''}`
                    : `${t.updateRunning} ${progress.currentDriveLabel ?? ''}`}
                </div>
                {renderProgressBarBlock()}
              </div>
            )}

            {/* COMPLETED */}
            {(screen === 'install_done' || screen === 'update_done') && (
              <div className="space-y-3">
                {!doneCancelled && renderProgressBarBlock()}
                <div className={doneCancelled ? 'text-amber-300' : 'text-emerald-400 font-semibold'}>
                  {doneCancelled ? `! ${doneMessage}` : `✓ ${doneMessage}`}
                </div>
                <button
                  type="button"
                  onClick={() => handleAction('')}
                  className="rounded border border-[#243040] bg-[#121A24] px-3.5 py-2 text-xs text-slate-100 transition-colors hover:border-cyan-500/50 hover:text-cyan-300"
                >
                  {t.continuePrompt}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Keyboard Prompt Footer */}
      {screen !== 'exited' && screen !== 'install_running' && screen !== 'update_running' && (
        <form
          onSubmit={e => {
            e.preventDefault();
            handleAction(inputVal);
          }}
          className="flex items-center gap-2 border-t border-[#1E2937] bg-[#0B1117] px-4 py-3 font-mono text-xs sm:text-[13px]"
        >
          <span className="shrink-0 text-cyan-400">&gt;</span>
          <span className="hidden shrink-0 text-slate-400 sm:inline">{getPromptLabel()}:</span>
          <input
            ref={inputRef}
            type="text"
            value={inputVal}
            onChange={e => setInputVal(e.target.value)}
            placeholder={
              screen === 'install_step5_size'
                ? '1gb / 512mb'
                : lang === 'es'
                  ? 'Escribe una opción y pulsa Enter...'
                  : 'Type option and press Enter...'
            }
            className="w-full bg-transparent text-white placeholder-slate-600 focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 rounded bg-[#182330] px-3 py-1.5 font-sans text-xs font-medium text-slate-200 transition-colors hover:bg-cyan-500 hover:text-slate-950"
          >
            Enter
          </button>
        </form>
      )}
    </div>
  );
};
