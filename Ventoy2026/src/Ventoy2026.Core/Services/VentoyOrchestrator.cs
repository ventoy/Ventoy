using System.Runtime.InteropServices;
using Ventoy2026.Core.Localization;
using Ventoy2026.Core.Models;

namespace Ventoy2026.Core.Services;

/// <summary>
/// High-level facade coordinating drive discovery, installation, and updates.
/// Designed to extend cleanly in Phase 2 (ISO images & boot order),
/// Phase 3 (WinForms CLI bridge), and Phase 4 (unattended install templates).
/// </summary>
public sealed class VentoyOrchestrator
{
    public LocalizationService Localization { get; }
    public IDriveDetector DriveDetector { get; }
    public IVentoyBackend Backend { get; }

    public VentoyOrchestrator(
        LocalizationService? localization = null,
        IDriveDetector? driveDetector = null,
        IVentoyBackend? backend = null)
    {
        Localization = localization ?? new LocalizationService();
        DriveDetector = driveDetector ?? CreatePlatformDetector();
        Backend = backend ?? new ExistingVentoyBackend(Localization);
    }

    public static IDriveDetector CreatePlatformDetector() =>
        RuntimeInformation.IsOSPlatform(OSPlatform.Windows)
            ? new WindowsDriveDetector()
            : new LinuxDriveDetector();

    public Task<IReadOnlyList<UsbDriveInfo>> GetAllDrivesAsync(CancellationToken ct = default) =>
        DriveDetector.GetConnectedUsbDrivesAsync(ct);

    public async Task<IReadOnlyList<UsbDriveInfo>> GetInstalledDrivesAsync(CancellationToken ct = default)
    {
        var all = await DriveDetector.GetConnectedUsbDrivesAsync(ct);
        return all.Where(d => d.IsVentoyInstalled).ToList();
    }

    public IReadOnlyList<FileSystemType> GetAvailableFileSystems() =>
        DriveDetector.GetAvailableFileSystems();

    public Task<OperationResult> InstallAsync(
        InstallOptions options,
        IProgress<OperationProgress>? progress = null,
        CancellationToken ct = default) =>
        Backend.InstallAsync(options, progress, ct);

    public Task<OperationResult> UpdateAsync(
        UsbDriveInfo drive,
        bool dryRun = false,
        IProgress<OperationProgress>? progress = null,
        CancellationToken ct = default) =>
        Backend.UpdateAsync(drive, dryRun, progress, ct);
}
