"""python3 audio.py SLUG [conversation numbers] [--out DIR]
Records each sentence on its own, so the start and end of every sentence is exact.
Writes assets/SLUG/PREFIX_ConvN.mp3 and topics/SLUG/timing.json."""
import argparse,fcntl,json,os,subprocess,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
from common import *
ap=argparse.ArgumentParser(); ap.add_argument("slug"); ap.add_argument("conv",nargs="*",type=int); ap.add_argument("--out"); a=ap.parse_args()
M,U=load(a.slug); out=a.out or os.path.join(REPO,"assets",a.slug); os.makedirs(out,exist_ok=True)
tf=os.path.join(a.out or topic_dir(a.slug),"timing.json"); T=json.load(open(tf)) if os.path.exists(tf) else {}
k=Kokoro("/tmp/tts/kokoro-v1.0.onnx","/tmp/tts/voices-v1.0.bin"); SR=24000; NARRATOR="af_sarah"
sil=lambda s:np.zeros(int(SR*s),np.float32)
def record(x,v):
    for p,q in M["say"]: x=x.replace(p,q)
    y,_=k.create(x,voice=v,speed=.93,lang="en-gb" if v[0]=="b" else "en-us"); y=np.asarray(y,np.float32)
    w=np.where(np.abs(y)>.01)[0]; y=y[max(0,w[0]-600):w[-1]+1200]                      # trim silence
    return np.clip(y*(.09/max(1e-6,np.sqrt(np.mean(y**2)))),-.97,.97)
def save(name,parts,title,rate="128k"):
    w=f"/tmp/tts/{name}.wav"; sf.write(w,np.concatenate(parts),SR)
    subprocess.run(["ffmpeg","-y","-v","error","-i",w,"-ar","44100","-b:a",rate,"-metadata",f"title={title}","-metadata",f"album={M['series'] if typed(U) else 'Travel English'}: {M['titleEn']}",os.path.join(out,name)],check=True)
for i,u in enumerate(U,1):
    if a.conv and i not in a.conv: continue
    parts=[sil(.4)]; n=len(parts[0]); T[str(i)]=[]
    for s,e,_ in u["d"]:
        v=cast(u)[s][1]; row=[]
        for x in split(full(e)):
            y=record(x,v); row.append([round(n/SR-.03,2),round((n+len(y))/SR+.03,2)]); g=sil(.3); parts+=[y,g]; n+=len(y)+len(g)
        T[str(i)].append(row); g=sil(.25); parts.append(g); n+=len(g)
    save(mp3(M,i,u),parts,f"{label(i,u)} - {u['en']}")
    if typed(U):                                                                          # the questions and choices, 5 seconds to answer each
        parts=[sil(.4)]; n=len(parts[0]); row=[]
        for j,q in enumerate(u["q"],1):
            b=n
            for x,g in [(f"Question {j}.",.35),(q[0],.7)]+[z for L,o in zip("ABCD",q[1]) for z in((L+".",.2),(o if o[-1] in ".?!" else o+".",.55))]:
                y=record(x,NARRATOR)
                if x=="A.": y=y[:int(SR*.38)].copy(); y[-1500:]*=np.linspace(1,0,1500,dtype=np.float32)   # the voice ends "A" like "eight"
                parts+=[y,sil(g)]; e=n+len(y); n=e+len(sil(g))
            row.append([round(b/SR-.03,2),round(e/SR+.03,2)]); parts.append(sil(5)); n+=SR*5
        T["q"+str(i)]=row; save(mp3(M,i,u).replace(".mp3","_Questions.mp3"),parts,f"{label(i,u)} - Questions","64k")
    with open("/tmp/tts/timing.lock","w") as lock:                                        # several audio.py may run at once
        fcntl.flock(lock,fcntl.LOCK_EX); old=json.load(open(tf)) if os.path.exists(tf) else {}
        old.update({x:T[x] for x in(str(i),"q"+str(i)) if x in T}); json.dump(old,open(tf,"w"))
    print(i,round(n/SR,1),"s",flush=True)
