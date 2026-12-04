/* 國高中文法開麥拉 — Learn（表格＋填空即時對答案）與 MCQ（點選即顯示答案與解析）共用程式 */
(() => {
  'use strict';
  const DATA = window.GRAMMAR_CAMERA || [];
  const mode = document.body.dataset.mode;
  const id = new URLSearchParams(location.search).get('ch') || '01';
  const index = Math.max(0, DATA.findIndex(c => c.id === id));
  const ch = DATA[index];
  const $ = s => document.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  if (!ch) { $('#app').textContent = '找不到這個章節。'; return; }

  const label = `第 ${Number(ch.id)} 章 ${ch.title}`;
  document.title = `${label}｜${mode === 'mcq' ? 'MCQ' : 'Learn'}｜國高中文法開麥拉`;
  $('#title').textContent = `${label} ${ch.en}`;
  const nav = $('#nav'), other = mode === 'mcq' ? 'learn' : 'mcq';
  const link = (text, href, primary) => { const a = el('a', 'btn' + (primary ? ' primary' : ''), text); a.href = href; nav.append(a); };
  if (DATA[index - 1]) link('← 上一章', `grammar-camera-${mode}.html?ch=${DATA[index - 1].id}`);
  link(other === 'mcq' ? '做本章 MCQ 20 題 →' : '回本章 Learn 表格', `grammar-camera-${other}.html?ch=${ch.id}`, true);
  if (DATA[index + 1]) link('下一章 →', `grammar-camera-${mode}.html?ch=${DATA[index + 1].id}`);
  const app = $('#app');

  /* ---------- Learn ---------- */
  function renderLearn() {
    ch.learn.forEach(sec => {
      const card = el('section', 'card');
      card.append(el('h2', '', esc(sec.h)));
      if (sec.note) card.append(el('p', 'note', esc(sec.note)));
      const table = el('table');
      table.append(el('thead', '', '<tr>' + sec.head.map(h => `<th>${esc(h)}</th>`).join('') + '</tr>'));
      table.append(el('tbody', '', sec.rows.map(r => '<tr>' + r.map(c => `<td>${c}</td>`).join('') + '</tr>').join('')));
      const scroll = el('div', 'table-scroll'); scroll.append(table); card.append(scroll);
      app.append(card);
    });
    const card = el('section', 'card');
    card.append(el('h2', '', '填空練習：寫完按 Enter 或點別處，立刻對答案'));
    const status = el('p', 'note'); card.append(status);
    const norm = s => s.toLowerCase().replace(/[’‘`]/g, "'").replace(/[.!?,]+$/g, '').replace(/\s+/g, ' ').trim();
    const done = new Map();
    const update = () => { status.textContent = `已作答 ${done.size} / ${ch.practice.length}｜第一次就答對 ${[...done.values()].filter(Boolean).length} 題`; };
    ch.practice.forEach((p, i) => {
      const item = el('div', 'item');
      const [before, after] = p.s.split('____');
      const line = el('div');
      line.append(el('span', 'num', `${i + 1}.`), document.createTextNode(before));
      const input = el('input', 'blank' + (Math.max(...p.a.map(a => a.length)) > 12 ? ' wide' : ''));
      Object.assign(input, { type: 'text', autocomplete: 'off', spellcheck: false });
      input.setAttribute('autocapitalize', 'off'); input.setAttribute('autocorrect', 'off');
      input.setAttribute('aria-label', `第 ${i + 1} 題答案`);
      const show = el('button', 'btn mini', '看答案'); show.type = 'button';
      line.append(input, document.createTextNode(after || ''), show);
      const fb = el('div', 'fb'); fb.setAttribute('aria-live', 'polite');
      const check = reveal => {
        const value = norm(input.value);
        if (!value && !reveal) return;
        const right = p.a.some(a => norm(a) === value);
        if (!done.has(i)) done.set(i, right && !reveal);
        input.classList.toggle('ok', right); input.classList.toggle('bad', !right && !!value);
        fb.className = 'fb ' + (right ? 'ok' : 'bad');
        fb.innerHTML = (right ? '✔ 答對了！' : `✘ 正確答案：<b>${esc(p.a.join(' / '))}</b>`) + `<br>${esc(p.e)}`;
        update();
      };
      input.addEventListener('change', () => check(false));
      input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); check(false); } });
      show.addEventListener('click', () => check(true));
      item.append(line, fb); card.append(item);
    });
    const reset = el('button', 'btn', '全部重寫'); reset.type = 'button';
    reset.addEventListener('click', () => { done.clear(); card.querySelectorAll('.blank').forEach(b => { b.value = ''; b.className = b.className.replace(/ (ok|bad)/g, ''); }); card.querySelectorAll('.fb').forEach(f => { f.className = 'fb'; f.innerHTML = ''; }); update(); });
    card.append(reset); update(); app.append(card);
  }

  /* ---------- MCQ ---------- */
  function renderMcq() {
    const total = ch.mcq.length, answers = new Map();
    const bar = el('div', 'scorebar'); app.append(bar);
    const summary = el('section', 'card'); summary.id = 'gc-summary'; summary.hidden = true;
    const update = () => {
      const correct = [...answers.values()].filter(a => a.right).length;
      bar.innerHTML = `<span>已作答 ${answers.size} / ${total}</span><span>答對 ${correct}｜答錯 ${answers.size - correct}</span>`;
      if (answers.size !== total) return;
      const wrong = ch.mcq.map((_, i) => i + 1).filter(n => !answers.get(n - 1).right);
      summary.hidden = false;
      summary.innerHTML = `<h2>本章成績</h2><p class="summary">答對 ${correct} / ${total} 題（${Math.round(correct / total * 100)} 分）</p><p class="note">${wrong.length ? '答錯的題目：第 ' + wrong.join('、') + ' 題' : '全部答對！'}</p>`;
      const again = el('button', 'btn primary', '再做一次'); again.type = 'button';
      again.addEventListener('click', () => location.reload()); summary.append(again);
      summary.scrollIntoView({ behavior: 'smooth', block: 'center' });
      document.dispatchEvent(new CustomEvent('quiz-result-ready', { detail: {
        total, correct, wrong: total - correct, mistakeQuestionNumbers: wrong.join(', '),
        responses: ch.mcq.map((m, i) => ({ questionNumber: i + 1, answer: m.o[answers.get(i).pick], correctAnswer: m.o[m.a], isCorrect: answers.get(i).right }))
      } }));
    };
    ch.mcq.forEach((m, i) => {
      const card = el('section', 'card');
      card.append(el('p', 'q', `<span class="num">${i + 1}.</span>${esc(m.q)}`));
      const opts = el('div', 'opts'), fb = el('div', 'fb'); fb.setAttribute('aria-live', 'polite');
      m.o.forEach((text, k) => {
        const b = el('button', 'opt', `(${'ABCD'[k]}) ${esc(text)}`); b.type = 'button';
        b.addEventListener('click', () => {
          if (answers.has(i)) return;
          const right = k === m.a;
          answers.set(i, { pick: k, right });
          opts.querySelectorAll('.opt').forEach((o, n) => { o.disabled = true; if (n === m.a) o.classList.add('ok'); });
          if (!right) b.classList.add('bad');
          fb.className = 'fb ' + (right ? 'ok' : 'bad'); fb.style.marginLeft = '0';
          fb.innerHTML = `${right ? '✔ 答對了！' : '✘ 答錯了。'}答案：<b>(${'ABCD'[m.a]}) ${esc(m.o[m.a])}</b><br>解析：${esc(m.e)}`;
          update();
        });
        opts.append(b);
      });
      card.append(opts, fb); app.append(card);
    });
    app.append(summary); update();
  }

  (mode === 'mcq' ? renderMcq : renderLearn)();
})();
