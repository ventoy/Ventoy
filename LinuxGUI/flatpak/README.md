# Ventoy2Disk as a Flatpak

This builds the GTK3 version of Ventoy2Disk with `VTOY_UDISKS2`. It runs in a sandbox as a normal user. UDisks2 asks for the password, unmounts the disk and opens it, see [ventoy_udisks2.c](../Ventoy2Disk/UDisks2/ventoy_udisks2.c).

The GUI is compiled from this repository. The boot files that are written to the USB disk come from the official release.

## Build

Run this in the root folder of the repository:

```sh
flatpak install --user flathub org.flatpak.Builder org.gnome.Sdk//51 org.gnome.Platform//51

flatpak run org.flatpak.Builder --user --force-clean --state-dir=flatpak-out/state --repo=flatpak-out/repo \
    flatpak-out/build LinuxGUI/flatpak/net.ventoy.VentoyGUI.yml

flatpak build-bundle --runtime-repo=https://dl.flathub.org/repo/flathub.flatpakrepo \
    flatpak-out/repo ventoy-linux-x86_64.flatpak net.ventoy.VentoyGUI
```

Anyone can then install the file with `flatpak install --user ventoy-linux-x86_64.flatpak`.

## New Ventoy version

Change the `url` and `sha256` of the release in [net.ventoy.VentoyGUI.yml](net.ventoy.VentoyGUI.yml), and add the version to [net.ventoy.VentoyGUI.metainfo.xml](net.ventoy.VentoyGUI.metainfo.xml).
