import React from 'react';
import type { AppLang } from '../types/ventoy';

interface RoadmapViewProps {
  lang: AppLang;
}

export const RoadmapView: React.FC<RoadmapViewProps> = ({ lang }) => {
  const isEs = lang === 'es';

  const phases = [
    {
      num: '01',
      status: isEs ? 'Implementada' : 'Implemented',
      statusTone: 'text-emerald-400',
      title: isEs ? 'Consola multiplataforma .NET 11 (Windows & Linux)' : 'Cross-Platform .NET 11 Console (Windows & Linux)',
      desc: isEs
        ? 'Menú interactivo bilingüe (ES/EN automático), detección de pendrives USB con estado "(instalado)", asistente de instalación en 7 pasos con refresco, MBR/GPT, exFAT/NTFS/FAT32/UDF y formatos Linux, 16 tamaños de cluster, reserva de espacio GB/MB, alineación 4KB, doble confirmación Y/N, actualización individual o "Actualizar todos", barra de progreso a color y modo CLI completo delegando de forma segura al motor nativo de Ventoy.'
        : 'Bilingual interactive console (auto ES/EN), USB drive detection with "(installed)" tag, 7-step install wizard with live refresh, MBR/GPT, exFAT/NTFS/FAT32/UDF plus native Linux filesystems, 16 cluster sizes, GB/MB reserved space, 4KB alignment, double Y/N confirmation, single or conditional "Update all", colored progress bar, and full CLI arguments delegating safely to the native Ventoy engine.'
    },
    {
      num: '02',
      status: isEs ? 'Siguiente fase' : 'Next phase',
      statusTone: 'text-cyan-400',
      title: isEs ? 'Gestor de imágenes ISO y orden de arranque' : 'ISO Image Manager & Boot Order Menu',
      desc: isEs
        ? 'Copia de imágenes ISO/WIM/IMG/VHD al pendrive con verificación SHA-256 y configuración visual/CLI de ventoy.json (menu_alias, orden de carga, temas y persistencia).'
        : 'Copy ISO/WIM/IMG/VHD images onto the USB drive with SHA-256 verification and manage ventoy.json boot order, menu aliases, themes, and persistence.'
    },
    {
      num: '03',
      status: isEs ? 'Planificada' : 'Planned',
      statusTone: 'text-slate-400',
      title: isEs ? 'Aplicación de escritorio WinForms sobre la CLI' : 'WinForms Desktop UI Driving the CLI',
      desc: isEs
        ? 'Interfaz gráfica limpia y moderna en Windows que invoca ventoy2026.exe con --json y --json-progress (ya implementados en la Fase 1) para mantener una única fuente de verdad.'
        : 'Clean Windows desktop UI invoking ventoy2026.exe via --json and --json-progress (already wired in Phase 1) to keep a single authoritative backend.'
    },
    {
      num: '04',
      status: isEs ? 'Planificada' : 'Planned',
      statusTone: 'text-slate-400',
      title: isEs ? 'Configurador de instalaciones desatendidas' : 'Unattended Installation Profile Builder',
      desc: isEs
        ? 'Generación guiada de plantillas autounattend.xml para Windows y preseed/kickstart/cloud-init para Linux vinculadas automáticamente mediante el plugin auto_installation de Ventoy.'
        : 'Guided generation of Windows autounattend.xml and Linux preseed/kickstart/cloud-init templates automatically linked through Ventoy auto_installation plugin.'
    }
  ];

  return (
    <div className="h-full overflow-y-auto rounded-lg border border-[#243040] bg-[#0E151E] p-6 sm:p-8">
      <div className="max-w-3xl space-y-8">
        <div className="space-y-2 border-b border-[#243040] pb-6">
          <div className="text-xs font-medium text-cyan-400">
            Ventoy 2026 by CroketWorld · https://croket.tech
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white">
            {isEs ? 'Arquitectura y Hoja de Ruta' : 'Architecture & Roadmap'}
          </h2>
          <p className="text-sm leading-relaxed text-slate-400">
            {isEs
              ? 'El proyecto separa Ventoy2026.Core (detección de discos, localización y puente seguro hacia el código nativo de Ventoy en /INSTALL) de Ventoy2026.Cli (menú interactivo y argumentos CLI con salida JSON preparada para WinForms).'
              : 'The solution separates Ventoy2026.Core (drive discovery, localization, and safe bridge to native Ventoy binaries in /INSTALL) from Ventoy2026.Cli (interactive TUI and JSON-enabled CLI ready for WinForms).'}
          </p>
        </div>

        <div className="divide-y divide-[#1E2937]">
          {phases.map(p => (
            <div key={p.num} className="py-5 first:pt-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base font-semibold text-white">
                  {p.num}. {p.title}
                </h3>
                <span className={`font-mono text-xs font-medium ${p.statusTone}`}>{p.status}</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{p.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
