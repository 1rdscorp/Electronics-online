/* Logic gates & Boolean algebra — lesson: Logic gates and truth tables */
(function () {
  'use strict';

  /* Voltage bands for logic 0 and 1 (positive logic). */
  function levelsSvg() {
    const W = 470;
    const H = 230;
    const x0 = 60;
    const bw = 120;
    const yTop = 22;
    const yBot = 204;
    const Y = (v) => yBot - (v / 3.3) * (yBot - yTop);
    const t = (x, y, s, col, o = '') =>
      '<text x="' + x + '" y="' + y + '" ' + o + ' style="font:600 13px var(--font-body);fill:' + col + '">' + s + '</text>';
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="Voltage ranges for logic 0 and logic 1">';
    // axis
    s += '<line x1="' + x0 + '" y1="' + yTop + '" x2="' + x0 + '" y2="' + yBot + '" style="stroke:var(--c-muted);stroke-width:1.5"/>';
    [[0, '0 V'], [0.8, '0.8 V'], [2.0, '2.0 V'], [3.3, '3.3 V']].forEach(([v, l]) => {
      s += '<line x1="' + (x0 - 5) + '" y1="' + Y(v) + '" x2="' + x0 + '" y2="' + Y(v) + '" style="stroke:var(--c-muted)"/>';
      s += t(x0 - 9, Y(v) + 4, l, 'var(--c-muted)', 'text-anchor="end"');
    });
    // bands
    s += '<rect x="' + (x0 + 10) + '" y="' + Y(3.3) + '" width="' + bw + '" height="' + (Y(2.0) - Y(3.3)) + '" rx="6" style="fill:var(--c-high);opacity:.28"/>';
    s += '<rect x="' + (x0 + 10) + '" y="' + Y(2.0) + '" width="' + bw + '" height="' + (Y(0.8) - Y(2.0)) + '" rx="6" style="fill:var(--c-warn);opacity:.16"/>';
    s += '<rect x="' + (x0 + 10) + '" y="' + Y(0.8) + '" width="' + bw + '" height="' + (Y(0) - Y(0.8)) + '" rx="6" style="fill:var(--c-low);opacity:.35"/>';
    s += t(x0 + 70, (Y(3.3) + Y(2.0)) / 2 + 5, 'logic 1 (HIGH)', 'var(--c-ink)', 'text-anchor="middle"');
    s += t(x0 + 70, (Y(2.0) + Y(0.8)) / 2 + 5, 'not allowed', 'var(--c-warn)', 'text-anchor="middle"');
    s += t(x0 + 70, (Y(0.8) + Y(0)) / 2 + 5, 'logic 0 (LOW)', 'var(--c-ink)', 'text-anchor="middle"');
    // a noisy signal that stays inside the bands
    let d = '';
    const xs = x0 + bw + 30;
    const xe = W - 12;
    for (let i = 0; i <= 160; i++) {
      const x = xs + ((xe - xs) * i) / 160;
      const bit = [0, 1, 1, 0, 1, 0][Math.floor((i / 161) * 6)];
      const v = (bit ? 2.95 : 0.3) + 0.14 * Math.sin(i * 0.62) + 0.08 * Math.sin(i * 1.45 + 1);
      d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + Y(v).toFixed(1);
    }
    s += '<line x1="' + xs + '" y1="' + Y(2.0) + '" x2="' + xe + '" y2="' + Y(2.0) + '" style="stroke:var(--c-muted);stroke-dasharray:4 4"/>';
    s += '<line x1="' + xs + '" y1="' + Y(0.8) + '" x2="' + xe + '" y2="' + Y(0.8) + '" style="stroke:var(--c-muted);stroke-dasharray:4 4"/>';
    s += '<path d="' + d + '" style="fill:none;stroke:var(--c-digital);stroke-width:2.2"/>';
    s += t(xs, H - 6, 'noisy, but read as 0 1 1 0 1 0', 'var(--c-muted)');
    return s + '</svg>';
  }

  EL.lesson({
    id: 'logic-gates',
    subcategory: 'logic',
    title: 'Logic gates and truth tables',
    summary: 'Logic levels, the seven basic gates with their symbols, expressions and truth tables, gates as switches, using a gate to enable or block a signal, and the look-up-table idea behind FPGAs.',
    level: 'beginner',
    minutes: 35,
    objectives: [
      'Explain how voltage ranges represent logic 0 and logic 1',
      'Recognise the symbols of AND, OR, NOT, NAND, NOR, XOR and XNOR and write their expressions',
      'Write the truth table of any gate and of a small expression',
      'Model AND and OR gates with series and parallel switches',
      'Use a gate to enable, block or invert a signal',
      'Explain how a look-up table can implement any logic function',
    ],
    references: [
      { book: 'mano', where: 'Chapter 2, section 2-1 Binary Logic and Gates; section 2-6 Exclusive-OR Operator and Gates' },
      { book: 'brown', where: 'Chapter 2, sections 2.1–2.4 Variables and Functions, Inversion, Truth Tables, Logic Gates and Networks; Appendix B, section B.8.3 Voltage Levels in Logic Gates' },
      { book: 'hwang', where: 'Chapter 2, sections 2.2 Binary Switch, 2.3 Basic Logic Operators and Logic Expressions, 2.4 Truth Tables, 2.8 Logic Gates and Circuit Diagrams' },
      { book: 'merrick', where: 'Chapter 3, Boolean Algebra and the Look-Up Table' },
    ],
    tags: ['logic gates', 'truth table', 'AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'XNOR', 'look-up table'],
    blocks: [
      {
        type: 'text',
        md:
          'A [[Logic gate|logic gate]] is the smallest decision-making circuit: it looks at one or more binary inputs and produces one binary output according to a fixed rule. Every digital system, from a doorbell timer to a processor, is built from huge numbers of these rules wired together.\n\n' +
          'Before looking at the rules, it helps to know what a “0” and a “1” actually are inside a circuit.',
      },
      { type: 'text', md: '## Logic levels' },
      {
        type: 'text',
        md:
          'A wire in a digital circuit carries a voltage, and voltages are never exactly 0 V or exactly the supply. So each logic family defines **ranges**: anything close to ground counts as **logic 0** (LOW), anything close to the supply counts as **logic 1** (HIGH), and the band in between is not allowed for a settled signal. Using the HIGH = 1 convention is called *positive logic*. Because a whole range maps to one value, small amounts of noise do not change the bit — the main reason digital signals are so robust. These ranges are called [[Logic level|logic levels]]; the lesson on CMOS shows how much safety margin they leave.',
      },
      {
        type: 'figure',
        svg: levelsSvg(),
        caption: 'Typical input ranges of a 3.3 V logic family. The signal on the right is noisy, but it never enters the forbidden band, so it is still read correctly.',
      },
      { type: 'text', md: '## The seven basic gates' },
      {
        type: 'text',
        md:
          'Each gate below is described three ways: a sentence, a Boolean expression, and a [[Truth table|truth table]] that lists the output for every input combination. The expression uses **·** (or just writing letters side by side) for AND, **+** for OR, an **overbar** for NOT and **⊕** for exclusive-OR.\n\n' +
          '* **AND** — the output is 1 only when **all** inputs are 1. $Y = A \\cdot B$\n' +
          '* **OR** — the output is 1 when **at least one** input is 1. $Y = A + B$\n' +
          '* **NOT** (inverter) — one input; the output is the opposite. $Y = \\overline{A}$\n' +
          '* **[[NAND gate|NAND]]** — AND followed by NOT: the output is 0 only when all inputs are 1. $Y = \\overline{A \\cdot B}$\n' +
          '* **[[NOR gate|NOR]]** — OR followed by NOT: the output is 1 only when all inputs are 0. $Y = \\overline{A + B}$\n' +
          '* **[[XOR gate|XOR]]** (exclusive-OR) — the output is 1 when the inputs are **different** (for more inputs: when an odd number of them are 1). $Y = A \\oplus B$\n' +
          '* **XNOR** — XOR followed by NOT: the output is 1 when the inputs are **equal**. $Y = \\overline{A \\oplus B}$\n\n' +
          'In the symbols, a small circle (a *bubble*) on an output means “inverted”. That is the only difference between the AND and NAND symbols, or between OR and NOR.',
      },
      {
        type: 'sim',
        id: 'gate-playground',
        params: { gate: 'AND', n: 2 },
        caption: 'Pick a gate, flip the inputs (click the input pills, the A–D buttons, or a row of the truth table) and watch the output. The switch model under the gate shows the same rule with switches and a lamp.',
      },
      {
        type: 'table',
        head: ['A', 'B', 'AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'],
        rows: [
          ['0', '0', '0', '0', '1', '1', '0', '1'],
          ['0', '1', '0', '1', '1', '0', '1', '0'],
          ['1', '0', '0', '1', '1', '0', '1', '0'],
          ['1', '1', '1', '1', '0', '0', '0', '1'],
        ],
        caption: 'Truth tables of all two-input gates side by side. Each inverted gate is the column of its partner with every bit flipped.',
      },
      {
        type: 'formula',
        tex: 'A \\oplus B = \\overline{A}\\,B + A\\,\\overline{B}',
        caption: 'Exclusive-OR written with AND, OR and NOT: “A is 0 and B is 1, or A is 1 and B is 0”',
      },
      { type: 'text', md: '## Gates as switches' },
      {
        type: 'text',
        md:
          'A good mental model is a lamp, a battery and some switches, where a closed switch means 1 and a lit lamp means 1:\n\n' +
          '* **AND = switches in series.** Current reaches the lamp only if *every* switch is closed.\n' +
          '* **OR = switches in parallel.** Any one closed switch completes the circuit.\n' +
          '* **NOT = a switch across the lamp.** Closing it short-circuits the lamp (a resistor limits the current), so the lamp is on only while the switch is open.\n\n' +
          'Turn on **Switch model** in the playground above to see these circuits, including the less obvious ones for NAND, NOR and XOR. Real gates use transistors instead of mechanical switches, but the series/parallel idea carries straight over — it is exactly how CMOS gates are built.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Two switches are wired **in parallel** to a lamp. Which gate does this circuit behave like?',
          choices: ['AND', 'OR', 'NAND', 'XOR'],
          answer: 1,
          explain: 'Either switch alone completes the circuit, so the lamp is on when A **or** B (or both) is closed: an OR gate.',
        },
      },
      { type: 'text', md: '## From expression to truth table' },
      {
        type: 'text',
        md:
          'A circuit with $n$ inputs has $2^n$ input combinations, so its truth table has $2^n$ rows. List them in binary counting order (000, 001, 010 …) so that none is missed, add a column for each intermediate signal, and fill the table one column at a time.',
      },
      {
        type: 'example',
        title: 'Truth table of a small circuit',
        problem: 'Build the truth table of $Y = A\\,B + \\overline{C}$.',
        steps: [
          'Three inputs → $2^3 = 8$ rows, listed from ABC = 000 to 111.',
          'Column $A\\,B$: 1 only in the rows where A = 1 and B = 1 (rows 110 and 111).',
          'Column $\\overline{C}$: 1 in every row where C = 0 (000, 010, 100, 110).',
          'Column Y: OR the two columns — 1 wherever either of them is 1.',
          'The result is shown in the table below.',
        ],
        answer: 'Y = 1 for ABC = 000, 010, 100, 110 and 111; Y = 0 otherwise.',
      },
      {
        type: 'table',
        head: ['A', 'B', 'C', '$A\\,B$', '$\\overline{C}$', '$Y = A\\,B + \\overline{C}$'],
        rows: [
          ['0', '0', '0', '0', '1', '**1**'],
          ['0', '0', '1', '0', '0', '0'],
          ['0', '1', '0', '0', '1', '**1**'],
          ['0', '1', '1', '0', '0', '0'],
          ['1', '0', '0', '0', '1', '**1**'],
          ['1', '0', '1', '0', '0', '0'],
          ['1', '1', '0', '1', '1', '**1**'],
          ['1', '1', '1', '1', '0', '**1**'],
        ],
        caption: 'Filling a truth table one intermediate column at a time.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'How many rows does the truth table of a 5-input circuit have?',
          answer: 32,
          tolerance: 1e-6,
          calc: '2^5',
          explain: '$2^5 = 32$ input combinations, one row each.',
        },
      },
      { type: 'text', md: '## Enabling and disabling a signal' },
      {
        type: 'text',
        md:
          'Gates are often used not to compute but to **control**. Feed a data signal into one input and a control signal (often called *enable*) into the other. Depending on the control value, the gate either lets the data through, forces the output to a fixed value, or inverts the data:',
      },
      {
        type: 'table',
        head: ['Gate', 'Control = 0', 'Control = 1'],
        rows: [
          ['AND', 'output held at 0 (blocked)', 'data passes through'],
          ['OR', 'data passes through', 'output held at 1'],
          ['NAND', 'output held at 1', 'data passes, inverted'],
          ['NOR', 'data passes, inverted', 'output held at 0'],
          ['XOR', 'data passes through', 'data passes, **inverted**'],
        ],
        caption: 'One input as a control: each gate either blocks, passes or inverts the other input.',
      },
      {
        type: 'text',
        md:
          'An AND gate used this way is how a clock or data line is switched on and off; an XOR gate is a **controllable inverter**, used for example in adder/subtractor circuits to invert B only when subtracting. Try it: choose XOR in the playground below, hold A at 1 and toggle B.',
      },
      {
        type: 'sim',
        id: 'gate-playground',
        params: { gate: 'XOR', n: 2, inputs: [1, 0] },
        caption: 'With A = 1 the XOR output is always the opposite of B; with A = 0 it simply copies B.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A data signal D must reach the output only while EN = 1, and the output must be 0 while EN = 0. Which gate do you use?',
          choices: ['AND', 'OR', 'XOR', 'NOR'],
          answer: 0,
          explain: 'AND with EN = 0 gives 0 whatever D is; with EN = 1 it gives D. (OR would hold the output at 1, which is the wrong idle value here.)',
        },
      },
      { type: 'text', md: '## A truth table is a little memory: the look-up table' },
      {
        type: 'text',
        md:
          'Look at a truth table the other way round: the inputs form an **address** and the output column is the **data** stored at that address. A tiny memory with $2^n$ one-bit cells can therefore act as *any* $n$-input logic function — just store the output column in it. This is called a [[Look-up table|look-up table]] (LUT).\n\n' +
          'This is exactly how an [[FPGA]] works. Instead of fixed AND and OR gates it contains many small LUTs (typically with 4 to 6 inputs). Loading a design into the FPGA writes the right truth-table bits into every LUT and sets up the wiring between them. A 3-input XOR, for example, is a LUT storing the eight bits 0, 1, 1, 0, 1, 0, 0, 1 at addresses 000 … 111.',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'How many different functions are there?',
        md: 'A function of $n$ inputs is fixed by its output column of $2^n$ bits, and each bit can be 0 or 1, so there are $2^{2^n}$ different functions. With 2 inputs that is $2^4 = 16$ functions (AND, OR, XOR … and some trivial ones such as “always 0”). A 4-input LUT can be any of $2^{16} = 65\\,536$ functions.',
      },
      {
        type: 'keypoints',
        items: [
          'Logic 0 and 1 are voltage **ranges**; the forbidden band between them gives noise immunity.',
          'AND: 1 only if all inputs are 1. OR: 1 if any input is 1. NOT inverts.',
          'NAND and NOR are AND and OR with an inverted output (a bubble on the symbol).',
          'XOR is 1 when the inputs differ (an odd number of 1s); XNOR is 1 when they are equal.',
          'An $n$-input truth table has $2^n$ rows; list them in binary counting order.',
          'With one input used as a control, a gate can block, pass or invert a signal — XOR is a controllable inverter.',
          'A look-up table stores a truth table in memory; FPGAs build logic out of many small LUTs.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Which gate gives a 0 output **only** when all of its inputs are 1?',
        choices: ['AND', 'NAND', 'NOR', 'XNOR'],
        answer: 1,
        explain: 'NAND = NOT(AND). AND is 1 only when all inputs are 1, so NAND is 0 only in that case and 1 everywhere else.',
      },
      {
        type: 'multi',
        q: 'With the inputs A = 1 and B = 0, which gates output a **1**? Select all that apply.',
        choices: ['AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'],
        answer: [1, 2, 4],
        explain: 'AND needs both inputs at 1 → 0, so NAND → 1. OR has one input at 1 → 1, so NOR → 0. The inputs differ, so XOR → 1 and XNOR → 0.',
      },
      {
        type: 'tf',
        q: 'A 3-input XOR gate with all three inputs at 1 outputs 1.',
        answer: true,
        explain: 'A multi-input XOR outputs 1 when an **odd** number of inputs are 1. Three is odd: 1 ⊕ 1 ⊕ 1 = 0 ⊕ 1 = 1.',
      },
      {
        type: 'numeric',
        q: 'How many rows does the truth table of a circuit with 6 inputs have?',
        answer: 64,
        tolerance: 1e-6,
        calc: '2^6',
        explain: '$2^6 = 64$.',
      },
      {
        type: 'text',
        q: 'Which two-input gate works as an **equality detector** — output 1 exactly when A = B? (Give its name.)',
        answer: ['XNOR', 'exclusive-NOR', 'exclusive NOR', 'XNOR gate', 'equivalence', 'EQUIV'],
        explain: 'XNOR is 1 for 00 and 11 — the rows where the inputs are equal. It is XOR followed by an inverter.',
      },
      {
        type: 'match',
        q: 'Match each switch circuit or rule with its gate.',
        pairs: [
          ['Switches in series with a lamp', 'AND'],
          ['Switches in parallel with a lamp', 'OR'],
          ['Output 1 only when all inputs are 0', 'NOR'],
          ['Output 1 when the inputs differ', 'XOR'],
        ],
        explain: 'Series = all must be closed (AND); parallel = any may be closed (OR). NOR is the inverse of OR, so it is 1 only when no input is 1. XOR detects a difference.',
      },
      {
        type: 'mcq',
        q: 'An XOR gate has one input tied to a control signal S. What does the gate do to the other input when S = 1?',
        choices: ['Passes it unchanged', 'Inverts it', 'Forces the output to 0', 'Forces the output to 1'],
        answer: 1,
        explain: '$1 \\oplus D = \\overline{D}$: with S = 1 the XOR is an inverter; with S = 0 it passes D unchanged. That makes XOR a controllable inverter.',
      },
      {
        type: 'numeric',
        q: 'An FPGA look-up table has 4 inputs. How many bits of memory does it need to store any 4-input function?',
        answer: 16,
        tolerance: 1e-6,
        calc: '2^4',
        explain: 'One bit per truth-table row: $2^4 = 16$ bits.',
      },
      {
        type: 'order',
        q: 'Put the steps for building the truth table of an expression in order.',
        items: [
          'Count the inputs n and write $2^n$ rows',
          'List the input combinations in binary counting order',
          'Add a column for each intermediate term and fill it in',
          'Combine the intermediate columns into the output column',
        ],
        explain: 'Rows first (so no combination is missed), then intermediate signals, then the final output.',
      },
      { type: 'gen', exercise: 'logic-gate-output' },
    ],
  });
})();
