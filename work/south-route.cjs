// All camera and regression paths use the same survey axis. Heading is
// clockwise from north. The bicycle always uses normal input and physics.
const c=Math.cos(28*Math.PI/180),s=Math.sin(28*Math.PI/180);
const drift=1.24/570;
const bearing=152-Math.atan(drift)*180/Math.PI;
function ride(v,night,guided=false){
  const u=-438.6+drift*(v+23);
  return {x:+(c*u+s*v).toFixed(5),z:+(-s*u+c*v).toFixed(5),bearing,
    pitch:guided?36:9,hfov:guided?88:84,followDistance:guided?6.6:4.3,mode:'bike',cloud:.13,guided,
    date:night?'2025-06-15T06:10:00Z':'2025-06-15T00:48:00Z'};
}
const shots=[[-23,-26],[-1,-54],[27,-68],[57,-18],[72,-26],[88,-48],
  [130,0],[212,0],[250,30],[276,54],[300,78],[332,53],[371,4],[392,-13],
  [419,47],[440,68],[466,16],[486,43],[509,66],[524,71],[553,4]];
function tourTurn(player,view){
  if(!view?.guided||player.mode!=='bike')return 0;
  const [x,z]=player.p,u=c*x-s*z,v=s*x+c*z;
  const cross=Math.abs(u+438.6-drift*(v+23));
  const limit=Math.max(0,1-cross/2)*Math.max(0,1-Math.abs(Math.sin(player.yaw-(Math.PI-bearing*Math.PI/180)))*2);
  if(v<shots[0][0]-.1||v>shots[shots.length-1][0]||!limit)return 0;
  const i=shots.findIndex(([a])=>v<=a);
  if(i<=0)return limit*shots[0][1]*Math.PI/180;
  const [a,A]=shots[i-1],[b,B]=shots[i],f=(v-a)/(b-a);
  return limit*(A+(B-A)*f*f*(3-2*f))*Math.PI/180;
}
module.exports={ride,tourTurn};
