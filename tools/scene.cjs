const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {pathToFileURL}=require('node:url');
const {root,dir,read,catalog,preview,sites}=require('./scenes.cjs');
const {slug}=require('../work/scene-format.mjs');
const {starter}=require('./scene-starter.cjs');
const repo='xxsdd/PlayUBC',output=path.join(root,'outputs/scenes');
const [cmd,id,site]=process.argv.slice(2);
const run=(name,args,cwd=root)=>execFileSync(name,args,{cwd,encoding:'utf8',timeout:180000,stdio:['ignore','pipe','pipe']}).trim();
const gh=(...args)=>run('gh',args);
const confirmed=()=>{if(!process.argv.includes('--confirm'))throw Error('Public action. Ask the creator first, then add --confirm.')};
function issue(title){
  return JSON.parse(gh('issue','list','--repo',repo,'--state','open','--limit','100','--json','title,url'))
    .find(i=>i.title===title);
}
async function fork(login){
  if(login==='xxsdd')return repo;
  const own=login+'/PlayUBC';
  const check=()=>JSON.parse(gh('api','repos/'+own,'--jq','{name:.full_name,parent:.parent.full_name}'));
  let found;
  try{found=check()}catch{
    gh('api','repos/'+repo+'/forks','-X','POST','--silent');
    for(let i=0;i<12&&!found;i++){
      await new Promise(resolve=>setTimeout(resolve,1500));
      try{found=check()}catch{}
    }
  }
  if(found?.parent!==repo||found.name!==own)throw Error('Check your fork of '+repo);
  return own;
}
async function submit(pack){
  confirmed();
  if(!fs.existsSync(path.join(output,id+'.sha256'))||fs.readFileSync(path.join(output,id+'.sha256'),'utf8')!==pack.stamp)
    throw Error('Preview this exact version before submitting.');
  if(pack.model.equals(await starter()))throw Error('Replace the starter model before submitting.');
  const login=gh('api','user','--jq','.login'),uid=gh('api','user','--jq','.id');
  const folder='scenes/'+id,tmp=fs.mkdtempSync(path.join(os.tmpdir(),'playubc-scene-'));
  try{
    const git=(...args)=>run('git',args,tmp);
    git('init','-q');
    git('remote','add','origin','https://github.com/'+repo+'.git');
    git('fetch','--quiet','--depth=1','--filter=blob:none','origin','refs/heads/main');
    if(!git('ls-tree','FETCH_HEAD','--','tools/scene.cjs'))throw Error('Wait for scene support on main before submitting.');
    const old=git('ls-tree','FETCH_HEAD','--',folder);
    if(old!==run('git',['ls-tree','HEAD','--',folder]))throw Error('The scene changed upstream. Refresh and preview again.');
    if(!old&&pack.room.author!==login)throw Error('Set author to '+login+' in scene.json and preview again.');
    git('update-ref','HEAD','FETCH_HEAD');
    git('read-tree','HEAD');
    fs.mkdirSync(path.join(tmp,folder),{recursive:true});
    fs.writeFileSync(path.join(tmp,folder,'scene.json'),pack.manifest);
    fs.writeFileSync(path.join(tmp,folder,'room.glb'),pack.model);
    git('-c','core.autocrlf=false','add','-f','--',folder+'/scene.json',folder+'/room.glb');
    const files=git('diff','--cached','--name-only').split('\n');
    if(!files.every(f=>[folder+'/scene.json',folder+'/room.glb'].includes(f)))throw Error('No scene changes or unexpected files.');
    const title='Scene: '+pack.room.title;
    if(gh('api','repos/'+repo,'--jq','.permissions.push')==='true'&&!process.argv.includes('--review')){
      await require('./ship.cjs').ship(tmp,title);
      return;
    }
    const target=await fork(login),branch='scene/'+id+'-'+Date.now().toString(36);
    git('-c','user.name='+login,'-c','user.email='+uid+'+'+login+'@users.noreply.github.com','commit','-qm',title);
    git('-c','credential.helper=','-c','credential.helper=!gh auth git-credential','push','https://github.com/'+target+'.git','HEAD:refs/heads/'+branch);
    console.log('Pushed',target,branch);
    console.log(gh('api','repos/'+repo+'/pulls','-f','base=main','-f','head='+login+':'+branch,
      '-f','title='+title,'-f','body='+pack.room.site+' · @'+login+'\n\nReview the scene artifact or run `npm run scene -- preview '+id+'` and `npm run scene -- campus '+id+'`.','--jq','.html_url'));
  }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
async function main(){
  if(cmd==='list'){
    const rooms=catalog(false,'main',true);
    for(const s of sites)console.log(s,'·',rooms.find(r=>r.site===s)?.id??'no room in checkout');
    return;
  }
  if(!slug(id))throw Error('Use npm run scene -- list, or new|claim|check|preview|campus|submit <lowercase-id>');
  if(cmd==='new'||cmd==='claim'){
    if(!sites.includes(site))throw Error('Pass the quoted building name from list after the id.');
    const existing=catalog(false,'main',true).find(r=>r.site===site||r.id===id);
    if(existing)throw Error('Existing room: '+existing.id+'. Edit it or choose another location.');
    if(cmd==='claim'){
      confirmed();
      const title='[Scene] '+site;
      console.log(issue(title)?.url??gh('issue','create','--repo',repo,'--title',title,'--body','I am working on '+id+' at '+site+'. Please coordinate changes here.'));
      return;
    }
    const model=await starter(),folder=path.join(dir,id);
    const room={id,title:site,site,author:'local',credits:'PlayUBC starter. Replace with model and material credits.',
      bounds:[-4.6,-5.6,4.6,5.6],spawn:[0,3.6,Math.PI,0],exit:[0,5.2,.65],solids:[[-3.25,-2.25,-.75,.25],[.75,-2.25,3.25,.25]]};
    fs.mkdirSync(folder);
    fs.writeFileSync(path.join(folder,'scene.json'),JSON.stringify(room,null,2)+'\n');
    fs.writeFileSync(path.join(folder,'room.glb'),model);
    console.log(folder);return;
  }
  const pack=read(id);
  console.log(id,pack.stats,pack.model.length,'bytes');
  if(cmd==='check'){catalog(false,'main',true);return}
  if(cmd==='preview'){
    const result=preview(id,output);
    fs.writeFileSync(path.join(output,id+'.sha256'),result.stamp);
    console.log(pathToFileURL(result.file).href);return;
  }
  if(cmd==='campus'){
    execFileSync(process.execPath,['work/build.cjs'],{cwd:root,stdio:'inherit'});
    console.log(pathToFileURL(path.join(root,'outputs/UBC Simulator/index.html')).href+'?door='+id);return;
  }
  if(cmd==='submit'){catalog(false,'main',true);return submit(pack)}
  throw Error('Unknown scene command.');
}
main().catch(error=>{console.error((error.stderr||error.message).slice(0,500));process.exitCode=1});
