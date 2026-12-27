// Juegos de SNES: archivos propios, abiertos con RetroArch encima del panel.
import {execFile,spawn} from 'node:child_process'
import {existsSync,readdirSync,readFileSync,statSync} from 'node:fs'
import {homedir} from 'node:os'
import {extname,join} from 'node:path'
import {parseEnv} from 'node:util'
let env={}
try{env=parseEnv(readFileSync(new URL('.env',import.meta.url),'utf8'))}catch{}
const root=env.STATION_GAMES||join(homedir(),'Juegos')
const conf=join(homedir(),'.config/home-station-games.cfg')
const core='/usr/lib/aarch64-linux-gnu/libretro/snes9x_libretro.so'
const unit='home-station-game'
const pictures={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp'}
const fail=(status,text)=>Object.assign(Error(text),{status})
export function games(dir=root){
 let names=[]
 try{names=readdirSync(dir,{withFileTypes:true}).filter(e=>!e.name.startsWith('.')&&(e.isFile()||e.isSymbolicLink())).map(e=>e.name)}catch{}
 const art=new Map(names.filter(n=>pictures[extname(n).toLowerCase()]).map(n=>[n.slice(0,-extname(n).length).toLowerCase(),n]))
 return names.filter(n=>/\.(sfc|smc|zip)$/i.test(n)).map(file=>{
  const base=file.slice(0,-extname(file).length)
  // «Juego (USA) [!]» se muestra como «Juego».
  return {file,name:base.replace(/\s*[([][^)\]]*[)\]]/g,'').replace(/_/g,' ').trim()||base,cover:art.get(base.toLowerCase())||null}
 }).sort((a,b)=>a.name.localeCompare(b.name,'es',{numeric:true,sensitivity:'base'}))
}
export function gameCover(file,dir=root){
 const name=games(dir).find(g=>g.file===file)?.cover
 if(!name)return null
 const path=join(dir,name)
 return statSync(path).size>8e6?null:{type:pictures[extname(name).toLowerCase()],data:readFileSync(path)}
}
export function inputs(text){
 const all=text.split('\n\n').map(b=>({name:/^N: Name="(.*)"$/m.exec(b)?.[1],handlers:/^H: Handlers=(.*)$/m.exec(b)?.[1]||''}))
 return {
  pads:[...new Set(all.filter(d=>/\bjs\d+\b/.test(d.handlers)).map(d=>d.name.trim()))],
  touch:/\bevent\d+\b/.exec(all.find(d=>/touch ?screen/i.test(d.name||''))?.handlers||'')?.[0]||null
 }
}
// Eventos del táctil en 64 bits: 16 bytes de hora, tipo, código y valor.
// La pantalla resistiva suelta el dedo por instantes: un corte breve no reinicia la cuenta.
export function holdWatcher(done,ms=2000,gap=300){
 let rest=Buffer.alloc(0),timer,lift,down=false
 const clear=()=>{clearTimeout(timer);clearTimeout(lift);timer=null}
 return {
  feed(data){
   rest=Buffer.concat([rest,data])
   for(;rest.length>=24;rest=rest.subarray(24)){
    if(rest.readUInt16LE(16)!==1||rest.readUInt16LE(18)!==330)continue
    down=rest.readInt32LE(20)===1
    clearTimeout(lift)
    if(!down)lift=setTimeout(clear,gap)
    else timer??=setTimeout(()=>{timer=null;if(down)done()},ms)
   }
  },
  stop:clear
 }
}
const devices=()=>{try{return inputs(readFileSync('/proc/bus/input/devices','utf8'))}catch{return {pads:[],touch:null}}}
const installed=()=>existsSync('/usr/bin/retroarch')&&existsSync(core)&&existsSync(conf)
let current=null,problem=''
function stop(){return new Promise(resolve=>execFile('/usr/bin/systemctl',['--user','stop',unit],{timeout:15000},()=>resolve()))}
async function start(file){
 if(current)throw fail(409,'en curso')
 if(!installed())throw fail(503,'sin motor')
 if(!games().some(g=>g.file===file))throw fail(404,'archivo')
 // Si el servidor se reinició con un juego abierto, se cierra antes de abrir otro.
 await stop()
 if(current)throw fail(409,'en curso')
 const began=Date.now(),{touch}=devices()
 problem=''
 const game=spawn('/usr/bin/systemd-run',['--user','--collect','--wait','--quiet','--expand-environment=no','--unit='+unit,'--property=TimeoutStopSec=8',
  // Por Wayland el juego se congela al azar: RetroArch pierde avisos del gestor de ventanas. Va por X11.
  '--setenv=DISPLAY=:0','--setenv=XAUTHORITY='+join(homedir(),'.Xauthority'),'--setenv=WAYLAND_DISPLAY=ninguno','/usr/bin/retroarch','--config',conf,'--libretro',core,join(root,file)],{stdio:'ignore'})
 current=file
 let reader,hold
 if(touch){
  hold=holdWatcher(stop)
  reader=spawn('/usr/bin/cat',['/dev/input/'+touch],{stdio:['ignore','pipe','ignore']})
  reader.on('error',()=>{})
  reader.stdout.on('data',hold.feed)
 }
 const finish=code=>{
  if(!current)return
  current=null
  hold?.stop();reader?.kill()
  if(code&&Date.now()-began<10000)problem='El juego no pudo abrirse. Revisa que el archivo esté completo.'
 }
 game.on('error',()=>finish(1))
 game.on('exit',finish)
}
export async function play(action,method,file){
 if(method==='GET'&&action==='')return {ready:installed(),pads:devices().pads,playing:current,problem,games:games()}
 if(method==='POST'&&action==='start'){await start(file);return {}}
 if(method==='POST'&&action==='stop'){await stop();return {}}
 throw fail(404,'acción')
}
