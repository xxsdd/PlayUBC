// The packed everyday figures. See tools/people/ for how they are made.
import packed from './campus-people.bin';
import colours from './campus-people.jpg';
import cutout from './campus-people-alpha.png';
import {installPeople,finishPeople} from './campus-people.js';
/*! playubc-people-stream-v1 */
const detail=installPeople(packed,colours,cutout,!globalThis.__ubcMobile);
if(detail){
  const idle=fn=>requestAnimationFrame(()=>{
    if(globalThis.requestIdleCallback)requestIdleCallback(fn,{timeout:500});
    else setTimeout(fn,16);
  });
  document.addEventListener('campus-painted',()=>idle(async()=>{
    try{
      const response=await fetch(detail.url,{priority:'low',signal:AbortSignal.timeout?.(30000)});
      if(!response.ok)throw Error('Outfit detail unavailable');
      const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      finishPeople(new Uint8Array(bytes),idle);
    }catch{finishPeople(null,idle)}
  }),{once:true,capture:true});
}
