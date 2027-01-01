async function boot(desktop,mobile){
  const query=new URLSearchParams(location.search);
  const light=!['balanced','high','ultra','auto'].includes(query.get('quality'))&&!query.has('renderer')&&
    (matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent));
  const trial=document.documentElement.hasAttribute('data-trial');
  const bundle=light?mobile:desktop;
  const total=bundle.models.length+1;
  const target=document.querySelector('.world > canvas');
  let loaded=0;
  const notify=()=>target.dispatchEvent(new CustomEvent('campus-load',{detail:[4+Math.round(9*loaded/total),'{{loading}}']}));
  async function get(path,type){
    for(let attempt=0;;attempt++){
      try{
        const res=await fetch(path,{signal:AbortSignal.timeout?.(90000)});
        if(!res.ok)throw Error('HTTP '+res.status);
        const unpacked=new Response(res.body.pipeThrough(new DecompressionStream('gzip')));
        if(type==='json')return await unpacked.json();
        const part=type==='js'?await unpacked.text():new Uint8Array(await unpacked.arrayBuffer());
        if(type!=='legacy'){loaded++;notify()}
        return part;
      }catch(error){
        if(attempt>=2)throw error;
        await new Promise(ok=>setTimeout(ok,750*(attempt+1)));
      }
    }
  }
  async function scripts(){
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
    if(!version)return {entry:await get(bundle.entry,'js')};
    const addition=fetch('/build/'+version+'/'+(light?'mobile':'desktop')).then(async r=>{
      if(!r.ok)return '';
      return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text();
    }).catch(()=> '');
    const [entry,overlay]=await Promise.all([get(bundle.studio,'js'),addition]);
    if(!overlay)throw Error('This build is unavailable. Please reload or request a fresh preview.');
    // Older published snapshots only know the inline base64 probe format.
    // Only use tile URLs when the minified reader advertises support.
    const legacy={};
    if(!light&&!overlay.includes('/*! playubc-probe-urls-v1 */')){
      await Promise.all(Object.entries(bundle.legacyCells).map(async ([key,path])=>{
        legacy[key]=await get(path,'json');
      }));
    }
    return {entry,overlay,version,legacy};
  }
  function run(source){
    const script=document.createElement('script');
    script.textContent=source;
    document.head.appendChild(script);
    script.remove();
  }
  try{
    // Both entry points use the same immutable assets. Start those requests
    // alongside the live pointer, then run exactly one version of the game.
    const models={};
    const [{entry,overlay,version,legacy}]=await Promise.all([
      scripts(),
      ...bundle.models.map(async path=>{models[path]=await get(path,'binary')})
    ]);
    // Only older Studio snapshots need the original unsplit bodies.
    if(bundle.people&&overlay?.includes('campus-people.bin')&&!overlay.includes('/*! playubc-people-stream-v1 */')){
      models[bundle.people.base]=await get(bundle.people.legacy,'legacy');
    }
    // The image loader otherwise reaches the network only after synchronous
    // world generation. Match Three's CORS mode so the same request is reused.
    for(const path of bundle.ground){
      if(!light&&typeof Image==='function'&&Image.prototype.decode){
        // A preload alone leaves synchronous decode work on WebGL's first
        // texSubImage2D. Decode in parallel with generation, never block play.
        const image=new Image();
        image.crossOrigin='anonymous';image.decoding='async';image.src=path;
        image.decode().catch(()=>{});
        continue;
      }
      const link=document.createElement('link');
      link.rel='preload';link.as='image';link.crossOrigin='anonymous';link.href=path;
      document.head.appendChild(link);
    }
    await new Promise(ok=>setTimeout(ok,0));
    if(light)globalThis.__ubcMobile=true;
    globalThis.__ubcModels=models;
    try{run(entry)}finally{delete globalThis.__ubcModels}
    if(overlay){
      Object.assign(globalThis.__playData,legacy);
      run(overlay);
      document.documentElement.dataset.release=version;
    }
  }catch(error){
    window.dispatchEvent(new ErrorEvent('error',{error}));
    console.error(error);
    const state=document.querySelector('output');
    state.parentElement.hidden=false;
    state.textContent=String(error);
  }
}
