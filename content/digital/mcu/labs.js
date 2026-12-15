/* Guided labs: address decoding, serial frames, and a multiplexed display. */
(function () {
  'use strict';
  const EL = window.EL;
  const R = String.raw;
  const M = EL.memKit;

  /* ------------------------------------------------------------------ address decoding */
  EL.lab({
    id: 'address-decoding-lab',
    subcategory: 'microcontrollers',
    lesson: 'microprocessor-systems',
    title: 'Decoding a 64K address space',
    level: 'intermediate',
    minutes: 25,
    intro:
      'You will probe the memory map of a small processor system wired with a 74HC138-type decoder: find which chip answers at an address, discover the copies (aliases) that partial decoding creates, then add the missing address line to the decoding and watch the copies disappear. Type addresses into the probe box or click the map bar.',
    objectives: [
      'Find the decoder output and the chip that answer at any address',
      'Explain why a small I/O port appears at many addresses in a large decoder block',
      'Show that ignoring one address line doubles the copies of every chip',
      'Relate the number of copies to the chip size and the block size',
    ],
    equipment: ['Address-decoder designer: a 3-to-8 decoder, two RAMs, an I/O port and a ROM', 'Address probe and memory-map bar'],
    sim: { id: 'address-decoder-designer', params: { preset: 'full', probe: '0000' } },
    steps: [
      {
        title: 'Load the fully decoded design',
        md: 'Choose the design **Memory fully decoded, 8K blocks**. C, B, A come from A15, A14, A13; the enables are tied active.',
        check: { all: [{ key: 'preset', op: 'eq', value: 'full' }, { key: 'k', op: 'eq', value: 13 }] },
        apply: { preset: 'full', probe: '0000' },
      },
      {
        title: 'Probe the ROM',
        md: 'Type **E123** into the probe box (or click near the top of the map bar). Read the decoder output that goes low and look at the ROM’s row in the table.',
        check: { all: [{ key: 'probeValue', op: 'eq', value: 0xe123 }, { key: 'probeChip', op: 'eq', value: 'ROM' }] },
        apply: { probe: 'E123' },
        record: [
          { key: 'romOut', label: 'Decoder output that selects the ROM (0–7)', expect: 7, tolerance: 0, tolAbs: 0 },
          { key: 'romCopies', label: 'Addresses at which each ROM byte answers', expect: 1, tolerance: 0, tolAbs: 0 },
        ],
        question: {
          type: 'text',
          q: 'What is the ROM’s address range? Write it like 2000-3FFF.',
          answer: M.rangeAnswers(0xe000, 0xffff, 4),
          placeholder: 'e.g. 2000-3FFF',
          explain: R`$\overline{Y7}$ means A15 A14 A13 = 111, the top 8K block: **E000–FFFF**.`,
        },
      },
      {
        title: 'Probe the I/O port',
        md: 'Probe **8002**. The I/O port has only four registers, but it sits on a whole 8K decoder output.',
        check: { all: [{ key: 'probeValue', op: 'eq', value: 0x8002 }, { key: 'probeChip', op: 'eq', value: 'I/O port' }] },
        apply: { probe: '8002' },
        record: [{ key: 'ioCopies', label: 'Addresses at which each I/O register answers', expect: (s) => s.ioImages, tolerance: 0, tolAbs: 0 }],
      },
      {
        title: 'Find an alias of the port',
        md: 'Now probe **9F06**, far from 8002. Which chip answers, and which of its four registers?',
        check: { all: [{ key: 'probeValue', op: 'eq', value: 0x9f06 }, { key: 'probeChip', op: 'eq', value: 'I/O port' }] },
        apply: { probe: '9F06' },
        question: {
          type: 'mcq',
          q: 'The port uses only A1 and A0 to choose a register. Which register does 9F06h reach?',
          choices: ['Register 2 — the same one as 8002h', 'Register 6', 'None: 9F06h is outside the port', 'Register 0 — the same one as 8000h'],
          answer: 0,
          explain: 'The port ignores A12–A2. 9F06h ends in binary …0110, so A1 A0 = 10: register 2, exactly like 8002h. The 8K block holds 8192/4 = 2048 copies of the port.',
        },
      },
      {
        title: 'Probe an empty address',
        md: 'Probe **5000**. No decoder output there drives a chip. Read the free space below the map.',
        check: { all: [{ key: 'probeValue', op: 'eq', value: 0x5000 }, { key: 'probeChip', op: 'eq', value: null }] },
        apply: { probe: '5000' },
        record: [{ key: 'freeFull', label: 'Free address space', unit: 'bytes', expect: (s) => s.free, tolerance: 0, tolAbs: 0 }],
        question: {
          type: 'mcq',
          q: 'What does the CPU get if it reads 5000h?',
          choices: ['Whatever the floating data bus happens to hold — often FFh from pull-up resistors', 'Always 00h', 'An error message', 'The byte at 1000h, because addresses wrap'],
          answer: 0,
          explain: 'No chip drives the data bus, so the CPU latches whatever level the floating lines settle at. Many boards fit pull-ups so that empty space reads FFh.',
        },
      },
      {
        title: 'Switch to partial decoding',
        md: 'Choose **Partial: A15 ignored**. The decoder now takes C, B, A from A14, A13, A12 (4K blocks) and nothing looks at A15.',
        check: { all: [{ key: 'preset', op: 'eq', value: 'partial' }, { key: 'k', op: 'eq', value: 12 }] },
        apply: { preset: 'partial', probe: '7000' },
        record: [{ key: 'romCopiesP', label: 'Addresses at which each ROM byte answers now', expect: (s) => s.romImages, tolerance: 0, tolAbs: 0 }],
        question: {
          type: 'text',
          q: 'The table shows the ROM’s first image. At which other range does it answer? Write it like 2000-3FFF.',
          answer: M.rangeAnswers(0xf000, 0xffff, 4),
          placeholder: 'e.g. 2000-3FFF',
          explain: 'The ROM is on Y7 (A14 A13 A12 = 111): 7000–7FFF with A15 = 0, and **F000–FFFF** with A15 = 1, because A15 is ignored.',
        },
      },
      {
        title: 'Two addresses, one byte',
        md: 'Probe **F123**, then look at the offset inside the ROM. Compare it with the offset you would get at 7123.',
        check: { all: [{ key: 'probeValue', op: 'eq', value: 0xf123 }, { key: 'probeChip', op: 'eq', value: 'ROM' }] },
        apply: { probe: 'F123' },
        question: {
          type: 'tf',
          q: 'Reading F123h and reading 7123h return the same ROM byte.',
          answer: true,
          explain: 'The two addresses differ only in A15, which nobody looks at, so the ROM sees offset 123h both times.',
        },
      },
      {
        title: 'Decode A15 again',
        md: 'In the **Decoder** controls, connect **G1** to **A15**. The decoder now works only in the top half, 8000–FFFF.',
        check: { key: 'g1', op: 'eq', value: 15 },
        apply: { g1: 15 },
        record: [
          { key: 'romCopiesG', label: 'Addresses at which each ROM byte answers', expect: (s) => s.romImages, tolerance: 0, tolAbs: 0 },
          { key: 'size4', label: 'Size of RAM 1', unit: 'KB', expect: (s) => s.ram1Size / 1024, tolerance: 0, tolAbs: 0 },
          { key: 'copies4', label: 'Copies of each RAM 1 byte', expect: (s) => s.ram1Images, tolerance: 0, tolAbs: 0 },
        ],
        question: {
          type: 'text',
          q: 'What is the ROM’s address range now?',
          answer: M.rangeAnswers(0xf000, 0xffff, 4),
          placeholder: 'e.g. 2000-3FFF',
          explain: 'G1 needs A15 = 1, so only the image with A15 = 1 is left: **F000–FFFF**. The lower half of the map is now free for more chips.',
        },
      },
      {
        title: 'Fit a smaller RAM 1',
        md: 'Pick **RAM 1** under *Which chip* and set its size to **2K**. It still sits on a 4K decoder output.',
        check: { key: 'ram1Size', op: 'eq', value: 2048 },
        apply: { chips: [null, { size: 2048 }] },
        record: [
          { key: 'size2', label: 'Size of RAM 1', unit: 'KB', expect: (s) => s.ram1Size / 1024, tolerance: 0, tolAbs: 0 },
          { key: 'copies2', label: 'Copies of each RAM 1 byte', expect: (s) => s.ram1Images, tolerance: 0, tolAbs: 0 },
        ],
      },
      {
        title: 'And smaller again',
        md: 'Set RAM 1 to **1K**.',
        check: { key: 'ram1Size', op: 'eq', value: 1024 },
        apply: { chips: [null, { size: 1024 }] },
        record: [
          { key: 'size1', label: 'Size of RAM 1', unit: 'KB', expect: (s) => s.ram1Size / 1024, tolerance: 0, tolAbs: 0 },
          { key: 'copies1', label: 'Copies of each RAM 1 byte', expect: (s) => s.ram1Images, tolerance: 0, tolAbs: 0 },
        ],
      },
      {
        title: 'Copies against chip size',
        md: 'Your three readings for RAM 1 in its 4K block:',
        plot: { x: ['size1', 'size2', 'size4'], y: ['copies1', 'copies2', 'copies4'], xLabel: 'RAM 1 size (KB)', yLabel: 'copies of each byte', fit: false },
        question: {
          type: 'numeric',
          q: 'How many copies would a 256-byte chip have on the same 4K output?',
          answer: 16,
          tolerance: 0,
          calc: '4096/256',
          explain: R`Copies = block size / chip size = 4096/256 = **16**: the chip ignores A11–A8, four lines, and $2^4 = 16$.`,
        },
      },
    ],
    conclusion:
      'A decoder output covers a block of $2^k$ bytes. A chip of that size fills the block once; a smaller chip repeats block ÷ size times, and every high address line the decoder ignores doubles the copies again. Full decoding (every line used either by the decoder or by the chip) gives each byte one address and leaves the most room for more chips; partial decoding saves gates at the cost of address space.',
  });

  /* ------------------------------------------------------------------ serial frames */
  EL.lab({
    id: 'serial-frames-lab',
    subcategory: 'microcontrollers',
    lesson: 'mcu-interfacing',
    title: 'Serial frames on the wire: UART, I²C and SPI',
    level: 'intermediate',
    minutes: 25,
    intro:
      'You will send single bytes over the three common serial buses and read their waveforms like a logic analyser: count the bits of a UART frame and time them, add parity, build I²C address bytes for writing and reading and see what happens when no device answers, and compare SPI clock modes.',
    objectives: [
      'Identify the start, data, parity and stop bits of a UART frame and calculate its duration',
      'Build an I²C address byte from a 7-bit address and the R/W bit, and recognise ACK and NACK',
      'Describe how SPI modes set the clock’s idle level and sampling edge',
    ],
    equipment: ['Serial-bus explorer with UART, I²C and SPI waveforms', 'Byte, address and format settings'],
    sim: { id: 'serial-bus-explorer', params: { proto: 'uart', byte: '0x41', baud: 9600, parity: 'none', stop: 1, bits: 8 } },
    steps: [
      {
        title: 'Send “A” over a UART',
        md: 'Choose **UART**, type the byte **41h** (the ASCII code of “A”), and set **9600 baud, 8 data bits, no parity, 1 stop bit** (8N1).',
        check: { all: [{ key: 'proto', op: 'eq', value: 'uart' }, { key: 'byteValue', op: 'eq', value: 0x41 }, { key: 'baud', op: 'eq', value: 9600 }, { key: 'bits', op: 'eq', value: 8 }, { key: 'parity', op: 'eq', value: 'none' }, { key: 'stop', op: 'eq', value: 1 }] },
        apply: { proto: 'uart', byte: '0x41', baud: 9600, bits: 8, parity: 'none', stop: 1 },
        record: [
          { key: 'n8n1', label: 'Bits in the frame', expect: (s) => s.frameBits, tolerance: 0, tolAbs: 0 },
          { key: 'tb', label: 'Time of one bit', unit: 'µs', expect: (s) => s.bitTime * 1e6, tolerance: 0.01 },
          { key: 'ft9600', label: 'Time of the whole frame', unit: 'ms', expect: (s) => s.frameTime * 1e3, tolerance: 0.01 },
        ],
      },
      {
        title: 'Read the bits',
        md: 'Follow the TX line from the left: idle high, the start bit, then the data bits.',
        question: {
          type: 'mcq',
          q: '41h is 0100 0001. Which data bit leaves the UART first, straight after the start bit?',
          choices: ['1 — the least significant bit goes first', '0 — the most significant bit goes first', '0 — the start bit repeats', '1 — the stop bit'],
          answer: 0,
          explain: 'A UART sends the least significant bit first, so 41h goes out as 1, 0, 0, 0, 0, 0, 1, 0.',
        },
      },
      {
        title: 'Add even parity',
        md: 'Set **Parity** to **even**.',
        check: { all: [{ key: 'proto', op: 'eq', value: 'uart' }, { key: 'parity', op: 'eq', value: 'even' }, { key: 'baud', op: 'eq', value: 9600 }] },
        apply: { proto: 'uart', parity: 'even', baud: 9600 },
        record: [
          { key: 'b96', label: 'Baud rate', unit: 'kbaud', expect: (s) => s.baud / 1000, tolerance: 0.001 },
          { key: 'f96', label: 'Frame time', unit: 'ms', expect: (s) => s.frameTime * 1e3, tolerance: 0.01 },
        ],
        question: {
          type: 'mcq',
          q: 'What is the value of the even parity bit for 41h?',
          choices: ['0, because 41h already has an even number of 1s (two)', '1, because 41h is odd', '1, because the parity bit is always 1', '0, because parity bits are always 0'],
          answer: 0,
          explain: '0100 0001 holds two 1s. Even parity makes the total even, so the parity bit is 0.',
        },
      },
      {
        title: 'Double the speed',
        md: 'Keep even parity and set **19 200 baud**.',
        check: { all: [{ key: 'proto', op: 'eq', value: 'uart' }, { key: 'parity', op: 'eq', value: 'even' }, { key: 'baud', op: 'eq', value: 19200 }] },
        apply: { proto: 'uart', parity: 'even', baud: 19200 },
        record: [
          { key: 'b192', label: 'Baud rate', unit: 'kbaud', expect: (s) => s.baud / 1000, tolerance: 0.001 },
          { key: 'f192', label: 'Frame time', unit: 'ms', expect: (s) => s.frameTime * 1e3, tolerance: 0.01 },
        ],
      },
      {
        title: 'And faster still',
        md: 'Set **115 200 baud**, the usual speed of a USB–serial link.',
        check: { all: [{ key: 'proto', op: 'eq', value: 'uart' }, { key: 'parity', op: 'eq', value: 'even' }, { key: 'baud', op: 'eq', value: 115200 }] },
        apply: { proto: 'uart', parity: 'even', baud: 115200 },
        record: [
          { key: 'b1152', label: 'Baud rate', unit: 'kbaud', expect: (s) => s.baud / 1000, tolerance: 0.001 },
          { key: 'f1152', label: 'Frame time', unit: 'ms', expect: (s) => s.frameTime * 1e3, tolerance: 0.01 },
        ],
      },
      {
        title: 'Frame time against baud rate',
        md: 'Your three 11-bit frames:',
        plot: { x: ['b96', 'b192', 'b1152'], y: ['f96', 'f192', 'f1152'], xLabel: 'baud rate (kbaud)', yLabel: 'frame time (ms)', fit: false },
        question: {
          type: 'numeric',
          q: 'At 115 200 baud with 11-bit frames and no gaps, how many bytes per second can the link carry?',
          answer: 10473,
          tolerance: 0.01,
          calc: '115200/11',
          explain: R`$115\,200/11 \approx$ **10 470** bytes per second. The frame time is inversely proportional to the baud rate.`,
        },
      },
      {
        title: 'Write to an I²C sensor',
        md: 'Choose **I²C**, set the 7-bit address to **48** (hex), direction **Write**, and make sure **A device answers** is on.',
        check: { all: [{ key: 'proto', op: 'eq', value: 'i2c' }, { key: 'addr', op: 'eq', value: '48' }, { key: 'rw', op: 'eq', value: 0 }, { key: 'present', op: 'eq', value: true }] },
        apply: { proto: 'i2c', addr: '48', rw: 0, present: true, i2cf: 100000 },
        record: [{ key: 'clk18', label: 'SCL clock pulses in the transfer', expect: (s) => s.frameBits, tolerance: 0, tolAbs: 0 }],
        question: {
          type: 'text',
          q: 'Which byte does the controller send straight after START? (hexadecimal)',
          answer: M.hexAnswers(0x90, 2),
          placeholder: 'e.g. A0',
          explain: '48h shifted left one place is 90h; the write bit is 0, so the byte is **90h**.',
        },
      },
      {
        title: 'Read from it instead',
        md: 'Change the direction to **Read**. Watch who drives SDA during the data byte now.',
        check: { all: [{ key: 'proto', op: 'eq', value: 'i2c' }, { key: 'rw', op: 'eq', value: 1 }, { key: 'present', op: 'eq', value: true }] },
        apply: { proto: 'i2c', rw: 1, present: true },
        question: {
          type: 'text',
          q: 'Which address byte is sent now? (hexadecimal)',
          answer: M.hexAnswers(0x91, 2),
          placeholder: 'e.g. A1',
          explain: 'The address bits stay the same; the R/W bit becomes 1: **91h**. After it the sensor drives the data byte and the controller answers with NACK to end the read.',
        },
      },
      {
        title: 'Nobody home',
        md: 'Switch **A device answers** off, as if the sensor were unplugged or had another address.',
        check: { all: [{ key: 'proto', op: 'eq', value: 'i2c' }, { key: 'present', op: 'eq', value: false }] },
        apply: { proto: 'i2c', present: false },
        record: [{ key: 'clk9', label: 'SCL clock pulses before the STOP', expect: (s) => s.frameBits, tolerance: 0, tolAbs: 0 }],
        question: {
          type: 'mcq',
          q: 'What does the controller see on SDA in the ninth clock, and what does it do?',
          choices: ['SDA stays high (NACK) — no device answered, so it sends STOP and reports an error', 'SDA goes low (ACK), as always', 'SDA toggles every clock', 'The clock stops until a device appears'],
          answer: 0,
          explain: 'The pull-up holds SDA high when no device pulls it low. A missing ACK is how I²C reports “nobody has this address”.',
        },
      },
      {
        title: 'SPI mode 0',
        md: 'Choose **SPI**, mode **0**. Note the clock’s level while chip select is high, and the edges marked as sampling points.',
        check: { all: [{ key: 'proto', op: 'eq', value: 'spi' }, { key: 'mode', op: 'eq', value: 0 }] },
        apply: { proto: 'spi', mode: 0 },
        record: [
          { key: 'cpol0', label: 'CPOL in mode 0', expect: (s) => s.cpol, tolerance: 0, tolAbs: 0 },
          { key: 'cpha0', label: 'CPHA in mode 0', expect: (s) => s.cpha, tolerance: 0, tolAbs: 0 },
        ],
      },
      {
        title: 'SPI mode 3',
        md: 'Change to mode **3**.',
        check: { all: [{ key: 'proto', op: 'eq', value: 'spi' }, { key: 'mode', op: 'eq', value: 3 }] },
        apply: { proto: 'spi', mode: 3 },
        record: [
          { key: 'cpol3', label: 'CPOL in mode 3', expect: (s) => s.cpol, tolerance: 0, tolAbs: 0 },
          { key: 'cpha3', label: 'CPHA in mode 3', expect: (s) => s.cpha, tolerance: 0, tolAbs: 0 },
        ],
        question: {
          type: 'mcq',
          q: 'What changed between mode 0 and mode 3?',
          choices: ['The clock idles high instead of low, and data is still sampled on rising edges', 'The data is sent most significant bit last', 'An acknowledge bit appears', 'Nothing; the modes only differ in speed'],
          answer: 0,
          explain: 'Mode 3 has CPOL = 1 (clock idles high) and CPHA = 1 (sample on the second edge). With the clock idling high the second edge of each pulse is a rising one, so modes 0 and 3 both sample on rising edges — which is why many devices accept either.',
        },
      },
    ],
    conclusion:
      'A UART frame carries its own timing — a start bit, LSB-first data, optional parity and stop bits — so both ends must agree on the format and the baud rate, and the frame time is the number of bits divided by the baud rate. I²C shares two open-drain wires: the address byte is the 7-bit address shifted left with R/W in bit 0, and the ninth clock’s ACK (SDA low) or NACK (SDA left high) tells the controller whether anyone listened. SPI has no addresses or acknowledges; both ends just need to use the same clock mode.',
  });

  /* ------------------------------------------------------------------ multiplexed display */
  EL.lab({
    id: 'display-multiplex-lab',
    subcategory: 'combinational',
    lesson: 'displays',
    title: 'Multiplexing a four-digit display',
    level: 'intermediate',
    minutes: 20,
    intro:
      'You will slow a multiplexed display down until you can see each digit take its turn, then speed it up until persistence of vision hides the trick. Then you will change the segment resistor and measure the peak and average currents that set the brightness.',
    objectives: [
      'Relate the refresh rate to the time each digit is lit',
      'Find the refresh rate above which the display stops flickering',
      'Show that the peak segment current is inversely proportional to the segment resistor and four times the average',
    ],
    equipment: ['Four-digit common-cathode display with digit transistors', 'Refresh-rate control', 'Segment resistors 100–330 Ω on a 5 V drive'],
    sim: { id: 'display-multiplex', params: { digits: '2048', refresh: 1, auto: false, r: 150 } },
    steps: [
      {
        title: 'Slow it right down',
        md: 'Switch **auto speed-up** off and set the refresh rate to **1 Hz**. Watch the digit enables: one digit at a time.',
        check: { all: [{ key: 'auto', op: 'eq', value: false }, { key: 'refresh', op: 'approx', value: 1, tol: 0.05 }] },
        apply: { auto: false, refresh: 1, digits: '2048' },
        record: [
          { key: 'td1', label: 'Time each digit is lit', unit: 'ms', expect: (s) => s.tDigit * 1e3, tolerance: 0.02 },
          { key: 'duty', label: 'Duty cycle of each digit', unit: '%', expect: (s) => s.duty, tolerance: 0.01 },
        ],
      },
      {
        title: 'Flicker',
        md: 'Set the refresh rate to about **25 Hz**. The digits all seem to be there, but look at the readout and the picture.',
        check: { all: [{ key: 'auto', op: 'eq', value: false }, { key: 'refresh', op: 'between', min: 20, max: 30 }] },
        apply: { auto: false, refresh: 25 },
        record: [{ key: 'td25', label: 'Time each digit is lit', unit: 'ms', expect: (s) => s.tDigit * 1e3, tolerance: 0.02 }],
        question: {
          type: 'mcq',
          q: 'Why does the display still flicker at 25 Hz?',
          choices: ['Each full cycle lasts 40 ms, about as long as the eye’s averaging time, so the eye sees the brightness ripple', 'The digits are lit for too short a time to be seen at all', 'The resistor is too large', 'The transistors cannot switch at 25 Hz'],
          answer: 0,
          explain: 'The eye averages over a few tens of milliseconds. With a 40 ms cycle the dark gaps are long enough to notice.',
        },
      },
      {
        title: 'Steady at 100 Hz',
        md: 'Set **100 Hz**.',
        check: { all: [{ key: 'auto', op: 'eq', value: false }, { key: 'refresh', op: 'approx', value: 100, tol: 2 }] },
        apply: { auto: false, refresh: 100 },
        record: [{ key: 'td100', label: 'Time each digit is lit', unit: 'ms', expect: (s) => s.tDigit * 1e3, tolerance: 0.03 }],
        question: {
          type: 'tf',
          q: 'At 100 Hz each digit is on for the same fraction of the time as at 1 Hz.',
          answer: true,
          explain: 'The duty cycle is 1/N = 25 % at any refresh rate; only the length of each slot changes (2.5 ms instead of 250 ms).',
        },
      },
      {
        title: 'Segment current with 330 Ω',
        md: 'Choose the **330 Ω** segment resistor and read the currents in the inset circuit.',
        check: { key: 'r', op: 'eq', value: 330 },
        apply: { r: 330 },
        record: [
          { key: 'g330', label: 'Conductance 1/R', unit: 'mS', expect: (s) => 1000 / s.r, tolerance: 0.01 },
          { key: 'i330', label: 'Peak segment current', unit: 'mA', expect: (s) => s.ipeak * 1e3, tolerance: 0.02 },
          { key: 'a330', label: 'Average segment current', unit: 'mA', expect: (s) => s.iavg * 1e3, tolerance: 0.02 },
        ],
      },
      {
        title: '220 Ω',
        md: 'Change to **220 Ω**.',
        check: { key: 'r', op: 'eq', value: 220 },
        apply: { r: 220 },
        record: [
          { key: 'g220', label: 'Conductance 1/R', unit: 'mS', expect: (s) => 1000 / s.r, tolerance: 0.01 },
          { key: 'i220', label: 'Peak segment current', unit: 'mA', expect: (s) => s.ipeak * 1e3, tolerance: 0.02 },
        ],
      },
      {
        title: '150 Ω',
        md: 'Change to **150 Ω**.',
        check: { key: 'r', op: 'eq', value: 150 },
        apply: { r: 150 },
        record: [
          { key: 'g150', label: 'Conductance 1/R', unit: 'mS', expect: (s) => 1000 / s.r, tolerance: 0.01 },
          { key: 'i150', label: 'Peak segment current', unit: 'mA', expect: (s) => s.ipeak * 1e3, tolerance: 0.02 },
        ],
      },
      {
        title: '100 Ω',
        md: 'Change to **100 Ω**.',
        check: { key: 'r', op: 'eq', value: 100 },
        apply: { r: 100 },
        record: [
          { key: 'g100', label: 'Conductance 1/R', unit: 'mS', expect: (s) => 1000 / s.r, tolerance: 0.01 },
          { key: 'i100', label: 'Peak segment current', unit: 'mA', expect: (s) => s.ipeak * 1e3, tolerance: 0.02 },
          { key: 'a100', label: 'Average segment current', unit: 'mA', expect: (s) => s.iavg * 1e3, tolerance: 0.02 },
        ],
      },
      {
        title: 'Peak current against 1/R',
        md: 'Your four readings:',
        plot: { x: ['g330', 'g220', 'g150', 'g100'], y: ['i330', 'i220', 'i150', 'i100'], xLabel: '1/R (mS)', yLabel: 'peak segment current (mA)' },
        question: {
          type: 'numeric',
          q: 'The slope of your line is the voltage across the resistor. With a 5 V drive and 0.1 V across the transistor, what forward voltage does that give for the LEDs?',
          answer: 2.0,
          unit: 'V',
          tolerance: 0.03,
          calc: [{ expr: '29e-3*100', label: 'Voltage across R at 100 Ω', unit: 'V' }, { expr: '5-0.1-Ans', label: 'LED forward voltage', unit: 'V' }],
          explain: R`At 100 Ω the peak is 29 mA, so 2.9 V is across the resistor; $5 - 0.1 - 2.9 = 2.0$ V for the LED.`,
        },
      },
      {
        title: 'Brightness and the eye',
        md: 'Compare the peak and average currents you recorded with 330 Ω and 100 Ω.',
        question: {
          type: 'mcq',
          q: 'A steadily lit (not multiplexed) segment at 7 mA looks about as bright as one of these multiplexed segments. Which resistor gives that?',
          choices: ['100 Ω — 29 mA peak, about 7 mA average', '330 Ω — 8.8 mA peak', '220 Ω — 13 mA peak', 'Any of them: multiplexing does not change the brightness'],
          answer: 0,
          explain: 'The eye responds to the average current, which is the peak divided by 4 here. 29 mA × 1/4 ≈ 7 mA.',
        },
      },
    ],
    conclusion:
      'Each of the four digits is lit for $1/(4 f_{refresh})$ — a quarter of every cycle, whatever the refresh rate — and above roughly 60–100 Hz the eye averages the flashes into a steady picture. Because each segment is on only a quarter of the time, it needs four times the current while it is on: the peak current is set by the resistor, $I = (V - V_F - V_{CE})/R$, and the average is a quarter of it.',
  });
})();
