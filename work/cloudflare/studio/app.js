import {compile,snapshot,restore} from './compile.mjs';
import {pack} from './pack.mjs';
const $=id=>document.getElementById(id);
const key=location.hash.slice(1);
history.replaceState(null,'','/');
let base,files,state,active,previewId,busy=false,dirty=false,initialized;
function status(message,bad=false){
  $('status').className=bad?'error':'';
  $('status').textContent=message;
}
async function request(path,data){
  const headers={Authorization:'Bearer '+key};
  const form=data instanceof FormData;
  if(data&&!form)headers['Content-Type']='application/json';
  const r=await fetch('/api/'+path,{headers,method:data?'POST':'GET',body:data?(form?data:JSON.stringify(data)):undefined});
  if(!r.ok)throw Error((await r.json()).error||'Request failed.');
  if(path.startsWith('source/'))return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();
  return r.json();
}
async function run(fn){
  if(busy)return;
  busy=true;
  $('studio').inert=true;
  try{await fn()}catch(e){status(e.message.slice(0,700),true)}
  finally{busy=false;$('studio').inert=false}
}
function resetPreview(){
  previewId=null;
  $('play').hidden=true;
  $('play').removeAttribute('href');
  $('publish').disabled=true;
}
function update(){
  files[active]=$('editor').value;
  dirty=true;
  resetPreview();
  status('Unpublished edits · Build a preview when ready.');
}
function select(name){
  active=name;
  $('files').replaceChildren(...Object.keys(files).sort().map(p=>new Option(p,p)));
  $('files').value=name;
  $('editor').value=files[name];
}
const valid=name=>/^(cloudflare\/)?[a-zA-Z0-9_-]+\.[cm]?js$/.test(name);
function action(parent,text,label,fn){
  const row=document.createElement('div');
  row.className='row';
  row.textContent=text;
  if(fn){
    const button=document.createElement('button');
    button.textContent=label;
    button.onclick=()=>run(fn);
    row.append(button);
  }
  $(parent).append(row);
}
function render(){
  $('version').textContent='Live v'+state.head.version;
  $('history').replaceChildren();
  $('invites').replaceChildren();
  for(const r of [...state.history,{version:0,author:'Packaged game'}]){
    const current=r.version===state.head.version;
    action('history','v'+r.version+' · '+r.author+(r.at?' · '+new Date(r.at).toLocaleString():'')+(current?' · Live':''),'Restore',!current&&state.owner?async()=>{
      if(!confirm('Publish v'+r.version+' again and discard local edits?'))return;
      await request('restore',{version:state.head.version,revision:r.version});
      await load();
      status('Restored. Refresh the live game to see the change.');
    }:null);
  }
  $('admin').hidden=!state.owner;
  for(const item of state.invites||[])action('invites',item.label+' · '+item.id.slice(0,8),'Revoke',async()=>{
    if(!confirm('Disable this link for everyone who has it?'))return;
    await request('revoke',{id:item.id});
    $('link').hidden=true;
    $('link').value='';
    state.invites=state.invites.filter(i=>i.id!==item.id);
    render();status('Link disabled.');
  });
}
async function load(){
  if(!/^[a-f0-9]{64}$/.test(key))throw Error('Open the private invitation from the owner to start editing.');
  state=await request('state');
  // The owner must be able to revoke or roll back even if a bad snapshot
  // cannot be read. Do not run submitted code on the editor origin.
  if(state.owner){
    render();
    $('studio').hidden=false;
  }
  try{
    base??=await (await fetch('/base.json')).json();
    files=state.head.id?await restore(await request('source/'+state.head.id),base):{...base.sources};
    if(!files||typeof files['game.js']!=='string'||Object.entries(files).some(([n,v])=>!valid(n)||typeof v!=='string'))throw Error('Invalid snapshot.');
  }catch(err){
    if(!state.owner)throw err;
    for(const el of document.querySelectorAll('#studio > :not(details)'))el.hidden=true;
    throw Error('The live source is unavailable. Use Release history to restore a working version.');
  }
  for(const el of document.querySelectorAll('#studio > :not(details)'))el.hidden=false;
  resetPreview();dirty=false;
  select('game.js');render();
  $('studio').hidden=false;
  status('Connected · Changes stay in this tab until you publish. Reopen your private link to sign in again.');
}
$('editor').oninput=update;
$('files').onchange=e=>select(e.target.value);
$('add').onclick=()=>{
  const name=prompt('New module filename','feature.js');
  if(!name)return;
  if(!valid(name)||Object.hasOwn(files,name))return status('Choose a new .js filename without spaces.',true);
  files[name]='';select(name);update();
};
$('import').onclick=()=>$('upload').click();
$('upload').onchange=()=>run(async()=>{
  const items=[...$('upload').files];$('upload').value='';
  const changes={};
  for(const f of items){
    const path=Object.keys(files).find(p=>p.endsWith('/'+f.name))||f.name;
    if(!valid(path)||f.size>600000)throw Error('Choose browser game modules under 600 KB each.');
    changes[path]=await f.text();
  }
  Object.assign(files,changes);select(Object.keys(changes)[0]||active);update();
});
$('export').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(files)],{type:'application/json'}));
  a.download='playubc-v'+state.head.version+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
async function gzip(data){
  return new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
}
async function packPreview(parts){
  // Load the slower WASM encoder only when native gzip will not fit.
  let worker;
  try{
    return await pack(parts,gzip,raw=>new Promise((resolve,reject)=>{
      worker??=new Worker('/gzip-worker.js');
      const timer=setTimeout(()=>reject(Error('Compression timed out.')),120000);
      worker.onmessage=({data})=>{
        clearTimeout(timer);
        if(data.error)reject(Error(data.error));
        else resolve(data.bytes);
      };
      worker.onerror=worker.onmessageerror=event=>{
        clearTimeout(timer);
        reject(Error(event.message||'Compression failed.'));
      };
      worker.postMessage(raw);
    }));
  }finally{worker?.terminate()}
}
$('preview').onclick=()=>run(async()=>{
  status('Building desktop and mobile previews…');
  initialized??=window.esbuild.initialize({wasmURL:'/esbuild.wasm'});
  await initialized;
  const data=new FormData();
  data.set('version',state.head.version);
  const parts={src:await snapshot(files,base.deps)};
  for(const target of ['desktop','mobile'])parts[target]=await compile(window.esbuild,files,base.deps,target==='mobile');
  for(const [name,bytes] of await packPreview(parts))data.set(name,new Blob([bytes]));
  const result=await request('preview',data);
  previewId=result.id;
  $('play').href='https://playubc-trials.pages.dev/?v='+previewId;
  $('play').hidden=false;
  $('publish').disabled=false;
  status('Preview ready · Open Play & share to test your build. The live game is unchanged.');
});
$('publish').onclick=()=>run(async()=>{
  if(!previewId||!confirm('Publish this build to everyone at playubc.com now?'))return;
  const result=await request('publish',{id:previewId,version:state.head.version});
  state.head=result;state.history.unshift(result);dirty=false;resetPreview();render();
  status('Published v'+result.version+' · Reload playubc.com to play.');
});
$('invite').onclick=()=>run(async()=>{
  const label=prompt('Private label for this invitation. Use a nickname.');
  if(!label)return;
  const result=await request('invite',{label});
  $('link').value=location.origin+'/#'+result.key;
  $('link').hidden=false;
  $('link').select();
  state.invites.push({id:result.id,label});render();
  status('Copy this private link now. It will not be shown again.');
});
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=true}};
run(load);
