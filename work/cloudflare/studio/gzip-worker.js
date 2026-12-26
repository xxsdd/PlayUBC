import {gzipAsync} from '@gfx/zopfli';

// One request at a time. Transfer the result, never the editable input.
self.onmessage=async({data})=>{
  try{
    const raw=typeof data==='string'?new TextEncoder().encode(data):data;
    const bytes=await gzipAsync(raw,{numiterations:2});
    self.postMessage({bytes},[bytes.buffer]);
  }catch(err){
    self.postMessage({error:String(err)});
  }
};
