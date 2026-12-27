/* ============================================================
   PERSONAL SIDE — "look what I've built" cards for the F1 and
   Spotify projects. Links come from NOW_PROJECTS (now-lab.js):
   once a project there has a url, its card opens it. Until then
   the card jumps to the project in the Now section.
   ============================================================ */
(function () {
  'use strict';

  const box = document.getElementById('personalWork');
  if (!box) return;

  const projects = typeof NOW_PROJECTS === 'undefined' ? [] : NOW_PROJECTS;

  /* Same as the Now section: the avatar watches what you point at. */
  const me = box.querySelector('.pw-me');
  if (typeof EyeTracker !== 'undefined') {
    const eyes = new EyeTracker(me.firstElementChild, { lerpSpeed: 0.14, pupilOffset: 90 });
    box.querySelectorAll('.eye-tile').forEach(tile => {
      const look = () => {
        const r = tile.getBoundingClientRect();
        eyes.mouse = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        eyes.lastMoveAt = Date.now();
      };
      tile.addEventListener('focusin', look);
      tile.addEventListener('pointerdown', look);
    });
  }

  box.querySelectorAll('[data-project]').forEach(link => {
    const name = link.dataset.project;
    const project = projects.find(p => p.title === name);
    const live = project && /^https?:\/\//i.test(project.url);

    if (live) {
      link.href = project.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.closest('.eye-tile').querySelector('.eye-tile__tag').textContent = project.tag;
      return;
    }

    link.addEventListener('click', (e) => {
      e.preventDefault();
      if (window.scrollToSection) window.scrollToSection('kings');
      else document.getElementById('kings').scrollIntoView({ behavior: 'smooth' });

      /* The Now section shows tiles (eyes-lab.js), with cards as the fallback. */
      const named = sel => [...document.querySelectorAll('#nowLab ' + sel)].find(
        c => c.querySelector('[class$="__title"]').textContent === name);
      const card = named('.eye-tile') || named('.lab-card');
      if (!card) return;
      /* Wait for the page to arrive before pointing at the project. */
      setTimeout(() => {
        card.scrollIntoView({ block: 'center', behavior: 'smooth' });
        (card.querySelector('a') || card).focus({ preventScroll: true });
        card.classList.add('pw-spot');
        setTimeout(() => card.classList.remove('pw-spot'), 2600);
      }, 900);
    });
  });

  /* Play the entrance each time the cards come into view. */
  if ('IntersectionObserver' in window) {
    box.classList.add('pw-wait');
    new IntersectionObserver(([entry]) => {
      box.classList.toggle('pw-in', entry.isIntersecting);
    }, { threshold: 0.4 }).observe(box);
  }
})();
