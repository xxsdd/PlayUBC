async function boot(parts,mobile,studio){
  const query=new URLSearchParams(location.search);
  const light=!['balanced','high','ultra','auto'].includes(query.get('quality'))&&!query.has('renderer')&&
    (matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent));
  const trial=document.documentElement.hasAttribute('data-trial');
  let version=trial?query.get('v'):null;
  if(!trial){
    try{
      const res=await fetch('/build/live',{cache:'no-store',signal:AbortSignal.timeout(4000)});
      if(res.ok){
        const live=await res.json();
        version=live.id;
        globalThis.__playUBCCommunity=live.community;
      }
    }catch{/* Keep the packaged game playable during an outage. */}
  }
  if(!/^[a-f0-9-]{36}$/.test(version||''))version=null;
  if(version){mobile=studio.mobile;parts=studio.parts;}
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
    const addition=version?fetch('/build/'+version+'/'+(light?'mobile':'desktop')).then(async r=>{
      if(!r.ok)return '';
      return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text();
    }).catch(()=> ''):null;
    async function launch(){
      if(!version)return;
      const js=await addition;
      if(!js)throw Error('This build is unavailable. Please reload or request a fresh preview.');
      const script=document.createElement('script');
      script.textContent=js;
      document.head.appendChild(script);
      script.remove();
      document.documentElement.dataset.release=version;
    }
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
      await launch();
      return;
    }
    const data=await Promise.all(parts.map(get));
    const source=new Blob(data).stream().pipeThrough(new DecompressionStream('gzip'));
    const script=document.createElement('script');
    script.textContent=await new Response(source).text();
    document.head.appendChild(script);
    script.remove();
    await launch();
  }catch(error){
    window.dispatchEvent(new ErrorEvent('error',{error}));
    console.error(error);
    const state=document.querySelector('output');
    state.parentElement.hidden=false;
    state.textContent=String(error);
  }
}
