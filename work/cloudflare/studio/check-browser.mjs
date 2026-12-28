// Optional end-to-end test: node cloudflare/studio/check-browser.mjs msedge [extra KiB]
// Uses the shipped editor + WASM and a temporary SQLite store. No network,
// real invitation, live revision or copy of the production database is needed.
import {chromium} from 'playwright';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {createHash,randomBytes} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {prepare} from './catalog.cjs';
import worker,{Releases} from './worker.mjs';
import {previewBytes,streamBytes} from './limits.mjs';
import {readPart} from './segments.mjs';
import {restore} from './compile.mjs';

prepare();
const extraKiB=Number(process.argv[3]??28);
const assets=['index.html','app.js','browser.min.js','compile.mjs','studio.css','base.json',
  'esbuild.wasm','gzip-worker.js','limits.mjs','upload.mjs'];
const assetURL=file=>new URL('./dist/'+file,import.meta.url);
const base=JSON.parse(readFileSync(assetURL('base.json')));
const {sources}=base;
const root='https://test.invalid',owner=randomBytes(32).toString('hex');
const db=new DatabaseSync(':memory:');
const env={OWNER_HASH:createHash('sha256').update(owner).digest('hex'),WRITE_LIMIT:{limit:async()=>({success:true})}};
const store=new Releases({storage:{sql:{exec:(s,...args)=>db.prepare(s).all(...args)}}},env);
env.STORE={get:()=>store,idFromName:id=>id};
const guest=await worker.fetch(new Request(root+'/api/invite',{method:'POST',
  headers:{Origin:root,Authorization:'Bearer '+owner,'Content-Length':'18'},body:'{"label":"sample"}'}),env);
const {key}=await guest.json();
assert.ok(key);
const browser=await chromium.launch({channel:process.argv[2]});
try{
  const p=await browser.newPage();
  let size=0,workerLoads=0,batches=0;
  await p.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url()),path=url.pathname;
    if(url.origin!==root)return route.abort();
    if(path.startsWith('/api/')){
      const body=req.postDataBuffer(),headers=await req.allHeaders();
      if(body){
        assert.ok(['/api/stage','/api/blocks','/api/complete'].includes(path));
        if(path==='/api/blocks')batches++;
        size=Math.max(size,body.length);headers['content-length']=String(body.length);
      }
      const res=await worker.fetch(new Request(url,{headers,method:req.method(),body}),env);
      return route.fulfill({status:res.status,contentType:'application/json',body:Buffer.from(await res.arrayBuffer())});
    }
    const file=path==='/'?'index.html':path.slice(1);
    if(!assets.includes(file))return route.fulfill({status:404});
    if(file==='gzip-worker.js')workerLoads++;
    // Exercise the same CSP, including WASM and dedicated workers, as Studio.
    const res=await worker.fetch(new Request(url),{ASSETS:{fetch:()=>new Response(null)}});
    return route.fulfill({path:fileURLToPath(assetURL(file)),headers:Object.fromEntries(res.headers)});
  });
  await p.goto(root+'/#'+key);
  await p.locator('#editor').waitFor();
  const extra='// '+randomBytes(extraKiB*1024).toString('base64');
  await p.locator('#upload').setInputFiles({name:'contributor.js',mimeType:'text/javascript',buffer:Buffer.from(extra)});
  await p.waitForFunction(()=>document.getElementById('files').value==='contributor.js');
  const start=Date.now();
  await p.locator('#preview').click();
  await p.locator('#play:not([hidden]),#status.error').first().waitFor({timeout:120000});
  const link=await p.locator('#play').getAttribute('href');
  assert.ok(link,await p.locator('#status').textContent());
  const id=new URL(link).searchParams.get('v');
  const row=Object.fromEntries(['src','desktop','mobile'].map(name=>[name,readPart(store,id,name)]));
  assert.deepEqual(await restore(JSON.parse(gunzipSync(row.src)),base),{...sources,'contributor.js':extra});
  assert.equal(sources['game.js'],readFileSync(new URL('../../game.js',import.meta.url),'utf8'));
  for(const part of Object.values(row))assert.ok(part.byteLength<=streamBytes);
  assert.equal(workerLoads,1);
  assert.ok(batches>=1);
  for(const target of ['desktop','mobile']){
    const res=await worker.fetch(new Request(root+'/build/'+id+'/'+target),env);
    assert.equal(res.status,200);
    const bytes=Buffer.from(await res.arrayBuffer());
    assert.ok(bytes.equals(row[target]));
    new Function(gunzipSync(bytes).toString());
  }
  assert.equal(store.head().version,0);
  // Reopen a saved revision in the browser without touching the live service.
  const published=await worker.fetch(new Request(root+'/api/publish',{method:'POST',
    headers:{Origin:root,Authorization:'Bearer '+key,'Content-Length':'64'},body:JSON.stringify({id,version:0})}),env);
  assert.equal(published.status,200);
  await p.evaluate(()=>window.onbeforeunload=null);
  await p.goto(root+'/index.html#'+key);
  await p.locator('#files').selectOption('campus-walks.js');
  assert.equal(await p.locator('#editor').inputValue(),sources['campus-walks.js'].replaceAll('\r\n','\n'));
  assert.ok(size>0&&size<=previewBytes);
  console.log('Guest browser preview OK',batches,'batches, peak',size,'bytes with',extraKiB,'KiB extra,',previewBytes-size,'remaining',
    Object.values(row).map(part=>part.byteLength),workerLoads,'worker loads,',Date.now()-start,'ms');
}finally{await browser.close();db.close()}
