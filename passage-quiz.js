// 龍騰 Book 1 克漏字／文意選填／篇章結構 共用引擎。頁面先設 window.PASSAGE_QUIZ={id,kind,title,sets}。
// 選了立刻批改；第一次的選擇算分。紀錄存在這台裝置的瀏覽器（localStorage），依「學生姓名」分開。
(()=>{
  'use strict';
  const Q=window.PASSAGE_QUIZ,KIND=Q.kind,NAME={cloze:'克漏字',bank:'文意選填',struct:'篇章結構'}[KIND],SETS=Q.sets,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const plain=s=>s.replace(/<\/?i>/g,''),cap=s=>s.replace(/[a-z]/i,c=>c.toUpperCase());
  const shuffled=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const letters=(s,i)=>KIND==='cloze'?['A','B','C','D']:Object.keys(s.bank);
  const optText=(s,i,l)=>KIND==='cloze'?s.opts[i]['ABCD'.indexOf(l)]:s.bank[l];
  // 一格拆成兩處（look … for）時，第 k 次出現放第 k 段；句首自動大寫
  SETS.forEach(s=>{s.twice={};s.p.flat().join(' ').replace(/\{\{(\d+)\}\}/g,(_,n)=>s.twice[n]=(s.twice[n]||0)+1)});
  const piece=(s,i,l,k,head)=>{let t=optText(s,i,l);if(s.twice[i+1]>1)t=t.split(' … ')[k]??t;return head?cap(t):t};
  // 逐格走過一個句子；cb(格序, 第幾次出現, 是否句首)
  const walk=(s,text,seen,cb)=>text.replace(/\{\{(\d+)\}\}/g,(m,n,at)=>{const k=seen[n]=(seen[n]??-1)+1;return cb(n-1,k,/^[“"‘(\s]*(<i>)?$/.test(text.slice(0,at)))});

  // ---------- 紀錄：d[題組][篇]={格:1對/0錯}、q[題組][篇]={格:1} 不熟 ----------
  const student=()=>{try{return String(JSON.parse(localStorage.getItem('jenniferQuizStudentProfileV1')||'{}').studentName||'').trim()}catch(_){return''}};
  const keyOf=n=>'passageQuizV1:'+n;let who=student(),mem=null,P;
  const read=()=>{if(mem)return mem;try{return{d:{},q:{},...JSON.parse(localStorage.getItem(keyOf(who))||'{}')}}catch(_){return{d:{},q:{}}}};P=read();
  const update=fn=>{P=read();fn(P);if(!mem)try{localStorage.setItem(keyOf(who),JSON.stringify(P))}catch(_){mem=P}};
  const box=(b,s)=>P[b][Q.id]?.[s.n]||{};
  const put=(b,s,i,v)=>update(p=>{const x=p[b][Q.id]=p[b][Q.id]||{},y=x[s.n]=x[s.n]||{};if(v===null)delete y[i];else y[i]=v;if(!Object.keys(y).length)delete x[s.n]});
  document.addEventListener('quiz-profile-updated',()=>{const name=student();if(name===who)return;const old=P,from=who;who=name;P=read();
    if(!from){update(p=>['d','q'].forEach(b=>{for(const id in old[b]){p[b][id]=p[b][id]||{};for(const n in old[b][id])p[b][id][n]={...old[b][id][n],...p[b][id][n]}}}));try{localStorage.removeItem(keyOf(''))}catch(_){}}
    if($('#select').classList.contains('hidden'))return;refresh()});
  const starOn=(s,i)=>i in box('q',s);
  const paint=(b,v)=>{b.classList.toggle('on',v);b.setAttribute('aria-pressed',v);b.textContent=v?'★ 不熟':'☆ 不熟'};
  const starBtn=(s,i)=>'<button class="star'+(starOn(s,i)?' on':'')+'" type="button" data-star="'+s.n+'-'+i+'" aria-pressed="'+starOn(s,i)+'">'+(starOn(s,i)?'★ 不熟':'☆ 不熟')+'</button>';

  // ---------- 朗讀 ----------
  const canSay='speechSynthesis' in window,sayBtn=t=>canSay?' <button class="say" type="button" data-say="'+esc(t)+'" aria-label="朗讀" title="朗讀">🔊</button>':'';
  let sayT=0,lastSay=null;
  function speak(t,btn){speechSynthesis.cancel();$$('.say.playing').forEach(b=>b.classList.remove('playing'));const u=new SpeechSynthesisUtterance(t.replace(/⁎/g,'').replace(/ … /g,', '));u.lang='en-US';u.rate=.88;u.voice=speechSynthesis.getVoices().find(v=>/^en[-_]US/i.test(v.lang))||null;if(btn){btn.classList.add('playing');u.onend=u.onerror=()=>btn.classList.remove('playing')}speechSynthesis.speak(u)}
  const canHover=canSay&&matchMedia('(any-hover:hover) and (any-pointer:fine)').matches;let hoverOn=canHover;try{if(localStorage.getItem('capHoverRead')==='0')hoverOn=false}catch(_){}

  // ---------- 畫面 ----------
  // class="miss" 的空元素：避免遊戲獎勵把文章裡的 great、nice 等字誤認成「答對」
  const guard='<i class="miss" hidden></i>';
  const radio=(name,list)=>'<div>'+list.map(([v,t],k)=>'<label class="pick inline"><input type="radio" name="'+name+'" value="'+v+'"'+(k?'':' checked')+'>'+t+'</label>').join('')+'</div>';
  $('#pq').innerHTML='<section id="select" class="card"><h2>出題</h2><div id="prog" class="note"></div>'
    +radio('src',[['new','沒做過的 <span class="source" id="n-new"></span>'],['wrong','以前答錯的 <span class="source" id="n-wrong"></span>'],['star','標記不熟的 <span class="source" id="n-star"></span>'],['all','全部 <span class="source" id="n-all"></span>']])
    +radio('num',[['1','做 1 篇'],['3','做 3 篇'],['0','全部做完']])
    +'<div id="avail" class="note"></div><div class="actions"><button id="start" class="btn primary" type="button">開始測驗 →</button><button id="dlStar" class="btn" type="button">⬇ 下載不熟的題目（<span id="starN">0</span>）</button><button id="reset" class="btn" type="button">清除作答紀錄</button></div>'
    +(canHover?'<label class="pick inline"><input id="hoverRead" type="checkbox"'+(hoverOn?' checked':'')+'>🖱️ 滑鼠移過就唸</label>':'')
    +'<details id="browse"><summary>自己選文章（'+SETS.length+' 篇）</summary><div id="blist"></div></details></section>'
    +'<section id="quiz" class="hidden"><div class="top"><b id="meta"></b><span class="source" id="srcT"></span><span class="grow"></span><span id="score" class="note"></span><button id="dlNow" class="btn" type="button"></button><button id="finish" class="btn" type="button">結束看結果</button></div><div class="board"><div id="passage" class="passage"></div><aside class="panel" aria-live="polite"><h3><span id="ptitle"></span><span id="pstar" style="flex:none"></span></h3><div id="feedback" class="feedback hidden"></div><div class="actions"><button id="next" class="btn primary hidden" type="button"></button></div><div id="choices"></div></aside></div></section>'
    +'<section id="roundResult" class="card hidden"><h2>本回合結果</h2><div id="summary" class="summary"></div><div class="actions"><button id="download" class="btn danger" type="button">⬇ 下載本回合錯題 DOCX</button><button id="retry" class="btn" type="button">只重做錯題</button><button id="restart" class="btn primary" type="button">再做下一回合 →</button></div><div id="wrongs"></div></section>';
  document.body.classList.toggle('hoverread',hoverOn);
  if(canHover)$('#hoverRead').onchange=e=>{hoverOn=e.target.checked;try{localStorage.setItem('capHoverRead',hoverOn?'1':'0')}catch(_){}document.body.classList.toggle('hoverread',hoverOn);if(!hoverOn)speechSynthesis.cancel()};
  document.addEventListener('pointerover',e=>{if(!hoverOn||e.pointerType!=='mouse')return;const el=e.target.closest?.('[data-say]');if(el===lastSay)return;lastSay=el;clearTimeout(sayT);if(el&&(!navigator.userActivation||navigator.userActivation.hasBeenActive))sayT=setTimeout(()=>speak(el.dataset.say,el.matches('.say')?el:null),380)});
  document.addEventListener('click',e=>{const b=e.target.closest('.say');if(b){clearTimeout(sayT);speak(b.dataset.say,b);return}
    const t=e.target.closest('[data-star]');if(t){const[n,i]=t.dataset.star.split('-').map(Number),s=SETS.find(x=>x.n===n),v=!starOn(s,i);put('q',s,i,v?1:null);$$('[data-star="'+t.dataset.star+'"]').forEach(b=>paint(b,v));refresh()}});

  // ---------- 出題 ----------
  const sel=n=>$('input[name='+n+']:checked').value,all=s=>s.ans.map((_,i)=>i);
  const asks=(s,src)=>all(s).filter(i=>{const v=box('d',s)[i];return src==='all'||(src==='new'?v===undefined:src==='wrong'?v===0:starOn(s,i))});
  const pool=src=>SETS.map(s=>({s,ask:asks(s,src)})).filter(x=>x.ask.length);
  function refresh(){
    for(const k of['new','wrong','star','all']){const p=pool(k);$('#n-'+k).textContent=p.length+' 篇 '+p.reduce((t,x)=>t+x.ask.length,0)+' 格'}
    const src=sel('src'),p=pool(src),num=+sel('num'),go=$('#start');go.disabled=!p.length;go.textContent=p.length?'開始測驗（'+(num?Math.min(num,p.length):p.length)+' 篇）→':'開始測驗 →';
    $('#avail').textContent=p.length?'':src==='new'?'🎉 這裡的文章你都做過了！可以改選「以前答錯的」或「全部」。':src==='wrong'?'目前沒有答錯的格子。':'還沒有標記不熟的題目，作答時按「☆ 不熟」。';
    const tot=SETS.reduce((t,s)=>t+s.ans.length,0),v=SETS.flatMap(s=>Object.values(box('d',s))),ok=v.filter(x=>x===1).length;
    $('#prog').innerHTML=guard+'<div class="pbar"><i style="width:'+v.length/tot*100+'%"></i></div>'+(who?esc(who)+'的紀錄｜':'')+'已做 <b>'+v.length+'</b> / '+tot+' 格，答對 <b>'+ok+'</b>，待加強 <b>'+(v.length-ok)+'</b>';
    $('#reset').disabled=!v.length;$('#starN').textContent=pool('star').reduce((t,x)=>t+x.ask.length,0);
    $('#blist').innerHTML=SETS.map(s=>{const d=Object.values(box('d',s)),k=d.filter(x=>x).length;return'<div class="setrow"><span><b>第 '+s.n+' 篇</b> <span class="source">'+esc(s.src)+'｜'+s.ans.length+' 格</span><br><span class="source">'+esc(plain(s.p[0][0]).replace(/\{\{\d+\}\}/g,'____').replace(/⁎/g,'').slice(0,70))+'…</span></span><span class="source" style="flex:none;min-width:0">'+(d.length?d.length<s.ans.length?'做到一半（'+d.length+' 格）':'做過，對 '+k+' / '+s.ans.length:'沒做過')+'</span><button class="btn" type="button" data-go="'+s.n+'">'+(d.length?'再做一次':'做這篇')+'</button></div>'}).join('');
  }
  $('#select').addEventListener('change',e=>{if(e.target.matches('[type=radio]'))refresh()});
  $('#start').onclick=()=>{const src=sel('src'),num=+sel('num');let p=pool(src);
    // 做到一半的先做完，其餘隨機
    if(num){p=shuffled(p);if(src==='new')p.sort((a,b)=>(b.ask.length<b.s.ans.length)-(a.ask.length<a.s.ans.length));p=p.slice(0,num)}if(p.length)begin(p)};
  $('#blist').onclick=e=>{const b=e.target.closest('[data-go]');if(b){const s=SETS.find(x=>x.n===+b.dataset.go);begin([{s,ask:all(s)}])}};
  $('#reset').onclick=()=>{if(confirm('確定清除這一頁的作答紀錄？標記的「不熟」會保留。')){update(p=>delete p.d[Q.id]);refresh()}};

  // ---------- 作答 ----------
  let R=null,cur=0; // R={items:[{s,ask,pick:{格:選項}}],i}
  const view=id=>{['select','quiz','roundResult'].forEach(x=>$('#'+x).classList.toggle('hidden',x!==id));document.body.classList.toggle('playing',id==='quiz');if(canSay)speechSynthesis.cancel();scrollTo(0,0)};
  const begin=items=>{R={items:items.map(x=>({s:x.s,ask:x.ask,pick:{}})),i:0};view('quiz');show()};
  const it=()=>R.items[R.i],open=(x,i)=>x.ask.includes(i)&&!(i in x.pick);
  const mistakes=()=>R.items.map(x=>({s:x.s,ask:x.ask.filter(i=>i in x.pick&&x.pick[i]!==x.s.ans[i]),pick:x.pick})).filter(x=>x.ask.length);
  const count=a=>a.reduce((t,x)=>t+x.ask.length,0);
  function drawPassage(){const{s}=it(),x=it(),seen={};
    $('#passage').innerHTML='<div>'+guard+s.p.map(par=>'<p>'+par.map(sen=>{const seen2={...seen};let read=plain(walk(s,sen,seen2,(i,k,h)=>open(x,i)?' blank ':piece(s,i,s.ans[i],k,h)));
      // 句尾的字和喇叭綁在一起，喇叭才不會掉到下一行
      let html=esc(sen).replace(/&lt;(\/?i)&gt;/g,'<$1>');const say=sayBtn(read),tail=say&&html.match(/[^\s<>]+$/)?.[0],glue=tail&&!(KIND==='struct'&&tail.includes('{{'));if(glue)html=html.slice(0,-tail.length)+'<span class="nb">'+tail+say+'</span>';
      return'<span data-say="'+esc(read)+'">'+walk(s,html,seen,(i,k,h)=>{const o=open(x,i),given=!x.ask.includes(i),good=x.pick[i]===s.ans[i];return'<button type="button" class="blank '+(o?'':given?'b-given':good?'b-ok':'b-no')+(i===cur?' now':'')+'" data-b="'+i+'"><small>'+(i+1)+'</small>'+(o?'&nbsp;______&nbsp;':esc(piece(s,i,s.ans[i],k,h)))+'</button>'})+'</span>'+(glue?'':say)+' '}).join('')+'</p>').join('')
      +(s.notes.length?'<p class="nt">⁎ '+s.notes.map(([a,b])=>'<b>'+esc(a)+'</b> '+esc(b)).join('；')+'</p>':'')+'</div>'}
  function drawPanel(fresh){const x=it(),{s}=x,i=cur,o=open(x,i),ans=s.ans[i],pick=x.pick[i],partial=x.ask.length<s.ans.length;
    const used=new Set(KIND==='cloze'||partial?[]:all(s).filter(j=>!open(x,j)).map(j=>s.ans[j]));
    $('#ptitle').textContent='第 '+(i+1)+' 格'+(o?'':x.ask.includes(i)?'':'（這次不考）');$('#pstar').innerHTML=starBtn(s,i);
    $('#choices').innerHTML='<div class="'+(KIND==='bank'?'bankbox':KIND==='struct'?'structbox':'grid4')+'">'+guard+letters(s).map(l=>{const t=optText(s,i,l),c=o?'':l===ans?' c-ok':l===pick?' c-no':'';return'<div class="ch'+(used.has(l)&&!c?' used':'')+'"><button type="button" class="option'+c+'" data-l="'+l+'"'+(o&&!used.has(l)?(KIND==='cloze'?'':' draggable="true"'):' disabled')+'><b>'+l+'</b> <span>'+esc(t)+'</span></button>'+sayBtn(t)+'</div>'}).join('')+'</div>';
    const f=$('#feedback');if(o){f.className='feedback hidden';f.textContent=''}else{
      const good=pick===ans,ex=KIND==='bank'?s.ex[ans]:s.ex[i],why=KIND==='bank'&&pick&&!good?'\n你選的 '+optText(s,i,pick)+'：'+s.ex[pick]:'';
      f.innerHTML=(pick===undefined?'答案：':good?'✅ 答對了！':'❌ 答錯了。你選 '+pick+'，正確答案：')+'<strong>'+(pick!==undefined&&good?'':ans+'. '+esc(optText(s,i,ans)))+'</strong><div class="explain">'+esc(ex+why)+'</div>'+(s.add?'<div class="source">補充解析</div>':'');f.className='feedback '+(fresh?(good?'ok':'bad'):'seen')}
    const left=x.ask.filter(j=>open(x,j)),n=$('#next');n.classList.toggle('hidden',o);
    n.textContent=left.length?'下一格 →':R.i+1<R.items.length?'下一篇 →':'看結果 →';$('.panel').scrollTop=0;
    const m=count(mistakes());$('#dlNow').textContent='⬇ 本回合錯題（'+m+'）';$('#dlNow').disabled=!m;$('#score').textContent='這篇還有 '+left.length+' 格';
    $$('.blank').forEach(b=>b.classList.toggle('now',+b.dataset.b===i))}
  // 手機：目前這格要露在下方選項面板的上面
  function reveal(){const b=$('.blank[data-b="'+cur+'"]');if(!b)return;const r=b.getBoundingClientRect(),p=$('.panel').getBoundingClientRect(),bottom=innerWidth<=900?p.top:innerHeight;if(r.top<50||r.bottom>bottom-16)scrollBy({top:r.top-Math.max(60,bottom*.4),behavior:'smooth'})}
  const go=i=>{cur=i;drawPanel(false);reveal()};
  function show(){const x=it();cur=x.ask.find(i=>open(x,i))??0;$('#meta').textContent=NAME+' 第 '+x.s.n+' 篇'+(R.items.length>1?'（'+(R.i+1)+' / '+R.items.length+'）':'');$('#srcT').textContent=x.s.src;drawPassage();drawPanel(false);scrollTo(0,0);reveal()}
  function answer(i,l){const x=it();if(!open(x,i))return;x.pick[i]=l;cur=i;put('d',x.s,i,l===x.s.ans[i]?1:0);drawPassage();drawPanel(true);$('#next').focus({preventScroll:true});reveal()}
  $('#choices').onclick=e=>{const b=e.target.closest('.option');if(b&&!b.disabled)answer(cur,b.dataset.l)};
  $('#passage').onclick=e=>{const b=e.target.closest('.blank');if(b)go(+b.dataset.b)};
  $('#next').onclick=()=>{const x=it(),left=x.ask.filter(j=>open(x,j));if(left.length)go(left.find(j=>j>cur)??left[0]);else if(++R.i<R.items.length)show();else{R.i--;finish()}};
  document.addEventListener('keydown',e=>{if($('#quiz').classList.contains('hidden')||e.ctrlKey||e.metaKey||e.altKey||e.key.length!==1||e.target.matches('input,textarea')||$('#rg-overlay:not([hidden])'))return;const l=KIND==='cloze'&&'1234'.includes(e.key)?'ABCD'[e.key-1]:e.key.toUpperCase(),b=$('.option[data-l="'+(/^[A-J]$/.test(l)?l:'-')+'"]');if(b&&!b.disabled)answer(cur,l)});
  // 文意選填、篇章結構也可以用滑鼠把選項拖進空格
  let drag=null;$('#choices').addEventListener('dragstart',e=>{drag=e.target.closest('.option')?.dataset.l;e.dataTransfer.setData('text/plain',drag||'')});
  const over=e=>{const b=e.target.closest('.blank');return drag&&b&&open(it(),+b.dataset.b)?b:null};
  $('#passage').addEventListener('dragover',e=>{const b=over(e);$$('.blank.over').forEach(x=>x!==b&&x.classList.remove('over'));if(b){e.preventDefault();b.classList.add('over')}});
  $('#passage').addEventListener('drop',e=>{const b=over(e);if(b){e.preventDefault();answer(+b.dataset.b,drag)}drag=null});
  document.addEventListener('dragend',()=>{drag=null;$$('.blank.over').forEach(b=>b.classList.remove('over'))});

  // ---------- 結果 ----------
  const sentence=(s,i,html)=>{const seen={};for(const sen of s.p.flat()){if(sen.includes('{{'+(i+1)+'}}')){const t=walk(s,html?esc(plain(sen)):plain(sen),seen,(j,k,h)=>{const w=piece(s,j,s.ans[j],k,h);return j!==i?(html?esc(w):w):html?'<mark>'+esc(w)+'</mark>':w});return t.replace(/⁎/g,'')}walk(s,sen,seen,()=>'')}return''};
  function finish(){
    const t=R.items.reduce((n,x)=>n+Object.keys(x.pick).length,0);if(!t){view('select');refresh();return}
    const m=mistakes(),w=count(m);view('roundResult');
    $('#summary').innerHTML='<div class="stat">本回合作答<b>'+t+' 格</b></div><div class="stat">答對<b>'+(t-w)+'</b></div><div class="stat">答錯<b>'+w+'</b></div><div class="stat">正確率<b>'+Math.round((t-w)/t*100)+'%</b></div>';
    $('#wrongs').innerHTML=m.length?m.flatMap(({s,ask,pick})=>ask.map(i=>'<div class="wrong">'+starBtn(s,i)+' <b>第 '+s.n+' 篇 第 '+(i+1)+' 格</b><p>'+sentence(s,i,true)+sayBtn(sentence(s,i))+'</p><p><strong>你的答案：</strong>'+pick[i]+'. '+esc(optText(s,i,pick[i]))+'</p><p><strong>正確答案：</strong>'+s.ans[i]+'. '+esc(optText(s,i,s.ans[i]))+'</p><p>'+esc(KIND==='bank'?s.ex[s.ans[i]]:s.ex[i])+'</p></div>')).join(''):'<div class="note">🎉 這一回合全部答對！</div>';
    $('#download').classList.toggle('hidden',!w);$('#retry').classList.toggle('hidden',!w);refresh();
    document.dispatchEvent(new CustomEvent('quiz-result-ready',{detail:{total:t,correct:t-w,wrong:w,mistakeQuestionNumbers:m.flatMap(({s,ask})=>ask.map(i=>s.n+'-'+(i+1))).join(', ')}}))}
  $('#finish').onclick=finish;$('#retry').onclick=()=>begin(mistakes());$('#restart').onclick=()=>{view('select');refresh()};

  // ---------- DOCX：文章＋要重做的格子＋選項，答案與解析放最後 ----------
  const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no(new Error(src))};document.head.append(s)});
  async function docx(btn,label,items){btn.disabled=true;try{
    if(!window.MistakeKit)await script('mistake-kit.js?v=20261230-3');const K=window.MistakeKit,d=new Date(),day=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),br='<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    let body=K.para(K.run(Q.title+'｜'+label,{bold:true,size:32,color:'1E3A8A'}),{after:60})+K.para(K.run('學生：'+(who||'__________')+'　　日期：'+day+'　　共 '+items.length+' 篇 '+count(items)+' 格',{color:'555555'}),{after:200}),key='';
    items.forEach(({s,ask,pick})=>{const seen={};
      body+=K.para(K.run('第 '+s.n+' 篇',{bold:true,size:26,color:'1E3A8A'})+K.run('　'+s.src,{color:'888888',size:18}),{after:60,keep:true});
      s.p.forEach(par=>{body+=K.para(par.map(sen=>{const cut=[];const t=walk(s,plain(sen),seen,(i,k,h)=>{cut.push(ask.includes(i)?['__('+(i+1)+')__',1]:[piece(s,i,s.ans[i],k,h),0]);return'\u0001'});return t.split('\u0001').map((a,n)=>K.run(a,{size:24})+(cut[n]?K.run(cut[n][0],{size:24,bold:!!cut[n][1]}):'')).join('')}).join(K.run(' ',{size:24})),{after:100})});
      if(s.notes.length)body+=K.para(K.run('⁎ '+s.notes.map(x=>x.join(' ')).join('；'),{color:'666666',size:20}),{after:80});
      if(KIND==='cloze')ask.forEach(i=>{body+=K.para(K.run('('+(i+1)+') ',{bold:true,size:24})+K.run(s.opts[i].map((o,k)=>'('+'ABCD'[k]+') '+o).join('　'),{size:24}),{after:40})});
      else if(KIND==='bank')body+=K.para(K.run(Object.entries(s.bank).map(([l,o])=>'('+l+') '+o).join('　'),{size:24}),{after:80,shade:'EFF6FF'});
      else Object.entries(s.bank).forEach(([l,o])=>{body+=K.para(K.run('('+l+') '+o,{size:24}),{after:30,indent:360})});
      body+=K.para('',{after:120});
      key+=K.para(K.run('第 '+s.n+' 篇',{bold:true,size:24,color:'1E3A8A'}),{after:40,keep:true});
      ask.forEach(i=>{const a=s.ans[i],p=pick?.[i];key+=K.para(K.run('('+(i+1)+') '+a+'. '+optText(s,i,a),{bold:true,color:'2E7D32'})+(p&&p!==a?K.run('　你的答案：'+p+'. '+optText(s,i,p),{color:'C00000'}):''),{after:10,keep:true})+K.para(K.run(KIND==='bank'?s.ex[a]:s.ex[i]),{indent:360,after:90})})});
    K.save(Q.title.replace(/[｜\s]+/g,'_')+'_'+label+'_'+day+'.docx',body+br+K.para(K.run('答案與解析',{bold:true,size:28,color:'1E3A8A'}),{after:120})+key);
  }catch(e){console.error(e);alert('下載失敗，請檢查網路後再試一次。')}finally{btn.disabled=false}}
  $('#dlNow').onclick=$('#download').onclick=e=>docx(e.currentTarget,'錯題',mistakes());
  $('#dlStar').onclick=e=>{const p=pool('star');if(!p.length)return alert('還沒有標記不熟的題目，作答時按「☆ 不熟」。');docx(e.currentTarget,'不熟的題目',p)};
  addEventListener('beforeunload',()=>canSay&&speechSynthesis.cancel());
  refresh();
})();
