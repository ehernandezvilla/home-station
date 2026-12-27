# Fondos del reloj

Copia aquí tus imágenes o videos y elígelos en la pantalla: **Ajustes → Fondo del reloj**. Aparecen sin reiniciar. **Rotar todos** cambia de fondo cada 10 minutos.

| | Formatos | Recomendado |
|---|---|---|
| Imagen | JPG, PNG, WebP | 1600 × 960 px o menos |
| Video | MP4 (H.264), WebM | 800 × 480 px, 30 cuadros, menos de 1 minuto |

Las fotos HEIC del iPhone deben convertirse a JPG. Todo se recorta al centro para llenar la pantalla. Los videos se repiten sin sonido y solo corren con el reloj a la vista. Si un archivo está dañado o se borra, vuelve el paisaje.

## Copiar desde el PC

En Windows, arrastra los archivos sobre `agregar-fondo.cmd`. Necesita la clave SSH y el archivo `pi-host.txt` descritos en [la guía](../docs/guia.md#vincular-desde-otro-equipo). Desde cualquier sistema:

```bash
scp foto.jpg usuario@direccion-de-la-pi:home-station/fondos/
```

También sirve una memoria USB, copiando a `~/home-station/fondos` con el explorador de archivos de la Pi.

## Preparar un video

```bash
ffmpeg -i original.mov -t 60 -an -vf "scale=800:480:force_original_aspect_ratio=increase,crop=800:480,fps=30" -c:v libx264 -pix_fmt yuv420p -movflags +faststart fondo.mp4
```

Git ignora los archivos de esta carpeta. Son personales: no los subas al repositorio.
