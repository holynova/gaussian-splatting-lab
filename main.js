import './style.css'
import {createIcons,Layers,ChevronsLeftRight,Columns2,Share2,Box,BookOpen,ArrowUpRight,Maximize,Orbit,Scan,Mouse,SlidersHorizontal,RotateCcw,ChartScatter,CircleDashed,Blend,Lightbulb,ArrowRight,X} from 'lucide'
import {scene} from './scenes'
import {renderer} from './renderer'
import {interiorRenderer,rooms} from './interiors'
import {lesson} from './lesson'
import {version} from './package.json'
createIcons({icons:{Layers,ChevronsLeftRight,Columns2,Share2,Box,BookOpen,ArrowUpRight,Maximize,Orbit,Scan,Mouse,SlidersHorizontal,RotateCcw,ScatterChart:ChartScatter,CircleDashed,Blend,Lightbulb,ArrowRight,X}})
const $=s=>document.querySelector(s),room=$('#room'),object=$('#canvas')
const names=[['艺术家画室','Artist’s Studio'],['古典音乐厅','Concert Hall'],['翠鸟','Kingfisher','把高斯尺寸调到 0.35×，再慢慢放大。留意羽毛之间的空隙是怎样被填满的。'],['水母','Jellyfish','降低不透明度，观察伞盖后面的触须。多个半透明高斯重叠后，颜色会逐渐变浓。'],['土星','Saturn','上下拖动，让光环接近侧面。观察前半圈怎样遮住星球，后半圈又怎样被星球遮住。']]
const descriptions=['只画高斯中心。调低采样比例，观察空间如何被离散的点描述。','只显示投影轮廓。转动视角，比较椭圆的方向和大小。','高斯从中心向外逐渐变淡。相邻颜色互相覆盖，形成连续的画面。']
const state={yaw:0,pitch:0,zoom:1,slide:0,section:false,orbit:0,tilt:0,magnification:1,scale:1,density:1,opacity:1,mode:2,depth:false,split:null}
let id=-1,canvas,draw,interiors,running=false,frame,animation,previous,tour,still,quality,scheduled
const objects=[],pointers=new Map()
const paths=['studio','hall','kingfisher','jellyfish','saturn']
const fromHash=()=>Math.max(0,paths.indexOf(location.hash.slice(1)))
window.addEventListener('hashchange',()=>select(fromHash()))
function mark(selector,index){
 Array.from($(selector).children).forEach((el,i)=>{el.classList.toggle('active',index===i);el.setAttribute('aria-pressed',index===i)})
}
function render(moving=false){
 if(id<0||(id<2&&!interiors))return
 clearTimeout(still)
 const n=id<2?interiors.render(state,moving):draw(objects[id],state)
 if(moving&&id<2)still=setTimeout(()=>render(),140)
 $('#count').textContent=id<2?(n?quality+'  ·  约 '+(n/10000).toFixed(1)+' 万个高斯  ·  '+(state.section?state.magnification:state.zoom).toFixed(1)+'×':'正在载入…'):n.toLocaleString('en-US')+' 个高斯'
}
function request(){
 if(!scheduled)scheduled=requestAnimationFrame(()=>{scheduled=0;render(true)})
}
function resize(){
 if(id<2&&!interiors)return
 const ratio=Math.min(devicePixelRatio,id<2?1.55:2,2200/canvas.clientWidth)
 canvas.width=Math.round(canvas.clientWidth*ratio);canvas.height=Math.round(canvas.clientHeight*ratio);render()
}
names.forEach(([name],i)=>{
 const b=document.createElement('button')
 b.innerHTML=`<img alt="" src="${import.meta.env.BASE_URL}interiors/thumb-${i}.jpg"><span>${name}</span>`
 b.onclick=()=>{if(location.hash!=='#'+paths[i])history.pushState(null,'','#'+paths[i]);select(i)};$('#scenes').append(b)
})
function select(i){
 stop();pointers.clear()
 const changed=id!==i
 id=i;canvas=i<2?room:object;object.hidden=i<2;room.hidden=i>=2
 $('#stage').classList.toggle('indoor',i<2)
 mark('#scenes',i)
 $('#serial').textContent=(i<2?'360°  /  INTERIOR':'3D  /  OBJECT')+'   0'+(i+1)
 $('#title').innerHTML=names[i][0]+'<span>'+names[i][1]+'</span>'
 $('#tip').textContent=names[i][2]||''
 for(const sel of ['#stops','#section','#compare','#depth','#credit','#nudge'])$(sel).hidden=i>=2
 if(i<2){
  if(!interiors){
    try{interiors=interiorRenderer(room)}catch{
     $('#loading').hidden=false;$('#loading').textContent='请启用 WebGL 2 或更换浏览器后再试';return
    }
   }
  const meta=rooms[i]
  $('#credit').innerHTML=`单幅全景 · 估算深度 · <a target="_blank" rel="noopener" href="https://polyhaven.com/a/${meta.source}">Poly Haven ↗</a>`
  $('#stops').replaceChildren()
  meta.stops.forEach(([title],j)=>{
   const b=document.createElement('button');b.innerHTML='<small>0'+(j+1)+'</small>'+title
   b.onclick=()=>go(j);$('#stops').append(b)
  })
  if(changed||!$('#loading').hidden){
   $('#loading').hidden=false;$('#loading').textContent='正在载入空间…'
   interiors.load(i,res=>{quality=res===8192?'8K':'4K';$('#loading').hidden=true;render()}).catch(()=>{
    if(i!==id)return
    $('#loading').innerHTML='<button>场景载入失败，点击重试</button>';$('#loading button').onclick=()=>select(i)
   })
  }
 }else{
  $('#loading').hidden=true;interiors?.load(-1)
  draw??=renderer(object);objects[i]??=scene(i-2)
 }
 reset();resize()
}
function go(j,instant=false){
 stop();if(state.section){state.section=false;update()}
 const [,yaw,pitch,zoom,tip]=rooms[id].stops[j]
 mark('#stops',j);$('#tip').textContent=tip
 const from={...state},angle=Math.atan2(Math.sin(yaw-from.yaw),Math.cos(yaw-from.yaw))
 const start=performance.now()
 function step(t){
  const v=instant||matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,(t-start)/960)
  const k=v*v*(3-2*v)
  Object.assign(state,{yaw:from.yaw+angle*k,pitch:from.pitch+(pitch-from.pitch)*k,zoom:from.zoom+(zoom-from.zoom)*k,slide:from.slide*(1-k)})
  render(v<1)
  if(v<1)tour=requestAnimationFrame(step)
 }
 step(start)
}
function update(){
 mark('#modes',state.mode)
 $('#nudge').hidden=id>=2||state.section
 $('#section span').textContent=state.section?'回到室内':'空间剖视'
 $('#section').ariaLabel=$('#section span').textContent
 $('#tip').hidden=state.section
 $('#sectionTip').hidden=!state.section
 $('#desc').textContent=state.section?'拖动旋转当前视野的剖面。远近由单幅图估算，拉长、空洞处缺少真实几何信息。':state.depth?'金色代表近处，蓝色代表远处。深度由单张全景估算，没有真实距离单位。':state.split!==null?'左侧稀疏显示'+(state.mode===1?'投影椭圆':'点云')+'，右侧显示密集泼溅。拖动中线比较同一处细节。':descriptions[state.mode]
 $('#scale').disabled=state.mode===0&&state.split===null;$('#scale').parentElement.style.opacity=$('#scale').disabled?.38:1
 for(const [sel,value] of [['#section',state.section],['#depth',state.depth],['#compare',state.split!==null],['#spin',running]]){
  $(sel).classList.toggle('active',value);$(sel).setAttribute('aria-pressed',value)
 }
 $('#wipe').hidden=state.split===null
 $('#wipe span').textContent=state.mode===1?'椭圆':'点云'
 if(state.split!==null)position(state.split)
}
function position(value){
 state.split=Math.min(.95,Math.max(.05,value));$('#wipe').style.left=state.split*100+'%'
 $('#wipe button').setAttribute('aria-valuenow',Math.round(state.split*100))
}
$('#wipe button').onpointerdown=e=>{stop();e.currentTarget.setPointerCapture(e.pointerId)}
$('#wipe button').onpointermove=e=>{
 if(!e.currentTarget.hasPointerCapture(e.pointerId))return
 position((e.clientX-room.getBoundingClientRect().left)/room.clientWidth);request()
}
$('#wipe button').onkeydown=e=>{
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();position(state.split+(e.key==='ArrowLeft'?-.04:.04));render()}
}
$('#section').onclick=()=>{
 stop()
 Object.assign(state,{section:!state.section,orbit:.72,tilt:-.26,magnification:1,slide:0})
 update();render()
}
$('#compare').onclick=()=>{stop();state.split=state.split===null?.46:null;update();render()}
$('#depth').onclick=()=>{stop();state.depth=!state.depth;update();render()}
Array.from($('#modes').children).forEach((el,i)=>el.onclick=()=>{stop();state.mode=i;update();render()})
const sliders=[['scale','高斯尺寸',10,220],['opacity','不透明度',0,100],['density','采样比例',1,100]]
function slider(key,v){
 const el=$('#'+key);el.value=v
 state[key]=el.value/100
 el.previousElementSibling.querySelector('output').textContent=key==='scale'?state[key].toFixed(2)+'×':el.value+'%'
 el.style.setProperty('--fill',(el.value-el.min)/(el.max-el.min)*100+'%')
}
for(const [key,name,min,max] of sliders){
 $('#controls').insertAdjacentHTML('beforeend',`<div><label for="${key}">${name}<output></output></label><input id="${key}" type="range" min="${min}" max="${max}"></div>`)
 $('#'+key).oninput=e=>{stop();slider(key,e.target.value);request()}
}
function reset(){
 for(const [key] of sliders)slider(key,100)
 Object.assign(state,{mode:2,split:null,depth:false});home()
}
function stop(){
 running=false;cancelAnimationFrame(frame);cancelAnimationFrame(tour);cancelAnimationFrame(animation);animation=0
 $('#demo').textContent='▷ 播放演示';$('#spin').classList.remove('active');$('#spin').setAttribute('aria-pressed',false)
}
function home(){
 stop();state.section=false;update()
 if(id<2)go(0,true)
 else{Object.assign(state,{yaw:0,pitch:0,zoom:1,slide:0});render()}
}
$('#spin').onclick=()=>{
 const on=!running;stop();running=on;previous=0;update()
 function loop(t){state[state.section?'orbit':'yaw']+=previous?Math.min(64,t-previous)*(id<2?.00013:.00032):0;previous=t;render(true);frame=requestAnimationFrame(loop)}
 if(on)frame=requestAnimationFrame(loop)
}
$('#reset').onclick=reset;$('#home').onclick=home
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
if(!document.fullscreenEnabled)$('#full').hidden=true
const distance=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
function zoom(by){if(state.section){state.magnification=Math.max(.5,Math.min(3,state.magnification*by));return}state.zoom=Math.max(id<2?.8:.45,Math.min(id<2?5:3.8,state.zoom*by))}
for(const el of [object,room]){
 el.onpointerdown=e=>{stop();el.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)}
 el.onlostpointercapture=e=>pointers.delete(e.pointerId)
 el.onpointermove=e=>{
  const prev=pointers.get(e.pointerId);if(!prev)return
  const dist=pointers.size===2?distance():0;pointers.set(e.pointerId,e)
  if(dist)zoom(distance()/dist)
  else if(state.section){state.orbit-=(e.x-prev.x)*.008;state.tilt=Math.max(-1.4,Math.min(1.4,state.tilt-(e.y-prev.y)*.008))}
  else{
   const speed=id<2?1/(Math.max(el.clientWidth*.465,el.clientHeight*.56)*state.zoom):.009
   state.yaw+=(e.x-prev.x)*speed*(id<2?-1:1)
   state.pitch=Math.max(-1.569,Math.min(1.569,state.pitch+(e.y-prev.y)*speed))
  }
  request()
 }
 el.onwheel=e=>{e.preventDefault();stop();zoom(Math.exp(-e.deltaY*.0012));request()}
}
function shift(dir){if(state.section)return;stop();state.slide=Math.max(-.085,Math.min(.085,state.slide+dir*.017));request()}
$('#left').onclick=()=>shift(-1);$('#right').onclick=()=>shift(1)
window.addEventListener('keydown',e=>{
 if(id>=2||$('dialog[open]')||e.metaKey||e.ctrlKey||e.altKey)return
 if(e.code==='KeyA'||e.code==='KeyD')shift(e.code==='KeyA'?-1:1)
 if(/^[1-4]$/.test(e.key))go(+e.key-1)
})
if(matchMedia('(pointer:coarse)').matches)$('.guide').textContent='单指旋转 · 双指缩放'
$('#go').onclick=$('#learn').onclick=()=>{stop();lesson()}
$('#lab').onclick=()=>$('#stage').scrollIntoView({block:'nearest'})
$('#demo').onclick=()=>{
 if(animation){stop();return}
 if(id<2){
  stop();state.section=false;state.depth=false;state.mode=2;state.split=.5;update()
 }else reset()
 $('#demo').textContent='□ 停止演示'
 let start
 function step(now){
  start??=now
  const t=Math.min(1,(now-start)/6500),ease=.5-.5*Math.cos(Math.PI*t)
  if(id<2){position(.48+.4*Math.sin(2*Math.PI*t));state.slide=.055*Math.sin(2*Math.PI*t)}
  else if(id===4)state.pitch=.95*Math.sin(2*Math.PI*t)
  else slider(id===2?'scale':'opacity',Math.round(id===2?35+65*ease:100-94*Math.sin(Math.PI*t)**2))
  render(t<1)
  if(t<1)animation=requestAnimationFrame(step)
  else stop()
 }
 animation=requestAnimationFrame(step)
}
$('#version').textContent='v'+version
$('#share').onclick=async()=>{
 stop();render()
 const {share}=await import('./share.js')
 share(canvas,names[id][0])
}
select(fromHash());new ResizeObserver(resize).observe($('#stage'))
