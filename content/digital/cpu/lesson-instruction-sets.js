/* Digital → Computer design — lesson: Instruction sets and addressing modes (EO-8) */
(function () {
  'use strict';
  const FIG = EL.cpuFigs; // the figures of this folder (figs.js); the EO-8 facts in them come from the engine

  const LOOP_LISTING = [
    '; Count R0 from 0 up to 9 on the LEDs',
    '        LD   R0, #0',
    'next:   ST   R0, LEDS',
    '        INC  R0',
    '        CMP  R0, #10     ; R0 − 10, flags only',
    '        BNE  next        ; Z = 0: not yet 10',
    '        HLT',
  ].join('\n');
  const CALL_LISTING = [
    'main:   LD   R0, #3     ; argument',
    '        LD   R1, #9     ; R1 must survive',
    '        CALL quad       ; R0 ← 4 × R0',
    '        ST   R0, DISP   ; show the result',
    '        HLT',
    'quad:   CALL double     ; R0 ← 2 × R0',
    '        CALL double     ; and again',
    '        RET',
    'double: PUSH R1         ; save R1',
    '        MOV  R1, R0',
    '        ADD  R0, R1     ; R0 ← R0 + R0',
    '        POP  R1         ; restore R1',
    '        RET',
  ].join('\n');
  const ASM_LISTING = [
    '        LD   R1, #3',
    'again:  ADD  R0, R1',
    '        DEC  R1',
    '        BNE  again',
    '        ST   R0, total',
    '        HLT',
    'total:  .byte 0',
  ].join('\n');

  EL.lesson({
    id: 'instruction-sets',
    subcategory: 'computer',
    title: 'Instruction sets and addressing modes',
    summary: 'What an instruction set architecture defines, instruction formats from three-address to zero-address, how each addressing mode finds its operand, data-transfer, data-manipulation and program-control instructions, flags and conditional branches, subroutines on the stack, and how a two-pass assembler turns assembly language into machine code.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Describe what an instruction set architecture specifies and why it separates software from hardware',
      'Compare three-, two-, one- and zero-address instructions, and load/store, accumulator and stack machines',
      'Find the effective address and the operand for immediate, register, direct, indirect, register-indirect, indexed, autoincrement and relative modes',
      'Use compare, flags and conditional branches for decisions and loops, and CALL, RET, PUSH and POP for subroutines',
      'Encode and decode EO-8 instructions by hand and explain the two passes of an assembler',
    ],
    references: [
      { book: 'mano', where: 'Chapter 9, sections 9-1 to 9-6 (operand addressing, addressing modes, instruction set architectures, data-transfer and data-manipulation instructions) and 9-8 (program control instructions)' },
      { book: 'hwang', where: 'Chapter 12, the instruction set of a general-purpose microprocessor and its encoding' },
      { book: 'kleitz', where: 'Chapter 17, Microprocessor Fundamentals (17-6 Writing Assembly Language and Machine Language Programs); Chapter 18, The 8051 Microcontroller (18-4 The 8051 Instruction Set)' },
      { book: 'maini', where: 'Chapter 13, Microprocessors (13.4 Basic Microprocessor Instructions, 13.5 Addressing Modes, 13.7 Programming Microprocessors)' },
    ],
    tags: ['instruction set', 'ISA', 'addressing mode', 'effective address', 'assembly language', 'assembler', 'machine code', 'stack', 'subroutine', 'conditional branch', 'flags', 'EO-8'],
    blocks: [
      {
        type: 'text',
        md:
          'A program written for one processor family keeps running when you buy a faster chip of the same family, even though everything inside has changed: more transistors, a different clock, a new pipeline. What stays the same is the [[instruction set architecture]] (ISA) — the list of instructions, their encodings, the registers and the rules a programmer can rely on. The ISA is the contract between software and hardware.\n\n' +
          'In [Building a simple processor](#lesson-simple-processor) you watched EO-8 fetch, decode and execute instructions. This lesson is about the instructions themselves: how they are laid out in bits, how they find their operands, which kinds a processor needs, and how assembly language becomes [[machine code]].',
      },
      { type: 'figure', svg: FIG.isa(), caption: 'The ISA sits between software and hardware. A program is written against it once; every processor that implements it, however it is built inside, runs that program and gets the same results.' },
      {
        type: 'table',
        head: ['An ISA specifies', 'EO-8'],
        rows: [
          ['the registers a program can use', 'R0–R3, SP, PC, flags N Z C V (and IE for interrupts)'],
          ['the word size and data types', '8-bit bytes, unsigned or two’s complement'],
          ['the instructions and what each does', '36 mnemonics in three groups (below)'],
          ['the [[instruction format|instruction formats]]: how they are encoded', 'one or two bytes, six formats'],
          ['the [[addressing mode|addressing modes]]', 'immediate, register, direct, register-indirect, PC-relative'],
          ['the memory model and I/O', '256 bytes, I/O mapped at F0–F2'],
        ],
        caption: 'What an instruction set architecture defines, and EO-8’s answers. How the hardware carries the instructions out (single- or multi-cycle, pipelined or not) is *not* part of the ISA.',
      },
      { type: 'text', md: '## Instruction formats' },
      {
        type: 'text',
        md:
          'An instruction is a word (or a few words) split into fields. The [[opcode]] says what to do. The remaining fields name the [[operand|operands]]: register numbers, a constant, a memory address, or a mode that says how to interpret the address field.\n\n' +
          'A key design choice is how many operands an instruction names explicitly. Here is the same calculation, $Z = (A - B) + C$ with A, B, C and Z in memory, written for five kinds of machine:',
      },
      {
        type: 'table',
        head: ['Machine', 'Code for Z = (A − B) + C', 'Instr.'],
        rows: [
          ['three-address', '`SUB T, A, B` · `ADD Z, T, C`', '2'],
          ['two-address', '`MOV Z, A` · `SUB Z, B` · `ADD Z, C`', '3'],
          ['one-address ([[accumulator]])', '`LOAD A` · `SUB B` · `ADD C` · `STORE Z`', '4'],
          ['zero-address (stack)', '`PUSH A` · `PUSH B` · `SUB` · `PUSH C` · `ADD` · `POP Z`', '6'],
          ['load/store (EO-8)', '`LD R0, A` · `LD R1, B` · `SUB R0, R1` · `LD R1, C` · `ADD R0, R1` · `ST R0, Z`', '6'],
        ],
        caption: 'Fewer addresses per instruction means shorter instructions but more of them. T is a temporary memory word.',
      },
      {
        type: 'text',
        md:
          'Three-address instructions make programs short but each instruction long: three full memory addresses in every word. An accumulator machine names only one operand: the other is always the accumulator register. A stack machine names none: arithmetic takes its operands from the top of a stack. A [[load/store architecture]] like EO-8 allows memory addresses only in load and store instructions; arithmetic works on registers, which are fast and need only two bits each to name. That keeps most EO-8 instructions to a single byte.',
      },
      { type: 'figure', svg: FIG.addressCount(), caption: 'The five programs of the table, byte by byte. From top to bottom the instructions get shorter and more numerous, and the total stays about the same. On EO-8 the register numbers fit inside the opcode byte, so here only the loads and the store need a second byte.' },
      { type: 'figure', svg: FIG.formats(), caption: 'The six formats of EO-8. Leading bits (gray) choose the format; the opcode field (amber) gets shorter as the register fields (blue) take more bits — an *expanding opcode*. A second byte (green) holds a constant, an address or a branch offset.' },
      {
        type: 'callout',
        kind: 'key',
        title: 'Reading EO-8 machine code',
        md: 'Look at the first byte from the left. `1…` is a register ALU instruction; `011…` an ALU instruction with a constant; `010…` a one-register operation; `001…` a load or store through a register; `0001…` a direct load or store, PUSH or POP; `0000…` program control. When an instruction names two registers, the first goes in bits 3–2 and the second in bits 1–0; a single register goes in bits 1–0.',
      },
      {
        type: 'example',
        title: 'Encode and decode by hand',
        problem: 'Encode `SUB R1, R3` and `CMP R0, #10`. Then decode the bytes `2D` and `1A`.',
        steps: [
          '`SUB R1, R3`: register ALU format `1ooo ddss`. SUB is ooo = 011, Rd = R1 → dd = 01, Rs = R3 → ss = 11. Byte: `1011 0111` = **B7**.',
          '`CMP R0, #10`: constant format `011o oodd` then n. CMP is ooo = 100, dd = 00: `0111 0000` = 70, then 10 = **0A**. Machine code **70 0A**.',
          '`2D` = `0010 1101`: starts with `001`, so load/store through a register. Bit 4 = 0 → LD; rr = 11 → R3; aa = 01 → R1: **`LD R3, [R1]`**.',
          '`1A` = `0001 1010`: starts with `0001`, kk = 10 → PUSH, rr = 10 → **`PUSH R2`**.',
        ],
        answer: '`SUB R1, R3` = B7, `CMP R0, #10` = 70 0A, `2D` = `LD R3, [R1]`, `1A` = `PUSH R2`.',
        solved: { svg: FIG.encodeSolved(), caption: 'The four bytes split into their fields. The leading bits name the format, and that tells you where the opcode and the register numbers are.' },
      },
      { type: 'text', md: '## Addressing modes' },
      {
        type: 'text',
        md:
          'An addressing mode is the rule an instruction uses to find its operand. Most modes compute an [[effective address]] (EA), the memory address where the operand finally sits. They differ in how much work that takes and in what kind of data they suit.',
      },
      {
        type: 'table',
        head: ['Mode', 'Operand', 'Typical use', 'EO-8'],
        rows: [
          ['[[immediate addressing|immediate]]', 'the constant in the instruction', 'constants', '`LD R1, #5`'],
          ['register', 'a register', 'values already in the processor', '`MOV R1, R2`'],
          ['[[direct addressing|direct]]', 'M[A], EA = A', 'variables at fixed addresses', '`LD R1, 0x40`'],
          ['indirect', 'M[M[A]], EA = M[A]', 'pointers kept in memory', '— (two instructions)'],
          ['[[register-indirect addressing|register indirect]]', 'M[R], EA = R', 'pointers in registers', '`LD R1, [R2]`'],
          ['autoincrement', 'M[R], then R ← R + 1', 'walking through arrays', '— (`LD`, then `INC`)'],
          ['[[indexed addressing|indexed]]', 'M[A + R]', 'element R of an array at A', '— (three instructions)'],
          ['[[relative addressing|PC-relative]]', 'target PC + d', 'branches, position-independent code', '`BNE loop`'],
        ],
        caption: 'Common addressing modes. A is the address field of the instruction, R a register, d a signed offset.',
      },
      {
        type: 'formula',
        tex: 'EA_{indexed} = A + R \\qquad EA_{relative} = PC + d',
        caption: 'Two effective-address calculations that need the ALU (or a separate adder)',
        where: [['A', 'address field of the instruction'], ['R', 'contents of the index or base register'], ['PC', 'program counter, already pointing at the next instruction'], ['d', 'signed offset in the instruction (two’s complement)']],
      },
      { type: 'sim', id: 'addressing-modes', params: { mode: 'indirect', a: 0x0c, r2: 0x05 }, caption: 'Pick a mode and move A and R2. Count the memory accesses: indirect mode needs two, immediate and register modes none.' },
      {
        type: 'example',
        title: 'One instruction, six modes',
        problem: 'A two-byte `LD R1` instruction with address field A = 30 is stored at address 40. Register R2 = 05. Memory holds M[05] = 6E, M[30] = 52, M[35] = 9A, M[52] = 17 and M[72] = 44 (all hex). What does R1 receive in immediate, direct, indirect, register-indirect (R2), indexed (R2) and PC-relative mode?',
        steps: [
          '**Immediate**: the operand is A itself → R1 = **30**. No data access.',
          '**Direct**: EA = A = 30 → R1 = M[30] = **52**.',
          '**Indirect**: EA = M[A] = M[30] = 52 → R1 = M[52] = **17**. Two data accesses.',
          '**Register indirect**: EA = R2 = 05 → R1 = M[05] = **6E**.',
          '**Indexed**: EA = A + R2 = 30 + 05 = 35 → R1 = M[35] = **9A**.',
          '**PC-relative**: after fetching both bytes PC = 42, so EA = 42 + 30 = 72 → R1 = M[72] = **44**.',
        ],
        answer: '30, 52, 17, 6E, 9A and 44 — six different operands from the same instruction bits, depending only on the mode.',
        figure: { svg: FIG.modesGiven(), caption: 'The situation as given: the instruction with its address field, the register and the five memory bytes that the modes can reach.' },
        solved: { svg: FIG.modesSolved(), caption: 'Where the operand comes from in each mode. The top row of each panel forms the effective address; the bottom row reads the operand from it into R1.' },
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'An indexed `LD R1` has address field A = 1C, and the index register holds 08 (both hex). Which address does it read?',
          choices: ['24', '1C', '08', 'M[1C]'],
          answer: 0,
          explain: 'Indexed mode adds the register to the address field: EA = 1C + 08 = 24 (hex). 1C would be direct mode, 08 register-indirect mode, and M[1C] indirect mode.',
        },
      },
      { type: 'text', md: '## Three kinds of instructions' },
      {
        type: 'table',
        head: ['Group', 'What it does', 'EO-8 instructions'],
        rows: [
          ['data transfer', 'copies data without changing it; flags untouched', '`LD` `ST` `MOV` `PUSH` `POP`'],
          ['data manipulation', 'arithmetic, logic and shifts; sets the flags', '`ADD` `ADC` `SUB` `CMP` `AND` `OR` `XOR` `INC` `DEC` `NOT` `SHL` `SHR` `ASR` `ROL` `ROR`'],
          ['program control', 'changes the PC: jumps, [[conditional branch|conditional branches]], calls', '`JMP` `BEQ` `BNE` `BCS` `BCC` `BMI` `BPL` `BVS` `BVC` `CALL` `RET` `RETI` `EI` `DI` `NOP` `HLT`'],
        ],
        caption: 'Every instruction set has these three groups. EO-8 also accepts `BLO` and `BHS` as other names for `BCS` and `BCC`.',
      },
      { type: 'text', md: '## Flags and conditional branches' },
      {
        type: 'text',
        md:
          'A processor makes decisions in two steps. An ALU instruction sets the flags — **Z** if the result is zero, **N** if its top bit is 1, **C** for a carry out (or a borrow in a subtraction: on EO-8, as on x86, C = 1 means a borrow happened, the opposite of the convention in [Datapaths, ALUs and shifters](#lesson-datapath-alu)), **V** for signed [[overflow]] — and a conditional branch then tests one flag. `CMP R0, #10` is a subtraction that only sets the flags: R0 keeps its value.',
      },
      { type: 'figure', svg: FIG.flagsBranch(LOOP_LISTING), caption: 'A decision in two steps, on the first and the last pass of the loop below. `CMP` subtracts and keeps only the flags; `BNE` looks at Z alone. On the first pass the subtraction also needed a borrow, so C = 1, and the result F7 has its top bit set, so N = 1: `BNE` ignores both.' },
      {
        type: 'table',
        head: ['Branch', 'Taken when', 'After `CMP Ra, Rb` it means'],
        rows: [
          ['`BEQ` / `BNE`', 'Z = 1 / Z = 0', 'Ra = Rb / Ra ≠ Rb'],
          ['`BCS` (`BLO`) / `BCC` (`BHS`)', 'C = 1 / C = 0', 'Ra < Rb / Ra ≥ Rb, as unsigned numbers'],
          ['`BMI` / `BPL`', 'N = 1 / N = 0', 'the difference is negative / not negative'],
          ['`BVS` / `BVC`', 'V = 1 / V = 0', 'the signed subtraction overflowed / did not'],
        ],
        caption: 'EO-8’s conditional branches. They are PC-relative: the second byte is a signed offset added to the PC.',
      },
      { type: 'code', lang: 'asm', code: LOOP_LISTING, mark: [5, 6], caption: 'A loop that counts to ten. `CMP` sets Z only when R0 reaches 10, so `BNE` jumps back nine times and falls through on the tenth pass. The offset byte of `BNE next` is F9: from address 09 back to 02 is −7.' },
      { type: 'figure', svg: FIG.loopBytes(LOOP_LISTING), caption: 'The loop in memory. A branch does not store its target but the distance to it, counted from the address after the branch, where the PC already points when the offset is added.' },
      { type: 'figure', svg: FIG.loopPasses(LOOP_LISTING), caption: 'The ten passes side by side. R0 − 10 is zero only on the tenth pass, so that is the only time Z = 1 and the only time `BNE` lets the program go on to `HLT`.' },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Signed comparisons',
        md: 'For signed numbers, *less than* is $N \\oplus V = 1$ (the sign of the difference, corrected for overflow). Larger instruction sets have `BLT` and `BGE` for it; on EO-8 you test `BMI` and `BVS` separately, or keep values small enough that V never sets.',
      },
      { type: 'text', md: '## Subroutines and the stack' },
      {
        type: 'text',
        md:
          'A [[subroutine]] is code you can call from several places. The trick is remembering where to come back to. `CALL` saves the return address — the address of the instruction after the call — and jumps; `RET` jumps back to it. EO-8 keeps return addresses on a [[stack]] in memory, just below F0, addressed by the [[stack pointer]]:\n\n' +
          '* `CALL a`: `SP ← SP − 1`, `M[SP] ← PC`, `PC ← a`\n' +
          '* `RET`: `PC ← M[SP]`, `SP ← SP + 1`\n' +
          '* `PUSH Rs`: `SP ← SP − 1`, `M[SP] ← Rs`;  `POP Rd`: `Rd ← M[SP]`, `SP ← SP + 1`\n\n' +
          'Because the stack is last-in, first-out, subroutines can call other subroutines — even themselves — and every `RET` finds its own return address on top.',
      },
      { type: 'sim', id: 'stack-call', params: { program: 'nested' }, caption: 'Watch SP move down on every CALL and PUSH and back up on every POP and RET. Try the recursion program as well.' },
      { type: 'code', lang: 'asm', code: CALL_LISTING, mark: [3, 6, 7, 9, 12], caption: 'The nested-calls program from the animation. `double` saves R1 with PUSH and restores it with POP, so its caller gets R1 back unchanged.' },
      { type: 'figure', svg: FIG.stackStrip(CALL_LISTING), caption: 'The stack of this program from the start to the first return. Each `CALL` and `PUSH` moves SP one address down and writes there; `POP` and `RET` read at SP and move it back up. Nothing is erased: a byte below SP in the picture is simply free to be overwritten.' },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'SP = F0. EO-8 executes `CALL sub` stored at address 20 (two bytes), and `sub` starts with `PUSH R1`. After the PUSH, what are SP and M[EF]?',
          choices: ['SP = EE, M[EF] = 22', 'SP = EF, M[EF] = 20', 'SP = F2, M[EF] = 22', 'SP = EE, M[EF] = R1'],
          answer: 0,
          explain: 'CALL decrements SP to EF and stores the return address 22 (the instruction after the two-byte CALL) there. PUSH decrements SP again to EE and stores R1 at EE.',
        },
      },
      { type: 'text', md: '## From assembly language to machine code' },
      {
        type: 'text',
        md:
          '[[assembly language|Assembly language]] gives every instruction a readable name and lets you write labels instead of addresses. An [[assembler]] translates it. The difficulty is a *forward reference*: `BNE done` may appear before the line that defines `done`. A two-pass assembler solves it by reading the program twice.',
      },
      {
        type: 'steps',
        title: 'A two-pass assembler',
        items: [
          { title: 'Pass 1: addresses', md: 'Start a *location counter* at 0 (or at the `.org` address). For each line, record any label with the current count in the *symbol table*, then add the size of the instruction or data (1 or 2 bytes on EO-8).' },
          { title: 'Pass 2: encoding', md: 'Read the program again. Look up each mnemonic’s format and opcode, fill in the register fields, and replace every label by its address from the symbol table (for branches: by target − (address + 2)).' },
          { title: 'Report errors', md: 'An unknown mnemonic, a label used but never defined, or a constant that does not fit in 8 bits is reported with its line number. EO-8’s assembler in the simulator does exactly this.' },
        ],
      },
      { type: 'figure', svg: FIG.twoPass(), caption: 'Two passes over a program with a forward reference. When pass 1 reaches `BEQ done` it does not need the address of `done`, only the size of the instruction; by the end of the pass the symbol table has it, and pass 2 can fill in the offset.' },
      { type: 'code', lang: 'asm', code: ASM_LISTING, mark: [2, 4], caption: 'A small program to assemble by hand. It adds 3 + 2 + 1 into R0 and stores the result in `total`.' },
      {
        type: 'example',
        title: 'Assemble it by hand',
        problem: 'Assemble the listing above: build the symbol table, then write the machine code byte by byte.',
        steps: [
          'Pass 1: `LD R1, #3` takes 2 bytes (00–01), so `again` = **02**. `ADD` (02) and `DEC` (03) are 1 byte each, `BNE` 2 bytes (04–05), `ST` 2 bytes (06–07), `HLT` 1 byte (08), so `total` = **09**.',
          '`LD R1, #3` → `0110 0001` = **61**, then **03**. `ADD R0, R1` → `1001 0001` = **91**. `DEC R1` → `0100 0101` = **45**.',
          '`BNE again`: opcode **09**; offset = 02 − (04 + 2) = −4 = **FC** in two’s complement.',
          '`ST R0, total` → **14 09**. `HLT` → **00**. `total: .byte 0` → **00**.',
        ],
        answer: 'Symbol table: again = 02, total = 09. Machine code from address 00: **61 03 91 45 09 FC 14 09 00 00**.',
        solved: { svg: FIG.assembled(ASM_LISTING), caption: 'The finished listing: each line with the address pass 1 gave it and the bytes pass 2 produced. The branch offset counts back from 06, the address after `BNE`, to `again` at 02.' },
      },
      {
        type: 'text',
        md: 'Now try it in the simulator. Pick an example or write your own program in the **Editor**, press **Assemble & load**, and compare the listing with what you expect. Mistakes are reported with their line number; the memory panel can also show memory as disassembled code.',
      },
      { type: 'sim', id: 'cpu-sim', params: { program: 'subroutine', panels: ['code', 'registers', 'memory'], mode: 'instruction' }, caption: 'The EO-8 simulator with the square subroutine. Click a line in the listing to set a breakpoint; Step runs one instruction. Watch SP and the stack area (ED–EF) in memory.' },
      {
        type: 'keypoints',
        items: [
          'The ISA is the programmer’s view of a processor: registers, instructions, formats, addressing modes, flags and memory model. Different hardware can implement the same ISA.',
          'Three-, two-, one- and zero-address instructions trade instruction length against instruction count; load/store machines like EO-8 touch memory only with loads and stores.',
          'An addressing mode turns the instruction’s fields into an effective address: EA = A (direct), M[A] (indirect), R (register indirect), A + R (indexed), PC + d (relative); immediate and register modes need no data access.',
          'Instructions fall into data transfer, data manipulation (which set the flags) and program control (which change the PC).',
          'A conditional branch tests one flag set by an earlier instruction, usually `CMP`. CALL pushes the return address on the stack, RET pops it; PUSH and POP save registers.',
          'A two-pass assembler first assigns addresses to labels (symbol table), then encodes every instruction.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Which of these is **not** part of an instruction set architecture?',
        choices: ['Whether the processor executes instructions in one clock cycle or several', 'The encoding of each instruction', 'The registers a program can use', 'The addressing modes'],
        answer: 0,
        explain: 'Single-cycle, multi-cycle or pipelined execution is a property of the implementation. The same ISA can be built all three ways, and programs cannot tell the difference except by speed.',
      },
      {
        type: 'match',
        q: 'Match each addressing mode with its effective address (A = address field, R = register, d = offset).',
        pairs: [['direct', 'EA = A'], ['indirect', 'EA = M[A]'], ['register indirect', 'EA = R'], ['indexed', 'EA = A + R'], ['PC-relative', 'EA = PC + d']],
        explain: 'Direct uses the field as the address, indirect reads the address from memory, register indirect takes it from a register, indexed adds a register to the field and relative adds an offset to the PC.',
      },
      {
        type: 'numeric',
        q: 'An indexed instruction has address field A = 40 and its index register holds 12 (both decimal). What is the effective address, in decimal?',
        answer: 52,
        tolerance: 0,
        calc: '40+12',
        explain: 'EA = A + R = 40 + 12 = 52.',
      },
      {
        type: 'text',
        q: 'Write the EO-8 machine code of `ADD R2, #20` in hex (two bytes). ALU-with-constant format: `011o oodd` then the constant; ADD is ooo = 001.',
        answer: ['66 14', '0x66 0x14', '$66 $14', '66h 14h'],
        explain: '`011 001 10` = `0110 0110` = 66, and 20 = 14 hex. Machine code **66 14**.',
      },
      {
        type: 'tf',
        q: 'On EO-8, `CMP R0, R1` changes R0.',
        answer: false,
        explain: 'CMP subtracts R1 from R0 only to set the flags N, Z, C and V. The result is thrown away, so R0 and R1 keep their values.',
      },
      {
        type: 'multi',
        q: 'Which of these EO-8 instructions are program-control instructions?',
        choices: ['`BNE loop`', '`CALL square`', '`RET`', '`PUSH R1`', '`CMP R0, #3`'],
        answer: [0, 1, 2],
        explain: 'BNE, CALL and RET change the PC. PUSH is a data transfer (to the stack) and CMP is data manipulation (it only sets flags).',
      },
      {
        type: 'order',
        q: 'Put the work of a two-pass assembler in order.',
        items: ['Set the location counter to the start address', 'Pass 1: record each label’s address in the symbol table', 'Pass 2: encode each instruction, looking labels up in the symbol table', 'Write the machine code into memory (or a file)'],
        explain: 'Addresses must be known before instructions that refer to labels further down can be encoded, so the first pass only counts bytes and builds the symbol table.',
      },
      {
        type: 'mcq',
        q: 'Which machine needs the most instructions to evaluate $Z = (A - B) + C$ with all four variables in memory?',
        choices: ['A zero-address (stack) machine', 'A three-address machine', 'A two-address machine', 'An accumulator machine'],
        answer: 0,
        explain: 'The stack machine needs PUSH A, PUSH B, SUB, PUSH C, ADD, POP Z — six instructions, although each one is short. The three-address machine needs two.',
      },
      { type: 'gen', exercise: 'eo8-encode' },
      { type: 'gen', exercise: 'effective-address' },
    ],
  });
})();
