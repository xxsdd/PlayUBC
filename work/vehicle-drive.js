// Audio-only gearbox. Gear speeds are m/s at redline, not physics limits.
const specs={
  ferrari:{idle:975,limit:7400,gears:[17,25.5,34,43,52],cut:.17},
  moto:{idle:1350,limit:13400,gears:[12.8,19.3,25.8,32,39],cut:.13}
};
const unit=x=>Math.max(0,Math.min(1,x));
const ease=(x,target,dt,tau)=>x+(target-x)*(1-Math.exp(-dt/tau));

export function transmission(mode,initialSpeed=0){
  const {idle,limit,gears,cut}=specs[mode];
  let gear=0,previous=Math.abs(initialSpeed),load=0,rpm=idle;
  while(gear<gears.length-1&&previous>.87*gears[gear])gear++;
  let shiftAt=-10,lastRatio=0,popAt=-10,hitAt=-10,lastTime,wasPulling=false;
  return function update(t,speed,throttle,boost,braking,impact=0){
    const v=Math.abs(speed),dt=lastTime==null?1/60:Math.min(.2,Math.max(0,t-lastTime));
    lastTime=t;
    const reversing=speed<0,gas=!braking&&throttle*speed>0?unit(Math.abs(throttle)):0;
    let shift=0;
    if(reversing||v<1){gear=0;shiftAt=-10}
    else if(t-shiftAt>.24){
      if(gas&&v>gears[gear]*(boost?.94:.82)&&gear<gears.length-1)shift=1;
      else if(gear&&v<gears[gear]*.45)shift=-1;
      if(shift){lastRatio=1/gears[gear];gear+=shift;shiftAt=t}
    }
    // Cross over to the next ratio without cutting the engine out.
    const progress=unit((t-shiftAt)/cut);
    const blend=progress*progress*(3-2*progress);
    const ratio=(1-blend)*lastRatio+blend/gears[gear];
    const accel=unit((v-previous)/Math.max(.001,dt*4));
    const demand=gas*(.36+.64*accel)*(boost?1:.85);
    const pop=mode==='ferrari'&&wasPulling&&!gas&&v>6&&!impact&&rpm>3900&&t-popAt>1.45;
    if(pop)popAt=t;
    const hit=impact>=2&&t-hitAt>.45?impact:0;
    if(hit)hitAt=t;
    wasPulling=gas>.5&&!reversing;
    previous=v;
    load=ease(load,demand*(1-.16*4*progress*(1-progress)),dt,.105);
    const clutch=idle+limit*.22*demand;
    const coupled=limit*(v*ratio+.033*load);
    const target=Math.min(limit,Math.max(clutch,coupled));
    rpm=ease(rpm,target,dt,.09);
    return {rpm,gear,load,hit,pop,shift,
      wind:unit((v-4)/(mode==='moto'?28:39))**1.45,
      skid:braking&&!reversing?unit((v-7)/12):0};
  };
}
