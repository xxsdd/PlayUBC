import * as T from 'three';

// UBC tree survey, in world.trees order. Each row is the tree index, DBH in
// centimetres, and two recorded crown diameters in metres. These 38 existing
// trees form the two Main Mall rows from the fountain past the library plaza.
export const libraryOaks=new Map([
  [9278,145,28.7,24.4],[8621,18,7.9,7.4],[6272,48,15.2,14.7],[8521,22,8.6,7.3],
  [6218,49,13.7,13.7],[6262,56,13.1,13.1],[8522,48,15.2,14.8],[9269,50,15.9,15.2],
  [8560,50,16.3,15.3],[8628,45,16.2,15],[2888,27,11.3,9.6],[8571,51,17.4,14.8],
  [8528,89,25.2,20.9],[8540,98,25.6,19.3],[8520,129,27.7,24.9],[8531,100,28.5,24.3],
  [8589,115,22.6,21],[8567,50,17.3,16.8],[8535,98,26,18.5],[8536,46,15.2,14.7],
  [8525,80,18.8,10.6],[8595,43,16.2,13.9],[8538,28,12.3,4.6],[8557,73,19.8,14.6],
  [8537,116,28.3,18.4],[9272,14,5.7,5.7],[9266,83,25.9,16.4],[8578,40,15.3,14.8],
  [8599,91,25.6,20.1],[8568,113,29.8,21.6],[8539,44,20.3,14.3],[8529,86,22.8,14.5],
  [8594,84,14.6,11.9],[8586,46,13.8,12.5],[8570,20,7.2,6.2],[8616,70,15.5,11.2],
  [8575,69,15.8,13],[8530,62,13.8,10.5]
].map(([i,dbh,major,minor])=>[i,{dbh:dbh*.01,major,minor}]));

const p=(x,y,z)=>new T.Vector3(x,y,z);
const ray=angle=>p(Math.sin(angle),0,Math.cos(angle));
function curve(a,b,c,t){
  const u=1-t;return a.clone().multiplyScalar(u*u).addScaledVector(b,2*u*t).addScaledVector(c,t*t);
}

// mall3.jpg, plaza0.jpg. A continuous bole gives rise to low spreading
// arms, offset secondary forks and a broken upper dome. The coarse crown
// retains every scaffold, so moving away cannot relocate whole branches.
export function libraryOakCrown(fine,leafy,rand,limb,bough,frond){
  const phase=rand()*2*Math.PI;
  const base=p(0,.046,0),knee=p(-.012,.158,.008),fork=p(.011,.316,-.009);
  limb(p(0,-.004,0),base,.032,.021);
  bough(base,knee,fork,.021,.0155);

  for(let j=0;j<6;j++){
    const angle=phase+j*2.39996+(rand()-.5)*.44;
    const dir=ray(angle),side=ray(angle+Math.PI*.5);
    const f=j/5,foot=curve(base,knee,fork,.58+.42*f);
    const sweep=.215-.132*f+.032*rand();
    const bend=foot.clone().addScaledVector(dir,sweep*.57).addScaledVector(side,(rand()-.5)*.101);
    bend.y+=.061+.127*f;
    const heel=foot.clone().addScaledVector(dir,sweep*.76).addScaledVector(side,(rand()-.5)*.074);
    heel.y+=.122+.228*f;
    const elbow=heel.clone().addScaledVector(dir,sweep*.38).addScaledVector(side,(rand()-.5)*.098);
    elbow.y+=.077+.074*f;
    const top=foot.clone().addScaledVector(dir,sweep).addScaledVector(side,(rand()-.5)*.140);
    top.y=.563+.286*f+.067*rand();
    bough(foot,bend,heel,.0108+.0018*f,.0066);
    bough(heel,elbow,top,.0066,.0025);

    for(let k=0;k<4;k++){
      const hand=(k+j)%2?1:-1;
      const start=k===0?curve(foot,bend,heel,.69):curve(heel,elbow,top,[0,.06,.43,.86][k]);
      const a=angle+hand*(.48+rand()*.81)-(k===3?.3*hand:0);
      const out=ray(a),lateral=ray(a+Math.PI*.5);
      const span=(.254-.083*f-.017*k)*(.86+.25*rand());
      const joint=start.clone().addScaledVector(out,span*.55).addScaledVector(lateral,hand*.061);
      joint.y+=.008+.082*rand();
      const tip=start.clone().addScaledVector(out,span).addScaledVector(lateral,-hand*.019);
      tip.y=Math.min(.907,start.y+.065+.048*f+.065*rand());
      bough(start,joint,tip,.0061-k*.00091,.0014);
      // Alternating terminal fans grow from the arm, not the tree centre.
      // Their lower edges fall below the parent twig, admitting shafts of
      // sunlight through small breaks between fans.
      for(let m=0;m<4;m++){
        const s=m%2?1:-1;
        const origin=curve(start,joint,tip,.23+m*.246);
        const heading=a+s*(.46+rand()*1.18);
        const direction=ray(heading),across=ray(heading+Math.PI*.5);
        const end=origin.clone().addScaledVector(direction,.055+.055*rand());
        end.y=Math.min(.932,origin.y+.056*(m===2?-.41:1)+.047*(rand()-.32));
        const high=end.clone().addScaledVector(direction,.042).addScaledVector(across,.056*s);
        high.y+=.037+.032*rand();
        const low=end.clone().addScaledVector(across,-s*(.064+.028*rand())).addScaledVector(direction,.024);
        low.y-=.025+.060*rand()*(1-f*.85);
        const level=.70+.29*end.y+.16*rand();
        if(!fine&&m===2)continue;
        limb(origin,end,.0025,.0007);
        const root=origin.clone().lerp(end,.44);
        if(!leafy){
          frond(root,high,.040,.010,.88);
          if(fine)frond(root,low,.032,.005,.83);
          continue;
        }
        frond(origin,high,.065,.021,level,1);
        frond(root,low,.061,.016,level*.93,1);
        if(fine){
          const tip=end.clone().addScaledVector(direction,.068).addScaledVector(across,.015*s);
          tip.y+=m===2?-.055:.008;
          frond(root,tip,.042,.011,level*1.04,0);
        }
      }
    }
    for(let k=0;k<4;k++){
      const out=ray(angle+k*1.571),apex=top.clone().addScaledVector(out,.090);
      apex.y+=.028+.043*rand();
      const start=curve(heel,elbow,top,.85);
      limb(start,apex,.0024,.0006);
      for(let s=0;s<(leafy?2:1);s++){
        const edge=apex.clone().addScaledVector(ray(angle+k*1.57+(s?1:-1)),.073);
        edge.y+=s?.023:.003;
        frond(start.clone().lerp(apex,.51),edge,leafy?.067:.040,.020,1.06,leafy?1:undefined);
      }
    }
  }
}

