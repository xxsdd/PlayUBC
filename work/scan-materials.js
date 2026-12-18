// The material scans use the existing streetTex and pavingTex texture units.
// Four grayscale planes share a JPEG container, then a single RGBA upload.
// R,B = tangent normal x,y. G = encoded luma. A = linear roughness.
// See bake-scan-materials.py and scan-materials.json for provenance and sizing.
import * as T from 'three';
import road from './scan-road.jpg';
import paving from './scan-paving.jpg';
import brick from './scan-brick.jpg';
import manifest from './scan-materials.json';

const sources={
  road:[road,'asphalt_04'],paving:[paving,'concrete_pavement'],brick:[brick,'brick_wall_001']
};
const loaded=new Map();
export function materialScan(kind){
  if(loaded.has(kind))return loaded.get(kind);
  const [uri,asset]=sources[kind];
  const {size:n,roughnessPivot:mid,luminanceMean}=manifest.sources[asset].bake;
  const pixels=new Uint8Array(n*n*4);
  for(let j=0;j<pixels.length;j+=4){
    pixels[j]=128;pixels[j+1]=Math.round(luminanceMean);pixels[j+2]=128;pixels[j+3]=mid;
  }
  const tex=new T.DataTexture(pixels,n,n);
  tex.name='Campus surfaces / '+asset;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.anisotropy=6;
  tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  loaded.set(kind,tex);
  // Server-side geometry inspection omits image data. Retain the neutral
  // plane there, but fail fast in any browser that received a bad bundle.
  if(typeof window==='undefined'&&typeof uri!=='string')return tex;
  new T.TextureLoader().load(uri,container=>{
    const image=container.image;
    if(image.width!==2*n||image.height!==2*n)throw Error('Invalid surface pack '+asset);
    const tile=document.createElement('canvas');
    tile.width=tile.height=n;
    const read=tile.getContext('2d',{willReadFrequently:true});
    for(let c=0;c<4;c++){
      read.drawImage(image,(c&1)*n,(c>>1)*n,n,n,0,0,n,n);
      const plane=read.getImageData(0,0,n,n).data;
      // The source is stored top-left. Reverse the rows once for GL UV space.
      for(let y=0;y<n;y++){
        let a=y*n*4,b=(n-y-1)*n*4+c;
        for(let x=0;x<n;x++,a+=4,b+=4){
          pixels[b]=c===3?Math.min(255,Math.max(0,mid+((plane[a]-128+2)>>2))):plane[a];
        }
      }
    }
    tile.width=tile.height=1;
    container.dispose();
    tex.needsUpdate=true;
  });
  return tex;
}
