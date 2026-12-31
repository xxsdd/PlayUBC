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
    case 'lsc-concourse':
      if(!anchor(part('stone'),-2.77,1.11,6.84)||!anchor(part('oak'),-7.93,0,5.88))return;
      break;
    case 'koerner-library':if(!anchor(part('fire'),4.455,.52,-5.489))return;break;
    case 'sauder-atrium':if(!uncoverAtrium(part))return;break;
    default:return;
  }
  const body=batch(),prints=batch(),shade=batch(),tint=new T.Color();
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
  // Printed inlays and the two illuminated menu boards share one small
  // sheet per room. Leave a gutter to keep the mip levels from bleeding.
  function panel(u,h,v,w,H,left,top,width,height){
    if(typeof document==='undefined')return;
    const l=u-w/2,r=u+w/2,b=h-H/2,t=h+H/2;
    face([l,b,v],[r,b,v],[r,t,v],[l,t,v],0xffffff,prints);
    const U=left/1024,V=1-top/512,R=U+width/1024,B=V-height/512;
    prints.uv.push(U,B,R,B,R,V,U,V);
  }
  // One feathered contact patch per footprint, including the open reveal
  // below the main desks. Each rectangle sits on the actual support.
  function pad(u,h,v,w,d,spread){
    const base=shade.positions.length/3;
    for(const r of [0,spread])for(const [i,j] of [[-1,1],[1,1],[1,-1],[-1,-1]]){
      const a=u+i*(w/2+r),b=v+j*(d/2+r);
      shade.positions.push(x+c*a+s*b,y+h+.002,z+c*b-s*a);
      shade.colors.push(.018,.011,.007,r?0:.53);
    }
    for(let i=0;i<4;i++){
      const a=base+i,b=base+(i+1)%4;
      shade.indices.push(a,a+4,b+4,a,b+4,b);
    }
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
    if(anchor(part('plain'),-2.8495,.924,-2.425)&&anchor(part('plain'),.392,.002,-.525)){
      // The wall behind the desk steps by 102 mm. A continuous timber
      // backing spans the recess between the two existing door frames.
      at(.39,1.04,-.65,-Math.PI/2);
      box(0,.56,-.058,2.62,1.12,.128,0x35241c);
      for(const side of [-1,1])box(side*1.291,.56,.125,.043,1.125,.26,0x795133);
      for(let r=0;r<4;r++){
        const h=.014+r*.36;
        box(0,h,.125,2.55,.028,.25,0x875635);
        box(0,h+.006,.254,2.55,.006,.009,brass);
        if(r===3)break;
        // Leather bindings, grouped by series with staggered top edges.
        for(let k=0;k<3;k++){
          const u=(k-1)*.835,series=(k+2*r)%4;
          if(r===1&&k===1){
            for(let j=-1;j<=1;j++){
              const stack=j*.267;
              for(let n=0;n<3+j;n++)book(stack+.009*Math.sin(n+j),h+.014+n*.028,.134,.234,.185,
                n%2?0x254446:0x753a2a);
            }
            continue;
          }
          const leather=[0x784137,0x354e4e,0x623536,0x293749][series];
          for(let i=0;i<10;i++){
            const a=u+(i-4.5)*.081,H=.298-.011*series+.005*Math.sin(i*9),v=.223+.006*Math.cos(i*5);
            box(a,h+.014+H*.5,v-.101,.078,H,.202,leather);
            panel(a,h+.014+H*.5,v+.001,.078,H,16+124*series,218,88,284);
          }
        }
      }
      // Edge the existing counter and expose the core between the
      // small fluted corner panels. Preserve the lower accessible top.
      at(-2.79,0,-.733,-Math.PI/2);
      pad(0,0,-.37,3.31,.874,.136);
      box(0,.515,.031,3.28,.634,.04,0x53311f);
      for(const side of [-1,1]){
        for(let i=0;i<10;i++)box(side*(.992+i*.065),.515,.07,.046,.635,.044,i%3?0xa3643e:0xb47748);
        box(side*.938,.515,.067,.014,.632,.031,bronze);
      }
      box(0,.512,.072,1.81,.445,.058,brass);
      box(0,.512,.099,1.786,.422,.023,0x183637);
      panel(0,.512,.112,1.77,.41,8,8,1008,196);
      box(0,.808,.066,3.316,.012,.031,brass);
      for(const [cx,cz] of [[-2.435,-3.13],[-2.375,1.58]]){
        at(cx,1.097,cz,-Math.PI/2);
        pad(0,0,-.025,.325,.167,.033);
        box(0,.011,-.025,.36,.022,.175,charcoal);
        box(0,.129,-.05,.335,.216,.028,bronze);
        panel(0,.129,-.034,.326,.205,538,218,458,284);
      }
    }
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
  if(id==='lsc-concourse'){
    // A self-supporting sign rail behind the pastry stand and urns.
    // Its uprights fit in the 18 cm strip along the back of the worktop.
    at(-5.38,1.11,6.34);
    pad(0,-1.11,0,5.123,.96,.14);
    pad(.17,0,0,1.72,.59,.044);
    pad(-1.54,0,0,1.164,.58,.048);
    for(const side of [-1,1]){
      const u=side*2.36;
      pad(u,0,-.403,.156,.127,.021);
      box(u,.019,-.403,.158,.038,.133,black);
      box(u,.798,-.403,.068,1.58,.068,0x264242);
      for(const h of [.078,.873,1.506])box(u,h,-.403,.078,.021,.078,brass);
      const center=side*1.128;
      box(center,1.15,-.396,2.24,.841,.09,0x805434);
      box(center,1.155,-.349,2.162,.762,.016,brass);
      panel(center,1.155,-.339,2.145,.744,8,side<0?8:191,1008,172);
      box(center,.737,-.298,2.24,.035,.149,charcoal);
      box(center,.716,-.283,2.15,.009,.088,0xffdfa6);
    }
    box(0,1.61,-.329,4.926,.096,.334,0x4b3528);
    box(0,1.61,-.157,4.93,.014,.017,brass);
    // Detailed timber end grain, skirting and counter nosing.
    box(2.557,-.57,0,.017,1.011,.921,0x503629);
    for(let j=-6;j<=6;j++)box(2.581,-.555,.069*j,.041,.932,.043,j%3?0xb88452:0xc79a69);
    box(2.577,-1.071,0,.041,.078,.919,black);
    box(2.611,-.055,0,.009,.013,.993,bronze);
    box(0,-.055,.501,5.226,.013,.009,bronze);
    // Screen, customer-facing contactless reader and printed receipt.
    at(-3.165,1.11,6.414,.685);
    pad(0,0,-.07,.281,.191,.044);
    box(0,.015,-.07,.286,.03,.192,black);
    box(0,.146,-.083,.075,.251,.076,steel);
    box(0,.289,-.06,.403,.274,.054,black);
    panel(0,.289,-.031,.373,.246,12,373,201,130);
    box(0,.043,.153,.114,.086,.164,charcoal);
    box(0,.087,.153,.115,.022,.174,steel,-.25);
    box(0,.098,.123,.089,.009,.084,0x196164,-.25);
    for(let j=-1;j<=1;j++)box(j*.032,.094,.206,.024,.011,.019,[0x943726,0xdbab4d,0x419466][j+1],-.25);
    box(-.26,.07,-.042,.145,.14,.172,black);
    box(-.26,.143,-.042,.115,.008,.029,steel);
    box(-.26,.181,-.042,.089,.069,.002,paperTint);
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
  if(shade.indices.length)model.add(mesh(shade,new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false}),'Counter contacts'));
  if(prints.indices.length){
    if(id==='ikb-chapman')model.add(mesh(prints,new T.MeshBasicMaterial({map:desktops()}),'Reading room monitors'));
    else if(id==='allard-law'||id==='lsc-concourse')model.add(mesh(prints,new T.MeshStandardMaterial({
      map:counterPrints(id),roughness:.57,emissive:0x0a0704}),'Counter inlays'));
    else if(typeof document!=='undefined')model.add(mesh(prints,new T.MeshStandardMaterial({
      map:covers(),roughness:.62}),'New arrivals'));
  }
}

// Keep the type on the physical inserts sharp at oblique viewing angles.
// The map is generated once at entry, with no external fonts or images.
function counterPrints(id){
  const c=document.createElement('canvas');c.width=1024;c.height=512;
  const g=c.getContext('2d');
  function fill(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
  function type(str,x,y,font,col,align='center'){
    g.fillStyle=col;g.textAlign=align;g.font=font;g.fillText(str,x,y);
  }
  const chalk='#ffefcf',gold='#d9b671',ink='#153538';
  fill(0,0,1024,512,ink);
  if(id==='allard-law'){
    type('Law Library',512,130,'bold 103px Georgia',chalk);
    for(const x of [67,849])fill(x,102,108,3,gold);
    type('A L L A R D    H A L L',513,173,'bold 21px Arial',gold);
    for(let i=0;i<4;i++){
      const x=60+i*124;
      fill(x-48,213,96,299,['#783b2d','#234342','#5f2d27','#273748'][i]);
      for(const h of [235,240,317,322,402,474])fill(x-41,h,82,3,gold);
      type(['B.C.','LAW','R.S.','S.C.'][i],x,291,'bold 28px Georgia',chalk);
      type('§',x,386,'36px Georgia',gold);
    }
    fill(528,214,492,298,'#1d3941');
    fill(608,390,322,3,gold);
    type('Returns',767,367,'bold 80px Georgia',chalk);
    type('B O O K S    &    J O U R N A L S',767,440,'bold 19px Arial',gold);
  }else{
    const menus=[['Coffee','Espresso','Americano','Cappuccino','Flat White'],
      ['Bakery','Croissant','Banana Bread','Oat Bar','Blueberry Muffin']];
    for(const [i,[title,...items]] of menus.entries()){
      g.setTransform(2,0,0,1,8,8+i*183);
      fill(-2,-3,508,178,i?'#2b3939':'#123f42');
      fill(167,22,1,128,gold);
      type(title,84,95,'italic bold 38px Georgia',chalk);
      type('L  S  C',84,54,'bold 12px Arial',gold);
      fill(47,118,73,2,gold);
      for(let j=0;j<4;j++){
        const h=43+j*33;
        type(items[j],191,h,'bold 20px Arial',chalk,'left');
        fill(191,h+8,275,1,'#65807b');
        type('0'+(j+1),463,h,'15px Georgia',gold,'right');
      }
    }
    g.resetTransform();
    fill(8,369,210,140,'#22454c');
    for(let i=0;i<4;i++)for(let j=0;j<3;j++)
      fill(21+j*39,382+i*29,34,24,i===0?'#c39b63':'#578184');
    for(let i=0;i<6;i++)fill(147,385+i*13,54-i%3*8,4,chalk);
    fill(147,467,54,24,'#70dbb4');
  }
  const tex=new T.CanvasTexture(c);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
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
