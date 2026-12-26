// TransLink GTFS Static, 2026-12-18. Campus V12 timetable subset.
// Route and arrival data used in this product or service is provided by permission of TransLink. TransLink assumes no responsibility for the accuracy or currency of the Data used in this product or service.
// Each pattern holds the route, bay, direction, headsign, shape and stop offsets (seconds).
// Store each departure series as a first minute and successive intervals in minutes.
// Tie ranks restore feed order when simultaneous trips share unloading bays.
// Share the static feed with both renderer targets via the asset catalog.
import feed from './campus-gtfs.json' with {type:'json'};
const {patterns,trips,network}=feed;
// A-Z represent 0 to 25 minutes. Longer intervals use their decimal value and a period.
const services=trips.map(([series,ranks])=>{
  const minutes=[];
  for(const [id,start,intervals] of series){
    let t=start;
    (minutes[t]??=[]).push(id);
    for(const [gap] of intervals.matchAll(/[A-Z]|[0-9]+[.]/g)){
      t+=gap.length===1?gap.charCodeAt(0)-65:parseInt(gap,10);
      (minutes[t]??=[]).push(id);
    }
  }
  const trips=[];
  let pos=0;
  minutes.forEach((ids,minute)=>{
    while(ids.length){
      const key=ids.splice(ids.length>1?Number(ranks[pos++]):0,1)[0];
      const [route,bay,out,name,shape,...offsets]=patterns[key];
      trips.push([route,bay,out,name,shape,...offsets.map(offset=>minute*60+offset)]);
    }
  });
  return trips;
});
const calendars=[[13],[0,4,8],[2,6,8],[10],[0,6,8],[0,6,8,12],[1,5,9],[3,7,9],[11],[14],[1,7,9]];
const dates=Object.fromEntries(Array.from('ABBBCDABBBBCDABBBBCDABEABCDABBBBCDAABBBCDABBBBCDABBBBCDABBBBCDABEABCDABBBBCDABBBBCDABBBBCDABBBBCDABBBBCDABBBBADABBBFADAGGGGHIJGGGGHIJGGGGHIJGGGGHIJGGGGHIJGGGGHIJJGGGHIJGGGGHIJGGGGHIJGGGGHIJGGGGHIJGGGKJIJKGGGHIJGGGGHIJGGGGHIJ',(code,i)=>[
  new Date(Date.UTC(2026,8,7+i)).toISOString().slice(0,10),calendars[code.charCodeAt(0)-65]
]));
export const westSchedule={...network,dates,services};
const lines=westSchedule.lines;
lines['325344']=lines['321484'];
lines['325345']=lines['321485'];
