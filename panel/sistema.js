// Estado del equipo en Inicio y su detalle.
let machine=null
const size=n=>n>=1e11?Math.round(n/1e9)+' GB':(n/1e9).toFixed(1).replace('.',',')+' GB'
async function loadMachine(){
 try{
  machine=live?await fetch('/system',{signal:AbortSignal.timeout(6000)}).then(r=>r.ok?r.json():null):{cpu:18,temp:56,ram:{total:4e9,used:1.1e9},disk:{total:62e9,free:52e9},uptime:93600,power:{}}
 }catch{machine=null}
 paintMachine()
}
const alarm=m=>m.power?.low?'Energía baja':m.temp>=80?'Muy caliente':m.power?.slow?'Velocidad limitada':''
function paintMachine(){
 const strip=document.querySelector('.h-sys')
 if(!strip)return
 strip.hidden=!machine
 if(!machine)return
 const parts=[['CPU',machine.cpu+'%'],...(machine.temp==null?[]:[['Temp.',machine.temp+'°']]),['RAM',Math.round(machine.ram.used/machine.ram.total*100)+'%']]
 const text=alarm(machine)
 put(strip,parts.map(([k,v])=>'<span><small>'+k+'</small><b>'+v+'</b></span>').join('')+(text?'<em>⚠ '+text+'</em>':''))
 strip.setAttribute('aria-label','Estado del equipo: '+parts.map(p=>p.join(' ')).join(', ')+(text?', '+text:''))
}
function machineMenu(){
 const box=document.createElement('dialog')
 box.className='preferences machine'
 box.innerHTML='<div><strong>Estado del equipo</strong><button>Cerrar</button></div><section></section>'
 function paint(){
  const m=machine
  if(!m)return put(box.lastChild,'Sin datos del equipo.')
  const p=m.power,hours=Math.floor(m.uptime/3600),days=Math.floor(hours/24)
  const rows=[
   ['Procesador',m.cpu+'%',m.cpu],
   m.temp!=null&&['Temperatura',m.temp+' °C'+(m.temp>=80?' · Muy caliente':''),m.temp],
   ['Memoria',size(m.ram.used)+' de '+size(m.ram.total),m.ram.used/m.ram.total*100],
   m.disk&&['Disco',size(m.disk.free)+' libres de '+size(m.disk.total),(1-m.disk.free/m.disk.total)*100],
   p&&['Alimentación',p.low?'Voltaje bajo ahora':p.slow?'Velocidad limitada ahora':p.wasLow?'Hubo voltaje bajo desde que encendió':p.wasSlow?'Hubo velocidad limitada desde que encendió':'Sin problemas'],
   ['Encendida hace',days?days+' d '+hours%24+' h':hours?hours+' h '+Math.floor(m.uptime%3600/60)+' min':Math.floor(m.uptime/60)+' min']
  ].filter(Boolean)
  put(box.lastChild,rows.map(([k,v,n])=>'<div><span>'+k+'</span><b>'+v+'</b>'+(n==null?'':'<i style="--n:'+Math.min(100,Math.round(n))+'%"></i>')+'</div>').join(''))
 }
 const timer=setInterval(()=>loadMachine().then(paint),2000)
 box.querySelector('button').onclick=()=>box.close()
 box.onclose=()=>{clearInterval(timer);resetIdle();box.remove()}
 document.body.append(box)
 paint();box.showModal()
}
// Solo se mide con Inicio a la vista.
setInterval(()=>{if(!document.hidden&&document.querySelector('.h-sys')&&!document.querySelector('.library,.ambient,dialog[open]'))loadMachine()},5000)
