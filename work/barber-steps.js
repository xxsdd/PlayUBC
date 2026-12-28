// Same survey frame, step pitches and landing as model-library.py.
// Limit the work to the 9m approach. Building footprints stay unchanged.
import site from './library-site.json';
const [ox,oz]=site.origin,[c,s]=site.axis;
const y0=site.buildings.find(b=>b.id==='VBL10080').base;
const block=(x,z)=>[c*(x-ox)-s*(z-oz),s*(x-ox)+c*(z-oz)+263.4];
const mx=ox+114*c-263.4*s,mz=oz-114*s-263.4*c;
export function barberSteps(x,z,floor){
  if(Math.abs(x-mx)>16||Math.abs(z-mz)>16)return floor;
  const [u,v]=block(x,z);
  if(u<110.15||u>118.53||Math.abs(v)>13.6)return floor;
  const j=Math.min(9,Math.floor((u-110.15)/.416));
  return Math.max(floor,y0+.30-(9-j)*.158);
}
export function inBarberRail(x,z,over){
  if(Math.abs(x-mx)>16||Math.abs(z-mz)>16)return false;
  const [u,v]=block(x,z),a=Math.abs(v);
  if(u<109.85||u>118.56)return false;
  if((a>7.22&&a<16.22&&u>114.92)||
     (a>=1.26&&a<7.45&&u>115.51)||(a<1.26&&u>117.59))return true;
  if(over)return false;
  if((Math.abs(a-3.275)<.34&&u<114.8)||(Math.abs(a-9.16)<.34&&u<114.38))return true;
  // Avoid stepping off an exposed side of the upper landing.
  return Math.abs(a-13.6)<.23&&u>111.8;
}
