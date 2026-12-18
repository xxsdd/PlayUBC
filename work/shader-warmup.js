import {Group,WebGLRenderTarget,HalfFloatType} from 'three';
import {pondReflections} from './museum-pond.js';

const yieldTask=()=>new Promise(resolve=>setTimeout(resolve,0));

// Three's compileAsync first traverses and submits its entire input
// synchronously. Feed small sets of material variants with the real scene
// as lighting context. Never move a live object or change its visibility.
async function compileMaterials(renderer,scene,camera,target,progress,reflections){
  const seen=new Map(),jobs=[];
  scene.traverse(object=>{
    if(reflections&&pondReflections.has(object))reflections.add(pondReflections.get(object));
    if(!(object.isMesh||object.isPoints||object.isLine||object.isSprite)||!object.material)return;
    const g=object.geometry,attrs=g?.attributes;
    const layout=[object.type,!!object.isInstancedMesh,!!object.instanceColor,!!object.isSkinnedMesh,
      !!object.isBatchedMesh,attrs?.color?.itemSize,!!attrs?.tangent,!!attrs?.normal,
      g?.morphAttributes?.position?.length].join('/');
    for(const material of Array.isArray(object.material)?object.material:[object.material]){
      if(!material)continue;
      let layouts=seen.get(material);
      if(!layouts)seen.set(material,layouts=new Set());
      if(layouts.has(layout))continue;
      layouts.add(layout);
      const leaf=Object.create(object);
      leaf.children=[];leaf.material=material;
      jobs.push(leaf);
    }
  });
  const pending=[];
  let lastYield=performance.now();
  for(let i=0;i<jobs.length;i+=4){
    const batch=new Group();
    batch.children=jobs.slice(i,i+4);
    const previous=renderer.getRenderTarget();
    try{
      renderer.setRenderTarget(target);
      pending.push(renderer.compileAsync(batch,camera,scene));
    }finally{renderer.setRenderTarget(previous)}
    if(performance.now()-lastYield>=10||pending.length>=6){
      // Bound outstanding driver work, even when the JS submission was fast.
      if(pending.length>=6)await Promise.all(pending.splice(0));
      progress?.(.75*(i+1)/jobs.length);
      await yieldTask();
      lastYield=performance.now();
    }
  }
  await Promise.all(pending);
}

export async function warmScene(renderer,scene,camera,target,progress){
  const reflections=new Set();
  await compileMaterials(renderer,scene,camera,target,progress,reflections);
  const small=new WebGLRenderTarget(384,192,{type:HalfFloatType});
  try{
    for(const proxy of reflections){
      await yieldTask();
      await compileMaterials(renderer,proxy,camera,small);
    }
    if(!target)return;
  // Submit nearby meshes from all directions before revealing the scene.
  // Keep the player camera, temporal history and screen completely untouched.
    const preview=camera.clone();
    preview.clearViewOffset();
    preview.aspect=2;preview.fov=78;preview.updateProjectionMatrix();
    for(let i=0;i<4;i++){
      await yieldTask();
      preview.rotation.set(0,i*Math.PI/2,0);
      const previous=renderer.getRenderTarget();
      try{
        renderer.setRenderTarget(small);
        renderer.render(scene,preview);
      }finally{renderer.setRenderTarget(previous)}
      progress?.(.75+.25*(i+1)/4);
    }
  }finally{small.dispose()}
}
