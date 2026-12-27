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
 let page=0,query='',selected=first,trackPage=0,version=0
 const cache=new Map()
 function close(){
  version++
  box.remove()
  parents.forEach(el=>el.inert=false)
 }
 function play(entry,index){
  close()
  if(index==null)command('playlist',entry.uri)
  else command('position',entry.uri.split(':').pop()+':'+index)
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
  const matches=catalog.filter(x=>fold(x.name+' '+(x.owner?.display_name||'')).includes(fold(query)))
  page=Math.max(0,Math.min(page,Math.ceil(matches.length/6)-1))
  const start=page*6
  for(const [i,e] of matches.slice(start,start+6).entries()){
   const total=e.items?.total??e.tracks?.total
   const subtitle=[e.owner?.display_name,total!=null?total+' temas':''].filter(Boolean).join(' · ')
   const b=row(e.name,subtitle||'Explorar',e.images?.[0]?.url,start+i+1,()=>{selected=e;trackPage=0;detail()})
   if(state.context?.uri===e.uri)b.classList.add('current')
  }
  if(!matches.length)grid.textContent=catalogError||(!catalog.length?'Sin playlists disponibles':'Sin resultados')
  pages(matches.length,6,page,n=>{page=n;draw()})
  if(catalogError)foot.children[1].textContent='Carga parcial · Actualiza'
 }
 async function home(reload=false){
  box.querySelector('.keypad')?.remove()
  selected=null
  const token=++version
  top.replaceChildren();grid.replaceChildren();foot.replaceChildren()
  grid.classList.remove('songs')
  const heading=node('span',top,'Playlists','lib-title')
  const search=node('input',top)
  search.type='search';search.placeholder='Buscar lista o autor';search.value=query
  touchInput(search)
  search.oninput=()=>{query=search.value;page=0;draw()}
  button(top,'Actualizar',()=>{cache.clear();home(true)})
  button(top,'Cerrar',close,'lib-main')
  if(reload||loadingCatalog||!catalog.length){
   grid.textContent='Cargando playlists…'
   await playlists()
   if(token!==version)return
  }
  heading.textContent='Playlists · '+catalog.length+(catalogTotal>catalog.length?' de '+catalogTotal:'')
  draw()
 }
 async function detail(){
  box.querySelector('.keypad')?.remove()
  const token=++version,entry=selected
  top.replaceChildren();grid.replaceChildren();foot.replaceChildren()
  grid.classList.add('songs')
  button(top,'‹  Volver',()=>searchMode?searchView():home())
  const heading=node('span',top,entry.name,'lib-title')
  button(top,'▶  Reproducir',()=>play(entry),'lib-main')
  button(top,'Cerrar',close)
  const start=trackPage*4,offset=Math.floor(start/40)*40
  const key=entry.uri.split(':').pop()+':'+offset
  try{
   grid.textContent='Cargando canciones…'
   const data=cache.get(key)||await api('items',key)
   if(token!==version)return
   cache.set(key,data)
   grid.replaceChildren()
   const total=data.total??data.items.length
   heading.textContent=entry.name+' · '+total
   for(const [i,item] of data.items.slice(start-offset,start-offset+4).entries()){
    const t=item?.item??item?.track
    const unavailable=!t||item.is_local||t.is_local||t.is_playable===false
    const b=row(t?.name||'Tema no disponible',unavailable?'No disponible':t.artists?.map(a=>a.name).join(', ')||t.show?.name||'',t?.album?.images?.at(-1)?.url,start+i+1,()=>play(entry,start+i))
    b.disabled=unavailable
    if(t?.uri&&currentUri===t.uri)b.classList.add('current')
   }
   if(!grid.children.length)grid.textContent='Sin canciones disponibles'
   pages(total,4,trackPage,n=>{trackPage=n;detail()})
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
    const sub=kind==='track'?e.artists?.map(a=>a.name).join(', '):kind==='artist'?'Ver canciones':e.owner?.display_name
    const b=row(e.name,sub||'Spotify',(e.images||e.album?.images)?.at(-1)?.url,resultPage*6+i+1,()=>{
     if(kind==='playlist'){selected=e;trackPage=0;detail()}
     else if(kind==='artist'){term='artist:"'+e.name+'"';kind='track';resultPage=0;searchView()}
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



