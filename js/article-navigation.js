(function () {
  const body = document.querySelector('.article__body');
  const outline = document.querySelector('.article__outline');
  if (!body || !outline) return;

  const headings = Array.from(body.querySelectorAll('h1, h2, h3, h4, h5, h6'))
    .filter(heading => heading.textContent.trim() && !heading.closest('.footnotes'));
  const list = outline.querySelector('ol');
  const topLevel = headings.length ? Math.min(...headings.map(heading => Number(heading.tagName.slice(1)))) : 1;
  const targets = headings.length ? headings : [body];
  const links = targets.map((target, index) => {
    if (!target.id) {
      let id = 'article-section-' + index;
      while (document.getElementById(id)) id += '-section';
      target.id = id;
    }
    const item = document.createElement('li');
    if (target !== body && Number(target.tagName.slice(1)) > topLevel) item.className = 'is-nested';
    const link = document.createElement('a');
    link.href = '#' + encodeURIComponent(target.id);
    link.textContent = target === body ? 'Read article' : target.textContent.trim();
    item.appendChild(link);
    list.appendChild(item);
    return link;
  });
  outline.hidden = false;

  const details = outline.querySelector('details');
  const compact = window.matchMedia('(max-width: 1100px)');
  function setLayout() { details.open = !compact.matches; }
  setLayout();
  compact.addEventListener('change', setLayout);

  let pending = false;
  function updateCurrent() {
    let current = 0;
    targets.forEach((target, index) => {
      if (target.getBoundingClientRect().top <= 100) current = index;
    });
    links.forEach((link, index) => {
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    pending = false;
  }
  function requestUpdate() {
    if (pending) return;
    pending = true;
    window.requestAnimationFrame(updateCurrent);
  }
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  window.addEventListener('load', requestUpdate);
  updateCurrent();
}());

(function () {
  const dialog = document.querySelector('#article-share-dialog');
  const trigger = document.querySelector('.article__share-trigger');
  if (!dialog || !trigger) return;

  const close = dialog.querySelector('[data-share-close]');
  const copy = dialog.querySelector('[data-share-copy]');
  const copyLabel = dialog.querySelector('[data-share-copy-label]');
  const email = dialog.querySelector('[data-share-email]');
  const nativeShare = dialog.querySelector('[data-share-native]');
  const title = dialog.dataset.shareTitle || document.title;

  function articleUrl() {
    return window.location.href.split('#')[0];
  }

  function openDialog() {
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  }

  function closeDialog() {
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }

  trigger.addEventListener('click', openDialog);
  close.addEventListener('click', closeDialog);
  dialog.addEventListener('click', event => {
    if (event.target === dialog) closeDialog();
  });

  email.addEventListener('click', () => {
    email.href = 'mailto:?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(articleUrl());
  });

  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(articleUrl());
    } catch (error) {
      const field = document.createElement('textarea');
      field.value = articleUrl();
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      document.execCommand('copy');
      field.remove();
    }
    copyLabel.textContent = 'Copied';
    window.setTimeout(() => { copyLabel.textContent = 'Copy link'; }, 1600);
  });

  if (navigator.share) {
    nativeShare.hidden = false;
    nativeShare.addEventListener('click', async () => {
      try {
        await navigator.share({ title, url: articleUrl() });
        closeDialog();
      } catch (error) {
        if (error.name !== 'AbortError') throw error;
      }
    });
  }
}());
