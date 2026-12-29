const {cos:C,sin:S,PI,sqrt}=Math,T=2*PI
export function scene(id){
 let seed=8721, data=[]
 const r=()=> (seed=seed*16807%2147483647)/2147483647,j=()=>r()-.5,pick=a=>a[Math.floor(r()*a.length)]
 function dot(x,y,z,c,w,h=w,a=0,o=.84,b=1){
  let n=parseInt(c,16)
  data.push([x,y,z,w*C(a),w*S(a),0,-h*S(a),h*C(a),0,0,0,h,(n>>16)*b/255,((n>>8)&255)*b/255,(n&255)*b/255,o])
 }
 function shell(n,x,y,z,l,h,d,a,paint){
  for(let i=0;i<n;i++){
   let v=j()*2,t=T*r(),u=sqrt(1-v*v)*C(t),q=sqrt(1-v*v)*S(t)
   let X=x+l*u*C(a)-h*v*S(a),Y=y+l*u*S(a)+h*v*C(a)
   let [color,w=.032,m=.015,angle=a,light=1,opacity=.88]=paint(u,v,q,X,Y)
   dot(X,Y,z+d*q,color,w,m,angle,opacity,light*(.84+.21*v-.12*u+.13*Math.abs(q)+j()*.45))
  }
 }
 if(id===0){
 const sea=['00dcf9','00acf3','0765bb','32efff','067cd9'],ink=['082347','062d54','063e71','0a5182'],fire=['ff8427','ffae39','ff6711','ffcc66'],ice=['fffce0','fffefa','beeafa']
 // Perch, bark and toes
 for(let i=0;i<5000;i++){
 let x=j()*5,t=r()*T,d=.09+.04*C(x*2)+j()*.025
 dot(x,-1.48+.11*x+.08*S(x*3)+d*C(t),d*S(t),pick(C(t)>.4?['d3ab77','ad8560','88bbab','aecee3']:['49435a','66504e','324359']),.045,.009,.12+.2*C(3*x),.78,(1-.32*Math.abs(x))*(1+j()))
 }
 for(let side of [-1,1]){
 for(let i=0;i<700;i++){
 let t=r(),f=i%3
 dot(.24+.14*side-t*.21+j()*.043,-1.04-t*.35+j()*.04,.21*side,pick(fire),.023,.012,1)
 dot(.17+.13*side-f*.09+.06*C(t*3)+j()*.02,-1.43+.14*S(t*3),side*.19+.16*C(t*3),pick(fire),.019,.009,t*3)
 }
 shell(1700,1.19,-1.02,side*.17,.94,.16,.082,-.69,(u,v)=>[pick(v>.55?sea:ink),.062,.012,-.69])
 }
 shell(11400,.15,-.24,0,1.23,.735,.704,-.94,(u,v,q,x,y)=>{
 let white=y>.03&&x<-.34+.25*y+j()*.07
 return [pick(white?ice:v>.37+j()*.14?sea:fire),.034+r()*.032,.014,-1.1+u*.52+j()*.45,white?1.2:1]
 })
 for(let side of [-1,1]){
 shell(5600,.59,-.275,side*.495,1.02,.443,.215,-.77,(u,v,q)=>{
 let spot=r()<.14&&u<.24
 return [pick(spot||v>.57?sea:ink),spot?.023:.056,.013,-.8+v*.39+j()*.25,spot?1.45:1.08]
 })
 for(let k=0;k<8;k++){
 let a=-.96+k*.063
 shell(320,.746+k*.064,-.686+k*.048,side*(.65-k*.027),.576,.055,.034,a,(u,v)=>[pick(v>.5?sea:ink),.043,.008,a])
 }
 }
 shell(9200,-.49,.89,0,.785,.68,.651,-.14,(u,v,q,x,y)=>{
 let stripe=y-.12*x+j()*.065
 let color=stripe>1.17?(r()<.44?sea:ink):stripe> .91?ink:x<-.41&&stripe>.62?fire:stripe>.59&&x>-.39?ice:ink
 return [pick(color),.024+r()*.023,.011,-.15-u*.44+j()*.36,color===sea?1.5:1.08]
 })
 for(let side of [-1,1]){
 shell(650,-.832,.962,side*.565,.157,.149,.074,0,(u,v)=>[u*u+v*v>.75?'4daabc':'030b17',.016,.012])
 shell(95,-.879,1.019,side*.635,.034,.028,.018,0,()=>['ffffff',.009,.007,0,1.6])
 }
 for(let i=0;i<2900;i++){
 let t=r(),v=r()*T,d=.15*(1-t)**.85
 dot(-1.035-t*1.54,.889-.197*t+d*C(v),d*S(v),C(v)>.7?'6798b8':C(v)<-.42?'bd622f':'0d233e',.035,.008,.13,.96,.7+r()*.55)
 }
 }else if(id===1){
 for(let i=0;i<9400;i++){
 let t=r()*T,a=r()*1.68,l=1.28*S(a)*(1+.032*C(t*24)),y=.23+1.08*C(a)+.085*S(t*12)*S(a)**6
 dot(l*C(t),y,l*S(t),pick(['ffaeda','de66fa','91caff','ff94bf']),.032,.021,t,.23,.8+r()*.4)
 }
 for(let k=0;k<46;k++){
 let t=k*T/46,l=r()*.96+.19,h=r()*1.38+.81
 for(let i=0;i<245;i++){
 let u=i/245
 dot(l*C(t)+.15*S(8*u+t)+u*u*.39+j()*.027,.29-h*u,l*S(t)+.14*C(7*u+t),pick(['ffa6da','ff70b2','b095ff','7ceaff']),.022,.009,1.6,.64,1.18-u*.68)
 }}
 }else{
 shell(15000,0,0,0,1.16,1.16,1.16,.29,(u,v,q)=>[v>.48?'8fcbd6':pick(['ffe1aa','ffcc87','ef9a66']),.042,.025,.29,.94+.16*S(70*v)+.08*C(136*v)])
 for(let i=0;i<16000;i++){
 let t=r()*T,l=pick([1.48+r()*.38,1.96+r()*.46,2.49+r()*.09]),x=C(t)*l,y=S(t)*.29*l+j()*.027
 dot(.958*x-.286*y,.286*x+.958*y,.957*S(t)*l,l>1.9?'97d9fc':'ffe0af',.022,.011,.29,.66,.8+.28*S(l*96)+j()*.46)
 }}
 // Sparse, detached samples emphasize the individual kernels.
 let count=data.length
 for(let i=0;i<count*.14;i++){
 let d=data[Math.floor(r()*count)],a=r()*T,h=r()**3*1.07,w=.004+r()**3*.016
 data.push([d[0]+h*C(a),d[1]+h*S(a),d[2]+j()*h,w,0,0,0,w,0,0,0,w,...d.slice(12,15).map(x=>x*1.48),.24+r()*.62])
 }
 for(let i=data.length-1;i>0;i--){let k=Math.floor(r()*(i+1));[data[i],data[k]]=[data[k],data[i]]}
 return data
}
