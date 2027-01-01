const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {Compiler,Story}=require('inkjs/full');
const compile=source=>new Compiler(source).Compile().ToJson();
const main=compile(fs.readFileSync('main.ink','utf8'));
const quests=JSON.parse(fs.readFileSync('campus_quests.json','utf8'));
const rules=JSON.parse(fs.readFileSync('world-rules.json','utf8'));
const source=fs.readFileSync('campus_quests.ink','utf8')+'\n'+fs.readFileSync('hidden.ink','utf8');
const entries=[...quests,...rules.hidden];
assert.equal(new Set(entries.map(q=>q.id)).size,58);
const compiled={main};
for(const q of entries) compiled[q.id]=compile('-> '+q.id+'\n'+source);
function traverse(json,limit=1000){let paths=0;const tags=new Set();function visit(state,depth){assert(depth<100);if(paths>=limit)return;const s=new Story(json);if(state)s.state.LoadJson(state);while(s.canContinue){s.Continue();for(const t of s.currentTags)tags.add(t)}if(!s.currentChoices.length){paths++;return}const saved=s.state.ToJson();for(const c of s.currentChoices){const next=new Story(json);next.state.LoadJson(saved);next.ChooseChoiceIndex(c.index);visit(next.state.ToJson(),depth+1)}}visit(null,0);return {paths,tags:[...tags]}}
const result=traverse(main,1000);for(const e of ['public','private','future'])assert(result.tags.includes('ENDING: '+e),e);
for(const q of entries){const r=traverse(compiled[q.id]);assert(r.tags.includes('QUEST_COMPLETE: '+q.id),q.id);if(!q.id.startsWith('hidden_'))assert(r.tags.includes('QUEST_DEFER: '+q.id),q.id)}
const root=path.dirname(require.resolve('inkjs'));const candidates=[path.join(root,'ink.js'),path.join(root,'dist','ink.js'),path.join(root,'../dist/ink.js'),require.resolve('inkjs')];let runtime;
for(const f of candidates){if(!fs.existsSync(f))continue;const code=fs.readFileSync(f,'utf8');const ctx={console};ctx.window=ctx;ctx.self=ctx;try{vm.runInNewContext(code,ctx);if(ctx.inkjs?.Story){runtime=code;break}}catch{}}
assert(runtime,'No browser-compatible Ink runtime found');
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/story.json',main);fs.writeFileSync('dist/quests.json',JSON.stringify(compiled));fs.copyFileSync('world-rules.json','dist/world-rules.json');
const html=fs.readFileSync('preview.template.html','utf8').replace('/*RUNTIME*/',()=>runtime.replace(/<\/script/gi,'<\\/script')).replace('/*STORY*/',()=>JSON.stringify({compiled,entries,rules}).replace(/</g,'\\u003c'));fs.writeFileSync('dist/index.html',html);console.log({mainSamplePaths:result.paths,mainEndings:result.tags.filter(t=>t.startsWith('ENDING:')),campusQuests:quests.length,hiddenEvents:rules.hidden.length,browserRuntime:true});
