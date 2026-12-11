/* Digital → HDL: code-to-hardware — pick a short VHDL or Verilog snippet and see the hardware a synthesis
 * tool infers from it: gates, a multiplexer, a flip-flop, a latch, or two drivers fighting over one net.
 * The inputs are live, so the latch can be seen holding its value; "add the missing else / default"
 * turns the latch back into plain logic. (Each snippet was checked with yosys and ghdl --synth.) */
(function () {
  'use strict';
  const EL = window.EL;
  const K = EL.blocksKit;
  const H = EL.hdlKit;

  /* ------------------------------------------------------------------ the snippets */
  const SNIPS = {
    assign: {
      title: 'Concurrent assignment',
      inputs: ['a', 'b', 'c'],
      out: 'y',
      code: () => ({
        vhdl: ['-- one concurrent statement', 'y <= (a and b) or c;'],
        verilog: ['// one continuous assignment', 'assign y = (a & b) | c;'],
      }),
      infer: () => ({ text: 'an AND gate and an OR gate', kind: 'gates' }),
    },
    ternary: {
      title: 'when … else  /  ? :',
      inputs: ['a', 'b', 's'],
      out: 'y',
      code: () => ({
        vhdl: ['-- a choice between two values', "y <= a when s = '1' else b;"],
        verilog: ['// a choice between two values', 'assign y = s ? a : b;'],
      }),
      infer: () => ({ text: 'a 2-to-1 multiplexer', kind: 'mux2' }),
    },
    case: {
      title: 'case with a missing branch',
      fixable: true,
      fixLabel: 'Add the missing branch (others / default)',
      inputs: ['d0', 'd1', 'd2', 'sel'],
      out: 'y',
      code: (fixed) => ({
        vhdl: [
          'process (sel, d0, d1, d2)',
          'begin',
          '  case sel is',
          '    when "00"   => y <= d0;',
          '    when "01"   => y <= d1;',
          '    when "10"   => y <= d2;',
          fixed ? "    when others => y <= '0';" : '    when others => null;  -- y: ?',
          '  end case;',
          'end process;',
        ],
        verilog: [
          'always @(*)',
          '  case (sel)',
          '    2\'b00: y = d0;',
          '    2\'b01: y = d1;',
          '    2\'b10: y = d2;',
          fixed ? '    default: y = 1\'b0;' : '    // no default: y = ?',
          '  endcase',
        ],
      }),
      infer: (fixed) => (fixed ? { text: 'a 4-to-1 multiplexer (input 11 tied to 0)', kind: 'mux4' } : { text: 'a multiplexer and a LATCH', kind: 'latch', warn: true }),
    },
    if: {
      title: 'if without else',
      fixable: true,
      fixLabel: 'Add the missing else',
      inputs: ['d', 'en'],
      out: 'q',
      code: (fixed) => ({
        vhdl: fixed
          ? ['process (en, d)', 'begin', "  if en = '1' then", '    q <= d;', '  else', "    q <= '0';", '  end if;', 'end process;']
          : ['process (en, d)', 'begin', "  if en = '1' then", '    q <= d;', '  end if;  -- else: q = ?', 'end process;'],
        verilog: fixed
          ? ['always @(*)', '  if (en)', '    q = d;', '  else', '    q = 1\'b0;']
          : ['always @(*)', '  if (en)', '    q = d;', '  // no else: q = ?'],
      }),
      infer: (fixed) => (fixed ? { text: 'one AND gate: q = en · d', kind: 'gates' } : { text: 'a D LATCH (transparent while en = 1)', kind: 'latch', warn: true }),
    },
    clocked: {
      title: 'Clocked process',
      inputs: ['d', 'clk'],
      out: 'q',
      seq: true,
      code: () => ({
        vhdl: ['process (clk)', 'begin', '  if rising_edge(clk) then', '    q <= d;', '  end if;  -- no else needed', 'end process;'],
        verilog: ['always @(posedge clk)', '  q <= d;   // no else needed'],
      }),
      infer: () => ({ text: 'a D flip-flop (no latch: it waits for the edge)', kind: 'ff' }),
    },
    enrst: {
      title: 'Register with enable and reset',
      inputs: ['d', 'en', 'rst', 'clk'],
      out: 'q',
      seq: true,
      code: () => ({
        vhdl: [
          'process (clk)',
          'begin',
          '  if rising_edge(clk) then',
          "    if rst = '1' then",
          "      q <= '0';",
          "    elsif en = '1' then",
          '      q <= d;',
          '    end if;',
          '  end if;',
          'end process;',
        ],
        verilog: ['always @(posedge clk)', '  if (rst)', '    q <= 1\'b0;', '  else if (en)', '    q <= d;'],
      }),
      infer: () => ({ text: 'a flip-flop with two multiplexers in front', kind: 'ff' }),
    },
    twodrv: {
      title: 'Two assignments to one signal',
      inputs: ['a', 'b'],
      out: 'y',
      code: () => ({
        vhdl: ['-- two concurrent statements', 'y <= a;   -- driver 1', 'y <= b;   -- driver 2'],
        verilog: ['// two continuous assignments', 'assign y = a;   // driver 1', 'assign y = b;   // driver 2'],
      }),
      infer: () => ({ text: 'two drivers on one wire: an ERROR', kind: 'conflict', warn: true }),
    },
  };
  const ORDER = ['assign', 'ternary', 'case', 'if', 'clocked', 'enrst', 'twodrv'];
  const MAXLINES = 10;

  EL.sim('code-to-hardware', {
    title: 'From code to hardware: what does this infer?',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'hdl-fpga',
    description: 'Pick a VHDL or Verilog snippet and see the hardware synthesis builds from it: gates, a multiplexer, a flip-flop — or an unwanted latch. Click the inputs to try it, and add the missing else to make the latch disappear.',
    howto:
      '* Choose a **snippet** and a **language**. The drawing below the code is what a synthesis tool builds from it.\n' +
      '* Click the **input pads** on the left (or use the buttons) to change the inputs. The code line that is “in charge” is highlighted.\n' +
      '* For **if without else** and **case with a missing branch**, set the inputs so that no assignment happens and watch the latch **hold** the old value. Then switch on **Add the missing else**.\n' +
      '* For the clocked snippets, click **clk** twice (or press **Clock pulse**): the flip-flop only acts on the rising edge.',
    defaults: { snippet: 'assign', lang: '', fixed: false, height: 0 },
    create(root, params, ctx) {
      let snip = SNIPS[params.snippet] ? params.snippet : 'assign';
      let lang = params.lang === 'vhdl' || params.lang === 'verilog' ? params.lang : H.lang();
      let fixed = !!params.fixed;
      const say = K.narrator(ctx);
      const I = { a: 1, b: 0, c: 0, s: 1, d0: 0, d1: 1, d2: 0, sel: 0, d: 1, en: 1, clk: 0, rst: 0 };
      let q = 0; // stored value of a latch or flip-flop
      let edges = 0;
      let lastEdge = -10; // time of the last rising edge (for the flash)
      let tNow = 0;
      let pads = [];
      let focus = -1;

      const S = () => SNIPS[snip];
      /** Combinational value of the snippet's output (and the latch / flip-flop data input). */
      function evalNow() {
        const sp = snip;
        if (sp === 'assign') return { y: (I.a & I.b) | I.c };
        if (sp === 'ternary') return { y: I.s ? I.a : I.b };
        if (sp === 'case') {
          if (I.sel === 3) return fixed ? { y: 0, branch: 3 } : { y: q, branch: 3, hold: true };
          return { y: [I.d0, I.d1, I.d2][I.sel], branch: I.sel, dIn: [I.d0, I.d1, I.d2][I.sel] };
        }
        if (sp === 'if') {
          if (I.en) return { y: I.d, branch: 1 };
          return fixed ? { y: 0, branch: 0 } : { y: q, branch: 0, hold: true };
        }
        if (sp === 'clocked') return { y: q, dIn: I.d };
        if (sp === 'enrst') return { y: q, dIn: I.rst ? 0 : I.en ? I.d : q, muxE: I.en ? I.d : q };
        if (sp === 'twodrv') return { y: I.a === I.b ? I.a : 'X', conflict: I.a !== I.b };
        return { y: 0 };
      }
      /** Latches follow their input while enabled. */
      function settleLatch() {
        if (snip === 'case' && !fixed && I.sel !== 3) q = [I.d0, I.d1, I.d2][I.sel];
        if (snip === 'if' && !fixed && I.en) q = I.d;
      }
      function clockEdge() {
        const e = evalNow();
        if (snip === 'clocked' || snip === 'enrst') {
          q = e.dIn;
          edges++;
          lastEdge = tNow;
        }
      }
      function setInput(n, v) {
        if (n === 'sel') I.sel = ((v % 4) + 4) % 4;
        else {
          const old = I[n];
          I[n] = v ? 1 : 0;
          if (n === 'clk' && old === 0 && I[n] === 1) clockEdge();
        }
        settleLatch();
      }
      function clockPulse() {
        if (I.clk === 1) setInput('clk', 0);
        setInput('clk', 1);
        draw();
        emit();
        setTimeout(() => {
          setInput('clk', 0);
          draw();
          emit();
        }, 250);
      }

      /* ---------------- layout */
      const CS = (W) => (W < 440 ? 11.2 : 12.5);
      const DW = 460, DH = 196;
      function geo(W) {
        const cs = CS(W);
        const sp = S();
        const nl = Math.max(sp.code(false)[lang].length, sp.code(true)[lang].length);
        const codeH = H.codeH(Math.min(MAXLINES, nl), { size: cs, title: true });
        const statusY = 8 + codeH + 16;
        const hwY = statusY + 22;
        const sx = Math.min(1.3, (W - 12) / DW);
        const sy = Math.min(1.12, Math.max(1, sx));
        const ox = (W - DW * sx) / 2;
        return { cs, codeH, statusY, hwY, sx, sy, ox, H: hwY + DH * sy + 8 };
      }
      const fixedH = Number(params.height) || 0;
      const c = K.canvas(ctx, root, (w) => Math.max(fixedH, geo(w).H));
      const g = c.g;
      c.cv.tabIndex = 0;
      c.cv.setAttribute('role', 'application');
      c.cv.setAttribute('aria-label', 'Inferred hardware. Use the up and down arrow keys to choose an input and Space to change it.');

      /* ---------------- drawing */
      function draw() {
        const t = ctx.theme();
        const G = geo(c.W);
        c.clear();
        pads = [];
        const sp = S();
        const code = sp.code(fixed)[lang];
        const e = evalNow();
        const inf = sp.infer(fixed);
        // which line is in charge
        const mark = {};
        const L = (s) => code.findIndex((l) => l.includes(s));
        const flash = Math.max(0, 1 - (tNow - lastEdge) / 0.9);
        if (snip === 'assign' || snip === 'ternary') mark[1] = t.accent;
        if (snip === 'case') {
          const keys = lang === 'vhdl' ? ['"00"', '"01"', '"10"', 'others'] : ["2'b00", "2'b01", "2'b10", fixed ? 'default' : 'no default'];
          const k = L(keys[I.sel]);
          if (k >= 0) mark[k] = e.hold ? t.warn : t.accent;
        }
        if (snip === 'if') {
          if (I.en) mark[L(lang === 'vhdl' ? 'q <= d' : 'q = d')] = t.accent;
          else if (fixed) mark[L(lang === 'vhdl' ? "q <= '0'" : "q = 1'b0")] = t.accent;
          else mark[code.length - (lang === 'vhdl' ? 2 : 1)] = t.warn;
        }
        if (snip === 'clocked' && flash > 0) mark[L(lang === 'vhdl' ? 'q <= d' : 'q <= d')] = t.accent;
        if (snip === 'enrst' && flash > 0) {
          if (I.rst) mark[L(lang === 'vhdl' ? "q <= '0'" : "q <= 1'b0")] = t.accent;
          else if (I.en) mark[L('q <= d')] = t.accent;
          else mark[L(lang === 'vhdl' ? "elsif" : 'else if')] = t.muted;
        }
        if (snip === 'twodrv') {
          mark[1] = e.conflict ? t.bad : t.accent;
          mark[2] = e.conflict ? t.bad : t.accent;
        }
        H.code(g, code, 6, 8, { lang, size: G.cs, w: c.W - 12, mark, title: (lang === 'vhdl' ? 'VHDL' : 'Verilog') + ' · ' + sp.title, gutter: 6 });
        // status row
        const col = inf.warn ? (inf.kind === 'conflict' ? t.bad : t.warn) : t.good;
        const lab = 'Synthesis infers: ';
        const lw = H.text(g, lab, 8, G.statusY, { size: 12.5, color: t.muted });
        H.text(g, inf.text, 8 + lw, G.statusY, { size: 12.5, bold: true, color: col });
        drawHw(G, t, e);
      }

      function drawHw(G, t, e) {
        const X = (v) => G.ox + v * G.sx;
        const Y = (v) => G.hwY + v * G.sy;
        const P = (x, y) => [X(x), Y(y)];
        const W = (pts, v, o) => H.wire(g, pts.map(([x, y]) => P(x, y)), v, o);
        const padCx = Math.max(X(42), 50);
        const pad = (n, y, label) => {
          const v = n === 'sel' ? H.bin(I.sel, 2) : I[n];
          const k = pads.length;
          const r = H.pad(g, padCx, Y(y), label || n, v, { w: n === 'sel' ? 34 : 28, h: 26, focus: focus === k, labelSize: 12 });
          r.name = n;
          pads.push(r);
        };
        const padQ = [];
        const padL = (n, y, label) => padQ.push([n, y, label]);
        const outPad = (y, v) => {
          H.pad(g, X(428), Y(y), S().out, v, { side: 'right', w: 28, h: 26, clickable: false });
        };
        const gate = (type, x, y, w, h, n, o = {}) => {
          const pin = K.pins(type, X(x), Y(y), w * G.sx, h * G.sy, n);
          K.gate(g, type, X(x), Y(y), w * G.sx, h * G.sy, { inputs: n, active: o.active });
          return { ins: pin.ins.map(([a, b]) => [(a - G.ox) / G.sx, (b - G.hwY) / G.sy]), out: [(pin.out[0] - G.ox) / G.sx, (pin.out[1] - G.hwY) / G.sy] };
        };
        const mux = (x, y, w, h, n, o) => {
          const m = H.mux(g, X(x), Y(y), w * G.sx, h * G.sy, n, o);
          const un = ([a, b]) => [(a - G.ox) / G.sx, (b - G.hwY) / G.sy];
          return { ins: m.ins.map(un), out: un(m.out), sel: un(m.sel) };
        };
        const store = (x, y, w, h, o) => {
          const p = H.store(g, X(x), Y(y), w * G.sx, h * G.sy, o);
          const un = (pp) => pp && [(pp[0] - G.ox) / G.sx, (pp[1] - G.hwY) / G.sy];
          return { d: un(p.d), q: un(p.q), en: un(p.en), clk: un(p.clk) };
        };
        const cnst = (x, y, v) => {
          K.panel(g, X(x) - 11, Y(y) - 10, 22, 20, { r: 4, fill: t.panel, stroke: t.line });
          H.text(g, String(v), X(x), Y(y) + 0.5, { align: 'center', size: 12, mono: true, bold: true, color: H.levelCol(v) });
        };
        const PADR = (padCx + 15 - G.ox) / G.sx; // right edge of the input pads (design units)
        const flash = Math.max(0, 1 - (tNow - lastEdge) / 0.9);

        if (snip === 'assign') {
          padL('a', 26); padL('b', 66); padL('c', 120);
          const A = gate('AND', 130, 30, 56, 44, 2);
          const O = gate('OR', 250, 64, 56, 44, 2);
          const ab = I.a & I.b;
          W([[PADR, 26], [96, 26], [96, A.ins[0][1]], A.ins[0]], I.a);
          W([[PADR, 66], [96, 66], [96, A.ins[1][1]], A.ins[1]], I.b);
          W([A.out, [216, A.out[1]], [216, O.ins[0][1]], O.ins[0]], ab);
          W([[PADR, 120], [226, 120], [226, O.ins[1][1]], O.ins[1]], I.c);
          W([O.out, [412, O.out[1]]], e.y);
          outPad(O.out[1], e.y);
        } else if (snip === 'ternary') {
          padL('a', 30); padL('b', 92); padL('s', 158);
          const M = mux(220, 26, 50, 108, 2, { labels: ['1', '0'], active: I.s ? 0 : 1 });
          W([[PADR, 30], [150, 30], [150, M.ins[0][1]], M.ins[0]], I.a);
          W([[PADR, 92], [160, 92], [160, M.ins[1][1]], M.ins[1]], I.b);
          W([[PADR, 158], [M.sel[0], 158], M.sel], I.s);
          W([M.out, [412, M.out[1]]], e.y);
          outPad(M.out[1], e.y);
        } else if (snip === 'case') {
          padL('d0', 24); padL('d1', 62); padL('d2', 100); padL('sel', 172);
          const M = mux(190, 10, 54, 150, 4, { labels: ['00', '01', '10', '11'], active: I.sel });
          W([[PADR, 24], [120, 24], [120, M.ins[0][1]], M.ins[0]], I.d0);
          W([[PADR, 62], [134, 62], [134, M.ins[1][1]], M.ins[1]], I.d1);
          W([[PADR, 100], [148, 100], [148, M.ins[2][1]], M.ins[2]], I.d2);
          const selBus = '#8a63d2';
          const bus = (pts) => EL.draw.wire(g, pts.map(([x, y]) => P(x, y)), { color: selBus, width: 3.4 });
          bus([[PADR + 4, 172], [fixed ? M.sel[0] : 268, 172]]);
          bus([[M.sel[0], 172], M.sel]);
          const muxOut = I.sel === 3 ? (fixed ? 0 : null) : [I.d0, I.d1, I.d2][I.sel];
          if (fixed) {
            cnst(164, M.ins[3][1], 0);
            W([[175, M.ins[3][1]], M.ins[3]], 0);
            W([M.out, [412, M.out[1]]], e.y);
            outPad(M.out[1], e.y);
          } else {
            H.text(g, 'nothing', X(150), Y(M.ins[3][1]), { align: 'center', size: 10.5, color: t.warn });
            const Lt = store(334, M.out[1] - 18, 70, 62, { kind: 'latch', bit: q, warn: true, name: 'latch' });
            W([M.out, Lt.d], muxOut == null ? null : muxOut);
            // enable = sel ≠ 11 = NAND(sel1, sel0)
            const N = gate('NAND', 276, 128, 42, 30, 2);
            W([[258, 172], [258, N.ins[0][1]], N.ins[0]], (I.sel >> 1) & 1);
            W([[266, 172], [266, N.ins[1][1]], N.ins[1]], I.sel & 1);
            const en = I.sel === 3 ? 0 : 1;
            W([N.out, [324, N.out[1]], [324, Lt.en[1]], Lt.en], en);
            H.text(g, 'sel ≠ 11', X(300), Y(172), { align: 'left', size: 10.5, color: t.muted });
            W([Lt.q, [412, Lt.q[1]]], q);
            outPad(Lt.q[1], q);
          }
        } else if (snip === 'if') {
          padL('d', 58); padL('en', 122);
          if (fixed) {
            const A = gate('AND', 220, 60, 56, 44, 2);
            W([[PADR, 58], [180, 58], [180, A.ins[0][1]], A.ins[0]], I.d);
            W([[PADR, 122], [180, 122], [180, A.ins[1][1]], A.ins[1]], I.en);
            W([A.out, [412, A.out[1]]], e.y);
            outPad(A.out[1], e.y);
          } else {
            const Lt = store(220, 38, 68, 70, { kind: 'latch', bit: q, warn: true, name: 'D latch' });
            W([[PADR, 58], [170, 58], [170, Lt.d[1]], Lt.d], I.d);
            W([[PADR, 122], [180, 122], [180, Lt.en[1]], Lt.en], I.en);
            W([Lt.q, [412, Lt.q[1]]], q);
            outPad(Lt.q[1], q);
            H.text(g, I.en ? 'transparent: q follows d' : 'holding: q keeps ' + q, X(254), Y(132), { align: 'center', size: 11, bold: true, color: I.en ? t.accent : t.warn });
          }
        } else if (snip === 'clocked') {
          padL('d', 58); padL('clk', 122);
          const F = store(220, 37, 68, 72, { kind: 'ff', bit: q, flash, name: 'D flip-flop' });
          W([[PADR, 58], [170, 58], [170, F.d[1]], F.d], I.d);
          W([[PADR, 122], [180, 122], [180, F.clk[1]], F.clk], I.clk);
          W([F.q, [412, F.q[1]]], q);
          outPad(F.q[1], q);
          H.text(g, 'q changes only at a rising edge of clk', X(254), Y(132), { align: 'center', size: 11, color: t.muted });
        } else if (snip === 'enrst') {
          padL('d', 26); padL('en', 92); padL('rst', 132); padL('clk', 172);
          const ME = mux(150, 10, 42, 66, 2, { labels: ['1', '0'], active: I.en ? 0 : 1 });
          const MR = mux(240, 22, 42, 66, 2, { labels: ['0', '1'], active: I.rst ? 1 : 0 });
          const F = store(318, MR.out[1] - 22, 64, 72, { kind: 'ff', bit: q, flash, name: 'flip-flop' });
          W([[PADR, 26], [130, 26], [130, ME.ins[0][1]], ME.ins[0]], I.d);
          W([[PADR, 92], [ME.sel[0], 92], ME.sel], I.en);
          W([ME.out, [216, ME.out[1]], [216, MR.ins[0][1]], MR.ins[0]], e.muxE);
          cnst(220, MR.ins[1][1], 0);
          W([[231, MR.ins[1][1]], MR.ins[1]], 0);
          W([[PADR, 132], [MR.sel[0], 132], MR.sel], I.rst);
          W([MR.out, [300, MR.out[1]], [300, F.d[1]], F.d], e.dIn);
          W([[PADR, 172], [306, 172], [306, F.clk[1]], F.clk], I.clk);
          // feedback q → mux input 0
          W([F.q, [400, F.q[1]], [400, 188], [112, 188], [112, ME.ins[1][1]], ME.ins[1]], q);
          W([[400, F.q[1]], [412, F.q[1]]], q);
          outPad(F.q[1], q);
        } else if (snip === 'twodrv') {
          padL('a', 46); padL('b', 140);
          const B1 = gate('BUF', 200, 30, 44, 32, 1);
          const B2 = gate('BUF', 200, 124, 44, 32, 1);
          W([[PADR, 46], B1.ins[0]], I.a);
          W([[PADR, 140], B2.ins[0]], I.b);
          W([B1.out, [310, B1.out[1]], [310, 93]], I.a);
          W([B2.out, [310, B2.out[1]], [310, 93]], I.b);
          W([[310, 93], [412, 93]], e.y);
          K.panel(g, X(310) - 6, Y(93) - 6, 12, 12, { r: 6, fill: e.conflict ? t.bad : H.levelCol(e.y), stroke: false });
          if (e.conflict) H.text(g, '⚡ 1 fights 0', X(310) + 12, Y(76), { size: 11.5, bold: true, color: t.bad });
          H.text(g, 'driver 1', X(222), Y(20), { align: 'center', size: 10.5, color: t.muted });
          H.text(g, 'driver 2', X(222), Y(114), { align: 'center', size: 10.5, color: t.muted });
          outPad(93, e.y);
        }
        padQ.forEach((a) => pad(...a));
        narrate(e);
      }

      function narrate(e) {
        const v = lang === 'vhdl';
        let md = '';
        if (snip === 'assign') md = 'One statement, two gates. The output follows the inputs **all the time**, after the gate delays — there is no “running” the line. y = (' + I.a + '·' + I.b + ') + ' + I.c + ' = **' + e.y + '**.';
        else if (snip === 'ternary') md = 'A choice between two values is a **multiplexer**. s = ' + I.s + ', so the ' + (I.s ? '**1**' : '**0**') + ' input (' + (I.s ? 'a' : 'b') + ') reaches y.';
        else if (snip === 'case') {
          if (fixed) md = 'Every value of sel now gives y a value, so the case statement is a plain **4-to-1 multiplexer** with its fourth input tied to 0. No memory, no latch.';
          else if (I.sel === 3) md = '**sel = 11: no branch assigns y.** The code says y must keep its old value, so synthesis puts a **latch** behind the multiplexer and closes it whenever sel = 11. It is holding **' + q + '** now — change d0…d2 and y does not move. Tools report this as a warning (“latch inferred”).';
          else md = 'sel = ' + H.bin(I.sel, 2) + ' selects d' + I.sel + '. The latch is open and passes the value. Now set **sel = 11** (click sel until it shows 11), the case that has no assignment.';
        } else if (snip === 'if') {
          if (fixed) md = 'With the else branch q is defined for every input: ' + (v ? "q <= d when en = '1', else '0'" : 'q = en ? d : 0') + '. That is just an **AND gate**. A combinational description must give every output a value on every path.';
          else if (I.en) md = 'en = 1: the latch is **transparent** and q follows d. Now set **en = 0** — the case the code forgot.';
          else md = 'en = 0 and there is no else, so q must keep its old value: **q = ' + q + '**, whatever d does. Something has to remember — synthesis builds a **level-sensitive D latch**, almost never what was meant. Switch on **Add the missing else**.';
        } else if (snip === 'clocked') md = 'Here a missing else is right: between clock edges q **should** hold, and that is exactly what a flip-flop does. ' + (v ? 'rising_edge(clk)' : 'posedge clk') + ' makes it edge-triggered — no latch. Rising edges so far: **' + edges + '**.';
        else if (snip === 'enrst') md = 'Each condition becomes a multiplexer in front of the flip-flop: **en** chooses d or the old q (feedback, so the value holds), **rst** forces 0. The reset is checked first, so it wins. Reset and enable are only looked at on the rising edge: this is a **synchronous** reset. Edges: **' + edges + '**.';
        else if (snip === 'twodrv') md = e.conflict
          ? 'a = ' + I.a + ' and b = ' + I.b + ': one driver pulls y high while the other pulls it low. In simulation y becomes **' + (v ? "'X'" : 'x') + '** (unknown); on a chip it would be a short circuit. Synthesis stops with an error (“multiple drivers”). Give every signal **one** assignment, or use one process / always block with if or case.'
          : 'While a = b the two drivers agree and y looks fine — the bug hides until they differ. Make **a ≠ b**.';
        say(md);
      }

      let lastKey = '';
      function emit() {
        const s = api.state();
        const k = JSON.stringify(s);
        if (k !== lastKey) {
          lastKey = k;
          ctx.emit(s);
        }
      }
      const loop = ctx.loop((dt) => {
        tNow += dt;
        draw();
      }, { autoplay: true });

      /* ---------------- controls */
      const gS = ctx.group('Code');
      const selS = ctx.select({ label: 'Snippet', options: ORDER.map((k) => [k, SNIPS[k].title]), value: snip, group: gS, onChange: (v) => setSnip(v) });
      const segL = ctx.segmented({ label: 'Language', options: [['vhdl', 'VHDL'], ['verilog', 'Verilog']], value: lang, group: gS, onChange: (v) => { lang = v; H.setLang(v); refresh(); } });
      const tgF = ctx.toggle({ label: 'Add the missing else / default', value: fixed, group: gS, onChange: (v) => { fixed = !!v; settleLatch(); refresh(); } });
      const gI = ctx.group('Inputs');
      let inBtns = [];
      function buildInputs() {
        inBtns.forEach((b) => b.remove());
        inBtns = S().inputs.map((n) => ctx.button(n === 'sel' ? 'sel + 1' : n === 'clk' ? 'Toggle clk' : 'Toggle ' + n, () => clickPad(n), '', null, gI));
        if (S().seq) inBtns.push(ctx.button('Clock pulse', () => clockPulse(), '', null, gI));
      }
      function refresh() {
        K.show(tgF, !!S().fixable);
        const lab = tgF.querySelector('.ctl-label') || tgF.lastChild;
        if (lab && S().fixLabel) lab.textContent = S().fixLabel;
        tgF.input.checked = fixed;
        c.fit();
        draw();
        emit();
      }
      function setSnip(v) {
        snip = SNIPS[v] ? v : 'assign';
        selS.input.value = snip;
        focus = -1;
        q = 0;
        edges = 0;
        I.clk = 0;
        settleLatch();
        buildInputs();
        refresh();
      }
      function clickPad(n) {
        if (n === 'sel') setInput('sel', I.sel + 1);
        else setInput(n, 1 - I[n]);
        draw();
        emit();
      }
      H.onLang(ctx, (v) => { if (v !== lang) { lang = v; segL.set(v); refresh(); } });
      c.cv.addEventListener('pointerdown', (ev) => {
        const r = H.hit(pads, c.pos(ev), 5);
        if (r) clickPad(r.name);
      });
      c.cv.addEventListener('keydown', (ev) => {
        const n = S().inputs.length;
        if (ev.key === 'ArrowDown') focus = (focus + 1 + n) % n;
        else if (ev.key === 'ArrowUp') focus = (focus - 1 + n) % n;
        else if ((ev.key === ' ' || ev.key === 'Enter') && focus >= 0) clickPad(S().inputs[focus]);
        else return;
        ev.preventDefault();
        draw();
      });
      c.cv.addEventListener('blur', () => { focus = -1; draw(); });
      const api = {
        state() {
          const e = evalNow();
          const inf = S().infer(fixed);
          const st = {
            snippet: snip, lang, fixed, inferred: inf.kind, latch: inf.kind === 'latch', ff: inf.kind === 'ff',
            conflict: !!e.conflict, holding: !!e.hold, edges, out: e.y, sel: I.sel,
          };
          S().inputs.forEach((n) => { if (n !== 'sel') st[n] = I[n]; });
          st[S().out] = e.y;
          return st;
        },
        set(p) {
          // {seq: [patch, patch, …]} applies several patches in order (inputs changed one after another)
          if (Array.isArray(p.seq)) {
            p.seq.forEach((q) => api.set(q));
            return;
          }
          if (p.snippet != null && p.snippet !== snip) setSnip(p.snippet);
          if (p.lang === 'vhdl' || p.lang === 'verilog') { lang = p.lang; segL.set(lang); }
          if (p.fixed != null) { fixed = !!p.fixed; settleLatch(); }
          ['a', 'b', 'c', 's', 'd0', 'd1', 'd2', 'd', 'en', 'rst'].forEach((n) => { if (p[n] != null) setInput(n, Number(p[n])); });
          if (p.sel != null) setInput('sel', Number(p.sel));
          if (p.clock) {
            const k = p.clock === true ? 1 : Number(p.clock);
            for (let i = 0; i < k; i++) { setInput('clk', 0); setInput('clk', 1); setInput('clk', 0); }
          }
          refresh();
        },
        destroy() {},
      };
      settleLatch();
      buildInputs();
      refresh();
      void loop;
      return api;
    },
  });
})();
