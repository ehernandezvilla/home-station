let theme='pulso'
try{theme=localStorage.getItem('station.theme')||theme}catch{}
theme=params.get('skin')||theme
if(!Object.hasOwn(skins,theme))theme='pulso'
const names={'.theme':'Elegir diseño','.gear':'Inicio','#device':'Cambiar dispositivo','#like':'Favorito','#add':'Agregar a una playlist','#seek':'Posición','#back':'Anterior','#forward':'Siguiente','#lists':'Playlists','#queue':'Cola','#vol':'Volumen','#minus':'Bajar volumen','#plus':'Subir volumen'}
function mount(){
 document.querySelectorAll('link[data-skin]').forEach(link=>link.media=link.dataset.skin===theme?'all':'not all')
 document.body.className=theme+' live'+(source==='local'?' is-local':'')
 // El SDK de Spotify reproduce desde un iframe del body: quitarlo corta la música.
 for(const el of [...document.body.children])if(el.tagName!=='IFRAME')el.remove()
 document.body.insertAdjacentHTML('afterbegin',skins[theme].html+'<dialog></dialog>')
 document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)))
 for(const [s,label] of Object.entries(names))q(s)?.setAttribute('aria-label',label)
 skins[theme].mount?.()
 bindLive()
 dressSource()
}
function setSkin(name){
 if(name===theme)return
 theme=name
 try{localStorage.setItem('station.theme',theme)}catch{}
 mount()
}
function skinMenu(){
 if(document.querySelector('dialog[open]'))return
 const menu=document.createElement('dialog'),at=q('.theme').getBoundingClientRect()
 menu.className='skin-menu'
 menu.setAttribute('aria-label','Elegir diseño')
 menu.style.left=Math.max(8,at.left)+'px'
 menu.style.top=at.bottom+8+'px'
 menu.style.maxHeight='calc(100vh - '+(at.bottom+16)+'px)'
 for(const [name,skin] of Object.entries(skins)){
  const b=document.createElement('button'),sample=document.createElement('i'),label=document.createElement('span')
  const [back,front]=skin.swatch||['var(--base)','var(--accent)']
  sample.style.background='linear-gradient(135deg,'+back+' 50%,'+front+' 50%)'
  label.textContent=skin.label
  b.setAttribute('aria-pressed',name===theme)
  b.append(sample,label)
  b.onclick=()=>{menu.close();setSkin(name)}
  menu.append(b)
 }
 // Tocar fuera cierra sin cambiar nada.
 menu.onclick=event=>{if(event.target===menu)menu.close()}
 menu.onclose=()=>menu.remove()
 document.body.append(menu)
 menu.showModal()
}
mount()
startLive()
if(params.has('juegos'))backFromGame()
