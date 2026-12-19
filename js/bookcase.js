(() => {
  const root = document.querySelector('.bookcase');
  const desk = document.querySelector('.desk');
  const books = [...document.querySelectorAll('.library .volume')];
  const limit = books.length;
  const track = root.querySelector('.case-track');
  const stage = root.querySelector('.case-window');
  const headline = root.querySelector('.case-title');
  const caption = root.querySelector('.case-caption');
  const controls = document.querySelector('.case-controls');
  const [prev, next] = controls.querySelectorAll('button');
  let index = 0;
  const buttons = books.map((book,i) => {
    const toggle = book.querySelector('.book-toggle');
    const details = book.querySelector('.book-details');
    details.id = 'book-details-' + i;
    details.hidden = true;
    toggle.hidden = false;
    toggle.setAttribute('aria-controls', details.id);
    toggle.onclick = () => {
      details.hidden = !details.hidden;
      toggle.setAttribute('aria-expanded', String(!details.hidden));
    };
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'case-book';
    const title = book.querySelector('h3,h4').textContent;
    button.setAttribute('aria-label', title);
    const solid = document.createElement('span');
    solid.className = 'case-solid';
    solid.setAttribute('aria-hidden','true');
    const spine = document.createElement('span');
    spine.className = 'case-spine';
    spine.textContent = title;
    const number = document.createElement('small');
    number.textContent = String(i+1).padStart(2,'0');
    spine.append(number);
    const cover = book.querySelector('.binding').cloneNode(true);
    const image = cover.querySelector('img');
    if (image) {
      image.draggable = false;
      image.loading = 'eager';
    }
    solid.append(cover,spine);
    button.append(solid);
    track.append(button);
    button.onclick = () => {
      select(i);
      if (caption.getBoundingClientRect().bottom > innerHeight) {
        caption.scrollIntoView({block:'nearest', behavior:'instant'});
      }
    };
    return button;
  });
  function select(i) {
    index = (i+limit)%limit;
    buttons.forEach((button,k) => {
      const half = Math.floor(limit / 2);
      const slot = (k - index + half + limit) % limit - half;
      const wrapped = Math.abs(slot - Number(button.dataset.slot)) > half;
      button.classList.toggle('wrapping', wrapped);
      button.dataset.slot = slot;
      const steps = slot > 0 ? slot - 1 : slot;
      const origin = slot > 0 ? '0.5' : '-0.5';
      button.style.setProperty('--offset', 'calc(' + origin + ' * var(--face) + ' + steps + ' * var(--depth) + ' + slot * 6 + 'px)');
      button.setAttribute('aria-pressed',k === index);
      button.tabIndex = k === index ? 0 : -1;
    });
    controls.querySelector('.case-current').textContent = String(index+1).padStart(2,'0');
    controls.querySelector('.case-total').textContent = String(limit).padStart(2,'0');
    prev.disabled = next.disabled = limit < 2;
    caption.replaceChildren(...[...books[index].querySelectorAll('.volume-info,.book-details')].map(node=>node.cloneNode(true)));
    const details = caption.querySelector('.book-details');
    details.removeAttribute('id');
    details.hidden = false;
    const info = caption.querySelector('.volume-info p');
    const title = document.createElement('span');
    title.textContent = caption.querySelector('h3,h4').textContent;
    const byline = document.createElement('small');
    byline.textContent = info.textContent;
    byline.append(' · ' + (books[index].closest('.desk') ? 'In progress' : books[index].closest('.shelf-year').querySelector('h3').textContent));
    headline.replaceChildren(title, byline);
    caption.querySelector('h3,h4').remove();
    info.remove();
  }
  prev.onclick = () => select(index-1);
  next.onclick = () => select(index+1);
  track.onkeydown = e => {
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    select(index + (e.key === 'ArrowRight' ? 1 : -1));
    buttons[index].focus({preventScroll:true});
  };
  let start, swiped = false;
  stage.onpointerdown = e => { start = e.clientX; swiped = false; };
  stage.onpointercancel = () => { start = null; };
  stage.onpointerup = e => {
    if (start == null) return;
    const dx = e.clientX-start;
    start = null;
    if (Math.abs(dx) < 32) return;
    swiped = true;
    select(index + (dx < 0 ? 1 : -1));
  };
  stage.addEventListener('click', e => {
    if (swiped && e.detail) e.stopPropagation();
    swiped = false;
  },true);
  root.hidden = false;
  desk.hidden = true;
  controls.querySelector('div').hidden = false;
  select(0);
})();
