#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
root=$(pwd -P)
if [[ ${1:-} == --check ]]; then
  bash -n musica.sh
  bash -n juegos.sh
  for file in *.mjs panel/*.js design/*.js design/skins/*/skin.js; do node --check "$file"; done
  node -e 'if(!require("node:util").parseEnv) process.exit(1)'
  echo 'Archivos y runtime OK'
  exit
fi
[[ $EUID != 0 && $(uname -m) == aarch64 && -f /etc/rpi-issue ]] || { echo 'Ejecutar como usuario normal en Raspberry Pi OS de 64 bits.'; exit 1; }
[[ "$root" == "$HOME/home-station" ]] || { echo 'Extrae el proyecto en ~/home-station'; exit 1; }
umask 077
mkdir -p fondos
sudo apt-get update
sudo apt-get install -y nodejs chromium curl
bash install.sh --check
if ! grep -qE '^SPOTIFY_CLIENT_ID=.+' .env 2>/dev/null; then
  read -rp 'Client ID de Spotify: ' client
  [[ $client =~ ^[a-zA-Z0-9]+$ ]] || exit 1
  # Conserva lo que ya hubiera, como la clave de sesión o el lugar del clima.
  touch .env
  sed -i '/^SPOTIFY_CLIENT_ID=/d;/^SPOTIFY_REDIRECT_URI=/d' .env
  printf 'SPOTIFY_CLIENT_ID=%s\nSPOTIFY_REDIRECT_URI=http://127.0.0.1:8787/callback\n' "$client" >> .env
fi
chmod 600 .env
mkdir -p "$HOME/.config/systemd/user"
cat > "$HOME/.config/systemd/user/home-station.service" <<'UNIT'
[Unit]
Description=Home Station
[Service]
WorkingDirectory=%h/home-station
ExecStart=/usr/bin/node server.mjs
Restart=on-failure
RestartSec=4
UMask=0077
[Install]
WantedBy=default.target
UNIT
systemctl --user daemon-reload
systemctl --user enable home-station.service
systemctl --user restart home-station.service
curl --retry 10 --retry-connrefused --retry-delay 1 -fsS http://127.0.0.1:8787/spotify >/dev/null
if [[ ${1:-} == --kiosk ]]; then
  bash startup.sh display kiosk
  if [[ -S /run/user/$UID/wayland-0 ]]; then
    export XDG_RUNTIME_DIR=/run/user/$UID WAYLAND_DISPLAY=wayland-0
    systemd-run --user --collect --setenv=WAYLAND_DISPLAY=wayland-0 /bin/bash "$root/kiosk.sh"
  fi
fi
echo 'Home Station disponible en http://127.0.0.1:8787/'
