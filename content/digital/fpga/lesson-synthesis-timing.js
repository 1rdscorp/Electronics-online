/* HDL & FPGA design — lesson: Synthesis, place & route and timing */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.fpgaKit.svg;

  /* Launch and capture of one register-to-register path, with the numbers of the worked example. */
  function staFig(narrow) {
    const W = narrow ? 360 : 620, H = narrow ? 316 : 250;
    const x0 = narrow ? 14 : 132, x1 = W - 14, tMax = 5.6;
    const X = (t) => x0 + (t / tMax) * (x1 - x0);
    let s = S.open(W, H, 'Static timing of one path. The clock edge at time 0 reaches the launching flip-flop 1.20 ns later; then clock-to-Q 0.40, net 0.55, LUT 0.30, net 0.70, LUT 0.30 and net 0.45 ns bring the data to the capturing flip-flop at 3.90 ns. The next edge at 4 ns reaches the capturing flip-flop at 5.32 ns; minus setup 0.08 and uncertainty 0.10 ns gives a required time of 5.14 ns. Slack is 1.24 ns.');
    const rowL = narrow ? null : (y, t1, t2) => S.text(10, y, t1, { size: 11.5, weight: 700 }) + (t2 ? S.text(10, y + 14, t2, { size: 10.5, color: 'var(--c-muted)', weight: 500 }) : '');
    const yA = narrow ? 64 : 54, yD = narrow ? 156 : 116, yC = narrow ? 236 : 180;
    // time axis edges
    [[0, narrow ? 'edge, t = 0' : 'edge at the clock source'], [4, narrow ? 'next edge, 4 ns' : 'next edge (T = 4 ns)']].forEach(([t, l], i) => {
      s += S.line([[X(t), 16], [X(t), H - 26]], { color: 'var(--c-muted)', width: 1, dash: '4 4' });
      s += S.text(X(t) + (i ? -4 : 4), H - 10, l, { size: 10.5, anchor: i ? 'end' : 'start', color: 'var(--c-muted)', weight: 500 });
    });
    // launch clock
    if (rowL) s += rowL(yA - 2, 'launch clock', 'at FF1');
    else s += S.text(x0, yA - 26, 'launch clock at FF1', { size: 11, weight: 700 });
    s += S.line([[X(0), yA + 12], [X(1.2), yA + 12], [X(1.2), yA - 12], [X(2.2), yA - 12], [X(2.2), yA + 12], [X(3.2), yA + 12]], { color: 'var(--c-field)', width: 1.8 });
    s += S.arrow(X(0) + 2, yA + 20, X(1.2) - 2, yA + 20, { color: 'var(--c-field)', width: 1.2, head: 6 });
    s += S.text((X(0) + X(1.2)) / 2, yA + 34, '1.20', { size: 10.5, anchor: 'middle', color: 'var(--c-field)' });
    // data path
    if (rowL) s += rowL(yD - 2, 'data path', 'arrival');
    else s += S.text(x0, yD - 24, 'data path → arrival 3.90 ns', { size: 11, weight: 700 });
    const segs = [[0.4, 't_{cq}', 'var(--c-muted)'], [0.55, 'net', 'var(--c-accent)'], [0.3, 'LUT', 'var(--c-field)'], [0.7, 'net', 'var(--c-accent)'], [0.3, 'LUT', 'var(--c-field)'], [0.45, 'net', 'var(--c-accent)']];
    let t = 1.2;
    segs.forEach(([d, l, col]) => {
      s += S.rect(X(t), yD - 12, X(t + d) - X(t), 24, { rx: 3, fill: col, opacity: 0.2, color: col, width: 1.2 });
      if (!narrow || d >= 0.5) s += S.text((X(t) + X(t + d)) / 2, yD + 4, l, { size: narrow ? 9.5 : 10.5, anchor: 'middle', color: 'var(--c-ink)' });
      t += d;
    });
    s += S.line([[X(3.9), yD - 18], [X(3.9), yD + 18]], { color: 'var(--c-accent)', width: 2.2 });
    if (!narrow) s += S.text(X(3.9) - 4, yD - 20, '3.90', { size: 11, anchor: 'end', weight: 700, color: 'var(--c-accent)' });
    // capture clock
    if (rowL) s += rowL(yC - 2, 'capture clock', 'at FF2');
    else s += S.text(x0, yC - 30, 'capture clock at FF2', { size: 11, weight: 700 });
    s += S.line([[X(3.6), yC + 12], [X(5.32), yC + 12], [X(5.32), yC - 12], [X(5.6), yC - 12]], { color: 'var(--c-field)', width: 1.8 });
    s += S.rect(X(5.14), yC - 16, X(5.32) - X(5.14), 32, { rx: 2, fill: 'var(--c-warn)', opacity: 0.25, color: 'var(--c-warn)', width: 1 });
    s += S.text(X(5.32) + 2, yC + 28, '5.32', { size: 10.5, anchor: 'end', color: 'var(--c-field)' });
    s += S.text(X(5.14) - 4, yC - 2, narrow ? 'req. 5.14' : 'required 5.14', { size: 10.5, anchor: 'end', weight: 700, color: 'var(--c-warn)' });
    // slack bracket
    const yb = (yD + yC) / 2 + (narrow ? 0 : 2);
    s += S.arrow(X(3.9) + 1, yb, X(5.14) - 1, yb, { color: 'var(--c-good)', width: 1.6, head: 6 }) + S.arrow(X(5.14) - 1, yb, X(3.9) + 1, yb, { color: 'var(--c-good)', width: 1.6, head: 6 });
    s += S.text((X(3.9) + X(5.14)) / 2, yb - 6, 'slack 1.24', { size: 11, anchor: 'middle', weight: 700, color: 'var(--c-good)' });
    return s + S.close();
  }

  EL.lesson({
    id: 'synthesis-timing',
    subcategory: 'hdl-fpga',
    title: 'Synthesis, place & route and timing',
    summary: 'What happens between your HDL and a working bitstream: elaboration, optimization and technology mapping into LUTs, the warnings that matter, placement and routing guided by constraints, and static timing analysis — slack, Fmax and how to fix a failing path.',
    level: 'advanced',
    minutes: 60,
    objectives: [
      'Name the steps from HDL to bitstream and what each one produces',
      R`Estimate how many k-input LUTs and logic levels a wide function needs, and recognize when synthesis does better`,
      'Spot the synthesis warnings that signal real bugs: inferred latches, removed logic and multiple drivers',
      'Write the basic timing constraints and read a static timing report: arrival, required, setup and hold slack, Fmax',
      'Choose a fix for a failing path: pipelining, fewer logic levels, retiming, better placement or a correct timing exception',
    ],
    references: [
      { book: 'merrick', where: 'Chapter 7 (synthesis, place and route, timing errors)' },
      { book: 'brown', where: 'Chapter 10, sections 10.1 Synthesis (netlist generation, gate optimization, technology mapping) and 10.2 Physical design (placement, routing, static timing analysis)' },
    ],
    tags: ['synthesis', 'elaboration', 'technology mapping', 'netlist', 'LUT', 'inferred latch', 'place and route', 'constraints', 'static timing analysis', 'slack', 'Fmax', 'pipelining', 'retiming', 'timing closure'],
    blocks: [
      {
        type: 'text',
        md:
          'When you compile a C program, nobody asks how fast each line will run before the program is accepted. Building hardware is stricter: the tools must turn your description into real LUTs, flip-flops and wires, put each one somewhere on the chip, and then **prove** that every signal arrives before the next clock edge. If the proof fails, the design may work on your desk and fail in a warm room.\n\n' +
          'You already know how to describe hardware ([Hardware description languages](#lesson-hdl-intro)) and how to check its behavior in a simulator ([Simulation and testbenches](#lesson-testbenches)). This lesson follows the design through the tools — and teaches you to read what they tell you.',
      },
      {
        type: 'steps',
        title: 'From HDL to bitstream',
        items: [
          { title: 'Elaboration', md: 'The tool reads the HDL, expands the hierarchy, fixes every generic or parameter, unrolls loops and works out which signals are registers, which are wires and which are memories.' },
          { title: 'Synthesis', md: 'The elaborated design becomes generic logic, is optimized, and is then **mapped** onto the primitives of the target FPGA: LUTs, flip-flops, carry chains, block RAM, DSP blocks. The result is a [[Netlist|netlist]].' },
          { title: 'Placement', md: 'Every primitive in the netlist is given a real site on the chip.' },
          { title: 'Routing', md: 'Wires and switches are chosen to make every connection.' },
          { title: 'Static timing analysis', md: 'Every path is checked against the clock constraints, using the real delays of the placed and routed design.' },
          { title: 'Bitstream generation', md: 'The configuration bits for all of the above are written to a file.' },
        ],
      },
      { type: 'text', md: '## Synthesis: from description to netlist' },
      {
        type: 'text',
        md:
          '**[[Elaboration]]** comes first. Here the tool recognizes *patterns*: a process sensitive to a clock edge becomes flip-flops; an array read at a clock edge becomes block RAM; `a * b` becomes a DSP block; a `case` on a state signal becomes a state machine the tool may re-encode. That is why coding style matters — the tool looks for the patterns it knows.\n\n' +
          'Next, the logic is turned into a network of **generic gates** and optimized with the same ideas you used by hand in Boolean algebra and multilevel synthesis: constants are propagated, duplicate logic is shared, unused logic is removed, and expressions are restructured to be shallower.\n\n' +
          'Finally **[[Technology mapping|technology mapping]]** covers the gate network with the FPGA’s building blocks. For LUTs this means cutting the network into pieces of at most $k$ inputs each — every piece, however many gates it contains, costs one LUT and one LUT delay. The tool tries to minimize the number of **logic levels** (LUTs in series on the slowest path) first, and the number of LUTs second.',
      },
      {
        type: 'sim',
        id: 'lut-mapping',
        caption: 'Technology mapping in four steps: the gate network, the cover chosen by the mapper, the LUT netlist with the truth table each LUT stores (as a hex INIT value), and the placement with an estimated delay. Compare 4-input and 6-input LUTs, and look for gates that are copied into two LUTs.',
      },
      {
        type: 'text',
        md:
          'For one wide function of $n$ inputs — an AND, OR or XOR of all of them — the count is easy to reason about. Each LUT takes $k$ signals and produces one, so it reduces the number of signals still to be combined by $k - 1$. To get from $n$ signals down to one you need:',
      },
      {
        type: 'formula',
        tex: R`L \ge \left\lceil \frac{n-1}{k-1} \right\rceil \qquad \text{levels} \ge \left\lceil \log_{k} n \right\rceil`,
        caption: 'LUTs and logic levels for an n-input AND, OR or XOR built from k-input LUTs',
        where: [
          ['n', 'number of inputs of the function'],
          ['k', 'LUT inputs (4 or 6 in most FPGAs)'],
          ['L', 'number of LUTs'],
          ['\\text{levels}', 'LUTs in series on the longest path'],
        ],
      },
      {
        type: 'example',
        title: 'Parity of 10 bits',
        problem: 'A design computes the parity (XOR) of a 10-bit word. How many LUTs and logic levels does it need with 4-input LUTs, and with 6-input LUTs?',
        steps: [
          'With $k = 4$: $L = \\lceil 9/3 \\rceil = 3$ LUTs; levels $= \\lceil \\log_4 10 \\rceil = 2$ (one level of 4-input LUTs covers only 4 inputs, two levels cover 16).',
          'A layout that achieves it: LUT 1 = XOR of bits 0–3, LUT 2 = XOR of bits 4–7, LUT 3 = XOR of LUT 1, LUT 2, bit 8 and bit 9.',
          'With $k = 6$: $L = \\lceil 9/5 \\rceil = 2$ LUTs; levels $= \\lceil \\log_6 10 \\rceil = 2$.',
          'Layout: LUT 1 = XOR of bits 0–5, LUT 2 = XOR of LUT 1 and bits 6–9 (five inputs).',
        ],
        answer: '3 LUTs in 2 levels (k = 4); 2 LUTs in 2 levels (k = 6)',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'How many 6-input LUTs does a 20-input AND gate need at least?',
          answer: 4,
          tolerance: 0,
          calc: { expr: '(20-1)/(6-1)', label: '$(n - 1) / (k - 1)$, rounded up', round: 'up' },
          explain: '$\\lceil (20-1)/(6-1) \\rceil = \\lceil 3.8 \\rceil = 4$: three LUTs each combine six inputs (18), and a fourth combines their three outputs with the last two inputs. Two levels, since $6^2 = 36 \\ge 20$.',
        },
      },
      {
        type: 'reveal',
        title: 'When synthesis beats the simple count',
        md:
          'The formula is for one function of $n$ *independent* inputs combined by one associative operator. Real logic is often more compressible. A 4-to-1 multiplexer has six inputs ($d_0 \\dots d_3$, $s_0$, $s_1$), and cutting its gate network into 4-input pieces gives three LUTs. But real tools find a **two**-LUT solution by choosing *what* each LUT computes, not just which gates it covers:\n\n' +
          '* LUT 1 $(s_0, s_1, d_0, d_1)$: if $s_1 = 0$ output $d_0$ or $d_1$ (chosen by $s_0$); if $s_1 = 1$ simply output $s_0$.\n' +
          '* LUT 2 $(\\text{LUT 1}, s_1, d_2, d_3)$: if $s_1 = 0$ pass LUT 1 on; if $s_1 = 1$ output $d_3$ when LUT 1 $= 1$, else $d_2$.\n\n' +
          'The open-source synthesizer Yosys (0.33) finds exactly this in its iCE40 flow (`synth_ice40`: two 4-input LUTs), while its generic `synth -lut 4` on the same source stops at three. Mappers that look at the *function* (Boolean matching) rather than the gate structure regularly save LUTs this way — so treat hand counts as estimates and the tool’s report as the truth.',
      },
      { type: 'text', md: '## Warnings that are really bugs' },
      {
        type: 'text',
        md:
          'Synthesis accepts many descriptions a simulator accepts — and some it builds differently from what you meant. Synthesis logs are long; these are the lines worth searching for:',
      },
      {
        type: 'table',
        caption: 'Synthesis warnings that usually point at a bug',
        head: ['Warning (wording varies)', 'What it means', 'Usual cause'],
        rows: [
          ['**Latch inferred** for signal `y`', 'a combinational process does not assign `y` on every path, so `y` must remember its value', 'missing `else` or `case` default'],
          ['Signal `x` is **unused** / logic removed', 'nothing observable depends on it, so it was optimized away', 'output not connected, typo in a name, a test signal left behind'],
          ['**Multiple drivers** for `z`', 'two processes or assignments drive the same signal', 'the same signal written in two processes'],
          ['**Width mismatch**, value truncated', 'a wider value was assigned to a narrower signal', 'counter or sum one bit too short'],
          ['**Combinational loop**', 'a signal depends on itself without a register', 'feedback written in a combinational process'],
          ['Signal missing from **sensitivity list**', 'simulation and hardware will behave differently', 'old-style VHDL process lists; use `process (all)` or `always @(*)`'],
        ],
      },
      {
        type: 'code',
        caption: 'An accidental latch: for sel = 00 and 11 the process does not assign y, so y must keep its last value — and the tool builds a latch to do that.',
        variants: [
          { lang: 'vhdl', mark: [16, 17, 18, 19, 20], code: 'library ieee;\nuse ieee.std_logic_1164.all;\n\nentity pick is\n  port (\n    sel  : in  std_logic_vector(1 downto 0);\n    a, b : in  std_logic;\n    y    : out std_logic\n  );\nend entity;\n\narchitecture rtl of pick is\nbegin\n  process (sel, a, b)\n  begin\n    if sel = "01" then\n      y <= a;\n    elsif sel = "10" then\n      y <= b;\n    end if;  -- no else: for sel = "00" or "11", y keeps its old value\n  end process;\nend architecture;' },
          { lang: 'verilog', mark: [7, 8, 9, 10, 11], code: 'module pick (\n  input  wire [1:0] sel,\n  input  wire       a, b,\n  output reg        y\n);\n  always @(*) begin\n    if (sel == 2\'b01)\n      y = a;\n    else if (sel == 2\'b10)\n      y = b;\n    // no else: for sel = 00 or 11, y keeps its old value\n  end\nendmodule' },
        ],
      },
      {
        type: 'code',
        caption: 'The fix: give y a default value at the top of the process, so every path assigns it. Now the logic is purely combinational.',
        variants: [
          { lang: 'vhdl', mark: [16], code: 'library ieee;\nuse ieee.std_logic_1164.all;\n\nentity pick is\n  port (\n    sel  : in  std_logic_vector(1 downto 0);\n    a, b : in  std_logic;\n    y    : out std_logic\n  );\nend entity;\n\narchitecture rtl of pick is\nbegin\n  process (sel, a, b)\n  begin\n    y <= \'0\';  -- default first: every path now assigns y\n    if sel = "01" then\n      y <= a;\n    elsif sel = "10" then\n      y <= b;\n    end if;\n  end process;\nend architecture;' },
          { lang: 'verilog', mark: [7], code: 'module pick (\n  input  wire [1:0] sel,\n  input  wire       a, b,\n  output reg        y\n);\n  always @(*) begin\n    y = 1\'b0;  // default first: every path now assigns y\n    if (sel == 2\'b01)\n      y = a;\n    else if (sel == 2\'b10)\n      y = b;\n  end\nendmodule' },
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'What synthesis cannot build',
        md: 'Anything that only makes sense in a simulator: `wait for 10 ns` / `#10` delays, file reading and writing, `report` and `$display` (ignored), loops whose number of iterations is not fixed at compile time, and `real` arithmetic. Testbenches may use all of these; the design itself may not. Initial values on signals are honored by most FPGA tools (they go into the bitstream) but not by ASIC tools — a reset is the portable way.',
      },
      {
        type: 'text',
        md:
          '### The resource report\n\n' +
          'At the end of synthesis (and again after placement) the tool reports what the design uses. Read it every time: a sudden jump usually means a coding mistake — a memory that failed to infer as block RAM and became thousands of flip-flops, or a multiplier that ended up in LUTs.',
      },
      {
        type: 'table',
        caption: 'A utilization summary (made-up design on an example device with 20,000 LUTs)',
        head: ['Resource', 'Used', 'Available', 'Utilization'],
        rows: [
          ['LUTs', '1842', '20,000', '9.2 %'],
          ['Flip-flops', '2310', '40,000', '5.8 %'],
          ['Block RAM (18 Kbit)', '6', '60', '10 %'],
          ['DSP blocks', '4', '80', '5 %'],
          ['I/O pins', '23', '150', '15.3 %'],
        ],
      },
      { type: 'text', md: '## Place and route, and the constraints that guide them' },
      {
        type: 'text',
        md:
          '**Placement** assigns each LUT, flip-flop, RAM and DSP block to a site. It starts from a rough arrangement and keeps improving it, trying to keep connected blocks close together and the critical paths short. **Routing** then picks wire segments and switches for every net, and when two nets want the same wire it negotiates: the one with more slack is pushed onto a detour. Both steps use heuristics and random starting points, so two runs can give slightly different results.\n\n' +
          'The tools cannot guess what you need, so you tell them with **constraints**:\n\n' +
          '* **Pin constraints** — which package pin each port uses and its [[I/O standard]] (written in the vendor’s own constraint format);\n' +
          '* **[[Timing constraint|Timing constraints]]** — at least the period of every clock coming into the chip, and the delays of the external chips the I/O talks to. Most tools accept the industry-standard SDC commands:',
      },
      {
        type: 'code',
        lang: 'tcl',
        caption: 'Timing constraints in SDC form. Without `create_clock` the tool has nothing to check the design against.',
        code:
          '# A 100 MHz clock arrives on the input pin clk_in\ncreate_clock -name sys_clk -period 10.000 [get_ports clk_in]\n\n# Data from an external ADC is valid at most 3 ns after the clock edge\nset_input_delay  -clock sys_clk -max 3.0 [get_ports {adc_data[*]}]\n\n# The chip that reads our outputs needs them 2 ns before its clock edge\nset_output_delay -clock sys_clk -max 2.0 [get_ports {dac_data[*]}]\n\n# The reset button is asynchronous and is synchronized in the design\nset_false_path -from [get_ports btn_reset]',
      },
      { type: 'text', md: '## Static timing analysis' },
      {
        type: 'text',
        md:
          'A simulator checks the cases your testbench happens to try. **[[Static timing analysis]]** (STA) checks *every* path, without any test vectors, using the delays of the placed and routed design at its worst conditions (slow silicon, low voltage, high temperature for setup; fast silicon for hold).\n\n' +
          'You met the setup and hold checks for one path in [Setup, hold and metastability](#lesson-sequential-timing). STA does the same bookkeeping for millions of paths, with the real clock network. Each path starts at a **launch edge** and ends at the **capture edge** one period later:\n\n' +
          '* the **arrival time** is when the data gets to the capturing flip-flop: the clock’s own delay to the launching flip-flop, plus clock-to-Q, plus every LUT and net on the way;\n' +
          '* the **required time** is when it must be there: one period later, plus the clock’s delay to the capturing flip-flop, minus its setup time and a margin for jitter (the **clock uncertainty**).',
      },
      {
        type: 'formula',
        tex: R`t_{arr} = t_{clk,launch} + t_{cq} + \sum \left( t_{LUT} + t_{net} \right) \qquad t_{req} = T + t_{clk,capture} - t_{su} - t_{unc}`,
        caption: 'Arrival and required times of a register-to-register path (setup check)',
        where: [
          ['t_{clk,launch},\\ t_{clk,capture}', 'clock delay from the clock source to the launching / capturing flip-flop'],
          ['t_{cq}', 'clock-to-Q delay of the launching flip-flop'],
          ['t_{LUT},\\ t_{net}', 'delay of each LUT and each routed connection on the path'],
          ['T', 'clock period'],
          ['t_{su}', 'setup time of the capturing flip-flop'],
          ['t_{unc}', 'clock uncertainty (jitter and margin)'],
        ],
      },
      {
        type: 'formula',
        tex: R`\text{slack} = t_{req} - t_{arr} \qquad T_{min} = T - \text{WNS} \qquad F_{max} = \frac{1}{T - \text{WNS}}`,
        caption: 'Setup slack of a path; the worst negative slack (WNS, the smallest slack of all paths) sets the fastest clock the design can use',
        where: [
          ['\\text{slack}', 'positive: time to spare; negative: the path fails'],
          ['\\text{WNS}', 'worst (smallest) slack of all paths at the constrained period T'],
          ['F_{max}', 'highest clock frequency that meets timing'],
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Clock skew: capture minus launch',
        md: '[[Clock skew]] is the difference between the two clock delays. This course always quotes it as **capture minus launch**: $t_{skew} = t_{clk,capture} - t_{clk,launch}$. Measured from the launch edge, the two formulas shrink to $t_{arr} = t_{cq} + \\sum (t_{LUT} + t_{net})$ and $t_{req} = T + t_{skew} - t_{su} - t_{unc}$. A **positive** skew (the capturing clock arrives later) gives the setup check more time and the hold check less; a **negative** skew does the opposite. The timing bench, the lab and the practice problems all state skew this way.',
      },
      { type: 'figure', svg: staFig(false), svgNarrow: staFig(true), caption: 'The worked example below as a time line. The difference between the clock delays to the two flip-flops (1.20 and 1.32 ns) is clock skew, $1.32 - 1.20 = +0.12$ ns; being positive, it helps the setup check by 0.12 ns.' },
      {
        type: 'example',
        title: 'Reading one path of a timing report',
        problem: 'The constraint is T = 4 ns (250 MHz). The clock reaches the launching flip-flop after 1.20 ns and the capturing one after 1.32 ns. The path has $t_{cq}$ = 0.40 ns, nets of 0.55, 0.70 and 0.45 ns, and two LUTs of 0.30 ns. The capturing flip-flop has $t_{su}$ = 0.08 ns and the clock uncertainty is 0.10 ns. Find the slack and $F_{max}$.',
        steps: [
          'Arrival: $1.20 + 0.40 + 0.55 + 0.30 + 0.70 + 0.30 + 0.45 = 3.90$ ns.',
          'Required: $4.00 + 1.32 - 0.08 - 0.10 = 5.14$ ns.',
          'Slack $= 5.14 - 3.90 =$ **+1.24 ns** — the path meets timing with time to spare.',
          'If this is the worst path: $T_{min} = 4.00 - 1.24 = 2.76$ ns, so $F_{max} = 1/2.76\\text{ ns} \\approx$ **362 MHz**.',
        ],
        answer: 'Slack +1.24 ns; Fmax ≈ 362 MHz',
      },
      {
        type: 'text',
        md:
          'The **hold check** uses the same edge for launch and capture, with the *fastest* delays: the new data must not arrive before the capturing flip-flop has finished holding the old value. If the fastest arrival is $1.15 + 0.35 + 0.25 = 1.75$ ns (clock delay, fast clock-to-Q, one short net) and the capturing clock arrives at 1.36 ns with a hold time of 0.05 ns, the hold slack is $1.75 - (1.36 + 0.05) = +0.34$ ns. Hold problems come from clock skew, not from the clock period — place and route fixes them by adding routing delay.\n\n' +
          'In the bench below a small design has five paths. At 200 MHz one fails; pipeline it and see how $F_{max}$ and the latency change.',
      },
      {
        type: 'sim',
        id: 'static-timing',
        params: { T: 5 },
        caption: 'A timing report for five paths. Change the clock period or pick a target frequency, click a path to see its time line, and pipeline the worst path until the design meets 300 MHz.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A design is constrained to 200 MHz (T = 5 ns) and the report shows a worst negative slack of −0.60 ns. What is its Fmax?',
          answer: 178.6e6,
          unit: 'Hz',
          tolerance: 0.01,
          calc: { expr: '1/((5+0.6)*1e-9)', label: '$F_{max} = 1 / (T - \\text{WNS})$' },
          explain: '$T_{min} = 5 - (-0.60) = 5.60$ ns, so $F_{max} = 1/5.60\\text{ ns} \\approx 178.6$ MHz.',
        },
      },
      { type: 'text', md: '## Closing timing' },
      {
        type: 'text',
        md:
          'Getting every path to positive slack is called **[[Timing closure|timing closure]]**. When a path fails, work through the remedies roughly in this order:\n\n' +
          '1. **Pipeline it.** Put a register in the middle of the long path. Each half now has a whole clock period; the price is one clock of latency, so other signals that must stay aligned with it need an extra register too.\n' +
          '2. **Use fewer logic levels.** Rewrite the logic shallower: a tree instead of a chain, a one-hot state machine instead of a binary one, a pre-computed value registered one cycle earlier. Use the carry chain and the DSP block’s internal registers.\n' +
          '3. **Let the tool retime.** [[Retiming]] moves existing registers backward or forward through the logic to balance the stages, without changing the behavior seen at the outputs. Most tools can do it if you allow them.\n' +
          '4. **Help placement.** Reduce fan-out by duplicating a heavily loaded register, keep related logic together, avoid an almost-full device: above about 80 % utilization routing gets congested and slow.\n' +
          '5. **Only then, correct the constraint.** Some paths really have more time — a value used only every second clock (a *multicycle path*) — or no timing at all, such as a signal that crosses to another clock through a synchronizer (a *false path*). Telling the tool so is right; using it to hide a real failure produces a design that passes analysis and fails in the field.',
      },
      {
        type: 'example',
        title: 'Pipelining a slow path',
        problem: 'A path has $t_{cq}$ = 0.4 ns, 3.5 ns of logic and routing, and $t_{su}$ = 0.1 ns. The logic can be split after 2.0 ns. What are $F_{max}$ before and after inserting a register there?',
        steps: [
          'Before: $T_{min} = 0.4 + 3.5 + 0.1 = 4.0$ ns, $F_{max} = 250$ MHz.',
          'After: first stage $0.4 + 2.0 + 0.1 = 2.5$ ns; second stage $0.4 + 1.5 + 0.1 = 2.0$ ns.',
          'The slower stage sets the period: $T_{min} = 2.5$ ns, $F_{max} =$ **400 MHz**.',
          'The total delay through both stages (4.5 ns) is longer than before — pipelining adds a register’s overhead and **one clock of latency**, but the design can now start a new calculation every 2.5 ns.',
        ],
        answer: '250 MHz before, 400 MHz after, with one more clock of latency',
      },
      {
        type: 'keypoints',
        items: [
          'Elaboration recognizes patterns (registers, RAM, multipliers, state machines); synthesis optimizes and maps them onto LUTs, flip-flops, carry chains, block RAM and DSP; the result is a netlist.',
          R`An n-input AND/OR/XOR needs at least $\lceil (n-1)/(k-1) \rceil$ k-input LUTs in $\lceil \log_k n \rceil$ levels; Boolean matching can beat structural counts.`,
          '"Latch inferred", "unused signal removed", "multiple drivers" and "width mismatch" are bugs until proven otherwise.',
          'Place and route need constraints: pins with their I/O standards, and every clock period and I/O delay.',
          'STA checks every path: slack = required − arrival; setup uses the slowest delays, hold the fastest; Fmax = 1/(T − WNS).',
          'Fix timing by pipelining, fewer levels, retiming and better placement; use multicycle and false paths only where they are true.',
        ],
      },
    ],
    quiz: [
      {
        type: 'order',
        q: 'Put the steps of an FPGA build in order.',
        items: ['Elaboration', 'Synthesis and technology mapping', 'Placement', 'Routing', 'Static timing analysis', 'Bitstream generation'],
        explain: 'Timing can only be analyzed with real delays, which exist once the design has been placed and routed.',
      },
      {
        type: 'numeric',
        q: 'How many 4-input LUTs does a 16-input OR need at least?',
        answer: 5,
        tolerance: 0,
        calc: { expr: '(16-1)/(4-1)', label: '$(n - 1) / (k - 1)$, rounded up', round: 'up' },
        explain: '$\\lceil (16-1)/(4-1) \\rceil = 5$: four LUTs each take four inputs, and a fifth combines their four outputs. Two levels, since $4^2 = 16$.',
      },
      {
        type: 'numeric',
        q: 'How many logic levels does a 37-input XOR need with 6-input LUTs?',
        answer: 3,
        tolerance: 0,
        calc: { expr: 'log(37)/log(6)', label: '$\\log_6 37$, rounded up', round: 'up' },
        explain: 'Two levels of 6-input LUTs reach at most $6^2 = 36$ inputs; 37 needs a third level: $\\lceil \\log_6 37 \\rceil = 3$.',
      },
      {
        type: 'mcq',
        q: 'Synthesis reports "latch inferred for signal y" in a combinational process. What is the most likely cause?',
        choices: ['Some path through the process does not assign y', 'y is assigned in a clocked process', 'y is wider than the value assigned to it', 'y is not used anywhere'],
        answer: 0,
        explain: 'If a path leaves y unassigned, y must remember its old value, which needs a storage element. Add an else / default branch or a default assignment at the top.',
      },
      {
        type: 'multi',
        q: 'Which of these can synthesis turn into FPGA hardware? Select all that apply.',
        choices: ['An array read inside a clocked process', 'p <= p + a * b in a clocked process', 'wait for 10 ns', 'Reading test vectors from a file', 'A loop over the 8 bits of a byte'],
        answer: [0, 1, 4],
        explain: 'A clocked array read becomes block RAM, a multiply–accumulate a DSP block, and a fixed loop is unrolled into parallel logic. Delays and file I/O exist only in simulation.',
      },
      {
        type: 'numeric',
        q: 'T = 5 ns. The clock reaches the launching flip-flop at 0.9 ns and the capturing one at 1.0 ns. $t_{cq} = 0.4$ ns, the path has 4.1 ns of LUTs and routing, $t_{su} = 0.1$ ns and the clock uncertainty is 0.1 ns. What is the setup slack?',
        answer: 0.4,
        unit: 'ns',
        tolerance: 0.02,
        calc: { expr: '(5+1.0-0.1-0.1)-(0.9+0.4+4.1)', label: 'Required minus arrival' },
        explain: 'Arrival $= 0.9 + 0.4 + 4.1 = 5.4$ ns. Required $= 5 + 1.0 - 0.1 - 0.1 = 5.8$ ns. Slack $= 5.8 - 5.4 = +0.4$ ns: the path passes.',
      },
      {
        type: 'tf',
        q: 'A path with a hold violation can be fixed by lowering the clock frequency.',
        answer: false,
        explain: 'The hold check compares launch and capture at the same clock edge; the period does not appear in it. Hold is fixed with extra delay on the short path or less clock skew.',
      },
      {
        type: 'mcq',
        q: 'A path fails timing by 0.8 ns at 250 MHz. Which fix keeps the design’s throughput and is usually tried first?',
        choices: ['Insert a pipeline register in the path and align the other signals with it', 'Declare the path a false path', 'Lower the clock to 200 MHz', 'Turn off timing-driven placement'],
        answer: 0,
        explain: 'Pipelining keeps one result per clock at the full rate, at the cost of latency. A false path hides the failure, and a slower clock lowers the throughput.',
      },
      {
        type: 'match',
        q: 'Match each term with its meaning.',
        pairs: [
          ['Netlist', 'the design as connected primitives, output of synthesis'],
          ['Technology mapping', 'covering logic with the target’s LUTs and blocks'],
          ['Retiming', 'moving registers through logic to balance stages'],
          ['False path', 'a path the timing analysis is told to ignore'],
        ],
        explain: 'Each is a step or tool in getting from HDL to a design that meets timing.',
      },
      { type: 'gen', exercise: 'sta-slack-fmax' },
    ],
  });
})();
