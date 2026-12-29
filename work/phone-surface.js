// Mobile browsers resize repeatedly while showing their bars or rotating.
// Defer framebuffer changes until the final viewport, retaining the last
// frame in the meantime. WebGLRenderer owns restoration of its GL resources.
export function phoneSurface(canvas,stop){
  let lost=false,resizeAt=Infinity;
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    lost=true;
    stop();
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    lost=false;
    resizeAt=0;
  });
  return {
    get lost(){return lost},
    request(now){resizeAt=now+120},
    flush(now,resize){
      if(lost||now<resizeAt)return;
      resizeAt=Infinity;
      resize();
    }
  };
}
