import {weather} from './weather.mjs'
import {list,deliver} from './fondos.mjs'
import {music,cover} from './musica.mjs'
import {play,gameCover} from './juegos.mjs'
import {system} from './sistema.mjs'
import {outputs} from './salidas.mjs'
import {bluetooth} from './bluetooth.mjs'
import {pairing} from './pairing.mjs'
﻿import {save,restore,forget,extend,deadline} from './session.mjs'
import {endpoint,request,scopes} from './api.mjs'
﻿import {createServer} from 'node:http'
import {randomBytes,createHash} from 'node:crypto'
import {parseEnv} from 'node:util'
import {readFileSync,readdirSync} from 'node:fs'
const origin='http://127.0.0.1:8787'
const random=()=>randomBytes(32).toString('base64url')
const config=()=>parseEnv(readFileSync(new URL('.env',import.meta.url),'utf8'))
const files={'/index.html':'index.html','/':'index.html','/spotify':'panel/spotify.html','/jugando':'panel/jugando.html'}
for(const name of ['home.js','home.css','controls.css','audio.js','touch.css','touch.js','library.css','library.js','live.js','local.js','juegos.js','bluetooth.js','jugando.js','sistema.js','player.js','demo.js','spotify.js'])files['/panel/'+name]='panel/'+name
// Only names found on disk at startup are served.
const design=dir=>readdirSync(new URL('design/'+dir,import.meta.url))
const publish=path=>{files['/design/'+path]='design/'+path}
;['tokens.css','base.css','skins.js'].forEach(publish)
for(const name of design('assets'))if(name.endsWith('.svg'))publish('assets/'+name)
for(const name of design('skins'))for(const part of ['tokens.css','skin.css','skin.js'])publish('skins/'+name+'/'+part)
const mime={html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml'}
const sessions=new Map()
setInterval(()=>{for(const [key,s] of sessions)if(s.until<Date.now())sessions.delete(key)},60000).unref()
async function exchange(s,params){
 const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',body:new URLSearchParams({client_id:s.client,...params}),signal:AbortSignal.timeout(12000)})
 if(!r.ok){
  const {error}=await r.json().catch(()=>({}))
  const reason=['invalid_client','invalid_grant','invalid_scope','invalid_request'].includes(error)?error:'token'
  throw Object.assign(new Error(),{reason,status:r.status})
 }
 const data=await r.json()
 if(data.scope)s.scope=data.scope
 s.access=data.access_token
 s.refresh=data.refresh_token||s.refresh
 s.expiry=Date.now()+(data.expires_in-60)*1000
}
async function renew(key,s){
 if(s.expiry>Date.now())return
 s.pending??=exchange(s,{grant_type:'refresh_token',refresh_token:s.refresh})
 .then(()=>{if(sessions.get(key)===s)save(key,s)})
 .catch(e=>{
  // Expired or revoked: only a new authorization helps.
  if(e.reason==='invalid_grant'&&sessions.get(key)===s){forget(key);sessions.delete(key)}
  throw e
 })
 .finally(()=>{delete s.pending})
 return s.pending
}
const handlePair=pairing({config,exchange,save,sessions})
createServer(async(req,res)=>{
 const send=(code,body='',type='text/plain')=>{
 res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'same-origin','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff'})
 res.end(body)
 }
 const redirect=url=>{res.setHeader('Location',url);send(303)}
 try{
 if(req.headers.host!=='127.0.0.1:8787')return send(403)
 const {pathname:path,searchParams:p}=new URL(req.url,origin)
 if(req.method==='GET'&&Object.hasOwn(files,path)){
 const file=files[path]
 return send(200,readFileSync(new URL(file,import.meta.url)),mime[file.split('.').pop()])
 }
 if(path==='/fondos'){
  if(req.method!=='GET')return send(405)
  return send(200,JSON.stringify(list()),'application/json')
 }
 if(path.startsWith('/fondos/')){
  if(req.method!=='GET')return send(405)
  let name=''
  try{name=decodeURIComponent(path.slice(8))}catch{}
  if(!deliver(name,req,res))send(404)
  return
 }
 if(path==='/music/cover'){
  if(req.method!=='GET')return send(405)
  const image=await cover(p.get('v')||'').catch(()=>null)
  if(!image)return send(404)
  res.writeHead(200,{'Content-Type':image.type,'Content-Length':image.data.length,'Cache-Control':'private, max-age=600','X-Content-Type-Options':'nosniff'})
  return res.end(image.data)
 }
 if(path.startsWith('/music/')){
  if(req.method!=='GET'&&req.headers.origin!==origin)return send(403)
  try{return send(200,JSON.stringify(await music(path.slice(7),req.method,p)),'application/json')}
  catch(e){return send(e.status||500,'Mi música no disponible')}
 }
 if(path==='/games/cover'){
  if(req.method!=='GET')return send(405)
  const image=gameCover(p.get('v')||'')
  if(!image)return send(404)
  res.writeHead(200,{'Content-Type':image.type,'Content-Length':image.data.length,'Cache-Control':'private, max-age=600','X-Content-Type-Options':'nosniff'})
  return res.end(image.data)
 }
 if(path==='/games'||path.startsWith('/games/')){
  if(req.method!=='GET'&&req.headers.origin!==origin)return send(403)
  try{return send(200,JSON.stringify(await play(path.slice(7),req.method,p.get('v')||'')),'application/json')}
  catch(e){return send(e.status||500,'Juegos no disponible')}
 }
 if(path.startsWith('/output/')){
  if(req.method!=='POST'||req.headers.origin!==origin)return send(403)
  if(process.platform!=='linux')return send(404)
  return send(200,JSON.stringify(await outputs(path.slice(8),p.get('id'))),'application/json')
 }
 if(path==='/system'){
  if(req.method!=='GET')return send(405)
  return send(200,JSON.stringify(await system()),'application/json')
 }
 if(path==='/weather'){
  if(req.method!=='GET')return send(405)
  return send(200,JSON.stringify(await weather()),'application/json')
 }
 const key=req.headers.cookie?.match(/(?:^|; *)station=([\w-]+)/)?.[1]
 const s=sessions.get(key)||restore(key)
 if(s)sessions.set(key,s)
 if(path.startsWith('/pair/'))return handlePair(path,req,res,send)
 if(path.startsWith('/bluetooth/')||path==='/audio-token'){
  if(req.method!=='POST'||req.headers.origin!==origin)return send(403)
  if(path==='/audio-token'){
   if(!s?.refresh||s.until<Date.now())return send(403)
   await renew(key,s)
   if(!s.scope?.split(' ').includes('streaming'))return send(403)
   return send(200,JSON.stringify({access:s.access}),'application/json')
  }
  if(process.platform!=='linux')return send(404)
  return send(200,JSON.stringify(await bluetooth(path.slice(11),p.get('id'),p.get('kind'))),'application/json')
 }
 if(path.startsWith('/api/')){
 if(req.method==='POST'&&req.headers.origin!==origin)return send(403)
 const route=endpoint(path.slice(5),p.get('v'),req.method,p.get('d'))
 if(!route)return send(400)
 if(!s?.refresh||s.until<=Date.now())return send(401)
 if(s.retry>Date.now())return send(429,JSON.stringify({retry:s.retry}),'application/json')
 const action=path.slice(5),held=s.quota?.[action]
 if(held>Date.now())return send(429,JSON.stringify({retry:held,quota:true}),'application/json')
 await renew(key,s)
 const age=extend(key,s)
 if(age)res.setHeader('Set-Cookie','station='+key+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+age)
 const used=s.access
 let result=await request(s,route)
 if(result.error===401){
  // Renew and retry once before asking for a new authorization.
  if(s.access===used)s.expiry=0
  await renew(key,s)
  result=await request(s,route)
 }
 if(result.quota)(s.quota??={})[action]=result.retry
 return send(result.error||200,JSON.stringify(result),'application/json')
 }
 if(req.method==='POST'){
 if(req.headers.origin!==origin)return send(403)
 if(path==='/logout'){forget(key);sessions.delete(key);res.setHeader('Set-Cookie','station=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax');return redirect('/spotify')}
 if(path!=='/login')return send(404)
 const {SPOTIFY_CLIENT_ID:client,SPOTIFY_REDIRECT_URI:uri}=config()
 if(!client||uri!==origin+'/callback')return redirect('/spotify?config')
 const id=random(),state=random(),verifier=random()
 sessions.delete(key)
 sessions.set(id,{state,verifier,client,uri,until:Date.now()+600000})
 res.setHeader('Set-Cookie','station='+id+'; Path=/; HttpOnly; SameSite=Lax')
 return redirect('https://accounts.spotify.com/authorize?'+new URLSearchParams({response_type:'code',client_id:client,redirect_uri:uri,state,code_challenge_method:'S256',code_challenge:createHash('sha256').update(verifier).digest('base64url'),scope:scopes}))
 }
 if(req.method!=='GET')return send(405)
 if(path==='/callback'){
 if(!s?.state||s.until<Date.now())return redirect('/spotify?error=session')
 if(s.state!==p.get('state'))return redirect('/spotify?error=state')
 if(p.has('error'))return redirect('/spotify?error='+(['access_denied','invalid_scope'].includes(p.get('error'))?p.get('error'):'authorization'))
 if(!p.get('code'))return redirect('/spotify?error=code')
 delete s.state
 await exchange(s,{grant_type:'authorization_code',code:p.get('code'),redirect_uri:s.uri,code_verifier:s.verifier})
 delete s.verifier
 s.until=Date.now()+2592000000
 save(key,s)
 res.setHeader('Set-Cookie','station='+key+'; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000')
 return redirect('/')
 }
 const json=data=>send(200,JSON.stringify(data),'application/json')
 if(path==='/account'){
  if(!s?.refresh||s.until<Date.now())return send(401)
  return json({until:deadline(s),scope:s.scope})
 }
 if(path!=='/status')return send(404)
 if(!s?.refresh||s.until<Date.now())return json({configured:!!config().SPOTIFY_CLIENT_ID,pairing:config().STATION_PAIRING==='1'})
 await renew(key,s)
 const r=await fetch('https://api.spotify.com/v1/me/player',{headers:{Authorization:'Bearer '+s.access},signal:AbortSignal.timeout(12000)})
 if(!r.ok)return json({error:r.status})
 const data=r.status===204?{}:await r.json()
 return json({connected:true,pairing:config().STATION_PAIRING==='1',device:data.device?.name,title:data.item?.name,artist:data.item?.artists?.map(a=>a.name).join(', '),playing:data.is_playing})
 }catch(err){
  const reason=err.reason||(['EACCES','EPERM'].includes(err.cause?.code)?'blocked':err.name==='TimeoutError'?'timeout':err.cause?.code?'network':'internal')
  console.warn('Spotify',reason,err.status||'')
  if(req.url.startsWith('/callback'))return redirect('/spotify?error='+reason+(err.status?'&http='+err.status:''))
  send(err.reason==='invalid_grant'?401:502,'Servicio no disponible')
 }
}).listen(8787,'127.0.0.1',()=>console.log(origin+'/spotify'))


