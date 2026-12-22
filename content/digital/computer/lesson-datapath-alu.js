/* Digital → Computer design — lesson: Datapaths, ALUs and shifters */
(function () {
  'use strict';
  const R = String.raw;
  const X = EL.rtlKit;
  const SV = X.svg;
  const S = SV.S;
  const MUTED = 'var(--c-muted)', ACC = 'var(--c-accent)', DIG = 'var(--c-digital)';

  /* ------------------------------------------------------------------ figures */
  /** Phone version of a figure: the same drawing with larger lettering (it is shown at about two thirds of its size). */
  const bigText = (svg, k = 1.25) => svg.replace(/font:(\d+) ([\d.]+)px/g, (m, w, z) => 'font:' + w + ' ' + Math.round(z * k * 10) / 10 + 'px');
  /** The datapath of this course (the same layout as the datapath-control-word bench). */
  function datapathSvg() {
    let s = S.open(530, 380, 'Datapath: a register file with read ports A and B, a multiplexer for a constant K, a shifter, an ALU with status flags, a memory and a write-back multiplexer');
    const ctl = (x, y, t) => S.text(x, y, t, { anchor: 'end', size: 11.5, w: 700, col: ACC });
    // register file
    s += S.rect(150, 22, 338, 76, { r: 8, col: 'var(--c-line)', w: 1.4 });
    s += S.text(150, 13, 'register file (4 × 8 bits)', { size: 11.5, w: 700, col: MUTED });
    for (let i = 0; i < 4; i++) s += SV.reg(160 + 82 * i, 36, 74, 46, 'R' + i);
    s += S.text(238, 94, 'A', { anchor: 'middle', size: 10, w: 700, col: MUTED }) + S.text(402, 94, 'B', { anchor: 'middle', size: 10, w: 700, col: MUTED });
    s += ctl(230, 114, 'SA') + ctl(394, 114, 'SB') + S.text(500, 50, 'D', { anchor: 'middle', size: 10, w: 700, col: MUTED });
    s += S.text(518, 13, 'DST, WE', { anchor: 'end', size: 11.5, w: 700, col: ACC });
    // bus A
    s += S.arrow([[238, 98], [238, 238], [268, 238], [268, 248]], { col: DIG });
    s += SV.slash(238, 130, 8);
    // bus B, K, B multiplexer
    s += S.arrow([[402, 98], [402, 152]], { col: DIG });
    s += S.rect(424, 124, 40, 20, { r: 5 }) + S.text(444, 138.5, 'K', { anchor: 'middle', size: 12, w: 700 });
    s += S.arrow([[444, 144], [444, 152]], { head: 6 });
    const mb = SV.mux(381, 152, 84, 20, 2, { inLabels: ['0', '1'], slope: 0.18 });
    s += mb.svg + ctl(376, 167, 'BK');
    // shifter
    s += S.arrow([[423, 172], [423, 198]], { col: DIG });
    s += S.rect(386, 198, 74, 24, { r: 5 }) + S.text(423, 214, 'Shifter', { anchor: 'middle', size: 11.5, w: 700 });
    s += ctl(380, 214, 'SH');
    s += S.arrow([[423, 222], [423, 238], [392, 238], [392, 248]], { col: DIG });
    // memory data in (with a hop over bus A) and address
    s += S.dot(423, 186, { col: DIG }) + S.line([[423, 186], [244, 186]], { col: DIG });
    s += '<path d="M244 186 A6 6 0 0 0 232 186" style="fill:none;stroke:' + DIG + ';stroke-width:1.8"/>';
    s += S.arrow([[232, 186], [126, 186]], { col: DIG });
    s += S.text(180, 180, 'data in', { anchor: 'middle', size: 10.5, w: 600, col: MUTED });
    s += S.dot(238, 216, { col: DIG }) + S.arrow([[238, 216], [126, 216]], { col: DIG });
    s += S.text(180, 230, 'address', { anchor: 'middle', size: 10.5, w: 600, col: MUTED });
    s += S.rect(4, 136, 120, 144, { r: 8 });
    s += S.text(64, 200, 'Memory', { anchor: 'middle', size: 13, w: 700 }) + S.text(64, 218, '16 × 8', { anchor: 'middle', size: 11, w: 600, col: MUTED });
    s += S.text(64, 156, 'MW', { anchor: 'middle', size: 11.5, w: 700, col: ACC });
    // ALU and flags
    const al = SV.alu(230, 248, 200, 52, { label: 'ALU' });
    s += al.svg + ctl(234, 272, 'FN');
    s += S.arrow([[410, 274], [440, 274]]);
    s += S.rect(440, 260, 70, 30, { r: 6 }) + S.text(475, 280, 'Z N C V', { anchor: 'middle', size: 11.5, w: 700, mono: true });
    s += S.text(475, 304, 'status', { anchor: 'middle', size: 10.5, w: 600, col: MUTED });
    s += S.arrow([[330, 300], [330, 328]], { col: DIG }) + S.text(338, 318, 'F', { size: 11, w: 700, col: MUTED });
    // memory data out and write-back multiplexer
    s += S.arrow([[64, 280], [64, 316], [282, 316], [282, 328]], { col: DIG });
    s += S.text(150, 310, 'data out', { anchor: 'middle', size: 10.5, w: 600, col: MUTED });
    const md = SV.mux(258, 328, 96, 20, 2, { inLabels: ['1', '0'], slope: 0.18 });
    s += md.svg + ctl(252, 343, 'MR');
    s += S.arrow([[306, 348], [306, 366], [518, 366], [518, 60], [488, 60]], { col: DIG });
    s += S.text(440, 360, 'write data', { anchor: 'middle', size: 10.5, w: 600, col: MUTED });
    return s + '</svg>';
  }

  /** Inside the register file: decoder for the write port, two multiplexers for the read ports. */
  function regFileSvg() {
    let s = S.open(460, 300, 'Register file: a decoder turns the destination address and write enable into one load enable per register; two multiplexers select the registers for read ports A and B');
    s += S.rect(60, 26, 360, 34, { r: 6 });
    s += S.text(240, 48, '2-to-4 decoder, enabled by WE', { anchor: 'middle', size: 12, w: 700 });
    s += S.arrow([[14, 36], [60, 36]], { col: ACC }) + S.text(14, 30, 'DST', { size: 10.5, w: 700, col: ACC });
    s += S.arrow([[14, 52], [60, 52]], { col: ACC }) + S.text(14, 68, 'WE', { size: 10.5, w: 700, col: ACC });
    s += S.line([[14, 96], [436, 96]], { w: 2.6, col: DIG });
    s += S.text(16, 90, 'write data D', { size: 10.5, w: 700, col: DIG });
    const cx = (i) => 100 + 90 * i;
    for (let i = 0; i < 4; i++) {
      s += S.dot(cx(i) - 14, 96, { col: DIG }) + S.arrow([[cx(i) - 14, 96], [cx(i) - 14, 118]], { col: DIG, head: 6 });
      s += S.arrow([[cx(i) + 14, 60], [cx(i) + 14, 118]], { col: ACC, head: 6, w: 1.4 });
      s += S.text(cx(i) + 18, 78, 'LD_' + i, { size: 9.5, w: 700, col: ACC });
      s += SV.reg(cx(i) - 40, 118, 80, 36, 'R' + i);
      const ry = 170 + 10 * i;
      s += S.line([[cx(i), 154], [cx(i), ry]]) + S.dot(cx(i), ry);
      s += S.line([[50, ry], [420, ry]], { w: 1.4 });
    }
    const ma = SV.mux(40, 226, 180, 26, 4, { label: 'MUX A', inLabels: ['0', '1', '2', '3'] });
    const mb = SV.mux(250, 226, 180, 26, 4, { label: 'MUX B', inLabels: ['0', '1', '2', '3'] });
    for (let i = 0; i < 4; i++) {
      const ry = 170 + 10 * i;
      s += S.dot(ma.ins[i][0], ry) + S.line([[ma.ins[i][0], ry], ma.ins[i]], { w: 1.4 });
      s += S.dot(mb.ins[i][0], ry) + S.line([[mb.ins[i][0], ry], mb.ins[i]], { w: 1.4 });
    }
    s += ma.svg + mb.svg;
    s += S.arrow([ma.out, [ma.out[0], 290]], { col: DIG }) + S.text(ma.out[0] + 8, 288, 'read port A', { size: 10.5, w: 700, col: DIG });
    s += S.arrow([mb.out, [mb.out[0], 290]], { col: DIG }) + S.text(mb.out[0] + 8, 288, 'read port B', { size: 10.5, w: 700, col: DIG });
    s += S.arrow([[ma.side[0] + 26, ma.side[1]], [ma.side[0] + 2, ma.side[1]]], { w: 1.4, col: ACC, head: 6 }) + S.text(ma.side[0] + 28, ma.side[1] + 4, 'SA', { size: 10.5, w: 700, col: ACC });
    s += S.arrow([[mb.side[0] + 26, mb.side[1]], [mb.side[0] + 2, mb.side[1]]], { w: 1.4, col: ACC, head: 6 }) + S.text(mb.side[0] + 28, mb.side[1] + 4, 'SB', { size: 10.5, w: 700, col: ACC });
    return s + '</svg>';
  }

  /** The ALU: B-input logic and adder, logic unit, output multiplexer, flags. */
  function aluSvg() {
    let s = S.open(470, 316, 'ALU: the B-input logic feeds an 8-bit adder; a logic unit works in parallel; a multiplexer controlled by f3 picks the result F; Z, N, C and V are formed from F and the adder carries');
    const box = (x, y, w, h, t1, t2) => S.rect(x, y, w, h, { r: 7 }) + S.text(x + w / 2, y + h / 2 + (t2 ? -3 : 4.5), t1, { anchor: 'middle', size: 12, w: 700 }) + (t2 ? S.text(x + w / 2, y + h / 2 + 13, t2, { anchor: 'middle', size: 10.5, w: 600, col: MUTED }) : '');
    s += S.text(110, 14, 'A', { anchor: 'middle', size: 13, w: 700, col: DIG }) + S.text(330, 14, 'B', { anchor: 'middle', size: 13, w: 700, col: DIG });
    s += S.line([[110, 20], [110, 100]], { col: DIG }) + S.dot(110, 100, { col: DIG });
    s += S.arrow([[110, 100], [110, 124]], { col: DIG }) + S.arrow([[110, 100], [250, 100], [250, 124]], { col: DIG });
    s += S.line([[330, 20], [330, 44]], { col: DIG }) + S.dot(330, 30, { col: DIG }) + S.arrow([[330, 30], [150, 30], [150, 124]], { col: DIG });
    s += S.arrow([[330, 30], [330, 46]], { col: DIG });
    s += box(270, 46, 120, 38, 'B-input logic', 'Y = (B·E) ⊕ I');
    s += S.arrow([[426, 58], [390, 58]], { col: ACC, w: 1.4, head: 6 }) + S.text(430, 62, 'E = f_2', { size: 10.5, w: 700, col: ACC });
    s += S.arrow([[426, 74], [390, 74]], { col: ACC, w: 1.4, head: 6 }) + S.text(430, 78, 'I = f_1', { size: 10.5, w: 700, col: ACC });
    s += S.arrow([[330, 84], [330, 124]], { col: DIG }) + S.text(336, 108, 'Y', { size: 11, w: 700, col: MUTED });
    s += box(210, 124, 180, 44, '8-bit adder', 'A + Y + C_{in}');
    s += S.arrow([[430, 146], [390, 146]], { col: ACC, w: 1.4, head: 6 }) + S.text(408, 140, 'C_{in} = f_0', { size: 10.5, w: 700, col: ACC });
    s += box(40, 124, 150, 44, 'Logic unit', 'AND OR XOR NOT …');
    s += S.arrow([[14, 186], [70, 186], [70, 168]], { col: ACC, w: 1.4, head: 6 }) + S.text(14, 200, 'f_2f_1f_0', { size: 10.5, w: 700, col: ACC });
    const m = SV.mux(140, 212, 180, 24, 2, { inLabels: ['1', '0'], label: 'MUX' });
    s += S.arrow([[115, 168], [115, 196], [m.ins[0][0], 196], m.ins[0]]) + S.arrow([[300, 168], [300, 196], [m.ins[1][0], 196], m.ins[1]]);
    s += m.svg + S.arrow([[m.side[0] + 30, m.side[1]], [m.side[0] + 2, m.side[1]]], { col: ACC, w: 1.4, head: 6 }) + S.text(m.side[0] + 32, m.side[1] + 4, 'f_3', { size: 10.5, w: 700, col: ACC });
    s += S.arrow([m.out, [m.out[0], 300]], { col: DIG }) + S.text(m.out[0] - 8, 298, 'F', { anchor: 'end', size: 13, w: 700, col: DIG });
    s += S.dot(m.out[0], 262, { col: DIG }) + S.arrow([[m.out[0], 262], [330, 262]], { w: 1.4 });
    s += S.arrow([[390, 160], [446, 160], [446, 248]], { w: 1.4 }) + S.text(440, 204, 'c_8, c_7', { anchor: 'end', size: 10.5, w: 600, col: MUTED });
    s += box(330, 248, 132, 34, 'Z  N  C  V', '');
    s += S.text(396, 300, 'status flags', { anchor: 'middle', size: 10.5, w: 600, col: MUTED });
    return s + '</svg>';
  }

  const VHDL = "library ieee;\nuse ieee.std_logic_1164.all;\nuse ieee.numeric_std.all;\n\nentity alu8 is\n  port (\n    a, b       : in  unsigned(7 downto 0);\n    fn         : in  std_logic_vector(3 downto 0);\n    f          : out unsigned(7 downto 0);\n    z, n, c, v : out std_logic\n  );\nend entity;\n\narchitecture rtl of alu8 is\n  signal r : unsigned(7 downto 0);\nbegin\n  process (a, b, fn)\n    variable y : unsigned(7 downto 0);\n    variable s : unsigned(8 downto 0);  -- 9 bits: carry\n  begin\n    y := (others => fn(1));             -- I = f1\n    if fn(2) = '1' then                 -- E = f2\n      y := b xor y;\n    end if;\n    s := ('0' & a) + ('0' & y);\n    if fn(0) = '1' then                 -- Cin = f0\n      s := s + 1;\n    end if;\n    c <= '0';\n    v <= '0';\n    if fn(3) = '0' then                 -- adder\n      r <= s(7 downto 0);\n      c <= s(8);\n      v <= (a(7) xnor y(7)) and (a(7) xor s(7));\n    else                                -- logic unit\n      case fn(2 downto 0) is\n        when \"000\"  => r <= b;\n        when \"001\"  => r <= a and b;\n        when \"010\"  => r <= a or b;\n        when \"011\"  => r <= a xor b;\n        when \"100\"  => r <= not a;\n        when \"101\"  => r <= not b;\n        when \"110\"  => r <= a and not b;\n        when others => r <= (others => '0');\n      end case;\n    end if;\n  end process;\n  f <= r;\n  z <= '1' when r = 0 else '0';\n  n <= r(7);\nend architecture;";
  const VERILOG = "module alu8 (\n  input  [7:0] a, b,\n  input  [3:0] fn,       // function select f3 f2 f1 f0\n  output reg [7:0] f,\n  output z, n,\n  output reg c, v\n);\n  // B-input logic: Y = (B and E) xor I, E = f2, I = f1\n  wire [7:0] y = ({8{fn[2]}} & b) ^ {8{fn[1]}};\n  wire [8:0] s = a + y + fn[0];   // 9 bits: carry out\n  always @* begin\n    c = 1'b0;\n    v = 1'b0;\n    if (!fn[3]) begin                 // adder\n      f = s[7:0];\n      c = s[8];\n      v = (a[7] == y[7]) && (s[7] != a[7]);\n    end else\n      case (fn[2:0])                  // logic unit\n        3'b000:  f = b;\n        3'b001:  f = a & b;\n        3'b010:  f = a | b;\n        3'b011:  f = a ^ b;\n        3'b100:  f = ~a;\n        3'b101:  f = ~b;\n        3'b110:  f = a & ~b;\n        default: f = 8'd0;\n      endcase\n  end\n  assign z = (f == 8'd0);\n  assign n = f[7];\nendmodule";

  EL.lesson({
    id: 'datapath-alu',
    subcategory: 'computer',
    title: 'Datapaths, ALUs and shifters',
    summary: 'The engine room of a processor: a register file with two read ports and one write port, an ALU built from an adder and a logic unit, the status flags Z, N, C and V, logical, arithmetic and barrel shifters, and the control word that sets all of them for one clock cycle.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Name the parts of a datapath — register file, function unit, constant input, memory path — and trace one register transfer through them',
      'Build an ALU from an adder with B-input logic plus a logic unit, and explain what each function-select code does',
      'Work out the status flags Z, N, C and V, and explain why C and V answer different questions',
      'Tell logical, arithmetic and rotate shifts apart, and explain how a barrel shifter shifts by any amount in one pass',
      'Encode a register transfer as a control word, and decode a control word back into RTL',
    ],
    references: [
      { book: 'mano', where: 'Chapter 8, sections 8-1 to 8-6 (datapaths, the ALU, the shifter and the control word)' },
      { book: 'hwang', where: 'Chapter 4 (the arithmetic logic unit) and Chapter 9 (datapaths)' },
      { book: 'kleitz', where: 'Chapter 7, Arithmetic Operations and Circuits (7-10 Arithmetic/Logic Units)' },
      { book: 'maini', where: 'Chapter 7, Arithmetic Circuits (7.7 Arithmetic Logic Unit (ALU)); Chapter 13, Microprocessors (13.3 Inside a Microprocessor)' },
      { book: 'sarkar', where: 'Chapter 6, Application (6.4 4-Bit Arithmetic and Logic Unit (74181))' },
    ],
    tags: ['datapath', 'register file', 'ALU', 'status flags', 'overflow', 'carry', 'barrel shifter', 'control word'],
    blocks: [
      {
        type: 'text',
        md:
          'A video game moves a ball across the screen. Sixty times a second the program does the same few things: `x ← x + vx`, `y ← y + vy`, and if the ball hits a wall, `vx ← −vx`. Each of these is a register transfer: fetch two numbers, combine them, store the result.\n\n' +
          'Picture a kitchen. The **register file** is a shelf of jars, the **ALU** is the worktop with its tools, and a small card says, for this step of the recipe: *take jars 1 and 2, use the mixer, put the result in jar 3*. The card is the **control word**. A new card every clock cycle, and the same kitchen can cook anything. The shelf, the worktop and the paths between them form the [[Datapath|datapath]].',
      },
      { type: 'text', md: '## The parts of a datapath' },
      {
        type: 'figure',
        svg: datapathSvg(),
        svgNarrow: bigText(datapathSvg()),
        caption: 'The datapath used in this lesson. The arrows carry 8-bit data; the names beside the blocks (SA, SB, BK, SH, FN, MR, MW, DST, WE) are the control inputs set by the control word. In one clock cycle two registers are read, the B operand may be replaced by the constant K and shifted, the ALU combines A and B, and the result F — or a word from memory — is written back into one register at the clock edge.',
      },
      {
        type: 'text',
        md:
          '* The **register file** holds the working values. It has two read ports, A and B, and one write port D.\n' +
          '* The **function unit** does the work: here a one-place **shifter** on the B side followed by the **ALU** (arithmetic logic unit). The ALU also produces four [[Status flag|status flags]].\n' +
          '* A **constant input** K lets the control word itself supply a number, for example the 10 in $R0 \\leftarrow R0 + 10$. Processors call this an *immediate* operand.\n' +
          '* The **memory** path: bus A gives the address, the B operand is the data to store, and the word read from memory can be written back instead of F.\n' +
          '* Multiplexers (BK, MR) choose between alternative sources.\n\n' +
          'Drawings of datapaths follow a few conventions: a slash with a number gives the width of a bus, control inputs enter the side of a block with their name, and status outputs leave it. Everything between two register edges is combinational — so the whole path from read port to write port must settle within one clock period.',
      },
      { type: 'text', md: '## The register file' },
      {
        type: 'text',
        md:
          'A [[Register file|register file]] is a small, fast memory of registers with several ports. An ALU operation needs **two** operands in the same cycle, so the file has two [[Read port|read ports]], each with its own address (SA, SB). Reading is combinational: the selected register simply appears at the port. Writing goes through the single **write port**: the destination address DST and the write enable WE choose which register loads the write data at the clock edge.\n\n' +
          'Inside, it is nothing new. A [[Decoder|decoder]] turns DST into one load enable per register, gated by WE, and two [[Multiplexer|multiplexers]] pick the registers for the read ports.',
      },
      {
        type: 'figure',
        svg: regFileSvg(),
        caption: 'Inside a 4 × 8 register file. The decoder makes $LD_i = 1$ for the register whose number is DST, only when WE = 1. Each read port is a 4-to-1 multiplexer reading all four registers.',
      },
      {
        type: 'formula',
        tex: R`LD_i = WE \cdot (DST = i) \qquad \text{port A} = R_{SA} \qquad \text{port B} = R_{SB}`,
        caption: 'One write port and two read ports',
        where: [['WE', 'write enable of the register file'], ['DST', 'address of the register to write'], ['SA, SB', 'addresses of the registers read on ports A and B'], [R`LD_i`, 'load enable of register i']],
      },
      {
        type: 'text',
        md: 'Because the write happens only at the edge, a register can be read and written in the same cycle: $R1 \\leftarrow R1 + R2$ reads the old R1, and the new value appears after the edge. With $k$ address bits a file holds $2^{k}$ registers; real processors have 16 or 32, and fast ones have more ports so that several instructions can read their operands at once.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A register file holds 32 registers of 64 bits with two read ports and one write port. How many address bits does the control word need for the three ports together?',
          answer: 15,
          tolerance: 0,
          calc: '3*log(32)/log(2)',
          explain: '32 registers need 5 address bits ($2^5 = 32$). Each port has its own address: SA, SB and DST, so $3 \\times 5 = 15$ bits. The register width (64) does not matter.',
        },
      },
      { type: 'text', md: '## An ALU from an adder' },
      {
        type: 'text',
        md:
          'The [[ALU|ALU]] computes one of several functions of A and B, chosen by a [[Function select|function-select]] code. The arithmetic half needs surprisingly little: one 8-bit [[Ripple-carry adder|adder]] that computes $A + Y + C_{in}$, with a little logic in front of its B input that decides what Y is. Two control bits are enough: **E** passes B on (or replaces it with 0), and **I** inverts every bit — a row of [[Controlled inverter|controlled inverters]].',
      },
      {
        type: 'formula',
        tex: R`Y_i = (B_i \cdot E) \oplus I \qquad F = A + Y + C_{in}`,
        caption: 'B-input logic and adder: eight arithmetic functions from three control bits',
        where: [['E', 'enable B: 1 = use B, 0 = use 0'], ['I', 'invert: 1 = complement every bit of Y'], [R`C_{in}`, 'carry into bit 0 of the adder'], ['F', 'result (8 bits); the carry out of bit 7 becomes the C flag']],
      },
      {
        type: 'text',
        md:
          'Subtraction comes for free: with E = 1 and I = 1 the adder sees $\\overline{B}$, and with $C_{in} = 1$ it computes $A + \\overline{B} + 1 = A - B$ in [[Two’s complement|two’s complement]] ([Signed numbers](#lesson-signed-numbers)). With E = 0 and I = 1, Y is 1111 1111, which is −1: so $A + Y$ is a decrement.\n\n' +
          'A separate **logic unit** computes bitwise functions, one gate per bit, with no carries. A last multiplexer picks the adder or the logic unit. The 4-bit function select $FN = f_3f_2f_1f_0$ of our ALU is: $f_3$ chooses the unit; for the adder $f_2f_1f_0 = E\\,I\\,C_{in}$; for the logic unit $f_2f_1f_0$ picks the operation.',
      },
      {
        type: 'figure',
        svg: aluSvg(),
        svgNarrow: bigText(aluSvg()),
        caption: 'The ALU of this course. The adder and the logic unit both work all the time; $f_3$ decides which result becomes F. The flags are formed from F and from the two highest carries of the adder.',
      },
      {
        type: 'table',
        caption: 'Function select FN of the course ALU',
        head: ['FN', 'F', 'Operation', 'FN', 'F', 'Operation'],
        rows: [
          ['0000', '$A$', 'transfer A', '1000', '$B$', 'transfer B'],
          ['0001', '$A + 1$', 'increment', '1001', '$A \\wedge B$', 'AND'],
          ['0010', '$A - 1$', 'decrement', '1010', '$A \\vee B$', 'OR'],
          ['0011', '$A$', 'transfer, C = 1', '1011', '$A \\oplus B$', 'XOR'],
          ['0100', '$A + B$', 'add', '1100', '$\\overline{A}$', 'NOT A'],
          ['0101', '$A + B + 1$', 'add plus 1', '1101', '$\\overline{B}$', 'NOT B'],
          ['0110', '$A + \\overline{B}$', 'A − B − 1', '1110', '$A \\wedge \\overline{B}$', 'clear bits of A'],
          ['0111', '$A - B$', 'subtract', '1111', '$0$', 'clear'],
        ],
      },
      {
        type: 'sim',
        id: 'alu-explorer',
        params: { a: 100, b: 50, fn: 4 },
        caption: 'The ALU opened up. Change FN and watch which path is used; click bits of A and B, and follow the carries $c_1 \\dots c_8$ in the bit view. The *Try* buttons load cases where C and V disagree.',
      },
      { type: 'text', md: '## Status flags' },
      {
        type: 'text',
        md: 'Besides F the ALU reports four facts about the result. These [[Status flag|status flags]] are what a controller — or a conditional branch in a program — uses to make decisions.',
      },
      {
        type: 'table',
        caption: 'The four status flags',
        head: ['Flag', 'Meaning', 'Logic'],
        rows: [
          ['Z (zero)', 'every bit of F is 0', '$Z = \\overline{F_7 \\vee F_6 \\vee \\dots \\vee F_0}$'],
          ['N (negative)', 'F is negative when read as a signed number', '$N = F_7$'],
          ['C (carry)', 'unsigned result did not fit in 8 bits; after A − B: no borrow', '$C = c_8$'],
          ['V (overflow)', 'signed result did not fit in 8 bits', '$V = c_8 \\oplus c_7$'],
        ],
      },
      {
        type: 'formula',
        tex: R`V = c_8 \oplus c_7`,
        caption: 'Signed overflow: the carry into the sign bit differs from the carry out of it',
        where: [[R`c_8`, 'carry out of bit 7 (the C flag)'], [R`c_7`, 'carry from bit 6 into bit 7, the sign bit']],
      },
      {
        type: 'text',
        md:
          'C and V answer **different questions** about the same 8 bits. The adder does not know whether you mean the bits as unsigned numbers (0 to 255) or as signed ones (−128 to 127); it simply adds. C says whether the answer is wrong *as unsigned numbers*, V whether it is wrong *as signed numbers* ([[Overflow|overflow]]). The software, or the designer, reads the flag that matches what the bits mean. In our ALU the logic operations clear both C and V.',
      },
      {
        type: 'table',
        caption: 'Four additions and subtractions and their flags (8 bits)',
        head: ['Operation', 'F', 'Unsigned view', 'Signed view', 'C', 'V'],
        rows: [
          ['200 + 100', '0010 1100 = 44', '300 does not fit', '−56 + 100 = 44 ✓', '1', '0'],
          ['100 + 50', '1001 0110 = 150', '150 ✓', '100 + 50 gives −106', '0', '1'],
          ['156 + 156', '0011 1000 = 56', '312 does not fit', '−100 + (−100) gives 56', '1', '1'],
          ['50 − 80', '1110 0010 = 226', 'borrow: 50 < 80', '50 − 80 = −30 ✓', '0', '0'],
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Carry after a subtraction',
        md: 'Our ALU subtracts by adding $\\overline{B} + 1$, so after $A - B$ the carry is 1 when **no** borrow occurred, that is when $A \\ge B$ as unsigned numbers. ARM processors keep this convention; x86 processors invert the carry after a subtraction so that C = 1 means “borrow”. Always check which one a processor uses.',
      },
      {
        type: 'example',
        title: 'Flags after an addition',
        problem: 'The ALU adds A = 0111 0101 and B = 0100 0110 (FN = 0100). Find F and the four flags, and say whether the result is right as unsigned and as signed numbers.',
        steps: [
          'Add: 117 + 70 = 187 = 1011 1011. That fits in 8 bits, so there is no carry out: $c_8 = 0$.',
          'Carry into bit 7: the low seven bits are 111 0101 + 100 0110 = 117 + 70 = 187 ≥ 128, so $c_7 = 1$.',
          '$Z = 0$ (F is not zero), $N = F_7 = 1$, $C = c_8 = 0$, $V = c_8 \\oplus c_7 = 1$.',
          'Unsigned: 117 + 70 = 187 — correct, as C = 0 says. Signed: both operands are positive (+117, +70) but F reads as −69. V = 1 flags exactly this.',
        ],
        answer: 'F = 1011 1011; Z = 0, N = 1, C = 0, V = 1. Right as unsigned numbers, wrong as signed numbers.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'The ALU computes A − B with A = B = 30. Which flags are set?',
          choices: ['Z = 1 and C = 1', 'Z = 1 only', 'Z = 1 and N = 1', 'Z = 1, C = 1 and V = 1'],
          answer: 0,
          explain: '$30 + \\overline{30} + 1 = 30 + 225 + 1 = 256$: the 8-bit result is 0 (Z = 1) with a carry out (C = 1, meaning no borrow: A ≥ B). F is not negative, and there is no signed overflow.',
        },
      },
      { type: 'text', md: '## Shifters' },
      {
        type: 'text',
        md:
          'A shift moves every bit of a word one or more places. What enters at the empty end decides the kind of shift:\n\n' +
          '* A [[Logical shift|logical shift]] fills with 0. Left by one doubles an unsigned number, right by one halves it (dropping the remainder).\n' +
          '* An [[Arithmetic shift|arithmetic shift]] right copies the sign bit into the empty place, so a signed number keeps its sign: it divides by 2, rounding toward −∞. (An arithmetic shift left is the same as a logical one; it overflows when the sign bit changes.)\n' +
          '* A [[Rotate|rotate]] feeds the bit that falls out at one end back in at the other, so no bit is lost.',
      },
      {
        type: 'table',
        caption: 'The shifts of one place applied to 1011 0110 (182, or −74 as a signed number)',
        head: ['Shift', 'Result', 'Value'],
        rows: [
          ['logical left (sl)', '0110 1100', '108 = 2 × 182 − 256 (bit 7 lost)'],
          ['logical right (sr)', '0101 1011', '91 = 182 ÷ 2'],
          ['arithmetic right (asr)', '1101 1011', '−37 = −74 ÷ 2'],
          ['rotate left (rol)', '0110 1101', 'bit 7 went to bit 0'],
          ['rotate right (ror)', '0101 1011', 'bit 0 (a 0) went to bit 7'],
        ],
      },
      {
        type: 'text',
        md:
          'A one-place shifter is only wiring and a multiplexer per bit: output bit $i$ takes input bit $i-1$, $i+1$ or $i$. To shift by **any** amount in one clock, a [[Barrel shifter|barrel shifter]] chains $\\log_2 n$ such stages. Stage $k$ shifts by $2^{k}$ places or not at all, controlled by bit $k$ of the shift amount. Shifting 8 bits by 5 = 101₂ means: stage 0 shifts by 1, stage 1 does nothing, stage 2 shifts by 4.',
      },
      {
        type: 'formula',
        tex: R`\text{stages} = \log_2 n \qquad \text{multiplexers} = n \log_2 n`,
        caption: 'Size of a barrel shifter',
        where: [['n', 'word width in bits (a power of two)'], [R`\log_2 n`, 'stages, one per bit of the shift amount; also the delay in multiplexers']],
      },
      {
        type: 'sim',
        id: 'barrel-shifter',
        params: { x: 182, amt: 3, mode: 'lsl' },
        caption: 'A barrel shifter for 8 bits: three stages of 2-to-1 multiplexers shifting by 1, 2 and 4. Pick the amount and the kind of shift and watch the bits pass the stages; dashed wires show what enters at the empty end.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'An arithmetic shift right of 1111 0011 (−13) by one place gives 1111 1001 (−7).',
          answer: true,
          explain: 'The bits move right and the sign bit 1 is copied into bit 7: 1111 1001 = −7. Dividing −13 by 2 gives −6.5, and an arithmetic shift rounds toward −∞, giving −7.',
        },
      },
      { type: 'text', md: '## The control word' },
      {
        type: 'text',
        md:
          'Every control input of the datapath needs a value in every clock cycle. Written side by side they form the [[Control word|control word]] — 16 bits in our datapath, plus the 8-bit constant K. Each group of bits is a **field** with one job.',
      },
      {
        type: 'table',
        caption: 'The fields of the 16-bit control word, from the most significant bit',
        head: ['Field', 'Bits', 'Meaning'],
        rows: X.CW.map((fd) => [fd.name, String(fd.bits), fd.desc.charAt(0).toUpperCase() + fd.desc.slice(1)]),
      },
      {
        type: 'example',
        title: 'Encoding and decoding control words',
        problem: '(a) Write the control word for $R0 \\leftarrow R2 - R3$. (b) What does the word 00 10 0 00 0000 0 1 00 0 do?',
        steps: [
          '(a) R2 on bus A: SA = 10. R3 on bus B: SB = 11, taken from the register (BK = 0) without shifting (SH = 00).',
          'Subtract: FN = 0111. Write F back (MR = 0), no memory write (MW = 0), into R0 (DST = 00) with WE = 1.',
          'Together: **10 11 0 00 0111 0 0 00 1** (hexadecimal B0E1).',
          '(b) Split into fields: SA = 00, SB = 10, BK = 0, SH = 00, FN = 0000, MR = 0, MW = 1, DST = 00, WE = 0.',
          'WE = 0, so no register changes. MW = 1 writes the B operand, R2, into memory at the address on bus A, which is R0.',
        ],
        answer: '(a) 10 11 0 00 0111 0 0 00 1. (b) $M[R0] \\leftarrow R2$ — a store; FN does not matter because F is not used.',
      },
      {
        type: 'sim',
        id: 'datapath-control-word',
        params: {},
        caption: 'Program the datapath yourself. Set the fields (or click single bits of the word), press *Clock ↑*, and watch the transfer happen. Then pick a challenge: your words are replayed on random register values, so they must work for any contents.',
      },
      {
        type: 'example',
        title: 'Multiplying by a constant with shifts and adds',
        problem: 'Use the datapath to compute $R0 \\leftarrow 5 \\times R1$ in as few clocks as possible. R1 must keep its value.',
        steps: [
          '$5 \\times R1 = R1 + 4 \\times R1$, and the shifter can double the B operand once per pass.',
          'Clock 1: $R0 \\leftarrow \\text{sl}\\ R1$ (twice R1). R1 on bus B (SB = 01), shift left (SH = 01), FN = 1000 passes B; DST = 00, WE = 1: **00 01 0 01 1000 0 0 00 1**.',
          'Clock 2: $R0 \\leftarrow R1 + \\text{sl}\\ R0$, that is R1 + 4 × R1. SA = 01, SB = 00, SH = 01, FN = 0100, DST = 00: **01 00 0 01 0100 0 0 00 1**.',
          'Check with R1 = 13: clock 1 gives R0 = 26, clock 2 gives 13 + 52 = 65 = 5 × 13.',
        ],
        answer: 'Two clocks. Like any arithmetic in 8 bits, the result wraps around when 5 × R1 exceeds 255.',
      },
      {
        type: 'text',
        md: 'A hardware description language writes the whole ALU as one combinational process. The adder, the B-input logic and the logic unit become a few lines, and the synthesis tool builds the gates:',
      },
      {
        type: 'code',
        caption: 'The course ALU in VHDL and Verilog: B-input logic, adder with carry, overflow, and the logic unit. The marked lines are the B-input logic and the V flag.',
        variants: [
          { lang: 'vhdl', code: VHDL, mark: [21, 22, 23, 34] },
          { lang: 'verilog', code: VERILOG, mark: [9, 17] },
        ],
      },
      {
        type: 'keypoints',
        title: 'Key points',
        items: [
          'A datapath is the register file, the function unit (shifter and ALU), the constant input and the memory path, plus the multiplexers that route data between them; a control word sets all of them for one clock.',
          'A register file has two read ports (combinational, addresses SA and SB) and one write port (decoder + load enables, written at the clock edge).',
          'An ALU’s arithmetic half is one adder with B-input logic $Y_i = (B_i E) \\oplus I$: add, subtract, increment, decrement and transfer from three control bits. A logic unit and a multiplexer complete it.',
          'Z and N describe F; C is the carry out (unsigned overflow, or “no borrow” after A − B); $V = c_8 \\oplus c_7$ is signed overflow. C and V are independent.',
          'Logical shifts fill with 0, an arithmetic right shift copies the sign bit, a rotate recirculates bits. A barrel shifter shifts by any amount in $\\log_2 n$ stages of multiplexers.',
          'Encoding a transfer means choosing a value for every field; decoding means splitting the word into fields and reading what each one does.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Why does a register file in a datapath have two read ports but only one write port?',
        choices: ['An ALU operation reads two operands but produces one result per cycle', 'Writing is slower than reading, so one port is enough', 'Two write ports would need two clocks', 'The second read port is used to check the first'],
        answer: 0,
        explain: 'An operation like $R0 \\leftarrow R1 + R2$ needs both operands at once — two read ports — and stores one result — one write port. Processors that run several instructions per cycle add more ports of both kinds.',
      },
      {
        type: 'mcq',
        q: 'In our ALU, which B-input settings make the adder compute $A - 1$?',
        choices: ['E = 0, I = 1, $C_{in}$ = 0', 'E = 1, I = 1, $C_{in}$ = 1', 'E = 0, I = 0, $C_{in}$ = 1', 'E = 1, I = 0, $C_{in}$ = 0'],
        answer: 0,
        explain: 'With E = 0 the B input is replaced by 0, and I = 1 inverts that to 1111 1111, which is −1 in two’s complement. So $A + (-1) + 0 = A - 1$ (FN = 0010). E = 1, I = 1, $C_{in}$ = 1 is $A - B$.',
      },
      {
        type: 'numeric',
        q: 'The ALU adds 1001 0000 and 1011 0000. What is the 8-bit result F as an unsigned decimal number?',
        answer: 64,
        tolerance: 0,
        calc: [{ expr: '144+176', label: '1001 0000 = 144 and 1011 0000 = 176' }, { expr: 'Ans-256', label: 'Only 8 bits are kept: subtract 2⁸ = 256' }],
        explain: '144 + 176 = 320, which does not fit in 8 bits: F = 320 − 256 = **64** = 0100 0000, with C = 1. As signed numbers −112 + (−80) = −192, also out of range, so V = 1 as well.',
      },
      {
        type: 'tf',
        q: 'If an 8-bit addition sets C = 1, the result is also wrong when the bits are read as signed numbers.',
        answer: false,
        explain: 'C and V are independent. 200 + 100 (−56 + 100 as signed numbers) gives C = 1 but V = 0: the 8-bit result 44 is the correct signed answer.',
      },
      {
        type: 'multi',
        q: 'Which statements about $V = c_8 \\oplus c_7$ are true?',
        choices: ['V = 1 is only possible when both operands of the addition have the same sign', 'V = 1 means the result has a different sign from both operands', 'V = 1 whenever the result is negative', 'V is also 1 for every subtraction that borrows'],
        answer: [0, 1],
        explain: 'Adding numbers of opposite signs can never overflow. Signed overflow shows up as a result whose sign differs from the (common) sign of the operands. A negative result alone is normal, and a borrow is a C matter.',
      },
      {
        type: 'mcq',
        q: 'Which shift of 1100 1010 gives 1110 0101?',
        choices: ['Arithmetic shift right', 'Logical shift right', 'Rotate left', 'Logical shift left'],
        answer: 0,
        explain: 'All bits moved right one place and the sign bit 1 was copied into bit 7: an arithmetic shift right (−54 → −27). A logical shift right would give 0110 0101.',
      },
      {
        type: 'numeric',
        q: 'How many 2-to-1 multiplexers does a barrel shifter for 32-bit words need (one per bit per stage)?',
        answer: 160,
        tolerance: 0,
        calc: '32*log(32)/log(2)',
        explain: '$\\log_2 32 = 5$ stages of 32 multiplexers: $32 \\times 5 = 160$. It shifts by any amount from 0 to 31 in one pass through five multiplexers.',
      },
      {
        type: 'mcq',
        q: 'What does the control word 01 01 0 01 0100 0 0 01 1 do in our datapath?',
        choices: ['$R1 \\leftarrow R1 + \\text{sl}\\ R1$, i.e. R1 ← 3 × R1', '$R1 \\leftarrow R1 + R1$', '$R1 \\leftarrow \\text{sl}\\ R1$', '$M[R1] \\leftarrow R1$'],
        answer: 0,
        explain: 'SA = 01 and SB = 01 put R1 on both buses; SH = 01 shifts the B copy left (2 × R1); FN = 0100 adds; DST = 01 with WE = 1 writes R1. So R1 ← R1 + 2 × R1 = 3 × R1.',
      },
      { type: 'gen', exercise: 'alu-result-flags' },
      { type: 'gen', exercise: 'control-word-encode' },
    ],
  });
})();
