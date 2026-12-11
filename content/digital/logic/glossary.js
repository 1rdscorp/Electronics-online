/* Glossary terms for Digital → Number systems, Logic gates & Boolean algebra, Implementation technology. */
(function () {
  'use strict';
  const EL = window.EL;

  const terms = [
    // numbers
    { term: 'Hexadecimal', see: 'binary-numbers', aliases: ['hex', 'base 16', 'base-16'],
      def: 'The base-16 number system, with digits 0–9 and A–F (A = 10 … F = 15). One hex digit stands for exactly four bits, so hex is a compact way to write binary values such as bytes, addresses and register contents.' },
    { term: 'Octal', see: 'binary-numbers', aliases: ['base 8', 'base-8'],
      def: 'The base-8 number system, with digits 0–7. Each octal digit stands for exactly three bits.' },
    { term: 'Radix', see: 'binary-numbers', aliases: ['positional notation', 'number base'],
      def: 'The number of different digit symbols in a positional number system — 2 for binary, 10 for decimal, 16 for hex. Each position is worth radix times the position to its right.' },
    { term: 'Nibble', see: 'binary-numbers', aliases: ['nybble', 'nibbles'],
      def: 'A group of four bits — half a byte. It has 16 possible values and is written as one hexadecimal digit.' },
    { term: 'Byte', see: 'binary-numbers', aliases: ['bytes'],
      def: 'A group of eight bits, the basic unit of memory and data. A byte has 256 possible values: 0–255 unsigned, −128 to +127 in two’s complement, or two hex digits 00–FF.' },
    { term: 'Word', see: 'binary-numbers', aliases: ['data word', 'word length'],
      def: 'The natural number of bits a particular processor or bus handles at once — commonly 8, 16, 32 or 64 bits.' },
    { term: 'Most significant bit', see: 'binary-numbers', aliases: ['MSB'],
      def: 'The leftmost bit of a binary number, the one with the largest place value. In a two’s complement number it is the sign bit (1 = negative).' },
    { term: 'Least significant bit', see: 'binary-numbers', aliases: ['LSB'],
      def: 'The rightmost bit of a binary number, worth 1. It alone decides whether the number is odd or even.' },
    { term: 'Two’s complement', see: 'signed-numbers', aliases: ['two\'s complement', 'twos complement', '2’s complement', '2\'s complement'],
      def: 'The standard way to store signed integers: a negative number is formed by inverting every bit of its magnitude and adding 1. The MSB has a negative place value, there is a single zero, and an n-bit number covers −2ⁿ⁻¹ to 2ⁿ⁻¹ − 1. An ordinary binary adder works for both signs.' },
    { term: 'One’s complement', see: 'signed-numbers', aliases: ['one\'s complement', 'ones complement', '1’s complement'],
      def: 'A signed-number code in which a negative number is the positive one with every bit inverted. It has two zeros (all 0s and all 1s) and needs an end-around carry when adding, so it is rarely used for arithmetic today.' },
    { term: 'Sign-magnitude', see: 'signed-numbers', aliases: ['sign and magnitude', 'signed magnitude'],
      def: 'A signed-number code in which the MSB is the sign (1 = negative) and the remaining bits are the size of the number, like writing a minus sign. It has two zeros and is awkward for adders.' },
    { term: 'Carry', see: 'signed-numbers', aliases: ['carry bit', 'carry out', 'carry in'],
      def: 'The bit passed to the next more significant column when a column total is 2 or more in binary addition (1 + 1 = 10₂ writes 0 and carries 1). The carry out of the MSB marks unsigned overflow.' },
    { term: 'Overflow', see: 'signed-numbers', aliases: ['arithmetic overflow', 'signed overflow'],
      def: 'A result that does not fit in the available bits, so the stored bits are wrong. For two’s complement numbers it occurs when two operands of the same sign give a result of the opposite sign — equivalently, when the carries into and out of the MSB differ.' },
    { term: 'Sign extension', see: 'signed-numbers', aliases: ['sign-extend', 'sign extend'],
      def: 'Widening a two’s complement number by copying its sign bit into all the new upper bits, which keeps its value unchanged (−5 = 1011 becomes 1111 1011).' },

    // gates and Boolean algebra
    { term: 'Logic level', see: 'logic-gates', aliases: ['logic levels', 'logic high', 'logic low'],
      def: 'The voltage range that a digital circuit treats as 0 (LOW, near ground) or as 1 (HIGH, near the supply). Voltages between the two ranges are not valid for a settled signal.' },
    { term: 'NAND gate', see: 'logic-gates', aliases: ['NAND'],
      def: 'NOT-AND: a gate whose output is 0 only when all inputs are 1. Its symbol is an AND shape with a bubble on the output. NAND is a universal gate.' },
    { term: 'NOR gate', see: 'logic-gates', aliases: ['NOR'],
      def: 'NOT-OR: a gate whose output is 1 only when all inputs are 0. Its symbol is an OR shape with a bubble on the output. NOR is a universal gate.' },
    { term: 'XOR gate', see: 'logic-gates', aliases: ['XOR', 'exclusive-OR', 'exclusive OR', 'EXOR'],
      def: 'Exclusive-OR: a gate whose output is 1 when its two inputs differ; with more inputs, when an odd number of them are 1. $A \\oplus B = \\overline{A}\\,B + A\\,\\overline{B}$. Its inverse, XNOR, detects equality.' },
    { term: 'Universal gate', see: 'boolean-algebra', aliases: ['universal gates', 'functionally complete'],
      def: 'A gate type from which every logic function can be built, using only copies of itself. NAND and NOR are both universal.' },
    { term: 'Boolean algebra', see: 'boolean-algebra', aliases: ['switching algebra'],
      def: 'The algebra of variables that are only 0 or 1, with the operations AND, OR and NOT. Its laws let you rewrite a logic expression into an equivalent, usually simpler, one.' },
    { term: 'Duality', see: 'boolean-algebra', aliases: ['principle of duality'],
      def: 'The rule that swapping AND with OR and 0 with 1 (leaving the variables alone) turns any true Boolean identity into another true identity, its dual.' },
    { term: 'De Morgan’s theorem', see: 'boolean-algebra', aliases: ['De Morgan\'s theorem', 'De Morgan’s theorems', 'De Morgan\'s theorems', 'De Morgan', 'DeMorgan'],
      def: 'The pair of identities $\\overline{A\\,B} = \\overline{A} + \\overline{B}$ and $\\overline{A + B} = \\overline{A}\\,\\overline{B}$: to break a bar over a term, invert each part and change AND to OR or OR to AND.' },
    { term: 'Literal', see: 'boolean-algebra', aliases: ['literals'],
      def: 'One appearance of a variable in an expression, either plain or complemented. The number of literals is a measure of circuit cost (gate inputs).' },
    { term: 'Sum of products', see: 'boolean-algebra', aliases: ['SOP', 'sum-of-products'],
      def: 'An expression that is an OR of AND terms, such as $A\\,B + \\overline{A}\\,C$. It maps directly onto a two-level AND–OR (or NAND–NAND) circuit.' },
    { term: 'Product of sums', see: 'boolean-algebra', aliases: ['POS', 'product-of-sums'],
      def: 'An expression that is an AND of OR terms, such as $(A + B)(\\overline{A} + C)$. It maps onto a two-level OR–AND (or NOR–NOR) circuit.' },
    { term: 'Minterm', see: 'boolean-algebra', aliases: ['minterms'],
      def: 'An AND term containing every variable of a function exactly once (plain or complemented). It is 1 for exactly one input combination; $m_i$ is the minterm of row i. A function is the OR of its minterms: $F = \\Sigma m(\\ldots)$.' },
    { term: 'Maxterm', see: 'boolean-algebra', aliases: ['maxterms'],
      def: 'An OR term containing every variable of a function exactly once. It is 0 for exactly one input combination; $M_i = \\overline{m_i}$. A function is the AND of the maxterms of its 0 rows: F = ΠM(…).' },
    { term: 'Canonical form', see: 'boolean-algebra', aliases: ['canonical SOP', 'canonical POS', 'standard form'],
      def: 'A unique way of writing a function directly from its truth table: the sum of all its minterms (canonical SOP) or the product of all its maxterms (canonical POS).' },
    { term: 'Karnaugh map', see: 'karnaugh-maps', aliases: ['K-map', 'Kmap', 'Karnaugh maps', 'K-maps'],
      def: 'A truth table drawn as a grid in Gray-code order so that neighbouring cells differ in one variable. Looping groups of 1, 2, 4, 8 … adjacent 1s gives the terms of a minimal sum of products.' },
    { term: 'Prime implicant', see: 'karnaugh-maps', aliases: ['prime implicants'],
      def: 'A product term (a loop on a K-map) that covers only 1s and don’t-cares of a function and cannot be enlarged any further.' },
    { term: 'Essential prime implicant', see: 'karnaugh-maps', aliases: ['essential prime implicants', 'EPI'],
      def: 'A prime implicant that is the only one covering at least one of the function’s 1s. It must appear in every minimal sum of products.' },
    { term: 'Don’t-care', see: 'karnaugh-maps', aliases: ['don\'t-care', 'don’t care', 'don\'t care', 'don’t-cares', 'don\'t-cares', 'don’t-care condition'],
      def: 'An input combination for which the output value does not matter, usually because it never occurs (marked X or d). It may be treated as 0 or 1, whichever makes the circuit simpler.' },

    // implementation
    { term: 'CMOS', see: 'cmos-logic', aliases: ['complementary MOS', 'complementary metal-oxide-semiconductor', 'static CMOS'],
      def: 'Complementary metal–oxide–semiconductor: the logic technology used in almost all modern chips. Each gate has a PMOS pull-up network and an NMOS pull-down network, exactly one of which conducts, so an idle gate draws almost no current.' },
    { term: 'Pull-up network', see: 'cmos-logic', aliases: ['PUN', 'pull-up networks'],
      def: 'The part of a CMOS gate, built from PMOS transistors, that connects the output to the supply V_DD for the input combinations where the output must be 1.' },
    { term: 'Pull-down network', see: 'cmos-logic', aliases: ['PDN', 'pull-down networks'],
      def: 'The part of a CMOS gate, built from NMOS transistors, that connects the output to ground for the input combinations where the output must be 0. It is the dual of the pull-up network: series and parallel are swapped.' },
    { term: 'Noise margin', see: 'cmos-logic', aliases: ['noise margins'],
      def: 'How much noise voltage a logic signal can pick up and still be read correctly: $NM_H = V_{OH} - V_{IH}$ for a high level and $NM_L = V_{IL} - V_{OL}$ for a low level.' },
  ];

  // Terms other areas may also define: register only if nobody has yet.
  const shared = [
    { term: 'Gray code', see: 'karnaugh-maps', aliases: ['reflected binary code', 'Gray order'],
      def: 'A binary code in which consecutive values differ in exactly one bit (00, 01, 11, 10 for two bits). Used on Karnaugh-map axes and in position encoders.' },
    { term: 'Look-up table', see: 'logic-gates', aliases: ['LUT', 'lookup table', 'look-up tables', 'LUTs'],
      def: 'A small memory that stores the output column of a truth table; the inputs act as the address. A k-input LUT can implement any function of k inputs, which is how FPGAs build logic.' },
    { term: 'Propagation delay', see: 'cmos-logic', aliases: ['propagation delays', 'gate delay', 't_pd', 'tpd'],
      def: 'The time from an input change of a gate (at 50 % of its swing) to the resulting output change (at 50 %). Quoted as t_PLH for a rising output and t_PHL for a falling one; it grows with the load capacitance the gate drives.' },
    { term: 'Fan-out', see: 'cmos-logic', aliases: ['fanout'],
      def: 'The number of gate inputs driven by one output. In CMOS each extra load adds capacitance, so higher fan-out means a slower output transition.' },
  ];

  const G = (EL.registry && EL.registry.glossary) || {};
  EL.glossary(terms.map((t) => Object.assign({ category: 'digital' }, t)));
  EL.glossary(shared.filter((t) => !G[t.term.toLowerCase()]).map((t) => Object.assign({ category: 'digital' }, t)));
})();
