/* Mirrored light painting that follows the pointer (Home, Contact, Now), and the sneak
   peek of the full app at /play/, which shares this engine (see play/play.js). */
(function () {
  'use strict';
  const PLAY = true;                 /* false removes the sneak peek */
  /* Brush choices; the first entry of each is the default. */
  const STYLES = { threads: 'Silk threads', neon: 'Neon glow', ribbon: 'Ribbon', ink: 'Calligraphy', dots: 'Dots', stardust: 'Stardust',
    stars: 'Twinkle stars', bubbles: 'Bubbles', petals: 'Petals', confetti: 'Confetti', web: 'Web', lightning: 'Lightning' };
  const FOLDS = [6, 2, 3, 4, 5, 8, 10, 12, 16, 24];
  const COLOURS = { sage: 'Sage', rainbow: 'Rainbow', ember: 'Ember', ocean: 'Ocean', rose: 'Rose', purple: 'Purple', cream: 'Cream' };
  const HUES = { sage: [120, 20, 66], ember: [24, 90, 60], ocean: [198, 80, 62], rose: [338, 72, 70], purple: [270, 75, 70], cream: [52, 36, 86] };
  const LIFE = 2500;                 /* ms a trail stays before it is gone */
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const MAX_PIXELS = 6e6;            /* per canvas, to keep phones and 4K screens happy */
  const DEMO = 4500;                 /* ms the sneak peek takes to draw itself */
  const SKIP = '.play-tools, a, button';

  /* Copies one painting onto another, centre to centre. */
  function blit(from, to) {
    const g = to.getContext('2d'), k = to.box.scale / from.box.scale;
    const fw = from.width * k, fh = from.height * k;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(from, (to.width - fw) / 2, (to.height - fh) / 2, fw, fh);
    g.restore();
  }
  function copyOf(canvas) {
    const copy = document.createElement('canvas');
    copy.width = canvas.width; copy.height = canvas.height;
    copy.box = { ...canvas.box };
    blit(canvas, copy);
    return copy;
  }
  function wipe(canvas) {
    const g = canvas.getContext('2d');
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.restore();
  }

  /* Draws on a canvas behind `host`. `keep` leaves the paint in place;
     `app` is the full app, which adds layers through sheet() and use(). */
  function paint(host, keep, app) {
    let trail = [], ctx = null, fresh = true, blocked = false;
    const sheets = new Set();
    host.classList.add('sym-host');
    const brush = { x: 0, y: 0 };
    const threads = [0.02, 0.035, 0.055].map(k => ({ k, x: 0, y: 0, vx: 0, vy: 0 }));
    const set = { style: 'threads', folds: FOLDS[0], colour: 'sage', size: 1, mirror: true };
    let w = 0, h = 0, until = 0, running = false;

    /* A kept painting only ever grows, about its centre, so turning a phone
       or shrinking the window never crops or blurs it. */
    function fit(canvas) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2), old = canvas.box;
      if (!old || !keep || w > old.w || h > old.h) {
        const copy = keep && old && old.w && old.h ? copyOf(canvas) : null;
        const bw = keep && old ? Math.max(w, old.w) : w, bh = keep && old ? Math.max(h, old.h) : h;
        const scale = Math.min(dpr, Math.sqrt(MAX_PIXELS / Math.max(bw * bh, 1)));
        canvas.width = Math.ceil(bw * scale / 2) * 2;
        canvas.height = Math.ceil(bh * scale / 2) * 2;
        canvas.box = { w: canvas.width / scale, h: canvas.height / scale, scale };
        if (copy) blit(copy, canvas);
      }
      const { w: bw, h: bh, scale } = canvas.box;
      Object.assign(canvas.style, { width: bw + 'px', height: bh + 'px', left: (w - bw) / 2 + 'px', top: (h - bh) / 2 + 'px' });
      canvas.getContext('2d').setTransform(scale, 0, 0, scale, (canvas.width - w * scale) / 2, (canvas.height - h * scale) / 2);
    }
    function sheet() {
      const canvas = document.createElement('canvas');
      canvas.className = 'sym-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      sheets.add(canvas);
      fit(canvas);
      return canvas;
    }
    function use(canvas) { until = 0; fresh = true; ctx = canvas.getContext('2d'); }
    function size() {
      w = host.clientWidth; h = host.clientHeight;
      sheets.forEach(fit);
    }
    new ResizeObserver(size).observe(host);
    size();
    if (!app) {
      const canvas = sheet();
      host.prepend(canvas);
      use(canvas);
    }

    function colour(at, alpha) {
      if (set.colour[0] === '#') {      /* picked from the custom swatch */
        return set.colour + Math.round(Math.min(alpha, 1) * 255).toString(16).padStart(2, '0');
      }
      const [hue, sat, light] = set.colour === 'rainbow' ? [(at / 20) % 360, 75, 65] : HUES[set.colour];
      return `hsla(${hue},${sat}%,${light}%,${alpha})`;
    }

    /* Calls `draw` once per mirrored copy, with a point mapper for that copy. */
    function copies(draw) {
      const n = set.folds, cx = w / 2, cy = h / 2;
      for (let i = 0; i < n; i++) {
        const a = i * 2 * Math.PI / n, c = Math.cos(a), s = Math.sin(a);
        (set.mirror ? [1, -1] : [1]).forEach(m => {
          draw((x, y) => [cx + x * c - y * m * s, cy + x * s + y * m * c]);
        });
      }
    }

    function segments(lines, width, style) {
      ctx.lineWidth = width;
      ctx.strokeStyle = style;
      ctx.beginPath();
      copies(at => lines.forEach(([x1, y1, x2, y2]) => {
        ctx.moveTo(...at(x1, y1));
        ctx.lineTo(...at(x2, y2));
      }));
      ctx.stroke();
    }

    function circles(points, style) {
      ctx.fillStyle = style;
      ctx.beginPath();
      copies(at => points.forEach(([x, y, r]) => {
        const [px, py] = at(x, y);
        ctx.moveTo(px + r, py);
        ctx.arc(px, py, r, 0, 2 * Math.PI);
      }));
      ctx.fill();
    }

    /* Draws one step of the brush, mirrored round the centre. */
    function stroke(step, alpha) {
      const { lines, at } = step, size = set.size;
      ctx.lineCap = 'round';
      if (set.style === 'neon') {
        segments(lines, 7 * size, colour(at, alpha * 0.25));
        segments(lines, 1.4 * size, colour(at, alpha * 2.5));
      } else if (set.style === 'ribbon') {
        const [first, , last] = lines;
        segments([[first[2], first[3], last[2], last[3]]], 0.6 * size, colour(at, alpha * 0.8));
      } else if (set.style === 'ink') {
        /* A slow pointer leaves a broad line, a fast one a fine line. */
        const [x1, y1, x2, y2] = lines[1];
        const width = Math.max(0.8, 7 - Math.hypot(x2 - x1, y2 - y1) * 0.4) * size;
        segments([lines[1]], width, colour(at, alpha * 2));
      } else if (set.style === 'dots') {
        circles(lines.map(([, , x, y], i) => [x, y, (i + 1) * 0.9 * size]), colour(at, alpha * 1.4));
      } else if (set.style === 'stardust') {
        const spread = 26 * size;
        circles(lines.map(([, , x, y]) => [
          x + (Math.random() - 0.5) * spread, y + (Math.random() - 0.5) * spread,
          (0.4 + Math.random() * 1.2) * size]), colour(at, alpha * 3));
      } else if (set.style === 'stars') {
        const [, , x, y] = lines[1], r = (2 + Math.random() * 7) * size;
        segments([[x - r, y, x + r, y], [x, y - r, x, y + r]], 0.8, colour(at, alpha * 2.5));
        circles([[x, y, r * 0.2]], colour(at, alpha * 3));
      } else if (set.style === 'bubbles') {
        const [, , x, y] = lines[1], r = (3 + Math.random() * 11) * size;
        ctx.lineWidth = 1;
        ctx.strokeStyle = colour(at, alpha * 1.6);
        ctx.beginPath();
        copies(map => {
          const [px, py] = map(x, y);
          ctx.moveTo(px + r, py);
          ctx.arc(px, py, r, 0, 2 * Math.PI);
        });
        ctx.stroke();
      } else if (set.style === 'petals') {
        /* Two curves bulging either side of the brush's path. */
        const [x1, y1] = lines[0], [, , x2, y2] = lines[2];
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = (y1 - y2) * 0.6, dy = (x2 - x1) * 0.6;
        ctx.fillStyle = colour(at, alpha * 0.2);
        ctx.strokeStyle = colour(at, alpha);
        ctx.lineWidth = 0.6 * size;
        ctx.beginPath();
        copies(map => {
          ctx.moveTo(...map(x1, y1));
          ctx.quadraticCurveTo(...map(mx + dx, my + dy), ...map(x2, y2));
          ctx.quadraticCurveTo(...map(mx - dx, my - dy), ...map(x1, y1));
        });
        ctx.fill();
        ctx.stroke();
      } else if (set.style === 'confetti') {
        const [, , x, y] = lines[1], turn = Math.random() * Math.PI, long = 6 * size;
        const px = x + (Math.random() - 0.5) * 30, py = y + (Math.random() - 0.5) * 30;
        segments([[px, py, px + Math.cos(turn) * long, py + Math.sin(turn) * long]], 3 * size, colour(at, alpha * 3));
      } else if (set.style === 'web') {
        const [, , x, y] = lines[1];
        segments([lines[1]], size, colour(at, alpha * 2));
        segments([[x, y, x * 0.55, y * 0.55]], 0.4 * size, colour(at, alpha * 0.6));
      } else if (set.style === 'lightning') {
        const [x1, y1] = lines[0], [, , x2, y2] = lines[2];
        const jolt = () => (Math.random() - 0.5) * 24 * size;
        const mx = (x1 + x2) / 2 + jolt(), my = (y1 + y2) / 2 + jolt();
        segments([[x1, y1, mx, my], [mx, my, x2, y2]], 0.9 * size, colour(at, alpha * 1.5));
      } else {
        segments(lines, size, colour(at, alpha));
      }
    }

    function advance(now) {
      const cx = w / 2, cy = h / 2;
      return { at: now, lines: threads.map(t => {
        const x1 = t.x - cx, y1 = t.y - cy;
        t.vx = (t.vx + (brush.x - t.x) * t.k) * 0.84;
        t.vy = (t.vy + (brush.y - t.y) * t.k) * 0.84;
        t.x += t.vx; t.y += t.vy;
        return [x1, y1, t.x - cx, t.y - cy];
      }) };
    }

    function frame(now) {
      /* The brush stops shortly after the pointer does. */
      const moving = now < until;
      const step = moving ? advance(now) : null;
      if (keep) {
        if (step && fresh) { fresh = false; blocked = !!api.begin && api.begin() === false; }
        if (step && !blocked) stroke(step, 0.22);
      } else {
        if (step) trail.push(step);
        trail = trail.filter(p => now - p.at < LIFE);
        ctx.clearRect(0, 0, w, h);
        trail.forEach(p => stroke(p, 0.3 * (1 - (now - p.at) / LIFE)));
      }
      if (moving || trail.length) requestAnimationFrame(frame);
      else {
        running = false; fresh = true;
        if (keep && !blocked && api.end) api.end();
      }
    }

    function lift(x, y) { fresh = true; threads.forEach(t => { t.x = x; t.y = y; t.vx = t.vy = 0; }); }
    function to(x, y) {
      if (calm && !app) return;
      if (!running) lift(x, y);
      brush.x = x; brush.y = y;
      until = performance.now() + 500;
      if (!running) { running = true; requestAnimationFrame(frame); }
    }
    /* Measured from the centre, which holds for the tilted cards too. */
    const spot = e => {
      const r = host.getBoundingClientRect();
      return [w / 2 + e.clientX - r.left - r.width / 2, h / 2 + e.clientY - r.top - r.height / 2];
    };
    host.addEventListener('pointermove', e => {
      if (e.target.closest(SKIP)) { until = 0; return; }
      if (!e.isPrimary || ((api.hold || calm) && !e.buttons)) return;
      demoing = 0;
      to(...spot(e));
    });
    if (app) host.addEventListener('pointerdown', e => {
      if (e.target.closest(SKIP) || !e.isPrimary || e.button) return;
      lift(...spot(e));                /* each press starts its own stroke */
      to(...spot(e));
    });

    /* Draws a pattern by itself, then rests. Shown finished if motion is off. */
    let demoing = 0;
    function demo(petals) {
      const run = ++demos, start = performance.now();
      const at = t => {
        const turn = t * 4 * Math.PI, r = Math.min(w, h) * (0.14 + 0.32 * Math.abs(Math.sin(turn * petals)));
        return [w / 2 + r * Math.cos(turn), h / 2 + r * Math.sin(turn)];
      };
      wipe(ctx.canvas);
      if (calm) {
        lift(...at(0));
        for (let i = 0; i < 270; i++) { [brush.x, brush.y] = at(i / 270); stroke(advance(i * 16), 0.22); }
        return;
      }
      demoing = run;
      (function next(now) {
        const t = (now - start) / DEMO;
        if (demoing !== run) return;
        if (t >= 1) { demoing = 0; until = 0; return; }
        to(...at(Math.max(t, 0)));
        requestAnimationFrame(next);
      })(start);
    }

    const api = { set, sheet, use, demo, stop() { until = 0; fresh = true; }, busy: () => demoing > 0, drop: c => sheets.delete(c), keep: c => { sheets.add(c); fit(c); } };
    return api;
  }
  let demos = 0;

  window.PaintLight = { paint, blit, copyOf, wipe, calm, STYLES, FOLDS, COLOURS, HUES };

  ['hero', 'contact', 'nowLab'].forEach(id => {
    const host = document.getElementById(id);
    if (host) paint(host);
  });

  /* Three small canvases that draw themselves once, then can be painted on. */
  const CARDS = [
    { petals: 1.5, back: '#12203a', set: { style: 'neon', folds: 8, colour: 'ocean' } },
    { petals: 2.5, back: '#111111', set: { style: 'threads', folds: 6, colour: 'rainbow' } },
    { petals: 1.25, back: '#edeade', set: { style: 'petals', folds: 5, colour: 'rose' } },
  ];
  function fan(size) {
    const box = document.createElement('div');
    box.className = 'light-fan';
    box.setAttribute('aria-hidden', 'true');
    const arts = CARDS.map(card => {
      const el = document.createElement('div');
      el.className = 'light-card';
      el.style.background = card.back;
      box.append(el);
      return { el, card };
    });
    function play() { arts.forEach(a => { if (!a.art.busy()) a.art.demo(a.card.petals); }); }
    /* Set up when first reached, so the cards have their final size. */
    new IntersectionObserver((entries, watch) => {
      if (!entries.some(e => e.isIntersecting)) return;
      watch.disconnect();
      arts.forEach(a => { a.art = paint(a.el, true); Object.assign(a.art.set, a.card.set, { size }); });
      box.play = play;
      play();
    }, { threshold: 0.6 }).observe(box);
    return box;
  }

  /* The project tile shows the same cards, and redraws them when pointed at. */
  const tileLink = PLAY && document.querySelector('.eyes-grid a.eye-tile__title[href$="/paint-with-light/"]');
  if (tileLink) {
    const tile = tileLink.closest('.eye-tile'), cards = fan(0.5);
    tile.classList.add('eye-tile--light');
    tile.querySelector('.eye-tile__shot img').replaceWith(cards);
    if (!calm) ['pointerenter', 'focusin'].forEach(on => tile.addEventListener(on, () => cards.play && cards.play()));
  }

  const news = document.getElementById('newsletter-section');
  if (!PLAY || !news) return;
  const peek = document.createElement('section');
  peek.className = 'play-break play-peek';
  peek.innerHTML = '<div class="play-head"><h2>Paint with light</h2>' +
    `<p>${calm ? 'A small taste of my drawing app.' : 'A small taste of my drawing app. Go on, paint on a card.'}</p></div>` +
    '<div class="peek-foot"><a class="peek-open" href="https://kabir3112.github.io/paint-with-light/">Open Paint with light <span aria-hidden="true">&rarr;</span></a>' +
    '<p>Inside: more brush styles, symmetry, layers, background colours and saving your picture.</p></div>';
  peek.querySelector('.play-head').after(fan(0.8));
  (news.closest('.story-block') || news).before(peek);
  paint(peek);
})();
