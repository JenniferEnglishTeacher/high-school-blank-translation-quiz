/* typing-trainer.js — retype a model text (email / essay / story) letter by letter; finishing it unlocks a 1-minute reward game.
   API: TypingTrainer.open(text, { title }) — opens a full-screen overlay.
   Reward: calls window.RewardGames.reward() (loads /high-school-blank-translation-quiz/reward-games.js if needed). */
(() => {
  'use strict';
  if (window.TypingTrainer) return;
  const RG_SRC = '/high-school-blank-translation-quiz/reward-games.js?v=20261129-1';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('typingTrainer:' + k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem('typingTrainer:' + k, JSON.stringify(v)); } catch (_) { } },
  };
  const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };

  // ---------- text cleaning: keep only keys a student can type ----------
  function prepare(raw) {
    let t = String(raw || '').replace(/\r/g, '')
      .replace(/[‘’‚′]/g, "'").replace(/[“”„″]/g, '"').replace(/[–—−]/g, '-').replace(/…/g, '...').replace(/ /g, ' ')
      .replace(/[　-〿㐀-鿿＀-￯]+/g, ' ')            // Chinese + full-width
      .replace(/[^\x20-\x7e\n]/g, '');                                        // other non-typeable
    t = t.replace(/\(\s*\)/g, ' ').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{2,}/g, '\n').trim();
    const paras = t.split('\n').map(x => x.trim()).filter(x => /[A-Za-z]/.test(x));
    const text = paras.join(' '); const breaks = new Set(); let pos = 0;
    paras.forEach((p, i) => { pos += p.length; if (i < paras.length - 1) breaks.add(pos); pos += 1; });
    return { text, breaks };
  }

  // ---------- keyboard guide ----------
  const ROWS = [['`1234567890-=', '~!@#$%^&*()_+'], ['qwertyuiop[]\\', 'QWERTYUIOP{}|'], ["asdfghjkl;'", 'ASDFGHJKL:"'], ['zxcvbnm,./', 'ZXCVBNM<>?']];
  const FING = [[0, 0, 1, 2, 3, 3, 4, 4, 5, 6, 7, 7, 7], [0, 1, 2, 3, 3, 4, 4, 5, 6, 7, 7, 7, 7], [0, 1, 2, 3, 3, 4, 4, 5, 6, 7, 7], [0, 1, 2, 3, 3, 4, 4, 5, 6, 7]];
  const FNAME = ['左手小指', '左手無名指', '左手中指', '左手食指', '右手食指', '右手中指', '右手無名指', '右手小指'];
  const FCOL = ['#fca5a5', '#fdba74', '#fde047', '#86efac', '#86efac', '#fde047', '#fdba74', '#fca5a5'];
  function keyInfo(ch) {
    if (ch === ' ') return { id: 'space', finger: '大拇指', shift: false };
    for (let r = 0; r < ROWS.length; r++) for (let s = 0; s < 2; s++) {
      const c = ROWS[r][s].indexOf(ch);
      if (c >= 0) { const f = FING[r][c]; return { id: `k${r}-${c}`, finger: FNAME[f], shift: s === 1, side: f < 4 ? 'L' : 'R' }; }
    }
    return null;
  }

  const css = `
#tt-ov{position:fixed;inset:0;z-index:2147482000;background:rgba(15,23,42,.78);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:16px;font-family:"Nunito","Noto Sans TC","Microsoft JhengHei",Arial,sans-serif;color:#0f172a}
#tt-box{background:#fff;border-radius:18px;max-width:1000px;width:100%;padding:16px 18px;box-shadow:0 20px 50px #0007}
#tt-box h2{margin:0 0 4px;font-size:22px;color:#1e3a8a}#tt-box .tt-sub{color:#64748b;font-size:14px;margin:0 0 8px}
.tt-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between}
.tt-stats{display:flex;gap:8px;flex-wrap:wrap}.tt-stat{background:#f1f5f9;border-radius:10px;padding:5px 11px;font-weight:800;font-size:14px}.tt-stat b{color:#1e3a8a;font-size:18px}
.tt-bar{height:8px;background:#e2e8f0;border-radius:99px;overflow:hidden;margin:8px 0}.tt-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#22c55e,#16a34a);transition:width .15s}
.tt-text{font:500 21px/1.75 "Courier New",Consolas,monospace;background:#f8fafc;border:2px solid #d7e0eb;border-radius:14px;padding:14px 16px;max-height:44vh;overflow:auto;cursor:text;white-space:pre-wrap;word-break:break-word}
.tt-text span.ok{color:#15803d}.tt-text span.todo{color:#64748b}.tt-text span.cur{background:#fde047;color:#0f172a;border-bottom:3px solid #1e3a8a;border-radius:3px}.tt-text span.bad{background:#fecaca;color:#b91c1c}
.tt-text.shake{animation:ttshake .22s}@keyframes ttshake{0%,100%{transform:none}25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.tt-tip{font-weight:800;color:#9a3412;min-height:1.5em;margin:6px 0}
.tt-in{position:absolute;opacity:0;width:1px;height:1px;left:-9999px}
.tt-btn{border:0;border-radius:10px;padding:8px 14px;font:800 14px inherit;cursor:pointer;background:#e2e8f0;color:#0f172a}.tt-btn.go{background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;font-size:18px;padding:12px 20px}
.tt-kb{user-select:none;margin-top:8px;overflow-x:auto}.tt-kr{display:flex;gap:4px;margin:4px 0}.tt-k{flex:0 0 auto;min-width:36px;height:36px;border-radius:7px;border:1px solid #cbd5e1;display:flex;align-items:center;justify-content:center;font:700 13px Arial,sans-serif;opacity:.75}
.tt-k.on{outline:4px solid #1e3a8a;opacity:1;transform:translateY(-2px)}.tt-k.home{text-decoration:underline}
.tt-done{text-align:center;padding:8px}.tt-stars{font-size:38px;letter-spacing:6px}
@media(max-width:700px){.tt-text{font-size:17px}.tt-k{min-width:22px;height:30px;font-size:10px}}`;

  let ov = null;
  function close() { if (ov) { ov.remove(); ov = null; document.removeEventListener('keydown', escKey, true); } }
  function escKey(e) { if (e.key === 'Escape' && ov) { e.preventDefault(); if (confirm('確定要離開打字練習嗎？')) close(); } }

  function loadRG(cb) {
    if (window.RewardGames) return cb();
    const s = document.createElement('script'); s.src = RG_SRC; s.onload = () => cb(); s.onerror = () => alert('小遊戲載入失敗，請檢查網路。');
    document.head.appendChild(s);
  }

  function open(raw, opt = {}) {
    const { text, breaks } = prepare(raw);
    if (!text) { alert('找不到可以打字的範文。'); return; }
    if (!document.getElementById('tt-css')) { const st = document.createElement('style'); st.id = 'tt-css'; st.textContent = css; document.head.appendChild(st); }
    close();
    const key = hash(text), best = store.get('best-' + key, null);
    let kbOn = store.get('kb', true);
    ov = document.createElement('div'); ov.id = 'tt-ov';
    ov.innerHTML = `<div id="tt-box" role="dialog" aria-modal="true" aria-label="打字練習">
      <div class="tt-row"><div><h2>⌨️ 打字練習 ${esc(opt.title || '')}</h2><p class="tt-sub">把整篇範文正確打完，就能玩 1 分鐘小遊戲 🎮　大小寫和標點都要打對；換段落按空白鍵或 Enter。</p></div>
        <div><button type="button" class="tt-btn" id="tt-kbt"></button> <button type="button" class="tt-btn" id="tt-x">✕ 離開</button></div></div>
      <div class="tt-stats"><span class="tt-stat">⏱ <b id="tt-time">0</b> 秒</span><span class="tt-stat">⚡ <b id="tt-wpm">0</b> 字/分</span><span class="tt-stat">✘ 打錯 <b id="tt-err">0</b></span><span class="tt-stat">📄 <b id="tt-pct">0</b>%</span><span class="tt-stat">🏁 最快 <b>${best ? Math.round(best.sec) + ' 秒' : '—'}</b></span></div>
      <div class="tt-bar"><i id="tt-bar"></i></div>
      <div class="tt-text" id="tt-text"></div>
      <div class="tt-tip" id="tt-tip">點一下上面的文字，開始打字！</div>
      <input class="tt-in" id="tt-in" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="typing box">
      <div class="tt-kb" id="tt-kb"></div></div>`;
    document.body.appendChild(ov);
    document.addEventListener('keydown', escKey, true);
    const $ = s => ov.querySelector(s);
    // render all chars once
    const box = $('#tt-text'); const frag = document.createDocumentFragment(); const spans = [];
    for (let i = 0; i < text.length; i++) {
      const sp = document.createElement('span'); sp.className = 'todo'; sp.textContent = text[i]; frag.appendChild(sp); spans.push(sp);
      if (breaks.has(i)) frag.appendChild(document.createTextNode('\n'));
    }
    box.appendChild(frag);
    // keyboard
    $('#tt-kb').innerHTML = ROWS.map((r, ri) => `<div class="tt-kr" style="padding-left:${[0, 18, 28, 46][ri]}px">${ri === 3 ? '<div class="tt-k" data-k="shiftL" style="min-width:60px;background:#fca5a5">Shift</div>' : ''}${[...r[0]].map((c, ci) => `<div class="tt-k${'fj'.includes(c) ? ' home' : ''}" data-k="k${ri}-${ci}" style="background:${FCOL[FING[ri][ci]]}">${esc(c.toUpperCase())}</div>`).join('')}${ri === 3 ? '<div class="tt-k" data-k="shiftR" style="min-width:60px;background:#fca5a5">Shift</div>' : ''}</div>`).join('') +
      `<div class="tt-kr" style="justify-content:center"><div class="tt-k" data-k="space" style="min-width:260px;background:#c4b5fd">space</div></div>`;
    const drawKbBtn = () => { $('#tt-kb').hidden = !kbOn; $('#tt-kbt').textContent = kbOn ? '隱藏鍵盤提示' : '顯示鍵盤提示'; };
    drawKbBtn();
    $('#tt-kbt').onclick = () => { kbOn = !kbOn; store.set('kb', kbOn); drawKbBtn(); focus(); };
    $('#tt-x').onclick = () => { if (pos === 0 || pos >= text.length || confirm('確定要離開打字練習嗎？')) close(); };

    let pos = 0, errs = 0, t0 = 0, tick = 0, badAt = -1;
    const inp = $('#tt-in');
    const focus = () => { try { inp.focus({ preventScroll: true }); } catch (_) { } };
    box.onclick = focus; setTimeout(focus, 50);
    function hl(ch) {
      ov.querySelectorAll('.tt-k.on').forEach(k => k.classList.remove('on'));
      if (ch == null) return; const inf = keyInfo(ch); if (!inf) return;
      const k = ov.querySelector(`.tt-k[data-k="${inf.id}"]`); if (k) k.classList.add('on');
      if (inf.shift) { const s = ov.querySelector(`.tt-k[data-k="${inf.side === 'L' ? 'shiftR' : 'shiftL'}"]`); if (s) s.classList.add('on'); }
    }
    function showCur(bad) {
      if (badAt >= 0 && spans[badAt]) spans[badAt].classList.remove('bad');
      const sp = spans[pos]; if (!sp) return;
      sp.className = 'cur' + (bad ? ' bad' : ''); badAt = bad ? pos : -1;
      const top = sp.offsetTop - box.offsetTop; if (top < box.scrollTop + 20 || top > box.scrollTop + box.clientHeight - 60) box.scrollTop = top - box.clientHeight / 3;
      const want = text[pos], inf = keyInfo(want);
      if (!bad) $('#tt-tip').textContent = inf ? `下一個：${want === ' ' ? '空白鍵' : want}　→ ${inf.finger}${inf.shift ? `＋${inf.side === 'L' ? '右' : '左'}手小指按 Shift` : ''}` : '';
      hl(want);
    }
    const secs = () => t0 ? (performance.now() - t0) / 1000 : 0;
    function stats() {
      const s = secs(); $('#tt-time').textContent = Math.floor(s);
      $('#tt-wpm').textContent = s > 2 ? Math.round(pos / 5 / (s / 60)) : 0;
      const pct = Math.floor(pos / text.length * 100); $('#tt-pct').textContent = pct; $('#tt-bar').style.width = pct + '%';
    }
    function type(ch) {
      if (pos >= text.length) return;
      if (!t0) { t0 = performance.now(); tick = setInterval(stats, 250); }
      const want = text[pos];
      if (ch === want || (want === ' ' && (ch === '\n' || ch === ' '))) {
        spans[pos].className = 'ok'; pos++; stats();
        if (pos >= text.length) return finish();
        showCur(false);
      } else {
        errs++; $('#tt-err').textContent = errs; showCur(true);
        box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
        const inf = keyInfo(want);
        $('#tt-tip').textContent = `要打 ${want === ' ' ? '空白鍵' : `「${want}」`}${inf && inf.shift ? `（按住${inf.side === 'L' ? '右' : '左'}手 Shift）` : ''}，你打了「${ch === ' ' ? '空白' : ch === '\n' ? 'Enter' : ch}」`;
      }
    }
    inp.addEventListener('paste', e => e.preventDefault());
    inp.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab') return;
      if (e.key === 'Enter') { e.preventDefault(); type('\n'); }
      else if (e.key.length === 1) { e.preventDefault(); type(e.key); }
      else if (e.key === 'Backspace') e.preventDefault();
    });
    inp.addEventListener('input', () => { const v = inp.value; inp.value = ''; for (const ch of v) type(ch); });
    showCur(false); $('#tt-tip').textContent = '點一下上面的文字，開始打字！';

    function finish() {
      clearInterval(tick); hl(null);
      const sec = Math.max(secs(), 1), wpm = Math.round(text.length / 5 / (sec / 60)), acc = Math.round(text.length / (text.length + errs) * 100);
      const prev = store.get('best-' + key, null), isBest = !prev || sec < prev.sec;
      if (isBest) store.set('best-' + key, { sec, wpm, acc });
      const stars = 1 + (acc >= 90 ? 1 : 0) + (acc >= 97 ? 1 : 0);
      $('#tt-box').innerHTML = `<div class="tt-done"><div class="tt-stars">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
        <h2>整篇打完了！${isBest && prev ? '🏆 新紀錄！' : ''}</h2>
        <div class="tt-stats" style="justify-content:center;margin:10px 0"><span class="tt-stat">⏱ <b>${Math.round(sec)}</b> 秒</span><span class="tt-stat">⚡ <b>${wpm}</b> 字/分</span><span class="tt-stat">🎯 正確率 <b>${acc}%</b></span><span class="tt-stat">✘ 打錯 <b>${errs}</b></span><span class="tt-stat">📝 <b>${text.split(' ').length}</b> 個字</span></div>
        <button type="button" class="tt-btn go" id="tt-play">🎮 解鎖！玩 1 分鐘小遊戲</button><br><br>
        <button type="button" class="tt-btn" id="tt-again">再打一次</button> <button type="button" class="tt-btn" id="tt-close">關閉</button></div>`;
      $('#tt-play').onclick = () => { close(); loadRG(() => window.RewardGames.reward('打字練習完成！選一個一分鐘小遊戲，玩完再回來繼續練習。')); };
      $('#tt-again').onclick = () => open(raw, opt);
      $('#tt-close').onclick = close;
    }
  }
  window.TypingTrainer = { open, prepare };
})();
