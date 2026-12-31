// Angles in radians. Every stop uses the same depth field as the free camera.
export const rooms=[
 {file:'studio',author:'Oliksiy Yakovlyev',source:'artist_workshop',stops:[
 ['画室全景',2.19,-.12,1,'点下方箭头或按 A / D 侧移。比较近处的画框和墙上的画，哪一个移动得更快？'],
 ['画作细节',2.36,.18,2.45,'放大看画框的金边。切换到椭圆，观察笔触怎样被许多小色块拼起来。'],
 ['窗边工作台',.66,-.36,1.72,'试着降低高斯尺寸。连续的窗光会裂开，露出每个高斯的中心。'],
 ['画架与颜料',-1.34,-.41,1.58,'打开分屏，拖动中线，看前景画布和后方木架如何从点云变成连续表面。']]},
 {file:'hall',author:'Sergej Majboroda',source:'music_hall_01',stops:[
 ['中轴全景',0,.055,1,'点箭头或按 A / D 侧移。近处椅背移动更快，远处的管风琴几乎留在原地。'],
 ['水晶吊灯',0,1.05,1.64,'放大灯饰，再减小高斯尺寸。细小高光怎样变成可辨认的独立光点？'],
 ['舞台与琴管',0,.095,3.25,'在分屏里对比琴管边缘。相邻高斯的覆盖范围会影响细线的连续性。'],
 ['金饰与拱窗',1.19,.34,2.05,'把采样比例降到 10%，观察墙面大色块和浮雕细纹，哪种细节先消失？']]}
]
const vs=`#version 300 es
precision highp float;
uniform sampler2D photo,depthMap;
uniform mat3 view;
uniform vec2 size,origin,stepUV,shift;
uniform int columns;
uniform float focal,scale,density,lod;
uniform highp int mode;
uniform bool showDepth,section;
uniform mat3 orbit;
out vec3 rgb;
out vec3 conic;
out float diameter;
const float tau=6.283185307;
void main(){
 vec2 ij=vec2(gl_VertexID%columns,gl_VertexID/columns);
 vec2 uv=origin+(ij+.5)*stepUV;
 vec3 seed=fract(vec3(uv.xyx)*vec3(1031.3,3543.7,783.31));
 seed+=dot(seed,seed.yzx+33.33);
 vec3 random=fract((seed.xxy+seed.yzz)*seed.zyx);
 gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=1.;
 if(random.z>density)return;
 uv+=(random.xy-.5)*stepUV*.32;
 vec2 a=(uv-.5)*vec2(tau,-.5*tau);
 vec2 s=sin(a),c=cos(a);
 vec3 ray=vec3(s.x*c.y,s.y,c.x*c.y);
 float inv=.1+.9*textureLod(depthMap,uv,0.).r;
 vec3 p=view*ray-vec3(shift*inv,0.);
 if(section){
  // Freeze a camera frustum and orbit around its reconstructed samples.
  if(p.z<.1 || p.x<-.52*p.z || p.x>1.15*p.z || abs(p.y)>.83*p.z)return;
  p=orbit*(p-vec3(0,0,4.7*inv))+vec3(0,0,15.*inv);
 }
 if(p.z<.1)return;
 vec2 xy=p.xy/p.z;
 vec2 px=xy*focal;
 if(any(greaterThan(abs(px),.5*size+80.)))return;
 gl_Position=vec4(2.*px/size,0.,1.);
 vec3 east=view*vec3(c.x,0.,-s.x);
 vec3 up=view*vec3(-s.x*s.y,c.y,-c.x*s.y);
 // Perspective Jacobian applied to the two local tangent axes and normal.
 mat3x2 J=mat3x2(vec2(1,0),vec2(0,1),-xy)*(focal/p.z);
 if(section){
  // Tilt tangent planes using the inverse-depth gradient. Clamp discontinuities
  // so a foreground edge cannot stretch across an unknown surface.
  vec2 du=vec2(1./2048.,0.),dv=vec2(0.,1./1024.);
  float gu=textureLod(depthMap,uv+du,0.).r-textureLod(depthMap,uv-du,0.).r;
  float gv=textureLod(depthMap,uv-dv,0.).r-textureLod(depthMap,uv+dv,0.).r;
  vec2 slope=clamp(vec2(gu/max(c.y,.1),gv)*(.9*1024./tau/inv),-3.,3.);
  east=orbit*(east-view*ray*slope.x);
  up=orbit*(up-view*ray*slope.y);
 }
 vec2 sigma=stepUV*vec2(tau*max(c.y,.02),.5*tau)*scale*.77;
 mat3x2 A=J*mat3(east*sigma.x,up*sigma.y,(section?orbit*view*ray:view*ray)*min(sigma.x,sigma.y)*.28);
 mat2 cov=A*transpose(A)+mat2(.065);
 if(mode==0)cov=mat2(.85);
 float trace=cov[0].x+cov[1].y;
 float eigen=.5*(trace+sqrt(max(0.,trace*trace-4.*determinant(cov))));
 diameter=clamp(ceil(5.4*sqrt(eigen)),2.,100.);
 gl_PointSize=diameter;
 mat2 q=inverse(cov);
 conic=vec3(q[0].x,2.*q[0].y,q[1].y);
 rgb=textureLod(photo,uv,lod).rgb;
 if(mode==0)rgb*=1.4;
 if(showDepth)rgb=mix(vec3(.07,.13,.25),vec3(.99,.74,.38),sqrt(inv-.1));
}`
const fs=`#version 300 es
precision highp float;
in vec3 rgb,conic;
in float diameter;
uniform highp int mode;
uniform float opacity;
out vec4 color;
void main(){
 vec2 d=(gl_PointCoord-.5)*vec2(1,-1)*diameter;
 float r=dot(conic,vec3(d.x*d.x,d.x*d.y,d.y*d.y));
 if(r>7.29)discard;
 float w=mode==1?1.-smoothstep(.025,.23,abs(sqrt(r)-1.25)):exp(-.5*r);
 color=vec4(rgb,w*opacity);
}`
const {sin,cos,PI}=Math
const base=import.meta.env.BASE_URL+'interiors/'
export function interiorRenderer(canvas){
 const gl=canvas.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true})
 const program=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(program,s)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const uniforms={}
 const loc=name=>uniforms[name]??=gl.getUniformLocation(program,name)
 gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 const textures=[gl.createTexture(),gl.createTexture()]
 function upload(image,slot){
  gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,textures[slot])
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,slot?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR)
  if(!slot)gl.generateMipmap(gl.TEXTURE_2D)
  gl.uniform1i(loc(slot?'depthMap':'photo'),slot)
 }
 const tiles=[]
 for(let y=0;y<32;y++)for(let x=0;x<64;x++){
  const u=(x+.5)/64,v=(y+.5)/32,l=(u-.5)*2*PI,b=(.5-v)*PI
  tiles.push({x,y,dx:sin(l)*cos(b),dy:sin(b),dz:cos(l)*cos(b),width:Math.max(.05,cos(b))})
 }
 let request=0,ready=false,res=0
 async function load(id,update){
  const ticket=++request
  ready=false
  if(id<0)return
  const file=rooms[id].file
  async function decode(suffix){
   const img=new Image();img.src=base+file+suffix;await img.decode();return img
  }
  const [lite,depth]=await Promise.all([decode('-lite.jpg'),decode('-depth.png')])
  if(ticket!==request)return
  const ctx=document.createElement('canvas').getContext('2d')
  ctx.canvas.width=64;ctx.canvas.height=32;ctx.drawImage(depth,0,0,64,32)
  const depths=ctx.getImageData(0,0,64,32).data
  for(const t of tiles)t.inv=depths[(t.y*64+t.x)*4]
  tiles.sort((a,b)=>a.inv-b.inv)
  upload(depth,1);upload(lite,0);res=lite.width;ready=true;update(res)
  if(gl.getParameter(gl.MAX_TEXTURE_SIZE)<8192||navigator.connection?.saveData)return
  try{
   const hd=await decode('.jpg')
   if(ticket!==request)return
   upload(hd,0);res=hd.width;update(res)
  }catch{if(ticket===request)update(res)}
 }
 function render(state,moving){
  if(!ready)return 0
  const {yaw:a,pitch:b,zoom,scale,opacity,density,mode,split,depth,slide}=state
  const w=canvas.width,h=canvas.height
  const section=state.section
  const focal=section?Math.min(w*.91,h*1.26)*state.magnification:Math.max(w*.465,h*.56)*zoom
  const r=state.orbit,s=state.tilt
  gl.uniform1i(loc('section'),section)
  gl.uniformMatrix3fv(loc('orbit'),false,[cos(r),-sin(r)*sin(s),sin(r)*cos(s),0,cos(s),sin(s),-sin(r),-cos(r)*sin(s),cos(r)*cos(s)])
  const view=[cos(a),-sin(a)*sin(b),sin(a)*cos(b),0,cos(b),sin(b),-sin(a),-cos(a)*sin(b),cos(a)*cos(b)]
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT)
  gl.uniformMatrix3fv(loc('view'),false,view)
  gl.uniform2f(loc('size'),w,h);gl.uniform2f(loc('shift'),slide,0)
  gl.uniform1f(loc('focal'),focal);gl.uniform1f(loc('scale'),section?scale*1.32:scale)
  gl.uniform1f(loc('opacity'),opacity);gl.uniform1f(loc('density'),density)
  gl.uniform1i(loc('showDepth'),depth)
  const visible=tiles.filter(t=>{
   let z=t.dx*view[2]+t.dy*view[5]+t.dz*view[8]
   const x=Math.abs(t.dx*view[0]+t.dz*view[6]),y=Math.abs(t.dx*view[1]+t.dy*view[4]+t.dz*view[7])
   if(section)return z>0&&x<(z+.08)*1.15+.085&&y<(z+.08)*.83+.085
   return z>0&&x<(z+.08)*w/(2*focal)+.085+Math.abs(slide)&&y<(z+.08)*h/(2*focal)+.085
  })
  function draw(m){
   const n=section?Math.round((m===2?(moving?22:46):m===1?8:17)*Math.sqrt(state.magnification)):Math.min(res/64,Math.max(7,Math.round(focal*PI/32/(m===2?(moving?1.7:.61):m===1?7:3.65))))
   gl.uniform1i(loc('mode'),m);gl.uniform1f(loc('lod'),Math.max(0,Math.log2(res/64/n)-.6))
   let total=0
   for(const t of visible){
    const columns=Math.max(2,Math.round(n*t.width))
    gl.uniform1i(loc('columns'),columns)
    gl.uniform2f(loc('origin'),t.x/64,t.y/32);gl.uniform2f(loc('stepUV'),1/(64*columns),1/(32*n))
    gl.drawArrays(gl.POINTS,0,n*columns);total+=n*columns
   }
   return Math.round(total*density)
  }
  if(split!==null){
   gl.enable(gl.SCISSOR_TEST)
   const line=Math.round(w*split)
   gl.scissor(0,0,line,h);draw(mode===2?0:mode)
   gl.scissor(line,0,w-line,h);const count=draw(2)
   gl.disable(gl.SCISSOR_TEST);return count
  }
  return draw(mode)
 }
 return {load,render}
}
