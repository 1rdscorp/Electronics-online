/* Sequential logic — lesson: Registers and shift registers */
(function () {
  'use strict';
  const R = String.raw;
  const SV = EL.regKit.svg;

  /* D flip-flop box for SVG figures. Returns pins. */
  function ff(x, y, w, h, name) {
    let s = SV.rect(x, y, w, h, { r: 6 });
    s += SV.text(x + 7, y + 22, 'D', { size: 12, w: 700 }) + SV.text(x + w - 7, y + 22, 'Q', { size: 12, w: 700, anchor: 'end' });
    const cy = y + h - 16;
    s += SV.line([[x, cy - 7], [x + 10, cy], [x, cy + 7]]);
    if (name) s += SV.text(x + w / 2, y - 7, name, { size: 11, anchor: 'middle', col: 'var(--c-muted)' });
    return { svg: s, d: [x, y + 18], q: [x + w, y + 18], clk: [x, cy] };
  }
  /* 2-to-1 multiplexer (trapezoid) with inputs 0 (top) and 1 (bottom), select at the bottom. */
  function mux(x, y, w, h) {
    let s = '<polygon points="' + [[x, y], [x + w, y + h * 0.2], [x + w, y + h * 0.8], [x, y + h]].map((p) => p.join(',')).join(' ') + '" style="fill:var(--c-panel);stroke:var(--c-ink);stroke-width:1.8;stroke-linejoin:round"/>';
    s += SV.text(x + 5, y + h * 0.3 + 4, '0', { size: 11, w: 700, col: 'var(--c-muted)' }) + SV.text(x + 5, y + h * 0.7 + 4, '1', { size: 11, w: 700, col: 'var(--c-muted)' });
    return { svg: s, in0: [x, y + h * 0.3], in1: [x, y + h * 0.7], out: [x + w, y + h / 2], sel: [x + w / 2, y + h * 0.9] };
  }

  function loadEnableSvg(narrow) {
    const W = narrow ? 316 : 600, H = narrow ? 470 : 232;
    let s = SV.open(W, H, 'Left: one bit of a register with load enable, where a multiplexer chooses between new data and the stored bit. Right: the same bit with the clock gated by an AND gate, which should be avoided');
    // ---- left: the right way
    s += SV.text(150, 18, 'Load enable with a multiplexer', { anchor: 'middle', size: 12.5, w: 700, col: 'var(--c-good)' });
    const m = mux(100, 45, 34, 70);
    const f = ff(178, 62, 70, 84, 'FF_{i}');
    s += m.svg + f.svg + SV.line([m.out, f.d]);
    s += SV.line([[30, m.in1[1]], m.in1]) + SV.text(26, m.in1[1] + 4, 'IN_{i}', { anchor: 'end', size: 12, w: 700 });
    // feedback Q → in0
    s += SV.line([f.q, [276, f.q[1]], [276, 40], [80, 40], [80, m.in0[1]], m.in0], { col: 'var(--c-digital)' });
    s += SV.dot(276, f.q[1], { col: 'var(--c-digital)' });
    s += SV.line([[276, f.q[1]], [292, f.q[1]]]) + SV.text(296, f.q[1] + 4, 'Q_{i}', { size: 12, w: 700 });
    s += SV.text(178, 34, 'keep the old bit', { size: 10.5, w: 500, col: 'var(--c-digital)', anchor: 'middle' });
    // select
    s += SV.line([m.sel, [m.sel[0], 180]]) + SV.text(m.sel[0], 194, 'LD', { anchor: 'middle', size: 12, w: 700 });
    // clock straight in
    s += SV.line([[150, f.clk[1] + 36], [160, f.clk[1] + 36], [160, f.clk[1]], f.clk]);
    s += SV.text(146, f.clk[1] + 40, 'CLK', { anchor: 'end', size: 12, w: 700 });
    s += SV.text(150, 220, 'every edge reaches the flip-flop on time', { anchor: 'middle', size: 11, w: 500, col: 'var(--c-muted)' });
    // ---- right: gated clock (below the first half on narrow screens)
    if (narrow) s += SV.line([[10, 236], [W - 10, 236]], { col: 'var(--c-line)', w: 1, dash: '4 4' }) + '<g transform="translate(-282,238)">';
    else s += SV.line([[310, 26], [310, H - 6]], { col: 'var(--c-line)', w: 1, dash: '4 4' });
    s += SV.text(455, 18, 'Gated clock (avoid)', { anchor: 'middle', size: 12.5, w: 700, col: 'var(--c-bad)' });
    const f2 = ff(470, 62, 70, 84, 'FF_{i}');
    s += f2.svg;
    s += SV.line([[370, f2.d[1]], f2.d]) + SV.text(366, f2.d[1] + 4, 'IN_{i}', { anchor: 'end', size: 12, w: 700 });
    s += SV.line([f2.q, [570, f2.q[1]]]) + SV.text(574, f2.q[1] + 4, 'Q_{i}', { size: 12, w: 700 });
    const a = SV.gate('AND', 400, f2.clk[1] - 18, 40, 36, { col: 'var(--c-bad)' });
    s += a.svg + SV.line([a.out, f2.clk], { col: 'var(--c-bad)' });
    s += SV.line([[356, a.ins[0][1]], a.ins[0]]) + SV.text(352, a.ins[0][1] + 4, 'CLK', { anchor: 'end', size: 12, w: 700 });
    s += SV.line([[356, a.ins[1][1]], a.ins[1]]) + SV.text(352, a.ins[1][1] + 4, 'LD', { anchor: 'end', size: 12, w: 700 });
    s += SV.text(455, 180, 'the AND gate delays this clock (skew),', { anchor: 'middle', size: 11, w: 500, col: 'var(--c-bad)' });
    s += SV.text(455, 196, 'and LD changing while CLK = 1', { anchor: 'middle', size: 11, w: 500, col: 'var(--c-bad)' });
    s += SV.text(455, 212, 'makes extra or missing edges', { anchor: 'middle', size: 11, w: 500, col: 'var(--c-bad)' });
    if (narrow) s += '</g>';
    return s + '</svg>';
  }

  EL.lesson({
    id: 'shift-registers',
    subcategory: 'sequential',
    title: 'Registers and shift registers',
    summary: 'Flip-flops working as a team: registers with a load enable, shift registers in their four serial/parallel forms, the universal shift register, serial data links, ring and Johnson counters, and the LFSR that turns a shift register into a pseudo-random sequence generator.',
    level: 'beginner',
    minutes: 50,
    objectives: [
      'Build a register with a load enable from D flip-flops and multiplexers, and explain why the clock should not be gated',
      'Trace the contents of SISO, SIPO, PISO and PIPO shift registers clock by clock',
      'Explain how a universal shift register chooses between hold, shift left, shift right and parallel load',
      'Calculate the time needed to move data serially and compare serial with parallel transfer',
      'Describe ring counters, Johnson counters and LFSRs, including their number of states',
    ],
    references: [
      { book: 'brown', where: 'Chapter 5, sections 5.8 Registers (5.8.1 Shift Register, 5.8.2 Parallel-Access Shift Register) and 5.11 Other Types of Counters (5.11.2 Ring Counter, 5.11.3 Johnson Counter); Chapter 11, section 11.7 Built-in Self-Test (pseudo-random sequences from an LFSR)' },
      { book: 'mano', where: 'Chapter 6, sections 6-1 Registers and Load Enable, 6-6 Microoperations on a Single Register (Shift Registers, Bidirectional Shift Register with Parallel Load), 6-9 Serial Transfer and Microoperations and 6-12 HDL Representation for Shift Registers and Counters—Verilog' },
      { book: 'hwang', where: 'Chapter 8, sections 8.1 Registers and 8.2 Shift Registers (8.2.1 Serial-to-Parallel, 8.2.2 Serial-to-Parallel and Parallel-to-Serial)' },
      { book: 'kleitz', where: 'Chapter 13, Shift Registers (13-7 Shift Register ICs, 13-8 System Design Applications for Shift Registers, 13-9 Driving a Stepper Motor with a Shift Register)' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.8.6 Shift Register ICs, 12.8.7 Simple Shift Register Applications)' },
    ],
    tags: ['register', 'load enable', 'shift register', 'SISO', 'SIPO', 'PISO', 'PIPO', 'universal shift register', 'serial', 'ring counter', 'Johnson counter', 'LFSR', 'Verilog'],
    blocks: [
      {
        type: 'text',
        md:
          'One [[Flip-flop|flip-flop]] stores one bit. A processor needs to hold whole numbers — an 8-bit [[Byte|byte]], a 32-bit [[Word|word]] — so flip-flops are used in teams that share one [[Clock|clock]]. Such a team is a [[Register|register]]. Wire the team so that each flip-flop passes its bit to its neighbour on every clock edge, and you have a [[Shift register|shift register]], one of the most useful circuits in digital electronics: it turns parallel data into serial data and back, delays signals, counts, and even generates random-looking bit streams.',
      },
      { type: 'text', md: '## A register with a load enable' },
      {
        type: 'text',
        md:
          'A plain register of four D flip-flops loads new data on **every** clock edge. Usually we want it to keep a value for many clock cycles and take new data only when told to. That is the job of a **[[Load enable|load enable]]** input LD.\n\n' +
          'The tempting solution is to switch the clock off: feed CLK and LD into an AND gate and clock the flip-flops from its output. Don’t. The gate delays the clock of this register compared with all the others (clock skew, see [Setup, hold and metastability](#lesson-sequential-timing)), and if LD changes while CLK is high the gate output can produce an extra edge or swallow one. The safe solution keeps the clock untouched and puts a 2-to-1 [[Multiplexer|multiplexer]] in front of each D input: with LD = 1 it passes the new data, with LD = 0 it feeds the flip-flop’s own output back, so the edge simply stores the same bit again.',
      },
      {
        type: 'formula',
        tex: R`D_i = LD \cdot IN_i + \overline{LD} \cdot Q_i`,
        caption: 'Next-state input of bit i in a register with load enable',
        where: [['LD', 'load enable: 1 = take new data at the next edge, 0 = hold'], ['IN_i', 'new data for bit i'], ['Q_i', 'the bit currently stored']],
      },
      {
        type: 'figure',
        svg: loadEnableSvg(false),
        svgNarrow: loadEnableSvg(true),
        caption: 'One bit of a register. With a multiplexer, the flip-flop recirculates $Q_i$ while LD = 0, and the clock reaches every flip-flop unchanged. Gating the clock with an AND gate instead saves the multiplexer but delays the clock and can create false edges.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Keep your hands off the clock',
        md: 'In FPGAs the flip-flops have a built-in **clock enable** input that does exactly what the multiplexer does, and the synthesis tool uses it when you write “if (ld) q <= in;” inside a clocked block. Gating the clock with logic is one of the classic mistakes in synchronous design.',
      },
      { type: 'text', md: '## Shifting bits along' },
      {
        type: 'text',
        md:
          'Now connect the flip-flops in a chain: $Q_3$ drives $D_2$, $Q_2$ drives $D_1$, $Q_1$ drives $D_0$, and a new bit from the **serial input** enters $D_3$. On every rising edge each flip-flop takes over the bit of its left neighbour, so the whole pattern moves one place to the right and the bit in $Q_0$ leaves through the **serial output**. This works only because flip-flops are edge-triggered: every stage samples its input at the same instant, before any of them has changed. A chain of transparent latches would let a bit race through several stages at once.\n\n' +
          'In this lesson the stages are drawn with $Q_3$ on the left, so “shift right” moves bits from $Q_3$ towards $Q_0$. Data sheets differ in how they name directions, so always check which end the serial input feeds.',
      },
      {
        type: 'sim',
        id: 'shift-register',
        params: { mode: 'sipo', op: 'right' },
        caption: 'A 4-bit shift register. Set the serial input, then press *Clock pulse* and watch every bit move one stage along. The history table and the waveforms record each edge. Under *Use as* you can switch between serial/parallel input and output.',
      },
      {
        type: 'example',
        title: 'Clocking a pattern in',
        problem: 'A 4-bit shift-right register is cleared to $Q_3Q_2Q_1Q_0 = 0000$. The bits 1, 0, 1, 1 arrive at the serial input, one before each of four clock edges. What does the register hold after each edge?',
        steps: [
          'Edge 1: the first bit (1) enters $Q_3$; the zeros move right → $1000$.',
          'Edge 2: the 0 enters $Q_3$, the 1 moves to $Q_2$ → $0100$.',
          'Edge 3: → $1010$.',
          'Edge 4: → $1101$.',
          'The bit that arrived **first** is now in $Q_0$, at the far end; the latest bit is in $Q_3$. Reading the parallel outputs gives the four serial bits at once.',
        ],
        answer: '1000, 0100, 1010, 1101. After four clocks the serial word sits in the register in parallel.',
      },
      {
        type: 'text',
        md: 'Depending on how the data goes in and comes out, a shift register is used in four ways:',
      },
      {
        type: 'table',
        caption: 'The four ways to use a shift register (n = number of stages)',
        head: ['Type', 'Data in', 'Data out', 'Typical use'],
        rows: [
          ['[[SISO]] — serial in, serial out', '1 bit per clock', '1 bit per clock, n clocks later', 'delaying a bit stream by n clock periods'],
          ['[[SIPO]] — serial in, parallel out', '1 bit per clock', 'all n bits at once', 'receiving serial data; driving many LEDs from 3 wires'],
          ['[[PISO]] — parallel in, serial out', 'all n bits in one load', '1 bit per clock', 'sending a word over one wire; reading many buttons'],
          ['[[PIPO]] — parallel in, parallel out', 'all n bits', 'all n bits', 'a plain register; with shifting: multiply or divide by 2'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A 4-bit shift-right register holds $Q_3Q_2Q_1Q_0 = 1001$. The serial input is 0. What does it hold after one clock edge?',
          choices: ['0100', '0010', '1100', '0011'],
          answer: 0,
          explain: 'Every bit moves one place towards $Q_0$: the 0 from the serial input enters $Q_3$ and the old $Q_0$ (a 1) leaves through the serial output. $1001 \\to 0100$.',
        },
      },
      { type: 'text', md: '## The universal shift register' },
      {
        type: 'text',
        md:
          'A [[Universal shift register|universal shift register]] can hold, shift right, shift left or load in parallel, chosen by two control inputs $S_1S_0$. Each stage gets a 4-to-1 multiplexer in front of its D input; the control lines are the multiplexer’s select lines, the same for all stages. Everything still happens on the clock edge; the control inputs only decide **what** each flip-flop stores.',
      },
      {
        type: 'table',
        caption: 'What the multiplexer in front of stage i passes (4 stages, $Q_3$ on the left)',
        head: ['$S_1S_0$', 'Operation', 'Input to stage i', 'End stage gets'],
        rows: [
          ['00', 'hold', '$Q_i$ (its own output)', '—'],
          ['01', 'shift right', '$Q_{i+1}$ (left neighbour)', '$Q_3$ ← serial input SR'],
          ['10', 'shift left', '$Q_{i-1}$ (right neighbour)', '$Q_0$ ← serial input SL'],
          ['11', 'parallel load', '$D_i$ (data input)', '—'],
        ],
      },
      {
        type: 'sim',
        id: 'shift-register',
        params: { mode: 'universal', op: 'load' },
        caption: 'The universal register: the four multiplexers in front of the flip-flops show which path is selected. Load a pattern with S₁S₀ = 11, then shift it left and right, or hold it.',
      },
      { type: 'text', md: '## Serial transfer: one wire instead of many' },
      {
        type: 'text',
        md:
          'Moving an 8-bit byte from one chip to another in parallel needs eight data wires. A PISO register at the sender and a SIPO register at the receiver, clocked by the **same** clock, need only one data wire (plus the clock). The price is time: one bit per clock period. This is how SPI and many other chip-to-chip links work. Each bit is put on the wire by one clock edge and captured by the receiver at the next edge of the same kind, so it has a whole clock period to settle. (SPI itself shifts a bit out on one clock edge and samples it on the opposite edge, half a period later.) Links without a shared clock, such as a UART, agree on the bit rate beforehand instead.\n\n' +
          '[[Serial data|Serial]] links win whenever wires are expensive — pins on a chip, cables, radio — while [[Parallel data|parallel]] buses win inside a chip where wires are cheap and speed matters.',
      },
      {
        type: 'formula',
        tex: R`t = \frac{n}{f_{clk}}`,
        caption: 'Time to shift n bits through a serial link that moves one bit per clock',
        where: [['n', 'number of bits sent'], ['f_{clk}', 'shift clock frequency']],
      },
      {
        type: 'sim',
        id: 'serial-link',
        caption: 'A byte travels from a PISO register over one wire into a SIPO register. The first edge loads the byte in parallel, each of the next eight edges moves one bit across. The timing diagram shows the whole frame; change the clock rate to see how long a byte takes.',
      },
      {
        type: 'example',
        title: 'Reading a sensor over SPI',
        problem: 'A temperature sensor sends a 16-bit reading over a serial link clocked at 2 MHz. How long does one reading take, and how many readings per second could the link carry if there were no gaps?',
        steps: [
          'One bit per clock period: $T = 1/2\\text{ MHz} = 0.5\\text{ µs}$.',
          '$t = 16 / 2\\text{ MHz} = 8\\text{ µs}$ per reading.',
          'Back to back: $1 / 8\\text{ µs}$ = 125 000 readings per second.',
        ],
        answer: '8 µs per reading, at most 125 000 readings per second.',
      },
      { type: 'text', md: '## Ring and Johnson counters' },
      {
        type: 'text',
        md:
          'Feed the serial output back to the serial input and the bits circulate forever. Load a single 1 into a 4-stage register and it walks round: 1000, 0100, 0010, 0001, 1000 … This is a **[[Ring counter|ring counter]]**. It has only $n$ states for $n$ flip-flops (a binary counter would have $2^n$), but each state is marked by exactly one output being 1, so no decoder is needed and the outputs never glitch.\n\n' +
          'Invert the bit on its way back and you get a **[[Johnson counter|Johnson counter]]** (twisted ring). Starting from 0000 it fills up with 1s from the left and then empties again: 0000, 1000, 1100, 1110, 1111, 0111, 0011, 0001, back to 0000 — $2n$ states. Neighbouring states differ in one bit, and every state can be decoded with a single 2-input AND gate.',
      },
      {
        type: 'formula',
        tex: R`N_{ring} = n \qquad N_{Johnson} = 2n \qquad N_{binary} = 2^{n}`,
        caption: 'Number of states (modulus) of an n-flip-flop counter',
        where: [['n', 'number of flip-flops'], ['N', 'number of states in the counting cycle']],
      },
      {
        type: 'sim',
        id: 'ring-johnson',
        params: { type: 'johnson', n: 4 },
        caption: 'Ring and Johnson counters. Watch the decoded state outputs on the right: a ring counter needs none, a Johnson counter needs one 2-input AND gate per state. *Start in a wrong state* shows why these counters must be reset at power-up.',
      },
      {
        type: 'compare',
        items: [
          { title: 'Ring counter', md: '* $n$ flip-flops, $n$ states\n* One output high at a time: no decoder\n* Must be loaded with exactly one 1 at start-up\n* Used for sequencing: step 1, step 2, …' },
          { title: 'Johnson counter', md: '* $n$ flip-flops, $2n$ states\n* One bit changes per clock (glitch-free decoding)\n* Each state decoded by one 2-input AND\n* Each output is a square wave at $f_{clk}/2n$' },
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Not self-starting',
        md: 'Of the $2^n$ possible patterns, a ring counter uses only $n$ and a Johnson counter $2n$. If noise or power-up leaves the register in an unused pattern, such as 0101 in a 4-bit Johnson counter, it runs round a **different**, illegal cycle forever. Practical designs reset the counter at start-up or add a small correcting gate.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'You need a counter with 10 states whose outputs can each be decoded with a single 2-input gate. How many flip-flops does a Johnson counter need?',
          answer: 5,
          tolerance: 0,
          calc: '10/2',
          explain: 'A Johnson counter with $n$ flip-flops has $2n$ states: $2n = 10$ gives **5** flip-flops (a ring counter would need 10, a binary counter only 4 but with 4-input decoding).',
        },
      },
      { type: 'text', md: '## The LFSR: pseudo-random bits from a shift register' },
      {
        type: 'text',
        md:
          'Instead of feeding back one stage, feed back the **XOR** of a few chosen stages (the *taps*). The result is a [[LFSR|linear-feedback shift register]]. Its state sequence jumps around in an order that looks random, but it is completely determined by the taps and the starting value (the *seed*).\n\n' +
          'With well-chosen taps an $n$-bit LFSR visits all $2^n - 1$ non-zero states before repeating — a **maximal-length** sequence. The all-zeros state is a trap: XOR of zeros is zero, so the register would stay there forever. The output bit stream of a maximal LFSR has almost exactly as many 1s as 0s and is used to generate test patterns for built-in self-test, to scramble data before transmission, to compute CRC check codes, and as cheap noise for games and audio.',
      },
      {
        type: 'formula',
        tex: R`s_1^{+} = s_a \oplus s_b \oplus \dots \qquad \text{period} \le 2^{n} - 1`,
        caption: 'LFSR: the new bit entering stage 1 is the XOR of the tapped stages; every other stage copies its neighbour',
        where: [['s_1^{+}', 'next value of stage 1'], ['s_a, s_b', 'the tapped stages'], ['n', 'number of stages']],
      },
      {
        type: 'sim',
        id: 'lfsr',
        params: { n: 4 },
        caption: 'A Fibonacci LFSR. Tapped stages are highlighted; click a stage to add or remove a tap. *Run until it repeats* measures the period: with the preset taps it is always $2^n - 1$. The wheel shows all $2^n$ states, visited in a scrambled order.',
      },
      {
        type: 'example',
        title: 'Stepping a 4-bit LFSR',
        problem: 'A 4-stage LFSR takes the XOR of stages 3 and 4 into stage 1 and shifts towards stage 4. It starts at $s_1s_2s_3s_4 = 1000$. Find the next five states.',
        steps: [
          'New bit = $s_3 \\oplus s_4 = 0 \\oplus 0 = 0$; shift: $0100$.',
          'New bit = $0 \\oplus 0 = 0$: $0010$.',
          'New bit = $1 \\oplus 0 = 1$: $1001$.',
          'New bit = $0 \\oplus 1 = 1$: $1100$.',
          'New bit = $0 \\oplus 0 = 0$: $0110$.',
          'Continuing, the register passes through all 15 non-zero states before 1000 comes back.',
        ],
        answer: '0100, 0010, 1001, 1100, 0110 — part of a maximal-length cycle of 15 states.',
      },
      { type: 'text', md: '## More uses, and a register in VHDL and Verilog' },
      {
        type: 'text',
        md:
          '* **Time delay:** an $n$-stage SISO register delays a bit stream by exactly $n$ clock periods ($n / f_{clk}$ seconds).\n' +
          '* **Serial-to-parallel and back:** SIPO and PISO registers sit at both ends of every serial interface. A row of SIPO chips such as the 74HC595 lets a microcontroller drive dozens of LEDs from three pins.\n' +
          '* **Arithmetic:** shifting a binary number left one place doubles it, shifting right halves it (dropping the remainder).\n\n' +
          'In a [[HDL|hardware description language]] a shift is written as a re-arrangement of bits inside a clocked block. The concatenation braces `{ }` describe the wiring, and the synthesis tool builds the multiplexers:',
      },
      {
        type: 'code',
        caption: 'A 4-bit universal shift register: hold, shift right, shift left or load, chosen by s.',
        variants: [
          { lang: 'vhdl', code:
            'library ieee;\n' +
            'use ieee.std_logic_1164.all;\n' +
            '\n' +
            'entity shift4 is\n' +
            '  port (\n' +
            '    clk   : in  std_logic;\n' +
            '    clr   : in  std_logic;  -- synchronous clear\n' +
            '    s     : in  std_logic_vector(1 downto 0);\n' +
            '                            -- 00 hold, 01 right, 10 left, 11 load\n' +
            '    sr_in : in  std_logic;  -- enters q(3) when shifting right\n' +
            '    sl_in : in  std_logic;  -- enters q(0) when shifting left\n' +
            '    d     : in  std_logic_vector(3 downto 0);  -- parallel data\n' +
            '    q     : out std_logic_vector(3 downto 0)\n' +
            '  );\n' +
            'end entity;\n' +
            '\n' +
            'architecture rtl of shift4 is\n' +
            '  signal r : std_logic_vector(3 downto 0) := "0000";\n' +
            'begin\n' +
            '  process (clk)\n' +
            '  begin\n' +
            '    if rising_edge(clk) then\n' +
            '      if clr = \'1\' then\n' +
            '        r <= "0000";\n' +
            '      else\n' +
            '        case s is\n' +
            '          when "00"   => null;                       -- hold\n' +
            '          when "01"   => r <= sr_in & r(3 downto 1); -- right\n' +
            '          when "10"   => r <= r(2 downto 0) & sl_in; -- left\n' +
            '          when others => r <= d;                     -- load\n' +
            '        end case;\n' +
            '      end if;\n' +
            '    end if;\n' +
            '  end process;\n' +
            '  q <= r;\n' +
            'end architecture;' },
          { lang: 'verilog', code:
            'module shift4 (\n' +
            '  input  wire       clk,\n' +
            '  input  wire       clr,     // synchronous clear\n' +
            '  input  wire [1:0] s,       // 00 hold, 01 right, 10 left, 11 load\n' +
            '  input  wire       sr_in,   // enters q[3] when shifting right\n' +
            '  input  wire       sl_in,   // enters q[0] when shifting left\n' +
            '  input  wire [3:0] d,       // parallel data\n' +
            '  output reg  [3:0] q\n' +
            ');\n' +
            '  always @(posedge clk)\n' +
            '    if (clr) q <= 4\'b0000;\n' +
            '    else case (s)\n' +
            '      2\'b00: q <= q;                 // hold\n' +
            '      2\'b01: q <= {sr_in, q[3:1]};   // shift right: q[0] drops out\n' +
            '      2\'b10: q <= {q[2:0], sl_in};   // shift left:  q[3] drops out\n' +
            '      2\'b11: q <= d;                 // parallel load\n' +
            '    endcase\n' +
            'endmodule' },
        ],
      },
      { type: 'text', md: '## Shift-register chips' },
      {
        type: 'text',
        md: 'Outside an FPGA, shift registers come as 8-bit chips. Three of them cover most jobs; a fourth, the 4-bit 74HC194, is the universal shift register described above in a single package:',
      },
      {
        type: 'table',
        caption: 'Common 8-bit shift-register ICs',
        head: ['Chip', 'Type', 'What makes it useful'],
        rows: [
          ['74HC164', 'SIPO', 'Two serial inputs ANDed together (one can act as an enable), asynchronous clear. The outputs change as the bits shift through.'],
          ['74HC165', 'PISO', 'Taking $\\overline{\\text{PL}}$ low copies all eight inputs at once (asynchronously); clock pulses then shift them out of $Q_7$. A serial input lets chips be chained.'],
          ['74HC595', 'SIPO with output latch', 'Bits shift in on SRCLK, but the outputs only change when RCLK copies the whole byte into a second register. Three-state outputs, and a serial output for chaining.'],
        ],
      },
      {
        type: 'text',
        md:
          '* **More outputs from three pins.** A microcontroller clocks 8 bits into a 74HC595 and then pulses RCLK once. Because the outputs are latched, the LEDs or relay drivers never show the bits rippling past. Chain the serial output of one chip into the next and the same three pins drive 16, 24 or more outputs; only the time to shift grows.\n' +
          '* **Many switches into one pin.** The mirror image uses 74HC165s: one pulse on $\\overline{\\text{PL}}$ takes a snapshot of every switch at the same instant, then the bits are clocked out one by one into a single input. Keyboards, DIP-switch banks and game controllers have long been read this way.\n' +
          '* **Driving a stepper motor.** The coils of a four-phase stepper must be energised in turn. A 4-bit register circulating 1100 → 0110 → 0011 → 1001 is exactly that sequence: every clock pulse is one step, and shifting the other way reverses the motor. The register supplies logic levels only; the coil currents go through a driver with flyback diodes (see [Motor drivers](#lesson-motor-drivers)).',
      },
      {
        type: 'keypoints',
        items: [
          'A register is a group of flip-flops with a common clock. A load enable is made with a multiplexer per bit — never by gating the clock.',
          'A shift register passes each bit to the next stage on every clock edge; edge-triggering makes all stages sample at the same instant.',
          'SISO delays, SIPO turns serial into parallel, PISO turns parallel into serial, PIPO is a plain (or shifting) register.',
          R`A universal shift register uses a 4-to-1 multiplexer per stage: $S_1S_0$ = 00 hold, 01 shift right, 10 shift left, 11 load.`,
          R`Serial transfer needs one data wire but $n$ clock periods: $t = n / f_{clk}$.`,
          R`Ring counter: $n$ states, no decoding. Johnson counter: $2n$ states, 2-input AND decoding. Both must be reset into a legal state.`,
          R`An LFSR feeds back the XOR of tapped stages; good taps give $2^n - 1$ states. All zeros is a trap.`,
          'Chips: 74HC164 (SIPO), 74HC165 (PISO with parallel load), 74HC595 (SIPO with an output latch). Chained, they expand outputs or inputs from a few microcontroller pins.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Why is a load enable usually built with a multiplexer in front of each D input instead of an AND gate in the clock line?',
        choices: [
          'Gating the clock delays it and can create false clock edges',
          'Multiplexers are faster than AND gates',
          'An AND gate cannot pass a clock signal',
          'Flip-flops have no clock input',
        ],
        answer: 0,
        explain: 'The gate adds delay (skew) to this register’s clock and, if the enable changes while the clock is high, produces glitches that look like edges. The multiplexer leaves the clock alone and simply recirculates the stored bit.',
      },
      {
        type: 'text',
        q: 'A 4-bit shift-right register starts at $Q_3Q_2Q_1Q_0 = 0000$. The serial input receives 1, 1, 0 before three successive clock edges. What does the register hold after the third edge? (Write the four bits $Q_3Q_2Q_1Q_0$.)',
        answer: ['0110', '0 1 1 0', '01 10'],
        explain: 'Edge 1: 1000. Edge 2: 1100. Edge 3: the 0 enters $Q_3$ → **0110**.',
      },
      {
        type: 'numeric',
        q: 'How long does it take to shift 32 bits through a serial link clocked at 4 MHz?',
        answer: 8e-6,
        unit: 's',
        calc: '32/4e6',
        explain: '$t = n / f = 32 / 4\\text{ MHz} = 8\\text{ µs}$.',
      },
      {
        type: 'match',
        q: 'Match each shift-register type with a typical use.',
        pairs: [
          ['SISO', 'delay a bit stream by n clocks'],
          ['SIPO', 'receive serial data as a parallel word'],
          ['PISO', 'send a parallel word over one wire'],
          ['PIPO', 'hold a word (or multiply it by 2 with a shift)'],
        ],
        explain: 'The letters say how data goes in and comes out: serial or parallel.',
      },
      {
        type: 'tf',
        q: 'A Johnson counter made of 4 flip-flops counts through 8 states.',
        answer: true,
        explain: 'A Johnson (twisted-ring) counter has $2n$ states: 0000, 1000, 1100, 1110, 1111, 0111, 0011, 0001.',
      },
      {
        type: 'mcq',
        q: 'A universal shift register uses $S_1S_0 = 00$ hold, 01 shift right, 10 shift left, 11 load. Which input does the multiplexer of stage $Q_1$ pass when $S_1S_0 = 10$?',
        choices: ['$Q_0$', '$Q_2$', '$Q_1$', '$D_1$'],
        answer: 0,
        explain: 'Shift left moves bits from $Q_0$ towards $Q_3$, so each stage takes the bit of its **right** neighbour: stage 1 takes $Q_0$.',
      },
      {
        type: 'multi',
        q: 'Which statements about a maximal-length 5-bit LFSR are true? Select all that apply.',
        choices: [
          'It repeats after 31 clocks',
          'The all-zeros state must be avoided',
          'Its next state is a random choice made by the hardware',
          'The feedback is the XOR of some of the stages',
        ],
        answer: [0, 1, 3],
        explain: '$2^5 - 1 = 31$ non-zero states; all zeros would stay zero. The sequence only *looks* random: it is fixed by the taps and the seed.',
      },
      {
        type: 'order',
        q: 'A byte is sent from a PISO register to a SIPO register over one wire. Put the events in order.',
        items: [
          'The transmitter loads the byte in parallel',
          'Bit 0 appears on the data wire',
          'The next clock edge: the receiver captures bit 0 while the transmitter puts bit 1 out',
          'After eight shift edges the receiver holds the byte in parallel',
        ],
        explain: 'Load, then one bit per edge. Both registers use the same edge, so the receiver always samples a bit that has been on the wire for a whole clock period.',
      },
      {
        type: 'numeric',
        q: 'A ring counter must step through 12 states. How many flip-flops does it need?',
        answer: 12,
        tolerance: 0,
        explain: 'A ring counter has as many states as flip-flops: **12**. (A Johnson counter would need 6, a binary counter 4.)',
      },
      { type: 'gen', exercise: 'shift-register-contents' },
      {
        type: 'mcq',
        q: 'Why does the 74HC595 have a storage register clocked by RCLK as well as its shift register?',
        choices: [
          'So that its outputs change once, all together, after the new byte has been shifted in completely',
          'So that it can shift left as well as right',
          'So that it can count in binary',
          'So that its serial output can be read while it is being loaded',
        ],
        answer: 0,
        explain: 'Without the latch (as in the 74HC164) the outputs show every intermediate pattern while bits shift through — a visible flicker on LEDs, and false commands to relays or motors. The 595 shifts behind the scenes and copies the finished byte to its outputs with one RCLK pulse.',
      },
    ],
  });
})();
