# Guía de uso e instalación

Detalle técnico de Home Station. La presentación está en el [README](../README.md).

## Instalación en la Pi

Requiere Raspberry Pi OS de 64 bits con escritorio, labwc e inicio de sesión gráfico automático. Probado en una Pi 4 con Debian 13. Generar el paquete como se indica más abajo, copiar home-station-pi.tar.gz al directorio personal y, como usuario normal, sin anteponer sudo, ejecutar en la Pi:

```bash
mkdir -p ~/home-station
tar -xzf ~/home-station-pi.tar.gz -C ~/home-station
cd ~/home-station
bash install.sh --kiosk
```

Omitir --kiosk para probar primero el servidor sin añadir el arranque de Chromium. Se solicita el Client ID público de Spotify. No copiar la sesión ni el .env del PC. Salir del kiosco con Alt+F4. El instalador no cambia la calibración, el cableado ni la resolución del LCD.

Para habilitar el táctil XPT2046, ejecutar `sudo bash touch-setup.sh` con un teclado conectado y seguir las indicaciones. Respalda config.txt antes de modificarlo y requiere reiniciar.

El kiosco usa un perfil propio de Chromium con `--password-store=basic`, para que el llavero del sistema no pida contraseña al arrancar. Sus cookies quedan menos protegidas ante quien tenga acceso a la microSD.

### Actualizar una instalación

Los fondos, .env y .env.session se conservan. Respaldar ~/home-station, extraer el paquete encima con el mismo comando tar y reiniciar la Pi.

### Generar el paquete

Desde Git Bash, en la raíz del proyecto. Solo incluye archivos seguidos por git:

```bash
git ls-files '*.sh' '*.mjs' ':!test-*' qr.cjs QR-LICENSE.txt package.json index.html README.md 'panel/*.js' 'panel/*.css' 'design/*' fondos/README.md LICENSE 'docs/*' panel/spotify.html panel/jugando.html \
  | tar --owner=0 --group=0 -czf home-station-pi.tar.gz -T -
```

## Conexión de Spotify

Con Node.js 22.12 o posterior, ejecutar `npm start` y abrir http://127.0.0.1:8787/spotify en el mismo PC. El primer arranque crea `.env` a partir de `.env.example`. Registrar http://127.0.0.1:8787/callback en el Dashboard y completar SPOTIFY_CLIENT_ID en `.env`. Se lee al iniciar la autorización. Usamos PKCE sin Client Secret.

Tras autorizar, abrir http://127.0.0.1:8787/ para controlar Spotify. La demo sigue en http://127.0.0.1:8787/?demo o abriendo index.html directamente. Para cerrar la sesión local, ir a /spotify y pulsar Desconectar.

El servidor conserva una sesión persistente por instalación. Vence tras 30 días sin uso y se renueva sola al usar el panel, hasta los 180 días que Spotify permite desde cada autorización. Después hay que vincular de nuevo. Desde 14 días antes, Inicio muestra un aviso para renovar, y Ajustes indica siempre la fecha. El navegador necesita su cookie HttpOnly. El token de renovación se cifra en .env.session con STATION_SESSION_KEY generada automáticamente en .env. Ambos archivos son privados. El token de acceso se renueva en memoria.

El progreso se actualiza localmente cada segundo y el estado se consulta cada seis segundos con el panel visible. La onda de Pulso y el espectro de WinClásico son decorativos. El control de volumen depende del dispositivo.

## Biblioteca

Arriba hay cuatro pestañas:

- **Playlists:** las creadas o guardadas en la cuenta.
- **Artistas:** los que sigue la cuenta, con sus álbumes.
- **Me gusta:** las canciones guardadas.
- **Más:** álbumes guardados, podcasts, lo escuchado hace poco y los favoritos.

El botón ⋯ de cada canción permite reproducirla, agregarla a la cola o agregarla a una playlist propia o colaborativa. En el reproductor, + agrega la canción que suena a una playlist. La cola muestra lo que viene, pero Spotify no permite saltar a una posición ni quitar canciones desde otras apps.

Spotify no reproduce como lista Me gusta, lo reciente ni los favoritos, así que se envían hasta 50 canciones desde la elegida. Su documentación tampoco confirma la reproducción de episodios desde otras apps.

### Permisos

Las sesiones autorizadas antes de estas funciones deben vincularse una vez más. El panel lo pide al abrir una sección que lo necesite.

| Permiso | Uso |
|---|---|
| streaming | Reproducir en la Pi |
| user-read-playback-state, user-modify-playback-state | Ver y controlar la música, la cola y los modos |
| playlist-read-private, playlist-read-collaborative | Ver las playlists |
| playlist-modify-private, playlist-modify-public | Agregar canciones a playlists |
| user-library-read, user-library-modify | Me gusta, álbumes y podcasts |
| user-follow-read | Artistas seguidos |
| user-read-recently-played, user-top-read | Lo reciente y los favoritos |

### Restricciones de Spotify

- Las playlists propias y las compartidas que se guardaron en la cuenta aparecen en el panel. Las creadas por Spotify, como la radio de una canción, no aparecen. Comprobado en el dispositivo el 27 de diciembre de 2026. Spotify [limitó el acceso de apps nuevas](https://developer.spotify.com/blog/2024-11-27-changes-to-the-web-api) a sus listas algorítmicas y editoriales, aunque no detalla el efecto en este listado.
- Para escuchar una radio en la Pi, reproducir algo en ella, abrir la radio en el celular y elegir Home Station como dispositivo. También se puede iniciar una playlist desde el celular y usar la pantalla como control.
- No hay descargas ni modo sin conexión. El reproductor web transmite y los [términos](https://developer.spotify.com/terms) no permiten guardar copias.
- Las recomendaciones, los artistas relacionados y las canciones más populares de un artista no están disponibles para esta app.

## Inicio, clima y reposo

El panel conectado abre en Inicio, con hora, clima, música en curso y accesos a Spotify, Mi música, Clima, Reloj, Juegos y Ajustes. Es una capa sobre el reproductor, por lo que la música no se corta al cambiar de pantalla. Desde el reproductor se vuelve con el botón de la casa, que reemplaza al engranaje. Ajustes está en Inicio.

El reposo muestra un paisaje de Santiago que cambia con el amanecer, el atardecer y las nubes. Se activa desde Reloj o tras la inactividad definida en Ajustes, donde Nunca es el valor inicial.

weather.mjs consulta Open-Meteo como máximo cada 30 minutos, sin cuenta ni clave, con las coordenadas de Santiago. Para otro lugar, definir STATION_PLACE, STATION_LAT y STATION_LON en .env y reiniciar el servicio. Sin red se conserva el último dato y, si es antiguo, se muestra su hora. Datos de [Open-Meteo](https://open-meteo.com/) bajo CC BY 4.0.

El reloj también admite imágenes y videos propios. Ver [fondos](../fondos/README.md).

En Ajustes se configuran el teclado en pantalla y el reloj tras 1, 5 o 15 minutos de inactividad. El reloj se cierra con un toque y no apaga la retroiluminación.

## Mi música

Reproduce archivos de la Pi, sin internet ni cuenta de Spotify. El motor es [MPD](https://www.musicpd.org), un programa libre que se instala aparte. En la Pi:

```bash
cd ~/home-station
bash musica.sh
```

El instalador usa `~/Music`. Para otra carpeta, por ejemplo en un disco USB, ejecutar `bash musica.sh /ruta/completa`. MPD corre como servicio del usuario y solo atiende por un socket local. Tras reiniciar la Pi, la música queda en pausa.

Orden de las carpetas:

```
Music/Artista/Álbum/01 Canción.flac
Music/Playlists/Para cocinar/Canción.mp3
```

Las carpetas definen artista, álbum y playlist. El título y el número de pista salen de las etiquetas del archivo o, si faltan, de su nombre. La carátula sale de `cover.jpg` o `cover.png` en la carpeta del álbum, o de la que traiga el archivo.

Para copiar desde Windows, arrastrar carpetas de artistas o de playlists sobre `agregar-musica.cmd`. Usa el mismo `pi-host.txt` y la misma clave que [Vincular desde otro equipo](#vincular-desde-otro-equipo). También sirve una memoria USB. Los archivos nuevos aparecen solos en unos 10 segundos. Si la carpeta está en un disco de red, tocar ↻ en la biblioteca.

Las colas de Spotify y Mi música son independientes. Al reproducir en una, la otra se pausa si sonaba en la Pi. Lo que suene en otro equipo, como un Echo, no se toca. Sin cuenta o sin sesión, /spotify muestra Usar Mi música.

## Estado del equipo

Inicio muestra el uso del procesador, la temperatura y la memoria, cada 5 segundos y solo mientras está a la vista. Al tocarlos se abre el detalle, con el disco, la alimentación y el tiempo encendida. Avisa si el voltaje es bajo, si la temperatura llega a 80 °C o si la Pi limita su velocidad. Los datos no salen del equipo ni se guardan.

## Juegos

Abre juegos de Super Nintendo a pantalla completa, encima del panel. El motor es [RetroArch](https://www.retroarch.com) con el núcleo Snes9x, que se instalan aparte. Snes9x es gratuito solo para uso no comercial. En la Pi:

```bash
cd ~/home-station
bash juegos.sh
```

Los archivos .sfc, .smc o .zip van en `~/Juegos`. Otra carpeta se define con STATION_GAMES en .env. Desde Windows, arrastrarlos sobre `agregar-juego.cmd`. Una imagen con el mismo nombre del juego, en JPG, PNG o WebP, se usa como carátula. El proyecto no incluye juegos: usa copias propias o juegos libres.

Para vincular un mando, ponerlo en modo emparejamiento y usar Juegos → Mandos o Ajustes → Bluetooth, y tocar Buscar. Ajustes → Bluetooth sirve también para parlantes, teclados y otros dispositivos: ahí se conectan, desconectan u olvidan. Después se reconecta al encenderlo. Un mando USB no necesita vinculación.

El juego se abre en una ventana sin bordes de 800 × 479 px, con una regla que `juegos.sh` agrega a `~/.config/labwc/rc.xml`. Usa X11 (Xwayland): por Wayland, RetroArch 1.20 se congelaba al azar. Con otra resolución hay que ajustar esa regla.

Para salir, pulsar Select + Start en el mando (Vista + Menú en uno de Xbox) o mantener el dedo 2 segundos en la pantalla. La partida se guarda al salir y continúa ahí la próxima vez. Al entrar a Juegos se detiene la música y se cierra Spotify en la Pi; mientras se juega, el panel queda reducido a una página mínima. Al volver a reproducir, Spotify tarda unos segundos en prepararse. Con un parlante Bluetooth el sonido puede llegar con retraso; con cable no ocurre.

## Audio en la Pi y Bluetooth

Tocar el dispositivo en la parte superior abre Salida de audio. Esta Raspberry reproduce en la propia Pi mediante Spotify Web Playback SDK, que requiere Premium, el permiso streaming y Widevine en Chromium. Si no hay otra salida activa, por ejemplo tras reiniciar, basta con tocar reproducir o elegir una canción para activarla.

Para vincular un parlante, ponerlo en modo emparejamiento y usar Parlantes → Buscar parlantes → Vincular. El emparejamiento se conserva al reiniciar. La reconexión se hace desde el mismo menú, con Conectar.

Si hay un parlante vinculado pero desconectado, al reproducir en la Pi se ofrece conectarlo o continuar sin Bluetooth. La comprobación ocurre al reproducir, cambiar de canción o elegir música, y cada 5 segundos mientras suena en la Pi. Si el parlante se desconecta a mitad de una canción, se pausa y se ofrece lo mismo.

Para usar HDMI, la salida de 3,5 mm o un DAC USB, tocar el dispositivo y luego Parlantes. Vale para Spotify en la Pi y para Mi música. Al elegir una salida con cable, el panel deja de pedir el parlante Bluetooth hasta que se vuelva a conectar uno.

## Vincular desde otro equipo

En la Pi, STATION_PAIRING=1 en .env habilita el enlace de equipo por el puerto local 8788. En Windows, crear pi-host.txt con una línea `usuario@direccion-de-la-pi`, tener la clave autorizada en `%USERPROFILE%\.ssh\home_station_ed25519` y abrir vincular-pc.cmd. Visitar http://127.0.0.1:8788 desde ese PC, escribir el PIN de la Pi, autorizar Spotify y comprobar la coincidencia del segundo número antes de confirmar en el LCD. Cerrar el túnel después. Si cambia la IP de la Pi, ajustar pi-host.txt. La sesión de Spotify se guarda en la Pi. Desconectar en Cuenta Spotify antes de ceder el equipo.

El QR está desactivado por defecto. Solo al definir PAIR_HTTPS_ORIGIN como origen HTTPS sin barra final y reiniciar, se activa la ruta móvil en 127.0.0.1:8789. Requiere un proxy HTTPS de confianza que publique exclusivamente /link/<ticket> y /callback de ese puerto, sin registrar URLs de autorización, y registrar el origen con /callback en Spotify. No publicar 8787 ni 8788. El acceso a otras cuentas depende de la configuración de usuarios de la aplicación en Spotify. qr.cjs incluye código de qrcode y dijkstrajs bajo [QR-LICENSE.txt](../QR-LICENSE.txt).

## Ideas para después

- Letras por HDMI. La API de Spotify no las entrega y no se integran letras externas sincronizadas. Habría que evaluar la app oficial en una segunda pantalla. Ver [política de Spotify](https://developer.spotify.com/policy).
- Batería y carcasa.
