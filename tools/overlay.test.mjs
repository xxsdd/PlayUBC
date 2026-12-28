import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync,mkdirSync,unlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {overlay} from './overlay.cjs';

test('overlay keeps newer files and refuses conflicts without altering the checkout',()=>{
  const cwd=mkdtempSync(join(tmpdir(),'campus-test-'));
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
  const save=(name,data)=>writeFileSync(join(cwd,name),data);
  const commit=()=>{git('add','.');git('-c','user.name=test','-c','user.email=test@example.org','commit','-qm','fixture');return git('rev-parse','HEAD')};
  try{
    git('init','-q');mkdirSync(join(cwd,'work'));
    save('work/old.js','old');save('work/a.js','one');const base=commit();
    save('work/a.js','two');save('work/b.js','extra');unlinkSync(join(cwd,'work/old.js'));
    const branch=commit();
    git('checkout','--detach','-q',base);save('work/new.js','new');const head=commit();
    const tree=overlay(cwd,head,base,branch);
    assert.equal(git('show',tree+':work/a.js'),'two');
    assert.equal(git('show',tree+':work/b.js'),'extra');
    assert.equal(git('show',tree+':work/old.js'),'old');
    assert.equal(git('show',tree+':work/new.js'),'new');
    assert.equal(git('status','--porcelain'),'');
    save('work/a.js','other');
    assert.throws(()=>overlay(cwd,head,base,branch),/clean/);
    const newer=commit();
    assert.throws(()=>overlay(cwd,newer,base,branch),/Reconcile/);
  }finally{rmSync(cwd,{recursive:true,force:true})}
});
