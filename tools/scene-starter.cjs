// Untextured blockout to replace in Blender or extend in a local generator.
const {createRequire}=require('node:module');
const {pathToFileURL}=require('node:url');
const modules=createRequire(require.resolve('../work/package.json'));
async function starter(){
  const T=modules('three');
  const {GLTFExporter}=await import(pathToFileURL(modules.resolve('three/addons/exporters/GLTFExporter.js')));
  const scene=new T.Scene(),cube=new T.BoxGeometry(),materials=new Map();
  function box(name,color,x,y,z,w,h,d){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.67}));
    const part=new T.Mesh(cube,materials.get(color));
    part.name=name;part.position.set(x,y,z);part.scale.set(w,h,d);scene.add(part);
  }
  const oak=0xc28e64,plaster=0xeadfcd,steel=0x25383f;
  box('Floor',0x987457,0,-.08,0,10,.16,12);
  box('Ceiling',plaster,0,3.7,0,10,.2,12);
  for(const sign of [-1,1]){
    box('Wall',plaster,4.95*sign,1.8,0,.1,3.6,12);
    box('Back',plaster,0,1.8,5.95*sign,10,3.6,.1);
    box('Table',oak,2*sign,.77,-1,2,.08,2);
    for(const x of [-.88,.88])for(const z of [-.88,.88])
      box('Leg',steel,2*sign+x,.37,-1+z,.08,.74,.08);
    for(let i=0;i<6;i++)box('Glazing',0x82acbd,4.88*sign,2,i*1.6-4,.04,2.15,1.49);
  }
  for(let i=-8;i<=8;i++)box('Slat',oak,i*.52,1.8,-5.84,.17,3.6,.14);
  box('Door',steel,0,1.17,5.87,2,2.34,.08);
  box('Handle',oak,.62,1,5.78,.07,.48,.12);
  // Node has Blob but no DOM FileReader. No texture conversion needed here.
  globalThis.FileReader??=class{
    readAsArrayBuffer(blob){blob.arrayBuffer().then(result=>{this.result=result;this.onloadend()})}
  };
  return Buffer.from(await new GLTFExporter().parseAsync(scene,{binary:true}));
}
module.exports={starter};
