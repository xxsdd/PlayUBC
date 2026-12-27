const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild');
const root=__dirname,dest=path.join(root,'..','outputs','UBC Simulator');
const ui=require('./en-CA.cjs');
function audioManifest(save=data=>'data:audio/mpeg;base64,'+data.toString('base64')){
 const audio={marks:require('./vehicle-samples.json')};
 for(const [key,file] of Object.entries({bank:'vehicle-samples',day:'campus-day',night:'campus-night',life:'campus-life',arena:'arena-sfx'})){
  audio[key]=save(fs.readFileSync(path.join(root,file+'.bin')),'bin');
 }
 return 'globalThis.__playUBCAudio='+JSON.stringify(audio).replaceAll('<','\\u003c')+';';
}
// The initial frame and loading worker run before the game bundle.
function renderTemplate(file){
 return fs.readFileSync(path.join(root,file),'utf8').replace(/\{\{(\w+)\}\}/g,(_,key)=>{
   const value=ui[key];
   if(typeof value!=='string'||/['"<>&\\\r\n]/.test(value))throw Error('Invalid template label: '+key);
   return value;
 });
}
// Use the same bundle and attribution path for release and replay verification.
function gameDocument(contents,online){
 const entry=path.join(root,'game.js');
 const input=contents===undefined?{entryPoints:[entry]}:{stdin:{contents,resolveDir:root,sourcefile:entry,loader:'js'}};
 const result=esbuild.buildSync({...input,bundle:true,write:false,platform:'browser',format:'iife',minify:true,legalComments:'inline',loader:{'.jpg':'dataurl','.png':'dataurl','.bin':'binary'},target:'es2021'});
 const bundle=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
 const surfaces=require('./read-surfaces.cjs')();
 if(!/^[a-zA-Z0-9:;,_={}./+"\[\]-]+$/.test(surfaces))throw Error('Unexpected surface data');
 // Ship the phone input adapter once in the host, outside both Studio bundles.
 const pad=esbuild.buildSync({entryPoints:[path.join(root,'touch-pad.mjs')],bundle:true,write:false,
  format:'iife',globalName:'PlayUBCTouch',target:'es2021',minify:true,loader:{'.css':'text','.svg':'text'}});
 const intro=renderTemplate('campus-intro.js')+';'+pad.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
 const html=renderTemplate('game-frame.html').replace('<!-- GAME_BUNDLE -->',()=>'<script>'+intro+'</script>'+(online?online(bundle,JSON.parse(surfaces)):'<script>'+audioManifest()+'globalThis.__ubcSurfaces23='+surfaces+';</script><script>'+bundle+'</script>'));
 const licenses=['three','suncalc'].map(p=>fs.readFileSync(path.join(root,'node_modules',p,'LICENSE'),'utf8')).join('\n\n');
 const game=html.replace('</html>','<!-- '+fs.readFileSync(path.join(root,'terrain-attribution.md'),'utf8').replace(/-->/g,'-- >')+'\n\n'+licenses.replace(/-->/g,'--&gt;')+'\n--></html>');
 if(!online){
   const scenes=require('../tools/scenes.cjs');
   return {game:scenes.inject(game,scenes.catalog(true)),html};
 }
 return {game,html};
}
module.exports={gameDocument,renderTemplate,audioManifest};
if(require.main===module){
  fs.mkdirSync(dest,{recursive:true});
  fs.copyFileSync(path.join(root,'room.py'),path.join(dest,'room.py'));
  const {game}=gameDocument();
  fs.writeFileSync(path.join(dest,'index.html'),game);
  console.log('Offline game:',dest,Buffer.byteLength(game),'bytes');
}
