/* 文意選填 Word Bank drag-and-drop engine.
   Page sets window.CLOZE_QUIZ = {unit, title, docxPrefix, data:[{set, passage (blanks as __N__), options:{A:word}, answers:[key], blankNums:[N], sentences?:[...], explains?:[...]}]}
   Drag a word (mouse or touch) onto a blank, or tap a word then tap a blank. Feedback shows as soon as it is dropped. */
(function(){
const Q=window.CLOZE_QUIZ,$=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
let setIdx=0,solved={},wrong=new Map(),attempted=new Set(),firstTry=new Set(),selected=null,drag=null,justDragged=false,recognition=null,lastSentence='';
const sets=Q.data,total=sets.reduce((n,s)=>n+s.answers.length,0);
const idOf=(set,i)=>`${set.set}-${i+1}`,label=(set,i)=>set.blankNums?set.blankNums[i]:i+1;
document.querySelector('main').insertAdjacentHTML('beforeend',`
<section id="quiz" class="card"><div class="progress"><div id="bar" class="bar"></div></div><div class="meta"><span id="meta"></span><span id="wrongCount"></span></div>
<div id="bankWrap" class="bank-wrap"><div class="bank-head"><b>Word Bank</b><small>把單字拖到文章空格；手機也可以先點單字，再點空格</small></div><div id="bank" class="bank"></div><div id="feedback" class="feedback hidden" aria-live="polite"></div></div>
<div id="passage" class="passage"></div>
<div id="reference" class="reference hidden"></div>
<div id="voiceBox" class="voicebox hidden"><h3>🎙️ Pronunciation Check（選做）</h3><p><b id="voiceTarget"></b></p><div class="actions"><button id="speak" class="btn voice" type="button">🔊 再聽一次</button><button id="mic" class="btn primary" type="button">🎤 開始朗讀評分</button></div><div id="voiceResult" class="voice-result">尚未進行朗讀評分。</div></div>
<div class="actions"><button id="next" class="btn primary hidden" type="button">下一篇 →</button><button id="finish" class="btn danger" type="button">結束本輪</button></div></section>
<section id="result" class="card hidden"><h2>練習結果</h2><div id="summary" class="summary"></div><div id="wrongList"></div><div class="actions"><button id="download" class="btn primary" type="button">下載錯題 DOCX</button><button id="restart" class="btn" type="button">重新練習</button></div></section>`);

function render(){const set=sets[setIdx];const parts=set.passage.split(/__(\d+)__/);let html='';
  for(let p=0;p<parts.length;p++){if(p%2===0){html+=esc(parts[p]);continue}const i=set.blankNums?set.blankNums.indexOf(+parts[p]):(+parts[p]-1);
    const key=solved[idOf(set,i)];html+=`<span class="drop${key?' ok':''}" data-i="${i}" tabindex="${key?-1:0}" role="button" aria-label="第 ${label(set,i)} 格"><span class="num">${label(set,i)}</span><span class="slot">${key?esc(set.options[key]):''}</span></span>`}
  $('#passage').innerHTML=html;
  const used=new Set(set.answers.filter((a,i)=>solved[idOf(set,i)]));
  $('#bank').innerHTML=Object.entries(set.options).map(([k,v])=>`<button type="button" class="chip${used.has(k)?' used':''}" data-key="${k}"${used.has(k)?' disabled':''}><b>${k}</b>${esc(v)}</button>`).join('');
  selected=null;updateMeta()}
function updateMeta(){const set=sets[setIdx],done=set.answers.filter((a,i)=>solved[idOf(set,i)]).length,all=Object.keys(solved).length;
  $('#meta').textContent=`第 ${setIdx+1} / ${sets.length} 篇｜本篇 ${done} / ${set.answers.length} 格`;$('#wrongCount').textContent=`曾答錯 ${wrong.size} 格`;$('#bar').style.width=(all/total*100)+'%';
  const complete=done===set.answers.length;$('#next').classList.toggle('hidden',!complete);$('#next').textContent=setIdx<sets.length-1?'下一篇 →':'看結果 →'}
function feedback(ok,msg){const f=$('#feedback');f.className='feedback '+(ok?'ok':'bad');f.textContent=msg}
function place(key,i){const set=sets[setIdx],id=idOf(set,i);if(solved[id])return;attempted.add(id);
  const drop=$(`.drop[data-i="${i}"]`),slot=drop.querySelector('.slot'),word=set.options[key];
  if(key!==set.answers[i]){if(!wrong.has(id))wrong.set(id,{set,i,attempts:[]});wrong.get(id).attempts.push(`${key}. ${word}`);
    drop.classList.remove('bad');void drop.offsetWidth;drop.classList.add('bad');slot.textContent=word;
    feedback(false,`❌ ${word} 放在第 ${label(set,i)} 格不正確，再試一次。`);updateMeta();
    clearTimeout(drop._t);drop._t=setTimeout(()=>{if(!solved[id]){drop.classList.remove('bad');slot.textContent=''}},1300);return}
  solved[id]=key;if(!wrong.has(id))firstTry.add(id);clearTimeout(drop._t);
  drop.classList.remove('bad');drop.classList.add('ok','pop');drop.tabIndex=-1;slot.textContent=word;
  const chip=$(`.chip[data-key="${key}"]`);if(chip){chip.classList.add('used');chip.disabled=true;chip.classList.remove('selected')}selected=null;
  feedback(true,`✅ 正確！第 ${label(set,i)} 格：${word}`);
  const sentence=(set.sentences&&set.sentences[i]&&set.sentences[i].split(' ').length>2)?set.sentences[i]:'';const ex=set.explains?set.explains[i]:'';
  if(sentence||ex){$('#reference').classList.remove('hidden');$('#reference').textContent=(sentence?'完整句：'+sentence:'')+(ex?(sentence?'\n\n':'')+'解析：'+ex:'')}
  if(sentence){lastSentence=sentence;$('#voiceBox').classList.remove('hidden');$('#voiceTarget').textContent=sentence;$('#voiceResult').className='voice-result';$('#voiceResult').textContent='尚未進行朗讀評分。';speak(sentence)}
  updateMeta()}
function select(chip){if(chip.disabled)return;if(selected===chip){chip.classList.remove('selected');selected=null;return}document.querySelectorAll('.chip.selected').forEach(c=>c.classList.remove('selected'));chip.classList.add('selected');selected=chip}
function clearOver(){document.querySelectorAll('.drop.over').forEach(d=>d.classList.remove('over'))}
$('#bank').addEventListener('pointerdown',e=>{const c=e.target.closest('.chip');if(!c||c.disabled||e.button>0)return;e.preventDefault();drag={chip:c,x:e.clientX,y:e.clientY,ghost:null}});
window.addEventListener('pointermove',e=>{if(!drag)return;if(!drag.ghost){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;const g=drag.chip.cloneNode(true);g.classList.add('ghost');g.classList.remove('selected');document.body.append(g);drag.ghost=g;drag.chip.classList.add('dragging')}
  drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';clearOver();const el=document.elementFromPoint(e.clientX,e.clientY);const d=el&&el.closest('.drop:not(.ok)');if(d)d.classList.add('over');
  if(e.clientY<70)window.scrollBy(0,-14);else if(e.clientY>innerHeight-70)window.scrollBy(0,14)});
function endDrag(e,cancel){if(!drag)return;const d=drag;drag=null;d.chip.classList.remove('dragging');clearOver();
  if(d.ghost){d.ghost.remove();justDragged=true;setTimeout(()=>justDragged=false,0);if(cancel)return;const el=document.elementFromPoint(e.clientX,e.clientY),drop=el&&el.closest('.drop');if(drop)place(d.chip.dataset.key,+drop.dataset.i)}}
window.addEventListener('pointerup',e=>endDrag(e,false));window.addEventListener('pointercancel',e=>endDrag(e,true));
$('#bank').addEventListener('click',e=>{const c=e.target.closest('.chip');if(c&&!justDragged)select(c)});
$('#passage').addEventListener('click',e=>{const d=e.target.closest('.drop');if(!d||d.classList.contains('ok'))return;if(!selected){feedback(false,'請先點選或拖曳上方 Word Bank 的單字。');return}place(selected.dataset.key,+d.dataset.i)});
$('#passage').addEventListener('keydown',e=>{const d=e.target.closest('.drop');if(d&&(e.key==='Enter'||e.key===' ')){e.preventDefault();d.click()}});
function norm(s){return String(s).trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ')}
function speak(text){if(!('speechSynthesis'in window))return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=.85;speechSynthesis.speak(u)}
function similarity(a,b){a=norm(a).replace(/[^a-z0-9' ]/g,'').split(' ').filter(Boolean);b=norm(b).replace(/[^a-z0-9' ]/g,'').split(' ').filter(Boolean);const used=new Set;let hit=0;for(const w of a){const j=b.findIndex((x,i)=>x===w&&!used.has(i));if(j>=0){hit++;used.add(j)}}return Math.round(100*hit/Math.max(a.length,b.length,1))}
function startMic(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){$('#voiceResult').textContent='此瀏覽器不支援語音辨識，建議使用 Chrome。';return}recognition=new SR;recognition.lang='en-US';recognition.interimResults=false;$('#voiceResult').textContent='正在聆聽，請朗讀完整句子…';recognition.onresult=e=>{const said=e.results[0][0].transcript,score=similarity(lastSentence,said);$('#voiceResult').className='voice-result '+(score>=80?'good':'retry');$('#voiceResult').textContent=`辨識：${said}\n正確率：${score}%`};recognition.onerror=e=>$('#voiceResult').textContent='語音辨識未完成：'+e.error;recognition.start()}
function clearPanels(){$('#feedback').className='feedback hidden';$('#reference').classList.add('hidden');$('#voiceBox').classList.add('hidden')}
function finish(){try{recognition&&recognition.abort()}catch(e){}if('speechSynthesis'in window)speechSynthesis.cancel();$('#quiz').classList.add('hidden');$('#result').classList.remove('hidden');const rows=[...wrong.values()];
  $('#summary').innerHTML=`<div class="stat">實際作答<b>${attempted.size}</b></div><div class="stat">一次答對<b>${firstTry.size}</b></div><div class="stat">曾答錯<b>${rows.length}</b></div>`;
  $('#wrongList').innerHTML=rows.length?rows.map((r,n)=>`<div class="wrong-card"><b>${n+1}. 第 ${r.set.set} 篇・第 ${label(r.set,r.i)} 格</b><p>作答：${r.attempts.map(esc).join('；')}</p><p>答案：${esc(r.set.answers[r.i]+'. '+r.set.options[r.set.answers[r.i]])}</p></div>`).join(''):(attempted.size?'<div class="feedback ok">🎉 本輪全部一次答對！</div>':'<p class="muted">本輪尚未作答，因此不登錄成績。</p>');
  $('#download').classList.toggle('hidden',!rows.length);window.scrollTo(0,0);
  if(attempted.size)document.dispatchEvent(new CustomEvent('quiz-result-ready',{detail:{total:attempted.size,correct:firstTry.size,wrong:rows.length,mistakeQuestionNumbers:rows.map(r=>`${r.set.set}-${label(r.set,r.i)}`).join(', ')}}))}
$('#next').onclick=()=>{clearPanels();if(++setIdx>=sets.length){finish();return}render();$('#quiz').scrollIntoView({behavior:'smooth'})};
$('#finish').onclick=finish;$('#restart').onclick=()=>location.reload();$('#speak').onclick=()=>speak(lastSentence);$('#mic').onclick=startMic;
$('#download').onclick=async()=>{const rows=[...wrong.values()];if(!rows.length)return;try{if(!window.docx)await new Promise((ok,fail)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/docx@9.5.1/dist/index.iife.js';s.onload=ok;s.onerror=fail;document.head.append(s)});
  const{Document,Packer,Paragraph,HeadingLevel}=window.docx,children=[new Paragraph({text:`${Q.docxPrefix||''}${Q.unit} ${Q.title} 錯題紀錄`,heading:HeadingLevel.TITLE})];
  rows.forEach(r=>{const a=r.set.answers[r.i];children.push(new Paragraph({text:`第 ${r.set.set} 篇・第 ${label(r.set,r.i)} 格`,heading:HeadingLevel.HEADING_2}),new Paragraph(r.set.sentences&&r.set.sentences[r.i]?r.set.sentences[r.i].replace(r.set.options[a],'_____'):''),new Paragraph('作答：'+r.attempts.join('；')),new Paragraph('答案：'+a+'. '+r.set.options[a]))});
  const blob=await Packer.toBlob(new Document({sections:[{children}]})),url=URL.createObjectURL(blob),el=document.createElement('a');el.href=url;el.download=`${Q.unit}_文意選填_錯題.docx`;el.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(e){alert('目前無法產生 DOCX，請稍後再試。')}};
render();
})();
