// Use canvas-relative movement. A desktop gesture may turn the camera, but
// the cursor must always be able to leave the game for another window.
export function mouseLook(canvas,{enabled,playing,aiming,turn}){
  const doc=canvas.ownerDocument;
  let previous=null;
  const available=()=>enabled&&doc.hasFocus()&&!doc.hidden&&playing();
  function release(){previous=null}
  function begin(e){
    if(e.pointerType!=='mouse'||(e.button!==0&&e.button!==2)||!available())return;
    previous={id:e.pointerId,x:e.clientX,y:e.clientY,button:e.button===0?1:2};
  }
  for(const name of ['pointerleave','pointercancel','pointerup','lostpointercapture'])canvas.addEventListener(name,e=>{
    if(e.pointerType==='mouse'&&e.pointerId===previous?.id)release();
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse')return;
    if(!available())return release();
    // Keep the arena crosshair responsive without forcing players to fire
    // or guard just to aim. Campus and drone turns require a fresh drag.
    const last=previous?.id===e.pointerId?previous:null;
    const button=last?.button & e.buttons;
    if(!button&&!aiming())return release();
    previous={id:e.pointerId,x:e.clientX,y:e.clientY,button};
    if(last)turn(e.clientX-last.x,e.clientY-last.y);
  });
  return {begin,release};
}
