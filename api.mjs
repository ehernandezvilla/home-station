export const scopes='streaming user-read-playback-state user-modify-playback-state playlist-read-private playlist-read-collaborative user-library-read user-library-modify user-follow-read user-read-recently-played user-top-read playlist-modify-private playlist-modify-public'
export function endpoint(action,value,method,device){
 if(device&&!/^[\w-]{1,128}$/.test(device))return
 const play='player/play'+(device?'?device_id='+device:'')
 const v=encodeURIComponent(value||'')
 if(method==='GET'){
 if(action==='player')return ['player?additional_types=track,episode']
 if(action==='player/devices')return [action]
 if(action==='queue')return ['player/queue']
 if(action==='recent')return ['player/recently-played?limit=50']
 if(action==='me')return ['me']
 if(action==='top'&&['artists','tracks'].includes(value))return ['top/'+value+'?limit=50']
 if(['savedalbums','shows'].includes(action)&&/^\d{1,6}$/.test(value))return [(action==='shows'?'shows':'albums')+'?limit=6&offset='+value]
 if(action==='episodes'&&/^[a-zA-Z0-9]+:\d{1,6}$/.test(value)){
  const [id,offset]=value.split(':')
  return ['shows/'+id+'/episodes?limit=40&offset='+offset]
 }
 if(action==='playlists'&&/^\d{1,5}$/.test(value))return ['playlists?limit=50&offset='+v]
 if(action==='search'){
  const match=/^(track|playlist|artist):(\d{1,3}):(.{1,160})$/u.exec(value)
  if(!match||Number(match[2])>994||!match[3].trim())return
  return ['search?'+new URLSearchParams({type:match[1],offset:match[2],limit:6,q:match[3]})]
 }
 if(action==='following'&&/^[a-zA-Z0-9]{0,40}$/.test(value||''))return ['following?type=artist&limit=50'+(value?'&after='+value:'')]
 if(action==='saved'&&/^\d{1,6}$/.test(value))return ['tracks?limit=40&offset='+value]
 if(['albums','album'].includes(action)&&/^[a-zA-Z0-9]+:\d{1,6}$/.test(value)){
  const [id,offset]=value.split(':')
  return [action==='album'?'albums/'+id+'/tracks?limit=40&offset='+offset:'artists/'+id+'/albums?include_groups=album,single&limit=6&offset='+offset]
 }
 if(action==='items'&&/^[a-zA-Z0-9]+:\d{1,6}$/.test(value)){
  const [id,offset]=value.split(':')
  return ['playlists/'+id+'/items?limit=40&offset='+offset]
 }
 if(action==='liked'&&/^spotify:track:\w+$/.test(value))return ['library/contains?uris='+v]
 }
 if(method!=='POST')return
 if(action==='shuffle'&&['true','false'].includes(value))return ['player/shuffle?state='+value,'PUT']
 if(action==='repeat'&&['off','context','track'].includes(value))return ['player/repeat?state='+value,'PUT']
 if(action==='enqueue'&&/^spotify:(track|episode):[a-zA-Z0-9]+$/.test(value))return ['player/queue?uri='+v,'POST']
 if(action==='addto'&&/^[a-zA-Z0-9]+:(track|episode):[a-zA-Z0-9]+$/.test(value)){
  const [list,type,id]=value.split(':')
  return ['playlists/'+list+'/items','POST',{uris:['spotify:'+type+':'+id]}]
 }
 if(action==='episode'&&/^spotify:episode:[a-zA-Z0-9]+$/.test(value))return [play,'PUT',{uris:[value]}]
 if(['next','previous'].includes(action))return ['player/'+action,'POST']
 if(['play','pause'].includes(action))return ['player/'+action,'PUT']
 if(action==='volume'&&/^\d{1,3}$/.test(value)&&+value<=100)return ['player/volume?volume_percent='+v,'PUT']
 if(action==='seek'&&/^\d{1,9}$/.test(value))return ['player/seek?position_ms='+v,'PUT']
 if(action==='track'&&/^spotify:track:[a-zA-Z0-9]+$/.test(value))return [play,'PUT',{uris:[value]}]
 if(action==='position'&&/^[a-zA-Z0-9]+:\d{1,6}$/.test(value)){
  const [id,index]=value.split(':')
  return [play,'PUT',{context_uri:'spotify:playlist:'+id,offset:{position:Number(index)}}]
 }
 if(action==='albumtrack'&&/^[a-zA-Z0-9]+:\d{1,6}$/.test(value)){
  const [id,index]=value.split(':')
  return [play,'PUT',{context_uri:'spotify:album:'+id,offset:{position:Number(index)}}]
 }
 if(action==='tracks'&&/^[a-zA-Z0-9]{22}(,[a-zA-Z0-9]{22}){0,49}$/.test(value))return [play,'PUT',{uris:value.split(',').map(id=>'spotify:track:'+id)}]
 if(action==='playlist'&&/^spotify:(playlist|album|artist):\w+$/.test(value))return [play,'PUT',{context_uri:value}]
 if(action==='start'&&value&&value.length<256)return ['player','PUT',{device_ids:[value],play:true}]
 if(action==='transfer'&&value&&value.length<256)return ['player','PUT',{device_ids:[value]}]
 if(['save','remove'].includes(action)&&/^spotify:track:\w+$/.test(value))return ['library?uris='+v,action==='save'?'PUT':'DELETE']
}
export async function request(s,[path,method='GET',body]){
 const root=/^(playlists\/|artists\/|albums\/|shows\/|search\?|me$)/.test(path)?'https://api.spotify.com/v1/':'https://api.spotify.com/v1/me/'
 const r=await fetch(root+path,{method,headers:{Authorization:'Bearer '+s.access,...(body?{'Content-Type':'application/json'}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)})
 if(r.status===429){
  const retry=Date.now()+1000*(Number(r.headers.get('retry-after'))||30)
  // An exhausted quota only affects this endpoint; a rate limit affects all.
  const quota=(await r.text().catch(()=>'')).includes('QUOTA_EXCEEDED')
  if(!quota)s.retry=retry
  return {error:429,retry,quota}
 }
 if(!r.ok)return {error:r.status}
 if(method!=='GET'){await r.body?.cancel().catch(()=>{});return {}}
 const text=await r.text()
 return text?JSON.parse(text):{}
}


