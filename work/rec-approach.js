import * as T from 'three';

// Ground-floor approach in the local court entrance frame. The cantilever
// soffit is 5.665 m above this sill; the west wall fans out towards the plaza.
// Varying local floor levels come from the same terrain as the pilot.
export function recApproach(grade,night={value:0}){
  const p=[],codes=[],idx=[];
  const floor=0,wall=1,oak=2,shadow=3,silver=4,light=5,soffit=6;
  const quad=(kind,a,b,c,d)=>{
    const n=p.length/3;
    for(const v of [a,b,c,d]){p.push(...v);codes.push(kind)}
    idx.push(n,n+1,n+2,n,n+2,n+3);
  };
  // x = -2.45 at z = +.78; x = -6.10 at z = -7.55.
  const west=z=>-2.69+.438*z;
  const levels=[0,-.79,-1.32,-2.03,-2.44,-3.62,-5,-6.05,-7.55,-8.05,-8.6];
  const rows=levels.map(z=>{
    const edge=west(Math.max(z,-7.55))-.16;
    return [edge,(edge-2.37)*.5,-2.37,-1.31,0,1.31,2.36,2.55,4.73,7.3].map(x=>{
      const h=grade(x,z),ramp=Math.min(1,-z/2.03);
      const lip=x<2.55?Math.max(0,Math.min(1,(z+8.61)/.96)):1;
      const y=h+.142*lip;
      // Return to the authored floor at the mat; the flanks sit over
      // the raised paving, including the ramp continuing east.
      const base=.014+(Math.abs(x)<=1.31?0:Math.max(0,h-.003));
      return [x,Math.abs(x)<2.4?base*(1-ramp)+y*ramp:y,z];
    });
  });
  for(let j=1;j<rows.length;j++)for(let k=1;k<rows[j].length;k++){
    const a=rows[j-1],b=rows[j];
    quad(floor,a[k-1],a[k],b[k],b[k-1]);
  }
  // Return exposed edges to the existing pavement to avoid a bright slit
  // at low eye heights on the two entrances to the covered passage.
  const below=([x,y,z])=>[x,y-.18,z];
  for(const row of [rows[0],rows[rows.length-1]]){
    for(let k=1;k<row.length;k++){
      const a=row[k-1],b=row[k];
      if(row===rows[0]){
        if(a[0]>=1.31||b[0]<=-1.31)quad(shadow,a,below(a),below(b),b);
      }else quad(shadow,a,b,below(b),below(a));
    }
  }

  // Concrete panels and reveals follow the raked wall. Each lining face
  // points into the passage; its side faces remain visible at grazing angles.
  const at=(z,y,d=0)=>[west(z)+d,y,z];
  function panel(kind,z,Z,y,Y,d=0){
    quad(kind,at(z,y,d),at(z,Y,d),at(Z,Y,d),at(Z,y,d));
  }
  panel(wall,-7.52,.71,.12,5.51);
  panel(shadow,-7.52,.71,-.06,.33,.026);
  panel(silver,-7.52,.71,.33,.357,.033);
  panel(shadow,-7.52,.71,4.76,5.51,.038);
  panel(light,-7.52,.62,4.736,4.773,.052);
  // Vertical oak screen turns the corner near the gym.
  panel(shadow,-2.94,.55,.28,4.695,.036);
  for(let i=0;i<22;i++){
    const z=-2.924+i*.158,Z=z+.109;
    panel(oak,z,Z,.312,4.68,.126);
    quad(oak,at(z,.312,.045),at(z,4.68,.045),at(z,4.68,.126),at(z,.312,.126));
    quad(oak,at(Z,.312,.126),at(Z,4.68,.126),at(Z,4.68,.045),at(Z,.312,.045));
  }

  // Bronze soffit at the courtyard opening. The main linear fixtures
  // flank the door; do not lay a strip light over the glazed transom.
  const ceiling=(kind,l,r,z,Z,y)=>quad(kind,[l,y,z],[r,y,z],[r,y,Z],[l,y,Z]);
  const fascia=(kind,l,r,y,Y,z)=>quad(kind,[l,y,z],[l,Y,z],[r,Y,z],[r,y,z]);
  quad(soffit,[west(-7.53),5.466,-7.53],[7.28,5.466,-7.53],[7.28,5.466,.56],[west(.56),5.466,.56]);
  fascia(shadow,west(-7.53),7.28,5.444,5.633,-7.53);
  fascia(silver,west(-7.53),7.28,5.437,5.465,-7.535);
  fascia(shadow,7.28,west(-7.53),5.413,5.638,-7.515);
  fascia(silver,7.28,west(-7.53),5.409,5.434,-7.511);
  fascia(shadow,2.57,7.28,5.393,5.482,.55);
  fascia(silver,2.57,7.28,5.39,5.411,.546);
  fascia(shadow,7.28,2.57,5.39,5.68,.57);
  for(const x of [-2.04,2.04,5.95]){
    ceiling(shadow,x-.118,x+.118,-7.51,.18,5.448);
    for(const a of [-7.34,-3.66]){
      ceiling(light,x-.046,x+.046,a,a+3.51,5.427);
      fascia(light,x-.046,x+.046,5.427,5.448,a);
    }
  }
  fascia(shadow,-2.5,2.57,5.23,5.48,.082);
  ceiling(light,-2.34,2.42,-.184,-.117,5.284);
  fascia(shadow,-2.49,2.56,5.28,5.47,-.19);
  fascia(silver,-2.49,2.56,5.257,5.286,-.194);
  // Luminous reveal along the canted concrete at the entrance.
  for(const z of [-6.87,-4.96,-3.18]){
    panel(silver,z-.037,z+.037,.56,4.59,.047);
    panel(light,z-.018,z+.018,.63,4.52,.055);
  }

  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geometry.setAttribute('finish',new T.Float32BufferAttribute(codes,1));
  geometry.setIndex(idx);
  // All of the surfaces are batched. The covered approach uses a local
  // light bake in linear colour rather than a bank of live point lights.
  const material=new T.ShaderMaterial({
    uniforms:{night},vertexShader:`
      attribute float finish;
      varying float kind;
      varying vec3 here;
      void main(){
        kind=finish;here=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float night;
      varying vec3 here;
      varying float kind;
      float rand2(vec2 p){
        vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
        v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      float seam(float u,float w){
        float du=max(.0001,fwidth(u));
        return 1.-smoothstep(w,w+du,abs(fract(u+.5)-.5));
      }
      float grainAt(vec2 uv){
        vec2 stepSize=fwidth(uv);
        float detail=1.-smoothstep(.65,2.1,max(stepSize.x,stepSize.y));
        return mix(.5,rand2(floor(uv)),detail);
      }
      void main(){
        vec3 p=here;
        vec3 amber=vec3(1.,.815,.60);
        float day=1.-night;
        float spill=exp(-.083*p.z*p.z-.092*p.x*p.x);
        vec3 col;
        if(kind<.5){
          vec2 q=p.xz;
          float edge=q.x+2.69-.438*q.y;
          float lightstrip=exp(-.84*pow(abs(abs(q.x)-2.04),2.));
          float aisle=exp(-.45*pow(abs(q.x-5.95),2.));
          float sky=smoothstep(1.0,8.6,-q.y);
          vec3 lighting=vec3(.39,.43,.48)*day*(.88+.61*sky);
          lighting+=amber*(.19+.15*lightstrip+.16*aisle+.54*spill+.29*exp(-.9*abs(edge)));
          lighting*=.54+.46*smoothstep(0.,.68,edge);
          lighting*=.67+.33*smoothstep(.04,1.14,-q.y);
          lighting*=1.-.49*exp(-16.*pow(abs(abs(q.x)-1.55-.23*max(0.,-q.y-.6)),2.)-1.31*pow(abs(q.y+.77),2.));
          vec2 slab=(q+vec2(.56,.18))/1.12;
          vec3 stone=vec3(.39,.38,.35)*(.95+.09*rand2(floor(slab)));
          float joint=max(seam(slab.x,.0024),seam(slab.y,.0024));
          float grit=grainAt(q*130.)-.5;
          col=lighting*stone*(1.-.245*joint+.086*grit);
          // At the unobstructed side passage, fade out of the soffit light
          // into the cooler skylight on the original paving beyond the court.
          float passage=smoothstep(2.25,3.14,q.x)*smoothstep(-3.15,.1,q.y);
          vec3 shade=vec3(.099,.138,.201)*(.19+.81*day);
          col=mix(col,shade*(1.-.15*joint),passage);
          // Rubber/aluminium walk-off grid and inset steel perimeter.
          if(abs(q.x)<1.305&&q.y>-2.036){
            float rib=seam(q.y*20.,.056);
            float trim=step(1.272,abs(q.x))+step(q.y,-2.006);
            col=lighting*mix(vec3(.054,.052,.048)*(.88+.28*grit)+vec3(.097*mix(rib,.22,smoothstep(.35,.86,fwidth(q.y)*20.))),vec3(.292,.31,.307),min(trim,1.));
          }
        }else if(kind<1.5){
          vec2 uv=vec2(p.z*1.092,p.y);
          vec2 cell=(uv+vec2(.24,-.35))/vec2(1.04,1.47);
          float joint=max(seam(cell.x,.004),seam(cell.y,.003));
          vec2 bolt=(abs(fract(cell)-.5)-.364)*vec2(1.04,1.47);
          float hole=1.-smoothstep(.012,.019+fwidth(p.y),length(bolt));
          float wash=exp(-1.5*abs(p.y-4.74))*.4;
          float post=min(abs(p.z+6.87),min(abs(p.z+4.96),abs(p.z+3.18)));
          wash+=.25*exp(-6.*post);
          float grain=.91+.11*rand2(floor(cell))+.045*grainAt(uv*134.);
          col=(vec3(.154,.165,.172)*day+amber*(.095+wash))*grain*(1.-.36*joint-.4*hole);
          col*=.54+.46*smoothstep(.28,.97,p.y);
        }else if(kind<2.5){
          float grain=grainAt(vec2(p.z*144.,p.y*4.));
          float face=step(.11,p.x+2.69-.438*p.z);
          float t=.69+.29*rand2(vec2(floor((p.z+2.93)/.158),.74))+.105*grain;
          col=vec3(.48,.249,.096)*t*(.4+.6*face)*(.37+.39*day+.48*exp(-1.25*abs(p.y-4.68)));
        }else if(kind<3.5)col=vec3(.015,.02,.022)*(.58+.42*day);
        else if(kind<4.5)col=vec3(.42,.408,.365)*(.55+.45*day);
        else if(kind<5.5)col=vec3(2.82,2.31,1.65);
        else{
          float jog=seam(p.x*6.,.055);
          float rail=min(abs(abs(p.x)-2.04),abs(p.x-5.95));
          float sheen=.22*exp(-4.5*rail);
          float tone=.88+.2*rand2(vec2(floor(p.x*6.),floor(p.z/3.78)));
          col=vec3(.34,.23,.139)*tone*(1.-.71*jog)*(.27+.27*day+sheen);
        }
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.name='Rec North / court approach';
  return mesh;
}
