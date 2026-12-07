using System.Globalization;

namespace Ventoy2026.Core.Localization;

public enum AppLanguage
{
    Spanish,
    English
}

public sealed class LocalizationService
{
    public AppLanguage CurrentLanguage { get; private set; }

    public LocalizationService(AppLanguage? initialLanguage = null)
    {
        CurrentLanguage = initialLanguage ?? DetectSystemLanguage();
    }

    public static AppLanguage DetectSystemLanguage()
    {
        var iso = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName;
        return iso.Equals("es", StringComparison.OrdinalIgnoreCase)
            ? AppLanguage.Spanish
            : AppLanguage.English;
    }

    public void SetLanguage(AppLanguage language)
    {
        CurrentLanguage = language;
    }

    public bool TrySetLanguage(string? code)
    {
        if (string.IsNullOrWhiteSpace(code)) return false;
        var norm = code.Trim().ToLowerInvariant();
        if (norm is "es" or "es-es" or "spanish" or "español")
        {
            CurrentLanguage = AppLanguage.Spanish;
            return true;
        }
        if (norm is "en" or "en-us" or "en-gb" or "english" or "inglés")
        {
            CurrentLanguage = AppLanguage.English;
            return true;
        }
        return false;
    }

    public string T(string key, params object[] args)
    {
        var table = CurrentLanguage == AppLanguage.Spanish ? Spanish : English;
        var template = table.TryGetValue(key, out var val)
            ? val
            : English.TryGetValue(key, out var fallback) ? fallback : key;

        return args.Length > 0 ? string.Format(CultureInfo.InvariantCulture, template, args) : template;
    }

    private static readonly Dictionary<string, string> Spanish = new(StringComparer.Ordinal)
    {
        ["app.title"] = "Ventoy 2026 by CroketWorld",
        ["app.url"] = "https://croket.tech",
        ["app.subtitle"] = "Consola multiplataforma Windows & Linux (.NET 11)",

        ["menu.main.header"] = "MENÚ PRINCIPAL",
        ["menu.main.install"] = "Instalar",
        ["menu.main.update"] = "Actualizar",
        ["menu.main.language"] = "Idioma",
        ["menu.main.help"] = "Ayuda",
        ["menu.main.exit"] = "Salir",
        ["menu.prompt"] = "Selecciona una opción",
        ["menu.back"] = "Volver atrás",
        ["menu.refresh"] = "Refrescar lista de pendrives",
        ["menu.invalid"] = "Opción no válida. Inténtalo de nuevo.",
        ["menu.press_key"] = "Pulsa Enter para continuar...",
        ["menu.bye"] = "Saliendo de Ventoy 2026. ¡Hasta pronto!",

        ["lang.header"] = "SELECCIONAR IDIOMA",
        ["lang.es"] = "Español",
        ["lang.en"] = "English",
        ["lang.changed"] = "Idioma cambiado a Español.",

        ["drive.installed_tag"] = "instalado",
        ["drive.none_found"] = "No se detectaron pendrives USB conectados.",
        ["drive.none_installed"] = "No se detectó ningún pendrive con Ventoy instalado.",
        ["drive.scanning"] = "Escaneando pendrives conectados...",

        ["update.header"] = "ACTUALIZAR VENTOY",
        ["update.select_hint"] = "Selecciona el pendrive con Ventoy que deseas actualizar:",
        ["update.all"] = "Actualizar todos",
        ["update.running"] = "Actualizando Ventoy en {0}...",
        ["update.running_all"] = "Actualizando {0} pendrives con Ventoy ({1}/{2}): {3}",
        ["update.success"] = "Actualización completada correctamente en {0}. Los archivos ISO se conservan intactos.",
        ["update.all_success"] = "Todos los pendrives ({0}) han sido actualizados correctamente.",
        ["update.failed"] = "Error al actualizar {0}: {1}",

        ["install.step1.header"] = "INSTALAR VENTOY — PASO 1/7: SELECCIONAR PENDRIVE",
        ["install.step2.header"] = "INSTALAR VENTOY — PASO 2/7: TIPO DE PARTICIÓN",
        ["install.step3.header"] = "INSTALAR VENTOY — PASO 3/7: FORMATO DE DISCO",
        ["install.step4.header"] = "INSTALAR VENTOY — PASO 4/7: TAMAÑO DE CLUSTER",
        ["install.step5.header"] = "INSTALAR VENTOY — PASO 5/7: PRESERVAR ESPACIO AL FINAL DEL DISCO",
        ["install.step6.header"] = "INSTALAR VENTOY — PASO 6/7: ALINEACIÓN DE PARTICIÓN",
        ["install.step7.header"] = "INSTALAR VENTOY — PASO 7/7: RESUMEN Y CONFIRMACIÓN",

        ["install.default_tag"] = "por defecto",
        ["install.cluster.default"] = "Por defecto",
        ["install.reserve.prompt"] = "¿Preservar algo de espacio al final del disco? (Y/N) [N]",
        ["install.reserve.size_prompt"] = "Introduce el tamaño a preservar (ej. 1gb, 512mb) o escribe '0' para volver",
        ["install.reserve.invalid"] = "Formato no válido. Usa valores como '1gb' o '512mb'.",
        ["install.reserve.too_large"] = "El espacio reservado excede la capacidad disponible del pendrive ({0}).",
        ["install.reserve.none"] = "No (0 MB)",

        ["install.align4k.prompt"] = "¿Alinear partición con 4KB? (Y/N) [Y]",
        ["install.yes"] = "Sí",
        ["install.no"] = "No",

        ["install.summary.drive"] = "Pendrive",
        ["install.summary.partition"] = "Tipo de partición",
        ["install.summary.fs"] = "Sistema de archivos",
        ["install.summary.cluster"] = "Tamaño de cluster",
        ["install.summary.reserve"] = "Espacio reservado al final",
        ["install.summary.align4k"] = "Alinear partición con 4KB",
        ["install.summary.action_install"] = "Iniciar instalación",

        ["install.confirm1"] = "ATENCIÓN: Se borrarán TODOS los datos de {0}. ¿Deseas continuar? (Y/N) [N]",
        ["install.confirm2"] = "SEGUNDA CONFIRMACIÓN: Esta acción destruirá todas las particiones de {0}. ¿Estás completamente seguro? (Y/N) [N]",
        ["install.cancelled"] = "Instalación cancelada por el usuario.",
        ["install.running"] = "Instalando Ventoy en {0}...",
        ["install.success"] = "¡Ventoy se ha instalado correctamente en {0}!",
        ["install.failed"] = "Error durante la instalación en {0}: {1}",

        ["progress.initializing"] = "Preparando backend de Ventoy...",
        ["progress.unmounting"] = "Desmontando volúmenes del dispositivo...",
        ["progress.partitioning"] = "Creando tabla de particiones ({0})...",
        ["progress.formatting"] = "Formateando partición principal ({0})...",
        ["progress.writing_boot"] = "Escribiendo cargador GRUB2 y partición VTOYEFI...",
        ["progress.aligning"] = "Verificando alineación 4KB y firma de disco...",
        ["progress.syncing"] = "Sincronizando caché de disco...",
        ["progress.completed"] = "Operación finalizada.",

        ["help.header"] = "GUÍA DE USO Y COMANDOS CLI",
        ["help.body"] = """
Ventoy 2026 by CroketWorld permite instalar y actualizar Ventoy de forma rápida, segura y multiplataforma (Windows y Linux) apoyándose en el motor nativo de Ventoy.

MODO INTERACTIVO:
  Ejecuta 'ventoy2026' sin parámetros para abrir el asistente paso a paso con soporte de refresco de pendrives, doble confirmación y barra de progreso a color.

COMANDOS DE LÍNEA DE ARGUMENTOS:
  ventoy2026 list [--installed-only] [--json]
      Lista los pendrives USB detectados y muestra si tienen Ventoy instalado.

  ventoy2026 install --drive <E:|/dev/sdb> [opciones]
      Instala Ventoy en el pendrive especificado.
      Opciones:
        --partition <mbr|gpt>           Tipo de partición (por defecto: mbr)
        --fs <exfat|ntfs|fat32|udf|...> Sistema de archivos (por defecto: exfat)
        --cluster <default|2kb..32mb>   Tamaño de cluster (por defecto: default)
        --reserve <1gb|512mb>           Espacio reservado al final del disco
        --align4k <true|false>          Alinear partición con 4KB (por defecto: true)
        --label <nombre>                Etiqueta del volumen (por defecto: Ventoy)
        --yes                           Confirmar sin preguntas interactivas
        --dry-run                       Simular el proceso sin escribir en disco
        --json-progress                 Emitir progreso en JSON (para UI externa/WinForms)

  ventoy2026 update --drive <E:|/dev/sdb> [--yes] [--dry-run] [--json-progress]
      Actualiza Ventoy de forma segura conservando tus archivos ISO.

  ventoy2026 update --all [--yes] [--dry-run] [--json-progress]
      Actualiza todos los pendrives conectados que ya tengan Ventoy instalado.

OPCIONES GLOBALES:
  --lang <es|en>    Fuerza el idioma de la consola
  -h, --help        Muestra esta guía de ayuda
  -v, --version     Muestra la versión de Ventoy 2026

EJEMPLOS:
  ventoy2026 install --drive E: --partition gpt --fs exfat --cluster 64kb --reserve 1gb
  ventoy2026 install --drive /dev/sdb --partition mbr --fs ext4 --align4k true --yes
  ventoy2026 update --all --yes
""",
        ["cli.error.missing_drive"] = "Debes especificar un pendrive con --drive <E:|/dev/sdb>.",
        ["cli.error.drive_not_found"] = "No se encontró el pendrive '{0}'. Ejecuta 'ventoy2026 list' para ver los disponibles.",
        ["cli.error.invalid_option"] = "Valor no válido para {0}: '{1}'.",
        ["cli.error.unknown_command"] = "Comando desconocido: '{0}'. Usa --help para ver los comandos disponibles."
    };

    private static readonly Dictionary<string, string> English = new(StringComparer.Ordinal)
    {
        ["app.title"] = "Ventoy 2026 by CroketWorld",
        ["app.url"] = "https://croket.tech",
        ["app.subtitle"] = "Cross-platform Windows & Linux Console (.NET 11)",

        ["menu.main.header"] = "MAIN MENU",
        ["menu.main.install"] = "Install",
        ["menu.main.update"] = "Update",
        ["menu.main.language"] = "Language",
        ["menu.main.help"] = "Help",
        ["menu.main.exit"] = "Exit",
        ["menu.prompt"] = "Select an option",
        ["menu.back"] = "Go back",
        ["menu.refresh"] = "Refresh USB drive list",
        ["menu.invalid"] = "Invalid option. Please try again.",
        ["menu.press_key"] = "Press Enter to continue...",
        ["menu.bye"] = "Exiting Ventoy 2026. See you soon!",

        ["lang.header"] = "SELECT LANGUAGE",
        ["lang.es"] = "Español",
        ["lang.en"] = "English",
        ["lang.changed"] = "Language switched to English.",

        ["drive.installed_tag"] = "installed",
        ["drive.none_found"] = "No connected USB flash drives were detected.",
        ["drive.none_installed"] = "No USB drives with Ventoy installed were detected.",
        ["drive.scanning"] = "Scanning connected USB drives...",

        ["update.header"] = "UPDATE VENTOY",
        ["update.select_hint"] = "Select the Ventoy USB drive you want to update:",
        ["update.all"] = "Update all",
        ["update.running"] = "Updating Ventoy on {0}...",
        ["update.running_all"] = "Updating {0} Ventoy drives ({1}/{2}): {3}",
        ["update.success"] = "Update completed successfully on {0}. Your ISO files remain untouched.",
        ["update.all_success"] = "All {0} Ventoy USB drives were updated successfully.",
        ["update.failed"] = "Failed to update {0}: {1}",

        ["install.step1.header"] = "INSTALL VENTOY — STEP 1/7: SELECT USB DRIVE",
        ["install.step2.header"] = "INSTALL VENTOY — STEP 2/7: PARTITION STYLE",
        ["install.step3.header"] = "INSTALL VENTOY — STEP 3/7: FILESYSTEM FORMAT",
        ["install.step4.header"] = "INSTALL VENTOY — STEP 4/7: CLUSTER SIZE",
        ["install.step5.header"] = "INSTALL VENTOY — STEP 5/7: PRESERVE SPACE AT END OF DISK",
        ["install.step6.header"] = "INSTALL VENTOY — STEP 6/7: PARTITION ALIGNMENT",
        ["install.step7.header"] = "INSTALL VENTOY — STEP 7/7: SUMMARY & CONFIRMATION",

        ["install.default_tag"] = "default",
        ["install.cluster.default"] = "Default",
        ["install.reserve.prompt"] = "Preserve some space at the end of the disk? (Y/N) [N]",
        ["install.reserve.size_prompt"] = "Enter reserved size (e.g. 1gb, 512mb) or type '0' to go back",
        ["install.reserve.invalid"] = "Invalid size format. Use values like '1gb' or '512mb'.",
        ["install.reserve.too_large"] = "Reserved space exceeds available capacity on drive ({0}).",
        ["install.reserve.none"] = "No (0 MB)",

        ["install.align4k.prompt"] = "Align partition with 4KB? (Y/N) [Y]",
        ["install.yes"] = "Yes",
        ["install.no"] = "No",

        ["install.summary.drive"] = "USB Drive",
        ["install.summary.partition"] = "Partition style",
        ["install.summary.fs"] = "Filesystem",
        ["install.summary.cluster"] = "Cluster size",
        ["install.summary.reserve"] = "Reserved space at end",
        ["install.summary.align4k"] = "Align partition with 4KB",
        ["install.summary.action_install"] = "Start installation",

        ["install.confirm1"] = "WARNING: ALL data on {0} will be erased. Continue? (Y/N) [N]",
        ["install.confirm2"] = "DOUBLE CHECK: This will destroy all partitions on {0}. Are you completely sure? (Y/N) [N]",
        ["install.cancelled"] = "Installation cancelled by user.",
        ["install.running"] = "Installing Ventoy on {0}...",
        ["install.success"] = "Ventoy was successfully installed on {0}!",
        ["install.failed"] = "Installation failed on {0}: {1}",

        ["progress.initializing"] = "Preparing Ventoy backend...",
        ["progress.unmounting"] = "Unmounting device volumes...",
        ["progress.partitioning"] = "Creating partition table ({0})...",
        ["progress.formatting"] = "Formatting main data partition ({0})...",
        ["progress.writing_boot"] = "Writing GRUB2 bootloader and VTOYEFI partition...",
        ["progress.aligning"] = "Verifying 4KB alignment and disk signature...",
        ["progress.syncing"] = "Syncing disk buffers...",
        ["progress.completed"] = "Operation completed.",

        ["help.header"] = "USAGE GUIDE & CLI COMMANDS",
        ["help.body"] = """
Ventoy 2026 by CroketWorld installs and updates Ventoy quickly and safely across Windows and Linux by leveraging the native Ventoy engine.

INTERACTIVE MODE:
  Run 'ventoy2026' without arguments to open the step-by-step console wizard with drive list refresh, double confirmation, and colored progress bar.

COMMAND-LINE ARGUMENTS:
  ventoy2026 list [--installed-only] [--json]
      Lists connected USB flash drives and shows whether Ventoy is installed.

  ventoy2026 install --drive <E:|/dev/sdb> [options]
      Installs Ventoy onto the selected USB drive.
      Options:
        --partition <mbr|gpt>           Partition style (default: mbr)
        --fs <exfat|ntfs|fat32|udf|...> Filesystem format (default: exfat)
        --cluster <default|2kb..32mb>   Cluster size (default: default)
        --reserve <1gb|512mb>           Preserve space at the end of the disk
        --align4k <true|false>          Align partition with 4KB (default: true)
        --label <name>                  Volume label (default: Ventoy)
        --yes                           Skip interactive confirmation prompts
        --dry-run                       Simulate operation without writing to disk
        --json-progress                 Emit JSON progress lines (for external UI / WinForms)

  ventoy2026 update --drive <E:|/dev/sdb> [--yes] [--dry-run] [--json-progress]
      Safely updates Ventoy while preserving your existing ISO files.

  ventoy2026 update --all [--yes] [--dry-run] [--json-progress]
      Updates all connected USB drives that already have Ventoy installed.

GLOBAL OPTIONS:
  --lang <es|en>    Override console language
  -h, --help        Display this help guide
  -v, --version     Show Ventoy 2026 version

EXAMPLES:
  ventoy2026 install --drive E: --partition gpt --fs exfat --cluster 64kb --reserve 1gb
  ventoy2026 install --drive /dev/sdb --partition mbr --fs ext4 --align4k true --yes
  ventoy2026 update --all --yes
""",
        ["cli.error.missing_drive"] = "You must specify a drive with --drive <E:|/dev/sdb>.",
        ["cli.error.drive_not_found"] = "USB drive '{0}' was not found. Run 'ventoy2026 list' to inspect connected drives.",
        ["cli.error.invalid_option"] = "Invalid value for {0}: '{1}'.",
        ["cli.error.unknown_command"] = "Unknown command: '{0}'. Use --help to view available commands."
    };
}
