const fs=require('node:fs'),path=require('node:path');
const out=path.join(__dirname,'dist');
const pkg=path.dirname(require.resolve('@gfx/zopfli/package.json'));
require('esbuild').build({
  entryPoints:[path.join(__dirname,'gzip-worker.js')],outfile:path.join(out,'gzip-worker.js'),
  bundle:true,minify:true,platform:'browser',external:['fs','path'],
  banner:{js:'/* @gfx/zopfli, Copyright 2017 FUJI Goro. Adapted for workers. See zopfli-LICENSE.txt */'},
  plugins:[{name:'zopfli-worker',setup(build){
    // 1.0.15 exports the Emscripten module only in its Node branch. Expose
    // the same instance in a worker so the ready callback drains its queue.
    build.onLoad({filter:/[\\/]libzopfli\.js$/},({path:file})=>({
      contents:fs.readFileSync(file,'utf8')+'\nmodule.exports=Module;',
      resolveDir:path.dirname(file)
    }));
  }}]
}).then(()=>fs.copyFileSync(path.join(pkg,'LICENSE.md'),path.join(out,'zopfli-LICENSE.txt')));
