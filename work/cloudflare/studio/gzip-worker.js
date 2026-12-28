import {pack} from './pack.mjs';

self.onmessage=({data})=>{
  try{
    const packed=pack(data);
    self.postMessage({packed},packed.map(([,bytes])=>bytes.buffer));
  }catch(err){
    self.postMessage({error:String(err)});
  }
};
