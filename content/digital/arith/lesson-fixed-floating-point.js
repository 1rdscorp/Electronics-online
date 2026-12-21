/* Digital → numbers — lesson: Fixed-point and floating-point numbers */
(function () {
  'use strict';
  const R = String.raw;
  const SV = EL.regKit.svg;

  /* Figure: field layout of IEEE 754 single and half precision, with −6.5 as the example. */
  function layoutSvg(narrow) {
    const W = narrow ? 372 : 620, H = narrow ? 214 : 226;
    const pad = narrow ? 6 : 14;
    let s = SV.open(W, H, 'Bit fields of IEEE 754 single precision (1 sign bit, 8 exponent bits, 23 fraction bits) and half precision (1, 5 and 10 bits), filled in for minus 6.5');
    const cols = { s: 'var(--c-bad)', e: 'var(--c-warn)', f: 'var(--c-digital)' };
    const row = (y, bits, eb, title) => {
      const cw = (W - 2 * pad) / bits;
      const fb = bits - 1 - eb;
      // −6.5 = −1.101₂ × 2², exponent field 2 + bias
      const bias = 2 ** (eb - 1) - 1;
      const E = (2 + bias).toString(2).padStart(eb, '0');
      const f = '101'.padEnd(fb, '0');
      const str = '1' + E + f;
      s += SV.text(pad, y - 26, title, { size: 12.5, w: 700 });
      const fields = [['s', 0, 1, 'sign'], ['e', 1, eb, narrow ? 'E (' + eb + ')' : 'exponent E (' + eb + ' bits)'], ['f', 1 + eb, fb, narrow ? 'fraction f (' + fb + ' bits)' : 'fraction f (' + fb + ' bits)']];
      fields.forEach(([k, i0, n, lab]) => {
        const x = pad + i0 * cw;
        s += SV.rect(x, y, n * cw, 28, { col: cols[k], r: 4, fill: 'var(--c-panel)' });
        for (let i = 1; i < n; i++) s += SV.line([[x + i * cw, y + 4], [x + i * cw, y + 24]], { col: cols[k], w: 0.6 });
        if (!(narrow && k === 's')) s += SV.text(x + (n * cw) / 2, y - 7, lab, { anchor: 'middle', size: 11, col: cols[k], w: 700 });
        else s += SV.text(x, y - 7, 's', { size: 11, col: cols[k], w: 700 });
      });
      if (cw >= 10) for (let i = 0; i < bits; i++) s += SV.text(pad + i * cw + cw / 2, y + 18.5, str[i], { anchor: 'middle', size: cw >= 16 ? 11.5 : 9, mono: true, col: str[i] === '1' ? 'var(--c-ink)' : 'var(--c-muted)', w: str[i] === '1' ? 700 : 500 });
      s += SV.text(pad, y + 44, 'bit ' + (bits - 1), { size: 10, col: 'var(--c-muted)' });
      s += SV.text(W - pad, y + 44, 'bit 0', { anchor: 'end', size: 10, col: 'var(--c-muted)' });
    };
    row(44, 32, 8, narrow ? 'Single precision, 32 bits: −6.5' : 'Single precision (32 bits), holding −6.5 = −1.101₂ × 2²  →  hex C0D00000');
    row(144, 16, 5, narrow ? 'Half precision, 16 bits: −6.5' : 'Half precision (16 bits), holding −6.5  →  hex C680');
    return s + '</svg>';
  }

  /* Figure: a toy float with 3 fraction bits on a linear number line — the spacing doubles in every binade. */
  function spacingSvg(narrow) {
    const W = narrow ? 372 : 620, H = narrow ? 164 : 150;
    const x0 = narrow ? 14 : 24, x1 = W - (narrow ? 14 : 24);
    const X = (v) => x0 + (v / 8) * (x1 - x0);
    const y = 62;
    let s = SV.open(W, H, 'The values of a toy floating-point format with three fraction bits on a number line from 0 to 8: the gap between neighboring values doubles at 1, 2 and 4');
    s += SV.line([[x0, y], [x1, y]], { col: 'var(--c-ink)', w: 1.6 });
    const vals = [];
    for (let k = 0; k < 8; k++) vals.push({ v: k / 16, sub: true });
    for (let e = -1; e <= 2; e++) for (let f = 0; f < 8; f++) vals.push({ v: (1 + f / 8) * 2 ** e, sub: false });
    vals.push({ v: 8, sub: false });
    vals.forEach(({ v, sub }) => {
      s += SV.line([[X(v), y - 9], [X(v), y + 9]], { col: sub ? 'var(--c-warn)' : 'var(--c-digital)', w: 1.3 });
    });
    [0, 1, 2, 4, 8].forEach((v) => (s += SV.text(X(v), y + 26, String(v), { anchor: 'middle', size: 12, mono: true, w: 700 })));
    const brace = (a, b, txt) => {
      s += SV.line([[X(a) + 1, y - 16], [X(a) + 1, y - 20], [X(b) - 1, y - 20], [X(b) - 1, y - 16]], { col: 'var(--c-accent)', w: 1.3 });
      s += SV.text((X(a) + X(b)) / 2, y - 26, txt, { anchor: 'middle', size: narrow ? 10.5 : 11.5, col: 'var(--c-accent)', w: 700 });
    };
    brace(1, 2, narrow ? '1/8' : 'step 1/8');
    brace(2, 4, 'step 1/4');
    brace(4, 8, 'step 1/2');
    s += SV.text(X(0.5), y + 44, narrow ? 'subnormals + small values: step 1/16' : 'near zero: subnormals (amber) and small normals, step 1/16', { size: 11, col: 'var(--c-warn)', w: 600 });
    if (narrow) {
      s += SV.text(W / 2, H - 24, 'Eight values in every binade [2ᵉ, 2ᵉ⁺¹):', { anchor: 'middle', size: 11, col: 'var(--c-muted)' });
      s += SV.text(W / 2, H - 8, 'the gap doubles each time the exponent goes up.', { anchor: 'middle', size: 11, col: 'var(--c-muted)' });
    } else {
      s += SV.text(W / 2, H - 8, 'Eight values in every binade [2ᵉ, 2ᵉ⁺¹): the gap doubles each time the exponent goes up.', { anchor: 'middle', size: 11.5, col: 'var(--c-muted)' });
    }
    return s + '</svg>';
  }

  EL.lesson({
    id: 'fixed-floating-point',
    subcategory: 'numbers',
    title: 'Fixed-point and floating-point numbers',
    summary: 'How binary stores fractions: binary fractions and why 0.1 is never exact, fixed-point Q formats with their range, resolution, overflow and rounding, and IEEE 754 floating point with its biased exponent, hidden bit, special values, uneven spacing and pitfalls.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Convert between decimal fractions and binary fractions, and explain why 0.1 has no exact binary form',
      'Give the range and resolution of a Qm.n fixed-point format and store a value with rounding or truncation',
      'Explain overflow, wrap-around and saturation in fixed-point arithmetic',
      'Encode and decode IEEE 754 half- and single-precision numbers, including zeros, subnormals, infinities and NaN',
      'Explain the ULP, why floating-point spacing grows with magnitude, the steps of floating-point addition and the classic pitfalls',
    ],
    references: [
      { book: 'brown', where: 'Chapter 3, section 3.7 Other Number Representations: 3.7.1 Fixed-Point Numbers and 3.7.2 Floating-Point Numbers (IEEE 754 single and double precision)' },
      { book: 'mano', where: 'Chapter 1, section 1-4 Arithmetic Operations (conversion of fractions between bases); Chapter 9, section 9-7 Floating-Point Computations (arithmetic operations, biased exponent, standard operand format)' },
      { book: 'maini', where: 'Chapter 1, Number Systems (1.17 Floating-Point Numbers); Chapter 3, Digital Arithmetic (3.7 Floating-Point Arithmetic)' },
    ],
    tags: ['fixed point', 'Q format', 'floating point', 'IEEE 754', 'mantissa', 'significand', 'exponent bias', 'subnormal', 'NaN', 'ULP', 'rounding', 'saturation'],
    blocks: [
      {
        type: 'text',
        md:
          'Integers are not enough. A temperature sensor reads 21.37 °C, an audio sample lies between −1 and +1, a physics simulation mixes the mass of an electron with the mass of a planet. Hardware still stores only bits, so the question is **where the [[Binary point|binary point]] goes**.\n\n' +
          'There are two answers. In **fixed point** the point sits at a position agreed in advance — the hardware just handles integers, and only the programmer knows that, say, the last eight bits are a fraction. In **floating point** each number carries its own exponent, like scientific notation, so the point can float to wherever it is needed. Fixed point is cheap and predictable; floating point has enormous range. This lesson builds both from the ground up.',
      },
      { type: 'text', md: '## Binary fractions' },
      {
        type: 'text',
        md:
          R`Digits to the right of the binary point have weights $2^{-1} = 0.5$, $2^{-2} = 0.25$, $2^{-3} = 0.125$, $2^{-4} = 0.0625$, … — each half of the one before, just as decimal places are tenths, hundredths and thousandths ([binary numbers lesson](#lesson-binary-numbers)). So $101.011_2 = 4 + 1 + 0.25 + 0.125 = 5.375$.` +
          '\n\n' +
          R`To convert a decimal fraction to binary, **double it repeatedly**. Each time, the integer part of the result (0 or 1) is the next bit, and you carry on with the fractional part only. The process stops when the fraction becomes 0 — or it never stops.`,
      },
      {
        type: 'example',
        title: 'Converting 0.6875 and 0.1 to binary',
        problem: 'Convert 0.6875 to binary by repeated doubling, then try the same with 0.1.',
        steps: [
          '0.6875 × 2 = **1**.375 → bit 1, keep 0.375. 0.375 × 2 = **0**.75 → bit 0. 0.75 × 2 = **1**.5 → bit 1, keep 0.5. 0.5 × 2 = **1**.0 → bit 1, nothing left.',
          R`Read the bits top to bottom: $0.6875 = 0.1011_2$. Check: $0.5 + 0.125 + 0.0625 = 0.6875$ ✓.`,
          '0.1 × 2 = 0.2 → 0; 0.2 × 2 = 0.4 → 0; 0.4 × 2 = 0.8 → 0; 0.8 × 2 = 1.6 → 1 (keep 0.6); 0.6 × 2 = 1.2 → 1 (keep 0.2); 0.2 × 2 = 0.4 → 0 …',
          R`The fraction 0.2 has come back, so the pattern repeats forever: $0.1 = 0.0\,0011\,0011\,0011\dots_2$. Any finite number of bits only **approximates** 0.1.`,
        ],
        answer: '0.6875 = 0.1011₂ exactly; 0.1 = 0.000110011001100…₂, a repeating binary fraction that never ends.',
      },
      {
        type: 'text',
        md: R`The rule behind it: a fraction has a finite binary form only if, in lowest terms, its denominator is a power of two. $0.6875 = 11/16$ qualifies; $0.1 = 1/10$ has a factor 5 in the denominator and does not — exactly like $1/3 = 0.333\dots$ in decimal. Every binary number format, fixed or floating, has to round 0.1.`,
      },
      {
        type: 'check',
        question: {
          type: 'multi',
          q: 'Which of these decimal values can be stored **exactly** as a binary fraction with enough bits? Select all that apply.',
          choices: ['0.375', '0.1', '0.75', '0.2', '2.5625'],
          answer: [0, 2, 4],
          explain: 'Exact means the denominator in lowest terms is a power of two: 0.375 = 3/8, 0.75 = 3/4 and 2.5625 = 41/16 are exact. 0.1 = 1/10 and 0.2 = 1/5 have a factor 5 and repeat forever in binary.',
        },
      },
      { type: 'text', md: '## Fixed-point numbers and the Q format' },
      {
        type: 'text',
        md:
          R`A **[[Fixed-point number|fixed-point number]]** is an integer with an agreed scale. Store the integer $q$ and read it as $q \times 2^{-n}$: the last $n$ bits are the fraction. Adding two such numbers is plain integer addition, so any processor — even one with no fractional hardware at all — can do fixed-point arithmetic at full speed.` +
          '\n\n' +
          R`The **[[Q format]]** names the split. In this course **Qm.n** means $m$ integer bits (including the sign bit, when the number is signed) and $n$ fraction bits, a [[Word|word]] of $m + n$ bits; UQm.n is the unsigned version. Q4.4 is a signed byte with four fraction bits; Q1.15 is a signed 16-bit word holding values from −1 to just under +1, popular for audio. Conventions differ between companies and books — some write that format as just “Q15”, counting only the fraction bits — so always check how a datasheet counts.`,
      },
      {
        type: 'formula',
        tex: R`x = q \cdot 2^{-n} \quad \Delta = 2^{-n} \quad -2^{m-1} \le x \le 2^{m-1} - 2^{-n} \quad 0 \le x_{u} \le 2^{m} - 2^{-n}`,
        caption: 'Value, resolution and range of a Qm.n number (signed, two’s complement) and of a UQm.n number (unsigned)',
        where: [['q', 'the stored integer (two’s complement when signed)'], ['n', 'number of fraction bits'], ['m', 'number of integer bits, sign bit included'], ['\\Delta', 'resolution: the step between neighboring values']],
      },
      {
        type: 'table',
        caption: 'Some common fixed-point formats',
        head: ['format', 'bits', 'range', '[[Fixed-point resolution|resolution]]'],
        rows: [
          ['UQ0.8', '8', '0 … 0.99609375', '$2^{-8} = 0.00390625$'],
          ['Q4.4', '8', '−8 … 7.9375', '$2^{-4} = 0.0625$'],
          ['Q8.8', '16', '−128 … 127.99609375', '$2^{-8} = 0.00390625$'],
          ['Q1.15', '16', '−1 … 0.999969482421875', '$2^{-15} \\approx 3.05 \\times 10^{-5}$'],
          ['Q16.16', '32', '−32768 … 32767.9999847', '$2^{-16} \\approx 1.53 \\times 10^{-5}$'],
        ],
      },
      {
        type: 'text',
        md:
          R`To **store** a value, multiply it by $2^n$ and turn the result into an integer. The choice of how is the **[[Rounding|rounding]]** rule. **Truncation** simply drops the extra bits; in two’s complement that always moves the value down (toward −∞), so the error lies between $-\Delta$ and 0 and is biased. **Round to nearest** (add half an LSB, then truncate) keeps the error within $\pm\Delta/2$. Either way the difference between the stored and the true value is a [[Quantization error|quantization error]], the same idea as in an ADC.`,
      },
      {
        type: 'example',
        title: 'Storing 2.7 and −2.7 in Q4.4',
        problem: 'Store 2.7 and −2.7 in Q4.4 (8 bits, 4 fraction bits) with round-to-nearest. Give the bits, the stored values and the errors.',
        steps: [
          R`Scale: $2.7 \times 2^4 = 43.2$, which rounds to $q = 43$.`,
          R`$43 = 0010\,1011_2$, read as $0010.1011_2 = 2 + 0.5 + 0.125 + 0.0625 = 2.6875$. Error $2.6875 - 2.7 = -0.0125$, well inside $\pm\Delta/2 = \pm 0.03125$.`,
          R`For −2.7: $-43.2$ rounds to $q = -43$. In 8-bit two’s complement $-43$ is $256 - 43 = 213 = 1101\,0101_2$, read as $-2.6875$.`,
          'With truncation instead, 43.2 would become 43 (the same), but −43.2 would become −44, i.e. −2.75: truncation rounds negative values away from zero.',
        ],
        answer: '2.7 → 0010 1011 (2.6875, error −0.0125); −2.7 → 1101 0101 (−2.6875, error +0.0125).',
      },
      {
        type: 'sim',
        id: 'fixed-point-explorer',
        caption: 'Choose a Q format, type a value and see the stored bits with their weights, the value they represent and the error. The zoomed number line shows the neighboring codes, spaced by the resolution. Type 10 in Q4.4 to see overflow, then switch to **saturate**.',
      },
      {
        type: 'text',
        md:
          R`**Arithmetic** in fixed point is integer arithmetic plus bookkeeping. Two numbers in the same format add directly. A product has as many fraction bits as both factors together: Q4.4 × Q4.4 gives a 16-bit Q8.8 result, and to return to Q4.4 the hardware shifts it right by 4 places (rounding as it does so) and checks that it still fits.` +
          '\n\n' +
          R`When a result does not fit, plain two’s-complement hardware **wraps around**: in Q4.4, $7 + 2 = 9$ comes out as $9 - 16 = -7$ — an [[Overflow|overflow]] that turns a large positive value into a negative one. In an audio signal that is a loud click; in a control loop it can drive a motor the wrong way. **[[Saturation arithmetic|Saturating arithmetic]]** clamps the result to the largest or smallest value instead (7.9375 here). It is still wrong, but only a little, which is why signal processors offer saturating instructions.`,
      },
      {
        type: 'compare',
        items: [
          { title: 'Wrap-around (plain binary)', md: '* Keeps the low bits of the true result\n* Free: it is what an adder does anyway\n* A small overflow becomes a huge error with the wrong sign\n* Harmless only if a later step undoes it (some intermediate sums)' },
          { title: 'Saturation', md: '* Clamps to the largest or smallest value\n* Needs overflow detection and a multiplexer\n* The error is as small as it can be\n* Standard for audio, video and control signals' },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'text',
          q: 'What is the largest value a signed Q8.8 number (16 bits) can hold? Give the exact decimal value.',
          answer: ['127.99609375', '+127.99609375'],
          placeholder: '63.984375',
          calc: '2^7-2^(-8)',
          explain: R`$2^{m-1} - 2^{-n} = 2^7 - 2^{-8} = 128 - 0.00390625 = $ **127.99609375**: the bit pattern $0111\,1111.1111\,1111_2$.`,
        },
      },
      { type: 'text', md: '## Floating point: scientific notation in binary' },
      {
        type: 'text',
        md:
          R`[[Scientific notation]] writes $6.02 \times 10^{23}$ and $1.6 \times 10^{-19}$ with the same few digits and an exponent. A **[[Floating-point number|floating-point number]]** does the same in base 2: $x = \pm 1.f \times 2^{e}$. Any non-zero number can be shifted until a single 1 stands in front of the point — it is then **[[Normalized number|normalized]]** — and because that leading bit is always 1, it need not be stored: the **hidden bit** gives one bit of precision for free.` +
          '\n\n' +
          R`The standard **[[IEEE 754]]** fixes the layout. **Single precision** (32 bits) has 1 sign bit $s$, an 8-bit exponent field $E$ and a 23-bit fraction $f$; **half precision** (16 bits) has 1, 5 and 10 bits; double precision (64 bits) has 1, 11 and 52. The exponent is stored with an **[[Exponent bias|exponent bias]]**: $E = e + 127$ in single precision ($e + 15$ in half), so that $E$ is never negative and floats compare almost like integers. The **[[Significand|significand]]** $1.f$ (older books call it the mantissa) carries the digits.`,
      },
      {
        type: 'formula',
        tex: R`x = (-1)^{s} \times 1.f \times 2^{E - 127} \quad x_{sub} = (-1)^{s} \times 0.f \times 2^{-126}`,
        caption: 'Value of a normal single-precision number (1 ≤ E ≤ 254) and of a subnormal one (E = 0); for half precision use 15 and −14',
        where: [['s', 'sign bit: 0 positive, 1 negative'], ['E', 'stored (biased) exponent field'], ['f', 'fraction field: the bits after the binary point of the significand'], ['1.f', 'significand with its hidden 1']],
      },
      {
        type: 'figure',
        svg: layoutSvg(false),
        svgNarrow: layoutSvg(true),
        caption: 'The three fields of single and half precision. The exponent field holds $e$ + bias; the fraction field holds only the bits after the hidden 1.',
      },
      {
        type: 'example',
        title: 'Encoding −6.5 and decoding 3E200000',
        problem: 'Encode −6.5 in IEEE 754 single precision, then decode the pattern with hex value 3E200000.',
        steps: [
          R`$6.5 = 110.1_2 = 1.101_2 \times 2^2$. Sign $s = 1$ (negative), exponent $e = 2$, so $E = 2 + 127 = 129 = 1000\,0001_2$; fraction $f = 101$ followed by 20 zeros.`,
          R`Bits: $1\;10000001\;10100000000000000000000$. Grouped in fours: $1100\,0000\,1101\,0000\dots 0$ = hex **C0D00000**.`,
          R`Now decode $3E200000_{16} = 0011\,1110\,0010\,0000\dots0$: $s = 0$, $E = 0111\,1100_2 = 124$, so $e = 124 - 127 = -3$; $f = 01000\dots$, so the significand is $1.01_2 = 1.25$.`,
          R`Value: $+1.25 \times 2^{-3} = 0.15625$.`,
        ],
        answer: '−6.5 is C0D00000 (s = 1, E = 129, f = 101000…); 3E200000 is +1.25 × 2⁻³ = 0.15625.',
      },
      {
        type: 'keys',
        title: 'The decoding on the calculator',
        caption: 'The calculator turns the hex digits into bits and works out the value ([number bases on the calculator](#lesson-calc-base-n)). Its BIN line drops leading zeros: here it shows 30 bits, so write two 0s in front to get all 32 before you split them into 1 + 8 + 23.',
        calc: [
          { base: 'hex', value: '3E200000', to: 'bin', label: 'Enter the pattern after 0x and read BIN under the result' },
          { expr: '1.25*2^(124-127)', label: 'Significand × 2^(E − 127)' },
        ],
      },
      {
        type: 'text',
        md:
          R`The two extreme values of the exponent field are reserved. With $E = 0$ and $f = 0$ the number is **zero** — and because the sign bit is still there, there is a $+0$ and a $-0$ (they compare equal). With $E = 0$ and $f \ne 0$ the number is **[[Subnormal number|subnormal]]**: the hidden bit becomes 0 and the exponent stays at its minimum, so values fade smoothly toward zero instead of jumping from $2^{-126}$ straight to 0 (*gradual underflow*). With $E$ all ones the number is not a number at all: $f = 0$ means **±∞** (the result of overflow or of $1/0$), $f \ne 0$ means **[[NaN]]**, “not a number” (the result of $0/0$, $\infty - \infty$ or $\sqrt{-1}$). A NaN is unequal to everything, itself included.`,
      },
      {
        type: 'table',
        caption: 'What the exponent field means (single precision; half precision uses 31 for the all-ones field and bias 15)',
        head: ['exponent field E', 'fraction f', 'meaning', 'value'],
        rows: [
          ['0', '0', '±zero', '±0'],
          ['0', '≠ 0', 'subnormal', '$\\pm 0.f \\times 2^{-126}$'],
          ['1 … 254', 'any', 'normal number', '$\\pm 1.f \\times 2^{E-127}$'],
          ['255 (all ones)', '0', 'infinity', '±∞'],
          ['255 (all ones)', '≠ 0', 'NaN', 'not a number'],
        ],
      },
      {
        type: 'sim',
        id: 'float-explorer',
        caption: 'IEEE 754 bit by bit. Click bits or type a decimal (try 0.1, −6.5, 65504 in half precision, or 1e-40 in single). The cards show the fields, the exact stored value, its neighbors and the spacing; the strip shows whether the value is normal or subnormal. Use the special-value buttons to visit ±0, the smallest subnormal, the largest finite number, ∞ and NaN.',
      },
      {
        type: 'table',
        caption: 'The three common IEEE 754 binary formats',
        head: ['', 'half', 'single', 'double'],
        rows: [
          ['bits (sign / exponent / fraction)', '16 (1 / 5 / 10)', '32 (1 / 8 / 23)', '64 (1 / 11 / 52)'],
          ['exponent bias', '15', '127', '1023'],
          ['largest finite value', '65504', '$\\approx 3.40 \\times 10^{38}$', '$\\approx 1.80 \\times 10^{308}$'],
          ['smallest normal value', '$2^{-14} \\approx 6.1 \\times 10^{-5}$', '$2^{-126} \\approx 1.18 \\times 10^{-38}$', '$2^{-1022} \\approx 2.2 \\times 10^{-308}$'],
          ['ULP of 1 (machine epsilon)', '$2^{-10} \\approx 9.8 \\times 10^{-4}$', '$2^{-23} \\approx 1.19 \\times 10^{-7}$', '$2^{-52} \\approx 2.2 \\times 10^{-16}$'],
          ['significant decimal digits', 'about 3', 'about 7', 'about 16'],
        ],
      },
      { type: 'text', md: '## Precision and spacing: the ULP' },
      {
        type: 'text',
        md:
          R`A single-precision significand has 24 bits (23 stored plus the hidden one), which is about $24 \log_{10} 2 \approx 7.2$ decimal digits. Those digits are **relative**: between $2^{e}$ and $2^{e+1}$ there are exactly $2^{23}$ floats, evenly spaced, and the step between neighbors — one **[[ULP]]**, *unit in the last place* — is $2^{e-23}$. Every time the exponent goes up by one, the gap doubles.` +
          '\n\n' +
          R`Near 1 the gap is $2^{-23} \approx 1.19 \times 10^{-7}$; near 1024 it is $2^{-13} \approx 1.22 \times 10^{-4}$; between $2^{24} = 16,777,216$ and $2^{25}$ it is 2, so the odd number 16,777,217 cannot be stored in single precision at all. The relative gap stays between $2^{-24}$ and $2^{-23}$ — that is what “7 significant digits” means.`,
      },
      {
        type: 'formula',
        tex: R`\text{ULP}(x) = 2^{e - p + 1} \quad 2^{e} \le |x| < 2^{e+1}`,
        caption: 'Spacing of normal floats near x, for a significand of p bits (p = 24 in single, 11 in half, 53 in double)',
        where: [['e', 'unbiased exponent of x'], ['p', 'significand bits, hidden bit included']],
      },
      {
        type: 'figure',
        svg: spacingSvg(false),
        svgNarrow: spacingSvg(true),
        caption: 'A toy floating-point format with only 3 fraction bits, drawn to scale. Every binade holds the same number of values, so they crowd together near zero and thin out as the numbers grow. Real formats look the same, only with millions of values per binade.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'In single precision, what is the gap (one ULP) between 1024 and the next larger float?',
          answer: 0.0001220703125,
          tolerance: 0.002,
          calc: '2^(10-23)',
          explain: R`$1024 = 2^{10}$, so $e = 10$ and $\text{ULP} = 2^{10 - 23} = 2^{-13} \approx$ **0.000122**. Floats near 1024 are about a thousand times further apart than floats near 1.`,
        },
      },
      { type: 'text', md: '## Adding floating-point numbers' },
      {
        type: 'steps',
        title: 'Floating-point addition, step by step',
        items: [
          { title: 'Unpack', md: 'Split both numbers into sign, exponent and significand, and put the hidden 1 back (0 for a subnormal).' },
          { title: 'Align', md: 'Shift the significand of the number with the smaller exponent right by the difference of the exponents, so both share the larger exponent. Bits shifted out are kept as extra *guard* bits for the rounding.' },
          { title: 'Add', md: 'Add the significands (or subtract them, if the signs differ).' },
          { title: 'Normalize', md: 'Shift the result until it again has the form 1.f: right by one place if the sum reached 2 or more, left by several places if a subtraction canceled leading bits. Adjust the exponent to match.' },
          { title: 'Round', md: 'Round the significand to the format’s fraction bits — by default **to nearest, ties to even** — and check for overflow (→ ∞) or underflow (→ subnormal or 0).' },
        ],
      },
      {
        type: 'example',
        title: '2048 + 1 in half precision',
        problem: 'Add 2048 and 1 in IEEE 754 half precision (10 fraction bits).',
        steps: [
          R`Unpack: $2048 = 1.0000000000_2 \times 2^{11}$ and $1 = 1.0000000000_2 \times 2^{0}$.`,
          R`Align: the exponents differ by 11, so shift the second significand right 11 places: $0.00000000001_2 \times 2^{11}$ — one place beyond the 10 fraction bits.`,
          R`Add: $1.00000000001_2 \times 2^{11}$. It is already normalized.`,
          R`Round to 10 fraction bits: the extra bit is exactly half an ULP (ULP at 2048 is 2, so 2049 lies halfway between 2048 and 2050). It is a tie, and ties go to the neighbor whose last bit is 0, so the result is $1.0000000000_2 \times 2^{11}$.`,
          'The sum is **2048**: adding 1 changed nothing. 2048 + 3 = 2051 is also a tie and rounds to 2052.',
        ],
        answer: '2048 + 1 = 2048 in half precision: the 1 is lost in the rounding because half-precision numbers near 2048 are 2 apart.',
      },
      { type: 'text', md: '## Pitfalls' },
      {
        type: 'text',
        md:
          R`* **0.1 + 0.2 ≠ 0.3.** In double precision both operands are already rounded, and their errors do not cancel: the sum comes out as $0.30000000000000004$, one ULP above the double nearest to 0.3.` + '\n' +
          '* **Never test floats for equality.** Instead of `a == b`, ask whether $|a - b|$ is smaller than a tolerance that suits the size of the numbers (for example $10^{-9} \\times |b|$).\n' +
          R`* **Cancellation.** Subtracting two nearly equal numbers keeps only their few differing digits; all the rounding errors remain. In single precision, $1.0000001 - 1$ gives $1.19 \times 10^{-7}$ instead of $10^{-7}$ — a 19 % error from a single subtraction.` + '\n' +
          R`* **Absorption.** Adding a small number to a large one can lose it completely, as in 2048 + 1 above or $2^{24} + 1$ in single precision. When summing many values, add the small ones first.` + '\n' +
          '* **Overflow and NaN spread.** Once a calculation produces ∞ or NaN, every later result that uses it is infinite or NaN too — check inputs, not just outputs.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Fixed or floating?',
        md: 'Use **fixed point** where hardware must be small, fast and predictable and the range is known in advance: FPGAs, small microcontrollers without a floating-point unit, filters and control loops. Use **floating point** when values span many orders of magnitude or the range is unknown: scientific computing, graphics, general-purpose software. Many DSP projects are designed in floating point first and then converted to fixed point, checking that the extra quantization error is acceptable.',
      },
      {
        type: 'keypoints',
        items: [
          R`Binary fraction bits weigh $2^{-1}, 2^{-2}, \dots$; convert by repeated doubling. Only fractions with a power-of-two denominator are exact, so 0.1 is always rounded.`,
          R`Qm.n stores $q \cdot 2^{-n}$: resolution $2^{-n}$, signed range $-2^{m-1}$ to $2^{m-1} - 2^{-n}$. Fixed-point arithmetic is integer arithmetic plus shifts.`,
          'Truncation biases the error downward; round-to-nearest keeps it within half a step. On overflow, plain binary wraps around, saturating arithmetic clamps.',
          R`IEEE 754: $x = (-1)^s \times 1.f \times 2^{E - \text{bias}}$ with bias 127 (single) or 15 (half); the leading 1 is hidden. E = 0 gives zeros and subnormals, E all ones gives ±∞ and NaN.`,
          'Floats have constant relative precision (about 7 digits in single): the ULP doubles with every power of two, so large floats are far apart.',
          'Addition aligns, adds, normalizes and rounds (to nearest, ties to even). Beware equality tests, cancellation and absorption.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: R`What is the decimal value of $0.101_2$?`,
        answer: 0.625,
        tolerance: 0,
        calc: '2^(-1)+2^(-3)',
        explain: R`$0.101_2 = 1 \cdot 2^{-1} + 0 \cdot 2^{-2} + 1 \cdot 2^{-3} = 0.5 + 0.125 =$ **0.625**.`,
      },
      {
        type: 'multi',
        q: 'Which of these numbers are stored **exactly** in IEEE 754 single precision? Select all that apply.',
        choices: ['0.5', '0.1', '3.75', '1/3', '16,777,217'],
        answer: [0, 2],
        explain: '0.5 = 2⁻¹ and 3.75 = 1.111₂ × 2¹ are exact. 0.1 and 1/3 repeat forever in binary, and 16,777,217 = 2²⁴ + 1 needs 25 significant bits, one more than single precision has.',
      },
      {
        type: 'mcq',
        q: 'What is the range of a signed Q4.4 number (8 bits, two’s complement)?',
        choices: ['−8 to 7.9375', '−8 to 8', '−16 to 15.9375', '0 to 15.9375'],
        answer: 0,
        explain: R`Four integer bits including the sign give $-2^3 = -8$ at the bottom; the top is $2^3 - 2^{-4} = 7.9375$. The unsigned UQ4.4 would run from 0 to 15.9375.`,
      },
      {
        type: 'mcq',
        q: 'In Q4.4 with **saturating** arithmetic, what is 6.5 + 3?',
        choices: ['7.9375', '9.5', '−6.5', '−8'],
        answer: 0,
        calc: '2^3-2^(-4)',
        explain: 'The true sum 9.5 is above the largest Q4.4 value, so a saturating adder clamps it to **7.9375**. A plain wrap-around adder would give 9.5 − 16 = −6.5.',
      },
      {
        type: 'match',
        q: 'Match each IEEE 754 bit pattern with what it means.',
        pairs: [
          ['E = 0, f = 0', 'zero (+0 or −0)'],
          ['E = 0, f ≠ 0', 'subnormal number, hidden bit 0'],
          ['E all ones, f = 0', 'infinity'],
          ['E all ones, f ≠ 0', 'NaN'],
        ],
        explain: 'The smallest and largest exponent fields are reserved for the special values; every other E is a normal number with a hidden 1.',
      },
      {
        type: 'numeric',
        q: 'What is the stored exponent field E (in decimal) of the number 8.0 in IEEE 754 single precision?',
        answer: 130,
        tolerance: 0,
        calc: '3+127',
        explain: R`$8 = 1.0 \times 2^3$, so $e = 3$ and $E = 3 + 127 =$ **130** $= 1000\,0010_2$. The whole pattern is hex 41000000.`,
      },
      {
        type: 'tf',
        q: 'The gap between neighboring single-precision floats is the same everywhere on the number line.',
        answer: false,
        explain: R`The gap (one ULP) is $2^{e-23}$: it doubles each time the exponent grows by one. Near 1 it is about $1.2 \times 10^{-7}$, above $2^{24}$ it is 2 or more. Only the **relative** spacing is roughly constant.`,
      },
      {
        type: 'order',
        q: 'Put the steps of floating-point addition in order.',
        items: ['Unpack: restore the hidden bits', 'Align: shift the smaller number’s significand right', 'Add the significands', 'Normalize the result and adjust the exponent', 'Round to the format’s precision'],
        explain: 'The exponents must match before the significands can be added; the sum may need normalizing, and only then can it be rounded to the stored number of bits.',
      },
      { type: 'gen', exercise: 'ieee-encode' },
      { type: 'gen', exercise: 'decimal-to-fixed' },
    ],
  });
})();
