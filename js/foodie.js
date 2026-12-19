(() => {
  const root = document.querySelector('.foodie');
  const grid = root.querySelector('.food-grid');
  const meals = [...grid.children];
  if (!meals.length) return;
  const tools = root.querySelector('.food-tools');
  const filters = tools.querySelector('[role=group]');
  const year = tools.querySelector('select');
  const pages = root.querySelector('.food-pages');
  const dialog = root.querySelector('dialog');
  const image = dialog.querySelector('img');
  const steps = dialog.querySelector('.food-step');
  const size = 12;
  let country = '', page = 1, filtered = [], current, photoIndex;

  function button(parent, label, action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.onclick = action;
    parent.append(b);
    return b;
  }

  const years = new Set(meals.map(m => m.dataset.year));
  years.forEach(y => year.add(new Option(y, y)));
  year.hidden = years.size < 2;
  year.onchange = () => { country = ''; render(1); };
  const countries = new Set(meals.map(m => m.dataset.country));
  for (const key of ['', ...countries]) {
    const b = button(filters, key || 'All', () => { country = key; render(1); });
    b.value = key;
    b.append(document.createElement('small'));
  }
  tools.hidden = false;

  function render(number) {
    page = number;
    const annual = meals.filter(m => !year.value || m.dataset.year === year.value);
    for (const b of filters.children) {
      const count = annual.filter(m => !b.value || m.dataset.country === b.value).length;
      b.hidden = count === 0;
      b.lastElementChild.textContent = count;
      b.setAttribute('aria-pressed', String(country === b.value));
    }
    filtered = annual.filter(m => !country || m.dataset.country === country);
    const start = (page - 1) * size;
    meals.forEach(m => m.hidden = true);
    filtered.slice(start, start + size).forEach((m, i) => {
      m.hidden = false;
      m.dataset.shape = i % 6;
    });
    const total = Math.ceil(filtered.length / size);
    pages.hidden = total <= 1;
    pages.replaceChildren();
    for (let n = 1; n <= total; n++) {
      const b = button(pages, String(n), () => {
        render(n);
        tools.scrollIntoView({block:'start'});
        grid.querySelector('.meal:not([hidden]) a').focus({preventScroll:true});
      });
      if (page === n) b.setAttribute('aria-current','page');
    }
    root.querySelector('[role=status]').textContent = filtered.length + ' meals. Page ' + page + ' of ' + total;
  }

  function show(index, position) {
    current = (index + filtered.length) % filtered.length;
    const meal = filtered[current];
    const details = meal.querySelector('template').content.cloneNode(true);
    const photos = [...details.querySelectorAll('data')];
    photos.forEach(p => p.remove());
    photoIndex = position === undefined ? Math.max(0, photos.findIndex(p => p.dataset.cover)) :
      position < 0 ? photos.length - 1 : position;
    const photo = photos[photoIndex];
    image.sizes = '(max-width: 760px) 92vw, 650px';
    image.srcset = photo.dataset.srcset;
    image.src = photo.value;
    image.alt = photo.textContent;
    dialog.querySelector('figcaption').textContent = photo.textContent + ' · ' + photo.dataset.time;
    dialog.querySelector('h2').textContent = meal.querySelector('h2').textContent;
    dialog.querySelector('.meal-details').replaceChildren(details);
    steps.querySelector('span').textContent = 'Meal ' + (current + 1) + ' / ' + filtered.length +
      (photos.length > 1 ? ' · Photo ' + (photoIndex + 1) + ' / ' + photos.length : '');
    steps.hidden = filtered.length === 1 && photos.length === 1;
    dialog.scrollTop = 0;
  }

  function move(direction) {
    const next = photoIndex + direction;
    const count = filtered[current].querySelector('template').content.querySelectorAll('data').length;
    if (next < 0) show(current - 1, -1);
    else if (next >= count) show(current + 1, 0);
    else show(current, next);
  }
  meals.forEach(meal => {
    meal.querySelector('a').onclick = event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || !dialog.showModal) return;
      event.preventDefault();
      show(filtered.indexOf(meal));
      dialog.showModal();
    };
  });
  dialog.querySelector('.food-close').onclick = () => dialog.close();
  steps.firstElementChild.onclick = () => move(-1);
  steps.lastElementChild.onclick = () => move(1);
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  };
  dialog.onkeydown = e => {
    if (e.key === 'ArrowLeft') move(-1);
    if (e.key === 'ArrowRight') move(1);
  };
  let start;
  image.onpointerdown = e => { start = e.clientX; };
  image.onpointercancel = () => { start = null; };
  image.onpointerup = e => {
    if (start != null && Math.abs(e.clientX - start) > 45) move(e.clientX < start ? 1 : -1);
    start = null;
  };
  const requested = new URLSearchParams(location.search).get('country');
  if (countries.has(requested)) country = requested;
  render(1);
})();
