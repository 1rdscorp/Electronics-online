/* Lesson: IGBTs, UJTs and power switching (Analog → Semiconductor devices, Stage 8). */
(function () {
  'use strict';
  const S = EL.powerKit.svg;
  const MUTED = 'var(--c-muted)';
  const ACC = 'var(--c-analog)';
  const BG = 'var(--c-sim-bg)';

  // IGBT symbol and its simplified equivalent: a MOSFET feeding the base of a PNP transistor.
  function igbtSvg() {
    let b = '';
    const q = S.igbt(110, 124);
    b += q.svg;
    b += S.W([q.c, [q.c[0], 50]]) + S.t(q.c[0] + 12, 56, 'C', { size: 13, anchor: 'start' }) + S.t(q.c[0] + 26, 56, 'collector', { size: 11, anchor: 'start', color: MUTED, weight: 500 });
    b += S.W([q.e, [q.e[0], 196]]) + S.t(q.e[0] + 12, 196, 'E', { size: 13, anchor: 'start' }) + S.t(q.e[0] + 26, 196, 'emitter', { size: 11, anchor: 'start', color: MUTED, weight: 500 });
    b += S.W([q.g, [44, q.g[1]]]) + S.t(40, q.g[1] - 10, 'G', { size: 13 }) + S.t(40, q.g[1] + 22, 'gate', { size: 11, color: MUTED, weight: 500 });
    b += S.t(110, 236, 'IGBT symbol', { size: 12.5 });
    b += S.t(236, 130, '≈', { size: 30, color: MUTED });
    // equivalent circuit
    const p = S.pnp(410, 92, 22);
    b += p.svg;
    const xr = p.e[0];
    b += S.W([[xr, 34], p.e]) + S.t(xr + 12, 40, 'C', { size: 13, anchor: 'start' });
    const m = S.mos(330, 150, {});
    b += m.svg;
    b += S.W([m.d, [m.d[0], 92], p.b]);
    b += S.W([p.c, [xr, 206]]) + S.W([m.s, [m.s[0], 206], [xr, 206]]) + S.dot(xr, 206);
    b += S.W([[xr, 206], [xr, 218]]) + S.t(xr + 12, 222, 'E', { size: 13, anchor: 'start' });
    b += S.W([m.g, [276, m.g[1]]]) + S.t(270, m.g[1] + 5, 'G', { size: 13, anchor: 'end' });
    b += S.t(xr + 30, 96, 'PNP', { size: 11.5, anchor: 'start', color: MUTED, weight: 500 });
    b += S.t(m.s[0] - 10, 196, 'MOSFET', { size: 11.5, anchor: 'end', color: MUTED, weight: 500 });
    b += S.t(380, 246, 'simplified equivalent', { size: 12.5 });
    return S.svg(520, 256, b, 'IGBT symbol with collector, gate and emitter, and its simplified equivalent circuit: an N-channel MOSFET whose drain supplies the base current of a PNP transistor connected between collector and emitter');
  }

  // On-state voltage against current: MOSFET line through the origin, IGBT knee plus a shallow slope.
  function viSvg() {
    const x0 = 70, x1 = 440, y0 = 206, y1 = 30;
    const X = (i) => x0 + (i / 40) * (x1 - x0);
    const Y = (v) => y0 - (v / 5) * (y0 - y1);
    let b = '';
    for (let i = 0; i <= 40; i += 10) b += S.L(X(i), y0, X(i), y1, { color: 'var(--c-grid)', w: 1 }) + S.t(X(i), y0 + 18, String(i), { size: 11.5, weight: 500, color: MUTED });
    for (let v = 0; v <= 5; v += 1) b += S.L(x0, Y(v), x1, Y(v), { color: 'var(--c-grid)', w: 1 }) + S.t(x0 - 8, Y(v) + 4, String(v), { size: 11.5, anchor: 'end', weight: 500, color: MUTED });
    b += S.L(x0, y0, x1, y0, { color: 'var(--c-ink)', w: 1.6 }) + S.L(x0, y0, x0, y1, { color: 'var(--c-ink)', w: 1.6 });
    b += S.t((x0 + x1) / 2, y0 + 38, 'current (A)', { size: 12.5 });
    b += '<g transform="translate(26 ' + (y0 + y1) / 2 + ') rotate(-90)">' + S.t(0, 0, 'on-state voltage (V)', { size: 12.5 }) + '</g>';
    b += S.W([[X(0), Y(0)], [X(40), Y(4.8)]], { color: 'var(--c-digital)', w: 3 });
    const ig = [[0, 0], [0.15, 0.55], [0.5, 0.66], [1.2, 0.73]];
    for (let i = 2; i <= 40; i += 2) ig.push([i, 0.7 + 0.028 * i]);
    b += S.W(ig.map(([i, v]) => [X(i), Y(v)]), { color: ACC, w: 3 });
    b += S.dot(X(7.6), Y(0.913), 4.5, 'var(--c-bad)') + S.t(X(7.6) + 4, Y(0.913) + 22, 'equal at 7.6 A', { size: 11.5, anchor: 'start', color: 'var(--c-bad)' });
    b += S.t(X(31), Y(4.2), 'MOSFET: V = I R_{DS(on)}', { size: 12, anchor: 'end', color: 'var(--c-digital)' });
    b += S.t(X(39), Y(2.25), 'IGBT: V ≈ 0.7 V + I r', { size: 12, anchor: 'end', color: ACC });
    return S.svg(470, 258, b, 'On-state voltage against current for two 650 V devices when hot: the MOSFET is a straight line through the origin reaching 4.8 V at 40 A; the IGBT has a knee of about 0.7 V and then rises slowly to about 1.8 V at 40 A; they are equal at about 7.6 A');
  }

  // UJT: the physical bar and the equivalent circuit.
  function ujtSvg() {
    let b = '';
    b += S.rect(80, 44, 44, 156, { fill: 'var(--c-ntype)', color: 'var(--c-wire)', w: 1.6, opacity: 0.9 });
    b += S.t(102, 160, 'n', { size: 16, color: 'var(--c-ink)' });
    b += S.rect(124, 80, 18, 22, { fill: 'var(--c-ptype)', color: 'var(--c-wire)', w: 1.4 });
    b += S.t(133, 96, 'p', { size: 13 });
    b += S.W([[102, 44], [102, 20]]) + S.t(112, 26, 'B2', { size: 13, anchor: 'start' });
    b += S.W([[102, 200], [102, 226]]) + S.t(112, 226, 'B1', { size: 13, anchor: 'start' });
    b += S.W([[142, 91], [186, 91]]) + S.t(192, 96, 'E', { size: 13, anchor: 'start' });
    b += S.L(66, 48, 66, 87, { color: ACC, w: 1.4 }) + S.L(62, 48, 70, 48, { color: ACC, w: 1.4 }) + S.L(62, 87, 70, 87, { color: ACC, w: 1.4 });
    b += S.L(66, 95, 66, 196, { color: ACC, w: 1.4 }) + S.L(62, 95, 70, 95, { color: ACC, w: 1.4 }) + S.L(62, 196, 70, 196, { color: ACC, w: 1.4 });
    b += S.t(58, 72, 'R_{B2}', { size: 12, anchor: 'end', color: ACC }) + S.t(58, 150, 'R_{B1}', { size: 12, anchor: 'end', color: ACC });
    b += S.t(110, 248, 'the silicon bar', { size: 12.5 });
    // equivalent circuit
    const x = 400;
    b += S.W([[x, 22], [x, 40]]) + S.t(x + 12, 28, 'B2', { size: 13, anchor: 'start' });
    b += S.res(x, 40, x, 104) + S.t(x + 16, 76, 'R_{B2}', { size: 12, anchor: 'start' });
    b += S.dot(x, 112) + S.W([[x, 104], [x, 122]]);
    b += S.res(x, 122, x, 196) + S.arrow(x - 22, 186, x + 20, 132, { w: 1.6, head: 7, color: 'var(--c-ink)' }) + S.t(x + 24, 168, 'R_{B1}', { size: 12, anchor: 'start' });
    b += S.t(x + 24, 184, 'falls as I_{E} flows', { size: 10.5, anchor: 'start', color: MUTED, weight: 500 });
    b += S.W([[x, 196], [x, 222]]) + S.t(x + 12, 226, 'B1', { size: 13, anchor: 'start' });
    b += S.W([[290, 112], [330, 112]]) + S.diode(330, 112, x - 6, 112) + S.W([[x - 6, 112], [x, 112]]) + S.t(286, 117, 'E', { size: 13, anchor: 'end' });
    b += S.t(x - 30, 248, 'equivalent circuit', { size: 12.5 });
    return S.svg(520, 258, b, 'Unijunction transistor: a bar of n-type silicon with base contacts B1 and B2 at its ends and a small p-type emitter region nearer B2, splitting the bar into resistances RB2 and RB1; the equivalent circuit is two resistors in series between B2 and B1 with a diode from the emitter to their junction, the lower resistor RB1 falling when emitter current flows');
  }

  // UJT emitter characteristic: peak point, negative resistance, valley point.
  function charSvg() {
    const x0 = 62, x1 = 420, y0 = 200, y1 = 28;
    const X = (u) => x0 + u * (x1 - x0);
    const Y = (u) => y0 - u * (y0 - y1);
    let b = '';
    b += S.L(x0, y0, x1, y0, { color: 'var(--c-ink)', w: 1.6 }) + S.L(x0, y0, x0, y1, { color: 'var(--c-ink)', w: 1.6 });
    b += S.t((x0 + x1) / 2, y0 + 30, 'emitter current I_{E}', { size: 12.5 });
    b += '<g transform="translate(26 ' + (y0 + y1) / 2 + ') rotate(-90)">' + S.t(0, 0, 'emitter voltage V_{E}', { size: 12.5 }) + '</g>';
    const d = 'M' + X(0.004) + ' ' + Y(0.1) + ' L' + X(0.02) + ' ' + Y(0.8) + ' Q' + X(0.05) + ' ' + Y(0.9) + ' ' + X(0.12) + ' ' + Y(0.7) +
      ' Q' + X(0.32) + ' ' + Y(0.26) + ' ' + X(0.52) + ' ' + Y(0.22) + ' Q' + X(0.62) + ' ' + Y(0.21) + ' ' + X(0.98) + ' ' + Y(0.34);
    b += S.path(d, { color: ACC, w: 3 });
    b += S.dot(X(0.04), Y(0.84), 4.5, 'var(--c-bad)') + S.t(X(0.06), Y(0.92), 'peak point (I_{P}, V_{P})', { size: 12, anchor: 'start', color: 'var(--c-bad)' });
    b += S.dot(X(0.54), Y(0.218), 4.5, 'var(--c-bad)') + S.t(X(0.54), Y(0.218) + 22, 'valley point (I_{V}, V_{V})', { size: 12, color: 'var(--c-bad)' });
    b += S.t(X(0.3), Y(0.56), 'negative resistance:', { size: 11.5, anchor: 'start', color: MUTED }) + S.t(X(0.3), Y(0.56) + 15, 'more current, less voltage', { size: 11.5, anchor: 'start', color: MUTED, weight: 500 });
    b += S.t(X(0.82), Y(0.42), 'saturation', { size: 11.5, color: MUTED });
    b += S.L(X(0), Y(0.84), X(0.03), Y(0.84), { color: MUTED, w: 1.2, dash: '3 3' }) + S.t(x0 - 6, Y(0.84) + 4, 'V_{P}', { size: 12, anchor: 'end' });
    b += S.L(X(0), Y(0.218), X(0.53), Y(0.218), { color: MUTED, w: 1.2, dash: '3 3' }) + S.t(x0 - 6, Y(0.218) + 4, 'V_{V}', { size: 12, anchor: 'end' });
    return S.svg(440, 240, b, 'Emitter characteristic of a UJT: almost no current until the emitter voltage reaches the peak voltage VP, then a negative-resistance region in which the voltage falls as the current rises, down to the valley point (IV, VV), followed by a saturation region of slowly rising voltage');
  }

  // UJT relaxation oscillator triggering an SCR.
  function oscSvg() {
    let b = '';
    const yR = 30, yG = 214;
    b += S.L(56, yR, 214, yR, { w: 2.6 }) + S.t(60, yR - 10, '+V_{BB}', { size: 12.5, anchor: 'start', color: 'var(--c-pos)' });
    b += S.res(80, yR, 80, 116, { color: ACC }) + S.t(64, 76, 'R_{T}', { size: 12.5, anchor: 'end', color: ACC });
    b += S.dot(80, 130) + S.W([[80, 116], [80, 160]]) + S.cap(80, 160, 80, yG) + S.t(64, 190, 'C_{T}', { size: 12.5, anchor: 'end', color: ACC });
    const u = S.ujt(168, 118);
    b += u.svg + S.W([[80, 130], u.e]);
    b += S.res(u.b2[0], yR, u.b2[0], u.b2[1]) + S.t(u.b2[0] + 14, 58, 'R_{2}', { size: 12, anchor: 'start' });
    b += S.W([u.b1, [u.b1[0], 156]]) + S.dot(u.b1[0], 156) + S.res(u.b1[0], 156, u.b1[0], yG) + S.t(u.b1[0] + 14, 190, 'R_{1}', { size: 12, anchor: 'start' });
    b += S.t(120, 92, 'UJT', { size: 11.5, color: MUTED, weight: 500 });
    // sawtooth at the emitter and pulses at B1
    b += S.path('M100 150 L120 140 L120 154 L140 144 L140 158', { color: 'var(--c-warn)', w: 1.8 }) + S.t(122, 172, 'v_{E}', { size: 11, color: 'var(--c-warn)' });
    b += S.path('M214 186 L226 186 L228 170 L230 186 L246 186 L248 170 L250 186 L260 186', { color: 'var(--c-warn)', w: 1.8 }) + S.t(240, 202, 'v_{B1}', { size: 11, color: 'var(--c-warn)' });
    // SCR and load
    const scr = S.scr(340, 104, 340, 172);
    b += S.W([[u.b1[0], 156], [scr.gate[0], 156], [scr.gate[0], scr.gate[1]]]);
    b += scr.svg + S.t(362, 142, 'SCR', { size: 11.5, anchor: 'start', color: MUTED, weight: 500 });
    b += S.W([[340, 172], [340, yG]]);
    b += S.lamp(340, 70, 13) + S.W([[340, 22], [340, 57]]) + S.W([[340, 83], [340, 104]]) + S.t(360, 74, 'load', { size: 11.5, anchor: 'start', color: MUTED, weight: 500 });
    b += S.circ(340, 18, 3.6, { w: 1.6, fill: BG }) + S.t(350, 22, 'load supply (AC or rectified)', { size: 11.5, anchor: 'start' });
    b += S.L(80, yG, 340, yG, { w: 2.6 }) + S.gnd(210, yG + 8);
    return S.svg(560, 240, b, 'UJT relaxation oscillator: resistor RT charges capacitor CT from VBB; the UJT emitter connects to the capacitor, base 2 goes to VBB through R2 and base 1 to ground through R1; the pulses across R1 drive the gate of an SCR that switches a lamp load from a separate AC or rectified supply. A sawtooth appears at the emitter and narrow pulses at base 1');
  }

  // Four-layer relatives: SCR, Shockley diode, SCS and PUT.
  function familySvg() {
    let b = '';
    const ya = 34, yk = 112;
    const col = (x, name, sub) => S.W([[x, 22], [x, ya]]) + S.W([[x, yk], [x, 124]]) + S.t(x + 10, 26, 'A', { size: 11.5, anchor: 'start', color: MUTED }) + S.t(x + 10, 128, 'K', { size: 11.5, anchor: 'start', color: MUTED }) +
      S.t(x, 152, name, { size: 12.5 }) + S.t(x, 168, sub, { size: 11, color: MUTED, weight: 500 });
    const my = (ya + yk) / 2;
    // SCR
    let x = 70;
    b += col(x, 'SCR', 'cathode gate') + S.scr(x, ya, x, yk).svg + S.t(x - 34, my + 30, 'G', { size: 11.5, color: MUTED });
    // Shockley diode: no gate; the cathode bar has a hook
    x = 210;
    b += col(x, 'Shockley diode', 'two terminals') + S.diode(x, ya, x, yk) + S.L(x - 9, my + 11, x - 9, my + 3, { w: 2.2 });
    // SCS: both gates
    x = 350;
    b += col(x, 'SCS', 'anode and cathode gates') + S.scr(x, ya, x, yk).svg + S.W([[x + 3, my - 8], [x + 22, my - 18], [x + 30, my - 18]]);
    b += S.t(x - 34, my + 30, 'G_{K}', { size: 11.5, color: MUTED }) + S.t(x + 36, my - 14, 'G_{A}', { size: 11.5, anchor: 'start', color: MUTED });
    // PUT: anode gate only
    x = 490;
    b += col(x, 'PUT', 'anode gate') + S.diode(x, ya, x, yk) + S.W([[x + 3, my - 8], [x + 22, my - 18], [x + 30, my - 18]]) + S.t(x + 36, my - 14, 'G', { size: 11.5, anchor: 'start', color: MUTED });
    return S.svg(560, 178, b, 'Symbols of four-layer devices: an SCR with a cathode gate; a Shockley four-layer diode with no gate; a silicon-controlled switch with both an anode gate and a cathode gate; and a programmable unijunction transistor with an anode gate');
  }

  EL.lesson({
    id: 'igbt-ujt',
    subcategory: 'semiconductors',
    title: 'IGBTs, UJTs and power switching',
    summary: 'The IGBT joins a MOSFET’s easy gate to a bipolar transistor’s low on-voltage and rules high-voltage power switching; the unijunction transistor and its four-layer cousins make simple timing and trigger circuits.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Explain how an IGBT combines an insulated gate with a bipolar output, and why its on-voltage stays low at high voltage ratings',
      'Compare the conduction and switching losses of an IGBT and a MOSFET and say where each wins',
      'Describe the UJT’s intrinsic standoff ratio, peak point and negative-resistance region',
      'Calculate the frequency of a UJT relaxation oscillator and use it to trigger an SCR',
      'Recognize the PUT, the SCS and the Shockley diode and what each is used for',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.3.5 Insulated Gate Bipolar Transistors (IGBTs), 4.3.6 Unijunction Transistors, 4.4.3 Silicon-Controlled Switches, 4.4.5 Four-Layer Diodes and Diacs)' },
      { book: 'grob', where: 'Chapter 32, section 32-4 Unijunction Transistors (the UJT relaxation oscillator)' },
    ],
    tags: ['IGBT', 'UJT', 'PUT', 'SCS', 'Shockley diode', 'four-layer diode', 'relaxation oscillator', 'negative resistance', 'power switching', 'switching loss'],
    blocks: [
      { type: 'text', md:
        'Power MOSFETs and bipolar transistors cover most switching jobs, and [[thyristor|thyristors]] handle AC line power. Two more devices fill the gaps. The **insulated-gate bipolar transistor** switches hundreds of amps at hundreds of volts in motor drives, induction cooktops, welders and electric-car inverters. The **unijunction transistor** is an older, humbler part, but its strange negative-resistance behavior makes a one-transistor oscillator, and with its four-layer cousins it shows how simple trigger circuits work.' },

      { type: 'text', md: '## The IGBT: a MOSFET’s gate, a bipolar’s output' },
      { type: 'text', md:
        'A high-voltage MOSFET has a problem. To block 650 V its drain region must be thick and lightly doped, and that region is a resistor in series with the channel. The higher the voltage rating, the worse it gets — the resistance rises much faster than the voltage — so a 650 V MOSFET has far more on-resistance than a 60 V one of the same size.\n\n' +
        'The [[insulated-gate bipolar transistor]] (IGBT) adds one extra layer: a p-type collector under the MOSFET’s drain region. When the gate turns the channel on, electrons flow down through the channel as in a MOSFET, but the new p layer now injects **holes** up into the thick drift region. Flooded with both kinds of carrier, the drift region conducts far better — this is called *conductivity modulation*. The result behaves like a bipolar power transistor whose base current is supplied by a MOSFET: driven like a MOSFET (voltage on the gate, almost no gate current), conducting like a bipolar transistor.' },
      { type: 'figure', svg: igbtSvg(), caption: 'The IGBT’s terminals are named like a bipolar transistor’s: collector, gate and emitter. Its simplified equivalent is a MOSFET supplying the base current of a PNP transistor. The real device is one piece of silicon, not two parts.' },
      { type: 'text', md:
        'The on-state voltage therefore looks like a diode’s: a knee of roughly 0.7–1 V (the injecting junction), plus a small resistance $r$. A MOSFET has no knee but a larger resistance. At small currents the MOSFET wins; above a crossover current the IGBT wins, and the gap grows with current.' },
      { type: 'formula', tex: 'V_{CE(on)} \\approx V_0 + I\\,r \\qquad V_{DS(on)} = I\\,R_{DS(on)} \\qquad I_{cross} = \\frac{V_0}{R_{DS(on)} - r}', caption: 'On-state voltages, and the current at which they are equal', where: [
        ['V_{CE(on)}', 'IGBT collector–emitter voltage when on (V)'],
        ['V_0', 'the IGBT’s knee voltage, about 0.7–1 V'],
        ['r', 'the IGBT’s slope resistance (Ω)'],
        ['V_{DS(on)}, R_{DS(on)}', 'MOSFET drain–source voltage and on-resistance (V, Ω)'],
        ['I_{cross}', 'current above which the IGBT has the lower voltage (A)'],
      ] },
      { type: 'figure', svg: viSvg(), caption: 'Two 650 V devices of similar size, hot. The MOSFET (120 mΩ) is a straight line; the IGBT has a knee of 0.7 V and a slope of 28 mΩ. Above about 7.6 A the IGBT drops less voltage, and at 30 A it drops 1.5 V against the MOSFET’s 3.6 V.' },
      { type: 'check', question: { type: 'numeric', q: 'An IGBT has $V_0$ = 0.8 V and $r$ = 20 mΩ. A MOSFET for the same job has $R_{DS(on)}$ = 100 mΩ. Above what current does the IGBT have the lower on-state voltage?', answer: 10, unit: 'A', tolerance: 0.01, calc: '0.8/(0.1-0.02)', hint: 'Set $V_0 + I r = I R_{DS(on)}$ and solve for $I$.', explain: '$I = V_0/(R_{DS(on)} - r) = 0.8/(0.1 - 0.02) = 10$ A. Both drop 1.0 V there; above 10 A the IGBT is better.' } },
      { type: 'text', md:
        'There is a price. The holes that make the IGBT conduct so well must disappear before it can block again. At turn-off the channel stops at once, but the stored holes keep a **tail current** flowing for a fraction of a microsecond to a few microseconds while they recombine — with the full voltage already across the device. Each turn-off therefore costs an energy $E_{off}$, and switching losses grow in proportion to frequency. That is why IGBTs usually switch at a few kHz to a few tens of kHz, while MOSFETs run at hundreds of kHz.' },
      { type: 'formula', tex: 'P_{cond} = D\\,I\\,(V_0 + I\\,r) \\qquad P_{sw} = (E_{on} + E_{off})\\,f', caption: 'IGBT losses for a current I switched at frequency f with duty cycle D', where: [
        ['P_{cond}', 'average conduction loss (W)'],
        ['D', 'fraction of the time the device is on (duty cycle)'],
        ['E_{on}, E_{off}', 'energy lost in each turn-on and turn-off at that current and voltage (J), from the datasheet'],
        ['P_{sw}', 'switching loss (W)'],
        ['f', 'switching frequency (Hz)'],
      ] },
      { type: 'example', title: 'IGBT or MOSFET for a 400 V motor drive?', problem: 'One switch of a 400 V motor drive carries 30 A for half of each cycle ($D$ = 0.5) at 20 kHz. The IGBT (hot) has $V_0$ = 0.7 V, $r$ = 28 mΩ and loses 1.2 mJ per on–off cycle. A 650 V MOSFET of similar size has $R_{DS(on)}$ = 120 mΩ when hot and loses 0.25 mJ per cycle. Compare the total losses.', steps: [
        'IGBT conduction: $0.5 \\times 30 \\times (0.7 + 30 \\times 0.028) = 0.5 \\times 30 \\times 1.54 = 23.1$ W.',
        'IGBT switching: $1.2\\ \\text{mJ} \\times 20,000 = 24$ W. Total **47.1 W**.',
        'MOSFET conduction: $0.5 \\times 30^2 \\times 0.12 = 54$ W. Switching: $0.25\\ \\text{mJ} \\times 20,000 = 5$ W. Total **59 W**.',
        'The IGBT wins here, but only just — at higher frequency its switching loss would take over, and at lower current the MOSFET’s conduction loss falls fast ($\\propto I^2$).',
      ], answer: 'IGBT about 47 W, MOSFET about 59 W: the IGBT wins at 30 A and 20 kHz' },
      { type: 'keys', calc: [{ expr: '0.5*30*(0.7+30*0.028)', label: 'IGBT conduction loss', store: 'A', unit: 'W' }, { expr: 'A+1.2e-3*20e3', label: 'IGBT total' }], unit: 'W', title: 'Total IGBT loss in the motor-drive example' },
      { type: 'sim', id: 'igbt-vs-mosfet', caption: 'Conduction and switching losses of an IGBT and a MOSFET of the same voltage class. Change the voltage class, the current and the switching frequency, and watch where the crossover falls. At 100 V the MOSFET wins almost everywhere; at 1200 V the IGBT wins unless the frequency is high.' },
      { type: 'table', head: ['', 'Power MOSFET', 'IGBT'], rows: [
        ['Gate drive', 'voltage, tiny current', 'the same: typically +15 V on, 0 V or negative off'],
        ['On-state', 'resistor: $I R_{DS(on)}$', 'knee + small resistance: $V_0 + I r$'],
        ['Best voltage range', 'up to about 200 V (ordinary silicon); superjunction parts reach 600–900 V at moderate current', '600 V to several kV'],
        ['Switching speed', 'fast: tens of ns, hundreds of kHz', 'slower: tail current, usually below 50 kHz'],
        ['Reverse conduction', 'built-in body diode', 'none: a separate diode is packed beside it'],
        ['Typical uses', 'DC–DC converters, low-voltage motor drives, battery switches', 'line-powered motor drives, inverters, induction heating, welders, traction'],
      ], caption: 'Where each one wins. Silicon-carbide MOSFETs now push into the IGBT’s territory, switching high voltages fast with low loss — at a higher price.' },
      { type: 'callout', kind: 'safety', title: 'IGBT circuits work at lethal voltages', md: 'IGBTs are used where the voltages are hundreds of volts and the energies stored in DC-link capacitors are large enough to kill. These capacitors stay charged long after switch-off. Experiment with IGBTs only on low-voltage supplies (a bench supply below 30 V shows all of the behavior in this lesson), and leave line-powered drives to trained people.' },

      { type: 'text', md: '## The unijunction transistor' },
      { type: 'text', md:
        'Despite its name, the [[unijunction transistor]] (UJT) does not amplify like a normal transistor. It is a bar of lightly doped n-type silicon with a contact at each end — base 1 (B1) and base 2 (B2) — and a single p-type emitter (E) alloyed into the side, nearer B2. With the emitter disconnected, the bar is simply a resistor $R_{BB}$ of a few kilohms, and the emitter sits at a fixed fraction of the voltage across it. That fraction is the [[intrinsic standoff ratio]] η.' },
      { type: 'figure', svg: ujtSvg(), caption: 'The bar is a divider: $R_{B1}$ (emitter to B1) and $R_{B2}$ (emitter to B2). The emitter is a diode into that divider’s tap. Once emitter current flows, holes flood the B1 end of the bar and $R_{B1}$ collapses.' },
      { type: 'formula', tex: '\\eta = \\frac{R_{B1}}{R_{B1} + R_{B2}} \\qquad V_P = \\eta\\,V_{BB} + V_D', caption: 'Intrinsic standoff ratio and peak-point voltage', where: [
        ['\\eta', 'intrinsic standoff ratio, typically 0.5–0.8, fixed when the UJT is made'],
        ['R_{B1}, R_{B2}', 'bar resistance from the emitter tap to B1 and to B2, with no emitter current (Ω)'],
        ['V_P', 'peak-point voltage: the emitter voltage at which the UJT fires (V)'],
        ['V_{BB}', 'voltage between B2 and B1 (V)'],
        ['V_D', 'forward voltage of the emitter junction, about 0.5–0.7 V'],
      ] },
      { type: 'text', md:
        'Below $V_P$ the emitter diode is reverse-biased and almost no current flows. When the emitter voltage passes $V_P$, the diode conducts and injects holes into the bar between the emitter and B1. Those extra carriers lower $R_{B1}$, so the tap voltage falls, so the diode conducts harder, so more holes arrive — a runaway in which the emitter current rises while its voltage *falls*. That is a **negative resistance**, and it ends only at the **valley point**, where the bar is saturated with carriers and the voltage starts to rise again.' },
      { type: 'figure', svg: charSvg(), caption: 'The emitter characteristic. Between the peak point and the valley point, more current means less voltage. To stay on, the UJT needs at least the valley current $I_V$ (a few mA); below that it switches off again.' },

      { type: 'text', md: '## A one-transistor oscillator' },
      { type: 'text', md:
        'Put a capacitor on the emitter and charge it through a resistor, and the negative resistance makes a [[relaxation oscillator]]. The capacitor charges toward $V_{BB}$ until it reaches $V_P$; the UJT fires and dumps the capacitor through B1 and the small resistor $R_1$, making a sharp pulse; when the current falls below the valley current the UJT switches off, and the capacitor starts charging again. The emitter shows a sawtooth, $R_1$ shows a train of narrow pulses — just right for firing an [[SCR]].' },
      { type: 'figure', svg: oscSvg(), caption: 'UJT relaxation oscillator driving an SCR. $R_T$ and $C_T$ set the timing, $R_2$ (a few hundred ohms) stabilizes $V_P$ against temperature, and the pulses across $R_1$ (tens of ohms) fire the SCR. On a steady DC load supply the SCR would latch on after the first pulse; in phase control the load supply is AC or rectified AC, so the SCR turns off at every zero crossing (120 times a second on a 60 Hz line).' },
      { type: 'formula', tex: 'T \\approx R_T C_T \\ln\\frac{1}{1 - \\eta} \\qquad f = \\frac{1}{T}', caption: 'Period of the relaxation oscillator (discharge time neglected)', where: [
        ['T', 'period (s)'],
        ['R_T, C_T', 'timing resistor (Ω) and capacitor (F)'],
        ['\\eta', 'intrinsic standoff ratio'],
        ['f', 'frequency (Hz)'],
      ] },
      { type: 'text', md:
        'The formula comes from the capacitor’s charging curve: it reaches the fraction η of the supply after $RC\\ln(1/(1 - \\eta))$ seconds (the diode drop is ignored). For η ≈ 0.63, $\\ln(1/0.37) \\approx 1$ and the period is simply $R_TC_T$.\n\n' +
        '$R_T$ must lie in a window. Too large, and it cannot supply the small peak current $I_P$ at $V_P$ — the capacitor creeps up and never fires: $R_T < (V_{BB} - V_P)/I_P$. Too small, and after firing it supplies more than the valley current, so the UJT never switches off and stays latched: $R_T > (V_{BB} - V_V)/I_V$. Because $I_P$ is microamps and $I_V$ milliamps, the window is wide — a few kilohms to around a megohm.' },
      { type: 'example', title: 'A 100 Hz trigger oscillator', problem: 'A UJT with η = 0.62 runs from $V_{BB}$ = 15 V with $R_T$ = 47 kΩ and $C_T$ = 0.22 µF. Take $V_D$ = 0.6 V. Find the peak-point voltage, the period and the frequency. With $I_P$ = 5 µA, $I_V$ = 4 mA and $V_V$ = 2 V, check that $R_T$ is inside the working window.', steps: [
        '$V_P = 0.62 \\times 15 + 0.6 = 9.9$ V.',
        '$T = 47\\ \\text{k}\\Omega \\times 0.22\\ \\mu\\text{F} \\times \\ln(1/0.38) = 10.34\\ \\text{ms} \\times 0.968 = 10.0$ ms, so $f$ ≈ **100 Hz**.',
        'Largest $R_T$: $(15 - 9.9)/5\\ \\mu\\text{A} = 1.02$ MΩ. Smallest: $(15 - 2)/4\\ \\text{mA} = 3.25$ kΩ.',
        '47 kΩ sits comfortably inside the window, so the circuit oscillates.',
      ], answer: '$V_P$ ≈ 9.9 V, $T$ ≈ 10 ms, $f$ ≈ 100 Hz; $R_T$ must lie between about 3.3 kΩ and 1 MΩ' },
      { type: 'keys', calc: '1/(47e3*0.22e-6*ln(1/(1-0.62)))', unit: 'Hz', title: 'Frequency of the UJT oscillator' },
      { type: 'sim', id: 'ujt-oscillator', caption: 'A UJT relaxation oscillator. Watch the emitter sawtooth and the pulses at B1, and the operating point moving around the emitter characteristic. Change $R_T$, $C_T$, η and $V_{BB}$ and compare the measured frequency with the formula. Push $R_T$ outside its window in either direction to see the two ways the oscillator stops.' },
      { type: 'check', question: { type: 'mcq', q: 'A UJT oscillator stops when $R_T$ is made very small: the emitter sits at a low, steady voltage. What has happened?', choices: ['$R_T$ supplies more than the valley current, so the UJT stays on instead of switching off', '$R_T$ cannot supply the peak-point current, so the capacitor never reaches $V_P$', 'The capacitor has been charged past $V_{BB}$', 'η has fallen to zero'], answer: 0, explain: 'After the UJT fires, $R_T$ alone keeps feeding the emitter. If that current exceeds $I_V$, the UJT never leaves the conducting region and the circuit latches at the low on-voltage. A too-large $R_T$ fails the other way: the voltage creeps toward $V_P$ but there is not enough current to fire.' } },

      { type: 'text', md: '## The four-layer family: PUT, SCS and Shockley diode' },
      { type: 'text', md:
        'The [[SCR]] is a four-layer PNPN device with a gate on the cathode side. Change which layers have connections and you get its relatives, all of which latch on once triggered and stay on until their current falls below the [[holding current]].' },
      { type: 'figure', svg: familySvg(), caption: 'Four-layer devices. Each is a PNPN sandwich; what differs is which inner layers are brought out as gates.' },
      { type: 'table', head: ['Device', 'Terminals', 'How it turns on', 'Typical use'], rows: [
        ['[[Programmable unijunction transistor]] (PUT)', 'anode, cathode, anode gate', 'when the anode rises about 0.6 V above the gate; the gate voltage comes from a resistor divider', 'relaxation oscillators and timers like a UJT, with η, $I_P$ and $I_V$ set by two resistors; very low peak current suits long time delays'],
        ['[[Silicon-controlled switch]] (SCS)', 'anode, cathode, anode gate, cathode gate', 'a pulse on either gate; small ones can also be turned off through a gate', 'low-current logic-like switching, counters, lamp drivers (now rare)'],
        ['[[Shockley diode]] (four-layer diode)', 'anode, cathode', 'when the anode–cathode voltage exceeds its breakover voltage', 'trigger pulses for SCRs; a one-way relative of the [[diac]]'],
      ], caption: 'Relatives of the SCR.' },
      { type: 'text', md:
        'The PUT is worth a second look. Its gate is held by a divider $R_A$ (top) and $R_B$ (bottom), so its “η” is $R_B/(R_A + R_B)$ and its peak voltage is $\\eta V_{BB} + 0.6$ V — just like a UJT, but you choose η with two resistors and can change the peak and valley currents with their values. In the sim above you can picture the PUT as a UJT whose η you are free to set anywhere.\n\n' +
        'In new designs most of these trigger jobs are done by a microcontroller, a 555 timer or an optotriac. The devices survive in simple, robust circuits such as dimmers, chargers and flashers — and as the clearest illustration of negative resistance you will meet (see also [thyristors](#lesson-thyristors)).' },
      { type: 'keypoints', items: [
        'An IGBT is a MOSFET-gated bipolar device: voltage-driven gate, on-voltage $V_0 + I r$ with a knee of about 0.7–1 V, thanks to conductivity modulation.',
        'IGBTs beat high-voltage MOSFETs at high current; MOSFETs win at low voltage, low current and high frequency. The IGBT’s tail current makes its switching loss $(E_{on} + E_{off})f$ grow with frequency.',
        'A UJT is a resistive bar with an emitter tap at the fraction η; it fires at $V_P = \\eta V_{BB} + V_D$ and shows negative resistance down to its valley point.',
        'A UJT relaxation oscillator has $T \\approx R_TC_T\\ln(1/(1 - \\eta))$ and works only if $(V_{BB} - V_V)/I_V < R_T < (V_{BB} - V_P)/I_P$; its pulses at B1 fire SCRs.',
        'PUT (anode gate, programmable η), SCS (two gates) and Shockley diode (no gate, fires at breakover) are four-layer relatives of the SCR.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'What does an IGBT combine?', choices: ['The insulated gate of a MOSFET with the low on-voltage of a bipolar output', 'The current gain of a BJT with the reverse blocking of a diode', 'The latching of an SCR with the gate turn-off of a MOSFET', 'Two MOSFETs in series for a higher voltage rating'], answer: 0, explain: 'The gate is insulated like a MOSFET’s, so it is driven by voltage; the extra p layer injects holes and gives the output a bipolar-like on-voltage that stays low even in 600–1200 V parts.' },
      { type: 'numeric', q: 'A UJT with η = 0.58 has $V_{BB}$ = 20 V. Taking the emitter diode drop as 0.6 V, what is its peak-point voltage?', answer: 12.2, unit: 'V', tolerance: 0.01, calc: '0.58*20+0.6', explain: '$V_P = \\eta V_{BB} + V_D = 0.58 \\times 20 + 0.6 = 12.2$ V.' },
      { type: 'numeric', q: 'A UJT oscillator has $R_T$ = 33 kΩ, $C_T$ = 0.1 µF and η = 0.65. Estimate its frequency.', answer: 288.6, unit: 'Hz', tolerance: 0.02, calc: '1/(33e3*0.1e-6*ln(1/(1-0.65)))', explain: '$T = 33\\ \\text{k}\\Omega \\times 0.1\\ \\mu\\text{F} \\times \\ln(1/0.35) = 3.3\\ \\text{ms} \\times 1.050 = 3.46$ ms, so $f$ ≈ 289 Hz.' },
      { type: 'tf', q: 'An IGBT’s turn-off is slowed by a tail current, which flows while the stored carriers in its drift region recombine.', answer: true, explain: 'The holes that give the IGBT its low on-voltage must disappear before it can block. While they do, current keeps flowing with high voltage across the device, which costs switching energy at every turn-off.' },
      { type: 'multi', q: 'In which of these would an IGBT usually be preferred to a silicon MOSFET? Select all that apply.', choices: ['A 400 V, 50 A inverter for an industrial motor switching at 10 kHz', 'An induction cooktop running from the rectified AC line', 'A 12 V phone charger converter switching at 500 kHz', 'A 1200 V traction inverter in a train', 'A 3.3 V, 2 A buck converter on a computer board'], answer: [0, 1, 3], explain: 'High voltage, high current and modest frequency favor the IGBT. Low-voltage converters and anything switching at hundreds of kHz use MOSFETs.' },
      { type: 'match', q: 'Match each device to its description.', pairs: [['UJT', 'A resistive bar with one emitter; η fixed when made'], ['PUT', 'A four-layer device whose η is set by two external resistors'], ['SCS', 'A four-layer device with both an anode gate and a cathode gate'], ['Shockley diode', 'A two-terminal four-layer device that fires at its breakover voltage']], explain: 'Only the UJT has a single junction. The other three are PNPN devices like the SCR, differing in which layers are connected.' },
      { type: 'numeric', q: 'An IGBT with $V_0$ = 0.8 V and $r$ = 20 mΩ carries 40 A for half of every cycle. What is its average conduction loss?', answer: 32, unit: 'W', tolerance: 0.01, calc: '0.5*40*(0.8+0.02*40)', explain: '$V_{CE} = 0.8 + 40 \\times 0.02 = 1.6$ V, so the loss while on is 64 W and the average over the 50 % duty cycle is 32 W.' },
      { type: 'order', q: 'Put one cycle of a UJT relaxation oscillator in order, starting just after the UJT has switched off.', items: ['$C_T$ charges through $R_T$', 'The emitter voltage reaches $V_P$', 'The emitter junction conducts and $R_{B1}$ collapses', '$C_T$ discharges through B1 and $R_1$, giving a pulse', 'The current falls below the valley current and the UJT switches off'], explain: 'Charge slowly, fire at $V_P$, discharge quickly through the negative-resistance region, switch off below $I_V$ — and repeat.' },
      { type: 'mcq', q: 'Why does the UJT’s emitter voltage fall as its current rises, just after the peak point?', choices: ['Holes injected by the emitter lower the resistance of the bar between the emitter and B1', 'The emitter diode breaks down like a Zener', 'The capacitor’s voltage rises faster than the supply', 'The B2 resistance increases with temperature'], answer: 0, explain: 'The injected holes add carriers to the B1 end of the bar, so $R_{B1}$ drops, the tap voltage drops, and the diode conducts even harder — a negative resistance.' },
      { type: 'gen', exercise: 'ujt-frequency' },
    ],
  });
})();
