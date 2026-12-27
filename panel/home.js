const glyph=(d,cls='glyph')=>'<svg class="'+cls+'" aria-hidden="true" viewBox="0 0 24 24">'+d.map(x=>x[0]==='<'?x:'<path d="'+x+'"/>').join('')+'</svg>'
const cloudShape='M7 17h10.5a4.5 4.5 0 0 0 .4-9A6.5 6.5 0 0 0 5.600 9.200 4 4 0 0 0 7 17Z'
const glyphs={
 music:['M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'],
 sun:['<circle cx="12" cy="12" r="4.5"/>','M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3M4.600 4.600l2 2M17.400 17.400l2 2M4.600 19.400l2-2M17.400 6.600l2-2'],
 moon:['M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z'],
 part:['M8 3v2M2.500 8.500h2M4 4.500l1.500 1.500M12 4.500l-1.500 1.500M5.500 11.500a3.500 3.500 0 1 1 6-3.500M8 20h9.500a4 4 0 0 0 .4-8A5.500 5.500 0 0 0 7.500 13 3.500 3.500 0 0 0 8 20Z'],
 cloud:[cloudShape],
 fog:[cloudShape,'M5 21h14'],
 rain:[cloudShape,'M8 20l-1 2.500M12.500 20l-1 2.500M17 20l-1 2.500'],
 snow:[cloudShape,'M8 21h.01M12 22.500h.01M16 21h.01'],
 storm:[cloudShape,'M13 14l-2.500 4h3.500L11.500 22.500'],
 disc:['<circle cx="12" cy="12" r="9.5"/>','<circle cx="12" cy="12" r="2.500"/>','M12 5.500a6.500 6.500 0 0 1 6.500 6.500'],
 pad:['M7 7.500h10a5 5 0 0 1 4.900 6l-.700 3.300a2.300 2.300 0 0 1-4 .900L15.200 15.500H8.800L6.800 17.700a2.300 2.300 0 0 1-4-.900l-.700-3.300A5 5 0 0 1 7 7.500Z','M8 9.800v3.400M6.300 11.500h3.400M15 12.700h.01M17.300 10.700h.01'],
 clock:['<circle cx="12" cy="12" r="9.5"/>','M12 6.500V12l4 2.500'],
 gear:['M4 7h9M17 7h3M4 17h3M11 17h9','<circle cx="15" cy="7" r="2.200"/>','<circle cx="9" cy="17" r="2.200"/>'],
 house:['M3 11.500 12 4l9 7.500M5.500 10v10h13V10M10 20v-5.500h4V20'],
 play:['M6 3 21 12 6 21Z'],pause:['M5 4h5v16H5zM14 4h5v16h-5z'],next:['M17 4h3v16h-3zM4 4l12 8-12 8Z']
}
let homeView='main',weatherNow=null
function sky(code,day=true){
 if(code===0)return ['Despejado',day?'sun':'moon']
 if(code===1)return ['Mayormente despejado',day?'sun':'moon']
 if(code===2)return ['Parcialmente nublado',day?'part':'cloud']
 if(code===3)return ['Nublado','cloud']
 if(code===45||code===48)return ['Niebla','fog']
 if(code>=51&&code<=57)return ['Llovizna','rain']
 if(code>=95)return ['Tormenta','storm']
 if((code>=71&&code<=77)||code===85||code===86)return ['Nieve','snow']
 if(code>=61&&code<=82)return ['Lluvia','rain']
 return ['Sin datos','cloud']
}
const hhmm=(d=new Date())=>d.toTimeString().slice(0,5)
function today(){
 const text=new Date().toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long'})
 return text[0].toUpperCase()+text.slice(1)
}
const stale=()=>weatherNow&&Date.now()-weatherNow.at>5400000
async function loadWeather(){
 if(!live){weatherNow=demoWeather();return paintHome()}
 if(document.hidden)return
 try{
  const r=await fetch('/weather',{signal:AbortSignal.timeout(15000)})
  const data=r.ok?await r.json():null
  if(data)weatherNow=data
 }catch{}
 if(homeView==='weather')showHome('weather')
 else paintHome()
}
function nowPlaying(root){
 const {item,device:output}=state
 const art=item?.album?.images?.[0]?.url||item?.images?.[0]?.url
 root.querySelector('.h-art').style.backgroundImage=coverStyle(art)
 const [title,sub]=root.querySelectorAll('.h-text span')
 const name=!output?'':output.id===stationDevice?stationName:output.name
 title.textContent=item?.name||(!updated?(source==='local'?'Mi música':'Conectando con Spotify'):output?'Elige una canción':'Nada sonando')
 sub.textContent=item?[item.artists?.map(a=>a.name).join(', ')||item.show?.name,name].filter(Boolean).join(' · '):!updated?'Un momento…':output?source==='local'?'Abre Mi música':'Abre Spotify':'Toca reproducir para escuchar aquí'
}
function paintHome(){
 const box=q('.home')
 if(!box||homeView!=='main')return
 const left=daysLeft(),warn=box.querySelector('.h-auth')
 warn.hidden=left>14
 if(left<=14)warn.textContent='El permiso de Spotify vence '+(left>1?'en '+left+' días':'pronto')+' · Renovar'
 box.querySelector('.h-date').textContent=today()
 box.querySelector('.h-clock').textContent=hhmm()
 const w=weatherNow,wx=box.querySelector('.h-wx')
 const [label,name]=w?sky(w.code,w.day):['Clima no disponible','cloud']
 wx.querySelector('span').innerHTML=glyph(glyphs[name])
 wx.querySelector('b').textContent=w?w.temp+'°':'—'
 wx.querySelector('.h-label').textContent=label
 wx.querySelector('.h-soft').textContent=!w?'Se reintenta solo':stale()?'Dato de las '+hhmm(new Date(w.at)):w.place+' · '+w.days[0].min+'° a '+w.days[0].max+'°'
 nowPlaying(box)
 const go=box.querySelector('.h-go')
 go.innerHTML=glyph(glyphs[playing?'pause':'play'])
 go.setAttribute('aria-label',playing?'Pausar':'Reproducir')
 go.disabled=!updated
 box.querySelector('.h-next').disabled=!state.device||!!state.actions?.disallows?.skipping_next
}
function closeHome(){
 homeView=null
 q('.home')?.remove()
 for(const el of document.body.children)el.inert=false
}
function showHome(view='main'){
 closeHome()
 homeView=view
 // Dialogs stay active: home uses them for outputs and speaker warnings.
 for(const el of document.body.children)if(el.tagName!=='DIALOG'&&!el.matches('.network,#notice'))el.inert=true
 const box=document.createElement('div')
 box.className='home'
 document.body.append(box)
 if(view==='weather')return weatherView(box)
 box.innerHTML='<div class="h-main"><div class="h-hero"><span class="h-date"></span><div class="h-clock"></div><button class="h-auth" hidden></button><button class="h-sys" hidden></button><button class="h-wx"><span></span><b></b><div><div class="h-label"></div><div class="h-soft"></div></div></button></div><div class="h-apps"></div><div class="h-now"><button class="h-open" aria-label="Abrir música"><div class="h-art"></div><div class="h-text"><span></span><span class="h-soft"></span></div></button><span class="brand" role="img" aria-label="Spotify"></span><button class="h-key h-go"></button><button class="h-key h-next" aria-label="Siguiente">'+glyph(glyphs.next)+'</button></div></div>'
 for(const [name,label,open] of [['music','Spotify',()=>{setSource('spotify');closeHome()}],['disc','Mi música',()=>{setSource('local');closeHome();if(!state.item)localLibrary()}],['part','Clima',()=>showHome('weather')],['clock','Reloj',ambient],['pad','Juegos',gamesMenu],['gear','Ajustes',settings]]){
  const b=document.createElement('button')
  b.innerHTML=glyph(glyphs[name])+'<span>'+label+'</span>'
  b.onclick=open
  box.querySelector('.h-apps').append(b)
 }
 box.querySelector('.h-sys').onclick=machineMenu
 box.querySelector('.h-wx').onclick=()=>showHome('weather')
 box.querySelector('.h-open').onclick=closeHome
 dressSource()
 box.querySelector('.h-auth').onclick=()=>location.assign('/spotify?renovar=1')
 box.querySelector('.h-go').onclick=()=>command(playing?'pause':'play')
 box.querySelector('.h-next').onclick=()=>command('next')
 paintHome()
 paintMachine()
 loadMachine()
}
function weatherView(box){
 const w=weatherNow
 box.innerHTML='<div class="h-weather"><div class="h-head"><button>‹ Inicio</button><span class="h-place"></span><span class="h-soft"></span></div></div>'
 box.querySelector('button').onclick=()=>showHome()
 const view=box.firstChild
 box.querySelector('.h-place').textContent=w?.place||'Clima'
 if(!w){
  const p=document.createElement('div')
  p.textContent='Clima no disponible. Se reintenta solo.'
  return view.append(p)
 }
 box.querySelector('.h-soft').textContent='Open-Meteo · '+hhmm(new Date(w.at))
 const [label,name]=sky(w.code,w.day)
 const temps=w.hours.map(h=>h.temp),low=Math.min(...temps),span=Math.max(4,Math.max(...temps)-low)
 const x=i=>22+i*59,y=t=>126-(t-low)/span*84
 const line=w.hours.map((h,i)=>x(i)+' '+y(h.temp)).join('L')
 // Weather values are rounded numbers or fixed labels from our own server.
 view.insertAdjacentHTML('beforeend','<div><div class="h-big">'+w.temp+'°'+glyph(glyphs[name])+'</div><div class="h-cond">'+label+'</div><span class="h-soft">Sensación '+w.feels+'° · Viento '+w.wind+' km/h</span></div><svg class="h-chart" viewBox="0 0 458 176" role="img" aria-label="Temperatura por hora"><path d="M'+line+'L'+x(w.hours.length-1)+' 142L22 142Z" fill="var(--accent)" opacity=".16" stroke="none"/><path d="M'+line+'" stroke="var(--accent)" stroke-width="4"/>'+w.hours.map((h,i)=>'<text x="'+x(i)+'" y="'+(y(h.temp)-13)+'" text-anchor="middle">'+h.temp+'°</text><text class="t" x="'+x(i)+'" y="168" text-anchor="middle">'+h.hour+' h</text>').join('')+'</svg><div class="h-days">'+w.days.map((d,i)=>{
  const day=i?new Date(d.date+'T12:00').toLocaleDateString('es-CL',{weekday:'short'}).replace('.',''):'hoy'
  return '<div><span>'+day[0].toUpperCase()+day.slice(1)+'</span>'+glyph(glyphs[sky(d.code)[1]])+'<span>'+d.max+'° <span class="h-soft">'+d.min+'°</span></span></div>'
 }).join('')+'</div>')
}
function phase(now=hhmm()){
 const min=t=>t.slice(0,2)*60+Number(t.slice(3))
 const n=min(now),up=min(weatherNow?.sunrise||'07:00'),down=min(weatherNow?.sunset||'20:00')
 if(Math.abs(n-up)<=40||Math.abs(n-down)<=40)return 'dusk'
 return n>up&&n<down?'day':'night'
}
const skyline='M0 368V338h34v-18h26v28h30v-40h24v34h36v-20h30v30h40v-46h28v40h34v-22h26v28h38V262l12-22 12 22v90h32v-34h30v26h36v-44h26v40h40v-22h30v26h34v-38h28v34h38v-20h30v24h32v-36h26v32H800v112H0Z'
// Fondos propios: archivos de la carpeta fondos/. Sin elección, o si uno falla, queda el paisaje.
async function backdrops(){
 if(location.protocol==='file:')return []
 try{const r=await fetch('/fondos');return r.ok?await r.json():[]}catch{return []}
}
function media(file,done){
 const el=document.createElement(file.video?'video':'img')
 if(file.video)Object.assign(el,{muted:true,loop:true,autoplay:true,playsInline:true})
 el.className='photo'
 el.addEventListener(file.video?'loadeddata':'load',done)
 el.addEventListener('error',()=>el.remove())
 el.src='/fondos/'+encodeURIComponent(file.name)
 return el
}
function show(view,file){
 const old=view.querySelectorAll('.photo')
 const el=media(file,()=>{
  old.forEach(e=>e.remove())
  view.classList.add('dressed')
 })
 el.addEventListener('error',()=>{if(!view.querySelector('.photo'))view.classList.remove('dressed')})
 view.querySelector('.scene').after(el)
}
async function dress(view){
 const chosen=prefs.background
 if(!chosen)return
 const files=await backdrops()
 if(!view.isConnected||!files.length)return
 if(chosen!=='*'){
  const file=files.find(f=>f.name===chosen)
  return file&&show(view,file)
 }
 let i=Math.floor(Math.random()*files.length)
 show(view,files[i])
 if(files.length<2)return
 const timer=setInterval(()=>show(view,files[i=(i+1)%files.length]),600000)
 view.addEventListener('close',()=>clearInterval(timer))
}
// Elegir fondo: una página de miniaturas, porque el táctil no desplaza listas.
async function backdropMenu(){
 const files=await backdrops()
 const options=[{label:'Paisaje',value:''},...(files.length>1?[{label:'Rotar todos',value:'*'}]:[]),...files.map(f=>({label:f.name.replace(/\.[^.]+$/,''),value:f.name,file:f}))]
 const box=document.createElement('dialog'),pages=Math.ceil(options.length/6)
 box.className='preferences backdrops'
 box.innerHTML='<div><strong>Fondo del reloj</strong><button>Cerrar</button></div><section></section><div class="b-foot"><button aria-label="Anterior">‹</button><span></span><button aria-label="Siguiente">›</button></div>'
 const [close,prev,next]=box.querySelectorAll('button')
 let page=Math.max(0,Math.floor(options.findIndex(o=>o.value===(prefs.background||''))/6))
 function paint(){
  box.querySelector('section').replaceChildren(...options.slice(page*6,page*6+6).map(o=>{
   const b=document.createElement('button'),name=document.createElement('span')
   name.textContent=o.file?.video?'▶ '+o.label:o.label
   b.setAttribute('aria-pressed',o.value===(prefs.background||''))
   if(o.file){const el=media(o.file,()=>{});el.autoplay=false;b.append(el)}
   b.append(name)
   b.onclick=()=>{prefs.background=o.value;remember();box.close();ambient()}
   return b
  }))
  box.querySelector('.b-foot span').textContent=files.length?(page+1)+' / '+pages:'Copia imágenes o videos en la carpeta fondos'
  prev.disabled=!page
  next.disabled=page>=pages-1
 }
 close.onclick=()=>box.close()
 prev.onclick=()=>{page--;paint()}
 next.onclick=()=>{page++;paint()}
 box.onclose=()=>{resetIdle();box.remove()}
 document.body.append(box)
 paint();box.showModal()
}
function ambient(){
 if(document.querySelector('dialog[open],.ambient,.library'))return
 const view=document.createElement('dialog')
 view.className='ambient scene-view'
 view.setAttribute('aria-label','Reloj. Toca para volver')
 view.innerHTML='<svg class="scene" viewBox="0 0 800 480" aria-hidden="true"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="var(--s1)"/><stop offset=".75" stop-color="var(--s2)"/></linearGradient></defs><path fill="url(#sky)" d="M0 0h800v480H0z"/><circle fill="var(--sun)"/><path fill="var(--m1)" d="M0 268 70 226l52 26 88-66 64 48 58-28 84 58 74-50 70 32 92-74 66 52 82-42v230H0Z"/><path fill="#fff" opacity=".8" d="m210 186-30 23 18 5 12-9 14 12 14-6ZM652 172l-34 27 20 3 14-11 16 14 16-7Z"/><path fill="var(--m2)" d="M0 322c90-52 160-44 238-14 92-40 176-30 250 4 90-48 210-44 312-4v172H0Z"/><path fill="var(--city)" d="'+skyline+'"/><path stroke="var(--win)" stroke-width="4" stroke-dasharray="4 13" d="M98 326h12M98 342h12M228 320h20M346 280h12M346 300h12M346 320h12M480 312h16M622 320h18M730 330h16"/></svg><div class="s-top"><div><span class="h-date"></span><div class="h-clock"></div></div><div class="s-wx"><b></b><div></div><div></div></div></div><div class="s-foot"><div class="h-art"></div><div class="h-text"><span></span><span></span></div><span class="brand" role="img" aria-label="Spotify"></span><span class="s-hint">Toca para volver</span></div>'
 document.body.append(view)
 dressSource()
 dress(view)
 function update(){
  const w=weatherNow,part=phase()
  view.classList.remove('day','night','dusk','gray')
  view.classList.add(part)
  if(w?.code>=3)view.classList.add('gray')
  const orb=view.querySelector('circle')
  for(const [k,v] of Object.entries(part==='dusk'?{cx:560,cy:232,r:62}:{cx:478,cy:92,r:part==='day'?44:34}))orb.setAttribute(k,v)
  view.querySelector('.h-date').textContent=today()
  view.querySelector('.h-clock').textContent=hhmm()
  const [temp,label,range]=view.querySelector('.s-wx').children
  temp.textContent=w?w.temp+'°':''
  label.textContent=w?sky(w.code,w.day)[0]:''
  range.textContent=!w?'':stale()?'Dato de las '+hhmm(new Date(w.at)):w.place+' · '+w.days[0].min+'° a '+w.days[0].max+'°'
  const foot=view.querySelector('.s-foot')
  const on=!!state.item&&playing
  foot.querySelector('.h-art').hidden=foot.querySelector('.brand').hidden=!on
  if(on)nowPlaying(foot)
  else foot.querySelectorAll('.h-text span').forEach(s=>s.textContent='')
 }
 update()
 const timer=setInterval(update,1000)
 view.onclick=()=>view.close()
 view.onclose=()=>{resetIdle();clearInterval(timer);view.remove()}
 view.showModal()
}
setInterval(paintHome,1000)
setInterval(loadWeather,300000)
