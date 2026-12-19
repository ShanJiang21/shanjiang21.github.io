(() => {
  const status = document.querySelector('.home-status .status-link');
  const controls = document.querySelectorAll('.snow-toggle, .home-status button');
  const preview = new URLSearchParams(location.search);
  if (!controls.length || preview.has('everyday')) return;
  const singapore = new Date(Date.now() + 8 * 3600000);
  const seasonEnd = Date.UTC(singapore.getUTCFullYear(), 11, 26) - 8 * 3600000;
  const previewOnly = preview.has('christmas');
  if (!previewOnly && (singapore.getUTCMonth() !== 11 || Date.now() >= seasonEnd)) return;
  const brand = document.querySelector('.site-brand');
  brand.classList.add('festive');
  const snow = document.createElement('div');
  snow.className = 'home-snow';
  snow.setAttribute('aria-hidden', 'true');
  const arms = Array.from({length:6}, (_, i) =>
    '<path transform="rotate(' + i * 60 + ')" d="M0 0V-10M-3-7l3 3 3-3"/>').join('');
  for (let i = 0; i < 24; i++) {
    const flake = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    flake.setAttribute('viewBox', '-12 -12 24 24');
    flake.innerHTML = '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">' + arms + '</g>';
    const size = 10 + Math.random() * 13;
    Object.assign(flake.style, {
      width:size + 'px', left:((i * 38.2) % 100) + '%', opacity:size / 26,
      animationDelay:-Math.random() * 24 + 's'
    });
    flake.style.setProperty("--fall-time", (34 - size) + "s");
    snow.append(flake);
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function setSnow(on) {
    snow.hidden = !on;
    brand.classList.toggle('sway', on);
    controls.forEach(button => {
      button.setAttribute('aria-pressed', String(on));
      button.title = on ? 'Pause snow' : 'Let it snow';
      const caption = button.querySelector('small');
      if (caption) caption.textContent = button.title;
    });
  }
  let enabled = !reduced.matches;
  function restore() {
    try {
      const saved = sessionStorage.getItem('snow-paused');
      if (saved !== null) enabled = saved === 'no';
    } catch {}
    setSnow(enabled && !reduced.matches);
  }
  restore();
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  reduced.addEventListener('change', restore);
  document.body.append(snow);
  if (status) status.hidden = true;
  controls.forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => {
      enabled = snow.hidden;
      setSnow(enabled);
      try { sessionStorage.setItem('snow-paused', enabled ? 'no' : 'yes'); } catch {}
      bounce();
    });
  });
  const tip = brand.querySelector('.santa-bounce');
  function bounce() {
    if (!reduced.matches) tip.animate([
      {transform:'none'}, {transform:'rotate(7deg)'},
      {transform:'rotate(-3deg)'}, {transform:'none'}
    ], {duration:580, easing:'ease-in-out'});
  }
  brand.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') bounce(); });

  if (!previewOnly) {
    function endSeason() {
      if (Date.now() < seasonEnd) return;
      snow.remove();
      brand.classList.remove('festive', 'sway');
      controls.forEach(button => { button.hidden = true; });
      if (status) status.hidden = false;
      document.removeEventListener('visibilitychange', endSeason);
      window.removeEventListener('pageshow', endSeason);
    }
    document.addEventListener('visibilitychange', endSeason);
    window.addEventListener('pageshow', endSeason);
    // December 1 through 25 can exceed the browser's maximum timer delay.
    function scheduleEnd() {
      const remaining = seasonEnd - Date.now();
      if (remaining <= 0) endSeason();
      else setTimeout(scheduleEnd, Math.min(remaining, 2147483647));
    }
    scheduleEnd();
  }
})();
