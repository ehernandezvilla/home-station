const $=id=>document.getElementById(id)
const icon=d=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
$('like').innerHTML=icon('M12 21 3 12C-3 4 7 0 12 6 17 0 27 4 21 12Z')
$('prev').innerHTML=icon('M4 4h3v16H4z M20 4 8 12l12 8Z')
$('next').innerHTML=icon('M17 4h3v16h-3z M4 4l12 8-12 8Z')
$('lists').insertAdjacentHTML('afterbegin',icon('M2 5h18v2H2zm0 5h11v2H2zm0 5h9v2H2zm14-5 7 5-7 5z'))
const mixes=['Atardecer','Concentración','Domingo']
const songs=[['Última luz','Costa Sur',228],['Órbita','Estudio Azul',194],['Río claro','Los Cerros',212]]
const devices=['Living','Computador','Celular']
let song=0,mix=0,device=0,playing=false,volume=65
const likes=new Set()
const format=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
function fill(el){el.style.setProperty('--value',el.value/(el.max||100)*100+'%')}
function position(t){$('seek').value=t;$('pos').textContent=format(t);fill($('seek'))}
function render(){
 const [title,artist,duration]=songs[song]
 document.querySelector('h1').textContent=title
 document.querySelector('p').textContent=artist
 document.querySelector('.art').style.filter='hue-rotate('+song*95+'deg)'
 $('mix').textContent=mixes[mix]
 $('seek').max=duration
 $('end').textContent=format(duration)
 $('like').setAttribute('aria-pressed',likes.has(song))
 $('play').innerHTML=icon(playing?'M5 4h5v16H5zm9 0h5v16h-5z':'M6 3 21 12 6 21Z')
 $('play').setAttribute('aria-label',playing?'Pausar':'Reproducir')
 $('device').innerHTML=icon('M5 1h14v22H5ZM8 15a4 4 0 1 0 8 0 4 4 0 1 0-8 0M10 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0')+devices[device]+' ⌄'
}
function change(i){song=(i+songs.length)%songs.length;render();position(0)}
$('play').onclick=()=>{playing=!playing;render()}
$('next').onclick=()=>change(song+1)
$('prev').onclick=()=>change(song-1)
$('like').onclick=()=>{if(likes.has(song))likes.delete(song);else likes.add(song);render()}
$('seek').oninput=()=>position(+$('seek').value)
function sound(){
 const v=+$('vol').value
 if(v)volume=v
 $('mute').setAttribute('aria-label',v?'Silenciar':'Restaurar volumen')
 $('mute').innerHTML=icon('M2 9H7L13 4V20L7 15H2Z '+(v?'M16 7Q23 12 16 17L17 19Q27 12 17 5Z':'M15 10l1-1 6 6-1 1zM15 15l6-6 1 1-6 6z'))
 document.querySelector('output').textContent=v+'%'
 fill($('vol'))
}
$('vol').oninput=sound
$('mute').onclick=()=>{$('vol').value=+$('vol').value?0:volume;sound()}
const modal=document.querySelector('dialog')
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
$('device').onclick=()=>choose('Dispositivo',devices,device,i=>{device=i;render()})
$('lists').onclick=()=>choose('Playlists',mixes,mix,i=>{mix=i;playing=true;change(i)})
function clock(){document.querySelector('time').textContent=new Date().toTimeString().slice(0,5)}
render();sound();clock();position(82)
setInterval(()=>{
 clock()
 if(!playing)return
 const t=+$('seek').value+1
 if(t>=songs[song][2])change(song+1)
 else position(t)
},1000)
