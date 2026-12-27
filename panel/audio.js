let stationPlayer,stationDevice
const stationName=/Linux/.test(navigator.platform)?'Esta Raspberry':'Este equipo'
let withoutSpeaker=false
// Only blocks when a paired speaker exists but is offline.
async function speakerMissing(action,value,device){
 if(prefs.wired)return false
 if(source==='local'){if(!live||!['play','next','previous','pick','jump'].includes(action))return false}
 const starts=['play','next','previous',...starters].includes(action)&&(device||state.device?.id)===stationDevice
 if(source!=='local'&&(!stationDevice||!(starts||(['transfer','start'].includes(action)&&value===stationDevice))))return false
 try{
  const r=await fetch('/bluetooth/list',{method:'POST',signal:AbortSignal.timeout(4000)})
  if(!r.ok)return false
  const {devices=[]}=await r.json()
  if(devices.some(d=>d.connected)){withoutSpeaker=false;return false}
  return !withoutSpeaker&&devices.some(d=>d.paired)
 }catch{return false}
}
function askSpeaker(resume,text){
 q('dialog').close()
 devicesMenu(true)
 bluetoothMenu(q('dialog'),resume,text)
}
let watching=false
async function watchSpeaker(){
 const idle=()=>document.hidden||pending||!playing||q('dialog').open||source!=='local'&&(!stationDevice||state.device?.id!==stationDevice)
 if(watching||withoutSpeaker||prefs.wired||idle())return
 watching=true
 try{
  if(!await speakerMissing('play')||idle())return
  await command('pause')
  askSpeaker(()=>command('play'),'Se desconectó el parlante y la música quedó en pausa.')
 }finally{watching=false}
}
// Cierra Spotify en la Pi: suelta el audio y la memoria. Se prepara de nuevo al reproducir.
async function releaseStation(){
 const player=stationPlayer
 if(!player)return
 const here=stationDevice&&state.device?.id===stationDevice
 stationPlayer=null;stationDevice=null
 try{await Promise.race([player.pause(),pause(1500)])}catch{}
 player.disconnect()
 if(here&&source!=='local'){state={...state,is_playing:false};display()}
}
// Runs the pending action here when Spotify has no active output.
function startHere(run){
 q('dialog').close()
 devicesMenu()
 stationAudio(q('dialog'),run)
}
async function stationAudio(dialog,run=id=>command('transfer',id)){
 const list=dialog.querySelector('.outputs-list')
 list.textContent='Preparando Spotify en '+stationName.toLowerCase()+'…'
 async function token(){
  const r=await fetch('/audio-token',{method:'POST'})
  if(r.status===403)throw Error('scope')
  if(!r.ok)throw Error('token')
  return (await r.json()).access
 }
 function error(message){
  list.textContent=message
  if(stationPlayer){stationPlayer.disconnect();stationPlayer=null}
  stationDevice=null
 }
 try{
  if(stationDevice){dialog.close();return run(stationDevice)}
  await token()
  if(!window.Spotify)await new Promise((resolve,reject)=>{
   window.onSpotifyWebPlaybackSDKReady=resolve
   const tag=document.createElement('script')
   tag.src='https://sdk.scdn.co/spotify-player.js'
   tag.onerror=reject
   document.head.append(tag)
   setTimeout(()=>reject(Error('timeout')),15000)
  })
  stationPlayer?.disconnect()
  const player=new Spotify.Player({name:'Home Station',volume:0.3,getOAuthToken:cb=>token().then(cb).catch(()=>error('Vuelve a autorizar Spotify.'))})
  stationPlayer=player
  let grace
  const fail=message=>{
   clearTimeout(grace);clearTimeout(limit)
   if(stationPlayer===player)error(message)
  }
  const limit=setTimeout(()=>fail('Spotify tardó demasiado en responder. Vuelve a elegir '+stationName+'.'),20000)
  player.addListener('ready',({device_id})=>{
   if(stationPlayer!==player)return
   clearTimeout(grace);clearTimeout(limit)
   stationDevice=device_id
   if(dialog.open&&list.isConnected){dialog.close();run(device_id)}
  })
  player.addListener('not_ready',()=>{stationDevice=null})
  const failures={initialization_error:'Chromium no pudo iniciar el audio de Spotify.',authentication_error:'Spotify no aceptó la sesión. Vuelve a autorizar desde Cuenta Spotify.',account_error:'Spotify no pudo confirmar tu cuenta Premium. Vuelve a intentarlo.'}
  for(const [event,text] of Object.entries(failures)){
   player.addListener(event,e=>{
    console.warn('Spotify SDK',event,e?.message)
    if(stationPlayer!==player)return
    if(stationDevice)return notice(text)
    // Transient errors can precede ready.
    clearTimeout(grace)
    grace=setTimeout(()=>fail(text),6000)
   })
  }
  // Si la música parte desde el celular, también se detienen los archivos locales.
  player.addListener('player_state_changed',now=>{
   if(!now||now.paused)return
   if(source==='local'){if(playing)command('pause')}
   else hush()
  })
  player.addListener('autoplay_failed',()=>notice('Pulsa reproducir para iniciar el audio.'))
  if(!await player.connect())fail('No se pudo registrar Home Station en Spotify Connect.')
 }catch(e){
  if(e.message!=='scope')return error('No se pudo cargar el reproductor de Spotify.')
  list.textContent='Autoriza el permiso de reproducción local y vuelve a elegir esta opción.'
  const button=document.createElement('button')
  button.textContent='Autorizar Spotify'
  button.onclick=()=>location.assign('/spotify?audio=1')
  list.append(button)
 }
}
function bluetoothMenu(dialog,resume,text='El parlante no está conectado. Enciéndelo y conéctalo para reproducir.'){
 dialog.querySelector('.outputs-head span').textContent=source==='local'?'Salida de audio':'Parlantes'
 dialog.classList.add('wide')
 const back=dialog.querySelector('.account')
 back.textContent='Volver'
 back.onclick=()=>{dialog.close();devicesMenu()}
 back.hidden=source==='local'
 const list=dialog.querySelector('.outputs-list')
 list.replaceChildren()
 const message=document.createElement('div')
 list.append(message)
 function button(label,fn){
  const b=document.createElement('button')
  b.textContent=label;b.onclick=fn;list.append(b)
 }
 // Salidas con cable. Al elegir una, el panel deja de pedir el parlante Bluetooth.
 async function wired(){
  try{
   const r=await fetch('/output/list',{method:'POST',signal:AbortSignal.timeout(9000)})
   if(!r.ok)return
   for(const s of (await r.json()).outputs){
    button((prefs.wired===s.name&&s.current?'✓ En uso · ':'Usar · ')+s.label,async()=>{
     message.textContent='Cambiando la salida…'
     const r=await fetch('/output/use?id='+encodeURIComponent(s.name),{method:'POST'}).catch(()=>null)
     const data=r?.ok?await r.json():{}
     if(!data.outputs?.some(o=>o.name===s.name&&o.current))return message.textContent=data.message||'No se pudo cambiar la salida.'
     prefs.wired=s.name;remember()
     if(resume){dialog.close();return resume()}
     await run('list')
     message.textContent=data.message
    })
   }
  }catch{}
 }
 async function run(action,id=''){
  list.replaceChildren(message)
  message.textContent=action==='scan'?'Buscando durante 8 segundos…':'Consultando Bluetooth…'
  try{
   if(action==='connect'){prefs.wired=null;remember()}
   const r=await fetch('/bluetooth/'+action+'?id='+encodeURIComponent(id),{method:'POST'})
   if(!r.ok)throw Error()
   const {devices=[],message:result}=await r.json()
   message.textContent=result||(devices.length?'Elige un parlante o busca otro.':action==='scan'?'No se encontraron parlantes. Pon el parlante en modo emparejamiento y busca de nuevo.':'Pulsa Bluetooth en el JBL y luego Buscar.')
   if(resume&&devices.some(d=>d.connected)){dialog.close();return resume()}
   if(resume&&!result)message.textContent=text
   for(const d of devices){
    button((d.connected?'Usar · ':d.paired?'Conectar · ':'Vincular · ')+d.name,()=>run('connect',d.id))
    if(d.connected)button('Desconectar · '+d.name,()=>run('disconnect',d.id))
   }
  }catch{message.textContent='Bluetooth disponible en la Raspberry.'}
  await wired()
  button('Buscar parlantes',()=>run('scan'))
  if(resume)button('Reproducir sin Bluetooth',()=>{withoutSpeaker=true;dialog.close();resume()})
  else if(source==='spotify')button('Reproducir en '+stationName.toLowerCase(),()=>stationAudio(dialog))
 }
 run('list')
}
