const live=location.protocol!=='file:'&&!new URLSearchParams(location.search).has('demo')
let state={},catalog=[],currentUri,updated=0,waitUntil=0,refreshing=false,pending=false
function notice(message){
 let el=q('#notice')
 if(!el){el=document.createElement('button');el.id='notice';document.body.append(el)}
 el.textContent=message
 el.onclick=()=>el.remove()
 clearTimeout(el.timer)
 el.timer=setTimeout(()=>el.remove(),5000)
}
async function api(action,value='',method='GET',device=''){
 if(Date.now()<waitUntil)throw Error('Pausa temporal de Spotify')
 const r=await fetch('/api/'+action+'?v='+encodeURIComponent(value)+(device?'&d='+encodeURIComponent(device):''),{method})
 if(r.status===401){location.replace('/spotify');throw Error('Vuelve a conectar Spotify')}
 if(r.status===429)waitUntil=(await r.json()).retry||Date.now()+30000
 if(!r.ok&&action==='items'&&[403,404].includes(r.status))throw Error('Spotify no permite consultar esta lista o ya no está disponible.')
 if(!r.ok)throw Object.assign(Error(({403:'Spotify no permite esta acción en este dispositivo',404:'Esa salida ya no está disponible. Elige otra o toca reproducir',429:'Límite de Spotify. Reintentando en breve'})[r.status]||'No se pudo confirmar '+action+' (HTTP '+r.status+')'),{status:r.status})
 return r.json()
}
function observed(action,value,before,after){
 const position=after.progress_ms
 switch(action){
  case 'shuffle':return after.shuffle_state===(value==='true')
  case 'play':return after.is_playing===true
  case 'pause':return after.is_playing===false
  case 'next':case 'previous':return !!after.item?.uri&&!!before.item?.uri&&before.item.uri!==after.item.uri
  case 'volume':return after.device?.volume_percent===Number(value)
  case 'transfer':case 'start':return after.device?.id===value
  case 'track':return after.item?.uri===value
  case 'tracks':return after.item?.uri==='spotify:track:'+value.slice(0,22)
  case 'albumtrack':return after.context?.uri==='spotify:album:'+value.split(':')[0]
  case 'playlist':return after.context?.uri===value
  case 'seek':return Number.isFinite(position)&&Math.abs(position-Number(value))<2500
  default:return false
 }
}
async function command(action,value,device){
 if(pending)return
 if(!device&&updated&&!state.device&&['play','track','playlist','position','albumtrack','tracks'].includes(action)){
  return startHere(id=>action==='play'?command('start',id):command(action,value,id))
 }
 pending=true
 if(await speakerMissing(action,value,device)){pending=false;return askSpeaker(()=>command(action,value,device))}
 const before=state
 try{
  await api(action,value,'POST',device)
  // Spotify can take a moment to report a new output.
  if(device||action==='start')setTimeout(sync,1800)
  if(action==='save')likes.add(value)
  if(action==='remove')likes.delete(value)
  await new Promise(resolve=>setTimeout(resolve,450))
 }catch(e){
  let confirmed=false
  if(!e.status||e.status>=500){
   await new Promise(resolve=>setTimeout(resolve,800))
   try{
    if(action==='save'||action==='remove'){
     const [liked]=await api('liked',value)
     confirmed=liked===(action==='save')
     if(liked)likes.add(value)
     else likes.delete(value)
    }else confirmed=observed(action,value,before,await api('player'))
   }catch{}
  }
  if(!confirmed)notice(e.message)
 }finally{pending=false;sync()}
}
function fmt(t){return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
function tickLive(){
 const input=q('main input')
 if(input.matches(':active'))return
 const duration=Math.max(1,Math.floor((state.item?.duration_ms||0)/1000))
 const t=Math.min(duration,Math.floor(((state.progress_ms||0)+(playing?Date.now()-updated:0))/1000))
 input.max=duration;input.value=t
 q('#pos,#timeline time').textContent=fmt(t)
 q('#end,#timeline time:last-child').textContent=state.item?fmt(duration):'0:00'
 if(theme==='aurora')fill(input)
 else document.querySelectorAll('#timeline i').forEach((b,i)=>b.classList.toggle('on',i<71*t/duration))
}
function display(){
 updateShuffle()
 const {item,device:output}=state
 const artist=item?.artists?.map(a=>a.name).join(', ')||item?.show?.name||(!updated?'Un momento…':output?'Abre Playlists o Buscar':'Toca reproducir para escuchar aquí')
 playing=!!state.is_playing
 volume=output?.volume_percent??0
 const title=item?.name||(!updated?'Conectando':output?'Elige una canción':'Todo listo')
 q('h1').textContent=title
 q('main section '+(theme==='pulso'?'strong':'p')).textContent=artist
 const fav=q('#star,#like')
 fav.disabled=!currentUri
 fav.setAttribute('aria-pressed',likes.has(currentUri))
 const name=!output?'Salida':output.id===stationDevice?stationName.replace('Esta ',''):output.name
 document.querySelectorAll('#back,#forward').forEach(b=>b.disabled=!output)
 q('main input').disabled=!item
 q('#source,#device').textContent=name+' ▾'
 const fixed=!output||output.supports_volume===false||output.volume_percent==null
 document.querySelectorAll('#minus,#plus,#vol,#mute').forEach(b=>b.disabled=fixed)
 if(theme==='pulso'){
 q('h1').style.fontSize=title.length>15?'36px':title.length>9?'54px':'78px'
 q('#count').textContent='SPOTIFY  /  '+(!updated?'CONECTANDO':!output?'CUENTA VINCULADA':playing?'EN CURSO':'EN PAUSA')
 q('#star').textContent=likes.has(currentUri)?'★':'☆'
 q('#go').textContent=playing?'Ⅱ  PAUSAR':'▶  REPRODUCIR'
 q('nav').replaceChildren()
 catalog.slice(0,3).forEach((entry,i)=>{
 const b=document.createElement('button')
 const n=document.createElement('span')
 n.textContent='0'+(i+1)
 b.append(n,entry.name)
 b.setAttribute('aria-pressed',entry.uri===state.context?.uri)
 b.onclick=()=>library(entry)
 q('nav').append(b)
 })
 }else{
 q('#mix').textContent=updated&&!output?'Cuenta vinculada':'Spotify'
 q('#play').setAttribute('aria-label',playing?'Pausar':'Reproducir')
 q('#play').innerHTML=icon(playing?'M5 4h5v16H5zm9 0h5v16h-5z':'M6 3 21 12 6 21Z')
 const image=item?.album?.images?.[0]?.url||item?.images?.[0]?.url
 q('.art').style.backgroundImage=image?.startsWith('https://i.scdn.co/')?'url("'+image+'")':''
 if(!q('#vol').matches(':active'))q('#vol').value=volume
 sound()
 }
 q('output').textContent=fixed?'—':volume+'%'
 tickLive()
 paintHome()
}
async function sync(){
 if(refreshing||pending||Date.now()<waitUntil)return
 refreshing=true
 try{
 const data=await api('player')
 if(pending)return
 connection('');updated=Date.now();state=data
 const uri=data.item?.uri?.startsWith('spotify:track:')?data.item.uri:null
 const changed=currentUri!==uri
 currentUri=uri
 display()
 if(changed&&uri){
 const [liked]=await api('liked',uri).catch(e=>{notice('Favoritos · '+e.message);return [likes.has(uri)]})
 if(liked)likes.add(uri)
 else likes.delete(uri)
 display()
 }
 }catch(e){connection('Reconectando · Toca para reintentar')}
 finally{refreshing=false}
}
async function devicesMenu(){
 const dialog=q('dialog')
 if(dialog.open)return
 dialog.className='outputs'
 dialog.setAttribute('aria-label','Salida de audio')
 dialog.innerHTML='<div class="outputs-head"><span>Salida de audio</span><button class="account">Cuenta Spotify</button><button class="dismiss">Cerrar</button></div><div class="outputs-list">Buscando dispositivos…</div>'
 const list=dialog.querySelector('.outputs-list')
 dialog.querySelector('.dismiss').onclick=()=>dialog.close()
 dialog.querySelector('.account').textContent='Bluetooth'
 dialog.querySelector('.account').onclick=()=>bluetoothMenu(dialog)
 const account=document.createElement('button')
 account.innerHTML='<span>Cuenta Spotify</span><small></small>'
 account.onclick=()=>location.assign('/spotify')
 const local=document.createElement('button')
 const here=!!stationDevice&&state.device?.id===stationDevice
 local.setAttribute('aria-pressed',here)
 local.innerHTML=icon('M3 4h18v12H3ZM8 19h8v2H8Z')+'<span></span><small></small>'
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
  if(!list.isConnected||!dialog.open||dialog.querySelector('.account').textContent!=='Bluetooth'||!status.isConnected)return
  status.remove()
  account.querySelector('small').textContent='✓ Vinculada'
  for(const entry of entries){
   const active=entry.is_active??(entry.id===state.device?.id)
   const b=document.createElement('button')
   b.setAttribute('aria-pressed',active)
   b.innerHTML=icon('M5 1h14v22H5ZM8 15a4 4 0 1 0 8 0 4 4 0 1 0-8 0M10 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0')+'<span></span><small></small>'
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
function addShuffle(){
 const b=document.createElement('button')
 b.id='shuffle'
 b.setAttribute('aria-label','Reproducción aleatoria')
 b.innerHTML='<svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path fill="none" d="M3 6h2c3 0 4 2 5 3M14 15c1 2 2 3 5 3h2m-3-3 3 3-3 3M3 18h2C11 18 12 6 18 6h3m-3-3 3 3-3 3"/></svg><span></span>'
 b.onclick=async()=>{
  if(pending||b.disabled)return
  const target=!state.shuffle_state
  b.disabled=true
  await command('shuffle',String(target))
  if(state.shuffle_state!==target){
   await new Promise(resolve=>setTimeout(resolve,900))
   await sync()
  }
  updateShuffle()
 }
 if(theme==='pulso')q('footer').prepend(b)
 else q('#like').before(b)
}
function updateShuffle(){
 const b=q('#shuffle')
 const active=state.shuffle_state===true
 const blocked=!state.device||state.device.is_restricted||typeof state.shuffle_state!=='boolean'||state.actions?.disallows?.toggling_shuffle
 b.disabled=!!blocked||pending
 b.setAttribute('aria-pressed',active)
 b.querySelector('span').textContent=blocked?'N/D':active?'Sí':'No'
 b.title=blocked?'Aleatorio no disponible en esta salida':(active?'Desactivar':'Activar')+' reproducción aleatoria'
}
function bindLive(){
 addShuffle()
 document.body.classList.add('live')
 const find=document.createElement('button')
 find.className='find-music'
 find.textContent='Buscar'
 find.onclick=()=>library(null,true)
 q('.theme').after(find)
 q('#back').onclick=()=>command('previous')
 q('#forward').onclick=()=>command('next')
 q('#go,#play').onclick=()=>command(playing?'pause':'play')
 q('#star,#like').onclick=()=>command(likes.has(currentUri)?'remove':'save',currentUri)
 q('#source,#device').onclick=devicesMenu
 const seek=q('main input')
 seek.oninput=null
 seek.onchange=()=>command('seek',seek.value*1000)
 if(theme==='pulso'){
 const button=document.createElement('button')
 button.textContent='PLAYLISTS  ↗'
 button.onclick=()=>library()
 q('aside h2').replaceChildren(button)
 q('#plus').onclick=()=>command('volume',Math.min(100,volume+5))
 q('#minus').onclick=()=>command('volume',Math.max(0,volume-5))
 }else{
 q('#lists').onclick=()=>library()
 q('#vol').onchange=e=>command('volume',e.target.value)
 q('#mute').onclick=()=>command('volume',volume?0:lastVolume)
 }
 const house=q('.gear')
 house.setAttribute('aria-label','Inicio')
 house.innerHTML=glyph(glyphs.house)
 house.onclick=()=>showHome()
 display()
 if(homeView)showHome(homeView)
}
function startLive(){
 loadWeather()
 connection('Conectando con Spotify…')
 sync().then(()=>playlists()).catch(e=>notice(e.message))
 setInterval(()=>{if(!document.hidden)sync()},6000)
 setInterval(tickLive,1000)
 setInterval(watchSpeaker,5000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
}




