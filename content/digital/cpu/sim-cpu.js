/* Sim: cpu-sim (tool) — the EO-8 CPU simulator: an assembler editor, listing with breakpoints, a datapath
 * drawing that shows every clock cycle's register transfer (active paths, values, control signals),
 * registers and flags, a memory map with a disassembler, and I/O (LEDs, display, switches, IRQ).
 * The instruction set, assembler and machine live in engine.js (EL.cpu); the examples in programs.js.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const C = EL.cpu;
  const D = EL.draw;
  const K = EL.blocksKit;
  const { h } = EL.util;
  const hex2 = C.hex2;
  /** A count with US thousands separators from five digits on (12,345; 1234 stays plain). */
  const nUS = (n) => (Math.abs(n) >= 10000 ? Number(n).toLocaleString('en-US') : String(n));

  const KEY_AUTO = 'el-cpu-autosave', KEY_SAVES = 'el-cpu-saves', KEY_HANDOFF = 'el-cpu-handoff';
  const SPEEDS = [0.5, 1, 2, 4, 10, 30, 100, 500, 2000];
  const PANELS = ['code', 'datapath', 'registers', 'memory', 'io'];
  const PHASES = [['fetch', 'Fetch'], ['decode', 'Decode'], ['execute', 'Execute'], ['memory', 'Memory'], ['interrupt', 'Interrupt']];

  /* ------------------------------------------------------------ style */
  const CSS = `
.cpu{display:flex;flex-direction:column;gap:8px;min-width:0}
.cpu-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.cpu-grp{display:inline-flex;align-items:center;gap:2px;padding:2px;background:var(--panel);border-radius:10px;flex-wrap:wrap}
.cpu-b{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-width:36px;height:36px;padding:0 9px;border:0;border-radius:8px;background:transparent;color:var(--ink-2);font:600 .82rem var(--font-body);cursor:pointer;white-space:nowrap}
.cpu-b:hover:not(:disabled){background:var(--bg);color:var(--ink)}
.cpu-b:disabled{opacity:.38;cursor:default}
.cpu-b:focus-visible,.cpu-sel:focus-visible,.cpu-sw:focus-visible,.cpu-tabs button:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.cpu-b .icon{width:18px;height:18px}
.cpu-b.pri{color:var(--cat)}
.cpu-b[aria-pressed=true]{background:var(--bg);color:var(--cat);box-shadow:0 1px 3px rgba(0,0,0,.12)}
.cpu-sel{height:34px;border:0;border-radius:8px;background:transparent;color:var(--ink);font:600 .82rem var(--font-body);padding:0 4px;max-width:230px;cursor:pointer}
.cpu-sel:hover{background:var(--bg)}
.cpu-speed{display:inline-flex;align-items:center;gap:6px;padding:0 8px;height:34px;font:600 .8rem var(--font-body);color:var(--ink-2)}
.cpu-speed input{width:96px;accent-color:var(--cat)}
.cpu-speed output{font:700 .8rem var(--font-mono);color:var(--ink);min-width:52px}
.cpu-stat{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;font:600 .8rem var(--font-body);color:var(--muted);padding:0 2px}
.cpu-stat b{font:700 .9rem var(--font-mono);color:var(--ink)}
.cpu-phase{display:inline-flex;align-items:center;gap:6px;padding:2px 10px;border-radius:99px;background:var(--digital-soft);color:var(--digital);font:700 .78rem var(--font-body);text-transform:uppercase;letter-spacing:.04em}
.cpu-phase.halt{background:var(--bad-soft);color:var(--bad)}
.cpu-phase.brk{background:var(--warn-soft);color:var(--warn)}
.cpu-cols{display:grid;gap:10px;align-items:start;min-width:0}
.cpu-col{display:flex;flex-direction:column;gap:10px;min-width:0}
.cpu-side{display:flex;flex-wrap:wrap;gap:10px;min-width:0}
.cpu-side>.cpu-card{flex:1 1 230px}
.cpu-card{background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:10px 12px;min-width:0}
.cpu-card>h4{margin:0 0 8px;font:700 .74rem var(--font-body);color:var(--muted);text-transform:uppercase;letter-spacing:.05em;display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-height:28px}
.cpu-card>h4 .sp{flex:1}
.cpu-tabs{display:inline-flex;gap:2px;padding:2px;background:var(--panel);border-radius:8px}
.cpu-tabs button{border:0;background:transparent;color:var(--ink-2);font:600 .8rem var(--font-body);padding:0 10px;min-height:30px;border-radius:6px;cursor:pointer;text-transform:none;letter-spacing:0}
.cpu-tabs button[aria-pressed=true]{background:var(--bg);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.12)}
.cpu-dp canvas{display:block;width:100%;border-radius:8px;background:var(--c-sim-bg)}
.cpu-dp{padding:8px}
.cpu-rtl{display:grid;gap:4px;margin-top:8px;padding:8px 10px;border-radius:8px;background:var(--panel);min-width:0}
.cpu-rtl .k{font:700 .72rem var(--font-body);color:var(--muted);text-transform:uppercase;letter-spacing:.05em}
.cpu-rtl .st{font:700 1.02rem var(--font-mono);color:var(--ink);overflow-wrap:anywhere}
.cpu-rtl .v{font:500 .86rem var(--font-mono);color:var(--ink-2);overflow-wrap:anywhere}
.cpu-rtl .sig{display:flex;flex-wrap:wrap;gap:4px}
.cpu-rtl .sig span{font:600 .74rem var(--font-mono);padding:1px 7px;border-radius:99px;background:var(--bg);border:1px solid var(--line);color:var(--ink-2)}
.cpu-rtl .last{font:500 .8rem var(--font-mono);color:var(--muted);overflow-wrap:anywhere}
.cpu-ed{display:flex;border-radius:8px;overflow:hidden;background:#0c1424;border:1px solid var(--line)}
.cpu-gut{flex:none;margin:0;padding:8px 6px 8px 8px;text-align:right;color:#5d6b82;font:13px/19.5px var(--font-mono);user-select:none;overflow:hidden;white-space:pre;min-width:2.4em}
.cpu-gut .e{color:#ff8a80;font-weight:700}
.cpu-ta{flex:1;min-width:0;border:0;outline:none;resize:none;margin:0;background:transparent;color:#dbe6f5;caret-color:#ffd166;font:13px/19.5px var(--font-mono);padding:8px;white-space:pre;overflow:auto;tab-size:8;font-variant-ligatures:none}
.cpu-ed:focus-within{box-shadow:0 0 0 2px var(--accent)}
.cpu-errs{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:3px;max-height:120px;overflow:auto}
.cpu-errs li{font:500 .82rem var(--font-body);color:var(--bad);cursor:pointer}
.cpu-errs li b{font-family:var(--font-mono)}
.cpu-ok{font:600 .82rem var(--font-body);color:var(--good);margin:8px 0 0}
.cpu-lst{background:#0c1424;color:#dbe6f5;border-radius:8px;font:12.5px/1.6 var(--font-mono);overflow:auto;padding:6px 0;border:1px solid var(--line);font-variant-ligatures:none}
.cpu-lst .r{display:grid;grid-template-columns:14px 22px 46px max-content;gap:0 7px;padding:0 10px 0 6px;white-space:pre;min-width:max-content}
.cpu-lst .r.ins{cursor:pointer}
.cpu-lst .r.ins:hover{background:rgba(255,255,255,.05)}
.cpu-lst .r.ins:focus-visible{outline:2px solid #7aa2ff;outline-offset:-2px}
.cpu-lst .r.cur{background:rgba(255,209,102,.17);box-shadow:inset 3px 0 0 #ffd166}
.cpu-lst .bp{width:10px;height:10px;border-radius:50%;align-self:center;justify-self:center}
.cpu-lst .r.ins .bp{border:1px solid rgba(255,255,255,.12)}
.cpu-lst .r.brk .bp{background:#ff5f56;border-color:#ff5f56}
.cpu-lst .a{color:#8394ab}
.cpu-lst .by{color:#f78c6c}
.cpu-lst .s{color:#dbe6f5}
.cpu-hint{font:500 .8rem var(--font-body);color:var(--muted);margin:6px 0 0}
.cpu-regt{width:100%;border-collapse:collapse;font:600 .86rem var(--font-mono)}
.cpu-regt th{font:700 .74rem var(--font-body);color:var(--muted);text-align:left;padding:2px 6px 2px 0}
.cpu-regt td{padding:2px 6px 2px 0;color:var(--ink);white-space:nowrap}
.cpu-regt td.n{color:var(--ink-2);font-family:var(--font-body);font-weight:700}
.cpu-regt td.b{color:var(--muted);font-weight:500}
.cpu-regt td.d{color:var(--ink-2);font-weight:500}
.cpu-regt tr.chg td.x{color:var(--warn)}
.cpu-flags{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.cpu-flag{display:inline-flex;flex-direction:column;align-items:center;min-width:34px;padding:3px 4px;border-radius:7px;border:1px solid var(--line);font:700 .72rem var(--font-body);color:var(--muted)}
.cpu-flag b{font:700 .95rem var(--font-mono);color:var(--muted)}
.cpu-flag.on{border-color:var(--good);background:var(--good-soft);color:var(--good)}
.cpu-flag.on b{color:var(--good)}
.cpu-memg{display:grid;grid-template-columns:auto repeat(16,minmax(0,1fr));gap:1px;font:11.5px/1.75 var(--font-mono);user-select:none;font-variant-ligatures:none}
.cpu-memg span{text-align:center;border-radius:3px;color:var(--ink);cursor:pointer;min-width:0}
.cpu-memg span.h{color:var(--muted);font-weight:700;cursor:default}
.cpu-memg span.z{color:var(--muted);opacity:.5}
.cpu-memg span.io{color:var(--digital);font-weight:700}
.cpu-memg span.rd{background:var(--digital-soft)}
.cpu-memg span.wr{background:var(--warn-soft);color:var(--warn);font-weight:700}
.cpu-memg span.pc{box-shadow:inset 0 0 0 2px var(--digital)}
.cpu-memg span.sp{box-shadow:inset 0 0 0 2px var(--warn)}
.cpu-memg span.sel{outline:2px solid var(--ink);outline-offset:-1px}
.cpu-legend{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:8px;font:600 .74rem var(--font-body);color:var(--muted)}
.cpu-legend i{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-2px;margin-right:4px}
.cpu-poke{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px;font:600 .8rem var(--font-body);color:var(--ink-2)}
.cpu-poke input{width:56px;height:32px;border:1px solid var(--line);border-radius:7px;background:var(--bg);color:var(--ink);font:600 .9rem var(--font-mono);padding:0 6px}
.cpu-poke .info{flex-basis:100%;font:500 .8rem var(--font-mono);color:var(--muted)}
.cpu-dis{font:12.5px/1.6 var(--font-mono);max-height:340px;overflow:auto;border:1px solid var(--line);border-radius:8px;padding:4px 0}
.cpu-dis div{display:grid;grid-template-columns:24px 50px max-content;gap:0 8px;padding:0 8px;white-space:pre;color:var(--ink)}
.cpu-dis div .a{color:var(--muted)}
.cpu-dis div .by{color:var(--ink-2)}
.cpu-dis div.cur{background:var(--digital-soft)}
.cpu-io{display:grid;gap:10px}
.cpu-io .lab{font:700 .72rem var(--font-body);color:var(--muted);text-transform:uppercase;letter-spacing:.05em;margin-bottom:3px}
.cpu-leds,.cpu-sws{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px;max-width:330px}
.cpu-led{display:flex;flex-direction:column;align-items:center;gap:2px;font:600 .7rem var(--font-mono);color:var(--muted)}
.cpu-led i{width:20px;height:20px;border-radius:50%;background:var(--panel);border:2px solid var(--line)}
.cpu-led.on i{background:var(--bad);border-color:var(--bad);box-shadow:0 0 10px var(--bad)}
.cpu-sw{display:flex;flex-direction:column;align-items:center;gap:1px;min-height:44px;padding:2px 0;border:1px solid var(--line);border-radius:7px;background:var(--bg);color:var(--ink-2);font:700 .9rem var(--font-mono);cursor:pointer}
.cpu-sw small{font:600 .66rem var(--font-mono);color:var(--muted)}
.cpu-sw[aria-pressed=true]{background:var(--good-soft);border-color:var(--good);color:var(--good)}
.cpu-disp{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.cpu-disp canvas{width:86px;height:64px;border-radius:8px;background:#10141d}
.cpu-disp .dec{font:600 .82rem var(--font-body);color:var(--ink-2)}
.cpu-irq{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font:500 .8rem var(--font-body);color:var(--muted)}
.cpu-dlg{display:grid;gap:14px}
.cpu-dlg h3{margin:0 0 6px;font:700 .9rem var(--font-head)}
.cpu-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.cpu-row input[type=text]{flex:1 1 160px;min-height:40px;border:1px solid var(--line);border-radius:9px;padding:0 10px;font:500 15px var(--font-body);color:var(--ink);background:var(--bg)}
.cpu-saves{list-style:none;margin:0;padding:0;display:grid;gap:6px;max-height:220px;overflow:auto}
.cpu-saves li{display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid var(--line);border-radius:9px}
.cpu-saves li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.88rem}
.cpu-saves li small{color:var(--muted)}
.cpu-msg{font-size:.85rem;margin:6px 0 0}
.cpu-msg.bad{color:var(--bad)}
.cpu-msg.good{color:var(--good)}
.cpu.n .cpu-speed input{width:80px}
.cpu.n .cpu-b .t{display:none}
`;
  function css() {
    if (document.getElementById('cpu-style')) return;
    const s = document.createElement('style');
    s.id = 'cpu-style';
    s.textContent = CSS;
    document.head.appendChild(s);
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
  const svgIcon = (inner) => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
  const ICON = {
    clock: svgIcon('<path d="M3 17h4V7h5v10h4V7h5"/>'),
    step: svgIcon('<path d="M5 5v14"/><path d="m9 5 9 7-9 7z"/>'),
    play: svgIcon('<path d="m7 4 13 8-13 8z"/>'),
    pause: svgIcon('<path d="M8 4v16M16 4v16"/>'),
    reset: svgIcon('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
    build: svgIcon('<path d="m14.7 6.3 3 3"/><path d="M4 20l9.5-9.5"/><path d="m13 4 7 7-2.5 2.5-7-7z"/>'),
    folder: svgIcon('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
    ext: svgIcon('<path d="M14 4h6v6"/><path d="M10 14 20 4"/><path d="M19 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h6"/>'),
    bolt: svgIcon('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
    fin: svgIcon('<path d="M5 4v16"/><path d="m9 5 6 7-6 7"/><path d="m14 5 6 7-6 7"/>'),
  };

  /* ================================================================== datapath geometry
   * Everything is placed in (u, v): u runs along the row of registers, v across it (memory → buses →
   * registers → ALU buses → ALU → result bus). Wide screens draw u → x; phones draw u → y (transposed),
   * so the same wiring works in both. */
  const V = { mem0: 4, mem1: 48, abus: 66, wbus: 84, rbus: 102, row0: 124, row1: 212, alua: 236, alub: 254, alu0: 274, alu1: 330, res: 350, end: 358 };
  const LAYOUTS = {
    wide: { DW: 722, DH: 372, cu: [4, 138, 56, 236], mem: [150, 716], B: { IR: [152, 206], FL: [216, 296], MDR: [306, 362], PC: [372, 436], SP: [446, 508], RF: [518, 664], FF: [674, 716] }, alu: [226, 336] },
    narrow: { DW: 358, DH: 552, cu: [4, 112, 4, 354], mem: [124, 546], B: { IR: [124, 166], FL: [174, 238], MDR: [246, 288], PC: [296, 344], SP: [352, 394], RF: [402, 504], FF: [512, 546] }, alu: [180, 286] },
  };
  /** Stubs: block, side (top = toward the memory, bot = toward the ALU), position along the block (0–1), bus, direction, wire id. */
  const STUBS = [
    ['IR', 'top', 0.8, 'rbus', 'in', 'dout_ir'],
    ['FL', 'top', 0.25, 'wbus', 'out', 'fl_wd'],
    ['FL', 'top', 0.75, 'rbus', 'in', 'dout_fl'],
    ['MDR', 'top', 0.25, 'rbus', 'in', 'dout_mdr'],
    ['MDR', 'top', 0.75, 'abus', 'out', 'mdr_amux'],
    ['MDR', 'bot', 0.6, 'alub', 'out', 'mdr_alub'],
    ['PC', 'top', 0.2, 'rbus', 'in', 'dout_pc'],
    ['PC', 'top', 0.5, 'abus', 'out', 'pc_amux'],
    ['PC', 'top', 0.8, 'wbus', 'out', 'pc_wd'],
    ['PC', 'bot', 0.3, 'alua', 'out', 'pc_alua'],
    ['PC', 'bot', 0.85, 'res', 'in', 'alu_pc'],
    ['SP', 'top', 0.5, 'abus', 'out', 'sp_amux'],
    ['RF', 'top', 0.2, 'wbus', 'out', 'ra_wd', 'A'],
    ['RF', 'top', 0.5, 'abus', 'out', 'rb_amux', 'B'],
    ['RF', 'top', 0.8, 'rbus', 'in', 'dout_rw', 'W'],
    ['RF', 'bot', 0.26, 'alua', 'out', 'ra_alua', 'A'],
    ['RF', 'bot', 0.55, 'alub', 'out', 'rb_alub', 'B'],
    ['RF', 'bot', 0.84, 'res', 'in', 'alu_rw', 'W'],
    ['FF', 'top', 0.5, 'abus', 'out', 'vec_amux'],
  ].map(([b, side, f, bus, dir, wire, port]) => ({ b, side, f, bus, dir, wire, port }));
  const BUSNAME = { abus: 'address', wbus: 'data to memory', rbus: 'data from memory', alua: 'ALU A', alub: 'ALU B', res: 'result' };

  EL.sim('cpu-sim', {
    title: 'CPU simulator (EO-8)',
    kind: 'tool',
    category: 'digital',
    subcategory: 'computer',
    description: 'Write assembly for EO-8, a small 8-bit processor, and run it one clock cycle at a time: the datapath shows which registers, buses and memory take part in every register transfer, with the values on the wires and the control signals the control unit asserts.',
    howto:
      '**Program**\n\n' +
      '* Pick an example from the menu, or write your own in the **Editor**. *Assemble & load* (Ctrl+Enter) translates it into machine code, puts it in memory at address 00 and resets the processor. Errors are listed with their line; click one to jump there.\n' +
      '* Syntax: `label:` at the start of a line, then a mnemonic and its operands, `;` for comments. Registers `R0`–`R3`; immediate values `#5`, `#0x1F`, `#$1F`, `#%1010`, `#\'A\'`; addresses and labels without `#`; `[R1]` for register-indirect. Directives: `.org`, `.byte`, `.equ NAME, value`, `.fill n, value`. Built-in names: `SW` (F0, the switches), `LEDS` (F1), `DISP` (F2) and `VEC` (FF, the interrupt vector).\n\n' +
      '**Run**\n\n' +
      '* **Clock** performs one clock cycle (one micro-step), **Step** one whole instruction, **Run** clocks continuously at the speed set by the slider; **Finish** runs to HLT at once. **Reset** clears the registers and counters but keeps memory.\n' +
      '* The datapath shows the cycle that the next clock edge will complete: highlighted paths carry the values in the tags, and registers that will load at the edge show their new value (← …). The panel underneath gives the same register transfer in RTL, with the control signals.\n' +
      '* In the **Listing**, click an instruction to set a breakpoint: Run stops before it. The memory map marks the PC (blue frame), the SP (amber frame), the last read and the last write; *Code* disassembles memory. Click a cell to change a byte.\n' +
      '* I/O is memory-mapped: `LD R0, SW` reads the switches, `ST R0, LEDS` lights the LEDs, `ST R0, DISP` shows a byte on the display (hex). **IRQ** requests an interrupt (it is taken between instructions when IE = 1).\n\n' +
      '**Keep your work**\n\n' +
      '* Your program is kept in this browser automatically. *Programs* saves named copies, opens and downloads `.asm` files.',
    defaults: { program: '', source: '', panels: null, height: 0, mode: 'cycle', speed: 2, autorun: false, examples: null, breakpoints: null },
    create(root, params, ctx) {
      css();
      const onPage = !!root.closest('.sim-page');
      const reduced = EL.settings.get('motion') === 'reduced';
      let want = params.panels;
      if (typeof want === 'string') want = want.split(/[\s,]+/);
      if (!Array.isArray(want) || !want.length) want = PANELS.slice();
      want = want.map((s) => String(s).toLowerCase()).map((s) => (s === 'editor' || s === 'listing' ? 'code' : s === 'regs' ? 'registers' : s === 'mem' ? 'memory' : s));
      const has = (p) => want.includes(p);
      const progParam = String(params.program || '');
      const srcParam = params.source ? String(params.source) : /\n|\s{2}/.test(progParam) ? progParam : '';
      const exParam = !srcParam && progParam && C.example(progParam) ? progParam : '';
      const mainStore = onPage && !srcParam && !exParam;
      const showExamples = params.examples != null ? !!params.examples : has('code') || onPage;

      /* ====================================================== state */
      const M = C.machine();
      let source = '';
      let progId = 'custom';
      let asm = null; // last assembly of `source`
      let loaded = null; // assembly that is in memory
      let dirty = false; // editor differs from what is loaded
      let mode = params.mode === 'instruction' ? 'instruction' : 'cycle';
      let speedIx = nearestSpeed(Number(params.speed) || 2);
      let running = false;
      let acc = 0;
      let bps = new Set();
      let pend = null;
      let stopMsg = '';
      let sel = null; // selected memory cell
      let tab = 'listing';
      let memView = 'hex';
      let lastChanged = {};
      let flashAt = 0;
      let lastEmit = '';
      let needDom = true;
      let lastDom = 0;
      let errCount = 0;
      function nearestSpeed(v) {
        let best = 0;
        SPEEDS.forEach((s, i) => Math.abs(Math.log(s / v)) < Math.abs(Math.log(SPEEDS[best] / v)) && (best = i));
        return best;
      }

      /* ====================================================== DOM: toolbar */
      const box = h('div.cpu');
      root.appendChild(box);
      const bar = h('div.cpu-bar', { role: 'toolbar', 'aria-label': 'CPU simulator controls' });
      const stat = h('div.cpu-stat', { 'aria-live': 'off' });
      const cols = h('div.cpu-cols');
      box.append(bar, stat, cols);
      const btn = (icon, label, fn, o = {}) => {
        const b = h('button.cpu-b' + (o.pri ? '.pri' : ''), { type: 'button', title: label + (o.key ? ' (' + o.key + ')' : ''), 'aria-label': label });
        b.innerHTML = icon + (o.text ? '<span class="t">' + EL.util.esc(o.text) + '</span>' : '');
        b.addEventListener('click', fn);
        return b;
      };
      const grp = (...kids) => h('div.cpu-grp', kids.filter(Boolean));
      const exSel = h('select.cpu-sel', { 'aria-label': 'Load an example program', title: 'Example programs' });
      function fillExamples() {
        exSel.innerHTML = '';
        exSel.appendChild(h('option', { value: '' }, 'Examples…'));
        const og = h('optgroup', { label: 'Examples' });
        C.examples.filter((e) => !e.hidden).forEach((e) => og.appendChild(h('option', { value: e.id }, e.title)));
        exSel.appendChild(og);
      }
      fillExamples();
      exSel.addEventListener('change', () => {
        const id = exSel.value;
        exSel.value = '';
        if (id) loadExample(id);
      });
      const B_ = {};
      B_.asm = btn(ICON.build, 'Assemble and load', () => assembleAndLoad(true), { text: 'Assemble & load', key: 'Ctrl+Enter', pri: true });
      B_.reset = btn(ICON.reset, 'Reset the processor (memory is kept)', () => doReset(true), { text: 'Reset' });
      B_.clock = btn(ICON.clock, 'Clock: one clock cycle', () => user(() => doClock(1)), { text: 'Clock' });
      B_.step = btn(ICON.step, 'Step: one whole instruction', () => user(() => doStep(1)), { text: 'Step' });
      B_.run = btn(ICON.play, 'Run', () => toggleRun(), { text: 'Run', pri: true });
      B_.fin = btn(ICON.fin, 'Finish: run to HLT at once', () => user(() => finish()), { text: 'Finish' });
      const speedIn = h('input', { type: 'range', min: 0, max: SPEEDS.length - 1, step: 1, value: speedIx, 'aria-label': 'Clock speed' });
      const speedOut = h('output');
      const speedBox = h('label.cpu-speed', { title: 'Clock frequency while running' }, h('span', 'Speed'), speedIn, speedOut);
      speedIn.addEventListener('input', () => {
        speedIx = +speedIn.value;
        acc = 0;
        syncSpeed();
      });
      function syncSpeed() {
        const s = SPEEDS[speedIx];
        speedOut.textContent = s >= 1000 ? s / 1000 + ' kHz' : s + ' Hz';
        speedIn.setAttribute('aria-valuetext', speedOut.textContent);
      }
      syncSpeed();
      B_.files = btn(ICON.folder, 'Programs: save, open, download', openFiles, { text: 'Programs' });
      B_.open = btn(ICON.ext, 'Open this program in the full CPU simulator', () => {
        store.set(KEY_HANDOFF, { v: 1, source, program: progId, from: location.hash });
        location.hash = '#cpu';
      }, { text: 'Open in simulator' });
      if (showExamples) bar.append(grp(exSel));
      if (has('code')) bar.append(grp(B_.asm));
      bar.append(grp(B_.reset, B_.clock, B_.step, B_.run, B_.fin), grp(speedBox));
      if (has('code') && onPage) bar.append(grp(B_.files));
      if (!onPage) bar.append(grp(B_.open));
      // status line
      const st = {};
      ['cycles', 'ins', 'cpi'].forEach((k) => (st[k] = h('b', '0')));
      st.phase = h('span.cpu-phase', 'fetch');
      st.msg = h('span');
      stat.append(st.phase, h('span', 'Cycles ', st.cycles), h('span', 'Instructions ', st.ins), h('span', 'CPI ', st.cpi), st.msg);

      /* ====================================================== DOM: panels */
      const P = {};
      // --- code (editor + listing)
      if (has('code')) {
        P.code = h('section.cpu-card.cpu-code');
        const tabs = h('div.cpu-tabs', { role: 'group', 'aria-label': 'Program view' });
        P.tabBtn = {};
        [['editor', 'Editor'], ['listing', 'Listing']].forEach(([k, l]) => {
          const b = h('button', { type: 'button', 'data-value': k, 'aria-pressed': 'false' }, l);
          b.addEventListener('click', () => setTab(k));
          P.tabBtn[k] = b;
          tabs.appendChild(b);
        });
        P.codeTitle = h('span', 'Program');
        P.code.appendChild(h('h4', P.codeTitle, h('span.sp'), tabs));
        P.gut = h('pre.cpu-gut', { 'aria-hidden': 'true' });
        P.ta = h('textarea.cpu-ta', { spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'Assembly program (Ctrl+Enter assembles and loads it)', wrap: 'off' });
        P.ed = h('div.cpu-ed', P.gut, P.ta);
        P.errs = h('ul.cpu-errs');
        P.ok = h('p.cpu-ok');
        P.edWrap = h('div', P.ed, P.errs, P.ok);
        P.lst = h('div.cpu-lst', { role: 'list', 'aria-label': 'Listing: address, machine code, source. Click an instruction to toggle a breakpoint.' });
        P.lstHint = h('p.cpu-hint', 'Click an instruction to set or clear a breakpoint (●). The highlighted line is the instruction being executed.');
        P.lstWrap = h('div', P.lst, P.lstHint);
        P.code.append(P.edWrap, P.lstWrap);
        P.ta.addEventListener('input', () => {
          source = P.ta.value;
          progId = 'custom';
          dirty = true;
          scheduleCheck();
          autosave();
        });
        P.ta.addEventListener('scroll', () => (P.gut.scrollTop = P.ta.scrollTop));
        P.ta.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            assembleAndLoad(true);
          } else if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey) {
            // insert spaces up to the next column of 8 (Escape then Tab leaves the editor)
            if (P.ta.dataset.esc === '1') return;
            e.preventDefault();
            const s = P.ta.selectionStart;
            const ls = P.ta.value.lastIndexOf('\n', s - 1) + 1;
            const n = 8 - ((s - ls) % 8);
            P.ta.setRangeText(' '.repeat(n), s, P.ta.selectionEnd, 'end');
            P.ta.dispatchEvent(new Event('input'));
          } else if (e.key === 'Escape') P.ta.dataset.esc = '1';
          else P.ta.dataset.esc = '';
        });
        P.lst.addEventListener('click', (e) => {
          const r = e.target.closest('.r.ins');
          if (!r) return;
          toggleBp(+r.dataset.addr);
        });
        // keyboard: Tab to an instruction, Enter or Space toggles its breakpoint (focus stays on that line)
        P.lst.addEventListener('keydown', (e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          const r = e.target.closest('.r.ins');
          if (!r) return;
          e.preventDefault();
          const a = +r.dataset.addr;
          toggleBp(a);
          const again = P.lst.querySelector('.r.ins[data-addr="' + a + '"]');
          if (again) again.focus();
        });
      }
      // --- datapath
      if (has('datapath')) {
        P.dp = h('section.cpu-card.cpu-dp');
        P.cvHost = h('div');
        P.rtl = h('div.cpu-rtl', { 'aria-live': 'polite' });
        P.dp.append(P.cvHost, P.rtl);
      }
      let c = null, g = null;
      // --- registers
      if (has('registers')) {
        P.regs = h('section.cpu-card.cpu-regs');
        P.regs.appendChild(h('h4', 'Registers and flags'));
        P.regt = h('table.cpu-regt');
        P.regt.appendChild(h('tr', h('th', ''), h('th', 'hex'), h('th', 'dec'), h('th', 'binary')));
        P.regRow = {};
        ['R0', 'R1', 'R2', 'R3', 'PC', 'SP', 'IR', 'MDR'].forEach((k) => {
          const r = h('tr', h('td.n', k), h('td.x', '00'), h('td.d', '0'), h('td.b', '00000000'));
          P.regRow[k] = r;
          P.regt.appendChild(r);
        });
        P.flagsEl = h('div.cpu-flags');
        P.flagEl = {};
        [['N', 'negative'], ['Z', 'zero'], ['C', 'carry / borrow'], ['V', 'overflow'], ['IE', 'interrupts enabled']].forEach(([k, t]) => {
          const f = h('span.cpu-flag', { title: t }, k, h('b', '0'));
          P.flagEl[k] = f;
          P.flagsEl.appendChild(f);
        });
        P.irText = h('p.cpu-hint');
        P.regs.append(P.regt, P.flagsEl, P.irText);
      }
      // --- memory
      if (has('memory')) {
        P.mem = h('section.cpu-card.cpu-mem');
        const mt = h('div.cpu-tabs', { role: 'group', 'aria-label': 'Memory view' });
        P.memBtn = {};
        [['hex', 'Hex'], ['code', 'Code']].forEach(([k, l]) => {
          const b = h('button', { type: 'button', 'data-value': k, 'aria-pressed': String(k === memView) }, l);
          b.addEventListener('click', () => {
            memView = k;
            syncMemView();
            renderMem();
          });
          P.memBtn[k] = b;
          mt.appendChild(b);
        });
        P.mem.appendChild(h('h4', 'Memory (256 bytes)', h('span.sp'), mt));
        P.memg = h('div.cpu-memg', { role: 'grid', 'aria-label': 'Memory contents in hexadecimal, 16 bytes per row' });
        P.memg.appendChild(h('span.h', ''));
        for (let k = 0; k < 16; k++) P.memg.appendChild(h('span.h', k.toString(16).toUpperCase()));
        P.cell = [];
        for (let r = 0; r < 16; r++) {
          P.memg.appendChild(h('span.h', r.toString(16).toUpperCase() + '0'));
          for (let k = 0; k < 16; k++) {
            const a = r * 16 + k;
            const s = h('span', { 'data-a': a }, '00');
            P.cell.push(s);
            P.memg.appendChild(s);
          }
        }
        P.memg.addEventListener('click', (e) => {
          const s = e.target.closest('span[data-a]');
          if (!s) return;
          selectCell(+s.dataset.a);
        });
        P.dis = h('div.cpu-dis');
        P.legend = h('div.cpu-legend',
          h('span', h('i', { style: { boxShadow: 'inset 0 0 0 2px var(--digital)' } }), 'PC'),
          h('span', h('i', { style: { boxShadow: 'inset 0 0 0 2px var(--warn)' } }), 'SP'),
          h('span', h('i', { style: { background: 'var(--digital-soft)' } }), 'last read'),
          h('span', h('i', { style: { background: 'var(--warn-soft)' } }), 'last write'),
          h('span', h('i', { style: { border: '1px solid var(--digital)' } }), 'I/O: F0 switches, F1 LEDs, F2 display'));
        P.addrIn = h('input', { type: 'text', 'aria-label': 'Address (hex)', maxlength: 4, placeholder: '00' });
        P.valIn = h('input', { type: 'text', 'aria-label': 'New value (hex)', maxlength: 4, placeholder: '00' });
        P.pokeInfo = h('span.info');
        const pokeBtn = EL.ui.button('Write', () => poke(), 'small');
        P.valIn.addEventListener('keydown', (e) => e.key === 'Enter' && poke());
        P.addrIn.addEventListener('change', () => {
          const a = parseHex(P.addrIn.value);
          if (a != null) selectCell(a);
        });
        // clicking into the value field selects what is there, so typing replaces it (not "00" + "5A")
        P.valIn.addEventListener('focus', () => P.valIn.select());
        P.valIn.addEventListener('mouseup', (e) => {
          if (P.valIn.selectionStart === 0 && P.valIn.selectionEnd === P.valIn.value.length) e.preventDefault();
        });
        P.poke = h('div.cpu-poke', h('span', 'Address'), P.addrIn, h('span', 'value'), P.valIn, pokeBtn, P.pokeInfo);
        P.mem.append(P.memg, P.dis, P.legend, P.poke);
      }
      // --- I/O
      if (has('io')) {
        P.io = h('section.cpu-card.cpu-io-card');
        P.io.appendChild(h('h4', 'Input / output'));
        const io = h('div.cpu-io');
        P.leds = h('div.cpu-leds', { role: 'img', 'aria-label': 'LEDs' });
        P.led = [];
        for (let b = 7; b >= 0; b--) {
          const l = h('span.cpu-led', h('i'), String(b));
          P.led[b] = l;
          P.leds.appendChild(l);
        }
        P.dispCv = h('canvas', { width: 172, height: 128, 'aria-label': 'Two-digit display' });
        P.dispDec = h('span.dec');
        P.sws = h('div.cpu-sws', { role: 'group', 'aria-label': 'Input switches (port F0)' });
        P.sw = [];
        for (let b = 7; b >= 0; b--) {
          const s = h('button.cpu-sw', { type: 'button', 'aria-pressed': 'false', 'aria-label': 'Switch ' + b }, h('span', '0'), h('small', String(b)));
          s.addEventListener('click', () => {
            M.setSwitches(M.sw ^ (1 << b));
            changed();
          });
          P.sw[b] = s;
          P.sws.appendChild(s);
        }
        P.irqBtn = EL.ui.button('IRQ', () => {
          M.requestIRQ();
          changed();
        }, 'small');
        P.irqText = h('span');
        io.append(
          h('div', h('div.lab', 'LEDs · port F1'), P.leds),
          h('div', h('div.lab', 'Display · port F2'), h('div.cpu-disp', P.dispCv, P.dispDec)),
          h('div', h('div.lab', 'Switches · port F0 (click to flip)'), P.sws),
          h('div.cpu-irq', P.irqBtn, P.irqText));
        P.io.appendChild(io);
      }

      /* ====================================================== responsive arrangement */
      let wcls = '';
      function arrange() {
        const w = box.clientWidth || root.clientWidth || 800;
        const cls = w >= 1060 ? 'w' : w >= 640 ? 'm' : 'n';
        if (cls === wcls) return;
        wcls = cls;
        box.classList.remove('w', 'm', 'n');
        box.classList.add(cls);
        cols.innerHTML = '';
        const side = h('div.cpu-side');
        if (P.regs) side.appendChild(P.regs);
        if (P.io) side.appendChild(P.io);
        const hasSide = side.children.length > 0;
        if (cls === 'w' && (P.code || hasSide) && (P.dp || P.mem)) {
          // the code column takes the room the datapath does not need (340 px up to about 1120 wide, 460 px
          // from about 1240), so that the comments in the listing are not cut off on a desktop screen
          cols.style.gridTemplateColumns = 'clamp(340px, calc(100% - 780px), 460px) minmax(0, 1fr)';
          const L = h('div.cpu-col'), R = h('div.cpu-col');
          if (P.code) L.appendChild(P.code);
          if (hasSide) {
            side.style.flexDirection = 'column';
            L.appendChild(side);
          }
          if (P.dp) R.appendChild(P.dp);
          if (P.mem) R.appendChild(P.mem);
          cols.append(L, R);
        } else if (cls === 'm' && P.mem && hasSide) {
          cols.style.gridTemplateColumns = 'minmax(0, 1fr)';
          if (P.dp) cols.appendChild(P.dp);
          const row = h('div', { style: { display: 'grid', gridTemplateColumns: 'minmax(230px, 280px) minmax(0, 1fr)', gap: '10px', alignItems: 'start' } });
          side.style.flexDirection = 'column';
          row.append(side, P.mem);
          if (P.code) cols.appendChild(P.code);
          cols.appendChild(row);
        } else {
          cols.style.gridTemplateColumns = 'minmax(0, 1fr)';
          side.style.flexDirection = '';
          if (P.dp) cols.appendChild(P.dp);
          if (hasSide) cols.appendChild(side);
          if (P.code) cols.appendChild(P.code);
          if (P.mem) cols.appendChild(P.mem);
        }
        if (P.code) {
          const hh = params.height ? Math.max(200, +params.height) : cls === 'w' ? 470 : 340;
          P.ta.style.height = hh + 'px';
          P.lst.style.maxHeight = hh + 'px';
          P.lst.style.height = cls === 'w' ? hh + 'px' : '';
        }
        if (c) setTimeout(() => c.fit(), 0);
      }
      arrange();
      const ro = 'ResizeObserver' in window ? new ResizeObserver(() => arrange()) : null;
      if (ro) {
        ro.observe(box);
        ctx.onCleanup(() => ro.disconnect());
      }

      /* ====================================================== canvas */
      const narrowDp = (w) => w < 600;
      const dpHeight = (w) => {
        const L = narrowDp(w) ? LAYOUTS.narrow : LAYOUTS.wide;
        let s = Math.min(narrowDp(w) ? 1.3 : 1.36, (w - 4) / L.DW);
        let hh = L.DH * s + 4;
        if (params.height) hh = Math.min(hh, Math.max(220, +params.height));
        return Math.round(hh);
      };
      if (P.dp) {
        c = ctx.canvas({ parent: P.cvHost, height: dpHeight });
        c.cv.setAttribute('role', 'img');
        g = c.g;
      }

      /* ====================================================== program handling */
      let checkTimer = 0;
      function scheduleCheck() {
        clearTimeout(checkTimer);
        checkTimer = setTimeout(() => {
          asm = C.assemble(source);
          renderErrors();
          renderGutter();
          emitSoon();
        }, 350);
      }
      function setSource(text, id) {
        source = String(text);
        progId = id || 'custom';
        if (P.ta) P.ta.value = source;
        asm = C.assemble(source);
        renderGutter();
        renderErrors();
      }
      function assembleAndLoad(fromUser) {
        asm = C.assemble(source);
        renderErrors();
        renderGutter();
        if (!asm.ok) {
          if (P.code) setTab('editor');
          if (fromUser) stopMsg = asm.errors.length + ' error' + (asm.errors.length > 1 ? 's' : '') + ': the program was not loaded';
          changed();
          return false;
        }
        pause();
        loaded = asm;
        dirty = false;
        const keepBps = new Set(Array.from(bps).filter((a) => loaded.addrLine[a] != null));
        bps = keepBps;
        M.load(asm.bytes);
        sel = null;
        stopMsg = fromUser ? 'Loaded ' + asm.size + ' bytes at 00–' + hex2(Math.max(0, lastUsed(asm))) + ', processor reset' : '';
        if (P.code && fromUser) setTab('listing');
        renderListing();
        changed();
        return true;
      }
      function lastUsed(a) {
        for (let k = 255; k >= 0; k--) if (a.used[k]) return k;
        return 0;
      }
      function loadExample(id) {
        const ex = C.example(id);
        if (!ex) return false;
        setSource(ex.source, id);
        assembleAndLoad(false);
        progId = id;
        stopMsg = '';
        autosave();
        if (P.code) setTab('listing');
        changed();
        return true;
      }
      /* ---------------------------------------------- run control */
      function pause() {
        if (!running) return;
        running = false;
        syncRun();
      }
      function toggleRun() {
        if (running) {
          pause();
          stopMsg = 'Paused';
          changed();
          return;
        }
        if (!loaded) assembleAndLoad(false);
        if (M.halted && !(M.irq && M.IE)) {
          stopMsg = 'The processor has halted: press Reset to run the program again';
          changed();
          return;
        }
        running = true;
        firstRunStep = true;
        acc = 0;
        stopMsg = '';
        syncRun();
        loop.play();
        changed();
      }
      let firstRunStep = false;
      function syncRun() {
        B_.run.innerHTML = (running ? ICON.pause : ICON.play) + '<span class="t">' + (running ? 'Pause' : 'Run') + '</span>';
        B_.run.setAttribute('aria-label', running ? 'Pause' : 'Run');
        B_.run.title = running ? 'Pause' : 'Run (clocks continuously)';
      }
      function user(fn) {
        if (!loaded) assembleAndLoad(false);
        pause();
        stopMsg = '';
        if (P.code && tab === 'editor' && !dirty) setTab('listing');
        fn();
        changed();
      }
      /** One clock cycle; returns false if the processor is halted. */
      function clockOnce() {
        const before = snapshotRegs();
        const s = M.clock();
        if (!s) return false;
        markChanges(before);
        return true;
      }
      function doClock(n) {
        if (M.halted && !(M.irq && M.IE)) {
          stopMsg = 'The processor has halted (HLT). Reset to start again.';
          return;
        }
        for (let k = 0; k < n; k++) if (!clockOnce()) break;
      }
      function doStep(n) {
        if (M.halted && !(M.irq && M.IE)) {
          stopMsg = 'The processor has halted (HLT). Reset to start again.';
          return;
        }
        for (let k = 0; k < n; k++) {
          let guard = 0;
          do {
            if (!clockOnce()) break;
          } while (!M.atBoundary() && ++guard < 16);
          if (M.halted) break;
        }
      }
      function finish(max) {
        const lim = max || 50000;
        const c0 = M.cycles;
        const before = snapshotRegs();
        let hitBp = false;
        while (!M.halted && M.cycles - c0 < lim) {
          M.clock();
          if (M.atBoundary() && bps.has(M.PC) && M.cycles > c0) {
            hitBp = true;
            break;
          }
        }
        markChanges(before);
        stopMsg = M.halted ? 'Halted after ' + nUS(M.cycles - c0) + ' more cycles' : hitBp ? 'Stopped at the breakpoint at ' + hex2(M.PC) : 'Still running after ' + nUS(lim) + ' cycles (an endless loop?) — paused';
      }
      function doReset(fromUser) {
        pause();
        if (fromUser && dirty && P.code) {
          // reset keeps memory; remind about unassembled edits
          stopMsg = 'Reset. (Your edits are not loaded yet: Assemble & load.)';
        } else stopMsg = fromUser ? 'Reset: registers, flags and counters cleared, memory kept' : '';
        const sw = M.sw;
        M.reset();
        M.setSwitches(sw);
        lastChanged = {};
        changed();
      }
      function toggleBp(a) {
        if (bps.has(a)) bps.delete(a);
        else bps.add(a);
        renderListing();
        changed();
      }
      /* ---------------------------------------------- change tracking (for highlighting) */
      function snapshotRegs() {
        return { R0: M.R[0], R1: M.R[1], R2: M.R[2], R3: M.R[3], PC: M.PC, SP: M.SP, IR: M.IR, MDR: M.MDR };
      }
      function markChanges(before) {
        const now = snapshotRegs();
        lastChanged = {};
        Object.keys(now).forEach((k) => now[k] !== before[k] && (lastChanged[k] = 1));
        flashAt = performance.now();
      }

      /* ====================================================== rendering: DOM */
      function setTab(k) {
        if (!P.code) return;
        tab = k;
        P.tabBtn.editor.setAttribute('aria-pressed', String(k === 'editor'));
        P.tabBtn.listing.setAttribute('aria-pressed', String(k === 'listing'));
        P.edWrap.style.display = k === 'editor' ? '' : 'none';
        P.lstWrap.style.display = k === 'listing' ? '' : 'none';
        if (k === 'listing') {
          renderListing();
          scrollListing(true);
        } else renderGutter();
      }
      function renderGutter() {
        if (!P.gut) return;
        const n = source.split('\n').length;
        const bad = new Set((asm ? asm.errors : []).map((e) => e.line));
        let html = '';
        for (let k = 1; k <= n; k++) html += (bad.has(k) ? '<span class="e">' + k + '</span>' : k) + '\n';
        P.gut.innerHTML = html + '\n\n';
        P.gut.scrollTop = P.ta.scrollTop;
      }
      function renderErrors() {
        errCount = asm ? asm.errors.length : 0;
        if (!P.errs) return;
        P.errs.innerHTML = '';
        P.ok.textContent = '';
        if (!asm) return;
        asm.errors.slice(0, 30).forEach((e) => {
          const li = h('li', { tabindex: 0, role: 'button' }, h('b', 'Line ' + e.line + ': '), e.msg);
          const go = () => gotoLine(e.line);
          li.addEventListener('click', go);
          li.addEventListener('keydown', (ev) => ev.key === 'Enter' && go());
          P.errs.appendChild(li);
        });
        if (asm.ok) P.ok.textContent = '✓ No errors · ' + asm.size + ' bytes' + (dirty ? ' · press Assemble & load to put it in memory' : '');
      }
      function gotoLine(n) {
        setTab('editor');
        const lines = P.ta.value.split('\n');
        let pos = 0;
        for (let k = 0; k < n - 1 && k < lines.length; k++) pos += lines[k].length + 1;
        P.ta.focus();
        P.ta.setSelectionRange(pos, pos + (lines[n - 1] || '').length);
        P.ta.scrollTop = Math.max(0, (n - 4) * 19.5);
      }
      let listRows = [];
      function renderListing() {
        if (!P.lst) return;
        P.lst.innerHTML = '';
        listRows = [];
        const L = loaded || asm;
        if (!L) return;
        L.listing.forEach((r) => {
          const isIns = loaded && loaded.addrLine[r.addr] === r.line && r.bytes.length;
          const row = h('div.r' + (isIns ? '.ins' : '') + (isIns && bps.has(r.addr) ? '.brk' : ''), { role: 'listitem' });
          if (isIns) {
            row.dataset.addr = r.addr;
            row.tabIndex = 0;
            row.title = 'Click to ' + (bps.has(r.addr) ? 'clear the' : 'set a') + ' breakpoint at ' + hex2(r.addr);
            row.setAttribute('aria-label', hex2(r.addr) + ': ' + r.src.replace(/;.*$/, '').trim() + (bps.has(r.addr) ? ' — breakpoint set' : '') + '. Enter toggles a breakpoint.');
          }
          const code = h('span.s');
          code.innerHTML = EL.highlight ? EL.highlight(r.src.replace(/\s+$/, ''), 'asm') : EL.util.esc(r.src);
          row.append(h('span.bp'), h('span.a', r.bytes.length || (r.label && r.addr != null) ? hex2(r.addr) : ''), h('span.by', r.bytes.map(hex2).join(' ')), code);
          P.lst.appendChild(row);
          listRows.push({ el: row, addr: r.bytes.length ? r.addr : null, isIns });
        });
        markListing();
      }
      let curRow = null;
      function markListing() {
        if (!P.lst || !loaded) return;
        const a = M.atBoundary() ? M.PC : M.insAddr;
        const row = listRows.find((r) => r.isIns && r.addr === a);
        if (curRow && curRow !== row) curRow.el.classList.remove('cur');
        if (row) row.el.classList.add('cur');
        curRow = row || null;
      }
      function scrollListing(force) {
        if (!curRow || !P.lst || tab !== 'listing') return;
        const el = curRow.el, L = P.lst;
        const top = el.offsetTop - L.offsetTop;
        if (force || top < L.scrollTop + 10 || top + el.offsetHeight > L.scrollTop + L.clientHeight - 10) L.scrollTop = Math.max(0, top - L.clientHeight / 3);
      }
      function renderRegs() {
        if (!P.regs) return;
        const vals = snapshotRegs();
        const fresh = performance.now() - flashAt < 1200 || !running;
        Object.keys(P.regRow).forEach((k) => {
          const v = vals[k];
          const r = P.regRow[k];
          r.children[1].textContent = hex2(v);
          r.children[2].textContent = String(v);
          r.children[3].textContent = C.bin8(v).replace(/(....)/, '$1 ');
          r.classList.toggle('chg', !!(lastChanged[k] && fresh));
        });
        const F = { N: M.F.N, Z: M.F.Z, C: M.F.C, V: M.F.V, IE: M.IE };
        Object.keys(F).forEach((k) => {
          P.flagEl[k].classList.toggle('on', !!F[k]);
          P.flagEl[k].lastChild.textContent = String(F[k]);
        });
        const at = M.atBoundary() ? M.PC : M.insAddr;
        const d = C.disasm(M.mem, at);
        P.irText.textContent = M.halted ? 'Halted.' : M.atBoundary() ? 'Next instruction at ' + hex2(M.PC) + ': ' + (srcText(at) || d.text) : 'Executing at ' + hex2(M.insAddr) + ': ' + (srcText(at) || insText());
      }
      /** The source text of the instruction at addr, if memory still holds what was assembled there. */
      function srcText(addr) {
        if (!loaded || loaded.addrLine[addr] == null) return '';
        const ln = loaded.listing.find((l) => l.addr === addr && l.bytes && l.bytes.length);
        if (!ln || ln.bytes.some((b, i) => M.mem[(addr + i) & 255] !== b) || /^\s*([A-Za-z_]\w*:)?\s*\./.test(ln.src)) return '';
        return ln.src.replace(/;.*$/, '').replace(/^\s*[A-Za-z_]\w*:/, '').trim().replace(/\s+/g, ' ');
      }
      function insText() {
        if (!M.ins) return '';
        if (M.ins.kind === 'interrupt') return 'interrupt entry';
        const o = C.decode(M.IR, M.mem[(M.insAddr + 1) & 255]);
        return o.mn + ' ' + C.operandText(o, M.insAddr);
      }
      function renderMem() {
        if (!P.mem) return;
        if (memView === 'code') {
          renderDis();
          return;
        }
        const used = loaded ? loaded.used : null;
        for (let a = 0; a < 256; a++) {
          const s = P.cell[a];
          const v = M.mem[a];
          const txt = hex2(v);
          if (s.textContent !== txt) s.textContent = txt;
          const io = a >= 0xf0 && a <= 0xf2;
          let cls = '';
          if (io) cls += ' io';
          else if (!v && !(used && used[a]) && a !== M.SP) cls += ' z';
          if (a === M.lastRead) cls += ' rd';
          if (a === M.lastWrite) cls += ' wr';
          if (a === (M.atBoundary() ? M.PC : M.insAddr)) cls += ' pc';
          else if (a === M.SP && M.SP !== C.SP0) cls += ' sp';
          if (a === sel) cls += ' sel';
          cls = cls.trim();
          if (s.className !== cls) s.className = cls;
        }
        if (sel != null) pokeInfo();
      }
      function renderDis() {
        const pcA = M.atBoundary() ? M.PC : M.insAddr;
        const to = loaded ? Math.max(lastUsed(loaded), pcA + 1) : 63;
        const rows = C.disasmRange(M.mem, 0, Math.min(255, to));
        P.dis.innerHTML = '';
        rows.forEach((d) => {
          const lab = loaded ? Object.keys(loaded.symbols).find((k) => loaded.symbols[k] === d.addr && loaded.addrLine[d.addr] != null) : null;
          const r = h('div' + (d.addr === pcA ? '.cur' : ''), h('span.a', hex2(d.addr)), h('span.by', d.bytes.map(hex2).join(' ')), h('span', d.text + (lab ? '   ; ' + lab : '')));
          P.dis.appendChild(r);
        });
      }
      function syncMemView() {
        if (!P.mem) return;
        P.memBtn.hex.setAttribute('aria-pressed', String(memView === 'hex'));
        P.memBtn.code.setAttribute('aria-pressed', String(memView === 'code'));
        P.memg.style.display = memView === 'hex' ? '' : 'none';
        P.legend.style.display = memView === 'hex' ? '' : 'none';
        P.dis.style.display = memView === 'code' ? '' : 'none';
      }
      function parseHex(s) {
        s = String(s || '').trim().replace(/^(0x|\$)/i, '');
        if (!/^[0-9a-f]{1,2}$/i.test(s)) return null;
        return parseInt(s, 16);
      }
      function selectCell(a) {
        sel = a & 255;
        if (P.addrIn) {
          P.addrIn.value = hex2(sel);
          P.valIn.value = hex2(M.mem[sel]);
        }
        needDom = true;
        renderMem();
      }
      function pokeInfo() {
        const a = sel;
        const v = M.mem[a];
        const line = loaded && loaded.used[a] ? ' · line ' + loaded.used[a] : '';
        const what = a === 0xf0 ? ' · switch port (read-only)' : a === 0xf1 ? ' · LED port' : a === 0xf2 ? ' · display port' : a === 0xff ? ' · interrupt vector' : '';
        P.pokeInfo.textContent = 'M[' + hex2(a) + '] = ' + hex2(v) + ' = ' + v + ' = ' + C.bin8(v) + what + line + ' · as code: ' + C.disasm(M.mem, a).text;
      }
      function poke() {
        const a = parseHex(P.addrIn.value), v = parseHex(P.valIn.value);
        if (a == null || v == null) {
          P.pokeInfo.textContent = 'Type an address and a value in hex (00–FF).';
          return;
        }
        if (a === 0xf0) M.setSwitches(v);
        else M.mem[a] = v;
        selectCell(a);
        stopMsg = 'Wrote ' + hex2(v) + ' to address ' + hex2(a);
        changed();
      }
      function renderIO() {
        if (!P.io) return;
        const L = M.mem[C.IO.LEDS], Dp = M.mem[C.IO.DISP];
        for (let b = 0; b < 8; b++) {
          P.led[b].classList.toggle('on', !!((L >> b) & 1));
          const on = !!((M.sw >> b) & 1);
          P.sw[b].setAttribute('aria-pressed', String(on));
          P.sw[b].firstChild.textContent = on ? '1' : '0';
        }
        P.leds.setAttribute('aria-label', 'LEDs: ' + C.bin8(L));
        P.dispDec.textContent = hex2(Dp) + ' hex = ' + Dp + ' decimal';
        const gg = P.dispCv.getContext('2d');
        gg.setTransform(2, 0, 0, 2, 0, 0);
        gg.clearRect(0, 0, 86, 64);
        const HEXSEG = Object.assign({}, K.SEG, { 10: 'abcefg', 11: 'cdefg', 12: 'adef', 13: 'bcdeg', 14: 'adefg', 15: 'aefg' });
        K.seg7(gg, 10, 9, 46, HEXSEG[Dp >> 4], { color: '#ff4d4d', off: 'rgba(255,255,255,.07)', glow: 8 });
        K.seg7(gg, 46, 9, 46, HEXSEG[Dp & 15], { color: '#ff4d4d', off: 'rgba(255,255,255,.07)', glow: 8 });
        P.dispCv.setAttribute('aria-label', 'Display shows ' + hex2(Dp));
        P.irqText.textContent = M.irq ? 'Interrupt requested — waiting' + (M.IE ? ' for the end of this instruction' : ': interrupts are disabled (IE = 0)') : 'IRQ requests an interrupt (taken when IE = 1).';
      }
      function renderStat() {
        const p = M.phase();
        st.phase.textContent = M.halted && !pend ? 'halted' : p;
        st.phase.className = 'cpu-phase' + (M.halted && !pend ? ' halt' : '');
        st.cycles.textContent = nUS(M.cycles);
        st.ins.textContent = nUS(M.instructions);
        // CPI of the completed instructions: the cycles already spent on the one in progress are left out,
        // so the figure does not jump to 4.00 or 5.00 between clock presses
        const part = M.atBoundary() ? 0 : M.ins && M.ins.kind === 'interrupt' ? M.si : M.si + 1;
        st.cpi.textContent = M.instructions ? ((M.cycles - part) / M.instructions).toFixed(2) : '—';
        st.msg.textContent = stopMsg || (dirty && P.code ? 'Edited — Assemble & load to run the new version' : '');
        B_.clock.disabled = B_.step.disabled = B_.fin.disabled = !!(M.halted && !(M.irq && M.IE));
        if (P.codeTitle) P.codeTitle.textContent = progId !== 'custom' && C.example(progId) ? C.example(progId).title : 'Program';
      }
      function renderRtl() {
        if (!P.rtl) return;
        P.rtl.innerHTML = '';
        const last = M.last;
        if (!pend) {
          P.rtl.append(h('div.k', 'Halted'), h('div.st', 'The clock is stopped (HLT).'), h('div.v', 'Press Reset to run the program again' + (M.IE ? ', or IRQ to interrupt the halt.' : '.')));
        } else {
          const k = M.atBoundary() ? (pend.phase === 'interrupt' ? 'start of the interrupt' : 'start of the next instruction') : 'cycle ' + (M.si + 2) + ' of this instruction';
          P.rtl.append(
            h('div.k', 'This clock cycle (' + nUS(M.cycles + 1) + ') · ' + pend.label + ' · ' + k),
            h('div.st', pend.rtl),
            h('div.v', pend.vals || ''));
          const sg = h('div.sig');
          (pend.sig.length ? pend.sig : ['(no transfers: the control unit only decodes)']).forEach((s) => sg.appendChild(h('span', s)));
          P.rtl.appendChild(sg);
        }
        if (last) P.rtl.appendChild(h('div.last', 'Last cycle (' + nUS(last.cycle) + '): ' + last.rtl));
      }

      /* ====================================================== rendering: datapath canvas */
      let tAnim = 0;
      function draw() {
        if (!c) return;
        const t = ctx.theme();
        c.clear();
        const nar = narrowDp(c.W);
        const L = nar ? LAYOUTS.narrow : LAYOUTS.wide;
        const s = Math.min(nar ? 1.3 : 1.36, (c.W - 4) / L.DW, (c.H - 4) / L.DH);
        const ox = (c.W - L.DW * s) / 2, oy = (c.H - L.DH * s) / 2;
        const P2 = nar ? (u, v) => [ox + v * s, oy + u * s] : (u, v) => [ox + u * s, oy + v * s];
        const RC = (u0, u1, v0, v1) => {
          const a = P2(u0, v0), b = P2(u1, v1);
          return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(b[0] - a[0]), h: Math.abs(b[1] - a[1]) };
        };
        const fs = (px) => Math.max(8.5, px * s);
        const W = pend ? pend.wires : {};
        const U = pend ? pend.upd : {};
        const act = (id) => W[id] != null;
        const inactive = K.rgba(t.muted, t.dark ? 0.42 : 0.38);
        const lw = Math.max(1.2, 1.5 * s), lwA = Math.max(2.2, 3 * s);
        const poly = (pts, col, wdt, dash) => {
          g.save();
          g.strokeStyle = col;
          g.lineWidth = wdt;
          g.lineJoin = 'round';
          if (dash) g.setLineDash(dash);
          g.beginPath();
          pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
          g.stroke();
          g.restore();
        };
        const head = (p, q, col, size) => {
          const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
          const hl = size || Math.max(6, 7 * s);
          g.save();
          g.fillStyle = col;
          g.beginPath();
          g.moveTo(q[0], q[1]);
          g.lineTo(q[0] - hl * Math.cos(a - 0.45), q[1] - hl * Math.sin(a - 0.45));
          g.lineTo(q[0] - hl * Math.cos(a + 0.45), q[1] - hl * Math.sin(a + 0.45));
          g.closePath();
          g.fill();
          g.restore();
        };
        const dot = (p, col, r) => {
          g.save();
          g.fillStyle = col;
          g.beginPath();
          g.arc(p[0], p[1], r || Math.max(2, 2.6 * s), 0, Math.PI * 2);
          g.fill();
          g.restore();
        };
        const tag = (p, text, col) => {
          g.save();
          g.font = '700 ' + fs(10.5) + 'px ' + t.mono;
          const w = g.measureText(text).width + 8 * Math.max(0.8, s);
          const hh = fs(10.5) + 5;
          D.roundRect(g, p[0] - w / 2, p[1] - hh / 2, w, hh, hh / 2);
          g.fillStyle = t.dark ? '#0e1424' : '#ffffff';
          g.fill();
          g.strokeStyle = col;
          g.lineWidth = 1.4;
          g.stroke();
          g.restore();
          D.label(g, text, p[0], p[1] + 0.5, { align: 'center', size: fs(10.5), bold: true, mono: true, color: col });
        };
        // ---------------- stubs geometry
        const BU = L.B;
        const uAt = (b, f) => BU[b][0] + f * (BU[b][1] - BU[b][0]);
        const stubs = STUBS.map((sb) => {
          const u = uAt(sb.b, sb.f);
          const v0 = sb.side === 'top' ? V.row0 : V.row1;
          return Object.assign({}, sb, { u, v0, v1: V[sb.bus], on: act(sb.wire) });
        });
        const memPort = { addr: L.mem[0] + 10, din: L.mem[0] + 22, dout: L.mem[0] + 34 };
        const alu = { u0: L.alu[0], u1: L.alu[1] };
        alu.ua = alu.u0 + 0.22 * (alu.u1 - alu.u0);
        alu.ub = alu.u0 + 0.78 * (alu.u1 - alu.u0);
        alu.uo = (alu.u0 + alu.u1) / 2;
        // bus extents (all endpoints) and active spans
        const ends = { abus: [memPort.addr], wbus: [memPort.din], rbus: [memPort.dout], alua: [alu.ua], alub: [alu.ub], res: [alu.uo] };
        stubs.forEach((sb) => ends[sb.bus].push(sb.u));
        const actU = { abus: [], wbus: [], rbus: [], alua: [], alub: [], res: [] };
        stubs.forEach((sb) => sb.on && actU[sb.bus].push(sb.u));
        if (act('addr')) actU.abus.push(memPort.addr);
        if (act('din')) actU.wbus.push(memPort.din);
        if (act('dout')) actU.rbus.push(memPort.dout);
        if (act('alua')) actU.alua.push(alu.ua);
        if (act('alub')) actU.alub.push(alu.ub);
        if (act('alu_out') && (act('alu_rw') || act('alu_pc'))) actU.res.push(alu.uo);
        const busVal = { abus: W.addr, wbus: W.din, rbus: W.dout, alua: W.alua, alub: W.alub, res: W.alu_out };
        const transfers = [];
        // ---------------- buses (inactive first)
        Object.keys(ends).forEach((bk) => {
          const e = ends[bk];
          poly([P2(Math.min(...e), V[bk]), P2(Math.max(...e), V[bk])], inactive, lw);
        });
        // stubs inactive
        stubs.forEach((sb) => {
          if (sb.on) return;
          poly([P2(sb.u, sb.v0), P2(sb.u, sb.v1)], inactive, lw);
          dot(P2(sb.u, sb.v1), inactive);
        });
        // memory ports, ALU wires inactive
        const memEdge = V.mem1;
        [['addr', 'abus'], ['din', 'wbus'], ['dout', 'rbus']].forEach(([k, bk]) => {
          if (act(k)) return;
          poly([P2(memPort[k], memEdge), P2(memPort[k], V[bk])], inactive, lw);
          dot(P2(memPort[k], V[bk]), inactive);
        });
        const aluTopV = V.alu0, aluBotV = V.alu1;
        if (!act('alua')) poly([P2(alu.ua, V.alua), P2(alu.ua, aluTopV)], inactive, lw);
        if (!act('alub')) poly([P2(alu.ub, V.alub), P2(alu.ub, aluTopV)], inactive, lw);
        const resOn = actU.res.length > 1;
        if (!resOn) poly([P2(alu.uo, aluBotV), P2(alu.uo, V.res)], inactive, lw);
        // ALU → flags wire, control lines
        const flU = uAt('FL', 0.08);
        const aluSideU = alu.u0 + 10;
        const flagPath = [P2(aluSideU, (aluTopV + aluBotV) / 2), P2(flU, (aluTopV + aluBotV) / 2), P2(flU, V.row1)];
        poly(flagPath, act('alu_fl') ? t.digital : inactive, act('alu_fl') ? lwA : lw);
        head(flagPath[1], flagPath[2], act('alu_fl') ? t.digital : inactive);
        const ctlCol = K.rgba(t.warn, 0.85);
        const cuEdgeU = L.cu[1];
        const irPath = [P2(BU.IR[0], 168), P2(cuEdgeU, 168)];
        const flU2 = uAt('FL', 0.85);
        const flCuPath = [P2(flU2, V.row1), P2(flU2, 224), P2(cuEdgeU, 224)];
        poly(irPath, act('ir_cu') ? ctlCol : inactive, act('ir_cu') ? 2 : 1.3, [4, 3]);
        head(irPath[0], irPath[1], act('ir_cu') ? ctlCol : inactive, 6);
        poly(flCuPath, act('fl_cu') ? ctlCol : inactive, act('fl_cu') ? 2 : 1.3, [4, 3]);
        head(flCuPath[1], flCuPath[2], act('fl_cu') ? ctlCol : inactive, 6);
        // ---------------- active buses and stubs
        const A = t.digital;
        Object.keys(actU).forEach((bk) => {
          const us = actU[bk];
          if (us.length < 2) return;
          poly([P2(Math.min(...us), V[bk]), P2(Math.max(...us), V[bk])], A, lwA);
        });
        stubs.forEach((sb) => {
          if (!sb.on) return;
          const pb = P2(sb.u, sb.v0), pq = P2(sb.u, sb.v1);
          poly([pb, pq], A, lwA);
          dot(pq, A);
          if (sb.dir === 'in') head(pq, pb, A);
          transfers.push({ bus: sb.bus, dir: sb.dir, pts: sb.dir === 'out' ? [pb, pq] : [pq, pb] });
        });
        [['addr', 'abus', 'in'], ['din', 'wbus', 'in'], ['dout', 'rbus', 'out']].forEach(([k, bk, dir]) => {
          if (!act(k)) return;
          const pm = P2(memPort[k], memEdge), pq = P2(memPort[k], V[bk]);
          poly([pm, pq], A, lwA);
          dot(pq, A);
          if (dir === 'in') head(pq, pm, A);
          transfers.push({ bus: bk, dir: dir === 'in' ? 'in' : 'out', pts: dir === 'in' ? [pq, pm] : [pm, pq] });
        });
        if (act('alua')) {
          const p0 = P2(alu.ua, V.alua), p1 = P2(alu.ua, aluTopV);
          poly([p0, p1], A, lwA);
          head(p0, p1, A);
          dot(p0, A);
          transfers.push({ bus: 'alua', dir: 'in', pts: [p0, p1] });
        }
        if (act('alub')) {
          const p0 = P2(alu.ub, V.alub), p1 = P2(alu.ub, aluTopV);
          poly([p0, p1], A, lwA);
          head(p0, p1, A);
          dot(p0, A);
          transfers.push({ bus: 'alub', dir: 'in', pts: [p0, p1] });
        }
        if (resOn) {
          const p0 = P2(alu.uo, aluBotV), p1 = P2(alu.uo, V.res);
          poly([p0, p1], A, lwA);
          dot(p1, A);
          transfers.push({ bus: 'res', dir: 'out', pts: [p0, p1] });
        }
        // ---------------- blocks
        const ink = t.ink;
        const box2 = (r, o = {}) => {
          g.save();
          D.roundRect(g, r.x, r.y, r.w, r.h, Math.max(4, 6 * s));
          g.fillStyle = o.fill || t.panel;
          g.fill();
          g.strokeStyle = o.stroke || K.rgba(ink, 0.7);
          g.lineWidth = o.lw || Math.max(1.2, 1.5 * s);
          g.stroke();
          g.restore();
        };
        const loadFill = K.rgba(t.warn, t.dark ? 0.16 : 0.1);
        const regBlock = (name, key, val, newVal, extra) => {
          const r = RC(BU[key][0], BU[key][1], V.row0, V.row1);
          const loads = newVal != null;
          box2(r, loads ? { stroke: t.warn, lw: Math.max(2, 2.4 * s), fill: loadFill } : {});
          const tall = r.h > r.w * 0.9;
          D.label(g, name, r.x + 6 * s, r.y + 9 * s, { size: fs(10), bold: true, color: t.muted });
          if (tall) {
            D.label(g, hex2(val), r.x + r.w / 2, r.y + r.h * 0.42, { align: 'center', size: fs(16), bold: true, mono: true, color: ink });
            if (loads) D.label(g, '← ' + hex2(newVal), r.x + r.w / 2, r.y + r.h * 0.66, { align: 'center', size: fs(11.5), bold: true, mono: true, color: t.warn });
            if (extra) D.label(g, extra, r.x + r.w / 2, r.y + r.h - 9 * s, { align: 'center', size: fs(9.5), bold: true, mono: true, color: t.muted });
          } else {
            D.label(g, hex2(val), r.x + 8 * s, r.y + r.h * 0.62, { size: fs(15), bold: true, mono: true, color: ink });
            if (loads) D.label(g, '← ' + hex2(newVal), r.x + r.w - 6 * s, r.y + r.h * 0.62, { align: 'right', size: fs(11.5), bold: true, mono: true, color: t.warn });
            else if (extra) D.label(g, extra, r.x + r.w - 6 * s, r.y + 9 * s, { align: 'right', size: fs(9.5), bold: true, mono: true, color: t.muted });
          }
          return r;
        };
        const irMn = C.decode(M.IR).mn;
        regBlock('IR', 'IR', M.IR, U.IR, M.cycles ? irMn : '');
        regBlock('MDR', 'MDR', M.MDR, U.MDR);
        const rPC = regBlock('PC', 'PC', M.PC, U.PC);
        const rSP = regBlock('SP', 'SP', M.SP, U.SP);
        // incrementer badges
        const badge = (r, text, on) => {
          const bw = fs(9.5) * 2.2, bh = fs(9.5) + 4;
          const bx = r.x + r.w - bw - 3 * s, by = r.y + 3 * s;
          g.save();
          D.roundRect(g, bx, by, bw, bh, 4);
          g.fillStyle = on ? A : 'transparent';
          g.fill();
          g.strokeStyle = on ? A : inactive;
          g.lineWidth = 1;
          g.stroke();
          g.restore();
          D.label(g, text, bx + bw / 2, by + bh / 2 + 0.5, { align: 'center', size: fs(9.5), bold: true, mono: true, color: on ? (t.dark ? '#0e1424' : '#fff') : t.muted });
        };
        badge(rPC, '+1', act('pc_inc'));
        badge(rSP, act('sp_inc') ? '+1' : '−1', act('sp_inc') || act('sp_dec'));
        // FF constant
        {
          const r = RC(BU.FF[0], BU.FF[1], V.row0, V.row1);
          box2(r, act('vec_amux') ? { stroke: A, lw: 2 } : {});
          const tall = r.h > r.w;
          D.label(g, 'FF', r.x + r.w / 2, r.y + r.h / 2 - (tall ? 6 * s : 0), { align: 'center', size: fs(12), bold: true, mono: true, color: ink });
          D.label(g, 'vector', r.x + r.w / 2, tall ? r.y + r.h / 2 + 10 * s : r.y + r.h - 7 * s, { align: 'center', size: fs(8.5), bold: true, color: t.muted });
          if (!tall) D.label(g, '', 0, 0, {});
        }
        // flags
        {
          const r = RC(BU.FL[0], BU.FL[1], V.row0, V.row1);
          const loads = U.F || U.FB != null || U.IE != null;
          box2(r, loads ? { stroke: t.warn, lw: Math.max(2, 2.4 * s), fill: loadFill } : {});
          D.label(g, 'Flags', r.x + 6 * s, r.y + 9 * s, { size: fs(10), bold: true, color: t.muted });
          const names = ['N', 'Z', 'C', 'V'];
          const cw = (r.w - 12 * s) / 2, ch = Math.min(22 * s, (r.h - 30 * s) / 2.4);
          names.forEach((k, i) => {
            const cx = r.x + 6 * s + (i % 2) * cw, cy = r.y + 18 * s + Math.floor(i / 2) * (ch + 3 * s);
            let nv = null;
            if (U.F && U.F[k] != null) nv = U.F[k];
            if (U.FB != null) nv = (U.FB >> (3 - i)) & 1;
            const on = M.F[k];
            D.label(g, k + '=' + on, cx + 2 * s, cy + ch / 2, { size: fs(10.5), bold: true, mono: true, color: on ? t.good : t.muted });
            if (nv != null && nv !== on) D.label(g, '←' + nv, cx + cw - 2 * s, cy + ch / 2, { align: 'right', size: fs(9.5), bold: true, mono: true, color: t.warn });
          });
          const ieNew = U.IE != null ? U.IE : U.FB != null ? (U.FB >> 4) & 1 : null;
          D.label(g, 'IE=' + M.IE + (ieNew != null && ieNew !== M.IE ? ' ←' + ieNew : ''), r.x + 8 * s, r.y + r.h - 9 * s, { size: fs(10), bold: true, mono: true, color: M.IE ? t.good : t.muted });
        }
        // register file
        {
          const r = RC(BU.RF[0], BU.RF[1], V.row0, V.row1);
          const wIdx = U.R ? U.R[0] : -1;
          box2(r, wIdx >= 0 ? { stroke: t.warn, lw: Math.max(2, 2.4 * s) } : {});
          D.label(g, 'Register file', r.x + 6 * s, r.y + 9 * s, { size: fs(10), bold: true, color: t.muted });
          // which registers are read on ports A and B this cycle
          const sig = pend ? pend.sig : [];
          const portOf = (p) => {
            const x = sig.find((q) => q.indexOf('Reg' + p + ' = ') === 0);
            return x ? +x.slice(-1) : -1;
          };
          const pa = portOf('A'), pb = portOf('B');
          const rh = (r.h - 18 * s) / 4;
          for (let k = 0; k < 4; k++) {
            const y = r.y + 16 * s + k * rh;
            const isW = k === wIdx;
            if (isW || k === pa || k === pb) {
              g.save();
              D.roundRect(g, r.x + 3 * s, y + 1, r.w - 6 * s, rh - 2, 3);
              g.fillStyle = isW ? loadFill : K.rgba(A, t.dark ? 0.2 : 0.1);
              g.fill();
              g.restore();
            }
            const yc = y + rh / 2;
            D.label(g, 'R' + k, r.x + 8 * s, yc, { size: fs(11), bold: true, color: ink });
            D.label(g, hex2(M.R[k]), r.x + 30 * s, yc, { size: fs(12.5), bold: true, mono: true, color: ink });
            const tagT = (k === pa ? 'A' : '') + (k === pb ? 'B' : '');
            if (isW) D.label(g, '← ' + hex2(U.R[1]), r.x + r.w - 6 * s, yc, { align: 'right', size: fs(11), bold: true, mono: true, color: t.warn });
            else if (tagT) D.label(g, 'port ' + tagT.split('').join('+'), r.x + r.w - 6 * s, yc, { align: 'right', size: fs(9.5), bold: true, color: A });
          }
        }
        // port letters on the register file stubs
        stubs.forEach((sb) => {
          if (!sb.port) return;
          const p = P2(sb.u, sb.side === 'top' ? V.row0 - 6 : V.row1 + 6);
          if (nar) D.label(g, sb.port, p[0] + (sb.side === 'top' ? -1 : 3) * s, p[1] - 7 * s, { align: sb.side === 'top' ? 'right' : 'left', size: fs(8.5), bold: true, color: sb.on ? A : t.muted });
          else D.label(g, sb.port, p[0] + 6 * s, p[1], { size: fs(8.5), bold: true, color: sb.on ? A : t.muted });
        });
        // ALU
        {
          const pts = [[alu.u0, aluTopV], [alu.uo - 8, aluTopV], [alu.uo, aluTopV + 12], [alu.uo + 8, aluTopV], [alu.u1, aluTopV], [alu.u1 - 22, aluBotV], [alu.u0 + 22, aluBotV]].map(([u, v]) => P2(u, v));
          const on = act('alu_out');
          g.save();
          g.beginPath();
          pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
          g.closePath();
          g.fillStyle = on ? K.rgba(A, t.dark ? 0.18 : 0.08) : t.panel;
          g.fill();
          g.strokeStyle = on ? A : K.rgba(ink, 0.7);
          g.lineWidth = on ? 2.2 : 1.5;
          g.stroke();
          g.restore();
          const cp = P2((alu.u0 + alu.u1) / 2, (aluTopV + aluBotV) / 2 + 6);
          const fnSig = pend ? pend.sig.find((q) => q.indexOf('ALU = ') === 0) : null;
          D.label(g, 'ALU', cp[0], cp[1] - fs(6), { align: 'center', size: fs(12), bold: true, color: ink });
          if (fnSig) D.label(g, fnSig.slice(6).replace(' (no flags)', ''), cp[0], cp[1] + fs(7), { align: 'center', size: fs(9.5), bold: true, mono: true, color: A });
        }
        // memory
        {
          const r = RC(L.mem[0], L.mem[1], V.mem0, V.mem1);
          const acc_ = pend ? (pend.read != null ? pend.read : pend.write) : null;
          const isW = pend && pend.write != null;
          box2(r, acc_ != null ? { stroke: isW ? t.warn : A, lw: 2 } : {});
          const cellsU0 = L.mem[0] + (nar ? 46 : 54), cellsU1 = L.mem[1] - 4;
          const titleP = nar ? [r.x + 4 * s, P2(memPort.addr, 0)[1]] : [r.x + 6 * s, r.y + 11 * s];
          D.label(g, nar ? 'Mem' : 'Memory', titleP[0], titleP[1], { size: fs(10), bold: true, color: t.muted });
          const pl = nar ? ['A', 'Wd', 'Rd'] : ['addr', 'in', 'out'];
          if (!nar) {
            [['addr', 'A'], ['din', 'in'], ['dout', 'out']].forEach(([k, l]) => {
              const p = P2(memPort[k], V.mem1 - 8);
              D.label(g, l, p[0], p[1], { align: 'center', size: fs(8), bold: true, color: act(k) ? A : t.muted });
            });
          } else {
            [['addr', 'A'], ['din', 'Wd'], ['dout', 'Rd']].forEach(([k, l]) => {
              const p = P2(memPort[k], V.mem1 - 3);
              D.label(g, l, p[0], p[1], { align: 'right', size: fs(8), bold: true, color: act(k) ? A : t.muted });
            });
          }
          void pl;
          const base = (acc_ != null ? acc_ : M.atBoundary() ? M.PC : M.insAddr) & 0xf0;
          const cu = (cellsU1 - cellsU0) / 16;
          for (let k = 0; k < 16; k++) {
            const a = base + k;
            const cr = RC(cellsU0 + k * cu + 1, cellsU0 + (k + 1) * cu - 1, V.mem0 + 6, V.mem1 - 4);
            const hit = a === acc_;
            if (hit) {
              g.save();
              D.roundRect(g, cr.x, cr.y, cr.w, cr.h, 3);
              g.fillStyle = isW ? K.rgba(t.warn, 0.22) : K.rgba(A, 0.2);
              g.fill();
              g.strokeStyle = isW ? t.warn : A;
              g.lineWidth = 1.6;
              g.stroke();
              g.restore();
            }
            const v = hit && isW ? U.mem[1] : M.read(a);
            if (nar) {
              D.label(g, hex2(a), cr.x + 2 * s, cr.y + cr.h / 2, { size: fs(8), bold: true, mono: true, color: t.muted });
              D.label(g, hex2(v), cr.x + cr.w - 2 * s, cr.y + cr.h / 2, { align: 'right', size: fs(10.5), bold: true, mono: true, color: hit ? (isW ? t.warn : A) : ink });
            } else {
              D.label(g, hex2(a), cr.x + cr.w / 2, cr.y + 6 * s, { align: 'center', size: fs(8), bold: true, mono: true, color: t.muted });
              D.label(g, hex2(v), cr.x + cr.w / 2, cr.y + cr.h * 0.64, { align: 'center', size: fs(11), bold: true, mono: true, color: hit ? (isW ? t.warn : A) : ink });
            }
          }
        }
        // control unit
        {
          const r = nar ? RC(L.cu[0], L.cu[1], L.cu[2], L.cu[3]) : RC(L.cu[0], L.cu[1], L.cu[2], L.cu[3]);
          box2(r, { stroke: K.rgba(t.warn, 0.9) });
          D.label(g, 'Control unit', r.x + 7 * s, r.y + 10 * s, { size: fs(10), bold: true, color: t.warn });
          const cur = pend ? pend.phase : 'halted';
          const ph = PHASES.map(([k, l]) => ({ k, l }));
          if (!nar) {
            const ph0 = r.y + 24 * s, step_ = 19 * s;
            ph.forEach((p, i) => {
              const y = ph0 + i * step_;
              const on = p.k === cur;
              g.save();
              D.roundRect(g, r.x + 6 * s, y, r.w - 12 * s, step_ - 4 * s, (step_ - 4 * s) / 2);
              g.fillStyle = on ? t.warn : 'transparent';
              g.fill();
              g.strokeStyle = on ? t.warn : inactive;
              g.lineWidth = 1;
              g.stroke();
              g.restore();
              D.label(g, p.l, r.x + r.w / 2, y + (step_ - 4 * s) / 2 + 0.5, { align: 'center', size: fs(10), bold: true, color: on ? (t.dark ? '#111' : '#fff') : t.muted });
            });
            const iy = ph0 + 5 * step_ + 6 * s;
            const it = M.halted && !pend ? 'HALTED' : pend && M.atBoundary() ? (pend.phase === 'interrupt' ? 'IRQ!' : 'next: ?') : insText();
            D.label(g, it, r.x + r.w / 2, iy + 6 * s, { align: 'center', size: fs(10.5), bold: true, mono: true, color: M.halted && !pend ? t.bad : ink });
            D.label(g, 'cycle ' + nUS(M.cycles + (pend ? 1 : 0)), r.x + r.w / 2, iy + 22 * s, { align: 'center', size: fs(9.5), bold: true, color: t.muted });
          } else {
            const pw = (r.w - 12 * s) / 5;
            const y = r.y + 20 * s, ph_ = 20 * s;
            ph.forEach((p, i) => {
              const x = r.x + 6 * s + i * pw;
              const on = p.k === cur;
              g.save();
              D.roundRect(g, x + 1, y, pw - 2, ph_, ph_ / 2);
              g.fillStyle = on ? t.warn : 'transparent';
              g.fill();
              g.strokeStyle = on ? t.warn : inactive;
              g.lineWidth = 1;
              g.stroke();
              g.restore();
              D.label(g, p.l === 'Interrupt' ? 'Int' : p.l === 'Execute' ? 'Exec' : p.l === 'Memory' ? 'Mem' : p.l, x + pw / 2, y + ph_ / 2 + 0.5, { align: 'center', size: fs(9.5), bold: true, color: on ? (t.dark ? '#111' : '#fff') : t.muted });
            });
            const it = M.halted && !pend ? 'HALTED' : pend && M.atBoundary() ? (pend.phase === 'interrupt' ? 'interrupt entry' : 'fetching the next instruction') : insText();
            D.label(g, it, r.x + r.w / 2, y + ph_ + 16 * s, { align: 'center', size: fs(11), bold: true, mono: true, color: M.halted && !pend ? t.bad : ink });
            const sigs = pend && pend.sig.length ? pend.sig.slice(0, 6).join(' · ') : '';
            if (sigs) {
              g.save();
              g.font = '600 ' + fs(8.5) + 'px ' + t.mono;
              let line = sigs;
              while (g.measureText(line).width > r.w - 12 * s && line.length > 4) line = line.slice(0, -2);
              g.restore();
              D.label(g, line + (line.length < sigs.length ? '…' : ''), r.x + r.w / 2, y + ph_ + 33 * s, { align: 'center', size: fs(8.5), bold: true, mono: true, color: t.muted });
            }
          }
        }
        // value tags on active buses
        Object.keys(actU).forEach((bk) => {
          const us = actU[bk];
          if (us.length < 2 || busVal[bk] == null) return;
          let um = (Math.min(...us) + Math.max(...us)) / 2;
          // keep the tag off the stubs where possible
          const near = stubs.concat([{ u: memPort.addr }, { u: memPort.din }, { u: memPort.dout }]).some((sb) => Math.abs(sb.u - um) < 12);
          if (near) um += 14;
          tag(P2(um, V[bk]), hex2(busVal[bk]), A);
        });
        if (act('alu_fl') && pend.upd.F) {
          const fl = Object.keys(pend.upd.F).map((k) => k + pend.upd.F[k]).join(' ');
          if (nar) {
            const p = P2(flU + 2, (aluTopV + aluBotV) / 2);
            D.label(g, fl, p[0], p[1] - fs(8), { align: 'center', size: fs(9), bold: true, mono: true, color: A });
          } else {
            const p = P2(alu.u1 - 6, (aluTopV + aluBotV) / 2 + 4);
            D.label(g, 'flags', p[0] + 8 * s, p[1] - fs(7), { size: fs(8.5), bold: true, color: t.muted });
            D.label(g, fl, p[0] + 8 * s, p[1] + fs(5), { size: fs(9), bold: true, mono: true, color: A });
          }
        }
        // legend (wide only)
        if (!nar) {
          const lp = (u, v) => P2(u, v);
          const y0 = 262;
          const row = (k, draw_, text) => {
            const p = lp(14, y0 + k * 22);
            draw_(p);
            D.label(g, text, p[0] + 30 * s, p[1], { size: fs(9.5), bold: true, color: t.muted });
          };
          row(0, (p) => poly([p, [p[0] + 22 * s, p[1]]], A, lwA), 'active path (value in the tag)');
          row(1, (p) => poly([p, [p[0] + 22 * s, p[1]]], inactive, lw), 'idle path');
          row(2, (p) => poly([p, [p[0] + 22 * s, p[1]]], ctlCol, 2, [4, 3]), 'to the control unit');
          row(3, (p) => D.label(g, '← 0A', p[0], p[1], { size: fs(10), bold: true, mono: true, color: t.warn }), 'loads at the clock edge');
          const busesLabel = lp(14, y0 + 4 * 22 + 4);
          D.label(g, 'Buses: address · to memory · from memory', busesLabel[0], busesLabel[1], { size: fs(9), bold: true, color: t.muted });
          D.label(g, 'ALU A · ALU B · result', busesLabel[0], busesLabel[1] + 13 * s, { size: fs(9), bold: true, color: t.muted });
        }
        // moving packets along active transfers
        if (!reduced && pend && transfers.length) {
          const ph = (tAnim * 0.9) % 1;
          // order: drivers ('out') first half, receivers ('in') second half
          transfers.forEach((tr) => {
            const L2 = Math.hypot(tr.pts[1][0] - tr.pts[0][0], tr.pts[1][1] - tr.pts[0][1]);
            if (L2 < 2) return;
            const f = tr.dir === 'out' ? Math.min(1, ph * 2) : Math.max(0, ph * 2 - 1);
            if ((tr.dir === 'out' && ph > 0.5) || (tr.dir === 'in' && ph < 0.5)) return;
            const p = [tr.pts[0][0] + (tr.pts[1][0] - tr.pts[0][0]) * f, tr.pts[0][1] + (tr.pts[1][1] - tr.pts[0][1]) * f];
            dot(p, t.warn, Math.max(2.5, 3.2 * s));
          });
        }
        c.cv.setAttribute('aria-label', 'EO-8 datapath. ' + (pend ? 'This cycle: ' + pend.rtl + '. ' + (pend.vals || '') : 'Halted.'));
      }

      /* ====================================================== update cycle */
      function changed() {
        pend = M.peek();
        needDom = true;
        if (!running) loop.redraw();
      }
      function renderDom() {
        renderStat();
        renderRegs();
        renderMem();
        renderIO();
        renderRtl();
        markListing();
        scrollListing(false);
      }
      let emitTimer = 0;
      function emitSoon() {
        clearTimeout(emitTimer);
        emitTimer = setTimeout(() => emitNow(), 0);
      }
      function emitNow() {
        const s = api.state();
        const k = JSON.stringify(s);
        if (k !== lastEmit) {
          lastEmit = k;
          ctx.emit(s);
        }
      }
      const loop = ctx.loop((dt) => {
        tAnim += dt;
        if (running) {
          const rate = SPEEDS[speedIx];
          acc += dt * rate;
          let n = Math.floor(acc);
          acc -= n;
          if (n > 4000) n = 4000;
          const before = snapshotRegs();
          let did = 0;
          for (let k = 0; k < n; k++) {
            if (M.atBoundary() && bps.has(M.PC) && !firstRunStep) {
              running = false;
              stopMsg = 'Breakpoint at ' + hex2(M.PC) + ' — paused before this instruction';
              break;
            }
            firstRunStep = false;
            if (mode === 'instruction') {
              let guard = 0;
              do {
                if (!M.clock()) break;
              } while (!M.atBoundary() && ++guard < 16);
            } else if (!M.clock()) break;
            did++;
            if (M.halted && !(M.irq && M.IE)) {
              running = false;
              stopMsg = 'Halted (HLT) after ' + nUS(M.cycles) + ' cycles';
              break;
            }
          }
          if (did) {
            markChanges(before);
            pend = M.peek();
            needDom = true;
          }
          if (!running) {
            syncRun();
            pend = M.peek();
            needDom = true;
          }
        }
        const now = performance.now();
        if (needDom && (!running || now - lastDom > (SPEEDS[speedIx] > 20 ? 120 : 40))) {
          lastDom = now;
          needDom = false;
          renderDom();
          emitNow();
        }
        draw();
        if (!running && (reduced || !pend || !c)) loop.pause();
      }, { autoplay: false });

      /* ====================================================== saving */
      let saveTimer = 0;
      function autosave() {
        if (!mainStore) return;
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => store.set(KEY_AUTO, { v: 1, source, program: progId, saved: Date.now() }), 400);
      }
      ctx.onCleanup(() => {
        clearTimeout(saveTimer);
        clearTimeout(checkTimer);
        clearTimeout(emitTimer);
        if (mainStore) store.set(KEY_AUTO, { v: 1, source, program: progId, saved: Date.now() });
      });
      function savesList() {
        const s = store.get(KEY_SAVES);
        return s && Array.isArray(s.list) ? s.list.filter((x) => x && x.name && typeof x.source === 'string') : [];
      }
      function openFiles() {
        const body = h('div.cpu-dlg');
        const nameIn = h('input', { type: 'text', placeholder: 'Name, e.g. my counter', 'aria-label': 'Name for this program', maxlength: '60' });
        const msg = h('p.cpu-msg');
        const list = h('ul.cpu-saves');
        const doSave = () => {
          const name = nameIn.value.trim().slice(0, 60);
          if (!name) {
            msg.className = 'cpu-msg bad';
            msg.textContent = 'Type a name first.';
            return;
          }
          const all = savesList().filter((x) => x.name !== name);
          all.unshift({ name, saved: Date.now(), source });
          if (!store.set(KEY_SAVES, { v: 1, list: all.slice(0, 50) })) {
            msg.className = 'cpu-msg bad';
            msg.textContent = 'This browser would not store it (storage full or blocked). Download it instead.';
            return;
          }
          msg.className = 'cpu-msg good';
          msg.textContent = 'Saved “' + name + '” in this browser.';
          drawList();
        };
        nameIn.addEventListener('keydown', (e) => e.key === 'Enter' && doSave());
        body.appendChild(h('section', h('h3', 'Save this program'), h('div.cpu-row', nameIn, EL.ui.button('Save', doSave, 'small primary')), msg));
        function drawList() {
          list.innerHTML = '';
          const all = savesList();
          if (!all.length) list.appendChild(h('li', h('span', { style: { color: 'var(--muted)' } }, 'Nothing saved yet.')));
          all.forEach((sv) => {
            const d = new Date(sv.saved || 0);
            const n = sv.source.split('\n').length;
            list.appendChild(h('li', h('span', sv.name, ' ', h('small', '· ' + n + ' lines' + (sv.saved ? ' · ' + d.toLocaleDateString() : ''))),
              EL.ui.button('Open', () => {
                setSource(sv.source, 'custom');
                assembleAndLoad(false);
                setTab(asm.ok ? 'listing' : 'editor');
                autosave();
                m.close();
                EL.ui.toast('Opened “' + sv.name + '”.', 'good');
              }, 'small'),
              EL.ui.button('Delete', () => {
                store.set(KEY_SAVES, { v: 1, list: savesList().filter((x) => x.name !== sv.name) });
                drawList();
              }, 'small danger')));
          });
        }
        drawList();
        body.appendChild(h('section', h('h3', 'Saved in this browser'), list));
        const fname = () => (String(progId !== 'custom' ? progId : 'program').toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'program') + '.asm';
        body.appendChild(h('section', h('h3', 'Files'),
          h('div.cpu-row',
            EL.ui.button('Download .asm', () => {
              if (!EL.ui.download(fname(), source, 'text/plain')) EL.ui.toast('Download blocked — use Copy instead.', 'bad');
            }, 'small', 'download'),
            EL.ui.button('Copy', () => EL.ui.copy(source), 'small', 'copy'),
            EL.ui.button('Open a file…', async () => {
              const f = await EL.ui.pickFile('.asm,.s,.txt');
              if (!f) return;
              if (f.text.length > 100000) {
                msg.className = 'cpu-msg bad';
                msg.textContent = 'That file is too large for a 256-byte machine.';
                return;
              }
              setSource(f.text, 'custom');
              assembleAndLoad(false);
              setTab(asm.ok ? 'listing' : 'editor');
              autosave();
              m.close();
              EL.ui.toast('Opened “' + f.name + '”' + (asm.ok ? '' : ' — it has errors, see the editor') + '.', asm.ok ? 'good' : 'bad');
            }, 'small', 'upload'),
            EL.ui.button('New program', () => {
              setSource(C.NEW_PROGRAM, 'custom');
              assembleAndLoad(false);
              setTab('editor');
              autosave();
              m.close();
            }, 'small'))));
        const m = EL.ui.modal({ title: 'Programs', body, wide: true });
      }

      /* ====================================================== API */
      const api = {
        state() {
          const regs = { R0: M.R[0], R1: M.R[1], R2: M.R[2], R3: M.R[3] };
          const p = pend;
          return {
            pc: M.PC, ir: M.IR, mdr: M.MDR, sp: M.SP, regs,
            flags: { Z: M.F.Z, N: M.F.N, C: M.F.C, V: M.F.V }, ie: M.IE,
            cycles: M.cycles, instructions: M.instructions, cpi: M.instructions ? Math.round((M.cycles / M.instructions) * 1000) / 1000 : 0,
            phase: p ? p.phase : 'halted', step: p ? p.label : 'Halted', rtl: p ? p.rtl : '', lastRtl: M.last ? M.last.rtl : '', lastPhase: M.last ? M.last.phase : '',
            atBoundary: M.atBoundary(), insAddr: M.insAddr, mnemonic: M.atBoundary() ? C.disasm(M.mem, M.PC).text : insText(),
            halted: M.halted, running, irq: M.irq,
            out: M.mem[C.IO.LEDS], display: M.mem[C.IO.DISP], switches: M.sw,
            mem: M.mem.slice(), lastRead: M.lastRead, lastWrite: M.lastWrite,
            errors: errCount, assembled: !!loaded, dirty, size: loaded ? loaded.size : 0,
            program: progId, breakpoints: Array.from(bps).sort((a, b) => a - b), mode, speed: SPEEDS[speedIx],
          };
        },
        set(q) {
          if (!q || typeof q !== 'object') return;
          if (q.program != null && q.program !== '') {
            const v = String(q.program);
            if (C.example(v)) loadExample(v);
            else {
              setSource(v, 'custom');
              assembleAndLoad(false);
            }
          }
          if (q.source != null) {
            setSource(String(q.source), q.id || 'custom');
            assembleAndLoad(false);
          }
          if (q.mode === 'cycle' || q.mode === 'instruction') mode = q.mode;
          if (q.speed != null) {
            speedIx = nearestSpeed(Number(q.speed) || 1);
            speedIn.value = speedIx;
            syncSpeed();
          }
          if (Array.isArray(q.breakpoints)) bps = new Set(q.breakpoints.map((a) => a & 255));
          if (q.switches != null) M.setSwitches(Number(q.switches) | 0);
          if (q.reset) doReset(false);
          if (q.regs) Object.keys(q.regs).forEach((k) => {
            const m = /^R([0-3])$/i.exec(k);
            if (m) M.R[+m[1]] = q.regs[k] & 255;
          });
          if (q.pc != null) M.PC = q.pc & 255;
          if (q.mem) Object.keys(q.mem).forEach((a) => {
            if ((+a & 255) === C.IO.SW) M.setSwitches(q.mem[a]); // F0 is the switch port
            else M.mem[+a & 255] = q.mem[a] & 255;
          });
          if (q.irq) M.requestIRQ();
          if (q.clock) {
            pause();
            doClock(q.clock === true ? 1 : Math.max(1, Math.min(5000, q.clock | 0)));
          }
          if (q.step) {
            pause();
            doStep(q.step === true ? 1 : Math.max(1, Math.min(2000, q.step | 0)));
          }
          if (q.finish) {
            pause();
            finish(typeof q.finish === 'number' ? q.finish : 50000);
          }
          if (q.pause || q.running === false) pause();
          if (q.run || q.running === true) {
            if (!running) toggleRun();
          }
          renderListing();
          changed();
          renderDom();
          emitNow();
        },
        destroy() {},
      };

      /* ====================================================== start */
      if (Array.isArray(params.breakpoints)) params.breakpoints.forEach((a) => bps.add(a & 255));
      let note0 = '';
      if (srcParam) setSource(srcParam, 'custom');
      else if (exParam) setSource(C.example(exParam).source, exParam);
      else if (mainStore) {
        const hand = store.get(KEY_HANDOFF);
        const auto = store.get(KEY_AUTO);
        if (hand && typeof hand.source === 'string') {
          store.set(KEY_HANDOFF, null);
          setSource(hand.source, hand.program || 'custom');
          note0 = 'Opened the program from the page you came from.';
        } else if (auto && typeof auto.source === 'string' && auto.source.trim()) setSource(auto.source, auto.program || 'custom');
        else setSource(C.example('count').source, 'count');
      } else setSource(C.example('count').source, 'count');
      if (progId !== 'custom' && !C.example(progId)) progId = 'custom';
      const pid = progId;
      assembleAndLoad(false);
      progId = pid;
      stopMsg = note0;
      if (P.code) setTab(asm && asm.ok ? 'listing' : 'editor');
      syncMemView();
      syncRun();
      changed();
      renderDom();
      if (params.autorun && !reduced) setTimeout(() => box.isConnected && !running && toggleRun(), 300);
      else if (!reduced) loop.play();
      setTimeout(() => {
        if (!box.isConnected) return;
        if (c) c.fit();
        loop.redraw();
      }, 60);
      return api;
    },
  });
})();
