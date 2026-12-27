// Salidas de audio con cable de la Pi: 3,5 mm, HDMI o USB. Las de Bluetooth están en bluetooth.mjs.
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
const exec=async(name,...args)=>(await promisify(execFile)(name,args,{timeout:8000,maxBuffer:8*1024*1024})).stdout
export function sinks(dump){
 let current=''
 for(const n of dump)for(const m of n.metadata||[])if(m.key==='default.audio.sink')current=m.value?.name||''
 return dump.flatMap(n=>{
  const p=n.info?.props,name=p?.['node.name']
  if(p?.['media.class']!=='Audio/Sink'||!name||/^bluez|auto_null/.test(name))return []
  const text=p['node.description']||name
  const label=/usb/i.test(name)?'USB · '+text:/hdmi/i.test(name+text)?'HDMI':/mailbox|headphones/i.test(name+text)?'Salida 3,5 mm':text
  return [{id:n.id,name,label:label.slice(0,48),current:name===current}]
 })
}
export async function outputs(action,name){
 const list=sinks(JSON.parse(await exec('/usr/bin/pw-dump')))
 if(action==='list')return {outputs:list}
 const found=action==='use'&&list.find(s=>s.name===name)
 if(!found||!Number.isInteger(found.id))return {outputs:list,message:'Esa salida ya no está disponible.'}
 await exec('/usr/bin/wpctl','set-default',String(found.id))
 return {outputs:list.map(s=>({...s,current:s===found})),message:'Suena por '+found.label+'.'}
}
