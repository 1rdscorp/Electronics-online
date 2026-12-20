/* Sim for Digital → Logic gates:
 *   gate-playground (interactive) — all seven gates with 1–4 inputs, wires colored by logic level,
 *   an output LED, the live truth table and expression, and an equivalent switch-and-lamp circuit.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const DL = EL.dlogic;
  const D = EL.draw;
  const { h } = EL.util;

  EL.sim('gate-playground', {
    title: 'Logic gate playground',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'logic',
    description: 'Pick any of the seven basic gates with 2–4 inputs, flip the inputs and watch the wires, output LED, truth table and an equivalent switch-and-lamp circuit respond.',
    howto:
      '* Choose a **gate** and the **number of inputs**. Flip inputs with the A–D buttons, by clicking the switches in the drawing, or by clicking a row of the truth table.\n' +
      '* Wires are drawn in the **high** color when they carry a 1 and gray for a 0.\n' +
      '* The **switch model** underneath does the same job with push switches (pressed = 1) and a lamp (lit = 1): series switches make AND, parallel switches make OR, and switches that *short out* the lamp make NOT, NAND and NOR. XOR is the staircase light circuit: two “three-way” switches, and flipping either one changes the lamp.',
    defaults: { gate: 'AND', n: 2, inputs: [0, 0], switches: true },
    create(root, params, ctx) {
      DL.css();
      let gate = DL.GATES.includes(String(params.gate).toUpperCase()) ? String(params.gate).toUpperCase() : 'AND';
      let n = Math.max(2, Math.min(4, Number(params.n) || 2));
      let ins = [0, 0, 0, 0];
      (params.inputs || []).forEach((v, i) => (ins[i] = v ? 1 : 0));
      let showSw = params.switches !== false;
      const nIn = () => (gate === 'NOT' ? 1 : n);
      const cur = () => ins.slice(0, nIn());
      const out = () => DL.gateEval(gate, cur());
      const rowIndex = () => cur().reduce((a, v) => a * 2 + v, 0);

      /* ---------- layout: canvas + side panel */
      const row = h('div.dl-row');
      const cvWrap = h('div.dl-cv');
      const side = h('div.dl-side');
      row.append(cvWrap, side);
      root.appendChild(row);
      const exprBox = h('div.dl-expr');
      const ruleBox = h('p.dl-small');
      side.appendChild(h('div.dl-card', h('h4', 'Boolean expression'), exprBox, ruleBox));
      const ttHost = h('div');
      // params.table === false hides the truth table (and the rule) until the learner asks for it — used by the lab
      let showTT = params.table !== false;
      const revealBtn = h('button.btn.btn-small', { type: 'button' }, 'Show the truth table');
      const ttNote = h('p.dl-small', 'Hidden — find it yourself by trying every input combination.');
      revealBtn.addEventListener('click', () => {
        showTT = true;
        syncTT();
      });
      side.appendChild(h('div.dl-card', h('h4', 'Truth table'), ttNote, revealBtn, ttHost));
      function syncTT() {
        ttHost.hidden = !showTT;
        ruleBox.hidden = !showTT;
        ttNote.hidden = showTT;
        revealBtn.hidden = showTT;
      }
      syncTT();

      const gateH = () => 126 + 34 * nIn();
      const swH = () => 168 + 24 * nIn();
      const c = DL.canvas(ctx, cvWrap, () => gateH() + (showSw ? swH() : 0));
      const g = c.g;
      let hits = [];
      let phase = 0;

      /* ---------- truth table */
      function buildTable() {
        const k = nIn();
        const names = DL.NAMES.slice(0, k);
        const tb = h('table.dl-tt' + (k === 4 ? '.tight' : ''));
        tb.appendChild(h('thead', h('tr', names.map((nm) => h('th', nm)), h('th.y', 'Y'))));
        const body = h('tbody');
        for (let r = 0; r < 1 << k; r++) {
          const bits = names.map((_, i) => (r >> (k - 1 - i)) & 1);
          const y = DL.gateEval(gate, bits);
          const tr = h('tr.row', { tabindex: '0', 'data-row': r, 'aria-label': names.map((nm, i) => nm + ' ' + bits[i]).join(', ') + ', Y ' + y },
            bits.map((b) => h('td', String(b))), h('td.y' + (y ? '.y1' : ''), String(y)));
          const pick = () => {
            bits.forEach((b, i) => (ins[i] = b));
            changed();
          };
          tr.addEventListener('click', pick);
          tr.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              pick();
            }
          });
          body.appendChild(tr);
        }
        tb.appendChild(body);
        ttHost.innerHTML = '';
        ttHost.appendChild(tb);
      }
      function markRow() {
        const r = rowIndex();
        ttHost.querySelectorAll('tr.row').forEach((tr) => tr.classList.toggle('on', Number(tr.dataset.row) === r));
      }

      /* ---------- drawing helpers */
      function toggleSwitch(x, y, v, name, i) {
        const t = ctx.theme();
        D.label(g, name, x, y, { size: 15, bold: true, align: 'right', color: t.ink });
        const sx = x + 8;
        const w = 38;
        const hh = 20;
        g.save();
        D.roundRect(g, sx, y - hh / 2, w, hh, hh / 2);
        g.fillStyle = v ? t.high : t.panel;
        g.fill();
        g.strokeStyle = v ? t.high : t.line;
        g.lineWidth = 1.5;
        g.stroke();
        g.fillStyle = '#fff';
        g.shadowColor = 'rgba(0,0,0,.3)';
        g.shadowBlur = 3;
        g.beginPath();
        g.arc(v ? sx + w - hh / 2 : sx + hh / 2, y, hh / 2 - 3, 0, Math.PI * 2);
        g.fill();
        g.restore();
        D.label(g, String(v), sx + w + 7, y, { size: 13, mono: true, bold: true, color: D.levelColor(v) });
        hits.push({ x: x - 16, y: y - 16, w: w + 50, h: 32, i });
        return sx + w + 22;
      }

      function drawGateArea(top, H) {
        const t = ctx.theme();
        const W = c.W;
        const k = nIn();
        const gBot = top + H - 40;
        const spread = Math.min(gBot - top - 24, (k - 1) * 54);
        const yIn = (i) => (k === 1 ? (top + gBot) / 2 : (top + gBot) / 2 - spread / 2 + (spread * i) / (k - 1));
        const gh = Math.min(gBot - top - 8, 40 + 15 * k);
        const gw = Math.min(140, gh * 1.3);
        const gx = Math.max(150, Math.min(W * 0.46 - gw / 2, W - gw - 120));
        const gy = (top + gBot) / 2 - gh / 2;
        const y = out();
        // gate body
        const pins = D.gate(g, gate, gx, gy, gw, gh, { inputs: k, fill: t.panel, color: t.ink });
        // input wires
        for (let i = 0; i < k; i++) {
          const v = ins[i];
          const sy = yIn(i);
          const xs = toggleSwitch(24, sy, v, DL.NAMES[i], i);
          const [px, py] = pins.ins[i];
          const edge = Math.min(i, k - 1 - i);
          const xm = gx - 16 - edge * 12;
          const col = D.levelColor(v);
          D.wire(g, Math.abs(py - sy) < 0.5 ? [[xs, sy], [px, py]] : [[xs, sy], [xm, sy], [xm, py], [px, py]], { color: col, width: v ? 3.5 : 2.5 });
        }
        // output wire and LED
        const [ox, oy] = pins.out;
        const lx = Math.min(W - 44, ox + 110);
        D.wire(g, [[ox, oy], [lx - 14, oy]], { color: D.levelColor(y), width: y ? 3.5 : 2.5 });
        D.led(g, lx, oy, 13, !!y, t.high);
        D.label(g, 'Y = ' + y, lx, oy + 28, { size: 14, mono: true, bold: true, align: 'center', color: y ? t.high : t.muted });
        D.label(g, gate, gx + gw / 2 - (/^N|XN/.test(gate) ? 6 : 0), gy - 12, { size: 12, bold: true, align: 'center', color: t.muted });
        // expression under the gate
        DL.tex(g, 'Y = ' + DL.gateTex(gate, k), gx + gw / 2, gBot + 30, { size: 17, align: 'center', color: t.ink });
      }

      /* ---------- the switch model */
      function drawSwitchArea(top, H) {
        const t = ctx.theme();
        const W = c.W;
        const k = nIn();
        const y = out();
        // panel background
        g.save();
        D.roundRect(g, 8, top + 4, W - 16, H - 10, 10);
        g.fillStyle = t.panel;
        g.globalAlpha = t.dark ? 0.45 : 0.55;
        g.fill();
        g.restore();
        D.label(g, 'Switch model', 20, top + 20, { size: 12.5, bold: true, color: t.ink });
        D.label(g, 'pressed switch = 1 · lamp lit = Y = 1', 112, top + 20, { size: 11.5, color: t.muted });
        const yT = top + 58;
        const yB = top + H - 24;
        const xBat = 36;
        const xL = W - 46;
        const lampR = 13;
        const flows = [];
        // electrical values for the multimeter: a 3 V battery (two cells), a 10 Ω lamp and, in the shunt
        // circuits, a 5 Ω resistor in series; ideal switches share a current equally where they are in parallel
        const VB = 3, RLAMP = 10, RSER = 5;
        const kind = gate === 'AND' ? 'series' : gate === 'OR' ? 'parallel' : gate === 'XOR' || gate === 'XNOR' ? 'stair' : 'shunt';
        const nOn = cur().filter(Boolean).length;
        const shorted = kind === 'shunt' && (gate === 'NOR' ? nOn > 0 : nOn === k);
        const IL = y ? VB / (kind === 'shunt' ? RSER + RLAMP : RLAMP) : 0; // the lamp's current
        const Ibat = shorted ? VB / RSER : IL;
        const swI = (i) => {
          if (!ins[i]) return 0;
          if (kind === 'series') return IL;
          if (kind === 'parallel') return IL / nOn;
          return shorted ? (gate === 'NOR' ? Ibat / nOn : Ibat) : 0;
        };
        const sw = (x1, y1, x2, y2, i) => {
          const on = !!ins[i];
          D.switch(g, x1, y1, x2, y2, { closed: on, color: on ? t.high : t.wire, len: Math.min(30, Math.hypot(x2 - x1, y2 - y1) * 0.8), i: swI(i) });
          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2;
          const vertical = Math.abs(x2 - x1) < 1;
          D.label(g, DL.NAMES[i], vertical ? mx - 22 : mx, vertical ? my : my - 20, { size: 13, bold: true, align: 'center', color: on ? t.high : t.muted });
          hits.push({ x: Math.min(x1, x2) - 16, y: Math.min(y1, y2) - 22, w: Math.abs(x2 - x1) + 32, h: Math.abs(y2 - y1) + 36, i });
        };
        // battery and the bottom return rail
        D.battery(g, xBat, yT, xBat, yB, { cells: 2, volts: VB, label: VB + ' V', i: -Ibat });
        let lampTop = yT;
        if (kind === 'series') {
          const x0 = xBat + 30;
          const x1 = xL - 26;
          const step = (x1 - x0) / k;
          let px = xBat;
          for (let i = 0; i < k; i++) {
            const a = x0 + step * i + step * 0.15;
            const b = x0 + step * (i + 1) - step * 0.15;
            D.wire(g, [[px, yT], [a, yT]]);
            sw(a, yT, b, yT, i);
            px = b;
          }
          D.wire(g, [[px, yT], [xL, yT]]);
          if (y) flows.push([[xBat, yT], [xL, yT], [xL, yB], [xBat, yB]]);
        } else if (kind === 'parallel') {
          const xa = xBat + 60;
          const xb = xL - 50;
          const dy = Math.min(32, (yB - yT - 26) / Math.max(1, k - 1));
          D.wire(g, [[xBat, yT], [xa, yT]]);
          D.wire(g, [[xb, yT], [xL, yT]]);
          D.wire(g, [[xa, yT], [xa, yT + dy * (k - 1)]]);
          D.wire(g, [[xb, yT], [xb, yT + dy * (k - 1)]]);
          const swW = Math.min(70, xb - xa - 40);
          for (let i = 0; i < k; i++) {
            const yy = yT + dy * i;
            const a = (xa + xb) / 2 - swW / 2;
            const b = (xa + xb) / 2 + swW / 2;
            D.wire(g, [[xa, yy], [a, yy]]);
            D.wire(g, [[b, yy], [xb, yy]]);
            sw(a, yy, b, yy, i);
            D.dot(g, xa, yy, 3);
            D.dot(g, xb, yy, 3);
            if (ins[i]) {
              flows.push([[xa, yT], [xa, yy], [xb, yy]]);
              flows.push({ pts: [[xb, yT], [xb, yy]], dir: -1 });
            }
          }
          if (y) {
            flows.push([[xBat, yT], [xa, yT]]);
            flows.push([[xb, yT], [xL, yT], [xL, yB], [xBat, yB]]);
          }
        } else if (kind === 'shunt') {
          const xr = xBat + 96;
          D.resistor(g, xBat, yT, xr, yT, { len: 40, ohms: RSER, i: Ibat });
          D.label(g, 'R', (xBat + xr) / 2, yT - 18, { size: 12, bold: true, align: 'center', color: t.muted });
          D.wire(g, [[xr, yT], [xL, yT]]);
          const xs0 = xr + 26;
          const xs1 = xL - 50;
          if (gate === 'NOR') {
            const dx = k > 1 ? (xs1 - xs0) / (k - 1) : 0;
            for (let i = 0; i < k; i++) {
              const xs = k > 1 ? xs0 + dx * i : (xs0 + xs1) / 2;
              const a = (yT + yB) / 2 - 18;
              const b = (yT + yB) / 2 + 18;
              D.wire(g, [[xs, yT], [xs, a]]);
              D.wire(g, [[xs, b], [xs, yB]]);
              sw(xs, a, xs, b, i);
              D.dot(g, xs, yT, 3);
              D.dot(g, xs, yB, 3);
              if (ins[i]) {
                flows.push([[xr, yT], [xs, yT], [xs, yB]]);
                flows.push({ pts: [[xBat, yB], [xs, yB]], dir: -1 });
              }
            }
          } else {
            // NOT (one switch) or NAND (switches in series), vertical chain
            const xs = (xs0 + xs1) / 2;
            const seg = (yB - yT) / k;
            for (let i = 0; i < k; i++) {
              const a = yT + seg * i + seg * 0.18;
              const b = yT + seg * (i + 1) - seg * 0.18;
              D.wire(g, [[xs, yT + seg * i], [xs, a]]);
              D.wire(g, [[xs, b], [xs, yT + seg * (i + 1)]]);
              sw(xs, a, xs, b, i);
            }
            D.dot(g, xs, yT, 3);
            D.dot(g, xs, yB, 3);
            if (shorted) {
              flows.push([[xBat, yT], [xs, yT], [xs, yB], [xBat, yB]]);
            }
          }
          if (shorted && gate === 'NOR') flows.push([[xBat, yT], [xr, yT]]);
          if (!shorted) flows.push([[xBat, yT], [xL, yT], [xL, yB], [xBat, yB]]);
        } else {
          // staircase: two rails between a changeover switch for the first and last input,
          // crossover switches for the inputs in between
          const r0 = yT + 2;
          const r1 = yT + 44;
          const yP = (r0 + r1) / 2;
          lampTop = yP;
          const xA0 = xBat + 34;
          const xA1 = xA0 + 34;
          const xZ1 = xL - 34;
          const xZ0 = xZ1 - 34;
          const mids = k - 2;
          const span = xZ0 - xA1;
          const boxW = 34;
          const gap = (span - mids * boxW) / (mids + 1);
          const rails = (x1, x2) => {
            D.wire(g, [[x1, r0], [x2, r0]]);
            D.wire(g, [[x1, r1], [x2, r1]]);
          };
          // first changeover switch
          D.wire(g, [[xBat, yT], [xA0 - 10, yT], [xA0 - 10, yP], [xA0, yP]]);
          const pole = (px, py, tx, ty, i) => {
            const on = !!ins[i];
            D.wire(g, [[px, py], [tx, ty]], { color: on ? t.high : t.wire });
            D.dot(g, px, py, 3.5, t.wire);
            [r0, r1].forEach((rr) => D.dot(g, tx, rr, 3.2, t.simBg));
            g.save();
            g.strokeStyle = t.wire;
            g.lineWidth = 1.6;
            [r0, r1].forEach((rr) => {
              g.beginPath();
              g.arc(tx, rr, 3.2, 0, Math.PI * 2);
              g.stroke();
            });
            g.restore();
            D.label(g, DL.NAMES[i], (px + tx) / 2, r0 - 14, { size: 13, bold: true, align: 'center', color: on ? t.high : t.muted });
            hits.push({ x: Math.min(px, tx) - 8, y: r0 - 26, w: Math.abs(tx - px) + 16, h: r1 - r0 + 34, i });
          };
          let live = ins[0] ? 1 : 0;
          pole(xA0, yP, xA1, live ? r1 : r0, 0);
          const path = [[xBat, yT], [xA0 - 10, yT], [xA0 - 10, yP], [xA0, yP], [xA1, live ? r1 : r0]];
          let x = xA1;
          for (let m = 0; m < mids; m++) {
            const bx = x + gap;
            rails(x, bx);
            path.push([bx, live ? r1 : r0]);
            const idx = 1 + m;
            const crossed = !!ins[idx];
            const col = crossed ? t.high : t.wire;
            g.save();
            g.setLineDash([3, 3]);
            g.strokeStyle = t.line;
            g.lineWidth = 1;
            g.strokeRect(bx - 4, r0 - 8, boxW + 8, r1 - r0 + 16);
            g.restore();
            if (crossed) {
              D.wire(g, [[bx, r0], [bx + boxW, r1]], { color: col });
              D.wire(g, [[bx, r1], [bx + boxW, r0]], { color: col });
              live = 1 - live;
            } else {
              D.wire(g, [[bx, r0], [bx + boxW, r0]], { color: col });
              D.wire(g, [[bx, r1], [bx + boxW, r1]], { color: col });
            }
            path.push([bx + boxW, live ? r1 : r0]);
            D.label(g, DL.NAMES[idx], bx + boxW / 2, r0 - 14, { size: 13, bold: true, align: 'center', color: crossed ? t.high : t.muted });
            hits.push({ x: bx - 6, y: r0 - 26, w: boxW + 12, h: r1 - r0 + 34, i: idx });
            x = bx + boxW;
          }
          rails(x, xZ0);
          // last changeover switch: XOR picks the opposite rail, XNOR the same rail as its input value
          const last = k - 1;
          const pick = gate === 'XOR' ? (ins[last] ? 0 : 1) : ins[last] ? 1 : 0;
          pole(xZ1, yP, xZ0, pick ? r1 : r0, last);
          D.wire(g, [[xZ1, yP], [xL, yP]]);
          if (y) {
            path.push([xZ0, live ? r1 : r0], [xZ1, yP], [xL, yP], [xL, yB], [xBat, yB]);
            flows.push(path);
          }
        }
        // lamp and return rail
        const ly = (lampTop + yB) / 2;
        D.wire(g, [[xL, lampTop], [xL, ly - lampR]]);
        D.wire(g, [[xL, ly + lampR], [xL, yB]]);
        D.wire(g, [[xBat, yB], [xL, yB]]);
        D.lamp(g, xL, ly, lampR, y ? 1 : 0, { ohms: RLAMP, i: IL });
        // charge flow on the conducting paths
        flows.forEach((f) => {
          const pts = Array.isArray(f) ? f : f.pts;
          g.save();
          g.globalAlpha = 0.18;
          D.wire(g, pts, { color: t.warn, width: 7, overlay: true });
          g.restore();
          D.flow(g, pts, phase, { spacing: 22, dir: Array.isArray(f) ? 1 : f.dir, r: 3.2 });
        });
      }

      function draw() {
        const t = ctx.theme();
        c.clear();
        hits = [];
        const gh = showSw ? Math.min(gateH(), c.H * 0.6) : c.H;
        drawGateArea(10, gh - 10);
        if (showSw) drawSwitchArea(gh, c.H - gh);
        void t;
      }

      const loop = ctx.loop((dt) => {
        phase += dt * 42;
        draw();
      });

      /* ---------- controls */
      const segG = ctx.segmented({ label: 'Gate', options: DL.GATES.map((x) => [x, x]), value: gate, onChange: (v) => { gate = v; rebuild(); } });
      const segN = ctx.segmented({ label: 'Inputs', options: [[2, '2'], [3, '3'], [4, '4']], value: n, onChange: (v) => { n = Number(v); rebuild(); } });
      const grp = ctx.group('Input switches');
      const btns = DL.NAMES.map((nm, i) => {
        const b = h('button.btn.btn-small.dl-inbtn', { type: 'button', 'aria-pressed': 'false' });
        b.addEventListener('click', () => {
          ins[i] ^= 1;
          changed();
        });
        grp.appendChild(b);
        return b;
      });
      ctx.toggle({ label: 'Switch model', value: showSw, onChange: (v) => { showSw = v; c.refit(); loop.redraw(); } });
      const roY = ctx.readout('Output Y');
      const roRow = ctx.readout('Truth-table row');

      function syncButtons() {
        btns.forEach((b, i) => {
          const vis = i < nIn();
          b.hidden = !vis;
          b.setAttribute('aria-pressed', String(!!ins[i]));
          b.textContent = DL.NAMES[i] + ' = ' + ins[i];
        });
        segN.style.display = gate === 'NOT' ? 'none' : '';
      }
      function narrate() {
        const k = nIn();
        const v = cur();
        const y = out();
        const ones = v.filter(Boolean).length;
        let why = '';
        if (gate === 'AND') why = ones === k ? 'every input is 1, so Y = 1.' : (k - ones) + ' input' + (k - ones > 1 ? 's are' : ' is') + ' 0, so Y = 0.';
        else if (gate === 'OR') why = ones ? ones + ' input' + (ones > 1 ? 's are' : ' is') + ' 1, so Y = 1.' : 'no input is 1, so Y = 0.';
        else if (gate === 'NOT') why = 'A = ' + v[0] + ', so Y = ' + y + '.';
        else if (gate === 'NAND') why = ones === k ? 'all inputs are 1 — the only case that gives Y = 0.' : 'not every input is 1, so Y = 1.';
        else if (gate === 'NOR') why = ones ? 'some input is 1, so Y = 0.' : 'every input is 0 — the only case that gives Y = 1.';
        else why = ones + ' input' + (ones === 1 ? ' is' : 's are') + ' 1 (' + (ones % 2 ? 'odd' : 'even') + '), so Y = ' + y + '.';
        let sw = '';
        if (showSw) {
          if (gate === 'AND') sw = ' In the switch model the switches are in **series**: the lamp lights only if every one is pressed.';
          else if (gate === 'OR') sw = ' The switches are in **parallel**: any pressed switch completes the circuit.';
          else if (gate === 'NOT') sw = ' The switch sits **across** the lamp: pressing it **shorts the lamp out**, so the lamp is lit only while the switch is released. The resistor R keeps the battery from being shorted.';
          else if (gate === 'NAND') sw = ' Pressed switches in series **short out** the lamp, so it goes dark only when all are pressed.';
          else if (gate === 'NOR') sw = ' Any pressed switch **shorts out** the lamp.';
          else sw = ' Each switch moves the current between the two wires; the lamp lights when the path ends on the connected rail.';
        }
        ctx.note('**' + gate + '**: ' + why + sw);
      }
      function changed() {
        syncButtons();
        markRow();
        narrate();
        roY.set(String(out()));
        roRow.set(String(rowIndex()));
        loop.redraw();
        ctx.emit(state());
      }
      function rebuild() {
        segG.set(gate);
        segN.set(n);
        exprBox.innerHTML = EL.fx('Y = ' + DL.gateTex(gate, nIn()));
        ruleBox.innerHTML = EL.inline(DL.gateRule[gate]);
        buildTable();
        c.refit();
        changed();
      }

      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const hit = hits.find((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
        if (hit) {
          ins[hit.i] ^= 1;
          changed();
        }
      });
      ctx.onSettings(() => loop.redraw());

      function state() {
        const v = cur();
        const s = { gate, n: nIn(), inputs: v.slice(), Y: out(), row: rowIndex() };
        DL.NAMES.forEach((nm, i) => (s[nm] = i < v.length ? v[i] : null));
        return s;
      }
      rebuild();
      return {
        state,
        set(p) {
          if (p.gate && DL.GATES.includes(String(p.gate).toUpperCase())) gate = String(p.gate).toUpperCase();
          if (p.n) n = Math.max(2, Math.min(4, Number(p.n)));
          if (p.inputs) p.inputs.forEach((v, i) => (ins[i] = v ? 1 : 0));
          DL.NAMES.forEach((nm, i) => p[nm] != null && (ins[i] = p[nm] ? 1 : 0));
          if (p.table != null) {
            showTT = p.table !== false;
            syncTT();
          }
          rebuild();
        },
      };
    },
  });
})();
