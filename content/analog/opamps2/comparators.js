/* Lesson: Comparators and Schmitt triggers (Analog → Operational amplifiers). */
(function () {
  const K = EL.oa2Kit;
  const F = K.fig;
  const VSAT = K.VSAT; // 13.5 V on ±15 V supplies
  const TAU = 2 * Math.PI;
  const sgn = (v) => (v < 0 ? '−' : '+') + Math.abs(v);

  /** The comparator rule: the bare op-amp and its transfer curve, computed for an open-loop gain of 200,000. */
  function ruleSvg() {
    const b = F(720, 262, 'An op-amp with no feedback and its transfer curve: the output is at plus V sat when the plus input is above the minus input and at minus V sat when it is below; with a gain of 200,000 the sloping part between is only 68 microvolts wide on each side of zero');
    const C = b.C;
    const A = b.opamp(118, 124, { h: 92 });
    b.line(52, A.inv[1], 118, A.inv[1]);
    b.line(52, A.non[1], 118, A.non[1]);
    b.input(52, A.inv[1], 'V_−', { c: C.field });
    b.input(52, A.non[1], 'V_+', { c: C.analog });
    b.line(A.out[0], 124, A.out[0] + 44, 124, { c: C.accent });
    b.term(A.out[0] + 44, 124, { c: C.accent });
    b.text(A.out[0] + 44, 148, 'V_{out}', { b: 1, c: C.accent });
    b.line(A.top[0], A.top[1], A.top[0], A.top[1] - 22);
    b.line(A.bot[0], A.bot[1], A.bot[0], A.bot[1] + 22);
    b.text(A.top[0] + 8, A.top[1] - 12, '+15 V', { a: 'l', sz: 12.5, b: 1, c: C.pos });
    b.text(A.bot[0] + 8, A.bot[1] + 20, '−15 V', { a: 'l', sz: 12.5, b: 1, c: C.neg });
    b.text(140, 234, 'no feedback: the full open-loop gain', { sz: 12.5, c: C.muted });
    const gain = 200000;
    const P = b.plot({ x: 372, y: 34, w: 320, h: 176, x0: -300, x1: 300, y0: -16, y1: 16 });
    P.xticks([-200, -100, 100, 200], (v) => sgn(v), { zero: 1, labelY: P.Y(0) });
    P.yticks([-VSAT, VSAT], (v) => sgn(v) + ' V', { grid: false });
    P.axes({ zero: 1, zeroX: 1 });
    P.curve((uv) => K.clamp(gain * uv * 1e-6, -VSAT, VSAT), -300, 300, { n: 600, w: 2.6 });
    b.text(P.X(300), P.Y(VSAT) - 9, 'V_+ > V_−: output at +V_{sat}', { a: 'r', b: 1, sz: 12.5, c: C.accent });
    b.text(P.X(-300) + 4, P.Y(-VSAT) + 20, 'V_+ < V_−: output at −V_{sat}', { a: 'l', b: 1, sz: 12.5, c: C.accent });
    const w = (VSAT / gain) * 1e6;
    b.text(P.X(-300) + 4, P.Y(8), 'sloping part: only', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(-300) + 4, P.Y(8) + 16, '±' + Math.round(w) + ' µV wide', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(300), P.Y(0) + 40, 'V_+ − V_−, µV', { a: 'r', sz: 12.5, c: C.muted });
    b.text(P.X(0) - 8, 28, 'V_{out}', { a: 'r', b: 1, sz: 13, c: C.accent });
    return b.svg();
  }

  /** Zero-crossing detector: the circuit and its computed waveforms for two cycles of a sine. */
  function zeroSvg() {
    const b = F(720, 300, 'Zero-crossing detector: a sine wave on the plus input with the minus input grounded gives a square wave between plus and minus V sat that changes state at every zero crossing; with the inputs swapped the square wave is inverted');
    const C = b.C;
    const A = b.opamp(150, 138, { h: 84, plusTop: 1 });
    b.acsrc(62, A.non[1] + 48);
    b.wire([[62, A.non[1] + 34], [62, A.non[1]], [150, A.non[1]]], { c: C.analog });
    b.gnd(62, A.non[1] + 62);
    b.text(62, A.non[1] - 10, 'V_{in}', { b: 1, c: C.analog });
    b.wire([[150, A.inv[1]], [124, A.inv[1]], [124, A.inv[1] + 22]]);
    b.gnd(124, A.inv[1] + 22);
    b.text(116, A.inv[1] + 5, '0 V', { a: 'r', sz: 12.5, c: C.muted });
    b.line(A.out[0], 138, A.out[0] + 40, 138, { c: C.accent });
    b.term(A.out[0] + 40, 138, { c: C.accent });
    b.text(A.out[0] + 40, 162, 'V_{out}', { b: 1, c: C.accent });
    b.text(150, 262, 'reference: 0 V on the − input', { sz: 12.5, c: C.muted });
    const x = 396, w = 300;
    const sIn = b.strip(x, 36, w, 62, 'input', { lo: -1.25, hi: 1.25, ticks: [[0, '0 V', 1]] }, { c: C.analog });
    const sOut = b.strip(x, 130, w, 54, 'output', { lo: -1.4, hi: 1.4, ticks: [[1, '+V_{sat}'], [-1, '−V_{sat}']] }, { c: C.accent });
    const sInv = b.strip(x, 216, w, 54, 'output with the inputs swapped', { lo: -1.4, hi: 1.4, ticks: [[1, '+V_{sat}'], [-1, '−V_{sat}']] });
    [0.25, 0.5, 0.75].forEach((u) => b.line(x + u * w, 36, x + u * w, 270, { c: C.muted, w: 1, dash: '2 4' }));
    const vin = (u) => Math.sin(TAU * 2 * u);
    b.wave(sIn, vin, { c: C.analog });
    const sq = (u) => (vin(u) >= 0 ? 1 : -1);
    b.wave(sOut, sq, { n: 1200 });
    b.wave(sInv, (u) => -sq(u), { n: 1200, c: C.muted });
    b.text(x + w, 288, 'time', { a: 'r', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** Two ways to make the reference: a divider and a Zener diode. */
  function refSvg() {
    const b = F(720, 262, 'Two reference sources for a comparator. Left: a divider R1 and R2 from the supply, giving V S times R2 over R1 plus R2. Right: a series resistor and a Zener diode, giving the Zener voltage whatever the supply ripple');
    const C = b.C;
    const one = (x0, title, zener) => {
      b.panel(x0, 8, 348, 246, title);
      const A = b.opamp(x0 + 194, 112, { h: 84, plusTop: 1 });
      const yP = A.non[1], yM = A.inv[1], xn = x0 + 158;
      b.line(x0 + 44, yP, A.non[0], yP);
      b.input(x0 + 44, yP, 'V_{in}');
      b.res(x0 + 60, yM, xn, yM);
      b.line(xn, yM, A.inv[0], yM);
      b.term(x0 + 60, yM);
      b.text(x0 + 50, yM + 5, '+V_S', { a: 'r', b: 1, c: C.pos });
      if (zener) {
        b.diode(xn, yM + 62, xn, yM, { kind: 'zener' });
        b.text(xn + 16, yM + 40, 'V_Z', { a: 'l', b: 1, sz: 13.5 });
        b.named((x0 + 60 + xn) / 2, yM - 14, 'R');
      } else {
        b.res(xn, yM, xn, yM + 62, { len: 40 });
        b.named(xn + 14, yM + 38, 'R_2', null, { a: 'l' });
        b.named((x0 + 60 + xn) / 2, yM - 14, 'R_1');
      }
      b.gnd(xn, yM + 62);
      b.mark(xn, yM, { r: 5 });
      b.text(xn + 6, yM - 9, 'V_{ref}', { a: 'l', b: 1, sz: 13, c: C.accent });
      b.line(A.out[0], 112, A.out[0] + 36, 112, { c: C.accent });
      b.term(A.out[0] + 36, 112, { c: C.accent });
      b.text(A.out[0] + 36, 136, 'V_{out}', { b: 1, c: C.accent });
    };
    one(8, 'From a divider');
    b.text(182, 238, 'V_{ref} = V_S R_2 / (R_1 + R_2)', { b: 1, sz: 13.5, c: C.accent });
    one(364, 'From a Zener diode', true);
    b.text(538, 238, 'V_{ref} = V_Z, steady when V_S ripples', { b: 1, sz: 13.5, c: C.accent });
    return b.svg();
  }

  /** The duty-cycle example as given. */
  function dutyGivenSvg() {
    const b = F(600, 220, 'Comparator on plus and minus 15 volt supplies: a 5 volt peak sine wave on the plus input and a reference of +2.0 volts on the minus input');
    const C = b.C;
    const A = b.opamp(260, 104, { h: 88, plusTop: 1 });
    b.acsrc(150, A.non[1] + 52);
    b.wire([[150, A.non[1] + 38], [150, A.non[1]], [260, A.non[1]]], { c: C.analog });
    b.gnd(150, A.non[1] + 66);
    b.text(132, A.non[1] + 49, '5 V peak', { a: 'r', b: 1, sz: 13, c: C.analog });
    b.text(132, A.non[1] + 66, 'sine wave', { a: 'r', sz: 12.5, c: C.muted });
    b.wire([[260, A.inv[1]], [216, A.inv[1]], [216, A.inv[1] + 40]]);
    b.term(216, A.inv[1] + 40, { c: C.warn });
    b.text(216, A.inv[1] + 62, 'V_{ref} = +2.0 V', { b: 1, sz: 13, c: C.warn });
    b.line(A.top[0], A.top[1], A.top[0], A.top[1] - 20);
    b.line(A.bot[0], A.bot[1], A.bot[0], A.bot[1] + 20);
    b.text(A.top[0] + 8, A.top[1] - 10, '+15 V', { a: 'l', sz: 12.5, b: 1, c: C.pos });
    b.text(A.bot[0] + 8, A.bot[1] + 18, '−15 V', { a: 'l', sz: 12.5, b: 1, c: C.neg });
    b.line(A.out[0], 104, A.out[0] + 44, 104, { c: C.accent });
    b.term(A.out[0] + 44, 104, { c: C.accent });
    b.text(A.out[0] + 56, 109, 'V_{out} = ?', { a: 'l', b: 1, c: C.accent });
    b.text(A.out[0] + 56, 128, 'V_{sat} = ±13.5 V', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** The duty-cycle example solved: the sine against the +2 V reference and the output. */
  function dutySolvedSvg() {
    const b = F(720, 300, 'Two cycles of the 5 volt peak sine wave with the +2 volt reference: the sine is above the reference from 23.6 degrees to 156.4 degrees of each cycle, and the output is at +13.5 volts for those 132.8 degrees, 36.9 percent of the cycle, and at −13.5 volts for the rest');
    const C = b.C;
    const Vp = 5, Vref = 2;
    const th1 = (Math.asin(Vref / Vp) * 180) / Math.PI, th2 = 180 - th1;
    const x = 86, w = 600;
    const sIn = b.strip(x, 34, w, 110, 'input and reference', { lo: -6, hi: 6, ticks: [[5, '+5 V'], [0, '0 V'], [-5, '−5 V']] }, { c: C.analog });
    const sOut = b.strip(x, 184, w, 70, 'output', { lo: -17, hi: 17, ticks: [[VSAT, '+13.5 V'], [0, '0 V'], [-VSAT, '−13.5 V']] }, { c: C.accent });
    const U = (deg) => x + (deg / 720) * w;
    [0, 360].forEach((d0) => {
      b.rect(U(d0 + th1), 34, U(d0 + th2) - U(d0 + th1), 220, { c: 'none', w: 0, fill: C.accent, fop: 0.08 });
      [th1, th2].forEach((t) => b.line(U(d0 + t), 34, U(d0 + t), 254, { c: C.muted, w: 1, dash: '2 4' }));
    });
    b.line(x, sIn.Y(Vref), x + w, sIn.Y(Vref), { c: C.warn, w: 1.6, dash: '6 4' });
    b.text(x + w - 6, sIn.Y(Vref) - 7, 'V_{ref} = +2.0 V', { a: 'r', b: 1, sz: 12.5, c: C.warn, halo: 1 });
    const vin = (u) => Vp * Math.sin((u * 720 * Math.PI) / 180);
    b.wave(sIn, vin, { c: C.analog });
    b.wave(sOut, (u) => (vin(u) > Vref ? VSAT : -VSAT), { n: 2400 });
    [[th1, 'l'], [th2, 'r']].forEach(([t, a]) => {
      b.mark(U(t), sIn.Y(Vref), { r: 4, c: C.warn });
      b.text(U(t) + (a === 'r' ? -8 : 8), sIn.Y(Vref) + 19, t.toFixed(1) + '°', { a, b: 1, sz: 12.5 });
    });
    b.dim(U(th1), 272, U(th2), 272, null, { c: C.accent });
    b.text(U(th2) + 10, 276, 'high for ' + (th2 - th1).toFixed(1) + '° of 360°: ' + (((th2 - th1) / 360) * 100).toFixed(1) + ' %', { a: 'l', b: 1, sz: 12.5, c: C.accent });
    [0, 180, 360, 540, 720].forEach((d) => b.text(U(d), 160, d + '°', { sz: 12, c: C.muted, a: d === 0 ? 'l' : d === 720 ? 'r' : null }));
    return b.svg();
  }

  /**
   * Hysteresis loop drawn into b in the box (x, y, w, h). inv: true for the inverting Schmitt trigger (output high
   * for a low input). o: {utp, ltp, hi, lo (labels)}.
   */
  function loop(b, x, y, w, h, inv, o) {
    o = o || {};
    const C = b.C;
    const cx = x + w / 2, cy = y + h / 2;
    const xU = cx + w * 0.2, xL = cx - w * 0.2, yH = y + h * 0.16, yL = y + h * 0.84;
    b.rect(xL, yH, xU - xL, yL - yH, { c: 'none', w: 0, fill: C.warn, fop: 0.12 });
    b.arrow(x, cy, x + w, cy, { c: C.muted, w: 1.4, head: 7 });
    b.arrow(cx, y + h, cx, y, { c: C.muted, w: 1.4, head: 7 });
    b.text(x + w, cy - 9, 'V_{in}', { a: 'r', sz: 13, c: C.muted });
    b.text(cx + 8, y + 8, 'V_{out}', { a: 'l', sz: 13, c: C.muted });
    const q = { c: C.accent, w: 2.6 };
    const yA = inv ? yH : yL, yB = inv ? yL : yH; // level left of the loop, level right of it
    b.wire([[x + 8, yA], [xU, yA], [xU, yB], [x + w - 8, yB]], q);
    b.wire([[xU, yB], [xL, yB], [xL, yA]], q);
    const mid = (yA + yB) / 2, d = yB > yA ? 1 : -1;
    b.arrow(xU, mid - 6 * d, xU, mid + 8 * d, { c: C.accent, head: 10, w: 0.1 });
    b.arrow(xL, mid + 6 * d, xL, mid - 8 * d, { c: C.accent, head: 10, w: 0.1 });
    b.arrow((x + 8 + xL) / 2 - 8, yA, (x + 8 + xL) / 2 + 8, yA, { c: C.accent, head: 9, w: 0.1 });
    b.arrow((x + w - 8 + xU) / 2 + 8, yB, (x + w - 8 + xU) / 2 - 8, yB, { c: C.accent, head: 9, w: 0.1 });
    b.text(xU + 7, cy + 18, o.utp || 'UTP', { a: 'l', b: 1, sz: 13, c: C.warn, halo: 1 });
    b.text(xL - 7, cy - 9, o.ltp || 'LTP', { a: 'r', b: 1, sz: 13, c: C.warn, halo: 1 });
    b.text(inv ? x + 8 : x + w - 8, yH - 12, o.hi || '+V_{sat}', { a: inv ? 'l' : 'r', sz: 12.5, c: C.muted });
    b.text(inv ? x + w - 8 : x + 8, yL + 21, o.lo || '−V_{sat}', { a: inv ? 'r' : 'l', sz: 12.5, c: C.muted });
    b.dim(xL, y + h + 4, xU, y + h + 4, null, { c: C.warn });
    b.text(cx, y + h + 23, o.hyst || 'hysteresis', { b: 1, sz: 12.5, c: C.warn });
    return { xU, xL, yH, yL, cx, cy };
  }

  /**
   * Schmitt trigger circuit drawn into b; (x, y) = middle of the op-amp's left edge. inv: the input goes to the
   * − input and R1 returns the + input to ground; otherwise the input reaches the + input through R1 and the
   * − input is grounded. o: {r1v, r2v, out}.
   */
  function schmitt(b, x, y, inv, o) {
    o = o || {};
    const C = b.C;
    const A = b.opamp(x, y, { h: 84 });
    const yM = A.inv[1], yP = A.non[1], xp = x - 44, xo = A.out[0] + 30, yF = y + 78, xt = x - 150;
    if (inv) {
      b.line(xt, yM, x, yM);
      b.input(xt, yM, 'V_{in}');
      b.wire([[x, yP], [xp, yP], [xp, yF]]);
      b.res(xp, yF, xp, yF + 62, { len: 40 });
      b.gnd(xp, yF + 62);
      b.named(xp - 14, yF + (o.r1v ? 28 : 36), 'R_1', o.r1v, { a: 'r' });
    } else {
      b.line(x, yM, x - 26, yM);
      b.gnd(x - 26, yM);
      b.res(xt, yP, xp, yP);
      b.line(xp, yP, x, yP);
      b.line(xp, yP, xp, yF);
      b.input(xt, yP, 'V_{in}');
      b.named((xt + xp) / 2, yP - 14, 'R_1', o.r1v);
    }
    b.res(xp, yF, xo, yF, { c: C.accent });
    b.line(xo, yF, xo, y);
    b.line(A.out[0], y, xo, y);
    b.dot(xo, y);
    b.dot(xp, inv ? yF : yP);
    b.named((xp + xo) / 2, yF + 26, 'R_2', o.r2v, { c: C.accent });
    b.text((xp + xo) / 2, yF - 14, 'positive feedback', { sz: 12.5, c: C.accent });
    b.text(x - 8, yP + 17, 'V_+', { a: 'r', sz: 12.5, c: C.muted });
    const xe = xo + 34;
    b.line(xo, y, xe, y, { c: C.accent });
    b.term(xe, y, { c: C.accent });
    b.text(xe, y - 12, o.out || 'V_{out}', { b: 1, c: C.accent });
    return { A, xp, xo, xe, yM, yP, yF, xt };
  }

  /** Inverting Schmitt trigger and its hysteresis loop. */
  function schmittSvg() {
    const b = F(720, 292, 'Inverting Schmitt trigger: the input drives the minus input, and R1 and R2 feed a fraction of the output back to the plus input. Its transfer curve is a loop: the output is high for low inputs, drops at the upper trip point as the input rises and returns at the lower trip point as it falls');
    schmitt(b, 200, 96, true);
    loop(b, 440, 30, 250, 208, true);
    return b.svg();
  }

  /** Non-inverting Schmitt trigger and its hysteresis loop. */
  function nonInvSvg() {
    const b = F(720, 262, 'Non-inverting Schmitt trigger: the input reaches the plus input through R1, R2 feeds the output back to the same input, and the minus input is grounded. Its loop runs the other way: the output is low for low inputs, jumps high at the upper trip point and returns at the lower trip point');
    schmitt(b, 200, 100, false);
    loop(b, 440, 20, 250, 196, false);
    return b.svg();
  }

  /** A noisy slow sine into a plain comparator and into an inverting Schmitt trigger (R1 = 10 kΩ, R2 = 82 kΩ). */
  function noisySvg() {
    const B = 10 / (10 + 82), utp = B * VSAT;
    const noise = K.noise(11, 300, 700, 9);
    const vin = (u) => 5 * Math.sin(TAU * u) + 0.4 * noise(u);
    const u0 = 0.431, u1 = 0.569, M = 2400, du = (u1 - u0) / M; // the window around the falling crossing at u = 0.5
    let state = 1; // inverting Schmitt trigger: high until the input has risen past the UTP
    for (let u = 0; u < u0; u += du) {
      const v = vin(u);
      if (state > 0 && v > utp) state = -1;
      else if (state < 0 && v < -utp) state = 1;
    }
    const zin = [], cmp = [], sch = [];
    let e1 = 0, e2 = 0, kS = -1;
    for (let k = 0; k <= M; k++) {
      const v = vin(u0 + k * du);
      zin.push(v);
      const c = v > 0 ? -1 : 1;
      if (k && c !== cmp[k - 1]) e1++;
      cmp.push(c);
      const was = state;
      if (state > 0 && v > utp) state = -1;
      else if (state < 0 && v < -utp) state = 1;
      if (state !== was) {
        e2++;
        kS = k;
      }
      sch.push(state);
    }
    const b = F(720, 486, 'A slow 5 volt sine wave with 0.4 volts of noise, and one of its crossings enlarged. A plain inverting comparator with its threshold at 0 volts switches ' + e1 + ' times as the noisy input wanders across 0 volts. An inverting Schmitt trigger with trip points of plus and minus ' + utp.toFixed(2) + ' volts switches once, when the input reaches the lower trip point');
    const C = b.C;
    const x = 92, w = 600;
    const sIn = b.strip(x, 34, w, 92, 'noisy input, one cycle', { lo: -6.5, hi: 6.5, ticks: [[5, '+5 V'], [0, '0 V'], [-5, '−5 V']] }, { c: C.analog });
    const sZ = b.strip(x, 168, w, 116, 'the marked crossing, enlarged', { lo: -2.5, hi: 2.5, ticks: [[utp, '+' + utp.toFixed(2) + ' V'], [0, '0 V'], [-utp, '−' + utp.toFixed(2) + ' V']] }, { c: C.analog });
    const sC = b.strip(x, 320, w, 44, 'plain comparator, threshold 0 V: ' + e1 + ' edges', { lo: -1.5, hi: 1.5, ticks: [[1, '+V_{sat}'], [-1, '−V_{sat}']] }, { c: C.bad });
    const sS = b.strip(x, 398, w, 44, 'Schmitt trigger: ' + e2 + ' edge, at the lower trip point', { lo: -1.5, hi: 1.5, ticks: [[1, '+V_{sat}'], [-1, '−V_{sat}']] }, { c: C.accent });
    [sIn, sZ].forEach((s) => {
      b.rect(x, s.Y(utp), w, s.Y(-utp) - s.Y(utp), { c: 'none', w: 0, fill: C.warn, fop: 0.14 });
      [utp, -utp].forEach((v) => b.line(x, s.Y(v), x + w, s.Y(v), { c: C.warn, w: 1.5, dash: '6 4' }));
    });
    b.wave(sIn, vin, { c: C.analog, n: 3000, w: 1.4 });
    b.rect(x + u0 * w, 38, (u1 - u0) * w, 84, { c: C.accent, w: 1.6, dash: '4 3', r: 3 });
    b.wire([[x + u0 * w, 122], [x, 168]], { c: C.accent, w: 1, dash: '2 4' });
    b.wire([[x + u1 * w, 122], [x + w, 168]], { c: C.accent, w: 1, dash: '2 4' });
    b.text(x + 0.75 * w, sIn.Y(utp) - 7, 'UTP', { b: 1, sz: 12.5, c: C.warn });
    b.text(x + 0.25 * w, sIn.Y(-utp) + 16, 'LTP', { b: 1, sz: 12.5, c: C.warn });
    const at = (arr) => (u) => arr[Math.min(M, Math.round(u * M))];
    b.wave(sZ, at(zin), { c: C.analog, n: M, w: 1.6 });
    b.text(x + w - 8, sZ.Y(utp) - 7, 'UTP', { a: 'r', b: 1, sz: 12.5, c: C.warn });
    b.text(x + 8, sZ.Y(-utp) + 16, 'LTP', { a: 'l', b: 1, sz: 12.5, c: C.warn });
    b.wave(sC, at(cmp), { c: C.bad, n: M, w: 1.8 });
    b.wave(sS, at(sch), { n: M });
    if (kS >= 0) {
      const xs = x + (kS / M) * w;
      b.line(xs, 168, xs, 442, { c: C.muted, w: 1, dash: '2 4' });
      b.mark(xs, sZ.Y(-utp), { r: 4, c: C.warn });
    }
    b.text(x + w, 470, 'Schmitt trigger: R_1 = 10 kΩ, R_2 = 82 kΩ, V_{sat} = ±13.5 V', { a: 'r', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** The non-inverting example: as given. */
  function nonGivenSvg() {
    const b = F(600, 236, 'Non-inverting Schmitt trigger with R1 = 10 kilohms from the input and R2 = 47 kilohms from the output, the minus input grounded, output levels of plus and minus 13.5 volts');
    const g = schmitt(b, 250, 86, false, { r1v: '10 kΩ', r2v: '47 kΩ', out: 'V_{out}' });
    b.text(g.xe + 12, 86 + 24, '±13.5 V', { a: 'l', sz: 12.5, c: b.C.muted });
    b.lines(g.xp - 16, g.yP + 36, ['triangle wave,', '5 V or 2.5 V peak'], { a: 'r', sz: 12.5, c: b.C.muted });
    return b.svg();
  }

  /** The non-inverting example solved: the loop with its trip points and the outputs for both triangles. */
  function nonSolvedSvg() {
    const R1 = 10e3, R2 = 47e3, utp = (VSAT * R1) / R2;
    const b = F(740, 330, 'The example solved. The loop switches at plus and minus ' + utp.toFixed(2) + ' volts. The 5 volt triangle crosses both trip points, so the output is a square wave that goes high as the input rises through the upper trip point and low as it falls through the lower one. The 2.5 volt triangle stays between the trip points and the output never changes');
    const C = b.C;
    loop(b, 22, 40, 216, 196, false, { utp: '+' + utp.toFixed(2) + ' V', ltp: '−' + utp.toFixed(2) + ' V', hi: '+13.5 V', lo: '−13.5 V', hyst: (2 * utp).toFixed(2) + ' V' });
    const x = 326, w = 392, N = 2400;
    const sIn = b.strip(x, 40, w, 130, 'inputs', { lo: -6, hi: 6, ticks: [[5, '+5 V'], [0, '0 V'], [-5, '−5 V']] }, { c: C.analog });
    const sOut = b.strip(x, 208, w, 76, 'outputs', { lo: -17, hi: 17, ticks: [[VSAT, '+13.5 V'], [-VSAT, '−13.5 V']] }, { c: C.accent });
    b.rect(x, sIn.Y(utp), w, sIn.Y(-utp) - sIn.Y(utp), { c: 'none', w: 0, fill: C.warn, fop: 0.14 });
    [utp, -utp].forEach((v) => b.line(x, sIn.Y(v), x + w, sIn.Y(v), { c: C.warn, w: 1.5, dash: '6 4' }));
    b.text(x + w - 6, sIn.Y(utp) - 6, 'UTP', { a: 'r', b: 1, sz: 12.5, c: C.warn, halo: 1 });
    b.text(x + w - 6, sIn.Y(-utp) + 15, 'LTP', { a: 'r', b: 1, sz: 12.5, c: C.warn, halo: 1 });
    const big = (u) => 5 * K.tri(2 * u), small = (u) => 2.5 * K.tri(2 * u);
    const out = [];
    let state = -1;
    for (let k = 0; k <= N; k++) {
      const v = big(k / N);
      const was = state;
      if (state < 0 && v > utp) state = 1;
      else if (state > 0 && v < -utp) state = -1;
      if (state !== was) {
        const xx = x + (k / N) * w;
        b.line(xx, 40, xx, 284, { c: C.muted, w: 1, dash: '2 4' });
        b.mark(xx, sIn.Y(state > 0 ? utp : -utp), { r: 4, c: C.warn });
      }
      out.push(state * VSAT);
    }
    b.wave(sIn, small, { c: C.muted, dash: '5 4', w: 2 });
    b.wave(sIn, big, { c: C.analog });
    b.wave(sOut, () => -VSAT, { c: C.muted, dash: '5 4', w: 2 });
    b.wave(sOut, (u) => out[Math.min(N, Math.round(u * N))], { n: N });
    b.text(x + 8, 306, '5 V triangle: a ±13.5 V square wave', { a: 'l', b: 1, sz: 12.5, c: C.accent });
    b.text(x + 8, 323, '2.5 V triangle (dashed): never reaches a trip point, no change', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** The design example: the inverting trigger with the wanted trip points, or with the chosen resistors. */
  function designSvg(solved) {
    const B = 1 / 28, utp = B * VSAT;
    const b = F(720, 292, solved
      ? 'The design solved: R1 = 1 kilohm and R2 = 27 kilohms give trip points of plus and minus ' + utp.toFixed(3) + ' volts, a hysteresis of ' + (2 * utp).toFixed(2) + ' volts'
      : 'Inverting Schmitt trigger with output levels of plus and minus 13.5 volts; R1 and R2 are to be chosen for trip points of about plus and minus 0.5 volts');
    schmitt(b, 200, 96, true, { r1v: solved ? '1 kΩ' : '= ?', r2v: solved ? '27 kΩ' : '= ?' });
    loop(b, 440, 30, 250, 208, true, solved
      ? { utp: '+' + utp.toFixed(3) + ' V', ltp: '−' + utp.toFixed(3) + ' V', hi: '+13.5 V', lo: '−13.5 V', hyst: (2 * utp).toFixed(2) + ' V' }
      : { utp: '+0.5 V', ltp: '−0.5 V', hi: '+13.5 V', lo: '−13.5 V', hyst: '1.0 V wanted' });
    return b.svg();
  }

  /** Output limiting with Zener diodes (4.7 V parts as an example). */
  function limitSvg() {
    const VZ = 4.7, VF = 0.7;
    const b = F(720, 330, 'Limiting a comparator output. Left: a series resistor and two 4.7 volt Zener diodes back to back to ground hold the output at plus and minus 5.4 volts. Right: a single Zener holds it between −0.7 volts and +4.7 volts');
    const C = b.C;
    const one = (x0, title, two) => {
      b.panel(x0, 8, 348, 314, title);
      const hi = two ? VZ + VF : VZ, lo = two ? -(VZ + VF) : -VF;
      const A = b.opamp(x0 + 44, 92, { h: 64 });
      const xn = x0 + 220, yo = 92;
      b.res(A.out[0], yo, xn, yo);
      b.named((A.out[0] + xn) / 2, yo - 14, 'R');
      b.text(A.out[0] + 6, yo + 20, '±13.5 V', { a: 'l', sz: 12.5, c: C.muted });
      if (two) {
        b.diode(xn, yo + 44, xn, yo, { kind: 'zener' });
        b.diode(xn, yo + 44, xn, yo + 88, { kind: 'zener' });
      } else {
        b.diode(xn, yo + 88, xn, yo, { kind: 'zener' });
      }
      b.gnd(xn, yo + 88);
      b.text(xn + 18, yo + 48, two ? '2 × ' + VZ + ' V' : VZ + ' V', { a: 'l', b: 1, sz: 13 });
      b.text(xn + 18, yo + 64, two ? 'Zeners' : 'Zener', { a: 'l', sz: 12.5, c: C.muted });
      b.dot(xn, yo);
      b.line(xn, yo, xn + 60, yo, { c: C.accent });
      b.term(xn + 60, yo, { c: C.accent });
      b.text(xn + 60, yo - 12, 'V_{out}', { b: 1, c: C.accent });
      const s = b.strip(x0 + 76, 226, 252, 76, null, { lo: -16, hi: 16, ticks: [[hi, sgn(Math.round(hi * 10) / 10) + ' V'], [lo, sgn(Math.round(lo * 10) / 10) + ' V'], [0, '', 1]] });
      const raw = (u) => VSAT * K.sq(2 * u + 0.25);
      b.wave(s, raw, { c: C.muted, dash: '5 4', w: 1.8, n: 1200 });
      b.wave(s, (u) => K.clamp(raw(u), lo, hi), { n: 1200 });
    };
    one(8, 'Two Zeners back to back: ±(V_Z + 0.7 V)', true);
    one(364, 'One Zener: −0.7 V to +V_Z', false);
    return b.svg();
  }

  /** Switching speed: an op-amp limited by its slew rate against a comparator chip. */
  function speedSvg() {
    const SR = 0.5; // V/µs
    const tOp = (2 * VSAT) / SR;
    const b = F(640, 270, 'Output voltage against time after the input crosses the threshold. A general-purpose op-amp slewing at 0.5 volts per microsecond needs ' + tOp + ' microseconds to travel from −13.5 to +13.5 volts; a comparator chip gets there in about a microsecond');
    const C = b.C;
    const P = b.plot({ x: 84, y: 26, w: 520, h: 180, x0: -5, x1: 70, y0: -16, y1: 16 });
    P.xticks([0, 10, 20, 30, 40, 50, 60, 70], (v) => String(v));
    P.yticks([-VSAT, 0, VSAT], (v) => (v ? sgn(v) + ' V' : '0 V'));
    P.axes();
    const op = (t) => K.clamp(-VSAT + SR * Math.max(0, t), -VSAT, VSAT);
    const chip = (t) => K.clamp(-VSAT + 2 * VSAT * Math.max(0, t) / 1, -VSAT, VSAT);
    P.curve(chip, -5, 70, { c: C.good, n: 1500 });
    P.curve(op, -5, 70, { c: C.analog, n: 750 });
    b.text(P.X(2.5), P.Y(5), 'comparator chip: about 1 µs', { a: 'l', b: 1, sz: 12.5, c: C.good, halo: 1 });
    b.text(P.X(31), P.Y(-6), 'op-amp, slew rate 0.5 V/µs:', { a: 'l', b: 1, sz: 12.5, c: C.analog, halo: 1 });
    b.text(P.X(31), P.Y(-6) + 16, '27 V takes ' + tOp + ' µs', { a: 'l', b: 1, sz: 12.5, c: C.analog, halo: 1 });
    b.line(P.X(tOp), P.Y(-16), P.X(tOp), P.Y(VSAT), { c: C.muted, w: 1, dash: '4 4' });
    b.text(344, 250, 'time after the input crosses the threshold, µs', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** Open-collector outputs: one with its pull-up, and two sharing a pull-up (wired-AND). */
  function ocSvg() {
    const b = F(720, 300, 'Open-collector comparator outputs. Left: the output pin is the collector of a transistor inside the chip; a pull-up resistor to +5 volts makes the high level, and the transistor pulls the line to about 0 volts. Right: two such outputs share one pull-up, and the line is high only when both transistors are off');
    const C = b.C;
    b.panel(8, 8, 352, 284, 'One output and its pull-up');
    b.panel(368, 8, 344, 284, 'Two outputs, one pull-up: wired-AND');
    // left
    b.box(24, 70, 196, 150, { c: C.muted, dash: '5 4', w: 1.2, r: 8 });
    b.text(34, 210, 'comparator chip (±15 V)', { a: 'l', sz: 12.5, c: C.muted });
    const A = b.opamp(40, 140, { h: 60 });
    const T = b.npn(160, 140, { s: 20 });
    b.line(A.out[0], 140, T.b[0], 140);
    b.line(T.e[0], T.e[1], T.e[0], T.e[1] + 2);
    b.gnd(T.e[0], T.e[1] + 2);
    const yL = 92, xc = T.c[0];
    b.wire([[xc, T.c[1]], [xc, yL], [316, yL]], { c: C.accent });
    b.term(316, yL, { c: C.accent });
    b.text(316, yL + 22, 'to logic', { sz: 12.5, c: C.accent, b: 1 });
    b.res(262, 40, 262, yL, { len: 36 });
    b.dot(262, yL, { c: C.accent });
    b.line(246, 40, 278, 40, { w: 2.6 });
    b.text(286, 45, '+5 V', { a: 'l', b: 1, sz: 13, c: C.pos });
    b.text(276, 72, 'pull-up', { a: 'l', sz: 12.5, c: C.muted });
    b.lines(26, 246, ['transistor off: the pull-up lifts the line to +5 V', 'transistor on: the line is pulled to about 0 V'], { a: 'l', sz: 12.5, lh: 18 });
    // right
    const yB = 104, xr = 660;
    [[430, 'A'], [540, 'B']].forEach(([x, name]) => {
      const t = b.npn(x, 170, { s: 20 });
      b.gnd(t.e[0], t.e[1]);
      b.wire([[t.c[0], t.c[1]], [t.c[0], yB]], { c: C.accent });
      b.dot(t.c[0], yB, { c: C.accent });
      b.text(t.b[0] - 6, 175, name, { a: 'r', b: 1, sz: 13.5 });
    });
    b.line(430 + 9, yB, xr + 26, yB, { c: C.accent });
    b.term(xr + 26, yB, { c: C.accent });
    b.res(xr - 30, 52, xr - 30, yB, { len: 36 });
    b.dot(xr - 30, yB, { c: C.accent });
    b.line(xr - 46, 52, xr - 14, 52, { w: 2.6 });
    b.text(xr - 8, 57, '+5 V', { a: 'l', b: 1, sz: 13, c: C.pos });
    b.text(xr + 26, yB + 22, 'line', { sz: 12.5, b: 1, c: C.accent });
    b.lines(384, 246, ['A, B: the output transistors of two comparators', 'either one on: line low; both off: line high'], { a: 'l', sz: 12.5, lh: 18 });
    return b.svg();
  }

  /** NTC thermistor model through the example's two points: 10 kΩ at 25 °C and 2.49 kΩ at 60 °C. */
  const NTC_B = Math.log(10 / 2.49) / (1 / 298.15 - 1 / 333.15);
  const ntc = (tC) => 10e3 * Math.exp(NTC_B * (1 / (tC + 273.15) - 1 / 298.15));
  const vT = (tC) => (12 * 10e3) / (10e3 + ntc(tC));

  /** Over-temperature alarm as given: NTC divider into the + input, a reference divider into the − input, LED on the output. */
  function alarmSvg() {
    const b = F(680, 290, 'Over-temperature alarm: an NTC thermistor above a fixed 10 kilohm resistor across 12 volts drives the plus input; a reference divider R A over R B = 10 kilohms drives the minus input; the output lights an LED through 1 kilohm');
    const C = b.C;
    const A = b.opamp(356, 140, { h: 88, plusTop: 1 });
    const yP = A.non[1], yM = A.inv[1];
    const yTop = 40, yG = 236;
    b.line(110, yTop, 320, yTop, { w: 2.6 });
    b.text(215, yTop - 10, '+12 V', { b: 1, sz: 13, c: C.pos });
    // sensor divider
    const xs = 146;
    b.res(xs, yTop, xs, yP, { c: C.bad });
    b.arrow(xs - 20, (yTop + yP) / 2 + 16, xs + 20, (yTop + yP) / 2 - 16, { c: C.bad, w: 1.6, head: 7 });
    b.named(xs - 26, (yTop + yP) / 2 - 4, 'NTC', '10 kΩ at 25 °C', { a: 'r', c: C.bad });
    b.res(xs, yP, xs, yG, { len: 44 });
    b.gnd(xs, yG);
    b.text(xs - 16, (yP + yG) / 2 + 5, '10 kΩ', { a: 'r', b: 1, sz: 13 });
    b.dot(xs, yP);
    b.line(xs, yP, 356, yP);
    b.text(216, yP - 9, 'V_T', { b: 1, c: C.bad });
    // reference divider; its wire hops over the sensor wire
    const xr = 292;
    b.res(xr, yTop, xr, 100, { len: 40 });
    b.line(xr, 100, xr, yP - 7);
    b.path('M' + xr + ',' + (yP - 7).toFixed(1) + ' A7,7 0 0 1 ' + xr + ',' + (yP + 7).toFixed(1), { w: 2 });
    b.line(xr, yP + 7, xr, yM);
    b.res(xr, yM, xr, yG, { len: 40 });
    b.gnd(xr, yG);
    b.dot(xr, yM);
    b.line(xr, yM, 356, yM);
    b.named(xr - 14, 64, 'R_A', '= ?', { a: 'r', c: C.warn });
    b.named(xr - 14, (yM + yG) / 2 - 4, 'R_B', '10 kΩ', { a: 'r' });
    b.text(xr + 34, yM + 20, 'V_{ref}', { b: 1, sz: 13, c: C.warn });
    // supplies and output
    b.line(A.top[0], A.top[1], A.top[0], A.top[1] - 18);
    b.line(A.bot[0], A.bot[1], A.bot[0], A.bot[1] + 18);
    b.text(A.top[0] + 8, A.top[1] - 9, '+12 V', { a: 'l', sz: 12.5, b: 1, c: C.pos });
    b.text(A.bot[0] + 8, A.bot[1] + 17, '0 V', { a: 'l', sz: 12.5, c: C.muted });
    const xo = A.out[0] + 96;
    b.line(A.out[0], 140, xo, 140);
    b.res(xo, 140, xo, 196, { len: 36 });
    b.text(xo + 14, 172, '1 kΩ', { a: 'l', b: 1, sz: 13 });
    b.diode(xo, 196, xo, yG, { kind: 'led', side: 1, c: C.bad });
    b.gnd(xo, yG);
    b.text(xo + 18, 222, 'alarm LED', { a: 'l', b: 1, sz: 13, c: C.bad });
    return b.svg();
  }

  /** The alarm solved: the sensor voltage against temperature, with the reference and the switching point. */
  function alarmSolvedSvg() {
    const b = F(640, 300, 'Sensor voltage against temperature for the thermistor divider: 6.0 volts at 25 degrees, rising through the 9.6 volt reference at 60 degrees, where the output goes high and the LED lights');
    const C = b.C;
    const P = b.plot({ x: 70, y: 26, w: 530, h: 200, x0: 0, x1: 80, y0: 0, y1: 12 });
    b.rect(P.X(60), 26, P.X(80) - P.X(60), 200, { c: 'none', w: 0, fill: C.bad, fop: 0.1 });
    P.xticks([0, 10, 20, 30, 40, 50, 60, 70, 80], (v) => String(v));
    P.yticks([0, 3, 6, 9, 12], (v) => v + ' V');
    P.axes();
    const vref = vT(60);
    b.line(P.X(0), P.Y(vref), P.X(80), P.Y(vref), { c: C.warn, w: 1.6, dash: '6 4' });
    b.text(P.X(1.5), P.Y(vref) - 7, 'V_{ref} = ' + vref.toFixed(1) + ' V (R_A = 2.49 kΩ)', { a: 'l', b: 1, sz: 12.5, c: C.warn });
    P.curve(vT, 0, 80, { c: C.bad, w: 2.6 });
    b.text(P.X(11), P.Y(vT(11)) + 22, 'V_T', { a: 'l', b: 1, sz: 13.5, c: C.bad });
    b.mark(P.X(25), P.Y(vT(25)), { c: C.bad });
    b.text(P.X(25) + 10, P.Y(vT(25)) + 16, '25 °C: ' + vT(25).toFixed(1) + ' V', { a: 'l', b: 1, sz: 12.5 });
    b.mark(P.X(60), P.Y(vref), { c: C.bad });
    b.text(P.X(60) - 8, P.Y(vref) + 42, '60 °C: ' + vref.toFixed(1) + ' V', { a: 'r', b: 1, sz: 12.5 });
    b.text(P.X(70), P.Y(2.2), 'output high:', { sz: 12.5, b: 1, c: C.bad });
    b.text(P.X(70), P.Y(2.2) + 16, 'LED on', { sz: 12.5, b: 1, c: C.bad });
    b.text(P.X(30), P.Y(2.2), 'output low: LED off', { sz: 12.5, c: C.muted });
    b.text(335, 268, 'temperature, °C', { sz: 12.5, c: C.muted });
    b.text(600, 290, 'curve: a thermistor with B ≈ ' + Math.round(NTC_B / 10) * 10 + ' K, which fits both given values', { a: 'r', sz: 12, c: C.muted });
    return b.svg();
  }

  EL.lesson({
    id: 'comparators',
    subcategory: 'op-amps',
    title: 'Comparators and Schmitt triggers',
    summary: 'Without negative feedback an op-amp makes a yes/no decision; positive feedback adds hysteresis so that noise cannot make it change its mind.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Explain how a comparator turns the sign of $V_+ - V_-$ into a high or low output, and set its threshold with a divider or Zener reference',
      'Explain why noise makes a plain comparator chatter, and how positive feedback creates two trip points',
      'Calculate the upper and lower trip points and the hysteresis of inverting and non-inverting Schmitt triggers',
      'Describe window comparators, output limiting and the open-collector outputs of dedicated comparator ICs',
      'Design a simple threshold alarm and a sine-to-square converter',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 19, section 1 (Comparators: zero-level detection, nonzero-level detection, effects of input noise, hysteresis, output bounding)' },
      { book: 'terrell', where: 'Chapter 3, Comparators (3.1 fundamentals, 3.2 zero-crossing detector, 3.3–3.4 hysteresis, 3.5 window comparator, 3.6 output limiting, 3.8 nonideal considerations)' },
      { book: 'grob', where: 'Chapter 33, section 33-4 (popular op-amp circuits)' },
      { book: 'scherz', where: 'Chapter 8, Operational Amplifiers (8.5 Positive Feedback, 8.12 Comparators to 8.16 Voltage-Level Indicator)' },
      { book: 'kleitz', where: 'Chapter 11, Practical Considerations for Digital Design (11-3 Schmitt Trigger ICs)' },
      { book: 'maini', where: 'Chapter 4, Logic Gates and Related Devices (4.8 Schmitt Gates)' },
    ],
    tags: ['comparator', 'Schmitt trigger', 'hysteresis', 'positive feedback', 'trip point', 'window comparator', 'open collector', 'zero-crossing detector'],
    blocks: [
      { type: 'text', md:
        'An op-amp’s [[open-loop gain]] is enormous, perhaps 200,000. Every circuit so far tamed it with [[negative feedback]]. Now leave the feedback off. If $V_+$ is above $V_-$ by even a fraction of a millivolt, the output races to its positive limit; if it is below, the output slams to the negative one. There is no useful middle ground.\n\n' +
        'That is exactly what you want when the question is **yes or no**: is the temperature above the limit? Is the sine wave positive right now? Is the battery run down? A circuit that answers that question is a [[comparator]]: it compares two voltages and reports which is larger as one of two output levels. (It has nothing to do with the digital [magnitude comparator](#lesson-comparators-digital), which compares two binary numbers bit by bit.)' },
      { type: 'formula', tex: 'V_{out} = +V_{sat} \\text{ if } V_+ > V_- \\quad V_{out} = -V_{sat} \\text{ if } V_+ < V_-', caption: 'The comparator rule (the output sits at the saturation limits, not at the supply rails).',
        where: [['V_+, V_-', 'voltages at the non-inverting and inverting inputs, V'], ['V_{sat}', 'output saturation level, V (about 1.5 V inside the supplies for a general-purpose op-amp)']] },
      { type: 'figure', svg: ruleSvg(),
        caption: 'The bare op-amp and what it does to the difference between its inputs, computed for a gain of 200,000 and $V_{sat}$ = ±13.5 V. The horizontal scale is in *microvolts*: any difference larger than about 68 µV puts the output hard against one limit or the other.' },

      { type: 'text', md:
        '## Zero-crossing and reference levels\n\n' +
        'Ground the − input and drive the + input with a sine wave. Whenever the sine is positive the output is high; whenever it is negative, low. The output changes state each time the input crosses 0 V: this is a [[zero-crossing detector]], and it turns any waveform into a square wave of the same frequency. Swap the inputs and the output is inverted.' },
      { type: 'figure', svg: zeroSvg(),
        caption: 'A zero-crossing detector. Every time the sine passes through 0 V (dotted lines) the output snaps from one limit to the other, so the square wave has exactly the frequency of the input.' },
      { type: 'text', md:
        'To switch at some other level, put a **reference voltage** on the other input. A divider from the supply is the simplest source, $V_{ref} = V_S R_2/(R_1 + R_2)$; a [[Zener diode]] with a series resistor gives a reference that does not follow supply ripple.' },
      { type: 'figure', svg: refSvg(),
        caption: 'Two ways to make the reference. The divider is simplest, but its output moves with the supply; the Zener holds its own voltage.' },
      { type: 'example', title: 'A comparator sets the duty cycle',
        problem: 'A 5 V peak sine wave drives the + input of a comparator on ±15 V supplies ($V_{sat}$ = ±13.5 V). The − input is held at +2.0 V. Describe the output and find the fraction of each cycle for which it is high.',
        steps: [
          'The output is high while $5\\sin\\theta > 2$, that is while $\\sin\\theta > 0.4$.',
          '$\\sin\\theta = 0.4$ at θ = 23.6° and at 180° − 23.6° = 156.4°.',
          'High for 156.4° − 23.6° = 132.8° of every 360°: a duty cycle of 132.8/360 = **36.9 %**.',
          'The output is a rectangular wave between +13.5 V and −13.5 V at the input frequency. Moving the reference changes its duty cycle.',
        ],
        answer: 'A ±13.5 V rectangular wave, high for about 37 % of each cycle.',
        figure: { svg: dutyGivenSvg(), caption: 'The circuit as given: the sine on the + input, the +2.0 V reference on the − input.' },
        solved: { svg: dutySolvedSvg(), caption: 'The output is high only while the sine is above the reference (shaded): from 23.6° to 156.4° of each cycle. Raise the reference and the shaded part, and with it the duty cycle, shrinks.' } },

      { type: 'text', md:
        '## Noise makes a comparator chatter\n\n' +
        'Real signals carry noise. Far from the threshold that does not matter. But a slow signal spends a long time *near* the threshold, and there a few millivolts of noise can carry the input back and forth across it many times. The comparator obediently follows every crossing, and instead of one clean edge the output gives a burst of them: [[chatter]]. A counter would count each one; a relay would buzz.' },
      { type: 'sim', id: 'schmitt-trigger-scope', params: { circuit: 'comp', input: 'sine', amp: 5, noise: 0.4, Vref: 0, zoom: false }, title: 'A plain comparator chatters',
        caption: 'A slow sine with a little noise, into a comparator with its threshold at 0 V. Count the output edges per cycle, then switch on **Zoom** to see a burst. Later, change the circuit to *Inverting Schmitt* and watch the chatter disappear.' },
      { type: 'check', question: { type: 'mcq',
        q: 'A comparator switches cleanly with a fast square-wave input, but chatters when the same circuit watches a slowly changing temperature sensor. Why?',
        choices: ['The temperature sensor’s voltage is too large', 'The slow signal lingers near the threshold, so noise can cross it several times', 'Comparators only work at high frequencies', 'The op-amp has negative feedback'], answer: 1,
        explain: 'A fast edge goes straight through the threshold. A slow signal spends a long time within a few millivolts of it, and noise carries it back and forth across the threshold several times.' } },

      { type: 'text', md:
        '## Positive feedback: two thresholds\n\n' +
        'The cure is to make the threshold **move** once the output has switched. Feed a fraction of the output back to the **+** input, the opposite of negative feedback. While the output is high, the + input sits a little above the reference, so the input must rise to that higher level, the **upper trip point (UTP)**, before the output switches. The moment it does, the output goes low and drags the + input below the reference, to the **lower trip point (LTP)**. A small wobble of noise back across the old threshold now changes nothing: the input would have to fall all the way to the LTP.\n\n' +
        'This is [[positive feedback]]: it helps the change along instead of resisting it, which also makes the edge faster. A comparator with positive feedback is a [[Schmitt trigger]], and the gap between its two [[trip point|trip points]] is its [[comparator hysteresis|hysteresis]].' },
      { type: 'figure', svg: schmittSvg(),
        caption: 'Inverting Schmitt trigger. $R_1$ and $R_2$ feed a fraction of the output back to the + input. The transfer curve is a loop: going up, the output switches at the UTP; coming down, at the LTP.' },
      { type: 'steps', title: 'Finding the trip points (inverting Schmitt, reference at 0 V)', items: [
        { title: 'Feedback fraction', md: 'With no current into the + input, $R_1$ and $R_2$ divide the output: $V_+ = V_{out} \\cdot R_1/(R_1 + R_2)$. Call that fraction $B$.' },
        { title: 'Output high', md: '$V_+ = +B V_{sat}$. The input must rise past this to switch the output: UTP = $+B V_{sat}$.' },
        { title: 'Output low', md: '$V_+ = -B V_{sat}$. The input must fall below this to switch back: LTP = $-B V_{sat}$.' },
        { title: 'Hysteresis', md: 'The gap is $2 B V_{sat}$. Make it larger than the noise peak-to-peak and the chatter is gone.' },
      ] },
      { type: 'formula', tex: 'B = \\frac{R_1}{R_1 + R_2} \\quad V_{UTP} = +B V_{sat} \\quad V_{LTP} = -B V_{sat} \\quad V_H = 2 B V_{sat}', caption: 'Inverting Schmitt trigger with $R_1$ returned to 0 V.',
        where: [['B', 'feedback fraction'], ['R_1', 'resistor from the + input to the reference (here ground), Ω'], ['R_2', 'feedback resistor from the output to the + input, Ω'], ['V_H', 'hysteresis, V'], ['V_{sat}', 'output level, V (use the actual positive and negative levels if they differ)']] },
      { type: 'figure', svg: noisySvg(),
        caption: 'The same noisy sine into both circuits (computed), with one crossing enlarged. The plain comparator switches every time the noise carries the input across 0 V. The Schmitt trigger, here with $R_1$ = 10 kΩ and $R_2$ = 82 kΩ, waits until the input reaches the far side of the shaded band, and by then the noise can no longer bring it back.' },
      { type: 'text', md:
        'If $R_1$ goes to a reference $V_{ref}$ instead of ground, both trip points shift by $V_{ref}R_2/(R_1 + R_2)$ and the width stays the same.\n\n' +
        'In the **non-inverting** Schmitt trigger the input goes through $R_1$ to the + input, $R_2$ feeds back from the output, and the − input sits at the reference. With the reference at 0 V the trip points are $\\pm V_{sat} R_1/R_2$, and the output goes *high* as the input rises past the UTP.' },
      { type: 'figure', svg: nonInvSvg(),
        caption: 'Non-inverting Schmitt trigger. $R_1$ and $R_2$ now mix the input and the output at the + input, and the loop runs the other way around: low on the left, high on the right.' },
      { type: 'formula', tex: 'V_{UTP} = +V_{sat} \\frac{R_1}{R_2} \\quad V_{LTP} = -V_{sat} \\frac{R_1}{R_2} \\quad V_H = 2 V_{sat} \\frac{R_1}{R_2}', caption: 'Non-inverting Schmitt trigger with the − input at 0 V. The + input is at 0 V, and the output switches, when $V_{in}/R_1 = -V_{out}/R_2$.',
        where: [['R_1', 'resistor from the input to the + input, Ω'], ['R_2', 'feedback resistor from the output to the + input, Ω (it must be larger than $R_1$, or the trip points lie beyond the output levels)'], ['V_{sat}', 'output level, V'], ['V_H', 'hysteresis, V']] },
      { type: 'example', title: 'The same two resistors, the other way around',
        problem: 'A non-inverting Schmitt trigger has $R_1$ = 10 kΩ from the input and $R_2$ = 47 kΩ from the output, with the − input grounded and $V_{sat}$ = ±13.5 V. Find its trip points. What does it do with a 5 V peak triangle wave, and with one of 2.5 V peak?',
        steps: [
          '$R_1/R_2$ = 10/47 = 0.213.',
          'UTP = +13.5 × 0.213 = **+2.87 V**; LTP = **−2.87 V**; hysteresis 5.74 V.',
          'The 5 V triangle passes both trip points, so the output is a ±13.5 V square wave at the input frequency: it goes high as the input rises through +2.87 V and low as it falls through −2.87 V.',
          'The 2.5 V triangle never reaches either trip point. The output stays where it was and nothing comes out.',
          'For comparison, the same resistors in the inverting circuit give $B$ = 10/57 and trip points of ±2.37 V: the divider is $R_1/(R_1 + R_2)$ there and $R_1/R_2$ here.',
        ],
        answer: 'Trip points ±2.87 V. The 5 V wave gives a square wave; the 2.5 V wave gives no output change at all.',
        figure: { svg: nonGivenSvg(), caption: 'The circuit as given.' },
        solved: { svg: nonSolvedSvg(), caption: 'Left: the loop with its trip points. Right: the 5 V triangle crosses both trip points (dots) and the output follows as a square wave, a little late. The 2.5 V triangle stays inside the band, so the output never moves.' } },
      { type: 'sim', id: 'schmitt-trigger-scope', params: { circuit: 'inv', input: 'sine', amp: 5, noise: 0.4, R1: 10000, R2: 47000, Vref: 0 }, title: 'Schmitt trigger bench',
        caption: 'The dashed lines on the scope are the UTP and LTP. Shrink the hysteresis (raise $R_2$) until it is smaller than the noise and the chatter comes back. Choose **Input: DC knob** to measure the trip points yourself.' },
      { type: 'example', title: 'Designing for ±0.5 V trip points',
        problem: 'An inverting Schmitt trigger on ±15 V supplies ($V_{sat}$ = ±13.5 V) should switch at about +0.5 V and −0.5 V. Choose $R_1$ and $R_2$ from the E12 series.',
        steps: [
          '$B = V_{UTP}/V_{sat}$ = 0.5 / 13.5 = 0.037.',
          '$B = R_1/(R_1 + R_2)$, so $R_2/R_1 = 1/B - 1$ = 26.',
          'Choose $R_1$ = 1 kΩ; then $R_2$ ≈ 26 kΩ, and the nearest E12 value is **27 kΩ**.',
          'Check: $B$ = 1/28 = 0.0357, UTP = +0.482 V, LTP = −0.482 V, hysteresis **0.96 V**.',
        ],
        answer: '$R_1$ = 1 kΩ, $R_2$ = 27 kΩ: trip points ±0.48 V.',
        figure: { svg: designSvg(false), caption: 'The circuit and the loop it should have. (The loop is not to scale: its real width is a small fraction of the output swing.)' },
        solved: { svg: designSvg(true), caption: 'The nearest standard value for $R_2$ puts the trip points at ±0.482 V, close enough to the ±0.5 V asked for.' } },
      { type: 'check', question: { type: 'numeric',
        q: 'An inverting Schmitt trigger has $R_1$ = 10 kΩ (to ground) and $R_2$ = 47 kΩ, and its output saturates at ±13.5 V. What is its upper trip point?',
        answer: 2.368, unit: 'V', tolerance: 0.02,
        calc: [{ expr: '10e3/(10e3+47e3)', label: 'Feedback fraction B', eng: false }, { expr: 'Ans*13.5', label: 'UTP = B × Vsat' }],
        explain: '$B$ = 10/(10 + 47) = 0.1754, so UTP = 0.1754 × 13.5 = **+2.37 V** (and the LTP is −2.37 V).' } },
      { type: 'callout', kind: 'note', title: 'Hysteresis is not free', md:
        'The output now switches 0.5 V (or 2.4 V) after the true crossing, not at it. For a sine-to-square converter that is a small delay; for a level alarm it means the alarm switches on at one level and off at a lower one. That is often exactly what you want: a thermostat with no hysteresis would click on and off continuously as the temperature hovered at the set point.' },

      { type: 'text', md:
        '## Window comparators\n\n' +
        'Sometimes the question is “is the voltage *between* two limits?” A battery should be above 11 V but below 14.4 V; a supply rail should stay within ±5 %. Use two comparators: one watches the upper limit $V_H$, the other the lower limit $V_L$, and their outputs are combined. That is a [[window comparator]].' },
      { type: 'sim', id: 'window-comparator', params: { mode: 'diode', source: 'sweep', VL: 3, VH: 7 }, title: 'Window comparator',
        caption: 'Watch the input sweep through the window. With op-amps, two diodes OR the outputs so that either comparator can raise the alarm. Switch to *Open-collector + pull-up*: the two outputs are simply wired together, and the line is high only when both let go.' },
      { type: 'table', caption: 'What the two comparators decide.',
        head: ['Input', 'Upper comparator', 'Lower comparator', 'Diode-OR output (alarm)', 'Open-collector line'],
        rows: [
          ['above $V_H$', 'active', 'idle', 'high: alarm on', 'pulled low'],
          ['between $V_L$ and $V_H$', 'idle', 'idle', '0 V: alarm off', 'high (in range)'],
          ['below $V_L$', 'idle', 'active', 'high: alarm on', 'pulled low'],
        ] },

      { type: 'text', md:
        '## Limiting the output\n\n' +
        'An op-amp comparator swings between about ±13.5 V, which would destroy a 5 V logic input. [[output limiting|Limit the output]]: a series resistor and two Zener diodes back to back from the output to ground clamp it at about $\\pm(V_Z + 0.7)$ V. Put the same Zeners across the feedback path and the op-amp itself is held at those levels. For one-sided limiting, use a single Zener or a diode so that the output runs from about −0.7 V to $V_Z$.' },
      { type: 'formula', tex: 'V_{out} \\approx \\pm(V_Z + 0.7 \\text{ V})', caption: 'Output of a comparator limited by two back-to-back Zener diodes.',
        where: [['V_Z', 'Zener voltage, V'], ['0.7 V', 'forward drop of the other Zener, which conducts like an ordinary diode']] },
      { type: 'figure', svg: limitSvg(),
        caption: 'Output limiting with 4.7 V Zener diodes. Dashed: the op-amp’s own ±13.5 V swing. Two Zeners back to back hold the output at ±5.4 V; a single Zener gives 0.7 V below ground and 4.7 V above it, safe for a 5 V logic input.' },

      { type: 'text', md:
        '## Dedicated comparator chips\n\n' +
        'Any op-amp can be a comparator, but chips built for the job do it better. An op-amp is designed to be *stable* with feedback, which makes it slow when driven hard: a general-purpose op-amp with a [[slew rate]] of 0.5 V/µs needs about 50 µs to swing from −13.5 V to +13.5 V. A comparator chip switches in a microsecond or less.' },
      { type: 'figure', svg: speedSvg(),
        caption: 'The same output step from both kinds of chip. The op-amp cannot change its output faster than its slew rate allows, so a 27 V swing takes 54 µs; a comparator chip is there in about a microsecond.' },
      { type: 'text', md:
        'Most comparator chips have an [[open-collector output]]: the output pin is just a transistor that can pull the line to ground, or let go. You add a [[pull-up resistor]] to whatever supply the next stage uses, so a comparator running from ±15 V can hand a clean 0 V / 5 V signal to a microcontroller. Several open-collector outputs can share one pull-up; the line is high only when all of them let go, a [[wired-AND]].' },
      { type: 'figure', svg: ocSvg(),
        caption: 'An open-collector output can only pull down. The pull-up resistor supplies the high level, from whatever supply the next stage uses. Tie two outputs to one pull-up and either transistor can hold the line low.' },
      { type: 'compare', items: [
        { title: 'Op-amp used as a comparator', md: '* Output swings to about ±$V_{sat}$, set by its supplies\n* Slow to switch (limited by slew rate)\n* Some op-amps misbehave with large voltages between the inputs\n* Fine for slow signals and simple jobs' },
        { title: 'Comparator chip', md: '* Open-collector output: a pull-up sets the output level\n* Switches in a microsecond or less\n* Outputs can be wired together\n* Not meant for linear amplification: no negative feedback' },
      ] },

      { type: 'text', md:
        '## Practical uses\n\n' +
        'A comparator watching a sensor makes an **alarm or a thermostat**; a Schmitt trigger after a slow or noisy signal makes a clean **square wave** for a counter or a microcontroller; two of them make a **window** monitor. The next example puts a temperature sensor on the + input.' },
      { type: 'example', title: 'An over-temperature alarm',
        problem: 'An NTC thermistor of 10 kΩ at 25 °C (about 2.49 kΩ at 60 °C) sits at the top of a divider with a fixed 10 kΩ, across 12 V. The alarm should come on at 60 °C. Find $V_T$ at 25 °C and at 60 °C, and choose a reference divider $R_A$ (top) and $R_B$ = 10 kΩ (bottom) from the same 12 V.',
        steps: [
          'At 25 °C: $V_T$ = 12 × 10/(10 + 10) = **6.0 V**.',
          'At 60 °C: $V_T$ = 12 × 10/(10 + 2.49) = **9.6 V**.',
          'The reference must equal 9.6 V. A divider with the same bottom resistor matches exactly when its top resistor equals the thermistor’s value at 60 °C: $R_A$ = **2.49 kΩ** (a 1 % E96 value), or a trimmer set on the bench.',
          'Below 60 °C, $V_T$ < $V_{ref}$ and the output is low; above it, high. A 220 kΩ resistor from the output back to the + input adds about 0.1 V of hysteresis (about 1.5 °C here, where $V_T$ changes by about 0.07 V per degree), so the alarm does not flicker at the limit.',
        ],
        answer: '$V_T$ = 6.0 V at 25 °C and 9.6 V at 60 °C; $R_A$ = 2.49 kΩ.',
        figure: { svg: alarmSvg(), caption: 'Over-temperature alarm. As the [[thermistor]] warms, its resistance falls and $V_T$ rises. When $V_T$ passes $V_{ref}$ the output goes high and the LED lights.' },
        solved: { svg: alarmSolvedSvg(), caption: 'The sensor voltage climbs with temperature and meets the 9.6 V reference at 60 °C. To the right of that point $V_T$ is above $V_{ref}$, the output is high and the LED is on.' } },
      { type: 'callout', kind: 'safety', title: 'Sensors on line-powered equipment', md:
        'If the alarm watches a heater, a motor or a power supply, the thermistor may be bolted to something connected to the 120 V AC line. Use a sensor insulated for line voltage, keep the low-voltage comparator circuit separated from line-voltage wiring, and switch any line-powered load through a relay or optocoupler rated for it, never directly from the comparator. Never work on line-voltage wiring while it is plugged in.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'schmitt-trigger', height: 400 }, title: 'Build it: a Schmitt trigger',
        caption: 'The builder’s example is the **non-inverting** trigger of the worked example above ($R_1$ = 10 kΩ from the input, $R_2$ = 47 kΩ from the output, ±15 V supplies), driven by a 5 V peak, 1 kHz triangle wave. Its trip points are ±2.87 V, not the ±2.37 V of the inverting circuit on the bench earlier in this lesson. The output is a square wave of about ±13.5 V (27 V peak to peak). Click the source V1 and lower its amplitude to 2.8 V: the wave no longer reaches a trip point and the output stops switching. Put it back to 5 V and change R2 to 100 kΩ: the trip points close in to ±1.35 V and the edges move nearer to the zero crossings.' },

      { type: 'keypoints', items: [
        'Without negative feedback the op-amp’s huge gain makes the output go to $+V_{sat}$ when $V_+ > V_-$ and $-V_{sat}$ when $V_+ < V_-$: a comparator.',
        'A zero-crossing detector compares with 0 V; a divider or Zener sets any other reference.',
        'Noise near the threshold makes a plain comparator chatter.',
        'Positive feedback creates two trip points; the gap (hysteresis) must exceed the noise. Inverting Schmitt: trip points $\\pm V_{sat}R_1/(R_1 + R_2)$; non-inverting: $\\pm V_{sat}R_1/R_2$.',
        'A window comparator uses two comparators to tell whether an input lies between two limits.',
        'Zeners limit the output to about $\\pm(V_Z + 0.7)$ V.',
        'Comparator chips are fast and have open-collector outputs: add a pull-up to the logic supply; outputs can be wired together.',
      ] },
    ],
    quiz: [
      { type: 'numeric', q: 'An inverting Schmitt trigger has $R_1$ = 4.7 kΩ to ground and $R_2$ = 47 kΩ from the output, and its output saturates at ±12 V. What is its upper trip point?',
        answer: 1.091, unit: 'V', tolerance: 0.02,
        calc: [{ expr: '4.7e3/(4.7e3+47e3)', label: 'Feedback fraction B', eng: false }, { expr: 'Ans*12', label: 'UTP = B × Vsat' }],
        explain: '$B$ = 4.7/(4.7 + 47) = 0.0909, so UTP = 0.0909 × 12 = **+1.09 V**.' },
      { type: 'mcq', q: 'What causes the output of a plain comparator to chatter?',
        choices: ['Too little gain in the op-amp', 'Noise carrying a slowly changing input back and forth across the threshold', 'Using a Zener reference', 'The output saturating'], answer: 1,
        explain: 'Near the threshold, noise makes the input cross it several times, and the comparator switches each time. Hysteresis cures it.' },
      { type: 'tf', q: 'A Schmitt trigger uses negative feedback to set its two thresholds.',
        answer: false, explain: 'It uses **positive** feedback: part of the output is fed back to the + input, which moves the threshold in the direction that reinforces the change.' },
      { type: 'multi', q: 'Which are typical of a dedicated comparator chip with an open-collector output? (Select all that apply.)',
        choices: ['It needs a pull-up resistor to produce a high level', 'It switches much faster than a general-purpose op-amp', 'Several outputs can be wired together on one pull-up', 'It is designed to be used with negative feedback as an amplifier'],
        answer: [0, 1, 2], explain: 'Comparator chips are not compensated for linear operation with negative feedback; they are built to switch fast between two states.' },
      { type: 'match', q: 'Match each circuit with what it does.',
        pairs: [['Zero-crossing detector', 'Switches each time the input passes 0 V'], ['Schmitt trigger', 'Two thresholds, so noise cannot cause chatter'], ['Window comparator', 'Tells whether the input lies between two limits'], ['Back-to-back Zeners at the output', 'Limits the output swing']],
        explain: 'All four are built from comparators; they differ in the reference, the feedback and what is added to the output.' },
      { type: 'numeric', q: 'A comparator’s reference comes from a divider across 12 V: 10 kΩ on top and 4.7 kΩ to ground. At what input voltage does it switch?',
        answer: 3.837, unit: 'V', tolerance: 0.02, calc: '12*4.7e3/(10e3+4.7e3)',
        explain: '$V_{ref}$ = 12 × 4.7/(10 + 4.7) = **3.84 V**.' },
      { type: 'order', q: 'An inverting Schmitt trigger starts with a low input and a high output. Put the events in order as the input rises and then falls again.',
        items: ['The threshold sits at the UTP while the output is high', 'The input rises past the UTP', 'The output switches low and the threshold moves to the LTP', 'The input must fall below the LTP', 'The output switches high again'],
        explain: 'Each switch moves the threshold away from the input, which is what stops noise from switching it straight back.' },
      { type: 'numeric', q: 'A Schmitt trigger has trip points of +1.5 V and −0.9 V. What is its hysteresis?',
        answer: 2.4, unit: 'V', tolerance: 0.02, calc: '1.5-(-0.9)',
        explain: 'Hysteresis = UTP − LTP = 1.5 − (−0.9) = **2.4 V**.' },
      { type: 'text', q: 'What word describes the gap between the upper and lower trip points of a Schmitt trigger?',
        answer: ['hysteresis', 'hysteresis voltage', 'hysteresis width', 'dead band', 'deadband'],
        explain: 'The gap is the **hysteresis**: the output depends on the input *and* on what it was doing before.' },
      { type: 'gen', exercise: 'schmitt-trip-points' },
      { type: 'numeric', q: 'A non-inverting Schmitt trigger has $R_1$ = 10 kΩ from the input and $R_2$ = 100 kΩ from the output. The − input is grounded and the output saturates at ±13.5 V. What is its upper trip point?',
        answer: 1.35, unit: 'V', tolerance: 0.02, calc: '13.5*10e3/100e3',
        explain: 'In the non-inverting circuit the trip points are $\\pm V_{sat}R_1/R_2$ = ±13.5 × 10/100, so UTP = **+1.35 V**. (The inverting circuit with the same resistors would give 13.5 × 10/110 = 1.23 V.)' },
    ],
  });
})();
