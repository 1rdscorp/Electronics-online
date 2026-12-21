/* Combinational building blocks — lesson: Multiplexers and demultiplexers */
(function () {
  'use strict';
  const R = String.raw;

  /* An 8-to-1 multiplexer built as a tree: two 4:1 muxes and a 2:1 mux. */
  function muxTreeSvg() {
    const W = 560, H = 270;
    const txt = (x, y, s, o = '', col = 'var(--c-ink)', size = 12.5, w = 600) =>
      '<text x="' + x + '" y="' + y + '" ' + o + ' style="font:' + w + ' ' + size + 'px var(--font-body);fill:' + col + '">' + s + '</text>';
    const line = (pts, col = 'var(--c-muted)', wd = 1.8) =>
      '<polyline points="' + pts.map((p) => p.join(',')).join(' ') + '" style="fill:none;stroke:' + col + ';stroke-width:' + wd + ';stroke-linejoin:round"/>';
    const trap = (x, y, w, h, label, col) =>
      '<polygon points="' + [[x, y], [x + w, y + h * 0.2], [x + w, y + h * 0.8], [x, y + h]].map((p) => p.join(',')).join(' ') +
      '" style="fill:var(--c-panel);stroke:' + col + ';stroke-width:2"/>' + txt(x + w / 2, y + h / 2 + 4, label, 'text-anchor="middle"', col, 12.5, 700);
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="An 8-to-1 multiplexer built from two 4-to-1 multiplexers and one 2-to-1 multiplexer">';
    const A = { x: 120, y: 16, w: 70, h: 104 }, B = { x: 120, y: 140, w: 70, h: 104 }, C = { x: 330, y: 70, w: 64, h: 120 };
    [A, B].forEach((m, k) => {
      for (let i = 0; i < 4; i++) {
        const y = m.y + 16 + i * 24;
        s += line([[70, y], [m.x, y]]);
        s += txt(62, y + 4, 'D' + '₀₁₂₃₄₅₆₇'[k * 4 + i], 'text-anchor="end"', 'var(--c-ink)', 12);
      }
      s += trap(m.x, m.y, m.w, m.h, '4 : 1', 'var(--c-digital)');
    });
    // outputs of the first level into the 2:1 mux
    const yA = A.y + A.h / 2, yB = B.y + B.h / 2;
    const c0 = C.y + C.h * 0.33, c1 = C.y + C.h * 0.67;
    s += line([[A.x + A.w, yA], [270, yA], [270, c0], [C.x, c0]], 'var(--c-digital)', 2);
    s += line([[B.x + B.w, yB], [290, yB], [290, c1], [C.x, c1]], 'var(--c-digital)', 2);
    s += txt(214, yA - 7, 'Y<tspan dy="3" style="font-size:9px">a</tspan>', '', 'var(--c-muted)', 11.5);
    s += txt(214, yB - 7, 'Y<tspan dy="3" style="font-size:9px">b</tspan>', '', 'var(--c-muted)', 11.5);
    s += txt(C.x + 6, c0 + 4, '0', '', 'var(--c-muted)', 10.5);
    s += txt(C.x + 6, c1 + 4, '1', '', 'var(--c-muted)', 10.5);
    s += trap(C.x, C.y, C.w, C.h, '2 : 1', 'var(--c-accent)');
    s += line([[C.x + C.w, C.y + C.h / 2], [470, C.y + C.h / 2]], 'var(--c-good)', 2.4);
    s += txt(478, C.y + C.h / 2 + 5, 'Y', '', 'var(--c-good)', 15, 700);
    // select lines
    s += line([[A.x + A.w / 2, A.y + A.h - 10], [A.x + A.w / 2, 130], [40, 130]], 'var(--c-warn)', 1.6);
    s += line([[B.x + B.w / 2, B.y + B.h - 10], [B.x + B.w / 2, 258], [40, 258]], 'var(--c-warn)', 1.6);
    s += txt(36, 134, 'S₁S₀', 'text-anchor="end"', 'var(--c-warn)', 11.5);
    s += txt(36, 262, 'S₁S₀', 'text-anchor="end"', 'var(--c-warn)', 11.5);
    s += line([[C.x + C.w / 2, C.y + C.h - 8], [C.x + C.w / 2, 236], [420, 236]], 'var(--c-warn)', 1.6);
    s += txt(426, 240, 'S₂ (MSB)', '', 'var(--c-warn)', 11.5);
    return s + '</svg>';
  }

  EL.lesson({
    id: 'multiplexers',
    subcategory: 'combinational',
    title: 'Multiplexers and demultiplexers',
    summary: 'Choosing one of many signals with select lines: 2-to-1 and 4-to-1 multiplexers, their gate-level structure, mux trees, implementing logic functions with a mux, and demultiplexers for routing data.',
    level: 'beginner',
    minutes: 35,
    objectives: [
      'Describe what a multiplexer does and how many select lines a given number of inputs needs',
      'Write the Boolean expression of a 2-to-1 and a 4-to-1 multiplexer and draw its AND–OR structure',
      'Build a larger multiplexer from smaller ones (a mux tree)',
      'Implement a logic function of n variables with a multiplexer that has n − 1 select lines',
      'Explain what a demultiplexer does and how it relates to a decoder',
      'Recognize multiplexers as the routing switches of buses and FPGAs',
    ],
    references: [
      { book: 'brown', where: 'Chapter 4, sections 4.1 Multiplexers (including synthesis of logic functions using multiplexers) and 4.2.1 Demultiplexers' },
      { book: 'mano', where: 'Chapter 3, section 3-7 Selecting (multiplexers and their use to implement functions)' },
      { book: 'hwang', where: 'Chapter 4, section 4.9 Multiplexer' },
      { book: 'merrick', where: 'Chapter 6, Multiplexers and Demultiplexers (implementing a mux and a demux in Verilog and VHDL)' },
      { book: 'kleitz', where: 'Chapter 8, Code Converters, Multiplexers, and Demultiplexers (8-7 Multiplexers, 8-8 Demultiplexers)' },
      { book: 'maini', where: 'Chapter 8, Multiplexers and Demultiplexers (8.1 Multiplexer, 8.3 Demultiplexers and Decoders)' },
      { book: 'sarkar', where: 'Chapter 1, Combinational Circuits (1.29 Multiplexer Design Procedure and Applications, 1.30 Demultiplexers and Their Applications)' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.3.1 Multiplexers (Data Selectors) and Bilateral Switches, 12.3.2 Demultiplexers (Data Distributors) and Decoders)' },
    ],
    tags: ['multiplexer', 'mux', 'demultiplexer', 'select lines', 'data selector', 'bus'],
    blocks: [
      {
        type: 'text',
        md:
          'Picture the input selector on a stereo amplifier: several sources are plugged in at the back, one knob decides which of them reaches the speakers. A [[Multiplexer|multiplexer]] (or **mux**) is the digital version of that knob. It has several **data inputs**, one **output**, and a few [[Select line|select lines]] that carry a binary number — the number of the input that is passed through.\n\n' +
          'Nothing is stored and nothing is computed: the output simply *is* the chosen input, a few gate delays later. That makes the multiplexer one of the most useful parts in digital design. Whenever a circuit has to choose — which register feeds an adder, which sensor is read, which bit is sent next on a serial line — there is a mux.',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Counting select lines',
        md: R`With $n$ select lines you can name $2^{n}$ inputs. So a 2-input mux needs 1 select line, a 4-input mux needs 2, an 8-input mux needs 3, and a 16-input mux needs 4. Turned around: an $N$-input mux needs $\text{log}_{2}\,N$ select lines (rounded up) — the number of bits needed to count from 0 to $N-1$.`,
      },
      { type: 'text', md: '## The 2-to-1 multiplexer' },
      {
        type: 'text',
        md: R`The smallest mux has two data inputs $D_0$, $D_1$ and one select line $S$. When $S = 0$ the output follows $D_0$; when $S = 1$ it follows $D_1$. In words: “$D_0$ AND not-$S$, OR $D_1$ AND $S$”. Each AND gate acts as a gate that is opened by one value of $S$ — exactly one of them is open at any moment, and the OR gate collects whichever one is.`,
      },
      {
        type: 'formula',
        tex: R`Y = \overline{S}\,D_0 + S\,D_1`,
        caption: '2-to-1 multiplexer',
        where: [['S', 'select line'], ['D_0, D_1', 'data inputs'], ['Y', 'output']],
      },
      {
        type: 'table',
        caption: 'Compact function table of a 2-to-1 mux. Writing the data inputs into the output column saves listing all eight rows.',
        head: ['S', 'Y'],
        rows: [['0', '$D_0$'], ['1', '$D_1$']],
      },
      { type: 'text', md: '## The 4-to-1 multiplexer, gate by gate' },
      {
        type: 'text',
        md: R`With two select lines $S_1 S_0$ there are four data inputs. The structure is the same idea scaled up: **one AND gate per data input**, each enabled by one combination of the select lines, followed by a single OR gate. The select lines and their complements (made by two inverters) run past the AND gates as vertical “rails”, and each AND gate taps the two rails that spell its own number.`,
      },
      {
        type: 'formula',
        tex: R`Y = m_0 D_0 + m_1 D_1 + m_2 D_2 + m_3 D_3`,
        caption: R`4-to-1 multiplexer: each term is one AND gate, enabled by one minterm $m_i$ of the select lines`,
        where: [
          ['m_0', R`$\overline{S_1}\,\overline{S_0}$ (select = 00)`],
          ['m_1', R`$\overline{S_1}\,S_0$ (select = 01)`],
          ['m_2', R`$S_1\,\overline{S_0}$ (select = 10)`],
          ['m_3', R`$S_1\,S_0$ (select = 11)`],
        ],
      },
      {
        type: 'sim',
        id: 'mux-demux',
        params: { mode: 'mux' },
        caption: 'Set the data bits D₃–D₀ and the select lines S₁, S₀. The highlighted path shows the one AND gate that is open; dots travel along it, and changes ripple through the gates with a visible delay. Change a data input that is *not* selected and watch nothing happen at the output.',
      },
      {
        type: 'table',
        caption: 'Function table of the 4-to-1 multiplexer',
        head: ['$S_1$', '$S_0$', 'AND gate that is enabled', 'Y'],
        rows: [
          ['0', '0', '$\\overline{S_1}\\,\\overline{S_0}\\,D_0$', '$D_0$'],
          ['0', '1', '$\\overline{S_1}\\,S_0\\,D_1$', '$D_1$'],
          ['1', '0', '$S_1\\,\\overline{S_0}\\,D_2$', '$D_2$'],
          ['1', '1', '$S_1\\,S_0\\,D_3$', '$D_3$'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A 4-to-1 mux has $D_3D_2D_1D_0 = 0110$ and $S_1S_0 = 01$. What is the output?',
          choices: ['0', '1', 'It depends on $D_0$ and $D_1$ together', 'Both 0 and 1 (conflict)'],
          answer: 1,
          explain: 'S₁S₀ = 01 is the number 1, so the output copies D₁. In the pattern D₃D₂D₁D₀ = 0110, D₁ is the second bit from the right: **1**.',
        },
      },
      { type: 'text', md: '## Bigger multiplexers: mux trees' },
      {
        type: 'text',
        md:
          'Integrated multiplexers come with 2, 4, 8 or 16 inputs, but you can always build a larger one from smaller ones. Arrange them as a **tree**: the first level of muxes uses the **low** select bits to pick one input inside each group, and the next level uses the **high** bits to pick which group wins.\n\n' +
          'For an 8-to-1 mux, two 4-to-1 muxes share $S_1S_0$ and pick one input from $D_0$–$D_3$ and one from $D_4$–$D_7$; a 2-to-1 mux controlled by $S_2$ chooses between them. A 16-to-1 mux can be made from five 4-to-1 muxes: four in the first level, one in the second.',
      },
      {
        type: 'figure',
        svg: muxTreeSvg(),
        caption: 'An 8-to-1 multiplexer as a tree. Select code S₂S₁S₀ = 110 (6): both first-level muxes pick their input number 2 (D₂ and D₆); S₂ = 1 then chooses the lower one, so Y = D₆.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'How many 2-to-1 multiplexers do you need to build an 8-to-1 multiplexer as a tree?',
          answer: 7,
          placeholder: 'a whole number',
          tolerance: 0,
          calc: '8-1',
          explain: 'First level: 4 muxes (8 inputs → 4 signals), second level: 2 (→ 2 signals), last level: 1. 4 + 2 + 1 = **7**. In general a tree of 2-to-1 muxes for N inputs needs N − 1 of them.',
        },
      },
      { type: 'text', md: '## Implementing a logic function with a mux' },
      {
        type: 'text',
        md:
          'A mux is a *universal* logic block. Connect the variables of a function to the select lines and wire each data input to the function’s value for that row of the [[Truth table|truth table]] (a constant 0 or 1). The mux then *looks up* the answer — exactly how the look-up tables inside an [[FPGA]] work.\n\n' +
          'There is a neat saving: a function of $n$ variables only needs a mux with $n-1$ select lines. Use all variables but the last as the select lines. Each select combination then covers **two** rows of the truth table that differ only in the last variable, say $C$. In those two rows the function can only behave in four ways — always 0, always 1, equal to $C$, or equal to $\\overline{C}$ — so each data input is connected to $0$, $1$, $C$ or $\\overline{C}$.',
      },
      {
        type: 'example',
        title: 'A 3-variable function on a 4-to-1 mux',
        problem: R`Implement $F(A,B,C) = \sum m(0, 3, 4, 5)$ — it is 1 for the input numbers 0, 3, 4 and 5 — with one 4-to-1 multiplexer and, if needed, one inverter.`,
        steps: [
          'Use $A$ and $B$ as the select lines ($S_1 = A$, $S_0 = B$). Each combination of $A B$ selects one data input and covers two rows of the truth table: $C = 0$ and $C = 1$.',
          R`$AB = 00$ covers rows 0 and 1: $F = 1$ for row 0 ($C=0$) and $F = 0$ for row 1 ($C=1$). So $F = \overline{C}$ → connect $D_0 = \overline{C}$.`,
          R`$AB = 01$ covers rows 2 and 3: $F = 0$ then $1$, so $F = C$ → $D_1 = C$.`,
          R`$AB = 10$ covers rows 4 and 5: $F = 1$ in both → $D_2 = 1$ (tie to the supply).`,
          R`$AB = 11$ covers rows 6 and 7: $F = 0$ in both → $D_3 = 0$ (tie to ground).`,
          'Check one row: $A B C = 0 1 1$ (row 3) selects $D_1 = C = 1$ ✓. Row 7 ($111$) selects $D_3 = 0$ ✓.',
        ],
        answer: R`$S_1 = A$, $S_0 = B$, $D_0 = \overline{C}$, $D_1 = C$, $D_2 = 1$, $D_3 = 0$. One mux and one inverter replace a whole sum-of-products circuit.`,
      },
      {
        type: 'table',
        caption: 'The truth table of the example grouped in pairs: each pair becomes one data input.',
        head: ['A B (select)', 'F when C = 0', 'F when C = 1', 'connect data input to'],
        rows: [
          ['0 0', '1', '0', '$D_0 = \\overline{C}$'],
          ['0 1', '0', '1', '$D_1 = C$'],
          ['1 0', '1', '1', '$D_2 = 1$'],
          ['1 1', '0', '0', '$D_3 = 0$'],
        ],
      },
      { type: 'text', md: '## Demultiplexers' },
      {
        type: 'text',
        md:
          'A [[Demultiplexer|demultiplexer]] (**demux**) does the opposite job: it has **one** data input and $2^{n}$ outputs, and the select lines decide **which output receives the data**. All the other outputs stay at 0. Think of a railroad switch sending one train down one of several tracks.\n\n' +
          R`Inside, it is again one AND gate per output: output $Y_i$ is $D$ ANDed with the select combination for $i$, for example $Y_2 = S_1\,\overline{S_0}\,D$. If you look closely, that is a [[Decoder|decoder]] whose enable input is used as the data input — the next lesson builds on this.`,
      },
      {
        type: 'sim',
        id: 'mux-demux',
        title: 'Inside a 1-to-4 demultiplexer',
        params: { mode: 'demux' },
        caption: 'Demultiplexer mode: toggle the data input D and choose an output with S₁S₀. Only the selected output follows D; the others stay at 0.',
      },
      {
        type: 'compare',
        items: [
          { title: 'Multiplexer (many → one)', md: '* $2^{n}$ data inputs, $n$ select lines, 1 output\n* Output = the selected input\n* Used for: choosing a source, parallel-to-serial conversion, function look-up' },
          { title: 'Demultiplexer (one → many)', md: '* 1 data input, $n$ select lines, $2^{n}$ outputs\n* The selected output = the input, all others 0\n* Used for: steering data to a destination, serial-to-parallel conversion, enabling one device' },
        ],
      },
      { type: 'text', md: '## Routing data: buses and FPGAs' },
      {
        type: 'text',
        md:
          'Inside a processor, several registers must be able to send their contents to the same adder input. Wiring every register to the adder directly would short their outputs together, so a multiplexer sits in front of the adder and the control logic sets its select lines — this is a **bus** built from multiplexers. A mux and a demux can also share one wire between several sources and destinations by taking turns (*time-division multiplexing*), which is where the name comes from.\n\n' +
          'In an [[FPGA]] multiplexers are everywhere: the look-up tables are multiplexers whose data inputs are loaded from configuration memory, and the programmable routing between blocks is made of multiplexers too. In a hardware description language you rarely draw the gates — you describe the selection and the synthesis tool builds the mux:',
      },
      {
        type: 'code',
        caption: 'A 4-to-1 multiplexer. The selected signal assignment in VHDL and the conditional operator chain in Verilog both become multiplexer hardware in synthesis.',
        variants: [
          { lang: 'vhdl', code:
            'library ieee;\n' +
            'use ieee.std_logic_1164.all;\n' +
            '\n' +
            'entity mux4 is\n' +
            '  port (\n' +
            '    sel            : in  std_logic_vector(1 downto 0);\n' +
            '    d0, d1, d2, d3 : in  std_logic;\n' +
            '    y              : out std_logic\n' +
            '  );\n' +
            'end entity;\n' +
            '\n' +
            'architecture rtl of mux4 is\n' +
            'begin\n' +
            '  with sel select\n' +
            '    y <= d0 when "00",\n' +
            '         d1 when "01",\n' +
            '         d2 when "10",\n' +
            '         d3 when others;\n' +
            'end architecture;' },
          { lang: 'verilog', code:
            'module mux4 (\n' +
            '  input  wire [1:0] sel,\n' +
            '  input  wire       d0, d1, d2, d3,\n' +
            '  output wire       y\n' +
            ');\n' +
            '  assign y = (sel == 2\'d0) ? d0 :\n' +
            '             (sel == 2\'d1) ? d1 :\n' +
            '             (sel == 2\'d2) ? d2 : d3;\n' +
            'endmodule' },
        ],
      },
      { type: 'text', md: '## Multiplexers on a circuit board' },
      {
        type: 'text',
        md: 'Outside an FPGA a multiplexer is a chip, and the classic 74-series parts show the choices a designer has: how many inputs, how many copies in one package, and an active-low **enable** (older datasheets call it *strobe*) that forces the output to its inactive level whatever the select lines say.',
      },
      {
        type: 'table',
        caption: 'Multiplexer and demultiplexer chips of the 74HC family',
        head: ['Chip', 'What is inside', 'Worth knowing'],
        rows: [
          ['74HC157', 'four 2-to-1 multiplexers', 'one select line for all four: it switches a whole 4-bit word between two sources'],
          ['74HC153', 'two 4-to-1 multiplexers', 'both share $S_1S_0$; each half has its own enable'],
          ['74HC151', 'one 8-to-1 multiplexer', 'gives the output both true and inverted'],
          ['74HC138', 'a 3-to-8 decoder, also sold as a 1-to-8 demultiplexer', 'the data goes to an enable input; the outputs are active-low (next lesson)'],
        ],
      },
      {
        type: 'keypoints',
        items: [
          'A multiplexer passes the data input whose number is on the select lines to its single output; $n$ select lines choose among $2^{n}$ inputs.',
          R`Gate level: one AND gate per data input, each enabled by one select combination, plus an OR gate. $Y = \overline{S}\,D_0 + S\,D_1$ for the 2-to-1 mux.`,
          'Large muxes are built as trees: the first level uses the low select bits, the last level the high bits.',
          R`A mux with $n-1$ select lines implements any function of $n$ variables: each data input becomes $0$, $1$, the last variable or its complement.`,
          'A demultiplexer sends one input to the selected one of $2^{n}$ outputs; it is a decoder with the enable used as data.',
          'Buses, parallel/serial converters, FPGA look-up tables and FPGA routing are all built from multiplexers.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'A 4-to-1 multiplexer has inputs $D_0 = 1$, $D_1 = 0$, $D_2 = 0$, $D_3 = 1$ and select lines $S_1 S_0 = 10$. What is the output?',
        choices: ['0', '1', 'Undefined — two inputs are 1', 'Equal to $S_0$'],
        answer: 0,
        explain: 'S₁S₀ = 10 is binary 2, so the output is D₂ = **0**. The other inputs do not matter while they are not selected.',
      },
      {
        type: 'numeric',
        q: 'How many select lines does a 32-to-1 multiplexer need?',
        answer: 5,
        placeholder: 'a whole number',
        tolerance: 0,
        calc: 'log(32)/log(2)',
        explain: '2⁵ = 32, so **5** select lines can name all 32 inputs.',
      },
      {
        type: 'tf',
        q: 'In a multiplexer, changing a data input that is not currently selected changes the output.',
        answer: false,
        explain: 'Only the AND gate of the selected input is enabled; every other AND gate outputs 0 regardless of its data input. The output ignores unselected inputs.',
      },
      {
        type: 'mcq',
        q: R`You implement $F = A \oplus B$ with a 2-to-1 multiplexer whose select line is $A$. What do you connect to $D_0$ and $D_1$?`,
        choices: [R`$D_0 = B$, $D_1 = \overline{B}$`, R`$D_0 = \overline{B}$, $D_1 = B$`, '$D_0 = 0$, $D_1 = 1$', '$D_0 = B$, $D_1 = B$'],
        answer: 0,
        explain: 'When A = 0, A ⊕ B = B, so D₀ = B. When A = 1, A ⊕ B = B̄, so D₁ = B̄. (Any n-variable function fits a mux with n − 1 select lines.)',
      },
      {
        type: 'numeric',
        q: 'How many 4-to-1 multiplexers are needed to build a 16-to-1 multiplexer as a two-level tree?',
        answer: 5,
        placeholder: 'a whole number',
        tolerance: 0,
        calc: '16/4+1',
        explain: 'Four 4-to-1 muxes reduce 16 inputs to 4 signals (using S₁S₀); one more 4-to-1 mux controlled by S₃S₂ picks the final output: 4 + 1 = **5**.',
      },
      {
        type: 'match',
        q: 'Match each part with its role.',
        pairs: [
          ['Select lines', 'carry the number of the chosen input or output'],
          ['Multiplexer', 'many inputs, one output'],
          ['Demultiplexer', 'one input, many outputs'],
          ['AND gate inside a mux', 'lets one data input through when its select code is present'],
        ],
        explain: 'Select lines carry a binary number; a mux funnels many inputs to one output, a demux steers one input to many outputs, and each internal AND gate is enabled by exactly one select code.',
      },
      {
        type: 'multi',
        q: 'Which statements about a 1-to-4 demultiplexer are true? Select all that apply.',
        choices: [
          'It has two select lines',
          'The unselected outputs are 0',
          'It has four data inputs',
          'It behaves like a 2-to-4 decoder whose enable input carries the data',
        ],
        answer: [0, 1, 3],
        explain: 'A 1-to-4 demux has one data input, two select lines and four outputs. Unselected outputs stay at 0, and the circuit is identical to a 2-to-4 decoder with the enable used as the data input.',
      },
      {
        type: 'order',
        q: 'Put the steps for implementing a 3-variable function with a 4-to-1 mux in order.',
        items: [
          'Write the truth table of the function',
          'Connect the first two variables to the select lines',
          'Group the rows in pairs that differ only in the last variable',
          'For each pair, decide whether the output is 0, 1, the last variable or its complement',
          'Wire each data input to that signal',
        ],
        explain: 'Start from the truth table, fix the select variables, split the table into pairs, find the behavior of each pair, then wire the data inputs.',
      },
      {
        type: 'mcq',
        q: 'Several registers must drive the same input of an adder, one at a time. What is the usual way to connect them?',
        choices: [
          'Join all register outputs together with a wire',
          'Put a multiplexer in front of the adder input and set its select lines',
          'Use a demultiplexer in front of the adder input',
          'Use an encoder in front of the adder input',
        ],
        answer: 1,
        explain: 'Joining outputs directly would make them fight each other. A **multiplexer** chooses which register reaches the adder; its select lines are driven by the control logic. This is a mux-based bus.',
      },
      { type: 'gen', exercise: 'mux-output' },
    ],
  });
})();
