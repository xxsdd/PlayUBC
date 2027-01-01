import * as T from 'three';

// Ground floor cases in the ESB room, from the entrance to the north wall.
// These are representative crystal habits, not an inventory of the museum.
const exhibits=[
  ['Amethyst','SiO₂',0x140922,0x653198,0xe4cdfd],
  ['Fluorite','CaF₂',0x062527,0x008e78,0x99e6ca],
  ['Citrine','SiO₂',0x713417,0xd88c32,0xffecad],
  ['Pyrite','FeS₂',0x463922,0xab8b4e,0xffeaac],
  ['Rock crystal','SiO₂',0x384d62,0x91b7c3,0xf1fbff]
];
const x=-4.12,spacing=3.98,caseZ=i=>7.92-i*spacing;

// All the placeholders share a single stone batch with the walls and stair.
// Match triangles inside these cases in metres, independent of index order.
// If the five cases are remodelled leave the entire contributed asset alone.
function replaceFillers(info,model){
  if(!exhibits.every((_,i)=>info.solids?.some(([a,b,c,d])=>
    a<x-.81&&c>x+.81&&b<caseZ(i)-.81&&d>caseZ(i)+.81)))return false;
  const g=model.children.find(o=>o.material?.name==='stone')?.geometry;
  if(!g?.index)return false;
  const p=g.attributes.position,indices=g.index.array,keep=[],counts=[0,0,0,0,0];
  function inside(j){
    const h=p.getY(j),z=p.getZ(j);
    if(h<.45||h>1.82||Math.abs(p.getX(j)-x)>.91)return -1;
    const i=Math.round((caseZ(0)-z)/spacing);
    return i>=0&&i<counts.length&&Math.abs(z-caseZ(i))<.91?i:-1;
  }
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2],k=inside(a);
    if(k>=0&&inside(b)===k&&inside(c)===k&&
      [a,b,c].some(j=>Math.abs(p.getY(j)-.86)>.0001))counts[k]++;
    else keep.push(a,b,c);
  }
  if(!counts.every(n=>n===300))return false; // 8 faceted masses and one block per case
  g.setIndex(keep);
  // Thin low-iron showcase glass. The original two-sided panels are closed
  // boxes, so both surfaces contribute tint when seen across a case.
  const panes=model.children.find(o=>o.material?.name==='glazed')?.material;
  if(panes?.transparent)panes.opacity=Math.min(panes.opacity,.061);
  return true;
}

// A single room-owned atlas for coarse matrix stone, growth lines and the
// enamel cards. No new image requests or additional lighting passes.
function atlas(random){
  if(typeof document==='undefined')return null;
  const sheet=document.createElement('canvas');sheet.width=sheet.height=512;
  const ctx=sheet.getContext('2d');
  if(!ctx)return null;
  ctx.fillStyle='#fff';ctx.fillRect(0,0,512,512);
  ctx.fillStyle='#241713';
  for(let i=0;i<2000;i++){
    const x=random()*250,y=random()*250,w=.7+random()**3*11;
    ctx.globalAlpha=.09+random()*.54;
    ctx.fillRect(x,y,w,w*(.2+.65*random()));
  }
  ctx.fillStyle='#211635';
  for(let i=0;i<370;i++){
    ctx.globalAlpha=.02+random()**3*.26;
    ctx.fillRect(260+random()*218,random()*198,random()*4,random()*57);
  }
  ctx.globalAlpha=1;
  for(let i=0;i<18;i++){
    const y=random()*248,a=35+random()*33;
    ctx.beginPath();ctx.moveTo(260,y+a);ctx.lineTo(479,y);
    ctx.lineTo(427,y+random()*40);ctx.closePath();
    ctx.fillStyle='rgba(65,27,60,'+(.04+random()*.27)+')';ctx.fill();
  }
  // Darken the interior of each polished face, leaving bright cut edges.
  const gradient=ctx.createLinearGradient(263,8,470,8);
  gradient.addColorStop(0,'#fff');gradient.addColorStop(.016,'#ffffff00');
  gradient.addColorStop(.52,'#160a343e');gradient.addColorStop(.98,'#ffffff00');
  gradient.addColorStop(1,'#fff');
  ctx.fillStyle=gradient;ctx.fillRect(263,8,208,236);
  for(let i=0;i<exhibits.length;i++){
    const [name,formula,,accent]=exhibits[i],y=262+49*i;
    ctx.fillStyle='#183034';ctx.fillRect(0,y,512,46);
    ctx.fillStyle='#'+accent.toString(16).padStart(6,'0');ctx.fillRect(2,y+1,9,44);
    ctx.fillStyle='#fff9e6';ctx.font='bold 32px Georgia,serif';
    ctx.fillText(name,26,y+34);
    ctx.font='bold 23px Arial,sans-serif';ctx.fillText(formula,345,y+31);
    ctx.fillStyle='#b3ccc6';ctx.font='20px monospace';ctx.fillText('0'+(i+1),459,y+30);
  }
  const tex=new T.CanvasTexture(sheet);tex.colorSpace=T.SRGBColorSpace;return tex;
}

export function addEsbDetails(info,model,batch,mesh){
  if(!replaceFillers(info,model))return;
  const matte=batch(),gloss=batch(),palette=new Map();
  let seed=157;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const white=[495,26,0,0],grain=[8,8,232,232],lines=[263,8,207,235];
  const dark=0x242d31,edge=0x818686,brass=0xc49b5d;
  let cx=x,cz=0;
  function face(b,points,tint,rect=white,power=1){
    const first=b.positions.length/3;
    for(let i=0;i<points.length;i++){
      const [u,h,v]=points[i];
      b.positions.push(cx+u,h,cz+v);
      const hex=Array.isArray(tint)?tint[i]:tint;
      if(!palette.has(hex))palette.set(hex,new T.Color(hex));
      const colour=palette.get(hex);
      b.colors.push(colour.r*power,colour.g*power,colour.b*power);
      const s=i>1?1:0,t=i===0||i===3?1:0;
      b.uv.push((rect[0]+s*rect[2])/512,1-(rect[1]+t*rect[3])/512);
    }
    b.indices.push(first,first+1,first+2);
    if(points.length===4)b.indices.push(first,first+2,first+3);
  }
  function rim(u,h,v,w,d){
    return [[u-w,h,v-d],[u+w,h,v-d],[u+w,h,v+d],[u-w,h,v+d]];
  }
  function trim(u,h,v,w,d,rise,c,b=gloss){
    const low=rim(u,h,v,w/2,d/2),high=rim(u,h+rise,v,w/2,d/2);
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      face(b,[low[j],high[j],high[k],low[k]],c);
    }
    face(b,high.reverse(),c);
  }
  function bedrock(){
    const rings=[];
    for(const [h,r] of [[.89,.505],[.956,.565],[1.066,.51],[1.17,.328]]){
      const row=[];
      for(let i=0;i<14;i++){
        const a=i*Math.PI/7+.09*random(),l=r*(.83+.28*random());
        row.push([-.036+l*Math.cos(a),h+(h>.9 ? .08*random() : 0),-.031+l*Math.sin(a)]);
      }
      rings.push(row);
    }
    for(let i=0;i<14;i++){
      const k=(i+1)%14;
      for(let j=0;j<3;j++){
        const a=rings[j],b=rings[j+1],rock=[0x282635,0x716662,0xb2a8a0][j];
        face(matte,[a[i],b[i],b[k]],rock,grain,.54+.6*random());
        face(matte,[a[i],b[k],a[k]],rock,grain,.64+.55*random());
      }
      face(matte,[rings[3][i],[0,1.2,0],rings[3][k]],0xb9ac8d,grain);
    }
  }
  function minerals(i){
    const [,,root,tone,tip]=exhibits[i],cubic=i===1||i===3;
    const axis=new T.Quaternion(),point=new T.Vector3(),angles=new T.Euler();
    for(let j=0;j<26;j++){
      const angle=j*2.4+i*.93,r=j===0?0:Math.sqrt(j/26)*.415;
      const u=-.035+Math.cos(angle)*r,v=-.03+Math.sin(angle)*r;
      const width=(j===0 ? .158 : j<8 ? .13 : .09)*(.76+random()*.4);
      const h=j===0 ? .834 : Math.min(.83,(.74-r)*(.46+.95*random()));
      const tilt=cubic ? .47+.24*Math.sin(15*j+i) : .22+r*.62;
      axis.setFromEuler(angles.set(Math.sin(angle)*tilt,random()*.96,-Math.cos(angle)*tilt,'ZXY'));
      const map=([a,b,c])=>{
        point.set(a,b,c).applyQuaternion(axis);
        return [point.x+u,point.y+1.106-r*.24,point.z+v];
      };
      if(cubic){
        const w=width*(j===0 ? 1.28 : 1.18);
        const low=rim(0,-w,0,w,w).map(map),high=rim(0,w,0,w,w).map(map);
        for(const p of low)p[1]+=h*.41;
        for(const p of high)p[1]+=h*.41;
        for(let n=0;n<4;n++){
          const k=(n+1)%4;
          face(gloss,[low[n],high[n],high[k],low[k]],[root,tone,tip,tone],lines,.29+random()**2*1.57);
        }
        face(gloss,high.reverse(),[tone,tip,tip,tone],lines,i===3?1.21:1.12);
        face(gloss,low,root);
      }else{
        const ring=(y,l)=>Array.from({length:6},(_,n)=>map([Math.cos(n*Math.PI/3)*l,y,Math.sin(n*Math.PI/3)*l]));
        const base=ring(-.075,width*.84),middle=ring(h*.43,width),top=ring(h*.76,width*.91);
        const apex=map([width*.18,h,0]);
        for(const p of top)p[1]+=Math.sin(7*p[0]+5*p[2])*Math.min(.065,h*.155);
        for(let n=0;n<6;n++){
          const k=(n+1)%6,p=.26+random()**2*1.85;
          face(gloss,[base[n],middle[n],middle[k],base[k]],[root,tone,n%3===1?tip:tone,root],lines,p*.68);
          face(gloss,[middle[n],top[n],top[k],middle[k]],[tone,tip,n%3===1?root:tone,n%3===1?tip:tone],lines,p);
          face(gloss,[top[n],apex,top[k]],[tone,tip,tip],lines,.25+random()**2*2.4);
        }
      }
    }
  }
  for(let i=0;i<exhibits.length;i++){
    cz=caseZ(i);
    trim(0,.047,0,1.608,1.58,.05,dark);
    trim(0,.821,0,1.611,1.588,.036,edge);
    trim(0,.859,0,1.555,1.55,.031,0x2d3036,matte);
    trim(0,2.174,0,1.6,1.6,.011,brass);
    for(const side of [-1,1]){
      trim(.776*side,.884,0,.015,1.555,.017,brass);
      trim(0,.884,.776*side,1.555,.015,.017,brass);
      for(const z of [-.78,.78])trim(.78*side,.859,z,.04,.04,.092,edge);
    }
    bedrock();
    minerals(i);
    // Two faces of each case are visible from the main approach.
    const swatch=[508,263+49*i,-506,43],w=.38,y=.982;
    for(const side of [false,true]){
      const pt=(u,h,v)=>side?[v,h,-u]:[u,h,v];
      const a=pt(w,.903,.734),b=pt(w,y,.644),c=pt(-w,y,.644),d=pt(-w,.903,.734);
      const e=pt(w,.889,.734),f=pt(w,.889,.644),g=pt(-w,.889,.644),h=pt(-w,.889,.734);
      face(matte,[a,b,c,d],0xffffff,swatch);
      face(gloss,[e,f,b,a],dark);face(gloss,[g,h,d,c],dark);
      face(gloss,[d,h,e,a],brass);face(gloss,[b,f,g,c],dark);
    }
  }

  // Non-slip nosings and post feet on the existing 25 open oak treads.
  cx=3.88;cz=0;
  for(let j=0;j<25;j++){
    const h=(j+1)*.1736,z=3.84-j*.29,w=1.14;
    const a=h+.0025,b=z+.003;
    face(matte,[[-w,a,z-.017],[w,a,z-.017],[w,a,z-.062],[-w,a,z-.062]],0x453f38);
    face(gloss,[[-w,a,b],[w,a,b],[w,a,z-.016],[-w,a,z-.016]],0xb7a48c);
    face(gloss,[[-w,a,b],[-w,h-.014,b],[w,h-.014,b],[w,a,b]],0x948374);
    if(!(j%2))for(const side of [-1,1])trim(1.2*side,h,z-.15,.073,.073,.036,edge);
  }
  const map=atlas(random);
  model.add(mesh(matte,new T.MeshStandardMaterial({vertexColors:true,roughness:.76,map}),'ESB collection'),
    mesh(gloss,new T.MeshStandardMaterial({vertexColors:true,roughness:.238,metalness:.22,map}),'ESB facets'));
}
