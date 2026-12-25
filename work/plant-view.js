import {Frustum,Matrix4,Quaternion,Sphere,Vector3} from 'three';

// Keep the full ring for shadow and reflection cameras, but put only
// instances in front of the player in the main pass. A single permutation
// keeps each stem paired with its crown, colours and survey corrections.
export function plantView(camera){
  if(!camera)return {add(){},update(){}};
  const batches=[],frustum=new Frustum(),bounds=new Sphere();
  const eye=new Vector3(Infinity,0,0),rotation=new Quaternion();
  const previous=new Matrix4(),projection=new Matrix4();
  function add(meshes,attributes=[],tree=false){
    const data=meshes.map(m=>m.instanceMatrix).concat(attributes.filter(Boolean));
    const batch={data,tree,primary:meshes[0],version:-1,count:0,visible:0};
    batches.push(batch);
    for(const mesh of meshes){
      mesh.onBeforeRender=(_renderer,_scene,view)=>{mesh.count=view===camera?batch.visible:batch.count};
      mesh.onAfterRender=()=>{mesh.count=batch.count};
    }
  }
  function update(){
    const moved=eye.distanceToSquared(camera.position)>4||
      Math.abs(rotation.dot(camera.quaternion))<.999||!previous.equals(camera.projectionMatrix);
    if(moved){
      camera.updateMatrixWorld();
      eye.copy(camera.position);rotation.copy(camera.quaternion);
      previous.copy(camera.projectionMatrix);projection.copy(previous);
      // Add an angular guard band larger than the refresh threshold even
      // on portrait screens. Each diagonal is cotangent of the half FOV.
      for(const k of [0,5]){
        const p=projection.elements[k];
        projection.elements[k]=Math.max(.01,(p-.1)/(1.+p*.1));
      }
      frustum.setFromProjectionMatrix(projection.multiply(camera.matrixWorldInverse));
    }
    for(const s of batches){
      const first=s.primary.instanceMatrix;
      if(!moved&&s.version===first.version&&s.count===s.primary.count)continue;
      s.count=s.primary.count;
      const m=first.array;
      let n=0,changed=false;
      for(let i=0;i<s.count;i++){
        const p=16*i;
        bounds.center.fromArray(m,p+12);
        if(s.tree){
          const height=m[p+5],widthSq=Math.max(m[p]**2+m[p+2]**2,m[p+8]**2+m[p+10]**2);
          bounds.center.y+=height*.5;
          bounds.radius=.65*Math.sqrt(height*height+widthSq)+2.5;
        }else bounds.radius=3.5;
        if(!frustum.intersectsSphere(bounds))continue;
        if(n!==i){
          changed=true;
          for(const {array,itemSize} of s.data){
            const a=i*itemSize,b=n*itemSize;
            for(let j=0;j<itemSize;j++){
              const v=array[b+j];array[b+j]=array[a+j];array[a+j]=v;
            }
          }
        }
        n++;
      }
      if(s.count&&(changed||s.version!==first.version))for(const attribute of s.data){
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0,s.count*attribute.itemSize);
        attribute.needsUpdate=true;
      }
      s.visible=n;s.version=first.version;
    }
  }
  return {add,update};
}
