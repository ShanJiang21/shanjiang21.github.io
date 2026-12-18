(() => {
  const reel = document.querySelector('.photo-reel');
  const track = reel.querySelector('.reel-track');
  const controls = reel.querySelector('.reel-controls');
  const [previous, next] = controls.querySelectorAll('button');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function move(direction) {
    const step = track.children[1].offsetLeft - track.children[0].offsetLeft;
    const end = track.scrollWidth - track.clientWidth;
    let left = track.scrollLeft + direction * step;
    if (direction > 0 && track.scrollLeft >= end - 2) left = 0;
    if (direction < 0 && track.scrollLeft < 2) left = end;
    track.scrollTo({left, behavior: reduced.matches ? 'instant' : 'smooth'});
  }
  previous.onclick = () => move(-1);
  next.onclick = () => move(1);
  controls.hidden = false;
})();
