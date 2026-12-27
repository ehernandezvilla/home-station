// Homenaje a los reproductores de escritorio de los 90. Dibujo propio, sin recursos de terceros.
{
 const levels=[]
 let step=false
 // Segmentos encendidos por dígito: arriba, arriba izq., arriba der., centro, abajo izq., abajo der., abajo.
 const lit={0:'1110111',1:'0010010',2:'1011101',3:'1011011',4:'0111010',5:'1101011',6:'1101111',7:'1010010',8:'1111111',9:'1111011','-':'0001000'}
 const bars=['M4 2h16l-3 4H7z','M2 4l4 4v11l-4 2z','M22 4l-4 4v11l4 2z','M5 22l2-2h10l2 2-2 2H7z','M2 23l4 2v11l-4 4z','M22 23l-4 2v11l4 4z','M4 42h16l-3-4H7z']
 const digits=text=>'<svg viewBox="0 0 '+text.length*28+' 44" aria-hidden="true">'+[...text].map((c,i)=>'<g transform="translate('+i*28+')">'+(c===':'?'<path class="on" d="M9 12h6v6H9zM9 27h6v6H9z"/>':bars.map((d,n)=>'<path'+(lit[c]?.[n]==='1'?' class="on"':'')+' d="'+d+'"/>').join(''))+'</g>').join('')+'</svg>'
 skins.clasico={
  label:'WinClásico',
  swatch:['#50506c','#00e436'],
  queue:true,
  html:`
<header><button class="theme">WinClásico ▾</button><span class="grip"></span><button class="find-music" data-icon="search">Buscar</button><button class="gear" data-icon="house"></button><button id="device"></button></header>
<main>
<section class="lcd"><div class="counter"><span id="pos" hidden></span><div class="digits"></div><div class="spectrum" aria-hidden="true"></div></div><div class="info"><div class="tag"><span class="brand" role="img" aria-label="Spotify"></span><span id="status"></span></div><h1 id="title"></h1><p id="artist"></p><span id="end"></span></div></section>
<input id="seek" type="range">
<nav><button id="back" data-icon="back"></button><button id="play"></button><button id="forward" data-icon="forward"></button><button id="shuffle" data-icon="shuffle"><span></span></button><button id="repeat" data-icon="repeat"><span></span></button></nav>
<footer><button id="mute"></button><input id="vol" type="range"><output></output><button id="like" data-icon="like"></button><button id="add" data-icon="add"></button></footer>
</main>
<aside><h2><span class="grip"></span>En cola<span class="grip"></span></h2><button class="upnext" aria-label="Abrir la cola"></button><div><button id="lists">Playlists</button><button id="queue">Cola</button></div></aside>`,
  mount(){
   // Decorativo: no analiza el audio.
   q('.spectrum').innerHTML='<i></i>'.repeat(14)
  },
  paint({title,artist,playing,connected,output,next}){
   q('#status').textContent=!connected?'Conectando':!output?'Vinculado':playing?'▶ Suena':'Ⅱ Pausa'
   q('main').classList.toggle('playing',playing)
   const h=q('#title')
   if(h.shown!==title){
    h.shown=title
    h.classList.remove('roll')
    // El título largo se desliza, para que siempre se pueda leer completo.
    if(h.scrollWidth>h.clientWidth){
     h.textContent=title+'   ✶   '
     h.classList.add('roll')
    }
   }
   const rows=[title&&artist?artist+' - '+title:title,...next.map(t=>[t.artists?.[0]?.name||t.show?.name,t.name].filter(Boolean).join(' - '))]
   q('.upnext').replaceChildren(...rows.slice(0,9).map((text,i)=>{
    const line=document.createElement('span')
    line.textContent=(i+1)+'. '+text
    return line
   }))
  },
  // Cinco cuadros por segundo, como el original: con CSS ocupaba un núcleo de la Pi.
  frame(playing){
   document.querySelectorAll('.spectrum i').forEach((bar,i)=>{
    levels[i]=playing?Math.max(1,Math.min(10,(levels[i]||4)+Math.round(Math.random()*6-2.7-(levels[i]||4)/12))):1
    bar.style.clipPath='inset('+(100-levels[i]*10)+'% 0 0)'
   })
   const h=q('#title')
   if(h.classList.contains('roll')&&(step=!step))h.textContent=h.textContent.slice(1)+h.textContent[0]
  },
  tick(t){put(q('.digits'),digits(q('#pos').textContent.padStart(5,'0')))}
 }
}
