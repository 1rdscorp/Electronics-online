/* Digital → HDL & FPGA design — lesson: Simulation and testbenches (id testbenches).
 * Embeds the HDL simulator (hdl-sim) several times and the testbench-anatomy animation.
 * Figures: EL.hdlsimFigs (figs.js). The listings below were checked against GHDL and Icarus Verilog; figs.js holds
 * the complete testbenches around them that the figures run, so change a listing and its copy there together. */
(function () {
  'use strict';
  const R = String.raw;

  /* ------------------------------------------------------------------ figures
   * The drawings are EL.hdlsimFigs (figs.js). Most of them run the HDL simulator on an example or on a listing of
   * this lesson and draw what comes out, so they are built when the lesson is shown, not while the site loads:
   * `svg` is a getter. fig() makes a figure block, art() the drawing of a worked example. */
  const F = EL.hdlsimFigs;
  const art = (name, caption, narrow) => {
    const o = { caption };
    Object.defineProperty(o, 'svg', { enumerable: true, get: () => F[name]() });
    if (narrow) Object.defineProperty(o, 'svgNarrow', { enumerable: true, get: () => F[name](true) });
    return o;
  };
  const fig = (name, caption, narrow) => {
    const o = art(name, caption, narrow);
    o.type = 'figure';
    return o;
  };

  /* ------------------------------------------------------------------ code listings */
  const CLK_VHDL = `-- in the testbench architecture
signal clk   : std_logic := '0';  -- start known!
signal rst_n : std_logic := '0';  -- reset active

-- concurrent statements after begin:
clk   <= not clk after 5 ns;      -- 10 ns period
rst_n <= '1' after 22 ns;         -- release reset, away from a clock edge`;
  const CLK_VLOG = `\`timescale 1ns/1ps
// in the testbench module
reg clk   = 1'b0;     // start known!
reg rst_n = 1'b0;     // reset active

always #5 clk = ~clk;      // 10 ns period
initial #22 rst_n = 1'b1;  // release reset, away from a clock edge`;
  const CHECK_VHDL = `a <= "0010"; b <= "0100";
wait for 10 ns;                -- let it settle
assert sum = "0110"
  report "FAIL: 2 + 4 should give 6"
  severity error;
if sum /= "0110" then errors := errors + 1; end if;
-- ... more vectors ...
report "Done: " & integer'image(errors) & " errors";`;
  const CHECK_VLOG = `a = 4'd2; b = 4'd4;
#10;                           // let it settle
if (sum !== 4'd6) begin
  $display("FAIL at %0d ns: 2 + 4 gave %0d",
           $time, sum);
  errors = errors + 1;
end
// ... more vectors ...
$display("Done: %0d errors", errors);`;
  const RAND_VHDL = `-- a 16-bit LFSR: the same "random" order every run
variable lfsr : std_logic_vector(15 downto 0)
  := x"ACE1";                              -- the seed
...
lfsr := lfsr(14 downto 0)
        & (lfsr(15) xor lfsr(13) xor lfsr(12) xor lfsr(10));
a <= lfsr(3 downto 0);
b <= lfsr(7 downto 4);`;
  const RAND_VLOG = `integer seed = 1;       // the same order every run
...
repeat (200) begin
  {a, b} = $random(seed);  // keeps the low 8 bits
  #10;
  // ... compare with the expected sum ...
end`;

  EL.lesson({
    id: 'testbenches',
    subcategory: 'hdl-fpga',
    title: 'Simulation and testbenches',
    summary: 'Why designers simulate before they build, how a testbench wraps the design under test with a clock, a reset, stimulus and checks, how to read waveforms and timescales, how much testing is enough, what synthesis ignores, and how to hunt a bug in a waveform.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Explain what a simulator does with HDL code and why every design is simulated before it is built',
      'Write a testbench: instantiate the DUT, generate a clock and a reset, apply stimulus at safe moments and work with time units and the Verilog timescale',
      'Make a testbench check itself with expected values, assert / report or `$display`, and an error count',
      'Compare exhaustive, directed and random testing and estimate how long an exhaustive test takes',
      'Debug a design by reading waveforms, and tell simulation-only code from code that synthesizes',
    ],
    references: [
      { book: 'merrick', where: 'Chapter 5 (simulation, testbenches, self-checking testbenches, initial conditions); Chapters 6–8 use testbenches throughout' },
      { book: 'mano', where: 'Sections 6-4 (register transfers in VHDL and Verilog), 6-11 and 6-12 (HDL shift registers and counters)' },
      { book: 'brown', where: 'Appendix A (A.9 sequential assignment statements, A.10 sequential circuits, A.11 common errors in VHDL code)' },
      { book: 'scherz', where: 'Chapter 14, Programmable Logic (14.10 Simulation)' },
    ],
    tags: ['testbench', 'simulation', 'waveform', 'self-checking', 'DUT', 'stimulus', 'timescale', 'assert', 'exhaustive testing', 'random testing', 'VHDL', 'Verilog'],
    blocks: [
      {
        type: 'text',
        md:
          'You have written the HDL for a counter. You could now synthesize it, wait a few minutes for place and route, load the FPGA and watch an LED. If the LED does nothing, what then? You cannot see inside the chip: not the clock, not the reset, not the count. A chip maker is worse off still — a mistake found after manufacture can cost months and millions.\n\n' +
          'So designers **simulate** first. A [[Simulation (HDL)|simulator]] runs the HDL on a computer, as if it were the hardware, and records **every signal at every moment**. A bug that would take a day to find on a board shows up in a [[Waveform viewer|waveform]] in seconds. In professional teams more effort goes into checking designs than into writing them.',
      },
      fig('flow', 'The same counter tried both ways. On the board its clock, reset and count are sealed inside the chip. The simulator draws all three for every moment of the run: here the first 70 ns of the counter you will meet below.'),
      {
        type: 'text',
        md:
          'This lesson builds on [VHDL basics](#lesson-vhdl-basics) and [Verilog basics](#lesson-verilog-basics); every listing comes in both languages. The circuits under test are old friends: [flip-flops](#lesson-flip-flops), [counters](#lesson-counters) and a [state machine](#lesson-fsm-intro).',
      },
      { type: 'text', md: '## The design under test and the testbench around it' },
      {
        type: 'text',
        md:
          'A design is a box with ports. To simulate it you need something to drive its inputs and to look at its outputs. That something is the [[Testbench|testbench]]: a second piece of HDL, written only for simulation, that contains the design as a component. The design inside is the [[Device under test|device under test]] (DUT, also called UUT, unit under test).\n\n' +
          'A testbench has **no ports** — it is the whole world of the simulation. Inside it you usually find:\n\n' +
          '* a [[Clock generator|clock generator]] that toggles `clk` forever,\n' +
          '* a **stimulus** process that applies a reset and then the input values, one after another ([[Stimulus|stimulus]]),\n' +
          '* the DUT, connected with a port map (VHDL) or named ports (Verilog),\n' +
          '* a **checker** that compares the outputs with expected values and counts the errors.',
      },
      fig('structure', 'The parts of a testbench. Only the DUT will ever become hardware; everything else exists only in the simulator. The checker gets the clock and the inputs as well, so that it can work out what the outputs should be.', true),
      {
        type: 'sim',
        id: 'testbench-anatomy',
        params: {},
        caption: 'A self-checking testbench at work on a 4-bit counter. Watch the stimulus hold reset, enable the counter, pause it, and let it wrap, while the checker compares on every falling edge. Then switch on *Bug in the DUT* and see how fast the checker notices.',
      },
      { type: 'text', md: '## Simulated time and events' },
      {
        type: 'text',
        md:
          'A simulator does not compute the circuit continuously. It keeps a list of **events** — “at 15 ns, clk becomes 1”, “at 20 ns, the stimulus wakes up” — sorted by time. It jumps from one event to the next, runs the processes the event wakes, and those schedule new events. Nothing at all is computed between events, so a 1 ms gap costs nothing. This is [[Event-driven simulation|event-driven simulation]].\n\n' +
          'The clock of this list is [[Simulation time|simulation time]]. It has nothing to do with how long the computer takes: a simulation of 1 µs may run for minutes, and one of 1 s for a blink. When several things happen at the **same** simulation time, the simulator orders them in [[Delta cycle|delta cycles]]: a signal assigned now changes one delta later, which is why `count <= count + 1` reads the old count.',
      },
      fig('events', 'The event list of the D flip-flop testbench that you will run below. Something happens every 5 ns, and the simulator hops from one event to the next. Enlarged: at 25 ns the clock edge and the new q happen at the same simulated time, one delta cycle apart, so a process woken by the edge still reads the old q.'),
      {
        type: 'text',
        md:
          'Time needs units. VHDL has a physical type `time` with units written out: `wait for 10 ns;`, `after 2.5 ns`. Verilog writes bare numbers, `#10`, and a **timescale** directive at the top of the file gives them a meaning. The directive **timescale 1ns/1ps** (written with a backquote in front, as in the listings below) says that one unit of delay is **1 ns** and that times are rounded to **1 ps**, the precision. Under a timescale of 1us/1ns the same `#10` would wait 10 µs. See [[Timescale|timescale]].',
      },
      {
        type: 'formula',
        tex: R`t_{\text{delay}} = N \times u`,
        caption: 'What #N means in Verilog under a timescale of u/p; the result is rounded to a whole number of p',
        where: [['N', 'the number written after #, for example #10'], ['u', 'time unit, the first value of the timescale (1 ns in 1ns/1ps)'], ['p', 'precision, the second value: the smallest step times are rounded to']],
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A Verilog file sets its timescale to 10ns/1ns (time unit 10 ns, precision 1 ns). How many nanoseconds does `#3` wait?',
          answer: 30,
          tolerance: 0,
          unit: 'ns',
          calc: { expr: '3*10', label: '3 time units of 10 ns' },
          explain: 'One unit is 10 ns, so #3 waits 3 × 10 ns = **30 ns**.',
        },
      },
      { type: 'text', md: '## A clock and a reset' },
      {
        type: 'text',
        md:
          'Almost every testbench starts the same way. The clock is a signal that inverts itself every half period; the reset is held active for a few clock cycles and then released. Both run on their own, as concurrent statements in VHDL or as their own `always` / `initial` blocks in Verilog.',
      },
      {
        type: 'code',
        caption: 'A 100 MHz clock and an active-low reset that is released after 22 ns, between two clock edges. The clock must start at a known value: inverting an unknown value gives an unknown value again, forever.',
        variants: [
          { lang: 'vhdl', code: CLK_VHDL, mark: [2, 6] },
          { lang: 'verilog', code: CLK_VLOG, mark: [3, 6] },
        ],
      },
      {
        type: 'formula',
        tex: R`T = 2\,t_{\text{half}} \qquad f = \frac{1}{T}`,
        caption: 'Clock period and frequency from a clock generator that toggles every half period',
        where: [[R`t_{\text{half}}`, 'the delay between two toggles (5 ns in the listing)'], ['T', 'clock period, one high and one low phase'], ['f', 'clock frequency']],
      },
      fig('clock', 'The listing as the simulator runs it. A toggle every 5 ns makes a period of 10 ns, and rst_n stays low for the first 22 ns, long enough for the rising edges at 5 and 15 ns to reset the design. Bottom row: the same clock without its initial value, which the warning below explains.'),
      {
        type: 'callout',
        kind: 'warn',
        title: 'The clock that never starts',
        md: 'Leave out the initial value and the VHDL clock starts as `\'U\'`; `not \'U\'` is `\'U\'`, so `clk` stays unknown and nothing ever happens. The Verilog version without `= 1\'b0` starts at `x` and `~x` is `x`. In the waveform the clock is a flat red band. Try it in the simulator below: in the **Testbench** tab, delete `:= \'0\'` from the declaration of `clk` (in the Verilog version, the `= 0` after `clk`) and press Run.',
      },
      {
        type: 'text',
        md:
          'Then **when** should the stimulus change the inputs? Not at the rising edge, when the DUT samples them: in the same time step it is a race which happens first, and a Verilog testbench can then give different results in different simulators. The safe habit is to change inputs half a period away from the active edge — on the falling edge, or a little after the rising edge — and to check outputs at the same safe moments.',
      },
      fig('timing', 'The testbench of the D flip-flop in the simulator below. The flip-flop samples at every rising edge (the blue dots are the values it sees). The testbench looks at q and changes rst or d only at falling edges, 5 ns from the nearest rising edge, as far as possible from any race.', true),
      {
        type: 'sim',
        id: 'hdl-sim',
        params: { example: 'dff', lang: 'vhdl' },
        caption: 'A D flip-flop with a synchronous reset and its testbench, the one of the figure above. The inputs change only on multiples of 10 ns, halfway between the rising edges at 5, 15, 25 ns. Read the code, run it, then break the clock as the warning above describes. Switch to Verilog to see the same testbench in the other language.',
      },
      { type: 'text', md: '## Reading waveforms' },
      {
        type: 'text',
        md:
          'A waveform viewer draws one row per signal against simulation time. Single bits are high and low lines; vectors are drawn as a chain of boxes with the value written inside, a new box at each change. Unknown values — `U` and `X` in VHDL, `x` in Verilog — are drawn in **red**, and high impedance `Z` as a line at **mid-height**. Before reset, red is normal: flip-flops really do start unknown.\n\n' +
          'Put the **cursor** on a moment and read every value there. Choose the **radix** of each vector: binary to see single bits, hexadecimal for wide buses, unsigned or signed decimal for counts and numbers. Faint lines mark the clock edges, so you can count cycles.',
      },
      fig('reading', 'What the viewer draws, and a piece of the counter’s waveform. The cursor at 118 ns reads count = 10. Change the radix and the same four bits read 1010, A, 10 or −6.'),
      {
        type: 'sim',
        id: 'hdl-sim',
        params: { example: 'counter4', lang: 'vhdl', panels: ['wave', 'console'] },
        caption: 'The waveform of the 4-bit counter’s testbench. Find the moment the reset ends, the three cycles in which en = 0, and the wrap from 15 to 0. Click *dut* to open the signals inside the design, and click `count` to change its radix.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'In the counter waveform, `count` is drawn in red from 0 ns until 5 ns. What does that mean?',
          choices: [
            'The register holds an unknown value until the first clock edge with reset active clears it',
            'The simulator crashed for 5 ns',
            'The counter has two drivers fighting each other',
            'The count is negative',
          ],
          answer: 0,
          explain: 'Red means unknown (U or X). A register has no defined value until something loads it; here the synchronous reset does that at the first rising edge, at 5 ns.',
        },
      },
      { type: 'text', md: '## Testbenches that check themselves' },
      {
        type: 'text',
        md:
          'Looking at waveforms works for ten vectors. It does not work for ten thousand, and it does not work next month when someone changes the design and nobody looks again. A [[Self-checking testbench|self-checking testbench]] knows the right answers and compares automatically:\n\n' +
          '1. For every vector, work out the **expected** output — from a table of known answers (“golden vectors”), or from a simple **reference model** written in the testbench, like `expected := (expected + 1) mod 16` for a counter.\n' +
          '2. **Compare** at a safe moment. In VHDL use an [[Assertion|assertion]]: `assert condition report "…" severity error;` prints the message when the condition is **false**. In Verilog use `if` and `$display("FAIL …")`; compare with `!==`, which also catches an `x` (with `!=` an unknown output would slip through, because `x != 6` is itself unknown).\n' +
          '3. **Count** the errors and print one summary line at the end. A run that ends with “0 errors” is the goal; a silent testbench proves nothing.',
      },
      {
        type: 'code',
        caption: 'One check in each language. The message says what was expected and what came out; a time stamp helps you find the spot in the waveform.',
        variants: [
          { lang: 'vhdl', code: CHECK_VHDL, mark: [3, 4, 5, 6] },
          { lang: 'verilog', code: CHECK_VLOG, mark: [3, 4, 6] },
        ],
      },
      fig('check', 'The check of the listing, run on two adders. All bits equal: no message, and the summary reports 0 errors. One bit wrong: a FAIL line with the time and the numbers, and the error count goes up. (The second adder was given a carry in that is always 1.)'),
      {
        type: 'sim',
        id: 'hdl-sim',
        params: { example: 'mux4', lang: 'verilog' },
        caption: 'A self-checking testbench for a 4-to-1 multiplexer: two data patterns, every select value, one comparison per vector, a summary line at the end. Break the design (swap two lines of the case statement) and run again: the FAIL lines tell you which select values went wrong.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'In VHDL, `assert count = 5 report "FAIL" severity error;` prints FAIL when count is 5.',
          answer: false,
          explain: 'An assertion states what **should** be true. The message appears only when the condition is false, that is when count is **not** 5.',
        },
      },
      { type: 'text', md: '## How much testing is enough?' },
      {
        type: 'text',
        md:
          '**[[Exhaustive testing|Exhaustive testing]]** applies every possible input combination. For a combinational circuit with $n$ input bits that is $2^{n}$ vectors, and if all of them pass the circuit is proven correct. It works beautifully for small blocks and fails hopelessly for big ones, because $2^{n}$ grows so fast.',
      },
      {
        type: 'formula',
        tex: R`N_{\text{vectors}} = 2^{n} \qquad t_{\text{test}} = 2^{n} \times t_{\text{vector}}`,
        caption: 'Size and simulated duration of an exhaustive test of a combinational block',
        where: [['n', 'total number of input bits'], [R`N_{\text{vectors}}`, 'number of input combinations'], [R`t_{\text{vector}}`, 'simulated time spent on each vector']],
      },
      {
        type: 'example',
        title: 'Exhaustive test of a 4-bit adder',
        problem: 'A 4-bit adder has inputs a (4 bits), b (4 bits) and a carry in. The testbench holds each vector for 10 ns. How many vectors does an exhaustive test need, and how much simulated time does it take? What about a 32-bit adder?',
        figure: art('adder', 'The adder as the testbench sees it. Every input wire has to be tried both ways, in every combination with all the others.'),
        steps: [
          'Input bits: 4 + 4 + 1 = 9, so $2^{9} = 512$ vectors.',
          'Simulated time: 512 × 10 ns = 5120 ns = **5.12 µs** — a fraction of a second of computer time.',
          R`A 32-bit adder has 65 input bits: $2^{65} \approx 3.7\times10^{19}$ vectors. Even at a million vectors per second of computer time that is more than a million years.`,
        ],
        answer: '512 vectors and 5.12 µs of simulated time for 4 bits; out of the question for 32 bits.',
        solved: art('growth', 'Every extra input bit doubles the test. On a logarithmic scale that is a straight line: the 4-bit adder sits near the bottom, the 32-bit adder beyond a million years of computer time.'),
      },
      {
        type: 'sim',
        id: 'hdl-sim',
        params: { example: 'adder4', lang: 'vhdl', panels: ['wave', 'console'] },
        caption: 'The exhaustive test of the 4-bit adder: three nested loops, 512 vectors, a check on each. Zoom in (Ctrl + wheel, two fingers or the + button) to read single vectors.',
      },
      {
        type: 'text',
        md:
          'For everything bigger, engineers combine two other approaches:\n\n' +
          '* **[[Directed test|Directed tests]]** are vectors chosen by hand to hit the interesting cases: zero, the largest value, the wrap-around, every state of a state machine and every arrow between states, reset in the middle of an operation. They are short and each one has a purpose.\n' +
          '* **[[Random testing|Random testing]]** lets the testbench draw thousands of inputs from a pseudo-random sequence and checks each against a reference model. It finds the cases nobody thought of. **Constrained-random** testing steers the random values toward legal or interesting inputs. The sequence comes from a **seed**, so a failing run can be repeated exactly.',
      },
      {
        type: 'code',
        caption: 'Repeatable pseudo-random inputs. VHDL designers often use an LFSR (or the uniform procedure of ieee.math_real); Verilog has `$random` with a seed variable.',
        variants: [
          { lang: 'vhdl', code: RAND_VHDL, mark: [3, 5, 6] },
          { lang: 'verilog', code: RAND_VLOG, mark: [1, 4] },
        ],
      },
      fig('vectors', 'The 256 pairs of a and b of the 4-bit adder (twice that with the carry in), and which of them each kind of test tries. The random panel shows the 200 draws of the Verilog listing: they reach about half of the pairs, some of them several times. A different seed or generator reaches a different set.'),
      {
        type: 'table',
        caption: 'Three ways to choose test vectors',
        head: ['', 'Exhaustive', 'Directed', 'Random'],
        rows: [
          ['Vectors', 'all $2^{n}$', 'chosen by hand', 'many, from a seed'],
          ['Proves correctness?', 'yes, if it passes', 'only for the chosen cases', 'no, but finds surprises'],
          ['Practical for', 'up to about 20–25 input bits', 'corner cases, every FSM arrow', 'wide data paths, long sequences'],
          ['Needs', 'a reference model', 'expected values per case', 'a reference model'],
        ],
      },
      { type: 'text', md: '## What synthesis ignores' },
      {
        type: 'text',
        md:
          'A testbench is written in the same language as the design, but it uses parts of the language that no circuit can do. Synthesis tools ignore them or refuse them — and that is fine for a testbench, which is never synthesized. Inside the **design**, the same constructs are a trap: the simulation shows one behavior and the hardware does another.',
      },
      {
        type: 'compare',
        items: [
          { title: 'Simulation only', md: '* Delays: `wait for 10 ns`, `after 2 ns`, `#5` — a gate cannot count nanoseconds\n* `wait` without a clock edge, `initial` blocks (most ASIC flows; FPGA tools accept initial values for registers)\n* Messages and files: `report`, `assert`, `$display`, `$finish`\n* `===` and `!==`, and comparisons with `x` or `\'U\'`' },
          { title: 'Turns into hardware', md: '* Concurrent assignments, `assign`\n* Processes with complete sensitivity lists, `always @(*)`\n* Clocked processes: `rising_edge(clk)`, `@(posedge clk)`\n* Arithmetic, comparisons, case statements on known values' },
        ],
      },
      {
        type: 'callout',
        kind: 'warn',
        title: 'Simulation and hardware can disagree',
        md: 'Synthesis ignores a missing name in a sensitivity list and builds the logic as if every input were listed; the simulator obeys the list and only re-runs the process when a listed signal changes. A `#2` delay inside a design is simply dropped. Always simulate the code you will synthesize, and keep delays and checks in the testbench.',
      },
      { type: 'text', md: '## Debugging by reading waveforms' },
      {
        type: 'steps',
        title: 'From “FAIL” to the bug',
        items: [
          { title: 'Start at the first failure', md: 'Read the console from the top: later failures are often consequences of the first one. Note its time.' },
          { title: 'Put the cursor there', md: 'Click the message to jump to its time. Check the output the testbench complained about: is the DUT wrong, or is the expected value wrong? Testbenches have bugs too.' },
          { title: 'Go back one clock edge', md: 'A wrong register value was loaded at the previous active edge. Look at the register’s inputs just before that edge.' },
          { title: 'Open the design', md: 'Expand the DUT and follow the wrong value back through its internal signals until you reach a value that is right. The bug is in the logic between the last right value and the first wrong one.' },
          { title: 'Fix, rerun, recheck', md: 'Change one thing, run the whole testbench again and make sure the summary says 0 errors — not just that the one failure went away.' },
        ],
      },
      fig('debug', 'The first three steps on a counter with a different bug. A column of FAIL lines has one cause: start at the first line, put the cursor on its time, then step back one clock edge and look at the inputs there. Here en was 0, yet the count moved: this counter never tests en.'),
      {
        type: 'sim',
        id: 'hdl-sim',
        params: { example: 'buggy', lang: 'vhdl' },
        caption: 'A decade counter that should count 0 to 9. The testbench reports failures. Click a FAIL message, read the waveform around it, find the bug and fix it in the editor until the summary says no failures.',
      },
      {
        type: 'reveal',
        title: 'Where is the bug?',
        md: 'The waveform shows `digit` reaching **10** (A in hex) for one cycle before returning to 0. The wrap-around test compares with 10, so the register first loads 10 and only wraps at the next edge. Compare with **9** instead: `elsif cnt = 9 then` in VHDL, `else if (digit == 4\'d9)` in Verilog. This off-by-one mistake is one of the most common bugs in counters.',
      },
      {
        type: 'keypoints',
        items: [
          'A **simulator** runs HDL on a computer and records every signal; a **testbench** — HDL without ports — drives the **DUT** with a clock, a reset and stimulus and checks what comes out.',
          'Simulation is **event-driven**: time jumps from event to event; same-time updates are ordered in delta cycles. VHDL writes time with units (10 ns); Verilog’s `#10` means 10 time units of the timescale (unit/precision).',
          'A clock generator toggles every half period: $T = 2t_{\\text{half}}$, $f = 1/T$. Give the clock a known starting value, and change inputs and check outputs away from the active edge.',
          'In a waveform, red means unknown (U/X) and mid-level means Z. Use the cursor, the radix and the DUT’s internal signals.',
          'A **self-checking** testbench compares with expected values (assert…report…severity, or `if`/`$display` with `!==`), counts the errors and prints a summary.',
          '**Exhaustive** testing needs $2^{n}$ vectors and only works for small blocks; **directed** tests target corner cases; **random** tests with a seed find the unexpected. Delays, waits, messages and (mostly) initial blocks are **simulation-only**.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Why does a testbench have no ports?',
        choices: [
          'It is the top level of the simulation: everything it needs, including the DUT, is inside it',
          'Ports are not allowed in VHDL architectures',
          'Synthesis tools remove ports automatically',
          'The simulator connects the ports to the keyboard',
        ],
        answer: 0,
        explain: 'Nothing exists outside the testbench in a simulation. It instantiates the DUT and generates every input itself.',
      },
      {
        type: 'numeric',
        q: 'A Verilog testbench has a timescale of 1ns/1ps and the clock generator `always #4 clk = ~clk;`. What is the clock frequency in MHz?',
        answer: 125,
        tolerance: 0.001,
        unit: 'MHz',
        calc: { expr: '1/(2*4e-9)', label: 'f = 1 / T with T = 2 × 4 ns' },
        explain: 'The clock toggles every 4 ns, so T = 2 × 4 ns = 8 ns and f = 1 / 8 ns = **125 MHz**.',
      },
      {
        type: 'tf',
        q: 'In VHDL, `clk <= not clk after 5 ns;` produces a working clock even if clk is declared without an initial value.',
        answer: false,
        explain: 'A std_logic signal without an initial value starts as \'U\', and not \'U\' = \'U\'. The clock stays unknown forever. Declare it `:= \'0\'`.',
      },
      {
        type: 'mcq',
        q: 'A Verilog testbench compares `if (y != 1\'b1) $display("FAIL");` but the DUT output y is x. What happens?',
        choices: [
          'Nothing is printed: x != 1 is unknown, which if treats as false',
          'FAIL is printed, because x is not 1',
          'The simulation stops with an error',
          'The comparison waits until y is known',
        ],
        answer: 0,
        explain: 'With == and != an unknown operand gives an unknown result, and `if` takes only a definite 1 as true. Use `!==`, which compares x literally, so the unknown output is reported.',
      },
      {
        type: 'numeric',
        q: 'An exhaustive test of a combinational block with 12 input bits applies one vector every 20 ns. How long is the simulated test, in µs?',
        answer: 81.92,
        tolerance: 0.001,
        unit: 'µs',
        calc: { expr: '2^12*20e-9', label: '$2^{12}$ vectors × 20 ns' },
        explain: '$2^{12} = 4096$ vectors × 20 ns = 81,920 ns = **81.92 µs**.',
      },
      {
        type: 'multi',
        q: 'Which of these belong in a testbench but are ignored or rejected by synthesis? Select all that apply.',
        choices: ['`wait for 10 ns;`', '`$display("FAIL")`', '`#5 a = 1;`', '`if rising_edge(clk) then q <= d;`', '`assign y = a & b;`'],
        answer: [0, 1, 2],
        explain: 'Delays and messages have no hardware equivalent. A clocked process and a continuous assignment are ordinary synthesizable code.',
      },
      {
        type: 'match',
        q: 'Match each way of choosing test vectors with its description.',
        pairs: [
          ['Exhaustive', 'Every input combination; proves a small block correct'],
          ['Directed', 'Hand-picked cases such as zero, the maximum and the wrap-around'],
          ['Random', 'Many inputs from a seeded pseudo-random sequence, checked against a model'],
        ],
        explain: 'Real verification mixes them: exhaustive for small blocks, directed for the corner cases, random for everything nobody thought of.',
      },
      {
        type: 'order',
        q: 'Put the debugging steps in a sensible order.',
        items: [
          'Find the first FAIL message in the console',
          'Move the cursor to its time and check the failing output',
          'Look at the register’s inputs just before the previous clock edge',
          'Follow the wrong value back through the DUT’s internal signals',
          'Fix the code and rerun the whole testbench',
        ],
        explain: 'Start at the first symptom, go back in time and inward to the cause, then rerun everything — not only the failing case.',
      },
      {
        type: 'mcq',
        q: 'Why does a careful testbench change the DUT’s inputs on the falling clock edge rather than the rising one?',
        choices: [
          'So the inputs are stable when the DUT samples them at the rising edge, with no race in the same time step',
          'Because flip-flops only work with signals that change on falling edges',
          'Because the simulator cannot schedule two events at the same time',
          'To halve the clock frequency',
        ],
        answer: 0,
        explain: 'An input that changes in the same time step as the sampling edge creates a race: the result depends on the order the simulator happens to run things in. Half a period away, there is no doubt.',
      },
      { type: 'gen', exercise: 'tb-exhaustive-time' },
    ],
  });
})();
