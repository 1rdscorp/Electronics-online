/* Guided labs: pipeline hazards, an interrupt step by step, and a cache experiment.
 * Every expected reading was obtained by playing the steps' apply patches on the sims (scratch scripts). */
(function () {
  'use strict';
  const EL = window.EL;
  const R = String.raw;
  const hexAns = (h) => [h, '0x' + h, h.replace(/^0+/, ''), '0x' + h.replace(/^0+/, ''), '$' + h, h + 'h'];

  /* ================================================================ pipeline hazards */
  EL.lab({
    id: 'pipeline-hazards-lab',
    subcategory: 'computer',
    lesson: 'pipelining',
    title: 'Pipeline hazards: stalls, forwarding and branches',
    level: 'advanced',
    minutes: 30,
    intro:
      'You will run one short program through a five-stage pipeline several times: without and with forwarding, and with three ways of handling a branch. Each run, count the cycles and the bubbles, and work out where they come from. The program loads a value, uses it at once, computes a branch condition and branches over two instructions:\n\n' +
      '```asm\nLOAD  R1, [R6]\nADD   R2, R1, R3\nSUB   R4, R2, R5\nBEQ   R4, R1, skip\nADD   R5, R5, #1\nAND   R3, R3, R4\nskip: STORE R4, [R6]\nOR    R7, R4, R2\n```',
    objectives: [
      'Find the read-after-write dependences in a program and the stalls they cause without forwarding',
      'Measure how forwarding removes all stalls except the load-use stall',
      'Compare stalling, predict-not-taken and predict-taken for a taken and a not-taken branch',
      'Calculate CPI from the cycle count of a run',
    ],
    equipment: ['Five-stage pipeline (IF ID EX MEM WB) with a hazard unit, optional forwarding and three branch strategies', 'Space-time diagram, stage view and bubble counters'],
    sim: { id: 'pipeline-diagram' },
    steps: [
      {
        title: 'Switch forwarding off',
        md: 'Turn **Forwarding** off, choose **predict not taken** and set the branch outcome to **taken**. Go back to cycle 1.',
        check: (s) => s.forwarding === false && s.branch === 'nt' && s.taken === true,
        apply: { forwarding: false, branch: 'nt', taken: true, reset: true },
      },
      {
        title: 'Watch the first hazard',
        md: 'Press **Next cycle** until the pipeline is in cycle **6**. Look at the ADD: it was decoded in cycle 3, but where is it in cycles 4 and 5?',
        check: (s) => s.forwarding === false && s.cycle >= 6,
        apply: { cycle: 6 },
        latch: true,
        question: {
          type: 'mcq',
          q: 'Why does `ADD R2, R1, R3` wait in ID for two cycles?',
          choices: [
            'It needs R1, which the LOAD only writes in its WB stage (cycle 5); without forwarding ADD can read it in ID no earlier than that',
            'The ALU is busy with the LOAD’s address calculation',
            'The instruction memory is busy',
            'The branch has not been resolved yet',
          ],
          answer: 0,
          explain: 'A read-after-write dependence on R1. The register file is written in the first half of cycle 5 and read in the second half, so ADD reads R1 in cycle 5 and enters EX in cycle 6: two bubbles.',
        },
      },
      {
        title: 'Run without forwarding',
        md: 'Press **Run to the end**. Read the total cycle count and the bubble counters (data / control / flushed).',
        check: (s) => s.forwarding === false && s.branch === 'nt' && s.taken === true && s.done,
        apply: { run: true },
        latch: true,
        record: [
          { key: 'tNoFwd', label: 'Total cycles, no forwarding', unit: 'cycles', expect: 18, tolAbs: 0 },
          { key: 'dNoFwd', label: 'Data bubbles, no forwarding', expect: 6, tolAbs: 0 },
          { key: 'fNoFwd', label: 'Flushed instructions, no forwarding', expect: 2, tolAbs: 0 },
        ],
        question: {
          type: 'numeric',
          q: 'Six instructions were executed (the two skipped ones were flushed). What CPI does this run give, counting all cycles?',
          answer: 3,
          tolerance: 0.01,
          calc: { expr: '18/6', label: 'CPI = clock cycles / instructions executed' },
          explain: R`$CPI = 18 / 6 = 3$. Without hazards the same 6 instructions would need $4 + 6 = 10$ cycles; three RAW dependences cost 2 bubbles each and the taken branch 2 more.`,
        },
      },
      {
        title: 'Count the dependences',
        md: 'Look at the listing in the intro. Each of the 6 data bubbles belongs to one producer → consumer pair that follows directly.',
        question: {
          type: 'multi',
          q: 'Which pairs cause the 6 data bubbles without forwarding? (Select all that apply.)',
          choices: ['LOAD R1 → ADD (R1)', 'ADD R2 → SUB (R2)', 'SUB R4 → BEQ (R4)', 'ADD R2 → OR (R2)', 'BEQ → ADD R5'],
          answer: [0, 1, 2],
          explain: 'Three adjacent RAW pairs, 2 bubbles each. OR uses R2 long after ADD has written it, and the branch does not produce a register value.',
        },
      },
      {
        title: 'Switch forwarding on',
        md: 'Turn **Forwarding** on and run to the end again. Watch the stage view: the forwarding paths light up when a result skips the register file.',
        check: (s) => s.forwarding === true && s.branch === 'nt' && s.taken === true && s.done,
        apply: { forwarding: true, run: true },
        latch: true,
        record: [
          { key: 'tFwd', label: 'Total cycles, with forwarding', unit: 'cycles', expect: 13, tolAbs: 0 },
          { key: 'dFwd', label: 'Data bubbles, with forwarding', expect: 1, tolAbs: 0 },
        ],
        question: {
          type: 'mcq',
          q: 'Which data bubble is left with forwarding, and why?',
          choices: [
            'LOAD → ADD: the loaded value only exists at the end of MEM, too late for ADD’s EX in the next cycle',
            'ADD → SUB: the ALU result only exists at the end of WB',
            'SUB → BEQ: branches cannot use forwarded values',
            'None is left; the remaining bubble is a structural hazard',
          ],
          answer: 0,
          explain: 'The load-use hazard: data from memory reaches the MEM/WB register at the end of MEM, one cycle after ADD would need it. ALU results are forwarded from EX/MEM in time.',
        },
      },
      {
        title: 'Stall on every branch',
        md: 'Keep forwarding on and choose **stall** for branches. Run to the end.',
        check: (s) => s.forwarding === true && s.branch === 'stall' && s.taken === true && s.done,
        apply: { branch: 'stall', run: true },
        latch: true,
        record: [
          { key: 'tStallT', label: 'Total cycles, stall, branch taken', unit: 'cycles', expect: 13, tolAbs: 0 },
          { key: 'cStallT', label: 'Control bubbles, stall', expect: 2, tolAbs: 0 },
        ],
      },
      {
        title: 'Predict taken',
        md: 'Now choose **predict taken** (the branch target buffer supplies `skip` while BEQ is being fetched) and run to the end.',
        check: (s) => s.forwarding === true && s.branch === 't' && s.taken === true && s.done,
        apply: { branch: 't', run: true },
        latch: true,
        record: [{ key: 'tPredT', label: 'Total cycles, predict taken, branch taken', unit: 'cycles', expect: 11, tolAbs: 0 }],
      },
      {
        title: 'A branch that is not taken',
        md: 'Set the branch outcome to **not taken** (R4 ≠ R1), keep **predict taken** and run. Then switch to **predict not taken** and run again.',
        check: (s) => s.forwarding === true && s.branch === 'nt' && s.taken === false && s.done,
        apply: { taken: false, branch: 'nt', run: true },
        latch: true,
        record: [
          { key: 'tPredTN', label: 'Total cycles, predict taken, not taken', unit: 'cycles', expect: 15, tolAbs: 0 },
          { key: 'tPredNN', label: 'Total cycles, predict not taken, not taken', unit: 'cycles', expect: 13, tolAbs: 0 },
        ],
        hint: 'With the branch not taken all 8 instructions run, so 12 cycles is the minimum (4 to fill + 8) plus the load-use bubble.',
      },
      {
        title: 'Compare the runs',
        md: 'Your readings side by side. Every guess that is wrong costs the same 2 cycles: the two instructions fetched behind BEQ before it is resolved in EX.',
        table: {
          rows: [
            ['No forwarding, predict not taken, taken', 'tNoFwd', 'cycles'],
            ['Forwarding, predict not taken, taken', 'tFwd', 'cycles'],
            ['Forwarding, stall, taken', 'tStallT', 'cycles'],
            ['Forwarding, predict taken, taken', 'tPredT', 'cycles'],
            ['Forwarding, predict taken, not taken', 'tPredTN', 'cycles'],
            ['Forwarding, predict not taken, not taken', 'tPredNN', 'cycles'],
          ],
        },
        question: {
          type: 'mcq',
          q: 'A loop branch is taken 70 % of the time. Each wrong guess (or each stall) costs 2 cycles. Which strategy loses the fewest cycles per branch on average?',
          choices: ['Predict taken: 0.3 × 2 = 0.6 cycles', 'Predict not taken: 0.7 × 2 = 1.4 cycles', 'Stall: 2 cycles every time', 'All three lose the same'],
          answer: 0,
          explain: 'Stalling always pays 2 cycles; predict-not-taken pays on the 70 % taken branches; predict-taken only on the 30 % that fall through.',
        },
      },
      {
        title: 'What would a compiler do?',
        md: 'Forwarding left one bubble, after the LOAD. Look at the listing again.',
        question: {
          type: 'mcq',
          q: 'Which change removes the load-use bubble without changing what the program computes?',
          choices: [
            'None here: ADD, SUB and BEQ form a chain that starts at R1, and the instructions after the branch need R2 or R4 or run on one path only',
            'Swap LOAD and ADD',
            'Move OR R7, R4, R2 between LOAD and ADD',
            'Move BEQ up to the first position',
          ],
          answer: 0,
          explain: 'Scheduling needs an independent instruction to fill the gap. OR needs R4 and R2, which are only produced later; swapping LOAD and ADD would change the result. Here the bubble stays (or a NOP takes its place).',
        },
      },
    ],
    conclusion:
      'Without forwarding every adjacent read-after-write pair cost two bubbles; forwarding from EX/MEM and MEM/WB removed all of them except the load-use bubble. Branches resolved in EX cost two cycles whenever the pipeline guesses wrong: always with stalling, on taken branches with predict-not-taken, on not-taken branches with predict-taken. Real processors combine forwarding, scheduling by the compiler and dynamic branch prediction to bring CPI close to 1.',
  });

  /* ================================================================ interrupts */
  EL.lab({
    id: 'interrupt-lab',
    subcategory: 'computer',
    lesson: 'io-interrupts',
    title: 'An interrupt, cycle by cycle',
    level: 'advanced',
    minutes: 25,
    intro:
      'A small processor adds up an array in a loop. A keyboard interrupts it. You will press the key at a chosen moment and follow, one clock cycle at a time, how the processor finishes its instruction, saves the return address and the flags on the stack, jumps through the vector to the service routine, and returns. Then you will mask the keyboard and see the request wait.',
    objectives: [
      'Show that an interrupt is accepted only at the end of an instruction',
      'Follow the hardware entry: return address and flags pushed, I cleared, vector fetched',
      'Read the stack pointer and the stack contents during the service routine',
      'Measure the interrupt latency and see the effect of the mask bit',
    ],
    equipment: ['Processor with stack, flags and interrupt-enable flag I', 'Keyboard interface with data register at 0xFF00 and a mask bit', 'Logic-analyzer view of CLK, IRQ, I and INTA'],
    sim: { id: 'interrupt-sequence' },
    steps: [
      {
        title: 'Prepare',
        md: 'Switch **Automatic key presses** off and press **Restart** in the play bar. The animation stops with the CPU at cycle 0, about to run `LOAD R1, [R4]` at 0x0100.',
        check: (s) => s.auto === false && s.served === 0 && s.cycle <= 5,
        apply: { reset: true, auto: false },
      },
      {
        title: 'Run five cycles',
        md: 'Press **Next cycle** five times. LOAD took cycles 1 to 4, so cycle 5 was the first cycle of the next instruction. (If you went too far, restart and try again.)',
        check: (s) => s.cycle >= 5 && s.served === 0,
        apply: { cycles: 5 },
        latch: true,
        question: { type: 'text', q: 'At which address is the instruction the CPU is executing now? (hex)', answer: hexAns('0101'), explain: '`ADD R2, R2, R1` at 0x0101: LOAD at 0x0100 used cycles 1 to 4, ADD runs in cycles 5 to 7.' },
      },
      {
        title: 'Press the key',
        md: 'With the cycle counter at **5**, press **Press a key (raise IRQ)**. The keyboard raises IRQ in cycle 6, in the middle of the ADD.',
        check: (s) => s.irqCycle === 6,
        apply: { irq: true },
        latch: true,
        question: {
          type: 'mcq',
          q: 'What does the CPU do with the request?',
          choices: ['It finishes the ADD (cycle 7) and only then starts the interrupt entry', 'It abandons the ADD at once and starts the entry', 'It ignores the request until the loop ends', 'It runs the service routine and the ADD at the same time'],
          answer: 0,
          explain: 'Requests are checked only between instructions, so no instruction is left half done. The ADD completes at the end of cycle 7.',
        },
      },
      {
        title: 'The entry begins',
        md: 'Press **Finish this instruction** (or Next cycle twice). Watch INTA in the trace when the entry starts.',
        check: (s) => s.mode === 'entry' || s.served >= 1,
        apply: { until: 'entry' },
        latch: true,
        question: { type: 'text', q: 'Which return address will the CPU push? (hex)', answer: hexAns('0102'), explain: 'The PC already points at the instruction after the ADD: 0x0102. That is where the program must continue.' },
      },
      {
        title: 'Into the service routine',
        md: 'Step through the five entry cycles until the CPU is about to run `PUSH R1` at 0x0200. Look at the stack panel and the readouts.',
        check: (s) => s.served >= 1,
        apply: { until: 'isr' },
        latch: true,
        record: [
          { key: 'lat', label: 'Latency (cycles from the IRQ edge to the first ISR cycle)', unit: 'cycles', expect: (s) => (s.lastLatency != null ? s.lastLatency : 7), tolAbs: 0 },
          { key: 'depth', label: 'Words on the stack at the start of the ISR', expect: 2, tolAbs: 0 },
        ],
        question: { type: 'text', q: 'What is SP now? (hex)', answer: hexAns('0FFE'), explain: 'SP started at 0x1000. Two pushes (return address to 0x0FFF, flags to 0x0FFE) leave SP = 0x0FFE.' },
      },
      {
        title: 'Run the routine',
        md: 'Step on (or play) until the CPU is about to execute **RETI** at 0x0205. On the way, the ISR saves R1, reads the key from 0xFF00 (IRQ drops), stores it and restores R1.',
        check: (s) => s.instrAddr === 0x0205 || s.returned >= 1,
        apply: { until: 'reti' },
        latch: true,
        record: [{ key: 'depthReti', label: 'Words on the stack just before RETI', expect: 2, tolAbs: 0 }],
        question: {
          type: 'mcq',
          q: 'Why does the routine begin with PUSH R1 and end with POP R1?',
          choices: ['It uses R1 to read the key, and the interrupted loop may still need the old R1', 'The hardware requires every ISR to push one register', 'POP R1 clears the interrupt request', 'To make the stack depth even'],
          answer: 0,
          explain: 'The interrupt can strike between any two instructions; if the routine changed R1 without restoring it, the loop would add a wrong value. The hardware saves only PC and flags.',
        },
      },
      {
        title: 'Return',
        md: 'Execute **RETI** and step until the main program runs again.',
        check: (s) => s.mode === 'main' && s.returned >= 1,
        apply: { until: 'main' },
        latch: true,
        record: [{ key: 'depthAfter', label: 'Words on the stack after RETI', expect: 0, tolAbs: 0 }],
        question: {
          type: 'tf',
          q: 'After RETI the I flag is 1 again because RETI popped the flags that were saved when I was still 1.',
          answer: true,
          explain: 'The entry pushed the flags with I = 1 and then cleared I. RETI restores the saved copy, so interrupts are enabled again exactly when the program continues.',
        },
      },
      {
        title: 'Mask the keyboard',
        md: 'Switch **Keyboard interrupt enabled** off (the keyboard’s mask bit) and press the key again.',
        check: (s) => s.masked === true && s.pending === true,
        apply: { mask: true, irq: true },
        latch: true,
      },
      {
        title: 'Wait',
        md: 'Run at least 15 more cycles. Watch IRQ in the trace and the *Interrupts served* readout.',
        check: (s) => s.masked === true && s.pending === true && s.irqCycle != null && s.cycle - s.irqCycle >= 15,
        apply: { cycles: 20 },
        latch: true,
        record: [{ key: 'served1', label: 'Interrupts served while masked', expect: 1, tolAbs: 0 }],
        question: {
          type: 'mcq',
          q: 'What happens to the masked request?',
          choices: ['IRQ stays high and the request waits (pending); the CPU keeps running the loop', 'The request is lost', 'The CPU stops until the mask is removed', 'The CPU serves it anyway, because a key press cannot be masked'],
          answer: 0,
          explain: 'The mask only stops the request from reaching the CPU. The interface keeps IRQ high until its data register is read, so nothing is lost.',
        },
      },
      {
        title: 'Unmask',
        md: 'Switch **Keyboard interrupt enabled** on again and step until the service routine starts.',
        check: (s) => s.masked === false && s.served >= 2,
        apply: { mask: false, until: 'isr' },
        latch: true,
        record: [{ key: 'served2', label: 'Interrupts served after unmasking', expect: 2, tolAbs: 0 }],
      },
      {
        title: 'Worst case',
        md: 'In the main loop the longest instruction is LOAD (4 cycles); the entry always takes 5. You can try it: restart, press the key before the first cycle and step into the routine.',
        question: {
          type: 'numeric',
          q: 'What is the worst-case latency in the main loop, in cycles (IRQ rising in the first cycle of a LOAD)?',
          answer: 9,
          tolerance: 0,
          calc: { expr: '4+5', label: 'Longest instruction + interrupt entry, in cycles' },
          explain: R`$t_{lat,max} = t_{instr,max} + t_{entry} = 4 + 5 = 9$ cycles. Interrupts are never disabled in this loop, so there is no $t_{disabled}$ term.`,
        },
      },
    ],
    conclusion:
      'The processor accepted the request only at the end of the ADD, pushed the return address 0x0102 and the flags, cleared I and jumped through vector 1 to 0x0200 — 7 cycles after IRQ rose. The service routine saved and restored the register it used, and RETI restored the flags and the PC, so the loop continued unharmed. A masked request was not lost: it stayed pending until the mask bit allowed it.',
  });

  /* ================================================================ caches */
  EL.lab({
    id: 'cache-lab',
    subcategory: 'memory',
    lesson: 'memory-hierarchy',
    title: 'Cache experiments: block size, conflicts and writes',
    level: 'advanced',
    minutes: 30,
    intro:
      'You will feed a small 64-byte cache with address streams and measure its hit ratio. First you split addresses and see spatial locality at work; then you change the block size, provoke conflict misses and cure them with associativity; finally you compare write-back with write-through.',
    objectives: [
      'Split a 16-bit address into tag, index and offset for a given cache',
      'Measure how the block size changes the hit ratio of a sequential stream',
      'Create conflict misses in a direct-mapped cache and remove them with a set-associative one',
      'Compare the memory traffic of write-back and write-through',
    ],
    equipment: ['Configurable cache: size, block size, ways, replacement and write policy', 'Address streams and your own address list', 'Hit/miss history, statistics and memory-traffic counters'],
    sim: { id: 'cache-sim', params: { size: 128, block: 8, ways: 2, preset: 'loop' } },
    steps: [
      {
        title: 'Set up the cache',
        md: 'Choose **64** bytes, **16**-byte blocks, **1 (direct)**, **LRU**, **write-back** with write-allocate, and the stream *Array walk (one pass)*.',
        check: (s) => s.size === 64 && s.block === 16 && s.ways === 1 && s.write === 'wb' && s.preset === 'seq',
        apply: { size: 64, block: 16, ways: 1, policy: 'lru', write: 'wb', allocate: true, preset: 'seq', reset: true },
        record: [
          { key: 'off', label: 'Offset bits', expect: 4, tolAbs: 0 },
          { key: 'idx', label: 'Index bits', expect: 2, tolAbs: 0 },
          { key: 'tag', label: 'Tag bits', expect: 10, tolAbs: 0 },
        ],
        hint: 'Offset = log₂(block size); lines = 64 / 16; index = log₂(sets); tag = 16 − index − offset.',
      },
      {
        title: 'The first four accesses',
        md: 'Press **Next access** four times and follow each address through split, set, compare and result. The stream reads 0x0100, 0x0104, 0x0108, 0x010C …',
        check: (s) => s.preset === 'seq' && s.block === 16 && s.pos >= 4,
        apply: { step: 4 },
        latch: true,
        question: {
          type: 'text',
          q: 'Write the outcome of the first four accesses as H/M letters (for example MMHH).',
          answer: ['MHHH', 'M H H H', 'M,H,H,H'],
          explain: '0x0100 misses and loads the whole 16-byte block 0x0100–0x010F; the next three addresses are in the same block and hit. Spatial locality.',
        },
      },
      {
        title: 'The whole pass',
        md: 'Press **Run all**.',
        check: (s) => s.preset === 'seq' && s.block === 16 && s.ways === 1 && s.done,
        apply: { run: true },
        latch: true,
        record: [
          { key: 'hits16', label: 'Hits with 16-byte blocks (of 24)', expect: 18, tolAbs: 0 },
          { key: 'amat16', label: 'Average access time, 16-byte blocks', unit: 'ns', expect: 13.5, tolerance: 0.01 },
        ],
      },
      {
        title: 'Smaller blocks',
        md: 'Change the block size to **8** bytes and run the stream again.',
        check: (s) => s.preset === 'seq' && s.block === 8 && s.ways === 1 && s.done,
        apply: { block: 8, run: true },
        latch: true,
        record: [{ key: 'hits8', label: 'Hits with 8-byte blocks (of 24)', expect: 12, tolAbs: 0 }],
        question: {
          type: 'numeric',
          q: 'The stream reads 24 words of 4 bytes, one after the other, once. How many hits would 4-byte blocks give?',
          answer: 0,
          tolerance: 0,
          calc: { expr: '24-96/4', label: 'Hits = accesses − blocks loaded (96 bytes / 4-byte blocks)' },
          explain: 'Each block then holds one word, and no word is read twice: every access misses. Hits = 24 − (96 bytes / block size).',
        },
      },
      {
        title: 'Two arrays that collide',
        md: 'Back to **16**-byte blocks, still direct-mapped. Choose the stream *Two arrays that collide* (0x0400, 0x0800, 0x0404, 0x0804 …) and run it.',
        check: (s) => s.preset === 'conflict' && s.block === 16 && s.ways === 1 && s.done,
        apply: { block: 16, ways: 1, preset: 'conflict', run: true },
        latch: true,
        record: [{ key: 'hitsC1', label: 'Hits (of 16), direct-mapped', expect: 0, tolAbs: 0 }],
        question: {
          type: 'mcq',
          q: 'Why does every access miss?',
          choices: ['0x0400 and 0x0800 map to the same set but have different tags, so each access evicts the other array’s block', 'The cache is too small to hold 32 bytes', 'The block size is too small', 'The replacement policy is LRU'],
          answer: 0,
          explain: 'With 4 sets of 16 bytes, the index bits of 0x0400 and 0x0800 are equal (set 0, then set 1). The other sets stay empty: conflict misses.',
        },
      },
      {
        title: 'Add a second way',
        md: 'Switch to **2-way** and run the same stream.',
        check: (s) => s.preset === 'conflict' && s.block === 16 && s.ways === 2 && s.done,
        apply: { ways: 2, run: true },
        latch: true,
        record: [{ key: 'hitsC2', label: 'Hits (of 16), 2-way', expect: 12, tolAbs: 0 }],
        hint: 'Only the first access to each of the four blocks misses now (compulsory misses).',
      },
      {
        title: 'Writes: write-back',
        md: 'Choose **1 (direct)**, **write-back** and the stream *Reads and writes*, and run it. Writes are marked W in the history.',
        check: (s) => s.preset === 'writes' && s.ways === 1 && s.write === 'wb' && s.block === 16 && s.done,
        apply: { ways: 1, write: 'wb', preset: 'writes', run: true },
        latch: true,
        record: [
          { key: 'wbBack', label: 'Blocks written back to memory (write-back)', expect: 2, tolAbs: 0 },
          { key: 'wbDirty', label: 'Dirty lines left in the cache at the end', expect: (s) => s.dirtyLines, tolAbs: 0 },
        ],
      },
      {
        title: 'Writes: write-through',
        md: 'Switch to **write-through** and run the same stream.',
        check: (s) => s.preset === 'writes' && s.ways === 1 && s.write === 'wt' && s.done,
        apply: { write: 'wt', run: true },
        latch: true,
        record: [
          { key: 'wtWords', label: 'Single words written to memory (write-through)', expect: 3, tolAbs: 0 },
          { key: 'wtBack', label: 'Blocks written back (write-through)', expect: 0, tolAbs: 0 },
        ],
        question: {
          type: 'mcq',
          q: 'A program writes the same 16-byte block 1000 times before it is evicted. Which policy sends less data to memory?',
          choices: ['Write-back: one block of 16 bytes at eviction', 'Write-through: it only writes single words', 'Both send the same amount', 'Neither writes to memory'],
          answer: 0,
          explain: 'Write-through sends all 1000 words (4000 bytes); write-back writes the dirty block once, 16 bytes.',
        },
      },
      {
        title: 'Your own conflict',
        md: 'Back to **write-back**, direct-mapped. Under **Your addresses**, type at least four addresses that keep missing in this cache — for example two addresses with the same index but different tags, repeated — press **Use these** and run them.',
        check: (s) => s.preset === 'custom' && s.ways === 1 && s.size === 64 && s.done && s.total >= 4 && s.hits === 0,
        apply: { write: 'wb', ways: 1, addresses: '0000 0040 0000 0040 0000 0040', run: true },
        latch: true,
        hint: 'In this cache the index is address bits 5 and 4. 0x0000 and 0x0040 both have index 0 but different tags.',
      },
      {
        title: 'Average access time',
        md: 'The sim uses $t_{hit}$ = 1 ns and a miss penalty of 50 ns.',
        question: {
          type: 'numeric',
          q: 'What average access time does the cache give for the *Two arrays* stream with 2 ways (12 hits of 16)?',
          answer: 13.5,
          unit: 'ns',
          tolerance: 0.01,
          calc: { expr: '1+(1-12/16)*50' }, // in ns
          explain: R`$h = 12/16 = 0.75$: $t_{avg} = 1 + 0.25 \times 50 = 13.5$ ns — against $1 + 1 \times 50 = 51$ ns for the direct-mapped cache.`,
        },
      },
    ],
    conclusion:
      'Loading whole blocks turned one miss into three hits for a sequential stream (spatial locality); halving the block size to 8 bytes doubled the misses, from 6 to 12. Two arrays that map to the same set made a direct-mapped cache miss every time, while a 2-way cache only had compulsory misses. Write-back sent whole dirty blocks at eviction, write-through every single write. The average access time follows directly from the hit ratio: $t_{avg} = t_{hit} + (1 - h) \\cdot t_{miss}$.',
  });
})();
