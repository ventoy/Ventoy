#!/bin/sh

# the same places as with "VentoyGUI --xdg"
mkdir -p "$XDG_CACHE_HOME/ventoy" "$XDG_CONFIG_HOME/ventoy"

cd /app/share/ventoy || exit 1
exec net.ventoy.VentoyGUI -l "$XDG_CACHE_HOME/ventoy/ventoy.log" -i "$XDG_CONFIG_HOME/ventoy/Ventoy2Disk.ini" "$@"
