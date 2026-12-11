/* Digital → HDL: hdl-concurrency — the same three statements run as software (one processor, a program
 * counter walking line by line in a loop) and as hardware (three gates that all work at once, each
 * reacting only when one of its inputs changes). The learner toggles the inputs and can reverse the
 * order of the statements: the software then needs extra passes, the hardware does not change at all. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const H = EL.hdlKit;

  const TS = 0.8; // seconds (at 1×) per software statement
  const TAU = 0.5; // seconds (at 1×) per gate delay

  const PROGRAMS = {
    chain: {
      title: 'chain',
      sw: ['x = a & b;', 'y = x | c;', 'z = !y;'],
      vhdl: ['x <= a and b;', 'y <= x or c;', 'z <= not y;'],
      verilog: ['assign x = a & b;', 'assign y = x | c;', 'assign z = ~y;'],
      gates: [
        { out: 'x', type: 'AND', ins: ['a', 'b'], f: (p, q) => p & q },
        { out: 'y', type: 'OR', ins: ['x', 'c'], f: (p, q) => p | q },
        { out: 'z', type: 'NOT', ins: ['y'], f: (p) => 1 - p },
      ],
    },
    parallel: {
      title: 'independent',
      sw: ['x = a & b;', 'y = b | c;', 'z = a ^ c;'],
      vhdl: ['x <= a and b;', 'y <= b or c;', 'z <= a xor c;'],
      verilog: ['assign x = a & b;', 'assign y = b | c;', 'assign z = a ^ c;'],
      gates: [
        { out: 'x', type: 'AND', ins: ['a', 'b'], f: (p, q) => p & q },
        { out: 'y', type: 'OR', ins: ['b', 'c'], f: (p, q) => p | q },
        { out: 'z', type: 'XOR', ins: ['a', 'c'], f: (p, q) => p ^ q },
      ],
    },
  };
  const VARS = ['x', 'y', 'z'];

  EL.sim('hdl-concurrency', {
    title: 'Software runs line by line, hardware runs all at once',
    kind: 'animation',
    category: 'digital',
    subcategory: 'hdl-fpga',
    description: 'The same three statements as a program (a program counter steps through them in a loop) and as HDL (three gates that all work at the same time). Toggle the inputs, reverse the statement order and watch which side cares.',
    howto:
      '* Click the input pads **a**, **b**, **c** on the hardware side (or use the buttons below) to change an input. Both sides see the same inputs.\n' +
      '* **Software:** one processor executes one statement at a time, over and over (`while (1)`), so an output only changes when the program counter reaches its line. A value with an amber frame is out of date.\n' +
      '* **Hardware:** every statement is a gate of its own. A gate glows while its output is changing (one gate delay) — and only when one of its inputs has changed.\n' +
      '* **Reverse the order** of the statements: the software now needs more passes to settle, while the hardware is exactly the same circuit.',
    defaults: { program: 'chain', reversed: false, lang: '' },
    create(root, params, ctx) {
      let prog = PROGRAMS[params.program] ? params.program : 'chain';
      let reversed = !!params.reversed;
      let lang = params.lang === 'vhdl' || params.lang === 'verilog' ? params.lang : H.lang();
      const say = K.narrator(ctx);

      /* ---------------- model */
      let now = 0;
      const inp = { a: 1, b: 0, c: 0 };
      let hw = {}, sw = {};
      let events = []; // hardware: {t, sig, v, gate}
      let busy = {}; // gate index → {t0, t1}
      let flashHw = {}, flashSw = {};
      let pcPos = 0; // position in execution order (0..2)
      let pcT = 0; // time the current statement started
      let swCount = 0; // statements executed since the last input change
      let swSettledAfter = 0, hwSettledAfter = 0;
      let tChange = -1; // time of the last input change
      let swDone = true, hwDone = true;
      let lastEmit = '';

      const P = () => PROGRAMS[prog];
      const order = () => (reversed ? [2, 1, 0] : [0, 1, 2]);
      const val = (st, n) => (n in inp ? inp[n] : st[n]);
      function settleAll() {
        const st = {};
        for (let k = 0; k < 4; k++) P().gates.forEach((gt) => (st[gt.out] = gt.f(...gt.ins.map((n) => (n in inp ? inp[n] : st[n] || 0)))));
        return st;
      }
      function resetModel() {
        hw = settleAll();
        sw = Object.assign({}, hw);
        events = [];
        busy = {};
        flashHw = {};
        flashSw = {};
        pcPos = 0;
        pcT = now;
        swCount = 0;
        swDone = hwDone = true;
        tChange = -1;
        swSettledAfter = hwSettledAfter = 0;
      }
      resetModel();

      function schedule(gi) {
        const gt = P().gates[gi];
        const nv = gt.f(...gt.ins.map((n) => val(hw, n)));
        events = events.filter((e) => e.gate !== gi);
        if (nv !== hw[gt.out]) {
          events.push({ t: now + TAU, sig: gt.out, v: nv, gate: gi });
          busy[gi] = { t0: now, t1: now + TAU };
        } else delete busy[gi];
      }
      function toggle(n) {
        inp[n] = 1 - inp[n];
        tChange = now;
        swCount = 0;
        swDone = hwDone = false;
        P().gates.forEach((gt, gi) => {
          if (gt.ins.includes(n)) schedule(gi);
        });
        if (!events.length) {
          hwDone = true;
          hwSettledAfter = 0;
        }
        checkSw();
        if (!loop.running) {
          if (EL.settings.get('motion') === 'reduced') settleNow();
          else loop.play();
        }
        draw();
        emit();
      }
      const correct = () => settleAll();
      function checkSw() {
        if (swDone) return;
        const c = correct();
        if (VARS.every((v) => sw[v] === c[v])) {
          swDone = true;
          swSettledAfter = swCount;
        }
      }
      function execStatement() {
        const gi = order()[pcPos];
        const gt = P().gates[gi];
        const nv = gt.f(...gt.ins.map((n) => val(sw, n)));
        if (nv !== sw[gt.out]) flashSw[gt.out] = now;
        sw[gt.out] = nv;
        if (!swDone) {
          swCount++;
          checkSw();
        }
      }
      function advance(dt) {
        const t1 = now + dt;
        // hardware events in time order
        for (;;) {
          events.sort((p, q) => p.t - q.t);
          const e = events[0];
          if (!e || e.t > t1) break;
          now = e.t;
          events.shift();
          delete busy[e.gate];
          hw[e.sig] = e.v;
          flashHw[e.sig] = now;
          P().gates.forEach((gt, gi) => {
            if (gt.ins.includes(e.sig)) schedule(gi);
          });
          if (!events.length && !hwDone) {
            hwDone = true;
            hwSettledAfter = Math.round((now - tChange) / TAU);
          }
        }
        // software: one statement per TS
        let tt = now;
        while (pcT + TS <= t1) {
          pcT += TS;
          tt = pcT;
          now = tt;
          pcPos = (pcPos + 1) % 3;
          execStatement();
        }
        now = t1;
      }
      function settleNow() {
        for (let k = 0; k < 40 && (!swDone || !hwDone); k++) advance(TS / 2);
      }

      /* ---------------- layout */
      const narrow = (W) => W < 720;
      const codeSize = (W) => (W < 420 ? 11.5 : 12.5);
      function geo(W) {
        const nar = narrow(W);
        const cs = codeSize(W);
        const swCodeH = H.codeH(5, { size: cs });
        const hwCodeH = H.codeH(4, { size: cs });
        const head = 26;
        const varsH = 118;
        const circH = 176;
        if (!nar) {
          const colW = (W - 30) / 2;
          const left = { x: 10, y: 8, w: colW };
          const right = { x: 20 + colW, y: 8, w: colW };
          const top = 8 + head;
          const bodyY = top + Math.max(swCodeH, hwCodeH) + 12;
          const Hh = bodyY + Math.max(varsH, circH) + 8;
          return { nar, cs, left, right, swCode: top, hwCode: top, swBody: bodyY, hwBody: bodyY, H: Hh, swCodeH, hwCodeH, head };
        }
        const left = { x: 8, y: 6, w: W - 16 };
        const swCode = 6 + head;
        const swBody = swCode + swCodeH + 10;
        const rightY = swBody + varsH + 10;
        const right = { x: 8, y: rightY, w: W - 16 };
        const hwCode = rightY + head;
        const hwBody = hwCode + hwCodeH + 10;
        return { nar, cs, left, right, swCode, hwCode, swBody, hwBody, H: hwBody + circH + 8, swCodeH, hwCodeH, head };
      }
      const c = K.canvas(ctx, root, (w) => geo(w).H);
      const g = c.g;
      let pads = [];

      /* ---------------- drawing */
      const fl = (tm) => (tm == null ? 0 : Math.max(0, 1 - (now - tm) / 0.7));
      function panelHead(x, y, w, title, sub, col) {
        const t = ctx.theme();
        H.text(g, title, x + 2, y + 10, { size: 13.5, bold: true, color: col || t.ink });
        if (sub) H.text(g, sub, x + w - 2, y + 10, { size: 11, align: 'right', color: t.muted });
      }
      function draw() {
        const t = ctx.theme();
        const G = geo(c.W);
        c.clear();
        pads = [];
        const ord = order();
        const p = P();
        const correctNow = correct();

        /* ----- software side */
        const L = G.left;
        panelHead(L.x, L.y, L.w, 'As software', G.nar ? 'one processor · PC → line ' + (2 + pcPos) : 'one processor, one line at a time', t.analog || t.warn);
        const swLines = ['while (1) {'].concat(ord.map((i) => '  ' + p.sw[i])).concat(['}']);
        const curLine = 1 + pcPos;
        const swMark = {};
        swMark[curLine] = t.warn;
        const notes = {};
        ord.forEach((gi, k) => {
          const v = p.gates[gi].out;
          if (fl(flashSw[v]) > 0 && k === pcPos) notes[1 + k] = { text: v + ' = ' + sw[v], color: H.CODE_MARK };
        });
        H.code(g, swLines, L.x, G.swCode, { lang: 'js', size: G.cs, w: L.w, mark: swMark, arrow: curLine, notes });
        // memory boxes: inputs and variables
        const by = G.swBody + 18;
        const bw = Math.min(58, (L.w - 40) / 6.6), bh = 30;
        const gap = Math.min(16, (L.w - bw * 6) / 7);
        let bx = L.x + gap;
        H.text(g, 'inputs read', L.x + gap, G.swBody + 2, { size: 10.5, color: t.muted });
        ['a', 'b', 'c'].forEach((n) => {
          H.box(g, bx, by + 4, bw, bh, { name: n, value: inp[n], col: t.muted, size: 14 });
          bx += bw + gap;
        });
        const vx0 = bx + gap * 0.5;
        H.text(g, 'variables in memory', vx0, G.swBody + 2, { size: 10.5, color: t.muted });
        bx = vx0;
        VARS.forEach((n) => {
          const stale = sw[n] !== correctNow[n];
          H.box(g, bx, by + 4, bw, bh, { name: n, value: sw[n], col: t.digital, flash: fl(flashSw[n]), stale, size: 14 });
          bx += bw + gap;
        });
        const msgY = by + bh + 30;
        if (swDone) H.text(g, swSettledAfter ? '✓ up to date after ' + swSettledAfter + ' statement' + (swSettledAfter > 1 ? 's' : '') : '✓ up to date', L.x + gap, msgY, { size: 12, bold: true, color: t.good });
        else H.text(g, 'out of date: waiting for the program counter…', L.x + gap, msgY, { size: 12, bold: true, color: t.warn });
        if (!G.nar) H.text(g, 'PC → line ' + (curLine + 1), L.x + L.w - 4, msgY, { size: 11.5, mono: true, bold: true, align: 'right', color: t.muted });

        /* ----- hardware side */
        const R = G.right;
        panelHead(R.x, R.y, R.w, 'As hardware (' + (lang === 'vhdl' ? 'VHDL' : 'Verilog') + ')', G.nar ? 'three gates at once' : 'three gates, all working at once', t.digital);
        const hwSrc = (lang === 'vhdl' ? p.vhdl : p.verilog);
        const hwLines = [lang === 'vhdl' ? '-- concurrent statements' : '// continuous assignments'].concat(ord.map((i) => hwSrc[i]));
        const hwMark = {};
        const hwNotes = {};
        ord.forEach((gi, k) => {
          if (busy[gi]) hwMark[1 + k] = t.accent;
          const v = p.gates[gi].out;
          if (fl(flashHw[v]) > 0) hwNotes[1 + k] = { text: v + ' = ' + hw[v], color: '#89ddff' };
        });
        H.code(g, hwLines, R.x, G.hwCode, { lang, size: G.cs, w: R.w, mark: hwMark, notes: hwNotes, gutter: 8 });
        drawCircuit(R.x, G.hwBody, R.w, t);
        // status, top right of the circuit area
        const sy = G.hwBody + 8;
        if (hwDone) H.text(g, hwSettledAfter ? '✓ settled after ' + hwSettledAfter + ' gate delay' + (hwSettledAfter > 1 ? 's' : '') : '✓ settled', R.x + R.w - 4, sy, { size: 12, bold: true, align: 'right', color: t.good });
        else H.text(g, 'gates switching…', R.x + R.w - 4, sy, { size: 12, bold: true, align: 'right', color: t.accent });

        narrate();
      }

      function drawCircuit(x0, y0, w, t) {
        const p = P();
        const s = Math.min(1.12, w / 400);
        const X = (v) => x0 + v * s;
        const Y = (v) => y0 + v * s;
        // rails for a, b, c
        const rails = { a: 30, b: 68, c: 106 };
        const railTop = 34;
        // gate positions
        const gw = 46, gh = 30;
        const pos = prog === 'chain'
          ? [[140, 50], [204, 90], [272, 128]]
          : [[160, 50], [160, 90], [160, 130]];
        const pins = p.gates.map((gt, gi) => {
          const [gx, gy] = pos[gi];
          return K.pins(gt.type, X(gx), Y(gy), gw * s, gh * s, gt.ins.length);
        });
        // rails end at their lowest tap
        Object.keys(rails).forEach((n) => {
          let bot = railTop + 20;
          p.gates.forEach((gt, gi) => gt.ins.forEach((m, k) => { if (m === n) bot = Math.max(bot, (pins[gi].ins[k][1] - y0) / s + 6); }));
          H.wire(g, [[X(rails[n]), Y(railTop + 12)], [X(rails[n]), Y(bot)]], inp[n], { width: inp[n] ? 2.6 : 2 });
        });
        // wires into the gates
        p.gates.forEach((gt, gi) => {
          const pp = pins[gi];
          gt.ins.forEach((n, k) => {
            const [ix, iy] = pp.ins[k];
            if (n in rails) {
              H.wire(g, [[X(rails[n]), iy], [ix, iy]], inp[n]);
              D.dot(g, X(rails[n]), iy, 3, H.levelCol(inp[n]));
            } else {
              // from another gate's output
              const src = p.gates.findIndex((q) => q.out === n);
              const [ox, oy] = pins[src].out;
              const mx = Math.min(ix - 10 * s, ox + 26 * s);
              H.wire(g, [[ox, oy], [mx, oy], [mx, iy], [ix, iy]], hw[n]);
            }
          });
        });
        // gates
        const tNow = now;
        p.gates.forEach((gt, gi) => {
          const [gx, gy] = pos[gi];
          const b = busy[gi];
          const f = b ? (tNow - b.t0) / (b.t1 - b.t0) : -1;
          K.gate(g, gt.type, X(gx), Y(gy), gw * s, gh * s, { inputs: gt.ins.length, busy: f, active: fl(flashHw[gt.out]) > 0 });
        });
        // outputs: a value chip after every gate
        p.gates.forEach((gt, gi) => {
          const [ox, oy] = pins[gi].out;
          const used = p.gates.some((q) => q.ins.includes(gt.out));
          const len = used ? 22 * s : (prog === 'chain' ? 30 : 60) * s;
          H.wire(g, [[ox, oy], [ox + len, oy]], hw[gt.out]);
          const cx = ox + len + 2;
          const v = hw[gt.out];
          const f = fl(flashHw[gt.out]);
          g.save();
          const cw = 40 * Math.max(0.85, s);
          D.roundRect(g, cx, oy - 11, cw, 22, 5);
          g.fillStyle = f > 0 ? K.rgba(t.accent, 0.15 + 0.25 * f) : t.panel;
          g.fill();
          g.strokeStyle = f > 0 ? t.accent : H.levelCol(v);
          g.lineWidth = 1.6;
          g.stroke();
          g.restore();
          H.text(g, gt.out + '=' + v, cx + cw / 2, oy + 0.5, { align: 'center', size: 12, mono: true, bold: true, color: H.levelCol(v) });
        });
        // input pads (clickable)
        Object.keys(rails).forEach((n) => {
          const r = H.pad(g, X(rails[n]), Y(railTop), n, inp[n], { side: 'above', w: 28, h: 26 });
          r.name = n;
          pads.push(r);
        });
      }

      function narrate() {
        const p = P();
        let md;
        if (tChange < 0) {
          md = 'Both sides compute the same three results from **a**, **b** and **c**. The program counter keeps cycling through the loop; the gates sit still, because no input is changing. **Click an input pad** on the hardware side to change it.';
        } else if (!hwDone || !swDone) {
          const busyG = Object.keys(busy).map((i) => p.gates[i].out);
          md = (busyG.length ? 'Hardware: the gate' + (busyG.length > 1 ? 's' : '') + ' driving **' + busyG.join('** and **') + '** ' + (busyG.length > 1 ? 'are' : 'is') + ' switching — at the same moment, side by side. ' : 'Hardware: settled. ') +
            (swDone ? 'Software: up to date.' : 'Software: the processor must reach each statement in turn; a result only changes when its line runs.');
        } else {
          md = 'Both sides agree again. The hardware needed **' + hwSettledAfter + '** gate delay' + (hwSettledAfter === 1 ? '' : 's') + ' (only the gates whose inputs changed did anything); the software needed **' + swSettledAfter + '** statement' + (swSettledAfter === 1 ? '' : 's') + '.' +
            (prog === 'chain' && reversed ? ' With the order reversed, each statement reads a value that has not been recomputed yet, so the program needs extra passes — the circuit is unchanged.' : prog === 'chain' ? ' Try **Reverse the statement order**.' : '');
        }
        say(md);
      }
      function emit() {
        const s = api.state();
        const key = JSON.stringify(s);
        if (key !== lastEmit) {
          lastEmit = key;
          ctx.emit(s);
        }
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) advance(dt);
        draw();
        if (dt > 0) emit();
      });
      ctx.playbar(loop, { reset: () => { now = 0; resetModel(); }, stepDt: TS / 4 });

      /* ---------------- controls */
      const gP = ctx.group('Statements');
      const segP = ctx.segmented({ label: 'Program', options: [['chain', 'a chain'], ['parallel', 'independent']], value: prog, group: gP, onChange: (v) => setProg(v) });
      const tgR = ctx.toggle({ label: 'Reverse the statement order', value: reversed, group: gP, onChange: (v) => setRev(v) });
      const segL = ctx.segmented({ label: 'HDL', options: [['vhdl', 'VHDL'], ['verilog', 'Verilog']], value: lang, group: gP, onChange: (v) => { lang = v; H.setLang(v); loop.redraw(); } });
      const gI = ctx.group('Inputs');
      ['a', 'b', 'c'].forEach((n) => ctx.button('Toggle ' + n, () => toggle(n), '', null, gI));
      H.onLang(ctx, (v) => { if (v !== lang) { lang = v; segL.set(v); loop.redraw(); } });

      function setProg(v) {
        prog = PROGRAMS[v] ? v : 'chain';
        segP.set(prog);
        resetModel();
        loop.redraw();
        emit();
      }
      function setRev(v) {
        reversed = !!v;
        tgR.input.checked = reversed;
        // the circuit does not change; the program counter restarts at the first line
        pcPos = 0;
        pcT = now;
        loop.redraw();
        emit();
      }

      c.cv.addEventListener('pointerdown', (e) => {
        const r = H.hit(pads, c.pos(e), 6);
        if (r) toggle(r.name);
      });

      const api = {
        state: () => ({
          program: prog, reversed, lang, a: inp.a, b: inp.b, c: inp.c,
          swX: sw.x, swY: sw.y, swZ: sw.z, hwX: hw.x, hwY: hw.y, hwZ: hw.z,
          swDone, hwDone, swStatements: swSettledAfter, hwDelays: hwSettledAfter, pcLine: pcPos + 1,
        }),
        set(p) {
          if (p.program != null) setProg(p.program);
          if (p.reversed != null) setRev(p.reversed);
          if (p.lang === 'vhdl' || p.lang === 'verilog') { lang = p.lang; segL.set(lang); }
          ['a', 'b', 'c'].forEach((n) => { if (p[n] != null && Number(p[n]) !== inp[n]) toggle(n); });
          if (p.settle) settleNow();
          loop.redraw();
          emit();
        },
        destroy() {},
      };
      return api;
    },
  });
})();
