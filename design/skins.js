// Registro de diseños. Cada design/skins/<nombre>/skin.js agrega el suyo. Guía: design/README.md
const skins={}
const q=s=>document.querySelector(s)
// Trazos de 24 × 24. «line» se dibuja con contorno, el resto con relleno.
const icons={
 back:'M4 4h3v16H4z M20 4 8 12l12 8Z',
 forward:'M17 4h3v16h-3z M4 4l12 8-12 8Z',
 play:'M6 3 21 12 6 21Z',
 pause:'M5 4h5v16H5zm9 0h5v16h-5z',
 like:'M12 21 3 12C-3 4 7 0 12 6 17 0 27 4 21 12Z',
 screen:'M3 4h18v12H3ZM8 19h8v2H8Z',
 speaker:'M5 1h14v22H5ZM8 15a4 4 0 1 0 8 0 4 4 0 1 0-8 0M10 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 lists:'M2 5h18v2H2zm0 5h11v2H2zm0 5h9v2H2zm14-5 7 5-7 5z',
 sound:'M2 9H7L13 4V20L7 15H2Z M16 7Q23 12 16 17L17 19Q27 12 17 5Z',
 muted:'M2 9H7L13 4V20L7 15H2Z M15 10l1-1 6 6-1 1zM15 15l6-6 1 1-6 6z',
 house:['M3 11.500 12 4l9 7.500M5.500 10v10h13V10M10 20v-5.500h4V20'],
 search:['M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13ZM15.500 15.500 21 21'],
 shuffle:['M3 6h2c3 0 4 2 5 3M14 15c1 2 2 3 5 3h2m-3-3 3 3-3 3M3 18h2C11 18 12 6 18 6h3m-3-3 3 3-3 3'],
 repeat:['M17 2l4 4-4 4M21 6H7a4 4 0 0 0-4 4v1M7 22l-4-4 4-4M3 18h14a4 4 0 0 0 4-4v-1'],
 queue:['M4 6h16M4 12h16M4 18h9M17 15v6M14 18h6'],
 add:['M12 4v16M4 12h16']
}
function icon(name){
 const d=icons[name],line=Array.isArray(d)
 return '<svg class="ic'+(line?' line':'')+'" aria-hidden="true" viewBox="0 0 24 24"><path d="'+(line?d[0]:d)+'"/></svg>'
}
// Escribe solo si cambió, para no reemplazar un botón mientras se toca.
function put(el,html){if(el&&el.drawn!==html){el.drawn=html;el.innerHTML=html}}
