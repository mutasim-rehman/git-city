"""Northstar / Bearings. 48 kHz stereo score and Foley, no external samples."""
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io.wavfile import write
from pathlib import Path
R=48000
rng=np.random.default_rng(475)
mix=np.zeros((30*R,2))
room=mix.copy()
def time(d):return np.arange(round(R*d))/R
def noise(t,a,b):
 x=sosfilt(butter(2,[a,b],fs=R,btype='band',output='sos'),rng.normal(size=t.size))
 return x/x.std()
def env(t,a=.01,b=.1):return np.minimum(1,t/a)*np.minimum(1,(t[-1]-t)/b)
def put(start,x,pan=0,send=.22):
 i=round(start*R);n=min(len(x),len(mix)-i)
 if n<=0:return
 v=np.asarray(pan)
 if v.ndim:v=v[:n]
 a=np.column_stack((x[:n]*np.sqrt(1-v),x[:n]*np.sqrt(1+v)))
 mix[i:i+n]+=a;room[i:i+n]+=send*a
def wave(p):return np.sin(2*np.pi*p)
def note(at,m,d,g,kind='pad',pan=0):
 t=time(d);f=440*2**((m-69)/12)
 if kind=='bell':
  p=t*f
  x=sum(wave(p*k)*np.exp(-t*s)*a for k,s,a in [(1,1.5,1),(2.007,2.8,.35),(3.017,4,.23),(4.19,9,.11),(6.8,18,.087)])*env(t,.004,.3)
 elif kind=='bass':
  x=(wave(t*f)+.38*wave(t*f*2)+.16*wave(t*f*3))*env(t,.06,.36)
 elif kind=='bow':
  p=f*t+.007*wave(t*5)
  x=sum(wave(p*k)*np.exp(-t*(4+k*.65))/k**.8 for k in range(1,10))*env(t,.019,.12)
 else:
  x=0
  for drift in [-.004,.001,.005]:
   p=f*(1+drift)*t+.01*wave(t*(4.9+drift*144))+rng.random()
   x=x+sum(wave(k*p)*(.58**(k-1)) for k in range(1,7))*.44
  x=x*env(t,.52 if at<18 else .23,.65)*(.82+.18*wave(.68*t))
 put(at,g*x,pan,.44 if kind=='bell' else .1 if kind=='bass' else .3)
def drum(at,g=1,high=False):
 t=time(1.8)
 p=(88 if high else 43)*t+3.6*(1-np.exp(-t*31))
 x=(wave(p)+.36*wave(p*1.53)+.17*wave(p*2.02))*np.exp(-t*(6 if high else 3.6))
 x+=noise(t,94,290)*.52*np.exp(-t*8)+noise(t,500,3900)*.24*np.exp(-t*31)
 put(at,.32*g*x*env(t,.002),.23 if high else 0,.36)
def air(at,d,g,a,b,pan=0):
 t=time(d);put(at,g*noise(t,a,b)*np.sin(np.pi*t/d)**1.6,pan,.12)
# Low ocean swell and a three-note signal. Reprise at the title.
air(0,7,.049,60,580);air(0,4,.017,700,4300,-.46)
for at,m in [(.22,74),(1.42,81),(2.02,76),(3.51,65),(4.9,69),(11,72),(12.6,77),(13.8,81),(14.4,79),(15.5,76),(16.9,72),(25,74),(25.6,81),(26.2,76),(27.97,74)]:
 note(at,m,3,.092 if at<25 else .138,'bell',-.35 if m%2 else .28)
for i,(at,end,root,chord) in enumerate([
 (0,3.5,26,[50,57,64,65]),(3.5,6,22,[46,53,57,62]),(6,9.3,26,[50,57,65,72]),(9.3,12.6,24,[48,55,62,64]),
 (12.6,15.5,22,[46,53,62,69]),(15.5,17.5,24,[48,55,64,67]),(17.5,19.1,26,[50,57,65,69]),
 (19.1,20.6,29,[53,60,65,72]),(20.6,21.8,22,[46,58,65,74]),(21.8,23,24,[48,55,67,76]),(23,25,31,[55,62,70,77]),(25,29.9,26,[50,57,64,69,74])]):
 d=end-at
 note(at,root,d+.22,.112 if i<2 else .148,'bass')
 for j,m in enumerate(chord):
  note(at,m,d+.53,.041 if i<2 else .067,'pad',(-1)**j*(.22+.15*j))
 if 2<=i<11:
  for j,t in enumerate(np.arange(at,end-.09,.3 if i<6 else .15)):
   note(t,[root+12,root+19,chord[0],root+24][j%4],.55,.13*(1 if j%2==0 else .6),'bow',(-1)**j*.33)
 if i in [2,3,6,7,8,9,10,11,4]:drum(at,1.24)
for at in [3.5,4.9,6.9,7.5,8.7,10.5,11,11.6,15.5,16.9,18.1,18.7,19.7,20.3,21.2,22.4,23.6,24.2,24.5]:
 drum(at,.74,True)
for end in [3.5,6,9.3,12.6,17.5,19.1,23,25]:
 air(end-1.08,1.45,.047,110,1150);air(end-.37,.58,.022,2000,9200,.4)
# Ignition, revs, transmission drop, road and Doppler pass
for at in [4.75,4.87,4.94]:air(at,.066,.125,370,4900)
for at,d,rpm in [(4.9,4.65,[24,59,46,80,118,75,129,142]),(17.32,1.9,[93,126,85,58]),(20.35,2.8,[70,119,153,98,141,72])]:
 t=time(d);f=np.interp(t,np.linspace(0,d,len(rpm)),rpm)
 p=np.cumsum(f)/R+.027*wave(13*t)
 x=sum(wave(p*k)*k**-.91 for k in [1,2,3,4,6,8,11])+.24*noise(t,54,390)
 put(at,x*env(t,.1,.49)*(.105 if at!=17.32 else .05),np.linspace(-.45,.4,len(t)))
 air(at+.18,d-.12,.03,520,4180)
air(7.14,2.65,.038,1800,10300);air(7.4,2.3,.048,33,92)
air(10.6,3.24,.036,310,3100);air(12.4,5.8,.051,80,1400);air(14.8,3.12,.034,1800,6900)
for at,d in [(18.65,2.32),(22.7,2.62)]:
 t=time(d);p=13*t+.12*wave(.64*t)
 put(at,env(t,.46,.51)*(.19+.81*(.5+.5*wave(p))**4)*(.2*noise(t,40,170)+.044*noise(t,310,1060)+.11*wave(6*p)),np.linspace(-.46,.55,len(t)))
air(22.9,2.46,.07,96,1350);air(24.93,3,.036,1100,8500)
drum(25,1.38)
for c in range(2):
 t=time(3.4)
 ir=noise(t,180,4900)*np.exp(-2.53*t)*env(t,.038,.3)
 ir/=np.linalg.norm(ir)
 mix[:,c]+=fftconvolve(room[:,c],ir)[:len(mix)]
 for delay,g in [(.301,.26),(.603,.14)]:
  k=round((delay+.014*c)*R);mix[k:,c]+=g*room[:-k,1-c]
mix=np.tanh(mix*1.08)*env(time(30),.08,.84)[:,None]
mix*=.89/abs(mix).max()
Path('output').mkdir(exist_ok=True)
write('output/Bearings.wav',R,(mix*32767).astype(np.int16))
print('dB RMS',20*np.log10(np.mean(mix**2)**.5))
