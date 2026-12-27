// Dispositivos Bluetooth para todas las apps: Ajustes los muestra todos y Juegos, solo mandos.
function bluetoothView(kind='all',onclose){
 const pad=kind==='pad',box=document.createElement('div'),parents=[...document.body.children].filter(el=>!el.inert)
 box.className='library local devices'
 box.setAttribute('role','dialog')
 box.setAttribute('aria-label',pad?'Mandos':'Bluetooth')
 parents.forEach(el=>el.inert=true)
 document.body.append(box)
 const [top,grid,foot]=['lib-top','lib-grid','lib-foot'].map(name=>{const el=document.createElement('div');el.className=name;box.append(el);return el})
 const types={speaker:'Audio',pad:'Mando',keyboard:'Teclado',mouse:'Mouse',phone:'Teléfono',other:'Dispositivo'}
 let version=0,page=0,devices=[],cable=[]
 const close=()=>{version++;box.remove();parents.forEach(el=>el.inert=false);resetIdle();onclose?.()}
 function node(tag,parent,text,cls){
  const el=document.createElement(tag)
  if(cls)el.className=cls
  if(text!=null)el.textContent=text
  parent.append(el)
  return el
 }
 function button(parent,text,fn,cls){const b=node('button',parent,text,cls);b.onclick=fn;return b}
 function reset(title,previous){
  for(const el of [top,grid,foot])el.replaceChildren()
  if(previous)button(top,'‹  Volver',previous)
  node('span',top,title,'lib-title')
  button(top,'Cerrar',close,'lib-main')
  return ++version
 }
 async function ask(action,id=''){
  if(!live)return {devices:[{id:'a',name:'Parlante de ejemplo',type:'speaker',paired:true,connected:true,battery:80},{id:'b',name:'Mando de ejemplo',type:'pad',paired:true,connected:false}].filter(d=>!pad||d.type==='pad')}
  const r=await fetch('/bluetooth/'+action+'?kind='+kind+'&id='+encodeURIComponent(id),{method:'POST',signal:AbortSignal.timeout(60000)})
  if(!r.ok)throw Error()
  return r.json()
 }
 const status=d=>d.connected?'Conectado'+(d.battery==null?'':' · Batería '+d.battery+'%'):d.paired?'Vinculado, sin conexión':'Toca para vincular'
 async function run(action,id){
  const token=reset(pad?'Mandos':'Bluetooth')
  grid.textContent={scan:'Buscando durante 8 segundos. Deja el dispositivo en modo emparejamiento…',connect:'Conectando…',disconnect:'Desconectando…',forget:'Olvidando…'}[action]||'Consultando Bluetooth…'
  try{
   const target=devices.find(d=>d.id===id),data=await ask(action,id)
   if(token!==version)return
   // Un parlante elegido aquí reemplaza la salida con cable.
   if(action==='connect'&&target?.type==='speaker'&&data.devices?.some(d=>d.id===id&&d.connected)){prefs.wired=null;remember()}
   devices=data.devices||devices
   cable=live?(await gamesApi().catch(()=>({pads:[]}))).pads.filter(name=>!devices.some(d=>d.connected&&d.name===name)):[]
   if(token!==version)return
   if(data.message)notice(data.message)
   list(!data.devices&&!devices.length?data.message:'')
  }catch{
   if(token!==version)return
   list('Bluetooth disponible en la Raspberry.')
  }
 }
 // Con la lista a la vista, sigue los cambios de conexión.
 async function follow(token){
  while(live&&token===version){
   await pause(4000)
   if(token!==version||document.hidden)continue
   const data=await ask('list').catch(()=>null)
   if(token!==version)return
   if(data?.devices&&JSON.stringify(data.devices)!==JSON.stringify(devices)){devices=data.devices;return list()}
  }
 }
 function list(text){
  follow(reset(pad?'Mandos':'Bluetooth'))
  const count=Math.max(1,Math.ceil(devices.length/6))
  page=Math.min(page,count-1)
  for(const d of devices.slice(page*6,page*6+6)){
   const b=button(grid,'',()=>d.paired||d.connected?detail(d):run('connect',d.id),'lib-row')
   node('span',b,types[d.type]?.[0]||'B','lib-tile')
   const info=node('span',b,null,'lib-info')
   node('span',info,d.name);node('span',info,(pad?'':types[d.type]+' · ')+status(d))
   node('span',b,'›','lib-arrow')
  }
  if(!devices.length)grid.textContent=text||(pad?'Pon el mando en modo emparejamiento y toca Buscar.':'Pon el dispositivo en modo emparejamiento y toca Buscar.')
  if(count>1)button(foot,'‹',()=>{page--;list()}).disabled=!page
  button(foot,'Buscar',()=>{page=0;run('scan')},'lib-main')
  if(cable.length)node('span',foot,'Por USB: '+cable.join(', '),'g-pad')
  if(count>1)button(foot,'›',()=>{page++;list()}).disabled=page+1>=count
 }
 function detail(d){
  reset(d.name,()=>list())
  grid.textContent=(types[d.type]||'Dispositivo')+' · '+status(d)
  button(foot,d.connected?'Desconectar':'Conectar',()=>run(d.connected?'disconnect':'connect',d.id),'lib-main')
  if(d.connected&&d.type==='speaker')button(foot,'Usar para el sonido',()=>run('connect',d.id))
  if(d.paired)button(foot,'Olvidar',e=>{
   if(e.currentTarget.dataset.sure)return run('forget',d.id)
   e.currentTarget.dataset.sure=1;e.currentTarget.textContent='Toca otra vez para olvidar'
  })
 }
 box.onkeydown=e=>{if(e.key==='Escape')close()}
 box.tabIndex=-1;box.focus()
 run('list')
}
