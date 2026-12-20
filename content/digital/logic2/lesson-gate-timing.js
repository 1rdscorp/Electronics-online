/* Digital → Implementation technology — lesson: Propagation delay, fan-out and noise margins */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.logic2Kit.svg;

  /* Input and output of an inverter with t_PHL, t_PLH and the rise time marked. kx squeezes time for narrow screens. */
  function delayFig(nar) {
    const kx = nar ? 0.64 : 1;
    const W = Math.round(560 * kx) + (nar ? 20 : 0);
    const H = 236;
    const X = (x) => Math.round((x * kx + (nar ? 12 : 0)) * 10) / 10;
    let s = S.open(W, H, 'Input and output waveforms of an inverter with the high-to-low and low-to-high propagation delays measured between the 50 percent points, and the rise time measured between 10 and 90 percent');
    const inHi = 36;
    const inLo = 78;
    const oHi = 124;
    const oLo = 176;
    // input: rises at 90..96, falls at 330..336
    s += S.poly([[X(70), inLo], [X(90), inLo], [X(96), inHi], [X(330), inHi], [X(336), inLo], [X(540), inLo]], { color: 'var(--c-accent)', width: 2.2 });
    // output: RC-shaped fall from 108, rise from 345
    const pts = [[X(70), oHi], [X(108), oHi]];
    for (let x = 108; x <= 300; x += 4) pts.push([X(x), oHi + (oLo - oHi) * (1 - Math.exp(-(x - 108) / 28))]);
    pts.push([X(345), oLo]);
    for (let x = 345; x <= 540; x += 4) pts.push([X(x), oLo - (oLo - oHi) * (1 - Math.exp(-(x - 345) / 40))]);
    s += S.poly(pts, { color: 'var(--c-ink)', width: 2.2 });
    s += S.text(X(64), (inHi + inLo) / 2 + 4, nar ? 'in' : 'input A', { anchor: 'end', size: 12, weight: 700, color: 'var(--c-accent)' });
    s += S.text(X(64), (oHi + oLo) / 2 + 4, nar ? 'out' : 'output Y', { anchor: 'end', size: 12, weight: 700 });
    // 50 % lines
    const in50 = (inHi + inLo) / 2;
    const o50 = (oHi + oLo) / 2;
    s += S.line(X(76), in50, X(540), in50, { color: 'var(--c-muted)', width: 1, dash: '3 4' });
    s += S.line(X(76), o50, X(540), o50, { color: 'var(--c-muted)', width: 1, dash: '3 4' });
    s += S.text(X(540), in50 - 5, '50 %', { size: 10, color: 'var(--c-muted)', anchor: 'end' });
    s += S.text(X(540), o50 - 5, '50 %', { size: 10, color: 'var(--c-muted)', anchor: 'end' });
    // crossings
    const tIn1 = 93;
    const tOut1 = 108 + 28 * Math.LN2;
    const tIn2 = 333;
    const tOut2 = 345 + 40 * Math.LN2;
    [[tIn1, tOut1, 't<tspan dy="3" style="font-size:9px">PHL</tspan>'], [tIn2, tOut2, 't<tspan dy="3" style="font-size:9px">PLH</tspan>']].forEach(([a, b, lab]) => {
      s += S.line(X(a), in50, X(a), o50 + 30, { color: 'var(--c-warn)', width: 1.2, dash: '3 3' });
      s += S.line(X(b), o50 - 6, X(b), o50 + 30, { color: 'var(--c-warn)', width: 1.2, dash: '3 3' });
      s += S.arrow(X(a), o50 + 26, X(b), o50 + 26, { color: 'var(--c-warn)', width: 1.6, both: true, head: 6 });
      s += S.text((X(a) + X(b)) / 2, o50 + 44, lab, { anchor: 'middle', size: 12.5, weight: 700, color: 'var(--c-warn)' });
    });
    // rise time 10 % → 90 %
    const y10 = oLo - 0.1 * (oLo - oHi);
    const y90 = oLo - 0.9 * (oLo - oHi);
    const t10 = 345 + 40 * Math.log(1 / 0.9);
    const t90 = 345 + 40 * Math.log(10);
    s += S.line(X(t10 - 6), y10, X(t90 + 34), y10, { color: 'var(--c-good)', width: 1, dash: '2 3' });
    s += S.line(X(t10 - 6), y90, X(t90 + 34), y90, { color: 'var(--c-good)', width: 1, dash: '2 3' });
    // labels sit just below their lines, right of the curve, where the trace never goes
    s += S.text(X(t90) + 4, y90 + 13, '90 %', { size: 10, color: 'var(--c-good)' });
    s += S.text(X(t90) + 4, y10 + 13, '10 %', { size: 10, color: 'var(--c-good)' });
    s += S.line(X(t10), y10, X(t10), 214, { color: 'var(--c-good)', width: 1, dash: '2 3' });
    s += S.line(X(t90), y90, X(t90), 214, { color: 'var(--c-good)', width: 1, dash: '2 3' });
    s += S.arrow(X(t10), 210, X(t90), 210, { color: 'var(--c-good)', width: 1.6, both: true, head: 6 });
    s += S.text((X(t10) + X(t90)) / 2, 228, 'rise time t<tspan dy="3" style="font-size:9px">r</tspan>', { anchor: 'middle', size: 12, weight: 700, color: 'var(--c-good)' });
    return s + S.close();
  }

  /* A small network with gate delays; the critical path is highlighted. */
  function pathFig() {
    const W = 440;
    const H = 214;
    const hot = 'var(--c-bad)';
    let s = S.open(W, H, 'A four-gate circuit: A and B into a NAND, C and D into an XOR, both into a NOR, which feeds a NAND together with E. The path from C or D through the XOR, NOR and NAND is the critical path.');
    const g1 = S.gate('nand', 74, 52, 38, 34, { label: '' });
    const g2 = S.gate('xor', 74, 128, 40, 34, { color: hot });
    const g3 = S.gate('nor', 194, 90, 42, 38, { color: hot });
    const g4 = S.gate('nand', 312, 114, 38, 36, { color: hot });
    const inp = (name, pin, col) => {
      s += S.line(26, pin[1], pin[0], pin[1], { color: col || 'var(--c-ink)', width: col ? 2.4 : 1.6 });
      s += S.text(20, pin[1] + 4, name, { anchor: 'end', size: 12.5, weight: 700, color: col || 'var(--c-ink)' });
    };
    inp('A', g1.ins[0]);
    inp('B', g1.ins[1]);
    inp('C', g2.ins[0], hot);
    inp('D', g2.ins[1], hot);
    const wire = (a, b, col) => {
      const xm = (a[0] + b[0]) / 2;
      s += S.poly([a, [xm, a[1]], [xm, b[1]], b], { color: col || 'var(--c-ink)', width: col ? 2.4 : 1.6 });
    };
    wire(g1.out, g3.ins[0]);
    wire(g2.out, g3.ins[1], hot);
    wire(g3.out, g4.ins[0], hot);
    const ey = g4.ins[1][1];
    s += S.poly([[26, 178], [280, 178], [280, ey], g4.ins[1]]);
    s += S.text(20, 182, 'E', { anchor: 'end', size: 12.5, weight: 700 });
    s += g1.svg + g2.svg + g3.svg + g4.svg;
    s += S.line(g4.out[0], g4.out[1], 400, g4.out[1], { color: hot, width: 2.4 });
    s += S.text(406, g4.out[1] + 4, 'F', { size: 13, weight: 700, color: hot });
    const tag = (x, y, t, col) => (s += S.text(x, y, t, { anchor: 'middle', size: 11, weight: 700, color: col || 'var(--c-muted)', mono: true }));
    tag(94, 26, 'G1 1.2 ns');
    tag(94, 166, 'G2 2.1 ns', hot);
    tag(214, 60, 'G3 1.6 ns', hot);
    tag(332, 86, 'G4 1.0 ns', hot);
    return s + S.close();
  }

  EL.lesson({
    id: 'gate-timing',
    subcategory: 'logic-families',
    title: 'Propagation delay, fan-out and noise margins',
    summary: 'Real gates are not instant: how propagation delay and rise time are measured, how delays add up along the critical path and cause glitches, why fan-out slows a gate down, how to check that two logic families can talk to each other, and where the power goes.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Read $t_{PHL}$, $t_{PLH}$, rise time and fall time from waveforms and find the critical path delay of a gate network',
      'Explain how unequal path delays produce glitches (hazards) and remove a static hazard with a consensus term',
      'Explain why fan-out and load capacitance increase delay, and work out DC fan-out from data-sheet currents',
      'Calculate the noise margins between two logic families and decide whether they can be connected safely',
      'Estimate static and dynamic power and compare logic families with the power–delay product',
    ],
    references: [
      { book: 'brown', where: 'Appendix B, sections B.8.3 Voltage Levels in Logic Gates, B.8.4 Noise Margin, B.8.5 Dynamic Operation of Logic Gates, B.8.6 Power Dissipation in Logic Gates and B.8.9 Fan-in and Fan-out in Logic Gates' },
      { book: 'brown', where: 'Chapter 9, section 9.6 Hazards (static and dynamic hazards)' },
      { book: 'mano', where: 'Chapter 2, section 2-7 Gate Propagation Delay; Chapter 5, section 5-1 The Design Space (technology parameters: fan-in, fan-out, noise margin, propagation delay, power)' },
      { book: 'hwang', where: 'Chapter 3, section 3.5 Timing Hazards and Glitches' },
      { book: 'merrick', where: 'Chapter 11, Getting Data in and Out with I/O and SerDes (electrical characteristics of I/O pins)' },
      { book: 'kleitz', where: 'Chapter 9, section 9-7 Comparing Logic Families' },
      { book: 'sarkar', where: 'Chapter 5, section 5.2 Logic Parameters (5.2.4 Speed Power Product)' },
      { book: 'maini', where: 'Chapter 5, section 5.9 Comparison of Different Logic Families' },
    ],
    tags: ['propagation delay', 'rise time', 'fall time', 'critical path', 'glitch', 'hazard', 'fan-out', 'load capacitance', 'noise margin', 'TTL', 'CMOS levels', 'level shifting', 'dynamic power', 'power-delay product'],
    blocks: [
      {
        type: 'text',
        md:
          'Think of a row of dominoes. Each one falls only after the previous one has hit it, so the last domino falls noticeably later than the first. A logic gate behaves the same way: its transistors have to charge or discharge the capacitance of the wires and inputs connected to its output, and that takes time — typically a fraction of a nanosecond inside a chip and several nanoseconds for a logic IC on a circuit board.\n\n' +
          'One gate delay is tiny, but a signal may pass through ten or twenty gates before it is used, and a 500 MHz clock leaves only 2 ns for the whole trip. In [Transistor switches and CMOS gates](#lesson-cmos-logic) you met the delay of a single gate. Here you will see how delays **add up**, what happens when two paths **race**, why **loading** a gate slows it down, and how to make sure two chips from **different logic families** understand each other.',
      },
      { type: 'text', md: '## Measuring a delay' },
      {
        type: 'text',
        md:
          'Data sheets measure delays between the **50 % points** of the edges: from the moment the input crosses half the supply voltage to the moment the output does. Because rising and falling outputs are produced by different transistors, there are two numbers:\n\n' +
          '* $t_{PHL}$ — the output goes from **H**igh to **L**ow,\n' +
          '* $t_{PLH}$ — the output goes from **L**ow to **H**igh.\n\n' +
          'The steepness of an edge is given separately by the **[[Rise time|rise time]]** $t_r$ (10 % to 90 % of the swing) and the **[[Fall time|fall time]]** $t_f$ (90 % to 10 %). Slow edges matter because a receiving input spends longer in its undefined region, where noise can make it switch more than once.',
      },
      {
        type: 'figure',
        svg: delayFig(false),
        svgNarrow: delayFig(true),
        caption: 'An inverter. Both delays are measured between 50 % points; here $t_{PLH}$ is longer than $t_{PHL}$ because the pull-up transistor is weaker. The rise time is measured between 10 % and 90 % of the output swing.',
      },
      {
        type: 'formula',
        tex: R`t_{pd} = \frac{t_{PLH} + t_{PHL}}{2}`,
        caption: 'The propagation delay of a gate is often quoted as the average of its two delays',
        where: [
          ['t_{PLH}', 'delay of a rising output edge (50 % → 50 %)'],
          ['t_{PHL}', 'delay of a falling output edge (50 % → 50 %)'],
          ['t_{pd}', 'average [[Propagation delay|propagation delay]]; for worst-case design use the larger of the two'],
        ],
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Reading a data sheet',
        md: 'Delay tables list *typical* and *maximum* values for a stated supply voltage, temperature range and load (for example $C_L$ = 50 pF). Design with the **maximum** values: the typical figure is what most chips achieve at room temperature, not what every chip guarantees on a hot day with a low supply.',
      },
      {
        type: 'sim',
        id: 'propagation-delay',
        params: { scene: 'chain', n: 2, fanout: 1 },
        caption: 'A chain of inverters driven by a square wave. The scope triggers on the edge of A and measures the delay to the output Y at the 50 % points. Add gates and watch the delay grow in steps of one gate delay; raise the fan-out and watch every edge slow down.',
      },
      { type: 'text', md: '## Delays add up: the critical path' },
      {
        type: 'text',
        md:
          'A signal traveling through several gates collects all their delays. Through a chain of $n$ identical gates the output follows the input about $n \\cdot t_{pd}$ later (for inverters the rising and falling delays alternate along the chain, so a rising input edge and a falling one take slightly different times).\n\n' +
          'A real network has many paths from its inputs to its outputs. The outputs are only valid after the **slowest** of them has settled. That slowest path is the **[[Critical path|critical path]]**. To find it, add up the gate delays along every input-to-output path and take the largest sum. Making the circuit faster means shortening *that* path — speeding up any other path changes nothing.',
      },
      {
        type: 'figure',
        svg: pathFig(),
        caption: 'Each gate is labeled with its worst-case delay. The red path, from C or D through G2, G3 and G4, is the critical path.',
      },
      {
        type: 'example',
        title: 'Finding the critical path',
        problem: 'For the circuit in the figure, find the delay from each input to F, the critical path, and the highest rate at which new inputs could be applied if each result must settle before the next input change.',
        steps: [
          'A or B → G1 → G3 → G4: 1.2 + 1.6 + 1.0 = 3.8 ns.',
          'C or D → G2 → G3 → G4: 2.1 + 1.6 + 1.0 = **4.7 ns**.',
          'E → G4: 1.0 ns.',
          'The largest sum, 4.7 ns, belongs to the path through the XOR gate G2: that is the critical path.',
          'New inputs at most every 4.7 ns: $f_{max} = 1 / 4.7\\text{ ns} \\approx 213\\text{ MHz}$. (In a clocked system the flip-flop delays and setup time are added to this — see [Setup, hold and metastability](#lesson-sequential-timing).)',
        ],
        answer: 'Critical path C/D → G2 → G3 → G4 = 4.7 ns; about 213 MHz.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'Each inverter in a chain has $t_{PHL} = 1.2\\text{ ns}$ and $t_{PLH} = 1.8\\text{ ns}$. Using the average delay, how long does a signal take to pass through **5** inverters?',
          answer: 7.5,
          unit: 'ns',
          tolerance: 0.01,
          calc: '5*(1.8+1.2)/2',
          explain: '$t_{pd} = (1.8 + 1.2) / 2 = 1.5\\text{ ns}$, and five gates take $5 \\times 1.5 = $ **7.5 ns**.',
        },
      },
      { type: 'text', md: '## When paths race: glitches and hazards' },
      {
        type: 'text',
        md:
          'Unequal path delays cause another problem. Take the 2-to-1 [[Multiplexer|multiplexer]] $Y = \\overline{S}A + SB$ with $A = B = 1$. Whatever $S$ is, $Y$ should be 1. But when $S$ falls from 1 to 0, the term $SB$ turns off at once while $\\overline{S}A$ turns on only after the inverter has produced $\\overline{S}$. For one inverter delay **both** AND gates output 0 and $Y$ dips to 0: a **glitch**. A circuit that can produce such a glitch has a **[[Hazard|static hazard]]** (here a static-1 hazard: the output should stay at 1).\n\n' +
          'The cure comes from the [[Karnaugh map]]. The two product terms are adjacent groups that touch without overlapping; the glitch happens exactly when the input moves from one group to the other. Adding the **consensus term** $AB$ — a redundant group that covers the boundary — holds $Y$ at 1 during the change: $Y = \\overline{S}A + SB + AB$.',
      },
      {
        type: 'sim',
        id: 'propagation-delay',
        params: { scene: 'glitch' },
        caption: 'The multiplexer Y = S̄A + SB with A = B = 1, shown as a logic-analyzer trace. Each time S falls, the late inverted S leaves both AND gates off for a moment and Y glitches. Make the inverter slower to widen the glitch, then switch on the consensus gate A·B.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Do glitches matter?',
        md: 'In a synchronous design, combinational outputs are only sampled by [[Flip-flop|flip-flops]] at the clock edge, after everything has settled, so glitches on data paths are harmless. They are dangerous wherever a signal acts **immediately**: on clock inputs, asynchronous resets, latch enables, or chip-select lines of memories. They also waste power, because every glitch charges and discharges capacitance for nothing.',
      },
      { type: 'text', md: '## Fan-out: every input is a load' },
      {
        type: 'text',
        md:
          'Each input a gate drives is a small capacitor — a few femtofarads inside a chip, a few picofarads for a logic IC including its pin and board trace. The output transistors charge this **load capacitance** through their on-resistance, so the delay grows roughly in proportion to it. Connect a gate to four inputs instead of one, and its edges become several times slower. That is why **[[Fan-out|fan-out]]** — the number of inputs an output drives — appears in every timing calculation.',
      },
      {
        type: 'formula',
        tex: R`t_{p} \approx 0.69\,R_{on}\,C_{L}, \qquad C_{L} = C_{out} + F \cdot C_{in} + C_{wire}`,
        caption: 'Delay of a gate output charging its load (RC model)',
        where: [
          ['R_{on}', 'on-resistance of the conducting output transistor(s)'],
          ['C_{out}', 'capacitance of the gate’s own output'],
          ['F', 'fan-out: number of inputs driven'],
          ['C_{in}', 'capacitance of one input'],
          ['C_{wire}', 'capacitance of the connecting wire'],
        ],
      },
      {
        type: 'example',
        title: 'Fan-out of 1 and of 4',
        problem: 'A gate has $R_{on} = 2\\text{ kΩ}$ for its pull-up, $C_{out} = 0.3\\text{ pF}$, and each driven input adds $C_{in} = 0.5\\text{ pF}$ (ignore the wires). Estimate $t_{PLH}$ for fan-outs of 1 and 4.',
        steps: [
          'F = 1: $C_L = 0.3 + 0.5 = 0.8\\text{ pF}$, $t_{PLH} \\approx 0.69 \\times 2\\text{ kΩ} \\times 0.8\\text{ pF} = 1.1\\text{ ns}$.',
          'F = 4: $C_L = 0.3 + 4 \\times 0.5 = 2.3\\text{ pF}$, $t_{PLH} \\approx 0.69 \\times 2\\text{ kΩ} \\times 2.3\\text{ pF} = 3.2\\text{ ns}$.',
          'Four loads make this gate almost three times slower — and every gate in a path with high fan-out adds its slowdown.',
        ],
        answer: 'About 1.1 ns at fan-out 1 and 3.2 ns at fan-out 4.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'The same gate ($R_{on} = 2\\text{ kΩ}$, $C_{out} = 0.3\\text{ pF}$, $C_{in} = 0.5\\text{ pF}$ per input) now drives **8** inputs. Estimate $t_{PLH}$.',
          answer: 5.93,
          unit: 'ns',
          tolerance: 0.02,
          calc: [{ expr: '0.3e-12+8*0.5e-12', label: '$C_L = C_{out} + F \\cdot C_{in}$', unit: 'F' }, { expr: '0.69*2e3*Ans', label: '$t_{PLH} \\approx 0.69\\,R_{on}\\,C_L$' }],
          explain: '$C_L = 0.3 + 8 \\times 0.5 = 4.3\\text{ pF}$, so $t_{PLH} \\approx 0.69 \\times 2\\text{ kΩ} \\times 4.3\\text{ pF} = $ **5.9 ns**. Doubling the fan-out from 4 to 8 does not double the delay (3.2 ns → 5.9 ns), because the gate’s own 0.3 pF is there whatever it drives.',
        },
      },
      {
        type: 'text',
        md:
          'For bipolar **[[TTL]]** chips there is also a hard **DC limit**: every TTL input draws a real current — it sources about 1.6 mA (standard TTL) when held low and takes a small current when high. An output can only sink or source so much before its levels leave the guaranteed range, so the DC fan-out is the smaller of two ratios:',
      },
      {
        type: 'formula',
        tex: R`F_{max} = \min(I_{OL} / I_{IL},\; I_{OH} / I_{IH})`,
        caption: 'DC fan-out from data-sheet currents (use magnitudes)',
        where: [
          ['I_{OL}, I_{OH}', 'current the output can sink when low / source when high while still meeting $V_{OL}$ / $V_{OH}$'],
          ['I_{IL}, I_{IH}', 'current one input draws when low / high'],
        ],
      },
      {
        type: 'text',
        md: 'With standard TTL figures, $I_{OL} = 16\\text{ mA}$ and $I_{IL} = 1.6\\text{ mA}$ give 10 loads, and $I_{OH} = 0.4\\text{ mA}$ with $I_{IH} = 40\\text{ µA}$ also gives 10: a fan-out of **10**. CMOS inputs draw almost no DC current (well under 1 µA), so their DC fan-out runs into the thousands; for CMOS the real limit is the speed lost to capacitance. Large fan-outs such as clock or reset nets are therefore driven through **buffer trees**: one gate drives a few buffers, each of which drives a few more.',
      },
      { type: 'text', md: '## Noise margins between logic families' },
      {
        type: 'text',
        md:
          'A **[[Logic family|logic family]]** is a set of chips made with the same technology and the same supply voltage, [[Logic level|logic levels]], speed and drive strength. Within one family the [[Noise margin|noise margins]] are positive by design. Problems start when you connect **different** families — a 5 V sensor board to a 3.3 V microcontroller, an old TTL chip to a modern CMOS one. Then you have to compare the driver’s guaranteed output levels with the receiver’s input thresholds yourself:\n\n' +
          '$$NM_H = V_{OH(driver)} - V_{IH(receiver)}, \\qquad NM_L = V_{IL(receiver)} - V_{OL(driver)}$$\n\n' +
          'Both margins must be positive — and large enough for the noise on your wiring.',
      },
      {
        type: 'table',
        caption: 'Typical worst-case levels of common families (rounded; always check the data sheet of the actual part). The 74HC row holds the data-sheet figures for 4.5 V, the low end of its 5 V supply range; its input thresholds are 70 % and 30 % of the supply. The CMOS output levels are for a light load (other CMOS inputs, which draw almost no current); with the full 4 mA rated load a 74HC output only guarantees about 3.84 V and 0.33 V.',
        head: ['Family', 'Supply', '$V_{OH}$ min', '$V_{OL}$ max', '$V_{IH}$ min', '$V_{IL}$ max'],
        rows: [
          ['TTL (74xx)', '5 V', '2.4 V', '0.4 V', '2.0 V', '0.8 V'],
          ['CMOS 74HC', '5 V', '4.4 V', '0.1 V', '3.15 V', '1.35 V'],
          ['CMOS 74HCT (TTL inputs)', '5 V', '4.4 V', '0.1 V', '2.0 V', '0.8 V'],
          ['LVCMOS', '3.3 V', '2.9 V', '0.4 V', '2.0 V', '0.8 V'],
          ['LVCMOS', '1.8 V', '1.35 V', '0.45 V', '1.17 V', '0.63 V'],
        ],
      },
      {
        type: 'example',
        title: 'Can a TTL output drive a 74HC input?',
        problem: 'Use the table to find both noise margins when a TTL output drives a 74HC input, and when it drives a 74HCT input instead.',
        steps: [
          'TTL → 74HC: $NM_H = 2.4 - 3.15 = -0.75\\text{ V}$ — **negative**. A guaranteed TTL high may sit inside the HC input’s undefined region; $NM_L = 1.35 - 0.4 = 0.95\\text{ V}$ is fine, but one bad margin is enough to fail.',
          'TTL → 74HCT: $NM_H = 2.4 - 2.0 = 0.4\\text{ V}$ and $NM_L = 0.8 - 0.4 = 0.4\\text{ V}$ — both positive.',
          'That is exactly what the HCT family is for: CMOS chips with TTL-compatible input thresholds. The same trick lets a 3.3 V output drive a 5 V HCT input ($NM_H = 2.9 - 2.0 = 0.9\\text{ V}$).',
        ],
        answer: 'TTL → HC fails (NM_H = −0.75 V); TTL → HCT works with 0.4 V margins.',
      },
      {
        type: 'sim',
        id: 'noise-margin',
        params: { driver: 'ttl', receiver: 'hc', noise: 0.25 },
        caption: 'Choose a driving and a receiving family. The ladders show the guaranteed output levels next to the input thresholds; the trace on the right is a bit stream at worst-case levels plus noise, read in the middle of each bit. Errors appear when a margin is negative or when the noise exceeds the smaller margin.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Higher voltage into a lower-voltage input',
        md: 'The opposite direction can be destructive. A 5 V CMOS output swings almost to 5 V, but a 3.3 V input is usually rated for at most its supply plus about 0.3–0.5 V. Above that, current flows through the input protection diode into the 3.3 V supply; it can damage the input or even lift the whole 3.3 V rail. Use a **[[Level shifter|level shifter]]**, a resistor divider (for slow signals), or a part whose data sheet explicitly says its inputs are 5 V tolerant.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A 1.8 V LVCMOS output is wired straight to a 3.3 V LVCMOS input. With the levels in the table, what goes wrong?',
          choices: [
            '$NM_H$ is negative: the guaranteed high of 1.35 V is below the 2.0 V the input needs',
            '$NM_L$ is negative: the guaranteed low of 0.45 V is too high for the input',
            'The 1.8 V output overstresses the 3.3 V input',
            'Nothing: both noise margins are positive',
          ],
          answer: 0,
          explain: '$NM_H = 1.35 - 2.0 = -0.65\\text{ V}$: a high may never be recognized. $NM_L = 0.8 - 0.45 = 0.35\\text{ V}$ is fine, and 1.8 V cannot overstress a 3.3 V input. So a low-voltage output into a higher-voltage input fails on the **high** level, while the opposite direction risks over-voltage; both need a level shifter.',
        },
      },
      { type: 'text', md: '## Where the power goes' },
      {
        type: 'text',
        md:
          'Logic draws power in two ways. **[[Static power]]** flows even when nothing switches: the bias currents of TTL transistors, and in CMOS the small [[Leakage current|leakage]] through transistors that are “off” — tiny per transistor, but significant in chips with billions of them. **[[Dynamic power]]** is spent every time a node switches, charging its capacitance from the supply and then dumping that charge to ground. As you saw in the CMOS lesson it depends on the switched capacitance, the square of the supply voltage and the clock frequency:',
      },
      {
        type: 'formula',
        tex: R`P_{dyn} = \alpha\,C\,V_{DD}^{2}\,f`,
        caption: 'Dynamic power of a CMOS circuit',
        where: [
          ['\\alpha', 'activity factor: fraction of the capacitance that switches per clock cycle'],
          ['C', 'total switched capacitance'],
          ['V_{DD}', 'supply voltage'],
          ['f', 'clock frequency'],
        ],
      },
      {
        type: 'example',
        title: 'Lowering the supply voltage',
        problem: 'A logic block switches $C = 400\\text{ pF}$ in total with activity $\\alpha = 0.15$ at $f = 100\\text{ MHz}$. Find its dynamic power at $V_{DD} = 3.3\\text{ V}$ and at $1.2\\text{ V}$.',
        steps: [
          'At 3.3 V: $P = 0.15 \\times 400\\text{ pF} \\times (3.3\\text{ V})^2 \\times 100\\text{ MHz} = 65.3\\text{ mW}$.',
          'At 1.2 V: $P = 0.15 \\times 400\\text{ pF} \\times (1.2\\text{ V})^2 \\times 100\\text{ MHz} = 8.6\\text{ mW}$.',
          'The ratio is $(3.3 / 1.2)^2 \\approx 7.6$: lowering the supply is the most effective way to save power — which is why chip core voltages have fallen from 5 V to around 1 V.',
        ],
        answer: '65 mW at 3.3 V, 8.6 mW at 1.2 V.',
      },
      {
        type: 'text',
        md: 'Speed and power pull against each other: a gate can switch faster if it uses bigger transistors and more current. To compare logic families fairly, multiply the two. The **[[Power-delay product|power–delay product]]** is roughly the energy used for one switching event — the smaller, the better.',
      },
      {
        type: 'formula',
        tex: R`PDP = P_{avg} \cdot t_{pd}`,
        caption: 'Power–delay product (an energy, in joules)',
        where: [
          ['P_{avg}', 'average power of one gate'],
          ['t_{pd}', 'propagation delay of the gate'],
        ],
      },
      {
        type: 'text',
        md: 'A classic 5 V TTL gate used about 10 mW and switched in about 10 ns: $PDP \\approx 100\\text{ pJ}$. A gate inside a modern low-voltage chip may use around 20 µW while switching in 0.05 ns: about 1 fJ — some hundred thousand times less energy per operation, which is what makes billion-transistor chips possible at all.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A gate has an average power of $2\\text{ mW}$ and a propagation delay of $5\\text{ ns}$. What is its power–delay product in picojoules?',
          answer: 10,
          unit: 'pJ',
          tolerance: 0.01,
          calc: '2e-3*5e-9',
          explain: '$PDP = 2\\text{ mW} \\times 5\\text{ ns} = 10 \\times 10^{-12}\\text{ J} = $ **10 pJ**.',
        },
      },
      { type: 'text', md: '## Speed–power product across the families' },
      {
        type: 'text',
        md:
          'Data books for the bipolar families call the same figure the **[[Speed–power product|speed–power product]]** and quote it for one gate at a 50 % duty cycle. It is the number that told designers in the 1970s and 1980s which TTL subfamily to choose: the Schottky families bought speed by stopping saturation, and the low-power ones cut currents with larger resistors.',
      },
      {
        type: 'table',
        caption: 'Typical figures per gate. For CMOS the power — and so the product — depends on the switching frequency and the load: the 74HC rows use $P = (C_{pd} + C_L)\\,V_{DD}^2\\,f$ with $C_{pd} \\approx 22\\text{ pF}$, a 15 pF load and 5 V.',
        head: ['Family', 'Delay', 'Power per gate', 'Speed–power product'],
        rows: [
          ['74 (standard TTL)', '10 ns', '10 mW', '100 pJ'],
          ['74S (Schottky)', '3 ns', '19 mW', '57 pJ'],
          ['74LS (low-power Schottky)', '9.5 ns', '2 mW', '19 pJ'],
          ['74ALS', '4 ns', '1.2 mW', '4.8 pJ'],
          ['74HC at 1 MHz', '9 ns', 'about 0.9 mW', 'about 8 pJ'],
          ['74HC at 10 MHz', '9 ns', 'about 9 mW', 'about 80 pJ'],
        ],
      },
      {
        type: 'text',
        md:
          'For TTL the power is almost independent of frequency, so one number describes the family. For CMOS it is not: at low frequencies a 74HC gate beats every TTL subfamily, but its power — and its speed–power product — rises in proportion to the switching rate, and by a few megahertz it has lost its lead over LS (whose power also rises with frequency, but far more slowly). That is why CMOS data sheets give a power-dissipation capacitance $C_{pd}$ instead, from which you work out the power at your own frequency. The full comparison, including ECL and the newer CMOS series, is in the table at the end of [TTL, ECL and the logic families](#lesson-ttl-logic).',
      },
      {
        type: 'keypoints',
        items: [
          R`Delays are measured between 50 % points: $t_{PHL}$ for a falling output, $t_{PLH}$ for a rising one; $t_{pd}$ is their average. Rise and fall times are measured from 10 % to 90 %.`,
          'Delays add along a path. The path with the largest total delay — the critical path — sets how fast the circuit can work.',
          R`Paths with different delays can race and cause glitches (hazards). A static-1 hazard in a sum of products is removed by adding the consensus term, e.g. $AB$ in $\overline{S}A + SB$.`,
          R`Each driven input adds load capacitance, so delay grows with fan-out: $t_p \approx 0.69\,R_{on}C_L$. TTL also has a DC fan-out limit, $\min(I_{OL}/I_{IL},\, I_{OH}/I_{IH})$.`,
          R`Between families check $NM_H = V_{OH} - V_{IH}$ and $NM_L = V_{IL} - V_{OL}$; both must be positive. TTL or 3.3 V outputs need HCT-type inputs on 5 V CMOS, and 5 V outputs need a level shifter into 3.3 V inputs.`,
          R`Power = static (leakage, bias) + dynamic ($\alpha C V_{DD}^2 f$). The power–delay product $P \cdot t_{pd}$ is the energy per switching event.`,
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Between which points is $t_{PHL}$ of an inverter measured?',
        choices: [
          'From the 50 % point of the rising input to the 50 % point of the falling output',
          'From the 10 % point to the 90 % point of the falling output',
          'From the start of the input edge to the end of the output edge',
          'From the 50 % point of the falling input to the 50 % point of the rising output',
        ],
        answer: 0,
        explain: 'Delays are measured 50 % to 50 %. For an inverter a rising input produces the falling (high-to-low) output, so that pair of edges gives $t_{PHL}$. The last choice describes $t_{PLH}$; 10 % → 90 % is a rise or fall time.',
      },
      {
        type: 'numeric',
        q: 'A gate has $t_{PLH} = 3\\text{ ns}$ and $t_{PHL} = 2\\text{ ns}$. What is its average propagation delay?',
        answer: 2.5,
        unit: 'ns',
        tolerance: 0.01,
        calc: '(3+2)/2',
        explain: '$t_{pd} = (3 + 2) / 2 = $ **2.5 ns**.',
      },
      {
        type: 'match',
        q: 'Match each quantity with its definition.',
        pairs: [
          ['Rise time', 'time from 10 % to 90 % of a rising edge'],
          ['Critical path', 'the input-to-output path with the largest total delay'],
          [R`$NM_L$`, R`$V_{IL} - V_{OL}$`],
          ['Power–delay product', 'average power × propagation delay'],
        ],
        explain: 'Rise time describes edge speed, the critical path sets circuit speed, $NM_L$ is the low-level noise margin and the power–delay product is the energy per switching event.',
      },
      {
        type: 'mcq',
        q: 'A circuit has three input-to-output paths with delays 4.1 ns, 6.3 ns and 5.2 ns. What limits how quickly the inputs may change?',
        choices: ['The 6.3 ns path', 'The 4.1 ns path', 'The average, 5.2 ns', 'The sum, 15.6 ns'],
        answer: 0,
        explain: 'The outputs are valid only after the **slowest** path has settled, so the 6.3 ns critical path sets the limit.',
      },
      {
        type: 'tf',
        q: R`Adding the consensus term $AB$ to $Y = \overline{S}A + SB$ removes the glitch that can occur when $S$ changes while $A = B = 1$.`,
        answer: true,
        explain: 'With A = B = 1 the term AB is 1 regardless of S, so it holds Y high while the other two terms hand over.',
      },
      {
        type: 'multi',
        q: 'Which changes make a CMOS gate output switch more slowly? Select all that apply.',
        choices: ['Driving more inputs (higher fan-out)', 'A longer wire on the output', 'Driving fewer inputs', 'Using a much weaker (higher-resistance) output transistor'],
        answer: [0, 1, 3],
        explain: 'Delay ≈ 0.69 R·C: more inputs and longer wires add capacitance, a weaker transistor adds resistance. Fewer loads make it faster.',
      },
      {
        type: 'numeric',
        q: 'An output can sink 8 mA and source 0.8 mA within spec. Each input draws 0.5 mA when low and 40 µA when high. What is the DC fan-out?',
        answer: 16,
        tolerance: 0,
        calc: [{ expr: '0.8e-3/40e-6', label: 'High: $I_{OH} / I_{IH}$' }, { expr: '8/0.5', label: 'Low: $I_{OL} / I_{IL}$ — the smaller ratio limits', round: 'down' }],
        explain: 'Low: 8 / 0.5 = 16. High: 0.8 mA / 40 µA = 20. The smaller ratio limits: **16** inputs.',
      },
      {
        type: 'mcq',
        q: 'A 3.3 V LVCMOS output ($V_{OH}$ = 2.9 V, $V_{OL}$ = 0.4 V) must drive a 5 V chip. Which receiving family gives positive noise margins?',
        choices: ['74HCT ($V_{IH}$ = 2.0 V, $V_{IL}$ = 0.8 V)', '74HC ($V_{IH}$ = 3.15 V, $V_{IL}$ = 1.35 V)', 'Both', 'Neither'],
        answer: 0,
        explain: 'HCT: $NM_H$ = 2.9 − 2.0 = 0.9 V and $NM_L$ = 0.8 − 0.4 = 0.4 V. HC: $NM_H$ = 2.9 − 3.15 = −0.25 V, so a high may not be recognized.',
      },
      {
        type: 'numeric',
        q: 'A circuit switches 500 pF with activity factor 0.2 at 200 MHz from a 1.0 V supply. What is its dynamic power in milliwatts?',
        answer: 20,
        unit: 'mW',
        tolerance: 0.02,
        calc: '0.2*500e-12*1^2*200e6',
        explain: '$P = 0.2 \\times 500\\text{ pF} \\times (1.0\\text{ V})^2 \\times 200\\text{ MHz} = 0.02\\text{ W} = $ **20 mW**.',
      },
      { type: 'gen', exercise: 'critical-path-delay' },
    ],
  });
})();
