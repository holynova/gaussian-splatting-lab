import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1366,height:768}})
const errors=[]
p.on('pageerror',e=>errors.push(e))
p.setDefaultTimeout(5000)
await p.goto(process.env.TEST_URL ?? 'http://127.0.0.1:5187/',{waitUntil:'domcontentloaded',timeout:25000})
await p.waitForSelector('#scenes img')
const click=s=>p.click(s)
const pixels=()=>p.evaluate(()=>{
 const c=document.querySelector('canvas'),g=c.getContext('webgl2'),a=new Uint8Array(4*c.width*c.height)
 g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,a)
 if(g.getError())throw Error('WebGL error')
 return a.reduce((sum,x)=>sum+x,0)
})
for(const i of [1,2,3]){
 await click('#scenes button:nth-child('+i+')')
 const orig=await pixels()
 assert(orig>100000)
 await click('#demo')
 await p.waitForTimeout(600)
 assert.notEqual(await pixels(),orig)
 await click('#reset')
 assert.equal(await pixels(),orig)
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
assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
assert.deepEqual(errors,[])
console.log('Scenes, playback, reset, modes, lessons and narrow viewport passed.')
}finally{await b.close()}
