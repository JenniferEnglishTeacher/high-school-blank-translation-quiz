// 會考詞彙題 69 章：學習區標記、Quiz 出題、作答紀錄與 DOCX 下載。
// 單章頁直接載入該章資料；綜合頁（window.CAP_META）需要哪一章才載入哪一章。
// 紀錄存在這台裝置的瀏覽器（localStorage），依「學生姓名」分開。
(()=>{
  'use strict';
  const V=window.CAP_WORDS_V||'',KIND=['單字片語選擇題','一字多義題'],$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
  const D=window.CAP_WORDS=window.CAP_WORDS||{},ALL=!!window.CAP_META;
  const META=ALL?Object.fromEntries(window.CAP_META.map(([n,range,q])=>[n,{range,q}])):Object.fromEntries(Object.keys(D).map(n=>[n,{range:D[n].range,q:D[n].quiz.length}]));
  const ONLY=ALL?0:+Object.keys(D)[0],PAGE=$('#title').textContent;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const shuffled=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  // 用內容當編號：以後題號變動，紀錄仍然對得上
  const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)};
  const qid=q=>q.id||(q.id=hash(q.q+'|'+q.o[q.a])),wid=r=>r.id||(r.id=hash(r.t+'|'+r.s));

  // ---------- 紀錄：d=作答（1 答對＋2 一字多義）、q=不熟題目（0/1 題型）、w=不熟單字 ----------
  const student=()=>{try{return String(JSON.parse(localStorage.getItem('jenniferQuizStudentProfileV1')||'{}').studentName||'').trim()}catch(_){return''}};
  const keyOf=name=>'capWordsV1:'+name,empty=()=>({d:{},q:{},w:{}});
  let who=student(),mem=null;
  const read=name=>{if(mem)return mem;try{return{...empty(),...JSON.parse(localStorage.getItem(keyOf(name))||'{}')}}catch(_){return empty()}};
  let P=read(who);
  const update=fn=>{P=read(who);fn(P);if(!mem)try{localStorage.setItem(keyOf(who),JSON.stringify(P))}catch(_){mem=P}};
  const put=(box,ch,id,v)=>update(p=>{const b=p[box][ch]=p[box][ch]||{};if(v===null)delete b[id];else b[id]=v;if(!Object.keys(b).length)delete p[box][ch]});
  const size=box=>Object.values(P[box]).reduce((t,b)=>t+Object.keys(b).length,0);
  // 第一次輸入姓名時，把還沒有姓名的紀錄帶過去
  document.addEventListener('quiz-profile-updated',()=>{const name=student();if(name===who)return;const old=P,from=who;who=name;
    if(!from){update(p=>['d','q','w'].forEach(k=>{for(const ch in old[k])p[k][ch]={...old[k][ch],...p[k][ch]}}));try{localStorage.removeItem(keyOf(''))}catch(_){}}
    P=read(who);refresh();window.LEARN_RENDER?.()});

  // ---------- 載入 ----------
  const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no(new Error(src))};document.head.append(s)});
  const loadCh=list=>Promise.all(list.filter(n=>!D[n]).map(n=>script('cap-words-'+String(n).padStart(2,'0')+'-data.js?v='+V)));
  const kit=async()=>{if(!window.MistakeKit)await script('mistake-kit.js?v='+V);return window.MistakeKit};
  const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
  async function busy(btn,fn){const t=btn.innerHTML;btn.disabled=true;try{await fn()}catch(e){console.error(e);alert('載入失敗，請檢查網路後再試一次。')}finally{btn.disabled=false;btn.innerHTML=t;refresh()}}

  // ---------- DOCX ----------
  const zhRuns=(K,t,o)=>String(t).split(/(【[^【】]*】)/).filter(Boolean).map(x=>K.run(x,x[0]==='【'?{...o,bold:true,color:'0F766E'}:o)).join('');
  const headDoc=(K,title,sub)=>K.para(K.run(title,{bold:true,size:32,color:'0F766E'}),{after:60})+K.para(K.run('學生：'+(who||'__________')+'　　日期：'+today()+'　　'+sub,{color:'555555'}),{after:200});
  async function wordsDocx(items){ // items: [章, 單字列]
    const K=await kit(),W=[2500,1150,2100,5000,3950];
    const cell=(x,w,fill)=>'<w:tc><w:tcPr><w:tcW w:w="'+w+'" w:type="dxa"/>'+(fill?'<w:shd w:val="clear" w:color="auto" w:fill="'+fill+'"/>':'')+'</w:tcPr>'+K.para(x,{after:20})+'</w:tc>';
    const bd=['top','left','bottom','right','insideH','insideV'].map(b=>'<w:'+b+' w:val="single" w:sz="4" w:space="0" w:color="B7CBC9"/>').join('');
    let body=headDoc(K,'會考詞彙｜不熟的單字片語','共 '+items.length+' 個字義');
    for(const ch of [...new Set(items.map(x=>x[0]))]){
      body+=K.para(K.run('第 '+ch+' 章　'+META[ch].range,{bold:true,size:26}),{after:80});
      body+='<w:tbl><w:tblPr><w:tblW w:w="14700" w:type="dxa"/><w:tblBorders>'+bd+'</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="90" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>'+W.map(w=>'<w:gridCol w:w="'+w+'"/>').join('')+'</w:tblGrid>'
        +'<w:tr><w:trPr><w:tblHeader/></w:trPr>'+['單字／片語／搭配詞','詞性','中文字意','例句（填空）','例句完整中文'].map((h,i)=>cell(K.run(h,{bold:true,color:'FFFFFF'}),W[i],'0F766E')).join('')+'</w:tr>'
        +items.filter(x=>x[0]===ch).map(([,r],i)=>{const f=i%2?'F0F9F8':'';return'<w:tr><w:trPr><w:cantSplit/></w:trPr>'+cell(K.run(r.t,{bold:true,size:24}),W[0],f)+cell(K.run(r.p.replace(/[()]/g,'')),W[1],f)+cell(K.run(r.z),W[2],f)+cell(K.run(r.s,{size:24}),W[3],f)+cell(zhRuns(K,r.c,{}),W[4],f)+'</w:tr>'}).join('')+'</w:tbl>'+K.para('',{after:160});
    }
    K.save('會考詞彙_不熟的單字_'+today()+'.docx',body,{landscape:true});
  }
  const stem=(K,q)=>{let p=0,x='';(q.m||[]).forEach(([a,b])=>{x+=K.run(q.q.slice(p,a),{size:24})+K.run(q.q.slice(a,b),{size:24,bold:true});p=b});return x+K.run(q.q.slice(p),{size:24})};
  async function quizDocx(items){ // items: [章, 題目]
    const K=await kit();let body=headDoc(K,'會考詞彙題｜不熟的題目','共 '+items.length+' 題');
    items.forEach(([,q],i)=>{body+=K.para(K.run((i+1)+'. ',{bold:true,size:24})+stem(K,q),{after:40,keep:true});q.o.forEach((o,k)=>{body+=K.para(K.run('('+'ABCD'[k]+') '+o,{size:24}),{indent:360,after:k===3?160:10,keep:k<3})})});
    body+='<w:p><w:r><w:br w:type="page"/></w:r></w:p>'+K.para(K.run('答案與解析',{bold:true,size:28,color:'0F766E'}),{after:120});
    items.forEach(([ch,q],i)=>{body+=K.para(K.run((i+1)+'. ('+'ABCD'[q.a]+') '+q.o[q.a],{bold:true})+K.run('　第 '+ch+' 章 第 '+q.n+' 題',{color:'888888',size:18}),{after:10,keep:true})+K.para(K.run(q.x),{indent:360,after:120})});
    K.save('會考詞彙題_不熟的題目_'+today()+'.docx',body);
  }
  const starred=async(box,list,id)=>{const chs=Object.keys(P[box]).map(Number).filter(n=>META[n]).sort((a,b)=>a-b);await loadCh(chs);return chs.flatMap(n=>D[n][list].filter(x=>P[box][n]&&id(x) in P[box][n]).map(x=>[n,x]))};
  const getWords=()=>starred('w','learn',wid),getQs=()=>starred('q','quiz',qid);
  $$('.dlWords').forEach(b=>b.onclick=()=>{if(!size('w'))return alert('還沒有標記單字。請在學習區按「☆ 不熟」。');busy(b,async()=>wordsDocx(await getWords()))});
  $$('.dlQs').forEach(b=>b.onclick=()=>{if(!size('q'))return alert('還沒有標記題目。作答時或在題目清單按「☆ 不熟」。');busy(b,async()=>quizDocx(await getQs()))});

  // ---------- 學習區（cap-vocab-learn.js 會呼叫） ----------
  if(!ALL){
    window.LEARN_DATA=D[ONLY].learn;
    const on=r=>!!(P.w[ONLY]&&wid(r) in P.w[ONLY]);
    window.LEARN_FILTER=r=>!$('#onlyStar').checked||on(r);
    window.LEARN_EXTRA=(r,i)=>'<button class="star'+(on(r)?' on':'')+'" data-w="'+i+'" type="button" aria-pressed="'+on(r)+'">'+(on(r)?'★ 不熟':'☆ 不熟')+'</button>';
    $('#onlyStar').onchange=()=>window.LEARN_RENDER();
    $('#ltable').addEventListener('click',e=>{const b=e.target.closest('[data-w]');if(!b)return;const r=window.LEARN_DATA[+b.dataset.w],v=!on(r);put('w',ONLY,wid(r),v?1:null);paint(b,v);refresh()});
  }
  const paint=(b,v)=>{b.classList.toggle('on',v);b.setAttribute('aria-pressed',v);b.textContent=v?'★ 不熟':'☆ 不熟'};

  // ---------- 出題 ----------
  const sel=name=>$('input[name='+name+']:checked').value,chosen=()=>ALL?$$('.ch').filter(b=>b.checked).map(b=>+b.value):[ONLY];
  const fits=(ch,q,kind,src)=>{if(kind!==''&&q.k!==+kind)return false;const v=P.d[ch]?.[qid(q)];return src==='all'||(src==='new'?v===undefined:src==='wrong'?v!==undefined&&!(v&1):!!(P.q[ch]&&qid(q) in P.q[ch]))};
  function avail(ch,kind,src){
    if(D[ch])return D[ch].quiz.filter(q=>fits(ch,q,kind,src)).length;
    const total=kind===''?META[ch].q:kind==='1'?10:META[ch].q-10;if(src==='all')return total;
    if(src==='star')return Object.values(P.q[ch]||{}).filter(k=>kind===''||k===+kind).length;
    const d=Object.values(P.d[ch]||{}).filter(v=>kind===''||v>>1===+kind);
    return src==='wrong'?d.filter(v=>!(v&1)).length:Math.max(0,total-d.length);
  }
  function refresh(){
    const chs=chosen(),kind=sel('kind'),src=sel('src'),num=+sel('num');
    for(const s of['new','all','wrong','star'])$('#n-'+s).textContent=chs.reduce((t,n)=>t+avail(n,kind,s),0).toLocaleString()+' 題';
    const n=chs.reduce((t,c)=>t+avail(c,kind,src),0),go=$('#start');
    go.disabled=!n;go.textContent=n?'開始測驗（'+(num?Math.min(num,n):n)+' 題）→':'開始測驗 →';
    $('#avail').textContent=n?'':!chs.length?'請至少選一章。':src==='new'?'🎉 這個範圍的題目你都做過了！可以改選「全部題目」或「以前答錯的」，或清除紀錄重新開始。':src==='wrong'?'目前沒有答錯的題目。':'還沒有標記不熟的題目。';
    const all=chs.reduce((t,c)=>t+META[c].q,0),done=chs.reduce((t,c)=>t+Object.keys(P.d[c]||{}).length,0),ok=chs.reduce((t,c)=>t+Object.values(P.d[c]||{}).filter(v=>v&1).length,0);
    $('#prog').innerHTML='<div class="pbar"><i style="width:'+(all?Math.min(100,done/all*100):0)+'%"></i></div>'+(who?esc(who)+'的紀錄｜':'')+'已做 <b>'+done.toLocaleString()+'</b> / '+all.toLocaleString()+' 題，答對 <b>'+ok.toLocaleString()+'</b> 題，待加強 <b>'+(done-ok).toLocaleString()+'</b> 題';
    $('#resetDone').disabled=!done;
    $$('.wn').forEach(e=>e.textContent=size('w'));$$('.qn').forEach(e=>e.textContent=size('q'));
    if(ALL){$('#chCount').textContent='已選 '+chs.length+' 章，共 '+all.toLocaleString()+' 題';$$('.ch').forEach(b=>{const c=Object.keys(P.d[b.value]||{}).length;b.parentElement.querySelector('.source').textContent=c?'已做 '+c+' / '+META[b.value].q:META[b.value].q+' 題'})}
    else if($('#browse').open)browse();
  }
  $('#select').addEventListener('change',e=>{if(e.target.matches('input'))refresh()});
  if(ALL){$('#chAll').onclick=()=>{$$('.ch').forEach(b=>b.checked=true);refresh()};$('#chNone').onclick=()=>{$$('.ch').forEach(b=>b.checked=false);refresh()}}
  $('#resetDone').onclick=()=>{const chs=chosen();if(!confirm('確定清除'+(ALL?'所選 '+chs.length+' 章':'這一章')+'的作答紀錄？標記的「不熟」會保留。'))return;update(p=>chs.forEach(n=>delete p.d[n]));refresh()};
  // 單章：題目清單，可直接標記不熟
  function browse(){$('#blist').innerHTML=D[ONLY].quiz.map((q,i)=>{const v=P.d[ONLY]?.[qid(q)],s=!!(P.q[ONLY]&&qid(q) in P.q[ONLY]);return'<div class="bq"><button class="star'+(s?' on':'')+'" data-q="'+i+'" type="button" aria-pressed="'+s+'">'+(s?'★ 不熟':'☆ 不熟')+'</button><div><b>'+q.n+'.</b> '+esc(q.q).replace(/\n/g,'<br>')+'<div class="source">'+q.o.map((o,k)=>'('+'ABCD'[k]+') '+esc(o)).join('　')+(v===undefined?'':v&1?'　✅ 做過，答對':'　❌ 做過，答錯')+'</div></div></div>'}).join('')}
  if(!ALL){$('#browse').addEventListener('toggle',()=>{if($('#browse').open)browse()});
    $('#blist').addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(!b)return;const q=D[ONLY].quiz[+b.dataset.q],v=!b.classList.contains('on');put('q',ONLY,qid(q),v?q.k:null);paint(b,v);const y=$('#blist').scrollTop;refresh();$('#blist').scrollTop=y})}

  // ---------- 作答 ----------
  let R=null;const view=id=>['select','quiz','roundResult'].forEach(x=>$('#'+x).classList.toggle('hidden',x!==id));const play=on=>{document.body.classList.toggle('playing',on);window.scrollTo(0,0)};
  const begin=(items,retry)=>{R={items,i:0,ans:[],retry};view('quiz');play(true);show()};
  // 單句題：題目和四個選項要在同一個畫面，放不下就縮小字級
  function fit(){const z=$('#quiz'),q=R.items[R.i][1];z.classList.remove('t1','t2');z.classList.toggle('short',Math.max(...q.o.map(o=>o.length))<=(innerWidth<600?14:34));window.scrollTo(0,0);
    const over=()=>z.querySelector('.actions').offsetHeight+$('#answerArea').getBoundingClientRect().bottom>innerHeight;if(over())z.classList.add('t1');if(over()){z.classList.remove('t1');z.classList.add('t2')}}
  addEventListener('resize',()=>{if(R&&!$('#quiz').classList.contains('hidden')&&R.ans.length===R.i)fit()});
  $('#start').onclick=()=>busy($('#start'),async()=>{
    const kind=sel('kind'),src=sel('src'),num=+sel('num');let want=chosen().map(n=>[n,avail(n,kind,src)]);
    if(num){const pick=shuffled(want.flatMap(([n,c])=>Array(c).fill(n))).slice(0,num),t={};pick.forEach(n=>t[n]=(t[n]||0)+1);want=Object.entries(t).map(([n,c])=>[+n,c])}
    want=want.filter(x=>x[1]);await loadCh(want.map(x=>x[0]));
    let items=want.flatMap(([n,c])=>{const a=D[n].quiz.filter(q=>fits(n,q,kind,src));return(num?shuffled(a).slice(0,c):a).map(q=>[n,q])});
    if(num)items=shuffled(items);if(!items.length)return alert('這個範圍目前沒有題目。');begin(items,false)});
  const mistakes=()=>R.ans.map((a,i)=>[...R.items[i],a]).filter(([,q,a])=>a!==q.a);
  const isStar=()=>{const[n,q]=R.items[R.i];return!!(P.q[n]&&qid(q) in P.q[n])};
  function bar(){const w=mistakes().length;$('#wrongCount').textContent='本回合答錯 '+w+' 題';$('#dlNow').textContent='⬇ 下載本回合錯題（'+w+'）';$('#dlNow').disabled=!w}
  function show(){
    const[n,q]=R.items[R.i];$('#meta').textContent=(R.retry?'錯題重做｜':'')+'第 '+(R.i+1)+' / '+R.items.length+' 題';$('#src').textContent='第 '+n+' 章 第 '+q.n+' 題｜'+KIND[q.k];
    $('#bar').style.width=(R.i+1)/R.items.length*100+'%';let p=0,h='';(q.m||[]).forEach(([a,b])=>{h+=esc(q.q.slice(p,a))+'<span class="mark">'+esc(q.q.slice(a,b))+'</span>';p=b});$('#question').innerHTML=h+esc(q.q.slice(p));
    const f=$('#feedback');f.className='feedback hidden';f.textContent='';$('#next').classList.add('hidden');paint($('#starQ'),isStar());
    $('#answerArea').innerHTML='<div class="options">'+q.o.map((o,i)=>'<button type="button" class="option" data-i="'+i+'"><b>'+'ABCD'[i]+'.</b> <span>'+esc(o)+'</span></button>').join('')+'</div>';bar();fit()}
  function answer(i){
    if(!R||R.ans.length>R.i)return;const[n,q]=R.items[R.i],ok=i===q.a;R.ans.push(i);put('d',n,qid(q),(ok?1:0)+(q.k?2:0));
    $$('#answerArea .option').forEach((b,k)=>{b.disabled=true;if(k===q.a)b.classList.add('right');else if(k===i)b.classList.add('miss')});
    const f=$('#feedback');f.innerHTML=(ok?'✅ 答對了！':'❌ 答錯了。正確答案：<strong>'+'ABCD'[q.a]+'. '+esc(q.o[q.a])+'</strong>')+'<div class="explain">'+esc(q.x)+'</div>';f.className='feedback '+(ok?'ok':'bad');
    const x=$('#next');x.textContent=R.i+1<R.items.length?'下一題 →':'看結果 →';x.classList.remove('hidden');x.focus({preventScroll:true});bar();f.scrollIntoView({block:'nearest'})}
  $('#answerArea').addEventListener('click',e=>{const b=e.target.closest('.option');if(b)answer(+b.dataset.i)});
  document.addEventListener('keydown',e=>{if($('#quiz').classList.contains('hidden')||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,textarea')||document.querySelector('#rg-overlay:not([hidden])'))return;const i='1234'.indexOf(e.key)>=0?'1234'.indexOf(e.key):'abcd'.indexOf(e.key.toLowerCase());if(e.key.length===1&&i>=0)answer(i)});
  $('#next').onclick=()=>{if(++R.i<R.items.length){show()}else finish()};
  $('#starQ').onclick=()=>{const[n,q]=R.items[R.i],v=!isStar();put('q',n,qid(q),v?q.k:null);paint($('#starQ'),v);$$('.qn').forEach(e=>e.textContent=size('q'))};
  $('#finish').onclick=()=>finish();
  function finish(){
    play(false);if(!R.ans.length){view('select');refresh();return}
    const w=mistakes(),t=R.ans.length;view('roundResult');
    $('#summary').innerHTML='<div class="stat">本回合作答<b>'+t+'</b></div><div class="stat">答對<b>'+(t-w.length)+'</b></div><div class="stat">答錯<b>'+w.length+'</b></div><div class="stat">正確率<b>'+Math.round((t-w.length)/t*100)+'%</b></div>';
    $('#wrongs').innerHTML=w.length?w.map(([n,q,a],i)=>{const s=!!(P.q[n]&&qid(q) in P.q[n]);return'<div class="wrong"><button class="star'+(s?' on':'')+'" data-e="'+i+'" type="button" aria-pressed="'+s+'">'+(s?'★ 不熟':'☆ 不熟')+'</button> <b>'+(i+1)+'.</b> <span class="source">第 '+n+' 章 第 '+q.n+' 題</span><p style="white-space:pre-line">'+esc(q.q)+'</p><p><strong>你的答案：</strong>'+'ABCD'[a]+'. '+esc(q.o[a])+'</p><p><strong>正確答案：</strong>'+'ABCD'[q.a]+'. '+esc(q.o[q.a])+'</p><p style="white-space:pre-line">'+esc(q.x)+'</p></div>'}).join(''):'<div class="note">🎉 這一回合全部答對！</div>';
    $('#download').classList.toggle('hidden',!w.length);$('#retry').classList.toggle('hidden',!w.length);refresh();$('#roundResult').scrollIntoView({block:'start'});
    document.dispatchEvent(new CustomEvent('quiz-result-ready',{detail:{total:t,correct:t-w.length,wrong:w.length,mistakeQuestionNumbers:w.map(([n,q])=>ALL?n+'-'+q.n:q.n).join(', ')}}))}
  $('#wrongs').addEventListener('click',e=>{const b=e.target.closest('[data-e]');if(!b)return;const[n,q]=mistakes()[+b.dataset.e],v=!b.classList.contains('on');put('q',n,qid(q),v?q.k:null);paint(b,v);refresh()});
  const dlRound=btn=>busy(btn,async()=>{const K=await kit();K.init({title:PAGE,bar:false});K.download(mistakes().map(([n,q,a])=>({no:'第 '+n+' 章 第 '+q.n+' 題',category:KIND[q.k],question:q.q,options:q.o,attempts:['('+'ABCD'[a]+') '+q.o[a]],correctAnswer:'('+'ABCD'[q.a]+') '+q.o[q.a],explanation:q.x})))}).then(()=>{if(R)bar()});
  $('#dlNow').onclick=e=>dlRound(e.currentTarget);$('#download').onclick=e=>dlRound(e.currentTarget);
  $('#retry').onclick=()=>begin(mistakes().map(([n,q])=>[n,q]),true);
  $('#restart').onclick=()=>{view('select');refresh();$('#select').scrollIntoView({block:'start'})};
  refresh();
})();
