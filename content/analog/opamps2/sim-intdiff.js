/* Op-amp circuits — sim: integrator-differentiator-scope (lab bench)
 * A function generator (50 Ω output) drives an op-amp integrator or differentiator. The circuit is solved in
 * the time domain (400 steps per period) with an op-amp that saturates at ±13.5 V and slews at 0.5 V/µs, so
 * drift into saturation, the leak resistor that cures it, the spikes of a differentiator and the noise it
 * amplifies all come out of the same model. A small Bode plot shows the gain against frequency.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.oa2Kit;
  const U = EL.util;
  const TAU = Math.PI * 2;
  const NSP = 400; // samples per period
  const RGEN = 50; // generator output resistance, Ω
  const SR = 0.5e6; // slew rate, V/s
  const GBW = 1e6; // gain–bandwidth product of the op-amp, Hz (Bode plot only)
  const RS = K.eseries(1000, 1000000, 'E12');
  const CS = K.eseries(1e-9, 1e-5, 'E6');
  const FS = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
  const RF = { none: Infinity, '1M': 1e6, '100k': 1e5 };
  const RSER = { none: 0, '470': 470, '4.7k': 4700 };
  const capFmt = (v) => U.fmt(v, 'F', { notation: 'engineering' });
  const fFmt = (f) => (f >= 1000 ? K.num(f / 1000, 3) + ' kHz' : f + ' Hz');
  const CG = 5; // a wire through a capacitor stops this far from its middle, inside the knock-out of drawCap (±7 px)

  EL.sim('integrator-differentiator-scope', {
    title: 'Integrator and differentiator on the scope',
    kind: 'bench',
    category: 'analog',
    subcategory: 'op-amps',
    description: 'Drive an op-amp integrator or differentiator from a function generator and watch input and output together: squares become triangles and triangles become squares. Try a small DC offset to see an integrator drift into saturation, and a leak resistor that cures it.',
    howto:
      '* **Mode** picks the circuit. The scope shows the generator (CH1, yellow) and the op-amp output (CH2, cyan), triggered at the start of each period.\n' +
      '* **Integrator:** the output changes at a rate set by the input, $-V_{in}/(R C)$. A square wave gives a triangle; the readouts give the measured ramp rate and the value expected from the formula.\n' +
      '* **Offset** adds a small DC level to the generator. An integrator adds it up period after period, so the output **drifts** until it saturates. A **leak resistor** $R_f$ across $C$ stops the drift.\n' +
      '* **Differentiator:** the output follows the *slope* of the input, $-R C \\cdot dV_{in}/dt$. A triangle gives a square; a square gives spikes. Switch on **Noise** to see why a bare differentiator is noisy, then add the **series resistor** $R_s$.\n' +
      '* The Bode plot (bottom right) shows the gain at every frequency, with a dot at the generator frequency. Set **CH2 scale** to *5 V/div fixed* when you want to watch drift without the scope re-ranging.',
    defaults: { mode: 'int', wave: 'square', amp: 1, f: 1000, R: 10000, C: 1e-7, rf: 'none', offset: 0, rs: 'none', noise: false, ch2: 'auto' },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 760 ? 820 : Math.max(520, Math.min(600, w * 0.44))) });
      const g = c.g;
      let mode = params.mode === 'diff' ? 'diff' : 'int';
      let wave = ['square', 'triangle', 'sine'].includes(params.wave) ? params.wave : 'square';
      let amp = Number(params.amp);
      let f = FS[K.nearest(FS, Number(params.f))];
      let R = RS[K.nearest(RS, Number(params.R))];
      let C = CS[K.nearest(CS, Number(params.C))];
      let rf = RF[params.rf] != null ? params.rf : 'none';
      let offset = Number(params.offset) || 0;
      let rs = RSER[params.rs] != null ? params.rs : 'none';
      let noise = !!params.noise;
      let ch2 = params.ch2 === 'fixed' ? 'fixed' : 'auto';

      // circuit state
      let Vc = 0, vo = 0, k = 0, carry = 0, periods = 0;
      let nz = K.noise(5, 30, 90, 9);
      let bufIn = new Float32Array(2 * NSP + 1), bufOut = new Float32Array(2 * NSP + 1);
      let cur = { in: new Float32Array(NSP + 1), out: new Float32Array(NSP + 1), vn: new Float32Array(NSP + 1) };
      const bufVn = new Float32Array(NSP); // the − input over the last full period (for the multimeter)
      let meas = null;
      let vd2 = 1; // CH2 V/div in auto mode
      let lastNote = '';
      let lastKey = '';

      /* ------------------------------------------------------------ model */
      const Rt = () => RGEN + RSER[rs];
      const Rf = () => RF[rf];
      function vinAt(kk) {
        const u = (((kk % NSP) + NSP) % NSP) / NSP;
        let v;
        if (wave === 'square') v = u < 0.5 ? amp : -amp;
        else if (wave === 'triangle') v = u < 0.5 ? -amp + 4 * amp * u : 3 * amp - 4 * amp * u;
        else v = amp * Math.sin(TAU * u);
        if (noise) v += 0.03 * amp * nz(kk / NSP); // noise at 30 to 90 times the signal frequency
        return v + offset;
      }
      /** One time step of h seconds with input vin. */
      function stepInt(vin, h) {
        const vs = K.clamp(-Vc, -K.VSAT, K.VSAT);
        const sat = Math.abs(Vc + vs) > 1e-9;
        const a = sat ? (vin - vs) / (R * C) : vin / (R * C);
        const b = (1 / Rf() + (sat ? 1 / R : 0)) / C;
        if (b * h < 1e-9) Vc += a * h;
        else {
          const inf = a / b;
          Vc = inf + (Vc - inf) * Math.exp(-b * h);
        }
        vo = K.clamp(-Vc, -K.VSAT, K.VSAT);
      }
      function stepDiff(vin, h) {
        const rt = Rt();
        // with the output free the node is a virtual ground: C charges from the input through rt alone,
        // and the output carries the average current of the step through R (this keeps the charge exact)
        const free = vin + (Vc - vin) * Math.exp(-h / (rt * C));
        const want = (-R * C * (free - Vc)) / h;
        let nv = vo + K.clamp(want - vo, -SR * h, SR * h);
        nv = K.clamp(nv, -K.VSAT, K.VSAT);
        if (Math.abs(nv - want) > 1e-9) {
          // slewing or clipped: the node leaves 0 V and C charges through rt and R in series
          const target = vin - nv;
          Vc = target + (Vc - target) * Math.exp(-h / ((rt + R) * C));
        } else Vc = free;
        vo = nv;
      }
      function run(n) {
        const h = 1 / (f * NSP);
        for (let i = 0; i < n; i++) {
          const vin = vinAt(k);
          if (mode === 'int') stepInt(vin, h);
          else stepDiff(vin, h);
          const j = k % NSP;
          cur.in[j] = vin;
          cur.out[j] = vo;
          // the − input: held at 0 V unless the output is stuck (integrator) or slewing (differentiator)
          cur.vn[j] = mode === 'int' ? vo + Vc : (R * (vin - Vc) + Rt() * vo) / (R + Rt());
          k++;
          if (k % NSP === 0) {
            // a period is complete: shift the display buffer and measure it
            bufIn.copyWithin(0, NSP, 2 * NSP);
            bufOut.copyWithin(0, NSP, 2 * NSP);
            bufIn.set(cur.in.subarray(0, NSP), NSP);
            bufOut.set(cur.out.subarray(0, NSP), NSP);
            bufVn.set(cur.vn.subarray(0, NSP));
            bufIn[2 * NSP] = vinAt(k);
            bufOut[2 * NSP] = vo;
            periods++;
            measure();
          }
        }
      }
      function measure() {
        const o = bufOut.subarray(NSP, 2 * NSP + 1);
        const iv = bufIn.subarray(NSP, 2 * NSP + 1);
        let mx = -Infinity, mn = Infinity, sum = 0, imx = -Infinity, imn = Infinity;
        for (let i = 0; i < NSP; i++) {
          mx = Math.max(mx, o[i]);
          mn = Math.min(mn, o[i]);
          sum += o[i];
          imx = Math.max(imx, iv[i]);
          imn = Math.min(imn, iv[i]);
        }
        const T = 1 / f;
        const at = (u) => o[Math.round(u * NSP)];
        // integrator: ramp rate in the middle of the first half; differentiator: level in the middle of each half
        const slope = (at(0.375) - at(0.125)) / (0.25 * T);
        meas = {
          outMax: mx, outMin: mn, outPP: mx - mn, outMean: sum / NSP, inPP: imx - imn,
          slope, levelA: at(0.25), levelB: at(0.75),
          saturated: mx >= K.VSAT - 1e-3 || mn <= -K.VSAT + 1e-3,
        };
        // auto-ranging for CH2, with a little hysteresis so it does not hunt
        const pk = Math.max(Math.abs(mx), Math.abs(mn), 0.002);
        if (pk > vd2 * 3.9 || pk < vd2 * 1.2) vd2 = K.vdiv(pk, 3.6);
      }
      /** Start (or restart) the circuit so that, with no offset, the output is already centered. */
      function restart() {
        Vc = 0;
        vo = 0;
        k = 0;
        carry = 0;
        periods = 0;
        bufIn.fill(0);
        bufOut.fill(0);
        const off = offset;
        offset = 0;
        const n0 = noise;
        noise = false;
        if (mode === 'int') {
          // one trial period from Vc = 0, then shift the capacitor voltage by the mean output
          run(NSP);
          const shift = meas ? meas.outMean : 0;
          Vc = shift; // vo = −Vc, so this removes the mean
          vo = K.clamp(-Vc, -K.VSAT, K.VSAT);
        } else {
          Vc = vinAt(0);
          run(NSP);
        }
        offset = off;
        noise = n0;
        k = 0;
        periods = 0;
        run(2 * NSP);
      }

      /** What the multimeter reads over the last full period: DC = the average, AC = rms of the rest. */
      function meterVals() {
        const rf = Rf();
        const q = {};
        const put = (key, j, x) => ((q[key] || (q[key] = new Float64Array(NSP)))[j] = x);
        for (let j = 0; j < NSP; j++) {
          const vin = bufIn[NSP + j], vo = bufOut[NSP + j], vn = bufVn[j];
          put('vo', j, vo);
          put('vn', j, vn);
          if (mode === 'int') {
            put('gen', j, vin);
            put('iR', j, (vin - vn) / R);
            put('iF', j, isFinite(rf) ? (vn - vo) / rf : 0);
            put('iC', j, (vin - vn) / R - (isFinite(rf) ? (vn - vo) / rf : 0)); // what R_f does not take charges C
            put('vC', j, vn - vo);
          } else {
            const i = (vn - vo) / R; // the one current through the generator, R_s, C and R
            put('i', j, i);
            put('gen', j, vin - i * RGEN);
            put('vC', j, vin - i * Rt() - vn);
          }
        }
        const m = {};
        Object.keys(q).forEach((key) => {
          const a = q[key];
          let s = 0, s2 = 0;
          for (let j = 0; j < NSP; j++) s += a[j];
          const dc = s / NSP;
          for (let j = 0; j < NSP; j++) s2 += (a[j] - dc) * (a[j] - dc);
          m[key] = { dc, ac: Math.sqrt(s2 / NSP) };
        });
        return m;
      }
      /** A resistor's options for the multimeter from its current (DC and rms). */
      const resVals = (q, r) => ({ ohms: r, v: q.dc * r, i: q.dc, vac: q.ac * r, iac: q.ac });

      /* ------------------------------------------------------------ theory */
      function gainAt(ff) {
        const w = TAU * ff;
        if (mode === 'int') {
          const rfv = Rf();
          return isFinite(rfv) ? rfv / R / Math.sqrt(1 + Math.pow(w * rfv * C, 2)) : 1 / (w * R * C);
        }
        const rt = Rt();
        return (w * R * C) / Math.sqrt(1 + Math.pow(w * rt * C, 2));
      }
      const fu = () => 1 / (TAU * R * C);
      const fL = () => (isFinite(Rf()) ? 1 / (TAU * Rf() * C) : null);
      const fH = () => 1 / (TAU * Rt() * C);

      /* ------------------------------------------------------------ layout */
      function layout() {
        const W = c.W, H = c.H;
        if (W >= 760) {
          const sw = Math.round(W * 0.6);
          const sh = Math.round(H * 0.44);
          return { fs: 13, wide: true, sc: { x: 6, y: 6, w: sw - 10, h: H - 12 }, sch: { x: sw, y: 6, w: W - sw - 6, h: sh - 6 }, bd: { x: sw, y: sh + 4, w: W - sw - 6, h: H - sh - 10 } };
        }
        const sh = 230, bh = 250;
        return { fs: W < 420 ? 11.5 : 12, wide: false, sch: { x: 4, y: 4, w: W - 8, h: sh - 6 }, sc: { x: 4, y: sh + 2, w: W - 8, h: H - sh - bh - 6 }, bd: { x: 4, y: H - bh, w: W - 8, h: bh - 4 } };
      }

      /* ------------------------------------------------------------ schematic */
      function drawSchematic(T, b, fs) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: mode === 'int' ? 'INTEGRATOR' : 'DIFFERENTIATOR' });
        const tw = Math.min(70, b.w * 0.16), th = tw * 0.95;
        const ox = b.x + b.w * 0.52;
        const oy = b.y + b.h * 0.68;
        const pins = D.opamp(g, ox, oy, { w: tw, h: th, vcc: 15 });
        const yIn = pins.inM[1];
        const xn = ox - 18;
        const xs = b.x + 30;
        const yG = b.y + b.h - 14;
        const xo2 = pins.out[0] + 16;
        const xOutT = b.x + b.w - 16;
        const yF = oy - th / 2 - 22;
        const hasRf = mode === 'int' && rf !== 'none';
        const yF2 = yF - 46;
        const mv = meterVals();
        const node = (q) => ({ v: q.dc, vac: q.ac });
        D.meterWire(g, [pins.vPos, [pins.vPos[0], pins.vPos[1] + 2]], { v: K.VCC });
        D.meterWire(g, [pins.vNeg, [pins.vNeg[0], pins.vNeg[1] - 2]], { v: -K.VCC });
        D.wire(g, [[pins.inP[0], pins.inP[1]], [pins.inP[0] - 10, pins.inP[1]], [pins.inP[0] - 10, yG - 8]]);
        D.ground(g, pins.inP[0] - 10, yG);
        // generator
        const ys = Math.min(yG - 30, yIn + 34);
        g.save();
        g.strokeStyle = T.ink;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(xs, ys, 13, 0, TAU);
        g.stroke();
        g.beginPath();
        if (wave === 'square') { g.moveTo(xs - 8, ys + 4); g.lineTo(xs - 8, ys - 4); g.lineTo(xs, ys - 4); g.lineTo(xs, ys + 4); g.lineTo(xs + 8, ys + 4); g.lineTo(xs + 8, ys - 4); }
        else if (wave === 'triangle') { g.moveTo(xs - 9, ys + 4); g.lineTo(xs - 4.5, ys - 5); g.lineTo(xs, ys + 5); g.lineTo(xs + 4.5, ys - 5); g.lineTo(xs + 9, ys + 3); }
        else for (let i = 0; i <= 20; i++) { const x = xs - 8 + (16 * i) / 20; const y = ys - 5 * Math.sin((TAU * i) / 20); i ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke();
        g.restore();
        D.wire(g, [[xs, ys - 13], [xs, yIn]], node(mv.gen));
        D.wire(g, [[xs, ys + 13], [xs, yG - 8]]);
        D.ground(g, xs, yG);
        D.label(g, fFmt(f), xs + 17, ys + 2, { size: fs - 3.5, mono: true, color: T.muted });
        // input element(s); a wire through a capacitor stops at its knock-out, so the meter sees no short across C
        const xm = (xn + xo2) / 2;
        const xi = (xs + xn) / 2;
        const xcIn = rs !== 'none' ? xs + (xn - xs) * 0.72 : xi; // the differentiator's input capacitor
        if (mode === 'diff') {
          D.wire(g, [[xs, yIn], [xcIn - CG, yIn]], rs === 'none' ? node(mv.gen) : {});
          D.wire(g, [[xcIn + CG, yIn], [ox, yIn]], node(mv.vn));
        } else D.wire(g, [[xs, yIn], [ox, yIn]]);
        D.dot(g, xn, yIn, 3);
        if (mode === 'int' && !hasRf) {
          D.wire(g, [[xn, yIn], [xn, yF], [xm - CG, yF]], node(mv.vn));
          D.wire(g, [[xm + CG, yF], [xo2, yF], [xo2, oy], [pins.out[0], oy]], node(mv.vo));
        } else D.wire(g, [[xn, yIn], [xn, hasRf ? yF2 : yF], [xo2, hasRf ? yF2 : yF], [xo2, oy], [pins.out[0], oy]]);
        D.wire(g, [[xo2, oy], [xOutT - 4, oy]], node(mv.vo));
        D.dot(g, xo2, oy, 3);
        K.terminal(g, xOutT, oy, T.accent);
        D.label(g, 'V_{out}', xOutT, oy - 15, { align: 'right', size: fs - 1.5, bold: true });
        // the op-amp's pins, so that the currents add up at its nodes for the multimeter check
        const iOut = mode === 'int' ? mv.iR.dc : mv.i.dc;
        D.meterPin(g, pins.inM[0], pins.inM[1], { i: 0 });
        D.meterPin(g, pins.inP[0], pins.inP[1], { i: 0 });
        D.meterPin(g, pins.out[0], pins.out[1], { i: -iOut });
        const drawCap = (x, y, horiz, lab) => {
          // the capacitor is painted by hand, so its values are given to the multimeter here (left plate first)
          const iq = mode === 'int' ? mv.iC : mv.i;
          D.meterPart(g, 'capacitor', x - CG, y, x + CG, y, { v: mv.vC.dc, i: iq.dc, vac: mv.vC.ac, iac: iq.ac });
          K.knock(g, x, y, horiz ? 14 : 30, horiz ? 30 : 14);
          g.save();
          g.strokeStyle = T.ink;
          g.lineWidth = 3;
          g.beginPath();
          if (horiz) { g.moveTo(x - 4, y - 11); g.lineTo(x - 4, y + 11); g.moveTo(x + 4, y - 11); g.lineTo(x + 4, y + 11); }
          g.stroke();
          g.restore();
          D.label(g, lab, x, y - 20, { align: 'center', size: fs - 3, bold: true, color: T.field });
        };
        const drawRes = (x, y, len, lab, o) => {
          K.knock(g, x, y, len + 6, 18);
          D.resistor(g, x - len / 2, y, x + len / 2, y, Object.assign({ len, color: T.analog }, o));
          D.label(g, lab, x, y - 15, { align: 'center', size: fs - 3, bold: true, color: T.analog });
        };
        if (mode === 'int') {
          drawRes(xi, yIn, 32, 'R ' + U.ohm(R), resVals(mv.iR, R));
          if (hasRf) {
            D.wire(g, [[xn, yF], [xm - CG, yF]], node(mv.vn));
            D.wire(g, [[xm + CG, yF], [xo2, yF]], node(mv.vo));
            D.dot(g, xn, yF, 3);
            D.dot(g, xo2, yF, 3);
            drawRes(xm, yF2, 32, 'R_f ' + U.ohm(Rf()), resVals(mv.iF, Rf()));
          }
          drawCap(xm, yF, true, 'C ' + capFmt(C));
        } else {
          if (rs !== 'none') {
            drawRes(xs + (xn - xs) * 0.3, yIn, 26, 'R_s ' + U.ohm(RSER[rs]), resVals(mv.i, RSER[rs]));
            drawCap(xcIn, yIn, true, 'C ' + capFmt(C));
          } else drawCap(xi, yIn, true, 'C ' + capFmt(C));
          drawRes(xm, yF, 32, 'R ' + U.ohm(R), resVals(mv.i, R));
        }
      }

      /* ------------------------------------------------------------ scope */
      function drawScope(T, b, fs) {
        const vd1 = K.vdiv(amp + Math.abs(offset) + (noise ? 0.03 * amp : 0), 3.6);
        const vdo = ch2 === 'fixed' ? 5 : vd2;
        const tdiv = 2 / f / 10;
        K.fit(g, 'SCOPE — ' + K.eng(tdiv, 's') + '/div · CH1 ' + K.vdivLabel(vd1) + ' · CH2 ' + K.vdivLabel(vdo) + (b.w > 500 ? ' · trigger: start of the period' : ''), b.x, b.y + 7, b.w, { size: fs - 2.5, bold: true, color: T.muted });
        const r = { x: b.x, y: b.y + 18, w: b.w, h: b.h - 18 };
        const n = 2 * NSP;
        const pts = (buf) => {
          const out = [];
          for (let i = 0; i <= n; i += 1) out.push([i / n, buf[i]]);
          return out;
        };
        const hl = [];
        if (ch2 === 'fixed' || vdo * 4 > K.VSAT) {
          hl.push({ v: K.VSAT, vdiv: vdo, color: K.alpha(T.bad, 0.7), label: '+V_{sat}' });
          hl.push({ v: -K.VSAT, vdiv: vdo, color: K.alpha(T.bad, 0.7), label: '−V_{sat}' });
        }
        K.scope(g, r, {
          divX: 10,
          divY: 8,
          hLines: hl,
          traces: [
            { pts: pts(bufIn), vdiv: vd1, color: T.trace1, width: 1.8, label: 'CH1 IN' },
            { pts: pts(bufOut), vdiv: vdo, color: T.trace2, width: 2.3, label: 'CH2 OUT' },
          ],
        });
        // measurements box, bottom left
        if (meas) {
          const lines = [];
          lines.push('out p-p ' + K.eng(meas.outPP, 'V') + '   mean ' + K.volts(meas.outMean, 2));
          if (mode === 'int' && wave === 'square') lines.push('ramp rate ' + K.eng(meas.slope, 'V/s') + '   (formula ' + K.eng(-(amp + offset) / (R * C), 'V/s') + ')');
          if (mode === 'diff' && wave === 'triangle') lines.push('levels ' + K.volts(meas.levelA, 2) + ' / ' + K.volts(meas.levelB, 2) + '   (formula ∓' + K.eng(4 * amp * f * R * C, 'V') + ')');
          if (meas.saturated) lines.push('OUTPUT SATURATED');
          lines.forEach((t, i) => D.label(g, t, r.x + 8, r.y + r.h - 12 - (lines.length - 1 - i) * 15, { size: fs - 3, mono: true, bold: true, color: t.startsWith('OUTPUT') ? T.bad : T.scopeText, bg: K.alpha(T.scopeBg, 0.85), pad: 2 }));
        }
      }

      /* ------------------------------------------------------------ Bode */
      function drawBode(T, b, fs) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'GAIN AGAINST FREQUENCY' });
        const L2 = EL.ac2Kit;
        const r = { x: b.x + 52, y: b.y + 44, w: b.w - 66, h: b.h - 86 };
        const fmin = 1, fmax = 1e6;
        const ax = L2.logAxes(g, r, { fmin, fmax, y: [-40, 80], ticksY: 6, fmtY: (v) => (v > 0 ? '+' : '') + Math.round(v) + ' dB', xLabel: 'f, log scale' });
        const db = (x) => 20 * Math.log10(Math.max(1e-12, x));
        g.save();
        g.beginPath();
        g.rect(r.x, r.y, r.w, r.h);
        g.clip();
        // op-amp open-loop gain (the ceiling)
        g.strokeStyle = K.alpha(T.muted, 0.8);
        g.setLineDash([5, 4]);
        g.lineWidth = 1.4;
        g.beginPath();
        for (let i = 0; i <= 120; i++) {
          const ff = fmin * Math.pow(fmax / fmin, i / 120);
          const y = ax.Y(db(Math.min(2e5, GBW / ff)));
          i ? g.lineTo(ax.X(ff), y) : g.moveTo(ax.X(ff), y);
        }
        g.stroke();
        g.setLineDash([]);
        // 0 dB
        g.strokeStyle = T.muted;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(r.x, ax.Y(0));
        g.lineTo(r.x + r.w, ax.Y(0));
        g.stroke();
        // circuit gain
        g.strokeStyle = T.accent;
        g.lineWidth = 2.6;
        g.beginPath();
        for (let i = 0; i <= 200; i++) {
          const ff = fmin * Math.pow(fmax / fmin, i / 200);
          const y = ax.Y(db(Math.min(gainAt(ff), 2e5, GBW / ff))); // a real circuit cannot have more gain than its op-amp
          i ? g.lineTo(ax.X(ff), y) : g.moveTo(ax.X(ff), y);
        }
        g.stroke();
        g.restore();
        D.dot(g, ax.X(f), ax.Y(K.clamp(db(gainAt(f)), -40, 80)), 5, T.trace1);
        D.label(g, 'op-amp limit', ax.X(2e5), ax.Y(db(GBW / 2e5)) - 10, { align: 'center', size: fs - 4, color: T.muted });
        // marks
        // each mark carries its value (the labs ask for it), at the foot of the plot where the gain curve never runs; the second label sits one line higher
        const mark = (ff, lab, col, row) => {
          if (!ff || ff < fmin || ff > fmax) return;
          const x = ax.X(ff);
          g.save();
          g.strokeStyle = col;
          g.setLineDash([3, 3]);
          g.beginPath();
          g.moveTo(x, r.y);
          g.lineTo(x, r.y + r.h);
          g.stroke();
          g.restore();
          const left = x > r.x + r.w - 84;
          D.label(g, lab + ' ' + K.eng(ff, 'Hz'), x + (left ? -4 : 4), r.y + r.h - 9 - (row || 0) * 13, { align: left ? 'right' : 'left', size: fs - 3.5, bold: true, color: col });
        };
        mark(fu(), 'f_u', T.good, 0);
        if (mode === 'int') mark(fL(), 'f_L', T.warn, 1);
        else mark(fH(), 'f_H', T.warn, 1);
        const txt = mode === 'int' ? '−20 dB/decade: double f, half the output' : '+20 dB/decade: double f, double the output';
        K.fit(g, txt, b.x + 10, b.y + b.h - 10, b.w - 20, { size: fs - 3, bold: true, color: T.muted });
        K.fit(g, 'gain at ' + fFmt(f) + ': ' + K.num(gainAt(f), 3) + ' (' + K.num(db(gainAt(f)), 3) + ' dB)', b.x + 10, b.y + 28, b.w - 20, { size: fs - 2.5, mono: true, bold: true, color: T.ink });
      }

      function narrate() {
        let m;
        const rc = R * C;
        const T = 1 / f;
        if (meas && meas.saturated && mode === 'int' && Math.abs(offset) > 1e-6 && rf === 'none') m = '**Drift.** The offset of ' + K.volts(offset, 2) + ' never averages out, so every period adds a little more charge to $C$ and the output walks to the rail. Add a leak resistor $R_f$ across $C$.';
        else if (meas && meas.saturated) m = '**Saturated.** The output wants to swing further than ±13.5 V. Reduce the amplitude, raise the frequency, or use a larger $R C$.';
        else if (mode === 'int' && Math.abs(offset) > 1e-6 && rf !== 'none') m = '$R_f$ gives the capacitor a DC path, so the offset only shifts the output by $-(R_f/R)$ × offset = ' + K.volts((-Rf() / R) * offset, 2) + ' instead of drifting. The price: the circuit integrates only well above $f_L$ = ' + K.eng(fL(), 'Hz') + '.';
        else if (mode === 'int' && rf !== 'none' && f < 3 * fL()) m = 'Below about $f_L$ = ' + K.eng(fL(), 'Hz') + ' the leak resistor takes over and the circuit behaves like an inverting amplifier of gain $R_f/R$, not an integrator. Raise the frequency.';
        else if (mode === 'int' && wave === 'square') m = 'While the input sits at +' + K.num(amp, 2) + ' V the output falls at $V_{in}/(R C)$ = ' + K.eng(amp / rc, 'V/s') + '; for half a period, ' + K.eng(T / 2, 's') + ', that is ' + K.eng((amp / rc) * (T / 2), 'V') + ' peak-to-peak. A square in, a **triangle** out.';
        else if (mode === 'int' && wave === 'triangle') m = 'The integral of a triangle is a string of parabolic arcs, close to a sine. The integrator also smooths: each doubling of frequency halves the output.';
        else if (mode === 'int') m = 'The integral of a sine is a cosine: the same shape, shifted by a quarter period. After the inversion the output **leads** the input by 90°, and it shrinks as the frequency rises.';
        else if (noise && rs === 'none') m = 'The noise is small at the input but fast, and a differentiator responds to **rate of change**: the gain rises 20 dB per decade, so fast noise comes out much bigger than the signal. Add $R_s$ to cap the gain at high frequencies.';
        else if (wave === 'triangle') m = 'A triangle has a constant slope, ±' + K.eng(4 * amp * f, 'V/s') + ', so the output is a constant ∓$R C$ × slope = ∓' + K.eng(4 * amp * f * rc, 'V') + ': a triangle in, a **square** out. The brief overshoot at each corner is the op-amp slewing from one level to the other; a series resistor $R_s$ calms it.';
        else if (wave === 'square') m = 'A square wave is flat (zero slope) except at its edges, where it jumps. The differentiator answers with a **spike** at each edge, limited by the generator resistance, $R_s$ and the op-amp’s slew rate.';
        else m = 'The derivative of a sine is a cosine: the same shape, shifted by a quarter period. After the inversion the output **lags** the input by 90°, and it grows as the frequency rises.';
        if (m !== lastNote) {
          lastNote = m;
          ctx.note(m);
        }
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout();
        drawSchematic(T, L.sch, L.fs);
        drawScope(T, L.sc, L.fs);
        drawBode(T, L.bd, L.fs);
        narrate();
        if (meas) {
          roPP.set(K.eng(meas.outPP, 'V'));
          if (mode === 'int') {
            roX.label('Ramp rate (measured)');
            roX.set(wave === 'square' ? K.eng(meas.slope, 'V/s') : '—');
          } else {
            roX.label('Output level (measured)');
            roX.set(wave === 'triangle' ? K.volts(meas.levelA, 3) : '—');
          }
          roM.set(K.volts(meas.outMean, 2));
        }
        roRC.set(K.eng(R * C, 's'));
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          const pps = Math.min(f, 25);
          carry += Math.min(dt, 0.1) * pps * NSP;
          const n = Math.min(Math.floor(carry), 6 * NSP);
          carry -= Math.floor(carry);
          if (n > 0) run(n);
          const key = meas ? (meas.saturated ? 's' : 'n') + Math.round(meas.outMean * 20) : '';
          if (key !== lastKey) {
            lastKey = key;
            emit();
          }
        }
        draw();
      });

      /* ------------------------------------------------------------ controls */
      ctx.playbar(loop, { reset: () => restart() });
      const segM = ctx.segmented({ label: 'Mode', options: [['int', 'Integrator'], ['diff', 'Differentiator']], value: mode, onChange: (v) => { mode = v; restartChanged(); } });
      const segW = ctx.segmented({ label: 'Generator wave', options: [['square', 'Square'], ['triangle', 'Triangle'], ['sine', 'Sine']], value: wave, onChange: (v) => { wave = v; restartChanged(); } });
      const gG = ctx.group('Generator');
      const sAmp = ctx.slider({ label: 'Amplitude (peak)', min: 0.1, max: 5, step: 0.1, value: amp, group: gG, fmt: (v) => K.num(v, 2) + ' V', onInput: (v) => { amp = v; restartChanged(); } });
      const sF = K.listSlider(ctx, { label: 'Frequency', list: FS, value: f, fmt: fFmt, group: gG, onInput: (v) => { f = v; restartChanged(); } });
      const sOff = ctx.slider({ label: 'DC offset', min: -0.5, max: 0.5, step: 0.01, value: offset, group: gG, fmt: (v) => K.volts(v, 2), onInput: (v) => { offset = v; changed(); } });
      const tN = ctx.toggle({ label: 'Add noise (3 % of amplitude)', value: noise, group: gG, onChange: (v) => { noise = v; changed(); } });
      const gP = ctx.group('Parts');
      const sR = K.listSlider(ctx, { label: '$R$', list: RS, value: R, fmt: U.ohm, group: gP, onInput: (v) => { R = v; restartChanged(); } });
      const sC = K.listSlider(ctx, { label: '$C$', list: CS, value: C, fmt: capFmt, group: gP, onInput: (v) => { C = v; restartChanged(); } });
      const segRf = ctx.segmented({ label: 'Leak resistor $R_f$ across C', group: gP, options: [['none', 'None'], ['1M', '1 MΩ'], ['100k', '100 kΩ']], value: rf, onChange: (v) => { rf = v; changed(); } });
      const segRs = ctx.segmented({ label: 'Series resistor $R_s$', group: gP, options: [['none', 'None'], ['470', '470 Ω'], ['4.7k', '4.7 kΩ']], value: rs, onChange: (v) => { rs = v; changed(); } });
      const segCh = ctx.segmented({ label: 'CH2 scale', group: gP, options: [['auto', 'Auto'], ['fixed', '5 V/div fixed']], value: ch2, onChange: (v) => { ch2 = v; changed(); } });
      const roRC = ctx.readout('Time constant $R C$');
      const roPP = ctx.readout('Output p-p', { color: 'var(--c-accent)' });
      const roX = ctx.readout('Ramp rate (measured)');
      const roM = ctx.readout('Output mean');

      function sync() {
        segRf.style.display = mode === 'int' ? '' : 'none';
        segRs.style.display = mode === 'diff' ? '' : 'none';
      }
      function changed() {
        sync();
        lastNote = '';
        if (!loop.running) loop.redraw();
        emit();
      }
      function restartChanged() {
        restart();
        changed();
      }
      function emit() {
        ctx.emit(state());
      }
      sync();
      restart();

      function state() {
        const m = meas || {};
        const rc = R * C;
        return {
          mode, wave, amp, f, R, C, RC: rc, invRC: 1 / rc, rf, Rf: isFinite(Rf()) ? Rf() : null, offset, rs, Rs: RSER[rs], noise, ch2,
          inPP: m.inPP, outPP: m.outPP, outMax: m.outMax, outMin: m.outMin, outMean: m.outMean,
          slope: m.slope, slopeAbs: Math.abs(m.slope), slopeTheory: -amp / rc, ppTheory: mode === 'int' && wave === 'square' ? amp / (2 * f * rc) : null,
          level: m.levelA, levelAbs: Math.abs(m.levelA), levelTheory: 4 * amp * f * rc,
          gainTheory: gainAt(f), gainMeas: m.inPP ? m.outPP / m.inPP : null,
          fu: fu(), fL: fL(), fH: mode === 'diff' ? fH() : null,
          saturated: !!m.saturated, periods,
        };
      }
      return {
        state,
        set(p) {
          let re = false;
          if (p.mode) { mode = p.mode === 'diff' ? 'diff' : 'int'; segM.set(mode); re = true; }
          if (p.wave && ['square', 'triangle', 'sine'].includes(p.wave)) { wave = p.wave; segW.set(wave); re = true; }
          if (p.amp != null) { amp = K.clamp(Number(p.amp), 0.1, 5); sAmp.set(amp); re = true; }
          if (p.f != null) { f = sF.setValue(Number(p.f)); re = true; }
          if (p.R != null) { R = sR.setValue(Number(p.R)); re = true; }
          if (p.C != null) { C = sC.setValue(Number(p.C)); re = true; }
          if (p.rf != null && RF[p.rf] != null) { rf = p.rf; segRf.set(rf); }
          if (p.rs != null && RSER[p.rs] != null) { rs = p.rs; segRs.set(rs); }
          if (p.offset != null) { offset = K.clamp(Number(p.offset), -0.5, 0.5); sOff.set(offset); }
          if (p.noise != null) { noise = !!p.noise; tN.input.checked = noise; }
          if (p.ch2) { ch2 = p.ch2 === 'fixed' ? 'fixed' : 'auto'; segCh.set(ch2); }
          if (re || p.restart) restart();
          changed();
        },
        destroy() {},
      };
    },
  });
})();
