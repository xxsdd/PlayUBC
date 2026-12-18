// Runs in the unprivileged Check job, after the Studio bundle is built.
const {execFileSync}=require('node:child_process');
const {readFileSync}=require('node:fs');
const {scope}=require('./publish-policy.cjs');
const {resolve}=require('node:path');

async function check(){
  const files=execFileSync('git',['diff','--name-only','--no-renames','HEAD^1','HEAD'],{
    cwd:resolve(__dirname,'..'),encoding:'utf8'}).trim().split('\n');
  const kind=scope(files);
  if(!kind)throw Error('This change needs a normal reviewed branch.');
  const {deps,sources}=JSON.parse(readFileSync(resolve(__dirname,'../work/cloudflare/studio/dist/base.json')));
  if(kind==='game')for(const file of files){
    if(!Object.hasOwn(sources,file.slice(5)))throw Error('Connect the browser module to the game before publishing: '+file);
  }
  const base=await fetch('https://playubc-studio.packaging-team.workers.dev/base.json',{
    signal:AbortSignal.timeout(30000),redirect:'error'
  });
  if(!base.ok)throw Error('Could not verify Studio dependencies.');
  if(JSON.stringify(deps)!==JSON.stringify((await base.json()).deps))
    throw Error('The vendor bundle changed. Ask the owner for a packaged build.');
}
check().catch(e=>{console.error(e.message);process.exitCode=1});
