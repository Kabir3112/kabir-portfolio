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

/* A bare mailto: link does nothing on a computer with no mail app, so
   every email link offers copying the address or writing in Gmail. */
(function () {
  'use strict';
  let menu, opener;

  const close = () => {
    if (!menu) return;
    menu.remove();
    menu = null;
  };

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {
      /* Older and in-app browsers: copy from a throwaway field. */
      const field = document.createElement('textarea');
      field.value = text;
      field.style.cssText = 'position:fixed;opacity:0';
      menu.append(field);
      field.select();
      const done = document.execCommand('copy');
      field.remove();
      return done;
    }
  }

  function open(link) {
    const email = decodeURIComponent(link.href.slice('mailto:'.length).split('?')[0]);
    opener = link;
    menu = document.createElement('div');
    menu.className = 'mailmenu';
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-label', 'Email options');
    menu.innerHTML = '<p class="mailmenu__address"></p>' +
      '<button type="button">Copy address</button>' +
      '<a target="_blank" rel="noopener noreferrer">Open in Gmail</a>';
    const [address, button, gmail] = menu.children;
    address.textContent = email;
    gmail.href = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(email);
    gmail.addEventListener('click', () => setTimeout(close));
    button.addEventListener('click', async () => {
      /* The address stays selectable above if the browser refuses. */
      button.textContent = await copy(email) ? 'Copied ✓' : 'Select it above to copy';
    });
    document.body.append(menu);

    /* Above the link, or below it when there is no room. */
    const at = link.getBoundingClientRect();
    const left = at.left + at.width / 2 - menu.offsetWidth / 2;
    const top = at.top - menu.offsetHeight - 8;
    menu.style.left = `${Math.max(8, Math.min(left, document.documentElement.clientWidth - menu.offsetWidth - 8))}px`;
    menu.style.top = `${top >= 8 ? top : at.bottom + 8}px`;
    button.focus({ preventScroll: true });
  }

  document.addEventListener('click', e => {
    if (menu && menu.contains(e.target)) return;
    const link = e.target.closest('a[href^="mailto:"]');
    const again = menu && link === opener;
    close();
    if (!link || again || e.defaultPrevented) return;
    e.preventDefault();
    open(link);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !menu) return;
    close();
    opener.focus({ preventScroll: true });
  });
  window.addEventListener('scroll', close, { passive: true });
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
