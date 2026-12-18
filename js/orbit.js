(() => {
  const nav = document.querySelector('.orbit');
  const nodes = [...nav.querySelectorAll('.orbit-node')];
  const lines = nav.querySelectorAll('line');
  const depth = [8, -16, 20, 16, -20];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let x = 0, y = 0, targetX = 0, targetY = 0, frame;
  function update() {
    frame = null;
    x += (targetX - x) * .12;
    y += (targetY - y) * .12;
    const scale = Math.min(1, nav.clientWidth / 470);
    const points = nodes.map((node, i) => {
      const amount = scale * depth[i];
      return [node.offsetLeft + x * amount, node.offsetTop + y * amount];
    });
    nodes.forEach((node, i) => {
      node.style.translate = x * depth[i] * scale + 'px ' + y * depth[i] * scale + 'px';
      if (!i) return;
      ['x1','y1','x2','y2'].forEach((key,k) => lines[i-1].setAttribute(key, [...points[0], ...points[i]][k]));
    });
    nav.style.setProperty('--x', 50 + x * 42 + '%');
    nav.style.setProperty('--y', 50 + y * 42 + '%');
    if (Math.abs(targetX-x) + Math.abs(targetY-y) > .001) schedule();
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(update); }
  function reset() {
    targetX = targetY = 0;
    if (reduced.matches) x = y = 0;
    schedule();
  }
  nav.onpointermove = nav.onpointerdown = event => {
    if (reduced.matches) return;
    const box = nav.getBoundingClientRect();
    targetX = 2 * (event.clientX-box.left) / box.width - 1;
    targetY = 2 * (event.clientY-box.top) / box.height - 1;
    schedule();
  };
  nav.onpointerleave = nav.onpointercancel = reset;
  nav.onpointerup = event => { if (event.pointerType === 'touch') reset(); };
  reduced.addEventListener('change', reset);
  new ResizeObserver(schedule).observe(nav);
})();
