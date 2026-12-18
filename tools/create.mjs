import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {addition,validate} from '../work/pack-schema.mjs';
import {positions} from './positions.mjs';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const repo='xxsdd/PlayUBC',root='https://github.com/'+repo+'.git';
const dir='outputs/creator',draft=dir+'/pack.json',snapshot=dir+'/catalog.json',stamp=dir+'/tested';
const cmd=process.argv[2];
const run=(program,args,cwd='.')=>execFileSync(program,args,{cwd,encoding:'utf8',stdio:['ignore','pipe','inherit'],timeout:120000}).trim();
const gh=(...args)=>run('gh',args);
const read=name=>JSON.parse(fs.readFileSync(name,'utf8'));
const save=(name,obj)=>fs.writeFileSync(name,JSON.stringify(obj,null,2)+'\n');
function scratch(fn){
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'playubc-pack-'));
  try{
    const git=(...args)=>run('git',args,tmp);
    git('init','-q');
    git('fetch','--quiet','--depth=1',root,'refs/heads/community');
    const before=validate(JSON.parse(git('show','FETCH_HEAD:catalog.json')));
    return fn(before,git,tmp);
  }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
function preview(all,p){
  const {gameDocument}=createRequire(import.meta.url)('../work/build.cjs');
  const {game}=gameDocument();
  const html=game.replace('<head>','<head><script>globalThis.__playUBCCommunity='+JSON.stringify(all).replaceAll('<','\\u003c')+'</script>');
  if(html===game)throw Error('Missing document head');
  const file=path.resolve(dir,'index.html');
  fs.writeFileSync(file,html);
  fs.writeFileSync(stamp,digest(p));
  console.log(pathToFileURL(file).href+'?creation='+p.id);
}
function digest(p){return createHash('sha256').update(JSON.stringify(p)).digest('hex')}
function submit(p){
  if(!process.argv.includes('--confirm'))throw Error('Ask the creator to approve this preview, then pass --confirm.');
  if(!fs.existsSync(stamp)||fs.readFileSync(stamp,'utf8')!==digest(p))throw Error('Preview the current draft first.');
  const login=gh('api','user','--jq','.login');
  let target=repo;
  if(login!=='xxsdd'){
    const own=login+'/PlayUBC';
    const check=()=>JSON.parse(gh('api','repos/'+own,'--jq','{name:.full_name,parent:.parent.full_name}'));
    let fork;
    try{fork=check()}catch{
      gh('api','repos/'+repo+'/forks','-X','POST','--silent');
      for(let i=0;i<10&&!fork;i++){
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,1500);
        try{fork=check()}catch{}
      }
    }
    if(fork?.parent!==repo||fork.name!==own)throw Error('Check your GitHub fork of '+repo);
    target=own;
  }
  return scratch((before,git,tmp)=>{
    // The form is local until confirmation. Replace the placeholder with the authenticated login.
    const after=[...before,{...p,author:login}];
    addition(before,after,login);positions(after);
    const branch='creator/'+p.id+'-'+Date.now();
    git('checkout','-q','-b',branch,'FETCH_HEAD');
    fs.writeFileSync(path.join(tmp,'catalog.json'),JSON.stringify(after)+'\n');
    git('add','catalog.json');
    const uid=gh('api','user','--jq','.id');
    git('-c','user.name='+login,'-c','user.email='+uid+'+'+login+'@users.noreply.github.com','commit','-qm','Add '+p.id);
    git('-c','credential.helper=','-c','credential.helper=!gh auth git-credential','push','https://github.com/'+target+'.git','HEAD:refs/heads/'+branch);
    const result=gh('api','repos/'+repo+'/pulls','-f','base=community','-f','head='+login+':'+branch,
      '-f','title=Add '+p.id+' at '+p.site,'-f','body=Creator approved the local preview. Validate this data-only addition.','--jq','.html_url');
    console.log('Submitted for checks',result);
    console.log('After merge and cache refresh: https://playubc.com/?creation='+p.id,'https://playubc.com/contributors/'+login);
  });
}
function main(){
  fs.mkdirSync(dir,{recursive:true});
  if(cmd==='setup'){
    scratch(before=>save(snapshot,before));
    if(!fs.existsSync(draft))save(draft,{id:'campus-'+Date.now().toString(36),author:'local',site:'AMS Student Nest',kind:'cat',color:'ginger',offset:[-3,0],parts:[]});
    console.log('Edit',draft,'then run npm run preview');return;
  }
  const p=read(draft),before=read(snapshot),all=[...before,p];
  addition(before,all,'local');
  console.log('Location verified',positions(all).at(-1));
  if(cmd==='preview')preview(all,p);
  if(cmd==='contribute')submit(p);
}
try{main()}catch(err){console.error(err.message.slice(0,500));process.exitCode=1}
