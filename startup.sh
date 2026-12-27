#!/usr/bin/env bash
set -eu
mkdir -p "$HOME/.config/autostart"
for task in "$@"; do
  case "$task" in display|kiosk) ;; *) exit 1;; esac
  cat > "$HOME/.config/autostart/home-station-$task.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=Home Station $task
Exec=/bin/bash $HOME/home-station/$task.sh
Terminal=false
EOF
done
