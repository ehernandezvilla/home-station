# Home Station

Una estación táctil para Raspberry Pi con Spotify, clima y reloj, y diseños que se pueden cambiar o crear.

*Touch home station for Raspberry Pi: Spotify, weather and clock with swappable skins. Vanilla JS + Node.js, running in Chromium kiosk mode. Docs are in Spanish; issues and PRs in English are welcome.*

![Reproductor con el diseño WinClásico](docs/img/winclasico.png)

| Inicio | Aurora | Pulso |
|---|---|---|
| ![Inicio con hora, clima y accesos](docs/img/inicio.png) | ![Diseño Aurora](docs/img/aurora.png) | ![Diseño Pulso](docs/img/pulso.png) |

## Qué hace

- **Spotify:** controla Spotify Premium en la propia Pi o en otros equipos, como un Echo.
- **Mi música:** tus archivos MP3, FLAC, AAC, OGG, Opus y WAV, sin internet ni cuenta. Usa [MPD](https://www.musicpd.org) como motor. Ver [cómo instalarla](docs/guia.md#mi-música).
- **Juegos:** tus juegos de Super Nintendo con un mando Bluetooth o USB. Usa [RetroArch](https://www.retroarch.com) y Snes9x. Ver [cómo instalarla](docs/guia.md#juegos).
- **Estado del equipo:** procesador, temperatura y memoria en Inicio. Al tocarlos se ven también el disco y la alimentación.
- **Salida de audio:** Bluetooth, HDMI, 3,5 mm o USB.
- **Biblioteca:** playlists, artistas, álbumes, podcasts, historial, búsqueda, cola y favoritos.
- **Clima:** ahora, por hora y a cinco días, con Open-Meteo.
- **Reloj:** paisaje que cambia con el día, o [tus imágenes y videos](fondos/README.md).
- **Diseños:** Pulso, Aurora y WinClásico. Puedes [crear otro](design/README.md).

## Probar la demo

No necesita Raspberry Pi ni cuenta. Con [Node.js](https://nodejs.org) 22.12 o posterior:

```bash
npm start
```

Abre http://127.0.0.1:8787/?demo en una ventana de 800 × 480 px. También sirve abrir `index.html` directamente.

## Instalar en una Raspberry Pi

Probado en una Raspberry Pi 4 con Raspberry Pi OS de 64 bits (Debian 13), labwc y una pantalla táctil HDMI de 5" y 800 × 480 px con controlador XPT2046. Otras pantallas pueden necesitar ajustes.

1. Crea una app en el [Dashboard de Spotify](https://developer.spotify.com/dashboard), con `http://127.0.0.1:8787/callback` como Redirect URI y Web API y Web Playback SDK activados. Cada persona usa su propio Client ID y necesita Premium.
2. Descarga el proyecto en `~/home-station` y ejecuta el instalador como usuario normal:

   ```bash
   cd ~/home-station
   bash install.sh --kiosk
   ```

3. En la pantalla, abre Spotify y autoriza la cuenta.

El táctil XPT2046, el Bluetooth, la vinculación desde otro equipo y las actualizaciones están en la [guía](docs/guia.md).

## Cómo está hecho

Es una aplicación web local, sin dependencias ni compilación. Un servidor Node.js guarda la sesión y habla con Spotify. La pantalla es HTML, CSS y JavaScript en Chromium en modo kiosco.

| Ruta | Contenido |
|---|---|
| `server.mjs`, `api.mjs`, `session.mjs` | Servidor, acciones de Spotify permitidas y sesión cifrada |
| `musica.mjs`, `musica.sh` | Mi música: conexión con MPD e instalador |
| `sistema.mjs` | Estado del equipo |
| `juegos.mjs`, `juegos.sh` | Juegos: lista, apertura de RetroArch e instalador |
| `weather.mjs`, `bluetooth.mjs`, `salidas.mjs`, `pairing.mjs`, `fondos.mjs` | Clima, parlantes, salidas con cable, vinculación y fondos |
| `panel/` | Pantallas y controles |
| `design/` | [Tokens, contrato y diseños](design/README.md) |
| `fondos/` | [Imágenes y videos del reloj](fondos/README.md) |

El servidor solo atiende en la propia Pi. No lo expongas a la red ni a internet.

## Colaborar

Diseños, secciones nuevas, soporte para otras pantallas, traducciones y correcciones son bienvenidos. Empieza por [CONTRIBUTING.md](CONTRIBUTING.md).

## Licencia y marcas

El código está bajo la [licencia MIT](LICENSE). No cubre los logos de Spotify de `design/assets/`, que pertenecen a Spotify y se usan según sus [normas de marca](https://developer.spotify.com/documentation/design). El generador de QR conserva [sus licencias](QR-LICENSE.txt). El clima es de [Open-Meteo](https://open-meteo.com/), bajo CC BY 4.0.

El uso de Spotify está sujeto a sus [condiciones para desarrolladores](https://developer.spotify.com/terms), que limitan los usos comerciales. Proyecto independiente, sin relación con Spotify. WinClásico es un homenaje a los reproductores de escritorio de los 90, con dibujo propio.
