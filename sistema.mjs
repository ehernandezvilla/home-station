// Estado del equipo: procesador, temperatura, memoria, disco y alimentación.
import {execFile} from 'node:child_process'
import {readFileSync,statfsSync} from 'node:fs'
import {cpus,freemem,totalmem,uptime} from 'node:os'
import {setTimeout as delay} from 'node:timers/promises'
const sample=()=>{
 let idle=0,total=0
 for(const {times} of cpus()){idle+=times.idle;for(const t of Object.values(times))total+=t}
 return {idle,total,at:Date.now()}
}
export const usage=(a,b)=>b.total>a.total?Math.round(100*(1-(b.idle-a.idle)/(b.total-a.total))):0
// Bits de vcgencmd get_throttled: 0 y 16 voltaje bajo; 1 a 3 y 17 a 19 velocidad limitada.
export function power(text){
 const hex=/throttled=0x([0-9a-f]+)/i.exec(text)?.[1]
 if(!hex)return null
 const bits=parseInt(hex,16)
 return {low:!!(bits&1),slow:!!(bits&14),wasLow:!!(bits&0x10000),wasSlow:!!(bits&0xe0000)}
}
const supply=()=>new Promise(resolve=>execFile('/usr/bin/vcgencmd',['get_throttled'],{timeout:3000},(e,out)=>resolve(e?null:power(out))))
let before=sample(),cached=null
async function measure(){
 // Una referencia antigua daría el promedio de todo ese rato.
 if(Date.now()-before.at>20000){before=sample();await delay(400)}
 const now=sample(),cpu=usage(before,now)
 before=now
 let temp=null,disk=null
 try{temp=Math.round(Number(readFileSync('/sys/class/thermal/thermal_zone0/temp','utf8'))/1000)}catch{}
 try{const d=statfsSync(new URL('.',import.meta.url));disk={total:d.blocks*d.bsize,free:d.bavail*d.bsize}}catch{}
 return {cpu,temp,ram:{total:totalmem(),used:totalmem()-freemem()},disk,uptime:Math.round(uptime()),power:await supply()}
}
export function system(){
 if(!cached||Date.now()-cached.at>1500)cached={at:Date.now(),data:measure()}
 return cached.data
}
