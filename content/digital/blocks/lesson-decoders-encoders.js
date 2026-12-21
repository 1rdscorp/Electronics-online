/* Combinational building blocks — lesson: Decoders, encoders and seven-segment displays */
(function () {
  'use strict';
  const R = String.raw;

  /* A 3-to-8 decoder built from two 2-to-4 decoders with enables. */
  function decoderTreeSvg() {
    const W = 560, H = 250;
    const txt = (x, y, s, o = '', col = 'var(--c-ink)', size = 12, w = 600) =>
      '<text x="' + x + '" y="' + y + '" ' + o + ' style="font:' + w + ' ' + size + 'px var(--font-body);fill:' + col + '">' + s + '</text>';
    const line = (pts, col = 'var(--c-muted)', wd = 1.8) =>
      '<polyline points="' + pts.map((p) => p.join(',')).join(' ') + '" style="fill:none;stroke:' + col + ';stroke-width:' + wd + ';stroke-linejoin:round"/>';
    const box = (x, y, w, h, label, sub) =>
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8" style="fill:var(--c-panel);stroke:var(--c-digital);stroke-width:2"/>' +
      txt(x + w / 2, y + h / 2 - 2, label, 'text-anchor="middle"', 'var(--c-digital)', 13, 700) + txt(x + w / 2, y + h / 2 + 15, sub, 'text-anchor="middle"', 'var(--c-muted)', 11, 500);
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="A 3-to-8 decoder built from two 2-to-4 decoders">';
    const T = { x: 230, y: 14, w: 120, h: 100 }, B = { x: 230, y: 136, w: 120, h: 100 };
    s += box(T.x, T.y, T.w, T.h, '2-to-4', 'decoder');
    s += box(B.x, B.y, B.w, B.h, '2-to-4', 'decoder');
    // outputs
    for (let i = 0; i < 4; i++) {
      const yT = T.y + 20 + i * 20, yB = B.y + 20 + i * 20;
      s += line([[T.x + T.w, yT], [420, yT]]);
      s += line([[B.x + B.w, yB], [420, yB]]);
      s += txt(428, yT + 4, 'Y' + '₀₁₂₃₄₅₆₇'[i], '', 'var(--c-ink)', 12);
      s += txt(428, yB + 4, 'Y' + '₀₁₂₃₄₅₆₇'[i + 4], '', 'var(--c-ink)', 12);
    }
    s += txt(470, T.y + 54, 'A₂ = 0', '', 'var(--c-muted)', 11.5);
    s += txt(470, B.y + 54, 'A₂ = 1', '', 'var(--c-muted)', 11.5);
    // address bits A1 A0 to both
    s += line([[40, 40], [T.x, 40]], 'var(--c-digital)', 1.8);
    s += line([[40, 70], [T.x, 70]], 'var(--c-digital)', 1.8);
    s += line([[150, 40], [150, B.y + 26], [B.x, B.y + 26]], 'var(--c-digital)', 1.8);
    s += line([[170, 70], [170, B.y + 56], [B.x, B.y + 56]], 'var(--c-digital)', 1.8);
    s += '<circle cx="150" cy="40" r="3.5" style="fill:var(--c-digital)"/><circle cx="170" cy="70" r="3.5" style="fill:var(--c-digital)"/>';
    s += txt(34, 44, 'A₁', 'text-anchor="end"');
    s += txt(34, 74, 'A₀', 'text-anchor="end"');
    // A2 to enables: direct to the lower, through an inverter to the upper
    s += line([[40, 214], [B.x, 214]], 'var(--c-warn)', 1.8);
    s += txt(34, 218, 'A₂', 'text-anchor="end"');
    s += line([[100, 214], [100, 152]], 'var(--c-warn)', 1.8);
    s += '<circle cx="100" cy="214" r="3.5" style="fill:var(--c-warn)"/>';
    s += '<polygon points="88,152 112,152 100,132" style="fill:var(--c-panel);stroke:var(--c-warn);stroke-width:1.8"/>';
    s += '<circle cx="100" cy="128" r="4" style="fill:var(--c-panel);stroke:var(--c-warn);stroke-width:1.8"/>';
    s += line([[100, 124], [100, 98], [T.x, 98]], 'var(--c-warn)', 1.8);
    s += txt(112, 146, 'NOT', '', 'var(--c-muted)', 10, 500);
    s += txt(T.x + 6, 102, 'EN', '', 'var(--c-warn)', 10.5);
    s += txt(B.x + 6, 218, 'EN', '', 'var(--c-warn)', 10.5);
    return s + '</svg>';
  }

  EL.lesson({
    id: 'decoders-encoders',
    subcategory: 'combinational',
    title: 'Decoders, encoders and seven-segment displays',
    summary: 'Turning a binary code into one active line and back again: n-to-2ⁿ decoders with enable, decoder trees, building logic from decoders, binary and priority encoders, and BCD-to-seven-segment decoding.',
    level: 'beginner',
    minutes: 40,
    objectives: [
      'Explain what an n-to-2ⁿ decoder does and write its output expressions, including the enable input',
      'Read decoders with active-low outputs',
      'Build a larger decoder from smaller ones with enables (a decoder tree)',
      'Implement logic functions with a decoder and OR gates',
      'Describe binary and priority encoders and the role of the valid output',
      'Work out which segments a BCD-to-seven-segment decoder lights for each digit',
    ],
    references: [
      { book: 'brown', where: 'Chapter 4, sections 4.2 Decoders, 4.3 Encoders and 4.4 Code Converters' },
      { book: 'mano', where: 'Chapter 3, sections 3-5 Decoding and 3-6 Encoding' },
      { book: 'hwang', where: 'Chapter 4, sections 4.7 Decoder and 4.8 Encoder' },
      { book: 'merrick', where: 'Chapter 8, Using the Seven-Segment Display (memory game project)' },
      { book: 'kleitz', where: 'Chapter 8, sections 8-3 Decoding and 8-5 Encoding; Chapter 12, section 12-6 Seven-Segment LED Display Decoders: The 7447 IC and VHDL Description' },
      { book: 'maini', where: 'Chapter 8, sections 8.2 Encoders and 8.3 Demultiplexers and Decoders; Chapter 2, section 2.5 Seven-segment Display Code' },
      { book: 'sarkar', where: 'Chapter 1, sections 1.31 Decoder: Definition and Applications, 1.32 Seven Segment LED Display, 1.33 Decoder Driver IC and Its Application and 1.34 Encoder' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.3.2 Demultiplexers (Data Distributors) and Decoders, 12.3.3 Encoders and Code Converters)' },
    ],
    tags: ['decoder', 'encoder', 'priority encoder', 'seven-segment', 'BCD', 'enable', 'one-hot', 'decoder/driver', '7447', '4511'],
    blocks: [
      {
        type: 'text',
        md:
          'A hotel has numbered rooms, and the front desk has one switch per room. To ring a room you could run one wire per room from the desk — or you could send the room *number* down a few wires and let a box at the corridor work out which single bell to ring. That box is a [[Decoder|decoder]]: it takes an $n$-bit binary code and activates **exactly one** of its $2^{n}$ outputs, the one whose number matches the code.\n\n' +
          'An [[Encoder|encoder]] does the reverse: it looks at many lines, one of which is active, and outputs the number of that line. Decoders and encoders translate between the compact *binary* form of a number and the *one line per value* form (often called **one-hot**) that switches, lamps and memory chips need.',
      },
      { type: 'text', md: '## The 2-to-4 decoder' },
      {
        type: 'text',
        md: R`With inputs $A_1 A_0$ there are four codes, so four outputs $Y_0 \ldots Y_3$. Each output is one AND gate that recognizes one code — in other words, each output is one **minterm** of the inputs. An extra **enable** input $EN$ goes into every AND gate: when $EN = 0$ all outputs are 0, whatever the code. Enables let several decoders share the same address lines, as you will see below.`,
      },
      {
        type: 'formula',
        tex: R`Y_i = EN \cdot m_i`,
        caption: R`2-to-4 decoder with enable: one AND gate per output. For example $Y_0 = EN\,\overline{A_1}\,\overline{A_0}$, $Y_1 = EN\,\overline{A_1}\,A_0$, $Y_2 = EN\,A_1\,\overline{A_0}$ and $Y_3 = EN\,A_1\,A_0$.`,
        where: [['m_i', R`minterm number $i$ of the inputs, e.g. $m_2 = A_1\,\overline{A_0}$`], ['EN', 'enable input: 0 forces every output to 0']],
      },
      {
        type: 'table',
        caption: 'Truth table of a 2-to-4 decoder with enable (X = don’t care)',
        head: ['EN', '$A_1$', '$A_0$', '$Y_3$', '$Y_2$', '$Y_1$', '$Y_0$'],
        rows: [
          ['0', 'X', 'X', '0', '0', '0', '0'],
          ['1', '0', '0', '0', '0', '0', '**1**'],
          ['1', '0', '1', '0', '0', '**1**', '0'],
          ['1', '1', '0', '0', '**1**', '0', '0'],
          ['1', '1', '1', '**1**', '0', '0', '0'],
        ],
      },
      {
        type: 'sim',
        id: 'decoder-7seg',
        params: { view: 'dec' },
        caption: 'Change A₁, A₀ and EN and follow the signals into the AND gates — only one gate sees all its inputs at 1. Switch on *Active-low* to replace the AND gates by NAND gates: now the selected output is the one that goes to 0.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Active-low outputs',
        md: R`Many decoder chips use NAND gates, so the selected output is **0** and all others are **1**. Such outputs are written with a bar, $\overline{Y_2}$, or a small circle on the symbol. The reason is practical: chip-select inputs of memories and peripherals are usually active-low too, and an LED wired from the supply to the output lights when the output goes low.`,
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A 3-to-8 decoder with **active-low** outputs is enabled and its inputs are $A_2A_1A_0 = 101$. What do the outputs show?',
          choices: ['$Y_5 = 1$, all others 0', '$Y_5 = 0$, all others 1', '$Y_2 = 0$, all others 1', 'All outputs 1'],
          answer: 1,
          explain: '101₂ = 5, so output 5 is selected. With active-low outputs the selected line is the one at **0**; the other seven stay at 1.',
        },
      },
      { type: 'text', md: '## Bigger decoders from smaller ones' },
      {
        type: 'text',
        md:
          'The enable input makes decoders easy to combine. For a 3-to-8 decoder, feed $A_1A_0$ to two 2-to-4 decoders and use the top bit $A_2$ to enable one of them: $A_2$ directly enables the decoder for outputs 4–7, and $\\overline{A_2}$ enables the one for outputs 0–3.\n\n' +
          'For a 4-to-16 decoder, use a **decoder tree**: one 2-to-4 decoder decodes the high bits $A_3A_2$, and each of its four outputs enables one of four 2-to-4 decoders that decode $A_1A_0$ — five small decoders in total. Memory systems use exactly this idea: the high address bits pick a chip, the low bits pick a location inside it.',
      },
      {
        type: 'figure',
        svg: decoderTreeSvg(),
        caption: 'A 3-to-8 decoder from two 2-to-4 decoders. A₁A₀ go to both; the most significant bit A₂ enables the lower decoder directly and the upper one through an inverter, so exactly one of the eight outputs can be active.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'On a circuit board: the 74HC138',
        md: 'The usual 3-to-8 decoder chip is the 74HC138. Its outputs are active-low, and it has **three** enable inputs, two active-low and one active-high, that must all be active together. They are there for exactly this kind of combining: for a 4-to-16 decoder, connect $A_3$ to an active-low enable of the chip for outputs 0–7 and to the active-high enable of the chip for outputs 8–15, and no inverter is needed. The 74HC139 holds two separate 2-to-4 decoders; the 74HC154 is a complete 4-to-16 decoder.',
      },
      { type: 'text', md: '## Logic functions from a decoder' },
      {
        type: 'text',
        md: 'Because the outputs of an $n$-to-$2^{n}$ decoder are all the minterms of its inputs, **any** function of those $n$ variables is just an OR of some decoder outputs — read the 1s of the [[Truth table|truth table]] and connect those outputs to an OR gate. One decoder can serve several functions at once, each with its own OR gate.',
      },
      {
        type: 'example',
        title: 'Two detectors sharing one decoder',
        problem: 'A 3-bit number $N = A_2A_1A_0$ (0 to 7) is given. Build an output $P$ that is 1 when $N$ is a prime number and an output $T$ that is 1 when $N$ is a multiple of 3 (count 0 as a multiple), using one 3-to-8 decoder and OR gates.',
        steps: [
          'Feed $A_2A_1A_0$ to the decoder (enable tied to 1). Output $Y_k$ is 1 exactly when $N = k$.',
          'Primes up to 7 are 2, 3, 5 and 7, so $P$ must be 1 for those values: $P = Y_2 + Y_3 + Y_5 + Y_7$ — a 4-input OR gate.',
          'Multiples of 3 up to 7 are 0, 3 and 6: $T = Y_0 + Y_3 + Y_6$ — a 3-input OR gate.',
          'Output $Y_3$ feeds both OR gates: the decoder is shared, so the second function costs only one more OR gate.',
        ],
        answer: '$P = Y_2 + Y_3 + Y_5 + Y_7$ and $T = Y_0 + Y_3 + Y_6$. (If the decoder has active-low outputs, use NAND gates instead of OR gates: by De Morgan, a NAND of the inverted minterms equals the OR of the minterms.)',
      },
      { type: 'text', md: '## Encoders and priority encoders' },
      {
        type: 'text',
        md: R`A **binary encoder** has $2^{n}$ inputs and $n$ outputs. If input $I_k$ is the one that is active, the output is the number $k$ in binary. For four inputs: $A_1 = I_2 + I_3$ (inputs 2 and 3 have a 1 in the high bit) and $A_0 = I_1 + I_3$. This simple circuit has two weaknesses: when **no** input is active the output is 00 — the same as when $I_0$ is active — and when **two** inputs are active at once it outputs nonsense (with $I_1$ and $I_2$ active it gives 11).`,
      },
      {
        type: 'text',
        md: R`A [[Priority encoder|priority encoder]] fixes both. When several inputs are active it reports the one with the **highest priority** (here: the highest number) and ignores the rest, and it has an extra **valid** output $V$ that is 1 only when at least one input is active. Priority encoders are used for keyboards (which key is pressed?) and for interrupt controllers (which device needs the processor most urgently?). As a chip, the 74HC148 is an 8-input priority encoder with active-low inputs and outputs and extra enable pins for cascading two of them; the 74HC147 encodes the nine keys 1–9 of a decimal keypad into a BCD digit.`,
      },
      {
        type: 'table',
        caption: '4-input priority encoder; input 3 has the highest priority (X = don’t care)',
        head: ['$I_3$', '$I_2$', '$I_1$', '$I_0$', '$A_1$', '$A_0$', '$V$'],
        rows: [
          ['0', '0', '0', '0', 'X', 'X', '0'],
          ['0', '0', '0', '1', '0', '0', '1'],
          ['0', '0', '1', 'X', '0', '1', '1'],
          ['0', '1', 'X', 'X', '1', '0', '1'],
          ['1', 'X', 'X', 'X', '1', '1', '1'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'The inputs of the priority encoder above are $I_3I_2I_1I_0 = 0110$. What are $A_1A_0$ and $V$?',
          choices: ['$A_1A_0 = 10$, $V = 1$', '$A_1A_0 = 01$, $V = 1$', '$A_1A_0 = 11$, $V = 1$', '$A_1A_0 = 00$, $V = 0$'],
          answer: 0,
          explain: 'Inputs 2 and 1 are both active. Input 2 has the higher priority, so the output is 2 = **10**, and V = 1 because at least one input is active.',
        },
      },
      { type: 'text', md: '## BCD to seven-segment' },
      {
        type: 'text',
        md:
          'A [[Seven-segment display|seven-segment display]] shows a digit with seven bar-shaped LEDs named **a** to **g**, clockwise from the top, with **g** in the middle. A **BCD-to-seven-segment decoder** converts a 4-bit BCD digit (0000 to 1001) into the seven segment signals. Unlike a plain decoder, several outputs are active at once — it is better called a *code converter*, but the name decoder has stuck.\n\n' +
          'Each segment output is its own function of four variables. The six codes 1010 to 1111 never occur in BCD, so they are *don’t cares* when the segment logic is simplified (or the decoder blanks the display for them, as the simulator does).',
      },
      {
        type: 'sim',
        id: 'decoder-7seg',
        params: { view: 'seg' },
        caption: 'Set the BCD input bits (or use +1 / automatic counting). The segment table highlights the row for the current digit; codes 10–15 are not valid BCD.',
      },
      {
        type: 'table',
        caption: 'Segments lit for each decimal digit (1 = on)',
        head: ['Digit', 'BCD', 'a', 'b', 'c', 'd', 'e', 'f', 'g'],
        rows: [
          ['0', '0000', '1', '1', '1', '1', '1', '1', '0'],
          ['1', '0001', '0', '1', '1', '0', '0', '0', '0'],
          ['2', '0010', '1', '1', '0', '1', '1', '0', '1'],
          ['3', '0011', '1', '1', '1', '1', '0', '0', '1'],
          ['4', '0100', '0', '1', '1', '0', '0', '1', '1'],
          ['5', '0101', '1', '0', '1', '1', '0', '1', '1'],
          ['6', '0110', '1', '0', '1', '1', '1', '1', '1'],
          ['7', '0111', '1', '1', '1', '0', '0', '0', '0'],
          ['8', '1000', '1', '1', '1', '1', '1', '1', '1'],
          ['9', '1001', '1', '1', '1', '1', '0', '1', '1'],
        ],
      },
      {
        type: 'example',
        title: 'The logic for segment e',
        problem: 'Find a simple expression for segment **e** (bottom left) of a BCD-to-seven-segment decoder with inputs $B_3B_2B_1B_0$.',
        steps: [
          'From the table, segment e is lit for the digits 0, 2, 6 and 8 only.',
          R`All four are even, and every odd digit leaves e dark — so e needs $B_0 = 0$: a factor $\overline{B_0}$.`,
          'Among the even digits 0, 2, 4, 6, 8, only **4** (0100) leaves e dark. Digit 4 is the only one with $B_2 = 1$ and $B_1 = 0$.',
          R`So for even codes, e is 1 unless $B_2\overline{B_1}$: e $= \overline{B_0}\,(\overline{B_2} + B_1)$. The unused codes 10, 12 and 14 also come out lit or dark by this formula — that is fine, they are don’t cares.`,
          'Check digit 6 (0110): $B_0 = 0$ and $B_1 = 1$ → e = 1 ✓. Digit 4 (0100): $B_2 = 1$, $B_1 = 0$ → e = 0 ✓.',
        ],
        answer: R`$e = \overline{B_0}\,(\overline{B_2} + B_1) = \overline{B_0}\,\overline{B_2} + \overline{B_0}\,B_1$`,
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Common cathode or common anode?',
        md: 'In a **common-cathode** display all LED cathodes are tied to ground, so a segment lights when its driver outputs **1** (active-high). In a **common-anode** display the anodes go to the supply and a segment lights when its driver pulls it to **0** (active-low). The FPGA boards used in many courses have common-anode displays, so the segment signals are simply inverted.',
      },
      { type: 'text', md: '## Decoder/driver chips for real displays' },
      {
        type: 'text',
        md:
          'A gate output can rarely supply the 10–20 mA a segment needs, so real displays are usually fed by a **[[Decoder/driver|decoder/driver]]**: a BCD-to-seven-segment decoder whose outputs are strong enough to light the LEDs through their resistors (one resistor per segment). The two classic types match the two kinds of display:',
      },
      {
        type: 'table',
        caption: 'Two classic BCD-to-seven-segment decoder/drivers',
        head: ['', '7447 / 74LS47 style', '4511 style (CMOS)'],
        rows: [
          ['Suits', 'common-anode displays', 'common-cathode displays'],
          ['Outputs', 'active-low, open-collector: they sink the segment current', 'active-high: they source the segment current'],
          ['Inputs 1010–1111', 'odd-looking symbols', 'display blanked'],
          ['Extras', 'lamp test; ripple-blanking input and output to blank leading zeros', 'lamp test; blanking; a latch that holds the digit while the input changes'],
          ['6 and 9', 'drawn without tails', 'drawn without tails'],
        ],
      },
      {
        type: 'text',
        md: 'The last row is worth knowing before you think a chip is faulty: both chips leave segment **a** dark in the 6 and segment **d** dark in the 9, so these digits appear without the “tails” that the segment table above (and the simulator) draws. The 74LS247 is a 7447 that adds the tails.\n\n' +
          'Ripple blanking chains a row of digits: a digit that shows 0 while its ripple-blanking input is active stays dark and passes the signal to the next digit, so 0042 shows as 42. Multiplexed displays, LED matrices and LCDs, with their own driver chips, are in [LED, seven-segment and LCD displays](#lesson-displays).',
      },
      {
        type: 'keypoints',
        items: [
          'An $n$-to-$2^{n}$ decoder activates exactly one output: the one whose number is on the inputs. Each output is a minterm of the inputs.',
          'The enable input switches all outputs off; enables let small decoders be combined into larger ones (decoder trees).',
          'Active-low decoders (NAND gates) mark the selected output with a 0.',
          'Any function of $n$ variables = OR of the decoder outputs for its minterms; one decoder can serve many functions.',
          'A binary encoder outputs the number of the active input; a priority encoder reports the highest-priority active input and has a valid output $V$.',
          'A BCD-to-seven-segment decoder is a code converter: each segment a–g is a separate function of the four BCD bits, with 1010–1111 as don’t cares.',
          'Decoder/drivers light the segments directly: 7447-style chips have active-low open-collector outputs for common-anode displays, 4511-style chips active-high outputs and a latch for common-cathode ones.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'How many outputs does a decoder with 6 input lines have?',
        answer: 64,
        placeholder: 'a whole number',
        tolerance: 0,
        calc: '2^6',
        explain: 'An n-to-2ⁿ decoder with n = 6 has 2⁶ = **64** outputs, one for each input code.',
      },
      {
        type: 'mcq',
        q: 'An enabled 2-to-4 decoder with **active-low** outputs has $A_1A_0 = 01$. What is $\\overline{Y_3}\\,\\overline{Y_2}\\,\\overline{Y_1}\\,\\overline{Y_0}$?',
        choices: ['1101', '0010', '1110', '1011'],
        answer: 0,
        explain: 'Code 01 selects output 1. Active-low: output 1 is 0 and the others are 1, so reading Y₃ to Y₀: **1101**.',
      },
      {
        type: 'tf',
        q: 'A simple (non-priority) binary encoder gives a meaningful output when two of its inputs are active at the same time.',
        answer: false,
        explain: 'The simple encoder ORs the inputs bit by bit, so two active inputs produce a mixture of both codes (inputs 1 and 2 give 11). A priority encoder is needed when several inputs can be active.',
      },
      {
        type: 'mcq',
        q: 'A 4-input priority encoder (input 3 highest) sees $I_3I_2I_1I_0 = 0101$. What is its output $A_1A_0$?',
        choices: ['10', '01', '00', '11'],
        answer: 0,
        explain: 'Inputs 2 and 0 are active; input 2 has the higher priority, so the output is 2 = **10** (and V = 1).',
      },
      {
        type: 'numeric',
        q: 'How many 2-to-4 decoders with enable inputs are needed to build a 4-to-16 decoder as a decoder tree?',
        answer: 5,
        placeholder: 'a whole number',
        tolerance: 0,
        calc: '1+16/4',
        explain: 'One decoder for the two high address bits, whose four outputs enable four decoders for the two low bits: 1 + 4 = **5**.',
      },
      {
        type: 'multi',
        q: 'Which segments are lit when a seven-segment display shows the digit **7**? Select all that apply.',
        choices: ['a', 'b', 'c', 'd', 'f', 'g'],
        answer: [0, 1, 2],
        explain: 'A 7 is the top bar a plus the two right-hand bars b and c. (Some displays also light f for a “hooked” 7, but the standard pattern is a, b, c.)',
      },
      {
        type: 'text',
        q: 'Which segment (one letter) is lit for the digit 8 but **not** for the digit 0?',
        answer: ['g', 'segment g'],
        explain: '0 lights a, b, c, d, e, f; 8 lights all seven. The extra one is the middle bar **g**.',
      },
      {
        type: 'match',
        q: 'Match each block with what it does.',
        pairs: [
          ['Decoder', 'binary code in, one active output line'],
          ['Encoder', 'one active input line in, its number out'],
          ['Priority encoder', 'reports the highest-ranked active input'],
          ['BCD-to-7-segment decoder', 'turns a decimal digit into bar patterns'],
        ],
        explain: 'Decoders and encoders are inverses of each other; the priority encoder adds a rule for several active inputs; the seven-segment decoder is a code converter with several active outputs.',
      },
      {
        type: 'mcq',
        q: 'A full adder’s carry output is 1 for the input combinations 3, 5, 6 and 7. How can it be built from a 3-to-8 decoder?',
        choices: [
          'OR together decoder outputs $Y_3$, $Y_5$, $Y_6$ and $Y_7$',
          'AND together decoder outputs $Y_3$, $Y_5$, $Y_6$ and $Y_7$',
          'OR together decoder outputs $Y_0$, $Y_1$, $Y_2$ and $Y_4$',
          'It cannot — decoders only work for single-output functions',
        ],
        answer: 0,
        explain: 'Each decoder output is one minterm. A function is the OR of its minterms, so Cout = Y₃ + Y₅ + Y₆ + Y₇. (Only one decoder output is 1 at a time, so an AND of several outputs would always be 0.)',
      },
      { type: 'gen', exercise: 'decoder-active-output' },
    ],
  });
})();
