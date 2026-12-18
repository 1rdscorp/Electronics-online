/* AC networks — sim: scope-trainer (lab bench)
 * A two-channel digital oscilloscope with a function generator. The front panel (drawn on the canvas and
 * mirrored by the controls below it) has VOLTS/DIV, POSITION, coupling and probe setting per channel,
 * TIME/DIV and horizontal position, trigger source, level, slope and mode, cursors and automatic
 * measurements. Signals are built as one-period tables so filters, AC coupling and probe compensation
 * are computed in steady state; the trace is drawn per pixel column with its min/max envelope.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.ac2Kit;
  const TAU = Math.PI * 2;
  const N = 2048; // samples per period
  const TAU_RC = 1e-4; // 1 kΩ × 100 nF network on CH2 (fc ≈ 1.59 kHz)
  const TAU_AC = 1 / (TAU * 5); // AC coupling corner ≈ 5 Hz
  const TAU_P = 40e-6; // ×10 probe compensation time constant
  const TDIVS = K.seq125(1e-6, 0.1); // 1 µs … 100 ms per division
  const VIN = K.seq125(1e-3, 5); // V/div at the scope input, 1 mV … 5 V
  const FREQS = K.seqR10(10, 100000);
  const AMPS = [0.1, 0.2, 0.5, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20];
  const PSU = { vpk: 15.6, vr: 0.4, T: 1 / 120, pc: 0.86, reg: 5, regR: 0.012 }; // full-wave on the 60 Hz line: 120 Hz ripple
  const CONN = {
    gen: { name: 'Generator and RC filter', ch1: 'generator output', ch2: 'output of a 1 kΩ / 100 nF low-pass filter fed by the generator' },
    psu: { name: 'Power supply', ch1: 'smoothing capacitor of a full-wave supply on the 60 Hz line', ch2: '5 V regulator output' },
    cal: { name: 'Probe-adjust terminal', ch1: 'probe-adjust terminal (1 kHz, 0 to 5 V square)', ch2: 'generator output' },
  };
  const WAVES = { sine: 'SINE', square: 'SQUARE', triangle: 'TRIANGLE' };

  EL.sim('scope-trainer', {
    title: 'Oscilloscope trainer with function generator',
    kind: 'bench',
    category: 'analog',
    subcategory: 'ac-circuits',
    description: 'A two-channel digital oscilloscope and a function generator. Set volts/div, time/div, position, coupling, probe setting and trigger to get a stable trace, then measure amplitude, period, frequency, ripple and phase with the graticule, cursors or automatic measurements.',
    howto:
      '* Every front-panel control can be used on the drawing (click the **left or right half of a knob** to turn it down or up, or use the mouse wheel; click a button to change it) or with the matching control below the bench.\n' +
      '* **Probes connected to** chooses what the two probes touch: the generator and a small RC filter, a power supply, or the probe-adjust terminal.\n' +
      '* A stable picture needs the **trigger**: the level must lie inside the trace of the trigger source. If it does not, AUTO mode sweeps anyway and the trace rolls; NORMAL mode waits.\n' +
      '* **Cursors** add two lines you drag on the screen (time or voltage) and read ΔT, 1/ΔT or ΔV. **Measure** shows the automatic readings for each channel.\n' +
      '* The pause button acts as RUN/STOP: it freezes the last acquisition.',
    defaults: {
      conn: 'gen', wave: 'sine', f: 1000, vpp: 6, offset: 0, duty: 50,
      on1: true, on2: true, vdiv1: 1, vdiv2: 1, pos1: 0, pos2: 0, coup1: 'dc', coup2: 'dc',
      probe1: 10, probe2: 10, pset1: 10, pset2: 10, comp1: 0, comp2: 0,
      tdiv: 0.0002, hpos: 0, trigSrc: 'ch1', trigLevel: 0, trigSlope: 'rise', trigMode: 'auto',
      curs: 'off', cursCh: 'ch1', x1: 3, x2: 7, y1: 2, y2: -2, measure: false,
    },
    create(root, params, ctx) {
      const P = params;
      /* ------------------------------------------------------------ settings */
      let conn = CONN[P.conn] ? P.conn : 'gen';
      let wave = WAVES[P.wave] ? P.wave : 'sine';
      let fg = Number(P.f) || 1000;
      let vpp = Number(P.vpp) || 6;
      let ofs = Number(P.offset) || 0;
      let duty = Number(P.duty) || 50;
      const chs = [1, 2].map((k) => {
        const pset = Number(P['pset' + k]) === 1 ? 1 : 10;
        return {
          on: P['on' + k] !== false,
          pset,
          probe: Number(P['probe' + k]) === 1 ? 1 : 10,
          vin: K.nearestIndex(VIN, (Number(P['vdiv' + k]) || 1) / pset),
          pos: Number(P['pos' + k]) || 0,
          coup: ['dc', 'ac', 'gnd'].includes(P['coup' + k]) ? P['coup' + k] : 'dc',
          comp: Number(P['comp' + k]) || 0,
        };
      });
      let tdivI = K.nearestIndex(TDIVS, Number(P.tdiv) || 2e-4);
      let hpos = Number(P.hpos) || 0;
      let src = P.trigSrc === 'ch2' ? 1 : 0;
      let level = Number(P.trigLevel) || 0;
      let slope = P.trigSlope === 'fall' ? 'fall' : 'rise';
      let mode = P.trigMode === 'normal' ? 'normal' : 'auto';
      let curs = ['off', 'time', 'volt'].includes(P.curs) ? P.curs : 'off';
      let cch = P.cursCh === 'ch2' ? 1 : 0;
      const cx = [Number(P.x1), Number(P.x2)];
      const cy = [Number(P.y1), Number(P.y2)];
      let measure = !!P.measure;

      let tAcq = 0;
      let lastT0 = null;
      let acq = { t0: 0, trig: false, roll: false };
      let dirty = true;
      let tips = null; // signal at the probe tips
      let disp = null; // what each channel digitizes (after probe, compensation, coupling)
      let crossCache = null;
      let G = null; // geometry
      let hits = [];
      let lastNote = '';

      const vdiv = (k) => VIN[chs[k].vin] * chs[k].pset;
      const tdiv = () => TDIVS[tdivI];

      /* ------------------------------------------------------------ signals */
      function genAt(p) {
        const A = vpp / 2;
        if (wave === 'square') return p < duty / 100 ? ofs + A : ofs - A;
        if (wave === 'triangle') return p < 0.5 ? ofs - A + 4 * A * p : ofs + 3 * A - 4 * A * p;
        return ofs + A * Math.sin(TAU * p);
      }
      function psuAt(p) {
        const s = PSU;
        if (p < s.pc) return s.vpk - s.vr * (p / s.pc);
        return s.vpk - s.vr * (1 - Math.sin(((p - s.pc) / (1 - s.pc)) * Math.PI / 2));
      }
      function table(fn) {
        const x = new Float64Array(N);
        for (let i = 0; i < N; i++) x[i] = fn(i / N);
        return x;
      }
      /** First-order low-pass of a periodic table, in steady state. */
      function lp(x, dt, tau) {
        const r = dt / tau;
        const b = -Math.expm1(-r);
        const a = 1 - b;
        const run = (y0, out) => {
          let y = y0;
          for (let i = 0; i < N; i++) {
            if (out) out[i] = y;
            y = a * y + b * 0.5 * (x[i] + x[(i + 1) % N]);
          }
          return y;
        };
        const Bsum = run(0, null);
        const oneMinusA = -Math.expm1(-r * N);
        let y0;
        if (oneMinusA < 1e-12) {
          y0 = 0;
          for (let i = 0; i < N; i++) y0 += x[i];
          y0 /= N;
        } else y0 = Bsum / oneMinusA;
        const out = new Float64Array(N);
        run(y0, out);
        return out;
      }
      const LOG = Math.log2(N);
      /** Min, max, mean and sparse tables for O(1) range min/max. */
      function stats(y) {
        let mn = Infinity, mx = -Infinity, sum = 0;
        for (let i = 0; i < N; i++) {
          const v = y[i];
          if (v < mn) mn = v;
          if (v > mx) mx = v;
          sum += v;
        }
        const smin = [Float64Array.from(y)], smax = [Float64Array.from(y)];
        for (let j = 1; j <= LOG; j++) {
          const h = 1 << (j - 1);
          const pa = smin[j - 1], pb = smax[j - 1];
          const qa = new Float64Array(N), qb = new Float64Array(N);
          for (let i = 0; i + (1 << j) <= N; i++) {
            qa[i] = Math.min(pa[i], pa[i + h]);
            qb[i] = Math.max(pb[i], pb[i + h]);
          }
          smin.push(qa);
          smax.push(qb);
        }
        return { min: mn, max: mx, mean: sum / N, smin, smax };
      }
      function rebuild() {
        let t1, t2;
        if (conn === 'gen') {
          const T = 1 / fg;
          const g1 = table(genAt);
          t1 = { T, x: g1 };
          t2 = { T, x: lp(g1, T / N, TAU_RC) };
        } else if (conn === 'psu') {
          const x1 = table(psuAt);
          const x2 = new Float64Array(N);
          for (let i = 0; i < N; i++) x2[i] = PSU.reg + PSU.regR * ((x1[i] - (PSU.vpk - PSU.vr / 2)) / PSU.vr);
          t1 = { T: PSU.T, x: x1 };
          t2 = { T: PSU.T, x: x2 };
        } else {
          t1 = { T: 1e-3, x: table((p) => (p < 0.5 ? 5 : 0)) };
          t2 = { T: 1 / fg, x: table(genAt) };
        }
        tips = [t1, t2].map((t) => Object.assign(t, stats(t.x)));
        disp = tips.map((t, k) => {
          const c = chs[k];
          const dt = t.T / N;
          let y = t.x;
          if (c.probe === 10 && c.comp) {
            const l = lp(y, dt, TAU_P);
            const kc = c.comp * 0.07;
            y = y.map((v, i) => v + kc * (v - l[i]));
          }
          if (c.coup === 'ac') {
            const l = lp(y, dt, TAU_AC);
            y = y.map((v, i) => v - l[i]);
          } else if (c.coup === 'gnd') y = new Float64Array(N);
          const sc = c.pset / c.probe;
          y = y.map((v) => v * sc);
          return Object.assign({ T: t.T, y }, stats(y));
        });
        crossCache = null;
        dirty = false;
      }
      function valAt(d, t) {
        const p = t / d.T;
        const idx = (p - Math.floor(p)) * N;
        const i0 = Math.floor(idx) % N;
        const fr = idx - Math.floor(idx);
        return d.y[i0] + (d.y[(i0 + 1) % N] - d.y[i0]) * fr;
      }
      function rangeMM(d, a, b, acc) {
        if (b < a) return;
        const j = 31 - Math.clz32(b - a + 1);
        const i2 = b - (1 << j) + 1;
        const lo = Math.min(d.smin[j][a], d.smin[j][i2]);
        const hi = Math.max(d.smax[j][a], d.smax[j][i2]);
        if (lo < acc[0]) acc[0] = lo;
        if (hi > acc[1]) acc[1] = hi;
      }
      /** Min and max of channel d between times ta and tb. */
      function minMax(d, ta, tb) {
        const len = ((tb - ta) / d.T) * N;
        if (len >= N - 1) return [d.min, d.max];
        const va = valAt(d, ta), vb = valAt(d, tb);
        const acc = [Math.min(va, vb), Math.max(va, vb)];
        if (len < 1) return acc;
        const pa = ta / d.T;
        const s = (pa - Math.floor(pa)) * N;
        let i0 = Math.ceil(s), i1 = Math.floor(s + len);
        // the first whole sample may already lie in the next period: shift both ends together,
        // otherwise the wrap branch below would scan the whole table and draw a full-height spike
        if (i0 >= N) {
          i0 -= N;
          i1 -= N;
        }
        if (i1 < N) rangeMM(d, i0, i1, acc);
        else {
          rangeMM(d, i0, N - 1, acc);
          rangeMM(d, 0, Math.min(N - 1, i1 - N), acc);
        }
        return acc;
      }
      /** Fractional phases where the trigger source crosses the level on the chosen slope. */
      function crossings(d, lv, sl) {
        const out = [];
        const span = d.max - d.min;
        const hyst = Math.max(1e-9, span * 0.002);
        if (!(d.max - lv > hyst && lv - d.min > hyst)) return out;
        for (let i = 0; i < N; i++) {
          const a = d.y[i], b = d.y[(i + 1) % N];
          if (sl === 'rise' ? a < lv && b >= lv : a > lv && b <= lv) out.push((i + (lv - a) / (b - a)) / N);
        }
        return out;
      }
      function trigCross() {
        const key = src + '|' + level + '|' + slope;
        if (!crossCache || crossCache.key !== key) crossCache = { key, list: crossings(disp[src], level, slope) };
        return crossCache.list;
      }
      function acquire() {
        if (dirty) rebuild();
        const d = disp[src];
        const list = trigCross();
        if (list.length) {
          const n = Math.floor(tAcq / d.T);
          const ph0 = tAcq / d.T - n;
          let c = list.find((q) => q >= ph0);
          if (c == null) c = list[0] + 1;
          const tStar = (n + c) * d.T;
          const t0 = tStar - (5 + hpos) * tdiv();
          lastT0 = t0;
          return { t0, trig: true, roll: false };
        }
        if (mode === 'auto') return { t0: tAcq, trig: false, roll: true };
        return { t0: lastT0, trig: false, roll: false, wait: true };
      }

      /* ------------------------------------------------------------ geometry */
      function geom(w) {
        const o = { W: w };
        if (w >= 760) {
          o.wide = true;
          const H = Math.round(Math.min(540, Math.max(450, w * 0.47)));
          const pw = Math.max(340, Math.min(500, w * 0.4));
          let gw = w - pw - 60;
          let gh = H - 24 - 26 - 46 - 16;
          if (gw * 0.8 > gh) gw = gh * 1.25;
          else gh = gw * 0.8;
          o.bez = { x: 12, y: 12, w: gw + 20, h: H - 24 };
          o.grat = { x: 22, y: 12 + 26 + Math.max(0, (H - 24 - 26 - 46 - gh) / 2), w: gw, h: gh };
          o.pan = { x: o.bez.x + o.bez.w + 14, y: 12, w: w - (o.bez.x + o.bez.w + 14) - 12, h: H - 24 };
          o.H = H;
        } else {
          o.wide = false;
          const bw = Math.min(w - 16, 520);
          const gw = bw - 20;
          const gh = gw * 0.8;
          const bx = (w - bw) / 2;
          o.bez = { x: bx, y: 8, w: bw, h: gh + 26 + 46 + 10 };
          o.grat = { x: bx + 10, y: 8 + 26, w: gw, h: gh };
          const pw = Math.min(w - 16, 520);
          const ph = 372;
          o.pan = { x: (w - pw) / 2, y: o.bez.y + o.bez.h + 10, w: pw, h: ph };
          o.H = Math.round(o.pan.y + ph + 8);
        }
        o.grat.div = o.grat.w / 10;
        return o;
      }
      const c = ctx.canvas({ height: (w) => geom(w).H });
      const g = c.g;

      /* ------------------------------------------------------------ drawing: screen */
      const yOf = (k, v) => G.grat.y + G.grat.h / 2 - (v / vdiv(k) + chs[k].pos) * G.grat.div;
      const traceCol = (T, k) => (k === 0 ? T.trace1 : T.trace2);

      function drawTrace(T, k, t0, layers) {
        const d = disp[k];
        const r = G.grat;
        const n = Math.max(2, Math.round(r.w));
        const spp = (10 * tdiv()) / n; // seconds per pixel column
        const top = new Float64Array(n + 1), bot = new Float64Array(n + 1);
        let wide = 0;
        for (let i = 0; i <= n; i++) {
          const ta = t0 + (i - 0.5) * spp;
          const mm = minMax(d, ta, ta + spp);
          top[i] = yOf(k, mm[1]);
          bot[i] = yOf(k, mm[0]);
          if (bot[i] - top[i] > 3) wide++;
        }
        const X = (i) => r.x + (i / n) * r.w;
        g.save();
        g.beginPath();
        g.rect(r.x, r.y, r.w, r.h);
        g.clip();
        g.lineJoin = 'round';
        const col = traceCol(T, k);
        if (wide > n * 0.3) {
          // many cycles per pixel column: the trace becomes a band between its min and max
          const a = layers[layers.length - 1][0];
          g.beginPath();
          for (let i = 0; i <= n; i++) g.lineTo(X(i), top[i]);
          for (let i = n; i >= 0; i--) g.lineTo(X(i), bot[i] + 1);
          g.closePath();
          g.fillStyle = K.alpha(col, a * 0.75);
          g.fill();
        } else {
          const pts = [];
          let prev = null;
          for (let i = 0; i <= n; i++) {
            const x = X(i), ya = top[i], yb = bot[i];
            if (yb - ya < 1) {
              pts.push(x, (ya + yb) / 2);
              prev = (ya + yb) / 2;
            } else if (prev != null && Math.abs(prev - ya) < Math.abs(prev - yb)) {
              pts.push(x, ya, x, yb);
              prev = yb;
            } else {
              pts.push(x, yb, x, ya);
              prev = ya;
            }
          }
          layers.forEach(([alpha, width]) => {
            g.strokeStyle = K.alpha(col, alpha);
            g.lineWidth = width;
            g.beginPath();
            g.moveTo(pts[0], pts[1]);
            for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
            g.stroke();
          });
        }
        g.restore();
      }

      function drawScreen(T) {
        const b = G.bez;
        const r = G.grat;
        const dv = r.div;
        // bezel
        g.save();
        D.roundRect(g, b.x, b.y, b.w, b.h, 12);
        g.fillStyle = T.dark ? '#0b0f18' : '#2b3241';
        g.fill();
        g.restore();
        g.fillStyle = T.scopeBg;
        g.fillRect(r.x - 2, b.y + 4, r.w + 4, b.h - 8);
        // graticule
        g.save();
        g.strokeStyle = T.scopeGrid;
        g.lineWidth = 1;
        g.beginPath();
        for (let i = 0; i <= 10; i++) {
          g.moveTo(Math.round(r.x + i * dv) + 0.5, r.y);
          g.lineTo(Math.round(r.x + i * dv) + 0.5, r.y + r.h);
        }
        for (let j = 0; j <= 8; j++) {
          g.moveTo(r.x, Math.round(r.y + j * dv) + 0.5);
          g.lineTo(r.x + r.w, Math.round(r.y + j * dv) + 0.5);
        }
        g.stroke();
        // minor ticks on the center lines
        g.strokeStyle = K.alpha(T.scopeText, 0.55);
        g.beginPath();
        const mx = r.x + r.w / 2, my = r.y + r.h / 2;
        for (let i = 0; i <= 50; i++) {
          const x = Math.round(r.x + (i * dv) / 5) + 0.5;
          g.moveTo(x, my - 3);
          g.lineTo(x, my + 3);
        }
        for (let j = 0; j <= 40; j++) {
          const y = Math.round(r.y + (j * dv) / 5) + 0.5;
          g.moveTo(mx - 3, y);
          g.lineTo(mx + 3, y);
        }
        g.stroke();
        g.restore();

        // traces (ghosts first when rolling)
        const drawable = acq.t0 != null;
        if (drawable) {
          if (acq.roll && (10 * tdiv()) / disp[src].T <= 12) {
            // a free-running sweep: earlier sweeps started elsewhere on the wave and still glow faintly
            const step = 0.11 * Math.max(disp[src].T, 2 * tdiv());
            for (let i = 4; i >= 1; i--) [0, 1].forEach((k) => chs[k].on && drawTrace(T, k, acq.t0 - i * step, [[0.34 - 0.06 * i, 1.4]]));
          }
          [1, 0].forEach((k) => {
            if (chs[k].on) drawTrace(T, k, acq.t0, [[0.25, 4.5], [1, 1.7]]);
          });
        }
        if (acq.wait) {
          D.label(g, lastT0 == null ? 'Waiting for a trigger…' : 'Waiting for a trigger (last trace held)', r.x + r.w / 2, r.y + r.h / 2 - dv * 0.5, { align: 'center', size: 12, bold: true, color: T.scopeText, bg: K.alpha(T.scopeBg, 0.85), pad: 4 });
        }

        // ground markers on the left, off-screen arrows
        [0, 1].forEach((k) => {
          if (!chs[k].on) return;
          const col = traceCol(T, k);
          const y0 = yOf(k, 0);
          const yc = Math.max(r.y + 6, Math.min(r.y + r.h - 6, y0));
          g.save();
          g.fillStyle = col;
          g.beginPath();
          if (yc === y0) {
            g.moveTo(r.x - 2, yc - 6);
            g.lineTo(r.x + 8, yc);
            g.lineTo(r.x - 2, yc + 6);
          } else {
            const up = y0 < yc;
            g.moveTo(r.x - 1, yc + (up ? 4 : -4));
            g.lineTo(r.x + 5, yc + (up ? -4 : 4));
            g.lineTo(r.x + 11, yc + (up ? 4 : -4));
          }
          g.fill();
          g.restore();
          D.label(g, String(k + 1), r.x - 7, yc, { align: 'center', size: 9, bold: true, mono: true, color: col });
          // clipped trace warning
          const d = disp[k];
          const top = d.max / vdiv(k) + chs[k].pos;
          const bot = d.min / vdiv(k) + chs[k].pos;
          if (bot > 4.05 || top < -4.05) D.label(g, 'CH' + (k + 1) + (bot > 4.05 ? ' ▲ above the screen' : ' ▼ below the screen'), r.x + 14, bot > 4.05 ? r.y + 12 + k * 15 : r.y + r.h - 12 - k * 15, { size: 10.5, bold: true, color: col, bg: K.alpha(T.scopeBg, 0.85), pad: 2 });
          else if (top > 4.05 || bot < -4.05) D.label(g, 'CH' + (k + 1) + ' clipped', r.x + 14, top > 4.05 ? r.y + 12 + k * 15 : r.y + r.h - 12 - k * 15, { size: 10.5, bold: true, color: col, bg: K.alpha(T.scopeBg, 0.85), pad: 2 });
        });

        // trigger level marker (right edge) and trigger point (top edge)
        const tc = traceCol(T, src);
        const yl = yOf(src, level);
        const ylc = Math.max(r.y + 6, Math.min(r.y + r.h - 6, yl));
        g.save();
        g.fillStyle = tc;
        g.beginPath();
        g.moveTo(r.x + r.w + 2, ylc - 6);
        g.lineTo(r.x + r.w - 8, ylc);
        g.lineTo(r.x + r.w + 2, ylc + 6);
        g.fill();
        g.restore();
        D.label(g, 'T', r.x + r.w + 7, ylc, { align: 'center', size: 9, bold: true, mono: true, color: tc });
        const xt = r.x + (5 + hpos) * dv;
        if (xt >= r.x && xt <= r.x + r.w) {
          g.save();
          g.fillStyle = T.warn;
          g.beginPath();
          g.moveTo(xt - 5, r.y - 1);
          g.lineTo(xt + 5, r.y - 1);
          g.lineTo(xt, r.y + 7);
          g.fill();
          g.restore();
        }

        drawCursors(T);

        // top status strip
        const st = acq.trig ? ['Trig’d', T.good] : acq.roll ? ['AUTO — not triggered', T.warn] : ['WAIT', T.bad];
        const run = loop.running;
        let x = r.x;
        x += D.label(g, run ? 'RUN' : 'STOP', x, b.y + 15, { size: 10.5, bold: true, mono: true, color: run ? T.good : T.bad, bg: K.alpha(run ? T.good : T.bad, 0.18), pad: 3 }) + 10;
        D.label(g, st[0], x, b.y + 15, { size: 10.5, bold: true, color: st[1] });
        const trigTxt = 'CH' + (src + 1) + ' ' + (slope === 'rise' ? '↑' : '↓') + ' ' + ctx.fmt(level, 'V', { digits: 3 }) + '  ' + (mode === 'auto' ? 'AUTO' : 'NORM');
        D.label(g, trigTxt, r.x + r.w, b.y + 15, { align: 'right', size: 10.5, mono: true, color: tc });

        // bottom strip: scales, then measurements or a probe warning
        const yb1 = r.y + r.h + 15;
        let xb = r.x;
        [0, 1].forEach((k) => {
          const cc = chs[k];
          const txt = 'CH' + (k + 1) + ' ' + (cc.on ? ctx.fmt(vdiv(k), 'V', { digits: 3 }) + '/div ' + (cc.coup === 'dc' ? 'DC' : cc.coup === 'ac' ? 'AC' : 'GND') + ' ×' + cc.pset : 'off');
          xb += D.label(g, txt, xb, yb1, { size: G.wide ? 10.5 : 9.5, mono: true, bold: true, color: cc.on ? traceCol(T, k) : K.alpha(T.scopeText, 0.6) }) + (G.wide ? 16 : 9);
        });
        D.label(g, ctx.fmt(tdiv(), 's', { digits: 3 }) + '/div', r.x + r.w, yb1, { align: 'right', size: G.wide ? 10.5 : 9.5, mono: true, bold: true, color: T.scopeText });
        const yb2 = yb1 + 17;
        const mism = [0, 1].filter((k) => chs[k].on && chs[k].probe !== chs[k].pset);
        if (mism.length) {
          const k = mism[0];
          D.label(g, '⚠ CH' + (k + 1) + ': probe switch ×' + chs[k].probe + ' but channel set to ×' + chs[k].pset + ' — readings are ' + (chs[k].pset > chs[k].probe ? '10× too big' : '10× too small'), r.x, yb2, { size: G.wide ? 10.5 : 9, bold: true, color: T.warn });
        } else if (measure) {
          const parts = measText();
          let xm = r.x;
          parts.forEach((p) => {
            xm += D.label(g, p.text, xm, yb2, { size: G.wide ? 10.5 : 9, mono: true, color: p.color || T.scopeText }) + (G.wide ? 14 : 8);
          });
        }
      }

      /* ------------------------------------------------------------ cursors and measurements */
      function cursorVals() {
        const dT = Math.abs(cx[1] - cx[0]) * tdiv();
        const dV = Math.abs(cy[1] - cy[0]) * vdiv(cch);
        return { dT, dV, inv: dT > 0 ? 1 / dT : Infinity };
      }
      function drawCursors(T) {
        if (curs === 'off') return;
        const r = G.grat;
        const col = T.trace3;
        const cv = cursorVals();
        g.save();
        g.strokeStyle = col;
        g.lineWidth = 1.3;
        g.setLineDash([5, 4]);
        g.beginPath();
        [0, 1].forEach((i) => {
          if (curs === 'time') {
            const x = r.x + cx[i] * r.div;
            g.moveTo(x, r.y);
            g.lineTo(x, r.y + r.h);
          } else {
            const y = r.y + r.h / 2 - cy[i] * r.div;
            g.moveTo(r.x, y);
            g.lineTo(r.x + r.w, y);
          }
        });
        g.stroke();
        g.restore();
        [0, 1].forEach((i) => {
          if (curs === 'time') D.label(g, i ? 'B' : 'A', r.x + cx[i] * r.div + 4, r.y + r.h - 10, { size: 10, bold: true, color: col });
          else D.label(g, i ? 'B' : 'A', r.x + r.w - 12, r.y + r.h / 2 - cy[i] * r.div - 8, { size: 10, bold: true, color: col });
        });
        const lines = curs === 'time'
          ? ['ΔT = ' + ctx.fmt(cv.dT, 's', { digits: 3 }), '1/ΔT = ' + (isFinite(cv.inv) ? ctx.fmt(cv.inv, 'Hz', { digits: 3 }) : '—')]
          : ['ΔV = ' + ctx.fmt(cv.dV, 'V', { digits: 3 }) + ' (CH' + (cch + 1) + ')'];
        lines.forEach((t, i) => D.label(g, t, r.x + 8, r.y + 14 + i * 16, { size: 11, mono: true, bold: true, color: col, bg: K.alpha(T.scopeBg, 0.85), pad: 3 }));
      }
      function midCross(d) {
        const mid = (d.max + d.min) / 2;
        const out = [];
        if (d.max - d.min < 1e-9) return out;
        for (let i = 0; i < N; i++) {
          const a = d.y[i], b = d.y[(i + 1) % N];
          if (a < mid && b >= mid) out.push((i + (mid - a) / (b - a)) / N);
        }
        return out;
      }
      function dutyOf(d) {
        const mid = (d.max + d.min) / 2;
        let n = 0;
        for (let i = 0; i < N; i++) if (d.y[i] > mid) n++;
        return (100 * n) / N;
      }
      /** CH2 phase relative to CH1 in degrees (negative = CH2 lags), or null. */
      function phaseOf() {
        const a = disp[0], b = disp[1];
        if (Math.abs(a.T - b.T) > a.T * 1e-9) return null;
        const c1 = midCross(a), c2 = midCross(b);
        if (!c1.length || !c2.length) return null;
        let dd = c2[0] - c1[0];
        dd -= Math.round(dd);
        return -dd * 360;
      }
      function measText() {
        const T = ctx.theme();
        const out = [];
        const span = 10 * tdiv();
        [0, 1].forEach((k) => {
          if (!chs[k].on) return;
          const d = disp[k];
          const top = d.max / vdiv(k) + chs[k].pos, bot = d.min / vdiv(k) + chs[k].pos;
          const clip = top > 5 || bot < -5;
          const pp = clip ? '?' : ctx.fmt(d.max - d.min, 'V', { digits: 3 });
          const fr = span >= d.T && d.max - d.min > vdiv(k) * 0.2 ? ctx.fmt(1 / d.T, 'Hz', { digits: 4 }) : '?';
          out.push({ text: 'CH' + (k + 1) + ' ' + pp + 'pp  f ' + fr, color: traceCol(T, k) });
        });
        // a phase reading only means something when both channels come from the generator
        // (the probe-adjust terminal and the supply are not locked to it)
        if (conn === 'gen' && chs[0].on && chs[1].on && span >= disp[0].T) {
          const ph = phaseOf();
          if (ph != null) out.push({ text: 'Φ ' + (Math.abs(ph) < 0.05 ? '' : ph < 0 ? '−' : '+') + Math.abs(ph).toFixed(1) + '°', color: T.scopeText });
        }
        return out;
      }

      /* ------------------------------------------------------------ drawing: front panel */
      function block(T, x, y, w, h, title, color) {
        g.save();
        D.roundRect(g, x, y, w, h, 8);
        g.fillStyle = K.alpha(T.panel, T.dark ? 0.75 : 0.9);
        g.fill();
        g.strokeStyle = T.line;
        g.lineWidth = 1;
        g.stroke();
        g.restore();
        if (color) {
          g.fillStyle = color;
          g.fillRect(x + 8, y + 7, 9, 9);
        }
        D.label(g, title, x + (color ? 22 : 9), y + 12, { size: 10, bold: true, color: T.ink });
      }
      function knob(T, x, y, r, frac, label, value, act, color) {
        K.knob(g, x, y, r, frac, { label, value, color: color || T.accent, size: 9.5 });
        hits.push({ kind: 'knob', x, y, r, act });
      }
      function btn(T, x, y, w, h, text, on, act, color) {
        const rr = K.button(g, x, y, w, h, text, on, { color: color || T.accent, size: 9.5 });
        hits.push({ kind: 'btn', r: rr, act });
      }
      function chBlock(T, k, x, y, w, h) {
        const cc = chs[k];
        const col = k === 0 ? T.analog : T.field;
        block(T, x, y, w, h, 'CH' + (k + 1) + ' VERTICAL', traceCol(T, k));
        const r = Math.max(13, Math.min(18, w * 0.075));
        const ky = y + h * 0.56;
        const bw = Math.max(36, Math.min(70, w * 0.27));
        const cp = w < 220;
        const k1 = x + (cp ? 30 : Math.max(34, w * 0.17));
        const k2 = x + (cp ? 80 : Math.max(92, w * 0.45));
        knob(T, k1, ky, r, cc.vin / (VIN.length - 1), cp ? 'V/DIV' : 'VOLTS/DIV', ctx.fmt(vdiv(k), 'V', { digits: 3 }), (s) => setVin(k, cc.vin + s), col);
        knob(T, k2, ky, r, (cc.pos + 4) / 8, cp ? 'POS' : 'POSITION', (cc.pos > 0 ? '+' : '') + cc.pos.toFixed(1), (s) => setPos(k, cc.pos + s * 0.2), col);
        const bx = x + w - bw - 8;
        const bh = 20;
        const gap = Math.max(5, (h - 24 - 3 * bh) / 3);
        btn(T, bx, y + 22, bw, bh, cc.on ? 'ON' : 'OFF', cc.on, () => setOn(k, !cc.on), col);
        btn(T, bx, y + 22 + bh + gap, bw, bh, cc.coup.toUpperCase(), cc.coup !== 'dc', () => setCoup(k, cc.coup === 'dc' ? 'ac' : cc.coup === 'ac' ? 'gnd' : 'dc'), col);
        btn(T, bx, y + 22 + 2 * (bh + gap), bw, bh, (cp ? '×' : 'PROBE ×') + cc.pset, cc.pset === 10, () => setPset(k, cc.pset === 10 ? 1 : 10), col);
      }
      function horBlock(T, x, y, w, h) {
        block(T, x, y, w, h, 'HORIZONTAL');
        const r = Math.max(13, Math.min(18, w * 0.075));
        const ky = y + h * 0.56;
        const bw = Math.max(36, Math.min(70, w * 0.27));
        const cp = w < 220;
        knob(T, x + (cp ? 30 : Math.max(34, w * 0.17)), ky, r, tdivI / (TDIVS.length - 1), 'TIME/DIV', ctx.fmt(tdiv(), 's', { digits: 3 }), (s) => setTdiv(tdivI + s));
        knob(T, x + (cp ? 80 : Math.max(92, w * 0.45)), ky, r, (hpos + 5) / 10, 'H POS', (hpos > 0 ? '+' : '') + hpos.toFixed(1), (s) => setHpos(hpos + s * 0.5));
        const bx = x + w - bw - 8;
        const bh = 20;
        const gap = Math.max(5, (h - 24 - 3 * bh) / 3);
        btn(T, bx, y + 22, bw, bh, curs === 'off' ? 'CURS' : (cp ? '' : 'CURS ') + (curs === 'time' ? 'ΔT' : 'ΔV'), curs !== 'off', () => setCurs(curs === 'off' ? 'time' : curs === 'time' ? 'volt' : 'off'), T.trace3);
        btn(T, bx, y + 22 + bh + gap, bw, bh, 'MEAS', measure, () => setMeasure(!measure));
        btn(T, bx, y + 22 + 2 * (bh + gap), bw, bh, loop.running ? 'RUN' : 'STOP', loop.running, () => loop.toggle(), loop.running ? T.good : T.bad);
      }
      function trigBlock(T, x, y, w, h) {
        block(T, x, y, w, h, 'TRIGGER');
        const r = Math.max(13, Math.min(18, w * 0.075));
        const ky = y + h * 0.56;
        const bw = Math.max(36, Math.min(70, w * 0.27));
        const ld = level / vdiv(src);
        const cp = w < 220;
        knob(T, x + (cp ? 30 : Math.max(34, w * 0.17)), ky, r, (ld + 6) / 12, 'LEVEL', ctx.fmt(level, 'V', { digits: 3 }), (s) => setLevel(level + s * 0.2 * vdiv(src)), T.warn);
        const bx = x + w - bw - 8;
        const bx2 = x + Math.max(70, w * 0.32);
        const bh = 20;
        const gap = Math.max(5, (h - 24 - 3 * bh) / 3);
        const bw2 = bx - bx2 - 6;
        btn(T, bx, y + 22, bw, bh, (cp ? 'CH' : 'SRC CH') + (src + 1), true, () => setSrc(src ? 0 : 1), src ? T.field : T.analog);
        btn(T, bx, y + 22 + bh + gap, bw, bh, (cp ? '' : 'SLOPE ') + (slope === 'rise' ? '↑' : '↓'), true, () => setSlope(slope === 'rise' ? 'fall' : 'rise'), T.warn);
        btn(T, bx, y + 22 + 2 * (bh + gap), bw, bh, mode === 'auto' ? 'AUTO' : cp ? 'NORM' : 'NORMAL', true, () => setMode(mode === 'auto' ? 'normal' : 'auto'), T.warn);
        if (bw2 > 40) {
          // trigger status lamp
          const lit = acq.trig;
          const ly = y + h * 0.56;
          g.save();
          g.fillStyle = lit ? T.good : K.alpha(T.muted, 0.35);
          g.beginPath();
          g.arc(bx2 + bw2 / 2 + 6, ly - 6, 6, 0, TAU);
          g.fill();
          g.restore();
          D.label(g, "TRIG'D", bx2 + bw2 / 2 + 6, ly + 12, { align: 'center', size: 8.5, bold: true, color: T.muted });
        }
      }
      function genBlock(T, x, y, w, h) {
        block(T, x, y, w, h, 'FUNCTION GENERATOR');
        const lw = Math.max(170, Math.min(w * 0.56, 260));
        const lx = x + 9, ly = y + 21, lh = h - 29;
        g.save();
        D.roundRect(g, lx, ly, lw, lh, 5);
        g.fillStyle = T.dark ? '#102318' : '#d5e4c9';
        g.fill();
        g.strokeStyle = T.line;
        g.stroke();
        g.restore();
        const lcd = T.dark ? '#8df0b0' : '#1d3b22';
        const conGen = conn !== 'psu';
        D.label(g, WAVES[wave] + (wave === 'square' && duty !== 50 ? ' ' + duty + '%' : ''), lx + 8, ly + lh * 0.3, { size: 11, mono: true, bold: true, color: lcd });
        D.label(g, ctx.fmt(fg, 'Hz', { digits: 4 }), lx + lw - 8, ly + lh * 0.3, { align: 'right', size: 11, mono: true, bold: true, color: lcd });
        D.label(g, vpp.toFixed(2) + ' Vpp', lx + 8, ly + lh * 0.72, { size: 11, mono: true, bold: true, color: lcd });
        D.label(g, 'OFS ' + (ofs >= 0 ? '+' : '−') + Math.abs(ofs).toFixed(2) + ' V', lx + lw - 8, ly + lh * 0.72, { align: 'right', size: 11, mono: true, bold: true, color: lcd });
        if (!conGen) D.label(g, 'not connected', lx + lw / 2, ly + lh / 2, { align: 'center', size: 9, bold: true, color: T.warn, bg: K.alpha(T.panel, 0.9), pad: 2 });
        const bxs = lx + lw + 8;
        const avail = x + w - 8 - bxs;
        const bw = (avail - 6) / 2;
        const bh = Math.min(20, (lh - 8) / 3);
        const gp = (lh - 3 * bh) / 2;
        btn(T, bxs, ly, avail, bh, 'WAVE', false, () => setWave(wave === 'sine' ? 'square' : wave === 'square' ? 'triangle' : 'sine'), T.good);
        btn(T, bxs, ly + bh + gp, bw, bh, 'FREQ −', false, () => stepF(-1), T.good);
        btn(T, bxs + bw + 6, ly + bh + gp, bw, bh, 'FREQ +', false, () => stepF(1), T.good);
        btn(T, bxs, ly + 2 * (bh + gp), bw, bh, 'AMPL −', false, () => stepA(-1), T.good);
        btn(T, bxs + bw + 6, ly + 2 * (bh + gp), bw, bh, 'AMPL +', false, () => stepA(1), T.good);
      }
      function connBlock(T, x, y, w, h) {
        g.save();
        D.roundRect(g, x, y, w, h, 8);
        g.strokeStyle = K.alpha(T.line, 1);
        g.setLineDash([4, 3]);
        g.stroke();
        g.restore();
        const bw = 96;
        btn(T, x + w - bw - 6, y + (h - 20) / 2, bw, 20, 'MOVE PROBES', false, () => setConn(conn === 'gen' ? 'psu' : conn === 'psu' ? 'cal' : 'gen'));
        const cw = w - bw - 22;
        const one = (k, yy) => {
          g.fillStyle = traceCol(T, k);
          g.fillRect(x + 9, yy - 4, 8, 8);
          let s = 'CH' + (k + 1) + ' (×' + chs[k].probe + ' probe) → ' + CONN[conn]['ch' + (k + 1)];
          const sz = 9.5;
          g.font = sz + 'px ' + T.font;
          if (g.measureText(s).width > cw - 16) {
            while (s.length > 12 && g.measureText(s + '…').width > cw - 16) s = s.slice(0, -1);
            s = s.trim() + '…';
          }
          D.label(g, s, x + 22, yy, { size: sz, color: T.ink });
        };
        one(0, y + h * 0.3);
        one(1, y + h * 0.72);
      }
      function drawPanel(T) {
        hits = hits.filter((q) => q.kind === 'screen');
        const p = G.pan;
        const gap = 8;
        const colW = (p.w - gap) / 2;
        const conH = 40;
        const bh = Math.max(98, Math.min(160, (p.h - 96 - conH - 3 * gap) / 2));
        const genH = Math.max(96, Math.min(116, p.h - 2 * bh - conH - 3 * gap));
        let y = p.y;
        chBlock(T, 0, p.x, y, colW, bh);
        chBlock(T, 1, p.x + colW + gap, y, colW, bh);
        y += bh + gap;
        horBlock(T, p.x, y, colW, bh);
        trigBlock(T, p.x + colW + gap, y, colW, bh);
        y += bh + gap;
        genBlock(T, p.x, y, p.w, genH);
        y += genH + gap;
        connBlock(T, p.x, y, p.w, conH);
      }

      /* ------------------------------------------------------------ narration */
      function narrate() {
        const s = state();
        let m;
        const d = disp[src];
        if (!s.triggered && chs[src].coup === 'gnd') m = '**No trigger:** the trigger source CH' + (src + 1) + ' is set to GND, so it is a flat line that never crosses the level. Switch it back to DC or AC, or trigger from the other channel.';
        else if (!s.triggered && mode === 'normal') m = '**NORMAL mode, no trigger.** The level (' + ctx.fmt(level, 'V', { digits: 3 }) + ') is outside the CH' + (src + 1) + ' trace (' + ctx.fmt(d.min, 'V', { digits: 3 }) + ' to ' + ctx.fmt(d.max, 'V', { digits: 3 }) + '), so the scope never starts a sweep and only shows the last trace it caught. Bring LEVEL inside the trace, or use AUTO.';
        else if (!s.triggered) m = '**Not triggered — the trace rolls.** The level (' + ctx.fmt(level, 'V', { digits: 3 }) + ') is outside the CH' + (src + 1) + ' trace (' + ctx.fmt(d.min, 'V', { digits: 3 }) + ' to ' + ctx.fmt(d.max, 'V', { digits: 3 }) + '). AUTO mode sweeps anyway, but each sweep starts at a different point on the wave, so the picture slides and blurs. Turn LEVEL until the marker **T** sits inside the trace.';
        else if ([0, 1].some((k) => chs[k].on && chs[k].probe !== chs[k].pset)) {
          const k = [0, 1].find((q) => chs[q].on && chs[q].probe !== chs[q].pset);
          m = '**Probe setting mismatch on CH' + (k + 1) + '.** The probe itself is switched to ×' + chs[k].probe + ' but the channel thinks it is ×' + chs[k].pset + ', so every voltage the scope reports is ' + (chs[k].pset > chs[k].probe ? 'ten times too large' : 'ten times too small') + '. Make the two settings agree.';
        } else if (conn === 'psu' && chs[0].on && chs[0].coup === 'dc' && vdiv(0) < 2) m = '**The supply output is off the screen.** With DC coupling the trace shows the full ' + ctx.fmt(tips[0].mean, 'V', { digits: 3 }) + ', far above the top at ' + ctx.fmt(vdiv(0), 'V', { digits: 3 }) + '/div. To study the small ripple, switch CH1 to **AC coupling**: the DC part is blocked and the trace centers on 0 V, so you can use a sensitive V/div.';
        else if (conn === 'psu' && chs[0].on && chs[0].coup === 'dc') m = 'With **DC coupling** you see the supply\'s full level, about ' + ctx.fmt(tips[0].mean, 'V', { digits: 3 }) + ' — the ripple riding on it is far too small to measure at this V/div. Switch CH1 to **AC coupling** and turn VOLTS/DIV down to zoom in on the ripple.';
        else if ([0, 1].some((k) => chs[k].on && chs[k].coup !== 'gnd' && (disp[k].max / vdiv(k) + chs[k].pos > 4.05 || disp[k].min / vdiv(k) + chs[k].pos < -4.05))) {
          const k = [0, 1].find((q) => chs[q].on && (disp[q].max / vdiv(q) + chs[q].pos > 4.05 || disp[q].min / vdiv(q) + chs[q].pos < -4.05));
          m = '**CH' + (k + 1) + ' does not fit on the screen.** Turn its VOLTS/DIV up (or move it with POSITION) so the whole trace is visible — the scope cannot measure what is clipped off the screen.';
        } else if ([0, 1].some((k) => chs[k].on && chs[k].coup === 'gnd')) m = '**GND coupling** disconnects the input and shows a flat line at 0 V. Use it to see — and set with POSITION — where zero volts is on the screen, then switch back to DC.';
        else if (curs === 'time') m = '**Time cursors.** Drag lines **A** and **B** (or use the sliders) to two matching points, for example two rising zero crossings. ΔT is the time between them; if they span exactly one cycle, 1/ΔT is the frequency.';
        else if (curs === 'volt') m = '**Voltage cursors.** Put **A** on the top of the CH' + (cch + 1) + ' trace and **B** on the bottom: ΔV is then the peak-to-peak voltage.';
        else if (s.cyclesOnScreen > 12) m = '**Too many cycles** (about ' + Math.round(s.cyclesOnScreen) + ') are squeezed onto the screen. Turn TIME/DIV down until one to three cycles fill the width.';
        else if (s.cyclesOnScreen < 0.8) m = '**Less than one cycle** is on the screen. Turn TIME/DIV up to see a whole period, or keep it here to zoom in on an edge.';
        else if ([0, 1].some((k) => chs[k].on && chs[k].coup !== 'gnd' && (disp[k].max - disp[k].min) / vdiv(k) < 1.5)) m = '**The trace is small.** Turn VOLTS/DIV down so it is 4 to 8 divisions tall: the bigger it is, the more precisely you can read it.';
        else if (chs[0].probe === 10 && chs[0].comp && conn === 'cal') m = 'The square wave from the probe-adjust terminal should have flat tops. Here the edges ' + (chs[0].comp > 0 ? '**overshoot** — the probe is over-compensated' : 'are **rounded** — the probe is under-compensated') + '. Turn the trimmer on the probe until the tops are flat.';
        else m = '**Stable, triggered display.** Read it with the graticule: peak-to-peak = height in divisions × VOLTS/DIV; period = divisions for one cycle × TIME/DIV; frequency = 1 / period.';
        if (m !== lastNote) {
          lastNote = m;
          ctx.note(m);
        }
      }

      /* ------------------------------------------------------------ frame */
      function draw() {
        const T = ctx.theme();
        G = geom(c.W);
        c.clear();
        if (dirty) rebuild();
        acq = acquire();
        drawScreen(T);
        drawPanel(T);
        narrate();
        const st = acq.trig ? 'Triggered' : acq.roll ? 'Not triggered (rolling)' : 'Waiting';
        roSt.set(st);
        const cv = cursorVals();
        roCur.set(curs === 'off' ? '—' : curs === 'time' ? ctx.fmt(cv.dT, 's', { digits: 3 }) + '  (1/ΔT ' + (isFinite(cv.inv) ? ctx.fmt(cv.inv, 'Hz', { digits: 3 }) : '—') + ')' : ctx.fmt(cv.dV, 'V', { digits: 3 }));
      }
      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          if (dirty) rebuild();
          const d = disp[src];
          if (trigCross().length) tAcq += dt * 0.37;
          else if (mode === 'auto') tAcq += dt * 1.3 * Math.max(d.T, 2 * tdiv());
        }
        draw();
      });

      /* ------------------------------------------------------------ setters */
      function changed(rb) {
        if (rb) dirty = true;
        syncUi();
        loop.redraw();
        ctx.emit(state());
      }
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      function setVin(k, i) { chs[k].vin = clamp(i, 0, VIN.length - 1); changed(false); }
      function setPos(k, v) { chs[k].pos = clamp(Math.round(v * 10) / 10, -4, 4); changed(false); }
      function setOn(k, v) { chs[k].on = !!v; changed(false); }
      function setCoup(k, v) { chs[k].coup = v; changed(true); }
      function setPset(k, v) { chs[k].pset = v; changed(true); }
      function setProbe(k, v) { chs[k].probe = v; changed(true); }
      function setComp(k, v) { chs[k].comp = clamp(Math.round(v), -4, 4); changed(true); }
      function setTdiv(i) { tdivI = clamp(i, 0, TDIVS.length - 1); changed(false); }
      function setHpos(v) { hpos = clamp(Math.round(v * 10) / 10, -5, 5); changed(false); }
      function setLevel(v) { level = clamp(Number(v.toPrecision(4)), -6 * vdiv(src), 6 * vdiv(src)); if (Math.abs(level) < 1e-12) level = 0; changed(false); }
      function setSrc(k) { src = k; changed(false); }
      function setSlope(v) { slope = v; changed(false); }
      function setMode(v) { mode = v; changed(false); }
      function setCurs(v) { curs = v; changed(false); }
      function setMeasure(v) { measure = !!v; changed(false); }
      function setWave(v) { wave = v; changed(true); }
      function setConn(v) { conn = v; changed(true); }
      function stepF(s) { const i = K.nearestIndex(FREQS, fg); fg = FREQS[clamp(i + s, 0, FREQS.length - 1)]; changed(true); }
      function stepA(s) { const i = K.nearestIndex(AMPS, vpp); vpp = AMPS[clamp(i + s, 0, AMPS.length - 1)]; changed(true); }

      /** Put the time cursors on two rising mid-level crossings: CH1 and CH2 ('phase') or one CH1 cycle ('period'). */
      function cursorsAt(what) {
        if (dirty) rebuild();
        const a = acquire();
        if (a.t0 == null) return;
        const td = tdiv();
        const xs = (d) => {
          const list = midCross(d);
          const out = [];
          const n0 = Math.floor(a.t0 / d.T) - 1;
          for (let n = n0; n < n0 + 2 + Math.ceil((10 * td) / d.T) + 1; n++) list.forEach((q) => out.push(((n + q) * d.T - a.t0) / td));
          return out.filter((x) => x >= 0.1 && x <= 9.9).sort((p, q) => p - q);
        };
        const x1s = xs(disp[0]);
        if (!x1s.length) return;
        curs = 'time';
        cx[0] = x1s[0];
        if (what === 'phase') {
          const x2s = xs(disp[1]).filter((x) => x > x1s[0]);
          if (x2s.length) cx[1] = x2s[0];
        } else if (x1s.length > 1) cx[1] = x1s[1];
      }

      /* ------------------------------------------------------------ controls */
      ctx.playbar(loop);
      loop.onState(() => setTimeout(() => loop.redraw(), 0));
      const gS = ctx.group('Signal');
      const selConn = EL.ui.select({ label: 'Probes connected to', options: Object.keys(CONN).map((k) => [k, CONN[k].name]), value: conn, onChange: (v) => setConn(v) });
      const segWave = EL.ui.segmented({ label: 'Generator wave', options: [['sine', 'Sine'], ['square', 'Square'], ['triangle', 'Triangle']], value: wave, onChange: (v) => setWave(v) });
      const sFreq = EL.ui.slider({ label: 'Frequency', min: 0, max: FREQS.length - 1, step: 1, value: K.nearestIndex(FREQS, fg), fmt: (i) => ctx.fmt(Math.abs(FREQS[i] / fg - 1) < 0.06 ? fg : FREQS[i], 'Hz', { digits: 4 }), onInput: (i) => { fg = FREQS[i]; changed(true); } });
      const sAmp = EL.ui.slider({ label: 'Amplitude (p-p)', min: 0, max: AMPS.length - 1, step: 1, value: K.nearestIndex(AMPS, vpp), fmt: (i) => AMPS[i] + ' V', onInput: (i) => { vpp = AMPS[i]; changed(true); } });
      const sOfs = EL.ui.slider({ label: 'DC offset', min: -5, max: 5, step: 0.5, value: ofs, fmt: (v) => (v > 0 ? '+' : '') + v + ' V', onInput: (v) => { ofs = v; changed(true); } });
      const sDuty = EL.ui.slider({ label: 'Duty cycle', min: 10, max: 90, step: 5, value: duty, fmt: (v) => v + ' %', onInput: (v) => { duty = v; changed(true); } });
      gS.append(selConn, segWave, sFreq, sAmp, sOfs, sDuty);

      const chUi = [0, 1].map((k) => {
        const gr = ctx.group('Channel ' + (k + 1) + (k === 0 ? ' (yellow)' : ' (cyan)'));
        const cc = chs[k];
        const o = {};
        o.on = EL.ui.toggle({ label: 'CH' + (k + 1) + ' on', value: cc.on, onChange: (v) => setOn(k, v) });
        o.vd = EL.ui.select({ label: 'Volts/div', options: VIN.map((v, i) => [i, ctx.fmt(v * cc.pset, 'V', { digits: 3 })]), value: cc.vin, onChange: (v) => setVin(k, Number(v)) });
        o.pos = EL.ui.slider({ label: 'Position', min: -4, max: 4, step: 0.2, value: cc.pos, fmt: (v) => (v > 0 ? '+' : '') + Number(v).toFixed(1) + ' div', onInput: (v) => setPos(k, v) });
        o.coup = EL.ui.segmented({ label: 'Coupling', options: [['dc', 'DC'], ['ac', 'AC'], ['gnd', 'GND']], value: cc.coup, onChange: (v) => setCoup(k, v) });
        o.probe = EL.ui.segmented({ label: 'Switch on the probe', options: [['1', '×1'], ['10', '×10']], value: String(cc.probe), onChange: (v) => setProbe(k, Number(v)) });
        o.pset = EL.ui.segmented({ label: 'Channel probe setting', options: [['1', '×1'], ['10', '×10']], value: String(cc.pset), onChange: (v) => setPset(k, Number(v)) });
        gr.append(o.on, o.vd, o.pos, o.coup, o.probe, o.pset);
        if (k === 0) {
          o.comp = EL.ui.slider({ label: 'Probe trimmer (×10)', min: -4, max: 4, step: 1, value: cc.comp, fmt: (v) => (v > 0 ? '+' : '') + v + (Number(v) === 0 ? ' (correct)' : Number(v) > 0 ? ' (over)' : ' (under)'), onInput: (v) => setComp(0, v) });
          gr.append(o.comp);
        }
        o.group = gr;
        return o;
      });

      const gH = ctx.group('Horizontal');
      const selT = EL.ui.select({ label: 'Time/div', options: TDIVS.map((v, i) => [i, ctx.fmt(v, 's', { digits: 3 })]), value: tdivI, onChange: (v) => setTdiv(Number(v)) });
      const sH = EL.ui.slider({ label: 'Horizontal position', min: -5, max: 5, step: 0.1, value: hpos, fmt: (v) => (v > 0 ? '+' : '') + Number(v).toFixed(1) + ' div', onInput: (v) => setHpos(v) });
      gH.append(selT, sH);

      const gT = ctx.group('Trigger');
      const segSrc = EL.ui.segmented({ label: 'Source', options: [['0', 'CH1'], ['1', 'CH2']], value: String(src), onChange: (v) => setSrc(Number(v)) });
      const segSl = EL.ui.segmented({ label: 'Slope', options: [['rise', 'Rising'], ['fall', 'Falling']], value: slope, onChange: (v) => setSlope(v) });
      const segMode = EL.ui.segmented({ label: 'Mode', options: [['auto', 'Auto'], ['normal', 'Normal']], value: mode, onChange: (v) => setMode(v) });
      const sLev = EL.ui.slider({ label: 'Level', min: -6, max: 6, step: 0.1, value: level / vdiv(src), fmt: () => ctx.fmt(level, 'V', { digits: 3 }), onInput: (v) => setLevel(v * vdiv(src)) });
      gT.append(segSrc, segSl, segMode, sLev);

      const gC = ctx.group('Cursors and measurements');
      const segCurs = EL.ui.segmented({ label: 'Cursors', options: [['off', 'Off'], ['time', 'Time'], ['volt', 'Voltage']], value: curs, onChange: (v) => setCurs(v) });
      const segCch = EL.ui.segmented({ label: 'Voltage cursors on', options: [['0', 'CH1'], ['1', 'CH2']], value: String(cch), onChange: (v) => { cch = Number(v); changed(false); } });
      const sXA = EL.ui.slider({ label: 'Cursor A (time)', min: 0, max: 10, step: 0.02, value: cx[0], fmt: (v) => Number(v).toFixed(2) + ' div', onInput: (v) => { cx[0] = v; changed(false); } });
      const sXB = EL.ui.slider({ label: 'Cursor B (time)', min: 0, max: 10, step: 0.02, value: cx[1], fmt: (v) => Number(v).toFixed(2) + ' div', onInput: (v) => { cx[1] = v; changed(false); } });
      const sYA = EL.ui.slider({ label: 'Cursor A (voltage)', min: -4, max: 4, step: 0.02, value: cy[0], fmt: (v) => Number(v).toFixed(2) + ' div', onInput: (v) => { cy[0] = v; changed(false); } });
      const sYB = EL.ui.slider({ label: 'Cursor B (voltage)', min: -4, max: 4, step: 0.02, value: cy[1], fmt: (v) => Number(v).toFixed(2) + ' div', onInput: (v) => { cy[1] = v; changed(false); } });
      const tMeas = EL.ui.toggle({ label: 'Automatic measurements', value: measure, onChange: (v) => setMeasure(v) });
      gC.append(segCurs, segCch, sXA, sXB, sYA, sYB, tMeas);

      const roSt = ctx.readout('Trigger', { color: 'var(--c-good)' });
      const roCur = ctx.readout('Cursor reading', { color: 'var(--c-trace3, var(--c-field))' });

      function syncUi() {
        selConn.input.value = conn;
        segWave.set(wave);
        sFreq.set(K.nearestIndex(FREQS, fg));
        sAmp.set(K.nearestIndex(AMPS, vpp));
        sOfs.set(ofs);
        sDuty.set(duty);
        const genUsed = conn !== 'psu';
        [segWave, sFreq, sAmp, sOfs].forEach((e) => (e.style.display = genUsed ? '' : 'none'));
        sDuty.style.display = genUsed && wave === 'square' ? '' : 'none';
        chUi.forEach((o, k) => {
          const cc = chs[k];
          o.on.input.checked = cc.on;
          Array.from(o.vd.input.options).forEach((op, i) => (op.textContent = ctx.fmt(VIN[i] * cc.pset, 'V', { digits: 3 })));
          o.vd.input.value = String(cc.vin);
          o.pos.set(cc.pos);
          o.coup.set(cc.coup);
          o.probe.set(String(cc.probe));
          o.pset.set(String(cc.pset));
          [o.vd, o.pos, o.coup, o.probe, o.pset].forEach((e) => (e.style.display = cc.on ? '' : 'none'));
          if (o.comp) {
            o.comp.set(cc.comp);
            o.comp.style.display = cc.on && cc.probe === 10 ? '' : 'none';
          }
        });
        selT.input.value = String(tdivI);
        sH.set(hpos);
        segSrc.set(String(src));
        segSl.set(slope);
        segMode.set(mode);
        sLev.set(clamp(level / vdiv(src), -6, 6));
        segCurs.set(curs);
        segCch.set(String(cch));
        sXA.set(cx[0]);
        sXB.set(cx[1]);
        sYA.set(cy[0]);
        sYB.set(cy[1]);
        segCch.style.display = curs === 'volt' ? '' : 'none';
        sXA.style.display = sXB.style.display = curs === 'time' ? '' : 'none';
        sYA.style.display = sYB.style.display = curs === 'volt' ? '' : 'none';
        tMeas.input.checked = measure;
      }
      syncUi();

      /* ------------------------------------------------------------ pointer */
      let dragCursor = -1;
      function nearCursor(p) {
        if (curs === 'off' || !G) return -1;
        const r = G.grat;
        if (!K.hit(p, r, 6)) return -1;
        let best = -1, bd = 16;
        [0, 1].forEach((i) => {
          const d = curs === 'time' ? Math.abs(p.x - (r.x + cx[i] * r.div)) : Math.abs(p.y - (r.y + r.h / 2 - cy[i] * r.div));
          if (d < bd) { bd = d; best = i; }
        });
        return best;
      }
      function moveCursor(i, p) {
        const r = G.grat;
        if (curs === 'time') cx[i] = clamp(Math.round(((p.x - r.x) / r.div) * 50) / 50, 0, 10);
        else cy[i] = clamp(Math.round(((r.y + r.h / 2 - p.y) / r.div) * 50) / 50, -4, 4);
        changed(false);
      }
      function hitAt(p) {
        for (let i = hits.length - 1; i >= 0; i--) {
          const q = hits[i];
          if (q.kind === 'knob' && Math.hypot(p.x - q.x, p.y - q.y) <= q.r + 8) return q;
          if (q.kind === 'btn' && K.hit(p, q.r, 2)) return q;
        }
        return null;
      }
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const ci = nearCursor(p);
        if (ci >= 0) {
          dragCursor = ci;
          try { c.cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
          moveCursor(ci, p);
          return;
        }
        const q = hitAt(p);
        if (!q) return;
        if (q.kind === 'knob') q.act(p.x < q.x ? -1 : 1);
        else q.act();
        e.preventDefault();
      });
      c.cv.addEventListener('pointermove', (e) => {
        const p = c.pos(e);
        if (dragCursor >= 0) { moveCursor(dragCursor, p); return; }
        c.cv.style.cursor = nearCursor(p) >= 0 ? (curs === 'time' ? 'ew-resize' : 'ns-resize') : hitAt(p) ? 'pointer' : '';
      });
      const endDrag = () => (dragCursor = -1);
      c.cv.addEventListener('pointerup', endDrag);
      c.cv.addEventListener('pointercancel', endDrag);
      c.cv.addEventListener('wheel', (e) => {
        const q = hitAt(c.pos(e));
        if (!q || q.kind !== 'knob') return;
        e.preventDefault();
        q.act(e.deltaY < 0 ? 1 : -1);
      }, { passive: false });

      /* ------------------------------------------------------------ state */
      function state() {
        if (dirty) rebuild();
        const a = acquire();
        const cv = cursorVals();
        const ph = phaseOf();
        const out = {
          conn, wave, f: fg, vpp, offset: ofs, duty,
          tdiv: tdiv(), hpos, trigSrc: src ? 'ch2' : 'ch1', trigLevel: level, trigSlope: slope, trigMode: mode,
          triggered: a.trig, rolling: !a.trig && mode === 'auto', waiting: !a.trig && mode === 'normal',
          curs, cursCh: cch ? 'ch2' : 'ch1', x1: cx[0], x2: cx[1], y1: cy[0], y2: cy[1], dT: cv.dT, dV: cv.dV, measure,
          cyclesOnScreen: (10 * tdiv()) / disp[src].T,
          phaseDeg: ph, lagDeg: ph == null ? null : -ph, lagTime: ph == null ? null : (-ph / 360) * disp[0].T,
          rippleVpp: conn === 'psu' ? tips[0].max - tips[0].min : null, ch1Mean: tips[0].mean, ch2Mean: tips[1].mean,
          running: loop ? loop.running : true,
        };
        [0, 1].forEach((k) => {
          const n = k + 1, cc = chs[k], d = disp[k];
          out['on' + n] = cc.on;
          out['vdiv' + n] = vdiv(k);
          out['pos' + n] = cc.pos;
          out['coup' + n] = cc.coup;
          out['probe' + n] = cc.probe;
          out['pset' + n] = cc.pset;
          out['comp' + n] = cc.comp;
          out['ch' + n + 'Vpp'] = tips[k].max - tips[k].min; // true, at the probe tip
          out['ch' + n + 'Freq'] = 1 / tips[k].T;
          out['ch' + n + 'Period'] = tips[k].T;
          out['ch' + n + 'PP'] = d.max - d.min; // what the scope reports (probe setting, coupling)
          out['ch' + n + 'Duty'] = dutyOf(d);
          out['ch' + n + 'HeightDiv'] = (d.max - d.min) / vdiv(k);
          out['ch' + n + 'OnScreen'] = cc.on && d.max / vdiv(k) + cc.pos <= 4.05 && d.min / vdiv(k) + cc.pos >= -4.05;
        });
        return out;
      }

      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.conn && CONN[p.conn]) conn = p.conn;
          if (p.wave && WAVES[p.wave]) wave = p.wave;
          if (p.f != null) fg = clamp(Number(p.f), 1, 1e6);
          if (p.vpp != null) vpp = Number(p.vpp);
          if (p.offset != null) ofs = Number(p.offset);
          if (p.duty != null) duty = clamp(Number(p.duty), 1, 99);
          [0, 1].forEach((k) => {
            const n = k + 1, cc = chs[k];
            if (p['on' + n] != null) cc.on = !!p['on' + n];
            if (p['probe' + n] != null) cc.probe = Number(p['probe' + n]) === 1 ? 1 : 10;
            if (p['pset' + n] != null) cc.pset = Number(p['pset' + n]) === 1 ? 1 : 10;
            if (p['vdiv' + n] != null) cc.vin = K.nearestIndex(VIN, Number(p['vdiv' + n]) / cc.pset);
            if (p['pos' + n] != null) cc.pos = clamp(Number(p['pos' + n]), -4, 4);
            if (p['coup' + n] && ['dc', 'ac', 'gnd'].includes(p['coup' + n])) cc.coup = p['coup' + n];
            if (p['comp' + n] != null) cc.comp = clamp(Math.round(Number(p['comp' + n])), -4, 4);
          });
          if (p.tdiv != null) tdivI = K.nearestIndex(TDIVS, Number(p.tdiv));
          if (p.hpos != null) hpos = clamp(Number(p.hpos), -5, 5);
          if (p.trigSrc) src = p.trigSrc === 'ch2' ? 1 : 0;
          if (p.trigSlope) slope = p.trigSlope === 'fall' ? 'fall' : 'rise';
          if (p.trigMode) mode = p.trigMode === 'normal' ? 'normal' : 'auto';
          if (p.trigLevel != null) level = Number(p.trigLevel);
          if (p.curs && ['off', 'time', 'volt'].includes(p.curs)) curs = p.curs;
          if (p.cursCh) cch = p.cursCh === 'ch2' ? 1 : 0;
          ['x1', 'x2'].forEach((key, i) => { if (p[key] != null) cx[i] = clamp(Number(p[key]), 0, 10); });
          ['y1', 'y2'].forEach((key, i) => { if (p[key] != null) cy[i] = clamp(Number(p[key]), -4, 4); });
          if (p.measure != null) measure = !!p.measure;
          dirty = true;
          if (p.cursAt) cursorsAt(p.cursAt);
          if (p.run === true) loop.play();
          if (p.run === false) loop.pause();
          changed(true);
        },
        destroy() {},
      };
    },
  });
})();
