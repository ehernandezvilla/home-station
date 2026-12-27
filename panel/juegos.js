// Juegos: elige uno y RetroArch lo abre encima del panel.
async function gamesApi(action='',value='',method='GET'){
 if(!live)return demoGames(action,value)
 const r=await fetch('/games'+(action?'/'+action:'')+'?v='+encodeURIComponent(value),{method,signal:AbortSignal.timeout(25000)})
 if(!r.ok)throw Error(r.status===503?'Los juegos todavía no están instalados en este equipo':r.status===404?'Ese juego ya no está':r.status===409?'Ya hay un juego abierto':'No se pudo abrir el juego')
 return r.json()
}
function gamesMenu(){
 // El juego usa la misma salida de audio: se cierra lo que suene en la Pi.
 const quiet=Promise.allSettled([releaseStation(),music('pause',{},'POST')])
 const box=document.createElement('div'),parents=[...document.body.children]
 box.className='library local games'
 box.setAttribute('role','dialog')
 box.setAttribute('aria-label','Juegos')
 parents.forEach(el=>el.inert=true)
 document.body.append(box)
 const [top,grid,foot]=['lib-top','lib-grid','lib-foot'].map(name=>{const el=document.createElement('div');el.className=name;box.append(el);return el})
 let version=0,page=0
 const close=()=>{version++;box.remove();parents.forEach(el=>el.inert=false)}
 function node(tag,parent,text,cls){
  const el=document.createElement(tag)
  if(cls)el.className=cls
  if(text!=null)el.textContent=text
  parent.append(el)
  return el
 }
 function button(parent,text,fn,cls){const b=node('button',parent,text,cls);b.onclick=fn;return b}
 function row(title,sub,tile,cover,fn){
  const b=button(grid,'',fn,'lib-row'),box=node('span',b,tile,'lib-tile')
  if(cover){const img=node('img',box);img.alt='';img.onerror=()=>img.remove();img.src=cover}
  const info=node('span',b,null,'lib-info')
  node('span',info,title);node('span',info,sub)
  node('span',b,'›','lib-arrow')
 }
 function reset(title,previous){
  for(const el of [top,grid,foot])el.replaceChildren()
  if(previous)button(top,'‹  Volver',previous)
  node('span',top,title,'lib-title')
  return ++version
 }
 async function home(){
  const token=reset('Juegos')
  button(top,'Mandos',()=>pads('list'))
  button(top,'Cerrar',close,'lib-main')
  grid.textContent='Cargando…'
  try{
   const data=await gamesApi()
   if(token!==version)return
   if(data.playing)return playing(data.playing)
   const count=Math.max(1,Math.ceil(data.games.length/6))
   page=Math.min(page,count-1)
   grid.replaceChildren()
   for(const [i,g] of data.games.slice(page*6,page*6+6).entries())row(g.name,'Super Nintendo',String(page*6+i+1).padStart(2,'0'),g.cover&&live?'/games/cover?v='+encodeURIComponent(g.file):'',()=>data.pads.length?start(g):needPad(g))
   if(!data.ready)grid.textContent='Los juegos todavía no están instalados en este equipo. En la Pi, ejecuta: bash juegos.sh'
   else if(!data.games.length)grid.textContent='Copia tus juegos .sfc, .smc o .zip en la carpeta Juegos de la Pi.'
   const turn=n=>{page+=n;home()}
   button(foot,'‹  Anterior',()=>turn(-1)).disabled=!page
   node('span',foot,data.pads.length?'Mando: '+data.pads[0]:'Sin mando conectado','g-pad')
   button(foot,'Siguiente  ›',()=>turn(1)).disabled=page+1>=count
  }catch(e){
   if(token!==version)return
   grid.textContent=e.message
   button(foot,'Reintentar',home)
  }
 }
 function needPad(g){
  reset(g.name,home)
  button(top,'Cerrar',close)
  grid.textContent='Para jugar necesitas un mando. Conéctalo por Bluetooth o USB.'
  button(foot,'Buscar mando',()=>pads('scan'),'lib-main')
  button(foot,'Abrir igual',()=>start(g))
 }
 async function start(g){
  const token=reset(g.name)
  grid.textContent='Abriendo…'
  try{
   await quiet
   await gamesApi('start',g.file,'POST')
   if(token===version)playing(g.file)
  }catch(e){if(token===version){notice(e.message);home()}}
 }
 // Queda detrás del juego y vuelve a la lista cuando se cierra.
 async function playing(file){
  if(live)return location.replace(source==='local'?'/jugando?local':'/jugando')
  const token=reset('Jugando')
  grid.textContent='Para salir: Select + Start en el mando (Vista + Menú en Xbox), o mantén el dedo 2 segundos en la pantalla. La partida se guarda sola.'
  button(foot,'Salir del juego',async e=>{e.currentTarget.disabled=true;await gamesApi('stop','','POST').catch(e=>notice(e.message))},'lib-main')
  while(token===version){
   await pause(1500)
   const data=await gamesApi().catch(()=>null)
   if(token!==version||!data||data.playing===file)continue
   return home()
  }
 }
 async function pads(action,id=''){
  const token=reset('Mandos',home)
  button(top,'Cerrar',close)
  grid.textContent=action==='scan'?'Buscando durante 8 segundos. Deja el mando en modo emparejamiento…':'Consultando Bluetooth…'
  try{
   const r=live?await fetch('/bluetooth/'+action+'?kind=pad&id='+encodeURIComponent(id),{method:'POST'}):null
   if(r&&!r.ok)throw Error()
   const {devices=[],message}=r?await r.json():{devices:[{id:'x',name:'Mando de ejemplo',paired:true,connected:true}]}
   if(token!==version)return
   grid.replaceChildren()
   for(const [i,d] of devices.slice(0,6).entries())row(d.name,d.connected?'Conectado · Toca para desconectar':d.paired?'Toca para conectar':'Toca para vincular',String(i+1).padStart(2,'0'),'',()=>pads(d.connected?'disconnect':'connect',d.id))
   if(!devices.length)grid.textContent=message||'Pon el mando en modo emparejamiento y toca Buscar mando. Un mando USB funciona con solo enchufarlo.'
   else if(message)notice(message)
  }catch{if(token===version)grid.textContent='Bluetooth disponible en la Raspberry.'}
  if(token===version)button(foot,'Buscar mando',()=>pads('scan'),'lib-main')
 }
 box.onkeydown=e=>{if(e.key==='Escape')close()}
 box.tabIndex=-1;box.focus()
 home()
}
// Al cerrar un juego, la página mínima vuelve aquí.
function backFromGame(){
 history.replaceState(null,'','/')
 showHome();gamesMenu()
 gamesApi().then(data=>{if(data.problem)notice(data.problem)}).catch(()=>{})
}
