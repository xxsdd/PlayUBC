async function boot(parts,mobile){
  const query=new URLSearchParams(location.search);
  const light=!['balanced','high','ultra','auto'].includes(query.get('quality'))&&!query.has('renderer')&&
    (matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent));
  if(light)parts=mobile.models;
  const target=document.querySelector('.world > canvas');
  let loaded=0;
  const notify=()=>target.dispatchEvent(new CustomEvent('campus-load',{detail:[4+Math.round(9*loaded/parts.length),'{{loading}}']}));
  async function get(path){
    for(let attempt=0;;attempt++){
      try{
        const res=await fetch(path,{signal:AbortSignal.timeout?.(90000)});
        if(!res.ok)throw Error('HTTP '+res.status);
        const part=await res.arrayBuffer();
        loaded++;notify();return part;
      }catch(error){
        if(attempt>=2)throw error;
        await new Promise(ok=>setTimeout(ok,750*(attempt+1)));
      }
    }
  }
  try{
    if(light){
      globalThis.__ubcMobile=true;
      const models=globalThis.__ubcModels={};
      await Promise.all(parts.map(async path=>{models[path]=new Uint8Array(await get(path))}));
      await new Promise((ok,fail)=>{
        const script=document.createElement('script');
        script.src=mobile.entry;
        script.onload=ok;script.onerror=()=>fail(Error('Failed to load mobile game'));
        document.head.appendChild(script);
      });
      delete globalThis.__ubcModels;
      return;
    }
    const data=await Promise.all(parts.map(get));
    const source=new Blob(data).stream().pipeThrough(new DecompressionStream('gzip'));
    const script=document.createElement('script');
    script.textContent=await new Response(source).text();
    document.head.appendChild(script);
    script.remove();
  }catch(error){
    window.dispatchEvent(new ErrorEvent('error',{error}));
    console.error(error);
    const state=document.querySelector('output');
    state.parentElement.hidden=false;
    state.textContent=String(error);
  }
}
