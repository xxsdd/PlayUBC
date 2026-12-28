import * as T from 'three';
import {ground,canWalk} from './simulation.js';
import lampSites from './campus-lamp-sites.json';
import {architecturalFixtures} from './library-scene.js';
import {localStreetLighting} from './local-street-light.js';

// A shallow glow at the emitter, separate from actual illumination of paving
// and riders. One depth-tested draw call for the entire road network.
function lampHalos(scene,fixtures){
  const pos=[],corners=[],indices=[];
  for(const {road,x,y,z} of fixtures){
    if(!road)continue;
    const k=pos.length/3;
    for(let i=0;i<4;i++)pos.push(x,y,z);
    corners.push(-1,-1,1,-1,1,1,-1,1);
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('corner',new T.Float32BufferAttribute(corners,2));geo.setIndex(indices);
  const mat=new T.ShaderMaterial({
    uniforms:{glow:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec2 corner;
      varying vec2 uvGlow;
      varying float attenuation;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        float d=length(p.xyz);
        attenuation=smoothstep(.7,3.,d)*(1.-smoothstep(85.,180.,d));
        uvGlow=corner;
        p.xy+=corner*vec2(1.45,1.18)*min(1.6,1.+d*.006);
        p.z+=.18;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 uvGlow;
      varying float attenuation;
      uniform float glow;
      void main(){
        float r2=dot(uvGlow,uvGlow);
        // The overhanging hood screens the top of the halo. Leave a broad
        // and faint warm skirt immediately below the lens, depth tested.
        float below=1.-smoothstep(-.37,.08,uvGlow.y);
        float bloom=.61*exp(-r2*57.)+.19*exp(-r2*14.)+(.046+.08*below)*exp(-r2*4.7);
        gl_FragColor=vec4(1.,.654,.346,bloom*attenuation*glow);
      }`
  });
  const mesh=new T.Mesh(geo,mat);mesh.userData.noAutoCast=true;mesh.renderOrder=3;scene.add(mesh);
  return (on,night)=>{mesh.visible=on;mat.uniforms.glow.value=night;};
}

export function campusLamps(scene,poolMaterial){
  // Inferred verge placements, tested against all crossing routes, tree trunks
  // and water offline in bake-campus-lamps.py. Recheck terrain on load.
  // Move three poles clear of the new Kenny stairs and hospital link.
  const changes=new Map([['-130.67,236.25',[-127.196,241.107,2.0602,3.9]],
    ['-492.83,434.05',[-494.79,423.468,2.061,3.9]],
    ['-457.38,430.59',[-467.037,430.932,2.062,3.9]],
    ['201.33,354.12',[210.34,364.94,-1.072,6.6]]]);
  const lamps=lampSites.map(p=>changes.get(p[0]+','+p[1])??p).filter(([x,z])=>canWalk([x,z]));
  const dummy=new T.Object3D(),metal=new T.MeshStandardMaterial({color:'#565e5b',roughness:.70});
  const housing=new T.MeshStandardMaterial({color:'#414a48',roughness:.64});
  const emitter=new T.MeshStandardMaterial({color:'#d5cec0',emissive:0xffdfaa,emissiveIntensity:0});
  // The ideal point approximation can be just centimetres from the
  // hardware. Roll off the singular hot spot on painted parts only. The
  // luminous lens, nearby trees and every daylight pass remain unaffected.
  const lampPower={value:0};
  for(const coating of [metal,housing])coating.onBeforeCompile=shader=>{
    shader.uniforms.lampPower28=lampPower;
    shader.fragmentShader='uniform float lampPower28;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float paintPeak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      float paintKnee=max(0.,paintPeak-.14);
      outgoingLight*=mix(1.,(.14+paintKnee/(1.+2.8*paintKnee))/max(.14,paintPeak),lampPower28);
      #include <opaque_fragment>`);
  };
  function inst(geometry,material){const mesh=new T.InstancedMesh(geometry,material,lamps.length);scene.add(mesh);return mesh;}
  const posts=inst(new T.CylinderGeometry(.075,.125,1,8),metal),arms=inst(new T.BoxGeometry(),metal);
  const heads=inst(new T.BoxGeometry(),housing),glass=inst(new T.BoxGeometry(),emitter);
  const bases=inst(new T.CylinderGeometry(.153,.175,.22,12),housing);
  const collars=inst(new T.CylinderGeometry(.113,.128,.24,14),metal);
  const trims=inst(new T.CylinderGeometry(.101,.111,.075,14),housing);
  const hardware=[bases,posts,arms,heads,collars,trims];
  for(const m of hardware)m.receiveShadow=true;
  const groundShade=inst(new T.PlaneGeometry(1.35,1.35).rotateX(-Math.PI/2),
    new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
      vertexShader:`varying vec2 st;void main(){st=uv-.5;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 st;void main(){
        float r=length(st);
        float ao=.29*(1.-smoothstep(.08,.49,r))+.46*(1.-smoothstep(.10,.21,r));
        gl_FragColor=vec4(.018,.022,.025,ao);}`}));
  groundShade.renderOrder=2;
  const verts=[],uv=[],indices=[],fixtures=architecturalFixtures();
  // Warm soffits affect moving riders and adjacent pavement. Reuse the four
  // nearest lighting slots. No new light or shadow map per door.
  for(const [u,v,h,energy] of [[-480,2,3.4,21],[-480,16,3.4,26],[-480,30,3.4,23],
     [-419,273,4.3,37],[-404,292,4,22],[-404,306,4,22],[-422,440,4.6,35],
     [-411.8,523,3.85,42],[-359,484,4.3,37]]){
    const x=.882948*u+.469472*v,z=-.469472*u+.882948*v;
    fixtures.push({x,z,y:ground(x,z)+h,height:h,energy,road:false});
  }
  function part(mesh,i,x,y,z,a,sx,sy,sz){dummy.position.set(x,y,z);dummy.rotation.set(0,a,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
  for(const [i,l] of lamps.entries()){
    const [x,z,a,height]=l,y=ground(x,z),dx=Math.sin(a),dz=Math.cos(a),reach=height>5?1.7:.63;
    part(posts,i,x,y+height/2,z,0,1,height,1);
    part(bases,i,x,y+.094,z,0,1,1,1);
    part(collars,i,x,y+.27,z,0,1,1,1);
    part(trims,i,x,y+height-.247,z,0,1,1,1);
    dummy.rotation.set(-Math.atan(ground(x,z+.5)-ground(x,z-.5)),0,Math.atan(ground(x+.5,z)-ground(x-.5,z)));
    dummy.position.set(x,y+.021,z);dummy.scale.setScalar(1);dummy.updateMatrix();
    groundShade.setMatrixAt(i,dummy.matrix);
    part(arms,i,x+dx*reach/2,y+height-.07,z+dz*reach/2,a,.09,.11,reach);
    part(heads,i,x+dx*reach,y+height-.07,z+dz*reach,a,.48,.15,.83);
    part(glass,i,x+dx*reach,y+height-.166,z+dz*reach,a,.43,.074,.73);
    const aim=height>5?1.85:.94;
    fixtures.push({x:x+dx*reach,y:y+height-.22,z:z+dz*reach,dx,dz,height,road:true,aim,
      energy:height>5?113:height>4?49:37});
    const cx=x+dx*(reach+aim),cz=z+dz*(reach+aim),span=height>5?25:height>4?19:16;
    // Share one 5x5 terrain lattice across each decal's 32 triangles.
    for(let row=0;row<=4;row++)for(let col=0;col<=4;col++){
      const u=col/4,v=row/4,k=verts.length/3;
      const xx=cx+(dx*(u-.5)-dz*(v-.5)*.82)*span,zz=cz+(dz*(u-.5)+dx*(v-.5)*.82)*span;
      verts.push(xx,ground(xx,zz)+.078,zz);uv.push(u,v);
      if(col<4&&row<4)indices.push(k,k+5,k+1,k+1,k+5,k+6);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  // The far-field material gives way to actual incident light near the camera.
  const distant=poolMaterial.clone();
  distant.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 lampGround;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n lampGround=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader='varying vec3 lampGround;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.a*=smoothstep(8.,26.,length(lampGround.xz-cameraPosition.xz));');
  };
  const pools=new T.Mesh(g,distant);pools.userData.lightPool=true;pools.renderOrder=1;scene.add(pools);
  // Batch the hardware but only submit nearby poles. A padded range prevents
  // rebuilding or uploading the matrices on every frame of a bicycle ride.
  const batches=[...hardware,glass,groundShade].map(mesh=>{
    mesh.frustumCulled=false;
    return {mesh,original:mesh.instanceMatrix.array.slice()};
  });
  let lastX=Infinity,lastZ=Infinity;
  function nearby(eye){
    if((eye.x-lastX)**2+(eye.z-lastZ)**2<16**2)return;
    lastX=eye.x;lastZ=eye.z;
    let count=0,n=0;
    for(let i=0;i<lamps.length;i++){
      const [x,z]=lamps[i],d=(x-lastX)**2+(z-lastZ)**2;
      if(d>290**2)continue;
      for(const {mesh,original} of batches){
        const target=mesh.instanceMatrix.array;
        for(let j=0;j<16;j++)target[count*16+j]=original[i*16+j];
      }
      count++;
      if(d<=210**2)for(let j=0;j<96;j++)g.index.array[n++]=indices[i*96+j];
    }
    for(const {mesh} of batches){
      mesh.count=count;
      mesh.instanceMatrix.clearUpdateRanges();
      if(count)mesh.instanceMatrix.addUpdateRange(0,count*16);
      mesh.instanceMatrix.needsUpdate=true;
    }
    g.setDrawRange(0,n);g.index.clearUpdateRanges();
    if(n)g.index.addUpdateRange(0,n);
    g.index.needsUpdate=true;
  }
  const updateLocal=localStreetLighting(scene,fixtures),halos=lampHalos(scene,fixtures);
  return (map,night,eye,time)=>{
    if(!map)nearby(eye);
    for(const {mesh} of batches)mesh.visible=!map;
    for(const m of hardware)m.castShadow=!map&&night<.012;
    lampPower.value=map?0:night;
    updateLocal(map,night,eye,time);
    distant.opacity=night*.32;pools.visible=!map&&night>.045;
    halos(pools.visible,night);emitter.emissiveIntensity=night*2.42;
  };
}
