/* Lesson: SCRs, triacs and diacs (Analog → Semiconductor devices, Stage 2). */
(function () {
  'use strict';
  const S = EL.dev2Kit.svg;
  const MUTED = 'var(--c-muted)';
  const f1 = (v) => (Math.round(v * 10) / 10).toString();

  // PNPN layers, SCR symbol and the two-transistor model.
  function layers(ox, oy) {
    let b = '';
    const x = ox + 40, w = 70, y = oy + 46, lh = 38;
    [['P', 'var(--c-ptype)', 'var(--c-hole)'], ['N', 'var(--c-ntype)', 'var(--c-electron)'], ['P', 'var(--c-ptype)', 'var(--c-hole)'], ['N', 'var(--c-ntype)', 'var(--c-electron)']].forEach(([t, fill, col], i) => {
      b += S.rect(x, y + i * lh, w, lh, { fill, color: 'var(--c-line)', w: 1.2 }) + S.t(x + w / 2, y + i * lh + lh / 2 + 5, t, { size: 14, color: col, weight: 700 });
    });
    b += S.L(x + w / 2, y - 22, x + w / 2, y) + S.t(x + w / 2 + 12, y - 10, 'A', { size: 13, anchor: 'start' });
    b += S.L(x + w / 2, y + 4 * lh, x + w / 2, y + 4 * lh + 22) + S.t(x + w / 2 + 12, y + 4 * lh + 16, 'K', { size: 13, anchor: 'start' });
    b += S.L(x + w, y + 2.5 * lh, x + w + 22, y + 2.5 * lh) + S.t(x + w + 28, y + 2.5 * lh + 5, 'G', { size: 13, anchor: 'start' });
    b += S.t(x + w / 2, oy + 232, 'PNPN layers', { size: 12.5, weight: 700 });
    return b;
  }
  function symbol(ox, oy) {
    const sc = S.scr(ox + 80, oy + 56, ox + 80, oy + 176);
    let b = sc.svg;
    b += S.t(ox + 92, oy + 66, 'A', { size: 13, anchor: 'start' }) + S.t(ox + 92, oy + 174, 'K', { size: 13, anchor: 'start' }) + S.t(sc.gate[0] - 6, sc.gate[1] + 5, 'G', { size: 13, anchor: 'end' });
    b += S.t(ox + 80, oy + 232, 'SCR symbol', { size: 12.5, weight: 700 });
    return b;
  }
  function model(ox, oy) {
    let b = '';
    const x1 = ox + 70, y1 = oy + 80, x2 = ox + 92, y2 = oy + 160;
    const q1 = S.pnp(x1, y1, 20);
    b += '<g transform="translate(' + 2 * x1 + ' 0) scale(-1 1)">' + q1.svg + '</g>';
    const q1b = [2 * x1 - q1.b[0], q1.b[1]], q1e = [2 * x1 - q1.e[0], q1.e[1]], q1c = [2 * x1 - q1.c[0], q1.c[1]];
    const q2 = S.npn(x2, y2, 20);
    b += q2.svg;
    b += S.W([[q1e[0], q1e[1]], [q1e[0], oy + 26]]) + S.t(q1e[0] - 10, oy + 30, 'A', { size: 13, anchor: 'end' });
    b += S.W([[q2.e[0], q2.e[1]], [q2.e[0], oy + 214]]) + S.t(q2.e[0] + 10, oy + 212, 'K', { size: 13, anchor: 'start' });
    b += S.W([[q1c[0], q1c[1]], [q1c[0], q2.b[1]], [q2.b[0], q2.b[1]]], { color: 'var(--c-trace1)' });
    b += S.W([[q1b[0], q1b[1]], [q2.c[0], q1b[1]], [q2.c[0], q2.c[1]]], { color: 'var(--c-trace2)' });
    b += S.dot(q1c[0], q2.b[1]) + S.W([[ox + 18, q2.b[1]], [q1c[0], q2.b[1]]]) + S.t(ox + 14, q2.b[1] + 5, 'G', { size: 13, anchor: 'end' });
    b += S.t(x1 - 26, y1 - 18, 'Q1', { size: 12, anchor: 'end', color: 'var(--c-trace1)' }) + S.t(x1 - 26, y1 - 4, 'PNP', { size: 10.5, anchor: 'end', color: MUTED, weight: 500 });
    b += S.t(x2 + 26, y2 + 22, 'Q2', { size: 12, anchor: 'start', color: 'var(--c-trace2)' }) + S.t(x2 + 26, y2 + 36, 'NPN', { size: 10.5, anchor: 'start', color: MUTED, weight: 500 });
    b += S.t(ox + 80, oy + 232, 'two-transistor model', { size: 12.5, weight: 700 });
    return b;
  }
  function scrFigure(narrow) {
    const label = 'An SCR: four PNPN layers with anode, cathode and gate; its schematic symbol; and its two-transistor model, a PNP and an NPN transistor each driving the other’s base';
    if (narrow) return S.svg(340, 500, layers(0, 0) + symbol(170, 0) + model(90, 250), label);
    return S.svg(540, 244, layers(0, 0) + symbol(170, 0) + model(350, 0), label);
  }

  // SCR anode characteristic.
  function ivSvg(narrow) {
    // narrow: squeeze the horizontal axis so the text stays full size on a phone
    const fx = narrow ? (x) => Math.round(20 + (x - 20) * 0.74) : (x) => x;
    const M = (pts) => pts.map(([c, x, y]) => c + fx(x) + ' ' + y).join(' ');
    let b = '';
    const ox = fx(220), oy = 170;
    b += S.L(fx(20), oy, fx(450), oy, { color: 'var(--c-ink)', w: 1.5 }) + S.L(ox, 250, ox, 16, { color: 'var(--c-ink)', w: 1.5 });
    b += S.t(fx(452), oy + 18, 'V_{AK}', { size: 12.5, anchor: 'end' }) + S.t(narrow ? ox - 8 : ox + 8, 24, 'I_{A}', { size: 12.5, anchor: narrow ? 'end' : 'start' });
    const acc = 'var(--c-analog)';
    // forward blocking with I_G = 0, then snap-back
    b += S.path(M([['M', 220, oy], ['Q', 380, oy - 2], ['', 420, oy - 12]]), { color: acc, w: 2.4 });
    b += S.path(M([['M', 420, oy - 12], ['Q', 330, oy - 30], ['', 236, oy - 38]]), { color: acc, w: 1.6, dash: '5 4' });
    // forward blocking with I_G > 0 (lower breakover)
    b += S.path(M([['M', 220, oy], ['Q', 300, oy - 2], ['', 330, oy - 9]]), { color: 'var(--c-warn)', w: 2 });
    b += S.path(M([['M', 330, oy - 9], ['Q', 280, oy - 26], ['', 236, oy - 38]]), { color: 'var(--c-warn)', w: 1.4, dash: '5 4' });
    // on-state
    b += S.path(M([['M', 232, oy - 34], ['C', 236, oy - 70], ['', 240, oy - 120], ['', 246, oy - 150]]), { color: acc, w: 2.6 });
    b += S.dot(fx(233), oy - 40, 4, 'var(--c-bad)') + S.L(ox, oy - 40, fx(232), oy - 40, { color: 'var(--c-bad)', w: 1.2, dash: '2 3' }) + S.t(ox - 6, oy - 36, 'I_{H}', { size: 12, anchor: 'end', color: 'var(--c-bad)' });
    // reverse
    b += S.path(M([['M', 220, oy], ['Q', 100, oy + 2], ['', 52, oy + 6], ['L', 44, oy + 70]]), { color: acc, w: 2.4 });
    // labels
    b += S.t(fx(252), 40, 'on state', { size: 12, anchor: 'start' }) + S.t(fx(252), 56, '(V_{AK} ≈ 1–2 V)', { size: 11, anchor: 'start', color: MUTED, weight: 500 });
    b += S.t(fx(330), oy + 22, 'forward blocking', { size: 12 });
    b += S.L(fx(420), oy - 4, fx(420), oy + 4, { color: 'var(--c-ink)', w: 1.5 }) + S.t(fx(420), oy + 40, 'V_{BR(F)}', { size: 11.5, color: acc });
    b += S.t(fx(330), oy - 40, 'I_{G} > 0', { size: 11.5, color: 'var(--c-warn)' }) + S.t(fx(410), oy - 40, 'I_{G} = 0', { size: 11.5, color: acc });
    b += S.t(fx(110), oy - 12, 'reverse blocking', { size: 12 }) + S.t(fx(56), oy + 60, 'reverse', { size: 11, anchor: 'start', color: MUTED, weight: 500 }) + S.t(fx(56), oy + 74, 'breakdown', { size: 11, anchor: 'start', color: MUTED, weight: 500 });
    return S.svg(fx(460), 256, b, 'SCR characteristic: forward blocking up to the breakover voltage, which is lower with gate current, a snap-back to the on state, the holding current at the bottom of the on-state curve, and reverse blocking like a diode');
  }

  // Triac and diac symbols with the diac characteristic.
  function triacDiacSvg(narrow) {
    let b = '';
    const tr = S.triac(70, 36, 150);
    b += tr.svg + S.t(84, 48, 'MT2', { size: 12, anchor: 'start' }) + S.t(84, 148, 'MT1', { size: 12, anchor: 'start' }) + S.t(tr.gate[0] - 6, tr.gate[1] + 5, 'G', { size: 12, anchor: 'end' });
    b += S.t(70, 186, 'Triac', { size: 13, weight: 700 });
    const di = S.triac(190, 36, 150, { diac: true });
    b += di.svg + S.t(204, 48, 'A1', { size: 12, anchor: 'start' }) + S.t(204, 148, 'A2', { size: 12, anchor: 'start' });
    b += S.t(190, 186, 'Diac', { size: 13, weight: 700 });
    // diac I-V
    const gx = narrow ? 170 : 380, gy = narrow ? 300 : 96;
    const ax = (v) => gx + v * 3.4, ay = (i) => gy - i * 3.4;
    b += S.L(ax(-44), gy, ax(44), gy, { color: 'var(--c-ink)', w: 1.4 }) + S.L(gx, ay(-24), gx, ay(24), { color: 'var(--c-ink)', w: 1.4 });
    b += S.t(ax(44), gy + 16, 'V', { size: 12, anchor: 'end' }) + S.t(gx + 6, ay(23), 'I', { size: 12, anchor: 'start' });
    const acc = 'var(--c-analog)';
    b += S.path('M' + f1(ax(0)) + ' ' + f1(gy) + ' L' + f1(ax(32)) + ' ' + f1(ay(0.8)) + ' L' + f1(ax(24)) + ' ' + f1(ay(6)) + ' L' + f1(ax(26)) + ' ' + f1(ay(18)), { color: acc, w: 2.2 });
    b += S.path('M' + f1(ax(0)) + ' ' + f1(gy) + ' L' + f1(ax(-32)) + ' ' + f1(ay(-0.8)) + ' L' + f1(ax(-24)) + ' ' + f1(ay(-6)) + ' L' + f1(ax(-26)) + ' ' + f1(ay(-18)), { color: acc, w: 2.2 });
    b += S.L(ax(32), gy - 4, ax(32), gy + 4, { color: 'var(--c-ink)', w: 1.4 }) + S.t(ax(32), gy + 18, '+V_{BO}', { size: 11 });
    b += S.L(ax(-32), gy - 4, ax(-32), gy + 4, { color: 'var(--c-ink)', w: 1.4 }) + S.t(ax(-32), gy - 10, '−V_{BO}', { size: 11 });
    b += S.t(gx, narrow ? gy + 104 : 206, 'Diac characteristic (V_{BO} ≈ 30 V)', { size: 12.5, weight: 700 });
    const label = 'Schematic symbols of a triac (terminals MT1, MT2 and gate) and a diac, and the diac’s symmetrical characteristic: almost no current until the breakover voltage, then a snap-back to a lower voltage';
    return narrow ? S.svg(340, 414, b, label) : S.svg(540, 214, b, label);
  }

  // Lamp dimmer: triac + RC + diac, with snubber and interference choke.
  function dimmerSvg(narrow) {
    // x positions: source, choke start, lamp, RC branch, diac center, triac, snubber
    const P = narrow
      ? { xs: 24, xc: 44, xlp: 118, xr: 166, xd: 211, xtr: 296, xsn: 356, w: 394 }
      : { xs: 36, xc: 70, xlp: 160, xr: 270, xd: 315, xtr: 410, xsn: 500, w: 550 };
    const { xs, xc, xlp, xr, xd, xtr, xsn } = P;
    let b = '';
    const yT = 40, yB = 226;
    b += S.ac(xs, 133, narrow ? 15 : 17) + S.W([[xs, 116], [xs, yT], [xc, yT]]) + S.W([[xs, 150], [xs, yB], [xsn, yB]]);
    b += S.t(xs + 24, 182, 'AC line', { size: 11.5, anchor: 'start', color: 'var(--c-bad)' });
    // choke: bumps
    let d = 'M' + xc + ' ' + yT;
    for (let k = 0; k < 4; k++) d += ' a7 7 0 0 1 14 0';
    b += S.path(d, { w: 2.2 }) + S.t(xc + 28, yT - 14, 'L (filter)', { size: 11, color: MUTED, weight: 500 });
    const lr = narrow ? 12 : 14;
    b += S.L(xc + 56, yT, xlp - lr, yT) + S.lamp(xlp, yT, lr) + S.L(xlp + lr, yT, xsn, yT);
    b += S.t(xlp, narrow ? yT - 20 : yT + 32, 'lamp', { size: 11.5 });
    // RC timing branch
    b += S.dot(xr, yT) + S.res(xr, yT, xr, 104, { len: 34 }) + S.t(xr - 12, 76, 'R + pot', { size: 11.5, anchor: 'end' });
    b += S.arrow(xr - 18, 98, xr + 18, 60, { color: 'var(--c-accent)', w: 1.6, head: 7 });
    b += S.L(xr, 104, xr, 140) + S.dot(xr, 140) + S.cap(xr, 140, xr, yB, { }) + S.t(xr - 12, 190, 'C', { size: 12.5, anchor: 'end' }) + S.dot(xr, yB);
    // diac horizontal, centered on xd at y = 140
    const di = S.triac(xd, 110, 170, { diac: true });
    b += '<g transform="rotate(-90 ' + xd + ' 140)">' + di.svg + '</g>';
    b += S.L(xr, 140, xd - 30, 140) + S.t(xd, 120, 'diac', { size: 11.5 });
    // triac
    const tr = S.triac(xtr, 92, 176);
    b += tr.svg + S.L(xtr, yT, xtr, 92) + S.L(xtr, 176, xtr, yB) + S.dot(xtr, yT) + S.dot(xtr, yB);
    const xj = (xd + 30 + tr.gate[0]) / 2;
    b += S.W([[xd + 30, 140], [xj, 140], [xj, tr.gate[1]], [tr.gate[0], tr.gate[1]]]);
    b += S.t(xtr + 14, 104, 'MT2', { size: 11, anchor: 'start', color: MUTED, weight: 500 }) + S.t(xtr + 14, 172, 'MT1', { size: 11, anchor: 'start', color: MUTED, weight: 500 }) + S.t(xtr - 10, 206, 'triac', { size: 11.5, anchor: 'end' });
    // snubber
    b += S.dot(xsn, yT) + S.res(xsn, yT, xsn, 120, { len: 32 }) + S.cap(xsn, 120, xsn, yB) + S.dot(xsn, yB);
    b += S.t(xsn + 12, 84, 'R_{s}', { size: 11.5, anchor: 'start' }) + S.t(xsn + 12, 178, 'C_{s}', { size: 11.5, anchor: 'start' }) + S.t(xsn, 250, 'snubber', { size: 11.5, color: MUTED, weight: 500, anchor: narrow ? 'end' : 'middle' });
    return S.svg(P.w, 258, b, 'A lamp dimmer: AC line, interference choke and lamp in series with a triac; an RC network of resistor, potentiometer and capacitor across the triac drives its gate through a diac; an RC snubber sits across the triac');
  }

  EL.lesson({
    id: 'thyristors',
    subcategory: 'semiconductors',
    title: 'SCRs, triacs and diacs',
    summary: 'Thyristors are four-layer switches that latch: one gate pulse turns them on and they stay on until the current stops. They control AC line power in dimmers, motor speed controls, heaters and protection circuits.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Explain how an SCR latches using its PNPN structure and the two-transistor model, and define gate trigger, latching and holding current',
      'Describe the ways to turn an SCR off, including natural commutation on AC',
      'Calculate the average output of a half-wave SCR phase controller and the power delivered by a triac controller from the firing angle',
      'Explain how a triac and a diac work together in a lamp dimmer, and why snubbers and filters are added',
      'Recognize the hazards of line-voltage thyristor circuits and the precautions they need',
    ],
    references: [
      { book: 'grob', where: 'Chapter 32, sections 32-1 Diacs, 32-2 SCRs and Their Characteristics and 32-3 Triacs' },
      { book: 'floyd', where: 'Chapter 21, section 21-6 Power-Control Circuits (SCR, triac, phase control)' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.4 Thyristors: 4.4.1 Introduction, 4.4.2 Silicon-Controlled Rectifiers, 4.4.3 Silicon-Controlled Switches, 4.4.4 Triacs, 4.4.5 Four-Layer Diodes and Diacs)' },
    ],
    tags: ['thyristor', 'SCR', 'triac', 'diac', 'phase control', 'holding current', 'snubber', 'dimmer'],
    blocks: [
      { type: 'text', md:
        'A transistor switch needs its base or gate drive for as long as it stays on. A [[thyristor]] needs only a nudge. Give its gate a short pulse and it switches on — and then it **stays on by itself** until the current through it falls to almost nothing. It behaves like a latch, the electronic cousin of a mechanical toggle switch that clicks over and stays.\n\n' +
        'That makes thyristors ideal for controlling **AC power**. The line current falls to zero 120 times a second anyway (100 times where the line frequency is 50 Hz), so a thyristor switched on part-way through each half-cycle turns itself off at the end of it, ready to be fired again. Lamp dimmers, the speed controls of power tools and kitchen mixers, electric heater controls and battery chargers all work this way. This lesson covers the three most common members of the family: the [[SCR]], the [[triac]] and the [[diac]].' },

      { type: 'text', md:
        '## The SCR: four layers that latch\n\n' +
        'A **silicon-controlled rectifier** is a sandwich of four alternating layers, P–N–P–N, with three terminals: the **anode** (outer P), the **cathode** (outer N) and the **gate** (the inner P layer). The symbol is a diode with a gate lead: it conducts only from anode to cathode, like a rectifier — but only once it has been told to.\n\n' +
        'The neat way to see why it latches is to split the four layers into two overlapping transistors. The top three layers (P–N–P) form a PNP transistor Q1; the bottom three (N–P–N) an NPN transistor Q2. Each transistor’s collector drives the other’s base.' },
      { type: 'figure', svg: scrFigure(false), svgNarrow: scrFigure(true), caption: 'The SCR. The middle N and P layers are shared, so the PNPN stack behaves like a PNP transistor (Q1) and an NPN transistor (Q2) connected in a loop: the collector of each feeds the base of the other.' },
      { type: 'steps', title: 'Regeneration: how a gate pulse turns it on', items: [
        { title: 'Off', md: 'With no gate current, both transistors are cut off. The middle junction is reverse-biased and blocks: the SCR is in its **forward blocking** state with almost the whole supply across it.' },
        { title: 'Gate pulse', md: 'A gate current flows into the base of Q2. Q2 conducts, and its collector current is drawn out of the base of Q1.' },
        { title: 'Feedback', md: 'Q1 now conducts too, and its collector current flows into the base of Q2 — adding to the gate current.' },
        { title: 'Latched', md: 'Within about a microsecond both transistors are driven into saturation. Each now supplies the other’s base current, so the gate is no longer needed: the SCR is **latched** on, with only about 1–2 V across it.' },
      ] },
      { type: 'sim', id: 'scr-latch', caption: 'A DC latching circuit. Press **Trigger**: the lamp lights and stays lit after the pulse ends. Press **Reset** to break the anode current. Then lower the supply slowly while it is on to find the holding current, or raise the lamp resistance until the SCR can no longer latch.' },
      { type: 'text', md:
        '## Turning on, staying on, turning off\n\n' +
        'Three currents describe the behavior, all on the datasheet:\n\n' +
        '* [[Gate trigger current]] $I_{GT}$ — the gate current needed to fire the SCR (from a few microamps for sensitive-gate types to tens of milliamps for big ones), at a gate voltage $V_{GT}$ of about 0.7–1.5 V.\n' +
        '* **Latching current** $I_L$ — the anode current that must be reached *while the gate pulse lasts* for the SCR to stay on afterward.\n' +
        '* [[Holding current]] $I_H$ — the smallest anode current that keeps it on once latched. It is a little less than $I_L$.\n\n' +
        'Once latched, the gate has lost control. The only way to turn an SCR off is to make the anode current fall below $I_H$ for long enough — this is called [[commutation]]:\n\n' +
        '* **Anode current interruption**: open a switch in series with the anode, or short the SCR briefly with a switch across it.\n' +
        '* **Forced commutation**: a charged capacitor is switched across the SCR to reverse-bias it for a few microseconds (used in DC inverters and choppers).\n' +
        '* **Natural (line) commutation**: on AC the current falls to zero at the end of every half-cycle, so the SCR turns itself off automatically. This is why thyristors are at home on the AC line.' },
      { type: 'figure', svg: ivSvg(), svgNarrow: ivSvg(true), caption: 'SCR characteristic. In forward blocking almost no current flows until the [[breakover voltage]] $V_{BR(F)}$; gate current lowers it dramatically, which is how the gate fires the SCR at a safe, low voltage. Once on, the voltage drops to 1–2 V; if the current falls below $I_H$ it turns off. In reverse it blocks like a diode.' },
      { type: 'callout', kind: 'warning', title: 'Unwanted triggering', md: 'Gate current is the proper way to fire an SCR, but not the only one. Exceeding the forward breakover voltage, a very fast-rising anode voltage (high **dv/dt**, which pushes current through the junction capacitance into the gate region) and high temperature can all fire it by themselves. A resistor from gate to cathode and a [[snubber]] across the device guard against false triggering.' },
      { type: 'check', question: { type: 'mcq', q: 'An SCR in a DC circuit is latched on with 50 mA flowing. Its holding current is 6 mA. Which action turns it off?', choices: [
        'Briefly opening a switch in series with the anode',
        'Removing the gate current',
        'Applying a larger gate current',
        'Reducing the load current from 50 mA to 20 mA',
      ], answer: 0, explain: 'Once latched, the gate has no control, so changing the gate current does nothing. 20 mA is still above the 6 mA holding current. Interrupting the anode current — even for a moment — drops it below $I_H$ and the SCR turns off.' } },
      { type: 'reveal', title: 'Dig deeper: two classic DC circuits', md:
        '**Latching alarm.** A door or window sensor feeds a small current into the gate of an SCR whose anode circuit contains a buzzer. A burglar who closes the door again cannot stop the alarm: the SCR has latched. Only a key-operated reset switch in the anode circuit silences it — exactly the circuit in the sim above.\n\n' +
        '**Crowbar protection.** An SCR is connected straight across a power-supply output, with a Zener diode and resistor driving its gate. If a fault makes the output rise above the Zener voltage, the SCR fires and short-circuits the rail like a crowbar thrown across it, blowing a fuse within milliseconds and saving the expensive circuits downstream.' },

      { type: 'text', md:
        '## AC phase control\n\n' +
        'On AC, an SCR can only conduct in the half-cycles when its anode is positive. If it is fired at the very start of each positive half-cycle it acts as a plain half-wave rectifier. If the gate pulse is delayed, the SCR blocks for part of the half-cycle and conducts for the rest.\n\n' +
        'The delay, measured in degrees of the AC cycle from the zero crossing, is the [[firing angle]] α. The part of the half-cycle during which it conducts is the **conduction angle**, $180° - α$. Change α and you change how much of each half-cycle reaches the load: that is [[phase control]]. Fire early (small α) for full power, late (α near 180°) for very little.' },
      { type: 'formula', tex: 'V_{avg} = \\frac{V_m}{2\\pi}(1 + \\cos\\alpha) \\qquad \\text{conduction angle} = 180° - \\alpha', caption: 'Average (DC) load voltage of a half-wave SCR phase controller, resistive load', where: [['V_{avg}', 'average voltage across the load (V)'], ['V_m', 'peak value of the AC supply (V); $V_m = \\sqrt{2}\\,V_{rms}$'], ['\\alpha', 'firing angle (degrees or radians)']] },
      { type: 'example', title: 'Speed control for a 24 V DC motor', problem: 'An SCR feeds a small DC motor (treat it as resistive) from a 24 V RMS transformer winding. Find the average voltage for firing angles of 0°, 60° and 90°.', steps: [
        'Peak voltage: $V_m = \\sqrt{2} \\times 24 = 33.9$ V.',
        'α = 0°: $V_{avg} = \\frac{33.9}{2\\pi}(1 + 1) = 10.8$ V — the same as a half-wave rectifier ($V_m/\\pi$).',
        'α = 60°: $\\cos 60° = 0.5$, so $V_{avg} = 5.40 \\times 1.5$ = **8.1 V**.',
        'α = 90°: $\\cos 90° = 0$, so $V_{avg} = 5.40 \\times 1$ = **5.4 V** — exactly half the maximum.',
      ], answer: '10.8 V, 8.1 V and 5.4 V: delaying the firing angle smoothly reduces the average voltage.' },

      { type: 'text', md:
        '## Triacs: conducting both ways\n\n' +
        'An SCR wastes the negative half-cycles. A **triac** is, in effect, two SCRs connected in inverse parallel on one chip, with a single gate. Its main terminals are called **MT1** and **MT2** (not anode and cathode, because current flows both ways), and the gate is referred to MT1. A gate pulse of either polarity fires it in either direction, so one triac controls both half-cycles: **full-wave phase control**. Like the SCR, it turns off by itself whenever the current passes through zero.\n\n' +
        'A lamp or heater does not care about the average voltage of a symmetrical waveform (it is zero); it cares about the [[RMS value]], which sets the power.' },
      { type: 'formula', tex: 'P = P_{full} \\left( 1 - \\frac{\\alpha}{\\pi} + \\frac{\\sin 2\\alpha}{2\\pi} \\right) \\qquad V_{rms(load)} = V_{rms}\\sqrt{1 - \\frac{\\alpha}{\\pi} + \\frac{\\sin 2\\alpha}{2\\pi}}', caption: 'Power in a resistive load with full-wave (triac) phase control; α in radians', where: [['P', 'power delivered to the load (W)'], ['P_{full}', 'power with the load connected directly to the AC line, $V_{rms}^2/R$ (W)'], ['\\alpha', 'firing angle in radians (π rad = 180°)'], ['V_{rms(load)}', 'RMS voltage across the load (V)']] },
      { type: 'sim', id: 'phase-control', caption: 'Phase control. Drag the firing angle and watch the shaded part of each half-cycle — that is what reaches the lamp. Switch between triac (full-wave) and SCR (half-wave), and try the dimmer-knob mode, where a pot and capacitor delay the trigger.' },
      { type: 'example', title: 'Dimming a lamp', problem: 'A triac dimmer controls a 60 W, 120 V lamp (assume its resistance stays at $120^2/60 = 240\\ \\Omega$). Find the lamp power at α = 90° and α = 120°.', steps: [
        'α = 90° = π/2: $1 - 0.5 + \\sin(180°)/(2\\pi) = 0.5$, so $P = 0.5 \\times 60$ = **30 W**. The load RMS voltage is $120\\sqrt{0.5}$ = 84.9 V.',
        'α = 120° = 2π/3: $1 - 0.667 + \\sin(240°)/(2\\pi) = 0.333 - 0.866/6.283 = 0.333 - 0.138 = 0.195$.',
        '$P = 0.195 \\times 60$ = **11.7 W**.',
        'Notice the S-shaped curve: from 0° to 30° the power barely changes (it is still 97 %), while the middle range changes quickly.',
      ], answer: '30 W at 90°, about 11.7 W at 120°. (A real filament’s resistance falls as it cools, so the dim settings give a little more power than this.)' },
      { type: 'check', question: { type: 'numeric', q: 'A triac controls a 1000 W heater (rated at the line voltage) with a firing angle of 60°. What power does the heater take? (Assume the heater’s resistance is constant.)', answer: 804, unit: 'W', tolerance: 0.02, calc: [{ expr: '1-60/180+sin(2*60)/(2*pi)', label: 'Power fraction', eng: false }, { expr: '1000*Ans', label: '$P$' }], hint: 'Convert 60° to radians (π/3) and use the power fraction formula.', explain: 'Fraction $= 1 - \\frac{1}{3} + \\frac{\\sin 120°}{2\\pi} = 0.667 + 0.138 = 0.804$, so $P = 0.804 \\times 1000 = 804$ W.' } },

      { type: 'text', md:
        '## Diacs and the lamp dimmer\n\n' +
        'A triac needs a sharp, well-defined gate pulse at the same angle in every half-cycle. The cheap way to make one is a **diac**: a two-terminal, bidirectional trigger device with no gate. It blocks in both directions until the voltage across it reaches its breakover voltage $V_{BO}$ (about 30–35 V), then snaps on, its voltage dropping by several volts. That sudden drop dumps the charge of a capacitor into the triac gate as a clean pulse.\n\n' +
        'In a household dimmer a resistor and potentiometer charge a capacitor from the AC line. The capacitor voltage lags behind the line voltage; the more resistance, the bigger the lag and the smaller its peak. Each half-cycle, when the capacitor reaches $\\pm V_{BO}$ the diac fires the triac. Turning the knob toward dim adds resistance, delays the firing and dims the lamp; turning it toward bright removes resistance, so the diac fires earlier in each half-cycle.' },
      { type: 'figure', svg: triacDiacSvg(false), svgNarrow: triacDiacSvg(true), caption: 'Triac and diac symbols. The diac characteristic is the same in both directions: almost no current until $\\pm V_{BO}$, then a sudden “snap-back” to a lower voltage while the current rises.' },
      { type: 'figure', svg: dimmerSvg(), svgNarrow: dimmerSvg(true), caption: 'A complete lamp dimmer. The RC network sets the firing angle, the diac turns the capacitor voltage into a sharp gate pulse, the snubber $R_s C_s$ slows down voltage changes across the triac, and the choke L softens the sudden current steps that would otherwise radiate radio interference.' },
      { type: 'table', head: ['', 'SCR', 'Triac', 'Diac'], rows: [
        ['Layers / terminals', 'PNPN; anode, cathode, gate', 'two SCR structures in inverse parallel; MT1, MT2, gate', 'three layers, the same in both directions (like a transistor with no base lead); two terminals, no gate'],
        ['Conducts', 'anode → cathode only', 'both directions', 'both directions, above $V_{BO}$'],
        ['Turned on by', 'gate current (positive)', 'gate current of either polarity', 'voltage reaching $\\pm V_{BO}$ (≈ 30 V)'],
        ['Turned off by', 'anode current < $I_H$', 'main current < $I_H$ (each zero crossing)', 'current falling below holding value'],
        ['Typical use', 'controlled rectifiers, chargers, DC motor drives, crowbars, alarms', 'AC dimmers, heaters, motor speed, solid-state relays', 'triggering triacs'],
      ], caption: 'The three thyristors compared.' },

      { type: 'text', md:
        '## Practical matters\n\n' +
        '* **Snubbers.** With inductive loads (motors, transformers) the current lags the voltage, so when the triac turns off at current zero the voltage across it jumps up suddenly. That high dv/dt can re-fire the triac by itself. An RC [[snubber]] across the triac (typically 47–100 Ω in series with 47–100 nF, rated for line voltage) slows the rise.\n' +
        '* **Interference.** Switching on part-way through the cycle creates steep current steps full of harmonics that buzz in the lamp and hiss in radios. A series choke and a capacitor across the line reduce it.\n' +
        '* **Zero-crossing switching.** For heaters, which react slowly, it is better to switch whole cycles on and off, always at the zero crossing — no interference at all. Solid-state relays do this.\n' +
        '* **Isolation.** A microcontroller should drive a line-voltage triac through an optocoupler made for the job (an LED inside a package with a light-triggered triac). See [optocouplers](#lesson-special-diodes).\n' +
        '* **Heat.** With 1–2 V across it, a triac carrying 5 A dissipates 5–10 W and needs a heatsink. On many packages the metal tab is connected to MT2 — and therefore at line voltage.' },
      { type: 'callout', kind: 'safety', title: 'Line voltage can kill', md: 'Thyristor circuits usually run directly from the AC line, with **no isolation**: every part of a dimmer — the knob shaft, the heatsink, the triac tab — may be at line voltage, even when the lamp is off (a triac in its off state still connects one side of the lamp to the line). Never work on or build line-voltage circuits unless you are qualified and the circuit is disconnected. To experiment safely, use a low-voltage AC transformer (12–24 V) and a low-voltage lamp, or stay with the simulations.' },
      { type: 'text', md:
        '## The rest of the family\n\n' +
        'SCRs and triacs are the thyristors you will meet most, but there are relatives worth recognizing:\n\n' +
        '* A [[Shockley diode]] (four-layer diode) is an SCR with no gate. It stays off until its forward voltage reaches a fixed breakover value, then snaps on and latches — a one-way diac, used as a trigger.\n' +
        '* A [[silicon-controlled switch]] (SCS) brings out *both* inner layers as gates. A pulse on one gate turns it on, and at small currents a pulse on the other can turn it off again.\n' +
        '* A **gate turn-off thyristor** (GTO) can be switched off by pulling a large negative current out of its gate, which made it the workhorse of high-power inverters for years.\n' +
        '* The [[unijunction transistor]] (UJT) and the [[programmable unijunction transistor]] (PUT) are not latching power switches but pulse generators. A capacitor charges through a resistor until the device fires and dumps the charge into the gate of an SCR, giving clean, repeatable trigger pulses.\n\n' +
        'Where a switch must turn off on command many thousands of times a second — inverters, motor drives, induction cookers — the [[insulated-gate bipolar transistor]] (IGBT) has taken over from the GTO. Thyristors still rule at the very highest powers and in simple AC line phase control. [IGBTs, UJTs and power switching](#lesson-igbt-ujt) covers the IGBT, the UJT relaxation oscillator that fires an SCR, and the SCS, Shockley diode and PUT side by side.' },
      { type: 'keypoints', items: [
        'A thyristor is a four-layer PNPN switch that latches: once on, it stays on until its current falls below the holding current $I_H$.',
        'The two-transistor model explains latching: Q1 and Q2 each supply the other’s base current, so a gate pulse starts a self-sustaining loop.',
        'An SCR fires when the gate supplies $I_{GT}$ and the anode current reaches $I_L$. It turns off only by commutation: interrupting the anode current, forcing it off, or natural commutation at an AC zero crossing.',
        'Phase control delays the firing by α: half-wave SCR average $V_{avg} = (V_m/2\\pi)(1 + \\cos\\alpha)$; full-wave triac power $P = P_{full}(1 - \\alpha/\\pi + \\sin 2\\alpha/2\\pi)$.',
        'A triac conducts both ways with one gate; a diac is a gateless bidirectional trigger that breaks over at about 30 V and gives the triac a sharp gate pulse.',
        'Snubbers prevent false triggering by dv/dt; chokes reduce interference; line-voltage thyristor circuits are not isolated and are dangerous.',
        'Relatives: the Shockley diode (no gate), the SCS (two gates, gate turn-off at small currents), the GTO (turned off by its gate) and UJT or PUT trigger oscillators; the IGBT has replaced thyristors where fast turn-off is needed.',
      ] },
    ],
    quiz: [
      { type: 'tf', q: 'Once an SCR has latched on in a DC circuit, removing the gate current turns it off.', answer: false, explain: 'After latching, the two internal transistors keep each other on and the gate has no further control. The SCR stays on until the anode current falls below the holding current.' },
      { type: 'mcq', q: 'What is the holding current of an SCR?', choices: [
        'The minimum anode current that keeps it on once it is conducting',
        'The gate current needed to turn it on',
        'The largest anode current it can carry continuously',
        'The leakage current in the forward blocking state',
      ], answer: 0, explain: 'If the anode current falls below the holding current $I_H$, the regenerative loop can no longer sustain itself and the SCR turns off. The gate current needed to fire it is $I_{GT}$.' },
      { type: 'multi', q: 'Which of these can switch an SCR on? (Select all.)', choices: [
        'A gate current above $I_{GT}$',
        'Forward voltage above the breakover voltage',
        'A very fast rise of the anode voltage (high dv/dt)',
        'Reverse-biasing the anode',
        'Reducing the anode current below $I_H$',
      ], answer: [0, 1, 2], explain: 'Gate current is the intended trigger. Exceeding breakover and a high dv/dt can also fire it — usually unwanted, which is why snubbers are used. Reverse bias or a current below $I_H$ turn it *off*.' },
      { type: 'numeric', q: 'A half-wave SCR controller runs from the 120 V RMS AC line into a resistive load with a firing angle of 90°. What is the average load voltage?', answer: 27.0, unit: 'V', tolerance: 0.02, calc: [{ expr: 'sqrt(2)*120', label: '$V_m$' }, { expr: 'Ans/(2*pi)*(1+cos(90))', label: '$V_{avg}$' }], explain: '$V_m = \\sqrt{2} \\times 120 = 169.7$ V. $V_{avg} = \\frac{169.7}{2\\pi}(1 + \\cos 90°) = 27.0 \\times 1 = 27.0$ V.' },
      { type: 'numeric', q: 'A triac dimmer controls a 100 W lamp (assume constant resistance) with a firing angle of 150°. What power does the lamp take?', answer: 2.88, unit: 'W', tolerance: 0.04, calc: [{ expr: '1-150/180+sin(2*150)/(2*pi)', label: 'Power fraction', eng: false }, { expr: '100*Ans', label: '$P$' }], explain: 'α = 150° = 5π/6 rad. Fraction $= 1 - 0.8333 + \\sin(300°)/(2\\pi) = 0.1667 - 0.866/6.283 = 0.1667 - 0.1378 = 0.0288$, so $P$ ≈ 2.9 W — very dim.' },
      { type: 'match', q: 'Match each device with its description.', pairs: [
        ['SCR', 'Conducts one way, fired by its gate'],
        ['Triac', 'Conducts both ways, one gate'],
        ['Diac', 'Two terminals, breaks over at about ±30 V'],
        ['Snubber', 'RC network that limits dv/dt'],
      ], explain: 'The SCR is a controlled rectifier; the triac is a bidirectional SCR; the diac has no gate and triggers at its breakover voltage; the snubber protects against false triggering.' },
      { type: 'order', q: 'Put the events of one half-cycle in a triac lamp dimmer in order.', items: [
        'The line voltage starts a new half-cycle and the triac is blocking',
        'The capacitor charges through the resistor and pot, lagging the line voltage',
        'The capacitor voltage reaches the diac’s breakover voltage',
        'The diac snaps on and fires the triac',
        'The lamp conducts until the current reaches zero at the end of the half-cycle',
      ], explain: 'Each half-cycle repeats this sequence. The pot sets how long the capacitor takes to reach $V_{BO}$, which is the firing angle.' },
      { type: 'mcq', q: 'A triac controlling a motor keeps switching on by itself just after each zero crossing, even with no gate pulse. What is the usual cure?', choices: [
        'Add an RC snubber across the triac to limit the rate of voltage rise',
        'Remove the diac',
        'Use a larger lamp',
        'Increase the gate trigger current by using a larger triac with no other change',
      ], answer: 0, explain: 'With an inductive load the voltage across the triac jumps up as it turns off at current zero. That high dv/dt can re-trigger it. An RC snubber slows the voltage rise and stops the false triggering.' },
      { type: 'text', q: 'What is the general name for the four-layer PNPN family of latching switches that includes SCRs and triacs?', answer: ['thyristor', 'thyristors'], explain: '**Thyristor** is the family name. SCRs, triacs, diacs (and others such as GTOs) are all thyristors.' },
      { type: 'gen', exercise: 'scr-average-voltage' },
      { type: 'multi', q: 'Which of these thyristor-family devices can be switched *off* by a signal on a gate? (Select all.)', choices: ['A silicon-controlled switch (SCS), at small currents', 'A gate turn-off thyristor (GTO)', 'An ordinary SCR', 'A triac', 'A Shockley diode'], answer: [0, 1], explain: 'An SCS has a second gate that can turn it off while the current is small, and a GTO is turned off by drawing a large negative current from its gate. An SCR or triac, once latched, ignores its gate until the current falls below the holding current, and a Shockley diode has no gate at all.' },
      { type: 'numeric', q: 'A triac dimmer on the 120 V RMS line fires at α = 90°. What RMS voltage does the lamp get?', answer: 84.9, unit: 'V', tolerance: 0.02, calc: [{ expr: '1-90/180+sin(2*90)/(2*pi)', label: 'Power fraction', eng: false }, { expr: '120*sqrt(Ans)', label: '$V_{rms(load)}$' }], hint: 'Half of each half-cycle is passed, so the power is halved — but voltage goes with the square root of power.', explain: 'At 90° the power fraction is $1 - 0.5 + 0 = 0.5$. RMS voltage follows the square root: $120\\sqrt{0.5}$ = 84.9 V, not 60 V. Half the power needs 71 % of the voltage, which is why a dimmer set to the middle still leaves an incandescent lamp fairly bright.' },
    ],
  });
})();
