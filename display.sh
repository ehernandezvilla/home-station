#!/usr/bin/env bash
set -eu
# Apply the tested mode only to the LCD port without a monitor descriptor.
sleep 3
for output in /sys/class/drm/card*-HDMI-A-2; do
  if [[ -r "$output/status" && $(cat "$output/status") == connected && -r "$output/edid" ]] && ! head -c 1 "$output/edid" | grep -aq .; then
    wlr-randr --output HDMI-A-2 --custom-mode 800x480@60Hz
  fi
done
