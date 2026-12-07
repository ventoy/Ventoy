using System.Text.Json.Serialization;

namespace Ventoy2026.Core.Models;

/// <summary>
/// Represents a removable USB storage device detected on Windows or Linux.
/// </summary>
public sealed record UsbDriveInfo
{
    /// <summary>
    /// Platform-specific device identifier (e.g., "\\.\PhysicalDrive2" or "/dev/sdb").
    /// </summary>
    public required string DevicePath { get; init; }

    /// <summary>
    /// Windows physical drive index (e.g., 2 for PhysicalDrive2), or null on Linux.
    /// </summary>
    public int? PhysicalDriveNumber { get; init; }

    /// <summary>
    /// Primary drive letter on Windows (e.g., "E:") or block path on Linux (e.g., "/dev/sdb").
    /// </summary>
    public required string DriveLetterOrMount { get; init; }

    /// <summary>
    /// Human-readable product/model name or volume label.
    /// </summary>
    public required string Name { get; init; }

    /// <summary>
    /// Volume label of the first data partition, if mounted/readable.
    /// </summary>
    public string? VolumeLabel { get; init; }

    /// <summary>
    /// Total capacity in bytes.
    /// </summary>
    public long SizeBytes { get; init; }

    /// <summary>
    /// Whether Ventoy is currently installed on this USB drive.
    /// </summary>
    public bool IsVentoyInstalled { get; init; }

    /// <summary>
    /// Detected Ventoy version string if installed (e.g., "1.0.99").
    /// </summary>
    public string? InstalledVentoyVersion { get; init; }

    /// <summary>
    /// Detected partition style if already installed ("MBR" or "GPT").
    /// </summary>
    public PartitionStyle? ExistingPartitionStyle { get; init; }

    /// <summary>
    /// Formatted capacity string (e.g., "64.0 GB").
    /// </summary>
    [JsonIgnore]
    public string FormattedSize => FormatSize(SizeBytes);

    public string GetDisplayLabel(string installedSuffix)
    {
        var baseName = string.IsNullOrWhiteSpace(VolumeLabel)
            ? Name
            : $"{Name} [{VolumeLabel}]";

        var versionTag = IsVentoyInstalled
            ? string.IsNullOrWhiteSpace(InstalledVentoyVersion)
                ? $" ({installedSuffix})"
                : $" ({installedSuffix} v{InstalledVentoyVersion})"
            : string.Empty;

        return $"{DriveLetterOrMount} - {baseName} ({FormattedSize}){versionTag}";
    }

    public static string FormatSize(long bytes)
    {
        if (bytes <= 0) return "0 B";
        string[] units = ["B", "KB", "MB", "GB", "TB"];
        double value = bytes;
        int idx = 0;
        while (value >= 1024 && idx < units.Length - 1)
        {
            value /= 1024;
            idx++;
        }
        return $"{value:0.#} {units[idx]}";
    }
}
