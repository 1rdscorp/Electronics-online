/* Digital → Computer design — lesson: Building a simple processor (EO-8) */
(function () {
  'use strict';
  const S = EL.fsmKit.svg;

  /* ------------------------------------------------------------------ figures */
  const box = (x, y, w, h, title, sub, o = {}) =>
    S.rect(x, y, w, h, { r: 7, col: o.col || 'var(--c-ink)', fill: o.fill, dash: o.dash, w: o.w }) +
    S.text(x + w / 2, y + (sub ? h / 2 - 3 : h / 2 + 4), title, { anchor: 'middle', size: o.size || 12.5, w: 700, col: o.tcol }) +
    (sub ? S.text(x + w / 2, y + h / 2 + 13, sub, { anchor: 'middle', size: 10.5, w: 500, col: 'var(--c-muted)' }) : '');
  const small = (x, y, w, h, t, col) => S.rect(x, y, w, h, { r: 4, w: 1.4, col: col || 'var(--c-ink)' }) + S.text(x + w / 2, y + h / 2 + 4, t, { anchor: 'middle', size: 11, w: 700, mono: true });
  const ctl = { col: 'var(--c-warn)', dash: '5 4', w: 1.6 };

  /** The stored-program computer: control unit + datapath, buses, memory with program and data, I/O. */
  function storedProgramSvg(narrow) {
    if (!narrow) {
      let s = S.open(700, 300, 'Block diagram of a stored-program computer: a processor made of a control unit and a datapath, connected by an address bus and a data bus to one memory that holds both the program and the data, and to input/output');
      s += S.rect(12, 14, 392, 272, { r: 10, dash: '6 4', w: 1.4, col: 'var(--c-muted)', fill: 'none' });
      s += S.text(24, 34, 'Processor (CPU)', { size: 12.5, w: 700, col: 'var(--c-muted)' });
      s += box(28, 62, 128, 92, 'Control unit', 'decodes IR,', { col: 'var(--c-warn)' });
      s += S.text(92, 136, 'sequences steps', { anchor: 'middle', size: 10.5, w: 500, col: 'var(--c-muted)' });
      // datapath
      s += S.rect(186, 46, 204, 226, { r: 8, col: 'var(--c-digital)' });
      s += S.text(198, 66, 'Datapath', { size: 12.5, w: 700, col: 'var(--c-digital)' });
      s += small(200, 78, 54, 26, 'PC') + small(262, 78, 54, 26, 'IR') + small(324, 78, 54, 26, 'MDR');
      s += small(200, 114, 54, 26, 'SP') + small(262, 114, 116, 26, 'R0 – R3');
      s += '<polygon points="226,164 352,164 338,214 304,214 289,200 274,214 240,214" style="fill:var(--c-panel);stroke:var(--c-ink);stroke-width:1.6"/>';
      s += S.text(289, 194, 'ALU', { anchor: 'middle', size: 12.5, w: 700 });
      s += small(200, 232, 70, 26, 'flags') + S.text(330, 249, 'N Z C V', { anchor: 'middle', size: 10.5, w: 600, mono: true, col: 'var(--c-muted)' });
      // control signals and status
      s += S.arrow([[156, 92], [186, 92]], ctl);
      s += S.arrow([[186, 128], [156, 128]], ctl);
      s += S.text(92, 178, 'control signals →', { anchor: 'middle', size: 10.5, w: 600, col: 'var(--c-warn)' });
      s += S.text(92, 194, '← opcode, flags', { anchor: 'middle', size: 10.5, w: 600, col: 'var(--c-warn)' });
      // buses
      s += S.arrow([[390, 100], [468, 100]], { w: 3, col: 'var(--c-digital)' });
      s += S.text(429, 92, 'address', { anchor: 'middle', size: 10.5, w: 700, col: 'var(--c-digital)' });
      s += S.arrow([[390, 176], [468, 176]], { w: 3, col: 'var(--c-digital)' });
      s += S.arrow([[468, 186], [390, 186]], { w: 3, col: 'var(--c-digital)' });
      s += S.text(429, 170, 'data', { anchor: 'middle', size: 10.5, w: 700, col: 'var(--c-digital)' });
      // memory
      s += S.rect(468, 30, 130, 256, { r: 8 });
      s += S.text(533, 50, 'Memory', { anchor: 'middle', size: 12.5, w: 700 });
      s += S.rect(480, 60, 106, 98, { r: 5, w: 1.2, col: 'var(--c-digital)', fill: 'none' });
      s += S.text(533, 98, 'program', { anchor: 'middle', size: 11.5, w: 700, col: 'var(--c-digital)' });
      s += S.text(533, 115, 'instructions', { anchor: 'middle', size: 10.5, w: 500, col: 'var(--c-muted)' });
      s += S.text(533, 129, 'as numbers', { anchor: 'middle', size: 10.5, w: 500, col: 'var(--c-muted)' });
      s += S.rect(480, 166, 106, 76, { r: 5, w: 1.2, col: 'var(--c-good)', fill: 'none' });
      s += S.text(533, 200, 'data', { anchor: 'middle', size: 11.5, w: 700, col: 'var(--c-good)' });
      s += S.text(533, 216, 'variables, results', { anchor: 'middle', size: 10.5, w: 500, col: 'var(--c-muted)' });
      s += S.text(533, 266, 'same words, same bus', { anchor: 'middle', size: 10, w: 600, col: 'var(--c-muted)' });
      // I/O
      s += S.line([[598, 100], [620, 100]], { w: 2.4, col: 'var(--c-digital)' });
      s += S.line([[598, 180], [620, 180]], { w: 2.4, col: 'var(--c-digital)' });
      s += box(620, 72, 72, 136, 'I/O', 'switches,', { size: 12.5 });
      s += S.text(656, 168, 'LEDs,', { anchor: 'middle', size: 10.5, w: 500, col: 'var(--c-muted)' });
      s += S.text(656, 182, 'display', { anchor: 'middle', size: 10.5, w: 500, col: 'var(--c-muted)' });
      return s + '</svg>';
    }
    let s = S.open(360, 520, 'Block diagram of a stored-program computer, drawn top to bottom: processor, buses, memory with program and data, and input/output');
    s += S.rect(8, 8, 344, 262, { r: 10, dash: '6 4', w: 1.4, col: 'var(--c-muted)', fill: 'none' });
    s += S.text(18, 28, 'Processor (CPU)', { size: 12.5, w: 700, col: 'var(--c-muted)' });
    s += box(18, 46, 116, 84, 'Control unit', 'decodes IR,', { col: 'var(--c-warn)' });
    s += S.text(76, 112, 'sequences steps', { anchor: 'middle', size: 10.5, w: 500, col: 'var(--c-muted)' });
    s += S.arrow([[134, 72], [160, 72]], ctl);
    s += S.arrow([[160, 104], [134, 104]], ctl);
    s += S.text(76, 156, 'control signals →', { anchor: 'middle', size: 10.5, w: 600, col: 'var(--c-warn)' });
    s += S.text(76, 172, '← opcode, flags', { anchor: 'middle', size: 10.5, w: 600, col: 'var(--c-warn)' });
    s += S.rect(160, 36, 184, 224, { r: 8, col: 'var(--c-digital)' });
    s += S.text(170, 55, 'Datapath', { size: 12.5, w: 700, col: 'var(--c-digital)' });
    s += small(170, 66, 50, 26, 'PC') + small(226, 66, 50, 26, 'IR') + small(282, 66, 52, 26, 'MDR');
    s += small(170, 100, 50, 26, 'SP') + small(226, 100, 108, 26, 'R0 – R3');
    s += '<polygon points="196,142 318,142 304,190 272,190 257,176 242,190 210,190" style="fill:var(--c-panel);stroke:var(--c-ink);stroke-width:1.6"/>';
    s += S.text(257, 170, 'ALU', { anchor: 'middle', size: 12.5, w: 700 });
    s += small(170, 220, 62, 26, 'flags') + S.text(292, 237, 'N Z C V', { anchor: 'middle', size: 10.5, w: 600, mono: true, col: 'var(--c-muted)' });
    s += S.arrow([[110, 270], [110, 326]], { w: 3, col: 'var(--c-digital)' });
    s += S.text(118, 296, 'address', { size: 10.5, w: 700, col: 'var(--c-digital)' });
    s += S.arrow([[226, 270], [226, 326]], { w: 3, col: 'var(--c-digital)' });
    s += S.arrow([[238, 326], [238, 270]], { w: 3, col: 'var(--c-digital)' });
    s += S.text(246, 296, 'data', { size: 10.5, w: 700, col: 'var(--c-digital)' });
    s += S.rect(14, 326, 226, 186, { r: 8 });
    s += S.text(26, 346, 'Memory', { size: 12.5, w: 700 });
    s += S.rect(26, 356, 202, 66, { r: 5, w: 1.2, col: 'var(--c-digital)', fill: 'none' });
    s += S.text(127, 382, 'program', { anchor: 'middle', size: 11.5, w: 700, col: 'var(--c-digital)' });
    s += S.text(127, 400, 'instructions as numbers', { anchor: 'middle', size: 10.5, w: 500, col: 'var(--c-muted)' });
    s += S.rect(26, 430, 202, 56, { r: 5, w: 1.2, col: 'var(--c-good)', fill: 'none' });
    s += S.text(127, 454, 'data', { anchor: 'middle', size: 11.5, w: 700, col: 'var(--c-good)' });
    s += S.text(127, 471, 'variables, results', { anchor: 'middle', size: 10.5, w: 500, col: 'var(--c-muted)' });
    s += S.text(127, 503, 'same words, same bus', { anchor: 'middle', size: 10, w: 600, col: 'var(--c-muted)' });
    s += S.line([[240, 360], [262, 360]], { w: 2.4, col: 'var(--c-digital)' });
    s += box(262, 334, 84, 106, 'I/O', 'switches,');
    s += S.text(304, 416, 'LEDs, display', { anchor: 'middle', size: 10, w: 500, col: 'var(--c-muted)' });
    return s + '</svg>';
  }

  /** von Neumann (one memory, one bus) beside Harvard (two memories, two buses). */
  function vonNeumannHarvardSvg(narrow) {
    const cpu = (x, y) => box(x, y, 92, 60, 'CPU', null, { col: 'var(--c-digital)' });
    const bus = (x1, y1, x2, y2, t, tx, ty, anchor) =>
      S.arrow([[x1, y1], [x2, y2]], { w: 2.6, col: 'var(--c-digital)' }) + S.arrow([[x2, y2 + 10], [x1, y1 + 10]], { w: 2.6, col: 'var(--c-digital)' }) +
      S.text(tx, ty, t, { anchor: anchor || 'middle', size: 10.5, w: 600, col: 'var(--c-muted)' });
    const vn = (ox, oy) =>
      S.text(ox, oy + 14, 'von Neumann', { size: 13, w: 700 }) +
      cpu(ox, oy + 50) + bus(ox + 92, oy + 70, ox + 170, oy + 70, 'one bus', ox + 131, oy + 60) +
      box(ox + 170, oy + 34, 120, 92, 'Memory', 'program + data') +
      S.text(ox, oy + 150, 'fetch and data access take turns', { size: 11, w: 500, col: 'var(--c-muted)' });
    const hv = (ox, oy) =>
      S.text(ox, oy + 14, 'Harvard', { size: 13, w: 700 }) +
      cpu(ox, oy + 50) +
      bus(ox + 92, oy + 54, ox + 170, oy + 40, 'instructions', ox + 131, oy + 32) +
      bus(ox + 92, oy + 86, ox + 170, oy + 106, 'data', ox + 131, oy + 120) +
      box(ox + 170, oy + 22, 120, 40, 'Program memory') + box(ox + 170, oy + 92, 120, 40, 'Data memory') +
      S.text(ox, oy + 150, 'fetch and data access at the same time', { size: 11, w: 500, col: 'var(--c-muted)' });
    if (!narrow) return S.open(700, 170, 'Two ways to connect memory: von Neumann with one memory and one bus for program and data, Harvard with separate program and data memories and buses') + vn(14, 6) + hv(380, 6) + '</svg>';
    return S.open(360, 350, 'von Neumann with one memory and one bus, above Harvard with separate program and data memories') + vn(20, 4) + hv(20, 180) + '</svg>';
  }

  const ADD_LISTING = [
    '; Add two numbers from memory and show the sum',
    '        LD   R0, first   ; R0 ← M[first]',
    '        LD   R1, second  ; R1 ← M[second]',
    '        ADD  R0, R1      ; R0 ← R0 + R1',
    '        ST   R0, sum     ; M[sum] ← R0',
    '        ST   R0, DISP    ; show it on the display',
    '        HLT',
    'first:  .byte 23',
    'second: .byte 42',
    'sum:    .byte 0',
  ].join('\n');

  EL.lesson({
    id: 'simple-processor',
    subcategory: 'computer',
    title: 'Building a simple processor',
    summary: 'The stored-program idea, von Neumann and Harvard memory, how a control unit and a datapath make a computer, the fetch–decode–execute cycle written in register transfers, and why multi-cycle control trades CPI for a shorter clock period — all on EO-8, the course’s own 8-bit processor.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Explain the stored-program idea and the difference between von Neumann and Harvard memory organization',
      'Name the registers of a simple processor (PC, IR, MDR, SP, general registers, flags) and what each one holds',
      'Write the fetch, decode and execute steps of an instruction as register transfers, cycle by cycle',
      'Compare single-cycle and multi-cycle control and compute execution time from the instruction count, the CPI and the clock period',
      'Run, step and read a program in the EO-8 CPU simulator',
    ],
    references: [
      { book: 'mano', where: 'Chapter 8, sections 8-7 to 8-9 (single-cycle and multiple-cycle hardwired control of a simple computer)' },
      { book: 'hwang', where: 'Chapter 12, building a general-purpose microprocessor: instruction set, datapath and control unit' },
      { book: 'brown', where: 'Chapter 7, section 7.2 (a simple processor built from registers, a bus and a control circuit)' },
      { book: 'kleitz', where: 'Chapter 17, Microprocessor Fundamentals (17-3 Internal Architecture of a Microprocessor, 17-4 Instruction Execution within a Microprocessor)' },
      { book: 'maini', where: 'Chapter 13, Microprocessors (13.1 to 13.3)' },
    ],
    tags: ['processor', 'CPU', 'stored program', 'von Neumann', 'Harvard', 'instruction cycle', 'fetch decode execute', 'CPI', 'single-cycle', 'multi-cycle', 'EO-8'],
    blocks: [
      {
        type: 'text',
        md:
          'A pocket calculator does one operation each time you press a key: *you* are its control unit, deciding what happens next. A washing machine goes further and follows a fixed sequence wired into its controller. A **processor** goes one step further still: the list of operations is itself stored in memory, as numbers, right next to the data it works on. Change those numbers and the same hardware does a completely different job.\n\n' +
          'That is the [[stored-program computer|stored-program idea]], and it is why one chip can run a spreadsheet today and a game tomorrow. In this lesson you put together the pieces from earlier lessons — [register transfers](#lesson-register-transfers), a [datapath with an ALU](#lesson-datapath-alu), a [control unit](#lesson-control-unit), [memory](#lesson-memory-basics) and a [counter](#lesson-counters) that becomes the program counter — into a complete small computer, and you watch it run.',
      },
      { type: 'text', md: '## The stored-program computer' },
      { type: 'figure', svg: storedProgramSvg(false), svgNarrow: storedProgramSvg(true), caption: 'A stored-program computer. The control unit decides which register transfers happen in each clock cycle; the datapath carries them out; memory holds the program and the data as words of the same kind.' },
      {
        type: 'text',
        md:
          'Every stored-program computer has the same three parts:\n\n' +
          '* **Memory** holds the program and the data. Both are just [[word|words]]: a byte such as `91` might be an instruction or a number, and only the way the processor uses it decides which.\n' +
          '* The **[[datapath]]** — registers, the ALU, buses and multiplexers — performs register transfers such as `R0 ← R0 + R1`.\n' +
          '* The **control unit** decides *which* transfers happen in each clock cycle. It reads the current instruction and the status flags and drives the control signals: register loads, multiplexer selects, the ALU function, memory read and write.\n\n' +
          'Two registers tie them together. The [[program counter]] (PC) holds the [[address]] of the next instruction; the [[instruction register]] (IR) holds the instruction being carried out, so the control unit can see it.',
      },
      { type: 'figure', svg: vonNeumannHarvardSvg(false), svgNarrow: vonNeumannHarvardSvg(true), caption: 'Where the program lives. One shared memory (von Neumann) or separate program and data memories (Harvard).' },
      {
        type: 'compare',
        items: [
          { title: 'von Neumann', md: 'One memory and one bus for instructions *and* data ([[von Neumann architecture]]).\n\n* Simple, flexible: any byte can be code or data, and a program can be loaded like any other data.\n* An instruction fetch and a data access cannot happen in the same cycle — they take turns on the bus.\n* Used by most general-purpose computers, at least at the level of main memory, and by EO-8.' },
          { title: 'Harvard', md: 'Separate program and data memories with their own buses ([[Harvard architecture]]).\n\n* The next instruction can be fetched while the current one reads or writes data.\n* Instruction and data words can even have different widths.\n* Common in small microcontrollers and signal processors; fast processors use separate instruction and data *caches* in front of one main memory.' },
        ],
      },
      { type: 'text', md: '## Meet EO-8' },
      {
        type: 'text',
        md:
          'To make all this concrete, the course uses **EO-8**, a small 8-bit processor designed for these lessons. It is small enough that you can see every register and every bus in the simulator, yet it runs real programs: loops, subroutines, input and output. Its data words and its addresses are both 8 bits wide, so it can address 256 bytes of memory.',
      },
      {
        type: 'table',
        head: ['Register', 'Width', 'What it holds'],
        rows: [
          ['PC', '8 bits', 'address of the next byte to fetch; starts at 00'],
          ['IR', '8 bits', 'the first byte (the [[opcode]]) of the instruction being executed'],
          ['MDR', '8 bits', 'the second byte of a two-byte instruction: a constant, an address or a branch offset'],
          ['R0 – R3', '8 bits each', 'general-purpose registers for data'],
          ['SP', '8 bits', 'the [[stack pointer]]: address of the last item pushed; starts at F0'],
          ['N Z C V', '1 bit each', 'flags: result **N**egative, result **Z**ero, **C**arry (or borrow), signed o**V**erflow'],
        ],
        caption: 'The registers of EO-8. All arithmetic is done in registers; memory is reached only by load and store instructions.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'EO-8’s memory map',
        md: 'Programs start at address `00`. The top of the [[memory map]] is used for input and output: reading address `F0` gives the eight switches, a byte written to `F1` lights the eight LEDs, and a byte written to `F2` appears on the two-digit display. Because I/O looks like memory, the same load and store instructions do both jobs.',
      },
      { type: 'text', md: '## The instruction cycle' },
      {
        type: 'text',
        md:
          'However complicated a program is, the processor only ever repeats one loop, the [[instruction cycle]]: **fetch** the next instruction, **decode** it, **execute** it, and start again. Watch a short load, add and store program go around that loop, one clock cycle at a time. Follow the PC’s value out to memory and the instruction byte back into IR.',
      },
      { type: 'sim', id: 'instruction-cycle', params: { program: 'load-add-store' }, caption: 'Each clock cycle performs one small register transfer. Try the loop program too: a branch is just an instruction that loads a new value into the PC.' },
      {
        type: 'steps',
        title: 'One instruction, cycle by cycle (EO-8)',
        items: [
          { title: 'Fetch', md: '`IR ← M[PC], PC ← PC + 1`. The PC addresses memory, the byte there is loaded into IR, and the PC moves on to the next byte. Every instruction starts with exactly this cycle.' },
          { title: 'Decode', md: 'The control unit looks at the [[opcode]] in IR and chooses the steps that follow. If the instruction has a second byte, it is fetched in the same cycle: `MDR ← M[PC], PC ← PC + 1`. A conditional branch also tests its flag here.' },
          { title: 'Execute', md: 'The real work: an ALU operation such as `R0 ← R0 + R1` (which also updates the flags), or a memory step such as `R0 ← M[MDR]` or `M[MDR] ← R1`, or a jump `PC ← MDR`.' },
          { title: 'Back to fetch', md: 'The PC already points at the next instruction — or at the jump target — so the next cycle is a fetch again. The loop only stops at `HLT`.' },
        ],
      },
      {
        type: 'table',
        head: ['Instruction', 'Cycle 2 (decode)', 'Cycle 3 and later', 'Cycles'],
        rows: [
          ['`ADD R0, R1`', 'decode', '`R0 ← R0 + R1`, flags', '3'],
          ['`ADD R0, #3`', '`MDR ← M[PC], PC ← PC + 1`', '`R0 ← R0 + MDR`, flags', '3'],
          ['`LD R0, x`', '`MDR ← M[PC], PC ← PC + 1`', '`R0 ← M[MDR]`', '3'],
          ['`ST R1, y`', '`MDR ← M[PC], PC ← PC + 1`', '`M[MDR] ← R1`', '3'],
          ['`JMP a`', '`MDR ← M[PC], PC ← PC + 1`', '`PC ← MDR`', '3'],
          ['`BNE back` (Z = 0)', 'test Z; `MDR ← M[PC], PC ← PC + 1`', '`PC ← PC + MDR`', '3'],
          ['`BNE back` (Z = 1)', 'test Z; `MDR ← M[PC], PC ← PC + 1`', '— (done)', '2'],
          ['`HLT`', 'stop the clock', '—', '2'],
        ],
        caption: 'Cycle 1 of every instruction is the fetch `IR ← M[PC], PC ← PC + 1`. The table shows what follows on EO-8.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'EO-8 has just fetched the opcode of `LD R0, x` from address `07`. What do PC and IR hold at the end of that fetch cycle?',
          choices: ['PC = 08, IR = the opcode of LD R0, x', 'PC = 07, IR = the opcode of LD R0, x', 'PC = 09, IR = the address of x', 'PC = 08, IR = the address of x'],
          answer: 0,
          explain: 'The fetch is `IR ← M[PC], PC ← PC + 1`: IR receives the byte at 07 (the opcode) and PC moves on to 08, where the address byte waits. The decode cycle then reads that byte into MDR and moves PC to 09.',
        },
      },
      { type: 'text', md: '## A first program' },
      {
        type: 'text',
        md:
          'Here is a complete EO-8 program in [[assembly language]]. Each line is one instruction: a mnemonic such as `LD` and its operands. The [[assembler]] translates it into [[machine code]] — the bytes that go into memory — and works out the address of each label (`first`, `second`, `sum`) for you.',
      },
      { type: 'code', lang: 'asm', code: ADD_LISTING, mark: [4], caption: 'add.asm — the sum 23 + 42 = 65 ends up in `sum` and on the display (as 41 hex). Line 4 is the only instruction that uses the ALU.' },
      {
        type: 'text',
        md:
          'The assembled program is ten bytes: `10 0A 11 0B 91 14 0C 14 F2 00`, followed by the three data bytes `17 2A 00` at addresses `0A`–`0C`. Notice that `14` appears twice: it is the opcode of `ST R0, a` and the next byte says *which* address. Load it into the simulator below and clock it one cycle at a time.',
      },
      { type: 'sim', id: 'cpu-sim', params: { program: 'add', panels: ['datapath', 'registers'], mode: 'cycle' }, caption: 'The EO-8 simulator with the add program. **Clock** does one cycle, **Step** one instruction; the panel under the datapath gives the register transfer of the coming cycle and its control signals. Open the full simulator to edit the program.' },
      {
        type: 'steps',
        title: 'Walk through it',
        items: [
          { title: 'Clock once', md: 'The fetch: the address bus carries `00`, the data bus brings back `10`, and IR loads it at the clock edge. PC becomes `01`.' },
          { title: 'Clock again', md: 'The decode cycle reads the second byte, `0A` (the address of `first`), into MDR. PC becomes `02`.' },
          { title: 'Clock a third time', md: 'The memory cycle puts MDR on the address bus and loads `M[0A] = 17` into R0. The first instruction took three cycles.' },
          { title: 'Finish', md: 'Press **Finish**: the program stops at `HLT` after **17 cycles** and **6 instructions**, and the display shows `41` (65 in decimal).' },
        ],
      },
      { type: 'text', md: '## Single-cycle or multi-cycle control?' },
      {
        type: 'text',
        md:
          'EO-8 spends two to four clock cycles on each instruction. Why not do a whole instruction in *one* cycle? You can, and that design is called a [[single-cycle processor]]. But two things get in the way:\n\n' +
          '* **The clock period must fit the slowest instruction.** In one cycle, a `CALL` has to fetch its opcode, fetch its address, update SP and write the stack — all in a row. Simple instructions such as `ADD R0, R1` then waste most of every long cycle.\n' +
          '* **No piece of hardware can be used twice in one cycle.** A single-cycle machine that fetches an instruction and loads data in the same cycle needs two memories (Harvard style), a separate adder for `PC + 1`, and so on.\n\n' +
          'A [[multi-cycle processor]] chops every instruction into short steps of similar length and gives each step one clock cycle. One memory and one ALU are reused in different cycles, and simple instructions finish in fewer cycles than complicated ones. The price is that an instruction now takes several cycles: the average number is the [[CPI]], *cycles per instruction*.',
      },
      {
        type: 'formula',
        tex: 'T = N \\cdot CPI \\cdot t_{clk} = \\frac{N \\cdot CPI}{f_{clk}}',
        caption: 'Execution time of a program',
        where: [['T', 'time to run the program (s)'], ['N', 'number of instructions executed (not the number of lines in the listing: a loop counts every pass)'], ['CPI', 'average clock cycles per instruction'], ['t_{clk}', 'clock period (s); $f_{clk} = 1/t_{clk}$ is the clock frequency (Hz)']],
      },
      {
        type: 'formula',
        tex: 'CPI = \\frac{\\text{clock cycles}}{N} = \\frac{\\sum N_i \\cdot CPI_i}{N}',
        caption: 'Average CPI from an instruction mix',
        where: [['N_i', 'number of executed instructions of class i'], ['CPI_i', 'cycles one instruction of class i takes']],
      },
      {
        type: 'example',
        title: 'Single-cycle or multi-cycle EO-8?',
        problem: 'A program executes $N = 400$ instructions: 250 ALU instructions (3 cycles each), 100 loads and stores (3 cycles), 30 taken branches (3 cycles) and 20 branches not taken (2 cycles). A memory access takes 20 ns, an ALU step 12 ns and a decode step 6 ns. The multi-cycle clock period is set by the slowest step; a single-cycle version would need 66 ns for its slowest instruction (`CALL`: three memory accesses and one decode step in a row). Which is faster, and by how much?',
        steps: [
          'Clock cycles on the multi-cycle machine: $250 \\cdot 3 + 100 \\cdot 3 + 30 \\cdot 3 + 20 \\cdot 2 = 750 + 300 + 90 + 40 = 1180$.',
          'Average: $CPI = 1180 / 400 = 2.95$.',
          'The slowest step is the memory access, so $t_{clk} = 20 \\text{ ns}$ and $T_{multi} = 1180 \\cdot 20 \\text{ ns} = 23.6\\ \\mu\\text{s}$.',
          'Single-cycle: $CPI = 1$, $t_{clk} = 66 \\text{ ns}$, so $T_{single} = 400 \\cdot 66 \\text{ ns} = 26.4\\ \\mu\\text{s}$.',
          'Ratio: $26.4 / 23.6 \\approx 1.12$.',
        ],
        answer: 'The multi-cycle machine is about **1.12 times faster** (23.6 µs against 26.4 µs), and it needs only one memory and one ALU.',
      },
      {
        type: 'text',
        md: 'Try the trade-off yourself. Slow memory makes every fetch expensive in both designs; a slow ALU stretches the multi-cycle clock for *every* step, even memory steps. Watch how the hatched (wasted) time moves.',
      },
      { type: 'sim', id: 'cpi-timing', params: { program: 'sum-array' }, caption: 'Clock period, CPI and run time for real EO-8 programs. The single-cycle clock is set by the slowest instruction in the whole instruction set, not just by the ones this program uses.' },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A program executes 2000 instructions with an average CPI of 2.5 on a 40 MHz clock. How long does it run?',
          answer: 125,
          unit: 'µs',
          tolerance: 0.01,
          calc: '2000*2.5/40e6',
          explain: '$T = N \\cdot CPI / f_{clk} = 2000 \\cdot 2.5 / (40 \\times 10^{6}) = 125\\ \\mu\\text{s}$.',
        },
      },
      {
        type: 'reveal',
        title: 'Can a processor get CPI ≈ 1 *and* a short clock?',
        md: 'Yes — by overlapping the steps of different instructions. While one instruction executes, the next can already be decoded and the one after that fetched. This is **pipelining**, the subject of [Pipelining, RISC and CISC](#lesson-pipelining). It keeps the short clock of the multi-cycle design, but in the best case finishes one instruction every cycle.',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the books',
        md: 'Mano builds a small computer in chapter 8 and shows both a single-cycle and a multiple-cycle hardwired control for it. Hwang designs a general-purpose microprocessor, from instruction set to control unit, in chapter 12. Brown’s section 7.2 shows a simpler processor built around a bus. EO-8 is a different design, but the ideas carry over directly.',
      },
      {
        type: 'keypoints',
        items: [
          'A stored-program computer keeps its instructions in memory as numbers, next to the data. von Neumann machines share one memory and bus; Harvard machines have separate program and data memories.',
          'The control unit decides which register transfers happen in each cycle; the datapath (registers, ALU, buses) performs them.',
          'PC holds the address of the next instruction, IR the instruction being executed; EO-8 adds MDR for the second byte, SP for the stack, R0–R3 and the flags N Z C V.',
          'Every instruction starts with the fetch `IR ← M[PC], PC ← PC + 1`, then decode, then execute (and perhaps a memory step).',
          'Single-cycle control: CPI = 1, but the clock period must fit the slowest instruction. Multi-cycle control: a short clock set by the slowest step, CPI > 1.',
          'Execution time $T = N \\cdot CPI \\cdot t_{clk}$, where N counts executed instructions.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'What does the *stored-program* idea say?',
        choices: ['The program is kept in memory as numbers, just like the data, so it can be changed without changing the hardware', 'The program is wired into the control unit and cannot be changed', 'Programs are stored on disk and never copied into memory', 'Only data is stored in memory; instructions come from the keyboard'],
        answer: 0,
        explain: 'Instructions are encoded as words and stored in memory. The processor fetches and executes them one by one, so new software means new numbers in memory, not new hardware.',
      },
      {
        type: 'tf',
        q: 'In a Harvard architecture the processor can fetch the next instruction in the same clock cycle as it reads a data word.',
        answer: true,
        explain: 'Program and data memories have separate buses, so both accesses can happen at once. In a von Neumann machine they take turns on the one bus.',
      },
      {
        type: 'match',
        q: 'Match each EO-8 register with what it holds.',
        pairs: [['PC', 'address of the next byte to fetch'], ['IR', 'opcode of the current instruction'], ['MDR', 'second byte of the instruction'], ['SP', 'address of the last item pushed']],
        explain: 'PC and SP hold addresses; IR and MDR hold the two bytes of the instruction being executed.',
      },
      {
        type: 'order',
        q: 'Put the cycles of `LD R0, x` on EO-8 in order.',
        items: ['`IR ← M[PC], PC ← PC + 1`', 'decode; `MDR ← M[PC], PC ← PC + 1`', '`R0 ← M[MDR]`', 'fetch of the next instruction'],
        explain: 'Fetch the opcode, then in the decode cycle fetch the address byte into MDR, then use MDR as the address to load R0. After three cycles the next fetch begins.',
      },
      {
        type: 'numeric',
        q: 'How many clock cycles does EO-8 need for this program?\n\n```asm\n        LD   R0, #9\n        ADD  R0, R0\n        ST   R0, DISP\n        HLT\n```',
        answer: 11,
        tolerance: 0,
        calc: { expr: '3+3+3+2', label: 'LD, ADD and ST take 3 cycles each, HLT 2' },
        explain: '`LD R0, #9`, `ADD R0, R0` and `ST R0, DISP` take 3 cycles each, `HLT` takes 2: $3 + 3 + 3 + 2 = 11$.',
      },
      {
        type: 'mcq',
        q: 'In a single-cycle processor, what sets the clock period?',
        choices: ['The slowest instruction in the instruction set', 'The fastest instruction', 'The average instruction of the program that is running', 'The slowest single step, such as one memory access'],
        answer: 0,
        explain: 'Every instruction must finish in one cycle, so the cycle must be long enough for the slowest one. The slowest single step sets the clock of a *multi-cycle* design.',
      },
      {
        type: 'multi',
        q: 'Which statements about multi-cycle control are true?',
        choices: ['Different instructions can take different numbers of clock cycles', 'One memory and one ALU can be shared between the steps of an instruction', 'Its CPI is always exactly 1', 'Its clock period is set by the slowest step rather than the slowest instruction'],
        answer: [0, 1, 3],
        explain: 'Multi-cycle control spreads each instruction over several short cycles, so CPI is greater than 1, and hardware can be reused in different cycles.',
      },
      {
        type: 'numeric',
        q: 'A program runs 1500 instructions with CPI = 3.2 on a processor clocked at 80 MHz. How long does it take?',
        answer: 60,
        unit: 'µs',
        tolerance: 0.01,
        calc: '1500*3.2/80e6',
        explain: '$T = N \\cdot CPI / f_{clk} = 1500 \\cdot 3.2 / (80 \\times 10^{6}) = 60\\ \\mu\\text{s}$.',
      },
      { type: 'gen', exercise: 'cpu-exec-time' },
      { type: 'gen', exercise: 'cpu-cycle-count' },
    ],
  });
})();
