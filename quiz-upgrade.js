/* quiz-upgrade.js — 全站測驗共用功能（由 reward-games.js 與 quiz-result-recorder.js 自動載入，也可直接用 <script> 載入）
   1. 選擇題：點選答案就立刻批改，不必再按「檢查答案」
   2. 記錄做過的題目（依學生姓名、存在這台裝置），下一回合先出沒做過的題目
   3. ☆ 不熟 標記，下載不熟的題目／本回合錯題（DOCX）
   4. 單句題：題目和選項盡量在同一個畫面
   測驗程式可配合：出題時設 window.QUID=題號；開始一回合時用 QuizUpgrade.fresh(題目陣列, 取題號函式, 題數) 取得沒做過的題目。
   頁面設 window.QUIZ_UPGRADE_OFF=true 可停用。 */
(() => {
  'use strict';
  if (window.QuizUpgrade || window.QUIZ_UPGRADE_OFF || /cap-words-|dashboard\.html/.test(location.pathname)) return;
  const SRC = document.currentScript?.src || document.querySelector('script[src*="quiz-upgrade.js"]')?.src || location.href;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)], $ = (s, r = document) => r.querySelector(s);
  const seen = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const text = e => String(e?.innerText || e?.textContent || '').replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n\s*/g, '\n').trim();
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return 't' + (h >>> 0).toString(36); };

  /* ---------- 紀錄：d = 做過的題目（1 第一次就答對、0 答錯），s = 不熟的題目內容 ---------- */
  const PARAM = /[?&]((?:unit|sublist|topic|part|ch|group|lesson|set|u)=[\w-]+)/.exec(location.search)?.[1];
  const PAGE = location.pathname.replace(/^\/high-school-blank-translation-quiz\//, '').replace(/^\//, '') + (PARAM ? '?' + PARAM : '');
  const student = () => { try { return String(JSON.parse(localStorage.getItem('jenniferQuizStudentProfileV1') || '{}').studentName || '').trim(); } catch (_) { return ''; } };
  const keyOf = n => 'quizUpgradeV1:' + n + ':' + PAGE;
  let who = student(), mem = null;
  const read = n => { if (mem) return mem; let v = {}; try { v = JSON.parse(localStorage.getItem(keyOf(n)) || '{}'); } catch (_) {} return { d: v.d || {}, s: v.s || {} }; };
  const save = p => { if (mem) return; try { localStorage.setItem(keyOf(who), JSON.stringify(p)); } catch (_) { mem = p; } };
  let P = read(who);
  const update = fn => { P = read(who); fn(P); save(P); };
  function sync() { // 學生輸入或更換姓名：還沒有姓名的紀錄帶過去
    const n = student(); if (n === who) return;
    const old = P, from = who; who = n; P = read(n);
    if (!from) { P = { d: { ...old.d, ...P.d }, s: { ...old.s, ...P.s } }; save(P); try { localStorage.removeItem(keyOf('')); } catch (_) {} }
  }
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const fits = (id, src) => src === 'all' || (src === 'new' ? !has(P.d, id) : src === 'wrong' ? P.d[id] === 0 : has(P.s, id));

  /* ---------- 沒做過的題目 ---------- */
  const MODE = 'quizUpgradeMode:' + PAGE;
  const mode = () => { try { return sessionStorage.getItem(MODE) || 'new'; } catch (_) { return 'new'; } };
  const setMode = m => { try { sessionStorage.setItem(MODE, m); } catch (_) {} };
  let pool = null; // 這一頁的全部題號（使用 fresh 的測驗）
  function fresh(items, key, n) {
    sync(); const ids = items.map((x, i) => String(key(x, i))); pool = [...new Set([...(pool || []), ...ids])];
    let out = items.filter((x, i) => fits(ids[i], mode()));
    if (!out.length) out = items.slice(); // 全部做過了，從頭再來
    return n ? out.slice(0, n) : out;
  }

  /* ---------- 目前這一題 ---------- */
  const QSEL = '#question,#question-text,#passageText,#stem,#sentence,#prompt,#qText,#questionText,#qtext,#enText,#q,.question,.prompt,.stem,.q-text,.sentence';
  const FALL = '#zh,#word,#verbTag,#boxes,#meaning,#definition,#def,#collos,#qline,#aline,#sent,#example,#translation';
  const OSEL = '.option,.option-btn,.opt,.choice,.choice-btn,.option-item,.opt-btn';
  const ROOTS = '#quiz,#quizScreen,#quizCard,#quiz-screen,#play,#quizArea,#quizSection,#quizShell,#quiz-container,.quiz-card';
  const FB = '#feedback,.feedback,[id$=Feedback],#explanation-area,#feedbackBox,#fb,#fbox';
  const GOOD = /(^|[\s_-])(ok|good|correct|right|success)($|[\s_-])|(^|\s)bg-green-\d/i, BAD = /(^|[\s_-])(bad|wrong|incorrect|error)($|[\s_-])|(^|\s)bg-red-\d/i;
  const cls = e => typeof e.className === 'string' ? e.className : '';
  const LETTER = /^\s*[(（]?([A-H])[)）.．、:]?\s*\n?\s*(?=\S)/;
  let cur = null, root = null, bar = null; const round = new Map();
  function locate() {
    const cards = $$(ROOTS).filter(seen);
    for (const r of cards.length ? cards : $$('main .card,main section,#app,#root').filter(seen)) {
      const q = $$(QSEL, r).filter(e => seen(e) && !e.closest(OSEL + ',#result,#list,.qu-bar')).find(e => text(e)) || $$(FALL, r).find(e => seen(e) && text(e));
      if (!q) continue;
      const o = $$(OSEL, r).filter(e => seen(e) && !e.contains(q)), radios = $$('input[type=radio]', r).filter(e => seen(e.closest('label') || e));
      const typed = $$('input:not([type]),input[type=text],textarea', r).filter(seen);
      if (!o.length && !radios.length && !typed.length && !(cards.length && $('#next,#nextBtn,#know', r))) continue;
      return { r, q, o, radios, typed };
    }
    return null;
  }
  const optText = e => text(e.matches('input') ? e.closest('label') || e.parentElement : e).replace(LETTER, '').trim();
  function many(v) { // 整張試卷／一頁多題：不當成「一次一題」處理
    return $$('.question,.q,.quiz-item,.question-card', v.r).filter(e => seen(e) && $('input,button', e) && !e.contains(v.q)).length > 1 || new Set(v.radios.map(x => x.name)).size > 6;
  }
  function look() {
    if (listMode()) return;
    const v = locate();
    if (!v || many(v)) { if (root) leave(); return; }
    if (root !== v.r) { if (root) leave(); root = v.r; root.classList.add('qu-root'); }
    const meta = $$('#meta,#progressLabel,#qNumber,#progressText,#counter', root).filter(seen).map(text).join('|');
    const uid = window.QUID === undefined ? null : String(window.QUID), multi = new Set(v.radios.map(x => x.name)).size > 1;
    const parts = v.q.matches(QSEL) ? [v.q] : $$(FALL, root).filter(e => seen(e)); if (multi) { const box = $('#answerArea', root); if (box && seen(box) && !parts.some(e => e.contains(box))) parts.push(box); }
    const body = parts.map(text).filter(Boolean).join('\n');
    const sig = uid !== null ? uid + '|' + meta : meta ? meta : body;
    const isNew = !cur || cur.sig !== sig || (uid === null && !meta && cur.q !== body);
    if (isNew) {
      const opts = multi ? [] : v.o.length ? v.o.map(optText) : v.radios.map(optText);
      cur = { sig, id: uid !== null ? uid : hash(body + '|' + opts.slice().sort().join('|')), q: body, opts, first: null, tried: [], note: '' };
      const sub = !v.q.matches(QSEL) ? '' : $$('#zh,#zhHint,#zhText,#chinese-hint', root).filter(seen).map(text).join('\n'); if (sub) cur.q = sub + '\n' + cur.q;
    }
    judge(v); hideCheck(v); toolbar(v);
    if (isNew) fit(v);
  }
  function judge(v) {
    const f = $$(FB + ',#explain,#explanation,#reference,#completed', root).filter(e => seen(e) && text(e));
    const marked = v.o.concat(v.radios.map(x => x.closest('label')).filter(Boolean), v.typed);
    const bad = f.some(e => BAD.test(cls(e))) || marked.some(e => BAD.test(cls(e))), good = f.some(e => GOOD.test(cls(e))) || marked.some(e => GOOD.test(cls(e)));
    if (!bad && !good) return;
    if (cur.first === null) {
      cur.first = bad ? 0 : 1; sync();
      update(p => { p.d[cur.id] = cur.first; });
      if (!cur.first) round.set(cur.id, cur);
    }
    const pick = cur.last; if (bad && pick && !cur.tried.includes(pick)) cur.tried.push(pick);
    const note = [...new Set(f.filter(e => !f.some(x => x !== e && x.contains(e))).map(text))].join('\n'); if (note) cur.note = note.slice(0, 1500);
    const right = marked.find(e => GOOD.test(cls(e)) && !BAD.test(cls(e)) && !e.matches('input')); if (right) cur.ans = optText(right);
    if (good && !bad && !cur.ans && cur.opts.length && pick) cur.ans = pick;
    if (has(P.s, cur.id) && P.s[cur.id].n !== shot(cur).n) update(p => { p.s[cur.id] = shot(cur); });
  }
  const shot = c => ({ q: c.q.slice(0, 4000), o: c.opts.slice(0, 26), a: c.ans || '', n: c.ans ? c.note.replace(/^[❌✅✘✔💡][^\n]*\n?/, '').replace(/^解析：\s*(?=【)/, '') : c.note });

  /* ---------- 選了就批改 ---------- */
  const isCheck = b => /^[\s✓✔✅☑]*(檢查|確認答案|確定答案|送出答案|批改|對答案|check|submit answer)/i.test(text(b) || b.textContent) && !/全部|交卷|整份|all|再/i.test(text(b) || b.textContent);
  const checkBtn = r => $$('button', r).find(b => (seen(b) || b.classList.contains('qu-hide')) && isCheck(b) && !b.classList.contains('hidden') && !b.disabled);
  function hideCheck(v) {
    $$('.qu-hide', root).forEach(b => b.classList.remove('qu-hide'));
    const b = checkBtn(root); if (b && v.radios.length && !v.typed.length && !$$('select', root).filter(seen).length) b.classList.add('qu-hide');
  }
  let arrow = false;
  const ready = r => { const rs = $$('input[type=radio]', r).filter(x => seen(x.closest('label') || x) && !x.disabled), names = [...new Set(rs.map(x => x.name))]; return names.length > 0 && names.length <= 6 && names.every(n => rs.some(x => x.name === n && x.checked)) && !$$('input:not([type]),input[type=text],textarea,select', r).some(x => seen(x) && !x.disabled && !String(x.value).trim()); };
  const submit = () => { if (!root || !ready(root)) return; const b = checkBtn(root); if (b) b.click(); };
  document.addEventListener('pointerdown', () => { arrow = false; }, true);
  document.addEventListener('keydown', e => {
    if (/^Arrow/.test(e.key)) { arrow = true; return; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('input[type=radio]') && e.target.checked && root?.contains(e.target) && arrow) { e.preventDefault(); arrow = false; submit(); }
    else arrow = false;
  }, true);
  document.addEventListener('change', e => { if (!e.target.matches?.('input[type=radio]') || !root?.contains(e.target)) return; if (cur) cur.last = optText(e.target); if (!arrow) setTimeout(submit, 0); });
  document.addEventListener('click', e => { // 自評頁：熟悉／待加強
    const k = e.target.closest?.('#know,#weak'); if (k && cur && !k.disabled && root?.contains(k)) { sync(); const ok = k.id === 'know'; if (cur.first === null) { cur.first = ok ? 1 : 0; update(p => { p.d[cur.id] = cur.first; }); if (!ok) round.set(cur.id, cur); } if (!ok) update(p => { p.s[cur.id] = shot(cur); }); }
    const o = e.target.closest?.(OSEL); if (o && cur && root?.contains(o)) cur.last = optText(o); }, true);

  /* ---------- 工具列 ---------- */
  const css = document.createElement('style');
  css.textContent = `.qu-hide{display:none!important}.qu-bar{display:flex!important;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0;font:700 14px/1.3 Arial,"Noto Sans TC","Microsoft JhengHei",sans-serif}
.qu-bar button,.qu-bar select,.qu-src button{width:auto;margin:0;border:1px solid #b7c4d4;background:#fff;color:#1e293b;border-radius:9px;padding:6px 10px;font:inherit;min-height:34px;cursor:pointer;box-shadow:none}
.qu-bar button.on{background:#fef3c7;border-color:#d97706;color:#92400e}.qu-bar .qu-n{color:#64748b}
.qu-src{border:2px solid #cbd5e1;border-radius:12px;padding:10px 12px;margin:10px 0;background:#f8fafc;font:700 15px/1.6 Arial,"Noto Sans TC","Microsoft JhengHei",sans-serif;color:#1e293b}.qu-src label{display:inline-flex;gap:5px;align-items:center;margin:2px 14px 2px 0;cursor:pointer}.qu-src .qu-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}
.qu-tag{font-size:13px;margin-left:6px;color:#64748b}
.qu-fit{padding:10px 14px!important;margin-top:0!important}.qu-fit .options,.qu-fit .options-grid{gap:7px!important;margin:8px 0!important}.qu-fit .question,.qu-fit #question,.qu-fit .prompt{margin:6px 0!important;padding:10px 12px!important}.qu-fit .option,.qu-fit .option-btn{padding-top:9px!important;padding-bottom:9px!important;margin-top:0!important;margin-bottom:0!important}.qu-fit .actions{margin:8px 0!important}.qu-fit img{max-height:38vh;width:auto;max-width:100%}`;
  (document.head || document.documentElement).append(css);
  const btn = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); fn(b); }); return b; };
  function toolbar(v) {
    if (!bar) {
      bar = document.createElement('div'); bar.className = 'qu-bar';
      bar.star = btn('☆ 不熟', () => { if (!cur) return; update(p => { if (has(p.s, cur.id)) delete p.s[cur.id]; else p.s[cur.id] = shot(cur); }); paint(); });
      bar.say = btn('🔊 題目', () => speak(cur.q)); bar.say.title = '唸題目';
      bar.miss = btn('', b => docx(b, '本回合錯題', [...round.values()].map(c => ({ ...shot(c), t: c.tried }))));
      bar.weak = btn('', b => docx(b, '不熟的題目', Object.values(P.s)));
      bar.src = document.createElement('select'); bar.src.setAttribute('aria-label', '下一回合出題範圍');
      bar.src.onchange = () => { const m = bar.src.value; if (m === 'clear') { if (confirm('要清除這一頁「做過的題目」紀錄嗎？不熟標記會保留。')) { update(p => { p.d = {}; }); setMode('new'); location.reload(); } else paint(); return; }
        if (round.size && !confirm('換出題範圍會重新開始這一回合。本回合錯題若需要，請先下載。確定要換嗎？')) { paint(); return; } setMode(m); location.reload(); };
      bar.append(bar.say, bar.star, bar.miss, bar.weak, bar.src);
    }
    if (bar.parentNode !== v.q.parentNode || bar.nextElementSibling !== v.q) {
      const inline = /flex|grid/.test(getComputedStyle(v.q.parentElement).display) && getComputedStyle(v.q.parentElement).flexDirection !== 'column';
      if (inline) { if (bar.nextElementSibling !== v.q.parentElement) v.q.parentElement.before(bar); } else v.q.before(bar);
    }
    paint();
  }
  const set = (e, k, v) => { if (e[k] !== v) e[k] = v; };
  function paint() {
    if (!bar || !cur) return; const on = has(P.s, cur.id), ns = Object.keys(P.s).length;
    set(bar.star, 'textContent', on ? '★ 不熟' : '☆ 不熟'); if (bar.star.classList.contains('on') !== on) bar.star.classList.toggle('on', on);
    set(bar.say, 'hidden', !/[a-z]{2,}.*[a-z]{2,}/i.test(cur.q) || !('speechSynthesis' in window)); bar.say.style.display = bar.say.hidden ? 'none' : '';
    set(bar.miss, 'textContent', '⬇ 本回合錯題 ' + round.size); bar.miss.style.display = round.size ? '' : 'none';
    set(bar.weak, 'textContent', '⬇ 不熟 ' + ns); bar.weak.style.display = ns ? '' : 'none';
    bar.src.style.display = pool ? '' : 'none';
    if (pool) { const n = m => pool.filter(id => fits(id, m)).length, key = JSON.stringify([mode(), n('new'), n('wrong'), n('star')]);
      if (bar.src.dataset.k !== key) { bar.src.dataset.k = key; bar.src.innerHTML = [['new', '出題：沒做過的'], ['wrong', '出題：答錯過的'], ['star', '出題：不熟的'], ['all', '出題：全部']].map(([m, t]) => `<option value="${m}"${m !== 'all' && m !== 'new' && !n(m) ? ' disabled' : ''}>${t} ${n(m)}</option>`).join('') + '<option value="clear">清除做題紀錄…</option>'; }
      bar.src.value = mode(); }
  }
  function speak(t) { const u = new SpeechSynthesisUtterance(t.replace(/[\u3400-\u9fff（）【】「」，。？！：；、]+/g, ' ').replace(/_{2,}/g, ' , ').replace(/\s+/g, ' ')); u.lang = 'en-US'; u.rate = .88; u.voice = speechSynthesis.getVoices().find(v => /^en[-_]US/i.test(v.lang)) || null; speechSynthesis.cancel(); speechSynthesis.speak(u); }
  function leave() { // 離開作答畫面：把下載按鈕留在結果頁
    root.classList.remove('qu-root', 'qu-fit'); root.style.zoom = ''; root.style.minHeight = ''; root = null; cur = null; bar?.remove();
    const res = $$('#result,#results,#resultScreen,#endScreen,.end-screen').find(seen); if (!res) return;
    $('.qu-end', res)?.remove(); const ns = Object.keys(P.s).length; if (!ns && !round.size) return;
    const box = document.createElement('div'); box.className = 'qu-bar qu-end';
    if (round.size) box.append(btn('⬇ 下載本回合錯題 ' + round.size + ' 題', b => docx(b, '本回合錯題', [...round.values()].map(c => ({ ...shot(c), t: c.tried })))));
    if (ns) box.append(btn('⬇ 下載不熟的題目 ' + ns + ' 題', b => docx(b, '不熟的題目', Object.values(P.s))));
    res.append(box);
  }

  /* ---------- 一頁列出全部題目的頁面（每題一張卡片，選了就批改） ---------- */
  let rows = null, lbar = null, lsrc = 'new';
  function listMode() {
    if (rows) { rows.forEach(grade); return true; }
    const cards = $$('#app .card').filter(c => $('.q', c) && $('.opts .opt', c)); if (cards.length < 4) return false;
    sync();
    rows = cards.map(c => {
      const q = $('.q', c), t = q.cloneNode(true); $$('.num', t).forEach(x => x.remove()); const body = String(t.textContent).replace(/\s+/g, ' ').trim(), opts = $$('.opts .opt', c).map(optText);
      const r = { c, id: hash(body + '|' + opts.slice().sort().join('|')), q: body, opts, first: null, tried: [], note: '', ans: '' };
      $$('.opts .opt', c).forEach(o => o.addEventListener('click', () => { if (r.first === null) r.last = optText(o); }, true));
      r.star = btn('☆ 不熟', () => { update(p => { if (has(p.s, r.id)) delete p.s[r.id]; else p.s[r.id] = shot(r); }); listPaint(); });
      const w = document.createElement('div'); w.className = 'qu-bar'; w.append(r.star); if ('speechSynthesis' in window) w.prepend(btn('🔊 題目', () => speak(r.q))); q.after(w); return r;
    });
    pool = rows.map(r => r.id); lbar = document.createElement('div'); lbar.className = 'qu-src'; cards[0].before(lbar);
    lsrc = $('#app .passage,#app .reading') || !rows.some(r => fits(r.id, 'new')) ? 'all' : 'new'; show(); return true;
  }
  const show = () => { rows.forEach(r => { r.c.style.display = fits(r.id, lsrc) ? '' : 'none'; }); listPaint(); };
  function grade(r) {
    if (r.first !== null) return; const os = $$('.opts .opt', r.c), bad = os.some(o => BAD.test(cls(o))), good = os.find(o => GOOD.test(cls(o)));
    if (!bad && !good) return;
    r.first = bad ? 0 : 1; if (good) r.ans = optText(good); if (bad) { r.tried = [r.last || optText(os.find(o => BAD.test(cls(o))))]; round.set(r.id, r); }
    r.note = $$('.exp,.explain,.explanation,.fb,.feedback', r.c).filter(seen).map(text).join('\n').slice(0, 1500);
    update(p => { p.d[r.id] = r.first; if (has(p.s, r.id)) p.s[r.id] = shot(r); }); listPaint();
  }
  function listPaint() {
    rows.forEach(r => { const on = has(P.s, r.id); set(r.star, 'textContent', on ? '★ 不熟' : '☆ 不熟'); r.star.classList.toggle('on', on); });
    const n = m => rows.filter(r => fits(r.id, m)).length, ns = Object.keys(P.s).length;
    lbar.innerHTML = '<div>顯示題目 ' + [['new', '沒做過的'], ['wrong', '答錯過的'], ['star', '不熟的'], ['all', '全部']].map(([m, t]) => `<label><input type="radio" name="quList" value="${m}"${m === lsrc ? ' checked' : ''}>${t} ${n(m)} 題</label>`).join('') + '</div>';
    $$('input', lbar).forEach(i => { i.onchange = () => { lsrc = i.value; show(); }; });
    const row = document.createElement('div'); row.className = 'qu-row';
    if (round.size) row.append(btn('⬇ 本回合錯題 ' + round.size, b => docx(b, '本回合錯題', [...round.values()].map(c => ({ ...shot(c), t: c.tried })))));
    if (ns) row.append(btn('⬇ 不熟 ' + ns, b => docx(b, '不熟的題目', Object.values(P.s))));
    if (Object.keys(P.d).length) row.append(btn('清除做題紀錄', () => { if (confirm('要清除這一頁「做過的題目」紀錄嗎？不熟標記會保留。')) { update(p => { p.d = {}; }); location.reload(); } }));
    if (row.children.length) lbar.append(row);
  }

  /* ---------- DOCX：題目在前，答案與解析在後 ---------- */
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  async function docx(b, kind, list) {
    if (!list.length) return alert('目前沒有題目可以下載。'); const label = b.textContent; b.disabled = true;
    try {
      if (!window.MistakeKit?.save) { delete window.MistakeKit; await script(new URL('mistake-kit.js?v=20261230-2', SRC).href); }
      const K = window.MistakeKit, d = new Date(), day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      const title = (text($('h1')) || document.title).replace(/\s+/g, ' '), L = i => String.fromCharCode(65 + i);
      let x = K.para(K.run(title + '｜' + kind, { bold: true, size: 30, color: '1F4E79' }), { after: 60 }) + K.para(K.run('學生：' + (who || '__________') + '　　日期：' + day + '　　共 ' + list.length + ' 題', { color: '555555' }), { after: 200 });
      list.forEach((q, i) => { x += K.para(K.run((i + 1) + '. ', { bold: true, size: 24 }) + K.run(q.q, { size: 24 }), { after: 40, keep: q.o.length > 0 });
        q.o.forEach((o, k) => { x += K.para(K.run('(' + L(k) + ') ' + o, { size: 24 }), { indent: 360, after: k === q.o.length - 1 ? 160 : 10, keep: k < q.o.length - 1 }); }); if (!q.o.length) x += K.para(K.run('作答：________________________________', { color: '888888' }), { after: 160 }); });
      x += '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' + K.para(K.run('答案與解析', { bold: true, size: 28, color: '1F4E79' }), { after: 120 });
      list.forEach((q, i) => { const k = q.o.indexOf(q.a); x += K.para(K.run((i + 1) + '. ' + (q.a ? (k >= 0 ? '(' + L(k) + ') ' : '') + q.a : ''), { bold: true }) + (q.t?.length ? K.run('　你的答案：' + q.t.join('；'), { color: 'C00000' }) : ''), { after: 10, keep: !!q.n }) + K.para(K.run(q.n || (q.a ? '' : '（標記時還沒作答，沒有答案紀錄。）')), { indent: 360, after: 120 }); });
      K.save((title + '_' + kind + '_' + day).replace(/[\\/:*?"<>|]+/g, ' ') + '.docx', x);
    } catch (e) { console.error(e); alert('DOCX 下載暫時無法使用，請稍後再試。'); } finally { b.disabled = false; b.textContent = label; }
  }

  /* ---------- 單句題放進一個畫面 ---------- */
  function fit(v) {
    root.style.zoom = ''; root.style.minHeight = ''; root.classList.remove('qu-fit');
    const long = cur.q.length > 420 || new Set(v.radios.map(x => x.name)).size > 4 || $('iframe,video,[draggable=true]', root);
    if (long || !(v.o.length || v.radios.length)) return;
    const r = root, last = () => Math.max(...v.o.concat(v.radios.map(x => x.closest('label') || x)).concat($$('button', r).filter(b => seen(b) && isCheck(b))).map(e => e.getBoundingClientRect().bottom));
    const top = () => $$('header,.site-header,nav').filter(e => seen(e) && /sticky|fixed/.test(getComputedStyle(e).position)).reduce((h, e) => Math.max(h, e.offsetHeight), 0);
    r.classList.add('qu-fit'); const H = innerHeight - top() - 8; let z = 1;
    while (last() - r.getBoundingClientRect().top > H && z > .7) { z = +(z - .05).toFixed(2); r.style.zoom = z; }
    r.style.minHeight = Math.floor(H / z) + 'px';
    const go = () => { if (root === r) window.scrollTo({ top: Math.max(0, r.getBoundingClientRect().top + scrollY - top() - 4), behavior: 'instant' }); }; go(); setTimeout(go, 60);
  }

  document.addEventListener('load', e => { if (e.target.tagName === 'IMG' && root?.contains(e.target) && cur && cur.first === null) { const v = locate(); if (v) fit(v); } }, true);

  /* ---------- 有題目清單（勾選題目）的頁面 ---------- */
  const PICK = '.pickbox,.qpick,#list input[type=checkbox]';
  function picker() {
    const first = $(PICK), box = first?.closest('#select,section,.card'); if (!box || $('.qu-src') || $$(PICK).length < 4) return;
    const boxes = () => $$(PICK), list = $('#list') || first.parentElement.parentElement;
    const el = document.createElement('div'); el.className = 'qu-src';
    let src = 'new'; const n = m => boxes().filter(b => fits(b.value, m)).length;
    const told = () => boxes()[0]?.dispatchEvent(new Event('change', { bubbles: true }));
    const draw = () => {
      el.innerHTML = '<div>出題範圍 ' + [['new', '沒做過的'], ['wrong', '答錯過的'], ['star', '不熟的'], ['all', '全部']].map(([m, t]) => `<label><input type="radio" name="quSrc" value="${m}"${m === src ? ' checked' : ''}${n(m) ? '' : ' disabled'}>${t} ${n(m)} 題</label>`).join('') + '</div>';
      const row = document.createElement('div'); row.className = 'qu-row', row.hidden = false;
      const ns = Object.keys(P.s).length; if (ns) row.append(btn('⬇ 下載不熟的題目 ' + ns + ' 題', b => docx(b, '不熟的題目', Object.values(P.s))));
      if (Object.keys(P.d).length) row.append(btn('清除做題紀錄', () => { if (confirm('要清除這一頁「做過的題目」紀錄嗎？不熟標記會保留。')) { update(p => { p.d = {}; }); start(); } }));
      if (row.children.length) el.append(row);
      boxes().forEach(b => { const l = b.closest('label') || b.parentElement; let t = $('.qu-tag', l); const s = (has(P.d, b.value) ? (P.d[b.value] ? '✓ 做過' : '✗ 答錯過') : '') + (has(P.s, b.value) ? ' ★' : ''); if (!t && s) { t = document.createElement('span'); t.className = 'qu-tag'; l.append(t); } if (t) t.textContent = s; });
    };
    const only = () => { boxes().forEach(b => { b.checked = b.checked && fits(b.value, src); }); told(); };
    const all = () => { const tab = $('.sec-tab.active')?.dataset.only; boxes().forEach(b => { b.checked = (!tab || b.dataset.sec === tab) && fits(b.value, src); }); told(); };
    function start() { sync(); src = n('new') ? 'new' : 'all'; draw(); all(); }
    el.addEventListener('change', e => { e.stopPropagation(); if (e.target.name === 'quSrc') { src = e.target.value; all(); } });
    box.addEventListener('click', e => { const t = e.target.closest('button'); if (!t || el.contains(t)) return;
      if (t.id === 'random' || /隨機\s*\d+/.test(t.textContent)) { const k = +(/\d+/.exec(t.textContent)?.[0] || 20), tab = $('.sec-tab.active')?.dataset.only, c = boxes().filter(b => (!tab || b.dataset.sec === tab) && fits(b.value, src)); for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } const s = new Set(c.slice(0, k)); boxes().forEach(b => { b.checked = s.has(b); }); told(); }
      else if (t.id === 'all' || t.matches('.sec-tab')) only(); });
    list.before(el); start();
    document.addEventListener('quiz-profile-updated', () => { sync(); start(); });
    let was = true; new MutationObserver(() => { const now = seen(box); if (now && !was) start(); was = now; }).observe(box, { attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
  }

  // 沒有題號的題目：用內容當編號
  const key = x => { if (x && x.id !== undefined && x.group === undefined) return String(x.id); const { opts, tries, done, no, ...r } = x || {}; return hash(JSON.stringify(r)); };
  window.QuizUpgrade = { fresh, key, record: () => P, look };
  /* ---------- 啟動 ---------- */
  function boot() {
    picker(); let queued = false;
    const later = () => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; try { look(); if (!$('.qu-src')) picker(); } catch (e) { console.error('quiz-upgrade', e); } ob.takeRecords(); }); };
    const ob = new MutationObserver(later); ob.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'disabled'] });
    document.addEventListener('quiz-profile-updated', () => { sync(); paint(); }); later();
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', boot) : boot();
})();
