using System.Text;
using Ventoy2026.Core.Localization;
using Ventoy2026.Core.Models;

namespace Ventoy2026.Cli.Ui;

/// <summary>
/// Clean, high-contrast cross-platform console renderer with ANSI/ConsoleColor progress bars.
/// </summary>
public sealed class ConsoleRenderer(LocalizationService loc)
{
    public void RenderMainHeader()
    {
        TryClear();
        var title = loc.T("app.title");
        var url = loc.T("app.url");
        var subtitle = loc.T("app.subtitle");

        const int width = 62;
        var border = new string('═', width);

        WriteColored($"╔{border}╗", ConsoleColor.Cyan);
        WriteColored($"║{Center(title, width)}║", ConsoleColor.White);
        WriteColored($"║{Center(url, width)}║", ConsoleColor.DarkCyan);
        WriteColored($"║{Center(subtitle, width)}║", ConsoleColor.Gray);
        WriteColored($"╚{border}╝", ConsoleColor.Cyan);
        Console.WriteLine();
    }

    public void RenderSectionHeader(string headerText)
    {
        RenderMainHeader();
        WriteColored($"  {headerText}", ConsoleColor.Yellow);
        WriteColored($"  {new string('─', Math.Min(60, Math.Max(24, headerText.Length + 4)))}", ConsoleColor.DarkGray);
        Console.WriteLine();
    }

    public void RenderOption(int number, string label, bool isDefault = false, bool isSecondary = false)
    {
        Console.Write("  ");
        WriteInline($"[{number}] ", isSecondary ? ConsoleColor.DarkGray : ConsoleColor.Cyan);
        WriteInline(label, isSecondary ? ConsoleColor.Gray : ConsoleColor.White);
        if (isDefault)
        {
            WriteInline($" ({loc.T("install.default_tag")})", ConsoleColor.Green);
        }
        Console.WriteLine();
    }

    public void RenderBackOption(int number = 0)
    {
        Console.WriteLine();
        Console.Write("  ");
        WriteInline($"[{number}] ", ConsoleColor.DarkYellow);
        WriteColored($"← {loc.T("menu.back")}", ConsoleColor.DarkYellow);
    }

    public void WriteInfo(string message) => WriteColored($"  {message}", ConsoleColor.Cyan);
    public void WriteSuccess(string message) => WriteColored($"  ✓ {message}", ConsoleColor.Green);
    public void WriteWarning(string message) => WriteColored($"  ! {message}", ConsoleColor.Yellow);
    public void WriteError(string message) => WriteColored($"  ✗ {message}", ConsoleColor.Red);

    public string ReadPrompt(string promptText)
    {
        Console.WriteLine();
        Console.Write("  ");
        WriteInline($"{promptText}: ", ConsoleColor.White);
        return (Console.ReadLine() ?? string.Empty).Trim();
    }

    /// <summary>
    /// Prompts Y/N with support for optional "0" back command.
    /// Returns true for Yes, false for No, null for Back.
    /// </summary>
    public bool? ReadYesNoOrBack(string promptText, bool defaultYes, bool allowBack = true)
    {
        while (true)
        {
            var hint = allowBack ? $"{promptText} (0 = {loc.T("menu.back")})" : promptText;
            var raw = ReadPrompt(hint).ToLowerInvariant();

            if (string.IsNullOrEmpty(raw))
            {
                return defaultYes;
            }

            if (allowBack && raw is "0" or "b" or "back" or "volver")
            {
                return null;
            }

            if (raw is "y" or "yes" or "s" or "si" or "sí")
            {
                return true;
            }

            if (raw is "n" or "no")
            {
                return false;
            }

            WriteError(loc.T("menu.invalid"));
        }
    }

    public void WaitForEnter()
    {
        Console.WriteLine();
        Console.Write($"  {loc.T("menu.press_key")}");
        Console.ReadLine();
    }

    /// <summary>
    /// Renders a live, colored progress bar that updates cleanly in-place on Windows & Linux.
    /// </summary>
    public void RenderProgressBar(OperationProgress progress)
    {
        const int barWidth = 38;
        var pct = Math.Clamp(progress.Percentage, 0, 100);
        var filled = (int)Math.Round(pct / 100.0 * barWidth);
        var empty = barWidth - filled;

        var fillColor = progress.IsError
            ? ConsoleColor.Red
            : pct >= 100
                ? ConsoleColor.Green
                : pct >= 60
                    ? ConsoleColor.Cyan
                    : ConsoleColor.Blue;

        var prevColor = Console.ForegroundColor;
        Console.Write("\r  [");
        Console.ForegroundColor = fillColor;
        Console.Write(new string('█', filled));
        Console.ForegroundColor = ConsoleColor.DarkGray;
        Console.Write(new string('░', empty));
        Console.ForegroundColor = prevColor;
        Console.Write("] ");

        Console.ForegroundColor = fillColor;
        Console.Write($"{pct,3}% ");
        Console.ForegroundColor = ConsoleColor.Gray;

        var stageText = progress.Stage;
        if (stageText.Length > 42) stageText = stageText[..39] + "...";
        Console.Write(stageText.PadRight(44));
        Console.ForegroundColor = prevColor;

        if (progress.IsCompleted || progress.IsError)
        {
            Console.WriteLine();
        }
    }

    public static void WriteColored(string text, ConsoleColor color)
    {
        var prev = Console.ForegroundColor;
        Console.ForegroundColor = color;
        Console.WriteLine(text);
        Console.ForegroundColor = prev;
    }

    public static void WriteInline(string text, ConsoleColor color)
    {
        var prev = Console.ForegroundColor;
        Console.ForegroundColor = color;
        Console.Write(text);
        Console.ForegroundColor = prev;
    }

    private static string Center(string text, int width)
    {
        if (text.Length >= width) return text[..width];
        var left = (width - text.Length) / 2;
        var right = width - text.Length - left;
        return new string(' ', left) + text + new string(' ', right);
    }

    private static void TryClear()
    {
        try
        {
            if (!Console.IsOutputRedirected)
            {
                Console.Clear();
            }
        }
        catch
        {
            // Ignore when running inside redirected non-TTY shells
        }
    }
}
