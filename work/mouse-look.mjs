// Lock only from a desktop gesture. A denied request leaves ordinary hover
// look available. Treat a late grant after opening a panel as cancelled.
export function mouseLook(canvas,{enabled,playing,turn,onEscape}){
  const doc=canvas.ownerDocument;
  let pending=false,wanted=false,locked=false,previous=null,escapedAt=-Infinity;
  const owns=()=>doc.pointerLockElement===canvas;
  const available=()=>doc.hasFocus()&&!doc.hidden&&playing();
  function release(){
    wanted=false;previous=null;
    if(owns())doc.exitPointerLock();
  }
  function denied(){pending=false;wanted=false}
  function request(){
    if(!enabled||!canvas.requestPointerLock||pending||doc.pointerLockElement||!available())return;
    wanted=true;pending=true;
    try{canvas.requestPointerLock()?.catch(denied)}catch{denied()}
  }
  doc.addEventListener('pointerlockerror',denied);
  doc.addEventListener('pointerlockchange',()=>{
    const lost=locked&&!owns();
    locked=owns();pending=false;previous=null;
    if(locked){
      if(!wanted||!available())release();
    }else{
      const escaped=lost&&wanted&&available();
      wanted=false;
      // Some browsers consume Escape before the game sees a key event.
      if(escaped){escapedAt=performance.now();onEscape()}
    }
  });
  doc.addEventListener('mousemove',e=>{
    if(owns()&&wanted&&available()&&(e.movementX||e.movementY))turn(e.movementX,e.movementY);
  });
  function track(e){
    if(e.pointerType==='mouse'&&!owns())previous={x:e.clientX,y:e.clientY};
  }
  canvas.addEventListener('pointerenter',track);
  for(const name of ['pointerleave','pointercancel'])canvas.addEventListener(name,e=>{
    if(e.pointerType==='mouse')previous=null;
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||owns())return;
    const last=previous;track(e);
    if(last&&available())turn(e.clientX-last.x,e.clientY-last.y);
  });
  return {request,release,track,justEscaped:()=>performance.now()-escapedAt<120};
}
