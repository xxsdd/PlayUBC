const presets=['eco','balanced','high'];
const storageKey='ubc.quality.v1';
export function isPhone(){
  return matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
}
export function qualityControl({query,phone,light,capable,storage,budget}){
  const options=capable&&!light?presets:['eco'];
  let saved;
  if(!phone)try{saved=storage?.getItem(storageKey)}catch{}
  const initial=presets.includes(query)||query==='ultra'||query==='auto'
    ?query:phone?'eco':presets.includes(saved)?saved:'auto';
  function apply(mode){
    budget.quality=mode;
    budget.forceEco=mode==='eco';
    budget.economy=budget.forceEco;
    budget.reduced=false;
    budget.pressure=0;
  }
  apply(options.length===1?'eco':initial);
  return {
    get options(){return [...options]},
    get explicitHigh(){return budget.quality==='high'},
    get enhanced(){return budget.quality==='high'&&!budget.economy},
    get active(){return budget.quality==='auto'?(budget.economy?'balanced':'high'):budget.quality},
    ratio(dpr,width,height){
      const low=budget.quality==='eco';
      const cap=low?(phone?1:.85):budget.quality==='balanced'?1:1.5;
      // Budget the physical 3D buffer rather than the CSS viewport. Large
      // monitors otherwise multiply every depth, MSAA and HDR allocation.
      const pixels=low?(phone?440000:1650000):budget.quality==='balanced'?1920*1080:
        budget.quality==='auto'?(budget.economy?1600*900:2160*1215):budget.quality==='ultra'?3840*2160:2560*1440;
      const limit=Math.sqrt(pixels/(width*height));
      const dynamic=low||budget.quality==='auto'?1-.115*budget.pressure:1;
      return Math.min(dpr||1,cap,limit)*Math.min(dynamic,budget.reduced?.8:1);
    },
    select(mode){
      if(!options.includes(mode))return false;
      apply(mode);
      if(!phone)try{storage?.setItem(storageKey,mode)}catch{}
      return true;
    }
  };
}
