const params=new URLSearchParams(location.search)
const live=location.protocol!=='file:'&&!params.has('demo')
let state={},catalog=[],currentUri,updated=0,waitUntil=0,refreshing=false,pending=false
let source='spotify',chosen=false
let playing=false,volume=0,lastVolume=65,upNext=[],itemUri,account=null
const likes=new Set()
const starters=['track','playlist','position','albumtrack','tracks','episode']
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const clockTime=t=>{
 const d=new Date(t),time=d.toTimeString().slice(0,5)
 return d.toDateString()===new Date().toDateString()?'las '+time:'el '+d.toLocaleDateString('es-CL',{day:'numeric',month:'short'})+' a las '+time
}
function notice(message){
 let el=q('#notice')
 if(!el){el=document.createElement('button');el.id='notice';document.body.append(el)}
 el.textContent=message
 el.onclick=()=>el.remove()
 clearTimeout(el.timer)
 el.timer=setTimeout(()=>el.remove(),5000)
}
async function api(action,value='',method='GET',device=''){
 if(source==='local'&&localActions.has(action))return localApi(action,value,method)
 if(!live)return demoApi(action,value,method)
 if(Date.now()<waitUntil)throw Error('Pausa temporal de Spotify')
 const r=await fetch('/api/'+action+'?v='+encodeURIComponent(value)+(device?'&d='+encodeURIComponent(device):''),{method})
 if(r.status===401){location.replace('/spotify');throw Error('Vuelve a conectar Spotify')}
 if(r.status===429){
  const {retry=Date.now()+30000,quota}=await r.json().catch(()=>({}))
  if(!quota)waitUntil=retry
  throw Object.assign(Error(quota?'Se agotó la cuota de Spotify para esta función. Vuelve '+clockTime(retry):'Límite de Spotify. Reintentando en breve'),{status:429,quota})
 }
 if(!r.ok&&action==='items'&&[403,404].includes(r.status))throw Error('Spotify no permite consultar esta lista o ya no está disponible.')
 if(!r.ok)throw Object.assign(Error(({403:'Spotify no permite esta acción en este dispositivo',404:'Esa salida ya no está disponible. Elige otra o toca reproducir',429:'Límite de Spotify. Reintentando en breve'})[r.status]||'No se pudo confirmar '+action+' (HTTP '+r.status+')'),{status:r.status})
 return r.json()
}
function observed(action,value,before,after){
 const position=after.progress_ms
 switch(action){
  case 'repeat':return after.repeat_state===value
  case 'shuffle':return after.shuffle_state===(value==='true')
  case 'play':case 'pick':case 'jump':return after.is_playing===true
  case 'pause':return after.is_playing===false
  case 'next':case 'previous':return !!after.item?.uri&&!!before.item?.uri&&before.item.uri!==after.item.uri
  case 'volume':return after.device?.volume_percent===Number(value)
  case 'transfer':case 'start':return after.device?.id===value
  case 'track':case 'episode':return after.item?.uri===value
  case 'tracks':return after.item?.uri==='spotify:track:'+value.slice(0,22)
  case 'albumtrack':return after.context?.uri==='spotify:album:'+value.split(':')[0]
  case 'playlist':return after.context?.uri===value
  case 'seek':return Number.isFinite(position)&&Math.abs(position-Number(value))<2500
  default:return false
 }
}
// La pantalla cambia al tocar. Spotify confirma después y, si no, sync() la corrige.
const kinds={play:'play',pause:'play',save:'like',remove:'like',next:'skip',previous:'skip',transfer:'output',start:'output',pick:'start',jump:'start'}
const kind=action=>kinds[action]||(starters.includes(action)?'start':action)
const fields={play:'is_playing',pause:'is_playing',volume:'device',shuffle:'shuffle_state',repeat:'repeat_state',seek:'progress_ms'}
const hopes=new Map()
let revived=0,running=null,queued=[],settle=0,again=false,likeTaps=0
const later=ms=>{clearTimeout(settle);settle=setTimeout(sync,ms)}
function assume(data,action,value){
 switch(action){
  case 'play':case 'pause':return {...data,is_playing:action==='play'}
  case 'volume':return data.device?{...data,device:{...data.device,volume_percent:Number(value)}}:data
  case 'shuffle':return {...data,shuffle_state:value==='true'}
  case 'repeat':return {...data,repeat_state:value}
  case 'seek':return {...data,progress_ms:Number(value)}
  default:return data
 }
}
// Muestra ya el resultado esperado y devuelve cómo deshacerlo.
function expect(action,value){
 if(action==='save'||action==='remove'){
  const had=likes.has(value)
  likeTaps++
  if(action==='save')likes.add(value)
  else likes.delete(value)
  display()
  return ()=>{if(had)likes.add(value);else likes.delete(value)}
 }
 const field=fields[action]
 if(!updated||!field)return ()=>{}
 const old=state[field]
 state=assume({...state,progress_ms:(state.progress_ms||0)+(playing?Date.now()-updated:0)},action,value)
 updated=Date.now()
 display()
 return ()=>{if(field!=='progress_ms')state={...state,[field]:old}}
}
async function command(action,value,device){
 if(!device&&updated&&!state.device&&['play',...starters].includes(action)){
  return startHere(id=>action==='play'?command('start',id):command(action,value,id))
 }
 if(source==='local'&&action==='play'&&updated&&!state.item)return library()
 const group=kind(action),job={action,value,device,undo:expect(action,value)}
 // De cada tipo vale el último toque; siguiente y anterior se acumulan.
 if(group!=='skip')queued=queued.filter(j=>kind(j.action)!==group||j.done())
 if(!running)return run(job)
 if(queued.length>7||group!=='skip'&&running.action===action&&running.value===value&&running.device===device)return
 return new Promise(done=>queued.push({...job,done}))
}
async function run(job){
 running=job;pending=true
 clearTimeout(settle)
 await send(job)
 running=null;pending=false
 job.done?.()
 const next=queued.shift()
 if(next)run(next)
 else later(source==='local'?80:450)
}
async function send({action,value,device,undo}){
 const group=kind(action),before=state,from=source
 if(await speakerMissing(action,value,device)){
  if(from!==source)return
  undo();display()
  return askSpeaker(()=>command(action,value,device))
 }
 if(from!==source)return
 if(source==='local'?action!=='pause'&&['play','skip','start'].includes(group):value===stationDevice||(device||state.device?.id)===stationDevice&&['play','skip','start'].includes(group)&&action!=='pause')hush()
 if(['skip','start','output'].includes(group))hopes.delete('seek')
 if(!['like','enqueue','addto'].includes(group))hopes.set(group,{action,value,before,at:Date.now(),until:Date.now()+5000})
 try{
  await api(action,value,'POST',device)
  // Spotify can take a moment to report a new output.
  if(device||action==='start')setTimeout(sync,1800)
 }catch(e){
  if(from!==source)return
  // The local player can vanish while its id is remembered: create it again, once.
  const here=action==='start'||action==='transfer'?value:device||(['play',...starters].includes(action)&&state.device?.id)
  if(e.status===404&&stationDevice&&here===stationDevice&&Date.now()-revived>30000){
   revived=Date.now()
   stationDevice=null
   hopes.delete(group)
   undo();display()
   return startHere(id=>action==='play'||here===value?command('start',id):command(action,value,id))
  }
  let confirmed=false
  if(!e.status||e.status>=500){
   await pause(800)
   try{
    if(group==='like')confirmed=(await api('liked',value))[0]===(action==='save')
    else confirmed=observed(action,value,before,await api('player'))
   }catch{}
  }
  if(!confirmed){
   hopes.delete(group)
   // Un toque posterior del mismo tipo ya manda sobre lo que se ve.
   if(!queued.some(j=>kind(j.action)===group))undo()
   display()
   notice(e.message)
  }
 }
}
function fmt(t){return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
function fill(el){el?.style.setProperty('--value',el.value/(el.max||100)*100+'%')}
function tickLive(){
 const input=q('#seek')
 if(input.matches(':active'))return
 const duration=Math.max(1,Math.floor((state.item?.duration_ms||0)/1000))
 const t=Math.min(duration,Math.floor(((state.progress_ms||0)+(playing?Date.now()-updated:0))/1000))
 input.max=duration;input.value=t
 q('#pos').textContent=fmt(t)
 q('#end').textContent=state.item?fmt(duration):'0:00'
 fill(input)
 const time=q('.clock')
 if(time)time.textContent=hhmm()
 skins[theme].tick?.(t,duration)
}
const coverStyle=image=>image?.startsWith('https://i.scdn.co/')?'url("'+image+'")':live&&image?.startsWith('/music/cover?')?'url("'+image+'"),url("design/assets/landscape.svg")':''
function display(){
 const {item,device:output}=state,no=state.actions?.disallows||{},connected=!!updated
 const artist=item?.artists?.map(a=>a.name).join(', ')||item?.show?.name||(!connected?'Un momento…':output?'Abre Playlists o Buscar':'Toca reproducir para escuchar aquí')
 const title=item?.name||(!connected?'Conectando':output?'Elige una canción':'Todo listo')
 playing=!!state.is_playing
 volume=output?.volume_percent??0
 if(volume)lastVolume=volume
 if(q('#title').shown!==title)q('#title').textContent=title
 q('#artist').textContent=artist
 const liked=likes.has(currentUri)
 q('#like').disabled=!currentUri
 q('#like').setAttribute('aria-pressed',liked)
 const add=q('#add')
 if(add)add.disabled=!currentUri
 // Spotify informa qué acciones no permite en cada momento.
 q('#back').disabled=!output||!!no.skipping_prev
 q('#forward').disabled=!output||!!no.skipping_next
 q('#seek').disabled=!item||!!no.seeking
 q('#device').textContent=(!output?'Salida':output.id===stationDevice?stationName.replace('Esta ',''):output.name)+' ▾'
 // Hasta la primera consulta no se sabe dónde reproducir.
 q('#play').disabled=!connected
 q('#play').setAttribute('aria-label',playing?'Pausar':'Reproducir')
 const fixed=!output||output.supports_volume===false||output.volume_percent==null
 document.querySelectorAll('#minus,#plus,#vol,#mute').forEach(b=>b.disabled=fixed)
 q('output').textContent=fixed?'—':volume+'%'
 const slider=q('#vol'),mute=q('#mute')
 if(slider&&!slider.matches(':active')){slider.value=volume;fill(slider)}
 if(mute){
  put(mute,icon(volume?'sound':'muted'))
  mute.setAttribute('aria-label',volume?'Silenciar':'Restaurar volumen')
 }
 const image=item?.album?.images?.[0]?.url||item?.images?.[0]?.url
 if(q('.art'))q('.art').style.backgroundImage=coverStyle(image)
 if(!skins[theme].ownPlay)put(q('#play'),icon(playing?'pause':'play'))
 updateModes()
 skins[theme].paint?.({title,artist,playing,liked,connected,output,image,lists:source==='local'?localCatalog:catalog,context:state.context?.uri,next:upNext})
 tickLive()
 paintHome()
}
async function loadQueue(){
 if(!skins[theme].queue)return
 try{upNext=((await api('queue')).queue||[]).filter(Boolean);display()}catch{}
}
async function loadAccount(){
 if(!live)return
 try{
  const r=await fetch('/account')
  if(r.ok)account=await r.json()
 }catch{}
 paintHome()
}
// Sin datos de la cuenta se intenta igual: Spotify responde 403 si falta el permiso.
const granted=scope=>!account?.scope||account.scope.split(' ').includes(scope)
const daysLeft=()=>account?.until?Math.ceil((account.until-Date.now())/86400000):Infinity
async function sync(){
 if(pending||!chosen||source==='spotify'&&Date.now()<waitUntil)return
 if(refreshing){again=true;return}
 refreshing=true
 let unseen=false
 const from=source
 try{
 let data=await api('player')
 if(pending||from!==source)return
 // Spotify puede tardar en reflejar una orden: se mantiene lo esperado y se vuelve a consultar.
 for(const [group,hope] of hopes){
  const {action,before,at,until}=hope
  const value=action==='seek'?String(Number(hope.value)+(data.is_playing?Date.now()-at:0)):hope.value
  const gone=Date.now()>until||action==='seek'&&before.item?.uri!==data.item?.uri
  if(gone||observed(action,value,before,data))hopes.delete(group)
  else{data=assume(data,action,value);unseen=true}
 }
 connection('');updated=Date.now();state=data
 const uri=data.item?.uri?.startsWith('spotify:track:')?data.item.uri:null
 const changed=currentUri!==uri
 const moved=itemUri!==data.item?.uri
 itemUri=data.item?.uri
 currentUri=uri
 display()
 if(changed&&uri){
 const taps=likeTaps
 const [liked]=await api('liked',uri).catch(e=>{notice('Favoritos · '+e.message);return [likes.has(uri)]})
 // Si se tocó el corazón mientras tanto, vale el toque.
 if(taps===likeTaps){
  if(liked)likes.add(uri)
  else likes.delete(uri)
 }
 display()
 }
 if(moved)loadQueue()
 }catch(e){if(from===source)connection(from==='local'?e.message+' · Toca para reintentar':e.quota?e.message:'Reconectando · Toca para reintentar')}
 finally{
  refreshing=false
  if(again||unseen)later(again?50:1000)
  again=false
 }
}
async function devicesMenu(asking){
 const dialog=q('dialog')
 if(dialog.open)return
 dialog.className='outputs'
 dialog.setAttribute('aria-label','Salida de audio')
 dialog.innerHTML='<div class="outputs-head"><span>Salida de audio</span><button class="account">Cuenta Spotify</button><button class="dismiss">Cerrar</button></div><div class="outputs-list">Buscando dispositivos…</div>'
 const list=dialog.querySelector('.outputs-list')
 dialog.querySelector('.dismiss').onclick=()=>dialog.close()
 dialog.querySelector('.account').textContent='Parlantes'
 dialog.querySelector('.account').onclick=()=>bluetoothMenu(dialog)
 if(source==='local'){
  dialog.showModal()
  if(!asking)bluetoothMenu(dialog)
  return
 }
 const account=document.createElement('button')
 account.innerHTML='<span>Cuenta Spotify</span><small></small>'
 account.onclick=()=>location.assign('/spotify')
 const local=document.createElement('button')
 const here=!!stationDevice&&state.device?.id===stationDevice
 local.setAttribute('aria-pressed',here)
 local.innerHTML=icon('screen')+'<span></span><small></small>'
 local.querySelector('span').textContent=stationName
 local.querySelector('small').textContent=here?'✓ En uso':'Elegir'
 local.onclick=()=>{
  if(pending){notice('Espera a que termine la acción anterior');return dialog.close()}
  if(here)return dialog.close()
  stationAudio(dialog)
 }
 fetch('/bluetooth/list',{method:'POST'}).then(r=>r.ok?r.json():{}).then(({devices=[]})=>{
  const speaker=devices.find(d=>d.connected)||devices.find(d=>d.paired)
  if(speaker)local.querySelector('span').textContent=stationName+' · '+(speaker.connected?speaker.name:'parlante desconectado')
 }).catch(()=>{})
 const status=document.createElement('div')
 status.textContent='Buscando otros dispositivos…'
 list.replaceChildren(local,status,account)
 dialog.showModal()
 try{
  const entries=(await api('player/devices')).devices.filter(d=>d.id&&!d.is_restricted&&d.id!==stationDevice)
  if(!list.isConnected||!dialog.open||dialog.querySelector('.account').textContent!=='Parlantes'||!status.isConnected)return
  status.remove()
  account.querySelector('small').textContent='✓ Vinculada'
  for(const entry of entries){
   const active=entry.is_active??(entry.id===state.device?.id)
   const b=document.createElement('button')
   b.setAttribute('aria-pressed',active)
   b.innerHTML=icon('speaker')+'<span></span><small></small>'
   b.querySelector('span').textContent=entry.name
   b.querySelector('small').textContent=active?'✓ En uso':'Elegir'
   b.onclick=()=>{
    if(pending){list.setAttribute('aria-busy','true');notice('Espera a que termine la acción anterior');dialog.close();return}
    dialog.close()
    if(!active)command('transfer',entry.id)
   }
   account.before(b)
  }
 }catch(e){status.textContent=e.message}
}
function nextRepeat(){
 const no=state.actions?.disallows||{}
 const order=['off','context','track'].filter(m=>!(m==='context'&&no.toggling_repeat_context)&&!(m==='track'&&no.toggling_repeat_track))
 return order.length>1?order[(order.indexOf(state.repeat_state)+1)%order.length]:null
}
function updateModes(){
 const free=state.device&&!state.device.is_restricted
 const paint=(id,value,label,on,title)=>{
  const b=q(id)
  if(!b)return
  b.disabled=!free||value==null
  b.setAttribute('aria-pressed',on)
  b.setAttribute('aria-label',title)
  b.querySelector('span').textContent=label
 }
 const mixed=typeof state.shuffle_state==='boolean'&&!state.actions?.disallows?.toggling_shuffle?state.shuffle_state:null
 paint('#shuffle',mixed,!state.device||mixed==null?'N/D':mixed?'Sí':'No',mixed===true,'Reproducción aleatoria')
 const mode={off:['','no'],context:['','lista'],track:['1','canción']}[state.repeat_state]||['','no disponible']
 paint('#repeat',state.repeat_state&&nextRepeat(),mode[0],['context','track'].includes(state.repeat_state),'Repetir: '+mode[1])
}
function bindLive(){
 const on=(s,fn)=>{const el=q(s);if(el)el.onclick=fn}
 on('.theme',skinMenu)
 on('.find-music',()=>library(null,true))
 on('.gear',()=>{showSounding();showHome()})
 on('#back',()=>command('previous'))
 on('#forward',()=>command('next'))
 on('#play',()=>command(playing?'pause':'play'))
 on('#like',()=>command(likes.has(currentUri)?'remove':'save',currentUri))
 on('#add',()=>library(null,false,{add:state.item}))
 on('#device',()=>devicesMenu())
 on('#lists',()=>library())
 on('.upnext',()=>library(null,false,{queue:true}))
 on('#queue',()=>library(null,false,{queue:true}))
 on('#plus',()=>command('volume',Math.min(100,volume+5)))
 on('#minus',()=>command('volume',Math.max(0,volume-5)))
 on('#mute',()=>command('volume',volume?0:lastVolume))
 on('#shuffle',()=>command('shuffle',String(!state.shuffle_state)))
 on('#repeat',()=>{const target=nextRepeat();if(target)command('repeat',target)})
 q('#seek').onchange=e=>command('seek',e.target.value*1000)
 q('#seek').oninput=e=>fill(e.target)
 const slider=q('#vol')
 if(slider){
  slider.oninput=()=>fill(slider)
  slider.onchange=()=>command('volume',slider.value)
 }
 display()
 loadQueue()
 if(homeView)showHome(homeView)
}
// Al abrir manda lo que suena. /?local evita Spotify, para usar la pantalla sin cuenta.
async function chooseSource(){
 let last
 try{last=localStorage.getItem('station.source')}catch{}
 if(!live&&!params.has('local'))return
 const now=await music('player').catch(()=>null)
 if(params.has('local')||now?.is_playing||now&&last==='local'){source='local';dressSource();display()}
}
function startLive(){
 loadWeather()
 loadAccount()
 chooseSource().then(()=>{
  chosen=true
  if(source==='spotify')connection('Conectando con Spotify…')
  return sync()
 }).then(()=>source==='local'?loadLocalCatalog():playlists()).catch(e=>notice(e.message))
 setInterval(()=>{if(!document.hidden&&source==='local')sync()},1500)
 setInterval(()=>{if(!document.hidden)sync()},6000)
 setInterval(tickLive,1000)
 // Animación de los diseños: lenta y solo cuando se ve, para no ocupar la Pi.
 setInterval(()=>{if(!document.hidden&&!document.querySelector('.home,.library,.ambient,dialog[open]'))skins[theme].frame?.(playing)},200)
 setInterval(watchSpeaker,5000)
 setInterval(loadAccount,21600000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
}
