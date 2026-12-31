import * as T from 'three';

// Locations in the original public-room coordinate systems (metres). Look
// for the supporting geometry as well as the ID: a contributor may replace
// a whole room with a different floor plan. Never patch the source GLBs.
const tau=Math.PI*2;
function anchor(part,x,y,z){
  const p=part?.geometry?.attributes.position;
  if(!p)return false;
  for(let i=0;i<p.count;i++){
    if(Math.abs(p.getX(i)-x)<.002&&Math.abs(p.getY(i)-y)<.002&&Math.abs(p.getZ(i)-z)<.002)return true;
  }
  return false;
}

// The upper bridges, clerestories and rafters exist in the source but an
// older suspended ceiling and eight emitting panels conceal the whole void.
// Only unmask the surveyed set. Do not cut new holes into modified assets.
function uncoverAtrium(part){
  const edits=[];
  for(const [material,edge,low,high] of [['plain',6.1,4.485,4.695],['light',4.012,4.407,4.489]]){
    const g=part(material)?.geometry,src=g?.index?.array,p=g?.attributes.position;
    if(!src||!p)return false;
    const ids=[];
    const corner=i=>Math.abs(Math.abs(p.getX(i))-edge)<.001&&
      (Math.abs(p.getY(i)-low)<.001||Math.abs(p.getY(i)-high)<.001);
    for(let i=0;i<src.length;i+=3){
      if(corner(src[i])&&corner(src[i+1])&&corner(src[i+2]))ids.push(i);
    }
    if(ids.length!==8*12)return false;
    edits.push(()=>{
      let n=0,out=0;
      for(let i=0;i<src.length;i+=3){
        if(i===ids[n]){n++;continue}
        src[out++]=src[i];src[out++]=src[i+1];src[out++]=src[i+2];
      }
      g.setIndex(new T.BufferAttribute(src.slice(0,out),1));
    });
  }
  edits.forEach(f=>f());
  return true;
}

// The old fire decal already has correctly oriented UVs. Animate a pair of
// turbulence fields only on those two triangles, with a dark refractory
// backing and separate gas jets. No lights, particles or canvas uploads.
function hearth(part){
  const mat=part.material;
  if(!mat.map||!mat.emissiveMap)return;
  const clock={value:0};
  mat.onBeforeRender=()=>{clock.value=performance.now()*.001};
  mat.customProgramCacheKey=()=> 'koerner-hearth-v1';
  mat.onBeforeCompile=s=>{
    s.uniforms.hearthTime=clock;
    s.fragmentShader='uniform float hearthTime;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
        vec2 hp=vec2(vMapUv.x,1.-vMapUv.y);
        float u=hp.x*87.,v=hp.y,t=hearthTime;
        u+=v*(1.8*sin(7.*v-t*3.+u*.14)+.68*sin(11.*v-t*4.));
        float plume=sin(u+2.4*sin(u*.84+t*1.9-7.*v))*.084+sin(.42*u+t*2.-5.*v)*.07;
        float core=.16+.074*cos(u*1.6+t*2.8-v*12.)+plume+.073*sin(u*.22-t);
        float hue=1.-smoothstep(.0,.34,v-core);
        hue*=.79+.21*sin(1.33*u+.22*sin(t*4.-7.*v)+t*.49);
        float heat=hue*hue*(.56+.22*sin(u*1.4-t*4.-v*18.)+.21*cos(u*.16+t*2.3));
        vec3 blaze=vec3(1.,.21,.015)*heat+vec3(1.,.65,.22)*max(0.,1.-v*3.8)*hue;
        diffuseColor.rgb=vec3(.018,.014,.011);
      `).replace('#include <emissivemap_fragment>','totalEmissiveRadiance=blaze*2.25;');
  };
}

export function addStudyDetails(info,model,batch,mesh){
  const id=info.id;
  const parts=model.children[0]?.isGroup?model.children[0].children:model.children;
  const part=name=>parts.find(o=>o.material?.name===name);
  switch(id){
    case 'ikb-chapman':if(!anchor(part('shade'),-3.2695,6.834,9.454))return;break;
    case 'asian-library':if(!anchor(part('plain'),-4.7885,1.039,11.2195))return;break;
    case 'allard-law':if(!anchor(part('plain'),-8.155,1.029,-.944))return;break;
    case 'koerner-library':if(!anchor(part('fire'),4.455,.52,-5.489))return;break;
    case 'sauder-atrium':if(!uncoverAtrium(part))return;break;
    default:return;
  }
  const body=batch(),prints=batch(),tint=new T.Color();
  const charcoal=0x28282a,black=0x181d1f,steel=0x90a3a6,bronze=0x977043,brass=0xe1b471,paperTint=0xead8b8;
  // Hard normals at folds. Shaded profiles and rebates share one material.
  let x=0,y=0,z=0,c=1,s=0;
  function at(a,b,d,angle=0){x=a;y=b;z=d;c=Math.cos(angle);s=Math.sin(angle)}
  function face(a,b,d,e,color,target=body){
    const base=target.positions.length/3;
    tint.setHex(color);
    for(const [u,h,v] of [a,b,d,e]){
      target.positions.push(x+c*u+s*v,y+h,z+c*v-s*u);
      target.colors.push(tint.r,tint.g,tint.b);
    }
    target.indices.push(base,base+1,base+2,base,base+2,base+3);
  }
  // Local +z points out of the front. Optional slope is rise per metre of z.
  function box(u,h,v,w,H,D,color,slope=0){
    const l=u-w/2,r=u+w/2,t=h+H/2,b=h-H/2,f=v+D/2,k=v-D/2,dy=slope*D/2;
    const a=[l,b+dy,f],d=[r,b+dy,f],e=[r,t+dy,f],g=[l,t+dy,f];
    const p=[l,b-dy,k],q=[r,b-dy,k],j=[r,t-dy,k],m=[l,t-dy,k];
    face(a,d,e,g,color);face(q,p,m,j,color);
    face(d,q,j,e,color);face(p,a,g,m,color);
    face(g,e,j,m,color);face(p,q,d,a,color);
  }
  function band(r,h,t,col){
    for(let i=0;i<12;i++){
      const a=i*tau/12,b=(i+1)*tau/12;
      const p=h=>[r*Math.sin(a),h,r*Math.cos(a)],q=h=>[r*Math.sin(b),h,r*Math.cos(b)];
      face(p(h),q(h),q(t),p(t),col);
    }
  }
  function book(u,h,v,w,d,col){
    box(u,h+.014,v,w,.028,d,col);
    box(u,h+.014,v+.003,w-.008,.02,d-.003,0xf2e6ce);
  }
  function jacket(u,h,v,w,d,tile){
    const l=u-w/2,r=u+w/2,t=h+d/2,b=h-d/2;
    face([l,b,v],[r,b,v],[r,t,v],[l,t,v],0xffffff,prints);
    const a=tile%4*.25,k=Math.floor(tile%8/4)*.5;
    prints.uv.push(a+.004,k+.003,a+.246,k+.003,a+.246,k+.497,a+.004,k+.497);
  }
  // A slot scanner with recessed dark glazing, card reader and receipt slot.
  function scanner(){
    box(0,.008,0,.34,.016,.29,charcoal);
    box(0,.02,0,.325,.01,.277,steel);
    box(0,.026,0,.287,.006,.202,0x26444a);
    box(0,.03,.118,.114,.004,.01,0x638480);
    box(0,.125,-.13,.067,.24,.037,black);
    box(0,.222,-.064,.115,.035,.159,charcoal,-.18);
    box(0,.201,-.02,.078,.011,.048,0x413231);
    box(.215,.052,.03,.093,.104,.126,black);
    box(.215,.105,.03,.081,.014,.117,0x536466);
    box(.215,.117,.03,.068,.016,.077,0x29505b);
    box(.215,.072,.094,.06,.014,.008,steel);
  }
  function rack(u,h,v,col){
    box(u,h+.095,v,.235,.19,.012,col);
    box(u,h+.189,v,.238,.011,.015,brass);
    for(let k=0;k<4;k++)box(u+.052*(k-1.5),h+.102,v+.008,.041,.138,.006,k===1?0xd2b378:0xf5ead5);
    box(u,h+.016,v,.25,.032,.105,col);
  }
  if(id==='koerner-library'){
    hearth(part('fire'));
    at(6.42,.50,-5.485);
    // Continuous dark steel firebox, folded bronze reveal and ember bed.
    for(const side of [-1,1]){
      box(side*1.989,.498,.045,.068,1.054,.11,charcoal);
      box(side*2.033,.498,.047,.022,1.089,.14,bronze);
      box(side*2.053,.498,.042,.018,1.089,.153,brass);
    }
    box(0,1.042,.054,4.131,.051,.17,charcoal);
    box(0,1.069,.055,4.14,.015,.178,brass);
    box(0,.009,.078,3.928,.028,.15,0x2b1913);
    box(0,-.038,.253,4.73,.07,.058,0x37383b);
    for(let j=0;j<3;j++)box(0,1.08+j*.027,.007,4.09,.014,.054,black);
    for(let j=0;j<45;j++){
      const u=(j-22)*.086;
      box(u,.045+.017*Math.sin(j*52),.103,.073,.039,.044,[0xab3b0d,0x42211c,0x5d2616,0xe57616][j%4]);
    }
    // The existing shelf already has individual volumes. Add face-out
    // covers in low book cradles on the tinted oak top board.
    for(const [sx,sz,count] of [[7,5.24,5],[14.14,5.24,5],[15.25,-4.7,7]]){
      for(let j=0;j<count;j++){
        at(sx+(j-(count-1)/2)*1.06,1.452,sz,j%2?.15:-.12);
        const cover=[0x264d58,0xb06939,0x6f272e,0x547476,0xbc9949][j%5];
        box(0,.018,.01,.258,.036,.226,0x3c3935);
        box(0,.098,-.043,.015,.142,.018,bronze);
        box(0,.178,.003,.221,.291,.041,cover);
        box(0,.177,.003,.224,.282,.031,paperTint);
        jacket(0,.178,.025,.209,.279,j);
      }
    }
  }
  if(id==='asian-library'){
    const angle=Math.PI/4;
    // Diagonal timber front desk and its return. Keep the hanging library
    // sign uncovered, with a shadow recess behind each slat.
    at(-3.51,0,12.29,-angle);
    box(0,.508,.412,2.104,.764,.019,0x4c3325);
    for(let j=-14;j<=14;j++)box(j*.072,.51,.438,.045,.762,.039,j%3?0xae7745:0xb88251);
    box(0,.919,.421,2.106,.015,.022,brass);
    at(-4.43,0,11.52,-angle);
    box(0,.506,.008,.831,.765,.019,0x51301d);
    for(let j=-5;j<=5;j++)box(j*.072,.51,.032,.045,.762,.039,j%3?0xae7745:0xb88251);
    at(-2.32,0,9.41,angle);
    for(let i=-1;i<=1;i+=2){
      box(0,.137,i*.447,5.943,.017,.02,bronze);
      box(0,.921,i*.447,5.943,.014,.017,brass);
      for(let j=-5;j<=5;j++)box(j*.543,.323,i*.447,.013,.342,.017,bronze);
    }
    for(const [cx,cz,col,turn] of [[-3.84,10.93,0x314654,angle],[-3.02,12.78,0xa85329,-angle],[-1.55,8.63,0x466855,angle]]){
      at(cx,turn<0?1.053:1.039,cz,turn);
      rack(0,0,-.08,bronze);
      book(0,0,.141,.221,.177,col);book(-.01,.028,.141,.205,.177,0x7b3131);
    }
    at(-3.44,1.039,10.53,angle);scanner();
    // Face-out display supports above the arrivals stack. The back
    // cleat carries the light below the overhead wayfinding panel.
    at(-6.23,1.762,7.32,angle);
    box(0,.014,.222,9.45,.028,.063,0x876440);
    for(let j=0;j<8;j++){
      const u=(j-3.5)*1.18;
      book(u,.002,-.01,.265,.192,0xa86136);
      book(u+.012,.03,.005,.244,.189,0x304f55);
      box(u+.224,.137,-.061,.15,.236,.027,[0x1d413d,0x824637,0xba8332][j%3]);
      jacket(u+.224,.137,-.045,.146,.229,j+3);
      box(u+.224,.016,-.03,.173,.032,.151,black);
    }
  }
  if(id==='allard-law'){
    // Return desk and the end of self checkout. Thin desk trims, places
    // for forms, two supported privacy screens and a reader for each end.
    at(-7.55,1.029,-1.448,.13);scanner();
    at(-5.63,.939,2.41,Math.PI);scanner();
    for(const [cx,cz,h,angle] of [[-5.82,-1.3,1.029,0],[-7.13,2.45,.939,Math.PI]]){
      at(cx,h,cz,angle);
      rack(0,0,-.12,charcoal);
      for(let i=0;i<3;i++)book(.004*i,.028*i,.111,.205,.195,i%2?0x87402a:0x283d55);
    }
    for(const [cx,w,h,d,cz,a] of [[-6.29,3.65,.98,.454,-1.42,0],[-6.31,2.66,.89,.434,2.41,Math.PI]]){
      at(cx,0,cz,a);
      for(let i=-1;i<=1;i+=2){
        box(0,.136,i*d,w,.022,.016,steel);
        box(0,h-.075,i*d,w,.013,.025,brass);
        const start=w*.5-.07;
        for(let j=0;j<2;j++)box(i*(start-j*.055),h*.515,d,.026,h-.27,.021,0x734024);
      }
    }
    // Stainless balustrade. The original rail is a single
    // diagonal with unsupported posts. The intermediate bars follow the
    // measured stair run and terminate below the soffit.
    const rise=3.088/4.13;
    for(const side of [-1,1]){
      at(-2.83+side*1.1155,0,5.62);
      for(let j=-1;j<2;j++)box(0,1.915+j*.149,-.087,.022,.027,3.966,steel,rise);
      for(let i=0;i<=12;i+=3){
        const z=(i-7.5)*4.13/16;
        box(0,.193*i+.18,z,.099,.076,.113,steel);
        box(0,.193*i+1.015,z,.068,.048,.074,steel);
      }
    }
    at(-2.83,0,5.62);
    for(let i=0;i<16;i++){
      const z=(i-7.5)*4.13/16;
      box(0,i*.193+.146,z-.084,2.23,.004,.016,steel);
      box(0,i*.193+.104,z-.131,2.222,.052,.009,0x525b61);
    }
    // The circulation counter's suspended walnut baffles double as
    // the support for two narrow task lights.
    at(-2.33,0,-.77);
    for(let i=-1;i<=1;i+=2){
      box(-.083,2.4,i*1.07,.12,.097,1.72,black);
      box(-.083,2.343,i*1.07,.097,.021,1.68,0xffe1b3);
      for(let j=-1;j<=1;j+=2)box(-.083,2.46,i*1.07+j*.763,.021,.089,.021,steel);
    }
  }
  if(id==='ikb-chapman'){
    // The original decagonal diffuser sits inside an octagonal shade.
    // Follow the eight corners of the shade with brass ribs and a finial.
    for(const z of [-15,-9,-3,3,9,15])for(const x of [-3.45,3.45]){
      at(x,0,z);
      band(.068,6.683,6.781,bronze);
      box(0,6.701,0,.089,.088,.089,bronze);
      for(let j=0;j<8;j++){
        at(x,0,z,tau*j/8);
        box(.182,7.019,.457,.026,.426,.026,bronze);
        box(0,6.807,.459,.397,.031,.018,brass);
        box(0,7.197,.459,.397,.018,.018,brass);
        face([-.011,6.751,.044],[.011,6.751,.044],[.011,6.751,.465],[-.011,6.751,.465],bronze);
      }
    }
    // Use an eight-screen atlas with varied desktop layouts, anti-glare
    // glass and a taskbar, in place of the bright unmodulated screens.
    if(typeof document!=='undefined'){
      const count=4;
      let serial=0;
      for(let row=0;row<7;row++)for(let j=0;j<4;j++)for(const side of [-1,1]){
        at(-6.64+j*1.38,1.15,-16+4.65*row+side*.2,side<0?Math.PI:0);
        const w=.272,h=.158;
        face([-w,-h,0],[w,-h,0],[w,h,0],[-w,h,0],0xffffff,prints);
        const i=(serial*3+row)%8,u=(i%count)/count,v=Math.floor(i/count)/2;
        prints.uv.push(u+.002,v+.004,u+.248,v+.004,u+.248,v+.496,u+.002,v+.496);
        serial++;
        box(0,-.171,.002,.562,.016,.012,0xa4a5a0);
        box(0,-.168,.009,.032,.006,.004,black);
      }
    }
  }
  if(id==='sauder-atrium'){
    // Express the existing upper glass gallery in alternating lengths of
    // pressure plate. The two bridges and the roof trusses now read from
    // ground level. A continuous dark reveal meets each underside.
    const alu=0x485861;
    for(const side of [-1,1]){
      at(side*3.844,0,0);
      box(0,4.526,0,.143,.103,30.25,alu);
      box(0,4.439,0,.123,.031,30.25,steel);
      box(0,5.706,0,.112,.029,30.25,steel);
      for(let j=-7;j<=7;j++){
        box(-.01*side,5.092,j*1.89,.062,1.161,.043,alu);
        box(-.062*side,5.546,j*1.89,.054,.066,.147,steel);
      }
      // High facade ribs, on the atrium side of the curtain wall.
      at(6.012*side,0,0);
      for(let j=-15;j<=15;j++){
        box(0,7.478,j*.945,.082,5.512,[.039,.088,.056][Math.abs(j)%3],alu);
      }
      for(let j=0;j<3;j++)box(0,5.434+j*1.517,0,.12,.081,30.25,steel);
      // Deep lintels and an alternating pattern of fritted glazing on
      // the second level. Tuck the hanging fixtures into the soffit.
      at(4.929*side,0,0);
      box(0,6.871,0,2.084,.192,30.21,0xb6aa95);
      box(0,6.731,0,2.085,.088,30.21,0x8a7c65);
      for(let j=-7;j<=7;j++)box(-.75*side,6.66,1.89*j,.167,.072,1.55,0xf9e6bb);
      at(6.024*side,0,0);
      for(let j=-15;j<=15;j++){
        box(-.017*side,8.374,j*.945,.128,3.86,.097,alu);
        if(j!==15)box(.046*side,8.436,(j+.5)*.945,.052,3.796,.85,
          [0x56747d,0x7394a3,0x56747d,0x435d68,0xa8b7af][(j+15)%5]);
      }
    }
    for(let j=0;j<4;j++){
      const z=-11.36+j*7.562;
      at(-4.127,0,z);
      box(0,.343,0,.696,.644,.699,0x687274);
      box(0,.061,0,.861,.117,.886,alu);
      box(0,.079,0,.91,.029,.94,steel);
      box(0,.679,0,.723,.043,.738,steel);
      for(const i of [-1,1]){
        for(let h=0;h<2;h++)box(.361,.212+.308*h,i*.21,.032,.056,.056,steel);
        box(.375,.372,i*.225,.018,.496,.031,alu);
      }
    }
    // Capped connection plates at the intersections of the bridge fascia.
    for(const side of [-1,1])for(const s of [-1,1]){
      at(0,4.322,side*10.817+s*.968);
      box(0,0,0,7.897,.252,.059,alu);
      box(0,.137,0,7.897,.029,.097,steel);
      for(let k=-3;k<=3;k++)box(k*1.12,.009,0,.056,.293,.089,steel);
    }
  }
  if(body.indices.length)model.add(mesh(body,new T.MeshStandardMaterial({
    vertexColors:true,roughness:.48,metalness:.28}),'Architectural fittings'));
  if(prints.indices.length){
    if(id==='ikb-chapman')model.add(mesh(prints,new T.MeshBasicMaterial({map:desktops()}),'Reading room monitors'));
    else if(typeof document!=='undefined')model.add(mesh(prints,new T.MeshStandardMaterial({
      map:covers(),roughness:.62}),'New arrivals'));
  }
}

function desktops(){
  const c=document.createElement('canvas');c.width=512;c.height=144;
  const ctx=c.getContext('2d');
  const rect=(x,y,w,h,t)=>{ctx.fillStyle=t;ctx.fillRect(x,y,w,h)};
  for(let i=0;i<8;i++){
    ctx.setTransform(1,0,0,1,(i%4)*128,Math.floor(i/4)*72);
    const fg=['#426272','#235574','#063853','#6d7876'][i%4];
    const paper=i===2||i===6||i===7;
    rect(0,0,128,72,fg);
    for(let n=0;n<3;n++){
      ctx.fillStyle=['#82a5b9','#477b91','#204460'][n];ctx.beginPath();ctx.moveTo(0,65);
      for(let x=0;x<=128;x+=2)ctx.lineTo(x,33+n*8+12*Math.sin(x/22+i+n)+4*Math.sin(x*.15+n));
      ctx.lineTo(128,65);ctx.fill();
    }
    if(i!==3&&i!==5){
      const bg=paper?'#e7e4d7':'#233243',line=paper?'#6d787d':'#bacacf';
      rect(14,6,100,55,bg);rect(14,6,100,6,'#5b6b7b');rect(14,12,22,49,'#354955');
      rect(42,17,36,3,paper?'#22323b':'#80c4c9');
      for(let row=0;row<8;row++){
        rect(18,17+row*5,11,1,'#8799a4');
        rect(42,24+row*4,29+Math.sin(i+row)*8,1,line);
      }
      for(let col=0;col<6;col++){
        const h=13+Math.sin(col+i)*8;
        rect(83+col*4,48-h,3,h,col===3?'#dfb158':'#598b98');
      }
    }
    rect(0,65,128,7,'#15212d');
    for(let j=0;j<8;j++)rect(6+j*6,66,4,3,j%3===2?'#d7ad58':'#7eaab8');
  }
  const texture=new T.CanvasTexture(c);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}

// Original small illustrated book jackets, eight variations sharing one map.
function covers(){
  const c=document.createElement('canvas');c.width=512;c.height=384;
  const ctx=c.getContext('2d');
  const ink='#20313d',paper='#efe2c2',gold='#dfa654';
  for(let i=0;i<8;i++){
    ctx.setTransform(1,0,0,1,128*(i%4),192*Math.floor(i/4));
    const base=['#184349','#aa5238','#63585e','#214462','#772531','#b67e3d','#6b8176','#303744'][i];
    ctx.fillStyle=base;ctx.fillRect(0,0,128,192);
    ctx.strokeStyle=gold;ctx.lineWidth=1.5;ctx.strokeRect(8,9,112,174);
    ctx.fillStyle=paper;ctx.beginPath();ctx.arc(64,90,45,0,tau);ctx.fill();
    ctx.save();ctx.clip();
    ctx.fillStyle=i%2?'#b65132':gold;
    ctx.beginPath();ctx.arc(69+Math.cos(i)*18,62+2*i,16,0,tau);ctx.fill();
    for(let j=0;j<4;j++){
      ctx.fillStyle=['#b5b9aa','#769697','#496778',ink][j];
      ctx.beginPath();ctx.moveTo(0,161);
      for(let u=0;u<=130;u+=3)ctx.lineTo(u,91+j*10+12*Math.sin(i+u/22+j)+4*Math.cos(u/6.3+i*j)+1.3*Math.sin(u));
      ctx.lineTo(130,161);ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle=paper;ctx.fillRect(43,22,42,2);
    ctx.font='bold 13px Georgia';ctx.textAlign='center';
    ctx.fillText(['SEA','GROVE','RIDGE','NORTH','SAGE','WEST','DAWN','MIST'][i],64,158);
    ctx.fillStyle=gold;ctx.fillRect(53,168,22,1.4);
  }
  const texture=new T.CanvasTexture(c);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}
