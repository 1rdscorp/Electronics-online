/* Lesson: The PN junction and the diode (Analog → Semiconductor devices). */
(function () {
  'use strict';

  const K = EL.semiKit;

  // Diode: the P|N crystal, its symbol, and a typical package with the cathode band.
  function diodeSvg() {
    const aria = 'A diode as a block of P and N silicon, the diode symbol below it with anode and cathode marked, and a diode package whose painted band marks the cathode';
    const symbol = (b, ox, oy) => {
      const C = b.C;
      // the crystal
      b.line(ox + 22, oy + 40, ox + 86, oy + 40);
      b.line(ox + 186, oy + 40, ox + 250, oy + 40);
      b.rect(ox + 86, oy + 20, 50, 40, { fill: C.ptype, c: 'none', w: 0 });
      b.rect(ox + 136, oy + 20, 50, 40, { fill: C.ntype, c: 'none', w: 0 });
      b.rect(ox + 86, oy + 20, 100, 40, { c: C.ink, w: 1.6, r: 2 });
      b.line(ox + 136, oy + 20, ox + 136, oy + 60, { c: C.ink, w: 1.6 });
      b.text(ox + 111, oy + 45, 'P', { sz: 14, b: 2 });
      b.text(ox + 161, oy + 45, 'N', { sz: 14, b: 2 });
      b.text(ox + 22, oy + 82, 'anode (A)', { a: 'l', c: C.pos });
      b.text(ox + 250, oy + 82, 'cathode (K)', { a: 'r', c: C.electron });
      // the symbol, drawn to the same width
      b.line(ox + 22, oy + 112, ox + 116, oy + 112);
      b.line(ox + 156, oy + 112, ox + 250, oy + 112);
      b.poly([[ox + 116, oy + 90], [ox + 116, oy + 134], [ox + 155, oy + 112]], { fill: C.ink, c: C.ink, w: 2 });
      b.line(ox + 157, oy + 88, ox + 157, oy + 136, { c: C.ink, w: 3.5, cap: 'butt' });
      b.arrow(ox + 66, oy + 158, ox + 206, oy + 158, { c: C.analog, w: 2.4, head: 11 });
      b.text(ox + 136, oy + 181, 'forward (conventional) current', { c: C.analog, sz: 12.5 });
    };
    const pack = (b, ox, oy) => {
      const C = b.C;
      b.line(ox, oy + 60, ox + 62, oy + 60, { c: C.metal, w: 4.5 });
      b.line(ox + 190, oy + 60, ox + 252, oy + 60, { c: C.metal, w: 4.5 });
      b.rect(ox + 60, oy + 37, 132, 46, { fill: C.muted, c: C.ink, w: 1.5, r: 10 });
      b.rect(ox + 158, oy + 37.8, 17, 44.4, { fill: C.bg, c: 'none', w: 0 });
      b.text(ox + 24, oy + 42, 'A', { sz: 14, b: 2, c: C.pos });
      b.text(ox + 228, oy + 42, 'K', { sz: 14, b: 2, c: C.electron });
      b.line(ox + 166.5, oy + 88, ox + 166.5, oy + 102, { c: C.muted, w: 1.5 });
      b.text(ox + 126, oy + 120, 'the band marks the cathode', { sz: 12.5 });
    };
    const wide = K.fig(640, 196, aria);
    symbol(wide, 20, 0);
    pack(wide, 350, 28);
    const narrow = K.fig(320, 340, aria);
    symbol(narrow, 24, 0);
    pack(narrow, 34, 200);
    return K.figPair(wide.svg(), narrow.svg());
  }

  // The I–V characteristic with its regions named. The forward half is the real exponential law
  // (the silicon model of the curve tracer); the reverse half is on a magnified current scale.
  function ivRegionsSvg() {
    const b = K.fig(720, 364, 'Current against voltage for a silicon diode. Forward bias: almost no current up to the knee near 0.6 to 0.7 volts, then a steep rise. Reverse bias: only a tiny leakage current until the breakdown voltage, where the reverse current shoots up');
    const C = b.C;
    const x0 = 352, y0 = 246, xL = 44, xR = 690, yT = 34, yB = 344;
    const X = (v) => x0 + (v / 0.9) * (xR - x0); // forward volts
    const Y = (i) => y0 - (i / 50e-3) * (y0 - yT); // forward amps
    const xBr = 118; // where −V_BR sits on the (compressed) reverse axis
    // regions
    b.rect(xL, yT, xBr - xL, yB - yT, { fill: C.bad, c: 'none', w: 0, fop: 0.1 });
    b.rect(xBr, yT, x0 - xBr, yB - yT, { fill: C.panel, c: 'none', w: 0 });
    b.rect(x0, yT, xR - x0, yB - yT, { fill: C.good, c: 'none', w: 0, fop: 0.08 });
    b.text((xL + xBr) / 2, yT + 20, 'BREAKDOWN', { sz: 12, c: C.bad });
    b.text((xBr + x0) / 2, yT + 20, 'REVERSE BIAS', { sz: 12, c: C.muted });
    b.text((xBr + x0) / 2, yT + 37, 'blocks: an open switch', { sz: 12, c: C.muted, b: 0 });
    b.text(x0 + 96, yT + 20, 'FORWARD BIAS', { sz: 12, c: C.good });
    b.text(x0 + 96, yT + 37, 'conducts', { sz: 12, c: C.good, b: 0 });
    // forward grid, ticks
    [0.2, 0.4, 0.6, 0.8].forEach((v) => {
      b.line(X(v), yT + 46, X(v), y0, { c: C.grid, w: 1 });
      b.line(X(v), y0, X(v), y0 + 5, { c: C.muted, w: 1.5 });
      b.text(X(v), y0 + 19, v.toFixed(1) + ' V', { sz: 11.5, c: C.muted, mono: 1, b: 0 });
    });
    [10, 20, 30, 40, 50].forEach((m) => {
      b.line(x0, Y(m / 1000), xR, Y(m / 1000), { c: C.grid, w: 1 });
      b.line(x0 - 5, Y(m / 1000), x0, Y(m / 1000), { c: C.muted, w: 1.5 });
      b.text(x0 - 9, Y(m / 1000) + 4, m + ' mA', { sz: 11.5, c: C.muted, mono: 1, b: 0, a: 'r', halo: 1 });
    });
    // axes, with break marks where the voltage scale changes
    b.line(xL, y0, xR, y0, { c: C.muted, w: 1.5 });
    b.line(x0, yT, x0, yB, { c: C.muted, w: 1.5 });
    b.line(x0 - 20, y0 + 6, x0 - 15, y0 - 6, { c: C.muted, w: 1.5 });
    b.line(x0 - 27, y0 + 6, x0 - 22, y0 - 6, { c: C.muted, w: 1.5 });
    b.text(xR, y0 + 38, 'voltage across the diode, V_{D}', { a: 'r', sz: 12.5 });
    b.text(x0 + 8, yT - 10, 'current, I_{D}', { a: 'l', sz: 12.5 });
    b.line(xBr, y0 - 5, xBr, y0 + 5, { c: C.muted, w: 1.5 });
    b.text(xBr, y0 - 11, '−V_{BR}', { sz: 12.5, halo: 1 });
    // the curve: reverse part (magnified current scale), then the forward exponential
    const m = K.DIODES.si;
    let d = '';
    for (let x = xL + 16; x <= x0; x += 1) {
      const u = (x0 - x) / (x0 - xBr); // reverse voltage as a fraction of V_BR
      const y = y0 + 9 * (1 - Math.exp(-u * 40)) + 9 * Math.exp((u - 1) / 0.022);
      if (y > yB - 4) continue; // off the bottom of the plot
      d += (d ? 'L' : 'M') + x + ',' + y.toFixed(2);
    }
    for (let k = 0; k <= 220; k++) {
      const v = (0.9 * k) / 220;
      const i = K.diodeI(m, v);
      if (i > 50e-3) break;
      d += 'L' + X(v).toFixed(1) + ',' + Y(i).toFixed(2);
    }
    b.path(d, { c: C.analog, w: 2.8 });
    // notes
    const vk = 0.66;
    b.circle(X(vk), Y(K.diodeI(m, vk)), 4.5, { fill: C.bg, c: C.analog, w: 2 });
    b.text(X(vk) - 10, Y(K.diodeI(m, vk)) - 34, 'knee', { a: 'r', sz: 13, halo: 1 });
    b.text(X(vk) - 10, Y(K.diodeI(m, vk)) - 18, '≈ 0.6–0.7 V', { a: 'r', sz: 12, c: C.muted, b: 0, halo: 1 });
    b.text(X(0.24), y0 - 9, 'almost no current', { sz: 12, c: C.muted, b: 0, halo: 1 });
    b.text(X(0.7), Y(0.03), 'above the knee the', { a: 'r', sz: 12, c: C.muted, b: 0, halo: 1 });
    b.text(X(0.7), Y(0.03) + 15, 'voltage hardly changes', { a: 'r', sz: 12, c: C.muted, b: 0, halo: 1 });
    b.text((xBr + x0) / 2 - 6, y0 + 30, 'leakage: nanoamps', { sz: 12.5, halo: 1 });
    b.text((xBr + x0) / 2 - 6, y0 + 62, 'Below the axis the current scale is', { sz: 12, c: C.muted, b: 0 });
    b.text((xBr + x0) / 2 - 6, y0 + 77, 'magnified about a million times.', { sz: 12, c: C.muted, b: 0 });
    b.text(xBr - 14, y0 + 44, 'reverse', { a: 'r', sz: 12, c: C.bad, b: 0 });
    b.text(xBr - 14, y0 + 59, 'current', { a: 'r', sz: 12, c: C.bad, b: 0 });
    b.text(xBr - 14, y0 + 74, 'shoots up', { a: 'r', sz: 12, c: C.bad, b: 0 });
    return b.svg();
  }

  // The three diode models: forward-biased equivalent circuit and I–V line, against the real curve.
  function modelsSvg() {
    const b = K.fig(726, 334, 'Three diode models, each with its forward-biased equivalent circuit and its current-voltage line drawn over the real silicon curve. First: a closed switch, a vertical line at 0 volts. Second: a switch and a 0.7 volt source, a vertical line at 0.7 volts. Third: a switch, a 0.7 volt source and a small resistance, a steep sloping line starting at 0.7 volts');
    const C = b.C;
    const m = K.DIODES.si;
    const rB = 1; // ohms, for the third model's line
    ['1st: ideal', '2nd: constant drop', '3rd: with bulk resistance'].forEach((title, k) => {
      const ox = 8 + k * 242;
      b.text(ox + 113, 22, title, { sz: 14 });
      // equivalent circuit, anode on the left
      const y = 62;
      b.text(ox + 16, y - 13, 'A', { sz: 12.5, c: C.pos });
      b.text(ox + 210, y - 13, 'K', { sz: 12.5, c: C.electron });
      if (k === 0) b.sw(ox + 21, y, ox + 205, y);
      else if (k === 1) {
        b.sw(ox + 21, y, ox + 108, y);
        b.bat(ox + 108, y, ox + 205, y);
        b.text(ox + 156, y + 31, '0.7 V', { sz: 12, mono: 1, c: C.muted, b: 0 });
        b.text(ox + 141, y - 12, '+', { sz: 13, c: C.pos });
      } else {
        b.sw(ox + 21, y, ox + 84, y);
        b.bat(ox + 84, y, ox + 132, y);
        b.res(ox + 132, y, ox + 205, y, { len: 40 });
        b.text(ox + 108, y + 31, '0.7 V', { sz: 12, mono: 1, c: C.muted, b: 0 });
        b.text(ox + 93, y - 12, '+', { sz: 13, c: C.pos });
        b.text(ox + 168, y + 28, 'r_{B}', { sz: 12.5, c: C.muted });
      }
      b.term(ox + 16, y);
      b.term(ox + 210, y);
      // the plot
      const P = b.axes({ x: ox + 40, y: 132, w: 176, h: 156 }, { x0: -0.3, x1: 1.0, y0: -0.02, y1: 0.21, xt: [0.7], yt: [0.1, 0.2], fy: (v) => String(Math.round(v * 1000)), fx: (v) => v + ' V', xl: 'V_{D}', yl: 'I_{D}, mA' });
      b.curve((v) => K.diodeI(m, v), P, -0.3, 1.0, { c: C.muted, w: 1.8, dash: '5 4' });
      const vk = k === 0 ? 0 : 0.7;
      const top = k === 2 ? [0.7 + 0.2 * rB, 0.2] : [vk, 0.21];
      b.wire([[P.X(-0.3), P.Y(0)], [P.X(vk), P.Y(0)], [P.X(top[0]), P.Y(top[1])]], { c: C.analog, w: 2.8 });
    });
    return b.svg();
  }

  // The circuit of the worked example "Does the 0.7 V matter?", with a bar showing how each supply is shared.
  // given: the two circuits only, as the problem states them.
  function dropMattersSvg(given) {
    const b = given
      ? K.fig(700, 186, 'Two series circuits of a supply, a resistor and a silicon diode: 12 volts with 2.2 kilohms, and 1.5 volts with 100 ohms')
      : K.fig(700, 250, 'Two series circuits of a supply, a resistor and a silicon diode. With 12 volts and 2.2 kilohms the resistor has 11.3 volts and the diode 0.7 volts, current 5.14 milliamps. With 1.5 volts and 100 ohms the resistor has only 0.8 volts and the diode 0.7 volts, current 8 milliamps');
    const C = b.C;
    const one = (ox, title, vs, r, vr, i, frac) => {
      b.text(ox + 150, 22, title, { sz: 14 });
      const xl = ox + 40, xr = ox + 250, yt = 62, yb = 164;
      b.bat(xl, yt, xl, yb);
      b.text(xl - 22, yt + 42, '+', { sz: 14, c: C.pos });
      b.text(xl + 24, (yt + yb) / 2 + 5, vs, { a: 'l', sz: 13 });
      b.wire([[xl, yt], [ox + 100, yt]]);
      b.res(ox + 100, yt, ox + 190, yt);
      b.wire([[ox + 190, yt], [xr, yt], [xr, yt + 16]]);
      b.diode(xr, yt + 16, xr, yb - 16, { s: 11 });
      b.wire([[xr, yb - 16], [xr, yb], [xl, yb]]);
      b.text(ox + 145, yt - 15, r, { sz: 12.5, mono: 1, c: C.muted, b: 0 });
      if (given) return;
      b.text(ox + 145, yt + 29, vr, { sz: 13, c: C.analog });
      b.text(xr + 22, (yt + yb) / 2 + 5, '0.7 V', { a: 'l', sz: 13, c: C.accent });
      b.arrow(ox + 170, yb - 16, ox + 228, yb - 16, { c: C.ink, w: 2, head: 9 });
      b.text(ox + 160, yb - 11.5, i, { a: 'r', sz: 13 });
      // how the supply voltage is shared
      const bx = ox + 20, bw = 260, by = 192;
      b.rect(bx, by, bw * (1 - frac), 18, { fill: C.analog, c: 'none', w: 0 });
      b.rect(bx + bw * (1 - frac), by, bw * frac, 18, { fill: C.accent, c: 'none', w: 0 });
      b.rect(bx, by, bw, 18, { c: C.ink, w: 1.2 });
      b.text(bx, by + 38, 'resistor: ' + vr, { a: 'l', sz: 12.5, c: C.analog });
      b.text(bx + bw, by + 38, 'diode: 0.7 V', { a: 'r', sz: 12.5, c: C.accent });
    };
    one(20, '(a) 12 V supply', '12 V', '2.2 kΩ', '11.3 V', '5.14 mA', 0.7 / 12);
    one(370, '(b) 1.5 V supply', '1.5 V', '100 Ω', '0.8 V', '8 mA', 0.7 / 1.5);
    return b.svg();
  }

  // The LED circuit of the worked example, and how to tell the leads of a new LED apart.
  // given: without the resistor value and the voltages and current that follow from it.
  function ledSvg(given) {
    const b = K.fig(680, 226, given
      ? 'An LED that drops 2.0 volts and its series resistor R on a 5 volt supply. Beside it a through-hole LED: the longer lead is the anode, and the shorter lead on the flat side of the rim is the cathode'
      : 'An LED and its series resistor on a 5 volt supply: 3.0 volts across the 220 ohm resistor, 2.0 volts across the LED, 13.6 milliamps. Beside it a through-hole LED: the longer lead is the anode, and the shorter lead on the flat side of the rim is the cathode');
    const C = b.C;
    const y = 84;
    b.text(36, y - 16, '+5 V', { sz: 13, c: C.pos });
    b.line(41, y, 80, y);
    b.res(80, y, 170, y);
    b.line(170, y, 196, y);
    b.diode(196, y, 286, y, { kind: 'led', s: 12, side: -1, glow: C.hole });
    b.wire([[286, y], [318, y], [318, y + 42]]);
    b.gnd(318, y + 42);
    b.term(36, y);
    b.text(125, y - 16, given ? 'R' : '220 Ω', { sz: 12.5, mono: 1, c: C.muted, b: 0 });
    b.text(241, y + 34, '2.0 V', { sz: 13, c: C.accent });
    b.text(286, y - 24, 'red LED', { sz: 12.5, c: C.muted, b: 0, a: 'l' });
    if (!given) {
      b.text(125, y + 30, '3.0 V', { sz: 13, c: C.analog });
      b.arrow(96, y + 62, 196, y + 62, { c: C.ink, w: 2, head: 9 });
      b.text(206, y + 66.5, '13.6 mA', { a: 'l', sz: 13 });
      b.text(178, 204, 'R = (5 V − 2.0 V) / 15 mA = 200 Ω → 220 Ω', { sz: 12.5, c: C.muted, b: 0 });
    }
    // the package
    const cx = 520;
    b.path('M' + (cx - 24) + ',104V62A24,24 0 0 1 ' + (cx + 24) + ',62V104Z', { fill: C.hole, fop: 0.22, c: C.hole, w: 2 });
    b.path('M' + (cx - 30) + ',104H' + (cx + 24) + 'V114H' + (cx - 30) + 'Z', { fill: C.hole, fop: 0.22, c: C.hole, w: 2 });
    b.line(cx - 10, 115, cx - 10, 206, { c: C.metal, w: 4, cap: 'butt' });
    b.line(cx + 10, 115, cx + 10, 180, { c: C.metal, w: 4, cap: 'butt' });
    b.text(cx - 24, 160, 'anode:', { a: 'r', sz: 12.5, c: C.pos });
    b.text(cx - 24, 176, 'longer lead', { a: 'r', sz: 12.5, c: C.muted, b: 0 });
    b.text(cx + 36, 122, 'cathode:', { a: 'l', sz: 12.5, c: C.electron });
    b.text(cx + 36, 138, 'shorter lead,', { a: 'l', sz: 12.5, c: C.muted, b: 0 });
    b.text(cx + 36, 154, 'flat on the rim', { a: 'l', sz: 12.5, c: C.muted, b: 0 });
    return b.svg();
  }

  // Diode test with a multimeter: red lead on the anode, then the leads swapped.
  function meterTestSvg() {
    const b = K.fig(700, 250, 'A multimeter on diode test across a diode. With the red lead on the anode and the black lead on the cathode it reads about 0.62 volts. With the leads swapped it reads OL, over-range');
    const C = b.C;
    const one = (ox, reading, unit, swapped, note1, note2) => {
      b.rect(ox + 90, 14, 150, 96, { fill: C.panel, c: C.line, w: 1.5, r: 12 });
      b.rect(ox + 104, 26, 122, 40, { fill: C.bg, c: C.line, w: 1.5, r: 5 });
      b.text(ox + (unit ? 190 : 165), 55, reading, { sz: 24, mono: 1, a: unit ? 'r' : 'm' });
      if (unit) b.text(ox + 196, 55, unit, { sz: 14, mono: 1, a: 'l', c: C.muted });
      b.text(ox + 165, 86, 'diode test', { sz: 12, c: C.muted, b: 0 });
      const jr = [ox + 118, 96], jb = [ox + 212, 96]; // red and black jacks
      const dy = 176, xa = ox + 100, xk = ox + 230;
      b.diode(xa, dy, xk, dy, { s: 13, lead: C.metal });
      b.text(xa - 12, dy + 5, 'A', { a: 'r', sz: 13, c: C.pos });
      b.text(xk + 12, dy + 5, 'K', { a: 'l', sz: 13, c: C.electron });
      const lead = (j, x, col) => b.path('M' + j[0] + ',' + j[1] + 'C' + j[0] + ',' + (j[1] + 46) + ' ' + x + ',' + (dy - 50) + ' ' + x + ',' + dy, { c: col, w: 2.6 });
      lead(jr, swapped ? xk - 14 : xa + 14, C.pos);
      lead(jb, swapped ? xa + 14 : xk - 14, C.ink);
      b.circle(jr[0], jr[1], 6, { fill: C.pos, c: C.ink, w: 1.2 });
      b.circle(jb[0], jb[1], 6, { fill: C.ink, c: C.ink, w: 1.2 });
      b.dot(swapped ? xk - 14 : xa + 14, dy, { c: C.pos, r: 4.2 });
      b.dot(swapped ? xa + 14 : xk - 14, dy, { c: C.ink, r: 4.2 });
      b.text(ox + 165, 216, note1, { sz: 13 });
      b.text(ox + 165, 234, note2, { sz: 12.5, c: C.muted, b: 0 });
    };
    one(10, '0.62', 'V', false, 'Red lead on the anode', 'reads the forward drop: about 0.5–0.7 V');
    one(360, 'OL', '', true, 'Leads swapped', 'no current can flow: over-range');
    return b.svg();
  }

  EL.lesson({
    id: 'pn-junction-diode',
    subcategory: 'semiconductors',
    title: 'The PN junction and the diode',
    summary: 'Join P-type to N-type silicon and you get a one-way valve for current. See the depletion region form, bias it both ways and trace its I–V curve.',
    level: 'beginner',
    minutes: 45,
    objectives: [
      'Explain how the depletion region and barrier potential form when P and N material meet',
      'Describe forward and reverse bias and what each does to the depletion region',
      'Sketch and read a diode I–V characteristic: knee, leakage and breakdown',
      'Use the ideal, 0.7 V and bulk-resistance approximations to solve a series diode circuit',
      'Choose a current-limiting resistor for an LED',
      'Read the main diode ratings and test a diode with a multimeter',
    ],
    references: [
      { book: 'grob', where: 'Chapter 27, sections 27-2 The p-n Junction Diode, 27-3 Volt-Ampere Characteristic Curve, 27-4 Diode Approximations, 27-5 Diode Ratings' },
      { book: 'floyd', where: 'Chapter 16, sections 16-2 The Diode and 16-3 Diode Characteristics' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.2.1 How p-n Junction Diodes Work to 4.2.4 Practical Considerations)' },
    ],
    tags: ['diode', 'pn junction', 'depletion region', 'barrier potential', 'forward bias', 'reverse bias', 'LED'],
    blocks: [
      { type: 'text', md:
        'A resistor treats current the same in both directions. A **diode** does not: it lets current through easily one way and almost blocks it the other way, like a check valve in a water pipe. That single property is behind battery chargers, radio detectors, logic circuits and every line-powered power supply.\n\n' +
        'A diode is nothing more than one crystal of silicon that is P-type on one side and N-type on the other. All of its behavior comes from what happens at the boundary — the **PN junction**.' },

      { type: 'text', md:
        '## How the junction forms\n\n' +
        'Imagine the P and N regions meeting for the first time. The N side is crowded with free electrons; the P side is crowded with holes. Carriers spread from where they are crowded — **diffusion** — so electrons wander into the P side and holes into the N side. Near the boundary they meet and **recombine**, canceling each other.\n\n' +
        'Each electron that leaves the N side leaves behind a donor ion that is no longer balanced: a fixed **positive** charge. Each hole that leaves the P side leaves an unbalanced acceptor ion: a fixed **negative** charge. So a thin slice on each side of the boundary ends up with no free carriers at all, only fixed ions. This slice is the [[depletion region]].\n\n' +
        'The two layers of ions set up an electric field pointing from the N side to the P side. That field pushes back on any more electrons trying to cross into the P side (and holes trying to cross into the N side). Very quickly the push-back balances the diffusion and the junction reaches equilibrium. The field is equivalent to a small built-in voltage called the [[barrier potential]]: carriers must be given about this much energy to get over the “hill”.' },
      { type: 'sim', id: 'pn-junction', params: { bias: 0 }, title: 'Inside a PN junction',
        caption: 'Press **Restart** (the circular arrow) to watch the junction form: carriers diffuse across and recombine (flashes), leaving bare ions behind, − on the P side and + on the N side. The curve underneath shows the potential hill growing. Then try the Forward and Reverse presets: check which battery terminal faces the P side each time, and watch the depletion width and barrier height change.' },
      { type: 'formula', tex: 'V_B \\approx 0.7\\text{ V (silicon)} \\quad V_B \\approx 0.3\\text{ V (germanium)}', caption: 'Typical barrier potentials at 25 °C. They fall by roughly 2 mV for every °C of warming.',
        where: [['V_B', 'barrier potential across the depletion region, V']] },
      { type: 'callout', kind: 'note', title: 'You cannot measure it with a voltmeter', md:
        'Connect a meter across an unbiased diode and it reads 0 V. The barrier is real, but the contacts where the meter leads touch the silicon have their own built-in voltages that exactly cancel it. The barrier shows up only indirectly — as the voltage you must apply before much current flows.' },

      { type: 'text', md:
        '## Forward and reverse bias\n\n' +
        '**Forward bias**: connect the positive terminal to the P side (the **anode**) and the negative terminal to the N side (the **cathode**). The applied voltage opposes the built-in field, so the hill gets lower and the depletion region narrower. Below about 0.5 V almost nothing happens. As the applied voltage approaches the barrier potential, majority carriers pour across in huge numbers: electrons from the N side, holes from the P side. The current rises very steeply, so a forward-biased diode **must have something in series to limit the current**, usually a resistor.\n\n' +
        '**Reverse bias**: connect the positive terminal to the cathode. Now the applied voltage *adds* to the built-in field. The battery pulls the majority carriers away from the junction, the depletion region widens and the hill gets higher. No majority carriers can cross. The only current is a tiny [[leakage current]] carried by the few minority carriers that are swept across by the field — nanoamps for a small silicon diode at room temperature, roughly doubling for every 10 °C rise.' },
      { type: 'figure', svg: diodeSvg(), caption: 'The diode symbol points in the direction of conventional forward current: from anode (P) to cathode (N). On the component, a painted band marks the cathode.' },
      { type: 'check', question: { type: 'mcq',
        q: 'A diode is **reverse-biased**. What happens to the depletion region?',
        choices: ['It widens', 'It narrows', 'It disappears', 'It stays exactly the same'], answer: 0,
        explain: 'The applied voltage adds to the barrier and pulls majority carriers away from the junction, uncovering more ions. The depletion region gets **wider** and only a tiny leakage current flows.' } },

      { type: 'text', md:
        '## The I–V characteristic\n\n' +
        'The best summary of a diode is a graph of current against the voltage across it. Use the curve tracer below: set a supply voltage, and the circuit measures the diode voltage and current and plots a point. Step the supply up from 0 V in small amounts, then try negative values.' },
      { type: 'sim', id: 'diode-iv-tracer', params: { type: 'si', R: 1000 }, title: 'Trace the curve yourself',
        caption: 'Silicon, germanium, a red LED and a 5.1 V Zener are available. Notice the break marks on the voltage axis: the forward half spans about a volt, the reverse half 10 V. The current scale is the same on both sides, which is why the reverse leakage of a silicon diode looks like exactly zero. The [diode I–V lab](#lab-diode-iv-lab) takes you through the same bench step by step.' },
      { type: 'text', md:
        'Three regions stand out:\n\n' +
        '* **Forward, below the knee.** Until about 0.6 V (silicon) the current is tiny. Around the [[knee voltage]] it suddenly takes off, and above it the voltage hardly changes however much current flows — about 0.6–0.8 V for silicon, 0.2–0.3 V for germanium.\n' +
        '* **Reverse, before breakdown.** Only the leakage current flows — nanoamps in a small silicon diode, microamps at most in a large one. The diode behaves almost like an open switch.\n' +
        '* **Breakdown.** At the [[breakdown voltage]] the field in the depletion region is strong enough for carriers to knock more electrons out of bonds, which knock out more (an avalanche). The reverse current shoots up. An ordinary rectifier diode is usually destroyed by the heat; a **Zener diode** is built to work here safely, and its nearly constant breakdown voltage makes it a simple voltage reference (see [Zener, LED and special-purpose diodes](#lesson-special-diodes)).' },
      { type: 'figure', svg: ivRegionsSvg(), caption: 'The whole characteristic of a silicon diode with its regions named. The forward half is drawn to scale. In reverse, the leakage would be invisible on a milliamp scale, so the part below the axis is magnified; the reverse voltage axis is compressed too, because $V_{BR}$ is tens or hundreds of volts.' },
      { type: 'reveal', title: 'Dig deeper: the diode equation', md:
        'The forward curve follows an exponential law (the Shockley equation):\n\n' +
        '$$I_D = I_S \\left( e^{V_D / (n V_T)} - 1 \\right)$$\n\n' +
        'Here $I_S$ is the reverse saturation current (around 10⁻¹² A or less for a small silicon diode), $V_T = kT/q$ ≈ 25.9 mV at room temperature, and $n$ is between 1 and 2. Because of the exponential, every extra ~60 mV across a silicon junction multiplies the current by about ten. That is why the curve looks like a knee: going from 1 mA to 10 mA to 100 mA only moves the voltage from about 0.62 V to 0.68 V to 0.74 V. In reverse, the exponential term vanishes and $I_D \\approx -I_S$: the tiny leakage current.' },

      { type: 'text', md:
        '## Approximations: how much detail do you need?\n\n' +
        'You rarely need the exact curve. Engineers pick the simplest model that gives a good enough answer:' },
      { type: 'table', caption: 'Three diode models. Most hand calculations use the second one.',
        head: ['Model', 'Forward biased', 'Reverse biased', 'Good for'],
        rows: [
          ['1st — ideal', 'a closed switch: 0 V drop', 'an open switch: 0 A', 'quick checks; supplies much bigger than 0.7 V'],
          ['2nd — constant drop', 'a 0.7 V battery (0.3 V for Ge) in series with a closed switch', 'open switch', 'most circuit calculations'],
          ['3rd — with bulk resistance', '0.7 V plus a small resistance $r_B$ (a few ohms or less)', 'open switch (or a very high resistance)', 'large currents, low-voltage circuits'],
        ] },
      { type: 'figure', svg: modelsSvg(), caption: 'Each model replaces the curved characteristic (dashed) with straight lines. Above each graph is what the forward-biased diode is replaced by in the circuit; reverse-biased, the switch is open in all three. The third model (drawn here with $r_B$ = 1 Ω) follows the real curve closely even at 200 mA.' },
      { type: 'formula', tex: 'I_D = \\frac{V_S - V_K}{R}', caption: 'Diode in series with a resistor (2nd approximation; use $V_K = 0$ for an ideal diode).',
        where: [['I_D', 'diode (and loop) current, A'], ['V_S', 'supply voltage, V'], ['V_K', 'diode drop: 0.7 V silicon, 0.3 V germanium, ≈2 V red LED'], ['R', 'series resistance, Ω']] },
      { type: 'formula', tex: 'V_D = V_K + I_D \\, r_B', caption: '3rd approximation: the drop grows a little with current.',
        where: [['V_D', 'voltage across the diode, V'], ['r_B', 'bulk resistance of the P and N material, Ω']] },
      { type: 'example', title: 'Does the 0.7 V matter?',
        problem: 'A silicon diode is in series with a resistor across a DC supply. Find the current with the ideal and with the 0.7 V model for (a) 12 V and 2.2 kΩ, (b) 1.5 V and 100 Ω.',
        steps: [
          '(a) Ideal: $I = 12 / 2200$ = 5.45 mA. 0.7 V model: $I = (12 - 0.7) / 2200$ = **5.14 mA**. The ideal answer is only about 6 % too high.',
          '(b) Ideal: $I = 1.5 / 100$ = 15 mA. 0.7 V model: $I = (1.5 - 0.7) / 100$ = **8 mA**. Now the ideal model is almost 90 % too high!',
          'Rule of thumb: when the supply is more than about ten times the diode drop, the ideal model is fine. With low supplies, always include the 0.7 V.',
          'Check the result is sensible: the diode drop must be smaller than the supply, and the current must flow from anode to cathode. If the supply were reversed, $I \\approx 0$.',
        ],
        answer: '(a) 5.14 mA (ideal: 5.45 mA). (b) 8 mA (ideal: 15 mA).',
        figure: { svg: dropMattersSvg(true), caption: 'The two circuits as given: the same diode, a large supply voltage in (a) and a small one in (b).' },
        solved: { svg: dropMattersSvg(),
          caption: 'The two circuits of the example. The bar under each shows how the supply voltage is shared: 0.7 V is a sliver of 12 V but almost half of 1.5 V, which is why leaving it out hardly matters in (a) and nearly doubles the answer in (b).' } },
      { type: 'check', question: { type: 'mcq',
        q: 'The same silicon diode and a 1 kΩ resistor are in series across 9 V, but the diode is now **reverse-biased**. About what voltage appears across the diode?',
        choices: ['0 V', '0.7 V', '8.3 V', 'About 9 V'], answer: 3, fixedOrder: true,
        explain: 'A reverse-biased diode passes almost no current, so the resistor drops almost nothing ($V = IR \\approx 0$) and by Kirchhoff’s voltage law the diode has to take the **whole supply, about 9 V**. The 0.7 V figure belongs only to a diode that is forward-biased and conducting. This is why a diode’s reverse-voltage rating matters.' } },

      { type: 'text', md:
        '## LEDs: diodes that glow\n\n' +
        'In a silicon diode, the energy released when electrons recombine with holes becomes heat. In compounds such as gallium arsenide phosphide or indium gallium nitride, much of it comes out as light — a [[light-emitting diode]]. The color depends on the material, and so does the forward voltage: roughly 1.8–2.2 V for red, orange and yellow, 2–3.5 V for green and about 3 V or more for blue and white. A typical indicator LED is happy with 5–20 mA and can withstand only about 5 V in reverse. (LED types, colors and Zener circuits get a lesson of their own: [Zener, LED and special-purpose diodes](#lesson-special-diodes).)\n\n' +
        'Like any diode, an LED connected straight across a supply will draw far too much current. Always add a series resistor:' },
      { type: 'formula', tex: 'R = \\frac{V_S - V_F}{I_F}', caption: 'Current-limiting resistor for an LED.',
        where: [['R', 'series resistor, Ω (pick the next larger standard value)'], ['V_S', 'supply voltage, V'], ['V_F', 'LED forward voltage at the chosen current, V'], ['I_F', 'wanted LED current, A']] },
      { type: 'example', title: 'An indicator LED on a 5 V rail',
        problem: 'A red LED with $V_F$ = 2.0 V should run at about 15 mA from 5 V. Choose the resistor and find the power it dissipates.',
        steps: [
          'Voltage left for the resistor: 5 − 2.0 = 3.0 V.',
          '$R = 3.0 / 0.015$ = 200 Ω. The nearest E12 value above is **220 Ω**.',
          'Actual current: $I = 3.0 / 220$ = 13.6 mA — close enough, and slightly on the safe side.',
          'Resistor power: $P = I^2 R = (0.0136)^2 × 220$ ≈ 41 mW, so a ¼ W resistor is plenty.',
        ],
        answer: '220 Ω, giving 13.6 mA and about 41 mW in the resistor.',
        figure: { svg: ledSvg(true), caption: 'The circuit as given: the LED needs 2.0 V, and the resistor has to take up the rest of the 5 V.' },
        solved: { svg: ledSvg(),
          caption: 'The circuit of the example: the resistor takes up the 3.0 V that the LED does not need, and so sets the current. The LED symbol is a diode with two arrows for the light. On a new through-hole LED the longer lead is the anode, and the rim has a flat on the cathode side.' } },
      { type: 'keys', calc: '(5-2)/15e-3', unit: 'Ω', title: 'On the calculator: $R = (V_S - V_F)/I_F$',
        caption: 'The parentheses make the calculator subtract before it divides. Without them it works out 5 − (2 ÷ 0.015), which is not a resistance at all.' },
      { type: 'check', question: { type: 'numeric',
        q: 'A green LED with $V_F$ = 2.2 V must run at 10 mA from a 9 V battery. What series resistance is needed (before rounding to a standard value)?',
        answer: 680, unit: 'Ω', tolerance: 0.02,
        calc: '(9-2.2)/10e-3',
        explain: '$R = (9 - 2.2) / 0.010 = 6.8 / 0.010$ = **680 Ω** — which happens to be a standard E12 value.' } },

      { type: 'text', md:
        '## Ratings\n\n' +
        'Datasheets list the limits that must not be exceeded. The important ones are:\n\n' +
        '* **Maximum forward current** ($I_F$ or $I_O$ for average rectified current) — e.g. 1 A for the common 1N4001–1N4007 family, about 0.2 A for a small-signal 1N4148.\n' +
        '* **Peak reverse voltage** — written $V_{RRM}$, PRV or [[peak inverse voltage|PIV]]: the largest reverse voltage before breakdown risk. The 1N4001 is rated 50 V and the 1N4007 1000 V; otherwise they are the same.\n' +
        '* **Surge current** ($I_{FSM}$) — a large but very short current the diode can survive, for example when a power supply first charges its capacitor.\n' +
        '* **Power dissipation** — roughly $P = V_F \\times I_F$; for 1 A at 0.9 V that is almost 1 W of heat.\n' +
        '* **Reverse leakage current** ($I_R$) at a stated voltage and temperature.\n\n' +
        'Leave a safety margin — 20 % or more on current and voltage is common practice.' },

      { type: 'text', md:
        '## Testing a diode with a multimeter\n\n' +
        'Most digital [multimeters](#lesson-multimeters) have a **diode test** position (a diode symbol on the dial). It pushes a small current from the red lead to the black lead and displays the voltage across the part:\n\n' +
        '* Red on the anode, black on the cathode: a good silicon diode reads about **0.5–0.7 V** (germanium about 0.2–0.3 V; an LED around 1.6–3 V and may glow faintly).\n' +
        '* Leads reversed: the display shows **OL** (over-range), because almost no current can flow.\n' +
        '* **Shorted** diode: close to 0 V in both directions. **Open** diode: OL in both directions.\n\n' +
        'On an analog ohmmeter or a resistance range the idea is the same: low resistance one way, very high the other way. The exact ohms reading means little because the diode is non-linear. Test diodes out of circuit, or at least with the power off, so other parts do not confuse the result.' },
      { type: 'figure', svg: meterTestSvg(), caption: 'A good diode gives a reading one way only. About 0 V both ways means the diode is shorted; OL both ways means it is open.' },
      { type: 'check', question: { type: 'mcq',
        q: 'On diode test, a diode shows **OL** with the leads either way around. What is wrong?',
        choices: ['The diode is open', 'The diode is shorted', 'Nothing — that is normal', 'It is a germanium diode'], answer: 0,
        explain: 'A good diode conducts in one direction (≈0.6 V reading). OL in both directions means no current can flow at all — the diode is **open**. A shorted diode would read near 0 V both ways.' } },

      { type: 'callout', kind: 'warning', title: 'Common mistakes', md:
        '* **No series resistor.** Above the knee the current is set by the rest of the circuit, not by the diode. Straight across a supply, a diode or LED draws whatever the supply can give and burns out.\n' +
        '* **Expecting 0.7 V across a blocking diode.** 0.7 V is the drop of a *conducting* silicon diode. Reverse-biased, it takes whatever voltage the circuit puts across it — often the whole supply.\n' +
        '* **Leaving out the 0.7 V when the supply is small.** With a 12 V supply the error is a few percent; with 1.5 V it nearly doubles the answer.\n' +
        '* **Reading the symbol backward.** The arrowhead points the way conventional current flows, from anode to cathode; the bar, like the band on the package, is the cathode.' },
      { type: 'text', md:
        'The next lesson puts the one-way property to work: [rectifiers and power supplies](#lesson-rectifiers) turn AC into DC with one, two or four diodes.' },

      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'led-resistor', height: 400 }, title: 'An LED and its series resistor',
        caption: 'The resistor sets the LED current. Make it smaller and the current rises until the builder warns that the LED is over its limit; turn the LED around and no current flows at all.' },
      { type: 'keypoints', items: [
        'At a PN junction, diffusion and recombination leave a **depletion region** of fixed ions with no free carriers; its field is the **barrier potential** (≈0.7 V Si, ≈0.3 V Ge).',
        '**Forward bias** (+ to anode/P) lowers the barrier and narrows the depletion region; current rises steeply above the knee and must be limited by a resistor.',
        '**Reverse bias** widens the depletion region; only a tiny minority-carrier leakage current flows until **breakdown**.',
        'Models: ideal (switch), 2nd (0.7 V drop), 3rd (0.7 V + $r_B$). For a series circuit, $I = (V_S - V_K)/R$.',
        'LEDs have larger forward voltages (≈2 V red, ≈3 V blue/white); size the resistor with $R = (V_S - V_F)/I_F$.',
        'Key ratings: maximum forward current, peak reverse voltage (PIV), surge current, power.',
        'Diode test: ≈0.6 V one way and OL the other is good; 0 V both ways is shorted; OL both ways is open.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'What is the approximate barrier potential of a **silicon** PN junction at room temperature?',
        choices: ['0.3 V', '0.7 V', '1.4 V', '5.1 V'], answer: 1, fixedOrder: true,
        explain: 'Silicon: about **0.7 V**. Germanium is about 0.3 V; 1.4 V is two silicon diodes in series.' },
      { type: 'order', q: 'Put the steps of junction formation in order.',
        items: ['Electrons and holes diffuse across the boundary', 'They recombine near the junction', 'Uncovered fixed ions are left on both sides', 'The ions’ field stops further diffusion: equilibrium'],
        explain: 'Diffusion comes first; recombination removes the carriers; the uncovered ions form the depletion region, and their field builds up until it balances diffusion.' },
      { type: 'tf', q: 'Forward bias makes the depletion region narrower.',
        answer: true,
        explain: 'The applied voltage opposes the built-in field, pushing majority carriers toward the junction, so the depletion region shrinks and the barrier is lowered.' },
      { type: 'numeric', q: 'A silicon diode and a 1 kΩ resistor are in series across 9 V, with the diode forward-biased. Using the 0.7 V model, what current flows?',
        answer: 0.0083, unit: 'A', tolerance: 0.02,
        calc: '(9-0.7)/1e3',
        explain: '$I = (9 - 0.7)/1000$ = **8.3 mA**.' },
      { type: 'multi', q: 'Which of these statements about a **reverse-biased** silicon diode (below breakdown) are true? (Select all that apply.)',
        choices: ['Only a very small leakage current flows', 'The leakage is carried by minority carriers', 'The leakage current increases with temperature', 'The diode drops about 0.7 V'],
        answer: [0, 1, 2],
        explain: 'Reverse current is a tiny minority-carrier leakage that grows with temperature. The 0.7 V drop applies only when the diode is forward-biased and conducting.' },
      { type: 'match', q: 'Match each device with its typical forward voltage when conducting.',
        pairs: [['Germanium diode', '≈ 0.3 V'], ['Silicon diode', '≈ 0.7 V'], ['Red LED', '≈ 2 V'], ['Blue LED', '≈ 3.2 V']],
        explain: 'The forward voltage grows with the energy needed to cross the junction: germanium is lowest, then silicon; LEDs need more, and blue (higher-energy light) needs most.' },
      { type: 'numeric', q: 'A white LED ($V_F$ = 3.2 V) should run at 20 mA from a 12 V supply. What series resistance is needed?',
        answer: 440, unit: 'Ω', tolerance: 0.02,
        calc: '(12-3.2)/20e-3',
        explain: '$R = (12 - 3.2)/0.020 = 8.8/0.020$ = **440 Ω**. In practice you would choose 470 Ω, giving about 18.7 mA.' },
      { type: 'mcq', q: 'A diode reads about 0 V in **both** directions on a meter’s diode-test range. The diode is…',
        choices: ['shorted', 'open', 'good', 'a Zener'], answer: 0,
        explain: 'A good diode reads ≈0.6 V one way and OL the other. A reading near zero both ways means the junction has failed **short**.' },
      { type: 'gen', exercise: 'diode-series-current' },
      { type: 'gen', exercise: 'led-resistor' },
    ],
  });
})();
