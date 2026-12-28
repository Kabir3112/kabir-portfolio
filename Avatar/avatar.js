/**
 * EyeTracker
 * Moves eyeball PNGs within eye sockets to follow the mouse cursor.
 * Movement is translation-based (slides within the socket), not rotation.
 *
 * CALIBRATION (first-time setup):
 *   1. Set data-debug="true" on your .avatar-wrapper element
 *   2. Click: left eye CENTER → left eye socket EDGE → right eye CENTER → right eye socket EDGE
 *   3. Console outputs ready-to-paste CSS — copy it into avatar.css
 *   4. Set data-debug="false" and reload
 *
 * OPTIONS:
 *   lerpSpeed    {number}  0–1, smoothness of following. Lower = dreamier. Default: 0.08
 *   travel       {object}  How far an eye moves from its centre, in % of the eyeball's own size.
 *   white        {object}  Half width/height of the white of the eye, same units. The iris is
 *                          clipped to it, as if sliding under the eyelids.
 *                          Never use px here: the avatar is drawn at many sizes.
 *   minDist      {number}  Min cursor distance before movement starts (prevents jitter). Default: 20
 *   idleDelay    {number}  ms before idle drift begins. Default: 2000
 */
class EyeTracker {
  constructor(container, options = {}) {
    this.container = container;

    this.opts = {
      lerpSpeed:    0.08,
      travel:       { x: 33, y: 20 },
      white:        { x: 76, y: 40 },
      minDist:      20,
      idleDelay:    2000,
      ...options,
    };

    // Each eye tracks its own x/y offset (% of its size) independently
    this.eyes = [...container.querySelectorAll('.eyeball')].map(el => ({
      el,
      x: 0,
      y: 0,
    }));

    this.mouse      = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    this.lastMoveAt = Date.now();
    this.idleClock  = 0;

    this._handleMouseMove = (e) => {
      const at = e.touches?.[0] ?? e;
      this.mouse.x    = at.clientX;
      this.mouse.y    = at.clientY;
      this.lastMoveAt = Date.now();
    };

    if (container.dataset.debug === 'true') {
      this._initDebugMode();
    }

    /* The loop only runs while the avatar is on screen, and never for people
       who ask for reduced motion: their eyes sit centred. */
    this.calm     = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.onScreen = true;
    this._raf     = null;
    this._frame   = this._tick.bind(this);
    this._centre();

    this.calm.addEventListener?.('change', () => this._sync());
    if (window.IntersectionObserver) {
      new IntersectionObserver(([entry]) => {
        this.onScreen = entry.isIntersecting;
        this._sync();
      }).observe(container);
    }
    window.addEventListener('mousemove', this._handleMouseMove);
    /* Touch, not pointer, events: those stop as soon as a drag becomes a scroll. */
    window.addEventListener('touchstart', this._handleMouseMove, { passive: true });
    window.addEventListener('touchmove', this._handleMouseMove, { passive: true });
    this._sync();
  }

  _centre() {
    for (const eye of this.eyes) {
      eye.x = eye.y = 0;
      this._draw(eye);
    }
  }

  /* All in %, so it scales with the avatar. The clip moves against the eye,
     which keeps it still over the white. */
  _draw({ el, x, y }) {
    const { white } = this.opts;
    el.style.transform = `translate(${x - 50}%, ${y - 50}%)`;
    el.style.clipPath  = `ellipse(${white.x}% ${white.y}% at ${50 - x}% ${50 - y}%)`;
  }

  _sync() {
    const run = !this.calm.matches && this.onScreen;
    if (run && !this._raf) {
      this._raf = requestAnimationFrame(this._frame);
    } else if (!run && this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = null;
    }
    if (this.calm.matches) this._centre();
  }

  _lerp(current, target, t) {
    return current + (target - current) * t;
  }

  _tick() {
    const isIdle = (Date.now() - this.lastMoveAt) > this.opts.idleDelay;
    const { travel } = this.opts;

    for (const eye of this.eyes) {
      let targetX, targetY;

      if (isIdle) {
        // Idle drift: gentle wander when mouse is inactive
        this.idleClock += 0.008;
        targetX = Math.sin(this.idleClock)       * travel.x * 0.6;
        targetY = Math.sin(this.idleClock * 0.7) * travel.y * 0.4;
      } else {
        this.idleClock = 0;

        const rect = eye.el.getBoundingClientRect();
        const cx   = rect.left + rect.width  / 2;
        const cy   = rect.top  + rect.height / 2;

        const dx   = this.mouse.x - cx;
        const dy   = this.mouse.y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < this.opts.minDist) {
          targetX = eye.x;
          targetY = eye.y;
        } else {
          // Normalize direction, scale to the allowed travel
          const influence = Math.min(dist / 200, 1);
          targetX = (dx / dist) * travel.x * influence;
          targetY = (dy / dist) * travel.y * influence;
        }
      }

      eye.x = this._lerp(eye.x, targetX, this.opts.lerpSpeed);
      eye.y = this._lerp(eye.y, targetY, this.opts.lerpSpeed);

      this._draw(eye);
    }

    this._raf = requestAnimationFrame(this._frame);
  }

  /**
   * Debug / calibration mode.
   * Click in order:
   *   1. Left eye CENTER
   *   2. Left eye socket EDGE  (the rim of the white/iris area)
   *   3. Right eye CENTER
   *   4. Right eye socket EDGE
   *
   * Console outputs ready-to-paste CSS.
   */
  _initDebugMode() {
    console.log(
      '%c[EyeTracker] Debug ON\n' +
      'Click in order:\n' +
      '  1. Left eye CENTER\n' +
      '  2. Left eye socket EDGE\n' +
      '  3. Right eye CENTER\n' +
      '  4. Right eye socket EDGE',
      'color: orange; font-weight: bold'
    );

    this.container.style.cursor = 'crosshair';

    const clicks = [];
    const labels = [
      'Left eye CENTER',
      'Left eye socket EDGE',
      'Right eye CENTER',
      'Right eye socket EDGE',
    ];

    this.container.addEventListener('click', (e) => {
      const rect = this.container.getBoundingClientRect();
      const x    = e.clientX - rect.left;
      const y    = e.clientY - rect.top;
      const xPct = (x / rect.width  * 100).toFixed(1);
      const yPct = (y / rect.height * 100).toFixed(1);

      clicks.push({ x, y, xPct, yPct });
      console.log(`[${clicks.length}/4] ${labels[clicks.length - 1]} → left: ${xPct}%, top: ${yPct}%`);

      if (clicks.length === 4) {
        const [lCenter, lEdge, rCenter, rEdge] = clicks;

        const lRadius = Math.sqrt((lEdge.x - lCenter.x) ** 2 + (lEdge.y - lCenter.y) ** 2);
        const rRadius = Math.sqrt((rEdge.x - rCenter.x) ** 2 + (rEdge.y - rCenter.y) ** 2);
        const avgRadius = (lRadius + rRadius) / 2;

        // Eyeball image sized to the iris (~65% of full socket diameter)
        const diameterPct = (((avgRadius * 2) / rect.width) * 100 * 0.65).toFixed(1);

        console.log('%c--- Copy this into avatar.css ---', 'color: lime; font-weight: bold');
        console.log(
          `.eye-left  { left: ${lCenter.xPct}%; top: ${lCenter.yPct}%; }\n` +
          `.eye-right { left: ${rCenter.xPct}%; top: ${rCenter.yPct}%; }\n` +
          `.eyeball   { width: ${diameterPct}%; }`
        );
      }
    });
  }

  destroy() {
    window.removeEventListener('mousemove', this._handleMouseMove);
    window.removeEventListener('touchstart', this._handleMouseMove);
    window.removeEventListener('touchmove', this._handleMouseMove);
    cancelAnimationFrame(this._raf);
  }
}

// ─── Init ────────────────────────────────────────────────────────────────────

document.querySelectorAll('.avatar-wrapper').forEach(wrapper => {
  new EyeTracker(wrapper, {
    lerpSpeed: 0.08,
  });
});
