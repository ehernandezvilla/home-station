let theme='pulso'
try{theme=localStorage.getItem('station.theme')||theme}catch{}
theme=params.get('skin')||theme
if(!Object.hasOwn(skins,theme))theme='pulso'
const names={'.theme':'Cambiar diseño','.gear':'Inicio','#device':'Cambiar dispositivo','#like':'Favorito','#add':'Agregar a una playlist','#seek':'Posición','#back':'Anterior','#forward':'Siguiente','#lists':'Playlists','#queue':'Cola','#vol':'Volumen','#minus':'Bajar volumen','#plus':'Subir volumen'}
function mount(){
 document.querySelectorAll('link[data-skin]').forEach(link=>link.media=link.dataset.skin===theme?'all':'not all')
 document.body.className=theme+' live'
 document.body.innerHTML=skins[theme].html+'<dialog></dialog>'
 document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)))
 for(const [s,label] of Object.entries(names))q(s)?.setAttribute('aria-label',label)
 skins[theme].mount?.()
 bindLive()
}
function nextSkin(){
 const all=Object.keys(skins)
 theme=all[(all.indexOf(theme)+1)%all.length]
 try{localStorage.setItem('station.theme',theme)}catch{}
 mount()
}
mount()
startLive()
