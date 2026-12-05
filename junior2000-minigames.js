/* 國中2000字 reward mini-games: every 5 correct answers -> one 60-second game.
   Games rotate: 打地鼠 → 小精靈 → 恐龍射擊 → 恐龍跳躍 → 射擊 → 魔法貓咪.
   Usage: J2KGames.after(correctCount, continueFn)  (calls continueFn right away if no game is due) */
(function () {
  const GAME_SECONDS = 60, EVERY = 5;
  const rewarded = new Set();
  let nextGame = 0;
  try { nextGame = Number(localStorage.getItem("j2k-next-game") || 0) || 0; } catch (e) {}

  const css = `
.j2k-ov{position:fixed;inset:0;background:rgba(15,23,42,.72);z-index:9999;display:flex;align-items:center;justify-content:center;padding:12px;font-family:Arial,"Noto Sans TC","Microsoft JhengHei",sans-serif}
.j2k-box{background:#fff;border-radius:18px;max-width:520px;width:100%;max-height:96vh;overflow:auto;padding:16px;box-shadow:0 20px 60px rgba(0,0,0,.35)}
.j2k-top{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:18px;font-weight:800;color:#0f766e}
.j2k-top span{background:#f0fdfa;border-radius:999px;padding:4px 12px;font-size:16px;color:#115e59}
.j2k-bar{height:8px;background:#e5e7eb;border-radius:999px;overflow:hidden;margin:10px 0}
.j2k-bar i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#14b8a6,#f59e0b);transition:width 1s linear}
.j2k-stage{position:relative;min-height:300px;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.j2k-help{color:#64748b;font-size:14px;text-align:center;margin:8px 0}
.j2k-actions{display:flex;justify-content:center;gap:10px;margin-top:6px}
.j2k-btn{border:0;border-radius:10px;padding:10px 16px;font-size:16px;font-weight:700;cursor:pointer;background:#e5e7eb}
.j2k-btn.go{background:#0f766e;color:#fff}
.j2k-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;max-width:330px;margin:auto}
.j2k-hole{aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 50% 70%,#78350f 0 38%,#a16207 39% 100%);border:0;font-size:44px;cursor:pointer;display:flex;align-items:center;justify-content:center}
.j2k-cell{aspect-ratio:1;border-radius:12px;border:3px solid #99f6e4;background:#f0fdfa;font-size:46px;font-weight:900;cursor:pointer;color:#0f766e}
.j2k-cell.o{color:#ea580c}
.j2k-msg{text-align:center;font-weight:800;color:#0f766e;min-height:24px;margin:6px 0}
.j2k-card{position:absolute;top:60px;width:28%;height:150px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:40px;font-weight:900;cursor:pointer;transition:left .28s ease;box-shadow:0 6px 14px rgba(0,0,0,.18)}
.j2k-card.up{background:#fff;border:3px solid #14b8a6;color:#0f766e}
.j2k-card.down{background:repeating-linear-gradient(45deg,#0f766e 0 10px,#14b8a6 10px 20px);border:3px solid #115e59;color:transparent}
.j2k-card.win{background:#fef3c7;border-color:#f59e0b;color:#b45309}
.j2k-shoot{height:320px;border-radius:14px;background:linear-gradient(#e0f2fe,#f0fdfa);overflow:hidden;cursor:crosshair}
.j2k-target{position:absolute;font-size:40px;line-height:1;cursor:crosshair}
.j2k-pad{display:grid;grid-template-columns:repeat(3,56px);gap:6px;justify-content:center;margin-top:8px}
.j2k-pad button{height:48px;border:0;border-radius:10px;background:#ccfbf1;font-size:22px;font-weight:900;color:#115e59}
.j2k-final{text-align:center;padding:30px 10px}
.j2k-final b{display:block;font-size:56px;color:#f59e0b}`;
  function addCss() { if (document.getElementById("j2k-css")) return; const s = document.createElement("style"); s.id = "j2k-css"; s.textContent = css; document.head.appendChild(s); }
  const rand = n => Math.floor(Math.random() * n);

  // ---------------- games ----------------
  function whack(stage, api) {
    api.help("地鼠冒出來就點牠！🐹 +1。小心炸彈 💣：只有 3 條命，點到 3 次炸彈就回到測驗！"); let lives = 3; api.hearts(lives, 3);
    const g = document.createElement("div"); g.className = "j2k-grid"; stage.appendChild(g);
    const holes = [...Array(9)].map(() => { const b = document.createElement("button"); b.className = "j2k-hole"; b.type = "button"; g.appendChild(b); return b; });
    const up = new Map();
    holes.forEach((b, i) => b.addEventListener("pointerdown", () => {
      const v = up.get(i); if (!v) return;
      up.delete(i); b.textContent = v === "bomb" ? "💥" : "⭐"; if (v === "bomb") { lives--; api.hearts(lives, 3); if (lives <= 0) { setTimeout(() => api.over(), 500); return; } } else api.add(1);
      setTimeout(() => { if (!up.has(i)) b.textContent = ""; }, 250);
    }));
    let speed = 900;
    const spawn = () => {
      const free = holes.map((_, i) => i).filter(i => !up.has(i)); if (!free.length) return;
      const i = free[rand(free.length)], kind = Math.random() < .15 ? "bomb" : "mole";
      up.set(i, kind); holes[i].textContent = kind === "bomb" ? "💣" : "🐹";
      setTimeout(() => { if (up.get(i) === kind) { up.delete(i); holes[i].textContent = ""; } }, speed);
      speed = Math.max(550, speed - 8);
    };
    const t = setInterval(spawn, 600);
    return () => clearInterval(t);
  }

  /* 小精靈 Pac-Man core: canvas 760x400, 25x13 maze. Arrow keys / WASD, swipe on the canvas, or the returned stop.dir(dx,dy) for on-screen buttons.
     Dot +1, power pellet +5 (ghosts turn blue 5 s, eat them +10), caught −caughtPenalty. LEVEL UP every 10 s: one more ghost joins, ghosts get faster and smarter.
     opt: { pointScale, levelSeconds, caughtPenalty, alive(), onPoint(n) }. Returns stop() with stop.dir. */
  function pacmanCore(cv, opt) {
    const W = 760, H = 400, PM = opt.pointScale || 1, LV = opt.levelSeconds || 10, PEN = opt.caughtPenalty == null ? 10 : opt.caughtPenalty;
    const ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const LIVES = opt.lives || 0; let lives = LIVES, over = false;
    function loseLife() { if (!LIVES || over) return false; lives--; if (lives > 0) return false; over = true; setTimeout(() => { stop(); opt.onGameOver && opt.onGameOver(); }, 700); return true; }
    function drawLives(y) {
      if (!LIVES) return;
      ctx.save(); ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.font = '22px serif'; ctx.fillText('❤️'.repeat(Math.max(0, lives)) + '🤍'.repeat(LIVES - Math.max(0, lives)), W - 12, y);
      if (over) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, W, H); ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 48px Arial,"Noto Sans TC",sans-serif'; ctx.fillText('GAME OVER', W / 2, H / 2 - 16); ctx.font = 'bold 20px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(`${LIVES} 條命用完了，回到題目！`, W / 2, H / 2 + 24); }
      ctx.restore();
    }
    const MAP = [
      '#########################',
      '#o..........#..........o#',
      '#.###.#####.#.#####.###.#',
      '#.......................#',
      '#.###.#.#########.#.###.#',
      '#.....#.....#.....#.....#',
      '###.#.#####.G.#####.#.###',
      '#...#.......#.......#...#',
      '#.#####.###.#.###.#####.#',
      '#.......................#',
      '#.###.#####.#.#####.###.#',
      '#o..........#..........o#',
      '#########################'];
    const ROWS = MAP.length, COLS = MAP[0].length, CS = 30, OX = (W - COLS * CS) / 2, OY = (H - ROWS * CS) / 2;
    const HOME = { x: 12, y: 6 }, START = { x: 12, y: 9 };
    const COLORS = ['#f87171', '#f472b6', '#22d3ee', '#fb923c', '#a78bfa', '#4ade80', '#facc15', '#e879f9'];
    const wall = (x, y) => y < 0 || y >= ROWS || x < 0 || x >= COLS || MAP[y][x] === '#';
    let dots, power;
    const refill = () => { dots = new Set(); power = new Set(); MAP.forEach((r, y) => [...r].forEach((c, x) => { if (c === '.') dots.add(x + ',' + y); if (c === 'o') power.add(x + ',' + y); })); dots.delete(START.x + ',' + START.y); };
    refill();
    const pac = { x: START.x, y: START.y, dx: 0, dy: 0, p: 0, nx: -1, ny: 0, face: Math.PI, inv: 0 };
    let ghosts = [], parts = [], fright = 0, lvl = 1, banner = { t: 0, txt: 'LEVEL 1', sub: '每 10 秒多一隻鬼！' }, last = performance.now(), t0 = last, run = true, raf, AC = null, mouth = 0;
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { }
    const beep = (f, d, type, v) => { if (!AC) return; try { const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'square'; o.frequency.value = f; g.gain.value = v || .03; o.connect(g); g.connect(AC.destination); o.start(); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d); o.stop(AC.currentTime + d); } catch (_) { } };
    const addGhost = () => ghosts.push({ x: HOME.x, y: HOME.y, dx: 0, dy: 0, p: 0, c: COLORS[ghosts.length % COLORS.length], appear: 1.2, eaten: false });
    addGhost(); addGhost();
    const want = () => 1 + lvl;                                    // LEVEL 1 = 2 ghosts, +1 each level (max 8)
    const setDir = (x, y) => { if (over) return; pac.nx = x; pac.ny = y; if (pac.dx === -x && pac.dy === -y && (x || y)) { pac.x += pac.dx; pac.y += pac.dy; pac.dx = x; pac.dy = y; pac.p = 1 - pac.p; } };
    const key = e => { const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0] }[e.key]; if (m) { e.preventDefault(); setDir(m[0], m[1]); } };
    window.addEventListener('keydown', key);
    let sw = null;
    const pd = e => { e.preventDefault(); sw = { x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (_) { } };
    const pm = e => { if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; if (Math.abs(dx) + Math.abs(dy) < 18) return; Math.abs(dx) > Math.abs(dy) ? setDir(Math.sign(dx), 0) : setDir(0, Math.sign(dy)); sw = { x: e.clientX, y: e.clientY }; };
    const pu = () => { sw = null; };
    cv.addEventListener('pointerdown', pd); cv.addEventListener('pointermove', pm); cv.addEventListener('pointerup', pu); cv.addEventListener('pointercancel', pu);
    cv.style.touchAction = 'none';
    const pts = n => { opt.onPoint && opt.onPoint(n * PM); };
    const float = (x, y, txt, c) => parts.push({ x, y, txt, c: c || '#fde047', life: 1 });
    // move an actor along the grid; onTile(a) is called on each tile arrival to choose the next direction
    function move(a, speed, dt, onTile) {
      if (!a.dx && !a.dy) { onTile(a); if (!a.dx && !a.dy) return; }
      a.p += speed * dt;
      while (a.p >= 1) { a.x += a.dx; a.y += a.dy; a.p -= 1; onTile(a); if (!a.dx && !a.dy) { a.p = 0; break; } }
    }
    function pacTile(a) {
      const k = a.x + ',' + a.y;
      if (dots.delete(k)) { pts(1); if (Math.random() < .5) beep(520, .04, 'square', .02); }
      if (power.delete(k)) { pts(5); fright = Math.max(2.5, 6 - lvl * .4); beep(300, .25, 'sawtooth', .04); float(OX + a.x * CS + 15, OY + a.y * CS, '+' + 5 * PM); }
      if (!dots.size && !power.size) { refill(); pts(20); banner = { t: 0, txt: '全部吃光！+' + 20 * PM, sub: '豆子重新出現' }; }
      if ((a.nx || a.ny) && !wall(a.x + a.nx, a.y + a.ny)) { a.dx = a.nx; a.dy = a.ny; }
      else if (wall(a.x + a.dx, a.y + a.dy)) { a.dx = 0; a.dy = 0; }
      if (a.dx || a.dy) a.face = Math.atan2(a.dy, a.dx);
    }
    function ghostTile(g) {
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([x, y]) => !wall(g.x + x, g.y + y));
      let opts = dirs.filter(([x, y]) => !(x === -g.dx && y === -g.dy)); if (!opts.length) opts = dirs;
      const tx = g.eaten ? HOME.x : pac.x, ty = g.eaten ? HOME.y : pac.y, smart = g.eaten ? 1 : Math.min(.8, .3 + lvl * .08);
      let pick = opts[Math.floor(Math.random() * opts.length)];
      if (Math.random() < smart) {
        const d = ([x, y]) => Math.abs(g.x + x - tx) + Math.abs(g.y + y - ty);
        pick = opts.slice().sort((a, b) => (fright > 0 && !g.eaten ? d(b) - d(a) : d(a) - d(b)))[0];
      }
      g.dx = pick[0]; g.dy = pick[1];
      if (g.eaten && g.x === HOME.x && g.y === HOME.y) { g.eaten = false; g.appear = .8; }
    }
    const fx = a => OX + (a.x + a.dx * a.p) * CS + CS / 2, fy = a => OY + (a.y + a.dy * a.p) * CS + CS / 2;
    function loop(now) {
      if (!run) return;
      if (opt.alive && !opt.alive()) return stop();
      const dt = over ? 0 : Math.min(.05, (now - last) / 1000); last = now;
      const t = (now - t0) / 1000, nl = 1 + Math.floor(t / LV);
      if (nl > lvl) { lvl = nl; banner = { t: 0, txt: `LEVEL ${lvl}！`, sub: ghosts.length < 8 ? '又來一隻鬼！鬼也變快了！' : '鬼變得更快、更聰明！' }; beep(880, .12, 'square', .05); setTimeout(() => beep(1175, .15, 'square', .05), 120); }
      while (ghosts.length < Math.min(8, want())) addGhost();
      fright = Math.max(0, fright - dt); pac.inv = Math.max(0, pac.inv - dt); mouth += dt * 12;
      move(pac, 6.5, dt, pacTile);
      const gs = 3.6 + (lvl - 1) * .38;
      ghosts.forEach(g => { if (g.appear > 0) { g.appear -= dt; return; } move(g, g.eaten ? 9 : fright > 0 ? gs * .6 : gs, dt, ghostTile); });
      ghosts.forEach(g => {
        if (g.appear > 0 || g.eaten || Math.hypot(fx(g) - fx(pac), fy(g) - fy(pac)) > CS * .6) return;
        if (fright > 0) { g.eaten = true; pts(10); beep(900, .15, 'square', .05); float(fx(g), fy(g) - 10, '+' + 10 * PM); }
        else if (!pac.inv) {
          if (PEN) pts(-PEN); beep(140, .4, 'sawtooth', .06); float(fx(pac), fy(pac) - 14, PEN ? `被抓到了！−${PEN * PM}` : '被抓到了！', '#f87171');
          loseLife();
          Object.assign(pac, { x: START.x, y: START.y, dx: 0, dy: 0, p: 0, nx: 0, ny: 0, inv: 2 });
        }
      });
      parts.forEach(p => { p.y -= 30 * dt; p.life -= dt; }); parts = parts.filter(p => p.life > 0);
      if (banner) { banner.t += dt; if (banner.t > 1.8) banner = null; }
      // draw
      ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#1e40af'; ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 2;
      MAP.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') { ctx.fillRect(OX + x * CS + 2, OY + y * CS + 2, CS - 4, CS - 4); } }));
      ctx.fillStyle = '#fde68a'; dots.forEach(k => { const [x, y] = k.split(',').map(Number); ctx.beginPath(); ctx.arc(OX + x * CS + CS / 2, OY + y * CS + CS / 2, 3, 0, 7); ctx.fill(); });
      if (Math.floor(now / 200) % 2) power.forEach(k => { const [x, y] = k.split(',').map(Number); ctx.beginPath(); ctx.arc(OX + x * CS + CS / 2, OY + y * CS + CS / 2, 8, 0, 7); ctx.fill(); });
      ghosts.forEach(g => {
        const x = fx(g), y = fy(g), r = CS * .42;
        ctx.globalAlpha = g.appear > 0 ? .35 + .3 * Math.sin(now / 60) : 1;
        if (!g.eaten) {
          ctx.fillStyle = fright > 0 ? (fright < 1.5 && Math.floor(now / 150) % 2 ? '#f8fafc' : '#2563eb') : g.c;
          ctx.beginPath(); ctx.arc(x, y - 2, r, Math.PI, 0); ctx.lineTo(x + r, y + r);
          for (let i = 0; i < 4; i++) ctx.lineTo(x + r - (i + .5) * r / 2, y + r - (i % 2 ? 0 : 5));
          ctx.lineTo(x - r, y + r); ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 5, y - 4, 4, 0, 7); ctx.arc(x + 5, y - 4, 4, 0, 7); ctx.fill();
        ctx.fillStyle = '#1e3a8a'; ctx.beginPath(); ctx.arc(x - 5 + g.dx * 2, y - 4 + g.dy * 2, 2, 0, 7); ctx.arc(x + 5 + g.dx * 2, y - 4 + g.dy * 2, 2, 0, 7); ctx.fill();
        ctx.globalAlpha = 1;
      });
      if (!pac.inv || Math.floor(now / 120) % 2) {
        const m = (Math.sin(mouth) + 1) * .14 + .02, x = fx(pac), y = fy(pac);
        ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, CS * .44, pac.face + m * Math.PI, pac.face - m * Math.PI + 2 * Math.PI); ctx.closePath(); ctx.fill();
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      parts.forEach(p => { ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c; ctx.font = 'bold 20px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(p.txt, p.x, p.y); ctx.globalAlpha = 1; });
      ctx.textAlign = 'left'; ctx.fillStyle = '#0b1020'; ctx.fillRect(OX + 4, OY + 2, 300, CS - 4);
      ctx.fillStyle = '#fde047'; ctx.font = 'bold 18px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(`LEVEL ${lvl}　👻×${ghosts.length}　下一級 ${Math.max(0, Math.ceil(lvl * LV - t))} 秒`, OX + 10, OY + CS / 2);
      if (banner) { ctx.textAlign = 'center'; ctx.globalAlpha = Math.max(0, Math.min(1, (1.8 - banner.t) / .4)); ctx.fillStyle = 'rgba(11,16,32,.8)'; ctx.fillRect(W / 2 - 220, 150, 440, 84); ctx.fillStyle = '#fde047'; ctx.font = 'bold 36px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(banner.txt, W / 2, 180); ctx.fillStyle = '#fff'; ctx.font = 'bold 18px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(banner.sub, W / 2, 214); ctx.globalAlpha = 1; }
      if (LIVES) { ctx.fillStyle = '#0b1020'; ctx.fillRect(W - 100, OY + 2, 92, CS - 4); }
      drawLives(OY + CS / 2);
      raf = requestAnimationFrame(loop);
    }
    function stop() { run = false; cancelAnimationFrame(raf); window.removeEventListener('keydown', key); ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((ev, i) => cv.removeEventListener(ev, [pd, pm, pu, pu][i])); try { if (AC && AC.state !== 'closed') AC.close().catch(() => { }); } catch (_) { } }
    stop.dir = setDir;
    raf = requestAnimationFrame(loop);
    return stop;
  }
  function pacman(stage, api) {
    api.help("用方向鍵、滑動螢幕或下方按鈕移動，吃豆子 +1，大力丸讓鬼變藍可以吃，只有 3 條命，被抓到 3 次就回到測驗。每 10 秒多一隻鬼！");
    const box = document.createElement("div"); box.style.cssText = "width:100%;max-width:760px;margin:0 auto;border-radius:12px;overflow:hidden";
    const cv = document.createElement("canvas"); cv.style.cssText = "display:block;width:100%;height:auto;aspect-ratio:760/400";
    box.appendChild(cv); stage.appendChild(box);
    const stopG = pacmanCore(cv, { pointScale: 1, caughtPenalty: 0, lives: 3, onGameOver: () => api.over(), onPoint: p => api.add(p) });
    const pad = document.createElement("div"); pad.className = "j2k-pad";
    [["", 0, 0], ["▲", 0, -1], ["", 0, 0], ["◀", -1, 0], ["▼", 0, 1], ["▶", 1, 0]].forEach(([t, x, y]) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = t; if (!t) b.style.visibility = "hidden";
      b.addEventListener("pointerdown", e => { e.preventDefault(); stopG.dir(x, y); }); pad.appendChild(b);
    });
    stage.appendChild(pad);
    return stopG;
  }

  /* 恐龍射擊 core: LEVEL UP every 10 s — more, faster, tougher dinosaurs and zig-zagging flying dragons. onHit(points) per kill. Returns stop(). */
  function dinoShooter(cv, opt) {
    const W = 760, H = 400, GROUND = 350, PM = opt.pointScale || 1, LV = opt.levelSeconds || 10;
    const ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const LIVES = opt.lives || 0; let lives = LIVES, over = false;
    function loseLife() { if (!LIVES || over) return false; lives--; if (lives > 0) return false; over = true; setTimeout(() => { stop(); opt.onGameOver && opt.onGameOver(); }, 700); return true; }
    function drawLives(y) {
      if (!LIVES) return;
      ctx.save(); ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.font = '22px serif'; ctx.fillText('❤️'.repeat(Math.max(0, lives)) + '🤍'.repeat(LIVES - Math.max(0, lives)), W - 12, y);
      if (over) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, W, H); ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 48px Arial,"Noto Sans TC",sans-serif'; ctx.fillText('GAME OVER', W / 2, H / 2 - 16); ctx.font = 'bold 20px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(`${LIVES} 條命用完了，回到題目！`, W / 2, H / 2 + 24); }
      ctx.restore();
    }
    let dinos = [], parts = [], shots = [], spawnT = .3, last = performance.now(), t0 = last, run = true, raf, AC = null, lvl = 1, banner = { t: 0, txt: 'LEVEL 1', sub: '每 10 秒升一級！' };
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { }
    const beep = (f, d, type, v) => { if (!AC) return; try { const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'square'; o.frequency.value = f; g.gain.value = v || .05; o.connect(g); g.connect(AC.destination); o.start(); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d); o.stop(AC.currentTime + d); } catch (_) { } };
    const TYPES = [
      { e: '🦖', size: 58, speed: 65, pts: 2, hp: 2 },
      { e: '🦕', size: 66, speed: 45, pts: 2, hp: 3 },
      { e: '🦖', size: 36, speed: 130, pts: 3, hp: 1 },
      { e: '🐊', size: 42, speed: 100, pts: 1, hp: 1 },
    ];
    function spawn() {
      const sp = 1 + (lvl - 1) * .1, hpUp = Math.floor((lvl - 1) / 2), flyP = lvl < 2 ? 0 : Math.min(.35, .05 + lvl * .05);   // gentle ramp per level
      if (Math.random() < flyP) {                                   // flying dragon: rapid up-and-down zig-zag
        const amp = Math.min(90, 40 + lvl * 6), lo = 40 + amp, hi = Math.max(lo, 290 - amp), hp = 1 + Math.floor((lvl - 1) / 3);
        dinos.push({ e: '🐉', size: 46, pts: 4 + lvl - 1, hp, maxhp: hp, x: W + 40, fly: true, baseY: lo + Math.random() * (hi - lo), amp, fr: 2 + Math.random() * .8 + lvl * .15, ph: Math.random() * 6.28, speed: 55 * sp, bob: 0, hit: 0 });
        return;
      }
      const t = TYPES[Math.random() < .15 + Math.min(.15, lvl * .03) ? 2 : Math.floor(Math.random() * 4)];
      const air = Math.random() < .2, hp = t.hp + hpUp;
      dinos.push({ e: t.e, size: t.size, pts: t.pts + lvl - 1, hp, maxhp: hp, x: W + 40, y: air ? 120 + Math.random() * 120 : GROUND - 4, air, speed: t.speed * sp, bob: Math.random() * 6, hit: 0 });
    }
    const drawY = d => d.fly ? d.baseY + Math.sin(d.ph) * d.amp : d.y + (d.air ? Math.sin(d.bob * .3) * 12 : -Math.abs(Math.sin(d.bob)) * 4);
    function shoot(px, py) {
      if (!run || over) return;
      shots.push({ x: px, y: py, t: 0 }); beep(880, .07);
      for (let i = dinos.length - 1; i >= 0; i--) {
        const d = dinos[i], dy = drawY(d);
        if (Math.hypot(px - d.x, py - (dy - d.size * .4)) < d.size * .62) {
          d.hp--; d.hit = .15;
          if (d.hp <= 0) {
            const p = d.pts * PM; dinos.splice(i, 1); beep(220, .25, 'sawtooth', .07); opt.onHit && opt.onHit(p);
            for (let k = 0; k < 14; k++) parts.push({ x: px, y: py, vx: (Math.random() - .5) * 400, vy: (Math.random() - .8) * 360, life: .7, c: ['#f97316', '#facc15', '#ef4444', '#84cc16'][k % 4] });
            parts.push({ x: d.x, y: dy - d.size, vx: 0, vy: -60, life: 1, txt: '+' + p });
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
      const dt = over ? 0 : Math.min(.05, (now - last) / 1000); last = now;
      const t = (now - t0) / 1000, nl = 1 + Math.floor(t / LV);
      if (nl > lvl) { lvl = nl; spawnT = 0; banner = { t: 0, txt: `LEVEL ${lvl}！`, sub: lvl === 2 ? '更多恐龍、更快！飛龍來了！' : '更多、更快、更耐打！' }; beep(880, .12, 'square', .05); setTimeout(() => beep(1175, .15, 'square', .05), 120); }
      spawnT -= dt;
      if (spawnT <= 0) { spawn(); if (lvl >= 4 && Math.random() < Math.min(.3, (lvl - 3) * .1)) spawn(); spawnT = (1.15 + Math.random() * .4) / (1 + (lvl - 1) * .12); }
      dinos.forEach(d => { d.x -= d.speed * dt; d.bob += dt * 10; if (d.fly) d.ph += d.fr * dt; d.hit = Math.max(0, d.hit - dt); });
      dinos = dinos.filter(d => { if (d.x < 70) { parts.push({ x: 150, y: drawY(d) - 50, vx: 0, vy: -50, life: 1, txt: LIVES ? '撞到城牆！−1 ❤️' : '逃走了!', c: '#dc2626' }); beep(120, .2, 'triangle', .08); loseLife(); return false; } return true; });
      parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; if (!p.txt) p.vy += 600 * dt; p.life -= dt; }); parts = parts.filter(p => p.life > 0);
      shots.forEach(s => s.t += dt); shots = shots.filter(s => s.t < .12);
      if (banner) { banner.t += dt; if (banner.t > 1.8) banner = null; }
      const sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#7dd3fc'); sky.addColorStop(1, '#e0f2fe'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(680, 60, 30, 0, 7); ctx.fill();
      ctx.fillStyle = '#a8a29e'; [[180, 220], [380, 190], [570, 230]].forEach(([x, h]) => { ctx.beginPath(); ctx.moveTo(x - 130, GROUND); ctx.lineTo(x, GROUND - h + 90); ctx.lineTo(x + 130, GROUND); ctx.fill(); });
      ctx.fillStyle = '#65a30d'; ctx.fillRect(0, GROUND, W, H - GROUND); ctx.fillStyle = '#4d7c0f'; ctx.fillRect(0, GROUND, W, 6);
      ctx.fillStyle = '#78716c'; ctx.fillRect(18, GROUND - 110, 48, 110); ctx.fillStyle = '#57534e'; for (let i = 0; i < 3; i++) ctx.fillRect(18 + i * 18, GROUND - 124, 12, 14);
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      dinos.forEach(d => {
        const dy = drawY(d);
        ctx.save(); ctx.translate(d.x, dy); ctx.globalAlpha = d.hit ? .5 : 1; ctx.font = `${d.size}px serif`; ctx.fillText(d.e, 0, 0); ctx.restore();
        if (d.maxhp > 1) { ctx.fillStyle = '#0003'; ctx.fillRect(d.x - 22, dy - d.size - 6, 44, 6); ctx.fillStyle = d.hp > d.maxhp / 2 ? '#22c55e' : '#f97316'; ctx.fillRect(d.x - 22, dy - d.size - 6, 44 * d.hp / d.maxhp, 6); }
      });
      shots.forEach(s => { ctx.strokeStyle = `rgba(239,68,68,${1 - s.t / .12})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(56, GROUND - 110); ctx.lineTo(s.x, s.y); ctx.stroke(); ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(s.x, s.y, 9, 0, 7); ctx.fill(); });
      parts.forEach(p => { ctx.globalAlpha = Math.max(0, Math.min(1, p.life)); if (p.txt) { ctx.fillStyle = p.c || '#1e3a8a'; ctx.font = 'bold 24px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(p.txt, p.x, p.y); } else { ctx.fillStyle = p.c; ctx.fillRect(p.x - 4, p.y - 4, 8, 8); } ctx.globalAlpha = 1; });
      ctx.textAlign = 'left'; ctx.fillStyle = '#7c3aed'; ctx.font = 'bold 22px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(`LEVEL ${lvl}`, 80, 30);
      ctx.fillStyle = '#334155'; ctx.font = 'bold 15px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(`下一級：${Math.max(0, Math.ceil(lvl * LV - t))} 秒`, 80, 52);
      if (banner) { ctx.textAlign = 'center'; ctx.globalAlpha = Math.max(0, Math.min(1, (1.8 - banner.t) / .4)); ctx.fillStyle = '#7c3aed'; ctx.font = 'bold 40px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(banner.txt, W / 2, 120); ctx.font = 'bold 18px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(banner.sub, W / 2, 150); ctx.globalAlpha = 1; }
      drawLives(26);
      raf = requestAnimationFrame(loop);
    }
    function stop() { run = false; cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', down); try { if (AC && AC.state !== 'closed') AC.close().catch(() => { }); } catch (_) { } }
    raf = requestAnimationFrame(loop);
    return stop;
  }
  function dino(stage, api) {
    api.help("點恐龍射擊！每 10 秒升一級：恐龍更多、更快、血更多，還有上下亂飛的飛龍 🐉。城牆只有 3 條命，被撞到 3 次就回到測驗！");
    const box = document.createElement("div"); box.style.cssText = "width:100%;max-width:760px;margin:0 auto;border-radius:12px;overflow:hidden";
    const cv = document.createElement("canvas"); cv.style.cssText = "display:block;width:100%;height:auto;aspect-ratio:760/400";
    box.appendChild(cv); stage.appendChild(box);
    return dinoShooter(cv, { pointScale: 1, lives: 3, onGameOver: () => api.over(), onHit: p => api.add(p) });
  }

  /* 恐龍跳躍 core (endless runner): space / ↑ / tap to jump. Every 15 s without crashing = LEVEL UP (faster, flying birds that move up and down,
     more packed cacti). Crash = back to Level 1. onPoint(n) per obstacle cleared (n = pointScale × level). Returns stop(). */
  function dinoRunner(cv, opt) {
    const W = 760, H = 400, GY = 330, PM = opt.pointScale || 1;
    const ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const LIVES = opt.lives || 0; let lives = LIVES, over = false;
    function loseLife() { if (!LIVES || over) return false; lives--; if (lives > 0) return false; over = true; setTimeout(() => { stop(); opt.onGameOver && opt.onGameOver(); }, 700); return true; }
    function drawLives(y) {
      if (!LIVES) return;
      ctx.save(); ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.font = '22px serif'; ctx.fillText('❤️'.repeat(Math.max(0, lives)) + '🤍'.repeat(LIVES - Math.max(0, lives)), W - 12, y);
      if (over) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, W, H); ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 48px Arial,"Noto Sans TC",sans-serif'; ctx.fillText('GAME OVER', W / 2, H / 2 - 16); ctx.font = 'bold 20px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(`${LIVES} 條命用完了，回到題目！`, W / 2, H / 2 + 24); }
      ctx.restore();
    }
    const G = 2300, JUMP = 860, DX = 90, DS = 50;
    let y = 0, vy = 0, speed, obs, clouds, spawnT, dist, dead = 0, runPts, best = 0, lvl = 1, lvlT = 0, banner = null, bestLvl = 1, raf, run = true, last = performance.now(), AC = null, legT = 0;
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { }
    const beep = (f, d, type, v) => { if (!AC) return; try { const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'square'; o.frequency.value = f; g.gain.value = v || .04; o.connect(g); g.connect(AC.destination); o.start(); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d); o.stop(AC.currentTime + d); } catch (_) { } };
    function reset() { y = 0; vy = 0; speed = 330; obs = []; spawnT = 1; dist = 0; runPts = 0; dead = 0; lvl = 1; lvlT = 0; banner = null; clouds = [0, 1, 2].map(i => ({ x: 120 + i * 260, y: 50 + Math.random() * 80 })); }
    reset();
    function jump() {
      if (!run || over) return;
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
      const dt = over ? 0 : Math.min(.04, (now - last) / 1000); last = now;
      if (!dead) {
        lvlT += dt;
        if (lvlT >= lvl * 15) { lvl++; bestLvl = Math.max(bestLvl, lvl); banner = { t: 0, txt: `LEVEL ${lvl}！` }; beep(880, .12, 'square', .05); setTimeout(() => beep(1175, .15, 'square', .05), 120); }
        speed = 330 + (lvl - 1) * 60 + (lvlT - (lvl - 1) * 15) * 3;
        dist += speed * dt; legT += dt * speed / 40;
        vy += G * dt; y = Math.min(0, y + vy * dt); if (y === 0) vy = 0;
        spawnT -= dt; if (spawnT <= 0) { spawn(); spawnT = Math.max(.82, 1.0 + Math.random() * 1.2 - (lvl - 1) * .16); }
        obs.forEach(o => { o.x -= speed * dt * (o.kind === 'bird' ? 1.12 : 1); if (o.kind === 'bird') { o.ph += o.fr * dt; o.yy = o.base + Math.sin(o.ph) * o.amp; } if (!o.passed && o.x + o.w < DX - 20) { o.passed = true; runPts += PM * lvl; opt.onPoint && opt.onPoint(PM * lvl); } });
        obs = obs.filter(o => o.x > -80);
        if (obs.some(hit)) { loseLife(); dead = .001; best = Math.max(best, Math.floor(dist / 10)); beep(140, .35, 'sawtooth', .07); }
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
      drawLives(60);
      raf = requestAnimationFrame(loop);
    }
    function stop() { run = false; cancelAnimationFrame(raf); window.removeEventListener('keydown', key); cv.removeEventListener('pointerdown', down); try { if (AC && AC.state !== 'closed') AC.close().catch(() => { }); } catch (_) { } }
    raf = requestAnimationFrame(loop);
    return stop;
  }
  function runner(stage, api) {
    api.help("按空白鍵、↑ 或點畫面跳過仙人掌！每跳過一個 +1。只有 3 條命，撞到 3 次就回到測驗！");
    const box = document.createElement("div"); box.style.cssText = "width:100%;max-width:760px;margin:0 auto;border-radius:12px;overflow:hidden;border:2px solid #cbd5e1";
    const cv = document.createElement("canvas"); cv.style.cssText = "display:block;width:100%;height:auto;aspect-ratio:760/400";
    box.appendChild(cv); stage.appendChild(box);
    return dinoRunner(cv, { pointScale: 1, lives: 3, onGameOver: () => api.over(), onPoint: p => api.add(p) });
  }

  /* 魔法貓咪 core: draw the symbol shown above each ghost (— | V ^). LEVEL UP every 10 s — faster ghosts with more symbols. Returns stop(). */
  function ghostDraw(cv, opt) {
    const W = 760, H = 400, PM = opt.pointScale || 1, LV = opt.levelSeconds || 10;
    const ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const LIVES = opt.lives || 0; let lives = LIVES, over = false;
    function loseLife() { if (!LIVES || over) return false; lives--; if (lives > 0) return false; over = true; setTimeout(() => { stop(); opt.onGameOver && opt.onGameOver(); }, 700); return true; }
    function drawLives(y) {
      if (!LIVES) return;
      ctx.save(); ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.font = '22px serif'; ctx.fillText('❤️'.repeat(Math.max(0, lives)) + '🤍'.repeat(LIVES - Math.max(0, lives)), W - 12, y);
      if (over) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, W, H); ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 48px Arial,"Noto Sans TC",sans-serif'; ctx.fillText('GAME OVER', W / 2, H / 2 - 16); ctx.font = 'bold 20px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(`${LIVES} 條命用完了，回到題目！`, W / 2, H / 2 + 24); }
      ctx.restore();
    }
    const CAT = { x: W / 2, y: H - 46 };
    const SYMS = ['—', '|', 'V', '^'];
    const RANGE = [[1, 1], [1, 2], [2, 2], [2, 3], [3, 3], [3, 4], [4, 4]];
    let ghosts = [], parts = [], stroke = null, fade = [], spawnT = .6, last = performance.now(), t0 = last, run = true, raf, AC = null, catHit = 0, flash = null, lvl = 1, banner = null;
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { }
    const beep = (f, d, type, v) => { if (!AC) return; try { const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.value = v || .05; o.connect(g); g.connect(AC.destination); o.start(); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d); o.stop(AC.currentTime + d); } catch (_) { } };
    function spawn() {
      const [a, b] = RANGE[Math.min(lvl - 1, RANGE.length - 1)], n = a + Math.floor(Math.random() * (b - a + 1));
      const side = Math.random();
      const x = side < .6 ? 60 + Math.random() * (W - 120) : side < .8 ? -30 : W + 30;
      const y = side < .6 ? -30 : 40 + Math.random() * 120;
      ghosts.push({ x, y, n, seq: Array.from({ length: n }, () => SYMS[Math.floor(Math.random() * 4)]), speed: (26 + Math.random() * 14) * (1 + (lvl - 1) * .22), wob: Math.random() * 6, hit: 0 });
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
        const p = PM * g.n; opt.onPoint && opt.onPoint(p); beep(1000, .18);
        for (let k = 0; k < 14; k++) parts.push({ x: g.x, y: g.y, vx: (Math.random() - .5) * 300, vy: (Math.random() - .5) * 300, life: .6, c: ['#c4b5fd', '#f0abfc', '#fde047', '#ffffff'][k % 4] });
        parts.push({ x: g.x, y: g.y - 30, vx: 0, vy: -50, life: 1, txt: '+' + p });
        return false;
      });
    }
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
    const pd = e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) { } stroke = [pos(e)]; };
    const pm = e => { if (!stroke) return; e.preventDefault(); stroke.push(pos(e)); };
    const pu = e => { if (!stroke) return; const s = stroke; stroke = null; fade.push({ pts: s, t: .3 }); if (run && !over) cast(classify(s)); };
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
      const dt = over ? 0 : Math.min(.05, (now - last) / 1000); last = now;
      const t = (now - t0) / 1000, nl = 1 + Math.floor(t / LV);
      if (nl > lvl) { lvl = nl; spawnT = 0; banner = { t: 0, txt: `LEVEL ${lvl}！`, sub: '鬼魂更快、頭上的咒語更多！' }; beep(880, .12); setTimeout(() => beep(1175, .15), 120); }
      spawnT -= dt; if (spawnT <= 0 && ghosts.length < Math.min(9, 4 + lvl)) { spawn(); spawnT = (2.3 + Math.random() * .6) / (1 + (lvl - 1) * .3); }
      ghosts.forEach(g => { const dx = CAT.x - g.x, dy = CAT.y - 30 - g.y, d = Math.hypot(dx, dy) || 1; g.x += dx / d * g.speed * dt; g.y += dy / d * g.speed * dt; g.wob += dt * 3; g.hit = Math.max(0, g.hit - dt); });
      ghosts = ghosts.filter(g => { if (Math.hypot(CAT.x - g.x, CAT.y - 30 - g.y) < 40) { catHit = .6; beep(120, .3, 'sawtooth', .06); parts.push({ x: CAT.x, y: CAT.y - 80, vx: 0, vy: -40, life: 1.4, txt: opt.onTouched ? '被碰到了！分數歸零！' : '嚇到了！', c: '#f87171' }); opt.onTouched && opt.onTouched(); loseLife(); return false; } return true; });
      parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }); parts = parts.filter(p => p.life > 0);
      fade.forEach(f => f.t -= dt); fade = fade.filter(f => f.t > 0); catHit = Math.max(0, catHit - dt); if (flash) { flash.t -= dt; if (flash.t <= 0) flash = null; }
      if (banner) { banner.t += dt; if (banner.t > 1.8) banner = null; }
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
      ctx.textAlign = 'left'; ctx.fillStyle = '#fde047'; ctx.font = 'bold 22px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(`LEVEL ${lvl}`, 16, 26);
      ctx.fillStyle = '#ddd6fe'; ctx.font = 'bold 15px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(`下一級：${Math.max(0, Math.ceil(lvl * LV - t))} 秒`, 16, 50);
      ctx.textAlign = 'center';
      if (t < 5) { ctx.fillStyle = '#0009'; ctx.fillRect(W / 2 - 300, 150, 600, 74); ctx.fillStyle = '#fff'; ctx.font = 'bold 22px Arial,"Noto Sans TC",sans-serif'; ctx.fillText('📱 請用手指在觸控螢幕上畫符號！', W / 2, 174); ctx.font = 'bold 18px Arial,"Noto Sans TC",sans-serif'; ctx.fillText('畫出鬼魂頭上的 — | V ^ 就能打倒它', W / 2, 204); }
      else if (banner) { ctx.globalAlpha = Math.max(0, Math.min(1, (1.8 - banner.t) / .4)); ctx.fillStyle = '#fde047'; ctx.font = 'bold 40px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(banner.txt, W / 2, 160); ctx.font = 'bold 18px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(banner.sub, W / 2, 195); ctx.globalAlpha = 1; }
      if (flash) { ctx.fillStyle = '#fca5a5'; ctx.font = 'bold 20px Arial,"Noto Sans TC",sans-serif'; ctx.fillText(flash.txt, W / 2, H - 100); }
      drawLives(26);
      raf = requestAnimationFrame(loop);
    }
    function stop() { run = false; cancelAnimationFrame(raf); ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((ev, i) => cv.removeEventListener(ev, [pd, pm, pu, pu][i])); try { if (AC && AC.state !== 'closed') AC.close().catch(() => { }); } catch (_) { } }
    raf = requestAnimationFrame(loop);
    return stop;
  }
  function ghost(stage, api) {
    api.help("📱 請用手指在觸控螢幕上畫！畫出鬼魂頭上的符號（— | V ^）就能打倒它，每個符號 +2。每 10 秒鬼更快、咒語更多！⚠️ 鬼碰到貓咪分數全部歸零，貓咪只有 3 條命！");
    const box = document.createElement("div"); box.style.cssText = "width:100%;max-width:760px;margin:0 auto;border-radius:12px;overflow:hidden";
    const cv = document.createElement("canvas"); cv.style.cssText = "display:block;width:100%;height:auto;aspect-ratio:760/400";
    box.appendChild(cv); stage.appendChild(box);
    return ghostDraw(cv, { pointScale: 2, lives: 3, onGameOver: () => api.over(), onTouched: () => api.zero(), onPoint: p => api.add(p) });
  }

  function shooting(stage, api) {
    api.help("點擊移動的氣球射擊！🎈 +1，金星 ⭐ +3");
    const area = document.createElement("div"); area.className = "j2k-shoot j2k-stage"; stage.appendChild(area);
    const items = new Set(); let raf, last = performance.now(), spawnAcc = 0;
    const spawn = () => {
      const gold = Math.random() < .12, el = document.createElement("div"); el.className = "j2k-target"; el.textContent = gold ? "⭐" : ["🎈", "🎯", "🛸"][rand(3)];
      const w = area.clientWidth || 320, h = area.clientHeight || 320, fromLeft = Math.random() < .5;
      const o = { el, x: fromLeft ? -40 : w + 10, y: 10 + rand(h - 60), vx: (fromLeft ? 1 : -1) * (60 + rand(90)) * (gold ? 1.8 : 1), wob: Math.random() * 6, gold };
      el.addEventListener("pointerdown", e => { e.stopPropagation(); if (!items.has(o)) return; items.delete(o); api.add(o.gold ? 3 : 1); el.textContent = "💥"; setTimeout(() => el.remove(), 180); });
      area.appendChild(el); items.add(o);
    };
    const loop = now => {
      const dt = Math.min(.05, (now - last) / 1000); last = now; spawnAcc += dt;
      if (spawnAcc > .55) { spawnAcc = 0; spawn(); }
      const w = area.clientWidth || 320;
      items.forEach(o => { o.x += o.vx * dt; o.wob += dt * 3; o.el.style.transform = `translate(${o.x}px,${o.y + Math.sin(o.wob) * 12}px)`;
        if (o.x < -60 || o.x > w + 60) { items.delete(o); o.el.remove(); } });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }

  const GAMES = [["打地鼠", whack], ["小精靈 Pac-Man", pacman], ["恐龍射擊", dino], ["恐龍跳躍", runner], ["射擊氣球", shooting], ["魔法貓咪", ghost]];

  function play(onDone) {
    addCss();
    nextGame = nextGame % GAMES.length; const [name, fn] = GAMES[nextGame]; nextGame = (nextGame + 1) % GAMES.length;
    try { localStorage.setItem("j2k-next-game", String(nextGame)); } catch (e) {}
    const ov = document.createElement("div"); ov.className = "j2k-ov";
    ov.innerHTML = `<div class="j2k-box"><div class="j2k-top"><div>🎮 獎勵遊戲：${name}</div><div><span class="j2k-l" hidden></span> <span class="j2k-t">⏱ ${GAME_SECONDS}</span> <span class="j2k-s">⭐ 0</span></div></div><div class="j2k-bar"><i></i></div><div class="j2k-stage"></div><div class="j2k-help"></div><div class="j2k-actions"><button class="j2k-btn j2k-skip" type="button">略過，回到測驗</button></div></div>`;
    document.body.appendChild(ov);
    const stage = ov.querySelector(".j2k-stage"), help = ov.querySelector(".j2k-help"), bar = ov.querySelector(".j2k-bar i");
    let score = 0, left = GAME_SECONDS, cleanup = () => {}, ended = false, flashT;
    const api = {
      add(n) { score = Math.max(0, score + n); ov.querySelector(".j2k-s").textContent = "⭐ " + score; },
      zero() { score = 0; ov.querySelector(".j2k-s").textContent = "⭐ 0"; },
      hearts(n, max) { const h = ov.querySelector(".j2k-l"); h.hidden = false; h.textContent = "❤️".repeat(Math.max(0, n)) + "🤍".repeat(max - Math.max(0, n)); },
      over() { if (ended) return; ended = true; clearInterval(timer); try { cleanup(); } catch (e) {} close(); },   // 3 lives used up → straight back to the quiz
      help(t) { help.textContent = t; },
      flash(t) { help.dataset.base = help.dataset.base || help.textContent; help.textContent = t; clearTimeout(flashT); flashT = setTimeout(() => help.textContent = help.dataset.base, 1200); },
    };
    const close = () => { ov.remove(); onDone && onDone(); };
    const end = () => {
      if (ended) return; ended = true; clearInterval(timer); try { cleanup(); } catch (e) {}
      stage.innerHTML = `<div class="j2k-final">⏰ 時間到！你的分數<b>${score}</b>繼續加油，答對 5 題還有下一個遊戲！</div>`;
      help.textContent = ""; const a = ov.querySelector(".j2k-actions"); a.innerHTML = "";
      const b = document.createElement("button"); b.className = "j2k-btn go"; b.textContent = "回到測驗"; b.onclick = close; a.appendChild(b); b.focus();
    };
    ov.querySelector(".j2k-skip").onclick = () => { ended = true; clearInterval(timer); try { cleanup(); } catch (e) {} close(); };
    const timer = setInterval(() => { left--; ov.querySelector(".j2k-t").textContent = "⏱ " + left; bar.style.width = (left / GAME_SECONDS * 100) + "%"; if (left <= 0) end(); }, 1000);
    try { cleanup = fn(stage, api) || (() => {}); } catch (e) { console.error(e); end(); }
  }

  window.J2KGames = {
    after(correctCount, cont) {
      if (correctCount > 0 && correctCount % EVERY === 0 && !rewarded.has(correctCount)) { rewarded.add(correctCount); play(cont); }
      else if (cont) cont();
    },
    play,
  };
})();
