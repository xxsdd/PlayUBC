// Engineering Cairn on the island in front of Kaiser. UBC landscape
// survey, concrete 2882 (also the triangular cut-out of lawn 1965).
// The actual concrete footprint has three sides. The cut corners and
// the recessed strokes below are fitted from the south-facing close-up.
const survey=[[-199.650052,577.936356],[-199.670847,580.010557],[-197.849552,579.006257]];
const yaw=.503933089,turn=2*Math.PI/3;
const cx=-199.056817,cz=578.984390;
const point=(angle,u,y,v)=>[cx+u*Math.cos(angle)+v*Math.sin(angle),y,cz-u*Math.sin(angle)+v*Math.cos(angle)];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

export function engineeringObstacles(){
  // Six-sided contact outline clips the sharp corners of the survey.
  // The grass collar is walkable. All banners use existing light poles.
  return [survey.flatMap((p,i)=>[mix(p,survey[(i+2)%3],.046),mix(p,survey[(i+1)%3],.046)])];
}

export function engineering(g){
  const corners=survey.map(p=>g.ground(...p));
  const floor=(Math.min(...corners)+Math.max(...corners))/2;
  const top=1.78,cap=top+.019;
  let state=2882;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const pick=palette=>palette[Math.floor(rand()*palette.length)];
  const ivory=[0xfbf9f4,0xfbfaf8,0xfaf9f6,0xfafaf8,0xfcfaf8,0xf6f5f2];
  const scarlet=[0xe51925,0xe61724,0xe21724,0xe41820,0xe31b24,0xe71923];
  const radius=h=>.6021-h*.1275;
  // Each vertical strip is split at the same seven horizontal datums.
  // Lower, middle and upper bars share their arrises with the stem.
  const cuts=[-.116,.031,.248,.675,.914,1.339,1.585,top];
  const mask=[0,14,2,6,2,14,0];
  const widths=[1,2,2,3,2];
  const half=h=>radius(h)*Math.sqrt(3)-.108;
  const contour=h=>[-half(h),-.687+.244*h,-.457+.267*h,
                      Math.max(.247-.164*h,-.342+.267*h),.698-.195*h,half(h)];
  const sealed=[];
  for(let side=0;side<3;side++){
    const angle=yaw+turn*side;
    const plane=(u,h,d=0)=>point(angle,u,floor+h,radius(h)+d);
    const inset=(r,c)=>!!(mask[r]&(1<<c));
    // Millimetric irregularities across the painted cast. A stepped return
    // around the letter catches sunlight and casts a shadow on the red bed.
    const sections=[];
    for(let row=0;row<cuts.length;row++){
      const n=row===cuts.length-1?1:Math.max(1,Math.round((cuts[row+1]-cuts[row])/.105));
      for(let k=0;k<n;k++){
        const h=k===0?cuts[row]:cuts[row]+(cuts[row+1]-cuts[row])*k/n;
        const u=contour(h),ring=[];
        for(let col=0;col<widths.length;col++){
          for(let j=0;j<widths[col];j++){
            const edge=!col&&!j;
            const x=u[col]+(u[col+1]-u[col])*j/widths[col]+(edge?0:(rand()-.5)*.007);
            const y=h+(edge||!row&&!k||h===top?0:(rand()-.5)*.007);
            const relief=edge||h===top?0:(rand()-.5)*.002;
            ring.push({col,x,y,relief});
          }
        }
        ring.push({col:5,x:u[5],y:h,relief:0});
        sections.push({row,ring});
      }
    }
    const wrap=(r,j,recess)=>{const p=sections[r].ring[j];return plane(p.x,p.y,p.relief-(recess ? .026 : 0));};
    for(let r=0;r<sections.length-1;r++){
      const {row,ring}=sections[r];
      for(let j=0;j<ring.length-1;j++){
        const c=ring[j].col,red=inset(row,c);
        const a=wrap(r,j,red),b=wrap(r,j+1,red),d=wrap(r+1,j,red),e=wrap(r+1,j+1,red);
        const paint=red?pick(scarlet):row===0?0xb9b4aa:pick(ivory);
        g.quad([a,b,e,d],paint,'matte');
        if(j>0&&red!==inset(row,ring[j-1].col)){
          g.quad([a,d,wrap(r+1,j,!red),wrap(r,j,!red)],red?0x9b1820:0xc62c32,'matte');
        }
        if(r>0&&red!==inset(sections[r-1].row,c)){
          g.quad([a,b,wrap(r,j+1,!red),wrap(r,j,!red)],red?0xf2534a:0x8f1619,'matte');
        }
      }
    }
    const edge=(a,s,h)=>point(a,s*half(h),floor+h,radius(h));
    const start=-.116;
    const rim=(a,s)=>point(a,s*(half(top)-.012),floor+cap,radius(top)-.016);
    g.quad([edge(angle,1,start),edge(angle+turn,-1,start),
            edge(angle+turn,-1,top),edge(angle,1,top)],0xf4f1ea,'matte');
    g.quad([edge(angle,-1,top),edge(angle,1,top),rim(angle,1),rim(angle,-1)],0xebe8db,'matte');
    g.quad([edge(angle,1,top),edge(angle+turn,-1,top),rim(angle+turn,-1),rim(angle,1)],0xe8e4d8,'matte');
    sealed.push(rim(angle,-1),rim(angle,1));
  }
  for(let k=0;k<sealed.length;k++)g.tri([sealed[k],sealed[(k+1)%sealed.length],[cx,floor+cap+.003,cz]],0xeeeade,'matte');

  // The concrete goes down into the surveyed grade. Only a narrow,
  // irregular margin of trampled soil is exposed at the foot of the E.
  const soil=[0x8c8064,0x938669,0x8f8468,0x827660],tussock=[0x6d782e,0x7e8940,0x92964e,0x5e712f];
  const surface=([x,z],lift)=>[x,g.ground(x,z)+lift,z];
  const n=24,skirt=[];
  for(let i=0;i<3;i++){
    for(let j=0;j<n;j++){
      const a=mix(survey[i],survey[(i+1)%3],j/n);
      const out=1.055+.119*rand()+.21*Math.sin(j*Math.PI/n)**4;
      const at=t=>mix([cx,cz],a,t);
      skirt.push([surface(at(.86),.026),surface(at(1.031),.024),surface(at(out),.014)]);
      for(let blade=0;blade<5;blade++){
        const [x,y,z]=surface(at(out+(rand()-.42)*.15),.005);
        const heading=turn*rand()*3,l=.004+.009*rand(),dx=l*Math.sin(heading),dz=l*Math.cos(heading);
        g.tri([[x+dx,y,z+dz],[x-dx,y,z-dz],[x-2*dz,y+.035+.05*rand(),z+2*dx]],pick(tussock),'turf');
      }
    }
  }
  for(let i=0;i<skirt.length;i++){
    const a=skirt[i],b=skirt[(i+1)%skirt.length];
    g.quad([a[0],b[0],b[1],a[1]],0x5e573f,'turf');
    g.quad([a[1],b[1],b[2],a[2]],pick(soil),'turf');
  }

  // The photographed blue campus pennants are fitted to the lamp sites
  // already in the game. No duplicate standard, fixture or ground obstacle.
  // Use a simple original white wave pattern on both faces of each panel.
  for(const [x,z,a] of [[-209.59,587.83,2.0645],[-219.8,568.7,2.0645],
                       [-199.03,564.91,2.062],[-202.48,544.07,-1.0796],
                       [-183.61,579.34,-1.0796]]){
    const ground=g.ground(x,z),axis=a-Math.PI/2;
    const at=(u,h,v=0)=>[x+u*Math.cos(axis)+v*Math.sin(axis),ground+h,z-u*Math.sin(axis)+v*Math.cos(axis)];
    for(const h of [2.33,3.49]){
      g.box(at(.414,h),[.815,.032,.032],0x5a6266,'metal',axis);
      g.box(at(0,h),[.224,.068,.222],0x48504f,'steel',axis);
    }
    const fold=u=>.024*Math.sin((u-.14)*Math.PI*3.3);
    const hem=u=>{
      const w=.042*Math.sin((u-.14)*9.817);
      return [2.34,2.54+w,2.606+w,2.64+w,2.678+w,2.716+w,2.742+w,3.48]
        .map(h=>at(u,h,fold(u)*Math.sin((h-2.33)*2.71)));
    };
    const bands=[0x123765,0x367296,0x123765,0x77bdd2,0x123765,0xf0ede0,0x123765];
    for(let j=0;j<8;j++){
      const left=hem(.14+.08*j),right=hem(.14+.08*(j+1));
      bands.forEach((col,k)=>g.quad([left[k],right[k],right[k+1],left[k+1]],col,'matte'));
    }
  }
}
