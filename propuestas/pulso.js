const q=s=>document.querySelector(s)
const sets=['Energía','Enfoque','Después']
const tracks=[['Neón','Delta Club'],['Ráfaga','Circuito'],['Vector','Luz Azul'],['Fase dos','Mirador'],['Vértigo','Isla Sur'],['Satélite','Doble Vía']]
let n=0,run=false,vol=65
const fav=new Set(),range=q('input'),bars=document.createElement('div')
q('#timeline').prepend(bars)
for(let i=0;i<71;i++){
 const bar=document.createElement('i')
 bar.style.height=12+Math.abs(Math.sin(i*.26)*Math.cos(i*1.8))*76+'px'
 bars.append(bar)
}
function progress(t){
 range.value=t
 q('time').textContent='0'+Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
 Array.from(bars.children).forEach((b,i)=>b.classList.toggle('on',i<71*t/180))
}
function paint(){
 q('#count').textContent='PISTA 0'+(n+1)+' / 06'
 q('h1').textContent=tracks[n][0]
 q('strong').textContent=tracks[n][1]
 q('#go').textContent=run?'Ⅱ   PAUSAR':'▶   REPRODUCIR'
 q('#star').textContent=fav.has(n)?'★':'☆'
 document.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-pressed',i===Math.floor(n/2)))
 q('output').textContent=vol+'%'
}
function jump(index){n=(index+6)%6;progress(0);paint()}
sets.forEach((s,i)=>{
 const key=document.createElement('button')
 key.innerHTML='<span>0'+(i+1)+'</span>'+s
 key.onclick=()=>{run=true;jump(i*2)}
 q('nav').append(key)
})
q('#back').onclick=()=>jump(n-1)
q('#forward').onclick=()=>jump(n+1)
q('#go').onclick=()=>{run=!run;paint()}
q('#star').onclick=()=>{fav.has(n)?fav.delete(n):fav.add(n);paint()}
q('#plus').onclick=()=>{vol=Math.min(100,vol+5);paint()}
q('#minus').onclick=()=>{vol=Math.max(0,vol-5);paint()}
q('#source').onclick=()=>q('dialog').showModal()
q('form').onsubmit=e=>{if(e.submitter.textContent!=='Cerrar')q('#source').textContent=e.submitter.textContent.toUpperCase()+' ↗'}
range.oninput=()=>progress(+range.value)
setInterval(()=>{if(run) +range.value>=179?jump(n+1):progress(+range.value+1)},1000)
paint();progress(64)
