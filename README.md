# Home Station

Control táctil de Spotify Premium para otro dispositivo. Abrir `index.html` para probar la maqueta sin audio ni credenciales. Pulso es el diseño inicial. Toca PULSO ▾ arriba a la izquierda o Aurora ▾ arriba a la izquierda para cambiar de diseño. El navegador recuerda el tema. La reproducción simulada y los favoritos se conservan durante la sesión al cambiar de tema. Los tokens activos están en panel/*.tokens.css. Las propuestas originales siguen en propuestas/.

## Primera versión

- Raspberry Pi 4, microSD de al menos 32 GB, fuente y Wi-Fi disponibles. Pantalla confirmada por foto: 5inch HDMI LCD V2, 800 × 480 px, controlador táctil XPT2046. Diseño horizontal. Validar en la Pi la conexión del táctil, la orientación y la precisión en los bordes.
- Base propuesta: Raspberry Pi OS de 64 bits con escritorio y Chromium en modo kiosco. Conservar la sesión gráfica para ejecutar aplicaciones nativas en el futuro.
- Integrar Spotify mediante un servicio local con OAuth, consultar el dispositivo activo y mostrar canción, portada y progreso. Implementar reproducción, cambio de pista, volumen cuando esté disponible y favoritos. Prever estados sin conexión, sin dispositivo activo y sesión vencida.
- Validar en la Pi el arranque sin teclado, la respuesta táctil y los cambios iniciados desde el celular.

## Extras opcionales para el final (nice to have)

- Emulación de SNES.
- Modo cantar con letras por HDMI.

### Viabilidad del modo cantar

Mantener los controles en el LCD y mostrar las letras en el televisor o proyector. Probar primero con la app oficial de Spotify en un computador conectado por HDMI, seleccionado como reproductor desde la estación. Activar Letras en esa app si la canción y el dispositivo lo permiten. Comprobar la ruta del audio al cambiar de reproductor.

Para usar directamente la salida micro-HDMI de la Pi, verificar la conexión del LCD, la pantalla extendida y la compatibilidad del reproductor oficial con letras antes de comprometer esa función. No integrar letras externas sincronizadas con Spotify. Ver [política de Spotify](https://developer.spotify.com/policy).

## Ampliaciones

La maqueta anterior con el selector de apps queda en panel/demo-inicial.html. Para admitir instalaciones desde Inicio, añadir un catálogo con identificadores conocidos. El servicio local gestionará la instalación y apertura de apps web o nativas sin aceptar comandos arbitrarios del navegador. Al cerrar una app nativa se recuperará el panel. Evaluar un emulador al final y comprobar la compatibilidad con la versión elegida del sistema.

Después de Spotify, medir el consumo conjunto de Pi y LCD para elegir batería según autonomía deseada. Revisar primero los sensores de presencia y luz disponibles. Reservar carcasa y perilla para el diseño físico final. Usar AliExpress para las compras de componentes.




## Conexión de Spotify en el PC

Con Node.js 22.12 o posterior, ejecutar `npm start` y abrir http://127.0.0.1:8787/spotify en el mismo PC. Si falta `.env`, copiar `.env.example` con ese nombre. Registrar http://127.0.0.1:8787/callback en el Dashboard y completar SPOTIFY_CLIENT_ID en `.env`. Se lee al iniciar la autorización. Usamos PKCE sin Client Secret.

Tras autorizar, abrir http://127.0.0.1:8787/ para controlar Spotify. La demo aislada sigue en http://127.0.0.1:8787/?demo o abriendo index.html directamente. Para cerrar la sesión local, ir a /spotify y pulsar Desconectar.

El servidor conserva una sesión persistente por instalación durante un máximo de 30 días. El navegador necesita su cookie HttpOnly. El token de renovación se cifra en .env.session con STATION_SESSION_KEY generada automáticamente en .env. Ambos archivos son privados. El token de acceso se renueva en memoria.

En Pulso, pulsa PLAYLISTS para ver la lista completa. El selector de dispositivo de ambos temas también abre la página de cuenta. El progreso se actualiza localmente cada segundo y el estado se consulta cada seis segundos con el panel visible. La onda de Pulso es decorativa. El control de volumen depende del dispositivo.


## Seguimiento y uso táctil

Abrir [el tablero interno](kanban.html) directamente o desde Ajustes. Los hitos están en tablero.js y la vista comprueba cambios cada 15 segundos. Los estados se actualizan al trabajar en el proyecto.

En Pulso o Aurora, tocar el engranaje para configurar el teclado y el reloj tras 1, 5 o 15 minutos de inactividad. El modo Nunca está seleccionado de forma inicial. El reloj se cierra con un toque y no apaga la retroiluminación. El teclado se ofrece en la búsqueda y el filtro de la biblioteca del reproductor conectado. La autorización externa de Spotify usa su propia interfaz.

## Instalación en la Pi (pendiente de prueba física)

Con Raspberry Pi OS de 64 bits con escritorio y labwc, copiar home-station-pi.tar.gz al directorio personal. Desde la terminal de la Pi ejecutar como usuario normal, sin anteponer sudo:

```bash
mkdir -p ~/home-station
tar -xzf ~/home-station-pi.tar.gz -C ~/home-station
cd ~/home-station
bash install.sh --kiosk
```

Omitir --kiosk para probar primero el servidor sin añadir el arranque de Chromium. Se solicita el Client ID público de Spotify. No copiar la sesión ni el .env del PC. El modo kiosco se abre en la siguiente sesión gráfica de labwc, con un perfil propio que requiere autorizar Spotify en la Pi. Para arrancar sin teclado comprobar el inicio automático de sesión gráfica. Salir con Alt+F4. El instalador no cambia la calibración, el cableado ni la resolución del LCD.

## Vinculación con otro dispositivo

En la Pi, STATION_PAIRING=1 en .env habilita el enlace de equipo por el puerto local 8788. En Windows abrir vincular-pc.cmd con la clave SSH autorizada. Visitar http://127.0.0.1:8788 desde ese PC, escribir el PIN de la Pi, autorizar Spotify y comprobar la coincidencia del segundo número antes de confirmar en el LCD. Cerrar el túnel después. Si cambia la IP de la Pi, ajustar el destino del archivo cmd. La sesión de Spotify se guarda en la Pi. Desconectar en Cuenta Spotify antes de ceder el equipo.

El QR está desactivado por defecto. Solo al definir PAIR_HTTPS_ORIGIN como origen HTTPS sin barra final y reiniciar, se activa la ruta móvil en 127.0.0.1:8789. Requiere un proxy HTTPS de confianza que publique exclusivamente /link/<ticket> y /callback de ese puerto, sin registrar URLs de autorización, y registrar el origen con /callback en Spotify. No publicar 8787 ni 8788. El acceso a otras cuentas depende de la configuración de usuarios de la aplicación en Spotify. qr.cjs incluye código de qrcode y dijkstrajs bajo QR-LICENSE.txt.
