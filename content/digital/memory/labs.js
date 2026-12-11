/* Guided labs: reading and writing a small SRAM array, DRAM leakage and refresh, and memory read timing. */
(function () {
  'use strict';
  const EL = window.EL;
  const R = String.raw;
  const DEFAULT = [3, 10, 6, 15, 0, 9, 12, 5];

  EL.lab({
    id: 'sram-read-write-lab',
    subcategory: 'memory',
    lesson: 'memory-basics',
    title: 'Reading and writing a memory array',
    level: 'beginner',
    minutes: 20,
    intro:
      'You will drive a small 8 × 4 RAM by hand: choose addresses, run read and write cycles, watch the decoder raise one word line, deselect the chip and see the data bus float, and finally compare the 1-D and the 2-D organisation of the same memory. Keep an eye on the timing diagram under the array — it shows the control signals of every cycle.',
    objectives: [
      'Run read and write cycles and relate them to the control signals CS, OE and WE',
      'See that the decoder selects exactly one word line per address',
      'Show that a deselected chip neither drives the data bus nor accepts writes',
      'Compare the decoder sizes of the 1-D and 2-D organisations',
    ],
    equipment: ['8-word × 4-bit RAM with address decoder, word lines and bit lines', 'Address and data switches', 'Chip-select switch', 'Timing view of CS, OE, WE and the data bus'],
    sim: { id: 'memory-array', params: { mode: '1d', address: 0, demo: false } },
    steps: [
      {
        title: 'Set up the memory',
        md: 'Choose the **1-D** organisation (8 rows × 4) and make sure **Chip selected** is on. The table of contents beside the array shows what each address holds.',
        check: { all: [{ key: 'mode', op: 'eq', value: '1d' }, { key: 'cs', op: 'eq', value: true }] },
        apply: { mode: '1d', cs: true, reset: true, contents: DEFAULT },
      },
      {
        title: 'Read address 2',
        md: 'Set the address to **2** (010) and press **Read cycle**. Follow the decoder output, the word line and the bit lines.',
        check: (s) => s.lastReadAddr === 2 && s.lastRead != null && !s.busy,
        apply: { address: 2, op: 'read', instant: true },
        latch: true,
      },
      {
        title: 'What did you read?',
        md: 'Record the word that appeared on the data bus, and the number of word lines that were high during the cycle.',
        record: [
          { key: 'r2', label: 'Word at address 2 (decimal)', expect: 6, tolerance: 0 },
          { key: 'wl', label: 'Number of word lines raised', expect: 1, tolerance: 0 },
        ],
      },
      {
        title: 'Write 1011 into address 6',
        md: 'Before you write, note the present contents of address 6. Then set the address to **6**, **Data to write** to **1011** (11) and press **Write cycle**.',
        check: (s) => s.lastWriteAddr === 6 && s.contents[6] === 11 && !s.busy,
        apply: { address: 6, dataIn: 11, op: 'write', instant: true },
        latch: true,
        question: {
          type: 'mcq',
          q: 'Which control signals were active (low) while the cells took the new data?',
          choices: ['CS and WE', 'CS and OE', 'Only OE', 'CS, OE and WE'],
          answer: 0,
          explain: R`A write needs the chip selected ($\overline{CS} = 0$) and $\overline{WE} = 0$. $\overline{OE}$ stays high so the memory's own outputs do not fight the data being written.`,
        },
      },
      {
        title: 'Read it back',
        md: 'Without changing the address, run a **Read cycle**.',
        check: (s) => s.lastReadAddr === 6 && s.lastRead === 11 && !s.busy,
        apply: { address: 6, op: 'read', instant: true },
        latch: true,
        record: [
          { key: 'old6', label: 'Contents of address 6 before the write (decimal)', expect: 12, tolerance: 0 },
          { key: 'new6', label: 'Contents read back (decimal)', expect: 11, tolerance: 0 },
        ],
      },
      {
        title: 'Deselect the chip and read',
        md: 'Switch **Chip selected** off, set the address to **3** and run a **Read cycle**. Watch the data bus in the timing diagram.',
        check: (s) => s.cs === false && s.lastKind === 'read' && s.lastCS === false && s.lastReadAddr === 3 && !s.busy,
        apply: { cs: false, address: 3, op: 'read', instant: true },
        latch: true,
        question: {
          type: 'mcq',
          q: 'What was on the data bus during that cycle?',
          choices: ['Z — the outputs stayed in high impedance', 'The word at address 3 (1111)', '0000', 'The last word read, 1011'],
          answer: 0,
          explain: R`With $\overline{CS} = 1$ the chip ignores the cycle completely and its tri-state outputs stay off. Another chip could use the bus.`,
        },
      },
      {
        title: 'Try to write while deselected',
        md: 'Keep the chip deselected, set **Data to write** to **0000** and run a **Write cycle** at address **3**. Then look at the contents table.',
        check: (s) => s.cs === false && s.lastKind === 'write' && s.lastCS === false && s.address === 3 && !s.busy,
        apply: { cs: false, address: 3, dataIn: 0, op: 'write', instant: true },
        latch: true,
        record: [{ key: 'a3', label: 'Contents of address 3 after the write (decimal)', expect: 15, tolerance: 0 }],
      },
      {
        title: 'Switch to the 2-D organisation',
        md: 'Turn **Chip selected** back on and choose **2-D: 4 rows × 8**. The same 32 bits are now arranged in 4 rows of 8 cells: each row holds two words.',
        check: { all: [{ key: 'mode', op: 'eq', value: '2d' }, { key: 'cs', op: 'eq', value: true }] },
        apply: { mode: '2d', cs: true },
        record: [
          { key: 'rows', label: 'Number of word lines', expect: 4, tolerance: 0 },
          { key: 'decin', label: 'Number of row-decoder inputs', expect: 2, tolerance: 0 },
        ],
      },
      {
        title: 'Read address 5 in 2-D',
        md: 'Set the address to **5** (101) and run a **Read cycle**. Watch which row lights and how the column multiplexers pick one of the two words in it.',
        check: (s) => s.mode === '2d' && s.lastReadAddr === 5 && s.lastRead != null && !s.busy,
        apply: { address: 5, op: 'read', instant: true },
        latch: true,
        record: [{ key: 'r5', label: 'Word at address 5 (decimal)', expect: 9, tolerance: 0 }],
        question: {
          type: 'mcq',
          q: 'Which address bit controls the column multiplexers here?',
          choices: ['A₀', 'A₁', 'A₂', 'None — all three go to the row decoder'],
          answer: 0,
          explain: 'A₂A₁ choose one of the 4 rows; A₀ chooses which of the two words in that row reaches the outputs.',
        },
      },
      {
        title: 'Scale it up',
        md: 'The gain looks small with 8 words, but it grows quickly.',
        question: {
          type: 'numeric',
          q: 'A 1M × 1 memory (2²⁰ one-bit words) is built as a square array of 1024 × 1024 cells. How many outputs does its row decoder have? (A 1-D organisation would need 1 048 576.)',
          answer: 1024,
          tolerance: 0,
          explain: 'One output per row: **1024** (10 row address bits). The other 10 address bits drive a 1024-to-1 column multiplexer. A square array keeps both the decoder and the bit lines short.',
        },
      },
    ],
    conclusion:
      'A memory is a decoder that lights one word line, cells that put their bits on shared bit lines, and control logic that decides whether the data bus is driven (read), forced into the cells (write) or left floating (deselected). Storing several words per row — the 2-D organisation — shrinks the decoder from one output per word to one per row, at the cost of a column multiplexer.',
  });

  EL.lab({
    id: 'dram-refresh-lab',
    subcategory: 'memory',
    lesson: 'sram-dram',
    title: 'DRAM: charge sharing, leakage and refresh',
    level: 'intermediate',
    minutes: 25,
    intro:
      'You will read a DRAM cell and measure how small the signal on the bit line is, see how it depends on the bit-line capacitance, then let a row of cells leak without refresh until bits are lost. Finally you will find a refresh interval that keeps every bit — and see how a stronger signal buys a longer interval.',
    objectives: [
      R`Apply $\Delta V = (V_{cell} - V_{DD}/2)\,C_s/(C_s + C_{BL})$ and see why the read is destructive`,
      'Find the lowest cell voltage that still reads as 1',
      'Measure when the weakest cell fails without refresh and check it with the leakage formula',
      'Choose a refresh interval that keeps every bit',
    ],
    equipment: ['One row of 8 DRAM cells (1T1C) with bit lines, sense amplifiers and V_DD/2 precharge', 'Adjustable storage and bit-line capacitance', 'Refresh controller with adjustable interval', 'Cell-voltage recorder'],
    sim: { id: 'dram-cell-inside', params: { Cs: 30, Cbl: 270, refreshOn: true, interval: 64, selected: 0 } },
    steps: [
      {
        title: 'Set up the row',
        md: 'Set $C_s$ = **30 fF**, $C_{BL}$ = **270 fF**, refresh **on** with an interval of **64 ms**, and press **Write the word again**. The row now holds 1011 0101 (supply $V_{DD}$ = 1.2 V, bit lines precharged to 0.6 V).',
        check: { all: [{ key: 'Cs', op: 'eq', value: 30 }, { key: 'Cbl', op: 'eq', value: 270 }, { key: 'refreshOn', op: 'eq', value: true }, { key: 'interval', op: 'eq', value: 64 }] },
        apply: { Cs: 30, Cbl: 270, refreshOn: true, interval: 64, write: true, selected: 0 },
      },
      {
        title: 'Read cell 0',
        md: 'Select **cell 0** (click it) and press **Read selected cell**. Watch the charge gauges: the bit line is nine times wider than the cell, so the shared level hardly moves from 0.6 V, while the cell loses almost all of its charge.',
        check: (s) => s.lastReadCell === 0 && s.dV != null && !s.reading,
        apply: { selected: 0, read: true, instant: true },
        latch: true,
        record: [
          { key: 'dvMeas', label: 'ΔV shown for your read', unit: 'mV', expect: 56, tolerance: 0.3 },
          { key: 'dvCalc', label: 'ΔV calculated for a full 1 (1.2 V)', unit: 'mV', expect: 60, tolerance: 0.02 },
        ],
      },
      {
        title: 'Why was the measured ΔV a little smaller?',
        md: 'Look at the cell voltages on the right: between refreshes every cell leaks.',
        question: {
          type: 'mcq',
          q: 'Why is the ΔV of a real read usually a little below the 60 mV calculated for a full 1?',
          choices: [
            'The cell has leaked some charge since its last refresh',
            'The bit line is not precharged',
            'The sense amplifier takes some of the charge',
            'The formula is only valid for stored 0s',
          ],
          answer: 0,
          explain: 'Between refreshes the cell voltage decays below 1.2 V, and ΔV is proportional to how far it is above 0.6 V. A cell read just before its refresh gives the smallest signal.',
        },
      },
      {
        title: 'Shorten the bit line',
        md: R`Set $C_{BL}$ to **120 fF** (as if each bit line had fewer cells), write the word again and read cell 0 again.`,
        check: (s) => s.Cbl === 120 && s.dV != null && s.dV > 70 && !s.reading,
        apply: { Cbl: 120, write: true, selected: 0, read: true, instant: true },
        latch: true,
        record: [{ key: 'dv120', label: 'ΔV calculated for a full 1 with 120 fF', unit: 'mV', expect: 120, tolerance: 0.02 }],
      },
      {
        title: 'The sensing threshold',
        md: R`Set $C_{BL}$ back to **270 fF**. The sense amplifier needs at least **15 mV** to decide reliably. The dashed line in the cell row marks the lowest cell voltage that still gives that.`,
        check: (s) => s.Cbl === 270,
        apply: { Cbl: 270 },
        question: {
          type: 'numeric',
          q: R`With $C_s$ = 30 fF and $C_{BL}$ = 270 fF, what is the lowest cell voltage that still reads as 1? (Solve $(V - 0.6) \cdot 0.1 = 0.015$.)`,
          answer: 0.75,
          unit: 'V',
          tolerance: 0.01,
          explain: R`$V = 0.6 + 0.015 / 0.1 = $ **0.75 V**. A 1 that has leaked below 0.75 V is read as 0.`,
        },
      },
      {
        title: 'Switch refresh off',
        md: 'Switch **Refresh on** off, **then** press **Write the word again**, and let the time run until the first cell reads wrong (the row and the plot turn red; *Skip 100 ms* speeds things up).',
        check: (s) => !s.refreshOn && s.Cbl === 270 && s.Cs === 30 && s.firstErrorT != null,
        apply: { refreshOn: false, Cbl: 270, Cs: 30, write: true, advance: 150 },
        latch: true,
        record: [
          { key: 'tErr', label: 'Time of the first error', unit: 'ms', expect: 113, tolerance: 0.05 },
          { key: 'cErr', label: 'Cell that failed first', expect: 3, tolerance: 0 },
        ],
      },
      {
        title: 'Check it with the leakage law',
        md: R`Cell 3 is the leakiest: its voltage decays as $V = 1.2\text{ V} \cdot e^{-t/\tau}$ with $\tau$ = 240 ms.`,
        question: {
          type: 'numeric',
          q: R`When does cell 3 reach the 0.75 V threshold? ($t = \tau \ln(1.2 / 0.75)$, in ms.)`,
          answer: 112.8,
          unit: 'ms',
          tolerance: 0.02,
          explain: R`$t = 240 \cdot \ln 1.6 = 240 \cdot 0.470 = $ **112.8 ms** — the moment your first error appeared.`,
        },
      },
      {
        title: 'Let the whole row decay',
        md: 'Keep refresh off and let the time run past **400 ms**.',
        check: (s) => !s.refreshOn && s.t >= 400 && s.Cbl === 270,
        apply: { refreshOn: false, advance: 300 },
        latch: true,
        record: [{ key: 'e400', label: 'Number of wrong bits at 400 ms', expect: 5, tolerance: 0 }],
      },
      {
        title: 'Refresh every 128 ms',
        md: 'Switch refresh **on**, choose an interval of **128 ms**, press **Write the word again** and let at least **300 ms** pass.',
        check: (s) => s.refreshOn && s.interval === 128 && s.Cbl === 270 && s.t >= 300,
        apply: { refreshOn: true, interval: 128, Cbl: 270, write: true, advance: 300 },
        latch: true,
        record: [{ key: 'e128', label: 'Number of wrong bits', expect: 1, tolerance: 0 }],
        question: {
          type: 'mcq',
          q: 'Refresh is on, yet a bit was lost. Why does the refresh not repair it?',
          choices: [
            'Cell 3 had fallen below the threshold before the first refresh; refresh read it as 0 and restored a full 0',
            'Refresh only works on cells that store 0',
            'Refresh skips the first row',
            'The sense amplifier was switched off',
          ],
          answer: 0,
          explain: 'Refresh is just a read followed by a restore. It restores whatever it reads — once a 1 has decayed below the threshold, it is read as 0 and written back as a perfect 0. Refresh must come before the weakest cell crosses the threshold.',
        },
      },
      {
        title: 'Refresh every 64 ms',
        md: 'Choose **64 ms**, write the word again and let at least **500 ms** pass.',
        check: (s) => s.refreshOn && s.interval === 64 && s.Cbl === 270 && s.t >= 500 && s.maxErrors === 0,
        apply: { refreshOn: true, interval: 64, Cbl: 270, write: true, advance: 500 },
        latch: true,
        record: [{ key: 'e64', label: 'Number of wrong bits', expect: 0, tolerance: 0 }],
      },
      {
        title: 'A bigger signal buys time',
        md: R`Now set $C_{BL}$ = **120 fF**, keep refresh **on** at **128 ms**, write the word again and let at least **400 ms** pass. Read the new threshold from the dashed line.`,
        check: (s) => s.refreshOn && s.interval === 128 && s.Cbl === 120 && s.t >= 400 && s.maxErrors === 0,
        apply: { refreshOn: true, interval: 128, Cbl: 120, write: true, advance: 400 },
        latch: true,
        record: [
          { key: 'vth120', label: 'Threshold with 120 fF', unit: 'V', expect: 0.675, tolerance: 0.02 },
          { key: 'e128b', label: 'Number of wrong bits', expect: 0, tolerance: 0 },
        ],
      },
      {
        title: 'A real chip',
        md: 'Real DRAMs keep the weakest cell of billions safe for 64 ms, at any temperature in their range.',
        question: {
          type: 'numeric',
          q: 'A DRAM refreshes 8192 rows evenly within 64 ms. How many microseconds apart are the refresh commands?',
          answer: 7.8125,
          unit: 'µs',
          tolerance: 0.01,
          explain: '64 ms / 8192 = **7.8 µs**. The memory controller sends a refresh command about every 7.8 µs, whatever else is going on.',
        },
      },
    ],
    conclusion:
      'A DRAM cell is read by sharing its small charge with a much larger bit line, which leaves only tens of millivolts for the sense amplifier and destroys the stored level — the sense amplifier writes it back. Leakage slowly drains every stored 1; refresh is nothing but a read and restore of every row, and it must come before the weakest cell drops below the sensing threshold. A larger cell-to-bit-line ratio gives a bigger signal, a lower threshold and more time between refreshes.',
  });

  EL.lab({
    id: 'memory-timing-lab',
    subcategory: 'memory',
    lesson: 'memory-basics',
    title: 'Memory read timing: when to latch the data',
    level: 'intermediate',
    minutes: 20,
    intro:
      'A processor reads a word from an asynchronous SRAM. You will latch the data bus too early and see what the processor gets, find the earliest safe moment, discover that the output-enable path can be the slow one, and then work with a clocked processor to find how many wait states a memory needs at different clock frequencies.',
    objectives: [
      'See that data latched before the access time may be floating or a mix of old and new bits',
      R`Find the earliest safe sampling moment from $t_{AA}$, $t_{OE}$ and the set-up time`,
      'Find the minimum number of wait states for a given clock and memory',
      'Compare a faster clock with a faster memory',
    ],
    equipment: ['Asynchronous SRAM read cycle (address, CS, OE and data bus, bit by bit)', 'Adjustable access times', 'Processor input latch with 5 ns set-up time', 'Processor clock with selectable frequency and wait states'],
    sim: { id: 'memory-timing', params: { mode: 'free', tAA: 55, tOE: 20, tSample: 40 } },
    steps: [
      {
        title: 'Set up the read',
        md: R`Choose **Move the sample**, set $t_{AA}$ = **55 ns**, $t_{OE}$ = **20 ns** and latch the data at **40 ns**. The word being read is 5Eh; the previous read returned C3h.`,
        check: { all: [{ key: 'mode', op: 'eq', value: 'free' }, { key: 'tAA', op: 'eq', value: 55 }, { key: 'tOE', op: 'eq', value: 20 }, { key: 'tSample', op: 'eq', value: 40 }] },
        apply: { mode: 'free', tAA: 55, tOE: 20, tSample: 40 },
        record: [
          { key: 'v40', label: 'Byte the processor reads at 40 ns (decimal)', expect: 67, tolerance: 0 },
          { key: 'vNew', label: 'Byte it should read, 5Eh (decimal)', expect: 94, tolerance: 0 },
        ],
      },
      {
        title: 'Even earlier',
        md: 'Drag the sample line to **10 ns** — before the outputs are switched on.',
        check: (s) => s.mode === 'free' && s.tSample <= 12 && s.verdict === 'float',
        apply: { tSample: 10 },
        question: {
          type: 'mcq',
          q: 'What does the processor latch now?',
          choices: ['Whatever the floating data lines happen to hold — nobody drives them', 'The old word C3h', 'The new word 5Eh', '00h, because the bus is cleared'],
          answer: 0,
          explain: R`$\overline{OE}$ is still high (it falls at 10 ns and the drivers need a few ns to turn on), so the memory's outputs are in Z and the bus floats.`,
        },
      },
      {
        title: 'Find the earliest safe moment',
        md: 'Move the sample line later, 1 ns at a time, until the processor reads 5Eh with a margin of **0 ns or more** (the verdict turns green).',
        check: (s) => s.mode === 'free' && s.tAA === 55 && s.tOE === 20 && s.verdict === 'ok' && s.tSample <= 61,
        apply: { tSample: 60 },
        record: [{ key: 'tEarly', label: 'Earliest safe sampling moment', unit: 'ns', expect: 60, tolerance: 0.02 }],
        question: {
          type: 'mcq',
          q: 'At 56 ns the processor already reads 5Eh, yet the sim calls it unreliable. Why?',
          choices: [
            'The data has only been valid for 1 ns, less than the 5 ns set-up time the processor latch needs',
            'At 56 ns the outputs are still in Z',
            'The access time is measured from the falling edge of OE',
            'The processor needs two samples',
          ],
          answer: 0,
          explain: 'The latch needs its input stable for the set-up time before the sampling moment. Valid at 55 ns + 5 ns set-up gives **60 ns**.',
        },
      },
      {
        title: 'A slow output enable',
        md: R`Set $t_{OE}$ to **55 ns** and look where the data becomes valid now.`,
        check: (s) => s.mode === 'free' && s.tAA === 55 && s.tOE === 55,
        apply: { tOE: 55 },
        record: [{ key: 'tv', label: 'Data valid at', unit: 'ns', expect: 65, tolerance: 0.02 }],
        question: {
          type: 'mcq',
          q: 'Which path now sets the moment the data becomes valid?',
          choices: [R`The output-enable path: $\overline{OE}$ falls at 10 ns, plus $t_{OE}$ = 55 ns`, 'The address path: 55 ns', 'The set-up time of the processor', 'Both paths finish at the same time'],
          answer: 0,
          explain: R`$t_{valid} = \max(55,\ 10 + 55) = 65$ ns. Pulling $\overline{OE}$ low earlier — or a chip with a shorter $t_{OE}$ — would bring it back to 55 ns.`,
        },
      },
      {
        title: 'A clocked processor',
        md: R`Switch to **Clocked processor**. Set the clock to **50 MHz**, $t_{AA}$ = **45 ns**, $t_{OE}$ = **20 ns** and **0** wait states. The processor latches $(1 + w)$ clock periods after the address.`,
        check: { all: [{ key: 'mode', op: 'eq', value: 'clock' }, { key: 'f', op: 'eq', value: 50 }, { key: 'tAA', op: 'eq', value: 45 }, { key: 'tOE', op: 'eq', value: 20 }, { key: 'waits', op: 'eq', value: 0 }] },
        apply: { mode: 'clock', f: 50, tAA: 45, tOE: 20, waits: 0 },
        record: [{ key: 'T50', label: 'Clock period', unit: 'ns', expect: 20, tolerance: 0.01 }],
      },
      {
        title: 'Add wait states',
        md: 'Add wait states one at a time until the read is correct. Use the fewest that work.',
        check: (s) => s.mode === 'clock' && s.f === 50 && s.tAA === 45 && s.correct && s.waits === s.minWaits,
        apply: { waits: 2 },
        record: [
          { key: 'w50', label: 'Wait states needed at 50 MHz', expect: 2, tolerance: 0 },
          { key: 'm50', label: 'Margin', unit: 'ns', expect: 10, tolerance: 0.02 },
          { key: 'r50', label: 'Time from address to latching', unit: 'ns', expect: 60, tolerance: 0.02 },
        ],
      },
      {
        title: 'Double the clock',
        md: 'Change the clock to **100 MHz** and again find the fewest wait states that work.',
        check: (s) => s.mode === 'clock' && s.f === 100 && s.tAA === 45 && s.correct && s.waits === s.minWaits,
        apply: { f: 100, waits: 4 },
        record: [
          { key: 'w100', label: 'Wait states needed at 100 MHz', expect: 4, tolerance: 0 },
          { key: 'r100', label: 'Time from address to latching', unit: 'ns', expect: 50, tolerance: 0.02 },
        ],
        question: {
          type: 'mcq',
          q: 'The clock is twice as fast. What happened to the time a memory read takes?',
          choices: ['It only dropped from 60 to 50 ns — the memory, not the clock, sets the pace', 'It halved to 30 ns', 'It stayed exactly the same', 'It became longer'],
          answer: 0,
          explain: 'The read cannot finish before the data is valid at 45 ns plus 5 ns set-up. A faster clock only lets the processor latch closer to that moment, so it needs more wait states.',
        },
      },
      {
        title: 'A faster memory',
        md: R`Keep 100 MHz and fit a faster chip: $t_{AA}$ = **35 ns**. Find the fewest wait states again.`,
        check: (s) => s.mode === 'clock' && s.f === 100 && s.tAA === 35 && s.correct && s.waits === s.minWaits,
        apply: { tAA: 35, waits: 3 },
        record: [{ key: 'w35', label: 'Wait states needed', expect: 3, tolerance: 0 }],
      },
      {
        title: 'The rule',
        md: R`The number of wait states is $w = \lceil (t_{valid} + t_{su}) / T \rceil - 1$.`,
        question: {
          type: 'numeric',
          q: R`A processor runs at 80 MHz ($T$ = 12.5 ns) and needs 5 ns set-up time; the memory's data is valid 70 ns after the address. How many wait states are needed?`,
          answer: 5,
          tolerance: 0,
          explain: R`$(70 + 5) / 12.5 = 6$ periods exactly, so $w = 6 - 1 = $ **5** wait states (with 0 ns margin — a designer would want a little more).`,
        },
      },
    ],
    conclusion:
      'Read data is only guaranteed after the slower of two paths — the address access time and the output-enable time — and the processor needs it stable for its set-up time before it latches. Latch earlier and you get a floating bus or a mix of old and new bits. With a clocked processor the memory read takes a whole number of clock periods; a faster clock does not make a slow memory faster, it just needs more wait states.',
  });
})();
