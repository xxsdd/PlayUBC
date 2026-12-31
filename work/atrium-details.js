import * as T from 'three';

// Measurements are local to each shipped room. Use solid anchors too, so
// a replacement room with another layout never inherits floating fixtures.
const sites={
  'fsc-atrium':[[5.74,6],[-5.74,-6],[7.77,9.37]],
  'sauder-atrium':[[-4.127,3.764],[3.239,5.546],[4.778,-9.258]],
  'pharm-atrium':[[4.43,-5.4],[5.98,-.7],[-3.55,-3]],
  'lsc-concourse':[[-7.1,6.3],[-3,6.3],[8,1.34]],
  'life-commons':[[3,24],[-2.9,28],[-4.55,27]]
};
const tau=2*Math.PI;

// Each shape is only a CPU template. Upload at most two combined meshes.
function kit(model,batch,mesh){
  const base=batch(),trim=batch(),tint=new T.Color();
  const cube=new T.BoxGeometry(),caps=new Map(),sphere=new T.SphereGeometry(1,8,5);
  const point=new T.Vector3(),axis=new T.Vector3(),up=new T.Vector3(0,1,0);
  const rot=new T.Quaternion(),identity=new T.Quaternion(),across=new T.Vector3(1,0,0);
  function put(buf,geo,color,x,y,z,w,h,d,q=identity){
    const start=buf.positions.length/3,p=geo.attributes.position;
    tint.setHex(color);
    for(let i=0;i<p.count;i++){
      point.fromBufferAttribute(p,i);
      point.set(point.x*w,point.y*h,point.z*d).applyQuaternion(q);
      buf.positions.push(x+point.x,y+point.y,z+point.z);
      buf.colors.push(tint.r,tint.g,tint.b);
    }
    const ix=geo.index;
    for(let i=0;i<(ix?.count??p.count);i++)buf.indices.push(start+(ix?ix.getX(i):i));
  }
  function barrel(n){
    if(!caps.has(n))caps.set(n,new T.CylinderGeometry(1,1,1,n));
    return caps.get(n);
  }
  return {
    box(x,y,z,w,h,d,col,metal=false){put(metal?trim:base,cube,col,x,y,z,w,h,d)},
    slope(x,y,z,w,h,d,angle,col){put(base,cube,col,x,y,z,w,h,d,rot.setFromAxisAngle(across,angle))},
    disc(x,y,z,r,h,col,metal=false,n=16){put(metal?trim:base,barrel(n),col,x,y,z,r,h,r)},
    rod(x,y,z,X,Y,Z,r,col,n=6){
      axis.set(X-x,Y-y,Z-z);const length=axis.length();
      if(length<.0001)return;
      put(trim,barrel(n),col,(x+X)/2,(y+Y)/2,(z+Z)/2,r,length,r,rot.setFromUnitVectors(up,axis.normalize()));
    },
    bead(x,y,z,r,col){put(trim,sphere,col,x,y,z,r,r,r)},
    leaf(x,y,z,a,r,h,width,droop,col){
      const dx=Math.cos(a),dz=Math.sin(a),start=base.positions.length/3;
      tint.setHex(col);
      for(let i=0;i<=4;i++){
        const u=i/4,w=width*(i===0?.04:i===4?.012:Math.pow(Math.sin(u*Math.PI),.65));
        const run=r*(u*.75+.25*u*u),height=y+h*u-droop*u*u*u;
        for(const k of [-1,0,1]){
          const offset=w*k,lum=(k<0?.72:k>0?.83:1)*(.52+u*.7);
          base.positions.push(x+run*dx-offset*dz,height+w*(k===0?.33:k*.12),z+run*dz+offset*dx);
          base.colors.push(tint.r*lum,tint.g*lum,tint.b*lum);
        }
        if(i)for(let j=0;j<2;j++){
          const a=start+3*i+j;
          base.indices.push(a-3,a-2,a,a,a-2,a+1);
        }
      }
    },
    finish(){
      for(const [geo,name,params] of [[base,'Atrium joinery',{side:T.DoubleSide,roughness:.65}],[trim,'Fixture hardware',{roughness:.31,metalness:.42}]]){
        if(geo.indices.length)model.add(mesh(geo,new T.MeshStandardMaterial({vertexColors:true,...params}),name));
      }
      cube.dispose();sphere.dispose();for(const g of caps.values())g.dispose();
    }
  };
}

function fern(k,x,y,z,r,seed){
  k.disc(x,y-.009,z,r,.036,0x46362a);
  k.disc(x,y-.047,z,r*1.095,.027,0x806d51,true);
  for(let i=0;i<26;i++){
    const a=seed+i*2.39996;
    k.leaf(x,y,z,a,r*(1.08+.53*Math.sin(a*5.1)),r*(.97+.47*Math.sin(i*2.25)),
      r*(.105+.03*Math.cos(i)),r*(.68+.29*Math.cos(i*2.17)),[0x58723c,0x79904e,0x386040,0x386846,0x90a85a][i%5]);
  }
}
// The two rows of blank, offset plywood panels are part of the atrium GLB.
// One small print sheet for the forty foreground panels, no external images.
function herbarium(model,batch,mesh,k){
  if(typeof document==='undefined')return;
  const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=512;
  const ctx=sheet.getContext('2d');
  if(!ctx)return;
  for(let page=0;page<4;page++){
    const [plant,genus,pigment]=[
      ['Western redcedar','Thuja plicata','#284b41'],
      ['Douglas-fir','Pseudotsuga menziesii','#395543'],
      ['Bigleaf maple','Acer macrophyllum','#99512d'],
      ['Western hemlock','Tsuga heterophylla','#3e6060']
    ][page];
    ctx.setTransform(1,0,0,1,(page%2)*512,(page>>1)*256);
    ctx.fillStyle='#ece2cb';ctx.fillRect(0,0,512,256);
    ctx.fillStyle=pigment;ctx.fillRect(0,0,181,256);
    ctx.fillStyle='#eee5d1';ctx.font='bold 11px Arial';ctx.fillText('PACIFIC  /  0'+(page+1),18,29);
    ctx.font='bold 18px Georgia';ctx.fillText(plant,18,198,147);
    ctx.font='italic 11px Georgia';ctx.fillText(genus,18,217,152);
    ctx.fillStyle='#bba778';ctx.fillRect(18,176,143,1);
    // Cross section, growth rings and bark.
    for(let i=31;i>0;i--){
      ctx.strokeStyle=i>28?'#624636':i%4?'#b38c59':'#8f6640';
      ctx.lineWidth=i>28?2.5:.8;ctx.beginPath();
      for(let n=0;n<=120;n++){
        const a=tau*n/120,r=1.91*i*(1+.057*Math.cos(3*a+page)+.032*Math.sin(7*a))+.44*Math.cos(n*8+i);
        ctx.lineTo(91+r*Math.cos(a),104+r*.925*Math.sin(a));
      }
      ctx.closePath();ctx.stroke();
    }
    const sprig=(x,y,angle,length,level)=>{
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);
      ctx.strokeStyle=level?'#795331':pigment;
      ctx.lineWidth=level*1.4+.9;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(length,0);ctx.stroke();
      for(let i=2;i<=7;i++)for(const sign of [-1,1]){
        const a=sign*(.74+.18*Math.sin(i*3+page));
        if(level)sprig(length*i/8,0,a,length*(.39-i*.019),level-1);
        else{
          const w=(page===2?8:page===0?4:2.3)*(1.1-.06*i);
          ctx.fillStyle=(i+sign)%3?pigment:'#87965d';ctx.beginPath();
          ctx.ellipse(length*i/8+5,sign*7,10,w,a,0,tau);ctx.fill();
        }
      }
      ctx.restore();
    };
    sprig(222,202,-.54,248,1);
    ctx.fillStyle='#584835';ctx.fillRect(413,229,75,2);
    for(let i=0;i<=5;i++)ctx.fillRect(413+15*i,225,1,6);
  }
  const tex=new T.CanvasTexture(sheet);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const b=batch();
  for(const side of [-1,1])for(let i=-2;i<=2;i++)for(const upper of [0,1])for(const sign of [-1,1]){
    const z=i*6.28+sign*(upper?1.11:1.81),x=side*(upper?10.8635:10.857),y=upper?2.45:1.46;
    const page=(i+2+upper*2+(sign*side<0?1:0))%4;
    if(!upper){
      k.box(x-side*.02,.933,z,.049,.045,1.204,0x4f5149,true);
      for(let n=0;n<4;n++)k.box(x-side*.014,1.02,z+(n-1.5)*.29,.036,.13,.261,
        [0x8e4727,0xa36942,0xd4ac72,0xcca077][(page+n)%4]);
    }
    const j=b.positions.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      b.positions.push(x,y+(v-.5)*(upper?.52:.648),z+side*(u-.5)*(upper?.92:1.204));
      b.colors.push(1,1,1);
      b.uv.push((page%2+.01+u*.98)/2,1-((page>>1)+.99-v*.98)/2);
    }
    b.indices.push(j,j+1,j+2,j,j+2,j+3);
  }
  model.add(mesh(b,new T.MeshStandardMaterial({map:tex,roughness:.82}),'Timber field plates'));
}
function forestry(k){
  for(const side of [-1,1]){
    for(const z of [-8,1.82,9.37])fern(k,side*7.77,1.07,z,.444,z);
    // Paired glulam columns rest in a steel shoe. Leave the original
    // anchor bolts exposed and recess the dark seam between laminations.
    for(const z of [-12,-6,0,6,12]){
      const x=side*5.74;
      k.box(x,.045,z,1.034,.09,.722,0x484a46,true);
      for(const sign of [-1,1]){
        const cx=x+sign*.293;
        k.box(cx,.094,z,.375,.035,.668,0x846b4b,true);
        for(const f of [-1,1]){
          k.box(cx,.288,z+.332*f,.302,.393,.012,0x525659,true);
          for(const t of [-1,1])for(const h of [.175,.391])
            k.rod(cx+.092*t,h,z+.338*f,cx+.092*t,h,z+.355*f,.022,0xb7ad93);
          // A fine bronze reveal runs up the inside arris of each post.
          k.box(cx-sign*.165,6.5,z+.328*f,.011,12.1,.006,0x78502e);
        }
      }
      k.box(x,1.87,z,.224,2.86,.239,0x433329);
    }
  }
}

// Remove just the six authored round placeholders. Refuse to trim a revised
// model unless all six match the original face count and local envelope.
function clearOrbs(model,stands){
  const geo=model.children.find(o=>o.material?.name==='stone')?.geometry;
  if(!geo?.index)return false;
  const p=geo.attributes.position,index=geo.index.array,counts=stands.map(()=>0),keep=[];
  function owner(i){
    const x=p.getX(i),z=p.getZ(i),h=p.getY(i);
    if(x<4||x>6.4||z< -5.81||z>-.30||h<1.018||h>1.742)return -1;
    const j=Math.round((z+5.4)/.94),s=stands[j];
    return s&&Math.abs(s[0]-x)<.371&&Math.abs(s[1]-z)<.371?j:-1;
  }
  for(let i=0;i<index.length;i+=3){
    const j=owner(index[i]);
    if(j>=0&&j===owner(index[i+1])&&j===owner(index[i+2]))counts[j]++;
    else keep.push(index[i],index[i+1],index[i+2]);
  }
  if(!counts.every(n=>n===90))return false;
  geo.setIndex(keep);return true;
}

// Follow the eight folded triangles and their existing opal light seams.
// Separate UVs at the folds let the grain turn with each panel. The source
// oak map is shared with the stair treads, so leave its pixels untouched.
function ashPanels(shell){
  const part=shell.children.find(o=>o.material?.name==='Sawn ash soffit');
  const g=part?.geometry;
  if(g?.index?.count!==24||g.attributes.position.count!==13||!g.attributes.uv)return false;
  const s=256,data=new Uint8Array(s*s*4);
  let seed=317;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let y=0;y<s;y+=8){
    for(let a=-Math.floor(64*random());a<s;){
      const length=61+Math.floor(92*random()),tone=.64+.35*random(),phase=6*random();
      for(let v=0;v<8;v++){
        const strip=tone+(random()-.5)*.07-(v===0?.105:0);
        for(let x=Math.max(0,a);x<Math.min(a+length,s);x++){
          const l=strip+.038*Math.sin(x*.098+phase+v*.47)+(random()-.5)*.045-(x===a?.14:0);
          const j=4*((y+v)*s+x);
          data[j]=Math.min(255,255*l);data[j+1]=Math.min(255,251*l);data[j+2]=Math.min(255,241*l);data[j+3]=255;
        }
      }
      a+=length;
    }
  }
  const map=new T.DataTexture(data,s,s);
  map.name='Folded ash boards';map.wrapS=map.wrapT=T.RepeatWrapping;
  map.anisotropy=4;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;map.needsUpdate=true;
  const flat=g.toNonIndexed(),{uv,position}=flat.attributes;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i),panel=Math.floor(i/3);
    const a=(panel<4?1:-1)*(panel%4<2?1:-1)*(panel%2?.56:-.58);
    uv.setXY(i,(x*Math.cos(a)+z*Math.sin(a))/4.7,(z*Math.cos(a)-x*Math.sin(a))/3.7);
  }
  flat.setIndex(Array.from({length:24},(_,i)=>i));
  g.copy(flat);part.material.map=map;
  return true;
}

// A single static, original display per room. No network calls, live data
// or dynamic lights. The gallery display sits on a solid mezzanine end.
function mediaWall(model,batch,mesh,pharm){
  if(typeof document==='undefined')return;
  const sheet=document.createElement('canvas');sheet.width=512;sheet.height=pharm?160:288;
  const c=sheet.getContext('2d');
  if(!c)return;
  const gradient=c.createLinearGradient(0,0,512,sheet.height);
  gradient.addColorStop(0,'#07162c');gradient.addColorStop(.68,pharm?'#04425e':'#296488');gradient.addColorStop(1,'#12253d');
  c.fillStyle=gradient;c.fillRect(0,0,512,sheet.height);
  if(pharm){
    // Intertwining backbones and shaded beads, with depth conveyed by
    // the changing line weight, brightness and apparent radius.
    const dot=(x,y,r)=>{
      const halo=c.createRadialGradient(x-r*.25,y-r*.33,r*.05,x,y,r);
      halo.addColorStop(0,'#ffffff');halo.addColorStop(.31,'#8efdf2');halo.addColorStop(1,'#0b6894');
      c.fillStyle=halo;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
    };
    for(let i=0;i<80;i++)dot((i*307)%512,(i*97)%160,1+i%3);
    for(let i=0;i<=32;i++){
      const x=i*16,y=78+18*Math.cos(i*.293),dy=47*Math.sin(i*.35),depth=Math.cos(i*.35);
      c.strokeStyle='#66e7ff';c.lineWidth=1.9;c.beginPath();c.moveTo(x,y-dy);c.lineTo(x,y+dy);c.stroke();
      for(const sign of [-1,1])dot(x,y+sign*dy,9+4*depth*sign);
    }
  }else{
    for(let j=0;j<3;j++){
      c.fillStyle=['#6298af','#477895','#19395e'][j];
      c.beginPath();c.moveTo(0,288);
      for(let i=0;i<=64;i++)c.lineTo(i*8,122+j*36+37*Math.cos(i*.17+j)+10*Math.sin(i*7.3));
      c.lineTo(512,288);c.fill();
    }
    for(let i=0;i<48;i++){
      c.fillStyle=i%4?'#75cbd4':'#ebe5ad';c.fillRect(20+i*10,268,6,-42-30*Math.sin(i*.35)-20*Math.cos(i*.84));
    }
    c.fillStyle='#081a23';c.fillRect(254,0,4,288);c.fillRect(0,142,512,4);
  }
  const tex=new T.CanvasTexture(sheet);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const buf=batch();
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
    if(pharm)buf.positions.push(8.985+(u-.5)*5.46,6.16+(v-.5)*1.7,-2.647);
    else buf.positions.push(-5.557,1.8+(v-.5)*1.206,5.18-(u-.5)*2.144);
    buf.uv.push(u,v);buf.colors.push(1,1,1);
  }
  buf.indices.push(0,1,2,0,2,3);
  model.add(mesh(buf,new T.MeshBasicMaterial({map:tex}),'Atrium display'));
}

function pharmacy(k,model,batch,mesh){
  const stands=Array.from({length:6},(_,j)=>[j%2?5.98:4.43,-5.4+j*.94]);
  if(!clearOrbs(model,stands))return;
  const ink=0x233739,brass=0xb2935c;
  // Small teaching sculptures, not labels for specific chemical compounds.
  stands.forEach(([x,z],j)=>{
    k.disc(x,.055,z,.415,.073,ink,true,20);
    k.disc(x,.898,z,.415,.014,brass,true,20);
    k.disc(x,.947,z,.417,.026,ink,true,20);
    k.disc(x,.967,z,.34,.016,0xc9b68e,true,20);
    k.disc(x,.983,z,.306,.018,0x273439,false,20);
    for(let i=0;i<18;i++){
      const a=tau*(i+.5)/18;
      k.rod(x+.41*Math.cos(a),.098,z+.41*Math.sin(a),x+.41*Math.cos(a),.87,z+.41*Math.sin(a),.006,0xa29e88,4);
    }
    const angle=j*.7;
    const loop=[];
    for(let i=0;i<6;i++){
      const a=tau*i/6,offset=.232*Math.sin(a),h=1.448+.235*Math.cos(a);
      const u=x+offset*Math.sin(angle)+.035*Math.cos(3*a),v=z+offset*Math.cos(angle);
      loop.push([u,h,v]);
      k.bead(u,h,v,.067,i===j?0x2b8999:0x3c4855);
      if((i+j)%2===0||i===0){
        const l=i===0?.13:.117;
        const tip=[u+l*Math.sin(a)*Math.sin(angle+.26),h+l*Math.cos(a),v+l*Math.sin(a)*Math.cos(angle+.26)];
        k.rod(u,h,v,...tip,.019,0xc6b696);
        k.bead(...tip,.052,i===0?0xe98448:0xf1e6cf);
      }
    }
    for(const i of [2,4]){
      const [u,,v]=loop[i];
      k.rod(u,.99,v,...loop[i],.012,brass);
      k.disc(u,1.003,v,.029,.023,brass,true,10);
    }
    for(let i=0;i<6;i++)k.rod(...loop[i],...loop[(i+1)%6],.023,0xbfa676);
  });
  for(const x of [-4.53,4.53])for(const z of [-9,0,9])fern(k,x,.779,z,.327,x+z);
  if(!ashPanels(model))return;
  // Reveal at the edge of the walnut gallery and the front of each
  // oak nosing, offset from the original riser by a few millimetres.
  for(let j=0;j<26;j++){
    const y=.1726923*(1+j),z=2.525-j*.29;
    k.box(-3.53,y-.024,z+.005,2.064,.034,.013,0x51321e);
    k.box(-3.53,y+.002,z-.033,2.015,.005,.028,0x9e845e,true);
  }
  for(const sign of [-1,1]){
    k.box(sign*7.799,4.128,-4.658,9.96,.105,.077,ink,true);
    for(const z of [-9,0,9]){
      const x=sign*7.55;
      k.box(x,.136,z+.381,4.17,.056,.042,0x362521);
      k.box(x,.376,z+.4,4.19,.05,.034,0x995a34);
      for(let j=-2;j<=2;j++){
        const u=x+.794*j;
        k.box(u,.485,z+.411,.783,.128,.018,0x334149);
        k.box(u,.813,z-.283,.78,.438,.026,0x314149);
        k.box(u,1.023,z-.271,.744,.009,.009,0x7c8480);
        k.box(u,.549,z+.423,.766,.009,.01,0x77817d);
      }
    }
  }
  for(const [x,y,z,w] of [[-9.74,7.36,-6.745,7.568],[8.985,6.16,-2.745,6.06]]){
    k.box(x,y,z+.016,w,1.976,.026,0x203139,true);
    for(let j=-3;j<=3;j++)k.box(x+j*w/7,y,z+.04,.034,1.96,.042,0x101d28,true);
    for(const d of [-1,1])k.box(x,y+d*.998,z+.055,w,.066,.11,0x17232c,true);
  }
  k.box(8.985,6.16,-2.685,5.573,1.82,.069,0x14202b,true);
  mediaWall(model,batch,mesh,true);
}

function sauder(k,model,shell,batch,mesh){
  const faces=name=>shell.children.find(o=>o.material?.name===name)?.geometry.index?.count;
  if(faces('cloth')!==4848*3||faces('wood')!==1512*3||faces('plain')!==11544*3)return;
  const alu=0x899292,ink=0x283030;
  for(let i=0;i<8;i++){
    const z=-11.362+3.781*i;
    for(const d of [-1,1]){
      // Return flanges either side of each existing linear lamp. Preserve
      // the opening onto the roof and the full underside of its diffuser.
      k.box(0,4.181,z+d*.098,7.268,.106,.075,0xf0ecde);
      k.box(0,4.212,z+d*.147,7.27,.018,.025,0x68665c,true);
      k.box(d*3.746,4.163,z,.196,.14,.308,alu,true);
    }
    if(i%2)continue;
    for(const sign of [-1,1]){
      const a=sign*Math.atan2(3.21,3.844);
      for(const side of [-1,1]){
        // Folded lips on the two splayed members, matching their slope.
        k.slope(-3.851,2.32-sign*side*.105,z+sign*1.607+side*.126,.106,4.91,.041,a,0xcada34);
      }
      k.slope(-3.876,2.32,z+sign*1.607,.032,4.91,.253,a,0xbccc2d);
    }
  }
  for(const [j,z] of [-9.258,-2.446,4.285,10.993].entries()){
    // Existing five-place banquettes: dark kick, lipped cherry fascia,
    // stitched cushion panels and polished sleds.
    k.box(4.128,.252,z,.097,.049,4.719,0x35251b);
    k.box(4.111,.313,z,.065,.067,4.715,0x925335);
    for(let i=-2;i<=2;i++){
      k.box(5.131,.77,z+i*.949,.022,.427,.897,0x343c3b);
      k.box(5.116,.983,z+i*.949,.009,.011,.884,0x686e66);
      k.box(4.14,.487,z+i*.949,.021,.082,.887,0x373b39);
    }
    for(const side of [-1,1]){
      const row=z+side*2.195,t=z+side*1.261;
      k.box(4.778,.033,row,1.07,.026,.05,alu,true);
      for(const x of [4.272,5.284])k.box(x,.149,row,.044,.242,.05,alu,true);
      k.disc(3.239,.641,t,.454,.021,0x634535,false,20);
      k.disc(3.239,.099,t,.093,.026,alu,true,12);
      k.disc(3.239,.614,t,.17,.046,alu,true,16);
      if((j%2?1:-1)!==side)continue;
      const x=3.285;
      k.box(x,.696,t,.224,.007,.312,0x504236);
      k.box(x,.707,t,.216,.017,.309,0xe3d9be);
      k.box(x,.717,t,.224,.005,.312,[0x284e65,0x745043,0x2c5c57,0x694a28][j]);
      k.box(x,.72,t+.067,.195,.002,.013,0xb6a278);
      k.disc(3.129,.696,t+.247,.056,.007,0x574531,false,12);
      k.disc(3.129,.763,t+.247,.045,.13,0xf0e9db,false,12);
      k.disc(3.129,.757,t+.247,.047,.062,0x92663f,false,12);
      k.disc(3.129,.834,t+.247,.05,.014,ink,false,12);
    }
  }
  k.box(-5.634,1.8,5.18,.145,1.313,2.254,ink,true);
  mediaWall(model,batch,mesh,false);
}

function lifeSciences(k){
  for(const x of [-16,-8,8,16])fern(k,x,1.363,1.34,.55,x);
  const steel=0xb1aaa0,black=0x252628;
  // Sleeves, brushed steel urns and recessed drip grate fit over the
  // original boxes. Everything stays behind the edge of the counter.
  k.box(-5.21,1.12,6.64,1.761,.02,.245,black);
  for(let i=0;i<10;i++)k.box(-5.21,1.134,6.538+i*.022,1.746,.007,.006,steel,true);
  for(const x of [-5.8,-5.21,-4.62]){
    k.disc(x,1.33,6.28,.196,.338,0x948771,true,20);
    k.disc(x,1.435,6.28,.20,.08,0x294246,false,20);
    k.disc(x,1.588,6.28,.205,.035,black,true,20);
    k.disc(x,1.605,6.28,.181,.008,steel,true);
    k.box(x,1.465,6.525,.235,.055,.019,black);
    for(let i=0;i<4;i++)k.box(x-.06+i*.04,1.469,6.536,.024,.013,.005,i?0xe8e0c4:0x89e3ce);
    k.rod(x,1.35,6.472,x,1.35,6.614,.025,steel,10);
    k.rod(x,1.38,6.614,x,1.286,6.614,.023,black,10);
    k.box(x,1.388,6.614,.096,.024,.033,0x6a5140);
  }
  for(let j=0;j<3;j++){
    const x=-4.23+.3*j;
    k.disc(x,1.158,6.19,.077,.061,[0x19504b,0x9a6639,0x2e424b][j]);
    for(let i=0;i<8;i++)k.disc(x,1.22+.017*i,6.19,.077,.006,0xc5baa0);
  }
  // A stepped pastry shelf at the bare end of the counter.
  const u=-6.92;
  for(const s of [-1,1])for(const a of [-1,1])
    k.rod(u+s*.584,1.11,6.34+a*.29,u+s*.584,1.698,6.34+a*.29,.014,steel);
  for(const y of [1.15,1.41,1.69]){
    k.box(u,y,6.34,1.207,.03,.62,y>1.6?0x304447:0x704c32);
    k.box(u,y+.016,6.34,1.176,.007,.59,0xe5d2af);
    if(y>1.6)continue;
    for(let i=-2;i<=2;i++)for(let j=0;j<2;j++){
      const x=u+i*.219,z=6.195+.272*j+.012*Math.sin(i*2+j+y);
      k.disc(x,y+.049,z,.068,.062,0x724122,false,10);
      k.disc(x,y+.094,z,.08,.041,j?0xc98945:0x995536,false,10);
      k.bead(x+.016*Math.sin(i+j),y+.119,z,.019+.005*Math.cos(i*2+y),j?0xb15f39:0x572f21);
    }
    for(let i=-1;i<=1;i++)k.box(u+i*.39,y+.028,6.656,.164,.058,.008,0xdcc6a0);
  }
}
function commons(k,model){
  const bronze=0x948674;
  // Read authored centres rather than duplicating the seating scatter.
  const centre=new T.Vector3(),size=new T.Vector3(),box=new T.Box3(),point=new T.Vector3();
  const grid=[[-7,25],[-10,30],[-2.9,28],[3,24],[3,-24],[2.91,-5.8]];
  for(const o of model.children){
    if(!o.isMesh||!o.geometry.index)continue;
    const name=o.material.name,seat=/^Textile \/ (ca9d38|89a656|727a7c)$/.test(name);
    if(!seat&&name!=='Skylight')continue;
    const p=o.geometry.attributes.position,seen=new Set();
    if(name==='Skylight'){
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        if(y<2.48||y>3.25||Math.abs(x)>12)continue;
        // Find the clusters of nine lamps over each reading circle.
        for(const [u,v] of grid){
          const a=u+Math.round((x-u)/.63)*.63,b=v+Math.round((z-v)/.63)*.63;
          if(Math.abs(a-u)>.64||Math.abs(b-v)>.64||Math.abs(Math.hypot(x-a,z-b)-.197)>.005)continue;
          if(seen.has(a+','+b))continue;
          seen.add(a+','+b);
          k.disc(a,y+.023,b,.211,.017,bronze,true,16);
        }
      }
    }else{
      // The ottomans have four 16-sided rings with split normals. Group
      // disjoint seats by their footprint rather than by source index order.
      for(const [u,v] of grid){
        box.makeEmpty();
        for(let i=0;i<p.count;i++){
          point.fromBufferAttribute(p,i);
          if(Math.abs(point.x-u)<1.62&&Math.abs(point.z-v)<1.62&&point.y<.47)box.expandByPoint(point);
        }
        if(box.isEmpty())continue;
        box.getSize(size);box.getCenter(centre);
        if(Math.abs(size.x-.682)>.004||Math.abs(size.z-.682)>.004)continue;
        const {x,z}=centre;
        k.disc(x,.034,z,.307,.052,0x464544,false,24);
        k.disc(x,.427,z,.344,.009,0x988568,false,24);
      }
    }
  }
  // Wall insets, lock escutcheons and brushed metal thresholds on the
  // long teaching corridors. The gridded panels are not new entrances.
  for(const [a,b] of [[8,12],[-20,-17]])for(const sign of [-1,1]){
    const z=sign<0?b:a,face=z+sign*.129;
    for(let x=7;x<=52;x+=5){
      for(const d of [-1,1]){
        k.box(x+.646*d,1.165,face,.044,2.33,.038,0x725339);
        k.box(x+.33*d,1.57,face,.026,.877,.019,bronze,true);
      }
      k.box(x,2.306,face,1.34,.058,.038,0x62442c);
      k.box(x,.165,face,1.231,.277,.014,0x85837b,true);
      k.box(x,1.57,face,.017,.84,.024,bronze,true);
      k.box(x,1.571,face+sign*.002,.625,.008,.006,0x789695,true);
      k.box(x,1.484,face+sign*.002,.625,.008,.006,0x789695,true);
      k.box(x,1.51,face,.608,.038,.02,0x43697c,true);
      for(const h of [1.153,1.985])k.box(x,h,face,.68,.022,.017,bronze,true);
    }
  }
  for(const z of [20.66,23.81,26.96,30.11]){
    for(const h of [.39,1.1,1.17,1.99])k.box(4.717,h,z,.013,.018,1.53,0x719295,true);
    for(const d of [-1,1])k.box(4.712,1.19,z+.74*d,.021,1.76,.043,0x39454c,true);
    k.box(4.713,1.19,z,.023,1.76,.026,0x34454a,true);
  }
}

export function addAtriumDetails(info,model,batch,mesh){
  const anchors=Object.hasOwn(sites,info.id)&&sites[info.id];
  if(!anchors||!anchors.every(([x,z])=>info.solids?.some(([a,b,c,d])=>x>=a&&x<=c&&z>=b&&z<=d)))return;
  const timber=info.id==='life-commons'?'Natural maple':info.id==='sauder-atrium'?'wood':'oak';
  const shell=model.children[0]?.isGroup?model.children[0]:model;
  if(!shell.children.some(o=>o.isMesh&&o.geometry.index&&o.material?.name===timber))return;
  const k=kit(model,batch,mesh);
  if(info.id==='pharm-atrium')pharmacy(k,model,batch,mesh);
  if(info.id==='sauder-atrium')sauder(k,model,shell,batch,mesh);
  if(info.id==='fsc-atrium'){forestry(k);herbarium(model,batch,mesh,k)}
  if(info.id==='life-commons')commons(k,shell);
  if(info.id==='lsc-concourse')lifeSciences(k);
  k.finish();
}
