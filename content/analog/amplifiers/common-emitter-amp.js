/* Lesson: The common-emitter amplifier (Stage 2, transistor amplifiers). */
(function () {
  'use strict';
  const EL = window.EL;
  const A = EL.ampKit;
  const fig = A.fig;
  const TAU = Math.PI * 2;
  const gl = A.gl;

  /* -------------------------------------------------------------- figures */
  const r2 = (v, d) => v.toFixed(d == null ? 2 : d);
  // The example stage of this lesson (10 V, 33 kΩ / 6.8 kΩ, 2.7 kΩ, 680 Ω, 10 kΩ load), by the quick method.
  const EX = (() => {
    const VCC = 10, R1 = 33e3, R2 = 6.8e3, RC = 2.7e3, RE = 680, RL = 10e3, BETA = 150;
    const VB = (VCC * R2) / (R1 + R2), VE = VB - 0.7, IE = VE / RE, VC = VCC - IE * RC, VCE = VC - VE;
    const re = 0.025 / IE, rc = (RC * RL) / (RC + RL);
    return { VCC, R1, R2, RC, RE, RL, BETA, VB, VE, IE, VC, VCE, re, rc, isat: VCC / (RC + RE), icsat: IE + VCE / rc, vceoff: VCE + IE * rc, up: IE * rc };
  })();

  /* The whole stage from its origin (ox, oy), in a cell about 410 wide and 290 high.
   * v: value texts {vcc, r1, r2, rc, re, rl, c1, c2, ce}; o.load: false leaves out C2 and the load. Returns its points. */
  function ceCkt(b, ox, oy, v, o) {
    v = v || {};
    o = o || {};
    const yR = oy + 38, yG = oy + 262, yq = oy + 140, xS = ox + 34, xL = ox + 138;
    const q = b.q(ox + 214, yq);
    const cx = q.c[0], yC = q.c[1] - 8, yE = q.e[1] + 10, xE = cx + 52, xO = ox + 352;
    b.vcc(xL - 14, cx + 22, yR, v.vcc || '+V_{CC}');
    b.wire([[xS, yG], [o.load === false ? xE : xO, yG]]);
    b.gnd(ox + 181, yG);
    // source and input coupling capacitor
    b.line(xS, yq, xS, yq + 47);
    b.ac(xS, yq + 62);
    b.line(xS, yq + 77, xS, yG);
    b.cap(xS, yq, xL, yq);
    b.text((xS + xL) / 2, yq - 20, 'C_{1}', { sz: 13 });
    // divider
    b.res(xL, yR, xL, yq, { len: 40 });
    b.lab(xL - 13, (yR + yq) / 2, 'R_{1}', v.r1, 'r');
    b.res(xL, yq, xL, yG, { len: 40 });
    b.lab(xL - 13, (yq + yG) / 2, 'R_{2}', v.r2, 'r');
    b.line(xL, yq, q.b[0], yq);
    b.dot(xL, yq);
    b.dot(xL, yG);
    // collector
    b.res(cx, yR, cx, yC, { len: 36 });
    b.lab(cx + 13, (yR + yC) / 2, 'R_{C}', v.rc, 'l');
    b.line(cx, yC, cx, q.c[1]);
    b.dot(cx, yC);
    if (o.load === false) {
      b.line(cx, yC, cx + 70, yC);
      b.term(cx + 74, yC);
    } else {
      b.line(cx, yC, cx + 40, yC);
      b.cap(cx + 40, yC, xO, yC);
      b.text((cx + 40 + xO) / 2, yC - 20, 'C_{2}', { sz: 13 });
      b.res(xO, yC, xO, yG, { len: 40 });
      b.lab(xO + 13, (yC + yG) / 2, 'R_{L}', v.rl, 'l');
      b.dot(xO, yC);
    }
    // emitter resistor and its bypass capacitor
    b.line(cx, q.e[1], cx, yE);
    b.res(cx, yE, cx, yG, { len: 38 });
    b.lab(cx - 13, (yE + yG) / 2, 'R_{E}', v.re, 'r');
    b.wire([[cx, yE], [xE, yE]]);
    b.cap(xE, yE, xE, yG);
    b.text(xE + 18, (yE + yG) / 2 + 4, 'C_{E}', { a: 'l', sz: 13 });
    b.dot(cx, yE);
    b.dot(cx, yG);
    if (o.load !== false) b.dot(xE, yG);
    return { q, cx, xS, xL, xE, xO, yR, yG, yq, yC, yE };
  }

  /* The same stage as DC sees it (capacitors open): divider, collector and emitter resistors only. */
  function dcCkt(b, ox, oy, v) {
    v = v || {};
    const yR = oy + 38, yG = oy + 242, yq = oy + 136, xL = ox + 74;
    const q = b.q(ox + 150, yq);
    const cx = q.c[0];
    b.vcc(xL - 14, cx + 22, yR, v.vcc || '+V_{CC}');
    b.res(xL, yR, xL, yq, { len: 40 });
    b.lab(xL - 13, (yR + yq) / 2, 'R_{1}', v.r1, 'r');
    b.res(xL, yq, xL, yG, { len: 40 });
    b.lab(xL - 13, (yq + yG) / 2, 'R_{2}', v.r2, 'r');
    b.gnd(xL, yG);
    b.line(xL, yq, q.b[0], yq);
    b.dot(xL, yq);
    b.res(cx, yR, cx, q.c[1], { len: 38 });
    b.lab(cx + 13, (yR + q.c[1]) / 2, 'R_{C}', v.rc, 'l');
    b.res(cx, q.e[1], cx, yG, { len: 38 });
    b.lab(cx + 13, (q.e[1] + yG) / 2, 'R_{E}', v.re, 'l');
    b.gnd(cx, yG);
    return { q, cx, xL, yR, yG, yq };
  }

  function ceSvg() {
    const b = fig(640, 300, 'Common-emitter amplifier: a voltage divider R1 and R2 biases the base of an NPN transistor, the collector resistor RC goes to the supply, and the emitter resistor RE is bypassed by the capacitor CE. The input source is coupled to the base through C1 and the collector is coupled through C2 to the load RL. A small input sine wave becomes a larger, upside-down sine wave at the output');
    const C = b.C;
    const k = ceCkt(b, 96, 0);
    b.text(k.xS - 22, k.yq + 67, 'v_{in}', { a: 'r', sz: 13.5 });
    b.sig(26, k.yq - 44, 64, 5);
    b.text(58, k.yq - 18, 'small input', { sz: 12, c: C.muted, b: 0 });
    b.text(k.xO, k.yC - 13, 'v_{out}', { sz: 13.5 });
    b.sig(k.xO + 62, k.yC + 62, 84, 24, { inv: 1 });
    b.text(k.xO + 104, k.yC + 110, 'larger and', { sz: 12, c: C.muted, b: 0 });
    b.text(k.xO + 104, k.yC + 126, 'upside down', { sz: 12, c: C.muted, b: 0 });
    return b.svg();
  }

  // Total = DC + AC: the collector–emitter voltage of a stage with a signal, and the three ways of writing it.
  function namingSvg() {
    const b = fig(640, 250, 'Collector–emitter voltage against time. A sine wave rides on a steady level. The steady level is the DC value, written with a capital V and capital subscript CE. The sine alone is the AC part, written with a small v and small subscript ce. The whole waveform is the total, written with a small v and capital subscript CE');
    const C = b.C;
    const P = b.scale({ x: 56, y: 28, w: 300, h: 186 }, { x0: 0, x1: 2.3, y0: 0, y1: 8 });
    const V0 = 5, A0 = 1.7;
    b.line(P.X(0), P.Y(0), P.X(2.3) + 8, P.Y(0), { c: C.muted, w: 1.5 });
    b.line(P.X(0), P.Y(0), P.X(0), P.Y(8), { c: C.muted, w: 1.5 });
    b.text(P.X(2.3) + 8, P.Y(0) + 18, 'time', { a: 'r', sz: 12.5 });
    b.text(P.X(0) - 8, P.Y(8) + 10, 'volts', { a: 'r', sz: 12.5 });
    b.text(P.X(0) - 8, P.Y(0) + 4, '0', { a: 'r', sz: 11.5, c: C.muted, mono: 1, b: 0 });
    b.line(P.X(0), P.Y(V0), P.X(2.3), P.Y(V0), { c: C.ink, w: 1.6, dash: '6 5' });
    b.curve((t) => V0 + A0 * Math.sin(TAU * t), P, 0, 2.3, { c: C.analog, w: 2.6 });
    b.arrow(P.X(0.5), P.Y(0), P.X(0.5), P.Y(V0), { c: C.ink, w: 1.6, both: 1, head: 7 });
    b.text(P.X(0.5) + 8, P.Y(2.3), 'V_{CE}', { a: 'l', sz: 14 });
    b.arrow(P.X(1.25), P.Y(V0), P.X(1.25), P.Y(V0 + A0), { c: C.accent, w: 1.6, both: 1, head: 7 });
    b.text(P.X(1.25), P.Y(V0 + A0) - 9, 'v_{ce}', { sz: 14, c: C.accent });
    b.text(P.X(1.62), P.Y(V0 - A0) + 22, 'v_{CE}', { sz: 14, c: C.analog });
    const x = 392;
    b.text(x, 58, 'V_{CE}', { a: 'l', sz: 15 });
    b.text(x + 58, 52, 'the DC value', { a: 'l', sz: 13 });
    b.text(x + 58, 69, 'capital letter, capital subscript', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(x, 112, 'v_{ce}', { a: 'l', sz: 15, c: C.accent });
    b.text(x + 58, 106, 'the AC part alone', { a: 'l', sz: 13, c: C.accent });
    b.text(x + 58, 123, 'small letter, small subscript', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(x, 166, 'v_{CE}', { a: 'l', sz: 15, c: C.analog });
    b.text(x + 58, 160, 'the total, as a scope shows it', { a: 'l', sz: 13, c: C.analog });
    b.text(x + 58, 177, 'small letter, capital subscript', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(x, 216, 'v_{CE} = V_{CE} + v_{ce}', { a: 'l', sz: 14 });
    return b.svg();
  }

  // The base–emitter diode curve I_E = I_0 exp(V_BE / 25 mV) with its tangents at 1 mA and 2.5 mA.
  function reSvg() {
    const b = fig(640, 300, 'Emitter current against base–emitter voltage: an exponential curve that gets steeper as the current rises. At 1 milliamp the tangent has a slope of 1 milliamp per 25 millivolts, so the AC emitter resistance is 25 ohms. At 2.5 milliamps the tangent is steeper and the AC emitter resistance is 10 ohms');
    const C = b.C;
    const I = (v) => Math.exp((v - 0.65) / 0.025); // mA; 1 mA at 0.65 V
    const P = b.axes({ x: 64, y: 40, w: 300, h: 208 }, { x0: 0.58, x1: 0.7, y0: 0, y1: 4.2, xt: [0.6, 0.62, 0.64, 0.66, 0.68], yt: [1, 2, 3, 4], fx: (v) => v.toFixed(2), yl: 'I_{E}, mA', xl: 'V_{BE}, V' });
    b.curve(I, P, 0.58, 0.7, { c: C.analog, w: 2.6, n: 300 });
    const tan = (i0, dv, c) => {
      const v0 = 0.65 + 0.025 * Math.log(i0), g = i0 / 0.025;
      b.line(P.X(v0 - dv), P.Y(i0 - g * dv), P.X(v0 + dv), P.Y(i0 + g * dv), { c, w: 2, dash: '6 4' });
      b.mark(P.X(v0), P.Y(i0), { c });
      return [P.X(v0), P.Y(i0)];
    };
    const p1 = tan(1, 0.02, C.accent), p2 = tan(2.5, 0.0125, C.accent);
    const x = 420;
    b.line(p2[0] + 8, p2[1], x - 8, 96, { c: C.muted, w: 1.2 });
    b.text(x, 92, 'at I_{E} = 2.5 mA', { a: 'l', sz: 13 });
    b.text(x, 111, "r'_{e} = 25 mV / 2.5 mA = 10 Ω", { a: 'l', sz: 13, c: C.accent });
    b.line(p1[0] + 8, p1[1], x - 8, 176, { c: C.muted, w: 1.2 });
    b.text(x, 172, 'at I_{E} = 1 mA', { a: 'l', sz: 13 });
    b.text(x, 191, "r'_{e} = 25 mV / 1 mA = 25 Ω", { a: 'l', sz: 13, c: C.accent });
    b.lines(x, 236, ["The tangent's slope is 1 / r'_{e}:", 'more bias current, a steeper', "curve, a smaller r'_{e}."], { a: 'l', sz: 12, c: C.muted, b: 0 });
    return b.svg();
  }

  // What DC sees and what the signal sees.
  function eqSvg() {
    const b = fig(760, 330, "Left, the DC equivalent circuit: with the capacitors open only the divider R1 and R2, the collector resistor RC, the emitter resistor RE and the transistor remain. Right, the AC equivalent circuit: the input source drives the base node, with R1 and R2 both connected from the base to ground. Inside the transistor the base connects to the grounded emitter through the small resistance r prime e, and a current source equal to the emitter current flows from the collector. RC and the load RL both run from the collector to ground, so the collector sees rc, RC in parallel with RL");
    const C = b.C;
    b.panel(4, 4, 250, 322, 'For DC: capacitors are open');
    b.panel(262, 4, 494, 322, 'For the signal: capacitors and supply are shorts');
    dcCkt(b, 14, 30);
    b.text(129, 312, "this sets I_{E}, and with it r'_{e}", { sz: 12, c: C.muted, b: 0 });
    // AC equivalent
    const yC = 88, yB = 162, yG = 272, xS = 328, xT = 538;
    b.wire([[xS, yG], [708, yG]]);
    b.gnd(598, yG);
    b.line(xS, yB, xS, yB + 30);
    b.ac(xS, yB + 45);
    b.line(xS, yB + 60, xS, yG);
    b.text(xS - 22, yB + 50, 'v_{in}', { a: 'r', sz: 13.5 });
    b.line(xS, yB, xT, yB);
    [[386, 'R_{1}'], [442, 'R_{2}']].forEach(([x, t]) => {
      b.res(x, yB, x, yG, { len: 40 });
      b.dot(x, yB);
      b.dot(x, yG);
      b.text(x + 13, (yB + yG) / 2 + 4, t, { a: 'l', sz: 13 });
    });
    b.rect(488, 68, 136, 190, { c: C.muted, w: 1.3, r: 10, dash: '5 4' });
    b.text(556, 60, 'inside the transistor', { sz: 12, c: C.muted, b: 0 });
    b.isrc(xT, yC, yB);
    b.text(xT + 22, (yC + yB) / 2 + 4, 'i_{c} ≈ i_{e}', { a: 'l', sz: 13 });
    b.res(xT, yB, xT, yG, { len: 40, c: C.accent });
    b.text(xT + 14, (yB + yG) / 2 + 5, "r'_{e}", { a: 'l', sz: 14.5, c: C.accent });
    b.dot(xT, yB);
    b.dot(xT, yG);
    b.text(498, yB - 8, 'B', { a: 'l', sz: 12.5, c: C.muted });
    b.text(xT - 9, yC + 14, 'C', { a: 'r', sz: 12.5, c: C.muted });
    b.text(xT - 9, 250, 'E', { a: 'r', sz: 12.5, c: C.muted });
    b.line(xT, yC, 708, yC);
    [[656, 'R_{C}'], [708, 'R_{L}']].forEach(([x, t]) => {
      b.res(x, yC, x, yG, { len: 40 });
      b.dot(x, yC);
      b.dot(x, yG);
      b.text(x + 13, (yC + yG) / 2 + 4, t, { a: 'l', sz: 13 });
    });
    b.text(682, yC - 11, 'v_{out}', { sz: 13.5 });
    b.text(414, 308, 'R_{1} ∥ R_{2}', { sz: 13 });
    b.text(682, 308, 'r_{c} = R_{C} ∥ R_{L}', { sz: 13, c: C.accent });
    return b.svg();
  }

  // Input, collector current and output on one time axis: the output is the input magnified and upside down.
  function inversionSvg() {
    const b = fig(640, 306, 'Three waveforms on one time axis. The input voltage at the base is a small sine wave. The collector current is a sine wave in step with it. The output voltage at the collector is a much larger sine wave that is upside down: when the input is at its positive peak the output is at its negative peak');
    const C = b.C;
    const x0 = 196, x1 = 600;
    const X = (t) => x0 + (t / 2) * (x1 - x0);
    const row = (yc, amp, inv, c) => {
      b.line(x0, yc, x1, yc, { c: C.muted, w: 1.2, dash: '4 4' });
      b.curve((t) => (inv ? -1 : 1) * Math.sin(TAU * t), b.scale({ x: x0, y: yc - amp, w: x1 - x0, h: 2 * amp }, { x0: 0, x1: 2, y0: -1, y1: 1 }), 0, 2, { c, w: 2.6 });
    };
    [0.25, 1.25].forEach((t) => b.line(X(t), 26, X(t), 262, { c: C.accent, w: 1.2, dash: '3 4' }));
    row(52, 9, 0, C.analog);
    row(126, 20, 0, C.analog);
    row(214, 44, 1, C.accent);
    b.text(18, 48, 'v_{in}', { a: 'l', sz: 14.5 });
    b.text(18, 66, 'at the base: small', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(18, 122, 'i_{c}', { a: 'l', sz: 14.5 });
    b.text(18, 140, 'collector current:', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(18, 155, 'in step with v_{in}', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(18, 210, 'v_{out}', { a: 'l', sz: 14.5, c: C.accent });
    b.text(18, 228, 'at the collector:', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(18, 243, 'larger, upside down', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(320, 292, 'input up  →  more collector current  →  bigger drop across R_{C}  →  collector voltage down', { sz: 12.5 });
    return b.svg();
  }

  // Worked example 1: the stage as given, and its DC and signal results.
  const EXV = { vcc: '+10 V', r1: '33 kΩ', r2: '6.8 kΩ', rc: '2.7 kΩ', re: '680 Ω', rl: '10 kΩ' };
  function exampleSvg() {
    const b = fig(520, 300, 'The example stage: a 10 volt supply, a divider of 33 kilohms over 6.8 kilohms, a 2.7 kilohm collector resistor, a 680 ohm emitter resistor with a bypass capacitor, a transistor with a beta of 150, and a 10 kilohm load coupled to the collector through a capacitor');
    const k = ceCkt(b, 52, 0, EXV);
    b.text(k.xS - 22, k.yq + 67, 'v_{in}', { a: 'r', sz: 13.5 });
    b.text(k.cx + 26, k.yq + 5, 'β = 150', { a: 'l', sz: 12.5, c: b.C.muted });
    b.text(k.xO, k.yC - 13, 'v_{out}', { sz: 13.5 });
    return b.svg();
  }
  function exampleSolvedSvg() {
    const b = fig(760, 330, 'Left: the DC circuit of the example with its results: 1.71 volts at the base, 1.01 volts at the emitter, an emitter current of 1.48 milliamps and 6.0 volts at the collector. Right: the signal results. The AC emitter resistance is 16.9 ohms. For a 1 millivolt peak input the output is 160 millivolts peak with no load and 126 millivolts peak with the 10 kilohm load, upside down in both cases');
    const C = b.C;
    b.panel(4, 4, 292, 322, 'DC first');
    b.panel(304, 4, 452, 322, 'Then the signal');
    const k = dcCkt(b, 44, 28, EXV);
    b.node(k.xL, k.yq, 'V_{B} = ' + r2(EX.VB) + ' V', { a: 'r', dy: -8 });
    b.node(k.cx, k.q.c[1] - 2, 'V_{C} = ' + r2(EX.VC, 1) + ' V', { dy: 0 });
    b.node(k.cx, k.q.e[1] + 2, 'V_{E} = ' + r2(EX.VE) + ' V', { dy: 9 });
    b.cur(k.cx - 13, k.q.e[1] + 22, k.cx - 13, k.q.e[1] + 50);
    b.text(k.cx - 21, k.q.e[1] + 34, 'I_{E}', { a: 'r', sz: 13, c: C.analog });
    b.text(k.cx - 21, k.q.e[1] + 50, r2(EX.IE * 1e3) + ' mA', { a: 'r', sz: 12.5, c: C.analog });
    b.text(150, 312, 'V_{CE} = ' + r2(EX.VC, 1) + ' − ' + r2(EX.VE) + ' ≈ ' + r2(EX.VCE, 1) + ' V: active', { sz: 12.5, c: C.good });
    // signal results
    const x = 322;
    b.text(x, 56, "r'_{e} = 25 mV / " + r2(EX.IE * 1e3) + ' mA = ' + r2(EX.re, 1) + ' Ω', { a: 'l', sz: 13, c: C.accent });
    b.text(x, 82, '(a) no load:  r_{c} = 2.7 kΩ,  A_{v} = −2700 / 16.9 = −160', { a: 'l', sz: 13 });
    b.text(x, 104, '(b) 10 kΩ load:  r_{c} = 2.13 kΩ,  A_{v} = −2130 / 16.9 = −126', { a: 'l', sz: 13 });
    const x0 = 430, x1 = 736;
    const strip = (yc, half, a, c, dash) => b.curve((t) => a * Math.sin(TAU * t), b.scale({ x: x0, y: yc - half, w: x1 - x0, h: 2 * half }, { x0: 0, x1: 2, y0: -1, y1: 1 }), 0, 2, { c, w: 2.4, dash });
    b.line(x0, 146, x1, 146, { c: C.muted, w: 1.2, dash: '4 4' });
    b.line(x0, 236, x1, 236, { c: C.muted, w: 1.2, dash: '4 4' });
    strip(146, 14, 1, C.analog);
    strip(236, 56, -1, C.accent);
    strip(236, 56, -126 / 160, C.accent, '6 4');
    b.text(x, 142, 'v_{in}', { a: 'l', sz: 14 });
    b.text(x, 160, '1 mV peak', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(x, 216, 'v_{out}', { a: 'l', sz: 14, c: C.accent });
    b.text(x, 234, '160 mV peak', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(x, 249, 'with no load', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(x, 270, '126 mV peak', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(x, 285, 'loaded (dashed)', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(583, 312, 'v_{in} and v_{out} are not drawn to the same scale', { sz: 12, c: C.muted, b: 0 });
    return b.svg();
  }

  // The emitter leg three ways, with the gain each gives the example stage (r_c = 2.13 kΩ, r'e = 16.9 Ω).
  function swampSvg() {
    const b = fig(744, 306, 'Three emitter circuits for the same stage. Fully bypassed: a 680 ohm emitter resistor with a capacitor across it, so the signal sees only r prime e and the gain is 126. Swamped: a 120 ohm resistor that is not bypassed above a 560 ohm resistor that is, so the signal sees r prime e plus 120 ohms and the gain is 15.6. No bypass capacitor: the signal sees r prime e plus the whole 680 ohms and the gain is 3.1');
    const C = b.C;
    const g = (extra) => r2(2130 / (16.9 + extra), 1);
    [
      { t: 'Fully bypassed', kind: 0, path: "the signal sees r'_{e} alone", f: 'A_{v} = −2130 / 16.9 = −126' },
      { t: 'Swamped', kind: 1, path: "the signal sees r'_{e} + R_{E1}", f: 'A_{v} = −2130 / (16.9 + 120) = −' + g(120) },
      { t: 'No bypass capacitor', kind: 2, path: "the signal sees r'_{e} + R_{E}", f: 'A_{v} = −2130 / (16.9 + 680) = −' + g(680) },
    ].forEach((p, i) => {
      const px = 4 + i * 248;
      b.panel(px, 4, 240, 298, p.t);
      const q = b.q(px + 96, 84, { lead: 10 });
      const cx = q.c[0], yE = q.e[1], yG = 222;
      b.line(cx, q.c[1], cx, q.c[1] - 6, { dash: '3 4' });
      b.gnd(cx, yG);
      if (p.kind === 1) {
        const yM = 164;
        b.res(cx, yE, cx, yM, { len: 30, c: C.accent });
        b.lab(cx - 13, (yE + yM) / 2, 'R_{E1}', '120 Ω', 'r', { c: C.accent });
        b.res(cx, yM, cx, yG, { len: 30 });
        b.lab(cx - 13, (yM + yG) / 2, 'R_{E2}', '560 Ω', 'r');
        b.wire([[cx, yM], [cx + 54, yM]]);
        b.cap(cx + 54, yM, cx + 54, yG);
        b.wire([[cx + 54, yG], [cx, yG]]);
        b.dot(cx, yM);
        b.dot(cx, yG);
        b.text(cx + 72, (yM + yG) / 2 + 4, 'C_{E}', { a: 'l', sz: 13 });
      } else {
        b.res(cx, yE, cx, yG, { len: 40, c: p.kind === 2 ? C.accent : C.ink });
        b.lab(cx - 13, (yE + yG) / 2, 'R_{E}', '680 Ω', 'r', p.kind === 2 ? { c: C.accent } : null);
        if (p.kind === 0) {
          b.wire([[cx, yE + 8], [cx + 54, yE + 8]]);
          b.cap(cx + 54, yE + 8, cx + 54, yG);
          b.wire([[cx + 54, yG], [cx, yG]]);
          b.dot(cx, yE + 8);
          b.dot(cx, yG);
          b.text(cx + 72, (yE + yG) / 2 + 8, 'C_{E}', { a: 'l', sz: 13 });
        }
      }
      b.text(px + 120, 266, p.path, { sz: 12.5, c: C.muted });
      b.text(px + 120, 287, p.f, { sz: 12.5, c: C.accent });
    });
    return b.svg();
  }

  // Source, stage and load as two dividers (worked example 2). solved: with the results.
  function chainSvg(solved) {
    const b = fig(700, 258, solved
      ? 'The source of 5 millivolts peak with 1 kilohm in series drives the stage, whose input impedance is 5.64 kilohms in parallel with 2.54 kilohms, 1.75 kilohms. Only 3.18 millivolts reaches the base. The stage, with a loaded gain of 126, puts 0.40 volts peak across the 10 kilohm load: an overall gain of 80'
      : 'A source of 5 millivolts peak with 1 kilohm in series drives the stage. At the input of the stage the divider resistors, 5.64 kilohms together, and the resistance looking into the base both go to ground. The stage has a loaded gain of 126 and drives a 10 kilohm load. The input impedance, the voltage at the base and the output voltage are to be found');
    const C = b.C;
    const yT = 92, yG = 200, xS = 96, xN = 236;
    b.wire([[xS, yG], [614, yG]]);
    b.gnd(420, yG);
    b.line(xS, yT, xS, yT + 37);
    b.ac(xS, yT + 52);
    b.line(xS, yT + 67, xS, yG);
    b.lab(xS - 22, yT + 52, 'v_{s}', '5 mV peak', 'r');
    b.res(xS, yT, xN, yT, { len: 44 });
    b.lab((xS + xN) / 2, yT + 26, 'R_{s}', '1 kΩ');
    b.rect(258, 44, 296, 180, { c: C.muted, w: 1.3, r: 10, dash: '5 4' });
    b.text(270, 64, 'the stage', { a: 'l', sz: 12.5, c: C.muted });
    b.line(xN, yT, 440, yT);
    b.res(296, yT, 296, yG, { len: 40 });
    b.lab(309, (yT + yG) / 2, 'R_{1} ∥ R_{2}', '5.64 kΩ', 'l');
    b.res(382, yT, 382, yG, { len: 40 });
    b.lab(395, (yT + yG) / 2, 'Z_{in(base)}', solved ? '2.54 kΩ' : "β r'_{e} = ?", 'l');
    [296, 382].forEach((x) => {
      b.dot(x, yT);
      b.dot(x, yG);
    });
    b.poly([[440, yT - 32], [440, yT + 32], [504, yT]], { c: C.ink, w: 2.2, fill: C.bg });
    b.text(460, yT + 4.5, 'A_{v}', { sz: 13 });
    b.text(492, yT - 30, '−126', { a: 'l', sz: 13 });
    b.line(504, yT, 614, yT);
    b.res(614, yT, 614, yG, { len: 40 });
    b.lab(627, (yT + yG) / 2, 'R_{L}', '10 kΩ', 'l');
    if (solved) {
      b.node(xN, yT, 'v_{in} = 3.18 mV', { dx: 0, dy: -20, a: 'r' });
      b.node(614, yT, 'v_{out} = 0.40 V peak', { dx: -52, dy: -14 });
      b.text(340, 246, 'Z_{in} = 5.64 kΩ ∥ 2.54 kΩ = 1.75 kΩ', { sz: 13, c: C.accent });
      b.text(176, 28, 'divider: 5 mV × 1.75 / (1.75 + 1)', { sz: 12.5, c: C.muted });
      b.text(590, 28, 'overall: 0.40 V / 5 mV = 80', { sz: 12.5, c: C.muted });
    } else {
      b.dot(xN, yT);
      b.text(xN, yT - 20, 'v_{in} = ?', { a: 'r', sz: 13 });
      b.dot(614, yT);
      b.text(562, yT - 14, 'v_{out} = ?', { a: 'l', sz: 13 });
      b.text(340, 246, 'Z_{in} = ?', { sz: 13 });
    }
    return b.svg();
  }

  // DC and AC load lines of the example stage with its 10 kΩ load, and the swing they allow.
  function loadLineSvg() {
    const b = fig(760, 344, 'Left: collector current against collector–emitter voltage for the example stage. The dashed DC load line runs from 2.96 milliamps to 10 volts. The steeper AC load line passes through the Q-point at 4.99 volts and 1.48 milliamps and runs from 3.83 milliamps to 8.14 volts. From Q the voltage can rise 3.15 volts before cutoff and fall 4.99 volts before saturation. Right: the output voltage against time. A sine of 3.15 volts peak just fits. A larger one has its top cut flat at plus 3.15 volts, where the transistor cuts off, while its bottom is still whole');
    const C = b.C;
    b.panel(4, 4, 424, 336, 'The two load lines');
    b.panel(436, 4, 320, 336, 'The swing they allow');
    const P = b.axes({ x: 58, y: 62, w: 300, h: 204 }, { x0: 0, x1: 11, y0: 0, y1: 4.4, xt: [2, 4, 6, 10], yt: [1, 2, 3, 4], yl: 'I_{C}, mA' });
    b.text(P.X(11) + 6, P.Y(0) + 4, 'V_{CE}, V', { a: 'l', sz: 12.5 });
    b.line(P.X(0), P.Y(EX.isat * 1e3), P.X(EX.VCC), P.Y(0), { c: C.muted, w: 2, dash: '6 5' });
    b.text(P.X(8.1), P.Y(1.02), 'DC load line', { a: 'l', sz: 12.5, c: C.muted });
    b.line(P.X(0), P.Y(EX.icsat * 1e3), P.X(EX.vceoff), P.Y(0), { c: C.accent, w: 2.8 });
    b.text(P.X(1.7), P.Y(3.45), 'AC load line: slope −1 / r_{c}', { a: 'l', sz: 12.5, c: C.accent });
    b.text(P.X(0) + 7, P.Y(EX.icsat * 1e3) - 9, r2(EX.icsat * 1e3) + ' mA', { a: 'l', sz: 12, c: C.accent });
    b.text(P.X(EX.vceoff), P.Y(0) + 17, r2(EX.vceoff), { sz: 11.5, c: C.accent, mono: 1 });
    const xq = P.X(EX.VCE), yq = P.Y(EX.IE * 1e3);
    b.wire([[xq, P.Y(0)], [xq, yq], [P.X(0), yq]], { c: C.analog, w: 1.3, dash: '3 4' });
    b.mark(xq, yq, { r: 6 });
    b.text(xq + 10, yq - 10, 'Q: ' + r2(EX.VCE) + ' V, ' + r2(EX.IE * 1e3) + ' mA', { a: 'l', sz: 13, halo: 1 });
    const ya = P.Y(0) + 38;
    b.arrow(xq + 2, ya, P.X(EX.vceoff), ya, { c: C.analog, w: 2, head: 8 });
    b.arrow(xq - 2, ya, P.X(0), ya, { c: C.analog, w: 2, head: 8 });
    b.line(xq, ya - 6, xq, ya + 6, { c: C.analog, w: 2 });
    b.text(xq + 8, ya + 18, '+' + r2(EX.up) + ' V to cutoff', { a: 'l', sz: 12, c: C.analog });
    b.text(P.X(0), ya + 18, '−' + r2(EX.VCE) + ' V to saturation', { a: 'l', sz: 12, c: C.analog });
    // output waveforms
    const Q = b.axes({ x: 486, y: 62, w: 250, h: 204 }, { x0: 0, x1: 2, y0: -6, y1: 5, yt: [-4, -2, 2, 4], yl: 'v_{out}, V' });
    b.line(Q.X(0), Q.Y(EX.up), Q.X(2), Q.Y(EX.up), { c: C.bad, w: 1.4, dash: '5 4' });
    b.line(Q.X(0), Q.Y(-EX.VCE), Q.X(2), Q.Y(-EX.VCE), { c: C.bad, w: 1.4, dash: '5 4' });
    b.curve((t) => -4.4 * Math.sin(TAU * t), Q, 0, 2, { c: C.muted, w: 1.4, dash: '3 4' });
    b.curve((t) => Math.min(EX.up, -4.4 * Math.sin(TAU * t)), Q, 0, 2, { c: C.analog, w: 2.6, n: 400 });
    b.curve((t) => -EX.up * Math.sin(TAU * t), Q, 0, 2, { c: C.good, w: 2.4 });
    b.text(Q.X(1.25), Q.Y(EX.up) - 7, 'cutoff: +' + r2(EX.up) + ' V', { sz: 12, c: C.bad, halo: 1 });
    b.text(Q.X(2), Q.Y(-EX.VCE) + 16, 'saturation: −' + r2(EX.VCE) + ' V', { a: 'r', sz: 12, c: C.bad });
    b.line(452, 300, 476, 300, { c: C.good, w: 2.4 });
    b.text(482, 304, '6.3 V peak to peak: just clean', { a: 'l', sz: 12 });
    b.line(452, 320, 476, 320, { c: C.analog, w: 2.6 });
    b.text(482, 324, 'driven harder: the top is cut flat', { a: 'l', sz: 12 });
    return b.svg();
  }

  /* -------------------------------------------------------------- lesson */
  EL.lesson({
    id: 'common-emitter-amp',
    subcategory: 'amplifiers',
    title: 'The common-emitter amplifier',
    summary: 'How a biased transistor turns a small AC input into a larger, inverted output: the AC equivalent circuit, r′e, voltage gain, input and output impedance, loading and clipping.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Explain how a small AC signal rides on the DC bias of a common-emitter stage, and the job of the coupling and bypass capacitors',
      "Calculate $r'_e$ from the emitter current and the voltage gain of a bypassed and a swamped stage",
      'Find the input and output impedance of a stage and the effect of a source resistance or a load',
      'Draw the AC load line and work out the largest undistorted output swing',
    ],
    references: [
      { book: 'grob', where: 'Chapter 29, sections 29-1 AC Resistance of a Diode to 29-5 Calculating the Input and Output Impedances in a CE Amplifier; Chapter 31, section 31-2 Class A Amplifiers (ac load line)' },
      { book: 'floyd', where: 'Chapter 17, section 17-2 BJT Class A Amplifiers (the common-emitter amplifier, coupling and bypass capacitors)' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.3.2 Bipolar Transistors: the common-emitter amplifier)' },
    ],
    tags: ['common emitter', 'small signal', 'voltage gain', "r'e", 'bypass capacitor', 'swamping', 'input impedance', 'ac load line', 'clipping'],
    blocks: [
      {
        type: 'text',
        md:
          'A microphone gives a few millivolts; a loudspeaker needs volts. Somewhere in between, a transistor has to make the signal bigger — it has to **amplify**. An [[amplifier]] does not create energy: it uses a small signal to *control* a much larger flow of energy from the DC supply, the way a small turn of a faucet handle controls a big flow of water.\n\n' +
          'In ' + A.lessonLink('bjt-biasing', 'transistor biasing') + ' you set up a transistor with DC voltages so that it sits quietly at its ' + gl('Q-point') + ', in the middle of the [[active region]]. This lesson adds the signal. The idea is simple: the input wiggles the base voltage a little, the collector current follows, and the collector resistor turns that changing current into a large changing voltage.',
      },
      { type: 'text', md: '## A small signal riding on the bias' },
      { type: 'figure', svg: ceSvg(), caption: 'The common-emitter amplifier. $R_1$ and $R_2$ bias the base, $R_E$ stabilizes the Q-point and $C_E$ bypasses it for AC. $C_1$ and $C_2$ couple the signal in and out without disturbing the DC voltages.' },
      {
        type: 'text',
        md:
          'The [[common-emitter amplifier]] gets its name because the emitter is **common** to the input and the output: the signal goes in at the base and comes out at the collector, and as far as AC is concerned the emitter is tied to ground.\n\n' +
          'Every voltage in the circuit is a DC value with a small AC wiggle on top. Engineers keep them apart with a naming rule: capital letters with capital subscripts ($V_{CE}$, $I_C$) for DC, small letters with small subscripts ($v_{ce}$, $i_c$) for the AC part alone, and small letters with capital subscripts ($v_{CE}$) for the total. So $v_{CE} = V_{CE} + v_{ce}$.',
      },
      { type: 'figure', svg: namingSvg(), caption: 'The three names on one waveform. A meter on its DC range reads $V_{CE}$, the same meter on AC reads only $v_{ce}$ (as an RMS value), and a scope shows the total, $v_{CE}$.' },
      {
        type: 'text',
        md:
          'Three capacitors make the trick work. Each one is chosen so that its reactance is tiny at the signal frequency — a short circuit to AC — while it remains an open circuit to DC:\n\n' +
          '- The input [[coupling capacitor]] $C_1$ lets the signal reach the base without the source upsetting the base bias.\n' +
          '- The output coupling capacitor $C_2$ passes the amplified signal to the load but blocks the collector’s DC voltage.\n' +
          '- The emitter [[bypass capacitor]] $C_E$ shorts $R_E$ for AC, so the emitter stays at a fixed voltage while the signal flows. $R_E$ still does its DC job of stabilizing the bias.',
      },
      {
        type: 'sim',
        id: 'small-signal-inside',
        caption: 'Watch the operating point slide along the **AC load line** as the base current swings around $I_{BQ}$. A ±12 µA input becomes a ±1.2 mA collector swing and a few volts of $v_{CE}$ — moving the *opposite* way. Then move the Q-point toward either end and push the input until the output clips.',
      },
      { type: 'text', md: "## The emitter's AC resistance $r'_e$" },
      {
        type: 'text',
        md:
          'The base–emitter junction is a forward-biased diode, and the signal drives it directly. A diode does not have a fixed resistance: its current grows exponentially with voltage, so a small *change* in voltage gives a change in current that depends on how much current is already flowing. That ratio — a small voltage change divided by the current change it causes — is the junction’s [[AC emitter resistance]], written $r\'_e$.\n\n' +
          'At room temperature it comes out to a delightfully simple rule:',
      },
      {
        type: 'formula',
        tex: "r'_e = \\frac{25\\text{ mV}}{I_E}",
        caption: 'AC resistance of the base–emitter junction',
        where: [
          ["r'_e", 'AC emitter resistance (Ω), read “r-prime-e”'],
          ['25\\text{ mV}', 'the thermal voltage $kT/q$ at about 25 °C (some books use 26 mV)'],
          ['I_E', 'DC emitter current at the Q-point (A)'],
        ],
      },
      {
        type: 'text',
        md: "At $I_E$ = 1 mA, $r'_e$ = 25 Ω; at 2.5 mA it is 10 Ω. It is small, and it depends only on the bias current — not on which transistor you use. That is why the first step in any amplifier calculation is the DC analysis: you cannot know $r'_e$ until you know $I_E$.",
      },
      { type: 'figure', svg: reSvg(), caption: "The junction’s curve gets steeper as the current rises, and $r'_e$ is that slope turned upside down. The curve also bends within a few millivolts of the Q-point: a large signal meets a different $r'_e$ on each half-cycle, which is where the distortion later in this lesson comes from." },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: "A transistor is biased at $I_E$ = 2 mA. What is its AC emitter resistance $r'_e$?",
          answer: 12.5,
          calc: '25e-3/2e-3',
          unit: 'Ω',
          explain: "$r'_e = 25\\text{ mV} / 2\\text{ mA} = 12.5$ Ω.",
        },
      },
      { type: 'text', md: '## The AC equivalent circuit' },
      {
        type: 'text',
        md:
          'To find what happens to the signal alone, redraw the circuit as the signal sees it:\n\n' +
          '1. **Short every coupling and bypass capacitor** — at the signal frequency their reactance is negligible.\n' +
          '2. **Short the DC supply to ground.** An ideal supply holds its voltage fixed, so it has no AC voltage on it: $+V_{CC}$ is an AC ground.\n\n' +
          'Now $R_1$ and $R_2$ both run from the base to ground, so they appear **in parallel**. $R_C$ runs from the collector to (AC) ground, and so does the load $R_L$ through $C_2$ — they too are in parallel. Their combination is the **AC collector resistance** $r_c = R_C \\parallel R_L$. The bypassed emitter is grounded.',
      },
      { type: 'figure', svg: eqSvg(), caption: "The same stage seen twice. DC sees only the bias resistors. The signal sees $R_1$ and $R_2$ side by side at the base, $R_C$ and $R_L$ side by side at the collector, and the transistor as $r'_e$ between base and emitter plus a current source $i_c \\approx i_e$ at the collector. The whole input voltage appears across $r'_e$." },
      { type: 'text', md: '## Voltage gain' },
      {
        type: 'text',
        md:
          'With the emitter at AC ground, the input voltage sits straight across $r\'_e$, so the emitter current changes by $i_e = v_{in}/r\'_e$. Almost all of it reaches the collector ($i_c \\approx i_e$) and flows through $r_c$, producing $v_{out} = -i_c r_c$. Divide one by the other and the transistor’s own properties drop out — only two resistances remain:',
      },
      {
        type: 'formula',
        tex: "A_v = \\frac{v_{out}}{v_{in}} = -\\frac{r_c}{r'_e} \\qquad r_c = R_C \\parallel R_L",
        caption: '[[Voltage gain]] of a common-emitter stage with the emitter fully bypassed',
        where: [
          ['A_v', 'voltage gain (no unit); the minus sign means the output is inverted'],
          ['r_c', 'AC collector resistance: $R_C$ in parallel with the load (just $R_C$ with no load) (Ω)'],
          ["r'_e", 'AC emitter resistance, 25 mV / $I_E$ (Ω)'],
        ],
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Why the output is upside down',
        md: 'When the input goes positive, more collector current flows, more voltage is dropped across $R_C$, and the collector voltage **falls**. The output is a magnified copy of the input turned upside down — a 180° [[phase inversion]]. That is what the minus sign in $A_v$ records.',
      },
      { type: 'figure', svg: inversionSvg(), caption: 'Follow one dashed line down: at the moment the input peaks, the collector current peaks and the output is at its lowest. The output is the input magnified $r_c/r\'_e$ times and turned upside down.' },
      {
        type: 'example',
        title: 'A complete common-emitter stage',
        figure: { svg: exampleSvg(), caption: 'The stage as given. In part (a) the 10 kΩ load is disconnected.' },
        problem: 'A stage like the figure has $V_{CC}$ = 10 V, $R_1$ = 33 kΩ, $R_2$ = 6.8 kΩ, $R_C$ = 2.7 kΩ, $R_E$ = 680 Ω (bypassed) and β = 150. Find $I_E$, $r\'_e$ and the voltage gain (a) with no load and (b) with a 10 kΩ load.',
        steps: [
          'DC first. The divider gives $V_B \\approx 10 \\times \\frac{6.8}{33 + 6.8} = 1.71$ V (the base current is small enough to ignore here), so $V_E = 1.71 - 0.7 = 1.01$ V and $I_E = 1.01\\text{ V}/680\\text{ Ω} = 1.48$ mA.',
          "$r'_e = 25\\text{ mV}/1.48\\text{ mA} = 16.9$ Ω.",
          'The collector sits at $V_C = 10 - 1.48\\text{ mA} \\times 2.7\\text{ kΩ} = 6.0$ V, so $V_{CE} = 6.0 - 1.01 \\approx 5.0$ V: comfortably in the active region.',
          "(a) No load: $r_c = R_C = 2.7$ kΩ, so $A_v = -2700/16.9 = -160$.",
          '(b) With $R_L$ = 10 kΩ: $r_c = 2.7\\text{ k} \\parallel 10\\text{ k} = 2.13$ kΩ, so $A_v = -2130/16.9 = -126$.',
        ],
        answer: "$I_E$ ≈ 1.48 mA, $r'_e$ ≈ 16.9 Ω; gain −160 unloaded and −126 with the 10 kΩ load",
        solved: { svg: exampleSolvedSvg(), caption: 'The DC results set $r\'_e$; the collector load then sets the gain. Connecting the 10 kΩ load costs about a fifth of the output.' },
      },
      { type: 'text', md: '## Swamping: trading gain for stability' },
      {
        type: 'text',
        md:
          'A gain of 160 sounds wonderful, but it rests on $r\'_e$, and $r\'_e$ is not a reliable number. It shifts with temperature and with the bias current — and, worse, it changes *during* the signal: on the positive peak $I_E$ is larger and $r\'_e$ smaller, so the gain is higher on one half-cycle than on the other. Large inputs come out distorted. Try it on the bench below with the bypass capacitor in place and 20 mV in.\n\n' +
          'The cure is to leave a little emitter resistance **unbypassed**: split $R_E$ into $R_{E1}$, which stays in the AC path, and $R_{E2}$, which $C_E$ bypasses. $R_{E1}$ is a [[swamping resistor]]. Once it is several times larger than $r\'_e$, it “swamps” it and sets the gain on its own:',
      },
      {
        type: 'formula',
        tex: "A_v = -\\frac{r_c}{r'_e + R_{E1}} \\approx -\\frac{r_c}{R_{E1}}",
        caption: 'Gain of a swamped (partly bypassed) common-emitter stage',
        where: [
          ['R_{E1}', 'unbypassed part of the emitter resistance (Ω); with no bypass capacitor at all, the whole of $R_E$'],
          ['r_c', '$R_C \\parallel R_L$ (Ω)'],
        ],
      },
      { type: 'figure', svg: swampSvg(), caption: "The example stage with its 10 kΩ load ($r_c$ = 2.13 kΩ, $r'_e$ = 16.9 Ω) and three emitter circuits. The total emitter resistance is 680 Ω each time, so the Q-point never moves: only the part the capacitor leaves in the signal path, drawn in blue, changes the gain." },
      {
        type: 'compare',
        items: [
          { title: 'Fully bypassed', md: "- Gain $r_c/r'_e$: high (often 100–300)\n- Changes with temperature and from part to part\n- Distorts as soon as the input is more than a few millivolts\n- Low input impedance ($\\beta r'_e$ at the base)" },
          { title: 'Swamped with $R_{E1}$', md: "- Gain $\\approx r_c/R_{E1}$: lower (typically 5–20)\n- Set by two resistors, so stable and predictable\n- Handles inputs of hundreds of millivolts cleanly\n- Much higher input impedance, $\\beta(r'_e + R_{E1})$" },
        ],
      },
      {
        type: 'sim',
        id: 'ce-amplifier',
        caption: 'A real-looking bench: generator, voltmeter readouts and a two-channel scope. Measure the gain as $V_{out(pp)}/V_{in(pp)}$ with $C_E$ in, then remove it, then add a swamping resistor, and compare each with the formulas. Switch CH2 to DC coupling to see the output riding on the collector’s DC voltage.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: "A stage has $r_c$ = 3.3 kΩ and $r'_e$ = 20 Ω. A 180 Ω swamping resistor is added (the rest of $R_E$ stays bypassed). What happens to the voltage gain?",
          choices: ['It stays at about 165', 'It falls from about 165 to about 16.5', 'It falls only a little, from about 165 to about 147', 'It rises, because the emitter resistance is larger'],
          answer: 1,
          explain: "Before: $3300/20 = 165$. After: $3300/(20 + 180) = 16.5$. Ten times less gain — but now the gain depends mostly on two resistors, so it hardly changes when $r'_e$ does. (The shortcut $r_c/R_{E1} = 3300/180 = 18.3$ is about 10 % high here, because $r'_e$ is not yet negligible beside 180 Ω; keep $r'_e$ in the sum unless $R_{E1}$ is at least ten times larger.)",
        },
      },
      { type: 'text', md: '## Input impedance, source resistance and loading' },
      {
        type: 'text',
        md:
          'A signal source must push current into the amplifier, so it sees a resistance — the stage’s [[input impedance]]. Looking into the base, the AC emitter resistance appears **β times larger**, because only $1/\\beta$ of the emitter current comes from the base. The divider resistors are in parallel with that:',
      },
      {
        type: 'formula',
        tex: "Z_{in(base)} = \\beta\\,(r'_e + R_{E1}) \\qquad Z_{in} = R_1 \\parallel R_2 \\parallel Z_{in(base)} \\qquad Z_{out} \\approx R_C",
        caption: 'Input and output impedance of a common-emitter stage',
        where: [
          ['Z_{in(base)}', 'AC resistance looking into the base (Ω); $R_{E1}$ = 0 when fully bypassed'],
          ['Z_{in}', 'input impedance of the whole stage, as the source sees it (Ω)'],
          ['Z_{out}', '[[output impedance]]: the collector resistor, since the collector behaves like a current source (Ω)'],
          ['\\beta', 'AC current gain of the transistor'],
        ],
      },
      {
        type: 'text',
        md:
          'Both impedances matter because real stages are connected to other things:\n\n' +
          '- **At the input**, the source’s own resistance $R_s$ and $Z_{in}$ form a voltage divider. Only $v_s \\cdot Z_{in}/(Z_{in} + R_s)$ actually reaches the base.\n' +
          '- **At the output**, the load appears in parallel with $R_C$ and lowers $r_c$ — the [[loading effect]] you met with dividers. When one stage drives another, the second stage’s $Z_{in}$ *is* the first stage’s load.',
      },
      {
        type: 'example',
        title: 'Input impedance and overall gain',
        figure: { svg: chainSvg(false), caption: 'Source, stage and load. Two resistances shunt the input of the stage to ground.' },
        problem: 'For the stage in the first example (β = 150, $r\'_e$ = 16.9 Ω, $R_1 \\parallel R_2$ = 5.64 kΩ, loaded gain −126), find $Z_{in}$. The stage is driven by a source with $v_s$ = 5 mV peak and $R_s$ = 1 kΩ. What output voltage appears across the 10 kΩ load?',
        steps: [
          "$Z_{in(base)} = 150 \\times 16.9 = 2.54$ kΩ.",
          '$Z_{in} = 5.64\\text{ k} \\parallel 2.54\\text{ k} = 1.75$ kΩ.',
          'The source divider: $v_{in} = 5\\text{ mV} \\times \\frac{1.75}{1.75 + 1} = 3.18$ mV reaches the base.',
          '$v_{out} = 126 \\times 3.18\\text{ mV} = 0.40$ V peak (inverted).',
          'Overall, from source to load, the gain is $0.40/0.005 = 80$ — a third of the stage gain was lost at the input.',
        ],
        answer: '$Z_{in}$ ≈ 1.75 kΩ; about 0.40 V peak at the load (overall gain ≈ 80)',
        solved: { svg: chainSvg(true), caption: 'The source resistance and $Z_{in}$ form a divider that passes only 64 % of the source voltage, so the gain from source to load is 80, not 126.' },
      },
      {
        type: 'steps',
        title: 'Analyzing a common-emitter stage',
        items: [
          { title: 'DC analysis', md: 'Open all capacitors. Find $V_B$, $V_E$, $I_E$, $V_C$ and check that $V_{CE}$ leaves the transistor in the active region.' },
          { title: "Find $r'_e$", md: "$r'_e = 25\\text{ mV}/I_E$." },
          { title: 'Draw the AC equivalent', md: 'Short the capacitors and the supply. Combine $R_1 \\parallel R_2$ and $r_c = R_C \\parallel R_L$; note which part of $R_E$ is left unbypassed.' },
          { title: 'Gain', md: "$A_v = -r_c/(r'_e + R_{E1})$." },
          { title: 'Impedances and loading', md: "$Z_{in} = R_1 \\parallel R_2 \\parallel \\beta(r'_e + R_{E1})$; scale by $Z_{in}/(Z_{in} + R_s)$ for the source. $Z_{out} \\approx R_C$." },
        ],
      },
      { type: 'text', md: '## The AC load line and clipping' },
      {
        type: 'text',
        md:
          'The ' + gl('DC load line') + ' shows the Q-points the circuit allows; its slope is set by $R_C + R_E$. The signal, though, sees a *different* resistance in the collector circuit: $r_c = R_C \\parallel R_L$, with the bypassed $R_E$ gone. So during the signal the operating point moves along a steeper line through Q — the [[AC load line]]. Its two ends are where the transistor reaches saturation and cutoff on the signal’s peaks:',
      },
      {
        type: 'formula',
        tex: 'i_{c(sat)} = I_{CQ} + \\frac{V_{CEQ}}{r_c} \\qquad v_{ce(off)} = V_{CEQ} + I_{CQ}\\, r_c',
        caption: 'End points of the AC load line',
        where: [
          ['I_{CQ}, V_{CEQ}', 'collector current and collector–emitter voltage at the Q-point'],
          ['r_c', 'AC collector resistance (Ω)'],
        ],
      },
      { type: 'figure', svg: loadLineSvg(), caption: 'Load lines for the example stage with its 10 kΩ load. The AC load line is steeper than the DC one. From Q the output can fall 4.99 V before saturation but rise only $I_{CQ} r_c$ = 3.15 V before cutoff, so the largest clean swing is ±3.15 V. Ask for more and the top of the output is cut flat first.' },
      {
        type: 'text',
        md:
          'The output can swing down by about $V_{CEQ}$ before the transistor saturates, and up by $I_{CQ} r_c$ before it cuts off. Whichever is **smaller** limits the clean output; beyond it the waveform is flattened — [[clipping]]. Twice the smaller value is the maximum peak-to-peak output, often called the MPP:',
      },
      {
        type: 'formula',
        tex: 'MPP = 2 \\times \\text{smaller of } \\left(V_{CEQ},\\; I_{CQ}\\, r_c\\right)',
        caption: 'Maximum undistorted peak-to-peak output (ignoring the few tenths of a volt of $V_{CE(sat)}$)',
        where: [['MPP', 'largest unclipped output, peak to peak (V)']],
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Reading the clipped side',
        md: 'Because the output is inverted, **cutoff** (transistor off, collector up at its highest) flattens the **top** of $v_{out}$, and **saturation** flattens the **bottom**. A Q-point exactly in the middle of the AC load line — $V_{CEQ} = I_{CQ} r_c$ — clips both sides at once and gives the biggest possible swing.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Polarized coupling capacitors',
        md: 'Coupling and bypass capacitors are often electrolytics. Fit them the right way around: the **+** lead goes to the more positive DC voltage (for $C_2$, the collector side; for $C_E$, the emitter). A reversed electrolytic leaks, heats up and can burst.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Common mistakes',
        md:
          "- **Skipping the DC analysis.** $r'_e$ comes from $I_E$; guess the bias and every AC figure after it is wrong.\n" +
          "- **Mixing up $R_E$ and $r'_e$.** $R_E$ is a real resistor of hundreds of ohms that sets the bias; $r'_e$ is the junction’s own few ohms. Only the *unbypassed* part of $R_E$ joins $r'_e$ in the gain formula.\n" +
          '- **Forgetting the load.** The gain uses $r_c = R_C \\parallel R_L$, not $R_C$ alone, as soon as anything is connected to the output.\n' +
          '- **Expecting the bypass capacitor to move the Q-point.** It changes only what the signal sees; the DC voltages stay put.\n' +
          '- **Mixing peak and peak-to-peak.** Compare like with like: a scope reads peak-to-peak, the MPP is peak-to-peak, the limits $V_{CEQ}$ and $I_{CQ} r_c$ are peak values.',
      },
      {
        type: 'reveal',
        title: 'Why not just use one enormous gain stage?',
        md: 'Practical amplifiers chain several modest stages instead. Each stage’s gain is limited by its own collector resistor and by the loading of the next stage; very high gain from one stage also means very low input impedance and lots of distortion. Two swamped stages of gain 15 give 225 with far better linearity than a single bypassed stage of gain 225. The overall gain of cascaded stages is the **product** of the loaded gains. Later, feedback (as in op-amps) is used to make the gain precise.',
      },
      { type: 'text', md: '## Build it yourself\n\nA common-emitter stage is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'ce-amplifier', height: 400 }, title: 'A common-emitter amplifier on the scope',
        caption: "These are not the values of the worked example: here $V_{CC}$ = 12 V, $R_1$ = 47 kΩ, $R_2$ = 10 kΩ, $R_C$ (R3) = 3.3 kΩ, the load (R5) is 10 kΩ and the 1 kΩ emitter resistor (R4) has **no bypass capacitor**. Hover over the transistor: about 1.3 mA and $V_{CE}$ ≈ 6.2 V, with the base at 2.0 V and the collector near 7.6 V. The gain is $r_c/(r'_e + R_E)$ = 2.48 kΩ / 1.02 kΩ ≈ 2.4: 0.2 V pp in, about 0.48 V pp out, upside down. Change R5 to 1 kΩ and the gain falls to about 0.75. Then set V1 to 2 mV and connect a 100 µF capacitor across R4: the gain jumps to about 125." },
      {
        type: 'keypoints',
        items: [
          'An amplifier uses a small AC signal to control power from the DC supply. The signal rides on the DC bias; coupling capacitors pass it in and out, and the bypass capacitor grounds the emitter for AC.',
          "$r'_e = 25\\text{ mV}/I_E$ — set by the bias current, not by the transistor type.",
          "AC equivalent: short the capacitors and the supply. Gain $A_v = -r_c/(r'_e + R_{E1})$, with $r_c = R_C \\parallel R_L$; the minus sign is the 180° phase inversion.",
          'A swamping resistor $R_{E1}$ lowers the gain but makes it stable and linear.',
          "$Z_{in} = R_1 \\parallel R_2 \\parallel \\beta(r'_e + R_{E1})$ and $Z_{out} \\approx R_C$. A source resistance and a load both reduce the overall gain.",
          'The AC load line is steeper than the DC one. Cutoff clips the top of $v_{out}$, saturation the bottom; MPP = 2 × smaller of $V_{CEQ}$ and $I_{CQ} r_c$.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: "A common-emitter stage is biased at $I_E$ = 1.25 mA with its emitter fully bypassed, and $R_C$ = 4.7 kΩ. What is the magnitude of its voltage gain with no load?",
        answer: 235,
        calc: [{ expr: '25e-3/1.25e-3', label: "$r'_e$" }, { expr: '4.7e3/Ans', label: "$|A_v| = R_C/r'_e$" }],
        tolerance: 0.02,
        explain: "$r'_e = 25\\text{ mV}/1.25\\text{ mA} = 20$ Ω, so $|A_v| = 4700/20 = 235$.",
      },
      {
        type: 'tf',
        q: 'Removing the emitter bypass capacitor from a common-emitter stage changes its DC Q-point.',
        answer: false,
        explain: 'A capacitor is an open circuit to DC, so the bias is the same with or without it. Only the AC gain changes — it drops to about $r_c/(r\'_e + R_E)$.',
      },
      {
        type: 'multi',
        q: 'Which of these **lower** the voltage gain of a bypassed common-emitter stage? Select all that apply.',
        choices: ['Connecting a smaller load resistor', 'Adding an unbypassed swamping resistor', 'Increasing the bias current $I_E$', 'Using a smaller collector resistor'],
        answer: [0, 1, 3],
        explain: "A smaller load or a smaller $R_C$ reduces $r_c$; a swamping resistor adds to $r'_e$ in the denominator. A larger $I_E$ makes $r'_e$ smaller, which **raises** the gain.",
      },
      {
        type: 'numeric',
        q: "A stage has $R_1 \\parallel R_2$ = 8 kΩ, β = 120, $r'_e$ = 15 Ω and a 100 Ω swamping resistor (the rest of $R_E$ bypassed). What is the input impedance of the stage?",
        answer: 5064,
        calc: [{ expr: '120*(15+100)', label: '$Z_{in(base)}$' }, { expr: 'par(8e3,Ans)', label: '$Z_{in}$ = 8 kΩ ∥ $Z_{in(base)}$' }],
        unit: 'Ω',
        tolerance: 0.02,
        explain: "$Z_{in(base)} = 120 \\times (15 + 100) = 13.8$ kΩ. Then $Z_{in} = 8\\text{ k} \\parallel 13.8\\text{ k} = \\frac{8 \\times 13.8}{8 + 13.8} = 5.06$ kΩ. The divider, not the transistor, now limits the input impedance.",
      },
      {
        type: 'match',
        q: 'Match each part of the common-emitter stage with its job.',
        pairs: [
          ['$C_1$', 'Passes the signal to the base without upsetting the bias'],
          ['$C_E$', 'Makes the emitter an AC ground'],
          ['$R_{E1}$', 'Swamps $r\'_e$ to stabilize the gain'],
          ['$R_1$ and $R_2$', 'Set the DC base voltage'],
        ],
        explain: 'The capacitors steer the AC signal; the resistors set the DC conditions — except $R_{E1}$, which is deliberately left in the AC path.',
      },
      {
        type: 'order',
        q: 'Put the steps for finding the loaded gain of a common-emitter stage in order.',
        items: ['Find the DC emitter current $I_E$', "Calculate $r'_e = 25\\text{ mV}/I_E$", 'Draw the AC equivalent circuit', 'Combine $R_C$ and $R_L$ into $r_c$', "Divide $r_c$ by $r'_e + R_{E1}$"],
        explain: "Everything AC depends on the DC bias, because $r'_e$ is set by $I_E$.",
      },
      {
        type: 'mcq',
        q: 'At the Q-point $V_{CEQ}$ = 6 V and $I_{CQ}$ = 2 mA, and the AC collector resistance is $r_c$ = 1.5 kΩ. What is the largest undistorted output swing, and which limit is reached first?',
        choices: ['12 V pp, saturation first', '6 V pp, cutoff first', '6 V pp, saturation first', '3 V pp, cutoff first'],
        answer: 1,
        explain: '$I_{CQ} r_c = 3$ V and $V_{CEQ} = 6$ V. The smaller, 3 V, sets the limit: MPP = 6 V pp, and the transistor reaches **cutoff** first (the top of the output flattens).',
      },
      {
        type: 'text',
        q: 'What is the name of the resistor left unbypassed in the emitter circuit to stabilize the gain and reduce distortion? (one or two words)',
        answer: ['swamping resistor', 'swamping', 'swamping resistance', 'RE1'],
        explain: "A **swamping resistor** ($R_{E1}$) is made several times larger than $r'_e$, so the gain becomes about $r_c/R_{E1}$ — independent of the transistor.",
      },
      { type: 'gen', exercise: 'amp-ce-gain' },
      { type: 'gen', exercise: 'amp-ce-loaded' },
    ],
  });
})();
