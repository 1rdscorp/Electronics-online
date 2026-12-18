/* Op-amp circuits III — sim: active-filter-bench (lab bench)
 * First-order RC + follower, second-order Sallen-Key (unity-gain or equal-component), fourth-order cascades,
 * a multiple-feedback band-pass and a notch (input minus band-pass). Bode magnitude and phase with a moving
 * test-frequency marker, the circuit with its component values, and the input and output on a small scope
 * (sine or square wave, so the step response of each filter type can be compared).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.oa3Kit;
  const TAU = Math.PI * 2;
  const RAD = Math.PI / 180;
  const FMIN = 1, FMAX = 1e6, NPOS = 1200; // test frequency slider: 6 decades, 200 positions per decade
  const CMIN = 10, CMAX = 1e5, NC = 800; // cutoff slider: 4 decades
  /** The sliders move on a log grid (200 positions per decade), which misses round values such as 60 Hz or 2 kHz.
   *  Where a grid value lies within half a grid step of a round value, use the round value instead. */
  const NICE = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10];
  function snapNice(v) {
    if (!(v > 0)) return v;
    const dec = Math.pow(10, Math.floor(Math.log10(v)));
    let best = v, err = Math.log(10) / 400; // half a grid step, as a ratio
    NICE.forEach((n) => {
      const e = Math.abs(Math.log(v / (n * dec)));
      if (e <= err) { err = e; best = n * dec; }
    });
    return best;
  }
  const GBW = 1e6; // op-amp gain-bandwidth product (741-class)
  const VSAT = 13;
  const DBMIN = -80, DBMAX = 20;
  // complex arithmetic for the multimeter's phasor solve
  const cre = (x) => ({ re: x, im: 0 });
  const cadd = (a, b) => ({ re: a.re + b.re, im: a.im + b.im });
  const csub = (a, b) => ({ re: a.re - b.re, im: a.im - b.im });
  const cmul = (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
  const cdiv = (a, b) => {
    const d = b.re * b.re + b.im * b.im || 1e-300;
    return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
  };

  const TYPE_NAMES = { lp: 'LOW-PASS', hp: 'HIGH-PASS', bp: 'BAND-PASS (multiple feedback)', notch: 'NOTCH (input − band-pass)' };

  EL.sim('active-filter-bench', {
    title: 'Active filter bench: Sallen-Key, band-pass and notch',
    kind: 'bench',
    category: 'analog',
    subcategory: 'op-amps',
    description: 'Design op-amp filters: first-, second- and fourth-order low- and high-pass (Bessel, Butterworth or Chebyshev), a multiple-feedback band-pass and a notch. Read the gain on the Bode plot and watch a sine or square wave go through.',
    howto:
      '* Choose the **Filter** type. For low- and high-pass choose the **Order** (1, 2 or 4 poles), the **Response** and the Sallen-Key **Form**; for band-pass and notch set the center frequency and **Q**.\n' +
      '* **Cutoff** puts the −3 dB point where you want it (for *Choose Q* it sets the natural frequency $f_0$ instead). The component values are worked out for you and shown under the circuit.\n' +
      '* Drag the **Test frequency** slider — or drag along either plot — to read the gain in dB and the phase at that frequency. The input is 1 V peak.\n' +
      '* Switch the scope input to a **square wave** to see the step response: Bessel barely overshoots, Butterworth a little, Chebyshev rings.\n' +
      '* The op-amp is a 741-class part (1 MHz gain-bandwidth, output limited to ±13 V), so a high-pass filter also falls off near 1 MHz.',
    defaults: { type: 'lp', order: 2, resp: 'butter', form: 'unity', fc: 1000, Q: 0.707, f: 1000, wave: 'sine' },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 760 ? Math.max(780, Math.min(860, w * 2.1)) : Math.min(540, Math.max(470, w * 0.4))) });
      const g = c.g;
      let type = ['lp', 'hp', 'bp', 'notch'].includes(params.type) ? params.type : 'lp';
      let order = [1, 2, 4].includes(Number(params.order)) ? Number(params.order) : 2;
      let resp = K.RESPONSES[params.resp] ? params.resp : 'butter';
      let form = params.form === 'equal' ? 'equal' : 'unity';
      let fc = Number(params.fc) || 1000;
      let Q = Number(params.Q) || 0.707;
      let f = Number(params.f) || 1000;
      let wave = params.wave === 'square' ? 'square' : 'sine';
      let ph = 0;
      let lastNote = '';
      let plotRects = null;
      let cache = null; // derived design, recomputed on change
      let sqCache = null;
      let mvCache = null; // the multimeter's rms values, recomputed when the design, test frequency or wave changes
      let meter = null; // those values while the schematic is drawn

      /* ------------------------------------------------------------ model */
      const isLH = () => type === 'lp' || type === 'hp';
      function fixRanges() {
        if (!isLH()) Q = K.clamp(Q, 1, 20);
        else Q = K.clamp(Q, 0.5, 10);
        if (order !== 2 && resp === 'q') resp = 'butter';
      }
      function design() {
        fixRanges();
        const stages = K.design({ type, order, resp, fc, Q, gainFor: form === 'equal' ? (q) => 3 - 1 / q : null });
        // a 741-class op-amp follower/amplifier has a closed-loop bandwidth of about GBW / gain: it matters for high-pass filters
        const passGain = isLH() ? stages.reduce((p, st) => p * (st.gain || 1), 1) : 1;
        const sim = stages.slice();
        if (type === 'hp') stages.forEach((st) => sim.push({ kind: 'pole', f0: GBW / Math.max(1, st.gain || 1) }));
                const f3 = isLH() ? K.find3dB(sim, type, fc, 20 * Math.log10(passGain)) : NaN;
        let peak = -1e9;
        if (isLH()) {
          for (let i = 0; i <= 400; i++) {
            const ff = (fc / 30) * Math.pow(900, i / 400);
            peak = Math.max(peak, K.dB(K.chainH(sim, ff)));
          }
        }
        cache = { stages, sim, passGain, passDb: 20 * Math.log10(passGain), f3, peakDb: isLH() ? peak - 20 * Math.log10(passGain) : 0 };
        sqCache = null;
      }
      const H = (ff) => K.chainH(cache.sim, ff);

      /** Component values for one Sallen-Key stage (R = 10 kΩ for low-pass, C = 10 nF for high-pass). */
      function skValues(st) {
        const w0 = TAU * st.f0;
        const q = st.Q;
        if (form === 'equal') {
          if (st.kind === 'lp') return { R1: 10e3, R2: 10e3, C1: 1 / (w0 * 10e3), C2: 1 / (w0 * 10e3), Ri: 10e3, Rf: 10e3 * (2 - 1 / q), K: 3 - 1 / q };
          return { C1: 10e-9, C2: 10e-9, R1: 1 / (w0 * 10e-9), R2: 1 / (w0 * 10e-9), Ri: 10e3, Rf: 10e3 * (2 - 1 / q), K: 3 - 1 / q };
        }
        if (st.kind === 'lp') return { R1: 10e3, R2: 10e3, C1: (2 * q) / (w0 * 10e3), C2: 1 / (2 * q * w0 * 10e3), K: 1 };
        return { C1: 10e-9, C2: 10e-9, R1: 1 / (2 * q * w0 * 10e-9), R2: (2 * q) / (w0 * 10e-9), K: 1 };
      }
      function mfbValues() {
        const C = 10e-9;
        const R3 = Q / (Math.PI * fc * C);
        const R1 = R3 / 2;
        const R2 = Q / (TAU * fc * C * (2 * Q * Q - 1));
        return { C, R1, R2, R3 };
      }

      /* ------------------------------------------------------------ multimeter */
      /** The parts of one drawn stage, in drawing order: first series part s1, second s2, shunt sh, feedback fb. */
      function stageNet(st) {
        const R = (val) => ({ R: true, val }), C = (val) => ({ R: false, val });
        if (st.kind === 'lp1') return { s1: R(10e3), sh: C(1 / (TAU * st.f0 * 10e3)) };
        if (st.kind === 'hp1') return { s1: C(10e-9), sh: R(1 / (TAU * st.f0 * 10e-9)) };
        const v = skValues(st);
        const net = st.kind === 'lp' ? { s1: R(v.R1), s2: R(v.R2), sh: C(v.C2), fb: C(v.C1) } : { s1: C(v.C1), s2: C(v.C2), sh: R(v.R2), fb: R(v.R1) };
        if (form === 'equal') Object.assign(net, { Ri: v.Ri, Rf: v.Rf });
        return net;
      }
      const adm = (p, w) => (p.R ? cre(1 / p.val) : { re: 0, im: w * p.val });
      /** Response of stage k alone, with the op-amp's own bandwidth for a high-pass, as in design(). */
      function stageResp(k, ff) {
        const st = cache.stages[k];
        const h = K.stageH(st, ff);
        return type === 'hp' ? cdiv(h, { re: 1, im: ff / (GBW / Math.max(1, st.gain || 1)) }) : h;
      }
      /** Fourier coefficients (peak phasors, sine reference) of one period of samples. */
      function harmonic(ys, n) {
        let re = 0, im = 0;
        ys.forEach((y, k) => {
          const a = (TAU * n * k) / ys.length;
          re += y * Math.cos(a);
          im -= y * Math.sin(a);
        });
        return { re: (2 * re) / ys.length, im: (2 * im) / ys.length };
      }
      /**
       * rms of every node and part for the scope's signal (1 V peak sine or ±1 V square at the test frequency), summed
       * over its harmonics. Each stage is solved with its input and output known; a clipped output is taken from the
       * scope trace itself.
       */
      function meterVals() {
        if (mvCache && mvCache.design === cache && mvCache.f === f && mvCache.wave === wave) return mvCache.vals;
        const acc = {};
        const add = (key, z) => (acc[key] = (acc[key] || 0) + (z.re * z.re + z.im * z.im) / 2);
        // the harmonics: n, input phasor X and, for a clipped output, the output phasor from the trace
        const list = [];
        let trace = null;
        if (wave === 'sine') {
          const h = H(f);
          if (K.cabs(h) > VSAT) {
            const mag = K.cabs(h), pa = K.carg(h) * RAD;
            trace = Array.from({ length: 256 }, (_, k) => K.clamp(mag * Math.sin((TAU * k) / 256 + pa), -VSAT, VSAT));
          }
          for (let n = 1; n <= (trace ? 127 : 1); n++) list.push({ n, X: { re: 0, im: n === 1 ? -1 : 0 } });
        } else {
          const pts = squareTrace();
          if (pts.some((p) => Math.abs(p[1]) >= VSAT - 1e-9)) trace = pts.slice(0, pts.length / 2).map((p) => p[1]);
          for (let n = 1; n <= 999; n++) {
            if (n % 2 || (trace && n < trace.length / 2)) list.push({ n, X: { re: 0, im: n % 2 ? -4 / (Math.PI * n) : 0 } });
          }
        }
        list.forEach(({ n, X }) => {
          const fn = n * f, w = TAU * fn;
          const forced = trace && n < trace.length / 2 ? harmonic(trace, n) : null;
          add('in', X);
          if (type === 'bp') {
            const m = mfbValues();
            const Vo = forced || cmul(X, stageResp(0, fn));
            const G1 = cre(1 / m.R1), G2 = cre(1 / m.R2), G3 = cre(1 / m.R3), Yc = { re: 0, im: w * m.C };
            // KCL at the − input (N) and at node A, with no current into the op-amp
            const a11 = Yc, a12 = cmul(cre(-1), cadd(Yc, G3)), b1 = cmul(cre(-1), cmul(G3, Vo));
            const a21 = cmul(cre(-1), cadd(cadd(G1, G2), cadd(Yc, Yc))), a22 = Yc, b2 = cmul(cre(-1), cadd(cmul(G1, X), cmul(Yc, Vo)));
            const det = csub(cmul(a11, a22), cmul(a12, a21));
            const VA = cdiv(csub(cmul(b1, a22), cmul(a12, b2)), det);
            const VN = cdiv(csub(cmul(a11, b2), cmul(b1, a21)), det);
            const parts = { R1: [csub(X, VA), G1], C2: [csub(VA, VN), Yc], R2: [VA, G2], R3: [csub(VN, Vo), G3], C1: [csub(VA, Vo), Yc] };
            Object.keys(parts).forEach((k) => {
              add(k + '.v', parts[k][0]);
              add(k + '.i', cmul(parts[k][0], parts[k][1]));
            });
            add('A', VA);
            add('N', VN);
            add('out', Vo);
            return;
          }
          let Vi = X;
          cache.stages.forEach((st, k) => {
            const net = stageNet(st);
            const last = k === cache.stages.length - 1;
            const Vo = last && forced ? forced : cmul(Vi, stageResp(k, fn));
            const pre = k + '.';
            const part = (key, v, Y) => {
              add(pre + key + '.v', v);
              add(pre + key + '.i', cmul(v, Y));
            };
            const Y1 = adm(net.s1, w), Ysh = adm(net.sh, w);
            if (net.s2) {
              const Y2 = adm(net.s2, w), Yfb = adm(net.fb, w);
              // KCL at the + input (B) and at node A, with the output known
              const m = cdiv(cadd(Y2, Ysh), Y2);
              const VB = cdiv(cadd(cmul(Y1, Vi), cmul(Yfb, Vo)), csub(cmul(m, cadd(cadd(Y1, Y2), Yfb)), Y2));
              const VA = cmul(m, VB);
              part('s1', csub(Vi, VA), Y1);
              part('s2', csub(VA, VB), Y2);
              part('sh', VB, Ysh);
              part('fb', csub(VA, Vo), Yfb);
              add(pre + 'A', VA);
              add(pre + 'B', VB);
            } else {
              const VB = cdiv(cmul(Y1, Vi), cadd(Y1, Ysh));
              part('s1', csub(Vi, VB), Y1);
              part('sh', VB, Ysh);
              add(pre + 'B', VB);
            }
            if (net.Rf) {
              const Vm = cmul(Vo, cre(net.Ri / (net.Ri + net.Rf)));
              part('Rf', csub(Vo, Vm), cre(1 / net.Rf));
              part('Ri', Vm, cre(1 / net.Ri));
              add(pre + 'm', Vm);
            }
            add(pre + 'out', Vo);
            Vi = Vo;
          });
        });
        const vals = {};
        Object.keys(acc).forEach((k) => (vals[k] = Math.sqrt(acc[k])));
        mvCache = { design: cache, f, wave, vals };
        return vals;
      }
      /** Multimeter options for a part (key) and a node (wire potential). */
      const mPart = (key, p) => Object.assign(p.R ? { ohms: p.val } : { i: 0 }, { vac: meter[key + '.v'], iac: meter[key + '.i'] });
      const mNode = (key) => ({ vac: meter[key] });

      /* ------------------------------------------------------------ layout */
      function layout() {
        const W = c.W, H_ = c.H;
        if (W >= 760) {
          const lw = Math.round(K.clamp(W * 0.41, 330, 500));
          const sh = Math.round(H_ * 0.52);
          const mh = Math.round((H_ - 12) * 0.6);
          return {
            narrow: false,
            sch: { x: 6, y: 6, w: lw - 6, h: sh - 8 },
            wav: { x: 6, y: sh + 2, w: lw - 6, h: H_ - sh - 8 },
            mag: { x: lw + 8, y: 6, w: W - lw - 14, h: mh },
            pha: { x: lw + 8, y: mh + 12, w: W - lw - 14, h: H_ - mh - 18 },
          };
        }
        const sh = 214, wh = 168;
        const mh = Math.round((H_ - sh - wh - 16) * 0.6);
        return {
          narrow: true,
          sch: { x: 4, y: 4, w: W - 8, h: sh - 6 },
          mag: { x: 4, y: sh + 2, w: W - 8, h: mh },
          pha: { x: 4, y: sh + mh + 8, w: W - 8, h: H_ - sh - mh - wh - 14 },
          wav: { x: 4, y: H_ - wh - 2, w: W - 8, h: wh - 2 },
        };
      }
      function plotRange() {
        let lo = fc / 100, hi = fc * 100;
        if (lo < FMIN) { hi *= FMIN / lo; lo = FMIN; }
        if (hi > FMAX) { lo /= hi / FMAX; hi = FMAX; }
        return { lo, hi };
      }

      /* ------------------------------------------------------------ schematic pieces */
      const colOf = (k) => (k === 'R' ? 'analog' : 'good');
      function part(T, kind, x1, y1, x2, y2, s, o) {
        const len = Math.hypot(x2 - x1, y2 - y1);
        if (kind === 'R') D.resistor(g, x1, y1, x2, y2, Object.assign({ len: Math.min(40 * s, len - 6), color: T.analog, width: 2.2 }, o));
        else D.capacitor(g, x1, y1, x2, y2, Object.assign({ color: T.good, gap: 8 * s, plate: 11 * s }, o));
      }
      function lab(T, txt, x, y, kind, s, align) {
        D.label(g, txt, x, y, { size: Math.max(10, 12 * s), bold: true, color: T[colOf(kind)], align: align || 'center' });
      }
      function term(T, x, y) {
        g.save();
        g.fillStyle = T.simBg;
        g.strokeStyle = T.wire;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(x, y, 3.6, 0, TAU);
        g.fill();
        g.stroke();
        g.restore();
      }
      /**
       * One stage: kind 'lp'|'hp' second order (Sallen-Key), 'lp1'|'hp1' first order. Box (x, y, w, h).
       * Returns the input and output points.
       */
      function drawStage(T, st, x, y, w, h, s, showIn, showOut, names, k) {
        const wc = T.wire;
        const net = stageNet(st);
        const pre = (k || 0) + '.';
        const mp = (key) => mPart(pre + key, net[key]);
        const mn = (key) => mNode(pre + key);
        const second = st.kind === 'lp' || st.kind === 'hp';
        const equal = second && form === 'equal';
        const opW = 50 * s, opH = 50 * s;
        const xop = x + w - opW - (showOut ? 40 : 12) * s;
        const yc = y + 62 * s + Math.max(0, (h - 150 * s) / 2);
        const pins = D.opamp(g, xop, yc, { w: opW, h: opH, flip: true, supplies: false });
        const yP = pins.inP[1];
        const xin = x + 6;
        const xB = xop - 30 * s;
        const xm = xop - 10 * s;
        const xA = second ? xin + (xB - xin) * 0.5 : xB;
        const xOc = pins.out[0] + 10 * s;
        const xo = xOc + (showOut ? 20 : 2) * s;
        const isLP = st.kind === 'lp' || st.kind === 'lp1';
        const ser = isLP ? 'R' : 'C';
        const shu = isLP ? 'C' : 'R';
        const fs = Math.max(10, 12 * s);
        if (showIn) term(T, xin, yP);
        D.meterWire(g, [[xin, yP], [xin + 2, yP]], k ? mNode('0.out') : mNode('in')); // the input terminal
        // series parts, labels above the line
        if (second) {
          part(T, ser, xin + 2, yP, xA, yP, s, mp('s1'));
          part(T, ser, xA, yP, xB, yP, s, mp('s2'));
          lab(T, ser + names[0], (xin + xA) / 2, yP - 15 * s, ser, s);
          lab(T, ser + names[1], (xA + xB) / 2, yP - 15 * s, ser, s);
        } else {
          part(T, ser, xin + 2, yP, xB, yP, s, mp('s1'));
          lab(T, ser, (xin + xB) / 2, yP - 15 * s, ser, s);
        }
        D.wire(g, [[xB, yP], pins.inP], Object.assign({ color: wc, width: 2 }, mn('B')));
        // shunt part from the + input node to ground
        const yGnd = yP + 46 * s;
        part(T, shu, xB, yP, xB, yGnd, s, mp('sh'));
        lab(T, shu + (second ? names[1] : ''), xB - (shu === 'C' ? 16 : 11) * s, (yP + yGnd) / 2, shu, s, 'right');
        D.ground(g, xB, yGnd + 8);
        D.dot(g, xB, yP, 3, wc);
        // second order: the feedback part runs along the top, from node A to the output
        if (second) {
          const yTop = yc - opH / 2 - 20 * s;
          D.wire(g, [[xA, yP], [xA, yTop]], Object.assign({ color: wc, width: 2 }, mn('A')));
          const mid = (xA + xOc) / 2;
          const half = Math.min(30 * s, (xOc - xA) / 2 - 4);
          D.wire(g, [[xA, yTop], [mid - half, yTop]], Object.assign({ color: wc, width: 2 }, mn('A')));
          part(T, shu, mid - half, yTop, mid + half, yTop, s, mp('fb'));
          D.wire(g, [[mid + half, yTop], [xOc, yTop], [xOc, yc]], Object.assign({ color: wc, width: 2 }, mn('out')));
          lab(T, shu + names[0], mid, yTop - 15 * s, shu, s);
          D.dot(g, xA, yP, 3, wc);
        }
        // negative feedback: a wire (follower) or the Rf / Ri divider that sets the gain K
        const yFb = yc + opH / 2 + 12 * s;
        if (equal) {
          D.wire(g, [pins.inM, [xm, pins.inM[1]], [xm, yFb]], Object.assign({ color: wc, width: 2 }, mn('m')));
          part(T, 'R', xOc, yFb, xm, yFb, s * 0.8, mPart(pre + 'Rf', { R: true, val: net.Rf }));
          D.wire(g, [[xOc, yFb], [xOc, yc]], Object.assign({ color: wc, width: 2 }, mn('out')));
          D.label(g, 'R_f', (xm + xOc) / 2 + 8 * s, yFb + 15 * s, { size: fs - 1, bold: true, color: T.analog, align: 'left' });
          const yRi = yFb + 30 * s;
          part(T, 'R', xm, yFb, xm, yRi, s * 0.75, mPart(pre + 'Ri', { R: true, val: net.Ri }));
          D.label(g, 'R_i', xm + 8 * s, (yFb + yRi) / 2 + 4 * s, { size: fs - 1, bold: true, color: T.analog, align: 'left' });
          D.ground(g, xm, yRi + 8);
          D.dot(g, xm, yFb, 3, wc);
        } else {
          D.wire(g, [pins.inM, [xm, pins.inM[1]], [xm, yFb], [xOc, yFb], [xOc, yc]], Object.assign({ color: wc, width: 2 }, mn('out')));
        }
        D.wire(g, [pins.out, [xo, yc]], Object.assign({ color: wc, width: 2 }, mn('out')));
        D.dot(g, xOc, yc, 3, wc);
        if (showOut) term(T, xo, yc);
        return { inp: [xin, yP], out: [xo, yc], outLab: showOut ? [xOc + 5 * s, yc - 15 * s] : null };
      }

      function drawMFB(T, b) {
        const wc = T.wire;
        const s = b.narrow ? 0.85 : 1;
        const opW = 52 * s, opH = 52 * s;
        const xop = b.x + b.w - opW - 48;
        const yc = b.y + b.h * 0.62;
        const pins = D.opamp(g, xop, yc, { w: opW, h: opH, supplies: false });
        const yM = pins.inM[1];
        const xin = b.x + 12;
        const xA = xin + (xop - xin) * 0.45;
        const xN = xop - 14;
        const xo = b.x + b.w - 12;
        const xfb = pins.out[0] + 10;
        const m = mfbValues();
        const mp = (key) => mPart(key, key[0] === 'R' ? { R: true, val: m[key] } : { R: false, val: m.C });
        term(T, xin, yM);
        D.meterWire(g, [[xin, yM], [xin + 2, yM]], mNode('in')); // the input terminal
        part(T, 'R', xin + 2, yM, xA, yM, s, mp('R1'));
        lab(T, 'R_1', (xin + xA) / 2, yM + 18, 'R', s);
        part(T, 'C', xA, yM, xN, yM, s, mp('C2'));
        lab(T, 'C_2', (xA + xN) / 2, yM + 20, 'C', s);
        D.wire(g, [[xN, yM], pins.inM], Object.assign({ color: wc, width: 2 }, mNode('N')));
        const yG = Math.min(b.y + b.h - 14, yM + 52 * s);
        part(T, 'R', xA, yM, xA, yG, s, mp('R2'));
        lab(T, 'R_2', xA - 10, (yM + yG) / 2, 'R', s, 'right');
        D.ground(g, xA, yG + 8);
        // + input to ground
        D.wire(g, [pins.inP, [xop - 10, pins.inP[1]], [xop - 10, pins.inP[1] + 12]], { color: wc, width: 2 });
        D.ground(g, xop - 10, pins.inP[1] + 20);
        // two feedback paths
        const y1 = yc - opH / 2 - 16 * s, y2 = y1 - 34 * s;
        D.wire(g, [[xN, yM], [xN, y1]], Object.assign({ color: wc, width: 2 }, mNode('N')));
        part(T, 'R', xN, y1, xfb, y1, s, mp('R3'));
        lab(T, 'R_3', (xN + xfb) / 2, y1 - 16, 'R', s);
        D.wire(g, [[xA, yM], [xA, y2]], Object.assign({ color: wc, width: 2 }, mNode('A')));
        part(T, 'C', xA, y2, xfb, y2, s, mp('C1'));
        lab(T, 'C_1', (xA + xfb) / 2, y2 - 18, 'C', s);
        D.wire(g, [[xfb, y2], [xfb, yc]], Object.assign({ color: wc, width: 2 }, mNode('out')));
        D.wire(g, [pins.out, [xo, yc]], Object.assign({ color: wc, width: 2 }, mNode('out')));
        [[xA, yM], [xN, yM], [xfb, y1], [xfb, yc]].forEach((p) => D.dot(g, p[0], p[1], 3, wc));
        term(T, xo, yc);
        return { inp: [xin, yM], out: [xo, yc], outLab: [xfb + 5, yc - 15] };
      }

      function box(T, x, y, w, h, title, sub, col) {
        g.save();
        D.roundRect(g, x, y, w, h, 7);
        g.fillStyle = T.panel;
        g.fill();
        g.strokeStyle = col || T.ink;
        g.lineWidth = 1.8;
        g.stroke();
        g.restore();
        D.label(g, title, x + w / 2, y + (sub ? h / 2 - 8 : h / 2), { align: 'center', size: 12, bold: true, color: col || T.ink });
        if (sub) D.label(g, sub, x + w / 2, y + h / 2 + 9, { align: 'center', size: 10.5, mono: true, color: T.muted });
      }

      function drawNotch(T, b) {
        const wc = T.wire;
        const xin = b.x + 14, xo = b.x + b.w - 14;
        const yMain = b.y + b.h * 0.72;
        const yBp = b.y + 58;
        const bw = Math.min(150, b.w * 0.36);
        const xBp = b.x + b.w * 0.3;
        const xSum = b.x + b.w * 0.74;
        term(T, xin, yMain);
        D.wire(g, [[xin, yMain], [xSum - 16, yMain]], { color: wc, width: 2 });
        D.wire(g, [[xin + 20, yMain], [xin + 20, yBp], [xBp, yBp]], { color: wc, width: 2 });
        D.dot(g, xin + 20, yMain, 3, wc);
        box(T, xBp, yBp - 22, bw, 44, 'Band-pass', 'gain 1 at f₀', T.accent);
        D.wire(g, [[xBp + bw, yBp], [xSum, yBp], [xSum, yMain - 16]], { color: wc, width: 2 });
        // subtractor circle
        g.save();
        g.fillStyle = T.panel;
        g.strokeStyle = T.ink;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(xSum, yMain, 16, 0, TAU);
        g.fill();
        g.stroke();
        g.restore();
        D.label(g, 'Σ', xSum, yMain + 1, { align: 'center', size: 15, bold: true });
        D.label(g, '+', xSum - 24, yMain - 10, { align: 'center', size: 13, bold: true, color: T.pos });
        D.label(g, '−', xSum + 10, yMain - 26, { align: 'center', size: 15, bold: true, color: T.neg });
        D.arrow(g, xSum + 16, yMain, xo - 4, yMain, { color: wc, width: 2, head: 8 });
        term(T, xo, yMain);
        D.label(g, 'difference amplifier', xSum, yMain + 30, { align: 'center', size: 10.5, color: T.muted });
        return { inp: [xin, yMain], out: [xo, yMain] };
      }

      function drawSchematic(T, b) {
        const name = TYPE_NAMES[type];
        const sub = isLH() ? (order === 1 ? ' — 1st order' : ' — ' + (order === 2 ? '2nd' : '4th') + '-order Sallen-Key, ' + (form === 'equal' ? 'equal-component' : 'unity-gain')) : '';
        K.panel(g, b.x, b.y, b.w, b.h, { title: name + sub });
        const inner = { x: b.x + 4, y: b.y + 30, w: b.w - 8, h: b.h - 52, narrow: b.w < 420 };
        meter = type === 'notch' ? null : meterVals();
        let io;
        if (type === 'bp') io = drawMFB(T, inner);
        else if (type === 'notch') io = drawNotch(T, inner);
        else if (order === 4) {
          if (inner.w >= 420) {
            const hw = inner.w / 2;
            const s4 = K.clamp(Math.min(inner.h / 160, hw / 250), 0.7, 0.9);
            const a = drawStage(T, cache.stages[0], inner.x, inner.y, hw + 6, inner.h, s4, true, false, ['₁', '₂']);
            const bb = drawStage(T, cache.stages[1], inner.x + hw - 2, inner.y, hw + 2, inner.h, s4, false, true, ['₃', '₄'], 1);
            D.wire(g, [a.out, bb.inp], Object.assign({ color: T.wire, width: 2 }, mNode('0.out')));
            io = { inp: a.inp, out: bb.out };
          } else {
            const yM = inner.y + inner.h * 0.5;
            const bw = (inner.w - 100) / 2; // room either side for the V_in and V_out labels
            term(T, inner.x + 8, yM);
            D.wire(g, [[inner.x + 8, yM], [inner.x + 36, yM]], { color: T.wire, width: 2 });
            cache.stages.forEach((st, i) => {
              const bx = inner.x + 36 + i * (bw + 26);
              box(T, bx, yM - 30, bw, 60, 'Stage ' + (i + 1), 'Q = ' + K.num(st.Q, 3), T.accent);
              D.arrow(g, bx + bw, yM, bx + bw + 24, yM, { color: T.wire, width: 2, head: 7 });
            });
            term(T, inner.x + inner.w - 6, yM);
            io = { inp: [inner.x + 8, yM], out: [inner.x + inner.w - 6, yM] };
          }
        } else io = drawStage(T, cache.stages[0], inner.x, inner.y, inner.w, inner.h, K.clamp(Math.min(inner.h / 160, inner.w / 300), 0.78, 1.2), true, true, ['₁', '₂']);
        D.label(g, 'V_{in}', io.inp[0], io.inp[1] - 16, { size: 11.5, bold: true, color: T.trace1, align: 'left' });
        // V_out sits just right of the last vertical feedback wire, so the wire never runs through it
        if (io.outLab) D.label(g, 'V_{out}', io.outLab[0], io.outLab[1], { size: 11.5, bold: true, color: T.trace2, align: 'left' });
        else D.label(g, 'V_{out}', io.out[0], io.out[1] - 16, { size: 11.5, bold: true, color: T.trace2, align: 'right' });
        // component values
        let vals = '';
        const E = (v, u) => K.eng(v, u, 3);
        if (type === 'bp') {
          const m = mfbValues();
          vals = 'R₁ ' + E(m.R1, 'Ω') + '  R₂ ' + E(m.R2, 'Ω') + '  R₃ ' + E(m.R3, 'Ω') + '  C₁ = C₂ ' + E(m.C, 'F');
        } else if (type === 'notch') vals = 'f₀ = ' + E(fc, 'Hz') + '   Q = ' + K.num(Q, 3) + '   BW = ' + E(fc / Q, 'Hz');
        else if (order === 1) vals = (type === 'lp' ? 'R 10 kΩ  C ' + E(1 / (TAU * fc * 10e3), 'F') : 'C 10 nF  R ' + E(1 / (TAU * fc * 10e-9), 'Ω')) + '  (follower)';
        else {
          const parts = cache.stages.map((st) => {
            const v = skValues(st);
            const pre = order === 4 ? 'Q ' + K.num(st.Q, 3) + ': ' : '';
            if (type === 'lp') return pre + (form === 'equal' ? 'R ' + E(v.R1, 'Ω') + ', C ' + E(v.C1, 'F') + ', K ' + K.num(v.K, 3) : (order === 4 ? 'C ' + E(v.C1, 'F') + ' / ' + E(v.C2, 'F') : 'C₁ ' + E(v.C1, 'F') + ', C₂ ' + E(v.C2, 'F')));
            return pre + (form === 'equal' ? 'C ' + E(v.C1, 'F') + ', R ' + E(v.R1, 'Ω') + ', K ' + K.num(v.K, 3) : (order === 4 ? 'R ' + E(v.R1, 'Ω') + ' / ' + E(v.R2, 'Ω') : 'R₁ ' + E(v.R1, 'Ω') + ', R₂ ' + E(v.R2, 'Ω')));
          });
          vals = (type === 'lp' ? (form === 'equal' ? '' : 'R = 10 kΩ; ') : form === 'equal' ? '' : 'C = 10 nF; ') + parts.join('   ');
        }
        let size = 10.5;
        let lines = [vals];
        g.save();
        g.font = size + 'px ' + T.mono;
        while (size > 8.5 && g.measureText(vals).width > b.w - 16) {
          size -= 0.5;
          g.font = size + 'px ' + T.mono;
        }
        // still too long (fourth order on a phone): one stage per line
        const cut = vals.indexOf('   ');
        if (g.measureText(vals).width > b.w - 16 && cut > 0) lines = [vals.slice(0, cut), vals.slice(cut + 3)];
        g.restore();
        lines.forEach((ln, i) => D.label(g, ln, b.x + 8, b.y + b.h - 10 - (lines.length - 1 - i) * (size + 4), { size, mono: true, color: T.muted }));
      }

      /* ------------------------------------------------------------ Bode plots */
      function drawBode(T, Lo) {
        const pr = plotRange();
        const h = H(f);
        const N = Math.max(300, Math.round(Lo.mag.w * 1.4));
        const bm = Lo.mag;
        K.panel(g, bm.x, bm.y, bm.w, bm.h, { title: 'BODE PLOT — gain' });
        const rm = { x: bm.x + 50, y: bm.y + 40, w: bm.w - 64, h: bm.h - 62 };
        const am = K.logAxes(g, rm, { fmin: pr.lo, fmax: pr.hi, y: [DBMIN, DBMAX], ticksY: 5, fmtY: (v) => (v > 0 ? '+' : '') + Math.round(v) + ' dB', xLabel: 'f, log scale' });
        const ref = isLH() ? cache.passDb : 0;
        K.dashed(g, rm.x, am.Y(ref - 3), rm.x + rm.w, am.Y(ref - 3), K.alpha(T.warn, 0.85), [6, 4], 1.2);
        K.tag(g, '−3 dB', type === 'hp' ? rm.x + rm.w - 4 : rm.x + 4, am.Y(ref - 3) + 10, { align: type === 'hp' ? 'right' : 'left', size: 10, color: T.warn, bold: true });
        K.dashed(g, am.X(fc), rm.y, am.X(fc), rm.y + rm.h, K.alpha(T.accent, 0.55), [3, 4], 1.1);
        g.save();
        g.beginPath();
        g.rect(rm.x, rm.y, rm.w, rm.h);
        g.clip();
        g.strokeStyle = T.accent;
        g.lineWidth = 2.6;
        g.beginPath();
        const fs = [];
        for (let i = 0; i <= N; i++) fs.push(pr.lo * Math.pow(pr.hi / pr.lo, i / N));
        if (!isLH()) {
          // a high-Q notch or peak is narrower than the spacing of the samples: add points that close in on f0
          fs.push(fc);
          for (let j = 0; j <= 16; j++) {
            const d = Math.pow(2, -j) / (2 * Q);
            fs.push(fc * Math.exp(d), fc * Math.exp(-d));
          }
          fs.sort((p, q) => p - q);
        }
        fs.forEach((ff, i) => {
          if (ff < pr.lo || ff > pr.hi) return;
          const y = am.Y(Math.max(DBMIN - 5, K.dB(H(ff))));
          i ? g.lineTo(am.X(ff), y) : g.moveTo(am.X(ff), y);
        });
        g.stroke();
        g.restore();
        if (isLH()) {
          const fx = type === 'lp' ? fc * 12 : fc / 12;
          const yy = am.Y(Math.max(DBMIN + 6, K.dB(H(fx))));
          if (fx > pr.lo && fx < pr.hi) {
            const txt = (type === 'lp' ? '−' : '+') + 20 * order + ' dB/decade';
            g.save();
            g.font = '600 10.5px ' + T.font;
            const tw = g.measureText(txt).width;
            g.restore();
            let tx = am.X(fx) + (type === 'lp' ? 10 : -10);
            if (type === 'lp') tx = Math.min(tx, rm.x + rm.w - tw - 6);
            else tx = Math.max(tx, rm.x + tw + 6);
            K.tag(g, txt, tx, Math.max(rm.y + 12, yy - 14), { align: type === 'lp' ? 'left' : 'right', size: 10.5, color: T.muted, bold: true });
          }
        }
        // phase
        const bp = Lo.pha;
        K.panel(g, bp.x, bp.y, bp.w, bp.h, { title: 'BODE PLOT — phase' });
        const rp = { x: bp.x + 50, y: bp.y + 34, w: bp.w - 64, h: bp.h - 56 };
        const ap = K.logAxes(g, rp, { fmin: pr.lo, fmax: pr.hi, y: [-180, 180], ticksY: 4, fmtY: (v) => (v > 0 ? '+' : '') + Math.round(v) + '°' });
        g.save();
        g.beginPath();
        g.rect(rp.x, rp.y, rp.w, rp.h);
        g.clip();
        g.strokeStyle = T.field;
        g.lineWidth = 2.3;
        g.beginPath();
        let prev = null;
        for (let i = 0; i <= N; i++) {
          const ff = pr.lo * Math.pow(pr.hi / pr.lo, i / N);
          const a = K.carg(H(ff));
          const x = ap.X(ff), y = ap.Y(a);
          if (prev != null && Math.abs(a - prev) > 150) g.moveTo(x, y);
          else i ? g.lineTo(x, y) : g.moveTo(x, y);
          prev = a;
        }
        g.stroke();
        g.restore();
        K.dashed(g, ap.X(fc), rp.y, ap.X(fc), rp.y + rp.h, K.alpha(T.accent, 0.55), [3, 4], 1.1);
        // marker
        const inside = f >= pr.lo && f <= pr.hi;
        const gd = K.dB(h);
        const pa = K.carg(h);
        [[am, rm, K.clamp(gd, DBMIN, DBMAX), (gd < DBMIN ? '< −80' : K.num(gd, 3)) + ' dB', T.accent], [ap, rp, pa, K.ang(pa), T.field]].forEach(([ax, r, v, txt, col]) => {
          if (!inside) {
            const left = f < pr.lo;
            const ex = left ? r.x + 6 : r.x + r.w - 6;
            D.arrow(g, left ? ex + 22 : ex - 22, r.y + 14, ex, r.y + 14, { color: T.analog, width: 2, head: 7 });
            return;
          }
          const x = ax.X(f);
          g.save();
          g.strokeStyle = K.alpha(T.analog, 0.85);
          g.lineWidth = 1.4;
          g.beginPath();
          g.moveTo(x, r.y);
          g.lineTo(x, r.y + r.h);
          g.stroke();
          g.restore();
          const y = ax.Y(v);
          D.dot(g, x, y, 5.5, T.analog);
          const right = x < r.x + r.w * 0.62;
          K.tag(g, txt, right ? x + 9 : x - 9, K.clamp(y - 13, r.y + 10, r.y + r.h - 10), { align: right ? 'left' : 'right', size: 11, mono: true, bold: true, color: col });
        });
        D.label(g, 'test ' + ctx.fmt(f, 'Hz', { digits: 4 }), bm.x + bm.w - 10, bm.y + 13, { align: 'right', size: 11.5, mono: true, bold: true, color: T.analog });
        plotRects = { mag: { r: rm, ax: am }, pha: { r: rp, ax: ap } };
      }

      /* ------------------------------------------------------------ scope */
      /** Steady-state square-wave response over two periods (simulated once per change). */
      function squareTrace() {
        if (sqCache && sqCache.f === f) return sqCache.pts;
        const NP = 500;
        const T0 = 1 / f;
        const dt = T0 / NP;
        let settle = 0;
        cache.sim.forEach((st) => {
          const w = TAU * st.f0;
          settle = Math.max(settle, st.Q ? (2 * st.Q) / w : 1 / w);
        });
        const nper = Math.round(K.clamp(Math.ceil((8 * settle) / T0), 3, 240));
        const step = K.makeStepper(cache.sim, dt);
        const pts = [];
        for (let k = 0; k < nper * NP; k++) {
          const u = k % NP < NP / 2 ? 1 : -1;
          const y = step(u);
          if (k >= (nper - 2) * NP) pts.push([(k - (nper - 2) * NP) * dt, K.clamp(y, -VSAT, VSAT)]);
        }
        sqCache = { f, pts };
        return pts;
      }
      function drawWaves(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'SCOPE — input (yellow) and output (cyan)' });
        const r = { x: b.x + 10, y: b.y + 24, w: b.w - 20, h: b.h - 34 };
        const h = H(f);
        const mag = K.cabs(h);
        const span = 2 / f;
        const sq = wave === 'square' ? squareTrace() : null;
        const peakOut = Math.min(VSAT, sq ? sq.reduce((m, p) => Math.max(m, Math.abs(p[1])), 1) : mag);
        const vpd = [0.5, 1, 2, 5].find((v) => Math.max(1, peakOut) <= 3.9 * v) || 5;
        const traces = [];
        if (wave === 'sine') {
          const pa = K.carg(h) * RAD;
          traces.push({ fn: (t) => Math.sin(TAU * f * t + ph), color: T.trace1, vPerDiv: vpd });
          traces.push({ fn: (t) => K.clamp(mag * Math.sin(TAU * f * t + ph + pa), -VSAT, VSAT), color: T.trace2, vPerDiv: vpd });
        } else {
          const pts = sq;
          traces.push({ points: pts.map(([t]) => [t, Math.floor(t * f * 2 + 1e-6) % 2 === 0 ? 1 : -1]), color: T.trace1, vPerDiv: vpd, width: 1.6 });
          traces.push({ points: pts, color: T.trace2, vPerDiv: vpd });
        }
        D.scope(g, r, { divX: 8, divY: 8, tSpan: span, traces });
        D.label(g, vpd + ' V/div   ' + ctx.fmt(span / 8, 's') + '/div', r.x + r.w - 6, r.y + 11, { align: 'right', size: 10, mono: true, color: T.scopeText, bg: K.alpha(T.scopeBg, 0.8), pad: 2 });
        if (mag > VSAT) D.label(g, 'OUTPUT CLIPPING', r.x + 8, r.y + r.h - 11, { size: 10.5, bold: true, color: T.bad, bg: K.alpha(T.scopeBg, 0.85), pad: 2 });
      }

      /* ------------------------------------------------------------ narration */
      function narrate() {
        const gd = K.dB(H(f));
        let s;
        if (isLH()) {
          const rel = gd - cache.passDb;
          const r = type === 'lp' ? f / cache.f3 : cache.f3 / f;
          if (Math.abs(rel + 3.01) < 0.3) s = '**At the −3 dB point** (' + ctx.fmt(cache.f3, 'Hz') + '): the output is 0.707 of its passband value, half the power.';
          else if (r < 0.3) s = '**Passband.** At ' + ctx.fmt(f, 'Hz') + ' the gain is ' + K.num(gd, 3) + ' dB' + (form === 'equal' && order > 1 ? ' — the equal-component form amplifies by K, so the passband sits above 0 dB' : '') + '. The op-amp drives the output from a low impedance, so a load here would not change the response.';
          else if (r > 4) s = '**Stopband.** Every tenfold step ' + (type === 'lp' ? 'up' : 'down') + ' in frequency costs another **' + 20 * order + ' dB** — 20 dB for each pole (each RC pair). At ' + ctx.fmt(f, 'Hz') + ' the gain is ' + K.num(gd, 3) + ' dB.' + (type === 'hp' && f > 2e5 ? ' Near 1 MHz the op-amp itself runs out of gain, so a real high-pass filter is really a very wide band-pass.' : '');
          else s = order === 1 ? 'Around cutoff a single RC section bends gently from flat to −20 dB/decade.' : (resp === 'cheby' ? '**Chebyshev:** the passband ripples by 1 dB, but the knee is the sharpest of the three.' : resp === 'bessel' ? '**Bessel:** the knee is soft and the gain starts falling well before the −3 dB point, but every frequency is delayed by almost the same time, so pulses keep their shape.' : resp === 'butter' ? '**Butterworth:** as flat as possible in the passband, then a clean bend into the roll-off.' : 'With Q = ' + K.num(Q, 3) + (Q > 0.75 ? ' the stage peaks by ' + K.num(cache.peakDb, 2) + ' dB near $f_0$ — too much Q makes a filter ring.' : ' the response is well damped: no peak, but a soft knee.'));
          if (wave === 'square' && (type === 'lp' ? f > cache.f3 / 4 : f < cache.f3 * 4)) s += ' To see the step response of each edge, set the test frequency about ten times ' + (type === 'lp' ? 'below' : 'above') + ' the cutoff.';
          else if (wave === 'square') s += ' On the scope: ' + (cache.peakDb > 0.5 ? 'the output **rings** after each edge.' : resp === 'bessel' || (resp === 'q' && Q < 0.6) ? 'the edges are rounded with almost no overshoot.' : 'a small overshoot after each edge.');
        } else if (type === 'bp') {
          s = Math.abs(f / fc - 1) < 0.02 ? '**At the center frequency** the gain is 0 dB and the output is inverted (180°) — the multiple-feedback circuit is an inverting amplifier. Bandwidth = $f_0/Q$ = ' + ctx.fmt(fc / Q, 'Hz') + '.' : 'Away from $f_0$ the gain falls on both sides at 20 dB/decade. Raise **Q** to narrow the band: BW = $f_0/Q$ = ' + ctx.fmt(fc / Q, 'Hz') + '.';
        } else {
          s = Math.abs(f / fc - 1) < 0.02 ? '**In the notch:** the band-pass output equals the input here, so the difference is (almost) zero — ' + K.num(gd, 3) + ' dB. (Real parts never match perfectly, so a real notch is 40–60 dB deep, not infinitely deep.) Set $f_0$ to 60 Hz and this removes power-line hum (50 Hz where the line frequency is 50 Hz).' : 'Away from the notch the band-pass passes almost nothing, so the output is just the input (0 dB). The notch is ' + ctx.fmt(fc / Q, 'Hz') + ' wide between its −3 dB points.';
        }
        if (s !== lastNote) {
          lastNote = s;
          ctx.note(s);
        }
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const Lo = layout();
        drawSchematic(T, Lo.sch);
        drawBode(T, Lo);
        drawWaves(T, Lo.wav);
        narrate();
        const h = H(f);
        roFc.set(isLH() ? (Number.isFinite(cache.f3) ? ctx.fmt(cache.f3, 'Hz') : '—') : ctx.fmt(fc, 'Hz'));
        roQ.set(isLH() ? (order === 1 ? '—' : cache.stages.map((st) => K.num(st.Q, 3)).join(', ')) : K.num(Q, 3) + ' (BW ' + ctx.fmt(fc / Q, 'Hz') + ')');
        roDb.set(K.num(K.dB(h), 3) + ' dB');
        roPh.set(K.ang(K.carg(h)));
        roPass.set(isLH() ? (K.num(cache.passDb, 3) + ' dB, ' + (type === 'lp' ? '−' : '+') + 20 * order + ' dB/dec') : type === 'bp' ? '0 dB at f₀, 20 dB/dec' : '0 dB');
      }
      const loop = ctx.loop((dt) => {
        if (dt > 0) ph += dt * 0.5 * TAU;
        draw();
      });

      /* ------------------------------------------------------------ controls */
      ctx.playbar(loop, { reset: () => { ph = 0; } });
      const gF = ctx.group('Filter design');
      const segType = ctx.segmented({ label: 'Type', group: gF, options: [['lp', 'Low-pass'], ['hp', 'High-pass'], ['bp', 'Band-pass'], ['notch', 'Notch']], value: type, onChange: (x) => { const was = isLH(); type = x; if (was && !isLH() && Q < 1.5) Q = 5; if (!was && isLH()) Q = 0.707; changed(); } });
      const segOrder = ctx.segmented({ label: 'Order', group: gF, options: [['1', '1st'], ['2', '2nd'], ['4', '4th']], value: String(order), onChange: (x) => { order = Number(x); changed(); } });
      const segResp = ctx.segmented({ label: 'Response', group: gF, options: [['bessel', 'Bessel'], ['butter', 'Butterworth'], ['cheby', 'Chebyshev'], ['q', 'Choose Q']], value: resp, onChange: (x) => { resp = x; changed(); } });
      const segForm = ctx.segmented({ label: 'Sallen-Key form', group: gF, options: [['unity', 'Unity gain'], ['equal', 'Equal components']], value: form, onChange: (x) => { form = x; changed(); } });
      const sFc = ctx.slider({ label: 'Cutoff', group: gF, min: 0, max: NC, step: 1, value: K.logPos(fc, CMIN, CMAX, NC), fmt: (p) => ctx.fmt(K.logPos(fc, CMIN, CMAX, NC) === p ? fc : snapNice(K.logVal(p, CMIN, CMAX, NC)), 'Hz', { digits: 3 }), onInput: (p) => { fc = snapNice(K.logVal(p, CMIN, CMAX, NC)); changed(); } });
      const sQ = ctx.slider({ label: 'Q', group: gF, min: 0.5, max: 20, step: 0.01, value: Q, fmt: (v) => K.num(v, 3), onInput: (v) => { Q = v; changed(); } });
      const gT = ctx.group('Test signal');
      const sF = ctx.slider({ label: 'Test frequency', group: gT, min: 0, max: NPOS, step: 1, value: K.logPos(f, FMIN, FMAX, NPOS), fmt: (p) => ctx.fmt(K.logPos(f, FMIN, FMAX, NPOS) === p ? f : snapNice(K.logVal(p, FMIN, FMAX, NPOS)), 'Hz', { digits: 4 }), onInput: (p) => { f = snapNice(K.logVal(p, FMIN, FMAX, NPOS)); changed(true); } });
      const segWave = ctx.segmented({ label: 'Scope input', group: gT, options: [['sine', 'Sine'], ['square', 'Square']], value: wave, onChange: (x) => { wave = x; changed(true); } });
      const roFc = ctx.readout('−3 dB frequency', { color: 'var(--c-accent)' });
      const roQ = ctx.readout('Stage Q');
      const roDb = ctx.readout('Gain at test f', { color: 'var(--c-accent)' });
      const roPh = ctx.readout('Phase', { color: 'var(--c-field)' });
      const roPass = ctx.readout('Passband, roll-off');
      function sync() {
        const lh = isLH();
        segOrder.style.display = lh ? '' : 'none';
        segResp.style.display = lh && order > 1 ? '' : 'none';
        segForm.style.display = lh && order > 1 ? '' : 'none';
        sQ.style.display = !lh || (order === 2 && resp === 'q') ? '' : 'none';
        // the 'Choose Q' option only exists for a single second-order stage
        const qBtn = segResp.querySelector('[data-value="q"]') || Array.from(segResp.querySelectorAll('button')).find((bb) => /Choose/.test(bb.textContent));
        if (qBtn) qBtn.style.display = order === 2 ? '' : 'none';
        const labEl = sFc.querySelector('.ctl-label');
        if (labEl) labEl.innerHTML = EL.inline(!lh ? 'Center frequency $f_0$' : order === 2 && resp === 'q' ? 'Natural frequency $f_0$' : 'Cutoff $f_c$ (−3 dB)');
        const qLab = sQ.querySelector('.ctl-label');
        if (qLab) qLab.innerHTML = EL.inline(lh ? 'Stage Q' : 'Q (sets the bandwidth)');
        roFc.label(lh ? '−3 dB frequency' : 'Center $f_0$');
        roQ.label(lh ? 'Stage Q' : 'Q and bandwidth');
      }
      function changed(onlyF) {
        if (!onlyF) {
          design();
          segResp.set(resp);
          sQ.set(Q);
        }
        else if (wave === 'square') sqCache = sqCache && sqCache.f === f ? sqCache : null;
        sync();
        lastNote = '';
        loop.redraw();
        ctx.emit(state());
      }
      design();
      sync();

      /* pointer: drag on either Bode plot to move the test frequency */
      let drag = false;
      const fromPointer = (e) => {
        if (!plotRects) return false;
        const p = c.pos(e);
        const hit = [plotRects.mag, plotRects.pha].find((q) => p.x >= q.r.x - 4 && p.x <= q.r.x + q.r.w + 4 && p.y >= q.r.y - 4 && p.y <= q.r.y + q.r.h + 4);
        if (!hit && !drag) return false;
        const q = hit || plotRects.mag;
        const ff = K.clamp(q.ax.F(K.clamp(p.x, q.r.x, q.r.x + q.r.w)), FMIN, FMAX);
        const pos = K.logPos(ff, FMIN, FMAX, NPOS);
        f = snapNice(K.logVal(pos, FMIN, FMAX, NPOS));
        sF.set(pos);
        changed(true);
        return true;
      };
      c.cv.addEventListener('pointerdown', (e) => {
        if (fromPointer(e)) {
          drag = true;
          try { c.cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        }
      });
      c.cv.addEventListener('pointermove', (e) => { if (drag) fromPointer(e); });
      c.cv.addEventListener('pointerup', () => (drag = false));
      c.cv.addEventListener('pointercancel', () => (drag = false));

      function state() {
        const h = H(f);
        return {
          type, order, resp, form, fc, Q, f, wave,
          f3db: isLH() ? cache.f3 : null,
          f0: type === 'bp' || type === 'notch' ? fc : null,
          BW: type === 'bp' || type === 'notch' ? fc / Q : null,
          stageQ: cache.stages.map((st) => st.Q || null),
          passDb: isLH() ? cache.passDb : 0,
          peakDb: cache.peakDb,
          rolloff: isLH() ? 20 * order : 20,
          gain: K.cabs(h), gainDb: K.dB(h), phase: K.carg(h), vin: 1, vout: Math.min(VSAT, K.cabs(h)),
        };
      }
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.type && TYPE_NAMES[p.type]) { type = p.type; segType.set(type); }
          if (p.order != null && [1, 2, 4].includes(Number(p.order))) { order = Number(p.order); segOrder.set(String(order)); }
          if (p.resp && K.RESPONSES[p.resp]) { resp = p.resp; segResp.set(resp); }
          if (p.form) { form = p.form === 'equal' ? 'equal' : 'unity'; segForm.set(form); }
          if (p.fc != null) { fc = K.clamp(Number(p.fc), CMIN, CMAX); sFc.set(K.logPos(fc, CMIN, CMAX, NC)); }
          if (p.Q != null) { Q = Number(p.Q); sQ.set(Q); }
          if (p.f != null) { f = K.clamp(Number(p.f), FMIN, FMAX); sF.set(K.logPos(f, FMIN, FMAX, NPOS)); }
          if (p.wave) { wave = p.wave === 'square' ? 'square' : 'sine'; segWave.set(wave); }
          changed();
        },
        destroy() {},
      };
    },
  });
})();
