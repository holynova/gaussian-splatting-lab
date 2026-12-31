import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1366,height:768}})
const errors=[]
p.on('pageerror',e=>{console.error(e);errors.push(e)})
p.setDefaultTimeout(15000)
await p.goto(process.env.TEST_URL ?? 'http://127.0.0.1:5187/',{waitUntil:'domcontentloaded',timeout:25000})
await p.waitForSelector('#scenes img')
const click=s=>p.click(s)
const pixels=()=>p.evaluate(()=>{
 const c=document.querySelector('#stage canvas:not([hidden])'),g=c.getContext('webgl2'),a=new Uint8Array(4*c.width*c.height)
 g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,a)
 if(g.getError())throw Error('WebGL error')
 return a.reduce((sum,x)=>sum+x,0)
})
for(const i of [1,2]){
 if(i===2)await click('#scenes button:nth-child(2)')
 await p.waitForFunction(()=>document.querySelector('#count').textContent.includes('8K'))
 const orig=await pixels()
 assert(orig>1e6)
 for(const selector of ['#section','#depth','#compare','#right']){
  await click(selector)
  await p.waitForTimeout(300)
  assert.notEqual(await pixels(),orig,selector)
  if(selector==='#compare'){
   await p.locator('#wipe button').press('ArrowLeft')
   assert.equal(await p.locator('#wipe button').getAttribute('aria-valuenow'),'42')
  }
  await click('#reset')
  await p.waitForTimeout(280);assert.equal(await pixels(),orig)
 }
 await click('#stops button:nth-child(2)')
 await p.waitForTimeout(1250)
 assert.notEqual(await pixels(),orig)
 await click('#demo')
 await p.waitForTimeout(400)
 assert(await p.isVisible('#wipe'))
 await click('#reset')
 for(const m of [1,2,3]){
  await click('#modes button:nth-child('+m+')')
  assert(await pixels()>0)
 }
}
for(const i of [3,4,5]){
 await click('#scenes button:nth-child('+i+')')
 await p.waitForSelector('#canvas:visible')
 await p.waitForTimeout(180)
 const orig=await pixels()
 assert(orig>100000)
 await click('#demo')
 await p.waitForTimeout(600)
 assert.notEqual(await pixels(),orig)
 await click('#reset')
 await p.waitForTimeout(280);assert.equal(await pixels(),orig)
}
for(const i of [1,2,3]){
 await click('#modes button:nth-child('+i+')')
 assert(await pixels()>100000)
}
await click('#learn')
for(const i of [1,2,3]){
 await click('summary')
 assert(await p.isVisible('code'))
 if(i===3)await click('#swap')
 await click('#next')
}
await click('#next')
await p.setViewportSize({width:390,height:844})
await click('#scenes button:first-child')
await p.waitForSelector('#room:visible')
for(const width of [390,320,768,1024]){
 await p.setViewportSize({width,height:844})
 assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
}
await p.waitForFunction(()=>document.querySelector('#count').textContent.includes('8K'))
await click('#share')
await p.waitForSelector('#card img:visible')
await p.keyboard.press('Escape')
assert.deepEqual(errors,[])
console.log('Scenes, playback, reset, modes, lessons and narrow viewport passed.')
}finally{await b.close()}
