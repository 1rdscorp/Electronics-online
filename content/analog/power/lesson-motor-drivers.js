/* Lesson: Driving motors: H-bridges, PWM, servos and steppers (Analog → Magnetism and electromagnetism, Stage 8). */
(function () {
  'use strict';
  const S = EL.powerKit.svg;
  const MUTED = 'var(--c-muted)';
  const ACC = 'var(--c-analog)';

  // PWM at three duty cycles with the average marked.
  function pwmSvg() {
    let b = '';
    const rows = [0.25, 0.5, 0.75];
    const x0 = 90, per = 110, n = 4;
    rows.forEach((D, k) => {
      const yTop = 26 + k * 62, yBot = yTop + 40;
      let d = 'M' + x0 + ' ' + yBot;
      for (let i = 0; i < n; i++) {
        const xs = x0 + i * per;
        d += ' L' + xs + ' ' + yTop + ' L' + (xs + D * per) + ' ' + yTop + ' L' + (xs + D * per) + ' ' + yBot + ' L' + (xs + per) + ' ' + yBot;
      }
      b += S.path(d, { color: 'var(--c-wire)', w: 2 });
      const ya = yBot - D * 40;
      b += S.L(x0, ya, x0 + n * per, ya, { color: ACC, w: 2.2, dash: '6 4' });
      b += S.t(x0 - 12, yTop + 25, Math.round(D * 100) + ' %', { size: 13, anchor: 'end' });
      b += S.t(x0 + n * per + 10, ya + 4, 'average ' + (D * 12).toFixed(0) + ' V', { size: 12, anchor: 'start', color: ACC });
    });
    b += S.t(x0 + 2 * per, 214, 'a 12 V supply switched at a fixed frequency; only the on-time changes', { size: 11.5, color: MUTED, weight: 500 });
    return S.svg(640, 224, b, 'PWM waveforms from a 12 V supply at duty cycles of 25, 50 and 75 percent, with dashed lines at their averages of 3, 6 and 9 volts');
  }

  const F = EL.powerKit.fig; // the new figures; S (above) still draws the PWM waveforms
  const two = (b, x, y, name, val, q) => {
    b.text(x, y, name, Object.assign({ sz: 12.5 }, q || {}));
    if (val) b.text(x, y + 15, val, Object.assign({ sz: 11.5, b: 0 }, q || {}, { c: (q && q.vc) || b.C.muted }));
  };

  // The motor's electrical model; o gives the values of the worked example.
  function modelDraw(b, ox, oy, o) {
    const C = b.C, yT = oy + 40, yB = oy + 170;
    b.term(ox + 30, yT);
    b.term(ox + 30, yB);
    b.text(ox + 30, yT - 12, '+', { sz: 15, c: C.pos });
    b.text(ox + 30, yB + 22, '−', { sz: 15, c: C.neg });
    b.text(ox + 30, (yT + yB) / 2 + 5, o.v || 'V', { sz: 14 });
    b.line(ox + 34.5, yT, ox + 60, yT);
    b.res(ox + 60, yT, ox + 150, yT);
    b.text(ox + 105, yT - 16, o.r || 'R', { sz: 13 });
    b.coil(ox + 150, yT, ox + 240, yT, { n: 4, r: 7 });
    b.text(ox + 195, yT - 18, o.l || 'L', { sz: 13 });
    b.wire([[ox + 240, yT], [ox + 280, yT]]);
    b.vsrc(ox + 280, yT, ox + 280, yB, { c: C.accent, r: 18 });
    b.text(ox + 306, (yT + yB) / 2 - 2, o.eb || 'E_{b} = kω', { sz: 13, a: 'l', c: C.accent });
    b.text(ox + 306, (yT + yB) / 2 + 14, 'back EMF', { sz: 11.5, a: 'l', c: C.muted, b: 0 });
    b.line(ox + 34.5, yB, ox + 280, yB);
    b.cur(ox + 84, yT + 20, ox + 126, yT + 20);
    b.text(ox + 105, yT + 40, o.i || 'I', { sz: 13, c: C.analog });
    b.rect(ox + 52, oy + 8, 346, 190, { c: C.muted, w: 1.2, dash: '5 4', r: 8 });
    b.text(ox + 225, oy + 216, 'inside the motor', { sz: 11.5, c: C.muted, b: 0 });
  }
  // DC motor model and its speed–torque line.
  function motorSvg() {
    const b = F(760, 260, 'DC motor model: the supply V drives current I through the winding resistance R and inductance L against a back EMF Eb equal to k times the speed. Beside it, at a fixed supply, the speed falls in a straight line from V over k with no load to zero at stall as the load torque rises, while the current rises in a straight line to its stall value V over R');
    const C = b.C;
    modelDraw(b, 0, 14, {});
    const P = b.plot({ x: 478, y: 46, w: 240, h: 160, x0: 0, x1: 1, y0: 0, y1: 1.12 });
    P.frame({ xt: [], yt: [], xl: 'load torque' });
    P.path([[0, 1], [1, 0]], { c: C.accent, w: 2.8 });
    P.path([[0, 0.06], [1, 1]], { c: C.analog, w: 2.8 });
    P.text(0, 1, 'no-load speed V/k', { a: 'l', sz: 12, c: C.accent, dx: 8, dy: -6 });
    P.text(0.3, 0.7, 'speed', { a: 'l', sz: 12.5, c: C.accent, dx: 10, dy: 2 });
    P.text(1, 1, 'stall current V/R', { a: 'r', sz: 12, c: C.analog, dy: -8 });
    P.text(0.62, 0.64, 'current', { a: 'l', sz: 12.5, c: C.analog, dx: 10, dy: 12 });
    P.mark(1, 0, { c: C.ink, r: 4 });
    P.text(1, 0, 'stall', { sz: 12, dy: 17 });
    return b.svg();
  }
  // Worked example: stall current and speed of a small motor.
  function motorGivenSvg() {
    const b = F(460, 250, 'The worked example as given: the motor model with a 12 volt supply, a winding resistance of 2 ohms and a back EMF of 0.02 volt-seconds per radian times the speed');
    modelDraw(b, 10, 10, { v: '12 V', r: 'R = 2 Ω', eb: 'E_{b} = 0.02 ω' });
    return b.svg();
  }
  function motorSolvedSvg() {
    const b = F(700, 320, 'Speed and current of the example motor against load torque. The speed falls in a straight line from 600 radians per second, 5730 revolutions per minute, with no load to zero at the stall torque of 0.12 newton-meters; the current rises in a straight line from zero to the stall current of 6 amps. At 1 amp the torque is 0.02 newton-meters and the speed is 500 radians per second, 4770 revolutions per minute');
    const C = b.C;
    const P = b.plot({ x: 70, y: 44, w: 520, h: 210, x0: 0, x1: 0.12, y0: 0, y1: 660 });
    P.frame({ xt: [0, 0.02, 0.04, 0.06, 0.08, 0.1, 0.12], yt: [0, 100, 200, 300, 400, 500, 600], yl: 'speed (rad/s)', ylc: C.accent, xl: 'load torque (N·m)' });
    // current on a scale of its own at the right: 6 A at the height of 600 rad/s
    [0, 1, 2, 3, 4, 5, 6].forEach((a) => b.text(P.X(0.12) + 8, P.Y(a * 100) + 4, String(a), { a: 'l', sz: 11.5, c: C.analog, mono: 1, b: 0 }));
    b.text(P.X(0.12) + 4, 32, 'current (A)', { a: 'l', sz: 12.5, c: C.analog });
    b.line(P.X(0.12), P.Y(0), P.X(0.12), P.Y(660), { c: C.muted, w: 1.5 });
    P.path([[0, 600], [0.12, 0]], { c: C.accent, w: 2.8 });
    P.path([[0, 0], [0.12, 600]], { c: C.analog, w: 2.8 });
    P.mark(0, 600, { c: C.accent });
    P.text(0, 600, 'no load: 600 rad/s = 5730 rpm', { a: 'l', sz: 12.5, c: C.accent, dx: 10, dy: -9 });
    P.vline(0.02, { to: 500 });
    P.mark(0.02, 500, { c: C.accent });
    P.mark(0.02, 100, { c: C.analog });
    P.text(0.02, 500, 'at 1 A: 500 rad/s = 4770 rpm', { a: 'l', sz: 12.5, c: C.accent, dx: 12, dy: -7 });
    P.text(0.02, 100, '1 A gives 0.02 N·m', { a: 'l', sz: 12, c: C.analog, dx: 10, dy: 14 });
    P.mark(0.12, 600, { c: C.analog });
    P.text(0.12, 600, 'stall: 6 A', { a: 'r', sz: 12.5, c: C.analog, dx: -10, dy: -8 });
    P.mark(0.12, 0, { c: C.ink });
    P.text(0.097, 52, 'stall torque 0.12 N·m', { a: 'r', sz: 12.5 });
    return b.svg();
  }

  // A low-side PWM switch: where the current flows when the switch is on and when it is off.
  function switchDraw(b, ox, oy, on, o) {
    const C = b.C, cx = ox + 110, yR = oy + 26, yN = oy + 116, yG = oy + 202;
    b.line(cx - 60, yR, cx + 84, yR, { w: 2.4 });
    b.text(cx - 66, yR + 4, o.vs || '+V_{S}', { sz: 12.5, c: C.pos, a: 'r' });
    b.motor(cx, (yR + yN) / 2, { r: 18 });
    b.line(cx, yR, cx, (yR + yN) / 2 - 18);
    b.line(cx, (yR + yN) / 2 + 18, cx, yN);
    const xd = cx + 70;
    b.dio(xd, yN, xd, yR, { c: on === false ? C.analog : C.ink });
    b.wire([[cx, yN], [xd, yN]]);
    b.dot(cx, yN);
    const m = b.mos(cx - 20, yN + 44, { lead: 14, c: on ? C.analog : C.ink });
    b.line(cx, yN, m.d[0], m.d[1]);
    b.line(m.s[0], m.s[1], cx, yG);
    b.gnd(cx, yG);
    b.text(m.g[0] - 4, m.g[1] + 4, o.gate || 'PWM', { sz: 12, a: 'r', c: C.muted });
    return { cx, yR, yN, yG, xd, m };
  }
  function freewheelSvg() {
    const b = F(760, 330, 'A motor switched by a MOSFET between it and ground, with a diode across the motor. While the MOSFET is on, current flows from the supply down through the motor and the MOSFET to ground. When the MOSFET switches off, the inductance of the motor keeps its current flowing, around the loop through the diode. Beside the circuits, the waveforms: the voltage across the motor is a train of pulses, and the motor current rises a little during each pulse and falls a little between pulses, staying close to its average');
    const C = b.C;
    b.panel(8, 8, 232, 314, 'Switch on');
    let g = switchDraw(b, 2, 60, true, { gate: 'on' });
    b.route([[g.cx - 28, g.yR + 6], [g.cx - 28, g.yN - 4]], { at: [0.5, 1], w: 2.2 });
    b.route([[g.cx + 18, g.yN + 14], [g.cx + 18, g.yG - 6]], { at: [1], w: 2.2 });
    b.text(124, 300, 'supply → motor → MOSFET', { sz: 12, c: C.analog });
    b.panel(248, 8, 232, 314, 'Switch off: the freewheel path');
    g = switchDraw(b, 242, 60, false, { gate: 'off' });
    b.route([[g.cx + 27, g.yR + 12], [g.cx + 27, g.yN - 12], [g.xd - 16, g.yN - 12], [g.xd - 16, g.yR + 12], [g.cx + 27, g.yR + 12]], { at: [0.22, 0.66], w: 2.2 });
    b.text(364, 300, 'around through the diode', { sz: 12, c: C.analog });
    b.panel(488, 8, 264, 314, 'Motor voltage and current');
    // the winding as R and L with a back EMF: step it until the ripple repeats (60 % duty)
    const D = 0.6, per = 1, tau = 5, E = 0.45;
    const N = 240;
    let i = 0;
    const iw = [], vw = [];
    for (let k = 0; k < 40 * N; k++) {
      const t = (k % N) / N, v = t < D ? 1 : 0;
      i += ((v - E - i) / tau) * (per / N);
      if (k >= 37 * N) { iw.push([(k - 37 * N) / N, i]); vw.push([(k - 37 * N) / N, v]); }
    }
    const avg = iw.reduce((a, p) => a + p[1], 0) / iw.length;
    let P = b.plot({ x: 516, y: 62, w: 216, h: 60, x0: 0, x1: 3, y0: 0, y1: 1.15 });
    P.frame({ xt: [], yt: [], yl: 'voltage across the motor (dashed: average)', ylx: -8 });
    P.path(vw.reduce((a, p, k) => { if (k && vw[k - 1][1] !== p[1]) a.push([p[0], vw[k - 1][1]]); a.push(p); return a; }, []), { c: C.accent, w: 2.4 });
    P.text(0.3, 1, 'on', { sz: 12, c: C.muted, dy: 16, b: 0 });
    P.text(0.8, 0, 'off', { sz: 12, c: C.muted, dy: -6, b: 0 });
    P.hline(D, { c: C.accent });
    P = b.plot({ x: 516, y: 170, w: 216, h: 90, x0: 0, x1: 3, y0: avg - 0.09, y1: avg + 0.09 });
    P.frame({ xt: [], yt: [], yl: 'motor current', ylx: -8, xl: 'time' });
    P.hline(avg);
    P.path(iw, { c: C.analog, w: 2.6 });
    const hi = Math.max.apply(null, iw.map((p) => p[1])), lo = Math.min.apply(null, iw.map((p) => p[1]));
    b.arrow(P.X(2.8), P.Y(hi), P.X(2.8), P.Y(lo), { c: C.ink, both: true, w: 1.4, head: 6 });
    P.text(2.8, hi, 'ripple ΔI', { a: 'r', sz: 12, dy: -6, dx: 6 });
    P.text(0.3, lo, 'rises', { sz: 11.5, c: C.muted, dy: 14, b: 0 });
    P.text(0.8, lo, 'falls', { sz: 11.5, c: C.muted, dy: 14, b: 0 });
    return b.svg();
  }
  // Worked example: ripple at 20 kHz and at 1 kHz.
  function rippleGivenSvg() {
    const b = F(440, 280, 'The worked example as given: a 12 volt motor with 2 millihenries of inductance, switched by a MOSFET at 50 percent duty, with a freewheel diode across it; the PWM frequency is 20 kilohertz or 1 kilohertz');
    const C = b.C;
    const g = switchDraw(b, 40, 20, null, { vs: '+12 V', gate: 'PWM, D = 50 %' });
    two(b, g.xd + 24, 76, 'motor', 'L = 2 mH', { a: 'l' });
    b.text(g.xd + 24, 190, '20 kHz or 1 kHz', { sz: 12.5, c: C.accent, a: 'l' });
    b.text(g.xd + 24, 207, 'ripple ΔI = ?', { sz: 12.5, c: C.analog, a: 'l' });
    return b.svg();
  }
  function rippleSolvedSvg() {
    const b = F(700, 306, 'The ripple of the motor current in the example, drawn over two milliseconds as the difference from its average. At 1 kilohertz it is a triangle wave of 1.5 amps peak to peak; at 20 kilohertz it is a triangle wave of only 0.075 amps peak to peak, twenty times smaller');
    const C = b.C;
    const tri = (f, amp) => (ms) => {
      const ph = (ms * f) / 1000 - Math.floor((ms * f) / 1000);
      return amp * (ph < 0.5 ? -1 + 4 * ph : 3 - 4 * ph) * 0.5;
    };
    const P = b.plot({ x: 70, y: 44, w: 590, h: 190, x0: 0, x1: 2, y0: -1, y1: 1 });
    P.frame({ xt: [0, 0.5, 1, 1.5, 2], yt: [-1, -0.75, 0, 0.75, 1], yl: 'current, measured from its average (A)', xl: 'time (ms)', zero: true });
    P.curve(tri(1000, 1.5), 0, 2, { c: C.bad, w: 2.6, n: 800 });
    P.curve(tri(20000, 0.075), 0, 2, { c: C.accent, w: 2, n: 2400 });
    b.arrow(P.X(0.5), P.Y(0.75), P.X(0.5), P.Y(-0.75) + 0.1, { c: C.ink, both: true, w: 1.4, head: 6, dash: '3 3' });
    P.text(0.5, 0.75, '1 kHz: ΔI = 1.5 A', { sz: 12.5, c: C.bad, dy: -8 });
    P.text(2, 0.9, '20 kHz: ΔI = 0.075 A, the fine ripple on the axis', { a: 'r', sz: 12.5, c: C.accent });
    b.text(70, 294, 'the supply pushes the current up for half of each period and the freewheel path lets it fall for the other half', { a: 'l', sz: 11.5, c: C.muted, b: 0 });
    return b.svg();
  }

  // The H-bridge in its four useful states.
  function bridgeSvg() {
    const b = F(760, 548, 'An H-bridge with switches Q1 and Q2 in the left leg (top and bottom), Q3 and Q4 in the right leg and the motor between the two leg midpoints A and B, drawn in four states. Forward: Q1 and Q4 are closed and current flows from the supply through Q1, through the motor from A to B, and through Q4 to ground. Reverse: Q2 and Q3 are closed and the current flows through the motor from B to A. Brake: Q2 and Q4 are closed, joining both motor terminals to ground, and the back EMF drives a current around the loop that opposes the rotation. Coast: all four switches are open and the motor current dies away through the diodes across Q2 and Q3, back into the supply');
    const C = b.C;
    const pan = (ox, oy, title, on, note1, note2, path) => {
      b.panel(ox, oy, 368, 262, title);
      const yR = oy + 56, yG = oy + 196, yM = oy + 126, xL = ox + 108, xR = ox + 260, mx = ox + 184;
      b.line(ox + 40, yR, xR + 44, yR, { w: 2.4 });
      b.text(ox + 40, yR - 8, '+V_{S}', { sz: 12.5, c: C.pos, a: 'l' });
      b.line(ox + 40, yG, xR + 44, yG, { w: 2.4 });
      b.gnd(mx, yG);
      const leg = (x, nt, nb, side) => {
        [[yR, yM, nt], [yM, yG, nb]].forEach(([y1, y2, name]) => {
          const cl = on.indexOf(name) >= 0;
          b.sw(x, y1 + 4, x, y2 - 4, { open: !cl, c: cl ? C.analog : C.ink });
          const xd = x + side * 30;
          b.wire([[x, y1 + 10], [xd, y1 + 10]], { c: C.muted, w: 1.6 });
          b.wire([[x, y2 - 10], [xd, y2 - 10]], { c: C.muted, w: 1.6 });
          b.dio(xd, y2 - 10, xd, y1 + 10, { s: 6.5, c: C.muted, lead: C.muted });
          b.text(xd + side * 14, (y1 + y2) / 2 + 4, name, { sz: 13, a: side < 0 ? 'r' : 'l', c: cl ? C.analog : C.ink });
        });
        b.dot(x, yM);
      };
      leg(xL, 'Q1', 'Q2', -1);
      leg(xR, 'Q3', 'Q4', 1);
      b.line(xL, yM, mx - 18, yM);
      b.line(mx + 18, yM, xR, yM);
      b.motor(mx, yM, { r: 18 });
      b.text(xL + 12, yM - 8, 'A', { sz: 12.5, a: 'l' });
      b.text(xR - 12, yM - 8, 'B', { sz: 12.5, a: 'r' });
      path({ yR, yG, yM, xL, xR, mx }).forEach((r) => b.route(r.p, { at: r.at, dash: false, w: 2.6 }));
      b.text(ox + 184, oy + 232, note1, { sz: 12.5, c: C.analog });
      b.text(ox + 184, oy + 249, note2, { sz: 11.5, c: C.muted, b: 0 });
    };
    pan(8, 8, 'Forward: Q1 and Q4 on', ['Q1', 'Q4'], 'current A → B', 'A at +V_{S}, B at 0 V', (g) => [
      { p: [[g.xL, g.yR], [g.xL, g.yR + 16]], at: [] }, { p: [[g.xL, g.yM - 16], [g.xL, g.yM], [g.mx - 18, g.yM]], at: [0.7] },
      { p: [[g.mx + 18, g.yM], [g.xR, g.yM], [g.xR, g.yM + 16]], at: [0.4] }, { p: [[g.xR, g.yG - 16], [g.xR, g.yG], [g.mx, g.yG]], at: [0.6] }]);
    pan(384, 8, 'Reverse: Q2 and Q3 on', ['Q2', 'Q3'], 'current B → A', 'B at +V_{S}, A at 0 V', (g) => [
      { p: [[g.xR, g.yR], [g.xR, g.yR + 16]], at: [] }, { p: [[g.xR, g.yM - 16], [g.xR, g.yM], [g.mx + 18, g.yM]], at: [0.7] },
      { p: [[g.mx - 18, g.yM], [g.xL, g.yM], [g.xL, g.yM + 16]], at: [0.4] }, { p: [[g.xL, g.yG - 16], [g.xL, g.yG], [g.mx, g.yG]], at: [0.6] }]);
    pan(8, 278, 'Brake: Q2 and Q4 on', ['Q2', 'Q4'], 'the back EMF drives a current through the short', 'it opposes the rotation: the motor stops quickly', (g) => [
      { p: [[g.mx - 18, g.yM], [g.xL, g.yM], [g.xL, g.yM + 16]], at: [0.4] }, { p: [[g.xL, g.yG - 16], [g.xL, g.yG], [g.xR, g.yG], [g.xR, g.yG - 16]], at: [0.3, 0.75] },
      { p: [[g.xR, g.yM + 16], [g.xR, g.yM], [g.mx + 18, g.yM]], at: [0.7] }]);
    pan(384, 278, 'Coast: all off', [], 'the current dies away through two diodes', 'then the motor spins down freely', (g) => [
      { p: [[g.mx, g.yG], [g.xL, g.yG], [g.xL, g.yG - 10], [g.xL - 30, g.yG - 10], [g.xL - 30, g.yM + 10], [g.xL, g.yM + 10], [g.xL, g.yM], [g.mx - 18, g.yM]], at: [0.48, 0.96] },
      { p: [[g.mx + 18, g.yM], [g.xR, g.yM], [g.xR, g.yM - 10], [g.xR + 30, g.yM - 10], [g.xR + 30, g.yR + 10], [g.xR, g.yR + 10], [g.xR, g.yR], [g.xR - 60, g.yR]], at: [0.5, 0.98] }]);
    return b.svg();
  }

  // Shoot-through and dead time in one leg of the bridge.
  function deadSvg() {
    const b = F(760, 330, 'Timing of the two switches of one leg when the leg changes from Q1 on to Q2 on. Without dead time the two gate commands change at the same instant; Q2 turns on after 50 nanoseconds but Q1 takes 150 nanoseconds to turn off, so for 100 nanoseconds both conduct and a large current spike flows straight from the supply to ground. With a dead time of 300 nanoseconds between switching Q1 off and switching Q2 on, the two are never on together and there is no spike');
    const C = b.C;
    const TON = 50, TOFF = 150, T0 = 400; // ns
    const pan = (ox, title, dead, note, c) => {
      b.panel(ox, 8, 368, 314, title);
      const x0 = ox + 108, w = 240, X = (t) => x0 + (t / 1000) * w;
      const row = (y, name, sub, a, z, col, hi) => {
        // high from a to z (ns)
        const yh = y - 18;
        b.text(x0 - 10, y - 8, name, { sz: 12.5, a: 'r' });
        if (sub) b.text(x0 - 10, y + 6, sub, { sz: 11.5, a: 'r', c: C.muted, b: 0 });
        const pts = [[X(0), a <= 0 ? yh : y]];
        if (a > 0) pts.push([X(a), y], [X(a), yh]);
        if (z < 1000) pts.push([X(z), yh], [X(z), y], [X(1000), y]);
        else pts.push([X(1000), yh]);
        b.wire(pts, { c: col, w: 2.4 });
        if (hi) b.rect(X(hi[0]), yh - 4, X(hi[1]) - X(hi[0]), 26, { fill: C.bad, c: 'none', w: 0, fop: 0.16 });
      };
      const t2 = T0 + dead;
      row(74, 'Q1 command', '', 0, T0, C.muted);
      row(112, 'Q2 command', '', t2, 1000, C.muted);
      const both = t2 + TON < T0 + TOFF ? [t2 + TON, T0 + TOFF] : null;
      row(160, 'Q1 conducts', 'off after ' + TOFF + ' ns', 0, T0 + TOFF, C.accent, both);
      row(204, 'Q2 conducts', 'on after ' + TON + ' ns', t2 + TON, 1000, C.accent, both);
      // supply-to-ground current
      const y = 262;
      b.text(x0 - 10, y - 8, 'current straight', { sz: 12.5, a: 'r' });
      b.text(x0 - 10, y + 6, 'through the leg', { sz: 11.5, a: 'r', c: C.muted, b: 0 });
      if (both) b.wire([[X(0), y], [X(both[0]), y], [X((both[0] + both[1]) / 2), y - 34], [X(both[1]), y], [X(1000), y]], { c: C.bad, w: 2.6 });
      else b.wire([[X(0), y], [X(1000), y]], { c: C.good, w: 2.6 });
      if (dead) {
        b.arrow(X(T0), 126, X(t2), 126, { c: C.ink, both: true, w: 1.4, head: 6 });
        b.text(X(t2) + 8, 130, 'dead time ' + dead + ' ns', { sz: 12, a: 'l' });
      }
      b.text(X(0), 304, '0', { sz: 11.5, c: C.muted, mono: 1, b: 0 });
      b.text(X(500), 304, '500', { sz: 11.5, c: C.muted, mono: 1, b: 0 });
      b.text(X(1000), 304, '1000 ns', { sz: 11.5, c: C.muted, mono: 1, b: 0, a: 'r' });
      b.text(X(both ? 520 : 500), y - 40, note, { sz: 12.5, c, a: both ? 'l' : 'm' });
    };
    pan(8, 'No dead time', 0, 'shoot-through', C.bad);
    pan(384, 'With dead time', 300, 'never on together: no spike', C.good);
    return b.svg();
  }

  // RC servo: the pulse train to scale, and three pulse widths with the positions they give.
  function servoSvg() {
    const b = F(760, 300, 'RC servo control signal. To scale over 45 milliseconds: a pulse 1.5 milliseconds wide repeated every 20 milliseconds. Below, three pulses enlarged with the position of the output arm each one gives: 1.0 millisecond puts the arm at 0 degrees, 1.5 milliseconds at 90 degrees, the center, and 2.0 milliseconds at 180 degrees');
    const C = b.C;
    const P = b.plot({ x: 60, y: 44, w: 660, h: 46, x0: 0, x1: 45, y0: 0, y1: 1.2 });
    P.frame({ xt: [0, 10, 20, 30, 40], yt: [], xl: 'time (ms), to scale', xla: 'r' });
    const pts = [[0, 0]];
    [2, 22, 42].forEach((t) => pts.push([t, 0], [t, 1], [t + 1.5, 1], [t + 1.5, 0]));
    pts.push([45, 0]);
    P.path(pts, { c: C.accent, w: 2.4 });
    b.arrow(P.X(2), P.Y(0.55), P.X(22), P.Y(0.55), { c: C.muted, both: true, w: 1.4, head: 6 });
    P.text(12, 0.55, 'repeats about every 20 ms', { sz: 12, c: C.ink, dy: -6 });
    P.text(2.75, 1, '1–2 ms wide', { sz: 12, c: C.accent, dy: -6, a: 'l', dx: -14 });
    const one = (cx, ms, deg) => {
      const y = 190, sc = 44, x0 = cx - 100;
      b.wire([[x0, y], [x0 + 12, y], [x0 + 12, y - 40], [x0 + 12 + ms * sc, y - 40], [x0 + 12 + ms * sc, y], [x0 + 118, y]], { c: C.accent, w: 2.4 });
      b.arrow(x0 + 12, y + 14, x0 + 12 + ms * sc, y + 14, { c: C.muted, both: true, w: 1.4, head: 6 });
      b.text(x0 + 12 + (ms * sc) / 2, y + 32, ms.toFixed(1) + ' ms', { sz: 13 });
      // the servo and its arm
      const hx = cx + 76, hy = y - 22, a = (deg * Math.PI) / 180;
      b.rect(hx - 26, hy - 12, 52, 36, { fill: C.panel, c: C.ink, w: 2, r: 5 });
      b.line(hx, hy, hx - 38 * Math.cos(a), hy - 38 * Math.sin(a), { c: C.analog, w: 6 });
      b.circle(hx, hy, 5.5, { fill: C.bg, c: C.ink, w: 1.8 });
      b.text(hx, y + 32, deg + '°', { sz: 13, c: C.analog });
    };
    b.line(60, 134, 720, 134, { c: C.line, w: 1.2 });
    one(140, 1.0, 0);
    one(380, 1.5, 90);
    one(620, 2.0, 180);
    b.text(380, 274, 'typical values; check the range of your own servo before driving it to its ends', { sz: 11.5, c: C.muted, b: 0 });
    return b.svg();
  }
  // Inside an RC servo: a closed loop.
  function servoLoopSvg() {
    const b = F(760, 220, 'Block diagram of an RC servo. The control pulse is turned into a wanted position; a comparator subtracts the actual position, read by a potentiometer on the output shaft, and the difference drives the motor through its driver; the motor turns the output shaft through a gearbox; the potentiometer on the shaft feeds the position back to the comparator, so the motor runs until the two match');
    const C = b.C, y = 78;
    b.text(18, y - 24, 'pulse in', { a: 'l', sz: 12.5 });
    b.wire([[18, y], [24, y], [24, y - 14], [36, y - 14], [36, y], [44, y]], { c: C.accent, w: 2.2 });
    b.arrow(46, y, 72, y, { w: 2 });
    b.block(72, y - 24, 104, 48, ['pulse width', '→ wanted angle'], { sz: 12 });
    b.arrow(176, y, 214, y, { w: 2 });
    b.circle(232, y, 18, { fill: C.bg, c: C.accent, w: 2.2 });
    b.text(222, y + 4, '+', { sz: 13, c: C.accent });
    b.text(232, y + 14, '−', { sz: 13, c: C.accent });
    b.text(232, y - 28, 'compare', { sz: 12, c: C.accent });
    b.arrow(250, y, 290, y, { w: 2 });
    b.text(270, y - 8, 'error', { sz: 11.5, c: C.muted, b: 0 });
    b.block(290, y - 24, 96, 48, ['motor driver', '(an H-bridge)'], { sz: 12 });
    b.arrow(386, y, 420, y, { w: 2 });
    b.motor(440, y, { r: 20 });
    b.arrow(460, y, 494, y, { w: 2 });
    b.block(494, y - 24, 84, 48, ['gearbox'], { sz: 12 });
    b.arrow(578, y, 634, y, { w: 2 });
    b.text(690, y - 30, 'output shaft', { sz: 12.5 });
    b.rect(634, y - 14, 34, 28, { fill: C.panel, c: C.ink, w: 2, r: 4 });
    b.line(651, y, 720, y - 22, { c: C.analog, w: 6 });
    b.circle(651, y, 5, { fill: C.bg, c: C.ink, w: 1.8 });
    // feedback
    b.wire([[606, y], [606, 160], [470, 160]], { c: C.wire });
    b.dot(606, y);
    b.block(366, 136, 104, 48, ['potentiometer', 'on the shaft'], { sz: 12, c: C.accent });
    b.wire([[366, 160], [232, 160]]);
    b.arrow(232, 160, 232, y + 19, { w: 2 });
    b.text(300, 152, 'actual angle', { sz: 11.5, c: C.muted, b: 0 });
    b.text(540, 204, 'the loop: the motor runs until the actual angle equals the wanted one', { sz: 11.5, c: C.muted, b: 0 });
    return b.svg();
  }

  // Unipolar and bipolar stepper windings and what drives them.
  function windingSvg() {
    const b = F(760, 300, 'Two ways to drive one winding of a stepper motor. Unipolar: the coil has a center tap connected to the positive supply and each end goes to ground through its own transistor; switching on one transistor or the other sends current through one half of the coil in one direction or through the other half in the other, so only half of the winding works at a time. Bipolar: the whole coil sits between the two outputs of an H-bridge of four transistors, which can send current through all of it in either direction');
    const C = b.C;
    b.panel(8, 8, 368, 284, 'Unipolar: one of two coils');
    {
      const cx = 192, yC = 120, yG = 240;
      b.coil(cx - 84, yC, cx, yC, { n: 4, r: 7 });
      b.coil(cx, yC, cx + 84, yC, { n: 4, r: 7 });
      b.dot(cx, yC);
      b.line(cx, yC, cx, 76);
      b.line(cx - 14, 76, cx + 14, 76, { w: 2.4 });
      b.text(cx, 66, '+V (center tap)', { sz: 12.5, c: C.pos });
      [[-1, 'Q_{A}', true], [1, 'Q_{A̅}', false]].forEach(([sd, name, on]) => {
        const x = cx + sd * 98;
        b.wire([[cx + sd * 70, yC], [x, yC], [x, yC + 26]]);
        b.sw(x, yC + 26, x, yG - 26, { open: !on, c: on ? C.analog : C.ink });
        b.line(x, yG - 26, x, yG);
        b.text(x + sd * 16, yC + 70, name, { sz: 13, a: sd < 0 ? 'r' : 'l', c: on ? C.analog : C.ink });
        b.text(x + sd * 16, yC + 86, on ? 'on' : 'off', { sz: 11.5, a: sd < 0 ? 'r' : 'l', c: C.muted, b: 0 });
      });
      b.line(cx - 130, yG, cx + 130, yG, { w: 2.4 });
      b.gnd(cx, yG);
      b.route([[cx - 8, yC + 16], [cx - 76, yC + 16]], { at: [1], dash: false, w: 2.2 });
      b.text(cx - 42, yC + 36, 'this half only', { sz: 12, c: C.analog });
      b.text(cx + 42, yC + 36, 'idle', { sz: 12, c: C.muted, b: 0 });
      b.text(192, 278, 'four simple low-side switches for the two coils', { sz: 11.5, c: C.muted, b: 0 });
    }
    b.panel(384, 8, 368, 284, 'Bipolar: one of two coils');
    {
      const cx = 568, yR = 76, yG = 240, yM = 158, xL = cx - 104, xR = cx + 104;
      b.line(xL - 24, yR, xR + 24, yR, { w: 2.4 });
      b.text(xL - 24, yR - 8, '+V', { sz: 12.5, c: C.pos, a: 'l' });
      b.line(xL - 24, yG, xR + 24, yG, { w: 2.4 });
      b.gnd(cx, yG);
      [[xL, true, false], [xR, false, true]].forEach(([x, top, bot]) => {
        b.sw(x, yR + 4, x, yM - 4, { open: !top, c: top ? C.analog : C.ink });
        b.sw(x, yM + 4, x, yG - 4, { open: !bot, c: bot ? C.analog : C.ink });
        b.dot(x, yM);
      });
      b.line(xL, yM, cx - 56, yM);
      b.coil(cx - 56, yM, cx + 56, yM, { n: 8, r: 7 });
      b.line(cx + 56, yM, xR, yM);
      b.route([[cx - 50, yM + 18], [cx + 50, yM + 18]], { at: [1], dash: false, w: 2.2 });
      b.text(cx, yM + 40, 'the whole coil, either way', { sz: 12, c: C.analog });
      b.text(568, 278, 'an H-bridge for each coil: more torque from the same motor', { sz: 11.5, c: C.muted, b: 0 });
    }
    return b.svg();
  }

  // The coil currents of a two-phase stepper in four drive modes.
  function stepSeqSvg() {
    const b = F(760, 436, 'Currents in coil A and coil B of a two-phase stepper motor over eight full steps, for four drive modes. Wave drive: one coil at a time, in the order A, B, A reversed, B reversed. Full step: both coils always on, each reversing every second step, giving the order AB, B with A reversed, both reversed, A with B reversed. Half step: one coil and two coils alternately, eight states per cycle, so each state lasts half a full step. Microstepping at one-eighth step: the two currents are staircase approximations of a cosine and a sine');
    const C = b.C;
    const x0 = 228, w = 500, X = (s) => x0 + (s / 8) * w;
    const sgn = (v) => (Math.abs(v) < 0.01 ? 0 : v > 0 ? 1 : -1);
    const modes = [
      { name: 'Wave drive', sub: 'one coil at a time', n: 4, a: (k) => sgn(Math.round(Math.cos((k * Math.PI) / 2))), bq: (k) => sgn(Math.round(Math.sin((k * Math.PI) / 2))) },
      { name: 'Full step', sub: 'two coils at a time', n: 4, a: (k) => sgn(Math.cos(Math.PI / 4 + (k * Math.PI) / 2)), bq: (k) => sgn(Math.sin(Math.PI / 4 + (k * Math.PI) / 2)) },
      { name: 'Half step', sub: 'one and two coils in turn', n: 8, a: (k) => sgn(Math.round(Math.cos((k * Math.PI) / 4) * 10) / 10), bq: (k) => sgn(Math.round(Math.sin((k * Math.PI) / 4) * 10) / 10) },
      { name: 'Microstepping, 1/8 step', sub: 'sine and cosine currents', n: 32, a: (k) => Math.cos((k * Math.PI) / 16), bq: (k) => Math.sin((k * Math.PI) / 16) },
    ];
    modes.forEach((m, r) => {
      const yc = 88 + r * 88;
      b.text(20, yc - 8, m.name, { a: 'l', sz: 13.5 });
      b.text(20, yc + 9, m.sub, { a: 'l', sz: 11.5, c: C.muted, b: 0 });
      [['A', m.a, C.accent, yc - 19], ['B', m.bq, C.analog, yc + 21]].forEach(([nm, fn, c, y]) => {
        b.line(x0, y, x0 + w, y, { c: C.grid, w: 1 });
        b.text(x0 - 10, y + 4, 'I_{' + nm + '}', { a: 'r', sz: 12.5, c });
        const pts = [];
        const per = m.n; // states per electrical cycle of 4 full steps
        for (let k = 0; k < per * 2; k++) {
          const v = fn(k % per), xa = X((k * 4) / per), xb = X(((k + 1) * 4) / per);
          pts.push([xa, y - v * 14], [xb, y - v * 14]);
        }
        b.wire(pts, { c, w: 2.2 });
      });
      for (let s = 0; s <= 8; s++) b.line(X(s), yc - 38, X(s), yc + 38, { c: C.grid, w: 1 });
    });
    for (let s = 0; s <= 8; s++) b.text(X(s), 422, String(s), { sz: 11.5, c: C.muted, mono: 1, b: 0 });
    b.text(x0 - 10, 422, 'full steps', { a: 'r', sz: 12, c: C.ink });
    // name the first four states of the full-step row
    ['AB', 'BA̅', 'A̅B̅', 'B̅A'].forEach((t, k) => b.text(X(k + 0.5), 88 + 88 + 4.5, t, { sz: 12, c: C.ink }));
    ['A', 'B', 'A̅', 'B̅'].forEach((t, k) => b.text(X(k + 0.5), 88 + 4.5, t, { sz: 12, c: C.ink }));
    b.text(20, 34, 'above the line: current one way; below it: reversed (A̅, B̅)', { a: 'l', sz: 11.5, c: C.muted, b: 0 });
    return b.svg();
  }

  // Chopper current control: why a stepper driver uses a supply much higher than the coil's rated voltage.
  function chopSvg() {
    const b = F(760, 330, 'A stepper coil of 2 ohms and 4 millihenries rated for 1 amp. Its driver circuit: the supply, the coil with a freewheel diode, a switch and a small sense resistor to ground, with a comparator that switches off when the voltage across the sense resistor shows 1 amp. In the plot, driven from its rated 2 volts the current creeps up with a time constant of 2 milliseconds and has reached only 63 percent after 2 milliseconds; driven from 24 volts with the chopper it reaches 1 amp in 0.17 milliseconds and is then held between 0.9 and 1 amp by switching');
    const C = b.C;
    b.panel(8, 8, 270, 314, 'The driver');
    const cx = 100, yR = 62, yG = 290;
    b.line(cx - 40, yR, cx + 60, yR, { w: 2.4 });
    b.text(cx - 46, yR + 4, '+24 V', { sz: 12.5, c: C.pos, a: 'r' });
    b.coil(cx, yR, cx, 150, { n: 4, r: 7, flip: true });
    two(b, cx - 18, 100, 'coil', '2 Ω, 4 mH', { a: 'r' });
    b.wire([[cx + 44, yR], [cx + 44, yR + 6]]);
    b.dio(cx + 44, 150, cx + 44, yR + 6, { s: 8 });
    b.wire([[cx, 150], [cx + 44, 150]]);
    b.dot(cx, 150);
    const m = b.mos(cx + 20, 188, { lead: 12, rot: 180, flip: true });
    b.line(cx, 150, m.d[0], m.d[1]);
    b.res(m.s[0], m.s[1], cx, yG - 12, { c: C.accent, len: 34 });
    b.line(cx, yG - 12, cx, yG);
    b.dot(cx, m.s[1] + 4);
    b.gnd(cx, yG - 10);
    b.text(cx - 14, 258, 'R_{sense}', { sz: 12.5, c: C.accent, a: 'r' });
    // comparator: switches off when the sense voltage shows 1 A
    b.block(168, 196, 98, 56, ['comparator', 'off at 1 A'], { sz: 12 });
    b.wire([[cx, m.s[1] + 4], [168, m.s[1] + 4]], { c: C.wire });
    b.wire([[168, 208], [154, 208], [154, 188], m.g], { c: C.wire });
    b.panel(286, 8, 466, 314, 'Coil current after the step command');
    const tau = 2, IR = 1;
    const slow = (t) => IR * (1 - Math.exp(-t / tau));
    // chopper: 24 V until 1 A, then off (the current falls through the diode) until 0.9 A, and so on
    const fast = [];
    {
      let i = 0, on = true;
      const h = 0.002;
      for (let t = 0; t <= 6.0001; t += h) {
        fast.push([t, i]);
        i += ((on ? 24 : 0) - i * 2) / 4 * h; // L di/dt = v − iR, with t in ms and L in mH
        if (on && i >= 1) on = false;
        else if (!on && i <= 0.9) on = true;
      }
    }
    const P = b.plot({ x: 338, y: 62, w: 396, h: 190, x0: 0, x1: 6, y0: 0, y1: 1.2 });
    P.frame({ xt: [0, 1, 2, 3, 4, 5, 6], yt: [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2], yl: 'coil current (A)', xl: 'time (ms)' });
    P.hline(1);
    P.curve(slow, 0, 6, { c: C.muted, w: 2.4 });
    P.path(fast, { c: C.analog, w: 2.2 });
    P.text(0.35, 1, '24 V and chopping: 1 A after 0.17 ms', { a: 'l', sz: 12.5, c: C.analog, dy: -10 });
    P.mark(2, slow(2), { c: C.muted, r: 4 });
    P.text(2, slow(2), 'rated 2 V: 63 % after 2 ms', { a: 'l', sz: 12.5, c: C.ink, dx: 10, dy: 14 });
    b.text(519, 308, 'at 500 steps a second each step lasts only 2 ms', { sz: 11.5, c: C.muted, b: 0 });
    return b.svg();
  }

  EL.lesson({
    id: 'motor-drivers',
    subcategory: 'magnetism',
    title: 'Driving motors: H-bridges, PWM, servos and steppers',
    summary: 'How a DC motor behaves as a load, how PWM controls its speed and an H-bridge its direction, and how RC servos and stepper motors are positioned with pulses.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Model a DC motor as resistance, inductance and back EMF, and predict its stall current and speed',
      'Control speed with PWM, choose a PWM frequency and explain the freewheel path',
      'Drive a motor both ways with an H-bridge and avoid shoot-through with dead time',
      'Position an RC servo with the right pulse width',
      'Compare stepper motor types and drive modes, and calculate step angles and speeds',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 15, Motors (15.1 DC Continuous Motors, 15.2 Speed Control of DC Motors, 15.3 Directional Control of DC Motors, 15.4 RC Servos, 15.5 Stepper Motors, 15.6 Kinds of Stepper Motors, 15.7 Driving Stepper Motors, 15.8 Controlling the Driver with a Translator, 15.9 A Final Word on Identifying Stepper Motors)' },
      { book: 'kleitz', where: 'Chapter 13, Shift Registers (13-9 Driving a Stepper Motor with a Shift Register)' },
      { book: 'grob', where: 'Chapter 15, section 15-15 Motors and Generators' },
    ],
    tags: ['DC motor', 'back EMF', 'PWM', 'H-bridge', 'shoot-through', 'dead time', 'RC servo', 'stepper motor', 'microstepping', 'motor driver'],
    blocks: [
      { type: 'text', md:
        'A microcontroller pin can supply a few milliamps; a small motor wants an amp or more, sometimes ten times that at start-up, and it fights back with voltage spikes and electrical noise. A **motor driver** is the interface: transistors that switch the motor’s current, arranged so that the speed, the direction or the exact position can be set by logic signals.\n\n' +
        'This lesson takes the three motors you will meet most: the brushed DC motor (speed and direction), the RC servo (an angle) and the stepper motor (a count of steps). The relay and motor basics are in [relays and motors](#lesson-relays-and-motors).' },

      { type: 'text', md: '## The DC motor as a load' },
      { type: 'text', md:
        'Electrically, a brushed DC motor is a winding with resistance $R$ and inductance $L$ — plus a generator. As soon as it turns, its spinning coils generate a voltage that opposes the supply, the [[back EMF]], proportional to speed. Mechanically, its torque is proportional to its current. The same constant $k$ links both, which gives two very simple equations.' },
      { type: 'figure', svg: motorSvg(), caption: 'Left: the motor’s electrical model. Right: at a fixed supply, speed falls in a straight line as the load torque rises, and the current rises in step, up to the stall point.' },
      { type: 'formula', tex: 'V = I R + k\\omega \\qquad \\tau = k I', caption: 'The two motor equations (steady state)', where: [
        ['V', 'voltage applied to the motor (V)'],
        ['I', 'motor current (A)'],
        ['R', 'winding resistance, including the brushes (Ω)'],
        ['k', 'motor constant: back EMF per rad/s, and torque per amp (V·s/rad = N·m/A)'],
        ['\\omega', 'speed (rad/s); multiply by $60/(2\\pi)$ for rpm'],
        ['\\tau', 'torque (N·m)'],
      ] },
      { type: 'text', md:
        'Two extreme cases follow at once. With no load the motor speeds up until the back EMF almost equals the supply: $\\omega_0 \\approx V/k$, and it draws only a small current. **Stalled** — held still, or at the instant of starting — there is no back EMF, so only the winding resistance limits the current: $I_{stall} = V/R$. That stall current is often five to ten times the running current, and the driver, the supply and the fuse must cope with it at every start.' },
      { type: 'example', title: 'Stall current and speed of a small motor', problem: 'A 12 V motor has $R$ = 2 Ω and $k$ = 0.02 V·s/rad. Find its stall current and stall torque, its no-load speed, and its speed when it draws 1 A.',
        figure: { svg: motorGivenSvg(), caption: 'The motor model with the example’s values. At standstill the back EMF is zero; at speed it takes up most of the 12 V.' },
        solved: { svg: motorSolvedSvg(), caption: 'The motor’s two straight lines with the answers on them. The speed line runs from 5730 rpm with no load down to the stall torque; the current line climbs to the 6 A stall current, six times the 1 A running current.' },
        steps: [
        'Stall: $I_{stall} = 12/2$ = **6 A**, torque $\\tau = 0.02 \\times 6$ = 0.12 N·m.',
        'No load: $\\omega_0 = 12/0.02 = 600$ rad/s, which is $600 \\times 60/(2\\pi)$ ≈ **5730 rpm**.',
        'At 1 A: $\\omega = (12 - 1 \\times 2)/0.02 = 500$ rad/s ≈ **4770 rpm**, delivering $0.02 \\times 1 = 0.02$ N·m.',
        'So a driver for this “1 A motor” must survive 6 A every time it starts.',
      ], answer: 'Stall 6 A (0.12 N·m); no load about 5730 rpm; at 1 A about 4770 rpm' },

      { type: 'text', md: '## Speed control with PWM' },
      { type: 'text', md:
        'Speed follows the average voltage. A resistor or a linear transistor could lower it, but would burn the difference as heat. Instead, the driver switches the full supply on and off rapidly: [[pulse-width modulation]] (PWM). The fraction of each period that the switch is on, the [[duty cycle]] $D$, sets the average.' },
      { type: 'figure', svg: pwmSvg(), caption: 'The same 12 V supply at three duty cycles. The motor’s inductance and inertia smooth the pulses: it responds to the average.' },
      { type: 'formula', tex: 'V_{avg} = D\\,V_S \\qquad \\Delta I \\approx \\frac{V_S\\,D(1 - D)}{L\\,f}', caption: 'Average voltage, and the peak-to-peak current ripple at PWM frequency f', where: [
        ['V_{avg}', 'average voltage across the motor (V)'],
        ['D', 'duty cycle, from 0 to 1'],
        ['V_S', 'supply voltage (V)'],
        ['\\Delta I', 'peak-to-peak ripple of the motor current (A), largest at D = 0.5'],
        ['L', 'motor inductance (H)'],
        ['f', 'PWM frequency (Hz)'],
      ] },
      { type: 'text', md:
        'When the switch opens, the winding’s inductance keeps the current flowing, so it needs a **freewheel path**: a diode across the motor (or, in a bridge, the opposite transistor switched on). Without it the switch is hit by the inductive kick every cycle — see [protecting circuits](#lesson-protection-transients).\n\n' +
        'Choosing the frequency is a compromise. At a few hundred hertz the current ripples heavily, the motor runs rough and whines audibly. Above about 20 kHz the ripple is small and the switching is above human hearing — but every transition costs some switching loss in the transistors, so going much higher only wastes power. Most small motor drivers run at 15–30 kHz.' },
      { type: 'figure', svg: freewheelSvg(), caption: 'One MOSFET between the motor and ground, and a diode across the motor. On, the supply pushes current through the motor; off, the same current keeps going around the loop through the diode. The motor’s voltage is a train of pulses, but its current only ripples a little about the average.' },
      { type: 'example', title: 'Ripple at 20 kHz and at 1 kHz', problem: 'A 12 V motor with 2 mH of inductance is driven at 50 % duty. Estimate the current ripple at 20 kHz and at 1 kHz.',
        figure: { svg: rippleGivenSvg(), caption: 'The low-side switch of the example. Only the motor’s inductance stands between the switched voltage and the current.' },
        solved: { svg: rippleSolvedSvg(), caption: 'The two ripples to the same scale. At 1 kHz the current swings 1.5 A in every period; at 20 kHz the same inductance has a twentieth of the time to change it, and the ripple is hardly visible.' },
        steps: [
        'At 20 kHz: $\\Delta I \\approx 12 \\times 0.5 \\times 0.5/(0.002 \\times 20,000) = 3/40 = 0.075$ A.',
        'At 1 kHz: twenty times larger, $\\Delta I \\approx 1.5$ A — comparable to the average current, which makes extra heating and noise.',
      ], answer: 'About 0.075 A at 20 kHz, 1.5 A at 1 kHz' },
      { type: 'sim', id: 'pwm-motor', caption: 'A DC motor driven by a MOSFET with PWM. Change the duty cycle and watch the average voltage and the speed follow it; change the PWM frequency and watch the current ripple. Then remove the freewheel diode and look at the drain voltage at every turn-off.' },
      { type: 'check', question: { type: 'numeric', q: 'A 24 V supply drives a motor through a PWM switch at 35 % duty. Ignoring the freewheel diode’s drop, what average voltage does the motor see?', answer: 8.4, unit: 'V', tolerance: 0.01, calc: '0.35*24', hint: '$V_{avg} = D V_S$.', explain: '$V_{avg} = 0.35 \\times 24 = 8.4$ V. (During the off-time the diode holds the motor terminal about 0.7 V below its supply end, so the real average is a little lower.)' } },

      { type: 'text', md: '## Both directions: the H-bridge' },
      { type: 'text', md:
        'To reverse a DC motor you reverse its voltage. An [[H-bridge]] does this with four switches — usually MOSFETs — arranged like the letter H with the motor as the cross-bar. Close one top switch and the opposite bottom switch and current flows one way; close the other pair and it flows the other way. Each switch has a diode across it (the MOSFET’s body diode) to carry the motor’s current when the switches open.' },
      { type: 'figure', svg: bridgeSvg(), caption: 'The H-bridge in its four useful states, with the closed switches and the current path in orange. A diagonal pair drives the motor one way or the other; the two bottom switches short it for braking; with every switch open the current finds its way back to the supply through two of the diodes.' },
      { type: 'table', head: ['Switches on', 'Motor terminals', 'Result'], rows: [
        ['Q1 + Q4', 'A to +V, B to 0 V', '**forward**'],
        ['Q2 + Q3', 'A to 0 V, B to +V', '**reverse**'],
        ['Q2 + Q4 (or Q1 + Q3)', 'both terminals joined', '**brake**: the back EMF drives current through the short, which stops the motor quickly'],
        ['none', 'terminals floating', '**coast**: the current dies away through the diodes, then the motor spins down freely'],
        ['Q1 + Q2 (or Q3 + Q4)', 'supply shorted through one leg', '[[shoot-through]]: huge current, destroyed switches — never allowed'],
      ], caption: 'The five states of an H-bridge. Speed control: apply PWM to the bridge, switching between “forward” and “brake” (or “coast”).' },
      { type: 'text', md:
        'Shoot-through is the H-bridge’s great danger. Transistors take time to turn off; if the controller switches Q1 off and Q2 on at the same instant, both conduct together for a few tens of nanoseconds and the supply is shorted through them. Driver circuits therefore insert a short [[dead time]] — typically 100 ns to a few microseconds — in which both switches of a leg are off and the diode carries the motor current.\n\n' +
        'In practice you rarely build a bridge from loose transistors. Integrated H-bridge ICs contain the four switches, the dead-time logic, current limiting and thermal shutdown, and take just a direction input and a PWM input. For larger motors, gate-driver ICs drive discrete N-channel MOSFETs; their high-side switches need a gate voltage above the supply, which the driver makes with a small *bootstrap* capacitor. Older bipolar bridge ICs lose 2–4 V across their transistors and run hot; modern MOSFET bridges lose a fraction of a volt.' },
      { type: 'figure', svg: deadSvg(), caption: 'One leg changing from Q1 to Q2. A transistor turns on faster than it turns off, so commands that change together leave both conducting for an instant (shaded): shoot-through. Waiting a dead time before switching the other one on removes the overlap.' },
      { type: 'sim', id: 'h-bridge', caption: 'An H-bridge driving a DC motor. Click the switches or use the buttons for forward, reverse, brake and coast, and follow the current paths. Close both switches of one leg to see shoot-through; then turn dead time off and change direction to see the brief short that dead time prevents.' },
      { type: 'check', question: { type: 'mcq', q: 'In the H-bridge above, which pair of switches must never be on at the same time?', choices: ['Q1 and Q2', 'Q1 and Q4', 'Q2 and Q4', 'Q2 and Q3'], answer: 0, explain: 'Q1 and Q2 form one leg from +V to 0 V: together they short the supply (shoot-through). Q1 + Q4 is forward, Q2 + Q3 reverse, and Q2 + Q4 brake.' } },

      { type: 'text', md: '## RC servos: an angle from a pulse' },
      { type: 'text', md:
        'A hobby [[RC servo]] is a small DC motor, a gearbox, a potentiometer on the output shaft and a control circuit, all in one box with three wires: positive supply (usually red, 4.8–6 V), ground (black or brown) and signal (orange, yellow or white). The control circuit compares the pulse it receives with the potentiometer’s position and drives the motor until they match — a closed-loop position control.\n\n' +
        'The signal is a pulse repeated about every 20 ms (50 Hz). Its **width**, not its repetition rate, sets the angle: about 1 ms for one end, 1.5 ms for the center, 2 ms for the other end. Many servos cover about 180° over that range, others only 90–120°, and the exact limits vary, so check the servo before driving it hard against its end stops. A *continuous-rotation* servo uses the same signal for speed and direction instead: 1.5 ms is stop.' },
      { type: 'figure', svg: servoLoopSvg(), caption: 'Inside the box. The potentiometer on the output shaft reports the actual angle, and the motor is driven by the difference between that and the angle the pulse asks for, so it stops exactly when the two agree.' },
      { type: 'figure', svg: servoSvg(), caption: 'The servo signal. Top: to scale, a narrow pulse every 20 ms. Bottom: the pulse enlarged at three widths, with the arm position each one gives. Only the pulse width matters; the 20 ms gap may vary a little.' },
      { type: 'formula', tex: 't_{pulse} \\approx 1\\ \\text{ms} + \\frac{\\theta}{180^{\\circ}} \\times 1\\ \\text{ms}', caption: 'Pulse width for an angle θ on a typical 180° servo', where: [
        ['t_{pulse}', 'pulse width (ms)'],
        ['\\theta', 'required angle from one end (°)'],
      ] },
      { type: 'callout', kind: 'tip', title: 'Power servos separately', md: 'A servo can draw an amp or more when it starts or is pushed against a load, enough to reset a microcontroller sharing its supply. Feed servos from their own supply (or a separate regulator), join the grounds, and put a large electrolytic capacitor across the servo supply.' },

      { type: 'text', md: '## Stepper motors: position by counting' },
      { type: 'text', md:
        'A [[stepper motor]] moves its shaft by a fixed [[step angle]] each time its coils are energized in the next pattern. Count the steps and you know the position without any sensor — which is why steppers drive 3D printers, scanners and camera sliders. A common hybrid stepper has a step angle of 1.8°: 200 steps per revolution.\n\n' +
        'There are three kinds. **Permanent-magnet** steppers have a magnetized rotor and large steps (7.5–15°); they are cheap and common in small mechanisms. **Variable-reluctance** steppers have a toothed soft-iron rotor that lines up with whichever stator poles are energized; they have no detent torque when unpowered. **Hybrid** steppers combine both — a magnetized rotor with fine teeth — and give small steps (1.8° or 0.9°) with good torque.' },
      { type: 'compare', items: [
        { title: 'Unipolar (5 or 6 wires)', md: 'Each coil has a center tap connected to the supply. Four simple low-side transistors (or a Darlington array) ground one end or the other, so current only ever flows one way in each half-coil. Easy to drive, but only half of each winding works at a time.' },
        { title: 'Bipolar (4 wires)', md: 'Two coils, each driven by its own H-bridge, so current flows both ways through the whole coil. About 40 % more torque from the same motor, at the cost of two bridges — which a single driver IC now provides. A 6-wire unipolar motor can run as bipolar by ignoring the center taps.' },
      ] },
      { type: 'figure', svg: windingSvg(), caption: 'One coil of each kind with its switches. The unipolar coil reverses its field by using its other half; the bipolar coil reverses the current through the whole winding, which takes an H-bridge.' },
      { type: 'table', head: ['Drive mode', 'Coil pattern (two-phase motor)', 'Steps per revolution (1.8° motor)', 'Notes'], rows: [
        ['Wave drive', 'one coil at a time: A, B, A̅, B̅', '200', 'simplest, least torque'],
        ['Full step', 'two coils at a time: AB, BA̅, A̅B̅, B̅A', '200', 'about 40 % more torque than wave drive; the usual mode'],
        ['Half step', 'alternate one and two coils', '400', 'half the step angle, smoother'],
        ['[[Microstepping]]', 'sine and cosine currents in the two coils', '200 × 2…256 (e.g. 3200 at 1/16)', 'smooth and quiet; positions between full steps are less precise'],
      ], caption: 'Drive modes. A̅ means coil A with the current reversed (or the other half of a unipolar coil).' },
      { type: 'figure', svg: stepSeqSvg(), caption: 'The table as coil currents over eight full steps (two electrical cycles). Wave and full-step drive change state once per step; half-step drive fits two states into each step; microstepping replaces the square waves with a staircase sine and cosine, so the rotor moves in many small increments.' },
      { type: 'formula', tex: '\\text{steps per rev} = \\frac{360^{\\circ}}{\\theta_{step}} \\qquad n = \\frac{f_{step}\\,\\theta_{step}}{6}', caption: 'Steps per revolution and shaft speed', where: [
        ['\\theta_{step}', 'step angle in the mode used (°): 1.8° full step, 0.9° half step, 1.8°/16 at 1/16 microstepping'],
        ['n', 'shaft speed (rpm)'],
        ['f_{step}', 'step rate (steps per second); $f_{step} \\times \\theta_{step}/360$ is revolutions per second, × 60 gives rpm'],
      ] },
      { type: 'sim', id: 'stepper-motor', caption: 'A two-phase stepper motor. Step it by hand or run it, and compare wave, full-step, half-step and microstep drive: watch the coil currents, the rotor angle and how smooth the motion is.' },
      { type: 'text', md:
        'Modern stepper drivers are **translators**: you give them a STEP pulse for each step and a DIR level for the direction, and they generate the coil sequence and microstep currents themselves. They also *chop* the current: they apply a supply voltage several times the coil’s rated voltage and switch it on and off to hold the rated current. The higher voltage pushes current into the coil inductance quickly, so torque holds up to higher step rates. Even so, stepper torque falls with speed; ask for too much speed or acceleration and the rotor slips — **missed steps** — and the controller no longer knows where it is.' },
      { type: 'figure', svg: chopSvg(), caption: 'Why drivers chop. From its rated 2 V this coil needs several milliseconds to reach its current, too slow for fast stepping; from 24 V it gets there in 0.17 ms, and the driver then switches on and off to hold the 1 A it reads across the sense resistor.' },
      { type: 'example', title: 'Step rate for a printer axis', problem: 'A 1.8° stepper is driven at 1/16 microstepping. (a) How many microsteps make one revolution? (b) What STEP rate turns it at 120 rpm? (c) How many full steps per second is that?', steps: [
        'Full steps per revolution: $360/1.8 = 200$. Microsteps: $200 \\times 16$ = **3200**.',
        '120 rpm = 2 revolutions per second, so the STEP rate is $2 \\times 3200$ = **6400 pulses per second**.',
        'In full steps that is $2 \\times 200 = 400$ steps/s. Check with the formula: $n = 400 \\times 1.8/6 = 120$ rpm. ✓',
      ], answer: '3200 microsteps per revolution; 6400 STEP pulses per second (400 full steps per second)' },
      { type: 'keys', calc: [{ expr: '360/1.8*16', label: 'Microsteps per revolution', store: 'A', eng: false }, { expr: '120/60*A', label: 'STEP rate at 120 rpm' }], unit: 'Hz', title: 'STEP rate for 120 rpm at 1/16 microstepping' },
      { type: 'reveal', title: 'Identifying an unknown stepper’s wires', md: 'With an ohmmeter: on a 4-wire motor you find two pairs, each a coil of a few ohms, and no connection between the pairs. On a 6-wire motor you find two groups of three; in each, the center tap reads half the end-to-end resistance. A 5-wire motor has both center taps joined to one common wire. If you swap the two wires of one coil, the motor simply turns the other way — a safe experiment — but connecting a center tap as a coil end gives weak, erratic motion.' },
      { type: 'callout', kind: 'safety', title: 'Motors bite', md: '- Stall and start-up currents can be many amps: use a fuse sized for the wiring, and never short a lithium battery pack — it can deliver hundreds of amps and catch fire.\n- Keep fingers, hair and loose clothing away from moving shafts, gears and propellers, and remove the propeller or load while testing software.\n- Motors and their drivers get hot; a stalled motor overheats quickly.\n- Disconnecting a running motor’s supply can cause large voltage spikes: always provide the freewheel path.' },
      { type: 'keypoints', items: [
        'A DC motor is $R$ + $L$ + a back EMF $k\\omega$; torque is $k I$. Stall current $V/R$ flows at every start; no-load speed is about $V/k$.',
        'PWM sets the average voltage $D V_S$ with little loss; the motor’s inductance smooths the current, ripple $\\approx V_S D(1 - D)/(L f)$; about 20 kHz is silent and efficient. A freewheel path is essential.',
        'An H-bridge gives forward (Q1 + Q4), reverse (Q2 + Q3), brake and coast; never close both switches of one leg (shoot-through) — dead time prevents it.',
        'An RC servo takes a 1–2 ms pulse about every 20 ms; the pulse width sets the angle.',
        'Steppers move by a fixed step angle per pulse ($360°/\\theta_{step}$ steps per revolution); wave, full, half and microstep modes trade simplicity for torque and smoothness; translator drivers take STEP and DIR.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'Why does a DC motor draw its largest current at the moment it starts?', choices: ['It is not yet turning, so there is no back EMF and only the winding resistance limits the current', 'The brushes have not yet warmed up', 'The inductance is largest at standstill', 'The supply voltage is higher at switch-on'], answer: 0, explain: 'The back EMF is proportional to speed. At standstill it is zero, so $I = V/R$ — the stall current, often several times the running current.' },
      { type: 'numeric', q: 'A 12 V motor has $R$ = 1.5 Ω and $k$ = 0.025 V·s/rad. At what speed does it run when it draws 2 A? Give the answer in rpm.', answer: 3438, unit: 'rpm', tolerance: 0.01, calc: [{ expr: '(12-2*1.5)/0.025', label: 'Speed in rad/s', unit: 'rad/s', eng: false }, { expr: 'Ans*60/(2*pi)', label: 'Speed in rpm', eng: false }], explain: '$\\omega = (12 - 2 \\times 1.5)/0.025 = 360$ rad/s, and $360 \\times 60/(2\\pi) \\approx 3438$ rpm.' },
      { type: 'tf', q: 'In an H-bridge, closing the top and bottom switches of the same leg brakes the motor.', answer: false, explain: 'That shorts the supply through the leg: shoot-through. Braking closes both bottom switches (or both top switches), which joins the motor’s two terminals together.' },
      { type: 'match', q: 'Match each H-bridge state to the switches that are on (Q1, Q2 left leg top and bottom; Q3, Q4 right leg).', pairs: [['Forward', 'Q1 and Q4'], ['Reverse', 'Q2 and Q3'], ['Brake', 'Q2 and Q4'], ['Coast', 'None']], explain: 'Diagonal pairs drive the motor; both bottom switches short its terminals for braking; all off lets it coast.' },
      { type: 'numeric', q: 'A 1.8° stepper motor is driven in half-step mode at 800 steps per second. What is its speed?', answer: 120, unit: 'rpm', tolerance: 0.01, calc: '0.9*800/6', explain: 'Half-step angle 0.9°: $n = 800 \\times 0.9/6 = 120$ rpm (800 × 0.9° = 720° per second = 2 revolutions per second).' },
      { type: 'numeric', q: 'A servo moves through 180° as its pulse goes from 1.0 ms to 2.0 ms. What pulse width puts it at 45°?', answer: 1.25, unit: 'ms', tolerance: 0.01, calc: '1+45/180', explain: '$1 + (45/180) \\times 1 = 1.25$ ms, repeated about every 20 ms.' },
      { type: 'multi', q: 'Which statements about choosing the PWM frequency for a small DC motor are true? Select all that apply.', choices: ['Above about 20 kHz the switching cannot be heard', 'A higher frequency gives less current ripple for the same inductance', 'Each switching transition costs some energy, so very high frequencies waste power', 'The motor speed depends mainly on the frequency, not the duty cycle'], answer: [0, 1, 2], explain: 'Ripple falls as $1/f$ and 20 kHz is above hearing, but switching losses rise with $f$. The duty cycle, not the frequency, sets the average voltage and so the speed.' },
      { type: 'order', q: 'Put the four full-step states of a bipolar stepper in order for one direction of rotation, starting from AB.', items: ['A and B on', 'B and reversed A on', 'Reversed A and reversed B on', 'Reversed B and A on'], explain: 'Each step swaps one coil’s current, so the field turns by one step each time: AB → BA̅ → A̅B̅ → B̅A → AB…' },
      { type: 'mcq', q: 'What is the main purpose of microstepping?', choices: ['Smoother, quieter motion with finer positions between full steps', 'More holding torque than full-step drive', 'Higher top speed for the same supply', 'Removing the need for a driver IC'], answer: 0, explain: 'Sine and cosine coil currents move the field in small increments, so the rotor moves smoothly and quietly. Torque per microstep is small, and the in-between positions are less precise than full steps.' },
      { type: 'gen', exercise: 'stepper-speed' },
    ],
  });
})();
