/* Lesson: Optoelectronics: light in, light out (Analog → Semiconductor devices, Stage 8). */
(function () {
  'use strict';
  const K = EL.signalsKit;
  const F = K.fig;

  // Where a filament lamp's power goes: the black-body spectrum at 2500 °C against the visible band, and a red LED's narrow band.
  function lampSpectrumSvg() {
    const T = 2773; // 2500 °C in kelvins
    const planck = (nm) => {
      const l = nm * 1e-9;
      return Math.pow(l, -5) / (Math.exp(0.014388 / (l * T)) - 1);
    };
    const peakNm = 2.898e6 / T;
    const pk = planck(peakNm);
    let vis = 0, tot = 0;
    for (let nm = 100; nm < 100000; nm += 2) {
      const p = planck(nm + 1) * 2;
      tot += p;
      if (nm >= 380 && nm < 750) vis += p;
    }
    const pct = Math.round((100 * vis) / tot);
    const b = F(700, 318, 'The spectrum of a filament lamp at 2500 degrees Celsius: a broad hump that peaks in the infrared near ' + Math.round(peakNm / 10) * 10 + ' nanometers. Only about ' + pct + ' percent of the radiated power lies in the visible band from 380 to 750 nanometers. A red LED, for comparison, emits a single narrow band about 20 nanometers wide at 630 nanometers');
    const C = b.C;
    const P = b.plot({ x: 62, y: 46, w: 600, h: 200, x0: 0, x1: 3000, y0: 0, y1: 1.12 });
    const area = (a, z, q) => {
      const pts = [[P.X(a), P.Y(0)]];
      for (let nm = a; nm <= z; nm += 10) pts.push([P.X(nm), P.Y(planck(nm) / pk)]);
      pts.push([P.X(z), P.Y(0)]);
      b.poly(pts, q);
    };
    area(750, 3000, { fill: C.analog, c: 'none', w: 0, fop: 0.13 });
    area(380, 750, { fill: 'var(--c-glow)', c: 'none', w: 0, fop: 0.75 });
    P.xticks([0, 500, 1000, 1500, 2000, 2500, 3000], null, { grid: false });
    P.axes();
    P.curve((nm) => planck(nm) / pk, 150, 3000, { c: C.analog, w: 2.6, n: 200 });
    // a red LED: Gaussian band, 20 nm wide at half height, drawn to the same peak height
    P.curve((nm) => Math.exp(-0.5 * Math.pow((nm - 630) / 8.5, 2)), 590, 670, { c: C.accent, w: 2.4, n: 80 });
    b.line(P.X(380), P.Y(0), P.X(380), P.Y(1.08), { c: C.muted, w: 1.2, dash: '4 4' });
    b.line(P.X(750), P.Y(0), P.X(750), P.Y(1.08), { c: C.muted, w: 1.2, dash: '4 4' });
    b.text(P.X(565), 36, 'visible', { sz: 12.5, b: 1 });
    b.text(P.X(190), 36, 'ultraviolet', { sz: 12.5, c: C.muted });
    b.text(P.X(1900), 36, 'infrared', { sz: 12.5, b: 1, c: C.analog });
    b.text(P.X(1800), P.Y(1.02), 'filament at 2500 °C', { sz: 13, b: 1, c: C.analog, a: 'l' });
    b.text(P.X(1800), P.Y(1.02) + 17, (100 - pct) + ' % of its power is infrared (heat),', { sz: 12.5, c: C.muted, a: 'l' });
    b.text(P.X(1800), P.Y(1.02) + 34, 'only ' + pct + ' % is visible light', { sz: 12.5, c: C.muted, a: 'l' });
    b.text(P.X(840), P.Y(0.36), 'red LED:', { sz: 13, b: 1, c: C.accent, a: 'l' });
    b.text(P.X(840), P.Y(0.36) + 17, 'one band, 20 nm wide', { sz: 12.5, c: C.accent, a: 'l' });
    b.arrow(P.X(830), P.Y(0.36) - 4, P.X(652), P.Y(0.36) - 4, { c: C.accent, w: 1.5, head: 7 });
    b.text(P.X(3000), 292, 'wavelength (nm)', { sz: 12.5, a: 'r' });
    b.text(62, 292, 'power per nanometer, each curve scaled to its own peak', { sz: 12, a: 'l', c: C.muted });
    return b.svg();
  }

  // Three ways to set an LED's current: a series resistor, a constant-current driver, and PWM.
  function ledDriveSvg() {
    const b = F(760, 292, 'Three ways to set LED current. (a) LEDs in series with a resistor: the resistor drops whatever part of the supply voltage the LEDs do not, and that voltage divided by the resistance is the current. (b) The same LEDs with a constant-current driver that holds 20 milliamps and lets the voltage across the LEDs settle where they need it. (c) Pulse-width modulation: the current switches between 0 and 20 milliamps and is on for 25 percent of each period, so the average is 5 milliamps');
    const C = b.C;
    b.panel(8, 8, 242, 276, '(a) Series resistor');
    b.panel(258, 8, 244, 276, '(b) Constant-current driver');
    b.panel(510, 8, 242, 276, '(c) PWM dimming');
    // (a)
    let x = 104;
    b.supply(x, 58, 'V_S');
    b.res(x, 63, x, 113);
    [113, 145, 177].forEach((y) => b.diode(x, y, x, y + 32, { kind: 'led', fill: C.panel }));
    b.gnd(x, 209);
    b.text(x + 18, 85, 'R', { sz: 13.5, a: 'l' });
    b.text(x + 18, 102, 'V_S − nV_F', { sz: 13, a: 'l', b: 1, c: C.analog });
    b.wire([[x + 22, 119], [x + 28, 119], [x + 28, 203], [x + 22, 203]], { c: C.accent, w: 1.5 });
    b.text(x + 36, 158, 'nV_F', { sz: 13, a: 'l', b: 1, c: C.accent });
    b.text(x + 36, 175, 'n LEDs', { sz: 12.5, a: 'l', c: C.muted });
    b.text(129, 267, 'I = (V_S − nV_F) / R', { sz: 13, b: 1, c: C.analog });
    // (b)
    x = 354;
    b.supply(x, 58, 'V_S');
    [63, 95, 127].forEach((y) => b.diode(x, y, x, y + 32, { kind: 'led', fill: C.panel }));
    b.isrc(x, 159, x, 209, { c: C.analog });
    b.gnd(x, 209);
    b.wire([[x + 22, 69], [x + 28, 69], [x + 28, 153], [x + 22, 153]], { c: C.accent, w: 1.5 });
    b.text(x + 36, 108, 'nV_F,', { sz: 13, a: 'l', b: 1, c: C.accent });
    b.text(x + 36, 125, 'whatever', { sz: 12.5, a: 'l', c: C.muted });
    b.text(x + 36, 141, 'the LEDs need', { sz: 12.5, a: 'l', c: C.muted });
    b.text(x + 24, 189, 'driver', { sz: 13, a: 'l' });
    b.text(380, 267, 'I = 20 mA, held by the driver', { sz: 13, b: 1, c: C.analog });
    // (c)
    const P = b.plot({ x: 578, y: 66, w: 156, h: 136, x0: 0, x1: 4, y0: 0, y1: 24 });
    P.yticks([0, 5, 20], (v) => v + ' mA');
    P.axes();
    const pts = [];
    for (let k = 0; k < 4; k++) pts.push([k, 0], [k, 20], [k + 0.25, 20], [k + 0.25, 0]);
    pts.push([4, 0]);
    P.path(pts, { c: C.analog, w: 2.4 });
    P.path([[0, 5], [4, 5]], { c: C.accent, w: 2, dash: '6 4' });
    b.dim(P.X(1), 52, P.X(2), 52, 'one period', { dy: -6, sz: 12 });
    b.text(P.X(4), 222, 'time', { sz: 12.5, a: 'r', c: C.muted });
    b.text(P.X(0), 222, 'LED current', { sz: 12.5, a: 'l', c: C.analog });
    b.text(631, 250, 'on 25 % of the time', { sz: 12.5, c: C.muted });
    b.text(631, 267, 'average = 5 mA', { sz: 13, b: 1, c: C.accent });
    return b.svg();
  }

  // The worked example "Three white LEDs from 12 V": the circuit as given, and (solved) with its voltages, current and power split.
  function ledStringSvg(solved) {
    const b = F(solved ? 600 : 330, 250, solved
      ? 'The solved circuit: a 150 ohm resistor and three white LEDs in series on 12 volts. The resistor drops 2.7 volts and the LEDs 9.3 volts, and 18 milliamps flow. Of the 216 milliwatts taken from the supply, 167 milliwatts, 77 percent, go to the LEDs and 49 milliwatts to the resistor'
      : 'The circuit of the example: a 12 volt supply, an unknown resistor R and three white LEDs of 3.1 volts each in series, to run at about 20 milliamps');
    const C = b.C;
    const x = 96;
    b.supply(x, 30, '+12 V');
    b.res(x, 35, x, 91);
    [91, 125, 159].forEach((y) => b.diode(x, y, x, y + 34, { kind: 'led', fill: C.panel }));
    b.gnd(x, 193);
    b.wire([[x + 22, 97], [x + 28, 97], [x + 28, 187], [x + 22, 187]], { c: C.accent, w: 1.5 });
    if (solved) {
      b.text(x + 18, 60, '150 Ω', { sz: 13, a: 'l' });
      b.text(x + 18, 77, '2.7 V', { sz: 13, a: 'l', b: 1, c: C.analog });
      b.text(x + 36, 139, '9.3 V', { sz: 13, a: 'l', b: 1, c: C.accent });
      b.text(x + 36, 156, '3 × 3.1 V', { sz: 12.5, a: 'l', c: C.muted });
      b.text(x + 30, 236, 'I = 2.7 V / 150 Ω = 18 mA', { sz: 13, b: 1, c: C.analog });
      // where the supply's 216 mW goes
      const bx = 300, bw = 270, by = 96, share = 9.3 / 12;
      b.text(bx, by - 14, 'Where the supply’s 216 mW goes', { sz: 13, a: 'l', b: 1 });
      b.rect(bx, by, bw * share, 26, { fill: C.accent, c: C.accent, w: 1.5, fop: 0.85 });
      b.rect(bx + bw * share, by, bw * (1 - share), 26, { fill: C.analog, c: C.analog, w: 1.5, fop: 0.85 });
      b.text(bx, by + 46, 'LEDs: 167 mW, 77 %', { sz: 13, a: 'l', b: 1, c: C.accent });
      b.text(bx + bw, by + 46, 'resistor: 49 mW', { sz: 13, a: 'r', b: 1, c: C.analog });
      b.text(bx, by + 76, 'At 13 V the resistor would drop 3.7 V:', { sz: 12.5, a: 'l', c: C.muted });
      b.text(bx, by + 93, '25 mA, more than a third up', { sz: 12.5, a: 'l', c: C.muted });
    } else {
      b.text(x + 18, 68, 'R = ?', { sz: 13.5, a: 'l', b: 1, c: C.accent });
      b.text(x + 36, 139, '3.1 V each', { sz: 13, a: 'l' });
      b.text(x + 36, 156, 'white LEDs', { sz: 12.5, a: 'l', c: C.muted });
      b.text(x + 30, 236, 'wanted: about 20 mA', { sz: 13, c: C.analog, b: 1 });
    }
    return b.svg();
  }

  // Three ways to turn light into a voltage: an LDR divider, a photodiode into a transimpedance amplifier,
  // a phototransistor with a collector resistor.
  function detectorsSvg() {
    const b = F(760, 300, 'Three light sensors: (a) a photoresistor at the top of a divider with a 10 kilohm resistor to ground, output at the middle; (b) a photodiode from a minus 5 volt supply to the inverting input of an op-amp with feedback resistor Rf, so the output is the photocurrent times Rf; (c) a phototransistor with a load resistor from plus 5 volts, output at the collector');
    const C = b.C;
    b.panel(8, 8, 242, 284, '(a) Photoresistor divider');
    b.panel(258, 8, 244, 284, '(b) Photodiode and op-amp');
    b.panel(510, 8, 242, 284, '(c) Phototransistor');
    // (a) LDR on top, 10 kΩ to ground
    let x = 104;
    b.supply(x, 58, '+5 V');
    b.res(x, 63, x, 143, { len: 40 });
    b.circle(x, 103, 27, { c: C.ink, w: 1.6 });
    b.light(x - 27, 90, 0.5, { len: 20 });
    b.text(x + 36, 107, 'LDR', { sz: 13, a: 'l', b: 1 });
    b.dot(x, 150);
    b.line(x, 143, x, 150);
    b.wire([[x, 150], [196, 150]]);
    b.term(200, 150, { c: C.accent });
    b.text(200, 137, 'V_{out}', { sz: 13.5, b: 1, c: C.accent });
    b.res(x, 150, x, 222);
    b.text(x + 16, 191, '10 kΩ', { sz: 13, a: 'l' });
    b.gnd(x, 222);
    b.text(129, 277, 'more light: V_{out} rises', { sz: 13, c: C.muted });
    // (b) photodiode (reverse-biased from −5 V) into a transimpedance amplifier
    const oa = b.opamp(362, 150, { h: 84 });
    const nx = 312;
    b.wire([oa.inv, [nx, oa.inv[1]]]);
    b.dot(nx, oa.inv[1]);
    b.wire([[nx, oa.inv[1]], [nx, 76], [346, 76]]);
    b.res(346, 76, 426, 76);
    b.wire([[426, 76], [462, 76], [462, 150]]);
    b.wire([oa.out, [478, 150]], { c: C.accent });
    b.dot(462, 150);
    b.term(482, 150, { c: C.accent });
    b.text(480, 137, 'V_{out}', { sz: 13.5, b: 1, c: C.accent });
    b.text(386, 100, 'R_f', { sz: 13.5 });
    b.arrow(418, 58, 354, 58, { c: C.analog, w: 2 });
    b.text(386, 50, 'I_p', { sz: 13.5, b: 1, c: C.analog });
    b.diode(nx, 232, nx, oa.inv[1], { kind: 'photo', side: -1, fill: C.panel });
    b.supply(nx, 236, '−5 V');
    b.wire([oa.non, [342, oa.non[1]], [342, 200]]);
    b.gnd(342, 200);
    b.text(380, 277, 'V_{out} = I_p R_f', { sz: 13, c: C.muted });
    // (c) phototransistor with a load resistor
    x = 616;
    b.supply(x, 58, '+5 V');
    b.res(x, 63, x, 133);
    b.text(x + 16, 102, 'R_L', { sz: 13.5, a: 'l' });
    const pt = b.npn(x - 9.9, 184, { photo: true });
    b.line(x, 133, pt.c[0], pt.c[1]);
    b.dot(x, 140);
    b.wire([[x, 140], [706, 140]]);
    b.term(710, 140, { c: C.accent });
    b.text(708, 127, 'V_{out}', { sz: 13.5, b: 1, c: C.accent });
    b.gnd(pt.e[0], pt.e[1]);
    b.text(631, 277, 'more light: V_{out} falls', { sz: 13, c: C.muted });
    return b.svg();
  }

  // A photodiode's I–V curves in the dark and in light, with its two ways of working marked.
  function photodiodeIvSvg() {
    const b = F(680, 344, 'Current against voltage for a silicon photodiode in the dark and with 20 and 60 microwatts of light. Light shifts the whole diode curve down by the photocurrent, 10 and 30 microamps. With reverse bias (photoconductive mode) the current equals minus the photocurrent whatever the voltage. With no bias (photovoltaic mode) the lit diode produces about 0.3 volts of its own');
    const C = b.C;
    const P = b.plot({ x: 70, y: 44, w: 560, h: 240, x0: -2, x1: 0.6, y0: -40, y1: 20 });
    const I0 = 1e-4, VT = 0.02585; // µA
    const cur = (v, ip) => I0 * (Math.exp(v / VT) - 1) - ip;
    b.rect(P.X(-2), P.Y(0), P.X(0) - P.X(-2), P.Y(-40) - P.Y(0), { fill: C.accent, c: 'none', w: 0, fop: 0.07 });
    b.rect(P.X(0), P.Y(0), P.X(0.6) - P.X(0), P.Y(-40) - P.Y(0), { fill: C.good, c: 'none', w: 0, fop: 0.12 });
    P.xticks([-2, -1.5, -1, -0.5, 0, 0.5], (v) => String(v).replace('-', '−'), { grid: false });
    P.yticks([-40, -30, -20, -10, 0, 10, 20], (v) => String(v).replace('-', '−'), { grid: false });
    P.axes();
    b.line(P.X(-2), P.Y(0), P.X(0.6), P.Y(0), { c: C.ink, w: 1.2 });
    b.line(P.X(0), P.Y(-40), P.X(0), P.Y(20), { c: C.ink, w: 1.2 });
    [[0, C.muted, 2], [10, C.analog, 2.6], [30, C.analog, 2.6]].forEach(([ip, col, w]) => {
      const pts = [];
      for (let k = 0; k <= 520; k++) {
        const v = -2 + (2.6 * k) / 520;
        const i = cur(v, ip);
        if (i > 20) { // end the curve exactly on the top edge of the plot
          const vEnd = VT * Math.log((20 + ip) / I0 + 1);
          pts.push([vEnd, 20]);
          break;
        }
        pts.push([v, i]);
      }
      P.path(pts, { c: col, w });
      if (ip) b.circle(P.X(VT * Math.log(ip / I0 + 1)), P.Y(0), 4, { c: C.good, fill: C.bg, w: 2 });
    });
    b.text(P.X(-1.95), P.Y(0) - 8, 'dark', { sz: 12.5, a: 'l', c: C.muted, b: 1 });
    b.text(P.X(-1.95), P.Y(-10) - 8, '20 µW of light: I_p = 10 µA', { sz: 12.5, a: 'l', c: C.analog, b: 1 });
    b.text(P.X(-1.95), P.Y(-30) - 8, '60 µW of light: I_p = 30 µA', { sz: 12.5, a: 'l', c: C.analog, b: 1 });
    b.text(P.X(-1.0), P.Y(-18), 'photoconductive mode: reverse bias', { sz: 12.5, c: C.accent, b: 1 });
    b.text(P.X(-1.0), P.Y(-18) + 17, 'the current is −I_p whatever the voltage', { sz: 12.5, c: C.accent });
    b.text(P.X(0.3), P.Y(-35), 'photovoltaic', { sz: 12.5, c: C.good, b: 1 });
    b.text(P.X(0.3), P.Y(-35) + 16, 'mode: no bias', { sz: 12.5, c: C.good, b: 1 });
    b.text(P.X(-0.06), P.Y(11), 'open circuit: about 0.3 V', { sz: 12.5, a: 'r', c: C.good, b: 1 });
    b.arrow(P.X(-0.04), P.Y(9), P.X(0.275), P.Y(1.5), { c: C.good, w: 1.5, head: 7 });
    b.text(P.X(0.6), 320, 'diode voltage (V)', { sz: 12.5, a: 'r' });
    b.text(70, 34, 'diode current (µA)', { sz: 12.5, a: 'l' });
    return b.svg();
  }

  // A 36-cell panel with bypass diodes and a blocking diode charging a battery; and where the battery puts the operating point.
  function solarPanelSvg() {
    const sol = K.solar({ G: 1000, T: 25, ns: 36, np: 1 });
    const Vb = 13;
    const Ib = sol.I(Vb);
    const r3 = (v) => K.sig(v, 3);
    const b = F(760, 324, 'Left: a solar panel of 36 cells in three groups of 12, each group with a bypass diode across it, charging a 12 volt battery through a blocking diode. The middle group is shaded, so the current of the other groups goes around it through its bypass diode. Right: the panel’s current–voltage curve. Connected straight to a 13 volt battery it delivers ' + r3(Vb * Number(r3(Ib))) + ' watts; at its maximum power point of ' + r3(sol.Vmp) + ' volts it would deliver ' + r3(sol.Pmp) + ' watts');
    const C = b.C;
    b.panel(8, 8, 330, 308, 'A shaded group is bypassed');
    b.panel(346, 8, 406, 308, 'A battery holds the panel below its best voltage');
    // the string: three groups of 12 cells, + at the top
    const x = 96, xd = 196, ys = [76, 128, 180, 232];
    b.rect(x - 24, ys[1] + 7, 48, 38, { fill: C.muted, c: 'none', w: 0, fop: 0.28, r: 4 });
    for (let k = 0; k < 3; k++) {
      b.bat(x, ys[k], x, ys[k + 1], { plus: false });
      const on = k === 1;
      b.diode(xd, ys[k + 1], xd, ys[k], { fill: on ? C.good : C.bg, c: on ? C.good : C.ink });
      b.text((x + xd) / 2 + 2, (ys[k] + ys[k + 1]) / 2 + 4.5, on ? 'shaded' : '12 cells', { sz: 12.5, c: on ? C.muted : C.ink, b: on ? 0 : 1 });
      if (!on) b.light(x - 22, (ys[k] + ys[k + 1]) / 2 - 6, 0.5, { len: 20 });
    }
    ys.forEach((y) => b.line(x, y, xd, y));
    [ys[1], ys[2]].forEach((y) => { b.dot(x, y); b.dot(xd, y); });
    b.dot(xd, ys[0]);
    b.dot(xd, ys[3]);
    // blocking diode and battery
    b.diode(xd, ys[0], 286, ys[0], { fill: C.good, c: C.good, s: 10 });
    b.wire([[286, ys[0]], [300, ys[0]]]);
    b.bat(300, ys[0], 300, ys[3]);
    b.line(xd, ys[3], 300, ys[3]);
    b.text(241, ys[0] - 20, 'blocking diode', { sz: 12.5, c: C.good, b: 1 });
    b.text(280, 150, '12 V', { sz: 13, a: 'r', b: 1 });
    b.text(280, 167, 'battery', { sz: 12.5, a: 'r', c: C.muted });
    b.text(xd, 262, 'bypass diodes', { sz: 12.5, b: 1 });
    b.text(173, 282, 'the lit groups’ current goes around the shaded one', { sz: 12.5, c: C.analog });
    b.text(173, 299, 'through its bypass diode (green)', { sz: 12.5, c: C.analog });
    // the current's path
    b.flow(146, ys[2], 1, 0);
    b.flow(146, ys[1], -1, 0);
    b.flow(146, ys[0], 1, 0);
    b.flow(250, ys[3], -1, 0);
    b.flow(146, ys[3], -1, 0);
    // I–V curve with the battery's operating point and the maximum power point
    const P = b.plot({ x: 402, y: 62, w: 322, h: 196, x0: 0, x1: 25, y0: 0, y1: 1.6 });
    b.rect(P.X(0), P.Y(Ib), P.X(Vb) - P.X(0), P.Y(0) - P.Y(Ib), { fill: C.analog, c: 'none', w: 0, fop: 0.16 });
    P.xticks([0, 5, 10, 15, 20, 25], null, { grid: false });
    P.yticks([0, 0.5, 1, 1.5], null, { grid: false });
    P.axes();
    b.wire([[P.X(0), P.Y(sol.Imp)], [P.X(sol.Vmp), P.Y(sol.Imp)], [P.X(sol.Vmp), P.Y(0)]], { c: C.accent, w: 1.5, dash: '5 4' });
    P.curve((v) => sol.I(v), 0, sol.Voc, { c: C.ink, w: 2.6, n: 200 });
    b.line(P.X(Vb), P.Y(0), P.X(Vb), P.Y(Ib), { c: C.analog, w: 2 });
    b.circle(P.X(Vb), P.Y(Ib), 4.5, { c: C.analog, fill: C.bg, w: 2.4 });
    b.circle(P.X(sol.Vmp), P.Y(sol.Imp), 4.5, { c: C.accent, fill: C.accent, w: 2 });
    b.text(P.X(Vb / 2), P.Y(0.62), 'straight to a 13 V battery', { sz: 12.5, c: C.analog, b: 1 });
    b.text(P.X(Vb / 2), P.Y(0.62) + 17, '13 V × ' + r3(Ib) + ' A = ' + r3(Vb * Number(r3(Ib))) + ' W', { sz: 12.5, c: C.analog });
    b.text(P.X(25), P.Y(1.5), 'maximum power point', { sz: 12.5, c: C.accent, b: 1, a: 'r' });
    b.text(P.X(25), P.Y(1.5) + 17, r3(sol.Pmp) + ' W at ' + r3(sol.Vmp) + ' V', { sz: 12.5, c: C.accent, a: 'r' });
    b.text(P.X(25), 296, 'panel voltage (V)', { sz: 12.5, a: 'r' });
    b.text(402, 52, 'current (A)', { sz: 12.5, a: 'l' });
    return b.svg();
  }

  // The worked example: a 24 V proximity switch read by a 3.3 V microcontroller through an optocoupler.
  function optoInterfaceSvg(solved) {
    const b = F(730, 290, solved
      ? 'The solved circuit. On the left, a 24 volt supply, a proximity switch and a 4.7 kilohm resistor feed the LED of an optocoupler with 4.85 milliamps. On the right, across the isolation gap, the phototransistor pulls a microcontroller input low; a 4.7 kilohm resistor to 3.3 volts pulls it high when the switch is off. The two sides have separate grounds'
      : 'The circuit of the example. On the left, a 24 volt supply, a proximity switch and an unknown resistor R1 feed the LED of an optocoupler, which drops 1.2 volts and should carry about 5 milliamps. On the right, across the isolation gap, the phototransistor, with a current transfer ratio of at least 50 percent, must pull a microcontroller input low against an unknown pull-up resistor RL to 3.3 volts. The two sides have separate grounds');
    const C = b.C;
    const y = 112;
    // 24 V side
    b.supply(34, y, '+24 V', { a: 'top' });
    b.sw(38, y, 112, y);
    b.text(72, y + 26, 'proximity', { sz: 12.5, c: C.muted });
    b.text(72, y + 42, 'switch (on)', { sz: 12.5, c: C.muted });
    b.res(112, y, 200, y);
    b.text(156, y - 16, solved ? 'R_1 4.7 kΩ' : 'R_1 = ?', solved ? { sz: 13 } : { sz: 13.5, b: 1, c: C.accent });
    b.wire([[200, y], [252, y], [252, y + 12]]);
    b.flow(226, y, 1, 0);
    b.text(160, y + 28, solved ? 'I_F = 4.85 mA' : 'I_F ≈ 5 mA', { sz: 13, b: 1, c: C.analog });
    if (!solved) {
      b.text(160, y + 64, 'LED: V_F = 1.2 V', { sz: 12.5, c: C.muted });
      b.text(322, 248, 'CTR at least 50 %', { sz: 12.5, c: C.muted });
    }
    b.diode(252, y + 12, 252, y + 70, { kind: 'led', side: -1, fill: C.panel });
    b.wire([[252, y + 70], [252, 232], [38, 232]]);
    b.term(34, 232);
    b.text(46, 222, '0 V of the 24 V side', { sz: 12.5, a: 'l', c: C.muted });
    // the package
    b.box(214, 92, 216, 116, { c: C.muted, dash: '6 5', r: 10 });
    b.text(322, 80, 'optocoupler', { sz: 13, b: 1 });
    b.line(322, 100, 322, 200, { c: C.accent, w: 1.6, dash: '4 4' });
    b.text(322, 226, 'isolation gap', { sz: 12.5, c: C.accent, b: 1 });
    // 3.3 V side
    const pt = b.npn(384, y + 42, { photo: true });
    b.wire([pt.c, [pt.c[0], y], [520, y]]);
    b.supply(520, 44, '+3.3 V');
    b.res(520, 49, 520, y);
    if (solved) {
      b.text(504, 78, 'R_L', { sz: 13, a: 'r' });
      b.text(504, 95, '4.7 kΩ', { sz: 13, a: 'r' });
    } else b.text(504, 86, 'R_L = ?', { sz: 13.5, a: 'r', b: 1, c: C.accent });
    b.dot(520, y);
    b.wire([[520, y], [606, y]], { c: C.accent });
    b.block(606, y - 24, 110, 48, 'MCU input', null, { c: C.accent, tc: C.accent });
    b.wire([pt.e, [pt.e[0], 244]]);
    b.gnd(pt.e[0], 244);
    b.text(pt.e[0] + 18, 262, 'logic ground', { sz: 12.5, a: 'l', c: C.muted });
    if (solved) {
      b.text(536, y + 48, 'switch on: about 0.2 V, low', { sz: 12.5, a: 'l', c: C.accent, b: 1 });
      b.text(536, y + 65, 'switch off: 3.3 V, high', { sz: 12.5, a: 'l', c: C.muted });
      b.text(536, y + 92, 'I_C: 0.66 mA needed,', { sz: 12.5, a: 'l', c: C.analog });
      b.text(536, y + 109, 'at least 2.4 mA on offer', { sz: 12.5, a: 'l', c: C.analog });
    } else {
      b.text(536, y + 48, 'must go hard low', { sz: 12.5, a: 'l', c: C.accent, b: 1 });
      b.text(536, y + 65, 'when the switch is on', { sz: 12.5, a: 'l', c: C.accent, b: 1 });
    }
    return b.svg();
  }

  // Opto-triac driving a power triac: the microcontroller side and the AC-line side share no wire.
  function optoTriacSvg() {
    const b = F(740, 286, 'An opto-triac driver: a microcontroller pin drives the infrared LED through 270 ohms. Across the isolation barrier a light-sensitive diac, fed from the AC line side through 180 ohms, triggers the gate of a power triac that switches the load between hot and neutral');
    const C = b.C;
    // low-voltage side: MCU pin → 270 Ω → LED → ground
    b.supply(30, 104, 'MCU pin', { a: 'top' });
    b.res(34, 104, 150, 104);
    b.text(92, 88, '270 Ω', { sz: 13 });
    b.wire([[150, 104], [186, 104], [186, 112]]);
    b.diode(186, 112, 186, 168, { kind: 'led', side: -1, fill: C.panel });
    b.wire([[186, 168], [186, 228]]);
    b.gnd(186, 228);
    // the package and its isolation barrier
    b.box(152, 74, 156, 138, { c: C.muted, dash: '6 5', r: 10 });
    b.text(230, 62, 'opto-triac driver', { sz: 13, b: 1 });
    b.line(230, 84, 230, 184, { c: C.accent, w: 1.6, dash: '4 4' });
    b.text(230, 203, 'isolation', { sz: 12.5, c: C.accent, b: 1 });
    b.triac(272, 106, 174, { diac: true, fill: C.panel });
    // AC-line side (120 V): hot → load → triac (MT2 at the top) → neutral; the opto-diac feeds the gate from MT2 through 180 Ω
    // (170 V peak / 180 Ω = 0.94 A, inside the 1 A peak rating of common opto-triac drivers)
    b.wire([[696, 56], [486, 56], [486, 80]]);
    b.lamp(486, 93, 13);
    b.text(508, 98, 'load', { sz: 13, a: 'l' });
    b.line(486, 106, 486, 134);
    const tr = b.triac(486, 134, 204, { fill: C.panel });
    b.text(512, 174, 'power triac', { sz: 13, a: 'l' });
    b.wire([[486, 204], [486, 248], [696, 248]]);
    b.term(700, 56);
    b.text(706, 42, 'hot, 120 V AC', { sz: 13, a: 'r', c: C.bad, b: 1 });
    b.term(700, 248);
    b.text(706, 234, 'neutral', { sz: 13, a: 'r', c: C.muted });
    b.wire([[272, 106], [272, 92], [330, 92]]);
    b.res(330, 92, 420, 92);
    b.text(375, 76, '180 Ω', { sz: 13 });
    b.wire([[420, 92], [448, 92], [448, 120], [486, 120]]);
    b.dot(486, 120);
    b.wire([[272, 174], [272, 228], [tr.gate[0], 228], tr.gate]);
    b.text(364, 246, 'gate', { sz: 12.5, c: C.muted });
    b.text(92, 268, 'low-voltage side', { sz: 12.5, c: C.muted });
    b.text(560, 276, 'AC line side: dangerous', { sz: 12.5, c: C.bad, b: 1 });
    return b.svg();
  }

  // Light trapped in a fiber by total internal reflection; single-mode and multi-mode cross-sections.
  function fibreSvg() {
    const b = F(700, 330, 'An optical fiber: a ray of light zig-zags along a glass core of refractive index 1.48, reflecting totally at the boundary with the cladding of index 1.46 because it meets it beyond the critical angle. Below, cross-sections: single-mode fiber has a 9 micrometer core, multi-mode a 50 or 62.5 micrometer core, both in 125 micrometer cladding');
    const C = b.C;
    const x0 = 30, x1 = 500, y0 = 52, y1 = 128;
    b.rect(x0, y0 - 24, x1 - x0, 24, { fill: C.panel, c: C.muted, w: 1.4 });
    b.rect(x0, y1, x1 - x0, 24, { fill: C.panel, c: C.muted, w: 1.4 });
    b.rect(x0, y0, x1 - x0, y1 - y0, { fill: 'var(--c-glow)', c: 'none', w: 0, fop: 0.32 });
    b.text(x1 + 12, y0 - 8, 'cladding, n_2 = 1.46', { a: 'l', sz: 13, c: C.muted });
    b.text(x1 + 12, (y0 + y1) / 2 + 5, 'core, n_1 = 1.48', { a: 'l', sz: 13, b: 1 });
    b.text(x1 + 12, y1 + 17, 'cladding', { a: 'l', sz: 13, c: C.muted });
    // a ray zig-zagging along, stopped short of the end
    const pts = [[x0, 108]];
    let x = x0, y = 108, up = true;
    const xe = x1 - 12;
    for (;;) {
      const ny = up ? y0 : y1;
      const nx = x + Math.abs(ny - y) * 2.3;
      if (nx > xe) {
        pts.push([xe, y + ((ny - y) * (xe - x)) / (nx - x)]);
        break;
      }
      pts.push([nx, ny]);
      x = nx;
      y = ny;
      up = !up;
    }
    const pe = pts[pts.length - 1], pb = pts[pts.length - 2];
    b.wire(pts.slice(0, -1), { c: C.analog, w: 2.6 });
    b.arrow(pb[0], pb[1], pe[0], pe[1], { c: C.analog, w: 2.6, head: 11 });
    // the angle at the reflection on the lower wall, measured from the normal (drawn up into the core)
    const rx = pts[2][0], ry = pts[2][1];
    const ux = pts[1][0] - rx, uy = pts[1][1] - ry, un = Math.hypot(ux, uy);
    b.line(rx, ry, rx, ry - 62, { c: C.ink, w: 1.4, dash: '4 4' });
    b.text(rx + 8, ry - 48, 'normal', { a: 'l', sz: 12.5, c: C.muted });
    b.path('M' + rx + ',' + (ry - 30) + ' A30,30 0 0 0 ' + (rx + (30 * ux) / un).toFixed(1) + ',' + (ry + (30 * uy) / un).toFixed(1), { c: C.accent, w: 2 });
    b.text(rx - 18, ry - 36, 'θ', { sz: 15, b: 1, c: C.accent });
    b.text(x0, 176, 'θ is larger than the critical angle, so all of the light is reflected', { a: 'l', sz: 12.5, c: C.accent });
    // cross-sections, to one scale: 125 µm cladding, 9 µm and 50 µm cores
    const cs = (cx, rCore, label, sub) => {
      b.circle(cx, 244, 40, { c: C.muted, w: 1.5, fill: C.panel });
      b.circle(cx, 244, rCore, { c: C.analog, w: 1.5, fill: 'var(--c-glow)' });
      b.text(cx, 304, label, { sz: 13, b: 1 });
      b.text(cx, 321, sub, { sz: 12.5, c: C.muted });
    };
    cs(170, 2.9, 'single-mode', 'core about 9 µm, laser light');
    cs(450, 16, 'multi-mode', 'core 50 or 62.5 µm');
    b.dim(270, 204, 270, 284, null);
    b.line(212, 204, 276, 204, { c: C.muted, w: 1, dash: '3 3' });
    b.line(212, 284, 276, 284, { c: C.muted, w: 1, dash: '3 3' });
    b.text(280, 240, 'cladding', { a: 'l', sz: 12.5, c: C.muted });
    b.text(280, 256, '125 µm', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

  EL.lesson({
    id: 'optoelectronics',
    subcategory: 'semiconductors',
    title: 'Optoelectronics: light in, light out',
    summary: 'Photons and why an LED’s color sets its voltage; lamps and LED drivers; photoresistors, photodiodes and phototransistors; solar cells and their maximum power point; optocouplers and optical fiber.',
    level: 'intermediate',
    minutes: 65,
    objectives: [
      'Work out a photon’s energy and frequency from its wavelength, and relate it to an LED’s forward voltage',
      'Drive LEDs with a series resistor, a constant-current source or PWM, and compare them with lamps',
      'Choose between a photoresistor, a photodiode and a phototransistor for a light-sensing job and turn their output into a voltage',
      'Read a solar cell’s I–V curve: short-circuit current, open-circuit voltage, maximum power point and fill factor',
      'Use the current transfer ratio to design an optocoupler interface, and explain how optical fiber guides light',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 5, Optoelectronics (5.1 a little lecture on photons, 5.2 lamps, 5.3 light-emitting diodes, 5.4 photoresistors, 5.5 photodiodes, 5.6 solar cells, 5.7 phototransistors, 5.8 photothyristors, 5.9 optoisolators, 5.10 optical fiber)' },
      { book: 'kleitz', where: 'Chapter 11, Practical Considerations for Digital Design (11-6 Practical Input and Output Considerations: optocouplers)' },
      { book: 'floyd', where: 'Chapter 16, section 16-6 Special-Purpose Diodes (LEDs and photodiodes); Chapter 2, section 2-3 Voltage (solar cells)' },
      { book: 'grob', where: 'Chapter 27, section 27-7 Special Diodes (LEDs); Chapter 12, section 12-5 Additional Types of Secondary Cells (solar cells)' },
    ],
    tags: ['photon', 'LED', 'photoresistor', 'photodiode', 'phototransistor', 'solar cell', 'optocoupler', 'optical fiber'],
    blocks: [
      { type: 'text', md:
        'Point a TV remote at your phone’s camera and press a button: the camera sees a flickering light your eyes cannot. Inside the remote an infrared LED turns pulses of current into pulses of light; in the TV a photodiode turns them back into current. That round trip — **electricity to light and light to electricity** — is what optoelectronics is about.\n\n' +
        'Light comes in packets called [[photon|photons]], and nearly everything in this lesson comes down to one question: *does a photon have enough energy to move an electron across a band gap?* In an LED an electron falling across the gap gives out a photon; in a light sensor a photon arriving lifts an electron across it and makes a current. The devices differ in what they do with that electron.' },
      { type: 'table', head: ['Direction', 'Devices', 'Typical jobs'], rows: [
        ['Electricity → light', 'Lamps, LEDs, laser diodes', 'Lighting, indicators, displays, remote controls, fiber transmitters'],
        ['Light → electricity', 'Photoresistors, photodiodes, phototransistors, solar cells', 'Light meters, dusk switches, fiber receivers, power from the sun'],
        ['Both, in one package or link', 'Optocouplers, optical fiber links', 'Isolating circuits, switching AC line loads from logic, long-distance data'],
      ] },

      { type: 'text', md:
        '## Photons: energy, frequency and color\n\n' +
        'Light is an electromagnetic wave, but it is absorbed and emitted in whole packets. Each photon carries an energy set only by its frequency — or, since $c = f\\lambda$, by its wavelength. Blue light has short waves and energetic photons; red has longer waves and weaker photons; infrared weaker still.' },
      { type: 'formula', tex: 'E = hf = \\frac{hc}{\\lambda} \\qquad E\\,(\\text{eV}) \\approx \\frac{1240}{\\lambda\\,(\\text{nm})}', where: [
        ['E', 'energy of one photon (J, or electronvolts: 1 eV = 1.602 × 10⁻¹⁹ J)'],
        ['h', 'Planck’s constant, 6.626 × 10⁻³⁴ J·s'],
        ['f', 'frequency of the light (Hz)'],
        ['c', 'speed of light, 3.00 × 10⁸ m/s'],
        ['\\lambda', 'wavelength (m; the shortcut uses nanometers)'],
      ] },
      { type: 'text', md:
        'An electronvolt is the energy one electron gains crossing one volt — which is why it links photons to circuits so neatly. To make a 2 eV photon, an electron has to lose 2 eV across the LED’s [[band gap]], so it must first be pushed up by roughly 2 V. **The color of an LED sets its forward voltage**: about 1.2–1.5 V for infrared, 1.8–2.2 V for red to yellow, and 3 V or more for blue, white and violet. Infrared and red LEDs run close to $E/q$ — infrared ones even a little below it, the warmth of the crystal making up the difference — while blue and green ones need noticeably more because of extra voltage drops in the material.\n\n' +
        'Explore it below: pick a wavelength and see the photon energy, the band gap that produces it and the resistor an LED of that color needs.' },
      { type: 'sim', id: 'led-colour-explorer', params: { nm: 470, Vs: 5, IF: 0.02 }, caption: 'Wavelength, photon energy and forward voltage. Drag along the spectrum: the band gap and the typical forward voltage follow the photon energy. Try a blue LED on a 3 V supply — and then on 5 V.' },
      { type: 'keys', title: 'Photon energy of 470 nm blue light, from first principles', calc: [{ expr: '6.626e-34*3e8/470e-9', label: 'E = hc/λ (joules)', unit: 'J' }, { expr: 'Ans/1.602e-19', label: 'in electronvolts', eng: false }], unit: 'eV', caption: 'The shortcut 1240/470 gives the same 2.64 eV in one step.' },
      { type: 'check', question: { type: 'numeric', q: 'An infrared LED in a remote control emits at 940 nm. What is the energy of one of its photons, in electronvolts?', answer: 1.319, unit: 'eV', tolerance: 0.02, calc: '1240/940', hint: 'Use $E \\approx 1240/\\lambda$ with λ in nanometers.', explain: '$E = 1240/940 = 1.32$ eV. That is why infrared LEDs work from about 1.2–1.3 V, much less than a red or blue one.' } },

      { type: 'text', md:
        '## Making light: lamps and LEDs\n\n' +
        'A filament **lamp** makes light the brute-force way: a tungsten wire is heated to around 2500 °C and glows. Most of what it radiates is infrared — heat — so only around 10–15 lumens come out per watt. The filament’s resistance rises roughly tenfold as it heats up, so a lamp draws a large **inrush current** at switch-on, which is why lamps usually fail at the moment they are turned on. An LED makes light directly from recombination in a thin layer of a compound semiconductor, and a good LED lamp gives 100–150 lumens per watt: the same light for about a tenth of the power.' },
      { type: 'compare', items: [
        { title: 'Filament lamp', md: '* Light from heat: a broad spectrum, mostly infrared\n* About 10–15 lm/W\n* Works on AC or DC, either polarity\n* Cold resistance about a tenth of hot: big inrush current\n* Life about 1000 hours' },
        { title: 'LED', md: '* Light from recombination: a narrow band of color (white = blue + phosphor)\n* About 100–150 lm/W as a lamp\n* Polarized; must have its current limited\n* Reacts in nanoseconds: easy to dim with PWM or to send data\n* Life tens of thousands of hours if kept cool' },
      ] },
      { type: 'figure', svg: lampSpectrumSvg(), caption: 'Why a filament lamp wastes power. Its glow is a broad hump that peaks in the infrared, and only the part of it between 380 and 750 nm can be seen. An LED puts all of its light into one narrow band.' },
      { type: 'text', md:
        '### Driving LEDs\n\n' +
        'An LED’s current rises steeply with voltage, and its forward voltage drifts with temperature and from one LED to the next, so you **set its current, not its voltage**. Three ways (the series resistor is covered in [the diode lessons](#lesson-special-diodes)):\n\n' +
        '* **Series resistor**: $R = (V_S - nV_F)/I_F$ for $n$ LEDs in series. Simple and cheap; the resistor wastes the voltage it drops, and the current changes if the supply does.\n' +
        '* **Constant current**: a transistor or IC current source (or, for power LEDs, a switch-mode driver) holds $I_F$ whatever the supply and $V_F$. This is how lighting LEDs are driven.\n' +
        '* **PWM dimming**: switch the LED fully on and off quickly; the eye sees the average. Brightness follows the duty cycle, so 25 % duty at 20 mA looks like 5 mA. Use a few hundred hertz at least — higher (kilohertz) if a camera may film it — so nobody sees flicker. Logic outputs that drive LEDs and the [[pulse-width modulation|PWM]] itself are covered with gates and microcontrollers.' },
      { type: 'figure', svg: ledDriveSvg(), caption: 'Three ways to set an LED’s current. (a) The resistor drops whatever the LEDs do not, so the current moves with the supply. (b) A driver holds the current and lets the voltage settle where the LEDs need it. (c) PWM keeps the current at its full value and changes only the share of the time it flows.' },
      { type: 'example', title: 'Three white LEDs from 12 V', problem: 'Three white LEDs ($V_F$ = 3.1 V each) are wired in series and run at about 20 mA from a 12 V supply. Choose the resistor, then find the current with a standard value and how much of the power reaches the LEDs.',
        figure: { svg: ledStringSvg(false), caption: 'The circuit as given: the resistor has to drop whatever the three LEDs leave of the 12 V.' },
        solved: { svg: ledStringSvg(true), caption: 'The result. The resistor wastes about a quarter of the power, and because only 2.7 V sits across it, a 1 V rise in the supply raises the current by more than a third.' },
        steps: [
        'The LEDs drop $3 \\times 3.1 = 9.3$ V, leaving $12 - 9.3 = 2.7$ V for the resistor.',
        '$R = 2.7/0.020 = 135\\ \\Omega$. The next E12 value up is **150 Ω**, giving $I_F = 2.7/150 = 18$ mA.',
        'Power: LEDs $9.3 \\times 0.018 = 167$ mW, resistor $2.7 \\times 0.018 = 49$ mW. So $167/216 \\approx$ **77 %** of the power makes light — and if the 12 V supply rises to 13 V, the current jumps by more than a third. A constant-current driver avoids both problems.',
      ] },
      { type: 'callout', kind: 'safety', title: 'Bright light and lasers', md: 'A **laser diode** is an LED with mirrored ends that make the light coherent and narrow; even a few milliwatts focused by the eye can burn the retina. Never look into a laser beam or its reflection from a shiny surface, and treat high-power white, blue and ultraviolet LEDs with the same care: do not stare into them at close range.' },

      { type: 'text', md:
        '## Sensing light\n\n' +
        '### Photoresistors (LDRs)\n\n' +
        'A [[photoresistor]] or light-dependent resistor is a film of cadmium sulfide between two interleaved contacts. Light frees carriers in the film and its resistance falls: from a megohm or more in the dark to a few kilohms in a lit room and a few hundred ohms in sunlight. Its color response is close to the eye’s, which suits dusk switches and exposure meters. Its weaknesses are **speed** — tens of milliseconds to respond to light and up to a second to recover in the dark — and the cadmium, which is now restricted in many countries. Put it in a divider with a fixed resistor to get a voltage, as in (a) below.\n\n' +
        '### Photodiodes\n\n' +
        'A [[photodiode]] is a junction with a window. Each absorbed photon frees an electron–hole pair; the field in the depletion region sweeps them apart and a **photocurrent** flows, proportional to the light power. A silicon photodiode gives roughly 0.5 A per watt of near-infrared light (its *responsivity*). There are two ways to use it:\n\n' +
        '* **Photoconductive** mode: reverse-biased. The wide depletion region has little capacitance, so it is fast (nanoseconds) and very linear. Fiber receivers and remote-control receivers work this way.\n' +
        '* **Photovoltaic** mode: no bias, like a tiny solar cell. Slower, but with almost no dark current, so it is the quiet choice for precise light meters.' },
      { type: 'figure', svg: photodiodeIvSvg(), caption: 'Light slides the whole diode curve down by the photocurrent $I_p$. With reverse bias the curve is flat, so the current measures the light and nothing else; with no bias the diode makes a few tenths of a volt of its own, as a solar cell does.' },
      { type: 'text', md:
        'Either way the current is small, so it is fed into a [[transimpedance amplifier]] — an op-amp with a feedback resistor ([the summing-node idea](#lesson-summing-difference)) — that gives $V_{out} = I_p R_f$ while holding the diode at a fixed voltage, as in (b).\n\n' +
        '### Phototransistors\n\n' +
        'A [[phototransistor]] lets the light fall on a large base–collector junction, which acts as a built-in photodiode. Its photocurrent becomes the base current, and the transistor multiplies it by its gain: a hundred times or more output, from the same light. The cost is **speed**: the large junction capacitance is multiplied too, so a phototransistor takes microseconds to tens of microseconds to switch, and a photo-Darlington ten times longer. A resistor from the supply to the collector turns its current into a voltage that falls as the light rises, as in (c).' },
      { type: 'figure', svg: detectorsSvg(), caption: 'Three ways to turn light into a voltage. (a) The LDR’s resistance falls in light, so $V_{out}$ rises. (b) The op-amp holds the photodiode’s cathode at 0 V and passes its current through $R_f$: $V_{out} = I_p R_f$. (c) Light turns the phototransistor on, so $V_{out}$ falls from 5 V toward 0.' },
      { type: 'example', title: 'A photodiode light meter', problem: 'A silicon photodiode with a responsivity of 0.5 A/W receives 40 µW of light. It feeds a transimpedance amplifier with $R_f$ = 100 kΩ. What is the output voltage, and what $R_f$ would give 1 V per 10 µW?', steps: [
        'Photocurrent: $I_p = 0.5 \\times 40\\ \\mu\\text{W} = 20\\ \\mu\\text{A}$.',
        'Output: $V_{out} = I_p R_f = 20\\ \\mu\\text{A} \\times 100\\ \\text{k}\\Omega =$ **2.0 V**.',
        '10 µW gives 5 µA, so 1 V needs $R_f = 1/5\\ \\mu\\text{A} =$ **200 kΩ**. A larger $R_f$ gives more volts per microwatt but, with the diode’s capacitance, a lower bandwidth.',
      ] },
      { type: 'compare', items: [
        { title: 'Photoresistor', md: '* Big resistance change, very simple to use\n* Slow: tens to hundreds of ms\n* Not precise; contains cadmium\n* Dusk switches, toys' },
        { title: 'Photodiode', md: '* Linear and fast (ns)\n* Tiny current: needs an amplifier\n* Precise light measurement, fiber and IR receivers' },
        { title: 'Phototransistor', md: '* Gain built in: mA from modest light\n* Microseconds to switch\n* Slot sensors, object detectors, optocouplers' },
      ] },

      { type: 'text', md:
        '## Solar cells\n\n' +
        'A [[solar cell]] is a large photodiode used in the photovoltaic mode, built to collect as much light as possible. In the dark it is just a diode. In light, the photocurrent flows out of its P side, so it can push current through a load and deliver power. Its I–V curve has three landmarks:\n\n' +
        '* the **short-circuit current** $I_{sc}$ (load of 0 Ω), proportional to the light — roughly 30–40 mA per cm² of silicon in full sun;\n' +
        '* the **open-circuit voltage** $V_{oc}$ (no load), about 0.6 V per silicon cell, rising only slowly with light and falling about 2 mV per °C as the cell warms;\n' +
        '* the **[[maximum power point]]** at the knee of the curve, where $V \\times I$ is largest.\n\n' +
        'Between them the cell acts like a current source on one side of the knee and a voltage source on the other. How square the knee is shows in the [[fill factor]].' },
      { type: 'formula', tex: '\\text{FF} = \\frac{V_{mp} I_{mp}}{V_{oc} I_{sc}} \\qquad \\eta = \\frac{P_{mp}}{G A}', where: [
        ['\\text{FF}', 'fill factor, about 0.7–0.8 for good silicon cells'],
        ['V_{mp}, I_{mp}', 'voltage and current at the maximum power point'],
        ['V_{oc}, I_{sc}', 'open-circuit voltage and short-circuit current'],
        ['\\eta', 'efficiency'],
        ['G', 'irradiance, W/m² (about 1000 W/m² is full sun)'],
        ['A', 'area of the cell or panel, m²'],
      ] },
      { type: 'sim', id: 'solar-cell-iv', params: { G: 1000, T: 25, ns: 36, np: 1, RL: 8 }, caption: 'A 36-cell panel driving a resistor. Raise $R_L$ and the operating point climbs over the knee; press **Go to MPP**. Then halve the light (the current halves, the voltage hardly moves) and heat the cells to 60 °C (the voltage falls).' },
      { type: 'text', md:
        'Cells are wired **in series** for voltage and **in parallel** for current, just like batteries. A “12 V” panel has 36 cells in series: about 21 V open-circuit and 17–18 V at its maximum power point, enough to charge a 12 V battery even when hot. Real panels also carry **bypass diodes** across groups of cells so that one shaded cell cannot block the whole string, and a charger needs a **blocking diode** (or a switch) so the battery cannot discharge back through the panel at night.\n\n' +
        'Connect a panel straight to a 12 V battery and the battery fixes the voltage at 12–14 V, below $V_{mp}$: you get nearly $I_{sc}$ but not the maximum power. A **maximum power point tracker** (MPPT) is a switch-mode converter that keeps adjusting its input to sit at the knee, and passes that power to the battery at whatever voltage it needs.' },
      { type: 'figure', svg: solarPanelSvg(), caption: 'Left: each group of cells has a bypass diode, so the current of the lit groups can go around a shaded one; the blocking diode stops the battery from discharging through the panel at night. Right: a 36-cell panel in full sun. A battery pins it at 13 V, well left of the knee; a tracker would hold it at the knee and deliver about a quarter more power.' },
      { type: 'example', title: 'Reading a panel’s datasheet', problem: 'A panel is rated at $V_{oc}$ = 22.0 V, $I_{sc}$ = 6.0 A, $V_{mp}$ = 18.0 V and $I_{mp}$ = 5.6 A, and measures 0.65 m². Find its maximum power, its fill factor and its efficiency in full sun (1000 W/m²). How much power would two of them in parallel give, and at what voltage?', steps: [
        '$P_{mp} = 18.0 \\times 5.6 =$ **100.8 W**.',
        '$\\text{FF} = 100.8 / (22.0 \\times 6.0) = 100.8/132 =$ **0.76**.',
        '$\\eta = 100.8 / (1000 \\times 0.65) =$ **15.5 %**.',
        'In parallel the currents add and the voltage stays the same: about **202 W at 18 V** (11.2 A). In series it would be 202 W at 36 V.',
      ] },
      { type: 'callout', kind: 'safety', title: 'A panel in daylight is always live', md: 'You cannot switch a solar panel off: in daylight it is generating. A single panel gives a safe voltage, but a string of panels on a roof can reach several hundred volts DC, enough to kill and to hold a damaging arc that does not go out by itself like an AC arc. Installing and maintaining such systems is work for trained installers; cover panels or work only on the low-voltage side of a properly isolated system.' },
      { type: 'check', question: { type: 'mcq', q: 'A solar panel on a sunny day suddenly has its output current halve, while its open-circuit voltage stays almost the same. What most likely happened?', choices: [
        'A cloud halved the light falling on it',
        'The panel heated up by about 30 °C',
        'Half of its cells failed open-circuit',
        'Its bypass diodes failed short-circuit',
      ], answer: 0, explain: 'The current of a solar cell is proportional to the light, while its voltage depends on the logarithm of the light and changes very little. Heating would lower the **voltage**, not the current, and a failed cell in a series string would drop the current to almost nothing or lower the voltage.' } },

      { type: 'text', md:
        '## Optocouplers: a signal across a gap\n\n' +
        'An [[optocoupler]] (or optoisolator) puts an infrared LED and a light sensor face to face in one sealed package, separated by clear insulation. The signal crosses as light; no current can. The two sides can sit hundreds or thousands of volts apart — common packages are rated to withstand 3.75–5 kV rms for a minute — so optocouplers keep a microcontroller safe from a line-voltage circuit, carry the feedback signal across the isolation barrier of most phone chargers, and break ground loops between instruments. In industrial systems they let 24 V sensor signals into 3.3 V logic.\n\n' +
        'The figure of merit is the [[current transfer ratio]]: how much collector current you get for the LED current you put in.' },
      { type: 'formula', tex: '\\text{CTR} = \\frac{I_C}{I_F} \\times 100\\,\\%', where: [
        ['\\text{CTR}', 'current transfer ratio (often 20–300 % for a phototransistor type; more for a photo-Darlington)'],
        ['I_C', 'output (collector) current'],
        ['I_F', 'LED forward current'],
      ] },
      { type: 'sim', id: 'optocoupler-inside', params: { mode: 'steady', IF: 0.004, CTR: 1, RL: 470 }, caption: 'Inside an optocoupler. At 4 mA and 470 Ω the transistor is in its linear region; raise $I_F$ until it saturates. Then switch to **pulsed** and compare the edges with $R_L$ = 470 Ω and 10 kΩ.' },
      { type: 'text', md:
        'The CTR is not a precise number: it varies three- or four-fold between parts of the same type, falls at high temperature and drops as the LED ages. Designs therefore drive the output transistor **into saturation with plenty to spare**, and treat the coupler as an on/off device. Output stages come in several kinds:\n\n' +
        '* **Phototransistor** or **photo-Darlington**: general purpose, up to some tens of kilohertz.\n' +
        '* **Logic output** (a photodiode, an amplifier and a logic gate): megabits per second for data.\n' +
        '* **Opto-triac** (photo-[[triac]] driver): switches AC; zero-crossing versions only turn on near 0 V to reduce interference. It drives the gate of a bigger triac that carries the load current.\n' +
        '* **Photo-SCR**: the light triggers a [[light-activated SCR]], a thyristor whose gate is replaced by a window — also used on its own to switch very high voltages by light.' },
      { type: 'example', title: 'Reading a 24 V signal into a 3.3 V microcontroller', problem: 'A 24 V proximity switch must signal a 3.3 V microcontroller through an optocoupler with $V_F$ = 1.2 V and a CTR of at least 50 %. Run the LED at about 5 mA, and choose a pull-up resistor at the transistor so the input is pulled hard low.',
        figure: { svg: optoInterfaceSvg(false), caption: 'The circuit as given. The 24 V side and the 3.3 V side meet only as light inside the package, and each has its own ground.' },
        solved: { svg: optoInterfaceSvg(true), caption: 'The result. The pull-up asks for much less collector current than the LED current can provide, so the transistor saturates even with a weak coupler.' },
        steps: [
        'Input resistor: $R_1 = (24 - 1.2)/0.005 = 4.56$ kΩ → **4.7 kΩ**, giving $I_F = 22.8/4700 = 4.85$ mA. It dissipates $22.8 \\times 4.85\\ \\text{mA} = 0.11$ W: use a 0.25 W part.',
        'Worst-case output current: $I_C = 0.5 \\times 4.85 = 2.4$ mA.',
        'To saturate, $I_C R_L$ must exceed about $3.3 - 0.2 = 3.1$ V: $R_L \\ge 3.1/2.4\\ \\text{mA} = 1.3$ kΩ.',
        'Choose **4.7 kΩ**: then only 0.66 mA is needed, a margin of more than three for CTR spread and aging. The output is low when the switch is on.',
      ] },
      { type: 'figure', svg: optoTriacSvg(), caption: 'Switching a 120 V AC load from a microcontroller. The pin lights the LED of an opto-triac; across the isolation barrier the light-triggered diac fires the gate of a power triac. The 180 Ω resistor keeps the gate pulse below 1 A even at the 170 V peak of the line. Nothing on the left is connected to the AC line.' },
      { type: 'callout', kind: 'safety', title: 'The AC line side stays dangerous', md: 'The optocoupler isolates your logic, not you: everything on the triac side is at line voltage, including the heat sink of the triac on many packages. Such circuits must be built on a properly laid-out board with the isolation gap kept clear, in an enclosure, and tested by a competent person. Never work on them while they are connected.' },

      { type: 'text', md:
        '## Optical fiber\n\n' +
        'An [[optical fiber]] carries light around corners and for kilometers. It is a thin glass **core** surrounded by **cladding** with a slightly *lower* refractive index. Light traveling along the core meets the boundary at a grazing angle; beyond a certain angle — the critical angle, measured from the normal — none of it escapes, and the boundary reflects it all. This [[total internal reflection]] traps the light in the core however the fiber bends (within reason).' },
      { type: 'formula', tex: '\\sin\\theta_c = \\frac{n_2}{n_1}', where: [
        ['\\theta_c', 'critical angle, from the normal to the boundary'],
        ['n_1', 'refractive index of the core (must be the larger)'],
        ['n_2', 'refractive index of the cladding'],
      ] },
      { type: 'figure', svg: fibreSvg(), caption: 'Total internal reflection keeps the light in the core (angles exaggerated). With $n_1$ = 1.48 and $n_2$ = 1.46 the critical angle is $\\arcsin(1.46/1.48) \\approx 80.6°$: a ray whose angle θ to the normal is larger than this — one traveling nearly parallel to the wall — is reflected completely.' },
      { type: 'text', md:
        '**Multi-mode** fiber has a wide core (50 or 62.5 µm) that LEDs and cheap lasers can fill easily, but rays taking different paths arrive at slightly different times, which smears fast pulses: it is used inside buildings, up to a few hundred meters at high data rates. **Single-mode** fiber has a core of about 9 µm, so narrow that only one path survives; with a laser at 1310 or 1550 nm it carries data for tens of kilometers, losing only about 0.2–0.4 dB per kilometer. Plastic fiber with a 1 mm core does short hops, such as the optical audio link on a TV. Fiber is immune to electrical interference, does not conduct, and cannot easily be tapped.' },
      { type: 'keypoints', items: [
        'A photon’s energy is $E = hf = hc/\\lambda$, or $E\\,(\\text{eV}) \\approx 1240/\\lambda\\,(\\text{nm})$. An LED’s forward voltage tracks the photon energy: about 1.3 V for infrared, 2 V for red, 3 V+ for blue.',
        'LEDs give about ten times the light per watt of filament lamps. Set their current with a series resistor, a constant-current driver or PWM at a few hundred hertz or more.',
        'Photoresistors are simple but slow; photodiodes are fast and linear and feed a transimpedance amplifier ($V_{out} = I_p R_f$); phototransistors add gain but are slower.',
        'A solar cell’s current is proportional to the light; its voltage (about 0.6 V per cell) hardly changes with light but falls as it warms. Maximum power is at the knee; $\\text{FF} = P_{mp}/(V_{oc}I_{sc})$.',
        'An optocoupler sends a signal across an insulating gap as light. Design with the minimum CTR, $I_C = \\text{CTR} \\times I_F$, and saturate the output with margin.',
        'Optical fiber guides light by total internal reflection because the core’s refractive index is higher than the cladding’s; single-mode fiber goes furthest.',
      ] },
    ],
    quiz: [
      { type: 'numeric', q: 'What is the energy of a photon of green light at 525 nm, in electronvolts?', answer: 2.362, unit: 'eV', tolerance: 0.02, calc: '1240/525', explain: '$E = 1240/525 = 2.36$ eV. A green LED needs at least about this many volts; InGaN green LEDs actually need about 3 V.' },
      { type: 'mcq', q: 'Why does a blue LED need a higher forward voltage than a red one?', choices: [
        'Each blue photon carries more energy, so each electron must be raised across a wider band gap',
        'Blue LEDs have a larger series resistor built in',
        'Blue light is brighter, so it needs more current',
        'Blue LEDs are made of silicon, which has a higher threshold',
      ], answer: 0, explain: 'Blue light has a shorter wavelength, so each photon has more energy ($E = hc/\\lambda$, about 2.6 eV against 1.9 eV for red). The electron that makes it must cross a wider band gap, which takes a higher voltage.' },
      { type: 'numeric', q: 'An optocoupler with a CTR of 60 % has 8 mA through its LED. Its phototransistor has a 470 Ω resistor from a 5 V supply to its collector and is not saturated. What is the collector voltage?', answer: 2.744, unit: 'V', tolerance: 0.02, calc: [{ expr: '0.6*8e-3', label: '$I_C = \\text{CTR} \\times I_F$', unit: 'A' }, { expr: '5-Ans*470', label: '$V_C = V_{CC} - I_C R_L$' }], explain: '$I_C = 0.6 \\times 8 = 4.8$ mA, so the resistor drops $4.8\\ \\text{mA} \\times 470\\ \\Omega = 2.26$ V and the collector sits at $5 - 2.26 = 2.74$ V.' },
      { type: 'tf', q: 'A cadmium-sulfide photoresistor is a good choice for receiving a 38 kHz infrared remote-control signal.', answer: false, explain: 'Photoresistors take tens of milliseconds to respond, far too slow for a 38 kHz carrier. Remote-control receivers use a photodiode, which responds in nanoseconds, followed by an amplifier and a filter.' },
      { type: 'multi', q: 'Which statements about a silicon solar cell are true? (Select all.)', choices: [
        'Its short-circuit current is roughly proportional to the light falling on it',
        'Its open-circuit voltage falls as it gets hotter',
        'Cells in series add their currents',
        'It delivers most power at the knee of its I–V curve',
        'Its fill factor is normally greater than 1',
      ], answer: [0, 1, 3], explain: 'Current follows the light; voltage falls about 2 mV/°C as the cell warms; maximum power is at the knee. Series cells add **voltage** (parallel cells add current), and the fill factor is always below 1 — about 0.75 for a good cell.' },
      { type: 'numeric', q: 'A panel has $V_{oc}$ = 21.6 V, $I_{sc}$ = 5.2 A and a fill factor of 0.74. What is its maximum power?', answer: 83.12, unit: 'W', tolerance: 0.02, calc: '0.74*21.6*5.2', explain: '$P_{mp} = \\text{FF} \\times V_{oc} \\times I_{sc} = 0.74 \\times 21.6 \\times 5.2 = 83.1$ W.' },
      { type: 'mcq', q: 'Compared with a photodiode of the same size, a phototransistor gives…', choices: [
        'more output current for the same light, but switches more slowly',
        'less output current, but switches faster',
        'the same current and the same speed, at a lower cost',
        'a voltage instead of a current, with no need for a load',
      ], answer: 0, explain: 'The transistor multiplies the photocurrent of its base–collector junction by its gain — but that junction’s capacitance is multiplied too (the Miller effect), so it takes microseconds rather than nanoseconds to switch.' },
      { type: 'match', q: 'Match each device to the job it suits best.', pairs: [
        ['Photoresistor', 'Turning on a porch light at dusk'],
        ['Photodiode with a transimpedance amplifier', 'Receiving data from an optical fiber'],
        ['Opto-triac', 'Switching a 120 V heater from a microcontroller'],
        ['Solar cell', 'Charging a battery in a garden light'],
      ], explain: 'The LDR is slow but simple — fine for dusk. Fiber data needs the photodiode’s speed and linearity. The opto-triac isolates the logic from the AC line while firing the triac. The solar cell is the one that delivers power.' },
      { type: 'text', q: 'Light stays inside an optical fiber because the core has a higher refractive index than the cladding. What is the name of the effect? (three words)', answer: ['total internal reflection', 'total-internal reflection'], explain: '**Total internal reflection**: light meeting the boundary beyond the critical angle $\\theta_c = \\arcsin(n_2/n_1)$ is reflected back into the core completely. It only works because the core’s index is the higher one.' },
      { type: 'gen', exercise: 'photon-energy' },
    ],
  });
})();
