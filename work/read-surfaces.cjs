const fs=require('node:fs'), path=require('node:path');

// Keep every texture individually replaceable in Git. Both targets consume the
// same manifest. The offline target embeds bytes, the web target hashes them.
module.exports=function readSurfaces(){
  const dir=path.join(__dirname,'materials');
  const data=JSON.parse(fs.readFileSync(path.join(dir,'index.json'),'utf8'));
  for(const entry of Object.values(data))for(const tier of [512,2048]){
    entry[tier]=entry[tier].map(name=>{
      if(!/^[a-z0-9_-]+\.(webp|jpeg|png)$/i.test(name))throw Error('Unexpected texture filename');
      const bytes=fs.readFileSync(path.join(dir,name));
      return 'data:image/'+path.extname(name).slice(1)+';base64,'+bytes.toString('base64');
    });
  }
  return JSON.stringify(data);
};
