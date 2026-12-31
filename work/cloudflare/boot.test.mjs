import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {deflateSync,gzipSync,gunzipSync} from 'node:zlib';
import * as three from 'three';
import esbuild from 'esbuild';
import {gameBundle} from './build.cjs';
import {compile} from './studio/compile.mjs';

const read=name=>readFileSync(new URL(name,import.meta.url));

test('a Studio overlay never enumerates model bytes on older desktop catalogs',async()=>{
  const src=await compile(esbuild,{
    'game.js':'import data from "./mesh.bin"; globalThis.result=data;'
  },['./mesh.bin'],false);
  const bytes=Uint8Array.of(12,34);
  for(const model of [bytes,{__esModule:true,default:bytes}]){
    const context=createContext({__playData:{'./mesh.bin':model}});
    runInContext(`const names=Object.getOwnPropertyNames;
      Object.getOwnPropertyNames=x=>{
        if(ArrayBuffer.isView(x))throw Error("Unexpected per-byte enumeration");
        return names(x);
      };`,context);
    runInContext(Buffer.from(src).toString(),context);
    assert.equal(context.result,bytes);
  }
});

test('light probes reuse adjacent tiles, retry missing cells and ignore stale teleports',async()=>{
  const overlay=await compile(esbuild,{
    'game.js':'import {probeGrid} from "./atlas-stream.js"; globalThis.grid=probeGrid();',
    'atlas-stream.js':read('../atlas-stream.js').toString()
  },['three','./daylight-cells.json','./ambient24-cells.json'],false);
  const urls={},requests=[],tile=deflateSync(Buffer.alloc(64*64*4,123));
  for(let i=0;i<5;i++)urls[i+',0']='/game/'+String(i).padStart(24,'0')+'.bin';
  let time=0,resume;
  const context=createContext({
    __playData:{three,'./daylight-cells.json':urls,'./ambient24-cells.json':{}},
    Response,DecompressionStream,AbortSignal,performance:{now:()=>time},
    fetch:async path=>{
      requests.push(path);
      if(path===urls['0,0'])await new Promise(ok=>{resume=ok});
      if(path===urls['2,0']&&!time)return new Response(null,{status:503});
      return new Response(tile);
    }
  });
  runInContext(Buffer.from(overlay).toString(),context);
  const {grid}=context;
  const first=grid.update({x:0,z:0});
  await grid.update({x:256,z:0});
  assert.deepEqual(requests,Object.values(urls).slice(0,4));
  resume();await first;
  assert.deepEqual(grid.origin.toArray(),[128,-128,1]);
  const center=4*(192*64+64);
  assert.equal(grid.texture.image.data[center],255);
  assert.equal(grid.update({x:256,z:0}),undefined);
  time=16000;
  await grid.update({x:256,z:0});
  assert.equal(requests.length,5);
  assert.equal(requests.at(-1),urls['2,0']);
  assert.equal(grid.texture.image.data[center],123);
});

test('the minified Studio reader advertises support for streamed probe cells',async()=>{
  const overlay=await compile(esbuild,{
    'game.js':'import {probeGrid} from "./atlas-stream.js";globalThis.grid=probeGrid;',
    'atlas-stream.js':read('../atlas-stream.js').toString()
  },['three','./daylight-cells.json','./ambient24-cells.json'],false);
  assert.ok(Buffer.from(overlay).includes('/*! playubc-probe-urls-v1 */'));
});

test('Studio assets preserve module shape and exact model, image and probe bytes',async()=>{
  const files=new Map();
  const write=(data,ext)=>{
    const path='/game/'+String(files.size).padStart(24,'0')+'.'+ext;
    files.set(path,data);
    return path;
  };
  const source=`globalThis.__playData={
    "./inlet.bin":require("./inlet.bin"),
    "./east-model.bin":require("./east-model.bin"),
    "./site-surfaces.bin":require("./site-surfaces.bin"),
    "./mainmall-model.bin":require("./mainmall-model.bin"),
    "./buchanan-model.bin":require("./buchanan-model.bin"),
    "./library-model.bin":require("./library-model.bin"),
    "./scan-road.jpg":require("./scan-road.jpg"),
    "./daylight-cells.json":require("./daylight-cells.json")
  };`;
  for(const mobile of [false,true]){
    const {entry,models}=await gameBundle(source,mobile,write);
    assert.equal(models.size,6);
    const context={__ubcModels:{}};
    for(const path of models)context.__ubcModels[path]=new Uint8Array(gunzipSync(files.get(path)));
    runInContext(gunzipSync(files.get(entry)).toString(),createContext(context));
    const data=context.__playData,model=data['./inlet.bin'],cells=data['./daylight-cells.json'];
    assert.equal(model.__esModule,true);
    assert.ok(model.default instanceof Uint8Array);
    assert.ok(read('../inlet.bin').equals(model.default));
    assert.ok(read('../site-surfaces.bin').equals(data['./site-surfaces.bin'].default));
    for(const id of ['east','mainmall','buchanan','library']){
      const name=id+'-model.bin';
      assert.ok(read('../'+name).equals(data['./'+name].default),name);
    }
    assert.ok(read('../scan-road.jpg').equals(files.get(data['./scan-road.jpg'])));
    if(mobile){
      assert.equal(Object.keys(cells).length,0);
      continue;
    }
    const original=JSON.parse(read('../daylight-cells.json'));
    assert.deepEqual(Object.keys(cells),Object.keys(original));
    for(const [key,path] of Object.entries(cells)){
      assert.match(path,/^\/game\/[0-9a-f]{24}\.bin$/);
      assert.ok(files.get(path).equals(Buffer.from(original[key],'base64')));
    }
  }
});

async function boot({mobile=false,trial=false,legacy=false,outage=false,people=false}={}){
  const calls=[],progress=[],id='00000000-0000-0000-0000-000000000012';
  const bundle=name=>({
    models:[name+'.mesh'],studio:name+'.studio',entry:name+'.entry',ground:[],
    ...(people?{people:{base:name+'.mesh',legacy:'original.mesh'}}:{}),
    legacyCells:{'./daylight-cells.json':'legacy.cells'}
  });
  const dataset={};
  const context=createContext({
    URLSearchParams,Response,DecompressionStream,AbortSignal,Uint8Array,CustomEvent,setTimeout,
    location:{search:trial?'?v='+id:''},navigator:{userAgent:mobile?'iPhone':'Desktop'},
    matchMedia:()=>({matches:false}),
    document:{
      documentElement:{hasAttribute:key=>trial&&key==='data-trial',dataset},
      querySelector:()=>({dispatchEvent:event=>progress.push(event.detail[0])}),
      createElement:()=>({remove(){}}),
      head:{appendChild:script=>runInContext(script.textContent,context)}
    },
    fetch:async path=>{
      calls.push(path);
      if(path==='/build/live'){
        if(outage)throw Error('offline');
        return Response.json({id,community:'test'});
      }
      if(path.endsWith('.mesh'))return new Response(gzipSync(Buffer.from([path==='original.mesh'?89:42])));
      if(path==='legacy.cells')return new Response(gzipSync('{"0,0":"inline"}'));
      if(path.startsWith('/build/'))return new Response(gzipSync(
        (people?'/* campus-people.bin */'+(legacy?'':'/*! playubc-people-stream-v1 */'):'')+
        (legacy?'':'/*! playubc-probe-urls-v1 */')+'globalThis.probe=__playData["./daylight-cells.json"]["0,0"]'
      ));
      return new Response(gzipSync('globalThis.byte=Object.values(__ubcModels)[0][0];globalThis.__playData={"./daylight-cells.json":{"0,0":"URL"}}'));
    }
  });
  await runInContext('('+read('boot.js')+')',context)(bundle('desktop'),bundle('mobile'));
  assert.equal(context.byte,people&&legacy&&!outage?89:42);
  assert.equal('__ubcModels' in context,false);
  assert.equal(progress.at(-1),13);
  assert.equal(dataset.release,outage?undefined:id);
  return {context,calls};
}

test('previous Studio builds get full outfits while streaming and packaged builds use the compact pack',async()=>{
  for(const options of [{legacy:true},{},{legacy:true,outage:true},{mobile:true,trial:true}]){
    const {calls}=await boot({...options,people:true});
    assert.equal(calls.includes('original.mesh'),!!options.legacy&&!options.outage);
  }
});

test('fetch shared models alongside the release lookup and download old grids only for old overlays',async()=>{
  const live=await boot();
  assert.deepEqual(live.calls.slice(0,2),['/build/live','desktop.mesh']);
  assert.equal(live.context.__playUBCCommunity,'test');
  assert.equal(live.context.probe,'URL');
  assert.ok(!live.calls.includes('legacy.cells'));
  const older=await boot({legacy:true});
  assert.equal(older.context.probe,'inline');
  assert.ok(older.calls.includes('legacy.cells'));
});

test('mobile trial skips live and desktop grids, offline pointer falls back to the packaged entry',async()=>{
  const phone=await boot({mobile:true,trial:true,legacy:true});
  assert.equal(phone.context.__ubcMobile,true);
  assert.ok(phone.calls.includes('mobile.studio'));
  assert.ok(phone.calls.includes('mobile.mesh'));
  assert.ok(!phone.calls.includes('/build/live')&&!phone.calls.includes('legacy.cells'));
  const fallback=await boot({outage:true});
  assert.deepEqual(fallback.calls,['/build/live','desktop.mesh','desktop.entry']);
  assert.equal(fallback.context.probe,undefined);
});
