// Mi música: la segunda fuente del reproductor. Usa los mismos diseños que Spotify.
const localActions=new Set(['player','play','pause','next','previous','seek','volume','shuffle','repeat','queue','enqueue','pick','jump','drop'])
const kept={}
let localCatalog=[]
async function music(action,params={},method='GET'){
 if(!live)return demoMusic(action,params,method)
 const r=await fetch('/music/'+action+'?'+new URLSearchParams(params),{method,signal:AbortSignal.timeout(20000)})
 if(!r.ok)throw Object.assign(Error(r.status===503?'El reproductor de Mi música no está disponible':r.status===404?'Ese archivo ya no está':'Mi música no pudo completar la acción'),{status:r.status})
 return r.json()
}
async function localApi(action,value,method){
 const data=await music(action,{v:value},method)
 if(action==='player')data.device.name=stationName.replace('Esta ','')
 return data
}
// Cambia lo que muestran el reproductor, Inicio y el reloj. La otra fuente sigue como estaba.
function setSource(name){
 if(name===source)return
 kept[source]={state,updated,currentUri,itemUri,upNext}
 source=name
 chosen=true
 ;({state,updated,currentUri,itemUri,upNext}=kept[name]||{state:{},updated:0,upNext:[]})
 hopes.clear()
 queued.forEach(job=>job.done?.())
 queued=[]
 try{localStorage.setItem('station.source',name)}catch{}
 connection('')
 dressSource()
 display()
 sync()
 if(name==='local')loadLocalCatalog()
 else if(!catalog.length)playlists()
}
function dressSource(){
 document.body.classList.toggle('is-local',source==='local')
 document.querySelectorAll('.brand').forEach(b=>b.setAttribute('aria-label',source==='local'?'Mi música':'Spotify'))
}
// Al volver a Inicio se muestra la fuente que está sonando.
function showSounding(){
 const other=source==='local'?'spotify':'local'
 if(!playing&&kept[other]?.state.is_playing)setSource(other)
}
// Las dos salen por la misma Pi: al empezar una se detiene la otra.
function hush(){
 if(source==='local'){
  stationPlayer?.pause?.()
  if(stationDevice&&kept.spotify?.state.device?.id===stationDevice)kept.spotify.state={...kept.spotify.state,is_playing:false}
 }else if(kept.local?.state.is_playing){
  kept.local.state={...kept.local.state,is_playing:false}
  music('pause',{},'POST').catch(()=>{})
 }
}
async function loadLocalCatalog(){
 try{
  const lists=(await music('browse',{kind:'lists'})).items.map(g=>({...g,kind:'list'}))
  const albums=lists.length<3?(await music('browse',{kind:'albums'})).items.filter(g=>g.name!=='Canciones sueltas').map(g=>({...g,kind:'album'})):[]
  localCatalog=[...lists,...albums].slice(0,3).map(g=>({...g,uri:'local:'+g.kind+':'+g.key}))
  display()
 }catch{}
}
const coverOf=file=>'/music/cover?v='+encodeURIComponent(file)
function localLibrary(first,searchMode,view){
 const box=document.createElement('div'),parents=[...document.body.children]
 box.className='library local'
 box.setAttribute('role','dialog')
 box.setAttribute('aria-label','Mi música')
 parents.forEach(el=>el.inert=true)
 document.body.append(box)
 const [top,grid,foot]=['lib-top','lib-grid','lib-foot'].map(name=>{const el=document.createElement('div');el.className=name;box.append(el);return el})
 let version=0,term='',tab='artists'
 const close=()=>{version++;box.remove();parents.forEach(el=>el.inert=false)}
 function node(tag,parent,text,cls){
  const el=document.createElement(tag)
  if(cls)el.className=cls
  if(text!=null)el.textContent=text
  parent.append(el)
  return el
 }
 function button(parent,text,fn,cls){const b=node('button',parent,text,cls);b.onclick=fn;return b}
 function reset(songs){
  box.querySelector('.keypad')?.remove()
  for(const el of [top,grid,foot])el.replaceChildren()
  grid.classList.toggle('songs',!!songs)
  return ++version
 }
 function row(parent,title,sub,file,num,fn,arrow){
  const b=button(parent,'',fn,'lib-row'),tile=node('span',b,String(num).padStart(2,'0'),'lib-tile')
  if(file){
   const img=node('img',tile)
   img.alt='';img.onerror=()=>img.remove();img.src=live?coverOf(file):''
  }
  const info=node('span',b,null,'lib-info')
  node('span',info,title);node('span',info,sub)
  node('span',b,arrow,'lib-arrow')
  return b
 }
 function pages(total,size,at,go,unit){
  const count=Math.max(1,Math.ceil(total/size)),page=at/size
  button(foot,'‹  Anterior',()=>go(at-size)).disabled=!page
  node('span',foot,(page+1)+' / '+count+(unit?' · '+total+' '+unit:''))
  button(foot,'Siguiente  ›',()=>go(at+size)).disabled=page+1>=count
 }
 // Normalmente MPD detecta los archivos nuevos; esto sirve para discos USB o de red.
 function rescan(){
  const b=button(foot,'↻',async()=>{
   b.disabled=true
   try{await music('update',{},'POST');await pause(1500)}catch(e){notice(e.message)}
   if(b.isConnected)home()
  })
  b.setAttribute('aria-label','Buscar archivos nuevos')
  foot.lastChild.previousSibling.before(b)
 }
 function failed(token,e,retry){
  if(token!==version)return
  grid.textContent=e.status===503?'Mi música todavía no está instalada en este equipo. En la Pi, ejecuta: bash musica.sh':e.message
  button(foot,'Reintentar',retry)
 }
 function tabs(){
  for(const [key,label] of [['artists','Artistas'],['albums','Álbumes'],['lists','Playlists'],['songs','Canciones']]){
   button(top,label,()=>{tab=key;home()},'lib-tab').setAttribute('aria-pressed',key===tab)
  }
  button(top,'Buscar',()=>search())
  button(top,'Cerrar',close,'lib-main')
 }
 const start=order=>{close();command('pick',JSON.stringify(order))}
 const home=(at=0)=>tab==='songs'?songs({kind:'songs'},at):list({kind:tab},at)
 async function list(what,at=0,back){
  const token=reset(),again=n=>list(what,n,back)
  if(back){
   button(top,'‹  Volver',back)
   node('span',top,what.title,'lib-title')
   button(top,'▶  Reproducir',()=>start({kind:'artist',key:what.key}),'lib-main')
   button(top,'Cerrar',close)
  }else tabs()
  grid.textContent='Cargando…'
  try{
   const data=await music('browse',{kind:what.kind,key:what.key||'',at})
   if(token!==version)return
   grid.replaceChildren()
   for(const [i,g] of data.items.entries()){
    const open=what.kind==='artists'?()=>list({kind:'albums',key:g.key,title:g.name},0,()=>again(at)):()=>songs({kind:what.kind==='lists'?'list':'album',key:g.key,title:g.name},0,()=>again(at))
    const count=g.count+(g.count===1?' canción':' canciones')
    row(grid,g.name,what.kind==='albums'&&!back?g.artist+' · '+count:count,g.file,at+i+1,open,'›')
   }
   if(!data.items.length)grid.textContent=!data.songs?'Copia tu música en la carpeta Music de la Pi, como Artista / Álbum / canción.':what.kind==='lists'?'Crea una carpeta dentro de Music / Playlists y copia ahí las canciones.':'Sin resultados'
   pages(data.total,6,at,again,{artists:'artistas',albums:'álbumes',lists:'playlists'}[what.kind])
   if(!back)rescan()
  }catch(e){failed(token,e,()=>again(at))}
 }
 function line(t,num,sub,play,arrow,extra){
  const el=node('div',grid,null,'lib-line'),b=row(el,t.name,sub,t.uri.slice(6),num,play,arrow)
  if(itemUri===t.uri)b.classList.add('current')
  const more=button(el,extra[0],extra[2],'lib-more')
  more.setAttribute('aria-label',extra[1])
 }
 const enqueue=t=>async e=>{
  const b=e.currentTarget
  b.disabled=true
  try{
   await music('enqueue',{v:t.uri},'POST')
   notice('En la cola: '+t.name)
   b.textContent='✓'
   setTimeout(loadQueue,300)
  }catch(e){notice(e.message);b.disabled=false}
 }
 async function songs(what,at=0,back){
  const token=reset(true),again=n=>songs(what,n,back)
  if(back){
   button(top,'‹  Volver',back)
   node('span',top,what.title,'lib-title')
   button(top,'▶  Reproducir',()=>start({kind:what.kind,key:what.key}),'lib-main')
   button(top,'Cerrar',close)
  }else tabs()
  grid.textContent='Cargando…'
  try{
   const data=await music('browse',{kind:what.kind,key:what.key||'',at})
   if(token!==version)return
   grid.replaceChildren()
   for(const [i,t] of data.items.entries())line(t,at+i+1,[t.artists[0].name,fmt(Math.round(t.duration_ms/1000))].join(' · '),()=>start({kind:what.kind,key:what.key,index:at+i}),'▶',['+','Agregar a la cola: '+t.name,enqueue(t)])
   if(!data.items.length)grid.textContent=data.songs?'Sin resultados':'Copia tu música en la carpeta Music de la Pi, como Artista / Álbum / canción.'
   pages(data.total,4,at,again,'canciones')
   if(!back)rescan()
  }catch(e){failed(token,e,()=>again(at))}
 }
 function search(){
  reset()
  const input=node('input',top)
  Object.assign(input,{type:'search',placeholder:'Buscar en Mi música',maxLength:80,value:term})
  input.setAttribute('aria-label','Buscar en Mi música')
  const submit=()=>{
   term=input.value.trim()
   if(term)songs({kind:'search',key:term,title:'«'+term+'»'},0,search)
  }
  input.onkeydown=e=>{if(e.key==='Enter')submit()}
  button(top,'Buscar',submit,'lib-main')
  button(top,'Cerrar',close)
  grid.textContent='Busca por canción, artista, álbum o playlist.'
  touchInput(input,submit,true)
  input.focus()
 }
 async function queue(at=0){
  const token=reset(true)
  node('span',top,'En cola','lib-title')
  button(top,'Mi música',()=>home())
  button(top,'Cerrar',close,'lib-main')
  grid.textContent='Cargando la cola…'
  try{
   const data=await music('queue')
   if(token!==version)return
   const all=[data.currently_playing,...data.queue].filter(Boolean)
   at=Math.min(at,Math.max(0,Math.ceil(all.length/4)-1)*4)
   grid.replaceChildren()
   for(const [i,t] of all.slice(at,at+4).entries()){
    const now=at+i===0&&!!data.currently_playing
    line(t,at+i+1,(now?'Sonando · ':'')+t.artists[0].name,()=>{close();command('jump',t.id)},'▶',['×','Quitar de la cola: '+t.name,async()=>{
     try{await music('drop',{v:t.id},'POST')}catch(e){notice(e.message)}
     queue(at);later(100)
    }])
   }
   if(!all.length)grid.textContent='La cola está vacía. Elige algo en Mi música.'
   pages(all.length,4,at,queue,data.random?'· orden aleatorio':'')
   if(data.random)foot.children[1].textContent='Aleatorio: solo se conoce la siguiente'
  }catch(e){failed(token,e,()=>queue(at))}
 }
 box.onkeydown=e=>{if(e.key==='Escape')close()}
 box.tabIndex=-1;box.focus()
 if(view?.queue)queue()
 else if(searchMode)search()
 else if(first?.key!=null)songs({kind:first.kind,key:first.key,title:first.name},0,()=>home())
 else home()
}
