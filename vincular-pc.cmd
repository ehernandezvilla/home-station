@echo off
setlocal
echo Home Station - conecta desde http://127.0.0.1:8788
echo Cierra esta ventana al terminar.
ssh -N -T -i "%USERPROFILE%\.ssh\home_station_ed25519" -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -L 127.0.0.1:8788:127.0.0.1:8788 usuario@direccion-de-la-pi
if errorlevel 1 pause
