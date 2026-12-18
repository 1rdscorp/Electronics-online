/* Op-amp circuits — sim: window-comparator (interactive)
 * Two comparators watch the same input, one against an upper limit V_H and one against a lower limit V_L.
 * Two ways of combining them: op-amp comparators whose outputs are diode-ORed (output high = outside the
 * window, alarm LED on), or open-collector comparators tied together with a pull-up resistor (logic output
 * high only when both are released = inside the window; an LED from +5 V lights when either one sinks).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.oa2Kit;
  const VOC = 5; // logic supply of the open-collector version
  const VCESAT = 0.2; // output transistor of an open-collector comparator when it sinks
  const VD = 0.7; // diode drop in the diode-OR
  const VLED = 1.8; // forward drop of the red alarm LED (for the multimeter)
  const RLED = 1000; // its series resistor, Ω
  const SWEEP = 12; // seconds for one up-and-down sweep of the input
  const SPAN = 12; // seconds on the strip chart

  EL.sim('window-comparator', {
    title: 'Window comparator: in range or out of range?',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'op-amps',
    description: 'Two comparators watch the same input, one against an upper limit and one against a lower limit. Combine their outputs with diodes or with open-collector outputs and a pull-up, and an LED tells you whether the input is inside the window.',
    howto:
      '* The input (yellow) sweeps slowly up and down, or set it yourself with **Input: Knob**. Set the window with the **upper limit $V_H$** and **lower limit $V_L$** sliders.\n' +
      '* **U1** watches the upper limit and **U2** the lower one. The panel on the right shows what each comparator decides and what the combined output does.\n' +
      '* **Op-amps + diode OR:** each op-amp swings to +13.5 V when the input is out of range on its side; a diode passes that to the output, and the alarm LED lights. Inside the window both outputs sit at −13.5 V, both diodes block, and the output rests at 0 V.\n' +
      '* **Open-collector + pull-up:** each comparator output is a transistor switch to ground. The pull-up holds the shared output at +5 V only while *both* switches are open, which happens only inside the window. Either switch closing pulls the line low and lights the LED.',
    defaults: { mode: 'diode', source: 'sweep', Vin: 5, VL: 3, VH: 7 },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 760 ? 720 : Math.max(500, Math.min(560, w * 0.42))) });
      const g = c.g;
      let mode = params.mode === 'oc' ? 'oc' : 'diode';
      let source = params.source === 'knob' ? 'knob' : 'sweep';
      let Vin = Number(params.Vin);
      let VL = Number(params.VL), VH = Number(params.VH);
      let t = 0; // seconds of sweep time
      let hist = [];
      let lastNote = '';

      /* ------------------------------------------------------------ model */
      function solve() {
        const above = Vin > VH, below = Vin < VL, inside = !above && !below;
        if (mode === 'diode') {
          // U1: + = Vin, − = V_H → high when the input is above the window
          // U2: + = V_L, − = Vin → high when the input is below the window
          const u1 = above ? K.VSAT : -K.VSAT;
          const u2 = below ? K.VSAT : -K.VSAT;
          const vout = inside ? 0 : K.VSAT - VD;
          return { above, below, inside, u1, u2, d1: above, d2: below, sink1: false, sink2: false, vout, led: !inside, iLed: inside ? 0 : (vout - VLED) / RLED };
        }
        // open collector: U1: + = V_H, − = Vin → sinks when the input is above; U2: + = Vin, − = V_L → sinks when below
        const vout = inside ? VOC : VCESAT;
        return { above, below, inside, u1: above ? VCESAT : null, u2: below ? VCESAT : null, d1: false, d2: false, sink1: above, sink2: below, vout, led: !inside, iLed: inside ? 0 : (VOC - VLED - vout) / RLED };
      }
      const tri = (u) => {
        const p = ((u % 1) + 1) % 1;
        return p < 0.5 ? -1 + 4 * p : 3 - 4 * p;
      };

      /* ------------------------------------------------------------ layout */
      function layout() {
        const W = c.W, H = c.H;
        if (W >= 760) {
          const th = Math.round(H * 0.62);
          const sw = Math.round(W * 0.58);
          return { fs: 13, sch: { x: 6, y: 6, w: sw - 10, h: th - 6 }, ind: { x: sw, y: 6, w: W - sw - 6, h: th - 6 }, st: { x: 6, y: th + 6, w: W - 12, h: H - th - 12 } };
        }
        const sh = 320, ih = 180;
        return { fs: W < 420 ? 11.5 : 12, sch: { x: 4, y: 4, w: W - 8, h: sh - 6 }, ind: { x: 4, y: sh + 2, w: W - 8, h: ih - 6 }, st: { x: 4, y: sh + ih, w: W - 8, h: H - sh - ih - 4 } };
      }

      /* ------------------------------------------------------------ schematic */
      function drawSchematic(T, b, fs, s) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: mode === 'diode' ? 'WINDOW COMPARATOR — DIODE OR' : 'WINDOW COMPARATOR — OPEN COLLECTOR' });
        const narrow = b.w < 470;
        const tw = Math.min(80, b.w * 0.16), th = tw * 0.95;
        const ox = b.x + b.w * (narrow ? 0.34 : 0.33);
        const oy1 = b.y + b.h * 0.3, oy2 = b.y + b.h * 0.7;
        const yc = (oy1 + oy2) / 2;
        const yG = b.y + b.h - 18;
        const oc = mode === 'oc';
        const p1 = D.opamp(g, ox, oy1, { w: tw, h: th, flip: oc, vcc: oc ? [5, 0] : 15, label: 'U1' });
        const p2 = D.opamp(g, ox, oy2, { w: tw, h: th, flip: oc, vcc: oc ? [5, 0] : 15, label: 'U2' });
        [p1, p2].forEach((p) => {
          D.meterWire(g, [p.vPos, [p.vPos[0], p.vPos[1] + 2]], { v: oc ? VOC : K.VCC });
          D.meterWire(g, [p.vNeg, [p.vNeg[0], p.vNeg[1] - 2]], { v: oc ? 0 : -K.VCC });
        });
        // pins: the input goes to the inner pins, the limits to the outer ones
        const yIn1 = oy1 + th / 4, yRef1 = oy1 - th / 4;
        const yIn2 = oy2 - th / 4, yRef2 = oy2 + th / 4;

        // input source and bus
        const xs = b.x + (narrow ? 26 : 38);
        const xbus = ox - (narrow ? 20 : 28);
        const ySrc = Math.min(yG - 34, yc + 40);
        D.wire(g, [[xs, ySrc - 15], [xs, yc], [xbus, yc]], { v: Vin });
        D.wire(g, [[xbus, yIn1], [xbus, yIn2]]);
        D.wire(g, [[xbus, yIn1], [ox, yIn1]]);
        D.wire(g, [[xbus, yIn2], [ox, yIn2]]);
        D.dot(g, xbus, yc, 3.2);
        // source symbol: a circle with a triangle wave (sweep) or an arrow through it (knob)
        g.save();
        g.strokeStyle = T.ink;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(xs, ySrc, 15, 0, Math.PI * 2);
        g.stroke();
        g.beginPath();
        if (source === 'sweep') {
          g.moveTo(xs - 9, ySrc + 4); g.lineTo(xs - 4.5, ySrc - 5); g.lineTo(xs + 1, ySrc + 5); g.lineTo(xs + 5.5, ySrc - 5); g.lineTo(xs + 9, ySrc + 2);
        } else {
          g.moveTo(xs - 7, ySrc); g.lineTo(xs + 7, ySrc); g.moveTo(xs, ySrc - 7); g.lineTo(xs, ySrc + 7);
        }
        g.stroke();
        g.restore();
        if (source === 'knob') D.arrow(g, xs - 14, ySrc + 14, xs + 16, ySrc - 16, { color: T.muted, width: 1.5, head: 6 });
        D.wire(g, [[xs, ySrc + 15], [xs, yG - 8]]);
        D.ground(g, xs, yG);
        D.label(g, 'V_{in}', xs + 20, ySrc - 4, { size: fs - 0.5, bold: true, color: T.ink });
        D.label(g, K.volts(Vin), xs + 20, ySrc + 11, { size: fs - 2.5, mono: true, color: T.muted });

        // the two limits, as terminals fed from a divider
        const xt = ox - (narrow ? 50 : 70);
        D.wire(g, [[xt + 4, yRef1], [ox, yRef1]], { v: VH });
        D.wire(g, [[xt + 4, yRef2], [ox, yRef2]], { v: VL });
        K.terminal(g, xt, yRef1, T.warn);
        K.terminal(g, xt, yRef2, T.field);
        D.label(g, 'V_H', xt - 8, yRef1 - 7, { align: 'right', size: fs - 1, bold: true, color: T.warn });
        D.label(g, K.num(VH, 2) + ' V', xt - 8, yRef1 + 8, { align: 'right', size: fs - 3, mono: true, color: T.warn });
        D.label(g, 'V_L', xt - 8, yRef2 - 7, { align: 'right', size: fs - 1, bold: true, color: T.field });
        D.label(g, K.num(VL, 2) + ' V', xt - 8, yRef2 + 8, { align: 'right', size: fs - 3, mono: true, color: T.field });

        const xo = p1.out[0];
        const xOutT = b.x + b.w - 14;
        if (!oc) {
          // diode OR
          const xn = xo + (narrow ? 52 : 70);
          const dl = 22;
          [[p1.out[1], s.d1, s.u1], [p2.out[1], s.d2, s.u2]].forEach(([yy, on, v]) => {
            const xa = xo + 8, xk = xn - 8;
            D.wire(g, [[xo, yy], [xa, yy]], { v });
            // a conducting diode carries the LED branch's current
            D.diode(g, xa, yy, xk, yy, { len: dl, on, onColor: T.bad, color: on ? T.bad : T.wire, v: v - s.vout, i: on ? s.iLed : 0 });
            D.wire(g, [[xk, yy], [xn, yy]], { v: s.vout });
            D.label(g, K.volts(v, 1), xo + 4, yy + 15, { size: fs - 3.5, mono: true, color: v > 0 ? T.bad : T.muted });
          });
          D.label(g, 'D_1', (xo + xn) / 2 + 2, p1.out[1] - 21, { align: 'center', size: fs - 3, bold: true, color: T.muted });
          D.label(g, 'D_2', (xo + xn) / 2 + 2, p2.out[1] - 21, { align: 'center', size: fs - 3, bold: true, color: T.muted });
          D.wire(g, [[xn, p1.out[1]], [xn, p2.out[1]]]);
          D.wire(g, [[xn, yc], [xOutT - 4, yc]], { v: s.vout });
          D.dot(g, xn, yc, 3.2);
          // the LED and its resistor carry no current inside the window; in the alarm the LED drops V_LED and the resistor takes the rest
          // LED with its series resistor from the output to ground (also the load that pulls the output to 0 V)
          const xL = xn + (xOutT - xn) * 0.45;
          D.dot(g, xL, yc, 3.2);
          const yR1 = yc + 10, yR2 = yc + 42;
          D.wire(g, [[xL, yc], [xL, yR1]]);
          D.resistor(g, xL, yR1, xL, yR2, { len: 28, color: T.analog, ohms: RLED, v: s.iLed * RLED, i: s.iLed });
          D.label(g, '1 kΩ', xL + 11, (yR1 + yR2) / 2, { size: fs - 3, mono: true, color: T.analog });
          const yD1 = yR2 + 6, yD2 = Math.min(yG - 12, yR2 + 36);
          D.wire(g, [[xL, yR2], [xL, yD1]]);
          D.diode(g, xL, yD1, xL, yD2, { len: 24, led: true, on: s.led, onColor: T.bad, color: s.led ? T.bad : T.wire, v: s.led ? VLED : 0, i: s.iLed });
          D.wire(g, [[xL, yD2], [xL, yG - 8]]);
          D.ground(g, xL, yG);
          D.label(g, s.led ? 'ALARM' : 'off', xL - 16, (yD1 + yD2) / 2 + 2, { align: 'right', size: fs - 3, bold: true, color: s.led ? T.bad : T.muted });
        } else {
          // open-collector outputs: each is a transistor switch to ground inside the comparator
          const xsw = xo + (narrow ? 14 : 18);
          const xn = xo + (narrow ? 50 : 66);
          [[p1.out[1], s.sink1], [p2.out[1], s.sink2]].forEach(([yy, on]) => {
            D.wire(g, [[xo, yy], [xn, yy]], { v: s.vout });
            D.dot(g, xsw, yy, 3);
            // a sinking switch carries R_p's current and the LED's
            D.switch(g, xsw, yy + 6, xsw, yy + 30, { closed: on, len: 22, color: on ? T.bad : T.muted, v: s.vout, i: on ? (VOC - s.vout) / 10000 + s.iLed : 0 });
            D.wire(g, [[xsw, yy], [xsw, yy + 6]]);
            D.ground(g, xsw, yy + 36, { color: on ? T.bad : T.muted });
            D.label(g, on ? 'sinks' : 'open', xsw + 15, yy + 33, { size: fs - 3.5, bold: true, color: on ? T.bad : T.muted });
          });
          // the dashed box marks the switches as part of the comparator package
          g.save();
          g.strokeStyle = K.alpha(T.muted, 0.6);
          g.setLineDash([4, 4]);
          g.lineWidth = 1;
          g.strokeRect(ox - 4, oy1 - th / 2 - 22, xsw - ox + 30, oy2 + th / 2 + 26 - (oy1 - th / 2 - 22));
          g.restore();
          D.wire(g, [[xn, p1.out[1]], [xn, p2.out[1]]]);
          D.wire(g, [[xn, yc], [xOutT - 4, yc]]);
          D.dot(g, xn, yc, 3.2);
          // pull-up to +5 V and the LED from +5 V
          const yRail = b.y + 30;
          const xL = xn + (xOutT - xn) * 0.5;
          D.wire(g, [[xn, yRail], [xL + 16, yRail]], { color: T.pos, v: VOC });
          D.meterPin(g, xL + 16, yRail, { i: (VOC - s.vout) / 10000 + s.iLed }); // the +5 V rail supplies R_p and the LED
          D.label(g, '+5 V', xL + 20, yRail, { size: fs - 2.5, mono: true, bold: true, color: T.pos });
          const ypa = yRail + 8, ypb = Math.min(p1.out[1] - 10, yRail + 50);
          D.wire(g, [[xn, yRail], [xn, ypa]]);
          D.resistor(g, xn, ypa, xn, ypb, { len: Math.min(30, ypb - ypa - 4), color: T.analog, ohms: 10000, v: VOC - s.vout, i: (VOC - s.vout) / 10000 });
          D.wire(g, [[xn, ypb], [xn, p1.out[1]]]);
          D.label(g, 'R_p', xn + 12, (ypa + ypb) / 2 - 7, { size: fs - 2.5, bold: true, color: T.analog });
          D.label(g, '10 kΩ', xn + 12, (ypa + ypb) / 2 + 8, { size: fs - 3.5, mono: true, color: T.analog });
          D.dot(g, xn, p1.out[1], 3);
          // LED branch: +5 V → LED → 1 kΩ → output line
          const yA = yRail + 8, yB = yRail + 34, yC = yB + 8, yE = Math.min(yc - 6, yC + 34);
          D.wire(g, [[xL, yRail], [xL, yA]]);
          // no current inside the window; in the alarm the LED drops V_LED and the resistor takes the rest
          D.diode(g, xL, yA, xL, yB, { len: 22, led: true, on: s.led, onColor: T.bad, color: s.led ? T.bad : T.wire, v: s.led ? VLED : 0, i: s.iLed });
          D.wire(g, [[xL, yB], [xL, yC]]);
          D.resistor(g, xL, yC, xL, yE, { len: Math.min(26, yE - yC - 2), color: T.analog, ohms: RLED, v: s.iLed * RLED, i: s.iLed });
          D.wire(g, [[xL, yE], [xL, yc]]);
          D.dot(g, xL, yc, 3);
          D.label(g, s.led ? 'ALARM' : 'off', xL + 26, (yA + yB) / 2 + 2, { size: fs - 3, bold: true, color: s.led ? T.bad : T.muted });
          D.label(g, '1 kΩ', xL + 12, (yC + yE) / 2, { size: fs - 3.5, mono: true, color: T.analog });
        }
        K.terminal(g, xOutT, yc, T.accent);
        D.label(g, oc ? 'logic out' : 'V_{out}', xOutT, yc - 16, { align: 'right', size: fs - 1, bold: true });
        D.label(g, K.volts(s.vout, 1), xOutT, yc + 16, { align: 'right', size: fs - 2, mono: true, bold: true, color: s.vout > 1 ? (oc ? T.good : T.bad) : T.muted });
      }

      /* ------------------------------------------------------------ indicator */
      function drawIndicator(T, b, fs, s) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'THE INPUT AGAINST THE WINDOW' });
        const narrow = b.w < 470;
        // vertical scale 0..10 V
        const sx = b.x + (narrow ? 44 : 54), sw = 22;
        const yT = b.y + 34, yB = b.y + b.h - 16;
        const Y = (v) => yB - (K.clamp(v, -0.5, 10.5) / 10) * (yB - yT);
        g.save();
        g.fillStyle = K.alpha(T.bad, 0.12);
        g.fillRect(sx, yT, sw, Y(VH) - yT);
        g.fillRect(sx, Y(VL), sw, yB - Y(VL));
        g.fillStyle = K.alpha(T.good, 0.25);
        g.fillRect(sx, Y(VH), sw, Y(VL) - Y(VH));
        g.strokeStyle = T.line;
        g.lineWidth = 1;
        g.strokeRect(sx, yT, sw, yB - yT);
        g.restore();
        for (let v = 0; v <= 10; v += 2) {
          D.wire(g, [[sx - 4, Y(v)], [sx, Y(v)]], { color: T.muted, width: 1 });
          D.label(g, String(v), sx - 7, Y(v), { align: 'right', size: fs - 3.5, mono: true, color: T.muted });
        }
        D.wire(g, [[sx - 2, Y(VH)], [sx + sw + 2, Y(VH)]], { color: T.warn, width: 2 });
        D.wire(g, [[sx - 2, Y(VL)], [sx + sw + 2, Y(VL)]], { color: T.field, width: 2 });
        // input pointer
        const yv = Y(Vin);
        const col = s.inside ? T.good : T.bad;
        g.save();
        g.fillStyle = T.trace1;
        g.strokeStyle = T.dark ? T.trace1 : '#a88600';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(sx + sw + 2, yv);
        g.lineTo(sx + sw + 12, yv - 6);
        g.lineTo(sx + sw + 12, yv + 6);
        g.closePath();
        g.fill();
        g.stroke();
        g.restore();
        D.wire(g, [[sx, yv], [sx + sw, yv]], { color: T.dark ? T.trace1 : '#a88600', width: 2.5 });
        // status lines
        const tx = sx + sw + 22;
        const rows = [];
        if (mode === 'diode') {
          rows.push(['U1: V_{in} > V_H ?', s.above ? 'yes → +13.5 V, D_1 conducts' : 'no → −13.5 V, D_1 blocks', s.above ? T.bad : T.muted]);
          rows.push(['U2: V_{in} < V_L ?', s.below ? 'yes → +13.5 V, D_2 conducts' : 'no → −13.5 V, D_2 blocks', s.below ? T.bad : T.muted]);
          rows.push(['Output', s.inside ? '0 V (pulled down by the LED branch)' : K.volts(s.vout, 1) + ' (one diode passes it)', s.inside ? T.muted : T.bad]);
        } else {
          rows.push(['U1: V_{in} > V_H ?', s.above ? 'yes → switch closes, line pulled low' : 'no → switch open', s.above ? T.bad : T.muted]);
          rows.push(['U2: V_{in} < V_L ?', s.below ? 'yes → switch closes, line pulled low' : 'no → switch open', s.below ? T.bad : T.muted]);
          rows.push(['Logic out', s.inside ? '+5 V: both open, R_p pulls it high' : '≈ 0.2 V: one switch is enough', s.inside ? T.good : T.bad]);
        }
        const rowH = narrow ? 30 : 34;
        let y = yT + 6;
        const maxW = b.x + b.w - tx - 10;
        rows.forEach(([a, bb, cc]) => {
          K.fit(g, a, tx, y, maxW, { size: fs - 1.5, bold: true, color: T.ink });
          K.fit(g, bb, tx, y + 14, maxW, { size: fs - 2.5, mono: true, color: cc });
          y += rowH;
        });
        // verdict with the LED
        const ly = Math.min(yB - 12, y + 18);
        D.led(g, tx + 10, ly, 9, s.led, T.bad);
        K.fit(g, s.inside ? 'IN RANGE (' + K.num(VL, 2) + ' V … ' + K.num(VH, 2) + ' V)' : s.above ? 'TOO HIGH — alarm on' : 'TOO LOW — alarm on', tx + 28, ly, maxW - 30, { size: fs - 0.5, bold: true, color: col });
      }

      /* ------------------------------------------------------------ strip chart */
      function drawStrip(T, r0, fs) {
        const r = { x: r0.x, y: r0.y + 18, w: r0.w, h: r0.h - 18 };
        const oc = mode === 'oc';
        const vdOut = oc ? 2.5 : 5;
        D.label(g, 'STRIP CHART — last ' + SPAN + ' s · CH1 V_{in} 2.5 V/div · CH2 ' + (oc ? 'logic out' : 'V_{out}') + ' ' + vdOut + ' V/div (bottom)', r.x, r0.y + 8, { size: fs - 2.5, bold: true, color: T.muted });
        const pts = (k) => hist.map((h) => [(h[0] - (t - SPAN)) / SPAN, h[k]]);
        K.scope(g, r, {
          divX: 12,
          divY: 8,
          bands: [{ v1: VL, v2: VH, vdiv: 2.5, offsetDiv: -0.5, color: K.alpha(T.good, T.dark ? 0.16 : 0.12) }],
          hLines: [
            { v: VH, vdiv: 2.5, offsetDiv: -0.5, color: T.warn, label: 'V_H' },
            { v: VL, vdiv: 2.5, offsetDiv: -0.5, color: T.field, label: 'V_L' },
          ],
          traces: [
            { pts: pts(1), vdiv: 2.5, offsetDiv: -0.5, color: T.trace1, width: 2, label: 'CH1 IN' },
            { pts: pts(2), vdiv: vdOut, offsetDiv: -3.6, color: T.trace2, width: 2.2, label: 'CH2 OUT' },
          ],
        });
      }

      function narrate(s) {
        let m;
        if (mode === 'diode') {
          if (s.inside) m = 'Inside the window: U1 sees $V_{in}$ below $V_H$ and U2 sees it above $V_L$, so both outputs sit at −13.5 V. Both diodes are reverse-biased and the LED branch holds the output at 0 V.';
          else m = (s.above ? 'Above the window: U1’s + input is higher than its − input, so U1 swings to +13.5 V' : 'Below the window: U2’s + input ($V_L$) is higher than its − input, so U2 swings to +13.5 V') + '. That diode conducts, the output rises to about ' + K.volts(K.VSAT - VD, 1) + ' and the alarm LED lights. The other diode blocks, so the low op-amp cannot pull the output down.';
        } else if (s.inside) m = 'Inside the window: neither open-collector output is switched on, so nothing pulls the shared line down. $R_p$ lifts it to +5 V, a clean logic high. This joining of outputs is called a **wired-AND**: the line is high only if every output agrees.';
        else m = (s.above ? 'Above the window: U1’s output transistor turns on' : 'Below the window: U2’s output transistor turns on') + ' and pulls the shared line to about 0.2 V. The LED, fed from +5 V, now has a path to ground and lights. One closed switch is enough; the open one does not fight it.';
        if (m !== lastNote) {
          lastNote = m;
          ctx.note(m);
        }
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout();
        const s = solve();
        drawSchematic(T, L.sch, L.fs, s);
        drawIndicator(T, L.ind, L.fs, s);
        drawStrip(T, L.st, L.fs);
        narrate(s);
        roW.set(K.num(VL, 2) + ' V … ' + K.num(VH, 2) + ' V');
        roV.set(K.volts(Vin));
        roO.set(K.volts(s.vout, 1));
        roS.set(s.inside ? 'inside' : s.above ? 'above' : 'below');
      }

      let lastInside = null;
      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          t += dt;
          if (source === 'sweep') {
            Vin = Math.round((5 + 4.6 * tri(t / SWEEP)) * 1000) / 1000;
            sVin.set(Vin);
          }
          const s = solve();
          hist.push([t, Vin, s.vout]);
          while (hist.length && hist[0][0] < t - SPAN - 0.2) hist.shift();
          if (s.inside !== lastInside) {
            lastInside = s.inside;
            emit();
          }
        }
        draw();
      });

      /* ------------------------------------------------------------ controls */
      ctx.playbar(loop, { reset: () => { t = 0; hist = []; } });
      const segM = ctx.segmented({ label: 'Outputs', options: [['diode', 'Op-amps + diode OR'], ['oc', 'Open-collector + pull-up']], value: mode, onChange: (v) => { mode = v; changed(); } });
      const segS = ctx.segmented({ label: 'Input', options: [['sweep', 'Slow sweep'], ['knob', 'Knob']], value: source, onChange: (v) => { source = v; changed(); } });
      const sVin = ctx.slider({ label: 'Input $V_{in}$', min: 0, max: 10, step: 0.05, value: Vin, fmt: (v) => K.volts(v), onInput: (v) => { Vin = v; if (source === 'sweep') { source = 'knob'; segS.set('knob'); } changed(); } });
      const gW = ctx.group('Window limits');
      const sVH = ctx.slider({ label: 'Upper limit $V_H$', min: 0.5, max: 10, step: 0.1, value: VH, group: gW, fmt: (v) => K.num(v, 2) + ' V', onInput: (v) => { VH = v; if (VL > VH - 0.2) { VL = Math.max(0, Math.round((VH - 0.2) * 10) / 10); sVL.set(VL); } changed(); } });
      const sVL = ctx.slider({ label: 'Lower limit $V_L$', min: 0, max: 9.5, step: 0.1, value: VL, group: gW, fmt: (v) => K.num(v, 2) + ' V', onInput: (v) => { VL = v; if (VH < VL + 0.2) { VH = Math.min(10, Math.round((VL + 0.2) * 10) / 10); sVH.set(VH); } changed(); } });
      const roW = ctx.readout('Window', { color: 'var(--c-good)' });
      const roV = ctx.readout('Input $V_{in}$', { color: 'var(--c-warn)' });
      const roO = ctx.readout('Output');
      const roS = ctx.readout('Input is');

      function changed() {
        lastNote = '';
        if (!loop.running) loop.redraw();
        emit();
      }
      function emit() {
        ctx.emit(state());
      }
      function state() {
        const s = solve();
        return { mode, source, Vin, VL, VH, width: VH - VL, inside: s.inside, above: s.above, below: s.below, U1out: s.u1, U2out: s.u2, U1sinks: s.sink1, U2sinks: s.sink2, Vout: s.vout, led: s.led, Iled: s.iLed };
      }
      return {
        state,
        set(p) {
          if (p.mode) { mode = p.mode === 'oc' ? 'oc' : 'diode'; segM.set(mode); }
          if (p.source) { source = p.source === 'knob' ? 'knob' : 'sweep'; segS.set(source); }
          if (p.VH != null) { VH = K.clamp(Number(p.VH), 0.5, 10); sVH.set(VH); }
          if (p.VL != null) { VL = K.clamp(Number(p.VL), 0, Math.min(9.5, VH - 0.1)); sVL.set(VL); }
          if (p.Vin != null) { Vin = K.clamp(Number(p.Vin), 0, 10); sVin.set(Vin); if (p.source == null) { source = 'knob'; segS.set('knob'); } }
          changed();
        },
        destroy() {},
      };
    },
  });
})();
