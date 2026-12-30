#!/usr/bin/env python3
"""raw.json（extract.py 產生）＋ extra.json（原卷沒有解析的補充解析）→ longteng-b1*-{cloze,context-cloze,passage-structure}.html
用法: python3 build.py raw.json"""
import json, re, sys, pathlib
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]; V = '20261230-1'
D = json.load(open(sys.argv[1])); X = json.load(open(HERE / 'extra.json'))
# 原卷錯字更正：(單元, 題型, 題號, 欄位, 原文, 更正)
FIX = [('R3', 'cloze', 7, 'ex', '1988年', '1998年'), ('U8', 'cloze', 1, 'opts', 'even thought', 'even though'),
       ('U8', 'cloze', 8, 'p', '{{3}} may outside', '{{3}} way outside'), ('U9', 'cloze', 3, 'p', 'Second the subject', 'Second, the subject'),
       ('U9', 'cloze', 3, 'opts', 'stands for', 'stand for'), ('U9', 'cloze', 3, 'opts', 'comes in', 'come in'),
       ('U9', 'cloze', 3, 'opts', 'sets up', 'set up'), ('U9', 'cloze', 3, 'opts', 'makes use of', 'make use of'),
       ('U7', 'struct', 2, 'p', '{{1}}That', '{{1}} That'), ('U9', 'bank', 2, 'p', 'one’s{{6}}', 'one’s {{6}}'), ('U9', 'cloze', 14, 'p', '{{1}} .', '{{1}}.')]
for u, k, n, f, a, b in FIX:
    it = D[u][k][n - 1]; s = json.dumps(it[f], ensure_ascii=False); assert s.count(a) == 1, (u, k, n, a, s.count(a)); it[f] = json.loads(s.replace(a, b))
KIND = {'cloze': ('cloze', '克漏字'), 'bank': ('context-cloze', '文意選填'), 'struct': ('passage-structure', '篇章結構')}
def notes(s):
    s = s.replace('salesperson的複數形', '複數形')
    return [[a.strip(), z.strip('； ')] for a, z in re.findall(r"([A-Za-z][A-Za-z ,'’\-]*[A-Za-z])[；\s]*([^A-Za-z]+)", s)]
def sentences(par, struct=False):
    out = []; cur = ''
    for w in par.split(' '):
        cur += (' ' if cur else '') + w; bare = re.sub(r'</?i>', '', w)
        if (struct and re.fullmatch(r'\{\{\d\}\}', cur)) or re.search(r'[.!?][”’)]*$', bare) and not re.search(r'(^|[“(])(Mr|Mrs|Ms|Dr|St|vs|No|[A-Z])\.$', bare): out.append(cur); cur = ''
    if cur: out.append(cur)
    # 引號內問句後接小寫（例如 "...?" says）不斷句；純編號不獨立成句
    res = []
    for s in out:
        if res and (re.match(r'(<i>)?[a-z]', s) or re.fullmatch(r'\d+\.', res[-1]) or re.search(r'\b[ap]\.m\.$', res[-1]) and not re.match(r'[A-Z7]', s)): res[-1] += ' ' + s
        else: res.append(s)
    return res
rows = []
for u in D:
    code = 'b1' + u.lower(); name = 'Review 3' if u == 'R3' else 'Unit ' + u[1]
    for k, items in D[u].items():
        if not items: continue
        slug, zh = KIND[k]; sets = []
        for it in items:
            extra = X.pop(f'{u}-{k}-{it["n"]}', None); assert bool(extra) != bool(it['ex']), (u, k, it['n']); ex = extra or it['ex']
            N = len(it['ans']); s = {'n': it['n'], 'src': it['src'], 'p': [sentences(x, k == 'struct') for x in it['p'].split('\n')], 'ans': it['ans'], 'notes': notes(it['notes'])}
            if k == 'cloze': s['opts'] = [[re.sub(r'\s*;\s*', ' … ', o[c]) for c in 'ABCD'] for o in it['opts']]
            else: s['bank'] = it['bank']
            s['ex'] = {c: ex[c] for c in it['bank']} if k == 'bank' else [ex[str(i + 1)] for i in range(N)]
            if extra: s['add'] = 1
            sets.append(s)
        blanks = sum(len(s['ans']) for s in sets); file = f'longteng-{code}-{slug}.html'; title = f'龍騰普高 Book 1 {name}｜{zh}'
        desc = f'{len(sets)} 篇文章｜{blanks} 格｜選了立刻看答案和解析｜下次先出沒做過的文章｜可標記不熟、下載錯題'
        data = json.dumps({'id': f'{code}-{slug}', 'kind': k, 'title': title, 'sets': sets}, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
        (ROOT / file).write_text(f'''<!doctype html>
<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="{title}：{desc}"><title>{title}</title><link rel="stylesheet" href="longteng-b1u5-quiz.css?v=20261027-2"><link rel="stylesheet" href="passage-quiz.css?v={V}"></head><body>
<main class="wrap"><header class="hero"><a class="btn" href="dashboard.html#senior-longteng">← 回到 Dashboard</a><h1 id="title">{title}</h1><p class="note">{desc}</p></header><div id="pq"></div></main>
<script>window.QUIZ_UPGRADE_OFF=true;window.PASSAGE_QUIZ={data};</script><script src="passage-quiz.js?v={V}"></script><script src="/high-school-blank-translation-quiz/quiz-result-recorder.js?v=20261230-3" defer></script><script src="/high-school-blank-translation-quiz/reward-games.js?v=20261230-3" defer></script>
</body></html>
''', encoding='utf-8')
        rows.append((u, zh, file, len(sets), blanks)); print(*rows[-1])
assert not X, X.keys()
# Dashboard
p = ROOT / 'dashboard.html'; h = p.read_text(encoding='utf-8')
h = re.sub(r'\n        <a class="quiz" href="longteng-b1(?:u[789]|r3)-(?:cloze|context-cloze|passage-structure)\.html[^\n]*', '', h)
h = re.sub(r'\n      <div class="unit" data-search="b1r3 [^\n]*\n      </div></div>', '', h)
for u in ('U7', 'U8', 'U9', 'R3'):
    links = ''.join(f'\n        <a class="quiz" href="{f}?v={V}"><b>{zh}</b><span>{n} 篇文章｜{b} 格｜即時批改＋解析｜不重複出題｜下載錯題</span><em>開始測驗 →</em></a>' for uu, zh, f, n, b in rows if uu == u)
    if u == 'R3':
        m = re.search(r'<div class="unit" data-search="b1r2 .*?\n      </div></div>', h, re.S); assert m
        h = h[:m.end()] + '\n      <div class="unit" data-search="b1r3 review 3 龍騰 克漏字 綜合測驗 文意選填 cloze"><h3>B1R3</h3><div class="grid">' + links + '\n      </div></div>' + h[m.end():]
    else:
        m = re.search(r'<div class="unit" data-search="b1' + u.lower() + r' 龍騰 .*?(?=\n      </div></div>)', h, re.S); assert m
        blk = m[0] + links
        if '克漏字' not in blk.split('"><h3>')[0]: blk = blk.replace(' 引導式翻譯', ' 引導式翻譯 克漏字 綜合測驗 文意選填 篇章結構 cloze', 1)
        h = h[:m.start()] + blk + h[m.end():]
b1 = re.search(r'<details class="publisher" data-search="龍騰 普高 book 1 b1">.*?</details>', h, re.S)[0]
h = h.replace(b1, re.sub(r'<small>\d+ 份測驗</small>', f'<small>{b1.count("class=\"quiz\"")} 份測驗</small>', b1, count=1))
p.write_text(h, encoding='utf-8')
