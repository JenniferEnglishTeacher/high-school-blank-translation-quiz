/* kcis-final-mock-quiz.js — KCIS Fall 2026 final mock tests (vocabulary + grammar), one question or one passage at a time.
   The page loads kcis-g<grade>-final-mock-<cet|fet>-data.js (window.KCIS_MOCK) first.
   Item types: mcq {q,o,a}｜fill {q with [[id]] blanks, b:{id:{a:[answers], o:[choices], c:"corrected sentence", w:1 whole sentence}}, bank, table, ctx}｜free {q,s} (self-check, not scored). */
(() => {
  'use strict';
  const D = window.KCIS_MOCK, app = document.getElementById('app');
  const st = document.createElement('style'); st.textContent = `:root{--accent:#1d4ed8;--bg:#f4f7fb;--ink:#172033;--muted:#65748b;--line:#d9e2ef;--ok:#15803d;--okbg:#ecfdf3;--bad:#b91c1c;--badbg:#fff1f2;--voice:#6d28d9}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:Arial,"Noto Sans TC","Microsoft JhengHei",sans-serif;line-height:1.65}
.wrap{max-width:980px;margin:auto;padding:15px}.hero,.card{background:#fff;border:1px solid var(--line);border-radius:18px;padding:22px;margin:15px 0;box-shadow:0 6px 22px #0f172a0c}
.hero{background:linear-gradient(135deg,#e0ecff,#fff)}h1{margin:4px 0;font-size:clamp(24px,4vw,36px)}h2,h3{margin-top:0}.muted{color:var(--muted)}.hidden{display:none!important}
.topnav{display:flex;flex-wrap:wrap;gap:8px}.topnav a{padding:6px 12px;border-radius:999px;background:#fff;border:1px solid var(--line);text-decoration:none;color:#1e3a8a;font-weight:800;font-size:14px}.topnav a.on{background:var(--accent);color:#fff;border-color:var(--accent)}
.badge{display:inline-block;padding:3px 10px;border-radius:999px;background:#dbeafe;color:#1e3a8a;font-weight:800;font-size:13px;margin-right:6px}
.actions{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0}.btn{border:0;border-radius:10px;padding:11px 16px;font:800 16px Arial,"Noto Sans TC",sans-serif;cursor:pointer;background:#e5e7eb;color:var(--ink);text-decoration:none}
.primary{background:var(--accent);color:#fff}.voice{background:var(--voice);color:#fff}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}
.sec-btn{padding:16px;text-align:left;border:2px solid var(--line);border-radius:13px;background:#fff;cursor:pointer;font:inherit}.sec-btn:hover{border-color:var(--accent);background:#eff6ff}.sec-btn b{display:block;font-size:18px}
.progress{height:10px;background:#e5e7eb;border-radius:999px;overflow:hidden}.bar{height:100%;background:var(--accent);transition:width .2s}.meta{display:flex;justify-content:space-between;flex-wrap:wrap;color:var(--muted);font-weight:800;margin:8px 0 14px}
.question{font-size:19px;font-weight:700;padding:16px;background:#f8fafc;border-radius:12px;line-height:2.1}.question input{font:inherit;font-size:18px;padding:2px 8px;border:2px solid #94a3b8;border-radius:8px;min-width:90px;margin:0 3px;text-align:center}
.question input.right{border-color:var(--ok);background:var(--okbg);color:var(--ok)}.question input.wrong{border-color:var(--bad);background:var(--badbg)}
.options{display:grid;gap:9px;margin:14px 0}.option{display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border:2px solid #cbd5e1;border-radius:10px;background:#fff;font:700 17px Arial,"Noto Sans TC",sans-serif;cursor:pointer;text-align:left;color:var(--ink)}
.option .letter{flex:0 0 auto;width:28px;height:28px;border-radius:50%;background:#e2e8f0;display:grid;place-items:center;font-size:14px}.option.correct{border-color:var(--ok);background:var(--okbg)}.option.incorrect{border-color:var(--bad);background:var(--badbg);opacity:.75}
.feedback,.reference{padding:13px;border-radius:10px;font-weight:700;margin:12px 0;white-space:pre-wrap}.feedback.ok{background:var(--okbg);color:var(--ok)}.feedback.bad{background:var(--badbg);color:var(--bad)}.feedback.info{background:#eff6ff;color:#1e3a8a}
.reference{border:2px solid #bbf7d0;background:#f0fdf4;font-weight:600}.hint{padding:11px 13px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;margin:10px 0;font-weight:700;color:#92400e}
textarea{width:100%;min-height:110px;font:inherit;font-size:17px;padding:12px;border:2px solid #94a3b8;border-radius:10px}
.summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}.stat{padding:14px;border:1px solid var(--line);border-radius:11px;background:#fafafa}.stat b{display:block;font-size:28px}
.wrong-card{margin:10px 0;padding:13px;border:1px solid #fecaca;border-radius:11px;background:#fff7f7}
table.study{width:100%;border-collapse:collapse;font-size:15px}table.study th,table.study td{border-bottom:1px solid var(--line);padding:8px 6px;text-align:left;vertical-align:top}table.study th{background:#eff6ff}
.spk{border:0;background:#ede9fe;color:var(--voice);border-radius:8px;padding:2px 8px;cursor:pointer;font-size:14px}details.studybox summary{cursor:pointer;font-weight:900;font-size:18px}
label.chk{display:inline-flex;gap:8px;align-items:center;font-weight:700}
@media(max-width:620px){.wrap{padding:8px}.hero,.card{padding:15px}.question{font-size:17px}table.study{font-size:13px}}
.question{font-weight:600}.question p{margin:0 0 10px}.question h3{margin:0 0 8px;text-align:center}.question u{text-underline-offset:4px;text-decoration-thickness:2px;text-decoration-color:var(--accent)}
.question input.t{max-width:100%}.question input.t.wide{display:block;width:100%;text-align:left;margin:6px 0;padding:7px 12px}.question input.t.half{width:min(100%,25em);text-align:left}
.gap{font-size:0}.bank{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:10px;margin:0 0 12px;border:2px solid #93c5fd;border-radius:12px;background:#fff;line-height:1.4}
.chip{border:1px solid #bfdbfe;background:#eff6ff;color:#1e3a8a;border-radius:999px;padding:5px 13px;font:800 16px Arial,sans-serif;cursor:pointer}.chip.used{opacity:.4;text-decoration:line-through}
.question .pk input{min-width:0;width:auto;margin:0;padding:0}.pk{display:inline-flex;gap:5px;align-items:center;border:2px solid #cbd5e1;border-radius:9px;background:#fff;padding:0 9px;margin:2px;line-height:1.8;cursor:pointer}.pk.right{border-color:var(--ok);background:var(--okbg);color:var(--ok)}.pk.wrong{border-color:var(--bad);background:var(--badbg)}
.key{color:var(--ok);font-weight:800;margin:0 4px}.ctx{max-height:38vh;overflow:auto;background:#fff;border:1px solid var(--line);border-radius:10px;padding:10px 14px;margin-bottom:12px;font-weight:400;line-height:1.7;font-size:17px}
.tw{overflow-x:auto;margin-bottom:12px}.tw table{border-collapse:collapse;width:100%;background:#fff;font-size:16px;line-height:1.5}.tw th,.tw td{border:1px solid #94a3b8;padding:7px 9px;text-align:left}
.chip:focus-visible,.option:focus-visible,.btn:focus-visible,.sec-btn:focus-visible{outline:3px solid #93c5fd;outline-offset:2px}h2.group{margin:0 0 10px}`; document.head.appendChild(st);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rich = s => esc(s).replace(/&lt;(\/?)u&gt;/g, '<$1u>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  const plain = s => String(s).replace(/<\/?u>|\*\*/g, '');
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const $ = s => app.querySelector(s), $$ = s => [...app.querySelectorAll(s)];

  // ---------- answer matching: ignore capitals and punctuation, accept contractions and full forms, keep possessive apostrophes ----------
  const norm = s => String(s || '').toLowerCase().replace(/[\u2018\u2019\u201b\u2032\uff07`\u00b4]/g, "'").replace(/[.,!?;:"\u201c\u201d\u3002\uff0c\uff1f\uff01-]/g, ' ').replace(/\s+/g, ' ').trim();
  function forms(s) {
    const t = norm(s).replace(/\bwon't\b/g, 'will not').replace(/\b(?:can't|cannot)\b/g, 'can not').replace(/n't\b/g, ' not').replace(/'ve\b/g, ' have').replace(/'re\b/g, ' are').replace(/'m\b/g, ' am').replace(/'ll\b/g, ' will').trim();
    const S = /(^|\b(?:he|she|it|who|what|where|when|how|that|there))'s\b/g;
    return [...new Set([t.replace(S, '$1 is'), t.replace(S, '$1 has')].map(x => x.replace(/\s+/g, ' ').trim()))];
  }
  const pad = s => ' ' + s + ' ';
  function hit(b, v) {
    const u = forms(v); if (!norm(v)) return false;
    if (b.a.some(a => forms(a).some(x => u.includes(x)))) return true;
    return !!b.c && forms(b.c).some(c => u.some(x => pad(c).includes(pad(x)) && b.a.some(a => forms(a).some(y => pad(x).includes(pad(y))))));
  }

  let voice = null; const canSpeak = 'speechSynthesis' in window;
  const pickVoice = () => { const vs = speechSynthesis.getVoices(); voice = vs.find(v => /en-US/i.test(v.lang) && /Samantha|Google US|Jenny|Aria/i.test(v.name)) || vs.find(v => /^en[-_]US/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null; };
  if (canSpeak) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  const hush = () => { if (canSpeak) speechSynthesis.cancel(); };
  function speak(t) { if (!canSpeak) return; hush(); const u = new SpeechSynthesisUtterance(plain(t).replace(/_{2,}/g, ' ')); u.lang = 'en-US'; u.rate = 0.9; if (voice) u.voice = voice; speechSynthesis.speak(u); }

  const base = D.slug.replace(/-(cet|fet)$/, '-'), secs = D.sections;
  document.title = `KCIS ${D.title}｜Fall 2026`;
  let queue = [], idx = 0, log = [], cur = null;
  const label = l => `${l.sec.name.replace(/^(Part \w+).*/, '$1')}｜第 ${l.n} 題`;

  function hero(small) {
    return `<section class="hero"><nav class="topnav"><a href="dashboard.html#primary-kcis-myview">← Dashboard</a>${['CET', 'FET'].map(k => `<a class="${k === D.kind ? 'on' : ''}"${k === D.kind ? ' aria-current="page"' : ''} href="${base}${k.toLowerCase()}.html">${D.grade} ${k}</a>`).join('')}</nav>
      <h1${small ? ' style="font-size:clamp(19px,3vw,24px)"' : ' style="margin-top:12px"'}>${esc(D.title)}</h1>${small ? '' : `<p class="muted"><b>Fall 2026 Final Mock Test</b>｜${esc(D.scope)}｜共 ${D.total} 題<br>題號和紙本考卷一樣。可以隨時按「結束作答」，下次會先出沒做過的題目。</p>`}</section>`;
  }
  function start() {
    hush();
    app.innerHTML = hero() + `<section class="card"><h2 class="group">選擇練習範圍</h2><div class="grid">${secs.map((s, i) => `<button class="sec-btn" data-sec="${i}"><b>${esc(s.name)}</b><span class="muted">${s.count} 題｜${esc(s.desc)}</span></button>`).join('')}
      <button class="sec-btn" data-sec="all"><b>整份考卷依序作答</b><span class="muted">${D.total} 題</span></button></div><p><label class="chk"><input type="checkbox" id="shuf"> 題目隨機排序</label></p></section>`;
    $$('[data-sec]').forEach(b => b.onclick = () => {
      const shuf = $('#shuf').checked, q = [];
      (b.dataset.sec === 'all' ? secs : [secs[+b.dataset.sec]]).forEach(s => { let it = s.items.map(x => ({ sec: s, it: x })); if (window.QuizUpgrade) it = QuizUpgrade.fresh(it, x => s.id + '-' + x.it.n); q.push(...(shuf ? shuffle(it) : it)); });
      begin(q);
    });
  }
  function begin(q) { queue = q; idx = 0; log = []; render(); }
  function render() {
    cur = queue[idx]; window.QUID = cur.sec.id + '-' + cur.it.n; hush();
    ({ mcq: renderMcq, fill: renderFill, free: renderFree })[cur.it.t](cur.it);
    window.scrollTo({ top: 0 });
  }
  function shell(q, inner) {
    const done = log.filter(l => l.scored), s = cur.sec;
    app.innerHTML = hero(true) + `<section class="card"><div class="progress"><div class="bar" style="width:${Math.round(idx / queue.length * 100)}%"></div></div>
      <div class="meta"><span>${esc(s.name)}｜第 ${cur.it.n} 題</span><span>進度 ${idx + 1} / ${queue.length}｜答對 ${done.filter(l => l.ok).length} / ${done.length}</span></div><p class="muted" style="margin:0 0 8px">${esc(s.desc)}</p>
      <div class="question">${q}</div>${inner}<div id="hint"></div><div id="fb" aria-live="polite"></div>
      <div class="actions"><button class="btn primary hidden" id="next">${idx + 1 < queue.length ? '下一題 →' : '查看結果'}</button>${s.tip ? '<button class="btn" id="tip">💡 文法提示</button>' : ''}<button class="btn" id="quit">結束作答</button></div></section>`;
    $('#next').onclick = () => { idx++; idx < queue.length ? render() : results(); };
    $('#quit').onclick = results;
    if (s.tip) $('#tip').onclick = () => { $('#hint').innerHTML = `<div class="hint">💡 ${esc(s.tip)}</div>`; };
  }
  const fb = (cls, t) => { $('#fb').innerHTML = `<div class="feedback ${cls}">${t}</div>`; };
  const showNext = () => { const n = $('#next'); n.classList.remove('hidden'); n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' }); };
  window.RewardGamesConfig = { ...window.RewardGamesConfig, manual: true }; // this page reports correct answers itself, one per finished question number
  const reward = n => { for (let i = 0; i < n; i++) document.dispatchEvent(new CustomEvent('reward-correct')); }; // 5 = one mini-game (reward-games.js)
  const add = o => log.push({ sec: cur.sec, it: cur.it, ...o });
  const head = it => (it.h ? `<h3>${esc(it.h)}</h3>` : '') + (it.ctx ? `<div class="ctx" tabindex="0">${rich(it.ctx)}</div>` : '')
    + (it.table ? `<div class="tw"><table>${it.table.map((r, i) => `<tr>${r.map((c, j) => i && j ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table></div>` : '');

  // ---------- multiple choice ----------
  function renderMcq(q) {
    const L = 'ABCDEF', key = `(${L[q.a]}) ${q.o[q.a]}`, blank = /_{3,}/.test(q.q);
    shell(head(q) + rich(q.q), `<div class="options">${q.o.map((o, i) => `<button class="option" data-i="${i}"><span class="letter">${L[i]}</span><span>${esc(o)}</span></button>`).join('')}</div>`);
    const full = () => plain(q.q).replace(/_{3,}/, () => q.o[q.a]);
    let first = null, done = false;
    $$('.option').forEach(b => b.onclick = () => {
      if (done) return; const i = +b.dataset.i; if (first === null) first = i;
      if (i !== q.a) { b.classList.add('incorrect'); b.disabled = true; fb('bad', '✘ 不正確，再試一次。'); return; }
      done = true; b.classList.add('correct');
      add({ n: q.n, ok: first === q.a, scored: true, q: plain(q.q), answer: key, mine: first === q.a ? '' : `(${L[first]}) ${q.o[first]}` });
      const show = blank && !/… |\n/.test(q.q);
      fb('ok', `✔ 正確！答案是 ${esc(key)}${first === q.a ? '' : '（曾答錯，列入錯題複習）'}${show ? '\n' + esc(full()) : ''}`);
      if (show) speak(full().replace(/\b[AB]: /g, '')); reward(1); showNext();
    });
  }

  // ---------- fill in: one or more blanks ----------
  function renderFill(it) {
    const ids = Object.keys(it.b), num = id => id.match(/^\d+/)[0], nums = [...new Set(ids.map(num))], multi = nums.length > 1;
    const len = Math.max(...ids.map(i => it.b[i].a[0].length)), ch = Math.min(24, Math.max(8, len + 4));
    const field = id => {
      const b = it.b[id], name = `aria-label="第 ${num(id)} 題答案"`;
      if (b.o) return `<span class="pick" role="radiogroup" ${name}>${b.o.map(o => `<label class="pk"><input type="radio" name="r${id}" data-id="${id}" value="${esc(o)}">${esc(o)}</label>`).join(' / ')}</span>`;
      const cls = b.w === 1 ? 'wide' : b.w || b.c ? 'half' : '';
      return `<span class="gap">______</span><input class="t ${cls}" data-id="${id}" ${name}${cls ? '' : ` style="width:${ch}ch"`}${it.ph ? ` placeholder="${esc(it.ph)}"` : ''} autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">`;
    };
    const bank = it.bank ? `<div class="bank">${it.bank.map(w => `<button type="button" class="chip" data-w="${esc(w)}">${esc(w)}</button>`).join(' ')}</div>` : '';
    shell(head(it) + bank + rich(it.q).replace(/\[\[(\w+)\]\]/g, (_, id) => field(id)).replace(/<br>(?=<span class="gap">_+<\/span><input class="t wide")/g, ' '), '<div class="actions"><button class="btn primary" id="check">檢查答案</button></div>');
    const els = id => $$(`.question [data-id="${id}"]`), texts = $$('.question input.t');
    const val = id => it.b[id].o ? (els(id).find(e => e.checked) || {}).value || '' : els(id)[0].value.trim();
    let tries = 0, done = false, warned = false, last = texts[0]; const first = {}, wrote = {}, good = {};
    if (texts[0]) texts[0].focus({ preventScroll: true });
    const used = () => $$('.chip').forEach(c => c.classList.toggle('used', texts.some(t => norm(t.value) === norm(c.dataset.w))));
    texts.forEach((t, i) => {
      t.onfocus = () => { last = t; }; t.oninput = () => { t.classList.remove('wrong'); used(); };
      t.onkeydown = e => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); if (done) return $('#next').click(); const n = texts.slice(i + 1).find(x => !x.readOnly && !x.value.trim()); n ? n.focus() : check(); };
    });
    $$('.chip').forEach(c => c.onclick = () => {
      if (done) return; const t = last && !last.readOnly ? last : texts.find(x => !x.readOnly); if (!t) return;
      t.value = c.dataset.w; used(); const n = texts.slice(texts.indexOf(t) + 1).find(x => !x.readOnly && !x.value.trim()); if (n) { last = n; if (matchMedia('(hover:hover)').matches) n.focus({ preventScroll: true }); }
    });
    const mark = (id, ok) => els(id).forEach(e => { const box = it.b[id].o ? e.closest('.pk') : e; box.classList.remove('right', 'wrong'); if (!it.b[id].o || e.checked) box.classList.add(ok ? 'right' : 'wrong'); if (ok) it.b[id].o ? e.disabled = true : e.readOnly = true; });
    const answer = n => ids.filter(i => num(i) === n).map(i => it.b[i].a[0]).join(' … ');
    const sentence = () => { const c = ids.length === 1 && it.b[ids[0]]; return c && c.c ? c.c : c && c.w === 1 ? c.a[0] : plain(it.q).replace(/\[\[(\w+)\]\]/g, (_, i) => it.b[i].a[0]).replace(/\((?:\d+)\) /g, ''); };
    $('#check').onclick = check;
    function check() {
      if (done) return; const empty = ids.filter(i => !val(i)).length;
      if (empty === ids.length) return fb('info', '請先寫答案。');
      if (empty && !warned && !tries) { warned = true; return fb('info', `還有 ${empty} 格沒寫。寫完再檢查，或再按一次「檢查答案」送出。`); }
      tries++; ids.forEach(i => { const ok = hit(it.b[i], val(i)); if (tries === 1) { first[i] = ok; wrote[i] = val(i); } good[i] = ok; mark(i, ok); });
      const bad = ids.filter(i => !good[i]), okNum = nums.filter(n => ids.every(i => num(i) !== n || good[i])).length;
      if (!bad.length) return finish(true);
      if (tries === 1) { fb('bad', multi ? `✘ ${nums.length} 題中有 ${okNum} 題正確。修改紅色的格子，再檢查一次。` : '✘ 不正確，修改後再檢查一次。'); const e = els(bad[0])[0]; if (!it.b[bad[0]].o) e.focus({ preventScroll: true }); return; }
      finish(false);
    }
    function finish(allGood) {
      done = true; $('#check').classList.add('hidden');
      ids.forEach(i => { if (!good[i]) els(i).forEach(e => { it.b[i].o ? e.disabled = true : e.readOnly = true; }); });
      if (multi) ids.filter(i => !good[i]).forEach(i => { const e = els(i), last = e[e.length - 1]; (it.b[i].o ? last.closest('.pick') : last).insertAdjacentHTML('afterend', `<span class="key">${esc(it.b[i].a[0])}</span>`); });
      const rows = nums.map(n => { const mine = ids.filter(i => num(i) === n), ok = mine.every(i => first[i]); const r = { n, ok, scored: true, q: multi ? (it.h || cur.sec.name) : plain(it.q).replace(/\[\[\w+\]\]/g, '______'), answer: answer(n), mine: ok ? '' : mine.map(i => wrote[i] || '（空白）').join(' … ') }; add(r); return log[log.length - 1]; });
      const firstOk = rows.filter(r => r.ok).length;
      if (allGood) {
        fb('ok', multi ? `✔ 全部正確！第一次答對 ${firstOk} / ${nums.length} 題。` : `✔ 正確！${rows[0].ok ? '' : '（第二次答對，列入錯題複習）'}\n${esc(sentence())}`);
      } else fb('bad', multi ? `第一次答對 ${firstOk} / ${nums.length} 題。綠色的字是正確答案。` : `正確答案：${esc(answer(nums[0]))}${ids[0] && it.b[ids[0]].w === 1 ? '' : '\n' + esc(sentence())}`);
      reward(nums.filter(n => ids.every(i => num(i) !== n || good[i])).length);
      if (!multi) speak(sentence().replace(/\b[AB]: /g, ''));
      if (!allGood && !multi && ids.some(i => it.b[i].w === 1)) { // other correct sentences are possible
        $('#fb').insertAdjacentHTML('beforeend', '<div class="actions"><button class="btn" id="same">我的句子意思和文法都對，算對</button></div>');
        $('#same').onclick = e => { rows[0].ok = true; rows[0].self = true; reward(1); e.target.disabled = true; e.target.textContent = '已改成答對（自己評的）'; };
      }
      showNext();
    }
  }

  // ---------- free writing: compare with a sample ----------
  function renderFree(it) {
    shell(rich(it.q), '<p></p><textarea id="ta" aria-label="Your answer" placeholder="Write your answer here..."></textarea><div class="actions"><button class="btn primary" id="show">核對範例</button></div><div id="ref"></div>');
    $('#show').onclick = () => {
      const t = $('#ta').value.trim(); if (t.length < 5) return fb('info', '請先寫下你的答案，再看範例。');
      $('#fb').innerHTML = ''; $('#show').disabled = true;
      $('#ref').innerHTML = `<div class="reference"><b>範例</b>\n${esc(it.s)}</div><div class="actions"><button class="btn primary" data-self="1">我寫得不錯</button><button class="btn" data-self="0">還需要加強</button></div>`;
      $$('[data-self]').forEach(b => b.onclick = () => { const ok = b.dataset.self === '1'; add({ n: it.n, ok, scored: false, q: plain(it.q), answer: it.s, mine: t }); $$('[data-self]').forEach(x => { x.disabled = true; }); if (ok) { fb('ok', '✔ 完成！'); reward(1); } showNext(); });
    };
  }

  // ---------- results ----------
  function results() {
    hush(); const sc = log.filter(l => l.scored), wrong = sc.filter(l => !l.ok), right = sc.length - wrong.length, weak = log.filter(l => !l.scored && !l.ok);
    const card = l => `<div class="wrong-card"><b>${esc(label(l))}</b><br>${esc(l.q).replace(/\n/g, '<br>')}<br>${l.mine && l.scored ? `✘ 你的答案：${esc(l.mine)}<br>` : ''}✔ ${l.scored ? '正確答案' : '範例'}：<b>${esc(l.answer)}</b></div>`;
    const redo = [...new Map(wrong.concat(weak).map(l => [l.sec.id + l.it.n, { sec: l.sec, it: l.it }])).values()];
    // id is endScreen (not #result) so the recorder saves this score once, from the event below
    app.innerHTML = hero(true) + `<section class="card" id="endScreen"><h2>測驗結果</h2><div class="summary"><div class="stat">已作答<b>${sc.length}</b>題</div><div class="stat">第一次答對<b>${right}</b>題</div><div class="stat">錯題<b>${wrong.length}</b>題</div><div class="stat">成績<b>${sc.length ? Math.round(right / sc.length * 100) : 0}</b>分</div></div>
      ${wrong.length || weak.length ? '<h3 style="margin-top:18px">錯題複習</h3>' + wrong.concat(weak).map(card).join('') : ''}
      <div class="actions">${redo.length ? '<button class="btn primary" id="redo">再做一次錯題</button>' : ''}<button class="btn" id="again">重新開始</button><a class="btn" href="dashboard.html#primary-kcis-myview">回 Dashboard</a></div></section>`;
    if (redo.length) $('#redo').onclick = () => begin(redo);
    $('#again').onclick = start;
    if (sc.length) document.dispatchEvent(new CustomEvent('quiz-result-ready', { detail: { total: sc.length, correct: right, wrong: wrong.length, mistakeQuestionNumbers: wrong.map(l => l.sec.id + '-' + l.n).join(', '), responses: sc.map(l => ({ section: l.sec.name, number: l.n, correct: l.ok, answer: l.mine || l.answer, ...(l.self ? { selfMarked: true } : {}) })) } }));
    window.scrollTo({ top: 0 });
  }
  start();
})();
