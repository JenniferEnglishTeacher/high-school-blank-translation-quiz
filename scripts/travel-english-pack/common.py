"""Shared helpers: load a topic, read the [answer|hint] markup, split sentences, validate."""
import sys,os,re,json,importlib.util
HERE=os.path.dirname(os.path.abspath(__file__)); REPO=os.path.abspath(os.path.join(HERE,"..",".."))
P=re.compile(r"\[([^|\]]+)\|([^\]]+)\]")
MASK=re.compile(r"\(\d+\)_+\s*\([^)]*\)")
ABBR=("U.S","Mr","Mrs","Ms","Dr","St","a.m","p.m")
# Page wording. A topic may set any of these in META; the values here are those of the Travel English units.
DEFAULTS=dict(series="Travel Daily Conversation English",pack=None,badge="{NCONV} 篇男女對話",mcqTitle="Reading MCQs｜閱讀理解",mcqBadge="題閱讀選擇",mcqNo="閱讀",
 notesTitle="Travel &amp; Culture Notes｜旅遊與文化小知識",notesDoc="Travel & Culture Notes 旅遊文化小知識",countZh="{NCONV} 篇對話",mcqZh="題閱讀",retry="再讀一次對話並重新選擇。",kit="{TITLE_EN} Travel English 錯題")
def cast(u): return {c:(n,v) for c,n,v in u.get("cast") or [("M",u["names"][0],u["voices"][0]),("W",u["names"][1],u["voices"][1])]}
def label(i,u): return u.get("label") or f"Conversation {i}"
def mp3(M,i,u): return f"{M['prefix']}_{u['file'] if u.get('file') else 'Conv'+str(i)}.mp3"
def typed(U): return all(len(q)==5 for u in U for q in u["q"])   # listening tests: questions carry a type and are recorded too
def topic_dir(slug): return os.path.join(HERE,"topics",slug)
def load(slug):
    s=importlib.util.spec_from_file_location("content",os.path.join(topic_dir(slug),"content.py")); m=importlib.util.module_from_spec(s); s.loader.exec_module(m)
    M={**DEFAULTS,**m.META}; M["pack"]=M["pack"] or M["prefix"]+"_TravelEnglish"; validate(M,m.U); return M,m.U
def timing(slug): return json.load(open(os.path.join(topic_dir(slug),"timing.json")))
def full(s): return P.sub(lambda m:m[1],s)
def answers(u): return [m[1] for _,e,_ in u["d"] for m in P.finditer(e)]
def cloze(u):
    n=0
    def f(m):
        nonlocal n; n+=1; return f"({n})____________ ({m[2]})"
    return [[s,P.sub(f,e)] for s,e,_ in u["d"]]
def split(s):
    """Sentences of one turn. Works on plain text and on cloze text (hints are masked)."""
    m=MASK.sub(lambda x:"\x00"*len(x[0]),s); out=[]; a=0
    for x in re.finditer(r"[.!?][\"”]?\s+(?=[\"“A-Z0-9\x00])",m):
        if re.search(r"(?:^|[\s\"“])(?:"+"|".join(map(re.escape,ABBR))+r")$",m[:x.start()]): continue
        out.append(s[a:x.end()].strip()); a=x.end()
    return out+[s[a:].strip()]
def validate(M,U):
    err=[]
    for i,u in enumerate(U,1):
        for k in("en","zh","setting","settingZh","names","voices","d","v","q","notes","talk"):
            if k not in u: err.append(f"conv {i}: missing {k}")
        for (s,e,z),(_,c) in zip(u["d"],cloze(u)):
            if s not in cast(u): err.append(f"conv {i}: speaker {s}")
            if "[" in full(e) or not z: err.append(f"conv {i}: bad markup or no Chinese: {e[:40]}")
            if len(split(full(e)))!=len(split(c)): err.append(f"conv {i}: a blank starts a sentence with a small letter: {e[:60]}")
            for m in P.finditer(e):
                if re.search(r"[()]",m[2]): err.append(f"conv {i}: use full-width （） in hint {m[0]}")
                k=re.match(r"連音, (\d+) words",m[2])
                if k and int(k[1])!=len(m[1].split()): err.append(f"conv {i}: word count {m[0]}")
        if {s for s,*_ in u["d"]}!=set(cast(u)): err.append(f"conv {i}: a speaker never speaks")
        for v in u["v"]:
            if len(v)!=6 or not all(v): err.append(f"conv {i}: vocab {v[0]}")
        for q in u["q"]:
            if len(q) not in(4,5) or len(q[1])!=4 or q[2] not in "ABCD": err.append(f"conv {i}: mcq {q[0]}")
        L=[q[2] for q in u["q"]]
        if len(set(L))<3: err.append(f"conv {i}: answers {L} are not spread over A-D")
    if err: sys.exit("CONTENT ERRORS\n"+"\n".join(err))
if __name__=="__main__":
    M,U=load(sys.argv[1])
    for i,u in enumerate(U,1): print(i,u["zh"],"blanks",len(answers(u)),"words",sum(len(full(e).split()) for _,e,_ in u["d"]),"sentences",sum(len(split(full(e))) for _,e,_ in u["d"]),"answers","".join(q[2] for q in u["q"]))
