import * as T from 'three';

// The collision shore stays at its surveyed height. Even at the crest of
// both waves the water is below the 0.32 m walking contour.
export const tideLevel=.206;
export const tideTime={value:0};
export const waveGLSL=`
  float swellLevel(vec2 p,float t){
    return .042*sin(dot(p,vec2(.42,.92))-1.26*t+.44*sin(dot(p,vec2(.55,-.13))-.37*t))
      +.018*sin(dot(p,vec2(.19,2.24))-2.17*t);
  }`;

// Signed metres from the zero-wave contour, for shoaling and foam. Generate
// a narrow band around each clipped triangle, not a full distance search.
export function tideField(t){
  // Only relax the decorative shore-distance grid. Recompute its texel
  // centres in metres below, leaving the physical walking contour alone.
  const n=globalThis.__ubcMobile?4:8,dx=t.step/n,w=(t.nx-1)*n+1,h=(t.nz-1)*n+1;
  const bytes=new Uint8Array(w*h).fill(255);
  const radius=18,edge=Math.ceil(radius/dx);
  function stamp(a,b){
    const ux=b[0]-a[0],uz=b[1]-a[1],len2=ux*ux+uz*uz;
    if(len2<1e-8)return;
    const x0=Math.max(0,Math.floor(Math.min(a[0],b[0]))-edge);
    const z0=Math.max(0,Math.floor(Math.min(a[1],b[1]))-edge);
    const x1=Math.min(w-1,Math.ceil(Math.max(a[0],b[0]))+edge);
    const z1=Math.min(h-1,Math.ceil(Math.max(a[1],b[1]))+edge);
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
      const rx=x-a[0],rz=z-a[1],s=Math.max(0,Math.min(1,(rx*ux+rz*uz)/len2));
      const d=Math.sqrt((rx-s*ux)**2+(rz-s*uz)**2)*dx;
      if(d>=radius)continue;
      const q=z*w+x;
      if(Math.abs(bytes[q]-128)<=d*127/radius)continue;
      const i=Math.min(Math.floor(x/n),t.nx-2),j=Math.min(Math.floor(z/n),t.nz-2);
      const k=i+j*t.nx,u=x/n-i,v=z/n-j,y=t.h;
      const elevation=u+v<=1 ? y[k]*(1-u-v)+y[k+1]*u+y[k+t.nx]*v :
        y[k+t.nx+1]*(u+v-1)+y[k+1]*(1-v)+y[k+t.nx]*(1-u);
      bytes[q]=128+Math.round((elevation>tideLevel?-127:127)*d/radius);
    }
  }
  function triangle(p){
    const points=[];
    for(let k=0;k<3;k++){
      const a=p[k],b=p[(k+1)%3];
      if((a[2]>tideLevel)===(b[2]>tideLevel))continue;
      const f=(tideLevel-a[2])/(b[2]-a[2]);
      points.push([a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])]);
    }
    if(points.length===2)stamp(points[0],points[1]);
  }
  for(let j=0;j<t.nz-1;j++)for(let i=0;i<t.nx-1;i++){
    const k=i+j*t.nx,ha=t.h[k],hb=t.h[k+t.nx],hc=t.h[k+1],hd=t.h[k+t.nx+1];
    if(Math.min(ha,hb,hc,hd)>tideLevel||Math.max(ha,hb,hc,hd)<=tideLevel)continue;
    const a=[i*n,j*n,ha],b=[i*n,j*n+n,hb],c=[i*n+n,j*n,hc],d=[i*n+n,j*n+n,hd];
    triangle([a,b,c]);triangle([b,d,c]);
  }
  const tex=new T.DataTexture(bytes,w,h,T.RedFormat);
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
  return {tidalMap:{value:tex},tidalBounds:{value:new T.Vector4(t.x-dx/2,t.z-dx/2,w*dx,h*dx)}};
}

// A camera-centred ocean mesh covers the horizon. Its 20 cm central cells
// resolve the shoreline run-up and widen inland and towards the horizon.
export function oceanMesh(){
  const n=64,g=new T.PlaneGeometry(2,2,n*2,n*2),p=g.attributes.position;
  const scale=x=>x*(n*.20+23*x*x+9100*x**20);
  for(let i=0;i<p.count;i++)p.setXY(i,scale(p.getX(i)),scale(p.getY(i)));
  return g;
}
