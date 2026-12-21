/* Sequential logic — lesson: Edge-triggered flip-flops */
(function () {
  'use strict';
  const R = String.raw;

  /* Symbols: positive-edge D, negative-edge D, JK and T flip-flops, one with preset/clear. */
  function symbolsSvg() {
    const W = 600, H = 190;
    const txt = (x, y, s, o = '', col = 'var(--c-ink)', size = 12, w = 600) =>
      '<text x="' + x + '" y="' + y + '" ' + o + ' style="font:' + w + ' ' + size + 'px var(--font-body);fill:' + col + '">' + s + '</text>';
    const ln = (x1, y1, x2, y2, col = 'var(--c-ink)') => '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" style="stroke:' + col + ';stroke-width:1.8"/>';
    function ff(x, title, ins, neg, pc) {
      const y = 40, w = 84, h = 100;
      let s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" style="fill:var(--c-panel);stroke:var(--c-ink);stroke-width:2"/>';
      ins.forEach((name, i) => {
        const yy = y + 24 + i * 26;
        s += ln(x - 18, yy, x, yy);
        s += txt(x + 7, yy + 4, name, '', 'var(--c-ink)', 12.5, 700);
      });
      // clock input
      const cy = y + h - 22;
      if (neg) {
        s += '<circle cx="' + (x - 5) + '" cy="' + cy + '" r="4.5" style="fill:var(--c-panel);stroke:var(--c-ink);stroke-width:1.8"/>';
        s += ln(x - 22, cy, x - 9.5, cy);
      } else s += ln(x - 18, cy, x, cy);
      s += '<polyline points="' + x + ',' + (cy - 7) + ' ' + (x + 10) + ',' + cy + ' ' + x + ',' + (cy + 7) + '" style="fill:none;stroke:var(--c-ink);stroke-width:1.8"/>';
      s += txt(x - 24, cy + 4, 'CLK', 'text-anchor="end"', 'var(--c-muted)', 10.5);
      // outputs
      s += ln(x + w, y + 24, x + w + 14, y + 24);
      s += txt(x + w - 7, y + 28, 'Q', 'text-anchor="end"', 'var(--c-ink)', 12.5, 700);
      s += ln(x + w, y + h - 22, x + w + 14, y + h - 22);
      s += txt(x + w - 7, y + h - 18, 'Q̄', 'text-anchor="end"', 'var(--c-ink)', 12.5, 700);
      if (pc) {
        s += '<circle cx="' + (x + w / 2) + '" cy="' + (y - 5) + '" r="4.5" style="fill:var(--c-panel);stroke:var(--c-warn);stroke-width:1.8"/>';
        s += ln(x + w / 2, y - 9.5, x + w / 2, y - 24, 'var(--c-warn)');
        s += txt(x + w / 2 + 6, y - 16, 'PRE', '', 'var(--c-warn)', 10.5);
        s += '<circle cx="' + (x + w / 2) + '" cy="' + (y + h + 5) + '" r="4.5" style="fill:var(--c-panel);stroke:var(--c-warn);stroke-width:1.8"/>';
        s += ln(x + w / 2, y + h + 9.5, x + w / 2, y + h + 24, 'var(--c-warn)');
        s += txt(x + w / 2 + 6, y + h + 20, 'CLR', '', 'var(--c-warn)', 10.5);
      }
      s += txt(x + w / 2, 184, title, 'text-anchor="middle"', 'var(--c-muted)', 11, 600);
      return s;
    }
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="Flip-flop symbols: positive-edge D, negative-edge D with preset and clear, JK and T">';
    s += ff(44, 'D, rising edge', ['D'], false, false);
    s += ff(194, 'D, falling edge, PRE/CLR', ['D'], true, true);
    s += ff(344, 'JK, rising edge', ['J', 'K'], false, false);
    s += ff(494, 'T, rising edge', ['T'], false, false);
    return s + '</svg>';
  }

  EL.lesson({
    id: 'flip-flops',
    subcategory: 'sequential',
    title: 'Edge-triggered flip-flops',
    summary: 'Why systems sample on a clock edge: the master–slave D flip-flop, positive and negative edges, JK and T flip-flops with their characteristic tables, asynchronous preset and clear, setup and hold time, and why FPGA designs use flip-flops instead of latches.',
    level: 'beginner',
    minutes: 45,
    objectives: [
      'Explain why a transparent latch is a problem inside a feedback loop and how edge-triggering solves it',
      'Describe how a master–slave D flip-flop captures D at the rising clock edge',
      'Read and use the characteristic tables and equations of D, JK and T flip-flops',
      'Explain asynchronous preset and clear inputs',
      'Define setup time, hold time and clock-to-Q delay, and estimate a maximum clock frequency',
      'Compare latches and flip-flops and explain why synchronous FPGA designs avoid latches',
    ],
    references: [
      { book: 'brown', where: 'Chapter 5, sections 5.4 Edge-Triggered D Flip-Flops, 5.5 T Flip-Flop, 5.6 JK Flip-Flop, 5.7 Summary of Terminology and 5.15 Timing Analysis of Flip-flop Circuits' },
      { book: 'mano', where: 'Chapter 4, sections 4-3 Flip-Flops, 4-9 Flip-Flop Timing and 4-12 Synchronization and Metastability' },
      { book: 'hwang', where: 'Chapter 6, sections 6.6 Clock, 6.7 D Flip-Flop, 6.9 Asynchronous Inputs, 6.10 Description of a Flip-Flop, 6.11 Timing Issues and 6.14 Flip-Flop Types' },
      { book: 'merrick', where: 'Chapter 4, Storing State with the Flip-Flop (How a Flip-Flop Works, The Clock Signal, The Dangers of Latches, Resetting a Flip-Flop)' },
      { book: 'maini', where: 'Chapter 10, Flip-Flops and Related Devices (10.4 Level-Triggered and Edge-Triggered Flip-Flops to 10.8 Synchronous and Asynchronous Inputs, 10.9 Flip-Flop Timing Parameters, 10.10 Flip-Flop Applications)' },
      { book: 'kleitz', where: 'Chapter 10, Flip-Flops and Registers (10-5 D Flip-Flop: 7474 IC, 10-7 Edge-Triggered J-K Flip-Flop); Chapter 11, Practical Considerations for Digital Design (11-1 Flip-Flop Time Parameters)' },
      { book: 'sarkar', where: 'Chapter 2, Sequential Circuit (2.4 Different Types of Flip-Flops and Their Application: the J–K, D and T flip-flops)' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.6.3 D-Type Flip-Flops, 12.6.5 JK Flip-Flops, 12.6.6 Practical Timing Considerations with Flip-Flops)' },
    ],
    tags: ['flip-flop', 'edge-triggered', 'master-slave', 'D flip-flop', 'JK flip-flop', 'T flip-flop', 'setup time', 'hold time', 'clock'],
    blocks: [
      {
        type: 'text',
        md:
          'A D latch copies its input while it is enabled. Now imagine a circuit that should add 1 to a stored number on every tick of a [[Clock|clock]]: the latch output goes through an adder and back to the latch input. While the latch is transparent, the new value comes straight out, goes through the adder again, comes back in, gets 1 added again… In one enable pulse the number may race ahead by several steps — how many depends on gate delays, not on your design.\n\n' +
          'The cure is to let the storage element look at its input only at **one instant** per clock cycle — the moment the clock changes from 0 to 1 (the **rising edge**) or from 1 to 0 (the **falling edge**). A storage element that does this is an [[Edge-triggered|edge-triggered]] [[Flip-flop|flip-flop]]. Between edges, whatever happens at its input is ignored, so the loop can never race.',
      },
      { type: 'text', md: '## The master–slave D flip-flop' },
      {
        type: 'text',
        md:
          'One classic way to build an edge-triggered D flip-flop is to put **two D latches in series** and drive their enables with opposite clock phases:\n\n' +
          '* While **CLK = 0**, the first latch — the **master** — is transparent and follows D. The second latch — the **slave** — holds, so Q does not change.\n' +
          '* At the **rising edge**, the master closes and keeps the value D had a moment before the edge. At the same time the slave opens and passes that value to Q.\n' +
          '* While **CLK = 1**, the master holds, so changes of D cannot get through. The slave is transparent but its input (the master’s output) is steady.\n\n' +
          'The two latches are never transparent at the same time, so there is never an open path from D to Q. The output changes only just after a rising edge and always to the value D had at that edge.',
      },
      {
        type: 'sim',
        id: 'd-flip-flop',
        params: { mode: 'ff' },
        caption: 'The master and slave latches inside a positive-edge-triggered D flip-flop. Watch which latch is transparent in each clock phase. Toggle D at any time (or let it change at random): Q only changes just after a rising edge (▲ in the timing diagram). Switch to *Gated D latch* to compare with level-sensitive behavior.',
      },
      {
        type: 'table',
        caption: 'Positive-edge-triggered D flip-flop (↑ = rising edge)',
        head: ['CLK', 'D', '$Q^{+}$', 'Comment'],
        rows: [
          ['↑', '0', '0', 'stores 0'],
          ['↑', '1', '1', 'stores 1'],
          ['0, 1 or ↓', 'X', '$Q$', 'no rising edge: holds'],
        ],
      },
      {
        type: 'formula',
        tex: R`Q^{+} = D`,
        caption: 'Characteristic equation of the D flip-flop (Q⁺ is the state after the next active edge)',
      },
      {
        type: 'text',
        md:
          'A flip-flop that reacts to the **falling** edge is built the same way with the inverter moved to the other latch: the master is open while CLK = 1 and the output changes when the clock falls. On a symbol, the small triangle at the clock input means “edge-triggered”, and an extra bubble in front of it means “falling edge”. Almost all modern designs use rising-edge flip-flops throughout.',
      },
      {
        type: 'figure',
        svg: symbolsSvg(),
        caption: 'Flip-flop symbols. The triangle marks an edge-triggered clock input; a bubble before it means the falling edge. The bubbles on PRE and CLR mean these asynchronous inputs are active-low.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'In a rising-edge D flip-flop, if D changes while CLK is 1, Q changes immediately as well.',
          answer: false,
          explain: 'While CLK = 1 the master latch is holding, so changes of D cannot reach Q. The new D value is only taken at the **next rising edge**.',
        },
      },
      { type: 'text', md: '## JK and T flip-flops' },
      {
        type: 'text',
        md:
          R`The **JK flip-flop** is an SR-style flip-flop that turns the forbidden input into something useful. $J$ acts like set and $K$ like reset; with $J = K = 0$ it holds, and with $J = K = 1$ it **toggles** — at the clock edge, Q becomes $\overline{Q}$. It is the most flexible flip-flop and was very common in counters built from separate chips.` + '\n\n' +
          R`The **T flip-flop** (T for toggle) has one input: with $T = 0$ it holds, with $T = 1$ it toggles on every active edge. You can build it from a D flip-flop with an XOR gate: $D = T \oplus Q$. A T flip-flop with $T = 1$ produces an output at **half** the clock frequency — the starting point for counters.`,
      },
      {
        type: 'compare',
        items: [
          {
            title: 'JK flip-flop',
            md: '| J | K | $Q^{+}$ | action |\n|---|---|---|---|\n| 0 | 0 | $Q$ | hold |\n| 0 | 1 | 0 | reset |\n| 1 | 0 | 1 | set |\n| 1 | 1 | $\\overline{Q}$ | toggle |\n\n$Q^{+} = J\\,\\overline{Q} + \\overline{K}\\,Q$',
          },
          {
            title: 'T flip-flop',
            md: '| T | $Q^{+}$ | action |\n|---|---|---|\n| 0 | $Q$ | hold |\n| 1 | $\\overline{Q}$ | toggle |\n\n$Q^{+} = T \\oplus Q$',
          },
        ],
      },
      {
        type: 'text',
        md: 'These two are [[Characteristic table|characteristic tables]]: they answer “what will the flip-flop do with these inputs?”. To *design* a counter or a state machine you need the question the other way around, “which inputs take Q to the value I want?”, and that [[Excitation table|excitation table]] is worked out in [Designing a state machine step by step](#lesson-fsm-design).',
      },
      {
        type: 'example',
        title: 'A JK flip-flop over five clock edges',
        problem: 'A rising-edge JK flip-flop starts with $Q = 0$. Before each of five rising edges the inputs are (J, K) = (1, 0), (0, 0), (1, 1), (1, 1), (0, 1). What is Q after each edge?',
        steps: [
          'Edge 1, (1, 0): set → $Q = 1$.',
          'Edge 2, (0, 0): hold → $Q = 1$.',
          'Edge 3, (1, 1): toggle → $Q = 0$.',
          'Edge 4, (1, 1): toggle → $Q = 1$.',
          'Edge 5, (0, 1): reset → $Q = 0$.',
          R`Check edge 3 with the equation: $Q^{+} = J\overline{Q} + \overline{K}Q = 1 \cdot 0 + 0 \cdot 1 = 0$ ✓.`,
        ],
        answer: 'Q = 1, 1, 0, 1, 0 after the five edges.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A T flip-flop with $T = 1$ is clocked by a 10 kHz square wave. What is the frequency of its output Q?',
          choices: ['5 kHz', '10 kHz', '20 kHz', '2.5 kHz'],
          answer: 0,
          calc: '10e3/2',
          explain: 'Q toggles once per rising edge, so it takes **two** clock periods for Q to go through one full cycle: 10 kHz / 2 = **5 kHz**.',
        },
      },
      { type: 'text', md: '## Asynchronous preset and clear' },
      {
        type: 'text',
        md:
          'When power is switched on, a flip-flop can wake up holding either value. Systems therefore need a way to put every flip-flop into a known state. Many flip-flops have two extra inputs for this: **preset** (PRE, forces Q = 1) and **clear** (CLR, forces Q = 0). They are **asynchronous**: they act immediately, without waiting for a clock edge, and override D, J, K or T. They are usually active-low and must not be active at the same time.\n\n' +
          'A reset can also be **synchronous**: an ordinary input that makes the flip-flop load 0 at the next clock edge. FPGA tools support both; which one to use is a design convention, and a reset button signal should be synchronized to the clock before use.',
      },
      { type: 'text', md: '## Setup time, hold time and clock-to-Q delay' },
      {
        type: 'text',
        md:
          'A real flip-flop needs D to be steady for a short time around the clock edge — its internal latches need a moment to close cleanly:\n\n' +
          '* [[Setup time|Setup time]] $t_{su}$: D must be stable at least this long **before** the edge.\n' +
          '* [[Hold time|Hold time]] $t_h$: D must stay stable at least this long **after** the edge.\n' +
          '* **Clock-to-Q delay** $t_{cq}$: after the edge, Q takes this long to show the new value.\n\n' +
          'If D changes inside the setup/hold window, the flip-flop may store the old or the new value — or hang between 0 and 1 for an unpredictable time, a condition called [[Metastability|metastability]]. In the simulator above, toggle D by hand right before a rising edge to see the window turn red. [Setup, hold and metastability](#lesson-sequential-timing) turns these three numbers into a full timing budget.',
      },
      {
        type: 'formula',
        tex: R`T_{clk} \ge t_{cq} + t_{logic} + t_{su}`,
        caption: 'Minimum clock period of a path from one flip-flop through combinational logic to the next',
        where: [['t_{cq}', 'clock-to-Q delay of the first flip-flop'], ['t_{logic}', 'worst-case delay of the logic in between'], ['t_{su}', 'setup time of the receiving flip-flop']],
      },
      {
        type: 'formula',
        tex: R`f_{max} = \frac{1}{t_{cq} + t_{logic} + t_{su}}`,
        caption: 'Highest safe clock frequency: one over the minimum period',
      },
      {
        type: 'example',
        title: 'How fast can it run?',
        problem: 'A flip-flop with $t_{cq} = 1\\text{ ns}$ feeds a ripple-carry adder whose worst-case delay is $6\\text{ ns}$; the result goes into a flip-flop with $t_{su} = 1\\text{ ns}$. What is the maximum clock frequency?',
        steps: [
          'In one clock period the new value must leave the first flip-flop, travel through the adder and be ready before the next edge: $T_{clk} \\ge 1 + 6 + 1 = 8\\text{ ns}$.',
          '$f_{max} = 1 / 8\\text{ ns} = 125\\text{ MHz}$.',
          'A faster adder (carry lookahead) would shorten $t_{logic}$ and raise the clock frequency — this is why adder speed matters.',
        ],
        answer: '$T_{clk} \\ge 8\\text{ ns}$, so $f_{max} = 125\\text{ MHz}$.',
      },
      { type: 'text', md: '## Latches or flip-flops?' },
      {
        type: 'compare',
        items: [
          { title: 'Latch (level-sensitive)', md: '* Transparent for the whole time the enable is active\n* Output can change at any time during that phase\n* Fewer transistors\n* Timing is hard to analyze; loops through a transparent latch can race\n* In HDL code often created by accident' },
          { title: 'Flip-flop (edge-triggered)', md: '* Samples D only at the clock edge\n* Output changes only just after an edge\n* About twice the hardware of a latch\n* Timing is easy to check: every path must fit in one clock period\n* The standard storage element of synchronous design and of every FPGA logic block' },
        ],
      },
      {
        type: 'text',
        md: 'An [[FPGA]] logic block pairs each look-up table with a flip-flop, and FPGA timing tools are built around the rule “everything happens at the clock edge”. That is why FPGA designers store all state in flip-flops and treat an inferred latch as a warning sign. In an [[HDL]] a flip-flop is written as an assignment that happens on the clock edge:',
      },
      {
        type: 'code',
        caption: 'A rising-edge D flip-flop with an asynchronous active-low clear.',
        variants: [
          { lang: 'vhdl', code:
            'library ieee;\n' +
            'use ieee.std_logic_1164.all;\n' +
            '\n' +
            'entity dff is\n' +
            '  port (\n' +
            '    clk   : in  std_logic;\n' +
            '    clr_n : in  std_logic;  -- asynchronous clear, active low\n' +
            '    d     : in  std_logic;\n' +
            '    q     : out std_logic\n' +
            '  );\n' +
            'end entity;\n' +
            '\n' +
            'architecture rtl of dff is\n' +
            'begin\n' +
            '  process (clk, clr_n)\n' +
            '  begin\n' +
            '    if clr_n = \'0\' then\n' +
            '      q <= \'0\';             -- acts at once, no clock needed\n' +
            '    elsif rising_edge(clk) then\n' +
            '      q <= d;               -- otherwise: sample D at the edge\n' +
            '    end if;\n' +
            '  end process;\n' +
            'end architecture;' },
          { lang: 'verilog', code:
            'module dff (\n' +
            '  input  wire clk,\n' +
            '  input  wire clr_n,   // asynchronous clear, active low\n' +
            '  input  wire d,\n' +
            '  output reg  q\n' +
            ');\n' +
            '  always @(posedge clk or negedge clr_n)\n' +
            '    if (!clr_n) q <= 1\'b0;   // acts at once, no clock needed\n' +
            '    else        q <= d;      // otherwise: sample D at the rising edge\n' +
            'endmodule' },
        ],
      },
      { type: 'text', md: '## Reading a flip-flop datasheet' },
      {
        type: 'text',
        md: 'Setup, hold and clock-to-Q delay are what a timing analysis needs, but the datasheet of a flip-flop chip such as the 74HC74 lists a few more limits. Each is a guaranteed minimum or maximum that the rest of the circuit has to respect:',
      },
      {
        type: 'table',
        caption: 'Flip-flop timing parameters on a datasheet (the sizes are typical of 74HC parts at 5 V)',
        head: ['Parameter', 'Symbol', 'What it limits', 'Typical size'],
        rows: [
          ['Propagation delay', '$t_{PLH}$, $t_{PHL}$', 'Clock edge (or PRE, CLR) to Q, given separately for Q rising and falling; the larger one goes into timing sums', '10–40 ns'],
          ['Setup and hold time', '$t_{su}$, $t_h$', 'How long D must be steady before and after the edge', '10–20 ns, 0–5 ns'],
          ['Minimum clock pulse width', '$t_{W(H)}$, $t_{W(L)}$', 'How long the clock must stay HIGH and stay LOW so the internal latches settle', '10–20 ns each'],
          ['Maximum clock frequency', '$f_{max}$', 'Fastest toggling, measured with nothing but a wire from $\\overline{Q}$ to D', '25–80 MHz'],
          ['Asynchronous pulse width', '$t_{W(PRE)}$, $t_{W(CLR)}$', 'How long PRE or CLR must stay active to take effect reliably', '10–20 ns'],
          ['Recovery time', '$t_{rec}$', 'How long after PRE or CLR is released the next clock edge may arrive: a setup time for the asynchronous inputs', '5–15 ns'],
        ],
      },
      {
        type: 'text',
        md:
          R`The datasheet $f_{max}$ is a best case — no logic between the flip-flops — and it can never exceed $1/(t_{W(H)} + t_{W(L)})$. The recovery time is the one that catches people out: release a clear too close to a clock edge and some flip-flops leave reset on that edge and others on the next, which is why a reset is released through a [[Reset synchronizer|reset synchronizer]].` + '\n\n' +
          'Three jobs for single flip-flops come up again and again:\n\n' +
          R`* **Frequency division.** A D flip-flop with $\overline{Q}$ fed back to D (or a T flip-flop with T = 1) changes state at every active edge, so its output is $f_{clk}/2$ with exactly 50 % duty, whatever the duty cycle of the clock. A chain of n divides by $2^n$ — the start of a [ripple counter](#lesson-counters).` + '\n' +
          '* **Parallel data storage.** Several flip-flops sharing one clock capture a whole word at the same instant: a register, such as the eight D flip-flops of a 74HC574 that hold a byte from a data bus (see [Registers and shift registers](#lesson-shift-registers)).\n' +
          '* **Synchronizing an input.** A push button or a signal from another clock domain can change at any moment. A flip-flop clocked by the system clock samples it, so the logic behind it only sees changes just after an edge; a second flip-flop gives the first time to recover if it went metastable (see [Clock domains](#lesson-clock-domains)).',
      },
      {
        type: 'keypoints',
        items: [
          'An edge-triggered flip-flop samples its input only at the active clock edge, so feedback loops through it cannot race.',
          'A master–slave D flip-flop is two D latches with opposite enables: the master follows D while CLK = 0, and at the rising edge the slave passes the captured value to Q.',
          R`D: $Q^{+} = D$. JK: $Q^{+} = J\overline{Q} + \overline{K}Q$ (11 toggles). T: $Q^{+} = T \oplus Q$. A T flip-flop with T = 1 halves the clock frequency.`,
          'Asynchronous preset and clear act immediately, without a clock edge; synchronous resets act at the next edge.',
          R`D must be stable for the setup time before and the hold time after the edge; violations can cause metastability. $T_{clk} \ge t_{cq} + t_{logic} + t_{su}$.`,
          'Synchronous designs, and FPGA designs in particular, store state in flip-flops and avoid latches.',
          R`Datasheets also give minimum clock HIGH and LOW widths, minimum PRE and CLR widths and a recovery time after them; the quoted $f_{max}$ is a best case.`,
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'In a positive-edge-triggered master–slave D flip-flop, which latch is transparent while CLK = 0?',
        choices: ['The master', 'The slave', 'Both', 'Neither'],
        answer: 0,
        explain: 'While CLK = 0 the master follows D and the slave holds. At the rising edge they swap: the master closes and the slave opens.',
      },
      {
        type: 'mcq',
        q: 'A JK flip-flop holds $Q = 1$. Before the next rising edge $J = 1$ and $K = 1$. What is Q after the edge?',
        choices: ['0', '1', 'Unchanged until K returns to 0', 'Unpredictable (forbidden input)'],
        answer: 0,
        explain: 'J = K = 1 is the **toggle** command of a JK flip-flop: Q goes from 1 to **0**. Unlike the SR latch, nothing is forbidden.',
      },
      {
        type: 'tf',
        q: 'An asynchronous clear input resets the flip-flop only at the next clock edge.',
        answer: false,
        explain: '“Asynchronous” means independent of the clock: the clear acts **immediately**. A reset that waits for the next edge is called synchronous.',
      },
      {
        type: 'match',
        q: 'Match each flip-flop with its characteristic equation.',
        pairs: [
          ['D', '$Q^{+} = D$'],
          ['T', '$Q^{+} = T \\oplus Q$'],
          ['JK', '$Q^{+} = J\\overline{Q} + \\overline{K}Q$'],
        ],
        explain: 'D copies its input, T toggles when T = 1, and JK holds, resets, sets or toggles depending on J and K.',
      },
      {
        type: 'numeric',
        q: 'A path has $t_{cq} = 0.5\\text{ ns}$, logic delay $3.5\\text{ ns}$ and setup time $1\\text{ ns}$. What is the maximum clock frequency?',
        answer: 200e6,
        unit: 'Hz',
        tolerance: 0.01,
        calc: '1/(0.5e-9+3.5e-9+1e-9)',
        explain: 'T ≥ 0.5 + 3.5 + 1 = 5 ns, so $f_{max}$ = 1 / 5 ns = **200 MHz**.',
      },
      {
        type: 'mcq',
        q: 'What can happen if D changes inside the setup/hold window around the clock edge?',
        choices: [
          'The flip-flop may store either value or become metastable for a while',
          'The flip-flop always stores the new value',
          'The flip-flop always keeps the old value',
          'The clock is delayed until D is stable',
        ],
        answer: 0,
        explain: 'A violated setup or hold time makes the result uncertain: old value, new value, or a metastable state that takes an unpredictable time to resolve.',
      },
      {
        type: 'multi',
        q: 'Why do synchronous FPGA designs avoid latches? Select all that apply.',
        choices: [
          'Their transparency makes timing hard to analyze',
          'A loop through a transparent latch can race',
          'Latches cannot store a bit',
          'In HDL code a latch is often inferred by mistake from incomplete combinational code',
        ],
        answer: [0, 1, 3],
        explain: 'Latches do store bits, but their level-sensitive transparency complicates timing and allows races; and an unintended latch is a classic HDL coding error.',
      },
      {
        type: 'order',
        q: 'A rising-edge D flip-flop with D = 1 receives a rising edge. Put the events in order.',
        items: [
          'D has been stable for at least the setup time',
          'The clock rises: the master latch closes and the slave opens',
          'D must stay stable for the hold time',
          'After the clock-to-Q delay, Q becomes 1',
        ],
        explain: 'Setup comes before the edge, hold just after it, and the output appears a clock-to-Q delay after the edge.',
      },
      { type: 'gen', exercise: 'flip-flop-next' },
      {
        type: 'numeric',
        q: 'A flip-flop’s datasheet gives minimum clock pulse widths $t_{W(H)}$ = 16 ns and $t_{W(L)}$ = 20 ns. What is the highest clock frequency these two limits allow, in MHz?',
        answer: 27.8, unit: 'MHz', tolerance: 0.02,
        calc: '1/(16e-9+20e-9)',
        explain: 'One clock period must contain a whole HIGH and a whole LOW phase: $T \\ge$ 16 ns + 20 ns = 36 ns, so f ≤ 1/36 ns = **27.8 MHz** — and only with a clock whose duty cycle is exactly 16 : 20. Any logic between flip-flops lowers it further.',
      },
    ],
  });
})();
