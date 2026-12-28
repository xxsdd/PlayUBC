// The centreline of the west doors is the origin. x is positive south, d west.
// Heights are relative to the same building datum as the 3D masonry.
import site from './library-site.json';
const [ox,oz]=site.origin,[c,s]=site.axis;
const cx=ox+118.27*c-263.4*s,cz=oz-118.27*s-263.4*c;
export const datum=site.buildings.find(b=>b.id==='VBL10080').base;
export const fromPorch=(x,d)=>[cx+s*x-c*d,cz+c*x+s*d];
export const toPorch=(X,Z)=>[(X-cx)*s+(Z-cz)*c,(Z-cz)*s-(X-cx)*c];
export const stair={
  base:-1.28,top:.30,n:10,side:.36,front:.382,half:5.53,lip:9.91,
  back:7.24,rear:5.14,bottom:-3.26,rail:1.94,post:2.64,
  north:{start:-11.62,end:-5.36,pitch:.34,n:12,level:-1.28},
  south:{start:2.92,end:11.33,pitch:.317,n:21,level:.30}
};
const {base,top,n,side,front,half,lip,back,rear,bottom,rail,post,north,south}=stair;
export const tread=i=>[half+i*side,lip+i*front,top-i*(top-base)/n];
export const below=(f,i)=>f.level+(bottom-f.level)*Math.min(1,i/f.n);
// The surrounding path is cross-sloped. Blend onto a true level apron before
// the first tread, avoiding a half-buried flight on the south.
export const apron=(x,d,terrain)=>{
 const t=Math.min(1,Math.max(0,(Math.abs(x)-11.98)/3.08,(d-13.62)/3.66));
 return base+(terrain-base)*t;
};
function floorAt(x,d,terrain){
 const a=Math.abs(x);
 if(a>=15.06||d>=17.28||d<.23)return terrain;
 if(d>=back){
  const i=Math.max(0,Math.ceil((a-half)/side-1e-7),Math.ceil((d-lip)/front-1e-7));
  if(i<n)return top-i*(top-base)/n;
 }else{
  if(d>rear){
   const f=x<0?north:south;
   if(x>=f.start&&x<=f.end)return below(f,1+Math.floor((x-f.start)/f.pitch));
   if(x>north.end&&x<south.start)return top;
  }else if(a<7.79)return top;
 }
 return apron(x,d,terrain);
}
export function barberSteps(X,Z,floor){
 if(Math.abs(X-cx)>24||Math.abs(Z-cz)>24)return floor;
 const [x,d]=toPorch(X,Z);
 return datum+floorAt(x,d,floor-datum);
}
export function inBarberRail(X,Z,over){
 if(Math.abs(X-cx)>23||Math.abs(Z-cz)>23)return false;
 const [x,d]=toPorch(X,Z),a=Math.abs(x);
 if(d>14.53||d<-.25||a>16.36)return false;
 // Outside wall, return faces, recessed vestibule and timber doors.
 if(d<3.03&&a>4.43&&a<16.19)return true;
 if(d<5.30&&a>7.53&&a<13.39)return true;
 if(d<2.42&&a>1.28||d<.65||d<2.98&&Math.abs(a-3.29)<.33)return true;
 // Stone-lined stairwells. Only the exterior end of the north one and
 // the upper landing end of the south one are open, even for the camera.
 if(d>rear-.24&&d<back+.23){
  if(Math.abs(x-north.end)<.31||Math.abs(x-south.end)<.29)return true;
  if((x>north.start-.18&&x<north.end+.14||x>south.start-.17&&x<south.end+.22)&&
      (Math.abs(d-back)<.24||Math.abs(d-rear)<.23))return true;
 }
 if(over)return false;
 if(Math.abs(a-rail)<.268&&d>lip-.68&&d<13.98)return true;
 if(Math.abs(a-post)<.52&&Math.abs(d-back)<.49)return true;
 if(Math.abs(d-back)<.24&&a>post&&a<9.08)return true;
 return false;
}
