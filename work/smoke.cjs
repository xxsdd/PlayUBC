const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1024,height:720},offline:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(resolve(__dirname,'../outputs/UBC Simulator/index.html')).href,{timeout:120000});
    await page.waitForFunction(()=>window.ubcCampus&&!document.querySelector('[aria-busy=true]'),null,{timeout:120000});
    const found=await page.evaluate(()=>window.ubcCampus.searchPlaces('UBC Exchange',1));
    assert.equal(found[0].name,'UBC Exchange');
    assert.deepEqual(errors,[]);
    console.log('Offline startup and campus search passed.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
