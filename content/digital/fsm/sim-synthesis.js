/* Digital → Finite state machines: from state table to gates (fsm-synthesis).
 * A worksheet (state table → assigned table → flip-flop inputs and K-maps → equations) above a
 * gate-level circuit built from those equations, which you can clock. Uses EL.fsmKit, EL.dlogic. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const F = EL.fsmKit;
  const DL = EL.dlogic;
  const { h } = EL.util;

  const PRESETS = {
    'spike-moore': {
      title: 'Spike detector 010 (Moore)',
      make: () => F.detector('010', 'moore'),
      spec: 'Input x, output z. **z = 1 for one clock cycle** after x has shown 0, 1, 0 on three consecutive clock edges. Overlapping patterns count: 01010 contains two. Moore: the output belongs to a state, so a fourth state “found 010” is needed.',
    },
    'spike-mealy': {
      title: 'Spike detector 010 (Mealy)',
      make: () => F.detector('010', 'mealy'),
      spec: 'Input x, output z: the overlapping 010 detector again, this time as a Mealy machine. **z = 1 during the clock cycle in which the final 0 arrives** (the machine has seen 01 and x is now 0). The output sits on a transition, so three states are enough.',
    },
    crossing: {
      title: 'Crosswalk signal (Moore)',
      make: F.presets.crossing,
      spec: 'Inputs: **B** (a pedestrian pressed the button) and **T** (the walk timer has run out). Outputs: the traffic signal for the cars **G**, **Y**, **R** and the WALK signal **W**. Cars have green until B = 1; then yellow for one clock period; then red with WALK on until T = 1; then one clock period of red with WALK off before green again.',
    },
  };
  const FF_INFO = {
    D: { pins: ['D'], rule: 'With D flip-flops the input is simply the next state: $D = Q^{+}$. Each D map is a column of the assigned table.' },
    JK: { pins: ['J', 'K'], rule: 'JK excitation: $0 \\to 0$: J = 0, K = X; $0 \\to 1$: J = 1, K = X; $1 \\to 0$: J = X, K = 1; $1 \\to 1$: J = X, K = 0. The many don’t-cares usually give small maps.' },
    T: { pins: ['T'], rule: 'T excitation: T = 1 exactly when the bit must change: $T = Q \\oplus Q^{+}$.' },
  };
  const STEPS = [['1', '1 · State table'], ['2', '2 · Assign codes'], ['3', '3 · Flip-flop inputs, K-maps'], ['4', '4 · Equations'], ['5', '5 · Build and run']];

  EL.sim('fsm-synthesis', {
    title: 'From state table to gates',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'state-machines',
    description: 'Walk a state machine through the whole design procedure: state table, state assignment, flip-flop input maps, minimal equations and finally a gate circuit you can clock. Switch between **D**, **JK** and **T** flip-flops and between binary and Gray codes and watch the logic change.',
    howto:
      '* Pick a machine, a flip-flop type and a state assignment. The worksheet tabs show each design step; the circuit underneath is built from the equations of step 4.\n' +
      '* **K-maps:** X marks a don’t-care — an unused state code, or a JK/T input whose value does not matter. Each loop is one product term.\n' +
      '* **Run it:** set the inputs (buttons, or click the pads on the drawing) and press **Clock ↑**. The rails, product terms and flip-flop inputs are colored by their logic levels.\n' +
      '* Compare the cost (literals and gates) of the three flip-flop types in step 4.',
    defaults: { preset: 'spike-mealy', ff: 'D', assign: 'binary', step: '1' },
    create(root, params, ctx) {
      F.css();
      DL.css();
      let preset = PRESETS[params.preset] ? params.preset : 'spike-mealy';
      let ff = FF_INFO[params.ff] ? params.ff : 'D';
      let assign = params.assign === 'gray' ? 'gray' : 'binary';
      let step = String(params.step || '1');
      let m, sy, code, ins, clocks, trace, flashT = -10, lastKey = '';

      /* ---------------- worksheet ---------------- */
      const ws = h('div.fsm-ws');
      const tabs = h('div.fsm-tabs', { role: 'tablist' });
      const body = h('div');
      ws.append(tabs, body);
      root.appendChild(ws);
      STEPS.forEach(([v, label]) => {
        const b = h('button', { type: 'button', 'data-step': v, 'aria-pressed': String(v === step) }, label);
        b.addEventListener('click', () => setStep(v));
        tabs.appendChild(b);
      });
      function setStep(v) {
        step = String(v);
        tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.step === step)));
        render();
        ctx.emit(state());
      }

      const tex = (s) => EL.inline('$' + s + '$');
      const qBits = () => sy.qNames.map((n) => n.replace('_', '_{') + '}');
      const inHead = (i) => m.inputs.map((n) => n).join('') + ' = ' + m.inStr(i);
      const stateOf = (cd) => sy.codes.indexOf(cd);
      const curRow = () => {
        const s = stateOf(code);
        return { s, i: ins };
      };

      function table(head, rows, o = {}) {
        let html = '<div class="fsm-scroll"><table class="fsm-tt"><thead><tr>' + head.map((c, k) => '<th' + ((o.sep || []).includes(k) ? ' class="sep"' : '') + '>' + c + '</th>').join('') + '</tr></thead><tbody>';
        rows.forEach((r) => {
          html += '<tr' + (r.on ? ' class="on"' : '') + '>' + r.cells.map((c, k) => '<td class="' + ((o.sep || []).includes(k) ? 'sep ' : '') + (String(c).includes('X') || c === '–' ? 'dc' : '') + '">' + c + '</td>').join('') + '</tr>';
        });
        return html + '</tbody></table></div>';
      }

      function stepTable() {
        const cur = curRow();
        const head = ['Present state'];
        for (let i = 0; i < m.N; i++) head.push('next, ' + inHead(i));
        const sepAt = [1];
        if (m.kind === 'moore') m.outputs.forEach((o) => head.push(o));
        else for (let i = 0; i < m.N; i++) head.push('z, ' + inHead(i));
        sepAt.push(1 + m.N);
        const rows = m.states.map((st, s) => {
          const cells = ['<b>' + st.name + '</b>'];
          for (let i = 0; i < m.N; i++) cells.push(m.name(m.step(s, i).n));
          if (m.kind === 'moore') st.out.forEach((v) => cells.push(v));
          else for (let i = 0; i < m.N; i++) cells.push(m.step(s, i).o[0]);
          return { cells, on: s === cur.s };
        });
        let html = '<p>' + EL.inline(PRESETS[preset].spec) + '</p>';
        html += '<h4>State table</h4>' + table(head, rows, { sep: sepAt });
        html += '<p class="dl-small">' + m.states.map((st) => '<b>' + st.name + '</b>: ' + st.desc).join(' · ') + '</p>';
        html += '<p class="dl-small">' + m.S + ' states need ' + sy.nff + ' flip-flop' + (sy.nff > 1 ? 's' : '') + ' (' + (1 << sy.nff) + ' codes' + ((1 << sy.nff) > m.S ? ', ' + ((1 << sy.nff) - m.S) + ' unused' : '') + ').</p>';
        return html;
      }
      function stepAssign() {
        const cur = curRow();
        const qs = sy.qNames.map((n) => n.replace('_', '')).join('');
        const head = ['State', qs];
        for (let i = 0; i < m.N; i++) head.push(EL.inline('$' + qBits().map((q) => q + '^{+}').join('') + '$') + ', ' + inHead(i));
        if (m.kind === 'moore') m.outputs.forEach((o) => head.push(o));
        else for (let i = 0; i < m.N; i++) head.push('z, ' + inHead(i));
        const rows = [];
        for (let cd = 0; cd < 1 << sy.nff; cd++) {
          const s = stateOf(cd);
          const cells = [s < 0 ? '<i>unused</i>' : '<b>' + m.states[s].name + '</b>', F.bin(cd, sy.nff)];
          for (let i = 0; i < m.N; i++) cells.push(s < 0 ? 'X'.repeat(sy.nff) : F.bin(sy.codes[m.step(s, i).n], sy.nff));
          if (m.kind === 'moore') m.outputs.forEach((o, k) => cells.push(s < 0 ? 'X' : m.states[s].out[k]));
          else for (let i = 0; i < m.N; i++) cells.push(s < 0 ? 'X' : m.step(s, i).o[0]);
          rows.push({ cells, on: s >= 0 && s === cur.s });
        }
        let html = '<p>' + (assign === 'gray' ? 'Gray assignment: neighboring states in the sequence get codes that differ in one bit (' : 'Binary assignment: state $S_k$ gets code k (').replace(/\$S_k\$/, EL.inline('$S_k$')) +
          m.states.map((st, s) => st.name + ' = ' + F.bin(sy.codes[s], sy.nff)).join(', ') + '). The choice changes the equations — see step 4, and the <a href="#lesson-state-minimisation">state assignment lesson</a>.</p>';
        html += '<h4>Assigned (transition) table</h4>' + table(head, rows, { sep: [2, 2 + m.N] });
        if ((1 << sy.nff) > m.S) html += '<p class="dl-small">Unused codes never occur after reset, so their next state and outputs are <b>don’t-cares (X)</b>.</p>';
        return html;
      }
      function mapsFor(list) {
        return '<div class="fsm-maps">' + list.map((f) => F.svg.kmap(f.nv, f.names, f.values, f.terms, { title: f.id.replace(/^([A-Z]+)(\d)$/, '$1_$2'), label: 'Karnaugh map of ' + f.id })).join('') + '</div>';
      }
      function stepMaps() {
        const next = sy.funcs.filter((f) => f.kind === 'next');
        const outs = sy.funcs.filter((f) => f.kind === 'out');
        let html = '<p>' + EL.inline(FF_INFO[ff].rule) + '</p>';
        // flip-flop input table
        const head = [sy.qNames.map((n) => n.replace('_', '')).join('') + ' ' + m.inputs.join('')];
        next.forEach((f) => head.push(f.id));
        const rows = [];
        for (let cd = 0; cd < 1 << sy.nff; cd++) for (let i = 0; i < m.N; i++) {
          const x = (cd << sy.nIn) | i;
          rows.push({ cells: [F.bin(cd, sy.nff) + ' ' + m.inStr(i)].concat(next.map((f) => f.values[x])), on: cd === code && i === ins });
        }
        html += '<h4>Flip-flop inputs</h4>' + table(head, rows, { sep: [1] });
        html += '<h4>Karnaugh maps: next-state logic</h4>' + mapsFor(next);
        html += '<h4>Karnaugh maps: output logic' + (m.kind === 'moore' ? ' (state only — Moore)' : ' (state and input — Mealy)') + '</h4>' + mapsFor(outs);
        return html;
      }
      function eqHtml(f) {
        const lhs = f.id.replace(/^([A-Z]+)(\d)$/, '$1_$2');
        return '<div class="fx">' + tex(lhs + ' = ' + f.expr) + '</div>';
      }
      function stepEq() {
        let html = '<div class="fsm-eq">' + sy.funcs.map(eqHtml).join('') + '</div>';
        const bad = F.verify(sy);
        html += '<p>' + (bad ? '<span class="fsm-bad">✗ ' + bad + ' rows disagree with the table.</span>' : '<span class="fsm-ok">✓ Checked: the equations reproduce every row of the state table.</span>') + '</p>';
        const rows = ['D', 'JK', 'T'].map((type) => {
          const c = F.synth(m, { codes: sy.codes, ff: type }).cost;
          return { cells: [type, c.literals, c.and, c.or, c.gates], on: type === ff };
        });
        html += '<h4>Cost with ' + (assign === 'gray' ? 'Gray' : 'binary') + ' codes</h4>' + table(['Flip-flops', 'literals', 'AND gates', 'OR gates', 'gates'], rows, { sep: [1] });
        html += '<p class="dl-small">Literals = inputs to the AND gates (a single literal needs no gate). Inverters are not counted: the drawing gives every rail its own, but a real circuit takes the complements of the state bits from the flip-flops’ Q̄ outputs and needs only one inverter per input.</p>';
        return html;
      }
      function stepRun() {
        let html = '<p>The circuit below is built from the equations of step 4: the vertical <b>rails</b> carry each variable and its complement, every horizontal line is one product term (a dot is an AND input), the OR gates collect the terms and feed the flip-flops. Set the inputs and press <b>Clock ↑</b>.</p>';
        const head = ['edge', 'state', m.inputs.join(''), 'next', m.outputs.join(' ')];
        const rows = trace.slice(-6).map((r) => ({ cells: [r.k, r.from, r.inp, r.to, r.out] }));
        html += rows.length ? '<h4>Your run</h4>' + table(head, rows) : '<p class="dl-small">No clock edges yet.</p>';
        return html;
      }
      function render() {
        let html;
        if (step === '1') html = stepTable();
        else if (step === '2') html = stepAssign();
        else if (step === '3') html = stepMaps();
        else if (step === '4') html = stepEq();
        else html = stepRun();
        body.innerHTML = html;
      }

      /* ---------------- machine + circuit model ---------------- */
      function rebuild(keepState) {
        m = PRESETS[preset].make();
        sy = F.synth(m, { assign, ff });
        if (!keepState) {
          code = sy.codes[0];
          ins = 0;
          clocks = 0;
          trace = [];
        } else {
          // keep the same state (by name) under the new codes
          const s = stateOf(code) >= 0 ? stateOf(code) : 0;
          code = sy.codes[s];
          if (ins >= m.N) ins = 0;
        }
        buildInputs();
        lastKey = '';
        render();
      }
      function varVal(k, cd, i) {
        // k indexes sy.vars (MSB first): flip-flops then inputs
        if (k < sy.nff) return (cd >> (sy.nff - 1 - k)) & 1;
        return (i >> (sy.nIn - 1 - (k - sy.nff))) & 1;
      }
      function outVals(cd, i) {
        return sy.funcs.filter((f) => f.kind === 'out').map((f) => F.evalFunc(f, m.kind === 'moore' ? cd : (cd << sy.nIn) | i));
      }
      function clock() {
        const from = stateOf(code);
        const nc = F.nextCode(sy, code, ins);
        trace.push({ k: clocks + 1, from: m.name(from), inp: m.inStr(ins), to: m.name(stateOf(nc)), out: outVals(code, ins).join(' ') });
        code = nc;
        clocks++;
        flashT = performance.now();
        render();
      }

      /* ---------------- circuit layout (design units) ---------------- */
      let G = null;
      function geometry() {
        const nv = sy.vars.length;
        const railX0 = 46, pair = 20, pitch = 56;
        const rails = sy.vars.map((v, k) => ({ v, k, xt: railX0 + k * pitch, xc: railX0 + k * pitch + pair }));
        const railEnd = railX0 + (nv - 1) * pitch + pair;
        const andX = railEnd + 26, andW = 34, andH = 18;
        const orX = andX + andW + 34, orW = 40;
        const ffX = orX + orW + 46, ffW = 58;
        const rh = 24, gap = 12;
        let y = 104;
        const funcs = [];
        const place = (f) => {
          const terms = f.res.constant != null ? [] : f.terms;
          const n = Math.max(1, terms.length);
          const rows = Array.from({ length: n }, (_, i) => y + i * rh + rh / 2);
          const q = { f, terms, rows, yMid: (rows[0] + rows[rows.length - 1]) / 2, top: y };
          funcs.push(q);
          y += n * rh + gap;
          return q;
        };
        // next-state functions grouped per flip-flop, each group inside its flip-flop's box
        const ffs = [];
        for (let b = sy.nff - 1; b >= 0; b--) {
          const top = y;
          y += 14;
          const mine = sy.funcs.filter((f) => f.kind === 'next' && f.ff === b).map(place);
          const bot = Math.max(y + 8, top + 76);
          ffs.push({ b, top, bot, pins: mine.map((q) => ({ pin: q.f.pin, y: q.yMid })) });
          y = bot + (b === 0 ? 46 : 26);
        }
        sy.funcs.filter((f) => f.kind === 'out').forEach(place);
        const outX = ffX + 8;
        const DW = ffX + ffW + 40;
        const DH = y + 30;
        return { sy, rails, railEnd, andX, andW, andH, orX, orW, ffX, ffW, rh, funcs, ffs, outX, DW, DH, fbY: (b) => 14 + (sy.nff - 1 - b) * 11, padY: 52, invY: 76 };
      }

      const heightFor = (w) => {
        if (!sy) return 320;
        const g0 = G && G.sy === sy ? G : geometry();
        const s = Math.min(1.25, (w - 12) / g0.DW);
        return g0.DH * s + 10;
      };
      const c = K.canvas(ctx, root, (w) => heightFor(w));
      const g = c.g;
      let S = null;
      const hits = EL.regKit.hits();
      EL.regKit.clickable(c, hits);

      function draw() {
        const t = ctx.theme();
        c.clear();
        const key = c.W + 'x' + c.H + preset + ff + assign;
        if (key !== lastKey || !G || G.sy !== sy) {
          lastKey = key;
          G = geometry();
          const want = Math.round(heightFor(c.W));
          if (Math.abs(want - c.H) > 2) {
            const h0 = c.H;
            c.fit(); // redraws at the new size
            if (c.H !== h0) return;
          }
        }
        const s = Math.min(1.25, (c.W - 12) / G.DW);
        const ox = (c.W - G.DW * s) / 2, oy = 4;
        S = { s, P: (x, y) => [ox + x * s, oy + y * s] };
        const P = S.P;
        const fs = (v) => Math.max(9.5, v * s);
        hits.reset();
        const vals = sy.vars.map((_, k) => varVal(k, code, ins));
        const lvl = (v) => K.lc(v);
        const yBot = G.DH - 26;
        // feedback channel from each flip-flop's Q back to its rail
        G.ffs.forEach((q) => {
          const rail = G.rails[sy.nff - 1 - q.b];
          const qy = q.top + 16;
          const v = vals[sy.nff - 1 - q.b];
          K.wire(g, [P(G.ffX + G.ffW, qy), P(G.ffX + G.ffW + 18 + q.b * 9, qy), P(G.ffX + G.ffW + 18 + q.b * 9, G.fbY(q.b)), P(rail.xt, G.fbY(q.b)), P(rail.xt, G.padY - 14)], v);
        });
        // rails
        G.rails.forEach((r, k) => {
          const v = vals[k];
          K.wire(g, [P(r.xt, G.padY), P(r.xt, yBot)], v);
          K.wire(g, [P(r.xt, G.padY + 10), P(r.xc, G.padY + 10), P(r.xc, G.invY - 8)], v);
          K.wire(g, [P(r.xc, G.invY + 10), P(r.xc, yBot)], 1 - v);
          D.dot(g, ...P(r.xt, G.padY + 10), 3, lvl(v));
          EL.regKit.gateRot(g, 'NOT', ...P(r.xc, G.invY + 1), 18 * s, 12 * s, {});
          const name = r.v.replace(/_(\d)/, '_$1');
          K.lbl(g, name, ...P(r.xt, yBot + 12), { align: 'center', size: fs(11), bold: true, color: t.muted });
          K.lbl(g, '~' + name, ...P(r.xc, yBot + 12), { align: 'center', size: fs(11), bold: true, color: t.muted });
          if (k >= sy.nff) {
            // input pad: clickable
            const [px, py] = P(r.xt, G.padY - 8);
            K.pad(g, px, py, '', v, { size: Math.max(22, 22 * s), fs: fs(13) });
            K.lbl(g, r.v, px - Math.max(22, 22 * s) / 2 - 4, py, { align: 'right', size: fs(13), bold: true, color: t.analog });
            const hs = Math.max(30, 26 * s);
            hits.add(px - hs / 2, py - hs / 2, hs, hs, () => toggleInput(k - sy.nff));
          } else {
            const [px, py] = P(r.xt, G.padY - 18);
            K.lbl(g, r.v, px - 6, py + 4, { align: 'right', size: fs(11.5), bold: true, color: t.digital });
          }
        });
        // product terms, OR gates, destinations
        G.funcs.forEach((q) => {
          const f = q.f;
          const x = m.kind === 'moore' && f.kind === 'out' ? code : (code << sy.nIn) | ins;
          const fv = F.evalFunc(f, x);
          let dest;
          const destX = f.kind === 'next' ? G.ffX : G.outX;
          if (f.res.constant != null) {
            K.wire(g, [P(G.orX + G.orW - 6, q.yMid), P(destX, q.yMid)], f.res.constant);
            D.label(g, String(f.res.constant), ...P(G.orX + G.orW - 12, q.yMid), { align: 'right', size: fs(12), bold: true, mono: true, color: f.res.constant ? t.high : t.muted });
          } else {
            const single = q.terms.length === 1;
            q.terms.forEach((p, i) => {
              const y = q.rows[i];
              const lits = [];
              for (let k = 0; k < f.nv; k++) {
                const bit = 1 << (f.nv - 1 - k);
                if (p.m & bit) continue;
                // f.names are the variables of this function (outputs of a Moore machine use the state bits only)
                const railK = sy.vars.indexOf(f.names[k]);
                lits.push({ r: G.rails[railK], pos: !!(p.v & bit) });
              }
              const tv = DL.covers(p, x) ? 1 : 0;
              const xs = lits.map((l) => (l.pos ? l.r.xt : l.r.xc));
              const x0 = Math.min(...xs);
              if (lits.length === 1) {
                const endX = single ? destX : G.orX + 4;
                K.wire(g, [P(x0, y), P(endX, y)], tv);
              } else {
                K.wire(g, [P(x0, y), P(G.andX, y)], tv);
                K.gate(g, 'AND', ...P(G.andX, y - G.andH / 2), G.andW * s, G.andH * s, { inputs: 1 });
                const endX = single ? destX : G.orX + 4;
                K.wire(g, [P(G.andX + G.andW, y), P(endX, y)], tv);
              }
              lits.forEach((l, j) => D.dot(g, ...P(xs[j], y), Math.max(2.6, 3.2 * s), lvl(l.pos ? vals[l.r.k] : 1 - vals[l.r.k])));
            });
            if (!single) {
              const top = q.rows[0] - 10, hh = q.rows[q.rows.length - 1] - q.rows[0] + 20;
              K.gate(g, 'OR', ...P(G.orX, top), G.orW * s, hh * s, { inputs: q.terms.length });
              K.wire(g, [P(G.orX + G.orW, q.yMid), P(destX, q.yMid)], fv);
            }
          }
          const name = f.id.replace(/^([A-Z]+)(\d)$/, '$1_$2');
          D.label(g, name, ...P(destX - (f.kind === 'next' ? 22 : 8), q.yMid - 9), { align: 'right', size: fs(10.5), bold: true, color: f.kind === 'next' ? t.warn : t.good });
          if (f.kind === 'out') {
            const [lx, ly] = P(G.outX + 14, q.yMid);
            D.led(g, lx, ly, Math.max(6, 8 * s), !!fv, ledColor(f.id, t));
            D.label(g, f.id + ' = ' + fv, lx + 14, ly, { size: fs(12), bold: true, mono: true, color: fv ? t.ink : t.muted });
          }
        });
        // flip-flops and clock
        const fl = Math.max(0, 1 - (performance.now() - flashT) / 450);
        const clkX = G.ffX - 16;
        const lastFF = G.ffs[G.ffs.length - 1];
        K.wire(g, [P(clkX, G.ffs[0].bot - 14), P(clkX, lastFF.bot + 14)], 0);
        G.ffs.forEach((q) => {
          const [bx, by] = P(G.ffX, q.top);
          const bw = G.ffW * s, bh = (q.bot - q.top) * s;
          g.save();
          if (fl > 0) { g.shadowColor = t.accent; g.shadowBlur = 14 * fl; }
          K.panel(g, bx, by, bw, bh, { r: 6, fill: fl > 0 ? K.rgba(t.accent, 0.1 + 0.2 * fl) : t.panel, stroke: fl > 0 ? t.accent : t.ink, lw: 2 });
          g.restore();
          q.pins.forEach((p) => D.label(g, p.pin, ...P(G.ffX + 6, p.y), { size: fs(11), bold: true, color: t.muted }));
          const qv = (code >> q.b) & 1;
          D.label(g, 'Q', ...P(G.ffX + G.ffW - 6, q.top + 16), { align: 'right', size: fs(11), bold: true, color: t.muted });
          K.pad(g, ...P(G.ffX + G.ffW / 2 + 4, (q.top + q.bot) / 2 + 2), '', qv, { size: Math.max(18, 20 * s), fs: fs(12) });
          D.label(g, 'FF' + F.sub(q.b), ...P(G.ffX + G.ffW / 2, q.top - 8), { align: 'center', size: fs(10.5), bold: true, color: t.muted });
          const cy = q.bot - 12;
          K.wire(g, [P(clkX, cy), P(G.ffX, cy)], 0);
          g.save();
          g.strokeStyle = t.muted;
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(...P(G.ffX, cy - 5));
          g.lineTo(...P(G.ffX + 8, cy));
          g.lineTo(...P(G.ffX, cy + 5));
          g.stroke();
          g.restore();
        });
        D.label(g, 'CLK', ...P(clkX - 6, lastFF.bot + 14), { align: 'right', size: fs(11), bold: true, color: t.muted });
        // state banner
        const sIdx = stateOf(code);
        D.label(g, 'state ' + (sIdx >= 0 ? m.states[sIdx].name : '?') + ' = ' + F.bin(code, sy.nff), ...P(G.andX, 56), { size: fs(13), bold: true, color: t.accent });
        roS.set((sIdx >= 0 ? m.states[sIdx].name : '?') + ' (' + F.bin(code, sy.nff) + ')');
        roO.set(sy.funcs.filter((f) => f.kind === 'out').map((f) => f.id + '=' + F.evalFunc(f, m.kind === 'moore' ? code : (code << sy.nIn) | ins)).join(' '));
        roC.set(sy.cost.literals + ' / ' + sy.cost.gates);
        roK.set(String(clocks));
        ctx.emit(state());
        if (fl > 0 && !loop.running) requestAnimationFrame(() => loop.redraw());
      }
      function ledColor(id, t) {
        return { G: t.good, Y: t.warn, R: t.bad, W: t.accent }[id] || t.high;
      }
      const loop = ctx.loop(() => draw(), { autoplay: false });

      function toggleInput(j) {
        ins ^= 1 << (sy.nIn - 1 - j);
        syncInputs();
        render();
        loop.redraw();
      }

      /* ---------------- controls ---------------- */
      const roS = ctx.readout('State');
      const roO = ctx.readout('Outputs', { color: 'var(--good)' });
      const roC = ctx.readout('Literals / gates');
      const roK = ctx.readout('Clock edges');
      const preSel = ctx.select({ label: 'Machine', options: Object.keys(PRESETS).map((k) => [k, PRESETS[k].title]), value: preset, onChange: (v) => { preset = v; rebuild(false); loop.redraw(); } });
      const ffSeg = ctx.segmented({ label: 'Flip-flops', options: [['D', 'D'], ['JK', 'JK'], ['T', 'T']], value: ff, onChange: (v) => { ff = v; rebuild(true); loop.redraw(); } });
      const asSeg = ctx.segmented({ label: 'Codes', options: [['binary', 'binary'], ['gray', 'Gray']], value: assign, onChange: (v) => { assign = v; rebuild(true); loop.redraw(); } });
      const gRun = ctx.group('Run the circuit');
      const inBox = h('div', { style: { display: 'contents' } });
      gRun.appendChild(inBox);
      let inSegs = [];
      function buildInputs() {
        inBox.innerHTML = '';
        inSegs = m.inputs.map((name, j) => {
          const el = EL.ui.segmented({ label: name, options: [['0', '0'], ['1', '1']], value: String((ins >> (m.nIn - 1 - j)) & 1), onChange: (v) => {
            const bit = 1 << (m.nIn - 1 - j);
            ins = Number(v) ? ins | bit : ins & ~bit;
            render();
            loop.redraw();
          } });
          inBox.appendChild(el);
          return el;
        });
      }
      function syncInputs() {
        inSegs.forEach((el, j) => el.set(String((ins >> (m.nIn - 1 - j)) & 1)));
      }
      ctx.button('Clock ↑', () => { clock(); loop.redraw(); }, 'small primary', null, gRun);
      ctx.button('Reset state', () => { code = sy.codes[0]; clocks = 0; trace = []; render(); loop.redraw(); }, 'small ghost', 'reset', gRun);

      function state() {
        const sIdx = stateOf(code);
        const eq = {};
        sy.funcs.forEach((f) => (eq[f.id] = F.plain(f.expr)));
        const inputs = {};
        m.inputs.forEach((n, j) => (inputs[n] = (ins >> (m.nIn - 1 - j)) & 1));
        const outs = {};
        sy.funcs.filter((f) => f.kind === 'out').forEach((f) => (outs[f.id] = F.evalFunc(f, m.kind === 'moore' ? code : (code << sy.nIn) | ins)));
        return Object.assign({
          preset, ff, assign, step, state: sIdx >= 0 ? m.states[sIdx].name : '?', code: F.bin(code, sy.nff), clocks,
          literals: sy.cost.literals, gates: sy.cost.gates, andGates: sy.cost.and, orGates: sy.cost.or,
          flipflops: sy.nff, states: m.S, verified: F.verify(sy) === 0, eq,
          dontCares: sy.funcs.filter((f) => f.kind === 'next').reduce((a, f) => a + f.dcs.length, 0),
        }, inputs, outs);
      }

      rebuild(false);
      return {
        state,
        set(p) {
          if (p.preset && PRESETS[p.preset]) { preset = p.preset; preSel.input.value = preset; rebuild(false); }
          if (p.ff && FF_INFO[p.ff]) { ff = p.ff; ffSeg.set(ff); rebuild(true); }
          if (p.assign) { assign = p.assign === 'gray' ? 'gray' : 'binary'; asSeg.set(assign); rebuild(true); }
          if (p.reset) { code = sy.codes[0]; clocks = 0; trace = []; }
          if (p.sequence) {
            // [{x: 0}, {x: 1}, …]: set the inputs, then clock, for each entry
            p.sequence.forEach((e) => {
              m.inputs.forEach((n, j) => { if (e[n] != null) { const bit = 1 << (m.nIn - 1 - j); ins = e[n] ? ins | bit : ins & ~bit; } });
              clock();
            });
          }
          // inputs named in the patch are set after the sequence (and before any extra clock edges)
          m.inputs.forEach((n, j) => {
            if (p[n] != null) {
              const bit = 1 << (m.nIn - 1 - j);
              ins = p[n] ? ins | bit : ins & ~bit;
            }
          });
          syncInputs();
          if (p.clock) for (let k = 0; k < p.clock; k++) clock();
          if (p.step) setStep(p.step);
          else render();
          loop.redraw();
        },
      };
    },
  });
})();
