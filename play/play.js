/* The full Paint with light app: layers, background, undo and saving.
   The brush itself lives in ../symmetry.js. */
(function () {
  'use strict';
  const { paint, blit, copyOf, wipe, calm, STYLES, FOLDS, COLOURS, HUES } = window.PaintLight;
  const MAX_LAYERS = 5;
  const BACKS = { '#111111': 'Night', '#1e3320': 'Forest', '#12203a': 'Midnight blue', '#2a1634': 'Plum',
    '#edeade': 'Cream', '#f3d9d6': 'Blush', '#ffffff': 'White' };
  const DEEPEN = 0.6;                /* same as the brightness() in symmetry.css */
  const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
  const small = window.matchMedia('(max-width: 999px), (max-height: 599px)');
  const touch = window.matchMedia('(hover: none)').matches;

  const app = document.getElementById('app');
  const $ = sel => app.querySelector(sel);
  const stack = document.createElement('div');
  stack.className = 'play-sheets';
  app.prepend(stack);
  const art = paint(app, true, true);

  let layers = [], active = null, made = 0, back = '#111111', undos = [];

  let noteTimer;
  function note(text) {
    $('#note').textContent = text;
    $('#note').classList.add('is-on');
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => $('#note').classList.remove('is-on'), 4000);
  }

  /* ── Undo ── each entry is a function that puts things back. */
  function remember(undo) {
    const { width, height } = active.canvas;
    undos.push(undo);
    /* Fewer steps on very large screens, to keep memory in check. */
    undos = undos.slice(-Math.min(12, Math.max(4, Math.floor(24e6 / (width * height)))));
    $('[data-act="undo"]').disabled = false;
  }
  function rememberPaint(layer) {
    const before = copyOf(layer.canvas);
    remember(() => { wipe(layer.canvas); blit(before, layer.canvas); active = layer; });
  }
  function undo() {
    if (!undos.length) return;
    art.stop();
    undos.pop()();
    $('[data-act="undo"]').disabled = !undos.length;
    show();
  }

  /* ── Layers ── the first in the list is at the front. */
  function add() {
    if (layers.length >= MAX_LAYERS) return;
    const layer = { name: 'Layer ' + (++made), canvas: art.sheet(), visible: true }, before = active;
    layers.splice(Math.max(layers.indexOf(active), 0), 0, layer);
    active = layer;
    if (before) remember(() => { take(layer); active = before; });
    show();
  }
  function take(layer) {
    layers = layers.filter(l => l !== layer);
    art.drop(layer.canvas);
  }
  function remove() {
    if (layers.length < 2) return;
    const layer = active, at = layers.indexOf(layer);
    take(layer);
    active = layers[Math.min(at, layers.length - 1)];
    remember(() => { layers.splice(at, 0, layer); art.keep(layer.canvas); active = layer; });
    show();
    note(`${layer.name} deleted. Undo brings it back.`);
  }
  function move(by) {
    const layer = active, from = layers.indexOf(layer), to = from + by;
    if (to < 0 || to >= layers.length) return;
    const swap = (a, b) => { [layers[a], layers[b]] = [layers[b], layers[a]]; };
    swap(from, to);
    remember(() => swap(from, to));
    show();
  }
  function clear() {
    rememberPaint(active);
    art.stop();
    wipe(active.canvas);
    show();
    note(`${active.name} cleared. Undo brings it back.`);
  }

  function thumb(layer) {
    const c = layer.thumb || (layer.thumb = document.createElement('canvas'));
    c.width = c.height = 72;
    const g = c.getContext('2d'), side = Math.min(app.clientWidth, app.clientHeight) * layer.canvas.box.scale;
    const from = [(layer.canvas.width - side) / 2, (layer.canvas.height - side) / 2, side, side];
    /* Twice, so fine lines survive the shrinking. */
    g.drawImage(layer.canvas, ...from, 0, 0, 72, 72);
    g.drawImage(layer.canvas, ...from, 0, 0, 72, 72);
    if (isLight()) deepen(g);
    g.globalCompositeOperation = 'destination-over';
    g.fillStyle = back;
    g.fillRect(0, 0, 72, 72);
    return c;
  }

  /* Puts the state on screen: canvases, layer list and buttons. */
  function show() {
    art.use(active.canvas);
    stack.replaceChildren(...layers.map(l => l.canvas).reverse());
    const focus = document.activeElement && document.activeElement.dataset.key;
    $('#layers').replaceChildren(...layers.map(layer => {
      layer.canvas.hidden = !layer.visible;
      const row = document.createElement('li');
      row.classList.toggle('is-on', layer === active);
      const eye = document.createElement('button'), pick = document.createElement('button');
      eye.type = pick.type = 'button';
      eye.className = 'layer-eye';
      eye.innerHTML = EYE + (layer.visible ? '' : '<path d="M4 4l16 16"/>') + '</svg>';
      eye.title = `${layer.visible ? 'Hide' : 'Show'} ${layer.name}`;
      eye.setAttribute('aria-label', eye.title);
      eye.dataset.key = 'eye ' + layer.name;
      eye.addEventListener('click', () => { layer.visible = !layer.visible; show(); });
      pick.className = 'layer-pick';
      pick.dataset.key = layer.name;
      pick.setAttribute('aria-pressed', layer === active);
      pick.append(thumb(layer), layer.name + (layer.visible ? '' : ' (hidden)'));
      pick.addEventListener('click', () => { active = layer; show(); });
      row.append(eye, pick);
      return row;
    }));
    const again = focus && $(`[data-key="${focus}"]`);
    if (again) again.focus();
    const at = layers.indexOf(active), only = layers.length < 2;
    const set = (act, label, off) => {
      const b = $(`[data-act="${act}"]`);
      b.title = label;
      b.setAttribute('aria-label', label);
      b.disabled = off;
    };
    set('add', layers.length >= MAX_LAYERS ? `Add layer (${MAX_LAYERS} is the most)` : 'Add layer', layers.length >= MAX_LAYERS);
    set('up', `Up: bring ${active.name} forward`, at === 0);
    set('down', `Down: send ${active.name} back`, at === layers.length - 1);
    set('clear', `Clear ${active.name}`, false);
    set('delete', `Delete ${active.name}`, only);
  }

  art.begin = () => {
    if (!active.visible) { note(`${active.name} is hidden. Show it to paint on it.`); return false; }
    rememberPaint(active);
    app.classList.add('has-paint');
  };
  art.end = () => thumb(active);

  /* ── Background ── */
  function luminance(hex) {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  const isLight = () => luminance(back) > 0.4;
  /* Darkens the paint only, leaving empty parts empty. */
  function deepen(g) {
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = `rgba(0,0,0,${1 - DEEPEN})`;
    g.fillRect(0, 0, g.canvas.width, g.canvas.height);
    g.restore();
  }
  function setBack(colour) {
    back = colour;
    const lum = luminance(colour);
    app.style.background = colour;
    /* Whichever text colour reads best straight on the background. */
    app.style.color = lum > 0.179 ? '#000' : lum > 0.1 ? '#fff' : '';
    app.classList.toggle('is-light', isLight());
    layers.forEach(thumb);
  }

  /* ── Save ── what is on screen, without the tools. */
  function save() {
    const scale = active.canvas.box.scale;
    const make = () => {
      const c = document.createElement('canvas');
      c.width = Math.round(app.clientWidth * scale); c.height = Math.round(app.clientHeight * scale);
      c.box = { scale };
      return c;
    };
    const paintOnly = make(), out = make(), g = out.getContext('2d');
    layers.filter(l => l.visible).reverse().forEach(l => blit(l.canvas, paintOnly));
    if (isLight()) deepen(paintOnly.getContext('2d'));
    g.fillStyle = back;
    g.fillRect(0, 0, out.width, out.height);
    g.drawImage(paintOnly, 0, 0);
    out.toBlob(blob => {
      if (!blob) { note('The picture could not be saved.'); return; }
      const link = document.createElement('a');
      link.download = 'paint-with-light.png';
      link.href = URL.createObjectURL(blob);
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      note('Picture saved to your downloads.');
    }, 'image/png');
  }

  /* ── Controls ── */
  function swatches(box, name, list, custom, start, pick) {
    box.innerHTML = list.map(([value, label, css]) => `<label title="${label}" style="--swatch:${css}">` +
      `<input type="radio" name="${name}" value="${value}" aria-label="${label}"${value === start ? ' checked' : ''}><span></span></label>`).join('') +
      `<label class="is-custom" title="Pick your own" style="--swatch:${custom}"><input type="color" value="${custom}" aria-label="Pick your own ${name} colour"><span></span></label>`;
    const mark = on => box.querySelectorAll('label').forEach(l => l.classList.toggle('is-on', l === on));
    mark(box.querySelector(':checked').parentElement);
    const choose = e => {
      const own = e.target.type === 'color';
      if (own) {
        e.target.parentElement.style.setProperty('--swatch', e.target.value);
        box.querySelectorAll('[type="radio"]').forEach(r => { r.checked = false; });
      }
      mark(e.target.parentElement);
      pick(e.target.value);
    };
    box.addEventListener('input', choose);
    /* Clicking your own colour again goes back to it. */
    box.querySelector('[type="color"]').addEventListener('click', choose);
  }
  const hsl = ([h, s, l]) => `hsl(${h},${s}%,${l}%)`;
  swatches($('#colours'), 'brush', Object.entries(COLOURS).map(([v, label]) =>
    [v, label, v === 'rainbow' ? 'conic-gradient(red,gold,lime,aqua,blue,magenta,red)' : hsl(HUES[v])]),
  '#7cf2c4', 'sage', value => { art.set.colour = value; });
  swatches($('#backs'), 'background', Object.entries(BACKS).map(([v, label]) => [v, label, v]), '#5b7f95', back, setBack);

  const fill = (name, list, value) => {
    const menu = $(`[name="${name}"]`);
    menu.innerHTML = list.map(([v, label]) => `<option value="${v}">${label}</option>`).join('');
    menu.value = value;
  };
  fill('style', Object.entries(STYLES), art.set.style);
  fill('folds', FOLDS.slice().sort((a, b) => a - b).map(n => [n, '×' + n]), art.set.folds);
  $('#panel-brush').addEventListener('input', e => {
    const { name, value, checked } = e.target;
    if (name === 'mirror') art.set.mirror = checked;
    else if (name === 'hold') { art.hold = checked; hint(); }
    else if (name === 'style') art.set.style = value;
    else if (name === 'folds' || name === 'size') art.set[name] = Number(value);
  });

  /* Reduced motion: nothing is drawn unless the pointer is pressed. */
  if (calm) { art.hold = $('[name="hold"]').checked = true; $('[name="hold"]').disabled = true; }
  function hint() {
    $('#hint').textContent = touch ? 'Draw with your finger, in any direction.' : art.hold ? 'Press and drag to paint.' : 'Move your pointer to paint.';
  }
  hint();

  const tabs = [...app.querySelectorAll('[data-panel]')];
  function open(tab, on) {
    tab.setAttribute('aria-expanded', on);
    $('#panel-' + tab.dataset.panel).hidden = !on;
  }
  function arrange() { tabs.forEach(tab => open(tab, !small.matches)); }
  small.addEventListener('change', arrange);
  arrange();
  tabs.forEach(tab => tab.addEventListener('click', () => {
    const on = tab.getAttribute('aria-expanded') !== 'true';
    if (small.matches) tabs.forEach(t => open(t, false));
    open(tab, on);
  }));

  const acts = { add, up: () => move(-1), down: () => move(1), clear, delete: remove, undo, save };
  app.addEventListener('click', e => {
    const button = e.target.closest('[data-act]');
    if (!button) return;
    acts[button.dataset.act]();
    /* A button that just switched itself off would drop keyboard focus. */
    if (button.disabled) (button.closest('.play-dock') ? tabs[0] : $('#layers .is-on .layer-pick')).focus();
  });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
    if (e.key === 'Escape' && small.matches) tabs.forEach(t => open(t, false));
  });

  add();
})();
