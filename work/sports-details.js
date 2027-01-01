import * as T from 'three';

// The high tier already has the surveyed GLB. Work in that model's metres,
// leave all its collisions and floor probes intact, and keep edits local to
// known fixtures. A contributor can replace either GLB without these props
// being put blindly on top of new geometry.
function find(model,name){
  return model.children.find(m=>m.isMesh&&m.material?.name===name&&m.geometry.index);
}

// Select from the original index. Only commit once the entire fixture has
// been matched, and never rewrite shared vertex, light or texture data.
function partition(part,accept,expected){
  const g=part?.geometry;
  if(!g)return;
  const index=g.index.array,p=g.attributes.position,keep=[],hit=[];
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2];
    (accept(p,a,b,c)?hit:keep).push(a,b,c);
  }
  if(hit.length!==3*expected)return;
  return {hit,p,apply(){g.setIndex(keep);if(!keep.length)part.visible=false}};
}

// The narrow painted quads used to turn into disconnected dots as the floor
// receded from the camera. Reuse their exact paths in one mipmapped coverage
// mask for all three courts. Three channels store the three paint colours.
function courtPaint(model){
  const floor=find(model,'Single strip maple floor')?.material;
  if(!floor||typeof document==='undefined')return;
  const sheet=document.createElement('canvas');
  sheet.width=1024;sheet.height=512;
  const ctx=sheet.getContext('2d');
  if(!ctx)return;
  ctx.fillStyle='#000';ctx.fillRect(0,0,1024,512);
  const paths=[];
  for(const [name,colour,count] of [['Navy secondary lines','#f00',216],
    ['Vermilion','#0f0',24],['Graphite','#00f',1530]]){
    const part=model.children.find(o=>o.material?.name===name&&o.geometry.index?.count>=count*3);
    const layer=partition(part,(p,a,b,c)=>{
      const y=p.getY(a);
      return y>.005&&y<.0125&&p.getY(b)===y&&p.getY(c)===y;
    },count);
    if(!layer)return;
    const {p,hit}=layer;
    paths.push(layer);
    ctx.beginPath();ctx.fillStyle=colour;
    for(let i=0;i<hit.length;i+=3){
      if(p.getX(hit[i])>16||p.getZ(hit[i])>9)continue;
      for(let j=0;j<3;j++){
        const k=hit[i+j],x=512+32*p.getX(k),z=256+32*p.getZ(k);
        if(j===0)ctx.moveTo(x,z);else ctx.lineTo(x,z);
      }
      ctx.closePath();
    }
    ctx.fill();
  }
  const ink=new T.CanvasTexture(sheet);
  ink.flipY=false;
  // Scene-room tracks direct material texture properties for GPU disposal.
  floor.courtInk=ink;
  floor.customProgramCacheKey=()=>'court-paint-1';
  floor.onBeforeCompile=s=>{
    s.uniforms.courtInk={value:ink};
    s.vertexShader='varying vec2 courtXZ;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncourtXZ=position.xz;');
    s.fragmentShader='uniform sampler2D courtInk; varying vec2 courtXZ;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec2 centre=vec2(courtXZ.x>17.5?35.:0.,courtXZ.y>9.5?19.:0.);
        vec3 paint=texture2D(courtInk,.5+(courtXZ-centre)/vec2(32.,16.)).rgb;
        vec3 tint=paint.r*vec3(.004,.093,.41)+paint.g*vec3(.55,.032,.004)+paint.b*vec3(.018,.015,.018);
        float amount=dot(paint,vec3(1.));
        diffuseColor.rgb=diffuseColor.rgb*(1.-amount)+tint;`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        totalEmissiveRadiance=totalEmissiveRadiance*(1.-amount)+.08*tint;`);
  };
  for(const layer of paths)layer.apply();
}

function fittings(body){
  const c=new T.Color();
  let x=0,z=0,u=1,v=0;
  function origin(cx,cz,a,b){x=cx;z=cz;u=a;v=b}
  function quad(a,b,d,e,tint){
    const start=body.positions.length/3;
    c.setHex(tint);
    for(const [s,y,t] of [a,b,d,e]){
      body.positions.push(x+u*s+v*t,y,z-v*s+u*t);
      body.colors.push(c.r,c.g,c.b);
    }
    body.indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  // Forward is local +Z, toward the room. Keep crease normals on the pads
  // and stainless profiles, instead of averaging them around the corners.
  function box(cx,cy,cz,w,h,d,color,faces=63){
    const l=cx-w/2,r=cx+w/2,t=cy+h/2,b=cy-h/2,f=cz+d/2,k=cz-d/2;
    const A=[l,b,f],B=[r,b,f],C=[r,t,f],D=[l,t,f],E=[l,b,k],F=[r,b,k],G=[r,t,k],H=[l,t,k];
    if(faces&1)quad(A,B,C,D,color);
    if(faces&2)quad(F,E,H,G,color);
    if(faces&4)quad(E,A,D,H,color);
    if(faces&8)quad(B,F,G,C,color);
    if(faces&16)quad(D,C,G,H,color);
    if(faces&32)quad(E,F,B,A,color);
  }
  return {origin,box,quad};
}

// Twelve tie points on each rim. Each strand runs to a pair of staggered
// knots below, narrowing to a throat before opening out again at the hem.
function lace(quad){
  const rings=[[3.05,.232],[2.962,.19],[2.89,.157],[2.825,.129],[2.77,.12],[2.71,.126],[2.64,.143]];
  function knot(row,i){
    const [y,r]=rings[row],a=(i+(row%2)*.5)*Math.PI/6;
    return [r*Math.sin(a),y,r*Math.cos(a)];
  }
  for(let row=0;row<rings.length-1;row++)for(let i=0;i<12;i++){
    const p=knot(row,i);
    for(const j of [i,i+(row%2?1:-1)]){
      const q=knot(row+1,j);
      const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2];
      const nx=q[0]+p[0],nz=q[2]+p[2];
      const a=nz*dy,b=nx*dz-nz*dx,c=-nx*dy;
      const w=(row===0?.0055:.0047)/Math.hypot(a,b,c);
      const edge=(v,k)=>[v[0]+a*k,v[1]+b*k,v[2]+c*k];
      quad(edge(p,w),edge(p,-w),edge(q,-w),edge(q,w),j===i?0xfffdf0:0xe0ded5);
    }
  }
}

function gym(model,{origin,box,quad}){
  courtPaint(model);
  const side=partition(find(model,'Porcelain'),(p,a,b,c)=>{
    for(const j of [a,b,c]){
      const y=p.getY(j),x=p.getX(j),z=p.getZ(j);
      if(y<2.62||y>3.06||Math.min(Math.abs(z),Math.abs(z-19))>.24||
        Math.abs(Math.abs(x-(x>17.5?35:0))-12.502)>.24)return false;
    }
    return true;
  },2304);
  const end=partition(find(model,'Canvas rail'),(p,a,b,c)=>{
    for(const j of [a,b,c])if(p.getY(j)<2.63||p.getY(j)>3.06)return false;
    return true;
  },5184);
  if(!side||!end)return;
  side.apply();end.apply();
  function goal(gap){
    lace(quad);
    // Moulded protective bumper and side wraps on the acrylic backboard.
    box(0,2.949,-gap,1.92,.109,.108,0x233043);
    for(const sign of [-1,1]){
      box(sign*.913,3.128,-gap,.092,.316,.097,0x202d40);
      box(sign*.66,2.984,-gap+.057,.039,.023,.009,0x8994a0);
      box(sign*.113,3.004,-gap+.035,.026,.086,.084,0xdd471c);
      box(sign*.113,3.024,-gap+.083,.018,.018,.025,0x784d3c);
    }
  }
  for(const [cx,cz] of [[0,0],[0,19],[35,0]]){
    for(const sign of [-1,1]){
      origin(cx-sign*12.502,cz,0,sign);
      goal(.368);
      if((cx===0&&sign===1)||(cx===35&&sign===-1)){
        // Existing four-section wall pad. Rounded seams catch grazing light.
        origin(cx-sign*15.76,cz,0,sign);
        for(const x of [-2.31,-.77,.77,2.31]){
          box(x,.9,.009,1.491,1.702,.027,0x313c46);
          for(const s of [-1,1]){
            const e=x+s*.7455;
            quad([e,.049,.022],[e+s*.018,.061,-.021],[e+s*.018,1.74,-.021],[e,1.751,.022],0x1d2630);
          }
          box(x,1.749,.003,1.49,.014,.042,0x59616a);
        }
      }
    }
    for(const x of [-11.4,1.93,11.4]){
      const sign=cz? -1:1;
      origin(cx+x,cz-sign*(x===1.93?7.773:7.769),sign,0);
      goal(.391);
    }
  }
}


// Derive the grating direction from each existing drain panel. The slots
// follow its long axis; their pitch and edge bevel are in metres. Filter the
// profile to its mean colour instead of drawing thousands of grating fins.
function overflow(model){
  const drain=find(model,'Deck drain');
  if(!drain||drain.geometry.index.count!==96)return;
  const g=drain.geometry,index=g.index.array,p=g.attributes.position;
  const uv=new Float32Array(p.count*2);
  for(let base=0;base<index.length;base+=6){
    let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity;
    for(let i=base;i<base+6;i++){
      const j=index[i],u=p.getX(j),v=p.getZ(j);
      x=Math.min(x,u);z=Math.min(z,v);X=Math.max(X,u);Z=Math.max(Z,v);
    }
    const across=X-x>Z-z;
    for(let i=base;i<base+6;i++){
      const j=index[i],u=p.getX(j)-x,v=p.getZ(j)-z;
      uv[2*j]=across?u:v;uv[2*j+1]=across?v:u;
    }
  }
  g.setAttribute('channelUV',new T.BufferAttribute(uv,2));
  const m=drain.material;
  m.customProgramCacheKey=()=>'pool-drain-1';
  m.onBeforeCompile=s=>{
    s.vertexShader='attribute vec2 channelUV; varying vec2 gutter;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\ngutter=channelUV;');
    s.fragmentShader='varying vec2 gutter;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      float u=gutter.x*40.;
      float sides=abs(gutter.y-.1235);
      float slots=1.-smoothstep(.093,.103,sides);
      float rib=fract(u);
      float detail=1.-smoothstep(.2,.86,fwidth(u));
      float gap=1.-smoothstep(.10,.17,abs(rib-.5));
      float bevel=1.-smoothstep(.018,.11,abs(rib-.72));
      float slat=mix(.76,1.-gap*.87+bevel*.18,detail);
      float joint=1.-smoothstep(.002,.006,abs(fract(gutter.x+.5)-.5));
      float rail=smoothstep(.111,.122,sides);
      diffuseColor.rgb*=vec3(.71,.76,.76)*mix(.94,slat,slots)*(1.-.39*joint*detail-.48*rail);`);
  };
}

function aquatic(model,{origin,box,quad}){
  if(find(model,'Stainless anchors')?.geometry.index.count!==2880||
     !find(model,'Non-slip navy tread'))return;
  overflow(model);
  for(const sign of [-1,1])for(let j=0;j<10;j++){
    // Attached to the original numbered OSB-style starting blocks, never
    // wider than the existing deck footprint. Front faces into the water.
    origin(-25*sign,-12+2.5*j,0,sign);
    // A single top face suffices for the flush fasteners and ledges.
    const top=16,sides=15;
    box(0,.032,-.46,.49,.021,.591,0x233344,top|sides);
    box(0,.613,-.29,.66,.023,.88,0x374858,sides|32);
    box(0,.58,-.263,.465,.036,.528,0x82919a,sides);
    box(0,.238,.102,.321,.034,.049,0x1f3a51,60);
    for(const s of [-1,1]){
      const x=.298*s;
      // Rail with a recessed slot, adjustment pins and rubber end caps.
      box(x,.711,-.563,.037,.045,.349,0x95a4aa,sides|top);
      box(x,.734,-.563,.022,.004,.318,0x18344a,top);
      for(let i=0;i<5;i++)box(x,.736,-.448-.053*i,.032,.003,.019,0xd2dadf,top);
      box(x,.714,-.745,.042,.057,.025,0x203a54,sides|top);
      box(.193*s,.57,.1,.059,.069,.054,0x46576a,sides);
      box(.193*s,.297,.1,.052,.036,.052,0x243548,sides);
    }
    // Grip strip at the sloped front edge of the tread. A separate pale
    // interruption marks its centre under the swimmer's forward foot.
    for(const [left,right,c] of [[-.296,-.05,0x2c6685],[-.05,.05,0xd1dce2],[.05,.296,0x2c6685]]){
      quad([left,.645,.12],[right,.645,.12],[right,.649,.073],[left,.649,.073],c);
    }
  }
  for(const [cx,cz,w,d] of [[0,-.75,50,25],[12.9,-26.75,25,18],[-11.15,-26.1,15.7,15.8],[-23,-31.5,5,5]]){
    for(const sign of [-1,1]){
      for(const [u,v,span] of [[sign,0,w],[0,sign,d]]){
        origin(cx-v*w*.5,cz-u*d*.5,u,v);
        box(0,.02,-.039,span,.026,.024,0x869eac,17);
        box(0,.016,-.021,span,.024,.015,0x285875,17);
        box(0,.015,-.292,span,.019,.017,0x9ca8ab,18);
      }
    }
  }
}

export function addSportsDetails(info,model,batch,mesh){
  const pool=info.id==='ubc-aquatic';
  if(!pool&&info.id!=='rec-north')return;
  const body=batch();
  const fixtures=model.children.find(c=>c.isGroup&&find(c,pool?'Deck drain':'Canvas rail'))||model;
  (pool?aquatic:gym)(fixtures,fittings(body));
  if(!body.indices.length)return;
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:pool?.29:.57,
    metalness:pool?.47:.035,side:T.DoubleSide});
  model.add(mesh(body,m,pool?'Lane hardware':'Court safety kit'));
}
