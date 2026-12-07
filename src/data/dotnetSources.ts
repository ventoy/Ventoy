import slnRaw from '../../Ventoy2026/Ventoy2026.sln?raw';
import readmeRaw from '../../Ventoy2026/README.md?raw';
import coreCsprojRaw from '../../Ventoy2026/src/Ventoy2026.Core/Ventoy2026.Core.csproj?raw';
import usbDriveModelRaw from '../../Ventoy2026/src/Ventoy2026.Core/Models/UsbDriveInfo.cs?raw';
import installOptionsRaw from '../../Ventoy2026/src/Ventoy2026.Core/Models/InstallOptions.cs?raw';
import progressModelRaw from '../../Ventoy2026/src/Ventoy2026.Core/Models/OperationProgress.cs?raw';
import localizationRaw from '../../Ventoy2026/src/Ventoy2026.Core/Localization/LocalizationService.cs?raw';
import iDriveDetectorRaw from '../../Ventoy2026/src/Ventoy2026.Core/Services/IDriveDetector.cs?raw';
import winDetectorRaw from '../../Ventoy2026/src/Ventoy2026.Core/Services/WindowsDriveDetector.cs?raw';
import linDetectorRaw from '../../Ventoy2026/src/Ventoy2026.Core/Services/LinuxDriveDetector.cs?raw';
import iBackendRaw from '../../Ventoy2026/src/Ventoy2026.Core/Services/IVentoyBackend.cs?raw';
import existingBackendRaw from '../../Ventoy2026/src/Ventoy2026.Core/Services/ExistingVentoyBackend.cs?raw';
import orchestratorRaw from '../../Ventoy2026/src/Ventoy2026.Core/Services/VentoyOrchestrator.cs?raw';
import cliCsprojRaw from '../../Ventoy2026/src/Ventoy2026.Cli/Ventoy2026.Cli.csproj?raw';
import programRaw from '../../Ventoy2026/src/Ventoy2026.Cli/Program.cs?raw';
import parserRaw from '../../Ventoy2026/src/Ventoy2026.Cli/Cli/CommandLineParser.cs?raw';
import executorRaw from '../../Ventoy2026/src/Ventoy2026.Cli/Cli/CommandExecutor.cs?raw';
import rendererRaw from '../../Ventoy2026/src/Ventoy2026.Cli/Ui/ConsoleRenderer.cs?raw';
import menuRaw from '../../Ventoy2026/src/Ventoy2026.Cli/Ui/InteractiveMenu.cs?raw';

export interface SourceFileEntry {
  path: string;
  group: 'Solution' | 'Ventoy2026.Core' | 'Ventoy2026.Cli';
  content: string;
}

export const DOTNET_SOURCE_FILES: SourceFileEntry[] = [
  { path: 'Ventoy2026/Ventoy2026.sln', group: 'Solution', content: slnRaw },
  { path: 'Ventoy2026/README.md', group: 'Solution', content: readmeRaw },
  { path: 'Ventoy2026/src/Ventoy2026.Cli/Ventoy2026.Cli.csproj', group: 'Ventoy2026.Cli', content: cliCsprojRaw },
  { path: 'Ventoy2026/src/Ventoy2026.Cli/Program.cs', group: 'Ventoy2026.Cli', content: programRaw },
  { path: 'Ventoy2026/src/Ventoy2026.Cli/Ui/InteractiveMenu.cs', group: 'Ventoy2026.Cli', content: menuRaw },
  { path: 'Ventoy2026/src/Ventoy2026.Cli/Ui/ConsoleRenderer.cs', group: 'Ventoy2026.Cli', content: rendererRaw },
  { path: 'Ventoy2026/src/Ventoy2026.Cli/Cli/CommandLineParser.cs', group: 'Ventoy2026.Cli', content: parserRaw },
  { path: 'Ventoy2026/src/Ventoy2026.Cli/Cli/CommandExecutor.cs', group: 'Ventoy2026.Cli', content: executorRaw },
  { path: 'Ventoy2026/src/Ventoy2026.Core/Ventoy2026.Core.csproj', group: 'Ventoy2026.Core', content: coreCsprojRaw },
  { path: 'Ventoy2026/src/Ventoy2026.Core/Services/ExistingVentoyBackend.cs', group: 'Ventoy2026.Core', content: existingBackendRaw },
  { path: 'Ventoy2026/src/Ventoy2026.Core/Services/VentoyOrchestrator.cs', group: 'Ventoy2026.Core', content: orchestratorRaw },
  { path: 'Ventoy2026/src/Ventoy2026.Core/Services/WindowsDriveDetector.cs', group: 'Ventoy2026.Core', content: winDetectorRaw },
  { path: 'Ventoy2026/src/Ventoy2026.Core/Services/LinuxDriveDetector.cs', group: 'Ventoy2026.Core', content: linDetectorRaw },
  { path: 'Ventoy2026/src/Ventoy2026.Core/Services/IDriveDetector.cs', group: 'Ventoy2026.Core', content: iDriveDetectorRaw },
  { path: 'Ventoy2026/src/Ventoy2026.Core/Services/IVentoyBackend.cs', group: 'Ventoy2026.Core', content: iBackendRaw },
  { path: 'Ventoy2026/src/Ventoy2026.Core/Localization/LocalizationService.cs', group: 'Ventoy2026.Core', content: localizationRaw },
  { path: 'Ventoy2026/src/Ventoy2026.Core/Models/UsbDriveInfo.cs', group: 'Ventoy2026.Core', content: usbDriveModelRaw },
  { path: 'Ventoy2026/src/Ventoy2026.Core/Models/InstallOptions.cs', group: 'Ventoy2026.Core', content: installOptionsRaw },
  { path: 'Ventoy2026/src/Ventoy2026.Core/Models/OperationProgress.cs', group: 'Ventoy2026.Core', content: progressModelRaw }
];
