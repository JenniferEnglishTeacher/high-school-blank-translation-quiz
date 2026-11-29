/* reward-games.js — 每答對 5 題解鎖一次一分鐘小遊戲（恐龍跳躍・恐龍射擊・打地鼠三態・彈弓砸塔・魔法貓咪）。
   Drop-in: <script src="/high-school-blank-translation-quiz/reward-games.js?v=..." defer></script>
   Detects correct answers automatically (.feedback.ok, .q.right, .option-btn.correct without .incorrect),
   plus a generic detector for any page: right after a click/keypress, a new 'correct/right' class or ✓/Correct/答對 text
   (with no wrong/incorrect signal in the same moment) counts as one correct answer.
   Pages can also call window.RewardGames.correct(). Games ported from verb-forms-arcade.html. */
(() => {
  'use strict';
  if (window.RewardGames) return;
  const EVERY = 5;
  const GAMES = [
    { id: 'run', name: '恐龍跳躍', desc: '按空白鍵或點畫面，跳過仙人掌｜60 秒' },
    { id: 'dino', name: '恐龍射擊', desc: '點恐龍射擊，別讓牠們跑到城牆｜60 秒' },
    { id: 'moles', name: '打地鼠三態', desc: '40 秒內只敲正確的過去式' },
    { id: 'sling', name: '彈弓砸塔', desc: '拉彈弓打下木塔上的星星｜60 秒' },
    { id: 'ghost', name: '魔法貓咪', desc: '📱 用手指在螢幕上畫出鬼魂頭上的符號｜60 秒' },
  ];
  // base, past, wrong forms (for moles)
  const VERBS = [['go', 'went', 'goed', 'gone'], ['eat', 'ate', 'eated', 'eaten'], ['see', 'saw', 'seed', 'seen'], ['buy', 'bought', 'buyed', 'brought'], ['bring', 'brought', 'bringed', 'brang'],
    ['think', 'thought', 'thinked', 'thank'], ['teach', 'taught', 'teached', 'thought'], ['catch', 'caught', 'catched'], ['write', 'wrote', 'writed', 'written'], ['take', 'took', 'taked', 'taken'],
    ['make', 'made', 'maked'], ['come', 'came', 'comed'], ['run', 'ran', 'runned'], ['swim', 'swam', 'swimmed', 'swum'], ['sing', 'sang', 'singed', 'sung'], ['drink', 'drank', 'drinked', 'drunk'],
    ['give', 'gave', 'gived', 'given'], ['sit', 'sat', 'sitted'], ['feel', 'felt', 'feeled'], ['keep', 'kept', 'keeped'], ['sleep', 'slept', 'sleeped'], ['leave', 'left', 'leaved'],
    ['fly', 'flew', 'flied', 'flown'], ['know', 'knew', 'knowed', 'known'], ['grow', 'grew', 'growed', 'grown'], ['draw', 'drew', 'drawed', 'drawn'], ['hang', 'hung', 'hanged up'],
    ['cut', 'cut', 'cutted'], ['put', 'put', 'putted'], ['hit', 'hit', 'hitted'], ['read', 'read', 'readed'], ['burst', 'burst', 'bursted'],
    ['study', 'studied', 'studyed'], ['cry', 'cried', 'cryed'], ['carry', 'carried', 'carryed'], ['play', 'played', 'plaied'], ['stay', 'stayed', 'staied'],
    ['stop', 'stopped', 'stoped'], ['plan', 'planned', 'planed'], ['shop', 'shopped', 'shoped'], ['drop', 'dropped', 'droped'], ['hope', 'hoped', 'hopeed'], ['dance', 'danced', 'danceed'],
    ['visit', 'visited', 'visitted'], ['open', 'opened', 'openned'], ['travel', 'traveled', 'travelt'], ['despise', 'despised', 'despiseed'], ['deny', 'denied', 'denyed'], ['rely', 'relied', 'relyed'],
    ['adapt', 'adapted', 'adaptted'], ['surrender', 'surrendered', 'surrenderd'], ['devise', 'devised', 'deviseed'], ['taunt', 'taunted', 'tauntted'], ['spare', 'spared', 'spareed']];

  const R = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const chance = p => Math.random() < p;

  // ---------- styles (all prefixed rg- so host pages are untouched) ----------
  const css = `
#rg-overlay{--felt:#0f5747;--felt-deep:#0a3f34;--gold:#f2b632;--coral:#e2574c;--mint:#1f9d6b;--display:"Lilita One","Arial Rounded MT Bold","Microsoft JhengHei",sans-serif;
position:fixed;inset:0;z-index:2147483000;background:rgba(6,32,26,.82);display:grid;place-items:center;overflow:auto;font-family:"Nunito","Noto Sans TC","Microsoft JhengHei",Arial,sans-serif;line-height:1.5;
padding:max(16px,env(safe-area-inset-top,0px)) max(16px,env(safe-area-inset-right,0px)) max(16px,env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px))}
#rg-badge[hidden]{display:none!important}
#rg-overlay[hidden]{display:none!important}
#rg-overlay *{box-sizing:border-box}
.rg-arena{width:min(800px,100%);background:radial-gradient(130% 120% at 50% 0%,#17725d,var(--felt-deep));border:3px solid var(--gold);border-radius:22px;color:#fff;padding:20px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.4)}
.rg-arena h3{margin:0;font-family:var(--display);font-weight:400;font-size:clamp(26px,5vw,36px);color:var(--gold);letter-spacing:.5px}
.rg-arena p{margin:6px 0 12px;color:#dcefe8;font-weight:800}
.rg-result{font-family:var(--display);font-weight:400;font-size:28px;color:var(--gold);min-height:40px;margin-top:10px}
.rg-btn{display:inline-block;border:0;border-radius:12px;padding:11px 20px;margin:10px 5px 0;font:800 17px inherit;cursor:pointer;background:var(--gold);color:#3a2a00;font-family:inherit}
.rg-btn.ghost{background:rgba(255,255,255,.16);color:#fff}
.rg-btn:focus-visible,.rg-pick:focus-visible{outline:3px solid #fff;outline-offset:2px}
.rg-mini{border:1px solid rgba(255,255,255,.5);background:transparent;color:#fff;border-radius:999px;padding:5px 12px;font:800 14px inherit;font-family:inherit;cursor:pointer}
.rg-picks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:14px}
.rg-pick{border:2px solid rgba(255,255,255,.35);border-radius:16px;background:rgba(255,255,255,.08);color:#fff;padding:16px;cursor:pointer;text-align:left;font-family:inherit}
.rg-pick:hover{border-color:var(--gold);background:rgba(242,182,50,.14)}
.rg-pick b{display:block;font-family:var(--display);font-weight:400;font-size:24px;color:var(--gold)}
.rg-pick span{color:#dcefe8;font-weight:700;font-size:14px}
.rg-table{position:relative;height:190px;margin:10px auto 0;max-width:640px}
.rg-card{position:absolute;top:10px;width:18%;max-width:110px;aspect-ratio:2.5/3.5;perspective:800px;cursor:default;border:0;padding:0;background:transparent;transition:left .32s cubic-bezier(.5,0,.3,1)}
.rg-card .in{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .45s}
.rg-card.down .in{transform:rotateY(180deg)}
.rg-card .f,.rg-card .b{position:absolute;inset:0;border-radius:12px;backface-visibility:hidden;display:grid;place-items:center}
.rg-card .f{background:#fffdf7;color:var(--felt-deep);border:3px solid var(--gold);font-family:var(--display);font-size:clamp(24px,5vw,38px)}
.rg-card .f.top{background:var(--gold);color:#3a2a00}
.rg-card .b{transform:rotateY(180deg);background:repeating-linear-gradient(45deg,#c8453b 0 8px,#b23a31 8px 16px);border:3px solid #fff}
.rg-card .b::after{content:"?";font-family:var(--display);font-size:34px;color:#fff}
.rg-card.pickable{cursor:pointer}.rg-card.pickable:hover .in{transform:rotateY(180deg) translateY(-6px)}
.rg-card.picked{outline:4px solid var(--gold);border-radius:14px}
.rg-ttt{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:min(300px,80vw);margin:12px auto 0}
.rg-cell{aspect-ratio:1;border:0;border-radius:14px;background:#fffdf7;font-family:var(--display);font-size:clamp(40px,12vw,64px);line-height:1;cursor:pointer;color:var(--felt-deep);padding:0}
.rg-cell:hover:not(:disabled){background:#fff3d6}.rg-cell.x{color:#2f6fd6}.rg-cell.o{color:#e2574c}.rg-cell.win{background:var(--gold)}.rg-cell:disabled{cursor:default}
.rg-tally{margin-top:8px;font-weight:800;color:#dcefe8}.rg-tally b{font-family:var(--display);font-weight:400;font-size:24px;color:var(--gold)}
.rg-sling{margin:10px auto 0;max-width:760px;border-radius:14px;overflow:hidden;border:2px solid rgba(255,255,255,.4)}
.rg-sling canvas{display:block;width:100%;height:auto;aspect-ratio:760/400;touch-action:none;cursor:grab}
.rg-moles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;max-width:560px;margin:8px auto 0}
.rg-hole{position:relative;aspect-ratio:1.6;border-radius:50%/40%;background:radial-gradient(ellipse at 50% 70%,#06261f 0 55%,#0b3a30 56%);overflow:hidden}
.rg-mole{position:absolute;left:6%;right:6%;bottom:-100%;height:78%;border:0;border-radius:40% 40% 12% 12%;background:#d9a066;color:#3b220b;font-weight:900;font-size:clamp(12px,2.6vw,16px);line-height:1.2;padding:4px;cursor:pointer;transition:bottom .18s;overflow-wrap:anywhere;font-family:inherit}
.rg-mole.up{bottom:6%}.rg-mole.hitok{background:var(--mint);color:#fff}.rg-mole.hitbad{background:var(--coral);color:#fff}
.rg-timer{height:10px;border-radius:999px;background:rgba(255,255,255,.18);overflow:hidden;max-width:560px;margin:8px auto 0}
.rg-timer i{display:block;height:100%;background:var(--gold);width:100%}
.rg-hidden{display:none!important}
#rg-badge{position:fixed;z-index:2147482999;right:max(14px,env(safe-area-inset-right,0px));bottom:max(14px,env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:8px;
border:2px solid #f2b632;border-radius:999px;background:#0f5747;color:#fff;padding:7px 14px 7px 10px;font:800 15px "Nunito","Noto Sans TC","Microsoft JhengHei",Arial,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.25);cursor:default}
#rg-badge .pips{display:flex;gap:4px}#rg-badge .pip{width:10px;height:10px;border-radius:50%;background:rgba(255,255,255,.25)}#rg-badge .pip.on{background:#f2b632}
#rg-badge.ready{cursor:pointer;background:#f2b632;color:#3a2a00;animation:rgpulse 1.1s ease-in-out infinite}
#rg-badge.ready .pip{background:#3a2a00}
@keyframes rgpulse{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
@media (max-width:620px){.rg-table{height:150px}.rg-picks{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){#rg-overlay *,#rg-badge{transition-duration:.01ms!important;animation:none!important}}`;

  let overlay, arena, badge, count = 0, tickets = 0, points = 0, lastGame = '';
  let timers = [], TOKEN = 0;
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const every = (fn, ms) => { const t = setInterval(fn, ms); timers.push(t); return t; };
  const q = s => arena.querySelector(s);
  const open = () => overlay && !overlay.hidden;

  function mount() {
    if (overlay) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    overlay = document.createElement('div'); overlay.id = 'rg-overlay'; overlay.hidden = true;
    overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-labelledby', 'rg-title');
    arena = document.createElement('div'); arena.className = 'rg-arena'; overlay.appendChild(arena);
    badge = document.createElement('button'); badge.id = 'rg-badge'; badge.type = 'button';
    badge.addEventListener('click', () => { if (tickets > 0 && !open()) picker(); });
    document.body.appendChild(overlay); document.body.appendChild(badge);
    renderBadge();
  }
  function renderBadge() {
    if (!badge) return;
    badge.hidden = !!(window.RewardGamesConfig && window.RewardGamesConfig.quietBadge) && !tickets && !count;
    const pips = Array.from({ length: EVERY }, (_, i) => `<i class="pip${i < count % EVERY || tickets ? ' on' : ''}"></i>`).join('');
    badge.classList.toggle('ready', tickets > 0);
    badge.innerHTML = tickets > 0 ? `🎮 小遊戲解鎖！點我玩${tickets > 1 ? ` ×${tickets}` : ''}` : `<span class="pips">${pips}</span><span>再答對 ${EVERY - count % EVERY} 題玩小遊戲${points ? `｜${points} 分` : ''}</span>`;
    badge.setAttribute('aria-label', tickets > 0 ? '小遊戲已解鎖，點擊開始' : `再答對 ${EVERY - count % EVERY} 題解鎖小遊戲`);
  }
  let lastHit = 0;
  function correct() {
    lastHit = Date.now(); mount(); count++;
    if (count % EVERY === 0) tickets++;
    renderBadge();
  }
  function close() {
    TOKEN++; timers.forEach(t => { clearTimeout(t); clearInterval(t); }); timers = [];
    overlay.hidden = true; arena.innerHTML = ''; renderBadge();
  }
  function picker(msg) {
    overlay.hidden = false;
    arena.innerHTML = `<h3 id="rg-title">選一個小遊戲！</h3><p>${msg || `你已經答對 ${count} 題。選一個一分鐘小遊戲，玩完再回來繼續作答。`}</p>
      <div class="rg-picks">${GAMES.map(g => `<button class="rg-pick" type="button" data-g="${g.id}"><b>${g.name}</b><span>${g.desc}</span></button>`).join('')}</div>
      <button class="rg-btn ghost" type="button" id="rg-later">等一下再玩</button>`;
    arena.querySelectorAll('.rg-pick').forEach(b => b.onclick = () => { tickets--; lastGame = b.dataset.g; ({ run: gameRun, dino: gameDino, moles: gameMoles, sling: gameSling, ghost: gameGhost })[b.dataset.g](); });
    q('#rg-later').onclick = close;
    arena.querySelector('.rg-pick').focus();
  }
  function award(pts, msg) {
    points += pts;
    const r = q('#rg-result'); if (r) r.textContent = msg;
    const b = document.createElement('button'); b.className = 'rg-btn'; b.type = 'button'; b.textContent = '回到題目 →';
    b.onclick = close; arena.appendChild(b); b.focus();
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open()) close(); });

  /* 1. 恐龍跳躍 */
  /* 恐龍跳躍 core (endless runner): space / ↑ / tap to jump. Every 15 s without crashing = LEVEL UP (faster, flying birds that move up and down,
     more packed cacti). Crash = back to Level 1. onPoint(n) per obstacle cleared (n = pointScale × level). Returns stop(). */
  function dinoRunner(cv, opt) {
    const W = 760, H = 400, GY = 330, PM = opt.pointScale || 1;
    const ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const G = 2300, JUMP = 860, DX = 90, DS = 50;
    let y = 0, vy = 0, speed, obs, clouds, spawnT, dist, dead = 0, runPts, best = 0, lvl = 1, lvlT = 0, banner = null, bestLvl = 1, raf, run = true, last = performance.now(), AC = null, legT = 0;
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { }
    const beep = (f, d, type, v) => { if (!AC) return; try { const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'square'; o.frequency.value = f; g.gain.value = v || .04; o.connect(g); g.connect(AC.destination); o.start(); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d); o.stop(AC.currentTime + d); } catch (_) { } };
    function reset() { y = 0; vy = 0; speed = 330; obs = []; spawnT = 1; dist = 0; runPts = 0; dead = 0; lvl = 1; lvlT = 0; banner = null; clouds = [0, 1, 2].map(i => ({ x: 120 + i * 260, y: 50 + Math.random() * 80 })); }
    reset();
    function jump() {
      if (!run) return;
      if (dead) { if (dead > .6) reset(); return; }
      if (y === 0) { vy = -JUMP; beep(660, .08, 'square', .04); }
    }
    const key = e => { if (e.code === 'Space' || e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); jump(); } };
    const down = e => { e.preventDefault(); jump(); };
    window.addEventListener('keydown', key); cv.addEventListener('pointerdown', down);
    cv.style.touchAction = 'none'; cv.style.cursor = 'pointer';
    function spawn() {
      const r = Math.random(), birdP = lvl === 1 ? 0 : Math.min(.45, .18 + lvl * .07);
      if (r < birdP) obs.push({ x: W + 30, kind: 'bird', w: 40, h: 30, base: GY - 50, amp: Math.min(46, 18 + lvl * 7), ph: Math.random() * 6.28, fr: 2.2 + Math.random() * 1.5 + lvl * .25, yy: GY - 50, e: '🦅', s: 38 });
      else {
        const maxN = Math.min(4, 1 + lvl), minN = lvl >= 3 ? 2 : 1, n = minN + Math.floor(Math.random() * (maxN - minN + 1)), s = 40 + Math.floor(Math.random() * 14);
        obs.push({ x: W + 30, kind: 'cactus', n, w: n * s * .62, h: s * .9, s, e: Math.random() < .35 ? '🌿' : '🌵' });
      }
    }
    function hit(o) {
      const dx1 = DX - DS * .32, dx2 = DX + DS * .32, dy2 = GY + y - 4, dy1 = dy2 - DS * .78;
      const ox1 = o.x + 4, ox2 = o.x + o.w - 4, oy2 = o.kind === 'bird' ? o.yy : GY, oy1 = oy2 - o.h + 4;
      return dx1 < ox2 && dx2 > ox1 && dy1 < oy2 && dy2 > oy1;
    }
    function loop(now) {
      if (!run) return;
      if (opt.alive && !opt.alive()) return stop();
      const dt = Math.min(.04, (now - last) / 1000); last = now;
      if (!dead) {
        lvlT += dt;
        if (lvlT >= lvl * 15) { lvl++; bestLvl = Math.max(bestLvl, lvl); banner = { t: 0, txt: `LEVEL ${lvl}！` }; beep(880, .12, 'square', .05); setTimeout(() => beep(1175, .15, 'square', .05), 120); }
        speed = 330 + (lvl - 1) * 60 + (lvlT - (lvl - 1) * 15) * 3;
        dist += speed * dt; legT += dt * speed / 40;
        vy += G * dt; y = Math.min(0, y + vy * dt); if (y === 0) vy = 0;
        spawnT -= dt; if (spawnT <= 0) { spawn(); spawnT = Math.max(.82, 1.0 + Math.random() * 1.2 - (lvl - 1) * .16); }
        obs.forEach(o => { o.x -= speed * dt * (o.kind === 'bird' ? 1.12 : 1); if (o.kind === 'bird') { o.ph += o.fr * dt; o.yy = o.base + Math.sin(o.ph) * o.amp; } if (!o.passed && o.x + o.w < DX - 20) { o.passed = true; runPts += PM * lvl; opt.onPoint && opt.onPoint(PM * lvl); } });
        obs = obs.filter(o => o.x > -80);
        if (obs.some(hit)) { dead = .001; best = Math.max(best, Math.floor(dist / 10)); beep(140, .35, 'sawtooth', .07); }
        if (banner) { banner.t += dt; if (banner.t > 1.6) banner = null; }
        clouds.forEach(c => { c.x -= speed * .15 * dt; if (c.x < -80) { c.x = W + 40; c.y = 40 + Math.random() * 90; } });
      } else dead += dt;
      // draw
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#e2e8f0'; clouds.forEach(c => { ctx.beginPath(); ctx.ellipse(c.x, c.y, 38, 13, 0, 0, 7); ctx.ellipse(c.x + 22, c.y - 8, 22, 12, 0, 0, 7); ctx.fill(); });
      ctx.fillStyle = '#475569'; ctx.fillRect(0, GY, W, 3);
      ctx.fillStyle = '#94a3b8'; for (let i = 0; i < 26; i++) { const gx = ((i * 53 - dist * 1) % W + W) % W; ctx.fillRect(gx, GY + 10 + (i % 3) * 9, 6 + (i % 4) * 3, 2); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      obs.forEach(o => {
        if (o.kind === 'bird') { ctx.font = `${o.s}px serif`; ctx.fillText(o.e, o.x + o.w / 2, o.yy); }
        else { ctx.font = `${o.s}px serif`; for (let i = 0; i < o.n; i++) ctx.fillText(o.e, o.x + o.s * .31 + i * o.s * .62, GY + 4); }
      });
      ctx.save(); ctx.translate(DX, GY + y + 2); ctx.scale(-1, 1);
      if (dead) ctx.rotate(-.35);
      ctx.font = `${DS}px serif`; ctx.fillText('🦖', 0, (y === 0 && !dead) ? -Math.abs(Math.sin(legT)) * 3 : 0); ctx.restore();
      ctx.fillStyle = '#334155'; ctx.font = 'bold 20px "Courier New",monospace'; ctx.textAlign = 'right';
      ctx.fillText(`HI ${String(best).padStart(5, '0')}  ${String(Math.floor(dist / 10)).padStart(5, '0')}`, W - 16, 32);
      ctx.textAlign = 'left'; ctx.fillStyle = '#7c3aed'; ctx.font = 'bold 22px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(`LEVEL ${lvl}`, 16, 32);
      if (!dead) { ctx.fillStyle = '#64748b'; ctx.font = 'bold 15px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(`下一級：${Math.max(0, Math.ceil(lvl * 15 - lvlT))} 秒`, 16, 54); }
      ctx.fillStyle = '#334155';
      ctx.textAlign = 'center';
      if (dist < 200 && !dead) { ctx.fillStyle = '#1e3a8a'; ctx.font = 'bold 22px Arial,"Noto Sans TC",sans-serif'; ctx.fillText('按空白鍵 / ↑ 或點畫面跳躍！', W / 2, 150); }
      if (banner && !dead) { ctx.globalAlpha = Math.max(0, Math.min(1, (1.6 - banner.t) / .4)); ctx.fillStyle = '#7c3aed'; ctx.font = 'bold 40px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(banner.txt, W / 2, 130); if (lvl > 1) { ctx.font = 'bold 18px Arial,"Noto Sans TC",sans-serif'; ctx.fillText('更快！更多鳥和仙人掌！每跳過一個 ×' + lvl + ' 分', W / 2, 160); } ctx.globalAlpha = 1; }
      if (dead) { ctx.fillStyle = '#b91c1c'; ctx.font = 'bold 30px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(lvl > 1 ? `撞到了！回到 LEVEL 1` : '撞到了！', W / 2, 140); if (dead > .6) { ctx.fillStyle = '#1e3a8a'; ctx.font = 'bold 20px Arial,"Noto Sans TC",sans-serif'; ctx.fillText('按空白鍵或點畫面再跑一次', W / 2, 180); } }
      raf = requestAnimationFrame(loop);
    }
    function stop() { run = false; cancelAnimationFrame(raf); window.removeEventListener('keydown', key); cv.removeEventListener('pointerdown', down); try { AC && AC.close(); } catch (_) { } }
    raf = requestAnimationFrame(loop);
    return stop;
  }
  function gameRun() {
    arena.innerHTML = `<h3 id="rg-title">恐龍跳躍</h3><p>按空白鍵、↑ 或點畫面跳過仙人掌！每跳過一個 +5。撞到可以再跑。60 秒</p><p>分數 <b id="rg-rscore" style="color:var(--gold)">0</b></p><div class="rg-timer"><i id="rg-tbar"></i></div><div class="rg-sling"><canvas id="rg-cv"></canvas></div><div class="rg-result" id="rg-result"></div>`;
    const token = ++TOKEN; let score = 0; const t0 = Date.now();
    const stopG = dinoRunner(q('#rg-cv'), { pointScale: 5, alive: () => token === TOKEN, onPoint: p => { score += p; const e = q('#rg-rscore'); if (e) e.textContent = score; } });
    const iv = every(() => {
      const left = Math.max(0, 1 - (Date.now() - t0) / 60000); const tb = q('#rg-tbar'); if (tb) tb.style.width = (left * 100) + '%';
      if (left <= 0) { clearInterval(iv); stopG(); award(score, `時間到！跳過障礙得到 +${score} 分`); }
    }, 200);
  }

  /* 2. 恐龍射擊 */
  /* 恐龍射擊 core: draws on a canvas (760x400 logical), calls onHit(points) for each dinosaur shot down, returns stop(). */
  function dinoShooter(cv, opt) {
    const W = 760, H = 400, GROUND = 350, DUR = opt.seconds || 60, PM = opt.pointScale || 1;
    const ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let dinos = [], parts = [], shots = [], spawnT = .3, last = performance.now(), t0 = last, run = true, raf, AC = null;
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { }
    const beep = (f, d, type, v) => { if (!AC) return; try { const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'square'; o.frequency.value = f; g.gain.value = v || .05; o.connect(g); g.connect(AC.destination); o.start(); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d); o.stop(AC.currentTime + d); } catch (_) { } };
    const TYPES = [
      { e: '🦖', size: 58, speed: 65, pts: 2, hp: 2 },
      { e: '🦕', size: 66, speed: 45, pts: 2, hp: 3 },
      { e: '🦖', size: 36, speed: 130, pts: 3, hp: 1 },
      { e: '🐊', size: 42, speed: 100, pts: 1, hp: 1 },
    ];
    function spawn(prog) {
      const t = TYPES[Math.random() < .15 + prog * .25 ? 2 : Math.floor(Math.random() * 4)];
      const air = Math.random() < .2;
      dinos.push({ e: t.e, size: t.size, pts: t.pts, hp: t.hp, maxhp: t.hp, x: W + 40, y: air ? 120 + Math.random() * 120 : GROUND - 4, air, speed: t.speed * (1 + prog * .9), bob: Math.random() * 6, hit: 0 });
    }
    function shoot(px, py) {
      if (!run) return;
      shots.push({ x: px, y: py, t: 0 }); beep(880, .07);
      for (let i = dinos.length - 1; i >= 0; i--) {
        const d = dinos[i];
        if (Math.hypot(px - d.x, py - (d.y - d.size * .4)) < d.size * .62) {
          d.hp--; d.hit = .15;
          if (d.hp <= 0) {
            const p = d.pts * PM; dinos.splice(i, 1); beep(220, .25, 'sawtooth', .07); opt.onHit && opt.onHit(p);
            for (let k = 0; k < 14; k++) parts.push({ x: px, y: py, vx: (Math.random() - .5) * 400, vy: (Math.random() - .8) * 360, life: .7, c: ['#f97316', '#facc15', '#ef4444', '#84cc16'][k % 4] });
            parts.push({ x: d.x, y: d.y - d.size, vx: 0, vy: -60, life: 1, txt: '+' + p });
          } else beep(500, .05, 'triangle', .05);
          return;
        }
      }
      parts.push({ x: px, y: py, vx: 0, vy: 0, life: .25, c: '#64748b' });
    }
    const down = e => { e.preventDefault(); const r = cv.getBoundingClientRect(); shoot((e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height); };
    cv.addEventListener('pointerdown', down);
    cv.style.cursor = 'crosshair'; cv.style.touchAction = 'none';
    function loop(now) {
      if (!run) return;
      if (opt.alive && !opt.alive()) return stop();
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const prog = Math.min(1, (now - t0) / 1000 / DUR);
      spawnT -= dt; if (spawnT <= 0) { spawn(prog); spawnT = 1.15 - prog * .7 + Math.random() * .4; }
      dinos.forEach(d => { d.x -= d.speed * dt; d.bob += dt * 10; d.hit = Math.max(0, d.hit - dt); });
      dinos = dinos.filter(d => { if (d.x < 70) { parts.push({ x: 95, y: d.y - 50, vx: 0, vy: -50, life: 1, txt: '逃走了!', c: '#dc2626' }); beep(120, .2, 'triangle', .08); return false; } return true; });
      parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; if (!p.txt) p.vy += 600 * dt; p.life -= dt; }); parts = parts.filter(p => p.life > 0);
      shots.forEach(s => s.t += dt); shots = shots.filter(s => s.t < .12);
      const sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#7dd3fc'); sky.addColorStop(1, '#e0f2fe'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(680, 60, 30, 0, 7); ctx.fill();
      ctx.fillStyle = '#a8a29e'; [[180, 220], [380, 190], [570, 230]].forEach(([x, h]) => { ctx.beginPath(); ctx.moveTo(x - 130, GROUND); ctx.lineTo(x, GROUND - h + 90); ctx.lineTo(x + 130, GROUND); ctx.fill(); });
      ctx.fillStyle = '#65a30d'; ctx.fillRect(0, GROUND, W, H - GROUND); ctx.fillStyle = '#4d7c0f'; ctx.fillRect(0, GROUND, W, 6);
      ctx.fillStyle = '#78716c'; ctx.fillRect(18, GROUND - 110, 48, 110); ctx.fillStyle = '#57534e'; for (let i = 0; i < 3; i++) ctx.fillRect(18 + i * 18, GROUND - 124, 12, 14);
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      dinos.forEach(d => {
        ctx.save(); ctx.translate(d.x, d.y + (d.air ? Math.sin(d.bob) * 8 : -Math.abs(Math.sin(d.bob)) * 4));
        ctx.globalAlpha = d.hit ? .5 : 1; ctx.font = `${d.size}px serif`; ctx.fillText(d.e, 0, 0); ctx.restore();
        if (d.maxhp > 1) { ctx.fillStyle = '#0003'; ctx.fillRect(d.x - 20, d.y - d.size - 6, 40, 5); ctx.fillStyle = '#22c55e'; ctx.fillRect(d.x - 20, d.y - d.size - 6, 40 * d.hp / d.maxhp, 5); }
      });
      shots.forEach(s => { ctx.strokeStyle = `rgba(239,68,68,${1 - s.t / .12})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(56, GROUND - 110); ctx.lineTo(s.x, s.y); ctx.stroke(); ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(s.x, s.y, 9, 0, 7); ctx.fill(); });
      parts.forEach(p => { ctx.globalAlpha = Math.max(0, Math.min(1, p.life)); if (p.txt) { ctx.fillStyle = p.c || '#1e3a8a'; ctx.font = 'bold 24px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(p.txt, p.x, p.y); } else { ctx.fillStyle = p.c; ctx.fillRect(p.x - 4, p.y - 4, 8, 8); } ctx.globalAlpha = 1; });
      raf = requestAnimationFrame(loop);
    }
    function stop() { run = false; cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', down); try { AC && AC.close(); } catch (_) { } }
    raf = requestAnimationFrame(loop);
    return stop;
  }
  function gameDino() {
    arena.innerHTML = `<h3 id="rg-title">恐龍射擊</h3><p>點恐龍射擊！小恐龍跑得快，分數比較高。60 秒</p><p>分數 <b id="rg-dscore" style="color:var(--gold)">0</b></p><div class="rg-timer"><i id="rg-tbar"></i></div><div class="rg-sling"><canvas id="rg-cv"></canvas></div><div class="rg-result" id="rg-result"></div>`;
    const token = ++TOKEN; let score = 0, t0 = Date.now();
    const stopG = dinoShooter(q('#rg-cv'), { pointScale: 5, alive: () => token === TOKEN, onHit: p => { score += p; const e = q('#rg-dscore'); if (e) e.textContent = score; } });
    const iv = every(() => {
      const left = Math.max(0, 1 - (Date.now() - t0) / 60000); const tb = q('#rg-tbar'); if (tb) tb.style.width = (left * 100) + '%';
      if (left <= 0) { clearInterval(iv); stopG(); award(score, `時間到！打倒恐龍得到 +${score} 分`); }
    }, 200);
  }

  /* 5. 魔法貓咪 */
  /* 魔法貓咪 core: draw the symbol shown above each ghost (— | V ^) to defeat it. onPoint(n) per ghost. Returns stop(). */
  function ghostDraw(cv, opt) {
    const W = 760, H = 400, PM = opt.pointScale || 1, DUR = opt.seconds || 60;
    const ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const CAT = { x: W / 2, y: H - 46 };
    const SYMS = ['—', '|', 'V', '^'];
    let ghosts = [], parts = [], stroke = null, fade = [], spawnT = .6, last = performance.now(), t0 = last, run = true, raf, AC = null, catHit = 0, flash = null;
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { }
    const beep = (f, d, type, v) => { if (!AC) return; try { const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.value = v || .05; o.connect(g); g.connect(AC.destination); o.start(); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d); o.stop(AC.currentTime + d); } catch (_) { } };
    function spawn(prog) {
      const n = 1 + (Math.random() < prog * .9 ? 1 : 0) + (Math.random() < prog * .45 ? 1 : 0);
      const side = Math.random();
      const x = side < .6 ? 60 + Math.random() * (W - 120) : side < .8 ? -30 : W + 30;
      const y = side < .6 ? -30 : 40 + Math.random() * 120;
      ghosts.push({ x, y, seq: Array.from({ length: n }, () => SYMS[Math.floor(Math.random() * 4)]), speed: (26 + Math.random() * 14) * (1 + prog * .8), wob: Math.random() * 6, hit: 0 });
    }
    function classify(pts) {
      if (pts.length < 4) return null;
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, iMax = 0, iMin = 0;
      pts.forEach((p, i) => { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) { y0 = p.y; iMin = i; } if (p.y > y1) { y1 = p.y; iMax = i; } });
      const w = x1 - x0, h = y1 - y0; if (Math.max(w, h) < 30) return null;
      if (w > h * 2.2) return '—';
      if (h > w * 2.2) return '|';
      const a = pts[0], b = pts[pts.length - 1], n = pts.length;
      const mid = i => i > n * .15 && i < n * .85;
      if (mid(iMax) && y1 - a.y > h * .5 && y1 - b.y > h * .5) return 'V';
      if (mid(iMin) && a.y - y0 > h * .5 && b.y - y0 > h * .5) return '^';
      return null;
    }
    function cast(sym) {
      let n = 0;
      ghosts.forEach(g => { if (g.seq[0] === sym) { g.seq.shift(); g.hit = .2; n++; } });
      if (!n) { beep(180, .15, 'triangle', .05); flash = { t: .5, txt: sym ? `${sym}？沒有鬼魂是這個符號` : '再畫清楚一點！' }; return; }
      beep(700, .1); 
      ghosts = ghosts.filter(g => {
        if (g.seq.length) return true;
        opt.onPoint && opt.onPoint(PM); beep(1000, .18);
        for (let k = 0; k < 14; k++) parts.push({ x: g.x, y: g.y, vx: (Math.random() - .5) * 300, vy: (Math.random() - .5) * 300, life: .6, c: ['#c4b5fd', '#f0abfc', '#fde047', '#ffffff'][k % 4] });
        parts.push({ x: g.x, y: g.y - 30, vx: 0, vy: -50, life: 1, txt: '+' + PM });
        return false;
      });
    }
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
    const pd = e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) { } stroke = [pos(e)]; };
    const pm = e => { if (!stroke) return; e.preventDefault(); stroke.push(pos(e)); };
    const pu = e => { if (!stroke) return; const s = stroke; stroke = null; fade.push({ pts: s, t: .3 }); if (run) cast(classify(s)); };
    cv.addEventListener('pointerdown', pd); cv.addEventListener('pointermove', pm); cv.addEventListener('pointerup', pu); cv.addEventListener('pointercancel', pu);
    cv.style.touchAction = 'none'; cv.style.cursor = 'crosshair';
    function drawSym(s, x, y, size, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); const k = size / 2;
      if (s === '—') { ctx.moveTo(x - k, y); ctx.lineTo(x + k, y); }
      else if (s === '|') { ctx.moveTo(x, y - k); ctx.lineTo(x, y + k); }
      else if (s === 'V') { ctx.moveTo(x - k, y - k); ctx.lineTo(x, y + k); ctx.lineTo(x + k, y - k); }
      else { ctx.moveTo(x - k, y + k); ctx.lineTo(x, y - k); ctx.lineTo(x + k, y + k); }
      ctx.stroke();
    }
    function loop(now) {
      if (!run) return;
      if (opt.alive && !opt.alive()) return stop();
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const t = (now - t0) / 1000, prog = Math.min(1, t / DUR);
      spawnT -= dt; if (spawnT <= 0 && ghosts.length < 6) { spawn(prog); spawnT = 2.3 - prog * 1.2 + Math.random() * .6; }
      ghosts.forEach(g => { const dx = CAT.x - g.x, dy = CAT.y - 30 - g.y, d = Math.hypot(dx, dy) || 1; g.x += dx / d * g.speed * dt; g.y += dy / d * g.speed * dt; g.wob += dt * 3; g.hit = Math.max(0, g.hit - dt); });
      ghosts = ghosts.filter(g => { if (Math.hypot(CAT.x - g.x, CAT.y - 30 - g.y) < 40) { catHit = .6; beep(120, .3, 'sawtooth', .06); parts.push({ x: CAT.x, y: CAT.y - 80, vx: 0, vy: -40, life: 1, txt: '嚇到了！', c: '#dc2626' }); return false; } return true; });
      parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }); parts = parts.filter(p => p.life > 0);
      fade.forEach(f => f.t -= dt); fade = fade.filter(f => f.t > 0); catHit = Math.max(0, catHit - dt); if (flash) { flash.t -= dt; if (flash.t <= 0) flash = null; }
      // draw
      const sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#1e1b4b'); sky.addColorStop(1, '#4c1d95'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.arc(660, 70, 36, 0, 7); ctx.fill(); ctx.fillStyle = '#1e1b4b'; ctx.beginPath(); ctx.arc(676, 60, 32, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffff88'; for (let i = 0; i < 30; i++) ctx.fillRect((i * 137) % W, (i * 71) % 220, 2, 2);
      ctx.fillStyle = '#312e81'; ctx.fillRect(0, H - 30, W, 30);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '62px serif'; ctx.save(); ctx.translate(CAT.x, CAT.y - 10); if (catHit) ctx.rotate(Math.sin(now / 30) * .2); ctx.fillText('🐱', 0, 0); ctx.restore();
      ctx.font = '30px serif'; ctx.fillText('🪄', CAT.x + 38, CAT.y - 22);
      ghosts.forEach(g => {
        const gy = g.y + Math.sin(g.wob) * 6;
        ctx.globalAlpha = g.hit ? .55 : 1; ctx.font = '50px serif'; ctx.fillText('👻', g.x, gy); ctx.globalAlpha = 1;
        const bw = g.seq.length * 34 + 10; ctx.fillStyle = '#ffffffdd'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(g.x - bw / 2, gy - 66, bw, 34, 10) : ctx.rect(g.x - bw / 2, gy - 66, bw, 34); ctx.fill();
        g.seq.forEach((s, i) => drawSym(s, g.x - (g.seq.length - 1) * 17 + i * 34, gy - 49, 20, i === 0 ? '#7c3aed' : '#94a3b8'));
      });
      const drawLine = (pts, a) => { if (pts.length < 2) return; ctx.strokeStyle = `rgba(253,224,71,${a})`; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); pts.forEach(p => ctx.lineTo(p.x, p.y)); ctx.stroke(); };
      fade.forEach(f => drawLine(f.pts, f.t / .3)); if (stroke) drawLine(stroke, 1);
      parts.forEach(p => { ctx.globalAlpha = Math.max(0, Math.min(1, p.life)); if (p.txt) { ctx.fillStyle = p.c || '#fde047'; ctx.font = 'bold 24px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(p.txt, p.x, p.y); } else { ctx.fillStyle = p.c; ctx.fillRect(p.x - 3, p.y - 3, 6, 6); } ctx.globalAlpha = 1; });
      if (t < 5) { ctx.fillStyle = '#0009'; ctx.fillRect(W / 2 - 300, 150, 600, 74); ctx.fillStyle = '#fff'; ctx.font = 'bold 22px Arial,"Noto Sans TC",sans-serif'; ctx.fillText('📱 請用手指在觸控螢幕上畫符號！', W / 2, 174); ctx.font = 'bold 18px Arial,"Noto Sans TC",sans-serif'; ctx.fillText('畫出鬼魂頭上的 — | V ^ 就能打倒它', W / 2, 204); }
      if (flash) { ctx.fillStyle = '#fca5a5'; ctx.font = 'bold 20px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(flash.txt, W / 2, H - 100); }
      raf = requestAnimationFrame(loop);
    }
    function stop() { run = false; cancelAnimationFrame(raf); ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((ev, i) => cv.removeEventListener(ev, [pd, pm, pu, pu][i])); try { AC && AC.close(); } catch (_) { } }
    raf = requestAnimationFrame(loop);
    return stop;
  }
  function gameGhost() {
    arena.innerHTML = `<h3 id="rg-title">魔法貓咪</h3><p>📱 <b>請用手指在觸控螢幕上畫！</b>畫出鬼魂頭上的符號（— | V ^）就能打倒它，每隻 +10。60 秒</p><p>分數 <b id="rg-gscore" style="color:var(--gold)">0</b></p><div class="rg-timer"><i id="rg-tbar"></i></div><div class="rg-sling"><canvas id="rg-cv"></canvas></div><div class="rg-result" id="rg-result"></div>`;
    const token = ++TOKEN; let score = 0; const t0 = Date.now();
    const stopG = ghostDraw(q('#rg-cv'), { pointScale: 10, alive: () => token === TOKEN, onPoint: p => { score += p; const e = q('#rg-gscore'); if (e) e.textContent = score; } });
    const iv = every(() => {
      const left = Math.max(0, 1 - (Date.now() - t0) / 60000); const tb = q('#rg-tbar'); if (tb) tb.style.width = (left * 100) + '%';
      if (left <= 0) { clearInterval(iv); stopG(); award(score, `時間到！打倒鬼魂得到 +${score} 分`); }
    }, 200);
  }

  /* 3. 打地鼠三態 */
  function gameMoles() {
    const DUR = 40000, STAY = 3200, EVERY_MS = 1700, MAXUP = 3;
    arena.innerHTML = `<h3 id="rg-title">打地鼠三態</h3><p>只敲<strong style="color:var(--gold)">過去式正確</strong>的地鼠！對 +5，錯 −3（40 秒）</p><div class="rg-timer"><i id="rg-tbar"></i></div><div class="rg-moles" id="rg-mg"></div><div class="rg-result" id="rg-result">0 分</div>`;
    const mg = q('#rg-mg'); const holes = [];
    for (let i = 0; i < 9; i++) { const h = document.createElement('div'); h.className = 'rg-hole'; const m = document.createElement('button'); m.type = 'button'; m.className = 'rg-mole'; h.appendChild(m); mg.appendChild(h); holes.push(m); }
    let pts = 0, live = true; const t0 = Date.now(); const tb = q('#rg-tbar');
    every(() => { tb.style.width = (Math.max(0, 1 - (Date.now() - t0) / DUR) * 100) + '%'; }, 100);
    function pop() {
      if (!live) return;
      if (holes.filter(m => m.classList.contains('up')).length >= MAXUP) return;
      const free = holes.filter(m => !m.classList.contains('up')); if (!free.length) return;
      const m = R(free), v = R(VERBS), good = chance(.55);
      m.textContent = `${v[0]} → ${good ? v[1] : R(v.slice(2))}`; m.dataset.good = good ? '1' : '0'; m.className = 'rg-mole up';
      m.onclick = () => {
        if (!m.classList.contains('up') || m.dataset.hit) return; m.dataset.hit = '1';
        if (m.dataset.good === '1') { pts += 5; m.classList.add('hitok'); } else { pts -= 3; m.classList.add('hitbad'); m.textContent = `${v[0]} → ${v[1]}`; }
        q('#rg-result').textContent = pts + ' 分'; later(() => { m.className = 'rg-mole'; delete m.dataset.hit; }, 900);
      };
      later(() => { if (!m.dataset.hit) m.className = 'rg-mole'; }, STAY);
    }
    every(pop, EVERY_MS); pop();
    later(() => { live = false; holes.forEach(m => { m.className = 'rg-mole'; m.onclick = null; }); const p = Math.max(0, pts); award(p, `時間到！得到 +${p} 分`); }, DUR);
  }

  /* 4. 彈弓砸塔 */
  /* 彈弓砸塔 core with levels: clear every star → next level (more towers, taller, shields, hidden stars) while time remains.
     opt: { seconds, alive(), onScore(total), onTick(leftFraction), onEnd(total, msg) }. Returns stop(). */
  function slingTowers(cv, opt) {
    const W = 760, H = 400, GY = 356, G = 0.32, AX = 118, AY = 270, MAXPULL = 95, SR = 13, DUR = (opt.seconds || 60) * 1000;
    const ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    const shuffleA = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    let bodies = [], level = 0, totalStars = 0, starsHit = 0;
    let stones = 0, stone = null, drag = false, score = 0, ended = false, t0 = Date.now(), parts = [], floats = [], idleSince = 0, banner = null, run = true, raf;
    const add = (x, y, w, h, type) => bodies.push({ x, y, w, h, type, state: 'static', vx: 0, vy: 0, rot: 0, vr: 0, hit: false });
    const ready = () => ({ x: AX, y: AY, vx: 0, vy: 0, fly: false, t: 0 });
    function build(lv) {
      bodies = [];
      const nT = lv === 1 ? rnd(2, 3) : lv === 2 ? 3 : lv <= 4 ? rnd(3, 4) : 4;
      const slots = nT === 4 ? [400, 490, 580, 670] : shuffleA([430, 535, 640]).slice(0, nT).sort((a, b) => a - b);
      const minF = lv === 1 ? 1 : lv === 2 ? 2 : lv <= 4 ? 2 : 3, maxF = lv === 1 ? 3 : lv === 2 ? 3 : 4;
      const hiddenAt = lv >= 3 ? rnd(0, slots.length - 1) : -1;
      slots.forEach((cx, ti) => {
        const floors = rnd(minF, maxF), ph = floors >= 4 ? 44 : 52, half = nT === 4 ? 36 : 44;
        let base = GY;
        for (let l = 0; l < floors; l++) { add(cx - half + 6, base - ph, 12, ph, 'wood'); add(cx + half - 18, base - ph, 12, ph, 'wood'); add(cx - half, base - ph - 12, half * 2, 12, 'wood'); base -= ph + 12; }
        if (ti === hiddenAt) add(cx - 14, GY - 28, 28, 28, 'star');            // star hidden inside the bottom floor
        else if (Math.random() < .4 + lv * .1) add(cx - 13, GY - 26, 26, 26, 'crate');
        add(cx - 14, base - 28, 28, 28, 'star');
      });
      if (lv >= 2) {                                                            // crate wall shielding the first tower
        const n = Math.min(lv - 1, 3), x = slots[0] - 78;
        for (let i = 0; i < n; i++) add(x, GY - 30 * (i + 1), 30, 30, 'crate');
      }
      if (lv >= 4) { const x = slots[slots.length - 1] + 48; if (x < W - 40) { add(x, GY - 70, 12, 70, 'wood'); add(x - 10, GY - 82, 32, 12, 'wood'); add(x - 8, GY - 110, 28, 28, 'star'); } }
      totalStars += bodies.filter(b => b.type === 'star').length;
      stones = 3 + (lv >= 3 ? 1 : 0); stone = ready(); stones--; idleSince = performance.now();
    }
    function nextLevel() {
      level++; build(level);
      banner = { t: 0, txt: level === 1 ? '第 1 關' : `LEVEL ${level}！`, sub: level === 1 ? '打下所有星星就能進下一關' : '更多木塔、更難打！' };
    }
    nextLevel();
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
    const pd = e => { if (ended || !stone || stone.fly) return; const p = pos(e); if (Math.hypot(p.x - stone.x, p.y - stone.y) < 48) { drag = true; try { cv.setPointerCapture(e.pointerId); } catch (_) { } } };
    const pm = e => { if (!drag) return; const p = pos(e); let dx = p.x - AX, dy = p.y - AY; const d = Math.hypot(dx, dy); if (d > MAXPULL) { dx *= MAXPULL / d; dy *= MAXPULL / d; } if (dx > 10) dx = 10; stone.x = AX + dx; stone.y = AY + dy; };
    const release = () => { if (!drag) return; drag = false; const dx = AX - stone.x, dy = AY - stone.y; if (Math.hypot(dx, dy) < 12) { stone.x = AX; stone.y = AY; return; } stone.vx = dx * 0.19; stone.vy = dy * 0.19; stone.fly = true; };
    cv.addEventListener('pointerdown', pd); cv.addEventListener('pointermove', pm); cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
    cv.style.touchAction = 'none';
    const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    const gain = (n, x, y) => { score += n; floats.push({ x, y, t: 0, txt: '+' + n }); opt.onScore && opt.onScore(score); };
    function popStar(b) { if (b.state === 'gone') return; b.state = 'gone'; starsHit++; gain(20, b.x + b.w / 2, b.y); for (let i = 0; i < 14; i++) { const a = Math.random() * Math.PI * 2, s = 1 + Math.random() * 3; parts.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, t: 0 }); } }
    function knock(b, vx, vy) { if (b.type === 'star') { popStar(b); return; } b.state = 'fly'; b.vx = vx; b.vy = vy; b.vr = (Math.random() - .5) * .2; if (!b.hit) { b.hit = true; gain(1, b.x + b.w / 2, b.y); } }
    function supported(b) { if (b.y + b.h >= GY - 0.5) return true; return bodies.some(o => o !== b && (o.state === 'static' || o.state === 'rest') && Math.abs(o.y - (b.y + b.h)) <= 2.5 && Math.min(b.x + b.w, o.x + o.w) - Math.max(b.x, o.x) > 3); }
    let last = performance.now();
    function step(k) {
      if (banner) return;
      if (stone && stone.fly) {
        stone.t += k; stone.vy += G * k; stone.x += stone.vx * k; stone.y += stone.vy * k;
        if (stone.y + SR > GY) { stone.y = GY - SR; stone.vy *= -0.35; stone.vx *= 0.75; }
        for (const b of bodies) {
          if (b.state !== 'static') continue;
          const nx = Math.max(b.x, Math.min(stone.x, b.x + b.w)), ny = Math.max(b.y, Math.min(stone.y, b.y + b.h));
          if (Math.hypot(stone.x - nx, stone.y - ny) < SR) { const sp = Math.hypot(stone.vx, stone.vy); if (sp > 1.5) { knock(b, stone.vx * 0.55, stone.vy * 0.4 - 1); stone.vx *= 0.35; stone.vy *= 0.5; } else { stone.vx *= -0.3; } }
        }
        const slow = Math.hypot(stone.vx, stone.vy) < 0.35 && stone.y >= GY - SR - 1;
        if (slow || stone.x > W + 60 || stone.x < -60 || stone.t > 420) { stone = null; idleSince = performance.now(); }
      }
      for (const b of bodies) {
        if (b.state === 'static' && !supported(b)) { b.state = 'fly'; b.vx = (Math.random() - .5) * .6; b.vy = 0; b.vr = (Math.random() - .5) * .08; }
        if (b.state !== 'fly') continue;
        b.vy += G * k; b.x += b.vx * k; b.y += b.vy * k; b.rot += b.vr * k;
        for (const o of bodies) { if (o === b || o.state !== 'static') continue; if (overlap(b, o) && Math.hypot(b.vx, b.vy) > 3.2) { knock(o, b.vx * 0.5, b.vy * 0.3 - 0.3); b.vx *= 0.5; } }
        if (b.y + b.h >= GY) {
          if (b.type === 'star') { popStar(b); continue; }
          b.y = GY - b.h; b.vy *= -0.25; b.vx *= 0.7; b.vr *= 0.6;
          if (Math.abs(b.vy) < 0.8 && Math.abs(b.vx) < 0.3) { b.state = 'rest'; b.vy = 0; b.vx = 0; b.vr = 0; }
        }
        if (b.type === 'star' && b.state === 'fly' && b.vy > 4) popStar(b);
        if (b.x > W + 80 || b.x < -80) b.state = 'gone';
      }
      const starsLeft = bodies.filter(b => b.type === 'star' && b.state !== 'gone').length;
      const moving = bodies.some(b => b.state === 'fly');
      if (ended) return;
      if (starsLeft === 0 && !moving) {
        const left = stones + (stone && !stone.fly ? 1 : 0);
        gain(30 + 10 * left, W / 2, 90);                                     // level clear bonus + unused stones
        if (Date.now() - t0 < DUR - 3000) nextLevel(); else finish('全部打下！');
      } else if (!stone && !moving && performance.now() - idleSince > 700) { if (stones > 0) { stones--; stone = ready(); } else finish('石頭用完了！'); }
    }
    function finish(why) {
      if (ended) return; ended = true;
      setTimeout(() => { stop(); opt.onEnd && opt.onEnd(score, `${why}闖到第 ${level} 關，星星 ${starsHit}/${totalStars}｜+${score} 分`); }, 700);
    }
    function star(x, y, r, rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fillStyle = '#f2b632'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#9a6a05'; ctx.stroke(); ctx.restore(); }
    function draw() {
      const sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#bfe4f2'); sky.addColorStop(1, '#eef8f2'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#cfe7cf'; ctx.beginPath(); ctx.ellipse(200, GY + 30, 330, 110, 0, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.ellipse(620, GY + 40, 300, 90, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#6b8f3a'; ctx.fillRect(0, GY, W, 6); ctx.fillStyle = '#8a6a43'; ctx.fillRect(0, GY + 6, W, H - GY - 6);
      if (drag) { let x = stone.x, y = stone.y, vx = (AX - stone.x) * 0.19, vy = (AY - stone.y) * 0.19; ctx.fillStyle = 'rgba(29,42,38,.45)'; for (let i = 0; i < 40; i++) { vy += G; x += vx; y += vy; if (i % 3 === 0) { ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill(); } if (y > GY) break; } }
      ctx.lineCap = 'round'; ctx.strokeStyle = '#6d4521'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(AX, GY); ctx.lineTo(AX, AY + 38); ctx.stroke();
      ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(AX, AY + 40); ctx.lineTo(AX + 14, AY - 6); ctx.stroke();
      if (stone && !stone.fly) { ctx.strokeStyle = '#3b2412'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(AX + 14, AY - 4); ctx.lineTo(stone.x, stone.y); ctx.stroke(); }
      for (const b of bodies) {
        if (b.state === 'gone') continue;
        ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.rotate(b.rot);
        if (b.type === 'star') { ctx.restore(); star(b.x + b.w / 2, b.y + b.h / 2, 15, b.rot); continue; }
        ctx.fillStyle = b.type === 'crate' ? '#c9925a' : '#d8a86a'; ctx.strokeStyle = '#7a4d22'; ctx.lineWidth = 2;
        ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
        if (b.type === 'crate') { ctx.beginPath(); ctx.moveTo(-b.w / 2, -b.h / 2); ctx.lineTo(b.w / 2, b.h / 2); ctx.moveTo(b.w / 2, -b.h / 2); ctx.lineTo(-b.w / 2, b.h / 2); ctx.stroke(); }
        ctx.restore();
      }
      if (stone) { ctx.fillStyle = '#6f7a80'; ctx.beginPath(); ctx.arc(stone.x, stone.y, SR, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#a9b4b9'; ctx.beginPath(); ctx.arc(stone.x - 4, stone.y - 4, 4.5, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = '#7d5129'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(AX, AY + 40); ctx.lineTo(AX - 14, AY - 8); ctx.stroke();
      if (stone && !stone.fly) { ctx.strokeStyle = '#3b2412'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(AX - 14, AY - 6); ctx.lineTo(stone.x, stone.y); ctx.stroke(); }
      for (let i = 0; i < stones; i++) { ctx.fillStyle = '#6f7a80'; ctx.beginPath(); ctx.arc(40 + i * 24, GY - 10, 9, 0, Math.PI * 2); ctx.fill(); }
      parts.forEach(p => { ctx.fillStyle = `rgba(242,182,50,${1 - p.t / 45})`; ctx.fillRect(p.x - 2, p.y - 2, 4, 4); });
      ctx.font = 'bold 22px Nunito, Arial'; ctx.textAlign = 'center';
      floats.forEach(f => { ctx.fillStyle = `rgba(29,42,38,${1 - f.t / 50})`; ctx.fillText(f.txt, f.x, f.y); });
      ctx.textAlign = 'left'; ctx.fillStyle = '#1d2a26'; ctx.font = 'bold 20px Nunito, Arial'; ctx.fillText(`第 ${level} 關　分數 ${score}`, 16, 30);
      if (stone && !stone.fly && !drag && !ended && !banner) { ctx.font = 'bold 16px Nunito, "Microsoft JhengHei", Arial'; ctx.fillStyle = '#0f5747'; ctx.fillText('← 按住石頭往後拉', AX + 24, AY - 34); }
      if (banner) {
        const a = Math.min(1, banner.t / 15, (90 - banner.t) / 15);
        ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = 'rgba(15,87,71,.88)'; ctx.fillRect(W / 2 - 200, 120, 400, 96);
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 38px Nunito, "Microsoft JhengHei", Arial'; ctx.fillText(banner.txt, W / 2, 165);
        ctx.font = 'bold 18px Nunito, "Microsoft JhengHei", Arial'; ctx.fillText(banner.sub, W / 2, 198); ctx.globalAlpha = 1; ctx.textAlign = 'left';
      }
    }
    function loop(now) {
      if (!run) return;
      if (opt.alive && !opt.alive()) return stop();
      const k = Math.min(2.5, (now - last) / 16.67); last = now;
      if (banner) { banner.t += k; if (banner.t > 90) { banner = null; idleSince = performance.now(); } }
      for (let i = 0; i < 3; i++) step(k / 3);
      parts.forEach(p => { p.t += k; p.vy += 0.1 * k; p.x += p.vx * k; p.y += p.vy * k; }); parts = parts.filter(p => p.t < 45);
      floats.forEach(f => { f.t += k; f.y -= 0.6 * k; }); floats = floats.filter(f => f.t < 50);
      draw();
      const left = Math.max(0, 1 - (Date.now() - t0) / DUR); opt.onTick && opt.onTick(left);
      if (left <= 0 && !ended) finish('時間到！');
      raf = requestAnimationFrame(loop);
    }
    function stop() { run = false; cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', pd); cv.removeEventListener('pointermove', pm); cv.removeEventListener('pointerup', release); cv.removeEventListener('pointercancel', release); }
    raf = requestAnimationFrame(loop);
    return stop;
  }
  function gameSling() {
    arena.innerHTML = `<h3 id="rg-title">彈弓砸塔</h3><p>按住石頭往後拉、放開發射，打下所有星星！全部打下就進下一關（木塔更多、更難）。60 秒</p><div class="rg-timer"><i id="rg-tbar"></i></div><div class="rg-sling"><canvas id="rg-cv"></canvas></div><div class="rg-result" id="rg-result"></div>`;
    const token = ++TOKEN;
    slingTowers(q('#rg-cv'), { seconds: 60, alive: () => token === TOKEN, onTick: l => { const tb = q('#rg-tbar'); if (tb) tb.style.width = (l * 100) + '%'; }, onEnd: (score, msg) => { if (token === TOKEN) award(score, msg); } });
  }

  // ---------- automatic correct-answer detection ----------
  const fbState = new WeakMap(); // element -> {armed, sig, timer}
  function evalFeedback(el) {
    const st = fbState.get(el) || { armed: true, sig: '' }; fbState.set(el, st);
    clearTimeout(st.timer);
    st.timer = setTimeout(() => {
      const cl = el.classList, okNow = cl.contains('ok') && !cl.contains('hidden') && !el.hidden && el.isConnected;
      if (!okNow) { st.armed = true; return; }
      const sig = el.textContent.replace(/\s+/g, ' ').trim();
      if (sig && (st.armed || sig !== st.sig)) { st.armed = false; st.sig = sig; correct(); }
    }, 60);
  }
  function inspect(el, oldClass) {
    if (!(el instanceof Element) || (overlay && overlay.contains(el)) || (badge && badge.contains(el))) return;
    const cl = el.classList;
    if (cl.contains('feedback')) return evalFeedback(el);           // pattern 1: .feedback.ok
    if (cl.contains('q') && cl.contains('right') && !/\bright\b/.test(oldClass)) return correct();   // pattern 2: comma page
    if (cl.contains('option-btn') && cl.contains('correct') && !/\bcorrect\b/.test(oldClass)) {   // pattern 3: AWL
      setTimeout(() => { if (!document.querySelector('.option-btn.incorrect')) correct(); }, 0);
    }
  }

  // ---------- generic detection for any quiz page (counts once per click/keypress) ----------
  const GOOD_CLS = /^(correct|right|is-correct|is-right|answer-correct|correct-answer|ok|success|good|pass|passed)$/i;
  const BAD_CLS = /^(wrong|incorrect|is-wrong|is-incorrect|answer-wrong|wrong-answer|error|bad|fail|failed|miss|missed)$/i;
  const GOOD_TXT = /(✓|✔|✅|⭕|🎉|\bcorrect\b|\bright!|\bgreat\b|well done|excellent|perfect|nice|答對|正確|太棒|好棒|很棒|厲害)/i;
  const BAD_TXT = /(✗|✘|❌|✖|incorrect|not correct|\bwrong\b|不正確|不對|答錯|錯誤|錯了|再試|try again|正確答案|correct answer|answer is|參考答案)/i;
  let gest = 0, gestAt = 0, pend = null;
  ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, e => {
    const t = e.target; if ((overlay && overlay.contains(t)) || (badge && badge.contains(t)) || (t && t.closest && t.closest('#tt-ov'))) return;
    gest++; gestAt = Date.now();
  }, true));
  function signal(good, bad) {
    if (!gestAt || Date.now() - gestAt > 2500 || (!good && !bad)) return;
    if (!pend || pend.g !== gest) pend = { g: gest, at: gestAt, good: 0, bad: 0, done: false, timer: 0 };
    const p = pend; if (p.done) return;
    p.good += good; p.bad += bad; clearTimeout(p.timer);
    p.timer = setTimeout(() => { p.done = true; if (p.good && !p.bad && lastHit < p.at) correct(); }, 450);
  }
  const ours = el => !el || (overlay && overlay.contains(el)) || (badge && badge.contains(el)) || !!(el.closest && el.closest('#tt-ov'));
  const txtScore = (t) => { t = (t || '').replace(/\s+/g, ' ').trim(); if (!t || t.length > 160) return [0, 0]; const b = BAD_TXT.test(t); return [!b && GOOD_TXT.test(t) ? 1 : 0, b ? 1 : 0]; };
  function generic(m) {
    if (!gestAt || Date.now() - gestAt > 2500) return;
    if (m.type === 'attributes') {
      const el = m.target; if (!(el instanceof Element) || ours(el)) return;
      if (m.attributeName === 'class') {
        const old = new Set((m.oldValue || '').split(/\s+/)); let g = 0, b = 0;
        el.classList.forEach(c => { if (old.has(c)) return; if (GOOD_CLS.test(c)) g = 1; if (BAD_CLS.test(c)) b = 1; });
        if (g || b) signal(g, b);
        if (g || (m.oldValue && /\bhidden\b/.test(m.oldValue) && !el.classList.contains('hidden'))) { const [tg, tb] = txtScore(el.textContent); signal(tg, tb); }
      } else if (m.attributeName === 'hidden' && !el.hidden) { const [tg, tb] = txtScore(el.textContent); signal(tg, tb); }
    } else if (m.type === 'childList') {
      const host = m.target.nodeType === 1 ? m.target : m.target.parentElement; if (ours(host)) return;
      m.addedNodes.forEach(n => {
        if (n.nodeType === 3) { const [g, b] = txtScore(n.textContent); signal(g, b); return; }
        if (n.nodeType !== 1 || ours(n)) return;
        let g = 0, b = 0;
        [n, ...n.querySelectorAll('[class]')].slice(0, 60).forEach(e => e.classList && e.classList.forEach(c => { if (GOOD_CLS.test(c)) g = 1; if (BAD_CLS.test(c)) b = 1; }));
        const [tg, tb] = txtScore(n.textContent); signal(g || tg, b || tb);
      });
      if (m.addedNodes.length && host) { const [g, b] = txtScore(host.textContent); signal(g, b); }
    } else if (m.type === 'characterData') {
      const host = m.target.parentElement; if (ours(host)) return; const [g, b] = txtScore(host && host.textContent); signal(g, b);
    }
  }
  function start() {
    mount();
    document.querySelectorAll('.feedback').forEach(el => fbState.set(el, { armed: !el.classList.contains('ok'), sig: el.textContent.replace(/\s+/g, ' ').trim() }));
    const mo = new MutationObserver(list => {
      for (const m of list) {
        try { generic(m); } catch (_) { }
        if (m.type === 'attributes') inspect(m.target, m.oldValue || '');
        else {
          const t = m.target.nodeType === 1 ? m.target : m.target.parentElement;
          const fb = t && t.closest && t.closest('.feedback');
          if (fb && fbState.has(fb)) evalFeedback(fb);
        }
      }
    });
    mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden'], attributeOldValue: true, childList: true, characterData: true });
  }
  window.RewardGames = { correct, open: () => { mount(); picker(); }, reward: msg => { mount(); tickets++; renderBadge(); picker(msg); }, get count() { return count; } };
  document.addEventListener('reward-correct', correct);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
