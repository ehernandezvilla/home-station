# Home Station

Control táctil de Spotify Premium para una Raspberry Pi. Abrir `index.html` muestra una demo sin audio ni credenciales. Hay tres diseños: Pulso, Aurora y Clásico. El botón con el nombre del diseño, arriba a la izquierda, abre la lista para elegir otro y el navegador lo recuerda. Los tokens y la guía para agregar otro diseño están en [design/README.md](design/README.md).

## Primera versión

- Raspberry Pi 4, microSD de al menos 32 GB, fuente y Wi-Fi disponibles. Pantalla confirmada por foto: 5inch HDMI LCD V2, 800 × 480 px, controlador táctil XPT2046. Diseño horizontal. Táctil validado en la Pi, incluidas las esquinas.
- Base: Raspberry Pi OS de 64 bits con escritorio y Chromium en modo kiosco. Conservar la sesión gráfica para ejecutar aplicaciones nativas en el futuro.
- Integrar Spotify mediante un servicio local con OAuth, consultar el dispositivo activo y mostrar canción, portada y progreso. Implementar reproducción, cambio de pista, volumen cuando esté disponible y favoritos. Prever estados sin conexión, sin dispositivo activo y sesión vencida.
- Validado en la Pi: táctil, arranque hasta el reproductor sin intervención y audio por un parlante Bluetooth. Las pruebas pendientes están en el tablero.

## Extras opcionales para el final (nice to have)

- Emulación de SNES.
- Modo cantar con letras por HDMI.

### Viabilidad del modo cantar

Mantener los controles en el LCD y mostrar las letras en el televisor o proyector. Probar primero con la app oficial de Spotify en un computador conectado por HDMI, seleccionado como reproductor desde la estación. Activar Letras en esa app si la canción y el dispositivo lo permiten. Comprobar la ruta del audio al cambiar de reproductor.

Para usar directamente la salida micro-HDMI de la Pi, verificar la conexión del LCD, la pantalla extendida y la compatibilidad del reproductor oficial con letras antes de comprometer esa función. No integrar letras externas sincronizadas con Spotify. Ver [política de Spotify](https://developer.spotify.com/policy).

## Ampliaciones

Para admitir instalaciones desde Inicio, añadir un catálogo con identificadores conocidos. El servicio local gestionará la instalación y apertura de apps web o nativas sin aceptar comandos arbitrarios del navegador. Al cerrar una app nativa se recuperará el panel. Evaluar un emulador al final y comprobar la compatibilidad con la versión elegida del sistema.

Después de Spotify, medir el consumo conjunto de Pi y LCD para elegir batería según autonomía deseada. Revisar primero los sensores de presencia y luz disponibles. Reservar carcasa y perilla para el diseño físico final. Usar AliExpress para las compras de componentes.


## Conexión de Spotify en el PC

Con Node.js 22.12 o posterior, ejecutar `npm start` y abrir http://127.0.0.1:8787/spotify en el mismo PC. Si falta `.env`, copiar `.env.example` con ese nombre. Registrar http://127.0.0.1:8787/callback en el Dashboard y completar SPOTIFY_CLIENT_ID en `.env`. Se lee al iniciar la autorización. Usamos PKCE sin Client Secret.

Tras autorizar, abrir http://127.0.0.1:8787/ para controlar Spotify. La demo sigue en http://127.0.0.1:8787/?demo o abriendo index.html directamente. Para cerrar la sesión local, ir a /spotify y pulsar Desconectar.

El servidor conserva una sesión persistente por instalación. Vence tras 30 días sin uso y se renueva sola al usar el panel, hasta los 180 días que Spotify permite desde cada autorización. Después hay que vincular de nuevo. Desde 14 días antes, Inicio muestra un aviso para renovar, y Ajustes indica siempre la fecha. El navegador necesita su cookie HttpOnly. El token de renovación se cifra en .env.session con STATION_SESSION_KEY generada automáticamente en .env. Ambos archivos son privados. El token de acceso se renueva en memoria.

El progreso se actualiza localmente cada segundo y el estado se consulta cada seis segundos con el panel visible. La onda de Pulso y el espectro de Clásico son decorativos. El control de volumen depende del dispositivo.


## Seguimiento y uso táctil

El [tablero interno](kanban.html) se abre directamente en el PC. No se instala en la Pi ni aparece en el panel. Los hitos están en tablero.js y la vista comprueba cambios cada 15 segundos. Los estados se actualizan al trabajar en el proyecto.

En Inicio, tocar Ajustes para configurar el teclado y el reloj tras 1, 5 o 15 minutos de inactividad. El modo Nunca está seleccionado de forma inicial. El reloj se cierra con un toque y no apaga la retroiluminación. El teclado se ofrece en la búsqueda y el filtro de la biblioteca del reproductor conectado. La autorización externa de Spotify usa su propia interfaz.

## Instalación en la Pi

Requiere Raspberry Pi OS de 64 bits con escritorio, labwc e inicio de sesión gráfico automático. Probado en una Pi 4 con Debian 13. Copiar home-station-pi.tar.gz al directorio personal y, como usuario normal, sin anteponer sudo, ejecutar en la Pi:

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

Respaldar ~/home-station, extraer el paquete encima con el mismo comando tar y reiniciar la Pi. El paquete no incluye .env ni .env.session, por lo que se conservan la configuración y la vinculación.

### Generar el paquete

Desde Git Bash, en la raíz del proyecto. Solo incluye archivos seguidos por git:

```bash
git ls-files '*.sh' '*.mjs' ':!test-*' qr.cjs QR-LICENSE.txt package.json index.html README.md 'panel/*.js' 'panel/*.css' 'design/*' panel/spotify.html \
  | tar --owner=0 --group=0 -czf home-station-pi.tar.gz -T -
```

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

- Las playlists propias y las compartidas que se guardaron en la cuenta aparecen en el panel. Las creadas por Spotify, como la radio de una canción, no aparecen. Comprobado por el usuario en el dispositivo el 27 de diciembre de 2026. Spotify [limitó el acceso de apps nuevas](https://developer.spotify.com/blog/2024-11-27-changes-to-the-web-api) a sus listas algorítmicas y editoriales, aunque no detalla el efecto en este listado.
- Para escuchar una radio en la Pi, reproducir algo en ella, abrir la radio en el celular y elegir Home Station como dispositivo. El usuario confirmó que puede iniciar una playlist desde el celular y usar la pantalla como control.
- No hay descargas ni modo sin conexión. El reproductor web transmite y los [términos](https://developer.spotify.com/terms) no permiten guardar copias.
- Las recomendaciones, los artistas relacionados y las canciones más populares de un artista no están disponibles para esta app.

## Inicio, clima y reposo

El panel conectado abre en Inicio, con hora, clima, música en curso y accesos a Música, Clima, Reloj y Ajustes. Es una capa sobre el reproductor, por lo que la música no se corta al cambiar de pantalla. Desde el reproductor se vuelve con el botón de la casa, que reemplaza al engranaje. Ajustes está en Inicio.

El reposo muestra un paisaje de Santiago que cambia con el amanecer, el atardecer y las nubes. Se activa desde Reloj o tras la inactividad definida en Ajustes, donde Nunca es el valor inicial.

weather.mjs consulta Open-Meteo como máximo cada 30 minutos, sin cuenta ni clave, con las coordenadas aproximadas de Santiago. Para otra comuna, cambiar ahí las coordenadas y el nombre. Sin red se conserva el último dato y, si es antiguo, se muestra su hora. Datos de [Open-Meteo](https://open-meteo.com/) bajo CC BY 4.0.

## Audio en la Pi y Bluetooth

Tocar el dispositivo en la parte superior abre Salida de audio. Esta Raspberry reproduce en la propia Pi mediante Spotify Web Playback SDK, que requiere Premium, el permiso streaming y Widevine en Chromium. Si no hay otra salida activa, por ejemplo tras reiniciar, basta con tocar reproducir o elegir una canción para activarla.

Para vincular un parlante, ponerlo en modo emparejamiento y usar Bluetooth → Buscar parlantes → Vincular. El emparejamiento se conserva al reiniciar. La reconexión se hace desde el mismo menú, con Conectar.

Si hay un parlante vinculado pero desconectado, al reproducir en la Pi se ofrece conectarlo o continuar sin Bluetooth. La comprobación ocurre al reproducir, cambiar de canción o elegir música, y cada 5 segundos mientras suena en la Pi. Si el parlante se desconecta a mitad de una canción, se pausa y se ofrece lo mismo.

## Vinculación con otro dispositivo

En la Pi, STATION_PAIRING=1 en .env habilita el enlace de equipo por el puerto local 8788. En Windows abrir vincular-pc.cmd con la clave SSH autorizada. Visitar http://127.0.0.1:8788 desde ese PC, escribir el PIN de la Pi, autorizar Spotify y comprobar la coincidencia del segundo número antes de confirmar en el LCD. Cerrar el túnel después. Si cambia la IP de la Pi, ajustar el destino del archivo cmd. La sesión de Spotify se guarda en la Pi. Desconectar en Cuenta Spotify antes de ceder el equipo.

El QR está desactivado por defecto. Solo al definir PAIR_HTTPS_ORIGIN como origen HTTPS sin barra final y reiniciar, se activa la ruta móvil en 127.0.0.1:8789. Requiere un proxy HTTPS de confianza que publique exclusivamente /link/<ticket> y /callback de ese puerto, sin registrar URLs de autorización, y registrar el origen con /callback en Spotify. No publicar 8787 ni 8788. El acceso a otras cuentas depende de la configuración de usuarios de la aplicación en Spotify. qr.cjs incluye código de qrcode y dijkstrajs bajo QR-LICENSE.txt.
