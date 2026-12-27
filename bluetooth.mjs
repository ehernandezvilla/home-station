import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {setTimeout as delay} from 'node:timers/promises'
const run=promisify(execFile)
const exec=async(name,...args)=>(await run(name,args,{timeout:24000,maxBuffer:8*1024*1024,env:{...process.env,LC_ALL:'C'}})).stdout
const bt=(...args)=>exec('/usr/bin/bluetoothctl',...args)
const address=/^(?:[0-9A-F]{2}:){5}[0-9A-F]{2}$/
let busy=false
// Tipo según el icono que informa BlueZ; si falta, por servicios o nombre.
export function type(info,name){
 const icon=/Icon: (\S+)/.exec(info)?.[1]||''
 if(icon==='input-gaming'||/gamepad|controller|joy-con|8bitdo|dualsense/i.test(name))return 'pad'
 if(/^audio-/.test(icon)||/0000110b-|00001108-/i.test(info)||/^JBL/i.test(name))return 'speaker'
 return {'input-keyboard':'keyboard','input-mouse':'mouse',phone:'phone'}[icon]||'other'
}
// kind: «pad» para mandos, «all» para todo. Sin él, parlantes.
async function find(kind){
 const entries=(await bt('devices')).split('\n').map(line=>line.match(/^Device ([A-F0-9:]+) (.+)$/)).filter(m=>m&&address.test(m[1]))
 const devices=[]
 for(const [,id,name] of entries.slice(0,60)){
  const info=await bt('info',id).catch(()=>'')
  const t=type(info,name),paired=info.includes('Paired: yes'),connected=info.includes('Connected: yes')
  // En la lista completa se omiten los equipos cercanos que no dicen su nombre.
  if(kind==='all'?!paired&&/^(?:[0-9A-F]{2}[-:]){5}[0-9A-F]{2}$/i.test(name):t!==(kind||'speaker'))continue
  const battery=/Battery Percentage: 0x[0-9a-f]+ \((\d+)\)/i.exec(info)?.[1]
  devices.push({id,name,type:t,paired,connected,battery:battery?Number(battery):null})
 }
 return devices.sort((a,b)=>Number(b.connected)-Number(a.connected)||Number(b.paired)-Number(a.paired)||Number(/^JBL/i.test(b.name))-Number(/^JBL/i.test(a.name)))
}
async function route(id){
 const prefix='bluez_output.'+id.replaceAll(':','_')
 for(let i=0;i<12;i++){
  const sink=JSON.parse(await exec('/usr/bin/pw-dump')).find(n=>{
   const p=n.info?.props
   return p?.['media.class']==='Audio/Sink'&&(p['node.name']?.startsWith(prefix)||p['api.bluez5.address']===id)
  })
  if(sink&&Number.isInteger(sink.id)){
   await exec('/usr/bin/wpctl','set-default',String(sink.id))
   return
  }
  await delay(500)
 }
 throw Error('sink')
}
export async function bluetooth(action,id,kind){
 const speakers=()=>find(kind)
 let pad=kind==='pad',other=kind==='all'
 if(busy)return {message:'Ya hay una operación Bluetooth en curso.'}
 busy=true
 try{
  if(!/Powered: yes/.test(await bt('show')))return {message:'Activa Bluetooth en la Raspberry.'}
  if(action==='scan')await bt('--timeout','8','scan','on').catch(e=>{if(e.killed)throw e})
  const devices=await speakers()
  if(['list','scan'].includes(action))return {devices}
  const target=devices.find(d=>d.id===id)
  if(!target||!['connect','disconnect','forget'].includes(action))return {message:other?'Busca el dispositivo de nuevo.':pad?'Busca el mando de nuevo.':'Busca el parlante de nuevo.'}
  pad=target.type==='pad';other=!pad&&target.type!=='speaker'
  if(action==='forget'){
   await bt('remove',id)
   return {devices:await speakers(),message:target.name+' se olvidó.'}
  }
  if(action==='disconnect')await bt('--timeout','10','disconnect',id)
  else{
   if(!target.paired)await bt('--agent','NoInputNoOutput','--timeout','18','pair',id)
   // Un mando o teclado de confianza se reconecta solo al encenderlo.
   if(pad||other)await bt('trust',id)
   if(!(await bt('info',id)).includes('Connected: yes'))await bt('--timeout','15','connect',id)
   if(!pad&&!other)await route(id)
   // Algunos mandos se conectan y se caen al instante.
   else{
    await delay(4000)
    if(!(await bt('info',id)).includes('Connected: yes'))return {devices:await speakers(),message:(pad?'El mando':'El dispositivo')+' se vinculó, pero se desconectó. Apágalo y enciéndelo de nuevo.'}
   }
  }
  return {devices:await speakers(),message:other?action==='connect'?'Dispositivo conectado.':'Dispositivo desconectado.':pad?action==='connect'?'Mando conectado.':'Mando desconectado.':action==='connect'?'Salida de la Pi seleccionada.':'Parlante desconectado.'}
 }catch(e){
  return {message:e.message==='sink'?'Bluetooth conectado, pero no apareció la salida de audio. Vuelve a elegir el JBL.':other?'No se pudo conectar. Pon el dispositivo en modo emparejamiento y busca de nuevo.':pad?'No se pudo conectar. Pon el mando en modo emparejamiento y busca de nuevo.':'No se pudo completar la operación. Activa el emparejamiento del JBL y desconéctalo de otros equipos.'}
 }finally{busy=false}
}
