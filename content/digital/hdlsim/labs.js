/* Digital → HDL & FPGA design — guided labs on the HDL simulator (hdl-sim):
 *   testbench-lab        build a testbench for a counter piece by piece
 *   waveform-debug-lab   find and fix a bug with the waveform viewer and the console
 *   self-checking-lab    exhaustive, directed and random tests against an injected fault
 * Every code listing exists in VHDL and in Verilog; "Do it for me" sets both, so the checks work in
 * whichever language the learner picked. All code here was written for this course. */
(function () {
  'use strict';
  const H = EL.hdl;

  /* ------------------------------------------------------------ helpers for checks */
  const fresh = (s) => !!(s && s.ran && s.ok && !s.stale);
  const rising = (s, name) => s.changes(name).filter((c) => c.n === 1).map((c) => c.t);
  /** Clock period from the first two rising edges, NaN if the clock does not run. */
  function period(s, name) {
    const r = rising(s, name || 'clk');
    return r.length >= 2 ? r[1] - r[0] : NaN;
  }
  /** Rising clock edges at which rst was 1 (just before the edge). */
  function edgesInReset(s) {
    return rising(s, 'clk').filter((t) => s.num('rst', t - 0.001) === 1).length;
  }
  /** Time at which count first goes from 15 to 0. */
  function wrapTime(s) {
    const c = s.changes('count');
    for (let i = 1; i < c.length; i++) if (c[i - 1].n === 15 && c[i].n === 0) return c[i].t;
    return NaN;
  }
  /** The largest numeric value a signal takes in the run. */
  const maxOf = (s, name) => s.changes(name).reduce((m, c) => (isFinite(c.n) ? Math.max(m, c.n) : m), -1);
  /** The number captured by re in the first console line that matches, e.g. numberIn(s, /(\d+) vectors tested/). */
  function numberIn(s, re) {
    for (const m of s.messageText) {
      const k = re.exec(m);
      if (k) return Number(k[1]);
    }
    return NaN;
  }
  const both = (vhdl, verilog) => ({ vhdl, verilog });

  /* ================================================================ lab 1: build a testbench */
  const TB_HEAD_V = `-- Testbench for the 4-bit counter, built step by step
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity counter4_tb is
end entity counter4_tb;

`;
  const TB_HEAD_L = `// Testbench for the 4-bit counter, built step by step
\`timescale 1ns/1ps
module counter4_tb;
`;
  const DUT_V = `  dut: entity work.counter4
    port map (clk => clk, rst => rst, en => en, count => count);
`;
  const DUT_L = `  counter4 dut (.clk(clk), .rst(rst), .en(en), .count(count));
`;
  const CHECK_V = `
  -- checker: its own model of the count, compared on every falling edge
  checker: process (clk)
    variable expected : integer := 0;
  begin
    if rising_edge(clk) then
      if rst = '1' then
        expected := 0;
      elsif en = '1' then
        expected := (expected + 1) mod 16;
      end if;
    elsif falling_edge(clk) then
      assert to_integer(unsigned(count)) = expected
        report "FAIL: count is "
          & integer'image(to_integer(unsigned(count)))
          & ", expected " & integer'image(expected)
        severity error;
    end if;
  end process;
`;
  const CHECK_L = `
  // checker: its own model of the count, compared on every falling edge
  integer expected = 0;
  always @(posedge clk)
    if (rst)
      expected = 0;
    else if (en)
      expected = (expected + 1) % 16;

  always @(negedge clk)
    if (count !== expected)
      $display("FAIL: count is %0d, expected %0d", count, expected);
`;
  // stimulus variants: reset only / reset then count / with a hold phase
  const STIM_V = {
    reset: `
  stimulus: process
  begin
    rst <= '1'; en <= '0';
    wait for 20 ns;            -- two rising edges in reset
    rst <= '0';
    wait;                      -- nothing more to do
  end process;
`,
    count: `
  stimulus: process
  begin
    rst <= '1'; en <= '0';
    wait for 20 ns;            -- two rising edges in reset
    rst <= '0'; en <= '1';     -- now count
    wait;
  end process;
`,
    hold: `
  stimulus: process
  begin
    rst <= '1'; en <= '0';
    wait for 20 ns;            -- two rising edges in reset
    rst <= '0'; en <= '1';     -- count for 12 cycles
    wait for 120 ns;
    en <= '0';                 -- hold for 3 cycles
    wait for 30 ns;
    en <= '1';                 -- and count again
    wait;
  end process;
`,
  };
  const STIM_L = {
    reset: `
  initial begin
    rst = 1; en = 0;
    #20;                       // two rising edges in reset
    rst = 0;
  end
`,
    count: `
  initial begin
    rst = 1; en = 0;
    #20;                       // two rising edges in reset
    rst = 0; en = 1;           // now count
  end
`,
    hold: `
  initial begin
    rst = 1; en = 0;
    #20;                       // two rising edges in reset
    rst = 0; en = 1;           // count for 12 cycles
    #120 en = 0;               // hold for 3 cycles
    #30  en = 1;               // and count again
  end
`,
  };
  /** Assemble the lab-1 testbench at a given stage, in VHDL. */
  function tbV(o) {
    let t = TB_HEAD_V + 'architecture sim of counter4_tb is\n';
    t += o.clock ? "  signal clk          : std_logic := '0';\n  signal rst, en      : std_logic;\n" : '  signal clk, rst, en : std_logic;\n';
    t += '  signal count        : std_logic_vector(3 downto 0);\nbegin\n' + DUT_V;
    t += o.clock ? '\n  -- clock generator: 10 ns period\n  clk <= not clk after 5 ns;\n' : '\n  -- the clock generator goes here\n';
    t += o.stim ? STIM_V[o.stim] : '\n  -- the stimulus process goes here\n';
    if (o.check) t += CHECK_V;
    return t + 'end architecture sim;\n';
  }
  /** The same testbench in Verilog. */
  function tbL(o) {
    let t = TB_HEAD_L;
    t += o.clock ? '  reg        clk = 0;\n  reg        rst, en;\n' : '  reg        clk, rst, en;\n';
    t += '  wire [3:0] count;\n\n' + DUT_L;
    t += o.clock ? '\n  // clock generator: 10 ns period\n  always #5 clk = ~clk;\n' : '\n  // the clock generator goes here\n';
    t += o.stim ? STIM_L[o.stim] : '\n  // the stimulus goes here\n';
    if (o.check) t += CHECK_L;
    return t + 'endmodule\n';
  }
  const tb1 = (o) => both(tbV(o), tbL(o));
  const CNT = H.example('counter4');
  const CNT_NOEN = both(
    CNT.vhdl.design.replace("elsif en = '1' then", 'else                  -- bug: en is ignored'),
    CNT.verilog.design.replace('else if (en)', 'else          // bug: en is ignored')
  );

  EL.lab({
    id: 'testbench-lab',
    subcategory: 'hdl-fpga',
    lesson: 'testbenches',
    title: 'Build a testbench for a counter',
    level: 'intermediate',
    minutes: 35,
    intro:
      'A finished 4-bit counter is waiting in the **Design** tab; the **Testbench** tab holds only an empty testbench that instantiates it. You will add the pieces one at a time — clock generator, reset, enable, a longer run, a checker — and run after each one to see what it changes. Use VHDL or Verilog, whichever you prefer: type the changes yourself, or press *Do it for me* to load them.',
    objectives: [
      'See why undriven signals stay U or X in simulation',
      'Write a clock generator and a reset and enable sequence',
      'Read times and values from the waveform with the cursor',
      'Add a checker and prove it works by breaking the design',
      'Learn why stimulus that never exercises a feature cannot find its bugs',
    ],
    equipment: ['HDL simulator (counter example, with an empty testbench)'],
    sim: { id: 'hdl-sim', params: { example: 'counter4', lang: 'vhdl', tb: tb1({}), time: 200, autorun: false, panels: ['editor', 'wave', 'console'] } },
    steps: [
      {
        title: 'Run the empty testbench',
        md: 'Look at the **Testbench** tab: it declares a signal for every port and instantiates the counter (the device under test), but drives nothing. Press **Run** and look at the waveform.',
        check: (s) => fresh(s) && isNaN(s.num('clk', 100)) && isNaN(s.num('count', 100)),
        apply: { tb: tb1({}), time: 200, run: true },
        question: {
          type: 'mcq',
          q: 'Why are clk and count unknown (U in VHDL, x in Verilog) for the whole run?',
          choices: [
            'Nothing ever assigns clk, rst or en, so they keep their start value “unknown”, and the counter never sees a clock edge',
            'The counter is broken',
            'The simulator needs a longer run time',
            'Waveforms always start unknown and settle after 100 ns',
          ],
          answer: 0,
          explain: 'A testbench must create every input. An undriven std_logic stays U (a Verilog reg stays x), and a register that never receives a clock edge never leaves its start value either.',
        },
      },
      {
        title: 'Add a clock generator',
        md: 'Give clk a start value and make it toggle every 5 ns:\n\n- VHDL: declare `signal clk : std_logic := \'0\';` and add `clk <= not clk after 5 ns;`\n- Verilog: declare `reg clk = 0;` and add `always #5 clk = ~clk;`\n\nRun again. Then measure the clock period with the cursor: click on two rising edges in a row and read their times.',
        check: (s) => fresh(s) && isFinite(period(s, 'clk')),
        apply: { tb: tb1({ clock: true }), run: true },
        record: [
          { key: 'T', label: 'Clock period', unit: 'ns', expect: (s) => period(s, 'clk'), tolerance: 0.02 },
          { key: 'f', label: 'Clock frequency', unit: 'MHz', expect: (s, d) => 1000 / d.T, tolerance: 0.03 },
        ],
        question: {
          type: 'tf',
          q: 'Without the start value \'0\', the clock generator would never start: not U is U, and ~x is x.',
          answer: true,
          explain: 'Inverting an unknown gives an unknown, so the signal would stay at U forever. Every clock in a testbench needs a known start value.',
        },
      },
      {
        title: 'Hold the counter in reset',
        md: 'The clock runs, but count is still unknown: rst and en are never driven. Add a stimulus process (VHDL) or `initial` block (Verilog) that sets **rst = 1, en = 0**, waits 20 ns and then releases the reset. Run and count the rising clock edges that happen while rst = 1.',
        check: (s) => fresh(s) && s.num('count', 30) === 0 && s.num('rst', 30) === 0 && edgesInReset(s) >= 1,
        apply: { tb: tb1({ clock: true, stim: 'reset' }), run: true },
        record: [{ key: 'nReset', label: 'Rising edges while rst = 1', unit: '', expect: (s) => edgesInReset(s), tolerance: 0, tolAbs: 0.01 }],
        question: {
          type: 'mcq',
          q: 'After the reset, count sits at 0 for the rest of the run. Why?',
          choices: ['en is 0, so the counter holds its value', 'The reset is still active', 'The clock stopped', 'The counter needs a second reset'],
          answer: 0,
          explain: 'The reset set count to 0; with en = 0 every clock edge keeps it there. The counter only counts while en = 1.',
        },
      },
      {
        title: 'Let it count',
        md: 'In the stimulus, set **en = 1** at the moment you release the reset. Run, place the cursor at **100 ns** (click the time axis, or use the arrow keys) and read count.',
        check: (s) => fresh(s) && s.num('count', 30) >= 0 && maxOf(s, 'count') >= 3,
        apply: { tb: tb1({ clock: true, stim: 'count' }), run: true },
        record: [{ key: 'c100', label: 'count at 100 ns', unit: '', expect: (s) => s.num('count', 100), tolerance: 0, tolAbs: 0.01 }],
      },
      {
        title: 'A longer run: does it wrap?',
        md: 'Set the run time (the box next to **Run**) to **300 ns** and run again. A 4-bit counter must go from 15 back to 0. Find the moment it wraps and record its time.',
        check: (s) => fresh(s) && s.time >= 250 && isFinite(wrapTime(s)),
        apply: { time: 300, run: true },
        record: [{ key: 'tWrap', label: 'Time at which count goes from 15 to 0', unit: 'ns', expect: (s) => wrapTime(s), tolerance: 0.01, tolAbs: 1 }],
        question: {
          type: 'numeric',
          q: 'Reset ends at 20 ns and the clock period is 10 ns. How many rising edges does the counter need to get from 0 back to 0?',
          answer: 16,
          tolerance: 0,
          explain: 'A 4-bit counter has 16 states, so it takes 16 increments to come back around to 0.',
        },
      },
      {
        title: 'Make it self-checking',
        md: 'Reading waveforms by eye does not scale. Add a **checker** that keeps its own model of the count (`expected`): reset it with rst, add 1 when en = 1 on each rising edge, and compare it with count on each **falling** edge, half a period later, when count has settled. Print a line starting with **FAIL** on a mismatch. Run: the console should report no failures.',
        check: (s) => fresh(s) && /expected/i.test(s.tb) && s.failures === 0 && isFinite(wrapTime(s)),
        apply: { tb: tb1({ clock: true, stim: 'count', check: true }), time: 300, run: true },
        question: {
          type: 'mcq',
          q: 'Why does the checker compare on the falling edge rather than the rising edge?',
          choices: [
            'At the rising edge the counter is just changing; half a period later its output is stable',
            'Falling edges are faster to simulate',
            'The counter only works on falling edges',
            'VHDL cannot read a signal at a rising edge',
          ],
          answer: 0,
          explain: 'Sampling away from the active edge avoids racing the design’s own update. In a real circuit the output also needs its clock-to-output delay to settle.',
        },
      },
      {
        title: 'Break the design on purpose',
        md: 'A checker that has never failed proves nothing. In the **Design** tab, make the counter ignore its enable: change `elsif en = \'1\' then` to `else` (VHDL) or `else if (en)` to `else` (Verilog). Run. How many failures does the checker report?',
        check: (s) => fresh(s) && s.designEdited && s.failures === 0 && /expected/i.test(s.tb),
        apply: { code: CNT_NOEN, run: true },
        record: [{ key: 'f1', label: 'Failures reported with the broken design', unit: '', expect: (s) => s.failures, tolerance: 0, tolAbs: 0.01 }],
        question: {
          type: 'mcq',
          q: 'The design is now wrong, yet the checker is happy. Why?',
          choices: [
            'The stimulus never sets en = 0 outside the reset, so the broken feature is never exercised',
            'The checker is wrong',
            'The bug only shows in hardware, never in simulation',
            'The run is too short to show any counting',
          ],
          answer: 0,
          explain: 'A checker can only catch a bug that the stimulus provokes. With en = 1 all the time, a counter that ignores en behaves exactly like a correct one.',
        },
      },
      {
        title: 'Exercise the enable',
        md: 'Extend the stimulus: after 120 ns of counting set **en = 0** for 30 ns, then set it back to 1. Run again with the broken design and record the number of failures.',
        check: (s) => fresh(s) && s.designEdited && s.failures > 0,
        apply: { code: CNT_NOEN, tb: tb1({ clock: true, stim: 'hold', check: true }), time: 300, run: true },
        record: [
          { key: 'f2', label: 'Failures reported once en is exercised', unit: '', expect: (s) => s.failures, tolerance: 0, tolAbs: 0.01 },
          { key: 'tf2', label: 'Time of the first failure', unit: 'ns', expect: (s) => s.failTimes[0], tolerance: 0.01, tolAbs: 1 },
        ],
      },
      {
        title: 'Repair the design',
        md: 'Put the enable back in the **Design** tab (undo your change, or press *Do it for me*) and run once more. The extended testbench must now pass with no failures — and it tests more than the one you started with.',
        check: (s) => fresh(s) && !s.designEdited && s.failures === 0 && /expected/i.test(s.tb) && s.changes('en').length >= 3,
        apply: { code: both(CNT.vhdl.design, CNT.verilog.design), tb: tb1({ clock: true, stim: 'hold', check: true }), time: 300, run: true },
        question: {
          type: 'multi',
          q: 'Which parts does a complete testbench for a clocked design need? (Select all that apply.)',
          choices: ['A clock generator with a known start value', 'A reset sequence', 'Stimulus that exercises every feature (here: en = 0 as well as en = 1)', 'A checker that reports mismatches', 'Ports, so it can be wired into the FPGA'],
          answer: [0, 1, 2, 3],
          explain: 'A testbench has no ports — it is the top of the simulation. It creates the clock, resets the design, drives every feature and checks the outputs.',
        },
      },
    ],
    conclusion:
      'You built a complete testbench: a clock generator with a known start value, a reset, stimulus that exercises every feature, and a self-checking checker that you proved by breaking the design. The order matters as much as the parts — a checker can only find bugs that the stimulus provokes. Next, try the **Debugging with the waveform viewer** lab.',
  });

  /* ================================================================ lab 2: debug with waveforms */
  const BUG = H.example('buggy');
  const BUG_FIXED = both(
    BUG.vhdl.design.replace('elsif cnt = 10 then  -- last digit: start again', 'elsif cnt = 9 then   -- last digit: start again'),
    BUG.verilog.design.replace("else if (digit == 4'd10)  // last digit: start again", "else if (digit == 4'd9)   // last digit: start again")
  );
  const BUG_NORESET = both(
    BUG.vhdl.tb.replace("signal rst     : std_logic := '1';", "signal rst     : std_logic := '0';  -- reset forgotten"),
    BUG.verilog.tb.replace('reg        clk = 0, rst = 1;', 'reg        clk = 0, rst = 0;  // reset forgotten')
  );
  // the first failure and the edge before it (the same in both languages; checked in the lab tests)
  const T_FAIL = 120, T_TEN = 115;

  EL.lab({
    id: 'waveform-debug-lab',
    subcategory: 'hdl-fpga',
    lesson: 'testbenches',
    title: 'Debugging with the waveform viewer',
    level: 'intermediate',
    minutes: 30,
    intro:
      'A decade counter (one digit of a clock display) should count 0 to 9 and start again. Its self-checking testbench says it does not. Use the tools a designer uses every day — the console, the cursor, groups, radix and zoom — to find the exact line that is wrong, fix it, and then see what a forgotten reset looks like.',
    objectives: [
      'Jump from a failure message to the moment it happened',
      'Read values with the cursor and step back to the cause',
      'Look at signals inside the device under test and change their radix',
      'Fix a bug and confirm the fix with the same testbench',
      'Recognize the U / X pattern of a missing reset',
    ],
    equipment: ['HDL simulator (decade counter example)'],
    sim: { id: 'hdl-sim', params: { example: 'buggy', lang: 'vhdl', autorun: false, panels: ['editor', 'wave', 'console'] } },
    steps: [
      {
        title: 'Run the testbench',
        md: 'The bench has the **Buggy decade counter** example loaded. Press **Run**. The console at the bottom lists the testbench’s messages; count the lines that start with FAIL.',
        check: (s) => fresh(s) && s.example === 'buggy' && !s.designEdited && s.failures > 0,
        apply: { example: 'buggy', reset: true, run: true },
        record: [{ key: 'nFail', label: 'Failures reported', unit: '', expect: (s) => s.failures, tolerance: 0, tolAbs: 0.01 }],
      },
      {
        title: 'Jump to the first failure',
        md: 'Click the **first FAIL message** in the console. The waveform cursor jumps to the time it was printed. Record that time.',
        check: (s) => fresh(s) && s.cursor != null && Math.abs(s.cursor - s.failTimes[0]) < 0.5,
        apply: { cursor: T_FAIL },
        record: [{ key: 'tFail', label: 'Time of the first failure', unit: 'ns', expect: (s) => s.failTimes[0], tolerance: 0.01, tolAbs: 1 }],
      },
      {
        title: 'Read the value at the cursor',
        md: 'The names column shows every signal’s value at the cursor. Record the value of **digit** there.',
        check: (s) => fresh(s) && s.cursor != null,
        apply: { cursor: T_FAIL },
        record: [{ key: 'dFail', label: 'digit at the first failure', unit: '', expect: (s) => s.num('digit', s.cursor), tolerance: 0, tolAbs: 0.01 }],
        question: {
          type: 'mcq',
          q: 'Why is this value a failure?',
          choices: ['A decimal digit must lie between 0 and 9', 'digit should be negative here', 'The value should still be unknown', 'digit must always equal the time in ns'],
          answer: 0,
          explain: 'The counter drives one digit of a display, so its value must never exceed 9: after 9 it should go back to 0.',
        },
      },
      {
        title: 'Step back to the cause',
        md: 'The checker samples on the falling edge, so the wrong value appeared a little earlier. Move the cursor **left** to the rising clock edge where digit changed to its wrong value (click there, or press the left arrow key — the cursor snaps to changes). Record the time.',
        check: (s) => fresh(s) && s.cursor != null && s.num('digit', s.cursor) === 10 && s.num('digit', s.cursor - 0.01) === 9,
        apply: { cursor: T_TEN },
        record: [{ key: 'tTen', label: 'Time at which digit becomes 10', unit: 'ns', expect: (s) => (s.changes('digit').find((c) => c.n === 10) || {}).t, tolerance: 0.01, tolAbs: 1 }],
        question: {
          type: 'numeric',
          q: 'What value did digit have just before this edge?',
          answer: 9,
          tolerance: 0,
          explain: 'The counter went 8, 9 and then 10 instead of 0: it starts again one value too late.',
        },
      },
      {
        title: 'Look inside the device under test',
        md: 'Signals inside the counter are grouped under **dut**. Click the **dut** row in the names column to open the group. (In VHDL you will also see the internal unsigned signal cnt.)',
        check: (s) => fresh(s) && s.open.indexOf('dut') >= 0,
        apply: { open: ['dut'] },
        question: {
          type: 'tf',
          q: 'The ports seen inside the DUT (dut.digit) carry the same values as the testbench signals they are wired to (digit).',
          answer: true,
          explain: 'A port map or port connection joins them into one net; the waveform shows the same value under both names.',
        },
      },
      {
        title: 'Change the radix',
        md: 'Click the name **digit** and choose **Binary** from the radix menu. Bus values are now drawn as bit patterns.',
        check: (s) => fresh(s) && s.radix.digit === 'bin',
        apply: { radix: { digit: 'bin' }, cursor: T_FAIL },
        question: {
          type: 'mcq',
          q: 'Which bit pattern does digit show at the first failure?',
          choices: ['1010', '1001', '0110', '1111'],
          answer: 0,
          explain: '10 = 8 + 2 = 1010 in binary. A 4-bit signal can hold up to 15, so 10 is a legal bit pattern but not a legal decimal digit.',
        },
      },
      {
        title: 'Zoom in on the problem',
        md: 'Zoom in around the failure so that only a few clock periods are visible: Ctrl + mouse wheel, pinch on a touch screen, or the **+** key. Drag to pan.',
        check: (s) => fresh(s) && Array.isArray(s.zoom) && s.zoom[1] - s.zoom[0] <= 80,
        apply: { zoom: [90, 150] },
      },
      {
        title: 'Find the wrong line',
        md: 'Open the **Design** tab and read the process / always block. Which comparison decides when the counter starts again?',
        question: {
          type: 'mcq',
          q: 'What is the bug?',
          choices: [
            'It compares with 10, so 10 is still produced before the counter goes back to 0; it must compare with 9',
            'The reset is active-low',
            'The counter should count down',
            'The clock is too fast',
          ],
          answer: 0,
          explain: 'The branch that restarts the count runs when the count *already is* the compared value, so the compared value must be the last legal one: 9.',
        },
      },
      {
        title: 'Fix it',
        md: 'Change **10** to **9** in that comparison and run again. The same testbench must now report no failures. Record the largest value digit reaches.',
        check: (s) => fresh(s) && s.designEdited && s.failures === 0 && maxOf(s, 'digit') === 9,
        apply: { code: BUG_FIXED, run: true },
        record: [{ key: 'dMax', label: 'Largest value of digit', unit: '', expect: (s) => maxOf(s, 'digit'), tolerance: 0, tolAbs: 0.01 }],
      },
      {
        title: 'Forget the reset',
        md: 'Now see a different, very common bug. In the **Testbench** tab give rst the start value **0** instead of 1, so the counter is never reset. Run and look at digit.',
        check: (s) => fresh(s) && s.tbEdited && isNaN(s.num('digit', 100)),
        apply: { code: BUG_FIXED, tb: BUG_NORESET, run: true },
        question: {
          type: 'mcq',
          q: 'Why does digit stay unknown for the whole run, although the clock runs?',
          choices: [
            'Its next value is its old value + 1, and unknown + 1 is unknown: without a reset it never gets a known value',
            'The clock never reaches the counter',
            'The simulator ignores registers without a reset',
            'digit is an input and cannot change',
          ],
          answer: 0,
          explain: 'A register only gets a known value from a reset (or a load). Anything computed from an unknown stays unknown, so a missing reset shows up as U / X that never goes away — an easy pattern to spot in a waveform.',
        },
      },
      {
        title: 'Put the reset back',
        md: 'Restore the start value **1** for rst and run. Both bugs are gone: no failures and digit counts 0 to 9 again.',
        check: (s) => fresh(s) && s.designEdited && !s.tbEdited && s.failures === 0 && maxOf(s, 'digit') === 9,
        apply: { code: BUG_FIXED, tb: both(BUG.vhdl.tb, BUG.verilog.tb), run: true },
      },
    ],
    conclusion:
      'This is the everyday loop of HDL work: a failure message gives you a time; the cursor takes you there; you step back to the cause, look inside the design and fix it; and the same testbench confirms the fix. A run full of U or X usually means something was never driven or never reset.',
  });

  /* ================================================================ lab 3: directed, random, exhaustive */
  const ADD = H.example('adder4');
  const ADD_FAULT = both(
    ADD.vhdl.design.replace('c := (a(i) and b(i)) or (c and (a(i) xor b(i)));', 'c := a(i) and b(i);   -- fault: carry-in ignored'),
    ADD.verilog.design.replace('c = (a[i] & b[i]) | (c & (a[i] ^ b[i]));', 'c = a[i] & b[i];   // fault: carry-in ignored')
  );
  const ADD_HEAD_V = `-- Testbench for the 4-bit adder: VECTORS
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity adder4_tb is
end entity adder4_tb;

architecture sim of adder4_tb is
  signal a, b, sum : std_logic_vector(3 downto 0);
  signal cin, cout : std_logic;
begin
  dut: entity work.adder4
    port map (a => a, b => b, cin => cin,
              sum => sum, cout => cout);

  stimulus: process
    variable errors : integer := 0;
`;
  const vecV = (x, y) => `    a <= std_logic_vector(to_unsigned(${x}, 4));
    b <= std_logic_vector(to_unsigned(${y}, 4));
    cin <= '0';
    wait for 10 ns;
    if to_integer(unsigned(cout & sum)) /= ${x + y} then
      report "FAIL: ${x} + ${y} gave "
        & integer'image(to_integer(unsigned(cout & sum))) severity error;
      errors := errors + 1;
    end if;
`;
  const vecL = (x, y) => `    a = ${x}; b = ${y}; cin = 0;
    #10 if ({cout, sum} !== ${x + y}) begin
      $display("FAIL: ${x} + ${y} gave %0d", {cout, sum});
      errors = errors + 1;
    end
`;
  const tailV = (n) => `    report "${n} vectors tested, " & integer'image(errors) & " errors";
    wait;
  end process;
end architecture sim;
`;
  const ADD_HEAD_L = `// Testbench for the 4-bit adder: VECTORS
\`timescale 1ns/1ps
module adder4_tb;
  reg  [3:0] a, b;
  reg        cin;
  wire [3:0] sum;
  wire       cout;
  integer    errors = 0;

  adder4 dut (.a(a), .b(b), .cin(cin),
              .sum(sum), .cout(cout));

  initial begin
`;
  const tailL = (n) => `    $display("${n} vectors tested, %0d errors", errors);
    $finish;
  end
endmodule
`;
  function directed(pairs, what) {
    const v = ADD_HEAD_V.replace('VECTORS', what) + '  begin\n' + pairs.map(([x, y]) => vecV(x, y)).join('') + tailV(pairs.length);
    const l = ADD_HEAD_L.replace('VECTORS', what) + pairs.map(([x, y]) => vecL(x, y)).join('') + tailL(pairs.length);
    return both(v, l);
  }
  const DIRECTED = [[3, 4], [1, 1], [8, 8], [6, 9]];
  const TB_DIRECTED = directed(DIRECTED, 'four directed vectors');
  const TB_CORNER = directed(DIRECTED.concat([[15, 1]]), 'directed vectors plus a corner case');
  const TB_RANDOM = both(
    ADD_HEAD_V.replace('VECTORS', '30 random vectors from an LFSR') +
      `    variable lfsr : std_logic_vector(7 downto 0) := x"A5";  -- seed
    variable x, y : integer;
  begin
    for k in 1 to 30 loop
      -- 8-bit Fibonacci LFSR: a repeatable pseudo-random sequence
      lfsr := lfsr(6 downto 0) & (lfsr(7) xor lfsr(5) xor lfsr(4) xor lfsr(3));
      x := to_integer(unsigned(lfsr(7 downto 4)));
      y := to_integer(unsigned(lfsr(3 downto 0)));
      a <= lfsr(7 downto 4);
      b <= lfsr(3 downto 0);
      cin <= '0';
      wait for 10 ns;
      if to_integer(unsigned(cout & sum)) /= x + y then
        report "FAIL: " & integer'image(x) & " + " & integer'image(y)
          & " gave " & integer'image(to_integer(unsigned(cout & sum)))
          severity error;
        errors := errors + 1;
      end if;
    end loop;
` + tailV(30),
    ADD_HEAD_L.replace('VECTORS', '30 random vectors from $random').replace('  integer    errors = 0;', '  integer    errors = 0, k;\n  integer    seed = 165;     // change the seed for another sequence') +
      `    for (k = 0; k < 30; k = k + 1) begin
      a = $random(seed); b = $random(seed); cin = 0;
      #10 if ({cout, sum} !== a + b) begin
        $display("FAIL: %0d + %0d gave %0d", a, b, {cout, sum});
        errors = errors + 1;
      end
    end
` + tailL(30)
  );
  const vectors = (s) => numberIn(s, /(\d+) vectors tested/);
  const errorsIn = (s) => numberIn(s, /vectors tested, (\d+) errors/);

  EL.lab({
    id: 'self-checking-lab',
    subcategory: 'hdl-fpga',
    lesson: 'testbenches',
    title: 'Directed, random and exhaustive tests',
    level: 'intermediate',
    minutes: 30,
    intro:
      'A 4-bit adder is small enough to test with **every** input combination. Bigger designs are not, so engineers combine hand-picked (directed) vectors and random vectors. In this lab you plant a fault in the adder and see which kind of testbench finds it.',
    objectives: [
      'Run an exhaustive self-checking testbench and read its summary',
      'Inject a fault and count how many vectors expose it',
      'See a directed test miss the fault, and add the corner case that catches it',
      'Compare random testing with exhaustive testing',
    ],
    equipment: ['HDL simulator (4-bit adder example)'],
    sim: { id: 'hdl-sim', params: { example: 'adder4', lang: 'vhdl', autorun: false, panels: ['editor', 'wave', 'console'] } },
    steps: [
      {
        title: 'Run the exhaustive testbench',
        md: 'The **4-bit adder** example is loaded. Its testbench loops over every value of a, b and cin, waits 10 ns, compares {cout, sum} with the true sum and prints a summary. Press **Run** and read the summary line in the console.',
        check: (s) => fresh(s) && s.example === 'adder4' && !s.edited && s.failures === 0 && vectors(s) > 0,
        apply: { example: 'adder4', reset: true, run: true },
        record: [
          { key: 'nVec', label: 'Vectors tested', unit: '', expect: (s) => vectors(s), tolerance: 0, tolAbs: 0.01 },
          { key: 'tRun', label: 'Simulated time of the whole test', unit: 'ns', expect: (s) => s.simTime, tolerance: 0.01, tolAbs: 1 },
        ],
        question: {
          type: 'numeric',
          q: 'At the same 10 ns per vector, how long (in µs) would an exhaustive test of an **8-bit** adder with carry-in take? (2 × 8 + 1 = 17 input bits.)',
          answer: 1310.72,
          unit: 'µs',
          tolerance: 0.01,
          calc: { expr: '2^17*10e-9', label: '$2^{17}$ vectors × 10 ns' },
          explain: '2¹⁷ = 131,072 vectors × 10 ns = 1,310,720 ns = 1310.72 µs (about 1.3 ms) of simulated time — still fine. A 32-bit adder would need 2⁶⁵ vectors: impossible.',
        },
      },
      {
        title: 'Plant a fault',
        md: 'In the **Design** tab, break the carry chain: replace the carry line inside the loop by `c := a(i) and b(i);` (VHDL) or `c = a[i] & b[i];` (Verilog). Now a carry can be *generated* but never *passed on*. Run and read the summary.',
        check: (s) => fresh(s) && s.designEdited && !s.tbEdited && errorsIn(s) > 0,
        apply: { code: ADD_FAULT, tb: both(ADD.vhdl.tb, ADD.verilog.tb), run: true },
        record: [{ key: 'nErr', label: 'Errors in the exhaustive test of the faulty adder', unit: '', expect: (s) => errorsIn(s), tolerance: 0, tolAbs: 0.01 }],
        question: {
          type: 'tf',
          q: 'With this fault, 6 + 9 still gives the right answer.',
          answer: true,
          explain: '0110 + 1001: no column has two 1s, so no carry is ever generated or needed. Only sums where a carry must travel through a column with one 1 go wrong.',
        },
      },
      {
        title: 'A directed test',
        md: 'Replace the testbench by a short **directed** test with four hand-picked vectors: 3 + 4, 1 + 1, 8 + 8 and 6 + 9 (press *Do it for me* to load it). Keep the faulty design and run.',
        check: (s) => fresh(s) && s.designEdited && s.tbEdited && vectors(s) === 4,
        apply: { code: ADD_FAULT, tb: TB_DIRECTED, run: true },
        record: [{ key: 'nDir', label: 'Errors reported by the directed test', unit: '', expect: (s) => errorsIn(s), tolerance: 0, tolAbs: 0.01 }],
        question: {
          type: 'mcq',
          q: 'The four vectors look reasonable, yet the faulty adder passes. What is missing?',
          choices: [
            'A vector in which a carry has to ripple through a column holding a single 1, such as 15 + 1',
            'A vector with a = b',
            'A longer wait between vectors',
            'Nothing — the adder is correct',
          ],
          answer: 0,
          explain: 'None of the four sums needs a carry to propagate: 1 + 1 and 8 + 8 only generate one. Directed tests are only as good as the corner cases you think of.',
        },
      },
      {
        title: 'Add the corner case',
        md: 'Add the vector **15 + 1** (0b1111 + 0b0001: the carry must ripple through every column) to the directed test and run again.',
        check: (s) => fresh(s) && s.designEdited && vectors(s) >= 5 && errorsIn(s) > 0,
        apply: { code: ADD_FAULT, tb: TB_CORNER, run: true },
        record: [{ key: 'nCorner', label: 'Errors reported with the corner case added', unit: '', expect: (s) => errorsIn(s), tolerance: 0, tolAbs: 0.01 }],
      },
      {
        title: 'A random test',
        md: 'Load the **random** testbench (*Do it for me*): it applies 30 pseudo-random vectors from an LFSR (VHDL) or `$random` with a fixed seed (Verilog). The fixed seed makes every run produce the same sequence, so a failure can be reproduced. Run with the faulty design.',
        check: (s) => fresh(s) && s.designEdited && vectors(s) === 30 && errorsIn(s) > 0,
        apply: { code: ADD_FAULT, tb: TB_RANDOM, run: true },
        record: [{ key: 'nRand', label: 'Errors among the 30 random vectors', unit: '', expect: (s) => errorsIn(s), tolerance: 0, tolAbs: 0.01 }],
        question: {
          type: 'mcq',
          q: 'Why is a fixed seed important in a random testbench?',
          choices: [
            'The same seed gives the same sequence, so a failing run can be repeated while you debug',
            'Random numbers without a seed are slower',
            'It makes the test exhaustive',
            'Synthesis needs it',
          ],
          answer: 0,
          explain: 'Pseudo-random generators are deterministic: the seed picks the sequence. Change the seed to explore new vectors; keep it to reproduce a failure.',
        },
      },
      {
        title: 'Repair the adder',
        md: 'Restore the correct carry line in the **Design** tab (undo, or *Do it for me*) and run the random test again: it must report 0 errors.',
        check: (s) => fresh(s) && !s.designEdited && vectors(s) === 30 && errorsIn(s) === 0,
        apply: { code: both(ADD.vhdl.design, ADD.verilog.design), tb: TB_RANDOM, run: true },
        question: {
          type: 'tf',
          q: 'Thirty passing random vectors prove that the 4-bit adder is correct.',
          answer: false,
          explain: 'They cover 30 of the 512 combinations. Only the exhaustive test proves a combinational block correct; random tests raise confidence where exhaustive testing is too slow.',
        },
      },
      {
        title: 'Back to the exhaustive test',
        md: 'Restore the original testbench (undo your changes or *Do it for me*) and run it on the repaired design. Read the summary once more.',
        check: (s) => fresh(s) && !s.edited && errorsIn(s) === 0 && vectors(s) > 100,
        apply: { code: both(ADD.vhdl.design, ADD.verilog.design), tb: both(ADD.vhdl.tb, ADD.verilog.tb), run: true },
        record: [{ key: 'nEnd', label: 'Errors in the exhaustive test of the repaired adder', unit: '', expect: (s) => errorsIn(s), tolerance: 0, tolAbs: 0.01 }],
      },
      {
        title: 'Which test when?',
        md: 'Think about a 32-bit adder, a counter and a full processor.',
        question: {
          type: 'match',
          q: 'Match each kind of test with the situation it suits best.',
          pairs: [
            ['Exhaustive test', 'A small combinational block, up to about 20 inputs'],
            ['Directed test', 'Known corner cases: reset, overflow, wrap-around'],
            ['Random test', 'A large input space that cannot be covered fully'],
          ],
          explain: 'Real verification combines all three: exhaustive where it is affordable, directed tests for the corner cases you know, random tests for the ones you did not think of.',
        },
      },
    ],
    conclusion:
      'An exhaustive testbench proves a small combinational block correct; directed tests only find the bugs you thought of; random tests with a fixed seed reach cases you did not think of and stay reproducible. Self-checking — comparing every result with a reference and counting errors — is what lets all three run without anybody reading waveforms.',
  });
})();
