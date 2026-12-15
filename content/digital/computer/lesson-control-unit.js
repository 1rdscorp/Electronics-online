/* Digital → Computer design — lesson: Control units */
(function () {
  'use strict';
  const R = String.raw;
  const X = EL.rtlKit;
  const SQ = X.sq;
  const SV = X.svg;
  const S = SV.S;
  const MUTED = 'var(--c-muted)', ACC = 'var(--c-accent)', DIG = 'var(--c-digital)', WARN = 'var(--c-warn)';

  /* ------------------------------------------------------------------ figures */
  /** Controller and datapath with control signals one way and status signals the other. */
  function splitSvg(narrow) {
    const box = (x, y, w, h, t, lines, col) => {
      let s = S.rect(x, y, w, h, { r: 10, col });
      s += S.text(x + w / 2, y + 26, t, { anchor: 'middle', size: 14, w: 700, col });
      lines.forEach((l, i) => (s += S.text(x + w / 2, y + 50 + i * 17, l, { anchor: 'middle', size: 11.5, w: 600, col: MUTED })));
      return s;
    };
    if (!narrow) {
      let s = S.open(620, 236, 'A digital system split into a controller and a datapath: control signals go from the controller to the datapath, status signals come back');
      s += box(60, 40, 190, 140, 'Controller', ['state register', 'next-state logic', 'output logic'], ACC);
      s += box(370, 40, 190, 140, 'Datapath', ['registers', 'ALU, shifter', 'multiplexers, buses'], DIG);
      s += S.arrow([[250, 82], [370, 82]], { col: ACC, w: 2.4 });
      s += S.text(310, 72, 'control signals', { anchor: 'middle', size: 11.5, w: 700, col: ACC });
      s += S.text(310, 100, 'load, select, FN', { anchor: 'middle', size: 10.5, w: 600, col: MUTED });
      s += S.arrow([[370, 146], [250, 146]], { col: WARN, w: 2.4 });
      s += S.text(310, 136, 'status signals', { anchor: 'middle', size: 11.5, w: 700, col: WARN });
      s += S.text(310, 164, 'flags, comparisons', { anchor: 'middle', size: 10.5, w: 600, col: MUTED });
      s += S.arrow([[6, 82], [60, 82]]) + S.text(8, 74, 'Start', { size: 11.5, w: 700 });
      s += S.arrow([[60, 146], [6, 146]]) + S.text(8, 138, 'Ready', { size: 11.5, w: 700 });
      s += S.arrow([[465, 6], [465, 40]], { col: DIG }) + S.text(473, 20, 'data in', { size: 11.5, w: 700, col: DIG });
      s += S.arrow([[465, 180], [465, 214]], { col: DIG }) + S.text(473, 204, 'data out', { size: 11.5, w: 700, col: DIG });
      s += S.line([[100, 226], [420, 226]], { w: 1.4, col: MUTED }) + S.line([[155, 226], [155, 180]], { w: 1.4, col: MUTED }) + S.line([[420, 226], [420, 180]], { w: 1.4, col: MUTED });
      s += S.text(96, 230, 'CLK', { anchor: 'end', size: 10.5, w: 700, col: MUTED });
      return s + '</svg>';
    }
    let s = S.open(340, 430, 'A controller above a datapath: control signals go down, status signals come up');
    s += box(70, 30, 200, 130, 'Controller', ['state register', 'next-state logic', 'output logic'], ACC);
    s += box(70, 270, 200, 130, 'Datapath', ['registers, ALU', 'multiplexers'], DIG);
    s += S.arrow([[120, 160], [120, 270]], { col: ACC, w: 2.4 }) + S.text(112, 210, 'control', { anchor: 'end', size: 11.5, w: 700, col: ACC }) + S.text(112, 226, 'signals', { anchor: 'end', size: 11.5, w: 700, col: ACC });
    s += S.arrow([[220, 270], [220, 160]], { col: WARN, w: 2.4 }) + S.text(228, 210, 'status', { size: 11.5, w: 700, col: WARN }) + S.text(228, 226, 'signals', { size: 11.5, w: 700, col: WARN });
    s += S.arrow([[170, 2], [170, 30]]) + S.text(178, 16, 'Start', { size: 11.5, w: 700 });
    s += S.arrow([[270, 95], [330, 95]]) + S.text(276, 88, 'Ready', { size: 11.5, w: 700 });
    s += S.arrow([[10, 335], [70, 335]], { col: DIG }) + S.text(8, 326, 'data in', { size: 11, w: 700, col: DIG });
    s += S.arrow([[170, 400], [170, 428]], { col: DIG }) + S.text(178, 422, 'data out', { size: 11, w: 700, col: DIG });
    return s + '</svg>';
  }

  /** Odd numbers stacked as L-shaped layers make squares. */
  function oddSquaresSvg() {
    let s = S.open(380, 150, 'Dots in L-shaped layers of 1, 3, 5 and 7 build squares of 1, 4, 9 and 16 dots');
    const cols = [ACC, DIG, WARN, 'var(--c-good)'];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const layer = Math.max(r, c);
      s += '<circle cx="' + (30 + c * 26) + '" cy="' + (30 + r * 26) + '" r="8" style="fill:' + cols[layer] + ';opacity:0.85"/>';
    }
    const lines = [['1', '= 1 = 1²'], ['1 + 3', '= 4 = 2²'], ['1 + 3 + 5', '= 9 = 3²'], ['1 + 3 + 5 + 7', '= 16 = 4²']];
    lines.forEach(([a, b], i) => {
      s += '<circle cx="160" cy="' + (26 + i * 26) + '" r="5" style="fill:' + cols[i] + '"/>';
      s += S.text(174, 30 + i * 26, a, { size: 12.5, w: 700, mono: true }) + S.text(292, 30 + i * 26, b, { size: 12.5, w: 600, mono: true, col: MUTED });
    });
    return s + '</svg>';
  }

  /** Datapath of the square-root processor. */
  function sqrtDatapathSvg() {
    let s = S.open(420, 236, 'Datapath of the square-root processor: registers N, D and R with multiplexers choosing start values or new values, a subtractor N minus D whose carry out is the status signal GE, an adder D plus 2 and an incrementer R plus 1');
    const cols = [['N', 75, 'Nin', 'N − D'], ['D', 205, '1', 'D + 2'], ['R', 335, '0', 'R + 1']];
    cols.forEach(([k, x, init, unit]) => {
      s += S.text(x + 17.5, 10, init, { anchor: 'middle', size: 11.5, w: 700, col: DIG });
      s += S.arrow([[x + 17.5, 14], [x + 17.5, 30]], { col: DIG, head: 6 });
      const m = SV.mux(x - 35, 30, 70, 18, 2, { inLabels: ['0', '1'], slope: 0.2 });
      s += m.svg;
      s += S.arrow([[x, 48], [x, 66]], { col: DIG, head: 6 });
      s += SV.reg(x - 48, 66, 96, 40, k, { clk: true });
      s += S.text(x + 50, 76, 'LD', { size: 9.5, w: 700, col: ACC });
      s += S.text(x + 38, 44, 'INIT', { size: 9.5, w: 700, col: ACC });
      s += S.rect(x - 45, 140, 90, 28, { r: 6 });
      s += S.text(x, 158.5, unit, { anchor: 'middle', size: 12, w: 700, mono: true });
      s += S.arrow([[x, 168], [x, 182], [x - 62, 182], [x - 62, 22], [x - 17.5, 22], [x - 17.5, 30]], { head: 6 });
    });
    s += S.arrow([[75, 106], [75, 122], [55, 122], [55, 140]], { col: DIG, head: 6 });
    s += S.arrow([[205, 106], [205, 140]], { col: DIG, head: 6 });
    s += S.dot(205, 126, { col: DIG }) + S.arrow([[205, 126], [95, 126], [95, 140]], { col: DIG, head: 6 });
    s += S.arrow([[335, 106], [335, 140]], { col: DIG, head: 6 });
    s += S.arrow([[110, 168], [110, 222]], { col: WARN });
    s += S.text(118, 214, 'GE = carry out of N − D = (N ≥ D)', { size: 11, w: 700, col: WARN });
    return s + '</svg>';
  }

  /** ASM chart of the square-root controller, four states (variant 4) or two (variant 2), at offset ox. */
  function asmChart(ox, oy, variant) {
    let s = '';
    const cx = ox + 150;
    const P = (x, y) => [ox + x, oy + y];
    const line = (pts, o) => S.line(pts.map((p) => P(p[0], p[1])), o);
    const arrow = (pts, o) => S.arrow(pts.map((p) => P(p[0], p[1])), o);
    const code = (st) => (variant === 2 ? String(st) : X.bin(st, 2));
    s += S.asmState(cx, oy + 20, 180, 44, 'WAIT', ['Ready'], { code: code(0) }).svg;
    s += S.asmDecision(cx, oy + 100, 110, 40, 'Start').svg;
    s += line([[150, 64], [150, 80]]) + arrow([[150, 120], [150, 136]]) + arrow([[205, 100], [275, 100], [275, 42], [240, 42]]);
    s += S.text(ox + 156, oy + 131, '1', { size: 11, w: 700, col: MUTED }) + S.text(ox + 212, oy + 94, '0', { size: 11, w: 700, col: MUTED });
    if (variant === 4) {
      s += S.asmState(cx, oy + 136, 180, 48, 'INIT', ['N ← Nin', 'D ← 1,  R ← 0'], { code: '01', mono: true }).svg;
      s += S.asmState(cx, oy + 220, 180, 36, 'TEST', [], { code: '10' }).svg;
      s += S.asmState(cx, oy + 330, 180, 50, 'STEP', ['N ← N − D,  D ← D + 2', 'R ← R + 1'], { code: '11', mono: true }).svg;
      s += arrow([[150, 184], [150, 220]]);
    } else {
      s += S.asmCond(cx, oy + 158, 200, 44, ['N ← Nin', 'D ← 1,  R ← 0'], { mono: true }).svg;
      s += S.asmState(cx, oy + 220, 180, 36, 'LOOP', [], { code: '1' }).svg;
      s += S.asmCond(cx, oy + 353, 200, 46, ['N ← N − D,  D ← D + 2', 'R ← R + 1'], { mono: true }).svg;
      s += arrow([[150, 180], [150, 220]]);
    }
    s += S.asmDecision(cx, oy + 292, 110, 40, 'GE').svg;
    s += line([[150, 256], [150, 272]]) + arrow([[150, 312], [150, 330]]) + arrow([[95, 292], [25, 292], [25, 42], [60, 42]]);
    s += S.text(ox + 156, oy + 325, '1', { size: 11, w: 700, col: MUTED }) + S.text(ox + 88, oy + 286, '0', { anchor: 'end', size: 11, w: 700, col: MUTED });
    s += line([[150, variant === 4 ? 380 : 376], [150, 402], [275, 402], [275, 200], [150, 200]]) + S.dot(ox + 150, oy + 200);
    return s;
  }
  function asmSvg(narrow) {
    if (!narrow) {
      let s = S.open(640, 444, 'Two ASM charts for the square-root controller: four states with Moore outputs, and two states with conditional outputs');
      s += S.text(170, 434, 'four states, Moore outputs', { anchor: 'middle', size: 12, w: 700, col: MUTED });
      s += S.text(490, 434, 'two states, conditional outputs', { anchor: 'middle', size: 12, w: 700, col: MUTED });
      s += asmChart(20, 0, 4) + asmChart(340, 0, 2);
      s += S.line([[325, 10], [325, 420]], { col: 'var(--c-line)', w: 1.2 });
      return s + '</svg>';
    }
    let s = S.open(310, 880, 'Two ASM charts for the square-root controller, one above the other');
    s += asmChart(5, 0, 4) + S.text(155, 428, 'four states, Moore outputs', { anchor: 'middle', size: 12, w: 700, col: MUTED });
    s += S.line([[10, 440], [300, 440]], { col: 'var(--c-line)', w: 1.2 });
    s += asmChart(5, 446, 2) + S.text(155, 874, 'two states, conditional outputs', { anchor: 'middle', size: 12, w: 700, col: MUTED });
    return s + '</svg>';
  }

  /** Structure of a microprogrammed controller with two-address microinstructions. */
  function sequencerSvg() {
    let s = S.open(440, 296, 'Microprogrammed controller: the control address register selects a word in the control memory; its control field drives the datapath, its condition field selects a status signal, and the next-address multiplexer picks one of two address fields');
    s += SV.reg(24, 60, 74, 40, 'CAR', { clk: true });
    s += S.arrow([[98, 80], [150, 80]]) + S.text(124, 72, 'address', { anchor: 'middle', size: 10.5, w: 600, col: MUTED });
    s += S.rect(150, 20, 232, 100, { r: 8 });
    s += S.text(266, 64, 'control memory', { anchor: 'middle', size: 13, w: 700 });
    s += S.text(266, 82, '(ROM: one word per step)', { anchor: 'middle', size: 10.5, w: 600, col: MUTED });
    s += S.arrow([[266, 120], [266, 140]], { head: 6 });
    const fld = [['READY INIT STEP', 150, 98, ACC, 9], ['COND', 252, 40, WARN, 10.5], ['A1', 296, 44, DIG, 10.5], ['A0', 344, 38, DIG, 10.5]];
    fld.forEach(([t, x, w, col, sz]) => (s += S.rect(x, 140, w, 24, { r: 4, col }) + S.text(x + w / 2, 156, t, { anchor: 'middle', size: sz, w: 700, col })));
    s += S.text(388, 150, 'micro-', { size: 9.5, w: 600, col: MUTED }) + S.text(388, 162, 'instruction', { size: 9.5, w: 600, col: MUTED });
    s += S.arrow([[150, 152], [112, 152], [112, 232]], { col: ACC }) + S.text(112, 248, 'to the datapath', { anchor: 'middle', size: 10.5, w: 700, col: ACC });
    // condition multiplexer: select enters its top edge
    const cm = SV.mux(258, 182, 28, 64, 4, { dir: 'right', slope: 0.22 });
    s += S.arrow([[272, 164], [272, 189]], { col: WARN, head: 6 });
    ['0', 'Start', 'GE', '1'].forEach((nm, i) => (s += S.line([[226, cm.ins[i][1]], cm.ins[i]], { w: 1.4 }) + S.text(222, cm.ins[i][1] + 4, nm, { anchor: 'end', size: 10.5, w: 600, mono: true })));
    s += cm.svg;
    // next-address multiplexer: A1 when the condition is 1, A0 when 0; select enters its left edge
    const nm = SV.mux(296, 203, 88, 22, 2, { inLabels: ['1', '0'], slope: 0.18 });
    s += S.arrow([[318, 164], nm.ins[0]], { col: DIG, head: 6 }) + S.arrow([[363, 164], [363, 184], [nm.ins[1][0], 184], nm.ins[1]], { col: DIG, head: 6 });
    s += nm.svg;
    s += S.arrow([cm.out, [304, cm.out[1]]], { head: 5 });
    s += S.arrow([nm.out, [nm.out[0], 280], [8, 280], [8, 80], [24, 80]]);
    s += S.text(200, 274, 'next address', { anchor: 'middle', size: 10.5, w: 600, col: MUTED });
    return s + '</svg>';
  }

  const VHDL = "library ieee;\nuse ieee.std_logic_1164.all;\nuse ieee.numeric_std.all;\n\nentity isqrt8 is\n  port (\n    clk, reset, start : in  std_logic;\n    nin               : in  unsigned(7 downto 0);\n    r                 : out unsigned(7 downto 0);\n    ready             : out std_logic\n  );\nend entity;\n\narchitecture rtl of isqrt8 is\n  type state_t is (WAIT_S, INIT_S, TEST_S, STEP_S);\n  signal state         : state_t;\n  signal n, d, rr      : unsigned(7 downto 0);\n  signal init, step, ge : std_logic;\nbegin\n  -- controller: state register and next-state logic\n  process (clk)\n  begin\n    if rising_edge(clk) then\n      if reset = '1' then\n        state <= WAIT_S;\n      else\n        case state is\n          when WAIT_S => if start = '1' then\n                           state <= INIT_S;\n                         end if;\n          when INIT_S => state <= TEST_S;\n          when TEST_S => if ge = '1' then\n                           state <= STEP_S;\n                         else\n                           state <= WAIT_S;\n                         end if;\n          when STEP_S => state <= TEST_S;\n        end case;\n      end if;\n    end if;\n  end process;\n  -- controller: Moore outputs\n  ready <= '1' when state = WAIT_S else '0';\n  init  <= '1' when state = INIT_S else '0';\n  step  <= '1' when state = STEP_S else '0';\n\n  -- datapath\n  ge <= '1' when n >= d else '0';       -- status\n  process (clk)\n  begin\n    if rising_edge(clk) then\n      if init = '1' then\n        n  <= nin;\n        d  <= to_unsigned(1, 8);\n        rr <= (others => '0');\n      elsif step = '1' then\n        n  <= n - d;                    -- simultaneous\n        d  <= d + 2;\n        rr <= rr + 1;\n      end if;\n    end if;\n  end process;\n  r <= rr;\nend architecture;";
  const VERILOG = "module isqrt8 (\n  input            clk, reset, start,\n  input      [7:0] nin,\n  output reg [7:0] r,\n  output           ready\n);\n  localparam WAIT = 2'b00, INIT = 2'b01,\n             TEST = 2'b10, STEP = 2'b11;\n  reg  [1:0] state;\n  reg  [7:0] n, d;\n  wire       init, step, ge;\n\n  // controller: state register and next-state logic\n  always @(posedge clk)\n    if (reset) state <= WAIT;\n    else case (state)\n      WAIT:    if (start) state <= INIT;\n      INIT:    state <= TEST;\n      TEST:    state <= ge ? STEP : WAIT;\n      default: state <= TEST;           // STEP\n    endcase\n  // controller: Moore outputs\n  assign ready = (state == WAIT);\n  assign init  = (state == INIT);\n  assign step  = (state == STEP);\n\n  // datapath\n  assign ge = (n >= d);                 // status\n  always @(posedge clk)\n    if (init) begin\n      n <= nin;  d <= 8'd1;  r <= 8'd0;\n    end else if (step) begin\n      n <= n - d;  d <= d + 8'd2;  r <= r + 8'd1;\n    end\nendmodule";

  const two = SQ.formats.two, inc = SQ.formats.inc;
  const wordRow = (fmt, k) => [X.bin(k, 2) + ' ' + SQ.names4[k]].concat(fmt.fields.map(([f, n]) => X.bin(fmt.words[k][f], n)));

  EL.lesson({
    id: 'control-unit',
    subcategory: 'computer',
    title: 'Control units',
    summary: 'How the controller of a digital system is built: the split into datapath and controller, hardwired control designed from an ASM chart, a complete dedicated processor that computes integer square roots, and microprogrammed control with a control memory and a sequencer.',
    level: 'advanced',
    minutes: 60,
    objectives: [
      'Split a digital system into a datapath and a controller, and list the control and status signals between them',
      'Turn an ASM chart into a hardwired controller: state codes, next-state equations and output equations',
      'Design a dedicated processor from an algorithm — datapath, ASM chart and controller — and count the clock cycles it needs',
      'Explain how a microprogrammed controller works: control memory, control address register, microinstruction fields and next-address logic',
      'Compare hardwired and microprogrammed control and say where each is used',
    ],
    references: [
      { book: 'mano', where: 'Chapter 6, sections 6-10 and 6-13 (control of register transfers)' },
      { book: 'hwang', where: 'Chapter 10 (control units) and Chapter 11 (dedicated microprocessors)' },
      { book: 'brown', where: 'Chapter 7, section 7.2 (a simple processor and its control circuit)' },
      { book: 'maini', where: 'Chapter 13, Microprocessors (13.3 Inside a Microprocessor: the control unit)' },
    ],
    tags: ['control unit', 'controller', 'hardwired control', 'microprogrammed control', 'microinstruction', 'dedicated processor', 'ASM chart', 'datapath'],
    blocks: [
      {
        type: 'text',
        md:
          'An old washing machine has no processor. Behind its big dial sits a **cam timer**: a motor turns a drum slowly, and cams on the drum open and close switches — water valve, heater, drum motor, pump — each at the right moment of the programme. The position of the drum is the machine’s *state*; each cam is one control signal; the whole drum is a stored list of control settings, read one step at a time.\n\n' +
          'The [[Control unit|control unit]] of a digital system does exactly this, millions of times faster. It decides, clock by clock, which register transfers the datapath performs. There are two ways to build one: as a state machine made of gates — **hardwired** — or, like the cam drum, as a memory of control words read out step by step — **microprogrammed**.',
      },
      { type: 'text', md: '## Datapath and controller' },
      {
        type: 'text',
        md:
          'Every system that runs an algorithm splits into two parts ([ASM charts](#lesson-asm-charts) introduced the idea). The [[Datapath|datapath]] stores and transforms the data. The **controller** tells it what to do: in each cycle it sets the [[Control signal|control signals]] — load enables, multiplexer selects, the ALU function — and it reads back [[Status signal|status signals]] such as flags or the result of a comparison to decide what comes next.',
      },
      {
        type: 'figure',
        svg: splitSvg(false),
        svgNarrow: splitSvg(true),
        caption: 'The controller sends control signals to the datapath and receives status signals from it. External control inputs (Start) and outputs (Ready) belong to the controller; the data goes in and out of the datapath. Both run on the same clock.',
      },
      {
        type: 'text',
        md:
          'The datapath alone can do many things but decides nothing; the controller alone decides but cannot compute. Keeping them apart makes each part simple to design and to check — and lets the same datapath serve many algorithms, which is what a general-purpose processor does.',
      },
      { type: 'text', md: '## Hardwired control' },
      {
        type: 'text',
        md:
          'In [[Hardwired control|hardwired control]] the controller is an ordinary synchronous state machine, designed as in [State machine design](#lesson-fsm-design): an ASM chart gives the states, each state gets a code, and the state register, next-state logic and output logic follow. The outputs of the controller are the control signals; its inputs are the external commands and the status signals.',
      },
      {
        type: 'steps',
        title: 'From ASM chart to hardwired controller',
        items: [
          { title: 'List the signals', md: 'Control signals (outputs) from the boxes and ovals of the chart; status and external signals (inputs) from the decision boxes.' },
          { title: 'Assign state codes', md: 'Binary codes need the fewest flip-flops ($\\lceil \\log_2 N \\rceil$ for N states). [[One-hot encoding|One-hot]] uses one flip-flop per state and makes the logic almost a copy of the chart.' },
          { title: 'Write the next-state table', md: 'For each state and each combination of the inputs that the state tests, the next state.' },
          { title: 'Derive the equations', md: 'Next-state equations for the flip-flop inputs and output equations for the control signals, simplified with Karnaugh maps or by inspection.' },
        ],
      },
      { type: 'text', md: '## A dedicated processor: the integer square root' },
      {
        type: 'text',
        md:
          'A [[Dedicated processor|dedicated processor]] is a datapath and controller built for **one** algorithm. Ours will find the integer square root $R = \\lfloor \\sqrt{N} \\rfloor$ of an 8-bit number — useful for distances in graphics or for a quick magnitude of a signal — without a multiplier or a divider.\n\n' +
          'The trick: the odd numbers add up to squares. $1 = 1^2$, $1 + 3 = 2^2$, $1 + 3 + 5 = 3^2$, and in general the first $k$ odd numbers sum to $k^2$. So subtract 1, 3, 5, … from N for as long as the next odd number still fits. The number of subtractions is the square root.',
      },
      {
        type: 'figure',
        svg: oddSquaresSvg(),
        caption: 'Each odd number adds an L-shaped layer around a square and makes the next square: $1 + 3 + 5 + \\dots + (2k-1) = k^2$.',
      },
      {
        type: 'formula',
        tex: R`1 + 3 + 5 + \dots + (2k-1) = k^{2} \qquad R = \lfloor \sqrt{N} \rfloor`,
        caption: 'Integer square root by subtracting odd numbers',
        where: [['N', 'the 8-bit input, 0 to 255'], ['k', 'how many odd numbers have been subtracted'], ['R', 'the result, 0 to 15: the number of odd numbers 1, 3, 5, … that can be taken from N in turn']],
      },
      {
        type: 'text',
        md:
          'The datapath needs three registers: **N** (what is left of the input), **D** (the next odd number) and **R** (the count). Two register transfers do all the work:\n\n' +
          '* **INIT:** $N \\leftarrow N_{in},\\ D \\leftarrow 1,\\ R \\leftarrow 0$\n' +
          '* **STEP:** $N \\leftarrow N - D,\\ D \\leftarrow D + 2,\\ R \\leftarrow R + 1$ — three simultaneous transfers in one clock.\n\n' +
          'The controller must know whether the next odd number still fits. The status signal is **GE** $= (N \\ge D)$, and it costs almost nothing: the datapath already has a subtractor for $N - D$, and its carry out is exactly “no borrow”, i.e. $N \\ge D$ (see the C flag in [Datapaths, ALUs and shifters](#lesson-datapath-alu)).',
      },
      {
        type: 'figure',
        svg: sqrtDatapathSvg(),
        caption: 'Datapath of the square-root processor. INIT steers the three multiplexers to the start values; each register loads when INIT or STEP is 1. The subtractor’s carry out is the status signal GE.',
      },
      {
        type: 'text',
        md:
          'The ASM chart on the left below has four states. **WAIT** shows Ready and waits for Start; **INIT** loads the start values; **TEST** only looks at GE; **STEP** does the three transfers. TEST is needed because GE must be judged on the values **after** a STEP: a decision in the same block as STEP would still see the old N and D.',
      },
      {
        type: 'figure',
        svg: asmSvg(false),
        svgNarrow: asmSvg(true),
        caption: 'Two controllers for the same datapath. With four states, the state boxes hold all the transfers (Moore outputs). With two states, the transfers sit in conditional output boxes (ovals), so they happen in the same cycle as the decision. State codes are written top right of each state box.',
      },
      {
        type: 'table',
        caption: 'Four-state controller with binary codes $Q_1Q_0$',
        head: ['State', '$Q_1Q_0$', 'Control outputs', 'Next state'],
        rows: [
          ['WAIT', '00', 'Ready', 'INIT if Start, else WAIT'],
          ['INIT', '01', 'INIT', 'TEST'],
          ['TEST', '10', '—', 'STEP if GE, else WAIT'],
          ['STEP', '11', 'STEP', 'TEST'],
        ],
      },
      {
        type: 'formula',
        tex: R`Q_1^{+} = Q_0 + Q_1 \cdot GE \qquad Q_0^{+} = \overline{Q_0}\,(\overline{Q_1} \cdot Start + Q_1 \cdot GE) \qquad Ready = \overline{Q_1}\,\overline{Q_0} \quad INIT = \overline{Q_1}\,Q_0 \quad STEP = Q_1 Q_0`,
        caption: 'Hardwired controller: next-state and output equations (D flip-flops)',
        where: [['Q_1, Q_0', 'state register bits'], [R`Q^{+}`, 'value loaded at the next clock edge'], ['GE', 'status signal N ≥ D from the datapath'], ['Start', 'external command']],
      },
      {
        type: 'text',
        md: 'Check one entry: in TEST ($Q_1Q_0 = 10$) with GE = 1, $Q_1^{+} = 0 + 1 \\cdot 1 = 1$ and $Q_0^{+} = 1 \\cdot (0 + 1) = 1$: next state 11, STEP. With GE = 0 both become 0: WAIT.',
      },
      {
        type: 'example',
        title: 'Running the processor with N = 30',
        problem: 'Trace the four-state processor for $N_{in} = 30$ from the clock edge that samples Start = 1 until it is back in WAIT. How many clock cycles does it take, and what is R?',
        steps: [
          'Edge 1: WAIT sees Start = 1 → INIT. Edge 2: INIT loads N = 30, D = 1, R = 0 → TEST.',
          'Each round of TEST and STEP takes two edges. The STEPs give (N, D, R) = (29, 3, 1), (26, 5, 2), (21, 7, 3), (14, 9, 4), (5, 11, 5) — at edges 4, 6, 8, 10 and 12.',
          'Edge 13: TEST sees N = 5 < D = 11, so GE = 0 → WAIT, and Ready = 1 again.',
          'In general: 2 edges to start, 2 per odd number that fits (R of them), 1 for the final TEST: $2R + 3$.',
        ],
        answer: 'R = 5 = ⌊√30⌋ after 13 clock cycles (2 × 5 + 3).',
      },
      {
        type: 'formula',
        tex: R`T_{4} = 2R + 3 \qquad T_{2} = R + 2`,
        caption: 'Clock cycles from the edge that samples Start to the return to WAIT',
        where: [[R`T_{4}`, 'cycles with the four-state controller'], [R`T_{2}`, 'cycles with the two-state controller'], ['R', 'the result ⌊√N⌋, at most 15 for 8 bits']],
      },
      {
        type: 'sim',
        id: 'sqrt-processor',
        params: { nin: 30, variant: 4 },
        caption: 'The square-root processor running. Press *Start*, then play: the token follows the ASM chart while the registers load at each edge. Switch to the two-state controller and compare the clock counts in the trace.',
      },
      {
        type: 'text',
        md:
          'The two-state chart on the right is faster because the decision and the transfer share a clock cycle. In LOOP, the conditional output STEP is active only while GE = 1, and the same edge that performs the step also re-enters LOOP — so each odd number now costs one cycle instead of two. The price: the control signals INIT and STEP now depend on inputs (Start, GE) as well as on the state, like Mealy outputs. Their timing depends on how quickly GE settles inside the cycle.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'How many clock cycles does the **four-state** processor need for $N_{in} = 100$, counted as above?',
          answer: 23,
          tolerance: 0,
          calc: [{ expr: 'sqrt(100)', label: 'R = √100, rounded down', round: 'down' }, { expr: '2*10+3', label: '2R + 3 cycles' }],
          explain: '$\\lfloor\\sqrt{100}\\rfloor = 10$, so $2R + 3 = 23$ cycles. The two-state version needs $R + 2 = 12$.',
        },
      },
      {
        type: 'reveal',
        title: 'Do we even need register D?',
        md:
          'Look at the trace: D is always $2R + 1$. So D can be dropped and computed from R by wiring: shift R left one place (2R) and add 1. Better still, $N - (2R + 1) = N + \\overline{2R}$ in two’s complement (because $-(2R+1) = \\overline{2R+1} + 1 = \\overline{2R}$), so the subtractor becomes an adder fed with the inverted, shifted R and a carry in of 0, and its carry out is still GE. One register and one adder fewer — the kind of saving a designer looks for once the first version works.',
      },
      {
        type: 'code',
        caption: 'The square-root processor in VHDL and Verilog, written as a controller (state register, next-state logic, Moore outputs) and a datapath that obeys INIT and STEP. Both versions were checked by simulation for every input 0–255.',
        variants: [
          { lang: 'vhdl', code: VHDL, mark: [43, 44, 45, 48] },
          { lang: 'verilog', code: VERILOG, mark: [23, 24, 25, 28] },
        ],
      },
      { type: 'text', md: '## Microprogrammed control' },
      {
        type: 'text',
        md:
          'Look again at the four-state controller. Each state produces a fixed set of control outputs and then picks the next state, perhaps depending on one status signal. That is a small table — and a table can be stored in a memory.\n\n' +
          'In [[Microprogrammed control|microprogrammed control]] the controller is a [[Control memory|control memory]] (usually a ROM) addressed by a [[Control address register|control address register]] (CAR), which plays the part of the state register. Each word of the memory is a [[Microinstruction|microinstruction]] with fields:\n\n' +
          '* a **control field**: the control signals for this cycle, sent straight to the datapath;\n' +
          '* a **condition field**: which status signal (if any) decides the next step;\n' +
          '* one or more **address fields**: where to go next.\n\n' +
          'Next-address logic — the [[Microprogram sequencer|microprogram sequencer]] — combines the condition field, the selected status signal and the address fields into the next value of CAR. The sequence of microinstructions is the **microprogram**.',
      },
      {
        type: 'figure',
        svg: sequencerSvg(),
        caption: 'A microprogrammed controller with two-address microinstructions. CAR selects a word. Its control field goes to the datapath; COND picks one of the conditions 0, Start, GE or 1; that condition chooses address field A1 (condition true) or A0 (false) as the next CAR.',
      },
      {
        type: 'text',
        md: 'For the square-root processor, give each microinstruction the address of its ASM state. With the **two-address** format the microprogram has four 9-bit words:',
      },
      {
        type: 'table',
        caption: 'Two-address microprogram. COND: 00 = 0 (always A0), 01 = Start, 10 = GE, 11 = 1 (always A1). Next address = condition ? A1 : A0.',
        head: ['Address', 'READY', 'INIT', 'STEP', 'COND', 'A1', 'A0'],
        rows: [0, 1, 2, 3].map((k) => wordRow(two, k)),
      },
      {
        type: 'text',
        md:
          'Reading the TEST word (address 10): no control outputs, COND = 10 tests GE, A1 = 11 (STEP) if GE = 1, A0 = 00 (WAIT) otherwise. The STEP word drives STEP and always goes back to 10.\n\n' +
          'Many microinstructions simply go to the next address, so a cheaper format keeps one address field and uses an incrementer: **increment-or-branch**. If the condition is true, CAR loads the address field; otherwise CAR becomes CAR + 1. With the states numbered in the order of the chart, the words shrink to 7 bits. The condition codes are chosen so that the usual case is the increment:',
      },
      {
        type: 'table',
        caption: 'Increment-or-branch microprogram. COND: 00 = never, 01 = not Start, 10 = not GE, 11 = always. Next address = condition ? ADDR : CAR + 1.',
        head: ['Address', 'READY', 'INIT', 'STEP', 'COND', 'ADDR'],
        rows: [0, 1, 2, 3].map((k) => wordRow(inc, k)),
      },
      {
        type: 'formula',
        tex: R`\text{control memory size} = 2^{a} \times w \text{ bits}`,
        caption: 'Size of the control memory',
        where: [['a', 'width of CAR in bits (2 here: 4 microinstructions)'], ['w', 'width of a microinstruction (9 or 7 bits here)']],
      },
      {
        type: 'sim',
        id: 'microprogram-sequencer',
        params: { format: 'two', nin: 30 },
        caption: 'The same processor with a microprogrammed controller. Watch CAR select a row, COND pick a condition and the next-address multiplexer choose. The panel checks every step against the hardwired equations. Switch formats, and click bits of the control memory to see what a wrong microprogram does (*Restore* fixes it).',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A microprogrammed controller has a 10-bit CAR and microinstructions with a 48-bit control field, a 3-bit condition field and one 10-bit address field (increment-or-branch). How many bits does its control memory hold?',
          answer: 62464,
          tolerance: 0,
          calc: '2^10*(48+3+10)',
          explain: 'Width $w = 48 + 3 + 10 = 61$ bits; $2^{10} = 1024$ words. $1024 \\times 61 = 62\\,464$ bits.',
        },
      },
      {
        type: 'text',
        md:
          'Two details are worth noticing. First, a microinstruction’s control field is fixed, so microprogrammed outputs behave like Moore outputs: the two-state chart with its conditional outputs cannot be stored word for word — a conditional output costs an extra microinstruction and a branch. Second, how the control field is coded is a design choice. A **horizontal** microinstruction has one bit per control signal: wide words, but any combination of signals in one cycle. A **vertical** microinstruction packs signals that are never active together into short coded fields, decoded by [[Decoder|decoders]] after the memory: narrower words, more decoding, fewer combinations. Our datapath control word with its 2-bit register numbers and 4-bit FN is already partly vertical.',
      },
      { type: 'text', md: '## Hardwired or microprogrammed?' },
      {
        type: 'compare',
        items: [
          {
            title: 'Hardwired control',
            md: '* A state machine of gates and flip-flops\n* Fastest: no memory access in the control path\n* Compact for small controllers\n* Changing the behaviour means redesigning the logic\n* Used in dedicated processors, simple controllers and most RISC processors',
          },
          {
            title: 'Microprogrammed control',
            md: '* A memory of microinstructions and a sequencer\n* Regular structure: the design effort goes into the microprogram\n* Easy to change or extend — edit the memory\n* Slower: every cycle includes a control-memory read\n* Used for complex instruction sets, and where behaviour may need fixing later',
          },
        ],
      },
      {
        type: 'text',
        md:
          'Microprogramming made one of the most influential ideas in computing possible. When IBM launched the System/360 family in 1964, small and large models had very different hardware but ran the same programs: most models were microprogrammed, so each one’s microprogram translated the common instruction set into the register transfers of its own datapath. Today’s x86 processors decode most instructions with hardwired logic into internal micro-operations, but keep a microcode ROM for the complicated ones — and that microcode can be updated in the field to correct errors after the chip has shipped. Simple RISC cores, and controllers such as our square-root processor, stay hardwired.',
      },
      {
        type: 'keypoints',
        title: 'Key points',
        items: [
          'A digital system splits into a datapath (storage and operations) and a controller that sends control signals and reads status signals.',
          'A hardwired controller is a state machine designed from an ASM chart: state codes, next-state equations, output equations.',
          'A dedicated processor implements one algorithm: here ⌊√N⌋ by subtracting 1, 3, 5, … with registers N, D, R, two transfers (INIT, STEP) and the status signal GE = N ≥ D, the carry of the subtractor.',
          'Decisions see the register values before the edge, so the four-state chart needs a TEST state (2R + 3 cycles); conditional outputs merge decision and transfer (R + 2 cycles).',
          'A microprogrammed controller stores one microinstruction per step in a control memory addressed by CAR: control field, condition field, address field(s); the sequencer forms the next address.',
          'Two-address microinstructions choose between two addresses; increment-or-branch uses CAR + 1 and one address field, for narrower words.',
          'Hardwired control is faster and smaller for simple tasks; microprogrammed control is regular and easy to change.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'In the datapath/controller split, which of these is a **status** signal?',
        choices: ['The carry out of a subtractor that compares two registers', 'The load enable of a register', 'The select input of the ALU’s output multiplexer', 'The function select FN'],
        answer: 0,
        explain: 'Status signals go from the datapath to the controller and report facts about the data — flags, comparisons. Load enables, selects and FN are control signals going the other way.',
      },
      {
        type: 'mcq',
        q: 'Why does the four-state square-root controller need a separate TEST state between STEP and the next STEP?',
        choices: ['A decision in the STEP block would see N and D from before the step', 'The subtractor needs two cycles', 'The controller can only have Moore outputs', 'R must be read before it is incremented'],
        answer: 0,
        explain: 'All transfers of a block happen at the edge that ends it, so a decision box inside the STEP block would test GE for the old N and D. Testing in a separate state uses the updated values — or the transfers can be moved into conditional outputs, as in the two-state chart.',
      },
      {
        type: 'numeric',
        q: 'How many clock cycles does the **two-state** square-root processor take for $N_{in} = 200$?',
        answer: 16,
        tolerance: 0,
        calc: [{ expr: 'sqrt(200)', label: 'R = √200, rounded down', round: 'down' }, { expr: '14+2', label: 'R + 2 cycles' }],
        explain: '$\\lfloor\\sqrt{200}\\rfloor = 14$ (14² = 196, 15² = 225), so $R + 2 = 16$ cycles. The four-state version needs $2 \\times 14 + 3 = 31$.',
      },
      {
        type: 'tf',
        q: 'In the square-root processor, the status signal GE can be taken from the carry out of the subtractor that computes N − D.',
        answer: true,
        explain: 'The subtractor computes $N + \\overline{D} + 1$; its carry out is 1 exactly when no borrow occurs, i.e. when $N \\ge D$ as unsigned numbers.',
      },
      {
        type: 'mcq',
        q: 'Our four-state controller is in TEST ($Q_1Q_0 = 10$) and GE = 0. Using $Q_1^{+} = Q_0 + Q_1 \\cdot GE$ and $Q_0^{+} = \\overline{Q_0}(\\overline{Q_1} \\cdot Start + Q_1 \\cdot GE)$, what is the next state?',
        choices: ['00 (WAIT)', '11 (STEP)', '10 (TEST)', '01 (INIT)'],
        answer: 0,
        explain: '$Q_1^{+} = 0 + 1 \\cdot 0 = 0$ and $Q_0^{+} = 1 \\cdot (0 \\cdot Start + 1 \\cdot 0) = 0$: state 00, WAIT. The odd number no longer fits, so the result is ready.',
      },
      {
        type: 'match',
        q: 'Match each part of a microprogrammed controller with its job.',
        pairs: [
          ['Control address register', 'Holds the address of the current microinstruction'],
          ['Control memory', 'Stores one microinstruction per step'],
          ['Condition field', 'Chooses which status signal decides the next address'],
          ['Sequencer', 'Forms the next address from the address fields and the condition'],
        ],
        explain: 'CAR plays the part of the state register, the control memory replaces the next-state and output logic, and the sequencer is the small piece of logic that turns condition and address fields into the next CAR.',
      },
      {
        type: 'multi',
        q: 'Which are advantages of **microprogrammed** control over hardwired control?',
        choices: ['The behaviour can be changed by changing the memory contents', 'Its regular structure makes complex controllers easier to design', 'It is faster, because no memory has to be read', 'Conditional (Mealy-type) outputs come for free'],
        answer: [0, 1],
        explain: 'Changeability and regularity are the strengths. Reading the control memory every cycle makes it slower, and because each word’s control field is fixed, a conditional output needs an extra microinstruction.',
      },
      {
        type: 'mcq',
        q: 'An increment-or-branch microinstruction at address 0110 has its condition false. What is the next address?',
        choices: ['0111', 'The address field', '0000', '0110'],
        answer: 0,
        explain: 'Condition false means no branch: CAR ← CAR + 1 = 0111. Only a true condition loads the address field.',
      },
      { type: 'gen', exercise: 'sqrt-processor-cycles' },
      { type: 'gen', exercise: 'microprogram-size' },
    ],
  });
})();
