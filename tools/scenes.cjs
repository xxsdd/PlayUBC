const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {validateRoom,inspectGLB,openFloor,maxBytes,slug}=require('../work/scene-format.mjs');
const {sites:packSites,validLogin}=require('../work/pack-schema.mjs');
const {thresholds}=require('../work/room-sites.js');
const sites=[...new Set([...packSites,...Object.keys(thresholds)])];
const root=path.resolve(__dirname,'..'),dir=path.join(root,'scenes');
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function reachable(room){
  // Conservative breadth-first search on a 25 cm floor grid.
  const {spawn:[x,z],exit:[ex,ez,r]}=room,visited=new Set(),q=[[0,0]];
  const step=.25;
  for(let n=0;n<q.length;n++){
    const [i,j]=q[n],a=x+step*i,b=z+step*j;
    if(Math.hypot(a-ex,b-ez)<r)return;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const key=(i+dx)*4096+j+dz;
      if(visited.has(key))continue;
      if([.25,.5,.75,1].every(t=>openFloor(room,a+t*dx*step,b+t*dz*step))){
        visited.add(key);q.push([i+dx,j+dz]);
      }
    }
    if(n>85000)break;
  }
  throw Error('No clear route to the scene exit');
}
function read(id,embed=false,revision='main'){
  if(!slug(id))throw Error('Invalid scene id');
  const folder=path.join(dir,id);
  if(!fs.lstatSync(folder).isDirectory()||fs.readdirSync(folder).sort().join(',')!=='room.glb,scene.json')throw Error('Each scene contains exactly room.glb and scene.json');
  function bytes(name,max){
    const file=path.join(folder,name),stat=fs.lstatSync(file);
    if(!stat.isFile()||stat.size>max)throw Error('Invalid scene file '+name);
    return fs.readFileSync(file);
  }
  const manifest=bytes('scene.json',48000),r=validateRoom(JSON.parse(manifest),sites);
  if(r.id!==id||!validLogin(r.author))throw Error('Invalid scene identity');
  reachable(r);
  const model=bytes('room.glb',maxBytes);
  const stats=inspectGLB(model),sha256=hash(model);
  return {room:{...r,revision,sha256,...(embed?{embedded:model.toString('base64')}:{})},model,manifest,stats,stamp:hash(Buffer.concat([manifest,model]))};
}
function catalog(embed=false,revision='main',archive=false){
  const ids=archive?fs.readdirSync(dir).sort():require('./tour-rooms.json');
  const rooms=ids.map(id=>read(id,embed,revision).room);
  if(new Set(rooms.map(r=>r.site)).size!==rooms.length)throw Error('A building already has a scene. Update its existing folder instead.');
  return rooms;
}
function inject(html,rooms){
  const source=JSON.stringify(rooms).replaceAll('<','\\u003c');
  return html.replace('<head>',()=>'<head><script>globalThis.__playUBCRooms='+source+'</script>');
}
function preview(id,output){
  const pack=read(id,true);
  const js=require('../work/node_modules/esbuild').buildSync({entryPoints:[path.join(root,'work/scene-viewer.js')],write:false,bundle:true,minify:true,legalComments:'inline'}).outputFiles[0].text;
  const html='<!doctype html><html lang="en-CA"><head><meta charset="utf-8"><title>'+pack.room.title+'</title><style>body{margin:0;overflow:hidden}</style></head><body><script>'+js.replace(/<\/script/gi,'<\\/script')+'</script></body></html>';
  fs.mkdirSync(output,{recursive:true});
  const file=path.join(output,id+'.html');
  fs.writeFileSync(file,inject(html,[pack.room])+'\n<!--'+fs.readFileSync(path.join(root,'work/node_modules/three/LICENSE'),'utf8')+'-->');
  return {file,stamp:pack.stamp};
}
module.exports={catalog,read,preview,inject,reachable,root,dir,sites};
if(require.main===module){
  // In pull_request jobs HEAD is the test merge. Compare to its base parent.
  const diff=process.argv.includes('--changed')?require('node:child_process')
    .execFileSync('git',['diff','--name-only','HEAD^1','HEAD'],{cwd:root,encoding:'utf8'}).split('\n'):null;
  for(const room of catalog(false,'main',true)){
    if(diff&&!diff.some(f=>f.startsWith('scenes/'+room.id+'/')||/^work\/scene-/.test(f)))continue;
    console.log(room.id,read(room.id).stats);
    if(process.argv[2])preview(room.id,process.argv[2]);
  }
}
