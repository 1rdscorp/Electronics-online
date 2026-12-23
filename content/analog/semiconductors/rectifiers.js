/* Lesson: Rectifiers and DC power supplies (Analog → Semiconductor devices). */
(function () {
  'use strict';

  const K = EL.semiKit;

  // Block diagram of a linear power supply, with a small waveform under each stage
  // (a vertical version is used on phones). All four waveforms share one voltage scale.
  function supplySvg() {
    const S = (u) => Math.sin(u * 4 * Math.PI);
    const full = (u) => Math.abs(S(u));
    // capacitor voltage: topped up at each rectified peak (u = 1/8, 3/8, …), sagging in between
    const filt = (u) => {
      const ph = (u * 4 + 0.5) % 1;
      return ph < 0.8 ? 0.95 - (0.23 * ph) / 0.8 : 0.72 + (0.23 * (ph - 0.8)) / 0.2;
    };
    const stages = [
      ['Transformer', 'steps 120 V down', S, 'low-voltage AC'],
      ['Rectifier', 'diodes', full, 'pulsating DC'],
      ['Filter', 'capacitor', filt, 'DC + ripple'],
      // a regulator can only take voltage away, so its output sits below the lowest point of the ripple
      ['Regulator', 'Zener or IC', () => 0.6, 'steady DC'],
    ];
    const aria = 'Block diagram of a DC power supply: transformer, rectifier, filter, regulator, load, with the waveform after each stage: a sine wave, a row of humps, a nearly level line with ripple, and a steady level below the ripple';
    const box = (b, x, y, label, sub) => {
      b.rect(x, y, 118, 56, { fill: b.C.panel, c: b.C.line, w: 1.5, r: 9 });
      b.text(x + 59, y + 25, label, { sz: 13.5, b: 2 });
      b.text(x + 59, y + 43, sub, { sz: 11.5, c: b.C.muted, b: 0 });
    };
    const load = (b, x, y) => {
      b.rect(x, y, 118, 56, { c: b.C.muted, w: 1.5, r: 9, dash: '5 4' });
      b.text(x + 59, y + 33, 'Load', { sz: 13.5, b: 2 });
    };
    // waveform f(u) in [-1, 1] for u in [0, 1], drawn w wide around the 0 V line y0
    const wave = (b, x, y0, w, amp, f, col) => {
      const pts = [];
      for (let k = 0; k <= 80; k++) pts.push([x + (k / 80) * w, y0 - f(k / 80) * amp]);
      b.line(x - 4, y0, x + w + 4, y0, { c: b.C.line, w: 1.5 });
      b.wire(pts, { c: col, w: 2.4 });
    };
    // wide: one row of blocks, waveforms underneath
    const wd = K.fig(720, 212, aria);
    stages.forEach((st, i) => {
      const x = 10 + i * 142;
      box(wd, x, 12, st[0], st[1]);
      wd.arrow(x + 120, 40, x + 140, 40, { c: wd.C.wire, w: 2, head: 8 });
      wave(wd, x + 11, 140, 96, 30, st[2], i ? wd.C.accent : wd.C.analog);
      wd.text(x + 59, 196, st[3], { sz: 12, c: wd.C.muted, b: 0 });
    });
    wd.line(10 + 142, 110, 10 + 3 * 142 + 111, 110, { c: wd.C.muted, w: 1.2, dash: '3 4' });
    wd.text(10 + 3 * 142 + 118, 114, 'peak', { a: 'l', sz: 11.5, c: wd.C.muted, b: 0 });
    wd.text(10 + 3 * 142 + 118, 144, '0 V', { a: 'l', sz: 11.5, c: wd.C.muted, b: 0 });
    load(wd, 578, 12);
    // narrow: one stage per row, waveform to the right
    const nr = K.fig(330, 446, aria);
    stages.forEach((st, i) => {
      const y = 8 + i * 88;
      box(nr, 8, y, st[0], st[1]);
      nr.arrow(67, y + 58, 67, y + 86, { c: nr.C.wire, w: 2, head: 8 });
      wave(nr, 150, y + 36, 168, 20, st[2], i ? nr.C.accent : nr.C.analog);
      nr.text(234, y + 74, st[3], { sz: 12, c: nr.C.muted, b: 0 });
    });
    load(nr, 8, 8 + 4 * 88);
    return K.figPair(wd.svg(), nr.svg());
  }

  // Transformer: primary, core and a secondary winding from (x, y1) to (x, y2); tap adds a center connection.
  function xfmr(b, x, y1, y2) {
    const n = Math.round((y2 - y1) / 20);
    b.coil(x - 29, y1, x - 29, y2, { n, r: (y2 - y1) / n / 2, flip: 1 });
    b.line(x - 17, y1, x - 17, y2, { c: b.C.muted, w: 1.6 });
    b.line(x - 12, y1, x - 12, y2, { c: b.C.muted, w: 1.6 });
    b.coil(x, y1, x, y2, { n, r: (y2 - y1) / n / 2 });
    b.line(x - 29, y1, x - 44, y1);
    b.line(x - 29, y2, x - 44, y2);
  }

  // The worked example "Bridge versus center-tap" at the instant of the positive peak, with its voltages.
  function ctBridgeSvg() {
    const b = K.fig(760, 300, 'Two rectifiers on the same 24 volt transformer at the positive peak. Center-tapped: the top half of the winding gives 17.0 volts, D1 conducts, the output is 16.3 volts and D2 blocks 33.3 volts. Bridge: the whole 33.9 volts is used, D1 and D4 conduct, the output is 32.5 volts and D2 and D3 each block 33.2 volts');
    const C = b.C;
    const on = { fill: C.good, c: C.good, s: 11 };
    const off = { s: 11 };
    const volt = (x, y, s, a) => b.text(x, y, s, { a, sz: 12.5, c: C.accent, halo: 1 });
    // ---- center-tapped
    b.text(180, 22, 'Center-tapped: half the winding at a time', { sz: 14 });
    xfmr(b, 74, 60, 220);
    b.wire([[74, 60], [128, 60]]);
    b.diode(128, 60, 208, 60, on);
    b.wire([[208, 60], [262, 60], [262, 220], [208, 220]]);
    b.wire([[74, 220], [128, 220]]);
    b.diode(128, 220, 208, 220, off);
    b.wire([[74, 140], [118, 140]]);
    b.res(118, 140, 218, 140);
    b.line(218, 140, 262, 140);
    b.dot(262, 140);
    b.dot(96, 140);
    b.gnd(96, 140);
    b.text(184, 44, 'D1 conducts', { sz: 12.5, c: C.good });
    b.text(168, 87, '0.7 V', { sz: 12, c: C.muted, b: 0 });
    b.text(168, 246, 'D2 blocks', { sz: 12.5, c: C.bad });
    b.text(168, 124, 'R_{L}', { sz: 13 });
    b.arrow(206, 160, 132, 160, { c: C.analog, w: 2, head: 8 });
    volt(100, 51, '+17.0 V', 'm');
    volt(100, 238, '−17.0 V', 'm');
    volt(118, 176, '0 V', 'l');
    volt(272, 144.5, '+16.3 V', 'l');
    b.text(180, 284, 'Across D2: 17.0 V + 16.3 V = 33.3 V in reverse', { sz: 12.5, c: C.bad, b: 0 });
    // ---- bridge
    const ox = 388;
    b.text(ox + 190, 22, 'Bridge: the whole winding, all the time', { sz: 14 });
    xfmr(b, ox + 66, 60, 220);
    const T = [ox + 186, 80], R = [ox + 246, 140], B = [ox + 186, 200], L = [ox + 126, 140];
    b.wire([[ox + 66, 60], [T[0], 60], T]);
    b.wire([[ox + 66, 220], [B[0], 220], B]);
    b.diode(L[0], L[1], T[0], T[1], off); // D3
    b.diode(T[0], T[1], R[0], R[1], on); // D1
    b.diode(L[0], L[1], B[0], B[1], on); // D4
    b.diode(B[0], B[1], R[0], R[1], off); // D2
    [T, R, B, L].forEach((p) => b.dot(p[0], p[1]));
    b.wire([R, [ox + 322, 140], [ox + 322, 150]]);
    b.res(ox + 322, 150, ox + 322, 232);
    b.wire([[ox + 322, 232], [ox + 322, 252], [L[0], 252], [L[0], 227]]);
    b.path('M' + L[0] + ',227A7,7 0 0 1 ' + L[0] + ',213', { c: C.wire });
    b.line(L[0], 213, L[0], L[1]);
    b.dot(ox + 230, 252);
    b.gnd(ox + 230, 252);
    b.text(T[0] + 44, 103, 'D1', { sz: 12.5, c: C.good });
    b.text(B[0] - 44, 186, 'D4', { sz: 12.5, c: C.good });
    b.text(T[0] - 44, 103, 'D3', { sz: 12.5, c: C.bad });
    b.text(B[0] + 44, 186, 'D2', { sz: 12.5, c: C.bad });
    b.text(ox + 340, 196, 'R_{L}', { a: 'l', sz: 13 });
    b.arrow(ox + 306, 166, ox + 306, 218, { c: C.analog, w: 2, head: 8 });
    volt(ox + 120, 51, '+33.2 V', 'm');
    volt(ox + 96, 238, '−0.7 V', 'm');
    volt(L[0] - 9, 133, '0 V', 'r');
    volt(ox + 290, 131, '+32.5 V', 'm');
    b.text(ox + 190, 284, 'D2 and D3 each block 32.5 V + 0.7 V = 33.2 V', { sz: 12.5, c: C.bad, b: 0 });
    return b.svg();
  }

  // Output of a full-wave rectifier with a filter capacitor, computed step by step for a 16 V peak,
  // 60 Hz line, 330 Ω load and a deliberately small 100 µF capacitor so that the ripple shows.
  function rippleSvg() {
    const b = K.fig(720, 404, 'Top: the voltage across the filter capacitor. It follows the rectified sine wave up to each peak, then sags along a slow discharge curve until the next peak; the ripple, the DC level and the ripple period are marked. Bottom: the diode current, a short tall pulse just before each peak, compared with the nearly steady load current');
    const C = b.C;
    const Vp = 16, R = 330, Cap = 100e-6, w = 2 * Math.PI * 60, dt = 5e-6;
    const vs = (t) => Vp * Math.abs(Math.sin(w * t));
    // run a few cycles to settle, then record 25 ms starting at a zero crossing
    const pts = [];
    let v = 0;
    for (let k = 0; k * dt < 0.075; k++) {
      const t = k * dt;
      const charge = Cap * ((vs(t + dt) - vs(t)) / dt) + vs(t) / R; // diode current if it follows the input
      const onNow = vs(t) >= v && charge > 0;
      if (onNow) v = vs(t);
      else v *= Math.exp(-dt / (R * Cap));
      if (t >= 0.05 && k % 8 === 0) pts.push({ t: (t - 0.05) * 1000, v, id: onNow ? charge : 0 });
    }
    const vmin = Math.min.apply(null, pts.map((p) => p.v));
    const vdc = (Vp + vmin) / 2;
    const T1 = { x: 64, y: 46, w: 580, h: 168 }, T2 = { x: 64, y: 268, w: 580, h: 92 };
    const ms = (t) => (Math.round(t * 10) / 10) + ' ms';
    const P1 = b.axes(T1, { x0: 0, x1: 25, y0: 0, y1: 18, xt: [], yt: [4, 8, 12, 16], fy: (y) => y + ' V' });
    const P2 = b.axes(T2, { x0: 0, x1: 25, y0: 0, y1: 0.6, xt: [25 / 3, 50 / 3, 25], yt: [0.2, 0.4], fy: (y) => y + ' A', fx: ms, xl: 'time' });
    // the intervals in which the diodes conduct, shaded through both graphs
    let start = null;
    pts.forEach((p, k) => {
      if (p.id > 0 && start == null) start = p.t;
      if ((p.id === 0 || k === pts.length - 1) && start != null) {
        b.rect(P1.X(start), T1.y, P1.X(p.t) - P1.X(start), T2.y + T2.h - T1.y, { fill: C.analog, c: 'none', w: 0, fop: 0.13 });
        start = null;
      }
    });
    b.curve((t) => vs(t / 1000), P1, 0, 25, { c: C.muted, w: 1.6, dash: '5 4', n: 300 });
    b.line(T1.x, P1.Y(Vp), T1.x + T1.w + 8, P1.Y(Vp), { c: C.muted, w: 1.2, dash: '3 4' });
    b.line(T1.x, P1.Y(vdc), T1.x + T1.w + 8, P1.Y(vdc), { c: C.good, w: 1.6, dash: '7 4' });
    b.line(T1.x + T1.w, P1.Y(vmin), T1.x + T1.w + 22, P1.Y(vmin), { c: C.muted, w: 1.2, dash: '3 4' });
    b.wire(pts.map((p) => [P1.X(p.t), P1.Y(p.v)]), { c: C.accent, w: 2.8 });
    b.wire(pts.map((p) => [P2.X(p.t), P2.Y(p.id)]), { c: C.analog, w: 2.4 });
    b.wire(pts.map((p) => [P2.X(p.t), P2.Y(p.v / R)]), { c: C.accent, w: 2, dash: '6 4' });
    // labels
    b.text(T1.x + 8, 38, 'V_{p(out)}', { a: 'l', sz: 12.5 });
    b.arrow(T1.x + T1.w + 16, P1.Y(Vp), T1.x + T1.w + 16, P1.Y(vmin), { c: C.ink, w: 1.5, head: 6, both: 1 });
    b.text(T1.x + T1.w + 12, P1.Y(Vp) - 10, 'V_{r(pp)}', { a: 'l', sz: 12.5 });
    b.text(T1.x + T1.w + 26, P1.Y(vdc) + 5, 'V_{DC}', { a: 'l', sz: 12.5, c: C.good });
    const tp = 25 / 6; // first peak, ms
    b.arrow(P1.X(tp), P1.Y(2.6), P1.X(tp + 25 / 3), P1.Y(2.6), { c: C.ink, w: 1.5, head: 7, both: 1 });
    b.text(P1.X(tp + 25 / 6), P1.Y(2.6) - 8, 'one ripple period, T = 1/f_{r}', { sz: 12.5, halo: 1 });
    b.text(P1.X(tp + 25 / 6) + 6, P1.Y(9.4), 'the capacitor alone', { sz: 12.5, c: C.accent, halo: 1 });
    b.text(P1.X(tp + 25 / 6) + 6, P1.Y(9.4) + 16, 'feeds the load', { sz: 12.5, c: C.accent, halo: 1 });
    b.text(P1.X(tp + 50 / 3) - 16, 38, 'diodes conduct: the capacitor recharges', { sz: 12.5, c: C.analog });
    b.text(T2.x + 8, T2.y - 8, 'current', { a: 'l', sz: 12.5 });
    b.text(P2.X(tp + 25 / 6), P2.Y(0.5), 'diode current: short, tall pulses', { sz: 12.5, c: C.analog, halo: 1 });
    b.text(P2.X(tp + 25 / 6) + 10, P2.Y(0.1), 'load current', { sz: 12.5, c: C.accent, halo: 1 });
    return b.svg();
  }

  // The Zener regulator of the worked example, with the load connected and unplugged.
  // given: the circuit once, with the load connected and without the resistor value and the currents.
  function zenerSvg(given) {
    const b = given
      ? K.fig(380, 214, 'A Zener regulator: 9 volts in, a series resistor R S, a 5.1 volt Zener diode across the output and a load that draws 15 milliamps')
      : K.fig(720, 262, 'A Zener regulator: 9 volts in, a 150 ohm series resistor, a 5.1 volt Zener diode across the output. With the load connected, 26 milliamps through the resistor splits into 11 milliamps in the Zener and 15 milliamps in the load. With the load unplugged, all 26 milliamps flow in the Zener');
    const C = b.C;
    const one = (ox, title, iz, loaded, note) => {
      const yt = 82, yb = 184;
      if (!given) b.text(ox + 170, 22, title, { sz: 14 });
      b.line(ox + 31, yt, ox + 56, yt);
      b.res(ox + 56, yt, ox + 146, yt);
      b.wire([[ox + 146, yt], [ox + 268, yt]]);
      b.wire([[ox + 31, yb], [ox + 268, yb]]);
      b.diode(ox + 186, yb, ox + 186, yt, { kind: 'zener', s: 11 });
      b.dot(ox + 186, yt);
      b.dot(ox + 186, yb);
      b.term(ox + 26, yt);
      b.term(ox + 26, yb);
      b.dot(ox + 100, yb);
      b.gnd(ox + 100, yb);
      b.text(ox + 26, yt - 14, '+9 V', { sz: 13, c: C.pos });
      if (given) b.text(ox + 101, yt - 14, 'R_{S}', { sz: 12.5 });
      else {
        b.text(ox + 101, yt - 30, 'R_{S} = 150 Ω', { sz: 12.5 });
        b.text(ox + 101, yt - 14, 'drops 3.9 V', { sz: 12, c: C.muted, b: 0 });
        b.arrow(ox + 68, yt + 20, ox + 134, yt + 20, { c: C.analog, w: 2, head: 8 });
        b.text(ox + 101, yt + 40, '26 mA', { sz: 13, c: C.analog });
        b.arrow(ox + 166, yt + 26, ox + 166, yb - 26, { c: C.analog, w: 2, head: 8 });
        b.text(ox + 158, (yt + yb) / 2 + 5, iz, { a: 'r', sz: 13, c: C.analog });
      }
      b.text(ox + 204, (yt + yb) / 2 - 3, '5.1 V', { a: 'l', sz: 13, c: C.accent });
      b.text(ox + 204, (yt + yb) / 2 + 13, 'Zener', { a: 'l', sz: 12, c: C.muted, b: 0 });
      if (loaded) {
        b.wire([[ox + 268, yt], [ox + 286, yt], [ox + 286, yt + 6]]);
        b.res(ox + 286, yt + 6, ox + 286, yb - 6);
        b.wire([[ox + 286, yb - 6], [ox + 286, yb], [ox + 268, yb]]);
        b.arrow(ox + 304, yt + 26, ox + 304, yb - 26, { c: C.analog, w: 2, head: 8 });
        b.text(ox + 312, (yt + yb) / 2 - 3, '15 mA', { a: 'l', sz: 13, c: C.analog });
        b.text(ox + 312, (yt + yb) / 2 + 13, 'load', { a: 'l', sz: 12, c: C.muted, b: 0 });
      } else {
        b.term(ox + 272, yt);
        b.term(ox + 272, yb);
        b.text(ox + 284, (yt + yb) / 2 - 3, 'no load:', { a: 'l', sz: 12, c: C.muted, b: 0 });
        b.text(ox + 284, (yt + yb) / 2 + 13, '0 mA', { a: 'l', sz: 13, c: C.analog });
      }
      if (!given) b.text(ox + 170, 244, note, { sz: 12.5, c: C.muted, b: 0 });
    };
    if (given) { one(4, '', '', true, ''); return b.svg(); }
    one(4, 'Load connected', '11 mA', true, 'Zener power: 5.1 V × 11 mA ≈ 0.06 W');
    one(366, 'Load unplugged', '26 mA', false, 'Zener power: 5.1 V × 26 mA ≈ 0.13 W, its worst case');
    return b.svg();
  }

  EL.lesson({
    id: 'rectifiers',
    subcategory: 'semiconductors',
    title: 'Rectifiers and DC power supplies',
    summary: 'Turn AC line power into steady DC: half-wave, center-tapped and bridge rectifiers, the capacitor filter and its ripple, and a first look at regulation.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Name the stages of a linear DC power supply and what each one does',
      'Explain how half-wave, center-tapped full-wave and bridge rectifiers work',
      'Calculate peak output, average (DC) output and ripple frequency for each rectifier',
      'Find the peak inverse voltage (PIV) each diode must withstand',
      'Estimate the ripple of a capacitor-input filter with $V_r \\approx I_L / (f_r C)$',
      'Describe how a Zener diode or regulator holds the output steady',
    ],
    references: [
      { book: 'grob', where: 'Chapter 27, sections 27-6 Rectifier Circuits and 27-7 Special Diodes' },
      { book: 'floyd', where: 'Chapter 16, sections 16-4 Diode Rectifiers, 16-5 Power Supplies and 16-6 Special-Purpose Diodes' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.2.5 Diode/Rectifier Applications); Chapter 11, Voltage Regulators and Power Supplies (11.3 The Transformer to 11.6 Technical Points about Ripple Reduction)' },
    ],
    tags: ['rectifier', 'power supply', 'bridge rectifier', 'ripple', 'filter capacitor', 'PIV', 'Zener'],
    blocks: [
      { type: 'text', md:
        'The wall outlet supplies alternating current, but nearly every electronic circuit — from a phone charger to an amplifier — needs a steady DC voltage. Converting one into the other is the job of a **power supply**, and its heart is the [[rectifier]]: a diode circuit that lets current through the load in one direction only.' },
      { type: 'figure', svg: supplySvg(), caption: 'A classic linear power supply. Each stage cleans up the waveform a little more. Notice that the regulated output is lower than the lowest point of the ripple: a regulator can only remove voltage, never add it.' },
      { type: 'text', md:
        '1. A [transformer](#lesson-transformers) steps the 120 V line voltage down (and isolates the circuit from the AC line for safety).\n' +
        '2. The **rectifier** turns the AC into *pulsating* DC: it always has the same polarity but rises and falls.\n' +
        '3. A **filter**, usually a large capacitor, fills in the gaps between pulses. What is left of the variation is the [[ripple]].\n' +
        '4. A **regulator** removes most of the remaining ripple and holds the output constant even when the load or the line voltage changes.\n\n' +
        'In this lesson all voltages are **peak** values unless they say otherwise. Remember that a transformer labeled “12 V” means 12 V [rms](#lesson-sine-wave), so its peak is $12 \\times \\sqrt{2}$ ≈ 17 V.' },
      { type: 'callout', kind: 'safety', title: 'Line voltage is dangerous', md:
        'Experiment with low-voltage transformers or plug-in AC adapters only. The primary side of a power supply carries line voltage, and the large filter capacitors can stay charged after the plug is pulled. The lesson on [electrical safety](#lesson-electrical-safety) explains the hazards.' },

      { type: 'text', md:
        '## The half-wave rectifier\n\n' +
        'The simplest rectifier is one diode in series with the load. During the positive half-cycle the anode is positive, the diode conducts and the load sees the input minus the diode drop. During the negative half-cycle the diode is reverse-biased and blocks; the load voltage is zero. Half of every cycle is simply thrown away.' },
      { type: 'sim', id: 'rectifier-scope', params: { mode: 'half', filter: false }, title: 'Half-wave rectifier',
        caption: 'The yellow trace is the transformer secondary, cyan is the voltage across the load. The diode turns green while it conducts; the moving dots show the current path. Slow the playback down to follow one cycle.' },
      { type: 'formula', tex: 'V_{p(out)} = V_{p(sec)} - 0.7\\text{ V} \\quad\\quad V_{DC} = \\frac{V_{p(out)}}{\\pi} \\approx 0.318\\,V_{p(out)}', caption: 'Half-wave rectifier (silicon diode). The output frequency equals the input frequency.',
        where: [['V_{p(sec)}', 'peak voltage of the transformer secondary, V'], ['V_{p(out)}', 'peak voltage across the load, V'], ['V_{DC}', 'average (DC) value of the output — what a DC voltmeter reads, V']] },
      { type: 'text', md:
        'Why divide by π? The average height of one half-sine hump, taken over the half-cycle it fills, is $2V_p/\\pi \\approx 0.637\\,V_p$. In a half-wave output the hump is there for only half of each cycle and the other half is zero, so the average over the whole cycle is half of that: $V_p/\\pi \\approx 0.318\\,V_p$. A DC voltmeter on the output reads this average. (The simulator’s DC reading is a few percent lower still: the diode conducts only while the input is above about 0.7 V, slightly less than half the cycle, and the formula ignores that.)\n\n' +
        'Each diode must also withstand the reverse voltage while it is blocking: the [[peak inverse voltage]] (PIV). Without a filter capacitor, the half-wave diode sees the full secondary peak in reverse; with a capacitor holding the output up near the peak, it sees nearly **twice** that.' },
      { type: 'example', title: 'Half-wave from a 9 V transformer',
        problem: 'A 9 V (rms) transformer feeds a half-wave rectifier with a silicon diode and a resistive load. Find the peak output, the DC output and the diode PIV (no filter).',
        steps: [
          'Secondary peak: $V_{p(sec)} = 9 \\times 1.414$ = 12.73 V.',
          'Peak output: $V_{p(out)} = 12.73 - 0.7$ = **12.03 V**.',
          'DC output: $V_{DC} = 12.03 / \\pi$ = **3.83 V** — far below the transformer rating.',
          'PIV: on the negative peak the whole secondary voltage appears across the diode: **12.7 V**. A 1N4001 (50 V) is ample.',
        ],
        answer: '$V_{p(out)}$ ≈ 12.0 V, $V_{DC}$ ≈ 3.8 V, PIV ≈ 12.7 V.' },
      { type: 'check', question: { type: 'mcq',
        q: 'The output of an unfiltered half-wave rectifier peaks at 10 V. About what does a DC voltmeter across the load read?',
        choices: ['10 V', '7.1 V', '6.4 V', '3.2 V'], answer: 3, fixedOrder: true,
        calc: '10/pi',
        explain: 'A DC voltmeter reads the **average**, and for a half-wave output that is $V_p/\\pi = 10/\\pi$ ≈ **3.2 V**. 6.4 V would be the average of a full-wave output, 7.1 V is the rms value of a whole sine wave of 10 V peak, and 10 V is the peak, which the meter never shows without a filter capacitor.' } },

      { type: 'text', md:
        '## Full-wave rectifiers\n\n' +
        'A full-wave rectifier uses **both** half-cycles, steering each one through the load in the same direction. The output pulses come twice per input cycle, so the output frequency is **twice** the line frequency (120 Hz from the 60 Hz line; 100 Hz in countries where the line is 50 Hz), and the average is doubled.\n\n' +
        '**Center-tapped (CT).** The transformer secondary has a connection in the middle, which becomes the output ground. Each end feeds its own diode. On one half-cycle the top diode conducts using the top half of the winding; on the next, the bottom diode conducts using the bottom half. The catch: each half of the winding supplies only *half* the total secondary voltage, and the blocking diode sees about the **whole** secondary peak in reverse.\n\n' +
        '**Bridge.** Four diodes arranged in a diamond. On each half-cycle two diodes in series conduct and the other two block. The full secondary is used all the time and no center tap is needed, so for the same transformer the bridge gives about twice the output of the CT circuit. The cost is two diode drops (≈1.4 V) in the current path. Bridges are so common that all four diodes are sold in one package.' },
      { type: 'sim', id: 'rectifier-scope', params: { mode: 'bridge', filter: false }, title: 'Full-wave: center-tapped and bridge',
        caption: 'Switch between Center-tap and Bridge. Follow the moving dots: the current always passes through the load from top to bottom, whichever half-cycle it is. Compare the peak output of the two circuits with the same secondary voltage.' },
      { type: 'formula', tex: 'V_{DC} = \\frac{2V_{p(out)}}{\\pi} \\approx 0.637\\,V_{p(out)} \\quad\\quad f_{out} = 2 f_{in}', caption: 'Any full-wave rectifier (resistive load).',
        where: [['V_{p(out)}', 'peak output voltage, V'], ['f_{in}', 'line (input) frequency, Hz'], ['f_{out}', 'frequency of the output pulses, Hz']] },
      { type: 'table', caption: 'The three rectifiers compared (silicon diodes, $V_{p(sec)}$ = peak of the whole secondary winding, no filter).',
        head: ['', 'Half-wave', 'Center-tapped', 'Bridge'],
        rows: [
          ['Diodes', '1', '2', '4'],
          ['Peak output $V_{p(out)}$', '$V_{p(sec)} - 0.7$', '$V_{p(sec)}/2 - 0.7$', '$V_{p(sec)} - 1.4$'],
          ['DC output', '$0.318\\,V_{p(out)}$', '$0.637\\,V_{p(out)}$', '$0.637\\,V_{p(out)}$'],
          ['Output frequency', '$f_{in}$', '$2f_{in}$', '$2f_{in}$'],
          ['PIV per diode', '$V_{p(sec)}$', '$2V_{p(out)} + 0.7$ (≈ $V_{p(sec)}$)', '$V_{p(out)} + 0.7$ (≈ $V_{p(sec)}$)'],
        ] },
      { type: 'example', title: 'Bridge versus center-tap',
        problem: 'A transformer has a 24 V (rms) secondary with a center tap. Compare the peak and DC output of (a) a center-tapped rectifier and (b) a bridge rectifier, and give the PIV for each.',
        steps: [
          'Whole-secondary peak: $24 \\times 1.414$ = 33.9 V.',
          '(a) CT: each half supplies 17.0 V peak, so $V_{p(out)} = 17.0 - 0.7$ = **16.3 V**; $V_{DC} = 0.637 \\times 16.3$ = **10.4 V**; PIV = $2 \\times 16.3 + 0.7$ = **33.3 V**.',
          '(b) Bridge (center tap unused): $V_{p(out)} = 33.9 - 1.4$ = **32.5 V**; $V_{DC} = 0.637 \\times 32.5$ = **20.7 V**; PIV = $32.5 + 0.7$ = **33.2 V**.',
          'Same diode stress, but the bridge gives twice the voltage from the same winding.',
        ],
        answer: 'CT: 16.3 V peak, 10.4 V DC. Bridge: 32.5 V peak, 20.7 V DC. PIV ≈ 33 V in both.',
        solved: { svg: ctBridgeSvg(),
          caption: 'The example frozen at the positive peak, with each voltage measured from ground. Green diodes are conducting; the outlined ones are blocking. The diodes are stressed about equally in the two circuits, but the bridge delivers twice the voltage from the same winding.' } },
      { type: 'check', question: { type: 'numeric',
        q: 'A bridge rectifier is fed from a secondary with a peak of 20 V. Using silicon diodes, what is the peak output voltage?',
        answer: 18.6, unit: 'V', tolerance: 0.01,
        calc: '20-1.4',
        explain: 'Two diodes conduct in series in a bridge: $V_{p(out)} = 20 - 1.4$ = **18.6 V**.' } },

      { type: 'text', md:
        '## The capacitor filter and ripple\n\n' +
        'Pulsating DC is fine for charging a battery but useless for electronics. Put a large [capacitor](#lesson-capacitors) across the load and watch what happens: on each peak, the diodes conduct briefly and charge the capacitor up to the peak voltage. As the input falls away, the diodes become reverse-biased (the capacitor is now at a higher voltage than the input) and the **capacitor alone** feeds the load, its voltage sagging slowly. At the next peak the diodes top it up again.\n\n' +
        'The output becomes a nearly flat DC level with a small sawtooth on top — the **ripple**. The bigger the capacitor, or the smaller the load current, the less the voltage sags between top-ups.' },
      { type: 'sim', id: 'rectifier-scope', params: { mode: 'bridge', filter: true, C: 470e-6, RL: 470 }, title: 'Filtering with a capacitor',
        caption: 'The lower panel zooms in on the ripple. Try a bigger capacitor and a lighter load (larger RL), then switch to half-wave and see the ripple roughly double, because the capacitor must last a whole cycle between top-ups.' },
      { type: 'formula', tex: 'V_{r(pp)} \\approx \\frac{I_L}{f_r\\,C} \\quad\\quad V_{DC} \\approx V_{p(out)} - \\frac{V_{r(pp)}}{2}', caption: 'Ripple of a capacitor-input filter (valid when the ripple is small compared with the output).',
        where: [['V_{r(pp)}', 'peak-to-peak ripple voltage, V'], ['I_L', 'load current, A (≈ $V_{p(out)}/R_L$)'], ['f_r', 'ripple frequency: $f_{in}$ for half-wave, $2f_{in}$ for full-wave, Hz'], ['C', 'filter capacitance, F']] },
      { type: 'text', md:
        'Where does this come from? Between peaks the capacitor delivers the load current for about one ripple period $T = 1/f_r$. A capacitor that loses charge $Q = I_L T$ drops in voltage by $Q/C = I_L/(f_r C)$. (It is slightly pessimistic, because the diodes take over a little before the full period is up.) The quality of a filtered supply is often given as the **ripple factor**, $r = V_{r(pp)} / V_{DC}$ — smaller is better. (Some books use the rms value of the ripple instead of its peak-to-peak value, which gives a smaller number for the same supply, so check which is meant.)' },
      { type: 'figure', svg: rippleSvg(), caption: 'The capacitor voltage (solid) rides just under the peaks of the rectifier output (dashed). Between peaks it sags by $V_{r(pp)}$ while the capacitor alone feeds the load. In the shaded slices the diodes conduct and put the lost charge back in one short, tall pulse of current. (Drawn with a small capacitor so that the ripple is easy to see.)' },
      { type: 'example', title: 'Sizing the ripple',
        problem: 'A bridge rectifier on the 60 Hz AC line gives a peak output of 16 V into a 330 Ω load. The filter capacitor is 1000 µF. Estimate the ripple, the DC output and the ripple factor.',
        steps: [
          'Load current: $I_L \\approx 16 / 330$ = 48.5 mA.',
          'Full-wave, so $f_r = 2 \\times 60$ = 120 Hz.',
          '$V_{r(pp)} \\approx 0.0485 / (120 \\times 0.001)$ = **0.404 V**.',
          '$V_{DC} \\approx 16 - 0.404/2$ = **15.80 V**.',
          'Ripple factor $r = 0.404 / 15.80$ ≈ 0.026, about **2.6 %**. A half-wave rectifier with the same parts would give about twice the ripple.',
        ],
        answer: 'About 0.40 V peak-to-peak ripple on 15.8 V DC (ripple factor ≈ 2.6 %).' },
      { type: 'keys', calc: [{ expr: '16/330', label: '$I_L$', unit: 'A' }, { expr: 'Ans/(120*1000e-6)', label: '$V_{r(pp)}$' }], unit: 'V', title: 'On the calculator: $V_{r(pp)} = I_L/(f_r C)$',
        caption: 'Keep the load current in Ans and divide by the product $f_r C$ in parentheses. Without the parentheses the calculator divides by 120 and then *multiplies* by C.' },
      { type: 'check', question: { type: 'numeric',
        q: 'A full-wave supply on the 60 Hz AC line delivers 200 mA through a 2200 µF filter capacitor. Estimate the peak-to-peak ripple voltage.',
        answer: 0.758, unit: 'V', tolerance: 0.03,
        calc: '200e-3/(120*2200e-6)',
        explain: '$f_r$ = 120 Hz, so $V_r \\approx 0.2 / (120 \\times 0.0022)$ = **0.76 V**.' } },
      { type: 'callout', kind: 'warning', title: 'The capacitor changes the diode stresses', md:
        'With a filter, the diodes conduct only in short bursts near each peak, so the **peak** diode current is many times the average load current. When the supply is first switched on the empty capacitor looks like a short circuit and draws a large **surge** current. And in a half-wave circuit the capacitor stays charged while the input swings negative, so the diode PIV rises to about $2V_p$. You can measure all of this in the [rectifier and filter lab](#lab-rectifier-filter-lab).' },

      { type: 'text', md:
        '## Regulation: holding the output steady\n\n' +
        'Even with a good filter, the output of a rectifier still has ripple, rises and falls with the line voltage and drops as the load draws more current. A **regulator** fixes all three. The simplest regulator is a [[Zener diode]] — a diode designed to work in reverse breakdown, where its voltage stays almost constant over a wide range of current.\n\n' +
        'A resistor $R_S$ from the unregulated supply feeds the Zener and the load in parallel. If the input rises, the Zener simply draws a bit more current and $R_S$ drops the extra voltage; the output stays close to $V_Z$. Integrated regulators such as the 78xx family (7805 for +5 V, 7812 for +12 V) compare the output with an internal reference and correct it with a pass transistor and feedback; they hold the output steady to within a few tens of millivolts as the load and the input change.' },
      { type: 'formula', tex: 'R_S = \\frac{V_{in} - V_Z}{I_Z + I_L}', caption: 'Series resistor for a simple Zener regulator.',
        where: [['V_{in}', 'unregulated input voltage, V'], ['V_Z', 'Zener (breakdown) voltage, V'], ['I_Z', 'Zener current you want to keep flowing (a few mA), A'], ['I_L', 'load current, A']] },
      { type: 'example', title: 'A first Zener regulator',
        problem: 'A filtered supply of about 9 V must give 5.1 V to a load that draws 15 mA. Use a 5.1 V Zener and keep about 10 mA flowing in it. Choose $R_S$, then check what happens if the load is unplugged.',
        steps: [
          '$R_S$ carries the Zener current and the load current together: $I_Z + I_L$ = 10 + 15 = 25 mA.',
          'It must drop the difference between input and output: $V_{in} - V_Z$ = 9 − 5.1 = 3.9 V.',
          '$R_S = 3.9 / 0.025$ = 156 Ω; take the standard value **150 Ω**, which passes $3.9/150$ = 26 mA (15 mA to the load, 11 mA to the Zener).',
          'Load unplugged: the current through $R_S$ does not change, so the Zener must now take all 26 mA. Its power is $5.1 \\times 0.026$ ≈ **0.13 W** — fine for a common 0.4 W or 0.5 W part. The resistor dissipates $3.9 \\times 0.026$ ≈ 0.1 W.',
        ],
        answer: '$R_S$ = 150 Ω; worst-case Zener power ≈ 0.13 W (with no load).',
        figure: { svg: zenerSvg(true), caption: 'The regulator as given: $R_S$ has to pass the load current and the Zener current together.' },
        solved: { svg: zenerSvg(),
          caption: 'The regulator of the example. The current through $R_S$ is the same 26 mA either way, because the input and the Zener voltage are both fixed. Whatever the load does not take, the Zener must: with the load unplugged it carries all of it.' } },
      { type: 'text', md:
        'The no-load check matters: a Zener regulator wastes the same current whether or not the load uses it, and the Zener is stressed most when the load takes nothing. Designing one for a varying input and load, and the other special-purpose diodes, are covered in [Zener, LED and special-purpose diodes](#lesson-special-diodes); regulator circuits and ICs in [voltage regulators](#lesson-voltage-regulators).' },
      { type: 'sim', id: 'diode-iv-tracer', params: { type: 'zener', R: 470 }, title: 'A Zener in breakdown',
        caption: 'Drive the 5.1 V Zener in reverse (negative supply voltages). Once breakdown is reached the voltage across it barely changes while the current grows — exactly what a regulator needs.' },

      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'bridge-rectifier', height: 400 }, title: 'A bridge rectifier to experiment with',
        caption: 'The supply is a 12 V RMS, 60 Hz transformer secondary. Select the capacitor and make it ten times larger or smaller, and watch the 120 Hz ripple on the oscilloscope change in step.' },
      { type: 'keypoints', items: [
        'Power supply chain: transformer → rectifier → filter → regulator.',
        'Half-wave: one diode, $V_{p(out)} = V_{p(sec)} - 0.7$, $V_{DC} = V_{p(out)}/\\pi$, output at the line frequency.',
        'Full-wave (CT or bridge): $V_{DC} = 2V_{p(out)}/\\pi$, output at twice the line frequency.',
        'CT uses half the winding at a time; the bridge uses all of it but loses 1.4 V in two diodes.',
        'PIV: about $V_{p(sec)}$ for each circuit without a filter; about $2V_p$ for a filtered half-wave.',
        'Capacitor filter: $V_{r(pp)} \\approx I_L/(f_r C)$; bigger C or lighter load means less ripple.',
        'A Zener diode in breakdown, or an IC regulator, holds the output steady against ripple and load changes.',
      ] },
    ],
    quiz: [
      { type: 'numeric', q: 'A half-wave rectifier with a silicon diode is fed from a secondary with a 15 V peak. What is the DC (average) output voltage with a resistive load?',
        answer: 4.55, unit: 'V', tolerance: 0.02,
        calc: [{ expr: '15-0.7', label: '$V_{p(out)}$' }, { expr: 'Ans/pi', label: '$V_{DC}$' }],
        explain: '$V_{p(out)} = 15 - 0.7$ = 14.3 V, so $V_{DC} = 14.3/\\pi$ = **4.55 V**.' },
      { type: 'mcq', q: 'A full-wave rectifier runs from the 60 Hz AC line. What is the ripple frequency?',
        choices: ['30 Hz', '60 Hz', '120 Hz', '240 Hz'], answer: 2, fixedOrder: true,
        calc: '2*60',
        explain: 'Both half-cycles produce a pulse, so there are two pulses per cycle: **120 Hz**.' },
      { type: 'numeric', q: 'A bridge rectifier (silicon diodes) is fed from a 12 V rms secondary. What is the peak output voltage?',
        answer: 15.57, unit: 'V', tolerance: 0.02,
        calc: [{ expr: '12*sqrt(2)', label: '$V_{p(sec)}$' }, { expr: 'Ans-1.4', label: '$V_{p(out)}$' }],
        explain: '$V_{p(sec)} = 12 \\times 1.414$ = 16.97 V; two diode drops: $16.97 - 1.4$ = **15.57 V**.' },
      { type: 'tf', q: 'Doubling the filter capacitance roughly halves the ripple voltage.',
        answer: true,
        explain: '$V_r \\approx I_L/(f_r C)$: ripple is inversely proportional to $C$.' },
      { type: 'multi', q: 'Which are advantages of a **bridge** rectifier over a **center-tapped** one using the same transformer? (Select all that apply.)',
        choices: ['No center tap is needed', 'About twice the output voltage', 'Fewer diodes', 'Only one diode drop in the current path'],
        answer: [0, 1],
        explain: 'The bridge uses the whole winding (≈ twice the output) without a center tap. But it needs **four** diodes and has **two** diode drops in the current path.' },
      { type: 'order', q: 'Put the stages of a linear power supply in order, from the wall plug to the load.',
        items: ['Transformer', 'Rectifier', 'Filter capacitor', 'Regulator'],
        explain: 'Step the voltage down, rectify it to pulsating DC, smooth it with the capacitor, then regulate it.' },
      { type: 'numeric', q: 'A full-wave supply on the 60 Hz AC line feeds 0.5 A into its load through a 4700 µF capacitor. Estimate the peak-to-peak ripple.',
        answer: 0.887, unit: 'V', tolerance: 0.03,
        calc: '0.5/(120*4700e-6)',
        explain: 'Full-wave on 60 Hz gives $f_r$ = 120 Hz, so $V_r \\approx 0.5/(120 \\times 0.0047)$ = **0.89 V**.' },
      { type: 'mcq', q: 'In a center-tapped full-wave rectifier, the reverse voltage across the non-conducting diode is about…',
        choices: ['the peak of the whole secondary', 'half the secondary peak', '0.7 V', 'twice the whole secondary peak'], answer: 0,
        explain: 'The blocking diode has the other half of the winding on one side and the output (≈ half the secondary peak) on the other, so it sees nearly the **whole** secondary peak: PIV = $2V_{p(out)} + 0.7$.' },
      { type: 'gen', exercise: 'ripple-voltage' },
      { type: 'gen', exercise: 'rectifier-piv' },
    ],
  });
})();
