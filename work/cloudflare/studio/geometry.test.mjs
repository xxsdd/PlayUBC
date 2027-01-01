import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import esbuild from 'esbuild';
import {geometryKeys} from './catalog.cjs';
import {compile,snapshot,restore} from './compile.mjs';

test('only new mobile bundles omit desktop-only room generators',async()=>{
  const sources={'game.js':`
    import {addRoomDetails} from './room-details.js';
    import {addRoomSurfaces} from './room-surfaces.js';
    import {roomLife} from './room-life.js';
    addRoomDetails();addRoomSurfaces();globalThis.people=roomLife();
  `,'room-details.js':'export function addRoomDetails(){globalThis.model="detail-model"}',
    'room-surfaces.js':'export function addRoomSurfaces(){globalThis.pattern="texture-baker"}',
    'room-life.js':'export function roomLife(){return "room-visitors"}'};
  const stub=readFileSync(new URL('../../mobile-room.js',import.meta.url),'utf8');
  for(const [mobile,current] of [[false,true],[true,true],[true,false]]){
    const modules=current?{...sources,'mobile-room.js':stub}:sources;
    const code=new TextDecoder().decode(await compile(esbuild,modules,[],mobile));
    for(const token of ['detail-model','texture-baker','room-visitors'])
      assert.equal(code.includes(token),!mobile||!current,token);
  }
});

test('shared scenery remains self-contained and edits take precedence in both builds',async()=>{
  const frozen=geometryKeys();
  assert.ok(frozen.size>0);
  const modules={},archive={},latest=new Map();
  for(const [k,p]of frozen){
    const name=k.slice(2,k.indexOf('#'));
    const text=readFileSync(new URL('../../'+p,import.meta.url),'utf8');
    const parsed=esbuild.buildSync({stdin:{contents:text},metafile:true,write:false});
    assert.deepEqual(parsed.metafile.inputs['<stdin>'].imports,[]);
    if(latest.has(name))archive[latest.get(name)]=modules[name];
    latest.set(name,k);
    modules[name]=text.replace(/\r?\n/g,'\r\n');
  }
  const names=Object.keys(modules);
  modules['game.js']=names.map((n,i)=>"import * as m"+i+" from './"+n+"'; globalThis.model"+i+"=m"+i+";").join('\n');
  const all=[...frozen.keys()];
  const current=all.filter(k=>!(k in archive));
  const base={sources:modules,deps:all,archive};
  const lf=Object.fromEntries(Object.entries(modules).map(([k,v])=>[k,v.replaceAll('\r\n','\n')]));
  const saved=JSON.parse(await snapshot(lf,all));
  assert.equal(saved['campus-walks.js'].geometry,current.find(k=>k.startsWith('./campus-walks.js#')));
  assert.deepEqual(await restore(saved,base),lf);
  assert.deepEqual(await restore(modules,base),modules);
  const first='campus-walks.js',old=Object.keys(archive).find(k=>k.startsWith('./'+first+'#'));
  assert.equal((await restore({[first]:{geometry:old}},base))[first],archive[old].replaceAll('\r\n','\n'));
  await assert.rejects(restore({[first]:{geometry:old}},{...base,archive:{}}),/invalid packaged/);
  await assert.rejects(restore({'game.js':{geometry:old}},base),/invalid packaged/);
  const custom={[first]:lf[first]+'// local edit'};
  assert.deepEqual(JSON.parse(await snapshot(custom,all)),custom);
  for(const mobile of [false,true]){
    const bundle=async (sources,deps=all)=>Buffer.from(await compile(esbuild,sources,deps,mobile)).toString();
    const pinned=await bundle(modules);
    assert.ok(all.every(k=>pinned.includes(k)===current.includes(k)));
    const prior=await bundle({...modules,[first]:archive[old]});
    assert.ok(prior.includes(old));
    const changed=await bundle({...modules,[first]:modules[first]+'\nexport const localEdit="revised-building";'});
    assert.ok(!changed.includes(old)&&changed.includes('revised-building'));
    assert.ok(current.every(k=>changed.includes(k)===!k.startsWith('./'+first+'#')));
    const legacy=await bundle(modules,[]);
    assert.ok(!all.some(k=>legacy.includes(k)));
    assert.ok(legacy.length>pinned.length);
  }
});
