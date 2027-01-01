import world from './world.json';
import {court,courtFloor,level,toFace} from './fnh-forecourt.js';

// Replace two by two coarse terrain cells with a grid fine enough for the cut.
const {left,right,mid,half,curb,foot}=court;
const t=world.terrain,cell=[65,70,67,72],step=.25,nx=(cell[2]-cell[0])*t.step/step+1,nz=(cell[3]-cell[1])*t.step/step+1;
function coarse(x,z){
  const gx=(x-t.x)/t.step,gz=(z-t.z)/t.step,i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j,q=j*t.nx+i,h=t.h;
  return fx+fz<=1?h[q]*(1-fx-fz)+h[q+1]*fx+h[q+t.nx]*fz:
    h[q+t.nx+1]*(fx+fz-1)+h[q+1]*(1-fz)+h[q+t.nx]*(1-fx);
}
function cut(x,z){
  const h=coarse(x,z),[u,d]=toFace(x,z);
  // The end walls stand over the edge of the cut and hide its stepped outline.
  if(u<left-.33||u>right+.33||d< -1.1)return h;
  // Keep the soil clear of the treads, including across a whole grid cell.
  if(Math.abs(u-mid)<half+.35&&d<curb+.3)return d<foot+.2?courtFloor:Math.min(h,level(d-.4)-.1);
  if(d>curb-.1)return h;
  return courtFloor+(h-courtFloor)*Math.min(1,Math.max(0,(d-foot-.1)/(curb-foot-.4)));
}
const x=t.x+cell[0]*t.step,z=t.z+cell[1]*t.step;
export default {x,z,nx,nz,step,cell,h:Array.from({length:nx*nz},(_,i)=>cut(x+i%nx*step,z+Math.floor(i/nx)*step))};
