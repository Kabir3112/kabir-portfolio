/* Look to preview: your avatar's eyes watch whichever project you point at. */
(function () {
  'use strict';
  const lab = document.getElementById('nowLab');
  if (!lab || typeof NOW_PROJECTS === 'undefined' || typeof EyeTracker === 'undefined') return;

  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const link = (a, url) => { a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; };

  const grid = el('div', 'eyes-grid');
  const me = el('div', 'eyes-me');
  me.innerHTML = '<div class="avatar-wrapper">' +
    '<img class="avatar-face" src="Avatar/face.webp" alt="Kabir Mehta avatar" draggable="false">' +
    '<img class="eyeball eye-left" src="Avatar/eyeball.webp" alt="" draggable="false">' +
    '<img class="eyeball eye-right" src="Avatar/eyeball.webp" alt="" draggable="false"></div>';
  grid.append(me);
  const eyes = new EyeTracker(me.firstElementChild, { lerpSpeed: 0.14, pupilOffset: 90 });

  NOW_PROJECTS.forEach((p, i) => {
    const tile = el('div', 'eye-tile');
    tile.style.gridArea = 'p' + (i + 1);
    tile.style.setProperty('--accent', `rgb(${p.color.join(',')})`);

    const shot = el('div', 'eye-tile__shot');
    let img;
    if (p.preview) {
      img = el('img');
      img.src = p.preview;
      img.alt = '';
    } else {
      /* Not launched yet: a placeholder where the screenshot will go. */
      img = el('div', 'eye-tile__soon', p.tag);
    }
    shot.append(img, el('p', 'eye-tile__blurb', p.blurb));

    const title = p.url ? link(el('a', 'eye-tile__title', p.title), p.url) : el('span', 'eye-tile__title', p.title);
    const row = el('div', 'eye-tile__row');
    row.append(title, el('span', 'eye-tile__tag', p.tag));
    tile.append(shot, row);

    if (p.brief || p.links) {
      const extra = el('div', 'eye-tile__links');
      if (p.brief) {
        const brief = link(el('a', 'eye-tile__brief', 'Take the walkthrough'), p.brief);
        brief.setAttribute('aria-label', 'Take the walkthrough: ' + p.title);
        extra.append(brief);
      }
      (p.links || []).forEach(l => extra.append(link(el('a', '', l.label + ' ↗'), l.url)));
      tile.append(extra);
    }

    /* Mouse movement is followed already; this covers keyboard and touch. */
    const look = () => {
      const r = tile.getBoundingClientRect();
      eyes.mouse = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      eyes.lastMoveAt = Date.now();
    };
    tile.addEventListener('focusin', look);
    tile.addEventListener('pointerdown', look);
    grid.append(tile);
  });

  lab.querySelector('.lab-head__hint').textContent = matchMedia('(hover: none)').matches
    ? 'Tap a project. I am watching.' : 'Point at a project. I am watching.';
  lab.querySelector('.lab-grid').after(grid);
})();
