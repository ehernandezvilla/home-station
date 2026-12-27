#!/usr/bin/env bash
# Instala el motor de Mi música (MPD) para este usuario.
# Uso: bash musica.sh [carpeta de música]   Por defecto, ~/Music
set -euo pipefail
[[ $EUID != 0 ]] || { echo 'Ejecutar como usuario normal.'; exit 1; }
music=${1:-$HOME/Music}
data=$HOME/.local/share/home-station-music
conf=$HOME/.config/home-station-music.conf
[[ $music == /* && $music != *[\"\\]* ]] || { echo 'Indica la ruta completa de la carpeta.'; exit 1; }
if ! command -v mpd >/dev/null; then
  sudo apt-get update
  sudo apt-get install -y mpd
  # El paquete trae un servicio general que no usamos: el nuestro suena en la sesión del usuario.
  sudo systemctl disable --now mpd.service mpd.socket 2>/dev/null || true
  systemctl --user disable --now mpd.service mpd.socket 2>/dev/null || true
fi
mkdir -p "$music" "$data/playlists" "$HOME/.config/systemd/user"
[[ -d $music/Playlists ]] || mkdir "$music/Playlists" 2>/dev/null || true
# Volumen moderado la primera vez.
[[ -f $data/state ]] || echo 'sw_volume: 30' > "$data/state"
cat > "$conf" <<CONF
music_directory "$music"
playlist_directory "$data/playlists"
db_file "$data/db"
state_file "$data/state"
bind_to_address "/run/user/$UID/home-station-mpd.sock"
auto_update "yes"
restore_paused "yes"
zeroconf_enabled "no"
audio_output {
  type "pipewire"
  name "Home Station"
  mixer_type "software"
}
CONF
cat > "$HOME/.config/systemd/user/home-station-music.service" <<'UNIT'
[Unit]
Description=Home Station Mi música
After=pipewire.service wireplumber.service
[Service]
ExecStart=/usr/bin/mpd --no-daemon %h/.config/home-station-music.conf
Restart=on-failure
RestartSec=4
[Install]
WantedBy=default.target
UNIT
systemctl --user daemon-reload
systemctl --user enable home-station-music.service
systemctl --user restart home-station-music.service
for _ in {1..20}; do
  [[ -S /run/user/$UID/home-station-mpd.sock ]] && { echo "Mi música lista. Copia tus canciones en $music"; exit; }
  sleep 0.5
done
echo 'MPD no inició. Revisa: journalctl --user -u home-station-music'
exit 1
