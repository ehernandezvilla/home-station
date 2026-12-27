@echo off
setlocal
cd /d "%~dp0"
if not exist pi-host.txt (
 echo Crea pi-host.txt con una linea: usuario@direccion-de-la-pi
 pause
 exit /b 1
)
if not exist "%~1\" (
 echo Arrastra carpetas sobre este archivo.
 echo   Artista: una carpeta con sus albumes adentro.
 echo   Playlist: una carpeta con canciones.
 pause
 exit /b 1
)
set /p PI=<pi-host.txt
set DEST=Music
choice /c AP /m "Que son estas carpetas: A = artistas, P = playlists"
if errorlevel 2 set DEST=Music/Playlists
:next
if "%~1"=="" goto done
scp -r -i "%USERPROFILE%\.ssh\home_station_ed25519" -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes "%~1" "%PI%:%DEST%/"
if errorlevel 1 (
 echo No se pudo copiar "%~nx1"
 pause
 exit /b 1
)
echo Copiado: "%~nx1"
shift
goto next
:done
echo Listo. Aparece en Mi musica en unos segundos.
pause
