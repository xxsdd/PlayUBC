import * as T from 'three';

// Fine details only for the four measured room layouts. They run once at
// desktop room construction. Local axes let stage props share one mesh.
const tau=2*Math.PI,walnut=0x68412b,black=0x17181d,gilt=0xc28c47,iron=0x353437;
function builder(model,batch,mesh){
  const trim=batch(),shadow=batch(),tint=new T.Color();
  let ox=0,oy=0,oz=0,c=1,s=0;
  function origin(x,y,z,a=0){
    ox=x;oy=y;oz=z;c=Math.cos(a);s=Math.sin(a);
  }
  function v(x,y,z,color,alpha){
    const b=alpha==null?trim:shadow;
    const i=b.positions.length/3;
    b.positions.push(ox+x*c+z*s,y+oy,oz+z*c-x*s);
    tint.setHex(color);b.colors.push(tint.r,tint.g,tint.b);
    if(alpha!=null)b.colors.push(alpha);
    return i;
  }
  function face(a,b,d,e,col){
    const j=v(...a,col);
    if(a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2]){
      v(...d,col);v(...e,col);trim.indices.push(j,j+1,j+2);return;
    }
    v(...b,col);v(...d,col);v(...e,col);
    trim.indices.push(j,j+1,j+2,j,j+2,j+3);
  }
  function box(x,y,z,w,h,d,col,tilt=0){
    const a=Math.cos(tilt),b=Math.sin(tilt);
    function at(u,t,r){return [x+u*w*.5,y+(t*h*a-r*d*b)*.5,z+(t*h*b+r*d*a)*.5]}
    for(const q of [-1,1]){
      face(at(-q,-1,q),at(q,-1,q),at(q,1,q),at(-q,1,q),col);
      face(at(q,-1,q),at(q,-1,-q),at(q,1,-q),at(q,1,q),col);
      face(at(-1,q,q),at(1,q,q),at(1,q,-q),at(-1,q,-q),col);
    }
  }
  // Open tapers have both ends seated in adjacent parts.
  function shaft(a,b,r,col,end=r,n=6){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],len=Math.hypot(x,y,z),h=Math.hypot(x,z);
    const u=h>1e-5?z/h:1,w=h>1e-5?-x/h:0;
    const start=trim.positions.length/3;
    for(let j=0;j<n;j++){
      const l=Math.cos(tau*j/n),m=Math.sin(tau*j/n)/len;
      const dx=u*l+y*w*m,dy=(z*u-x*w)*m,dz=w*l-y*u*m;
      v(a[0]+r*dx,a[1]+r*dy,a[2]+r*dz,col);
      v(b[0]+end*dx,b[1]+end*dy,b[2]+end*dz,col);
      const i=start+j*2,k=start+(j+1)%n*2;
      trim.indices.push(i,k,k+1,i,k+1,i+1);
    }
  }
  function contact(x,y,z,w,d,strength=.43){
    const center=v(x,y,z,0x170c08,strength),n=16;
    for(let j=0;j<n;j++){
      const a=tau*j/n;
      v(x+w*Math.cos(a),y,z+d*Math.sin(a),0x170c08,0);
      shadow.indices.push(center,center+1+(j+1)%n,center+j+1);
    }
  }
  function finish(){
    if(trim.indices.length)model.add(mesh(trim,new T.MeshStandardMaterial({
      vertexColors:true,roughness:.46,metalness:.17,side:T.DoubleSide
    }),'Gallery joinery'));
    if(shadow.indices.length)model.add(mesh(shadow,new T.MeshBasicMaterial({
      vertexColors:true,transparent:true,depthWrite:false
    }),'Gallery contact'));
  }
  return {origin,box,shaft,face,contact,finish};
}

// The old instrument and bench are distributed across three shared meshes.
// Confirm all source components before replacing anything. A changed
// contributor layout falls back to its own piano without deleting its stage.
function releasePiano(model){
  const changes=[];
  for(const [name,count] of [['stone',964],['metal',332],['oak',60]]){
    const g=model.children.find(o=>o.material?.name===name)?.geometry;
    if(!g?.index)return false;
    const p=g.attributes.position,indices=g.index.array,keep=[];
    function inside(i){
      return p.getX(i)>-1.43&&p.getX(i)<.79&&p.getY(i)>.88&&p.getY(i)<2.7&&
        p.getZ(i)>-13.32&&p.getZ(i)<-10.3;
    }
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2];
      if(!inside(a)||!inside(b)||!inside(c))keep.push(a,b,c);
    }
    if(indices.length-keep.length!==count*3)return false;
    changes.push([g,keep]);
  }
  for(const [g,keep] of changes)g.setIndex(keep);
  return true;
}

function seatBacks(model){
  // Reuse the existing veneer and let the darker part of each shell
  // descend into shadow. Vary the cut from seat to seat.
  const chair=model.children.find(o=>o.material?.name==='chairs');
  const oak=model.children.find(o=>o.material?.name==='oak');
  if(!chair||!oak?.material.map||chair.material.map)return;
  const g=chair.geometry,{position:p,color}=g.attributes;
  if(!color||g.attributes.uv)return;
  const uv=new Float32Array(2*p.count);
  for(let j=0;j<p.count;j++){
    const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
    const gain=.5+.49*T.MathUtils.smoothstep(y,.36,1.05);
    color.setXYZ(j,color.getX(j)*gain*1.35,color.getY(j)*gain*1.43,color.getZ(j)*gain*1.59);
    uv[2*j]=x*.53+Math.round(z)*.118;
    uv[2*j+1]=y*.4;
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  chair.material.map=oak.material.map;
  chair.material.roughness=.42;
}

// Bake a pair of soft sidelight pools into the pleated upstage black.
// The taper and falloff use the drape's actual fold depth.
function lightDrape(model){
  const {position:p,color}=model.children.find(o=>o.material?.name==='stone').geometry.attributes;
  if(!color)return;
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i),x=Math.abs(p.getX(i)),y=p.getY(i);
    if(z< -14.65||z> -14.11||x>8.76||y<.7||y>8.4||color.getX(i)>.02)continue;
    const beam=Math.exp(-((x-2.65)**2)/4.4);
    const uplight=(.014+.154*beam*(1-y*.093))*(.35+1.24*(z+14.65));
    color.setXYZ(i,uplight,uplight*.42,uplight*.31);
  }
}

function auditorium(model,{origin,box,shaft,face,contact}){
  if(!releasePiano(model))return;
  seatBacks(model);
  lightDrape(model);
  // Turn the concert grand across the stage. Keyboard at +Z, long bass
  // side at -X, curved treble rim. The raised lid pivots on the bass edge.
  origin(-.75,.965,-10.72,-1.04);
  const rim=[[-.77,.12],[-.77,-2.1],[-.75,-2.23],[-.68,-2.35],[-.57,-2.42],
    [-.42,-2.445],[-.28,-2.42],[-.14,-2.34],[-.05,-2.21],[.02,-2.02],[.07,-1.76],
    [.15,-1.53],[.28,-1.35],[.49,-1.18],[.65,-1.1],[.74,-1.01],[.77,-.88],[.77,.12]];
  const lid=([x,z],e)=>[-.77+(x+.77)*.79,1.035+(x+.77)*.614+e,z];
  const edge=([x,z],y)=>[x,y,z];
  for(let i=0;i<rim.length;i++){
    const a=rim[i],b=rim[(i+1)%rim.length];
    for(const [l,h,col] of [[.64,.68,0x3d3030],[.68,.97,black],[.97,.983,gilt],[.983,1.02,black]]){
      face(edge(a,l),edge(b,l),edge(b,h),edge(a,h),col);
    }
    face(lid(a,0),lid(a,.048),lid(b,.048),lid(b,0),black);
    if(i===0||i===rim.length-1)continue;
    for(const [h,col] of [[0,0x392e29],[.048,black]]){
      face(lid([-.77,a[1]],h),lid(a,h),lid(b,h),lid([-.77,b[1]],h),col);
    }
    face(edge([-.77,a[1]],.929),edge(a,.929),edge(b,.929),edge([-.77,b[1]],.929),0x946031);
  }
  for(let j=0;j<18;j++){
    const x=-.68+j*.072;
    shaft([x,.944,-.17],[x-.05,.944,-2.2+j*.071],.0028,0xe0b064,.0028,4);
  }
  shaft([.63,1,-.85],lid([.45,-.97],0),.024,walnut);
  box(0,.691,.235,1.56,.1,.271,black);
  box(0,.8,.122,1.49,.116,.034,0x382320);
  for(const d of [-1,1])box(d*.736,.773,.24,.089,.159,.277,black);
  for(let j=0;j<52;j++){
    const x=(j-25.5)*.0265;
    box(x,.762,.246,.0248,.042,.22,0xf6ebd6);
    if(j!==51&&j%7!==1&&j%7!==4)box(x+.0132,.797,.209,.0135,.029,.138,0x09090a);
  }
  for(const [x,z] of [[-.676,.015],[.676,.015],[-.45,-2.19]]){
    shaft([x,.092,z],[x,.665,z],.039,black,.079,8);
    box(x,.087,z,.092,.072,.092,gilt);
    shaft([x-.049,.036,z],[x+.049,.036,z],.036,0xa67743,.036,8);
    contact(x,.004,z,.29,.19);
  }
  contact(-.08,.002,-.76,1.3,2.08,.54);
  box(0,.116,-.22,.27,.071,.087,black);
  for(const d of [-1,1]){
    box(.1*d,.375,-.22,.037,.53,.048,black);
    shaft([.112*d,.14,-.224],[.148*d,.65,-.7],.008,gilt);
  }
  for(const d of [-1,0,1])box(.069*d,.092,-.139,.038,.021,.19,gilt);
  box(0,.453,.807,.83,.089,.406,black);
  box(0,.518,.807,.82,.056,.395,0x382932);
  for(const d of [-1,1])for(const t of [-1,1]){
    box(d*.353,.22,.807+t*.142,.051,.44,.051,black);
    box(d*.353,.038,.807+t*.142,.056,.045,.056,gilt);
  }
  contact(0,.003,.807,.63,.538,.52);
  // Antique-brass nosing, side reveals and paired borders on the velvet.
  origin(0,0,0);
  for(const d of [-1,1]){
    for(const x of [8.36,8.54])box(x*d,4.96,-8.17,.045,8.05,.043,gilt);
    box(8.47*d,4.96,-8.24,.147,8.05,.093,walnut);
    for(let i=0;i<16;i++){
      const x=.403*i;
      const height=u=>7.17-.305*Math.cos(.739*u);
      for(const t of [0,.077])shaft([d*x,height(x)+t,-8.467],[d*(x+.403),height(x+.403)+t,-8.467],t?.012:.028,gilt);
    }
  }
  for(let i=-8;i<=8;i++)box(i*1.02,.44,-7.61,.99,.69,.046,i%2?0x63301d:0x6b3823);
  for(const y of [.08,.82])box(0,y,-7.58,17.4,.036,.04,gilt);
}

// Leave the existing Chan piano, acoustic shell and curved seat plan intact.
// Set up a small chamber ensemble on the raised, non-walkable platform.
function chamber(info,model,{box,shaft,origin,face,contact}){
  if(!info.solids?.some(([x,z,w,d])=>x<=-10&&z===8.64&&w>=10&&d>=18))return;
  // Veneer panels and aisle lights only on the end cheeks. Match the
  // row height to find the end of the curve, leaving private arms alone.
  model.traverse(o=>{
    if(!o.isInstancedMesh||o.count!==1532)return;
    const m=new T.Matrix4(),rows=new Map();
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m);
      const a=m.elements,x=a[12],y=a[13],z=a[14];
      if(Math.abs(a[5]-.69)>.001||Math.abs(x)>8||Math.abs(a[8])>.15)continue;
      const key=Math.round(y*1000);
      if(!rows.has(key))rows.set(key,[]);
      rows.get(key).push([x,y,z,Math.atan2(a[8],a[10])]);
    }
    for(const row of rows.values()){
      if(row.length<12||row.length>30)continue;
      for(const d of [-1,1]){
        origin(...(d>0?row[row.length-1]:row[0]));
        function panel(x,y,w,h,col){
          x*=d;
          face([x,y-h,-w],[x,y-h,w],[x,y+h,w],[x,y+h,-w],col);
        }
        panel(.023,0,.176,.298,0x49291d);
        panel(.025,.01,.162,.275,0x87502c);
        panel(.027,.181,.067,.037,0xb3844b);
        panel(.029,.181,.054,.025,0x442919);
        panel(.031,.181,.029,.005,0xd4ad66);
        box(.027*d,-.195,.017,.037,.063,.167,iron);
        panel(.047,-.205,.064,.014,0xffdc91);
      }
    }
  });
  function stand(){
    const tilt=-.29;
    box(0,1.07,0,.53,.35,.026,black,tilt);
    box(0,.906,.052,.54,.022,.11,0x362f27);
    for(const d of [-1,1])box(d*.11,1.074,.022,.217,.305,.004,0xffefce,tilt);
    shaft([0,.031,.06],[0,.928,.06],.016,iron,.01);
    box(0,.948,.018,.194,.062,.067,iron);
    box(0,.592,.06,.047,.081,.044,black);
    for(let k=0;k<3;k++){
      const t=tau*k/3;
      shaft([0,.16,.06],[.211*Math.cos(t),.018,.06+.211*Math.sin(t)],.01,iron);
    }
    contact(0,.005,.06,.345,.28);
  }
  for(const [x,z,angle] of [[1.02,11.33,-.61],[2.36,11.86,-.49],[3.81,12.71,-.36],
    [4.62,14.16,-.18],[3.03,14.05,-.2],[1.52,13.37,-.24],[.02,13.75,.05],
    [-1.47,14.24,.23],[-2.99,14.94,.34],[-4.56,15.42,.45],[-5.97,14.77,.73],[-6.87,13.16,.99]]){
    origin(x,.927,z,-angle);
    const velvet=0x702638;
    box(0,.474,0,.479,.066,.444,velvet);
    box(0,.427,0,.443,.046,.392,black);
    box(0,.815,.268,.461,.254,.054,velvet,.16);
    for(const d of [-1,1]){
      shaft([.202*d,.018,-.21],[.198*d,.43,-.151],.014,iron);
      shaft([.21*d,.018,.241],[.196*d,.431,.183],.014,iron);
      shaft([.196*d,.43,.183],[.19*d,.923,.312],.013,iron);
    }
    contact(0,.004,0,.54,.529,.5);
    origin(x+.701*Math.sin(angle),.927,z-.701*Math.cos(angle),-angle);
    stand();
  }
  origin(-.33,.927,10.45,0);
  box(0,.096,0,1.23,.185,.98,walnut);
  box(0,.192,0,1.211,.034,.958,0x793044);
  for(const d of [-1,1])shaft([d*.58,.2,-.412],[d*.58,1.164,-.412],.02,gilt);
  shaft([-.594,1.154,-.412],[.594,1.154,-.412],.025,black);
  contact(0,.003,0,1.31,1.14,.55);
  origin(-.33,.927,11.09,Math.PI);
  stand();
  // Copper timpani shells taper from their hoops to the tension frames.
  for(const [x,r,h] of [[.34,.381,.947],[1.3,.431,.856]]){
    origin(x,.927,15.89,0);
    shaft([0,.304,0],[0,.476,0],.131,0xac5a31,r*.8,20);
    shaft([0,.476,0],[0,h-.041,0],r*.8,0xb46737,r,20);
    shaft([0,h-.064,0],[0,h,0],r+.02,iron,r+.02,20);
    for(let i=0;i<20;i++){
      const edge=t=>[r*Math.cos(t),h,r*Math.sin(t)];
      face([0,h,0],edge(tau*i/20),edge(tau*(i+.5)/20),edge(tau*(i+1)/20),0xd9c5a9);
      if(i%2)continue;
      const a=tau*i/20,c=Math.cos(a),s=Math.sin(a);
      shaft([.12*c,.26,.12*s],[(r+.025)*c,h-.01,(r+.025)*s],.01,0x847769,.015,5);
    }
    for(let i=0;i<3;i++)shaft([0,.321,0],[.3*Math.cos(tau*i/3),.011,.3*Math.sin(tau*i/3)],.022,iron);
    contact(0,.002,0,.591,.589,.5);
  }
}

// The vessel remains the original, unpainted study. Model its construction
// and the museum supports without inventing crest figures or clan designs.
function greatHall(model,{shaft,box,contact,face}){
  const hull=model.children.find(o=>o.geometry?.attributes.position?.count===559&&
    Math.abs(o.geometry.attributes.position.getZ(0)+9.61)<.01);
  if(!hull)return;
  const p=hull.geometry.attributes.position;
  const cx=6.78;
  // The 43 transverse stations of the dugout are the source of truth.
  // Both rubbed gunwales and the shadow lines follow the actual sheer.
  for(const d of [-1,1]){
    function rail(station,y){
      const i=station*13+(d<0?0:12);
      const x=p.getX(i)-cx;
      return [cx+x*(1-.62*Math.pow(y,1.7))+d*.006,p.getY(i)-y,p.getZ(i)];
    }
    for(let j=0;j<42;j++){
      for(const [t,b,col] of [[.046,.098,0x48261d],[.097,.111,0xd89a58],[.112,.136,0x6b3e24]]){
        face(rail(j,t),rail(j+1,t),rail(j+1,b),rail(j,b),col);
      }
    }
    // Pale lashings rise over the rim, with a dark return below the thwart.
    for(const j of [9,15,21,27,33]){
      const [x,y,z]=rail(j,0);
      for(const dz of [-.049,-.016,.016,.049]){
        shaft([x+d*.039,y-.111,z+dz],[x+d*.039,y+.074,z+dz],.009,0xd8ad74,.009,5);
        shaft([x+d*.039,y+.074,z+dz],[x-d*.073,y+.07,z+dz],.009,0xb58955,.009,5);
        shaft([x-d*.073,y+.07,z+dz],[x-d*.073,y-.078,z+dz],.009,0xc29a64,.009,5);
      }
    }
  }
  for(const z of [-7.17,-4.57,-1.97]){
    for(const d of [-1,1]){
      const x=cx+d*.518;
      box(x,.32,z,.129,.409,.215,0x453632);
      box(x,.157,z,.195,.073,.233,0x796350);
      box(x,.574,z,.182,.065,.24,0x231c1a);
      shaft([x,.313,z-.116],[x,.313,z+.116],.022,0xc69e6d,.022,8);
      contact(x,.123,z,.37,.294);
    }
    contact(cx,.122,z,1.13,1.17,.63);
  }
  for(const d of [-1,1]){
    box(cx+d*1.154,.109,-4.57,.017,.021,10.82,0x987451);
    box(cx,.109,-4.57+d*5.43,2.307,.021,.017,0x987451);
  }
  // Recessed bench legs and alternating end grain, within both seat pads.
  for(const [x,z,l] of [[1.33,-1.34,3.86],[1.35,5.92,3.21]]){
    for(let i=0;i<7;i++)box(x+(i-3)*.091,.526,z,.086,.027,l,i%2?0x997650:0xa58460);
    for(const d of [-1,1])box(x,.408,z+d*(l*.5-.15),.662,.032,.094,iron);
  }
  // Geometric edge, hardware and seams for the existing dark plinths.
  model.traverse(o=>{
    if(!o.isInstancedMesh||o.count!==406)return;
    const m=new T.Matrix4();
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m);
      const a=m.elements,w=a[0],h=a[5],l=a[10],x=a[12],y=a[13],z=a[14];
      if(Math.abs(y-.045)>.002||w<1.4||w>2.2||l<1.25||l>2.4||Math.abs(h-.09)>.002)continue;
      for(const d of [-1,1]){
        box(x-w*.5-.004,.059,z+d*l*.365,.035,.054,.12,0x6d5944);
      }
      box(x-w*.5-.006,.027,z,.013,.024,l,black);
      contact(x,.004,z,w*.93,l*.9,.65);
    }
  });
}

// Original specimen plates. Keep the six collection headings and use
// one room-owned texture instead of drawing 66 individual label meshes.
const headings=['Tetrapods','Marine','Herbarium','Entomology','Fish','Fossils'];
const plateStart=[0,5,6,9,12,14,16];
function plates(){
  if(typeof document==='undefined')return;
  const sheet=document.createElement('canvas');
  sheet.width=1024;sheet.height=1408;
  const ctx=sheet.getContext('2d');
  if(!ctx)return;
  const ink='#283538',rust='#a55f31',ochre='#dfaf5b',paper='#f4ebd5';
  function oval(x,y,r,s,tilt,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,r,s,tilt,0,tau);ctx.fill();
  }
  function stroke(x,y,u,v,color,b=1){
    ctx.lineWidth=b;ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  }
  function path(shape,color){
    ctx.fillStyle=color;ctx.fill(new Path2D(shape));
  }
  for(let i=0;i<6;i++)for(let page=plateStart[i];page<plateStart[i+1];page++){
    const variant=page-plateStart[i];
    ctx.save();ctx.translate((page%4)*256,Math.floor(page/4)*352);
    ctx.scale(.8,352/448);
    const accent=['#a75d35','#ad7f33','#466b51','#795575','#435d73','#995043'][i];
    ctx.fillStyle='#202827';ctx.fillRect(0,0,320,448);
    ctx.fillStyle=accent;ctx.fillRect(0,0,320,88);
    ctx.fillStyle='#fff7e3';ctx.font='bold 37px Georgia, serif';ctx.fillText(headings[i],20,58);
    ctx.font='bold 14px Arial, sans-serif';ctx.fillStyle='#e0ccaa';ctx.fillText('UBC   /   COLLECTIONS',22,119);
    const shade=ctx.createRadialGradient(160,266,54,160,266,229);
    shade.addColorStop(0,paper);shade.addColorStop(1,'#c5b092');
    ctx.fillStyle=shade;ctx.fillRect(18,142,284,286);
    for(let j=0;j<11;j++)stroke(36+j*6,404,42+j*6,404,j%2?paper:ink,4);
    ctx.textAlign='right';ctx.fillText(('0'+(page+1)).slice(-2),292,119);
    ctx.translate(160,282);
    if(page===1){
      // Frontal owl with paired facial discs and streaked mantle.
      oval(0,33,65,78,0,'#775338');
      for(const d of [-1,1]){
        oval(52*d,46,24,64,d*.23,ink);
        for(let j=0;j<6;j++)stroke(44*d,j*12,64*d,5+j*12,'#836245',3);
      }
      for(let j=-3;j<=3;j++)for(let t=0;t<4;t++)oval(j*11,32+t*18,3,6,j*.09,ochre);
      oval(0,-39,79,66,0,'#563e2b');
      for(const d of [-1,1]){
        oval(30*d,-35,39,46,.36*d,paper);
        oval(29*d,-40,15,16,0,ochre);oval(29*d,-40,10,13,0,ink);
        oval(29*d-4,-45,3,3,0,paper);
      }
      path('M-9 -28L0 -6 9 -28Z',rust);
      stroke(-92,103,87,96,'#543d2b',6);
    }else if(page===2){
      // A spread bat wing shows the finger bones supporting its membrane.
      for(const d of [-1,1]){
        ctx.save();ctx.scale(d,1);
        path('M4 -14 Q37 -111 126 -59Q99 -40 101 -8 Q72 -31 65 19Q32 1 11 64Z','#805942');
        for(const [x,y] of [[124,-59],[101,-8],[65,19],[11,64],[5,-13]])
          stroke(43,-59,x,y,ink,3);
        stroke(3,7,43,-59,'#cfad7d',5);
        oval(8,-27,6,16,d*.17,ink);ctx.restore();
      }
      oval(0,9,15,39,0,ink);
    }else if(i===0){
      if(variant===3)ctx.scale(-.84,1.05);
      if(variant===4)ctx.scale(1.09,.85);
      // A robin with individually layered coverts and tail feathers.
      path('M-114 101 Q-69 68 -50 11 L-12 29 Q-41 72 -114 101',ink);
      for(const d of [-25,14]){
        stroke(d,30,d-6,72,'#664c38',3);stroke(d-6,72,d+11,76,ink,2);
      }
      oval(0,3,77,45,-.57,variant===3?'#769699':variant===4?'#dda746':'#b46132');
      oval(44,-39,37,36,0,ink);
      if(variant===3)path('M13 -68L-14 -99 37 -78 47 -89 66 -63Z',ink);
      path(variant===4?'M70 -55L88 -47 69 -40Z':'M70 -55L116 -47 69 -40Z',ochre);
      oval(53,-54,6,6,0,paper);oval(53,-54,4,4,0,'#192328');
      path('M-100 46Q-57 -20 15 -49 Q48 21 -100 46','#485659');
      for(let j=0;j<7;j++)oval(-47+j*3,2+j*4,50-j*2,5,-.48,j%2?'#263438':'#65716c');
      for(let j=0;j<4;j++)stroke(42+j*5,-13,60+j*4,-17,paper,3);
      stroke(-111,62,104,88,'#66513c',5);
    }else if(i===1){
      for(let j=0;j<5;j++){
        ctx.rotate(tau/5);
        path('M-35 -21Q-12 -114 0 -117Q13 -107 35 -21L0 19Z','#ae4e32');
        for(let t=1;t<11;t++)for(let d=-1;d<=1;d++)
          oval(d*(16-t),-t*9,2.4,3.1,0,d?ochre:paper);
      }
      oval(0,0,12,12,0,ochre);
    }else if(i===4){
      if(variant)ctx.scale(-1,1.32);
      path('M-65 -3L-118 -44 -106 -8 -121 38 -65 7Z',ink);
      path('M-41 -31L-10 -70 7 -67 18 -29Z',accent);
      path('M-31 18L-65 54 -18 33 34 62 39 22Z',ink);
      oval(7,0,94,38,-.051,accent);
      path('M-82 7Q12 48 99 3Q34 66 -82 7','#d2bc91');
      for(let j=0;j<12;j++)for(let t=0;t<4;t++){
        oval(-54+j*9+t*2,-19+t*7,2.4,1.9,.2,t===0?ink:ochre);
      }
      stroke(-64,-3,50,-6,paper,2);
      oval(72,-12,9,9,0,ochre);oval(72,-12,6,6,0,ink);
      for(let j=0;j<5;j++)stroke(46+j,-26,43+j*2,19,ink);
      if(variant)for(let j=0;j<18;j++)stroke(-79+j*7,-10,-73+j*7,-46+7*Math.cos(j),rust,2);
    }else if(i===2&&variant===1){
      for(let j=-2;j<=2;j++){
        ctx.save();ctx.translate(0,48);ctx.rotate(j*.642);
        const h=156-Math.abs(j)*28;
        for(let n=1;n<16;n++){
          const r=Math.sin(n*.198);
          oval(0,-h*n/16,32*r,15,0,j%2?'#61713f':'#405e3d');
          if(n%2)for(const d of [-1,1])stroke(0,-h*n/16,27*d*r,-h*n/16-14,'#b9b464',1);
        }
        stroke(0,0,0,-h,'#d2bf7c',2);ctx.restore();
      }
      stroke(0,48,12,109,ink,4);
    }else if(i===2){
      if(variant)ctx.scale(-.75,.95);
      stroke(-40,109,31,-108,'#5c6032',3);
      for(let j=0;j<15;j++){
        const y=88-j*13,x=-.33*y,d=j%2?1:-1,w=81-j*3.8;
        stroke(x,y,x+w*d,y-29,ink,1.4);
        for(let k=0;k<10;k++)oval(x+d*(.09+k*.094)*w,y-1-k*3,15-j*.53,4.7-j*.16,
          d*(k%2?.14:-.92),k%3===0?'#57754a':'#354e3d');
      }
    }else if(i===3&&variant===1){
      for(const d of [-1,1])for(const y of [-48,-20]){
        oval(61*d,y,56,15,-.12*d,'#728b85');
        for(let j=0;j<7;j++)stroke(0,y+7,110*d,y-11+j*2.4,ink,.94);
      }
      oval(0,-67,14,12,0,ink);oval(0,-30,9,32,0,ink);
      for(let j=0;j<14;j++)oval(0,j*8,6-j*.2,6,0,j%2?ink:'#42797c');
    }else if(i===3){
      if(variant){ctx.scale(.85,.85);ctx.rotate(-.32)}
      for(const d of [-1,1]){
        ctx.save();ctx.scale(d,1);
        path('M0 -11 Q39 -117 111 -83Q138 -56 80 9 Q106 69 49 84Q8 79 0 10Z',ink);
        for(let j=0;j<8;j++){
          ctx.save();ctx.rotate(-.94+j*.143);oval(47,-8,32+11*Math.sin(j*.54),4.6,0,ochre);ctx.restore();
          oval(32+j*7,57-j*7,14,5,.63+j*.032,rust);
          oval(40+j*10,-77+1.72*(j-3)**2,2.8,2.8,0,paper);
        }
        stroke(0,-38,24,-80,ink,1.8);ctx.restore();
      }
      oval(0,0,6,47,0,ink);
    }else if(variant){
      for(let j=-16;j<=16;j++){
        ctx.save();ctx.rotate(.059*j);
        stroke(0,78,150*Math.sin(.025*j),-98+.13*j*j,j%2?rust:ochre,6);
        ctx.restore();
      }
    }else{
      oval(0,0,106,103,0,'#8e6c46');
      for(let j=0;j<122;j++){
        const a=j*.151,r=1.4*Math.exp(.225*a);
        stroke(.528*r*Math.cos(a+.088),.528*r*Math.sin(a+.088),r*Math.cos(a),r*Math.sin(a),j%2?paper:ochre,1+r*.036);
      }
    }
    ctx.restore();
  }
  const tex=new T.CanvasTexture(sheet);tex.colorSpace=T.SRGBColorSpace;return tex;
}

// The lower gallery's blue whale plate sits just inside the edge of the
// pedestrian floor. Keep the entire shadow box behind that same boundary.
function whaleMount(model,{origin,box,face}){
  const sign=model.children.find(o=>o.material?.isMeshBasicMaterial&&o.material.map&&
    o.geometry.attributes.position.count===4&&Math.abs(o.position.x+6.615)<.001&&
    Math.abs(o.position.y-2.3)<.001&&Math.abs(o.position.z+12.8)<.001);
  if(!sign)return;
  origin(-6.615,2.3,-12.8,Math.PI/2);
  const brass=0xb69a68,teal=0x213c47,bone=0xffe6b7;
  box(0,-.49,-.109,4.98,3.41,.137,0x27272a);
  box(0,-.48,-.027,4.09,2.62,.039,teal);
  box(0,-1.251,-.004,3.998,.927,.019,0x15303e);
  for(const d of [-1,1]){
    box(2.019*d,-.47,.003,.036,2.60,.052,brass);
    for(let j=0;j<5;j++)box((2.102+j*.081)*d,-.49,-.014,.049,3.29,.055,j%2?0x815134:0x70462f);
  }
  for(const y of [-1.755,-.769,.769])box(0,y,.004,4.074,.032,.048,brass);
  box(0,.84,-.007,4.19,.082,.073,iron);
  box(0,.805,.024,3.973,.017,.016,0xffedc9);

  // A low-relief lateral study. Tapered, angled facets catch the light
  // differently along the rostrum, rib cage, pectoral fin and caudal spine.
  function strip(points,depth,col){
    const edge=([x,y,w],d)=>[x,y-1.232+w*d,depth+.004*d];
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      face(edge(a,-1),edge(b,-1),edge(b,1),edge(a,1),col);
    }
  }
  strip([[-1.87,.015,.014],[-1.36,.106,.033],[-1.05,.13,.05],[-.93,.111,.102],[-.784,.095,.062]],.017,bone);
  strip([[-1.87,-.016,.013],[-1.44,-.064,.02],[-1.12,-.062,.025],[-.925,.019,.032]],.019,0xe1c396);
  const curve=t=>.105+.085*Math.sin(t*Math.PI*2.2)-.092*t;
  for(let j=0;j<51;j++){
    const t=j/51,x=-.77+3.28*t-.65*t*t,w=(3.28-1.3*t)/51,h=.053-.039*t;
    const y=curve(t),a=x+w*.084,b=x+w*.91;
    strip([[a,y,h],[b,y,h*.93]],.014,j%2?bone:0xf0d49b);
    if(j<40)strip([[a+w*.27,y+h,.008],[b+.025,y+h+.138*Math.sin(.25+j*.071),.002]],.018,bone);
    if(j<14){
      const r=.18+.19*Math.sin(.35+j*.22);
      strip([[a,y-.03,.019],[a+.058,y-r*.38,.017],[a+.041,y-r*.76,.013],[a-.02,y-r,.007]],.019,0xe6ce9e);
    }
  }
  strip([[-.744,-.07,.048],[-.593,-.103,.065],[-.452,-.191,.026],[-.262,-.248,.03]],.026,bone);
  for(let j=0;j<4;j++)strip([[-.265,-.221-.016*j,.006],[.144-.054*j,-.271-.025*j,.003]],.026,bone);
  origin(0,0,0);
}

// Recessed drawers, display hoods, framing and end returns share the main
// gallery's joinery batch. Follow the decreasing clearance below the ramp.
function rampCases(model,{box},maps,plate){
  const headers=model.children.filter(o=>o.material?.isMeshBasicMaterial&&maps.includes(o.material.map)&&
    Math.abs(o.position.x+4.775)<.001&&Math.abs(o.position.y-1.06)<.001);
  if(headers.length!==4)return;
  for(const card of headers){
    const z=card.position.z,index=maps.indexOf(card.material.map);
    plate(-4.658,1.239,z,-.49,.67,plateStart[index]+(z>0&&index===3?1:0));
    card.visible=false;
    box(-4.739,1.239,z,.145,1.407,1.053,0x3b2f26);
    box(-4.732,.275,z,.166,.449,3.233,0x212526);
    for(const d of [-1,1]){
      box(-4.654,1.239,z+d*.506,.053,1.398,.025,0xb19464);
      box(-4.654,1.239+d*.686,z,.053,.03,1.036,0xb19464);
    }
    for(const y of [.172,.384])for(const offset of [-1,0,1]){
      box(-4.636,y,z+offset*1.063,.034,.198,1.047,offset===0?0x5e4633:0x543e2d);
      box(-4.603,y+.038,z+offset*1.063,.042,.027,.289,0xc2a775);
    }
    box(-4.666,.514,z,.255,.04,3.254,0x977454);
    box(-4.677,1.991,z,.257,.042,3.254,0x73563c);
    box(-4.559,1.961,z,.032,.069,3.254,0xb09063);
    for(const u of [-1.57,-.545,.545,1.57])box(-4.72,1.237,z+u,.171,1.40,.051,0x73553c);
  }
}

function beaty(model,tools,batch,mesh){
  // Match the supplied unlit collection plates only. Smaller, tilted labels
  // elsewhere in the building belong to the historic installation.
  const cards=model.children.filter(o=>o.isMesh&&o.material.isMeshBasicMaterial&&o.material.map&&
    Math.abs(o.position.y-1.58)<.001&&o.geometry.attributes.position.count===4&&
    Math.abs(o.geometry.attributes.position.getY(0)-.695)<.001);
  const maps=[...new Set(cards.map(o=>o.material.map))];
  if(cards.length!==66||maps.length!==6)return;
  const {face,shaft}=tools;
  whaleMount(model,tools);
  const tex=plates();
  if(!tex)return;
  // Only the room-facing half is visible. Keep three faces for each
  // continuous rail and curl the free ends of the pulls back to the case.
  function rail(x,y,z,h,w,col,vertical=false){
    const at=(a,b,d)=>vertical?[x-d,y+a,z+b]:[x-d,y+b,z+a];
    const profile=[[-h,0],[-h*.8,.033],[h*.8,.033],[h,0]];
    for(let j=1;j<profile.length;j++){
      const a=profile[j-1],b=profile[j];
      face(at(-w,...a),at(w,...a),at(w,...b),at(-w,...b),col);
    }
    if(!vertical&&w<.2){
      for(const d of [-w,w])face(...profile.map(p=>at(d,...p)),col);
    }
  }
  const b=batch();
  function plate(x,y,z,w,h,page){
    const idx=b.positions.length/3;
    for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      b.positions.push(x,y+dy*h,z+dx*w);
      b.colors.push(1,1,1);b.uv.push((page%4+.5+.494*dx)/4,1-(Math.floor(page/4)+.5-.496*dy)/4);
    }
    b.indices.push(idx,idx+1,idx+2,idx,idx+2,idx+3);
  }
  rampCases(model,tools,maps,plate);
  for(const card of cards){
    const {x,y,z}=card.position,i=maps.indexOf(card.material.map);
    const page=plateStart[i]+(Math.round((z+15.2)/2.25)+Math.round(x))%(plateStart[i+1]-plateStart[i]);
    plate(x,y,z,.497,.695,page);
    card.visible=false;
    for(const d of [-1,1]){
      rail(x,y,z+.498*d,.011,.706,0x957f62,true);
      rail(x,y+.696*d,z,.012,.507,0x746249);
    }
    // Drawer pulls stay flush enough not to obstruct an aisle.
    for(let r=0;r<4;r++)rail(x-.019,.19+.197*r,z,.015,.138,0xb19b7c);
  }
  model.add(mesh(b,new T.MeshBasicMaterial({map:tex}),'Collection folios'));
  // Strengthen the pale, porous bone against amber light. Keep the suspended
  // specimen itself, including every rib, vertebra and flipper in its pose.
  const skull=model.children.find(o=>o.geometry?.attributes.position?.count===18282);
  if(!skull?.material.map)return;
  const seen=new Set();
  for(const o of model.children){
    const m=o.material;
    if(m?.map?.source!==skull.material.map.source||seen.has(m))continue;
    seen.add(m);
    m.color.multiply(new T.Color().setRGB(1.31,1.45,1.68));
    m.roughness=.77;
  }
  // Tapered cheek arches on either side of the braincase and an exposed
  // mounting brace across the open mandibles. No teeth on a baleen whale.
  for(const d of [-1,1]){
    const p=(x,y,z)=>[-1.67+d*x,y,z],ivory=0xd9c6a4;
    const edges=[[.63,7.57,-5.33,.22],[1.06,7.42,-5.66,.182],[1.335,7.18,-6.04,.13],
      [1.36,7.05,-6.43,.084],[1.24,7.052,-6.77,.053],[.89,7.35,-7.29,.107]];
    for(let i=1;i<edges.length;i++){
      const a=edges[i-1],u=edges[i];
      shaft(p(...a),p(...u),a[3],ivory,u[3],9);
    }
    shaft(p(.58,7.21,-5.27),p(1.22,6.993,-6.15),.122,ivory,.035,8);
  }
  shaft([-3.244,4.97,-8.83],[-.096,4.97,-8.83],.013,iron);
}
export function addGalleryDetails(info,model,batch,mesh){
  const id=info.id;
  if(id!=='old-aud'&&id!=='chan-shun'&&id!=='moa-hall'&&id!=='beaty-museum')return;
  const tools=builder(model,batch,mesh);
  switch(id){
    case 'old-aud': auditorium(model,tools);break;
    case 'chan-shun': chamber(info,model,tools);break;
    case 'moa-hall': greatHall(model,tools);break;
    case 'beaty-museum': beaty(model,tools,batch,mesh);break;
  }
  tools.finish();
}
