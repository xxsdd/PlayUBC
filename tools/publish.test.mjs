import {test} from 'node:test';
import assert from 'node:assert/strict';
import {scope,repo,eligible} from './publish-policy.cjs';

function example(){
  const login='writer',main='1'.repeat(40),head='2'.repeat(40);
  const project={full_name:repo},branch='publish/writer/abc123';
  return {main,pr:{user:{type:'User',login},draft:false,state:'open',commits:1,changed_files:1,
    head:{ref:branch,sha:head,repo:project},base:{ref:'main',sha:main,repo:project}},
    run:{head_branch:branch,head_repository:project,head_sha:head,actor:{login},triggering_actor:{login},
      path:'.github/workflows/check.yml',event:'pull_request',conclusion:'success'},
    permission:{permission:'write',user:{login}},commit:{sha:head,parents:[{sha:main}]},
    files:[{filename:'work/game.js',status:'modified'}]};
}
test('invited writer can publish game modules or a single room',()=>{
  const event=example();
  assert.equal(eligible(event),true);
  event.files=[{filename:'scenes/piano/scene.json',status:'added'},{filename:'scenes/piano/room.glb',status:'added'}];
  event.pr.changed_files=2;
  assert.equal(eligible(event),true);
  assert.equal(scope(['work/game.js','work/new-file.js']),'game');
});
test('uninvited, forked, stale, retargeted or unverified work requires review',()=>{
  for(const edit of [
    x=>x.permission.permission='read',x=>x.permission.permission='none',x=>x.permission.user.login='another',
    x=>x.run.head_repository={full_name:'other/PlayUBC'},x=>x.pr.head.repo={full_name:'other/PlayUBC'},
    x=>x.pr.head.ref='publish/another/example',x=>x.run.actor.login='another',x=>x.run.triggering_actor.login='another',
    x=>x.run.path='.github/workflows/other.yml',x=>x.run.conclusion='failure',x=>x.run.event='push',
    x=>x.pr.head.sha='3'.repeat(40),x=>x.commit.parents[0].sha='0'.repeat(40),
    x=>x.pr.base.ref='community',x=>x.pr.changed_files=2,x=>x.pr.state='closed',
    x=>x.pr.draft=true,x=>x.pr.commits=2,x=>x.files[0].previous_filename='work/game.js',
    x=>x.files[0].status='removed',x=>x.files[0].filename='.github/workflows/check.yml'
  ]){
    const e=example();edit(e);
    assert.equal(eligible(e),false,String(edit));
  }
});
test('infrastructure, mixed patches, generated sources and unsupported paths never qualify',()=>{
  for(const f of ['.github/CODEOWNERS','work/cloudflare/studio/release.mjs','work/build.cjs',
   'work/campus-intro.js','work/scene-registry.js','work/scene-loader.js','scenes/../room.glb',
   'work/pack-schema.mjs','tools/ship.cjs','work/package.json','.env','work/game.js\n']){
    assert.equal(scope([f]),null,f);
  }
  assert.equal(scope(['work/game.js','scenes/piano/scene.json']),null);
  assert.equal(scope(['scenes/piano/scene.json','scenes/garden/room.glb']),null);
  assert.equal(scope([]),null);
});
