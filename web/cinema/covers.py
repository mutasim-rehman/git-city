from pathlib import Path
import cv2 as cv,numpy as np
from PIL import Image,ImageDraw
from finish import lettering
out=Path('output')
previews=[]
for i,name,y,x in [(0,'Meridian',930,480),(4,'After-Rain',213,670),(13,'Last-Light',930,360)]:
 image=cv.imread(str(out/f'Still-{i}.jpg'))
 image=cv.resize(image[:,x:x+2858],(1920,1080),interpolation=cv.INTER_AREA)
 t=np.linspace(0,1,1080)
 if y<500:t=t[::-1]
 a=(np.clip((t-.505)/.49,0,1)**1.32*.89)[:,None,None]
 image=(image*(1-a)+np.array([17,11,6])*a).astype('uint8')
 mask=Image.new('L',(3840,2160));d=ImageDraw.Draw(mask)
 lettering(d,'NORTHSTAR',y,121,30,1)
 mid=760 if y>500 else 326
 def star(r):
  return [(1920+np.sin(j*np.pi/4)*r*(.197 if j%2 else .91),2*mid+np.cos(j*np.pi/4)*r*(.197 if j%2 else 1)) for j in range(8)]
 d.polygon(star(114),255);d.polygon(star(70),0)
 alpha=cv.resize(np.array(mask),(1920,1080),interpolation=cv.INTER_AREA)
 image=cv.multiply(image,cv.merge([255-cv.GaussianBlur(alpha,(0,0),9)]*3),scale=1/255)
 a=alpha[:,:,None]/255
 pic=(image*(1-a)+np.array([191,228,252])*a).astype('uint8')
 cv.imwrite(str(out/('Thumbnail-'+name+'.jpg')),pic,[cv.IMWRITE_JPEG_QUALITY,96])
 previews.append(cv.resize(pic,(480,270),interpolation=cv.INTER_AREA))
cv.imwrite('tmp/covers.jpg',np.vstack(previews))
