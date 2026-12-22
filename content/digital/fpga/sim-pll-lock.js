/* Sim: pll-lock (animation, also the bench of pll-lab) — a phase-locked loop acquiring lock.
 *
 * Model (one step per phase-detector cycle T = 1/f_PFD):
 *   phase error φ (in PFD cycles, + = feedback late)  φ ← φ + 1 − f_VCO / (M · f_PFD)
 *   loop filter (proportional + integral)          V = V_I + a·φ,  V_I ← V_I + b·φ
 *   VCO                                             f_VCO = 550 MHz + 583 MHz/V · V,  V clamped to 0 … 1.2 V
 *     (it can tune 550–1250 MHz; only 600–1200 MHz is guaranteed, which is the range the tools accept)
 * The gains are scaled with the target so every legal setting locks in about 50 PFD cycles with a
 * little overshoot. A target beyond what the VCO can reach pins the control voltage at a rail and the
 * loop never locks. A target in the margin (550–600 or 1200–1250 MHz) can still lock, but it is
 * reported as out of spec, never as a usable clock. LOCKED rises after 16 PFD cycles with
 * |φ| < 0.02 cycle and f within 0.2 %.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const F = EL.fpgaKit;

  const FINS = [10, 12, 25, 27, 50, 100];
  const PRESETS = {
    p125: { label: '125 MHz from 25 MHz', fin: 25, N: 1, M: 40, O: 8 },
    p100: { label: '100 MHz from 12 MHz', fin: 12, N: 1, M: 50, O: 6 },
    p1485: { label: '148.5 MHz from 27 MHz (video)', fin: 27, N: 1, M: 44, O: 8 },
    fast: { label: 'VCO asked for 1400 MHz', fin: 25, N: 1, M: 56, O: 8 },
    slow: { label: 'Phase detector at 6 MHz', fin: 12, N: 2, M: 50, O: 6 },
  };
  const VMIN = 0, VMAX = 1.2, F0 = 550, KV = 700 / 1.2; // f_VCO = F0 + KV·V (MHz): 550–1250 MHz physically
  const A = 0.3, B = 0.03; // normalized loop gains
  const CYC_PER_S = 14; // animation speed: PFD cycles per second at 1×

  EL.sim('pll-lock', {
    title: 'A PLL locking onto its reference',
    kind: 'animation',
    category: 'digital',
    subcategory: 'hdl-fpga',
    description: 'Watch a phase-locked loop pull its VCO onto the right frequency: the phase detector compares reference and feedback edges, the loop filter turns the error into a control voltage, and the dividers set $f_{out} = f_{in} \\cdot M/(N \\cdot O)$. Settings outside the guaranteed VCO or phase-detector range are flagged in red: the tools reject them, and a VCO asked for a frequency it cannot reach never locks.',
    howto:
      '* Choose a **preset** or set the input frequency and the dividers **N** (input), **M** (feedback) and **O** (output).\n' +
      '* The strip in the middle is the **phase detector**: reference edges (after ÷N) against feedback edges (VCO ÷ M). A late feedback edge produces an **UP** pulse, an early one a **DN** pulse; their width is the phase error.\n' +
      '* The plot shows the VCO frequency settling on $M \\cdot f_{in}/N$. **LOCKED** goes high once the edges stay lined up.\n' +
      '* Out-of-range settings are shown in red. The VCO is guaranteed for 600–1200 MHz only: just outside, this loop may still settle (status **locked, out of spec**), further out the control voltage runs into the end of its range and the loop never locks. A phase-detector frequency outside 10–100 MHz is rejected by the tools.',
    defaults: { preset: 'p125' },
    create(root, params, ctx) {
      const pr = PRESETS[params.preset] || PRESETS.p125;
      let fin = params.fin || pr.fin, N = params.N || pr.N, M = params.M || pr.M, O = params.O || pr.O;
      let V, VI, phi, cyc, lockCnt, locked, lockCycles, hist, phHist, acc, everLocked;
      const say = K.narrator(ctx);

      function restart() {
        V = 0.6;
        VI = 0.6;
        phi = 0;
        cyc = 0;
        lockCnt = 0;
        locked = false;
        lockCycles = null;
        everLocked = false;
        hist = [[0, F0 + KV * V]];
        phHist = [];
        acc = 0;
      }
      restart();
      const cfg = () => F.pll(fin, N, M, O);
      const fvco = () => F0 + KV * V;

      /** One phase-detector cycle. */
      function step() {
        const s = cfg();
        if (!s.valid && /phase-detector|divider/.test(s.reason)) {
          // the configuration is rejected: the VCO free-runs, nothing locks
          cyc++;
          phHist.push(0);
          hist.push([cyc, fvco()]);
          locked = false;
          lockCnt = 0;
        } else {
          const target = s.fvco;
          const g = target / KV; // scales the normalized gains to volts
          const pd = Math.max(-1, Math.min(1, phi)); // a phase-frequency detector saturates beyond ±1 cycle
          V = Math.max(VMIN, Math.min(VMAX, VI + A * g * pd));
          phi = phi + 1 - fvco() / target;
          VI = Math.max(VMIN, Math.min(VMAX, VI + B * g * Math.max(-1, Math.min(1, phi))));
          cyc++;
          phHist.push(phi);
          hist.push([cyc, fvco()]);
          const ok = Math.abs(phi) < 0.02 && Math.abs(1 - fvco() / target) < 0.002;
          lockCnt = ok ? lockCnt + 1 : 0;
          const was = locked;
          locked = lockCnt >= 16;
          if (locked && !was && lockCycles == null) lockCycles = cyc;
          if (locked) everLocked = true;
          if (Math.abs(phi) > 50) phi = Math.sign(phi) * 50; // keep the numbers bounded while slipping
        }
        if (phHist.length > 40) phHist.shift();
        if (hist.length > 400) hist.shift();
      }
      function settle() {
        for (let k = 0; k < 600 && !locked; k++) step();
        for (let k = 0; k < 20; k++) step();
      }
      function reconfigure() {
        // a new divider setting: the loop has to find the new frequency from where the VCO is now
        lockCnt = 0;
        locked = false;
        lockCycles = null;
        hist = [[cyc, fvco()]];
        phi = 0;
        const t0 = cyc;
        hist.t0 = t0;
      }

      /* ---------------------------------------------------------- layout */
      const narrow = (w) => w < 640;
      const heightFor = (w) => (narrow(w) ? 640 : 480);
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;

      function box(x, y, w, h, title, l2, l3, o = {}) {
        const t = ctx.theme();
        K.panel(g, x, y, w, h, { r: 8, fill: o.fill || t.panel, stroke: o.stroke || t.ink, lw: o.lw || 1.6 });
        D.label(g, title, x + w / 2, y + 13, { align: 'center', size: o.ts || 12, bold: true, color: o.tc || t.ink });
        if (l2) D.label(g, l2, x + w / 2, y + 30, { align: 'center', size: 11, mono: true, color: o.c2 || t.ink });
        if (l3) D.label(g, l3, x + w / 2, y + 45, { align: 'center', size: 10.5, color: o.c3 || t.muted });
      }
      const arrow = (pts, col, wd) => {
        const t = ctx.theme();
        const n = pts.length;
        if (n > 2) D.wire(g, pts.slice(0, n - 1), { color: col || t.ink, width: wd || 1.8 });
        D.arrow(g, pts[n - 2][0], pts[n - 2][1], pts[n - 1][0], pts[n - 1][1], { color: col || t.ink, width: wd || 1.8, head: 8 });
      };

      function drawDiagram(t, s, nar) {
        const bad = t.bad;
        const vcoBad = s.reason && /VCO/.test(s.reason);
        const pfdBad = s.reason && /phase-detector/.test(s.reason);
        const f = fvco();
        const lines = {
          in: ['f_{in}', fin + ' MHz', 'reference'],
          n: ['÷ N', 'N = ' + N, F.sci(s.fpfd, 4) + ' MHz'],
          pfd: ['PFD', locked ? 'aligned' : phi > 0.01 ? 'UP' : phi < -0.01 ? 'DN' : '—', nar ? 'detector' : 'phase detector'],
          lf: ['filter', V.toFixed(3) + ' V', 'V_{ctrl}'],
          vco: ['VCO', f.toFixed(1) + ' MHz', 'target ' + F.sci(s.fvco, 4)],
          o: ['÷ O', 'O = ' + O, (f / O).toFixed(2) + ' MHz'],
          out: ['f_{out}', (f / O).toFixed(2), 'MHz'],
          m: ['÷ M', 'M = ' + M, (f / M).toFixed(2) + ' MHz'],
        };
        const style = {
          n: pfdBad ? { stroke: bad, c3: bad } : {},
          pfd: pfdBad ? { stroke: bad } : { c2: locked ? t.good : t.warn },
          vco: vcoBad ? { stroke: bad, c3: bad } : {},
          out: locked ? { stroke: t.good, c2: t.good } : {},
          in: { fill: K.rgba(t.digital, t.dark ? 0.16 : 0.08), stroke: t.digital },
        };
        const P = {};
        if (!nar) {
          const cols = 7;
          const gap = 16;
          const bw = Math.min(104, (c.W - 24 - (cols - 1) * gap) / cols);
          const x0 = (c.W - (cols * bw + (cols - 1) * gap)) / 2;
          const y1 = 14, bh = 52, y2 = 96;
          ['in', 'n', 'pfd', 'lf', 'vco', 'o', 'out'].forEach((k, i) => (P[k] = { x: x0 + i * (bw + gap), y: y1, w: bw, h: bh }));
          P.m = { x: P.lf.x, y: y2, w: bw, h: bh };
          for (let i = 0; i < 6; i++) {
            const a = P[['in', 'n', 'pfd', 'lf', 'vco', 'o'][i]];
            arrow([[a.x + bw, y1 + bh / 2], [a.x + bw + gap, y1 + bh / 2]], i === 3 ? t.accent : null);
          }
          // feedback: VCO → ÷M → PFD
          const vx = P.vco.x + bw / 2, px = P.pfd.x + bw / 2;
          arrow([[vx, y1 + bh], [vx, y2 + bh / 2], [P.m.x + bw, y2 + bh / 2]], t.accent);
          arrow([[P.m.x, y2 + bh / 2], [px, y2 + bh / 2], [px, y1 + bh]], t.accent);
          D.label(g, 'feedback', (px + P.m.x) / 2, y2 + bh / 2 - 9, { align: 'center', size: 10.5, color: t.accent });
        } else {
          const cols = 4, gap = 12;
          const bw = (c.W - 16 - (cols - 1) * gap) / cols;
          const x0 = 8;
          const bh = 52;
          const ry = [12, 92, 172];
          const at = (col, row) => ({ x: x0 + col * (bw + gap), y: ry[row], w: bw, h: bh });
          P.in = at(0, 0); P.n = at(1, 0); P.pfd = at(2, 0); P.lf = at(3, 0);
          P.vco = at(3, 1); P.m = at(2, 1);
          P.o = at(3, 2); P.out = at(2, 2);
          arrow([[P.in.x + bw, ry[0] + 26], [P.n.x, ry[0] + 26]]);
          arrow([[P.n.x + bw, ry[0] + 26], [P.pfd.x, ry[0] + 26]]);
          arrow([[P.pfd.x + bw, ry[0] + 26], [P.lf.x, ry[0] + 26]]);
          arrow([[P.lf.x + bw / 2, ry[0] + bh], [P.vco.x + bw / 2, ry[1]]], t.accent);
          arrow([[P.vco.x, ry[1] + 26], [P.m.x + bw, ry[1] + 26]], t.accent);
          arrow([[P.m.x + bw / 2, ry[1]], [P.pfd.x + bw / 2, ry[0] + bh]], t.accent);
          arrow([[P.vco.x + bw / 2, ry[1] + bh], [P.o.x + bw / 2, ry[2]]]);
          arrow([[P.o.x, ry[2] + 26], [P.out.x + bw, ry[2] + 26]]);
          // locked lamp in the free corner
          const lx = x0 + bw / 2, ly = ry[2] + 26;
          D.led(g, lx - 12, ly, 9, locked, t.good);
          D.label(g, 'LOCKED', lx + 2, ly, { size: 11.5, bold: true, color: locked ? t.good : t.muted });
        }
        Object.keys(P).forEach((k) => {
          const b = P[k];
          const L = lines[k];
          box(b.x, b.y, b.w, b.h, L[0], L[1], L[2], Object.assign({ ts: b.w < 80 ? 11 : 12 }, style[k] || {}));
        });
        if (!nar) {
          const lx = P.in.x + 12, ly = 122;
          D.led(g, lx, ly, 9, locked, t.good);
          D.label(g, 'LOCKED', lx + 16, ly, { size: 12, bold: true, color: locked ? t.good : t.muted });
        }
        return nar ? 236 : 160;
      }

      function drawPhase(t, y0, h) {
        const x0 = 64, x1 = c.W - 10;
        K.panel(g, 6, y0, c.W - 12, h, { r: 8, fill: K.rgba(t.panel, t.dark ? 0.5 : 0.6) });
        D.label(g, 'phase detector', 14, y0 + 13, { size: 11, bold: true, color: t.muted });
        const n = 6;
        const tw = (x1 - x0) / n;
        const frac = acc; // fraction of the current cycle that has elapsed
        const X = (tt) => x0 + (tt - (cyc + frac - n)) * tw;
        const rows = [{ name: 'ref', y: y0 + 34 }, { name: 'fb', y: y0 + 64 }];
        const rh = 14;
        rows.forEach((r) => D.label(g, r.name, 16, r.y, { size: 11.5, bold: true, mono: true, color: r.name === 'ref' ? t.digital : t.accent }));
        g.save();
        g.beginPath();
        g.rect(x0, y0, x1 - x0, h);
        g.clip();
        // pulses UP/DN and the two clocks, rising edges at k (ref) and k + φ_k (fb)
        const first = cyc - n - 1;
        for (let k = first; k <= cyc + 1; k++) {
          const ph = phHist[phHist.length - 1 - (cyc - k)];
          const p = ph == null ? 0 : Math.max(-0.45, Math.min(0.45, ph));
          const xr = X(k), xf = X(k + p);
          // pulse band
          if (Math.abs(p) > 0.004 && k <= cyc) {
            g.fillStyle = K.rgba(p > 0 ? t.warn : t.bad, t.dark ? 0.3 : 0.2);
            g.fillRect(Math.min(xr, xf), y0 + 20, Math.abs(xf - xr), 58);
          }
          [[rows[0], xr, t.digital], [rows[1], xf, t.accent]].forEach(([r, x, col]) => {
            g.strokeStyle = col;
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(x - tw * 0.5, r.y + rh / 2);
            g.lineTo(x, r.y + rh / 2);
            g.lineTo(x, r.y - rh / 2);
            g.lineTo(x + tw * 0.5, r.y - rh / 2);
            g.lineTo(x + tw * 0.5, r.y + rh / 2);
            g.stroke();
          });
        }
        g.restore();
        const pd = phHist.length ? phHist[phHist.length - 1] : 0;
        const nar = narrow(c.W);
        const txt = Math.abs(pd) < 0.004 ? 'edges aligned' : pd > 0 ? (nar ? 'fb late → UP' : 'feedback late → UP: speed the VCO up') : nar ? 'fb early → DN' : 'feedback early → DN: slow the VCO down';
        D.label(g, txt, c.W - 14, y0 + 13, { align: 'right', size: 11, bold: true, color: Math.abs(pd) < 0.004 ? t.good : pd > 0 ? t.warn : t.bad });
      }

      function drawPlot(t, y0, h, s) {
        const r = { x: 58, y: y0 + 22, w: c.W - 74, h: h - 62 };
        const span = 160;
        const tEnd = Math.max(span, cyc - (hist.t0 || 0));
        const tStart = tEnd - span;
        const map = D.axes(g, r, { x: [tStart, tEnd], y: [500, 1300], ticksX: 4, ticksY: 4, crossX: tStart, crossY: 500, fmtX: (v) => String(Math.round(v)), fmtY: (v) => String(Math.round(v)), yLabel: 'f_{VCO} (MHz)', xLabel: 'PFD cycles since the last change' });
        // VCO range band
        g.save();
        g.fillStyle = K.rgba(t.good, t.dark ? 0.1 : 0.07);
        g.fillRect(r.x, map.Y(1200), r.w, map.Y(600) - map.Y(1200));
        g.restore();
        D.label(g, 'guaranteed VCO range', r.x + r.w - 4, map.Y(1200) + 10, { align: 'right', size: 10, color: t.good });
        // target
        const tgt = s.fvco;
        if (tgt >= 500 && tgt <= 1300) {
          D.wire(g, [[r.x, map.Y(tgt)], [r.x + r.w, map.Y(tgt)]], { color: s.valid ? t.accent : t.bad, width: 1.4, dash: [6, 4] });
          D.label(g, 'target ' + F.sci(tgt, 4), r.x + 6, map.Y(tgt) - 9, { size: 10.5, bold: true, color: s.valid ? t.accent : t.bad, bg: K.rgba(t.simBg, 0.8) });
        } else {
          // clear of the trace, which sits at the end of the VCO's reach (F0 … F0 + KV·VMAX)
          const yy = tgt > 1300 ? map.Y(F0 + KV * VMAX) + 14 : map.Y(F0) - 14;
          D.label(g, (tgt > 1300 ? '↑ ' : '↓ ') + 'target ' + F.sci(tgt, 4) + ' MHz — off the chart', r.x + 6, yy, { size: 10.5, bold: true, color: t.bad, bg: K.rgba(t.simBg, 0.8) });
        }
        const t0 = hist.t0 || 0;
        const pts = hist.map(([k, f]) => [k - t0, Math.max(500, Math.min(1300, f))]).filter((p) => p[0] >= tStart);
        if (pts.length > 1) D.plot(g, map, pts, { color: locked ? t.good : t.warn, width: 2.2 });
        if (lockCycles != null) {
          const lx = lockCycles - t0;
          if (lx >= tStart) {
            D.wire(g, [[map.X(lx), r.y], [map.X(lx), r.y + r.h]], { color: t.good, width: 1, dash: [3, 3] });
            D.label(g, 'LOCKED', map.X(lx) + 4, r.y + 8, { size: 10.5, bold: true, color: t.good });
          }
        }
      }

      const loop = ctx.loop((dt) => {
        acc += dt * CYC_PER_S;
        let guard = 0;
        while (acc >= 1 && guard++ < 50) {
          acc -= 1;
          step();
        }
        draw();
      });

      function draw() {
        const t = ctx.theme();
        c.clear();
        const s = cfg();
        const nar = narrow(c.W);
        const yA = drawDiagram(t, s, nar);
        const ph = nar ? 100 : 92;
        drawPhase(t, yA, ph);
        drawPlot(t, yA + ph + 8, c.H - yA - ph - 8, s);
        ro1.set(F.sci(s.fpfd, 4) + ' MHz');
        ro2.set(F.sci(s.fvco, 5) + ' MHz');
        ro3.set(F.sci(s.fout, 5) + ' MHz');
        ro4.set(!s.valid ? (locked ? 'locked, out of spec' : 'no lock') : locked ? 'LOCKED' : 'acquiring…');
        ro5.set(lockCycles != null ? lockCycles - (hist.t0 || 0) + ' cycles = ' + F.sci((lockCycles - (hist.t0 || 0)) / s.fpfd, 3) + ' µs' : '—');
        let md = '$f_{PFD} = f_{in}/N$ = ' + F.sci(s.fpfd, 4) + ' MHz, $f_{VCO} = f_{in} \\cdot M/N$ = ' + F.sci(s.fvco, 5) + ' MHz, $f_{out} = f_{VCO}/O$ = **' + F.sci(s.fout, 5) + ' MHz**. ';
        if (!s.valid) md += '⚠ **Not a legal setting:** ' + s.reason + '. ' + (/VCO/.test(s.reason) ? (locked ? 'This VCO can still just reach it, so the loop settles — but outside 600–1200 MHz the maker guarantees neither lock nor jitter over temperature and supply voltage, so the vendor tools reject the setting. Do not use this clock.' : 'The control voltage runs toward the end of its range and the feedback edges keep slipping past the reference — the loop does not lock.') : 'The vendor tools reject this configuration, so the PLL is never released from reset.');
        else if (locked) md += 'The loop is **locked**: every feedback edge arrives with the reference edge, so $f_{VCO}/M$ equals $f_{in}/N$ exactly and the control voltage stays put.';
        else md += 'The phase detector sees the feedback edges ' + (phi > 0 ? 'late' : 'early') + ' and the loop filter moves the control voltage; the VCO overshoots a little and settles.';
        say(md);
        ctx.emit(api.state());
      }

      /* ---------------------------------------------------------- controls */
      const gIn = ctx.group('Settings');
      const pSel = ctx.select({ label: 'Preset', options: Object.keys(PRESETS).map((k) => [k, PRESETS[k].label]).concat([['custom', 'Custom']]), value: params.preset || 'p125', group: gIn, onChange: (v) => applyPreset(v) });
      const finSel = ctx.select({ label: '$f_{in}$ (MHz)', options: FINS.map((f) => [f, String(f)]), value: fin, group: gIn, onChange: (v) => { fin = Number(v); changed(); } });
      const gDiv = ctx.group('Dividers');
      const sN = ctx.slider({ label: 'N (input)', min: 1, max: 8, step: 1, value: N, group: gDiv, fmt: (v) => String(v), onInput: (v) => { N = v; changed(); } });
      const sM = ctx.slider({ label: 'M (feedback)', min: 2, max: 64, step: 1, value: M, group: gDiv, fmt: (v) => String(v), onInput: (v) => { M = v; changed(); } });
      const sO = ctx.slider({ label: 'O (output)', min: 1, max: 64, step: 1, value: O, group: gDiv, fmt: (v) => String(v), onInput: (v) => { O = v; changed(); } });
      ctx.button('Restart from power-up', () => { restart(); loop.redraw(); kick(); });
      const ro1 = ctx.readout('$f_{PFD}$');
      const ro2 = ctx.readout('$f_{VCO}$ target');
      const ro3 = ctx.readout('$f_{out}$ target', { color: 'var(--accent)' });
      const ro4 = ctx.readout('Status');
      const ro5 = ctx.readout('Lock time');
      ctx.playbar(loop, { reset: () => restart() });

      function kick() {
        if (!loop.running && EL.settings.get('motion') !== 'reduced') loop.play();
      }
      function syncUi() {
        finSel.input.value = String(fin);
        sN.set(N);
        sM.set(M);
        sO.set(O);
        const k = Object.keys(PRESETS).find((p) => PRESETS[p].fin === fin && PRESETS[p].N === N && PRESETS[p].M === M && PRESETS[p].O === O);
        pSel.input.value = k || 'custom';
      }
      function changed() {
        reconfigure();
        syncUi();
        loop.redraw();
        kick();
      }
      function applyPreset(k) {
        const p = PRESETS[k];
        if (!p) return;
        fin = p.fin;
        N = p.N;
        M = p.M;
        O = p.O;
        changed();
      }

      const api = {
        state: () => {
          const s = cfg();
          return {
            fin, N, M, O, fpfd: s.fpfd, fvcoTarget: s.fvco, foutTarget: s.fout, valid: s.valid, reason: s.reason,
            fvco: fvco(), fout: fvco() / O, vctrl: V, phase: phi, locked, lockCycles: lockCycles != null ? lockCycles - (hist.t0 || 0) : null,
            lockTime: lockCycles != null ? (lockCycles - (hist.t0 || 0)) / s.fpfd : null, cycles: cyc,
          };
        },
        set: (p) => {
          if (p.preset && PRESETS[p.preset]) applyPreset(p.preset);
          let ch = false;
          if (p.fin != null) { fin = Number(p.fin); ch = true; }
          if (p.N != null) { N = Math.round(p.N); ch = true; }
          if (p.M != null) { M = Math.round(p.M); ch = true; }
          if (p.O != null) { O = Math.round(p.O); ch = true; }
          if (p.restart) restart();
          else if (ch) reconfigure();
          if (p.settle) settle();
          syncUi();
          loop.redraw();
        },
        destroy: () => {},
      };
      syncUi();
      return api;
    },
  });
})();
