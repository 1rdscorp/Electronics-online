/* Guided labs on the EO-8 CPU simulator (cpu-sim):
 *   fetch-execute-lab     — clock the "add" example one micro-step at a time (lesson simple-processor)
 *   cpu-loop-lab          — measure how the cycle count of a loop grows with the loop count (lesson simple-processor)
 *   subroutine-stack-lab  — follow CALL, PUSH, POP and RET on the stack (lesson instruction-sets)
 * Checks read cpu-sim's state(): program, pc, ir, mdr, sp, regs, cycles, instructions, halted, display, mem[].
 * Every "Do it for me" is a cpu-sim set() patch: {program | source, reset, clock, step, finish, breakpoints}.
 * All readings are typed in decimal (the registers panel shows a dec column).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const C = EL.cpu;

  /* ============================================================ lab 1: fetch and execute */
  const ADD = 'add';
  const isAdd = (s) => s.program === ADD;

  EL.lab({
    id: 'fetch-execute-lab',
    subcategory: 'computer',
    lesson: 'simple-processor',
    title: 'Fetch, decode, execute: one clock at a time',
    level: 'intermediate',
    minutes: 25,
    intro:
      'In this lab you drive the EO-8 processor by hand. Each press of **Clock** carries out one micro-step: one register transfer, shown on the datapath and written out in RTL above it. You follow a six-instruction program that adds two numbers from memory, read the registers after each step, and finally measure the clock cycles, the instruction count and the CPI of the whole program.',
    objectives: [
      'Follow the fetch, decode and execute steps of an instruction on the datapath',
      'Read PC, IR, MDR and the general registers after each clock cycle',
      'Count the clock cycles of different instructions and work out the CPI of a program',
      'Find the execution time from the instruction count, the CPI and the clock period',
    ],
    equipment: ['EO-8 CPU simulator with the “Add two numbers” example', 'Calculator'],
    sim: { id: 'cpu-sim', params: { program: ADD, panels: ['code', 'datapath', 'registers'], mode: 'cycle' } },
    steps: [
      {
        title: 'Load the program',
        md: 'The simulator holds the example **Add two numbers** (choose it from *Examples* if you changed it). Its first two instructions load the bytes stored at the labels `first` (23) and `second` (42). Press **Reset**: PC = 00 and the cycle counter is 0.\n\nIn a narrow window the toolbar shows only icons; point at (or long-press) one to see its name. From the left: Reset (circular arrow), Clock (square wave), Step, Run (triangle) and Finish (double triangle).',
        check: (s) => isAdd(s) && s.cycles === 0 && s.pc === 0,
        apply: { program: ADD, reset: true },
      },
      {
        title: 'Clock 1: fetch',
        md: 'Press **Clock** once. The RTL line read `IR ← M[PC], PC ← PC + 1`: the first byte of `LD R0, first` traveled from memory into the instruction register, and the PC moved on. Look at the highlighted paths on the datapath.',
        check: (s) => isAdd(s) && s.cycles === 1 && s.ir === 0x10,
        latch: true,
        apply: { program: ADD, reset: true, clock: 1 },
        record: [
          { key: 'pc1', label: 'PC after the fetch (decimal)', expect: 1, tolerance: 0 },
          { key: 'ir1', label: 'IR after the fetch (decimal)', expect: 16, tolerance: 0 },
        ],
        hint: 'The registers panel shows every register in hex, decimal and binary. IR = 10 hex = 16.',
      },
      {
        title: 'Clock 2: decode and the operand byte',
        md: 'Press **Clock** again. The control unit decodes IR = 10 hex as `LD R0, a` — a two-byte instruction — so in the same cycle it fetches the second byte, the address `a`, into MDR.',
        check: (s) => isAdd(s) && s.cycles === 2 && s.mdr === 0x0a,
        latch: true,
        apply: { program: ADD, reset: true, clock: 2 },
        record: [{ key: 'mdr2', label: 'MDR after clock 2 (decimal)', expect: 10, tolerance: 0 }],
      },
      {
        title: 'Clock 3: the memory read',
        md: 'One more **Clock**. Now the address in MDR goes to memory and the byte stored there is written into R0. The first instruction is complete.',
        check: (s) => isAdd(s) && s.cycles === 3 && s.regs.R0 === 23,
        latch: true,
        apply: { program: ADD, reset: true, clock: 3 },
        record: [{ key: 'r0a', label: 'R0 after clock 3 (decimal)', expect: 23, tolerance: 0 }],
        question: {
          type: 'mcq',
          q: 'In clock 3, which register supplied the memory address?',
          choices: ['MDR', 'PC', 'IR', 'R0'],
          answer: 0,
          explain: 'The address of `first` arrived in MDR in clock 2. In clock 3 the address multiplexer selects MDR instead of PC, and the byte read is written into R0.',
        },
      },
      {
        title: 'The second load',
        md: 'Press **Clock** three more times (cycles 4 to 6) to fetch and execute `LD R1, second`. Watch the same three steps again.',
        check: (s) => isAdd(s) && s.cycles === 6 && s.regs.R1 === 42,
        latch: true,
        apply: { program: ADD, reset: true, clock: 6 },
      },
      {
        title: 'The ADD instruction',
        md: 'Clock three more times. `ADD R0, R1` is a single byte, so there is no operand to fetch in its decode cycle; in its execute cycle both registers go to the ALU and the sum is written back to R0, while the flags are updated.',
        check: (s) => isAdd(s) && s.cycles === 9 && s.regs.R0 === 65,
        latch: true,
        apply: { program: ADD, reset: true, clock: 9 },
        record: [
          { key: 'r0b', label: 'R0 after the ADD (decimal)', expect: 65, tolerance: 0 },
          { key: 'cAdd', label: 'Clock cycles taken by ADD R0, R1', expect: 3, tolerance: 0 },
        ],
      },
      {
        title: 'Run to the end',
        md: 'Press **Finish** (or **Run**) to execute the rest: two stores and `HLT`. Read the counters above the simulator: *Cycles* and *Instructions*.',
        check: (s) => isAdd(s) && s.halted && s.display === 65,
        apply: { program: ADD, reset: true, finish: true },
        record: [
          { key: 'cyc', label: 'Clock cycles for the whole program', expect: 17, tolerance: 0 },
          { key: 'ins', label: 'Instructions executed', expect: 6, tolerance: 0 },
          { key: 'cpi', label: 'CPI = cycles ÷ instructions', expect: 17 / 6, tolerance: 0, tolAbs: 0.01 },
        ],
      },
      {
        title: 'Execution time',
        md: 'Suppose this EO-8 runs from a **4 MHz** clock, so $t_{clk} = 0.25$ µs. Use $T = N \\cdot CPI \\cdot t_{clk}$ (or simply cycles × $t_{clk}$).',
        record: [{ key: 'tExec', label: 'Execution time at 4 MHz', unit: 'µs', expect: 4.25, tolerance: 0.01 }],
      },
      {
        title: 'Why is CPI not 3?',
        md: 'Most EO-8 instructions take three cycles, yet the CPI you measured is lower.',
        question: {
          type: 'mcq',
          q: 'Which instruction pulls the CPI of this program below 3?',
          choices: ['HLT, which needs only a fetch and a decode cycle', 'ADD, which has no operand byte', 'ST, which writes instead of reading', 'The first LD, because PC starts at 0'],
          answer: 0,
          explain: 'Five instructions take 3 cycles each (15) and HLT takes 2: 17 cycles for 6 instructions, CPI = 2.83. ADD has no operand byte, but it uses its third cycle for the ALU operation.',
        },
      },
      {
        title: 'Your readings',
        md: 'Here is what you measured. The datapath did one register transfer per clock; the control unit chose which one.',
        table: {
          rows: [
            ['PC after the first fetch', 'pc1', ''],
            ['IR after the first fetch', 'ir1', ''],
            ['R0 after the ADD', 'r0b', ''],
            ['Cycles for the program', 'cyc', ''],
            ['CPI', 'cpi', ''],
            ['Time at 4 MHz', 'tExec', 'µs'],
          ],
        },
        question: {
          type: 'numeric',
          q: 'If a `NOP` were inserted just before the `HLT`, how many clock cycles would the program take?',
          answer: 19,
          tolerance: 0,
          explain: 'NOP needs a fetch and a decode cycle, like HLT: 17 + 2 = **19** cycles.',
        },
      },
    ],
    conclusion:
      'Every instruction starts with the same **fetch** (`IR ← M[PC], PC ← PC + 1`), followed by a **decode** cycle that may also fetch an operand byte, and usually one **execute** cycle that reads memory, writes memory or uses the ALU. The add program took 17 cycles for 6 instructions, a CPI of 2.83, so at 4 MHz it runs in 4.25 µs. A multi-cycle processor gives each instruction only the cycles it needs — that is why HLT is quicker than ADD.',
  });

  /* ============================================================ lab 2: loops */
  const MULT = 'multiply';
  const multSrc = (n) => C.example(MULT).source.replace(/LD {3}R2, #6 /, 'LD   R2, #' + n + ' ');
  const multDone = (n) => (s) => s.halted && s.display === ((7 * n) & 255);

  EL.lab({
    id: 'cpu-loop-lab',
    subcategory: 'computer',
    lesson: 'simple-processor',
    title: 'How long does a loop take?',
    level: 'intermediate',
    minutes: 30,
    intro:
      'A loop runs the same instructions again and again, so its execution time grows with the number of passes. In this lab you multiply by repeated addition on EO-8, change the multiplier, measure the clock cycles each time and plot them. From the plot you find a formula for the cycle count, predict a new case, and compare the result with the shift-and-add algorithm.',
    objectives: [
      'Edit, assemble and run a short assembly program',
      'Measure how the cycle count of a loop depends on the number of passes',
      'Explain the cycle count from the instructions inside and outside the loop',
      'See that a better algorithm can beat a faster clock',
    ],
    equipment: ['EO-8 CPU simulator with the “Multiply by repeated addition” example', 'Calculator'],
    sim: { id: 'cpu-sim', params: { program: MULT, panels: ['code', 'registers', 'io'], mode: 'instruction' } },
    steps: [
      {
        title: 'The program',
        md: 'The simulator holds **Multiply by repeated addition**: 7 × 6 by adding 7 to R0 six times. R2 counts the passes: `DEC R2` sets the Z flag when R2 reaches 0, and `BNE again` jumps back while Z = 0. Press **Reset**.',
        check: (s) => s.program === MULT && s.cycles === 0 && s.pc === 0,
        apply: { program: MULT, reset: true },
      },
      {
        title: 'Run it: n = 6',
        md: 'Press **Finish**. The display shows 42 (2A hex). Record the multiplier and the counters.',
        check: (s) => s.program === MULT && multDone(6)(s),
        apply: { program: MULT, finish: true },
        record: [
          { key: 'n6', label: 'Multiplier n', expect: 6, tolerance: 0 },
          { key: 'c6', label: 'Clock cycles', expect: 67, tolerance: 0 },
          { key: 'i6', label: 'Instructions', expect: 23, tolerance: 0 },
        ],
      },
      {
        title: 'Taken and not taken',
        md: 'A taken branch needs 3 cycles (it loads a new PC); a branch that falls through needs only 2.',
        question: {
          type: 'mcq',
          q: 'With n = 6, how many times does `BNE again` jump back?',
          choices: ['5 times', '6 times', '7 times', 'Once'],
          answer: 0,
          explain: 'The loop body runs 6 times. After passes 1 to 5, R2 is not yet 0 and BNE jumps back; after the sixth pass DEC makes R2 = 0, Z = 1, and BNE falls through.',
        },
      },
      {
        title: 'n = 2',
        md: 'Switch to the **Editor**, change `LD R2, #6` to `LD R2, #2`, press **Assemble & load**, then **Finish**. The display should read 14.',
        check: multDone(2),
        apply: { source: multSrc(2), finish: true },
        record: [
          { key: 'n2', label: 'Multiplier n', expect: 2, tolerance: 0 },
          { key: 'c2', label: 'Clock cycles', expect: 31, tolerance: 0 },
        ],
        hint: 'After editing, the program in memory only changes when you press Assemble & load (or Ctrl+Enter).',
      },
      {
        title: 'n = 4',
        md: 'Now `LD R2, #4`: assemble, load and finish. The display shows 28.',
        check: multDone(4),
        apply: { source: multSrc(4), finish: true },
        record: [
          { key: 'n4', label: 'Multiplier n', expect: 4, tolerance: 0 },
          { key: 'c4', label: 'Clock cycles', expect: 49, tolerance: 0 },
        ],
      },
      {
        title: 'n = 10',
        md: 'And `LD R2, #10`. The display shows 70.',
        check: multDone(10),
        apply: { source: multSrc(10), finish: true },
        record: [
          { key: 'n10', label: 'Multiplier n', expect: 10, tolerance: 0 },
          { key: 'c10', label: 'Clock cycles', expect: 103, tolerance: 0 },
          { key: 'i10', label: 'Instructions', expect: 35, tolerance: 0 },
        ],
      },
      {
        title: 'Plot the cycle count',
        md: 'The points lie on a straight line, but not through the origin: the instructions before and after the loop add a fixed number of cycles.',
        plot: { x: ['n2', 'n4', 'n6', 'n10'], y: ['c2', 'c4', 'c6', 'c10'], xLabel: 'multiplier n', yLabel: 'clock cycles', fit: false },
        question: {
          type: 'numeric',
          q: 'How many extra clock cycles does each additional pass through the loop cost?',
          answer: 9,
          tolerance: 0,
          explain: 'From n = 2 to n = 10 the count rises by 103 − 31 = 72 cycles for 8 more passes: **9 cycles per pass** — ADD (3) + DEC (3) + a taken BNE (3). The line is cycles = 9n + 13.',
        },
      },
      {
        title: 'Predict, then measure',
        md: 'Use your line to predict the cycle count for **n = 20** (7 × 20 = 140 still fits in a byte). Then change the program to `LD R2, #20` and measure it.',
        check: multDone(20),
        apply: { source: multSrc(20), finish: true },
        record: [{ key: 'c20', label: 'Clock cycles for n = 20', expect: 193, tolerance: 0 }],
      },
      {
        title: 'CPI of a loop',
        md: 'Work out the CPI for n = 10 from your readings. Inside the loop every instruction takes 3 cycles; only the last BNE and the HLT take 2.',
        record: [{ key: 'cpi10', label: 'CPI for n = 10', expect: 103 / 35, tolerance: 0, tolAbs: 0.01 }],
        question: {
          type: 'mcq',
          q: 'What happens with `LD R2, #0`?',
          choices: [
            'DEC turns 0 into 255, so the loop runs 256 times and the product is 7 × 256 mod 256 = 0',
            'BNE falls through at once and the product is 0 after 13 cycles',
            'The assembler rejects a count of zero',
            'The processor stops with an overflow error',
          ],
          answer: 0,
          explain: 'The loop body always runs before the test. DEC R2 from 0 gives FF (255), so it takes 256 passes to reach 0 again: 9 × 256 + 13 = 2317 cycles, for a result of 0. Try it! A loop that tests at the top avoids this.',
        },
      },
      {
        title: 'A better algorithm',
        md: 'Load the example **Shift-and-add multiplication** (13 × 11) from *Examples* and press **Finish**. It tests the multiplier bit by bit, the way a hardware multiplier does, so it needs only four passes.',
        check: (s) => s.program === 'shift-multiply' && s.halted && s.display === 143,
        apply: { program: 'shift-multiply', finish: true },
        record: [{ key: 'cShift', label: 'Clock cycles for 13 × 11, shift and add', expect: 79, tolerance: 0 }],
        question: {
          type: 'numeric',
          q: 'How many cycles would repeated addition need for 13 × 11 (multiplicand 13, n = 11)? Use your line.',
          answer: 112,
          tolerance: 0,
          explain: 'The cycle count depends only on n: 9 × 11 + 13 = **112** cycles, against 79 for shift and add. For 8-bit numbers shift and add never needs more than 8 passes, however large the multiplier.',
        },
      },
    ],
    conclusion:
      'The cycle count of the loop grew linearly, **9n + 13**: 9 cycles for every pass (ADD, DEC and a taken BNE) plus 13 for the instructions outside the loop and the final branch that falls through. The CPI stayed close to 3 because almost every instruction in the loop takes 3 cycles. Execution time is $N \\cdot CPI \\cdot t_{clk}$, and N — the number of instructions executed — depends on the algorithm: shift and add did 13 × 11 in 79 cycles where repeated addition needs 112.',
  });

  /* ============================================================ lab 3: subroutines and the stack */
  const STACK_SRC = [
    '; The caller keeps values in R1 and R2',
    'main:   LD   R1, #11',
    '        LD   R2, #22',
    '        LD   R0, #5',
    '        CALL square      ; R0 ← 25',
    '        ST   R0, LEDS',
    '        LD   R0, #9',
    '        CALL square      ; R0 ← 81',
    '        ST   R0, DISP',
    '        HLT',
    '; square: R0 ← R0 × R0, R1 and R2 kept',
    'square: PUSH R1',
    '        PUSH R2',
    '        MOV  R1, R0',
    '        MOV  R2, R0',
    '        LD   R0, #0',
    'sq:     ADD  R0, R1',
    '        DEC  R2',
    '        BNE  sq',
    '        POP  R2',
    '        POP  R1',
    '        RET',
    '',
  ].join('\n');
  const STACK_ASM = C.assemble(STACK_SRC);
  // the lab program is in memory (its code bytes are unchanged: the stack lives far above it)
  const isStackProg = (s) => !!s.mem && STACK_ASM.ok && STACK_ASM.bytes.slice(0, STACK_ASM.size).every((b, i) => s.mem[i] === b);
  const at = (n) => ({ source: STACK_SRC, reset: true, step: n });

  EL.lab({
    id: 'subroutine-stack-lab',
    subcategory: 'computer',
    lesson: 'instruction-sets',
    title: 'Subroutines and the stack',
    level: 'intermediate',
    minutes: 30,
    intro:
      'A subroutine must return to whoever called it, and it must not destroy values the caller still needs. In this lab you step through a program that calls a squaring subroutine twice. You watch CALL store the return address on the stack, PUSH save two registers, POP restore them and RET jump back, and you read the stack pointer and the stack memory at every stage.',
    objectives: [
      'Step through CALL, PUSH, POP and RET and read SP and the stack memory',
      'Explain which return address CALL saves and where',
      'Use a breakpoint to stop a program at a chosen instruction',
      'Explain why POPs must mirror the PUSHes in reverse order',
    ],
    equipment: ['EO-8 CPU simulator with the lab program loaded'],
    sim: { id: 'cpu-sim', params: { source: STACK_SRC, panels: ['code', 'registers', 'memory'], mode: 'instruction' } },
    steps: [
      {
        title: 'Look at the program',
        md: 'The listing shows the lab program. `main` puts 11 and 22 in R1 and R2 — values it wants to keep — and calls `square` twice. The subroutine needs R1 and R2 for its own work, so it saves them first. Press **Reset**: PC = 00 and SP = F0 (240), just below the I/O addresses.',
        check: (s) => isStackProg(s) && s.pc === 0 && s.cycles === 0 && s.sp === 0xf0,
        apply: { source: STACK_SRC, reset: true },
        hint: 'If you changed the program, press “Do it for me” to load the lab program again.',
      },
      {
        title: 'Up to the call',
        md: 'Press **Step** three times. Each Step runs one whole instruction. Now R0 = 5, R1 = 11, R2 = 22, and the next instruction is `CALL square` at address 06.',
        check: (s) => isStackProg(s) && s.pc === 0x06 && s.regs.R0 === 5 && s.regs.R2 === 22 && s.sp === 0xf0,
        latch: true,
        apply: at(3),
      },
      {
        title: 'CALL',
        md: '**Step** once more. CALL decremented SP and wrote the return address into memory at the new SP, then loaded the PC with the address of `square`. Find the byte at EF in the memory map (row E0, column F).',
        check: (s) => isStackProg(s) && s.pc === 0x11 && s.sp === 0xef,
        latch: true,
        apply: at(4),
        record: [
          { key: 'spCall', label: 'SP after the CALL (decimal)', expect: 239, tolerance: 0 },
          { key: 'ret1', label: 'M[EF], the return address (decimal)', expect: 8, tolerance: 0 },
        ],
        question: {
          type: 'mcq',
          q: 'The CALL is stored at address 06. Why is the return address 08 and not 06?',
          choices: [
            'CALL is two bytes long; the program must continue with the next instruction, at 08',
            'The stack always adds 2 to addresses',
            'RET adds 2 to the address it pops',
            'Address 06 is reserved for the stack',
          ],
          answer: 0,
          explain: 'By the time CALL executes, the PC has already moved past both of its bytes and points at `ST R0, LEDS` at 08. That is where the program continues after the subroutine.',
        },
      },
      {
        title: 'Save the registers',
        md: '**Step** twice to run the two PUSH instructions. Each one decrements SP and stores a register at the new top of the stack.',
        check: (s) => isStackProg(s) && s.pc === 0x13 && s.sp === 0xed,
        latch: true,
        apply: at(6),
        record: [
          { key: 'spPush', label: 'SP after both PUSHes (decimal)', expect: 237, tolerance: 0 },
          { key: 'mEE', label: 'M[EE] (decimal)', expect: 11, tolerance: 0 },
          { key: 'mED', label: 'M[ED] (decimal)', expect: 22, tolerance: 0 },
        ],
      },
      {
        title: 'Run to the return with a breakpoint',
        md: 'In the **Listing**, click the line `ST R0, LEDS` (address 08) to set a breakpoint ●. Then press **Finish**: the processor runs the whole subroutine — the loop, both POPs and RET — and stops just before address 08.',
        check: (s) => isStackProg(s) && s.pc === 0x08 && s.sp === 0xf0 && s.regs.R0 === 25 && s.instructions >= 27,
        latch: true,
        apply: { source: STACK_SRC, reset: true, breakpoints: [0x08], finish: true },
        record: [
          { key: 'spRet', label: 'SP after RET (decimal)', expect: 240, tolerance: 0 },
          { key: 'r1Ret', label: 'R1 after RET (decimal)', expect: 11, tolerance: 0 },
          { key: 'r2Ret', label: 'R2 after RET (decimal)', expect: 22, tolerance: 0 },
        ],
        hint: 'Finish stops at a breakpoint. If it ran to the end instead, check that the ● is on the line at address 08, then Reset and try again.',
      },
      {
        title: 'Why the order matters',
        md: 'The subroutine pushed R1 then R2, and popped R2 then R1. The stack is last-in, first-out.',
        question: {
          type: 'mcq',
          q: 'Suppose the `POP R1` were deleted. What would happen at RET in the first call?',
          choices: [
            'RET would pop the saved R1 (11 = 0B hex) as the return address and jump into the middle of the program',
            'RET would still return to 08, because the return address is kept in a special register',
            'The assembler would report a missing POP',
            'Only R1 would be wrong; the program would otherwise run normally',
          ],
          answer: 0,
          explain: 'RET simply takes whatever byte is on top of the stack. Without POP R1, the top is the saved R1, 11 (0B hex), so the program would jump to 0B — the second byte of `LD R0, #9` — and run nonsense. Every PUSH needs a matching POP before RET.',
        },
      },
      {
        title: 'The second call',
        md: 'Click the breakpoint at 08 again to clear it, then press **Finish**. The second call squares 9 and the program halts with 81 on the display. Look at EF in memory again.',
        check: (s) => isStackProg(s) && s.halted && s.display === 81 && s.sp === 0xf0,
        apply: { source: STACK_SRC, reset: true, breakpoints: [], finish: true },
        record: [
          { key: 'ret2', label: 'M[EF] at the end (decimal)', expect: 14, tolerance: 0 },
          { key: 'cycTot', label: 'Clock cycles for the whole program', expect: 204, tolerance: 0 },
        ],
        question: {
          type: 'mcq',
          q: 'SP is back at F0, yet M[EF] still holds 0E (14). What does that tell you?',
          choices: [
            'POP and RET only move SP; the old bytes stay in memory but are no longer part of the stack',
            'The program has a bug: the stack was not emptied',
            'RET writes the next return address into EF',
            'EF is part of the I/O area',
          ],
          answer: 0,
          explain: '0E is the return address of the second CALL (at 0C). Popping reads a byte and moves SP up; nothing is erased. Everything at or above SP is the stack, everything below it is free space with leftover data.',
        },
      },
      {
        title: 'Stack depth',
        md: 'Your readings so far:',
        table: {
          rows: [
            ['SP before the call', 'spRet', ''],
            ['SP after CALL', 'spCall', ''],
            ['SP after two PUSHes', 'spPush', ''],
            ['Return address of call 1', 'ret1', ''],
            ['Return address of call 2', 'ret2', ''],
          ],
        },
        question: {
          type: 'numeric',
          q: 'How many bytes of stack does one call of `square` use at its deepest point?',
          answer: 3,
          tolerance: 0,
          explain: 'One byte for the return address and one for each saved register: SP went from 240 down to 237, **3 bytes**. A subroutine that called another one would add its own bytes on top.',
        },
      },
    ],
    conclusion:
      'CALL saved the address of the next instruction (08) on the stack and jumped; PUSH saved R1 and R2 below it; POP restored them in reverse order; RET popped the return address and SP came back to F0. The stack worked because each subroutine leaves it exactly as it found it — every PUSH has a POP — and because it is last-in, first-out, the same mechanism works for subroutines that call other subroutines.',
  });
})();
