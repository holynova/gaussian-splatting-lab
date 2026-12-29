import {Matrix4} from 'three'
const vertex=`#version 300 es
layout(location=0) in vec2 corner;
layout(location=1) in vec3 center;
layout(location=2) in vec3 a;
layout(location=3) in vec3 b;
layout(location=4) in vec3 c;
layout(location=5) in vec4 rgba;
uniform mat4 view;
uniform vec2 size;
uniform float scale,zoom;
uniform highp int mode;
out vec2 uv;
out vec4 color;
void main(){
 vec3 p=mat3(view)*center;
 float z=8.-p.z, f=zoom/z;
 // Local Jacobian of perspective, composed with the camera rotation
 mat3x2 J=f*mat3x2(vec2(1,0),vec2(0,1),p.xy/z)*mat3(view);
 mat3x2 axes=J*mat3(a,b,c)*scale;
 mat2 cov=axes*transpose(axes)+mat2(.24);
 // Cholesky factor of the screen-space covariance
 float x=sqrt(cov[0][0]),y=cov[0][1]/x;
 mat2 L=mat2(x,y,0,sqrt(max(.01,cov[1][1]-y*y)));
 uv=corner*3.;
 vec2 delta=mode==0?uv*max(.65,zoom/3200.):L*uv;
 gl_Position=vec4(2.*(p.xy*f+delta)/size,0,1);
 color=rgba;
}`
const fragment=`#version 300 es
precision highp float;
in vec2 uv;
in vec4 color;
uniform highp int mode;
uniform float opacity;
out vec4 pixel;
void main(){
 float d=dot(uv,uv);
 if(d>9.) discard;
 float k=exp(-.5*d);
 if(mode==1) k=1.-smoothstep(.04,.24,abs(sqrt(d)-1.65));
 pixel=vec4(color.rgb,min(1.,color.a*opacity*k));
}`
export function renderer(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,preserveDrawingBuffer:true})
 if(!gl)throw Error('需要启用 WebGL 2')
 const program=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
 const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
 gl.attachShader(program,s)
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program)
 const loc=name=>gl.getUniformLocation(program,name)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW)
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 for(let i=1;i<=5;i++){
 gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===5?4:3,gl.FLOAT,false,64,12*(i-1));gl.vertexAttribDivisor(i,1)
 }
 gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 let last,buffer,depth,order,oldKey
 return (points,{yaw=0,pitch=0,zoom=1,mode=2,scale=1,opacity=1,density=1}={})=>{
 let w=canvas.width,h=canvas.height,n=Math.round(density*points.length)
 let matrix=new Matrix4().makeRotationX(pitch).multiply(new Matrix4().makeRotationY(yaw)).elements
 let key=[yaw,pitch,n].join()
 if(last!==points||oldKey!==key){
 if(last!==points||order.length!==n){
 order=Uint32Array.from({length:n},(_,i)=>i);depth=new Float32Array(n);buffer=new Float32Array(n*16)
 }
 for(let i=0;i<n;i++){
 let p=points[i];depth[i]=matrix[2]*p[0]+matrix[6]*p[1]+matrix[10]*p[2]
 }
 order.sort((a,b)=>depth[a]-depth[b]||a-b)
 for(let i=0;i<n;i++)buffer.set(points[order[i]],i*16)
 gl.bufferData(gl.ARRAY_BUFFER,buffer,gl.DYNAMIC_DRAW)
 last=points;oldKey=key
 }
 gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT)
 gl.uniformMatrix4fv(loc('view'),false,matrix)
 gl.uniform2f(loc('size'),w,h)
 gl.uniform1f(loc('zoom'),Math.min(w/5.55,h/4.35)*8*zoom)
 gl.uniform1f(loc('scale'),scale);gl.uniform1f(loc('opacity'),opacity);gl.uniform1i(loc('mode'),mode)
 gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)
 return n
 }
}
