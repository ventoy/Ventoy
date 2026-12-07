using System.Globalization;
using System.Text.RegularExpressions;

namespace Ventoy2026.Core.Models;

public enum PartitionStyle
{
    Mbr,
    Gpt
}

public enum FileSystemType
{
    ExFat,
    Ntfs,
    Fat32,
    Udf,
    Ext4,
    Ext3,
    Ext2,
    Btrfs,
    Xfs
}

public sealed record ClusterSizeOption(string Key, string DisplayLabel, int? SizeInBytes)
{
    public bool IsDefault => SizeInBytes is null;

    public static IReadOnlyList<ClusterSizeOption> All { get; } =
    [
        new("default", "Default", null),
        new("2kb", "2 KB", 2 * 1024),
        new("4kb", "4 KB", 4 * 1024),
        new("8kb", "8 KB", 8 * 1024),
        new("16kb", "16 KB", 16 * 1024),
        new("32kb", "32 KB", 32 * 1024),
        new("64kb", "64 KB", 64 * 1024),
        new("128kb", "128 KB", 128 * 1024),
        new("256kb", "256 KB", 256 * 1024),
        new("512kb", "512 KB", 512 * 1024),
        new("1mb", "1 MB", 1 * 1024 * 1024),
        new("2mb", "2 MB", 2 * 1024 * 1024),
        new("4mb", "4 MB", 4 * 1024 * 1024),
        new("8mb", "8 MB", 8 * 1024 * 1024),
        new("16mb", "16 MB", 16 * 1024 * 1024),
        new("32mb", "32 MB", 32 * 1024 * 1024),
    ];

    public static ClusterSizeOption Default => All[0];

    public static bool TryParse(string? raw, out ClusterSizeOption option)
    {
        if (string.IsNullOrWhiteSpace(raw) || raw.Equals("default", StringComparison.OrdinalIgnoreCase))
        {
            option = Default;
            return true;
        }

        var normalized = raw.Trim().ToLowerInvariant().Replace(" ", "");
        var match = All.FirstOrDefault(c => c.Key.Equals(normalized, StringComparison.OrdinalIgnoreCase));
        if (match is not null)
        {
            option = match;
            return true;
        }

        option = Default;
        return false;
    }
}

public sealed record InstallOptions
{
    public required UsbDriveInfo TargetDrive { get; init; }
    public PartitionStyle PartitionStyle { get; init; } = PartitionStyle.Mbr;
    public FileSystemType FileSystem { get; init; } = FileSystemType.ExFat;
    public ClusterSizeOption ClusterSize { get; init; } = ClusterSizeOption.Default;
    public long ReservedSpaceMb { get; init; } = 0;
    public bool AlignPartition4Kb { get; init; } = true;
    public bool SecureBootSupport { get; init; } = true;
    public string VolumeLabel { get; init; } = "Ventoy";
    public bool DryRun { get; init; } = false;
}

public static partial class SpaceSizeParser
{
    [GeneratedRegex(@"^\s*(\d+(?:[.,]\d+)?)\s*(gb|mb|g|m)\s*$", RegexOptions.IgnoreCase)]
    private static partial Regex SizePattern();

    /// <summary>
    /// Parses strings like "1gb", "512mb", "2.5 GB" into megabytes (MiB).
    /// </summary>
    public static bool TryParseToMegabytes(string? input, out long megabytes)
    {
        megabytes = 0;
        if (string.IsNullOrWhiteSpace(input))
        {
            return false;
        }

        var match = SizePattern().Match(input);
        if (!match.Success)
        {
            return false;
        }

        var numberText = match.Groups[1].Value.Replace(',', '.');
        if (!double.TryParse(numberText, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var value) || value <= 0)
        {
            return false;
        }

        var unit = match.Groups[2].Value.ToLowerInvariant();
        var mb = unit is "gb" or "g" ? value * 1024d : value;
        if (mb < 1 || mb > 1024d * 1024d * 16d)
        {
            return false;
        }

        megabytes = (long)Math.Round(mb, MidpointRounding.AwayFromZero);
        return true;
    }

    public static string FormatMegabytes(long megabytes)
    {
        if (megabytes <= 0) return "0 MB";
        if (megabytes >= 1024 && megabytes % 1024 == 0)
        {
            return $"{megabytes / 1024} GB";
        }
        return megabytes >= 1024
            ? $"{megabytes / 1024.0:0.##} GB ({megabytes} MB)"
            : $"{megabytes} MB";
    }
}
