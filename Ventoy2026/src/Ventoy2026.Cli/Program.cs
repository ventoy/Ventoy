using System.Text;
using Ventoy2026.Cli.Cli;
using Ventoy2026.Cli.Ui;
using Ventoy2026.Core.Localization;
using Ventoy2026.Core.Services;

Console.OutputEncoding = Encoding.UTF8;
Console.InputEncoding = Encoding.UTF8;

try
{
    Console.Title = "Ventoy 2026 by CroketWorld";
}
catch
{
    // Safe fallback for non-interactive terminals
}

var parsed = CommandLineParser.Parse(args);
var localization = new LocalizationService();

if (!string.IsNullOrWhiteSpace(parsed.LanguageOverride))
{
    localization.TrySetLanguage(parsed.LanguageOverride);
}

var orchestrator = new VentoyOrchestrator(localization);
var renderer = new ConsoleRenderer(localization);

if (parsed.Kind == CliCommandKind.Interactive)
{
    var menu = new InteractiveMenu(orchestrator, renderer, dryRun: parsed.DryRun);
    await menu.RunAsync();
    return 0;
}

var executor = new CommandExecutor(orchestrator, renderer);
return await executor.ExecuteAsync(parsed);
