let followed=null
async function loadFollowed(){
 const all=[]
 let after=''
 for(let i=0;i<100;i++){
  const {artists}=await api('following',after)
  all.push(...artists.items.filter(a=>a?.uri))
  after=artists.cursors?.after
  if(!artists.next||!after)break
 }
 followed=all.sort((a,b)=>a.name.localeCompare(b.name,'es'))
}
let myId
const added=new Set()
async function myPlaylists(){
 myId??=(await api('me')).id
 if(!catalog.length)await playlists()
 return catalog.filter(p=>p.owner?.id===myId||p.collaborative)
}
let loadingCatalog, catalogError='', catalogTotal=0
function playlists(){
 if(loadingCatalog)return loadingCatalog
 loadingCatalog=loadCatalog().finally(()=>{loadingCatalog=null})
 return loadingCatalog
}
async function loadCatalog(){
 catalogError=''
 const all=[]
 let offset=0
 try{
 do{
  const page=await api('playlists',offset)
  catalogTotal=page.total??offset+page.items.length
  all.push(...page.items.filter(item=>item?.uri))
  offset+=page.items.length
  if(!page.next||!page.items.length)break
 }while(offset<100000)
 }catch(e){catalogError=e.message}
 if(all.length||!catalogError)catalog=all
 display()
}
function library(first,searchMode=false,view){
 if(source==='local')return localLibrary(first,searchMode,view)
 const box=document.createElement('div')
 box.className='library'
 box.setAttribute('role','dialog')
 box.setAttribute('aria-label','Playlists')
 const parents=[...document.body.children]
 parents.forEach(el=>el.inert=true)
 document.body.append(box)
 let page=0,query='',selected=first,trackPage=0,version=0,tab='lists'
 let back=()=>home()
 const cache=new Map()
 function close(){
  version++
  box.remove()
  parents.forEach(el=>el.inert=false)
 }
 function play(entry,index){
  close()
  if(index==null)command('playlist',entry.uri)
  else command(entry.uri.startsWith('spotify:album:')?'albumtrack':'position',entry.uri.split(':').pop()+':'+index)
 }
 function node(tag,parent,text,cls){
  const el=document.createElement(tag)
  if(cls)el.className=cls
  if(text!=null)el.textContent=text
  parent.append(el)
  return el
 }
 function button(parent,text,fn,cls){
  const b=node('button',parent,text,cls)
  b.onclick=fn
  return b
 }
 const top=node('div',box,null,'lib-top')
 const grid=node('div',box,null,'lib-grid')
 const foot=node('div',box,null,'lib-foot')
 function pages(total,size,index,go){
  foot.replaceChildren()
  const count=Math.max(1,Math.ceil(total/size))
  button(foot,'‹  Anterior',()=>go(index-1)).disabled=index===0
  node('span',foot,(index+1)+' / '+count)
  button(foot,'Siguiente  ›',()=>go(index+1)).disabled=index+1>=count
 }
 function row(title,subtitle,cover,num,fn,arrow=selected?'▶':'›',parent=grid){
  const b=button(parent,'',fn,'lib-row')
  const tile=node('span',b,typeof num==='number'?String(num).padStart(2,'0'):num,'lib-tile')
  if(cover?.startsWith('https://')){
   const img=node('img',tile)
   img.alt=''
   img.referrerPolicy='no-referrer'
   img.onerror=()=>img.remove()
   img.src=cover
  }
  const info=node('span',b,null,'lib-info')
  node('span',info,title)
  node('span',info,subtitle)
  node('span',b,arrow,'lib-arrow')
  return b
 }
 function reset(songs){
  box.querySelector('.keypad')?.remove()
  top.replaceChildren();grid.replaceChildren();foot.replaceChildren()
  grid.classList.toggle('songs',!!songs)
  return ++version
 }
 function header(title,previous){
  if(previous)button(top,'‹  Volver',previous)
  const el=node('span',top,title,'lib-title')
  return el
 }
 // Fila de canción o episodio con su botón de opciones.
 function song(t,num,{sub,cover,play,back,arrow='▶',disabled=false}){
  const line=node('div',grid,null,'lib-line')
  const off=disabled||!t?.uri||t.is_local||t.is_playable===false
  const b=row(t?.name||'Tema no disponible',off?'No disponible':sub??(t.artists?.map(a=>a.name).join(', ')||t.show?.name||''),(cover||t?.album?.images||t?.images)?.at(-1)?.url,num,play,arrow,line)
  b.disabled=off
  if(t?.uri&&itemUri===t.uri)b.classList.add('current')
  const more=button(line,'⋯',()=>songMenu(t,back),'lib-more')
  more.setAttribute('aria-label','Opciones de '+(t?.name||'la canción'))
  more.disabled=off
  return b
 }
 function songMenu(t,previous){
  reset()
  header(t.name,previous)
  button(top,'Cerrar',close)
  const episode=t.uri.startsWith('spotify:episode:')
  row('Reproducir ahora','Reemplaza lo que suena',null,'▶',()=>{close();command(episode?'episode':'track',t.uri)},'›')
  row('Agregar a la cola',state.device?'Suena después de la actual':'Reproduce algo primero',null,'≡',async e=>{
   const b=e.currentTarget
   b.disabled=true
   try{
    await api('enqueue',t.uri,'POST')
    notice('En la cola: '+t.name)
    setTimeout(loadQueue,900)
    previous()
   }catch(e){
    // No se repite sola: podría quedar dos veces.
    notice(e.status===404?'Reproduce algo primero para usar la cola':e.status>=500||!e.status?'No se pudo confirmar. Revisa la cola antes de repetir.':e.message)
    b.disabled=false
   }
  },'›').disabled=!state.device
  row('Agregar a una playlist','Solo a las tuyas o colaborativas',null,'+',()=>addView(t,()=>songMenu(t,previous),previous),'›')
 }
 async function addView(t,previous,done=previous,index=0){
  const token=reset()
  header('Agregar a…',previous)
  button(top,'Cerrar',close)
  if(!granted('playlist-modify-private')||!granted('playlist-modify-public'))return authorize('Falta autorizar a Spotify para agregar canciones a tus playlists.')
  grid.textContent='Cargando tus playlists…'
  try{
   const mine=await myPlaylists()
   if(token!==version)return
   grid.replaceChildren()
   for(const [i,p] of mine.slice(index*6,index*6+6).entries()){
    const key=p.uri.split(':').pop()+':'+t.uri.slice(8)
    const total=p.items?.total??p.tracks?.total
    row(p.name,added.has(key)?'✓ Agregada':total!=null?total+' temas':'',p.images?.[0]?.url,index*6+i+1,async e=>{
     const b=e.currentTarget
     b.disabled=true
     try{
      await api('addto',key,'POST')
      added.add(key)
      if(p.items?.total!=null)p.items.total++
      for(const k of cache.keys())if(k.startsWith('items:'+key.split(':')[0]))cache.delete(k)
      notice('Agregada a '+p.name)
      done()
     }catch(e){
      if(e.status===403)return token===version&&authorize('Spotify no permitió agregarla. Puede faltar autorizar los permisos nuevos.')
      notice(e.status>=500||!e.status?'No se pudo confirmar. Revisa '+p.name+' antes de repetir.':e.message)
      b.disabled=false
     }
    },'+').disabled=added.has(key)
   }
   if(!mine.length)grid.textContent='No tienes playlists propias. Crea una desde el celular.'
   pages(mine.length,6,index,n=>addView(t,previous,done,n))
  }catch(e){failed(token,e,()=>addView(t,previous,done,index))}
 }
 function authorize(text){
  grid.textContent=text+(playing&&state.device?.id===stationDevice?' La música se detendrá mientras autorizas.':'')
  foot.replaceChildren()
  button(foot,'Autorizar',()=>location.assign('/spotify?permisos=1'),'lib-main')
 }
 function failed(token,e,retry,scope){
  if(token!==version)return
  if(scope&&e.status===403)return authorize('Falta autorizar a Spotify para ver esta sección.')
  grid.textContent=e.message
  foot.replaceChildren()
  button(foot,'Reintentar',retry)
 }
 async function queueView(index=0){
  const token=reset(true)
  header('En cola')
  button(top,'↻',()=>queueView()).setAttribute('aria-label','Actualizar')
  button(top,'Cerrar',close,'lib-main')
  grid.textContent='Cargando la cola…'
  try{
   const data=await api('queue')
   if(token!==version)return
   const all=[data.currently_playing,...data.queue||[]].filter(Boolean)
   const paint=n=>{
    grid.replaceChildren()
    for(const [i,t] of all.slice(n*4,n*4+4).entries()){
     const now=n*4+i===0&&!!data.currently_playing,by=t.artists?.map(a=>a.name).join(', ')||t.show?.name
     const open=()=>songMenu(t,()=>queueView(n))
     song(t,n*4+i+1,{sub:(now?'Sonando · ':'')+by,play:open,back:()=>queueView(n),arrow:'›'})
    }
    if(!all.length)grid.textContent='La cola está vacía. Reproduce algo y agrega canciones con ⋯.'
    pages(all.length,4,n,paint)
   }
   paint(Math.min(index,Math.max(0,Math.ceil(all.length/4)-1)))
  }catch(e){failed(token,e,()=>queueView(index))}
 }
 const sections=[
  ['Álbumes','Los que guardaste',()=>savedView('savedalbums','Álbumes','album')],
  ['Podcasts','Los que sigues',()=>savedView('shows','Podcasts','show')],
  ['Escuchado hace poco','Tus últimas 50 canciones',()=>historyView('recent','Escuchado hace poco','user-read-recently-played')],
  ['Canciones favoritas','Las que más escuchas',()=>historyView('tracks','Canciones favoritas','user-top-read')],
  ['Artistas favoritos','Los que más escuchas',()=>historyView('artists','Artistas favoritos','user-top-read')]
 ]
 function moreView(){for(const [i,[title,sub,open]] of sections.entries())row(title,sub,null,i+1,open,'›')}
 async function savedView(action,title,field,index=0){
  const token=reset(),key=action+':'+index
  header(title,()=>home())
  button(top,'Cerrar',close)
  grid.textContent='Cargando…'
  try{
   const data=cache.get(key)||await api(action,String(index*6))
   if(token!==version)return
   cache.set(key,data)
   grid.replaceChildren()
   for(const [i,item] of data.items.entries()){
    const e=item?.[field]
    if(!e?.uri)continue
    const sub=field==='album'?e.artists?.map(a=>a.name).join(', '):e.total_episodes!=null?e.total_episodes+' episodios':'Podcast'
    row(e.name,sub,e.images?.at(-1)?.url,index*6+i+1,()=>{selected=e;trackPage=0;back=()=>savedView(action,title,field,index);detail()},'›')
   }
   if(!grid.children.length)grid.textContent=field==='album'?'Todavía no guardas álbumes en Spotify':'Todavía no sigues podcasts en Spotify'
   pages(data.total??data.items.length,6,index,n=>savedView(action,title,field,n))
  }catch(e){failed(token,e,()=>savedView(action,title,field,index))}
 }
 async function historyView(kindOf,title,scope,index=0){
  const songs=kindOf!=='artists',token=reset(songs)
  header(title,()=>home())
  if(!granted(scope)){button(top,'Cerrar',close);return authorize('Falta autorizar a Spotify para ver esta sección.')}
  grid.textContent='Cargando…'
  try{
   const data=cache.get(kindOf)||await(kindOf==='recent'?api('recent'):api('top',kindOf))
   if(token!==version)return
   cache.set(kindOf,data)
   const seen=new Set()
   const all=data.items.map(x=>kindOf==='recent'?x?.track:x).filter(x=>x?.uri&&!seen.has(x.uri)&&seen.add(x.uri))
   if(songs&&all.length)button(top,'▶  Reproducir',()=>playFrom(all,0),'lib-main')
   button(top,'Cerrar',close)
   const size=songs?4:6,again=()=>historyView(kindOf,title,scope,index)
   grid.replaceChildren()
   for(const [i,e] of all.slice(index*size,index*size+size).entries()){
    const n=index*size+i
    if(songs)song(e,n+1,{play:()=>playFrom(all,n),back:again})
    else row(e.name,'Artista',e.images?.at(-1)?.url,n+1,()=>artistView(e,again),'›')
   }
   if(!all.length)grid.textContent='Spotify todavía no tiene datos para esta sección'
   pages(all.length,size,index,n=>historyView(kindOf,title,scope,n))
  }catch(e){
   if(token===version&&!top.querySelector('.lib-title~button'))button(top,'Cerrar',close)
   failed(token,e,()=>historyView(kindOf,title,scope,index),true)
  }
 }
 // Spotify solo reproduce listas, álbumes y artistas completos; el resto va como canciones sueltas.
 function playFrom(items,index){
  const ids=items.slice(index).filter(t=>t&&!t.is_local&&t.is_playable!==false&&/^spotify:track:[a-zA-Z0-9]{22}$/.test(t.uri)).map(t=>t.uri.slice(14)).slice(0,50)
  close()
  if(ids.length)command('tracks',ids.join(','))
 }
 function draw(){
  grid.replaceChildren()
  const fold=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  const artists=tab==='artists',source=artists?followed||[]:catalog
  const matches=source.filter(x=>fold(x.name+' '+(x.owner?.display_name||'')).includes(fold(query)))
  page=Math.max(0,Math.min(page,Math.ceil(matches.length/6)-1))
  const start=page*6
  for(const [i,e] of matches.slice(start,start+6).entries()){
   if(artists){
    row(e.name,'Artista',e.images?.at(-1)?.url,start+i+1,()=>artistView(e,()=>home()))
    continue
   }
   const total=e.items?.total??e.tracks?.total
   const subtitle=[e.owner?.display_name,total!=null?total+' temas':''].filter(Boolean).join(' · ')
   const b=row(e.name,subtitle||'Explorar',e.images?.[0]?.url,start+i+1,()=>{selected=e;trackPage=0;back=()=>home();detail()})
   if(state.context?.uri===e.uri)b.classList.add('current')
  }
  if(!matches.length)grid.textContent=artists?(source.length?'Sin resultados':'Todavía no sigues artistas en Spotify'):catalogError||(!catalog.length?'Sin playlists disponibles':'Sin resultados')
  pages(matches.length,6,page,n=>{page=n;draw()})
  if(!artists&&catalogError)foot.children[1].textContent='Carga parcial · Actualiza'
  else foot.children[1].textContent+=' · '+(artists?source.length+' artistas':catalog.length+(catalogTotal>catalog.length?' de '+catalogTotal:'')+' listas')
  const reload=button(foot,'↻',()=>{cache.clear();followed=null;home(true)})
  reload.setAttribute('aria-label','Actualizar')
  foot.lastChild.previousSibling.before(reload)
 }
 async function home(reload=false){
  box.querySelector('.keypad')?.remove()
  selected=null
  const token=++version
  top.replaceChildren();grid.replaceChildren();foot.replaceChildren()
  grid.classList.remove('songs')
  tabs()
  if(tab==='liked')return liked()
  if(tab==='more'){
   node('span',top,null,'lib-gap')
   button(top,'Cerrar',close,'lib-main')
   return moreView()
  }
  const search=node('input',top)
  search.type='search';search.placeholder=tab==='artists'?'Buscar artista':'Buscar lista';search.value=query
  touchInput(search)
  search.oninput=()=>{query=search.value;page=0;draw()}
  button(top,'Cerrar',close,'lib-main')
  if(tab==='artists'){
   if(!followed){
    grid.textContent='Cargando artistas…'
    try{await loadFollowed()}catch(e){
     if(token!==version)return
     if(e.status!==403)return failed(token,e,()=>home())
     return authorize('Falta autorizar a Spotify para ver los artistas que sigues.')
    }
    if(token!==version)return
   }
   return draw()
  }
  if(reload||loadingCatalog||!catalog.length){
   grid.textContent='Cargando playlists…'
   await playlists()
   if(token!==version)return
  }
  draw()
 }
 function tabs(){
  for(const [key,label] of [['lists','Playlists'],['artists','Artistas'],['liked','Me gusta'],['more','Más']]){
   const b=button(top,label,()=>{if(tab!==key){tab=key;page=0;query='';home()}},'lib-tab')
   b.setAttribute('aria-pressed',key===tab)
  }
 }
 function liked(){
  selected={name:'Me gusta',liked:true}
  trackPage=0
  detail()
 }
 async function playLiked(index){
  // Spotify has no playable context for saved tracks, so queue up to 50.
  const load=async offset=>{
   const key='saved:'+offset
   if(!cache.has(key))cache.set(key,await api('saved',String(offset)))
   return cache.get(key)
  }
  try{
   let offset=Math.floor(index/40)*40
   const data=await load(offset)
   let items=data.items.slice(index-offset)
   if(items.length<50&&offset+40<data.total)items=items.concat((await load(offset+40)).items)
   playFrom(items.map(x=>x?.track??x?.item),0)
  }catch(e){notice(e.message)}
 }
 async function artistView(artist,previous,index=0){
  box.querySelector('.keypad')?.remove()
  selected=null
  const token=++version
  top.replaceChildren();grid.replaceChildren();foot.replaceChildren()
  grid.classList.remove('songs')
  button(top,'‹  Volver',previous)
  node('span',top,artist.name,'lib-title')
  button(top,'Canciones',()=>{term='artist:"'+artist.name+'"';kind='track';resultPage=0;searchView()})
  button(top,'▶  Reproducir',()=>play(artist),'lib-main')
  button(top,'Cerrar',close)
  const key='albums:'+artist.uri.split(':').pop()+':'+index*6
  try{
   grid.textContent='Cargando álbumes…'
   const data=cache.get(key)||await api('albums',key.slice(7))
   if(token!==version)return
   cache.set(key,data)
   grid.replaceChildren()
   for(const [i,e] of data.items.entries()){
    if(!e?.uri)continue
    const sub=[e.album_type==='single'?'Single':'Álbum',e.release_date?.slice(0,4)].filter(Boolean).join(' · ')
    row(e.name,sub,e.images?.at(-1)?.url,index*6+i+1,()=>{selected=e;trackPage=0;back=()=>artistView(artist,previous,index);detail()})
   }
   if(!grid.children.length)grid.textContent='Sin álbumes disponibles'
   pages(data.total??data.items.length,6,index,n=>artistView(artist,previous,n))
  }catch(e){
   if(token!==version)return
   grid.textContent=e.message
   button(foot,'Reintentar',()=>artistView(artist,previous,index))
  }
 }
 async function detail(){
  box.querySelector('.keypad')?.remove()
  const token=++version,entry=selected
  top.replaceChildren();grid.replaceChildren();foot.replaceChildren()
  grid.classList.add('songs')
  if(entry.liked)tabs()
  else button(top,'‹  Volver',()=>back())
  const show=entry.uri?.startsWith('spotify:show:')
  const heading=entry.liked?null:node('span',top,entry.name,'lib-title')
  if(!show)button(top,'▶  Reproducir',()=>entry.liked?playLiked(0):play(entry),'lib-main')
  button(top,'Cerrar',close)
  const start=trackPage*4,offset=Math.floor(start/40)*40
  const kindOf=entry.liked?'saved':show?'episodes':entry.uri.startsWith('spotify:album:')?'album':'items'
  const value=entry.liked?String(offset):entry.uri.split(':').pop()+':'+offset
  const key=kindOf+':'+value
  try{
   grid.textContent='Cargando canciones…'
   const data=cache.get(key)||await api(kindOf,value)
   if(token!==version)return
   cache.set(key,data)
   grid.replaceChildren()
   const total=data.total??data.items.length
   if(heading)heading.textContent=entry.name+' · '+total
   for(const [i,item] of data.items.slice(start-offset,start-offset+4).entries()){
    const flat=kindOf==='album'||show,t=flat?item:item?.item??item?.track,n=start+i
    const minutes=Math.round((t?.duration_ms||0)/60000)
    song(t,n+1,{
     disabled:item?.is_local,cover:flat?entry.images:null,
     sub:show?[t?.release_date,minutes+' min'].filter(Boolean).join(' · '):undefined,
     play:()=>{if(show){close();command('episode',t.uri)}else if(entry.liked)playLiked(n);else play(entry,n)},
     back:()=>{selected=entry;detail()}
    })
   }
   if(!grid.children.length)grid.textContent='Sin canciones disponibles'
   pages(total,4,trackPage,n=>{trackPage=n;detail()})
   if(entry.liked)foot.children[1].textContent+=' · '+total+' canciones'
  }catch(e){
   if(token!==version)return
   grid.textContent=e.message
   button(foot,'Reintentar',detail)
  }
 }
 let term='',kind='track',resultPage=0
 function searchView(){
  selected=null
  const token=++version
  top.replaceChildren();grid.replaceChildren();foot.replaceChildren()
  grid.classList.remove('songs')
  const input=node('input',top)
  input.type='search'
  input.placeholder='Buscar en Spotify'
  input.maxLength=140
  input.value=term
  input.setAttribute('aria-label','Buscar en Spotify')
  const submit=()=>{
   term=input.value.trim()
   resultPage=0
   if(/^this is\s/i.test(term))kind='playlist'
   searchView()
  }
  input.onkeydown=e=>{if(e.key==='Enter')submit()}
  button(top,'Buscar',submit,'lib-main')
  button(top,'Cerrar',close)
  box.querySelector('.keypad')?.remove()
  touchInput(input,submit,!term)
  const tabs=node('div',foot,null,'search-tabs')
  for(const [key,label] of Object.entries({track:'Canciones',artist:'Artistas',playlist:'Playlists'})){
   const tab=button(tabs,label,()=>{
    term=input.value.trim();kind=key;resultPage=0;searchView()
   })
   tab.setAttribute('aria-pressed',key===kind)
  }
  const prev=button(foot,'‹',()=>{resultPage--;searchView()})
  prev.setAttribute('aria-label','Anterior')
  prev.disabled=resultPage===0
  node('span',foot,resultPage+1)
  const next=button(foot,'›',()=>{resultPage++;searchView()})
  next.setAttribute('aria-label','Siguiente')
  next.disabled=true
  if(!term){
   input.focus()
   grid.textContent='Busca una canción, una banda o una playlist.'
   return
  }
  grid.textContent='Buscando…'
  api('search',kind+':'+resultPage*6+':'+term).then(data=>{
   if(token!==version)return
   const page=data[kind+'s']
   next.disabled=!(page.next||page.total>(resultPage+1)*6)||resultPage>=165
   grid.replaceChildren()
   for(const [i,e] of page.items.entries()){
    if(!e?.uri)continue
    const n=resultPage*6+i+1
    if(kind==='track'){song(e,n,{play:()=>{close();command('track',e.uri)},back:searchView});continue}
    row(e.name,(kind==='artist'?'Ver artista':e.owner?.display_name)||'Spotify',e.images?.at(-1)?.url,n,()=>{
     if(kind==='artist')return artistView(e,searchView)
     selected=e;trackPage=0;back=searchView;detail()
    })
   }
   if(!grid.children.length)grid.textContent='Sin resultados. Prueba otra categoría o revisa el nombre.'
  }).catch(e=>{if(token===version)grid.textContent=e.message})
 }
 box.onkeydown=e=>{if(e.key==='Escape')close()}
 box.tabIndex=-1;box.focus()
 if(view?.queue)queueView()
 else if(view?.add)addView(view.add,close)
 else if(searchMode)searchView()
 else if(first)detail()
 else home()
}



