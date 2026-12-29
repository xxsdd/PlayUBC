import * as T from 'three';

// Use the floor baker's sun vector. Interior models can have continuous
// exterior shells behind their glazing. Start each ray at the pane, then
// find the first solid *inside* the room, including mullions and furniture.
const glazing=/^(outside|window glass|lead|skyglass|sky|skylight|north glazing|tempered curtain wall|window light|panorama|window view)$/i;
const sun=new T.Vector3(-1.23,1,.46).normalize();

export function projectDaylight(scene,renderer){
  const parts=[],outside=[],bounds=new T.Box3(),box=new T.Box3(),size=new T.Vector3();
  let windows=0;
  scene.updateMatrixWorld();
  scene.traverseVisible(o=>{
    if(!o.isMesh)return;
    if(/^(Outdoor|Exterior) /i.test(o.material.name)){outside.push(o);return}
    box.setFromObject(o);
    bounds.union(box);
    const m=o.material;
    const clear=glazing.test(m.name)||(m.transparent&&m.opacity<=.2&&box.getSize(size).y>2.5);
    if(clear)windows++;
    parts.push([o,m,clear]);
  });
  if(!windows||bounds.isEmpty())return null;
  const center=bounds.getCenter(new T.Vector3()),radius=bounds.getSize(size).length()*.5+1;
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,2*radius+1);
  camera.position.copy(center).addScaledVector(sun,radius);
  camera.lookAt(center);camera.updateMatrixWorld();
  const span=bounds.applyMatrix4(camera.matrixWorldInverse).expandByScalar(.25);
  camera.left=span.min.x;camera.right=span.max.x;
  camera.bottom=span.min.y;camera.top=span.max.y;
  camera.updateProjectionMatrix();
  const extent=Math.max(camera.right-camera.left,camera.top-camera.bottom);
  const dim=1536;
  const opening=new T.WebGLRenderTarget(dim,dim,{format:T.RedFormat,
    depthTexture:new T.DepthTexture(dim,dim,T.UnsignedIntType)});
  const depth=new T.DepthTexture(dim,dim,T.UnsignedIntType);
  depth.compareFunction=T.LessEqualCompare;
  depth.magFilter=depth.minFilter=T.LinearFilter;
  const target=new T.WebGLRenderTarget(dim,dim,{format:T.RedFormat,depthTexture:depth});
  const pane=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
  const skip=new T.MeshBasicMaterial({visible:false});
  const solid=new T.ShaderMaterial({
    colorWrite:false,side:T.DoubleSide,uniforms:{aperture:{value:opening.depthTexture}},
    vertexShader:`
      void main(){
        vec4 p=vec4(position,1.);
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D aperture;
      void main(){
        if(gl_FragCoord.z<=texelFetch(aperture,ivec2(gl_FragCoord.xy),0).r)discard;
        gl_FragColor=vec4(0.);
      }`
  });
  const background=scene.background,old=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled;
  try{
    renderer.shadowMap.enabled=false;
    for(const obj of outside)obj.visible=false;
    scene.background=new T.Color(0);
    for(const [o,,clear] of parts)o.material=clear?pane:skip;
    renderer.setRenderTarget(opening);
    renderer.render(scene,camera);
    for(const [o,,clear] of parts)o.material=clear?skip:solid;
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
  }catch(error){
    opening.dispose();target.dispose();throw error;
  }finally{
    for(const [o,m] of parts)o.material=m;
    for(const obj of outside)obj.visible=true;
    scene.background=background;
    renderer.shadowMap.enabled=shadows;
    renderer.setRenderTarget(old);
    solid.dispose();pane.dispose();skip.dispose();
  }
  return {dispose(){opening.dispose();target.dispose()},uniforms:{
    sunDir:sun,sunProjection:new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),
    sunMask:opening.depthTexture,sunDepth:depth,sunStep:new T.Vector2(1/dim,extent/dim)}};
}
