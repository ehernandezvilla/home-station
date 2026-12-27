// Fondos del reloj: publica las imágenes y videos que haya en fondos/, sin reiniciar.
import {createReadStream,readdirSync,statSync} from 'node:fs'
const dir=new URL('fondos/',import.meta.url)
const types={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',mp4:'video/mp4',webm:'video/webm'}
const type=name=>types[name.split('.').pop().toLowerCase()]
export function list(){
 try{
  return readdirSync(dir,{withFileTypes:true}).filter(f=>f.isFile()&&!f.name.startsWith('.')&&type(f.name))
   .map(f=>({name:f.name,video:type(f.name).startsWith('video/')})).sort((a,b)=>a.name.localeCompare(b.name,'es',{numeric:true}))
 }catch{return []}
}
// Solo entrega nombres que estén en la lista. Los videos se piden por partes.
export function deliver(name,req,res){
 if(!list().some(f=>f.name===name))return false
 const file=new URL(encodeURIComponent(name),dir),size=statSync(file).size
 const head={'Content-Type':type(name),'Accept-Ranges':'bytes','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}
 const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
 const start=range?Number(range[1]):0,end=range?.[2]?Math.min(Number(range[2]),size-1):size-1
 if(range&&(start>=size||start>end)){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return true}
 res.writeHead(range?206:200,{...head,'Content-Length':size?end-start+1:0,...(range?{'Content-Range':'bytes '+start+'-'+end+'/'+size}:{})})
 if(!size){res.end();return true}
 const stream=createReadStream(file,{start,end})
 stream.on('error',()=>res.destroy())
 res.on('close',()=>stream.destroy())
 stream.pipe(res)
 return true
}
