#!/usr/bin/env bash
# Instala el motor de Juegos (RetroArch con Snes9x) para este usuario.
set -euo pipefail
[[ $EUID != 0 ]] || { echo 'Ejecutar como usuario normal.'; exit 1; }
core=/usr/lib/aarch64-linux-gnu/libretro/snes9x_libretro.so
data=$HOME/.local/share/home-station-games
if [[ ! -x /usr/bin/retroarch || ! -f $core ]]; then
  sudo apt-get update
  # Snes9x es gratuito solo para uso no comercial: Debian lo publica en non-free.
  sudo apt-get install -y --no-install-recommends retroarch libretro-snes9x
fi
[[ -f $core ]] || { echo "No se encontró $core"; exit 1; }
mkdir -p "$HOME/Juegos" "$HOME/.config" "$data"/{saves,states,system}
cat > "$HOME/.config/home-station-games.cfg" <<CONF
config_save_on_exit = "false"
savefile_directory = "$data/saves"
savestate_directory = "$data/states"
system_directory = "$data/system"
savestate_auto_save = "true"
savestate_auto_load = "true"
autosave_interval = "30"
video_driver = "gl"
video_fullscreen = "true"
video_windowed_fullscreen = "true"
video_smooth = "false"
video_font_enable = "false"
aspect_ratio_index = "22"
audio_driver = "pulse"
audio_latency = "64"
input_driver = "wayland"
input_joypad_driver = "sdl2"
input_autodetect_enable = "true"
input_quit_gamepad_combo = "4"
quit_press_twice = "false"
pause_nonactive = "false"
menu_enable_widgets = "false"
network_cmd_enable = "false"
CONF
echo "Juegos listo. Copia tus archivos .sfc, .smc o .zip en $HOME/Juegos"
