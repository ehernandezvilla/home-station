const prefs={minutes:0,keyboard:true}
try{Object.assign(prefs,JSON.parse(localStorage.getItem('station.touch')||'{}'))}catch{}
function remember(){
 try{localStorage.setItem('station.touch',JSON.stringify(prefs))}catch{}
}
let idleSince=Date.now()
function resetIdle(){idleSince=Date.now()}
for(const event of ['pointerdown','keydown','input'])document.addEventListener(event,resetIdle,true)
setInterval(()=>{
 if(!document.hidden&&prefs.minutes&&Date.now()-idleSince>=prefs.minutes*60000)ambient()
},1000)
// Táctil resistivo: marca el botón al instante, ignora rebotes y perdona al dedo que resbala.
let press=null,last=null,lifted=0,bounce=false,forged=0
const unmark=()=>document.querySelectorAll('button.tap').forEach(b=>b.classList.remove('tap'))
document.addEventListener('pointerdown',event=>{
 const b=event.target.closest?.('button')
 bounce=Date.now()-lifted<90&&!!last?.b.contains(event.target)
 press=b&&!b.disabled&&!bounce?{b,x:event.clientX,y:event.clientY,clicked:false}:null
 unmark()
 if(press)b.classList.add('tap')
},true)
document.addEventListener('pointerup',event=>{
 const p=press
 press=null
 lifted=Date.now()
 setTimeout(unmark,140)
 if(!p||Math.hypot(event.clientX-p.x,event.clientY-p.y)>36)return
 setTimeout(()=>{
  if(!p.clicked&&p.b.isConnected&&!p.b.disabled){forged=Date.now();p.b.click()}
 },60)
 last=p
},true)
document.addEventListener('pointercancel',()=>{press=null;unmark()},true)
document.addEventListener('click',event=>{
 if(!event.isTrusted||!event.detail)return
 if(bounce||Date.now()-forged<150){event.preventDefault();event.stopImmediatePropagation();return}
 if(last?.b.contains(event.target))last.clicked=true
},true)
document.addEventListener('contextmenu',event=>event.preventDefault())
function settings(){
 const box=document.createElement('dialog')
 box.className='preferences'
 box.innerHTML='<div><strong>Ajustes</strong><button>Cerrar</button></div><p>Mostrar reloj tras inactividad</p><div class="timeout"></div><div><span>Teclado en pantalla</span><button class="kbd"></button></div><div><button class="now">Ver reloj</button><button class="backdrop">Fondo del reloj</button></div><div><button class="bt">Bluetooth</button><button class="sound">Salida de audio</button></div>'
 document.body.append(box)
 if(account?.until){
  const row=document.createElement('div'),text=document.createElement('span'),renew=document.createElement('button')
  text.textContent='Permiso de Spotify hasta el '+new Date(account.until).toLocaleDateString('es-CL',{day:'numeric',month:'long',year:'numeric'})
  renew.textContent='Renovar'
  renew.onclick=()=>location.assign('/spotify?renovar=1')
  row.append(text,renew)
  box.lastChild.before(row)
 }
 const keyboard=box.querySelector('.kbd')
 function paint(){
  keyboard.textContent=prefs.keyboard?'Activado':'Desactivado'
  keyboard.setAttribute('aria-pressed',prefs.keyboard)
  box.querySelectorAll('.timeout button').forEach(b=>b.setAttribute('aria-pressed',Number(b.value)===prefs.minutes))
 }
 for(const n of [0,1,5,15]){
  const b=document.createElement('button')
  b.textContent=n?n+' min':'Nunca'
  b.value=n
  b.onclick=()=>{prefs.minutes=n;remember();paint()}
  box.querySelector('.timeout').append(b)
 }
 keyboard.onclick=()=>{prefs.keyboard=!prefs.keyboard;remember();paint()}
 box.querySelector('button').onclick=()=>box.close()
 box.querySelector('.now').onclick=()=>{box.close();ambient()}
 box.querySelector('.bt').onclick=()=>{box.close();bluetoothView()}
 box.querySelector('.sound').onclick=()=>{box.close();devicesMenu(true);bluetoothMenu(q('dialog'))}
 box.querySelector('.backdrop').onclick=()=>{box.close();backdropMenu()}
 box.onclose=()=>{resetIdle();box.remove()}
 paint();box.showModal()
}
function touchInput(input,submit,auto=false){
 if(!prefs.keyboard)return
 input.inputMode='none'
 const parent=input.closest('.library')
 function show(){
  if(parent.querySelector('.keypad'))return
  const pad=document.createElement('div')
  pad.className='keypad'
  parent.append(pad)
  let symbols=false
  function press(key){
   if(key==='Listo'){pad.remove();input.blur();return}
   if(key==='Buscar'){pad.remove();submit();return}
   if(key==='123'||key==='ABC'){symbols=!symbols;draw();return}
   const start=input.selectionStart,end=input.selectionEnd
   if(key==='⌫')input.setRangeText('',start===end?Math.max(0,start-1):start,end,'end')
   else if(input.maxLength<0||input.value.length-end+start<input.maxLength)input.setRangeText(key==='Espacio'?' ':key,start,end,'end')
   input.dispatchEvent(new Event('input',{bubbles:true}))
   input.focus()
  }
  function draw(){
   pad.replaceChildren()
   const rows=symbols?['1234567890','áéíóúü&+-.',"@#?!/'()"]:['qwertyuiop','asdfghjklñ','zxcvbnm']
   for(const keys of [...rows,[symbols?'ABC':'123','Espacio','⌫',submit?'Buscar':'Listo']]){
    const row=document.createElement('div')
    for(const key of keys){
     const b=document.createElement('button')
     b.textContent=key
     b.onpointerdown=e=>e.preventDefault()
     b.onclick=()=>press(key)
     row.append(b)
    }
    pad.append(row)
   }
  }
  draw()
 }
 input.addEventListener('click',show)
 input.addEventListener('keydown',e=>{if(e.key==='Enter')parent.querySelector('.keypad')?.remove()})
 if(auto)show()
}
function connection(text){
 let bar=document.querySelector('.network')
 if(!text){bar?.remove();return}
 if(!bar){
  bar=document.createElement('button')
  bar.className='network'
  bar.onclick=()=>sync()
  document.body.append(bar)
 }
 bar.textContent=text
}
window.addEventListener('online',()=>{if(live)sync()})
window.addEventListener('offline',()=>{if(live&&source==='spotify')connection('Sin red · Reconectando…')})

