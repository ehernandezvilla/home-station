function paisaje(){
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
ctx.fillStyle='#180f283d'
for(let x of [18,72,119,682,735,791])pine(x,480,125+rand()*184)
}
