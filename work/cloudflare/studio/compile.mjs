export async function compile(esbuild,sources,deps,mobile){
  const external=new Set(deps);
  // Only self-contained geometry with the same source as the packaged
  // version can be shared. A local edit always compiles from its own text.
  const shared=new Map();
  for(const spec of deps){
    const hit=/^\.\/([a-z-]+\.js)#([a-f0-9]{64})$/.exec(spec);
    if(!hit||typeof sources[hit[1]]!=='string'||!globalThis.crypto?.subtle)continue;
    const bytes=new TextEncoder().encode(sources[hit[1]].replaceAll('\r\n','\n'));
    const sum=await crypto.subtle.digest('SHA-256',bytes);
    const hex=Array.from(new Uint8Array(sum),v=>v.toString(16).padStart(2,'0')).join('');
    if(hex===hit[2])shared.set(hit[1],spec);
  }
  const result=await esbuild.build({entryPoints:['game.js'],write:false,bundle:true,
    platform:'browser',format:'iife',target:'es2021',minify:true,legalComments:'inline',
    // Older desktop catalogs expose raw binary views. Mark those as default
    // exports before esbuild's CJS interop enumerates every byte as a property.
    banner:{js:'(()=>{const require=name=>{const v=globalThis.__playData[name];return ArrayBuffer.isView(v)?{__esModule:true,default:v}:v};'},
    footer:{js:'})();'},
    plugins:[{name:'virtual-campus',setup(build){
      build.onResolve({filter:/.*/},args=>{
        let key=args.kind==='entry-point'?'game.js':args.path;
        if(args.kind!=='entry-point'&&key.startsWith('.')){
          const bits=args.importer.split('/').slice(0,-1);
          for(const part of key.split('/')){
            if(part==='..')bits.pop();
            else if(part!=='.')bits.push(part);
          }
          key=bits.join('/');
          if(shared.has(key))return {path:shared.get(key),external:true};
          if(external.has('./'+key))return {path:'./'+key,external:true,sideEffects:false};
        }
        if(external.has(key)){
          if(mobile&&key==='three/webgpu')throw Error('WebGPU is unavailable on the mobile renderer.');
          return {path:key,external:true};
        }
        if(mobile&&(key==='atlas-output.js'||key==='finish-render.js'))key='cloudflare/mobile-render.js';
        if(!Object.hasOwn(sources,key))throw Error('Unknown game module: '+key);
        return {path:key,namespace:'campus'};
      });
      build.onLoad({filter:/.*/,namespace:'campus'},({path})=>({contents:sources[path],loader:'js'}));
    }}]});
  return result.outputFiles[0].contents;
}
