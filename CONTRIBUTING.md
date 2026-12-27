# Colaborar

Gracias por el interés. Se aceptan issues y pull requests en español o inglés.

## Empezar

1. Instala Node.js 22.12 o posterior. No hay dependencias que descargar.
2. Ejecuta `npm start` y abre http://127.0.0.1:8787/?demo. La demo no necesita Raspberry Pi ni cuenta de Spotify.
3. Usa una ventana de 800 × 480 px, el tamaño de la pantalla.

## Qué puedes aportar

- **Un diseño:** sigue la [guía del sistema de diseño](design/README.md). Usa dibujos propios o con licencia compatible.
- **Una sección para Inicio:** los accesos están en `showHome`, en `panel/home.js`. Clima es el ejemplo más simple.
- **Otra pantalla o placa:** cuenta en el issue el modelo, la resolución y el controlador táctil.
- **Traducciones, documentación y errores.**

Para cambios grandes, abre antes un issue.

## Antes de enviar

- `bash install.sh --check` y `node test-pairing.mjs` sin errores.
- Prueba los tres diseños en la demo. Los botones miden 64 × 64 px como mínimo.
- Indica si lo probaste en la demo, con una cuenta real o en una Raspberry Pi.
- Sin dependencias nuevas, salvo que se acuerden en un issue.
- Agrega capturas si cambia la interfaz, sin datos de tu cuenta.
- No incluyas `.env`, `.env.session`, `pi-host.txt`, fondos personales ni portadas de discos.

Al enviar un aporte aceptas publicarlo bajo la [licencia MIT](LICENSE).
