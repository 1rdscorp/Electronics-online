/* The analog circuit builder: drag parts onto a grid, wire them, and watch the circuit work.
 * Sim id 'analog-builder' (route #circuits and #sim-analog-builder). The circuit format, the part library
 * and the netlist are in circuit.js; the editing operations in edit.js; the simulation driver in runner.js;
 * the drawing of the parts in parts-draw.js; the oscilloscope and Bode plot in scope.js; the solver in engine.js.
 *
 * params: preset (id of an example, or 'empty'), circuit (a circuit object or JSON text), palette (list of part
 *   types to offer), readOnly, height (px), panels (['scope', 'bode'] or fewer), speed ('auto' or circuit seconds
 *   per second).
 * state() and set(patch) are described in docs/ADDING-CONTENT.md and at the API section below.
 */
(function () {
  'use strict';
  const AB = EL.analogBuilder;
  const D = EL.draw;
  const h = EL.util.h;
  const G = AB.G;
  const TY = AB.TYPES;
  const fmt = AB.fmt;

  const KEY_AUTO = 'el-circuits-autosave', KEY_SAVES = 'el-circuits-saves', KEY_HANDOFF = 'el-circuits-handoff';
  let CLIP = null;          // copied parts and wires, shared by every builder on the page

  /* ------------------------------------------------------------ style */
  const CSS = `
.ab{display:flex;flex-direction:column;gap:8px;min-width:0}
.ab-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.ab-grp{display:inline-flex;align-items:center;gap:2px;padding:2px;background:var(--panel);border-radius:10px}
.ab-b{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-width:34px;height:34px;padding:0 7px;border:0;border-radius:8px;background:transparent;color:var(--ink-2);font:600 .82rem var(--font-body);cursor:pointer}
.ab-b:hover:not(:disabled){background:var(--bg);color:var(--ink)}
.ab-b:disabled{opacity:.35;cursor:default}
.ab-b .icon{width:19px;height:19px}
.ab-b[aria-pressed=true]{background:var(--bg);color:var(--cat);box-shadow:0 1px 3px rgba(0,0,0,.12)}
.ab-b.ab-go{color:var(--cat)}
.ab-sel{height:32px;border:0;border-radius:8px;background:transparent;color:var(--ink);font:600 .82rem var(--font-body);padding:0 4px;max-width:250px;cursor:pointer}
.ab-sel:hover{background:var(--bg)}
.ab-main{display:flex;gap:8px;min-width:0;align-items:stretch}
.ab-pal{flex:0 0 124px;display:flex;flex-direction:column;gap:3px;overflow-y:auto;overscroll-behavior:contain;padding:2px 4px 2px 0}
.ab-pal h5{margin:6px 0 1px;font:700 .68rem var(--font-body);color:var(--muted);text-transform:uppercase;letter-spacing:.05em}
.ab-pal h5:first-child{margin-top:0}
.ab-pb{display:flex;align-items:center;gap:6px;min-height:30px;padding:2px 6px 2px 4px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink);font:600 .78rem var(--font-body);cursor:grab;text-align:left;user-select:none;-webkit-user-select:none}
.ab-pb:hover{border-color:var(--cat);background:var(--panel)}
.ab-pb:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.ab-pb svg{flex:none;width:32px;height:20px;color:var(--ink-2)}
.ab-cv{flex:1 1 0;min-width:0;position:relative;overflow:hidden}
.ab-cv canvas{display:block;width:100%;border-radius:10px;border:1px solid var(--line);background:var(--c-sim-bg);outline:none;touch-action:none}
.ab-cv canvas:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.ab-side{flex:0 0 300px;min-width:0;display:flex;flex-direction:column;gap:8px;overflow-y:auto;overscroll-behavior:contain}
.ab-card{background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:8px 10px;min-width:0}
.ab-card h4{margin:0 0 6px;font:700 .72rem var(--font-body);color:var(--muted);text-transform:uppercase;letter-spacing:.05em;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ab-card h4 .ab-tt{font:700 .95rem var(--font-head);color:var(--ink);text-transform:none;letter-spacing:0}
.ab-inst canvas{display:block;width:100%;border-radius:8px}
.ab-tabs{display:inline-flex;gap:2px;padding:2px;background:var(--panel);border-radius:8px}
.ab-tabs button{border:0;background:transparent;color:var(--ink-2);font:600 .78rem var(--font-body);padding:0 9px;min-height:28px;border-radius:6px;cursor:pointer}
.ab-tabs button[aria-pressed=true]{background:var(--bg);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.12)}
.ab-ctl{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0 4px}
.ab-ctl select{flex:1 1 86px;min-width:0;height:28px;border:1px solid var(--line);border-radius:7px;background:var(--bg);color:var(--ink);font:500 .72rem var(--font-body);padding:0 1px}
.ab-legend{display:grid;gap:3px}
.ab-leg{display:grid;grid-template-columns:auto auto minmax(0,1fr);gap:6px;align-items:baseline;font-size:.76rem;color:var(--ink-2)}
.ab-leg i{width:14px;height:4px;border-radius:2px;align-self:center}
.ab-leg b{color:var(--ink);font-weight:700;white-space:nowrap}
.ab-leg span{font-family:var(--font-mono);font-size:.72rem}
.ab-small{font-size:.78rem;color:var(--muted);margin:4px 0 0}
.ab-msg{font-size:.84rem;color:var(--ink-2);margin:0 0 6px}
.ab-f{display:grid;grid-template-columns:minmax(0,1fr);gap:2px;margin:0 0 7px;font-size:.76rem;font-weight:600;color:var(--ink-2)}
.ab-f input[type=text],.ab-f textarea,.ab-f select{font:500 14px var(--font-mono);color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:8px;min-height:32px;padding:3px 8px;width:100%;box-sizing:border-box}
.ab-f textarea{font:500 13px var(--font-body);min-height:64px;resize:vertical}
.ab-f input:focus,.ab-f textarea:focus,.ab-f select:focus{outline:2px solid var(--accent);outline-offset:0;border-color:var(--accent)}
.ab-f input[type=range]{width:100%;margin:2px 0}
.ab-row{display:flex;gap:4px;align-items:center}
.ab-row input[type=text]{flex:1 1 auto;min-width:0}
.ab-nb{flex:none;width:30px;height:32px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink-2);font:700 .9rem var(--font-body);cursor:pointer}
.ab-nb:hover{border-color:var(--cat);color:var(--ink)}
.ab-err{color:var(--bad);font-size:.78rem;font-weight:500;margin:0;white-space:pre-line}
.ab-ok{color:var(--good);font-size:.8rem;margin:6px 0 0;white-space:pre-line}
.ab-live{display:grid;grid-template-columns:auto minmax(0,1fr);gap:1px 10px;margin:2px 0 8px;font:500 .8rem var(--font-mono);color:var(--ink-2)}
.ab-live b{color:var(--ink);font-weight:600;text-align:right}
.ab-live sub,.ab-tip sub{font-size:.72em}
.ab-acts{display:flex;flex-wrap:wrap;gap:5px;margin-top:4px}
.ab-hints{margin:0;padding-left:1.1em;font-size:.8rem;color:var(--ink-2);display:grid;gap:3px}
.ab-hints b{color:var(--ink)}
.ab-plist{list-style:none;margin:0 0 8px;padding:0;display:grid;gap:4px}
.ab-plist button{display:block;width:100%;text-align:left;border:1px solid var(--line);border-left:3px solid var(--warn);border-radius:7px;background:var(--bg);color:var(--ink-2);font:500 .78rem var(--font-body);padding:4px 7px;cursor:pointer}
.ab-plist button.err{border-left-color:var(--bad)}
.ab-plist button.note{border-left-color:var(--line);cursor:default}
.ab-status{display:flex;gap:8px;align-items:flex-start;min-height:38px;padding:7px 10px;border-radius:10px;background:var(--panel);color:var(--ink-2);font-size:.86rem;line-height:1.35}
.ab-status .icon{flex:none;width:18px;height:18px;margin-top:1px}
.ab-status.warn{color:var(--ink);box-shadow:inset 3px 0 0 var(--warn)}
.ab-status.error{color:var(--ink);box-shadow:inset 3px 0 0 var(--bad)}
.ab-status b{color:var(--ink)}
.ab-status button{flex:none;margin-left:auto;border:0;background:transparent;color:var(--accent);font:600 .8rem var(--font-body);cursor:pointer;white-space:nowrap}
.ab-tip{position:absolute;z-index:3;pointer-events:none;min-width:130px;max-width:250px;padding:6px 9px;border-radius:9px;background:var(--bg);border:1px solid var(--line);box-shadow:0 4px 14px rgba(0,0,0,.18);font:500 .76rem var(--font-mono);color:var(--ink-2)}
.ab-tip h6{margin:0 0 3px;font:700 .8rem var(--font-body);color:var(--ink)}
.ab-tip div{display:flex;justify-content:space-between;gap:12px}
.ab-tip div b{color:var(--ink);font-weight:600}
.ab-tip p{margin:2px 0 0;font:500 .74rem var(--font-body);color:var(--muted)}
.ab-dlg{display:grid;gap:14px}
.ab-dlg h3{margin:0 0 6px;font:700 .9rem var(--font-head)}
.ab-dlg .ab-row{flex-wrap:wrap;gap:8px}
.ab-dlg .ab-row input[type=text]{flex:1 1 160px;min-height:40px;border:1px solid var(--line);border-radius:9px;padding:0 10px;font:500 15px var(--font-body);color:var(--ink);background:var(--bg)}
.ab-saves{list-style:none;margin:0;padding:0;display:grid;gap:6px;max-height:220px;overflow:auto}
.ab-saves li{display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid var(--line);border-radius:9px}
.ab-saves li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.88rem}
.ab-saves li small{color:var(--muted)}
.ab-dlg textarea{width:100%;box-sizing:border-box;min-height:110px;font:500 13px var(--font-mono);border:1px solid var(--line);border-radius:9px;padding:8px;color:var(--ink);background:var(--bg)}
.ab.ab-narrow .ab-main{flex-wrap:wrap}
.ab.ab-narrow .ab-side{flex:1 1 100%;flex-direction:row;align-items:flex-start;max-height:none!important;overflow:visible}
.ab.ab-narrow .ab-side>.ab-card{flex:1 1 0;min-width:0}
.ab.ab-tiny .ab-side{flex-direction:column}
.ab.ab-tiny .ab-side>.ab-card{flex:none;width:100%;box-sizing:border-box}
`;
  function css() {
    if (document.getElementById('ab-style')) return;
    const s = document.createElement('style');
    s.id = 'ab-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  const svg = (inner) => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
  const ICON = {
    undo: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
    redo: svg('<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>'),
    rotate: svg('<path d="M20 12a8 8 0 1 1-2.6-5.9L20 8.5"/><path d="M20 3.5v5h-5"/>'),
    mirror: svg('<path d="M12 3v18"/><path d="M9 7 4 12l5 5zM15 7l5 5-5 5z"/>'),
    zin: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6M11 8v6"/>'),
    zout: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6"/>'),
    fit: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><rect x="9" y="9" width="6" height="6" rx="1"/>'),
    folder: svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
    file: svg('<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>'),
    trash: EL.icon('trash'), copy: EL.icon('copy'), play: EL.icon('play'), pause: EL.icon('pause'), step: EL.icon('step'),
    reset: EL.icon('reset'), ext: EL.icon('external'), info: EL.icon('info'), warn: EL.icon('warn'),
  };

  const store = {
    get(k) {
      try {
        const s = window.localStorage.getItem(k);
        return s == null ? null : JSON.parse(s);
      } catch (e) {
        return null;
      }
    },
    set(k, v) {
      try {
        if (v == null) window.localStorage.removeItem(k);
        else window.localStorage.setItem(k, JSON.stringify(v));
        return true;
      } catch (e) {
        return false;
      }
    },
  };

  /** 'V_{BE}' → text and <sub> nodes (never innerHTML). */
  function rich(s) {
    const out = [];
    String(s).split(/(_\{[^}]*\})/).forEach((piece) => {
      const m = piece.match(/^_\{([^}]*)\}$/);
      if (m) out.push(h('sub', m[1]));
      else if (piece) out.push(document.createTextNode(piece));
    });
    return out;
  }
  const NICE = {
    sine: 'Sine', square: 'Square', triangle: 'Triangle', saw: 'Sawtooth',
    silicon: 'Signal diode (1N4148 type)', rectifier: 'Rectifier (1N4007 type)', germanium: 'Germanium',
    red: 'Red', yellow: 'Yellow', green: 'Green', blue: 'Blue', white: 'White',
    general: 'General purpose (741 type)', rail: 'Rail-to-rail output', ideal: 'Ideal',
  };
  const REGION = { cutoff: 'cut off', active: 'active', saturation: 'saturated', reverse: 'reverse active', triode: 'triode (ohmic)' };
  const sig = (x, n) => (typeof x === 'number' && isFinite(x) ? Number(x.toPrecision(n || 5)) : x);
  const z0 = (x, floor) => (Math.abs(x) < floor ? 0 : x);

  EL.sim('analog-builder', {
    title: 'Analog circuit builder',
    kind: 'tool',
    category: 'analog',
    subcategory: 'dc-circuits',
    description: 'Build any analog circuit by dragging batteries, resistors, capacitors, diodes, transistors, op-amps and a 555 onto a grid and wiring them up. It runs live: wires show their voltage, charges move with the current, LEDs light, and an oscilloscope, meters and a Bode plot show what the circuit does.',
    howto:
      '**Build**\n\n' +
      '* **Add parts:** drag them from the palette onto the grid, or click one to drop it in the middle of the view. A resistor, diode or meter dropped onto a wire is connected in line with it.\n' +
      '* **Wire:** click a pin (or the end of a wire) and move the mouse: an L-shaped wire follows. Click to drop a corner, click a pin or a wire to finish, double-click to end on the open grid, **Esc** to cancel. To branch off a wire, press on it and drag. Wires that cross are joined only where there is a dot.\n' +
      '* **Edit:** click a part to select it; its values are on the right. Type values the way they are written on parts: `4k7`, `100n`, `10 µF`, `2.2M`. **R** rotates, **M** mirrors, **Delete** removes, **Ctrl+C / V / D** copy, paste and duplicate, **Ctrl+Z / Y** undo and redo, arrow keys nudge. Shift-drag on the grid selects a group; wires stay attached when parts move.\n' +
      '* **View:** drag the empty grid to pan, Ctrl + wheel (or the wheel once you have clicked the drawing) to zoom, **F** to fit.\n\n' +
      '**Watch it work**\n\n' +
      '* Wires are tinted by their voltage (the positive color above 0 V, the negative color below) and the moving marks show the current: faster means more current. Hover over a part or a wire to read its voltage, current and power; a transistor also shows its region, an op-amp whether it is saturated.\n' +
      '* Click a **switch** to flip it and hold a **push button**; select a potentiometer and drag its slider.\n' +
      '* The **speed** box sets how much circuit time passes each second, so a 1 kHz signal can be slowed down until you can see it. *Reset* empties every capacitor and inductor and switches the power on again.\n' +
      '* **Meters:** voltmeters go across a part, ammeters in line with it. For a signal that keeps changing they show the RMS value and the mean.\n' +
      '* **Oscilloscope:** drop a *scope probe* on a wire, or select a part and choose *Show on scope*. It measures peak-to-peak, mean, RMS and frequency; move the mouse over the screen for a cursor.\n' +
      '* **Bode plot:** the gain and phase from the signal generator to the output probe against frequency, with the −3 dB points marked.\n' +
      '* The line under the drawing says what is wrong when something is: a part with a pin left open, a short circuit, a resistor or LED that would burn out.\n\n' +
      '**Keep your work**\n\n' +
      '* Your circuit is kept in this browser automatically. *Circuits* saves named copies, exports a JSON file to share and imports one. *Examples* loads ready-made circuits to study and change.',
    defaults: { preset: '', circuit: null, palette: null, readOnly: false, height: 0, panels: ['scope', 'bode'], speed: '' },
    create(root, params, ctx) {
      css();
      const readOnly = !!params.readOnly;
      const onPage = !!root.closest('.sim-page');
      const mainStore = onPage && !params.preset && !params.circuit;
      const reduced = EL.settings.get('motion') === 'reduced';
      let panelsWanted = params.panels;
      if (typeof panelsWanted === 'string') panelsWanted = panelsWanted.split(/[\s,]+/);
      if (!Array.isArray(panelsWanted)) panelsWanted = panelsWanted === false ? [] : ['scope', 'bode'];
      panelsWanted = panelsWanted.map((s) => String(s).toLowerCase()).filter((s, i, a) => (s === 'scope' || s === 'bode') && a.indexOf(s) === i);
      let allow = null;
      if (params.palette) {
        const list = Array.isArray(params.palette) ? params.palette : String(params.palette).split(/[\s,]+/);
        allow = new Set(list.map(AB.normType).filter(Boolean));
      }

      /* ======================================================== state */
      let circ = AB.empty();
      const run = AB.createRunner();
      let sel = new Set(), wsel = new Set();
      let wiring = null, drag = null, hover = null, ghost = null, pointer = null;
      let view = { z: 1, x: 40, y: 30 };
      let undoStack = [], redoStack = [], coalesce = { key: '', at: 0 };
      let presetId = null, aboutText = '';
      const show = { v: true, i: true, values: true };
      let needDraw = true, marks = { open: [], tags: [] };
      let hintText = '', hintAt = 0, wheelHint = 0;
      let lastEmit = '', lastStatus = '', problems = [], flagged = new Map();
      let pasteN = 0;

      /* ======================================================== DOM */
      const box = h('div.ab');
      root.appendChild(box);
      const bar = h('div.ab-bar', { role: 'toolbar', 'aria-label': 'Circuit builder tools' });
      const main = h('div.ab-main');
      const pal = h('div.ab-pal', { role: 'group', 'aria-label': 'Parts palette' });
      const cvHost = h('div.ab-cv');
      const side = h('div.ab-side');
      main.append(pal, cvHost, side);
      const status = h('div.ab-status', { role: 'status' });
      const statusIcon = h('span'), statusText = h('span'), statusBtn = h('button', { type: 'button' }, 'Show');
      status.append(statusIcon, statusText, statusBtn);
      box.append(bar, main, status);
      if (readOnly) pal.style.display = 'none';

      const canvasH = () => {
        if (params.height) return Math.max(240, Number(params.height) || 460);
        if (box.closest('.sim-maxed')) return Math.max(380, window.innerHeight - 250);
        return onPage ? 560 : 440;
      };
      const c = ctx.canvas({ parent: cvHost, height: canvasH });
      const cv = c.cv, g = c.g;
      cv.tabIndex = 0;
      cv.setAttribute('role', 'application');
      cv.setAttribute('aria-label', 'Circuit drawing. Arrow keys move the selection, Delete removes it, R rotates, M mirrors, Ctrl+Z undoes.');
      const tip = h('div.ab-tip', { style: { display: 'none' } });
      cvHost.appendChild(tip);
      const layout = () => {
        const w = box.clientWidth || root.clientWidth || 900;
        const narrow = w < 900;
        box.classList.toggle('ab-narrow', narrow);
        box.classList.toggle('ab-tiny', w < 620);
        pal.style.maxHeight = c.H + 'px';
        side.style.maxHeight = narrow ? '' : c.H + 'px';
      };
      c.onResize(() => {
        layout();
        needDraw = true;
      });
      if ('ResizeObserver' in window) {
        const ro = new ResizeObserver(layout);
        ro.observe(box);
        ctx.onCleanup(() => ro.disconnect());
      }

      const inst = AB.instruments(ctx, side, run, { panels: panelsWanted, circuit: () => circ });
      const insp = h('div.ab-card.ab-insp');
      side.appendChild(insp);
      layout();

      /* ======================================================== helpers */
      const byId = (id) => circ.parts.find((p) => p.id === id) || null;
      const toWorld = (p) => ({ x: (p.x - view.x) / view.z, y: (p.y - view.y) / view.z });
      const snap = (w) => [Math.round(w.x / G), Math.round(w.y / G)];
      const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
      function hint(text) {
        hintText = text;
        hintAt = Date.now();
        lastStatus = '';
      }

      /** Where each node's voltage is written: beside a long piece of its wire, clear of parts, names, other
       *  wires and other tags. A node with no clear spot gets no tag (hovering the wire still shows it). */
      function placeTags(nl) {
        const obst = [];
        const hit = (r) => obst.some((o) => r.x0 < o.x1 && r.x1 > o.x0 && r.y0 < o.y1 && r.y1 > o.y0);
        const skip = new Set(['0', nl.ground]);
        circ.parts.forEach((p) => {
          if (p.type === 'NOTE') {
            const bn = AB.bbox(p);
            obst.push({ x0: bn.x0 * G, y0: bn.y0 * G, x1: bn.x1 * G, y1: bn.y1 * G });
            return;
          }
          if (p.type === 'RAIL') skip.add(nl.pinNode[p.id + '.p']);          // the rail's own label says it
          const b = AB.bbox(p);
          if (p.type !== 'PROBE') obst.push({ x0: b.x0 * G - 5, y0: b.y0 * G - 5, x1: b.x1 * G + 5, y1: b.y1 * G + 5 });
          AB.labelBoxes(p, show.values).forEach((r) => obst.push(r));
        });
        const segs = [];
        circ.wires.forEach((w, i) => {
          for (let k = 1; k < w.length; k++) {
            const x0 = Math.min(w[k][0], w[k - 1][0]) * G, x1 = Math.max(w[k][0], w[k - 1][0]) * G;
            const y0 = Math.min(w[k][1], w[k - 1][1]) * G, y1 = Math.max(w[k][1], w[k - 1][1]) * G;
            obst.push({ x0: x0 - 3, y0: y0 - 3, x1: x1 + 3, y1: y1 + 3 });
            const len = x1 - x0 + y1 - y0;
            if (len >= 2 * G && !skip.has(nl.wireNode[i])) segs.push({ node: nl.wireNode[i], len, x0, y0, x1, y1, horiz: y0 === y1 });
          }
        });
        segs.sort((p, q) => q.len - p.len);
        const tags = [], done = new Set();
        const TW = 54, TH = 14;
        segs.forEach((sg) => {
          if (done.has(sg.node)) return;
          const cands = [];
          const mx = (sg.x0 + sg.x1) / 2, my = (sg.y0 + sg.y1) / 2;
          if (sg.horiz) {
            const xs = sg.len >= 7 * G ? [mx, sg.x0 + sg.len / 4, sg.x1 - sg.len / 4] : [mx];
            xs.forEach((x) => cands.push({ x, y: my - 11, align: 'center' }));
            xs.forEach((x) => cands.push({ x, y: my + 12, align: 'center' }));
          } else {
            const ys = sg.len >= 7 * G ? [my, sg.y0 + sg.len / 4, sg.y1 - sg.len / 4] : [my];
            ys.forEach((y) => cands.push({ x: mx + 7, y, align: 'left' }));
            ys.forEach((y) => cands.push({ x: mx - 7, y, align: 'right' }));
          }
          for (const cd of cands) {
            const x0 = cd.align === 'center' ? cd.x - TW / 2 : cd.align === 'left' ? cd.x : cd.x - TW;
            const r = { x0, y0: cd.y - TH / 2, x1: x0 + TW, y1: cd.y + TH / 2 };
            if (hit(r)) continue;
            obst.push(r);
            tags.push({ node: sg.node, x: cd.x, y: cd.y, align: cd.align });
            done.add(sg.node);
            break;
          }
        });
        return tags;
      }

      /* ---------------------------------------------- the circuit changed: rebuild what depends on it */
      function rebuild(carry) {
        run.load(circ, { carry: carry !== false });
        const nl = run.nl;
        const pinPos = new Map();
        circ.parts.forEach((p) => AB.pins(p).forEach((q) => pinPos.set(p.id + '.' + q.name, [q.x, q.y])));
        marks.open = nl.open.map((k) => pinPos.get(k)).filter(Boolean).concat(nl.dangling);
        marks.junctions = nl.junctions;
        marks.tags = placeTags(nl);
        inst.invalidate();
        lastStatus = '';
        needDraw = true;
      }
      let saveTimer = 0;
      function autosave() {
        if (!mainStore) return;
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => store.set(KEY_AUTO, { v: 1, circuit: circ, preset: presetId }), 400);
      }
      ctx.onCleanup(() => {
        clearTimeout(saveTimer);
        if (mainStore) store.set(KEY_AUTO, { v: 1, circuit: circ, preset: presetId });
      });
      function pushUndo(json) {
        undoStack.push(json);
        if (undoStack.length > 120) undoStack.shift();
        redoStack = [];
      }
      /** Change the circuit as one undo step. o.carry: false starts the simulation afresh; o.key coalesces
       *  quick repeats (a slider, arrow keys) into one step. */
      function edit(fn, o) {
        o = o || {};
        const before = JSON.stringify(circ);
        fn();
        if (JSON.stringify(circ) === before) return false;
        const t = Date.now();
        if (!(o.key && coalesce.key === o.key && t - coalesce.at < 1500)) pushUndo(before);
        coalesce = { key: o.key || '', at: t };
        if (!o.keepSel) pruneSel();
        if (!o.live) rebuild(o.carry);
        autosave();
        syncBar();
        if (!o.keepInsp) renderInspector();
        needDraw = true;
        return true;
      }
      function pruneSel() {
        sel.forEach((id) => !byId(id) && sel.delete(id));
        wsel.forEach((i) => i >= circ.wires.length && wsel.delete(i));
      }
      function restore(json, to) {
        to.push(JSON.stringify(circ));
        const v = AB.validate(json);
        circ = v.ok ? v.circuit : AB.empty();
        sel = new Set();
        wsel = new Set();
        wiring = null;
        coalesce = { key: '', at: 0 };
        rebuild(true);
        autosave();
        syncBar();
        renderInspector();
      }
      const undo = () => undoStack.length && restore(undoStack.pop(), redoStack);
      const redo = () => redoStack.length && restore(redoStack.pop(), undoStack);

      function loadCircuit(input, o) {
        o = o || {};
        const v = AB.validate(input);
        if (!v.ok) return v;
        const before = JSON.stringify(circ);
        circ = v.circuit;
        if (!o.noUndo && JSON.stringify(circ) !== before && before !== JSON.stringify(AB.empty())) pushUndo(before);
        sel = new Set();
        wsel = new Set();
        wiring = null;
        presetId = o.preset || null;
        aboutText = o.about || '';
        run.setSpeed(speedParam());
        run.setScope({ tdiv: 'auto', vdiv: 'auto', mode: 'auto' });
        rebuild(false);
        inst.syncControls();
        fit();
        autosave();
        syncBar();
        renderInspector();
        return v;
      }
      function speedParam() {
        const s = params.speed;
        return s === 'auto' || s === '' || s == null ? 'auto' : Number(s) > 0 ? Number(s) : 'auto';
      }
      function loadPreset(id, o) {
        if (id === 'empty') {
          loadCircuit(AB.empty(), Object.assign({ preset: 'empty' }, o));
          return true;
        }
        const pr = AB.getPreset(id);
        if (!pr) return false;
        loadCircuit(pr.circuit, Object.assign({ preset: id, about: pr.description }, o));
        return true;
      }

      /* ======================================================== view */
      function bounds() {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        circ.parts.forEach((p) => {
          const b = AB.bbox(p);
          x0 = Math.min(x0, b.x0);
          y0 = Math.min(y0, b.y0);
          x1 = Math.max(x1, b.x1);
          y1 = Math.max(y1, b.y1);
          AB.labelBoxes(p, show.values).forEach((r) => {
            x0 = Math.min(x0, r.x0 / G);
            y0 = Math.min(y0, r.y0 / G);
            x1 = Math.max(x1, r.x1 / G);
            y1 = Math.max(y1, r.y1 / G);
          });
        });
        circ.wires.forEach((w) => w.forEach((q) => {
          x0 = Math.min(x0, q[0]);
          y0 = Math.min(y0, q[1]);
          x1 = Math.max(x1, q[0]);
          y1 = Math.max(y1, q[1]);
        }));
        marks.tags.forEach((tg) => {
          const tx = tg.align === 'center' ? tg.x - 27 : tg.align === 'left' ? tg.x : tg.x - 54;
          x0 = Math.min(x0, tx / G);
          x1 = Math.max(x1, (tx + 54) / G);
          y0 = Math.min(y0, (tg.y - 7) / G);
        });
        return isFinite(x0) ? { x0: x0 * G, y0: y0 * G, x1: x1 * G, y1: y1 * G } : null;
      }
      function fit() {
        const b = bounds();
        if (!b) {
          view = { z: 1, x: 40, y: 30 };
          needDraw = true;
          return;
        }
        // a little room around the parts and their names for voltage tags and ground symbols
        const x0 = b.x0 - 14, x1 = b.x1 + 14, y0 = b.y0 - 22, y1 = b.y1 + 16;
        const mx = 14, my = 12;
        const z = Math.max(0.35, Math.min(1.25, (c.W - mx * 2) / Math.max(40, x1 - x0), (c.H - my * 2) / Math.max(40, y1 - y0)));
        view = { z, x: c.W / 2 - ((x0 + x1) / 2) * z, y: c.H / 2 - ((y0 + y1) / 2) * z };
        needDraw = true;
      }
      function zoomAt(px, py, f) {
        const z = Math.max(0.3, Math.min(3, view.z * f));
        const w = toWorld({ x: px, y: py });
        view = { z, x: px - w.x * z, y: py - w.y * z };
        needDraw = true;
      }

      /* ======================================================== hit testing */
      function hitTest(pos) {
        const w = toWorld(pos);
        const tol = 8 / view.z;
        if (!readOnly) {
          for (let k = circ.parts.length - 1; k >= 0; k--) {
            const p = circ.parts[k];
            const pins = AB.pins(p);
            for (const q of pins) if (Math.hypot(q.x * G - w.x, q.y * G - w.y) < tol) return { kind: 'pin', id: p.id, pin: q.name, g: [q.x, q.y] };
          }
          for (let i = circ.wires.length - 1; i >= 0; i--) {
            const wr = circ.wires[i];
            for (const q of [wr[0], wr[wr.length - 1]]) if (Math.hypot(q[0] * G - w.x, q[1] * G - w.y) < tol) return { kind: 'wend', wi: i, g: [q[0], q[1]] };
          }
        }
        for (let k = circ.parts.length - 1; k >= 0; k--) {
          const p = circ.parts[k];
          const b = AB.bbox(p);
          const pad = 0.2;
          if (w.x >= (b.x0 - pad) * G && w.x <= (b.x1 + pad) * G && w.y >= (b.y0 - pad) * G && w.y <= (b.y1 + pad) * G) return { kind: 'part', id: p.id };
        }
        const wt = 6 / view.z;
        for (let i = circ.wires.length - 1; i >= 0; i--) {
          const wr = circ.wires[i];
          for (let k = 1; k < wr.length; k++) {
            const ax = wr[k - 1][0] * G, ay = wr[k - 1][1] * G, bx = wr[k][0] * G, by = wr[k][1] * G;
            const inx = w.x >= Math.min(ax, bx) - wt && w.x <= Math.max(ax, bx) + wt, iny = w.y >= Math.min(ay, by) - wt && w.y <= Math.max(ay, by) + wt;
            if (inx && iny) {
              const gp = ay === by ? [Math.max(Math.min(wr[k - 1][0], wr[k][0]), Math.min(Math.max(wr[k - 1][0], wr[k][0]), Math.round(w.x / G))), wr[k][1]]
                : [wr[k][0], Math.max(Math.min(wr[k - 1][1], wr[k][1]), Math.min(Math.max(wr[k - 1][1], wr[k][1]), Math.round(w.y / G)))];
              return { kind: 'wire', wi: i, g: gp };
            }
          }
        }
        return { kind: 'empty' };
      }

      /* ======================================================== drawing */
      function partOpts(p) {
        const o = { values: show.values, vRef: run.vRef, iRef: run.iRef };
        if (!run.ok) return o;
        o.live = run.read(p);
        o.pv = (name) => run.pinV(p.id, name);
        const n = TY[p.type].pins.length;
        if (n > 2 || p.type === 'RAIL') o.pins = run.pins(p.id);
        if (p.type === 'NE555') o.info = run.info(p.id);
        if (p.type === 'VM' || p.type === 'AM') o.reading = run.meters[p.id];
        if ((p.type === 'SW' || p.type === 'PB') && !p.closed) o.iClosed = run.ifClosed(p.id);
        return o;
      }
      function draw() {
        needDraw = false;
        const t = ctx.theme();
        const moving = !!(drag && drag.kind === 'part' && drag.moved);
        const live = run.ok && !moving;
        c.clear();
        g.save();
        g.setTransform(c.dpr * view.z, 0, 0, c.dpr * view.z, c.dpr * view.x, c.dpr * view.y);
        // grid points
        if (!readOnly || !circ.parts.length) {
          const a = toWorld({ x: 0, y: 0 }), b = toWorld({ x: c.W, y: c.H });
          const step = view.z < 0.55 ? G * 2 : G;
          g.fillStyle = t.grid;
          const r = Math.max(1, 1.1 / view.z);
          for (let x = Math.ceil(a.x / step) * step; x <= b.x; x += step) for (let y = Math.ceil(a.y / step) * step; y <= b.y; y += step) g.fillRect(x - r / 2, y - r / 2, r, r);
        }
        // wires, tinted by their potential
        const vr = run.vRef;
        circ.wires.forEach((w, i) => {
          const pts = w.map((q) => [q[0] * G, q[1] * G]);
          const v = live ? run.nodeV(run.nl.wireNode[i]) : undefined;
          D.wire(g, pts, { v });
          if (live && show.v && Math.abs(v) > vr * 0.02) {
            g.save();
            g.globalAlpha = Math.min(1, Math.abs(v) / vr) * 0.9;
            D.wire(g, pts, { color: v > 0 ? t.pos : t.neg, overlay: true });
            g.restore();
          }
          if (wsel.has(i)) {
            g.save();
            g.globalAlpha = 0.45;
            D.wire(g, pts, { color: t.accent, width: 7, overlay: true });
            g.restore();
          }
        });
        // moving charges
        if (live && show.i) {
          run.chains.forEach((ch) => {
            const a = Math.abs(ch.i) / run.iRef;
            if (a < 2e-4 || ch.len < 14) return;
            const dir = ch.i >= 0 ? 1 : -1;
            D.flow(g, ch.pts, ch.pos * dir, { dir, spacing: 24 });
          });
        }
        (marks.junctions || []).forEach((q) => D.dot(g, q[0] * G, q[1] * G, 4));
        // parts
        circ.parts.forEach((p) => {
          const o = partOpts(p);
          if (p.type === 'PROBE') o.color = inst.colorOf(p.id) || t.muted;
          AB.drawPart(g, p, o);
        });
        // open pins and loose wire ends
        if (!moving) {
          g.save();
          g.strokeStyle = t.warn;
          g.fillStyle = t.simBg;
          g.lineWidth = 1.8;
          marks.open.forEach((q) => {
            g.beginPath();
            g.arc(q[0] * G, q[1] * G, 4.2, 0, Math.PI * 2);
            g.fill();
            g.stroke();
          });
          g.restore();
        }
        // node voltages
        if (live && show.v) {
          g.save();
          g.font = '600 10.5px ' + t.mono;
          g.textBaseline = 'middle';
          marks.tags.forEach((tg) => {
            const v = run.nodeV(tg.node);
            const s = fmt(z0(v, 5e-7), 'V');
            const tw = g.measureText(s).width;
            const x = tg.align === 'center' ? tg.x - tw / 2 : tg.align === 'left' ? tg.x : tg.x - tw, y = tg.y;
            g.globalAlpha = 0.78;
            g.fillStyle = t.simBg;
            g.fillRect(x - 2, y - 7, tw + 4, 13);
            g.globalAlpha = 1;
            g.fillStyle = Math.abs(v) < vr * 0.02 ? t.muted : v > 0 ? t.pos : t.neg;
            g.textAlign = 'left';
            g.fillText(s, x, y);
          });
          g.restore();
        }
        // selection and trouble
        const ring = (p, color, dash) => {
          const b = AB.bbox(p);
          g.save();
          g.strokeStyle = color;
          g.lineWidth = 1.6 / Math.min(1, view.z);
          if (dash) g.setLineDash(dash);
          D.roundRect(g, b.x0 * G - 7, b.y0 * G - 7, (b.x1 - b.x0) * G + 14, (b.y1 - b.y0) * G + 14, 7);
          g.stroke();
          g.restore();
        };
        circ.parts.forEach((p) => {
          const lvl = flagged.get(p.id);
          if (lvl && !moving) ring(p, lvl === 'error' ? t.bad : t.warn, null);
          if (sel.has(p.id)) ring(p, t.accent, [5, 4]);
        });
        // a pin or a wire the pointer is over
        if (!readOnly && hover && (hover.kind === 'pin' || hover.kind === 'wend') && !drag) {
          g.save();
          g.strokeStyle = t.accent;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(hover.g[0] * G, hover.g[1] * G, 7, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }
        if (wiring) {
          const pts = wiring.pts.concat(wiring.cur ? AB.routeL(wiring.pts[wiring.pts.length - 1], wiring.cur, wiring.horizFirst).slice(1) : []).map((q) => [q[0] * G, q[1] * G]);
          if (pts.length > 1) D.wire(g, pts, { color: t.accent, width: 2.5, overlay: true });
          const end = wiring.cur || wiring.pts[0];
          const target = wiring.cur && (AB.pinAt(circ, end[0], end[1]) || AB.wireAt(circ, end[0], end[1]) >= 0);
          g.save();
          g.strokeStyle = t.accent;
          g.fillStyle = target ? t.accent : t.simBg;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(end[0] * G, end[1] * G, target ? 6 : 4, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
        }
        if (drag && drag.kind === 'band' && drag.moved) {
          g.save();
          g.strokeStyle = t.accent;
          g.fillStyle = t.accent;
          g.lineWidth = 1 / view.z;
          g.setLineDash([4 / view.z, 3 / view.z]);
          const x = Math.min(drag.w0.x, drag.w1.x), y = Math.min(drag.w0.y, drag.w1.y), w = Math.abs(drag.w1.x - drag.w0.x), hh = Math.abs(drag.w1.y - drag.w0.y);
          g.globalAlpha = 0.08;
          g.fillRect(x, y, w, hh);
          g.globalAlpha = 1;
          g.strokeRect(x, y, w, hh);
          g.restore();
        }
        if (ghost && ghost.inside) {
          g.save();
          g.globalAlpha = 0.6;
          AB.drawPart(g, ghost.part, { values: show.values });
          g.restore();
        }
        g.restore();
        if (Date.now() < wheelHint) {
          D.label(g, 'Hold Ctrl and turn the wheel to zoom (or click the drawing first)', c.W / 2, c.H - 18, { align: 'center', size: 12, color: t.muted, bg: t.simBg });
        }
      }

      /* ======================================================== tooltip */
      function tipRows(hv) {
        const rows = [];
        const R = (k, v) => rows.push([k, v]);
        if (hv.kind === 'wire') {
          const node = run.nl.wireNode[hv.wi];
          R('Voltage', fmt(z0(run.nodeV(node), 5e-7), 'V'));
          const w = circ.wires[hv.wi];
          let cur = null;
          const px = hv.g[0] * G, py = hv.g[1] * G;
          run.chains.forEach((ch) => {
            for (let k = 1; k < ch.pts.length && cur == null; k++) {
              const a = ch.pts[k - 1], b = ch.pts[k];
              if (px >= Math.min(a[0], b[0]) && px <= Math.max(a[0], b[0]) && py >= Math.min(a[1], b[1]) && py <= Math.max(a[1], b[1])) cur = Math.abs(ch.i);
            }
          });
          if (cur != null && w) R('Current', fmt(z0(cur, 5e-10), 'A'));
          return { title: 'Wire', rows };
        }
        const p = byId(hv.id);
        if (!p) return null;
        const ty = TY[p.type];
        const title = p.type === 'NOTE' ? 'Text note' : p.id + ' · ' + ty.title;
        if (!run.ok) return { title, rows };
        const r = run.read(p);
        const info = run.info(p.id);
        const V = (x) => fmt(z0(x, 5e-7), 'V'), A = (x) => fmt(z0(x, 5e-10), 'A'), W = (x) => fmt(z0(Math.abs(x), 5e-10), 'W');
        let note = '';
        switch (p.type) {
          case 'NPN': case 'PNP':
            R('Region', REGION[info.region] || '—');
            R('V_{BE}', V(info.vbe));
            R('V_{CE}', V(info.vce));
            R('I_{C}', A(info.ic));
            R('I_{B}', A(info.ib));
            R('Power', W(r.p));
            break;
          case 'NMOS': case 'PMOS': case 'NJF': case 'PJF':
            R('Region', info.region === 'saturation' ? 'saturation (active)' : REGION[info.region] || '—');
            R('V_{GS}', V(info.vgs));
            R('V_{DS}', V(info.vds));
            R('I_{D}', A(info.id));
            R('Power', W(r.p));
            break;
          case 'OPAMP': case 'COMP':
            R('Output', info.state === 'linear' ? (p.type === 'COMP' ? 'between the limits' : 'linear') : info.state === 'sat+' ? 'at its upper limit' : 'at its lower limit');
            R('V_{+} − V_{−}', V(info.vd));
            R('V_{out}', V(info.vout));
            R('I_{out}', A(info.iout));
            if (p.type === 'OPAMP' && info.state !== 'linear') note = 'Saturated: the output cannot go beyond its supply limits, so the feedback no longer holds the inputs together.';
            break;
          case 'NE555':
            R('Output', info.out === 'high' ? 'high' : 'low');
            R('Discharge', info.discharge ? 'on (to ground)' : 'off');
            R('V_{TRIG}', V(info.trig));
            R('V_{THR}', V(info.thr));
            R('V_{CC}', V(info.vcc));
            break;
          case 'XFMR':
            R('V primary', V(info.vp));
            R('V secondary', V(info.vs));
            R('I primary', A(info.ip));
            R('I secondary', A(info.is));
            break;
          case 'POT':
            R('R a–wiper', fmt(info.ra, 'Ω'));
            R('R wiper–b', fmt(info.rb, 'Ω'));
            R('Wiper', V(run.pinV(p.id, 'w')));
            R('Power', W(r.p));
            break;
          case 'SW2': R('Position', p.pos ? 'b (lower contact)' : 'a (upper contact)'); R('Current', A(r.i)); break;
          case 'GND': R('Voltage', '0 V (the reference)'); break;
          case 'PROBE': R('Voltage', V(r ? r.v : 0)); break;
          case 'RAIL': R('Voltage', V(p.value)); R('Current out', A(-r.i)); break;
          case 'NOTE': break;
          case 'VM': case 'AM': {
            const m = run.meters[p.id];
            if (m) {
              R('Reading', m.text);
              if (m.text2) R('', m.text2);
            }
            break;
          }
          default:
            if (r) {
              R('Voltage', V(r.v));
              R('Current', A(r.i));
              const src = p.type === 'VDC' || p.type === 'VAC' || p.type === 'VSIG' || p.type === 'IDC';
              R(src ? (r.p <= 0 ? 'Delivers' : 'Absorbs') : 'Power', W(r.p));
              if (p.type === 'C') R('Charge', fmt(z0(info.q || 0, 1e-15), 'C'));
              if (p.type === 'SW' || p.type === 'PB') R('State', p.closed ? 'closed' : 'open');
              if (info.state && (p.type === 'D' || p.type === 'LED' || p.type === 'ZENER' || p.type === 'SCHOTTKY')) {
                R('State', info.state === 'on' ? 'conducting' : info.state === 'breakdown' ? (p.type === 'ZENER' ? 'regulating (breakdown)' : 'reverse breakdown') : 'not conducting');
              }
            }
        }
        if (p.type === 'SW' || p.type === 'SW2') note = 'Click to flip it.';
        if (p.type === 'PB') note = 'Hold the mouse button down to press it.';
        return { title, rows, note };
      }
      let tipKey = '';
      function updateTip(force) {
        const hv = hover && !drag && !wiring && (hover.kind === 'part' || hover.kind === 'wire') ? hover : null;
        if (!hv || !pointer) {
          if (tip.style.display !== 'none') tip.style.display = 'none';
          tipKey = '';
          return;
        }
        const data = tipRows(hv);
        if (!data) return void (tip.style.display = 'none');
        const key = data.title + '|' + data.rows.map((r) => r.join('=')).join('|') + '|' + (data.note || '');
        if (key !== tipKey || force) {
          tipKey = key;
          tip.innerHTML = '';
          tip.appendChild(h('h6', data.title));
          data.rows.forEach(([k, v]) => tip.appendChild(h('div', h('span', rich(k)), h('b', v))));
          if (data.note) tip.appendChild(h('p', data.note));
        }
        tip.style.display = '';
        const tw = tip.offsetWidth || 180, th = tip.offsetHeight || 80;
        let x = pointer.x + 16, y = pointer.y + 16;
        if (x + tw > c.W - 4) x = pointer.x - tw - 12;
        if (y + th > c.H - 4) y = pointer.y - th - 12;
        tip.style.left = Math.max(4, x) + 'px';
        tip.style.top = Math.max(4, y) + 'px';
      }

      /* ======================================================== editing actions */
      function makePart(type) {
        const used = new Set(circ.parts.map((p) => p.id));
        const p = { id: AB.newId(used, type), type, x: 0, y: 0 };
        TY[type].params.forEach((s) => (p[s.k] = s.def));
        if (type === 'PROBE') p.label = AB.freeLabel(new Set(circ.parts.filter((q) => q.type === 'PROBE').map((q) => q.label)));
        return p;
      }
      function placeAt(p, w) {
        const b = AB.bbox(Object.assign({}, p, { x: 0, y: 0 }));
        const pins = AB.pins(Object.assign({}, p, { x: 0, y: 0 }));
        // centered on the pointer, with every pin on a grid point
        const cx = pins.length > 1 ? (Math.min(...pins.map((q) => q.x)) + Math.max(...pins.map((q) => q.x))) / 2 : pins.length ? 0 : (b.x0 + b.x1) / 2;
        const cy = pins.length > 1 ? (Math.min(...pins.map((q) => q.y)) + Math.max(...pins.map((q) => q.y))) / 2 : pins.length ? 0 : (b.y0 + b.y1) / 2;
        p.x = Math.round(w.x / G - cx);
        p.y = Math.round(w.y / G - cy);
      }
      function addPart(type, w) {
        if (circ.parts.length >= AB.MAX_PARTS) return void hint('This drawing is full: ' + AB.MAX_PARTS + ' parts is the most it can hold.');
        const p = makePart(type);
        if (w) placeAt(p, w);
        else {
          placeAt(p, toWorld({ x: c.W / 2, y: c.H / 2 }));
          let n = 0;
          while (n++ < 40 && circ.parts.some((q) => q.x === p.x && q.y === p.y)) {
            p.x += 2;
            p.y += 2;
          }
        }
        edit(() => {
          circ.parts.push(p);
          AB.cutUnder(circ, new Set([p.id]));
          sel = new Set([p.id]);
          wsel = new Set();
        });
        const pins = TY[type].pins.length;
        hint(pins ? 'Added ' + p.id + '. Click one of its pins to start a wire from it.' : 'Added a note. Type its text on the right.');
      }
      function deleteSelection() {
        if (!sel.size && !wsel.size) return;
        edit(() => {
          circ.parts = circ.parts.filter((p) => !sel.has(p.id));
          circ.wires = circ.wires.filter((w, i) => !wsel.has(i));
          sel = new Set();
          wsel = new Set();
        });
      }
      function rotateSelection() {
        if (!sel.size && !wsel.size) return;
        edit(() => AB.rotateSel(circ, sel, wsel), { keepSel: true });
      }
      function mirrorSelection() {
        if (!sel.size) return;
        edit(() => AB.mirrorSel(circ, sel), { keepSel: true });
      }
      function copySelection() {
        if (!sel.size && !wsel.size) return false;
        CLIP = AB.extract(circ, sel, wsel);
        pasteN = 0;
        return true;
      }
      function paste(clip) {
        if (!clip || (!clip.parts.length && !clip.wires.length)) return;
        pasteN++;
        edit(() => {
          const r = AB.insert(circ, clip, 2 * pasteN, 2 * pasteN);
          sel = new Set(r.ids);
          wsel = new Set(r.wires);
        }, { keepSel: true });
        if (circ.parts.length >= AB.MAX_PARTS) hint('This drawing is full: ' + AB.MAX_PARTS + ' parts is the most it can hold.');
      }
      function duplicateSelection() {
        if (!sel.size && !wsel.size) return;
        pasteN = 0;
        paste(AB.extract(circ, sel, wsel));
      }
      function nudge(dx, dy) {
        if (!sel.size && !wsel.size) return;
        edit(() => {
          const r = AB.moveParts(circ, sel, wsel, dx, dy);
          circ = r.circuit;
          wsel = new Set(Array.from(wsel).map((i) => r.wmap[i]).filter((i) => i >= 0));
        }, { key: 'nudge', keepSel: true, keepInsp: true });
      }
      function finishWire() {
        if (!wiring) return;
        const pts = AB.tidyWire(wiring.pts);
        wiring = null;
        needDraw = true;
        if (pts.length < 2) return;
        if (circ.wires.length >= AB.MAX_WIRES) return void hint('This drawing cannot hold more wires.');
        edit(() => circ.wires.push(pts), { keepSel: true });
      }
      function wireClick(gp) {
        const last = wiring.pts[wiring.pts.length - 1];
        if (same(gp, last)) return finishWire();
        AB.routeL(last, gp, wiring.horizFirst).slice(1).forEach((q) => wiring.pts.push(q));
        if (wiring.pts.length > 180 || AB.pinAt(circ, gp[0], gp[1]) || AB.wireAt(circ, gp[0], gp[1]) >= 0) finishWire();
        needDraw = true;
      }
      /** A live control (switch, button, pot) or one value changed: keep the simulation going. */
      function setParam(p, k, val, o) {
        o = o || {};
        const spec = TY[p.type].params.find((s) => s.k === k);
        const hard = !spec || spec.kind === 'enum' || spec.kind === 'name' || spec.kind === 'text';
        const done = edit(() => {
          p[k] = val;
        }, { key: o.key, live: !hard, keepSel: true, keepInsp: true });
        if (done && !hard) {
          run.param(p);
          inst.invalidate();
          lastStatus = '';
        }
        return done;
      }
      function press(p, down) {
        if (p.type !== 'PB' || !!p.closed === down) return;
        p.closed = down;
        run.param(p);
        needDraw = true;
      }

      /* ======================================================== pointer */
      function onDown(e) {
        if (e.button === 2) return;
        try {
          cv.focus({ preventScroll: true });
        } catch (er) { /* ignore */ }
        const pos = c.pos(e);
        pointer = pos;
        const gp = snap(toWorld(pos));
        if (e.button === 1) {
          drag = { kind: 'pan', start: pos, view0: Object.assign({}, view), moved: true, id: e.pointerId };
          e.preventDefault();
          return;
        }
        if (wiring) {
          wireClick(gp);
          return;
        }
        const hit = hitTest(pos);
        try {
          cv.setPointerCapture(e.pointerId);
        } catch (er) { /* ignore */ }
        if (hit.kind === 'pin' || hit.kind === 'wend') {
          wiring = { pts: [hit.g], cur: hit.g, horizFirst: true, press: pos, moved: false };
          sel = new Set();
          wsel = new Set();
          renderInspector();
          syncBar();
        } else if (hit.kind === 'part') {
          const p = byId(hit.id);
          if (e.shiftKey) {
            if (sel.has(hit.id)) sel.delete(hit.id);
            else sel.add(hit.id);
          } else if (!sel.has(hit.id)) {
            sel = new Set([hit.id]);
            wsel = new Set();
          }
          drag = { kind: 'part', id: hit.id, start: pos, moved: false, base: null, shift: e.shiftKey };
          if (p && p.type === 'PB') press(p, true);
          if (readOnly && p && p.type === 'POT') drag = { kind: 'pot', id: p.id, start: pos, pos0: p.pos, moved: false };
          renderInspector();
          syncBar();
        } else if (hit.kind === 'wire') {
          drag = { kind: 'wire', wi: hit.wi, g: hit.g, start: pos, moved: false, shift: e.shiftKey };
        } else if ((e.shiftKey || e.ctrlKey || e.metaKey) && !readOnly) {
          drag = { kind: 'band', start: pos, w0: toWorld(pos), w1: toWorld(pos), moved: false, add: e.shiftKey };
        } else {
          drag = { kind: 'pan', start: pos, view0: Object.assign({}, view), moved: false };
        }
        needDraw = true;
      }
      function onMove(e) {
        const pos = c.pos(e);
        pointer = pos;
        const far = (s) => Math.hypot(pos.x - s.x, pos.y - s.y) > 5;
        if (wiring) {
          const gp = snap(toWorld(pos));
          const last = wiring.pts[wiring.pts.length - 1];
          if (!same(gp, wiring.cur)) {
            // the first move away from a corner decides which way the L goes
            if (same(wiring.cur, last) || gp[0] === last[0] || gp[1] === last[1]) {
              if (gp[0] !== last[0] && gp[1] === last[1]) wiring.horizFirst = true;
              else if (gp[1] !== last[1] && gp[0] === last[0]) wiring.horizFirst = false;
              else if (same(wiring.cur, last)) wiring.horizFirst = Math.abs(gp[0] - last[0]) >= Math.abs(gp[1] - last[1]);
            }
            wiring.cur = gp;
            needDraw = true;
          }
          if (wiring.press && far(wiring.press)) wiring.moved = true;
          return;
        }
        if (!drag) {
          const hv = hitTest(pos);
          const key = (x) => (x ? x.kind + (x.id || '') + (x.pin || '') + (x.wi != null ? x.wi : '') + (x.g ? x.g.join() : '') : '');
          if (key(hv) !== key(hover)) {
            hover = hv;
            needDraw = true;
            const p = hv.kind === 'part' ? byId(hv.id) : null;
            const live = p && (p.type === 'SW' || p.type === 'SW2' || p.type === 'PB');
            cv.style.cursor = hv.kind === 'pin' || hv.kind === 'wend' ? 'crosshair' : hv.kind === 'part' ? (readOnly ? (live ? 'pointer' : 'default') : 'move') : hv.kind === 'wire' ? (readOnly ? 'default' : 'pointer') : 'grab';
          }
          updateTip(false);
          return;
        }
        if (!drag.moved && !far(drag.start)) return;
        if (drag.kind === 'part') {
          if (readOnly) return;
          if (!drag.moved) {
            drag.moved = true;
            drag.base = AB.clone(circ);
            drag.json = JSON.stringify(circ);
            drag.ids = new Set(sel.has(drag.id) ? sel : [drag.id]);
            drag.wsel = new Set(wsel);
            const p = byId(drag.id);
            if (p) press(p, false);
            tip.style.display = 'none';
          }
          const dx = Math.round((pos.x - drag.start.x) / (G * view.z)), dy = Math.round((pos.y - drag.start.y) / (G * view.z));
          if (dx !== drag.dx || dy !== drag.dy) {
            drag.dx = dx;
            drag.dy = dy;
            const r = AB.moveParts(drag.base, drag.ids, drag.wsel, dx, dy);
            circ = r.circuit;
            drag.wmap = r.wmap;
            needDraw = true;
          }
        } else if (drag.kind === 'wire') {
          if (readOnly) return;
          // pressing on a wire and pulling starts a branch from that point
          wiring = { pts: [drag.g], cur: snap(toWorld(pos)), horizFirst: true, press: drag.start, moved: true };
          drag = null;
          sel = new Set();
          wsel = new Set();
          renderInspector();
          syncBar();
          needDraw = true;
        } else if (drag.kind === 'pan') {
          drag.moved = true;
          view.x = drag.view0.x + (pos.x - drag.start.x);
          view.y = drag.view0.y + (pos.y - drag.start.y);
          cv.style.cursor = 'grabbing';
          needDraw = true;
        } else if (drag.kind === 'band') {
          drag.moved = true;
          drag.w1 = toWorld(pos);
          needDraw = true;
        } else if (drag.kind === 'pot') {
          drag.moved = true;
          const p = byId(drag.id);
          if (p) {
            const pins = AB.pins(p);
            const ux = pins[2].x - pins[0].x, uy = pins[2].y - pins[0].y;
            const len = Math.hypot(ux, uy) * G * view.z;
            const d = ((pos.x - drag.start.x) * ux + (pos.y - drag.start.y) * uy) / Math.hypot(ux, uy) / len;
            setParam(p, 'pos', Math.max(0, Math.min(1, Math.round((drag.pos0 + d * 1.25) * 100) / 100)), { key: 'pot' + p.id });
          }
        }
      }
      function onUp(e) {
        const pos = c.pos(e);
        pointer = pos;
        if (wiring) {
          if (wiring.press) {
            const gp = snap(toWorld(pos));
            const moved = wiring.moved && !same(gp, wiring.pts[0]);
            wiring.press = null;
            if (moved) wireClick(gp);
          }
          return;
        }
        const d = drag;
        drag = null;
        if (!d) return;
        cv.style.cursor = '';
        if (d.kind === 'part') {
          const p = byId(d.id);
          if (p) press(p, false);
          if (d.moved) {
            if (d.dx || d.dy) {
              pushUndo(d.json);
              AB.cutUnder(circ, d.ids);
              wsel = new Set(Array.from(d.wsel).map((i) => d.wmap[i]).filter((i) => i >= 0));
              rebuild(true);
              autosave();
            } else {
              circ = d.base;
              rebuild(true);
            }
            syncBar();
            renderInspector();
          } else if (p && !d.shift) {
            if (p.type === 'SW') setParam(p, 'closed', !p.closed);
            else if (p.type === 'SW2') setParam(p, 'pos', p.pos ? 0 : 1);
            if (p.type === 'SW' || p.type === 'SW2') renderInspector();
          }
        } else if (d.kind === 'wire') {
          if (!readOnly) {
            if (d.shift) {
              if (wsel.has(d.wi)) wsel.delete(d.wi);
              else wsel.add(d.wi);
            } else {
              sel = new Set();
              wsel = new Set([d.wi]);
            }
            renderInspector();
            syncBar();
          }
        } else if (d.kind === 'pan') {
          if (!d.moved && (sel.size || wsel.size)) {
            sel = new Set();
            wsel = new Set();
            renderInspector();
            syncBar();
          }
        } else if (d.kind === 'band' && d.moved) {
          const x0 = Math.min(d.w0.x, d.w1.x) / G, x1 = Math.max(d.w0.x, d.w1.x) / G, y0 = Math.min(d.w0.y, d.w1.y) / G, y1 = Math.max(d.w0.y, d.w1.y) / G;
          if (!d.add) {
            sel = new Set();
            wsel = new Set();
          }
          circ.parts.forEach((p) => {
            const b = AB.bbox(p);
            const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
            if (cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1) sel.add(p.id);
          });
          circ.wires.forEach((w, i) => {
            if (w.every((q) => q[0] >= x0 && q[0] <= x1 && q[1] >= y0 && q[1] <= y1)) wsel.add(i);
          });
          renderInspector();
          syncBar();
        }
        needDraw = true;
      }
      cv.addEventListener('pointerdown', onDown);
      cv.addEventListener('pointermove', (e) => {
        onMove(e);
        e.stopPropagation();
      });
      cv.addEventListener('pointerup', onUp);
      cv.addEventListener('pointercancel', () => {
        if (drag && drag.kind === 'part' && drag.moved) {
          circ = drag.base;
          rebuild(true);
        }
        const p = drag && drag.kind === 'part' ? byId(drag.id) : null;
        if (p) press(p, false);
        drag = null;
        needDraw = true;
      });
      cv.addEventListener('pointerleave', () => {
        pointer = null;
        if (!drag && !wiring) hover = null;
        tip.style.display = 'none';
        needDraw = true;
      });
      cv.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (wiring) return void finishWire();
        if (readOnly) return;
        const hit = hitTest(c.pos(e));
        if (hit.kind === 'part') {
          sel = new Set([hit.id]);
          wsel = new Set();
          renderInspector();
          syncBar();
          const f = insp.querySelector('input[data-main]') || insp.querySelector('textarea') || insp.querySelector('input[type=text]');
          if (f) {
            f.focus();
            if (f.select) f.select();
          }
        }
      });
      cv.addEventListener('contextmenu', (e) => {
        if (wiring) {
          e.preventDefault();
          wiring = null;
          needDraw = true;
        }
      });
      cv.addEventListener('wheel', (e) => {
        if (e.ctrlKey || e.metaKey || document.activeElement === cv) {
          e.preventDefault();
          const pos = c.pos(e);
          zoomAt(pos.x, pos.y, Math.exp(-e.deltaY * 0.0015));
        } else {
          wheelHint = Date.now() + 1600;
          needDraw = true;
        }
      }, { passive: false });
      cv.addEventListener('keydown', (e) => {
        const k = e.key;
        const mod = e.ctrlKey || e.metaKey;
        let used = true;
        if (k === 'Escape') {
          if (wiring) wiring = null;
          else {
            sel = new Set();
            wsel = new Set();
            renderInspector();
            syncBar();
          }
          needDraw = true;
        } else if (k === 'Enter' && wiring) finishWire();
        else if (k === ' ' || k === 'Spacebar') toggleRun();
        else if (k === 'f' || k === 'F') fit();
        else if (k === '+' || k === '=') zoomAt(c.W / 2, c.H / 2, 1.25);
        else if (k === '-' || k === '_') zoomAt(c.W / 2, c.H / 2, 1 / 1.25);
        else if (readOnly) used = false;
        else if (mod && (k === 'z' || k === 'Z')) e.shiftKey ? redo() : undo();
        else if (mod && (k === 'y' || k === 'Y')) redo();
        else if (mod && (k === 'c' || k === 'C')) copySelection();
        else if (mod && (k === 'x' || k === 'X')) copySelection() && deleteSelection();
        else if (mod && (k === 'v' || k === 'V')) paste(CLIP);
        else if (mod && (k === 'd' || k === 'D')) duplicateSelection();
        else if (mod && (k === 'a' || k === 'A')) {
          sel = new Set(circ.parts.map((p) => p.id));
          wsel = new Set(circ.wires.map((w, i) => i));
          renderInspector();
          syncBar();
          needDraw = true;
        } else if (mod) used = false;
        else if (k === 'Delete' || k === 'Backspace') deleteSelection();
        else if (k === 'r' || k === 'R') rotateSelection();
        else if (k === 'm' || k === 'M') mirrorSelection();
        else if (k === 'ArrowLeft') nudge(-1, 0);
        else if (k === 'ArrowRight') nudge(1, 0);
        else if (k === 'ArrowUp') nudge(0, -1);
        else if (k === 'ArrowDown') nudge(0, 1);
        else used = false;
        if (used) {
          e.preventDefault();
          e.stopPropagation();
        }
      });

      /* ======================================================== palette */
      function buildPalette() {
        pal.innerHTML = '';
        AB.PALETTE.forEach(([title, types]) => {
          const list = types.filter((t) => !allow || allow.has(t));
          if (!list.length) return;
          pal.appendChild(h('h5', title));
          list.forEach((type) => {
            const T0 = TY[type];
            const b = h('button.ab-pb', { type: 'button', title: T0.title + ': drag onto the grid, or click to add', 'aria-label': 'Add ' + T0.title });
            b.innerHTML = AB.partIcon(type);
            b.appendChild(h('span', T0.short));
            let st = null, suppress = false;
            const where = (e) => {
              const r = cv.getBoundingClientRect();
              return { inside: e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom, w: toWorld({ x: ((e.clientX - r.left) * c.W) / r.width, y: ((e.clientY - r.top) * c.H) / r.height }) };
            };
            b.addEventListener('pointerdown', (e) => {
              if (e.button > 0) return;
              st = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
              try {
                b.setPointerCapture(e.pointerId);
              } catch (er) { /* ignore */ }
            });
            b.addEventListener('pointermove', (e) => {
              if (!st || e.pointerId !== st.id) return;
              if (!st.moved && Math.hypot(e.clientX - st.x, e.clientY - st.y) > 5) {
                st.moved = true;
                ghost = { part: makePart(type), inside: false };
              }
              if (!st.moved || !ghost) return;
              const at = where(e);
              ghost.inside = at.inside;
              if (at.inside) placeAt(ghost.part, at.w);
              needDraw = true;
            });
            b.addEventListener('pointerup', (e) => {
              if (!st || e.pointerId !== st.id) return;
              const was = st;
              st = null;
              if (!was.moved) return;
              suppress = true;
              setTimeout(() => (suppress = false), 0);
              const at = where(e);
              ghost = null;
              needDraw = true;
              if (at.inside) {
                addPart(type, at.w);
                try {
                  cv.focus({ preventScroll: true });
                } catch (er) { /* ignore */ }
              }
            });
            b.addEventListener('pointercancel', () => {
              st = null;
              ghost = null;
              needDraw = true;
            });
            b.addEventListener('click', () => {
              if (suppress) return;
              addPart(type, null);
            });
            pal.appendChild(b);
          });
        });
      }

      /* ======================================================== toolbar */
      const btn = (icon, label, fn, o) => {
        o = o || {};
        const b = h('button.ab-b', { type: 'button', title: label + (o.key ? ' (' + o.key + ')' : ''), 'aria-label': label });
        b.innerHTML = icon;
        if (o.text) b.appendChild(h('span', o.text));
        b.addEventListener('click', fn);
        return b;
      };
      const grp = (...kids) => h('div.ab-grp', kids.filter(Boolean));
      function toggleRun() {
        run.running = !run.running;
        syncBar();
        needDraw = true;
      }
      const B_ = {};
      B_.undo = btn(ICON.undo, 'Undo', undo, { key: 'Ctrl+Z' });
      B_.redo = btn(ICON.redo, 'Redo', redo, { key: 'Ctrl+Y' });
      B_.del = btn(ICON.trash, 'Delete the selection', deleteSelection, { key: 'Delete' });
      B_.rot = btn(ICON.rotate, 'Rotate the selection', rotateSelection, { key: 'R' });
      B_.mir = btn(ICON.mirror, 'Mirror the selection (turn a part end for end)', mirrorSelection, { key: 'M' });
      B_.dup = btn(ICON.copy, 'Duplicate the selection', duplicateSelection, { key: 'Ctrl+D' });
      B_.zout = btn(ICON.zout, 'Zoom out', () => zoomAt(c.W / 2, c.H / 2, 1 / 1.25));
      B_.zin = btn(ICON.zin, 'Zoom in', () => zoomAt(c.W / 2, c.H / 2, 1.25));
      B_.fit = btn(ICON.fit, 'Fit the circuit in view', fit, { key: 'F' });
      B_.run = btn(ICON.pause, 'Pause', toggleRun, { key: 'Space' });
      B_.step = btn(ICON.step, 'Single step: move time on a little', () => {
        run.running = false;
        run.stepOnce();
        syncBar();
        needDraw = true;
      });
      B_.reset = btn(ICON.reset, 'Reset: empty every capacitor and inductor and switch the power on again', () => {
        run.reset();
        needDraw = true;
        hint('Reset: time is back at zero, every capacitor and inductor is empty and the power has just been switched on.');
      });
      const speedSel = h('select.ab-sel', { 'aria-label': 'Simulation speed', title: 'Speed: how much circuit time passes in one second on the screen' });
      function fillSpeed() {
        const autoText = 'Speed: auto (' + speedText(run.autoSpeed) + ')';
        if (!speedSel.options.length) {
          speedSel.appendChild(h('option', { value: 'auto' }, autoText));
          AB.SPEEDS.forEach((v) => speedSel.appendChild(h('option', { value: String(v) }, speedText(v))));
        } else if (speedSel.options[0].textContent !== autoText) speedSel.options[0].textContent = autoText;
        const want = run.speedSetting === 'auto' ? 'auto' : String(run.speedSetting);
        if (speedSel.value !== want) {
          speedSel.value = want;
          if (speedSel.value !== want) {
            speedSel.appendChild(h('option', { value: want }, speedText(run.speedSetting)));
            speedSel.value = want;
          }
        }
      }
      function speedText(v) {
        return v === 1 ? 'real time' : fmt(v, 's') + ' each second';
      }
      speedSel.addEventListener('change', () => {
        run.setSpeed(speedSel.value === 'auto' ? 'auto' : Number(speedSel.value));
        hint('Speed: ' + (run.speed === 1 ? 'real time.' : fmt(run.speed, 's') + ' of circuit time passes each second on the screen.'));
      });
      const tog = (key, text, label) => {
        const b = h('button.ab-b', { type: 'button', title: label, 'aria-label': label, 'aria-pressed': String(show[key]) }, text);
        b.addEventListener('click', () => {
          show[key] = !show[key];
          if (key === 'values') marks.tags = placeTags(run.nl);
          b.setAttribute('aria-pressed', String(show[key]));
          needDraw = true;
        });
        return b;
      };
      const presetSel = h('select.ab-sel', { 'aria-label': 'Load an example circuit', title: 'Load a ready-made circuit' });
      function fillPresets() {
        presetSel.innerHTML = '';
        presetSel.appendChild(h('option', { value: '' }, 'Examples…'));
        const groups = {};
        AB.presets.forEach((p) => (groups[p.group] = groups[p.group] || []).push(p));
        Object.keys(groups).forEach((name) => {
          const og = h('optgroup', { label: name });
          groups[name].forEach((p) => og.appendChild(h('option', { value: p.id }, p.title)));
          presetSel.appendChild(og);
        });
      }
      fillPresets();
      AB._onPresets.push(fillPresets);
      ctx.onCleanup(() => {
        const i = AB._onPresets.indexOf(fillPresets);
        if (i >= 0) AB._onPresets.splice(i, 1);
      });
      presetSel.addEventListener('change', () => {
        const id = presetSel.value;
        presetSel.value = '';
        if (id && loadPreset(id)) hint('Loaded the example. Undo brings back what was there before.');
      });
      B_.file = btn(ICON.folder, 'Circuits: save, open, export, import', openFileDialog, { text: 'Circuits' });
      B_.clear = btn(ICON.file, 'New: clear the drawing', () => {
        if (!circ.parts.length && !circ.wires.length) return;
        loadCircuit(AB.empty());
        hint('A clean sheet. Undo brings the circuit back.');
      }, { text: 'New' });
      B_.open = btn(ICON.ext, 'Open this circuit in the full circuit builder', () => {
        store.set(KEY_HANDOFF, { v: 1, circuit: circ, preset: presetId, from: location.hash });
        location.hash = '#circuits';
      }, { text: 'Open in builder' });
      if (!readOnly) bar.append(grp(B_.undo, B_.redo), grp(B_.del, B_.rot, B_.mir, B_.dup));
      bar.append(grp(B_.zout, B_.zin, B_.fit));
      bar.append(grp(B_.run, B_.step, B_.reset, speedSel));
      bar.append(grp(tog('v', 'V', 'Show voltages: wires tinted by their voltage, and the voltage written on each node'), tog('i', 'I', 'Show currents: marks that move with the current'), tog('values', '1k', 'Show the values beside the parts')));
      if (!readOnly) bar.append(grp(presetSel), grp(B_.clear, B_.file));
      if (!onPage) bar.append(grp(B_.open));
      function syncBar() {
        B_.undo.disabled = !undoStack.length;
        B_.redo.disabled = !redoStack.length;
        const any = sel.size || wsel.size;
        B_.del.disabled = !any;
        B_.rot.disabled = !any;
        B_.dup.disabled = !any;
        B_.mir.disabled = !sel.size;
        B_.run.innerHTML = run.running ? ICON.pause : ICON.play;
        B_.run.setAttribute('aria-label', run.running ? 'Pause' : 'Run');
        B_.run.title = (run.running ? 'Pause' : 'Run') + ' (Space)';
        B_.run.classList.toggle('ab-go', !run.running);
        B_.clear.disabled = !circ.parts.length && !circ.wires.length;
        fillSpeed();
      }

      /* ======================================================== files */
      function savesList() {
        const s = store.get(KEY_SAVES);
        return s && Array.isArray(s.list) ? s.list.filter((x) => x && typeof x.name === 'string' && x.circuit) : [];
      }
      function openFileDialog() {
        const body = h('div.ab-dlg');
        let m = null;
        const nameIn = h('input', { type: 'text', placeholder: 'Name, e.g. my LED flasher', 'aria-label': 'Name for this circuit', maxlength: '60' });
        nameIn.value = circ.name || '';
        const saveMsg = h('p.ab-ok');
        const list = h('ul.ab-saves');
        const doSave = () => {
          const name = nameIn.value.trim().slice(0, 60);
          if (!name) {
            saveMsg.className = 'ab-err';
            saveMsg.textContent = 'Type a name first.';
            return;
          }
          const all = savesList().filter((x) => x.name !== name);
          const copy = AB.clone(circ);
          copy.name = name;
          all.unshift({ name, saved: Date.now(), circuit: copy });
          if (!store.set(KEY_SAVES, { v: 1, list: all.slice(0, 50) })) {
            saveMsg.className = 'ab-err';
            saveMsg.textContent = 'This browser would not store it (storage full or blocked). Export a file instead.';
            return;
          }
          circ.name = name;
          autosave();
          saveMsg.className = 'ab-ok';
          saveMsg.textContent = 'Saved “' + name + '” in this browser.';
          drawList();
        };
        nameIn.addEventListener('keydown', (e) => e.key === 'Enter' && doSave());
        body.appendChild(h('section', h('h3', 'Save this circuit'), h('div.ab-row', nameIn, EL.ui.button('Save', doSave, 'small primary')), saveMsg));
        function drawList() {
          list.innerHTML = '';
          const all = savesList();
          if (!all.length) list.appendChild(h('li', h('span', { style: { color: 'var(--muted)' } }, 'Nothing saved yet.')));
          all.forEach((s) => {
            const n = Array.isArray(s.circuit.parts) ? s.circuit.parts.length : 0;
            list.appendChild(h('li', h('span', s.name, ' ', h('small', '· ' + n + ' part' + (n === 1 ? '' : 's') + (s.saved ? ' · ' + new Date(s.saved).toLocaleDateString('en-US') : ''))),
              EL.ui.button('Open', () => {
                const v = loadCircuit(s.circuit);
                if (v.ok) {
                  m.close();
                  EL.ui.toast('Opened “' + s.name + '”. Undo brings back the previous circuit.', 'good');
                } else EL.ui.toast('That saved circuit is damaged: ' + v.errors[0], 'bad');
              }, 'small'),
              EL.ui.button('Delete', () => {
                store.set(KEY_SAVES, { v: 1, list: savesList().filter((x) => x.name !== s.name) });
                drawList();
              }, 'small danger')));
          });
        }
        drawList();
        body.appendChild(h('section', h('h3', 'Saved in this browser'), list));
        const json = () => JSON.stringify(circ, null, 1);
        const fname = () => (String(circ.name || presetId || 'circuit').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'circuit') + '.json';
        body.appendChild(h('section', h('h3', 'Share as a file'),
          h('div.ab-row',
            EL.ui.button('Download JSON', () => {
              if (!EL.ui.download(fname(), json())) EL.ui.toast('The download was blocked. Use Copy instead.', 'bad');
            }, 'small', 'download'),
            EL.ui.button('Copy JSON', () => EL.ui.copy(json()), 'small', 'copy'))));
        const ta = h('textarea', { placeholder: 'Paste circuit JSON here: {"v": 1, "parts": [ … ], "wires": [ … ]}', 'aria-label': 'Circuit JSON to import', spellcheck: 'false' });
        const impMsg = h('p.ab-err');
        const doImport = (text, src) => {
          const v = AB.validate(text);
          if (!v.ok) {
            impMsg.className = 'ab-err';
            impMsg.textContent = 'Could not import' + (src ? ' ' + src : '') + ': ' + v.errors.join(' ');
            return;
          }
          loadCircuit(v.circuit);
          const n = v.circuit.parts.length;
          if (v.warnings.length) {
            impMsg.className = 'ab-ok';
            impMsg.textContent = 'Imported ' + n + ' parts, with ' + v.warnings.length + ' problem' + (v.warnings.length > 1 ? 's' : '') + ' fixed:\n• ' + v.warnings.slice(0, 6).join('\n• ') + (v.warnings.length > 6 ? '\n…' : '');
          } else {
            m.close();
            EL.ui.toast('Imported ' + n + ' part' + (n === 1 ? '' : 's') + '. Undo brings back the previous circuit.', 'good');
          }
        };
        body.appendChild(h('section', h('h3', 'Import'), ta,
          h('div.ab-row', { style: { marginTop: '8px' } },
            EL.ui.button('Import pasted JSON', () => doImport(ta.value), 'small'),
            EL.ui.button('Choose a file…', async () => {
              const f = await EL.ui.pickFile('.json,.txt');
              if (f) doImport(f.text, '“' + String(f.name).slice(0, 60) + '”');
            }, 'small', 'upload')),
          impMsg));
        m = EL.ui.modal({ title: 'Circuits', body, wide: true });
      }

      /* ======================================================== inspector */
      let liveRows = [];
      function field(label, ctl, err) {
        return h('label.ab-f', h('span', label), ctl, err || null);
      }
      function numberField(p, spec) {
        const err = h('p.ab-err');
        const inp = h('input', { type: 'text', spellcheck: 'false', autocomplete: 'off', 'aria-label': spec.label });
        if (spec.k === 'value' || TY[p.type].params[0] === spec) inp.setAttribute('data-main', '1');
        const showVal = () => (inp.value = fmt(p[spec.k], spec.unit, 4));
        showVal();
        const commit = () => {
          const raw = inp.value.trim();
          const v = EL.util.parseNum(raw, spec.unit);
          let [val, problem] = AB.cleanParam(spec, typeof v === 'number' && isFinite(v) ? v : NaN);
          if (!problem && spec.max != null && Math.abs(val) > spec.max) {
            const top = fmt(spec.max, spec.unit, 4);
            problem = (spec.kind === 'num' ? 'must lie between −' + top + ' and ' + top : 'can be at most ' + top) + ' in this builder';
          }
          if (problem || !isFinite(v)) {
            err.textContent = raw ? spec.label + ' ' + (isFinite(v) ? problem : 'must be a number (prefixes work: 4.7k, 100n, 10 µ)') + '. “' + raw.slice(0, 24) + '” was not used.' : 'Type a number (prefixes work: 4.7k, 100n, 10 µ).';
            showVal();
            return;
          }
          err.textContent = '';
          setParam(p, spec.k, val);
          showVal();
        };
        inp.addEventListener('change', commit);
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
            inp.select();
          }
          e.stopPropagation();
        });
        const e12 = spec.k === 'value' && (p.type === 'R' || p.type === 'C' || p.type === 'L' || p.type === 'POT');
        if (!e12) return field(spec.label + (spec.unit ? ' (' + spec.unit + ')' : ''), inp, err);
        const step = (dir) => () => {
          err.textContent = '';
          setParam(p, spec.k, AB.e12Step(p[spec.k], dir), { key: 'e12' + p.id });
          showVal();
        };
        const dn = h('button.ab-nb', { type: 'button', title: 'Next smaller standard value (E12 series)', 'aria-label': 'Smaller standard value' }, '−');
        const up = h('button.ab-nb', { type: 'button', title: 'Next larger standard value (E12 series)', 'aria-label': 'Larger standard value' }, '+');
        dn.addEventListener('click', step(-1));
        up.addEventListener('click', step(1));
        return field(spec.label + ' (' + spec.unit + ')', h('div.ab-row', dn, inp, up), err);
      }
      function sliderField(p, spec) {
        const out = h('span', '');
        const rng = h('input', { type: 'range', min: '0', max: '1', step: '0.01', 'aria-label': spec.label });
        rng.value = String(p[spec.k]);
        const say = () => (out.textContent = spec.label + ': ' + Math.round(p[spec.k] * 100) + ' %' + (p.type === 'POT' ? ' of the way from a to b' : ''));
        say();
        rng.addEventListener('input', () => {
          setParam(p, spec.k, Math.max(0, Math.min(1, Number(rng.value))), { key: 'sl' + p.id + spec.k });
          say();
        });
        return h('label.ab-f', out, rng);
      }
      function renderInspector() {
        insp.innerHTML = '';
        liveRows = [];
        const tt = (s) => h('span.ab-tt', s);
        const acts = () => (readOnly ? null : h('div.ab-acts',
          EL.ui.button('Rotate', rotateSelection, 'small'), sel.size ? EL.ui.button('Mirror', mirrorSelection, 'small') : null,
          EL.ui.button('Duplicate', duplicateSelection, 'small', 'copy'), EL.ui.button('Delete', deleteSelection, 'small danger', 'trash')));
        if (sel.size + wsel.size > 1) {
          insp.append(h('h4', tt(sel.size + ' part' + (sel.size === 1 ? '' : 's') + (wsel.size ? ' and ' + wsel.size + ' wire' + (wsel.size === 1 ? '' : 's') : '') + ' selected')),
            h('p.ab-msg', 'Drag any of them to move them together; the arrow keys nudge.'));
          if (!readOnly) insp.appendChild(acts());
          return;
        }
        if (wsel.size === 1) {
          insp.append(h('h4', tt('Wire')));
          const rows = h('div.ab-live');
          insp.appendChild(rows);
          liveRows.push({ el: rows, fn: () => tipRows({ kind: 'wire', wi: Array.from(wsel)[0], g: circ.wires[Array.from(wsel)[0]] ? circ.wires[Array.from(wsel)[0]][0] : [0, 0] }) });
          insp.appendChild(h('p.ab-small', 'Everything joined by wires is one node, at one voltage. Press on a wire and drag to branch off it.'));
          if (!readOnly) insp.appendChild(h('div.ab-acts', EL.ui.button('Delete wire', deleteSelection, 'small danger', 'trash')));
          return;
        }
        if (!sel.size) return void renderAbout();
        const p = byId(Array.from(sel)[0]);
        if (!p) return void renderAbout();
        const ty = TY[p.type];
        insp.appendChild(h('h4', tt(ty.title)));
        let nameField = null;
        if (!readOnly) {
          if (p.type !== 'NOTE') {
            const err = h('p.ab-err');
            const nm = h('input', { type: 'text', maxlength: '12', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Name' });
            nm.value = p.id;
            nm.addEventListener('change', () => {
              const s = nm.value.trim();
              if (s === p.id) return;
              if (!AB.validId(s) || circ.parts.some((q) => q !== p && q.id === s)) {
                err.textContent = AB.validId(s) ? 'Another part is already called ' + s + '.' : 'A name starts with a letter and has only letters, digits and _ (at most 12).';
                nm.value = p.id;
                return;
              }
              err.textContent = '';
              const old = p.id;
              edit(() => {
                p.id = s;
              }, { keepSel: true, keepInsp: true });
              sel.delete(old);
              sel.add(s);
            });
            nm.addEventListener('keydown', (e) => e.stopPropagation());
            nameField = field('Name', nm, err);
          }
          ty.params.forEach((spec) => {
            if (spec.kind === 'pos' || spec.kind === 'nonneg' || spec.kind === 'num') insp.appendChild(numberField(p, spec));
            else if (spec.kind === 'frac') insp.appendChild(sliderField(p, spec));
            else if (spec.kind === 'enum') {
              const s = h('select', { 'aria-label': spec.label });
              spec.list.forEach((v) => s.appendChild(h('option', { value: v }, NICE[v] || v)));
              s.value = p[spec.k];
              s.addEventListener('change', () => setParam(p, spec.k, s.value));
              insp.appendChild(field(spec.label, s));
            } else if (spec.kind === 'name') {
              const err = h('p.ab-err');
              const inp = h('input', { type: 'text', maxlength: '12', spellcheck: 'false', 'aria-label': spec.label });
              inp.value = p[spec.k];
              inp.addEventListener('change', () => {
                const s = AB.cleanName(inp.value);
                if (!s || circ.parts.some((q) => q !== p && q.type === 'PROBE' && q.label === s)) {
                  err.textContent = s ? 'Another probe is already called ' + s + '.' : 'Give the channel a short name of letters and digits.';
                  inp.value = p[spec.k];
                  return;
                }
                err.textContent = '';
                inp.value = s;
                setParam(p, spec.k, s);
              });
              inp.addEventListener('keydown', (e) => e.stopPropagation());
              insp.appendChild(field(spec.label, inp, err));
            } else if (spec.kind === 'text') {
              const ta = h('textarea', { maxlength: '600', 'aria-label': 'Text of the note' });
              ta.value = p[spec.k];
              ta.addEventListener('input', () => setParam(p, spec.k, ta.value.slice(0, 600), { key: 'note' + p.id }));
              ta.addEventListener('keydown', (e) => e.stopPropagation());
              insp.appendChild(field(spec.label, ta));
            }
          });
          if (ty.pins.length === 2 && AB.element(p)) {
            const s = h('select', { 'aria-label': 'Show on the oscilloscope' });
            [['', 'Not shown'], ['v', 'Voltage across it'], ['i', 'Current through it']].forEach(([v, l]) => s.appendChild(h('option', { value: v }, l)));
            s.value = p.scope || '';
            const err = h('p.ab-err');
            s.addEventListener('change', () => {
              if (s.value && !p.scope && run.channels.length >= 4) {
                err.textContent = 'The oscilloscope has four traces and all are in use.';
                s.value = '';
                return;
              }
              err.textContent = '';
              edit(() => {
                if (s.value) p.scope = s.value;
                else delete p.scope;
              }, { keepSel: true, keepInsp: true });
            });
            insp.appendChild(field('Show on scope', s, err));
          }
          if (nameField) insp.appendChild(nameField);      // last of the fields: the values are what is changed most
        }
        // live controls and values
        if (p.type === 'SW' || p.type === 'SW2') {
          insp.appendChild(h('div.ab-acts', { style: { marginBottom: '8px' } }, EL.ui.button(p.type === 'SW' ? (p.closed ? 'Open the switch' : 'Close the switch') : 'Flip to position ' + (p.pos ? 'a' : 'b'), () => {
            if (p.type === 'SW') setParam(p, 'closed', !p.closed);
            else setParam(p, 'pos', p.pos ? 0 : 1);
            renderInspector();
          }, 'small')));
        }
        if (readOnly && p.type === 'POT') insp.appendChild(sliderField(p, ty.params.find((s) => s.k === 'pos')));
        if (p.type !== 'NOTE') {
          const rows = h('div.ab-live');
          insp.appendChild(rows);
          liveRows.push({ el: rows, fn: () => tipRows({ kind: 'part', id: p.id }) });
        }
        if (!readOnly) {
          const a = acts();
          if (ty.pins.length === 2 || p.type === 'SW2' || p.type === 'XFMR') {
            a.insertBefore(EL.ui.button('Label side', () => edit(() => {
              if (p.labelFlip) delete p.labelFlip;
              else p.labelFlip = true;
            }, { keepSel: true, keepInsp: true }), 'small'), a.lastChild);
          }
          insp.appendChild(a);
        }
        updateLive();
      }
      function renderAbout() {
        const title = presetId && presetId !== 'empty' && AB.getPreset(presetId) ? AB.getPreset(presetId).title : circ.name || (circ.parts.length ? 'Your circuit' : 'A new circuit');
        insp.appendChild(h('h4', h('span.ab-tt', title)));
        if (aboutText) insp.appendChild(h('p.ab-msg', aboutText));
        const list = h('ul.ab-plist');
        insp.appendChild(list);
        liveRows.push({ el: list, problems: true, key: '' });
        if (readOnly) insp.appendChild(h('ul.ab-hints', h('li', 'Click a switch to flip it; hold a push button.'), h('li', 'Hover over a part or a wire to read its voltage and current.')));
        else {
          insp.appendChild(h('ul.ab-hints',
            h('li', h('b', 'Wire: '), 'click a pin, move, click to turn a corner, click a pin or wire to finish.'),
            h('li', h('b', 'Edit: '), 'click a part for its values; R rotates, M mirrors, Delete removes.'),
            h('li', h('b', 'Read: '), 'hover over a part or a wire for its voltage, current and power.')));
        }
        updateLive();
      }
      function updateLive() {
        liveRows.forEach((lr) => {
          if (lr.problems) {
            const key = problems.map((p) => p.level + p.text).join('|');
            if (key === lr.key) return;
            lr.key = key;
            lr.el.innerHTML = '';
            problems.forEach((pr) => {
              const b = h('button', { type: 'button', class: pr.level === 'error' ? 'err' : pr.level === 'note' ? 'note' : '' }, pr.text);
              if (pr.ids.length) b.addEventListener('click', () => selectIds(pr.ids));
              lr.el.appendChild(h('li', b));
            });
            return;
          }
          const data = lr.fn();
          if (!data) return;
          const key = data.rows.map((r) => r.join('=')).join('|');
          if (key === lr.key) return;
          lr.key = key;
          lr.el.innerHTML = '';
          data.rows.forEach(([k, v]) => lr.el.append(h('span', rich(k)), h('b', v)));
        });
      }
      function selectIds(ids) {
        const list = ids.filter((id) => byId(id));
        if (!list.length) return;
        sel = new Set(list);
        wsel = new Set();
        renderInspector();
        syncBar();
        needDraw = true;
      }

      /* ======================================================== status line */
      function updateStatus() {
        problems = run.problems();
        flagged = new Map();
        problems.forEach((pr) => pr.level !== 'note' && pr.ids.forEach((id) => {
          if (flagged.get(id) !== 'error') flagged.set(id, pr.level);
        }));
        let level = 'hint', text = '', ids = [];
        const first = problems.find((p) => p.level === 'error') || problems.find((p) => p.level === 'warn');
        const more = problems.filter((p) => p.level !== 'note').length - 1;
        if (wiring) text = 'Wiring: click to turn a corner, click a pin or a wire to finish, double-click to end here, Esc to cancel.';
        else if (first && first.level === 'error') {
          level = 'error';
          text = first.text;
          ids = first.ids;
        } else if (hintText && Date.now() - hintAt < 7000) text = hintText;
        else if (first) {
          level = 'warn';
          text = first.text + (more > 0 ? ' (and ' + more + ' more: click the grid, then see the list on the right)' : '');
          ids = first.ids;
        } else if (problems.length) text = problems[0].text;
        else if (!run.running) text = 'Paused at t = ' + fmt(run.sim.t, 's') + '. Press Run to carry on, or Step to move time on a little.';
        else if (readOnly) text = 'Click a switch to flip it; hover over a part or a wire to read its voltage and current.';
        else if (sel.size === 1) text = 'Drag to move it, R rotates, M mirrors, Delete removes. Its values are on the right; type them as on real parts (4k7, 100n).';
        else text = 'Click a pin to start a wire. Wires show their voltage by color and the moving marks show the current. Hover over anything to read its values.';
        const key = level + '|' + text;
        if (key === lastStatus) return;
        lastStatus = key;
        status.className = 'ab-status' + (level === 'hint' ? '' : ' ' + level);
        statusIcon.innerHTML = level === 'hint' ? ICON.info : ICON.warn;
        statusText.textContent = text;
        statusBtn.style.display = ids.length ? '' : 'none';
        statusBtn.onclick = () => selectIds(ids);
        needDraw = true;
      }

      /* ======================================================== main loop */
      let uiTick = 0;
      const loop = ctx.loop((dt) => {
        const moving = !!(drag && drag.kind === 'part' && drag.moved);
        let advanced = false;
        if (dt > 0 && !moving) advanced = !!run.frame(dt);
        const anim = !reduced && run.running && run.ok && !run.failure && show.i;
        run.currents(anim && !moving ? dt : 0);
        if (needDraw || advanced || anim || ghost || Date.now() < wheelHint + 100) draw();
        inst.draw();
        const now = performance.now();
        if (now - uiTick > 200 || dt === 0) {
          uiTick = now;
          updateStatus();
          updateLive();
          updateTip(false);
          if (speedSel.options.length && run.speedSetting === 'auto') fillSpeed();
          const st = api.state();
          const es = JSON.stringify(st);
          if (es !== lastEmit) {
            lastEmit = es;
            ctx.emit(st);
          }
        }
      }, { autoplay: false });

      /* ======================================================== API */
      const api = {
        state() {
          const types = {}, kinds = {}, values = {}, v = {}, i = {}, p = {}, switches = {}, pots = {}, info = {}, freq = {};
          circ.parts.forEach((pt) => {
            types[pt.type] = (types[pt.type] || 0) + 1;
            kinds[pt.id] = pt.type;
            if (typeof pt.value === 'number') values[pt.id] = pt.value;
            if (typeof pt.freq === 'number') freq[pt.id] = pt.freq;
            const r = run.read(pt);
            if (r) {
              if (r.v != null) v[pt.id] = sig(z0(r.v, 1e-9));
              if (r.i != null) i[pt.id] = sig(z0(r.i, 1e-12));
              if (r.p != null) p[pt.id] = sig(z0(r.p, 1e-15));
            }
            if (pt.type === 'SW' || pt.type === 'PB') switches[pt.id] = !!pt.closed;
            else if (pt.type === 'SW2') switches[pt.id] = pt.pos ? 1 : 0;
            else if (pt.type === 'POT') pots[pt.id] = pt.pos;
            if (run.ok && /^(NPN|PNP|NMOS|PMOS|NJF|PJF|OPAMP|COMP|NE555|D|LED|ZENER|SCHOTTKY)$/.test(pt.type)) {
              const f = run.info(pt.id);
              const o = {};
              ['region', 'state', 'out', 'latch'].forEach((k) => f[k] != null && (o[k] = f[k]));
              ['vbe', 'vce', 'ic', 'ib', 'vgs', 'vds', 'id', 'vd', 'vout', 'iout'].forEach((k) => typeof f[k] === 'number' && (o[k] = sig(f[k], 4)));
              info[pt.id] = o;
            }
          });
          const nodes = {};
          if (run.ok) run.nl.nodes.forEach((n) => (nodes[n] = sig(z0(run.nodeV(n), 1e-9))));
          const meters = {};
          Object.keys(run.meters).forEach((k) => {
            const m = run.meters[k];
            meters[k] = { value: sig(z0(m.value, 1e-12)), mean: sig(z0(m.mean, 1e-12)), rms: sig(m.rms), steady: m.steady, unit: m.unit };
          });
          const scope = {};
          if (run.ok && run.channels.length) {
            const view = run.scopeView();
            run.channels.forEach((ch, k) => {
              const st = view.stats[k];
              scope[ch.kind === 'v' && ch.key.endsWith(':p') ? ch.label : ch.id] = st ? { vpp: sig(st.vpp, 4), mean: sig(z0(st.mean, 1e-9), 4), rms: sig(st.rms, 4), freq: st.freq ? sig(st.freq, 4) : null, last: sig(z0(st.last, 1e-9), 4) } : null;
            });
          }
          const b = inst.bode();
          return {
            parts: circ.parts.length,
            wires: circ.wires.length,
            types, kinds, values, freq, v, i, p, nodes, meters, scope, switches, pots, info,
            tab: inst.tab,
            tdiv: run.tdiv,
            bode: b ? (b.ok ? { ok: true, source: b.source, probe: b.label, f3db: b.f3.map((f) => sig(f, 4)), peakDb: sig(b.peakDb, 4), peakF: sig(b.peakF, 4) } : { ok: false }) : null,
            ok: run.ok && !run.failure,
            errors: problems.filter((x) => x.level === 'error').map((x) => x.code),
            warnings: problems.filter((x) => x.level === 'warn').map((x) => x.code),
            open: run.nl ? run.nl.open.length : 0,
            running: run.running,
            t: sig(run.ok ? run.sim.t : 0, 4),
            speed: run.speed,
            preset: presetId,
            selected: Array.from(sel),
          };
        },
        set(patch) {
          if (!patch || typeof patch !== 'object') return;
          if (patch.preset != null && patch.preset !== '') loadPreset(String(patch.preset));
          if (patch.circuit != null) {
            const r = loadCircuit(patch.circuit, { preset: patch.preset || null });
            if (!r.ok) EL.ui.toast('Circuit not loaded: ' + r.errors[0], 'bad');
          }
          if (patch.values && typeof patch.values === 'object') {
            Object.keys(patch.values).forEach((id) => {
              const pt = byId(id);
              if (!pt) return;
              const val = patch.values[id];
              const fields = val && typeof val === 'object' ? val : { value: val };
              Object.keys(fields).forEach((k) => {
                const spec = TY[pt.type].params.find((s) => s.k === k);
                if (!spec) return;
                const [clean, problem] = AB.cleanParam(spec, fields[k]);
                if (!problem) setParam(pt, k, clean);
              });
            });
          }
          if (patch.switches && typeof patch.switches === 'object') {
            Object.keys(patch.switches).forEach((id) => {
              const pt = byId(id);
              const on = patch.switches[id];
              if (!pt) return;
              if (pt.type === 'SW') setParam(pt, 'closed', !!on);
              else if (pt.type === 'SW2') setParam(pt, 'pos', on === 1 || on === true || on === 'b' ? 1 : 0);
              else if (pt.type === 'PB') press(pt, !!on);
            });
          }
          if (patch.pots && typeof patch.pots === 'object') {
            Object.keys(patch.pots).forEach((id) => {
              const pt = byId(id);
              const x = Number(patch.pots[id]);
              if (pt && pt.type === 'POT' && isFinite(x)) setParam(pt, 'pos', Math.max(0, Math.min(1, x)));
            });
          }
          if (patch.speed != null) run.setSpeed(patch.speed === 'auto' ? 'auto' : Number(patch.speed));
          if (patch.tdiv != null) {
            run.setScope({ tdiv: patch.tdiv === 'auto' ? 'auto' : Number(patch.tdiv) });
            inst.syncControls();
          }
          if (patch.reset) run.reset();
          if (patch.running != null) run.running = !!patch.running;
          if (patch.tab) inst.setTab(String(patch.tab));
          if (patch.select) selectIds([].concat(patch.select).map(String));
          if (patch.fit) fit();
          needDraw = true;
          lastStatus = '';
          syncBar();
          renderInspector();
          loop.redraw();
        },
        destroy() {},
      };

      /* ======================================================== start */
      let initial = null, note0 = '';
      run.setSpeed(speedParam());
      if (params.circuit) {
        const v = AB.validate(params.circuit);
        if (v.ok) initial = { circuit: v.circuit, preset: null, about: '' };
        else note0 = 'The circuit given to this builder could not be read: ' + v.errors[0];
      } else if (params.preset) {
        if (params.preset === 'empty') initial = { circuit: AB.empty(), preset: 'empty', about: '' };
        else {
          const pr = AB.getPreset(params.preset);
          if (pr) initial = { circuit: pr.circuit, preset: pr.id, about: pr.description };
          else note0 = 'There is no example circuit called “' + String(params.preset).slice(0, 40) + '”.';
        }
      } else if (mainStore) {
        const hand = store.get(KEY_HANDOFF);
        const auto = store.get(KEY_AUTO);
        const av = auto && auto.circuit ? AB.validate(auto.circuit) : null;
        if (hand && hand.circuit) {
          store.set(KEY_HANDOFF, null);
          const hv = AB.validate(hand.circuit);
          if (hv.ok) {
            const pr = hand.preset ? AB.getPreset(String(hand.preset)) : null;
            initial = { circuit: hv.circuit, preset: pr ? pr.id : null, about: pr ? pr.description : '' };
            if (av && av.ok && av.circuit.parts.length) undoStack.push(JSON.stringify(av.circuit));
            note0 = 'Opened the circuit from the page you came from.' + (undoStack.length ? ' Undo brings back your previous work.' : '');
          }
        }
        if (!initial && av && av.ok) {
          const pr = auto.preset ? AB.getPreset(String(auto.preset)) : null;
          initial = { circuit: av.circuit, preset: pr ? pr.id : auto.preset === 'empty' ? 'empty' : null, about: pr ? pr.description : '' };
        }
      }
      if (!initial) {
        const pr = AB.getPreset(AB.STARTER);
        initial = pr ? { circuit: pr.circuit, preset: pr.id, about: pr.description } : { circuit: AB.empty(), preset: 'empty', about: '' };
      }
      buildPalette();
      loadCircuit(initial.circuit, { noUndo: true, preset: initial.preset, about: initial.about });
      if (note0) hint(note0);
      if (reduced) run.running = true;
      syncBar();
      loop.play();
      setTimeout(() => {
        if (!box.isConnected) return;
        layout();
        fit();
        loop.redraw();
      }, 60);
      // for scripted tests: a grid point in canvas px, and a copy of the circuit on the grid
      cv.abPoint = (gx, gy) => ({ x: gx * G * view.z + view.x, y: gy * G * view.z + view.y });
      cv.abCircuit = () => AB.clone(circ);
      return api;
    },
  });
})();
