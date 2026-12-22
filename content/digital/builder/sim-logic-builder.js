/* Sim: logic-builder (tool) — a drag-and-drop logic circuit builder with a live, event-driven
 * simulation (unit gate delay), truth table + minimal SOP, logic-analyzer timing view, undo/redo,
 * presets, named saves, JSON export/import and an API for labs.
 * The circuit format, the simulator and the preset API live in engine.js (EL.builder).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const B = EL.builder;
  const D = EL.draw;
  const K = EL.blocksKit;
  const DL = EL.dlogic;
  const { h, esc } = EL.util;

  const G = 10; // px per grid unit
  const SPEEDS = { slow: 4, normal: 24, fast: 240 }; // gate delays τ per second
  const SPEED_NAMES = [['slow', 'Slow motion'], ['normal', 'Normal'], ['fast', 'Fast']];
  const RATES = [[48, '0.5 Hz'], [24, '1 Hz'], [12, '2 Hz'], [6, '4 Hz']];
  const MAX_TICKS_FRAME = 60, EVENT_CAP = 30000;
  const KEY_AUTO = 'el-builder-autosave', KEY_SAVES = 'el-builder-saves', KEY_HANDOFF = 'el-builder-handoff';
  const PALETTE = [
    ['Inputs', ['SWITCH', 'BUTTON', 'CLOCK', 'CONST']],
    ['Gates', ['AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR', 'NOT', 'BUF']],
    ['Flip-flops', ['DFF', 'JKFF', 'TFF']],
    ['Outputs', ['LED', 'HEX', 'SEG7']],
    ['Other', ['NOTE']],
  ];
  const ID_PREFIX = { SWITCH: 'sw', BUTTON: 'btn', CLOCK: 'clk', CONST: 'k', LED: 'led', HEX: 'hex', SEG7: 'seg', NOTE: 'note', DFF: 'ff', JKFF: 'ff', TFF: 'ff' };
  const HEXSEG = Object.assign({}, K.SEG, { 10: 'abcefg', 11: 'cdefg', 12: 'adef', 13: 'bcdeg', 14: 'adefg', 15: 'aefg' });

  /* ------------------------------------------------------------ style */
  const CSS = `
.lb{display:flex;flex-direction:column;gap:8px;min-width:0}
.lb-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.lb-grp{display:inline-flex;align-items:center;gap:2px;padding:2px;background:var(--panel);border-radius:10px}
.lb-b{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-width:36px;height:36px;padding:0 7px;border:0;border-radius:8px;background:transparent;color:var(--ink-2);font:600 .82rem var(--font-body);cursor:pointer}
.lb-b:hover:not(:disabled){background:var(--bg);color:var(--ink)}
.lb-b:disabled{opacity:.35;cursor:default}
.lb-b .icon{width:19px;height:19px}
.lb-b[aria-pressed=true]{background:var(--bg);color:var(--cat);box-shadow:0 1px 3px rgba(0,0,0,.12)}
.lb-b.lb-run{color:var(--cat)}
.lb-sel{height:34px;border:0;border-radius:8px;background:transparent;color:var(--ink);font:600 .82rem var(--font-body);padding:0 4px;max-width:190px;cursor:pointer}
.lb-sel:hover{background:var(--bg)}
.lb-main{display:flex;gap:8px;min-width:0;align-items:stretch}
.lb-pal{flex:0 0 128px;display:flex;flex-direction:column;gap:3px;overflow-y:auto;overscroll-behavior:contain;padding:2px 4px 2px 0;touch-action:pan-y}
.lb-pal h5{margin:6px 0 1px;font:700 .68rem var(--font-body);color:var(--muted);text-transform:uppercase;letter-spacing:.05em}
.lb-pal h5:first-child{margin-top:0}
.lb-pal::-webkit-scrollbar{width:8px;height:8px}
.lb-pal::-webkit-scrollbar-thumb{background:var(--muted);background:color-mix(in srgb,var(--muted) 55%,transparent);border-radius:4px}
.lb-pal::-webkit-scrollbar-thumb:hover{background:var(--muted)}
@supports not selector(::-webkit-scrollbar){.lb-pal{scrollbar-width:thin;scrollbar-color:var(--muted) transparent}}
.lb.lb-wide .lb-pal{flex-basis:252px;display:grid;grid-template-columns:1fr 1fr;gap:3px 4px;align-content:start}
.lb.lb-wide .lb-pal h5{grid-column:1 / -1}
.lb.lb-mid .lb-pal{flex-basis:158px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;align-content:start}
.lb.lb-mid .lb-pal h5{display:none}
.lb.lb-mid .lb-pal .lb-sep{display:block;grid-column:1 / -1;height:1px;background:var(--line);margin:1px 0}
.lb.lb-mid .lb-pb{flex-direction:column;justify-content:center;gap:0;min-width:0;min-height:40px;padding:1px;font-size:.66rem;text-align:center}
.lb.lb-mid .lb-pb svg{width:30px;height:19px}
.lb-pb{display:flex;align-items:center;gap:7px;min-height:32px;padding:2px 8px 2px 4px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink);font:600 .8rem var(--font-body);cursor:grab;text-align:left;user-select:none;-webkit-user-select:none;touch-action:pan-y}
.lb-pb:hover{border-color:var(--cat);background:var(--panel)}
.lb-pb:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.lb-pb svg{flex:none;width:32px;height:20px;color:var(--ink-2)}
.lb-cv{flex:1 1 auto;min-width:0;position:relative}
.lb-cv canvas{display:block;width:100%;border-radius:10px;border:1px solid var(--line);background:var(--c-sim-bg);outline:none}
.lb-cv canvas:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.lb-panels{display:grid;grid-template-columns:minmax(240px,310px) minmax(0,1fr);gap:10px;align-items:start}
.lb-panels.one{grid-template-columns:minmax(0,1fr)}
.lb-card{background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:10px 12px;min-width:0}
.lb-card h4{margin:0 0 8px;font:700 .74rem var(--font-body);color:var(--muted);text-transform:uppercase;letter-spacing:.05em;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.lb-card h4 .lb-tt{font:700 .95rem var(--font-head);color:var(--ink);text-transform:none;letter-spacing:0}
.lb-f{display:flex;flex-direction:column;gap:3px;margin:0 0 8px;font-size:.8rem;font-weight:600;color:var(--ink-2)}
.lb-f input[type=text],.lb-f textarea,.lb-f select{font:500 15px var(--font-mono);color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:8px;min-height:34px;padding:4px 8px;width:100%;box-sizing:border-box}
.lb-f textarea{font:500 14px var(--font-body);min-height:70px;resize:vertical}
.lb-f input:focus,.lb-f textarea:focus,.lb-f select:focus{outline:2px solid var(--accent);outline-offset:0;border-color:var(--accent)}
.lb-conn{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 8px;align-items:center;font:600 .8rem var(--font-mono);color:var(--ink-2);margin-bottom:8px}
.lb-conn select{font:500 .84rem var(--font-mono);color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:7px;min-height:32px;padding:0 4px;min-width:0;width:100%}
.lb-acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.lb-hints{margin:0;padding-left:1.1em;font-size:.84rem;color:var(--ink-2);display:grid;gap:4px}
.lb-hints b{color:var(--ink)}
.lb-small{font-size:.8rem;color:var(--muted);margin:6px 0 0}
.lb-tabs{display:inline-flex;gap:2px;padding:2px;background:var(--panel);border-radius:8px}
.lb-tabs button{border:0;background:transparent;color:var(--ink-2);font:600 .8rem var(--font-body);padding:0 10px;min-height:30px;border-radius:6px;cursor:pointer;text-transform:none;letter-spacing:0}
.lb-tabs button[aria-pressed=true]{background:var(--bg);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.12)}
.lb-ttw{max-height:380px;overflow:auto;border:1px solid var(--line);border-radius:8px}
.lb-ttw .dl-tt th{position:sticky;top:0;background:var(--bg)}
.lb-ttw .dl-tt td.x{color:var(--warn);font-weight:700}
.lb-ttw .dl-tt th.sep,.lb-ttw .dl-tt td.sep{border-left:1px solid var(--line)}
.lb-sop{display:grid;gap:4px;margin-top:8px;font:500 .95rem var(--font-mono);color:var(--ink)}
.lb-sop .k{color:var(--muted);font:600 .78rem var(--font-body)}
.lb-ov{text-decoration:overline;text-decoration-thickness:1.5px}
.lb-sop sub,.lb-ttw sub,.lb-conn sub{font-size:.72em}
.lb-trace{border-collapse:collapse;font:600 .9rem var(--font-mono);margin-top:4px}
.lb-trace th{font:600 .74rem var(--font-body);color:var(--muted);padding:2px 6px;text-align:center}
.lb-trace td{padding:2px 6px;text-align:center;border-top:1px solid var(--line)}
.lb-trace td.n{text-align:left;color:var(--ink);font-weight:700}
.lb-trace td.one{color:var(--good)}
.lb-tw canvas{display:block;width:100%}
.lb-msg{font-size:.86rem;color:var(--ink-2);margin:0}
.lb-dlg{display:grid;gap:14px}
.lb-dlg h3{margin:0 0 6px;font:700 .9rem var(--font-head)}
.lb-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.lb-row input[type=text]{flex:1 1 160px;min-height:40px;border:1px solid var(--line);border-radius:9px;padding:0 10px;font:500 15px var(--font-body);color:var(--ink);background:var(--bg)}
.lb-saves{list-style:none;margin:0;padding:0;display:grid;gap:6px;max-height:220px;overflow:auto}
.lb-saves li{display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid var(--line);border-radius:9px}
.lb-saves li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.88rem}
.lb-saves li small{color:var(--muted)}
.lb-dlg textarea{width:100%;box-sizing:border-box;min-height:110px;font:500 13px var(--font-mono);border:1px solid var(--line);border-radius:9px;padding:8px;color:var(--ink);background:var(--bg)}
.lb-err{color:var(--bad);font-size:.85rem;margin:6px 0 0;white-space:pre-line}
.lb-ok{color:var(--good);font-size:.85rem;margin:6px 0 0;white-space:pre-line}
.lb.lb-narrow .lb-main{flex-direction:column}
.lb.lb-narrow .lb-pal{flex:none;flex-direction:row;overflow-x:auto;overflow-y:hidden;padding:2px 0 4px;gap:4px;touch-action:pan-x;max-height:none!important}
.lb.lb-narrow .lb-pal h5{display:none}
.lb.lb-narrow .lb-pb{flex:none;flex-direction:column;justify-content:center;gap:1px;min-width:60px;min-height:50px;padding:3px 4px;font-size:.7rem;text-align:center;touch-action:pan-x}
.lb.lb-narrow .lb-pal .lb-sep{flex:none;width:1px;background:var(--line);margin:4px 2px}
.lb-pal .lb-sep{display:none}
.lb.lb-narrow.lb-wrap .lb-pal{flex-wrap:wrap;overflow:visible;padding:2px 0}
.lb.lb-narrow.lb-wrap .lb-pb{min-width:50px;min-height:44px;padding:2px 3px;font-size:.66rem}
.lb.lb-narrow .lb-panels{grid-template-columns:minmax(0,1fr)}
.lb.lb-narrow .lb-sel{max-width:150px}
`;
  function css() {
    DL.css();
    if (document.getElementById('lb-style')) return;
    const s = document.createElement('style');
    s.id = 'lb-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ------------------------------------------------------------ icons */
  const svg = (inner, vb = '0 0 24 24') => '<svg class="icon" viewBox="' + vb + '" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
  const ICON = {
    undo: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
    redo: svg('<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>'),
    rotate: svg('<path d="M20 12a8 8 0 1 1-2.6-5.9L20 8.5"/><path d="M20 3.5v5h-5"/>'),
    zin: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6M11 8v6"/>'),
    zout: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6"/>'),
    fit: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><rect x="9" y="9" width="6" height="6" rx="1"/>'),
    folder: svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
    file: svg('<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>'),
    trash: EL.icon('trash'),
    copy: EL.icon('copy'),
    play: EL.icon('play'),
    pause: EL.icon('pause'),
    step: EL.icon('step'),
    reset: EL.icon('reset'),
    ext: EL.icon('external'),
  };
  const P = (inner) => '<svg viewBox="0 0 32 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
  const T = (x, y, s, txt) => '<text x="' + x + '" y="' + y + '" font-size="' + s + '" font-family="sans-serif" font-weight="700" fill="currentColor" stroke="none" text-anchor="middle">' + txt + '</text>';
  const ANDB = 'M8 3h7a7 7 0 0 1 0 14H8z', ORB = 'M7 3c6 0 10 2 14 7-4 5-8 7-14 7 3-4 3-10 0-14z';
  const PICON = {
    SWITCH: P('<rect x="3" y="5" width="19" height="10" rx="5"/><circle cx="17" cy="10" r="3" fill="currentColor"/><path d="M22 10h8"/>'),
    BUTTON: P('<circle cx="13" cy="10" r="7"/><circle cx="13" cy="10" r="3.5" fill="currentColor"/><path d="M20 10h10"/>'),
    CLOCK: P('<path d="M2 15h5V5h6v10h6V5h6v10h5"/>'),
    CONST: P('<rect x="5" y="2" width="15" height="16" rx="2"/>' + T(12.5, 14.5, 11, '1') + '<path d="M20 10h10"/>'),
    AND: P('<path d="' + ANDB + '"/><path d="M2 7h6M2 13h6M22 10h8"/>'),
    NAND: P('<path d="' + ANDB + '"/><circle cx="24" cy="10" r="2"/><path d="M2 7h6M2 13h6M26 10h4"/>'),
    OR: P('<path d="' + ORB + '"/><path d="M2 7h7M2 13h7M21 10h9"/>'),
    NOR: P('<path d="' + ORB + '"/><circle cx="23" cy="10" r="2"/><path d="M2 7h7M2 13h7M25 10h5"/>'),
    XOR: P('<path d="' + ORB + '"/><path d="M4 3c3 4 3 10 0 14M2 7h6M2 13h6M21 10h9"/>'),
    XNOR: P('<path d="' + ORB + '"/><path d="M4 3c3 4 3 10 0 14M2 7h6M2 13h6M25 10h5"/><circle cx="23" cy="10" r="2"/>'),
    NOT: P('<path d="M8 3l11 7-11 7z"/><circle cx="21" cy="10" r="2"/><path d="M2 10h6M23 10h7"/>'),
    BUF: P('<path d="M8 3l12 7-12 7z"/><path d="M2 10h6M20 10h10"/>'),
    DFF: P('<rect x="8" y="1.5" width="16" height="17" rx="2"/>' + T(16, 13.5, 9, 'D') + '<path d="M2 6h6M2 14h6M24 6h6"/>'),
    JKFF: P('<rect x="8" y="1.5" width="16" height="17" rx="2"/>' + T(16, 13.5, 8, 'JK') + '<path d="M2 5h6M2 15h6M24 6h6"/>'),
    TFF: P('<rect x="8" y="1.5" width="16" height="17" rx="2"/>' + T(16, 13.5, 9, 'T') + '<path d="M2 6h6M2 14h6M24 6h6"/>'),
    LED: P('<path d="M2 10h7"/><circle cx="15" cy="10" r="6"/><path d="M22 4l3-2M23 9l4-1"/>'),
    HEX: P('<rect x="8" y="1" width="16" height="18" rx="2"/>' + T(16, 14.5, 11, 'F') + '<path d="M2 5h6M2 9h6M2 13h6"/>'),
    SEG7: P('<rect x="9" y="1" width="14" height="18" rx="2"/><path d="M13 4h6M13 10h6M13 16h6M12.5 4.5v5M19.5 4.5v5M12.5 10.5v5M19.5 10.5v5" stroke-width="1.4"/>'),
    NOTE: P('<path d="M6 2h16l4 4v12H6z"/><path d="M10 8h11M10 12h9"/>'),
  };

  /* ------------------------------------------------------------ label formatting */
  /** Display form of a signal name: D0 → D_{0}, Cin → C_{in}; '~' (overbar) and explicit _{…} kept. */
  function fmtLabel(s) {
    s = String(s || '');
    const bar = s[0] === '~' ? '~' : '';
    let b = bar ? s.slice(1) : s;
    if (!/[_^]/.test(b)) {
      let m = b.match(/^([A-Za-z]{1,3})(\d{1,2})$/);
      if (m) b = m[1] + '_{' + m[2] + '}';
      else if ((m = b.match(/^([A-Z])(in|out)$/))) b = m[1] + '_{' + m[2] + '}';
    }
    return bar + b;
  }
  /** The same as HTML (sub, overline). */
  function labelHtml(s) {
    const f = fmtLabel(s);
    const bar = f[0] === '~';
    let body = esc(bar ? f.slice(1) : f).replace(/_\{([^}]*)\}/g, '<sub>$1</sub>').replace(/_(.)/g, '<sub>$1</sub>').replace(/\^\{([^}]*)\}/g, '<sup>$1</sup>');
    if (bar) {
      const i = body.indexOf('<');
      body = i < 0 ? '<span class="lb-ov">' + body + '</span>' : '<span class="lb-ov">' + body.slice(0, i) + '</span>' + body.slice(i);
    }
    return body;
  }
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

  EL.sim('logic-builder', {
    title: 'Logic circuit builder',
    kind: 'tool',
    category: 'digital',
    subcategory: 'logic',
    description: 'Build any logic circuit by dragging switches, gates, flip-flops, clocks and displays onto a grid and wiring them up. It simulates live with real gate delays and shows the truth table, the minimal SOP and a logic-analyzer timing view.',
    howto:
      '**Build**\n\n' +
      '* **Add parts:** drag them from the palette onto the grid, or click one and it appears in the view.\n' +
      '* **Wire:** drag from an output pin (right side of a part) to an input pin (left side), or click one pin and then the other. An output may feed many inputs; an input takes one wire, so a new wire replaces the old one. Drag a wire’s end off an input to move or delete it.\n' +
      '* **Edit:** click a part to select it; its settings appear under the drawing (label, number of inputs, clock rate, asynchronous reset, which signal drives each input). **Shift**-click or Shift-drag selects several and **Ctrl+A** selects everything. **R** rotates, **Delete** removes, **Ctrl+D** duplicates, **Ctrl+Z / Ctrl+Y** undo and redo, arrow keys nudge, **Esc** cancels.\n' +
      '* **View:** drag the empty grid to pan; zoom with the buttons, with Ctrl + wheel (or the wheel once you have clicked the drawing) or with two fingers. *Fit* (or the **F** key) shows the whole circuit.\n\n' +
      '**Simulate**\n\n' +
      '* Click a **switch** to flip it; hold a **push button**. Wires show the logic level: green for 1, gray for 0, dashed for an unknown value (an input with no wire, and whatever it feeds), and orange where a signal never settles.\n' +
      '* Every gate and flip-flop has a delay of one **gate delay τ**. Choose *Slow motion* to watch changes travel through the circuit, so you can see glitches, a latch settling, or a ring oscillator chasing its own tail. Flip-flops act on the **rising** clock edge; the clock buttons pause, single-step and reset the circuit.\n' +
      '* **Truth table:** for circuits without memory (up to six inputs) every input combination is tried and the minimal sum of products is shown for up to four inputs. Inputs are ordered by name; numbered names go from the highest number down (D3 D2 D1 D0), so the first column is the most significant bit. Click a row to set the switches.\n' +
      '* **Timing:** a logic-analyzer view of the clock, the inputs and the LEDs.\n\n' +
      '**Keep your work**\n\n' +
      '* Your circuit is kept in this browser automatically. *Circuits* saves named copies, exports a JSON file to share and imports one (or pasted JSON). *Presets* loads ready-made circuits: adders, a multiplexer, a decoder, a majority voter, latches, counters, a ring oscillator and a sequence detector.',
    defaults: { preset: '', circuit: null, palette: null, readOnly: false, height: 0, panels: ['truth', 'timing'], speed: '' },
    create(root, params, ctx) {
      css();
      const readOnly = !!params.readOnly;
      const onPage = !!root.closest('.sim-page');
      const mainStore = onPage && !params.preset && !params.circuit;
      const reduced = EL.settings.get('motion') === 'reduced';
      let panelsWanted = params.panels;
      if (typeof panelsWanted === 'string') panelsWanted = panelsWanted.split(/[\s,]+/);
      if (!Array.isArray(panelsWanted)) panelsWanted = panelsWanted === false ? [] : ['truth', 'timing'];
      panelsWanted = panelsWanted.map((s) => String(s).toLowerCase()).filter((s) => s === 'truth' || s === 'timing');
      let allow = null;
      if (params.palette) {
        const list = Array.isArray(params.palette) ? params.palette : String(params.palette).split(/[\s,]+/);
        allow = new Set(list.map(B.normType).filter(Boolean));
      }

      /* ======================================================== state */
      let circ = B.clone(B.STARTER);
      let sim = null;
      let routes = [], dots = [], routeMap = new Map(), routeDirty = true;
      let sel = new Set();
      let selWire = null; // 'from>to'
      let pend = null; // {id, pin, io}
      let drag = null;
      let hover = null;
      let ghost = null; // palette drag ghost {type, sx, sy}
      let view = { z: 1, x: 40, y: 30 };
      let undoStack = [], redoStack = [];
      let presetId = null;
      let speed = SPEEDS[params.speed] ? params.speed : reduced ? 'fast' : 'normal';
      let acc = 0;
      let needDraw = true;
      let structKey = '';
      let cache = { key: null, an: null, trKey: null, tr: null };
      let tab = null; // analysis tab chosen by the learner
      let wheelHint = 0;
      let lastEmit = '';
      let overload = false;
      let dirtyPanels = true;
      let hintText = '';

      /* ======================================================== DOM */
      const box = h('div.lb');
      root.appendChild(box);
      const bar = h('div.lb-bar', { role: 'toolbar', 'aria-label': 'Circuit builder tools' });
      const main = h('div.lb-main');
      const pal = h('div.lb-pal', { role: 'group', 'aria-label': 'Parts palette' });
      const cvHost = h('div.lb-cv');
      main.append(pal, cvHost);
      const panels = h('div.lb-panels');
      box.append(bar, main, panels);
      if (readOnly) pal.style.display = 'none';

      const canvasH = (w) => {
        if (params.height) return Math.max(220, Number(params.height) || 480);
        if (box.closest('.sim-maxed')) return Math.max(360, window.innerHeight - 330);
        return w < 420 ? 400 : w < 640 ? 440 : w < 900 ? 500 : 560;
      };
      const c = ctx.canvas({ parent: cvHost, height: canvasH });
      const cv = c.cv;
      cv.tabIndex = 0;
      cv.setAttribute('role', 'application');
      cv.setAttribute('aria-label', 'Circuit drawing. Arrow keys move the selection, Delete removes it, R rotates, Ctrl+Z undoes.');
      const g = c.g;
      c.onResize(() => {
        pal.style.maxHeight = c.H + 'px';
        needDraw = true;
      });
      pal.style.maxHeight = c.H + 'px';
      // Palette layouts by builder width, none of which scrolls on a desktop: from WIDE two columns of named
      // parts beside the drawing; from 640 three columns of compact tiles; from 460 a strip above the drawing
      // that wraps onto more rows; narrower (phones) one row that scrolls sideways.
      const WIDE = 1100;
      const layout = () => {
        const w = box.clientWidth || root.clientWidth || 800;
        const nar = w < 640;
        if (nar !== box.classList.contains('lb-narrow')) {
          box.classList.toggle('lb-narrow', nar);
          pal.style.maxHeight = nar ? '' : c.H + 'px';
        }
        box.classList.toggle('lb-wrap', nar && w >= 460);
        box.classList.toggle('lb-mid', !nar && w < WIDE);
        box.classList.toggle('lb-wide', !readOnly && w >= WIDE);
      };
      const ro = 'ResizeObserver' in window ? new ResizeObserver(layout) : null;
      if (ro) {
        ro.observe(box);
        ctx.onCleanup(() => ro.disconnect());
      }
      layout();

      /* ---------------------------------------------- inspector + analysis cards */
      const insp = h('div.lb-card.lb-insp', { 'aria-live': 'polite' });
      const ana = h('div.lb-card.lb-ana');
      if (!readOnly) panels.appendChild(insp);
      if (panelsWanted.length) panels.appendChild(ana);
      if (readOnly || !panelsWanted.length) panels.classList.add('one');
      if (!panels.children.length) panels.style.display = 'none';
      const anaHead = h('h4');
      const tabs = h('div.lb-tabs', { role: 'group', 'aria-label': 'Analysis view' });
      const ttHost = h('div.lb-ttwrap');
      const twHost = h('div.lb-tw');
      ana.append(anaHead, ttHost, twHost);
      const tabBtns = {};
      [['truth', 'Truth table'], ['timing', 'Timing']].forEach(([k, l]) => {
        if (!panelsWanted.includes(k)) return;
        const b = h('button', { type: 'button', 'data-value': k, 'aria-pressed': 'false' }, l);
        b.addEventListener('click', () => {
          tab = k;
          syncTabs();
        });
        tabBtns[k] = b;
        tabs.appendChild(b);
      });
      const anaTitle = h('span.lb-tt', 'Analysis');
      anaHead.append(anaTitle);
      if (panelsWanted.length > 1) anaHead.append(tabs);
      const tw = panelsWanted.includes('timing') ? ctx.canvas({ parent: twHost, height: () => timingHeight() }) : null;

      /* ======================================================== helpers */
      const byId = (id) => circ.parts.find((p) => p.id === id) || null;
      const isSel = (id) => sel.has(id);
      const partName = (p) => {
        if (p.label) return p.label;
        const same = circ.parts.filter((q) => q.type === p.type);
        return B.TYPES[p.type].short + (same.length > 1 ? ' ' + (same.indexOf(p) + 1) : '');
      };
      const pinName = (p, q) => {
        const outs = B.TYPES[p.type].pins(p).filter((x) => x.io === q.io);
        if (outs.length < 2) return partName(p);
        const l = q.label || q.name;
        return partName(p) + '.' + (l === '~Q' ? 'Q̄' : l || q.name);
      };
      const wireKey = (w) => w.from + '>' + w.to;
      const toWorld = (p) => ({ x: (p.x - view.x) / view.z, y: (p.y - view.y) / view.z });
      const toScreen = (x, y) => ({ x: x * view.z + view.x, y: y * view.z + view.y });
      // test hook: page coordinates of a part's pin (or its center), for scripted pointer tests
      cv.lbPoint = (id, pin) => {
        const p = byId(id);
        if (!p) return null;
        let gx, gy;
        if (pin) {
          const q = B.pinOf(p, pin);
          if (!q) return null;
          gx = q.x;
          gy = q.y;
        } else {
          const b = B.body(p);
          gx = (b.x0 + b.x1) / 2;
          gy = (b.y0 + b.y1) / 2;
        }
        const s = toScreen(gx * G, gy * G);
        const r = cv.getBoundingClientRect();
        return { x: r.left + s.x, y: r.top + s.y };
      };
      cv.lbParts = () => circ.parts.map((p) => ({ id: p.id, type: p.type, label: p.label || '' }));
      const snapshot = () => JSON.stringify(circ);
      const usedLabels = () => new Set(circ.parts.map((p) => p.label).filter(Boolean));
      const newId = (type) => {
        const pre = ID_PREFIX[type] || 'g';
        const ids = new Set(circ.parts.map((p) => p.id));
        let i = 1;
        while (ids.has(pre + i)) i++;
        return pre + i;
      };
      const levelColor = (v, osc) => {
        const t = ctx.theme();
        return osc ? t.warn : v === 1 ? t.high : v === 0 ? t.low : t.muted;
      };
      function computeStructKey() {
        return JSON.stringify([circ.parts.map((p) => [p.id, p.type, p.inputs || 0, p.reset ? 1 : 0, p.type === 'CONST' ? p.value : 0, p.label || '', p.period || 0]), circ.wires.map(wireKey)]);
      }

      /* ======================================================== structural changes */
      function structural() {
        sim.rebuild(circ);
        structKey = computeStructKey();
        routeDirty = true;
        dirtyPanels = true;
        needDraw = true;
        sel = new Set(Array.from(sel).filter((id) => byId(id)));
        if (selWire && !circ.wires.some((w) => wireKey(w) === selWire)) selWire = null;
        if (pend && !byId(pend.id)) pend = null;
        autosave();
        renderInspector();
        syncBar();
      }
      /** Run fn as one undoable edit. */
      function edit(fn, o = {}) {
        const before = o.before || snapshot();
        fn();
        if (snapshot() === before) return;
        undoStack.push(before);
        if (undoStack.length > 120) undoStack.shift();
        redoStack = [];
        if (o.layoutOnly) {
          routeDirty = true;
          needDraw = true;
          autosave();
          renderInspector();
          syncBar();
        } else structural();
      }
      function restore(str) {
        const vals = Object.create(null); // no prototype: an imported part may be called "constructor"
        circ.parts.forEach((p) => p.type === 'SWITCH' && (vals[p.id] = p.value));
        circ = JSON.parse(str);
        circ.parts.forEach((p) => p.type === 'SWITCH' && p.id in vals && (p.value = vals[p.id]));
        structural();
      }
      function undo() {
        if (!undoStack.length) return;
        redoStack.push(snapshot());
        restore(undoStack.pop());
        hint('Undone.');
      }
      function redo() {
        if (!redoStack.length) return;
        undoStack.push(snapshot());
        restore(redoStack.pop());
      }
      /** Replace the whole circuit (preset, import, saved copy). Undoable. */
      function loadCircuit(c, o = {}) {
        const v = B.validate(c);
        if (!v.ok) return v;
        const before = snapshot();
        circ = v.circuit;
        if (o.undoable !== false && before !== snapshot()) {
          undoStack.push(before);
          redoStack = [];
        }
        sel = new Set();
        selWire = null;
        pend = null;
        drag = null;
        // a loaded circuit starts clean: a new simulator (flip-flops at 0, no signal history,
        // t = 0) instead of carrying states over from parts of the old circuit with the same ids
        sim = B.createSim(circ, { running: !reduced });
        acc = 0;
        cache.trKey = null;
        structural();
        fit();
        return v;
      }

      /* ======================================================== autosave */
      let saveTimer = 0;
      function autosave() {
        if (!mainStore) return;
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => store.set(KEY_AUTO, { v: 1, circuit: circ, preset: presetId, saved: Date.now() }), 400);
      }
      ctx.onCleanup(() => {
        clearTimeout(saveTimer);
        if (mainStore) store.set(KEY_AUTO, { v: 1, circuit: circ, preset: presetId, saved: Date.now() });
      });

      /* ======================================================== routing */
      function reroute(fast) {
        const r = B.route(circ, fast && routeMap.size ? { prev: routeMap } : null);
        routes = r;
        routeMap = new Map(r.map((x) => [wireKey(x.w), x]));
        dots = B.junctions(r);
        routeDirty = false;
      }

      /* ======================================================== drawing */
      function withRot(p, fn) {
        const [w, hh] = B.TYPES[p.type].size(p);
        const r = p.rot | 0;
        g.save();
        g.translate(p.x * G, p.y * G);
        if (r === 1) {
          g.translate(hh * G, 0);
          g.rotate(Math.PI / 2);
        } else if (r === 2) {
          g.translate(w * G, hh * G);
          g.rotate(Math.PI);
        } else if (r === 3) {
          g.translate(0, w * G);
          g.rotate(-Math.PI / 2);
        }
        fn();
        g.restore();
      }
      const W2 = (p, lx, ly) => B.xform(p, lx, ly).map((v) => v * G);
      function sideLabel(p, lx, ly, dir, text, o = {}) {
        const [x, y] = W2(p, lx, ly);
        const d = B.rotDir(dir, p.rot | 0);
        let align = 'center', baseline = 'middle';
        if (d[0] < 0) align = 'right';
        else if (d[0] > 0) align = 'left';
        else if (d[1] < 0) baseline = 'bottom';
        else baseline = 'top';
        return K.lbl(g, fmtLabel(text), x, y, Object.assign({ align, baseline, size: 14, bold: true, color: ctx.theme().ink }, o));
      }
      /** Line in the color of a logic level. */
      function lvLine(x0, y0, x1, y1, v, osc) {
        g.save();
        g.strokeStyle = levelColor(v, osc);
        g.lineWidth = v === 1 ? 3 : 2.4;
        g.lineCap = 'round';
        if (v == null && !osc) g.setLineDash([4, 3]);
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.stroke();
        g.restore();
      }
      const outV = (p, name) => sim.value(p.id, name);
      const outOsc = (p, name) => sim.netOsc(p.id + '.' + name);
      const inV = (p, name) => sim.inValue(p.id, name);
      // what a display shows: in slow motion, the level that the wire's moving front has delivered
      const shownV = (p, name) => {
        if (speed !== 'slow') return inV(p, name);
        const n = sim.inNet(p.id, name);
        const w = n && circ.wires.find((x) => x.to === p.id + '.' + name);
        const r = w && routeMap.get(wireKey(w));
        if (!r) return inV(p, name);
        let longest = 0;
        routes.forEach((q) => q.net === r.net && (longest = Math.max(longest, D.pathLength(q.pts))));
        const lag = longest ? D.pathLength(r.pts) / longest : 0;
        return K.at(n.H, sim.t + acc - lag);
      };
      const inOsc = (p, name) => {
        const n = sim.inNet(p.id, name);
        return n ? sim.netOsc(n.key) : false;
      };
      function bodyStyle(p, o) {
        const t = ctx.theme();
        const s = isSel(p.id) && !o.ghost;
        return { fill: s ? K.rgba(t.accent, t.dark ? 0.22 : 0.1) : t.panel, stroke: s ? t.accent : t.ink };
      }
      function box2(x, y, w, hh, r, st, lw = 2) {
        g.save();
        D.roundRect(g, x, y, w, hh, r);
        g.fillStyle = st.fill;
        g.fill();
        g.strokeStyle = st.stroke;
        g.lineWidth = lw;
        g.stroke();
        g.restore();
      }

      function drawPart(p, o = {}) {
        const t = ctx.theme();
        const TY = B.TYPES[p.type];
        const st = bodyStyle(p, o);
        const kind = TY.kind;
        if (kind === 'gate') {
          const n = p.type === 'NOT' || p.type === 'BUF' ? 1 : p.inputs || 2;
          const hh = n === 1 ? 40 : (n + 1) * 20;
          const bw = n === 1 ? 40 : 60;
          const osc = !o.ghost && outOsc(p, 'out');
          withRot(p, () => {
            const pp = K.pins(p.type, G, 0, bw, hh, n);
            for (let i = 0; i < n; i++) {
              const y = n === 1 ? 20 : 20 * (i + 1);
              lvLine(0, y, pp.ins[i][0] + 1, y, o.ghost ? 0 : inV(p, 'in' + i), !o.ghost && inOsc(p, 'in' + i));
            }
            lvLine(pp.out[0], pp.out[1], bw + 20, pp.out[1], o.ghost ? 0 : outV(p, 'out'), osc);
            g.save();
            if (osc) {
              g.shadowColor = t.warn;
              g.shadowBlur = 12;
            }
            D.gate(g, p.type, G, 0, bw, hh, { inputs: n, fill: st.fill, color: osc && !isSel(p.id) ? t.warn : st.stroke });
            g.restore();
          });
          if (p.label) sideLabel(p, 4, -0.6, [0, -1], p.label, { size: 11, color: t.muted });
          return;
        }
        if (p.type === 'SWITCH' || p.type === 'BUTTON' || p.type === 'CLOCK' || p.type === 'CONST') {
          const v = o.ghost ? (p.type === 'CONST' ? 1 : 0) : outV(p, 'out');
          const bw = p.type === 'CONST' ? 30 : 40;
          withRot(p, () => {
            lvLine(bw, 20, bw + 10, 20, v, false);
            box2(1, 1, bw - 2, 38, 7, { fill: st.fill, stroke: isSel(p.id) && !o.ghost ? t.accent : t.line }, isSel(p.id) && !o.ghost ? 2 : 1.5);
            if (p.type === 'SWITCH') {
              g.save();
              D.roundRect(g, 6, 12, 28, 16, 8);
              g.fillStyle = v === 1 ? t.high : t.dark ? '#2a3346' : '#d5dae3';
              g.fill();
              g.fillStyle = '#fff';
              g.shadowColor = 'rgba(0,0,0,.35)';
              g.shadowBlur = 3;
              g.beginPath();
              g.arc(v === 1 ? 26 : 14, 20, 6, 0, Math.PI * 2);
              g.fill();
              g.restore();
            } else if (p.type === 'BUTTON') {
              g.save();
              g.beginPath();
              g.arc(20, 20, 12, 0, Math.PI * 2);
              g.fillStyle = v === 1 ? t.high : t.dark ? '#2a3346' : '#e7eaf0';
              if (v === 1) {
                g.shadowColor = t.high;
                g.shadowBlur = 12;
              }
              g.fill();
              g.shadowBlur = 0;
              g.strokeStyle = t.line;
              g.lineWidth = 1.5;
              g.stroke();
              g.beginPath();
              g.arc(20, 20, 6.5, 0, Math.PI * 2);
              g.strokeStyle = v === 1 ? '#fff' : t.muted;
              g.stroke();
              g.restore();
            } else if (p.type === 'CLOCK') {
              g.save();
              g.strokeStyle = levelColor(v);
              g.lineWidth = 2.2;
              g.lineJoin = 'round';
              g.beginPath();
              g.moveTo(6, 27);
              g.lineTo(12, 27);
              g.lineTo(12, 13);
              g.lineTo(20, 13);
              g.lineTo(20, 27);
              g.lineTo(28, 27);
              g.lineTo(28, 13);
              g.lineTo(34, 13);
              g.stroke();
              g.restore();
            }
          });
          if (p.type === 'CONST') {
            const [x, y] = W2(p, 1.5, 2);
            D.label(g, String(p.value ? 1 : 0), x, y + 1, { align: 'center', size: 18, bold: true, mono: true, color: levelColor(v) });
          } else {
            sideLabel(p, -0.6, 2, [-1, 0], p.label || '');
            if (p.type === 'CLOCK') {
              const r = RATES.find((x) => x[0] === p.period);
              sideLabel(p, 2, 4.4, [0, 1], r ? r[1] : (p.period || 24) + ' τ', { size: 10, bold: false, color: t.muted });
            }
          }
          return;
        }
        if (p.type === 'LED') {
          const v = o.ghost ? 0 : shownV(p, 'in');
          const osc = !o.ghost && inOsc(p, 'in');
          withRot(p, () => {
            lvLine(0, 20, 14, 20, v, osc);
            if (isSel(p.id) && !o.ghost) {
              g.save();
              g.strokeStyle = t.accent;
              g.lineWidth = 2;
              g.beginPath();
              g.arc(25, 20, 16, 0, Math.PI * 2);
              g.stroke();
              g.restore();
            }
            if (v == null && !osc) {
              g.save();
              g.setLineDash([3, 3]);
              g.strokeStyle = t.muted;
              g.lineWidth = 1.6;
              g.beginPath();
              g.arc(25, 20, 11, 0, Math.PI * 2);
              g.stroke();
              g.restore();
            } else D.led(g, 25, 20, 11, v === 1, osc ? t.warn : t.high);
          });
          sideLabel(p, 4.3, 2, [1, 0], p.label || '');
          return;
        }
        if (kind === 'ff') {
          const pins = B.TYPES[p.type].pins(p);
          withRot(p, () => {
            pins.forEach((q) => {
              const x0 = q.x * G, y0 = q.y * G;
              const x1 = q.dir[0] ? x0 - q.dir[0] * G : x0, y1 = q.dir[1] ? y0 - q.dir[1] * G : y0;
              const v = o.ghost ? 0 : q.io === 'in' ? inV(p, q.name) : outV(p, q.name);
              const osc = !o.ghost && (q.io === 'in' ? inOsc(p, q.name) : outOsc(p, q.name));
              lvLine(x0, y0, x1, y1, v, osc);
            });
            box2(10, 0, 60, 80, 5, st);
            const ck = pins.find((q) => q.name === 'CLK');
            g.save();
            g.strokeStyle = st.stroke;
            g.lineWidth = 1.8;
            g.beginPath();
            g.moveTo(10, ck.y * G - 7);
            g.lineTo(19, ck.y * G);
            g.lineTo(10, ck.y * G + 7);
            g.stroke();
            g.restore();
          });
          pins.forEach((q) => {
            if (!q.label) return;
            const inward = [-q.dir[0], -q.dir[1]];
            const off = q.io === 'out' ? 1.7 : 1.6;
            sideLabel(p, q.x + inward[0] * off, q.y + inward[1] * (q.name === 'R' ? 1.9 : off), q.dir.map((d) => -d), q.label, { size: 12, color: t.ink });
          });
          if (p.label) sideLabel(p, 4, -0.5, [0, -1], p.label, { size: 11, color: t.muted });
          return;
        }
        if (p.type === 'HEX' || p.type === 'SEG7') {
          const pins = B.TYPES[p.type].pins(p);
          const [w, hh] = B.TYPES[p.type].size(p);
          withRot(p, () => {
            pins.forEach((q) => lvLine(0, q.y * G, G, q.y * G, o.ghost ? 0 : inV(p, q.name), !o.ghost && inOsc(p, q.name)));
            box2(G, 0, (w - 1) * G, hh * G, 6, { fill: t.dark ? '#0b1220' : '#1d2433', stroke: isSel(p.id) && !o.ghost ? t.accent : t.line }, isSel(p.id) && !o.ghost ? 2.2 : 1.5);
          });
          pins.forEach((q) => sideLabel(p, q.x + 1.5, q.y, [1, 0], q.label, { size: 10, color: '#9aa3b2', bold: true }));
          let lit = '';
          if (!o.ghost) {
            if (p.type === 'HEX') {
              const b = ['b3', 'b2', 'b1', 'b0'].map((n) => shownV(p, n));
              lit = b.includes(null) ? 'g' : HEXSEG[b.reduce((a, x) => a * 2 + x, 0)];
            } else lit = 'abcdefg'.split('').filter((s) => shownV(p, s) === 1).join('');
          } else lit = p.type === 'HEX' ? HEXSEG[10] : '';
          const dh = p.type === 'HEX' ? 54 : 92;
          const [cx, cy] = W2(p, p.type === 'HEX' ? 5.3 : 6.3, hh / 2);
          const unknown = p.type === 'HEX' && lit === 'g' && !o.ghost;
          K.seg7(g, cx - dh * 0.3, cy - dh / 2, dh, lit, { color: unknown ? t.muted : '#ff5a4f', off: 'rgba(255,255,255,.07)', glow: 10 });
          if (p.label) sideLabel(p, w / 2 + 0.5, -0.5, [0, -1], p.label, { size: 11, color: t.muted });
          return;
        }
        if (p.type === 'NOTE') {
          const [w, hh] = B.TYPES.NOTE.size(p);
          g.save();
          D.roundRect(g, p.x * G, p.y * G, w * G, hh * G, 6);
          g.fillStyle = K.rgba(t.warn, t.dark ? 0.13 : 0.1);
          g.fill();
          g.strokeStyle = isSel(p.id) && !o.ghost ? t.accent : K.rgba(t.warn, 0.55);
          g.lineWidth = isSel(p.id) && !o.ghost ? 2 : 1;
          g.stroke();
          g.fillStyle = t.ink;
          g.font = '12.5px ' + t.font;
          g.textBaseline = 'middle';
          B.noteLines(p).forEach((s, k) => g.fillText(s, p.x * G + 8, p.y * G + (1.5 + 2 * k) * G));
          g.restore();
        }
      }

      function drawWires() {
        const t = ctx.theme();
        const slow = speed === 'slow';
        const now = sim.t + acc;
        const order = routes.slice().sort((a, b) => (sim.value(...split(a.net)) === 1 ? 1 : 0) - (sim.value(...split(b.net)) === 1 ? 1 : 0));
        const lens = {};
        if (slow) routes.forEach((r) => (lens[r.net] = Math.max(lens[r.net] || 0, D.pathLength(r.pts) * G)));
        order.forEach((r) => {
          const pts = r.pts.map(([x, y]) => [x * G, y * G]);
          const net = sim.net(r.net);
          if (!net) return;
          const osc = sim.netOsc(r.net);
          const k = wireKey(r.w);
          if (k === selWire) K.halo(g, pts, { color: t.accent, width: 12 });
          if (hover && hover.kind === 'wire' && hover.key === k && k !== selWire) K.halo(g, pts, { color: t.accent, width: 9 });
          if (osc) K.wire(g, pts, 1, { color: t.warn });
          else if (net.v == null) K.wire(g, pts, null, { dash: [5, 4] });
          else if (slow) K.wireH(g, pts, net.H, now, lens[r.net] || 1, { front: true });
          else K.wire(g, pts, net.v);
        });
        dots.forEach((d) => {
          const net = sim.net(d.net);
          D.dot(g, d.x * G, d.y * G, 4, levelColor(net ? net.v : null, sim.netOsc(d.net)));
        });
      }
      const split = (key) => [key.slice(0, key.lastIndexOf('.')), key.slice(key.lastIndexOf('.') + 1)];

      function wiringFrom() {
        if (drag && drag.kind === 'wire' && drag.moved) return drag.from;
        return pend;
      }
      function compatible(a, b) {
        if (!a || !b) return false;
        return a.io !== b.io;
      }
      function drawPins() {
        const t = ctx.theme();
        const wf = wiringFrom();
        const connected = new Set();
        circ.wires.forEach((w) => {
          connected.add(w.to);
          connected.add(w.from);
        });
        circ.parts.forEach((p) => {
          B.pins(p).forEach((q) => {
            const key = p.id + '.' + q.name;
            const x = q.x * G, y = q.y * G;
            const hov = hover && hover.kind === 'pin' && hover.id === p.id && hover.pin === q.name;
            if (wf && !readOnly && compatible(wf, { io: q.io }) && !(wf.id === p.id && wf.pin === q.name)) {
              g.save();
              g.fillStyle = K.rgba(t.accent, hov ? 0.4 : 0.16);
              g.strokeStyle = t.accent;
              g.lineWidth = hov ? 2.4 : 1.4;
              g.beginPath();
              g.arc(x, y, hov ? 8 : 6, 0, Math.PI * 2);
              g.fill();
              g.stroke();
              g.restore();
              return;
            }
            if (wf && wf.id === p.id && wf.pin === q.name) {
              g.save();
              g.fillStyle = t.accent;
              g.beginPath();
              g.arc(x, y, 6, 0, Math.PI * 2);
              g.fill();
              g.restore();
              return;
            }
            if (hov && !readOnly) {
              g.save();
              g.strokeStyle = t.accent;
              g.lineWidth = 2;
              g.beginPath();
              g.arc(x, y, 7, 0, Math.PI * 2);
              g.stroke();
              g.restore();
            }
            if (!connected.has(key)) {
              g.save();
              g.fillStyle = t.simBg;
              g.strokeStyle = q.io === 'in' ? t.muted : levelColor(sim.value(p.id, q.name));
              g.lineWidth = 1.6;
              g.beginPath();
              g.arc(x, y, 3.2, 0, Math.PI * 2);
              g.fill();
              g.stroke();
              g.restore();
            }
          });
        });
      }
      /** Preview of a wire being drawn. */
      function drawRubber() {
        const t = ctx.theme();
        const wf = wiringFrom();
        if (!wf || readOnly) return;
        const p = byId(wf.id);
        if (!p) return;
        const q = B.pinOf(p, wf.pin);
        let target = null;
        if (hover && hover.kind === 'pin' && compatible(wf, hover)) {
          const hp = B.pinOf(byId(hover.id), hover.pin);
          target = [hp.x * G, hp.y * G];
        } else if (drag && drag.kind === 'wire') target = [drag.cur.x, drag.cur.y];
        else if (hover && hover.w) target = [hover.w.x, hover.w.y];
        if (!target) return;
        const a = [q.x * G, q.y * G];
        const a1 = [a[0] + q.dir[0] * G, a[1] + q.dir[1] * G];
        const mx = q.dir[0] ? (a1[0] + target[0]) / 2 : a1[0];
        const pts = q.dir[0] ? [a, a1, [mx, a1[1]], [mx, target[1]], target] : [a, a1, [a1[0], target[1]], target];
        D.wire(g, pts, { color: t.accent, width: 2.2, dash: [6, 4] });
      }
      function selBox(p) {
        const t = ctx.theme();
        const b = B.bbox(p);
        g.save();
        g.strokeStyle = K.rgba(t.accent, 0.7);
        g.setLineDash([5, 4]);
        g.lineWidth = 1.2;
        D.roundRect(g, b.x * G - 5, b.y * G - 5, b.w * G + 10, b.h * G + 10, 6);
        g.stroke();
        g.restore();
      }
      function drawGrid() {
        const t = ctx.theme();
        const step = view.z < 0.45 ? 40 : 20;
        const x0 = Math.floor(-view.x / view.z / step) * step, y0 = Math.floor(-view.y / view.z / step) * step;
        const x1 = (c.W - view.x) / view.z, y1 = (c.H - view.y) / view.z;
        g.save();
        g.fillStyle = K.rgba(t.muted, t.dark ? 0.35 : 0.3);
        const s = 1.6 / view.z;
        g.beginPath();
        for (let x = x0; x <= x1; x += step) for (let y = y0; y <= y1; y += step) g.rect(x - s / 2, y - s / 2, s, s);
        g.fill();
        g.restore();
      }

      function draw() {
        needDraw = false;
        if (routeDirty) reroute(drag && drag.kind === 'move');
        const t = ctx.theme();
        c.clear();
        const dpr = c.dpr;
        g.setTransform(dpr * view.z, 0, 0, dpr * view.z, dpr * view.x, dpr * view.y);
        drawGrid();
        circ.parts.forEach((p) => p.type === 'NOTE' && drawPart(p));
        drawWires();
        circ.parts.forEach((p) => p.type !== 'NOTE' && drawPart(p));
        drawPins();
        drawRubber();
        if (!readOnly) sel.forEach((id) => byId(id) && selBox(byId(id)));
        if (drag && drag.kind === 'band') {
          const x = Math.min(drag.a.x, drag.b.x), y = Math.min(drag.a.y, drag.b.y);
          g.save();
          g.fillStyle = K.rgba(t.accent, 0.08);
          g.strokeStyle = t.accent;
          g.setLineDash([5, 4]);
          g.lineWidth = 1.2 / view.z;
          g.fillRect(x, y, Math.abs(drag.b.x - drag.a.x), Math.abs(drag.b.y - drag.a.y));
          g.strokeRect(x, y, Math.abs(drag.b.x - drag.a.x), Math.abs(drag.b.y - drag.a.y));
          g.restore();
        }
        if (ghost && ghost.inside) {
          g.save();
          g.globalAlpha = 0.55;
          drawPart(ghost.part, { ghost: true });
          g.restore();
        }
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawHud();
      }
      function drawHud() {
        const t = ctx.theme();
        const osc = sim.oscillating();
        let x = 10;
        const y = 16;
        const tag = (txt, col) => (x += K.tag(g, txt, x, y, col, { size: 11 }) + 6);
        if (osc) tag('Oscillating', t.warn);
        else if (!sim.idle()) tag('Changing…', t.accent);
        else tag('Settled', t.good);
        if (sim.hasClock()) tag(sim.running ? 'Clock running' : 'Clock paused', sim.running ? t.digital : t.muted);
        if (overload) tag('Too busy: slowed down', t.bad);
        D.label(g, 't = ' + sim.t + ' τ', c.W - 10, c.H - 12, { align: 'right', size: 10.5, mono: true, color: t.muted });
        if (!circ.parts.length) {
          const nar = c.W < 500;
          D.label(g, readOnly ? 'Nothing to show.' : nar ? 'Click a part above to add it' : 'Drag parts here from the palette', c.W / 2, c.H / 2 - 12, { align: 'center', size: 15, bold: true, color: t.muted });
          if (!readOnly) D.label(g, 'or load a ready-made circuit from Presets', c.W / 2, c.H / 2 + 12, { align: 'center', size: 13, color: t.muted });
        }
        if (Date.now() < wheelHint) {
          const msg = 'Click the drawing first (or hold Ctrl) to zoom with the wheel';
          g.save();
          g.font = '600 12px ' + t.font;
          const w = g.measureText(msg).width + 20;
          D.roundRect(g, c.W / 2 - w / 2, c.H - 48, w, 28, 8);
          g.fillStyle = K.rgba(t.ink, 0.82);
          g.fill();
          g.restore();
          D.label(g, msg, c.W / 2, c.H - 34, { align: 'center', size: 12, bold: true, color: t.simBg });
        }
      }

      /* ======================================================== hit testing */
      function partRect(p) {
        const b = B.body(p);
        let r = { x0: b.x0 * G, y0: b.y0 * G, x1: b.x1 * G, y1: b.y1 * G };
        if (p.type === 'NOTE' || p.type === 'HEX' || p.type === 'SEG7' || B.TYPES[p.type].kind === 'ff' || B.TYPES[p.type].kind === 'gate') return r;
        // include the label beside switches, clocks and LEDs
        if (p.label) {
          const lw = 9 * fmtLabel(p.label).replace(/[_{}~]/g, '').length + 10;
          const isOut = p.type === 'LED';
          const [lx, ly] = W2(p, isOut ? 4.3 : -0.6, 2);
          const d = B.rotDir(isOut ? [1, 0] : [-1, 0], p.rot | 0);
          let lr;
          if (d[0] < 0) lr = { x0: lx - lw, y0: ly - 10, x1: lx, y1: ly + 10 };
          else if (d[0] > 0) lr = { x0: lx, y0: ly - 10, x1: lx + lw, y1: ly + 10 };
          else if (d[1] < 0) lr = { x0: lx - lw / 2, y0: ly - 20, x1: lx + lw / 2, y1: ly };
          else lr = { x0: lx - lw / 2, y0: ly, x1: lx + lw / 2, y1: ly + 20 };
          r = { x0: Math.min(r.x0, lr.x0), y0: Math.min(r.y0, lr.y0), x1: Math.max(r.x1, lr.x1), y1: Math.max(r.y1, lr.y1) };
        }
        return r;
      }
      function distSeg(px, py, x0, y0, x1, y1) {
        const dx = x1 - x0, dy = y1 - y0;
        const L2 = dx * dx + dy * dy;
        const f = L2 ? Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / L2)) : 0;
        return Math.hypot(px - (x0 + f * dx), py - (y0 + f * dy));
      }
      function hitTest(w, touch) {
        const z = view.z;
        const pr = (touch ? 17 : 9) / z;
        let pinHit = null;
        let partHit = null;
        for (let i = circ.parts.length - 1; i >= 0; i--) {
          const p = circ.parts[i];
          B.pins(p).forEach((q) => {
            const d = Math.hypot(q.x * G - w.x, q.y * G - w.y);
            if (d <= pr && (!pinHit || d < pinHit.d)) pinHit = { kind: 'pin', id: p.id, pin: q.name, io: q.io, d };
          });
          if (!partHit) {
            const r = partRect(p);
            const pad = touch ? 4 / z : 1;
            if (w.x >= r.x0 - pad && w.x <= r.x1 + pad && w.y >= r.y0 - pad && w.y <= r.y1 + pad) partHit = { kind: 'part', id: p.id };
          }
        }
        if (pinHit && (!partHit || pinHit.d <= Math.max(7, 9 / z) || byId(partHit.id).type === 'NOTE')) return pinHit;
        if (partHit) return partHit;
        const wr = (touch ? 11 : 6) / z;
        let best = null;
        routes.forEach((r) => {
          for (let i = 1; i < r.pts.length; i++) {
            const d = distSeg(w.x, w.y, r.pts[i - 1][0] * G, r.pts[i - 1][1] * G, r.pts[i][0] * G, r.pts[i][1] * G);
            if (d <= wr && (!best || d < best.d)) best = { kind: 'wire', key: wireKey(r.w), d };
          }
        });
        return best;
      }

      /* ======================================================== editing operations */
      function freeSpot(type, cx, cy) {
        const probe = { type, x: 0, y: 0, inputs: 2 };
        const [w, hh] = B.TYPES[type].size(probe);
        const x0 = Math.round(cx - w / 2), y0 = Math.round(cy - hh / 2);
        const boxes = circ.parts.map((p) => B.bbox(p));
        const clear = (x, y) => boxes.every((b) => x + w + 2 <= b.x || x >= b.x + b.w + 2 || y + hh + 2 <= b.y || y >= b.y + b.h + 2);
        // first down the same column, then in widening circles
        const vis = toWorld({ x: 0, y: c.H - 20 });
        for (let k = 0; k < 12; k++) {
          const y = y0 + k * 2;
          if (y * G > vis.y - hh * G) break;
          if (clear(x0, y)) return [x0, y];
        }
        for (let r = 0; r < 30; r++) {
          for (let k = 0; k < Math.max(1, r * 8); k++) {
            const a = (k / Math.max(1, r * 8)) * Math.PI * 2;
            const x = Math.round(x0 + Math.cos(a) * r * 3), y = Math.round(y0 + Math.sin(a) * r * 3);
            if (clear(x, y)) return [x, y];
          }
        }
        return [x0, y0];
      }
      function makePart(type) {
        const p = { id: newId(type), type, x: 0, y: 0 };
        if (B.GATES.includes(type)) p.inputs = 2;
        if (type === 'SWITCH' || type === 'CONST') p.value = type === 'CONST' ? 1 : 0;
        if (type === 'CLOCK') p.period = 24;
        if (type === 'NOTE') p.text = 'Select this note and edit\nits text under the drawing.';
        const TY = B.TYPES[type];
        if (TY.labelled && !TY.optLabel) p.label = B.freeLabel(type, usedLabels());
        return p;
      }
      function addPart(type, at) {
        if (readOnly) return;
        if (circ.parts.length >= B.MAX_PARTS) {
          EL.ui.toast('The circuit already has ' + B.MAX_PARTS + ' parts — that is the limit.', 'bad');
          return;
        }
        const p = makePart(type);
        let x, y;
        if (at) {
          const [w, hh] = B.TYPES[type].size(p);
          x = Math.round(at.x / G - w / 2);
          y = Math.round(at.y / G - hh / 2);
        } else {
          // signal flow from left to right: inputs in the left part of the view, outputs in the right
          const grp = B.TYPES[type].group;
          const fx = grp === 'inputs' ? 0.2 : grp === 'outputs' ? 0.8 : 0.5;
          const cw = toWorld({ x: c.W * fx, y: c.H * 0.32 });
          [x, y] = freeSpot(type, cw.x / G, cw.y / G);
        }
        p.x = x;
        p.y = y;
        edit(() => circ.parts.push(p));
        sel = new Set([p.id]);
        selWire = null;
        pend = null;
        renderInspector();
        hint(B.TYPES[type].kind === 'gate' ? 'Added ' + (/^[AOX]/.test(type) ? 'an ' : 'a ') + B.TYPES[type].title.replace(/^Buffer/, 'buffer') + '. Now wire it: drag from a pin to another pin (or click one, then the other).' : 'Added: ' + B.TYPES[type].title + '.');
        needDraw = true;
        return p;
      }
      function deleteSelection() {
        if (readOnly) return;
        if (selWire) {
          const k = selWire;
          edit(() => (circ.wires = circ.wires.filter((w) => wireKey(w) !== k)));
          selWire = null;
          hint('Wire deleted.');
          return;
        }
        if (!sel.size) return;
        const ids = new Set(sel);
        edit(() => {
          circ.parts = circ.parts.filter((p) => !ids.has(p.id));
          circ.wires = circ.wires.filter((w) => !ids.has(split(w.from)[0]) && !ids.has(split(w.to)[0]));
        });
        sel = new Set();
        renderInspector();
        hint(ids.size > 1 ? ids.size + ' parts deleted.' : 'Part deleted.');
      }
      /** Drop wires that end on pins a part no longer has (after changing its inputs or reset). */
      function pruneWires() {
        const valid = new Set();
        circ.parts.forEach((p) => B.TYPES[p.type].pins(p).forEach((q) => valid.add(p.id + '.' + q.name)));
        circ.wires = circ.wires.filter((w) => valid.has(w.from) && valid.has(w.to));
      }
      function rotateSelection() {
        if (readOnly || !sel.size) return;
        edit(() => sel.forEach((id) => {
          const p = byId(id);
          if (!p || p.type === 'NOTE') return;
          const b0 = B.bbox(p);
          const cx = b0.x + b0.w / 2, cy = b0.y + b0.h / 2;
          p.rot = ((p.rot | 0) + 1) % 4;
          if (!p.rot) delete p.rot;
          const b1 = B.bbox(p);
          p.x = Math.round(cx - b1.w / 2);
          p.y = Math.round(cy - b1.h / 2);
        }), { layoutOnly: true });
      }
      function duplicateSelection() {
        if (readOnly || !sel.size) return;
        if (circ.parts.length + sel.size > B.MAX_PARTS) return EL.ui.toast('That would exceed the part limit.', 'bad');
        const map = Object.create(null);
        const added = [];
        edit(() => {
          const used = usedLabels();
          Array.from(sel).forEach((id) => {
            const p = byId(id);
            if (!p) return;
            const q = JSON.parse(JSON.stringify(p));
            q.id = newId(p.type);
            q.x += 4;
            q.y += 4;
            if (q.label) {
              q.label = B.freeLabel(q.type, used);
              if (B.TYPES[q.type].optLabel) delete q.label;
              else used.add(q.label);
            }
            map[id] = q.id;
            circ.parts.push(q);
            added.push(q.id);
          });
          // copy the wires inside the selection
          circ.wires.slice().forEach((w) => {
            const [fa, fp] = split(w.from), [ta, tp] = split(w.to);
            if (map[fa] && map[ta]) circ.wires.push({ from: map[fa] + '.' + fp, to: map[ta] + '.' + tp });
          });
        });
        sel = new Set(added);
        renderInspector();
      }
      function connect(a, b, before) {
        const out = a.io === 'out' ? a : b, inp = a.io === 'out' ? b : a;
        const from = out.id + '.' + out.pin, to = inp.id + '.' + inp.pin;
        if (circ.wires.some((w) => w.from === from && w.to === to)) return;
        if (circ.wires.length >= 1200) return EL.ui.toast('Too many wires.', 'bad');
        edit(() => {
          circ.wires = circ.wires.filter((w) => w.to !== to);
          circ.wires.push({ from, to });
        }, { before: before || null });
        hint('Connected ' + pinName(byId(out.id), B.pinOf(byId(out.id), out.pin)) + ' → ' + pinName(byId(inp.id), B.pinOf(byId(inp.id), inp.pin)) + '.');
      }
      function toggleSwitch(p) {
        sim.setSource(p.id, p.value ? 0 : 1);
        autosave();
        kickSim();
        if (isSel(p.id)) renderInspector(); // its "Position" control shows the new value
      }
      function setButton(p, v) {
        sim.setSource(p.id, v);
        kickSim();
      }
      function kickSim() {
        needDraw = true;
        if (speed === 'fast' && reduced) {
          sim.settle();
        }
      }
      /** Set switches by label, then settle at once (used by the truth table and the API). */
      function setInputs(map, settle) {
        Object.keys(map || {}).forEach((l) => {
          const p = circ.parts.find((q) => (q.type === 'SWITCH' || q.type === 'BUTTON') && q.label === l);
          if (p) sim.setSource(p.id, map[l] ? 1 : 0);
        });
        if (settle) sim.settle();
        autosave();
        needDraw = true;
        if (sel.size === 1 && (byId(Array.from(sel)[0]) || {}).type === 'SWITCH') renderInspector();
      }

      /* ======================================================== view */
      function zoomAt(sx, sy, f) {
        const z = Math.max(0.25, Math.min(3, view.z * f));
        const wx = (sx - view.x) / view.z, wy = (sy - view.y) / view.z;
        view.z = z;
        view.x = sx - wx * z;
        view.y = sy - wy * z;
        needDraw = true;
      }
      function fit() {
        if (!circ.parts.length) {
          view = { z: 1, x: 40, y: 30 };
          needDraw = true;
          return;
        }
        if (routeDirty) reroute(false);
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        circ.parts.forEach((p) => {
          const r = partRect(p);
          const b = B.bbox(p);
          x0 = Math.min(x0, r.x0, b.x * G);
          y0 = Math.min(y0, r.y0, b.y * G - 14);
          x1 = Math.max(x1, r.x1, (b.x + b.w) * G);
          y1 = Math.max(y1, r.y1, (b.y + b.h) * G + 8);
        });
        routes.forEach((r) => r.pts.forEach(([x, y]) => {
          x0 = Math.min(x0, x * G);
          x1 = Math.max(x1, x * G);
          y0 = Math.min(y0, y * G);
          y1 = Math.max(y1, y * G);
        }));
        const m = 24, top = 30;
        const z = Math.max(0.25, Math.min(1.5, (c.W - 2 * m) / Math.max(40, x1 - x0), (c.H - top - m) / Math.max(40, y1 - y0)));
        view.z = z;
        view.x = (c.W - (x1 - x0) * z) / 2 - x0 * z;
        view.y = top + (c.H - top - m - (y1 - y0) * z) / 2 - y0 * z;
        needDraw = true;
      }

      /* ======================================================== pointer input */
      const ptrs = new Map();
      let pinch = null;
      let down = null;
      function setHover(hh) {
        const k = (x) => (x ? x.kind + (x.id || '') + (x.pin || '') + (x.key || '') : '');
        if (k(hh) !== k(hover)) needDraw = true;
        hover = hh;
        if (pend || (drag && drag.kind === 'wire')) needDraw = true;
        let cur = 'grab';
        if (hh) {
          if (hh.kind === 'pin') cur = readOnly ? 'grab' : 'crosshair';
          else if (hh.kind === 'part') {
            const p = byId(hh.id);
            cur = p && (p.type === 'SWITCH' || p.type === 'BUTTON') ? 'pointer' : readOnly ? 'default' : 'move';
          } else if (hh.kind === 'wire') cur = readOnly ? 'grab' : 'pointer';
        }
        if (drag && drag.kind === 'pan' && drag.moved) cur = 'grabbing';
        if (cv.style.cursor !== cur) cv.style.cursor = cur;
      }
      cv.addEventListener('pointerdown', (e) => {
        if (e.button > 0 && e.pointerType === 'mouse') return;
        try {
          cv.focus({ preventScroll: true });
        } catch (er) { /* old browsers */ }
        const p = c.pos(e);
        ptrs.set(e.pointerId, p);
        try {
          cv.setPointerCapture(e.pointerId);
        } catch (er) { /* ignore */ }
        if (ptrs.size === 2) {
          endDrag(true);
          const [a, b] = Array.from(ptrs.values());
          pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, m0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, v0: Object.assign({}, view) };
          return;
        }
        if (ptrs.size > 2) return;
        const touch = e.pointerType !== 'mouse';
        const w = toWorld(p);
        const hit = hitTest(w, touch);
        const mod = e.shiftKey || e.ctrlKey || e.metaKey;
        down = { p, w, hit, touch };
        if (pend) {
          if (hit && hit.kind === 'pin' && compatible(pend, hit)) {
            drag = { kind: 'tapPin', hit, moved: false };
            return;
          }
          if (!(hit && hit.kind === 'pin')) {
            pend = null;
            needDraw = true;
          }
        }
        if (readOnly) {
          const part = hit && hit.kind === 'part' ? byId(hit.id) : null;
          if (part && part.type === 'BUTTON') {
            setButton(part, 1);
            drag = { kind: 'press', id: part.id, moved: false };
          } else if (part && part.type === 'SWITCH') drag = { kind: 'tapSwitch', id: part.id, moved: false, p0: p, v0: Object.assign({}, view) };
          else drag = { kind: 'pan', p0: p, v0: Object.assign({}, view), moved: false, empty: true };
          return;
        }
        if (hit && hit.kind === 'pin') {
          const existing = hit.io === 'in' ? circ.wires.find((x) => x.to === hit.id + '.' + hit.pin) : null;
          drag = { kind: 'wire', from: { id: hit.id, pin: hit.pin, io: hit.io }, start: hit, cur: w, moved: false, existing, before: snapshot() };
        } else if (hit && hit.kind === 'part') {
          const part = byId(hit.id);
          if (mod) {
            if (sel.has(part.id)) sel.delete(part.id);
            else sel.add(part.id);
          } else if (!sel.has(part.id)) sel = new Set([part.id]);
          selWire = null;
          if (part.type === 'BUTTON') setButton(part, 1);
          const orig = {};
          sel.forEach((id) => {
            const q = byId(id);
            if (q) orig[id] = [q.x, q.y];
          });
          drag = { kind: 'move', id: part.id, orig, start: w, moved: false, before: snapshot(), mod };
          renderInspector();
        } else if (hit && hit.kind === 'wire') {
          selWire = hit.key;
          sel = new Set();
          drag = { kind: 'pan', p0: p, v0: Object.assign({}, view), moved: false };
          renderInspector();
        } else if (mod && !touch) {
          drag = { kind: 'band', a: w, b: w, moved: false };
        } else {
          drag = { kind: 'pan', p0: p, v0: Object.assign({}, view), moved: false, empty: true };
        }
        needDraw = true;
      });
      cv.addEventListener('pointermove', (e) => {
        const p = c.pos(e);
        if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, p);
        if (pinch && ptrs.size >= 2) {
          const [a, b] = Array.from(ptrs.values());
          const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
          const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          const z = Math.max(0.25, Math.min(3, (pinch.v0.z * d) / pinch.d0));
          const wx = (pinch.m0.x - pinch.v0.x) / pinch.v0.z, wy = (pinch.m0.y - pinch.v0.y) / pinch.v0.z;
          view = { z, x: m.x - wx * z, y: m.y - wy * z };
          needDraw = true;
          return;
        }
        const w = toWorld(p);
        if (!drag) {
          if (e.pointerType === 'mouse') {
            const hh = hitTest(w, false);
            setHover(hh ? Object.assign(hh, { w }) : { kind: 'none', w });
          }
          return;
        }
        const dist = Math.hypot(p.x - down.p.x, p.y - down.p.y);
        if (!drag.moved && dist > (down.touch ? 8 : 4)) {
          drag.moved = true;
          if (drag.kind === 'move') {
            const part = byId(drag.id);
            if (part && part.type === 'BUTTON') setButton(part, 0);
          }
          if (drag.kind === 'wire' && drag.existing) {
            // pick up the loose end of the wire that fed this input
            const ex = drag.existing;
            circ.wires = circ.wires.filter((x) => x !== ex);
            const [fa, fp] = split(ex.from);
            drag.from = { id: fa, pin: fp, io: 'out' };
            drag.detached = true;
            structural();
          }
        }
        if (!drag.moved) return;
        if (drag.kind === 'move') {
          const dx = Math.round((w.x - drag.start.x) / G), dy = Math.round((w.y - drag.start.y) / G);
          let changed = false;
          Object.keys(drag.orig).forEach((id) => {
            const q = byId(id);
            if (!q) return;
            const nx = drag.orig[id][0] + dx, ny = drag.orig[id][1] + dy;
            if (q.x !== nx || q.y !== ny) {
              q.x = nx;
              q.y = ny;
              changed = true;
            }
          });
          if (changed) {
            routeDirty = true;
            needDraw = true;
          }
        } else if (drag.kind === 'wire') {
          drag.cur = w;
          const hh = hitTest(w, down.touch);
          setHover(hh && hh.kind === 'pin' ? hh : { kind: 'none', w });
          needDraw = true;
        } else if (drag.kind === 'pan' || drag.kind === 'tapSwitch') {
          view.x = drag.v0.x + (p.x - drag.p0.x);
          view.y = drag.v0.y + (p.y - drag.p0.y);
          if (drag.kind === 'pan') setHover(hover);
          needDraw = true;
        } else if (drag.kind === 'band') {
          drag.b = w;
          needDraw = true;
        }
      });
      function endDrag(cancel) {
        if (!drag) return;
        const d = drag;
        drag = null;
        if (d.kind === 'move') {
          const part = byId(d.id);
          if (part && part.type === 'BUTTON') setButton(part, 0);
          if (d.moved) {
            if (snapshot() !== d.before) {
              undoStack.push(d.before);
              redoStack = [];
              autosave();
            }
            routeDirty = true;
            reroute(false);
            renderInspector();
            syncBar();
          } else if (!cancel && part && part.type === 'SWITCH' && !d.mod) toggleSwitch(part);
        } else if (d.kind === 'press') setButton(byId(d.id), 0);
        else if (d.kind === 'wire') {
          if (cancel) return;
          if (d.moved) {
            const hh = hover && hover.kind === 'pin' ? hover : null;
            // (d.before is the circuit before the drag: moving a wire end to another pin is one undo step)
            if (hh && compatible(d.from, hh) && !(hh.id === d.from.id && hh.pin === d.from.pin)) connect(d.from, hh, d.before);
            else if (d.detached) {
              // the picked-up wire was dropped on nothing: it is deleted (one undo step)
              undoStack.push(d.before);
              redoStack = [];
              autosave();
              hint('Wire removed.');
            }
          } else {
            pend = d.from;
            hint(d.from.io === 'out' ? 'Now tap or click the **input** pin this signal should drive (Esc cancels).' : 'Now tap or click the **output** pin that should drive this input (Esc cancels).');
          }
        } else if (d.kind === 'tapPin') {
          if (!cancel) {
            connect(pend, d.hit);
            pend = null;
          }
        } else if (d.kind === 'tapSwitch') {
          if (!d.moved && !cancel) toggleSwitch(byId(d.id));
        } else if (d.kind === 'pan') {
          if (!d.moved && d.empty && !cancel) {
            sel = new Set();
            selWire = null;
            renderInspector();
          }
        } else if (d.kind === 'band') {
          const x0 = Math.min(d.a.x, d.b.x), x1 = Math.max(d.a.x, d.b.x), y0 = Math.min(d.a.y, d.b.y), y1 = Math.max(d.a.y, d.b.y);
          circ.parts.forEach((p) => {
            const r = partRect(p);
            if (r.x0 < x1 && r.x1 > x0 && r.y0 < y1 && r.y1 > y0) sel.add(p.id);
          });
          selWire = null;
          renderInspector();
        }
        needDraw = true;
        syncBar();
      }
      cv.addEventListener('pointerup', (e) => {
        ptrs.delete(e.pointerId);
        if (pinch) {
          if (ptrs.size < 2) pinch = null;
          return;
        }
        if (drag && drag.kind === 'wire' && drag.moved) {
          const hh = hitTest(toWorld(c.pos(e)), down && down.touch);
          hover = hh && hh.kind === 'pin' ? hh : null;
        }
        endDrag(false);
        if (e.pointerType !== 'mouse') hover = null;
      });
      cv.addEventListener('pointercancel', (e) => {
        ptrs.delete(e.pointerId);
        if (ptrs.size < 2) pinch = null;
        endDrag(true);
      });
      cv.addEventListener('pointerleave', () => {
        if (!drag && hover) {
          hover = null;
          needDraw = true;
        }
      });
      cv.addEventListener('contextmenu', (e) => e.preventDefault());
      cv.addEventListener('wheel', (e) => {
        if (!(e.ctrlKey || e.metaKey || document.activeElement === cv)) {
          wheelHint = Date.now() + 1600;
          needDraw = true;
          return;
        }
        e.preventDefault();
        const p = c.pos(e);
        const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
        zoomAt(p.x, p.y, Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0018)));
      }, { passive: false });
      cv.addEventListener('dblclick', (e) => {
        if (readOnly) return;
        const hit = hitTest(toWorld(c.pos(e)), false);
        if (hit && hit.kind === 'part') {
          const f = insp.querySelector('input[type=text],textarea');
          if (f) f.focus();
        }
      });

      /* ======================================================== keyboard */
      box.addEventListener('keydown', (e) => {
        const tag = (e.target && e.target.tagName) || '';
        if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
        const k = e.key;
        const mod = e.ctrlKey || e.metaKey;
        let done = true;
        if (mod && (k === 'z' || k === 'Z')) e.shiftKey ? redo() : undo();
        else if (mod && (k === 'y' || k === 'Y')) redo();
        else if (mod && (k === 'd' || k === 'D')) duplicateSelection();
        else if (mod && (k === 'a' || k === 'A') && !readOnly) {
          sel = new Set(circ.parts.map((p) => p.id));
          renderInspector();
        } else if ((k === 'Delete' || k === 'Backspace') && !readOnly) deleteSelection();
        else if ((k === 'r' || k === 'R') && !mod) rotateSelection();
        else if (k === 'Escape') {
          if (pend || drag) {
            pend = null;
            endDrag(true);
          } else {
            sel = new Set();
            selWire = null;
          }
          renderInspector();
        } else if (/^Arrow/.test(k) && e.target === cv) {
          const dx = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0, dy = k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0;
          const n = e.shiftKey ? 5 : 1;
          if (sel.size && !readOnly) {
            edit(() => sel.forEach((id) => {
              const p = byId(id);
              if (p) {
                p.x += dx * n;
                p.y += dy * n;
              }
            }), { layoutOnly: true });
          } else {
            view.x -= dx * 40;
            view.y -= dy * 40;
          }
        } else if ((k === '+' || k === '=') && !mod) zoomAt(c.W / 2, c.H / 2, 1.2);
        else if (k === '-' && !mod) zoomAt(c.W / 2, c.H / 2, 1 / 1.2);
        else if ((k === '0' || k === 'f' || k === 'F') && !mod) fit();
        else if ((k === ' ' || k === 'Enter') && e.target === cv && sel.size === 1) {
          const p = byId(Array.from(sel)[0]);
          if (p && p.type === 'SWITCH') toggleSwitch(p);
          else done = false;
        } else done = false;
        if (done) {
          e.preventDefault();
          needDraw = true;
          syncBar();
        }
      });

      /* ======================================================== palette */
      function buildPalette() {
        pal.innerHTML = '';
        PALETTE.forEach(([title, types], gi) => {
          const list = types.filter((t) => !allow || allow.has(t));
          if (!list.length) return;
          if (pal.children.length) pal.appendChild(h('span.lb-sep'));
          pal.appendChild(h('h5', title));
          list.forEach((type) => {
            const TY = B.TYPES[type];
            const b = h('button.lb-pb', { type: 'button', title: TY.title + ' — drag onto the grid, or click to add', 'aria-label': 'Add ' + TY.title });
            b.innerHTML = PICON[type] + '<span>' + esc(TY.short) + '</span>';
            let st = null;
            let suppress = false;
            b.addEventListener('pointerdown', (e) => {
              if (e.button > 0) return;
              st = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false, mouse: e.pointerType === 'mouse' };
              if (st.mouse) {
                try {
                  b.setPointerCapture(e.pointerId);
                } catch (er) { /* ignore */ }
              }
            });
            b.addEventListener('pointermove', (e) => {
              if (!st || e.pointerId !== st.id) return;
              if (!st.moved && Math.hypot(e.clientX - st.x, e.clientY - st.y) > 5) {
                st.moved = true;
                ghost = { part: makePart(type), inside: false };
              }
              if (!st.moved || !ghost) return;
              const r = cv.getBoundingClientRect();
              const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
              ghost.inside = inside;
              if (inside) {
                const w = toWorld({ x: ((e.clientX - r.left) * c.W) / r.width, y: ((e.clientY - r.top) * c.H) / r.height });
                const [pw, ph] = B.TYPES[type].size(ghost.part);
                ghost.part.x = Math.round(w.x / G - pw / 2);
                ghost.part.y = Math.round(w.y / G - ph / 2);
                ghost.w = w;
              }
              needDraw = true;
            });
            const finish = (e, cancel) => {
              if (!st || e.pointerId !== st.id) return;
              const was = st;
              st = null;
              if (was.moved) {
                suppress = true;
                setTimeout(() => (suppress = false), 0);
                if (!cancel && ghost && ghost.inside) {
                  const r = cv.getBoundingClientRect();
                  addPart(type, toWorld({ x: ((e.clientX - r.left) * c.W) / r.width, y: ((e.clientY - r.top) * c.H) / r.height }));
                }
                ghost = null;
                needDraw = true;
              }
            };
            b.addEventListener('pointerup', (e) => finish(e, false));
            b.addEventListener('pointercancel', (e) => {
              if (st && e.pointerId === st.id) {
                st = null;
                ghost = null;
                needDraw = true;
              }
            });
            b.addEventListener('click', () => {
              if (suppress) return;
              addPart(type, null);
              try {
                if (!box.classList.contains('lb-narrow')) cv.focus({ preventScroll: true });
              } catch (er) { /* ignore */ }
            });
            pal.appendChild(b);
          });
        });
      }

      /* ======================================================== toolbar */
      const btn = (icon, label, fn, o = {}) => {
        const b = h('button.lb-b', { type: 'button', title: label + (o.key ? ' (' + o.key + ')' : ''), 'aria-label': label });
        b.innerHTML = icon + (o.text ? '<span>' + esc(o.text) + '</span>' : '');
        b.addEventListener('click', fn);
        return b;
      };
      const grp = (...kids) => h('div.lb-grp', kids.filter(Boolean));
      const B_ = {};
      B_.undo = btn(ICON.undo, 'Undo', undo, { key: 'Ctrl+Z' });
      B_.redo = btn(ICON.redo, 'Redo', redo, { key: 'Ctrl+Y' });
      B_.del = btn(ICON.trash, 'Delete the selection', deleteSelection, { key: 'Delete' });
      B_.rot = btn(ICON.rotate, 'Rotate the selection', rotateSelection, { key: 'R' });
      B_.zout = btn(ICON.zout, 'Zoom out', () => zoomAt(c.W / 2, c.H / 2, 1 / 1.25));
      B_.zin = btn(ICON.zin, 'Zoom in', () => zoomAt(c.W / 2, c.H / 2, 1.25));
      B_.fit = btn(ICON.fit, 'Fit the circuit in view', fit, { key: 'F' });
      B_.run = btn(ICON.pause, 'Pause the clock', () => {
        sim.setRunning(!sim.running);
        needDraw = true;
        syncBar();
      });
      B_.step = btn(ICON.step, 'Single step: one clock pulse', () => {
        if (!sim.hasClock()) return;
        sim.stepAnimated();
        if (reduced) sim.settle(400);
        needDraw = true;
        syncBar();
      });
      B_.reset = btn(ICON.reset, 'Reset: flip-flops to 0, clocks low', () => {
        sim.reset();
        needDraw = true;
        hint('Reset: every flip-flop now holds 0 and the clock starts low.');
      });
      const speedSel = h('select.lb-sel', { 'aria-label': 'Simulation speed', title: 'Simulation speed (gate delays per second)' });
      SPEED_NAMES.forEach(([v, l]) => speedSel.appendChild(h('option', { value: v }, l)));
      speedSel.value = speed;
      speedSel.addEventListener('change', () => {
        speed = speedSel.value;
        acc = 0;
        needDraw = true;
        if (speed === 'slow') hint('Slow motion: 4 gate delays per second. Watch each change travel along the wires.');
      });
      const presetSel = h('select.lb-sel', { 'aria-label': 'Load a preset circuit', title: 'Load a ready-made circuit' });
      function fillPresets() {
        presetSel.innerHTML = '';
        presetSel.appendChild(h('option', { value: '' }, 'Presets…'));
        const groups = Object.create(null);
        B.presets.forEach((p) => (groups[p.group] = groups[p.group] || []).push(p));
        Object.keys(groups).forEach((gname) => {
          const og = h('optgroup', { label: gname });
          groups[gname].forEach((p) => og.appendChild(h('option', { value: p.id }, p.title)));
          presetSel.appendChild(og);
        });
      }
      fillPresets();
      const onPresets = () => fillPresets();
      B._onPresets.push(onPresets);
      ctx.onCleanup(() => {
        const i = B._onPresets.indexOf(onPresets);
        if (i >= 0) B._onPresets.splice(i, 1);
      });
      presetSel.addEventListener('change', () => {
        const id = presetSel.value;
        presetSel.value = '';
        if (id) loadPreset(id);
      });
      B_.file = btn(ICON.folder, 'Circuits: save, open, export, import', openFileDialog, { text: 'Circuits' });
      B_.clear = btn(ICON.file, 'New: clear the drawing', () => {
        if (!circ.parts.length) return;
        loadCircuit(B.empty());
        presetId = null;
        hint('Cleared. **Undo** brings the circuit back.');
      });
      B_.open = btn(ICON.ext, 'Open this circuit in the full builder page', () => {
        store.set(KEY_HANDOFF, { v: 1, circuit: circ, preset: presetId, from: location.hash });
        location.hash = '#sim-logic-builder';
      });
      if (!readOnly) bar.append(grp(B_.undo, B_.redo), grp(B_.del, B_.rot));
      bar.append(grp(B_.zout, B_.zin, B_.fit));
      bar.append(grp(B_.run, B_.step, B_.reset, speedSel));
      if (!readOnly) bar.append(grp(presetSel), grp(B_.file, B_.clear));
      if (!onPage) bar.append(grp(B_.open));
      function syncBar() {
        B_.undo.disabled = !undoStack.length;
        B_.redo.disabled = !redoStack.length;
        B_.del.disabled = !sel.size && !selWire;
        B_.rot.disabled = !Array.from(sel).some((id) => byId(id) && byId(id).type !== 'NOTE');
        const hasClk = sim.hasClock();
        B_.run.disabled = !hasClk;
        B_.step.disabled = !hasClk;
        const run = hasClk && sim.running;
        B_.run.innerHTML = run ? ICON.pause : ICON.play;
        B_.run.setAttribute('aria-label', run ? 'Pause the clock' : 'Run the clock');
        B_.run.title = run ? 'Pause the clock' : 'Run the clock';
        B_.run.classList.toggle('lb-run', !run && hasClk);
        B_.clear.disabled = !circ.parts.length;
      }

      /* ======================================================== presets */
      function loadPreset(id) {
        if (id === 'empty') {
          loadCircuit(B.empty());
          presetId = 'empty';
          return true;
        }
        const pr = B.getPreset(id);
        if (!pr) return false;
        loadCircuit(pr.circuit);
        presetId = id;
        autosave();
        hint('**' + pr.title + '.** ' + pr.description);
        return true;
      }

      /* ======================================================== file dialog */
      function savesList() {
        const s = store.get(KEY_SAVES);
        return s && Array.isArray(s.list) ? s.list.filter((x) => x && x.name && x.circuit) : [];
      }
      function openFileDialog() {
        const body = h('div.lb-dlg');
        // save
        const nameIn = h('input', { type: 'text', placeholder: 'Name, e.g. my full adder', 'aria-label': 'Name for this circuit', maxlength: '60' });
        nameIn.value = circ.name || '';
        const saveMsg = h('p.lb-ok');
        const list = h('ul.lb-saves');
        const doSave = () => {
          const name = nameIn.value.trim().slice(0, 60);
          if (!name) {
            saveMsg.className = 'lb-err';
            saveMsg.textContent = 'Type a name first.';
            return;
          }
          const all = savesList().filter((x) => x.name !== name);
          const copy = B.clone(circ);
          copy.name = name;
          all.unshift({ name, saved: Date.now(), circuit: copy });
          if (!store.set(KEY_SAVES, { v: 1, list: all.slice(0, 50) })) {
            saveMsg.className = 'lb-err';
            saveMsg.textContent = 'This browser would not store it (storage full or blocked). Export a file instead.';
            return;
          }
          circ.name = name;
          autosave();
          saveMsg.className = 'lb-ok';
          saveMsg.textContent = 'Saved “' + name + '” in this browser.';
          drawList();
        };
        nameIn.addEventListener('keydown', (e) => e.key === 'Enter' && doSave());
        body.appendChild(h('section', h('h3', 'Save this circuit'), h('div.lb-row', nameIn, EL.ui.button('Save', doSave, 'small primary')), saveMsg));
        function drawList() {
          list.innerHTML = '';
          const all = savesList();
          if (!all.length) list.appendChild(h('li', h('span', { style: { color: 'var(--muted)' } }, 'Nothing saved yet.')));
          all.forEach((s) => {
            const d = new Date(s.saved || 0);
            const n = (s.circuit.parts || []).length;
            list.appendChild(h('li', h('span', s.name, ' ', h('small', '· ' + n + ' part' + (n === 1 ? '' : 's') + (s.saved ? ' · ' + d.toLocaleDateString() : ''))),
              EL.ui.button('Open', () => {
                const v = loadCircuit(s.circuit);
                if (v.ok) {
                  presetId = null;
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
        // export
        const json = () => JSON.stringify(circ, null, 1);
        const fname = () => (String(circ.name || presetId || 'circuit').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'circuit') + '.json';
        body.appendChild(h('section', h('h3', 'Share as a file'),
          h('div.lb-row',
            EL.ui.button('Download JSON', () => {
              if (!EL.ui.download(fname(), json())) EL.ui.toast('Download blocked — use Copy instead.', 'bad');
            }, 'small', 'download'),
            EL.ui.button('Copy JSON', () => EL.ui.copy(json()), 'small', 'copy'))));
        // import
        const ta = h('textarea', { placeholder: 'Paste circuit JSON here: {"v": 1, "parts": [ … ], "wires": [ … ]}', 'aria-label': 'Circuit JSON to import', spellcheck: 'false' });
        const impMsg = h('p.lb-err');
        const doImport = (text, src) => {
          const v = B.validate(text);
          if (!v.ok) {
            impMsg.className = 'lb-err';
            impMsg.textContent = 'Could not import' + (src ? ' ' + src : '') + ': ' + v.errors.join(' ');
            return;
          }
          loadCircuit(v.circuit);
          presetId = null;
          const n = v.circuit.parts.length;
          if (v.warnings.length) {
            impMsg.className = 'lb-ok';
            impMsg.textContent = 'Imported ' + n + ' parts, with ' + v.warnings.length + ' problem' + (v.warnings.length > 1 ? 's' : '') + ' fixed:\n• ' + v.warnings.slice(0, 6).join('\n• ') + (v.warnings.length > 6 ? '\n…' : '');
          } else {
            m.close();
            EL.ui.toast('Imported ' + n + ' parts. Undo brings back the previous circuit.', 'good');
          }
        };
        body.appendChild(h('section', h('h3', 'Import'), ta,
          h('div.lb-row', { style: { marginTop: '8px' } },
            EL.ui.button('Import pasted JSON', () => doImport(ta.value), 'small'),
            EL.ui.button('Choose a file…', async () => {
              const f = await EL.ui.pickFile('.json,.txt');
              if (f) doImport(f.text, '“' + f.name + '”');
            }, 'small', 'upload')),
          impMsg));
        const m = EL.ui.modal({ title: 'Circuits', body, wide: true });
      }

      /* ======================================================== inspector */
      function field(label, ctl) {
        return h('label.lb-f', h('span', label), ctl);
      }
      function segCtl(options, value, onPick, aria) {
        const row = h('div.lb-tabs', { role: 'group', 'aria-label': aria });
        options.forEach(([v, l]) => {
          const b = h('button', { type: 'button', 'data-value': String(v), 'aria-pressed': String(String(v) === String(value)) }, l);
          b.addEventListener('click', () => onPick(v));
          row.appendChild(b);
        });
        return row;
      }
      let ffNote = null; // the "Stored bit Q = …" line of a selected flip-flop
      function renderInspector() {
        if (readOnly) return;
        insp.innerHTML = '';
        ffNote = null;
        const t = (s) => h('span.lb-tt', s);
        if (selWire) {
          const w = circ.wires.find((x) => wireKey(x) === selWire);
          if (w) {
            const [fa, fp] = split(w.from), [ta, tp] = split(w.to);
            const A = byId(fa), Z = byId(ta);
            insp.append(h('h4', 'Selected ', t('Wire')),
              h('p.lb-msg', { html: labelHtml(pinName(A, B.pinOf(A, fp)).replace('Q̄', '~Q')) + ' → ' + esc(pinName(Z, B.pinOf(Z, tp))) }),
              h('div.lb-acts', EL.ui.button('Delete wire', deleteSelection, 'small danger', 'trash')));
            return;
          }
        }
        if (sel.size > 1) {
          insp.append(h('h4', 'Selected ', t(sel.size + ' parts')),
            h('p.lb-msg', 'Drag any of them to move them together.'),
            h('div.lb-acts', EL.ui.button('Rotate', rotateSelection, 'small'), EL.ui.button('Duplicate', duplicateSelection, 'small', 'copy'), EL.ui.button('Delete', deleteSelection, 'small danger', 'trash')));
          return;
        }
        const p = sel.size ? byId(Array.from(sel)[0]) : null;
        if (!p) {
          insp.append(h('h4', t('How to build')),
            h('ul.lb-hints', { html:
              '<li><b>Add</b>: drag a part from the palette (or click it).</li>' +
              '<li><b>Wire</b>: drag from a pin to a pin, or click one pin, then the other.</li>' +
              '<li><b>Flip a switch</b>: click it. Hold a push button.</li>' +
              '<li><b>Select</b> a part to edit it here; <b>R</b> rotates, <b>Delete</b> removes.</li>' +
              '<li><b>Pan</b>: drag the grid. <b>Zoom</b>: buttons, Ctrl + wheel or pinch.</li>' }),
            h('p.lb-small', 'Wire colors: green = 1, gray = 0, dashed = unknown, orange = never settles.'));
          return;
        }
        const TY = B.TYPES[p.type];
        insp.appendChild(h('h4', 'Selected ', t(TY.title)));
        if (TY.labelled) {
          const inp = h('input', { type: 'text', value: p.label || '', maxlength: '12', spellcheck: 'false', 'aria-label': 'Label', placeholder: TY.optLabel ? '(optional)' : '' });
          inp.addEventListener('change', () => {
            let v = B.cleanLabel(inp.value);
            if (!v && !TY.optLabel) {
              inp.value = p.label || '';
              return;
            }
            const used = usedLabels();
            used.delete(p.label);
            if (v && used.has(v)) {
              let i = 2;
              while (used.has(v + i)) i++;
              EL.ui.toast('“' + v + '” is already used; this one is now ' + v + i + '.', 'info');
              v = v + i;
            }
            edit(() => {
              if (v) p.label = v;
              else delete p.label;
            });
          });
          inp.addEventListener('keydown', (e) => e.key === 'Enter' && inp.blur());
          insp.appendChild(field(p.type === 'LED' || p.type === 'SWITCH' || p.type === 'BUTTON' ? 'Signal name' : 'Label', inp));
        }
        if (B.GATES.includes(p.type)) {
          insp.appendChild(field('Inputs', segCtl([[2, '2'], [3, '3'], [4, '4']], p.inputs || 2, (n) => edit(() => {
            p.inputs = n;
            pruneWires();
          }), 'Number of inputs')));
        }
        if (p.type === 'SWITCH') insp.appendChild(field('Position', segCtl([[0, '0 (off)'], [1, '1 (on)']], p.value ? 1 : 0, (v) => {
          sim.setSource(p.id, v);
          autosave();
          needDraw = true;
          renderInspector();
        }, 'Switch position')));
        if (p.type === 'CONST') insp.appendChild(field('Value', segCtl([[0, '0'], [1, '1']], p.value ? 1 : 0, (v) => edit(() => (p.value = v)), 'Constant value')));
        if (p.type === 'CLOCK') {
          const s = h('select', { 'aria-label': 'Clock rate' });
          RATES.forEach(([per, l]) => s.appendChild(h('option', { value: per }, l + ' (period ' + per + ' τ)')));
          if (!RATES.some((r) => r[0] === p.period)) s.appendChild(h('option', { value: p.period }, p.period + ' τ'));
          s.value = String(p.period || 24);
          s.addEventListener('change', () => edit(() => (p.period = Number(s.value))));
          insp.appendChild(field('Rate (at normal speed)', s));
        }
        if (TY.kind === 'ff') {
          insp.appendChild(field('Asynchronous reset', segCtl([[0, 'No'], [1, 'R input']], p.reset ? 1 : 0, (v) => edit(() => {
            if (v) p.reset = true;
            else delete p.reset;
            pruneWires();
          }), 'Asynchronous reset input')));
          // the stored bit is shown live (see the main loop)
          const note = h('p.lb-small');
          ffNote = { id: p.id, el: note, text: () => {
            const q = sim.ffState(p.id);
            return 'Stored bit Q = ' + (q == null ? 'unknown' : q) + '. It changes only on a rising CLK edge' + (p.reset ? '; R = 1 clears it at once.' : '.');
          } };
          note.textContent = ffNote.text();
          insp.appendChild(note);
        }
        if (p.type === 'NOTE') {
          const ta = h('textarea', { 'aria-label': 'Note text', maxlength: '600' });
          ta.value = p.text || '';
          let before = null;
          ta.addEventListener('focus', () => (before = snapshot()));
          ta.addEventListener('input', () => {
            p.text = ta.value.slice(0, 600);
            routeDirty = true;
            needDraw = true;
          });
          ta.addEventListener('change', () => {
            if (before && before !== snapshot()) {
              undoStack.push(before);
              redoStack = [];
              autosave();
              syncBar();
            }
            before = snapshot();
          });
          insp.appendChild(field('Text', ta));
        }
        // connections of every input pin
        const ins = TY.pins(p).filter((q) => q.io === 'in');
        if (ins.length) {
          const outs = [];
          circ.parts.forEach((o) => TY && B.TYPES[o.type].pins(o).forEach((q) => q.io === 'out' && outs.push([o.id + '.' + q.name, pinName(o, q)])));
          const grid = h('div.lb-conn');
          ins.forEach((q) => {
            const key = p.id + '.' + q.name;
            const cur = circ.wires.find((w) => w.to === key);
            const s = h('select', { 'aria-label': 'Signal driving input ' + (q.label || q.name) });
            s.appendChild(h('option', { value: '' }, '— not connected —'));
            outs.forEach(([v, l]) => s.appendChild(h('option', { value: v }, l)));
            s.value = cur ? cur.from : '';
            s.addEventListener('change', () => {
              edit(() => {
                circ.wires = circ.wires.filter((w) => w.to !== key);
                if (s.value) circ.wires.push({ from: s.value, to: key });
              });
            });
            const nm = q.name === 'CLK' ? 'CLK' : q.name.replace(/^in(\d)$/, 'in $1');
            grid.append(h('span', { html: labelHtml(nm === 'in' ? 'in' : nm) }), s);
          });
          insp.appendChild(h('div', h('div.lb-f', h('span', 'Inputs come from')), grid));
        }
        const acts = h('div.lb-acts');
        if (p.type !== 'NOTE') acts.appendChild(EL.ui.button('Rotate', rotateSelection, 'small'));
        acts.appendChild(EL.ui.button('Duplicate', duplicateSelection, 'small', 'copy'));
        acts.appendChild(EL.ui.button('Delete', deleteSelection, 'small danger', 'trash'));
        insp.appendChild(acts);
      }

      /* ======================================================== analysis panels */
      function analysis() {
        if (cache.key !== structKey) {
          cache.key = structKey;
          cache.an = B.analyze(circ);
        }
        return cache.an;
      }
      function traceInfo() {
        const k = structKey + '|' + circ.parts.filter((p) => p.type === 'SWITCH').map((p) => p.value).join('');
        if (cache.trKey !== k) {
          cache.trKey = k;
          cache.tr = B.isSequential(circ) ? B.trace(circ, 8) : null;
        }
        return cache.tr;
      }
      function currentRow(an) {
        if (!an.inputs.length) return 0;
        let r = 0;
        an.inputs.forEach((l) => {
          const p = circ.parts.find((q) => (q.type === 'SWITCH' || q.type === 'BUTTON') && q.label === l);
          r = r * 2 + (p ? sim.value(p.id, 'out') || 0 : 0);
        });
        return r;
      }
      function sopHtml(s) {
        if (!s) return '<span class="k">not defined: some rows are unknown or never settle</span>';
        if (s.constant != null) return String(s.constant);
        const multi = s.terms.some((tm) => tm.some((l) => l.name.length > 1));
        return s.terms.map((tm) => tm.map((l) => (l.neg ? '<span class="lb-ov">' + labelHtml(l.name) + '</span>' : labelHtml(l.name))).join(multi ? '·' : '')).join(' + ');
      }
      function syncTabs() {
        const seq = analysis().sequential;
        const show = tab || (panelsWanted.includes(seq ? 'timing' : 'truth') ? (seq ? 'timing' : 'truth') : panelsWanted[0]);
        Object.keys(tabBtns).forEach((k) => tabBtns[k].setAttribute('aria-pressed', String(k === show)));
        ttHost.style.display = show === 'truth' ? '' : 'none';
        twHost.style.display = show === 'timing' ? '' : 'none';
        anaTitle.textContent = panelsWanted.length > 1 ? 'Analysis' : show === 'truth' ? 'Truth table' : 'Timing';
        if (show === 'truth') renderTruth();
        if (show === 'timing' && tw) {
          tw.fit();
          drawTiming();
        }
        return show;
      }
      let ttRendered = '';
      function renderTruth() {
        const an = analysis();
        const tr = an.sequential ? traceInfo() : null;
        const row = an.truth ? currentRow(an) : -1;
        const key = structKey + '|' + (tr ? JSON.stringify(tr) : '') + '|' + row;
        if (key === ttRendered) return;
        ttRendered = key;
        ttHost.innerHTML = '';
        const msg = (s) => ttHost.appendChild(h('p.lb-msg', { html: s }));
        if (an.sequential) {
          msg('This circuit has a flip-flop, a clock or a feedback loop, so its outputs depend on <b>what happened before</b> and not only on the inputs — a truth table cannot describe it.' + (panelsWanted.includes('timing') ? ' Watch it in the <b>Timing</b> view.' : ''));
          if (tr && an.outputs.length) {
            const tb = h('table.lb-trace');
            tb.appendChild(h('thead', h('tr', h('th', ''), Array.from({ length: 8 }, (_, i) => h('th', String(i + 1))))));
            const body = h('tbody');
            an.outputs.forEach((l) => {
              body.appendChild(h('tr', h('td.n', { html: labelHtml(l) }), tr.trace[l].split('').map((b) => h('td' + (b === '1' ? '.one' : ''), b))));
            });
            tb.appendChild(body);
            ttHost.append(h('p.lb-small', 'Outputs after each rising edge of ' + tr.clock + ', starting from reset (switches as they are now):'), tb);
          }
          return;
        }
        if (!an.outputs.length) return msg(an.inputs.length ? 'Add an <b>LED</b> and wire it to see the outputs.' : 'Add <b>switches</b> (inputs) and <b>LEDs</b> (outputs) to see the truth table.');
        if (an.tooMany) return msg(an.inputs.length + ' inputs: too many for a table here (the limit is 6).');
        const n = an.inputs.length;
        const tb = h('table.dl-tt' + (n > 3 ? '.tight' : ''));
        tb.appendChild(h('thead', h('tr', an.inputs.map((l) => h('th', { html: labelHtml(l) })), an.outputs.map((l, i) => h('th' + (i === 0 ? '.y' : '.y'), { html: labelHtml(l) })))));
        const body = h('tbody');
        an.rows.forEach((r, i) => {
          const tr = h('tr.row' + (i === row ? '.on' : ''), { tabindex: '0', 'data-row': i });
          r.in.forEach((b) => tr.appendChild(h('td', String(b))));
          an.outputs.forEach((l) => {
            const v = r.out[l];
            const s = v === '~' ? '~' : v == null ? 'X' : String(v);
            tr.appendChild(h('td.y' + (s === '1' ? '.y1' : s === 'X' || s === '~' ? '.x' : ''), s));
          });
          const pick = () => {
            const m = {};
            an.inputs.forEach((l, k) => (m[l] = r.in[k]));
            setInputs(m, false);
          };
          tr.addEventListener('click', pick);
          tr.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              pick();
            }
          });
          body.appendChild(tr);
        });
        tb.appendChild(body);
        ttHost.appendChild(h('div.lb-ttw', tb));
        if (an.sop) {
          const sop = h('div.lb-sop');
          sop.appendChild(h('span.k', 'Minimal sum of products'));
          an.outputs.forEach((l) => sop.appendChild(h('div', { html: labelHtml(l) + ' = ' + sopHtml(an.sop[l]) })));
          ttHost.appendChild(sop);
        } else if (n > 4) ttHost.appendChild(h('p.lb-small', 'The minimal SOP is shown for up to four inputs.'));
        if (an.unsettled) ttHost.appendChild(h('p.lb-small', '~ marks rows where the outputs never settle (the circuit oscillates).'));
        ttHost.appendChild(h('p.lb-small', 'Click a row to set the switches.'));
      }

      /* ---------------------------------------------- timing view */
      function timingRows() {
        const t = ctx.theme();
        const rows = [];
        const io = B.ioLists(circ);
        const by = (l, types) => circ.parts.find((p) => types.includes(p.type) && (p.label || p.id) === l);
        io.clocks.slice(0, 2).forEach((l) => {
          const p = by(l, ['CLOCK']);
          const n = p && sim.net(p.id + '.out');
          if (n) rows.push({ name: fmtLabel(l), H: n.H, color: t.muted });
        });
        io.inputs.forEach((l) => {
          const p = by(l, ['SWITCH', 'BUTTON']);
          const n = p && sim.net(p.id + '.out');
          if (n) rows.push({ name: fmtLabel(l), H: n.H, color: t.good });
        });
        io.outputs.forEach((l) => {
          const p = by(l, ['LED']);
          const n = p && sim.inNet(p.id, 'in');
          rows.push({ name: fmtLabel(l), H: n ? n.H : { v: null, h: [[-Infinity, null]] }, color: n && sim.netOsc(n.key) ? t.warn : t.digital });
        });
        return rows.slice(0, 10);
      }
      function timingHeight() {
        const n = Math.max(1, Math.min(10, B.ioLists(circ).clocks.slice(0, 2).length + B.ioLists(circ).inputs.length + B.ioLists(circ).outputs.length));
        return 30 + n * 30;
      }
      let twRows = -1;
      function drawTiming() {
        if (!tw || twHost.style.display === 'none') return;
        const rows = timingRows();
        if (rows.length !== twRows) {
          twRows = rows.length;
          tw.fit();
        }
        const t = ctx.theme();
        const gg = tw.g;
        tw.clear();
        if (!rows.length) {
          D.label(gg, 'Add a clock, switches or LEDs to see their signals here.', tw.W / 2, tw.H / 2, { align: 'center', size: 13, color: t.muted });
          return;
        }
        const clk = circ.parts.find((p) => p.id === sim.firstClock());
        const per = clk ? clk.period || 24 : 0;
        const span = per ? Math.max(32, Math.min(240, per * 5)) : 64;
        const now = sim.t + acc;
        const marks = [];
        if (clk) {
          const n = sim.net(clk.id + '.out');
          n.H.h.forEach(([tt, v], i) => {
            if (i && v === 1 && tt > now - span) marks.push({ t: tt, color: K.rgba(t.accent, 0.5) });
          });
        }
        const lw = Math.min(64, Math.max(40, 12 + 8 * Math.max(...rows.map((r) => r.name.replace(/[_{}~]/g, '').length))));
        K.wave(gg, { x: 2, y: 6, w: tw.W - 4, h: tw.H - 26 }, rows, { t0: now - span, t1: now + 0.5, now, grid: per ? per / 2 : 4, labelW: lw, marks });
        D.label(gg, '← ' + span + ' τ (gate delays)' + (per ? ' · dashed lines: rising clock edges' : ''), tw.W - 6, tw.H - 9, { align: 'right', size: 10.5, color: t.muted });
      }

      /* ======================================================== hints */
      const say = K.narrator(ctx);
      function hint(md) {
        hintText = md;
        hintAt = Date.now();
      }
      let hintAt = 0;
      function narrate() {
        let md;
        if (pend) md = pend.io === 'out' ? 'Now tap or click the **input** pin this signal should drive (Esc cancels).' : 'Now tap or click the **output** pin that should drive this input (Esc cancels).';
        else if (sim.oscillating()) md = '**Oscillation:** some signals (orange) never settle. The usual cause is a feedback loop with an odd number of inversions, which keeps chasing itself. Break the loop, or slow the speed down to watch it.';
        else if (hintText && Date.now() - hintAt < 9000) md = hintText;
        else if (readOnly) md = 'Click the switches to try the circuit' + (sim.hasClock() ? '; the clock buttons run, pause and single-step it.' : '.');
        else if (!circ.parts.length) md = 'Drag parts from the palette onto the grid' + (box.classList.contains('lb-narrow') ? ' (or click one to add it)' : '') + ', or pick a ready-made circuit from **Presets**.';
        else if (sel.size === 1) md = 'Drag to move it, **R** rotates, **Delete** removes. Its settings are under the drawing.';
        else md = 'Drag from a pin to another pin to wire, click a switch to flip it. Wires: **green = 1**, gray = 0, dashed = unknown.';
        say(md);
      }

      /* ======================================================== main loop */
      let uiTick = 0;
      let lastSig = '';
      const loop = ctx.loop((dt) => {
        const rate = SPEEDS[speed] || 24;
        let changed = false;
        if (dt > 0) {
          acc += dt * rate;
          let n = Math.floor(acc);
          acc -= n;
          if (n > MAX_TICKS_FRAME) {
            n = MAX_TICKS_FRAME;
            acc = 0;
          }
          if (n > 0) {
            const r = sim.advance(n, EVENT_CAP);
            if (r.events) changed = true;
            if (r.capped) {
              acc = 0;
              overload = true;
            } else if (overload && r.events < EVENT_CAP / 4) overload = false;
          }
        }
        if (needDraw || changed || (speed === 'slow' && !sim.idle()) || drag || ghost || Date.now() < wheelHint + 100) draw();
        drawTiming();
        const now = performance.now();
        if (now - uiTick > 150 || dt === 0) {
          uiTick = now;
          const sig = sim.idle() + '|' + sim.oscillating() + '|' + sim.running + '|' + circ.parts.map((p) => (p.type === 'SWITCH' || p.type === 'BUTTON' || p.type === 'LED' ? p.id + ':' + (p.type === 'LED' ? sim.inValue(p.id, 'in') : sim.value(p.id, 'out')) : '')).join('') + '|' + structKey + '|' + sim.edges;
          if (sig !== lastSig || dirtyPanels) {
            lastSig = sig;
            dirtyPanels = false;
            if (panelsWanted.length) syncTabs();
            syncBar();
            needDraw = true;
          }
          narrate();
          if (ffNote && byId(ffNote.id)) {
            const txt = ffNote.text();
            if (ffNote.el.textContent !== txt) ffNote.el.textContent = txt;
          }
          const st = api.state();
          const es = JSON.stringify(st);
          if (es !== lastEmit) {
            lastEmit = es;
            ctx.emit(st);
          }
        }
      }, { autoplay: false });

      /* ======================================================== API */
      function labelMap(types, pinFn) {
        const m = {};
        circ.parts.forEach((p) => {
          if (!types.includes(p.type)) return;
          m[p.label || p.id] = pinFn(p);
        });
        return m;
      }
      const api = {
        state() {
          const an = analysis();
          const types = {};
          circ.parts.forEach((p) => (types[p.type] = (types[p.type] || 0) + 1));
          const tr = an.sequential ? traceInfo() : null;
          const sop = {};
          if (an.sop) Object.keys(an.sop).forEach((k) => (sop[k] = an.sop[k] ? an.sop[k].text : null));
          const hex = {};
          circ.parts.forEach((p) => {
            if (p.type !== 'HEX') return;
            const b = ['b3', 'b2', 'b1', 'b0'].map((n) => sim.inValue(p.id, n));
            hex[p.label || p.id] = b.includes(null) ? null : b.reduce((a, x) => a * 2 + x, 0).toString(16).toUpperCase();
          });
          // what each LED is wired to, and how many flip-flops a clock drives directly: lets a lab check
          // the wiring itself, whatever values the signals have at the moment
          const into = Object.create(null); // input pin → its wire
          circ.wires.forEach((w) => (into[w.to] = w));
          const from = (id, pin) => {
            const w = into[id + '.' + pin];
            const q = w ? byId(w.from.split('.')[0]) : null;
            return q ? { id: q.id, type: q.type, pin: w.from.split('.')[1], label: q.label || '' } : null;
          };
          const drivers = labelMap(['LED'], (p) => from(p.id, 'in'));
          const clocked = circ.parts.filter((p) => B.TYPES[p.type].kind === 'ff' && (from(p.id, 'CLK') || {}).type === 'CLOCK').length;
          return {
            parts: circ.parts.length,
            wires: circ.wires.length,
            gates: circ.parts.filter((p) => B.TYPES[p.type].kind === 'gate').length,
            flipflops: circ.parts.filter((p) => B.TYPES[p.type].kind === 'ff').length,
            types,
            inputs: labelMap(['SWITCH', 'BUTTON'], (p) => sim.value(p.id, 'out')),
            outputs: labelMap(['LED'], (p) => sim.inValue(p.id, 'in')),
            clocks: labelMap(['CLOCK'], (p) => sim.value(p.id, 'out')),
            hex,
            drivers,
            clocked,
            inputOrder: an.inputs,
            outputOrder: an.outputs,
            truth: an.truth || {},
            sop,
            sequential: an.sequential,
            oscillating: sim.oscillating(),
            settled: sim.idle(),
            running: sim.hasClock() && sim.running,
            edges: sim.edges,
            trace: tr ? tr.trace : null,
            preset: presetId,
            speed,
            t: sim.t,
          };
        },
        set(p) {
          if (!p || typeof p !== 'object') return;
          if (p.preset != null && p.preset !== '') loadPreset(String(p.preset));
          if (p.circuit != null) {
            const v = loadCircuit(p.circuit);
            if (v.ok) presetId = p.preset || null;
            else EL.ui.toast('Circuit not loaded: ' + v.errors[0], 'bad');
          }
          if (p.speed && SPEEDS[p.speed]) {
            speed = p.speed;
            speedSel.value = speed;
          }
          if (p.reset) sim.reset();
          if (p.inputs) setInputs(p.inputs, true);
          if (p.running != null) sim.setRunning(!!p.running);
          if (p.step) {
            const n = p.step === true ? 1 : Math.max(1, Math.min(64, Number(p.step) | 0));
            sim.pulse(n);
          }
          if (p.fit) fit();
          dirtyPanels = true;
          needDraw = true;
          syncBar();
          renderInspector();
          loop.redraw();
        },
        destroy() {},
      };

      /* ======================================================== start */
      sim = B.createSim(circ, { running: !reduced });
      let initial = null, note0 = null;
      if (params.circuit) {
        const v = B.validate(params.circuit);
        if (v.ok) initial = v.circuit;
        else note0 = 'The circuit given to this builder could not be read: ' + v.errors[0];
      } else if (params.preset) {
        const pr = params.preset === 'empty' ? { circuit: B.empty(), id: 'empty' } : B.getPreset(params.preset);
        if (pr) {
          initial = pr.circuit;
          presetId = params.preset;
          if (pr.description) note0 = '**' + pr.title + '.** ' + pr.description;
        }
      } else if (mainStore) {
        const hand = store.get(KEY_HANDOFF);
        const auto = store.get(KEY_AUTO);
        const av = auto && auto.circuit ? B.validate(auto.circuit) : null;
        if (hand && hand.circuit) {
          store.set(KEY_HANDOFF, null);
          const hv = B.validate(hand.circuit);
          if (hv.ok) {
            initial = hv.circuit;
            presetId = hand.preset || null;
            if (av && av.ok && av.circuit.parts.length) undoStack.push(JSON.stringify(av.circuit));
            note0 = 'Opened the circuit from the page you came from.' + (undoStack.length ? ' **Undo** brings back your previous work.' : '');
          }
        }
        if (!initial && av && av.ok) {
          initial = av.circuit;
          presetId = auto.preset || null;
        }
      }
      circ = initial || B.validate(B.STARTER).circuit;
      sim = B.createSim(circ, { running: !reduced });
      structKey = computeStructKey();
      buildPalette();
      reroute(false);
      fit();
      renderInspector();
      syncBar();
      if (panelsWanted.length) syncTabs();
      if (note0) hint(note0);
      loop.play();
      setTimeout(() => {
        if (!box.isConnected) return;
        fit();
        loop.redraw();
      }, 60);
      return api;
    },
  });
})();
