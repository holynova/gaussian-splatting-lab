const pages=[
 ['高斯核','中心最浓，边缘逐渐变淡。沿横轴离开中心一个标准差 σ，强度还剩约 61%。拉大 σ，观察同一个点能覆盖多宽。','横向标准差 σ',12,94,52,' px'],
 ['投影','三维高斯可以想成有方向的椭球。转动它，右边的投影也跟着变。这里用正交投影展示形状变化，主场景还会考虑透视缩放。','绕竖轴旋转',0,90,32,'°'],
 ['叠加','前层贡献自己的颜色，也会挡住部分后层。拖动滑块改变青色层的中心不透明度，再交换顺序，比较重叠中心的颜色。','青色层不透明度',0,100,75,'%'],
 ['重建','真实的 3DGS 从多角度照片估计相机姿态和稀疏点云。训练时反复渲染、对比照片、调整高斯，并分裂或删去部分高斯。训练完成后，就能从新视角看场景。']
]
const math=[
 ['G(x) = exp(−x² / 2σ²)','x 是到中心的横向距离。取 x = σ，得到 e⁻⁰·⁵ ≈ 0.607。这里的峰值归一化为 1。'],
 ['Σ₂ᴅ ≈ J R Σ₃ᴅ Rᵀ Jᵀ','R 把世界坐标转到相机坐标，J 描述透视投影在中心附近的局部变化。投影协方差的特征向量给出椭圆方向，特征值的平方根给出各轴标准差。'],
 ['C = α₁C₁ + (1 − α₁)[α₂C₂ + (1 − α₂)B]','1 为前层，2 为后层，B 是背景色。每层在当前像素的 α 等于自身不透明度乘以该处的高斯权重。']
]
export function lesson(){
 const $=s=>document.querySelector(s),dlg=$('dialog')
 let i=0
 function show(){
 let [title,body,label,min,max,value,unit]=pages[i],front=true
 $('#steps').innerHTML=pages.map(([name],k)=>`<button class="${i===k?'active':''}">${k+1} ${name}</button>`).join('')
 Array.from($('#steps').children).forEach((el,k)=>el.onclick=()=>{i=k;show()})
 $('#lesson').innerHTML=(i===3?'<h3>多视角照片 → 优化高斯 → 新视角</h3>':'<canvas width="1080" height="400"></canvas>')+'<p>'+body+'</p>'+(i===3?'<p>画室和音乐厅从单张全景估算深度，沿视线布置高斯，按区域近似排序。侧移只能展现有限视差，无法看到物体背面。其余三个物体由程序生成。两者都没有使用多视角训练。</p>':`<label for="param">${label}<output></output></label><input type="range" id="param" min="${min}" max="${max}" value="${value}">`)+(i===2?'<button id="swap">交换前后层 ⇄</button>':'')
 if(i<3) $('#lesson').insertAdjacentHTML('beforeend','<details><summary>查看公式</summary><code>'+math[i][0]+'</code><p>'+math[i][1]+'</p></details>')
 $('#prev').disabled=!i;$('#next').textContent=i===3?'返回实验':'下一步 →'
 if(i===3)return
 const ctx=$('#lesson canvas').getContext('2d');ctx.scale(2,2)
 function paint(){
 let v=Number($('#param').value)
 $('#lesson output').textContent=v+unit
 ctx.clearRect(0,0,540,200);ctx.textAlign='center';ctx.font='15px system-ui';ctx.fillStyle='#e0efff'
 function blob(x,y,w,h,c,alpha=1){
 ctx.save();ctx.translate(x,y);ctx.scale(w,h)
 let g=ctx.createRadialGradient(0,0,0,0,0,3)
 for(let k=0;k<=60;k++)g.addColorStop(k/60,`rgba(${c},${alpha*Math.exp(-.5*(k/20)**2)})`)
 ctx.fillStyle=g;ctx.fillRect(-3,-3,6,6);ctx.restore()
 }
 const blue='85,236,220',orange='255,132,65'
 if(i===0){
 blob(270,90,v,32,blue)
 ctx.strokeStyle='#deffff';ctx.beginPath();ctx.moveTo(270,90);ctx.lineTo(270+v,90);ctx.stroke()
 for(let x of [270,270+v])ctx.fillRect(x-2,86,4,8)
 ctx.fillText('1σ = '+v+' px   ·   61%',270,182)
 }else if(i===1){
 let a=v*Math.PI/180
 ctx.save();ctx.translate(132,89);ctx.rotate(a);ctx.strokeStyle='#69e9df'
 for(let k=1;k<=5;k++){ctx.beginPath();ctx.ellipse(0,0,79,k*5,0,0,Math.PI*2);ctx.stroke()}ctx.restore()
 blob(403,89,Math.hypot(48*Math.cos(a),15*Math.sin(a)),25,blue)
 ctx.fillText('俯视椭球 ↓',132,182);ctx.fillText('相机画面',403,182)
 }else{
 const a=v/100,b=.8
 const cyan=()=>blob(270,80,78,24,blue,a),gold=()=>blob(270,80,24,62,orange,b)
 if(front){gold();cyan()}else{cyan();gold()}
 ctx.fillText((front?'青在前':'橙在前')+'   中心贡献   青 '+Math.round(100*a*(front?1:1-b))+'%   橙 '+Math.round(100*b*(front?1-a:1))+'%   背景 '+Math.round(100*(1-a)*(1-b))+'%',270,184)
 }
 }
 $('#param').oninput=paint;if(i===2)$('#swap').onclick=()=>{front=!front;paint()};paint()
 }
 $('#prev').onclick=()=>{i--;show()};$('#next').onclick=()=>{if(i===3)dlg.close();else{i++;show()}}
 $('#close').onclick=()=>dlg.close();show();dlg.showModal()
}
