"""Conform original canvas frames, grade and render HD and UHD in separate passes."""
from pathlib import Path
import av,cv2 as cv,numpy as np,wave,sys
from PIL import Image,ImageFont,ImageDraw
from functools import lru_cache
cv.setNumThreads(4)
out=Path('output')
def ease(x):
 x=min(1,max(0,x));return x*x*(3-2*x)
@lru_cache(None)
def font(sz,style):
 return ImageFont.truetype('C:/Windows/Fonts/'+style+'.ttf',sz*2)
def lettering(draw,text,y,sz,track,level,face='seguisb'):
 f=font(sz,face)
 widths=[f.getlength(ch) for ch in text]
 x=1920-(sum(widths)+track*2*(len(text)-1))/2
 for ch,w in zip(text,widths):
  draw.text((round(x),y*2),ch,font=f,anchor='ls',fill=int(255*level))
  x+=w+2*track
def card(n,clean=False):
 # Centre the mark on the type axis, with a narrow travelling specular highlight.
 im=Image.new('L',(3840,2160));d=ImageDraw.Draw(im)
 t=n/30
 if n<90:
  fade=ease((90-n)/9);r=140+20*ease(t/.78);x=1920;y=810 if clean else 738
  def mark(a):
   return [(x+a*r*np.sin(k*np.pi/4)*(.199 if k%2 else .9),y+a*r*np.cos(k*np.pi/4)*(.199 if k%2 else 1)) for k in range(8)]
  d.polygon(mark(1),int(255*ease((n+1)/6)));d.polygon(mark(.665),0)
  lettering(d,'NORTHSTAR',635 if clean else 600,109,29+3*ease(t/3),ease((n-2)/11))
  if not clean:lettering(d,'THE WORLD IS YOURS TO DISCOVER',681,25,5,.88*ease((n-12)/10),'segoeui')
 else:
  t-=3;fade=ease((n-89)/7)*ease((149-n)/9)
  lettering(d,'A GAME BY',485,28,10,.81)
  lettering(d,'MUTASIM UR REHMAN',605,78,4.5+ease(t/2),1)
 mask=np.array(im)
 yy,xx=np.mgrid[:135,:240].astype('float32')
 glow=np.exp(-((xx-120)/66)**2-((yy-62)/41)**2)
 bg=np.array([13,9,6],np.float32)+glow[...,None]*[10,9,8]
 m=cv.resize(mask,(240,135),interpolation=cv.INTER_AREA)
 bg+=cv.GaussianBlur(m,(0,0),3)[:,:,None]*np.array([.08,.12,.15])
 frame=cv.resize(bg.astype('uint8'),(3840,2160))
 j,i=np.where(mask>0)
 a=mask[j,i,None]/255
 highlight=np.exp(-((i-(-150+2100*t))/380)**2) if n<90 else np.zeros(len(i))
 ink=([167,213,235] if n<90 else [219,235,244])+highlight[:,None]*[65,41,25]
 if n<90 and not clean:ink[j>1240]=[206,213,217]
 elif n>=90:ink[j<1000]=[158,201,229]
 frame[j,i]=frame[j,i]*(1-a)+np.clip(ink,0,255)*a
 return cv.convertScaleAbs(frame,alpha=fade)
def grade(frame,i):
 # Keep blue shadow detail in rain and roll the brightest skies into warm ivory.

 lut=np.arange(256,dtype=np.float32)
 def tone(ch,gain,low):
  x=lut/255
  return np.clip(low*(1-x)**3+gain*255*(x+.125*x*(1-x)*(2*x-1)),0,255).astype('uint8')
 return cv.LUT(frame,np.stack([tone(0,.96,6),tone(0,.994,3),tone(0,1.015,1)],axis=1).reshape(1,256,3),dst=frame)
class Output:
 def __init__(self,name,w):
  self.path=out/(name+'.mp4');self.w=w
  self.file=av.open(str(self.path),'w',options={'movflags':'+faststart'})
  v=self.v=self.file.add_stream('h264_nvenc',rate=30)
  v.width=w;v.height=w*9//16;v.pix_fmt='yuv420p'
  v.bit_rate=(92000000 if w==3840 else 17800000)
  v.options={'preset':'p5','rc':'vbr','cq':'16' if w==3840 else '17','profile':'high','g':'60','bf':'0','surfaces':'4','rc-lookahead':'0','tune':'ll','spatial_aq':'1'}
  v.codec_context.colorspace=1;v.codec_context.color_primaries=1;v.codec_context.color_trc=1
  a=self.a=self.file.add_stream('aac',rate=48000);a.layout='stereo';a.bit_rate=320000
  self.pos=0
 def push(self,x,k):
  frame=av.VideoFrame.from_ndarray(x,format='bgr24').reformat(format='yuv420p',dst_colorspace='ITU709')
  frame.pts=k
  self.file.mux(self.v.encode(frame))
  while self.pos<(k+1)*1600:
   raw=sound[:,self.pos:self.pos+1024]
   af=av.AudioFrame.from_ndarray(np.ascontiguousarray(raw),format='fltp',layout='stereo')
   af.sample_rate=48000;af.pts=self.pos;self.pos+=af.samples
   self.file.mux(self.a.encode(af))
 def close(self):
  self.file.mux(self.v.encode());self.file.mux(self.a.encode());self.file.close()
def conform():
 global sound
 with wave.open(str(out/'Bearings.wav')) as f:sound=np.frombuffer(f.readframes(1440000),np.int16).reshape(-1,2).T.astype('float32')/32768
 master=Output('Northstar-UHD',3840) if 'uhd' in sys.argv else None
 main,clean=(None,None) if master else (Output('Northstar',1920),Output('Northstar-Clean',1920))
 k=0
 for i in range(14):
  paths=sorted((out/'negatives'/str(i)).glob('*.jpg'),key=lambda x:int(x.stem))
  print(i,len(paths),flush=True)
  for j,p in enumerate(paths):
   assert j==int(p.stem)
   raw=cv.imread(str(p),cv.IMREAD_COLOR if master else cv.IMREAD_REDUCED_COLOR_2);assert raw.shape==((1608,3840,3) if master else (804,1920,3)),raw.shape
   picture=grade(raw,i)
   if master and (i,j) in [(0,61),(4,13),(13,23)]:
    cv.imwrite(str(out/f'Still-{i}.jpg'),picture,[cv.IMWRITE_JPEG_QUALITY,97])
   pad=276 if master else 138
   full=cv.copyMakeBorder(picture,pad,pad,0,0,cv.BORDER_CONSTANT)
   if k<14 or k>744:full=cv.convertScaleAbs(full,alpha=ease(k/14)*ease((750-k)/6))
   if master:master.push(full,k)
   else:main.push(full,k);clean.push(full,k)
   del raw,picture,full
   k+=1
 assert k==750,k
 for n in range(150):
  full=card(n)
  hd=cv.resize(full,(1920,1080),interpolation=cv.INTER_AREA)
  if master:master.push(full,k)
  else:main.push(hd,k);clean.push(cv.resize(card(n,True),(1920,1080),interpolation=cv.INTER_AREA) if n<90 else hd,k)
  k+=1
 for stream in [master,main,clean]:
  if stream:stream.close()
if __name__=='__main__':
 if 'test' in sys.argv:
  for n in [36,115]:cv.imwrite(f'tmp/card{n}.jpg',cv.resize(card(n),(960,540),interpolation=cv.INTER_AREA))
  print(cv.imread('output/negatives/3/15.jpg').shape)
 else:conform()


