(() => {
  const page = document.querySelector('.note-page');
  const ignore = 'a,button,input,textarea,select,[contenteditable],video,audio,pre';
  function turn(direction) {
    const link = page.querySelector('.note-turn [rel="' + direction + '"]');
    if (link && window.getSelection().isCollapsed) link.click();
  }
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.repeat || event.altKey || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.target.closest(ignore)) return;
    if (event.key === 'ArrowRight') turn('next');
    if (event.key === 'ArrowLeft') turn('prev');
  });
  let start;
  page.addEventListener('touchstart', event => {
    const touch = event.touches[0];
    start = event.touches.length === 1 && !event.target.closest(ignore) &&
      touch.clientX > 30 && touch.clientX < innerWidth - 30 ? touch : null;
  }, {passive:true});
  page.addEventListener('touchcancel', () => { start = null; });
  page.addEventListener('touchend', event => {
    if (!start) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.clientX;
    const dy = touch.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(65, 2 * Math.abs(dy))) turn(dx < 0 ? 'next' : 'prev');
  });
})();
