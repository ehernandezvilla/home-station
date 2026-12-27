const el=s=>document.querySelector(s)
const msg=el('p')
const login=document.forms[0],logout=document.forms[1]
const confirmButton=el('#confirm')
el('#reload').onclick=()=>location.reload()
el('#renew').onclick=()=>location.reload()
async function post(action,number=''){
 const r=await fetch('/pair/'+action,{method:'POST',headers:{'X-Confirm':number}})
 if(!r.ok)throw Error()
 return r.json()
}
function expired(){
 el('section').hidden=true
 confirmButton.hidden=true
 msg.textContent='El código venció o se canceló la autorización. Solicita uno nuevo.'
}
async function start(){
 const pair=await post('start')
 el('#reload').hidden=true
 el('#renew').hidden=false
 el('section').hidden=false
 el('strong').textContent=pair.pin
 el('#direction').textContent='En el PC con el túnel activo, abre'
 msg.textContent=pair.qr?'Escanea el QR o introduce el código desde el PC.':'Introduce este código desde tu PC o inicia sesión aquí.'
 if(pair.qr){
  el('img').src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(pair.qr)
  el('img').hidden=false
 }
 async function poll(){
  try{
   const s=await post('status')
   if(s.failed)return expired()
   el('small').textContent='Vence en '+Math.floor(s.remaining/60)+':'+String(s.remaining%60).padStart(2,'0')
   if(s.started){
    el('img').hidden=true
    el('code').hidden=true
    login.hidden=true
    el('#direction').textContent=s.confirm?'Número de confirmación':'Esperando autorización en Spotify…'
    el('strong').textContent=s.confirm||''
    msg.textContent=s.confirm?'Confirma solo si ambos números coinciden.':'Termina el inicio de sesión en el otro dispositivo.'
   }
   if(s.confirm){
    confirmButton.hidden=false
    confirmButton.onclick=async()=>{
     confirmButton.disabled=true
     try{await post('confirm',s.confirm);location.replace('/')}catch{expired()}
    }
   }
   setTimeout(poll,1500)
  }catch{expired()}
 }
 poll()
}
// Los archivos locales no necesitan cuenta ni internet.
fetch('/music/player').then(r=>{el('#local').hidden=!r.ok}).catch(()=>{})
async function check(){
 try{
  const r=await fetch('/status')
  if(!r.ok)throw Error()
  const data=await r.json()
  login.hidden=!!data.connected
  logout.hidden=!(data.connected||data.error)
  const grant={'?audio=1':['Activar audio local','Autoriza Spotify para reproducir en esta Raspberry.'],'?permisos=1':['Activar funciones nuevas','Autoriza tus artistas, lo que escuchas y agregar canciones a tus playlists.'],'?renovar=1':['Renovar la autorización','Autoriza de nuevo para sumar otros 180 días.']}[location.search]
  if(data.connected&&grant){
   login.hidden=false
   el('#open').hidden=false
   el('h1').textContent=grant[0]
   if(data.pairing)await start()
   msg.textContent=grant[1]
   return
  }
  if(data.connected){
   el('h1').textContent='Spotify conectado'
   el('#open').hidden=false
   msg.textContent=data.device||'Inicia la reproducción en un dispositivo Spotify Connect.'
   return
  }
  if(data.error){msg.textContent='Spotify respondió con el código '+data.error+'. Vuelve a conectar.';return}
  if(!data.configured){msg.textContent='Revisa el Client ID y la dirección de retorno en .env.';return}
  msg.textContent='Autoriza la reproducción, tus playlists y favoritos.'
  if(data.pairing)await start()
  const reason=new URLSearchParams(location.search).get('error')
  if(reason)msg.textContent='No se completó la autorización ('+reason.slice(0,32)+'). Vuelve a intentarlo.'
 }catch{msg.textContent='No se pudo consultar el servidor. Pulsa Actualizar.'}
}
check()
