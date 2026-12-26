/* CURSOR TRAIL — a fading line that follows the mouse across the whole site.
   Mouse only, and off for reduced motion. */
(function () {
  'use strict';

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.className = 'cursor-trail';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:10001';
  document.body.append(canvas);

  const ctx = canvas.getContext('2d');
  const points = [];
  const LIFE = 520;
  let raf = 0;

  function draw(now) {
    raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    while (points.length && now - points[0].t > LIFE) points.shift();

    /* The accent colour, so it follows the theme set in the editor. */
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--green-light') || '#7a9a6a';
    ctx.lineCap = 'round';
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const life = Math.max(0, 1 - (now - b.t) / LIFE);
      ctx.globalAlpha = life * 0.85;
      ctx.lineWidth = life * 6;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (points.length) raf = requestAnimationFrame(draw);
  }

  window.addEventListener('pointermove', (e) => {
    if (reduce.matches || e.pointerType !== 'mouse') return;
    points.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    if (points.length > 90) points.shift();
    if (!raf) raf = requestAnimationFrame(draw);
  }, { passive: true });
})();
