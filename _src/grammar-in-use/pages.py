# Writes grammar-in-use-learn.html / -mcq.html and (re)builds the dashboard block. Usage: python3 pages.py REPO VERSION
import json, re, sys
repo, V = sys.argv[1], sys.argv[2]
src = open(f'{repo}/grammar-in-use-index.js', encoding='utf-8').read()
sections = json.loads(re.search(r'GIU_SECTIONS=(.*?);\n', src).group(1))
index = json.loads(re.search(r'GIU_INDEX=(.*?);\n', src).group(1))

def page(mode, desc):
    rec = '<script src="/high-school-blank-translation-quiz/quiz-result-recorder.js?v=20261027-1" defer></script>' if mode == 'mcq' else ''
    return f'''<!doctype html>
<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Grammar in Use｜{desc}"><title>Grammar in Use｜{'MCQ' if mode == 'mcq' else 'Learn'}</title><link rel="stylesheet" href="grammar-camera.css?v={V}"></head>
<body data-mode="{mode}"><main class="wrap"><header class="hero"><a class="btn" href="dashboard.html#grammar-in-use">← 回到 Dashboard</a><h1 id="title">Grammar in Use</h1><p>{desc}</p></header>
<nav id="nav" class="nav" aria-label="單元導覽"></nav><div id="app"></div></main>
<script src="grammar-in-use-index.js?v={V}"></script>
<script>window.GC_CONFIG={{prefix:"grammar-in-use",param:"u",suite:"Grammar in Use",list:window.GIU_INDEX,label:c=>"Unit "+Number(c.id)+" "+c.title,sub:c=>c.zh,load:id=>"grammar-in-use-data/u"+id+".js?v={V}"}};</script>
<script src="grammar-camera.js?v={V}"></script>{rec}
</body></html>
'''
open(f'{repo}/grammar-in-use-learn.html', 'w', encoding='utf-8').write(page('learn', 'Learn：文法重點表格＋填空手寫練習，寫完立刻對答案'))
open(f'{repo}/grammar-in-use-mcq.html', 'w', encoding='utf-8').write(page('mcq', 'MCQ：每個 unit 20 題四選一，點選後立刻顯示答案與中文解析'))

esc = lambda t: t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')
groups = ''
for k, (a, b, en, zh) in enumerate(sections, 1):
    us = [u for u in index if u['sec'] == k]
    if not us: continue
    cards = ''
    for u in us:
        n = int(u['id'])
        cards += f'''
          <div class="unit" data-search="grammar in use unit {n} {esc(u['title'])} {esc(u['zh'])}"><h3>Unit {n}　{esc(u['title'])}｜{esc(u['zh'])}</h3><div class="grid">
          <a class="quiz" href="grammar-in-use-learn.html?u={u['id']}&amp;v={V}"><b>Learn｜Unit {n}</b><span>{u['tables']} 張文法表格＋{u['practice']} 題填空｜手寫作答立刻對答案</span><em>開始學習 →</em></a>
          <a class="quiz" href="grammar-in-use-mcq.html?u={u['id']}&amp;v={V}"><b>MCQ｜Unit {n}</b><span>{u['mcq']} 題｜四選一｜點選立刻顯示答案與中文解析</span><em>開始測驗 →</em></a>
          </div></div>'''
    groups += f'''
        <details class="grammar-subgroup" data-search="grammar in use {esc(en)} {esc(zh)}"><summary><span>{k}. {esc(en)}｜{esc(zh)}</span><small>Unit {a}–{b}｜{len(us)} 個 unit</small></summary><div class="subgroup-content">{cards}
        </div></details>'''
total = len(index)
kw = 'Grammar in Use 文法單元 Murphy ' + ' '.join(f'{s[2]} {s[3]}' for s in sections)
block = f'''        <details id="grammar-in-use" class="grammar-subgroup" data-search="{esc(kw)}"><summary><span>Grammar in Use 文法單元</span><small>{total} 個 unit｜每個 unit Learn＋MCQ 20 題</small></summary><div class="subgroup-content">{groups}
        </div></details>
'''
d = open(f'{repo}/dashboard.html', encoding='utf-8').read()
start = d.find('        <details id="grammar-in-use"')
if start >= 0:  # replace the existing block
    end = d.index('        <details id="grammar-camera"')
    d = d[:start] + block + d[end:]
else:
    anchor = '        <details id="grammar-camera"'
    assert d.count(anchor) == 1
    d = d.replace(anchor, block + anchor)
    d = d.replace('<a href="#grammar">Grammar 文法</a><a href="#travel-english">Travel English</a><a href="#other">其他</a></article>',
                  '<a href="#grammar">Grammar 文法</a><a href="#grammar-in-use">Grammar in Use</a><a href="#travel-english">Travel English</a><a href="#other">其他</a></article>')
    head = d.index('<summary><span>國小國中高中 Grammar 文法</span>')
    d = d[:head] + d[head:].replace('<small>74 份完整練習</small>', '<small>74 份完整練習＋Grammar in Use</small>', 1)
open(f'{repo}/dashboard.html', 'w', encoding='utf-8').write(d)
print('dashboard units:', total)
