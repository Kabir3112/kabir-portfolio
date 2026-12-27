/* Mirrored light painting that follows the pointer (Home, Contact, Play). */
(function () {
  'use strict';
  const PLAY = true;                 /* false removes the Play screen */
  const FOLDS = [6, 8, 12, 4];
  const LIFE = 2500;                 /* ms a trail stays before it is gone */
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Draws on a canvas behind `host`; returns a control for the fold count. */
  function paint(host, keep) {
    let trail = [];
    const canvas = document.createElement('canvas');
    canvas.className = 'sym-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.classList.add('sym-host');
    host.prepend(canvas);
    const ctx = canvas.getContext('2d');
    const brush = { x: 0, y: 0 };
    const threads = [0.02, 0.035, 0.055].map(k => ({ k, x: 0, y: 0, vx: 0, vy: 0 }));
    let w = 0, h = 0, fold = 0, until = 0, running = false;

    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth; h = host.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    new ResizeObserver(size).observe(host);
    size();

    /* Draws one step of the brush, mirrored round the centre. */
    function stroke(step, alpha) {
      const n = FOLDS[fold], cx = w / 2, cy = h / 2;
      ctx.strokeStyle = `rgba(150,185,150,${alpha})`;
      ctx.beginPath();
      step.lines.forEach(([x1, y1, x2, y2]) => {
        for (let i = 0; i < n; i++) {
          const a = i * 2 * Math.PI / n, c = Math.cos(a), s = Math.sin(a);
          [1, -1].forEach(m => {
            ctx.moveTo(cx + x1 * c - y1 * m * s, cy + x1 * s + y1 * m * c);
            ctx.lineTo(cx + x2 * c - y2 * m * s, cy + x2 * s + y2 * m * c);
          });
        }
      });
      ctx.stroke();
    }

    function frame(now) {
      /* The brush stops shortly after the pointer does. */
      const moving = now < until;
      let step = null;
      if (moving) {
        const cx = w / 2, cy = h / 2;
        step = { at: now, lines: threads.map(t => {
          const x1 = t.x - cx, y1 = t.y - cy;
          t.vx = (t.vx + (brush.x - t.x) * t.k) * 0.84;
          t.vy = (t.vy + (brush.y - t.y) * t.k) * 0.84;
          t.x += t.vx; t.y += t.vy;
          return [x1, y1, t.x - cx, t.y - cy];
        }) };
      }
      ctx.lineWidth = 1;
      if (keep) {                       /* the Play screen keeps its art */
        if (step) stroke(step, 0.22);
      } else {
        if (step) trail.push(step);
        trail = trail.filter(p => now - p.at < LIFE);
        ctx.clearRect(0, 0, w, h);
        trail.forEach(p => stroke(p, 0.3 * (1 - (now - p.at) / LIFE)));
      }
      if (moving || trail.length) requestAnimationFrame(frame);
      else running = false;
    }

    function to(x, y) {
      if (calm) return;
      if (!running) threads.forEach(t => { t.x = x; t.y = y; t.vx = t.vy = 0; });
      brush.x = x; brush.y = y;
      until = performance.now() + 500;
      if (!running) { running = true; requestAnimationFrame(frame); }
    }
    host.addEventListener('pointermove', e => {
      const r = host.getBoundingClientRect();
      to(e.clientX - r.left, e.clientY - r.top);
    });

    return {
      next() { fold = (fold + 1) % FOLDS.length; ctx.clearRect(0, 0, w, h); return FOLDS[fold]; },
      clear() { ctx.clearRect(0, 0, w, h); },
    };
  }

  ['hero', 'contact', 'nowLab'].forEach(id => {
    const host = document.getElementById(id);
    if (host) paint(host);
  });

  const news = document.getElementById('newsletter-section');
  if (!PLAY || !news) return;
  const play = document.createElement('section');
  play.className = 'play-break';
  play.innerHTML = '<div class="play-head"><h2>Paint with light</h2>' +
    '<p>Move your pointer, or swipe sideways.</p></div>' +
    '<div class="play-tools"><button type="button">Symmetry ×6</button><button type="button">Clear</button></div>';
  (news.closest('.story-block') || news).before(play);
  const art = paint(play, true);
  const [sym, clear] = play.querySelectorAll('button');
  sym.addEventListener('click', () => { sym.textContent = 'Symmetry ×' + art.next(); });
  clear.addEventListener('click', art.clear);
})();
