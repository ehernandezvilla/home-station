#!/usr/bin/env bash
# Instala el motor de Juegos (RetroArch con Snes9x) para este usuario.
set -euo pipefail
[[ $EUID != 0 ]] || { echo 'Ejecutar como usuario normal.'; exit 1; }
core=/usr/lib/aarch64-linux-gnu/libretro/snes9x_libretro.so
data=$HOME/.local/share/home-station-games
# Ejecutarlo otra vez actualiza la configuración sin pedir contraseña.
if [[ ! -x /usr/bin/retroarch || ! -f $core ]]; then
  sudo apt-get update
  # Snes9x es gratuito solo para uso no comercial: Debian lo publica en non-free.
  sudo apt-get install -y --no-install-recommends retroarch libretro-snes9x
fi
[[ -f $core ]] || { echo "No se encontró $core"; exit 1; }
mkdir -p "$HOME/Juegos" "$HOME/.config" "$data"/{saves,states,system}
# Perfiles de botones de cada mando: Debian no los incluye.
profiles=054056810fc306ab307498511d0c2971cadd7420
if [[ $(cat "$data/autoconfig/version" 2>/dev/null) != "$profiles" ]]; then
  mkdir -p "$data/autoconfig"
  curl -fsSL "https://codeload.github.com/libretro/retroarch-joypad-autoconfig/tar.gz/$profiles" | tar -xz -C "$data/autoconfig" --strip-components=1 --wildcards '*/udev/*'
  echo "$profiles" > "$data/autoconfig/version"
fi
cat > "$HOME/.config/home-station-games.cfg" <<CONF
config_save_on_exit = "false"
savefile_directory = "$data/saves"
savestate_directory = "$data/states"
system_directory = "$data/system"
savestate_auto_save = "true"
savestate_auto_load = "true"
# El núcleo sí guarda, pero RetroArch no logra comprobarlo y lo omite.
core_info_savestate_bypass = "true"
libretro_info_path = "/usr/share/libretro/info"
autosave_interval = "30"
video_driver = "gl"
# A pantalla completa labwc deja de pedir cuadros y el juego se congela.
# Va en una ventana sin bordes: ver la regla de labwc más abajo.
video_fullscreen = "false"
video_windowed_fullscreen = "false"
# El audio marca el ritmo.
video_vsync = "false"
video_smooth = "false"
video_font_enable = "false"
aspect_ratio_index = "22"
audio_driver = "pulse"
audio_latency = "64"
input_driver = "wayland"
input_joypad_driver = "udev"
joypad_autoconfig_dir = "$data/autoconfig"
input_autodetect_enable = "true"
input_quit_gamepad_combo = "4"
quit_press_twice = "false"
pause_nonactive = "false"
menu_enable_widgets = "false"
network_cmd_enable = "false"
CONF
# Conserva lo que ya tenga rc.xml, como la calibración del táctil.
rc=$HOME/.config/labwc/rc.xml
mkdir -p "${rc%/*}"
[[ -f $rc ]] || printf '<?xml version="1.0"?>\n<openbox_config xmlns="http://openbox.org/3.4/rc">\n</openbox_config>\n' > "$rc"
if ! grep -q retroarch "$rc"; then
  cp "$rc" "$rc.respaldo-juegos"
  python3 - "$rc" <<'PY'
import sys
path=sys.argv[1]
text=open(path,encoding='utf-8').read()
rule='''		<!-- Home Station: juegos sin bordes. Un píxel menos evita que labwc los congele. -->
		<windowRule identifier="*retroarch*" serverDecoration="no" skipTaskbar="yes">
			<action name="MoveTo" x="0" y="0"/>
			<action name="ResizeTo" width="800" height="479"/>
		</windowRule>
'''
if '</windowRules>' in text:
    text=text.replace('</windowRules>',rule+'	</windowRules>',1)
elif '</openbox_config>' in text:
    text=text.replace('</openbox_config>','	<windowRules>\n'+rule+'	</windowRules>\n</openbox_config>',1)
else:
    sys.exit('No se reconoce '+path)
open(path,'w',encoding='utf-8').write(text)
PY
  pkill -HUP -x labwc || true
fi
echo "Juegos listo. Copia tus archivos .sfc, .smc o .zip en $HOME/Juegos"
