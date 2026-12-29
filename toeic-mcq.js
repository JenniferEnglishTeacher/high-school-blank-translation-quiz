/* TOEIC 測驗引擎：支援單題與「文章＋題組」，全部作答後送出成績 */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const sets = window.TOEIC_SETS || [], id = new URLSearchParams(location.search).get('set');
  const set = id ? sets.find(s => s.id === id) : sets[0], app = $('#app');
  if (!set) { app.textContent = '找不到這份測驗。'; return; }
  document.title = `TOEIC ${set.title}`; $('#title').textContent = `TOEIC ${set.title}｜${set.sub}`;
  const items = set.groups.flatMap(g => g.items), total = items.length, answers = new Map();
  const bar = el('div', 'scorebar'), summary = el('section', 'card'); summary.id = 'toeic-summary'; summary.hidden = true;
  const count = el('span'), tally = el('span'); bar.append(count, tally); app.append(bar);
  const update = () => {
    const correct = [...answers.values()].filter(a => a.right).length;
    count.textContent = `已作答 ${answers.size} / ${total}`; tally.textContent = `答對 ${correct}｜答錯 ${answers.size - correct}`;
    if (answers.size !== total) return;
    const wrong = items.map((_, i) => i + 1).filter(n => !answers.get(n - 1).right);
    const again = el('button', 'btn primary', '再做一次'); again.type = 'button'; again.onclick = () => location.reload();
    summary.append(el('h2', '', '本次成績'), el('p', 'summary', `答對 ${correct} / ${total} 題（${Math.round(correct / total * 100)} 分）`),
      el('p', 'note', wrong.length ? `答錯的題目：第 ${wrong.join('、')} 題` : '全部答對！'), again);
    summary.hidden = false; summary.scrollIntoView({ behavior: 'smooth', block: 'center' });
    document.dispatchEvent(new CustomEvent('quiz-result-ready', { detail: { total, correct, wrong: total - correct, mistakeQuestionNumbers: wrong.join(', '),
      responses: items.map((m, i) => ({ questionNumber: i + 1, answer: m.o[answers.get(i).pick], correctAnswer: m.o[m.a], isCorrect: answers.get(i).right })) } }));
  };
  let n = 0;
  for (const g of set.groups) {
    if (g.passage) { const c = el('section', 'card'); if (g.title) c.append(el('h2', '', g.title)); c.append(el('div', 'passage', g.passage)); app.append(c); }
    for (const m of g.items) {
      const i = n++, card = el('section', 'card'), q = el('p', 'q'), opts = el('div', 'opts'), fb = el('div', 'fb');
      q.append(el('span', 'num', `${i + 1}.`), ' ' + m.q); fb.setAttribute('aria-live', 'polite'); fb.style.marginLeft = '0';
      m.o.forEach((text, k) => {
        const b = el('button', 'opt', `(${'ABCD'[k]}) ${text}`); b.type = 'button';
        b.onclick = () => {
          const right = k === m.a; answers.set(i, { pick: k, right });
          [...opts.children].forEach((o, j) => { o.disabled = true; if (j === m.a) o.classList.add('ok'); });
          if (!right) b.classList.add('bad');
          fb.className = 'fb ' + (right ? 'ok' : 'bad');
          fb.append(`${right ? '✔ 答對了！' : '✘ 答錯了。'}答案：`, el('b', '', `(${'ABCD'[m.a]}) ${m.o[m.a]}`), el('br'), `解析：${m.e}`);
          update();
        };
        opts.append(b);
      });
      card.append(q, opts, fb); app.append(card);
    }
  }
  app.append(summary); update();
})();
