import {pairing} from './pairing.mjs'
import assert from 'node:assert/strict'
const base='http://127.0.0.1:8788',sessions=new Map()
const handle=pairing({sessions,config:()=>({STATION_PAIRING:'1',PAIR_HTTPS_ORIGIN:'https://example.invalid',SPOTIFY_CLIENT_ID:'demo'}),exchange:async s=>{s.refresh='private-refresh'},save:()=>{}})
let cookie=''
function local(path,number){
 let data,status
 handle('/pair/'+path,{method:'POST',headers:{cookie,origin:'http://127.0.0.1:8787','x-confirm':number}},{setHeader:(k,v)=>cookie=v.split(';')[0]},(code,body)=>{status=code;data=body&&JSON.parse(body)})
 return {status,data}
}
async function run(mobile){
 const {pin,qr}=local('start').data
 assert(qr.includes('<svg'))
 const origin=mobile?'http://127.0.0.1:8789':base
 const begin=(pin)=>fetch(base,{method:'POST',headers:{origin:base},body:new URLSearchParams({pin}),redirect:'manual'})
 const form=await fetch(base);assert.equal(form.headers.get('referrer-policy'),'same-origin');assert.equal((await begin('bad')).status,400)
 if(mobile){
  assert.equal((await fetch(origin+'/link/wrong')).status,400)
  assert.equal((await fetch(origin+'/api/player')).status,400)
  return
 }
 const res=await begin(pin)
 assert.equal(res.status,303);const u=new URL(res.headers.get('location'))
 assert.equal(u.searchParams.get('redirect_uri'),base+'/callback')
 const callback=base+'/callback?code=mock&state='+u.searchParams.get('state')
 assert.equal((await fetch(callback)).status,400)
 const headers={cookie:res.headers.get('set-cookie').split(';')[0]}
 const page=await (await fetch(callback,{headers})).text()
 assert(!page.includes('private-refresh'))
 assert.equal((await fetch(callback,{headers})).status,400)
 const number=local('status').data.confirm
 assert(number&&page.includes(number))
 assert.equal(local('confirm','wrong').status,400)
 assert.equal(local('confirm',number).status,200)
 assert.equal(sessions.size,1)
}
await run(false);await run(true)
console.log('PC, PKCE, validación y QR local OK')
process.exit()

