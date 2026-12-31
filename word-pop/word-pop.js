/* word-pop.js — 懸浮查單字：滑鼠移到（或點一下）句子裡的任何一個字，單字旁邊立刻出現英文＋中文解釋並唸出來。
   頁面用法：WordPop.load('gept-u01')                           載入 word-pop/gept-u01.js（由 _src/word-pop/build.py 產生）
             WordPop.wrap(元素, 句子編號, {target, cls, onLook})   讓元素裡的字都可以查；元素裡的 <mark> 是本題／本卡單字
             target={word,pos,zh,en,say}：<mark> 的解釋；沒有給 target 的 <mark> 和 .hide（遮住的字）不會顯示解釋。
   WORD_POP.k={字:KK 音標}（可省略）：有的話會顯示在單字旁邊。
   WordPop.sound=()=>false 可關掉「滑鼠移過就唸」（點一下還是會唸）。 */
(() => {
  'use strict';
  if (window.WordPop) return;
  const BASE = new URL('.', document.currentScript.src || location.href).href, VER = document.currentScript.src ? new URL(document.currentScript.src).search : '';
  const TOKEN = /U\.S\.|[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’]*/g; // same as in build.py
  const INFO = new WeakMap();
  let pop, anchor = null, hideTimer = 0, showTimer = 0, lookTimer = 0;

  const style = document.createElement('style');
  style.textContent = `.wp-w{cursor:pointer;border-radius:4px;transition:background .12s}.wp-w.wp-on{background:#cfe5e3;box-shadow:0 2px 0 #2b6b70}
@media(hover:hover) and (pointer:fine){.wp-w:hover{background:#cfe5e3}}
#wordPop{position:fixed;z-index:2147483000;width:max-content;max-width:min(380px,calc(100vw - 16px));padding:12px 16px;border:1px solid #cdbff0;border-radius:12px;background:#fff;color:#1f2937;box-shadow:0 12px 34px rgba(30,27,75,.24);font:400 16px/1.5 Arial,"Noto Sans TC","Microsoft JhengHei",sans-serif;text-align:left}
#wordPop[hidden]{display:none}#wordPop .wp-top{display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px}
#wordPop button{flex:none;width:38px;height:38px;padding:0;border:0;border-radius:50%;background:#ede9fe;font-size:18px;line-height:1;cursor:pointer}
#wordPop b{font-size:21px;color:#3b2a7e;overflow-wrap:anywhere}#wordPop i{font-style:normal;font-size:14px;font-weight:700;color:#a8503a}
#wordPop .wp-kk{font:400 16px/1.4 "Lucida Sans Unicode","DejaVu Sans",Arial,sans-serif;color:#475569}#wordPop .wp-kk:empty{display:none}
#wordPop .wp-en{margin-top:6px}#wordPop .wp-zh{margin-top:4px;font-size:18px;font-weight:700;color:#2f5f64}`;
  document.head.append(style);

  function speak(text) {
    if (!('speechSynthesis' in window) || !text) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text), v = speechSynthesis.getVoices();
    u.lang = 'en-US'; u.rate = .85;
    u.voice = v.find(x => x.lang === 'en-US' && /samantha|zira|aria|jenny|google us/i.test(x.name)) || v.find(x => /^en[-_]US/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)) || null;
    speechSynthesis.speak(u);
  }

  function wrap(el, sid, opts = {}) {
    if (!el) return;
    const list = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, n => n.parentElement.closest('button,mark,.wp-w,.wp-skip') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
    while (walk.nextNode()) list.push(walk.currentNode);
    for (const node of list) {
      const text = node.data, out = document.createDocumentFragment(); let at = 0, found = false;
      for (const m of text.matchAll(TOKEN)) {
        if (/(?:[0-9A-Za-zÀ-ÿ_]|_['’])$/.test(text.slice(0, m.index)) || !m.index && node.previousSibling?.matches?.('mark,.blank-word')) continue; // the "th" of 19th, the "s" of ______s
        const word = m[0].replace(/['’]+$/, ''), s = document.createElement('span');
        found = true; out.append(text.slice(at, m.index)); s.className = 'wp-w' + (opts.cls ? ' ' + opts.cls : ''); s.textContent = word;
        if (opts.cls) s.dataset.word = word.toLowerCase();
        INFO.set(s, { word, sid, onLook: opts.onLook }); out.append(s); at = m.index + word.length;
      }
      if (found) { out.append(text.slice(at)); node.replaceWith(out); }
    }
    if (opts.target) el.querySelectorAll('mark').forEach(k => { k.classList.add('wp-w'); INFO.set(k, { target: opts.target, onLook: opts.onLook }); });
  }

  function find({ word, sid, target }) {
    if (target) return { ...target, pos: [target.pos, '本課單字'].filter(Boolean).join(' · ') };
    const form = word.toLowerCase().replace(/’/g, "'"), D = window.WORD_POP, base = form.replace(/'s$/, '');
    if (!D) return { word, say: word, zh: '解釋載入中，請再試一次。' };
    let i = D.s[sid]?.[form] ?? D.s[sid]?.[base];
    if (i === undefined) for (const k in D.s) if ((i = D.s[k][form] ?? D.s[k][base]) !== undefined) break;
    if (i === undefined) return { word, say: word, zh: '這個字還沒有解釋。' };
    const [w, pos, zh, en] = D.e[i], same = w.toLowerCase() === form || w.toLowerCase() === base;
    return { word: same ? w : /^[A-Z]/.test(w) ? word : form, pos: same ? pos : `${pos} · 原形 ${w}`, zh, en, say: word, kk: D.k?.[form] ?? D.k?.[base] };
  }

  function build() {
    pop = document.createElement('div'); pop.id = 'wordPop'; pop.hidden = true; pop.setAttribute('role', 'status');
    pop.innerHTML = '<div class="wp-top"><button type="button" title="再聽一次" aria-label="再聽一次">🔊</button><b lang="en"></b><span class="wp-kk"></span><i></i></div><div class="wp-en" lang="en"></div><div class="wp-zh" lang="zh-Hant"></div>';
    pop.addEventListener('pointerenter', () => clearTimeout(hideTimer));
    pop.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hide(200); });
    pop.querySelector('button').addEventListener('click', e => { e.stopPropagation(); speak(pop.dataset.say); });
    document.body.append(pop);
  }
  function place() {
    const rects = [...anchor.getClientRects()], r = rects[0] || anchor.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    const low = rects[rects.length - 1] || r;
    pop.style.left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, document.documentElement.clientWidth - w - 8)) + 'px';
    pop.style.top = (r.top - h - 8 >= 8 ? r.top - h - 8 : Math.min(low.bottom + 8, innerHeight - h - 8)) + 'px'; // above the word, so the rest of the sentence stays readable
  }
  function show(el, loud, clicked) {
    const info = INFO.get(el); if (!info) return;
    if (!pop || !pop.isConnected) build();
    clearTimeout(hideTimer); anchor?.classList.remove('wp-on'); anchor = el; el.classList.add('wp-on');
    const d = find(info);
    pop.dataset.say = d.say || d.word;
    pop.querySelector('b').textContent = d.word; pop.querySelector('i').textContent = d.pos || ''; pop.querySelector('.wp-kk').textContent = d.kk || '';
    pop.querySelector('.wp-en').textContent = d.en || ''; pop.querySelector('.wp-zh').textContent = d.zh || '';
    pop.hidden = false; place();
    if (loud) speak(pop.dataset.say);
    clearTimeout(lookTimer); const look = () => info.onLook?.((info.word || d.word).toLowerCase()); if (clicked) look(); else lookTimer = setTimeout(look, 700); // a glance in passing is not a look-up
  }
  function hide(delay = 0) {
    clearTimeout(hideTimer); clearTimeout(lookTimer);
    const go = () => { if (pop) pop.hidden = true; anchor?.classList.remove('wp-on'); anchor = null; };
    delay ? hideTimer = setTimeout(go, delay) : go();
  }
  const wordAt = e => { const w = e.target.closest?.('.wp-w'); return w && INFO.has(w) && !w.classList.contains('hide') ? w : null; };
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const w = wordAt(e); if (!w || w === anchor && !pop.hidden) { if (w) clearTimeout(hideTimer); return; }
    clearTimeout(showTimer); showTimer = setTimeout(() => { if (w.isConnected) show(w, WordPop.sound()); }, 120); // passing over words on the way to another one shows nothing
  });
  document.addEventListener('pointerout', e => { if (e.pointerType === 'mouse' && wordAt(e)) { clearTimeout(showTimer); hide(200); } });
  document.addEventListener('click', e => {
    const w = wordAt(e);
    if (w) { clearTimeout(showTimer); show(w, true, true); } else if (pop && !pop.hidden && !pop.contains(e.target)) hide();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
  addEventListener('scroll', () => {
    if (!pop || pop.hidden) return;
    const r = anchor.getBoundingClientRect();
    if (anchor.isConnected && r.bottom > 0 && r.top < innerHeight) place(); else hide();
  }, { passive: true, capture: true });
  new MutationObserver(() => { if (anchor && !anchor.isConnected) hide(); }).observe(document.documentElement, { childList: true, subtree: true });

  window.WordPop = {
    wrap, speak, hide, sound: () => true,
    load(name) { const s = document.createElement('script'); s.src = BASE + name + '.js' + VER; document.head.append(s); }
  };
})();
