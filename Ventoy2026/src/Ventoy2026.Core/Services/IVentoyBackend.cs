using Ventoy2026.Core.Models;

namespace Ventoy2026.Core.Services;

public interface IVentoyBackend
{
    string ResolveVentoyInstallDirectory();

    Task<OperationResult> InstallAsync(
        InstallOptions options,
        IProgress<OperationProgress>? progress = null,
        CancellationToken cancellationToken = default);

    Task<OperationResult> UpdateAsync(
        UsbDriveInfo drive,
        bool dryRun = false,
        IProgress<OperationProgress>? progress = null,
        CancellationToken cancellationToken = default);
}
