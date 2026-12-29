import {BufferAttribute,FloatType,StaticDrawUsage} from 'three';

// Exchange geometry is immutable after the builder measures its edges. Pack
// before the first upload so the CPU and GPU both keep only the smaller copy.
function pack(geometry,key,size,ArrayType,scale){
  const attr=geometry.getAttribute(key);
  if(!attr?.isBufferAttribute||attr.isInstancedBufferAttribute||attr.itemSize!==size||
      attr.usage!==StaticDrawUsage||attr.normalized||attr.gpuType!==FloatType||
      !(attr.array instanceof Float32Array)||!attr.count||!Number.isInteger(attr.count))return;
  const src=attr.array,dst=new ArrayType(src.length);
  if(scale===1){
    // Material IDs and whole-tile coordinates must survive the round trip
    // exactly. A single fractional or out-of-range value keeps this stream.
    for(let i=0;i<src.length;i++){
      dst[i]=src[i];
      if(dst[i]!==src[i])return;
    }
  }else{
    const min=ArrayType===Int16Array||ArrayType===Int8Array?-1:0;
    for(let i=0;i<src.length;i++){
      const value=src[i];
      if(!(value>=min&&value<=1))return;
      dst[i]=Math.round(value*scale);
    }
  }
  const packed=new BufferAttribute(dst,size,scale!==1);
  packed.name=attr.name;
  geometry.setAttribute(key,packed);
}

export function compactMobileAttributes(geometry,surface){
  pack(geometry,'finishType',1,Uint8Array,1);
  // Only diffuse masonry, trim and foliage use byte normals and colour.
  // Reflective surfaces keep the precision needed for narrow highlights.
  const matte=surface==='wall'||surface==='boxwood'||surface==='maple';
  pack(geometry,'color',3,matte?Uint8Array:Uint16Array,matte?255:65535);
  pack(geometry,'normal',3,matte?Int8Array:Int16Array,matte?127:32767);
  pack(geometry,'uv',2,Uint8Array,1);
}

// Static GLB rooms can share a geometry between hundreds of instances.
// Keep authored positions, wrapped UVs and index order intact. Use 16-bit
// normals even on matte objects since a mesh may have a glossy variant.
export function compactRoomAttributes(geometry){
  pack(geometry,'normal',3,Int16Array,32767);
  pack(geometry,'uv',2,Uint16Array,65535);
  pack(geometry,'color',3,Uint16Array,65535);
}

// Each bit keeps one pair of opposite faces, perpendicular to the X/Y/Z
// axis of a local box. Cull before creating vertices. Geometry for collision,
// paths, signs, windows, lights, hero sculptures and gameplay is independent.
const trim=new Set(['steel','metal','wood','matte']);
export function mobileBoxFaces(w,h,d,material){
  if(!trim.has(material))return 7;
  const x=Math.abs(w),y=Math.abs(h),z=Math.abs(d);
  const largest=Math.max(x,y,z),area=Math.max(x*y,x*z,y*z);
  // Omit short slivers such as bolts, small handles and fine gratings.
  if(area<.052||largest<.28||area<.12&&largest<2.5)return 0;
  // Keep rails, columns and structural elements readable from both sides.
  const cutoff=area*.3;
  return (y*z>=cutoff?1:0)|(x*z>=cutoff?2:0)|(x*y>=cutoff?4:0);
}
