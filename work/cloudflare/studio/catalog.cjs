const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild');
const root=path.join(__dirname,'../..');
// Keep the shipped versions stable for links to earlier Studio builds.
// Working copies in work/ and every editable source snapshot remain complete.
function geometryKeys(){
 const pinned=new Map();
 for(const folder of ['geometry-v1','geometry-v2'])for(const file of fs.readdirSync(path.join(__dirname,folder)).sort()){
  if(!/^[a-z-]+\.js$/.test(file))continue;
  const rel='./cloudflare/studio/'+folder+'/'+file;
  const source=fs.readFileSync(path.join(root,rel),'utf8').replaceAll('\r\n','\n');
  const id=require('node:crypto').createHash('sha256').update(source).digest('hex');
  pinned.set('./'+file+'#'+id,rel);
 }
 return pinned;
}
function prepare(){
 const r=esbuild.buildSync({absWorkingDir:root,entryPoints:['game.js','cloudflare/mobile-render.js','mobile-room.js'],outdir:'temp',write:false,metafile:true,bundle:true,loader:{'.bin':'binary','.jpg':'file','.png':'file'}});
 const sources={},deps=new Set();
 for(const [file,meta] of Object.entries(r.metafile.inputs)){
  // Linked checkouts can resolve shared dependencies outside the worktree.
  if(file.startsWith('../')||file.split('/').includes('node_modules')||!/\.[cm]?js$/.test(file))continue;
  sources[file]=fs.readFileSync(path.join(root,file),'utf8');
  // Three add-ons live alongside Three in the packaged vendor table. Keep
  // their tiny re-export module editable instead of sending the loaders
  // three times in every Studio snapshot (source, desktop and mobile).
  if(file==='scene-registry.js'){
   const rooms=require('../../../tools/scenes.cjs').catalog(false,process.env.GITHUB_SHA||'main');
   sources[file]='export const scenes='+JSON.stringify(rooms).replaceAll('<','\\u003c')+';';
  }
  for(const {original} of meta.imports){
   if(!original.startsWith('.'))deps.add(original);
   else if(!/\.[cm]?js$/.test(original))deps.add('./'+path.posix.join(path.posix.dirname(file),original));
  }
 }
 const out=path.join(__dirname,'dist');
 fs.mkdirSync(out,{recursive:true});
 const pinned=geometryKeys();
 const list=[...deps,...pinned.keys()].sort();
 // Historical modules need their exact source even after a newer revision ships.
 const archive={};
 for(const [key,rel] of pinned){
  const text=fs.readFileSync(path.join(root,rel),'utf8').replaceAll('\r\n','\n');
  if(sources[path.basename(rel)]?.replaceAll('\r\n','\n')!==text)archive[key]=text;
 }
 fs.writeFileSync(path.join(out,'base.json'),JSON.stringify({sources,deps:list,archive}));
 for(const file of ['index.html','app.js','studio.css','compile.mjs','limits.mjs','upload.mjs'])fs.copyFileSync(path.join(__dirname,file),path.join(out,file));
 // Keep the synchronous catalog API. Browser WASM bundling uses an async plugin.
 esbuild.buildSync({entryPoints:[path.join(__dirname,'gzip-worker.js')],outfile:path.join(out,'gzip-worker.js'),
   bundle:true,minify:true,platform:'browser',legalComments:'inline'});
 fs.copyFileSync(path.join(root,'node_modules/pako/LICENSE'),path.join(out,'pako-LICENSE.txt'));
 for(const file of ['esbuild.wasm','lib/browser.min.js','LICENSE.md']){
  const source=path.join(root,'node_modules/esbuild-wasm',file);
  if(fs.existsSync(source))fs.copyFileSync(source,path.join(out,path.basename(file)));
 }
 return mobile=>{
  const entries=list.filter(name=>!mobile||!['three/webgpu','./ambient24-cells.json','./daylight-cells.json'].includes(name)).map(name=>{
   const key=JSON.stringify(name);
   return key+':require('+JSON.stringify(pinned.get(name)??name)+')';
  });
  return 'globalThis.__playData={'+entries.join(',')+'};';
 };
}
module.exports={prepare,geometryKeys};
