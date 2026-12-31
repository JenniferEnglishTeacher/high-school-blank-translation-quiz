"""python3 check_audio.py SLUG [conversation numbers] [--dir DIR]
Cuts out every sentence by its timing, listens to it with speech recognition and prints those that differ.
Numbers (12 / twelve), names and spelling variants differ harmlessly. A missing first or last word does not."""
import argparse,glob,json,os,re,subprocess,numpy as np,sherpa_onnx
from common import *
ap=argparse.ArgumentParser(); ap.add_argument("slug"); ap.add_argument("conv",nargs="*",type=int); ap.add_argument("--dir"); a=ap.parse_args()
M,U=load(a.slug); d=glob.glob("/tmp/tts/pk/*/")[0]
T=json.load(open(os.path.join(a.dir,"timing.json"))) if a.dir else timing(a.slug)
rec=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=d+"encoder.int8.onnx",decoder=d+"decoder.int8.onnx",joiner=d+"joiner.int8.onnx",tokens=d+"tokens.txt",num_threads=2,model_type="nemo_transducer")
N=lambda s:[w for w in (re.sub(r"[^a-z0-9]","",x.lower()) for x in re.split(r"[\s—-]+",s)) if w]
for i,u in enumerate(U,1):
    if a.conv and i not in a.conv: continue
    f=os.path.join(a.dir or os.path.join(REPO,"assets",a.slug),mp3(M,i,u))
    y=np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",f,"-ar","16000","-ac","1","-f","f32le","-"],capture_output=True).stdout,np.float32); n=bad=0
    for (s,e,_),row in zip(u["d"],T[str(i)]):
        S=split(full(e)); assert len(S)==len(row),(i,e)
        for x,(p,q) in zip(S,row):
            st=rec.create_stream(); st.accept_waveform(16000,np.concatenate([np.zeros(4800,np.float32),y[int(p*16000):int(q*16000)],np.zeros(8000,np.float32)])); rec.decode_stream(st); n+=1
            if N(x)!=N(st.result.text): bad+=1; print(f"  {i} {p}-{q} | {x} | {st.result.text}")
    print(f"conversation {i}: {n} sentences, {bad} to look at, audio {len(y)/16000:.1f}s, last sentence ends {T[str(i)][-1][-1][1]}",flush=True)
    if typed(U):
        y=np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",f.replace(".mp3","_Questions.mp3"),"-ar","16000","-ac","1","-f","f32le","-"],capture_output=True).stdout,np.float32)
        for j,(q,(p,e)) in enumerate(zip(u["q"],T["q"+str(i)]),1):
            st=rec.create_stream(); st.accept_waveform(16000,np.concatenate([y[int(p*16000):int(e*16000)],np.zeros(8000,np.float32)])); rec.decode_stream(st)
            x=f"Question {j}. {q[0]} "+" ".join(f"{L} {o}" for L,o in zip("ABCD",q[1]))
            if N(x)!=N(st.result.text): print(f"  Q{i}.{j} | {x} | {st.result.text}",flush=True)
