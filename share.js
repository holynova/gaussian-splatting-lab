import QRCode from 'qrcode'
const url='https://tools.xiaosang.cc/gaussian-splatting-lab/'
const track=name=>window.umami?.track(name,{scope:'site'})
export async function share(view,name){
 const dialog=document.querySelector('#card'),get=s=>dialog.querySelector(s)
 const status=t=>get('p').textContent=t
 dialog.showModal();track('share_card_open')
 dialog.onclick=e=>{if(e.target===dialog && !dialog.matches(':hover'))dialog.close()}
 get('img').hidden=true;get('#save').disabled=true;get('#native').hidden=true
 get('#copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(url);status('链接已复制');track('share_link_copy')}catch{status(url)}
 }
 status('正在生成分享卡片…')
 try{
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1220
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#091523';ctx.fillRect(0,0,1080,1220)
 const label=(text,x,y,size,c='#ffffff')=>{ctx.font=size+'px system-ui';ctx.fillStyle=c;ctx.fillText(text,x,y)}
 label('3DGS LAB    /    '+name,60,80,30,'#69e9df')
 label('高斯泼溅实验室',60,174,68)
 const scale=Math.min(1080/view.width,680/view.height)
 ctx.drawImage(view,540-view.width*scale/2,530-view.height*scale/2,view.width*scale,view.height*scale)
 label('从点云、投影椭圆到连续的画面',60,944,41)
 label('扫码旋转场景，亲手调节高斯尺寸和透明度。',60,1015,32,'#a8bfce')
 label(url,60,1135,27,'#69e9df')
 const qr=await QRCode.toCanvas(url,{width:228,margin:4})
 ctx.drawImage(qr,810,935)
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 if(!blob)throw Error()
 const file=new File([blob],'3dgs.png',{type:blob.type}),src=URL.createObjectURL(file)
 get('img').src=src;get('img').hidden=false
 dialog.onclose=()=>setTimeout(()=>URL.revokeObjectURL(src),3000)
 get('#save').disabled=false
 get('#save').onclick=()=>{const a=document.createElement('a');a.download=file.name;a.href=src;a.click();status('已发起下载');track('share_card_download')}
 if(navigator.canShare?.({files:[file]})){
 get('#native').hidden=false
 get('#native').onclick=async()=>{try{await navigator.share({files:[file],title:'高斯泼溅实验室',url});track('share_card_native')}catch{status('分享已取消，可下载图片或复制链接')}}
 }
 status('分享卡片已生成')
 }catch{status('生成失败，可复制链接分享')}
}
