const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const {gameDocument,renderTemplate,audioManifest}=require('../build.cjs');
const dest=path.join(__dirname,'public');
const assets=path.join(dest,'game');
const keep=new Set();
function save(data,ext){
  const hash=crypto.createHash('sha256').update(data).digest('hex').slice(0,24);
  const file=hash+'.'+ext;
  if(!keep.has(file)){
    fs.writeFileSync(path.join(assets,file),data);
    keep.add(file);
  }
  return '/game/'+file;
}
// Content-addressed files shared by the fallback and Studio boot paths.
// The JS parser never has to handle base64 meshes, textures or probe grids.
function compressed(data,write=save){
  return write(zlib.gzipSync(data,{level:9}),'bin');
}
async function gameBundle(entry,light,write=save){
  const {packModel,packSurface}=await import('./model-planes.mjs');
  const models=new Set(),ground=new Set();
  let people;
  const result=await require('esbuild').build({
    ...(entry?{stdin:{contents:entry,resolveDir:path.join(__dirname,'..')}}:{entryPoints:[path.join(__dirname,'../game.js')]}),bundle:true,write:false,
    platform:'browser',format:'iife',minify:true,target:'es2021',legalComments:'inline',
    plugins:[{name:'campus-assets',setup(build){
      if(light)build.onResolve({filter:/^\.\/(atlas-output|finish-render)\.js$/},()=>({path:path.join(__dirname,'mobile-render.js')}));
      if(light)build.onResolve({filter:/^\.\/room-(details|surfaces|life)\.js$/},()=>({path:path.join(__dirname,'../mobile-room.js')}));
      build.onLoad({filter:/(ambient24|daylight)-cells\.json$/},({path:file})=>{
        // Mobile uses streamTrim from the same module but never calls probeGrid.
        if(light)return {contents:'{}',loader:'json'};
        // Probe cells are already deflated. Keep their existing binary format
        // and request only the 3x3 neighbourhood used by atlas-stream.js.
        const cells=JSON.parse(fs.readFileSync(file,'utf8'));
        for(const key of Object.keys(cells))cells[key]=write(Buffer.from(cells[key],'base64'),'bin');
        // require(json) must still produce the raw object in the Studio catalog.
        return {contents:'module.exports='+JSON.stringify(cells)};
      });
      build.onLoad({filter:/\.(bin|jpg|png)$/},({path:file})=>{
        const ext=path.extname(file).slice(1);
        let data=fs.readFileSync(file);
        if(ext==='bin'){
          const outfit=path.basename(file)==='campus-people.bin';
          if(outfit){
            people={legacy:compressed(data,write)};
            data=require('./people-bundle.cjs').splitPeople(data,part=>compressed(part,write));
          }
          const planes=file.endsWith('-model.bin')&&data.length%4===0;
          const street=path.basename(file)==='site-surfaces.bin';
          const key=compressed(planes?packModel(data):street?packSurface(data):data,write);
          if(outfit)people.base=key;
          models.add(key);
          // Preserve the ESM wrapper. A raw CommonJS Uint8Array makes Studio's
          // interop helper enumerate millions of individual byte offsets.
          const view='globalThis.__ubcModels['+JSON.stringify(key)+']';
          if(planes||street){
            const read=planes?'unpackModel':'unpackSurface';
            return {resolveDir:__dirname,contents:
              'import {'+read+'} from "./model-planes.mjs"; export default '+read+'('+view+')'};
          }
          return {contents:'export default '+view};
        }
        // Four-channel scan atlases are unpacked at their manifest dimensions.
        // Budget decoded texels rather than the compressed JPEG size. Keep
        // measurement rasters, packed scan data and desktop masters intact.
        const name=path.basename(file);
        const bay=/^bay-(glow-)?[0-5]\.jpg$/.test(name);
        const mask=name==='turf-mask.png'||name==='paving-mask.png';
        if(light&&(bay||mask||name==='ground.jpg'||name==='campus-habitat.png'||data.length>200000&&!name.startsWith('scan-'))){
          const cap=bay?512:1024;
          const flags=name==='campus-habitat.png'?':flags=neighbor':'';
          const {execFileSync}=require('node:child_process');
          data=execFileSync('ffmpeg',['-v','error','-i',file,'-vf',
            "scale='min("+cap+",iw)':'min("+cap+",ih)':force_original_aspect_ratio=decrease"+flags,
            '-frames:v','1','-f','image2pipe','-vcodec',ext==='jpg'?'mjpeg':'png','-'],
            {windowsHide:true,maxBuffer:16*1024*1024});
        }
        // This is the photographic underlay, not a measurement mask.
        // Keep the full 3600 x 4563 grid and upload it only once. A late
        // switch from a low-res texture can hitch during the first walk.
        let format=ext;
        if(!light&&name==='ground.jpg'){
          const webp=require('node:child_process').execFileSync('ffmpeg',[
            '-v','error','-i',file,'-frames:v','1','-c:v','libwebp','-quality','86',
            '-compression_level','5','-f','webp','-'
          ],{windowsHide:true,maxBuffer:16*1024*1024});
          if(webp.length<data.length){data=webp;format='webp'}
        }
        const url=write(data,format);
        // Hide the large first-walk uploads behind campus construction. These
        // exact URLs are always used by the first desktop scene. Phones keep
        // their shorter preload list so images don't compete with the models.
        if(['ground.jpg','turf-mask.png','paving-mask.png'].includes(name)||
           !light&&['campus-canopies.png','campus-people.jpg','glass-heights.png','fir-silhouette.png',
             'fir-bough.png','campus-leafy-twig.png','campus-occlusion.png'].includes(name))ground.add(url);
        return {contents:url,loader:'text'};
      });
    }}]
  });
  const source=result.outputFiles[0].contents;
  console.log(light?'mobile':'desktop',entry?'Studio':'fallback','JS',source.length,'bytes,',models.size,'models');
  return {entry:compressed(source,write),models,ground,people};
}
async function manifest(catalog,light){
  const base=await gameBundle(null,light),studio=await gameBundle(catalog(light),light);
  const models=[...new Set([...base.models,...studio.models])].sort();
  const legacyCells={};
  if(!light)for(const file of ['ambient24-cells.json','daylight-cells.json']){
    legacyCells['./'+file]=compressed(fs.readFileSync(path.join(__dirname,'..',file)));
  }
  return {entry:base.entry,studio:studio.entry,models,people:studio.people,legacyCells,ground:[...base.ground].sort()};
}
// The Studio catalog can change without a Pages deploy. Only an exact model
// digest can select a local copy, even if a contributor reused a room ID.
function roomPacks(rooms,write=save,mobile=false){
  const packs={};
  for(const {id,sha256} of rooms){
    const data=fs.readFileSync(path.join(__dirname,'../../scenes',id,'room.glb'));
    if(crypto.createHash('sha256').update(data).digest('hex')!==sha256)throw Error('Room changed during build: '+id);
    if(mobile){
      const phone=require('../../tools/pack-mobile-room.cjs').packMobileRoom(data);
      packs[sha256]=[compressed(phone,write),phone.length,crypto.createHash('sha256').update(phone).digest('hex')];
    }else packs[sha256]=[compressed(data,write),data.length];
  }
  return packs;
}
function online(surfaces,desktop,mobile){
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
  const boot=renderTemplate('cloudflare/boot.js');
  const rooms=require('../../tools/scenes.cjs').catalog(false,process.env.GITHUB_SHA||'main');
  return '<script>'+audioManifest(save)+'globalThis.__ubcRoomPacks='+JSON.stringify(roomPacks(rooms))+';globalThis.__ubcMobileRoomPacks='+JSON.stringify(roomPacks(rooms,save,true))+';globalThis.__playUBCRooms='+JSON.stringify(rooms).replaceAll('<','\\u003c')+';globalThis.__ubcSurfaces23='+JSON.stringify(surfaces)+';('+boot+')('+JSON.stringify(desktop)+','+JSON.stringify(mobile)+')</script>';
}
// Keep the offline sheet self-contained, but serve it once by content hash
// on Pages. It is requested only when the touch adapter paints an icon.
function externalizeTouchArt(html,write=save){
  return html.replace(/(--moon-sheet:\s*url\()data:image\/webp;base64,([A-Za-z0-9+/=]+)\)/g,
    (_,start,data)=>start+write(Buffer.from(data,'base64'),'webp')+')');
}
async function build(){
fs.mkdirSync(assets,{recursive:true});
const catalog=require('./studio/catalog.cjs').prepare();
const desktop=await manifest(catalog,false),mobile=await manifest(catalog,true);
fs.mkdirSync(path.join(dest,'create'),{recursive:true});
fs.copyFileSync(path.join(__dirname,'../../docs/create.html'),path.join(dest,'create/index.html'));
fs.cpSync(path.join(__dirname,'guide'),path.join(dest,'places'),{recursive:true});
const {game:documentHTML}=gameDocument('',(_,surfaces)=>online(surfaces,desktop,mobile));
const game=externalizeTouchArt(documentHTML);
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
module.exports={gameBundle,externalizeTouchArt,roomPacks};
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1});
