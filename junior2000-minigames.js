/* 國中2000字 reward mini-games: every 5 correct answers -> one 60-second game.
   Games rotate: 打地鼠 → 小精靈 → 恐龍射擊 → 恐龍跳躍 → 射擊.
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
    api.help("地鼠冒出來就點牠！🐹 +1，小心不要點到炸彈 💣 −2");
    const g = document.createElement("div"); g.className = "j2k-grid"; stage.appendChild(g);
    const holes = [...Array(9)].map(() => { const b = document.createElement("button"); b.className = "j2k-hole"; b.type = "button"; g.appendChild(b); return b; });
    const up = new Map();
    holes.forEach((b, i) => b.addEventListener("pointerdown", () => {
      const v = up.get(i); if (!v) return;
      up.delete(i); b.textContent = v === "bomb" ? "💥" : "⭐"; api.add(v === "bomb" ? -2 : 1);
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

  function pacman(stage, api) {
    api.help("用方向鍵、滑動螢幕或下方按鈕移動，吃豆子 +1，被鬼抓到 −3");
    const MAP = ["#############", "#.....#.....#", "#.##.....##.#", "#.#..###..#.#", "#...........#", "###.#.#.#.###",
      "#.....#.....#", "#.###...###.#", "#...........#", "#.##.#.#.##.#", "#....#.#....#", "#.##.....##.#", "#############"];
    const N = MAP.length, cv = document.createElement("canvas"), size = Math.min(360, (stage.clientWidth || 340));
    cv.width = cv.height = size; cv.style.cssText = "display:block;margin:auto;border-radius:12px;background:#0b1020;touch-action:none"; stage.appendChild(cv);
    const ctx = cv.getContext("2d"), cs = size / N;
    let dots;
    const refill = () => { dots = new Set(); MAP.forEach((r, y) => [...r].forEach((c, x) => { if (c === ".") dots.add(x + "," + y); })); };
    refill();
    const wall = (x, y) => MAP[y][x] === "#";
    const pac = { x: 6, y: 8, dx: 0, dy: 0, nx: 0, ny: 0 };
    const ghosts = [{ x: 1, y: 1, dx: 1, dy: 0, c: "#f87171" }, { x: 11, y: 1, dx: -1, dy: 0, c: "#a78bfa" }];
    dots.delete("6,8");
    const setDir = (x, y) => { pac.nx = x; pac.ny = y; };
    const key = e => { const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (m) { e.preventDefault(); setDir(...m); } };
    window.addEventListener("keydown", key);
    let sx, sy;
    cv.addEventListener("touchstart", e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    cv.addEventListener("touchend", e => { const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) + Math.abs(dy) < 15) return; Math.abs(dx) > Math.abs(dy) ? setDir(Math.sign(dx), 0) : setDir(0, Math.sign(dy)); });
    const pad = document.createElement("div"); pad.className = "j2k-pad";
    [["", 0, 0], ["▲", 0, -1], ["", 0, 0], ["◀", -1, 0], ["▼", 0, 1], ["▶", 1, 0]].forEach(([t, x, y]) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = t; if (!t) b.style.visibility = "hidden";
      b.addEventListener("pointerdown", e => { e.preventDefault(); setDir(x, y); }); pad.appendChild(b);
    });
    stage.appendChild(pad);
    let mouth = 0;
    const draw = () => {
      ctx.fillStyle = "#0b1020"; ctx.fillRect(0, 0, size, size);
      MAP.forEach((r, y) => [...r].forEach((c, x) => { if (c === "#") { ctx.fillStyle = "#0f766e"; ctx.fillRect(x * cs + 1, y * cs + 1, cs - 2, cs - 2); } }));
      ctx.fillStyle = "#fde68a"; dots.forEach(k => { const [x, y] = k.split(",").map(Number); ctx.beginPath(); ctx.arc(x * cs + cs / 2, y * cs + cs / 2, cs * .12, 0, 7); ctx.fill(); });
      const a = Math.atan2(pac.dy || 0, pac.dx || 1), m = (mouth = (mouth + 1) % 4) < 2 ? .25 : .05;
      ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.moveTo(pac.x * cs + cs / 2, pac.y * cs + cs / 2);
      ctx.arc(pac.x * cs + cs / 2, pac.y * cs + cs / 2, cs * .42, a + m * Math.PI, a - m * Math.PI + 2 * Math.PI); ctx.fill();
      ghosts.forEach(gh => { ctx.fillStyle = gh.c; ctx.beginPath(); ctx.arc(gh.x * cs + cs / 2, gh.y * cs + cs / 2, cs * .4, Math.PI, 0); ctx.lineTo(gh.x * cs + cs * .9, gh.y * cs + cs * .9); ctx.lineTo(gh.x * cs + cs * .1, gh.y * cs + cs * .9); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.fillRect(gh.x * cs + cs * .3, gh.y * cs + cs * .35, cs * .12, cs * .14); ctx.fillRect(gh.x * cs + cs * .58, gh.y * cs + cs * .35, cs * .12, cs * .14); });
    };
    const caught = () => ghosts.some(g => g.x === pac.x && g.y === pac.y);
    const hit = () => { api.add(-3); pac.x = 6; pac.y = 8; pac.dx = pac.dy = 0; api.flash("👻 被抓到了！−3"); };
    const t1 = setInterval(() => {
      if ((pac.nx || pac.ny) && !wall(pac.x + pac.nx, pac.y + pac.ny)) { pac.dx = pac.nx; pac.dy = pac.ny; }
      if (!wall(pac.x + pac.dx, pac.y + pac.dy)) { pac.x += pac.dx; pac.y += pac.dy; }
      const k = pac.x + "," + pac.y; if (dots.delete(k)) { api.add(1); if (!dots.size) { refill(); api.flash("全部吃光！豆子重新出現"); } }
      if (caught()) hit(); draw();
    }, 170);
    const t2 = setInterval(() => {
      ghosts.forEach(g => {
        const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([x, y]) => !wall(g.x + x, g.y + y) && !(x === -g.dx && y === -g.dy));
        const pool = opts.length ? opts : [[-g.dx, -g.dy]];
        let pick = pool[rand(pool.length)];
        if (Math.random() < .35) pick = pool.slice().sort((a, b) => (Math.abs(g.x + a[0] - pac.x) + Math.abs(g.y + a[1] - pac.y)) - (Math.abs(g.x + b[0] - pac.x) + Math.abs(g.y + b[1] - pac.y)))[0];
        g.dx = pick[0]; g.dy = pick[1]; g.x += g.dx; g.y += g.dy;
      });
      if (caught()) hit(); draw();
    }, 260);
    draw();
    return () => { clearInterval(t1); clearInterval(t2); window.removeEventListener("keydown", key); };
  }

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
  function dino(stage, api) {
    api.help("點恐龍射擊！大恐龍要打好幾下，小恐龍跑得快分數比較高。別讓牠們跑到城牆！");
    const box = document.createElement("div"); box.style.cssText = "width:100%;max-width:760px;margin:0 auto;border-radius:12px;overflow:hidden";
    const cv = document.createElement("canvas"); cv.style.cssText = "display:block;width:100%;height:auto;aspect-ratio:760/400";
    box.appendChild(cv); stage.appendChild(box);
    return dinoShooter(cv, { pointScale: 1, onHit: p => api.add(p) });
  }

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
  function runner(stage, api) {
    api.help("按空白鍵、↑ 或點畫面跳過仙人掌！每跳過一個 +1，撞到可以再跑。");
    const box = document.createElement("div"); box.style.cssText = "width:100%;max-width:760px;margin:0 auto;border-radius:12px;overflow:hidden;border:2px solid #cbd5e1";
    const cv = document.createElement("canvas"); cv.style.cssText = "display:block;width:100%;height:auto;aspect-ratio:760/400";
    box.appendChild(cv); stage.appendChild(box);
    return dinoRunner(cv, { pointScale: 1, onPoint: p => api.add(p) });
  }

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
  function ghost(stage, api) {
    api.help("📱 請用手指在觸控螢幕上畫！畫出鬼魂頭上的符號（— | V ^）就能打倒它，每隻 +2。");
    const box = document.createElement("div"); box.style.cssText = "width:100%;max-width:760px;margin:0 auto;border-radius:12px;overflow:hidden";
    const cv = document.createElement("canvas"); cv.style.cssText = "display:block;width:100%;height:auto;aspect-ratio:760/400";
    box.appendChild(cv); stage.appendChild(box);
    return ghostDraw(cv, { pointScale: 2, onPoint: p => api.add(p) });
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
    ov.innerHTML = `<div class="j2k-box"><div class="j2k-top"><div>🎮 獎勵遊戲：${name}</div><div><span class="j2k-t">⏱ ${GAME_SECONDS}</span> <span class="j2k-s">⭐ 0</span></div></div><div class="j2k-bar"><i></i></div><div class="j2k-stage"></div><div class="j2k-help"></div><div class="j2k-actions"><button class="j2k-btn j2k-skip" type="button">略過，回到測驗</button></div></div>`;
    document.body.appendChild(ov);
    const stage = ov.querySelector(".j2k-stage"), help = ov.querySelector(".j2k-help"), bar = ov.querySelector(".j2k-bar i");
    let score = 0, left = GAME_SECONDS, cleanup = () => {}, ended = false, flashT;
    const api = {
      add(n) { score = Math.max(0, score + n); ov.querySelector(".j2k-s").textContent = "⭐ " + score; },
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
