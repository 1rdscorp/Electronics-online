/* Sequential logic — lesson: Latches: storing a bit */
(function () {
  'use strict';
  const R = String.raw;

  /* Two inverters in a ring. */
  function ringSvg() {
    const W = 520, H = 150;
    const txt = (x, y, s, o = '', col = 'var(--c-ink)', size = 12.5, w = 600) =>
      '<text x="' + x + '" y="' + y + '" ' + o + ' style="font:' + w + ' ' + size + 'px var(--font-body);fill:' + col + '">' + s + '</text>';
    const line = (pts, col, wd = 2.4) =>
      '<polyline points="' + pts.map((p) => p.join(',')).join(' ') + '" style="fill:none;stroke:' + col + ';stroke-width:' + wd + ';stroke-linejoin:round"/>';
    const inv = (x, y, dir) => {
      // dir 1 → pointing right, −1 → pointing left
      const p = dir > 0 ? [[x, y - 16], [x, y + 16], [x + 32, y]] : [[x + 32, y - 16], [x + 32, y + 16], [x, y]];
      const bx = dir > 0 ? x + 37 : x - 5;
      return '<polygon points="' + p.map((q) => q.join(',')).join(' ') + '" style="fill:var(--c-panel);stroke:var(--c-ink);stroke-width:1.8"/>' +
        '<circle cx="' + bx + '" cy="' + y + '" r="4.5" style="fill:var(--c-panel);stroke:var(--c-ink);stroke-width:1.8"/>';
    };
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="Two inverters connected in a ring hold one bit">';
    // ring: top inverter right-pointing, bottom left-pointing
    s += line([[140, 40], [200, 40]], 'var(--c-high)');
    s += line([[241, 40], [330, 40], [330, 110], [273, 110]], 'var(--c-low)');
    s += line([[236, 110], [140, 110], [140, 40]], 'var(--c-high)');
    s += inv(200, 40, 1);
    s += inv(241, 110, -1);
    s += '<circle cx="330" cy="40" r="3.5" style="fill:var(--c-low)"/>';
    s += line([[330, 40], [380, 40]], 'var(--c-low)');
    s += '<circle cx="140" cy="75" r="3.5" style="fill:var(--c-high)"/>';
    s += line([[140, 75], [90, 75]], 'var(--c-high)');
    s += txt(84, 79, 'Q = 1', 'text-anchor="end"', 'var(--c-high)', 13, 700);
    s += txt(388, 44, 'Q̄ = 0', '', 'var(--c-low)', 13, 700);
    s += txt(260, 140, 'each inverter’s output keeps the other’s input where it is', 'text-anchor="middle"', 'var(--c-muted)', 11.5, 500);
    return s + '</svg>';
  }

  /* A changeover switch debounced by a NAND SR latch, and the waveforms of one throw of the lever. */
  function debounceSvg() {
    const W = 560, H = 326;
    const INK = 'var(--c-ink)', MUT = 'var(--c-muted)', HI = 'var(--c-high)', LO = 'var(--c-low)';
    const txt = (x, y, s, o = '', col = INK, size = 12, w = 600) =>
      '<text x="' + x + '" y="' + y + '" ' + o + ' style="font:' + w + ' ' + size + 'px var(--font-body);fill:' + col + '">' + s + '</text>';
    const line = (pts, col = INK, wd = 2.2, dash = '') =>
      '<polyline points="' + pts.map((p) => p.join(',')).join(' ') + '" style="fill:none;stroke:' + col + ';stroke-width:' + wd + ';stroke-linejoin:round;stroke-linecap:round' + (dash ? ';stroke-dasharray:' + dash : '') + '"/>';
    const dot = (x, y, col) => '<circle cx="' + x + '" cy="' + y + '" r="3.4" style="fill:' + col + '"/>';
    const ring = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="4" style="fill:var(--c-bg);stroke:var(--c-ink);stroke-width:1.8"/>';
    // zigzag resistor on a vertical wire from (x, y1) down to (x, y2)
    const res = (x, y1, y2) => {
      const a = y1 + (y2 - y1 - 30) / 2;
      const pts = [[x, y1], [x, a]];
      for (let i = 0; i < 6; i++) pts.push([x + (i % 2 ? -6 : 6), a + 2.5 + i * 5]);
      pts.push([x, a + 30], [x, y2]);
      return line(pts, INK, 1.8);
    };
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="A changeover switch whose moving contact is grounded. Its two fixed contacts go to the active-low S and R inputs of a NAND SR latch, each with a pull-up resistor. Below, the waveforms of one throw: the S input bounces several times, the output Q rises once.">';
    // the switch: moving contact to ground, resting on the upper (S) contact
    s += line([[96, 100], [60, 100], [60, 150]], INK, 1.8);
    s += line([[48, 150], [72, 150]], INK, 1.8) + line([[52, 155], [68, 155]], INK, 1.8) + line([[56, 160], [64, 160]], INK, 1.8);
    s += line([[96, 100], [160, 150]], MUT, 1.6, '4 4');
    s += line([[96, 100], [160, 50]], INK, 3);
    s += txt(112, 188, 'changeover switch', 'text-anchor="middle"', MUT, 11, 500);
    // the two lines with their pull-ups from a common supply terminal
    s += line([[168, 46], [360, 46]], LO) + line([[168, 154], [360, 154]], HI);
    s += res(262, 46, 100) + res(262, 100, 154);
    s += line([[262, 100], [286, 100]], INK, 1.8);
    s += dot(262, 46, LO) + dot(262, 154, HI) + dot(262, 100, INK);
    s += ring(96, 100) + ring(164, 46) + ring(164, 154) + ring(290, 100);
    s += txt(299, 104, '+V', '', INK, 12, 700);
    s += txt(274, 78, '10 kΩ', '', MUT, 10.5, 500) + txt(274, 132, '10 kΩ', '', MUT, 10.5, 500);
    s += txt(214, 38, 'S̄ = 0', 'text-anchor="middle"', LO, 12.5, 700) + txt(214, 146, 'R̄ = 1', 'text-anchor="middle"', HI, 12.5, 700);
    // the latch
    s += '<rect x="360" y="26" width="120" height="148" rx="8" style="fill:var(--c-panel);stroke:var(--c-ink);stroke-width:1.8"/>';
    s += txt(372, 51, 'S̄', '', INK, 13, 700) + txt(372, 159, 'R̄', '', INK, 13, 700);
    s += txt(468, 51, 'Q', 'text-anchor="end"', INK, 13, 700) + txt(468, 159, 'Q̄', 'text-anchor="end"', INK, 13, 700);
    s += txt(420, 97, 'NAND', 'text-anchor="middle"', MUT, 12, 700) + txt(420, 113, 'SR latch', 'text-anchor="middle"', MUT, 12, 700);
    s += line([[480, 46], [512, 46]], HI) + line([[480, 154], [512, 154]], LO);
    s += txt(518, 51, 'Q = 1', '', HI, 12.5, 700) + txt(518, 159, 'Q̄ = 0', '', LO, 12.5, 700);
    // one throw of the lever from the R side to the S side
    s += txt(166, 218, 'lever leaves the R̄ contact', 'text-anchor="end"', MUT, 11, 500);
    s += txt(254, 218, 'lands on the S̄ contact and bounces', '', MUT, 11, 500);
    s += line([[170, 224], [170, 306]], MUT, 1, '3 4') + line([[250, 224], [250, 306]], MUT, 1, '3 4');
    s += txt(52, 244, 'R̄', 'text-anchor="end"', 'var(--c-analog)', 12.5, 700) + txt(52, 272, 'S̄', 'text-anchor="end"', 'var(--c-good)', 12.5, 700) + txt(52, 300, 'Q', 'text-anchor="end"', 'var(--c-digital)', 12.5, 700);
    s += line([[70, 246], [170, 246], [170, 232], [530, 232]], 'var(--c-analog)', 2);
    s += line([[70, 260], [250, 260], [250, 274], [260, 274], [260, 260], [268, 260], [268, 274], [275, 274], [275, 260], [281, 260], [281, 274], [530, 274]], 'var(--c-good)', 2);
    s += line([[70, 302], [253, 302], [253, 288], [530, 288]], 'var(--c-digital)', 2);
    s += txt(210, 321, 'hold', 'text-anchor="middle"', MUT, 11, 500) + txt(254, 321, 'set, hold, set, hold, set: Q changes only once', '', MUT, 11, 500);
    return s + '</svg>';
  }

  EL.lesson({
    id: 'latches',
    subcategory: 'sequential',
    title: 'Latches: storing a bit',
    summary: 'Why feedback lets a circuit remember: the SR latch built from NOR or NAND gates, the forbidden input, gated SR and gated D latches, transparency, and a first look at switch debouncing.',
    level: 'beginner',
    minutes: 40,
    objectives: [
      'Explain the difference between combinational and sequential circuits',
      'Explain how two cross-coupled gates hold a bit through feedback',
      'Analyze the NOR and the NAND SR latch, including the forbidden input and the race that follows it',
      'Add an enable input to make a gated SR latch and a gated D latch',
      'Describe what “transparent” means for a D latch',
      'Explain how an SR latch can clean up a bouncing switch',
    ],
    references: [
      { book: 'brown', where: 'Chapter 5, sections 5.1 Basic Latch, 5.2 Gated SR Latch and 5.3 Gated D Latch' },
      { book: 'mano', where: 'Chapter 4, sections 4-1 Sequential Circuit Definitions and 4-2 Latches' },
      { book: 'hwang', where: 'Chapter 6, sections 6.1 Bistable Element, 6.2 SR Latch, 6.3 SR Latch with Enable, 6.4 D Latch and 6.5 D Latch with Enable' },
      { book: 'merrick', where: 'Chapter 4, Combinational Logic vs. Sequential Logic and The Dangers of Latches; Chapter 5, Project #4: Debouncing a Switch' },
      { book: 'kleitz', where: 'Chapter 10, Flip-Flops and Registers (10-1 S-R Flip-Flop to 10-4 D Latch); Chapter 11, section 11-4 Switch Debouncing' },
      { book: 'maini', where: 'Chapter 10, Flip-Flops and Related Devices (10.3 R-S Flip-Flop)' },
      { book: 'sarkar', where: 'Chapter 2, Sequential Circuit (2.3 Flip-Flop, 2.4 Different Types of Flip-Flops: the S–R flip-flop)' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.6.1 SR Flip-Flops, 12.6.2 SR Flip-Flop ICs)' },
    ],
    tags: ['latch', 'SR latch', 'D latch', 'feedback', 'memory', 'bistable', 'debouncing'],
    blocks: [
      {
        type: 'text',
        md:
          'Every circuit in the previous lessons was **combinational**: its outputs depend only on the inputs *right now*. Change the inputs back and the outputs go back too. That is not enough for a counter, a calculator or a computer — they must **remember** things: the count so far, the last key pressed, the next instruction.\n\n' +
          'Circuits whose outputs also depend on what happened earlier are called **sequential**. Their memory comes from one simple trick: **feedback** — an output is wired back to an input.',
      },
      { type: 'text', md: '## Feedback stores a bit' },
      {
        type: 'text',
        md:
          'Connect two inverters in a ring, as in the figure. If the bottom one outputs 1, the top one receives that 1 and outputs 0, which it feeds back to the bottom one, which happily keeps outputting 1. The opposite situation (0 and 1) is just as stable. The ring has **two** stable states and stays in whichever it starts in — it is *bistable*, and it stores one [[Bit|bit]] for as long as power is applied.',
      },
      {
        type: 'figure',
        svg: ringSvg(),
        caption: 'Two inverters in a ring: a bistable element. It holds Q = 1 here; Q = 0 would be equally stable. But there is no input to choose the state.',
      },
      {
        type: 'text',
        md: 'The ring has no inputs, so you cannot tell it what to store. Replace each inverter by a 2-input **NOR** gate: with its second input at 0, a NOR gate behaves like an inverter, so the ring still holds its bit — but now that second input can force the gate’s output to 0 and so *write* a new value. This is the **SR latch**, the simplest [[Latch|latch]].',
      },
      { type: 'text', md: '## The SR latch with NOR gates' },
      {
        type: 'text',
        md:
          R`The two NOR gates are **cross-coupled**: each one’s output is an input of the other. The free inputs are **S** (set) and **R** (reset), and the outputs are $Q$ and $\overline{Q}$, which are normally complements.` + '\n\n' +
          '* **S = 1, R = 0 — set.** The NOR gate that receives S now has a 1 input, so its output $\\overline{Q}$ falls to 0. That 0 travels to the other gate, whose inputs are now both 0, so $Q$ rises to 1. The 1 travels back and keeps $\\overline{Q}$ at 0 even after S returns to 0.\n' +
          '* **S = 0, R = 1 — reset.** The mirror image: $Q$ is forced to 0, then $\\overline{Q}$ becomes 1.\n' +
          '* **S = 0, R = 0 — hold.** Both gates act as inverters and the loop keeps whatever it last stored.\n' +
          '* **S = 1, R = 1 — not allowed.** Both NOR gates have a 1 input, so *both* outputs are 0. $Q$ and $\\overline{Q}$ are no longer complements, and worse: if S and R then return to 0 at the same moment, both gates see two 0s and switch to 1 together, then back to 0 together… The circuit *races*, and which state it finally settles in depends on tiny differences in gate delay. The result is unpredictable, so this input is forbidden.',
      },
      {
        type: 'sim',
        id: 'sr-latch',
        params: { mode: 'nor' },
        caption: 'Pulse S and R and follow each change around the feedback loop: a busy gate shows an orange ring, traveling dots show new levels on their way. The timing diagram records S, R, Q and Q̄. Then try *Both active, then release together* to watch the race.',
      },
      {
        type: 'table',
        caption: 'Characteristic table of the NOR SR latch. Q is the stored value before, Q⁺ the value after the inputs act.',
        head: ['S', 'R', '$Q^{+}$', 'Action'],
        rows: [
          ['0', '0', '$Q$', 'hold (memory)'],
          ['0', '1', '0', 'reset'],
          ['1', '0', '1', 'set'],
          ['1', '1', '—', 'not allowed ($Q = \\overline{Q} = 0$)'],
        ],
      },
      {
        type: 'example',
        title: 'Following a NOR latch through a sequence',
        problem: 'A NOR SR latch starts with $Q = 0$. The inputs $(S, R)$ then take the values (1, 0), (0, 0), (0, 1), (0, 0), (1, 0), (0, 0). Give $Q$ after each step.',
        steps: [
          '(1, 0): set → $Q = 1$.',
          '(0, 0): hold → $Q$ stays **1**. This is the memory at work: S has gone, the 1 remains.',
          '(0, 1): reset → $Q = 0$.',
          '(0, 0): hold → $Q = 0$.',
          '(1, 0): set → $Q = 1$; (0, 0): hold → $Q = 1$.',
        ],
        answer: 'Q = 1, 1, 0, 0, 1, 1. Only the set and reset steps change the output; the hold steps keep the last value.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A NOR SR latch holds $Q = 1$. Now $S = 0$ and $R = 1$ are applied. What is $Q$ once the latch has settled?',
          choices: ['0', '1', 'It keeps its previous value', 'Unpredictable'],
          answer: 0,
          explain: 'S = 0, R = 1 is the reset command: Q is forced to **0** (and Q̄ becomes 1), whatever Q was before.',
        },
      },
      { type: 'text', md: '## The SR latch with NAND gates' },
      {
        type: 'text',
        md:
          R`The same idea works with NAND gates, but everything is inverted. A NAND gate with one input at **0** is forced to output **1**, so the inputs are **active-low**: they are written $\overline{S}$ and $\overline{R}$ and do their job when they are 0. Both at 1 means *hold*. Both at 0 is the forbidden input — it forces **both** outputs to 1.`,
      },
      {
        type: 'table',
        caption: 'Characteristic table of the NAND latch (active-low inputs)',
        head: ['$\\overline{S}$', '$\\overline{R}$', '$Q^{+}$', 'Action'],
        rows: [
          ['1', '1', '$Q$', 'hold'],
          ['1', '0', '0', 'reset'],
          ['0', '1', '1', 'set'],
          ['0', '0', '—', 'not allowed ($Q = \\overline{Q} = 1$)'],
        ],
      },
      {
        type: 'sim',
        id: 'sr-latch',
        params: { mode: 'nand' },
        caption: 'The NAND latch. The input switches show the pin levels: S̄ and R̄ rest at 1 and act when you pull them to 0.',
      },
      { type: 'text', md: '## Gated latches: adding an enable' },
      {
        type: 'text',
        md:
          'In a real system the inputs of a latch keep changing while other parts of the circuit settle. It helps to decide *when* the latch listens. A **gated SR latch** puts an AND gate in front of each input, both controlled by an **enable** signal $EN$ (often called the clock or gate input). While $EN = 0$ the latch sees S = R = 0 and holds, whatever S and R do; while $EN = 1$ it behaves like the basic latch.\n\n' +
          'The forbidden state is still there, though. The **gated D latch** removes it with a simple trick: it has just **one** data input $D$, connected to S, while R receives $\\overline{D}$. Now S and R can never both be 1. While $EN = 1$: if $D = 1$ the latch is set, if $D = 0$ it is reset — so $Q$ simply **follows D**. While $EN = 0$ it holds the last value.',
      },
      {
        type: 'table',
        caption: 'Gated D latch',
        head: ['EN', 'D', '$Q^{+}$', 'Behavior'],
        rows: [
          ['0', 'X', '$Q$', 'hold — D is ignored'],
          ['1', '0', '0', 'transparent: Q follows D'],
          ['1', '1', '1', 'transparent: Q follows D'],
        ],
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Transparent',
        md: 'While its enable is active, a D latch is **transparent**: the data input shows up at the output after a short delay, and every change of D — including glitches — passes straight through. The value is only “frozen” at the moment the enable goes inactive. This level-sensitive behavior is what distinguishes a latch from the edge-triggered flip-flop of the next lesson.',
      },
      {
        type: 'sim',
        id: 'd-flip-flop',
        title: 'A gated D latch: transparent while EN = 1',
        params: { mode: 'latch' },
        caption: 'A gated D latch with EN driven by a clock. In the blue bands EN = 1 and Q copies every change of D; outside them Q holds. (The other mode of this simulator is the flip-flop of the next lesson.)',
      },
      {
        type: 'example',
        title: 'Reading a gated D latch',
        problem: 'A gated D latch starts with $Q = 0$. During five time slots the inputs are (EN, D) = (0, 1), (1, 1), (1, 0), (0, 1), (0, 0). What is Q at the end of each slot?',
        steps: [
          'Slot 1: EN = 0 → hold, $Q = 0$ (D = 1 is ignored).',
          'Slot 2: EN = 1 → transparent, $Q = D = 1$.',
          'Slot 3: EN = 1 → transparent, $Q = D = 0$.',
          'Slot 4: EN = 0 → hold the last value, $Q = 0$, although D went to 1.',
          'Slot 5: EN = 0 → hold, $Q = 0$.',
        ],
        answer: 'Q = 0, 1, 0, 0, 0. The latch stored the value D had when EN fell, which was 0.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'A gated D latch can be driven into the forbidden state of the SR latch inside it.',
          answer: false,
          explain: 'S receives D and R receives D̄, so S and R are always complements and can never both be 1. That is exactly why the D latch was invented.',
        },
      },
      { type: 'text', md: '## A use for the SR latch: debouncing a switch' },
      {
        type: 'text',
        md:
          'When a mechanical switch closes, its metal contacts bounce apart and together several times over a few milliseconds. A circuit that counts presses would count each bounce. With a **changeover** switch (single-pole double-throw, SPDT: a moving contact that rests on one of two fixed contacts) the SR latch cures this neatly: the moving contact is wired to ground, one fixed contact drives $\\overline{S}$ of a NAND latch, the other drives $\\overline{R}$, and a pull-up resistor on each line keeps it at 1 while the moving contact is not touching it.\n\n' +
          'The first touch of the moving contact sets (or resets) the latch. During the bounce the contact only lifts off and lands on the **same** side again, so the latch sees *hold, set, hold, set…* — and the output does not change. It never touches the other contact during a bounce, so the output switches cleanly once per throw.',
      },
      {
        type: 'figure',
        svg: debounceSvg(),
        caption: 'A changeover switch debounced by a NAND SR latch. The lever rests on the upper contact, so $\\overline{S} = 0$ and Q = 1; the dashed line is its other position. Below: one throw of the lever from the $\\overline{R}$ side to the $\\overline{S}$ side. $\\overline{S}$ bounces; Q does not.',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'Why FPGA designers avoid latches',
        md: 'In FPGA and ASIC design, latches are almost never used on purpose. Their transparency makes timing hard to analyze, and in a hardware description language an incomplete `if` or `case` in combinational code silently *infers* a latch — a classic bug that synthesis tools warn about. FPGA designs store bits in edge-triggered flip-flops instead, and a push button is usually debounced with a **counter** that checks that the input has been stable for some milliseconds. Merrick’s book builds exactly such a debouncer as a project.',
      },
      { type: 'text', md: '## Build it yourself' },
      {
        type: 'sim',
        id: 'logic-builder',
        params: { preset: 'sr-latch-nor', height: 380, panels: ['timing'] },
        caption: 'The NOR latch in the logic circuit builder, simulated gate by gate. Pulse S and R and watch the two gates hold each other in place; set both to 1 and release them together to see why that input is forbidden. Choose *Slow motion* to watch the change travel around the loop.',
      },
      {
        type: 'keypoints',
        items: [
          'Sequential circuits remember: their outputs depend on past inputs as well as present ones. Memory comes from feedback.',
          'Two cross-coupled NOR gates form an SR latch: S = 1 sets Q to 1, R = 1 resets it, S = R = 0 holds; S = R = 1 is forbidden (both outputs 0, then a race when released).',
          R`The NAND latch has active-low inputs $\overline{S}$, $\overline{R}$; its forbidden input is 00, which makes both outputs 1.`,
          'A gated latch only responds while its enable is 1. The gated D latch (S = D, R = D̄) has no forbidden input.',
          'While enabled, a D latch is transparent — Q follows D; when the enable drops, it holds the last value.',
          'A NAND SR latch debounces a changeover switch, because bounces only repeat the same command.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'What makes a latch able to store a bit?',
        choices: ['Feedback: the outputs are wired back to the gate inputs', 'A capacitor inside each gate', 'The clock signal', 'The enable input'],
        answer: 0,
        explain: 'The cross-coupled connection — each gate’s output feeding the other gate — keeps the state alive. No clock or enable is needed for the basic SR latch to remember.',
      },
      {
        type: 'mcq',
        q: 'A NOR SR latch has $S = 1$ and $R = 1$. What are its outputs?',
        choices: ['$Q = 0$, $\\overline{Q} = 0$', '$Q = 1$, $\\overline{Q} = 1$', '$Q = 1$, $\\overline{Q} = 0$', 'They oscillate'],
        answer: 0,
        explain: 'A NOR gate with any input at 1 outputs 0, so both outputs are **0**. They are no longer complements — one reason the input is not allowed. (The oscillation only starts when both inputs are released together.)',
      },
      {
        type: 'mcq',
        q: 'A NAND SR latch has $\\overline{S} = 1$ and $\\overline{R} = 1$. What does it do?',
        choices: ['Holds its present state', 'Sets Q to 1', 'Resets Q to 0', 'Forces both outputs to 1'],
        answer: 0,
        explain: 'The NAND latch’s inputs are active-low, so 1 on both means no command: the latch **holds**.',
      },
      {
        type: 'tf',
        q: 'If a NOR SR latch receives S = R = 1 and then both inputs return to 0 at exactly the same time, the final state cannot be predicted from the logic alone.',
        answer: true,
        explain: 'Both gates start switching together and race. Which one wins depends on small differences in delay — the final state is unpredictable, which is why S = R = 1 is forbidden.',
      },
      {
        type: 'multi',
        q: 'Which statements about the gated D latch are true? Select all that apply.',
        choices: [
          'While EN = 1, Q follows D',
          'While EN = 0, changes of D are ignored',
          'It changes only at the rising edge of EN',
          'It has no forbidden input combination',
        ],
        answer: [0, 1, 3],
        explain: 'The D latch is transparent while enabled and holds while disabled; it reacts to the **level** of EN, not to its edge (that is a flip-flop). S = D and R = D̄ rule out the forbidden input.',
      },
      {
        type: 'numeric',
        q: 'A gated D latch starts with Q = 0. The inputs (EN, D) are (1, 1), then (0, 0), then (0, 1). What is Q at the end?',
        answer: 1,
        placeholder: '0 or 1',
        tolerance: 0,
        explain: 'With EN = 1 the latch copies D = 1. Then EN = 0, so it holds that 1 while D changes. Q = **1**.',
      },
      {
        type: 'match',
        q: 'Match each NOR-latch input pair (S, R) with its effect.',
        pairs: [
          ['S = 0, R = 0', 'hold'],
          ['S = 1, R = 0', 'set Q to 1'],
          ['S = 0, R = 1', 'reset Q to 0'],
          ['S = 1, R = 1', 'not allowed'],
        ],
        explain: 'A 1 on an input of a NOR gate forces that gate’s output to 0. S = 1 forces Q̄ to 0, and the other gate then makes Q = 1 (set); R = 1 forces Q to 0 (reset). With both at 0 each gate just inverts the other’s output, so the ring holds. With both at 1 both outputs are forced to 0: Q and Q̄ are no longer complements, so that pair is not allowed.',
      },
      {
        type: 'mcq',
        q: 'Why does an SR latch connected to a changeover switch give a clean output despite contact bounce?',
        choices: [
          'During a bounce the contact only returns to the same side, so the latch just receives the same command again or a hold',
          'The latch filters out short pulses because it is slow',
          'The pull-up resistors absorb the bounce',
          'The latch counts the bounces and ignores even numbers',
        ],
        answer: 0,
        explain: 'Bouncing contacts leave and touch the same terminal repeatedly. Between touches the latch holds, and each touch repeats the same set (or reset) command, so the output changes only once.',
      },
      { type: 'gen', exercise: 'sr-latch-next' },
    ],
  });
})();
