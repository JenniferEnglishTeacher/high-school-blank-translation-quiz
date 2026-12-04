// Builds Grammar in Use data: grammar-in-use-index.js + grammar-in-use-data/uNN.js
// mcq rows: [question, correct, wrong1, wrong2, wrong3, explanation]; practice rows: [sentence, "ans|alt", explanation]
const fs = require('fs'), path = require('path');
const repo = process.argv[2];
const SECTIONS = [
  [1, 6, 'Present and past', '現在式與過去式'], [7, 18, 'Present perfect and past', '現在完成式與過去式'],
  [19, 25, 'Future', '未來式'], [26, 37, 'Modals', '情態助動詞'], [38, 41, 'If and wish', '條件句與 wish'],
  [42, 46, 'Passive', '被動語態'], [47, 48, 'Reported speech', '間接引述'], [49, 52, 'Questions and auxiliary verbs', '問句與助動詞'],
  [53, 68, '-ing and to …', '動名詞與不定詞'], [69, 81, 'Articles and nouns', '冠詞與名詞'], [82, 91, 'Pronouns and determiners', '代名詞與限定詞'],
  [92, 97, 'Relative clauses', '關係子句'], [98, 112, 'Adjectives and adverbs', '形容詞與副詞'], [113, 120, 'Conjunctions and prepositions', '連接詞與介系詞'],
  [121, 136, 'Prepositions', '介系詞'], [137, 145, 'Phrasal verbs', '片語動詞']];
const units = [];
global.G = u => units.push(u);
fs.readdirSync(__dirname).filter(f => /^[a-z]\.js$/.test(f)).sort().forEach(f => require(path.join(__dirname, f)));
units.sort((a, b) => a.id.localeCompare(b.id));

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shuffle(arr, r) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
const problems = [], seen = new Set();
fs.mkdirSync(path.join(repo, 'grammar-in-use-data'), { recursive: true });
const index = units.map(u => {
  const n = Number(u.id);
  if (seen.has(u.id)) problems.push(`duplicate unit ${u.id}`); seen.add(u.id);
  if (u.mcq.length !== 20) problems.push(`${u.id}: ${u.mcq.length} MCQs`);
  let positions, seed = 7000 + n * 101;
  do { const r = rng(seed++); positions = shuffle(Array.from({ length: u.mcq.length }, (_, i) => i % 4), r); }
  while (positions.some((p, i) => i > 1 && p === positions[i - 1] && p === positions[i - 2]));
  const r2 = rng(9000 + n * 37);
  const mcq = u.mcq.map((row, qi) => {
    if (row.length !== 6) problems.push(`${u.id} Q${qi + 1}: ${row.length} fields`);
    const [q, correct, d1, d2, d3, e] = row;
    if (!q.includes('____') && !q.endsWith('?')) problems.push(`${u.id} Q${qi + 1}: no blank`);
    if (new Set([correct, d1, d2, d3]).size !== 4) problems.push(`${u.id} Q${qi + 1}: duplicate options`);
    const o = shuffle([d1, d2, d3], r2); o.splice(positions[qi], 0, correct);
    return { q, o, a: positions[qi], e };
  });
  u.practice.forEach((p, i) => { if (p.length !== 3 || !p[0].includes('____')) problems.push(`${u.id} practice ${i + 1}`); });
  const sec = SECTIONS.findIndex(([a, b]) => n >= a && n <= b) + 1;
  const data = { id: u.id, title: u.title, zh: u.zh, learn: u.learn, practice: u.practice.map(([s, a, e]) => ({ s, a: a.split('|'), e })), mcq };
  fs.writeFileSync(path.join(repo, 'grammar-in-use-data', `u${u.id}.js`), 'window.GC_UNIT=' + JSON.stringify(data) + ';\n');
  console.log(u.id, u.title, 'tables', u.learn.length, 'practice', u.practice.length, 'key', mcq.map(m => 'ABCD'[m.a]).join(''));
  return { id: u.id, title: u.title, zh: u.zh, sec, tables: u.learn.length, practice: u.practice.length, mcq: mcq.length };
});
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
fs.writeFileSync(path.join(repo, 'grammar-in-use-index.js'),
  '/* Grammar in Use 文法單元 — 原創表格、填空與選擇題；單元主題依原書順序 */\nwindow.GIU_SECTIONS=' + JSON.stringify(SECTIONS) + ';\nwindow.GIU_INDEX=' + JSON.stringify(index) + ';\n');
