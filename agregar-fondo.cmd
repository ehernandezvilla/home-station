@echo off
setlocal
cd /d "%~dp0"
if not exist pi-host.txt (
 echo Crea pi-host.txt con una linea: usuario@direccion-de-la-pi
 pause
 exit /b 1
)
if "%~1"=="" (
 echo Arrastra imagenes o videos sobre este archivo.
 pause
 exit /b 1
)
set /p PI=<pi-host.txt
:next
if "%~1"=="" goto done
scp -i "%USERPROFILE%\.ssh\home_station_ed25519" -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes "%~1" "%PI%:home-station/fondos/"
if errorlevel 1 (
 echo No se pudo copiar "%~nx1"
 pause
 exit /b 1
)
echo Copiado: "%~nx1"
shift
goto next
:done
echo Listo. En la Pi: Ajustes, Fondo del reloj.
pause
