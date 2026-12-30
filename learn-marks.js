/* learn-marks.js — 單字學習頁共用：☆ 不熟 標記、只看不熟、下載不熟單字（DOCX 五欄表格）、滑鼠移過就唸。
   頁面先設 window.LEARN_MARKS={card,word,pos,zh,def,sentence,szh,at,host,hover:[[選擇器,按鈕選擇器],…]}，再載入本檔。 */
(() => {
  'use strict';
  const C = window.LEARN_MARKS; if (!C) return;
  const SRC = document.currentScript?.src || location.href, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const param = /[?&]((?:unit|sublist|topic)=\w+)/.exec(location.search)?.[1];
  const PAGE = location.pathname.replace(/^\/high-school-blank-translation-quiz\//, '') + (param ? '?' + param : '');
  const student = () => { try { return String(JSON.parse(localStorage.getItem('jenniferQuizStudentProfileV1') || '{}').studentName || '').trim(); } catch (_) { return ''; } };
  const KEY = () => 'learnMarksV1:' + student() + ':' + PAGE;
  let W = {}; const load = () => { try { W = JSON.parse(localStorage.getItem(KEY()) || '{}'); } catch (_) { W = {}; } }; load();
  const store = () => { try { localStorage.setItem(KEY(), JSON.stringify(W)); } catch (_) {} };
  const txt = (s, r) => { const e = s && $(s, r); if (!e) return ''; const c = e.cloneNode(true); $$('button,.lm-star', c).forEach(x => x.remove()); return c.textContent.replace(/[\s\u00a0]+/g, ' ').trim(); };
  const row = c => ({ w: txt(C.word, c), p: txt(C.pos, c), z: txt(C.zh, c), d: txt(C.def, c), s: txt(C.sentence, c), c: txt(C.szh, c) });
  const id = r => r.w + '|' + r.z;
  const st = document.createElement('style');
  st.textContent = `.lm-star,.lm-bar button{border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:9px;padding:5px 10px;font:700 14px/1.3 Arial,"Noto Sans TC","Microsoft JhengHei",sans-serif;cursor:pointer;white-space:nowrap;width:auto}
.lm-star.on,.lm-bar button.on{background:#fef3c7;border-color:#d97706;color:#92400e}.lm-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0;font:700 14px/1.4 Arial,"Noto Sans TC","Microsoft JhengHei",sans-serif}.lm-bar label{display:inline-flex;gap:5px;align-items:center;cursor:pointer}.lm-off{display:none!important}
.lm-near{border:1px solid #c4b5fd;background:#f5f3ff;border-radius:9px;padding:1px 7px;font-size:15px;line-height:1.5;cursor:pointer;vertical-align:middle;margin-left:5px;width:auto}
@media(hover:hover) and (pointer:fine){body.lm-hover [data-lmh]{cursor:pointer}body.lm-hover [data-lmh]:hover{background:#fef9c3;border-radius:6px}}`;
  document.head.append(st);

  const bar = document.createElement('div'); bar.className = 'lm-bar';
  const only = document.createElement('button'), dl = document.createElement('button'); only.type = dl.type = 'button';
  only.onclick = () => { only.classList.toggle('on'); draw(); }; dl.onclick = download; bar.append(only, dl);
  function draw() {
    const n = Object.keys(W).length;
    $$(C.card).forEach(c => {
      const k = id(row(c)), on = k in W; let b = $('.lm-star', c);
      if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'lm-star'; b.addEventListener('click', e => { e.stopPropagation(); const r = row(c), k = id(r); if (k in W) delete W[k]; else W[k] = r; store(); draw(); }); const at = $(C.at, c); C.after ? at.after(b) : at.append(b); }
      const t = on ? '★ 不熟' : '☆ 不熟'; if (b.textContent !== t) b.textContent = t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      c.classList.toggle('lm-off', only.classList.contains('on') && !on);
    });
    only.textContent = (only.classList.contains('on') ? '顯示全部單字' : '只看不熟的') + '（' + n + '）'; dl.textContent = '⬇ 下載不熟的單字（' + n + '）';
  }
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  async function download() {
    const list = Object.values(W); if (!list.length) return alert('還沒有標記單字。請按單字旁邊的「☆ 不熟」。');
    dl.disabled = true;
    try {
      if (!window.MistakeKit?.save) { delete window.MistakeKit; await script(new URL('mistake-kit.js?v=20261230-2', SRC).href); }
      const K = window.MistakeKit, d = new Date(), day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      const title = ($('h1')?.innerText || document.title).replace(/\s+/g, ' ').trim(), COL = [2300, 1100, 3300, 4400, 3600];
      const cell = (x, w, f) => '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (f ? '<w:shd w:val="clear" w:color="auto" w:fill="' + f + '"/>' : '') + '</w:tcPr>' + K.para(x, { after: 20 }) + '</w:tc>';
      const bd = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(b => '<w:' + b + ' w:val="single" w:sz="4" w:space="0" w:color="B7C4D4"/>').join('');
      const body = K.para(K.run(title + '｜不熟的單字', { bold: true, size: 30, color: '1F4E79' }), { after: 60 }) + K.para(K.run('學生：' + (student() || '__________') + '　　日期：' + day + '　　共 ' + list.length + ' 個', { color: '555555' }), { after: 200 })
        + '<w:tbl><w:tblPr><w:tblW w:w="14700" w:type="dxa"/><w:tblBorders>' + bd + '</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>' + COL.map(w => '<w:gridCol w:w="' + w + '"/>').join('') + '</w:tblGrid><w:tr><w:trPr><w:tblHeader/></w:trPr>' + ['單字', '詞性', '中文字意', '例句', '例句中文'].map((h, i) => cell(K.run(h, { bold: true, color: 'FFFFFF' }), COL[i], '1F4E79')).join('') + '</w:tr>'
        + list.map((r, i) => { const f = i % 2 ? 'EFF5FB' : ''; return '<w:tr><w:trPr><w:cantSplit/></w:trPr>' + cell(K.run(r.w, { bold: true, size: 24 }), COL[0], f) + cell(K.run(r.p), COL[1], f) + cell(K.run(r.z + (r.d ? '\n' + r.d : '')), COL[2], f) + cell(K.run(r.s, { size: 24 }), COL[3], f) + cell(K.run(r.c), COL[4], f) + '</w:tr>'; }).join('') + '</w:tbl>' + K.para('');
      K.save((title + '_不熟的單字_' + day).replace(/[\\/:*?"<>|]+/g, ' ') + '.docx', body, { landscape: true });
    } catch (e) { console.error(e); alert('DOCX 下載暫時無法使用，請稍後再試。'); } finally { dl.disabled = false; }
  }
  // 滑鼠移到單字或例句上就唸（按一下喇叭也可以）
  function hover() {
    if (!C.hover || !matchMedia('(any-hover:hover) and (any-pointer:fine)').matches) return;
    let on = true, timer = 0, last = null; try { on = localStorage.getItem('capHoverRead') !== '0'; } catch (_) {}
    const l = document.createElement('label'); l.innerHTML = '<input type="checkbox"> 🖱️ 滑鼠移過就唸（先在頁面點一下）'; const box = $('input', l); box.checked = on; bar.append(l);
    const sync = () => document.body.classList.toggle('lm-hover', box.checked); sync();
    box.onchange = () => { try { localStorage.setItem('capHoverRead', box.checked ? '1' : '0'); } catch (_) {} if (!box.checked) speechSynthesis.cancel(); sync(); };
    document.addEventListener('pointerover', e => { if (!box.checked || e.pointerType !== 'mouse') return; const el = e.target.closest?.('[data-lmh]'); if (!el || el === last) return; last = el; clearTimeout(timer); timer = setTimeout(() => { if (C.busy?.()) return; el.querySelector('.lm-near')?.click(); }, 250); });
    document.addEventListener('pointerout', e => { const el = e.target.closest?.('[data-lmh]'); if (el && !el.contains(e.relatedTarget)) { clearTimeout(timer); last = null; } });
  }
  function init() { const h = $(C.host); if (!h) return; h.before(bar); hover(); draw(); new MutationObserver(m => { if (m.some(x => [...x.addedNodes].some(n => n.nodeType === 1 && (n.matches(C.card) || n.querySelector?.(C.card))))) draw(); }).observe(h, { childList: true, subtree: true }); }
  document.addEventListener('quiz-profile-updated', () => { load(); draw(); });
  init();
})();
