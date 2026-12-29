import './style.css'
import {createIcons,Share2,Box,BookOpen,ArrowUpRight,Maximize,Orbit,Scan,Mouse,SlidersHorizontal,RotateCcw,ChartScatter,CircleDashed,Blend,Lightbulb,ArrowRight,X} from 'lucide'
import {scene} from './scenes'
import {renderer} from './renderer'
import {lesson} from './lesson'
createIcons({icons:{Share2,Box,BookOpen,ArrowUpRight,Maximize,Orbit,Scan,Mouse,SlidersHorizontal,RotateCcw,ScatterChart:ChartScatter,CircleDashed,Blend,Lightbulb,ArrowRight,X}})
const $=s=>document.querySelector(s),canvas=$('#canvas'),draw=renderer(canvas)
const names=[['翠鸟','Kingfisher','把高斯尺寸调到 0.35×，再慢慢放大。留意羽毛之间的空隙是怎样被填满的。'],['水母','Jellyfish','降低不透明度，观察伞盖后面的触须。多个半透明高斯重叠后，颜色会逐渐变浓。'],['土星','Saturn','上下拖动，让光环接近侧面。观察前半圈怎样遮住星球，后半圈又怎样被星球遮住。']]
const descriptions=['只画每个高斯的中心，观察三维空间里点的分布。','画出每个投影的等值线，观察椭圆的大小和方向。','从中心向外逐渐变淡，按深度叠加颜色，形成连续的画面。']
let id=0,state={},running=false,frame=0,previous=0
const scenes=names.map((_,i)=>scene(i))
function render(){
 const n=draw(scenes[id],state)
 $('#count').textContent=n.toLocaleString('en-US')+' 个高斯'
}
function size(){
 const ratio=Math.min(devicePixelRatio,2)
 canvas.width=Math.round(canvas.clientWidth*ratio);canvas.height=Math.round(canvas.clientHeight*ratio);render()
}
const thumb=document.createElement('canvas');thumb.width=240;thumb.height=180
const preview=renderer(thumb)
names.forEach(([name],i)=>{
 preview(scenes[i],{scale:1.3,zoom:1.04})
 let el=document.createElement('button');el.innerHTML='<img alt="" src="'+thumb.toDataURL()+'">'+name
 el.onclick=()=>select(i);$('#scenes').append(el)
})
function mark(selector,index){
 Array.from($(selector).children).forEach((el,i)=>{el.classList.toggle('active',index===i);el.setAttribute('aria-pressed',index===i)})
}
function select(i){
 stopDemo()
 id=i;mark('#scenes',i)
 $('#serial').textContent='SCENE 0'+(id+1)+' / 03'
 $('#title').innerHTML=names[i][0]+'<span>'+names[i][1]+'</span>'
 $('#tip').textContent=names[i][2]
 home()
}
function mode(i){
 stopDemo()
 state.mode=i;mark('#modes',i);$('#desc').textContent=descriptions[i]
 $('#scale').disabled=i===0;$('#scale').parentElement.style.opacity=i===0?.38:1
 render()
}
Array.from($('#modes').children).forEach((el,i)=>el.onclick=()=>mode(i))
const sliders=[['scale','高斯尺寸',10,220,100],['opacity','不透明度',0,100,100],['density','采样比例',1,100,100]]
for(const [key,name,min,max] of sliders){
 $('#controls').insertAdjacentHTML('beforeend',`<div><label for="${key}">${name}<output></output></label><input id="${key}" type="range" min="${min}" max="${max}"></div>`)
 const el=$('#'+key)
 el.oninput=()=>{
 state[key]=el.value/100
 el.previousElementSibling.querySelector('output').textContent=key==='scale'?state[key].toFixed(2)+'×':el.value+'%'
 el.style.setProperty('--fill',(el.value-min)/(max-min)*100+'%');render()
 }
}
function reset(){
 for(const [key,,,,value] of sliders){const el=$('#'+key);el.value=value;el.oninput()}
 mode(2);home()
}
function spin(on){
 running=on;cancelAnimationFrame(frame);previous=0
 $('#spin').classList.toggle('active',on);$('#spin').setAttribute('aria-pressed',on)
 function loop(t){state.yaw+=previous?Math.min(64,t-previous)*.00032:0;previous=t;render();frame=requestAnimationFrame(loop)}
 if(on)frame=requestAnimationFrame(loop)
}
function home(){stopDemo();spin(false);Object.assign(state,{yaw:0,pitch:0,zoom:1});render()}
$('#spin').onclick=()=>{stopDemo();spin(!running)};$('#reset').onclick=reset;$('#home').onclick=home
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
if(!document.fullscreenEnabled)$('#full').hidden=true
const pointers=new Map(),distance=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
function zoom(by){state.zoom=Math.max(.45,Math.min(3.8,state.zoom*by))}
canvas.onpointerdown=e=>{stopDemo();spin(false);canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)}
canvas.onlostpointercapture=e=>pointers.delete(e.pointerId)
canvas.onpointermove=e=>{
 let prev=pointers.get(e.pointerId);if(!prev)return
 const dist=pointers.size===2?distance():0;pointers.set(e.pointerId,e)
 if(dist)zoom(distance()/dist)
 else{state.yaw+=(e.x-prev.x)*.009;state.pitch=Math.max(-1.57,Math.min(1.57,state.pitch+(e.y-prev.y)*.009))}
 render()
}
canvas.onwheel=e=>{stopDemo();e.preventDefault();zoom(Math.exp(-e.deltaY*.001));render()}
if(matchMedia('(pointer:coarse)').matches)$('.guide').textContent='单指旋转 · 双指缩放'
$('#go').onclick=$('#learn').onclick=()=>{stopDemo();spin(false);lesson()}
$('#lab').onclick=()=>$('#stage').scrollIntoView({block:'nearest'})
let animation=0
function stopDemo(){
 cancelAnimationFrame(animation);animation=0
 $('#demo').textContent='▷ 播放演示'
}
$('#controls').addEventListener('input',stopDemo)
$('#demo').onclick=()=>{
 if(animation)return stopDemo()
 reset()
 $('#demo').textContent='□ 停止演示'
 let start
 function step(now){
 start??=now
 const t=Math.min(1,(now-start)/6500)
 const ease=.5-.5*Math.cos(Math.PI*t)
 if(id===2){
 state.pitch=.95*Math.sin(2*Math.PI*t);render()
 }else{
 const el=$(id===0?'#scale':'#opacity')
 el.value=Math.round(id===0?35+65*ease:100-94*Math.sin(Math.PI*t)**2)
 el.oninput()
 }
 if(t<1)animation=requestAnimationFrame(step)
 else stopDemo()
 }
 animation=requestAnimationFrame(step)
}
reset();select(0);new ResizeObserver(size).observe(canvas)
import {version} from './package.json'
$('#version').textContent='v'+version
$('#share').onclick=async()=>{
 stopDemo();spin(false)
 const {share}=await import('./share.js')
 share(canvas,names[id][0])
}
