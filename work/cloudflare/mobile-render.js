import {streamTrim,streamStats} from '../atlas-stream.js';
import {surfaceStats} from '../surface23.js';
import {lightingBudget} from '../lighting-budget.js';
import {BufferAttribute,DynamicDrawUsage,Vector3,Frustum,Matrix4,Sphere,Box3} from 'three';

// Split only the static, world-space terrain and facade index lists. A single
// draw per material remains, but triangles in cells behind the camera are
// never sent to the GPU. Keep nearby shadow casters on all sides.
function cellIndex(mesh){
  const g=mesh.geometry,pos=g.attributes.position,idx=g.index?.array;
  const length=idx?.length??pos.count;
  if(length<9000)return null;
  const cells=new Map(),pt=new Vector3();
  for(let i=0;i<length;i+=3){
    pt.fromBufferAttribute(pos,idx?idx[i]:i);
    const key=Math.floor(pt.x/140)*4096+Math.floor(pt.z/140);
    let cell=cells.get(key);
    if(!cell){cell={box:new Box3(),ids:[]};cells.set(key,cell)}
    for(let j=i;j<i+3;j++){
      const k=idx?idx[j]:j;
      cell.ids.push(k);cell.box.expandByPoint(pt.fromBufferAttribute(pos,k));
    }
  }
  const Index=pos.count<65535?Uint16Array:Uint32Array;
  for(const cell of cells.values()){
    cell.ids=new Index(cell.ids);
    cell.sphere=cell.box.getBoundingSphere(new Sphere());
    cell.sphere.radius+=28;
  }
  const buf=new BufferAttribute(new Index(length),1).setUsage(DynamicDrawUsage);
  g.setIndex(buf);
  return (eye,view)=>{
    let n=0;
    for(const {sphere,ids} of cells.values()){
      if(sphere.distanceToPoint(eye)>74&&!view.intersectsSphere(sphere))continue;
      buf.array.set(ids,n);n+=ids.length;
    }
    g.setDrawRange(0,n);
    buf.clearUpdateRanges();
    if(n){buf.addUpdateRange(0,n);buf.needsUpdate=true}
  };
}

function mobileCells(scene,camera){
  const update=scene.children.filter(m=>m.userData.campusGrid).map(cellIndex).filter(Boolean);
  const eye=new Vector3(Infinity,0,0),matrix=new Matrix4(),view=new Frustum();
  const previous=new Matrix4(),pose=camera.quaternion.clone();
  return ()=>{
    if(eye.distanceToSquared(camera.position)<12**2&&pose.angleTo(camera.quaternion)<.055&&previous.equals(camera.projectionMatrix))return;
    camera.updateMatrixWorld();eye.copy(camera.position);pose.copy(camera.quaternion);
    previous.copy(camera.projectionMatrix);
    // Widen by 12% for small turns between index updates.
    matrix.copy(previous);matrix.elements[0]*=.88;matrix.elements[5]*=.88;
    view.setFromProjectionMatrix(matrix.multiply(camera.matrixWorldInverse));
    for(const refresh of update)refresh(eye,view);
  };
}

// One drawing buffer, no HDR intermediates, shadow cascades or WebGPU copy.
// Let WebGL compile visible materials on demand instead of the entire campus.
export async function prepareOutput(canvas){
  lightingBudget.forceEco=lightingBudget.economy=true;
  const stats={requested:'auto',backend:'webgl',scene:'webgl2',mobile:true,frames:0,webgpuFrames:0};
  return {source:canvas,stats,read:()=>({...stats,...streamStats(),...surfaceStats()})};
}
export function campusRenderer(renderer,scene,camera,display){
  const updateCells=mobileCells(scene,camera);
  return active=>{
    if(active===camera)updateCells();
    streamTrim(camera.position,active!==camera);
    renderer.render(scene,active);
    display.stats.frames++;
  };
}
