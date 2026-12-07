using Ventoy2026.Core.Models;

namespace Ventoy2026.Cli.Cli;

public enum CliCommandKind
{
    Interactive,
    Help,
    Version,
    List,
    Install,
    Update,
    Error
}

public sealed record ParsedCommand
{
    public CliCommandKind Kind { get; init; } = CliCommandKind.Interactive;
    public string? ErrorMessage { get; init; }
    public string? LanguageOverride { get; init; }
    public string? DriveTarget { get; init; }
    public bool UpdateAll { get; init; }
    public bool InstalledOnly { get; init; }
    public PartitionStyle PartitionStyle { get; init; } = PartitionStyle.Mbr;
    public FileSystemType FileSystem { get; init; } = FileSystemType.ExFat;
    public ClusterSizeOption ClusterSize { get; init; } = ClusterSizeOption.Default;
    public long ReservedSpaceMb { get; init; }
    public bool Align4Kb { get; init; } = true;
    public bool SecureBoot { get; init; } = true;
    public string VolumeLabel { get; init; } = "Ventoy";
    public bool AutoConfirm { get; init; }
    public bool DryRun { get; init; }
    public bool JsonOutput { get; init; }
}

public static class CommandLineParser
{
    public static ParsedCommand Parse(string[] args)
    {
        if (args.Length == 0)
        {
            return new ParsedCommand { Kind = CliCommandKind.Interactive };
        }

        string? lang = null;
        string? drive = null;
        bool updateAll = false;
        bool installedOnly = false;
        var partition = PartitionStyle.Mbr;
        var fs = FileSystemType.ExFat;
        var cluster = ClusterSizeOption.Default;
        long reservedMb = 0;
        bool align4k = true;
        bool secureBoot = true;
        string label = "Ventoy";
        bool autoConfirm = false;
        bool dryRun = false;
        bool jsonOutput = false;

        var kind = CliCommandKind.Interactive;
        int startIndex = 0;

        var first = args[0].Trim().ToLowerInvariant();
        switch (first)
        {
            case "-h":
            case "--help":
            case "help":
                kind = CliCommandKind.Help;
                startIndex = 1;
                break;
            case "-v":
            case "--version":
            case "version":
                kind = CliCommandKind.Version;
                startIndex = 1;
                break;
            case "list":
                kind = CliCommandKind.List;
                startIndex = 1;
                break;
            case "install":
                kind = CliCommandKind.Install;
                startIndex = 1;
                break;
            case "update":
                kind = CliCommandKind.Update;
                startIndex = 1;
                break;
            default:
                if (first.StartsWith('-'))
                {
                    kind = CliCommandKind.Interactive;
                    startIndex = 0;
                }
                else
                {
                    return new ParsedCommand
                    {
                        Kind = CliCommandKind.Error,
                        ErrorMessage = $"Unknown command '{args[0]}'."
                    };
                }
                break;
        }

        for (int i = startIndex; i < args.Length; i++)
        {
            var token = args[i].Trim();
            string? NextValue() => i + 1 < args.Length ? args[++i] : null;

            switch (token.ToLowerInvariant())
            {
                case "-h":
                case "--help":
                    return new ParsedCommand { Kind = CliCommandKind.Help, LanguageOverride = lang };

                case "-v":
                case "--version":
                    return new ParsedCommand { Kind = CliCommandKind.Version, LanguageOverride = lang };

                case "--lang":
                case "-l":
                    lang = NextValue();
                    break;

                case "--drive":
                case "-d":
                    drive = NextValue();
                    break;

                case "--all":
                case "-a":
                    updateAll = true;
                    break;

                case "--installed-only":
                    installedOnly = true;
                    break;

                case "--partition":
                case "-p":
                    var pVal = NextValue()?.ToLowerInvariant();
                    if (pVal == "gpt") partition = PartitionStyle.Gpt;
                    else if (pVal == "mbr") partition = PartitionStyle.Mbr;
                    else return Error($"Invalid --partition value '{pVal}'. Use 'mbr' or 'gpt'.", lang);
                    break;

                case "--fs":
                case "-f":
                    var fsVal = NextValue()?.ToLowerInvariant();
                    fs = fsVal switch
                    {
                        "exfat" => FileSystemType.ExFat,
                        "ntfs" => FileSystemType.Ntfs,
                        "fat32" => FileSystemType.Fat32,
                        "udf" => FileSystemType.Udf,
                        "ext4" => FileSystemType.Ext4,
                        "ext3" => FileSystemType.Ext3,
                        "ext2" => FileSystemType.Ext2,
                        "btrfs" => FileSystemType.Btrfs,
                        "xfs" => FileSystemType.Xfs,
                        _ => (FileSystemType)(-1)
                    };
                    if ((int)fs == -1) return Error($"Invalid --fs value '{fsVal}'.", lang);
                    break;

                case "--cluster":
                case "-c":
                    var cVal = NextValue();
                    if (!ClusterSizeOption.TryParse(cVal, out cluster))
                    {
                        return Error($"Invalid --cluster value '{cVal}'. Use 'default', '2kb'..'512kb', or '1mb'..'32mb'.", lang);
                    }
                    break;

                case "--reserve":
                case "-r":
                    var rVal = NextValue();
                    if (!SpaceSizeParser.TryParseToMegabytes(rVal, out reservedMb))
                    {
                        return Error($"Invalid --reserve value '{rVal}'. Examples: '1gb', '512mb'.", lang);
                    }
                    break;

                case "--align4k":
                    var aVal = NextValue()?.ToLowerInvariant();
                    if (aVal is "true" or "1" or "y" or "yes" or "s" or "si") align4k = true;
                    else if (aVal is "false" or "0" or "n" or "no") align4k = false;
                    else return Error($"Invalid --align4k value '{aVal}'. Use 'true' or 'false'.", lang);
                    break;

                case "--no-secure-boot":
                    secureBoot = false;
                    break;

                case "--label":
                    label = NextValue() ?? "Ventoy";
                    break;

                case "--yes":
                case "-y":
                    autoConfirm = true;
                    break;

                case "--dry-run":
                    dryRun = true;
                    break;

                case "--json":
                case "--json-progress":
                    jsonOutput = true;
                    break;

                default:
                    return Error($"Unknown option '{token}'.", lang);
            }
        }

        return new ParsedCommand
        {
            Kind = kind,
            LanguageOverride = lang,
            DriveTarget = drive,
            UpdateAll = updateAll,
            InstalledOnly = installedOnly,
            PartitionStyle = partition,
            FileSystem = fs,
            ClusterSize = cluster,
            ReservedSpaceMb = reservedMb,
            Align4Kb = align4k,
            SecureBoot = secureBoot,
            VolumeLabel = label,
            AutoConfirm = autoConfirm,
            DryRun = dryRun,
            JsonOutput = jsonOutput
        };
    }

    private static ParsedCommand Error(string message, string? lang) => new()
    {
        Kind = CliCommandKind.Error,
        ErrorMessage = message,
        LanguageOverride = lang
    };
}
