const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const {gameDocument,renderTemplate,audioManifest}=require('../build.cjs');
const dest=path.join(__dirname,'public');
const assets=path.join(dest,'game');
fs.mkdirSync(assets,{recursive:true});
const keep=new Set();
function save(data,ext){
  const hash=crypto.createHash('sha256').update(data).digest('hex').slice(0,24);
  const file=hash+'.'+ext;
  keep.add(file);
  fs.writeFileSync(path.join(assets,file),data);
  return '/game/'+file;
}
// Keep binary assets out of the mobile JS parser. No base64 copies or
// inline campus-sized text nodes need to coexist with the geometry.
async function mobileBundle(entry){
  const models=new Set();
  const result=await require('esbuild').build({
    ...(entry?{stdin:{contents:entry,resolveDir:path.join(__dirname,'..')}}:{entryPoints:[path.join(__dirname,'../game.js')]}),bundle:true,write:false,
    platform:'browser',format:'iife',minify:true,target:'es2021',legalComments:'inline',
    plugins:[{name:'mobile-assets',setup(build){
      build.onResolve({filter:/^\.\/(atlas-output|finish-render)\.js$/},()=>({path:path.join(__dirname,'mobile-render.js')}));
      build.onLoad({filter:/\.(bin|jpg|png)$/},({path:file})=>{
        const ext=path.extname(file).slice(1);
        let data=fs.readFileSync(file);
        if(ext==='bin'){
          const key=save(data,ext);
          models.add(key);
          return {contents:'export default globalThis.__ubcModels['+JSON.stringify(key)+']'};
        }
        // Four-channel scan atlases are unpacked at their manifest dimensions.
        if(data.length>200000&&!path.basename(file).startsWith('scan-')){
          const cap=path.basename(file)==='ground.jpg'?2048:1024;
          const {execFileSync}=require('node:child_process');
          data=execFileSync('ffmpeg',['-v','error','-i',file,'-vf',
            "scale='min("+cap+",iw)':'min("+cap+",ih)':force_original_aspect_ratio=decrease",
            '-frames:v','1','-f','image2pipe','-vcodec',ext==='jpg'?'mjpeg':'png','-'],
            {windowsHide:true,maxBuffer:16*1024*1024});
        }
        return {contents:save(data,ext),loader:'text'};
      });
    }}]
  });
  const source=result.outputFiles[0].contents;
  console.log('mobile JS',source.length,'bytes,',models.size,'external models');
  return {entry:save(source,'js'),models:[...models].sort()};
}
function online(bundle,surfaces,mobile,studio){
  for(const info of Object.values(surfaces)){
    for(const tier of [512,2048]){
      info[tier]=info[tier].map(uri=>{
        const i=uri.indexOf(',');
        const type=uri.slice(0,i).match(/^data:image\/(webp|jpeg|png);base64$/);
        if(!type)throw Error(uri.slice(0,36));
        return save(Buffer.from(uri.slice(i+1),'base64'),type[1]);
      });
    }
  }
  const chunks=pack(bundle);
  const boot=renderTemplate('cloudflare/boot.js');
  const rooms=require('../../tools/scenes.cjs').catalog(false,process.env.GITHUB_SHA||'main');
  return '<script>'+audioManifest(save)+'globalThis.__playUBCRooms='+JSON.stringify(rooms).replaceAll('<','\\u003c')+';globalThis.__ubcSurfaces23='+JSON.stringify(surfaces)+';('+boot+')('+JSON.stringify(chunks)+','+JSON.stringify(mobile)+','+JSON.stringify(studio)+')</script>';
}
function pack(bundle){
  const payload=zlib.gzipSync(Buffer.from(bundle),{level:6});
  const chunks=[],step=6*1024*1024;
  for(let i=0;i<payload.length;i+=step)chunks.push(save(payload.subarray(i,i+step),'bin'));
  console.log('compressed JS',payload.length,'bytes',chunks.length,'chunks');
  return chunks;
}
async function build(){
const mobile=await mobileBundle();
const catalog=require('./studio/catalog.cjs').prepare();
const studio={mobile:await mobileBundle(catalog(true))};
gameDocument(catalog(false),bundle=>{studio.parts=pack(bundle);return '';});
fs.mkdirSync(path.join(dest,'create'),{recursive:true});
fs.copyFileSync(path.join(__dirname,'../../docs/create.html'),path.join(dest,'create/index.html'));
fs.cpSync(path.join(__dirname,'guide'),path.join(dest,'places'),{recursive:true});
const {game}=gameDocument(undefined,(bundle,surfaces)=>online(bundle,surfaces,mobile,studio));
// Keep the texture and JS downloads off the Functions request budget. An
// explicit 404 prevents missing asset URLs from falling back to the game.
fs.writeFileSync(path.join(dest,'_routes.json'),JSON.stringify({version:1,include:['/*'],exclude:['/game/*','/create','/create/*']}));
fs.writeFileSync(path.join(dest,'404.html'),'');
fs.writeFileSync(path.join(dest,'index.html'),game.replace('<html ','<html data-live-room '));
fs.writeFileSync(path.join(dest,'_headers'),'/game/*\n  Cache-Control: public, max-age=31536000, immutable\n/\n  Cache-Control: no-cache\n');
fs.appendFileSync(path.join(dest,'_headers'),"/places/*\n  Cache-Control: no-cache\n  Content-Security-Policy: default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'none'\n  X-Content-Type-Options: nosniff\n");
function pruneGenerated(dir){
  for(const file of fs.readdirSync(dir)){
    if(!keep.has(file)&&/^[a-f0-9]{24}\.(bin|webp|jpeg|jpg|png|js)$/.test(file))fs.unlinkSync(path.join(dir,file));
  }
}
pruneGenerated(assets);
console.log('index',Buffer.byteLength(game),'bytes',keep.size,'assets');
const trials=path.join(__dirname,'trials/public');
fs.mkdirSync(trials,{recursive:true});
fs.cpSync(assets,path.join(trials,'game'),{recursive:true});
pruneGenerated(path.join(trials,'game'));
fs.writeFileSync(path.join(trials,'index.html'),game.replace('<html ','<html data-trial '));
fs.writeFileSync(path.join(trials,'404.html'),'Unavailable');
fs.writeFileSync(path.join(trials,'_headers'),"/*\n  X-Robots-Tag: noindex\n  Referrer-Policy: no-referrer\n  Content-Security-Policy: default-src 'self' blob: data:; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' blob: data:; worker-src blob:; form-action 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'\n");
}
build().catch(e=>{console.error(e);process.exitCode=1});
