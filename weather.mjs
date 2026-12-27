// Santiago. Coordenadas aproximadas de la comuna.
const url='https://api.open-meteo.com/v1/forecast?'+new URLSearchParams({
 latitude:'-33.45',longitude:'-70.67',timezone:'America/Santiago',forecast_days:'6',
 current:'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day',
 hourly:'temperature_2m',
 daily:'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset'
})
let last=null,next=0,pending=null
export function shape(d,at=Date.now()){
 const c=d.current,h=d.hourly,y=d.daily
 const from=Math.max(0,h.time.findIndex(t=>t.slice(0,13)>=c.time.slice(0,13)))
 return {
  at,place:'Santiago',temp:Math.round(c.temperature_2m),feels:Math.round(c.apparent_temperature),
  wind:Math.round(c.wind_speed_10m),code:c.weather_code,day:!!c.is_day,
  sunrise:y.sunrise[0].slice(11,16),sunset:y.sunset[0].slice(11,16),
  hours:Array.from({length:8},(_,i)=>from+i*2).filter(i=>h.time[i]).map(i=>({hour:h.time[i].slice(11,13),temp:Math.round(h.temperature_2m[i])})),
  days:y.time.map((date,i)=>({date,code:y.weather_code[i],max:Math.round(y.temperature_2m_max[i]),min:Math.round(y.temperature_2m_min[i])}))
 }
}
export function weather(){
 if(Date.now()<next)return last
 pending??=(async()=>{
  try{
   const r=await fetch(url,{signal:AbortSignal.timeout(10000)})
   if(!r.ok)throw Error()
   last=shape(await r.json())
   next=Date.now()+1800000
  }catch{next=Date.now()+60000}
  finally{pending=null}
  return last
 })()
 return pending
}
