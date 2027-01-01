export function theatre(ui,portrait,commands){
 const frame=document.createElement('div')
 frame.id='scene';frame.hidden=true
 frame.innerHTML=`<style>
 #scene{position:fixed;inset:0;background:linear-gradient(#0716253b,transparent 27%,#081b2a4f 74%,#041221cc);color:#fff;font:16px/1.4 system-ui;pointer-events:auto;touch-action:manipulation}
 #scene:not([hidden]){display:flex;flex-direction:column;align-items:center;justify-content:end}
 #actor{flex:1;width:100%;min-height:0;position:relative;pointer-events:none}
 #face{position:absolute;bottom:-4px;left:50%;transform:translateX(-50%);height:95%;aspect-ratio:1;background-size:200% 100%;max-height:min(96vw,76vh);filter:drop-shadow(0 5px 18px #00112255);animation:enter .23s ease-out}
 @keyframes enter{from{opacity:0;bottom:-15px}}
 #bar{position:absolute;right:3%;top:3%;z-index:2}
 #box{box-sizing:border-box;position:relative;width:min(900px,94vw);margin-bottom:max(3vh,env(safe-area-inset-bottom));background:linear-gradient(111deg,#082341fc,#103759f7);padding:15px clamp(14px,3vw,35px);border:1px solid #a7c7db;border-top:3px solid #eac891;box-shadow:0 10px 50px #00142766;border-radius:6px 6px 18px 18px;max-height:62dvh;overflow:auto}
 #who{font-size:18px;font-weight:650;color:#ffdc99}
 #line{font:clamp(17px,2.1vw,23px)/1.42 Georgia,serif;margin:8px 0;white-space:pre-line}
 #scene button{cursor:pointer;font:inherit;background:#0a243eef;border:1px solid #b9d6e585;padding:8px 13px;border-radius:7px}
 #scene button:hover,#scene button:focus{background:#315e7a;border-color:#efcf91}
 #answers{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(310px,100%),1fr))}
 #answers button{text-align:left}
 #next{float:right;color:#ffdc99}
 #past{position:absolute;inset:10% 5%;padding:22px;background:#0c2645fa;white-space:pre-line;overflow:auto;z-index:4}
 @media(max-height:500px){#box{margin-bottom:3px;padding:7px 14px}#bar button,#answers button{font-size:14px;padding:5px}#line{margin:3px 0}#face{height:100%}}
 </style>
 <div id="bar"><button id="rate">Text · Normal</button><button id="history">Log</button><button id="close">Leave ×</button></div>
 <div id="actor"><div id="face"></div></div>
 <div id="box"><div id="who"></div><div id="line" aria-live="polite"></div><div id="answers"></div><button id="next">Next ▾</button></div>
 <div id="past" hidden></div>`
 ui.append(frame)
 const q=id=>frame.querySelector('#'+id),face=q('face'),line=q('line'),answers=q('answers'),past=q('past')
 face.style.backgroundImage='url('+portrait+')'
 let timer,full='',speed=23,history=[]
 function finish(){clearInterval(timer);timer=null;line.textContent=full}
 function next(){if(timer)return finish();if(!answers.childElementCount)commands.next()}
 q('rate').onclick=e=>{speed=speed===23?10:speed?0:23;e.target.textContent='Text · '+(speed===23?'Normal':speed?'Fast':'Instant');finish()}
 q('box').onclick=next
 q('close').onclick=commands.close
 function log(){past.hidden=!past.hidden;past.textContent='Close log ×\n\n'+history.join('\n\n');past.scrollTop=past.scrollHeight}
 past.onclick=q('history').onclick=log
 window.addEventListener('keydown',e=>{
  if(frame.hidden){
   if(!e.repeat&&e.code==='KeyE'&&commands.ready()){e.preventDefault();e.stopImmediatePropagation();commands.talk()}
   return
  }
  e.stopImmediatePropagation()
  if(e.code==='Tab')return
  e.preventDefault()
  if(e.repeat)return
  if(e.code==='KeyL'||(!past.hidden&&e.code==='Escape'))return log()
  if(!past.hidden)return
  if(e.code==='Escape')commands.close()
  else if(/^[1-4]$/.test(e.key))answers.children[+e.key-1]?.click()
  else if(['Enter','Space'].includes(e.code))next()
 },true)
 return {
  hide(){frame.hidden=true;clearInterval(timer);past.hidden=true},
  show(rec,choices){
   frame.hidden=false;history=rec.lines
   const actor=rec.actor
   face.hidden=!['James','Bus Driver'].includes(actor)
   face.style.backgroundPosition=rec.quiet?'right':'left'
   face.style.opacity=choices.length||rec.who==='You'?'.87':'1'
   q('who').textContent=choices.length?'Your response':rec.who==='James'?'James Walker':rec.who
   full=choices.length?'':rec.text;finish()
   if(speed&&full){let i=0;line.textContent='';timer=setInterval(()=>{line.textContent=full.slice(0,++i);if(i>=full.length)finish()},speed)}
   answers.replaceChildren();q('next').hidden=!!choices.length
   choices.forEach((c,i)=>{const b=document.createElement('button');b.textContent=(i+1)+'   '+c.text;b.onclick=e=>{e.stopPropagation();commands.pick(i)};answers.append(b)})
   q('box').scrollTop=0
  }
 }
}