/* Digital → Microcontrollers — lesson: Interfacing a microcontroller */
(function () {
  'use strict';
  const R = String.raw;
  const MK = EL.mcuKit;
  const F = MK.fig;

  /* A switch with a pull-up, and one with a pull-down. */
  function switchFig() {
    const b = F(740, 280, 'Left: a push-button with a pull-up resistor. A 10 kilohm resistor connects the input pin to 5 volts; pressing the button connects the pin to ground, so the pin reads 1 when released and 0 when pressed. Right: the same with a pull-down resistor to ground and the button to 5 volts, reading 0 when released and 1 when pressed.');
    const C = b.C;
    const half = (x0, up) => {
      b.panel(x0, 10, 355, 260, up ? 'Pull-up: pressed reads 0' : 'Pull-down: pressed reads 1');
      const x = x0 + 96, yt = 70, ym = 146, yb = 222;
      b.rail(x, yt, '+5 V');
      if (up) {
        b.res(x, yt, x, ym, { len: 44 });
        b.btn(x, ym, x, yb, { side: -1 });
      } else {
        b.btn(x, yt, x, ym, { side: -1 });
        b.res(x, ym, x, yb, { len: 44 });
      }
      b.text(x - 16, up ? 112 : 188, '10 kΩ', { a: 'r', sz: 12, b: 0, c: C.muted });
      b.gnd(x, yb);
      b.wire([[x, ym], [x0 + 222, ym]]);
      b.dot(x, ym);
      b.block(x0 + 222, ym - 28, 112, 56, 'MCU', 'input pin', { c: C.digital });
      b.text(x0 + 160, ym - 9, up ? 'released: 1' : 'released: 0', { sz: 12, mono: 1, c: C.accent });
      b.text(x0 + 148, 216, 'pressed: 5 V across 10 kΩ,', { a: 'l', sz: 12, b: 0, c: C.muted });
      b.text(x0 + 148, 233, 'only 0.5 mA flows', { a: 'l', sz: 12, b: 0, c: C.muted });
    };
    half(10, true);
    half(375, false);
    return b.svg();
  }

  /* The debounce routine of the listing, run on a bouncing press and release. */
  function debounceFig() {
    const tick = 5, need = 4, tEnd = 100;
    // raw level of the pin: 1 = released; the contacts bounce at the press (9 ms) and at the release (62 ms)
    const edges = [[0, 1], [9, 0], [12, 1], [13.5, 0], [14.5, 1], [16.5, 0], [62, 1], [63.5, 0], [66, 1]];
    const raw = (t) => {
      let v = 1;
      edges.forEach((e) => {
        if (t >= e[0]) v = e[1];
      });
      return v;
    };
    // the routine of the listing
    let stable = 1, count = 0;
    const looks = [], st = [[0, 1]];
    for (let t = 0; t <= tEnd; t += tick) {
      const r = raw(t);
      let shown = 0;
      if (r === stable) count = 0;
      else if (++count >= need) {
        stable = r;
        count = 0;
        shown = need;
        st.push([t, stable]);
      } else shown = count;
      looks.push({ t, r, shown });
    }
    const b = F(740, 316, 'The debounce routine at work, on a time axis of 100 milliseconds with a look at the pin every 5 milliseconds. The raw pin level bounces several times when the button is pressed at 9 milliseconds and again when it is released at 62 milliseconds. The count goes up at each look that differs from the accepted level and falls back to zero when a bounce makes a look agree again; when it reaches 4 the accepted level changes: to 0 at 35 milliseconds, one clean press, and back to 1 at 85 milliseconds.');
    const C = b.C;
    const X = (t) => 112 + t * 5.9;
    const y1 = 56, y0 = 92, s1 = 196, s0 = 232;
    looks.forEach((k) => b.line(X(k.t), 44, X(k.t), 244, { c: C.grid, w: 1 }));
    b.text(14, 70, 'pin', { a: 'l', sz: 12.5 });
    b.text(14, 86, 'raw level', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    b.steps(X, y0, y1, edges, tEnd, { c: C.ink, w: 2 });
    looks.forEach((k) => {
      b.dot(X(k.t), k.r ? y1 : y0, { r: 3.4, c: k.shown ? C.accent : C.muted });
      b.text(X(k.t), 150, String(k.shown), { sz: k.shown === need ? 13.5 : 12, mono: 1, b: k.shown === need ? 2 : k.shown ? 1 : 0, c: k.shown ? C.accent : C.muted });
    });
    b.text(14, 146, 'count', { a: 'l', sz: 12.5 });
    b.text(14, 162, 'at each look', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    b.text(14, 210, 'stable', { a: 'l', sz: 12.5 });
    b.text(14, 226, 'accepted level', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    b.steps(X, s0, s1, st, tEnd, { c: C.accent, w: 2.4 });
    st.slice(1).forEach((e) => b.arrow(X(e[0]), 158, X(e[0]), e[1] ? s1 - 6 : s1 + 2, { c: C.accent, w: 1.6, head: 7 }));
    b.text(X(st[1][0]) + 8, 182, '4 looks in a row differ: one press counted', { a: 'l', sz: 12, c: C.accent });
    b.text(X(12.8), 120, 'bounce', { sz: 12, c: C.warn });
    b.text(X(64), 120, 'bounce', { sz: 12, c: C.warn });
    b.text(X(15), 172, 'reset by a bounce', { sz: 11.5, b: 0, c: C.muted });
    // time axis
    b.line(X(0), 252, X(tEnd), 252, { c: C.muted, w: 1.5 });
    for (let t = 0; t <= tEnd; t += 10) {
      b.line(X(t), 252, X(t), 257, { c: C.muted, w: 1.5 });
      b.text(X(t), 272, t === tEnd ? t + ' ms' : String(t), { sz: 11.5, mono: 1, b: 0, c: C.muted });
    }
    b.text(X(0), 300, 'Each dot is one call of debounce_tick(): it sees only the level at that instant.', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* The battery divider of the worked example, with what the ADC reads. */
  function batteryFig(given) { // given: only the divider, without the value of R1 and the readings
    const r1 = 39, r2 = 10, vref = 3.3, steps = 4096;
    const pin = (vb) => (vb * r2) / (r1 + r2);
    const b = given
      ? F(400, 260, 'The divider of the example: a resistor R1 from the battery, which is between 12 and 14.4 volts, and a 10 kilohm resistor to ground feed the 12-bit ADC pin of a 3.3 volt microcontroller')
      : F(720, 300, 'The divider of the example. A 39 kilohm resistor from the battery and a 10 kilohm resistor to ground feed the ADC pin of a 3.3 volt microcontroller. With the battery at 12.0 volts the pin sees 2.45 volts and the 12-bit ADC reads 3040; at 14.4 volts the pin sees 2.94 volts and the ADC reads 3648, still below the 3.3 volt top of its range.');
    const C = b.C;
    const x = 130;
    b.rail(x, 50, 'battery, 12 to 14.4 V', { w: 22 });
    b.res(x, 50, x, 140, { len: 44 });
    b.res(x, 140, x, 232, { len: 44 });
    b.gnd(x, 232);
    b.text(x - 16, 92, 'R_{1}', { a: 'r', sz: 15.2 });
    if (!given) b.text(x - 16, 109, r1 + ' kΩ', { a: 'r', sz: 12, b: 0, c: C.muted });
    b.text(x - 16, 184, 'R_{2}', { a: 'r', sz: 15.2 });
    b.text(x - 16, 201, r2 + ' kΩ', { a: 'r', sz: 12, b: 0, c: C.muted });
    b.wire([[x, 140], [250, 140]]);
    b.dot(x, 140);
    b.block(250, 110, 120, 60, 'MCU, 3.3 V', 'ADC pin, 12 bits', { c: C.digital });
    b.text(190, 130, 'to the pin', { sz: 11.5, b: 0, c: C.muted });
    if (given) return b.svg();
    b.text(150, 268, 'The pin sees the two resistors in parallel:', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(150, 285, '39 kΩ ∥ 10 kΩ ≈ 8 kΩ, under the 10 kΩ limit.', { a: 'l', sz: 12, b: 0, c: C.muted });
    // the ADC's range with the two readings
    const X = (v) => 420 + (v / vref) * 270;
    b.text(420, 50, 'Voltage at the pin', { a: 'l', sz: 13 });
    b.rect(X(0), 120, X(vref) - X(0), 26, { fill: C.panel, c: C.line, w: 1.4, r: 3 });
    [0, 1, 2].forEach((v) => {
      b.line(X(v), 146, X(v), 151, { c: C.muted, w: 1.5 });
      b.text(X(v), 166, v + ' V', { sz: 11.5, mono: 1, b: 0, c: C.muted });
    });
    b.line(X(vref), 112, X(vref), 151, { c: C.bad, w: 1.8, dash: '4 3' });
    b.text(X(vref), 166, '3.3 V', { sz: 11.5, mono: 1, c: C.bad });
    [[12, C.accent, 76], [14.4, C.analog, 208]].forEach(([vb, col, ty]) => {
      const v = pin(vb);
      b.line(X(v), 114, X(v), 152, { c: col, w: 2.6 });
      b.arrow(X(v), ty < 120 ? ty + 8 : ty - 16, X(v), ty < 120 ? 112 : 154, { c: col, w: 1.6, head: 6 });
      b.text(X(v) + 6, ty, vb.toFixed(1) + ' V battery: ' + v.toFixed(2) + ' V, code ' + Math.round((v / vref) * steps), { a: 'r', sz: 12.5, c: col });
    });
    b.text(420, 244, 'code = pin voltage / 3.3 V × 4096', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* Output voltage of the two temperature sensors (from their formulas). */
  function tempFig() {
    const b = F(680, 310, 'Output voltage against temperature for two sensors. The LM35 gives 10 millivolts per degree Celsius starting from 0 volts at 0 degrees, so 250 millivolts at 25 degrees. The TMP36 has the same slope on top of a 500 millivolt offset, so 750 millivolts at 25 degrees, and it still gives a positive voltage, 100 millivolts, at minus 40 degrees. A dashed line marks 1.1 volts, the internal reference of the ADC.');
    const C = b.C;
    // the plot runs on u = temperature + 50, so that the voltage axis sits at the left edge (−50 °C)
    const P = b.axes({ x: 70, y: 40, w: 560, h: 210 }, { x0: 0, x1: 200, y0: 0, y1: 2, xt: [0, 25, 50, 75, 100, 125, 150, 175, 200], yt: [0.5, 1, 1.5, 2], fx: (u) => String(u - 50), fy: (v) => v.toFixed(1), xl: 'temperature, °C', yl: 'output, V' });
    const TX = (t) => P.X(t + 50);
    b.line(TX(-50), P.Y(1.1), TX(150), P.Y(1.1), { c: C.muted, w: 1.5, dash: '6 4' });
    b.text(TX(-47), P.Y(1.1) - 7, '1.1 V internal reference', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.curve((u) => 0.01 * (u - 50), P, 50, 200, { c: C.analog });
    b.curve((u) => 0.5 + 0.01 * (u - 50), P, 10, 175, { c: C.accent });
    b.text(TX(121), P.Y(1.75) - 8, 'TMP36: 0.5 V + 10 mV per °C', { a: 'r', sz: 12.5, c: C.accent });
    b.text(TX(150), P.Y(0.82), 'LM35: 10 mV per °C', { a: 'r', sz: 12.5, c: C.analog });
    b.line(TX(25), P.Y(0), TX(25), P.Y(0.75), { c: C.muted, w: 1.4, dash: '4 4' });
    b.dot(TX(25), P.Y(0.25), { c: C.analog, r: 4 });
    b.dot(TX(25), P.Y(0.75), { c: C.accent, r: 4 });
    b.text(TX(25) + 9, P.Y(0.25) + 15, '250 mV at 25 °C', { a: 'l', sz: 12, c: C.analog });
    b.text(TX(25) - 9, P.Y(0.75) - 8, '750 mV at 25 °C', { a: 'r', sz: 12, c: C.accent });
    b.dot(TX(-40), P.Y(0.1), { c: C.accent, r: 4 });
    b.arrow(TX(-40), P.Y(0.62), TX(-40), P.Y(0.1) - 7, { c: C.accent, w: 1.5, head: 6 });
    b.text(TX(-47), P.Y(0.7), 'still +100 mV at −40 °C', { a: 'l', sz: 12, c: C.accent });
    return b.svg();
  }

  /* A pin sourcing and a pin sinking the current of an LED (5 V, red LED, 330 Ω). */
  function sourceSinkFig() {
    const mA = ((5 - 2.0) / 330) * 1000;
    const iTxt = mA.toFixed(1) + ' mA';
    const b = F(740, 296, 'Left: a pin sourcing current. Inside the microcontroller the upper output switch connects the pin to VCC, and current flows out of the pin through a 330 ohm resistor and an LED to ground: about 9.1 milliamps. Right: a pin sinking current. The LED and resistor come from the 5 volt supply, the lower output switch connects the pin to ground, and the same current flows into the pin.');
    const C = b.C;
    const half = (x0, src) => {
      b.panel(x0, 10, 355, 276, src ? 'Sourcing: the pin is high' : 'Sinking: the pin is low');
      b.rect(x0 + 18, 50, 132, 200, { fill: C.panel, c: C.digital, w: 1.8, r: 6 });
      b.text(x0 + 30, 72, 'MCU', { a: 'l', sz: 13, b: 2, c: C.digital });
      const xs = x0 + 104, yp = 152, xl = x0 + 276;
      b.rail(xs, 84, 'VCC', { w: 14 });
      b.sw(xs, 84, xs, yp, { open: !src });
      b.sw(xs, yp, xs, 214, { open: src });
      b.gnd(xs, 214);
      b.text(xs - 16, 122, src ? 'on' : 'off', { a: 'r', sz: 12, c: src ? C.good : C.muted });
      b.text(xs - 16, 188, src ? 'off' : 'on', { a: 'r', sz: 12, c: src ? C.muted : C.good });
      b.wire([[xs, yp], [x0 + 150, yp]]);
      b.dot(xs, yp);
      b.res(x0 + 150, yp, x0 + 246, yp, { len: 44 });
      b.text(x0 + 198, yp - 14, '330 Ω', { sz: 12, b: 0, c: C.muted });
      b.wire([[x0 + 246, yp], [xl, yp]]);
      if (src) {
        b.led(xl, yp, xl, yp + 62, { on: true, side: -1 });
        b.gnd(xl, yp + 62);
        b.flow(x0 + 166, yp, 1, 0);
        b.text(x0 + 198, yp + 24, iTxt, { sz: 12.5, c: C.analog });
      } else {
        b.rail(xl, 84, '+5 V', { w: 14 });
        b.led(xl, 84, xl, yp, { on: true, side: -1 });
        b.flow(x0 + 166, yp, -1, 0);
        b.text(x0 + 198, yp + 24, iTxt, { sz: 12.5, c: C.analog });
      }
      b.text(x0 + 170, 254, src ? 'current flows out of the pin' : 'current flows into the pin', { a: 'l', sz: 12, b: 0, c: C.muted });
      b.text(x0 + 170, 271, '(5 V − 2.0 V) / 330 Ω = ' + iTxt, { a: 'l', sz: 12, b: 0, c: C.muted });
    };
    half(10, true);
    half(375, false);
    return b.svg();
  }

  /* Transistor and MOSFET drivers. */
  function driverFig() {
    const b = F(740, 330, 'Left: an NPN transistor driving a 12 V relay. The MCU pin drives the base through a base resistor; the emitter goes to ground; the relay coil sits between +12 V and the collector, with a flyback diode across it, cathode to +12 V. Right: a logic-level N-channel MOSFET driving a load from +12 V; the pin drives the gate through a 100 ohm resistor and a 100 kilohm resistor holds the gate low while the pin is not driven.');
    const C = b.C;
    // NPN relay driver
    let x0 = 10;
    b.panel(x0, 10, 355, 310, 'Small loads: NPN transistor and relay');
    b.block(x0 + 16, 150, 70, 50, 'MCU', null, { c: C.digital });
    b.res(x0 + 86, 175, x0 + 164, 175, { len: 44 });
    b.text(x0 + 125, 160, 'R_{B}', { sz: 15.2 });
    const q = b.bjt(x0 + 198, 175);
    b.rail(q.c[0], 56, '+12 V');
    b.coil(q.c[0], 56, q.c[0], q.c[1], { n: 4, r: 7, c: C.copper });
    b.text(q.c[0] - 18, 102, 'relay coil', { a: 'r', sz: 12, c: C.copper });
    b.wire([[q.c[0], 66], [x0 + 264, 66]]);
    b.wire([[q.c[0], q.c[1] - 6], [x0 + 264, q.c[1] - 6]]);
    b.diode(x0 + 264, q.c[1] - 6, x0 + 264, 66, { c: C.bad, fill: C.bad });
    b.dot(q.c[0], 66);
    b.dot(q.c[0], q.c[1] - 6);
    b.text(x0 + 282, 97, 'flyback', { a: 'l', sz: 12, c: C.bad });
    b.text(x0 + 282, 113, 'diode', { a: 'l', sz: 12, c: C.bad });
    b.line(q.e[0], q.e[1], q.e[0], 226);
    b.gnd(q.e[0], 226);
    b.text(x0 + 16, 276, 'The relay’s contacts switch the big load,', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(x0 + 16, 293, 'isolated from the microcontroller.', { a: 'l', sz: 12, b: 0, c: C.muted });
    // MOSFET driver
    x0 = 375;
    b.panel(x0, 10, 355, 310, 'Bigger loads: logic-level MOSFET');
    b.block(x0 + 16, 150, 70, 50, 'MCU', null, { c: C.digital });
    b.res(x0 + 86, 175, x0 + 146, 175, { len: 40 });
    b.text(x0 + 116, 160, '100 Ω', { sz: 12, b: 0, c: C.muted });
    const m = b.nmos(x0 + 196, 175, { lead: 41 });
    b.dot(x0 + 146, 175);
    b.res(x0 + 146, 175, x0 + 146, 240, { len: 40 });
    b.gnd(x0 + 146, 240);
    b.text(x0 + 132, 216, '100 kΩ', { a: 'r', sz: 12, b: 0, c: C.muted });
    b.rail(m.d[0], 56, '+12 V');
    b.line(m.d[0], 56, m.d[0], 68);
    b.rect(m.d[0] - 18, 68, 36, 54, { fill: C.panel, c: C.analog, w: 2, r: 4 });
    b.line(m.d[0], 122, m.d[0], m.d[1]);
    b.text(m.d[0] + 28, 92, 'load', { a: 'l', sz: 12.5, c: C.analog });
    b.text(m.d[0] + 28, 108, 'LED strip, heater', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    b.line(m.s[0], m.s[1], m.s[0], 226);
    b.gnd(m.s[0], 226);
    b.text(m.d[0] + 18, 172, 'logic-level', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    b.text(m.d[0] + 18, 187, 'N-channel MOSFET', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    b.text(x0 + 16, 276, 'The 100 kΩ pull-down keeps the load off while', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(x0 + 16, 293, 'the pin is still an input after reset.', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* The relay driver of the worked example, switched on and just switched off. */
  function flybackFig() {
    const b = F(740, 336, 'The relay driver of the example in two states. Left, the pin is at 5 volts: 5.2 milliamps flow through the 820 ohm base resistor, the transistor is on and 75 milliamps flow from +12 volts through the coil and the transistor to ground; the diode is reverse-biased and does nothing. Right, the pin has just gone to 0 volts: the transistor is off, but the coil keeps its current flowing, now upward through the flyback diode and around the coil, so the collector rises only to about 12.7 volts while the current dies away.');
    const C = b.C;
    const half = (x0, on) => {
      b.panel(x0, 10, 355, 316, on ? 'Pin high: the relay is on' : 'Pin just went low: the coil lets go');
      const xc = x0 + 178, yq = 196, xd = xc + 70;
      // the current path, drawn first so that it lies under the parts
      if (on) b.wire([[xc, 60], [xc, 238]], { c: C.analog, w: 9, op: 0.28 });
      else b.wire([[xc, 72], [xc, 148], [xd, 148], [xd, 72], [xc, 72]], { c: C.analog, w: 9, op: 0.28 });
      b.term(x0 + 36, yq);
      b.text(x0 + 36, yq - 14, on ? 'pin: 5 V' : 'pin: 0 V', { sz: 12, mono: 1, c: on ? C.good : C.muted });
      b.res(x0 + 41, yq, x0 + 134, yq, { len: 44 });
      b.text(x0 + 88, yq + 24, '820 Ω', { sz: 12, b: 0, c: C.muted });
      const q = b.bjt(xc - 9.9, yq, { c: on ? C.ink : C.muted });
      b.rail(xc, 60, '+12 V');
      b.coil(xc, 60, xc, q.c[1], { n: 4, r: 7, c: C.copper });
      b.wire([[xc, 72], [xd, 72]]);
      b.wire([[xc, 148], [xd, 148]]);
      b.diode(xd, 148, xd, 72, { c: on ? C.muted : C.bad, fill: on ? C.bg : C.bad });
      b.dot(xc, 72);
      b.dot(xc, 148);
      b.line(q.e[0], q.e[1], q.e[0], 240);
      b.gnd(q.e[0], 240);
      if (on) {
        b.flow(xc, 104, 0, 1);
        b.text(xc - 16, 108, '75 mA', { a: 'r', sz: 12.5, c: C.analog });
        b.flow(x0 + 64, yq, 1, 0);
        b.text(x0 + 88, yq + 41, '5.2 mA', { sz: 12.5, c: C.analog });
        b.text(xd + 16, 106, 'diode off', { a: 'l', sz: 12, b: 0, c: C.muted });
        b.text(xd + 16, 122, '(reverse-biased)', { a: 'l', sz: 11.5, b: 0, c: C.muted });
        b.text(xc + 14, 170, 'collector near 0 V', { a: 'l', sz: 12, b: 0, c: C.muted });
        b.text(x0 + 16, 286, 'The coil carries 12 V / 160 Ω = 75 mA and stores', { a: 'l', sz: 12, b: 0, c: C.muted });
        b.text(x0 + 16, 303, 'energy in its magnetic field.', { a: 'l', sz: 12, b: 0, c: C.muted });
      } else {
        b.flow(xc, 104, 0, 1);
        b.flow(xd, 126, 0, -1);
        b.text(xc - 16, 108, 'coil current', { a: 'r', sz: 12.5, c: C.analog });
        b.text(xd + 16, 106, 'diode', { a: 'l', sz: 12, c: C.bad });
        b.text(xd + 16, 122, 'conducts', { a: 'l', sz: 12, c: C.bad });
        b.text(xc + 14, 170, 'collector held at 12.7 V', { a: 'l', sz: 12, c: C.ink });
        b.text(x0 + 16, 286, 'The current circulates through the diode and dies', { a: 'l', sz: 12, b: 0, c: C.muted });
        b.text(x0 + 16, 303, 'away. With no diode: a spike of hundreds of volts.', { a: 'l', sz: 12, b: 0, c: C.muted });
      }
    };
    half(10, true);
    half(375, false);
    return b.svg();
  }

  /* An optocoupler between a microcontroller pin and a circuit with its own supply and ground. */
  function optoFig() {
    const b = F(720, 300, 'An optocoupler. On the left the microcontroller pin drives the LED of the optocoupler through a resistor, returning to the microcontroller ground. Inside the package the light of the LED falls on a phototransistor; nothing else joins the two halves. On the right the phototransistor pulls an output line low against a pull-up resistor to the supply of the other circuit, which has its own separate ground, so the output is the inverse of the pin.');
    const C = b.C;
    b.text(110, 28, 'Microcontroller side', { sz: 13 });
    b.text(590, 28, 'Isolated side', { sz: 13 });
    // package
    b.rect(246, 56, 228, 190, { fill: C.panel, c: C.muted, w: 1.6, r: 8, dash: '6 4' });
    b.text(360, 78, 'optocoupler', { sz: 12.5 });
    b.line(360, 92, 360, 234, { c: C.warn, w: 1.6, dash: '3 5' });
    // input side
    b.term(36, 120);
    b.text(36, 104, 'MCU pin', { sz: 12, mono: 1 });
    b.res(41, 120, 180, 120, { len: 44 });
    b.text(110, 104, 'sets 5–10 mA', { sz: 11.5, b: 0, c: C.muted });
    b.wire([[180, 120], [300, 120]]);
    b.led(300, 120, 300, 196, { on: true, side: -1 });
    b.wire([[300, 196], [300, 214], [150, 214]]);
    b.gnd(150, 214);
    b.text(150, 252, 'MCU ground', { sz: 11.5, b: 0, c: C.muted });
    // phototransistor
    const x = 420, y = 158, s = 22, bx = x - s * 0.3, cx = x + s * 0.45;
    b.circle(x, y, s, { fill: C.bg, c: C.line, w: 1.5 });
    b.line(bx, y - s * 0.55, bx, y + s * 0.55, { c: C.ink, w: 4, cap: 'butt' });
    b.wire([[bx, y - s * 0.2], [cx, y - s * 0.68]], { c: C.ink });
    b.arrow(bx, y + s * 0.2, cx, y + s * 0.68, { c: C.ink, w: 2.2, head: 9 });
    b.wire([[cx, y - s * 0.68], [cx, 110], [560, 110]]);
    b.wire([[cx, y + s * 0.68], [cx, 214], [560, 214]]);
    // output side
    b.rail(560, 62, '+24 V', { w: 16 });
    b.res(560, 62, 560, 110, { len: 34 });
    b.text(576, 90, 'pull-up', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    b.dot(560, 110);
    b.wire([[560, 110], [660, 110]]);
    b.term(664, 110);
    b.text(664, 94, 'output', { sz: 12, mono: 1 });
    b.text(664, 132, 'pin high →', { sz: 11.5, b: 0, c: C.muted, a: 'r' });
    b.text(664, 147, 'output low', { sz: 11.5, b: 0, c: C.muted, a: 'r' });
    b.gnd(560, 214);
    b.text(560, 252, 'separate ground', { sz: 11.5, b: 0, c: C.muted });
    b.text(360, 268, 'only light crosses the gap:', { sz: 12, c: C.warn });
    b.text(360, 285, 'thousands of volts of insulation', { sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* A UART frame and where a receiver with an exact, a slow and a fast clock samples it. */
  function uartFig() {
    const byte = 0x6b;
    const slots = MK.uart(byte, { bits: 8, parity: 'none', stop: 1 });
    const b = F(740, 322, 'A UART frame, 8N1, carrying the byte 6B hexadecimal: a start bit at 0, the eight data bits 1 1 0 1 0 1 1 0 with the least significant bit first, and a stop bit at 1. Under it, the instants at which three receivers sample the ten bits, counting from the falling edge of the start bit. A receiver with the exact clock samples the middle of every bit, the last at 9.5 bit times. A receiver 5 percent slow drifts later and later and samples the stop bit at 9.975 bit times, right at its end. A receiver 5 percent fast drifts earlier and samples the stop bit at 9.025 bit times, right at its beginning.');
    const C = b.C;
    const X = (t) => 150 + t * 53;
    const y1 = 62, y0 = 100;
    slots.forEach((s, i) => {
      b.rect(X(i), 48, 53, 78, { fill: s.k === 'd' ? C.accent : C.analog, fop: s.k === 'd' ? 0.07 : 0.1, c: 'none', w: 0 });
      b.line(X(i), 48, X(i), 126, { c: C.grid, w: 1 });
      b.text(X(i + 0.5), 40, s.k === 'd' ? 'D' + s.i : s.k, { sz: 12, c: s.k === 'd' ? C.accent : C.analog });
      b.text(X(i + 0.5), 119, String(s.v), { sz: 12.5, mono: 1, c: s.k === 'd' ? C.accent : C.analog });
    });
    b.line(X(10), 48, X(10), 126, { c: C.grid, w: 1 });
    const pts = [[-0.7, 1]];
    slots.forEach((s, i) => {
      if (s.v !== pts[pts.length - 1][1]) pts.push([i, s.v]);
    });
    b.steps(X, y0, y1, pts, 10.9, { c: C.ink, w: 2.4 });
    b.text(14, 78, 'TX line', { a: 'l', sz: 12.5 });
    b.text(14, 94, MK.hex(byte) + 'h, 8N1', { a: 'l', sz: 11.5, mono: 1, b: 0, c: C.muted });
    const rows = [['exact clock', 1, C.good, 'last sample at 9.5 bit times: the middle of the stop bit'], ['5 % slow', 1.05, C.warn, 'last sample at 9.975: the very end of the stop bit'], ['5 % fast', 0.95, C.warn, 'last sample at 9.025: the very start of the stop bit']];
    [9, 10].forEach((t) => b.line(X(t), 126, X(t), 260, { c: C.analog, w: 1.2, dash: '4 3' }));
    rows.forEach(([name, k, col, note], r) => {
      const y = 160 + r * 44;
      b.line(X(-0.7), y, X(10.9), y, { c: C.line, w: 1.2 });
      b.text(14, y + 4, name, { a: 'l', sz: 12.5, c: col });
      for (let i = 0; i < 10; i++) {
        const t = (i + 0.5) * k;
        if (r === 0) b.line(X(t), 126, X(t), y - 8, { c: C.good, w: 1, dash: '2 4' });
        b.poly([[X(t), y - 8], [X(t) - 5, y + 2], [X(t) + 5, y + 2]], { fill: col, c: 'none', w: 0 });
      }
      b.text(X(9) - 8, y + 21, note, { a: 'r', sz: 11.5, b: 0, c: C.muted });
    });
    b.dim(X(0), X(1), 284, null, { c: C.ink });
    b.text(X(1) + 10, 288, '1 bit = 1 / baud: 104 µs at 9600 baud', { a: 'l', sz: 12 });
    b.text(X(10.9), 308, 'The receiver starts its clock at the falling edge of the start bit.', { a: 'r', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* How the three serial buses are wired. */
  function busWiringFig() {
    const b = F(760, 326, 'Wiring of the three serial buses. UART: two devices, the transmit pin of each to the receive pin of the other, plus a common ground. I2C: a controller and two devices, a sensor at address 48 hexadecimal and a display at 3C hexadecimal, all hanging on the same two lines, SDA and SCL, which two pull-up resistors hold high. SPI: a controller shares its clock, MOSI and MISO lines with two peripherals and gives each its own chip-select line.');
    const C = b.C;
    // UART
    b.panel(10, 10, 212, 306, 'UART', { sub: 'point to point, no clock' });
    b.rect(24, 74, 70, 132, { fill: C.panel, c: C.digital, w: 1.8, r: 6 });
    b.rect(138, 74, 70, 132, { fill: C.panel, c: C.ink, w: 1.8, r: 6 });
    b.text(59, 96, 'MCU', { sz: 13, b: 2, c: C.digital });
    b.text(173, 96, 'module', { sz: 13, b: 2 });
    ['TX', 'RX', 'GND'].forEach((n, i) => {
      b.text(88, 128 + i * 28, n, { a: 'r', sz: 12, mono: 1, b: 0 });
      b.text(144, 128 + i * 28, n, { a: 'l', sz: 12, mono: 1, b: 0 });
    });
    b.arrow(94, 124, 138, 152, { c: C.accent, w: 2, head: 8 });
    b.arrow(138, 124, 94, 152, { c: C.analog, w: 2, head: 8 });
    b.line(94, 180, 138, 180, { c: C.ink, w: 2 });
    b.text(24, 236, 'TX of each side goes to', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(24, 253, 'RX of the other; the', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(24, 270, 'grounds are joined.', { a: 'l', sz: 12, b: 0, c: C.muted });
    // I2C
    b.panel(232, 10, 262, 306, 'I²C', { sub: 'two shared lines, addresses' });
    const ySDA = 150, ySCL = 176, xa = 244, xb = 490;
    b.line(xa, ySDA, xb, ySDA, { c: C.accent, w: 2.4 });
    b.line(xa, ySCL, xb, ySCL, { c: C.analog, w: 2.4 });
    b.text(424, ySDA - 8, 'SDA', { sz: 12, mono: 1, c: C.accent });
    b.text(444, ySCL + 18, 'SCL', { sz: 12, mono: 1, c: C.analog });
    b.line(450, 78, 492, 78, { c: C.pos, w: 2.6 });
    b.text(471, 70, 'VCC', { sz: 12.5, c: C.pos });
    b.res(462, 78, 462, ySDA, { len: 36 });
    b.res(484, 78, 484, ySCL, { len: 36 });
    b.dot(462, ySDA, { c: C.accent });
    b.dot(484, ySCL, { c: C.analog });
    b.text(450, 116, 'pull-ups', { a: 'r', sz: 11.5, b: 0, c: C.muted });
    [['MCU', null, 248, C.digital], ['sensor', '48h', 310, C.ink], ['display', '3Ch', 372, C.ink]].forEach(([n, sub, x, col]) => {
      b.line(x + 16, ySDA, x + 16, 212, { c: C.accent, w: 2 });
      b.line(x + 40, ySCL, x + 40, 212, { c: C.analog, w: 2 });
      b.dot(x + 16, ySDA, { c: C.accent });
      b.dot(x + 40, ySCL, { c: C.analog });
      b.block(x, 212, 56, 50, n, sub, { c: col });
    });
    b.text(246, 286, 'Devices only pull a line low;', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(246, 303, 'the resistors pull it high.', { a: 'l', sz: 12, b: 0, c: C.muted });
    // SPI
    b.panel(504, 10, 246, 306, 'SPI', { sub: 'one select line per device' });
    b.rect(516, 68, 78, 204, { fill: C.panel, c: C.digital, w: 1.8, r: 6 });
    b.text(555, 88, 'MCU', { sz: 13, b: 2, c: C.digital });
    const per = [[76, 'display'], [186, 'SD card']];
    per.forEach(([y, n]) => b.block(668, y, 74, 86, n, null, { c: C.ink }));
    const sig = [['SCLK', 110, 610, C.ink], ['MOSI', 128, 624, C.analog], ['MISO', 146, 638, C.field]];
    sig.forEach(([n, y, xt, col], k) => {
      b.text(588, y + 4, n, { a: 'r', sz: 11.5, mono: 1, b: 0, c: col });
      const taps = per.map(([py]) => py + 16 + k * 18);
      b.wire([[594, y], [xt, y]], { c: col, w: 2 });
      b.line(xt, Math.min(y, taps[0]), xt, taps[1], { c: col, w: 2 });
      if (y > taps[0]) b.dot(xt, y, { c: col, r: 3.2 });
      taps.forEach((ty) => {
        b.line(xt, ty, 668, ty, { c: col, w: 2 });
        b.dot(xt, ty, { c: col, r: 3.2 });
      });
    });
    b.bar(588, 186, 'CS1', { a: 'r', sz: 11.5, c: C.accent, b: 0 });
    b.bar(588, 258, 'CS2', { a: 'r', sz: 11.5, c: C.accent, b: 0 });
    b.wire([[594, 182], [652, 182], [652, 148], [668, 148]], { c: C.accent, w: 2 });
    b.wire([[594, 254], [668, 254]], { c: C.accent, w: 2 });
    b.text(516, 296, 'clock and data lines are shared', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* The I2C address byte of the worked example: 7 address bits and the R/W bit. */
  function i2cByteFig() {
    const addr = 0x48;
    const b = F(620, 216, 'The I2C address byte for the device at the 7-bit address 48 hexadecimal, 100 1000 in binary. The seven address bits fill the top seven places of the byte and the read/write bit takes the last place. With the last bit 1 the byte is 1001 0001, 91 hexadecimal, a read; with the last bit 0 it is 1001 0000, 90 hexadecimal, a write.');
    const C = b.C;
    const x = 150;
    let r;
    [[1, 'read'], [0, 'write']].forEach(([rw, name], k) => {
      const y = 70 + k * 50;
      const v = MK.i2cAddrByte(addr, rw);
      b.rect(x + 7 * 34 + 10, y, 34, 36, { fill: C.analog, fop: 0.16, c: 'none', w: 0, r: 5 });
      r = b.cells(x, y, MK.bin(v, 8).split(''), { w: 34, h: 36, group: 4, gap: 10, fill: () => 'none', stroke: (i) => (i === 7 ? C.analog : C.accent), color: (i) => (i === 7 ? C.analog : C.accent) });
      b.text(x - 14, y + 23, name, { a: 'r', sz: 13 });
      b.text(r.x1 + 16, y + 24, '= ' + MK.hex(v) + 'h', { a: 'l', sz: 14, mono: 1 });
    });
    r.cx.forEach((cx, i) => b.text(cx, 62, i < 7 ? 'A' + (6 - i) : 'R/W', { sz: 11.5, mono: 1, b: 0, c: i < 7 ? C.accent : C.analog }));
    b.path('M' + (r.cx[0] - 16) + ',44 V38 H' + (r.cx[6] + 16) + ' V44', { c: C.accent, w: 1.6 });
    b.text((r.cx[0] + r.cx[6]) / 2, 30, '7-bit address ' + MK.hex(addr) + 'h = ' + MK.bin(addr, 7).replace(/^(\d{3})/, '$1 '), { sz: 12.5, c: C.accent });
    b.text(r.cx[7], 30, '1 = read', { sz: 12, c: C.analog });
    b.arrow(x, 184, r.x1, 184, { c: C.muted, w: 1.5, head: 7 });
    b.text((x + r.x1) / 2, 204, 'order on the wire: A6 first, R/W last, then the acknowledge', { sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* The 440 Hz example: the timer restarts at OCR and toggles the pin at each compare match. */
  function toneFig() {
    const fclk = 16e6, N = 256, ocr = 70;
    const half = ((ocr + 1) * N) / fclk * 1e3; // ms between compare matches
    const b = F(720, 290, 'The tone example as waveforms. The timer counts from 0 to 70 and restarts, 71 ticks of 16 microseconds, 1.136 milliseconds. The pin toggles at every compare match, so one full cycle of the square wave takes two ramps of the timer: 2.272 milliseconds, 440.1 hertz.');
    const C = b.C;
    const tMax = 5;
    const X = (t) => 152 + t * 108;
    const Y = (c) => 126 - (c / ocr) * 66;
    b.text(14, 86, 'timer', { a: 'l', sz: 12.5 });
    b.text(14, 102, 'count', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    b.line(X(0), Y(ocr), X(tMax), Y(ocr), { c: C.analog, w: 1.5, dash: '5 4' });
    b.text(X(tMax), Y(ocr) - 7, 'OCR = ' + ocr, { a: 'r', sz: 12, c: C.analog });
    b.line(X(0), Y(0), X(tMax), Y(0), { c: C.muted, w: 1.5 });
    b.text(X(0) - 8, Y(0) + 4, '0', { a: 'r', sz: 11.5, mono: 1, b: 0, c: C.muted });
    b.text(X(0) - 8, Y(ocr) + 4, String(ocr), { a: 'r', sz: 11.5, mono: 1, b: 0, c: C.muted });
    const saw = [], pin = [[0, 0]];
    let lvl = 0;
    for (let t0 = 0; t0 < tMax; t0 += half) {
      const t1 = Math.min(t0 + half, tMax);
      saw.push([X(t0), Y(0)], [X(t1), Y(((t1 - t0) / half) * (ocr + 1))]);
      if (t0 + half < tMax) {
        lvl = 1 - lvl;
        pin.push([t0 + half, lvl]);
        b.line(X(t0 + half), Y(ocr) - 4, X(t0 + half), 212, { c: C.grid, w: 1 });
      }
    }
    b.wire(saw, { c: C.accent, w: 2.2 });
    b.text(14, 190, 'pin', { a: 'l', sz: 12.5 });
    b.text(14, 206, 'toggles at a match', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    b.steps(X, 208, 176, pin, tMax, { c: C.ink, w: 2.4 });
    b.dim(X(half), X(2 * half), 146, '71 ticks = ' + half.toFixed(3) + ' ms', { c: C.accent, below: true, b: 1 });
    b.dim(X(half), X(3 * half), 232, null, { c: C.ink });
    b.text(X(2 * half), 250, 'one cycle = 2 × 71 ticks = ' + (2 * half).toFixed(3) + ' ms, so ' + (1000 / (2 * half)).toFixed(1) + ' Hz', { sz: 12.5 });
    b.line(X(0), 262, X(tMax), 262, { c: C.muted, w: 1.5 });
    for (let t = 0; t <= tMax; t++) {
      b.line(X(t), 262, X(t), 267, { c: C.muted, w: 1.5 });
      b.text(X(t), 282, t === tMax ? t + ' ms' : String(t), { sz: 11.5, mono: 1, b: 0, c: C.muted });
    }
    return b.svg();
  }

  EL.lesson({
    id: 'mcu-interfacing',
    subcategory: 'microcontrollers',
    title: 'Interfacing a microcontroller',
    summary: 'Connecting a microcontroller to the world: switches with pull-ups and software debouncing, keypad matrix scanning, analog sensors through dividers, pin current budgets, LEDs, transistor and MOSFET drivers for relays and loads, opto-isolation, the UART, I²C and SPI serial buses, and making sounds.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Connect switches and keypads with pull-ups and remove contact bounce in software',
      'Check a design against the pin and chip current limits and choose resistors for LEDs and transistor drivers',
      'Choose between a transistor, a MOSFET, a relay and an optocoupler for driving a load',
      'Describe UART, I²C and SPI frames and calculate frame times and I²C address bytes',
      'Make tones with a timer and connect a buzzer or speaker safely',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 13, section 13.5 Interfacing with Microcontrollers (13.5.1 Switches to 13.5.7 LED Display Interfaces)' },
      { book: 'maini', where: 'Chapter 14, section 14.6 Interfacing Peripheral Devices with a Microcontroller (14.6.1–14.6.3: LEDs, relays, keyboards)' },
      { book: 'kleitz', where: 'Chapter 18, section 18-6 Data Acquisition and Control System Application' },
      { book: 'kleitz', where: 'Chapter 10, section 10-9 Using an Octal D Flip-Flop in a Microcontroller Application' },
      { book: 'mano', where: 'Chapter 11, section 11-4 Serial Communication' },
    ],
    tags: ['interfacing', 'pull-up', 'debounce', 'keypad', 'matrix', 'ADC input', 'sink', 'source', 'LED', 'transistor', 'MOSFET', 'relay', 'flyback diode', 'optocoupler', 'UART', 'baud', 'I²C', 'SPI', 'buzzer', 'speaker'],
    blocks: [
      {
        type: 'text',
        md:
          'A microcontroller pin is a little like a messenger who can only shout “yes” or “no”, and whisper at that: it can report whether a wire is high or low, and it can drive a wire high or low with a few milliamps. Everything else — the bouncing contacts of a real switch, a sensor that gives a voltage instead of a logic level, a motor that wants amps, a 120 V lamp on the AC line that must stay far away from the logic, another chip that speaks a protocol — needs a little circuit or a little software in between. That in-between is **interfacing**, and the same handful of ideas cover almost every case.',
      },
      { type: 'text', md: '## Reading a switch' },
      {
        type: 'text',
        md:
          'A CMOS input draws almost no current, so an input connected to nothing — a **floating** input — drifts wherever stray charge and 60 Hz line hum push it, and reads 0s and 1s at random. A switch alone therefore is not enough: it must be paired with a resistor that holds the pin at a known level while the switch is open. With a **[[Pull-up resistor|pull-up]]** the pin reads 1 until the button connects it to ground; the logic is *active low*, which is the usual choice because most microcontrollers have pull-ups built in (see [GPIO pins](#lesson-microcontrollers)).',
      },
      {
        type: 'figure',
        svg: switchFig(),
        caption: 'A pull-up (left) or pull-down (right) gives the input a defined level while the switch is open. With 10 kΩ and 5 V, a pressed button passes only 0.5 mA.',
      },
      { type: 'text', md: '## Debouncing in software' },
      {
        type: 'text',
        md:
          'Metal contacts do not close cleanly: they bounce for anything from a few hundred microseconds to 10 ms or more, so one press can look like a dozen. Hardware can fix it (an RC filter and a Schmitt trigger, or a latch — see [[Debouncing|debouncing]] in [setup, hold and metastability](#lesson-sequential-timing)), but with a microcontroller it is cheaper in software: look at the pin at regular intervals and accept a new level only when it has stayed the same for several looks in a row.',
      },
      {
        type: 'code',
        lang: 'c',
        caption: 'Debouncing a button on bit 2 of port B. Call debounce_tick() every 5 ms, for example from a timer interrupt; a press is accepted after 20 ms of steady low.',
        mark: [10, 11],
        code:
          '#include <stdint.h>\n' +
          '#include <avr/io.h>\n\n' +
          'static uint8_t stable = 1;          /* accepted level: 1 = released */\n' +
          'static uint8_t count  = 0;          /* ticks the raw level has differed */\n' +
          'volatile uint8_t presses = 0;       /* read and cleared by the main loop */\n\n' +
          'void debounce_tick(void) {\n' +
          '    uint8_t raw = (PINB >> 2) & 1;\n' +
          '    if (raw == stable)  count = 0;            /* nothing new, or a bounce ended */\n' +
          '    else if (++count >= 4) {                  /* 4 ticks x 5 ms = 20 ms steady  */\n' +
          '        stable = raw;\n' +
          '        count  = 0;\n' +
          '        if (stable == 0) presses++;           /* a new press (active low)        */\n' +
          '    }\n' +
          '}',
      },
      {
        type: 'figure',
        svg: debounceFig(),
        caption: 'The routine above on a bouncing button. A look that differs from the accepted level raises the count; a bounce that agrees again resets it. Only four differing looks in a row change the accepted level, so the whole burst of bounces counts as one press.',
      },
      { type: 'text', md: '## Keypads: scanning a matrix' },
      {
        type: 'text',
        md:
          'Sixteen buttons on sixteen pins would use up a small microcontroller. A **keypad matrix** puts the keys at the crossings of 4 row wires and 4 column wires, so 8 pins read 16 keys. The program **[[Keypad scanning|scans]]** it: it drives one row low and leaves the others floating (as inputs), then reads the columns, which have pull-ups. A column that reads 0 has a pressed key on the driven row. Four rows, four reads, and the whole keypad is known; repeating that every few milliseconds also debounces it, as above.\n\n' +
          'Press three keys on the corners of a rectangle, though, and the current finds a path backward through them: the fourth corner looks pressed too. This **ghost** key is why keyboards that must handle many keys at once put a diode in series with every key.',
      },
      {
        type: 'formula',
        tex: R`\text{pins} = r + c \qquad \text{keys} = r \times c`,
        caption: 'A matrix of r rows and c columns',
        where: [['r', 'number of row wires'], ['c', 'number of column wires']],
      },
      {
        type: 'sim',
        id: 'keypad-scan',
        caption: 'Click keys to hold them down and watch the scan: one row is driven low at a time, and the column inputs show which keys are pressed on that row. Hold 1, 2 and 5 together and see the ghost; then add the diodes.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A keyboard has 64 keys in an 8 × 8 matrix. How many microcontroller pins does it need?',
          answer: 16,
          tolerance: 0,
          calc: '8+8',
          explain: R`$r + c = 8 + 8 =$ **16** pins, against 64 for one pin per key.`,
        },
      },
      { type: 'text', md: '## Analog inputs' },
      {
        type: 'text',
        md:
          'Many sensors change resistance — a thermistor with temperature, a light-dependent resistor with light, a potentiometer with position. Put the sensor in a [[Voltage divider|voltage divider]] with a fixed resistor and feed the middle point to an ADC pin; the reading then follows the sensor. The same divider scales down a voltage that is too high for the pin, such as a 12 V battery for a 3.3 V microcontroller. Two cautions: the ADC charges a small sampling capacitor at each conversion, so keep the divider’s resistance below about 10 kΩ (or add a capacitor of 10–100 nF from the pin to ground); and never let the pin go above the supply or below ground, or the clamp diodes will conduct.',
      },
      {
        type: 'example',
        title: 'Watching a 12 V battery with a 3.3 V microcontroller',
        problem: 'A lead-acid battery can reach 14.4 V while charging. Design a divider so that 14.4 V gives no more than 3.0 V at the ADC pin, using a 10 kΩ bottom resistor, and find what a 12-bit ADC with a 3.3 V reference reads when the battery is at 12.0 V.',
        steps: [
          R`The divider must divide by at least $14.4/3.0 = 4.8$: $(R_1 + 10\text{ k})/10\text{ k} \ge 4.8$, so $R_1 \ge 38$ kΩ. Take the next E12 value up, **39 kΩ** (ratio 4.9).`,
          R`At 12.0 V the pin sees $12.0 \times 10/(39 + 10) = 2.449$ V.`,
          R`Code $= 2.449/3.3 \times 4096 \approx$ **3040**.`,
          R`The divider is $49$ kΩ in total, so it draws only 0.24 mA from the battery, but the source resistance seen by the pin is $39 \parallel 10 \approx 8$ kΩ — under the 10 kΩ limit.`,
        ],
        answer: 'R₁ = 39 kΩ with 10 kΩ at the bottom; at 12.0 V the ADC reads about 3040.',
        figure: {
          svg: batteryFig(true),
          caption: 'The divider as given: $R_1$ has to bring the highest battery voltage down to 3.0 V at the pin.',
        },
        solved: {
          svg: batteryFig(),
          caption: 'The divider of the example and what the ADC makes of it. Even at the highest battery voltage the pin stays under 3.3 V, the top of the ADC’s range.',
        },
      },
      {
        type: 'text',
        md:
          'Some sensors do the divider’s job themselves and give a voltage that follows the measured quantity in a straight line. Two common temperature sensors show how to read them. The **LM35** gives **10 mV per °C** starting from 0 V at 0 °C, so 25 °C reads 250 mV. The **TMP36** has the same 10 mV per °C slope on top of a **500 mV offset** — 750 mV at 25 °C — so it can report temperatures below freezing without a negative supply: temperature in °C = (V − 0.5 V) / 10 mV. The ADC’s step size sets what you can resolve: a 10-bit ADC on a 5 V reference has 4.88 mV steps, about half a degree; the same ADC on an internal 1.1 V reference has steps of about 1.07 mV, a tenth of a degree, as long as the sensor’s voltage stays below 1.1 V.',
      },
      {
        type: 'figure',
        svg: tempFig(),
        caption: 'The two sensors side by side. Both lines rise 10 mV per °C; the TMP36’s 0.5 V offset keeps its output positive below freezing. Readings above the ADC’s reference (1.1 V here) cannot be measured.',
      },
      { type: 'text', md: '## How much can a pin drive?' },
      {
        type: 'text',
        md:
          'A pin’s output stage is a pair of small MOSFETs. It can **source** current (pin high, current flows out to a load returned to ground) or **sink** it (pin low, current flows in from a load returned to the supply). The datasheet gives three limits that all apply at once, and the voltage sags as the current grows, so a pin loaded near its limit is no longer a clean logic level.',
      },
      {
        type: 'table',
        caption: 'Typical current limits (always check the datasheet of your part)',
        head: ['Limit', '5 V AVR (e.g. ATmega328P)', '3.3 V ARM Cortex-M (typical)'],
        rows: [
          ['Per pin, for good logic levels', 'about 20 mA', '4–8 mA'],
          ['Per pin, absolute maximum', '40 mA', '20–25 mA'],
          ['Whole chip (all pins plus the supply)', '200 mA', 'about 100–150 mA'],
        ],
      },
      {
        type: 'text',
        md:
          R`An indicator LED is well within these limits: with a 5 V pin, a red LED ($V_F \approx 2.0$ V) and 10 mA, $R = (5 - 2.0)/0.010 = 300\ \Omega$, so use 330 Ω. Modern high-efficiency LEDs are bright at 2–5 mA, which spares the budget. The [displays lesson](#lesson-displays) handles many LEDs at once. Anything that needs more current than an LED — a relay, a motor, a lamp, a strip of LEDs — needs a driver.`,
      },
      {
        type: 'figure',
        svg: sourceSinkFig(),
        caption: 'The same LED connected both ways, with the 330 Ω resistor worked out above. Sourcing, the current leaves the pin and returns through ground; sinking, it comes from the supply and enters the pin. Either way it counts toward the pin’s and the chip’s limits.',
      },
      { type: 'text', md: '## Driving bigger loads' },
      {
        type: 'figure',
        svg: driverFig(),
        caption: 'Two common drivers. An NPN transistor switches a relay coil; the flyback diode catches the coil’s voltage spike at switch-off. A logic-level MOSFET switches amps with almost no gate current.',
      },
      {
        type: 'text',
        md:
          R`An NPN [[Transistor switch|transistor switch]] takes a few milliamps from the pin and switches tens to hundreds of milliamps. To be sure it is fully on ([[Saturation|saturated]]), give it a base current of about one tenth to one twentieth of the load current — far more than $I_C/\beta$ would suggest — and limit that current with a base resistor. For amps, use a **logic-level** N-channel [[MOSFET]]: one whose on-resistance is specified at a gate voltage of 4.5 V, or 2.5 V for a 3.3 V microcontroller. A small series resistor (about 100 Ω) tames the current spike that charges the gate, and a 100 kΩ pull-down holds the gate low after reset, when every pin is still an input. A relay, solenoid or motor is an inductor: it needs a [[Flyback diode|flyback diode]] across it, or the voltage spike at switch-off will destroy the transistor. Level shifting between logic families, and open-collector and tri-state outputs, are covered in [interfacing logic families](#lesson-gate-outputs-interfacing); motors in [driving motors](#lesson-motor-drivers).`,
      },
      {
        type: 'formula',
        tex: R`I_B = \frac{I_C}{\beta_{forced}} \qquad R_B = \frac{V_{OH} - V_{BE}}{I_B}`,
        caption: 'Base resistor for a saturated NPN switch',
        where: [
          ['I_B', 'base current'],
          ['I_C', 'load (collector) current'],
          ['\\beta_{forced}', 'chosen ratio $I_C/I_B$, typically 10–20 for a hard switch'],
          ['R_B', 'base resistor'],
          ['V_{OH}', 'high output voltage of the pin'],
          ['V_{BE}', 'base–emitter voltage, about 0.7 V'],
        ],
      },
      {
        type: 'example',
        title: 'Driving a 12 V relay from a 5 V pin',
        problem: 'A 12 V relay coil has a resistance of 160 Ω. It is switched by an NPN transistor from a 5 V microcontroller pin. Choose the base resistor for a forced β of 15, and check the pin current.',
        steps: [
          R`Coil current: $I_C = 12\text{ V}/160\ \Omega = 75$ mA (ignoring the transistor’s small saturation voltage). Far too much for the pin, fine for a small transistor.`,
          R`Base current: $I_B = 75/15 = 5$ mA.`,
          R`$R_B = (5 - 0.7)/5\text{ mA} = 860\ \Omega$. Take the next lower E12 value, **820 Ω**, which gives $4.3/820 = 5.2$ mA — a little more drive, which is the safe side.`,
          'The pin supplies 5.2 mA: well inside its 20 mA rating. Add a 1N4148 or 1N4001 diode across the coil, cathode to +12 V.',
        ],
        answer: '$R_B$ = 820 Ω, drawing about 5.2 mA from the pin, with a flyback diode across the coil.',
        solved: {
          svg: flybackFig(),
          caption: 'The driver of the example, on and just switched off. The coil will not let its current stop at once; the flyback diode gives that current a loop to die away in, and holds the collector one diode drop above the supply.',
        },
      },
      {
        type: 'keys',
        title: 'Base resistor for the relay driver',
        calc: [{ expr: '12/160', label: 'Coil current', unit: 'A' }, { expr: 'Ans/15', label: 'Base current', unit: 'A' }, { expr: '(5-0.7)/Ans', label: 'Base resistor', unit: 'Ω' }],
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Line-voltage loads (120 V)',
        md: 'A relay can switch an appliance on the 120 V, 60 Hz AC line, but the line-voltage side of the board is a shock and fire hazard: 120 V can kill. Do not build or probe line-voltage wiring yourself: use a ready-made, certified (UL- or ETL-listed) relay module or smart plug in a closed enclosure, or have a licensed electrician do the line-voltage work. Develop and test your circuit with a low-voltage load (a 12 V lamp) and never work on a board while it is connected to the AC line. Keep the low-voltage and line-voltage sides well apart, as the relay or an optocoupler is designed to allow.',
      },
      { type: 'text', md: '## Opto-isolation' },
      {
        type: 'text',
        md:
          'Sometimes the two sides must not share a ground at all: a noisy motor supply, a long cable to another building, an industrial 24 V input, or a circuit at a dangerous voltage. An **[[Optocoupler|optocoupler]]** carries the signal across as light: an LED on one side, a phototransistor on the other, sealed in one package that withstands thousands of volts between them. The microcontroller pin drives the LED through a resistor (5–10 mA); on the far side the phototransistor pulls a line low against a pull-up, so the logic is inverted. The output current is only a fraction of the LED current (the current-transfer ratio, often 50–200 %), and simple types switch in microseconds, too slowly for fast serial data. More in [optoelectronics](#lesson-optoelectronics).',
      },
      {
        type: 'figure',
        svg: optoFig(),
        caption: 'An optocoupler between two circuits. The only link is the light inside the package, so each side keeps its own supply and its own ground; notice that the output is low when the pin is high.',
      },
      { type: 'text', md: '## Serial buses: UART, I²C and SPI' },
      {
        type: 'text',
        md:
          'Most sensors, displays, memories and radios connect to a microcontroller over a serial link — a few wires that carry data one bit at a time. Three kinds cover nearly everything, and most microcontrollers have hardware for all three.\n\n' +
          '**[[UART]]** (asynchronous serial). No clock wire: transmitter and receiver agree on a **[[Baud rate|baud rate]]** beforehand. The line idles high; a frame starts with a **start bit** (0), carries 5–9 data bits **least significant first**, an optional [[Parity bit|parity bit]], and ends with one or two **stop bits** (1). The receiver times the bits from the start bit’s falling edge and samples each in its middle, so both clocks must agree to within a few percent. The common format “8N1” — 8 data bits, no parity, 1 stop bit — sends 10 bits per byte. Two wires, TX and RX, cross over between the devices; a common ground is the third. ([[RS-232]] ports use the same frames at ±5 to ±12 V with the logic inverted, so they need a converter chip; USB–serial adapters do the conversion for a PC.)',
      },
      {
        type: 'formula',
        tex: R`t_{frame} = \frac{n}{\text{baud}} \qquad n = 1 + d + p + s`,
        caption: 'Time to send one UART frame',
        where: [
          ['t_{frame}', 'time for one character'],
          ['n', 'bits in the frame'],
          ['d', 'data bits (usually 8)'],
          ['p', 'parity bits (0 or 1)'],
          ['s', 'stop bits (1 or 2)'],
          ['\\text{baud}', 'bit rate in bits per second'],
        ],
      },
      {
        type: 'text',
        md:
          R`One bit lasts $1/\text{baud}$: 104 µs at 9600 baud and 8.68 µs at 115,200 baud. The UART makes its bit clock by dividing the system clock by a whole number, and most UARTs sample every bit 16 times, so the rates they can actually produce are $f_{clk}/(16 \times \text{divisor})$. (On an AVR the register UBRR holds the divisor minus 1; other families have their own baud-rate registers.) The receiver samples the last bit of a 10-bit frame 9.5 bit times after the start edge, so the two ends together may differ by no more than about 5 %; the usual rule is to keep each end within about **±2 %** of the nominal rate.`,
      },
      {
        type: 'figure',
        svg: uartFig(),
        caption: 'Why the baud rates must agree. The receiver measures time from the start bit’s falling edge, so its clock error piles up bit by bit: at 5 % off, the tenth sample has drifted half a bit and lands on the edge of the stop bit.',
      },
      {
        type: 'example',
        title: 'Will 115,200 baud work from a 16 MHz clock?',
        problem: 'A UART that samples each bit 16 times runs from a 16 MHz system clock. Find the divisor and the error for 9600 baud and for 115,200 baud.',
        steps: [
          R`9600 baud: $16\text{ MHz}/(16 \times 9600) = 104.17$, so use the divisor 104. Actual rate: $16\text{ MHz}/(16 \times 104) = 9615$ baud, only 0.16 % fast.`,
          R`115,200 baud: $16\text{ MHz}/(16 \times 115,200) = 8.68$, so the nearest divisor is 9. Actual rate: $16\text{ MHz}/(16 \times 9) = 111,111$ baud.`,
          R`Error: $(111,111 - 115,200)/115,200 = -3.5$ % — outside ±2 %, so characters may be garbled.`,
          'The cure is a clock that divides exactly. This is why crystals such as 11.0592 MHz exist: 11,059,200/(16 × 115,200) = 6 with nothing left over. (Many UARTs can also sample 8 times per bit; with 16 MHz that gives the divisor 17 and 117,647 baud, 2.1 % fast — a borderline result.)',
        ],
        answer: '9600 baud: divisor 104, +0.16 %. 115,200 baud: divisor 9, −3.5 % — too far off; use a “baud-rate” crystal such as 11.0592 MHz.',
      },
      {
        type: 'keys',
        title: 'Baud-rate error at 115,200 baud from 16 MHz',
        calc: [{ expr: '16e6/(16*115200)', label: 'Ideal divisor' }, { expr: '16e6/(16*9)', label: 'Actual baud rate with divisor 9' }, { expr: '(Ans-115200)/115200*100', label: 'Error in percent' }],
        caption: 'Round the first result to a whole number before the second line.',
      },
      {
        type: 'text',
        md:
          '**[[I²C]]** (inter-integrated circuit, also called TWI). Two wires, SDA (data) and SCL (clock), shared by up to dozens of chips. Every device has [[Open-collector output|open-drain]] outputs: it can only pull a line low, and resistors (typically 2.2–10 kΩ) pull it up — so no two devices can ever fight. The controller starts a transfer with a **START** condition (SDA falls while SCL is high), sends a **7-bit address and a read/write bit**, and the device with that address answers by pulling SDA low on the ninth clock: the **acknowledge** (ACK). Each data byte is then acknowledged by whichever side received it, and a **STOP** (SDA rises while SCL is high) ends the transfer. Standard speed is 100 kHz, fast mode 400 kHz.\n\n' +
          '**[[SPI]]** (serial peripheral interface). Four wires: a clock SCLK, data out MOSI (controller out, peripheral in — also called COPI), data in MISO (CIPO), and an active-low **chip select** per device. It is a ring of two [[Shift register|shift registers]]: each clock moves one bit out and one bit in, so it is full duplex, needs no addresses and has no acknowledge. Four **modes** (0–3) set the clock’s idle level (CPOL) and the edge on which data is sampled (CPHA); both ends must use the same one. SPI runs at several MHz, even tens of MHz, which suits displays, SD cards and fast ADCs.',
      },
      {
        type: 'figure',
        svg: busWiringFig(),
        caption: 'How the three buses are wired. A UART joins two devices; I²C hangs every device on the same two lines and picks one by its address; SPI shares the clock and data lines but runs a separate select line to each device.',
      },
      {
        type: 'sim',
        id: 'serial-bus-explorer',
        caption: 'Send one byte on each bus and read the waveforms bit by bit: the UART’s start, data, parity and stop bits; the I²C address byte with its R/W bit and acknowledge; the SPI clock mode and its sampling edges.',
      },
      {
        type: 'table',
        caption: 'The three serial buses side by side',
        head: ['', 'UART', 'I²C', 'SPI'],
        rows: [
          ['Signal wires', '2 (TX, RX) + ground', '2 (SDA, SCL) + ground', '3 + one select per device, + ground'],
          ['Clock', 'none: agreed baud rate', 'from the controller', 'from the controller'],
          ['Typical speed', '9600 baud – 1 Mbaud', '100 kHz, 400 kHz', '1–50 MHz'],
          ['Choosing a device', 'point to point', '7-bit address in each transfer', 'a chip-select wire each'],
          ['Directions', 'both at once', 'one at a time', 'both at once'],
          ['Acknowledge', 'none', 'every byte', 'none'],
          ['Typical use', 'PC link, GPS, Bluetooth modules', 'sensors, real-time clocks, EEPROMs', 'displays, SD cards, fast ADCs, flash'],
        ],
      },
      {
        type: 'example',
        title: 'The I²C address byte',
        problem: 'A temperature sensor has the 7-bit I²C address 48h. What byte does the controller send after START to read from it, and what is it to write to it?',
        steps: [
          R`The address goes in the top seven bits, so shift it left one place: $48\text{h} \times 2 = 90\text{h}$ (1001 000**0**).`,
          'The last bit is R/W: 1 for read, 0 for write.',
          'Read: 90h + 1 = **91h** (1001 0001). Write: **90h**.',
          'Datasheets sometimes quote these 8-bit values as “the address”; if a device does not answer, check which form you were given.',
        ],
        answer: 'Read: 91h; write: 90h.',
        solved: {
          svg: i2cByteFig(),
          caption: 'The address byte of the example. The seven address bits move up one place to make room for the R/W bit at the end, which is why the byte is twice the address, plus 1 for a read.',
        },
      },
      {
        type: 'keys',
        title: 'The read address byte on the calculator',
        calc: { hex: '48+48+1', label: '48h doubled (shifted left one place), plus 1 for read' },
        caption: 'Type a hexadecimal number after 0x and read the answer on the HEX line under the result.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A UART sends 8N1 frames (8 data bits, no parity, 1 stop bit) at 9600 baud with no gaps. How many bytes per second does it carry?',
          answer: 960,
          tolerance: 0,
          calc: '9600/(1+8+0+1)',
          explain: R`Each byte costs $1 + 8 + 1 = 10$ bits, so $9600/10 =$ **960 bytes per second**.`,
        },
      },
      { type: 'text', md: '## Making sounds' },
      {
        type: 'text',
        md:
          'An **active** piezo buzzer has its own oscillator: switch it on with a pin (it draws a few milliamps) and it beeps at its fixed pitch. A **passive** buzzer or a small speaker needs the microcontroller to make the tone — a square wave from a timer that toggles a pin each time it reaches the compare value. A piezo disc can hang straight on the pin; a speaker cannot (an 8 Ω speaker on 5 V would want 625 mA), so drive it through a transistor with a series resistor, or through a small audio amplifier, and add a capacitor in series to block DC. Filtering a fast PWM output with an RC low-pass turns it into a crude DAC for simple sound. More in [audio electronics](#lesson-audio-electronics).',
      },
      {
        type: 'formula',
        tex: R`f = \frac{f_{clk}}{2\,N\,(OCR + 1)}`,
        caption: 'Tone from a timer that toggles a pin on every compare match',
        where: [
          ['f', 'tone frequency'],
          ['f_{clk}', 'system clock'],
          ['N', 'prescaler ratio'],
          ['OCR', 'compare value (the timer restarts after reaching it)'],
        ],
      },
      {
        type: 'example',
        title: 'Concert A from an 8-bit timer',
        problem: 'Make a 440 Hz tone from a 16 MHz clock with an 8-bit timer (OCR at most 255). Which prescaler works, and what is the exact frequency?',
        steps: [
          R`With $N = 64$: $OCR + 1 = 16\text{ MHz}/(2 \times 64 \times 440) = 284.1$ — too big for 8 bits.`,
          R`With $N = 256$: $OCR + 1 = 16\text{ MHz}/(2 \times 256 \times 440) = 71.02$, so $OCR = 70$.`,
          R`Check: $f = 16\text{ MHz}/(2 \times 256 \times 71) = 440.1$ Hz — 0.03 % sharp, far closer than any ear can tell.`,
        ],
        answer: 'Prescaler 256, OCR = 70, giving 440.1 Hz.',
        solved: {
          svg: toneFig(),
          caption: 'Where the 2 in the formula comes from. Each compare match only flips the pin, so one full cycle of the tone needs two ramps of the timer.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'Never leave an input floating: a pull-up (often built in) makes a switch read 1 released, 0 pressed. Debounce in software by accepting a level only after it has been steady for 10–20 ms.',
          R`A keypad matrix reads $r \times c$ keys with $r + c$ pins by driving one row low at a time and reading the columns; three pressed keys can create a ghost unless each key has a diode.`,
          'Sensors that change resistance go into a voltage divider to an ADC pin; keep the source resistance low and the voltage within the supply.',
          'A pin can give about 20 mA (less on 3.3 V parts) within a whole-chip limit. LEDs need a series resistor; anything larger needs a transistor or a logic-level MOSFET, and inductive loads a flyback diode.',
          R`For a saturated NPN switch choose $I_B \approx I_C/10$ to $I_C/20$ and $R_B = (V_{OH} - V_{BE})/I_B$.`,
          'Opto-isolators carry signals between circuits that must not share a ground. Line-voltage (120 V) wiring belongs in certified modules, not on a hobby board.',
          R`UART: no clock, start bit + LSB-first data + optional parity + stop, $t = n/\text{baud}$. I²C: two open-drain wires, 7-bit address + R/W, every byte acknowledged. SPI: clock, two data lines and a select per device, full duplex, four modes.`,
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Why does a push-button input need a pull-up or pull-down resistor?',
        choices: ['So that the pin has a defined level while the switch is open', 'To limit the current through the switch when it is open', 'To debounce the contacts', 'To protect the pin from static electricity'],
        answer: 0,
        explain: 'An open switch leaves a high-impedance CMOS input floating, so it would read at random. The resistor sets the level; it does not remove bounce.',
      },
      {
        type: 'numeric',
        q: 'What is the largest number of keys a matrix can have if it may use 12 microcontroller pins?',
        answer: 36,
        tolerance: 0,
        calc: '6*6',
        explain: R`With $r + c = 12$ the product $r \times c$ is largest for $r = c = 6$: **36** keys.`,
      },
      {
        type: 'numeric',
        q: 'A 5 V microcontroller pin switches a 120 mA lamp through an NPN transistor. With a forced β of 10 and $V_{BE}$ = 0.7 V, what base resistor is needed?',
        answer: 358,
        unit: 'Ω',
        tolerance: 0.02,
        calc: [{ expr: '0.12/10', label: 'Base current', unit: 'A' }, { expr: '(5-0.7)/Ans', label: 'Base resistor', unit: 'Ω' }],
        explain: R`$I_B = 120/10 = 12$ mA; $R_B = 4.3/0.012 \approx$ **358 Ω** (use 330 Ω). The pin then supplies 12–13 mA, within its rating.`,
      },
      {
        type: 'mcq',
        q: 'What does a flyback diode across a relay coil do?',
        choices: ['It gives the coil current a path when the transistor turns off, so the voltage spike cannot damage the transistor', 'It stops the relay from chattering', 'It makes the relay switch faster', 'It protects the coil against reverse supply polarity'],
        answer: 0,
        explain: 'The coil’s current cannot stop instantly; without the diode it would force a spike of hundreds of volts across the transistor. With the diode the current circulates and dies away safely (the relay releases a little more slowly).',
      },
      {
        type: 'numeric',
        q: 'A UART sends a frame with 8 data bits, even parity and 1 stop bit at 19,200 baud. How long does one frame take?',
        answer: 0.573,
        unit: 'ms',
        tolerance: 0.01,
        calc: { expr: '(1+8+1+1)/19200', unit: 's' },
        explain: R`$n = 1 + 8 + 1 + 1 = 11$ bits; $t = 11/19,200 \approx$ **0.573 ms**.`,
      },
      {
        type: 'text',
        q: 'An I²C display has the 7-bit address 3Ch. What address byte does the controller send to **write** to it? Give it in hexadecimal.',
        answer: EL.memKit.hexAnswers(0x78, 2),
        placeholder: 'e.g. A0',
        explain: '3Ch shifted left one place is 78h, and the write bit is 0: **78h** (0111 1000).',
      },
      {
        type: 'multi',
        q: 'Which statements about I²C are true? (Choose all that apply.)',
        choices: ['Devices can only pull the lines low; resistors pull them high', 'Each byte is followed by an acknowledge bit', 'The controller chooses a device by sending its address', 'Data travels in both directions at the same time'],
        answer: [0, 1, 2],
        explain: 'I²C uses open-drain outputs with pull-ups, addresses and acknowledges every byte, but its single data line carries one direction at a time. SPI is the full-duplex one.',
      },
      {
        type: 'tf',
        q: 'In SPI, every byte is followed by an acknowledge bit from the peripheral.',
        answer: false,
        explain: 'SPI has no acknowledge and no addresses: the chip-select wire picks the device, and the controller cannot tell from the bus alone whether anyone listened.',
      },
      {
        type: 'match',
        q: 'Match each interface with its description.',
        pairs: [
          ['UART', 'no clock wire; start and stop bits frame each byte'],
          ['I²C', 'two open-drain wires shared by many addressed devices'],
          ['SPI', 'clock, two data wires and a select line per device'],
          ['Optocoupler', 'carries a signal across an insulating gap as light'],
        ],
        explain: 'These are the four ways the lesson connects a microcontroller to other circuits.',
      },
      { type: 'gen', exercise: 'mcu-base-resistor' },
      {
        type: 'numeric',
        q: 'A UART that samples each bit 16 times runs from an 8 MHz clock and is set to the divisor 4 to get as near as it can to 115,200 baud. By how many percent is the actual baud rate too fast?',
        answer: 8.507,
        unit: '%',
        tolerance: 0.01,
        calc: [{ expr: '8e6/(16*4)', label: 'Actual baud rate' }, { expr: '(Ans-115200)/115200*100', label: 'Error in percent' }],
        hint: 'The actual rate is the clock divided by 16 and by the divisor. Compare it with 115,200.',
        explain: R`Actual rate: $8\text{ MHz}/(16 \times 4) = 125,000$ baud. Error: $(125,000 - 115,200)/115,200 =$ **+8.5 %** — far outside the ±2 % that a UART link tolerates, so this clock cannot be used for 115,200 baud (the divisor 5 gives 100,000 baud, 13 % slow).`,
      },
    ],
  });
})();
