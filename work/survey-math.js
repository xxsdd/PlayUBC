import {elevation,lobbyDoors} from './survey-faces.js';

// Mathematics Building. The west courts expose the undercroft as the
// grade drops. Local elevation follows the eaves, not successive DEM samples.
const plaster='#beb9ac',edge='#d7d8ce',frame='#4a5252',sash='#d0d0c6';
export function maths(g,b){
  const r=b[3][0],h=b[1];
  for(let j=0;j<r.length;j++){
    const f=elevation(g,r,j),{L,panel,box}=f;
    const lo=Math.min(f.grade(0),f.grade(L))-.28;
    const front=j===21;
    panel(0,L,lo,h,0,plaster,'stone');
    panel(0,L,lo,-.16,.021,'#8b8a80','concrete');
    box(L*.5,h,.055,L+.012,.145,.25,frame);
    box(L*.5,4.82,.031,L,.126,.095,'#9c998f','concrete');
    if(L<3.1)continue;
    const groups=Math.max(1,Math.round(L/(j===19?6.2:5.52))),w=L/groups;
    for(let k=0;k<groups;k++){
      const x=(k+.5)*w;
      const divided=front?2:Math.max(2,Math.round((w-1.13)/1.08));
      const span=Math.min(w-.87,divided*1.18),l=x-span/2;
      if(k>0)box(k*w,5.8,.125,.156,11.73,.151,'#837e73');
      for(const [f0,y,t]of [[0,1.05,3.94],[1,5.85,8.76],[-1,-3.53,-1.04]]){
        if((front&&!f0)||(f0<0&&f.grade(x)>-3.8))continue;
        panel(l-.068,l+span+.068,y-.11,t+.16,.041,frame);
        for(let n=0;n<divided;n++){
          const u=l+n*span/divided,v=u+span/divided;
          panel(u,v,y,t,.062,sash);
          panel(u+.048,v-.048,y+.062,t-.076,.073,'#82969c',(n+3*k+f0+j)%5<2?'warmglass':'glass');
          panel(u,v,t-.72,t-.647,.096,sash);
          panel(u,v,y+.76,y+.815,.096,sash);
          panel((u+v)/2-.022,(u+v)/2+.022,t-.72,t,.091,sash);
        }
        box(x,y-.084,.112,span+.32,.134,.23,edge,'concrete');
        box(x,t+.082,.085,span+.22,.092,.175,edge);
      }
    }
    if(front){
      const y=f.grade(L/2)+.054;
      panel(0,L,y,4.45,.118,frame);
      lobbyDoors(g,f,L/2,y,.164,sash);
      box(L/2,y+2.68,.5,L-.08,.188,1,plaster,'concrete');
      box(L/2,y+2.56,.62,.85,.045,.19,'#ffebc1','light');
    }
  }
}
