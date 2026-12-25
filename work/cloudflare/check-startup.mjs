// Run manually against a trial or local build, e.g.
// node cloudflare/check-startup.mjs <url> msedge 3
// Each sample launches a fresh browser. Touch emulation uses the host GPU.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const [, ,url,channel,runs='1']=process.argv;
const expected=new URL(url).searchParams.get('v');
const count=Number(runs);
assert.ok(Number.isInteger(count)&&count>0);
async function sample(mobile){
  const browser=await chromium.launch({channel,args:['--mute-audio']});
  try{
    const page=await browser.newPage({
      viewport:mobile?{width:830,height:450}:{width:1380,height:800},
      hasTouch:mobile,isMobile:mobile
    });
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{
      if(r.status()>=400&&/^\/(game|build)\//.test(new URL(r.url()).pathname))
        errors.push([r.status(),r.url()]);
    });
    await page.addInitScript(()=>{
      const times=window.startupTimes={},now=()=>Math.round(performance.now());
      document.addEventListener('campus-load',e=>{times[e.detail[0]]??=now()},true);
      document.addEventListener('campus-painted',()=>{times.paint??=now()},true);
      const observer=new MutationObserver(()=>{
        if(times.paint&&window.ubcCampus&&!document.querySelector('[aria-busy=true]')){
          times.ready=now();observer.disconnect();
        }
      });
      observer.observe(document,{subtree:true,attributes:true,attributeFilter:['aria-busy']});
    });
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
    await page.waitForFunction(()=>window.startupTimes.ready,null,{timeout:90000});
    const data=await page.evaluate(()=>({
      times:window.startupTimes,mobile:!!window.__ubcMobile,
      release:document.documentElement.dataset.release,graphics:ubcCampus.graphics(),
      position:ubcCampus.snapshot().position,choosing:document.documentElement.hasAttribute('data-live-room')
    }));
    if(expected)assert.equal(data.release,expected);
    assert.equal(data.mobile,mobile);
    assert.ok(data.graphics.frames>0);
    if(data.choosing)await page.keyboard.press('Enter');
    await page.keyboard.down('w');
    await page.waitForFunction(([x,z])=>{
      const p=ubcCampus.snapshot().position;
      return Math.hypot(p[0]-x,p[1]-z)>.1;
    },data.position,{timeout:10000});
    await page.keyboard.up('w');
    const moved=Math.round(await page.evaluate(()=>performance.now()));
    const {times:t,graphics:g}=data;
    console.log(JSON.stringify({mobile,release:data.release,quality:g.activeQuality,
      readyMs:t.ready,movedMs:moved,assetsMs:t[13],engineMs:t[14]-t[13],
      sceneMs:t[86]-t[24],renderMs:t.paint-t[86],frames:g.frames}));
    if(!mobile&&g.activeQuality!=='eco'){
      await page.waitForFunction(()=>ubcCampus.graphics().probeReady,null,{timeout:10000});
      assert.ok(await page.evaluate(()=>ubcCampus.graphics().probeTiles>0));
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
for(let i=0;i<count;i++){
  await sample(false);
  await sample(true);
}
