import {createServer} from 'node:http'
import {randomBytes,randomInt,createHash} from 'node:crypto'
import qr from './qr.cjs'
import {scopes} from './api.mjs'

const nonce=()=>randomBytes(32).toString('base64url')
const pin=()=>String(randomInt(100000,1000000))
const cookie=(req,name)=>req.headers.cookie?.split('; ').find(x=>x.startsWith(name+'='))?.slice(name.length+1)
const desktop='http://127.0.0.1:8788'
const page=content=>'<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Home Station</title><style>body{background:#101016;color:white;font:20px system-ui;max-width:480px;margin:12vh auto;padding:22px}b{color:#e0ff36}input,button{box-sizing:border-box;width:100%;font:600 22px system-ui;padding:15px;margin-top:12px;border:none}button{background:#e0ff36;cursor:pointer}h1{font-size:34px}</style><b>◢ HOME STATION</b>'+content+'</html>'
function image(url){
 const {size,data}=qr.create(url,{errorCorrectionLevel:'M'}).modules
 let path=''
 data.forEach((bit,i)=>{if(bit)path+='M'+(i%size)+' '+Math.floor(i/size)+'h1v1h-1z'})
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 '+(size+8)+' '+(size+8)+'" shape-rendering="crispEdges"><rect x="-4" y="-4" width="100%" height="100%" fill="white"/><path d="'+path+'"/></svg>'
}
export function pairing({config,exchange,save,sessions}){
 let pair
 const publicURL=config().PAIR_HTTPS_ORIGIN
 if(publicURL&&(!publicURL.startsWith('https://')||new URL(publicURL).origin!==publicURL))throw Error('PAIR_HTTPS_ORIGIN debe ser un origen HTTPS sin ruta')
 const active=()=>pair&&pair.until>Date.now()
 setInterval(()=>{if(!active())pair=null},10000).unref()
 function bridge(base,port){
 const mobile=base!==desktop
 const service=createServer(async(req,res)=>{
  res.setHeader('Content-Type','text/html; charset=utf-8')
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy',!mobile&&req.method==='GET'&&req.url==='/'?'same-origin':'no-referrer')
  res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
  const reply=(text,status=200)=>{res.statusCode=status;res.end(page(text))}
  const fail=(reason='Solicita otro código en la pantalla de Home Station.')=>reply('<h1>No se pudo vincular</h1><p>'+reason+'</p>'+(mobile?'':'<a style="color:white" href="/">Volver a ingresar el código</a>'),400)
  try{
   if(!mobile&&req.headers.host!=='127.0.0.1:8788')return fail()
   const url=new URL(req.url,base),p=pair
   if(!mobile&&req.url==='/'&&req.method==='GET')return reply('<h1>Vincula tu estación</h1><form method="post"><label>Código de seis cifras de la Raspberry<input name="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autofocus></label><button>Continuar a Spotify</button></form>')
   if(!active())return fail('El código venció o no hay una vinculación activa. Pulsa Nuevo código en la Raspberry.')
   if(url.pathname==='/callback'&&req.method==='GET'){
    if(p.uri!==base+'/callback'||!p.state||p.state!==url.searchParams.get('state')||cookie(req,'link')!==p.browser)return fail('La sesión de Spotify no coincide. Genera un nuevo código y usa el mismo navegador.')
    delete p.state
    const code=url.searchParams.get('code')
    if(!code){p.failed=true;return fail('Spotify no completó la autorización. Solicita un nuevo código.')}
    const account={client:p.client}
    await exchange(account,{grant_type:'authorization_code',code,redirect_uri:p.uri,code_verifier:p.verifier})
    if(p!==pair||!active())return fail()
    delete p.verifier
    p.account=account
    p.confirm=pin()
    return reply('<h1>Confirma en la estación</h1><p>Comprueba que aparezca este número en la pantalla y pulsa Confirmar allí.</p><h1>'+p.confirm+'</h1>')
   }
   if(p.started||p.attempts>=5)return fail(p.started?'Este código ya se usó. Continúa en Spotify o solicita otro.':'Se agotaron los intentos. Solicita otro código.')
   if(mobile){
    if(req.method!=='GET'||req.url!=='/link/'+p.ticket)return fail()
   }else{
    if(req.method!=='POST'||req.url!=='/'||req.headers.origin!==desktop)return fail('No se pudo verificar el origen del formulario. Abre de nuevo el enlace del PC.')
    let body=''
    for await(const chunk of req){body+=chunk;if(body.length>80)return fail()}
    if(p!==pair||!active()||p.started||p.attempts>=5)return fail()
    if(new URLSearchParams(body).get('pin')!==p.pin){p.attempts++;return fail(p.attempts>=5?'Se agotaron los intentos. Solicita otro código.':'El código no coincide. Revisa los seis dígitos de la Raspberry.')}
   }
   p.started=true
   p.uri=base+'/callback'
   p.browser=nonce();p.verifier=nonce();p.state=nonce()
   res.setHeader('Set-Cookie','link='+p.browser+'; Path=/callback; HttpOnly; SameSite=Lax; Max-Age=300'+(mobile?'; Secure':''))
   res.writeHead(303,{Location:'https://accounts.spotify.com/authorize?'+new URLSearchParams({client_id:p.client,redirect_uri:p.uri,response_type:'code',show_dialog:'true',scope:scopes,state:p.state,code_challenge_method:'S256',code_challenge:createHash('sha256').update(p.verifier).digest('base64url')})})
   res.end()
  }catch{if(pair)pair.failed=true;fail('Error al contactar con Spotify. Genera un nuevo código y vuelve a intentar.')}
 })
 service.listen(port,'127.0.0.1')
 }
 if(config().STATION_PAIRING==='1'){
  bridge(desktop,8788)
  if(publicURL)bridge(publicURL,8789)
 }
 return function handle(path,req,res,send){
  const json=obj=>send(200,JSON.stringify(obj),'application/json')
  if(req.method!=='POST'||req.headers.origin!=='http://127.0.0.1:8787'||config().STATION_PAIRING!=='1')return send(403)
  if(path==='/pair/start'){
   const owner=nonce()
   pair={owner,pin:pin(),ticket:nonce(),until:Date.now()+300000,attempts:0,client:config().SPOTIFY_CLIENT_ID}
   res.setHeader('Set-Cookie','pair='+owner+'; Path=/pair; HttpOnly; SameSite=Strict; Max-Age=300')
   return json({pin:pair.pin,qr:publicURL?image(publicURL+'/link/'+pair.ticket):null})
  }
  if(!active()||cookie(req,'pair')!==pair.owner)return send(410)
  if(path==='/pair/cancel'){pair=null;return json({})}
  if(path==='/pair/status')return json({confirm:pair.confirm,failed:pair.failed||pair.attempts>=5,started:pair.started,remaining:Math.ceil((pair.until-Date.now())/1000)})
  if(path==='/pair/confirm'&&pair.account&&pair.confirm===req.headers['x-confirm']){
   const key=nonce(),session={...pair.account,until:Date.now()+2592000000}
   save(key,session)
   sessions.set(key,session)
   pair=null
   res.setHeader('Set-Cookie','station='+key+'; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000')
   return json({ok:true})
  }
  send(400)
 }
}

