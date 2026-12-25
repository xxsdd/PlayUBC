// Most model data is XYZ triplets or triangle indices. Delta code the three
// lanes independently and group equal-significance bytes before gzip. All
// arithmetic wraps at 32 bits, including for headers and IEEE float bits.
// No vertex quantization or change to the model reader is involved.
export function packModel(bytes){
  const words=bytes.length/4;
  if(!Number.isInteger(words))throw Error('Unaligned campus model');
  const src=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const packed=new Uint8Array(bytes.length);
  let j=0;
  for(let axis=0;axis<3;axis++){
    const n=Math.ceil((words-axis)/3);
    let previous=0;
    for(let i=axis;i<words;i+=3){
      const value=src.getUint32(i*4,true),delta=value-previous;
      previous=value;
      packed[j]=delta;packed[j+n]=delta>>>8;
      packed[j+2*n]=delta>>>16;packed[j+3*n]=delta>>>24;
      j++;
    }
    j+=3*n;
  }
  return packed;
}

export function unpackModel(packed){
  const words=packed.length/4;
  if(!Number.isInteger(words))throw Error('Unaligned campus model');
  const dst=new DataView(new ArrayBuffer(packed.length));
  let j=0;
  for(let axis=0;axis<3;axis++){
    const n=Math.ceil((words-axis)/3);
    let value=0;
    for(let i=axis;i<words;i+=3){
      const delta=packed[j]|packed[j+n]<<8|packed[j+2*n]<<16|packed[j+3*n]<<24;
      value=(value+delta)>>>0;
      dst.setUint32(i*4,value,true);
      j++;
    }
    j+=3*n;
  }
  return new Uint8Array(dst.buffer);
}
