import OpenEXR, numpy as np, torch
from PIL import Image,ImageFilter
from scipy.ndimage import map_coordinates
from transformers import AutoModelForDepthEstimation,AutoImageProcessor
from pathlib import Path
target=Path(__file__).resolve().parents[1]/'public/interiors'
device='mps' if torch.backends.mps.is_available() else 'cpu'
model=AutoModelForDepthEstimation.from_pretrained('model').eval().to(device)
proc=AutoImageProcessor.from_pretrained('model',use_fast=False)
def dirs(yaw,pitch):
 s,c=np.sin(yaw),np.cos(yaw)
 a,b=np.sin(pitch),np.cos(pitch)
 return np.array([[c,0,-s],[-s*a,b,-c*a],[s*b,a,c*b]],dtype=np.float32)
def sample(im,d):
 x,y,z=d
 h,w=im.shape[:2]
 tx=(.5+np.arctan2(x,z)/(2*np.pi))*w
 ty=(.5-np.arctan2(y,np.hypot(x,z))/np.pi)*h
 return np.stack([map_coordinates(im[:,:,k],[ty,tx],order=1,mode='grid-wrap') for k in range(3)],-1)
def depth(im,name):
 size=2048
 lon,lat=np.meshgrid((np.arange(size)/size-.5)*np.pi*2,(.5-np.arange(size//2)*2/size)*np.pi)
 rays=np.stack([np.sin(lon)*np.cos(lat),np.sin(lat),np.cos(lon)*np.cos(lat)]).astype('f').reshape(3,-1)
 grid=np.linspace(-1.25,1.25,700,dtype='f')
 xx,yy=np.meshgrid(grid,-grid)
 inp=np.stack([xx,yy,xx*0+1]).reshape(3,-1)
 weights=np.zeros(size*size//2,'f');result=weights.copy()
 for j,(yaw,pitch) in enumerate([(i*np.pi/4,0) for i in range(8)]+[(0,np.pi/2),(0,-np.pi/2)]):
  R=dirs(yaw,pitch)
  rgb=sample(im,R.T@inp).reshape(700,700,3)
  with torch.no_grad():
   inputs=proc(images=rgb,return_tensors='pt').to(device)
   pred=model(**inputs).predicted_depth[0].cpu().numpy()
  x,y,z=R@rays
  mask=(z>.475)&(abs(x)<z*1.24)&(abs(y)<z*1.24)
  u=x[mask]/z[mask];v=y[mask]/z[mask]
  value=map_coordinates(pred,[(1.25-v)/2.5*(len(pred)-1),(u+1.25)/2.5*(len(pred)-1)],order=1)
  w=(1.25-abs(u))**2*(1.25-abs(v))**2
  if j:
   common=weights[mask]>.004
   a=value[common][::10];b=(result[mask][common]/weights[mask][common]/z[mask][common])[::10]
   slope=np.clip(np.cov(a,b)[0,1]/(np.var(a)+1e-5),.35,2.6)
   value=slope*value+np.median(b-slope*a)
  result[mask]+=w*value*z[mask];weights[mask]+=w
  print(name,j,flush=True)
 d=(result/weights).reshape(size//2,size)
 lo,hi=np.percentile(d,[1,99.9])
 dep=Image.fromarray(np.clip((d-lo)*255/(hi-lo),0,255).astype('uint8'))
 dep.save(target/(name+'-depth.png'),optimize=True)
 dep.resize((800,400)).save(name+'-d.png')
for name,file,exposure in [('hall','music_hall_01',1.36),('studio','artist_workshop',2.5)]:
 img=OpenEXR.File(file+'.exr').channels()['RGB'].pixels
 rgb=np.empty(img.shape,'uint8')
 for i in range(0,4096,128):
  a=np.maximum(img[i:i+128].astype('f')*exposure,0)
  a=np.maximum(a-.004,0)
  rgb[i:i+128]=np.clip(255*((a*(6.2*a+.5))/(a*(6.2*a+1.7)+.06)),0,255)
 del img
 im=Image.fromarray(rgb)
 im.resize((1200,600)).save(name+'-view.jpg',quality=94)
 im.resize((4096,2048),Image.Resampling.LANCZOS).save(target/(name+'-lite.jpg'),quality=90,subsampling=0)
 im.filter(ImageFilter.UnsharpMask(1.3,65,3)).save(target/(name+'.jpg'),quality=94,subsampling=0)
 depth(rgb,name)
