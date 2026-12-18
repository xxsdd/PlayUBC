const {chromium}=require('../work/node_modules/playwright');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const [id='nest-pizza',mode='preview']=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1152,height:720}});
  require('node:fs').mkdirSync('outputs/scenes',{recursive:true});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,220))});
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,180));console.error(errors.at(-1))}});
  let requests=0;
  if(mode==='studio'){
    // Serve both the public client and its separately published release from disk.
    const version='f'.repeat(36);
    await p.routeWebSocket('**/room/live',socket=>socket.onMessage(()=>{}));
    await p.route('**/*',route=>{
      const url=new URL(route.request().url()),s=url.pathname;
      if(url.hostname==='raw.githubusercontent.com'&&s==='/xxsdd/PlayUBC/main/scenes/'+id+'/room.glb'){
        requests++;
        return route.fulfill({path:'scenes/'+id+'/room.glb',headers:{'Access-Control-Allow-Origin':'*'}});
      }
      if(url.hostname!=='localhost')return route.abort();
      if(s==='/build/live')return route.fulfill({json:{id:version,community:[]}});
      if(s==='/build/'+version+'/desktop')return route.fulfill({path:'outputs/test-scenes/desktop.gz'});
      if(s==='/'||/^\/game\/[a-f0-9]+\.\w+$/.test(s))
        return route.fulfill({path:'work/cloudflare/public'+(s==='/'?'/index.html':s)});
      return route.fulfill({json:{}});
    });
  }
  const url=mode==='studio'?'http://localhost/?door='+id:mode==='preview'?pathToFileURL('outputs/scenes/'+id+'.html').href:
    pathToFileURL('outputs/UBC Simulator/index.html').href+'?'+mode+'='+id;
  await p.goto(url,{timeout:120000});
  const state=()=>p.evaluate(()=>window.scenePreview||window.ubcCampus.interiors());
  if(mode==='preview'){
    await p.waitForFunction(()=>window.scenePreview);
    const first=await state();assert.equal(first.id,id);
    await p.screenshot({path:'outputs/scenes/'+id+'.jpg',quality:94});
    await p.keyboard.down('w');await p.waitForFunction(s=>Math.hypot(window.scenePreview.at[0]-s.at[0],window.scenePreview.at[1]-s.at[1])>.12,first);await p.keyboard.up('w');
    await p.keyboard.down('e');await p.waitForFunction(s=>window.scenePreview.at[0]===s.at[0]&&window.scenePreview.at[1]===s.at[1],first);await p.keyboard.up('e');
  }else{
    await p.waitForFunction(()=>window.ubcCampus&&!document.querySelector('[aria-busy=true]'),null,{timeout:140000});
    await p.evaluate(()=>window.ubcCampus.joinGuest());
    if(mode==='studio')assert.equal(requests,0);
    if(mode==='door'||mode==='studio')await p.keyboard.down('w');
    await p.waitForFunction(s=>window.ubcCampus.interiors().active===s,id,{timeout:90000});
    await p.keyboard.up('w');
    if(mode==='studio')assert.equal(requests,1);
    await p.screenshot({path:'outputs/scenes/'+id+'-campus.jpg',quality:93});
    await p.keyboard.press('e');
    await p.waitForFunction(()=>!window.ubcCampus.interiors().active);
    await p.keyboard.press('e');
    await p.waitForFunction(s=>window.ubcCampus.interiors().active===s,id);
    await p.evaluate(()=>window.ubcCampus.teleportPlace('UBC Exchange'));
    assert.equal((await state()).active,null);
  }
  assert.deepEqual(errors,[]);console.log(id,mode,'passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
