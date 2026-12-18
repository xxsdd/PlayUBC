// This module runs on main in the privileged reviewer. No contributor imports.
const repo='xxsdd/PlayUBC';
const sha=s=>typeof s==='string'&&/^[0-9a-f]{40}$/.test(s);
const room=/^scenes\/([a-z][a-z0-9-]{2,39})\/(room\.glb|scene\.json)$/;
function scope(files){
  if(!files.length||files.length>30||new Set(files).size!==files.length)return null;
  const id=files[0].match(room)?.[1];
  if(id&&files.every(f=>f.match(room)?.[1]===id))return 'room';
  if(files.every(f=>/^work\/[a-zA-Z0-9_-]+\.js$/.test(f)&&
    !['work/campus-intro.js','work/scene-loader.js','work/scene-registry.js'].includes(f)))return 'game';
  return null;
}
function eligible({run,pr,permission,commit,files,main}){
  const login=pr?.user?.login,head=pr?.head;
  return !!(login&&pr.user.type==='User'&&pr.state==='open'&&!pr.draft&&
    pr.base?.repo?.full_name===repo&&pr.base.ref==='main'&&pr.base.sha===main&&
    head?.repo?.full_name===repo&&sha(head.sha)&&sha(main)&&head.sha!==main&&
    head.ref?.startsWith('publish/'+login+'/')&&/^[a-z0-9-]{3,70}$/.test(head.ref.split('/').slice(2).join('/'))&&
    run.event==='pull_request'&&run.conclusion==='success'&&run.path==='.github/workflows/check.yml'&&
    run.head_repository?.full_name===repo&&run.head_branch===head.ref&&run.head_sha===head.sha&&
    run.actor?.login===login&&run.triggering_actor?.login===login&&
    ['write','admin'].includes(permission.permission)&&permission.user?.login===login&&
    pr.commits===1&&commit.sha===head.sha&&commit.parents?.length===1&&commit.parents[0].sha===main&&
    files.length===pr.changed_files&&files.every(f=>['modified','added'].includes(f.status)&&!f.previous_filename)&&
    scope(files.map(f=>f.filename)));
}
module.exports={repo,scope,eligible,sha};
