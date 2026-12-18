const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild');
const root=path.join(__dirname,'../..');
function prepare(){
 const r=esbuild.buildSync({absWorkingDir:root,entryPoints:['game.js','cloudflare/mobile-render.js'],outdir:'temp',write:false,metafile:true,bundle:true,loader:{'.bin':'binary','.jpg':'file','.png':'file'}});
 const sources={},deps=new Set();
 for(const [file,meta] of Object.entries(r.metafile.inputs)){
  if(file.startsWith('node_modules/')||!/\.[cm]?js$/.test(file))continue;
  sources[file]=fs.readFileSync(path.join(root,file),'utf8');
  for(const {original} of meta.imports){
   if(!original.startsWith('.'))deps.add(original);
   else if(!/\.[cm]?js$/.test(original))deps.add('./'+path.posix.join(path.posix.dirname(file),original));
  }
 }
 const out=path.join(__dirname,'dist');
 fs.mkdirSync(out,{recursive:true});
 const list=[...deps].sort();
 fs.writeFileSync(path.join(out,'base.json'),JSON.stringify({sources,deps:list}));
 for(const file of ['index.html','app.js','studio.css','compile.mjs'])fs.copyFileSync(path.join(__dirname,file),path.join(out,file));
 for(const file of ['esbuild.wasm','lib/browser.min.js','LICENSE.md']){
  const source=path.join(root,'node_modules/esbuild-wasm',file);
  if(fs.existsSync(source))fs.copyFileSync(source,path.join(out,path.basename(file)));
 }
 return mobile=>{
  const entries=list.filter(name=>!mobile||!['three/webgpu','./ambient24-cells.json','./daylight-cells.json'].includes(name)).map(name=>{
   const key=JSON.stringify(name);
   return key+':require('+key+')';
  });
  return 'globalThis.__playData={'+entries.join(',')+'};';
 };
}
module.exports={prepare};
