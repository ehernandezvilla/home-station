#!/usr/bin/env bash
set -euo pipefail
file=/boot/firmware/config.txt
[[ $EUID == 0 && -f $file && -f /boot/firmware/overlays/ads7846.dtbo ]] || exit 1
if grep -Eq '^[[:space:]]*dtoverlay=.*ads7846' "$file"; then
 echo 'ADS7846 ya configurado. Comprueba el reinicio.'; exit 0
fi
echo 'Suelta la pantalla y pulsa Enter en el teclado.'
read -r
pinctrl get 25 | grep -q 'hi' || { echo 'GPIO25 no está en reposo. No se hicieron cambios.'; exit 1; }
echo 'Presiona y suelta la pantalla dos veces con el dedo o un lápiz resistivo, sin forzar.'
for level in lo hi lo hi; do
 found=0
 for ((i=0;i<180;i++)); do
  if pinctrl get 25 | grep -qw "$level"; then found=1;break;fi
  sleep 0.06
 done
 if [[ $found == 0 ]]; then echo 'No se detectaron los dos toques. Sin cambios.'; exit 1; fi
 echo "GPIO25 $level"
done
if [[ $(vcgencmd get_throttled) != throttled=0x0 ]]; then echo 'Revisar alimentación y temperatura antes de continuar.'; exit 1; fi
backup="$file.before-touch-$(date +%s)"
cp "$file" "$backup"
printf '\n[all]\n# Home Station XPT2046\ndtparam=spi=on\ndtoverlay=ads7846,cs=1,penirq=25,penirq_pull=2,speed=1000000,xohms=100\n' >> "$file"
sync
echo "Respaldo: $backup"
echo 'Configurado. Reinicia con sudo reboot para aplicar.'
