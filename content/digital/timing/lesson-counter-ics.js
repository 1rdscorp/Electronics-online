/* Timing circuits — lesson: Counter ICs: presettable, cascaded and decoded */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.timingKit.svg;
  const C = S.c;
  const lab = (x, y, s, col, anchor, size) => S.t(x, y, s, { color: col || C.ink, anchor: anchor || 'middle', size: size || 12, weight: 700 });
  const small = (x, y, s, anchor, col) => S.t(x, y, s, { color: col || C.muted, anchor: anchor || 'middle', size: 10.5, weight: 600 });
  const PANEL = 'var(--c-panel)';
  const box = (x, y, w, h, t1, t2, col) =>
    S.rect(x, y, w, h, { r: 7, color: col || C.ink, w: 1.8, fill: PANEL }) + lab(x + w / 2, y + (t2 ? h / 2 - 3 : h / 2 + 4), t1, col || C.ink) + (t2 ? small(x + w / 2, y + h / 2 + 12, t2) : '');

  /** Block diagram of a gated frequency counter. */
  function freqCounterSvg() {
    const y1 = 62, h = 44;
    let b = '';
    b += S.term(18, y1 + h / 2) + small(10, y1 + h / 2 - 16, 'input', 'start');
    b += S.arrow(21, y1 + h / 2, 44, y1 + h / 2, { color: C.wire });
    b += box(44, y1, 74, h, 'shaper', 'Schmitt');
    b += S.arrow(118, y1 + h / 2, 150, y1 + h / 2, { color: C.wire });
    // AND gate (gate)
    const gx = 150, gy = y1 + 2, gh = 40;
    b += S.path('M' + gx + ' ' + gy + ' h20 a20 20 0 0 1 0 ' + gh + ' h-20 Z', { color: C.ink, w: 2, fill: PANEL });
    b += small(gx + 18, gy - 8, 'gate', 'middle', C.accent);
    b += S.arrow(190, y1 + h / 2, 214, y1 + h / 2, { color: C.wire });
    b += box(214, y1, 120, h, 'decade counters', '6 digits, cascaded', C.digital);
    b += S.arrow(334, y1 + h / 2, 358, y1 + h / 2, { color: C.wire });
    b += box(358, y1, 80, h, 'latches', 'hold the result');
    b += S.arrow(438, y1 + h / 2, 462, y1 + h / 2, { color: C.wire });
    b += box(462, y1, 112, h, 'display', 'decoders + digits', C.bad);
    // timebase row
    const y2 = 168;
    b += box(18, y2, 104, h, 'crystal 10 MHz', 'oscillator', C.accent);
    b += S.arrow(122, y2 + h / 2, 146, y2 + h / 2, { color: C.wire });
    b += box(146, y2, 96, h, '÷ 10⁷', 'decade dividers', C.accent);
    b += S.arrow(242, y2 + h / 2, 266, y2 + h / 2, { color: C.wire });
    b += box(266, y2, 112, h, 'control', 'gate · latch · clear', C.warn);
    // control lines
    b += S.W([[280, y2], [280, 140], [160, 140]], { color: C.warn }) + S.arrow(160, 140, 160, y1 + gh + 4, { color: C.warn });
    b += small(220, 134, 'open for exactly 1 s', 'middle', C.warn);
    b += S.W([[340, y2], [340, 150], [300, 150]], { color: C.warn }) + S.arrow(300, 150, 300, y1 + h + 2, { color: C.warn });
    b += small(306, 132, 'clear', 'start', C.warn);
    b += S.L(378, y2 + h / 2, 398, y2 + h / 2, { color: C.warn }) + S.arrow(398, y2 + h / 2, 398, y1 + h + 2, { color: C.warn });
    b += small(404, 146, 'latch', 'start', C.warn);
    return S.svg(590, 226, b, 'Block diagram of a frequency counter. The input passes through a Schmitt shaper and an AND gate into six cascaded decade counters, then latches and the display. A 10 megahertz crystal divided by ten million gives a 1 second timebase; a control block opens the gate for exactly one second, then latches the count and clears the counters.');
  }

  /** Two ways to cascade: synchronous (common clock, TC → CET) and ripple (TC or Q3 → next clock). */
  function cascadeSvg() {
    let b = '';
    const chipB = (x, y, t) => S.rect(x, y, 96, 70, { r: 6, color: C.ink, w: 1.8, fill: PANEL }) + lab(x + 48, y + 32, t) + small(x + 48, y + 50, 'decade');
    // synchronous (left)
    b += lab(150, 16, 'Synchronous cascade', C.good);
    b += chipB(40, 56, 'tens') + chipB(170, 56, 'units');
    b += S.W([[266, 72], [284, 72], [284, 40], [24, 40], [24, 72]], { color: C.good }) + S.arrow(24, 72, 40, 72, { color: C.good });
    b += small(150, 35, 'units TC → tens CET', 'middle', C.good);
    b += S.L(10, 156, 290, 156) + small(10, 172, 'one clock to both chips', 'start');
    b += S.arrow(56, 156, 56, 128) + S.arrow(186, 156, 186, 128);
    b += small(150, 196, 'all outputs change together, t_{pd} after the edge', 'middle');
    // ripple (right)
    const o = 330;
    b += lab(o + 150, 16, 'Ripple cascade', C.warn);
    b += chipB(o + 40, 56, 'tens') + chipB(o + 170, 56, 'units');
    b += S.W([[o + 266, 72], [o + 284, 72], [o + 284, 40], [o + 26, 40], [o + 26, 108]], { color: C.warn }) + S.arrow(o + 26, 108, o + 40, 108, { color: C.warn });
    b += small(o + 150, 35, 'units Q3 (or TC) → tens clock', 'middle', C.warn);
    b += S.L(o + 186, 156, o + 300, 156) + S.arrow(o + 186, 156, o + 186, 128) + small(o + 300, 172, 'clock to units only', 'end');
    b += small(o + 150, 196, 'tens changes after units has: delays add up', 'middle');
    return S.svg(650, 206, b, 'Two ways to cascade decade counters. Left, synchronous: one clock goes to both chips and the units chip’s terminal count enables the tens chip, so all outputs change together. Right, ripple: the units chip’s top output clocks the tens chip, so the tens digit changes only after the units digit has, and the delays add up.');
  }

  EL.lesson({
    id: 'counter-ics',
    subcategory: 'sequential',
    title: 'Counter ICs: presettable, cascaded and decoded',
    summary: 'Real counter chips: ripple and synchronous, binary and decade, with clear, load, count-enable and terminal-count pins; up/down counters; cascading for more digits; dividing by any N by clearing or presetting; decoding a count without spikes; and two complete designs, a seconds counter and a frequency counter.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Read the function table of a ripple or synchronous counter IC: clear, load, the two count enables and terminal count',
      'Cascade counters through their enable and carry pins, and explain why a synchronous cascade adds no delay',
      'Make a counter divide by any N with a synchronous clear, a preset load or an asynchronous clear, and work out the preset value',
      'Explain why decoding a ripple counter gives spikes and remove them with a strobe or a synchronous design',
      'Plan counter chains for a seconds counter and a frequency counter',
    ],
    references: [
      { book: 'kleitz', where: 'Chapter 12, Counter Circuits and VHDL State Machines (12-1 Analysis of Sequential Circuits, 12-3 Design of Divide-by-N Counters, 12-4 Ripple Counter ICs, 12-5 System Design Applications, 12-7 Synchronous Counters, 12-8 Synchronous Up/Down-Counter ICs, 12-9 Applications of Synchronous Counter ICs)' },
      { book: 'maini', where: 'Chapter 11, Counters and Registers (11.1 to 11.6 on ripple, synchronous and up/down counters; 11.7 Decade and BCD Counters, 11.8 Presettable Counters, 11.9 Decoding a Counter, 11.10 Cascading Counters, 11.11 Designing Counters with Arbitrary Sequences)' },
      { book: 'sarkar', where: 'Chapter 2, Sequential Circuit (2.8 Counters, 2.8.3 Decoding Error in Counter); Chapter 6, section 6.11 Applications of Counters' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.7 Counter ICs)' },
    ],
    tags: ['counter', 'counter IC', '74HC163', '74HC160', '74HC193', 'decade counter', 'BCD', 'presettable', 'cascading', 'terminal count', 'ripple carry', 'divide by N', 'decoding spikes', 'strobe', 'frequency counter'],
    blocks: [
      {
        type: 'text',
        md:
          'Watch the odometer in an old car. Each wheel counts 0 to 9, and as it rolls from 9 back to 0 it nudges the wheel to its left on by one. Nobody wires up the wheels individually: you buy the whole unit, and the only connections between wheels are “I am rolling over” signals.\n\n' +
          'Counter ICs work the same way. [Counters](#lesson-counters) showed how flip-flops count; a counter chip packages four of them with everything a real design needs around them: a **clear** to start from zero, a **load** to start from any value, **enables** to start and stop counting, and a [[Terminal count|terminal-count]] output that tells the next chip “I am about to roll over”. With those pins you can chain chips for more digits, make a counter divide by any number, and decode its states — provided you know where the traps are.',
      },
      { type: 'text', md: '## Ripple counter ICs' },
      {
        type: 'text',
        md:
          R`The simplest chips are [[Ripple counter|ripple counters]]: each flip-flop is clocked by the output of the one before it. The classic TTL parts split the four flip-flops into two sections with separate clock inputs, so one chip can divide in several ways:` + '\n\n' +
          R`* **74LS93**: a ÷2 and a ÷8 section. Join $Q_0$ to the second clock input and it is a 4-bit binary counter (÷16).` + '\n' +
          R`* **74LS90**: a ÷2 and a ÷5 section. Join $Q_0$ to the second clock and it counts in [[BCD]] (÷10, a [[Decade counter|decade counter]]); join the ÷5 output to the ÷2 input instead and the ÷10 output becomes a square wave.` + '\n' +
          R`* **74LS92**: a ÷2 and a ÷6 section, giving ÷12.` + '\n\n' +
          'They have gated **asynchronous** reset inputs (both reset pins high clears the counter at once; the ’90 also has a set-to-9 pair), but no parallel load. CMOS families offer dual versions (74HC390 decade, 74HC393 binary) and long single chains such as the 12-stage 74HC4040 and the 14-stage 74HC4060, which also contains an oscillator — a crystal and a 4060 make a complete timebase. Ripple counters are simple and frugal, but their outputs settle one after another, which matters as soon as you decode them. It also limits the speed when the whole count is read: the last of $n$ flip-flops settles $n \\cdot t_{pd}$ after the clock edge, so the count is only valid in time for the next edge if $f_{max} = 1/(n \\cdot t_{pd})$ or less. Four stages of 15 ns each need 60 ns, which allows about 16.7 MHz; twelve stages need 180 ns and allow only about 5.6 MHz.',
      },
      { type: 'text', md: '## Synchronous counters: the ’160 to ’163 family' },
      {
        type: 'text',
        md:
          R`In a [[Synchronous counter|synchronous counter]] all four flip-flops share one clock and change together. The 74HC160–163 are four versions of the same 16-pin chip: decade or 4-bit binary, with an asynchronous or a synchronous clear. All four have a **synchronous parallel load**: with $\overline{\text{LOAD}}$ low, the next clock edge copies the data inputs $D_0$–$D_3$ into the counter, which makes them [[Presettable counter|presettable counters]].`,
      },
      {
        type: 'table',
        caption: 'The 74HC160–163 family',
        head: ['Part', 'Counts', 'Clear', 'Load'],
        rows: [
          ['74HC160', 'decade, 0–9', 'asynchronous', 'synchronous'],
          ['74HC161', 'binary, 0–15', 'asynchronous', 'synchronous'],
          ['74HC162', 'decade, 0–9', 'synchronous', 'synchronous'],
          ['74HC163', 'binary, 0–15', 'synchronous', 'synchronous'],
        ],
      },
      {
        type: 'table',
        caption: 'What the control inputs do (↑ = rising clock edge, X = don’t care). Higher rows win.',
        head: ['$\\overline{\\text{CLR}}$', '$\\overline{\\text{LOAD}}$', 'CEP', 'CET', 'Clock', 'Action'],
        rows: [
          ['0', 'X', 'X', 'X', 'X or ↑', 'Clear to 0 (at once on ’160/’161, at the edge on ’162/’163)'],
          ['1', '0', 'X', 'X', '↑', 'Load $D_3$–$D_0$'],
          ['1', '1', '1', '1', '↑', 'Count up by one'],
          ['1', '1', '0', 'X', 'X', 'Hold'],
          ['1', '1', 'X', '0', 'X', 'Hold (and TC forced low)'],
        ],
      },
      {
        type: 'text',
        md:
          R`The terminal count output is $TC = CET \cdot (\text{count} = 9 \text{ or } 15)$: high during the last state, but only if the chip is enabled. Datasheets also call it the [[Ripple-carry output|ripple-carry output]] (RCO), and many of them name the two enables ENP and ENT instead of CEP and CET: same pins, same behavior. Why two enables? **CEP** is a plain enable; **CET** also gates TC, so a chain of chips can pass “everyone below me is at their last state” from one to the next.`,
      },
      { type: 'text', md: '## Counting both ways' },
      {
        type: 'text',
        md:
          R`Up/down counters add a direction. The **74HC190/191** (decade/binary) have one clock, a $\overline{\text{U}}$/D direction input and an active-low count enable; their TC goes high at 9 or 15 when counting up and at 0 when counting down, and a ripple-clock output $\overline{\text{RC}}$ pulses low during that state, while the clock is low, for cascading. Their parallel load $\overline{\text{PL}}$ is **asynchronous**: it loads at once, without a clock. The **74HC192/193** have two clocks instead, one for up and one for down, an asynchronous master reset (active-high) and load (active-low), and separate carry and borrow outputs ($\overline{\text{TC}}_U$, $\overline{\text{TC}}_D$) that plug straight into the next chip’s clocks. Typical jobs: tracking the position of a shaft from an encoder, or counting people in and out of a room.`,
      },
      { type: 'text', md: '## Cascading for more digits' },
      { type: 'figure', svg: cascadeSvg(), caption: 'Synchronous cascading (left) keeps one clock and passes the terminal count into the next chip’s enable; ripple cascading (right) clocks each chip from the one before.' },
      {
        type: 'text',
        md:
          R`In a **synchronous cascade** every chip gets the same clock. The first chip’s CEP and CET are the count enable for the whole chain; each chip’s TC drives the next chip’s CET, and the later chips’ CEP pins go to the same enable (or to logic 1). The tens chip is therefore enabled exactly while the units chip shows 9, so it advances on the very edge that takes the units from 9 to 0. All outputs change together, $t_{pd}$ after the edge. The only cost is that TC must ripple through the CET chain within one clock period — a few nanoseconds per chip.` + '\n\n' +
          'In a **ripple cascade** the next chip is clocked by the previous one’s TC (or its top output). It needs no enable logic, but the tens digit changes only after the units digit has, so the delays add up just as they do inside a ripple counter.',
      },
      {
        type: 'sim',
        id: 'bcd-cascade',
        params: { N: 100, method: 'sync', fclk: 5 },
        caption: 'Two decade counters cascaded synchronously. With N = 100 they simply count 00 to 99: watch the units TC go high at every 9, and the tens digit step on the same edge. Then try the modulus buttons, which the next section explains.',
      },
      { type: 'text', md: '## Dividing by any number' },
      {
        type: 'text',
        md:
          R`A counter that runs through N states and starts again divides its clock by N: any output, or the terminal count, repeats once every N clocks. A decade chip gives ÷10 and a binary one ÷16, but any [[Modulus|modulus]] is possible with a little logic. There are three ways:` + '\n\n' +
          R`1. **Synchronous clear** (’162, ’163). A gate decodes the **last** state, N − 1, and drives $\overline{\text{CLR}}$ low. Nothing happens until the next clock edge, which clears the counter — so the sequence is 0 … N − 1, every state lasts one full clock period, and nothing glitches.` + '\n' +
          R`2. **Preset load**. Let the counter run to its terminal count and use TC (inverted) to drive $\overline{\text{LOAD}}$; the next edge loads a preset P instead of rolling over to 0. The counter then runs from P up to its top state; the formula below gives the P that makes this N states. The outputs do not start at 0, which does not matter for a frequency divider.` + '\n' +
          R`3. **Asynchronous clear** (’160, ’161, ripple counters). A gate decodes N **itself** and clears the counter at once. The counter really does enter state N, for the few nanoseconds the gate and the clear take: a spike on the outputs, and a risk that the clear pulse is too short to reset every flip-flop reliably. It works, and the old books use it everywhere, but avoid it in new designs.`,
      },
      {
        type: 'formula',
        tex: R`P = M - N`,
        caption: 'Preset value for a divide-by-N counter that loads at its terminal count',
        where: [
          ['P', 'value loaded into the data inputs (in decimal; convert to binary or BCD for the pins)'],
          ['M', 'the natural modulus of the chain: 16 for one binary chip, 256 for two, 10 per decade chip, 100 for two'],
          ['N', 'the division ratio wanted'],
        ],
      },
      {
        type: 'example',
        title: 'Divide by 12 with a 74HC163',
        problem: 'Make a 74HC163 divide its clock by 12, first with its synchronous clear and then by presetting. Which count does each version run through?',
        steps: [
          '**Synchronous clear:** decode N − 1 = 11 = 1011. Only the 1s need decoding, because no smaller count contains all of them: a 3-input NAND of $Q_3$, $Q_1$ and $Q_0$ drives $\\overline{\\text{CLR}}$. The sequence is 0, 1, … 11, 0, …',
          '**Preset:** P = 16 − 12 = **4** = 0100. Tie $D_3D_2D_1D_0$ to 0100 and drive $\\overline{\\text{LOAD}}$ from TC through an inverter. At 15 the next edge loads 4: the sequence is 4, 5, … 15, 4, … — also 12 states.',
          'Either way, TC (or the decoder output) is high for one clock period in every 12, so a 1.2 kHz clock gives a 100 Hz pulse train.',
        ],
        answer: 'Clear version: NAND($Q_3$, $Q_1$, $Q_0$) → $\\overline{\\text{CLR}}$, counting 0–11. Preset version: load 4 at terminal count, counting 4–15.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'Two 74HC161 binary counters are cascaded into an 8-bit counter that loads a preset at its terminal count. What preset (in decimal) makes the chain divide by 200?',
          answer: 56, tolerance: 0,
          calc: '256-200',
          explain: 'Two 4-bit chips count 0–255, so M = 256 and P = 256 − 200 = **56** (0011 1000: load 3 into the upper chip and 8 into the lower). The chain then runs 56 … 255: 200 states.',
        },
      },
      {
        type: 'text',
        md: 'The simulator below has all three methods. Set N = 60 and compare them: the synchronous clear and the preset both give exactly 60 states per cycle, but only the clear version shows 00 to 59 on the display; the asynchronous clear passes through 60 for an instant every cycle.',
      },
      {
        type: 'sim',
        id: 'bcd-cascade',
        params: { N: 60, method: 'sync', fclk: 5 },
        caption: 'Divide by 60 three ways. In **Async clear**, step with *Clock once* up to 59 and then once more: the display passes through 60 before it clears.',
      },
      { type: 'text', md: '## Decoding the count' },
      {
        type: 'text',
        md:
          R`To act on a particular count — light a lamp at 5, stop at 12 — an AND gate watches the outputs: for 5 = 0101 in a 4-bit counter, $Y_5 = \overline{Q_3}\,Q_2\,\overline{Q_1}\,Q_0$. A 1-of-8 or 1-of-10 decoder chip does this for every state at once (see [Decoders and encoders](#lesson-decoders-encoders)).` + '\n\n' +
          R`On a ripple counter this produces [[Decoding spike|decoding spikes]]. Going from 7 to 0, the outputs do not jump from 111 to 000; $Q_0$ falls first, then $Q_1$, then $Q_2$, so for a moment the counter reads 110 and then 100. The decoder dutifully reports 6 and 4, each for one flip-flop delay. A few nanoseconds is enough to clock a flip-flop or reset a register somewhere else.` + '\n\n' +
          R`The cures: use a **synchronous** counter, whose outputs change together (to within a nanosecond or two); or **[[Strobe|strobe]]** the decoder — give it an enable input that is active only once the count has settled, for example during the second half of each clock period; or use a counter in which only one bit changes per step, such as a [[Johnson counter]] or a Gray-code counter, which cannot pass through a wrong state.`,
      },
      {
        type: 'sim',
        id: 'decoding-spikes',
        params: { mode: 'ripple', tpd: 15, strobe: false },
        caption: 'A 3-bit counter and a 1-of-8 decoder through one full count, 100 ns per clock. Count the red spikes, then switch on the strobe; then raise $t_{pd}$ to 25 ns and see the strobe arrive too early.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A 4-bit ripple counter goes from 0111 to 1000. Which states can a decoder see on the way?',
          choices: ['0110, 0100 and 0000', 'Only 0111 and 1000', '1111, 1110 and 1100', '0011, 0001 and 0000'],
          answer: 0,
          explain: '$Q_0$ falls first (0110), which clocks $Q_1$ (0100), which clocks $Q_2$ (0000), which finally clocks $Q_3$ (1000). Each wrong state lasts one flip-flop delay — three potential spikes on one count.',
        },
      },
      { type: 'text', md: '## Sequences that are not just counting' },
      {
        type: 'text',
        md:
          'Clearing and presetting give a run of consecutive states. When the sequence skips about — 0, 2, 3, 5, 7 for a stepper drive, or the phases of a traffic light — design it as a [state machine](#lesson-fsm-design): list the states, choose a code for each, and derive the flip-flop inputs from a state table. Two rules apply to any counter with unused states: check where each unused state leads, and make sure every one of them returns to the main sequence within a few clocks. A counter that powers up in an unused state and stays there is said to **lock out** — the reason a power-on reset (see [One-shots, clock oscillators and power-on reset](#lesson-monostables-clocks)) and a clear input are worth having.',
      },
      { type: 'text', md: '## Two complete designs' },
      {
        type: 'steps',
        title: 'A seconds and minutes counter',
        items: [
          { title: 'A 1 Hz clock', md: 'Divide a 32.768 kHz watch crystal by $2^{15}$: a 74HC4060 holds the oscillator and divides by up to 16,384, and one more flip-flop makes ÷32,768. A faster crystal works too: 1 MHz through six decade counters gives 1 Hz. Plug-in clocks often skip the crystal and count the 60 Hz power line instead: ÷10 followed by ÷6 gives 1 Hz, and the power company keeps the long-term average very close to 60 Hz.' },
          { title: 'Seconds, units', md: 'A 74HC162 decade counter, enabled all the time, counts 0–9. Its TC enables the next stage.' },
          { title: 'Seconds, tens', md: 'A second 74HC162 enabled by the first one’s TC. A gate detects 5 on this chip **and** TC from the units: that is second 59. It drives $\\overline{\\text{CLR}}$ of the tens chip, so the next edge takes 59 to 00 in one step. The same signal is the 1-per-minute enable for the minutes stage.' },
          { title: 'Minutes and hours', md: 'Repeat the ÷10, ÷6 pair for minutes. Hours need ÷24 (decode 23, clear) or a 1–12 sequence (load 01 at the end of 12), and each digit drives a seven-segment display through a decoder — see [Displays](#lesson-displays) for multiplexing them.' },
        ],
      },
      {
        type: 'text',
        md:
          R`A **[[Frequency counter|frequency counter]]** turns the same chips into an instrument. Open an AND gate for exactly one second and count the pulses that get through: the count **is** the frequency in hertz. The second comes from a crystal oscillator divided down by decade counters (the [[Counter timebase|timebase]]); at the end of the gate a latch copies the count to the display, so the reading does not flicker, and the counters are cleared ready for the next gate. A shorter gate — 0.1 s or 10 ms — gives faster readings with less resolution: the result is always uncertain by ±1 count. [Bench instruments](#lesson-bench-instruments) shows how real counters get around this.`,
      },
      { type: 'figure', svg: freqCounterSvg(), caption: 'A frequency counter: a crystal timebase opens the gate for exactly 1 s, the decade counters count the input pulses, and the control block latches the result and clears the counters for the next measurement.' },
      {
        type: 'example',
        title: 'Reading a frequency counter',
        problem: 'A frequency counter has six decade counters. With a 0.1 s gate it latches the count 045270. What is the frequency, what is the resolution, and what is the highest frequency this gate time can show?',
        steps: [
          'f = count / gate time = 45,270 / 0.1 s = **452.7 kHz**.',
          'The count is uncertain by ±1, which is ±1/0.1 s = **±10 Hz**.',
          'Six digits overflow above 999,999 counts: 999,999 / 0.1 s ≈ **10 MHz**. A 1 s gate would resolve 1 Hz but overflow at 1 MHz.',
        ],
        answer: '452.7 kHz, ±10 Hz; up to about 10 MHz with a 0.1 s gate.',
      },
      {
        type: 'keys',
        title: 'On the calculator: frequency from the count',
        unit: 'Hz',
        calc: '45270/0.1',
        caption: 'Divide the latched count by the gate time; the ±1-count resolution is simply 1 divided by the gate time.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Tie the unused inputs',
        md: 'Every unused CMOS counter input — CEP, CET, the data inputs, the load and clear — must go to logic 1 or logic 0, never left floating. A floating $\\overline{\\text{LOAD}}$ that drifts low makes the counter load random data on some clock edges and not others, a fault that is miserable to find with an oscilloscope.',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the course books',
        md: 'Kleitz Chapter 12 is the fullest guide to counter ICs, with the ripple chips (12-4), divide-by-N design (12-3), the synchronous and up/down families (12-7, 12-8) and system applications (12-5, 12-9). Maini 11.7 to 11.11 treat decade, presettable and cascaded counters, decoding and arbitrary sequences compactly. Sarkar 2.8.3 explains the decoding error, and 6.11 collects counter applications. Scherz 12.7 is a practical overview of the chips you can buy.',
      },
      {
        type: 'keypoints',
        items: [
          'Ripple counter ICs (’90, ’93, ’4040) are simple but settle one bit after another. Synchronous ones (’160–’163, ’190–’193) change all outputs together.',
          'The ’160–’163 have a synchronous load, two count enables (CEP, CET) and $TC = CET\\cdot$(last state). ’160/’161 clear asynchronously, ’162/’163 synchronously.',
          'Cascade synchronously: common clock, TC → CET of the next chip. The next digit advances on the same edge as the rollover.',
          'Divide by N with a synchronous clear at N − 1, or by loading $P = M - N$ at terminal count. An asynchronous clear at N works but leaves a glitch.',
          'Decoding a ripple counter gives spikes as it passes through wrong states; strobe the decoder or use a synchronous counter.',
          'A frequency counter is a timebase, a gate, decade counters and a latch: count for exactly 1 s and the count is the frequency.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Which chip is a 4-bit **binary** counter with a **synchronous** clear?',
        choices: ['74HC163', '74HC161', '74HC162', '74HC160'],
        answer: 0,
        explain: '’160 and ’162 are decade counters, ’161 and ’163 binary. The lower-numbered pair (’160, ’161) clear asynchronously, the moment CLR goes low; ’162 and ’163 clear on the next clock edge.',
      },
      {
        type: 'numeric',
        q: 'A 74HC161 (4-bit binary) loads a preset at its terminal count. What preset, in decimal, makes it divide by 11?',
        answer: 5, tolerance: 0,
        calc: '16-11',
        explain: '$P = M - N$ = 16 − 11 = **5** (0101). It counts 5, 6, … 15: eleven states.',
      },
      {
        type: 'tf',
        q: 'In a synchronous cascade of two decade counters, the tens counter is clocked by the units counter’s terminal count.',
        answer: false,
        explain: 'Both chips share the same clock. The units TC goes to the tens chip’s **enable** (CET), so the tens counter advances on the same edge that takes the units from 9 to 0. Clocking the next chip from TC is a ripple cascade.',
      },
      {
        type: 'text',
        q: 'A 74HC162 should divide by 7 using its synchronous clear. Which count (in decimal) must the gate decode?',
        answer: ['6', 'six', '0110', '110'],
        explain: 'With a synchronous clear the gate decodes the last state, N − 1 = **6**; the next clock edge then clears the counter, giving 0 … 6. (An asynchronous clear would decode 7 itself.)',
      },
      {
        type: 'numeric',
        q: 'A frequency counter with a 1 s gate latches 50,012. With the gate changed to 10 ms, what count would you expect for the same input?',
        answer: 500, tolerance: 0.01,
        calc: '50012*10e-3',
        explain: 'The input is 50,012 Hz. In 10 ms it gives 50,012 × 0.01 = 500.12 pulses, so the counter shows **500** (or 501): one hundredth of the time, one hundredth of the count, and a resolution of ±100 Hz instead of ±1 Hz.',
      },
      {
        type: 'order',
        q: 'Put one measurement cycle of a frequency counter in order.',
        items: [
          'Clear the decade counters',
          'Open the gate for exactly the gate time',
          'Count the input pulses that pass through the gate',
          'Close the gate',
          'Copy the count into the display latches',
        ],
        explain: 'Clear, count for a precisely known time, stop, and latch — then start again. The latch lets the display show the last result steadily while the next count is under way.',
      },
      {
        type: 'multi',
        q: 'Which of these prevent decoding spikes? Select all that apply.',
        choices: [
          'Enabling the decoder with a strobe that arrives after the count has settled',
          'Using a synchronous counter instead of a ripple counter',
          'Decoding a Johnson counter, in which one bit changes per step',
          'Raising the clock frequency',
          'Using an asynchronous clear',
        ],
        answer: [0, 1, 2],
        explain: 'Spikes come from wrong states seen while the outputs change one after another. A strobe ignores that interval, a synchronous counter makes it vanishingly short, and a one-bit-per-step code has no wrong intermediate states. A faster clock changes nothing, and an asynchronous clear adds a glitch of its own.',
      },
      {
        type: 'match',
        q: 'Match each counter IC with its description.',
        pairs: [
          ['74LS90', 'ripple counter: a ÷2 and a ÷5 section'],
          ['74LS93', 'ripple counter: a ÷2 and a ÷8 section'],
          ['74HC162', 'synchronous decade counter with synchronous clear'],
          ['74HC161', 'synchronous binary counter with asynchronous clear'],
          ['74HC193', 'binary up/down counter with separate up and down clocks'],
        ],
        explain: 'The ’90 and ’93 are the classic two-section ripple chips; in the ’160–’163 family the even/odd and low/high numbers tell you decade/binary and asynchronous/synchronous clear; the ’192/’193 are the dual-clock up/down pair.',
      },
      {
        type: 'mcq',
        q: 'Why is a divide-by-N counter made with an **asynchronous** clear at N considered poor practice?',
        choices: [
          'The counter briefly enters state N, and the clear pulse may be too short to reset every flip-flop reliably',
          'It divides by N + 1 instead of N',
          'It needs a faster clock than the other methods',
          'Asynchronous clears only work on ripple counters',
        ],
        answer: 0,
        explain: 'The clear acts the moment N appears and removes its own cause, so N exists for only a few nanoseconds — a glitch on the outputs — and the clear pulse is as short as the slowest flip-flop allows. A synchronous clear at N − 1 or a preset avoids both problems.',
      },
      { type: 'gen', exercise: 'counter-divide' },
    ],
  });
})();
