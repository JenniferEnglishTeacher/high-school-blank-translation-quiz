// 會考詞彙題 69 章：把 cap-words-NN-data.js 轉成 longteng-b1u5-quiz.js 的題目格式。
// 單章頁直接載入；綜合頁（有 #chapters）先選章節，再載入需要的資料。
(()=>{
  'use strict';
  const KIND=['單字片語選擇題','一字多義題'],$=s=>document.querySelector(s),marks=new Map();
  const toQuestion=(q,id,ch,section)=>{if(q.m)marks.set(q.q,q.m);return{id,question:q.q,options:q.o,answer:q.a,source:'第 '+ch+' 章 第 '+q.n+' 題｜'+KIND[q.k],section,explanation:'【答案】('+'ABCD'[q.a]+') '+q.o[q.a]+'\n'+q.x}};
  // 一字多義題：標示題目中的目標字
  const box=$('#question');
  new MutationObserver(()=>{const t=box.textContent,m=marks.get(t);if(!m||box.querySelector('.mark'))return;box.textContent='';let p=0;m.forEach(([a,b])=>{box.append(t.slice(p,a));const s=document.createElement('span');s.className='mark';s.textContent=t.slice(a,b);box.append(s);p=b});box.append(t.slice(p))}).observe(box,{childList:true});
  const title=$('#title').textContent;
  if(!$('#chapters')){
    const n=+Object.keys(window.CAP_WORDS)[0],c=window.CAP_WORDS[n];
    window.LEARN_DATA=c.learn;
    window.QUIZ_CONFIG={title,mode:'mcq',questions:c.quiz.map(q=>toQuestion(q,q.n,n,KIND[q.k]))};
    return;
  }
  const V=window.CAP_WORDS_V,boxes=[...document.querySelectorAll('.ch')],go=$('#chGo');
  const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no(new Error(src))};document.head.append(s)});
  const count=()=>{const on=boxes.filter(b=>b.checked);$('#chCount').textContent='已選 '+on.length+' 章，共 '+on.reduce((t,b)=>t+ +b.dataset.q,0)+' 題'};
  $('#chList').addEventListener('change',count);
  $('#chAll').onclick=()=>{boxes.forEach(b=>b.checked=true);count()};
  $('#chNone').onclick=()=>{boxes.forEach(b=>b.checked=false);count()};
  count();
  go.onclick=async()=>{
    const chs=boxes.filter(b=>b.checked).map(b=>+b.value);if(!chs.length)return alert('請至少選一章。');
    const kind=$('input[name=kind]:checked').value,num=+$('input[name=num]:checked').value;
    go.disabled=true;go.textContent='載入題目中…';
    try{
      await Promise.all(chs.filter(n=>!window.CAP_WORDS?.[n]).map(n=>load('cap-words-'+String(n).padStart(2,'0')+'-data.js?v='+V)));
      let pool=chs.flatMap(n=>window.CAP_WORDS[n].quiz.filter(q=>kind===''||q.k===+kind).map(q=>[n,q]));
      if(num){for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}pool=pool.slice(0,num)}
      window.QUIZ_CONFIG={title,mode:'mcq',questions:pool.map(([n,q],i)=>toQuestion(q,i+1,n))};
      const note=$('#description').textContent;
      await load('longteng-b1u5-quiz.js?v=20261106-3');
      $('#description').textContent=note;$('#chapters').classList.add('hidden');$('#start').click();
    }catch(e){alert('題目載入失敗，請檢查網路後再試一次。');go.disabled=false;go.textContent='開始測驗 →'}
  };
})();
