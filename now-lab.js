/* ============================================================
   NOW LAB — the interactive project showcase in the "Now" panel.
   Projects hang from a 3D keychain; moving the cursor behind it
   weaves mirrored threads of light.

   ▼▼▼  ADD YOUR PROJECT LINKS HERE  ▼▼▼

   title  – project name
   blurb  – one or two sentences
   tag    – small label in the card corner
   url    – paste the link; leave '' to show "Link coming soon"
   preview – screenshot shown on the card (images/previews/, 16:10)
   links  – optional extra buttons under the card: { label, url }
   brief  – the project walkthrough page (briefs/)
   charm  – what hangs on the ring: { shape, label, mark }
            shape: 'blade' | 'fob' | 'bar'
   color  – [r, g, b] of the charm and the threads
   ============================================================ */
const NOW_PROJECTS = [
  {
    title: 'OceanAtlas',
    brief: 'briefs/ocean-atlas.html',
    preview: 'images/previews/ocean-atlas.jpg',
    blurb: 'A 3D globe for exploring the seas: submarine cables, oil pipelines, ships, marine life and ocean weather as layers you can switch on.',
    tag: 'Live',
    url: 'https://kabir3112.github.io/ocean-atlas/',
    charm: { shape: 'blade', label: 'OceanAtlas', mark: '01' },
    color: [112, 178, 196],
  },
  {
    title: 'Interface demos',
    brief: 'briefs/interface-demos.html',
    preview: 'images/previews/interface-demos.jpg',
    blurb: 'Two experiments: an effects engine for loaders, transitions, scroll and hover effects, and a tool that generates artwork from a name.',
    tag: 'Live',
    url: 'https://kabir3112.github.io/interface-demos/',
    links: [
      { label: 'Effects engine', url: 'https://kabir3112.github.io/effects-engine/' },
      { label: 'Signature visual', url: 'https://kabir3112.github.io/signature-visual/' },
    ],
    charm: { shape: 'fob', label: 'Demos', mark: '02' },
    color: [226, 184, 92],
  },
  {
    title: 'Drift',
    brief: 'briefs/drift.html',
    preview: 'images/previews/drift.jpg',
    blurb: 'A gravity-flipping arcade game built in Godot. Tap, or press Space on a keyboard, to flip and dodge the obstacles.',
    tag: 'Live',
    url: 'https://kabir3112.github.io/drift-game/',
    charm: { shape: 'blade', label: 'Drift', mark: '03' },
    color: [72, 204, 244],
  },
  {
    title: 'Converge',
    brief: 'briefs/converge.html',
    preview: 'images/previews/converge.jpg',
    blurb: 'A tech and AI email newsletter, in pilot. A script picks stories from the newsletters I follow and I edit them. Three web issues so far.',
    tag: 'Pilot',
    url: 'https://kabir3112.github.io/converge/',
    charm: { shape: 'fob', label: 'Converge', mark: '04' },
    color: [214, 132, 112],
  },
  {
    title: 'Pit Wall',
    brief: 'briefs/pit-wall.html',
    preview: 'images/previews/pit-wall.jpg',
    blurb: 'A Formula 1 season replay that shows who could still win the championship after each race, and what every driver needed.',
    tag: 'Live',
    url: 'https://kabir3112.github.io/pit-wall/',
    charm: { shape: 'blade', label: 'Pit Wall', mark: '05' },
    color: [214, 90, 84],
  },
  {
    title: 'Soundprint',
    brief: 'briefs/soundprint.html',
    preview: 'images/previews/soundprint.jpg',
    blurb: 'Spotify listening history as a story you play: guess, scratch, flip and share. Built with Python, SQLite and vanilla JavaScript. Shown so far on made-up sample data only.',
    tag: 'Beta (testing ongoing)',
    url: 'https://kabir3112.github.io/soundprint-live/',
    charm: { shape: 'fob', label: 'Soundprint', mark: '06' },
    color: [255, 150, 200],
  },
  {
    title: 'Paint with light',
    brief: 'briefs/paint-with-light.html',
    preview: 'images/previews/paint-with-light.jpg',
    blurb: 'Paint mirrored patterns of light, build them up in layers, and save the picture.',
    tag: 'Live',
    url: 'https://kabir3112.github.io/paint-with-light/',
    charm: { shape: 'blade', label: 'Light', mark: '07' },
    color: [190, 160, 240],
  },
  {
    title: 'This portfolio',
    brief: 'briefs/portfolio.html',
    preview: 'images/previews/portfolio.jpg',
    blurb: 'The site you are on, built hands-on with AI tools. Yes, the eyes are watching your cursor.',
    tag: 'Live',
    url: '',
    note: 'You are looking at it',
    charm: { shape: 'bar', label: 'Portfolio', mark: '08' },
    color: [146, 186, 122],
  },
];

(function () {
  'use strict';

  const lab = document.getElementById('nowLab');
  if (!lab) return;

  const stage  = lab.querySelector('.lab-stage');
  const canvas = lab.querySelector('.lab-silk');
  const chain  = lab.querySelector('.lab-chain');
  const list   = lab.querySelector('.lab-list');
  const symBtn = lab.querySelector('.lab-symmetry');
  const ctx    = canvas.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const safeUrl = url => /^https?:\/\//i.test(url);

  if (!finePointer.matches) {
    const hint = lab.querySelector('.lab-head__hint');
    if (hint) hint.textContent = 'Swipe the charms to swing them. Swipe sideways around them to paint.';
  }

  /* ── Cards ─────────────────────────────────────────────── */

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  const cards = NOW_PROJECTS.map((project, i) => {
    const item = el('li', 'lab-item');
    item.style.setProperty('--i', i);
    item.style.setProperty('--accent', `rgb(${project.color.join(',')})`);

    const safe = safeUrl(project.url);
    const card = el(safe ? 'a' : 'button', 'lab-card');
    if (safe) {
      card.href = project.url;
      card.target = '_blank';
      card.rel = 'noopener noreferrer';
    } else {
      card.type = 'button';
    }

    const top = el('span', 'lab-card__top');
    top.append(el('span', 'lab-card__num', String(i + 1).padStart(2, '0')),
               el('span', 'lab-card__tag', project.tag));
    if (project.preview) {
      const shot = el('span', 'lab-card__preview');
      const img = el('img');
      img.src = project.preview;
      img.alt = '';
      img.loading = 'lazy';
      img.width = 800;
      img.height = 500;
      /* No picture is better than a broken one. */
      img.addEventListener('error', () => shot.remove());
      shot.append(img);
      card.append(shot);
    }

    const foot = el('span', 'lab-card__foot');
    if (safe) {
      const address = project.url.replace(/^https?:\/\//i, '').replace(/\/$/, '');
      foot.append(el('span', 'lab-card__address', address), el('span', 'lab-card__open', 'Open ↗'));
    } else {
      foot.append(el('span', 'lab-card__address', project.note || 'Link coming soon'));
    }

    card.append(
      top,
      el('span', 'lab-card__title', project.title),
      el('span', 'lab-card__blurb', project.blurb),
      foot,
    );

    card.addEventListener('pointerenter', () => { select(i); nudge(i, 1.6); });
    card.addEventListener('focus', () => { select(i); nudge(i, 1.6); });
    card.addEventListener('click', () => { select(i); nudge(i, 4); });

    /* 3D tilt and spotlight follow the pointer across the card. */
    card.addEventListener('pointermove', (e) => {
      if (!finePointer.matches || reduce.matches) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
      card.style.setProperty('--rx', `${((0.5 - y) * 7).toFixed(2)}deg`);
      card.style.setProperty('--ry', `${((x - 0.5) * 7).toFixed(2)}deg`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });

    item.append(card);
    const extra = (project.links || []).filter(link => safeUrl(link.url));
    if (extra.length) {
      const row = el('div', 'lab-links');
      extra.forEach(link => {
        const a = el('a', 'lab-sublink', `${link.label} ↗`);
        a.href = link.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.addEventListener('pointerenter', () => select(i));
        a.addEventListener('focus', () => select(i));
        row.append(a);
      });
      item.append(row);
    }
    list.append(item);
    return card;
  });

  /* ── Keychain ──────────────────────────────────────────────
     Drawn in a fixed 600 × 640 space and scaled to the stage. Each
     charm is a damped pendulum hanging from a point on the ring,
     and its body is a few stacked copies, which gives it a real
     edge when it turns. */

  const SPACE_W = 600;
  const SPACE_H = 640;
  const RING = { x: 300, y: 206, r: 46 };
  const LINK = 34;

  const OUTLINES = {
    blade: { w: 118, h: 312, d: 'M20 4H98L114 24V268L78 308H16L4 294V20Z' },
    fob:   { w: 138, h: 276, d: 'M46 4H92C108 4 112 24 118 46L132 196C136 244 112 272 69 272S2 244 6 196L20 46C26 24 30 4 46 4Z' },
    bar:   { w: 106, h: 296, d: 'M36 4H70L78 24H94Q102 24 102 34V282Q102 292 92 292H14Q4 292 4 282V34Q4 24 12 24H28Z' },
    eyes:  { w: 150, h: 150, d: 'M75 4C116 4 146 34 146 75S116 146 75 146S4 116 4 75S34 4 75 4Z' },
  };

  const rgb = (c, k) => `rgb(${c.map(v => clamp(Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)), 0, 255)).join(',')})`;

  function charmFace(id, spec, color, flip) {
    const o = OUTLINES[spec.shape];
    const cx = o.w / 2;
    const ink = spec.shape === 'bar' ? '#2a2a24' : '#12200f';
    let art = `<circle cx="${cx}" cy="19" r="7" fill="#1c2a1a" stroke="#dfe3dc" stroke-width="3"/>`;
    const fill = `url(#${id})`;
    let stops = [rgb(color, 0.6), rgb(color, 0.05), rgb(color, -0.22)];
    let opacity = 0.93;

    if (spec.shape === 'bar') {
      stops = ['#fbfaf4', '#e9e6da', '#cfcbbd'];
      opacity = 1;
      art += `<rect x="12" y="34" width="6" height="248" rx="3" fill="${rgb(color, 0)}"/>`;
    }
    if (spec.shape === 'blade') {
      art += `<path d="M20 44H98M30 30V292" stroke="#fff" stroke-opacity=".55" fill="none"/>`;
    }
    if (spec.shape === 'fob') {
      art += [228, 240, 252].map(y => `<path d="M38 ${y}H100" stroke="${ink}" stroke-opacity=".45" stroke-width="4" stroke-linecap="round"/>`).join('');
    }
    if (spec.shape !== 'eyes') {
      const size = spec.shape === 'fob' ? 30 : 38;
      const tx = cx + 10;
      const ty = spec.shape === 'fob' ? 216 : o.h - 34;
      /* Charms hanging to the right read top-down, so they are not upside down. */
      const place = flip ? `translate(${cx - 10} 82) rotate(90)` : `translate(${tx} ${ty}) rotate(-90)`;
      art += `<text transform="${place}" font-family="DM Sans, sans-serif" font-weight="500" font-size="${size}" letter-spacing="-.5" fill="${ink}">${spec.label}</text>`;
      art += `<text x="${cx}" y="62" text-anchor="middle" font-family="Cormorant Garamond, serif" font-style="italic" font-weight="600" font-size="28" fill="${ink}">${spec.mark}</text>`;
    }

    return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${stops[0]}"/><stop offset=".5" stop-color="${stops[1]}"/><stop offset="1" stop-color="${stops[2]}"/>
      </linearGradient></defs>
      <path d="${o.d}" fill="${fill}" fill-opacity="${opacity}" stroke="#fff" stroke-opacity=".55" stroke-width="1.5"/>
      <path d="${o.d}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="7" transform="translate(${o.w * 0.04} ${o.h * 0.04}) scale(.92)"/>
      ${art}`;
  }

  const svg = (o, inner, cls) =>
    `<svg class="${cls}" width="${o.w}" height="${o.h}" viewBox="0 0 ${o.w} ${o.h}">${inner}</svg>`;

  function makeCharm(spec, color, rest, index) {
    const o = OUTLINES[spec.shape];
    const node = el('div', `charm charm--${spec.shape}`);
    const rad = rest * Math.PI / 180;
    node.style.left = `${RING.x - RING.r * Math.sin(rad * 0.8)}px`;
    node.style.top = `${RING.y + RING.r * Math.cos(rad * 0.8)}px`;

    const edge = spec.shape === 'bar' ? '#a9a595' : rgb(color, -0.48);
    let html = `<span class="charm__link"></span><div class="charm__body" style="width:${o.w}px;height:${o.h}px;left:${-o.w / 2}px">`;
    for (let k = 4; k >= 1; k--) {
      html += `<div class="charm__layer" style="transform:translateZ(${-k * 2.5}px)">${svg(o, `<path d="${o.d}" fill="${edge}"/>`, '')}</div>`;
    }
    html += `<div class="charm__layer charm__front">${svg(o, charmFace(`charm-fill-${index}`, spec, color, rest < 0), '')}`;
    if (spec.shape === 'eyes') {
      html += '<span class="charm__eye charm__eye--l"><img src="Avatar/eyeball.webp" alt="" draggable="false"></span>'
            + '<span class="charm__eye charm__eye--r"><img src="Avatar/eyeball.webp" alt="" draggable="false"></span>';
    }
    html += '</div></div>';
    node.innerHTML = html;
    chain.append(node);
    return node;
  }

  /* One charm per project, plus the pair of eyes. */
  const specs = NOW_PROJECTS.map((p, i) => ({ spec: p.charm, color: p.color, project: i }));
  specs.splice(Math.ceil(specs.length / 2), 0, { spec: { shape: 'eyes' }, color: [232, 228, 210], project: -1 });

  const spread = Math.min(92, 31 * (specs.length - 1));
  const charms = specs.map(({ spec, color, project }, i) => {
    const rest = specs.length > 1 ? spread / 2 - (spread * i) / (specs.length - 1) : 0;
    const node = makeCharm(spec, color, rest, i);
    return {
      node, project, rest,
      body: node.querySelector('.charm__body'),
      angle: rest, va: 0, turn: 0, vt: 0, lift: 0,
      length: LINK + OUTLINES[spec.shape].h * 0.55,
      z: spec.shape === 'eyes' ? 6 : i,
    };
  });
  const eyes = [...chain.querySelectorAll('.charm__eye')];

  let active = -1;
  let scale = 1;

  function nudge(project, strength) {
    const c = charms.find(ch => ch.project === project);
    if (!c) return;
    c.va += (c.angle >= c.rest ? -1 : 1) * strength * 0.7;
    c.vt += strength * 2.2;
    wake();
  }

  function select(i) {
    if (i === active) return;
    active = i;
    cards.forEach((c, n) => c.classList.toggle('is-active', n === i));
    stage.style.setProperty('--accent', `rgb(${NOW_PROJECTS[i].color.join(',')})`);
    wake();
  }

  function place() {
    charms.forEach(c => {
      const front = c.project === active;
      c.node.style.zIndex = front ? 20 : 2 + c.z;
      c.node.style.transform = `translateZ(${(c.lift * 40).toFixed(1)}px) rotate(${c.angle.toFixed(2)}deg) scale(${(1 + c.lift * 0.05).toFixed(3)})`;
      c.body.style.transform = `rotateY(${c.turn.toFixed(2)}deg)`;
    });
  }

  /* ── Silk ──────────────────────────────────────────────────
     Three springy threads chase the pointer; every stroke is
     repeated around the ring and mirrored, so any scribble comes
     out symmetrical. */

  const SYMMETRY = [6, 8, 12, 4];
  let folds = 0;
  let W = 0, H = 0;
  let silkUntil = 0;
  let hue = NOW_PROJECTS[0].color.slice();
  const brush = { x: 0, y: 0, on: false, painted: false };
  const threads = [0.07, 0.045, 0.028].map(k => ({ k, x: 0, y: 0, vx: 0, vy: 0 }));

  function clearSilk() { ctx.clearRect(0, 0, W, H); }

  function seed(x, y) {
    threads.forEach(t => { t.x = x; t.y = y; t.vx = t.vy = 0; });
  }

  function weave(dt, now) {
    if (now > silkUntil) {
      if (brush.painted) { clearSilk(); brush.painted = false; }
      return;
    }
    /* Old strokes fade slowly. */
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = `rgba(0,0,0,${0.012 * dt})`;
    ctx.fillRect(0, 0, W, H);

    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 1.1;
    const cx = W / 2, cy = H * (RING.y / SPACE_H) + H * 0.14;
    const n = SYMMETRY[folds];

    threads.forEach((t, i) => {
      const px = t.x, py = t.y;
      t.vx = (t.vx + (brush.x - t.x) * t.k) * 0.84;
      t.vy = (t.vy + (brush.y - t.y) * t.k) * 0.84;
      t.x += t.vx;
      t.y += t.vy;
      const speed = Math.hypot(t.vx, t.vy);
      if (speed < 0.3) return;
      const tint = hue.map(v => Math.round(v + (255 - v) * i * 0.18));
      ctx.strokeStyle = `rgba(${tint.join(',')},${clamp(0.18 + speed * 0.02, 0.18, 0.6)})`;
      ctx.beginPath();
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU, cos = Math.cos(a), sin = Math.sin(a);
        for (const flip of [1, -1]) {
          const x1 = (px - cx) * flip, y1 = py - cy;
          const x2 = (t.x - cx) * flip, y2 = t.y - cy;
          ctx.moveTo(cx + x1 * cos - y1 * sin, cy + x1 * sin + y1 * cos);
          ctx.lineTo(cx + x2 * cos - y2 * sin, cy + x2 * sin + y2 * cos);
        }
      }
      ctx.stroke();
      brush.painted = true;
    });
    ctx.globalCompositeOperation = 'source-over';
  }

  function paintAt(x, y) {
    const now = performance.now();
    if (!brush.on || now > silkUntil) seed(x, y);
    brush.on = true;
    brush.x = x;
    brush.y = y;
    silkUntil = now + 7000;
    wake();
  }

  /* A still flourish so the stage is never empty on arrival. */
  function flourish() {
    const cx = W / 2, cy = H * 0.46, r = Math.min(W, H) * 0.34;
    seed(cx + r, cy);
    brush.on = true;
    silkUntil = performance.now() + 7000;
    for (let i = 0; i < 110; i++) {
      const a = i / 22;
      brush.x = cx + Math.cos(a) * r * (0.75 + 0.25 * Math.sin(a * 3));
      brush.y = cy + Math.sin(a * 1.6) * r * 0.6;
      weave(0.2, performance.now());
    }
    brush.on = false;
  }

  if (symBtn) {
    symBtn.addEventListener('click', () => {
      folds = (folds + 1) % SYMMETRY.length;
      symBtn.textContent = `Symmetry ×${SYMMETRY[folds]}`;
      clearSilk();
      if (!reduce.matches) { flourish(); wake(); }
    });
  }

  /* ── Animation ─────────────────────────────────────────── */

  let raf = 0, last = 0, visible = false, dropped = false;
  const pointer = { x: -1e4, y: -1e4, moved: 0 };
  const look = { x: 0, y: 0 };
  let blink = 0, nextBlink = 3;
  let grab = null;

  function step(now) {
    raf = 0;
    const dt = Math.min((now - last) / 16.67 || 1, 2.5);
    last = now;
    const time = now / 1000;
    const rect = stage.getBoundingClientRect();
    const lean = now - pointer.moved > 2500 ? Math.sin(time * 0.5) * 0.4
      : clamp((pointer.x - rect.left - rect.width / 2) / (window.innerWidth / 2), -1, 1);

    const goal = NOW_PROJECTS[Math.max(active, 0)].color;
    hue = hue.map((v, i) => v + (goal[i] - v) * 0.08 * dt);

    charms.forEach((c, i) => {
      if (grab && grab.charm === c) {
        const next = grab.target;
        c.va = (next - c.angle) * 0.5;
        c.angle = next;
      } else {
        const sway = Math.sin(time * 1.1 + i * 1.9) * 1.4;
        c.va += (c.rest + sway - c.angle) * 0.012 * dt;
        c.va *= Math.pow(0.975, dt);
        c.angle += c.va * dt;
      }
      c.angle = clamp(c.angle, -125, 125);
      c.vt += (lean * 30 + Math.sin(time * 0.7 + i) * 6 - c.turn) * 0.02 * dt;
      c.vt *= Math.pow(0.9, dt);
      c.turn += c.vt * dt;
      c.lift += ((c.project === active && active >= 0 ? 1 : 0) - c.lift) * 0.12 * dt;
    });
    place();

    if (eyes.length) {
      const e = eyes[0].getBoundingClientRect();
      const idle = now - pointer.moved > 2500;
      const dx = pointer.x - (e.right + e.left) / 2, dy = pointer.y - (e.top + e.bottom) / 2;
      const d = Math.hypot(dx, dy) || 1;
      look.x += ((idle ? Math.sin(time * 0.9) * 0.6 : dx / d * Math.min(1, d / 120)) - look.x) * 0.14 * dt;
      look.y += ((idle ? Math.sin(time * 0.6) * 0.3 : dy / d * Math.min(1, d / 120)) - look.y) * 0.14 * dt;
      nextBlink -= dt / 60;
      if (nextBlink <= 0) { blink = 1; nextBlink = 2.5 + Math.random() * 3.5; }
      blink = Math.max(0, blink - 0.08 * dt);
      const open = Math.max(0.08, 1 - Math.sin(blink * Math.PI));
      eyes.forEach(eye => {
        eye.style.transform = `scaleY(${open.toFixed(2)})`;
        eye.firstChild.style.transform = `translate(${(look.x * 7).toFixed(1)}px, ${(look.y * 7).toFixed(1)}px)`;
      });
    }

    weave(dt, now);
    wake();
  }

  function wake() {
    if (reduce.matches) {
      /* No motion: hang still, just bring the chosen charm forward. */
      charms.forEach(c => { c.angle = c.rest; c.turn = 0; c.lift = c.project === active ? 1 : 0; });
      place();
      return;
    }
    if (visible && !document.hidden && !raf) raf = requestAnimationFrame(step);
  }

  /* ── Input ─────────────────────────────────────────────── */

  /* Where a charm would have to point to follow the cursor. */
  function angleTo(charm, clientX, clientY) {
    const r = chain.getBoundingClientRect();
    const x = (clientX - r.left) / scale - parseFloat(charm.node.style.left);
    const y = (clientY - r.top) / scale - parseFloat(charm.node.style.top);
    return clamp(Math.atan2(-x, y) * 180 / Math.PI, -125, 125);
  }

  charms.forEach(c => {
    c.body.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || grab) return;
      if (c.project >= 0) select(c.project);
    });
    c.body.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      stage.setPointerCapture(e.pointerId);
      grab = { charm: c, x: e.clientX, travel: 0, target: c.angle,
               offset: c.angle - angleTo(c, e.clientX, e.clientY), lastY: e.clientY };
      stage.classList.add('is-grabbing');
      if (c.project >= 0) select(c.project);
      wake();
    });
  });

  stage.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    if (grab) {
      grab.travel += Math.hypot(e.clientX - grab.x, e.clientY - grab.lastY);
      grab.x = e.clientX;
      grab.lastY = e.clientY;
      grab.target = angleTo(grab.charm, e.clientX, e.clientY) + grab.offset;
      return;
    }
    const body = e.target.closest('.charm__body');
    if (body) {
      /* Brushing past a charm sets it swinging. */
      const c = charms.find(ch => ch.body === body);
      c.va -= clamp(e.movementX, -30, 30) * 0.045;
      c.vt += clamp(e.movementX, -30, 30) * 0.12;
    }
    if (!reduce.matches && !e.target.closest('.lab-symmetry')) paintAt(e.clientX - r.left, e.clientY - r.top);
  });
  stage.addEventListener('pointerleave', () => { brush.on = false; });

  function release(e) {
    if (!grab) return;
    const c = grab.charm;
    if (e.type === 'pointerup' && grab.travel < 8) {
      if (c.project < 0) {
        blink = 1;
        c.va += 3;
      } else {
        const { url } = NOW_PROJECTS[c.project];
        if (safeUrl(url)) window.open(url, '_blank', 'noopener');
        else nudge(c.project, 4);
      }
    }
    grab = null;
    stage.classList.remove('is-grabbing');
    wake();
  }
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);

  window.addEventListener('pointermove', (e) => {
    if (!visible) return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.moved = performance.now();
  }, { passive: true });

  /* ── Lifecycle ─────────────────────────────────────────── */

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = stage.clientWidth;
    H = stage.clientHeight;
    scale = W / SPACE_W;
    chain.style.transform = `scale(${scale})`;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    brush.painted = false;
  }

  /* The charms drop into place the first time they are seen. */
  function drop() {
    if (dropped || reduce.matches) return;
    dropped = true;
    charms.forEach((c, i) => { c.angle = c.rest * 0.1; c.va = (i % 2 ? 1 : -1) * 1.6; c.turn = 70; });
    flourish();
  }

  select(0);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
  else window.addEventListener('resize', resize);
  resize();
  place();

  if (window.IntersectionObserver) {
    /* Run only while on screen; cards slide in the first time. */
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) return;
      last = performance.now();
      if (entry.intersectionRatio > 0.3) drop();
      wake();
    }, { threshold: [0, 0.35] }).observe(stage);
    const reveal = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        reveal.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    lab.querySelectorAll('.lab-head, .lab-item').forEach(node => reveal.observe(node));
  } else {
    visible = true;
    lab.querySelectorAll('.lab-head, .lab-item').forEach(node => node.classList.add('is-in'));
    wake();
  }

  document.addEventListener('visibilitychange', wake);
  reduce.addEventListener?.('change', wake);
})();
