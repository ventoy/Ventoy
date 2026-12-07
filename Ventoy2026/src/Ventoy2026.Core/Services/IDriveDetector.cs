using Ventoy2026.Core.Models;

namespace Ventoy2026.Core.Services;

public interface IDriveDetector
{
    Task<IReadOnlyList<UsbDriveInfo>> GetConnectedUsbDrivesAsync(CancellationToken cancellationToken = default);
    IReadOnlyList<FileSystemType> GetAvailableFileSystems();
}
