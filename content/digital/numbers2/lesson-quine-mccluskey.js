/* Logic — lesson: The Quine–McCluskey method (tabular minimization, prime-implicant chart, essential prime
 * implicants, dominance, Petrick’s method, don’t-cares, and why tools use heuristics such as Espresso).
 * The worked example’s tables are produced by EL.num2Kit.qm, the code behind the qm-tool stepper. */
(function () {
  'use strict';
  const N = EL.num2Kit;
  const code = (s) => '`' + s + '`';
  const NV = 4;
  const ONES = [0, 2, 3, 5, 7, 8, 10, 11, 13];
  const DCS = [15];
  const R = N.qm(NV, ONES, DCS);
  const term = (p) => N.termText(p.v, p.m, NV);
  const tex = (p) => N.termText(p.v, p.m, NV, true);

  /** Rows of one QM column: group (number of 1s), minterms, cube, check mark or prime label. */
  function colRows(j) {
    const rows = [];
    R.columns[j].groups.forEach((g) => {
      g.items.forEach((it, i) => {
        const isDc = it.mins.every((x) => DCS.includes(x));
        const pi = it.prime ? '*' + R.primes.find((p) => p === it).label : '';
        rows.push([i ? '' : String(g.ones), it.mins.join(', ') + (isDc ? ' (X)' : ''), code(N.cubeText(it.v, it.m, NV)), it.used ? '✓' : pi]);
      });
    });
    return rows;
  }
  const chartRows = R.chart.rows.map((i) => {
    const p = R.primes[i];
    return [p.label + ' = $' + tex(p) + '$' + (R.essential.includes(i) ? ' (essential)' : '')].concat(R.chart.cols.map((x) => (p.cover.includes(x) ? '×' : '')));
  });
  const C2 = N.qm(4, [0, 1, 3, 8, 10, 11], []);
  // row dominance example: after the essentials b and e, row c dominates rows a and d
  const D3 = N.qm(4, [0, 2, 3, 5, 7, 8], []);
  const d3tex = (p) => N.termText(p.v, p.m, 4, true);
  const C2chart = C2.chart.rows.map((i) => {
    const p = C2.primes[i];
    return [p.label + ' = $' + N.termText(p.v, p.m, 4, true) + '$'].concat(C2.chart.cols.map((x) => (p.cover.includes(x) ? '×' : '')));
  });

  /* ------------------------------------------------------------------ figures (EL.dlogic.svg + N.fig) */
  const S = EL.dlogic.svg;
  const F = N.fig;
  const fxOf = (p, nv) => N.termFx(p.v, p.m, nv || NV);

  /** Two terms and what they merge into, as rows of bit cells; the columns in `hot` are pointed out. */
  function mergeRows(x, y, a, b, out, o = {}) {
    const w = o.w || 34;
    const h = 34;
    const hot = o.hot || [];
    const col = o.bad ? F.BAD : F.ACC;
    let s = '';
    hot.forEach((k) => (s += F.band(x + k * w - 3, y - 5, w + 6, 2 * h + 18, col, { opacity: 0.14 })));
    const row = (yy, str, isOut) => {
      const chars = str.split('');
      const C = S.cells(x, yy, chars.map((ch) => (ch === '−' ? '' : ch)), {
        w, h, gap: 0,
        color: (i) => (!isOut && hot.includes(i) ? col : F.INK),
        stroke: (i) => (hot.includes(i) && !isOut ? col : null),
        fill: () => 'var(--c-panel)',
      });
      // the dash, drawn as a line
      chars.forEach((ch, i) => {
        if (ch === '−') C.svg += S.line(C.cx[i] - 7, yy + h / 2, C.cx[i] + 7, yy + h / 2, { color: isOut && hot.includes(i) ? col : F.INK, width: 2.4, cap: 'butt' });
      });
      return C;
    };
    s += row(y, a).svg + row(y + h + 8, b).svg;
    const yo = y + 2 * h + 34;
    if (out) {
      s += S.line(x - 4, yo - 10, x + a.length * w + 4, yo - 10, { color: F.MUTED, width: 1.6 });
      s += row(yo, out, true).svg;
    }
    return { svg: s, x1: x + a.length * w, y1: y, y2: y + h + 8, yo, h, w };
  }

  /* The one rule: minterms 5 and 7 merge into 1−1, which is a loop of two cells on a Karnaugh map. */
  function mergeSvg() {
    let s = S.open(700, 252, 'Minterms 5 (101) and 7 (111) differ only in the middle bit, B, so they merge into 1 dash 1, the term A C. On a three-variable Karnaugh map the same merge is a loop around the neighboring cells 5 and 7.');
    s += F.title(34, 22, 'In binary: one bit differs', { color: F.ACC });
    ['A', 'B', 'C'].forEach((v, i) => (s += S.fx(92 + i * 34 + 17, 52, v, { size: 15, anchor: 'middle', color: i === 1 ? F.ACC : F.INK })));
    const R1 = mergeRows(92, 62, '101', '111', '1−1', { hot: [1] });
    s += R1.svg;
    s += S.text(80, R1.y1 + 23, 'm_5', { size: 15, weight: 700, anchor: 'end' });
    s += S.text(80, R1.y2 + 23, 'm_7', { size: 15, weight: 700, anchor: 'end' });
    s += F.note(80, R1.yo + 23, 'merged', { anchor: 'end' });
    s += S.fx(R1.x1 + 22, R1.y1 + 23, 'A~BC', { size: 16 });
    s += S.fx(R1.x1 + 22, R1.y2 + 23, 'ABC', { size: 16 });
    s += S.fx(R1.x1 + 22, R1.yo + 23, 'AC', { size: 16, color: F.ACC });
    s += S.text(R1.x1 + 76, R1.yo + 22, 'B has dropped out', { size: 12.5, weight: 600, color: F.ACC });
    s += F.note(34, 240, 'The dash marks the variable that is no longer needed.');
    const K = S.kmap(3, (m) => (m === 5 || m === 7 ? '1' : ''), { x: 372, y: 30, cs: 60, index: true, loops: [{ cells: [5, 7] }] });
    s += F.title(K.x0 - 46, 22, 'On a Karnaugh map: a loop of two cells', { color: F.ACC });
    s += K.svg;
    s += S.fx(K.x0 + K.w / 2 - 6, K.y0 + K.h + 28, 'AC', { size: 16, anchor: 'end', color: F.ACC });
    s += F.note(K.x0 + K.w / 2 + 4, K.y0 + K.h + 28, 'covers cells 5 and 7');
    return s + S.close();
  }

  /* Terms with dashes merge only when the dashes are in the same places. */
  function dashSvg() {
    let s = S.open(700, 190, 'Two pairs of terms that already contain dashes. 1 dash 0 1 and 1 dash 1 1 have their dash in the same place and differ in one bit, so they merge into 1 dash dash 1. Dash 0 1 1 and 0 dash 1 1 have their dashes in different places and cannot merge.');
    // left: same places
    s += F.tick(40, 17, { r: 6 }) + F.title(54, 22, 'Dashes in the same place: they merge');
    const A = mergeRows(40, 40, '1−01', '1−11', '1−−1', { hot: [2] });
    s += A.svg;
    s += S.fx(A.x1 + 20, A.y1 + 23, 'A~CD', { size: 16 }) + S.fx(A.x1 + 20, A.y2 + 23, 'ACD', { size: 16 }) + S.fx(A.x1 + 20, A.yo + 23, 'AD', { size: 16, color: F.ACC });
    s += F.note(A.x1 + 86, A.y1 + 40, 'same variables,');
    s += F.note(A.x1 + 86, A.y1 + 57, 'only C differs');
    // right: different places
    s += F.cross(388, 17, { r: 5.5 }) + F.title(402, 22, 'Dashes in different places: no merge');
    const B = mergeRows(388, 40, '−011', '0−11', null, { hot: [0, 1], bad: true });
    s += B.svg;
    s += S.fx(B.x1 + 20, B.y1 + 23, '~BCD', { size: 16 }) + S.fx(B.x1 + 20, B.y2 + 23, '~ACD', { size: 16 });
    s += F.note(B.x1 + 84, B.y1 + 40, 'different');
    s += F.note(B.x1 + 84, B.y1 + 57, 'variables');
    s += F.note(388, B.y2 + 64, 'One term has lost A, the other B. Their sum');
    s += F.note(388, B.y2 + 81, 'is not a single product term, so nothing merges.');
    return s + S.close();
  }

  /* The three columns of the worked example side by side, with the trail of one prime implicant. */
  function columnsSvg() {
    const RH = 21;
    const GAP = 7;
    const Y0 = 70;
    const cols = [
      { x: 16, w: 184, title: 'Column 1: minterms', minsX: 86, cubeX: 100, markX: 162 },
      { x: 262, w: 200, title: 'Column 2: pairs', minsX: 92, cubeX: 106, markX: 174 },
      { x: 516, w: 196, title: 'Column 3: groups of four', minsX: 104, cubeX: 116, markX: 180 },
    ];
    const prime = R.primes[0];
    const inPrime = (it) => it.mins.every((m) => prime.mins.includes(m));
    // the pairs that build the prime implicant: the first route, and the second one that gives the same term
    const pairs = [];
    R.columns[1].groups.forEach((g) => g.items.forEach((it) => inPrime(it) && pairs.push(it)));
    const routeA = [pairs[0], pairs.find((q) => !q.mins.some((m) => pairs[0].mins.includes(m)))];
    const routeB = pairs.filter((q) => !routeA.includes(q));
    const pos = new Map();
    let s = '';
    let yMax = 0;
    cols.forEach((c, j) => {
      s += F.title(c.x + c.w / 2, 22, c.title, { anchor: 'middle' });
      s += F.note(c.x + 4, 48, '1s', { size: 12 }) + F.note(c.x + c.minsX, 48, j ? 'covers' : 'minterm', { size: 12, anchor: 'end' }) + F.note(c.x + c.cubeX, 48, 'ABCD', { size: 12, mono: true });
      s += S.line(c.x, 56, c.x + c.w, 56, { color: F.MUTED, width: 1.4, cap: 'butt' });
      let y = Y0;
      R.columns[j].groups.forEach((g, gi) => {
        if (gi) {
          s += S.line(c.x, y - RH / 2 - 1, c.x + c.w, y - RH / 2 - 1, { color: F.LINE, width: 1.2, cap: 'butt' });
          y += GAP;
        }
        g.items.forEach((it, i) => {
          const hot = j === 2 ? it === prime : inPrime(it) && (j === 0 || routeA.includes(it));
          const alt = j === 1 && routeB.includes(it);
          if (hot) s += F.band(c.x, y - 15, c.w, RH - 1, F.ACC);
          if (alt) s += F.band(c.x, y - 15, c.w, RH - 1, F.ANA, { opacity: 0.1 });
          if (!i) s += S.text(c.x + 7, y, String(g.ones), { size: 13, weight: 700, color: F.MUTED, raw: true });
          const isDc = it.mins.every((m) => DCS.includes(m));
          s += S.text(c.x + c.minsX, y, it.mins.join(', '), { size: 13, anchor: 'end', color: isDc ? 'var(--c-warn)' : F.INK, weight: hot ? 700 : 500, raw: true });
          s += F.word(c.x + c.cubeX, y, N.cubeText(it.v, it.m, NV), { pitch: 10.5, size: 14, color: (k, ch) => (ch === '−' ? (hot ? F.ACC : alt ? F.ANA : null) : null) }).svg;
          if (it.used) s += F.tick(c.x + c.markX + 6, y - 5, { r: 4.5, color: F.MUTED, width: 1.8 });
          else if (it.prime) s += S.text(c.x + c.markX, y, R.primes.find((p) => p === it).label, { size: 14.5, weight: 700, color: F.ACC, anchor: 'middle', raw: true });
          if (isDc) s += F.note(c.x + c.markX + 16, y, 'X', { size: 12.5, weight: 700, color: 'var(--c-warn)' });
          pos.set(it, { l: c.x, r: c.x + c.w, y: y - 5 });
          y += RH;
        });
      });
      yMax = Math.max(yMax, y);
    });
    // the trail
    const link = (a, b, o = {}) => {
      const p = pos.get(a);
      const q = pos.get(b);
      return S.line(p.r + 3, p.y, q.l - 3, q.y, { color: o.color || F.ACC, width: 1.8, dash: o.dash });
    };
    routeA.forEach((pr) => {
      R.columns[0].groups.forEach((g) => g.items.forEach((it) => pr.mins.includes(it.mins[0]) && (s += link(it, pr))));
      s += link(pr, prime);
    });
    routeB.forEach((pr) => (s += link(pr, prime, { color: F.ANA, dash: '5 4' })));
    const H = yMax + 6;
    const c3 = cols[2];
    s += S.text(c3.x + c3.w, 48, 'prime', { size: 12, color: F.ACC, weight: 700, anchor: 'end' });
    const ny = pos.get(R.columns[2].groups[R.columns[2].groups.length - 1].items.slice(-1)[0]).y + 52;
    s += S.line(c3.x + 4, ny - 4, c3.x + 30, ny - 4, { color: F.ACC, width: 1.8 }) + F.note(c3.x + 38, ny, routeA.map((q) => q.mins.join(',')).join(' + ') + ' → ' + prime.label, { color: F.ACC, weight: 600 });
    s += S.line(c3.x + 4, ny + 18, c3.x + 30, ny + 18, { color: F.ANA, width: 1.8, dash: '5 4' }) + F.note(c3.x + 38, ny + 22, routeB.map((q) => q.mins.join(',')).join(' + ') + ': the same', { color: F.ANA, weight: 600 });
    s += F.note(c3.x + 38, ny + 39, 'term again; keep one copy', { color: F.ANA, weight: 600 });
    s += F.tick(c3.x + 16, ny + 62, { r: 4.5, color: F.MUTED, width: 1.8 }) + F.note(c3.x + 38, ny + 67, 'merged into a larger term');
    s += F.note(c3.x + 12, ny + 89, 'X', { color: 'var(--c-warn)', weight: 700 }) + F.note(c3.x + 38, ny + 89, 'the don’t-care 15', { color: 'var(--c-warn)', weight: 600 });
    return S.open(720, H, 'The three Quine–McCluskey columns of the worked example side by side. Column 1 lists the minterms 0, 2, 8, 3, 5, 10, 7, 11, 13 and the don’t-care 15 in groups by their number of 1s. Column 2 holds the thirteen pairs and column 3 the four groups of four, which are the prime implicants a to d. Lines trace how minterms 0 and 2 merge into 00−0, minterms 8 and 10 into 10−0, and those two into −0−0, prime implicant a; the pairs 0,8 and 2,10 give the same term a second time.') + s + S.close();
  }

  const LOOPCOL = [F.ACC, F.ANA, F.GOOD, 'var(--c-field)'];
  const PRIME_NOTE = ['the four corners', 'wraps from top to bottom', 'the whole column CD = 11', 'the middle square'];

  /* The four prime implicants of the worked example as loops on a Karnaugh map. */
  function primesMapSvg() {
    const INS = [18, 25, 18, 25];
    let s = S.open(720, 348, 'Karnaugh map of the worked example with rows AB and columns CD: 1s in cells 0, 2, 3, 5, 7, 8, 10, 11 and 13 and a don’t-care X in cell 15. Four loops of four cells are drawn, one for each prime implicant: a, the four corners; b, cells 2, 3, 10, 11, wrapping from the top row to the bottom row; c, the column CD = 11; d, the middle square 5, 7, 13, 15.');
    const K = S.kmap(4, (m) => (ONES.includes(m) ? { text: '1', size: 17 } : DCS.includes(m) ? { text: 'X', size: 17 } : ''), { x: 4, y: 4, cs: 72, index: true, loops: R.primes.map((p, i) => ({ cells: p.mins, color: LOOPCOL[i], ins: INS[i] })) });
    s += K.svg;
    const lx = 396;
    R.primes.forEach((p, i) => {
      const y = 84 + i * 62;
      s += S.rect(lx, y - 14, 30, 18, { rx: 8, color: LOOPCOL[i], width: 2.6, fill: 'none' });
      s += S.text(lx + 44, y, p.label, { size: 15, weight: 700, color: LOOPCOL[i], raw: true });
      s += S.text(lx + 62, y, '=', { size: 14, color: F.MUTED, raw: true });
      s += F.word(lx + 78, y, N.cubeText(p.v, p.m, NV), { pitch: 10.5, size: 14.5 }).svg;
      s += S.text(lx + 128, y, '=', { size: 14, color: F.MUTED, raw: true });
      s += S.fx(lx + 146, y, fxOf(p), { size: 16, color: LOOPCOL[i] });
      s += F.note(lx + 44, y + 19, 'cells ' + p.mins.join(', ') + ': ' + PRIME_NOTE[i]);
    });
    return s + S.close();
  }

  /* The prime-implicant chart of the worked example with the pencil work: lone ×, essential rows, what is left. */
  function chartSvg() {
    const ess = R.essential;
    const covered = {};
    ess.forEach((i) => R.primes[i].cover.forEach((m) => (covered[m] = R.primes[i].label)));
    const circle = [];
    R.chart.cols.forEach((m) => {
      const rows = R.chart.rows.filter((i) => R.primes[i].cover.includes(m));
      if (rows.length === 1) circle.push([R.chart.rows.indexOf(rows[0]), m]);
    });
    const left = R.chart.cols.filter((m) => !covered[m]);
    let s = S.open(700, 250, 'The prime-implicant chart of the worked example. Row a has a cross under 0, 2, 8, 10; row b under 2, 3, 10, 11; row c under 3, 7, 11; row d under 5, 7, 13. The crosses in columns 0 and 8 (row a) and in columns 5 and 13 (row d) are alone in their columns and are circled, so rows a and d are essential. They cover every column except 3 and 11, which rows b and c both cover.');
    const C = F.chart(24, 8, {
      cols: R.chart.cols,
      rows: R.chart.rows.map((i) => ({ label: R.primes[i].label, expr: fxOf(R.primes[i]), marks: R.primes[i].cover, state: ess.includes(i) ? 'take' : undefined })),
      circle,
      labelW: 96,
      cw: 42,
      foot: { label: 'covered by', cells: R.chart.cols.map((m) => (covered[m] ? { text: covered[m] } : { text: '?', color: F.ANA })) },
    });
    s += C.svg;
    left.forEach((m) => {
      const j = R.chart.cols.indexOf(m);
      s += S.rect(C.colX(j) - C.cw / 2 + 3, C.y0 + C.rh + 3, C.cw - 6, 2 * C.rh - 6, { rx: 8, color: F.ANA, width: 2, fill: 'none', dash: '5 4' });
    });
    const nx = C.x0 + R.chart.cols.length * C.cw + 26;
    s += '<circle cx="' + (nx + 11) + '" cy="52" r="11" style="fill:none;stroke:' + F.ACC + ';stroke-width:2"/>' + F.cross(nx + 11, 52, { color: F.ACC, r: 4.5, width: 2.4 });
    s += F.note(nx + 30, 48, 'the only × in its', { color: F.ACC, weight: 600 }) + F.note(nx + 30, 64, 'column: its row is', { color: F.ACC, weight: 600 }) + F.note(nx + 30, 80, 'essential', { color: F.ACC, weight: 600 });
    s += S.rect(nx + 1, 104, 20, 26, { rx: 6, color: F.ANA, width: 2, fill: 'none', dash: '5 4' });
    s += F.note(nx + 30, 114, 'still to cover:', { color: F.ANA, weight: 600 }) + F.note(nx + 30, 130, 'b or c will do', { color: F.ANA, weight: 600 });
    s += F.note(24, 236, 'Rows a and d must be taken. They cover seven of the nine columns; only ' + left.join(' and ') + ' remain.');
    return s + S.close();
  }

  /* Row dominance: the chart of the second example, and what is left after its essential rows. */
  function dominanceSvg() {
    const ess = D3.essential;
    const covered = {};
    ess.forEach((i) => D3.primes[i].cover.forEach((m) => (covered[m] = D3.primes[i].label)));
    const circle = [];
    D3.chart.cols.forEach((m) => {
      const rows = D3.chart.rows.filter((i) => D3.primes[i].cover.includes(m));
      if (rows.length === 1) circle.push([D3.chart.rows.indexOf(rows[0]), m]);
    });
    const leftCols = D3.chart.cols.filter((m) => !covered[m]);
    const leftRows = D3.chart.rows.filter((i) => !ess.includes(i));
    const dom = leftRows.find((i) => leftCols.every((m) => D3.primes[i].cover.includes(m)));
    let s = S.open(720, 262, 'Left: the prime-implicant chart of F = Σm(0, 2, 3, 5, 7, 8) with rows a to e. The cross of row e under 5 and the cross of row b under 8 are alone in their columns, so b and e are essential; they cover 0, 5, 7 and 8. Right: the chart that is left, columns 2 and 3 with rows a, c and d. Row c has a cross in both columns, row a only under 2 and row d only under 3, so c dominates them and a and d are struck out.');
    const A = F.chart(16, 6, {
      title: '1. Take the essential rows',
      cols: D3.chart.cols,
      rows: D3.chart.rows.map((i) => ({ label: D3.primes[i].label, expr: fxOf(D3.primes[i], 4), marks: D3.primes[i].cover, state: ess.includes(i) ? 'take' : undefined })),
      circle,
      labelW: 92,
      cw: 40,
      rh: 30,
      foot: { label: 'covered by', cells: D3.chart.cols.map((m) => (covered[m] ? { text: covered[m] } : { text: '?', color: F.ANA })) },
    });
    s += A.svg;
    const bx = 424;
    s += S.arrow(A.x0 + D3.chart.cols.length * 40 + 14, 134, bx - 12, 134, { color: F.MUTED, width: 2 });
    const B = F.chart(bx, 6, {
      title: '2. What is left: columns ' + leftCols.join(' and '),
      cols: leftCols,
      rows: leftRows.map((i) => ({ label: D3.primes[i].label, expr: fxOf(D3.primes[i], 4), marks: D3.primes[i].cover, state: i === dom ? 'take' : 'out' })),
      labelW: 92,
      cw: 46,
      rh: 30,
    });
    s += B.svg;
    const tx = B.x0 + leftCols.length * 46 + 14;
    s += F.note(tx, B.rowY(leftRows.indexOf(dom)) - 3, 'covers both:', { color: F.ACC, weight: 600 });
    s += F.note(tx, B.rowY(leftRows.indexOf(dom)) + 13, 'it dominates', { color: F.ACC, weight: 600 });
    s += F.note(bx, B.y0 + leftRows.length * 30 + 26, 'Rows ' + leftRows.filter((i) => i !== dom).map((i) => D3.primes[i].label).join(' and ') + ' are deleted. Row ' + D3.primes[dom].label + ' is now the only');
    s += F.note(bx, B.y0 + leftRows.length * 30 + 43, 'row under ' + leftCols.join(' and ') + ': a secondary essential.');
    return s + S.close();
  }

  /* The cyclic chart as a picture: six minterms in a ring, each prime implicant joining two neighbors. */
  function cyclicSvg() {
    const P = C2.primes;
    // order the minterms around the ring by walking from prime to prime
    const ring = [C2.ones[0]];
    const edges = [];
    for (;;) {
      const cur = ring[ring.length - 1];
      const e = P.find((p) => p.cover.includes(cur) && !edges.includes(p));
      if (!e) break;
      edges.push(e);
      const nxt = e.cover.find((m) => m !== cur);
      if (nxt === ring[0]) break;
      ring.push(nxt);
    }
    const setA = edges.filter((e, i) => i % 2 === 0);
    const colOf = (e) => (setA.includes(e) ? F.ACC : F.ANA);
    let s = S.open(720, 350, 'Left: Karnaugh map of F = Σm(0, 1, 3, 8, 10, 11); its six 1s are joined by six overlapping pairs. Right: the same six minterms drawn as a ring, 0, 1, 3, 11, 10, 8 and back to 0. Each side of the ring is one prime implicant that covers the two minterms at its ends: a, c, d, f, e, b. Taking every second side covers all six minterms: either a, d and e, or b, c and f.');
    const K = S.kmap(4, (m) => (C2.ones.includes(m) ? { text: '1', size: 16 } : ''), {
      x: 4, y: 4, cs: 72, index: true,
      loops: edges.map((e) => ({ cells: e.cover, color: colOf(e), ins: setA.includes(e) ? 18 : 25, dash: setA.includes(e) ? null : '6 4', width: 2.4 })),
    });
    s += K.svg;
    // the ring
    const cx = 556;
    const cy = 150;
    const rad = 94;
    const pt = (k) => {
      const a = -Math.PI / 2 - Math.PI / 6 + (k * Math.PI) / 3;
      return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)];
    };
    edges.forEach((e, k) => {
      const p = pt(k);
      const q = pt(k + 1);
      const A = setA.includes(e);
      s += S.line(p[0], p[1], q[0], q[1], { color: colOf(e), width: A ? 3 : 2.4, dash: A ? null : '6 4' });
      const mx = (p[0] + q[0]) / 2;
      const my = (p[1] + q[1]) / 2;
      const d = Math.hypot(mx - cx, my - cy);
      const ox = cx + ((mx - cx) * (d + 30)) / d;
      const oy = cy + ((my - cy) * (d + 24)) / d;
      const w = S.fxW(fxOf(e, 4), 14.5) + 16;
      s += S.text(ox - w / 2, oy + 5, e.label, { size: 14.5, weight: 700, color: colOf(e), raw: true });
      s += S.fx(ox - w / 2 + 16, oy + 5, fxOf(e, 4), { size: 14.5, color: colOf(e) });
    });
    ring.forEach((m, k) => {
      const p = pt(k);
      s += S.circle(p[0], p[1], 17, { color: F.INK, width: 2, fill: 'var(--c-bg)' });
      s += S.text(p[0], p[1] + 5, String(m), { size: 14, weight: 700, mono: true, anchor: 'middle', raw: true });
    });
    s += S.text(cx, cy - 4, 'every minterm', { size: 12.5, color: F.MUTED, anchor: 'middle' }) + S.text(cx, cy + 13, 'has two choices', { size: 12.5, color: F.MUTED, anchor: 'middle' });
    const ly = 312;
    const names = (set) => set.map((e) => e.label).sort().join(', ');
    s += S.line(440, ly - 4, 468, ly - 4, { color: F.ACC, width: 3 }) + F.note(478, ly, names(setA) + ': one minimal cover', { color: F.ACC, weight: 600 });
    s += S.line(440, ly + 18, 468, ly + 18, { color: F.ANA, width: 2.4, dash: '6 4' }) + F.note(478, ly + 22, names(edges.filter((e) => !setA.includes(e))) + ': the other minimal cover', { color: F.ANA, weight: 600 });
    return s + S.close();
  }

  /* What a heuristic minimizer does, on a three-variable map: start from any cover, expand, drop what is redundant. */
  function espressoSvg() {
    const ones = [1, 3, 6, 7];
    const cs = 40;
    const stages = [
      { title: '1. Start from any cover', expr: '~A~BC + BC + AB~C', lits: 8, loops: [{ cells: [1], color: F.INK, ins: 5, width: 2.2 }, { cells: [3, 7], color: F.INK, ins: 9, width: 2.2 }, { cells: [6], color: F.INK, ins: 5, width: 2.2 }] },
      { title: '2. Expand each term', expr: '~AC + BC + AB', lits: 6, loops: [{ cells: [1, 3], color: F.ACC, ins: 4 }, { cells: [3, 7], color: F.INK, ins: 9, width: 2.2 }, { cells: [6, 7], color: F.ACC, ins: 4 }] },
      { title: '3. Drop redundant terms', expr: '~AC + AB', lits: 4, loops: [{ cells: [1, 3], color: F.ACC, ins: 4 }, { cells: [3, 7], color: F.BAD, ins: 9, width: 2, dash: '4 4' }, { cells: [6, 7], color: F.ACC, ins: 4 }] },
    ];
    let s = S.open(720, 250, 'Three Karnaugh maps of the same three-variable function, with 1s in cells 1, 3, 6 and 7. First map, the starting cover: single cell 1, the pair 3 and 7, and single cell 6, eight literals. Second map, after expanding: cell 1 has grown into the pair 1 and 3, cell 6 into the pair 6 and 7, and the pair 3 and 7 is unchanged, six literals. Third map: the pair 3 and 7 is now covered by the other two terms and is dropped, leaving two terms and four literals.');
    stages.forEach((st, k) => {
      const x = 8 + k * 236;
      const K = S.kmap(3, (m) => (ones.includes(m) ? { text: '1', size: 16 } : ''), { x, y: 30, cs, loops: st.loops });
      s += K.svg;
      const mid = K.x0 + K.w / 2;
      s += F.title(mid, 20, st.title, { anchor: 'middle' });
      s += S.fx(mid, K.y0 + K.h + 32, 'F = ' + st.expr, { size: 15, anchor: 'middle' });
      s += F.note(mid, K.y0 + K.h + 54, st.lits + ' literals', { anchor: 'middle', weight: 600 });
      if (k) s += S.arrow(K.x0 - 62, K.y0 + K.h / 2, K.x0 - 40, K.y0 + K.h / 2, { color: F.MUTED, width: 2 });
    });
    s += F.note(360, 240, 'Then reduce: shrink some terms, expand them another way, and keep the result if it is cheaper.', { anchor: 'middle' });
    return s + S.close();
  }

  EL.lesson({
    id: 'quine-mccluskey',
    subcategory: 'logic',
    title: 'The Quine–McCluskey method',
    summary: 'A tabular, step-by-step way to find every prime implicant and a minimal sum of products — the Karnaugh-map method written as bookkeeping, so that it works for any number of variables and can run as a program.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Find all prime implicants of a function, don’t-cares included, by grouping and combining minterms in columns',
      'Build a prime-implicant chart and pick out the essential prime implicants',
      'Reduce a chart with row and column dominance, and solve a cyclic chart with Petrick’s method',
      'Compare the method with Karnaugh maps and explain why logic-synthesis tools use heuristics such as Espresso',
    ],
    references: [
      { book: 'maini', where: 'Chapter 6, sections 6.4 Simplification Techniques and 6.5 Quine–McCluskey Tabular Method (6.5.1 Tabular Method for Multi-Output Functions)' },
      { book: 'brown', where: 'Chapter 8, section 8.4 Optimization Techniques Based on Cubical Representation (8.4.1 A Tabular Method for Minimization, 8.4.2 A Cubical Technique for Minimization, 8.4.3 Practical Considerations)' },
      { book: 'brown', where: 'Chapter 2, sections 2.11 Minimization and Karnaugh Maps and 2.12 Strategy for Minimization (prime and essential prime implicants)' },
    ],
    tags: ['Quine–McCluskey', 'tabular method', 'prime implicant', 'essential prime implicant', 'prime implicant chart', 'Petrick’s method', 'don’t-care', 'logic minimization', 'Espresso'],
    blocks: [
      {
        type: 'text',
        md:
          'A [[Karnaugh map]] works because your eyes are good at spotting rectangles of 1s. For four variables that is quick; for five it is awkward, for six it is hard, and a computer has no eyes at all. The **Quine–McCluskey method**, worked out by Willard Quine and Edward McCluskey in the 1950s, does the same job with tables: it finds the same groups by **comparing binary numbers** instead of looking at a map.\n\n' +
          'It has two halves, just like the map method in [Karnaugh maps](#lesson-karnaugh-maps): first find **every** [[Prime implicant|prime implicant]], then choose the cheapest set of them that covers all the 1s. Because each step is mechanical, it works for any number of variables, it always finds a minimal sum of products, and it is easy to program.',
      },
      { type: 'text', md: '## The one rule: merge terms that differ in one bit' },
      {
        type: 'text',
        md:
          'Two product terms that differ in a single variable — present in one, complemented in the other — merge into one term without that variable: $A\\overline{B}C + ABC = AC$. In binary, minterms 5 (`101`) and 7 (`111`) differ only in the middle bit, so they merge into `1−1`, where the **dash** marks the variable that dropped out. This is exactly what drawing a loop of two cells on a Karnaugh map means.',
      },
      { type: 'figure', svg: mergeSvg(), caption: 'One merge, seen two ways. In binary, the two rows agree everywhere except in one column, and that column becomes a dash. On a Karnaugh map the same two minterms are neighbors, and the merge is the loop drawn around them.' },
      {
        type: 'formula',
        tex: 'X\\,Y + X\\,\\overline{Y} = X',
        caption: 'The combining theorem behind every merge',
        where: [
          ['X', 'the variables the two terms share (the bits that are equal)'],
          ['Y', 'the one variable in which they differ; it disappears'],
        ],
      },
      {
        type: 'text',
        md:
          'Two terms that differ in exactly one bit have numbers of 1s that differ by exactly one. So if the terms are first **sorted into groups by their number of 1s**, only neighboring groups need comparing — that is what keeps the tables manageable. Terms that already contain dashes merge only if their dashes are in the **same places**: `1−01` and `1−11` give `1−−1`, but `−011` and `0−11` cannot merge.',
      },
      { type: 'figure', svg: dashSvg(), caption: 'A dash stands for a variable that is already gone, so two terms can only be compared if the same variables are gone in both. Check the dashes first, then look for exactly one differing bit.' },
      { type: 'text', md: '## Step 1: find all the prime implicants' },
      {
        type: 'steps',
        title: 'The tabular method',
        items: [
          { title: 'List', md: 'Write every minterm **and every don’t-care** in binary, grouped by its number of 1s (column 1).' },
          { title: 'Combine', md: 'Compare each term with each term of the next group. Wherever two differ in exactly one bit, write the merged term (dash in that bit) in the next column and put a check mark (✓) next to both.' },
          { title: 'Repeat', md: 'Do the same with the new column, grouped by number of 1s, merging only terms with dashes in the same places. The same merged term often appears twice; keep one copy.' },
          { title: 'Collect', md: 'Stop when no more merges are possible. Every term that never got a check mark is a **prime implicant**: it cannot be made any bigger.' },
        ],
      },
      {
        type: 'text',
        md: 'The worked example in this lesson is $F(A,B,C,D) = \\sum m(' + ONES.join(', ') + ') + d(' + DCS.join(', ') + ')$, with $A$ as the most significant bit. The don’t-care 15 is listed with the minterms (marked X): it can help terms grow.',
      },
      {
        type: 'table',
        head: ['1s', 'Minterm', 'Binary', ''],
        rows: colRows(0),
        caption: 'Column 1: the minterms and the don’t-care, grouped by their number of 1s. Every one of them merged with something, so each has a check mark.',
      },
      {
        type: 'table',
        head: ['1s', 'Minterms', 'Term', ''],
        rows: colRows(1),
        caption: 'Column 2: pairs. For example 0 (`0000`) and 2 (`0010`) differ only in bit C, giving `00−0`. All of these merge again, so all are checked off.',
      },
      {
        type: 'table',
        head: ['1s', 'Minterms', 'Term', ''],
        rows: colRows(2),
        caption: 'Column 3: groups of four. Each one was produced twice (for example 0,2 + 8,10 and 0,8 + 2,10); one copy is kept. Nothing here can merge, so all four are prime implicants, labeled a to d.',
      },
      { type: 'figure', svg: columnsSvg(), caption: 'The three columns side by side. Follow the blue trail: 0 and 2 merge, 8 and 10 merge, and the two pairs merge again into `−0−0`, which nothing else can absorb. The dashed trail reaches the same term by the other route. Only the four terms of column 3 are left without a check mark.' },
      {
        type: 'text',
        md: 'Reading the dashes off as missing variables: ' + R.primes.map((p) => '**' + p.label + '** = `' + N.cubeText(p.v, p.m, NV) + '` = $' + tex(p) + '$').join(', ') + '. On a Karnaugh map (rows $AB$, columns $CD$) these are exactly the four largest loops: the four corners (a), a square that wraps from the top row around to the bottom row (b), the whole column $CD = 11$ (c) and the middle square (d).',
      },
      { type: 'figure', svg: primesMapSvg(), caption: 'The same four prime implicants on the Karnaugh map of the function. Each term of column 3 is one of the largest loops; the don’t-care in cell 15 is what lets c and d grow to four cells.' },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'In a combining column, which pair of terms can be merged?',
          choices: ['`1−01` and `1−00`', '`−110` and `1−10`', '`0101` and `1010`', '`11−0` and `1−11`'],
          answer: 0,
          explain: '`1−01` and `1−00` have their dash in the same place and differ only in the last bit: they merge into `1−0−`. The other pairs have dashes in different places or differ in more than one bit.',
        },
      },
      { type: 'text', md: '## Step 2: the prime-implicant chart' },
      {
        type: 'text',
        md:
          'Now choose which prime implicants to use. Draw a [[Prime implicant chart|prime-implicant chart]]: one row per prime implicant, one column per **minterm**. Don’t-cares get no column, because they need not be covered. Put a × wherever a prime implicant covers a minterm.\n\n' +
          'Look for columns with a **single ×**. That minterm can only be covered by one prime implicant, so that one must be in every solution: it is an [[Essential prime implicant|essential prime implicant]]. Take it, and cross out every column it covers.',
      },
      {
        type: 'table',
        head: ['Prime implicant'].concat(R.chart.cols.map(String)),
        rows: chartRows,
        caption: 'The chart of the example. Columns 0 and 8 have only one ×, in row a; columns 5 and 13 only one, in row d. So a and d are essential, and together they cover 0, 2, 5, 7, 8, 10 and 13.',
      },
      { type: 'figure', svg: chartSvg(), caption: 'The same chart with the pencil work done. Circle every × that stands alone in its column: its row is essential. Then mark every column those rows cover, and see what is left.' },
      {
        type: 'text',
        md: 'After a and d, only minterms 3 and 11 are left. Both b and c cover both of them with two literals, so either will do: $F = ' + N.sopText(R, true) + '$, or equally $F = \\overline{B}\\,\\overline{D} + BD + CD$. A function can have more than one minimal sum of products, and the method finds them all if you keep the ties.',
      },
      {
        type: 'sim',
        id: 'qm-tool',
        params: { nv: NV, ones: ONES.join(','), dcs: DCS.join(','), stage: 0 },
        caption: 'The example in the stepper: press Step to go through the columns, the prime implicants and the chart. Then type your own function, try Random, or load the cyclic example.',
      },
      { type: 'text', md: '## When no prime implicant is essential' },
      {
        type: 'text',
        md:
          'After the essential prime implicants are taken, two simplifications shrink what is left of the chart:\n\n' +
          '* **Row dominance.** If row P covers every remaining minterm that row Q covers, and P costs no more literals, row Q can be deleted: P is at least as good.\n' +
          '* **Column dominance.** If every row that covers minterm $m_i$ also covers minterm $m_j$, then column $m_j$ can be deleted: whatever covers $m_i$ covers $m_j$ for free.\n\n' +
          'Deleting rows can create new single-× columns: these give **secondary essential** prime implicants. Repeat until the chart is empty — or until it gets stuck with no essential rows and no dominance left. Such a chart is called **cyclic**.',
      },
      {
        type: 'example',
        title: 'Row dominance and a secondary essential',
        problem: 'Choose a minimal cover for $F(A,B,C,D) = \\sum m(0, 2, 3, 5, 7, 8)$.',
        steps: [
          'Step 1 finds five prime implicants, all of them pairs: ' + D3.primes.map((p) => p.label + ' = $' + d3tex(p) + '$ (' + p.cover.join(', ') + ')').join(', ') + '.',
          'In the chart, minterm 5 has a × only in row e and minterm 8 only in row b. Both are essential; together they cover 0, 5, 7 and 8.',
          'Minterms 2 and 3 are left. Row a covers only 2 and row d covers only 3, but row c covers **both**, with the same three literals. Row c dominates rows a and d, so both are deleted.',
          'Now c is the only row left under 2 and 3: it is a secondary essential prime implicant, and the chart is empty.',
        ],
        answer: '$F = ' + N.sopText(D3, true) + '$: three terms instead of the four that a and d would need',
        solved: {
          svg: dominanceSvg(),
          caption: 'The example as charts. Once the essential rows b and e are taken, only two columns are left, and in that small chart row c does everything rows a and d do: they can go.',
        },
      },
      {
        type: 'table',
        head: ['Prime implicant'].concat(C2.chart.cols.map(String)),
        rows: C2chart,
        caption: 'A cyclic chart: $F(A,B,C,D) = \\sum m(0, 1, 3, 8, 10, 11)$. Every minterm is covered by exactly two prime implicants, and every prime implicant covers two minterms with three literals, so no row or column dominates another.',
      },
      {
        type: 'text',
        md:
          '[[Petrick’s method]] solves a cyclic chart by algebra. For each minterm, write the OR of the rows that cover it — at least one of them must be chosen. AND all these sums together and multiply out, using $X + XY = X$ to throw away any product that contains another. Every product that is left is a complete cover; pick the one with the fewest prime implicants, then the fewest literals.\n\n' +
          'For the cyclic chart: $P = (a + b)(a + c)(c + d)(b + e)(e + f)(d + f)$. Pairing the parentheses that share a letter, $(a + b)(a + c) = a + bc$, $(c + d)(d + f) = d + cf$ and $(b + e)(e + f) = e + bf$. Multiplying these out and absorbing leaves $P = ade + bcf + bcde + acef + abdf$. Two products need only three prime implicants, **ade** and **bcf**, and all six prime implicants have three literals, so there are two minimal solutions, $F = ' + N.sopText(C2, true) + '$ and $F = \\overline{A}\\,\\overline{B}\\,\\overline{C} + \\overline{B}CD + A\\overline{B}\\,\\overline{D}$.',
      },
      { type: 'figure', svg: cyclicSvg(), caption: 'Why the chart is called cyclic. The six pairs overlap in a closed chain, so every minterm has exactly two prime implicants to choose from and none is forced. A cover needs every second link of the chain, and there are two ways to take every second link: the two answers that Petrick’s method found.' },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'A prime implicant that covers only don’t-care terms must still be included in the minimal sum of products.',
          answer: false,
          explain: 'Don’t-cares need not be covered, so they have no column in the chart. A prime implicant that covers only don’t-cares covers no column and is never needed.',
        },
      },
      { type: 'text', md: '## Don’t-cares' },
      {
        type: 'text',
        md: 'Don’t-cares are used twice in two different ways. In **step 1** they are treated as 1s, so they can help terms grow: in the example, the don’t-care 15 let 5, 7, 13 grow into the four-cell group $BD$ and 3, 7, 11 into $CD$. In **step 2** they are treated as 0s that do not need covering: they get no column in the chart. This is the same rule as on a Karnaugh map — use an X when it makes a loop bigger, ignore it otherwise.',
      },
      { type: 'text', md: '## Why computers use tabular methods — and why not this one' },
      {
        type: 'compare',
        items: [
          { title: 'Karnaugh map', md: '* Visual: quick and intuitive up to 4 variables, possible for 5 or 6 with two or four maps side by side.\n* Relies on spotting groups; easy to miss one.\n* Good for understanding and for small hand designs.' },
          { title: 'Quine–McCluskey', md: '* Mechanical: the same steps for any number of variables, and it never misses a prime implicant.\n* Tedious by hand, ideal as a program.\n* Exact: with Petrick’s method it finds a true minimum.' },
        ],
      },
      {
        type: 'text',
        md:
          'Exact methods have a limit, though. The number of prime implicants can grow exponentially with the number of variables (some functions of $n$ variables have on the order of $3^{n}/n$), and choosing the cheapest cover is a hard covering problem. A circuit with dozens of inputs is far out of reach.\n\n' +
          'Logic-synthesis tools therefore use **heuristic** minimizers. The best known, **Espresso** (developed at Berkeley in the 1980s), never lists all prime implicants. It starts from any cover and repeatedly *expands* each term as far as it can, *removes* redundant terms and *reduces* terms to try a different expansion, stopping when nothing improves. The answer is not guaranteed minimal, but it is usually very close and arrives in seconds. Modern FPGA and ASIC flows go further and optimize multi-level logic, but the ideas — implicants, covers, don’t-cares — are the ones in this lesson.',
      },
      { type: 'figure', svg: espressoSvg(), caption: 'One round of a heuristic minimizer on a small function. Nothing here lists all the prime implicants: each term of the cover is simply made as large as it will go, and any term that the others now cover is thrown away. The dashed loop is the term that was dropped.' },
      {
        type: 'keypoints',
        items: [
          'Two terms that differ in exactly one bit merge into one term with a dash: $XY + X\\overline{Y} = X$.',
          'Step 1: group minterms and don’t-cares by their number of 1s, merge neighboring groups column by column, put a check mark on every term that merges; the terms left without one are the prime implicants.',
          'Step 2: the prime-implicant chart has one column per minterm (not per don’t-care); a column with a single × gives an essential prime implicant.',
          'Row dominance, column dominance and secondary essentials shrink the chart; a chart that stays stuck is cyclic and is solved with Petrick’s method.',
          'The method is exact and mechanical, so it suits programs, but it grows exponentially; practical tools use heuristics such as Espresso.',
        ],
      },
    ],
    quiz: [
      {
        type: 'multi',
        q: 'Which pairs of terms can be merged in the Quine–McCluskey method? Select all that apply.',
        choices: ['`0110` and `0111`', '`1−01` and `1−11`', '`0101` and `1010`', '`−011` and `0−11`'],
        answer: [0, 1],
        explain: '`0110` + `0111` → `011−`; `1−01` + `1−11` → `1−−1`. `0101` and `1010` differ in all four bits; `−011` and `0−11` have their dashes in different places.',
      },
      {
        type: 'text',
        q: 'Merge the terms `1001` and `1011`. Write the result with a dash (`-`) for the eliminated bit.',
        answer: ['10-1', '10−1', '10–1'],
        explain: 'They differ only in bit C, so the merged term is **`10−1`** ($A\\overline{B}D$).',
      },
      {
        type: 'mcq',
        q: 'How many prime implicants does $F(A,B,C) = \\sum m(1, 3, 5, 6, 7)$ have?',
        choices: ['2', '3', '4', '5'],
        answer: 0,
        explain: 'Column 2 gives `0−1`, `−01`, `−11`, `1−1` and `11−`. The first four merge into `−−1` ($C$); `11−` ($AB$) cannot merge further. So there are **2** prime implicants, $C$ and $AB$ — and both are essential.',
      },
      {
        type: 'mcq',
        q: 'For $F(A,B,C,D) = \\sum m(1, 3, 4, 5, 7, 11, 15)$, how many of the prime implicants are **essential**?',
        choices: ['3', '1', '2', '4'],
        answer: 0,
        explain: 'The prime implicants are $\\overline{A}D$, $CD$ and $\\overline{A}B\\overline{C}$. Minterm 1 is covered only by $\\overline{A}D$, 11 only by $CD$ and 4 only by $\\overline{A}B\\overline{C}$: all **3** are essential, and $F = \\overline{A}D + CD + \\overline{A}B\\overline{C}$.',
      },
      {
        type: 'mcq',
        q: 'Which is the minimal sum of products of $F(A,B,C,D) = \\sum m(2, 3, 6, 7, 8, 10, 12, 14)$?',
        choices: ['$\\overline{A}C + A\\overline{D}$', '$\\overline{A}C + C\\overline{D} + A\\overline{D}$', '$C\\overline{D} + \\overline{A}C$', '$\\overline{A}C + A\\overline{C}\\,\\overline{D}$'],
        answer: 0,
        explain: 'The prime implicants are $\\overline{A}C$ (2, 3, 6, 7), $C\\overline{D}$ (2, 6, 10, 14) and $A\\overline{D}$ (8, 10, 12, 14). Minterm 3 needs $\\overline{A}C$ and minterm 8 needs $A\\overline{D}$; together they cover everything, so $C\\overline{D}$ is not needed.',
      },
      {
        type: 'mcq',
        q: '$F(A,B,C,D) = \\sum m(0, 4, 5, 7, 13, 15) + d(1, 9)$. What is the minimal sum of products?',
        choices: ['$\\overline{A}\\,\\overline{C} + BD$', '$\\overline{A}\\,\\overline{C} + \\overline{C}D + BD$', '$\\overline{C}D + BD$', '$\\overline{A}\\,\\overline{C}\\,\\overline{D} + BD$'],
        answer: 0,
        explain: 'The don’t-care 1 lets 0, 1, 4, 5 form $\\overline{A}\\,\\overline{C}$; $BD$ covers 5, 7, 13, 15. Both are essential and cover every minterm. $\\overline{C}D$ (1, 5, 9, 13) is also a prime implicant but adds nothing that is needed.',
      },
      {
        type: 'order',
        q: 'Put the Quine–McCluskey procedure in order.',
        items: [
          'Group the minterms and don’t-cares by their number of 1s',
          'Merge terms in neighboring groups, column by column, checking off each term that merges',
          'Collect the terms without a check mark: the prime implicants',
          'Build the chart of prime implicants against minterms',
          'Take the essential prime implicants, then reduce or use Petrick’s method for the rest',
        ],
        explain: 'Step 1 (grouping, merging, collecting) finds every prime implicant; step 2 (chart, essentials, reduction) chooses the cheapest cover.',
      },
      {
        type: 'mcq',
        q: 'In Petrick’s method, what does each product term of the expanded expression $P$ stand for?',
        choices: ['A set of prime implicants that together cover every minterm', 'One prime implicant', 'A minterm that is not covered', 'A don’t-care term'],
        answer: 0,
        explain: '$P$ is the AND over all minterms of “at least one of the rows covering it”. Each product in the expanded form chooses one row per minterm, so it is a complete cover; the cheapest product is the answer.',
      },
      {
        type: 'tf',
        q: 'Logic-synthesis tools run the exact Quine–McCluskey method on large functions because it always finishes quickly.',
        answer: false,
        explain: 'The number of prime implicants and the size of the covering problem grow exponentially. Tools use heuristics such as Espresso, which give near-minimal covers quickly without listing every prime implicant.',
      },
      { type: 'gen', exercise: 'qm-minimal-sop' },
    ],
  });
})();
