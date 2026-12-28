/* Walkthrough pages: printing needs every section open and every picture loaded. */
(function () {
  'use strict';
  let closed = [];
  const images = [...document.images];
  const wake = () => images.forEach(img => { img.loading = 'eager'; });

  window.addEventListener('beforeprint', () => {
    wake();
    closed = [...document.querySelectorAll('details:not([open])')];
    closed.forEach(d => { d.open = true; });
  });
  window.addEventListener('afterprint', () => closed.forEach(d => { d.open = false; }));

  document.getElementById('print').addEventListener('click', async () => {
    wake();
    const all = Promise.all(images.map(img => img.decode().catch(() => {})));
    await Promise.race([all, new Promise(done => setTimeout(done, 5000))]);
    window.print();
  });

  /* Mark the section being read in the contents list. */
  const links = new Map([...document.querySelectorAll('.toc a')].map(a => [a.hash.slice(1), a]));
  if (!('IntersectionObserver' in window)) return;
  const seen = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(a => a.removeAttribute('aria-current'));
    links.get(e.target.id).setAttribute('aria-current', 'true');
  }), { rootMargin: '-20% 0px -70% 0px' });
  links.forEach((a, id) => seen.observe(document.getElementById(id)));
})();
