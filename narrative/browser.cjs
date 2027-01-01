const {chromium}=require('../work/node_modules/playwright')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const page=await browser.newPage({offline:true})
 page.on('pageerror',e=>console.log('Browser error',e.message))
 await page.goto(pathToFileURL(process.cwd()+'/dist/PointGrey.html').href,{timeout:120000})
 await page.waitForFunction(()=>document.querySelector('#echoes')?.shadowRoot.querySelector('#toggle').textContent.includes('Bus Driver'),null,{timeout:110000})
 const report=await page.evaluate(()=>{
  const ui=document.querySelector('#echoes').shadowRoot,q=id=>ui.querySelector('#'+id)
  q('toggle').click()
  q('rate').click();q('rate').click()
  if(q('line').textContent!=='Hey there. Need a hand finding your bus?'||q('face').hidden)throw Error('Opening')
  q('next').click()
  if(q('answers').children.length!==4)throw Error('Options')
  q('answers').children[0].click()
  if(q('who').textContent!=='You')throw Error('Response')
  q('close').click();q('toggle').click()
  if(q('who').textContent!=='You')throw Error('Resume')
  q('next').click()
  return [ui.querySelectorAll('option').length,q('line').textContent]
 })
 console.log('Dialogue test',report)
 assert(report[0]>=51&&report[1].includes('coffee'))
 await page.screenshot({path:'dist/arrival.png'})
 }finally{await browser.close()}
})().catch(e=>{console.log(e.message);process.exitCode=1})
