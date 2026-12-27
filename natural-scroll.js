/* Glide titles, text and cards in as they are reached. */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !window.IntersectionObserver) return;

  const TARGETS = '.story-block .panel-meta, .story-block .panel-title, .story-block .panel-tagline,' +
    '.story-block .panel-role, .story-block .panel-body, .story-block .panel-media,' +
    '.tl-card, .lab-head, .lab-stage, .lab-list > *, #contact .contact-layout > *';

  function reveal(el, i) {
    el.classList.remove('rv-wait');
    el.animate(
      [{ opacity: 0, translate: '0 36px' }, { opacity: 1, translate: '0 0' }],
      { duration: 700, delay: i * 90, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
  }

  /* Anything reached, or already scrolled past (a menu jump), is shown. */
  function check() {
    const edge = window.innerHeight * 0.92;
    let i = 0;
    document.querySelectorAll('.rv-wait').forEach(el => {
      if (el.getBoundingClientRect().top < edge) reveal(el, Math.min(i++, 6));
    });
  }
  let queued = false;
  function queue() {
    if (queued) return;
    queued = true;
    setTimeout(() => { queued = false; check(); }, 60);
  }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue, { passive: true });

  const seen = new WeakSet();
  function watch() {
    document.querySelectorAll(TARGETS).forEach(el => {
      if (seen.has(el)) return;
      seen.add(el);
      el.classList.add('rv-wait');
    });
    queue();
  }
  watch();
  /* Cards arrive after the data loads. */
  new MutationObserver(watch).observe(document.body, { childList: true, subtree: true });
})();
