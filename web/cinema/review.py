import av,numpy as np,cv2 as cv,sys,json
from pathlib import Path
cv.setNumThreads(3)
out=Path('output')
def review(file):
 c=av.open(str(file))
 v=c.streams.video[0];a=c.streams.audio[0]
 v.thread_type="AUTO"
 v.thread_count=4
 assert v.codec_context.name=='h264' and a.codec_context.name=='aac'
 assert v.average_rate==30 and a.sample_rate==48000
 assert a.duration*a.time_base==v.duration*v.time_base==30
 assert a.start_time==v.start_time==0
 n=0;imgs=[];delta=[];means=[];prev=None
 for f in c.decode(video=0):
  assert abs(float(f.pts*f.time_base)-n/30)<1e-5
  mini=f.reformat(width=320,height=180,format='bgr24').to_ndarray()
  if file.name=='Northstar.mp4':imgs.append(cv.resize(mini,(160,90),interpolation=cv.INTER_AREA))
  active=mini[24:156]
  means.append(float(active.mean()))
  if prev is not None:delta.append(round(float(cv.absdiff(active,prev).mean()),3))
  prev=active;n+=1
 assert n==900
 c.close()
 c=av.open(str(file));audio=np.concatenate([f.to_ndarray() for f in c.decode(audio=0)],axis=1)
 assert audio.shape[1]>=1440000 and audio.shape[0]==2
 print(file,n,v.width,v.height,'peak',abs(audio).max(),'largest changes',sorted((i+1,d) for i,d in enumerate(delta) if d>27),'low light',[i for i,x in enumerate(means[:745]) if x<5],'frozen',[i+1 for i,x in enumerate(delta[:749]) if x<.05],flush=True)
 if imgs:
  for j in range(9):
   cv.imwrite(f'tmp/frames-{j}.jpg',np.vstack([np.hstack(imgs[k:k+10]) for k in range(j*100,j*100+100,10)]))
 (Path('tmp')/(file.stem+'.json')).write_text(json.dumps(dict(means=means,deltas=delta)))
if __name__=='__main__':
 for name in ['Northstar','Northstar-Clean','Northstar-UHD']:review(out/(name+'.mp4'))
