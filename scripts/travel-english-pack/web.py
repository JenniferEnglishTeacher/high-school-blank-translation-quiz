"""python3 web.py SLUG --pack DIR [--site DIR]
Writes PAGE.html and PAGE-data.js, adds or updates the dashboard card, and writes an offline copy into the pack folder."""
import argparse,json,os,re
from common import *
ap=argparse.ArgumentParser(); ap.add_argument("slug"); ap.add_argument("--pack",required=True); ap.add_argument("--site",default=REPO); a=ap.parse_args()
M,U=load(a.slug); T=timing(a.slug); V=M["version"]; units=[]; first=lambda s:s.format(NCONV=len(U),TITLE_EN=M["titleEn"])
Q=typed(U)
for i,u in enumerate(U,1):
    c=cloze(u); parts=[split(l) for _,l in c]; assert [len(x) for x in parts]==[len(x) for x in T[str(i)]],f"timing does not match conversation {i}: run audio.py again"
    units.append(dict(id=i,titleEn=u["en"],titleZh=u["zh"],setting=u["setting"],settingZh=u["settingZh"],label=label(i,u),audio=f"assets/{a.slug}/{mp3(M,i,u)}?v={V}",**(dict(questionAudio=f"assets/{a.slug}/{mp3(M,i,u).replace('.mp3','_Questions.mp3')}?v={V}") if Q else {}),parts=parts,times=T[str(i)],cloze=c,answers=answers(u),
     full=[[s,full(e)] for s,e,_ in u["d"]],zh=[z for *_,z in u["d"]],names={c:n for c,(n,_) in cast(u).items()},vocab=[list(v) for v in u["v"]],notes=u["notes"],
     reading=[dict(question=q[0],options=dict(zip("ABCD",q[1])),answer=q[2],explain=q[3],**(dict(type=q[4],time=T["q"+str(i)][j]) if Q else {})) for j,q in enumerate(u["q"])]))
data=f"window.{M['var']}="+json.dumps(units,ensure_ascii=False,separators=(",",":")).replace("</","<\\/")+";\n"
nb=sum(len(u["answers"]) for u in units); nq=sum(len(u["reading"]) for u in units); esc=lambda s:s.replace("&","&amp;").replace("<","&lt;")
# word look-up: topics/SLUG/glossary.txt -> word-pop/SLUG.js
G=os.path.join(topic_dir(a.slug),"glossary.txt"); pop=""
if os.path.exists(G):
    from kk import say_kk
    TOKEN=re.compile(r"(?<![0-9A-Za-z])(?:U\.S\.|[A-Za-z][A-Za-z']*)"); E=[]; find={}
    for l in open(G):
        if not l.strip() or l[0]=="#": continue
        w,pos,zh,en=l.rstrip("\n").split("|"); only,w=w.split(":") if ":" in w else ("",w); E.append([w.split(",")[0],pos,zh,en])
        for f in w.split(","):
            for s in only.split(","): find[s,f.lower()]=len(E)-1
    S={}; miss=set()
    for i,u in enumerate(U,1):
        text=[u["en"],u["setting"],*(full(e) for _,e,_ in u["d"]),*(x for q in u["q"] for x in(q[0],*q[1])),*(x for v in u["v"] for x in(v[0],v[3],v[4])),*(x[0] for x in u["notes"]+u["talk"])]
        S[str(i)]={}
        for w in {w.rstrip("'").lower() for t in text for w in TOKEN.findall(t)}:
            n=find.get((str(i),w),find.get(("",w)))
            if n is None: miss.add(w)
            else: S[str(i)][w]=n
    if miss: raise SystemExit("glossary.txt has no meaning for: "+", ".join(sorted(miss)))
    used=sorted({n for s in S.values() for n in s.values()}); at={n:k for k,n in enumerate(used)}
    pop="// Built by scripts/travel-english-pack/web.py from topics/"+a.slug+"/glossary.txt\nwindow.WORD_POP="+json.dumps(dict(e=[E[n] for n in used],s={i:{w:at[n] for w,n in sorted(s.items())} for i,s in S.items()},k={w:say_kk(w) for w in sorted({w for s in S.values() for w in s})}),ensure_ascii=False,separators=(",",":"))+";\n"
h=open(os.path.join(HERE,"page_template.html")).read()
for k,v in dict(TITLE_EN=esc(M["titleEn"]),SUBTITLE_EN=esc(M["subtitleEn"]),TITLE_ZH=esc(M["titleZh"]),NCONV=len(U),NBLANK=nb,NMCQ=nq,PAGE=M["page"],VERSION=V,VAR=M["var"],STORAGE=M["storage"],ICON=M["icon"],SERIES=M["series"],BADGE=first(M["badge"]),MCQTITLE=M["mcqTitle"],MCQBADGE=M["mcqBadge"],MCQNO=M["mcqNo"],NOTESTITLE=M["notesTitle"],RETRY=M["retry"],
 KIT=first(M["kit"]),NAVCOLS=len(U) if len(U)<6 else (len(U)+1)//2,MP3TITLE="Story MP3" if Q else "Conversation MP3",MCQHELP="按 ▶ 可以聽題目和選項。"+("點 A、B、C、D 作答；手機或平板點單字是查單字。" if pop else "") if Q else "",
 WORDHELP='''  <section class="panel">
    <h3>🔎 查單字</h3>
    <p class="muted">滑鼠移到任何英文單字上（手機、平板用手指點一下），就會出現發音、KK 音標、簡單英文解釋和中文字義。</p>
    <label><input id="hoverSound" type="checkbox" checked> 滑鼠移過時自動發音（MP3 播放中不會發音，點單字才會）</label>
  </section>

''' if pop else "",WORDPOP=f'<script src="word-pop/word-pop.js?v={V}"></script>\n<script src="word-pop/{a.slug}.js?v={V}"></script>\n' if pop else "").items(): h=h.replace("{{"+k+"}}",str(v))
assert "{{" not in h
rd=lambda f:open(os.path.join(REPO,f)).read()
def wr(p,s): os.makedirs(os.path.dirname(p),exist_ok=True); open(p,"w").write(s)
wr(os.path.join(a.site,M["page"]+".html"),h); wr(os.path.join(a.site,M["page"]+"-data.js"),data)
if pop: wr(os.path.join(a.site,"word-pop",a.slug+".js"),pop)
D=rd("dashboard.html"); link=re.compile(re.escape(M["page"])+r"\.html\?v=[\w-]+")
if link.search(D): D=link.sub(f"{M['page']}.html?v={V}",D)
else:
    s='<section id="travel-english" class="zone"><h2 class="zone-title">Travel English</h2>\n'; assert D.count(s)==1
    D=D.replace(s,s+f'''<details class="publisher" open data-search="travel daily conversation english {esc(M["search"])} 生活會話 聽力 填空 單字">
      <summary><span>{esc(M["titleEn"])}</span><small>{first(M["countZh"])}｜{nb} 格填空＋{nq} {M["mcqZh"]}</small></summary><div class="content"><div class="grid">
        <a class="quiz" href="{M["page"]}.html?v={V}"><b>{esc(M["titleZh"])}</b><span>{esc(M["cardZh"])}</span><em>開始練習 →</em></a>
      </div></div>
    </details>
''')
wr(os.path.join(a.site,"dashboard.html"),D)
# offline copy: scripts inlined, audio/ beside it, no score upload
def inline(src,code):
    global h; h,n=re.subn(r'<script src="'+re.escape(src)+r'[^>]*></script>',lambda m:"<script>"+code+"</script>",h); assert n==1,src
inline(M["page"]+"-data.js",data.replace(f"assets/{a.slug}/","audio/").replace("?v="+V,""))
if pop: inline("word-pop/word-pop.js",rd("word-pop/word-pop.js")); inline(f"word-pop/{a.slug}.js",pop)
inline("sentence-player.js",rd("sentence-player.js")); inline("mistake-kit.js",rd("mistake-kit.js"))
h=re.sub(r'<script src="(?:quiz-result-recorder|/high-school)[^>]*></script>\n?',"",h).replace('href="dashboard.html"','href="https://jenniferenglishteacher.github.io/high-school-blank-translation-quiz/dashboard.html"'); assert "<script src" not in h
wr(os.path.join(a.pack,M["pack"]+"_Quiz.html"),h); print("page",M["page"],"blanks",nb,"mcq",nq)
