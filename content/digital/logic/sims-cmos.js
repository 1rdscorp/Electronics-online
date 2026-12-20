/* Sim for Digital → Implementation technology: cmos-gate (animation).
 * Transistor-level CMOS inverter, NAND2 and NOR2. Toggling the inputs shows which PMOS/NMOS
 * transistors conduct, the path from VDD or to GND, the load capacitance charging or discharging
 * (with moving charge), and a timing strip that measures the propagation delay.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const DL = EL.dlogic;
  const D = EL.draw;
  const { h } = EL.util;

  const VDD = 3.3; // volts shown in the readouts
  const TAU0 = 0.25; // ns: one on-transistor driving a load of 1
  const TIME = 2; // simulated ns per real second at 1×

  EL.sim('cmos-gate', {
    title: 'Inside a CMOS gate',
    kind: 'animation',
    category: 'digital',
    subcategory: 'logic-families',
    description: 'A CMOS inverter, NAND and NOR built from PMOS and NMOS transistors: see which transistors conduct, the path to VDD or ground, the load capacitance charging and discharging, and the propagation delay on a timing strip.',
    howto:
      '* Choose **Inverter**, **NAND** or **NOR**. Flip the inputs with the A/B buttons or by clicking the input dots on the gates — or leave **Auto-run inputs** on.\n' +
      '* A conducting transistor has a bright, solid channel. A **complete path** from the output to $V_{DD}$ (pull-up) or to ground (pull-down) is highlighted.\n' +
      '* Moving charges show current **only while the output changes**: the load capacitance $C_L$ is charged from $V_{DD}$ or emptied into ground. Once it has settled no current flows — that is why static CMOS uses so little power.\n' +
      '* Increase the **load (fan-out)** and watch the edges slow down: the propagation delay is roughly proportional to $R_{on} C_L$ — the two readouts give it for a rising output ($t_{PLH}$) and a falling one ($t_{PHL}$).',
    defaults: { gate: 'INV', auto: true, load: 1 },
    create(root, params, ctx) {
      DL.css();
      let gate = ['INV', 'NAND', 'NOR'].includes(String(params.gate).toUpperCase()) ? String(params.gate).toUpperCase() : 'INV';
      let auto = params.auto !== false;
      let load = Math.max(1, Math.min(6, Number(params.load) || 1));
      let A = 0;
      let B = 0;
      let ts = 0; // simulated time, ns
      let lastSwitch = 0;
      let seq = 0;
      let phase = 0;
      let hist = [];
      let pending = null; // {t, dir} waiting for the 50 % crossing
      let tpd = { last: null, plh: null, phl: null, mark: null };
      let hits = [];
      const nInputs = () => (gate === 'INV' ? 1 : 2);

      function net() {
        const pA = !A;
        const pB = !B;
        const nA = !!A;
        const nB = !!B;
        let up;
        let down;
        let Rup = Infinity;
        let Rdn = Infinity;
        if (gate === 'INV') {
          up = pA;
          down = nA;
          if (up) Rup = 1;
          if (down) Rdn = 1;
        } else if (gate === 'NAND') {
          up = pA || pB;
          down = nA && nB;
          if (up) Rup = 1 / ((pA ? 1 : 0) + (pB ? 1 : 0));
          if (down) Rdn = 2;
        } else {
          up = pA && pB;
          down = nA || nB;
          if (up) Rup = 2;
          if (down) Rdn = 1 / ((nA ? 1 : 0) + (nB ? 1 : 0));
        }
        return { pA, pB, nA, nB, up, down, Rup, Rdn };
      }
      const target = () => (net().up ? VDD : 0);
      let vy = target();
      let current = 0; // normalized supply/ground current, + = charging from VDD, − = discharging to GND

      /* ---------- geometry */
      function geom(W) {
        const wide = W >= 620;
        const H = wide ? 440 : 600;
        const S = wide ? { x: 0, y: 0, w: W * 0.55, h: H } : { x: 0, y: 0, w: W, h: 352 };
        const T = wide ? { x: W * 0.55 + 8, y: 16, w: W * 0.45 - 22, h: H - 32 } : { x: 10, y: 360, w: W - 20, h: H - 372 };
        return { wide, H, S, T };
      }
      const cvWrap = h('div.dl-cv');
      root.appendChild(cvWrap);
      const c = DL.canvas(ctx, cvWrap, (W) => geom(W).H);
      const g = c.g;

      /* ---------- drawing the transistors */
      function mos(type, tx, yTop, yBot, on, name, inName, inVal) {
        const t = ctx.theme();
        const mid = (yTop + yBot) / 2;
        const half = Math.min(17, (yBot - yTop) / 2 - 6);
        const yc1 = mid - half;
        const yc2 = mid + half;
        const chX = tx - 14;
        const col = t.wire;
        D.wire(g, [[tx, yTop], [tx, yc1], [chX, yc1]], { color: col, width: 2.2 });
        D.wire(g, [[chX, yc2], [tx, yc2], [tx, yBot]], { color: col, width: 2.2 });
        // channel
        g.save();
        if (on) {
          g.shadowColor = t.good;
          g.shadowBlur = 10;
          g.strokeStyle = t.good;
          g.lineWidth = 5;
        } else {
          g.strokeStyle = t.muted;
          g.lineWidth = 2;
          g.setLineDash([4, 4]);
        }
        g.beginPath();
        g.moveTo(chX, yc1 - 3);
        g.lineTo(chX, yc2 + 3);
        g.stroke();
        g.restore();
        // gate plate, bubble (PMOS) and gate lead
        const plateX = chX - 8;
        D.wire(g, [[plateX, yc1 + 2], [plateX, yc2 - 2]], { color: t.ink, width: 2.4 });
        let leadEnd = plateX;
        if (type === 'p') {
          g.save();
          g.strokeStyle = t.ink;
          g.lineWidth = 2;
          g.fillStyle = t.simBg;
          g.beginPath();
          g.arc(plateX - 5, mid, 4.2, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
          leadEnd = plateX - 9;
        }
        const pinX = tx - 64;
        D.wire(g, [[pinX + 9, mid], [leadEnd, mid]], { color: D.levelColor(inVal), width: inVal ? 3 : 2.2, v: inVal ? VDD : 0 });
        D.dot(g, pinX, mid, 10, D.levelColor(inVal));
        D.label(g, inName, pinX, mid + 0.5, { size: 12, bold: true, align: 'center', color: '#fff' });
        hits.push({ x: pinX - 14, y: mid - 14, w: 28, h: 28, input: inName });
        // name and state
        D.label(g, name, tx + 7, mid - 7, { size: 12.5, bold: true, color: type === 'p' ? t.analog : t.digital });
        D.label(g, on ? 'ON' : 'off', tx + 7, mid + 9, { size: 10.5, bold: true, color: on ? t.good : t.muted });
      }

      function drawSchematic(G, N) {
        const t = ctx.theme();
        const S = G.S;
        const yV = S.y + 40;
        const yG = S.y + S.h - 40;
        const yY = (yV + yG) / 2 + (gate === 'NOR' ? 10 : gate === 'NAND' ? -10 : 0);
        const xc = S.x + S.w * 0.47;
        const xOut = Math.min(S.x + S.w - 50, xc + 130);
        const sp = 70;
        const upPaths = [];
        const dnPaths = [];
        // rails
        D.wire(g, [[xc - 92, yV], [xOut + 10, yV]], { color: t.pos, width: 3, v: VDD });
        D.label(g, 'V_{DD}', xc - 96, yV, { size: 13, bold: true, align: 'right', color: t.pos });
        D.label(g, VDD.toFixed(1) + ' V', xc - 96, yV + 15, { size: 10.5, align: 'right', color: t.muted, mono: true });
        D.wire(g, [[xc - 92, yG], [xOut + 10, yG]], { color: t.wire, width: 3 });
        D.ground(g, xc - 92, yG + 9);
        D.label(g, 'GND', xc - 104, yG - 1, { size: 12, bold: true, align: 'right', color: t.muted });
        // networks
        if (gate === 'INV') {
          mos('p', xc, yV, yY, N.pA, 'P1', 'A', A);
          mos('n', xc, yY, yG, N.nA, 'N1', 'A', A);
          if (N.up) upPaths.push([[xc, yV], [xc, yY]]);
          if (N.down) dnPaths.push([[xc, yY], [xc, yG]]);
        } else if (gate === 'NAND') {
          const yb = yY;
          mos('p', xc - sp, yV, yb, N.pA, 'P_A', 'A', A);
          mos('p', xc + sp, yV, yb, N.pB, 'P_B', 'B', B);
          D.wire(g, [[xc - sp, yb], [xc + sp, yb]], { width: 2.2 });
          const yX = (yY + yG) / 2;
          mos('n', xc, yY, yX, N.nA, 'N_A', 'A', A);
          mos('n', xc, yX, yG, N.nB, 'N_B', 'B', B);
          D.dot(g, xc, yX, 3);
          if (N.pA) upPaths.push([[xc - sp, yV], [xc - sp, yb], [xc, yb]]);
          if (N.pB) upPaths.push([[xc + sp, yV], [xc + sp, yb], [xc, yb]]);
          if (N.down) dnPaths.push([[xc, yY], [xc, yG]]);
          D.label(g, 'parallel pull-up', xc, yV - 14, { size: 11, align: 'center', color: t.analog });
          D.label(g, 'series pull-down', xc + 40, yG + 16, { size: 11, align: 'left', color: t.digital });
        } else {
          const yX = (yV + yY) / 2;
          mos('p', xc, yV, yX, N.pA, 'P_A', 'A', A);
          mos('p', xc, yX, yY, N.pB, 'P_B', 'B', B);
          D.dot(g, xc, yX, 3);
          mos('n', xc - sp, yY, yG, N.nA, 'N_A', 'A', A);
          mos('n', xc + sp, yY, yG, N.nB, 'N_B', 'B', B);
          D.wire(g, [[xc - sp, yY], [xc + sp, yY]], { width: 2.2 });
          if (N.up) upPaths.push([[xc, yV], [xc, yY]]);
          if (N.nA) dnPaths.push([[xc, yY], [xc - sp, yY], [xc - sp, yG]]);
          if (N.nB) dnPaths.push([[xc, yY], [xc + sp, yY], [xc + sp, yG]]);
          D.label(g, 'series pull-up', xc + 40, yV - 14, { size: 11, align: 'left', color: t.analog });
          D.label(g, 'parallel pull-down', xc, yG + 16, { size: 11, align: 'center', color: t.digital });
        }
        // output node, wire to the load capacitance
        const capTop = yY + (yG - yY) * 0.42;
        const capBot = yG;
        const outPath = [[xc, yY], [xOut, yY], [xOut, capTop]];
        D.wire(g, outPath, { color: D.levelColor(vy > VDD / 2 ? 1 : 0), width: 3, v: vy });
        D.dot(g, xc, yY, 4.5, t.ink);
        D.capacitor(g, xOut, capTop, xOut, capBot, { charge: vy / VDD, plate: 14, v: vy });
        D.label(g, 'C_L', xOut + 22, (capTop + capBot) / 2 - 8, { size: 13, bold: true, color: t.ink });
        D.label(g, '×' + load, xOut + 22, (capTop + capBot) / 2 + 9, { size: 11, mono: true, color: t.muted });
        // output label and voltage
        const yv = vy;
        D.label(g, 'Y', xOut + 8, yY - 13, { size: 15, bold: true, color: t.ink });
        const roomRight = xOut + 22 + 52 <= S.x + S.w;
        D.label(g, yv.toFixed(2) + ' V', roomRight ? xOut + 22 : xOut + 8, roomRight ? yY - 13 : yY + 14, { size: 12, mono: true, bold: true, color: yv > VDD / 2 ? t.high : t.muted });
        // complete conducting paths
        const tint = (paths, col) => paths.forEach((p) => {
          g.save();
          g.globalAlpha = 0.22;
          D.wire(g, p, { color: col, width: 9, overlay: true });
          g.restore();
        });
        if (N.up) tint(upPaths, t.pos);
        if (N.down) tint(dnPaths, t.good);
        // moving charge while the capacitor charges or discharges
        const mag = Math.min(1, Math.abs(current));
        if (mag > 0.02) {
          g.save();
          g.globalAlpha = 0.35 + 0.65 * mag;
          if (current > 0) {
            upPaths.forEach((p) => D.flow(g, p.concat(outPath.slice(1)), phase, { spacing: 17, r: 3.2 }));
          } else {
            dnPaths.forEach((p) => D.flow(g, outPath.slice().reverse().concat(p.slice(1)), phase, { spacing: 17, r: 3.2 }));
          }
          g.restore();
        }
        // header
        const title = gate === 'INV' ? 'CMOS inverter: Y = ' : gate === 'NAND' ? 'CMOS NAND: Y = ' : 'CMOS NOR: Y = ';
        const tex = gate === 'INV' ? '\\overline{A}' : gate === 'NAND' ? '\\overline{A \\cdot B}' : '\\overline{A + B}';
        const tw = D.label(g, title, S.x + 14, S.y + 18, { size: 13, color: t.muted });
        DL.tex(g, tex, S.x + 14 + tw + 3, S.y + 23, { size: 14, color: t.ink });
      }

      function drawTiming(G) {
        const t = ctx.theme();
        const T = G.T;
        g.save();
        D.roundRect(g, T.x, T.y, T.w, T.h, 10);
        g.fillStyle = t.scopeBg;
        g.fill();
        g.restore();
        const rows = gate === 'INV' ? ['A', 'Y', 'I'] : ['A', 'B', 'Y', 'I'];
        const lw = 44;
        const top = T.y + 26;
        const bottom = T.y + T.h - 22;
        const rh = (bottom - top) / rows.length;
        const span = spanNs();
        const t0 = ts - span;
        const X = (tt) => T.x + lw + ((tt - t0) / span) * (T.w - lw - 10);
        D.label(g, 'timing', T.x + 10, T.y + 13, { size: 11, bold: true, color: t.scopeText });
        D.label(g, 'last ' + span.toFixed(0) + ' ns', T.x + T.w - 10, T.y + 13, { size: 10.5, color: t.scopeText, align: 'right', mono: true });
        // ns grid
        g.save();
        g.strokeStyle = t.scopeGrid;
        g.lineWidth = 1;
        const stepNs = span > 30 ? 10 : span > 14 ? 5 : 2;
        for (let k = Math.ceil(t0 / stepNs) * stepNs; k <= ts; k += stepNs) {
          const x = Math.round(X(k)) + 0.5;
          g.beginPath();
          g.moveTo(x, top - 4);
          g.lineTo(x, bottom);
          g.stroke();
        }
        g.restore();
        const cols = { A: t.trace1, B: t.trace3, Y: t.trace2, I: t.trace4 };
        rows.forEach((r, k) => {
          const y0 = top + k * rh;
          const hi = y0 + rh * 0.18;
          const lo = y0 + rh * 0.78;
          D.label(g, r === 'I' ? 'I_{DD}' : r, T.x + 10, (hi + lo) / 2, { size: 12, bold: true, mono: true, color: cols[r] });
          if (r === 'Y') {
            // 50 % threshold
            g.save();
            g.strokeStyle = t.scopeText;
            g.globalAlpha = 0.45;
            g.setLineDash([3, 4]);
            g.beginPath();
            g.moveTo(T.x + lw, (hi + lo) / 2);
            g.lineTo(T.x + T.w - 10, (hi + lo) / 2);
            g.stroke();
            g.restore();
            D.label(g, '50%', T.x + lw + 3, (hi + lo) / 2 - 7, { size: 9.5, color: t.scopeText });
          }
          g.save();
          g.strokeStyle = cols[r];
          g.lineWidth = 2;
          g.shadowColor = cols[r];
          g.shadowBlur = 4;
          g.beginPath();
          let first = true;
          let prev = null;
          hist.forEach((s) => {
            if (s.t < t0) return;
            let v;
            if (r === 'A') v = s.A;
            else if (r === 'B') v = s.B;
            else if (r === 'Y') v = s.v / VDD;
            else v = Math.max(0, s.I);
            const x = X(s.t);
            const yy = lo + (hi - lo) * v;
            if (first) g.moveTo(x, yy);
            else if ((r === 'A' || r === 'B') && prev != null && prev !== v) {
              g.lineTo(x, lo + (hi - lo) * prev);
              g.lineTo(x, yy);
            } else g.lineTo(x, yy);
            prev = v;
            first = false;
          });
          g.stroke();
          g.restore();
        });
        // propagation-delay marker
        const m = tpd.mark;
        if (m && m.tIn >= t0) {
          const yRow = top + rows.indexOf('Y') * rh;
          const ym = yRow + rh * 0.48;
          const x1 = X(m.tIn);
          const x2 = X(m.tOut);
          g.save();
          g.strokeStyle = t.scopeText;
          g.setLineDash([2, 3]);
          g.beginPath();
          g.moveTo(x1, top);
          g.lineTo(x1, ym + 8);
          g.moveTo(x2, yRow);
          g.lineTo(x2, ym + 8);
          g.stroke();
          g.restore();
          if (x2 - x1 > 10) {
            D.arrow(g, x1 + 1, ym + 6, x2 - 1, ym + 6, { color: t.trace4, head: 6, width: 1.5 });
            D.arrow(g, x2 - 1, ym + 6, x1 + 1, ym + 6, { color: t.trace4, head: 6, width: 1.5 });
          }
          D.label(g, 't_{pd} ' + m.dt.toFixed(2) + ' ns', Math.min(T.x + T.w - 80, x2 + 6), ym + 18, { size: 11, bold: true, mono: true, color: t.trace4, bg: t.scopeBg, pad: 2 });
        }
        D.label(g, 'now', T.x + T.w - 12, bottom + 12, { size: 10, color: t.scopeText, align: 'right' });
      }

      function draw() {
        const G = geom(c.W);
        const N = net();
        c.clear();
        hits = [];
        drawSchematic(G, N);
        drawTiming(G);
      }

      const period = () => 1.6 + 10 * TAU0 * load * 2;
      const spanNs = () => Math.max(10, 2.6 * period());

      function setInputs(a, b, why) {
        const before = net().up;
        A = a;
        B = b;
        const after = net().up;
        if (before !== after) pending = { t: ts, dir: after ? 1 : -1 };
        lastSwitch = ts;
        if (why !== 'auto') {
          auto = false;
          tgAuto.input.checked = false;
        }
        if (!warming && !loop.running) {
          // paused (or reduced motion): jump straight to the settled state
          pending = null;
          prefill();
        }
        sync();
      }
      function stepSim(dtNs) {
        if (auto && ts - lastSwitch >= period()) {
          seq++;
          if (gate === 'INV') setInputs(A ? 0 : 1, B, 'auto');
          else {
            const order = [[0, 0], [0, 1], [1, 1], [1, 0]];
            const [a, b] = order[seq % 4];
            setInputs(a, b, 'auto');
          }
        }
        const N = net();
        const sub = 4;
        let I = 0;
        for (let k = 0; k < sub; k++) {
          const d = dtNs / sub;
          let dv = 0;
          if (N.up) dv = ((VDD - vy) / (N.Rup * TAU0 * load)) * d;
          else if (N.down) dv = (-vy / (N.Rdn * TAU0 * load)) * d;
          const prevV = vy;
          vy += dv;
          ts += d;
          I = d > 0 ? (load * (vy - prevV)) / d / (VDD / (0.5 * TAU0)) : 0;
          if (pending) {
            const half = VDD / 2;
            if ((pending.dir > 0 && prevV < half && vy >= half) || (pending.dir < 0 && prevV > half && vy <= half)) {
              const f = (half - prevV) / (vy - prevV || 1);
              const tOut = ts - d + f * d;
              const dt = tOut - pending.t;
              tpd.last = dt;
              if (pending.dir > 0) tpd.plh = dt;
              else tpd.phl = dt;
              tpd.mark = { tIn: pending.t, tOut, dt };
              pending = null;
              sync();
            }
          }
        }
        current = dtNs > 0 ? I : current;
        if (dtNs > 0) {
          hist.push({ t: ts, A, B, v: vy, I: current });
          const t0 = ts - spanNs() - 1;
          while (hist.length && hist[0].t < t0) hist.shift();
        }
      }
      // run the simulation ahead for one window so the strip starts with real edges (auto mode)
      let warming = false;
      function warmup() {
        prefill();
        if (!auto) return;
        warming = true;
        const end = ts + spanNs();
        while (ts < end) stepSim(0.04);
        warming = false;
        current = 0;
      }
      // pre-fill a settled history so the first frame (and reduced motion) shows a meaningful strip
      function prefill() {
        hist = [];
        current = 0;
        vy = target();
        const span = spanNs();
        for (let k = 0; k <= 60; k++) hist.push({ t: ts - span + (span * k) / 60, A, B, v: vy, I: 0 });
      }

      let lastPhaseKey = '';
      const loop = ctx.loop((dt) => {
        stepSim(dt * TIME);
        phase += dt * 70 * Math.min(1, Math.abs(current) * 1.4 + 0.15);
        draw();
        const key = A + '' + B + gate + (Math.abs(current) > 0.02 ? (current > 0 ? 'c' : 'd') : 's');
        if (key !== lastPhaseKey) {
          lastPhaseKey = key;
          narrate();
          ctx.emit(state());
        }
        roV.set(vy.toFixed(2) + ' V (' + (vy > VDD / 2 ? '1' : '0') + ')');
        roI.set(Math.abs(current) > 0.02 ? (current > 0 ? 'charging from the supply' : 'discharging to ground') : 'settled, no current');
      });
      ctx.playbar(loop, { reset: () => { ts = 0; lastSwitch = 0; seq = 0; tpd = { last: null, plh: null, phl: null, mark: null }; pending = null; warmup(); sync(); } });

      /* ---------- controls */
      const segG = ctx.segmented({ label: 'Gate', options: [['INV', 'Inverter'], ['NAND', 'NAND'], ['NOR', 'NOR']], value: gate, onChange: (v) => {
        gate = v;
        if (gate === 'INV') B = 0;
        tpd = { last: null, plh: null, phl: null, mark: null };
        pending = null;
        warmup();
        sync();
        loop.redraw();
      } });
      const grp = ctx.group('Inputs');
      const btnA = h('button.btn.btn-small.dl-inbtn', { type: 'button' });
      const btnB = h('button.btn.btn-small.dl-inbtn', { type: 'button' });
      btnA.addEventListener('click', () => { setInputs(A ? 0 : 1, B); loop.redraw(); });
      btnB.addEventListener('click', () => { setInputs(A, B ? 0 : 1); loop.redraw(); });
      grp.append(btnA, btnB);
      const tgAuto = ctx.toggle({ label: 'Auto-run inputs', value: auto, onChange: (v) => { auto = v; lastSwitch = ts; } });
      const slLoad = ctx.slider({ label: 'Load (fan-out)', min: 1, max: 6, step: 1, value: load, fmt: (v) => '×' + v, onInput: (v) => { load = v; loop.redraw(); } });
      const roV = ctx.readout('Output Y');
      const roN = ctx.readout('Conducting network');
      const roI = ctx.readout('Load capacitor $C_L$');
      const roT = ctx.readout('Delay $t_{PLH}$ (Y rising)');
      const roT2 = ctx.readout('Delay $t_{PHL}$ (Y falling)');

      function sync() {
        btnA.textContent = 'A = ' + A;
        btnA.setAttribute('aria-pressed', String(!!A));
        btnB.textContent = 'B = ' + B;
        btnB.setAttribute('aria-pressed', String(!!B));
        btnB.hidden = gate === 'INV';
        segG.set(gate);
        const N = net();
        roN.set(N.up ? 'pull-up (PMOS, to +' + VDD + ' V)' : 'pull-down (NMOS, to 0 V)');
        const f = (v) => (v == null ? '—' : v.toFixed(2) + ' ns');
        roT.set(f(tpd.plh));
        roT2.set(f(tpd.phl));
        narrate();
      }
      function narrate() {
        const N = net();
        const on = (b) => (b ? 'on' : 'off');
        let s = '';
        if (gate === 'INV') {
          s = 'A = ' + A + ': the PMOS P1 is **' + on(N.pA) + '** (a PMOS conducts when its gate is 0) and the NMOS N1 is **' + on(N.nA) + '**. ';
          s += N.up ? 'Y is connected to $V_{DD}$, so **Y = 1**.' : 'Y is connected to ground, so **Y = 0**.';
        } else if (gate === 'NAND') {
          s = 'A = ' + A + ', B = ' + B + ': ';
          if (N.down) s += 'both series NMOS are on, so the pull-down connects Y to ground and both PMOS are off: **Y = 0**.';
          else s += (N.nA || N.nB ? 'only one series NMOS is on, so the pull-down path is broken; ' : 'both NMOS are off; ') + (N.pA && N.pB ? 'both parallel PMOS are on' : 'one parallel PMOS is on') + ', connecting Y to $V_{DD}$: **Y = 1**.';
        } else {
          s = 'A = ' + A + ', B = ' + B + ': ';
          if (N.up) s += 'both series PMOS are on, so the pull-up connects Y to $V_{DD}$ and both NMOS are off: **Y = 1**.';
          else s += (N.pA || N.pB ? 'one series PMOS is off, so the pull-up path is broken; ' : 'both PMOS are off; ') + (N.nA && N.nB ? 'both parallel NMOS are on' : 'one parallel NMOS is on') + ', connecting Y to ground: **Y = 0**.';
        }
        if (Math.abs(current) > 0.02) s += current > 0 ? ' Right now current flows from $V_{DD}$ to **charge** $C_L$.' : ' Right now $C_L$ is **discharging** into ground.';
        else s += ' The output has settled: no path joins $V_{DD}$ to ground, so **no current flows**.';
        ctx.note(s);
      }

      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const hit = hits.find((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
        if (!hit) return;
        if (hit.input === 'A') setInputs(A ? 0 : 1, B);
        else setInputs(A, B ? 0 : 1);
        loop.redraw();
      });
      ctx.onSettings(() => loop.redraw());

      function state() {
        const N = net();
        return { gate, A, B, Y: vy > VDD / 2 ? 1 : 0, vy, pullUp: N.up, pullDown: N.down, load, tpd: tpd.last, tplh: tpd.plh, tphl: tpd.phl, charging: current > 0.02, discharging: current < -0.02 };
      }
      warmup();
      sync();
      return {
        state,
        set(p) {
          const g2 = p.gate ? String(p.gate).toUpperCase() : '';
          if (['INV', 'NAND', 'NOR'].includes(g2) && g2 !== gate) {
            gate = g2;
            if (gate === 'INV') B = 0;
            // delays measured on the previous gate do not belong to this one
            tpd = { last: null, plh: null, phl: null, mark: null };
            pending = null;
            prefill();
          }
          if (p.load) {
            load = Math.max(1, Math.min(6, Number(p.load) || 1));
            slLoad.set(load);
          }
          if (p.auto != null) {
            auto = !!p.auto;
            tgAuto.input.checked = auto;
          }
          if (p.A != null || p.B != null) setInputs(p.A != null ? (p.A ? 1 : 0) : A, p.B != null ? (p.B ? 1 : 0) : B, p.auto ? 'auto' : 'user');
          sync();
          loop.redraw();
        },
      };
    },
  });
})();
