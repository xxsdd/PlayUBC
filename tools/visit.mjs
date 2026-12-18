import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=createRequire(new URL('../work/package.json',import.meta.url))('playwright');
const [name='nest-ginger',mode='local',output='outputs/visit.jpg']=process.argv.slice(2);
const url=mode==='local'?pathToFileURL('outputs/creator/index.html').href:'https://playubc.com/';
const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});
try{
  const page=await b.newPage({offline:mode==='local',viewport:{width:1000,height:650},isMobile:mode==='phone',hasTouch:mode==='phone'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(/shader error|program not valid/i.test(m.text()))errors.push(m.text().slice(0,170))});
  // Keep the smoke test out of multiplayer, feedback and the guide.
  await page.route('**/*',route=>{
    const u=new URL(route.request().url());
    return ['file:','blob:','data:'].includes(u.protocol)||u.origin==='https://playubc.com'&&/^\/(game\/|build\/|$)/.test(u.pathname)?route.continue():route.abort();
  });
  await page.routeWebSocket('**/*',socket=>socket.close());
  await page.goto(url+'?creation='+name,{timeout:120000});
  await page.waitForFunction(()=>window.ubcCampus&&!document.querySelector('[aria-busy=true]'),null,{timeout:140000});
  const items=await page.evaluate(()=>window.ubcCampus.creations());
  const item=items.find(p=>p.id===name);
  assert.ok(item,'Expected pack is absent');
  const pos=await page.evaluate(()=>window.ubcCampus.snapshot().position);
  assert.ok(Math.hypot(pos[0]-item.from[0],pos[1]-item.from[1])<.2);
  await page.evaluate(()=>window.ubcCampus.joinGuest());
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
  if(item.kind==='cat')await page.waitForFunction(id=>window.ubcCampus.creations().some(i=>i.id===id&&i.near),name);
  await page.screenshot({path:output,quality:92});
  console.log(mode,item.id,item.author,pos);
  assert.deepEqual(errors,[]);
}finally{await b.close()}
