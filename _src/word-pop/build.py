#!/usr/bin/env python3
"""Builds word-pop/*.js: the pop-up meaning (hover / tap) of every word in the sentences of the 捷進 GEPT and AWL pages.

usage: pip install spacy + the en_core_web_sm model, clone the GSATlevel456vocabulary repo next to this one, then
         python3 _src/word-pop/build.py [path of GSATlevel456vocabulary]
Run it after changing a sentence, or a meaning in one of these files (then raise ?v= of word-pop/ in the pages):
  function_words.txt  form|pos|中文|English          the, with, could, …
  names.txt           form|中文|English              people and places
  meanings.txt        word|key|pos|中文|English      key = n / v / adj / adv / x: how the word is used in the sentence
  senses.txt          word|pos|中文|English            extra senses that compete with the word lists
  override.txt        page:sentence:form|word|pos|中文|English   one word of one sentence (wins over everything)
Other words take their meaning from the pages' own word lists and the Vocabulary Board's lists (*-dashboard-data.js); of several
entries, the one whose 中文 matches the sentence's translation is used.
Output: window.WORD_POP = {e: [[word, pos, 中文, English], …], s: {sentence id: {form: index in e}}}
"""
import collections, glob, json, os, re, sys
import spacy

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
BOARD = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "..", "gsatlevel456vocabulary"))
ZONES = (["g", "e", "j", "h", "kb", "ka", "w3", "w4", "w5", "lb", "la"] + [f"t{i}" for i in range(1, 25)] + ["l4", "l5", "l6", "wf"]
         + [f"a{i}" for i in range(1, 11)] + [f"i{i}" for i in range(1, 22)] + ["tc"])  # easier books first
KEY = {"NOUN": "n", "PROPN": "n", "VERB": "v", "AUX": "v", "ADJ": "adj", "ADV": "adv"}
POS = {"NOUN": "n", "PROPN": "n", "VERB": "v|aux", "AUX": "v|aux", "ADJ": "adj|a\\.", "ADV": "adv", "ADP": "prep", "PRON": "pron",
       "DET": "det|art|adj|pron", "CCONJ": "conj", "SCONJ": "conj", "INTJ": "int", "NUM": "num|n"}
FUNCTION = {"ADP", "PRON", "DET", "CCONJ", "SCONJ", "PART", "AUX", "NUM"}
LEMMA = dict(r.split() for r in open(os.path.join(HERE, "lemmas.txt"), encoding="utf-8") if r.strip())  # base forms the tagger gets wrong
NAME_OR_WORD = {"mark": "馬克", "grace": "葛瑞絲"}
WEAK = set("的地得了在是人一不有上下中大小使個之與和或及以為其他把被到會能於很這那它他她我你們著過")
TOKEN = re.compile(r"(?<![0-9A-Za-zÀ-ÿ])(?:U\.S\.|[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ']*)")  # same as in word-pop.js


def load_js(path, start=0):
    text = open(path, encoding="utf-8").read()
    return json.JSONDecoder().raw_decode(text, re.compile(r"(?:window\.|const )\w+ ?= ?").search(text, start).end())[0]


def rows(name, n):
    out = []
    for line in open(os.path.join(HERE, name), encoding="utf-8"):
        if line.strip() and not line.startswith("#"):
            r = line.rstrip("\n").split("|")
            assert len(r) == n, (name, line)
            out.append(r)
    return out


# ---------- the sentences: (page, sentence id, sentence with the answer filled in, translation, [the answer's words]) ----------
def fill(stem, answer):  # = fullSentence() in gept-jiejin-vocab-app.js
    plural = answer if answer.endswith("s") else re.sub(r"([^aeiou])y$", r"\1ie", answer) + "s"
    stem = re.sub(r"_{3,}s\b", lambda m: plural, stem)
    blanks = re.findall(r"_{3,}", stem)
    parts = answer.split()
    if len(blanks) > 1 and len(parts) == len(blanks):
        return re.sub(r"_{3,}", lambda m: parts.pop(0), stem)
    return re.sub(r"_{3,}", lambda m: answer, stem)


def awl_word(raw):  # = primary() in awl-learn.html
    w = re.sub(r"\([^)]*\)", " ", raw)
    w = re.sub(r"[　-鿿＀-￯]+", " ", w)
    w = re.sub(r"\+\s*N\b", " ", w).split("=")[0]
    w = " ".join(t.split("/")[0] for t in re.sub(r"\s*/\s*", "/", w).split())
    return re.sub(r"\.{2,}", " ", re.sub(r"\b[NV]\b$", "", w)).strip()


# = learnForms in gept-jiejin-vocab-app.js
LEARN_FORMS = {"6:relative": "relatives", "8:grape": "grapes", "10:dumpling": "dumplings", "15:CD": "CDs", "20:activity": "activities",
               "25:servant": "servants", "34:bug": "bugs", "35:goose": "geese", "36:wolf": "wolves", "37:bat": "bats"}
# the quizzes' feedback examples (DEFS[…].ex) that still print both choices, such as "a task/mission"
EXTRA = {1: "a mission with more urgency", 2: "He will stay focused", 3: "The teacher put emphasis on it. Can you link with this computer?",
         5: "V", 7: "The band will release an album. V", 8: "to practice medicine", 10: "The cyberattack could pose a risk"}


def sentences():
    for u in load_js(os.path.join(ROOT, "gept-jiejin-vocab-data.js")):
        page = f"gept-u{u['unit']:02d}"
        for i, v in enumerate(u["vocab"]):
            base = re.sub(r"\s*\(.*", "", v["word"]).strip()
            yield page, f"v{i}", fill(v["sentence"], v.get("answer") or LEARN_FORMS.get(f"{u['unit']}:{base}") or base), v["translation"]
        for q in u["questions"]:
            m = re.search(r"【全文中譯】(.*?)【", q["explanation"], re.S)
            yield page, f"q{q['number']}", fill(q["stem"], q["options"][ord(q["answer"]) - 65]), m.group(1) if m else q["explanation"]
    for n in range(1, 11):
        for i, v in enumerate(load_js(os.path.join(ROOT, f"awl/awl-sublist-{n}-data.js"))["items"]):
            yield f"awl-{n}", str(i), fill(v["s"], awl_word(v["w"])), v["zh"]
        if n in EXTRA:
            yield f"awl-{n}", "x", EXTRA[n], ""
    path = os.path.join(ROOT, "awl/awl-sublist-2-news-data.js")
    for p in load_js(path, open(path, encoding="utf-8").read().index("const PASSAGES")):
        for i, par in enumerate(p["paras"]):
            yield "awl-2-news", f"{p['id']}-{i}", "".join(x if isinstance(x, str) else re.sub(r" \([vn]\.\)$", "", x["a"]) for x in par), " ".join(x["zh"] for x in par if not isinstance(x, str))
    path = os.path.join(ROOT, "awl/awl-sublist-2-practice.html")
    for i, (w, pos, phrase, zh, en) in enumerate(load_js(path, open(path, encoding="utf-8").read().index("const DATA"))):
        yield "awl-2-practice", str(i), phrase + " . " + en, zh


FORMS = {r[0]: r[1:] for r in rows("function_words.txt", 4)}
NAMES = {r[0]: ["", r[1], r[2]] for r in rows("names.txt", 3)}
MEANINGS = {(r[0], r[1]): r[2:] for r in rows("meanings.txt", 5)}
OVERRIDE = {r[0]: r[1:] for r in rows("override.txt", 5)}
SITE = collections.defaultdict(list)


def add(rank, word, pos, zh, en):
    word = re.sub(r"\s*\(.*?\)", "", word).strip()
    pos = re.sub(r"[()]|\[[^]]*\]", "", pos).strip()
    if word and zh and en and "遭檢查的字" not in zh:  # a card with a broken 中文
        SITE[word.lower()].append((rank, pos, zh, en, word))


for u in load_js(os.path.join(ROOT, "gept-jiejin-vocab-data.js")):
    for v in u["vocab"]:
        add(0, v["word"], v["pos"].strip("()"), v["chinese"], v["definition"])
for n in range(1, 11):
    for v in load_js(os.path.join(ROOT, f"awl/awl-sublist-{n}-data.js"))["items"]:
        add(12, v["w"], v["pos"], v["cn"], v["def"])
for rank, zone in enumerate(ZONES):
    for unit in load_js(os.path.join(BOARD, f"{zone}-dashboard-data.js")):
        for c in unit["cards"]:
            add(rank, c["w"], c["p"], c.get("c"), c.get("d"))


for w, pos, zh, en in rows("senses.txt", 4):
    add(-1, w, pos, zh, en)


def match(zh, translation):
    """How well a 中文 gloss fits the sentence's translation."""
    best = 0
    for g in re.split(r"[；;，,、／/\s]", re.sub(r"（.*?）|\(.*?\)|【.*?】", "", zh)):
        g = g.strip("…~～.。")
        if not g:
            continue
        core = g[:-1] if len(g) > 1 and g[-1] in "的地" else g
        if core in translation:
            s = 3 if len(core) > 1 else 0.5 if core in WEAK else 2
        elif any(core[k:k + 2] in translation for k in range(len(core) - 1)):
            s = 1.5
        else:
            s = 0.6 if any(ch in translation and ch not in WEAK for ch in core) else 0
        best = max(best, s)
    return best


def clean(zh):
    zh = re.sub(r"（[^（）]*(可數|動詞|名詞|形容詞|副詞|複數)[^（）]*）", "", zh)
    zh = re.sub(r"\s*\((n|v|adj|adv|prep|conj|pron)\.?[^()]*\)", "", zh)
    return zh.replace(";", "；").replace(",", "，").strip("；; ")


def entry(form, lemma, pos, raw, translation):
    """-> [word, pos, 中文, English] for one word of one sentence"""
    if form in FORMS and not (form in ("like", "near", "one", "half", "due") and pos not in FUNCTION):
        return [form if form != "i" else "I", *FORMS[form]]
    if form in NAME_OR_WORD and pos == "PROPN":
        return [raw, "", NAME_OR_WORD[form], "a person's name"]
    name = re.sub(r"'s$|s'$", "", form)
    if (form in NAMES or name in NAMES) and raw[0].isupper() and pos == "PROPN":
        return [raw, *NAMES[form if form in NAMES else name]]
    lemma, key = LEMMA.get(form) or LEMMA.get(lemma, lemma), KEY.get(pos, "x")
    for w in (form, lemma):
        if (w, key) in MEANINGS:
            return [w, *MEANINGS[w, key]]
    found = [e for w in dict.fromkeys((lemma, form)) for e in SITE.get(w, [])]
    same = [e for e in found if re.search(r"(?<![a-z])(" + POS.get(pos, "") + ")", e[1])]
    if found:
        e = max(same or found, key=lambda e: match(e[2], translation) - e[0] * 0.004)
        return [e[4], e[1], clean(e[2]), e[3]]
    for k in ("n", "v", "adj", "adv", "x"):
        for w in (form, lemma):
            if (w, k) in MEANINGS:
                return [w, *MEANINGS[w, k]]
    if name in NAMES:
        return [raw, *NAMES[name]]
    return None


def main():
    nlp = spacy.load("en_core_web_sm", disable=["ner"])
    pages, missing, forms, report = {}, collections.defaultdict(list), set(), []
    items = [(p, i, re.sub(r"[’‘]", "'", s), zh) for p, i, s, zh in sentences()]
    for (page, sid, sentence, zh), doc in zip(items, nlp.pipe(s for _, _, s, _ in items)):
        entries, index, sents = pages.setdefault(page, ([], {}, {}))
        words = sents[sid] = {}
        for m in TOKEN.finditer(sentence):
            form = m.group(0).lower().strip("'")
            if form in words:
                continue
            t = next(t for t in doc if t.idx < m.end() and t.idx + len(t) > m.start())
            e = OVERRIDE.get(f"{page}:{sid}:{form}") or entry(form, t.lemma_.lower(), t.pos_, m.group(0).strip("'"), zh)
            if not e:
                missing[form].append((t.lemma_.lower(), t.pos_, page, sid, sentence))
                continue
            k = json.dumps(e)
            if k not in index:
                index[k] = len(entries)
                entries.append(e)
            words[form] = index[k]
            forms.add(form)
            report.append([page, sid, form, t.lemma_.lower(), t.pos_, e, sentence, zh])
    js = lambda v: json.dumps(v, ensure_ascii=False, separators=(",", ":"))
    os.makedirs(os.path.join(ROOT, "word-pop"), exist_ok=True)
    for page, (entries, _, sents) in pages.items():
        with open(os.path.join(ROOT, "word-pop", page + ".js"), "w", encoding="utf-8") as f:
            f.write("// Built by _src/word-pop/build.py: pop-up meanings of the words in this page's sentences\nwindow.WORD_POP={\"e\":[\n"
                    + ",\n".join(map(js, entries)) + "\n],\"s\":{\n" + ",\n".join(f"{js(k)}:{js(v)}" for k, v in sents.items()) + "\n}};\n")
    json.dump(report, open("/tmp/word-pop-report.json", "w"), ensure_ascii=False)
    json.dump(missing, open("/tmp/word-pop-missing.json", "w"), ensure_ascii=False)
    print(len(items), "sentences,", len(forms), "word forms; no meaning:", len(missing), sorted(missing)[:40])


if __name__ == "__main__":
    main()
