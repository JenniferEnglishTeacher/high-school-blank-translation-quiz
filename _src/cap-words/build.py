# 會考詞彙題：把 Word 各章轉成網站頁面。
# 用法：python3 _src/cap-words/build.py <docx 資料夾> [句子對照.json]
#   內容（詞彙表、題目、選項、答案、翻譯、題號）全部直接讀 Word；
#   完整例句 f 與英文解釋 e 不在 Word 裡，沿用現有 cap-words-NN-data.js（以填空例句對應），新句子由第二個參數補。
import glob,re,json,sys,os,collections,html
import docx
from docx.table import Table
from docx.text.paragraph import Paragraph
D=sys.argv[1];N=69;V='20261230-2'
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
FULL={}
for p in glob.glob(ROOT+'/cap-words-[0-9][0-9]-data.js'):
    for r in json.loads(open(p,encoding='utf-8').read().split(']=',1)[1].rstrip(';\n'))['learn']: FULL[r['s']]=[r['f'],r['e']]
if len(sys.argv)>2: FULL.update(json.load(open(sys.argv[2],encoding='utf-8')))
out=[];tot=collections.Counter()
for n in range(1,N+1):
    fs=glob.glob(f'{D}/會考詞彙題_第{n:02d}章_*.docx')
    if n==1: fs=[f for f in fs if '修訂版' in f]
    assert len(fs)==1,(n,fs)
    d=docx.Document(fs[0]); els=[Table(e,d) if e.tag.endswith('}tbl') else Paragraph(e,d) for e in d.element.body if e.tag.split('}')[1] in('tbl','p')]
    T=[t for t in els if isinstance(t,Table)]; assert len(T)==4,(n,len(T))
    cells=lambda t:[[c.text.strip() for c in r.cells] for r in t.rows][1:]
    rng=[p.text for p in els[:4] if isinstance(p,Paragraph) and '　單字・片語' in p.text][0].split('　')[0]
    rows=[]
    for i,r in enumerate(cells(T[0]),1):
        assert r[0].startswith(f'{i}. '); rows.append(dict(t=r[0].split('. ',1)[1],p=r[1],z=r[2],s=r[3],c=r[4]))
    k2=cells(T[2]);k3=cells(T[3])
    part=0;q2=[];q3=[];cur=None
    for p in els:
        if isinstance(p,Table): continue
        t=p.text
        if t.startswith('Part 2'): part=2;continue
        if t.startswith('Part 3　一字多義題（'): part=3;continue
        if t.startswith('Answer Key'): break
        if part==0 or t.startswith(('姓名','說明')) or not t.strip(): continue
        m=re.match(r'(\d+)\.\t(.*)',t,re.S)
        if m and int(m[1])==len(q2)+len(q3)+1:
            cur=dict(n=int(m[1]),body=[''.join(('*%s*'%r.text if part==3 and r.bold and r.text.strip() else r.text) for r in p.runs).split('\t',1)[1]],o=[]);(q2 if part==2 else q3).append(cur)
        elif re.match(r'\([A-D]\) ',t): cur['o']+=[re.sub(r'^\([A-D]\) ','',x) for x in re.split(r'\t(?=\([A-D]\) )',t)]
        else: cur['body'].append(''.join(('*%s*'%r.text if part==3 and r.bold and r.text.strip() else r.text) for r in p.runs))
    assert len(q2)==len(k2)==len(rows),(n,len(q2),len(k2),len(rows)); assert len(q3)==len(k3)==10
    for q,k in zip(q2+q3,k2+k3):
        assert int(k[0])==q['n'] and len(q['o'])==4,(n,q,k)
        a='ABCD'.index(k[1][1]); assert q['o'][a]==k[1][4:],(n,q,k)
        q['a']=a;q['c']=k[2];q['k']=k[3]
    for q in q2: i,w=q['k'].split('. ',1); q['r']=int(i)-1; assert rows[q['r']]['t']==w; assert '__' in q['body'][0]
    out.append(dict(n=n,rng=rng,rows=rows,q2=q2,q3=q3)); tot['rows']+=len(rows);tot['q']+=len(q2)+len(q3)

def speak(t):  # 給朗讀用的乾淨字串
    t=re.sub(r'（.*?）|\(.*?\)|[\u4e00-\u9fff]+',' ',t)
    t=re.sub(r"\b(sb|sth|A|B|VR|V-ing|Ving|V-ed|N|V|S|O|adj|adv)\b\.?",' ',t)
    return re.sub(r'\s+',' ',re.sub(r"[^A-Za-z0-9' .,?!-]|(?<= )[/.-](?= )",' ',t)).strip(' /')
def w(name,text): open(os.path.join(ROOT,name),'w',encoding='utf-8').write(text)
old=open(ROOT+'/cap-vocab-01-polysemy.html',encoding='utf-8').read()
STYLE=re.search(r'<style>.*?</style>',old,re.S)[0].replace('</style>','.question .mark{text-decoration:underline;text-underline-offset:4px;background:#fef08a;border-radius:4px;padding:0 3px}</style>')
LEARN=old[old.index('<nav class="tabs">'):old.index('<section id="select"')]
DLW='<button class="btn primary dlWords" type="button">⬇ 下載不熟的單字（<span class="wn">0</span>）</button>'
DLQ='<button class="btn primary dlQs" type="button">⬇ 下載不熟的題目（<span class="qn">0</span>）</button>'
for a,b in(('📘 ① 教學 Learn','📘 學習區'),('📝 ② 測驗 Quiz','📝 Quiz 區'),('<h2>教學 Learn｜詞彙表</h2>','<h2>學習區｜單字片語總表</h2><p class="note">把比較不會的按「☆ 不熟」，再下載成 Word 複習。</p>'),('學完了，開始測驗 →','學完了，進入 Quiz 區 →'),
    ('<span id="lcount"','<label class="pick inline"><input id="onlyStar" type="checkbox"> 只看不熟的</label>'+DLW+'<span id="lcount"'),
    ('<div id="ltable">','<div class="ghead"><span>單字／片語／搭配詞</span><span>詞性</span><span>中文字意</span><span>例句（填空）</span><span>例句完整中文</span></div><div id="ltable">')):
    assert LEARN.count(a)==1,a; LEARN=LEARN.replace(a,b)
def quizhtml(chapters,browse):
    R=lambda name,opts:'<div class="toolbar">'+''.join(f'<label class="pick inline"><input type="radio" name="{name}" value="{v}"{" checked" if i==0 else ""}> {t}</label>' for i,(v,t) in enumerate(opts))+'</div>'
    n=lambda k:f' <span id="n-{k}" class="source"></span>'
    return f'''<section id="select" class="card"><h2>Quiz 區｜出題設定</h2><div id="prog"></div>{chapters}
<h3>題型</h3>{R('kind',[('','全部題型'),('0','單字片語選擇題'),('1','一字多義題')])}
<h3>要做哪些題目</h3>{R('src',[('new','沒做過的（不重複）'+n('new')),('all','全部題目'+n('all')),('wrong','以前答錯的'+n('wrong')),('star','我標記不熟的'+n('star'))])}
<h3>題數</h3>{R('num',[('20','隨機 20 題'),('50','隨機 50 題'),('0','全部')])}
<p id="avail" class="note"></p><div class="actions"><button id="start" class="btn primary" type="button">開始測驗 →</button><button id="resetDone" class="btn" type="button">清除作答紀錄</button></div>{browse}</section>
<section id="quiz" class="card hidden"><div class="progress"><div id="bar" class="bar"></div></div><div class="meta"><span id="meta"></span><span id="wrongCount"></span></div><div class="qhead"><span id="src" class="source"></span><button id="starQ" class="star" type="button">☆ 不熟</button></div><div id="question" class="question"></div><div id="answerArea"></div><div id="feedback" class="feedback hidden" aria-live="polite"></div><div class="actions"><button id="next" class="btn primary hidden" type="button">下一題 →</button><button id="dlNow" class="btn" type="button">⬇ 下載本回合錯題</button><button id="finish" class="btn danger" type="button">結束練習</button></div></section>
<section id="roundResult" class="card hidden"><h2>本回合結果</h2><div id="summary" class="summary"></div><div class="actions"><button id="download" class="btn primary" type="button">⬇ 下載本回合錯題 DOCX</button><button id="retry" class="btn" type="button">重做本回合錯題</button>{DLQ.replace(' primary','')}<button id="restart" class="btn" type="button">下一回合（出新題）→</button></div><h2>本回合錯題</h2><div id="wrongs"></div></section></main>
'''
BROWSE='<details id="browse"><summary>題目清單：標記不熟的題目</summary><div id="blist"></div></details><div class="actions">'+DLQ+'</div>'
CSS='''.hero .btn{display:inline-block;margin:0 6px 8px 0}h3{margin:18px 0 0;font-size:17px}.toolbar{align-items:center}.star{border:2px solid #fbbf24;background:#fff;color:#92400e;border-radius:9px;padding:4px 11px;font:800 14px Arial,"Noto Sans TC","Microsoft JhengHei",sans-serif;cursor:pointer;white-space:nowrap}.star.on{background:#fbbf24;color:#451a03}.lw:has(.star.on){background:#fffbeb}.qhead{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}button.option{width:100%;text-align:left;font-family:inherit;color:inherit}button.option:disabled{cursor:default;color:inherit;opacity:1}button.option:disabled:hover{background:#fff;border-color:#cbd5e1}button.option.right,button.option.right:hover{border-color:#16a34a;background:#dcfce7}button.option.miss,button.option.miss:hover{border-color:#dc2626;background:#fee2e2}body.playing .hero,body.playing .tabs,body.playing .mine{display:none}body.playing .wrap{padding:8px}body.playing #rg-badge{top:9px;bottom:auto;right:14px;padding:5px 10px;font-size:12px}body.playing #wrongCount{display:none}#quiz .feedback{scroll-margin-bottom:75px}#quiz .progress{margin-top:32px}#quiz .meta{position:absolute;top:12px}#quiz{position:relative;margin:0 auto;padding:12px 16px}#quiz .meta{margin:6px 0;display:flex}#quiz .qhead{margin-bottom:6px}#quiz .question{padding:12px 14px;font-size:20px;line-height:1.5}#quiz .options{margin:10px 0;gap:8px}#quiz.short .options{grid-template-columns:1fr 1fr}#quiz .option{padding:10px 12px}#quiz .feedback{margin:8px 0}#quiz .actions{position:sticky;bottom:0;background:#fff;margin:0;padding:8px 0}#quiz .actions .btn{padding:10px 14px;font-size:15px}#quiz.t1 .question{font-size:17px;padding:10px 12px;line-height:1.42}#quiz.t1 .option{font-size:16px;padding:7px 10px;line-height:1.35}#quiz.t1 .options{gap:6px;margin:8px 0}#quiz.t2 .question{font-size:15.5px;padding:8px 10px;line-height:1.36}#quiz.t2 .option{font-size:15px;padding:5px 9px}#quiz.t2 .options{gap:5px;margin:6px 0}#quiz.t2 .btn{padding:8px 11px}#quiz.t2 .qhead,#quiz.t2 .meta{margin:3px 0}@media(max-width:600px){#quiz{padding:9px 11px}#quiz .actions{gap:6px}#quiz .actions .btn{padding:9px 10px;font-size:14px}}.pbar{height:10px;background:#e5e7eb;border-radius:9px;overflow:hidden;margin-bottom:6px}.pbar i{display:block;height:100%;background:#0f766e}#browse{margin-top:14px;border:1px solid var(--line);border-radius:12px;padding:10px 14px}#browse summary{cursor:pointer;font-weight:900}#blist{max-height:520px;overflow:auto;margin-top:8px}.bq{display:grid;grid-template-columns:auto 1fr;gap:12px;align-items:start;padding:10px 0;border-top:1px solid var(--line)}#chList{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:0 8px;max-height:330px;overflow:auto;border:1px solid var(--line);padding:7px;border-radius:12px}'''
GRID='''.wrap{max-width:1240px}#quiz,#roundResult,#select{max-width:940px;margin-left:auto;margin-right:auto}.ghead{display:none}@media(min-width:900px){.ghead,.lw{display:grid;grid-template-columns:1.5fr .75fr 1.2fr 3.2fr 2.6fr;column-gap:14px}.ghead{position:sticky;top:0;z-index:2;background:#0f766e;color:#fff;font-weight:900;padding:10px 14px;border-radius:12px 12px 0 0}.lw{margin:0;border-radius:0;border-top:0;align-items:start}.lh{display:contents}.lt{grid-column:1;grid-row:1}.lp{grid-column:2;grid-row:1}.lz{grid-column:3;grid-row:1}.ls{grid-column:4;grid-row:1;margin:0}.lc{grid-column:5;grid-row:1;margin:0}.le{grid-column:2/5;grid-row:2;font-size:14px}.lb{grid-column:1;grid-row:2}.recbox{grid-column:1/-1;grid-row:3}}'''
G='/high-school-blank-translation-quiz/'
TAILJS=f'<script src="{G}quiz-result-recorder.js?v=20261027-1" defer></script><script src="{G}reward-games.js?v=20261205-5" defer></script>\n</body></html>\n'
def page(title,desc,hero,main,js,css=''):
    return f'''<!doctype html>
<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="{html.escape(desc)}"><title>{html.escape(title)}</title><link rel="stylesheet" href="longteng-b1u5-quiz.css?v=20261027-2">{STYLE.replace('</style>',css+'</style>')}</head><body>
<main class="wrap"><header class="hero"><a class="btn" href="dashboard.html#cap-words">← 回到 Dashboard</a>{hero}<h1 id="title">{html.escape(title)}</h1><p id="description" class="note"></p></header>
{main}{js}{TAILJS}'''
cards=[]
for c in out:
    n=c['n'];nn=f'{n:02d}';sec=['單字片語選擇題','一字多義題'];Q=[]
    for q in c['q2']:
        r=c['rows'][q['r']]
        Q.append(dict(n=q['n'],k=0,q='\n'.join(q['body']),o=q['o'],a=q['a'],x=f"【單字】{r['t']} ({r['p']})：{r['z']}\n【中譯】{q['c']}"))
    for q in c['q3']:
        t='\n'.join(q['body']);parts=t.split('*');assert len(parts)%2==1
        m=[];pos=0
        for i,x in enumerate(parts):
            if i%2: m.append([pos,pos+len(x)])
            pos+=len(x)
        Q.append(dict(n=q['n'],k=1,q=''.join(parts),m=m,o=q['o'],a=q['a'],x=f"【中譯】{q['c']}\n【解析】{q['k']}"))
    L=[]
    for r in c['rows']:
        assert r['s'] in FULL,('缺完整例句',n,r['s'])
        f,e=FULL[r['s']];L.append(dict(g='',t=r['t'],y=speak(r['t']),p=f"({r['p']})",e=e,z=r['z'],s=r['s'],c=r['c'],f=f))
    w(f'cap-words-{nn}-data.js',f'(window.CAP_WORDS=window.CAP_WORDS||{{}})[{n}]='+json.dumps(dict(range=c['rng'],learn=L,quiz=Q),ensure_ascii=False,separators=(',',':'))+';\n')
    nav=''.join(f'<a class="btn" href="cap-words-{m:02d}.html">{t}</a>' for m,t in((n-1,'← 上一章'),(n+1,'下一章 →')) if 1<=m<=N)
    title=f"會考詞彙題 第 {n} 章｜{c['rng']}"
    js=f'''<script src="cap-words-{nn}-data.js?v={V}"></script><script>window.CAP_WORDS_V="{V}"</script><script src="cap-words.js?v={V}"></script><script src="cap-vocab-learn.js?v={V}"></script><script>document.querySelector("#description").textContent="學習區：{len(L)} 個字義總表｜Quiz 區：{len(Q)} 題四選一（含一字多義題 10 題）｜選答案立刻看解析｜自動記錄做過的題目｜可標記不熟並下載";</script>'''
    w(f'cap-words-{nn}.html',page(title,f"國中會考詞彙題第 {n} 章 {c['rng']}：{len(L)} 個字義、{len(Q)} 題四選一。",' '+nav,LEARN+quizhtml('',BROWSE).replace('id="select" class="card"','id="select" class="card hidden"'),js,CSS+GRID))
    cards.append((n,c['rng'],len(L),len(Q)))
nr,nq=sum(c[2] for c in cards),sum(c[3] for c in cards)
chl='<h3>章節</h3><div class="toolbar"><button id="chAll" class="btn" type="button">全選</button><button id="chNone" class="btn" type="button">取消全選</button><span id="chCount" class="note"></span></div><div id="chList">'+''.join(f'<label class="pick"><input class="ch" type="checkbox" checked value="{n}"><b>第 {n} 章</b> {html.escape(r)} <span class="source"></span></label>' for n,r,l,q in cards)+'</div>'
mine='<section class="card mine"><h2>⭐ 我的不熟清單</h2><p class="note">在各章學習區或作答時按「☆ 不熟」，全部 69 章標記的內容都會集中在這裡，可以下載成 Word。</p><div class="actions">'+DLW+DLQ+'</div></section>\n'
meta=json.dumps([[n,r,q] for n,r,l,q in cards],ensure_ascii=False,separators=(',',':'))
allp=page('會考詞彙題｜69 章綜合練習',f'國中會考詞彙題 69 章綜合練習：{nq} 題四選一。','',quizhtml(chl,'')+mine,f'<script>window.CAP_WORDS_V="{V}";window.CAP_META={meta}</script><script src="cap-words.js?v={V}"></script>',CSS)
allp=allp.replace('class="note"></p></header>',f'class="note">69 章｜{nr:,} 個字義｜{nq:,} 題｜選答案立刻看解析｜自動記錄做過的題目，下次出新題</p></header>',1)
w('cap-words-all.html',allp)
# dashboard 區塊
A=lambda h,b,s:f'        <a class="quiz" href="{h}?v={V}"><b>{b}</b><span>{s}</span><em>開始練習 →</em></a>\n'
blk=f'<!-- cap-words:start --><details id="cap-words" class="grammar-subgroup" data-search="國中會考 會考 詞彙題 單字 片語 搭配詞 一字多義 A-Z 69 章 選擇題 MCQ"><summary><span>會考詞彙題 A–Z 完整版（69 章）</span><small>{nr:,} 個字義｜{nq:,} 題選擇題</small></summary><div class="subgroup-content"><div class="grid">\n'
blk+=A('cap-words-all.html','🧩 69 章綜合練習',f'{nq:,} 題｜可跨章節選題／只做一字多義題｜自動記錄，下次出新題｜可標記不熟、下載 DOCX')
for n,r,l,q in cards: blk+=A(f'cap-words-{n:02d}.html',f'第 {n} 章　{html.escape(r)}',f'學習區：{l} 個字義｜Quiz 區：{q} 題四選一｜附答案與中譯')
blk+='    </div></div></details><!-- cap-words:end -->\n'
p=ROOT+'/dashboard.html';d=open(p,encoding='utf-8',newline='').read()
if '<!-- cap-words:start -->' in d: d=re.sub(r'<!-- cap-words:start -->.*?<!-- cap-words:end -->\n',lambda m:blk,d,flags=re.S)
else:
    i=d.index('cap-vocab-10-transition-words.html');i=d.index('\n',i)+1;d=d[:i]+blk+d[i:]
    a='<small>10 個分類｜1083 題選擇題</small>';assert d.count(a)==1;d=d.replace(a,f'<small>10 個分類＋A–Z 69 章｜{1083+nq:,} 題選擇題</small>')
    a='<small>4 大類｜57 份練習</small>';assert d.count(a)==1;d=d.replace(a,'<small>4 大類｜127 份練習</small>')
open(p,'w',encoding='utf-8',newline='').write(d)
print(nr,nq)
