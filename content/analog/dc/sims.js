/* DC circuits — simulations.
 *   series-parallel-explorer  (interactive) series or parallel circuit with 2–4 resistors, KVL / KCL sums, faults
 *   voltage-divider           (interactive / bench) R1–R2 or potentiometer divider, optional load, potential bar
 *   kvl-loop                  (animation) walk the loops of a two-source circuit, potential "elevator", KCL at a node
 */
(function () {
  'use strict';
  const D = EL.draw;
  const U = EL.util;

  /* ------------------------------------------------------------------ helpers */
  function rgb(c) {
    c = String(c || '').trim();
    if (c[0] === '#') {
      if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
      return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
    }
    const m = c.match(/[\d.]+/g);
    return m && m.length >= 3 ? m.slice(0, 3).map(Number) : [128, 128, 128];
  }
  const alpha = (c, a) => 'rgba(' + rgb(c).join(',') + ',' + a + ')';
  const mix = (a, b, t) => {
    const A = rgb(a), B = rgb(b);
    t = Math.max(0, Math.min(1, t));
    return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')';
  };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const PFX = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
  /** Fixed-significance engineering format for canvas labels: 4 -> "4.00 V". */
  function eng(v, unit, digits = 3) {
    if (!isFinite(v)) return (v > 0 ? '∞' : '−∞') + ' ' + unit;
    const a = Math.abs(v);
    if (a < 1e-12) return (0).toFixed(digits - 1) + ' ' + unit;
    for (const [f, p] of PFX) if (a >= f * 0.9995) return (v / f).toPrecision(digits).replace('-', '−') + ' ' + p + unit;
    return v.toExponential(2) + ' ' + unit;
  }
  const ohm = (v) => (v === Infinity ? '∞ Ω' : U.ohm(v));
  function eValues(min, max, series) {
    const base = U.E[series || 'E12'];
    const out = [];
    for (let dec = 1; dec <= 1e7; dec *= 10) {
      base.forEach((b) => {
        const v = Math.round(b * dec * 100) / 100;
        if (v >= min - 1e-9 && v <= max + 1e-9) out.push(v);
      });
    }
    return out;
  }
  /** A slider that steps through standard E12 resistor values. */
  function eSlider(ctx, o) {
    const vals = eValues(o.min, o.max, o.series);
    const idx = (v) => {
      let best = 0;
      vals.forEach((x, i) => {
        if (Math.abs(Math.log(x / v)) < Math.abs(Math.log(vals[best] / v))) best = i;
      });
      return best;
    };
    const w = ctx.slider({
      label: o.label, min: 0, max: vals.length - 1, step: 1, value: idx(o.value),
      fmt: (i) => U.ohm(vals[Math.round(i)]),
      onInput: (i) => o.onInput(vals[Math.round(i)]),
    });
    if (o.html) w.querySelector('.ctl-label').innerHTML = o.html;
    w.snap = (v) => vals[idx(v)];
    w.setValue = (v) => {
      w.set(idx(v));
      return vals[idx(v)];
    };
    return w;
  }
  /** Canvas whose minimum height grows on narrow screens (stacked layouts need more room). */
  function rcanvas(ctx, o) {
    const host = ctx.stage;
    const opts = { aspect: o.aspect || 16 / 9, maxHeight: o.maxHeight };
    Object.defineProperty(opts, 'minHeight', { get: () => ((host.clientWidth || 600) < (o.breakpoint || 620) ? o.narrowMin : o.wideMin) });
    return ctx.canvas(opts);
  }
  function panel(g, r, T) {
    g.save();
    D.roundRect(g, r.x, r.y, r.w, r.h, 10);
    g.fillStyle = T.panel;
    g.fill();
    g.strokeStyle = T.line;
    g.lineWidth = 1;
    g.stroke();
    g.restore();
  }
  /** Erase the background under a component body so flow markers do not show through it. */
  function knock(g, x, y, w, h, T) {
    g.save();
    g.fillStyle = T.simBg;
    g.fillRect(x - w / 2, y - h / 2, w, h);
    g.restore();
  }
  /** Flow speed (px/s) for a current: grows with current but compressed so tiny and large currents both read. */
  const speedFor = (I) => (I > 0 ? Math.min(260, 22 * (1 + Math.log2(1 + I / 0.5e-3))) : 0);
  const resColors = (T) => [T.analog, T.accent, T.field, T.good];
  function sign(g, x, y, s, T, size) {
    D.label(g, s, x, y, { align: 'center', size: size || 13, bold: true, color: s === '+' ? T.pos : T.neg });
  }
  const tag = (g, text, x, y, o, T) => D.label(g, text, x, y, Object.assign({ bg: alpha(T.simBg, 0.88), pad: 2 }, o));
  /** Bar made of colored segments. dir 'h' grows to the right, 'v' grows upward from the bottom of r. */
  function stackBar(g, r, parts, full, dir, T, fs) {
    g.save();
    D.roundRect(g, r.x, r.y, r.w, r.h, 4);
    g.fillStyle = alpha(T.ink, T.dark ? 0.06 : 0.04);
    g.fill();
    g.strokeStyle = T.line;
    g.stroke();
    g.restore();
    let pos = 0;
    parts.forEach((p) => {
      const f = full > 0 ? Math.max(0, p.v) / full : 0;
      g.save();
      g.fillStyle = alpha(p.color, 0.85);
      let cx, cy, len;
      if (dir === 'h') {
        const x0 = r.x + pos * r.w;
        len = f * r.w;
        g.fillRect(x0, r.y + 1, Math.max(0, len - 1.5), r.h - 2);
        cx = x0 + len / 2;
        cy = r.y + r.h / 2;
      } else {
        // vertical bars are anchored at the bottom but stack their parts from the top down,
        // like a potential ladder: the first part is the first drop below the source
        const fullH = (parts.reduce((a, q) => a + Math.max(0, q.v), 0) / Math.max(full, 1e-15)) * r.h;
        const y0 = r.y + r.h - fullH + pos * r.h;
        len = f * r.h;
        g.fillRect(r.x + 1, y0 + 0.5, r.w - 2, Math.max(0, len - 1.5));
        cx = r.x + r.w / 2;
        cy = y0 + len / 2;
      }
      g.restore();
      if (p.inside && len > (dir === 'h' ? p.inside.length * fs * 0.55 + 6 : fs + 4)) {
        D.label(g, p.inside, cx, cy, { align: 'center', size: fs, bold: true, color: '#fff' });
      }
      p._c = [cx, cy, len];
      pos += f;
    });
    return parts;
  }

  /* =========================================================== 1. series / parallel explorer */
  EL.sim('series-parallel-explorer', {
    title: 'Series and parallel explorer',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'dc-circuits',
    description: 'Build a series or a parallel circuit with two to four resistors. Watch the charge flow, the current split at the nodes, and Kirchhoff’s voltage and current laws balance as you change the values — or break a resistor and see what happens.',
    howto:
      '* **Series / Parallel** switches the circuit. **Resistors** sets how many there are (2–4).\n' +
      '* Each resistor slider steps through standard E12 values. The supply slider sets $V_S$.\n' +
      '* The moving marks show the charge flow; their speed is proportional to the current in that wire, so you can *see* the current split at a node.\n' +
      '* The panel compares the source with the sum of the drops (series, KVL) or the total current with the sum of the branch currents (parallel, KCL).\n' +
      '* **Fault** opens or shorts one resistor — use it to practice troubleshooting. The parallel circuit has a fuse in its supply lead: short a branch and see what the fuse does.',
    defaults: { mode: 'series', n: 3, Vs: 12, R: [1000, 2200, 3300, 4700] },
    create(root, params, ctx) {
      const c = rcanvas(ctx, { wideMin: 360, narrowMin: 440, maxHeight: 480 });
      const g = c.g;
      let mode = params.mode === 'parallel' ? 'parallel' : 'series';
      let n = clamp(Math.round(params.n || 3), 2, 4);
      let Vs = params.Vs == null ? 12 : params.Vs;
      const R = [0, 1, 2, 3].map((k) => (params.R && params.R[k]) || [1000, 2200, 3300, 4700][k]);
      let fault = 'none';
      let sol = null;
      let phLoop = 0;
      let phSeg = [];
      let lastNote = '';

      function solve() {
        const fk = fault === 'none' ? -1 : Number(fault.slice(1));
        const ft = fk >= 0 && fk < n ? fault[0] : '';
        const Reff = R.slice(0, n).map((r, k) => (k === fk && ft ? (ft === 'o' ? Infinity : 0) : r));
        let V, I, IT, RT;
        let blown = false;
        if (mode === 'series') {
          RT = Reff.reduce((a, b) => a + b, 0);
          if (!isFinite(RT)) {
            IT = 0;
            V = Reff.map((r) => (isFinite(r) ? 0 : Vs));
          } else {
            IT = RT > 0 ? Vs / RT : 0;
            V = Reff.map((r) => IT * r);
          }
          I = Reff.map(() => IT);
        } else if (ft === 's') {
          blown = true;
          RT = 0;
          IT = 0;
          V = Reff.map(() => 0);
          I = Reff.map(() => 0);
        } else {
          const G = Reff.reduce((a, r) => a + (isFinite(r) && r > 0 ? 1 / r : 0), 0);
          RT = G > 0 ? 1 / G : Infinity;
          V = Reff.map(() => Vs);
          I = Reff.map((r) => (isFinite(r) ? Vs / r : 0));
          IT = I.reduce((a, b) => a + b, 0);
        }
        sol = { V, I, IT, RT, PT: Vs * IT, blown, fk: ft ? fk : -1, ft };
      }

      function state() {
        const s = { mode, n, Vs, R: R.slice(0, n), V: sol.V.slice(), I: sol.I.slice(), I_total: sol.IT, R_T: sol.RT, P_T: sol.PT, fault, blown: sol.blown };
        for (let k = 0; k < n; k++) {
          s['R' + (k + 1)] = R[k];
          s['V' + (k + 1)] = sol.V[k];
          s['I' + (k + 1)] = sol.I[k];
        }
        s.V_sum = sol.V.reduce((a, b) => a + b, 0);
        s.I_sum = sol.I.reduce((a, b) => a + b, 0);
        s.P = sol.V.map((v, k) => v * sol.I[k]);
        return s;
      }

      /* ---------------- controls */
      const segMode = ctx.segmented({ label: 'Circuit', options: [['series', 'Series'], ['parallel', 'Parallel']], value: mode, onChange: (v) => { mode = v; update(); } });
      const segN = ctx.segmented({ label: 'Resistors', options: [[2, '2'], [3, '3'], [4, '4']], value: n, onChange: (v) => { n = Number(v); if (fault !== 'none' && Number(fault.slice(1)) >= n) fault = 'none'; buildFaults(); update(); } });
      const vsSl = ctx.slider({ label: 'Supply V_S', min: 0, max: 24, step: 0.5, value: Vs, unit: 'V', onInput: (v) => { Vs = v; update(); } });
      vsSl.querySelector('.ctl-label').textContent = 'Supply voltage';
      const rSl = [0, 1, 2, 3].map((k) => eSlider(ctx, { label: 'R' + (k + 1), html: 'R<sub>' + (k + 1) + '</sub>', min: 100, max: 10000, value: R[k], onInput: (v) => { R[k] = v; update(); } }));
      rSl.forEach((w, k) => (R[k] = w.snap(R[k])));
      const faultSel = ctx.select({ label: 'Fault', options: [['none', 'None']], value: 'none', onChange: (v) => { fault = v; update(); } });
      function buildFaults() {
        const sel = faultSel.input;
        sel.innerHTML = '';
        const opts = [['none', 'None — all good']];
        for (let k = 0; k < n; k++) opts.push(['o' + k, 'R' + (k + 1) + ' open']);
        for (let k = 0; k < n; k++) opts.push(['s' + k, 'R' + (k + 1) + ' shorted']);
        opts.forEach(([v, l]) => {
          const o = document.createElement('option');
          o.value = v;
          o.textContent = l;
          if (v === fault) o.selected = true;
          sel.appendChild(o);
        });
      }
      buildFaults();

      const roRT = ctx.readout('Total resistance R_T');
      const roIT = ctx.readout('Total current I_T');
      const roPT = ctx.readout('Total power P_T');
      roRT.querySelector('span').innerHTML = 'Total resistance R<sub>T</sub>';
      roIT.querySelector('span').innerHTML = 'Total current I<sub>T</sub>';
      roPT.querySelector('span').innerHTML = 'Total power P<sub>T</sub>';

      function writeNote() {
        const f = ctx.fmt;
        const nm = (k) => '$R_' + (k + 1) + '$';
        const names = (ks) => ks.map(nm).join(', ').replace(/, ([^,]*)$/, ' and $1');
        // the resistors that share an extreme value (two equal resistors are both "the largest")
        const live = R.slice(0, n);
        const pick = (x) => live.map((r, k) => (r === x ? k : -1)).filter((k) => k >= 0);
        let md;
        if (!(Vs > 0)) {
          md = '**The supply is at 0 V**, so no current flows and nothing drops any voltage. Turn the supply voltage up to bring the circuit to life.';
        } else if (sol.ft === 'o' && mode === 'series') {
          md = '**' + nm(sol.fk) + ' is open.** The only path is broken, so the current is zero everywhere and the other resistors drop nothing. The whole ' + f(Vs, 'V') + ' appears across the break — that is how a voltmeter finds an open in a series string.';
        } else if (sol.ft === 's' && mode === 'series') {
          md = '**' + nm(sol.fk) + ' is shorted.** It now drops 0 V. $R_T$ falls to ' + ohm(sol.RT) + ', so the current rises to ' + f(sol.IT, 'A') + ' and ' + (n === 2 ? 'the other resistor takes the whole source voltage.' : 'the remaining resistors share the whole source voltage.');
        } else if (sol.ft === 'o') {
          md = '**' + nm(sol.fk) + ' is open.** Its branch carries no current, but ' + (n === 2 ? 'the other branch still has the full ' + f(Vs, 'V') + ' and keeps working.' : 'the other branches still have the full ' + f(Vs, 'V') + ' and keep working.') + ' Only the total current falls, to ' + f(sol.IT, 'A') + '.';
        } else if (sol.ft === 's') {
          md = '**' + nm(sol.fk) + ' is shorted** — and a short across one branch is a short across the supply itself. The current tries to become enormous, the fuse blows, and *every* branch goes dead. A voltmeter now reads the full ' + f(Vs, 'V') + ' across the blown fuse and 0 V across every branch.';
        } else if (mode === 'series') {
          const big = pick(Math.max(...live));
          const share = big.length === n ? 'equal resistors take equal shares' : big.length > 1 ? 'the largest resistors (' + names(big) + ') take the largest shares' : 'the largest resistor (' + nm(big[0]) + ') takes the largest share';
          md = '**Series:** one path, so the same **' + f(sol.IT, 'A') + '** flows through every part. Each drop is $I \\times R$, so ' + share + ' — and the drops add up exactly to the ' + f(Vs, 'V') + ' supply (KVL).';
        } else {
          const small = pick(Math.min(...live));
          const share = small.length === n ? 'equal branches take equal currents' : small.length > 1 ? 'the smallest resistors (' + names(small) + ') take the most current' : 'the smallest resistor (' + nm(small[0]) + ') takes the most current';
          md = '**Parallel:** every branch has the full ' + f(Vs, 'V') + ' across it. Each branch current is $V/R$, so ' + share + '. At node A the branch currents add up to **' + f(sol.IT, 'A') + '** (KCL), and $R_T$ = ' + ohm(sol.RT) + ' is less than the smallest branch.';
        }
        // a real resistor has a power rating: say so when a part would be overloaded
        const hot = sol.V.map((v, k) => [v * sol.I[k], k]).filter((x) => x[0] > 0.25 + 1e-9).sort((a, b) => b[0] - a[0]);
        if (hot.length) {
          md += ' **Watch the power:** ' + nm(hot[0][1]) + ' would have to dissipate ' + f(hot[0][0], 'W') + (hot.length > 1 ? ' (and ' + names(hot.slice(1).map((x) => x[1])) + ' also more than ¼ W)' : '') + ' — too much for an ordinary ¼ W resistor, which would overheat.';
        }
        if (md !== lastNote) {
          lastNote = md;
          ctx.note(md);
        }
      }

      function update() {
        rSl.forEach((w, k) => (w.style.display = k < n ? '' : 'none'));
        solve();
        roRT.set(sol.blown ? '0 Ω (short)' : ohm(sol.RT));
        roIT.set(sol.blown ? 'fuse blown' : ctx.fmt(sol.IT, 'A'));
        roPT.set(ctx.fmt(sol.PT, 'W'));
        writeNote();
        ctx.emit(state());
        if (!loop.running) loop.redraw();
      }

      /* ---------------- drawing */
      function layout(W, H) {
        const wide = W >= 620;
        if (wide) {
          const cw = Math.round(W * 0.62);
          return { wide, fs: 13, circ: { x: 6, y: 6, w: cw - 6, h: H - 12 }, pan: { x: cw + 6, y: 12, w: W - cw - 18, h: H - 24 } };
        }
        const ch = Math.round(H * 0.6);
        return { wide, fs: W < 420 ? 11 : 12, circ: { x: 4, y: 4, w: W - 8, h: ch - 4 }, pan: { x: 8, y: ch + 2, w: W - 16, h: H - ch - 10 } };
      }

      function drawResistor(k, x1, y1, x2, y2, col, T) {
        const vert = x1 === x2;
        const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
        knock(g, cx, cy, vert ? 24 : 62, vert ? 62 : 24, T);
        const isFault = sol.fk === k;
        // every resistor is drawn in the direction its current flows: v and i are its drop and current
        D.resistor(g, x1, y1, x2, y2, { color: isFault ? T.bad : col, len: 54, ohms: isFault && sol.ft === 's' ? 0 : isFault && sol.ft === 'o' ? Infinity : R[k], v: sol.V[k], i: sol.I[k] });
        // a lying part says OPEN or SHORT in its name label (drawSeries); a standing one gets a tag beside it
        if (isFault && sol.ft === 'o') {
          knock(g, cx, cy, vert ? 26 : 9, vert ? 9 : 26, T);
          if (vert) tag(g, 'OPEN', cx + 16, cy - 30, { size: 10.5, bold: true, color: T.bad }, T);
        } else if (isFault && sol.ft === 's') {
          g.save();
          g.strokeStyle = T.bad;
          g.lineWidth = 2.5;
          g.beginPath();
          if (vert) {
            g.moveTo(x1, cy - 30);
            g.bezierCurveTo(x1 - 22, cy - 22, x1 - 22, cy + 22, x1, cy + 30);
          } else {
            // the bypass arcs over the outside of the loop, where the name label has moved out of its way
            const yc = y1 + (x2 > x1 ? -22 : 22);
            g.moveTo(cx - 30, y1);
            g.bezierCurveTo(cx - 22, yc, cx + 22, yc, cx + 30, y1);
          }
          g.stroke();
          g.restore();
          if (vert) tag(g, 'SHORT', cx + 16, cy - 30, { size: 10.5, bold: true, color: T.bad }, T);
        }
      }
      /** A cartridge fuse lying on a wire at (x, y): the fine element parts in the middle once it has blown. */
      function drawFuse(x, y, half, blown, T) {
        knock(g, x, y, 2 * half + 2, 16, T);
        g.save();
        g.strokeStyle = blown ? T.bad : T.wire;
        g.fillStyle = T.simBg;
        g.lineWidth = 2;
        D.roundRect(g, x - half, y - 6, 2 * half, 12, 4);
        g.fill();
        g.stroke();
        g.lineWidth = 1.6;
        g.lineCap = 'round';
        g.beginPath();
        if (blown) {
          g.moveTo(x - half, y);
          g.lineTo(x - 5, y);
          g.lineTo(x - 2.5, y + 3);
          g.moveTo(x + half, y);
          g.lineTo(x + 5, y);
          g.lineTo(x + 2.5, y - 3);
        } else {
          g.moveTo(x - half, y);
          g.lineTo(x + half, y);
        }
        g.stroke();
        g.restore();
      }

      function drawSeries(r, fs, T) {
        const cols = resColors(T);
        const mx = Math.max(58, r.w * 0.13);
        const xL = r.x + Math.max(mx, 28 + 6 * fs * 0.62), xR = r.x + r.w - mx;
        const yT = r.y + Math.max(44, r.h * 0.17), yB = r.y + r.h - Math.max(40, r.h * 0.14);
        const yM = (yT + yB) / 2;
        const loopPts = [[xL, yM], [xL, yT], [xR, yT], [xR, yB], [xL, yB], [xL, yM]];
        D.wire(g, loopPts);
        if (sol.IT > 1e-12) D.flow(g, loopPts, phLoop, { spacing: 24, r: 3.4 });
        // battery
        knock(g, xL, yM, 42, 24, T);
        D.battery(g, xL, yM - 14, xL, yM + 14, { volts: Vs, i: -sol.IT });
        D.label(g, 'V_S', xL - 22, yM - 9, { align: 'right', size: fs + 1, bold: true });
        D.label(g, eng(Vs, 'V'), xL - 22, yM + 9, { align: 'right', size: fs, mono: true, color: T.muted });
        // slots
        const nTop = n === 2 ? 1 : 2;
        const slots = [];
        for (let k = 0; k < nTop; k++) slots.push({ side: 'top', x: xL + ((xR - xL) * (k + 1)) / (nTop + 1), y: yT });
        slots.push({ side: 'right', x: xR, y: yM });
        if (n === 4) slots.push({ side: 'bottom', x: (xL + xR) / 2, y: yB });
        slots.forEach((s, k) => {
          const col = cols[k];
          const nmTxt = 'R_' + (k + 1);
          const val = U.ohm(R[k]);
          const vTxt = eng(sol.V[k], 'V');
          const flt = sol.fk === k ? sol.ft : '';
          const nmFull = nmTxt + '  ' + (flt === 'o' ? 'OPEN' : flt === 's' ? 'SHORT' : val);
          const nmCol = flt ? T.bad : col;
          const out = flt === 's' ? 32 : 24;
          if (s.side === 'top') {
            drawResistor(k, s.x - 34, s.y, s.x + 34, s.y, col, T);
            D.label(g, nmFull, s.x, s.y - out, { align: 'center', size: fs, bold: true, color: nmCol });
            tag(g, vTxt, s.x, s.y + 24, { align: 'center', size: fs, bold: true, mono: true, color: col }, T);
            sign(g, s.x - 33, s.y + 13, '+', T, fs);
            sign(g, s.x + 33, s.y + 13, '−', T, fs);
          } else if (s.side === 'right') {
            drawResistor(k, s.x, s.y - 34, s.x, s.y + 34, col, T);
            D.label(g, nmTxt, s.x + 16, s.y - 9, { size: fs, bold: true, color: col });
            D.label(g, val, s.x + 16, s.y + 9, { size: fs - 1, color: T.muted, mono: true });
            tag(g, vTxt, s.x - (flt === 's' ? 25 : 16), s.y, { align: 'right', size: fs, bold: true, mono: true, color: col }, T);
            sign(g, s.x - 13, s.y - 31, '+', T, fs);
            sign(g, s.x - 13, s.y + 31, '−', T, fs);
          } else {
            drawResistor(k, s.x + 34, s.y, s.x - 34, s.y, col, T);
            D.label(g, nmFull, s.x, s.y + out, { align: 'center', size: fs, bold: true, color: nmCol });
            tag(g, vTxt, s.x, s.y - 24, { align: 'center', size: fs, bold: true, mono: true, color: col }, T);
            sign(g, s.x + 33, s.y - 13, '+', T, fs);
            sign(g, s.x - 33, s.y - 13, '−', T, fs);
          }
        });
        // the one current
        const cx = (xL + xR) / 2;
        const cy = n === 4 ? yM - 6 : yM;
        D.label(g, 'I = ' + eng(sol.IT, 'A'), cx, cy - 8, { align: 'center', size: fs + 2, bold: true, mono: true });
        D.label(g, sol.IT > 0 ? 'the same in every part' : 'no current — the loop is broken', cx, cy + 12, { align: 'center', size: fs - 1, color: sol.IT > 0 ? T.muted : T.bad });
      }

      function drawParallel(r, fs, T) {
        const cols = resColors(T);
        const xL = r.x + Math.max(58, r.w * 0.13, 28 + 6 * fs * 0.62);
        const xR = r.x + r.w - Math.max(56, r.w * 0.12);
        const yT = r.y + Math.max(40, r.h * 0.15), yB = r.y + r.h - Math.max(34, r.h * 0.12);
        const yM = (yT + yB) / 2;
        const xb = [];
        for (let k = 0; k < n; k++) xb.push(xL + ((xR - xL) * (k + 1)) / n);
        // segments: [pts, current]
        const tail = (k) => sol.I.slice(k).reduce((a, b) => a + b, 0);
        const segs = [];
        segs.push([[[xb[0], yB], [xL, yB], [xL, yT], [xb[0], yT]], sol.IT]);
        for (let k = 1; k < n; k++) {
          segs.push([[[xb[k - 1], yT], [xb[k], yT]], tail(k)]);
          segs.push([[[xb[k], yB], [xb[k - 1], yB]], tail(k)]);
        }
        for (let k = 0; k < n; k++) segs.push([[[xb[k], yT], [xb[k], yB]], sol.I[k]]);
        while (phSeg.length < segs.length) phSeg.push(0);
        // a fuse protects the supply lead; a short across the branches blows it, and the lead is then broken there
        const fx = (xL + xb[0]) / 2;
        const fh = Math.max(10, Math.min(17, (xb[0] - xL) / 2 - 14));
        segs.forEach(([pts], i) => {
          if (i > 0 || !sol.blown) return D.wire(g, pts);
          D.wire(g, [[xb[0], yB], [xL, yB], [xL, yT], [fx - fh, yT]]);
          D.wire(g, [[fx + fh, yT], [xb[0], yT]]);
        });
        segs.forEach(([pts, I], i) => I > 1e-12 && D.flow(g, pts, phSeg[i], { spacing: 24, r: 3.4 }));
        layoutSegs = segs;
        drawFuse(fx, yT, fh, sol.blown, T);
        D.label(g, 'fuse', fx, yT - 16, { align: 'center', size: fs - 2, bold: sol.blown, color: sol.blown ? T.bad : T.muted });
        // junction dots
        for (let k = 0; k < n - 1; k++) {
          D.dot(g, xb[k], yT, 4.5);
          D.dot(g, xb[k], yB, 4.5);
        }
        // battery
        knock(g, xL, yM, 42, 24, T);
        D.battery(g, xL, yM - 14, xL, yM + 14, { volts: Vs, i: -sol.IT });
        D.label(g, 'V_S', xL - 22, yM - 9, { align: 'right', size: fs + 1, bold: true });
        D.label(g, eng(Vs, 'V'), xL - 22, yM + 9, { align: 'right', size: fs, mono: true, color: T.muted });
        tag(g, 'I_T', xL + 9, yT + 22, { size: fs, bold: true }, T);
        tag(g, eng(sol.IT, 'A'), xL + 9, yT + 40, { size: fs - 1, mono: true, color: T.ink }, T);
        // node A
        g.save();
        g.strokeStyle = T.warn;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(xb[0], yT, 9, 0, Math.PI * 2);
        g.stroke();
        g.restore();
        D.label(g, 'A', xb[0], yT - 18, { align: 'center', size: fs, bold: true, color: T.warn });
        for (let k = 0; k < n; k++) {
          const col = cols[k];
          drawResistor(k, xb[k], yM - 34, xb[k], yM + 34, col, T);
          const tight = (xR - xL) / n < 70;
          D.label(g, 'R_' + (k + 1), xb[k] + (tight ? 11 : 14), yM - 9, { size: fs, bold: true, color: col });
          D.label(g, tight ? U.ohm(R[k]).replace(' ', '') : U.ohm(R[k]), xb[k] + (tight ? 11 : 14), yM + 9, { size: fs - (tight ? 2 : 1), mono: true, color: T.muted });
          tag(g, eng(sol.I[k], 'A'), xb[k] + 7, yT + 20, { size: fs - 1, mono: true, bold: true, color: col }, T);
          tag(g, eng(sol.V[k], 'V'), xb[k] + 7, yB - 18, { size: fs - 1, mono: true, color: col }, T);
          sign(g, xb[k] - 12, yM - 31, '+', T, fs);
          sign(g, xb[k] - 12, yM + 31, '−', T, fs);
        }
        if (sol.blown) {
          const bx = (xL + xR) / 2;
          tag(g, 'FUSE BLOWN — short across the supply', bx, r.y + 14, { align: 'center', size: fs + 1, bold: true, color: T.bad }, T);
        }
      }
      let layoutSegs = [];

      function drawPanel(L, T) {
        const p = L.pan;
        const fs = L.fs;
        panel(g, p, T);
        const cols = resColors(T);
        const series = mode === 'series';
        const unit = series ? 'V' : 'A';
        const srcV = series ? Vs : sol.IT;
        const parts = (series ? sol.V : sol.I).map((v, k) => ({ v, color: cols[k], name: 'R_' + (k + 1), inside: eng(v, unit, 2) }));
        const sum = parts.reduce((a, q) => a + q.v, 0);
        const full = Math.max(srcV, sum, 1e-12);
        const title = series ? 'KVL: the drops add up to the source' : 'KCL at node A: branch currents add up';
        const symS = series ? 'V_S' : 'I_T';
        const symSum = series ? 'ΣV' : 'ΣI';
        const ok = Math.abs(sum - srcV) <= 1e-9 + 1e-6 * Math.abs(srcV);
        const sumUnitTxt = eng(sum, unit, 3);
        // unify the prefix in the equation line
        const pf = full > 1.5e-12 ? eng(full, unit).split(' ')[1] || unit : unit;
        const scale = { V: 1, mV: 1e-3, µV: 1e-6, nV: 1e-9, pV: 1e-12, kV: 1e3, A: 1, mA: 1e-3, µA: 1e-6, nA: 1e-9, pA: 1e-12 }[pf] || 1;
        const eqTerms = parts.map((q) => (q.v / scale).toPrecision(3)).join(' + ');
        if (L.wide) {
          D.label(g, title, p.x + 12, p.y + 18, { size: fs - 0.5, bold: true, color: T.ink });
          const top = p.y + 50, bot = p.y + p.h - 104;
          const bw = Math.min(54, p.w * 0.2);
          const b1 = { x: p.x + 22, y: top, w: bw, h: bot - top };
          const b2 = { x: p.x + 22 + bw + 22, y: top, w: bw, h: bot - top };
          const hS = (srcV / full) * b1.h;
          // source bar
          stackBar(g, b1, [{ v: srcV, color: series ? T.pos : T.ink, inside: '' }], full, 'v', T, fs - 1);
          stackBar(g, b2, parts.map((q) => Object.assign(q, { inside: q.name.replace('_', '') })), full, 'v', T, fs - 1);
          D.label(g, symS, b1.x + bw / 2, bot + 14, { align: 'center', size: fs, bold: true });
          D.label(g, symSum, b2.x + bw / 2, bot + 14, { align: 'center', size: fs, bold: true });
          D.label(g, eng(srcV, unit), b1.x + bw / 2, b1.y + b1.h - hS - 10, { align: 'center', size: fs - 1, mono: true, bold: true });
          // legend with leader lines
          const lx = b2.x + bw + 12;
          const n2 = parts.length;
          parts.forEach((q, k) => {
            const ty = top + 12 + (k * (bot - top - 24)) / Math.max(1, n2 - 1);
            const [, cy] = q._c;
            g.save();
            g.strokeStyle = alpha(q.color, 0.7);
            g.lineWidth = 1;
            g.beginPath();
            g.moveTo(b2.x + bw + 2, cy);
            g.lineTo(lx - 2, ty);
            g.stroke();
            g.restore();
            D.label(g, q.name, lx, ty - 7, { size: fs - 1, bold: true, color: q.color });
            D.label(g, eng(q.v, unit), lx, ty + 8, { size: fs - 1, mono: true, color: T.ink });
          });
          const ey = p.y + p.h - 68;
          D.label(g, parts.map((q) => q.name).join(' + '), p.x + 12, ey, { size: fs - 1, color: T.muted });
          D.label(g, '= ' + eqTerms + ' ' + pf, p.x + 12, ey + 18, { size: fs - 1, mono: true });
          D.label(g, '= ' + sumUnitTxt, p.x + 12, ey + 36, { size: fs, mono: true, bold: true });
          D.label(g, sol.blown ? 'fuse blown — nothing flows' : ok ? '✓ equals ' + symS : '≠ ' + symS, p.x + 12, ey + 56, { size: fs - 0.5, bold: true, color: sol.blown ? T.bad : ok ? T.good : T.bad });
        } else {
          D.label(g, title, p.x + 10, p.y + 14, { size: fs - 0.5, bold: true });
          const lw = 34;
          const bx = p.x + 10 + lw, bwid = p.w - lw - 20;
          const bh = Math.min(24, (p.h - 64) / 2);
          const r1 = { x: bx, y: p.y + 28, w: bwid, h: bh };
          const r2 = { x: bx, y: p.y + 28 + bh + 8, w: bwid, h: bh };
          stackBar(g, r1, [{ v: srcV, color: series ? T.pos : T.ink, inside: eng(srcV, unit) }], full, 'h', T, fs - 1);
          stackBar(g, r2, parts, full, 'h', T, fs - 1.5);
          D.label(g, symS, p.x + 10, r1.y + bh / 2, { size: fs, bold: true });
          D.label(g, symSum, p.x + 10, r2.y + bh / 2, { size: fs, bold: true });
          const ey = r2.y + bh + 16;
          D.label(g, eqTerms + ' ' + pf + ' = ' + sumUnitTxt, p.x + 10, ey, { size: fs - 1, mono: true });
          D.label(g, sol.blown ? 'fuse blown' : ok ? '✓ = ' + symS : '≠ ' + symS, p.x + p.w - 10, ey, { align: 'right', size: fs - 0.5, bold: true, color: sol.blown ? T.bad : ok ? T.good : T.bad });
        }
      }

      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        c.clear();
        const L = layout(c.W, c.H);
        if (mode === 'series') drawSeries(L.circ, L.fs, T);
        else drawParallel(L.circ, L.fs, T);
        drawPanel(L, T);
        // advance the flow
        if (mode === 'series') phLoop += dt * speedFor(sol.IT);
        else {
          const v0 = speedFor(sol.IT);
          layoutSegs.forEach(([, I], i) => (phSeg[i] += dt * (sol.IT > 0 ? (v0 * I) / sol.IT : 0)));
        }
      });
      ctx.playbar(loop, { reset: () => { phLoop = 0; phSeg = []; } });
      ctx.onSettings(() => { lastNote = ''; writeNote(); });
      update();

      return {
        state,
        set(p) {
          if (p.mode) { mode = p.mode === 'parallel' ? 'parallel' : 'series'; segMode.set(mode); }
          if (p.n) { n = clamp(Math.round(p.n), 2, 4); segN.set(n); }
          if (p.R) p.R.forEach((v, k) => { if (k < 4 && v) R[k] = rSl[k].setValue(v); });
          for (let k = 0; k < 4; k++) if (p['R' + (k + 1)]) R[k] = rSl[k].setValue(p['R' + (k + 1)]);
          if (p.R && p.R.length && !p.n && p.R.length >= 2 && p.R.length <= 4) { n = p.R.length; segN.set(n); }
          if (p.Vs != null) { Vs = clamp(p.Vs, 0, 24); vsSl.set(Vs); }
          if (p.fault) fault = p.fault;
          buildFaults();
          update();
        },
      };
    },
  });

  /* =========================================================== 2. voltage divider */
  EL.sim('voltage-divider', {
    title: 'Voltage divider and loading',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'dc-circuits',
    description: 'A two-resistor (or potentiometer) voltage divider with a switchable load. The potential bar shows the output level falling when a load is connected — the loading effect.',
    howto:
      '* The **potential bar** on the side is a height scale: ground is the floor, $V_{in}$ is the top. The water level is $V_{out}$.\n' +
      '* Switch the **load** on and watch the level sag below the dashed *no-load* line. Make $R_L$ much larger than $R_2$ and the sag almost disappears.\n' +
      '* **Potentiometer** mode replaces $R_1$ and $R_2$ with one resistor and a sliding wiper: the part of the track above the wiper acts as $R_1$, the part below it as $R_2$, and the two always add up to the full value.\n' +
      '* The marks on the wires move at a speed proportional to the current: with a load, the current from $R_1$ splits between $R_2$ and $R_L$.',
    defaults: { Vin: 10, R1: 10000, R2: 10000, RL: 10000, loaded: false, mode: 'fixed', Rpot: 10000, wiper: 0.5 },
    create(root, params, ctx) {
      const c = rcanvas(ctx, { wideMin: 360, narrowMin: 470, maxHeight: 470 });
      const g = c.g;
      let Vin = params.Vin;
      let R1 = params.R1, R2 = params.R2, RL = params.RL;
      let loaded = !!params.loaded;
      let mode = params.mode === 'pot' ? 'pot' : 'fixed';
      let Rpot = params.Rpot, wiper = params.wiper;
      let s = null;
      const ph = [0, 0, 0];
      let lastNote = '', lastOther = '';

      const par = (a, b) => (a * b) / (a + b);
      function solve() {
        // in a potentiometer the track above the wiper is R1 and the track below it R2; either is 0 Ω at an end
        const r1 = mode === 'pot' ? (1 - wiper) * Rpot : R1;
        const r2 = mode === 'pot' ? wiper * Rpot : R2;
        const out = (bottom) => (r1 + bottom > 0 ? (Vin * bottom) / (r1 + bottom) : 0);
        const Vun = out(r2);
        const Vld = out(par(r2, RL));
        const Vout = loaded ? Vld : Vun;
        const IL = loaded ? Vout / RL : 0;
        // a 0 Ω part has no V/R: its current is what the other parts leave (KCL at the wiper)
        const I1 = r1 > 0 ? (Vin - Vout) / r1 : (r2 > 0 ? Vout / r2 : 0) + IL;
        const I2 = r2 > 0 ? Vout / r2 : I1 - IL;
        s = { r1, r2, Vun, Vout, Vld, I1, I2, IL, err: Vun > 0 ? (Vld - Vun) / Vun : 0 };
      }
      function state() {
        return {
          mode, Vin, R1: s.r1, R2: s.r2, RL, loaded, Vout: s.Vout, Vout_unloaded: s.Vun, Vout_loaded: s.Vld,
          I1: s.I1, I2: s.I2, IL: s.IL, error: s.err, wiper, Rpot, ratio: s.r2 / (s.r1 + s.r2),
        };
      }

      const segMode = ctx.segmented({ label: 'Divider', options: [['fixed', 'Two resistors'], ['pot', 'Potentiometer']], value: mode, onChange: (v) => { mode = v; update(); } });
      const vinSl = ctx.slider({ label: 'Input voltage', min: 0, max: 24, step: 0.5, value: Vin, unit: 'V', onInput: (v) => { Vin = v; update(); } });
      const r1Sl = eSlider(ctx, { label: 'R1 (top)', html: 'R<sub>1</sub> (top)', min: 100, max: 1e6, value: R1, onInput: (v) => { R1 = v; update(); } });
      const r2Sl = eSlider(ctx, { label: 'R2 (bottom)', html: 'R<sub>2</sub> (bottom)', min: 100, max: 1e6, value: R2, onInput: (v) => { R2 = v; update(); } });
      const rpSl = eSlider(ctx, { label: 'Potentiometer', min: 1000, max: 1e6, value: Rpot, onInput: (v) => { Rpot = v; update(); } });
      const wSl = ctx.slider({ label: 'Wiper position', min: 0, max: 100, step: 1, value: wiper * 100, fmt: (v) => Math.round(v) + ' %', onInput: (v) => { wiper = v / 100; update(); } });
      const ldTg = ctx.toggle({ label: 'Connect load R_L', value: loaded, onChange: (v) => { loaded = v; update(); } });
      ldTg.querySelector('.ctl-label').innerHTML = 'Connect load R<sub>L</sub>';
      const rlSl = eSlider(ctx, { label: 'Load RL', html: 'Load R<sub>L</sub>', min: 100, max: 1e6, value: RL, onInput: (v) => { RL = v; update(); } });
      R1 = r1Sl.snap(R1); R2 = r2Sl.snap(R2); RL = rlSl.snap(RL); Rpot = rpSl.snap(Rpot);

      const roUn = ctx.readout('V_out, no load');
      const roLd = ctx.readout('V_out, loaded');
      const roEr = ctx.readout('Loading error');
      const roI = ctx.readout('Current from source');
      roUn.querySelector('span').innerHTML = 'V<sub>out</sub>, no load';
      roLd.querySelector('span').innerHTML = 'V<sub>out</sub> with R<sub>L</sub>';

      /** The note for the circuit as it is, with the load switch closed (ld) or open. */
      function noteText(ld) {
        const f = ctx.fmt;
        const pot = mode === 'pot';
        let md;
        if (!(Vin > 0)) {
          md = '**The input is at 0 V**, so there is nothing to divide: every point of the circuit sits at 0 V. Turn the input voltage up.';
        } else if (pot && s.r2 === 0) {
          md = '**Wiper at the bottom:** the output is joined straight to ground, so $V_{out}$ = **0 V**' + (ld ? ' with or without the load' : '') + '. The whole input is dropped across the track above the wiper.';
        } else if (pot && s.r1 === 0) {
          md = '**Wiper at the top:** the output is joined straight to the input, so $V_{out}$ = **' + f(Vin, 'V') + '**' + (ld ? ', and the load cannot pull it down' : '') + '. The whole track now lies below the wiper.';
        } else if (!ld) {
          md = '**No load:** the same current flows through both ' + (pot ? 'parts of the track' : 'resistors') + ', so the input divides in proportion to resistance. ' +
            (pot ? 'The wiper is ' + Math.round(wiper * 100) + ' % of the way up: the track below it is $R_2$ = ' + ohm(s.r2) + ' and the track above it is $R_1$ = ' + ohm(s.r1) + '. ' : '') +
            '$V_{out} = V_{in}\\,R_2/(R_1+R_2)$ = **' + f(s.Vun, 'V') + '**.';
        } else {
          const e = Math.abs(s.err * 100);
          md = '**Loaded:** $R_L$ sits in parallel with ' + (pot ? 'the track below the wiper ($R_2$ = ' + ohm(s.r2) + ')' : '$R_2$') + ', making the bottom of the divider ' + ohm(par(s.r2, RL)) + '. The output sags from ' + f(s.Vun, 'V') + ' to **' + f(s.Vld, 'V') + '** (' + (e < 0.05 ? 'less than 0.1' : e.toFixed(1)) + ' % low). ';
          // the sag is set by R1 ∥ R2 against RL; RL >= 10 R2 is the rule of thumb that always keeps it under 9.1 %
          if (RL >= 10 * s.r2) md += 'Because $R_L \\ge 10\\,R_2$, the divider is *stiff* — the error is small.';
          else if (e < 5) md += 'Here $R_L$ is less than $10\\,R_2$, yet the sag is small: what the load really works against is $R_1 \\parallel R_2$ = ' + ohm(par(s.r1, s.r2)) + ', the resistance the divider shows at its output. $R_L \\ge 10\\,R_2$ is the safe shortcut, because $R_1 \\parallel R_2$ is never more than $R_2$.';
          else md += 'Here $R_L$ is less than $10\\,R_2$, so the divider is ' + (e >= 25 ? 'badly' : 'noticeably') + ' loaded. Aim for $R_L \\ge 10\\,R_2$.';
        }
        return md;
      }
      function writeNote() {
        // room is kept for the text of the switch's other position too, so that a click on the switch
        // (or on Connect load) never moves the controls under the note
        const md = noteText(loaded), other = noteText(!loaded);
        if (md !== lastNote || other !== lastOther) {
          lastNote = md;
          lastOther = other;
          ctx.note(md, [other]);
        }
      }

      function update() {
        const pot = mode === 'pot';
        r1Sl.style.display = pot ? 'none' : '';
        r2Sl.style.display = pot ? 'none' : '';
        rpSl.style.display = pot ? '' : 'none';
        wSl.style.display = pot ? '' : 'none';
        rlSl.style.opacity = loaded ? '' : '0.55';
        solve();
        roUn.set(ctx.fmt(s.Vun, 'V'));
        roLd.set(loaded ? ctx.fmt(s.Vld, 'V') : '— (load off)');
        roEr.set(loaded ? (s.err * 100).toFixed(1).replace('-', '−') + ' %' : '—');
        roI.set(ctx.fmt(s.I1, 'A'));
        writeNote();
        ctx.emit(state());
        if (!loop.running) loop.redraw();
      }

      function layout(W, H) {
        const wide = W >= 620;
        if (wide) {
          const cw = Math.round(W * 0.66);
          return { wide, fs: 13, circ: { x: 4, y: 4, w: cw - 4, h: H - 8 }, pan: { x: cw + 4, y: 12, w: W - cw - 16, h: H - 24 } };
        }
        const ch = Math.round(H * 0.7);
        return { wide, fs: W < 420 ? 11 : 12, circ: { x: 4, y: 4, w: W - 8, h: ch - 4 }, pan: { x: 8, y: ch + 2, w: W - 16, h: H - ch - 10 } };
      }

      /* The track is recorded for the multimeter as two resistors, which the part editor leaves alone (their
       * values follow the wiper). So that the potentiometer can be changed like the other parts in real mode,
       * a double-click on the track opens the editor for the whole part, R_pot, which finds the Potentiometer
       * slider by its value. The editor is given this part only for the length of that call: the meter never
       * sees a third resistor. Same record as the kit keeps for a part, in device pixels. */
      let potHit = null;
      function trackHit(x, y0, y1) {
        const M = g.getTransform();
        const at = (px, py) => [M.a * px + M.c * py + M.e, M.b * px + M.d * py + M.f];
        const sc = Math.hypot(M.c, M.d) || 1;
        const mid = at(x, (y0 + y1) / 2);
        return {
          kind: 'resistor', edit: true, cx: mid[0], cy: mid[1], ux: M.c / sc, uy: M.d / sc, half: ((y1 - y0) / 2) * sc, across: 14 * sc, scale: sc,
          label: 'R_{pot}', ohms: Rpot, a: at(x, y0), b: at(x, y1),
        };
      }
      c.cv.addEventListener('dblclick', (e) => {
        const hits = c.cv.__elHits;
        if (!potHit || mode !== 'pot' || !hits || !EL.partEditor || EL.settings.get('parts') !== 'real') return;
        const mine = potHit;
        hits.push(mine);
        try {
          if (EL.partEditor.hitAt(c.cv, e.clientX, e.clientY) !== mine) return; // another part is nearer: the sim host opens it
          e.preventDefault();
          e.stopPropagation();
          EL.partEditor.open(mine, ctx.root);
        } finally {
          hits.splice(hits.indexOf(mine), 1);
        }
      });

      function drawCircuit(r, fs, T) {
        const col1 = T.analog, col2 = T.accent, colL = T.field;
        const xS = r.x + Math.max(58, r.w * 0.13, 28 + 6 * fs * 0.62);
        const xC = r.x + r.w * 0.4;
        const xO = r.x + r.w * 0.58;
        const xL = r.x + r.w * 0.82;
        const yT = r.y + Math.max(48, r.h * 0.15);
        const yB = r.y + r.h - Math.max(42, r.h * 0.14);
        const yM = (yT + yB) / 2;
        const pot = mode === 'pot';
        // pot geometry
        const potLen = (yB - yT) * 0.62;
        const potTop = yM - potLen / 2, potBot = yM + potLen / 2;
        const yW = potBot - wiper * potLen;
        const xWa = xC + 30; // wiper arrow tail
        const yTap = pot ? yW : yM;
        // paths
        const pMain = [[xC, yB], [xS, yB], [xS, yT], [xC, yT], [xC, yTap]];
        const p2 = [[xC, yTap], [xC, yB]];
        const pL = pot
          ? [[xC, yW], [xWa, yW], [xWa, yM], [xL, yM], [xL, yB], [xC, yB]]
          : [[xC, yM], [xL, yM], [xL, yB], [xC, yB]];
        const outWire = pot ? [[xC + 10, yW], [xWa, yW], [xWa, yM], [xL - (loaded ? 0 : 0), yM]] : [[xC, yM], [xL, yM]];
        // underlay wires
        D.wire(g, pMain);
        D.wire(g, p2);
        D.wire(g, outWire.slice(0, outWire.length));
        if (loaded) D.wire(g, [[xL, yM], [xL, yB], [xC, yB]]);
        else D.wire(g, [[xL, yB], [xC, yB]]);
        // flows
        const v0 = speedFor(s.I1);
        const sp = (I) => (s.I1 > 0 ? (v0 * I) / s.I1 : 0);
        if (s.I1 > 1e-12) D.flow(g, pMain, ph[0], { spacing: 24, r: 3.4 });
        if (s.I2 > 1e-12) D.flow(g, p2, ph[1], { spacing: 24, r: 3.4 });
        if (loaded && s.IL > 1e-12) D.flow(g, pL, ph[2], { spacing: 24, r: 3.4 });
        speeds = [v0, sp(s.I2), sp(s.IL)];
        // source
        knock(g, xS, yM, 42, 24, T);
        D.battery(g, xS, yM - 14, xS, yM + 14, { volts: Vin, i: -s.I1 });
        D.label(g, 'V_{in}', xS - 22, yM - 9, { align: 'right', size: fs + 1, bold: true });
        D.label(g, eng(Vin, 'V'), xS - 22, yM + 9, { align: 'right', size: fs, mono: true, color: T.muted });
        // ground
        const gx = (xS + xC) / 2;
        D.dot(g, gx, yB, 3);
        D.ground(g, gx, yB + 9);
        // resistors
        if (!pot) {
          potHit = null;
          const c1 = (yT + yM) / 2, c2 = (yM + yB) / 2;
          knock(g, xC, c1, 24, 60, T);
          knock(g, xC, c2, 24, 60, T);
          D.resistor(g, xC, c1 - 33, xC, c1 + 33, { color: col1, len: 54, ohms: R1, v: Vin - s.Vout, i: s.I1 });
          D.resistor(g, xC, c2 - 33, xC, c2 + 33, { color: col2, len: 54, ohms: R2, v: s.Vout, i: s.I2 });
          D.label(g, 'R_1', xC - 15, c1 - 9, { align: 'right', size: fs, bold: true, color: col1 });
          D.label(g, U.ohm(R1), xC - 15, c1 + 9, { align: 'right', size: fs - 1, mono: true, color: T.muted });
          D.label(g, 'R_2', xC - 15, c2 - 9, { align: 'right', size: fs, bold: true, color: col2 });
          D.label(g, U.ohm(R2), xC - 15, c2 + 9, { align: 'right', size: fs - 1, mono: true, color: T.muted });
          tag(g, eng(Vin - s.Vout, 'V'), xC + 13, c1, { size: fs - 1, mono: true, bold: true, color: col1 }, T);
          tag(g, eng(s.Vout, 'V'), xC + 13, c2, { size: fs - 1, mono: true, bold: true, color: col2 }, T);
          sign(g, xC + 12, c1 - 30, '+', T, fs);
          sign(g, xC + 12, c1 + 30, '−', T, fs);
          sign(g, xC + 12, c2 - 30, '+', T, fs);
          sign(g, xC + 12, c2 + 30, '−', T, fs);
        } else {
          knock(g, xC, yM, 26, potLen + 6, T);
          // two-tone track: the part above the wiper is R1, the part below it R2. The track is painted here and
          // given to the multimeter as those two resistors, joined at the wiper, so that every reading on it
          // (volts across either part, amps through it, its ohms) is right with or without the load.
          const track = (y0, y1, col) => {
            g.save();
            g.beginPath();
            g.rect(xC - 14, y0, 28, y1 - y0);
            g.clip();
            g.translate(xC, potTop);
            g.rotate(Math.PI / 2);
            if (D.realParts(g)) D.paintResistor(g, potLen, { color: col, ohms: Rpot });
            else {
              g.strokeStyle = col;
              g.lineWidth = 2.5;
              g.lineJoin = 'round';
              g.lineCap = 'round';
              D.zigzag(g, potLen, 8);
              g.stroke();
            }
            g.restore();
          };
          track(potTop - 2, yW, col1);
          track(yW, potBot + 2, col2);
          D.meterPart(g, 'resistor', xC, potTop - 8, xC, yW, { ohms: s.r1, v: Vin - s.Vout, i: s.I1 });
          D.meterPart(g, 'resistor', xC, yW, xC, potBot + 8, { ohms: s.r2, v: s.Vout, i: s.I2 });
          potHit = D.realParts(g) ? trackHit(xC, potTop, potBot) : null;
          D.meterWire(g, [[xC, yW], [xC + 10, yW]]);
          D.wire(g, [[xC, yT], [xC, potTop - 8]]);
          D.wire(g, [[xC, potBot + 8], [xC, yB]]);
          D.arrow(g, xWa, yW, xC + 11, yW, { color: T.ink, width: 2.5, head: 10 });
          D.label(g, 'pot  ' + U.ohm(Rpot), xC + 13, potTop - 22, { size: fs, bold: true });
          // each part of the track carries its name and value, beside its middle
          const y1 = Math.max(potTop + 6, (potTop + yW) / 2), y2 = Math.min(potBot - 6, (yW + potBot) / 2);
          D.label(g, 'R_1', xC - 15, y1 - 9, { align: 'right', size: fs, bold: true, color: col1 });
          D.label(g, ohm(s.r1), xC - 15, y1 + 9, { align: 'right', size: fs - 1, mono: true, color: T.muted });
          D.label(g, 'R_2', xC - 15, y2 - 9, { align: 'right', size: fs, bold: true, color: col2 });
          D.label(g, ohm(s.r2), xC - 15, y2 + 9, { align: 'right', size: fs - 1, mono: true, color: T.muted });
          // the wiper position, kept off the output wire where that runs level with the wiper
          D.label(g, Math.round(wiper * 100) + ' %', xWa + 6, Math.abs(yW - yM) < 12 ? yM + 14 : yW, { size: fs - 1, mono: true, color: T.muted });
        }
        // output terminal + voltmeter
        D.dot(g, xC, yTap, 4.5);
        g.save();
        g.fillStyle = T.simBg;
        g.strokeStyle = T.wire;
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(xO, yM, 5, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();
        D.label(g, 'V_{out}', xO, yM - 18, { align: 'center', size: fs, bold: true });
        const roomy = r.w >= 480;
        if (roomy) {
          const meterY = (yM + yB) / 2 + 4;
          D.wire(g, [[xO, yM + 6], [xO, meterY - 16]], { color: T.muted, width: 1.5, dash: [4, 4], v: s.Vout });
          D.wire(g, [[xO, meterY + 16], [xO, yB]], { color: T.muted, width: 1.5, dash: [4, 4] });
          D.meterSymbol(g, xO, meterY, 'V', { r: 15, v: s.Vout, i: 0 });
        }
        // DMM display
        const lw = Math.min(150, r.w * 0.34), lh = 34;
        D.lcd(g, r.x + r.w - lw - 8, r.y + 8, lw, lh, s.Vout.toFixed(Math.abs(s.Vout) < 10 ? 3 : 2) + ' V', { caption: 'V_{out}', size: 18 });
        // load
        const sx = (xO + xL) / 2;
        knock(g, sx, yM, 44, 30, T);
        D.switch(g, sx - 22, yM, sx + 22, yM, { closed: loaded, i: s.IL, v: loaded ? 0 : s.Vout, toggle: () => ldTg.flip() });
        if (loaded) {
          const cl = (yM + yB) / 2;
          knock(g, xL, cl, 24, 60, T);
          D.resistor(g, xL, cl - 33, xL, cl + 33, { color: colL, len: 54, ohms: RL, v: s.Vout, i: s.IL });
          D.label(g, 'R_L', xL + 15, cl - 9, { size: fs, bold: true, color: colL });
          D.label(g, U.ohm(RL), xL + 15, cl + 9, { size: fs - 1, mono: true, color: T.muted });
          if (roomy) {
            tag(g, eng(s.IL, 'A'), xL + 7, yB - 14, { size: fs - 2, mono: true, color: colL }, T);
            tag(g, eng(s.I2, 'A'), xC + 7, yB - 14, { size: fs - 2, mono: true, color: col2 }, T);
          }
        } else {
          const cl = (yM + yB) / 2;
          g.save();
          g.globalAlpha = 0.35;
          D.wire(g, [[xL, yM], [xL, cl - 33]], { dash: [3, 4] });
          D.wire(g, [[xL, cl + 33], [xL, yB]], { dash: [3, 4] });
          D.resistor(g, xL, cl - 33, xL, cl + 33, { color: colL, len: 54, ohms: RL, v: 0, i: 0 });
          g.restore();
          D.label(g, 'R_L', xL + 15, cl - 9, { size: fs, bold: true, color: alpha(colL, 0.6) });
          D.label(g, 'off', xL + 15, cl + 9, { size: fs - 1, color: T.muted });
        }
        D.label(g, 'load', sx, yM - 20, { align: 'center', size: fs - 1, color: T.muted });
        if (roomy) tag(g, eng(s.I1, 'A'), xS + 9, yT + 20, { size: fs - 2, mono: true, color: T.ink }, T);
      }
      let speeds = [0, 0, 0];

      function drawBar(L, T) {
        const p = L.pan;
        const fs = L.fs;
        panel(g, p, T);
        const water = alpha(T.accent, T.dark ? 0.45 : 0.32);
        const upper = alpha(T.analog, T.dark ? 0.22 : 0.16);
        const Vmax = Math.max(Vin, 1e-9);
        if (L.wide) {
          D.label(g, 'Potential above ground', p.x + 12, p.y + 18, { size: fs - 0.5, bold: true });
          const top = p.y + 48, bot = p.y + p.h - 66;
          const bx = p.x + 50, bw = Math.min(64, p.w * 0.28);
          const Y = (v) => bot - (v / Vmax) * (bot - top);
          // scale
          for (let i = 0; i <= 4; i++) {
            const v = (Vmax * i) / 4;
            const y = Y(v);
            g.save();
            g.strokeStyle = T.grid;
            g.beginPath();
            g.moveTo(bx - 6, y + 0.5);
            g.lineTo(bx + bw + 6, y + 0.5);
            g.stroke();
            g.restore();
            D.label(g, Vin > 0 ? U.sig(v, 3) : '0', bx - 10, y, { align: 'right', size: fs - 2, mono: true, color: T.muted });
          }
          // tank
          g.save();
          g.fillStyle = upper;
          g.fillRect(bx, Y(Vmax), bw, Y(s.Vout) - Y(Vmax));
          g.fillStyle = water;
          g.fillRect(bx, Y(s.Vout), bw, bot - Y(s.Vout));
          g.strokeStyle = T.accent;
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(bx, Y(s.Vout));
          g.lineTo(bx + bw, Y(s.Vout));
          g.stroke();
          g.strokeStyle = T.wire;
          g.lineWidth = 2;
          g.strokeRect(bx, top, bw, bot - top);
          g.restore();
          if (Y(s.Vout) - Y(Vmax) > 20) D.label(g, 'R_1 drop', bx + bw / 2, (Y(Vmax) + Y(s.Vout)) / 2, { align: 'center', size: fs - 2, color: T.analog, bold: true });
          if (bot - Y(s.Vout) > 20) D.label(g, 'V_{out}', bx + bw / 2, (Y(s.Vout) + bot) / 2, { align: 'center', size: fs - 1, bold: true, color: T.accent });
          // markers
          const tx = bx + bw + 10;
          D.label(g, 'V_{in} ' + eng(Vin, 'V'), bx + bw, top - 14, { align: 'right', size: fs - 1, mono: true });
          if (loaded && Math.abs(s.Vun - s.Vld) > Vmax * 0.004) {
            g.save();
            g.strokeStyle = T.ink;
            g.setLineDash([5, 4]);
            g.lineWidth = 1.5;
            g.beginPath();
            g.moveTo(bx - 4, Y(s.Vun));
            g.lineTo(bx + bw + 4, Y(s.Vun));
            g.stroke();
            g.restore();
            const yu = Y(s.Vun), yl = Y(s.Vld);
            const sep = Math.max(0, 30 - (yl - yu));
            // the two label pairs stay beside the tank, even with the levels at its very top or bottom
            const sh = Math.max(0, top + 12 - (yu - sep / 2)) - Math.max(0, yl + sep / 2 + 22 - bot);
            D.label(g, 'no load', tx, yu - 8 - sep / 2 + sh, { size: fs - 2, color: T.muted });
            D.label(g, eng(s.Vun, 'V'), tx, yu + 6 - sep / 2 + sh, { size: fs - 1, mono: true });
            D.label(g, 'loaded', tx, yl + 2 + sep / 2 + sh, { size: fs - 2, color: T.bad });
            D.label(g, eng(s.Vld, 'V'), tx, yl + 16 + sep / 2 + sh, { size: fs - 1, mono: true, bold: true, color: T.bad });
            if (yl - yu > 14) D.arrow(g, bx + bw / 2, yu + 2, bx + bw / 2, yl - 2, { color: T.bad, width: 2, head: 8 });
          } else {
            D.label(g, 'V_{out} ' + eng(s.Vout, 'V'), tx, Y(s.Vout), { size: fs - 1, mono: true, bold: true, color: T.accent });
          }
          D.label(g, '0 V (ground)', bx + bw / 2, bot + 14, { align: 'center', size: fs - 2, color: T.muted });
          const ey = p.y + p.h - 32;
          D.label(g, 'V_{out} / V_{in} = ' + (Vin > 0 ? (s.Vout / Vin).toFixed(3) : '—'), p.x + 12, ey, { size: fs - 1, mono: true });
          D.label(g, loaded ? 'R_2 ∥ R_L = ' + U.ohm(par(s.r2, RL)) : 'R_2 / (R_1 + R_2) = ' + (s.r2 / (s.r1 + s.r2)).toFixed(3), p.x + 12, ey + 18, { size: fs - 1, mono: true, color: T.muted });
        } else {
          D.label(g, 'Potential: 0 V (ground) → V_{in}', p.x + 10, p.y + 14, { size: fs - 0.5, bold: true });
          const bx = p.x + 12, bw = p.w - 24, by = p.y + 30, bh = 26;
          const X = (v) => bx + (v / Vmax) * bw;
          g.save();
          g.fillStyle = upper;
          g.fillRect(X(s.Vout), by, bx + bw - X(s.Vout), bh);
          g.fillStyle = water;
          g.fillRect(bx, by, X(s.Vout) - bx, bh);
          g.strokeStyle = T.accent;
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(X(s.Vout), by);
          g.lineTo(X(s.Vout), by + bh);
          g.stroke();
          g.strokeStyle = T.wire;
          g.lineWidth = 1.5;
          g.strokeRect(bx, by, bw, bh);
          if (loaded) {
            g.strokeStyle = T.ink;
            g.setLineDash([4, 3]);
            g.beginPath();
            g.moveTo(X(s.Vun), by - 4);
            g.lineTo(X(s.Vun), by + bh + 4);
            g.stroke();
          }
          g.restore();
          D.label(g, '0', bx, by + bh + 11, { size: fs - 2, mono: true, color: T.muted });
          D.label(g, eng(Vin, 'V'), bx + bw, by + bh + 11, { align: 'right', size: fs - 2, mono: true, color: T.muted });
          const ty = by + bh + 30;
          if (loaded) D.label(g, 'no load ' + eng(s.Vun, 'V') + '  →  loaded ' + eng(s.Vld, 'V') + '  (' + (s.err * 100).toFixed(1).replace('-', '−') + ' %)', p.x + 10, ty, { size: fs - 1, mono: true, color: Math.abs(s.err) > 0.1 ? T.bad : T.ink });
          else D.label(g, 'V_{out} = ' + eng(s.Vout, 'V') + '   ratio ' + (s.r2 / (s.r1 + s.r2)).toFixed(3), p.x + 10, ty, { size: fs - 1, mono: true, color: T.accent });
        }
      }

      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        c.clear();
        const L = layout(c.W, c.H);
        drawCircuit(L.circ, L.fs, T);
        drawBar(L, T);
        for (let i = 0; i < 3; i++) ph[i] += dt * speeds[i];
      });
      ctx.playbar(loop, { reset: () => { ph[0] = ph[1] = ph[2] = 0; } });
      ctx.onSettings(() => { lastNote = lastOther = ''; writeNote(); });
      update();

      return {
        state,
        set(p) {
          if (p.mode) { mode = p.mode === 'pot' ? 'pot' : 'fixed'; segMode.set(mode); }
          if (p.Vin != null) { Vin = clamp(p.Vin, 0, 24); vinSl.set(Vin); }
          if (p.R1) R1 = r1Sl.setValue(p.R1);
          if (p.R2) R2 = r2Sl.setValue(p.R2);
          if (p.RL) RL = rlSl.setValue(p.RL);
          if (p.Rpot) Rpot = rpSl.setValue(p.Rpot);
          if (p.wiper != null) { wiper = clamp(p.wiper, 0, 1); wSl.set(wiper * 100); }
          if (p.loaded != null) { loaded = !!p.loaded; ldTg.input.checked = loaded; }
          update();
        },
      };
    },
  });

  /* =========================================================== 3. KVL loop walk */
  EL.sim('kvl-loop', {
    title: 'Walking the loops: KVL and KCL',
    kind: 'animation',
    category: 'analog',
    subcategory: 'dc-circuits',
    description: 'A marker walks around each loop of a two-source circuit while a potential “elevator” rises across the sources and falls across the resistors — and always comes back to where it started. Then the node view checks that current in equals current out.',
    howto:
      '* **Tour** walks the left loop, checks node A, walks the right loop and the outer loop. Pick one view to repeat it.\n' +
      '* The elevator shows the potential of the marker above ground (node B). The profile on its right is the same thing plotted against distance walked.\n' +
      '* Walking *with* the current through a resistor is a drop ($-IR$); walking *against* it is a rise ($+IR$). Crossing a source from − to + is a rise.\n' +
      '* Wire color shows potential: warm = high, cool = low. Wires that share a color are one node.\n' +
      '* Change $V_1$ and $V_2$. Make one source much weaker than the other (less than two-thirds of it) and the stronger one pushes current *backward* through the weaker one: $I_3$ turns negative when $V_2$ is the weak one, $I_1$ when $V_1$ is, and the signs in the walk change by themselves.',
    defaults: { V1: 12, V2: 9, R1: 1000, R2: 2000, R3: 1000, focus: 'tour' },
    create(root, params, ctx) {
      const c = rcanvas(ctx, { wideMin: 440, narrowMin: 540, maxHeight: 500, breakpoint: 640 });
      const g = c.g;
      let V1 = params.V1, V2 = params.V2;
      const R1 = params.R1, R2 = params.R2, R3 = params.R3;
      let focus = params.focus || 'tour';
      let sol = null;
      const ph = [0, 0, 0];
      // tour / walk state
      const TOUR = ['left', 'node', 'right', 'outer'];
      let stage = focus === 'tour' ? 'left' : focus;
      let walkD = 0;
      let hold = 0;
      let nodeT = 0;
      let lastNote = '';
      const WALK_SPEED = 85;

      function solve() {
        const VA = (V1 / R1 + V2 / R3) / (1 / R1 + 1 / R2 + 1 / R3);
        sol = { VA, I1: (V1 - VA) / R1, I2: VA / R2, I3: (V2 - VA) / R3 };
      }

      const segF = ctx.segmented({ label: 'Show', options: [['tour', 'Tour'], ['left', 'Left loop'], ['right', 'Right loop'], ['outer', 'Outer loop'], ['node', 'Node A']], value: focus, onChange: (v) => { focus = v; stage = v === 'tour' ? 'left' : v; walkD = 0; hold = 0; nodeT = 0; refresh(); } });
      const v1Sl = ctx.slider({ label: 'V1', min: 0, max: 20, step: 0.5, value: V1, unit: 'V', onInput: (v) => { V1 = v; refresh(); } });
      const v2Sl = ctx.slider({ label: 'V2', min: 0, max: 20, step: 0.5, value: V2, unit: 'V', onInput: (v) => { V2 = v; refresh(); } });
      v1Sl.querySelector('.ctl-label').innerHTML = 'Source V<sub>1</sub>';
      v2Sl.querySelector('.ctl-label').innerHTML = 'Source V<sub>2</sub>';
      const roA = ctx.readout('V_A');
      const ro1 = ctx.readout('I_1');
      const ro2 = ctx.readout('I_2');
      const ro3 = ctx.readout('I_3');
      roA.querySelector('span').innerHTML = 'Node A, V<sub>A</sub>';
      ro1.querySelector('span').innerHTML = 'I<sub>1</sub> (through R<sub>1</sub>, into A)';
      ro2.querySelector('span').innerHTML = 'I<sub>2</sub> (down through R<sub>2</sub>)';
      ro3.querySelector('span').innerHTML = 'I<sub>3</sub> (through R<sub>3</sub>, into A)';

      function refresh() {
        solve();
        roA.set(ctx.fmt(sol.VA, 'V'));
        ro1.set(ctx.fmt(sol.I1, 'A'));
        ro2.set(ctx.fmt(sol.I2, 'A'));
        ro3.set(ctx.fmt(sol.I3, 'A'));
        ctx.emit({ V1, V2, VA: sol.VA, I1: sol.I1, I2: sol.I2, I3: sol.I3, stage });
        if (!loop.running) loop.redraw();
      }

      function geo(r, fs) {
        // leave room beside each source for its name and value label ("12.0 V" in mono)
        const side = Math.max(30 + 6 * (fs || 13) * 0.62, r.w * 0.14);
        const xL = r.x + side, xR = r.x + r.w - side;
        const xM = (xL + xR) / 2;
        const yT = r.y + Math.max(46, r.h * 0.18), yB = r.y + r.h - Math.max(46, r.h * 0.17);
        return { xL, xM, xR, yT, yB, yM: (yT + yB) / 2 };
      }

      /** Build the walk for a loop as legs; each leg is a straight run with at most one element. */
      function makeWalk(which, G) {
        const { xL, xM, xR, yT, yB, yM } = G;
        const B = [xM, yB], A = [xM, yT];
        const src1 = { c: [xL, yM], hl: 9, dV: V1, name: 'V_1', kind: 'src' };
        const r1 = { c: [(xL + xM) / 2, yT], hl: 27, dV: -sol.I1 * R1, name: 'R_1', kind: 'R' };
        const r2dn = { c: [xM, yM], hl: 27, dV: -sol.I2 * R2, name: 'R_2', kind: 'R' };
        const r2up = { c: [xM, yM], hl: 27, dV: sol.I2 * R2, name: 'R_2', kind: 'R' };
        const r3 = { c: [(xM + xR) / 2, yT], hl: 27, dV: sol.I3 * R3, name: 'R_3', kind: 'R' };
        const src2 = { c: [xR, yM], hl: 9, dV: -V2, name: 'V_2', kind: 'src' };
        if (which === 'left') return { start: 0, startName: 'B', legs: [{ a: B, b: [xL, yB] }, { a: [xL, yB], b: [xL, yT], el: src1 }, { a: [xL, yT], b: A, el: r1 }, { a: A, b: B, el: r2dn }] };
        if (which === 'right') return { start: sol.VA, startName: 'A', legs: [{ a: A, b: [xR, yT], el: r3 }, { a: [xR, yT], b: [xR, yB], el: src2 }, { a: [xR, yB], b: B }, { a: B, b: A, el: r2up }] };
        return { start: 0, startName: 'B', legs: [{ a: B, b: [xL, yB] }, { a: [xL, yB], b: [xL, yT], el: src1 }, { a: [xL, yT], b: A, el: r1 }, { a: A, b: [xR, yT], el: r3 }, { a: [xR, yT], b: [xR, yB], el: src2 }, { a: [xR, yB], b: B }] };
      }
      /** Position, potential and finished elements at distance d along a walk. */
      function walkAt(w, d) {
        let V = w.start;
        let acc = 0;
        const done = [];
        let pos = w.legs[0].a;
        for (const leg of w.legs) {
          const L = Math.hypot(leg.b[0] - leg.a[0], leg.b[1] - leg.a[1]);
          const local = Math.max(0, Math.min(L, d - acc));
          const f = L ? local / L : 0;
          pos = [leg.a[0] + (leg.b[0] - leg.a[0]) * f, leg.a[1] + (leg.b[1] - leg.a[1]) * f];
          if (leg.el) {
            const dc = Math.hypot(leg.el.c[0] - leg.a[0], leg.el.c[1] - leg.a[1]);
            const ff = Math.max(0, Math.min(1, (local - (dc - leg.el.hl)) / (2 * leg.el.hl)));
            V += leg.el.dV * ff;
            if (ff >= 1) done.push(leg.el);
          }
          if (d - acc <= L) break;
          acc += L;
        }
        return { pos, V, done };
      }
      const walkLen = (w) => w.legs.reduce((a, l) => a + Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]), 0);

      function layout(W, H) {
        const wide = W >= 640;
        if (wide) {
          const cw = Math.round(W * (W < 860 ? 0.62 : 0.6));
          return { wide, fs: 13, circ: { x: 4, y: 4, w: cw - 4, h: H - 8 }, pan: { x: cw + 4, y: 10, w: W - cw - 14, h: H - 20 } };
        }
        const ch = Math.round(H * 0.52);
        return { wide, fs: W < 420 ? 11 : 12, circ: { x: 4, y: 2, w: W - 8, h: ch - 2 }, pan: { x: 6, y: ch + 2, w: W - 12, h: H - ch - 8 } };
      }

      function drawCircuit(G, fs, T, walk, wa, t) {
        const { xL, xM, xR, yT, yB, yM } = G;
        const Vmax = Math.max(V1, V2, sol.VA, 1e-9);
        const heat = (v) => mix(T.neg, T.pos, v / Vmax);
        // potential underlay of each node (wire runs)
        const nets = [
          [[[xL, yM + 12], [xL, yB], [xR, yB], [xR, yM + 12]], 0],
          [[[xL, yM - 12], [xL, yT], [(xL + xM) / 2 - 30, yT]], V1],
          [[[(xL + xM) / 2 + 30, yT], [(xM + xR) / 2 - 30, yT]], sol.VA],
          [[[xM, yT], [xM, yM - 30]], sol.VA],
          [[[xM, yM + 30], [xM, yB]], 0],
          [[[(xM + xR) / 2 + 30, yT], [xR, yT], [xR, yM - 12]], V2],
        ];
        nets.forEach(([pts, v]) => D.wire(g, pts, { color: alpha(heat(v), T.dark ? 0.45 : 0.3), width: 9, v }));
        // wires
        const pLeft = [[xM, yB], [xL, yB], [xL, yT], [xM, yT]];
        const pRight = [[xM, yB], [xR, yB], [xR, yT], [xM, yT]];
        const pMid = [[xM, yT], [xM, yB]];
        D.wire(g, pLeft);
        D.wire(g, pRight);
        D.wire(g, pMid);
        // walked path highlight
        if (walk) {
          const pts = [walk.legs[0].a];
          let acc = 0;
          for (const leg of walk.legs) {
            const L = Math.hypot(leg.b[0] - leg.a[0], leg.b[1] - leg.a[1]);
            if (wa.d - acc >= L) pts.push(leg.b);
            else {
              const f = Math.max(0, (wa.d - acc) / L);
              pts.push([leg.a[0] + (leg.b[0] - leg.a[0]) * f, leg.a[1] + (leg.b[1] - leg.a[1]) * f]);
              break;
            }
            acc += L;
          }
          D.wire(g, pts, { color: alpha(T.warn, 0.55), width: 7, overlay: true });
        }
        // flows (signed speeds)
        const v0 = speedFor(Math.max(Math.abs(sol.I1), Math.abs(sol.I2), Math.abs(sol.I3)));
        const Imax = Math.max(Math.abs(sol.I1), Math.abs(sol.I2), Math.abs(sol.I3), 1e-12);
        flowSpeeds = [(v0 * sol.I1) / Imax, (v0 * sol.I3) / Imax, (v0 * sol.I2) / Imax];
        if (Math.abs(sol.I1) > 1e-12) D.flow(g, pLeft, ph[0], { spacing: 26, r: 3.2 });
        if (Math.abs(sol.I3) > 1e-12) D.flow(g, pRight, ph[1], { spacing: 26, r: 3.2 });
        if (Math.abs(sol.I2) > 1e-12) D.flow(g, pMid, ph[2], { spacing: 26, r: 3.2 });
        // components
        knock(g, xL, yM, 42, 24, T);
        // I1 and I3 flow into node A through R1 and R3, I2 down through R2
        D.battery(g, xL, yM - 14, xL, yM + 14, { volts: V1, i: -sol.I1 });
        knock(g, xR, yM, 42, 24, T);
        D.battery(g, xR, yM - 14, xR, yM + 14, { volts: V2, i: -sol.I3 });
        const c1 = (xL + xM) / 2, c3 = (xM + xR) / 2;
        knock(g, c1, yT, 62, 24, T);
        knock(g, c3, yT, 62, 24, T);
        knock(g, xM, yM, 24, 62, T);
        D.resistor(g, c1 - 33, yT, c1 + 33, yT, { color: T.analog, len: 54, ohms: R1, v: V1 - sol.VA, i: sol.I1 });
        D.resistor(g, c3 - 33, yT, c3 + 33, yT, { color: T.field, len: 54, ohms: R3, v: sol.VA - V2, i: -sol.I3 });
        D.resistor(g, xM, yM - 33, xM, yM + 33, { color: T.accent, len: 54, ohms: R2, v: sol.VA, i: sol.I2 });
        D.dot(g, xM, yT, 4.5);
        D.dot(g, xM, yB, 4.5);
        D.ground(g, xM, yB + 12);
        D.wire(g, [[xM, yB], [xM, yB + 4]]);
        // labels
        D.label(g, 'V_1', xL - 22, yM - 9, { align: 'right', size: fs + 1, bold: true });
        D.label(g, eng(V1, 'V'), xL - 22, yM + 9, { align: 'right', size: fs, mono: true, color: T.muted });
        D.label(g, 'V_2', xR + 24, yM - 9, { size: fs + 1, bold: true });
        D.label(g, eng(V2, 'V'), xR + 24, yM + 9, { size: fs, mono: true, color: T.muted });
        D.label(g, 'R_1 ' + U.ohm(R1), c1, stage === 'node' ? yT + 22 : yT - 22, { align: 'center', size: fs, bold: true, color: T.analog });
        D.label(g, 'R_3 ' + U.ohm(R3), c3, stage === 'node' ? yT + 22 : yT - 22, { align: 'center', size: fs, bold: true, color: T.field });
        D.label(g, 'R_2', xM + 15, yM - 9, { size: fs, bold: true, color: T.accent });
        D.label(g, U.ohm(R2), xM + 15, yM + 9, { size: fs - 1, mono: true, color: T.muted });
        if (stage === 'node') D.label(g, 'A', xM, yT - 30, { align: 'center', size: fs + 1, bold: true, color: T.warn });
        else {
          D.label(g, 'A', xM, yT - 40, { align: 'center', size: fs + 1, bold: true, color: T.warn });
          D.label(g, eng(sol.VA, 'V'), xM, yT - 40 + fs + 3, { align: 'center', size: fs - 2, mono: true, color: T.muted });
        }
        D.label(g, 'B', xM - 16, yB + 14, { align: 'right', size: fs + 1, bold: true, color: T.warn });
        D.label(g, '0 V', xM + 16, yB + 14, { size: fs - 2, mono: true, color: T.muted });
        // drops on resistors (hidden in the node view to keep it clear)
        const dropTag = (txt, x, y, col, align) => tag(g, txt, x, y, { size: fs - 1, mono: true, bold: true, color: col, align: align || 'center' }, T);
        if (stage !== 'node') {
          dropTag(eng(Math.abs(sol.I1 * R1), 'V'), c1, yT + 20, T.analog);
          dropTag(eng(Math.abs(sol.I3 * R3), 'V'), c3, yT + 20, T.field);
          dropTag(eng(Math.abs(sol.I2 * R2), 'V'), xM - 14, yM, T.accent, 'right');
        }
        // node view: arrows of current at A
        if (stage === 'node') {
          const pulse = 0.5 + 0.5 * Math.sin(t * 5);
          g.save();
          g.strokeStyle = T.warn;
          g.lineWidth = 3;
          g.globalAlpha = 0.5 + 0.5 * pulse;
          g.beginPath();
          g.arc(xM, yT, 14 + 4 * pulse, 0, Math.PI * 2);
          g.stroke();
          g.restore();
          const arr = (x1, y1, x2, y2, I, name, lx, ly, align) => {
            const rev = I < 0;
            D.arrow(g, rev ? x2 : x1, rev ? y2 : y1, rev ? x1 : x2, rev ? y1 : y2, { color: T.warn, width: 3, head: 11 });
            tag(g, name + ' ' + eng(Math.abs(I), 'A'), lx, ly, { size: fs - 1, mono: true, bold: true, color: T.warn, align }, T);
          };
          const aw = Math.min(64, (xM - xL) * 0.55);
          const ah = Math.min(52, yM - yT - 34);
          arr(xM - aw - 14, yT - 13, xM - 14, yT - 13, sol.I1, 'I_1', xM - 22, yT - 29, 'right');
          arr(xM + aw + 14, yT - 13, xM + 14, yT - 13, sol.I3, 'I_3', xM + 22, yT - 29, 'left');
          arr(xM - 14, yT + 14, xM - 14, yT + 14 + ah, sol.I2, 'I_2', xM - 22, yT + 14 + ah * 0.6, 'right');
        }
        // marker
        if (walk) {
          const [px, py] = wa.pos;
          g.save();
          g.shadowColor = T.warn;
          g.shadowBlur = 14;
          g.fillStyle = T.warn;
          g.beginPath();
          g.arc(px, py, 8, 0, Math.PI * 2);
          g.fill();
          g.restore();
          g.save();
          g.strokeStyle = T.simBg;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(px, py, 8, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }
      }
      let flowSpeeds = [0, 0, 0];

      function drawPanel(L, T, walk, wa, total) {
        const p = L.pan;
        const fs = L.fs;
        panel(g, p, T);
        const titles = { left: 'Left loop — start at B (0 V)', right: 'Right loop — start at A', outer: 'Outer loop — start at B (0 V)', node: 'Node A — current in = current out' };
        D.label(g, titles[stage], p.x + 12, p.y + 16, { size: fs - 0.5, bold: true });
        if (stage === 'node') {
          const ins = [], outs = [];
          (sol.I1 >= 0 ? ins : outs).push(['I_1', Math.abs(sol.I1), T.analog]);
          (sol.I3 >= 0 ? ins : outs).push(['I_3', Math.abs(sol.I3), T.field]);
          (sol.I2 >= 0 ? outs : ins).push(['I_2', Math.abs(sol.I2), T.accent]);
          const tin = ins.reduce((a, x) => a + x[1], 0), tout = outs.reduce((a, x) => a + x[1], 0);
          const full = Math.max(tin, tout, 1e-12);
          const lw = 42;
          const bw = p.w - lw - 30;
          const bh = Math.min(L.wide ? 40 : 26, (p.h - 110) / 2);
          const r1 = { x: p.x + 12 + lw, y: p.y + 40, w: bw, h: bh };
          const r2 = { x: p.x + 12 + lw, y: p.y + 40 + bh + 14, w: bw, h: bh };
          stackBar(g, r1, ins.map(([nm, v, col]) => ({ v, color: col, inside: nm.replace('_', '') + ' ' + eng(v, 'A', 2) })), full, 'h', T, fs - 2);
          stackBar(g, r2, outs.map(([nm, v, col]) => ({ v, color: col, inside: nm.replace('_', '') + ' ' + eng(v, 'A', 2) })), full, 'h', T, fs - 2);
          D.label(g, 'in', p.x + 12, r1.y + bh / 2, { size: fs, bold: true });
          D.label(g, 'out', p.x + 12, r2.y + bh / 2, { size: fs, bold: true });
          const ey = r2.y + bh + 24;
          D.label(g, 'in: ' + ins.map((x) => x[0]).join(' + ') + ' = ' + eng(tin, 'A'), p.x + 12, ey, { size: fs - 1, mono: true });
          D.label(g, 'out: ' + outs.map((x) => x[0]).join(' + ') + ' = ' + eng(tout, 'A'), p.x + 12, ey + 18, { size: fs - 1, mono: true });
          D.label(g, '✓ Σ I_{in} = Σ I_{out}  (KCL)', p.x + 12, ey + 38, { size: fs - 0.5, bold: true, color: T.good });
          return;
        }
        // elevator + profile
        const top = p.y + 34;
        const eqH = L.wide ? 78 : 54;
        const bot = p.y + p.h - eqH;
        const Vmax = Math.max(V1, V2, sol.VA, 1) * 1.08;
        const Y = (v) => bot - (Math.max(0, v) / Vmax) * (bot - top);
        const sx = p.x + 44, sw = 22;
        // scale ticks
        const step = Vmax > 16 ? 5 : Vmax > 8 ? 2 : 1;
        for (let v = 0; v <= Vmax; v += step) {
          D.label(g, v + (v + step > Vmax ? ' V' : ''), sx - 8, Y(v), { align: 'right', size: fs - 2, mono: true, color: T.muted });
          g.save();
          g.strokeStyle = T.grid;
          g.beginPath();
          g.moveTo(sx, Y(v) + 0.5);
          g.lineTo(p.x + p.w - 10, Y(v) + 0.5);
          g.stroke();
          g.restore();
        }
        // shaft
        g.save();
        g.fillStyle = alpha(T.ink, 0.05);
        g.fillRect(sx, top, sw, bot - top);
        g.strokeStyle = T.line;
        g.strokeRect(sx + 0.5, top + 0.5, sw, bot - top);
        g.restore();
        // car
        const cy = Y(wa.V);
        g.save();
        g.fillStyle = T.warn;
        g.shadowColor = T.warn;
        g.shadowBlur = 8;
        D.roundRect(g, sx - 3, cy - 7, sw + 6, 14, 3);
        g.fill();
        g.restore();
        // profile
        const px0 = sx + sw + 14, px1 = p.x + p.w - 12;
        const PX = (d) => px0 + (d / total) * (px1 - px0);
        g.save();
        g.strokeStyle = alpha(T.muted, 0.5);
        g.setLineDash([3, 4]);
        g.lineWidth = 1.5;
        g.beginPath();
        for (let d = 0; d <= total; d += 3) {
          const v = walkAt(walk, d).V;
          d ? g.lineTo(PX(d), Y(v)) : g.moveTo(PX(d), Y(v));
        }
        g.stroke();
        g.setLineDash([]);
        g.strokeStyle = T.warn;
        g.lineWidth = 2.5;
        g.beginPath();
        for (let d = 0; d <= wa.d; d += 2) {
          const v = walkAt(walk, d).V;
          d ? g.lineTo(PX(d), Y(v)) : g.moveTo(PX(d), Y(v));
        }
        g.lineTo(PX(wa.d), Y(wa.V));
        g.stroke();
        g.restore();
        D.dot(g, PX(wa.d), Y(wa.V), 4, T.warn);
        // element names under the profile
        let acc = 0;
        walk.legs.forEach((leg) => {
          const Lg = Math.hypot(leg.b[0] - leg.a[0], leg.b[1] - leg.a[1]);
          if (leg.el) {
            const dc = acc + Math.hypot(leg.el.c[0] - leg.a[0], leg.el.c[1] - leg.a[1]);
            D.label(g, leg.el.name, PX(dc), bot + 11, { align: 'center', size: fs - 2, bold: true, color: leg.el.kind === 'src' ? T.ink : T.muted });
          }
          acc += Lg;
        });
        // value next to the car
        tag(g, eng(wa.V, 'V'), sx + sw + 6, Math.max(top + 8, cy - 14), { size: fs - 1, mono: true, bold: true, color: T.warn }, T);
        // equation chips
        let x = p.x + 12;
        let y = bot + (L.wide ? 34 : 28);
        const rowH = fs + 8;
        const chips = wa.done.map((el) => [(el.dV >= 0 ? '+' : '−') + Math.abs(el.dV).toFixed(2) + ' (' + el.name + ')', el.dV >= 0 ? T.good : T.bad]);
        if (wa.finished) {
          const sum = wa.done.reduce((a, el) => a + el.dV, 0);
          chips.push(['= ' + (Math.abs(sum) < 0.005 ? '0.00' : sum.toFixed(2)) + ' V ✓', T.good]);
        }
        if (!chips.length) chips.push(['rises and drops add up here…', T.muted]);
        g.save();
        g.font = (fs - 1) + 'px ' + T.mono;
        chips.forEach(([txt, col]) => {
          const w = g.measureText(txt).width + 10;
          if (x + w > p.x + p.w - 8) {
            x = p.x + 12;
            y += rowH;
          }
          D.label(g, txt, x, y, { size: fs - 1, mono: true, bold: true, color: col });
          x += w;
        });
        g.restore();
      }

      function stepStage() {
        if (focus !== 'tour') {
          walkD = 0;
          hold = 0;
          nodeT = 0;
          return;
        }
        const i = TOUR.indexOf(stage);
        stage = TOUR[(i + 1) % TOUR.length];
        walkD = 0;
        hold = 0;
        nodeT = 0;
      }

      function narrate(wa) {
        let md;
        const f = ctx.fmt;
        const a = (x) => f(Math.abs(x), 'A');
        // names arrive as 'R_1', 'V_2': typeset them
        const nm = wa.cur ? '$' + wa.cur.name + '$' : '';
        if (stage === 'node') {
          md = '**KCL at node A.** Charge cannot pile up at a junction, so whatever flows in must flow out. ' +
            (sol.I3 < 0 ? 'Here $I_3$ is negative: it really flows *out* of A, toward $V_2$. So $I_1 = I_2 + |I_3|$: ' + a(sol.I1) + ' flows in, and ' + a(sol.I2) + ' + ' + a(sol.I3) + ' flow out.'
              : sol.I1 < 0 ? 'Here $I_1$ is negative: it really flows *out* of A, toward $V_1$. So $I_3 = I_2 + |I_1|$: ' + a(sol.I3) + ' flows in, and ' + a(sol.I2) + ' + ' + a(sol.I1) + ' flow out.'
                : 'Here $I_1 + I_3 = I_2$: ' + a(sol.I1) + ' + ' + a(sol.I3) + ' flow in, and ' + a(sol.I2) + ' flows out.');
        } else if (wa.finished) {
          md = '**Back at the start — the potential is exactly where it began.** Every rise was paid back by drops, so the algebraic sum of the voltages around the loop is **zero**. That is Kirchhoff’s voltage law.';
        } else if (wa.cur && wa.cur.kind === 'src') {
          md = (wa.cur.dV >= 0 ? '**Crossing ' + nm + ' from − to +:** the source lifts the potential by ' + f(Math.abs(wa.cur.dV), 'V') + ' — a rise.' : '**Crossing ' + nm + ' from + to −:** walking “downhill” through the source loses ' + f(Math.abs(wa.cur.dV), 'V') + '.');
        } else if (wa.cur) {
          md = (wa.cur.dV <= 0 ? '**Through ' + nm + ' in the direction of the current:** the potential falls by $IR$ = ' + f(Math.abs(wa.cur.dV), 'V') + ' — a drop.' : '**Through ' + nm + ' against the current:** the potential *rises* by $IR$ = ' + f(Math.abs(wa.cur.dV), 'V') + '.');
        } else {
          md = '**Walking a wire:** an ideal wire has no resistance, so the potential stays the same along it. Only sources and resistors change it.';
        }
        if (md !== lastNote) {
          lastNote = md;
          ctx.note(md);
        }
      }

      const loop = ctx.loop((dt, t) => {
        const T = ctx.theme();
        c.clear();
        const L = layout(c.W, c.H);
        const G = geo(L.circ, L.fs);
        // advance the tour / walk
        if (stage === 'node') {
          nodeT += dt;
          if (nodeT > 6.5) stepStage();
        } else {
          const len0 = walkLen(makeWalk(stage, G));
          if (walkD >= len0) {
            hold += dt;
            if (hold > 2.6) stepStage();
          } else walkD = Math.min(len0, walkD + dt * WALK_SPEED);
        }
        let walk = null;
        let wa = { pos: [0, 0], V: 0, done: [], d: 0 };
        let total = 1;
        if (stage !== 'node') {
          walk = makeWalk(stage, G);
          total = walkLen(walk);
          const d = Math.min(walkD, total);
          const r = walkAt(walk, d);
          let cur = null;
          let acc = 0;
          for (const leg of walk.legs) {
            const Lg = Math.hypot(leg.b[0] - leg.a[0], leg.b[1] - leg.a[1]);
            if (leg.el) {
              const dc = acc + Math.hypot(leg.el.c[0] - leg.a[0], leg.el.c[1] - leg.a[1]);
              if (d > dc - leg.el.hl - 30 && d < dc + leg.el.hl + 25) cur = leg.el;
            }
            acc += Lg;
          }
          wa = { pos: r.pos, V: r.V, done: r.done, d, cur, finished: d >= total - 0.01 };
        }
        drawCircuit(G, L.fs, T, walk, wa, t);
        drawPanel(L, T, walk, wa, total);
        narrate(wa);
        for (let i = 0; i < 3; i++) ph[i] += dt * flowSpeeds[i];
      });
      ctx.playbar(loop, { reset: () => { stage = focus === 'tour' ? 'left' : focus; walkD = 0; hold = 0; nodeT = 0; } });
      ctx.onSettings(() => (lastNote = ''));
      refresh();
      return {
        state: () => ({ V1, V2, VA: sol.VA, I1: sol.I1, I2: sol.I2, I3: sol.I3, stage, focus }),
        set(p) {
          if (p.V1 != null) { V1 = p.V1; v1Sl.set(V1); }
          if (p.V2 != null) { V2 = p.V2; v2Sl.set(V2); }
          if (p.focus) { focus = p.focus; segF.set(focus); stage = focus === 'tour' ? 'left' : focus; walkD = 0; hold = 0; nodeT = 0; }
          refresh();
        },
      };
    },
  });
})();
