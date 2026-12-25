# SATNBOOT Phase 1 — AI handoff / current status

**Status date:** 2026-12-26  
**Repository:** `https://github.com/hinkidev/SATNBOOT`  
**Working branch:** `satnboot/phase-1-winpe-foundation`  
**Project directory in this repository:** `SATNBOOT-Phase1/`

## Important repository layout

The repository is a Ventoy source fork. Its existing root tree is retained unchanged. SATNBOOT Phase 1 is stored in the dedicated `SATNBOOT-Phase1/` subdirectory so it does not overwrite or mix with the upstream Ventoy source.

## Project intent and scope

SATNBOOT is a UEFI x64 PC service / recovery USB project. Phase 1 uses Ventoy as the existing boot transport and builds a custom Windows PE ISO. A separate Linux recovery ISO (SystemRescue) is referenced as an external payload; it is not redistributed in this source package.

Phase 1 includes:

- Ventoy UEFI theme/configuration and menu aliases.
- WinPE build orchestration and a WinPE image build script.
- A small HTA launcher with Overview, Installer, Diagnostics, Recovery, Linux, Tools and Settings pages.
- Read-only system inventory script.
- Ventoy file deployment helper designed not to format or repartition a USB drive.
- Architecture, build, testing and roadmap documentation.

The recovery, Windows installation, partition editing and app-catalog pages are not implemented as real operational tools in Phase 1. Do not describe those placeholders as functional.

## Build environment recorded from the developer's PC

- Windows 11, PowerShell 5.1, x64.
- Windows ADK Deployment Tools DISM reports `10.0.26100.9457`.
- WinPE Add-on installer reports `10.1.26100.9457`; Authenticode signature was Valid and signer was Microsoft Corporation.
- Offline WinPE layout is outside the project at `D:\SATNBOOT-Dependencies\WinPE-Layout` and contains 23 files including 15 CAB packages and the installer.
- Project directory: `D:\SATNBOOT`.
- Working/output paths are intended to be on D: (`build/` and `dist/`).

Do not commit the ADK installer, CAB payloads, Windows Kits, or the user's local logs. They are large external dependencies and are intentionally kept outside the repository.

## Verification already performed

- The PowerShell static validator passed on the developer's PC after correcting its duplicate-ID error message handling. The fix is included in this branch.
- The validator reported: valid Ventoy JSON, UEFI-only theme, 2 aliases, 19 unique HTA IDs, all page navigation references resolving, only read-only diagnostics enabled, and no disk-formatting commands in the deployment helper.
- The ADK / WinPE required-file presence checks passed in the main build orchestrator.

## Current blocking issue — ISO has NOT been built

The build currently fails at `copype.cmd` before DISM image customization:

```text
[SATNBOOT] Creating x64 WinPE working files.
Running: ...\Windows Preinstallation Environment\copype.cmd amd64 D:\SATNBOOT\build\winpe-amd64
ERROR: The following processor architecture was not found: amd64.
Failed to stage ...
```

A previous attempt to enter a normal CMD and start PowerShell did not initialize the ADK environment. `echo %WinPERoot%` printed the literal `%WinPERoot%`, proving that `WinPERoot` was not set. A subsequent `call ...DandISetEnv.bat` was mistakenly typed at a PowerShell prompt (where `call` is not a PowerShell command), so it did not run.

**Next debugging task:** inspect the installed ADK `DandISetEnv.bat`, verify `WinPERoot` and that `%WinPERoot%\amd64` exists, and execute `copype.cmd` in the same `cmd.exe` process after calling `DandISetEnv.bat`. Prefer fixing the builder so it initializes the ADK environment itself for `.cmd` tools, rather than relying on users to launch a special shell manually. Do not weaken the existing path-safety checks.

The `WorkRoot` guard was previously encountered when the main orchestrator invoked the child builder. Direct invocation with explicit paths passed the guard, indicating the path plumbing in the main orchestrator should also be reviewed and should pass explicit `-WorkRoot` and `-OutputIso` parameters.

## Current deliverable status

- Static validation: **PASS on developer's PC**.
- WinPE staging (`copype`): **FAILS currently** due to WinPE architecture environment/root resolution.
- DISM customization: **not reached**.
- ISO output: **does not exist / not produced**.
- UEFI VM or physical USB boot test: **not performed**.
- Secure Boot compatibility: **not verified**.

## Guidance for the next AI / contributor

1. Start by reviewing `Build-SATNBOOT.ps1` and `winpe/Build-SATNBOOT-WinPE.ps1`.
2. Reproduce path resolution and `DandISetEnv.bat` behavior before changing code.
3. Keep all project build artifacts, temporary files, logs and ISO outputs on D: when the project is checked out at `D:\SATNBOOT`.
4. Keep `master` untouched. Work only on `satnboot/phase-1-winpe-foundation` or a new feature branch from it.
5. Never claim an ISO is ready until a nontrivial ISO exists, its SHA-256 is recorded, and an actual UEFI boot test is performed.
