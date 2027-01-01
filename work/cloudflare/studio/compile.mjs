async function geometryKey(name,text){
  const bytes=new TextEncoder().encode(text.replaceAll('\r\n','\n'));
  const sum=await crypto.subtle.digest('SHA-256',bytes);
  return './'+name+'#'+Array.from(new Uint8Array(sum),v=>v.toString(16).padStart(2,'0')).join('');
}

async function sharedGeometry(sources,deps){
  // Only self-contained geometry with the same source as the packaged
  // version can be shared. A local edit always compiles from its own text.
  const shared=new Map();
  for(const spec of deps){
    const hit=/^\.\/([a-z-]+\.js)#([a-f0-9]{64})$/.exec(spec);
    if(!hit||typeof sources[hit[1]]!=='string'||!globalThis.crypto?.subtle)continue;
    if(await geometryKey(hit[1],sources[hit[1]])===spec)shared.set(hit[1],spec);
  }
  return shared;
}

export async function snapshot(sources,deps){
  const files={...sources};
  for(const [name,geometry] of await sharedGeometry(sources,deps)){
    if(!sources[name].includes('\r'))files[name]={geometry};
  }
  return JSON.stringify(files);
}

export async function restore(snapshot,base){
  const files={...snapshot};
  for(const [name,item] of Object.entries(files)){
    if(typeof item==='string')continue;
    const key=item?.geometry;
    const text=base.archive?.[key]??base.sources[name];
    if(typeof key!=='string'||!key.startsWith('./'+name+'#')||!base.deps.includes(key)||
       typeof text!=='string'||await geometryKey(name,text)!==key)
      throw Error('Missing or invalid packaged geometry: '+name);
    files[name]=text.replaceAll('\r\n','\n');
  }
  return files;
}

export async function compile(esbuild,sources,deps,mobile){
  const external=new Set(deps);
  const shared=await sharedGeometry(sources,deps);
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
        // Earlier snapshots lack mobile-room.js and retain their own imports.
        if(mobile&&Object.hasOwn(sources,'mobile-room.js')&&/^room-(details|surfaces|life)\.js$/.test(key))key='mobile-room.js';
        if(!Object.hasOwn(sources,key))throw Error('Unknown game module: '+key);
        return {path:key,namespace:'campus'};
      });
      build.onLoad({filter:/.*/,namespace:'campus'},({path})=>({contents:sources[path],loader:'js'}));
    }}]});
  return result.outputFiles[0].contents;
}
