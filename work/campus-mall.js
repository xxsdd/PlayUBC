import * as T from 'three';
import {ground} from './simulation.js';

// Main Mall photographed southbound. The survey supplies the path centre;
// offsets and finishes of these seven removable bollards are photo estimates.
export function mallEntrance(scene){
  const along=new T.Vector2(.477,.879),side=new T.Vector2(.879,-.477);
  const origin=new T.Vector2(-459,92.19).addScaledVector(along,6.5);
  const post=new T.CylinderGeometry(.095,.102,.92,12),band=new T.CylinderGeometry(.101,.102,.095,12);
  const foot=new T.CylinderGeometry(.159,.182,.065,14),dummy=new T.Object3D();
  for(const [geo,height,color] of [[post,.46,0x45504c],[band,.78,0xcaccc0],[foot,.033,0x777870]]){
    const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color,roughness:.73}),7);
    for(let n=-3;n<=3;n++){
      const p=origin.clone().addScaledVector(side,n*1.65);
      dummy.position.set(p.x,ground(p.x,p.y)+height,p.y);dummy.updateMatrix();mesh.setMatrixAt(n+3,dummy.matrix);
    }
    mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);
  }
}
