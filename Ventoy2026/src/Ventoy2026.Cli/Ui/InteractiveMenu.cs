using Ventoy2026.Core.Localization;
using Ventoy2026.Core.Models;
using Ventoy2026.Core.Services;

namespace Ventoy2026.Cli.Ui;

/// <summary>
/// Full interactive console menu and step-by-step installation/update wizard.
/// Every sub-screen provides a "Back" option at the bottom.
/// </summary>
public sealed class InteractiveMenu(VentoyOrchestrator orchestrator, ConsoleRenderer ui, bool dryRun = false)
{
    public async Task RunAsync(CancellationToken ct = default)
    {
        var loc = orchestrator.Localization;

        while (!ct.IsCancellationRequested)
        {
            ui.RenderMainHeader();
            ConsoleRenderer.WriteColored($"  {loc.T("menu.main.header")}", ConsoleColor.Yellow);
            Console.WriteLine();

            ui.RenderOption(1, loc.T("menu.main.install"));
            ui.RenderOption(2, loc.T("menu.main.update"));
            ui.RenderOption(3, loc.T("menu.main.language"));
            ui.RenderOption(4, loc.T("menu.main.help"));
            ui.RenderOption(5, loc.T("menu.main.exit"));

            var input = ui.ReadPrompt(loc.T("menu.prompt"));
            switch (input)
            {
                case "1":
                    await RunInstallWizardAsync(ct);
                    break;
                case "2":
                    await RunUpdateMenuAsync(ct);
                    break;
                case "3":
                    RunLanguageMenu();
                    break;
                case "4":
                    RunHelpScreen();
                    break;
                case "5":
                    Console.WriteLine();
                    ui.WriteInfo(loc.T("menu.bye"));
                    return;
                default:
                    ui.WriteError(loc.T("menu.invalid"));
                    await Task.Delay(900, ct);
                    break;
            }
        }
    }

    private void RunLanguageMenu()
    {
        var loc = orchestrator.Localization;
        while (true)
        {
            ui.RenderSectionHeader(loc.T("lang.header"));
            ui.RenderOption(1, loc.T("lang.es"), isDefault: loc.CurrentLanguage == AppLanguage.Spanish);
            ui.RenderOption(2, loc.T("lang.en"), isDefault: loc.CurrentLanguage == AppLanguage.English);
            ui.RenderBackOption(0);

            var choice = ui.ReadPrompt(loc.T("menu.prompt"));
            if (choice == "0") return;

            if (choice == "1")
            {
                loc.SetLanguage(AppLanguage.Spanish);
                ui.WriteSuccess(loc.T("lang.changed"));
                ui.WaitForEnter();
                return;
            }
            if (choice == "2")
            {
                loc.SetLanguage(AppLanguage.English);
                ui.WriteSuccess(loc.T("lang.changed"));
                ui.WaitForEnter();
                return;
            }

            ui.WriteError(loc.T("menu.invalid"));
            Thread.Sleep(800);
        }
    }

    private void RunHelpScreen()
    {
        var loc = orchestrator.Localization;
        while (true)
        {
            ui.RenderSectionHeader(loc.T("help.header"));
            Console.WriteLine(loc.T("help.body"));
            ui.RenderBackOption(0);

            var choice = ui.ReadPrompt(loc.T("menu.prompt"));
            if (choice is "0" or "") return;
        }
    }

    private async Task RunUpdateMenuAsync(CancellationToken ct)
    {
        var loc = orchestrator.Localization;

        while (true)
        {
            ui.RenderSectionHeader(loc.T("update.header"));
            ui.WriteInfo(loc.T("drive.scanning"));
            var installedDrives = await orchestrator.GetInstalledDrivesAsync(ct);

            ui.RenderSectionHeader(loc.T("update.header"));

            if (installedDrives.Count == 0)
            {
                ui.WriteWarning(loc.T("drive.none_installed"));
                ui.RenderBackOption(0);
                var backOnly = ui.ReadPrompt(loc.T("menu.prompt"));
                if (backOnly is "0" or "") return;
                continue;
            }

            Console.WriteLine($"  {loc.T("update.select_hint")}");
            Console.WriteLine();

            var tag = loc.T("drive.installed_tag");
            for (int i = 0; i < installedDrives.Count; i++)
            {
                ui.RenderOption(i + 1, installedDrives[i].GetDisplayLabel(tag));
            }

            // "Actualizar todos" ONLY appears when there is more than one pendrive with Ventoy installed
            int? updateAllIndex = installedDrives.Count > 1 ? installedDrives.Count + 1 : null;
            if (updateAllIndex.HasValue)
            {
                Console.WriteLine();
                ui.RenderOption(updateAllIndex.Value, loc.T("update.all"));
            }

            ui.RenderBackOption(0);

            var input = ui.ReadPrompt(loc.T("menu.prompt"));
            if (input == "0") return;

            if (!int.TryParse(input, out var selected))
            {
                ui.WriteError(loc.T("menu.invalid"));
                await Task.Delay(800, ct);
                continue;
            }

            if (updateAllIndex.HasValue && selected == updateAllIndex.Value)
            {
                await ExecuteUpdateAllAsync(installedDrives, ct);
                return;
            }

            if (selected >= 1 && selected <= installedDrives.Count)
            {
                await ExecuteUpdateSingleAsync(installedDrives[selected - 1], ct);
                return;
            }

            ui.WriteError(loc.T("menu.invalid"));
            await Task.Delay(800, ct);
        }
    }

    private async Task ExecuteUpdateSingleAsync(UsbDriveInfo drive, CancellationToken ct)
    {
        var loc = orchestrator.Localization;
        ui.RenderSectionHeader(loc.T("update.header"));
        ui.WriteInfo(loc.T("update.running", drive.DriveLetterOrMount));
        Console.WriteLine();

        var progress = new Progress<OperationProgress>(ui.RenderProgressBar);
        var result = await orchestrator.UpdateAsync(drive, dryRun, progress, ct);

        Console.WriteLine();
        if (result.Success) ui.WriteSuccess(result.Message);
        else ui.WriteError(loc.T("update.failed", drive.DriveLetterOrMount, result.Message));

        ui.WaitForEnter();
    }

    private async Task ExecuteUpdateAllAsync(IReadOnlyList<UsbDriveInfo> drives, CancellationToken ct)
    {
        var loc = orchestrator.Localization;
        ui.RenderSectionHeader(loc.T("update.header"));

        var allOk = true;
        for (int i = 0; i < drives.Count; i++)
        {
            var d = drives[i];
            Console.WriteLine();
            ui.WriteInfo(loc.T("update.running_all", drives.Count, i + 1, drives.Count, d.DriveLetterOrMount));
            var progress = new Progress<OperationProgress>(ui.RenderProgressBar);
            var res = await orchestrator.UpdateAsync(d, dryRun, progress, ct);
            if (!res.Success)
            {
                allOk = false;
                ui.WriteError(loc.T("update.failed", d.DriveLetterOrMount, res.Message));
            }
        }

        Console.WriteLine();
        if (allOk) ui.WriteSuccess(loc.T("update.all_success", drives.Count));
        ui.WaitForEnter();
    }

    /// <summary>
    /// 7-step Install Wizard with full back-navigation between every step.
    /// </summary>
    private async Task RunInstallWizardAsync(CancellationToken ct)
    {
        var loc = orchestrator.Localization;

        UsbDriveInfo? selectedDrive = null;
        var partitionStyle = PartitionStyle.Mbr;
        var fileSystem = FileSystemType.ExFat;
        var clusterSize = ClusterSizeOption.Default;
        long reservedSpaceMb = 0;
        bool align4Kb = true;

        int step = 1;
        while (step >= 1 && step <= 7)
        {
            switch (step)
            {
                case 1:
                {
                    var picked = await Step1SelectDriveAsync(ct);
                    if (picked is null) return; // Back to Main Menu
                    selectedDrive = picked;
                    step = 2;
                    break;
                }

                case 2:
                {
                    var picked = Step2SelectPartitionStyle(partitionStyle);
                    if (picked is null) { step = 1; break; }
                    partitionStyle = picked.Value;
                    step = 3;
                    break;
                }

                case 3:
                {
                    var picked = Step3SelectFileSystem(fileSystem);
                    if (picked is null) { step = 2; break; }
                    fileSystem = picked.Value;
                    step = 4;
                    break;
                }

                case 4:
                {
                    var picked = Step4SelectClusterSize(clusterSize);
                    if (picked is null) { step = 3; break; }
                    clusterSize = picked;
                    step = 5;
                    break;
                }

                case 5:
                {
                    var picked = Step5SelectReservedSpace(selectedDrive!, reservedSpaceMb);
                    if (picked is null) { step = 4; break; }
                    reservedSpaceMb = picked.Value;
                    step = 6;
                    break;
                }

                case 6:
                {
                    var picked = Step6SelectAlign4Kb(align4Kb);
                    if (picked is null) { step = 5; break; }
                    align4Kb = picked.Value;
                    step = 7;
                    break;
                }

                case 7:
                {
                    var options = new InstallOptions
                    {
                        TargetDrive = selectedDrive!,
                        PartitionStyle = partitionStyle,
                        FileSystem = fileSystem,
                        ClusterSize = clusterSize,
                        ReservedSpaceMb = reservedSpaceMb,
                        AlignPartition4Kb = align4Kb,
                        DryRun = dryRun
                    };

                    var action = await Step7SummaryAndExecuteAsync(options, ct);
                    if (action == Step7Result.Back)
                    {
                        step = 6;
                        break;
                    }
                    return; // Installed or cancelled back to main menu
                }
            }
        }
    }

    private async Task<UsbDriveInfo?> Step1SelectDriveAsync(CancellationToken ct)
    {
        var loc = orchestrator.Localization;

        while (true)
        {
            ui.RenderSectionHeader(loc.T("install.step1.header"));
            var drives = await orchestrator.GetAllDrivesAsync(ct);

            if (drives.Count == 0)
            {
                ui.WriteWarning(loc.T("drive.none_found"));
                Console.WriteLine();
            }
            else
            {
                var installedTag = loc.T("drive.installed_tag");
                for (int i = 0; i < drives.Count; i++)
                {
                    ui.RenderOption(i + 1, drives[i].GetDisplayLabel(installedTag));
                }
                Console.WriteLine();
            }

            int refreshOption = drives.Count + 1;
            ui.RenderOption(refreshOption, loc.T("menu.refresh"), isSecondary: true);
            ui.RenderBackOption(0);

            var raw = ui.ReadPrompt(loc.T("menu.prompt"));
            if (raw == "0") return null;

            if (int.TryParse(raw, out var choice))
            {
                if (choice == refreshOption)
                {
                    continue; // Refresh connected drives
                }
                if (choice >= 1 && choice <= drives.Count)
                {
                    return drives[choice - 1];
                }
            }

            ui.WriteError(loc.T("menu.invalid"));
            await Task.Delay(800, ct);
        }
    }

    private PartitionStyle? Step2SelectPartitionStyle(PartitionStyle current)
    {
        var loc = orchestrator.Localization;
        while (true)
        {
            ui.RenderSectionHeader(loc.T("install.step2.header"));
            ui.RenderOption(1, "MBR", isDefault: true);
            ui.RenderOption(2, "GPT");
            ui.RenderBackOption(0);

            var raw = ui.ReadPrompt($"{loc.T("menu.prompt")} [1]");
            if (string.IsNullOrEmpty(raw) || raw == "1") return PartitionStyle.Mbr;
            if (raw == "2") return PartitionStyle.Gpt;
            if (raw == "0") return null;

            ui.WriteError(loc.T("menu.invalid"));
            Thread.Sleep(700);
        }
    }

    private FileSystemType? Step3SelectFileSystem(FileSystemType current)
    {
        var loc = orchestrator.Localization;
        var available = orchestrator.GetAvailableFileSystems();

        while (true)
        {
            ui.RenderSectionHeader(loc.T("install.step3.header"));
            for (int i = 0; i < available.Count; i++)
            {
                var fs = available[i];
                var label = FormatFileSystemName(fs);
                ui.RenderOption(i + 1, label, isDefault: fs == FileSystemType.ExFat);
            }
            ui.RenderBackOption(0);

            var raw = ui.ReadPrompt($"{loc.T("menu.prompt")} [1]");
            if (string.IsNullOrEmpty(raw)) return FileSystemType.ExFat;
            if (raw == "0") return null;

            if (int.TryParse(raw, out var idx) && idx >= 1 && idx <= available.Count)
            {
                return available[idx - 1];
            }

            ui.WriteError(loc.T("menu.invalid"));
            Thread.Sleep(700);
        }
    }

    private ClusterSizeOption? Step4SelectClusterSize(ClusterSizeOption current)
    {
        var loc = orchestrator.Localization;
        var all = ClusterSizeOption.All;

        while (true)
        {
            ui.RenderSectionHeader(loc.T("install.step4.header"));
            for (int i = 0; i < all.Count; i++)
            {
                var item = all[i];
                var label = item.IsDefault ? loc.T("install.cluster.default") : item.DisplayLabel;
                ui.RenderOption(i + 1, label, isDefault: item.IsDefault);
            }
            ui.RenderBackOption(0);

            var raw = ui.ReadPrompt($"{loc.T("menu.prompt")} [1]");
            if (string.IsNullOrEmpty(raw)) return ClusterSizeOption.Default;
            if (raw == "0") return null;

            if (int.TryParse(raw, out var idx) && idx >= 1 && idx <= all.Count)
            {
                return all[idx - 1];
            }

            ui.WriteError(loc.T("menu.invalid"));
            Thread.Sleep(700);
        }
    }

    private long? Step5SelectReservedSpace(UsbDriveInfo drive, long currentMb)
    {
        var loc = orchestrator.Localization;

        while (true)
        {
            ui.RenderSectionHeader(loc.T("install.step5.header"));
            ui.RenderBackOption(0);

            var answer = ui.ReadYesNoOrBack(loc.T("install.reserve.prompt"), defaultYes: false, allowBack: true);
            if (answer is null) return null; // Back to Step 4
            if (answer == false) return 0;

            // User chose Yes -> ask size (e.g. 1gb or 512mb)
            var maxAvailableMb = Math.Max(0, (drive.SizeBytes / (1024 * 1024)) - 64);
            while (true)
            {
                var sizeRaw = ui.ReadPrompt(loc.T("install.reserve.size_prompt"));
                if (sizeRaw == "0") break;

                if (!SpaceSizeParser.TryParseToMegabytes(sizeRaw, out var mb))
                {
                    ui.WriteError(loc.T("install.reserve.invalid"));
                    continue;
                }

                if (drive.SizeBytes > 0 && mb > maxAvailableMb)
                {
                    ui.WriteError(loc.T("install.reserve.too_large", drive.FormattedSize));
                    continue;
                }

                return mb;
            }
        }
    }

    private bool? Step6SelectAlign4Kb(bool current)
    {
        var loc = orchestrator.Localization;
        ui.RenderSectionHeader(loc.T("install.step6.header"));
        ui.RenderBackOption(0);

        return ui.ReadYesNoOrBack(loc.T("install.align4k.prompt"), defaultYes: true, allowBack: true);
    }

    private enum Step7Result { Back, Completed, Cancelled }

    private async Task<Step7Result> Step7SummaryAndExecuteAsync(InstallOptions options, CancellationToken ct)
    {
        var loc = orchestrator.Localization;

        while (true)
        {
            ui.RenderSectionHeader(loc.T("install.step7.header"));

            var clusterLabel = options.ClusterSize.IsDefault
                ? loc.T("install.cluster.default")
                : options.ClusterSize.DisplayLabel;
            var reserveLabel = options.ReservedSpaceMb > 0
                ? SpaceSizeParser.FormatMegabytes(options.ReservedSpaceMb)
                : loc.T("install.reserve.none");

            Console.WriteLine($"  {loc.T("install.summary.drive"),-28}: {options.TargetDrive.DriveLetterOrMount} - {options.TargetDrive.Name} ({options.TargetDrive.FormattedSize})");
            Console.WriteLine($"  {loc.T("install.summary.partition"),-28}: {options.PartitionStyle.ToString().ToUpperInvariant()}");
            Console.WriteLine($"  {loc.T("install.summary.fs"),-28}: {FormatFileSystemName(options.FileSystem)}");
            Console.WriteLine($"  {loc.T("install.summary.cluster"),-28}: {clusterLabel}");
            Console.WriteLine($"  {loc.T("install.summary.reserve"),-28}: {reserveLabel}");
            Console.WriteLine($"  {loc.T("install.summary.align4k"),-28}: {(options.AlignPartition4Kb ? loc.T("install.yes") : loc.T("install.no"))}");
            Console.WriteLine();

            ui.RenderOption(1, loc.T("install.summary.action_install"));
            ui.RenderBackOption(0);

            var raw = ui.ReadPrompt(loc.T("menu.prompt"));
            if (raw == "0") return Step7Result.Back;

            if (raw != "1")
            {
                ui.WriteError(loc.T("menu.invalid"));
                await Task.Delay(700, ct);
                continue;
            }

            // Double Y/N Confirmation
            Console.WriteLine();
            ui.WriteWarning(loc.T("install.confirm1", options.TargetDrive.DriveLetterOrMount));
            var c1 = ui.ReadYesNoOrBack("(Y/N) [N]", defaultYes: false, allowBack: false);
            if (c1 != true)
            {
                ui.WriteWarning(loc.T("install.cancelled"));
                ui.WaitForEnter();
                return Step7Result.Cancelled;
            }

            Console.WriteLine();
            ui.WriteWarning(loc.T("install.confirm2", options.TargetDrive.DriveLetterOrMount));
            var c2 = ui.ReadYesNoOrBack("(Y/N) [N]", defaultYes: false, allowBack: false);
            if (c2 != true)
            {
                ui.WriteWarning(loc.T("install.cancelled"));
                ui.WaitForEnter();
                return Step7Result.Cancelled;
            }

            Console.WriteLine();
            ui.WriteInfo(loc.T("install.running", options.TargetDrive.DriveLetterOrMount));
            Console.WriteLine();

            var progress = new Progress<OperationProgress>(ui.RenderProgressBar);
            var result = await orchestrator.InstallAsync(options, progress, ct);

            Console.WriteLine();
            if (result.Success) ui.WriteSuccess(result.Message);
            else ui.WriteError(loc.T("install.failed", options.TargetDrive.DriveLetterOrMount, result.Message));

            ui.WaitForEnter();
            return Step7Result.Completed;
        }
    }

    private static string FormatFileSystemName(FileSystemType fs) => fs switch
    {
        FileSystemType.ExFat => "exFAT",
        FileSystemType.Ntfs => "NTFS",
        FileSystemType.Fat32 => "FAT32",
        FileSystemType.Udf => "UDF",
        FileSystemType.Ext4 => "ext4 (Linux)",
        FileSystemType.Ext3 => "ext3 (Linux)",
        FileSystemType.Ext2 => "ext2 (Linux)",
        FileSystemType.Btrfs => "Btrfs (Linux)",
        FileSystemType.Xfs => "XFS (Linux)",
        _ => fs.ToString()
    };
}
