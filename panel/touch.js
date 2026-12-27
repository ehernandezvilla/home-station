const prefs={minutes:0,keyboard:true}
try{Object.assign(prefs,JSON.parse(localStorage.getItem('station.touch')||'{}'))}catch{}
function remember(){
 try{localStorage.setItem('station.touch',JSON.stringify(prefs))}catch{}
}
let idleSince=Date.now()
function resetIdle(){idleSince=Date.now()}
for(const event of ['pointerdown','keydown','input'])document.addEventListener(event,resetIdle,true)
function ambient(){
 if(document.querySelector('dialog[open],.ambient,.library'))return
 const view=document.createElement('dialog')
 view.className='ambient'
 view.innerHTML='<button aria-label="Volver al reproductor"><span></span><strong></strong><span>Toca para volver</span></button>'
 document.body.append(view)
 function update(){
  const now=new Date()
  view.firstChild.firstChild.textContent=now.toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long'})
  view.querySelector('strong').textContent=now.toTimeString().slice(0,5)
 }
 update()
 const timer=setInterval(update,1000)
 view.onclick=()=>view.close()
 view.onclose=()=>{resetIdle();clearInterval(timer);view.remove()}
 view.showModal()
}
setInterval(()=>{
 if(!document.hidden&&prefs.minutes&&Date.now()-idleSince>=prefs.minutes*60000)ambient()
},1000)
function settings(){
 const box=document.createElement('dialog')
 box.className='preferences'
 box.innerHTML='<div><strong>Ajustes</strong><button>Cerrar</button></div><p>Mostrar reloj tras inactividad</p><div class="timeout"></div><div><span>Teclado en pantalla</span><button class="kbd"></button></div><div><button class="now">Ver reloj</button><button class="project">Tablero ↗</button></div>'
 document.body.append(box)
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
 box.querySelector('.project').onclick=()=>location.assign('kanban.html')
 box.onclose=()=>{resetIdle();box.remove()}
 paint();box.showModal()
}
function addSettings(){
 const gear=document.createElement('button')
 gear.className='gear'
 gear.setAttribute('aria-label','Ajustes')
 gear.textContent='⚙'
 gear.onclick=settings
 document.querySelector('.theme').after(gear)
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
window.addEventListener('offline',()=>{if(live)connection('Sin red · Reconectando…')})

