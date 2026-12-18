// Distinct public approaches. The camera can pan, never move the user.
// Entries: [chapter, road, u, v, compass degrees, seconds, [metres, relative yaw]...]
const tours=[
  ['University Commons','University Commons',-242.2,67,332,18,
    [[0,-30],[19,-54],[45,-34],[70,-5],[95,-44],[108,-34]]],
  ['Libraries and Ladner Clock','Main Mall',-440.4,-116,332,23,
    [[0,25],[37,64],[54,-16],[71,-72],[91,-63],[122,9],[145,0]]],
  ['Brock Hall to Allard Hall','East Mall',-248.4,-201,332,44,
    [[0,-25],[35,-60],[67,-71],[94,-19],[124,12],[167,0],[213,-31],[250,-73],[278,-69]]],
  ['Engineering to Reconciliation Pole','Main Mall',-437.4,390,152,52.5,
    [[0,-8],[26,-32],[49,44],[80,13],[122,31],[160,0],[206,10],[239,49],[262,70],[277,12],[292,-25],[303,-81],[311,-102],[327,-30],[335,0]]],
  ['Music Building to Asian Centre','Memorial Road',-479,-267,242,43,
    [[0,-37],[40,-62],[64,-27],[85,-69],[106,-24],[147,2],[178,-18],[211,-33],[238,-75],[263,-54],[275,-40]]],
  ['North Mall to Rose Garden','Main Mall',-438.8,-343,332,17,
    [[0,-16],[44,0],[62,-25],[80,12],[108,17]]]
];
const c=Math.cos(28*Math.PI/180),s=Math.sin(28*Math.PI/180);
function route(i,night){
  const [title,road,u,v,bearing,seconds]=tours[i],round=i+3;
  return {round,key:'rings-'+round+(night?'-night':'-day'),title,road,seconds,
    x:+(c*u+s*v).toFixed(5),z:+(-s*u+c*v).toFixed(5),bearing,pitch:round===6?41:35,
    hfov:89,followDistance:6.85,mode:'bike',cloud:.12,guided:true,
    date:night?'2025-06-15T06:10:00Z':'2025-06-15T00:48:00Z'};
}
const entries=Object.fromEntries(tours.flatMap((_,i)=>[route(i,false),route(i,true)]).map(r=>[r.key,r]));
function turn(player,view){
  if(player.mode!=='bike'||!view?.round)return 0;
  const shots=tours[view.round-3][6],dir=Math.PI-view.bearing*Math.PI/180;
  const dx=player.p[0]-view.x,dz=player.p[1]-view.z,along=dx*Math.sin(dir)+dz*Math.cos(dir);
  const offset=Math.abs(dx*Math.cos(dir)-dz*Math.sin(dir));
  const mask=Math.max(0,1-offset/2)*Math.max(0,1-(1-Math.cos(player.yaw-dir))*6);
  if(!mask||along< -2)return 0;
  for(let i=1;i<shots.length;i++){
    const [a,A]=shots[i-1],[b,B]=shots[i];
    if(along>b)continue;
    const f=Math.max(0,(along-a)/(b-a));
    return mask*(A+(B-A)*f*f*(3-2*f))*Math.PI/180;
  }
  const [last,yaw]=shots.at(-1);
  return mask*yaw*Math.PI/180*Math.max(0,1-(along-last)/10);
}
module.exports={turn,entries};
