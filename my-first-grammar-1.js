(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const IMG = 'assets/mfg1/';
  const params = new URLSearchParams(location.search);
  const lessonNo = +params.get('lesson') || 0;
  const LESSONS = window.MFG1_LESSONS || [];
  const CONTR = [[/\bisn't\b/g, 'is not'], [/\baren't\b/g, 'are not'], [/\bi'm\b/g, 'i am'], [/\byou're\b/g, 'you are'], [/\bwe're\b/g, 'we are'], [/\bthey're\b/g, 'they are'], [/\bhe's\b/g, 'he is'], [/\bshe's\b/g, 'she is'], [/\bit's\b/g, 'it is'], [/\bthat's\b/g, 'that is'], [/\bwhat's\b/g, 'what is'], [/\bwhere's\b/g, 'where is'], [/\bhow's\b/g, 'how is'], [/\bdon't\b/g, 'do not'], [/\bdoesn't\b/g, 'does not'], [/\bcan't\b/g, 'cannot'], [/\bcan not\b/g, 'cannot'], [/\bthere's\b/g, 'there is']];
  const norm = v => { let s = String(v).toLowerCase().replace(/[‘’`]/g, "'").replace(/[.?!,]/g, ' ').replace(/\s+/g, ' ').trim(); CONTR.forEach(([r, x]) => s = s.replace(r, x)); return s };
  const shuffle = a => { const c = [...a]; for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]] } return c };
  const NUM = '①②③④⑤⑥⑦⑧⑨⑩';
  const gloss = (t, cur) => { let k = 0; return esc(t).replace(/\{([^}]+)\}/g, '<span class="g">($1)</span>').replace(/\[([^\]]+)\]/g, (m, g) => { const i = k++; return `<b class="pick" style="${i === cur ? 'background:#FDE68A;outline:2px solid #F59E0B;' : ''}border-radius:6px;padding:0 3px">(${NUM[i]} ${g.split('/').map(x => x.trim().replace(/\*$/, '')).join(' / ')})</b>` }) };
  const plain = t => String(t).replace(/\{[^}]+\}/g, '');

  if (!lessonNo) {
    $('#title').textContent = 'My First Grammar 1｜全部課次'; $('#sub').textContent = '20 課｜每課 100 題文法＋4 篇閱讀';
    $('#select h2').textContent = '📚 選擇課次';
    let html = '', lastSec = '';
    LESSONS.forEach(l => {
      if (l.section !== lastSec) { html += `<h3 style="grid-column:1/-1;margin:10px 0 0;color:#127A73">${esc(l.section)} ${esc(l.sectionzh)}</h3>`; lastSec = l.section }
      html += `<a class="mode" style="text-decoration:none" href="my-first-grammar-1.html?lesson=${l.n}"><b>${esc(l.label || 'Lesson ' + l.n)}｜${esc(l.title)}</b><span>${esc(l.zh)}</span></a>`;
    });
    $('#modes').innerHTML = html; $('#modes').classList.add('lesson-list'); $('#allLessons').classList.add('hidden');
    return;
  }
  const s = document.createElement('script');
  s.src = `mfg1/L${String(lessonNo).padStart(2, '0')}.js?v=20261205-3`;
  s.onload = init; document.body.appendChild(s);

  let L, items = [], questions = [], index = 0, score = 0, streak = 0, hearts = 3, wrong = new Map(), done = 0, locked = false, built = [];
  function init() {
    L = window.MFG1_LESSON; document.title = `MFG1 Lesson ${L.n} ${L.title}`;
    $('#title').textContent = `${L.label || 'Lesson ' + L.n}｜${L.title}`; $('#sub').textContent = `${L.zh}｜${L.section} ${L.sectionzh}`;
    L.types.forEach((t, ti) => t.items.forEach((it, k) => items.push({ ...it, part: ti, partTitle: `Part ${ti + 1} ${t.title} ${t.zh}`, key: t.key, no: k + 1 })));
    L.passages.forEach((p, pi) => {
      (p.picks || []).forEach((q, k) => items.push({ ...q, key: 'R', dok: '文法圈選', q: `${NUM[k]} 選出短文括號裡正確的字`, part: 5 + pi, partTitle: `Reading ${pi + 1} ${p.title}`, passage: pi, pick: k, no: k + 1 }));
      p.mcq.forEach((q, k) => items.push({ ...q, key: 'R', part: 5 + pi, partTitle: `Reading ${pi + 1} ${p.title}`, passage: pi, no: k + 1 }));
    });
    items.forEach((it, i) => it.gid = i + 1);
    const g = items.filter(i => i.key !== 'R').length, r = items.length - g;
    let m = `<button class="mode" data-filter="grammar"><b>🏆 文法全部挑戰</b><span>${g} 題｜Part 1–5 依序</span></button>
      <button class="mode" data-filter="grammar" data-count="20"><b>⚡ 隨機 20 題</b><span>文法題洗牌挑戰</span></button>
      <button class="mode" data-filter="reading"><b>📖 閱讀理解</b><span>${r} 題｜4 篇短文＋簡答參考答案</span></button>`;
    L.types.forEach((t, ti) => m += `<button class="mode" data-part="${ti}"><b>Part ${ti + 1}｜${esc(t.title)}</b><span>${esc(t.zh)}｜20 題</span></button>`);
    $('#modes').innerHTML = m;
    document.querySelectorAll('.mode').forEach(b => b.onclick = () => start(b));
  }
  function start(b) {
    let pool = items;
    if (b.dataset.filter === 'grammar') pool = items.filter(i => i.key !== 'R');
    if (b.dataset.filter === 'reading') pool = items.filter(i => i.key === 'R');
    if (b.dataset.part) pool = items.filter(i => i.part === +b.dataset.part);
    if (window.QuizUpgrade) pool = QuizUpgrade.fresh(pool, QuizUpgrade.key);
        questions = b.dataset.count ? shuffle(pool).slice(0, +b.dataset.count) : pool;
    index = 0; score = 0; streak = 0; hearts = 3; wrong = new Map(); done = 0;
    ['#select', '#result'].forEach(x => $(x).classList.add('hidden')); $('#quiz').classList.remove('hidden'); show();
  }
  function hud() { $('#hearts').textContent = '❤️'.repeat(hearts) + '🖤'.repeat(3 - hearts); $('#score').textContent = score; $('#streak').textContent = streak }
  function full(it) {
    if (it.key === 'C') return it.s.replace(/\(([^)]*)\)/, it.a);
    if (it.key === 'F') { const a = it.a.split(' || ')[0].split(' | '); let k = 0; return it.s.replace(/___/g, () => a[k++] || '') }
    if (it.key === 'T') { const a = it.a.split(' || ')[0], parts = a.split(' | ');
      if (parts.length > 1) { let k = 0; return it.s.replace(/___/g, () => parts[k++] || '') }
      return !it.s.includes('→') && !/^[A-Z].*[.?!]$/.test(a) ? it.s.replace(/___/, a).replace(/\s*\([^)]*\)\s*$/, '').replace(/\s+\./, '.') : a }
    if (it.key === 'R') return '';
    return it.a.split(' || ')[0];
  }
  function speak(t) { if (!window.speechSynthesis || !t) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = .82; speechSynthesis.speak(u) }
  function show() {
    window.speechSynthesis?.cancel(); locked = false; const it = questions[index]; window.QUID = window.QuizUpgrade?.key(it);
    $('#bar').style.width = (index + 1) / questions.length * 100 + '%';
    $('#meta').textContent = `第 ${index + 1} / ${questions.length} 題｜${L.label || 'Lesson ' + L.n} ${L.title}`;
    $('#sec').innerHTML = `<span class="sec">${esc(it.partTitle)}</span>`;
    $('#feedback').className = 'feedback hidden'; $('#check').classList.remove('hidden'); $('#next').classList.add('hidden');
    $('#passage').innerHTML = ''; $('#pic').innerHTML = it.icon ? `<img alt="" src="${IMG}${it.icon}">` : '';
    let q = '', a = '';
    if (it.key === 'R') {
      const p = L.passages[it.passage];
      $('#passage').innerHTML = `<div class="passage"><h3>${esc(p.title)}</h3>${gloss(p.text, it.pick)}</div>`; $('#pic').innerHTML = p.icon && /^(pair|near|far)-/.test(p.icon) ? `<img alt="" src="${IMG}${p.icon}">` : '';
      q = `<span class="dok">[${esc(it.dok)}]</span> ${esc(it.q)}`;
      a = '<div class="options">' + it.opts.map((o, i) => `<button class="option" data-i="${i}">(${'ABCD'[i]}) ${esc(o)}</button>`).join('') + '</div>';
      $('#check').classList.add('hidden');
    } else if (it.key === 'C') {
      q = esc(it.s.replace(/\(([^)]*)\)/, '___')).replace('___', '<span class="blank">&nbsp;</span>');
      a = '<div class="options">' + it.opts.map((o, i) => `<button class="option" data-o="${esc(o)}">${esc(o)}</button>`).join('') + '</div>';
      $('#check').classList.add('hidden');
    } else if (it.key === 'O') {
      q = '把字卡依正確順序排好（點字卡加入，點上方字卡可移除）';
      built = []; const order = shuffle(it.words.map((w, i) => ({ w, i })));
      a = `<div id="built" class="built"></div><div class="tiles">${order.map(o => `<button class="tile" data-i="${o.i}">${esc(o.w)}</button>`).join('')}</div><div class="muted">句尾：${esc(it.punct)}</div>`;
    } else {
      const n = it.a.split(' || ')[0].split(' | ').length;
      const lab = it.key === 'X' ? '寫出改正後的完整句子' : it.key === 'F' ? '填入答案' : (it.s.includes('→') ? '寫出完整句子（或只寫空格的答案）' : '寫出答案');
      q = it.key === 'X' ? '❌ ' + esc(it.s) : esc(it.s).replace(/___/g, '<span class="blank">&nbsp;</span>');
      if (it.sp) q = esc(it.sp).replace(/___/g, '<span class="blank">&nbsp;</span>');
      a = '<div class="fields">' + Array.from({ length: n }, (_, i) => `<div class="field-row"><label>${it.sp ? (i === 0 ? '1. 寫出括號裡正確的字' : '2. 寫出完整答句') : (n > 1 ? (i + 1) + '. ' : '') + lab}</label><input class="answer" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></div>`).join('') + '</div>';
    }
    $('#question').innerHTML = q; $('#answerArea').innerHTML = a; hud();
    document.querySelectorAll('.option').forEach(b => b.onclick = () => choose(b));
    document.querySelectorAll('.tile').forEach(b => b.onclick = () => { built.push(+b.dataset.i); b.classList.add('used'); drawBuilt() });
    setTimeout(() => $('#answerArea input')?.focus(), 0);
  }
  function drawBuilt() {
    const it = questions[index];
    $('#built').innerHTML = built.map((i, k) => `<button class="tile" data-k="${k}">${esc(it.words[i])}</button>`).join('');
    $('#built').querySelectorAll('.tile').forEach(b => b.onclick = () => { const i = built.splice(+b.dataset.k, 1)[0]; document.querySelector(`.tiles .tile[data-i="${i}"]`).classList.remove('used'); drawBuilt() });
  }
  function good(it, text) { correctFx(it, text) }
  function choose(b) {
    if (locked) return; const it = questions[index];
    const ok = it.key === 'R' ? +b.dataset.i === it.ans : b.dataset.o === it.a;
    if (ok) { b.classList.add('right'); good(it) } else { b.classList.add('wrongpick'); bad(it, b.textContent) }
  }
  function bad(it, val, msg) {
    streak = 0; if (!wrong.has(it.gid)) { hearts = Math.max(0, hearts - 1); wrong.set(it.gid, { it, attempts: [] }) } wrong.get(it.gid).attempts.push(val);
    $('#feedback').className = 'feedback bad'; $('#feedback').innerHTML = '❌ 再試一次！' + (msg ? '<br><small>' + esc(msg) + '</small>' : ''); hud();
  }
  function correctFx(it) {
    locked = true; done++; streak++; const pts = wrong.has(it.gid) ? 5 : 10 + Math.min(streak, 5) * 2; score += pts;
    const f = full(it);
    $('#feedback').className = 'feedback ok celebrate';
    $('#feedback').innerHTML = `✅ 正確！＋${pts} 分` + (f ? `<br><strong>${esc(f)}</strong>` : `<br><strong>${esc(it.opts[it.ans])}</strong>`);
    $('#check').classList.add('hidden'); $('#next').classList.remove('hidden'); hud(); speak(f);
    try { window.RewardGames && window.RewardGames.correct() } catch (_) { }
  }
  $('#check').onclick = () => {
    const it = questions[index]; if (locked) return;
    if (it.key === 'O') {
      if (built.length < it.words.length) return alert('請把全部字卡排好。');
      const val = built.map(i => it.words[i]).join(' ') + it.punct;
      if (norm(val) === norm(it.a) && val.trim()[0] === it.a.trim()[0]) { $('#built').classList.add('correct'); good(it) }
      else { $('#built').classList.add('incorrect'); bad(it, val, '注意：句子開頭要大寫，順序再想想。'); setTimeout(() => { $('#built').classList.remove('incorrect') }, 900) }
      return;
    }
    const fields = [...document.querySelectorAll('.answer')]; if (fields.some(f => !f.value.trim())) return alert('請先完成答案。');
    const alts = it.a.split(' || ').map(x => x.split(' | '));
    const vals = fields.map(f => f.value);
    const ok = alts.some(set => set.length === vals.length && set.every((x, i) => norm(x) === norm(vals[i])));
    const okT = !ok && it.key === 'T' && vals.length === 1 && alts.some(set => { const c = (it.s.includes('→') ? it.s.split('→')[1] : it.s).replace(/^\s*\([^)]*\)\s*/, '').replace(/\s*\([^)]*\)\s*$/, '').replace(/___/, vals[0]); return norm(c) === norm(set[0]) });
    if (ok || okT) { fields.forEach(f => f.classList.add('correct')); good(it) }
    else { fields.forEach(f => f.classList.add('incorrect')); bad(it, vals.join(' / '), it.key === 'X' ? '提示：每句只有一個錯誤。' : '') }
  };
  $('#answerArea').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('answer')) { e.preventDefault(); locked ? $('#next').click() : $('#check').click() } });
  $('#next').onclick = () => { if (index < questions.length - 1) { index++; show() } else finish() };
  $('#finish').onclick = finish;
  function finish() {
    window.speechSynthesis?.cancel();
    const total = Math.max(done + [...wrong.values()].filter(w => !w.done).length, 1);
    const attempted = new Set([...questions.slice(0, index + (locked ? 1 : 0)).map(q => q.gid), ...wrong.keys()]).size || 1;
    const wrongN = wrong.size, correctN = Math.max(0, attempted - wrongN);
    $('#quiz').classList.add('hidden'); $('#result').classList.remove('hidden');
    $('#summary').innerHTML = `<p>已作答：${attempted} 題　答對題數：${correctN} 題　錯題數：${wrongN} 題　⭐ ${score} 分</p>`;
    $('#wrongList').innerHTML = wrongN ? '<h3>錯題複習</h3>' + [...wrong.values()].map(w => `<div class="wrong-card"><b>第 ${w.it.gid} 題｜${esc(w.it.partTitle)}</b><br>${esc(w.it.s || w.it.q || w.it.a)}<br>你的答案：${esc(w.attempts.join('；'))}<br>✅ ${esc(w.it.key === 'R' ? w.it.opts[w.it.ans] : full(w.it))}</div>`).join('') : '<p>全部答對，太棒了！🎉</p>';
    const reading = questions.some(q => q.key === 'R');
    $('#whBox').innerHTML = reading ? '<h3>✍️ 簡答題（用本課文法回答，點開看參考答案）</h3>' + L.passages.map((p, i) => `<p><b>Reading ${i + 1} ${esc(p.title)}</b></p>` + p.wh.map(w => `<details class="wh"><summary>${esc(w.q)}</summary>${esc(w.a)}</details>`).join('')).join('') : '';
    const best = Math.max(score, +(localStorage.getItem('mfg1-best-' + L.n) || 0)); try { localStorage.setItem('mfg1-best-' + L.n, best) } catch (_) { }
    try { window.QuizResultRecorder && window.QuizResultRecorder.record({ total: attempted, wrong: wrongN, mistakeQuestionNumbers: [...wrong.keys()].join(', ') }) } catch (_) { }
  }
  $('#restart').onclick = () => { $('#result').classList.add('hidden'); $('#select').classList.remove('hidden') };
})();
