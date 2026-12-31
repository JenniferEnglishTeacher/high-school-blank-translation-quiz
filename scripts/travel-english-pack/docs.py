"""python3 docs.py SLUG --pack DIR   Writes the teaching docx and the quiz docx."""
import argparse,os,re
from common import *
from docx import Document
from kk import say_kk
from docx.shared import Pt,Cm,RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from docx.opc.constants import RELATIONSHIP_TYPE as RT
ap=argparse.ArgumentParser(); ap.add_argument("slug"); ap.add_argument("--pack",required=True); a=ap.parse_args()
M,U=load(a.slug); URL=f"https://jenniferenglishteacher.github.io/high-school-blank-translation-quiz/{M['page']}.html"
TITLE=M["titleEn"] if typed(U) else "Travel English: "+M["titleEn"]
NAVY=RGBColor(0x17,0x25,0x54); BR=RGBColor(0x9a,0x34,0x12)
def new():
    d=Document(); s=d.sections[0]; s.page_width,s.page_height=Cm(21),Cm(29.7)
    s.left_margin=s.right_margin=Cm(1.8); s.top_margin=s.bottom_margin=Cm(1.4)
    for n in("Normal","Title","Heading 1","Heading 2"):
        st=d.styles[n]; st.font.name="Arial"; rp=st.element.get_or_add_rPr(); f=rp.find(qn("w:rFonts"))
        for k in list(f.attrib):
            if "Theme" in k: del f.attrib[k]
        f.set(qn("w:ascii"),"Arial"); f.set(qn("w:hAnsi"),"Arial"); f.set(qn("w:eastAsia"),"Microsoft JhengHei"); 
        if n!="Normal": st.font.color.rgb=NAVY
    d.styles["Normal"].font.size=Pt(11); d.styles["Normal"].paragraph_format.space_after=Pt(4)
    d.styles["Title"].font.size=Pt(22); d.styles["Heading 1"].font.size=Pt(16); d.styles["Heading 2"].font.size=Pt(13)
    p=s.footer.paragraphs[0]; p.alignment=WD_ALIGN_PARAGRAPH.CENTER; p.add_run("Jennifer English Teacher｜"+TITLE+"  ").font.size=Pt(9)
    r=p.add_run(); r.font.size=Pt(9)
    for t,x in(("begin",0),("",1),("end",0)):
        if x: e=OxmlElement("w:instrText"); e.text="PAGE"
        else: e=OxmlElement("w:fldChar"); e.set(qn("w:fldCharType"),t)
        r._r.append(e)
    return d
def shade(c,h):
    e=OxmlElement("w:shd"); e.set(qn("w:val"),"clear"); e.set(qn("w:fill"),h); c._tc.get_or_add_tcPr().append(e)
def table(d,head,rows,w,size=10):
    t=d.add_table(rows=1,cols=len(head)); t.style="Table Grid"; t.autofit=False
    def fill(c,x,b=False):
        p=c.paragraphs[0]; p.paragraph_format.space_after=Pt(1)
        if callable(x): x(p)
        else:
            r=p.add_run(x); r.bold=b
        for r in p.runs: r.font.size=Pt(size)
    for c,h in zip(t.rows[0].cells,head): fill(c,h,True); shade(c,"DBEAFE")
    e=OxmlElement("w:tblHeader"); t.rows[0]._tr.get_or_add_trPr().append(e)
    for row in rows:
        R=t.add_row(); R._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
        for j,(c,x) in enumerate(zip(R.cells,row)): fill(c,x,j==0)
    for c,x in zip(t.columns,w): c.width=Cm(x)
    for R in t.rows:
        for c,x in zip(R.cells,w): c.width=Cm(x)
def link(p,url):
    x=OxmlElement("w:hyperlink"); x.set(qn("r:id"),p.part.relate_to(url,RT.HYPERLINK,is_external=True)); r=p.add_run(url); r.font.color.rgb=RGBColor(5,99,193); r.underline=True; x.append(r._r); p._p.append(x)
def zh(p,s): r=p.add_run(s); r.font.color.rgb=BR; return r
def head(d,i,u,first):
    h=d.add_heading(f"{label(i,u)}｜{u['en']}",1); h.paragraph_format.page_break_before=not first
    zh(h,"  "+u["zh"])
    p=d.add_paragraph(u["setting"]+"\n"); zh(p,u["settingZh"])
    d.add_paragraph("🎧 "+mp3(M,i,u)+("　＋　"+mp3(M,i,u).replace(".mp3","_Questions.mp3") if typed(U) else ""))
def marked(e):
    def f(p):
        k=0
        for m in P.finditer(e): p.add_run(e[k:m.start()]); p.add_run(m[1]).bold=True; k=m.end()
        p.add_run(e[k:])
    return f
def word(w): return w+"\n"+say_kk(w) if typed(U) else w
def teach(out):
    d=new(); d.add_heading(TITLE,0)
    p=d.add_paragraph("Teaching Materials with Listening Script  "); zh(p,M["docZh"]+"教材（含雙語聽力稿）")
    link(d.add_paragraph("Online practice 線上練習："),URL)
    for i,u in enumerate(U,1):
        head(d,i,u,i==1)
        d.add_heading("Vocabulary Grid 重點單字",2)
        def ex(v): return lambda p:(p.add_run(v[4]+"\n"),zh(p,v[5]))
        table(d,["Word","POS","中文","English definition","Example 例句"],[(word(v[0]),v[1],v[2],v[3],ex(v)) for v in u["v"]],[3,1.8,2.5,4.6,5.5],9.5)
        d.add_heading("Conversation 雙語對話",2)
        n={c:x for c,(x,_) in cast(u).items()}
        table(d,["Speaker","English","中文"],[(f"{n[s]} ({s})",marked(e),z) for s,e,z in u["d"]],[2.4,8.6,6.4],10)
        d.add_heading(M["notesDoc"],2)
        for a,b in u["notes"]: p=d.add_paragraph(style="List Bullet"); p.add_run(a+"\n"); zh(p,b)
        d.add_heading("Let's Talk 口說練習",2)
        for a,b in u["talk"]: p=d.add_paragraph(style="List Bullet"); p.add_run(a+"\n"); zh(p,b)
    d.save(out)
def quiz(out):
    d=new(); d.add_heading(M["titleEn"]+": Listening Quiz",0)
    p=d.add_paragraph(); zh(p,M["docZh"]+"聽力測驗（雙語提示）"); p.add_run("    Name 姓名：______________    Score 分數：________")
    d.add_paragraph("連音 = linked words you hear together. The number shows how many words to write.\n連音表示聽起來連在一起的字，數字代表要寫幾個英文字。")
    for i,u in enumerate(U,1):
        head(d,i,u,i==1)
        d.add_heading("A. Listening Cloze 聽力填空",2)
        for s,l in cloze(u):
            p=d.add_paragraph(); p.paragraph_format.line_spacing=1.35; p.paragraph_format.left_indent=Cm(.9); p.paragraph_format.first_line_indent=Cm(-.9)
            p.add_run(s+":  ").bold=True; k=0
            for m in re.finditer(r"(\(\d+\)_+) (\([^)]*(?:（[^）]*）[^)]*)?\))",l):
                p.add_run(l[k:m.start()]+m[1]+" "); r=zh(p,m[2]); r.font.size=Pt(9); k=m.end()
            p.add_run(l[k:])
        d.add_heading("B. Vocabulary Grid 單字表：寫出英文單字",2)
        table(d,["#","Word 英文","POS","中文","English definition"],[(str(k),v[0][0]+"______________",v[1],v[2],v[3]) for k,v in enumerate(u["v"],1)],[1,4.8,2,3.2,6.4],10)
        d.add_heading("C. Listening Comprehension 聽力理解選擇題" if typed(U) else "C. Comprehension 選擇題",2)
        for k,(q,o,a,x,*t) in enumerate(u["q"],1):
            p=d.add_paragraph(); p.paragraph_format.keep_with_next=True; p.add_run(f"(    ) {k}. {q}").bold=True
            if typed(U) and max(map(len,o))<=36:                                        # short choices: two on a line
                for j in(0,2):
                    p=d.add_paragraph(f"({'ABCD'[j]}) {o[j]}\t({'ABCD'[j+1]}) {o[j+1]}"); f=p.paragraph_format; f.left_indent=Cm(1.4); f.tab_stops.add_tab_stop(Cm(9.4)); f.space_after=Pt(6 if j else 1); f.keep_with_next=not j
                continue
            for j,(L,t) in enumerate(zip("ABCD",o)):
                p=d.add_paragraph(f"({L}) {t}"); p.paragraph_format.left_indent=Cm(1.4); p.paragraph_format.space_after=Pt(1 if j<3 else 6); p.paragraph_format.keep_with_next=j<3
    for i,u in enumerate(U,1):
        h=d.add_heading(f"Answer Key 解答｜{label(i,u)}",1); h.paragraph_format.page_break_before=i==1
        p=d.add_paragraph(); p.add_run("A. ").bold=True; p.add_run("   ".join(f"{k}. {a}".replace(" ","\u00a0") for k,a in enumerate(answers(u),1)))
        p=d.add_paragraph(); p.add_run("B. ").bold=True; p.add_run("   ".join(f"{k}. {v[0]}".replace(" ","\u00a0") for k,v in enumerate(u["v"],1)))
        p=d.add_paragraph(); p.add_run("C. ").bold=True; p.add_run("   ".join(f"{k}–{min(k+4,len(u['q']))}: "+"".join(q[2] for q in u["q"][k-1:k+4]) for k in range(1,len(u["q"])+1,5)))
        for k,(q,o,a,x,*t) in enumerate(u["q"],1): p=d.add_paragraph(f"C{k}. ({a}) {o['ABCD'.index(a)]}  "+(f"[{t[0].split()[-1]}] " if t else "")); p.paragraph_format.space_after=Pt(1); zh(p,x)
    d.save(out)
os.makedirs(a.pack,exist_ok=True); b=os.path.join(a.pack,M["pack"]+"_")
teach(b+"Teaching_Materials.docx"); quiz(b+"Listening_Quiz.docx")
