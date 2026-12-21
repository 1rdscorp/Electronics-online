/* Sequential logic — lesson: Counters */
(function () {
  'use strict';
  const R = String.raw;

  /* Ripple delays: CLK and Q0..Q3 for the 7 → 8 step, each stage one t_cq later. */
  function rippleSvg() {
    const W = 560, H = 196;
    const x0 = 70, unit = 70; // one t_cq = 70 px
    const rows = [
      ['CLK', [[0, 0], [0.4, 1]]],
      ['Q₀', [[0, 1], [1.4, 0]]],
      ['Q₁', [[0, 1], [2.4, 0]]],
      ['Q₂', [[0, 1], [3.4, 0]]],
      ['Q₃', [[0, 0], [4.4, 1]]],
    ];
    const txt = (x, y, s, o = '', col = 'var(--c-ink)', size = 12, w = 600) =>
      '<text x="' + x + '" y="' + y + '" ' + o + ' style="font:' + w + ' ' + size + 'px var(--font-body);fill:' + col + '">' + s + '</text>';
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="Timing of a ripple counter going from 7 to 8: each output changes one flip-flop delay after the previous one">';
    const rh = 30;
    for (let k = 1; k <= 4; k++) {
      const xx = x0 + (0.4 + k) * unit;
      s += '<line x1="' + xx + '" y1="8" x2="' + xx + '" y2="' + (rows.length * rh + 8) + '" style="stroke:var(--c-grid);stroke-width:1;stroke-dasharray:3 3"/>';
    }
    rows.forEach(([name, ev], r) => {
      const top = 10 + r * rh + 4, bot = 10 + (r + 1) * rh - 6;
      let d = '';
      let x = x0;
      ev.forEach(([t, v], i) => {
        const xx = x0 + t * unit;
        const y = v ? top : bot;
        if (i === 0) d += 'M' + x + ' ' + y;
        else d += ' L' + xx + ' ' + (ev[i - 1][1] ? top : bot) + ' L' + xx + ' ' + y;
        x = xx;
      });
      d += ' L' + (x0 + 6.6 * unit) + ' ' + (ev[ev.length - 1][1] ? top : bot);
      const col = r === 0 ? 'var(--c-muted)' : 'var(--c-digital)';
      s += '<path d="' + d + '" style="fill:none;stroke:' + col + ';stroke-width:2"/>';
      s += txt(x0 - 12, (top + bot) / 2 + 4, name, 'text-anchor="end"', col, 12.5, 700);
    });
    // count values along the bottom
    const vals = [[0, '7'], [1.4, '6'], [2.4, '4'], [3.4, '0'], [4.4, '8']];
    const yb = 10 + rows.length * rh + 22;
    vals.forEach(([t, v], i) => {
      const xa = x0 + t * unit, xb = i + 1 < vals.length ? x0 + vals[i + 1][0] * unit : x0 + 6.6 * unit;
      s += '<rect x="' + (xa + 2) + '" y="' + (yb - 13) + '" width="' + (xb - xa - 4) + '" height="20" rx="5" style="fill:' + (i === 0 || i === 4 ? 'var(--c-panel)' : 'var(--c-warn)') + ';opacity:' + (i === 0 || i === 4 ? 1 : 0.25) + ';stroke:var(--c-line)"/>';
      s += txt((xa + xb) / 2, yb + 1, v, 'text-anchor="middle"', 'var(--c-ink)', 12, 700);
    });
    s += txt(x0 - 12, yb + 1, 'count', 'text-anchor="end"', 'var(--c-muted)', 11.5);
    s += txt(x0 + 0.9 * unit, 8 + 2, '← t<tspan baseline-shift="sub" style="font-size:8px">cq</tspan> →', 'text-anchor="middle"', 'var(--c-muted)', 10.5, 500);
    return s + '</svg>';
  }

  EL.lesson({
    id: 'counters',
    subcategory: 'sequential',
    title: 'Counters',
    summary: 'Counting clock pulses with flip-flops: ripple counters and their delays, synchronous counters, up/down counting, modulo-N and BCD counters, frequency division, and the counter behind every blinking LED on an FPGA board.',
    level: 'beginner',
    minutes: 45,
    objectives: [
      'Build a binary ripple counter from T flip-flops and explain how it counts up or down',
      'Explain why ripple counters pass through brief wrong states and how their delay adds up',
      'Design a synchronous binary counter with AND gates in its toggle chain',
      'Make a modulo-N counter with a reset, and explain the difference between an asynchronous clear and a synchronous reset',
      'Work out the number of flip-flops for a given modulus and the frequency at each output',
      'Use a counter to divide a fast clock down to a visible blink rate',
    ],
    references: [
      { book: 'brown', where: 'Chapter 5, sections 5.9 Counters (5.9.1 Asynchronous Counters, 5.9.2 Synchronous Counters, 5.9.3 Counters with Parallel Load), 5.10 Reset Synchronization and 5.11.1 BCD Counter' },
      { book: 'mano', where: 'Chapter 6, section 6-6 Microoperations on a Single Register: Ripple Counter, Synchronous Binary Counters and Other Counters' },
      { book: 'hwang', where: 'Chapter 8, section 8.3 Counters (binary up and up-down counters, BCD counters)' },
      { book: 'merrick', where: 'Chapter 5, Measuring Time on an FPGA (counting clock cycles); Chapter 6, Project #5: Selectively Blinking an LED (the second version, Trying Another Way, uses an ordinary counter to set the blink rate)' },
      { book: 'maini', where: 'Chapter 11, Counters and Registers (11.1 to 11.6 on ripple, synchronous and up/down counters, 11.7 Decade and BCD Counters)' },
      { book: 'kleitz', where: 'Chapter 12, Counter Circuits and VHDL State Machines (12-1 Analysis of Sequential Circuits, 12-2 Ripple Counters: JK FFs and VHDL Description, 12-3 Design of Divide-by-N Counters, 12-7 Synchronous Counters)' },
      { book: 'sarkar', where: 'Chapter 2, Sequential Circuit (2.5 Flip-Flop Used as a Divider Circuit, 2.8 Counters)' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.7 Counter ICs: 12.7.1 Asynchronous Counter (Ripple Counter) ICs, 12.7.2 Synchronous Counter ICs)' },
    ],
    tags: ['counter', 'ripple counter', 'synchronous counter', 'modulus', 'BCD counter', 'frequency divider', 'up/down counter'],
    blocks: [
      {
        type: 'text',
        md:
          'Write the binary numbers 0 to 15 in a column and look at each bit separately. The lowest bit flips on **every** step. The next bit flips every **second** step — exactly when the bit below it falls from 1 to 0. The bit after that flips every fourth step, again when the bit below it falls. Counting in binary is nothing but a chain of bits, each toggling when its lower neighbor goes from 1 to 0.\n\n' +
          'A T flip-flop with $T = 1$ toggles on every clock edge, so a chain of them **is** a [[Counter|counter]]. Counters count events, measure time, divide frequencies and step through sequences; together with registers they are the most common sequential circuits.',
      },
      { type: 'text', md: '## The ripple counter' },
      {
        type: 'text',
        md:
          R`Take four rising-edge T flip-flops with $T = 1$. The clock drives only $FF_0$, so $Q_0$ toggles on every clock edge. $FF_1$ should toggle when $Q_0$ **falls** — but it reacts to rising edges. Its clock input is therefore connected to $\overline{Q_0}$, which rises exactly when $Q_0$ falls. The same connection is repeated down the chain. (With falling-edge flip-flops you would use $Q$ directly.)` + '\n\n' +
          R`To count **down**, clock each stage from $Q$ of the previous one instead: then a bit toggles when the bit below it rises from 0 to 1, which is exactly what happens when you count backward (0000 → 1111 → 1110 → …).`,
      },
      {
        type: 'sim',
        id: 'counter-sim',
        params: { mode: 'ripple', dir: 'up', modN: 16 },
        caption: 'A 4-bit ripple counter. Only FF₀ sees the clock; each later flip-flop is clocked by the one before it. Watch the staggered edges in the timing diagram and the brief in-between values on the count row. Try *Down*, and turn off the auto clock to step with *Clock pulse*.',
      },
      {
        type: 'text',
        md: R`The flip-flops are not clocked together, which is why this design is also called an **asynchronous** counter. Each flip-flop only starts to change after the one before it has changed — a delay of one clock-to-Q time $t_{cq}$ per stage. The change *ripples* along the chain, and on the way the outputs show values that are not part of the count. Going from 7 to 8 is the worst case for 4 bits: 0111 → 0110 → 0100 → 0000 → 1000.`,
      },
      {
        type: 'figure',
        svg: rippleSvg(),
        caption: 'A 4-bit ripple counter going from 7 to 8. Each output changes one flip-flop delay after the previous one, so the counter briefly reads 6, 4 and 0 (orange) before it settles at 8.',
      },
      {
        type: 'example',
        title: 'How long does the ripple take?',
        problem: 'An 8-bit ripple counter is built from flip-flops with $t_{cq} = 10\\text{ ns}$. How long after a clock edge is the count guaranteed to be correct, and what is the highest clock frequency at which the settled count can still be read once per clock period?',
        steps: [
          'In the worst case (for example 0111 1111 → 1000 0000) the change ripples through all 8 stages, each adding 10 ns.',
          'Settling time = 8 × 10 ns = **80 ns**.',
          'If the count must be stable (and read) within every clock period, the period must be at least 80 ns: $f \\le 1 / 80\\text{ ns} = 12.5\\text{ MHz}$.',
          'The first flip-flop alone could toggle much faster — the ripple counter still *counts* correctly at higher frequencies, but its outputs are never all valid at the same time.',
        ],
        answer: '80 ns worst-case settling time, so at most 12.5 MHz if the count must be read every period.',
      },
      { type: 'text', md: '## The synchronous counter' },
      {
        type: 'text',
        md:
          'A **synchronous** counter drives every flip-flop from the **same** clock, so all bits change together, one $t_{cq}$ after the edge. Each flip-flop now needs to know *whether* to toggle at the coming edge. From the counting pattern: a bit toggles when **all lower bits are 1**. So $T_0 = 1$, $T_1 = Q_0$, $T_2 = Q_0Q_1$, $T_3 = Q_0Q_1Q_2$ — a chain of AND gates, each one adding one more bit to the previous product.\n\n' +
          R`For counting down, a bit toggles when all lower bits are **0**, so the AND gates take $\overline{Q}$ instead of $Q$. An up/down counter puts a 2-to-1 multiplexer in front of each AND input to choose between $Q$ and $\overline{Q}$.`,
      },
      {
        type: 'table',
        caption: 'Toggle conditions of a 4-bit synchronous counter',
        head: ['Bit', 'Counting up: toggles when', 'Counting down: toggles when'],
        rows: [
          ['$Q_0$', 'always ($T_0 = 1$)', 'always ($T_0 = 1$)'],
          ['$Q_1$', '$Q_0 = 1$', '$Q_0 = 0$'],
          ['$Q_2$', '$Q_0Q_1 = 11$', '$Q_0 = Q_1 = 0$'],
          ['$Q_3$', '$Q_0Q_1Q_2 = 111$', '$Q_0 = Q_1 = Q_2 = 0$'],
        ],
      },
      {
        type: 'sim',
        id: 'counter-sim',
        params: { mode: 'sync', dir: 'up', modN: 16 },
        caption: 'The same counter built synchronously: one clock bus, AND gates in the toggle chain. All outputs change together, so the count row shows no in-between values.',
      },
      {
        type: 'compare',
        items: [
          { title: 'Ripple (asynchronous)', md: '* Clock only on the first flip-flop\n* No extra gates — the cheapest counter\n* Delay grows with the number of bits\n* Shows wrong transient values; decoding them gives glitches' },
          { title: 'Synchronous', md: '* One clock for all flip-flops\n* Needs AND gates (or lookahead) for the toggle conditions\n* All bits change together after one $t_{cq}$\n* The standard choice in synchronous and FPGA designs' },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'In a 4-bit synchronous up-counter, what is the toggle input of $FF_3$?',
          choices: ['$T_3 = Q_0\\,Q_1\\,Q_2$', '$T_3 = Q_2$', '$T_3 = Q_0 + Q_1 + Q_2$', '$T_3 = 1$'],
          answer: 0,
          explain: 'Bit 3 must toggle only when all lower bits are 1 (…0111 → …1000), so its T input is the AND of Q₀, Q₁ and Q₂.',
        },
      },
      { type: 'text', md: '## Modulo-N counters' },
      {
        type: 'text',
        md:
          R`A 4-bit counter has 16 states, so it counts **modulo 16**: 0 to 15 and around again. Often a different [[Modulus|modulus]] is needed — 10 for a decimal digit, 60 for seconds, 12 for hours. A **modulo-N** counter needs enough flip-flops to reach $N - 1$: $n$ flip-flops give $2^{n}$ states, so $n$ is the smallest whole number with $2^{n} \ge N$. A detector then cuts the sequence short.` + '\n\n' +
          '* **Asynchronous clear (ripple style).** Detect the count $N$ and use it to clear all flip-flops at once. The counter really does enter state $N$, but only for the few nanoseconds the clear needs — a short **glitch**. It works, but the glitch can upset logic that decodes the count, and if the flip-flops clear at slightly different times the result is unreliable.\n' +
          R`* **Synchronous reset.** Detect $N - 1$ and make every flip-flop load 0 at the **next** clock edge. Every state lasts a full clock period and nothing ever glitches. This is the method to use in synchronous designs.`,
      },
      {
        type: 'sim',
        id: 'counter-sim',
        params: { mode: 'ripple', dir: 'up', modN: 10 },
        caption: 'A mod-10 ripple counter with an asynchronous clear: watch for the brief value 10 on the count row each time the counter wraps. Switch to *Synchronous* to see the clean version that resets on the clock edge after 9.',
      },
      {
        type: 'text',
        md:
          'The **BCD** (decade) counter is the mod-10 counter 0000 … 1001. Each decade counter produces a **carry** (or *terminal count*) signal while it reads 9; connecting that signal to the count enable of a second decade counter makes a two-digit decimal counter (00 to 99), and so on. Each digit can drive a BCD-to-seven-segment decoder directly.',
      },
      {
        type: 'example',
        title: 'Designing a mod-6 counter',
        problem: 'Design a synchronous counter that counts 0, 1, 2, 3, 4, 5, 0, … Which flip-flops and which detector do you need?',
        steps: [
          'Six states need $n$ flip-flops with $2^{n} \\ge 6$: $2^{2} = 4$ is too few, $2^{3} = 8$ is enough → **3 flip-flops**.',
          'Start from a 3-bit synchronous up-counter ($T_0 = 1$, $T_1 = Q_0$, $T_2 = Q_0Q_1$).',
          'The last state is $5 = 101$. A detector for it: $Q_2\\,\\overline{Q_1}\\,Q_0$. Since states 6 and 7 never occur, $Q_2Q_0$ is enough.',
          'Use the detector as a synchronous reset: when it is 1, the next clock edge loads 000 instead of counting to 6.',
        ],
        answer: '3 flip-flops; synchronous reset when Q₂Q₀ = 1 (count 5), giving the sequence 0–5.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'How many flip-flops does a modulo-12 counter need?',
          answer: 4,
          placeholder: 'a whole number',
          tolerance: 0,
          calc: { expr: 'log(12)/log(2)', label: 'log₂ 12, rounded up', round: 'up' },
          explain: '2³ = 8 < 12 ≤ 16 = 2⁴, so **4** flip-flops are needed (4 of the 16 states are unused).',
        },
      },
      { type: 'text', md: '## Counters divide frequency' },
      {
        type: 'text',
        md:
          R`Look at the timing diagram of the binary counter again: $Q_0$ completes one cycle every 2 clock periods, $Q_1$ every 4, $Q_2$ every 8 and $Q_3$ every 16. Each stage **divides the frequency by 2**, so output $Q_k$ has frequency $f_{clk} / 2^{k+1}$. A mod-$N$ counter divides by $N$: its most significant bit (or its terminal-count signal) repeats once every $N$ clock periods.`,
      },
      {
        type: 'formula',
        tex: R`f_{Q_k} = \frac{f_{clk}}{2^{k+1}}`,
        caption: R`Frequency at output $Q_k$ of a binary counter ($k = 0$ for the first stage)`,
      },
      {
        type: 'example',
        title: 'Blinking an LED from a 50 MHz clock',
        problem: 'An FPGA board has a 50 MHz clock. (a) Which bit of a free-running binary counter blinks an LED at roughly 1 Hz? (b) How would you make the blink exactly 1 Hz?',
        steps: [
          'Driving the LED from the clock directly would make it blink 50 million times a second — it would just look dimly lit.',
          R`(a) Bit $k$ of a counter runs at $50\text{ MHz} / 2^{k+1}$. We need $2^{k+1} \approx 50 \times 10^{6}$: $2^{26} \approx 67 \times 10^{6}$, so $k = 25$ gives $50\text{ MHz} / 2^{26} \approx 0.75\text{ Hz}$ — close enough for a heartbeat LED. The counter needs 26 flip-flops ($Q_0$ to $Q_{25}$).`,
          R`(b) For exactly 1 Hz the LED must toggle every 0.5 s = 25,000,000 clock periods. Use a mod-25,000,000 counter (it needs 25 bits, since $2^{25} \approx 33.5$ million) and toggle a flip-flop driving the LED each time the counter wraps from 24,999,999 to 0.`,
        ],
        answer: '(a) Counter bit 25 (≈ 0.75 Hz). (b) A mod-25,000,000 counter whose wrap-around toggles the LED flip-flop: exactly 1 Hz.',
      },
      {
        type: 'code',
        caption: 'The exact 1 Hz blinker of the example: a synchronous mod-25,000,000 counter and a toggle flip-flop.',
        variants: [
          { lang: 'vhdl', code:
            'library ieee;\n' +
            'use ieee.std_logic_1164.all;\n' +
            '\n' +
            'entity blink is\n' +
            '  port (\n' +
            '    clk : in  std_logic;    -- 50 MHz board clock\n' +
            '    led : out std_logic\n' +
            '  );\n' +
            'end entity;\n' +
            '\n' +
            'architecture rtl of blink is\n' +
            '  constant HALF : natural := 25_000_000;  -- cycles per half period\n' +
            '  signal count  : natural range 0 to HALF - 1 := 0;\n' +
            '  signal t      : std_logic := \'0\';\n' +
            'begin\n' +
            '  process (clk)\n' +
            '  begin\n' +
            '    if rising_edge(clk) then\n' +
            '      if count = HALF - 1 then\n' +
            '        count <= 0;         -- synchronous reset: modulo HALF\n' +
            '        t     <= not t;     -- T flip-flop: toggle once per wrap\n' +
            '      else\n' +
            '        count <= count + 1;\n' +
            '      end if;\n' +
            '    end if;\n' +
            '  end process;\n' +
            '  led <= t;\n' +
            'end architecture;' },
          { lang: 'verilog', code:
            'module blink (\n' +
            '  input  wire clk,          // 50 MHz board clock\n' +
            '  output reg  led = 1\'b0\n' +
            ');\n' +
            '  localparam HALF = 25_000_000;   // clock cycles per half period\n' +
            '  reg [24:0] count = 0;\n' +
            '  always @(posedge clk)\n' +
            '    if (count == HALF - 1) begin\n' +
            '      count <= 0;          // synchronous reset: modulo HALF\n' +
            '      led   <= ~led;       // T flip-flop: toggle once per wrap\n' +
            '    end else\n' +
            '      count <= count + 1;\n' +
            'endmodule' },
        ],
      },
      { type: 'text', md: '## Build it yourself' },
      {
        type: 'sim',
        id: 'logic-builder',
        params: { preset: 'counter-2bit', height: 400, panels: ['timing'] },
        caption: 'A 2-bit synchronous counter from two D flip-flops in the logic circuit builder. Step the clock and follow Q₁Q₀ through 00, 01, 10, 11 on the timing view; then try making it count down. The guided lab [Build a 2-bit synchronous counter](#lab-build-counter-lab) takes it step by step.',
      },
      { type: 'text', md: '## Counters on a circuit board' },
      {
        type: 'text',
        md:
          'In an FPGA you write a counter in a few lines of HDL. On a circuit board you buy it: a single chip holds four flip-flops with the counting logic and the extra pins a real design needs. The 74HC160–163 family are synchronous decade and binary counters with a clear, a parallel load to start from any value, two count-enable inputs and a terminal-count output that enables the next chip, so two or three of them cascade into a counter for 00–99 or 000–999. Ripple counter chips such as the 74HC393 or the 12-stage 74HC4040 are cheaper still for plain frequency division. [Counter ICs](#lesson-counter-ics) shows how to read their function tables, cascade them, make them divide by any N with a clear or a preset, and decode their outputs without the spikes a ripple counter produces.\n\n' +
          'A counter is only as good as the clock that drives it. For a rough clock — a blinking LED, a tone — a [555 astable](#lesson-multivibrators-555) or a Schmitt-trigger RC oscillator will do; anything that keeps time needs a crystal oscillator divided down by a chain of counters, which [One-shots, clock oscillators and power-on reset](#lesson-monostables-clocks) explains.',
      },
      {
        type: 'keypoints',
        items: [
          'Counting in binary = each bit toggles when the bit below it falls from 1 to 0. A chain of T flip-flops with T = 1 is a counter.',
          R`Ripple counter: each stage is clocked by the previous one ($\overline{Q}$ for up, $Q$ for down with rising-edge flip-flops). Cheap, but the delay adds up and wrong transient values appear.`,
          'Synchronous counter: one shared clock; $T_k$ is the AND of all lower bits (of the complements for down-counting). All bits change together.',
          R`A mod-$N$ counter needs $n$ flip-flops with $2^{n} \ge N$. Prefer a synchronous reset at $N - 1$ to an asynchronous clear at $N$, which causes a glitch.`,
          R`Output $Q_k$ of a binary counter runs at $f_{clk}/2^{k+1}$; a mod-$N$ counter divides by $N$. This is how FPGAs make slow signals such as LED blink rates from a fast clock.`,
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'In a ripple up-counter built from **rising-edge** T flip-flops, what drives the clock input of $FF_1$?',
        choices: [R`$\overline{Q_0}$`, '$Q_0$', 'The system clock', R`$Q_0 \cdot \overline{Q_1}$`],
        answer: 0,
        explain: 'FF₁ must toggle when Q₀ falls from 1 to 0. At that moment Q̄₀ rises, which is the edge a rising-edge flip-flop reacts to.',
      },
      {
        type: 'mcq',
        q: 'A 4-bit ripple counter goes from 0111 to 1000. Which output is the **last** to change?',
        choices: ['$Q_3$', '$Q_0$', '$Q_1$', 'All change at the same time'],
        answer: 0,
        explain: 'Q₀ changes first, its change clocks FF₁, whose change clocks FF₂, which finally clocks FF₃. **Q₃** changes last, three flip-flop delays after Q₀.',
      },
      {
        type: 'tf',
        q: 'In a synchronous counter, all flip-flops receive the same clock signal.',
        answer: true,
        explain: 'That is the definition of synchronous: one shared clock. Gates on the T (or D) inputs decide which flip-flops toggle at each edge.',
      },
      {
        type: 'numeric',
        q: 'A 1 kHz clock drives a 4-bit binary counter. What is the frequency of output $Q_2$?',
        answer: 125,
        unit: 'Hz',
        tolerance: 0.01,
        calc: '1000/2^3',
        explain: 'Q₂ is the third stage: f / 2³ = 1000 Hz / 8 = **125 Hz**.',
      },
      {
        type: 'mcq',
        q: 'A mod-10 ripple counter uses an asynchronous clear that is activated when the count reaches 1010. What do you see on its outputs every tenth clock pulse?',
        choices: [
          'A brief glitch state 1010 before the counter clears to 0000',
          'The counter stops at 1001 forever',
          'The value 1010 for one full clock period',
          'Nothing unusual: 1010 never appears',
        ],
        answer: 0,
        explain: 'The counter must actually reach 1010 for the detector to fire, so that state appears for a few nanoseconds before the clear takes effect — a glitch. A synchronous reset at 1001 avoids it.',
      },
      {
        type: 'multi',
        q: 'Which statements about a BCD (decade) counter are true? Select all that apply.',
        choices: [
          'It counts from 0000 to 1001 and then returns to 0000',
          'It needs 4 flip-flops',
          'It needs 10 flip-flops, one per digit',
          'Several of them can be cascaded to count in decimal digits',
        ],
        answer: [0, 1, 3],
        explain: 'A decade counter is a mod-10 counter: 4 flip-flops (2⁴ = 16 ≥ 10), sequence 0–9. Its carry output enables the next digit’s counter.',
      },
      {
        type: 'match',
        q: 'Match each counter output (driven by a 64 kHz clock, free-running binary counter) with its frequency.',
        pairs: [
          ['$Q_0$', '32 kHz'],
          ['$Q_1$', '16 kHz'],
          ['$Q_3$', '4 kHz'],
          ['$Q_5$', '1 kHz'],
        ],
        explain: 'Each stage halves the frequency: $Q_k$ runs at $64\\text{ kHz} / 2^{k+1}$.',
      },
      {
        type: 'order',
        q: 'A synchronous mod-6 up-counter is at 4. Put the next four counter values in order.',
        items: ['5', '0', '1', '2'],
        explain: 'It counts 4 → 5, then the synchronous reset at 5 loads 0 at the next edge, and counting continues 1, 2 …',
      },
      { type: 'gen', exercise: 'counter-after-n' },
      { type: 'gen', exercise: 'flipflops-for-modn' },
    ],
  });
})();
