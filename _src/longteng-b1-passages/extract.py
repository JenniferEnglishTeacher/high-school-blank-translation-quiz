#!/usr/bin/env python3
"""從龍騰「題目與答案解析卷」docm 擷取 克漏字（綜合測驗）、文意選填、篇章結構 → raw.json
用法: python3 -I extract.py OUT.json R3=檔.docm U7=檔.docm ...   (需要 pandoc)"""
import sys, re, json, subprocess
CIRC = '①②③④⑤⑥⑦⑧⑨⑩'
def clean(s):
    s = s.replace('\\*', '⁎').replace('**', '')
    s = re.sub(r'\[([^\]]*)\]\{\.underline\}', r'\1', s)
    s = re.sub(r'\*([^*\n]+)\*', lambda m: re.sub(r'^([\s\u3000]*)(.*?)(\s*)$', r'\1<i>\2</i>\3', m[1]), s)
    s = re.sub(r'\^([^^\s]+)\^', r'\1', s); s = re.sub(r'~(\d)~', r'\1', s)
    s = re.sub(r'\\([^\w\s]|_)', r'\1', s)
    return s
def section(md, name):
    m = re.search(r'^\*\*[一二三四五六七八九十]+、' + name + r'\*\*\s*$', md, re.M)
    if not m: return ''
    n = re.search(r'^\*\*[一二三四五六七八九十]+、', md[m.end():], re.M)
    return md[m.end():m.end() + n.start()] if n else md[m.end():]
def tidy(s): return re.sub(r'[ \t]+', ' ', s.replace('\u3000', ' ')).strip()
def opts(s):
    p = re.split(r'\(([A-J])\)\s*', s)
    return {p[i]: tidy(p[i + 1]) for i in range(1, len(p), 2)}
out = {}
for arg in sys.argv[2:]:
    unit, path = arg.split('=', 1)
    md = subprocess.run(['pandoc', '-f', 'docx', '-t', 'markdown-smart', '--wrap=none', path], capture_output=True, text=True, check=True).stdout
    out[unit] = {}
    for kind, name in (('cloze', '綜合測驗'), ('bank', '文意選填'), ('struct', '篇章結構')):
        sec = section(md, name); items = []
        for blk in re.split(r'^\d+\.\s+(?=\S|\u3000)', sec, flags=re.M)[1:]:
            body, rest = re.split(r'^>|^【', blk, maxsplit=1, flags=re.M)[0], blk
            body = clean(body)
            lines = [l.strip(' \u3000\\') for l in body.split('\n')]; lines = [l for l in lines if l]
            src = re.search(r'^【(.+?)】', blk, re.M)[1]
            quote = clean('\n'.join(l[1:].strip() for l in blk.split('\n') if l.startswith('>')))
            it = {'n': len(items) + 1, 'src': src, 'notes': ''}
            passage, bank = [], {}
            for l in lines:
                if l.startswith('註：'): it['notes'] = tidy(l[2:].replace('\u3000', '；').replace('；；', '；')).strip('；'); it['_nl'] = 1; continue
                if '作答時不需考慮大小寫' in l: continue
                if re.match(r'^①\s*_{4,}|^⑥\s*_{4,}', l): it.pop('_nl', None); continue
                if kind != 'cloze' and re.match(r'^\([A-J]\)', l): bank.update(opts(l)); continue
                if it.pop('_nl', None): it['notes'] += '；' + tidy(l); continue
                passage.append(tidy(l))
            it.pop('_nl', None)
            t = '\n'.join(passage)
            t = re.sub(r'__\((\d+)\)__', r'{{\1}}', t); t = re.sub(r'__([①-⑩])__', lambda m: '{{%d}}' % (CIRC.index(m[1]) + 1), t)
            it['p'] = t
            a = re.search(r'解答(.*?)(?=解析|$)', quote, re.S)[1]
            ex = quote.split('解析', 1)[1] if '解析' in quote else ''
            if kind == 'cloze':
                it['ans'] = [k for _, k in re.findall(r'\((\d+)\)([A-D])', a)]
                it['opts'] = [opts(m[1]) for m in re.finditer(r'^[（(][\s\u3000]*[)）]\(\d+\)(.*)$', quote, re.M)]
                e = re.split(r'(?:^|\n)\s*\((\d+)\)\s*', '\n' + ex.strip(' \u3000')); it['ex'] = {e[i]: tidy(e[i + 1]) for i in range(1, len(e), 2)}
            else:
                it['ans'] = re.findall(r'[①-⑩]([A-J])', a); it['bank'] = bank
                if kind == 'bank': it['ex'] = opts(ex) if ex else {}
                else:
                    e = re.split(r'([①-⑩])', ex); it['ex'] = {str(CIRC.index(e[i]) + 1): tidy(e[i + 1]) for i in range(1, len(e), 2)}
            items.append(it)
            nums = [int(x) for x in re.findall(r'\{\{(\d+)\}\}', t)]
            N = len(it['ans']); bad = []
            if sorted(set(nums)) != list(range(1, N + 1)): bad.append('blanks %s' % nums)
            if kind == 'cloze' and (len(it['opts']) != N or any(list(o) != list('ABCD') for o in it['opts'])): bad.append('opts')
            if kind != 'cloze' and (any(k not in bank for k in it['ans']) or len(set(it['ans'])) != N): bad.append('bank')
            if '__' in t or '\\' in json.dumps(t, ensure_ascii=False).replace('\\n', '').replace('\\"', ''): bad.append('leftover')
            if it['ex'] and len(it['ex']) != (len(bank) if kind == 'bank' else N): bad.append('ex %s' % list(it['ex']))
            if bad: print('CHECK', unit, kind, it['n'], bad)
        out[unit][kind] = items
        print(unit, kind, len(items), 'passages', sum(len(i['ans']) for i in items), 'blanks; no-ex:', [(i['n'], len(i['ans'])) for i in items if not i['ex']])
json.dump(out, open(sys.argv[1], 'w'), ensure_ascii=False, indent=1)
