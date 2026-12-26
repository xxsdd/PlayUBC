import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import esbuild from 'esbuild';
import {geometryKeys} from './catalog.cjs';
import {compile} from './compile.mjs';

test('shared scenery remains self-contained and edits take precedence in both builds',async()=>{
  const frozen=geometryKeys();
  assert.ok(frozen.size>0);
  const modules={},names=[];
  for(const [k,p]of frozen){
    const name=k.slice(2,k.indexOf('#'));
    const text=readFileSync(new URL('../../'+p,import.meta.url),'utf8');
    const parsed=esbuild.buildSync({stdin:{contents:text},metafile:true,write:false});
    assert.deepEqual(parsed.metafile.inputs['<stdin>'].imports,[]);
    modules[name]=text.replace(/\r?\n/g,'\r\n');
    names.push(name);
  }
  modules['game.js']=names.map((n,i)=>"import * as m"+i+" from './"+n+"'; globalThis.model"+i+"=m"+i+";").join('\n');
  const all=[...frozen.keys()];
  for(const mobile of [false,true]){
    const bundle=async (sources,deps=all)=>Buffer.from(await compile(esbuild,sources,deps,mobile)).toString();
    const pinned=await bundle(modules);
    assert.ok(all.every(k=>pinned.includes(k)));
    const changed=await bundle({...modules,[names[0]]:modules[names[0]]+'\nexport const localEdit="revised-building";'});
    assert.ok(!changed.includes(all[0])&&changed.includes('revised-building'));
    assert.ok(all.slice(1).every(k=>changed.includes(k)));
    const legacy=await bundle(modules,[]);
    assert.ok(!all.some(k=>legacy.includes(k)));
    assert.ok(legacy.length>pinned.length);
  }
});
