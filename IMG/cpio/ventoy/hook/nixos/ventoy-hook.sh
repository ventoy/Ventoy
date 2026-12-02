#!/ventoy/busybox/sh
#************************************************************************************
# Copyright (c) 2020, longpanda <admin@ventoy.net>
# 
# This program is free software; you can redistribute it and/or
# modify it under the terms of the GNU General Public License as
# published by the Free Software Foundation; either version 3 of the
# License, or (at your option) any later version.
# 
# This program is distributed in the hope that it will be useful, but
# WITHOUT ANY WARRANTY; without even the implied warranty of
# MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the GNU
# General Public License for more details.
# 
# You should have received a copy of the GNU General Public License
# along with this program; if not, see <http://www.gnu.org/licenses/>.
# 
#************************************************************************************

. $VTOY_PATH/hook/ventoy-os-lib.sh

PATH=$BUSYBOX_PATH/:$VTOY_PATH/tool:$PATH

if [ -e /etc/systemd/system ]; then
	system=$($FIND /nix -type d | $GREP 'initrd-units$')
	echo "nixos with systemd $system" >> $VTLOG

	mkdir -p $system/initrd-root-device.target.wants
	cp -a $VTOY_PATH/hook/nixos/ventoy-disk.service $system/
	ln -sf $system/ventoy-disk.service $system/initrd-root-device.target.wants/ventoy-disk.service
else
	echo "nixos init script" >> $VTLOG
	vtRuleFile=$($FIND / -name '*.rules' -type f | $GREP udev | $HEAD -n1)
	ventoy_add_udev_rule_with_path "$VTOY_PATH/hook/default/udev_disk_hook.sh %k noreplace" "${vtRuleFile%/*}/99-ventoy.rules"
fi
