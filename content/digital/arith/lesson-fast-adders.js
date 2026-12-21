/* Digital → combinational building blocks — lesson: Carry-lookahead adders and multipliers */
(function () {
  'use strict';
  const R = String.raw;
  const SV = EL.regKit.svg;
  const SUBS = '₀₁₂₃₄₅₆₇₈₉';
  const sub = (n) => String(n).split('').map((d) => SUBS[d] || d).join('');

  /* Figure: a 4-bit carry-lookahead adder in three layers (g/p cells, lookahead logic, sum XORs). */
  function claSvg(narrow) {
    const W = narrow ? 372 : 600, H = 300;
    const left = narrow ? 30 : 112, right = narrow ? 34 : 56;
    const colW = (W - left - right) / 4;
    const cx = (i) => left + (3 - i) * colW + colW / 2; // bit 3 on the left
    const yCell = 40, hCell = 40, yLA = 118, hLA = 50, yX = 214, hX = 34;
    let s = SV.open(W, H, 'A four-bit carry-lookahead adder: generate and propagate cells, one lookahead block that makes all carries, and XOR gates for the sums');
    for (let i = 0; i < 4; i++) {
      const x = cx(i);
      s += SV.text(x, 16, 'a' + sub(i) + ' b' + sub(i), { anchor: 'middle', size: 12, mono: true });
      s += SV.arrow(x, 22, x, yCell, { col: 'var(--c-ink)', w: 1.6, head: 6 });
      s += SV.rect(x - colW * 0.36, yCell, colW * 0.72, hCell, { col: 'var(--c-digital)' });
      s += SV.text(x, yCell + 25, 'g, p', { anchor: 'middle', size: 13, col: 'var(--c-digital)', w: 700 });
      // g and p into the lookahead block
      s += SV.arrow(x - 10, yCell + hCell, x - 10, yLA, { col: 'var(--c-good)', w: 1.8, head: 6 });
      s += SV.arrow(x + 10, yCell + hCell, x + 10, yLA, { col: 'var(--c-accent)', w: 1.8, head: 6 });
      s += SV.text(x - 13, yCell + hCell + 20, 'g' + sub(i), { anchor: 'end', size: 11.5, col: 'var(--c-good)', w: 700 });
      s += SV.text(x + 13, yCell + hCell + 20, 'p' + sub(i), { size: 11.5, col: 'var(--c-accent)', w: 700 });
      // sum XOR
      s += SV.rect(x - 20, yX, 40, hX, { col: 'var(--c-ink)' });
      s += SV.text(x, yX + 23, '⊕', { anchor: 'middle', size: 18, w: 700 });
      s += SV.text(x - 24, yX + 14, 'p' + sub(i), { anchor: 'end', size: 11, col: 'var(--c-accent)' });
      if (i > 0) {
        s += SV.arrow(x, yLA + hLA, x, yX, { col: 'var(--c-warn)', w: 2, head: 6 });
        s += SV.text(x + 5, yLA + hLA + 26, 'c' + sub(i), { size: 11.5, col: 'var(--c-warn)', w: 700 });
      } else s += SV.text(x + 24, yX + 14, 'c₀', { size: 11, col: 'var(--c-warn)' });
      s += SV.arrow(x, yX + hX, x, yX + hX + 22, { col: 'var(--c-ink)', w: 1.6, head: 6 });
      s += SV.text(x, H - 4, 's' + sub(i), { anchor: 'middle', size: 12.5, w: 700 });
    }
    // lookahead block
    const x0 = left + 6, x1 = W - right - 6;
    s += SV.rect(x0, yLA, x1 - x0, hLA, { col: 'var(--c-warn)', fill: 'var(--c-panel)' });
    s += SV.text((x0 + x1) / 2, yLA + 30, narrow ? 'lookahead logic (AND-OR)' : 'carry-lookahead logic: two levels, AND then OR', { anchor: 'middle', size: narrow ? 11.5 : 12.5, col: 'var(--c-warn)', w: 700 });
    // c0 in, c4 out
    s += SV.arrow(W - 4, yLA + 25, x1, yLA + 25, { col: 'var(--c-warn)', w: 1.8, head: 6 });
    s += SV.text(W - 4, yLA + 16, 'c₀', { anchor: 'end', size: 11.5, col: 'var(--c-warn)', w: 700 });
    s += SV.arrow(x0, yLA + 25, x0 - (narrow ? 30 : 26), yLA + 25, { col: 'var(--c-warn)', w: 1.8, head: 6 });
    if (!narrow) {
      s += SV.text(x0 - 30, yLA + 29, 'c₄', { anchor: 'end', size: 12, col: 'var(--c-warn)', w: 700 });
      // timeline
      s += SV.text(8, yCell + 25, 'after 1 τ', { size: 12, col: 'var(--c-muted)', w: 700 });
      s += SV.text(8, yLA + hLA + 30, 'after 3 τ', { size: 12, col: 'var(--c-muted)', w: 700 });
      s += SV.text(8, yX + 22, 'after 4 τ', { size: 12, col: 'var(--c-muted)', w: 700 });
    } else s += SV.text(4, yLA + 44, 'c₄', { size: 11.5, col: 'var(--c-warn)', w: 700 });
    return s + '</svg>';
  }

  /* Figure: 16-bit adder with two levels of lookahead. */
  function twoLevelSvg(narrow) {
    const W = narrow ? 372 : 600, H = 250;
    const left = narrow ? 30 : 60, right = narrow ? 34 : 60;
    const colW = (W - left - right) / 4;
    const bx = (j) => left + (3 - j) * colW + 5;
    const bw = colW - 10;
    const yB = 36, hB = 62, yU = 162, hU = 44;
    let s = SV.open(W, H, 'A 16-bit adder made of four 4-bit lookahead blocks; each block reports a block generate and a block propagate to a second-level lookahead unit, which returns the carries into the blocks');
    for (let j = 0; j < 4; j++) {
      const x = bx(j);
      const hi = 4 * j + 3, lo = 4 * j;
      s += SV.text(x + bw / 2, 16, narrow ? 'bits ' + hi + '–' + lo : 'a, b bits ' + hi + '–' + lo, { anchor: 'middle', size: 11, col: 'var(--c-muted)', w: 600 });
      s += SV.arrow(x + bw / 2, 21, x + bw / 2, yB, { w: 1.5, head: 5 });
      s += SV.rect(x, yB, bw, hB, { col: 'var(--c-digital)' });
      s += SV.text(x + bw / 2, yB + 24, narrow ? 'CLA' : '4-bit CLA', { anchor: 'middle', size: 12.5, col: 'var(--c-digital)', w: 700 });
      s += SV.text(x + bw / 2, yB + 44, 'block ' + j, { anchor: 'middle', size: 11, col: 'var(--c-muted)' });
      // G and P down
      const gx = x + bw * 0.3, px = x + bw * 0.55, cx = x + bw * 0.85;
      s += SV.arrow(gx, yB + hB, gx, yU, { col: 'var(--c-good)', w: 1.8, head: 5 });
      s += SV.arrow(px, yB + hB, px, yU, { col: 'var(--c-accent)', w: 1.8, head: 5 });
      s += SV.text(gx - 3, yB + hB + 18, 'G' + sub(j), { anchor: 'end', size: 11, col: 'var(--c-good)', w: 700 });
      s += SV.text(px + 3, yB + hB + 18, 'P' + sub(j), { size: 11, col: 'var(--c-accent)', w: 700 });
      // carry into the block (from the unit), except block 0 which gets c0
      if (j > 0) {
        s += SV.arrow(cx, yU, cx, yB + hB, { col: 'var(--c-warn)', w: 2, head: 5 });
        s += SV.text(cx + 3, yB + hB + 40, 'c' + sub(4 * j), { size: 11, col: 'var(--c-warn)', w: 700 });
      }
    }
    // c0 into block 0 and into the unit
    const c0x = W - right + 22;
    s += SV.line([[c0x, yU + hU / 2], [c0x, yB + hB / 2], [bx(0) + bw, yB + hB / 2]], { col: 'var(--c-warn)', w: 1.8 });
    s += SV.arrow(c0x, yU + hU / 2, W - right - 4, yU + hU / 2, { col: 'var(--c-warn)', w: 1.8, head: 5 });
    s += SV.text(c0x + 4, yU + hU / 2 + 22, 'c₀', { anchor: 'middle', size: 11.5, col: 'var(--c-warn)', w: 700 });
    s += SV.line([[c0x, yU + hU / 2], [c0x, yU + hU / 2 + 8]], { col: 'var(--c-warn)', w: 1.8 });
    // the unit
    const ux0 = left + 5, ux1 = W - right - 4;
    s += SV.rect(ux0, yU, ux1 - ux0, hU, { col: 'var(--c-warn)' });
    s += SV.text((ux0 + ux1) / 2, yU + 27, narrow ? 'second-level lookahead' : 'second-level lookahead unit (the same AND-OR logic)', { anchor: 'middle', size: narrow ? 11.5 : 12.5, col: 'var(--c-warn)', w: 700 });
    s += SV.arrow(ux0, yU + hU / 2, ux0 - (narrow ? 20 : 34), yU + hU / 2, { col: 'var(--c-warn)', w: 1.8, head: 5 });
    s += SV.text(ux0 - (narrow ? 22 : 36), yU + hU / 2 - 8, 'c₁₆', { size: 11.5, col: 'var(--c-warn)', w: 700 });
    s += SV.text(W / 2, H - 8, 'Inside each block, the carries are found from that block’s carry-in.', { anchor: 'middle', size: 11, col: 'var(--c-muted)' });
    return s + '</svg>';
  }

  /* Figure: 8-bit carry-select adder. */
  function carrySelectSvg(narrow) {
    const W = narrow ? 372 : 560, H = 272;
    let s = SV.open(W, H, 'An eight-bit carry-select adder: the upper four bits are added twice, once assuming a carry-in of 0 and once assuming 1, and a multiplexer picks one result when the real carry from the lower four bits arrives');
    const ax = narrow ? 26 : 44, aw = narrow ? 150 : 200, ah = 40;
    const lx = narrow ? 230 : 340, lw = narrow ? 112 : 170;
    const y0 = 40, y1 = 100;
    const dig = 'var(--c-digital)', warn = 'var(--c-warn)';
    // inputs of the upper part feed both adders
    s += SV.text(ax + aw / 2, 14, 'a, b bits 7–4', { anchor: 'middle', size: 11, col: 'var(--c-muted)', w: 600 });
    s += SV.arrow(ax + aw / 2, 20, ax + aw / 2, y0, { w: 1.5, head: 5 });
    s += SV.line([[ax + aw / 2, 27], [ax - 14, 27], [ax - 14, y1 + ah / 2]], { w: 1.5 });
    s += SV.arrow(ax - 14, y1 + ah / 2, ax, y1 + ah / 2, { w: 1.5, head: 5 });
    s += SV.dot(ax + aw / 2, 27, { r: 3 });
    s += SV.rect(ax, y0, aw, ah, { col: dig });
    s += SV.text(ax + aw / 2, y0 + 25, narrow ? 'add, carry-in 0' : 'add bits 7–4, carry-in 0', { anchor: 'middle', size: 12, col: dig, w: 700 });
    s += SV.rect(ax, y1, aw, ah, { col: dig });
    s += SV.text(ax + aw / 2, y1 + 25, narrow ? 'add, carry-in 1' : 'add bits 7–4, carry-in 1', { anchor: 'middle', size: 12, col: dig, w: 700 });
    // multiplexer
    const my = 172, mh = 32, mx0 = ax + 8, mx1 = ax + aw - 8;
    const xa = ax + aw * 0.3, xb = ax + aw * 0.7;
    s += SV.line([[ax + aw, y0 + ah / 2], [ax + aw + 16, y0 + ah / 2], [ax + aw + 16, my - 14], [xb, my - 14]], { col: dig, w: 1.8 });
    s += SV.arrow(xb, my - 14, xb, my, { col: dig, w: 1.8, head: 5 });
    s += SV.arrow(xa, y1 + ah, xa, my, { col: dig, w: 1.8, head: 5 });
    s += '<path d="M' + mx0 + ' ' + my + ' H' + mx1 + ' L' + (mx1 - 14) + ' ' + (my + mh) + ' H' + (mx0 + 14) + ' Z" style="fill:var(--c-panel);stroke:var(--c-ink);stroke-width:1.8"/>';
    s += SV.text((mx0 + mx1) / 2, my + 21, 'MUX', { anchor: 'middle', size: 11.5, col: 'var(--c-muted)', w: 700 });
    s += SV.text(xa - 5, my - 6, '1', { anchor: 'end', size: 11, col: 'var(--c-muted)', w: 700 });
    s += SV.text(xb - 5, my - 6, '0', { anchor: 'end', size: 11, col: 'var(--c-muted)', w: 700 });
    s += SV.arrow((mx0 + mx1) / 2, my + mh, (mx0 + mx1) / 2, 240, { w: 1.6, head: 6 });
    s += SV.text((mx0 + mx1) / 2, 260, 'c₈ and s₇…s₄', { anchor: 'middle', size: 12, w: 700 });
    // lower adder
    s += SV.text(lx + lw / 2, 14, 'a, b bits 3–0', { anchor: 'middle', size: 11, col: 'var(--c-muted)', w: 600 });
    s += SV.arrow(lx + lw / 2, 20, lx + lw / 2, y0, { w: 1.5, head: 5 });
    s += SV.rect(lx, y0, lw, ah, { col: dig });
    s += SV.text(lx + lw / 2, y0 + 25, narrow ? 'add bits 3–0' : 'add bits 3–0', { anchor: 'middle', size: 12, col: dig, w: 700 });
    s += SV.arrow(lx + lw / 2, y0 + ah, lx + lw / 2, 240, { w: 1.6, head: 6 });
    s += SV.text(lx + lw / 2, 260, 's₃…s₀', { anchor: 'middle', size: 12, w: 700 });
    s += SV.arrow(W - 2, y0 + ah / 2 + 8, lx + lw, y0 + ah / 2 + 8, { col: warn, w: 1.6, head: 5 });
    s += SV.text(W - 4, y0 + ah / 2 + 26, 'c₀', { anchor: 'end', size: 11.5, col: warn, w: 700 });
    // the real carry c4 selects
    s += SV.line([[lx, y0 + ah / 2], [lx - 20, y0 + ah / 2], [lx - 20, my + mh / 2]], { col: warn, w: 2 });
    s += SV.arrow(lx - 20, my + mh / 2, mx1 - 7, my + mh / 2, { col: warn, w: 2, head: 6 });
    s += SV.text(lx - 24, y0 + ah / 2 - 6, 'c₄', { anchor: 'end', size: 12, col: warn, w: 700 });
    s += SV.text(lx - 24, my + mh / 2 - 7, 'select', { anchor: 'end', size: 11, col: warn });
    return s + '</svg>';
  }

  EL.lesson({
    id: 'fast-adders',
    subcategory: 'combinational',
    title: 'Carry-lookahead adders and multipliers',
    summary: 'Why ripple-carry adders are slow, how generate and propagate signals let a carry-lookahead adder find every carry at once, how lookahead is built in levels, and how hardware multiplies — all at once in an array or one bit per clock in a shift-and-add multiplier.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Explain why the worst-case delay of a ripple-carry adder grows in proportion to the number of bits',
      'Compute generate and propagate signals and write the carry-lookahead equations for a 4-bit adder',
      'Build wide adders from lookahead blocks and compare their delay and gate count with ripple carry',
      'Multiply binary numbers with partial products and describe the array multiplier and its delay',
      'Trace a sequential shift-and-add multiplier cycle by cycle and explain the trade-off against an array multiplier',
    ],
    references: [
      { book: 'brown', where: 'Chapter 3, sections 3.4 Fast Adders (3.4.1 Carry-Lookahead Adder, including hierarchical lookahead) and 3.6 Multiplication (3.6.1 Array Multiplier for Unsigned Numbers, 3.6.2 Multiplication of Signed Numbers); Chapter 7, section 7.4 Shift-and-Add Multiplier' },
      { book: 'mano', where: 'Chapter 3, section 3-9 Binary Adders (half adder, full adder, ripple-carry adder) and section 3-12 Other Arithmetic Functions (multiplication by constants); Chapter 1, section 1-4 Arithmetic Operations (binary multiplication)' },
      { book: 'hwang', where: 'Chapter 4, sections 4.2.2 Ripple-carry Adder, 4.2.3 Carry-lookahead Adder and 4.13 Multiplier' },
      { book: 'maini', where: 'Chapter 7, Arithmetic Circuits (7.6 Carry Propagation–Look-Ahead Carry Generator, 7.8 Multipliers)' },
      { book: 'sarkar', where: 'Chapter 6, Application (6.5 Carry Look Ahead Adder)' },
    ],
    tags: ['carry lookahead', 'generate', 'propagate', 'fast adder', 'carry-select', 'carry-skip', 'multiplier', 'array multiplier', 'shift and add', 'partial product'],
    blocks: [
      {
        type: 'text',
        md:
          'When you add two long numbers on paper, you cannot write down the left-most digit until you know whether a carry arrives from the right. A [[Ripple-carry adder|ripple-carry adder]] has the same problem: every column waits for the [[Carry|carry]] of the column before it, so a carry born in bit 0 may have to crawl through every stage ([adders lesson](#lesson-adders)).\n\n' +
          'But look at a single column and you can often tell its carry-out **without waiting**. If both bits are 1, a carry leaves the column whatever arrives. If both bits are 0, no carry leaves, whatever arrives. Only when the bits differ does the column depend on its neighbor — and then it simply passes the incoming carry on. A **carry-lookahead adder** uses this to work out every carry directly from the input bits, in a fixed, small number of gate delays.',
      },
      { type: 'text', md: '## Why ripple carry is slow' },
      {
        type: 'text',
        md:
          R`To compare adders fairly we count **gate delays** $\tau$: every gate (AND, OR or XOR) takes one $\tau$ to respond, a simple model of [[Propagation delay|propagation delay]]. In a [[Full adder|full adder]] built as in the adders lesson, the carry-out is $c_{i+1} = a_i b_i + (a_i \oplus b_i)\,c_i$: an incoming carry passes one AND gate and one OR gate, **2 τ per bit**.` +
          '\n\n' +
          R`The worst case is a carry created in bit 0 that must travel all the way to the top, for example $0111\dots1 + 0000\dots1$. The [[Critical path|critical path]] is then about $2n$ gate delays for $n$ bits (one more if a carry-in $c_0$ must also be counted). Double the width and you double the wait: 32 τ for 16 bits, 128 τ for 64 bits.`,
      },
      {
        type: 'sim',
        id: 'carry-race',
        params: { n: 16, mode: 'tree' },
        caption: 'The same addition in a ripple-carry adder and in a carry-lookahead adder, gate by gate. Press **Worst case** and watch the carry front crawl through the ripple adder while the lookahead adder finishes early. Try 4, 8 and 16 bits: the ripple time doubles each time, the lookahead time barely moves. Amber sum bits are not final yet.',
      },
      { type: 'text', md: '## Generate, propagate and kill' },
      {
        type: 'text',
        md: R`For each column $i$ define two signals that depend only on that column’s own input bits:` + '\n\n' +
          R`* **[[Carry generate|Generate]]** $g_i = a_i b_i$: the column makes a carry by itself.` + '\n' +
          R`* **[[Carry propagate|Propagate]]** $p_i = a_i \oplus b_i$: the column passes an incoming carry on.` + '\n\n' +
          'If neither is 1 (both bits 0) the column **kills** any carry that arrives. The [adders lesson](#lesson-adders) wrote these signals with capital letters; here we use lower case, as the simulations do.',
      },
      {
        type: 'table',
        caption: 'What one column does with the carry that arrives from the right',
        head: ['$a_i$', '$b_i$', '$g_i$', '$p_i$', 'the column…', '$c_{i+1}$'],
        rows: [
          ['0', '0', '0', '0', '**kills** the carry', '0'],
          ['0', '1', '0', '1', '**propagates** it', '$c_i$'],
          ['1', '0', '0', '1', '**propagates** it', '$c_i$'],
          ['1', '1', '1', '0', '**generates** a carry', '1'],
        ],
      },
      {
        type: 'formula',
        tex: R`g_i = a_i\,b_i \quad p_i = a_i \oplus b_i \quad c_{i+1} = g_i + p_i\,c_i \quad s_i = p_i \oplus c_i`,
        caption: 'Generate, propagate, the carry recurrence and the sum bit',
        where: [['g_i', 'generate: 1 when both input bits are 1'], ['p_i', 'propagate: 1 when exactly one input bit is 1'], ['c_i', 'carry into column i'], ['s_i', 'sum bit of column i']],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Propagate with OR',
        md: R`Some books define propagate as $p_i = a_i + b_i$ (OR). For the carries this works just as well — when both bits are 1 the generate term already makes the carry — and an OR gate is a little smaller than an XOR. The sum then still needs $a_i \oplus b_i$, so this course uses the XOR form for both.`,
      },
      { type: 'text', md: '## Unrolling the carry chain' },
      {
        type: 'text',
        md: R`The recurrence $c_{i+1} = g_i + p_i c_i$ still looks like a chain. The trick is to substitute each carry into the next, until only $g$, $p$ and $c_0$ remain:`,
      },
      {
        type: 'formula',
        tex: R`c_1 = g_0 + p_0 c_0 \\ c_2 = g_1 + p_1 g_0 + p_1 p_0 c_0 \\ c_3 = g_2 + p_2 g_1 + p_2 p_1 g_0 + p_2 p_1 p_0 c_0 \\ c_4 = g_3 + p_3 g_2 + p_3 p_2 g_1 \\ \quad\quad + p_3 p_2 p_1 g_0 + p_3 p_2 p_1 p_0 c_0`,
        caption: 'Carry-lookahead equations for four bits: each carry is a sum of products of g, p and c₀',
      },
      {
        type: 'text',
        md:
          R`Each line reads like a sentence. For $c_3$: *a carry enters column 3 if column 2 generates one, **or** column 1 generates one and column 2 passes it on, **or** column 0 generates one and columns 1 and 2 pass it on, **or** the carry-in $c_0$ is passed on by columns 0, 1 and 2.* No carry waits for another carry any more: every carry is a two-level AND-OR expression of signals that are ready after one gate delay.` +
          '\n\n' +
          'The timing of a 4-bit carry-lookahead adder (CLA) is therefore fixed: $g$ and $p$ after **1 τ**, all carries after **3 τ** (AND then OR), all sums after **4 τ** (one more XOR). The ripple-carry adder needs 8 τ for the same four bits.',
      },
      {
        type: 'figure',
        svg: claSvg(false),
        svgNarrow: claSvg(true),
        caption: 'A 4-bit carry-lookahead adder. Each bit has a small generate/propagate cell; one block of AND-OR logic computes $c_1 \\dots c_4$ from all the $g$ and $p$ signals and $c_0$; an XOR gate per bit forms $s_i = p_i \\oplus c_i$.',
      },
      {
        type: 'sim',
        id: 'carry-lookahead-inside',
        caption: 'Inside the lookahead logic. Click the bits of A and B (or the carry-in $c_0$). Pick a carry: its equation lights up the product terms that are 1, and the arrow shows which column generated the carry and which columns passed it along.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: R`A 4-bit CLA adds $a = 0101$ and $b = 0011$ with $c_0 = 0$. Which product term of the $c_3$ equation is 1?`,
          choices: ['$g_2$', '$p_2 g_1$', '$p_2 p_1 g_0$', '$p_2 p_1 p_0 c_0$'],
          answer: 2,
          explain: R`Bit 0 has $a_0 = b_0 = 1$, so $g_0 = 1$. Bits 1 and 2 have one 1 each, so $p_1 = p_2 = 1$ (and $g_1 = g_2 = 0$). The carry made in column 0 is passed on by columns 1 and 2: the term **$p_2 p_1 g_0$** is 1. Check: 5 + 3 = 8 = 1000, with carries into columns 1, 2 and 3.`,
        },
      },
      {
        type: 'example',
        title: 'A 4-bit lookahead addition',
        problem: R`Add $a = 1101$ (13) and $b = 0111$ (7) with a 4-bit carry-lookahead adder, $c_0 = 0$. Find every $g_i$, $p_i$, carry and sum bit.`,
        steps: [
          R`Column by column (bit 0 first): bit 0: $1,1$ → $g_0 = 1, p_0 = 0$. Bit 1: $0,1$ → $g_1 = 0, p_1 = 1$. Bit 2: $1,1$ → $g_2 = 1, p_2 = 0$. Bit 3: $1,0$ → $g_3 = 0, p_3 = 1$.`,
          R`$c_1 = g_0 + p_0 c_0 = 1$. $c_2 = g_1 + p_1 g_0 + \dots = 0 + 1 \cdot 1 = 1$.`,
          R`$c_3 = g_2 + \dots = 1$ (column 2 generates). $c_4 = g_3 + p_3 g_2 + \dots = 0 + 1 \cdot 1 = 1$ (column 2 generates, column 3 passes it on).`,
          R`Sums $s_i = p_i \oplus c_i$: $s_0 = 0 \oplus 0 = 0$, $s_1 = 1 \oplus 1 = 0$, $s_2 = 0 \oplus 1 = 1$, $s_3 = 1 \oplus 1 = 0$.`,
          R`Result: $c_4\,s_3 s_2 s_1 s_0 = 1\,0100_2 = 20$ ✓ (13 + 7 = 20). All carries were found in parallel, without waiting for each other.`,
        ],
        answer: 'g = 0101 and p = 1010 (bit 3 first); carries c₁ … c₄ are all 1; the sum is 0100 with carry-out 1, i.e. 10100₂ = 20.',
      },
      { type: 'text', md: '## The price: gates and fan-in' },
      {
        type: 'text',
        md:
          R`The lookahead equations grow quickly. The carry $c_k$ needs $k$ AND gates (with 2, 3, … up to $k+1$ inputs) and one OR gate with $k+1$ inputs. For four bits that is 10 AND gates and 4 OR gates, the largest with 5 inputs — affordable. A **flat** 32-bit lookahead would need $32 \cdot 33/2 = 528$ AND gates and OR gates with 33 inputs. Real gates with that many inputs are slow (a CMOS gate gets slower as its series transistor stacks grow, see [gate timing](#lesson-gate-timing)), so a flat lookahead over many bits defeats its own purpose.` +
          '\n\n' +
          'The way out is to keep lookahead units small — typically 4 bits — and to combine them in **levels**.',
      },
      { type: 'text', md: '## Lookahead in levels' },
      {
        type: 'text',
        md: R`Treat a whole 4-bit block like one big column. The block **generates** a carry if a carry is made somewhere inside and passed out of the top; it **propagates** a carry if every column inside propagates:`,
      },
      {
        type: 'formula',
        tex: R`G = g_3 + p_3 g_2 + p_3 p_2 g_1 + p_3 p_2 p_1 g_0 \quad P = p_3\,p_2\,p_1\,p_0 \quad c_4 = G + P\,c_0`,
        caption: 'Block generate and block propagate of a 4-bit group',
        where: [['G', 'block generate: a carry leaves the block even if none enters'], ['P', 'block propagate: a carry entering the block leaves it'], ['c_0', 'carry into the block']],
      },
      {
        type: 'text',
        md:
          R`The pair $(G, P)$ behaves exactly like $(g, p)$, so the **same** lookahead logic can be used one level up. Two ways of joining 4-bit CLA blocks into a wide adder:` + '\n\n' +
          R`* **Blocks with rippling carries.** Each block uses its $(G, P)$ to pass the carry on: $c_{4(j+1)} = G_j + P_j\,c_{4j}$, 2 τ per block instead of 2 τ per bit. Delay grows with $n/4$.` + '\n' +
          R`* **A lookahead tree.** A second-level unit takes the four $(G_j, P_j)$ pairs and $c_0$ and produces $c_4$, $c_8$, $c_{12}$ and $c_{16}$ at once. For 64 bits a third level combines four 16-bit groups. Each level adds about 4 τ (2 going up, 2 coming back down), so the delay grows with the number of levels, $\log_4 n$.`,
      },
      {
        type: 'figure',
        svg: twoLevelSvg(false),
        svgNarrow: twoLevelSvg(true),
        caption: R`A 16-bit adder with two levels of lookahead. Each block sends its block generate $G_j$ and propagate $P_j$ down; the second-level unit returns the carries $c_4$, $c_8$, $c_{12}$ into the blocks and produces $c_{16}$.`,
      },
      {
        type: 'table',
        caption: 'Worst-case time until every sum bit is final, in gate delays τ (each AND, OR or XOR = 1 τ, $c_0 = 0$), and the number of gates. Measured with the gate model of the carry-race simulation; the lab lets you repeat the measurements.',
        head: ['bits $n$', 'ripple carry', 'CLA blocks, carry ripples between blocks', 'lookahead tree', 'gates: ripple / blocks / tree'],
        rows: [
          ['4', '8', '4', '4', '20 / 26 / 26'],
          ['8', '16', '6', '7', '40 / 52 / 57'],
          ['16', '32', '10', '8', '80 / 104 / 118'],
          ['32', '64', '18', '11', '160 / 208 / 241'],
          ['64', '128', '34', '12', '320 / 416 / 486'],
        ],
      },
      {
        type: 'text',
        md: 'Three things stand out. Ripple delay doubles with every doubling of $n$. Blocks with rippling carries are about four times faster but still grow in proportion to $n$. The lookahead tree grows only by a few τ per level: 64 bits in 12 τ instead of 128 τ — for less than twice the gates of the ripple adder. (At 8 bits the extra level does not pay off yet: two blocks rippling are a little faster than a tree.)',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: R`A 16-bit adder is built from four 4-bit CLA blocks, with the carry rippling from block to block. The carry out of block 0, $c_4$, is ready after 3 τ, and each further block passes the carry on in 2 τ. After how many gate delays is $c_{16}$ ready?`,
          answer: 9,
          tolerance: 0,
          calc: '3+2*(4-1)',
          explain: R`$c_4$ at 3 τ, $c_8$ at 5 τ, $c_{12}$ at 7 τ, $c_{16}$ at **9 τ**. A 16-bit ripple-carry adder needs 32 τ for its carry-out.`,
        },
      },
      { type: 'text', md: '## Carry-select and carry-skip adders' },
      {
        type: 'text',
        md:
          'Lookahead is not the only way to beat the ripple. A **[[Carry-select adder|carry-select adder]]** refuses to wait for the carry at all: it adds the upper part of the numbers **twice**, once assuming the carry-in will be 0 and once assuming 1. When the real carry finally arrives from the lower part, a [[Multiplexer|multiplexer]] simply picks the right answer. A mux needs only about 2 τ, so the upper half no longer adds its own ripple time. Take a 16-bit adder split into four 4-bit ripple sections: every section has both of its results ready after 8 τ, and the carry then only has to get through three multiplexers, about 8 + 3 × 2 = 14 τ instead of 32 τ. The worst-case delay is more than halved, at the cost of nearly doubling the adder hardware.\n\n' +
          'A **[[Carry-skip adder|carry-skip adder]]** keeps one ripple adder per block but adds a bypass: if every column in a block propagates ($P = 1$), the carry into the block is sent straight to its carry-out, skipping the ripple inside. A carry then ripples only inside the first and last blocks it touches.',
      },
      {
        type: 'figure',
        svg: carrySelectSvg(false),
        svgNarrow: carrySelectSvg(true),
        caption: 'An 8-bit carry-select adder. Both possible results for bits 7–4 are ready early; the carry $c_4$ from the lower four bits only drives the select input of the multiplexer.',
      },
      {
        type: 'reveal',
        title: 'Dig deeper: parallel-prefix adders',
        md:
          R`The lookahead tree is one member of a family called **parallel-prefix adders**. They all combine $(g, p)$ pairs with the same rule — a group made of a left part $(G_1, P_1)$ and a right part $(G_0, P_0)$ has $G = G_1 + P_1 G_0$ and $P = P_1 P_0$ — but arrange the combining network differently. Some use only 2-input combining cells and reach all carries in $\log_2 n$ levels at the cost of many cells and long wires; others use fewer cells and a few extra levels. Processor designers pick the arrangement that best fits their delay, area and wiring budget. On an FPGA you rarely build any of this: FPGAs contain a dedicated, very fast **carry chain** next to their look-up tables, so the plain “+” of an HDL is already quick.`,
      },
      { type: 'text', md: '## Multiplying binary numbers' },
      {
        type: 'text',
        md:
          'Long multiplication in binary is easier than in decimal, because each digit of the multiplier is 0 or 1. Every row of the work — a **[[Partial product|partial product]]** — is therefore either 0 or a copy of the multiplicand, shifted left by the position of the multiplier bit. Multiplying $1101_2$ (13) by $1011_2$ (11):\n\n' +
          '```\n' +
          '    1101    A = 13\n' +
          '  × 1011    B = 11\n' +
          '  ------\n' +
          '    1101    b0 = 1: A\n' +
          '   1101     b1 = 1: 2A\n' +
          '  0000      b2 = 0: 0\n' +
          ' 1101       b3 = 1: 8A\n' +
          '--------\n' +
          '10001111    = 143\n' +
          '```\n\n' +
          R`Two facts follow. An $n$-bit multiplier gives $n$ partial products, and each bit of a partial product is just $a_i\,b_j$ — an **AND gate**. And the product of two $n$-bit numbers needs up to $2n$ bits ($15 \times 15 = 225$ needs 8 bits).`,
      },
      {
        type: 'formula',
        tex: R`A \times B = b_0 A + b_1 (2A) + b_2 (4A) \\ \quad\quad + \dots + b_{n-1} (2^{n-1} A)`,
        caption: 'A product is a sum of shifted copies of the multiplicand, one for every 1 bit of the multiplier',
        where: [['b_j', 'bit j of the multiplier: selects whether the shifted copy is added'], ['2^{j} A', 'the multiplicand shifted left by j places']],
      },
      { type: 'text', md: '## The array multiplier' },
      {
        type: 'text',
        md:
          R`An **[[Array multiplier|array multiplier]]** builds the long multiplication directly in gates. A grid of $n^2$ AND gates forms every partial-product bit at once; rows of full adders then add the partial products, each row adding one more shifted copy to the running sum. For 4 × 4 bits that is 16 AND gates and 12 full adders; for $n \times n$ bits, $n^2$ AND gates and $n(n-1)$ adders.` +
          '\n\n' +
          'Nothing is clocked: the product simply appears after the signals have settled. The slowest path zig-zags through the adder rows and along the last row’s carry chain — in our gate model 17 τ for 4 × 4 bits, and about 6 τ more for every extra bit (41 τ for 8 × 8). Real multipliers add the partial products with faster adder trees, but the idea is the same.',
      },
      {
        type: 'sim',
        id: 'array-multiplier',
        caption: 'A 4 × 4 array multiplier settling gate by gate. AND gates (top of each cell) form the partial-product bits; full adders add the rows. Change A or B and watch the new product ripple through; **Slowest change** shows the critical path (17 τ). Amber product bits are not final yet.',
      },
      { type: 'text', md: '## The shift-and-add multiplier' },
      {
        type: 'text',
        md:
          R`If speed matters less than size, one adder can be used again and again, once per multiplier bit. A **[[Shift-and-add multiplier|shift-and-add multiplier]]** keeps three [[Register|registers]] — the multiplicand $M$, the multiplier $Q$ and the product $P$ — and repeats one step per clock cycle. It is a small **datapath** controlled by a small **control unit**, a state machine like those in the [state machines lesson](#lesson-fsm-intro).`,
      },
      {
        type: 'steps',
        title: 'One clock cycle of the shift-and-add multiplier',
        items: [
          { title: 'Test', md: R`Look at the lowest bit of the multiplier, $Q_0$.` },
          { title: 'Add (or not)', md: R`If $Q_0 = 1$, the product register loads $P + M$; if $Q_0 = 0$ it keeps $P$. A multiplexer in front of $P$ makes this choice.` },
          { title: 'Shift', md: R`$M$ shifts left one place (it doubles, ready for the next bit’s weight) and $Q$ shifts right one place, bringing the next multiplier bit into $Q_0$ — both are [shift registers](#lesson-shift-registers).` },
          { title: 'Count', md: R`A counter $k$ counts the cycles. After $n$ cycles every multiplier bit has been used: the control unit signals **Done** and $P$ holds the product.` },
        ],
      },
      {
        type: 'sim',
        id: 'shift-add-multiplier',
        caption: 'A sequential 4-bit (or 8-bit) shift-and-add multiplier. Press **Start**, then give clock edges one by one (or let the clock run). Watch $Q_0$ select the multiplexer input, P load at each edge, M shift left and Q shift right. The control unit on the right moves IDLE → MUL → DONE; the table logs every cycle.',
      },
      {
        type: 'example',
        title: 'Tracing the shift-and-add multiplier',
        problem: R`Multiply $A = 1011$ (11) by $B = 0101$ (5) with a 4-bit shift-and-add multiplier. Give $P$, $M$ and $Q$ after each clock cycle.`,
        steps: [
          R`Load: $M = 11$, $Q = 0101$, $P = 0$.`,
          R`Cycle 1: $Q_0 = 1$ → $P = 0 + 11 = 11$. Shift: $M = 22$, $Q = 0010$.`,
          R`Cycle 2: $Q_0 = 0$ → $P$ stays 11. Shift: $M = 44$, $Q = 0001$.`,
          R`Cycle 3: $Q_0 = 1$ → $P = 11 + 44 = 55$. Shift: $M = 88$, $Q = 0000$.`,
          R`Cycle 4: $Q_0 = 0$ → $P$ stays 55. After 4 cycles the control unit stops: $P = 0011\,0111_2 = 55$ ✓ (11 × 5).`,
        ],
        answer: 'P goes 11, 11, 55, 55; the product 55 = 00110111₂ is ready after 4 clock cycles.',
      },
      {
        type: 'compare',
        items: [
          { title: 'Array multiplier', md: '* Combinational: the product appears after one settling time\n* About $n^2$ AND gates and $n(n-1)$ full adders\n* Fast, but large; the delay grows with $n$\n* Used where a product is needed every clock cycle (DSP blocks, processors)' },
          { title: 'Shift-and-add multiplier', md: '* Sequential: $n$ clock cycles per product\n* One adder, three registers, a counter and a small control unit\n* Small, but $n$ times slower\n* Used in small controllers and wherever multiplications are rare' },
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Signed multiplication',
        md:
          R`Everything above multiplies **unsigned** numbers. For [[Two’s complement|two’s-complement]] numbers two changes are needed. A negative multiplicand is handled by **sign-extending** each partial product to the full $2n$ bits before adding. A negative multiplier is handled by remembering that its top bit has the weight $-2^{n-1}$: the last partial product is **subtracted** instead of added. (Alternatively, multiply the magnitudes and fix the sign at the end.) Faster designs recode the multiplier — Booth’s algorithm looks at pairs of bits and replaces runs of 1s by one subtraction and one addition.`,
      },
      {
        type: 'keypoints',
        items: [
          'A ripple-carry adder needs about 2 τ per bit: its worst-case delay grows in proportion to the number of bits.',
          R`Generate $g_i = a_i b_i$ and propagate $p_i = a_i \oplus b_i$ describe what a column does with a carry; $c_{i+1} = g_i + p_i c_i$ and $s_i = p_i \oplus c_i$.`,
          'Unrolling the recurrence makes every carry a two-level AND-OR function of g, p and c₀: a 4-bit CLA finishes in 4 τ instead of 8 τ.',
          R`Flat lookahead becomes too big and too slow beyond a few bits; block generate $G$ and propagate $P$ let the same logic work in levels, so delay grows with $\log_4 n$.`,
          'Carry-select adders compute both possible upper results and choose with a multiplexer; carry-skip adders bypass blocks whose columns all propagate.',
          'Binary multiplication adds one shifted copy of the multiplicand for every 1 bit of the multiplier; partial-product bits are AND gates and an n × n product needs 2n bits.',
          'An array multiplier is fast, but its hardware grows with n² (n² AND gates and n(n − 1) full adders); a shift-and-add multiplier uses one adder for n clock cycles under a small control unit.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: R`In one column of an adder, $a_i = 1$ and $b_i = 0$. What does the column do with a carry arriving from the right?`,
        choices: ['It propagates it: $p_i = 1$, $g_i = 0$', 'It generates a new carry: $g_i = 1$', 'It kills it: $g_i = p_i = 0$', 'It both generates and propagates: $g_i = p_i = 1$'],
        answer: 0,
        explain: R`With exactly one input bit set, $p_i = a_i \oplus b_i = 1$ and $g_i = a_i b_i = 0$: the column passes an incoming carry on but cannot make one by itself.`,
      },
      {
        type: 'multi',
        q: R`A 4-bit CLA adds $a = 0110$ and $b = 0011$ with $c_0 = 0$. Which carries are 1? Select all that apply.`,
        choices: ['$c_1$', '$c_2$', '$c_3$', '$c_4$'],
        answer: [1, 2],
        fixedOrder: true,
        explain: R`$g = 0010$ and $p = 0101$ (bit 3 first). $c_1 = g_0 = 0$; $c_2 = g_1 = 1$; $c_3 = g_2 + p_2 g_1 = 1$; $c_4 = g_3 + p_3 c_3 = 0$ because $p_3 = 0$. So **$c_2$ and $c_3$**. Check: 6 + 3 = 9 = 1001, no carry-out.`,
      },
      {
        type: 'tf',
        q: 'In a 4-bit carry-lookahead adder, $c_4$ cannot be computed until $c_3$ is known.',
        answer: false,
        explain: R`That is exactly what lookahead avoids. The $c_4$ equation contains only $g$, $p$ and $c_0$, so all four carries are computed in parallel by two levels of gates.`,
      },
      {
        type: 'numeric',
        q: 'Each full adder of a 64-bit ripple-carry adder passes a carry on in 2 gate delays. Roughly how many gate delays does a carry need to cross all 64 bits?',
        answer: 128,
        tolerance: 0.02,
        calc: '64*2',
        explain: '64 × 2 = **128** gate delays. A lookahead tree of 4-bit units finishes a 64-bit addition in about 12 gate delays.',
      },
      {
        type: 'match',
        q: 'Match each adder with how its worst-case delay grows with the number of bits $n$.',
        pairs: [
          ['Ripple-carry adder', 'in proportion to n (2 τ per bit)'],
          ['4-bit CLA blocks with rippling carries', 'in proportion to n/4 (2 τ per block)'],
          ['Multi-level lookahead tree', 'with log₄ n (a few τ per level)'],
          ['Single 4-bit CLA', 'fixed: 4 τ'],
        ],
        explain: 'Rippling — whether per bit or per block — grows linearly. Lookahead levels grow logarithmically, because each level covers four times as many bits as the one below.',
      },
      {
        type: 'mcq',
        q: 'Why is a 32-bit adder not built as one flat, two-level lookahead circuit?',
        choices: [
          'The equations would need hundreds of gates and OR gates with 33 inputs, which are slow and impractical',
          'Two-level logic cannot compute a carry',
          'Lookahead only works for numbers with 4 bits',
          'The sum bits would be wrong for negative numbers',
        ],
        answer: 0,
        explain: R`$c_k$ needs $k$ AND gates and a $(k+1)$-input OR gate, so a flat 32-bit lookahead needs 528 AND gates and huge fan-in. Building lookahead in levels of 4 keeps every gate small.`,
      },
      {
        type: 'numeric',
        q: 'How many AND gates does an 8 × 8-bit array multiplier need to form all its partial-product bits?',
        answer: 64,
        tolerance: 0,
        calc: '8*8',
        explain: 'Every pair of bits $a_i b_j$ needs one AND gate: 8 × 8 = **64**. The partial products are then added by 8 × 7 = 56 full adders.',
      },
      {
        type: 'order',
        q: 'Put the actions of one clock cycle of a shift-and-add multiplier in order.',
        items: ['Look at the multiplier bit $Q_0$', 'Add $M$ to $P$ if $Q_0 = 1$', 'Shift $M$ left and $Q$ right', 'Count the cycle; stop after $n$ cycles'],
        explain: 'The low multiplier bit decides whether the shifted multiplicand is added; the shifts prepare the next bit and its weight; the counter tells the control unit when all n bits have been used.',
      },
      { type: 'gen', exercise: 'cla-carry' },
      { type: 'gen', exercise: 'binary-multiplication' },
      {
        type: 'numeric',
        q: R`A 16-bit carry-select adder is split into four 4-bit ripple-carry sections. Every section has both of its possible results ready after 8 gate delays, and each multiplexer that passes the carry on adds 2 gate delays. After how many gate delays is the carry-out $c_{16}$ ready?`,
        answer: 14,
        tolerance: 0,
        calc: '8+3*2',
        explain: R`The real carry $c_4$ leaves the lowest section after 8 τ. It then selects the carry of each of the three upper sections in turn, 2 τ per multiplexer: $8 + 3 \times 2 =$ **14 τ**. A plain 16-bit ripple-carry adder needs 32 τ.`,
      },
    ],
  });
})();
