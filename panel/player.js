const q=s=>document.querySelector(s)
const templates={pulso:q('#pulso').content,aurora:q('#aurora').content}
const lists=['Energía','Enfoque','Después']
const tracks=[['Neón','Delta Club'],['Ráfaga','Circuito'],['Vector','Luz Azul'],['Fase dos','Mirador'],['Vértigo','Isla Sur'],['Satélite','Doble Vía']]
const outputs=['Living','Celular','Computador']
const likes=new Set()
let theme='pulso',track=0,playing=false,volume=65,seconds=64,device=0
try{if(['aurora','bruma'].includes(localStorage.getItem('station.theme')))theme='aurora'}catch{}

function progress(){
 q('input').value=seconds
 const time=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
 if(theme==='pulso'){
  q('time').textContent='0'+time
  document.querySelectorAll('#timeline i').forEach((bar,i)=>bar.classList.toggle('on',i<71*seconds/180))
 }else {q('#pos').textContent=time;fill(q('#seek'));clock()}
}
function render(){
 const [title,artist]=tracks[track],list=Math.floor(track/2)
 q('h1').textContent=title
 const liked=likes.has(track)
 q('[aria-label="Favorito"]').setAttribute('aria-pressed',liked)
 if(theme==='pulso'){
  q('strong').textContent=artist
  q('#count').textContent='PISTA 0'+(track+1)+' / 06'
  q('#go').textContent=playing?'Ⅱ   PAUSAR':'▶   REPRODUCIR'
  q('#star').textContent=liked?'★':'☆'
  q('#source').textContent=outputs[device].toUpperCase()+' ↗'
  document.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-pressed',i===list))
  q('output').textContent=volume+'%'
 }else{

  q('#mix').textContent=lists[list]
  q('p').textContent=artist
  q('.art').style.filter='hue-rotate('+track*45+'deg)'
   $('play').innerHTML=icon(playing?'M5 4h5v16H5zm9 0h5v16h-5z':'M6 3 21 12 6 21Z')
  q('#play').setAttribute('aria-label',playing?'Pausar':'Reproducir')
  q('#device').textContent=outputs[device]+' ▾'
  q('#vol').value=volume
  sound()
 }
 progress()
}
function jump(i){track=(i+tracks.length)%tracks.length;seconds=0;render()}
function selectList(i){playing=true;jump(i*2)}
function pulso(){
 const bars=document.createElement('div')
 q('#timeline').prepend(bars)
 for(let i=0;i<71;i++){
  const bar=document.createElement('i')
  bar.style.height=12+Math.abs(Math.sin(i*.26)*Math.cos(i*1.8))*76+'px'
  bars.append(bar)
 }
 lists.forEach((name,i)=>{
  const key=document.createElement('button')
  key.innerHTML='<span>0'+(i+1)+'</span>'+name
  key.onclick=()=>selectList(i)
  q('nav').append(key)
 })
 q('#plus').onclick=()=>{volume=Math.min(100,volume+5);render()}
 q('#minus').onclick=()=>{volume=Math.max(0,volume-5);render()}
 q('#source').onclick=()=>q('dialog').showModal()
 q('form').onsubmit=e=>{
  const i=outputs.indexOf(e.submitter.textContent)
  if(i>=0){device=i;render()}
 }
}
﻿const $=id=>document.getElementById(id)
const icon=d=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>'

let lastVolume=65
function fill(el){el.style.setProperty('--value',el.value/(el.max||100)*100+'%')}
function clock(){document.querySelector('time').textContent=new Date().toTimeString().slice(0,5)}
function sound(){
 if(volume)lastVolume=volume
 const v=volume
  $('mute').innerHTML=icon('M2 9H7L13 4V20L7 15H2Z '+(v?'M16 7Q23 12 16 17L17 19Q27 12 17 5Z':'M15 10l1-1 6 6-1 1zM15 15l6-6 1 1-6 6z'))
 $('mute').setAttribute('aria-label',v?'Silenciar':'Restaurar volumen')
 q('output').textContent=v+'%'
 fill($('vol'))
}
function aurora(){
 $('like').innerHTML=icon('M12 21 3 12C-3 4 7 0 12 6 17 0 27 4 21 12Z')
$('back').innerHTML=icon('M4 4h3v16H4z M20 4 8 12l12 8Z')
$('forward').innerHTML=icon('M17 4h3v16h-3z M4 4l12 8-12 8Z')
$('lists').insertAdjacentHTML('afterbegin',icon('M2 5h18v2H2zm0 5h11v2H2zm0 5h9v2H2zm14-5 7 5-7 5z'))

 const modal=q('dialog')
 $('close').onclick=()=>modal.close()
 function choose(title,items,current,select){
 modal.querySelector('b').textContent=title
 $('options').replaceChildren()
 items.forEach((text,i)=>{
 const b=document.createElement('button')
 b.textContent=text
 if(i===current)b.className='selected'
 b.onclick=()=>{select(i);modal.close()}
 $('options').append(b)
 })
 modal.showModal()
}

 $('device').onclick=()=>choose('Dispositivo',outputs,device,i=>{device=i;render()})
 $('lists').onclick=()=>choose('Playlists',lists,Math.floor(track/2),selectList)
 $('vol').oninput=e=>{volume=+e.target.value;sound()}
 $('mute').onclick=()=>{volume=volume?0:lastVolume;render()}
}
setInterval(()=>{if(theme==='aurora')clock()},10000)
function mount(){
 document.querySelectorAll('link.pulso,link.aurora').forEach(link=>link.media=link.className===theme?'all':'not all')
 document.body.className=theme;document.body.replaceChildren(templates[theme].cloneNode(true))
 if(theme==='pulso')pulso()
 else aurora()
 q('.theme').onclick=()=>{
  theme=theme==='pulso'?'aurora':'pulso'
  try{localStorage.setItem('station.theme',theme)}catch{}
  mount()
 }
 addSettings()
 if(live)return bindLive()
 q('#back').onclick=()=>jump(track-1)
 q('#forward').onclick=()=>jump(track+1)
 q('#go,#play').onclick=()=>{playing=!playing;render()}
 q('#star,#like').onclick=()=>{likes.has(track)?likes.delete(track):likes.add(track);render()}
 q('input').oninput=e=>{seconds=+e.target.value;progress()}
 render()
}
mount()
setInterval(()=>{
 if(live||!playing)return
 if(++seconds>=180)jump(track+1)
 else progress()
},1000)

if(live)startLive()

