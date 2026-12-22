/* Sim: static-timing (bench of timing-closure-lab) — a timing report for five register-to-register
 * paths of a small design, a clock-period slider and a button that pipelines the worst path.
 *
 * Every path: launch flip-flop (t_cq) → cells (routing nets, LUTs, carry chain, DSP multiplier) → capture
 * flip-flop (t_su), with a clock skew (capture minus launch clock arrival).
 *   arrival  = t_cq + Σ cell delays
 *   required = T + skew − t_su                     setup slack = required − arrival
 *   hold slack = 0.6 · arrival − (t_h + skew)       (fast-corner delays are taken as 60 % of the slow ones)
 *   Fmax = 1 / (T − WNS)
 * "Pipeline the worst path" cuts the worst path at the cell boundary that minimizes the slower of the two
 * halves and inserts a register there (skew 0 to it); the function of that path gets one clock more latency.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const R = EL.regKit;
  const F = EL.fpgaKit;

  const TCQ = 0.4, TSU = 0.1, TH = 0.05, FAST = 0.6;
  const BASE = [
    { from: 'count', to: 'count', what: 'counter + 1', skew: 0.05, cells: [['net', 0.3], ['LUT', 0.3], ['carry ×8', 0.4], ['net', 0.3]] },
    { from: 'sample', to: 'acc', what: 'multiply–accumulate', skew: -0.1, cells: [['net', 0.6], ['DSP mult', 1.6], ['DSP out', 0.8], ['net', 0.5], ['LUT', 0.3], ['carry ×16', 0.8], ['net', 0.4]] },
    { from: 'state', to: 'load', what: 'state decoding', skew: 0.1, cells: [['net', 0.5], ['LUT', 0.3], ['net', 0.7], ['LUT', 0.3], ['net', 0.4]] },
    { from: 'acc', to: 'flag', what: 'compare with limit', skew: 0, cells: [['net', 0.5], ['LUT', 0.3], ['net', 0.6], ['LUT', 0.3], ['net', 0.6], ['LUT', 0.3], ['net', 0.4]] },
    { from: 'din', to: 'shift', what: 'shift register', skew: 0.15, cells: [['net', 0.8]] },
  ];
  const MAXPIPE = 4;
  const sum = (a) => a.reduce((s, c) => s + c[1], 0);
  const kindOf = (name) => (name === 'net' ? 'net' : /^LUT/.test(name) ? 'lut' : /^carry/.test(name) ? 'carry' : /^DSP/.test(name) ? 'dsp' : 'other');
  const minPeriod = (p) => TCQ + sum(p.cells) + TSU - p.skew;

  EL.sim('static-timing', {
    title: 'Static timing analysis and pipelining',
    kind: 'bench',
    category: 'digital',
    subcategory: 'hdl-fpga',
    description: 'A timing report for five register-to-register paths: arrival, required time and slack for every path, the worst path highlighted and $F_{max}$. Change the clock period, then insert pipeline registers on the worst path and watch $F_{max}$ rise while the latency grows.',
    howto:
      '* The **report** lists every path: data **arrival** time ($t_{cq}$ + logic + routing), **required** time ($T$ + skew − $t_{su}$) and the **setup slack** = required − arrival. Negative slack (red) is a timing failure. The **hold slack** uses the fastest delays. Skew is the capture clock’s arrival minus the launch clock’s, so a positive skew gives setup more time and hold less.\n' +
      '* **WNS** (worst negative slack) is the smallest slack in the report; **TNS** (total negative slack) is the sum of the slacks of all failing paths, a measure of how much work is left.\n' +
      '* Click a row to see that path as a time line: launch edge at 0, each LUT, carry chain, DSP and routing delay, then the capture edge.\n' +
      '* **Pipeline the worst path** splits it with a new register where the two halves come out most even. $F_{max} = 1/(T - \\text{WNS})$ is set by whichever path is now the slowest — and the pipelined function delivers its result one clock later.',
    defaults: { T: 5 },
    create(root, params, ctx) {
      let T = params.T || 5;
      let paths;
      let pipes = 0;
      let latency = {};
      let sel = null;
      let phase = 0;
      const say = K.narrator(ctx);
      const hits = R.hits();

      function reset() {
        paths = BASE.map((p) => ({ from: p.from, to: p.to, what: p.what, skew: p.skew, cells: p.cells.map((c) => c.slice()), base: p.from + '→' + p.to }));
        pipes = 0;
        latency = {};
        sel = null;
      }
      reset();

      function report() {
        const rows = paths.map((p) => {
          const arrival = TCQ + sum(p.cells);
          const required = T + p.skew - TSU;
          const slack = required - arrival;
          const hold = FAST * arrival - (TH + p.skew);
          const levels = p.cells.filter((c) => kindOf(c[0]) !== 'net').length;
          return { p, name: p.from + ' → ' + p.to, arrival: F.r2(arrival), required: F.r2(required), slack: F.r2(slack), hold: F.r2(hold), levels };
        });
        let worst = rows[0];
        rows.forEach((r) => r.slack < worst.slack && (worst = r));
        const wns = worst.slack;
        const tns = F.r2(rows.reduce((s, r) => s + Math.min(0, r.slack), 0));
        const minT = Math.max(...paths.map(minPeriod));
        return { rows, worst, wns, tns, minT: F.r2(minT), fmax: 1000 / minT, failing: rows.filter((r) => r.slack < -1e-9).length };
      }

      function pipeline() {
        if (pipes >= MAXPIPE) return false;
        const rep = report();
        const p = rep.worst.p;
        if (p.cells.length < 2) return false;
        let bestI = -1, bestV = Infinity;
        for (let i = 1; i < p.cells.length; i++) {
          const a = { cells: p.cells.slice(0, i), skew: 0 };
          const b = { cells: p.cells.slice(i), skew: p.skew };
          const v = Math.max(minPeriod(a), minPeriod(b));
          if (v < bestV - 1e-9) {
            bestV = v;
            bestI = i;
          }
        }
        if (bestI < 0) return false;
        pipes++;
        const k = paths.indexOf(p);
        const first = { from: p.from, to: '?', what: p.what, skew: 0, cells: p.cells.slice(0, bestI), base: p.base };
        const second = { from: '?', to: p.to, what: p.what, skew: p.skew, cells: p.cells.slice(bestI), base: p.base };
        paths.splice(k, 1, first, second);
        latency[p.base] = (latency[p.base] || 0) + 1;
        // name the pipeline registers of this function in order: acc_r1, acc_r2 … (the final register keeps its name)
        const chain = paths.filter((q) => q.base === p.base);
        const last = chain[chain.length - 1].to;
        chain.forEach((q, i) => {
          if (i > 0) q.from = last + '-r' + i;
          if (i < chain.length - 1) q.to = last + '-r' + (i + 1);
          q.what = BASE.find((b) => b.from + '→' + b.to === p.base).what + ' (stage ' + (i + 1) + ' of ' + chain.length + ')';
        });
        sel = null;
        return true;
      }

      /* ---------------------------------------------------------- drawing */
      const narrow = (w) => w < 640;
      const ROWH = 24;
      const heightFor = (w) => 46 + (paths ? paths.length : 5) * ROWH + (narrow(w) ? 236 : 200);
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;

      function drawTable(t, rep, nar) {
        const x0 = 8, w = c.W - 16;
        const cols = nar
          ? [['Path', 0.42, 'left'], ['Arrival', 0.19, 'right'], ['Required', 0.2, 'right'], ['Slack', 0.19, 'right']]
          : [['Path', 0.3, 'left'], ['What it does', 0.22, 'left'], ['Logic', 0.08, 'right'], ['Arrival', 0.1, 'right'], ['Required', 0.1, 'right'], ['Setup slack', 0.11, 'right'], ['Hold slack', 0.09, 'right']];
        const xs = [];
        let acc = x0 + 8;
        cols.forEach((cc) => {
          xs.push(acc);
          acc += cc[1] * (w - 16);
        });
        const colX = (i) => (cols[i][2] === 'right' ? xs[i] + cols[i][1] * (w - 16) - 8 : xs[i]);
        K.panel(g, x0, 6, w, 28 + ROWH * rep.rows.length + 6, { r: 8, fill: K.rgba(t.panel, t.dark ? 0.55 : 0.7) });
        cols.forEach((cc, i) => D.label(g, cc[0], colX(i), 20, { align: cc[2], size: 11, bold: true, color: t.muted }));
        const shown = sel != null && rep.rows[sel] ? sel : rep.rows.indexOf(rep.worst);
        rep.rows.forEach((r, k) => {
          const y = 34 + k * ROWH + ROWH / 2;
          const isW = r === rep.worst;
          const bad = r.slack < -1e-9;
          if (k === shown) {
            g.save();
            g.fillStyle = K.rgba(bad ? t.bad : t.accent, t.dark ? 0.2 : 0.1);
            D.roundRect(g, x0 + 3, y - ROWH / 2 + 1, w - 6, ROWH - 2, 5);
            g.fill();
            g.restore();
          }
          const cells = nar
            ? [r.name, r.arrival.toFixed(2), r.required.toFixed(2), (r.slack >= 0 ? '+' : '−') + Math.abs(r.slack).toFixed(2)]
            : [r.name, r.p.what, String(r.levels), r.arrival.toFixed(2), r.required.toFixed(2), (r.slack >= 0 ? '+' : '−') + Math.abs(r.slack).toFixed(2), (r.hold >= 0 ? '+' : '−') + Math.abs(r.hold).toFixed(2)];
          cells.forEach((txt, i) => {
            const isSlack = nar ? i === 3 : i === 5;
            const isHold = !nar && i === 6;
            let col = i === 0 ? t.ink : t.muted;
            if (isSlack) col = bad ? t.bad : t.good;
            if (isHold) col = r.hold < 0 ? t.bad : t.good;
            const lim = nar ? 15 : 28;
            const s = i <= 1 && txt.length > lim ? txt.slice(0, lim - 1) + '…' : txt;
            D.label(g, s, colX(i), y, { align: cols[i][2], size: nar ? 11 : 11.5, mono: i !== 1, bold: i === 0 || isSlack, color: col });
          });
          hits.add(x0, y - ROWH / 2, w, ROWH, () => {
            sel = k;
            loop.redraw();
          });
        });
        return 34 + ROWH * rep.rows.length + 12;
      }

      function drawPath(t, rep, y0, nar) {
        const shown = sel != null && rep.rows[sel] ? rep.rows[sel] : rep.worst;
        const p = shown.p;
        const x0 = nar ? 12 : 90, x1 = c.W - 16;
        const tEnd = Math.max(T + Math.max(0, p.skew), shown.arrival + TSU) + 0.4;
        const X = (tt) => x0 + (tt / tEnd) * (x1 - x0);
        const yb = y0 + (nar ? 52 : 44);
        D.label(g, 'Path ' + shown.name + (nar ? '' : ' — ' + p.what), 12, y0 + 12, { size: 12.5, bold: true });
        if (nar) D.label(g, p.what, 12, y0 + 30, { size: 11, color: t.muted });
        if (!nar) {
          D.label(g, 'data', 12, yb + 14, { size: 11, bold: true, color: t.muted });
          D.label(g, 'clock', 12, yb + 62, { size: 11, bold: true, color: t.muted });
        }
        // cells as a stacked bar
        const segs = [['t_{cq}', TCQ, 'cq']].concat(p.cells.map((cc) => [cc[0], cc[1], kindOf(cc[0])]));
        const colOf = (k) => ({ cq: t.muted, net: t.accent, lut: t.field, carry: t.good, dsp: t.warn }[k] || t.muted);
        let tt = 0;
        const bh = 26;
        segs.forEach(([name, d, k]) => {
          const xa = X(tt), xb = X(tt + d);
          g.save();
          g.fillStyle = K.rgba(colOf(k), t.dark ? 0.5 : 0.35);
          g.strokeStyle = colOf(k);
          g.lineWidth = 1.2;
          g.fillRect(xa, yb, xb - xa, bh);
          g.strokeRect(xa + 0.5, yb + 0.5, xb - xa - 1, bh - 1);
          g.restore();
          if (xb - xa > (k === 'net' ? 26 : 30)) D.label(g, k === 'net' ? 'net' : name, (xa + xb) / 2, yb + bh / 2, { align: 'center', size: 10, bold: true, color: t.ink });
          tt += d;
        });
        // data token sweeping along (the "hidden" travel of the new value)
        const sweep = (phase % 1) * tEnd;
        if (sweep <= shown.arrival) {
          const xs = X(sweep);
          R.token(g, xs, yb - 10, 1, 7, { glow: 10 });
        }
        // clock line: launch at 0, capture at T + skew
        const yc = yb + 62;
        D.wire(g, [[x0, yc], [x1, yc]], { color: t.line, width: 1 });
        const edge = (x, lab, col) => {
          D.wire(g, [[x, yc + 10], [x, yb - 20]], { color: col, width: 1.4, dash: [4, 3] });
          D.arrow(g, x, yc + 12, x, yc - 6, { color: col, width: 1.6, head: 7 });
          const al = x < 40 ? 'left' : x > c.W - 50 ? 'right' : 'center';
          D.label(g, lab, al === 'left' ? x - 4 : al === 'right' ? x + 6 : x, yc + 22, { align: al, size: 10.5, bold: true, color: col });
        };
        edge(X(0), 'launch', t.digital);
        const capX = X(T + p.skew);
        edge(capX, nar ? 'capture' : 'capture (T + skew)', t.digital);
        // required time and slack
        const reqX = X(shown.required);
        const arrX = X(shown.arrival);
        g.save();
        g.fillStyle = K.rgba(t.muted, 0.25);
        g.fillRect(reqX, yb - 4, capX - reqX, bh + 8);
        g.restore();
        D.label(g, 't_{su}', (reqX + capX) / 2, yb + bh + 12, { align: 'center', size: 10, color: t.muted });
        const ok = shown.slack >= -1e-9;
        R.bracket(g, arrX, reqX, yb + bh + 30, (ok ? 'slack +' : 'slack −') + Math.abs(shown.slack).toFixed(2) + ' ns', { color: ok ? t.good : t.bad, size: 11 });
        // time axis ticks every ns
        for (let k = 0; k <= Math.floor(tEnd); k++) {
          const x = X(k);
          D.wire(g, [[x, yc - 3], [x, yc + 3]], { color: t.muted, width: 1 });
          if (!nar || k % 2 === 0) D.label(g, k + (k === 0 ? ' ns' : ''), x, yc + 36, { align: 'center', size: 10, color: t.muted, mono: true });
        }
        // legend
        const leg = [['routing', t.accent], ['LUT', t.field], ['carry', t.good], ['DSP', t.warn]];
        let lx = nar ? 12 : x0;
        const ly = yc + 54;
        leg.forEach(([n, col]) => {
          g.save();
          g.fillStyle = K.rgba(col, t.dark ? 0.5 : 0.35);
          g.strokeStyle = col;
          g.fillRect(lx, ly - 6, 12, 12);
          g.strokeRect(lx + 0.5, ly - 5.5, 11, 11);
          g.restore();
          lx += 16 + D.label(g, n, lx + 16, ly, { size: 10.5, color: t.muted }) + 14;
        });
      }

      const loop = ctx.loop((dt) => {
        phase += dt * 0.35;
        draw();
      });

      const sgn = (v) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(2); // a real minus sign, as in the readout
      function draw() {
        const t = ctx.theme();
        c.clear();
        hits.reset();
        const rep = report();
        const nar = narrow(c.W);
        const y = drawTable(t, rep, nar);
        drawPath(t, rep, y + 6, nar);
        ro1.set(F.sci(1000 / T, 4) + ' MHz');
        ro2.set((rep.wns >= 0 ? '+' : '−') + Math.abs(rep.wns).toFixed(2) + ' ns');
        ro3.set(F.sci(rep.fmax, 4) + ' MHz');
        ro4.set(rep.failing + ' of ' + rep.rows.length);
        const lat = Object.keys(latency);
        ro5.set(lat.length ? lat.map((k) => k + ' +' + latency[k]).join(', ') : 'none');
        let md = 'Clock period **' + T.toFixed(2) + ' ns** (' + F.sci(1000 / T, 4) + ' MHz). ';
        if (rep.failing) md += '**' + rep.failing + '** path' + (rep.failing > 1 ? 's fail' : ' fails') + ' setup; the worst, **' + rep.worst.name + '**, arrives ' + rep.worst.arrival.toFixed(2) + ' ns after the launch edge but must be there by ' + rep.worst.required.toFixed(2) + ' ns (WNS = ' + sgn(rep.wns) + ' ns; all failing paths together, TNS = ' + sgn(rep.tns) + ' ns). ';
        else md += 'Every path meets setup; the tightest is **' + rep.worst.name + '** with ' + rep.wns.toFixed(2) + ' ns to spare. ';
        md += 'The design can run at up to $F_{max}$ = **' + F.sci(rep.fmax, 4) + ' MHz** ($T_{min}$ = ' + rep.minT.toFixed(2) + ' ns). ';
        if (pipes) md += 'Pipelining has added ' + pipes + ' register' + (pipes > 1 ? 's' : '') + '; each one makes its function deliver its result one clock later (see *Extra latency*).';
        else md += 'Click a row and notice how much of each path is routing (the **net** segments).';
        say(md);
        ctx.emit(api.state());
      }

      /* ---------------------------------------------------------- controls */
      const sT = ctx.slider({ label: 'Clock period $T$', min: 2, max: 8, step: 0.05, value: T, fmt: (v) => v.toFixed(2) + ' ns (' + Math.round(1000 / v) + ' MHz)', onInput: (v) => { T = v; loop.redraw(); } });
      const gT = ctx.group('Target');
      [[125, '125 MHz'], [200, '200 MHz'], [250, '250 MHz'], [300, '300 MHz']].forEach(([f, l]) => ctx.button(l, () => { T = 1000 / f; sT.set(T); loop.redraw(); }, 'small', null, gT));
      const gP = ctx.group('Fix it');
      ctx.button('Pipeline the worst path', () => { pipeline(); c.fit(); loop.redraw(); }, 'small', null, gP);
      ctx.button('Remove pipelining', () => { reset(); c.fit(); loop.redraw(); }, 'small', null, gP);
      const ro1 = ctx.readout('Clock');
      const ro2 = ctx.readout('Worst slack (WNS)');
      const ro3 = ctx.readout('$F_{max}$', { color: 'var(--accent)' });
      const ro4 = ctx.readout('Failing paths');
      const ro5 = ctx.readout('Extra latency');
      R.clickable(c, hits);

      const api = {
        state: () => {
          const rep = report();
          return {
            T: F.r2(T), fclk: 1000 / T, wns: rep.wns, tns: rep.tns, fmax: rep.fmax, minT: rep.minT, failing: rep.failing,
            worst: rep.worst.name, worstArrival: rep.worst.arrival, worstRequired: rep.worst.required, pipelined: pipes,
            latency: Object.assign({}, latency), extraLatency: Object.values(latency).reduce((a, b) => a + b, 0), paths: rep.rows.length,
            report: rep.rows.map((r) => ({ name: r.name, arrival: r.arrival, required: r.required, slack: r.slack, hold: r.hold })),
          };
        },
        set: (p) => {
          if (p.reset) reset();
          if (p.T != null) T = Math.max(2, Math.min(8, Number(p.T)));
          if (p.fclk != null) T = Math.max(2, Math.min(8, 1000 / Number(p.fclk)));
          if (p.pipeline) for (let k = 0; k < (p.pipeline === true ? 1 : p.pipeline); k++) pipeline();
          if (p.pipelineTo != null) while (pipes < p.pipelineTo && pipeline());
          if (p.select != null) sel = p.select;
          sT.set(T);
          c.fit();
          loop.redraw();
        },
        destroy: () => {},
      };
      return api;
    },
  });
})();
