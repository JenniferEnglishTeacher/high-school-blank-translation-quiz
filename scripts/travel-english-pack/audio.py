"""python3 audio.py SLUG [conversation numbers] [--out DIR]
Records each sentence on its own, so the start and end of every sentence is exact.
Writes assets/SLUG/PREFIX_ConvN.mp3 and topics/SLUG/timing.json."""
import argparse,json,os,subprocess,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
from common import *
ap=argparse.ArgumentParser(); ap.add_argument("slug"); ap.add_argument("conv",nargs="*",type=int); ap.add_argument("--out"); a=ap.parse_args()
M,U=load(a.slug); out=a.out or os.path.join(REPO,"assets",a.slug); os.makedirs(out,exist_ok=True)
tf=os.path.join(a.out or topic_dir(a.slug),"timing.json"); T=json.load(open(tf)) if os.path.exists(tf) else {}
k=Kokoro("/tmp/tts/kokoro-v1.0.onnx","/tmp/tts/voices-v1.0.bin"); SR=24000
sil=lambda s:np.zeros(int(SR*s),np.float32)
for i,u in enumerate(U,1):
    if a.conv and i not in a.conv: continue
    parts=[sil(.4)]; n=len(parts[0]); T[str(i)]=[]
    for s,e,_ in u["d"]:
        v=u["voices"][0 if s=="M" else 1]; row=[]
        for x in split(full(e)):
            for p,q in M["say"]: x=x.replace(p,q)
            y,_=k.create(x,voice=v,speed=.93,lang="en-gb" if v[0]=="b" else "en-us"); y=np.asarray(y,np.float32)
            w=np.where(np.abs(y)>.01)[0]; y=y[max(0,w[0]-600):w[-1]+1200]                      # trim silence
            y=np.clip(y*(.09/max(1e-6,np.sqrt(np.mean(y**2)))),-.97,.97)
            row.append([round(n/SR-.03,2),round((n+len(y))/SR+.03,2)]); g=sil(.3); parts+=[y,g]; n+=len(y)+len(g)
        T[str(i)].append(row); g=sil(.25); parts.append(g); n+=len(g)
    w=f"/tmp/tts/{a.slug}{i}.wav"; sf.write(w,np.concatenate(parts),SR)
    subprocess.run(["ffmpeg","-y","-v","error","-i",w,"-ar","44100","-b:a","128k","-metadata",f"title=Conversation {i} - {u['en']}","-metadata",f"album=Travel English: {M['titleEn']}",os.path.join(out,f"{M['prefix']}_Conv{i}.mp3")],check=True)
    json.dump(T,open(tf,"w")); print(i,round(n/SR,1),"s",flush=True)
