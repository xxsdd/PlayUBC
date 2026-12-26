import {bundleBudget,partBytes} from './limits.mjs';

// Both publishers send the exact same three gzip streams. Only retry parts
// while necessary, with the editable source first (usually the largest).
export async function pack(parts,gzip,tighten){
  const packed=[];
  let total=0;
  for(const [name,data] of Object.entries(parts)){
    const bytes=await gzip(data);
    total+=bytes.byteLength;
    packed.push([name,bytes]);
  }
  for(const part of packed){
    const [name,bytes]=part;
    if(total<=bundleBudget&&bytes.byteLength<=partBytes)continue;
    const small=await tighten(parts[name]);
    if(small.byteLength<bytes.byteLength){
      total-=bytes.byteLength-small.byteLength;
      part[1]=small;
    }
    if(part[1].byteLength>partBytes)throw Error('Release part too large: '+name);
  }
  if(total>bundleBudget)throw Error('Combined Studio upload exceeds the request budget');
  return packed;
}
