/* Implementation technology — lesson: Transistor switches and CMOS gates */
(function () {
  'use strict';

  /* Output levels of a driving gate next to the input thresholds of a receiving gate. */
  function marginSvg() {
    const W = 470;
    const H = 260;
    const yTop = 26;
    const yBot = 226;
    const V = 3.3;
    const Y = (v) => yBot - (v / V) * (yBot - yTop);
    const L = { VOH: 2.9, VOL: 0.3, VIH: 2.0, VIL: 0.8 };
    const xa = 96;
    const xb = 300;
    const bw = 112;
    const txt = (x, y, s, col, anchor, size) =>
      '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'start') + '" style="font:600 ' + (size || 13) + 'px var(--font-body);fill:' + col + '">' + s + '</text>';
    const sub = (x, y, main, s, col, anchor) =>
      '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'start') + '" style="font:600 13px var(--font-body);fill:' + col + '">' + main + '<tspan dy="3" style="font-size:10px">' + s + '</tspan></text>';
    const band = (x, v1, v2, col, op) =>
      '<rect x="' + x + '" y="' + Y(v2) + '" width="' + bw + '" height="' + (Y(v1) - Y(v2)) + '" rx="5" style="fill:' + col + ';opacity:' + op + '"/>';
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="Noise margins between output levels and input thresholds">';
    s += txt(xa + bw / 2, 16, 'driving gate: output', 'var(--c-ink)', 'middle');
    s += txt(xb + bw / 2, 16, 'receiving gate: input', 'var(--c-ink)', 'middle');
    // rails
    [[0, '0 V'], [V, 'V_DD']].forEach(([v, l]) => {
      s += '<line x1="44" y1="' + Y(v) + '" x2="' + (xb + bw + 14) + '" y2="' + Y(v) + '" style="stroke:var(--c-muted);stroke-width:1"/>';
      s += v ? sub(40, Y(v) + 4, 'V', 'DD', 'var(--c-muted)', 'end') : txt(40, Y(v) + 4, l, 'var(--c-muted)', 'end');
    });
    // output bands (guaranteed)
    s += band(xa, L.VOH, V, 'var(--c-high)', 0.35) + band(xa, 0, L.VOL, 'var(--c-low)', 0.45);
    s += sub(xa - 6, Y(L.VOH) + 4, 'V', 'OH', 'var(--c-ink)', 'end') + sub(xa - 6, Y(L.VOL) + 4, 'V', 'OL', 'var(--c-ink)', 'end');
    s += txt(xa + bw / 2, (Y(V) + Y(L.VOH)) / 2 + 4, 'output 1', 'var(--c-ink)', 'middle', 12);
    s += txt(xa + bw / 2, Y(L.VOL) - 6, 'output 0', 'var(--c-ink)', 'middle', 12);
    // input bands (accepted)
    s += band(xb, L.VIH, V, 'var(--c-high)', 0.22) + band(xb, 0, L.VIL, 'var(--c-low)', 0.3);
    s += band(xb, L.VIL, L.VIH, 'var(--c-warn)', 0.14);
    s += sub(xb + bw + 6, Y(L.VIH) + 4, 'V', 'IH', 'var(--c-ink)') + sub(xb + bw + 6, Y(L.VIL) + 4, 'V', 'IL', 'var(--c-ink)');
    s += txt(xb + bw / 2, (Y(V) + Y(L.VIH)) / 2 + 4, 'read as 1', 'var(--c-ink)', 'middle', 12);
    s += txt(xb + bw / 2, (Y(L.VIH) + Y(L.VIL)) / 2 + 4, 'undefined', 'var(--c-warn)', 'middle', 12);
    s += txt(xb + bw / 2, (Y(L.VIL) + Y(0)) / 2 + 4, 'read as 0', 'var(--c-ink)', 'middle', 12);
    // dashed level lines and margins
    const dash = (v, x1, x2) => '<line x1="' + x1 + '" y1="' + Y(v) + '" x2="' + x2 + '" y2="' + Y(v) + '" style="stroke:var(--c-muted);stroke-dasharray:4 4"/>';
    s += dash(L.VOH, xa + bw, xb) + dash(L.VOL, xa + bw, xb) + dash(L.VIH, xa + bw, xb) + dash(L.VIL, xa + bw, xb);
    const xm = (xa + bw + xb) / 2;
    const arrow = (v1, v2, label, sb) => {
      const y1 = Y(v1);
      const y2 = Y(v2);
      let a = '<line x1="' + xm + '" y1="' + (y1 + 2) + '" x2="' + xm + '" y2="' + (y2 - 2) + '" style="stroke:var(--c-good);stroke-width:2"/>';
      a += '<path d="M' + (xm - 4) + ' ' + (y1 + 8) + 'L' + xm + ' ' + (y1 + 1) + 'L' + (xm + 4) + ' ' + (y1 + 8) + '" style="fill:none;stroke:var(--c-good);stroke-width:2"/>';
      a += '<path d="M' + (xm - 4) + ' ' + (y2 - 8) + 'L' + xm + ' ' + (y2 - 1) + 'L' + (xm + 4) + ' ' + (y2 - 8) + '" style="fill:none;stroke:var(--c-good);stroke-width:2"/>';
      a += sub(xm + 8, (y1 + y2) / 2 + 4, label, sb, 'var(--c-good)');
      return a;
    };
    s += arrow(L.VOH, L.VIH, 'NM', 'H');
    s += arrow(L.VIL, L.VOL, 'NM', 'L');
    return s + '</svg>';
  }

  EL.lesson({
    id: 'cmos-logic',
    subcategory: 'logic-families',
    title: 'Transistor switches and CMOS gates',
    summary: 'How MOS transistors act as switches, how a CMOS inverter, NAND and NOR are built from complementary pull-up and pull-down networks, why CMOS uses so little static power, and what noise margins and propagation delay mean.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Describe NMOS and PMOS transistors as voltage-controlled switches',
      'Explain the CMOS inverter with its pull-up and pull-down transistors',
      'Draw the transistor networks of CMOS NAND, NOR and simple complex gates',
      'Explain why static CMOS draws almost no current when idle, and estimate dynamic power',
      'Calculate noise margins from logic levels',
      'Define propagation delay and relate it to transistor resistance and load capacitance',
    ],
    references: [
      { book: 'brown', where: 'Appendix B, sections B.1 Transistor Switches, B.2 NMOS Logic Gates, B.3 CMOS Logic Gates, B.8.3 Voltage Levels, B.8.4 Noise Margin, B.8.5 Dynamic Operation, B.8.6 Power Dissipation, B.8.9 Fan-in and Fan-out' },
      { book: 'mano', where: 'Chapter 5, section 5-1 (CMOS circuit technology and technology parameters); Chapter 2, section 2-7 Gate Propagation Delay' },
      { book: 'hwang', where: 'Chapter 5, sections 5.2 MOSFET, 5.3 CMOS Logic, 5.4 CMOS Circuits, 5.5 Analysis of CMOS Circuits' },
      { book: 'maini', where: 'Chapter 5, sections 5.5 CMOS Logic Family (5.5.2 CMOS Subfamilies) and 5.11 Guidelines to Handling and Using CMOS Devices' },
      { book: 'kleitz', where: 'Chapter 9, section 9-5 The CMOS Family' },
      { book: 'scherz', where: 'Chapter 12, section 12.4.1 CMOS Family' },
    ],
    tags: ['CMOS', 'MOSFET', 'NMOS', 'PMOS', 'inverter', 'NAND', 'NOR', 'noise margin', 'propagation delay', 'power'],
    blocks: [
      {
        type: 'text',
        md:
          'So far gates have been boxes with a rule inside. This lesson opens the box. Almost every digital chip made today — processors, memories, FPGAs — builds its gates in **[[CMOS]]** technology from two kinds of MOS transistor, each used as nothing more than a switch controlled by a voltage. Knowing how that works explains three things you meet in every datasheet: why a gate needs almost no power while idle, how much noise its inputs tolerate, and why it takes time for the output to change.',
      },
      { type: 'text', md: '## The MOS transistor as a switch' },
      {
        type: 'text',
        md:
          'A MOSFET has a **gate**, a **source** and a **drain**. The voltage on the gate decides whether a conducting channel joins source and drain. In logic we only use two gate voltages — 0 V and $V_{DD}$ — so the transistor is either fully on (a small resistance $R_{on}$) or fully off (an open switch). The gate itself draws no steady current; it is like one plate of a tiny capacitor.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'NMOS',
            md: '* **On when its gate is 1** ($V_{DD}$), off when its gate is 0.\n* Passes a good, solid **0**: it can pull a node all the way to ground.\n* Passes a poor 1 (it stops conducting a threshold voltage below $V_{DD}$).\n* Used in the **pull-down** network, between the output and ground.',
          },
          {
            title: 'PMOS',
            md: '* **On when its gate is 0**, off when its gate is 1 — drawn with a bubble on the gate.\n* Passes a good, solid **1**: it can pull a node all the way up to $V_{DD}$.\n* Passes a poor 0.\n* Used in the **pull-up** network, between $V_{DD}$ and the output.',
          },
        ],
      },
      { type: 'text', md: '## The CMOS inverter' },
      {
        type: 'text',
        md:
          'Put a PMOS between $V_{DD}$ and the output and an NMOS between the output and ground, and drive both gates from the same input A. Because the two types react oppositely, **exactly one of them is on** at any time:\n\n' +
          '* A = 0: the PMOS is on, the NMOS is off → the output is connected to $V_{DD}$, Y = 1.\n' +
          '* A = 1: the PMOS is off, the NMOS is on → the output is connected to ground, Y = 0.\n\n' +
          'That is a NOT gate. “Complementary” in CMOS (*complementary metal–oxide–semiconductor*) refers to this pairing of a PMOS and an NMOS that always do opposite things.',
      },
      {
        type: 'table',
        head: ['A', 'PMOS (pull-up)', 'NMOS (pull-down)', 'Output connected to', 'Y'],
        rows: [
          ['0', 'on', 'off', '$V_{DD}$', '1'],
          ['1', 'off', 'on', 'ground', '0'],
        ],
        caption: 'The CMOS inverter: one transistor conducts, the other blocks.',
      },
      {
        type: 'sim',
        id: 'cmos-gate',
        params: { gate: 'INV', auto: true, load: 1 },
        caption: 'Watch which transistor conducts (bright channel) and which path is complete. Moving charges appear only while the load capacitance $C_L$ is being charged or emptied; the timing strip on the right records the input, the output and the supply current.',
      },
      { type: 'text', md: '## Pull-up and pull-down networks: NAND and NOR' },
      {
        type: 'text',
        md:
          'Every static CMOS gate has the same plan: a [[Pull-up network|pull-up network]] (PUN) of PMOS transistors that connects the output to $V_{DD}$ when Y should be 1, and a [[Pull-down network|pull-down network]] (PDN) of NMOS transistors that connects it to ground when Y should be 0. For every input combination exactly one of the two networks conducts.\n\n' +
          'Each input drives one PMOS and one NMOS, and the two networks are **duals**: where the NMOS are in series, the PMOS are in parallel, and vice versa.\n\n' +
          '* **NAND:** the output must be pulled low only when A **and** B are 1 → two NMOS **in series**. It must be pulled high when A **or** B is 0 → two PMOS **in parallel**.\n' +
          '* **NOR:** pulled low when A **or** B is 1 → two NMOS **in parallel**. Pulled high only when both are 0 → two PMOS **in series**.\n\n' +
          'So a 2-input NAND or NOR needs just four transistors. Notice that the series NMOS chain behaves like the series-switch AND you met with lamps — but because it pulls the output *down*, the gate computes NOT-AND.',
      },
      {
        type: 'table',
        head: ['A', 'B', 'PMOS $P_A$ ∥ $P_B$', 'NMOS $N_A$ – $N_B$ (series)', 'Y = $\\overline{A\\,B}$'],
        rows: [
          ['0', '0', 'both on', 'both off', '1'],
          ['0', '1', '$P_A$ on', '$N_B$ on, $N_A$ off → open', '1'],
          ['1', '0', '$P_B$ on', '$N_A$ on, $N_B$ off → open', '1'],
          ['1', '1', 'both off', 'both on → path to ground', '0'],
        ],
        caption: 'CMOS NAND: the series pull-down conducts only when both inputs are 1.',
      },
      {
        type: 'sim',
        id: 'cmos-gate',
        params: { gate: 'NAND', auto: true, load: 1 },
        caption: 'The NAND gate. Switch to NOR to see the networks swap: series PMOS on top, parallel NMOS below. Click the input dots to set A and B yourself.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'How are the transistors of a 2-input CMOS **NOR** gate connected?',
          choices: [
            'PMOS in series, NMOS in parallel',
            'PMOS in parallel, NMOS in series',
            'PMOS and NMOS both in series',
            'PMOS and NMOS both in parallel',
          ],
          answer: 0,
          explain: 'NOR must pull down when **either** input is 1 (parallel NMOS) and pull up only when **both** are 0 (series PMOS).',
        },
      },
      {
        type: 'steps',
        title: 'Designing a complex CMOS gate, e.g. $Y = \\overline{A\\,(B + C)}$',
        items: [
          { title: 'Start from the pull-down', md: 'Write the condition for Y = 0 without the bar: $A\\,(B + C)$. AND becomes **series**, OR becomes **parallel**: NMOS A in series with (NMOS B parallel to NMOS C).' },
          { title: 'Form the dual for the pull-up', md: 'Swap series and parallel: PMOS A in **parallel** with (PMOS B in **series** with PMOS C).' },
          { title: 'Check one case', md: 'A = 1, B = 0, C = 1: the PDN path A–C conducts and the PUN is broken (PMOS A is off, PMOS C is off), so Y = 0 = $\\overline{1\\cdot(0 + 1)}$. ✓' },
          { title: 'Count', md: 'Six transistors in one stage. Built from separate gates — an OR (a NOR plus an inverter, 6 transistors) feeding a NAND (4) — it would take 10 transistors and two gate delays more. Such *complex gates* (AND-OR-INVERT and friends) are common inside chips.' },
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Why CMOS gates invert',
        md: 'An NMOS can only pull **down** when its input is **high**, and a PMOS can only pull **up** when its input is **low**. So in a single CMOS stage a rising input can only push the output down: every single-stage gate is inverting. AND and OR are therefore built as NAND or NOR followed by an inverter — which is why NAND and NOR are the cheapest and fastest gates.',
      },
      { type: 'text', md: '## Power: almost nothing while idle' },
      {
        type: 'text',
        md:
          'In a settled CMOS gate one network is always off, so there is **no DC path** from $V_{DD}$ to ground. Apart from tiny leakage currents, an idle gate draws no current at all — the property that made CMOS dominant.\n\n' +
          'Power is drawn when the output **switches**. Every output drives a load capacitance $C_L$: the wiring plus the gates of the transistors it feeds. Charging it from 0 to $V_{DD}$ takes the energy $C_L V_{DD}^2$ from the supply; half is stored in the capacitor and half is turned to heat in the PMOS. On the next falling edge the stored half is dumped as heat in the NMOS. So every full 0 → 1 → 0 cycle costs $C_L V_{DD}^2$.',
      },
      {
        type: 'formula',
        tex: 'P_{dyn} = \\alpha\\, C_L\\, V_{DD}^{2}\\, f',
        caption: 'Dynamic (switching) power of CMOS logic',
        where: [
          ['α', 'activity factor: the fraction of clock cycles in which the node makes a 0 → 1 → 0 cycle'],
          ['C_L', 'switched load capacitance, F'],
          ['V_{DD}', 'supply voltage, V'],
          ['f', 'clock frequency, Hz'],
        ],
      },
      {
        type: 'text',
        md:
          'Example: a chip whose switched capacitance adds up to 2 nF, running at 500 MHz from 1.0 V with α = 0.1, uses about $0.1 \\times 2\\text{ nF} \\times (1.0\\text{ V})^2 \\times 500\\text{ MHz} = 0.1$ W. The **square** on $V_{DD}$ is why supply voltages have fallen from 5 V to around 1 V over the decades: halving $V_{DD}$ cuts switching power to a quarter.',
      },
      {
        type: 'keys',
        title: 'The power example on the calculator',
        caption: 'Type each prefix with SHIFT and its letter: 2 n for 2 nF, 500 M for 500 MHz. The calculator answers 100 m, which is 100 mW = 0.1 W.',
        calc: { expr: '0.1*2e-9*1^2*500e6', unit: 'W' },
      },
      { type: 'text', md: '## Logic levels and noise margins' },
      {
        type: 'text',
        md:
          'A datasheet gives four voltages for a logic family:\n\n' +
          '* $V_{OH}$ — the lowest voltage a gate guarantees to produce for an output **1**; $V_{OL}$ — the highest voltage it produces for an output **0**.\n' +
          '* $V_{IH}$ — the lowest input voltage guaranteed to be read as **1**; $V_{IL}$ — the highest input voltage guaranteed to be read as **0**.\n\n' +
          'A healthy family has $V_{OH} > V_{IH}$ and $V_{OL} < V_{IL}$. The gap is the [[Noise margin|noise margin]]: how much noise can be added to a wire between two gates before the receiver might misread the bit.',
      },
      {
        type: 'figure',
        svg: marginSvg(),
        caption: 'A driving gate’s worst-case outputs (left) must land well inside the ranges the receiving gate accepts (right). The green arrows are the noise margins.',
      },
      {
        type: 'formula',
        tex: 'NM_H = V_{OH} - V_{IH} \\quad \\quad NM_L = V_{IL} - V_{OL}',
        caption: 'High-level and low-level noise margins',
      },
      {
        type: 'example',
        title: 'Noise margins of a 3.3 V family',
        problem: 'A family has $V_{OH} = 2.9$ V, $V_{OL} = 0.3$ V, $V_{IH} = 2.0$ V and $V_{IL} = 0.8$ V. Find both noise margins.',
        steps: [
          '$NM_H = V_{OH} - V_{IH} = 2.9 - 2.0 = 0.9$ V: a high output may drop by up to 0.9 V of noise and still be read as 1.',
          '$NM_L = V_{IL} - V_{OL} = 0.8 - 0.3 = 0.5$ V: a low output may rise by up to 0.5 V and still be read as 0.',
          'The family is only as safe as the smaller of the two: 0.5 V.',
        ],
        answer: '$NM_H = 0.9$ V, $NM_L = 0.5$ V',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 5 V CMOS family has $V_{IL} = 1.5$ V and $V_{OL} = 0.4$ V. What is its low-level noise margin?',
          answer: 1.1,
          unit: 'V',
          tolerance: 0.01,
          placeholder: 'e.g. 0.75',
          calc: '1.5-0.4',
          explain: '$NM_L = V_{IL} - V_{OL} = 1.5 - 0.4 = $ **1.1 V**.',
        },
      },
      { type: 'text', md: '## Propagation delay' },
      {
        type: 'text',
        md:
          'The output cannot jump instantly: the load capacitance has to be charged through the on-resistance of the PMOS network, or emptied through the NMOS network, like an RC circuit. The [[Propagation delay|propagation delay]] is the time from the input crossing 50 % of its swing to the output crossing 50 % of its swing. It is quoted separately for a rising output ($t_{PLH}$) and a falling output ($t_{PHL}$), and often as their average $t_p$.',
      },
      {
        type: 'formula',
        tex: 't_{p} \\approx 0.69\\, R_{on}\\, C_L',
        caption: 'RC estimate of a CMOS gate’s delay (time for an exponential to reach 50 %: RC·ln 2)',
        where: [
          ['R_{on}', 'resistance of the conducting pull-up or pull-down path, Ω'],
          ['C_L', 'load capacitance on the output, F'],
        ],
      },
      {
        type: 'text',
        md:
          'Example: $R_{on} = 2$ kΩ and $C_L = 50$ fF give $t_p \\approx 0.69 \\times 2\\text{ kΩ} \\times 50\\text{ fF} \\approx 69$ ps. Two consequences follow directly:\n\n' +
          '* **[[Fan-out]] costs time.** Every extra gate input on the output adds capacitance, so the delay grows with the number of loads. Try the *Load* slider in the simulation: $t_{PLH}$ and $t_{PHL}$ grow in proportion.\n' +
          '* **Series transistors are slower.** Two transistors in series have twice the resistance, so a NAND pulls down more slowly than an inverter unless its NMOS are made wider. Because PMOS are naturally weaker than NMOS, NAND gates (parallel PMOS) are usually preferred to NOR gates (series PMOS).\n\n' +
          'How these delays add up along a path through several gates, and how many inputs one output can drive, is the subject of the next lesson, [Propagation delay, fan-out and noise margins](#lesson-gate-timing).',
      },
      {
        type: 'keys',
        title: 'The delay example on the calculator',
        caption: 'Here the prefixes are k for 2 kΩ and f for 50 fF. The calculator answers 69 p, which is 69 ps.',
        calc: { expr: '0.69*2e3*50e-15', unit: 's' },
      },
      {
        type: 'sim',
        id: 'cmos-gate',
        params: { gate: 'NOR', auto: true, load: 4 },
        caption: 'A NOR gate driving a load of ×4. Compare the measured $t_{PLH}$ (two PMOS in series) with $t_{PHL}$, then change the load.',
      },
      {
        type: 'reveal',
        title: 'Dig deeper: the inverter’s transfer curve',
        md: 'If the input of a CMOS inverter is swept slowly from 0 to $V_{DD}$, the output stays near $V_{DD}$, then drops very steeply around $V_{DD}/2$ (where both transistors are briefly on) and settles near 0 V. That steep middle section is what restores weak signals: an input a little above or below the switching point comes out as a clean 0 or 1. It is also why a slowly changing input is bad news — while it lingers near the middle, current flows straight from $V_{DD}$ to ground through both transistors.',
      },
      { type: 'text', md: '## CMOS logic series on real chips' },
      {
        type: 'text',
        md:
          'The gates in this lesson are sold as families of chips with the same pin-outs as the old TTL parts. They differ in supply range, speed and drive (typical figures; see [TTL, ECL and the logic families](#lesson-ttl-logic) for the full comparison with bipolar logic):',
      },
      {
        type: 'table',
        caption: 'Common CMOS logic series (typical values at their usual supply).',
        head: ['Series', 'Supply', 'Delay per gate', 'Output drive', 'Input levels'],
        rows: [
          ['4000B (CD4xxx)', '3–18 V', '50–100 ns at 5 V', 'under 1 mA', 'CMOS: 30 % / 70 % of $V_{DD}$'],
          ['74HC', '2–6 V', 'about 9 ns', '4 mA', 'CMOS'],
          ['74HCT', '4.5–5.5 V', 'about 12 ns', '4 mA', 'TTL: 0.8 V / 2.0 V'],
          ['74AC / 74ACT', '2–6 V / 4.5–5.5 V', 'about 5 ns', '24 mA', 'CMOS / TTL'],
          ['74LVC', '1.65–3.6 V', 'about 4 ns at 3.3 V', '24 mA', 'TTL-like; inputs tolerate 5 V'],
          ['74AUP, 74AUC and similar', 'down to 0.8 V', 'a few ns at 1.8 V', 'a few mA', 'scaled to $V_{DD}$'],
        ],
      },
      {
        type: 'text',
        md:
          'The **T** versions (HCT, ACT) exist to accept TTL output levels on a 5 V board. The low-voltage series follow the falling supply voltages of processors and memories — and bring the interfacing problems of [Gate outputs and interfacing](#lesson-gate-outputs-interfacing).\n\n' +
          '**Handling and using CMOS chips** comes down to a few rules:\n\n' +
          '* **Static.** A gate oxide is only nanometers thick. The input protection diodes help, but a spark from your hand can still destroy an input: keep chips in conductive foam, ground yourself with a wrist strap, and avoid touching the pins ([[Electrostatic discharge|ESD]]).\n' +
          '* **No open inputs.** A floating input drifts to mid-supply, where both transistors conduct — the transfer-curve problem above. Tie every unused input, including those of unused gates, to $V_{DD}$ or ground.\n' +
          '* **Stay inside the rails.** Never drive an input more than about 0.5 V above $V_{DD}$ or below ground, and never apply signals to an unpowered chip. Current through the protection diodes can trigger **[[Latch-up|latch-up]]**, a parasitic thyristor that shorts the supply until power is removed; if an input can be overdriven, a series resistor must keep its current well inside the data sheet’s input clamp current.\n' +
          '* **Fast edges.** HC inputs need rise and fall times of a few hundred nanoseconds or less; slower signals belong on a Schmitt-trigger input.\n' +
          '* **Decouple** every chip with a 100 nF capacitor at its supply pins: the switching current pulses are large even though the average current is tiny.',
      },
      {
        type: 'keypoints',
        items: [
          'An NMOS conducts when its gate is 1 and passes a strong 0; a PMOS conducts when its gate is 0 and passes a strong 1.',
          'A CMOS gate = PMOS pull-up network + NMOS pull-down network; for every input combination exactly one of them conducts.',
          'The networks are duals: NAND = series NMOS + parallel PMOS; NOR = parallel NMOS + series PMOS. A $k$-input NAND/NOR uses $2k$ transistors.',
          'A single CMOS stage always inverts; AND/OR need an extra inverter.',
          'Idle CMOS draws (almost) no current; switching power is $P = \\alpha C_L V_{DD}^2 f$.',
          'Noise margins: $NM_H = V_{OH} - V_{IH}$, $NM_L = V_{IL} - V_{OL}$.',
          'Propagation delay is measured between 50 % points and grows with on-resistance and load capacitance (fan-out): $t_p \\approx 0.69 R_{on} C_L$.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'The input of a CMOS inverter is 1. Which statement is correct?',
        choices: [
          'The NMOS is on and the PMOS is off, so Y = 0',
          'The PMOS is on and the NMOS is off, so Y = 0',
          'Both transistors are on, so Y is undefined',
          'The NMOS is on and the PMOS is off, so Y = 1',
        ],
        answer: 0,
        explain: 'An NMOS turns on with a high gate and connects the output to ground; the PMOS, which needs a low gate, is off. Y = 0.',
      },
      {
        type: 'tf',
        q: 'A static CMOS gate draws a steady current from $V_{DD}$ to ground whenever its output is 0.',
        answer: false,
        explain: 'When the output is 0 the pull-up network is off, so there is no path from $V_{DD}$. Current flows only while the output is switching (to charge or discharge $C_L$), plus tiny leakage.',
      },
      {
        type: 'text',
        q: 'Which type of transistor is used in the **pull-up** network of a CMOS gate?',
        answer: ['PMOS', 'pMOS', 'P-MOS', 'p-channel', 'p-channel MOSFET', 'PMOS transistor', 'PMOS transistors', 'P-channel'],
        explain: 'PMOS transistors conduct when their gate is 0 and pass a strong 1, so they connect the output to $V_{DD}$. NMOS form the pull-down network.',
      },
      {
        type: 'match',
        q: 'Match each item with its role.',
        pairs: [
          ['NMOS', 'Conducts when its gate is 1'],
          ['PMOS', 'Conducts when its gate is 0'],
          ['Pull-up network', 'Connects the output to the supply'],
          ['Pull-down network', 'Connects the output to ground'],
        ],
        explain: 'Each input drives one transistor of each type; the PMOS pull-up and NMOS pull-down networks are duals of each other.',
      },
      {
        type: 'numeric',
        q: 'A logic family has $V_{OH} = 4.4$ V and $V_{IH} = 3.5$ V. What is its high-level noise margin?',
        answer: 0.9,
        unit: 'V',
        tolerance: 0.01,
        placeholder: 'e.g. 0.75',
        calc: '4.4-3.5',
        explain: '$NM_H = V_{OH} - V_{IH} = 4.4 - 3.5 = $ **0.9 V**.',
      },
      {
        type: 'multi',
        q: 'Which changes **reduce** the dynamic power of a CMOS circuit? Select all that apply.',
        choices: ['Lowering the supply voltage', 'Lowering the clock frequency', 'Reducing the switched capacitance', 'Raising the supply voltage to switch faster'],
        answer: [0, 1, 2],
        explain: '$P = \\alpha C V_{DD}^2 f$: lower V, f or C all help — the voltage most of all, because it is squared. Raising $V_{DD}$ increases power.',
      },
      {
        type: 'order',
        q: 'The input of a CMOS inverter switches from 0 to 1. Put the events in order.',
        items: [
          'The NMOS turns on and the PMOS turns off',
          'The load capacitance discharges through the NMOS',
          'The output falls through 50 % of $V_{DD}$',
          'The output settles at 0 V and the current stops',
        ],
        explain: 'The transistors switch first; the capacitor then empties through the NMOS with an RC-shaped curve. The propagation delay ends at the 50 % crossing; once the capacitor is empty no more current flows.',
      },
      {
        type: 'numeric',
        q: 'A gate’s pull-up path has $R_{on} = 4$ kΩ and drives $C_L = 25$ fF. Estimate its propagation delay $t_{PLH}$ with $t_p \\approx 0.69\\,R_{on}C_L$.',
        answer: 6.9e-11,
        unit: 's',
        tolerance: 0.03,
        placeholder: 'e.g. 120p',
        calc: '0.69*4e3*25e-15',
        explain: '$0.69 \\times 4\\text{ kΩ} \\times 25\\text{ fF} = 0.69 \\times 100\\text{ ps} \\approx$ **69 ps**.',
      },
      { type: 'gen', exercise: 'cmos-noise-margin' },
      { type: 'gen', exercise: 'cmos-transistor-count' },
      {
        type: 'mcq',
        q: 'Spare inputs of a 74HC00 on a finished board are left unconnected. What is the most likely result?',
        choices: [
          'The inputs drift to an undefined voltage, both transistors partly conduct, and the chip draws extra current and may oscillate',
          'Nothing: unconnected CMOS inputs act as a firm HIGH',
          'Nothing: unconnected CMOS inputs act as a firm LOW',
          'The outputs of those gates go into the high-impedance state',
        ],
        answer: 0,
        explain: 'A CMOS input has no DC path to define its voltage. It floats wherever leakage and coupling take it — often near mid-supply, where the PMOS and NMOS are both on. Tie unused inputs to $V_{DD}$ or ground.',
      },
    ],
  });
})();
