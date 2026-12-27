/* A small key rack in Contact. Each key opens the matching link. */
(function () {
  'use strict';
  const direct = document.querySelector('.contact-direct');
  if (!direct) return;

  const find = start => direct.querySelector(`a[href^="${start}"]`);
  const keys = [
    { label: 'Email',    source: find('mailto:') },
    { label: 'LinkedIn', source: find('https://www.linkedin.com') },
    { label: 'Resume',   source: document.getElementById('heroCvBtn') },
  ];
  /* Small ring on the rail, round bow, shaft and two teeth. */
  const icon = '<svg viewBox="0 0 38 96" aria-hidden="true"><circle cx="19" cy="9" r="7"/>' +
    '<circle cx="19" cy="31" r="15"/><circle cx="19" cy="27" r="4"/>' +
    '<path d="M19 46V90M19 74h9M19 86h11"/></svg>';

  const rack = document.createElement('div');
  rack.className = 'keyrack';
  rack.innerHTML = '<div class="keyrack__rail"></div><div class="keyrack__keys"></div>';
  keys.filter(k => k.source).forEach(k => {
    const a = document.createElement('a');
    a.className = 'key';
    a.innerHTML = icon;
    a.append(k.label);
    /* Copied again on use, so later content edits are picked up. */
    const sync = () => {
      a.href = k.source.href;
      if (k.source.hasAttribute('download')) a.download = k.source.getAttribute('download');
      else if (!a.href.startsWith('mailto:')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    };
    sync();
    ['pointerenter', 'focus', 'click'].forEach(type => a.addEventListener(type, sync));
    rack.lastChild.append(a);
  });
  direct.before(rack);
})();

/* The Contact avatar gets the same moving eyes as the hero. */
(function () {
  'use strict';
  const still = document.querySelector('.contact-avatar');
  if (!still || typeof EyeTracker === 'undefined') return;
  const wrap = document.createElement('div');
  wrap.className = 'contact-eyes';
  wrap.innerHTML = '<div class="avatar-wrapper">' +
    '<img class="avatar-face" src="Avatar/face.webp" alt="Kabir Mehta" draggable="false">' +
    '<img class="eyeball eye-left" src="Avatar/eyeball.webp" alt="" draggable="false">' +
    '<img class="eyeball eye-right" src="Avatar/eyeball.webp" alt="" draggable="false"></div>';
  still.replaceWith(wrap);
  new EyeTracker(wrap.firstElementChild, { lerpSpeed: 0.12, pupilOffset: 90 });
})();
