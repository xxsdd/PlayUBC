const {chromium}=require('playwright');
const {join}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{});
 try{
 const page=await browser.newPage();
 page.setDefaultTimeout(9000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('http://127.0.0.1:8793/places/**',route=>{
  const path=new URL(route.request().url()).pathname.split('/').pop()||'index.html';
  return route.fulfill({path:join(__dirname,'guide',path)});
 });
 await page.goto('http://127.0.0.1:8793/places/#exchange');
 await page.locator('#description').fill('Local walkthrough '+Date.now()%100000);
 await page.getByRole('checkbox',{name:'Bike racks'}).check();
 await page.getByRole('checkbox',{name:'Ramp'}).check();
 await page.getByText('Publish changes').click();
 await page.getByText(/Published ·/).waitFor();
 await page.reload();
 await page.getByText(/Viewing v/).waitFor();
 assert.match(await page.locator('#description').inputValue(),/Local walkthrough/);
 assert.equal(await page.locator('input:checked').count(),2);
 await page.setViewportSize({width:375,height:800});
 assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
 await page.locator('#original summary').click();
 page.on('dialog',d=>d.accept());
 await page.waitForTimeout(3200);
 await page.locator('#original button').click();
 await page.getByText(/Published ·/).waitFor();
 assert.equal(await page.locator('#description').inputValue(),'');
 await page.selectOption('#place','clock');
 await page.waitForURL('**/#clock');
 await page.getByText(/Viewing v/).waitFor();
 assert.equal(await page.locator('#category').inputValue(),'Landmark');
 assert.deepEqual(errors,[]);
 console.log('Guide UI publish, persist, mobile width, restore, switch passed.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

