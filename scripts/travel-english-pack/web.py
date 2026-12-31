"""python3 web.py SLUG --pack DIR [--site DIR]
Writes PAGE.html and PAGE-data.js, adds or updates the dashboard card, and writes an offline copy into the pack folder."""
import argparse,json,os,re
from common import *
ap=argparse.ArgumentParser(); ap.add_argument("slug"); ap.add_argument("--pack",required=True); ap.add_argument("--site",default=REPO); a=ap.parse_args()
M,U=load(a.slug); T=timing(a.slug); V=M["version"]; units=[]
for i,u in enumerate(U,1):
    c=cloze(u); parts=[split(l) for _,l in c]; assert [len(x) for x in parts]==[len(x) for x in T[str(i)]],f"timing does not match conversation {i}: run audio.py again"
    units.append(dict(id=i,titleEn=u["en"],titleZh=u["zh"],setting=u["setting"],settingZh=u["settingZh"],audio=f"assets/{a.slug}/{M['prefix']}_Conv{i}.mp3?v={V}",parts=parts,times=T[str(i)],cloze=c,answers=answers(u),
     full=[[s,full(e)] for s,e,_ in u["d"]],zh=[z for *_,z in u["d"]],names={"M":u["names"][0],"W":u["names"][1]},vocab=[list(v) for v in u["v"]],notes=u["notes"],
     reading=[dict(question=q,options=dict(zip("ABCD",o)),answer=k,explain=x) for q,o,k,x in u["q"]]))
data=f"window.{M['var']}="+json.dumps(units,ensure_ascii=False,separators=(",",":")).replace("</","<\\/")+";\n"
nb=sum(len(u["answers"]) for u in units); nq=sum(len(u["reading"]) for u in units); esc=lambda s:s.replace("&","&amp;").replace("<","&lt;")
h=open(os.path.join(HERE,"page_template.html")).read()
for k,v in dict(TITLE_EN=esc(M["titleEn"]),SUBTITLE_EN=esc(M["subtitleEn"]),TITLE_ZH=esc(M["titleZh"]),NCONV=len(U),NBLANK=nb,NMCQ=nq,PAGE=M["page"],VERSION=V,VAR=M["var"],STORAGE=M["storage"],ICON=M["icon"]).items(): h=h.replace("{{"+k+"}}",str(v))
assert "{{" not in h
rd=lambda f:open(os.path.join(REPO,f)).read()
def wr(p,s): os.makedirs(os.path.dirname(p),exist_ok=True); open(p,"w").write(s)
wr(os.path.join(a.site,M["page"]+".html"),h); wr(os.path.join(a.site,M["page"]+"-data.js"),data)
D=rd("dashboard.html"); link=re.compile(re.escape(M["page"])+r"\.html\?v=[\w-]+")
if link.search(D): D=link.sub(f"{M['page']}.html?v={V}",D)
else:
    s='<section id="travel-english" class="zone"><h2 class="zone-title">Travel English</h2>\n'; assert D.count(s)==1
    D=D.replace(s,s+f'''<details class="publisher" open data-search="travel daily conversation english {esc(M["search"])} 生活會話 聽力 填空 單字">
      <summary><span>{esc(M["titleEn"])}</span><small>{len(U)} 篇對話｜{nb} 格填空＋{nq} 題閱讀</small></summary><div class="content"><div class="grid">
        <a class="quiz" href="{M["page"]}.html?v={V}"><b>{esc(M["titleZh"])}</b><span>{esc(M["cardZh"])}</span><em>開始練習 →</em></a>
      </div></div>
    </details>
''')
wr(os.path.join(a.site,"dashboard.html"),D)
# offline copy: scripts inlined, audio/ beside it, no score upload
def inline(src,code):
    global h; h,n=re.subn(r'<script src="'+re.escape(src)+r'[^>]*></script>',lambda m:"<script>"+code+"</script>",h); assert n==1,src
inline(M["page"]+"-data.js",data.replace(f"assets/{a.slug}/","audio/").replace("?v="+V,"")); inline("sentence-player.js",rd("sentence-player.js")); inline("mistake-kit.js",rd("mistake-kit.js"))
h=re.sub(r'<script src="(?:quiz-result-recorder|/high-school)[^>]*></script>\n?',"",h).replace('href="dashboard.html"','href="https://jenniferenglishteacher.github.io/high-school-blank-translation-quiz/dashboard.html"'); assert "<script src" not in h
wr(os.path.join(a.pack,f"{M['prefix']}_TravelEnglish_Quiz.html"),h); print("page",M["page"],"blanks",nb,"mcq",nq)
