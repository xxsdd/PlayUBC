import {streams,streamBytes,maxBlocks,blockBytes,previewBytes} from './limits.mjs';

export async function digest(data){
  const sum=await crypto.subtle.digest('SHA-256',data);
  return Array.from(new Uint8Array(sum),v=>v.toString(16).padStart(2,'0')).join('');
}

// Only opaque, size-bounded gzip bytes enter the privileged preview job.
// Splitting on a coincidental marker is harmless: reads concatenate exact bytes.
function* split(bytes){
  let start=0;
  for(let i=3;i<bytes.length;i++){
    if(i+1-start>=blockBytes||(i+1-start>=256&&bytes[i]===255&&bytes[i-1]===255&&bytes[i-2]===0&&bytes[i-3]===0)){
      yield bytes.subarray(start,i+1);
      start=i+1;
    }
  }
  if(start<bytes.length)yield bytes.subarray(start);
}

export async function describe(packed){
  const files=new Map(packed),parts={},blocks=new Map();
  for(const name of streams){
    const file=files.get(name);
    if(!file||file.length<32||file.length>streamBytes||file[0]!==31||file[1]!==139)
      throw Error('Invalid release stream: '+name);
    const entries=parts[name]=[];
    for(const chunk of split(file)){
      if(entries.length>=maxBlocks)throw Error('Too many blocks: '+name);
      const id=await digest(chunk);
      entries.push([id,chunk.length]);blocks.set(id,chunk);
    }
  }
  return {parts,blocks};
}

export async function upload(request,version,packed){
  const {parts,blocks}=await describe(packed);
  const {id,missing}=await request('stage',{version,parts});
  let batch=[],size=0;
  async function flush(){
    const form=new FormData();
    form.set('id',id);form.set('version',version);
    for(const [key,chunk] of batch)form.set(key,new Blob([chunk]));
    await request('blocks',form);
    batch=[];size=0;
  }
  for(const key of missing){
    const chunk=blocks.get(key);
    if(!chunk)throw Error('Unexpected block request');
    if(size+chunk.length+512>previewBytes-2048)await flush();
    batch.push([key,chunk]);size+=chunk.length+512;
  }
  if(batch.length)await flush();
  return request('complete',{version,id});
}
