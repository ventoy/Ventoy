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
  getAvailableFileSystems,
  getDriveLetter,
  parseReservedSpaceToMb
} from '../types/ventoy';
import { LATEST_VENTOY_VERSION, STRINGS } from '../data/localization';

interface CliLine {
  id: number;
  text: string;
  tone?: 'default' | 'cmd' | 'success' | 'warn' | 'error' | 'cyan' | 'muted';
}

interface CliRunnerProps {
  os: HostOs;
  lang: AppLang;
  hostDrives: SimulatedUsbDrive[];
  onDriveInstalled: (driveId: string, config: InstallConfig) => void;
  onDrivesUpdated: (driveIds: string[]) => void;
}

export const CliRunner: React.FC<CliRunnerProps> = ({
  os,
  lang,
  hostDrives,
  onDriveInstalled,
  onDrivesUpdated
}) => {
  const t = STRINGS[lang];
  const [commandInput, setCommandInput] = useState('');
  const [lines, setLines] = useState<CliLine[]>([
    {
      id: 1,
      tone: 'cyan',
      text: `${t.appTitle} — CLI Mode (${t.appUrl})`
    },
    {
      id: 2,
      tone: 'muted',
      text:
        lang === 'es'
          ? 'Escribe un comando de ventoy2026 o elige un ejemplo rápido abajo.'
          : 'Type a ventoy2026 command or click a quick example below.'
    }
  ]);
  const [runningPct, setRunningPct] = useState<number | null>(null);
  const [runningStage, setRunningStage] = useState<string>('');
  const endRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(10);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines, runningPct]);

  const appendLines = (newLines: Omit<CliLine, 'id'>[]) => {
    setLines(prev => [
      ...prev,
      ...newLines.map(l => ({ ...l, id: nextId.current++ }))
    ]);
  };

  const sampleDrive = hostDrives[0];
  const sampleDriveId = sampleDrive ? getDriveLetter(sampleDrive, os) : os === 'windows' ? 'E:' : '/dev/sdb';

  const quickCommands = [
    'ventoy2026 --help',
    'ventoy2026 list',
    'ventoy2026 list --json',
    `ventoy2026 install --drive ${sampleDriveId} --partition gpt --fs ${os === 'linux' ? 'ext4' : 'ntfs'} --cluster 64kb --reserve 1gb --align4k true --yes`,
    'ventoy2026 update --all --yes',
    'ventoy2026 --version'
  ];

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed || runningPct !== null) return;

    const promptPrefix = os === 'windows' ? 'PS C:\\Ventoy2026> ' : 'root@linux:~/Ventoy2026# ';
    appendLines([{ tone: 'cmd', text: `${promptPrefix}${trimmed}` }]);
    setCommandInput('');

    const tokens = trimmed.split(/\s+/);
    const first = tokens[0].toLowerCase();
    const args = first === 'ventoy2026' || first === './ventoy2026' || first === 'ventoy2026.exe'
      ? tokens.slice(1)
      : tokens;

    if (args.length === 0 || args[0] === '--help' || args[0] === '-h' || args[0] === 'help') {
      appendLines([
        { tone: 'cyan', text: `${t.appTitle} (${t.appUrl})` },
        { text: 'Usage: ventoy2026 <list|install|update> [options]' },
        { tone: 'muted', text: '  list [--installed-only] [--json]' },
        { tone: 'muted', text: '  install --drive <E:|/dev/sdb> [--partition mbr|gpt] [--fs exfat|ntfs|fat32|udf|...] [--cluster default|2kb..32mb] [--reserve 1gb|512mb] [--align4k true|false] [--yes] [--json-progress]' },
        { tone: 'muted', text: '  update --drive <E:|/dev/sdb> | --all [--yes] [--json-progress]' },
        { tone: 'muted', text: '  --lang <es|en>  --dry-run  --version  --help' }
      ]);
      return;
    }

    if (args[0] === '--version' || args[0] === '-v' || args[0] === 'version') {
      appendLines([{ tone: 'success', text: `${t.appTitle} — v1.0.0 (.NET 11) — ${t.appUrl}` }]);
      return;
    }

    const cmd = args[0].toLowerCase();
    const hasFlag = (f: string) => args.some(a => a.toLowerCase() === f);
    const getVal = (f: string) => {
      const idx = args.findIndex(a => a.toLowerCase() === f);
      return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : undefined;
    };

    if (cmd === 'list') {
      const installedOnly = hasFlag('--installed-only');
      const jsonMode = hasFlag('--json');
      const list = installedOnly ? hostDrives.filter(d => d.isVentoyInstalled) : hostDrives;

      if (jsonMode) {
        const payload = list.map(d => ({
          devicePath: os === 'windows' ? `\\\\.\\PhysicalDrive${d.winPhyDrive}` : d.linuxPath,
          driveLetterOrMount: getDriveLetter(d, os),
          name: d.name,
          sizeGb: d.sizeGb,
          isVentoyInstalled: d.isVentoyInstalled,
          installedVentoyVersion: d.ventoyVersion
        }));
        appendLines([{ tone: 'muted', text: JSON.stringify(payload, null, 2) }]);
        return;
      }

      if (list.length === 0) {
        appendLines([{ tone: 'warn', text: installedOnly ? t.updateNone : t.noDrivesFound }]);
        return;
      }

      appendLines(
        list.map((d, i) => ({
          text: `  ${i + 1}. ${getDriveLetter(d, os)} - ${d.name} (${d.sizeGb} GB)${d.isVentoyInstalled ? ` (${t.installedTag} v${d.ventoyVersion})` : ''}`
        }))
      );
      return;
    }

    if (cmd === 'install') {
      const driveArg = getVal('--drive') || getVal('-d');
      if (!driveArg) {
        appendLines([{ tone: 'error', text: lang === 'es' ? 'Error: falta --drive <E:|/dev/sdb>.' : 'Error: missing --drive <E:|/dev/sdb>.' }]);
        return;
      }

      const normArg = driveArg.toLowerCase().replace(/:$/, '');
      const target = hostDrives.find(
        d => getDriveLetter(d, os).toLowerCase().replace(/:$/, '') === normArg
      );
      if (!target) {
        appendLines([{ tone: 'error', text: lang === 'es' ? `Pendrive '${driveArg}' no encontrado.` : `USB drive '${driveArg}' not found.` }]);
        return;
      }

      const partArg = (getVal('--partition') || getVal('-p') || 'mbr').toUpperCase();
      const partitionStyle: PartitionStyle = partArg === 'GPT' ? 'GPT' : 'MBR';

      const fsArg = (getVal('--fs') || getVal('-f') || 'exfat').toLowerCase();
      const availFs = getAvailableFileSystems(os);
      const matchedFs = availFs.find(f => f.toLowerCase() === fsArg);
      if (!matchedFs) {
        appendLines([{ tone: 'error', text: `Unsupported filesystem '${fsArg}' on ${os}. Available: ${availFs.join(', ')}` }]);
        return;
      }

      const clusterArg = (getVal('--cluster') || getVal('-c') || 'default').toLowerCase();
      const clusterMatch = CLUSTER_OPTIONS.find(c => c.key === clusterArg);
      if (!clusterMatch) {
        appendLines([{ tone: 'error', text: `Invalid --cluster '${clusterArg}'. Use default, 2kb..512kb, or 1mb..32mb.` }]);
        return;
      }

      const reserveArg = getVal('--reserve') || getVal('-r');
      let reservedSpaceMb = 0;
      if (reserveArg) {
        const parsed = parseReservedSpaceToMb(reserveArg);
        if (parsed === null) {
          appendLines([{ tone: 'error', text: `Invalid --reserve '${reserveArg}'. Example: 1gb or 512mb.` }]);
          return;
        }
        reservedSpaceMb = parsed;
      }

      const alignArg = (getVal('--align4k') || 'true').toLowerCase();
      const align4Kb = alignArg !== 'false' && alignArg !== '0' && alignArg !== 'n';
      const jsonProgress = hasFlag('--json-progress');

      const cfg: InstallConfig = {
        driveId: target.id,
        partitionStyle,
        fileSystem: matchedFs as FileSystemType,
        clusterKey: clusterMatch.key,
        reservedSpaceMb,
        align4Kb
      };

      const nativeCmd = buildNativeBackendCommand(target, cfg, os);
      appendLines([{ tone: 'muted', text: `Backend: ${nativeCmd}` }]);

      const steps = [
        { pct: 20, stage: t.stagePartition },
        { pct: 55, stage: t.stageFormat },
        { pct: 85, stage: t.stageBoot },
        { pct: 100, stage: t.stageDone }
      ];
      let idx = 0;
      setRunningPct(steps[0].pct);
      setRunningStage(steps[0].stage);
      if (jsonProgress) {
        appendLines([{ tone: 'muted', text: JSON.stringify({ Percentage: steps[0].pct, Stage: steps[0].stage }) }]);
      }

      const timer = window.setInterval(() => {
        idx += 1;
        if (idx < steps.length) {
          setRunningPct(steps[idx].pct);
          setRunningStage(steps[idx].stage);
          if (jsonProgress) {
            appendLines([{ tone: 'muted', text: JSON.stringify({ Percentage: steps[idx].pct, Stage: steps[idx].stage }) }]);
          }
        } else {
          window.clearInterval(timer);
          setRunningPct(null);
          setRunningStage('');
          onDriveInstalled(target.id, cfg);
          appendLines([{ tone: 'success', text: `✓ ${t.installSuccess} (${getDriveLetter(target, os)})` }]);
        }
      }, 300);
      return;
    }

    if (cmd === 'update') {
      const all = hasFlag('--all') || hasFlag('-a');
      const driveArg = getVal('--drive') || getVal('-d');
      const installed = hostDrives.filter(d => d.isVentoyInstalled);

      let targets: SimulatedUsbDrive[] = [];
      if (all) {
        targets = installed;
      } else if (driveArg) {
        const norm = driveArg.toLowerCase().replace(/:$/, '');
        const found = installed.find(d => getDriveLetter(d, os).toLowerCase().replace(/:$/, '') === norm);
        if (found) targets = [found];
      } else {
        appendLines([{ tone: 'error', text: 'Specify --drive <E:|/dev/sdb> or --all.' }]);
        return;
      }

      if (targets.length === 0) {
        appendLines([{ tone: 'warn', text: t.updateNone }]);
        return;
      }

      appendLines([{ tone: 'muted', text: `Backend: ${targets.map(d => buildNativeUpdateCommand(d, os)).join(' && ')}` }]);

      let pct = 25;
      setRunningPct(pct);
      setRunningStage(t.stageBoot);
      const timer = window.setInterval(() => {
        pct += 25;
        if (pct <= 100) {
          setRunningPct(pct);
          setRunningStage(pct === 100 ? t.stageDone : t.stageSync);
        } else {
          window.clearInterval(timer);
          setRunningPct(null);
          setRunningStage('');
          onDrivesUpdated(targets.map(d => d.id));
          appendLines([
            {
              tone: 'success',
              text: `✓ ${targets.length > 1 ? t.updateAllSuccess : t.updateSuccess} (v${LATEST_VENTOY_VERSION})`
            }
          ]);
        }
      }, 280);
      return;
    }

    appendLines([{ tone: 'error', text: `Unknown command '${args[0]}'. Run 'ventoy2026 --help'.` }]);
  };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-lg border border-[#243040] bg-[#070B10]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2937] bg-[#0E151E] px-4 py-2.5">
        <span className="font-mono text-xs font-semibold text-slate-200">
          {os === 'windows' ? 'PowerShell — ventoy2026.exe' : 'bash — ./ventoy2026'}
        </span>
        <button
          type="button"
          onClick={() => setLines([])}
          className="text-xs text-slate-400 transition-colors hover:text-white"
        >
          {lang === 'es' ? 'Limpiar salida' : 'Clear output'}
        </button>
      </div>

      {/* Quick command bar */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#1E2937] bg-[#0B1117] px-4 py-2.5">
        {quickCommands.map(cmd => (
          <button
            key={cmd}
            type="button"
            onClick={() => runCommand(cmd)}
            disabled={runningPct !== null}
            className="rounded border border-[#243040] bg-[#121A24] px-2.5 py-1 font-mono text-[11px] text-slate-300 transition-colors hover:border-cyan-500/60 hover:text-cyan-300 disabled:opacity-50"
          >
            {cmd.length > 52 ? `${cmd.slice(0, 52)}...` : cmd}
          </button>
        ))}
      </div>

      {/* Output stream */}
      <div className="flex-1 overflow-y-auto p-4 font-mono text-xs leading-relaxed sm:p-5 sm:text-[13px]">
        <div className="space-y-1.5">
          {lines.map(line => {
            const cls =
              line.tone === 'cmd'
                ? 'text-white font-semibold pt-2'
                : line.tone === 'success'
                  ? 'text-emerald-400'
                  : line.tone === 'warn'
                    ? 'text-amber-300'
                    : line.tone === 'error'
                      ? 'text-rose-400'
                      : line.tone === 'cyan'
                        ? 'text-cyan-400 font-semibold'
                        : line.tone === 'muted'
                          ? 'text-slate-400'
                          : 'text-slate-200';
            return (
              <pre key={line.id} className={`whitespace-pre-wrap break-all ${cls}`}>
                {line.text}
              </pre>
            );
          })}

          {runningPct !== null && (
            <div className="py-2 text-cyan-400">
              [{'█'.repeat(Math.round((runningPct / 100) * 30))}
              <span className="text-slate-700">{'░'.repeat(30 - Math.round((runningPct / 100) * 30))}</span>]{' '}
              <span className="font-bold tabular-nums">{runningPct}%</span>{' '}
              <span className="text-slate-400">{runningStage}</span>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>

      {/* Shell input */}
      <form
        onSubmit={e => {
          e.preventDefault();
          runCommand(commandInput);
        }}
        className="flex items-center gap-2 border-t border-[#1E2937] bg-[#0B1117] px-4 py-3 font-mono text-xs sm:text-[13px]"
      >
        <span className="shrink-0 text-emerald-400">
          {os === 'windows' ? 'PS>' : '#'}
        </span>
        <input
          type="text"
          value={commandInput}
          onChange={e => setCommandInput(e.target.value)}
          disabled={runningPct !== null}
          placeholder="ventoy2026 list --json"
          className="w-full bg-transparent text-white placeholder-slate-600 focus:outline-none"
        />
        <button
          type="submit"
          disabled={runningPct !== null}
          className="shrink-0 rounded bg-cyan-500 px-3 py-1.5 font-sans text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400 disabled:opacity-50"
        >
          {lang === 'es' ? 'Ejecutar' : 'Run'}
        </button>
      </form>
    </div>
  );
};
