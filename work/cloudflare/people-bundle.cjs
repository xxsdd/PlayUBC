// Keep all original rigs, UVs and authored LODs. The player (ma) always
// keeps its full body. Only the five other detailed bodies stream.
function splitPeople(data,save){
  const base=4+data.readUInt32LE();
  const meta=JSON.parse(data.toString('utf8',4,base));
  const parts=[[],[]],sizes=[0,0],later={};
  if(!meta.looks.ma?.hi)throw Error('Unknown player outfit');
  function append([start,count,tail,size],tier){
    const end=tail+size*2;
    if(tail!==start+count*meta.stride||base+end>data.length)throw Error('Unexpected people layout');
    const at=sizes[tier];
    parts[tier].push(data.subarray(base+start,base+end));
    sizes[tier]+=end-start;
    return [at,count,at+tail-start,size];
  }
  for(const [look,body] of Object.entries(meta.looks)){
    body.lo=append(body.lo,0);
    if(look==='ma')body.hi=append(body.hi,0);
    else{
      later[look]=append(body.hi,1);
      body.hi=body.lo;
    }
  }
  meta.detail={url:save(Buffer.concat(parts[1])),length:sizes[1],looks:later};
  const header=Buffer.from(JSON.stringify(meta)),prefix=Buffer.alloc(4);
  prefix.writeUInt32LE(header.length);
  return Buffer.concat([prefix,header,...parts[0]]);
}
module.exports={splitPeople};
