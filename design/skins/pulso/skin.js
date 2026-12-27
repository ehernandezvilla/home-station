skins.pulso={
 label:'Pulso',
 swatch:['#223afa','#e0ff36'],
 ownPlay:true,
 html:`
<main>
<header><button class="theme"><b>◢ PULSO</b> ▾</button><button class="find-music">Buscar</button><button class="gear" data-icon="house"></button><button id="device"></button><button id="like"></button></header>
<section><small><span class="brand" role="img" aria-label="Spotify"></span><span id="status"></span></small><h1 id="title"></h1><strong id="artist"></strong><button id="add" data-icon="add"></button></section>
<div id="timeline"><div></div><time id="pos"></time><input id="seek" type="range"><time id="end"></time></div>
<footer><button id="shuffle" data-icon="shuffle"><span></span></button><button id="repeat" data-icon="repeat"><span></span></button><button id="back" data-icon="back"></button><button id="play"></button><button id="forward" data-icon="forward"></button></footer>
</main>
<aside><h2><button id="lists">PLAYLISTS</button><button id="queue">COLA</button></h2><nav></nav><div><button id="minus">−</button><output></output><button id="plus">+</button></div></aside>`,
 mount(){
  for(let i=0;i<71;i++){
   const bar=document.createElement('i')
   bar.style.height=12+Math.abs(Math.sin(i*.26)*Math.cos(i*1.8))*76+'px'
   q('#timeline div').append(bar)
  }
 },
 paint({title,playing,liked,connected,output,lists,context}){
  q('#title').style.fontSize=title.length>13?'36px':title.length>8?'54px':'78px'
  q('#status').textContent=!connected?'CONECTANDO':!output?'CUENTA VINCULADA':playing?'EN CURSO':'EN PAUSA'
  put(q('#like'),liked?'★':'☆')
  put(q('#play'),icon(playing?'pause':'play')+(playing?'PAUSAR':'REPRODUCIR'))
  q('nav').replaceChildren(...lists.slice(0,3).map((entry,i)=>{
   const b=document.createElement('button'),n=document.createElement('span')
   n.textContent='0'+(i+1)
   b.append(n,entry.name)
   b.setAttribute('aria-pressed',entry.uri===context)
   b.onclick=()=>library(entry)
   return b
  }))
 },
 tick(t,duration){document.querySelectorAll('#timeline i').forEach((b,i)=>b.classList.toggle('on',i<71*t/duration))}
}
