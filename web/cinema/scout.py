import cv2 as c,numpy as np
from pathlib import Path
def sheet():
 rows=[]
 for i in range(14):
  frames=sorted(Path('output/negatives',str(i)).glob('*.jpg'),key=lambda f:int(f.stem))
  if not frames:continue
  rows.append(np.hstack([c.resize(c.imread(str(frames[j]),c.IMREAD_REDUCED_COLOR_4),(352,148)) for j in [0,len(frames)//2,-1]]))
 c.imwrite('tmp/scouts.jpg',np.vstack(rows))
if __name__=='__main__':sheet()
