import {Deflate,constants} from 'pako';
import {streams,streamBytes,sourceLimit} from './limits.mjs';

// Each building can change without recompressing the following buildings.
// Group smaller scripts by initial to keep the number of SQL lookups low.
function* sourceBlocks(raw){
  const files=JSON.parse(raw),groups=new Map();
  for(const name of Object.keys(files).sort()){
    const field=JSON.stringify(name)+':'+JSON.stringify(files[name]);
    const bucket=field.length>=12000?name:name[0];
    if(!groups.has(bucket))groups.set(bucket,[]);
    groups.get(bucket).push(field);
  }
  let prefix='{';
  for(const group of groups.values()){
    yield prefix+group.join(',');
    prefix=',';
  }
  yield prefix==='{'?'{}':'}';
}

// Resynchronize on local byte patterns after insertions in the compiled code.
// These are compression boundaries only. SHA-256 identifies the actual bytes.
function* scriptBlocks(data){
  let start=0,h=0;
  for(let i=0;i<data.length;i++){
    h=(h<<1)+Math.imul(data[i]+1,0x9e3779b1)|0;
    const n=i+1-start;
    if(n>=131072||(n>=32768&&(h&32767)===0)){
      yield data.subarray(start,i+1);
      start=i+1;
    }
  }
  if(start<data.length)yield data.subarray(start);
}

export function pack(parts){
  if(new TextEncoder().encode(parts.src).length>sourceLimit)throw Error('Editable source exceeds 24 MB');
  return streams.map(name=>{
    const zip=new Deflate({gzip:true,level:6});
    const blocks=name==='src'?sourceBlocks(parts.src):scriptBlocks(parts[name]);
    for(const block of blocks)if(!zip.push(block,constants.Z_FULL_FLUSH))throw Error(zip.msg);
    if(!zip.push(new Uint8Array(),true)||zip.err)throw Error(zip.msg);
    if(zip.result.length>streamBytes)throw Error('Release stream too large: '+name);
    return [name,zip.result];
  });
}
