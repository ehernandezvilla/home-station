# Sistema de diseño de Home Station

Pantalla de 800 × 480 con táctil resistivo. Un diseño cambia el reproductor y los colores de todo lo demás: Inicio, Clima, biblioteca, diálogos y reposo.

| Archivo | Contenido |
|---|---|
| `tokens.css` | Contrato oficial de tokens, con valores por defecto |
| `base.css` | Reinicio, iconos, logo y diálogos comunes |
| `skins.js` | Registro `skins`, iconos y funciones `q`, `icon` y `put` |
| `assets/` | Paisaje y logos oficiales de Spotify |
| `skins/<nombre>/` | Un diseño: `tokens.css`, `skin.css` y `skin.js` |

Diseños incluidos: **Pulso** (bloques planos), **Aurora** (oscuro y redondeado) y **WinClásico** (carpeta `clasico`, homenaje a los reproductores de escritorio de los 90, con dibujo propio).

## Tokens

| Token | Uso |
|---|---|
| `--base` `--panel` | Fondo de pantalla y fondo de controles |
| `--ink` `--muted` | Texto principal y secundario |
| `--accent` `--active` | Acción principal y el texto que va encima |
| `--hero` | Zona del reloj en Inicio |
| `--tile` `--rail` `--backdrop` | Portada ausente, carril de deslizadores y velo de diálogos |
| `--radius` `--bevel` | Redondeo y relieve de los controles |
| `--font` `--mono` | Tipografías. Usar solo fuentes del sistema |
| `--tap` `--tap-wide` | Medidas táctiles. No reducirlas |
| `--dusk-*` `--day-*` `--night-*` | Paisaje del reposo: `sky`, `low`, `sun`, `far`, `near`, `city` y `--night-window` |

Un diseño puede agregar tokens propios en su archivo. Los estilos de `panel/` usan solo los de esta tabla.

## Agregar un diseño

1. Copiar una carpeta de `skins/`, por ejemplo `aurora`, con el nombre nuevo en minúsculas y sin espacios.
2. En `tokens.css`, cambiar los valores.
3. En `skin.js`, cambiar `skins.aurora` por el nombre nuevo, y `label`.
4. En `skin.css`, reemplazar `.aurora` por la clase nueva. Toda regla debe empezar con ella, para no afectar a la biblioteca ni a Inicio.
5. En `index.html`, agregar las dos hojas de estilo con `data-skin="<nombre>"` y `media="not all"`, y el script junto a los otros diseños.
6. Reiniciar el servidor, que publica los archivos de `skins/` que encuentra al arrancar.

El botón `.theme` abre una lista con los diseños registrados, en el orden de los scripts. El nuevo aparece ahí solo. Para verlo sin cuenta de Spotify, abrir `index.html?skin=<nombre>` o `http://127.0.0.1:8787/?demo&skin=<nombre>`.

## Contrato de skin.js

```js
skins.nombre={
 label:'Nombre',
 swatch:['#000','#fff'], // opcional: fondo y acento para la muestra de la lista
 html:'…',          // estructura del reproductor
 queue:true,        // opcional: pide la cola al cambiar de canción
 ownPlay:true,      // opcional: el diseño dibuja #play por su cuenta
 mount(){},         // opcional: una vez, al mostrarse
 paint(vista){},    // opcional: con cada cambio de estado
 tick(t,duracion){}, // opcional: cada segundo, en segundos
 frame(sonando){}    // opcional: 5 veces por segundo, solo con el reproductor a la vista
}
```

`paint` recibe `title`, `artist`, `image`, `playing`, `liked`, `connected`, `output`, `lists`, `context` y `next`. Los nombres de canciones y listas se escriben con `textContent`, nunca con `innerHTML`.

El núcleo conecta los elementos por su identificador:

- **Obligatorios:** `.theme`, `.gear`, `#device`, `#title`, `#artist`, `#pos`, `#end`, `#seek`, `#back`, `#play`, `#forward`, `#like`, `output`.
- **Esperados, para no perder funciones:** `.find-music`, `#add`, `#lists`, `#queue`, `#shuffle` y `#repeat`, estos dos con un `<span>` dentro.
- **Volumen:** `#vol` con `#mute`, o `#minus` con `#plus`.
- **Opcionales:** `.art` para la portada y `.clock` para la hora.
- **Marca:** `<span class="brand">` muestra el logo de Spotify.

`data-icon="nombre"` agrega un icono de `skins.js`. Los deslizadores reciben su avance en `--value`.

## Reglas

- Botones y deslizadores de 64 × 64 px como mínimo, dentro de la pantalla y sin superponerse.
- Texto legible sobre su fondo y estados `disabled` y `aria-pressed` visibles.
- Animar con `frame()`, no con animaciones CSS continuas: en una Raspberry Pi 4 el espectro en CSS ocupaba un núcleo completo y hacía lento el táctil.
- [Normas de marca de Spotify](https://developer.spotify.com/documentation/design): mostrar su logo sin modificar, de 70 px de ancho o más; no recortar, deformar ni tapar las portadas; esquinas de portada de 4 a 8 px, y permitir leer los títulos completos.
- No usar `iframe` ni vaciar el `body`: el reproductor de Spotify vive en un `iframe` que se conserva al cambiar de diseño.
- No sincronizar animaciones con el audio. El espectro y la onda son decorativos.

## Comprobar

`bash install.sh --check` revisa la sintaxis. Después, recorrer con `?demo` el reproductor, Inicio, Clima, la biblioteca y el teclado, con un título corto y uno largo.
