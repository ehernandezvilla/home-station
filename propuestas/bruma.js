const ctx=document.querySelector('canvas').getContext('2d')
let seed=17
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const sky=ctx.createLinearGradient(0,0,0,480)
;['#191330','#56335f','#b86c83','#ffac98','#321d47'].forEach((c,i)=>sky.addColorStop(i/4,c))
ctx.fillStyle=sky;ctx.fillRect(0,0,800,480)
for(let i=0;i<250;i++){
 ctx.fillStyle='rgba(255,242,224,'+rand()+')'
 ctx.fillRect(rand()*800,rand()*230,1.6,1.6)
}
function circle(x,y,r,color){
 ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
}
for(let r=100;r>25;r-=5)circle(400,64,r,'#ffbcb007')
circle(400,64,27,'#ffe0bc')
function pine(x,y,h){
 ctx.beginPath();ctx.moveTo(x,y-h)
 for(const side of [1,-1]){
 ctx.moveTo(x,y-h)
 for(let k=1;k<12;k++){
 ctx.lineTo(x+side*h*k*.015,y-h+k*h/12)
 ctx.lineTo(x+side*h*k*.006,y-h+k*h/12)
 }
 ctx.lineTo(x,y+3);ctx.closePath()
 }
 ctx.fill()
}
;['#94536d','#703e62','#502d53','#321f45','#19162e'].forEach((c,k)=>{
 ctx.fillStyle=c
 for(let x=0;x<800;x++){
 const y=283+36*k-Math.pow(Math.abs(x-400)/400,1.6)*(122-k*12)+Math.sin(x*.021+k*9)*14+6*Math.sin(x*.047+k)+rand()*3
 ctx.fillRect(x,y,1,480-y)
 if(k>1&&rand()<.32)pine(x,y,rand()*(k*5+Math.abs(x-400)*.14))
 }
})
ctx.fillStyle='#180f283d';ctx.fillRect(0,100,0,0)
for(let x of [18,72,119,682,735,791])pine(x,480,125+rand()*184)
const id=x=>document.getElementById(x)
const albums=['Bosque','Marea','Altura'],titles=['Entre pinos','Niebla azul','Agua lenta','La orilla','Cumbre','Viento sur']
const speakers=['Living','Dormitorio','Celular']
let track=0,active=false,speaker=0
const saved=new Set(),slider=document.querySelector('main>label input'),volume=document.querySelector('dialog input'),panel=document.querySelector('dialog')
function show(){
 document.querySelector('article div').textContent=albums[Math.floor(track/2)]
 document.querySelector('h1').textContent=titles[track]
 document.querySelector('p').textContent=['Clara del Valle','Mar Abierto','Lago Norte'][Math.floor(track/2)]
 document.querySelector('canvas').style.filter='hue-rotate('+track*45+'deg)'
 id('heart').textContent=saved.has(track)?'♥':'♡'
 id('listen').classList.toggle('running',active)
 id('listen').setAttribute('aria-label',active?'Pausar':'Reproducir')
 id('sound').textContent=speakers[speaker]+'　·　'+volume.value+'%'
 document.querySelector('span').textContent=Math.floor(slider.value/60)+':'+String(slider.value%60).padStart(2,'0')
}
function start(i){track=(i+6)%6;slider.value=0;show()}
const keys=document.querySelectorAll('nav button')
keys[0].onclick=()=>start(track-1)
keys[1].onclick=()=>{active=!active;show()}
keys[2].onclick=()=>start(track+1)
id('heart').onclick=()=>{if(saved.has(track))saved.delete(track);else saved.add(track);show()}
function openPanel(audio){
 panel.querySelector('h2').textContent=audio?'Salida de audio':'Colección'
 panel.querySelector('label').hidden=!audio
 const list=panel.querySelector('section')
 list.replaceChildren()
 ;(audio?speakers:albums).forEach((name,i)=>{
 const item=document.createElement('button')
 item.textContent=name
 if(i===(audio?speaker:Math.floor(track/2)))item.className='current'
 item.onclick=()=>{if(audio){speaker=i;show()}else{active=true;start(i*2)}panel.close()}
 list.append(item)
 })
 panel.showModal()
}
id('library').onclick=()=>openPanel(false)
id('sound').onclick=()=>openPanel(true)
id('dismiss').onclick=()=>panel.close()
slider.oninput=volume.oninput=show
show()
setInterval(()=>{if(active){if(+slider.value>=239)start(track+1);else{slider.value++;show()}}},1000)
