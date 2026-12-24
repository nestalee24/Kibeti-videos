# Loop the series lo-fi track on its bar lines so it lasts long enough for an explainer (about 110 s), and write the bar grid.
# usage: python3 loop_bed.py <track.wav> <out.wav> <music.json>
import numpy as np, librosa, json, sys
from scipy.io import wavfile
src,dst,grid=sys.argv[1:4]; sr,x=wavfile.read(src); x=x.astype(np.float32)/32768; m=x.mean(1)
env=librosa.onset.onset_strength(y=m,sr=sr,hop_length=240); 
r=[float(np.sqrt(np.mean(m[int(i*sr):int((i+1)*sr)]**2))) for i in range(int(len(m)/sr))]; print('rms/s',[round(v,3) for v in r])
bar=4*60/80.7; d0=12.402
# refine bar length and phase: best fit of onset strength on the grid
best=max(((sum(env[min(len(env)-1,int(round((d0+dd+k*b)*sr/240)))] for k in range(-3,10)),b,dd) for b in np.arange(bar-.012,bar+.012,.001) for dd in np.arange(-.05,.05,.005)))
print('fit',best); bar=best[1]; d0+=best[2]
A=d0; B=d0+int((40.5-d0)//bar)*bar
# best loop end: spectrally most similar bar to the bar at A
C=librosa.feature.chroma_cqt(y=m,sr=sr,hop_length=512); f=lambda t:C[:,int(t*sr/512):int((t+bar)*sr/512)]
def sim(a,b):
    p,q=f(a),f(b); n=min(p.shape[1],q.shape[1]); p,q=p[:,:n].ravel(),q[:,:n].ravel(); return float(np.dot(p,q)/np.linalg.norm(p)/np.linalg.norm(q))
c=[(round(sim(d0+k*bar,d0+j*bar),3),k,j) for k in range(-3,4) for j in range(k+6,11) if d0+(j+1)*bar<43]; c.sort(reverse=True); print(c[:8])
_,k,j=c[0]; A,B=d0+k*bar,d0+j*bar; xf=int(.03*sr); seg=lambda a,b:x[int(a*sr)-xf:int(b*sr)]
out=x[:int(B*sr)].copy(); w=np.linspace(0,1,xf)[:,None]
while len(out)/sr<108:
    s=seg(A,B); out[-xf:]=out[-xf:]*np.sqrt(1-w)+s[:xf]*np.sqrt(w); out=np.vstack([out,s[xf:]])
wavfile.write(dst,sr,(np.clip(out,-1,1)*32767).astype(np.int16))
start=d0-int(d0//bar)*bar; json.dump({'bar':bar,'d0':d0,'A':A,'B':B},open(grid,'w')); print('bar',bar,'loop',A,B,'len',len(out)/sr)
