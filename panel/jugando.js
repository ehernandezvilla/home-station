// Lo único cargado mientras se juega: el panel y Spotify quedan cerrados.
const exit=document.querySelector('button')
exit.onclick=()=>{exit.disabled=true;fetch('/games/stop',{method:'POST'}).catch(()=>{}).finally(()=>{exit.disabled=false})}
setInterval(async()=>{
 const data=await fetch('/games',{signal:AbortSignal.timeout(4000)}).then(r=>r.ok?r.json():null).catch(()=>null)
 if(data&&!data.playing)location.replace(location.search?'/?juegos&local':'/?juegos')
},1500)
