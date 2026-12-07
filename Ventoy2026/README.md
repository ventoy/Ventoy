# Ventoy 2026 by CroketWorld (.NET 11)

**URL:** https://croket.tech  
**Target:** .NET 11 (`net11.0`) — Cross-platform Console Application (Windows & Linux)

## Phase 1 (Implemented)
- Automatic OS language detection (**Español** / **English**) with interactive switcher and `--lang es|en` flag.
- Dual execution mode: interactive console wizard (no arguments) or full CLI parameters (ready for scripting and Phase 3 WinForms integration via `--json` / `--json-progress`).
- Main menu: **1. Instalar**, **2. Actualizar**, **3. Idioma**, **4. Ayuda**, **5. Salir**.
- Safe delegation to the native Ventoy engine (`INSTALL/Ventoy2Disk.exe` on Windows, `INSTALL/Ventoy2Disk.sh` + native Linux `mkfs.*` on Linux) plus `--dry-run` simulation mode.
- Full 7-step Install wizard with live drive refresh, MBR/GPT (default MBR), exFAT/NTFS/FAT32/UDF (+ Linux native filesystems), 16 cluster sizes (`Default` through `32 MB`), reserved end-of-disk space (`1gb`, `512mb`), 4KB alignment (default Yes), double `Y/N` confirmation, back navigation on every subscreen, and colored progress bar.
- Update menu showing only Ventoy-installed drives, with conditional **"Actualizar todos" / "Update all"** when 2 or more installed drives are connected.

## Build & Run (.NET 11 SDK)
```bash
cd Ventoy2026
dotnet build Ventoy2026.sln -c Release

# Launch interactive console menu
dotnet run --project src/Ventoy2026.Cli

# Safe dry-run simulation
dotnet run --project src/Ventoy2026.Cli -- --dry-run

# CLI mode examples
dotnet run --project src/Ventoy2026.Cli -- list
dotnet run --project src/Ventoy2026.Cli -- install --drive E: --partition gpt --fs exfat --cluster 64kb --reserve 1gb --align4k true
dotnet run --project src/Ventoy2026.Cli -- update --all --yes
```

## Roadmap
- **Phase 1 (Current):** Cross-platform .NET 11 Console App (Install, Update, Update All, Language, Help, CLI args).
- **Phase 2:** ISO/WIM/IMG file copy manager and Ventoy boot-order menu configuration (`ventoy.json`).
- **Phase 3:** Windows WinForms desktop UI driving `ventoy2026` CLI via `--json-progress`.
- **Phase 4:** Unattended OS installation profile builder (Windows `autounattend.xml`, Linux cloud-init/preseed/kickstart).
