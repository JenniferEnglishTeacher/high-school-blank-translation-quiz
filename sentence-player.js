/* 逐句播放：頁面上任何帶 data-start / data-end（秒）的 .sent-play 按鈕，會只播放 #player 的那一句。 */
(() => {
  'use strict';
  let active = null, stopAt = 0, timer = 0, ownSeek = false;
  const player = () => document.querySelector('#player');
  const style = document.createElement('style');
  style.textContent = '.sent{border-radius:7px;padding:2px 3px;-webkit-box-decoration-break:clone;box-decoration-break:clone}.sent.playing{background:#fef3c7}.sent-play{border:1px solid #67e8f9;background:#ecfeff;color:#0e7490;border-radius:8px;cursor:pointer;margin:2px 5px 2px 0;padding:2px 9px;font-size:14px;line-height:1.5;font-weight:900}.sent-play:hover{background:#cffafe}.sent.playing .sent-play{background:#0e7490;color:#fff}@media(max-width:760px){.sent-play{padding:5px 12px}}';
  document.head.append(style);
  function clear() {
    clearInterval(timer); timer = 0;
    if (active) { active.closest('.sent')?.classList.remove('playing'); active.textContent = '▶'; }
    active = null;
  }
  function start(button) {
    const audio = player(), from = Number(button.dataset.start), to = Number(button.dataset.end);
    clear();
    active = button; stopAt = to;
    button.closest('.sent')?.classList.add('playing'); button.textContent = '❚❚';
    const go = () => {
      if (active !== button) return;
      ownSeek = true; audio.currentTime = from;
      Promise.resolve(audio.play()).catch(() => { if (active === button) clear(); });
      timer = setInterval(() => { if (active === button && !audio.seeking && audio.currentTime >= stopAt) { clear(); audio.pause(); } }, 20);
    };
    if (audio.readyState >= 1) go(); else { audio.addEventListener('loadedmetadata', go, { once: true }); audio.load(); }
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('.sent-play');
    if (!button) return;
    if (button === active) { clear(); player().pause(); } else start(button);
  });
  // 使用者自己拖曳、暫停或換篇時，取消「播完這句就停」
  document.addEventListener('seeking', event => { if (event.target !== player()) return; if (ownSeek) ownSeek = false; else clear(); }, true);
  document.addEventListener('pause', event => { if (event.target === player() && !event.target.seeking) clear(); }, true);
  document.addEventListener('emptied', event => { if (event.target === player() && active && !document.contains(active)) clear(); }, true);
})();
