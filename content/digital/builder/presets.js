/* Digital → Logic circuit builder — built-in preset circuits (plain JSON, circuit format v1).
 * Other packs can add more with EL.builder.addPreset(id, {title, description, group, circuit}).
 * Coordinates are grid units of 10 px. Inside a feedback loop the gate listed first is evaluated
 * first at power-up, which decides the state a latch wakes up in.
 */
(function () {
  'use strict';
  const B = window.EL.builder;
  const sw = (id, x, y, label, value) => ({ id, type: 'SWITCH', x, y, label: label || id, value: value ? 1 : 0 });
  const led = (id, x, y, label) => ({ id, type: 'LED', x, y, label: label || id });
  const gate = (id, type, x, y, inputs) => (inputs ? { id, type, x, y, inputs } : { id, type, x, y });
  const W = (from, to) => ({ from, to });
  const note = (id, x, y, text) => ({ id, type: 'NOTE', x, y, text });

  /* ---------------------------------------------------------------- starter (first visit) */
  B.STARTER = {
    v: 1,
    name: 'Welcome',
    parts: [
      sw('A', 6, 6, 'A', 1), sw('B', 6, 16, 'B'),
      gate('g1', 'AND', 20, 8),
      led('Y', 34, 9, 'Y'),
      note('n1', 6, 25, 'Click A or B to flip a switch.\nDrag parts in from the palette; drag from\na pin to another pin to draw a wire.'),
    ],
    wires: [W('A', 'g1.in0'), W('B', 'g1.in1'), W('g1', 'Y.in')],
  };

  /* ---------------------------------------------------------------- combinational */
  B.addPreset('half-adder', {
    group: 'Combinational',
    title: 'Half adder',
    description: 'Adds two bits: the **sum** $S = A \\oplus B$ comes from an XOR gate and the **carry** $C = A \\cdot B$ from an AND gate.',
    circuit: {
      v: 1, name: 'Half adder',
      parts: [sw('A', 4, 4), sw('B', 4, 15), gate('x1', 'XOR', 16, 4), gate('a1', 'AND', 16, 13), led('S', 30, 5), led('C', 30, 14)],
      wires: [W('A', 'x1.in0'), W('B', 'x1.in1'), W('A', 'a1.in0'), W('B', 'a1.in1'), W('x1', 'S.in'), W('a1', 'C.in')],
    },
  });

  B.addPreset('full-adder', {
    group: 'Combinational',
    title: 'Full adder',
    description: 'Two half adders and an OR gate add three bits: $S = A \\oplus B \\oplus C_{in}$ and $C_{out} = AB + C_{in}(A \\oplus B)$.',
    circuit: {
      v: 1, name: 'Full adder',
      parts: [
        sw('A', 4, 4), sw('B', 4, 11), sw('Cin', 4, 24),
        gate('x1', 'XOR', 16, 4), gate('a1', 'AND', 16, 11),
        gate('x2', 'XOR', 32, 5), gate('a2', 'AND', 32, 17),
        gate('o1', 'OR', 46, 12),
        led('S', 60, 7), led('Cout', 60, 14),
      ],
      wires: [
        W('A', 'x1.in0'), W('B', 'x1.in1'), W('B', 'a1.in0'), W('A', 'a1.in1'),
        W('x1', 'x2.in0'), W('Cin', 'x2.in1'), W('x1', 'a2.in0'), W('Cin', 'a2.in1'),
        W('a1', 'o1.in0'), W('a2', 'o1.in1'), W('x2', 'S.in'), W('o1', 'Cout.in'),
      ],
    },
  });

  B.addPreset('mux-2to1', {
    group: 'Combinational',
    title: '2-to-1 multiplexer',
    description: 'The select input S picks which data input reaches Y: $Y = \\overline{S}\\,D_{0} + S\\,D_{1}$.',
    circuit: {
      v: 1, name: '2-to-1 multiplexer',
      parts: [
        sw('D0', 4, 4), sw('D1', 4, 13), sw('S', 4, 24),
        gate('n1', 'NOT', 14, 24),
        gate('a0', 'AND', 28, 4), gate('a1', 'AND', 28, 13),
        gate('o1', 'OR', 42, 7),
        led('Y', 56, 8),
      ],
      wires: [
        W('S', 'n1.in0'), W('D0', 'a0.in0'), W('n1', 'a0.in1'), W('D1', 'a1.in0'), W('S', 'a1.in1'),
        W('a0', 'o1.in0'), W('a1', 'o1.in1'), W('o1', 'Y.in'),
      ],
    },
  });

  B.addPreset('decoder-2to4', {
    group: 'Combinational',
    title: '2-to-4 decoder',
    description: 'Exactly one output is 1: the one whose number is the binary value on $A_{1}A_{0}$.',
    circuit: {
      v: 1, name: '2-to-4 decoder',
      parts: [
        sw('A1', 4, 4), sw('A0', 4, 12),
        gate('n1', 'NOT', 14, 18), gate('n0', 'NOT', 14, 26),
        gate('y0', 'AND', 32, 4), gate('y1', 'AND', 32, 12), gate('y2', 'AND', 32, 20), gate('y3', 'AND', 32, 28),
        led('Y0', 46, 5), led('Y1', 46, 13), led('Y2', 46, 21), led('Y3', 46, 29),
      ],
      wires: [
        W('A1', 'n1.in0'), W('A0', 'n0.in0'),
        W('n1', 'y0.in0'), W('n0', 'y0.in1'),
        W('n1', 'y1.in0'), W('A0', 'y1.in1'),
        W('A1', 'y2.in0'), W('n0', 'y2.in1'),
        W('A1', 'y3.in0'), W('A0', 'y3.in1'),
        W('y0', 'Y0.in'), W('y1', 'Y1.in'), W('y2', 'Y2.in'), W('y3', 'Y3.in'),
      ],
    },
  });

  B.addPreset('majority-voter', {
    group: 'Combinational',
    title: 'Majority voter',
    description: 'Three judges vote; the output follows the majority: $Y = AB + AC + BC$ (the same function as a full adder’s carry).',
    circuit: {
      v: 1, name: 'Majority voter',
      parts: [
        sw('A', 4, 4), sw('B', 4, 14), sw('C', 4, 24),
        gate('ab', 'AND', 22, 4), gate('ac', 'AND', 22, 14), gate('bc', 'AND', 22, 24),
        gate('o1', 'OR', 38, 12, 3),
        led('Y', 52, 14),
      ],
      wires: [
        W('A', 'ab.in0'), W('B', 'ab.in1'), W('A', 'ac.in0'), W('C', 'ac.in1'), W('B', 'bc.in0'), W('C', 'bc.in1'),
        W('ab', 'o1.in0'), W('ac', 'o1.in1'), W('bc', 'o1.in2'), W('o1', 'Y.in'),
      ],
    },
  });

  /* ---------------------------------------------------------------- latches */
  B.addPreset('sr-latch-nor', {
    group: 'Latches and flip-flops',
    title: 'SR latch from NOR gates',
    description: 'Two cross-coupled NOR gates store one bit. S = 1 sets Q, R = 1 resets it, and with both at 0 the latch **remembers**. S = R = 1 is not allowed: it forces both outputs to 0, and the state that follows depends on which input is released last.',
    circuit: {
      v: 1, name: 'SR latch (NOR)',
      parts: [
        sw('S', 4, 4), sw('R', 4, 20),
        gate('g2', 'NOR', 18, 4), gate('g1', 'NOR', 18, 18),
        led('nQ', 34, 6, '~Q'), led('Q', 34, 20),
      ],
      wires: [W('S', 'g2.in0'), W('R', 'g1.in1'), W('g2', 'nQ.in'), W('g1', 'Q.in'), W('g1', 'g2.in1'), W('g2', 'g1.in0')],
    },
  });

  B.addPreset('gated-d-latch', {
    group: 'Latches and flip-flops',
    title: 'Gated D latch',
    description: 'While EN = 1 the output Q follows D (the latch is *transparent*); when EN goes to 0 it holds the last value. Built from four NAND gates and an inverter.',
    circuit: {
      v: 1, name: 'Gated D latch',
      parts: [
        sw('D', 4, 4), sw('EN', 4, 14),
        gate('nd', 'NOT', 12, 22),
        gate('s1', 'NAND', 22, 4), gate('r1', 'NAND', 22, 18),
        gate('qb', 'NAND', 38, 17), gate('q', 'NAND', 38, 5),
        led('Q', 52, 6), led('nQ', 52, 18, '~Q'),
      ],
      wires: [
        W('D', 's1.in0'), W('EN', 's1.in1'), W('D', 'nd.in0'), W('EN', 'r1.in0'), W('nd', 'r1.in1'),
        W('s1', 'q.in0'), W('qb', 'q.in1'), W('q', 'qb.in0'), W('r1', 'qb.in1'),
        W('q', 'Q.in'), W('qb', 'nQ.in'),
      ],
    },
  });

  /* ---------------------------------------------------------------- sequential */
  B.addPreset('counter-2bit', {
    group: 'Sequential',
    title: '2-bit synchronous counter',
    description: 'Two D flip-flops share one clock. Bit 0 toggles on every rising edge ($D_{0} = \\overline{Q_{0}}$) and bit 1 toggles when bit 0 is 1 ($D_{1} = Q_{1} \\oplus Q_{0}$): 00, 01, 10, 11, 00 … RST clears both.',
    circuit: {
      v: 1, name: '2-bit counter',
      parts: [
        { id: 'clk', type: 'CLOCK', x: 4, y: 14, label: 'CLK', period: 24 },
        sw('RST', 4, 28),
        { id: 'f0', type: 'DFF', x: 18, y: 4, reset: true, label: 'FF0' },
        { id: 'x1', type: 'XOR', x: 34, y: 15 },
        { id: 'f1', type: 'DFF', x: 48, y: 14, reset: true, label: 'FF1' },
        led('Q1', 64, 15), led('Q0', 64, 4),
      ],
      wires: [
        W('clk', 'f0.CLK'), W('clk', 'f1.CLK'), W('RST', 'f0.R'), W('RST', 'f1.R'),
        W('f0.nQ', 'f0.D'), W('f0.Q', 'x1.in0'), W('f1.Q', 'x1.in1'), W('x1', 'f1.D'),
        W('f0.Q', 'Q0.in'), W('f1.Q', 'Q1.in'),
      ],
    },
  });

  B.addPreset('ring-oscillator', {
    group: 'Sequential',
    title: 'Ring oscillator (3 inverters)',
    description: 'An odd number of inverters in a loop has no stable state: one edge chases itself around the ring, so every node toggles with a period of $2 \\times 3 = 6$ gate delays.',
    circuit: {
      v: 1, name: 'Ring oscillator',
      parts: [
        gate('n1', 'NOT', 8, 6), gate('n2', 'NOT', 20, 6), gate('n3', 'NOT', 32, 6),
        led('Y', 46, 6),
        note('t1', 8, 16, 'Three inversions in a loop: no state agrees with itself.\nSlow the speed down to watch the edge go around.'),
      ],
      wires: [W('n1', 'n2.in0'), W('n2', 'n3.in0'), W('n3', 'n1.in0'), W('n3', 'Y.in')],
    },
  });

  B.addPreset('moore-110-detector', {
    group: 'Sequential',
    title: 'Moore detector for the pattern 1, 1, 0',
    description: 'A Moore machine with four states coded in Gray order (00, 01, 11, 10). Feed bits on X, one per clock edge: Z lights for one clock period after X has been 1, 1, 0. Next state: $D_{0} = X$, $D_{1} = Q_{0}(X + Q_{1})$; output $Z = Q_{1}\\overline{Q_{0}}$.',
    circuit: {
      v: 1, name: 'Moore 110 detector',
      parts: [
        sw('X', 4, 2), { id: 'clk', type: 'CLOCK', x: 4, y: 24, label: 'CLK', period: 48 }, sw('RST', 4, 32),
        { id: 'f0', type: 'DFF', x: 18, y: 2, reset: true, label: 'FF0' },
        gate('o1', 'OR', 34, 14), gate('a1', 'AND', 46, 13),
        { id: 'f1', type: 'DFF', x: 58, y: 14, reset: true, label: 'FF1' },
        gate('az', 'AND', 74, 6),
        led('Q0', 86, 2), led('Z', 86, 7), led('Q1', 86, 14),
        note('t1', 34, 36, 'States Q1 Q0: 00 start, 01 saw 1, 11 saw 1 1,\n10 saw 1 1 0 (Z = 1). Feed X one bit per clock edge.'),
      ],
      wires: [
        W('X', 'f0.D'), W('X', 'o1.in0'), W('f0.Q', 'Q0.in'), W('f0.Q', 'a1.in0'), W('o1', 'a1.in1'), W('a1', 'f1.D'),
        W('f0.nQ', 'az.in0'), W('f1.Q', 'Q1.in'), W('f1.Q', 'az.in1'), W('f1.Q', 'o1.in1'), W('az', 'Z.in'),
        W('clk', 'f0.CLK'), W('clk', 'f1.CLK'), W('RST', 'f0.R'), W('RST', 'f1.R'),
      ],
    },
  });

  B.addPreset('ripple-counter-hex', {
    group: 'Sequential',
    title: '4-bit ripple counter with hex display',
    description: 'Four T flip-flops with T = 1; each one is clocked by the $\\overline{Q}$ of the one before, so the count ripples through the chain. Slow the speed down to see the short wrong values between counts.',
    circuit: {
      v: 1, name: '4-bit ripple counter',
      parts: [
        { id: 'clk', type: 'CLOCK', x: 4, y: 12, label: 'CLK', period: 12 },
        { id: 'one', type: 'CONST', x: 6, y: 2, value: 1 },
        { id: 't0', type: 'TFF', x: 16, y: 6 }, { id: 't1', type: 'TFF', x: 30, y: 6 },
        { id: 't2', type: 'TFF', x: 44, y: 6 }, { id: 't3', type: 'TFF', x: 58, y: 6 },
        { id: 'hx', type: 'HEX', x: 76, y: 20, label: 'count' },
      ],
      wires: [
        W('one', 't0.T'), W('one', 't1.T'), W('one', 't2.T'), W('one', 't3.T'),
        W('clk', 't0.CLK'), W('t0.nQ', 't1.CLK'), W('t1.nQ', 't2.CLK'), W('t2.nQ', 't3.CLK'),
        W('t0.Q', 'hx.b0'), W('t1.Q', 'hx.b1'), W('t2.Q', 'hx.b2'), W('t3.Q', 'hx.b3'),
      ],
    },
  });

  if (B._drainQueue) B._drainQueue();
})();
