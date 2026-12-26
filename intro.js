/* INTRO — the animated face shown before the site on a first visit.
   The <head> script in index.html decides whether it runs (and adds
   .has-intro); add ?intro to the address to see it again. */
(function () {
  'use strict';

  const root = document.documentElement;
  const intro = document.getElementById('intro');
  if (!intro) return;
  if (!root.classList.contains('has-intro')) { intro.remove(); return; }

  const figure = intro.querySelector('.intro__figure');
  const face = intro.querySelector('.avatar-face');
  let done = false;

  function leave() {
    if (done) return;
    done = true;
    intro.classList.add('is-leaving');
    window.removeEventListener('keydown', onKey);
    try { localStorage.setItem('introSeen', '1'); } catch { /* private mode */ }
    setTimeout(() => {
      window.removeEventListener('wheel', hold);
      window.removeEventListener('touchmove', hold);
      intro.remove();
      root.classList.remove('has-intro');
    }, 800);
  }

  /* It waits for the visitor. The gesture that opens the site is held
     back from the page, so they arrive at the top of it. */
  function hold(e) {
    e.preventDefault();
    leave();
  }
  function onKey(e) {
    if (['Escape', 'Enter', ' ', 'ArrowDown', 'PageDown'].includes(e.key)) hold(e);
  }
  window.addEventListener('wheel', hold, { passive: false });
  window.addEventListener('touchmove', hold, { passive: false });
  window.addEventListener('keydown', onKey);
  intro.querySelector('.intro__enter').addEventListener('click', leave);

  /* The face leans towards the pointer; tapping it gets a hop. */
  intro.addEventListener('pointermove', (e) => {
    const x = e.clientX / window.innerWidth - 0.5;
    const y = e.clientY / window.innerHeight - 0.5;
    intro.style.setProperty('--x', x.toFixed(3));
    intro.style.setProperty('--y', y.toFixed(3));
  }, { passive: true });
  figure.addEventListener('click', () => {
    figure.classList.remove('is-hopping');
    void figure.offsetWidth;
    figure.classList.add('is-hopping');
  });

  face.addEventListener('error', leave);
})();
