// Datos de ejemplo para ver y diseñar sin cuenta: index.html directo o /?demo. Admite ?skin=<nombre>.
const demo={uri:0,playing:true,at:Date.now()-64000,volume:65,shuffle:false,repeat:'off',liked:new Set(),extra:[]}
const demoSong=([name,artist],i)=>({uri:'spotify:track:demo'+String(i).padStart(18,'0'),name,duration_ms:180000+i*9000,artists:[{name:artist}],is_playable:true})
const demoSongs=[['Neón','Delta Club'],['Ráfaga','Circuito'],['Vector','Luz Azul'],['Fase dos','Mirador'],['Vértigo con un título bastante largo para la pantalla','Isla Sur'],['Satélite','Doble Vía']].map(demoSong)
const demoLists=['Energía','Enfoque','Después'].map((name,i)=>({uri:'spotify:playlist:demo'+i,name,owner:{id:'yo',display_name:'Demo'},items:{total:6}}))
function demoWeather(){
 const date=i=>new Date(Date.now()+i*86400000).toISOString().slice(0,10)
 return {at:Date.now(),place:'Demo',temp:24,feels:24,wind:9,code:2,day:true,sunrise:'06:32',sunset:'20:54',hours:[24,26,25,22,19,17,15,16].map((temp,i)=>({hour:String((12+i*2)%24).padStart(2,'0'),temp})),days:[0,1,2,3,45,61].map((code,i)=>({date:date(i),code,max:26-i,min:13}))}
}
async function demoApi(action,value='',method='GET'){
 const page=items=>({items,total:items.length,next:null}),count=demoSongs.length
 const start=i=>{demo.uri=(i+count)%count;demo.at=Date.now();demo.playing=true}
 const act={
  play(){demo.playing=true},pause(){demo.playing=false},next(){start(demo.uri+1)},previous(){start(demo.uri-1)},
  volume(){demo.volume=Number(value)},seek(){demo.at=Date.now()-Number(value)},shuffle(){demo.shuffle=value==='true'},repeat(){demo.repeat=value},
  save(){demo.liked.add(value)},remove(){demo.liked.delete(value)},enqueue(){demo.extra.push(demoSongs.find(t=>t.uri===value))},
  track(){start(demoSongs.findIndex(t=>t.uri===value))},tracks(){start(demoSongs.findIndex(t=>t.uri.endsWith(value.slice(0,22))))},
  position(){start(Number(value.split(':')[1]))},albumtrack(){start(Number(value.split(':')[1]))},playlist(){start(0)}
 }
 if(method==='POST'){act[action]?.();return {}}
 const album={uri:'spotify:album:demo',name:'Disco de ejemplo',artists:[{name:'Delta Club'}],album_type:'album',release_date:'1997-04-21'}
 const artist={uri:'spotify:artist:demo',name:'Delta Club'}
 return {
  player:()=>({is_playing:demo.playing,progress_ms:Date.now()-demo.at,shuffle_state:demo.shuffle,repeat_state:demo.repeat,device:{id:'demo',name:'Living',volume_percent:demo.volume},context:{uri:demoLists[0].uri},item:demoSongs[demo.uri]}),
  'player/devices':()=>({devices:[{id:'demo',name:'Living',is_active:true},{id:'cel',name:'Celular'}]}),
  playlists:()=>page(demoLists),items:()=>page(demoSongs.map(item=>({item}))),saved:()=>page(demoSongs.map(track=>({track}))),recent:()=>page(demoSongs.map(track=>({track}))),
  album:()=>page(demoSongs),albums:()=>page([album]),savedalbums:()=>page([{album}]),shows:()=>page([]),episodes:()=>page([]),
  top:()=>page(value==='artists'?[artist]:demoSongs),following:()=>({artists:page([artist])}),me:()=>({id:'yo'}),
  queue:()=>({currently_playing:demoSongs[demo.uri],queue:[...demo.extra,...demoSongs.slice(demo.uri+1)]}),
  liked:()=>[demo.liked.has(value)],search:()=>({tracks:page(demoSongs),artists:page([artist]),playlists:page(demoLists)})
 }[action]()
}
