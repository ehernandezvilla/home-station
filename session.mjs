import {createCipheriv,createDecipheriv,randomBytes,createHash} from 'node:crypto'
import {readFileSync,writeFileSync,unlinkSync,appendFileSync,copyFileSync,chmodSync,constants} from 'node:fs'
import {parseEnv} from 'node:util'
const env=new URL('.env',import.meta.url)
const file=new URL('.env.session',import.meta.url)
// Descarga nueva: parte de la configuración de ejemplo, para que la demo funcione sin pasos previos.
try{copyFileSync(new URL('.env.example',import.meta.url),new URL('.env',import.meta.url),constants.COPYFILE_EXCL);chmodSync(new URL('.env',import.meta.url),0o600)}catch(e){if(!['EEXIST','ENOENT'].includes(e.code))throw e}
let secret=parseEnv(readFileSync(env,'utf8')).STATION_SESSION_KEY
if(!secret){
 secret=randomBytes(32).toString('hex')
 appendFileSync(env,'\nSTATION_SESSION_KEY='+secret+'\n')
}
const key=Buffer.from(secret,'hex')
const hash=id=>createHash('sha256').update(id).digest('hex')
export function save(id,{client,refresh,until,scope,since}){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv)
 const encrypted=Buffer.concat([cipher.update(JSON.stringify({id:hash(id),client,refresh,until,scope,since})),cipher.final()])
 writeFileSync(file,Buffer.concat([iv,cipher.getAuthTag(),encrypted]),{mode:0o600})
}
export function restore(id){
 if(!id)return
 try{
 const data=readFileSync(file)
 const decipher=createDecipheriv('aes-256-gcm',key,data.subarray(0,12))
 decipher.setAuthTag(data.subarray(12,28))
 const session=JSON.parse(Buffer.concat([decipher.update(data.subarray(28)),decipher.final()]))
 if(session.until>Date.now()&&session.id===hash(id))return {...session,expiry:0}
 }catch{}
}
const day=86400000
export const deadline=s=>(s.since??s.until-30*day)+180*day
// Use extends the session, up to Spotify's 180 days from authorization.
export function extend(id,s){
 const since=s.since??s.until-30*day
 const until=Math.min(Date.now()+30*day,since+180*day)
 if(until-s.until<day)return
 save(id,{...s,since,until})
 Object.assign(s,{since,until})
 return Math.floor((until-Date.now())/1000)
}
export function forget(id){if(restore(id))unlinkSync(file)}
