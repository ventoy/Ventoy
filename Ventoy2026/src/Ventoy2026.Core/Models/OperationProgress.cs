namespace Ventoy2026.Core.Models;

public sealed record OperationProgress(
    int Percentage,
    string Stage,
    string? Detail = null,
    bool IsCompleted = false,
    bool IsError = false);

public sealed record OperationResult(
    bool Success,
    string Message,
    string? CommandExecuted = null,
    int ExitCode = 0);
