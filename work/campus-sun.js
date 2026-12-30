// NOAA solar coordinates, apparent longitude and equation of time.
// Angles in degrees clockwise from true north. World +X east, -Z north.
const rad=Math.PI/180,lat=49.2606*rad,lon=-123.2460,day=86400000
const sin=x=>Math.sin(x*rad), cos=x=>Math.cos(x*rad)
const zone=new Intl.DateTimeFormat('en',{timeZone:'America/Vancouver',timeZoneName:'shortOffset'})
export function offsetHours(ms){
 if(ms>=Date.UTC(2026,2,8,10))return 7
 const [h,m]=zone.formatToParts(new Date(ms)).find(p=>p.type==='timeZoneName').value.slice(4).split(':')
 return Number(h)+Number(m||0)/60
}
export const localISO=ms=>new Date(+ms-offsetHours(+ms)*3600000).toISOString()
export function fromLocal(ymd,min){
 let t=Date.parse(ymd+'T00:00Z')+min*60000
 let a=t+7*3600000
 return new Date(t+offsetHours(a)*3600000)
}
export function positionAt(date){
 const ms=+date,t=(ms/day-10957.5)/36525
 const l=(280.46646+t*(36000.76983+.0003032*t))%360
 const m=357.52911+t*(35999.05029-.0001537*t),e=.016708634-t*(.000042037+.0000001267*t)
 const c=sin(m)*(1.914602-t*(.004817+.000014*t))+sin(2*m)*(.019993-.000101*t)+sin(3*m)*.000289
 const w=125.04-1934.136*t,lambda=l+c-.00569-.00478*sin(w)
 const eps=23+(26+(21.448-t*(46.815+t*(.00059-.001813*t)))/60)/60+.00256*cos(w)
 const k=Math.tan(eps*rad/2)**2
 const eq=4/rad*(k*sin(2*l)-2*e*sin(m)+4*e*k*sin(m)*cos(2*l)-.5*k*k*sin(4*l)-1.25*e*e*sin(2*m))
 const dec=Math.asin(sin(eps)*sin(lambda)),h=(ms%day/day*360+eq/4+lon-180)*rad
 const a=Math.cos(dec)*Math.cos(h),b=Math.sin(dec)
 const x=-Math.cos(dec)*Math.sin(h),y=Math.sin(lat)*b+Math.cos(lat)*a,z=Math.sin(lat)*a-Math.cos(lat)*b
 return {x,y,z,elevation:Math.asin(y)/rad,azimuth:(Math.atan2(x,-z)/rad+360)%360,eq}
}
export const isDaytime=date=>positionAt(date).elevation>=-.833
const labels=['Astronomical','Nautical','Civil','Sun']
export function almanac(ymd){
 const zero=Date.parse(ymd+'T00:00Z')
 let noon=zero+12*3600000
 for(let i=0;i<4;i++)noon=zero+(720-4*lon-positionAt(noon).eq)*60000
 const row=(label,t)=>({label,date:new Date(Math.round(t)),...positionAt(t)})
 function crossing(angle,i,pm){
  let a=noon-(pm?0:day/2),b=a+day/2
  if(positionAt(pm?b:a).elevation>angle||positionAt(noon).elevation<angle)return null
  for(let j=0;j<26;j++){
   const mid=(a+b)/2
   if((positionAt(mid).elevation<angle)!==pm)a=mid
   else b=mid
  }
  const label=i===3?(pm?'Sunset':'Sunrise'):labels[i]+(pm?' dusk':' dawn')
  return row(label,(a+b)/2)
 }
 const angles=[-18,-12,-6,-.833]
 return [...angles.map((x,i)=>crossing(x,i,false)),row('Solar noon',noon),...angles.map((x,i)=>crossing(x,i,true)).reverse()]
}
