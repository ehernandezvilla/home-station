@echo off
setlocal
cd /d "%~dp0"
if not exist pi-host.txt (
 echo Crea pi-host.txt con una linea: usuario@direccion-de-la-pi
 pause
 exit /b 1
)
set /p PI=<pi-host.txt
echo Home Station - conecta desde http://127.0.0.1:8788
echo Cierra esta ventana al terminar.
ssh -N -T -i "%USERPROFILE%\.ssh\home_station_ed25519" -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -L 127.0.0.1:8788:127.0.0.1:8788 %PI%
if errorlevel 1 pause
