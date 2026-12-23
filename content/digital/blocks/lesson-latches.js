/* Sequential logic — lesson: Latches: storing a bit */
(function () {
  'use strict';
  const R = String.raw;

  const F = EL.blocksFigs;
  const S = F.S;
  const C = F.C;
  const lvl = (v) => (v ? C.high : C.low);

  /* Two inverters in a ring, in each of their two stable states. */
  function ringSvg() {
    const W = 720, H = 212;
    let s = '';
    const ring = (x0, q) => {
      const top = S.gate('not', x0 + 150, 76, { h: 34 });
      const bot = F.gateLeft('not', x0 + 196, 150, { h: 34 });
      const hi = { color: lvl(q), width: 2.6 }, lo = { color: lvl(!q), width: 2.6 };
      // left node carries Q, right node carries its complement
      s += S.wire([bot.out, [x0 + 92, 150], [x0 + 92, 76], top.ins[0]], hi);
      s += S.wire([top.out, [x0 + 254, 76], [x0 + 254, 150], bot.ins[0]], lo);
      s += S.wire([[x0 + 92, 113], [x0 + 62, 113]], hi) + S.dot(x0 + 92, 113, { color: lvl(q) });
      s += S.wire([[x0 + 254, 113], [x0 + 284, 113]], lo) + S.dot(x0 + 254, 113, { color: lvl(!q) });
      s += top.svg + bot.svg;
      s += S.fx(x0 + 54, 118, 'Q = ' + (q ? 1 : 0), { size: 16, anchor: 'end', color: q ? C.high : C.ink });
      s += S.fx(x0 + 292, 118, '~Q = ' + (q ? 0 : 1), { size: 16, color: q ? C.ink : C.high });
      s += F.val(x0 + 122, 68, String(q ? 1 : 0), { color: q ? C.high : C.muted }) + F.val(x0 + 226, 68, String(q ? 0 : 1), { color: q ? C.muted : C.high });
      s += F.val(x0 + 226, 172, String(q ? 0 : 1), { color: q ? C.muted : C.high }) + F.val(x0 + 122, 172, String(q ? 1 : 0), { color: q ? C.high : C.muted });
    };
    s += F.title(178, 26, 'Holding a 1') + F.title(538, 26, 'Holding a 0');
    s += F.divider(360, 14, 360, 184);
    ring(6, 1);
    ring(366, 0);
    s += F.note(360, 204, 'each inverter’s output keeps the other inverter’s input where it is', { size: 12.5 });
    return F.fig(W, H, 'Two inverters connected in a ring, drawn in both stable states: with Q at 1 and its complement at 0, and with Q at 0 and its complement at 1. In each state every inverter outputs exactly what keeps the other one in place.', s);
  }

  /* An enable in front of the SR latch: the gated SR latch and the gated D latch. */
  function gatedSvg() {
    const W = 740, H = 268;
    let s = '';
    s += F.title(180, 26, 'Gated SR latch') + F.title(546, 26, 'Gated D latch');
    s += F.divider(362, 14, 362, H - 14);
    const draw = (x0, d) => {
      const a1 = S.gate('and', x0 + 150, 90, { h: 38 });
      const a2 = S.gate('and', x0 + 150, 176, { h: 38 });
      const b = F.block(x0 + 232, 66, 84, 134, {
        title: ['SR', 'latch'], titleX: x0 + 268,
        left: [{ n: 'S', at: 24 / 134, len: 0 }, { n: 'R', at: 110 / 134, len: 0 }],
        right: [{ n: 'Q', at: 24 / 134, lab: 'Q' }, { n: '~Q', at: 110 / 134, lab: '~Q' }],
      });
      const xi = x0 + 46;
      const yen = 133;
      // enable to both AND gates
      s += S.wire([[xi, yen], [x0 + 118, yen], [x0 + 118, a1.ins[1][1]], a1.ins[1]], { color: C.ana }) + S.wire([[x0 + 118, yen], [x0 + 118, a2.ins[0][1]], a2.ins[0]], { color: C.ana }) + S.dot(x0 + 118, yen, { color: C.ana });
      s += F.name(xi - 8, yen + 5, 'EN', { anchor: 'end', color: C.ana });
      if (d) {
        const inv = S.gate('not', x0 + 88, a2.ins[1][1], { h: 22 });
        s += S.wire([[xi, a1.ins[0][1]], a1.ins[0]]) + F.name(xi - 8, a1.ins[0][1] + 5, 'D', { anchor: 'end' });
        s += S.wire([[x0 + 72, a1.ins[0][1]], [x0 + 72, inv.y], inv.ins[0]], { color: C.acc }) + S.dot(x0 + 72, a1.ins[0][1], { color: C.acc });
        s += S.wire([inv.out, a2.ins[1]], { color: C.acc }) + inv.svg;
        s += S.fx(x0 + 134, inv.y + 22, '~D', { size: 15, anchor: 'middle', color: C.acc });
      } else {
        s += S.wire([[xi, a1.ins[0][1]], a1.ins[0]]) + F.name(xi - 8, a1.ins[0][1] + 5, 'S', { anchor: 'end' });
        s += S.wire([[xi, a2.ins[1][1]], a2.ins[1]]) + F.name(xi - 8, a2.ins[1][1] + 5, 'R', { anchor: 'end' });
      }
      s += S.wire([a1.out, [x0 + 232, a1.out[1]]]) + S.wire([a2.out, [x0 + 232, a2.out[1]]]);
      s += a1.svg + a2.svg + b.svg;
    };
    draw(10, false);
    draw(374, true);
    s += F.note(180, 236, 'EN = 0: both AND gates give 0,') + F.note(180, 253, 'so the latch sees S = R = 0 and holds');
    s += F.t(546, 236, 'R is always the complement of S:', { size: 12.5, anchor: 'middle', color: C.acc }) + F.t(546, 253, 'the forbidden input cannot happen', { size: 12.5, anchor: 'middle', color: C.acc });
    return F.fig(W, H, 'Left: a gated SR latch. S and R each pass through an AND gate that is also fed by the enable EN before they reach the SR latch. Right: a gated D latch. The single input D goes to the S side directly and through an inverter to the R side.', s);
  }

  /* The worked example: S, R and Q of a NOR latch over six steps. */
  function norSequenceSvg() {
    const W = 680, H = 232;
    let s = '';
    const steps = [[1, 0], [0, 0], [0, 1], [0, 0], [1, 0], [0, 0]];
    const act = ['set', 'hold', 'reset', 'hold', 'set', 'hold'];
    const q = [1, 1, 0, 0, 1, 1];
    const t0 = 0.6, T = 6.6, d = 0.07;
    const evS = [[0, 0]], evR = [[0, 0]], evQ = [[0, 0]];
    steps.forEach(([sv, rv], i) => {
      evS.push([t0 + i, sv]);
      evR.push([t0 + i, rv]);
      evQ.push([t0 + i + d, q[i]]);
    });
    const rows = [
      { name: '', bus: act.map((a, i) => [t0 + i, t0 + i + 1, a, { mono: false, size: 12.5, fill: a === 'hold' ? C.panel : a === 'set' ? C.good : C.ana, opacity: a === 'hold' ? 1 : 0.16, color: a === 'hold' ? C.muted : a === 'set' ? C.good : C.ana }]), h: 34 },
      { name: 'S', ev: evS, color: C.good },
      { name: 'R', ev: evR, color: C.ana },
      { name: 'Q', ev: evQ, color: C.dig, width: 2.8, h: 44 },
      { name: '', bus: q.map((v, i) => [t0 + i, t0 + i + 1, String(v), { fill: 'none', stroke: 'none', color: C.dig, size: 15 }]), h: 26 },
    ];
    const tm = F.timing(84, 40, rows, { sw: 86, T });
    for (let i = 0; i <= 6; i++) s += tm.guide(t0 + i, 0, 4, { color: C.line, dash: '3 4' });
    s += tm.svg;
    for (let i = 0; i < 6; i++) s += F.note(tm.X(t0 + i + 0.5), 30, 'step ' + (i + 1), { size: 12 });
    s += F.note(tm.X(t0 / 2), 30, 'start', { size: 12 });
    s += F.note(72, tm.mid(4) + 4.5, 'Q after', { size: 12, anchor: 'end' });
    return F.fig(W, H, 'Timing diagram of the example. S is 1 in steps 1 and 5, R is 1 in step 3. Q starts at 0, rises in step 1, stays at 1 through the hold of step 2, falls in step 3, stays at 0 in step 4, rises again in step 5 and stays at 1 in step 6.', s);
  }

  /* The worked example: EN, D and Q of a gated D latch over five time slots. */
  function dLatchSlotsSvg() {
    const W = 640, H = 232;
    let s = '';
    const en = [0, 1, 1, 0, 0], dd = [1, 1, 0, 1, 0], q = [0, 1, 0, 0, 0];
    const d = 0.07;
    const evQ = [[0, 0], [1 + d, 1], [2 + d, 0]];
    const rows = [
      { name: '', bus: [[0, 1, 'hold', { mono: false, size: 12.5, color: C.muted }], [1, 3, 'transparent: Q follows D', { mono: false, size: 12.5, fill: C.acc, opacity: 0.14, color: C.acc }], [3, 5, 'hold: D is ignored', { mono: false, size: 12.5, color: C.muted }]], h: 34 },
      { name: 'EN', ev: F.slots(en), color: C.ana },
      { name: 'D', ev: F.slots(dd), color: C.ink },
      { name: 'Q', ev: evQ, color: C.dig, width: 2.8, h: 44 },
      { name: '', bus: q.map((v, i) => [i, i + 1, String(v), { fill: 'none', stroke: 'none', color: C.dig, size: 15 }]), h: 26 },
    ];
    const tm = F.timing(104, 40, rows, { sw: 100, T: 5 });
    s += tm.band(1, 3, { i0: 1, i1: 3, color: C.acc, opacity: 0.08 });
    for (let i = 0; i <= 5; i++) s += tm.guide(i, 0, 4, { color: C.line, dash: '3 4' });
    s += tm.svg;
    for (let i = 0; i < 5; i++) s += F.note(tm.X(i + 0.5), 30, 'slot ' + (i + 1), { size: 12 });
    s += F.note(92, tm.mid(4) + 4.5, 'Q at the end', { size: 12, anchor: 'end' });
    return F.fig(W, H, 'Timing diagram of the example. EN is 1 in slots 2 and 3 only. D is 1, 1, 0, 1, 0. Q starts at 0, follows D to 1 in slot 2 and back to 0 in slot 3, and stays at 0 in slots 4 and 5 although D goes to 1 in slot 4.', s);
  }

  /* A changeover switch debounced by a NAND SR latch, and the waveforms of one throw of the lever. */
  function debounceSvg() {
    const W = 720, H = 408;
    let s = '';
    // the switch: the moving contact is grounded and rests on the upper (S) contact
    s += S.wire([[112, 108], [76, 108], [76, 150]]) + F.gnd(76, 150);
    s += S.line(112, 108, 186, 160, { color: C.muted, width: 1.8, dash: '4 4' });
    s += S.line(112, 108, 186, 58, { color: C.ink, width: 3.4 });
    s += F.note(128, 196, 'changeover switch');
    // the two lines with their pull-ups from a common supply terminal
    const yS = 56, yR = 160, xr = 300;
    s += S.wire([[194, yS], [432, yS]], { color: C.low, width: 2.6 }) + S.wire([[194, yR], [432, yR]], { color: C.high, width: 2.6 });
    s += F.res(xr, yS, xr, 108) + F.res(xr, 108, xr, yR) + S.wire([[xr, 108], [326, 108]]);
    s += S.dot(xr, yS, { color: C.low }) + S.dot(xr, yR, { color: C.high }) + S.dot(xr, 108);
    [[112, 108], [190, yS], [190, yR], [330, 108]].forEach(([x, y]) => (s += S.circle(x, y, 4.2, { fill: C.bg, width: 1.8 })));
    s += F.t(340, 113, '+5 V', { size: 13, weight: 700, color: C.pos });
    s += F.note(xr + 14, 86, '10 kΩ', { anchor: 'start' }) + F.note(xr + 14, 140, '10 kΩ', { anchor: 'start' });
    s += S.fx(244, yS - 10, '~S = 0', { size: 15, anchor: 'middle' }) + S.fx(244, yR - 10, '~R = 1', { size: 15, anchor: 'middle', color: C.high });
    // the latch
    const b = F.block(432, 30, 128, 156, {
      title: ['NAND', 'SR latch'],
      left: [{ n: '~S', at: 26 / 156, len: 0 }, { n: '~R', at: 130 / 156, len: 0 }],
      right: [{ n: 'Q', at: 26 / 156, len: 34, color: C.high, w: 2.6 }, { n: '~Q', at: 130 / 156, len: 34, color: C.low, w: 2.6 }],
    });
    s += b.svg;
    s += S.fx(b.R[0][0] + 8, b.R[0][1] + 5, 'Q = 1', { size: 15, color: C.high }) + S.fx(b.R[1][0] + 8, b.R[1][1] + 5, '~Q = 0', { size: 15 });
    // one throw of the lever from the R side to the S side
    const bounce = [[0, 1], [4, 0], [4.35, 1], [4.7, 0], [5, 1], [5.25, 0]];
    const rows = [
      { name: '~R', ev: [[0, 0], [2, 1]], color: C.ana },
      { name: '~S', ev: bounce, color: C.good },
      { name: 'Q', ev: [[0, 0], [4.1, 1]], color: C.dig, width: 2.8 },
      { name: '', bus: [[0, 2, 'reset', { mono: false, size: 12.5, color: C.muted }], [2, 4, 'hold', { mono: false, size: 12.5, color: C.muted }], [4, 10, 'set, hold, set, hold, set: Q changes only once', { mono: false, size: 12.5, fill: C.acc, opacity: 0.14, color: C.acc }]], h: 34 },
    ];
    const tm = F.timing(110, 262, rows, { sw: 56, T: 10 });
    s += tm.guide(2, 0, 3, { dy0: -14 }) + tm.guide(4, 0, 3, { dy0: -14 });
    s += tm.svg;
    s += F.note(tm.X(2) - 6, 252, 'the lever leaves the R contact', { anchor: 'end' }) + F.note(tm.X(4) + 6, 252, 'it lands on the S contact and bounces', { anchor: 'start' });
    s += F.note(98, tm.mid(3) + 4.5, 'the latch sees', { size: 12, anchor: 'end' });
    s += F.divider(30, 218, W - 30, 218);
    return F.fig(W, H, 'A changeover switch whose moving contact is grounded. Its two fixed contacts go to the active-low S and R inputs of a NAND SR latch, each with a 10 kilohm pull-up resistor to +5 V. Below, the waveforms of one throw: the R input rises when the lever leaves its contact, the S input bounces several times after the lever lands, and the output Q rises once.', s);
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
        caption: 'Two inverters in a ring: a bistable element. Both states are equally stable, and the ring stays in the one it is in. But there is no input to choose the state.',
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
        solved: {
          svg: norSequenceSvg(),
          caption: 'The six steps as waveforms. Q moves only where S or R is 1; in every hold step it keeps the level it had.',
        },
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
        type: 'figure',
        svg: gatedSvg(),
        caption: 'The enable is one AND gate in front of each input of the SR latch. In the D latch an inverter makes R the complement of S, so the forbidden input can never be applied.',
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
        solved: {
          svg: dLatchSlotsSvg(),
          caption: 'Q copies D only inside the band where EN = 1. The pulse of D in slot 4 comes while the latch is closed and leaves no trace.',
        },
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
