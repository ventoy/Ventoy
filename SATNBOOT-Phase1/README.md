# SATNBOOT Phase 1 — source snapshot

This folder contains the SATNBOOT Phase 1 project snapshot and a developer handoff for contributors or AI coding assistants.

## Files

- `SATNBOOT-Phase1-source.tar.gz` — complete source snapshot, including the project scripts, WinPE HTA launcher, configuration, deployment helper, tests, and docs.
- `HANDOFF.md` — current implementation scope, developer environment, known build blocker, and concrete next debugging steps.

Extract the archive to a working directory before editing. The archive's root folder is `SATNBOOT/`.

## Current status (2026-12-26)

- PowerShell static validation passed on the developer's Windows 11 PC.
- The WinPE build has **not** completed.
- The current blocker is `copype.cmd amd64` failing with `The following processor architecture was not found: amd64`.
- The developer's normal CMD session showed that `%WinPERoot%` was not initialized. The next contributor should inspect and correctly invoke the ADK `DandISetEnv.bat` environment, then make the builder initialize its own environment rather than depending on a special shell.
- No final ISO, UEFI boot test, Secure Boot test, or physical USB test exists yet.

## External dependencies

Windows ADK and the matching WinPE Add-on are Microsoft-provided external prerequisites. Their installers, CAB payloads, Windows Kits installation, and local build logs are intentionally not included in this repository snapshot. SystemRescue is also referenced as an external ISO payload and is not redistributed here.

## Repository safety

This project lives in `SATNBOOT-Phase1/` to keep it separate from the existing Ventoy source tree at the repository root. Do not overwrite or modify `master` for this work. Continue on `satnboot/phase-1-winpe-foundation` or create a new feature branch from it.

See [HANDOFF.md](HANDOFF.md) before making changes.
