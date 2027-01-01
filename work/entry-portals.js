import * as T from 'three';
import {frameLights} from './entry-glazing.js';
import {recApproach} from './rec-approach.js';

// Inside depth from the crossing plane to the existing facade, frame finish,
// secondary finish, and existing lintel signs that the new reveal conceals.
// The field house, forest centre and Life Building have a covered setback.
const elevations={
  'allard-law':[.72,0x203942,0xacbfbd,'ALLARD HALL'],
  'asian-library':[.81,0x3c352d,0xbd9162,'1871 West Mall'],
  'beaty-museum':[.61,0x3c5057,0xb7bdbb],
  'chan-shun':[.93,0x59473c,0xc4a577],
  'esb-atrium':[.69,0x39423e,0xbd8958],
  'fsc-atrium':[3.92,0x554132,0xd09b68],
  'ikb-chapman':[.81,0x57331f,0xc39c66],
  'koerner-library':[.65,0x3c444a,0xa9b5bd],
  'life-commons':[3.78,0x293331,0xb4ab91],
  'lsc-concourse':[.98,0x384646,0xbec8c4],
  'moa-hall':[.83,0x453b34,0x9d8d77],
  'old-aud':[.83,0x4b2724,0xb08a58],
  'pharm-atrium':[.65,0x343941,0xbcc3bb,'Pharmaceutical Sciences'],
  'rec-north':[.99,0x252d35,0xdeae44,'REC NORTH'],
  'sauder-atrium':[.92,0x203847,0xafc1c2],
  'ubc-aquatic':[2.82,0x355665,0xb1ced3]
};

// The room and the campus already have their own prefiltered light probes.
// Put their specular response on the physical panes, including the open
// leaves. There is no refraction buffer or extra reflection camera here.
function entryGlass(){
  const m=new T.MeshStandardMaterial({
    vertexColors:true,roughness:.135,metalness:0,transparent:true,depthWrite:false,
    opacity:.058,
    // Keep the room's HDR grading marker underneath the glass. Normal alpha
    // blending would lose that marker at grazing angles or between two panes.
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor
  });
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=1.-saturate(dot(normal,geometryViewDir));
      float film=min(.56,opacity+(1.-opacity)*edge*edge*edge*edge*edge);
      // The physical BRDF already contains Fresnel. Recover reflected
      // radiance before the framebuffer blends it with the transmitted view.
      vec3 shine=min(totalSpecular/film,vec3(1.7));
      #ifdef USE_ENVMAP
        outgoingLight=shine+.095*totalDiffuse;
      #else
        // The lightweight renderer omits the sky probe. Its hemisphere
        // and sun lights still follow cloud cover and the day/night cycle.
        outgoingLight=shine+.74*totalDiffuse;
      #endif
      diffuseColor.a=film;
      #include <opaque_fragment>
    `);
  };
  return m;
}

// Build each finish in one indexed batch. Vertex shades distinguish the
// machined edge, recessed underside and brushed faces without a texture.
function batch(cube,street=false){
  const p=[],n=[],c=[],ix=[],tint=new T.Color();
  function part(x,y,z,w,h,d,color,yaw=0){
    const {position:a,normal:b}=cube.attributes;
    const u=Math.sin(yaw),v=Math.cos(yaw);
    tint.set(color);
    // The exterior assembly is only seen from the approach. Thin sheets
    // sit in channels: emit their two broad faces, not the buried edges.
    // Extruded rails meet posts at each end. Trim has a single outer face.
    const thin=Math.min(w,h,d),long=Math.max(w,h,d);
    for(let start=0;start<a.count;start+=4){
      const horizontal=b.getY(start),front=b.getZ(start);
      const axis=horizontal?h:front?d:w;
      if(street){
        if(thin<=.041&&axis!==thin)continue;
        if(!yaw&&front>0&&d<=.26)continue;
        if(long>1&&axis===long&&long>thin*4)continue;
      }
      const off=p.length/3;
      for(let i=start;i<start+4;i++){
        const X=a.getX(i)*w,Z=a.getZ(i)*d,nx=b.getX(i),nz=b.getZ(i);
        p.push(x+X*v+Z*u,y+a.getY(i)*h,z-X*u+Z*v);
        n.push(nx*v+nz*u,b.getY(i),nz*v-nx*u);
        const shade=(a.getY(i)<0?.82:1)*(b.getY(i)<0?.8:1);
        c.push(tint.r*shade,tint.g*shade,tint.b*shade);
      }
      for(let j=0;j<6;j++)ix.push(cube.index.getX(start/4*6+j)-start+off);
    }
  }
  function finish(material){
    const g=new T.BufferGeometry();
    for(const [key,list] of [['position',p],['normal',n],['color',c]])
      g.setAttribute(key,new T.Float32BufferAttribute(list,3));
    g.setIndex(ix);
    return new T.Mesh(g,material);
  }
  return {part,finish};
}

function lintel(title){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=64;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#172a33';ctx.fillRect(0,0,512,64);
  ctx.fillStyle='#fff8de';ctx.font='bold 39px Arial';ctx.textAlign='center';
  ctx.fillText(title,256,46,470);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(2.58,.31),new T.MeshBasicMaterial({map}));
  m.position.set(0,3.272,-.18);m.rotation.y=Math.PI;
  return m;
}

function portico(cube,id,mats){
  const [depth,frame,edge,title]=elevations[id];
  const group=new T.Group(),solid=batch(cube,true),panes=batch(cube,true),lights=batch(cube,true);
  const box=solid.part,glass=panes.part,lamp=lights.part;
  const dark=0x152325,bright=0xcbd5d0,gasket=0x151c1e;
  const period=id==='ikb-chapman'||id==='old-aud'||id==='asian-library';
  const deep=depth>2,level=title?3.45:3.28;
  frameLights(id,false,box,glass,frame,edge,depth);
  // +Z runs into the building. Leave the 2.6 x 3.1 centre clear for
  // the perspective view. The post legs continue below sloping paving.
  for(const s of [-1,1]){
    const x=s*1.408;
    box(x,1.35,-.025,.207,3.5,.224,frame);
    box(x,1.35,-.149,.159,3.5,.028,edge);
    box(x,1.35,-.166,.088,3.5,.012,frame);
    box(x,.004,-.03,.215,.47,.29,dark);
    box(x,.226,-.03,.22,.041,.302,edge);
    // The reveal meets the original outer skin even below a deep canopy.
    const panels=Math.ceil(depth/1.25);
    for(let i=0;i<panels;i++){
      const span=depth/panels,mid=(i+.5)*span;
      if(deep){
        glass(x,1.54,mid,.04,3.11,span,0x799eb0);
        box(x,1.35,(i+1)*span,.13,3.54,.063,frame);
        for(const y of [.28,1.04,2.82])box(x,y,mid,.116,.054,span,edge);
      }else box(x,1.35,mid,.167,3.49,span,frame);
      box(x,.01,mid,.165,.43,span,frame);
    }
    // A pair of full-height glazed leaves held open at 104 degrees.
    // Their leading edges and both pull handles sit outside the walk line.
    const a=s*(period?.145:.285),sin=Math.sin(a),cos=Math.cos(a);
    const leaf=(draw,u,y,t,w,h,d,col)=>draw(s*1.425+u*cos+t*sin,y,-.172+u*sin-t*cos,w,h,d,col,-a);
    const stile=(...args)=>leaf(box,...args);
    leaf(glass,0,1.57,.68,.023,2.67,1.14,0x90b7c2);
    for(const t of [.07,1.29]){
      stile(0,1.57,t,.079,2.89,.098,frame);
      stile(-s*.042,1.57,t,.011,2.88,.031,edge);
    }
    for(const y of [.175,1.055,2.961])stile(0,y,.68,.082,y===.175?.146:.09,1.29,frame);
    stile(-s*.045,.19,.68,.015,.118,1.15,edge);
    for(const y of [1.349,1.386])leaf(glass,0,y,.68,.027,.021,1.13,0xf8f7ed);
    for(const y of [.61,1.56,2.62])stile(0,y,.026,.104,.139,.086,bright);
    for(const y of [.79,1.41])stile(-s*.064,y,1.198,.132,.034,.039,bright);
    stile(-s*.119,1.1,1.198,.034,.802,.036,period?edge:bright);
    if(period)for(const y of [.72,2.37])stile(0,y,.68,.061,.045,1.17,frame);
    box(x,1.163,-.196,.091,.191,.049,gasket);
    lamp(x,1.215,-.222,.059,.016,.006,0xa1f0db);
  }
  box(0,(level+3.10)/2,(depth-.17)/2,3.025,level-3.1,depth+.17,frame);
  box(0,level+.024,(depth-.274)/2,3.169,.05,depth+.274,edge);
  box(0,level+.064,-.179,3.212,.034,.24,dark);
  box(0,3.108,-.265,3.12,.015,.219,edge);
  lamp(0,3.103,-.284,2.51,.006,.091,0xffedcf);
  if(deep)for(let z=.54;z<depth;z+=.72){
    box(0,3.112,z,2.858,.023,.15,edge);
    lamp(0,3.102,z,1.69,.004,.045,0xffedd7);
  }
  group.add(solid.finish(mats.solid),panes.finish(mats.glass),lights.finish(mats.strip));
  if(title&&typeof document!=='undefined')group.add(lintel(title));
  group.name='Entry / '+id;
  return group;
}

// Depths from the two jambs back to the interior wall. Doorways near
// corners need asymmetric returns, including the gym and pool deck.
const reveals={
  'allard-law':[1.61,1.91],'asian-library':[1.44,1.37],
  'beaty-museum':[3.34,1.51],'chan-shun':[3.14,1.62],
  'esb-atrium':[2.76,2.93],'fsc-atrium':[2.67,2.51],
  'ikb-chapman':[3.22,3.22],'koerner-library':[2.82,2.76],
  'life-commons':[2.54,2.93],'lsc-concourse':[1.66,4.04],
  'moa-hall':[2.21,3.33],'old-aud':[5.27,5.27],
  'pharm-atrium':[3.12,3.12],'rec-north':[4.48,3.98],
  'sauder-atrium':[2.43,2.23],'ubc-aquatic':[2.93,4.96]
};
export function flightVestibule({id,spawn}){
  if(!Object.hasOwn(reveals,id))return;
  const cube=new T.BoxGeometry(),group=new T.Group();
  const solid=batch(cube),clear=batch(cube),lighting=batch(cube);
  const box=solid.part,[,frame,trim]=elevations[id],depths=reveals[id];
  const theatre=id==='chan-shun'||id==='old-aud';
  const warm=theatre||['ikb-chapman','fsc-atrium','asian-library','moa-hall'].includes(id);
  const finish=warm?0x926343:0xafb6b6;
  frameLights(id,true,box,clear.part,frame,trim,0);
  for(const s of [-1,1]){
    const depth=depths[s<0?0:1],count=Math.ceil(depth/1.22),span=depth/count;
    const x=s*1.396;
    box(x,1.56,0,.19,3.12,.17,frame);
    box(x,1.6,-.093,.082,2.87,.016,trim);
    box(x,.12,0,.2,.24,.2,0x263131);
    for(let i=0;i<count;i++){
      const z=(i+.5)*span;
      box(x,1.56,z+span*.5,.089,3.12,.066,frame);
      box(x,.166,z,.129,.33,span,frame);
      box(x,2.967,z,.131,.302,span,frame);
      if(theatre)box(x,1.57,z,.081,2.62,span-.023,finish);
      else clear.part(x,1.57,z,.018,2.62,span-.023,0x9bb6b5);
      for(const y of [.36,1.02,2.77])box(x,y,z,.087,.055,span,trim);
    }
  }
  const depth=Math.max(...depths);
  box(0,3.19,(depth-.21)/2,3.04,.186,depth+.21,frame);
  box(0,3.19,-.222,2.98,.035,.033,trim);
  box(0,.012,depth/2,2.63,.024,depth,0x374141);
  if(id==='rec-north'){
    // Continue the recessed walk-off mat past the sill onto the maple floor.
    box(0,.007,-.75,2.54,.014,1.5,0x423f39);
    for(let i=1;i<22;i++)box(0,.015,-i*.067,2.52,.003,.016,0x625f58);
    box(0,.008,-1.5,2.54,.016,.025,0xa69c86);
  }
  box(0,.012,0,2.63,.017,.066,0x989790);
  for(let i=0;i<12;i++)box((i-5.5)*.219,3.092,depth/2,.192,.019,depth,finish);
  lighting.part(0,3.088,-.1,2.32,.013,.053,0xffedce);
  group.add(solid.finish(new T.MeshLambertMaterial({vertexColors:true})),
    lighting.finish(new T.MeshBasicMaterial({vertexColors:true})));
  group.add(clear.finish(entryGlass()));
  cube.dispose();
  group.position.set(spawn[0],0,spawn[1]);group.rotation.y=spawn[2]+Math.PI;
  return group;
}

export function addEntryPortals(scene,doors,footHeight,night){
  const cube=new T.BoxGeometry();
  const mats={
    solid:new T.MeshLambertMaterial({vertexColors:true}),
    glass:entryGlass(),
    strip:new T.MeshBasicMaterial({vertexColors:true})
  };
  const sites=doors.filter(d=>Object.hasOwn(elevations,d.room.id)).map(({room,from,yaw})=>({
    id:room.id,x:from[0]+.52*Math.sin(yaw),z:from[1]+.52*Math.cos(yaw),yaw,model:null
  }));
  return eye=>{
    for(const site of sites){
      const {x,z,yaw}=site,dx=x-eye.x,dz=z-eye.z;
      const near=dx*dx+dz*dz<84*84;
      if(near&&!site.model){
        const door=site.model=portico(cube,site.id,mats);
        door.position.set(x,footHeight(x,z),z);
        if(site.id==='rec-north'){
          const c=Math.cos(yaw),s=Math.sin(yaw);
          door.add(recApproach((u,v)=>footHeight(x+u*c+v*s,z-u*s+v*c)-door.position.y,night));
        }
        door.rotation.y=yaw;door.updateMatrix();door.matrixAutoUpdate=false;
        scene.add(door);
      }
      if(site.model)site.model.visible=near;
    }
  };
}
