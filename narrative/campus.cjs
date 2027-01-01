const fs=require('node:fs'),assert=require('node:assert/strict')
const read=f=>fs.readFileSync(f,'utf8')
const compiled=JSON.parse(read('dist/quests.json'))
const {Compiler}=require('inkjs/full')
for(const [name,file] of [['campus','campus_quests.ink'],['hidden','hidden.ink']]){
 const blocks=read(file).split(/(?=^=== \w+ ===)/m).filter(s=>s.trim())
 for(let block of blocks){
  const id=block.match(/^=== (\w+)/)[1]
  assert(compiled[id])
  compiled[id]=new Compiler('-> '+id+'\n'+block).Compile().ToJson()
 }
}
fs.writeFileSync('dist/game-ink.json',JSON.stringify(compiled))
const src=read('../work/game.js')
const code="import {echoes} from '../narrative/echoes.mjs';let storyTick;\n"+src.replace('const nearbyPeople=walkPeople', 'storyTick??=echoes({T,scene,student,player,landmarks,dist,canWalk,safePoint,support});storyTick(now,dt);const nearbyPeople=walkPeople')
assert(code.includes('storyTick(now,dt)'))
const {game}=require('../work/build.cjs').gameDocument(code)
fs.writeFileSync('dist/PointGrey.html',game)
console.log('Offline campus bytes',game.length)
