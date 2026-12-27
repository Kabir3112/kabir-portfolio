/* Mirrored light painting that follows the pointer (Home, Contact, Play). */
(function () {
  'use strict';
  const PLAY = true;                 /* false removes the Play screen */
  /* Play screen choices; the first entry of each is the default. */
  const STYLES = { threads: 'Silk threads', neon: 'Neon glow', ribbon: 'Ribbon', ink: 'Calligraphy', dots: 'Dots', stardust: 'Stardust',
    stars: 'Twinkle stars', bubbles: 'Bubbles', petals: 'Petals', confetti: 'Confetti', web: 'Web', lightning: 'Lightning' };
  const FOLDS = [6, 2, 3, 4, 5, 8, 10, 12, 16, 24];
  const COLOURS = { sage: 'Sage', rainbow: 'Rainbow', ember: 'Ember', ocean: 'Ocean', rose: 'Rose', purple: 'Purple', cream: 'Cream' };
  const HUES = { sage: [120, 20, 66], ember: [24, 90, 60], ocean: [198, 80, 62], rose: [338, 72, 70], purple: [270, 75, 70], cream: [52, 36, 86] };
  const LIFE = 2500;                 /* ms a trail stays before it is gone */
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Draws on a canvas behind `host`; returns its settings and a clear(). */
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
    const set = { style: 'threads', folds: FOLDS[0], colour: 'sage', size: 1, mirror: true };
    let w = 0, h = 0, until = 0, running = false;

    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      /* Resizing wipes a canvas, so a kept painting is copied across. */
      let old = null;
      if (keep && canvas.width && canvas.height) {
        old = document.createElement('canvas');
        old.width = canvas.width; old.height = canvas.height;
        old.getContext('2d').drawImage(canvas, 0, 0);
      }
      const oldW = w, oldH = h;
      w = host.clientWidth; h = host.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (old) ctx.drawImage(old, (w - oldW) / 2, (h - oldH) / 2, oldW, oldH);
    }
    new ResizeObserver(size).observe(host);
    size();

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
      if (e.target.closest('.play-tools')) { until = 0; return; }
      const r = host.getBoundingClientRect();
      to(e.clientX - r.left, e.clientY - r.top);
    });

    return {
      set,
      clear() { ctx.clearRect(0, 0, w, h); },
      /* Downloads the painting on the screen's own dark background. */
      save() {
        const out = document.createElement('canvas');
        out.width = canvas.width; out.height = canvas.height;
        const o = out.getContext('2d');
        o.fillStyle = getComputedStyle(host).backgroundColor;
        o.fillRect(0, 0, out.width, out.height);
        o.drawImage(canvas, 0, 0);
        const link = document.createElement('a');
        link.download = 'paint-with-light.png';
        link.href = out.toDataURL('image/png');
        link.click();
      },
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
  const options = list => list.map(([value, label]) => `<option value="${value}">${label}</option>`).join('');
  const menu = (name, label, list) => `<label>${label}<select name="${name}">${options(list)}</select></label>`;
  const swatch = ([value, label]) => `<input type="radio" name="colour" value="${value}" title="${label}" aria-label="${label}"` +
    `${value === 'sage' ? ' checked' : ''} style="--swatch:${value === 'rainbow' ? 'conic-gradient(red,gold,lime,aqua,blue,magenta,red)' : `hsl(${HUES[value][0]},${HUES[value][1]}%,${HUES[value][2]}%)`}">`;
  play.innerHTML = '<div class="play-head"><h2>Paint with light</h2>' +
    '<p>Move your pointer, or swipe sideways.</p></div>' +
    '<div class="play-tools">' +
    '<div class="play-palette" role="group" aria-label="Colour">' + Object.entries(COLOURS).map(swatch).join('') +
    '<input type="color" name="custom" value="#7cf2c4" title="Pick your own" aria-label="Pick your own colour"></div>' +
    menu('style', 'Style', Object.entries(STYLES)) +
    menu('folds', 'Symmetry', FOLDS.slice().sort((a, b) => a - b).map(n => [n, '×' + n])) +
    '<label>Brush<input type="range" name="size" min="0.5" max="3" step="0.25" value="1"></label>' +
    '<label class="play-check"><input type="checkbox" name="mirror" checked>Mirror</label>' +
    '<button type="button" data-act="save">Save image</button>' +
    '<button type="button" data-act="clear">Clear</button></div>';
  (news.closest('.story-block') || news).before(play);
  const art = paint(play, true);
  play.querySelector('[name="folds"]').value = art.set.folds;
  /* Changes apply to new strokes, so styles and colours can be layered. */
  play.querySelector('.play-tools').addEventListener('input', e => {
    const { name, value, checked } = e.target;
    if (name === 'mirror') art.set.mirror = checked;
    else if (name === 'custom') {
      art.set.colour = value;
      play.querySelectorAll('[name="colour"]').forEach(r => { r.checked = false; });
    }
    else art.set[name] = name === 'folds' || name === 'size' ? Number(value) : value;
  });
  play.querySelector('[data-act="save"]').addEventListener('click', art.save);
  play.querySelector('[data-act="clear"]').addEventListener('click', art.clear);
})();
