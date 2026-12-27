// Mi música: archivos locales reproducidos por MPD, sin internet ni cuenta.
import net from 'node:net'
import {parseEnv} from 'node:util'
import {readFileSync} from 'node:fs'
let env={}
try{env=parseEnv(readFileSync(new URL('.env',import.meta.url),'utf8'))}catch{}
// STATION_MPD admite una ruta de socket o host:puerto. Por defecto, el socket que crea musica.sh.
const target=env.STATION_MPD||(process.getuid?'/run/user/'+process.getuid()+'/home-station-mpd.sock':'')
const fail=(status,text)=>Object.assign(Error(text),{status})
const quote=s=>'"'+String(s).replace(/[\r\n]/g,' ').replace(/["\\]/g,'\\$&')+'"'

// Una conexión y un comando a la vez: MPD responde en orden.
let link=null,chain=Promise.resolve()
function open(){
 return new Promise((resolve,reject)=>{
  if(!target)return reject(fail(503,'sin motor'))
  const at=/^(.+):(\d+)$/.exec(target),socket=at?net.connect(Number(at[2]),at[1]):net.connect(target)
  let rest=Buffer.alloc(0),job=null,greeted=false,binary=0,pairs=[],blob=null
  const end=e=>{
   if(link?.socket===socket)link=null
   socket.destroy();clearTimeout(limit)
   if(greeted){job?.reject(e);job=null}
   else reject(e)
  }
  const limit=setTimeout(()=>end(fail(503,'sin respuesta')),4000)
  const line=text=>{
   if(!greeted){
    if(!text.startsWith('OK MPD'))return end(fail(503,'motor desconocido'))
    greeted=true;clearTimeout(limit)
    return resolve({socket,send:command=>new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>end(fail(503,'sin respuesta')),15000)
     job={resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}}
     pairs=[];blob=null
     socket.write(command+'\n')
    })})
   }
   const done=job
   if(text==='OK'){job=null;return done?.resolve({pairs,blob})}
   if(text.startsWith('ACK')){job=null;return done?.reject(fail(500,text))}
   const i=text.indexOf(': ')
   if(i<0)return
   if(text.slice(0,i)==='binary')binary=Number(text.slice(i+2))+1
   else pairs.push([text.slice(0,i),text.slice(i+2)])
  }
  socket.on('data',data=>{
   rest=rest.length?Buffer.concat([rest,data]):data
   let from=0
   for(;;){
    if(binary){
     if(rest.length-from<binary)break
     blob=Buffer.from(rest.subarray(from,from+binary-1));from+=binary;binary=0
     continue
    }
    const to=rest.indexOf(10,from)
    if(to<0)break
    line(rest.toString('utf8',from,to));from=to+1
   }
   rest=rest.subarray(from)
  })
  socket.on('error',()=>end(fail(503,'sin motor')))
  socket.on('close',()=>end(fail(503,'sin motor')))
 })
}
function ask(...commands){
 const text=commands.length>1?['command_list_begin',...commands,'command_list_end'].join('\n'):commands[0]
 const result=chain.then(async()=>{
  link??=await open()
  return link.send(text)
 })
 chain=result.catch(()=>{})
 return result
}
const object=({pairs})=>Object.fromEntries(pairs)
function songs({pairs}){
 const all=[]
 for(const [key,value] of pairs){
  if(key==='file')all.push({file:value})
  else if(key==='directory'||key==='playlist')all.push({})
  else if(all.length)all.at(-1)[key]??=value
 }
 return all.filter(s=>s.file)
}

// Las carpetas ordenan (Artista/Álbum/canción, Playlists/nombre/canción) y las etiquetas dan los títulos.
const natural=(a,b)=>a.localeCompare(b,'es',{numeric:true,sensitivity:'base'})
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
function describe(s){
 const parts=s.file.split('/'),base=parts.at(-1).replace(/\.[^.]+$/,'')
 const list=parts.length>2&&/^(playlists|listas)$/i.test(parts[0])?parts[1]:null
 const artist=!list&&parts.length>1?parts[0]:s.AlbumArtist||s.Artist||'Sin artista'
 return {
  file:s.file,list,artist,
  album:!list&&parts.length>2?parts[1]:s.Album||'Canciones sueltas',
  title:s.Title||(parts.length>2?base.replace(/^\d{1,3}(\s*[-._]\s*|\s+)(?=\S)/,''):base),
  by:s.Artist||list||artist,
  ms:Math.round(Number(s.duration||s.Time||0)*1000),
  dir:parts.slice(0,-1).join('/'),
  order:(parseInt(s.Disc)||1)*1000+(parseInt(s.Track)||parseInt(base)||999)
 }
}
let index=null
async function library(){
 const {db_update:stamp}=object(await ask('stats'))
 if(index?.stamp===stamp)return index
 const all=songs(await ask('listallinfo')).map(describe)
 all.sort((a,b)=>natural(a.artist,b.artist)||natural(a.album,b.album)||natural(a.dir,b.dir)||a.order-b.order||natural(a.file,b.file))
 return index={stamp,all,files:new Map(all.map(s=>[s.file,s]))}
}
const albumKey=s=>s.artist+'\n'+s.album
function pick({all},kind,key=''){
 if(kind==='songs')return all.filter(s=>!s.list)
 if(kind==='artist')return all.filter(s=>!s.list&&s.artist===key)
 if(kind==='album')return all.filter(s=>!s.list&&albumKey(s)===key)
 if(kind==='list')return all.filter(s=>s.list===key).sort((a,b)=>natural(a.file,b.file))
 if(kind==='search'){
  const words=fold(key).split(/\s+/).filter(Boolean)
  return words.length?all.filter(s=>{const text=fold([s.title,s.by,s.artist,s.album,s.list].join(' '));return words.every(w=>text.includes(w))}):[]
 }
 throw fail(400,'sección')
}
function groups({all},kind,key){
 const found=new Map()
 for(const s of all){
  if(!!s.list!==(kind==='lists')||kind==='albums'&&key&&s.artist!==key)continue
  const id=kind==='artists'?s.artist:kind==='lists'?s.list:albumKey(s)
  const g=found.get(id)||{key:id,name:kind==='artists'?s.artist:kind==='lists'?s.list:s.album,artist:s.artist,count:0,file:s.file}
  g.count++
  found.set(id,g)
 }
 return [...found.values()].sort((a,b)=>natural(a.name,b.name))
}
const slim=s=>({uri:'local:'+s.file,name:s.title,duration_ms:s.ms,artists:[{name:s.by}],album:{name:s.album,images:[{url:'/music/cover?v='+encodeURIComponent(s.file)}]}})
async function browse(kind,key,at){
 const data=await library(),grouped=['artists','albums','lists'].includes(kind)
 const all=grouped?groups(data,kind,key):pick(data,kind,key),size=grouped?6:4
 return {total:all.length,songs:data.all.length,items:all.slice(at,at+size).map(x=>grouped?x:slim(x))}
}
const known=async s=>slim((await library()).files.get(s.file)||describe(s))

// Misma forma que responde Spotify, para que los diseños sirvan con las dos fuentes.
async function player(){
 const s=object(await ask('status')),[now]=songs(await ask('currentsong'))
 const item=now&&await known(now)
 if(item&&s.duration)item.duration_ms=Math.round(s.duration*1000)
 return {
  is_playing:s.state==='play',progress_ms:Math.round(Number(s.elapsed||0)*1000),
  shuffle_state:s.random==='1',repeat_state:s.repeat==='1'?s.single==='1'?'track':'context':'off',
  device:{id:'local',name:'Local',volume_percent:s.volume==null||s.volume==='-1'?null:Number(s.volume)},
  actions:{disallows:item?{}:{skipping_next:true,skipping_prev:true}},
  item:item||null,problem:s.error||undefined
 }
}
async function queue(){
 const s=object(await ask('status'))
 if(!Number(s.playlistlength))return {currently_playing:null,queue:[]}
 const at=Number(s.song??-1)
 // En aleatorio MPD solo adelanta la siguiente.
 const range=s.random==='1'?s.nextsong==null?null:s.nextsong+':'+(Number(s.nextsong)+1):(at+1)+':'+(at+41)
 const rows=range&&at+1<=Number(s.playlistlength)?songs(await ask('playlistinfo '+range).catch(()=>({pairs:[]}))):[]
 const [now]=songs(await ask('currentsong'))
 return {currently_playing:now?{...await known(now),id:now.Id}:null,queue:await Promise.all(rows.map(async r=>({...await known(r),id:r.Id}))),random:s.random==='1'}
}
const covers=new Map()
async function read(command,file){
 let data=Buffer.alloc(0),size=1
 while(data.length<size){
  const r=await ask(command+' '+quote(file)+' '+data.length).catch(e=>{if(e.status===503)throw e;return {pairs:[]}})
  size=Number(object(r).size||0)
  if(!r.blob?.length||size>12e6)return null
  data=Buffer.concat([data,r.blob])
 }
 return data
}
export async function cover(file){
 if(!(await library()).files.has(file))return null
 if(!covers.has(file)){
  const data=await read('albumart',file)||await read('readpicture',file)
  const type=!data?'':data[0]===0xff&&data[1]===0xd8?'image/jpeg':data.subarray(1,4).toString()==='PNG'?'image/png':data.subarray(8,12).toString()==='WEBP'?'image/webp':''
  covers.set(file,type?{type,data}:null)
  if(covers.size>24)covers.delete(covers.keys().next().value)
 }
 return covers.get(file)
}

let extra={song:null,n:0}
const number=(value,max)=>{
 if(!/^\d{1,9}$/.test(value||'')||Number(value)>max)throw fail(400,'valor')
 return Number(value)
}
const actions={
 async play(){const {state}=object(await ask('status'));await ask(state==='pause'?'pause 0':'play')},
 pause:()=>ask('pause 1'),
 next:()=>ask('next'),
 async previous(){const {elapsed}=object(await ask('status'));await ask(elapsed>5?'seekcur 0':'previous')},
 seek:v=>ask('seekcur '+number(v,1e9)/1000),
 volume:v=>ask('setvol '+number(v,100)),
 shuffle(v){if(!['true','false'].includes(v))throw fail(400,'valor');return ask('random '+(v==='true'?1:0))},
 repeat(v){if(!['off','context','track'].includes(v))throw fail(400,'valor');return ask('repeat '+(v==='off'?0:1),'single '+(v==='track'?1:0))},
 // value: {kind,key,index}. Sin index parte por el principio, o al azar en aleatorio.
 async pick(v){
  let order
  try{order=JSON.parse(v)}catch{throw fail(400,'valor')}
  let list=pick(await library(),order?.kind,String(order?.key??''))
  if(!list.length)throw fail(404,'vacía')
  let at=order.index==null?object(await ask('status')).random==='1'?Math.floor(Math.random()*list.length):0:number(String(order.index),list.length-1)
  if(list.length>2000){const from=Math.min(Math.max(0,at-200),list.length-2000);list=list.slice(from,from+2000);at-=from}
  await ask('clear',...list.map(s=>'add '+quote(s.file)),'play '+at)
 },
 async enqueue(v){
  const file=String(v).replace(/^local:/,'')
  if(!(await library()).files.has(file))throw fail(404,'archivo')
  const {songid,state}=object(await ask('status'))
  if(!songid||state==='stop')return ask('add '+quote(file))
  // Varias seguidas quedan en el orden en que se agregaron.
  if(extra.song!==songid)extra={song:songid,n:0}
  await ask('addid '+quote(file)+' +'+extra.n)
  extra.n++
 },
 jump:v=>ask('playid '+number(v,1e9)),
 drop:v=>ask('deleteid '+number(v,1e9)),
 update:()=>ask('update')
}
export async function music(action,method,p){
 if(method==='GET'){
  if(action==='player')return player()
  if(action==='queue')return queue()
  if(action==='browse')return browse(p.get('kind'),p.get('key')||'',number(p.get('at')||'0',1e6))
  throw fail(404,'acción')
 }
 if(method!=='POST'||!Object.hasOwn(actions,action))throw fail(404,'acción')
 await actions[action](p.get('v')||'')
 return {}
}
