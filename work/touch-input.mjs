// Use a fixed home for the visible control, and a floating centre elsewhere.
export function centreStick(rect,px,py){
  const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
  const r=Math.max(30,rect.width*.33);
  return Math.hypot(px-x,py-y)<=rect.width*.53?[x,y,r]:[px,py,r];
}

// Call in the join gesture, before the first await. Unsupported browsers
// retain the native portrait layout and can rotate normally.
export async function enterLandscape(doc,display){
  // Keep a portrait session in the tab. The address bar and keyboard can
  // resize the visible viewport without changing the physical screen.
  const view=doc.defaultView;
  if(view&&view.innerHeight>=view.innerWidth)return false;
  const orient=display?.orientation,el=doc.documentElement;
  if(typeof orient?.lock!=='function')return false;
  try{
    if(!doc.fullscreenElement&&doc.fullscreenEnabled&&el.requestFullscreen)
      await el.requestFullscreen();
    await orient.lock('landscape');
    if(doc.fullscreenElement)doc.addEventListener('fullscreenchange',()=>{
      try{orient.unlock?.()}catch{}
    },{once:true});
    return true;
  }catch{return false}
}
