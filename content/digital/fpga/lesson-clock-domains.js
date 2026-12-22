/* HDL & FPGA design — lesson: Crossing clock domains */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.fpgaKit.svg;
  const A = 'var(--c-analog)', B = 'var(--c-field)', INK = 'var(--c-ink)', MUT = 'var(--c-muted)';

  const xor = (x, y, r) => S.circle(x, y, r, { fill: 'var(--c-panel)' }) + S.line([[x - r, y], [x + r, y]], { width: 1.4 }) + S.line([[x, y - r], [x, y + r]], { width: 1.4 });

  /* Toggle (pulse) synchronizer: a toggle flip-flop in domain A, three flip-flops and an XOR in domain B. */
  function toggleFig(narrow) {
    const W = narrow ? 360 : 640, H = narrow ? 300 : 190;
    let s = S.open(W, H, 'Toggle synchronizer. In domain A, an XOR of the pulse with the toggle flip-flop output feeds the toggle flip-flop, so each pulse flips its level. In domain B, two flip-flops synchronize that level, a third flip-flop delays it by one clock, and an XOR of the last two produces a one-clock pulse for every change.');
    const ffW = 52, ffH = 56;
    // domain A part
    const ax = narrow ? 70 : 92, ay = narrow ? 60 : 70;
    s += S.rect(narrow ? 10 : 14, narrow ? 24 : 22, narrow ? 200 : 196, narrow ? 112 : 150, { rx: 10, fill: 'var(--c-analog)', opacity: 0.06, color: A, width: 1, dash: '5 4' });
    s += S.text(narrow ? 20 : 24, narrow ? 40 : 40, 'domain A', { size: 11, weight: 700, color: A });
    s += S.text(narrow ? 16 : 20, ay + 15, 'pulse_a', { size: 10.5, mono: true, color: A });
    s += S.line([[narrow ? 16 : 20, ay + 22], [ax - 10, ay + 22]], { width: 1.4 });
    s += xor(ax, ay + 22, 10);
    const t = S.ff(ax + 30, ay, ffW, ffH, { label: 'toggle' });
    s += t.svg + S.line([[ax + 10, ay + 22], [ax + 18, ay + 22], [ax + 18, t.d[1]], t.d], { width: 1.4 });
    s += S.line([t.q, [t.q[0] + 14, t.q[1]], [t.q[0] + 14, ay + ffH + 16], [ax, ay + ffH + 16], [ax, ay + 32]], { width: 1.4 });
    s += S.line([[ax + 20, t.clk[1]], t.clk], { color: A, width: 1.3 }) + S.text(ax + 16, t.clk[1] + 4, 'clk_a', { size: 9.5, anchor: 'end', color: A });
    // domain B part
    const bx = narrow ? 30 : 250, by = narrow ? 196 : 70;
    s += S.rect(narrow ? 10 : 230, narrow ? 156 : 22, narrow ? 340 : 396, narrow ? 132 : 150, { rx: 10, fill: 'var(--c-field)', opacity: 0.06, color: B, width: 1, dash: '5 4' });
    s += S.text(narrow ? 340 : 240, narrow ? 274 : 40, 'domain B', { size: 11, weight: 700, color: B, anchor: narrow ? 'end' : 'start' });
    const gapF = narrow ? 76 : 86;
    const f = [0, 1, 2].map((i) => S.ff(bx + i * gapF, by, ffW, ffH, { label: ['sync 1', 'sync 2', 'delay'][i] }));
    f.forEach((p) => (s += p.svg));
    // level from A into sync 1
    const lvlStart = [t.q[0] + 14, t.q[1]];
    if (narrow) s += S.line([lvlStart, [t.q[0] + 30, t.q[1]], [t.q[0] + 30, by - 26], [bx - 14, by - 26], [bx - 14, f[0].d[1]], f[0].d], { width: 1.6, color: INK });
    else s += S.line([lvlStart, [bx - 14, t.q[1]], [bx - 14, f[0].d[1]], f[0].d], { width: 1.6, color: INK });
    s += S.text(narrow ? t.q[0] + 36 : bx - 50, narrow ? by - 32 : t.q[1] - 6, 'level', { size: 10, color: MUT });
    s += S.line([f[0].q, f[1].d], { width: 1.4 }) + S.line([f[1].q, f[2].d], { width: 1.4 });
    f.forEach((p) => (s += S.line([[p.clk[0] - 10, by + ffH + 18], [p.clk[0] - 10, p.clk[1]], p.clk], { color: B, width: 1.3 })));
    s += S.line([[f[0].clk[0] - 10, by + ffH + 18], [f[2].clk[0] - 10, by + ffH + 18]], { color: B, width: 1.3 });
    s += S.text(f[0].clk[0] - 6, by + ffH + 32, 'clk_b', { size: 9.5, color: B });
    // XOR of sync 2 and delay
    const xx = f[2].q[0] + (narrow ? 18 : 30), xy = by + ffH / 2 + 8;
    s += S.line([[f[1].q[0] + 10, f[1].q[1]], [f[1].q[0] + 10, by - 24], [xx, by - 24], [xx, xy - 10]], { width: 1.3 });
    s += S.dot(f[1].q[0] + 10, f[1].q[1]);
    s += S.line([f[2].q, [xx - 18, f[2].q[1]], [xx - 18, xy], [xx - 10, xy]], { width: 1.3 });
    s += xor(xx, xy, 10);
    if (narrow) s += S.path([[xx, xy + 10], [xx, xy + 34]], { width: 1.4 }) + S.text(xx - 4, xy + 46, 'pulse_b', { size: 10.5, mono: true, color: B, anchor: 'end' });
    else s += S.path([[xx + 10, xy], [xx + 40, xy]], { width: 1.4 }) + S.text(xx + 14, xy + 18, 'pulse_b', { size: 10.5, mono: true, color: B });
    return s + S.close();
  }

  /* Four-phase req/ack handshake. */
  function handshakeFig() {
    const W = 360, H = 230, x0 = 92, sw = 22;
    let s = S.open(W, H, 'Four-phase handshake. The sender puts the data on the bus, then raises req. Two receiver clocks later the receiver sees req, captures the data and raises ack. Two sender clocks later the sender sees ack and lowers req; then the receiver lowers ack, and the sender may change the data for the next word.');
    const rows = [
      ['data (A)', null],
      ['req (A)', [0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0]],
      ['req seen in B', [0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0]],
      ['ack (B)', [0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0]],
      ['ack seen in A', [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0]],
    ];
    const cols = [A, A, B, B, A];
    rows.forEach(([n, lv], i) => {
      const y = 22 + i * 36;
      s += S.text(8, y + 14, n, { size: 10.5, color: cols[i] });
      if (lv) s += S.wave(x0, y, 18, sw, lv, { color: cols[i] });
      else s += S.bus(x0, y, 18, sw, ['', '', '', '', '', '', '', '', '', '', '', ''].map((v, k) => (k < 11 ? 'word 1' : null)), { color: A, size: 10 });
    });
    const mk = (k, label, y) => S.text(x0 + k * sw + sw / 2, y, label, { size: 10, anchor: 'middle', weight: 700, color: MUT });
    s += mk(1, '1', 210) + mk(4, '2', 210) + mk(7, '3', 210) + mk(10, '4', 210);
    [1, 4, 7, 10].forEach((k) => (s += S.line([[x0 + k * sw, 20], [x0 + k * sw, 196]], { color: MUT, width: 0.8, dash: '2 3' })));
    s += S.text(x0 + 6 * sw, 226, 'four phases: req↑, ack↑, req↓, ack↓', { size: 10.5, anchor: 'middle', color: MUT, weight: 500 });
    return s + S.close();
  }

  /* Reset synchronizer: asynchronous assertion, synchronous release. */
  function resetFig() {
    const W = 360, H = 170;
    let s = S.open(W, H, 'Reset synchronizer: two flip-flops whose asynchronous clear inputs are driven by the incoming reset. The first flip-flop has its D input tied to 1. When reset is asserted both outputs go low at once; when it is released, a 1 passes through the two flip-flops on the next two clock edges, so the synchronized reset is released in step with the clock.');
    const f1 = S.ff(96, 40, 56, 60, { label: 'r1' }), f2 = S.ff(206, 40, 56, 60, { label: 'r2' });
    s += f1.svg + f2.svg;
    s += S.text(60, f1.d[1] + 4, "'1'", { size: 11, mono: true, anchor: 'end' }) + S.line([[64, f1.d[1]], f1.d], { width: 1.4 });
    s += S.line([f1.q, f2.d], { width: 1.4 });
    s += S.path([f2.q, [338, f2.q[1]]], { width: 1.6 }) + S.text(336, f2.q[1] - 8, 'rst_n_sync', { size: 10.5, anchor: 'end', mono: true, color: 'var(--c-good)' });
    // async clear inputs from the bottom
    s += S.line([[124, 100], [124, 128]], { width: 1.3, color: 'var(--c-bad)' }) + S.line([[234, 100], [234, 128]], { width: 1.3, color: 'var(--c-bad)' });
    s += S.circle(124, 103, 3, { color: 'var(--c-bad)' }) + S.circle(234, 103, 3, { color: 'var(--c-bad)' });
    s += S.line([[16, 128], [234, 128]], { width: 1.3, color: 'var(--c-bad)' }) + S.text(16, 144, 'rst_n_in (asynchronous)', { size: 10.5, mono: true, color: 'var(--c-bad)' });
    s += S.line([[80, f1.clk[1]], f1.clk], { color: B, width: 1.3 }) + S.line([[190, f2.clk[1]], f2.clk], { color: B, width: 1.3 });
    s += S.line([[80, 114], [190, 114]], { color: B, width: 1.3 }) + S.line([[80, 114], [80, f1.clk[1]]], { color: B, width: 1.3 }) + S.line([[190, 114], [190, f2.clk[1]]], { color: B, width: 1.3 });
    s += S.text(76, f1.clk[1] + 4, 'clk', { size: 10, anchor: 'end', color: B });
    s += S.text(16, 18, 'assert at once (clear inputs) · release on a clock edge', { size: 10.5, color: MUT, weight: 500 });
    return s + S.close();
  }

  EL.lesson({
    id: 'clock-domains',
    subcategory: 'hdl-fpga',
    title: 'Crossing clock domains',
    summary: 'Why designs have several clocks and how to move signals between them safely: two-flip-flop synchronizers and their MTBF, why buses must not be synchronized bit by bit, Gray code, pulse and handshake synchronizers, asynchronous FIFOs and reset synchronizers.',
    level: 'advanced',
    minutes: 55,
    objectives: [
      'Explain why a signal from another clock domain must be synchronized, and calculate the MTBF of a 2- and 3-stage synchronizer',
      'Explain why a multi-bit value must not be synchronized bit by bit, and how Gray code makes a counter safe to cross',
      'Choose between a level synchronizer, a toggle (pulse) synchronizer, a req/ack handshake and an asynchronous FIFO',
      'Work out the full and empty conditions of an asynchronous FIFO from its Gray-coded pointers, and size its depth for a burst',
      'Build a reset synchronizer that asserts asynchronously and releases synchronously',
    ],
    references: [
      { book: 'merrick', where: 'Chapter 7 (crossing clock domains) and Chapter 6 (FIFOs)' },
      { book: 'brown', where: 'Chapter 7, section 7.8 Clock synchronization and timing issues (7.8.3 asynchronous inputs to flip-flops)' },
    ],
    tags: ['clock domain', 'CDC', 'metastability', 'synchronizer', 'MTBF', 'Gray code', 'toggle synchronizer', 'handshake', 'asynchronous FIFO', 'reset synchronizer'],
    blocks: [
      {
        type: 'text',
        md:
          'Two people on opposite banks of a river pass notes using a rope and a basket. Neither watches the other; each checks the basket when it suits them. A single "yes/no" flag on the basket works well. A note torn into eight strips, each sent separately, does not — the reader may get half of the old note and half of the new one.\n\n' +
          'Every signal that travels from one [[Clock domain|clock domain]] to another has the same problem. A design gets several domains quickly: the system clock, a 125 MHz Ethernet clock, a pixel clock, a clock recovered by a SerDes, the clock of an ADC. Inside one domain [static timing analysis](#lesson-synthesis-timing) guarantees every path. Between two unrelated clocks it cannot — the edges slide past each other, and sooner or later data changes right at a capturing edge. This lesson is the toolbox for [[Clock domain crossing|clock domain crossings]] (CDC).',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Related or unrelated?',
        md: 'Two clocks made by the same PLL from the same input (say 100 MHz and 50 MHz) are **related**: their edges keep a fixed relationship and timing analysis can check paths between them. Clocks from different oscillators, or with no simple ratio, are **asynchronous** to each other. Everything in this lesson is about the asynchronous case — and treating related clocks as asynchronous is always safe, never the other way around.',
      },
      { type: 'text', md: '## One bit: the synchronizer and its MTBF' },
      {
        type: 'text',
        md:
          'You met [[Metastability|metastability]] in [Setup, hold and metastability](#lesson-sequential-timing): if the input of a flip-flop changes inside a tiny window around the clock edge, the flip-flop can hang between 0 and 1 for a while before it falls one way. How long it hangs is random: the closer the change was to the edge, the longer — and the probability of still being undecided after a time $t$ falls off as $e^{-t/\\tau}$.\n\n' +
          'The cure is time. A [[Synchronizer|two-flip-flop synchronizer]] lets the first flip-flop go metastable if it must, and gives it a whole clock period to settle before the second flip-flop looks at it. Only the second flip-flop’s output is used. A third flip-flop adds another period.',
      },
      {
        type: 'formula',
        tex: R`\text{MTBF} = \frac{e^{\,t_r/\tau}}{T_w \cdot f_{clk} \cdot f_{data}} \qquad t_r \approx (n-1)\left(T - t_{cq} - t_{su}\right)`,
        caption: 'Mean time between synchronizer failures, for n flip-flops in series with nothing between them',
        where: [
          ['t_r', 'resolution time: how long the first flip-flop may stay undecided before the next one samples it'],
          ['\\tau', 'resolution time constant of the flip-flop (tens of picoseconds in modern FPGAs)'],
          ['T_w', 'width of the window in which a data change can cause metastability'],
          ['f_{clk}', 'frequency of the receiving clock; $T = 1/f_{clk}$'],
          ['f_{data}', 'how often the incoming signal changes'],
          ['n', 'number of flip-flops in the synchronizer'],
        ],
      },
      {
        type: 'sim',
        id: 'cdc-synchronizer',
        params: { mode: 'bit' },
        caption: 'A synchronizer in slow motion and at full speed. The waveform replays the latest metastable event; the counters run 200,000 clock cycles a second. These flip-flops are deliberately slow so failures are frequent — compare the measured MTBF with the formula, then add a second and third stage.',
      },
      {
        type: 'example',
        title: 'Two stages or three?',
        problem: 'A 500 MHz design receives an asynchronous signal that changes 50 million times a second. The flip-flops have $\\tau$ = 0.08 ns and $T_w$ = 0.05 ns, and $t_{cq} + t_{su}$ = 0.5 ns. Find the MTBF with two and with three flip-flops. (Illustrative numbers — vendors publish theirs, and many tools compute MTBF for you.)',
        steps: [
          '$T = 1/500\\text{ MHz} = 2$ ns. Denominator: $T_w f_{clk} f_{data} = 0.05 \\times 10^{-9} \\times 5 \\times 10^{8} \\times 5 \\times 10^{7} = 1.25 \\times 10^{6}\\ \\text{s}^{-1}$.',
          'Two flip-flops: $t_r = 2 - 0.5 = 1.5$ ns, $t_r/\\tau = 18.75$, $e^{18.75} \\approx 1.39 \\times 10^{8}$. MTBF $\\approx 1.39 \\times 10^{8} / 1.25 \\times 10^{6} \\approx$ **111 s** — a failure every two minutes!',
          'Three flip-flops: $t_r = 2 \\times 1.5 = 3$ ns, $t_r/\\tau = 37.5$, $e^{37.5} \\approx 1.93 \\times 10^{16}$. MTBF $\\approx 1.55 \\times 10^{10}$ s $\\approx$ **490 years**.',
          'But a product ships in thousands: 10,000 boards together see a failure every $490/10,000$ years $\\approx$ 18 days. At this clock rate a fourth stage ($t_r = 4.5$ ns, MTBF $\\approx 7 \\times 10^{10}$ years) or a slower synchronizer clock is the right call.',
        ],
        answer: 'About 111 s with two stages, about 490 years with three',
      },
      {
        type: 'text',
        md:
          'Three practical rules follow from the formula:\n\n' +
          '* **Nothing between the synchronizer flip-flops.** Any logic there eats into $t_r$, and $t_r$ sits in an exponent.\n' +
          '* **Keep them close together.** Tools let you mark synchronizer registers so the placer keeps them side by side and does not merge or retime them, and so CDC checking tools recognize them.\n' +
          '* **Each crossing signal gets one synchronizer, in one place.** Synchronize a signal in two places and the two copies may disagree for a cycle.\n\n' +
          'The price is **latency**, and it is not a fixed number of clocks. A change on the input is caught by the first flip-flop at the next clock edge — anything from zero to one period away — and reaches the output one edge after that: **between one and two periods** of the receiving clock (one more for each extra flip-flop). If the change lands inside the metastability window the first flip-flop may settle on the old value, and the change simply arrives one clock later. Logic in domain B must therefore never count on *which* clock a crossing signal arrives in.',
      },
      {
        type: 'code',
        caption: 'A two-flip-flop synchronizer. Only `sync_out` may be used in domain B; it follows `async_in` one to two clock-B periods later.',
        variants: [
          { lang: 'vhdl', mark: [18, 19], code: 'library ieee;\nuse ieee.std_logic_1164.all;\n\nentity sync2 is\n  port (\n    clk_b    : in  std_logic;  -- clock of the receiving domain\n    async_in : in  std_logic;  -- level from another clock domain\n    sync_out : out std_logic   -- safe to use in domain B\n  );\nend entity;\n\narchitecture rtl of sync2 is\n  signal meta, stable : std_logic := \'0\';\nbegin\n  process (clk_b)\n  begin\n    if rising_edge(clk_b) then\n      meta   <= async_in;  -- may go metastable: nothing else may read it\n      stable <= meta;      -- has a whole clock period to settle\n    end if;\n  end process;\n  sync_out <= stable;\nend architecture;' },
          { lang: 'verilog', mark: [9, 10], code: 'module sync2 (\n  input  wire clk_b,     // clock of the receiving domain\n  input  wire async_in,  // level from another clock domain\n  output wire sync_out   // safe to use in domain B\n);\n  reg meta = 1\'b0, stable = 1\'b0;\n\n  always @(posedge clk_b) begin\n    meta   <= async_in;  // may go metastable: nothing else may read it\n    stable <= meta;      // has a whole clock period to settle\n  end\n\n  assign sync_out = stable;\nendmodule' },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Adding a third flip-flop to a synchronizer adds one clock period to the resolution time. What does that do to the MTBF?',
          choices: ['Multiplies it by $e^{(T - t_{cq} - t_{su})/\\tau}$ — usually an enormous factor', 'Doubles it', 'Adds one clock period to it', 'Nothing: only the first flip-flop can go metastable'],
          answer: 0,
          explain: 'The resolution time sits in the exponent, so every extra period multiplies the MTBF by $e^{(T - t_{cq} - t_{su})/\\tau}$ — in the example $e^{18.75} \\approx 10^{8}$.',
        },
      },
      { type: 'text', md: '## Many bits: never one synchronizer per bit' },
      {
        type: 'text',
        md:
          'Suppose a 4-bit counter in domain A is read in domain B, each bit through its own synchronizer. When the counter goes from 7 to 8 — `0111` to `1000` — all four bits change at once. The four wires have slightly different delays, and each synchronizer independently decides whether its bit was "before" or "after" the change. Domain B can read `1111`, `0000`, `1010`… — values the counter never held. Synchronizers make each bit *clean*; they cannot make the bits *agree*.\n\n' +
          'The fix for counters is [[Gray code]]: consecutive values differ in exactly **one** bit. If only one bit is changing at the moment of sampling, whichever way its synchronizer decides, B reads either the old value or the new one — both of which the counter really held.',
      },
      {
        type: 'formula',
        tex: R`g = b \oplus (b \gg 1) \qquad b_{n-1} = g_{n-1}, \quad b_i = b_{i+1} \oplus g_i`,
        caption: 'Binary to Gray code (one XOR per bit) and back (a chain of XORs from the top bit down)',
        where: [
          ['b', 'binary value, bits $b_{n-1} \\dots b_0$'],
          ['g', 'Gray-coded value'],
          ['\\gg 1', 'shift right by one place'],
        ],
      },
      {
        type: 'sim',
        id: 'cdc-synchronizer',
        params: { mode: 'bus' },
        caption: 'A 3-bit counter crossing bit by bit. In binary about one sample in eight is a value the counter never held; switch to Gray and press Run 10,000 samples.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Gray code only helps counters',
        md: 'Gray code works because the value changes **by one step at a time**. A general data word — an ADC sample, a register setting — can change in any number of bits at once. For those, use a handshake or a FIFO (below), which keep the data stable while it is captured.',
      },
      { type: 'text', md: '## Pulses: fast to slow and slow to fast' },
      {
        type: 'text',
        md:
          'A synchronizer samples a *level*. A **slow → fast** crossing is easy: a level held for one slow period is seen by several fast edges. Keep any pulse at least about one and a half destination periods wide and it cannot slip between two edges.\n\n' +
          'A **fast → slow** pulse is the danger: a pulse one fast period wide often falls entirely between two slow edges and is simply lost. A [[Pulse synchronizer|pulse (toggle) synchronizer]] fixes it by turning each pulse into a *change of level*: in domain A, every pulse flips a toggle flip-flop; domain B synchronizes that level and detects each change with a third flip-flop and an XOR, producing one destination-clock pulse per source pulse.',
      },
      { type: 'figure', svg: toggleFig(false), svgNarrow: toggleFig(true), caption: 'Toggle synchronizer. A pulse in A becomes a level change; B synchronizes the level and turns each change back into a one-clock pulse.' },
      {
        type: 'text',
        md:
          'The toggle synchronizer has one condition: two pulses must not arrive closer together than the receiver can see. If the level changes twice between two B edges, the two changes cancel and both pulses vanish. Allowing for a sample that resolves late, keep pulses at least about **two destination periods** apart — or use a handshake, which enforces the spacing.',
      },
      {
        type: 'sim',
        id: 'cdc-synchronizer',
        params: { mode: 'pulse' },
        caption: 'Pulses from a fast clock A into a slow clock B (2.6 times slower). Compare the plain synchronizer with the toggle synchronizer, then reduce the spacing to two A periods.',
      },
      { type: 'text', md: '## Handshakes: a word at a time' },
      {
        type: 'text',
        md:
          'To move a multi-bit word that can change arbitrarily, keep the word **stable** while the other side captures it, and synchronize only a single control bit. A [[Handshake synchronizer|req/ack handshake]]:\n\n' +
          '1. The sender puts the word on the data lines and then raises **req**.\n' +
          '2. The receiver synchronizes req; when it sees it high, the data has long been stable, so it captures the word directly — no synchronizer on the data — and raises **ack**.\n' +
          '3. The sender synchronizes ack, sees it high, and lowers req.\n' +
          '4. The receiver sees req low and lowers ack; when the sender sees ack low, it may present the next word.',
      },
      { type: 'figure', svg: handshakeFig(), caption: 'Four-phase handshake. Each arrow between domains costs about two clocks of the receiving side, so one word takes several clocks of each domain.' },
      {
        type: 'text',
        md:
          'A handshake is robust and works for any clock ratio, but it is slow: each word waits for four synchronizations. It suits configuration values, commands and occasional results. A **two-phase** variant toggles req and ack instead of returning them to zero and halves the wait. For a stream of data you need a FIFO.',
      },
      { type: 'text', md: '## The asynchronous FIFO' },
      {
        type: 'text',
        md:
          'An [[Asynchronous FIFO|asynchronous FIFO]] combines everything above. The storage is a dual-port RAM — exactly what a [block RAM](#lesson-fpga-architecture) offers — written with clock W and read with clock R. Each side keeps its own pointer:\n\n' +
          '* The **write pointer** lives in domain W; it is kept in Gray code and crosses to domain R through a two-flip-flop synchronizer.\n' +
          '* The **read pointer** lives in domain R and crosses to W the same way.\n' +
          '* The pointers have **one more bit** than the address: for a depth of 8, 3 address bits plus a *wrap* bit, which tells "the writer is one whole lap ahead" (full) from "both are at the same place" (empty).\n\n' +
          'Each flag is computed in the domain that needs it, from its own pointer and the synchronized copy of the other:',
      },
      {
        type: 'formula',
        tex: R`\text{empty} = \left( g_{rd} = g_{wr,sync} \right) \qquad \text{full} = \left( g_{wr} = \overline{g_{rd,sync}[n{:}n-1]}\ g_{rd,sync}[n-2{:}0] \right)`,
        caption: 'Flags from Gray-coded pointers of n + 1 bits: empty when equal; full when equal except that the top two bits are inverted',
        where: [
          ['g_{rd},\\ g_{wr}', 'read and write pointers in Gray code, in their own domains'],
          ['g_{wr,sync}', 'the write pointer after two flip-flops in the read domain'],
          ['g_{rd,sync}', 'the read pointer after two flip-flops in the write domain'],
        ],
      },
      {
        type: 'text',
        md:
          'Why invert two bits? In binary, "full" means the pointers differ only in the wrap bit: the writer is exactly one lap (8 words) ahead. Gray code reflects the lower half of its sequence into the upper half, so a value and the value 8 steps later differ in the **top two** Gray bits and agree in the rest.\n\n' +
          'The synchronized pointers are always a couple of cycles old — and that is safe. An old write pointer makes the reader think there is *less* data than there is (empty stays high a little too long); an old read pointer makes the writer think there is *less* room (full stays high a little too long). The flags are **pessimistic**, never optimistic: the FIFO may pause briefly, but it never reads an empty slot or overwrites an unread word.',
      },
      {
        type: 'table',
        caption: 'Pointers of a depth-8 FIFO (4 bits). Values 8 apart differ only in the top two Gray bits.',
        head: ['Pointer', 'Binary', 'Gray', '', 'Pointer', 'Binary', 'Gray'],
        rows: [
          ['0', '`0000`', '`0000`', '', '8', '`1000`', '`1100`'],
          ['1', '`0001`', '`0001`', '', '9', '`1001`', '`1101`'],
          ['2', '`0010`', '`0011`', '', '10', '`1010`', '`1111`'],
          ['3', '`0011`', '`0010`', '', '11', '`1011`', '`1110`'],
          ['4', '`0100`', '`0110`', '', '12', '`1100`', '`1010`'],
          ['5', '`0101`', '`0111`', '', '13', '`1101`', '`1011`'],
          ['6', '`0110`', '`0101`', '', '14', '`1110`', '`1001`'],
          ['7', '`0111`', '`0100`', '', '15', '`1111`', '`1000`'],
        ],
      },
      {
        type: 'sim',
        id: 'async-fifo',
        caption: 'Words flow from clock W to clock R. Watch each pointer cross in Gray code through two flip-flops and the flags form. Then send the pointers in binary and run 10,000 cycles: a bad sample eventually makes the reader trust a word count that is too large.',
      },
      {
        type: 'example',
        title: 'Is the FIFO full?',
        problem: 'In a depth-8 FIFO the write pointer is 12 and the synchronized read pointer (in the write domain) is 4. Show that full is set, using the Gray codes.',
        steps: [
          'Gray code of 12: $1100 \\oplus 0110 = 1010$. Gray code of 4: $0100 \\oplus 0010 = 0110$.',
          'Invert the top two bits of the read pointer’s Gray code: $0110 \\to 1010$.',
          'That equals the write pointer’s Gray code $1010$, so **full = 1**.',
          'Check in binary: $12 - 4 = 8$ words written and not read — exactly the depth.',
        ],
        answer: 'Full: 1010 = 1010',
      },
      {
        type: 'check',
        question: {
          type: 'text',
          q: 'A depth-8 FIFO (4-bit pointers) has written 13 words. What is the write pointer in Gray code? (4 bits)',
          answer: ['1011'],
          explain: '$13 = 1101_2$; $1101 \\oplus 0110 = 1011$.',
        },
      },
      {
        type: 'text',
        md:
          '**How deep?** A FIFO absorbs the difference between how fast data arrives and how fast it leaves. If a burst of $B$ words arrives at $f_{wr}$ while the reader takes one word per cycle at $f_{rd} < f_{wr}$, then by the end of the burst the reader has taken only a fraction $f_{rd}/f_{wr}$ of it:',
      },
      {
        type: 'formula',
        tex: R`D \ge B\left(1 - \frac{f_{rd}}{f_{wr}}\right)`,
        caption: 'Minimum FIFO depth for a burst, when the reader reads one word every clock (add a few words for the synchronizer delay, then round up to a power of two)',
        where: [
          ['D', 'FIFO depth in words'],
          ['B', 'burst length in words'],
          ['f_{wr},\\ f_{rd}', 'write and read word rates'],
        ],
      },
      {
        type: 'example',
        title: 'Sizing a FIFO',
        problem: 'A camera interface writes bursts of 512 words at 200 MHz; the processing side reads one word per clock at 125 MHz. How deep must the FIFO be?',
        steps: [
          'The burst lasts $512 / 200\\text{ MHz} = 2.56\\ \\mu$s. In that time the reader takes $2.56\\ \\mu\\text{s} \\times 125\\text{ MHz} = 320$ words.',
          'Left over: $512 - 320 = 192$ words $= 512 \\times (1 - 125/200)$.',
          'Add a few words for the pointer synchronization delay and round up to a power of two: **256 words**. At 32 bits per word that is 8 Kbit — one 18 Kbit block RAM.',
        ],
        answer: 'At least 192 words; use 256',
      },
      { type: 'text', md: '## Resets need synchronizing too' },
      {
        type: 'text',
        md:
          'A reset button or a PLL’s *locked* signal is asynchronous to every clock. **Asserting** reset asynchronously is fine: every flip-flop goes to its reset state, whatever the clock is doing. **Releasing** it asynchronously is not: if the release lands near a clock edge, some flip-flops leave reset on this edge and some on the next — a state machine can start in an impossible state, or one half of a counter starts a cycle before the other.\n\n' +
          'A [[Reset synchronizer|reset synchronizer]] gives you both: it asserts at once and releases on a clock edge. Each clock domain needs its own.',
      },
      { type: 'figure', svg: resetFig(), caption: 'Reset synchronizer: the incoming reset clears both flip-flops at once; on release, a 1 passes through them on two clock edges, so the design leaves reset in step with its clock.' },
      {
        type: 'code',
        caption: 'Reset synchronizer: asynchronous assertion, synchronous de-assertion (active-low).',
        variants: [
          { lang: 'vhdl', mark: [17, 18, 19, 20, 21, 22], code: 'library ieee;\nuse ieee.std_logic_1164.all;\n\nentity rst_sync is\n  port (\n    clk        : in  std_logic;\n    rst_n_in   : in  std_logic;  -- asynchronous, active-low, from a pin or a PLL\n    rst_n_sync : out std_logic   -- asserts at once, releases on a clock edge\n  );\nend entity;\n\narchitecture rtl of rst_sync is\n  signal r1, r2 : std_logic := \'0\';\nbegin\n  process (clk, rst_n_in)\n  begin\n    if rst_n_in = \'0\' then        -- assert: immediately, no clock needed\n      r1 <= \'0\';\n      r2 <= \'0\';\n    elsif rising_edge(clk) then   -- release: a \'1\' marches through two flops\n      r1 <= \'1\';\n      r2 <= r1;\n    end if;\n  end process;\n  rst_n_sync <= r2;\nend architecture;' },
          { lang: 'verilog', mark: [9, 10, 11, 12, 13, 14], code: 'module rst_sync (\n  input  wire clk,\n  input  wire rst_n_in,    // asynchronous, active-low reset from a pin or a PLL\n  output wire rst_n_sync   // asserts at once, releases on a clock edge\n);\n  reg r1 = 1\'b0, r2 = 1\'b0;\n\n  always @(posedge clk or negedge rst_n_in) begin\n    if (!rst_n_in) begin   // assert: immediately, no clock needed\n      r1 <= 1\'b0;\n      r2 <= 1\'b0;\n    end else begin         // release: a 1 marches through two flops\n      r1 <= 1\'b1;\n      r2 <= r1;\n    end\n  end\n\n  assign rst_n_sync = r2;\nendmodule' },
        ],
      },
      { type: 'text', md: '## Choosing a technique' },
      {
        type: 'table',
        caption: 'Which crossing for which signal',
        head: ['What crosses', 'Technique', 'Watch out for'],
        rows: [
          ['A slowly changing single bit (a level)', 'two-flip-flop synchronizer (three at high clock rates)', 'no logic between the flops; one synchronizer per signal'],
          ['A one-clock pulse, fast → slow', 'toggle (pulse) synchronizer', 'pulses at least about two destination periods apart'],
          ['A counter or pointer', 'Gray code, then a synchronizer per bit', 'must change by one step at a time'],
          ['An occasional multi-bit value', 'req/ack handshake, data captured without synchronizers', 'several clocks per word'],
          ['A stream of data', 'asynchronous FIFO with Gray pointers', 'depth for the worst burst'],
          ['A reset', 'reset synchronizer per domain', 'release only on a clock edge'],
        ],
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Tell the tools',
        md: 'Timing analysis cannot check a path between asynchronous clocks, so declare the crossing (for example as clock groups that are asynchronous, or with a maximum delay on the data path) — and declare *only* the crossings you designed. Many tools also have a CDC check that lists every unsynchronized crossing; run it before you trust the build.',
      },
      {
        type: 'keypoints',
        items: [
          R`A synchronizer gives a metastable flip-flop time to settle; MTBF $= e^{t_r/\tau}/(T_w f_{clk} f_{data})$ grows exponentially with each extra stage.`,
          'Never synchronize a multi-bit value bit by bit: the bits can resolve differently and give a value that never existed.',
          'Gray code makes counters and pointers safe to cross, because only one bit changes per step.',
          'Fast → slow pulses need a toggle synchronizer (or a handshake); keep them about two destination periods apart.',
          'A req/ack handshake carries any word safely by keeping it stable and synchronizing only req and ack.',
          'An async FIFO compares Gray pointers: empty when equal; full when equal with the top two bits inverted. Its flags are pessimistic, so it is safe.',
          'Reset: assert asynchronously, release synchronously, one reset synchronizer per clock domain.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'A synchronizer flip-flop has $\\tau = 0.1$ ns and $T_w = 0.1$ ns. The receiving clock is 250 MHz and the data changes $10^7$ times a second. With two flip-flops, $t_r = 3.5$ ns. What is the MTBF in seconds?',
        answer: Math.exp(35) / (0.1e-9 * 250e6 * 1e7),
        tolerance: 0.03,
        calc: { expr: 'exp(3.5/0.1)/(0.1e-9*250e6*1e7)', label: '$e^{t_r/\\tau} / (T_w \\, f_{clk} \\, f_{data})$' },
        explain: 'Denominator: $0.1\\times10^{-9} \\times 2.5\\times10^{8} \\times 10^{7} = 2.5\\times10^{5}$. $e^{35} \\approx 1.59\\times10^{15}$. MTBF $\\approx 6.4 \\times 10^{9}$ s — about 200 years.',
      },
      {
        type: 'mcq',
        q: 'Why must a binary counter not be passed to another clock domain through one synchronizer per bit?',
        choices: [
          'Several bits change at once, and each synchronizer may resolve differently, giving a value the counter never held',
          'Synchronizers only work on single-bit signals and cannot be placed in parallel',
          'The counter would count at the wrong rate in the new domain',
          'Binary counters are always too fast to synchronize',
        ],
        answer: 0,
        explain: 'Each bit comes out clean, but not necessarily from the same moment. Gray code limits every step to one changing bit, so any sample is the old or the new value.',
      },
      {
        type: 'text',
        q: 'Write the 4-bit Gray code of the binary value 0111 (decimal 7).',
        answer: ['0100'],
        explain: '$g = b \\oplus (b \\gg 1) = 0111 \\oplus 0011 = 0100$.',
      },
      {
        type: 'tf',
        q: 'In an asynchronous FIFO, the empty flag is computed in the read domain using a synchronized copy of the write pointer, which may be a few cycles old. This can make the FIFO read a slot that has not been written.',
        answer: false,
        explain: 'An old write pointer can only be *behind* the real one, so the reader sees less data than there is: empty is pessimistic. It can never make the reader run ahead of the writer.',
      },
      {
        type: 'mcq',
        q: 'A depth-8 FIFO has 4-bit Gray pointers. The write pointer is 1101 (Gray) and the synchronized read pointer is 0001 (Gray). What is the state?',
        choices: ['Full', 'Empty', 'Neither full nor empty', 'Cannot be determined'],
        answer: 0,
        explain: 'Inverting the top two bits of the read pointer gives 0001 → 1101, which equals the write pointer: full. (Gray 1101 is 9 and Gray 0001 is 1: 9 − 1 = 8 words.)',
      },
      {
        type: 'numeric',
        q: 'A source writes bursts of 1000 words at 100 MHz into a FIFO; the reader takes one word per clock at 60 MHz. What is the minimum depth, before rounding up?',
        answer: 400,
        tolerance: 0,
        calc: '1000*(1-60/100)',
        explain: '$D \\ge 1000 \\times (1 - 60/100) = 400$ words — in practice 512 after adding a little margin and rounding up.',
      },
      {
        type: 'mcq',
        q: 'A one-clock pulse from a 200 MHz domain must reach a 50 MHz domain. Pulses come at most once every 100 source clocks. Which circuit is appropriate?',
        choices: ['A toggle (pulse) synchronizer', 'A two-flip-flop synchronizer on the pulse itself', 'Gray code', 'Nothing: the pulse is wide enough'],
        answer: 0,
        explain: 'A 5 ns pulse is shorter than the 20 ns destination period and would usually be missed. A toggle turns it into a level change; with 100 source clocks (500 ns) between pulses there is plenty of spacing.',
      },
      {
        type: 'multi',
        q: 'Which statements about a reset synchronizer are true? Select all that apply.',
        choices: [
          'It asserts reset immediately, without waiting for a clock edge',
          'It releases reset in step with the clock',
          'One reset synchronizer can serve every clock domain',
          'It prevents flip-flops from leaving reset on different clock edges',
        ],
        answer: [0, 1, 3],
        explain: 'Release must be synchronous to the clock of the flip-flops being released, so each clock domain needs its own synchronizer.',
      },
      {
        type: 'match',
        q: 'Match each signal with the safest way to cross into an unrelated clock domain.',
        pairs: [
          ['A slow on/off status bit', 'two-flip-flop synchronizer'],
          ['A FIFO write pointer', 'Gray code and synchronizers'],
          ['A 32-bit configuration word set now and then', 'req/ack handshake'],
          ['A continuous stream of samples', 'asynchronous FIFO'],
        ],
        explain: 'Single levels need a synchronizer; counters need Gray code; occasional words need a handshake; streams need a FIFO.',
      },
      { type: 'gen', exercise: 'cdc-mtbf' },
    ],
  });
})();
