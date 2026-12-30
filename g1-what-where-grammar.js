(() => {
  'use strict';
  const CONFIG = window.G1_WHAT_WHERE, IMG = 'assets/g1-what-where/';
  const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  let questions = [], index = 0, score = 0, streak = 0, hearts = 3, wrong = new Map(), attempted = new Set(), completed = new Set(), currentWrong = false;
  const storeKey = 'grammar-game-best-g1-what-where';
  const shuffle = a => { const c = [...a]; for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]] } return c };
  const norm = v => String(v).trim().toLowerCase().replace(/[‘’`]/g, "'").replace(/\s+/g, ' ').replace(/\s*,\s*/g, ', ').replace(/[.?!]+$/, '').trim();
  const alts = a => a.split('|');
  const first = a => alts(a)[0];
  function updateHud() { $('#hearts').textContent = '❤️'.repeat(hearts) + '🖤'.repeat(3 - hearts); $('#score').textContent = score; $('#streak').textContent = streak }
  function speak(text = questions[index].full) { if (!window.speechSynthesis || !text) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/[✓✗→]/g, ' ')); u.lang = 'en-US'; u.rate = .82; speechSynthesis.speak(u) }
  function start(btn) {
    let pool = CONFIG.items;
    if (btn.dataset.sec) { const secs = btn.dataset.sec.split(','); pool = pool.filter(it => secs.includes(it.id.split('-')[0])) }
    if (window.QuizUpgrade) pool = QuizUpgrade.fresh(pool, QuizUpgrade.key);
    questions = btn.dataset.shuffle ? shuffle(pool).slice(0, +btn.dataset.count) : pool.slice(0, +(btn.dataset.count || pool.length));
    index = 0; score = 0; streak = 0; hearts = 3; wrong = new Map(); attempted = new Set(); completed = new Set();
    $('#select').classList.add('hidden'); $('#result').classList.add('hidden'); $('#quiz').classList.remove('hidden'); show()
  }
  document.querySelectorAll('.mode').forEach(b => b.onclick = () => start(b));
  function show() {
    window.speechSynthesis?.cancel(); currentWrong = false; const it = questions[index]; window.QUID = window.QuizUpgrade?.key(it);
    $('#bar').style.width = (index + 1) / questions.length * 100 + '%';
    $('#meta').textContent = '第 ' + (index + 1) + ' / ' + questions.length + ' 題｜' + CONFIG.zh;
    $('#sec').innerHTML = '<span class="sec">' + esc(it.sec) + '</span>';
    $('#pic').className = 'pic' + (it.wide ? ' wide' : ''); $('#pic').innerHTML = '<img alt="" src="' + IMG + it.img + '.png">';
    $('#question').innerHTML = esc(it.prompt).replace(/___/g, '<span class="blank">&nbsp;</span>');
    $('#feedback').className = 'feedback hidden'; $('#explain').classList.add('hidden'); $('#check').classList.remove('hidden'); $('#next').classList.add('hidden');
    $('#answerArea').innerHTML = '<div class="fields">' + it.answers.map((a, i) => '<div class="field-row"><label>' + (i + 1) + '. ' + esc(it.labels?.[i] || '答案') + '</label><input class="answer" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="請輸入答案"></div>').join('') + '</div>';
    updateHud(); setTimeout(() => $('#answerArea input')?.focus(), 0)
  }
  function grade(it) {
    const fields = [...document.querySelectorAll('.answer')]; if (fields.some(f => !f.value.trim())) return null;
    const flags = fields.map((f, i) => alts(it.answers[i]).some(a => norm(a) === norm(f.value)));
    return { ok: flags.every(Boolean), value: fields.map(f => f.value.trim()).join(' / '), flags, fields }
  }
  $('#check').onclick = () => {
    const it = questions[index], r = grade(it); if (!r) return alert('請先完成每一格答案。'); attempted.add(it.id);
    if (r.ok) {
      completed.add(it.id); streak++; const pts = 10 + Math.min(streak, 5) * 2; score += pts;
      r.fields.forEach(f => { f.classList.remove('incorrect'); f.classList.add('correct') });
      $('#feedback').className = 'feedback ok celebrate'; $('#feedback').innerHTML = '✅ 正確！＋' + pts + ' 分<br><strong>' + esc(it.full) + '</strong><div class="toolbar"><button id="again" class="btn">🔊 再聽一次</button></div>';
      $('#explain').textContent = it.explanation || ''; $('#explain').classList.toggle('hidden', !it.explanation);
      $('#check').classList.add('hidden'); $('#next').classList.remove('hidden'); $('#again').onclick = () => speak(); speak()
    } else {
      if (!currentWrong) { hearts = Math.max(0, hearts - 1); currentWrong = true } streak = 0;
      if (!wrong.has(it.id)) wrong.set(it.id, { it, attempts: [] }); wrong.get(it.id).attempts.push(r.value);
      $('#feedback').className = 'feedback bad'; $('#feedback').innerHTML = '❌ 再試一次！紅框的格子需要修改。<br><small>' + esc(it.explanation || '') + '</small>';
      r.fields.forEach((f, i) => { f.classList.toggle('correct', r.flags[i]); f.classList.toggle('incorrect', !r.flags[i]); if (!r.flags[i]) f.value = '' });
      (document.querySelector('.answer.incorrect') || document.querySelector('#answerArea input'))?.focus()
    }
    updateHud()
  };
  $('#answerArea').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('answer')) { e.preventDefault(); const fs = [...document.querySelectorAll('.answer')], p = fs.indexOf(e.target); p < fs.length - 1 ? fs[p + 1].focus() : $('#check').click() } });
  $('#next').onclick = () => { index++; index >= questions.length ? finish() : show() }; $('#finish').onclick = finish;
  const ans = it => it.answers.map(first).join(' / ');
  function finish() {
    window.speechSynthesis?.cancel(); $('#quiz').classList.add('hidden'); $('#result').classList.remove('hidden');
    const recs = [...wrong.values()].filter(r => attempted.has(r.it.id)), best = Math.max(score, +(localStorage.getItem(storeKey) || 0)); localStorage.setItem(storeKey, best);
    $('#summary').innerHTML = '<div class="stat">⭐ 得分<b>' + score + '</b></div><div class="stat">🏆 最高分<b>' + best + '</b></div><div class="stat">✅ 完成<b>' + completed.size + '</b></div><div class="stat">❌ 曾答錯<b>' + recs.length + '</b></div>';
    $('#wrongList').innerHTML = recs.length ? recs.map((r, i) => '<div class="wrong-card"><b>' + (i + 1) + '. ' + esc(r.it.id) + '</b><p>' + esc(r.it.prompt) + '</p><p><strong>作答：</strong>' + r.attempts.map(esc).join('；') + '</p><p><strong>答案：</strong>' + esc(r.it.full) + '</p></div>').join('') : '<div class="feedback ok">🎉 Perfect Game！本輪沒有錯題。</div>';
    $('#download').classList.toggle('hidden', !recs.length); $('#best').textContent = '目前最高分：' + best;
    if (attempted.size) document.dispatchEvent(new CustomEvent('quiz-result-ready', { detail: { total: attempted.size, correct: Math.max(0, attempted.size - recs.length), wrong: recs.length, mistakeQuestionNumbers: recs.map(r => r.it.id).join(', ') } }))
  }
  $('#restart').onclick = () => location.reload();
  $('#download').onclick = async () => {
    const recs = [...wrong.values()].filter(r => attempted.has(r.it.id)); if (!recs.length) return;
    const name = 'G1_What_Where_錯題_' + new Date().toISOString().slice(0, 10), save = (blob, ext) => { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name + ext; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000) };
    try {
      const { Document, Packer, Paragraph, TextRun, HeadingLevel } = await import('https://esm.sh/docx@9.5.1'), ch = [new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: CONFIG.title + ' 錯題紀錄', bold: true })] })];
      recs.forEach((r, i) => ch.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: (i + 1) + '. ' + r.it.id + '  ' + r.it.sec, bold: true })] }), new Paragraph(r.it.prompt), new Paragraph('作答：' + r.attempts.join('；')), new Paragraph('答案：' + r.it.full)));
      save(await Packer.toBlob(new Document({ sections: [{ children: ch }] })), '.docx')
    } catch (e) { save(new Blob([recs.map((r, i) => (i + 1) + '. ' + r.it.prompt + '\n答案：' + r.it.full).join('\n\n')], { type: 'text/plain;charset=utf-8' }), '.txt') }
  };
  $('#best').textContent = '目前最高分：' + (localStorage.getItem(storeKey) || 0);
})();
