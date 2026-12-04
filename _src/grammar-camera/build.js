// Builds grammar-camera-data.js: validates content and places the correct answer
// at a balanced, seeded-random position (5 each of A-D per 20-question chapter).
const fs = require('fs'), path = require('path');
const out = process.argv[2];
const chapters = [];
global.C = c => chapters.push(c);
['part1.js', 'part2.js', 'part3.js'].forEach(f => require(path.join(__dirname, f)));

function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function shuffle(arr, r) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
const problems = [];
const data = chapters.map((c, ci) => {
  if (c.mcq.length !== 20) problems.push(`${c.id}: ${c.mcq.length} MCQs`);
  let positions, seed = 1000 + ci * 97;
  do { // balanced positions, no run longer than 2
    const r = rng(seed++);
    positions = shuffle(Array.from({ length: c.mcq.length }, (_, i) => i % 4), r);
  } while (positions.some((p, i) => i > 1 && p === positions[i - 1] && p === positions[i - 2]));
  const r2 = rng(5000 + ci * 31);
  const mcq = c.mcq.map((row, qi) => {
    if (row.length !== 6) problems.push(`${c.id} Q${qi + 1}: ${row.length} fields`);
    const [q, correct, d1, d2, d3, e] = row;
    if (!q.includes('____') && !q.endsWith('?')) problems.push(`${c.id} Q${qi + 1}: no blank`);
    if (new Set([correct, d1, d2, d3]).size !== 4) problems.push(`${c.id} Q${qi + 1}: duplicate options`);
    const o = shuffle([d1, d2, d3], r2);
    o.splice(positions[qi], 0, correct);
    return { q, o, a: positions[qi], e };
  });
  c.practice.forEach((p, i) => { if (p.length !== 3 || !p[0].includes('____')) problems.push(`${c.id} practice ${i + 1}`); });
  return { id: c.id, title: c.title, en: c.en, learn: c.learn, practice: c.practice.map(([s, a, e]) => ({ s, a: a.split('|'), e })), mcq };
});
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
fs.writeFileSync(out, '/* 國高中文法開麥拉 — 原創文法重點、填空與選擇題資料 */\nwindow.GRAMMAR_CAMERA=' + JSON.stringify(data) + ';\n');
data.forEach(c => console.log(c.id, c.title, 'tables', c.learn.length, 'practice', c.practice.length, 'mcq', c.mcq.length, 'key', c.mcq.map(m => 'ABCD'[m.a]).join('')));
