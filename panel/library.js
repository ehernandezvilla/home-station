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
function library(first,searchMode=false){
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
 function row(title,subtitle,cover,num,fn){
  const b=button(grid,'',fn,'lib-row')
  const tile=node('span',b,String(num).padStart(2,'0'),'lib-tile')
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
  node('span',b,selected?'▶':'›','lib-arrow')
  return b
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
 }
 async function home(reload=false){
  box.querySelector('.keypad')?.remove()
  selected=null
  const token=++version
  top.replaceChildren();grid.replaceChildren();foot.replaceChildren()
  grid.classList.remove('songs')
  tabs()
  if(tab==='liked')return liked()
  const search=node('input',top)
  search.type='search';search.placeholder=tab==='artists'?'Buscar artista':'Buscar lista';search.value=query
  touchInput(search)
  search.oninput=()=>{query=search.value;page=0;draw()}
  button(top,'↻',()=>{cache.clear();followed=null;home(true)}).setAttribute('aria-label','Actualizar')
  button(top,'Cerrar',close,'lib-main')
  if(tab==='artists'){
   if(!followed){
    grid.textContent='Cargando artistas…'
    try{await loadFollowed()}catch(e){
     if(token!==version)return
     if(e.status!==403){grid.textContent=e.message;button(foot,'Reintentar',()=>home());return}
     grid.textContent='Falta autorizar a Spotify para ver los artistas que sigues.'
     button(foot,'Autorizar',()=>location.assign('/spotify?artistas=1'),'lib-main')
     return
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
  for(const [key,label] of [['lists','Playlists'],['artists','Artistas'],['liked','Me gusta']]){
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
   const ids=items.map(x=>x?.track??x?.item).filter(t=>t&&!t.is_local&&t.is_playable!==false&&/^spotify:track:[a-zA-Z0-9]{22}$/.test(t.uri)).map(t=>t.uri.slice(14)).slice(0,50)
   close()
   if(ids.length)command('tracks',ids.join(','))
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
  const heading=entry.liked?null:node('span',top,entry.name,'lib-title')
  button(top,'▶  Reproducir',()=>entry.liked?playLiked(0):play(entry),'lib-main')
  button(top,'Cerrar',close)
  const start=trackPage*4,offset=Math.floor(start/40)*40
  const kindOf=entry.liked?'saved':entry.uri.startsWith('spotify:album:')?'album':'items'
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
    const t=kindOf==='album'?item:item?.item??item?.track
    const unavailable=!t||item.is_local||t.is_local||t.is_playable===false
    const b=row(t?.name||'Tema no disponible',unavailable?'No disponible':t.artists?.map(a=>a.name).join(', ')||t.show?.name||'',(t?.album?.images||(kindOf==='album'?entry.images:null))?.at(-1)?.url,start+i+1,()=>entry.liked?playLiked(start+i):play(entry,start+i))
    b.disabled=unavailable
    if(t?.uri&&currentUri===t.uri)b.classList.add('current')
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
    const sub=kind==='track'?e.artists?.map(a=>a.name).join(', '):kind==='artist'?'Ver artista':e.owner?.display_name
    const b=row(e.name,sub||'Spotify',(e.images||e.album?.images)?.at(-1)?.url,resultPage*6+i+1,()=>{
     if(kind==='playlist'){selected=e;trackPage=0;back=searchView;detail()}
     else if(kind==='artist')artistView(e,searchView)
     else{close();command('track',e.uri)}
    })
    if(kind==='track'){
     b.lastChild.textContent='▶'
     b.disabled=e.is_playable===false
    }
   }
   if(!grid.children.length)grid.textContent='Sin resultados. Prueba otra categoría o revisa el nombre.'
  }).catch(e=>{if(token===version)grid.textContent=e.message})
 }
 box.onkeydown=e=>{if(e.key==='Escape')close()}
 box.tabIndex=-1;box.focus()
 if(searchMode)searchView()
 else if(first)detail()
 else home()
}



