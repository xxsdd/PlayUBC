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
  function seen(m,i,tree){
    const p=i*16;
    bounds.center.fromArray(m,p+12);
    if(tree){
      const height=m[p+5],widthSq=Math.max(m[p]**2+m[p+2]**2,m[p+8]**2+m[p+10]**2);
      bounds.center.y+=height*.5;
      bounds.radius=.65*Math.sqrt(height*height+widthSq)+2.5;
    }else bounds.radius=3.5;
    return frustum.intersectsSphere(bounds);
  }
  function swap(data,i,k){
    for(const {array,itemSize} of data){
      const a=i*itemSize,b=k*itemSize;
      for(let j=0;j<itemSize;j++){
        const v=array[b+j];array[b+j]=array[a+j];array[a+j]=v;
      }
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
      const fresh=s.version!==first.version||s.count!==s.primary.count;
      if(!moved&&!fresh)continue;
      s.count=s.primary.count;
      const m=first.array;
      let n=0,lo=s.count,hi=0,left=0,right=0;
      if(s.tree){
        // Preserve the existing order of visible trees for near shadows.
        for(let i=0;i<s.count;i++)if(seen(m,i,true)){
          if(n!==i){lo=Math.min(lo,n);hi=i+1;swap(s.data,n,i)}
          n++;
        }
      }else{
        // Opaque ground cover has no draw order. Only exchange instances
        // on the wrong side of the split when a small turn moves the edge.
        let end=s.count;
        while(n<end){
          if(seen(m,n,false)){n++;continue}
          do{end--}while(end>n&&!seen(m,end,false));
          if(n===end)break;
          if(!hi){lo=n;hi=end+1}
          left=n+1;right=end;
          swap(s.data,n,end);n++;
        }
      }
      if(fresh){lo=0;hi=s.count}
      if(hi)for(const attribute of s.data){
        // Split only when skipping a large gap pays for a second upload.
        let a=lo*attribute.itemSize,b=hi*attribute.itemSize;
        if(!fresh&&right-left>Math.max(256,(hi-lo)/2)&&!attribute.updateRanges.length){
          attribute.addUpdateRange(a,left*attribute.itemSize-a);
          a=right*attribute.itemSize;
        }else{
          // A hidden batch can turn again before Three uploads it.
          for(const r of attribute.updateRanges){
            a=Math.min(a,r.start);b=Math.max(b,r.start+r.count);
          }
          attribute.clearUpdateRanges();
        }
        attribute.addUpdateRange(a,b-a);
        attribute.needsUpdate=true;
      }
      s.visible=n;s.version=first.version;
    }
  }
  return {add,update};
}
