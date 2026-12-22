/* Sim: hdl-sim (tool) — a VHDL and Verilog simulator in the browser.
 * The learner edits a design and its testbench, presses Run and reads the waveforms and the console.
 * The language work lives in hdl-core.js / hdl-elab.js / hdl-verilog.js / hdl-vhdl.js (EL.hdl):
 * the code is parsed and interpreted, never run as JavaScript. This file is only the user interface:
 * editor, error list, waveform viewer (canvas), console, example library and the lab API.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const H = EL.hdl;
  const { h } = EL.util;

  const KEY = 'el-hdlsim-v1';
  const LANGS = [['vhdl', 'VHDL'], ['verilog', 'Verilog']];
  const LNAME = { vhdl: 'VHDL', verilog: 'Verilog' };
  const RADIX = [['bin', 'Binary'], ['hex', 'Hex'], ['unsigned', 'Unsigned decimal'], ['signed', 'Signed decimal']];
  const MAX_NS = 1000000;

  /* ------------------------------------------------------------ style */
  const CSS = `
.hs{display:flex;flex-direction:column;gap:8px;min-width:0}
.hs-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.hs-grp{display:inline-flex;align-items:center;gap:2px;padding:2px;background:var(--panel);border-radius:10px;flex-wrap:wrap}
.hs-b{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-width:34px;height:34px;padding:0 9px;border:0;border-radius:8px;background:transparent;color:var(--ink-2);font:600 .82rem var(--font-body);cursor:pointer;white-space:nowrap}
.hs-b:hover:not(:disabled){background:var(--bg);color:var(--ink)}
.hs-b:disabled{opacity:.4;cursor:default}
.hs-b .icon{width:17px;height:17px}
.hs-b[aria-pressed=true],.hs-b[aria-selected=true]{background:var(--bg);color:var(--cat);box-shadow:0 1px 3px rgba(0,0,0,.12)}
.hs-b.hs-run{background:var(--cat);color:#fff;padding:0 14px}
.hs-b.hs-run:hover:not(:disabled){background:var(--cat);color:#fff;filter:brightness(1.1)}
.hs-b.hs-warn{color:var(--c-bad)}
.hs-sel{height:34px;border:0;border-radius:8px;background:transparent;color:var(--ink);font:600 .84rem var(--font-body);padding:0 4px;max-width:230px;cursor:pointer}
.hs-sel:hover{background:var(--bg)}
.hs-time{display:inline-flex;align-items:center;gap:5px;font:600 .8rem var(--font-body);color:var(--ink-2);padding:0 6px}
.hs-time input{width:74px;height:28px;border:1px solid var(--line);border-radius:7px;background:var(--bg);color:var(--ink);font:600 .82rem var(--font-mono);padding:0 6px;text-align:right}
.hs-main{display:flex;flex-direction:column;gap:8px;min-width:0}
.hs.hs-wide:not(.hs-bm) .hs-main{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);align-items:start}
.hs-col{display:flex;flex-direction:column;gap:8px;min-width:0}
.hs-card{background:var(--bg);border:1px solid var(--line);border-radius:10px;min-width:0;overflow:hidden}
.hs-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:4px 6px 4px 10px;border-bottom:1px solid var(--line);background:var(--panel);min-height:40px}
.hs-head h4{margin:0 auto 0 0;font:700 .72rem var(--font-body);color:var(--muted);text-transform:uppercase;letter-spacing:.05em}
.hs-tabs{display:flex;gap:2px;margin-right:auto}
.hs-stat{font:600 .74rem var(--font-body);color:var(--muted);padding:0 4px}
.hs-ed{position:relative;display:flex;background:#0c1424;color:#dbe6f5}
.hs-gut{flex:none;overflow:hidden;position:relative;background:#101a2e;color:#5f7391;user-select:none;-webkit-user-select:none;text-align:right}
.hs-gut-in{padding:10px 8px 10px 6px;font:13px/20px var(--font-mono);white-space:pre;will-change:transform}
.hs-gut-in b{font-weight:400;display:block}
.hs-gut-in b.err{color:#ff8a8a;background:rgba(255,90,90,.18);font-weight:700}
.hs-code{position:relative;flex:1 1 auto;min-width:0;overflow:hidden}
.hs-hl,.hs-ta{margin:0;padding:10px 12px;font:13px/20px var(--font-mono);letter-spacing:0;tab-size:2;-moz-tab-size:2;white-space:pre;word-wrap:normal;overflow-wrap:normal;box-sizing:border-box;border:0}
.hs-hl{position:absolute;left:0;top:0;min-width:100%;pointer-events:none;color:#dbe6f5;will-change:transform}
.hs-hl .hs-l{display:block}
.hs-hl .hs-l.err{background:rgba(255,90,90,.16);box-shadow:inset 3px 0 0 #ff6b6b}
.hs-ta{position:relative;display:block;width:100%;height:100%;resize:none;outline:none;background:transparent;color:transparent;-webkit-text-fill-color:transparent;caret-color:#ffd166;overflow:auto;overscroll-behavior:contain}
.hs-ta::selection{background:rgba(130,170,255,.35);-webkit-text-fill-color:transparent}
.hs-ta:focus-visible{box-shadow:inset 0 0 0 2px #ffd166}
.hs-ta[readonly]{caret-color:transparent}
.hs-errs{border:1px solid color-mix(in srgb,var(--c-bad) 45%,var(--line));background:color-mix(in srgb,var(--c-bad) 7%,var(--bg));border-radius:10px;padding:6px;display:flex;flex-direction:column;gap:2px}
.hs-errs h4{margin:2px 6px 4px;font:700 .78rem var(--font-body);color:var(--c-bad)}
.hs-err{display:flex;gap:8px;align-items:baseline;text-align:left;border:0;background:transparent;color:var(--ink);font:500 .84rem/1.4 var(--font-body);padding:6px 8px;border-radius:7px;cursor:pointer;min-height:32px}
.hs-err:hover{background:color-mix(in srgb,var(--c-bad) 12%,transparent)}
.hs-err .hs-where{flex:none;font:700 .74rem var(--font-mono);color:var(--c-bad);white-space:nowrap}
.hs-warns{font:500 .8rem/1.4 var(--font-body);color:var(--muted);padding:2px 4px}
.hs-wv{position:relative}
.hs-wv canvas{display:block;width:100%;background:var(--c-sim-bg);outline:none;touch-action:pan-y}
.hs-wv canvas:focus-visible{box-shadow:inset 0 0 0 2px var(--accent)}
.hs-scroll{display:flex;align-items:center;gap:6px;padding:4px 8px;border-top:1px solid var(--line)}
.hs-scroll input{flex:1 1 auto;min-width:60px}
.hs-cur{font:600 .78rem var(--font-mono);color:var(--ink-2);white-space:nowrap}
.hs-menu{position:absolute;z-index:5;background:var(--bg);border:1px solid var(--line);border-radius:10px;box-shadow:var(--shadow);padding:4px;display:flex;flex-direction:column;min-width:170px}
.hs-menu b{font:700 .72rem var(--font-body);color:var(--muted);padding:4px 8px;text-transform:uppercase;letter-spacing:.04em}
.hs-menu button{border:0;background:transparent;text-align:left;font:500 .86rem var(--font-body);color:var(--ink);padding:7px 10px;border-radius:7px;cursor:pointer;min-height:32px}
.hs-menu button:hover,.hs-menu button[aria-checked=true]{background:var(--panel)}
.hs-menu button[aria-checked=true]::before{content:'✓ ';color:var(--cat)}
.hs-con{max-height:220px;overflow:auto;font:12.5px/1.45 var(--font-mono);padding:4px 0;overscroll-behavior:contain}
.hs-msg{display:flex;gap:10px;width:100%;text-align:left;border:0;background:transparent;color:var(--ink);font:inherit;padding:3px 10px;cursor:pointer;min-height:26px;align-items:baseline}
.hs-msg:hover{background:var(--panel)}
.hs-msg .hs-t{flex:none;color:var(--muted);min-width:62px;text-align:right}
.hs-msg .hs-x{white-space:pre-wrap;word-break:break-word;min-width:0}
.hs-msg.fail .hs-x{color:var(--c-bad);font-weight:700}
.hs-msg.warning .hs-x{color:var(--c-warn)}
.hs-sum:empty{display:none}
.hs-sum{padding:6px 10px;font:600 .82rem var(--font-body);border-top:1px solid var(--line)}
.hs-sum.good{color:var(--c-good)}
.hs-sum.bad{color:var(--c-bad)}
.hs-empty{padding:10px;color:var(--muted);font:500 .84rem var(--font-body)}
.hs-both{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
.hs-both pre.code{margin:0;border-radius:0;max-height:var(--hs-both-h,420px);overflow:auto;font-size:12.5px;line-height:1.5}
.hs-about{font:500 .84rem/1.45 var(--font-body);color:var(--ink-2);margin:0 2px}
.hs.hs-narrow .hs-both{grid-template-columns:minmax(0,1fr)}
.hs.hs-narrow .hs-sel{max-width:min(250px,calc(100vw - 80px))}
.hs.hs-narrow .hs-time input{width:64px}
@media (pointer:coarse){.hs-hl,.hs-ta,.hs-gut-in{font-size:15px;line-height:22px}}
`;
  function css() {
    if (document.getElementById('hs-style')) return;
    const s = document.createElement('style');
    s.id = 'hs-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  const store = {
    get() {
      try {
        return JSON.parse(window.localStorage.getItem(KEY) || '{}') || {};
      } catch (e) {
        return {};
      }
    },
    set(v) {
      try {
        window.localStorage.setItem(KEY, JSON.stringify(v));
      } catch (e) { /* storage full or blocked */ }
    },
  };
  const btn = (label, title, fn, cls) => {
    const b = h('button.hs-b' + (cls ? '.' + cls : ''), { type: 'button', title: title || '', 'aria-label': title || undefined });
    if (/^</.test(label)) b.innerHTML = label;
    else b.textContent = label;
    b.addEventListener('click', fn);
    return b;
  };
  const nsOf = (ps) => ps / 1000;
  const nsText = (ps) => {
    const v = ps / 1000;
    return (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : String(+v.toFixed(3))) + ' ns';
  };

  EL.sim('hdl-sim', {
    title: 'HDL simulator (VHDL and Verilog)',
    kind: 'tool',
    category: 'digital',
    subcategory: 'hdl-fpga',
    description: 'Write a design and a testbench in VHDL or Verilog, run it and read the waveforms and the console, as with a professional simulator. Comes with examples in both languages: gates, a multiplexer, an adder, flip-flops, counters, a shift register, a state machine, a clock divider and a design with a bug to find.',
    howto:
      '**Write**\n\n' +
      '* Pick an **example** or edit the code. *Design* holds the circuit (the DUT), *Testbench* the code that drives it and checks the results. Choose **VHDL** or **Verilog**; **Both** shows the two versions side by side.\n' +
      '* Your edits are kept in this browser, per example and language. *Reset example* brings back the original.\n' +
      '* In the editor, **Tab** indents, **Ctrl + Enter** runs. To leave the editor with the keyboard press **Esc** and then **Tab**.\n\n' +
      '**Run**\n\n' +
      '* **Run** simulates for the time in the box (or until the testbench stops). Mistakes appear in a list with the line number: click one to jump to that line.\n' +
      '* The simulator is event-driven, with delta cycles, like GHDL, ModelSim or Icarus. It supports the common subset of both languages used in teaching (see the lesson *Simulation and testbenches*).\n\n' +
      '**Read the waveforms**\n\n' +
      '* Single bits are drawn as high and low levels, vectors as boxes with their value. **Red** marks unknown values (U, X), a line at **mid height** is high impedance (Z).\n' +
      '* Click or tap the waves to place the **cursor**: the values at that moment appear next to the names. Arrow keys move it from change to change.\n' +
      '* **Zoom** with the buttons, with Ctrl + mouse wheel or with two fingers; drag the scroll bar (or Shift + wheel) to move along. Faint lines mark the rising edges of the clock.\n' +
      '* Click a vector\'s **name** to choose binary, hex, unsigned or signed. Click a block name (like *dut*) to open the signals inside the design.\n' +
      '* The **console** lists the messages from `report`, `assert` and `$display` with their times: click one to move the cursor there.',
    // example: null means "not chosen": counter4, or on the full page the example used last
    defaults: { example: null, lang: 'vhdl', code: null, tb: null, height: 0, panels: null, autorun: true, time: 0, signals: null },
    create(root, params, ctx) {
      css();
      const onPage = !!root.closest('.sim-page');
      const inLab = !!root.closest('.lab-runner');
      let panels = params.panels;
      if (typeof panels === 'string') panels = panels.split(/[\s,]+/);
      if (!Array.isArray(panels) || !panels.length) panels = ['editor', 'wave', 'console'];
      panels = panels.map((p) => String(p).toLowerCase());
      // a list with no panel this tool knows would leave nothing but the toolbar: show everything instead
      if (!panels.some((p) => ['editor', 'code', 'wave', 'waves', 'console'].includes(p))) panels = ['editor', 'wave', 'console'];
      const showEditor = panels.includes('editor') || panels.includes('code');
      const showWave = panels.includes('wave') || panels.includes('waves');
      const showConsole = panels.includes('console');
      const customCode = params.code != null || params.tb != null;
      const persist = !inLab && !customCode;

      /* ======================================================== state */
      let saved = persist ? store.get() : {};
      let exId = H.example(params.example) ? params.example : 'counter4';
      let layout = params.lang === 'both' ? 'both' : 'edit';
      let lang = params.lang === 'verilog' ? 'verilog' : 'vhdl';
      if (onPage && !params.example && saved.last && H.example(saved.last.example)) {
        exId = saved.last.example;
        if (saved.last.lang === 'verilog' || saved.last.lang === 'vhdl') lang = saved.last.lang;
        if (saved.last.layout === 'both') layout = 'both';
      }
      let tab = 'design';
      const code = { vhdl: { design: '', tb: '' }, verilog: { design: '', tb: '' } };
      let simNs = 0;
      const result = { vhdl: null, verilog: null }; // last H.run() per language
      let ranCode = { vhdl: null, verilog: null };
      let res = null; // result being shown
      let cursor = null; // ps
      const radix = new Map(); // full name -> radix
      const openGroups = new Set();
      let wantSignals = Array.isArray(params.signals) ? params.signals.map(String) : typeof params.signals === 'string' && params.signals ? params.signals.split(/[\s,]+/) : null;
      let errorLines = { design: new Set(), tb: new Set() };
      let resetArmed = 0;

      function exampleCode(id, lg) {
        const ex = H.example(id);
        return { design: ex[lg].design, tb: ex[lg].tb };
      }
      function loadExample(id, keepTime) {
        exId = id;
        for (const lg of ['vhdl', 'verilog']) {
          const s = persist && saved.code && saved.code[id + '|' + lg];
          const ex = exampleCode(id, lg);
          code[lg].design = s && typeof s.design === 'string' ? s.design : ex.design;
          code[lg].tb = s && typeof s.tb === 'string' ? s.tb : ex.tb;
        }
        if (!keepTime) simNs = H.example(id).time;
        result.vhdl = result.verilog = null;
        res = null;
        cursor = null;
        radix.clear();
        openGroups.clear();
        errorLines = { design: new Set(), tb: new Set() };
      }
      loadExample(exId);
      // code / tb: a string for the current language, or {vhdl, verilog} to set both
      function putCode(part, v) {
        if (v == null) return false;
        if (typeof v === 'object') {
          let any = false;
          for (const lg of ['vhdl', 'verilog']) if (typeof v[lg] === 'string') { code[lg][part] = v[lg].replace(/\t/g, '  '); any = true; }
          return any;
        }
        code[lang][part] = String(v).replace(/\t/g, '  ');
        return true;
      }
      if (customCode) {
        putCode('design', params.code);
        putCode('tb', params.tb);
      }
      if (Number(params.time) > 0) simNs = Math.min(MAX_NS, Number(params.time));
      // what the editor started with: the example, or the code the page supplied
      const baseline = customCode ? { vhdl: Object.assign({}, code.vhdl), verilog: Object.assign({}, code.verilog) } : null;
      const startText = (lg, part) => (baseline && baseline[lg] ? baseline[lg][part] : exampleCode(exId, lg)[part]);

      let saveTimer = 0;
      let emitTimer = 0;
      const emitSoon = () => {
        clearTimeout(emitTimer);
        emitTimer = setTimeout(emit, 300);
      };
      function persistNow() {
        if (!persist) return;
        saved = store.get();
        saved.code = saved.code || {};
        for (const lg of ['vhdl', 'verilog']) {
          const ex = exampleCode(exId, lg);
          const k = exId + '|' + lg;
          if (code[lg].design === ex.design && code[lg].tb === ex.tb) delete saved.code[k];
          else saved.code[k] = { design: code[lg].design, tb: code[lg].tb, at: Date.now() };
        }
        if (onPage) saved.last = { example: exId, lang, layout };
        store.set(saved);
      }
      const persistSoon = () => {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(persistNow, 400);
      };
      const edited = (lg) => {
        const ex = exampleCode(exId, lg || lang);
        return code[lg || lang].design !== ex.design || code[lg || lang].tb !== ex.tb;
      };

      /* ======================================================== DOM */
      const box = h('div.hs');
      root.appendChild(box);
      const bar = h('div.hs-bar', { role: 'toolbar', 'aria-label': 'HDL simulator controls' });
      const exSel = h('select.hs-sel', { 'aria-label': 'Example' });
      H.examples.forEach((ex) => exSel.appendChild(h('option', { value: ex.id }, ex.title)));
      const langBtns = {};
      const langGrp = h('div.hs-grp', { role: 'group', 'aria-label': 'Language' });
      [['vhdl', 'VHDL'], ['verilog', 'Verilog'], ['both', 'Both']].forEach(([v, l]) => {
        const b = btn(l, l === 'Both' ? 'Show VHDL and Verilog side by side' : 'Edit the ' + l + ' version', () => setLang(v));
        b.setAttribute('aria-pressed', 'false');
        langBtns[v] = b;
        langGrp.appendChild(b);
      });
      const runBtn = btn(EL.icon('play') + '<span>Run</span>', 'Run the simulation (Ctrl+Enter)', () => run(true), 'hs-run');
      const timeIn = h('input', { type: 'number', min: '1', max: String(MAX_NS), step: '10', inputmode: 'numeric', 'aria-label': 'Simulation time in nanoseconds' });
      timeIn.addEventListener('change', () => {
        const v = Math.round(Number(timeIn.value));
        simNs = v > 0 ? Math.min(MAX_NS, v) : simNs;
        timeIn.value = simNs;
      });
      const timeBox = h('label.hs-time', 'for', timeIn, 'ns');
      const resetBtn = btn(EL.icon('reset') + '<span>Reset example</span>', 'Bring back the original example code', () => resetExample());
      const exGrp = h('div.hs-grp', exSel);
      const runGrp = h('div.hs-grp', runBtn, timeBox);
      bar.append(exGrp, langGrp, runGrp, resetBtn);
      const about = h('p.hs-about');
      exSel.addEventListener('change', () => {
        persistNow();
        loadExample(exSel.value);
        refreshAll();
        persistNow();
        run(false);
      });

      const main = h('div.hs-main');
      const colA = h('div.hs-col');
      const colB = h('div.hs-col');
      main.append(colA, colB);
      box.append(bar, about, main);

      /* ---------------------------------------------- editor */
      const edCard = h('div.hs-card');
      const tabsEl = h('div.hs-tabs', { role: 'tablist', 'aria-label': 'Files' });
      const tabBtn = {};
      [['design', 'Design'], ['tb', 'Testbench']].forEach(([v, l]) => {
        const b = btn(l, '', () => setTab(v));
        b.removeAttribute('aria-label');
        b.removeAttribute('title');
        b.setAttribute('role', 'tab');
        tabBtn[v] = b;
        tabsEl.appendChild(b);
      });
      const edStat = h('span.hs-stat');
      const edHead = h('div.hs-head', tabsEl, edStat);
      const ed = h('div.hs-ed');
      const gut = h('div.hs-gut', { 'aria-hidden': 'true' });
      const gutIn = h('div.hs-gut-in');
      gut.appendChild(gutIn);
      const codeBox = h('div.hs-code');
      const hl = h('pre.hs-hl', { 'aria-hidden': 'true' });
      const ta = h('textarea.hs-ta', { spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off', 'aria-label': 'Code editor' });
      codeBox.append(hl, ta);
      ed.append(gut, codeBox);
      edCard.append(edHead, ed);
      // side-by-side view
      const bothCard = h('div.hs-card');
      const bothTabs = h('div.hs-tabs', { role: 'tablist' });
      const bothTabBtn = {};
      [['design', 'Design'], ['tb', 'Testbench']].forEach(([v, l]) => {
        const b = btn(l, '', () => setTab(v));
        b.setAttribute('role', 'tab');
        bothTabBtn[v] = b;
        bothTabs.appendChild(b);
      });
      const waveFrom = h('div.hs-grp', { role: 'group', 'aria-label': 'Waveform from' });
      const wfBtn = {};
      LANGS.forEach(([v, l]) => {
        const b = btn(l, 'Show the waveform of the ' + l + ' version', () => { lang = v; showResult(); syncButtons(); emit(); });
        wfBtn[v] = b;
        waveFrom.appendChild(b);
      });
      const bothHead = h('div.hs-head', bothTabs, h('span.hs-stat', 'Waves from'), waveFrom);
      const bothPanes = h('div.hs-both');
      const paneEls = {};
      LANGS.forEach(([v, l]) => {
        const pre = h('pre.code');
        const c = h('code');
        pre.appendChild(c);
        const head = h('div.code-head', h('span', l));
        paneEls[v] = c;
        bothPanes.appendChild(h('div', head, pre));
      });
      bothCard.append(bothHead, h('div', { style: 'padding:8px' }, bothPanes));

      const errBox = h('div.hs-errs', { role: 'alert' });
      errBox.hidden = true;
      const warnBox = h('div.hs-warns');
      warnBox.hidden = true;

      /* ---------------------------------------------- waveform */
      const wvCard = h('div.hs-card');
      const zoomOut = btn('−', 'Zoom out', () => zoomBy(2));
      const zoomIn = btn('+', 'Zoom in', () => zoomBy(0.5));
      const zoomFit = btn('Fit', 'Show the whole run', () => fitView());
      const curOut = h('span.hs-cur', { 'aria-live': 'polite' });
      const wvHead = h('div.hs-head', h('h4', 'Waveform'), curOut, h('div.hs-grp', zoomOut, zoomIn, zoomFit));
      const wvHost = h('div.hs-wv');
      const scrollIn = h('input', { type: 'range', min: '0', max: '1000', value: '0', step: '1', 'aria-label': 'Scroll the waveform in time' });
      const wvScroll = h('div.hs-scroll', h('span.hs-stat', 'Scroll'), scrollIn);
      wvCard.append(wvHead, wvHost, wvScroll);

      /* ---------------------------------------------- console */
      const conCard = h('div.hs-card');
      const conHead = h('div.hs-head', h('h4', 'Console'));
      const conList = h('div.hs-con', { role: 'log', 'aria-live': 'polite' });
      const conSum = h('div.hs-sum');
      conCard.append(conHead, conList, conSum);

      colB.append(errBox, warnBox);
      if (showEditor) colA.append(edCard, bothCard);
      else {
        exGrp.hidden = true;
        resetBtn.hidden = true;
      }
      if (showWave) colB.appendChild(wvCard);
      if (showConsole) colB.appendChild(conCard);
      if (!showEditor) {
        // a compact embed: the bar keeps the language choice and Run
        main.classList.add('hs-only');
        colA.hidden = !colA.childNodes.length;
      }

      /* ---------------------------------------------- layout: wide / narrow */
      let wide = false, narrow = false;
      function measure() {
        const w = box.clientWidth || root.clientWidth || 800;
        const nw = showEditor && (showWave || showConsole) && w >= 1100;
        const nn = w < 640;
        if (nw !== wide || nn !== narrow) {
          wide = nw;
          narrow = nn;
          box.classList.toggle('hs-wide', wide);
          box.classList.toggle('hs-narrow', narrow);
          sizeEditor();
          if (cv) cv.fit();
        }
      }
      const ro = 'ResizeObserver' in window ? new ResizeObserver(() => measure()) : null;
      if (ro) {
        ro.observe(box);
        ctx.onCleanup(() => ro.disconnect());
      }

      function sizeEditor() {
        const lines = Math.max((code[lang][tab] || '').split('\n').length, 8);
        const coarse = window.matchMedia && window.matchMedia('(pointer:coarse)').matches;
        const lh = coarse ? 22 : 20;
        let max = params.height ? Number(params.height) : onPage ? (wide ? 560 : 460) : narrow ? 320 : 380;
        if (box.closest('.sim-maxed')) max = Math.max(max, window.innerHeight - 320);
        const want = Math.min(max, lines * lh + 24);
        ed.style.height = Math.max(160, want) + 'px';
        bothPanes.style.setProperty('--hs-both-h', max + 'px');
      }

      /* ======================================================== editor behavior */
      function renderHL() {
        const src = ta.value;
        const html = EL.highlight(src + '\n', lang);
        const lines = html.split('\n');
        lines.pop();
        const errs = errorLines[tab];
        hl.innerHTML = lines.map((l, i) => '<span class="hs-l' + (errs.has(i + 1) ? ' err' : '') + '">' + (l || ' ') + '</span>').join('');
        let g = '';
        for (let i = 1; i <= lines.length; i++) g += '<b' + (errs.has(i) ? ' class="err"' : '') + '>' + i + '</b>';
        gutIn.innerHTML = g;
        gut.style.width = (String(lines.length).length * 8.2 + 16) + 'px';
        syncScroll();
      }
      function syncScroll() {
        hl.style.transform = 'translate(' + -ta.scrollLeft + 'px,' + -ta.scrollTop + 'px)';
        gutIn.style.transform = 'translateY(' + -ta.scrollTop + 'px)';
      }
      ta.addEventListener('scroll', syncScroll);
      ta.addEventListener('input', () => {
        if (ta.value.indexOf('\t') >= 0) {
          // pasted tab characters become two spaces, so the colored text stays exactly under the caret
          const at = ta.value.slice(0, ta.selectionStart).replace(/\t/g, '  ').length;
          ta.value = ta.value.replace(/\t/g, '  ');
          ta.setSelectionRange(at, at);
        }
        code[lang][tab] = ta.value;
        if (errorLines[tab].size) errorLines[tab] = new Set();
        renderHL();
        persistSoon();
        syncStatus();
        emitSoon();
      });
      let escArmed = false;
      ta.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { escArmed = true; return; }
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          run(true);
          return;
        }
        if (e.key === 'Tab' && !escArmed && !ta.readOnly) {
          e.preventDefault();
          const s = ta.selectionStart, en = ta.selectionEnd, v = ta.value;
          if (s !== en && v.slice(s, en).includes('\n') || e.shiftKey) {
            // indent / outdent the selected lines
            const ls = v.lastIndexOf('\n', s - 1) + 1;
            const block = v.slice(ls, en);
            const out = block.split('\n').map((l) => (e.shiftKey ? l.replace(/^ {1,2}/, '') : '  ' + l)).join('\n');
            ta.setRangeText(out, ls, en, 'select');
          } else ta.setRangeText('  ', s, en, 'end');
          ta.dispatchEvent(new Event('input'));
          return;
        }
        escArmed = false;
        if (e.key === 'Enter' && !e.shiftKey && !ta.readOnly) {
          // keep the indentation of the current line
          const s = ta.selectionStart, v = ta.value;
          const ls = v.lastIndexOf('\n', s - 1) + 1;
          const ind = /^[ \t]*/.exec(v.slice(ls, s))[0];
          if (ind) {
            e.preventDefault();
            ta.setRangeText('\n' + ind, s, ta.selectionEnd, 'end');
            ta.dispatchEvent(new Event('input'));
          }
        }
      });
      function setTab(t) {
        tab = t;
        syncEditor();
        if (layout === 'both') renderBoth();
        syncButtons();
      }
      function syncEditor() {
        ta.value = code[lang][tab];
        ta.scrollTop = 0;
        ta.scrollLeft = 0;
        sizeEditor();
        renderHL();
        syncStatus();
      }
      function syncStatus() {
        // "edited" is about what the learner changed here, so a lab's own starting code does not count
        const changed = persist ? edited() : code[lang][tab] !== startText(lang, tab);
        edStat.textContent = changed ? 'edited' + (persist ? ' · kept in this browser' : '') : LNAME[lang] + ' · ' + (tab === 'design' ? 'the circuit' : 'drives and checks it');
        resetBtn.disabled = !edited() && !customCode;
      }
      function renderBoth() {
        LANGS.forEach(([v]) => {
          paneEls[v].innerHTML = EL.highlight(code[v][tab], v);
        });
      }
      function gotoLine(file, ln, col) {
        if (layout === 'both') setLayout('edit');
        if (file && file !== tab) setTab(file);
        const lines = ta.value.split('\n');
        ln = Math.max(1, Math.min(ln || 1, lines.length));
        let pos = 0;
        for (let i = 0; i < ln - 1; i++) pos += lines[i].length + 1;
        const end = pos + lines[ln - 1].length;
        ta.focus({ preventScroll: true });
        ta.setSelectionRange(pos, end);
        const lh = parseFloat(getComputedStyle(ta).lineHeight) || 20;
        ta.scrollTop = Math.max(0, (ln - 1) * lh - ta.clientHeight / 2);
        syncScroll();
        if (ed.getBoundingClientRect && ed.scrollIntoView) {
          const r = ed.getBoundingClientRect();
          if (r.top < 0 || r.bottom > window.innerHeight) ed.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
      }

      /* ======================================================== run */
      function run(user) {
        const langs = layout === 'both' ? ['vhdl', 'verilog'] : [lang];
        for (const lg of langs) {
          const files = [{ name: 'design', text: code[lg].design }, { name: 'tb', text: code[lg].tb }];
          let r;
          try {
            r = H.run(files, lg, { limit: simNs * 1000 });
          } catch (e) {
            r = { ok: false, errors: [new H.HdlError('Internal error: ' + e.message)], warnings: [] };
          }
          result[lg] = r;
          ranCode[lg] = code[lg].design + '\u0000' + code[lg].tb;
        }
        cursor = null;
        showResult(true);
        if (user && res && res.ok && !res.run.error && showWave && narrow && wvCard.scrollIntoView) {
          const r = wvCard.getBoundingClientRect();
          if (r.top > window.innerHeight * 0.7) wvCard.scrollIntoView({ block: 'start', behavior: 'smooth' });
        }
        emit();
      }
      function showResult(fresh) {
        res = result[lang];
        errorLines = { design: new Set(), tb: new Set() };
        errBox.innerHTML = '';
        warnBox.innerHTML = '';
        errBox.hidden = true;
        warnBox.hidden = true;
        if (res && !res.ok) {
          const list = res.errors.slice(0, 12);
          errBox.appendChild(h('h4', list.length === 1 ? 'The code has a mistake. Fix it and press Run again.' : 'The code has ' + res.errors.length + ' mistakes. Fix them and press Run again.'));
          list.forEach((e) => {
            if (e.ln && (e.file === 'design' || e.file === 'tb')) errorLines[e.file].add(e.ln);
            errBox.appendChild(errItem(e));
          });
          errBox.hidden = false;
        } else if (res && res.run && res.run.error) {
          const e = res.run.error;
          if (e.ln && (e.file === 'design' || e.file === 'tb')) errorLines[e.file].add(e.ln);
          errBox.appendChild(h('h4', 'The simulation stopped with an error.'));
          errBox.appendChild(errItem(e));
          errBox.hidden = false;
        }
        if (res && res.ok && res.warnings && res.warnings.length) {
          warnBox.textContent = 'Note: ' + res.warnings.slice(0, 3).map((w) => w.msg || w.message || String(w)).join(' ');
          warnBox.hidden = !showEditor;
        }
        if (showEditor) renderHL();
        buildRows();
        if (fresh || !view.span) fitView(true);
        renderConsole();
        syncButtons();
        if (cv) cv.redraw();
      }
      function errItem(e) {
        const where = (e.file === 'tb' ? 'Testbench' : e.file === 'design' ? 'Design' : '') + (e.ln ? (e.file ? ', line ' : 'Line ') + e.ln : '');
        const b = h('button.hs-err', { type: 'button' }, where ? h('span.hs-where', where) : null, h('span', e.message));
        b.addEventListener('click', () => {
          if (e.ln && showEditor) gotoLine(e.file === 'tb' ? 'tb' : 'design', e.ln, e.col);
        });
        return b;
      }

      /* ======================================================== console */
      function renderConsole() {
        conList.innerHTML = '';
        conSum.className = 'hs-sum';
        if (!res) {
          conList.appendChild(h('div.hs-empty', 'Press Run to simulate.'));
          conSum.textContent = '';
          return;
        }
        if (!res.ok) {
          conList.appendChild(h('div.hs-empty', 'Nothing ran: fix the mistakes in the code first.'));
          conSum.textContent = '';
          return;
        }
        const r = res.run;
        const msgs = r.messages;
        if (!msgs.length) conList.appendChild(h('div.hs-empty', 'No messages. (report and assert in VHDL, $display in Verilog print here.)'));
        msgs.slice(0, 400).forEach((m) => {
          const b = h('button.hs-msg' + (m.fail ? '.fail' : m.sev === 'warning' ? '.warning' : ''), { type: 'button', title: 'Move the cursor to ' + nsText(m.t) },
            h('span.hs-t', nsText(m.t)), h('span.hs-x', m.text));
          b.addEventListener('click', () => {
            setCursor(m.t, true);
            emit();
          });
          conList.appendChild(b);
        });
        if (msgs.length > 400) conList.appendChild(h('div.hs-empty', '… and ' + (msgs.length - 400) + ' more messages.'));
        const why = r.error ? 'Stopped by an error at ' + nsText(r.endTime) : r.reason === 'finish' ? 'Finished at ' + nsText(r.endTime) + ' ($finish)' : r.reason === 'stop' ? 'Stopped at ' + nsText(r.endTime) : r.reason === 'failure' ? 'Stopped by a failure at ' + nsText(r.endTime) : r.reason === 'limit' ? 'Ran for ' + nsText(r.endTime) + ' (the time limit)' : 'Finished at ' + nsText(r.endTime) + ': nothing left to do';
        const fails = r.failures;
        conSum.textContent = why + (fails ? ' · ' + fails + (fails === 1 ? ' failure' : ' failures') : r.error ? '' : ' · no failures reported');
        conSum.classList.add(fails || r.error ? 'bad' : 'good');
      }

      /* ======================================================== waveform viewer */
      let rows = [];
      const view = { t0: 0, span: 0 };
      let scrollY = 0;
      const ROW = 30, AXIS = 24, GROUP = 28;
      let colW = 160;
      const fullName = (e) => e.full;

      function buildRows() {
        rows = [];
        if (!res || !res.ok) return;
        const m = res.model;
        const entryOk = (e) => e.sig && e.kind !== 'var' && e.kind !== 'hidden' && e.sig.ht;
        if (wantSignals && wantSignals.length) {
          const byLower = new Map();
          m.groups.forEach((g) => g.entries.forEach((e) => byLower.set(e.full.toLowerCase(), e)));
          wantSignals.forEach((n) => {
            const e = byLower.get(String(n).toLowerCase());
            // a signal from inside the design keeps its path (dut.count), so two rows cannot look alike
            if (e && entryOk(e)) rows.push({ type: 'sig', e, depth: 0, label: e.full });
          });
          if (rows.length) return;
        }
        if (!openGroups.size && m.groups.length > 1 && !openGroups.touched) {
          // nothing chosen yet: the testbench is open, the design closed
        }
        m.groups.forEach((g, gi) => {
          if (gi > 0) {
            // visible only when every parent block is open
            const parts = g.path.split('.');
            for (let k = 1; k < parts.length; k++) if (!openGroups.has(parts.slice(0, k).join('.'))) return;
            rows.push({ type: 'group', g, depth: parts.length - 1, open: openGroups.has(g.path) });
            if (!openGroups.has(g.path)) return;
          }
          g.entries.forEach((e) => {
            if (entryOk(e)) rows.push({ type: 'sig', e, depth: gi > 0 ? g.path.split('.').length : 0 });
          });
        });
      }
      const contentH = () => rows.reduce((a, r) => a + (r.type === 'group' ? GROUP : ROW), 0);
      const canvasH = (w) => {
        const want = AXIS + Math.max(contentH(), ROW * 3) + 8;
        let max = params.height && !showEditor ? Number(params.height) : onPage ? 520 : 420;
        if (box.closest('.sim-maxed')) max = Math.max(max, window.innerHeight * 0.6);
        void w;
        return Math.max(150, Math.min(max, want));
      };
      let cv = null;
      if (showWave) {
        cv = ctx.canvas({ parent: wvHost, height: canvasH });
        cv.cv.tabIndex = 0;
        cv.cv.setAttribute('role', 'img');
        cv.cv.setAttribute('aria-label', 'Waveform. Left and right arrows move the cursor between changes, plus and minus zoom.');
        cv.onResize(() => draw());
        cv.redraw = () => {
          const want = canvasH(cv.W);
          if (Math.abs(want - cv.H) > 1) cv.fit();
          draw();
        };
      }
      const endPs = () => (res && res.ok ? Math.max(res.run.endTime, 1000) : 1000);
      function fitView(keepCursor) {
        view.t0 = 0;
        view.span = endPs();
        if (!keepCursor) { /* keep the cursor */ }
        syncScrollBar();
        if (cv) cv.redraw();
      }
      function clampView() {
        const end = endPs();
        view.span = Math.max(Math.min(view.span, end * 1.0), Math.min(1000, end));
        view.t0 = Math.max(0, Math.min(view.t0, end - view.span));
      }
      function zoomBy(f, atX) {
        const ww = cv ? cv.W - colW : 400;
        const frac = atX == null ? (cursor != null && cursor >= view.t0 && cursor <= view.t0 + view.span ? (cursor - view.t0) / view.span : 0.5) : Math.max(0, Math.min(1, (atX - colW) / ww));
        const tAt = view.t0 + frac * view.span;
        view.span *= f;
        clampView();
        view.t0 = tAt - frac * view.span;
        clampView();
        syncScrollBar();
        if (cv) cv.redraw();
      }
      function syncScrollBar() {
        if (res) emitSoon(); // zoom and pan change state().zoom
        const end = endPs();
        const room = end - view.span;
        scrollIn.disabled = room <= 0;
        scrollIn.value = room > 0 ? String(Math.round((view.t0 / room) * 1000)) : '0';
        wvScroll.style.display = room > 0 ? '' : 'none';
        zoomIn.disabled = !res || !res.ok;
        zoomOut.disabled = !res || !res.ok || room <= 0;
        zoomFit.disabled = zoomOut.disabled;
      }
      scrollIn.addEventListener('input', () => {
        const room = endPs() - view.span;
        view.t0 = room > 0 ? (Number(scrollIn.value) / 1000) * room : 0;
        if (cv) cv.redraw();
      });
      /** A click at time t: snap to a value change within a few pixels, else round to the screen resolution. */
      function snapTime(t) {
        const ww = cv ? cv.W - colW : 400;
        const tol = (6 / ww) * view.span;
        let best = null;
        rows.forEach((r) => {
          if (r.type !== 'sig' || !r.e.sig.ht) return;
          const s = r.e.sig, i = H.histIndex(s, t);
          [i, i + 1].forEach((k) => {
            if (k > 0 && k < s.ht.length && Math.abs(s.ht[k] - t) <= tol && (best == null || Math.abs(s.ht[k] - t) < Math.abs(best - t))) best = s.ht[k];
          });
        });
        if (best != null) return best;
        const res1 = niceStep(view.span / ww);
        return Math.round(t / res1) * res1;
      }
      function setCursor(t, reveal) {
        if (!res || !res.ok) return;
        cursor = Math.max(0, Math.min(endPs(), Math.round(t)));
        if (reveal && (cursor < view.t0 || cursor > view.t0 + view.span)) {
          view.t0 = cursor - view.span / 2;
          clampView();
          syncScrollBar();
        }
        if (cv) cv.redraw();
      }
      const radixOf = (e) => {
        const r = radix.get(fullName(e));
        if (r) return r;
        const ex = H.example(exId);
        const key = fullName(e).toLowerCase();
        const hint = ex && ex.radix && Object.prototype.hasOwnProperty.call(ex.radix, key) ? ex.radix[key] : null;
        return hint && !isBit(e.sig) && !e.sig.isNum ? hint : H.defaultRadix(e.sig);
      };
      const isBit = (s) => !s.isNum && s.width === 1 && (s.type.bit || s.type.k === 'bits');
      const valText = (e, t) => H.textAt(e.sig, t, radixOf(e), res.model.lang);

      function niceStep(ps) {
        // smallest 1-2-5 step (in ps) at least ps
        let p = 1;
        while (p * 10 <= ps) p *= 10;
        for (const m of [1, 2, 5, 10]) if (p * m >= ps) return p * m;
        return p * 10;
      }
      function clockSig() {
        if (!res || !res.ok) return null;
        const g = res.model.groups[0];
        const e = g.entries.find((x) => /^(clk|clock|clk_i|sys_clk|clk_in)$/i.test(x.name) && x.sig && isBit(x.sig));
        return e ? e.sig : null;
      }

      function draw() {
        if (!cv) return;
        const g = cv.g, W = cv.W, Hh = cv.H, t = ctx.theme();
        cv.clear(t.simBg);
        colW = Math.round(Math.max(narrow ? 108 : 130, Math.min(narrow ? W * 0.42 : 230, W * 0.3)));
        const ww = W - colW;
        g.font = '600 12px ' + t.font;
        g.textBaseline = 'middle';
        if (!res || !res.ok || !rows.length) {
          g.fillStyle = t.muted;
          g.textAlign = 'center';
          g.font = '500 13px ' + t.font;
          g.fillText(!res ? 'Press Run to see the waveforms.' : !res.ok ? 'Fix the mistakes in the code, then press Run.' : 'No signals to show.', W / 2, Hh / 2);
          curOut.textContent = '';
          return;
        }
        clampView();
        const t0 = view.t0, span = view.span, t1 = t0 + span;
        const X = (tt) => colW + ((tt - t0) / span) * ww;
        const T = (x) => t0 + ((x - colW) / ww) * span;
        const maxScroll = Math.max(0, contentH() - (Hh - AXIS));
        scrollY = Math.max(0, Math.min(scrollY, maxScroll));
        const lang = res.model.lang;

        // grid + axis
        const step = niceStep((span / ww) * 70);
        g.strokeStyle = t.grid;
        g.lineWidth = 1;
        g.fillStyle = t.muted;
        g.textAlign = 'center';
        g.font = '500 11px ' + t.mono;
        for (let k = Math.ceil(t0 / step) * step; k <= t1; k += step) {
          const x = Math.round(X(k)) + 0.5;
          g.globalAlpha = 0.6;
          g.beginPath();
          g.moveTo(x, AXIS - 5);
          g.lineTo(x, Hh);
          g.stroke();
          g.globalAlpha = 1;
          const lab = nsText(k).replace(' ns', '');
          if (x - colW > 14 && W - x > 14) g.fillText(lab, x, 10);
        }
        g.textAlign = 'right';
        g.fillText('ns', colW - 6, 10);
        // clock-edge markers
        const ck = clockSig();
        if (ck && ck.ht) {
          let i = Math.max(1, H.histIndex(ck, t0));
          let lastX = -99;
          g.save();
          g.setLineDash([2, 4]);
          g.strokeStyle = t.digital;
          g.globalAlpha = 0.28;
          g.beginPath();
          for (; i < ck.ht.length && ck.ht[i] <= t1; i++) {
            const up = (ck.ha[i] & 1) && !(ck.hb[i] & 1) && !((ck.ha[i - 1] & 1) && !(ck.hb[i - 1] & 1));
            if (!up) continue;
            const x = Math.round(X(ck.ht[i])) + 0.5;
            if (x - lastX < 6) continue;
            lastX = x;
            g.moveTo(x, AXIS);
            g.lineTo(x, Hh);
          }
          g.stroke();
          g.restore();
        }
        g.strokeStyle = t.line;
        g.beginPath();
        g.moveTo(0, AXIS + 0.5);
        g.lineTo(W, AXIS + 0.5);
        g.moveTo(colW + 0.5, 0);
        g.lineTo(colW + 0.5, Hh);
        g.stroke();

        // rows
        g.save();
        g.beginPath();
        g.rect(0, AXIS + 1, W, Hh - AXIS - 1);
        g.clip();
        let y = AXIS - scrollY;
        const curT = cursor != null ? cursor : res.run.endTime;
        rows.forEach((r) => {
          const rh = r.type === 'group' ? GROUP : ROW;
          r.y = y;
          r.h = rh;
          if (y + rh >= AXIS && y <= Hh) {
            if (r.type === 'group') drawGroup(g, t, r, y, W);
            else drawSig(g, t, r, y, X, T, t0, t1, ww, curT, lang);
          }
          y += rh;
        });
        g.restore();
        // cursor
        if (cursor != null && cursor >= t0 && cursor <= t1) {
          const x = Math.round(X(cursor)) + 0.5;
          g.strokeStyle = t.accent;
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(x, AXIS - 2);
          g.lineTo(x, Hh);
          g.stroke();
          const lab = nsText(cursor);
          g.font = '700 11px ' + t.mono;
          const tw = g.measureText(lab).width + 10;
          let lx = Math.min(W - tw - 1, Math.max(colW + 1, x - tw / 2));
          g.fillStyle = t.accent;
          roundRect(g, lx, 2, tw, 17, 5);
          g.fill();
          g.fillStyle = t.dark ? '#0b1020' : '#fff';
          g.textAlign = 'left';
          g.fillText(lab, lx + 5, 11);
        }
        // scroll hint
        if (maxScroll > 0) {
          const trackH = Hh - AXIS - 4, thumb = Math.max(20, (trackH * (Hh - AXIS)) / contentH());
          const ty = AXIS + 2 + ((trackH - thumb) * scrollY) / maxScroll;
          g.fillStyle = t.muted;
          g.globalAlpha = 0.45;
          roundRect(g, W - 5, ty, 3, thumb, 2);
          g.fill();
          g.globalAlpha = 1;
        }
        curOut.textContent = cursor != null ? 'Cursor ' + nsText(cursor) : 'Values at the end (' + nsText(res.run.endTime) + ')';
      }
      function roundRect(g, x, y, w, hh, r) {
        g.beginPath();
        g.moveTo(x + r, y);
        g.arcTo(x + w, y, x + w, y + hh, r);
        g.arcTo(x + w, y + hh, x, y + hh, r);
        g.arcTo(x, y + hh, x, y, r);
        g.arcTo(x, y, x + w, y, r);
        g.closePath();
      }
      function fitText(g, s, w) {
        if (g.measureText(s).width <= w) return s;
        while (s.length > 1 && g.measureText(s + '…').width > w) s = s.slice(0, -1);
        return s + '…';
      }
      function drawGroup(g, t, r, y, W) {
        g.fillStyle = t.panel;
        g.globalAlpha = 0.8;
        g.fillRect(0, y + 1, W, r.h - 2);
        g.globalAlpha = 1;
        const x0 = 8 + r.depth * 12;
        g.fillStyle = t.ink;
        g.font = '700 12px ' + t.font;
        g.textAlign = 'left';
        g.fillText((r.open ? '▾ ' : '▸ ') + fitText(g, r.g.label + (r.g.unit ? ': ' + r.g.unit : ''), colW + 200), x0, y + r.h / 2);
        g.fillStyle = t.muted;
        g.font = '500 11px ' + t.font;
        const lab = r.open ? 'click to close' : 'signals inside the design: click to open';
        const tx = Math.max(colW + 8, x0 + g.measureText(r.g.label + (r.g.unit ? ': ' + r.g.unit : '')).width + 40);
        if (tx < W - 40) g.fillText(fitText(g, lab, W - tx - 8), tx, y + r.h / 2);
      }
      function drawSig(g, t, r, y, X, T, t0, t1, ww, curT, lang) {
        const e = r.e, s = e.sig;
        const top = y + 6, bot = y + ROW - 6, mid = y + ROW / 2;
        // separator
        g.strokeStyle = t.grid;
        g.globalAlpha = 0.5;
        g.beginPath();
        g.moveTo(0, y + ROW - 0.5);
        g.lineTo(cv.W, y + ROW - 0.5);
        g.stroke();
        g.globalAlpha = 1;
        // name + value at the cursor
        const val = valText(e, curT);
        g.font = '700 11.5px ' + t.mono;
        const vw = Math.min(g.measureText(val).width, colW * 0.55);
        const nameX = 6 + r.depth * 10;
        g.font = '600 12px ' + t.font;
        g.textAlign = 'left';
        g.fillStyle = t.ink;
        const nm = r.label || e.name;
        g.fillText(fitText(g, nm, colW - nameX - vw - 14), nameX, mid);
        g.font = '700 11.5px ' + t.mono;
        g.textAlign = 'right';
        const cv0 = s.isNum ? null : H.valueAt(s, curT);
        g.fillStyle = cv0 && (cv0.b || cv0.u) ? t.bad : t.accent;
        g.fillText(fitText(g, val, colW * 0.55), colW - 6, mid);
        // the wave
        if (!s.ht || !s.ht.length) return;
        g.save();
        g.beginPath();
        g.rect(colW + 1, y, ww - 1, ROW);
        g.clip();
        let i = Math.max(0, H.histIndex(s, t0));
        const n = s.ht.length;
        const end = res.run.endTime;
        const bit = isBit(s);
        let denseFrom = null;
        const flushDense = (xa, xb) => {
          g.fillStyle = t.digital;
          g.globalAlpha = 0.35;
          g.fillRect(xa, top, Math.max(1, xb - xa), bot - top);
          g.globalAlpha = 1;
        };
        let prevKind = null;
        for (; i < n; i++) {
          const ta = Math.max(s.ht[i], t0);
          if (ta > t1) break;
          const tb = Math.min(i + 1 < n ? s.ht[i + 1] : end, t1);
          if (tb < ta) continue;
          const xa = X(ta), xb = X(tb);
          if (xb - xa < 1.5 && i + 1 < n) {
            if (denseFrom == null) denseFrom = xa;
            continue;
          }
          if (denseFrom != null) {
            flushDense(denseFrom, xa);
            denseFrom = null;
            prevKind = null;
          }
          if (bit) prevKind = drawBit(g, t, s, i, xa, xb, top, bot, mid, prevKind);
          else drawBus(g, t, e, i, xa, xb, top, bot, mid, lang);
        }
        if (denseFrom != null) flushDense(denseFrom, X(Math.min(end, t1)));
        g.restore();
      }
      function bitState(s, i) {
        if (s.hu && (s.hu[i] & 1)) return 'u';
        const b = s.hb[i] & 1, a = s.ha[i] & 1;
        return b ? (a ? 'x' : 'z') : a ? '1' : '0';
      }
      function drawBit(g, t, s, i, xa, xb, top, bot, mid, prevKind) {
        const k = bitState(s, i);
        g.lineWidth = 1.6;
        const yy = k === '1' ? top : k === '0' ? bot : mid;
        if (k === 'x' || k === 'u') {
          g.fillStyle = t.bad;
          g.globalAlpha = 0.22;
          g.fillRect(xa, top, xb - xa, bot - top);
          g.globalAlpha = 1;
          g.strokeStyle = t.bad;
          g.beginPath();
          g.moveTo(xa, top);
          g.lineTo(xb, top);
          g.moveTo(xa, bot);
          g.lineTo(xb, bot);
          g.stroke();
        } else {
          if (k === '1') {
            g.fillStyle = t.digital;
            g.globalAlpha = 0.13;
            g.fillRect(xa, top, xb - xa, bot - top);
            g.globalAlpha = 1;
          }
          g.strokeStyle = k === 'z' ? t.warn : t.digital;
          g.beginPath();
          g.moveTo(xa, yy);
          g.lineTo(xb, yy);
          g.stroke();
        }
        // the edge from the previous level
        if (prevKind != null && prevKind !== k) {
          g.strokeStyle = k === 'x' || k === 'u' || prevKind === 'x' || prevKind === 'u' ? t.bad : t.digital;
          g.beginPath();
          g.moveTo(Math.round(xa) + 0.5, top);
          g.lineTo(Math.round(xa) + 0.5, bot);
          g.stroke();
        }
        return k;
      }
      function drawBus(g, t, e, i, xa, xb, top, bot, mid, lang) {
        const s = e.sig;
        const m = s.isNum ? 0 : H.V.MASK(s.width);
        const unk = !s.isNum && (((s.hb[i] & m) >>> 0) !== 0 || !!(s.hu && s.hu[i]));
        const allZ = unk && ((s.hb[i] & m) >>> 0) === m && !(s.ha[i] & m) && !(s.hu && s.hu[i]);
        const sl = Math.min(4, (xb - xa) / 3);
        g.lineWidth = 1.3;
        g.beginPath();
        g.moveTo(xa, mid);
        g.lineTo(xa + sl, top);
        g.lineTo(xb - sl, top);
        g.lineTo(xb, mid);
        g.lineTo(xb - sl, bot);
        g.lineTo(xa + sl, bot);
        g.closePath();
        if (allZ) {
          g.strokeStyle = t.warn;
          g.beginPath();
          g.moveTo(xa, mid);
          g.lineTo(xb, mid);
          g.stroke();
        } else {
          g.fillStyle = unk ? t.bad : t.digital;
          g.globalAlpha = unk ? 0.22 : 0.1;
          g.fill();
          g.globalAlpha = 1;
          g.strokeStyle = unk ? t.bad : t.digital;
          g.stroke();
        }
        const w = xb - xa - 2 * sl - 4;
        if (w > 10) {
          const v = H.textAt(s, s.ht[i], radixOf(e), lang);
          g.font = '600 11px ' + t.mono;
          g.fillStyle = unk && !allZ ? t.bad : t.ink;
          g.textAlign = 'center';
          const txt = fitText(g, v, w);
          if (txt !== '…') g.fillText(txt, (Math.max(xa, colW) + xb) / 2 > xa + sl ? (xa + xb) / 2 : xa + sl + w / 2, mid + 0.5);
        }
      }

      /* ---------------------------------------------- waveform input */
      const pointers = new Map();
      let gesture = null;
      const rowAt = (y) => rows.find((r) => r.y != null && y >= r.y && y < r.y + r.h && y > AXIS);
      if (cv) {
        const c = cv.cv;
        c.addEventListener('pointerdown', (e) => {
          if (!res || !res.ok) return;
          const p = cv.pos(e);
          pointers.set(e.pointerId, p);
          try { c.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
          if (pointers.size === 2) {
            const [a, b] = [...pointers.values()];
            gesture = { type: 'pinch', d: Math.abs(a.x - b.x) || 1, span: view.span, t0: view.t0, cx: (a.x + b.x) / 2 };
            return;
          }
          if (p.x < colW) {
            const r = rowAt(p.y);
            gesture = { type: 'names', x: p.x, y: p.y, sy: scrollY, row: r, moved: false };
            return;
          }
          if (e.pointerType === 'mouse' && !e.shiftKey && p.y > AXIS) {
            gesture = { type: 'cursor' };
            setCursor(snapTime(view.t0 + ((p.x - colW) / (cv.W - colW)) * view.span));
          } else gesture = { type: 'pan', x: p.x, y: p.y, t0: view.t0, sy: scrollY, moved: false };
        });
        c.addEventListener('pointermove', (e) => {
          if (!pointers.has(e.pointerId) || !gesture) return;
          const p = cv.pos(e);
          pointers.set(e.pointerId, p);
          const ww = cv.W - colW;
          if (gesture.type === 'pinch' && pointers.size === 2) {
            const [a, b] = [...pointers.values()];
            const d = Math.abs(a.x - b.x) || 1;
            const frac = (gesture.cx - colW) / ww;
            const tAt = gesture.t0 + frac * gesture.span;
            view.span = gesture.span * (gesture.d / d);
            clampView();
            view.t0 = tAt - frac * view.span;
            clampView();
            syncScrollBar();
            cv.redraw();
          } else if (gesture.type === 'cursor') {
            setCursor(snapTime(view.t0 + ((Math.max(colW, p.x) - colW) / ww) * view.span));
          } else if (gesture.type === 'pan' || gesture.type === 'names') {
            const dx = p.x - gesture.x, dy = p.y - gesture.y;
            if (Math.abs(dx) + Math.abs(dy) > 6) gesture.moved = true;
            if (!gesture.moved) return;
            if (gesture.type === 'pan') {
              view.t0 = gesture.t0 - (dx / ww) * view.span;
              clampView();
              syncScrollBar();
            }
            scrollY = gesture.sy - dy;
            cv.redraw();
          }
        });
        const up = (e) => {
          if (!pointers.has(e.pointerId)) return;
          const p = cv.pos(e);
          pointers.delete(e.pointerId);
          const gs = gesture;
          if (pointers.size === 0) gesture = null;
          if (!gs) return;
          if (gs.type === 'pan' && !gs.moved && p.y > AXIS) {
            setCursor(snapTime(view.t0 + ((p.x - colW) / (cv.W - colW)) * view.span));
          }
          if (gs.type === 'names' && !gs.moved && gs.row) {
            const r = gs.row;
            if (r.type === 'group') {
              if (openGroups.has(r.g.path)) openGroups.delete(r.g.path);
              else openGroups.add(r.g.path);
              buildRows();
              cv.redraw();
              emit();
            } else if (!isBit(r.e.sig) && !r.e.sig.isNum) openRadixMenu(r, p);
          }
          if (gs.type === 'cursor' || (gs.type === 'pan' && !gs.moved)) emit();
        };
        c.addEventListener('pointerup', up);
        c.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); gesture = null; });
        c.addEventListener('wheel', (e) => {
          if (!res || !res.ok) return;
          const p = cv.pos(e);
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            zoomBy(Math.exp(e.deltaY * 0.01), p.x);
            return;
          }
          if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
            e.preventDefault();
            view.t0 += ((e.shiftKey ? e.deltaY : e.deltaX) / (cv.W - colW)) * view.span;
            clampView();
            syncScrollBar();
            cv.redraw();
            return;
          }
          const maxScroll = Math.max(0, contentH() - (cv.H - AXIS));
          if (maxScroll > 0 && ((e.deltaY > 0 && scrollY < maxScroll) || (e.deltaY < 0 && scrollY > 0))) {
            e.preventDefault();
            scrollY += e.deltaY;
            cv.redraw();
          }
        }, { passive: false });
        c.addEventListener('keydown', (e) => {
          if (!res || !res.ok) return;
          const k = e.key;
          if (k === '+' || k === '=') zoomBy(0.5);
          else if (k === '-' || k === '_') zoomBy(2);
          else if (k === 'ArrowRight' || k === 'ArrowLeft') {
            const tNow = cursor != null ? cursor : k === 'ArrowRight' ? -1 : res.run.endTime + 1;
            setCursor(nextChange(tNow, k === 'ArrowRight' ? 1 : -1), true);
            emit();
          } else if (k === 'Home') { setCursor(0, true); emit(); }
          else if (k === 'End') { setCursor(res.run.endTime, true); emit(); }
          else if (k === 'ArrowDown' || k === 'ArrowUp') { scrollY += k === 'ArrowDown' ? ROW : -ROW; cv.redraw(); }
          else return;
          e.preventDefault();
        });
      }
      function nextChange(tNow, dir) {
        let best = null;
        rows.forEach((r) => {
          if (r.type !== 'sig' || !r.e.sig.ht) return;
          const ht = r.e.sig.ht;
          if (dir > 0) {
            for (let i = Math.max(0, H.histIndex(r.e.sig, tNow)); i < ht.length; i++) if (ht[i] > tNow) { if (best == null || ht[i] < best) best = ht[i]; break; }
          } else {
            for (let i = Math.min(ht.length - 1, H.histIndex(r.e.sig, tNow)); i >= 0; i--) if (ht[i] < tNow) { if (best == null || ht[i] > best) best = ht[i]; break; }
          }
        });
        return best == null ? (dir > 0 ? res.run.endTime : 0) : best;
      }
      let menu = null;
      function closeMenu() {
        if (menu) menu.remove();
        menu = null;
        document.removeEventListener('pointerdown', outside, true);
      }
      function outside(e) {
        if (menu && !menu.contains(e.target)) closeMenu();
      }
      function openRadixMenu(r, p) {
        closeMenu();
        const cur = radixOf(r.e);
        menu = h('div.hs-menu', { role: 'menu' }, h('b', r.e.name + ': show as'));
        RADIX.forEach(([v, l]) => {
          const b = h('button', { type: 'button', role: 'menuitemradio', 'aria-checked': String(cur === v) }, l);
          b.addEventListener('click', () => {
            radix.set(fullName(r.e), v);
            closeMenu();
            cv.redraw();
            emit();
          });
          menu.appendChild(b);
        });
        wvHost.appendChild(menu);
        menu.style.left = Math.min(Math.max(4, p.x), wvHost.clientWidth - 180) + 'px';
        menu.style.top = Math.min(r.y + r.h, Math.max(0, wvHost.clientHeight - 170)) + 'px';
        setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
        const first = menu.querySelector('button[aria-checked=true]') || menu.querySelector('button');
        if (first) first.focus();
        menu.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeMenu(); cv.cv.focus(); } });
      }
      ctx.onCleanup(closeMenu);

      /* ======================================================== layout and language */
      function setLang(v) {
        if (v === 'both') return setLayout('both');
        lang = v;
        if (layout === 'both') layout = 'edit';
        refreshAll();
        if (persist) persistNow();
        // show the other language's last run, or run it now
        if (!result[lang] || ranCode[lang] !== code[lang].design + '\u0000' + code[lang].tb) run(false);
        else { showResult(true); emit(); }
      }
      function setLayout(v) {
        layout = v === 'both' ? 'both' : 'edit';
        refreshAll();
        if (persist) persistNow();
        if (layout === 'both') run(false);
        else emit();
      }
      function syncButtons() {
        langBtns.vhdl.setAttribute('aria-pressed', String(layout === 'edit' && lang === 'vhdl'));
        langBtns.verilog.setAttribute('aria-pressed', String(layout === 'edit' && lang === 'verilog'));
        langBtns.both.setAttribute('aria-pressed', String(layout === 'both'));
        LANGS.forEach(([v]) => wfBtn[v].setAttribute('aria-pressed', String(lang === v)));
        ['design', 'tb'].forEach((v) => {
          tabBtn[v].setAttribute('aria-selected', String(tab === v));
          bothTabBtn[v].setAttribute('aria-selected', String(tab === v));
          const n = errorLines[v].size;
          tabBtn[v].classList.toggle('hs-warn', n > 0);
          tabBtn[v].textContent = (v === 'design' ? 'Design' : 'Testbench') + (n ? ' (' + n + ')' : '');
        });
        exSel.value = exId;
        timeIn.value = simNs;
        langBtns.both.hidden = !showEditor;
      }
      function refreshAll() {
        const ex = H.example(exId);
        about.textContent = ex ? ex.about : '';
        about.hidden = !showEditor || customCode;
        edCard.hidden = layout === 'both';
        box.classList.toggle('hs-bm', layout === 'both');
        bothCard.hidden = layout !== 'both';
        syncEditor();
        if (layout === 'both') renderBoth();
        syncButtons();
      }
      function resetExample() {
        if (customCode) {
          // back to what the page supplied (a string or {vhdl, verilog}); a part it did not supply comes from the example
          const ex = exampleCode(exId, lang);
          code[lang].design = ex.design;
          code[lang].tb = ex.tb;
          putCode('design', params.code);
          putCode('tb', params.tb);
        } else {
          if (edited() && Date.now() - resetArmed > 3000) {
            resetArmed = Date.now();
            resetBtn.querySelector('span').textContent = 'Click again to reset';
            setTimeout(() => { if (resetBtn.isConnected) resetBtn.querySelector('span').textContent = 'Reset example'; }, 3000);
            return;
          }
          resetArmed = 0;
          resetBtn.querySelector('span').textContent = 'Reset example';
          const ex = exampleCode(exId, lang);
          code[lang].design = ex.design;
          code[lang].tb = ex.tb;
          simNs = H.example(exId).time;
        }
        persistNow();
        refreshAll();
        run(false);
      }

      /* ======================================================== state for labs */
      function sigEntries() {
        if (!res || !res.ok) return [];
        const out = [];
        res.model.groups.forEach((g) => g.entries.forEach((e) => { if (e.sig && e.kind !== 'var' && e.kind !== 'hidden' && e.sig.ht) out.push(e); }));
        return out;
      }
      function findEntry(name) {
        const n = String(name).toLowerCase();
        return sigEntries().find((e) => e.full.toLowerCase() === n) || null;
      }
      function valueAt(name, tNs, rdx) {
        const e = findEntry(name);
        if (!e) return null;
        const t = tNs == null ? res.run.endTime : Math.round(Number(tNs) * 1000);
        return H.textAt(e.sig, t, rdx || radixOf(e), res.model.lang);
      }
      function numAt(name, tNs, signed) {
        const e = findEntry(name);
        if (!e) return NaN;
        const t = tNs == null ? res.run.endTime : Math.round(Number(tNs) * 1000);
        const v = H.numAt(e.sig, t, !!signed);
        return v == null ? NaN : v;
      }
      /** Every change of a signal as [{t (ns), v (text), n (number or NaN)}], one entry per time step. */
      function changesOf(name, rdx) {
        const e = findEntry(name);
        if (!e) return [];
        const out = [];
        const ht = e.sig.ht || [];
        let last = null;
        for (let i = 0; i < ht.length; i++) {
          const t = ht[i];
          if (i + 1 < ht.length && ht[i + 1] === t) continue; // keep the settled value of each time step
          const v = H.textAt(e.sig, t, rdx || radixOf(e), res.model.lang);
          if (v === last) continue;
          last = v;
          const n = H.numAt(e.sig, t, false);
          out.push({ t: nsOf(t), v, n: n == null ? NaN : n });
        }
        return out;
      }
      function state() {
        const ok = !!(res && res.ok);
        const entries = sigEntries();
        const values = {}, cursorValues = {};
        const curT = cursor != null ? cursor : ok ? res.run.endTime : 0;
        // (defineProperty: a signal may be called __proto__, which a plain assignment would swallow)
        const put = (o, k, v) => Object.defineProperty(o, k, { value: v, enumerable: true, writable: true, configurable: true });
        if (ok) entries.forEach((e) => {
          put(values, e.full, H.textAt(e.sig, res.run.endTime, radixOf(e), res.model.lang));
          put(cursorValues, e.full, H.textAt(e.sig, curT, radixOf(e), res.model.lang));
        });
        const errs = res && !res.ok ? res.errors : res && res.run && res.run.error ? [res.run.error] : [];
        const ex = exampleCode(exId, lang);
        return {
          example: exId,
          lang,
          layout,
          edited: edited(),
          designEdited: code[lang].design !== ex.design,
          tbEdited: code[lang].tb !== ex.tb,
          stale: ranCode[lang] !== code[lang].design + '\u0000' + code[lang].tb,
          code: code[lang].design,
          tb: code[lang].tb,
          time: simNs,
          ran: !!res,
          ok: ok && !res.run.error,
          errors: errs.length,
          errorList: errs.map((e) => (e.file ? (e.file === 'tb' ? 'Testbench' : 'Design') + (e.ln ? ' line ' + e.ln : '') + ': ' : '') + e.message),
          errorLines: errs.filter((e) => e.ln).map((e) => e.ln),
          messages: ok ? res.run.messages.map((m) => nsText(m.t) + ': ' + m.text) : [],
          messageText: ok ? res.run.messages.map((m) => m.text) : [],
          failures: ok ? res.run.failures : 0,
          failTimes: ok ? res.run.messages.filter((m) => m.fail).map((m) => nsOf(m.t)) : [],
          simTime: ok ? nsOf(res.run.endTime) : 0,
          reason: ok ? res.run.reason : '',
          signals: entries.map((e) => e.full),
          values,
          cursor: cursor != null ? nsOf(cursor) : null,
          cursorValues,
          radix: Object.fromEntries(radix),
          open: Array.from(openGroups),
          zoom: ok && view.span ? [nsOf(view.t0), nsOf(view.t0 + view.span)] : null,
          value: (name, tNs, rdx) => (ok ? valueAt(name, tNs, rdx) : null),
          num: (name, tNs, signed) => (ok ? numAt(name, tNs, signed) : NaN),
          changes: (name, rdx) => (ok ? changesOf(name, rdx) : []),
        };
      }
      function emit() {
        ctx.emit(state());
      }

      /* ======================================================== start */
      measure();
      refreshAll();
      renderConsole();
      if (params.autorun !== false) run(false);
      else { buildRows(); if (cv) cv.redraw(); syncScrollBar(); emit(); }
      ctx.onCleanup(() => { clearTimeout(saveTimer); clearTimeout(emitTimer); persistNow(); });
      ctx.onSettings(() => { if (cv) cv.redraw(); });

      return {
        state,
        set(p) {
          p = p || {};
          let rerun = false;
          if (p.example && H.example(p.example) && p.example !== exId) {
            persistNow();
            loadExample(p.example);
            rerun = true;
          }
          if (p.lang === 'both' || p.layout === 'both') layout = 'both';
          else if (p.lang === 'vhdl' || p.lang === 'verilog') { lang = p.lang; layout = 'edit'; rerun = rerun || !result[lang]; }
          if (p.layout === 'edit') layout = 'edit';
          if (p.tab === 'design' || p.tab === 'tb') tab = p.tab;
          if (p.code != null && putCode('design', p.code)) rerun = true;
          if (p.tb != null && putCode('tb', p.tb)) rerun = true;
          if (p.reset) { const ex = exampleCode(exId, lang); code[lang].design = ex.design; code[lang].tb = ex.tb; rerun = true; }
          if (Number(p.time) > 0) { simNs = Math.min(MAX_NS, Math.round(Number(p.time))); rerun = true; }
          if (Array.isArray(p.signals)) { wantSignals = p.signals.map(String); }
          if (p.open) [].concat(p.open).forEach((g) => openGroups.add(String(g)));
          refreshAll();
          persistSoon();
          if (p.run || rerun) run(false);
          else { showResult(false); }
          if (p.radix) {
            if (typeof p.radix === 'string') sigEntries().forEach((e) => { if (!isBit(e.sig) && !e.sig.isNum) radix.set(e.full, p.radix); });
            else Object.keys(p.radix).forEach((k) => { const e = findEntry(k); if (e) radix.set(e.full, String(p.radix[k])); });
          }
          if (p.cursor != null && res && res.ok) setCursor(Number(p.cursor) * 1000, true);
          if (p.zoom && res && res.ok) {
            const [a, b] = p.zoom.map(Number);
            view.t0 = a * 1000;
            view.span = Math.max(1000, (b - a) * 1000);
            clampView();
            syncScrollBar();
          }
          if (cv) cv.redraw();
          emit();
        },
        destroy() {
          closeMenu();
        },
      };
    },
  });
})();
