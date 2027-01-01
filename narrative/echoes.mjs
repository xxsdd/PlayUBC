import {theatre} from './theatre.mjs'
import portrait from './portrait.mjs'
import {james} from './james.mjs'
import {route} from '../narrative/route.mjs'
import {Story} from '../narrative/node_modules/inkjs'
import rules from '../narrative/world-rules.json'
import entries from '../narrative/campus_quests.json'
import profiles from '../narrative/art/cast.json'
import scripts from '../narrative/dist/game-ink.json'
export function echoes({T,scene,student,player,landmarks,dist,canWalk,safePoint,support}){
 const host=document.createElement('div')
 host.id='echoes';document.body.append(host)
 const ui=host.attachShadow({mode:'open'})
 ui.innerHTML='<style>:host{position:fixed;right:12px;top:18%;z-index:8000;color:#fcf5e3;font:15px/1.45 system-ui;max-width:min(360px,92vw)}article{background:#102830f5;border-radius:15px;padding:15px;max-height:58vh;overflow:auto}button,select{max-width:100%;background:#173e44;color:white;padding:9px;border:1px solid #71979b;border-radius:9px;margin:3px;cursor:pointer}small{color:#ffd484}p{white-space:pre-line}</style><button id="toggle">Journal</button><article hidden><small>POINT GREY  /  2027</small><h3>Echoes of Point Grey</h3><select></select><p></p><section></section><small id="state"></small></article>'
 const get=x=>ui.querySelector(x),panel=get('article'),select=get('select'),log=get('p'),buttons=get('section'),hud=get('#toggle')
 for(const ev of ['mousedown','pointerdown','click','wheel','keydown'])host.addEventListener(ev,e=>e.stopPropagation())
 const all=[{id:'main',title:'The Last Ride'},...entries]
 all.forEach(q=>select.add(new Option(q.title,q.id)))
 const aliases={marine:'Marine Drive Residence - 3 Commonsblock',bus_exchange:'UBC Exchange',nest:'AMS Student Nest',irving:'Irving K. Barber Learning Centre',faculty_club:'Leon and Thea Koerner University Centre',rose_garden:'UBC Rose Garden',main_mall:'Martha Piper Plaza',lower_mall:'Lower Mall',buchanan:'Buchanan A'}
 const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
 const places=[...landmarks].filter(([,v])=>v.pos).map(([k,v])=>[norm(v.name||k),v.pos])
 function find(label){
  let name=aliases[label.toLowerCase().replaceAll(' ','_')]||label,k=norm(name)
  return landmarks.get(name)?.pos||(label==='marine'&&places.find(([n])=>n.includes('marinedrive')&&n.includes('commons'))?.[1])||places.find(([n])=>n===k)?.[1]||places.find(([n])=>n.includes(k))?.[1]
 }
 let db={active:'main',records:{}},story,rec,key,goal,plan,trail=[],last=0,focus,near=false
 try{db=JSON.parse(localStorage.getItem('pg-dialogue-02'))||db}catch{}
 const actors=rules.npcs.map((n,i)=>{
  const c=profiles.find(x=>x.id===n.name.toLowerCase()),a=c.id==='james'?james(T):student(false,i+1)
  a.group.scale.setScalar(c.heightCm/175);a.group.visible=false;scene.add(a.group)
  const badge=new T.Mesh(new T.OctahedronGeometry(.11),new T.MeshBasicMaterial({color:c.coat}))
  badge.position.y=2.12;a.group.add(badge)
  return {...n,...a,profile:c,mark:badge,speed:c.age>60?.82:1.32,phase:i}
 })
 const dots=new T.InstancedMesh(new T.SphereGeometry(.16,8,5),new T.MeshBasicMaterial({color:0xffdf6a,toneMapped:false}),240)
 dots.frustumCulled=false;dots.count=0;scene.add(dots)
 function save(){
  rec.state=story.state.ToJson()
  try{localStorage.setItem('pg-dialogue-02',JSON.stringify(db))}catch{get('#state').textContent='Session only'}
 }
 let open=false
 const cast={bus_exchange:'James',marine:'James',irving:'Emily',nest:'Maya',faculty_club:'David',main_mall:'Alex',buchanan:'Daniel'}
 const labels={marine:'Marine Drive · Commonsblock bench',irving:'Irving · Show Emily the receipt',bus_exchange:'UBC Exchange'}
 const stage=theatre(ui,portrait,{next:read,pick,close,ready:()=>near&&panel.hidden,talk})
 const journal=document.createElement('button');journal.textContent='Journal';hud.after(journal)
 function close(){open=false;stage.hide();hud.hidden=journal.hidden=false;draw()}
 function track(){
  goal=rec.target&&find(rec.target);trail=[];plan=null;dots.count=0;near=false
  const name=key==='main'?(rec.target==='lower_mall'?(rec.quest==='missing_passenger'?'Maya':'James'):cast[rec.target]):entries.find(q=>q.id===key)?.npc
  focus=actors.find(a=>a.name===name)
 }
 function load(id){
  key=db.active=select.value=id;story=new Story(scripts[id])
  rec=db.records[id]??={lines:[]}
  if(rec.state){story.state.LoadJson(rec.state);track();draw()}else read()
  save()
 }
 function line(who,text){
  rec.who=who;rec.text=text;rec.choice=false
  if(!['You','Register','Receipt','Notebook','Field notes'].includes(who))rec.actor=who
  if(who==='James')db.known=true
  rec.lines.push(who+' · '+text);save();draw()
 }
 function pick(i){
  if(!rec.choice)return
  const c=story.currentChoices[i]
  if(!c)return
  story.ChooseChoiceIndex(c.index)
  line('You',c.text)
 }
 function read(){
  rec.choice=false
  while(story.canContinue||rec.pending){
   let str=rec.pending
   if(str)delete rec.pending
   else{
    str=story.Continue().trim()
    for(const tag of story.currentTags){
     const [t,v]=tag.split(': ')
     if(t==='QUEST')rec.quest=v
     if(t==='MOOD')rec.quiet=v==='quiet'
     if(t==='TARGET'){rec.target=v;rec.wait=true}
     if(t==='ENDING')rec.end=v
     if(t==='QUEST_DEFER')rec.defer=true
     if(t==='QUEST_COMPLETE')rec.end='Completed'
    }
    if(rec.wait){
     rec.pending=str;rec.actor=null;rec.text=null;track();save();close();return
    }
   }
   if(!str)continue
   const m=str.match(/^([^:]{1,28}): (.*)$/)
   return m?line(m[1],m[2]):line('Field notes',str)
  }
  if(story.currentChoices.length){rec.choice=true;save();draw()}
  else{rec.finished=true;save();close()}
 }
 function add(label,fn){
  let b=document.createElement('button');b.textContent=label;b.onclick=fn;buttons.append(b)
 }
 function draw(){
  if(open){stage.show(rec,rec.choice?story.currentChoices:[]);return}
  log.textContent=rec.finished?(rec.end||'Finished'):labels[rec.target]||rec.target?.replaceAll('_',' ')||'Continue'
  buttons.replaceChildren()
  get('#state').textContent=Object.values(db.records).filter(x=>x.finished).length+' stories completed'
  if(rec.finished)add('Replay this story',()=>{delete db.records[key];load(key)})
  else if(near||!rec.target)add('Continue',talk)
  else if(goal)add('Follow gold trail',()=>panel.hidden=true)
  else add('Location unavailable',()=>{})
 }
 function talk(){
  if(rec.finished||rec.target&&!near)return
  panel.hidden=true;open=true;hud.hidden=journal.hidden=true;document.exitPointerLock?.()
  if(rec.wait){rec.wait=false;read()}else draw()
 }
 select.onchange=()=>load(select.value)
 journal.onclick=()=>{panel.hidden=!panel.hidden;if(!panel.hidden){document.exitPointerLock?.();draw()}}
 hud.onclick=()=>near&&!rec.finished?talk():journal.click()
 load(db.active)
 const clock=new Intl.DateTimeFormat('en-GB',{timeZone:rules.timezone,hourCycle:'h23',hour:'2-digit',minute:'2-digit'})
 let slot=''
 function tick(now,dt){
  if(now-last>1000||!slot){
   last=now;slot=clock.format(new Date())
   for(const a of actors){
    let loc=a.schedule.find(s=>slot>=s.from&&slot<s.to)?.location
    a.home=loc&&loc!=='Remote'&&a.name!=='Sarah'&&a.name!=='Anna'?find(loc):null
   }
  }
  for(const a of actors){
   const active=a===focus&&goal,home=active||a.home
   a.group.visible=!!home&&dist(home,player.p)<85
   if(!a.group.visible)continue
   if(a.base!==home){a.base=home;a.p=safePoint([home[0]+2,home[1]+2])||home;a.dest=null}
   if(!a.dest||dist(a.p,a.dest)<.3){
    a.phase+=2.4;a.dest=[home[0]+Math.cos(a.phase)*3,home[1]+Math.sin(a.phase)*3]
   }
   const yaw=Math.atan2(a.dest[0]-a.p[0],a.dest[1]-a.p[1]),d=dt*a.speed
   const next=[a.p[0]+d*Math.sin(yaw),a.p[1]+d*Math.cos(yaw)]
   const move=!(open&&a===focus)&&dist(a.p,player.p)>2&&canWalk(next)
   if(move){a.p=next;a.group.rotation.y=yaw}else a.dest=null
   if(open&&a===focus&&focus.name==="James"){a.group.visible=false;continue}
   a.group.position.set(a.p[0],support(...a.p),a.p[1]);a.step(now*.006*a.speed,move?.8:0,false,dt)
   a.mark.material.color.set(active?0xffdf6a:a.profile.coat)
  }
  if(!goal){hud.textContent='Stories';return}
  const range=dist(player.p,goal),ok=focus?(open||focus.group.visible)&&dist(player.p,focus.p)<4:range<5
  if(ok!==near){near=ok;if(open&&!near)close();else draw()}
  hud.textContent=near?(focus?'Talk · '+(focus.name==='James'&&!db.known?'Bus Driver':focus.name):'Explore'):'Journal · '+Math.round(range)+' m'
  if(near){dots.count=0;return}
  if(!plan&&(!trail.length||dist(player.p,trail[0])>7))plan=route(player.p.slice(),goal,canWalk,dist)
  if(plan){
   const step=plan.next()
   if(step.done){trail=step.value;plan=null;if(!trail.length){hud.textContent='No route · try the path';return}}
  }
  while(trail.length>1&&dist(player.p,trail[1])<dist(player.p,trail[0]))trail.shift()
  if(now-(tick.paint||0)<200)return
  tick.paint=now
  let n=0,m=new T.Matrix4()
  for(let i=1;i<trail.length&&n<240;i++){
   let [x,z]=trail[i-1],[u,v]=trail[i]
   for(let f=0;f<1&&n<240;f+=.8/dist(trail[i-1],trail[i])){
    let X=x+(u-x)*f,Z=z+(v-z)*f
    dots.setMatrixAt(n++,m.makeScale(1,.32,1).setPosition(X,support(X,Z)+.09,Z))
   }
  }
  dots.count=n;dots.instanceMatrix.needsUpdate=true
 }
 return tick
}